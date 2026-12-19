// Wedge Rush in the 3D studio: a real prize wheel with pegs, a flapper and rim bulbs (it
// lands on the slice the game picked, in step with the game clock), the shared quiz
// console, pie trackers on the podiums, and the rules for the podiums.
import { THREE, C, disposeTree, clamp01, easeOutBack } from './kit.js';
import { buildWheel, spinAngle } from './wheel.js';
import { buildQuiz, confetti } from './quiz.js';
import { WEDGES } from '../../content/wedges.js';
import { T } from '../../engine/wedge.js';

const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : String(n ?? ''));
const catOf = (w) => (w?.spin ? WEDGES[w.spin.to] : null);

/* ---------------------------------------------------------------- the screen */

const QUIZ_Y = 2.95;

export function buildScreen(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const wheel = buildWheel(WEDGES, { hub: '⚡' });
  wheel.group.position.set(0, 4.15, -0.7);
  root.add(wheel.group);
  const quiz = buildQuiz();
  quiz.group.position.set(0, QUIZ_Y, -0.8);
  root.add(quiz.group);
  const party = confetti(scene);
  const view = { name: null, wheelIn: -99, wheelOut: null };
  const st = { qSig: '', burst: null, s: null };

  function show(name, t) {
    if (view.name === name) return;
    const from = view.name;
    view.name = name;
    if (name === 'wheel') {
      quiz.hide(t);
      view.wheelIn = from === 'quiz' ? t + 0.3 : t;
      view.wheelOut = null;
    } else {
      if (from === 'wheel') view.wheelOut = t;
      quiz.show(t + (from === 'wheel' ? 0.3 : 0));
    }
  }

  function update(s, { t, now }) {
    const w = s.wedge;
    st.s = s;
    if (!w) return;
    const cat = catOf(w);
    if (s.phase === 'spin' || !w.q || !cat) { show('wheel', t); return; }
    show('quiz', t);
    const q = w.q;
    const qsig = `${w.round}|${q.text}`;
    if (qsig !== st.qSig) {
      st.qSig = qsig;
      quiz.setOptions(q.type === 'mc' ? q.options : []);
      st.burst = null;
      quiz.replay(t);
    }
    const reveal = s.phase === 'wreveal';
    quiz.setQuestion(q.text);
    quiz.setChips([[`${cat.icon} ${cat.name}`, cat.color], [q.type === 'num' ? '🎯 Closest wins' : 'Everyone answers!', C.sun]]);
    quiz.setMarquee(cat.color, !reveal);
    quiz.setRing(!reveal && w.until ? w.until - now : null, q.type === 'num' ? T.num : T.mc);

    if (q.type === 'mc') {
      quiz.setPlaque(null);
      for (const k of quiz.keys) {
        const pickers = reveal ? s.unitOrder.filter((u) => w.answers?.[u]?.i === k.i).map((u) => ({ text: s.units[u].name, color: s.units[u].color })) : [];
        quiz.drawKey(k, pickers);
        quiz.setKeyState(k, reveal && q.correctIndex != null ? (k.i === q.correctIndex ? 'correct' : 'faded') : 'plain', t);
      }
    } else if (reveal) {
      quiz.setPlaque(`✅ ${fmt(q.answer)} ${q.unit || ''}`.trim(), 'correct', t);
    } else {
      quiz.setPlaque(`Type a number on your phone${q.unit ? ` (${q.unit})` : ''}!`, 'plain', t);
    }

    // Someone grabbed the wedge: confetti from the right answer
    if (reveal && w.winner && st.burst !== qsig) {
      st.burst = qsig;
      const k = q.type === 'mc' ? quiz.keys[q.correctIndex]?.g : quiz.group;
      if (k) { const p = new THREE.Vector3(); k.getWorldPosition(p); party.fire(p, t + 0.35); }
    }
  }

  function tick(t, still = false, now = 0) {
    const s = st.s, w = s?.wedge;
    // The wheel pops in, spins with the game clock, and drops away for the question
    const inK = clamp01((t - view.wheelIn) / 0.5);
    const outK = view.wheelOut === null ? 0 : clamp01((t - view.wheelOut) / 0.3);
    const vis = view.name === 'wheel' ? t >= view.wheelIn : view.wheelOut !== null && outK < 1;
    wheel.group.visible = vis;
    if (vis) {
      wheel.group.scale.setScalar(Math.max(0.001, (still ? 1 : easeOutBack(inK)) * (1 - outK)));
      let angle = 0, landed = -1;
      if (w?.spin) ({ angle, landed } = spinAngle({ n: WEDGES.length, to: w.spin.to, turns: w.spin.turns, start: w.spin.until - T.spin, duration: T.spin - 400, now, still }));
      wheel.set(angle, landed, t, still);
    }
    quiz.tick(t, still);
    if (!still) party.tick(t);
  }

  return {
    update, tick,
    dispose() { disposeTree(wheel.group); quiz.dispose(); }
  };
}

/* ---------------------------------------------------------------- podiums & big moments */

const wedgeCount = (u) => Object.keys(u?.wedges || {}).length;

export function podiums(s) {
  const w = s.wedge, ph = s.phase;
  const out = {};
  const best = Math.max(0, ...s.unitOrder.map((u) => wedgeCount(s.units[u])));
  const tops = s.unitOrder.filter((u) => best > 0 && wedgeCount(s.units[u]) === best);
  const topScore = Math.max(...tops.map((u) => s.units[u].score || 0));
  const leaders = tops.filter((u) => (s.units[u].score || 0) === topScore);
  for (const uid of s.unitOrder) {
    let status = '', color = '#ffffff';
    const a = w?.answers?.[uid], r = w?.results?.[uid];
    if (ph === 'wq') {
      if (a) { status = '🔒 locked in'; color = '#5ef08f'; }
      else if (w?.comeback?.[uid]) { status = '🆘 comeback'; color = '#ffb070'; }
      else status = 'thinking…';
    } else if (ph === 'wreveal' && w?.q) {
      if (w.q.type === 'num') {
        if (a) { status = `${fmt(a.n)} · off ${fmt(r?.dist)}`; color = r?.ok ? '#5ef08f' : '#ffffff'; }
        else { status = 'no answer'; color = '#ff8a9a'; }
      } else if (r?.ok) { status = `✅ +${r.pts}`; color = '#5ef08f'; }
      else { status = a ? '❌ wrong' : 'no answer'; color = '#ff8a9a'; }
      if (uid === w.winner) { status = `🏆 ${status}`; color = '#ffd23f'; }
    } else if (ph === 'spin' && w?.comeback?.[uid]) { status = '🆘 comeback'; color = '#ffb070'; }
    out[uid] = { lit: ph === 'wreveal' && uid === w?.winner, status, statusColor: color, crown: leaders.length === 1 && leaders[0] === uid };
  }
  return out;
}

export function pies(s) {
  const out = {};
  for (const uid of s.unitOrder) {
    const u = s.units[uid];
    out[uid] = { slices: WEDGES.map((wd) => ({ id: wd.id, color: wd.color, on: !!u?.wedges?.[wd.id] })) };
  }
  return out;
}

export function party(s) {
  const w = s.wedge;
  if (s.phase === 'wreveal' && w?.winner) return { key: `round-${w.round}`, delay: 0.35, len: 3.4 };
  return null;
}

/** The camera: close on the question sign while everyone answers (back out wide for the answer). */
const CLOSE = new Set(['wq']);
export const shot = (s) => (CLOSE.has(s.phase) ? 'close' : 'wide');
