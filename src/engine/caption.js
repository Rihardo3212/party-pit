// Caption Clash: everyone captions a landmark postcard scene, then captions face off 1v1!
// Captions stay hidden in g.mem until each battle; authors stay hidden until ccreveal.
import { PLACES } from '../content/places.js';
import { CAPTION_PROMPTS, HOUSE_CAPTIONS } from '../content/caption.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle, pick } from './util.js';

export const T = { write: 45000, vote: 18000, reveal: 6500, intro: 2500 };
export const POINTS = { vote: 250, win: 400, sweep: 200 };
export const MAX_CAP = 80;

const writersLeft = (g) => g.playersHere().filter((pid) => !g.state.cap.written[pid]);

function pickScene(g) {
  const usedP = (g.mem.capPlaces = g.mem.capPlaces || new Set());
  const usedQ = (g.mem.capPrompts = g.mem.capPrompts || new Set());
  const freeP = PLACES.filter((p) => !usedP.has(p.id));
  const place = pick(freeP.length ? freeP : PLACES);
  usedP.add(place.id);
  const freeQ = CAPTION_PROMPTS.filter((q) => !usedQ.has(q));
  const prompt = pick(freeQ.length ? freeQ : CAPTION_PROMPTS);
  usedQ.add(prompt);
  return { photo: place.id, place: place.name, credit: place.credit, prompt };
}

function startRound(g) {
  const s = g.state;
  const c = s.cap;
  c.round += 1;
  const scene = pickScene(g);
  c.photo = scene.photo;
  c.place = scene.place;
  c.credit = scene.credit;
  c.prompt = scene.prompt;
  // Pick up to 2 player characters to feature in the postcard duo on alternating rounds.
  const duo = c.round % 2 === 0 ? shuffle(g.playersHere()).slice(0, 2) : [];
  c.duo = duo;
  c.written = {};
  c.idx = -1;
  c.total = 0;
  c.pair = [];
  c.voted = {};
  c.votes = {};
  c.crowd = {};
  c.crowdCount = 0;
  c.authors = {};
  c.winner = null;
  c.gained = {};
  g.mem.capTexts = {};
  g.mem.capBattles = [];
  g.mem.capVotes = {};
  g.clearPrivate();
  c.until = g.now() + (c.round === 1 ? T.intro : 0) + g.pace(T.write);
  s.phase = 'ccwrite';
  g.save();
}

function write(g, from, text) {
  const s = g.state;
  const c = s.cap;
  if (s.phase !== 'ccwrite' || !g.unitOf(from) || c.written[from]) return;
  const clean = String(text || '').trim().replace(/\s+/g, ' ').slice(0, MAX_CAP);
  if (!clean) return;
  g.mem.capTexts = g.mem.capTexts || {};
  g.mem.capTexts[from] = clean;
  c.written[from] = true;
  if (!writersLeft(g).length) startBattles(g);
  else g.save();
}

function startBattles(g) {
  const s = g.state;
  const c = s.cap;
  const texts = g.mem.capTexts || {};
  const authors = shuffle(Object.keys(texts));
  const housePool = shuffle([...HOUSE_CAPTIONS]);
  const nextHouse = () => ({ author: null, text: housePool.pop() || pick(HOUSE_CAPTIONS) });
  const battles = [];

  if (authors.length === 0) {
    // Nobody submitted: skip straight to next round / end.
    endRound(g);
    return;
  }
  const activeCount = g.playersHere().length || s.order.length;
  if (activeCount <= 2 || authors.length === 1) {
    // In 2-player rooms, pair each writer against a House caption so the other player can vote!
    for (const pid of authors) {
      const sides = shuffle([{ author: pid, text: texts[pid] }, nextHouse()]);
      battles.push({ a: sides[0], b: sides[1] });
    }
  } else {
    for (let i = 0; i < authors.length; i += 2) {
      const left = { author: authors[i], text: texts[authors[i]] };
      const right = authors[i + 1] ? { author: authors[i + 1], text: texts[authors[i + 1]] } : nextHouse();
      const sides = shuffle([left, right]);
      battles.push({ a: sides[0], b: sides[1] });
    }
  }

  g.mem.capBattles = battles;
  c.total = battles.length;
  c.idx = -1;
  nextBattle(g);
}

function eligibleVoters(g, battle) {
  const blocked = new Set([battle.a.author, battle.b.author].filter(Boolean));
  return g.playersHere().filter((pid) => !blocked.has(pid));
}

