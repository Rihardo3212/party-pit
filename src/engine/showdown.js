// Showdown: category trivia with bets, then a head-to-head final.
//
// Each round: the wheel picks a category (every third round the unit in last place picks instead),
// every unit bets ×1 (safe), ×2 (wrong = −250) or ×3 (wrong = −500), then everyone answers a
// multiple-choice question. Right = 500 × bet + a speed bonus; 3+ right in a row = streak bonus.
// In teams everyone answers and the team is right when most of its players are.
//
// After the last round the top two units meet in the final: up to five questions, the fastest right
// answer wins a star, first to three stars wins the Showdown (and the game). Everyone else backs a
// finalist first: +500 if they picked the winner.
import { CATEGORIES } from '../content/trivia.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle } from './util.js';

export const T = { intro: 2500, spin: 4600, choose: 15000, bet: 15000, q: 22000, reveal: 9000, back: 15000, meet: 6000, fq: 15000, freveal: 5500, win: 10000 };
export const BETS = {
  1: { label: 'Safe', icon: '🛡️', lose: 0 },
  2: { label: 'Bold', icon: '🔥', lose: 250 },
  3: { label: 'All-in', icon: '💥', lose: 500 }
};
export const POINTS = { right: 500, speed: 250, back: 500, win: 1000, stars: 3, finalQs: 5, maxFinalQs: 8 };
const STREAK = { step: 100, from: 3, cap: 300 };
// Wheel colours, one per trivia category.
const COLORS = ['#2f8cff', '#22c55e', '#ff7a1a', '#ff4fa3', '#ef4444', '#14b8a6', '#ffc400', '#a855f7', '#0ea5e9', '#6366f1'];
export const WHEEL = CATEGORIES.map((c, i) => ({ id: c.id, name: c.name, icon: c.icon, color: COLORS[i % COLORS.length] }));
export const catById = (id) => WHEEL.find((c) => c.id === id) || null;

// Questions asked recently in this browser, so a rematch gets new ones.
const seen = new Set();
const qKey = (cat, i) => `${cat}:${i}`;

// A question from this category, harder as the game goes on (tier 0-4, see trivia.js).
function pickQuestion(sd, cat, tier) {
  const c = CATEGORIES.find((x) => x.id === cat);
  const all = c.questions.map((_, i) => i).filter((i) => !sd.used.includes(qKey(cat, i)));
  const fresh = all.filter((i) => !seen.has(qKey(cat, i)));
  const pool = fresh.length ? fresh : all.length ? all : c.questions.map((_, i) => i);
  const near = (d) => pool.filter((i) => Math.abs(Math.floor((i % 10) / 2) - tier) <= d);
  const i = shuffle(near(0).length ? near(0) : near(1).length ? near(1) : pool)[0];
  const q = c.questions[i];
  sd.used = [...sd.used, qKey(cat, i)];
  seen.add(qKey(cat, i));
  if (seen.size > 250) seen.clear();
  const options = shuffle([q.a, ...q.w]);
  return { q: q.q, options, a: options.indexOf(q.a), cat };
}

const unitsHere = (g) => g.state.unitOrder.filter((u) => g.unitHere(u));
const finalists = (sd) => (sd.final ? [sd.final.a, sd.final.b] : []);

function lastPlace(g) {
  const s = g.state;
  const list = unitsHere(g).length ? unitsHere(g) : s.unitOrder;
  const low = Math.min(...list.map((u) => s.units[u].score));
  const tied = list.filter((u) => s.units[u].score === low);
  return tied[Math.floor(Math.random() * tied.length)] || list[0];
}

/* ---------- rounds ---------- */

function startRound(g) {
  const s = g.state;
  const sd = s.sd;
  sd.round += 1;
  sd.bets = {};
  sd.answers = {};
  sd.took = {};
  sd.results = {};
  sd.question = null;
  sd.picked = null;
  const extra = sd.round === 1 ? T.intro : 0;
  // Catch-up: every third round (4, 7, 10…) the unit in last place picks the category.
  if (sd.round > 1 && sd.round % 3 === 1 && s.unitOrder.length > 1) {
    sd.chooser = lastPlace(g);
    sd.options = shuffle(WHEEL.map((c) => c.id)).slice(0, 3);
    sd.cat = null;
    sd.until = g.now() + g.pace(T.choose);
    s.phase = 'sdchoose';
  } else {
    sd.chooser = null;
    sd.options = [];
    const i = Math.floor(Math.random() * WHEEL.length);
    sd.cat = WHEEL[i].id;
    sd.spin = { to: i, turns: 3 + Math.floor(Math.random() * 2) };
    sd.until = g.now() + extra + T.spin;
    s.phase = 'sdspin';
  }
  g.save();
}

