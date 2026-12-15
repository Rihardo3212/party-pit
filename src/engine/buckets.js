// Two Buckets (Real or Fake): rapid-fire binary sorting across witty themes with burst streaks.
// Answers & live picks stay in g.mem until bkreveal.
import { BUCKETS } from '../content/buckets.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle } from './util.js';

export const T = { intro: 2500, pick: 9500, reveal: 4200 };
export const POINTS = { right: 300, speed: 200 };
const STREAK = { step: 50, from: 2, cap: 250 };

// Build a game deck in mini-bursts of 2 items per theme so players settle into each category briefly.
function buildDeck(n) {
  const themes = shuffle([...BUCKETS]);
  const pools = new Map(themes.map((t) => [t.id, shuffle([...t.items])]));
  const out = [];
  let ti = 0;
  let burst = 0;
  const perTheme = n <= 4 ? 2 : 2;
  for (let guard = 0; out.length < n && guard < n * 10; guard++) {
    const theme = themes[ti % themes.length];
    const items = pools.get(theme.id);
    if (!items.length) { ti += 1; burst = 0; continue; }
    const [text, bucket, note] = items.pop();
    out.push({ themeId: theme.id, text, bucket, note });
    burst += 1;
    if (burst >= perTheme) { ti += 1; burst = 0; }
  }
  return out;
}

const themeOf = (id) => BUCKETS.find((t) => t.id === id) || BUCKETS[0];
const waitingOn = (g) => g.playersHere().filter((pid) => !g.state.buckets.locked[pid]);

function startRound(g) {
  const s = g.state;
  const b = s.buckets;
  b.round += 1;
  const card = g.mem.bkDeck?.[b.round - 1];
  if (!card) { g.finish(); return; }
  const theme = themeOf(card.themeId);
  g.mem.bkAnswer = card.bucket;
  g.mem.bkNote = card.note;
  g.mem.bkPicks = {};
  b.theme = theme.id;
  b.title = theme.title;
  b.left = theme.left;
  b.right = theme.right;
  b.item = card.text;
  b.answer = null;
  b.note = null;
  b.locked = {};
  b.picks = {};
  b.took = {};
  b.results = {};
  b.unitPts = {};
  b.startAt = g.now() + (b.round === 1 ? T.intro : 0);
  b.until = b.startAt + g.pace(T.pick);
  s.phase = 'bkq';
  g.save();
}

function pickBucket(g, from, i) {
  const s = g.state;
  const b = s.buckets;
  if (s.phase !== 'bkq' || !g.unitOf(from) || b.locked[from] || (i !== 0 && i !== 1)) return;
  const now = g.now();
  if (now < b.startAt) return;
  g.mem.bkPicks = g.mem.bkPicks || {};
  g.mem.bkPicks[from] = i;
  b.locked[from] = true;
  b.took[from] = now - b.startAt;
  if (!waitingOn(g).length) reveal(g);
  else g.save();
}

function reveal(g) {
  const s = g.state;
  const b = s.buckets;
  const ans = g.mem.bkAnswer ?? 0;
  b.answer = ans;
  b.note = g.mem.bkNote || '';
  b.picks = { ...(g.mem.bkPicks || {}) };
  const total = Math.max(1, b.until - b.startAt);
  for (const [pid, i] of Object.entries(b.picks)) {
    const right = i === ans;
    const speed = right ? Math.round((POINTS.speed * Math.max(0, 1 - (b.took[pid] || total) / total)) / 10) * 10 : 0;
    b.results[pid] = { right, pts: right ? POINTS.right + speed : 0 };
    g.stat(pid, right ? 'right' : 'wrong');
    if (right) g.statMin(pid, 'buzz', b.took[pid]);
  }
  for (const [uid, r] of Object.entries(g.unitAverages(b.results))) {
    const bonus = g.streak(uid, r.right, STREAK);
    if (r.pts + bonus) s.units[uid].score += r.pts + bonus;
    b.unitPts[uid] = { pts: r.pts, bonus };
  }
  b.nextAt = g.now() + g.pace(T.reveal);
  s.phase = 'bkreveal';
  g.save();
}

function next(g) {
  const b = g.state.buckets;
  if (b.round >= b.rounds) g.finish();
  else startRound(g);
}

export default {
  normalize(s) {
    s.buckets = s.buckets ?? null;
    if (s.buckets) {
      const b = s.buckets;
      for (const k of ['locked', 'picks', 'took', 'results', 'unitPts']) b[k] = b[k] || {};
      b.answer = b.answer ?? null;
      b.note = b.note ?? null;
    }
  },
  reset(s) { s.buckets = null; },
  start(g) {
    const s = g.state;
    const deck = buildDeck(lengthOf(s.settings).rounds);
    g.mem.bkDeck = deck;
    s.buckets = { rounds: deck.length, round: 0, locked: {}, picks: {}, took: {}, results: {}, unitPts: {}, answer: null, note: null };
    startRound(g);
  },
  input(g, from, input) {
    if (input.type === 'bkpick') pickBucket(g, from, Number(input.i));
  },
  tick(g, now) {
    const s = g.state;
    const b = s.buckets;
    if (!b) return;
    if (s.phase === 'bkq' && now >= b.until) reveal(g);
    else if (s.phase === 'bkreveal' && now >= b.nextAt) next(g);
  }
};
