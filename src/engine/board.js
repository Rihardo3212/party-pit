// Brain Board: Jeopardy-style board, buzzers and a betting final round.
import { CATEGORIES, getQuestion, questionsForTier } from '../content/trivia.js';
import { FINALS } from '../content/finals.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle, pick } from './util.js';

export const T = {
  pick: 25000,          // auto-pick a tile if the chooser is idle
  buzz: 10000,          // buzzers stay open
  answer: 10000,        // pick an option after buzzing
  reveal: 4600,         // answer stays on screen (long enough to read it on the phone too)
  bet: 30000,           // final round: time to bet
  final: 30000,         // final round: time to answer
  finalIntro: 1500,
  revealStep: 3600,     // final round: time per unit in the reveal
  settle: 250           // compare buzz times this long after the first buzz
};

export const MIN_BET = 500; // everyone may bet at least this much (comeback bets)
export const maxBet = (s, uid) => Math.max(s.units[uid]?.score || 0, MIN_BET);

function questionOf(s, cur) {
  return getQuestion(s.board.cats[cur.c].id, s.board.q[`${cur.c}-${cur.r}`]);
}

function save(g) { g.save(); }

function newBoard(g) {
  const s = g.state;
  const len = lengthOf(s.settings);
  const cats = shuffle(CATEGORIES).slice(0, len.cats);
  const q = {};
  for (let c = 0; c < cats.length; c++) {
    for (let r = 0; r < len.rows; r++) q[`${c}-${r}`] = pick(questionsForTier(cats[c].id, r));
  }
  s.board = { cats: cats.map((c) => ({ id: c.id, name: c.name, icon: c.icon })), rows: len.rows, used: {}, q, noFinal: !!len.noFinal, pickUntil: g.now() + g.pace(T.pick) };
  s.turn = pick(s.unitOrder);
  s.current = null;
  s.final = null;
  s.phase = 'board';
}

function autoPickTile(g) {
  const s = g.state;
  const free = [];
  for (let c = 0; c < s.board.cats.length; c++) {
    for (let r = 0; r < s.board.rows; r++) if (!s.board.used[`${c}-${r}`]) free.push([c, r]);
  }
  if (!free.length) return;
  const [c, r] = pick(free);
  const from = s.units[s.turn]?.members?.[0] || s.order[0];
  if (from) pickTile(g, from, c, r, true);
}

function pickTile(g, from, c, r, force = false) {
  const s = g.state;
  const uid = g.unitOf(from);
  if (s.phase !== 'board' || (!force && !uid)) return;
  if (!force && uid !== s.turn && g.unitHere(s.turn)) return;
  if (!s.board.cats[c] || r < 0 || r >= s.board.rows || s.board.used[`${c}-${r}`]) return;

  const cat = s.board.cats[c];
  const q = getQuestion(cat.id, s.board.q[`${c}-${r}`]);
  const readMs = Math.min(5500, 1800 + q.q.length * 35);
  s.current = {
    c, r,
    cat: cat.name,
    icon: cat.icon,
    value: (r + 1) * 100,
    q: q.q,
    options: shuffle([q.a, ...q.w]),
    answer: null, // filled in at the reveal
    openAt: g.now() + readMs,
    open: false,
    closeAt: null,
    lockedOut: {},
    buzzer: null,
    buzzUnit: null,
    answerUntil: null,
    wrongs: [],
    correctIndex: null,
    result: null,
    chosen: null,
    winner: null,
    revealUntil: null
  };
  s.phase = 'question';
  g.mem.pendingBuzzes = [];
  g.mem.buzzOpenAt = null;
  save(g);
}

function buzz(g, from, ts) {
  const s = g.state;
  const cur = s.current;
  const uid = g.unitOf(from);
  if (s.phase !== 'question' || !cur || !cur.open || !uid || cur.lockedOut[uid]) return;
  const pending = (g.mem.pendingBuzzes = g.mem.pendingBuzzes || []);
  if (pending.some((b) => b.id === from)) return;
  pending.push({ id: from, uid, ts: typeof ts === 'number' ? ts : g.now() });
  if (!g.mem.buzzTimer) g.mem.buzzTimer = setTimeout(() => settleBuzz(g), T.settle);
}