function chooseCat(g, from, c) {
  const s = g.state;
  const sd = s.sd;
  if (s.phase !== 'sdchoose' || g.unitOf(from) !== sd.chooser || !sd.options.includes(c)) return;
  sd.cat = c;
  sd.picked = from;
  startBet(g);
}

function startBet(g) {
  const s = g.state;
  const sd = s.sd;
  if (!sd.cat) sd.cat = shuffle(sd.options)[0] || WHEEL[0].id;
  sd.until = g.now() + g.pace(T.bet);
  s.phase = 'sdbet';
  g.save();
}

function bet(g, from, b) {
  const s = g.state;
  const sd = s.sd;
  const uid = g.unitOf(from);
  if (s.phase !== 'sdbet' || !uid || !BETS[b]) return;
  sd.bets[uid] = b;
  if (unitsHere(g).every((u) => sd.bets[u])) startQuestion(g);
  else g.save();
}

function startQuestion(g) {
  const s = g.state;
  const sd = s.sd;
  for (const u of s.unitOrder) if (!sd.bets[u]) sd.bets[u] = 1;
  const tier = Math.min(4, Math.floor(((sd.round - 1) / Math.max(1, sd.rounds)) * 5));
  const picked = pickQuestion(sd, sd.cat, tier);
  g.mem.sdAnswer = picked.a;
  sd.question = { q: picked.q, options: picked.options, cat: picked.cat };
  sd.answer = null;
  sd.startAt = g.now();
  sd.until = g.now() + g.pace(T.q);
  s.phase = 'sdq';
  g.save();
}

// Who may answer now: everyone in a round, only the finalists' players in the final.
const canAnswer = (g, pid) => {
  const uid = g.unitOf(pid);
  if (!uid) return false;
  return g.state.phase === 'sdfq' ? finalists(g.state.sd).includes(uid) : true;
};
const waitingOn = (g) => g.playersHere().filter((pid) => canAnswer(g, pid) && g.state.sd.answers[pid] === undefined);

function answer(g, from, i) {
  const s = g.state;
  const sd = s.sd;
  if (!['sdq', 'sdfq'].includes(s.phase) || !canAnswer(g, from) || sd.answers[from] !== undefined) return;
  if (!Number.isInteger(i) || i < 0 || i >= (sd.question?.options.length || 0) || g.now() < sd.startAt) return;
  sd.answers[from] = i;
  sd.took[from] = g.now() - sd.startAt;
  if (!waitingOn(g).length) (s.phase === 'sdq' ? reveal : finalReveal)(g);
  else g.save();
}

// The earliest right answer per unit (ms), and each player's result.
function marks(g) {
  const sd = g.state.sd;
  const ans = g.mem.sdAnswer ?? sd.answer;
  const results = {};
  const fastest = {};
  for (const [pid, i] of Object.entries(sd.answers)) {
    const right = i === ans;
    results[pid] = { right, pts: 0 };
    const uid = g.unitOf(pid);
    if (right && uid && (fastest[uid] === undefined || sd.took[pid] < fastest[uid])) fastest[uid] = sd.took[pid];
  }
  return { results, fastest };
}

function reveal(g) {
  const s = g.state;
  const sd = s.sd;
  sd.answer = g.mem.sdAnswer ?? 0;
  const { results, fastest } = marks(g);
  for (const [pid, r] of Object.entries(results)) g.stat(pid, r.right ? 'right' : 'wrong');
  const total = sd.until - sd.startAt;
  const avg = g.unitAverages(results);
  for (const uid of s.unitOrder) {
    const b = sd.bets[uid] || 1;
    const right = !!avg[uid]?.right;
    const unit = s.units[uid];
    let pts;
    let speed = 0;
    if (right) {
      speed = Math.round((POINTS.speed * Math.max(0, 1 - (fastest[uid] ?? total) / total)) / 10) * 10;
      pts = POINTS.right * b + speed;
      if (b === 3) g.stat(uid, 'allin');
    } else {
      pts = -Math.min(BETS[b].lose, Math.max(0, unit.score)); // never below zero
    }
    const bonus = avg[uid] ? g.streak(uid, right, STREAK) : 0;
    unit.score += pts + bonus;
    sd.results[uid] = { right, pts, bonus, bet: b, speed, answered: !!avg[uid] };
  }
  sd.nextAt = g.now() + T.reveal;
  s.phase = 'sdreveal';
  g.save();
}

