// Doodle Dash: one player draws a secret word live, everyone else guesses on their phone.
import { DOODLE, DIFFICULTY } from '../content/doodle.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle, pick, matchGuess } from './util.js';

export const T = { choose: 12000, draw: 75000, reveal: 5000 };
const FEED = 9;

function chooseWords(g) {
  const used = (g.mem.doodleUsed = g.mem.doodleUsed || {});
  const out = [];
  for (const diff of ['easy', 'medium', 'hard']) {
    const free = DOODLE[diff].filter((w) => !used[w]);
    const word = pick(free.length ? free : DOODLE[diff]);
    used[word] = true;
    out.push({ word, diff });
  }
  return out;
}

function maskWord(word, shown) {
  return [...word].map((ch, i) => (ch === ' ' ? ' ' : shown[i] ? ch.toUpperCase() : '_')).join('');
}

function startRound(g) {
  const s = g.state;
  const d = s.doodle;
  d.round += 1;
  // Skip artists who left.
  let drawer = null;
  for (let k = 0; k < d.artists.length; k++) {
    const cand = d.artists[(d.round - 1 + k) % d.artists.length];
    if (g.isHere(cand) && s.players[cand]) { drawer = cand; break; }
  }
  if (!drawer) drawer = d.artists[(d.round - 1) % d.artists.length];
  d.drawer = drawer;
  const choices = chooseWords(g);
  g.mem.doodleChoices = choices;
  g.mem.doodleWord = null;
  d.choices = [];
  d.word = null;
  d.diff = null;
  d.hint = '';
  d.shown = {};
  d.guessed = {};
  d.close = {};
  d.feed = [];
  d.artistPts = 0;
  d.until = g.now() + T.choose;
  d.canvas = `doodle/r${d.round}`;
  g.db.remove(g.path(d.canvas));
  g.clearPrivate();
  g.setPrivate(drawer, { doodle: { choices, word: null } });
  s.phase = 'dchoose';
  g.save();
}

function chooseWord(g, i) {
  const s = g.state;
  const d = s.doodle;
  const choices = g.mem.doodleChoices || d.choices;
  const c = choices[i] || choices[1] || choices[0];
  if (!c) return;
  g.mem.doodleWord = c.word;
  d.word = null; // kept secret in g.mem + private/$drawer until dreveal
  d.diff = c.diff;
  d.shown = {};
  d.hint = maskWord(c.word, d.shown);
  d.startAt = g.now();
  d.until = g.now() + g.pace(T.draw);
  d.hintsGiven = 0;
  g.setPrivate(d.drawer, { doodle: { choices: [], word: c.word } });
  s.phase = 'ddraw';
  g.save();
}

function guessers(g) {
  const s = g.state;
  return s.order.filter((p) => p !== s.doodle.drawer && g.isHere(p));
}