function settleBuzz(g) {
  g.mem.buzzTimer = null;
  const s = g.state;
  const pending = g.mem.pendingBuzzes || [];
  g.mem.pendingBuzzes = [];
  if (s.phase !== 'question' || !pending.length) return;
  const first = [...pending].sort((a, b) => a.ts - b.ts)[0];
  s.current.buzzer = first.id;
  s.current.buzzUnit = first.uid;
  // How fast they buzzed after the buzzers opened (for the Fastest Finger award).
  g.mem.buzzMs = g.mem.buzzOpenAt ? Math.max(0, first.ts - g.mem.buzzOpenAt) : null;
  s.current.answerUntil = g.now() + g.pace(T.answer);
  s.phase = 'answer';
  save(g);
}

function resolve(g, right, chosen) {
  const s = g.state;
  const cur = s.current;
  const uid = cur.buzzUnit;
  const unit = s.units[uid];
  if (!unit) return;

  if (right) {
    unit.score += cur.value;
    g.stat(cur.buzzer, 'right');
    if (typeof g.mem.buzzMs === 'number' && g.mem.buzzMs >= 0) g.statMin(cur.buzzer, 'buzz', g.mem.buzzMs);
    s.turn = uid;
    reveal(g, 'correct', chosen, uid);
    return;
  }

  unit.score -= cur.value;
  g.stat(cur.buzzer, 'wrong');
  cur.lockedOut[uid] = true;
  cur.wrongs.push({ id: cur.buzzer, uid, i: chosen });
  cur.buzzer = null;
  cur.buzzUnit = null;
  cur.answerUntil = null;

  const left = s.unitOrder.filter((u) => !cur.lockedOut[u] && g.unitHere(u));
  if (!left.length) {
    reveal(g, 'nobody');
  } else {
    s.phase = 'question';
    cur.open = true;
    const now = g.now();
    g.mem.buzzOpenAt = now;
    cur.closeAt = now + g.pace(T.buzz);
    save(g);
  }
}

function reveal(g, result, chosen = null, winner = null) {
  const s = g.state;
  const cur = s.current;
  const q = questionOf(s, cur);
  cur.answer = q.a;
  cur.correctIndex = cur.options.indexOf(q.a);
  cur.result = result;
  cur.chosen = chosen;
  cur.winner = winner;
  // Catch-up: nobody got it, so last place picks the next question.
  s.board.comeback = false;
  if (result !== 'correct') {
    const here = s.unitOrder.filter((u) => g.unitHere(u));
    const low = Math.min(...here.map((u) => s.units[u].score));
    const last = here.filter((u) => s.units[u].score === low);
    if (last.length && last.length < here.length) { s.turn = pick(last); s.board.comeback = true; }
  }
  cur.revealUntil = g.now() + T.reveal;
  s.phase = 'reveal';
  save(g);
}

/* ---------- final round ---------- */

function startFinal(g) {
  const s = g.state;
  const fi = Math.floor(Math.random() * FINALS.length);
  const fq = FINALS[fi];
  s.final = {
    fi,
    cat: fq.cat,
    icon: fq.icon,
    q: fq.q,
    options: shuffle([fq.a, ...fq.w]),
    answer: null,
    bets: {},
    betBy: {},
    answers: {},
    judged: {},
    deltas: {},
    betUntil: g.now() + T.finalIntro + g.pace(T.bet),
    until: null,
    order: [],
    revealIdx: -1,
    nextAt: null,
    correctIndex: null
  };
  s.current = null;
  s.phase = 'finalBet';
  save(g);
}

function bet(g, from, amount) {
  const s = g.state;
  const uid = g.unitOf(from);
  if (s.phase !== 'finalBet' || !uid || s.final.bets[uid] !== undefined) return;
  s.final.bets[uid] = Math.max(0, Math.min(maxBet(s, uid), Math.round(Number(amount) || 0)));
  s.final.betBy[uid] = from;
  if (s.unitOrder.every((u) => s.final.bets[u] !== undefined || !g.unitHere(u))) startFinalQuestion(g);
  else save(g);
}

function startFinalQuestion(g) {
  const s = g.state;
  for (const u of s.unitOrder) if (s.final.bets[u] === undefined) s.final.bets[u] = 0;
  s.final.until = g.now() + g.pace(T.final);
  s.phase = 'finalQ';
  save(g);
}

function finalAnswer(g, from, input) {
  const s = g.state;
  const uid = g.unitOf(from);
  if (s.phase !== 'finalQ' || !uid || s.final.answers[uid]) return;
  if (!Number.isInteger(input.i) || input.i < 0 || input.i > 3) return;
  s.final.answers[uid] = { i: input.i, by: from };
  if (s.unitOrder.every((u) => s.final.answers[u] || !g.unitHere(u))) endFinalQuestion(g);
  else save(g);
}

