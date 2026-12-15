// Emoji Charades: one player builds clues using 3-6 emojis, everyone else guesses live.
// Secret word & choices stay in g.mem + rooms/$code/private/$drawer until ereveal.
import { EMOJI_PROMPTS, DIFFICULTY } from '../content/emoji.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle, pick, matchGuess } from './util.js';

export const T = { choose: 12000, play: 55000, reveal: 5000 };
export const MAX_EMOJIS = 6;
const FEED = 9;

function chooseWords(g) {
  const used = (g.mem.emojiUsed = g.mem.emojiUsed || {});
  const out = [];
  for (const diff of ['easy', 'medium', 'hard']) {
    const pool = EMOJI_PROMPTS[diff];
    const free = pool.filter((p) => !used[p.word]);
    const item = pick(free.length ? free : pool);
    used[item.word] = true;
    out.push({ word: item.word, cat: item.cat, alts: item.alts || [], diff });
  }
  return out;
}

function maskWord(word, shown) {
  return [...word].map((ch, i) => (ch === ' ' ? ' ' : shown[i] ? ch.toUpperCase() : '_')).join('');
}

function startRound(g) {
  const s = g.state;
  const e = s.emoji;
  e.round += 1;
  let drawer = null;
  for (let k = 0; k < e.artists.length; k++) {
    const cand = e.artists[(e.round - 1 + k) % e.artists.length];
    if (g.isHere(cand) && s.players[cand]) { drawer = cand; break; }
  }
  if (!drawer) drawer = e.artists[(e.round - 1) % e.artists.length];
  e.drawer = drawer;
  const choices = chooseWords(g);
  g.mem.emojiChoices = choices;
  g.mem.emojiWord = null;
  g.mem.emojiAlts = [];
  e.cat = null;
  e.diff = null;
  e.emojis = [];
  e.hint = '';
  e.shown = {};
  e.guessed = {};
  e.close = {};
  e.feed = [];
  e.artistPts = 0;
  e.reveal = null;
  e.until = g.now() + T.choose;
  g.clearPrivate();
  g.setPrivate(drawer, { emoji: { choices: choices.map(({ word, cat, diff }) => ({ word, cat, diff })), word: null } });
  s.phase = 'echoose';
  g.save();
}

function chooseWord(g, i) {
  const s = g.state;
  const e = s.emoji;
  const choices = g.mem.emojiChoices || [];
  const c = choices[i] || choices[1] || choices[0];
  if (!c) return;
  g.mem.emojiWord = c.word;
  g.mem.emojiAlts = c.alts || [];
  e.cat = c.cat;
  e.diff = c.diff;
  e.emojis = [];
  e.shown = {};
  e.hint = maskWord(c.word, e.shown);
  e.startAt = g.now();
  e.until = g.now() + g.pace(T.play);
  e.hintsGiven = 0;
  g.setPrivate(e.drawer, { emoji: { choices: [], word: c.word, cat: c.cat } });
  s.phase = 'eplay';
  g.save();
}

function updateEmojis(g, from, input) {
  const s = g.state;
  const e = s.emoji;
  if (s.phase !== 'eplay' || from !== e.drawer) return;
  if (input.clear) {
    if (!e.emojis.length) return;
    e.emojis = [];
    g.save();
    return;
  }
  if (input.pop) {
    if (!e.emojis.length) return;
    e.emojis = e.emojis.slice(0, -1);
    g.save();
    return;
  }
  const ch = String(input.e || '').trim().slice(0, 8);
  if (!ch || e.emojis.length >= MAX_EMOJIS) return;
  // Reject plain ASCII letters/digits so the clue-giver cannot spell words directly.
  if (/[A-Za-z0-9]/.test(ch)) return;
  e.emojis = [...e.emojis, ch];
  g.save();
}

const guessers = (g) => g.state.order.filter((p) => p !== g.state.emoji.drawer && g.isHere(p));