function next(g) {
  const sd = g.state.sd;
  if (sd.round >= sd.rounds) startFinal(g);
  else startRound(g);
}

/* ---------- the final ---------- */

function startFinal(g) {
  const s = g.state;
  const sd = s.sd;
  if (s.unitOrder.length < 2) { g.finish(); return; }
  const top = [...s.unitOrder].sort((a, b) => s.units[b].score - s.units[a].score || s.unitOrder.indexOf(a) - s.unitOrder.indexOf(b));
  sd.final = { a: top[0], b: top[1], stars: { [top[0]]: 0, [top[1]]: 0 }, round: 0, backs: {}, crowdBacks: {}, crowdPicks: {}, point: null, winner: null, history: [] };
  sd.answers = {};
  sd.question = null;
  const backers = g.playersHere().filter((pid) => !finalists(sd).includes(g.unitOf(pid)));
  sd.until = g.now() + (backers.length ? g.pace(T.back) : T.meet);
  s.phase = 'sdback';
  g.save();
}

function back(g, from, uid) {
  const s = g.state;
  const sd = s.sd;
  if (s.phase !== 'sdback' || !g.unitOf(from) || finalists(sd).includes(g.unitOf(from)) || !finalists(sd).includes(uid)) return;
  sd.final.backs[from] = uid;
  const backers = g.playersHere().filter((pid) => !finalists(sd).includes(g.unitOf(pid)));
  if (backers.every((pid) => sd.final.backs[pid])) sd.until = Math.min(sd.until, g.now() + 1500);
  g.save();
}

function crowdBack(g, from, uid) {
  const s = g.state;
  const sd = s.sd;
  if (s.phase !== 'sdback' || !sd.final || !s.audience[from] || !finalists(sd).includes(uid)) return;
  sd.final.crowdBacks[from] = uid;
  g.save();
}

function startFinalQ(g) {
  const s = g.state;
  const sd = s.sd;
  const f = sd.final;
  f.round += 1;
  f.point = null;
  f.crowdPicks = {};
  sd.answers = {};
  sd.took = {};
  sd.cat = shuffle(WHEEL.map((c) => c.id))[0];
  const picked = pickQuestion(sd, sd.cat, 3);
  g.mem.sdAnswer = picked.a;
  sd.question = { q: picked.q, options: picked.options, cat: picked.cat };
  sd.answer = null;
  sd.startAt = g.now() + 1200;
  sd.until = sd.startAt + g.pace(T.fq);
  s.phase = 'sdfq';
  g.save();
}

function crowdFinalAnswer(g, from, i) {
  const s = g.state;
  const sd = s.sd;
  if (s.phase !== 'sdfq' || !sd.final || !s.audience[from] || sd.final.crowdPicks[from] !== undefined) return;
  if (!Number.isInteger(i) || i < 0 || i >= (sd.question?.options.length || 0)) return;
  sd.final.crowdPicks[from] = i;
  g.save();
}

function finalReveal(g) {
  const s = g.state;
  const sd = s.sd;
  const f = sd.final;
  sd.answer = g.mem.sdAnswer ?? 0;
  const { results } = marks(g);
  for (const [pid, r] of Object.entries(results)) g.stat(pid, r.right ? 'right' : 'wrong');
  const avg = g.unitAverages(results);
  const meanTook = (u) => {
    const times = Object.entries(results)
      .filter(([pid, r]) => r.right && g.unitOf(pid) === u && typeof sd.took[pid] === 'number')
      .map(([pid]) => sd.took[pid]);
    return times.length ? times.reduce((a, b) => a + b, 0) / times.length : Infinity;
  };
  const contenders = finalists(sd).filter((u) => avg[u]?.right).sort((a, b) => meanTook(a) - meanTook(b));
  f.point = contenders[0] || null;
  if (f.point) f.stars[f.point] = (f.stars[f.point] || 0) + 1;
  f.history = [...f.history, f.point || 'none'];
  sd.nextAt = g.now() + g.pace(T.freveal);
  s.phase = 'sdfreveal';
  g.save();
}

