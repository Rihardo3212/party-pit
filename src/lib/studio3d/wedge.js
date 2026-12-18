// Wedge Rush in the 3D studio: a real prize wheel with pegs, a flapper and rim bulbs (it
// lands on the slice the game picked, in step with the game clock), the shared quiz
// console, pie trackers on the podiums, and the rules for the podiums.
import { THREE, FONT, C, gloss, rbox, canvasTex, decal, disposeTree, clamp01, easeOutBack } from './kit.js';
import { buildQuiz, confetti } from './quiz.js';
import { WEDGES } from '../../content/wedges.js';
import { T } from '../../engine/wedge.js';

const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : String(n ?? ''));
const catOf = (w) => (w?.spin ? WEDGES[w.spin.to] : null);

// The 2D wheel's CSS timing, cubic-bezier(0.12, 0.7, 0.12, 1), so both look the same
function bezier(x1, y1, x2, y2) {
  const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 30; i++) { t = (lo + hi) / 2; if (f(x1, x2, t) < x) lo = t; else hi = t; }
    return f(y1, y2, t);
  };
}
const spinEase = bezier(0.12, 0.7, 0.12, 1);

/* ---------------------------------------------------------------- the wheel */

const R = 2.05, D = 0.32;

function buildWheel() {
  const rig = new THREE.Group();
  const N = WEDGES.length, th = (Math.PI * 2) / N;

  // Stand down to the floor
  const pole = rbox(0.5, 4.2, 0.5, 0.1, gloss('#1d0e55'));
  pole.position.set(0, -2.1, -0.5);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.3, 48), gloss('#1d0e55'));
  foot.position.set(0, -4.05, -0.5);
  rig.add(pole, foot);

  const wheel = new THREE.Group();
  rig.add(wheel);
  const segMats = [];
  WEDGES.forEach((wd, i) => {
    // theta 0 at the top, going clockwise (as seen from the front): slice i like the 2D wheel
    const geo = new THREE.CylinderGeometry(R, R, D, 32, 1, false, i * th, th);
    const mat = gloss(wd.color, { roughness: 0.45, envMapIntensity: 0.2, emissive: wd.color, emissiveIntensity: 0 });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = true;
    wheel.add(m);
    segMats.push(mat);
    const mid = i * th + th / 2;
    const tx = canvasTex(256, 256, (c, w, h) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `180px ${FONT}`; c.fillText(wd.icon, w / 2, h / 2 + 12); });
    const d = decal(0.85, 0.85, tx);
    d.position.set(Math.sin(mid) * R * 0.64, Math.cos(mid) * R * 0.64, D / 2 + 0.01);
    d.rotation.z = -mid;
    wheel.add(d);
    const a = i * th;
    const div = new THREE.Mesh(new THREE.BoxGeometry(0.06, R, D + 0.04), gloss('#ffffff'));
    div.position.set(Math.sin(a) * R / 2, Math.cos(a) * R / 2, 0);
    div.rotation.z = -a;
    wheel.add(div);
    // A peg at every divider: the flapper clicks over them
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 12), gloss('#e9e3ff', { metalness: 0.6, roughness: 0.2 }));
    peg.rotation.x = Math.PI / 2;
    peg.position.set(Math.sin(a) * (R + 0.1), Math.cos(a) * (R + 0.1), 0.22);
    wheel.add(peg);
  });
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(R + 0.1, 0.16, 16, 96), gloss('#2a1675', { metalness: 0.3 })));

  // Rim bulbs: one instanced mesh
  const NB = 30;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial(), NB);
  const m4 = new THREE.Matrix4(), bc = new THREE.Color('#ffe066'), tmp = new THREE.Color();
  for (let i = 0; i < NB; i++) {
    const a = (i / NB) * Math.PI * 2 + 0.1;
    bulbs.setMatrixAt(i, m4.makeTranslation(Math.sin(a) * (R + 0.1), Math.cos(a) * (R + 0.1), 0.15));
    bulbs.setColorAt(i, bc);
  }
  wheel.add(bulbs);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, D + 0.25, 48), gloss('#2a1675', { metalness: 0.3 }));
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);
  const bolt = decal(0.72, 0.72, canvasTex(256, 256, (c, w, h) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `170px ${FONT}`; c.fillText('⚡', w / 2, h / 2 + 10); }));
  bolt.position.z = (D + 0.25) / 2 + 0.01;
  wheel.add(bolt);

  // Flapper at the top: kicked by each peg going past
  const flap = new THREE.Group();
  flap.position.set(0, R + 0.35, 0.3);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 3), gloss('#ffffff'));
  fl.rotation.z = Math.PI;
  fl.position.y = -0.15;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), gloss('#ff4757'));
  pin.position.y = 0.12;
  flap.add(fl, pin);
  rig.add(flap);

  let lastPeg = 0, lastStep = -1, lastMode = '';
  return {
    group: rig,
    /** angle: how far it has turned (radians, clockwise); landed: the slice that won, or -1. */
    set(angle, landed, t, still) {
      wheel.rotation.z = -angle;
      const peg = Math.floor(angle / th);
      if (peg !== lastPeg) { lastPeg = peg; flap.rotation.z = -0.55; }
      flap.rotation.z *= still ? 0 : 0.86;
      segMats.forEach((m, i) => { m.emissiveIntensity = i === landed ? 0.35 + Math.sin(t * 9) * 0.25 : 0; });
      const mode = landed >= 0 ? 'all' : 'chase';
      const step = Math.floor(t * 10);
      if (step === lastStep && mode === lastMode) return;
      lastStep = step; lastMode = mode;
      for (let i = 0; i < NB; i++) {
        const on = mode === 'all' ? step % 2 === 0 : (i + step) % 3 === 0;
        bulbs.setColorAt(i, tmp.copy(bc).multiplyScalar(on ? 4 : 0.6));
      }
      bulbs.instanceColor.needsUpdate = true;
    }
  };
}

/* ---------------------------------------------------------------- the screen */

const QUIZ_Y = 2.95;

export function buildScreen(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const wheel = buildWheel();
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
      if (w?.spin) {
        const th = (Math.PI * 2) / WEDGES.length;
        const final = w.spin.turns * Math.PI * 2 + (Math.PI * 2 - (w.spin.to + 0.5) * th);
        const start = w.spin.until - T.spin;
        const p = clamp01((now - start) / (T.spin - 400));
        angle = (still ? (p > 0 ? 1 : 0) : spinEase(p)) * final;
        if (p >= 1) landed = w.spin.to;
      }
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

