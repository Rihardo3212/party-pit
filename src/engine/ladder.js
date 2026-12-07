// Clue Ladder: a mystery with five clues, hard to easy. Six answers are on every phone; lock one in
// whenever you like. Earlier = more points (1000, 800, 600, 400, 200). Wrong = nothing.
// In teams everyone answers and the team gets its players' average. Right answers in a row build a streak.
import { LADDER, ladderById } from '../content/ladder.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle } from './util.js';

export const T = { intro: 2500, clue: 8000, last: 9000, reveal: 9000 };
export const STEPS = [1000, 800, 600, 400, 200];
const STREAK = { step: 100, from: 2, cap: 400 };

const seen = new Set();
function choose(n) {
  const fresh = shuffle(LADDER.filter((x) => !seen.has(x.id)));
  const old = shuffle(LADDER.filter((x) => seen.has(x.id)));
  const out = [...fresh, ...old].slice(0, n);
  out.forEach((x) => seen.add(x.id));
  if (seen.size > LADDER.length - 10) seen.clear();
  return out.map((x) => x.id);
}

const waitingOn = (g) => g.playersHere().filter((pid) => g.state.ladder.picks[pid] === undefined);

function startRound(g) {
  const s = g.state;
  const l = s.ladder;
  l.round += 1;
  l.id = l.list[l.round - 1];
  const x = ladderById(l.id);
  l.kind = x.kind;
  l.options = shuffle([x.a, ...x.w]);
  l.clues = [x.clues[0]];
  l.picks = {};
  l.results = {};
  l.unitPts = {};
  l.answer = null;
  l.clueAt = g.now() + (l.round === 1 ? T.intro : 0);
  l.until = l.clueAt + g.pace(T.clue);
  s.phase = 'lclue';
  g.save();
}

function nextClue(g) {
  const l = g.state.ladder;
  const x = ladderById(l.id);
  if (l.clues.length >= x.clues.length) { reveal(g); return; }
  l.clues = [...l.clues, x.clues[l.clues.length]];
  l.clueAt = g.now();
  l.until = g.now() + g.pace(l.clues.length === x.clues.length ? T.last : T.clue);
  g.save();
}

function pick(g, from, i) {
  const s = g.state;
  const l = s.ladder;
  if (s.phase !== 'lclue' || !g.unitOf(from) || l.picks[from] !== undefined) return;
  if (!Number.isInteger(i) || i < 0 || i >= l.options.length) return;
  l.picks[from] = { i, at: l.clues.length - 1 };
  if (!waitingOn(g).length) reveal(g);
  else g.save();
}

function reveal(g) {
  const s = g.state;
  const l = s.ladder;
  const x = ladderById(l.id);
  l.answer = l.options.indexOf(x.a);
  for (const [pid, p] of Object.entries(l.picks)) {
    const right = p.i === l.answer;
    l.results[pid] = { right, pts: right ? STEPS[p.at] : 0 };
    g.stat(pid, right ? 'right' : 'wrong');
    if (right && p.at === 0) g.stat(pid, 'early');
  }
  for (const [uid, r] of Object.entries(g.unitAverages(l.results))) {
    const bonus = g.streak(uid, r.right, STREAK);
    if (r.pts + bonus) s.units[uid].score += r.pts + bonus;
    l.unitPts[uid] = { pts: r.pts, bonus };
  }
  l.nextAt = g.now() + T.reveal;
  s.phase = 'lreveal';
  g.save();
}

function next(g) {
  const l = g.state.ladder;
  if (l.round >= l.rounds) g.finish();
  else startRound(g);
}

export default {
  normalize(s) {
    s.ladder = s.ladder ?? null;
    if (s.ladder) {
      const l = s.ladder;
      for (const k of ['picks', 'results', 'unitPts']) l[k] = l[k] || {};
      for (const k of ['list', 'clues', 'options']) l[k] = l[k] || [];
      l.answer = l.answer ?? null;
    }
  },
  reset(s) { s.ladder = null; },
  start(g) {
    const s = g.state;
    const list = choose(lengthOf(s.settings).rounds);
    s.ladder = { rounds: list.length, round: 0, list, clues: [], options: [], picks: {}, results: {}, unitPts: {}, answer: null };
    startRound(g);
  },
  input(g, from, input) {
    if (input.type === 'lpick') pick(g, from, Number(input.i));
  },
  tick(g, now) {
    const s = g.state;
    const l = s.ladder;
    if (!l) return;
    if (s.phase === 'lclue' && now >= l.until) nextClue(g);
    else if (s.phase === 'lreveal' && g.resultDone(l.nextAt)) next(g);
  }
};
