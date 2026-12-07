// Top 5: a list question with ten options, five of them in the real top five.
// Everyone picks up to five on their phone and locks in. +200 per right pick, +500 more for all five.
// The reveal counts down from #5 to #1 (or shows a set all at once). In teams: the players' average.
import { TOP5, top5ById } from '../content/top5.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle } from './util.js';

export const T = { intro: 2500, pick: 50000, reveal: 12000, step: 1300 };
export const POINTS = { right: 200, all: 500 };
const STREAK = { step: 100, from: 2, cap: 300 }; // a "right" list = 4 or 5 right

const seen = new Set();
function choose(n) {
  const fresh = shuffle(TOP5.filter((x) => !seen.has(x.id)));
  const old = shuffle(TOP5.filter((x) => seen.has(x.id)));
  const out = [...fresh, ...old].slice(0, n);
  out.forEach((x) => seen.add(x.id));
  if (seen.size > TOP5.length - 8) seen.clear();
  return out.map((x) => x.id);
}

const waitingOn = (g) => g.playersHere().filter((pid) => !g.state.top5.locked[pid]);

function startRound(g) {
  const s = g.state;
  const t = s.top5;
  t.round += 1;
  t.id = t.list[t.round - 1];
  const x = top5ById(t.id);
  t.q = x.q;
  t.icon = x.icon;
  t.ordered = x.order !== false;
  t.options = shuffle([...x.top, ...x.w]);
  t.picks = {};
  t.locked = {};
  t.answer = [];
  t.results = {};
  t.unitPts = {};
  t.startAt = g.now() + (t.round === 1 ? T.intro : 0);
  t.until = t.startAt + g.pace(T.pick);
  s.phase = 't5pick';
  g.save();
}

// done: false = just the picks so far (they count if time runs out), true = locked in.
function lock(g, from, picks, done) {
  const s = g.state;
  const t = s.top5;
  if (s.phase !== 't5pick' || !g.unitOf(from) || t.locked[from]) return;
  const list = [...new Set((Array.isArray(picks) ? picks : []).map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < t.options.length).slice(0, 5);
  if (!list.length && done) return;
  t.picks[from] = list;
  if (!list.length) delete t.picks[from];
  if (!done) { g.save(); return; }
  t.locked[from] = true;
  if (!waitingOn(g).length) reveal(g);
  else g.save();
}

function reveal(g) {
  const s = g.state;
  const t = s.top5;
  const x = top5ById(t.id);
  t.answer = x.top.map((a) => t.options.indexOf(a)); // #1 first
  for (const [pid, list] of Object.entries(t.picks)) {
    const right = list.filter((i) => t.answer.includes(i)).length;
    const pts = right * POINTS.right + (right === 5 ? POINTS.all : 0);
    t.results[pid] = { n: right, pts, right: right >= 4 };
    g.stat(pid, 'right', right);
  }
  for (const [uid, r] of Object.entries(g.unitAverages(t.results))) {
    const bonus = g.streak(uid, r.right, STREAK);
    if (r.pts + bonus) s.units[uid].score += r.pts + bonus;
    t.unitPts[uid] = { pts: r.pts, bonus };
  }
  t.revealAt = g.now();
  t.nextAt = g.now() + (t.ordered ? T.step * 5 : 0) + T.reveal;
  s.phase = 't5reveal';
  g.save();
}

function next(g) {
  const t = g.state.top5;
  if (t.round >= t.rounds) g.finish();
  else startRound(g);
}

export default {
  normalize(s) {
    s.top5 = s.top5 ?? null;
    if (s.top5) {
      const t = s.top5;
      for (const k of ['picks', 'locked', 'results', 'unitPts']) t[k] = t[k] || {};
      for (const k of ['list', 'options', 'answer']) t[k] = t[k] || [];
      for (const k of Object.keys(t.picks)) t.picks[k] = t.picks[k] || [];
      t.ordered = t.ordered !== false;
    }
  },
  reset(s) { s.top5 = null; },
  start(g) {
    const s = g.state;
    const list = choose(lengthOf(s.settings).rounds);
    s.top5 = { rounds: list.length, round: 0, list, options: [], answer: [], picks: {}, locked: {}, results: {}, unitPts: {} };
    startRound(g);
  },
  input(g, from, input) {
    if (input.type === 't5lock') lock(g, from, input.picks, input.done !== false);
  },
  tick(g, now) {
    const s = g.state;
    const t = s.top5;
    if (!t) return;
    if (s.phase === 't5pick' && now >= t.until) reveal(g);
    else if (s.phase === 't5reveal' && g.resultDone(t.nextAt)) next(g);
  }
};
