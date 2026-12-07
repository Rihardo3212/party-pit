// Higher or Lower: two things, one question ("Which is taller?"). Tap one on your phone.
// Right = 300 + up to 200 for speed, and a growing streak bonus. In teams: the players' average.
import { HILO, hiloCat } from '../content/hilo.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle } from './util.js';

export const T = { intro: 2500, pick: 10000, reveal: 4500 };
export const POINTS = { right: 300, speed: 200 };
const STREAK = { step: 50, from: 2, cap: 250 };

// Two items of one category whose values are far enough apart.
function pairFrom(cat, used) {
  const ok = (a, b) => (cat.low ? Math.abs(a[1] - b[1]) >= cat.gap : Math.max(a[1], b[1]) / Math.min(a[1], b[1]) >= cat.gap);
  for (let tries = 0; tries < 60; tries++) {
    const [a, b] = shuffle(cat.items).slice(0, 2);
    const key = [a[0], b[0]].sort().join('|');
    if (ok(a, b) && !used.has(key)) { used.add(key); return [a, b]; }
  }
  return null;
}

// The pairs for a game: categories take turns (shuffled), never the same one twice in a row.
function choose(n) {
  const used = new Set();
  const out = [];
  let cats = [];
  for (let guard = 0; out.length < n && guard < n * 10; guard++) {
    if (!cats.length) cats = shuffle(HILO.map((c) => c.id));
    const id = cats.shift();
    if (out.length && out[out.length - 1].cat === id && HILO.length > 1) continue;
    const p = pairFrom(hiloCat(id), used);
    if (p) out.push({ cat: id, a: p[0][0], b: p[1][0] });
  }
  return out;
}

const itemOf = (cat, name) => hiloCat(cat).items.find((x) => x[0] === name);
const waitingOn = (g) => g.playersHere().filter((pid) => g.state.hilo.picks[pid] === undefined);

function startRound(g) {
  const s = g.state;
  const h = s.hilo;
  h.round += 1;
  const p = h.list[h.round - 1];
  const cat = hiloCat(p.cat);
  h.cat = p.cat;
  h.q = cat.q;
  h.unit = cat.unit;
  const [a, b] = [itemOf(p.cat, p.a), itemOf(p.cat, p.b)];
  h.items = [{ name: a[0], e: a[2] }, { name: b[0], e: b[2] }];
  h.values = [];
  h.answer = null;
  h.picks = {};
  h.took = {};
  h.results = {};
  h.unitPts = {};
  h.startAt = g.now() + (h.round === 1 ? T.intro : 0);
  h.until = h.startAt + g.pace(T.pick);
  s.phase = 'hlq';
  g.save();
}

function pick(g, from, i) {
  const s = g.state;
  const h = s.hilo;
  if (s.phase !== 'hlq' || !g.unitOf(from) || h.picks[from] !== undefined || (i !== 0 && i !== 1)) return;
  const now = g.now();
  if (now < h.startAt) return;
  h.picks[from] = i;
  h.took[from] = now - h.startAt;
  if (!waitingOn(g).length) reveal(g);
  else g.save();
}

function reveal(g) {
  const s = g.state;
  const h = s.hilo;
  const cat = hiloCat(h.cat);
  const [a, b] = h.items.map((x) => itemOf(h.cat, x.name));
  h.values = [a[1], b[1]];
  h.answer = cat.low ? (a[1] < b[1] ? 0 : 1) : (a[1] > b[1] ? 0 : 1);
  const total = h.until - h.startAt;
  for (const [pid, i] of Object.entries(h.picks)) {
    const right = i === h.answer;
    const speed = right ? Math.round((POINTS.speed * Math.max(0, 1 - (h.took[pid] || total) / total)) / 10) * 10 : 0;
    h.results[pid] = { right, pts: right ? POINTS.right + speed : 0 };
    g.stat(pid, right ? 'right' : 'wrong');
    if (right) g.statMin(pid, 'buzz', h.took[pid]);
  }
  for (const [uid, r] of Object.entries(g.unitAverages(h.results))) {
    const bonus = g.streak(uid, r.right, STREAK);
    if (r.pts + bonus) s.units[uid].score += r.pts + bonus;
    h.unitPts[uid] = { pts: r.pts, bonus };
  }
  h.nextAt = g.now() + g.pace(T.reveal);
  s.phase = 'hlreveal';
  g.save();
}

function next(g) {
  const h = g.state.hilo;
  if (h.round >= h.rounds) g.finish();
  else startRound(g);
}

export default {
  normalize(s) {
    s.hilo = s.hilo ?? null;
    if (s.hilo) {
      const h = s.hilo;
      for (const k of ['picks', 'took', 'results', 'unitPts']) h[k] = h[k] || {};
      for (const k of ['list', 'items', 'values']) h[k] = h[k] || [];
      h.answer = h.answer ?? null;
      h.unit = h.unit || '';
    }
  },
  reset(s) { s.hilo = null; },
  start(g) {
    const s = g.state;
    const list = choose(lengthOf(s.settings).rounds);
    s.hilo = { rounds: list.length, round: 0, list, items: [], values: [], picks: {}, took: {}, results: {}, unitPts: {}, answer: null };
    startRound(g);
  },
  input(g, from, input) {
    if (input.type === 'hlpick') pick(g, from, Number(input.i));
  },
  tick(g, now) {
    const s = g.state;
    const h = s.hilo;
    if (!h) return;
    if (s.phase === 'hlq' && now >= h.until) reveal(g);
    else if (s.phase === 'hlreveal' && now >= h.nextAt) next(g);
  }
};