function afterFinalQ(g) {
  const s = g.state;
  const sd = s.sd;
  const f = sd.final;
  const [a, b] = finalists(sd);
  const sa = f.stars[a] || 0;
  const sb = f.stars[b] || 0;
  let winner = null;
  if (sa >= POINTS.stars || sb >= POINTS.stars) winner = sa > sb ? a : b;
  else if (f.round >= POINTS.finalQs && sa !== sb) winner = sa > sb ? a : b;
  else if (f.round >= POINTS.maxFinalQs) winner = sa !== sb ? (sa > sb ? a : b) : (s.units[b].score > s.units[a].score ? b : a);
  if (!winner) { startFinalQ(g); return; }
  f.winner = winner;
  s.units[winner].score += POINTS.win;
  f.paid = {};
  for (const [pid, uid] of Object.entries(f.backs)) {
    if (uid !== winner) continue;
    g.award(pid, POINTS.back);
    f.paid[pid] = POINTS.back;
  }
  sd.nextAt = g.now() + T.win;
  s.phase = 'sdfwin';
  g.save();
}

function finish(g) {
  const s = g.state;
  const f = s.sd.final;
  const loser = f.winner === f.a ? f.b : f.a;
  const rank = (x, y) => {
    const r = (u) => (u === f.winner ? 0 : u === loser ? 1 : 2);
    return r(x) - r(y) || (r(x) === 2 ? s.units[y].score - s.units[x].score : 0);
  };
  g.finish(rank);
}

export default {
  normalize(s) {
    s.sd = s.sd ?? null;
    if (s.sd) {
      const sd = s.sd;
      for (const k of ['bets', 'answers', 'took', 'results']) sd[k] = sd[k] || {};
      for (const k of ['options', 'used']) sd[k] = sd[k] || [];
      for (const k of ['cat', 'chooser', 'picked', 'question', 'answer', 'final', 'spin']) sd[k] = sd[k] ?? null;
      if (sd.question) sd.question.options = sd.question.options || [];
      if (sd.final) {
        const f = sd.final;
        for (const k of ['stars', 'backs', 'paid', 'crowdBacks', 'crowdPicks']) f[k] = f[k] || {};
        f.history = f.history || [];
        for (const k of ['point', 'winner']) f[k] = f[k] ?? null;
      }
    }
  },
  reset(s) { s.sd = null; },
  start(g) {
    const s = g.state;
    s.sd = { rounds: lengthOf(s.settings).rounds, round: 0, used: [], options: [], bets: {}, answers: {}, took: {}, results: {},
      cat: null, chooser: null, picked: null, question: null, answer: null, final: null, spin: null };
    startRound(g);
  },
  input(g, from, input) {
    if (input.type === 'sdcat') chooseCat(g, from, input.c);
    else if (input.type === 'sdbet') bet(g, from, Number(input.bet));
    else if (input.type === 'sdans') answer(g, from, Number(input.i));
    else if (input.type === 'sdback') back(g, from, input.uid);
    else if (input.type === 'sdcrowd') crowdBack(g, from, String(input.uid || ''));
    else if (input.type === 'sdfcrowd') crowdFinalAnswer(g, from, Number(input.i));
  },
  tick(g, now) {
    const s = g.state;
    const sd = s.sd;
    if (!sd) return;
    switch (s.phase) {
      case 'sdspin': case 'sdchoose': if (now >= sd.until) startBet(g); break;
      case 'sdbet': if (now >= sd.until) startQuestion(g); break;
      case 'sdq': if (now >= sd.until) reveal(g); break;
      case 'sdreveal': if (g.resultDone(sd.nextAt)) next(g); break;
      case 'sdback': if (now >= sd.until) startFinalQ(g); break;
      case 'sdfq': if (now >= sd.until) finalReveal(g); break;
      case 'sdfreveal': if (now >= sd.nextAt) afterFinalQ(g); break;
      case 'sdfwin': if (g.resultDone(sd.nextAt)) finish(g); break;
    }
  }
};