function guess(g, from, text) {
  const s = g.state;
  const e = s.emoji;
  const word = g.mem.emojiWord;
  if (s.phase !== 'eplay' || !word || from === e.drawer || !s.players[from] || e.guessed[from]) return;
  const now = Date.now();
  g.mem.lastEmojiGuess = g.mem.lastEmojiGuess || {};
  if (now - (g.mem.lastEmojiGuess[from] || 0) < 500) return;
  g.mem.lastEmojiGuess[from] = now;
  const clean = String(text || '').trim().slice(0, 36);
  if (!clean) return;

  const m = matchGuess(clean, [word, ...(g.mem.emojiAlts || [])]);
  if (m === 'exact') {
    const t = g.now() - e.startAt;
    const playMs = Math.max(1, e.until - e.startAt);
    const mult = DIFFICULTY[e.diff]?.mult || 1;
    const order = Object.keys(e.guessed).length;
    const pts = Math.round((100 + 400 * Math.max(0, 1 - t / playMs) + Math.max(0, 100 - order * 25)) * mult);
    e.guessed[from] = { pts, order };
    g.award(from, pts);
    const artistPts = Math.round(100 * mult);
    g.award(e.drawer, artistPts);
    g.stat(from, 'eye');
    g.stat(e.drawer, 'art');
    e.artistPts = (e.artistPts || 0) + artistPts;
    e.feed = [...e.feed, { id: (e.fid = (e.fid || 0) + 1), pid: from, kind: 'ok' }].slice(-FEED);
    const left = guessers(g).filter((p) => !e.guessed[p]);
    if (!left.length) { endPlay(g); return; }
  } else if (m === 'close') {
    e.close[from] = (e.close[from] || 0) + 1;
    e.feed = [...e.feed, { id: (e.fid = (e.fid || 0) + 1), pid: from, kind: 'close' }].slice(-FEED);
  } else {
    e.feed = [...e.feed, { id: (e.fid = (e.fid || 0) + 1), pid: from, kind: 'wrong', text: clean }].slice(-FEED);
  }
  g.save();
}

function endPlay(g) {
  const s = g.state;
  const e = s.emoji;
  e.reveal = g.mem.emojiWord || '';
  e.until = g.now() + T.reveal;
  s.phase = 'ereveal';
  g.save();
}

function giveHint(g) {
  const e = g.state.emoji;
  const word = g.mem.emojiWord;
  if (!word) return;
  const hidden = [...word].map((_, i) => i).filter((i) => word[i] !== ' ' && !e.shown[i]);
  if (hidden.length <= 1) return;
  e.shown[pick(hidden)] = true;
  e.hint = maskWord(word, e.shown);
  e.hintsGiven += 1;
  g.save();
}

export default {
  normalize(s) {
    s.emoji = s.emoji ?? null;
    if (s.emoji) {
      const e = s.emoji;
      for (const k of ['guessed', 'close', 'shown']) e[k] = e[k] || {};
      for (const k of ['emojis', 'feed', 'artists']) e[k] = e[k] || [];
      for (const k of ['cat', 'diff', 'reveal', 'drawer']) e[k] = e[k] ?? null;
    }
  },
  reset(s) { s.emoji = null; },
  start(g) {
    const s = g.state;
    const len = lengthOf(s.settings);
    const artists = shuffle(s.order);
    const rounds = Math.max(len.minRounds, Math.min(len.maxRounds, artists.length * len.perPlayer));
    g.mem.emojiUsed = {};
    s.emoji = { rounds, round: 0, artists, emojis: [], feed: [], guessed: {}, close: {}, shown: {} };
    startRound(g);
  },
  input(g, from, input) {
    const s = g.state;
    if (!s.emoji) return;
    if (input.type === 'eChoose' && s.phase === 'echoose' && from === s.emoji.drawer) chooseWord(g, Number(input.i));
    else if (input.type === 'eEmoji') updateEmojis(g, from, input);
    else if (input.type === 'eGuess') guess(g, from, input.text);
  },
  tick(g, now) {
    const s = g.state;
    const e = s.emoji;
    if (!e) return;
    if (s.phase === 'echoose' && now >= e.until) chooseWord(g, 1);
    else if (s.phase === 'eplay') {
      const playMs = Math.max(1, e.until - e.startAt);
      const frac = (now - e.startAt) / playMs;
      if (frac >= 0.5 && e.hintsGiven < 1) giveHint(g);
      else if (frac >= 0.75 && e.hintsGiven < 2) giveHint(g);
      if (now >= e.until) endPlay(g);
    } else if (s.phase === 'ereveal' && g.resultDone(e.until)) {
      if (e.round >= e.rounds) g.finish();
      else startRound(g);
    }
  }
};