function nextBattle(g) {
  const s = g.state;
  const c = s.cap;
  const battles = g.mem.capBattles || [];
  c.idx += 1;
  if (c.idx >= battles.length) { endRound(g); return; }
  const b = battles[c.idx];
  g.mem.capVotes = {};
  c.pair = [
    { id: 'a', text: b.a.text },
    { id: 'b', text: b.b.text }
  ];
  c.voted = {};
  c.votes = {};
  c.crowd = {};
  c.crowdCount = 0;
  c.authors = {};
  c.winner = null;
  c.gained = {};
  g.clearPrivate();
  for (const pid of [b.a.author, b.b.author].filter(Boolean)) {
    g.setPrivate(pid, { cap: { inBattle: true } });
  }
  c.until = g.now() + g.pace(T.vote);
  s.phase = 'ccvote';
  g.save();
}

function vote(g, from, id) {
  const s = g.state;
  const c = s.cap;
  const b = g.mem.capBattles?.[c.idx];
  if (s.phase !== 'ccvote' || !b || !g.unitOf(from) || c.voted[from]) return;
  if (id !== 'a' && id !== 'b') return;
  if (from === b.a.author || from === b.b.author) return;
  g.mem.capVotes = g.mem.capVotes || {};
  g.mem.capVotes[from] = id;
  c.voted[from] = true;
  const voters = eligibleVoters(g, b);
  if (voters.every((pid) => c.voted[pid])) revealBattle(g);
  else g.save();
}

function crowdVote(g, from, id) {
  const s = g.state;
  const c = s.cap;
  if (s.phase !== 'ccvote' || !s.audience[from] || c.crowd[from]) return;
  if (id !== 'a' && id !== 'b') return;
  c.crowd[from] = id;
  c.crowdCount = Object.keys(c.crowd).length;
  g.save();
}

function revealBattle(g) {
  const s = g.state;
  const c = s.cap;
  const b = g.mem.capBattles?.[c.idx];
  if (!b) { endRound(g); return; }
  const votes = { ...(g.mem.capVotes || {}) };
  c.votes = votes;
  c.authors = { a: b.a.author || 'house', b: b.b.author || 'house' };
  const va = Object.values(votes).filter((x) => x === 'a').length;
  const vb = Object.values(votes).filter((x) => x === 'b').length;
  c.winner = va > vb ? 'a' : vb > va ? 'b' : 'tie';
  c.gained = {};

  if (b.a.author && va > 0) {
    g.award(b.a.author, va * POINTS.vote, c.gained);
    g.stat(b.a.author, 'art', va);
  }
  if (b.b.author && vb > 0) {
    g.award(b.b.author, vb * POINTS.vote, c.gained);
    g.stat(b.b.author, 'art', vb);
  }
  if (c.winner === 'a' && b.a.author) {
    const bonus = POINTS.win + (vb === 0 && va >= 2 ? POINTS.sweep : 0);
    g.award(b.a.author, bonus, c.gained);
  } else if (c.winner === 'b' && b.b.author) {
    const bonus = POINTS.win + (va === 0 && vb >= 2 ? POINTS.sweep : 0);
    g.award(b.b.author, bonus, c.gained);
  }

  c.until = g.now() + T.reveal;
  s.phase = 'ccreveal';
  g.save();
}

function endRound(g) {
  const c = g.state.cap;
  if (c.round >= c.rounds) g.finish();
  else startRound(g);
}

export default {
  normalize(s) {
    s.cap = s.cap ?? null;
    if (s.cap) {
      const c = s.cap;
      for (const k of ['written', 'voted', 'votes', 'crowd', 'authors', 'gained']) c[k] = c[k] || {};
      for (const k of ['pair', 'duo']) c[k] = c[k] || [];
      c.crowdCount = c.crowdCount || 0;
      c.winner = c.winner ?? null;
    }
  },
  reset(s) { s.cap = null; },
  start(g) {
    const s = g.state;
    g.mem.capPlaces = new Set();
    g.mem.capPrompts = new Set();
    s.cap = { rounds: lengthOf(s.settings).rounds, round: 0 };
    startRound(g);
  },
  input(g, from, input) {
    if (input.type === 'ccWrite') write(g, from, input.text);
    else if (input.type === 'ccVote') vote(g, from, String(input.id || ''));
    else if (input.type === 'ccCrowd' || input.type === 'cccrowd') crowdVote(g, from, String(input.id || ''));
  },
  tick(g, now) {
    const s = g.state;
    const c = s.cap;
    if (!c) return;
    if (s.phase === 'ccwrite' && now >= c.until) startBattles(g);
    else if (s.phase === 'ccvote' && now >= c.until) revealBattle(g);
    else if (s.phase === 'ccreveal' && g.resultDone(c.until)) nextBattle(g);
  }
};