function endFinalQuestion(g) {
  const s = g.state;
  const fq = FINALS[s.final.fi];
  for (const u of s.unitOrder) {
    const a = s.final.answers[u];
    s.final.judged[u] = !!a && s.final.options[a.i] === fq.a;
  }
  startFinalReveal(g);
}

function startFinalReveal(g) {
  const s = g.state;
  const fq = FINALS[s.final.fi];
  for (const u of s.unitOrder) if (s.final.judged[u] === undefined) s.final.judged[u] = false;
  s.final.answer = fq.a;
  s.final.correctIndex = s.final.options.indexOf(fq.a);
  s.final.order = [...s.unitOrder].sort((a, b) => s.units[a].score - s.units[b].score);
  s.final.revealIdx = -1;
  s.final.nextAt = g.now() + 2200;
  s.phase = 'finalReveal';
  save(g);
}

/* ---------- engine interface ---------- */

export default {
  normalize(s) {
    s.board = s.board ?? null;
    s.current = s.current ?? null;
    s.final = s.final ?? null;
    if (s.board) { s.board.used = s.board.used || {}; s.board.q = s.board.q || {}; s.board.comeback = !!s.board.comeback; }
    if (s.current) {
      const c = s.current;
      c.lockedOut = c.lockedOut || {};
      c.wrongs = c.wrongs || [];
      for (const k of ['buzzer', 'buzzUnit', 'chosen', 'correctIndex', 'answer', 'result', 'winner']) c[k] = c[k] ?? null;
    }
    if (s.final) {
      const f = s.final;
      for (const k of ['bets', 'betBy', 'answers', 'judged', 'deltas']) f[k] = f[k] || {};
      f.order = f.order || [];
      f.options = f.options || [];
      for (const k of ['answer', 'correctIndex']) f[k] = f[k] ?? null;
    }
  },

  reset(s) {
    s.board = null;
    s.current = null;
    s.final = null;
  },

  start(g) {
    newBoard(g);
    save(g);
  },

  stop(g) {
    clearTimeout(g.mem.buzzTimer);
    g.mem.buzzTimer = null;
  },

  input(g, from, input) {
    const s = g.state;
    switch (input.type) {
      case 'pick': pickTile(g, from, input.c, input.r); break;
      case 'buzz': buzz(g, from, input.ts); break;
      case 'answer':
        if (s.phase !== 'answer' || s.current.buzzer !== from) return;
        if (!Number.isInteger(input.i) || input.i < 0 || input.i > 3) return;
        resolve(g, s.current.options[input.i] === questionOf(s, s.current).a, input.i);
        break;
      case 'bet': bet(g, from, input.amount); break;
      case 'finalAnswer': finalAnswer(g, from, input); break;
    }
  },

  tick(g, now) {
    const s = g.state;
    const cur = s.current;
    const f = s.final;
    switch (s.phase) {
      case 'board':
        if (s.board?.pickUntil && now >= s.board.pickUntil) autoPickTile(g);
        break;
      case 'question':
        if (!cur) break;
        if (!cur.open && now >= cur.openAt) {
          cur.open = true;
          g.mem.buzzOpenAt = now;
          cur.closeAt = now + g.pace(T.buzz);
          save(g);
        } else if (cur.open && cur.closeAt && now >= cur.closeAt && !g.mem.buzzTimer) {
          reveal(g, 'nobody');
        }
        break;
      case 'answer':
        if (cur && now >= cur.answerUntil) resolve(g, false, null);
        break;
      case 'reveal':
        if (cur && g.resultDone(cur.revealUntil)) {
          s.board.used[`${cur.c}-${cur.r}`] = true;
          s.current = null;
          if (Object.keys(s.board.used).length >= s.board.cats.length * s.board.rows) { if (s.board.noFinal) g.finish(); else startFinal(g); }
          else { s.board.pickUntil = now + g.pace(T.pick); s.phase = 'board'; save(g); }
        }
        break;
      case 'finalBet':
        if (f && now >= f.betUntil) startFinalQuestion(g);
        break;
      case 'finalQ':
        if (f && now >= f.until) endFinalQuestion(g);
        break;
      case 'finalReveal':
        if (f && now >= f.nextAt) {
          f.revealIdx += 1;
          if (f.revealIdx < f.order.length) {
            const uid = f.order[f.revealIdx];
            const delta = f.judged[uid] ? f.bets[uid] : -f.bets[uid];
            s.units[uid].score += delta;
            f.deltas[uid] = delta;
            if (f.judged[uid]) g.stat(uid, 'right');
            f.nextAt = now + T.revealStep;
            save(g);
          } else {
            g.finish();
          }
        }
        break;
    }
  }
};