function guess(g, from, text) {
  const s = g.state;
  const d = s.doodle;
  const word = g.mem.doodleWord || d.word;
  if (s.phase !== 'ddraw' || !word || from === d.drawer || !s.players[from] || d.guessed[from]) return;
  const now = Date.now();
  g.mem.lastGuess = g.mem.lastGuess || {};
  if (now - (g.mem.lastGuess[from] || 0) < 500) return;
  g.mem.lastGuess[from] = now;
  const clean = String(text || '').trim().slice(0, 30);
  if (!clean) return;

  const m = matchGuess(clean, [word]);
  if (m === 'exact') {
    const t = g.now() - d.startAt;
    const drawMs = Math.max(1, d.until - d.startAt);
    const mult = DIFFICULTY[d.diff].mult;
    const order = Object.keys(d.guessed).length;
    const pts = Math.round((100 + 400 * Math.max(0, 1 - t / drawMs) + Math.max(0, 100 - order * 25)) * mult);
    d.guessed[from] = { pts, order };
    const uid = g.unitOf(from);
    if (uid) s.units[uid].score += pts;
    const artistUnit = g.unitOf(d.drawer);
    const artistPts = Math.round(100 * mult);
    if (artistUnit) s.units[artistUnit].score += artistPts;
    g.stat(from, 'eye');
    g.stat(d.drawer, 'art');
    d.artistPts = (d.artistPts || 0) + artistPts;
    d.feed = [...d.feed, { id: (d.fid = (d.fid || 0) + 1), pid: from, kind: 'ok' }].slice(-FEED);
    const left = guessers(g).filter((p) => !d.guessed[p]);
    if (!left.length) { endDrawing(g); return; }
  } else if (m === 'close') {
    d.close[from] = (d.close[from] || 0) + 1;
    d.feed = [...d.feed, { id: (d.fid = (d.fid || 0) + 1), pid: from, kind: 'close' }].slice(-FEED);
  } else {
    d.feed = [...d.feed, { id: (d.fid = (d.fid || 0) + 1), pid: from, kind: 'wrong', text: clean }].slice(-FEED);
  }
  g.save();
}

function endDrawing(g) {
  const s = g.state;
  const d = s.doodle;
  const word = g.mem.doodleWord || d.word || '';
  d.reveal = word;
  d.history = [...(d.history || []), { round: d.round, drawer: d.drawer, word, canvas: d.canvas, guessed: Object.keys(d.guessed).length }];
  d.until = g.now() + T.reveal;
  s.phase = 'dreveal';
  g.save();
}

function giveHint(g) {
  const d = g.state.doodle;
  const word = g.mem.doodleWord || d.word;
  if (!word) return;
  const hidden = [...word].map((ch, i) => i).filter((i) => word[i] !== ' ' && !d.shown[i]);
  if (hidden.length <= 1) return;
  d.shown[pick(hidden)] = true;
  d.hint = maskWord(word, d.shown);
  d.hintsGiven += 1;
  g.save();
}

export default {
  normalize(s) {
    s.doodle = s.doodle ?? null;
    if (s.doodle) {
      const d = s.doodle;
      for (const k of ['guessed', 'close', 'shown']) d[k] = d[k] || {};
      d.feed = d.feed || [];
      d.choices = d.choices || [];
      d.artists = d.artists || [];
      d.history = d.history || [];
      for (const k of ['word', 'diff', 'reveal', 'drawer']) d[k] = d[k] ?? null;
    }
  },
  reset(s) { s.doodle = null; },
  start(g) {
    const s = g.state;
    const len = lengthOf(s.settings);
    const artists = shuffle(s.order);
    const rounds = Math.max(len.minRounds, Math.min(len.maxRounds, artists.length * len.perPlayer));
    g.mem.doodleUsed = {};
    s.doodle = { rounds, round: 0, artists, feed: [], guessed: {}, close: {}, shown: {}, choices: [], history: [] };
    startRound(g);
  },
  input(g, from, input) {
    const s = g.state;
    if (input.type === 'dChoose' && s.phase === 'dchoose' && from === s.doodle.drawer) chooseWord(g, input.i);
    if (input.type === 'guess') guess(g, from, input.text);
  },
  tick(g, now) {
    const s = g.state;
    const d = s.doodle;
    if (!d) return;
    if (s.phase === 'dchoose' && now >= d.until) chooseWord(g, 1);
    else if (s.phase === 'ddraw') {
      const drawMs = Math.max(1, d.until - d.startAt);
      const frac = (now - d.startAt) / drawMs;
      if (frac >= 0.5 && d.hintsGiven < 1) giveHint(g);
      else if (frac >= 0.75 && d.hintsGiven < 2) giveHint(g);
      if (now >= d.until) endDrawing(g);
    } else if (s.phase === 'dreveal' && g.resultDone(d.until)) {
      if (d.round >= d.rounds) g.finish();
      else startRound(g);
    }
  }
};
