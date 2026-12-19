// Closest Call in the 3D studio: the shared quiz marquee sign for the question and timer,
// a chunky 3D number-line rail below it (with a gliding "?" slider while players guess,
// then coloured guess flags and a glowing green answer marker on reveal), and per-podium
// lock-in / result status lines.
import {
  THREE, FONT, BODY, C,
  rbox, canvasTex, rr, fitText, decal,
  shockwaveRing, sparkleBurst, disposeTree,
  clamp01, easeOutBack,
  metal, satin, lacquer, chrome, glow
} from './kit.js';
import { buildQuiz, confetti } from './quiz.js';
import { T, formatNum, questionById } from '../../engine/closest.js';

const CYAN = '#0891b2';
const CYAN_GLOW = '#06b6d4';
const QUIZ_Y = 2.95;
const LINE_Y = 3.06;
const LINE_Z = -0.58;
const BOARD_W = 9.0;
const BOARD_H = 1.48;
const RAIL_W = 7.9;
const RAIL_Y = -0.18;

const playersOf = (s, uid) => Object.keys(s.players || {}).filter((pid) => s.players[pid]?.unit === uid);
const colorOf = (s, pid) => (s.teamMode ? s.units[s.players[pid]?.unit]?.color : s.players[pid]?.color) || '#888';

// Map guesses + answer onto 4..96% of the rail; wide non-year spreads use a log scale
// (matching ClosestStage.svelte so 2D and 3D tell the same visual story).
function computeScale(c, rows) {
  const vals = [c.answer, ...rows.map((r) => r.n)];
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const log = !c.year && lo > 0 && hi / lo > 20;
  const f = (v) => (log ? Math.log10(v) : v);
  let a = f(lo);
  let b = f(hi);
  if (a === b) { a -= 1; b += 1; }
  const pad = (b - a) * 0.12;
  a -= pad;
  b += pad;
  const toX = (v) => {
    const frac = log && v <= 0 ? 0 : clamp01((f(v) - a) / (b - a));
    return -RAIL_W / 2 + frac * RAIL_W;
  };
  return { toX, log };
}

/* ---------------------------------------------------------------- number line prop */

function buildNumberLine() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  // Outer brushed-metal frame and dark recessed panel
  const frame = rbox(BOARD_W, BOARD_H, 0.24, 0.16, metal('#3b2a8e', { roughness: 0.42 }));
  frame.position.z = -0.1;
  const recess = rbox(BOARD_W - 0.24, BOARD_H - 0.22, 0.14, 0.12, satin('#170c47', { roughness: 0.65 }));
  recess.position.z = -0.01;
  body.add(frame, recess);

  // Glowing top and bottom accent strips (tinted per phase / double points)
  const trimMat = glow(CYAN_GLOW, 1.35);
  const topTrim = rbox(BOARD_W - 0.36, 0.055, 0.05, 0.025, trimMat);
  topTrim.position.set(0, BOARD_H / 2 - 0.06, 0.04);
  const botTrim = rbox(BOARD_W - 0.36, 0.055, 0.05, 0.025, trimMat);
  botTrim.position.set(0, -BOARD_H / 2 + 0.06, 0.04);
  body.add(topTrim, botTrim);

  // High-poly chrome rail + glowing core bar + sculpted beveled end housings + instanced ticks
  const railMat = chrome('#eef0ff');
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, RAIL_W, 32), railMat);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, RAIL_Y, 0.1);
  const railGlowMat = glow(CYAN_GLOW, 0.95);
  const railGlow = rbox(RAIL_W, 0.04, 0.04, 0.02, railGlowMat);
  railGlow.position.set(0, RAIL_Y, 0.06);
  body.add(rail, railGlow);

  const collarGeo = new THREE.TorusGeometry(0.125, 0.026, 14, 32);
  const capGeo = new THREE.CylinderGeometry(0.115, 0.125, 0.14, 32);
  const capMat = lacquer(CYAN_GLOW);
  for (const sx of [-1, 1]) {
    const cx = sx * (RAIL_W / 2 + 0.04);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(cx, RAIL_Y, 0.1);
    const collar = new THREE.Mesh(collarGeo, railMat);
    collar.position.set(cx, RAIL_Y, 0.13);
    body.add(cap, collar);
  }

  const TICK_N = 11;
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.16, 0.05), railMat, TICK_N);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < TICK_N; i++) {
    const tx = -RAIL_W / 2 + (i / (TICK_N - 1)) * RAIL_W;
    ticks.setMatrixAt(i, m4.makeTranslation(tx, RAIL_Y, 0.07));
  }
  ticks.instanceMatrix.needsUpdate = true;
  body.add(ticks);

  // Guessing mode: backboard helper text + gliding "?" slider puck
  const guessGroup = new THREE.Group();
  body.add(guessGroup);

  const promptTex = canvasTex(1920, 200);
  const promptDecal = decal(BOARD_W - 0.5, (BOARD_W - 0.5) * 200 / 1920, promptTex);
  promptDecal.position.set(0, 0.36, 0.075);
  guessGroup.add(promptDecal);

  const endsTex = canvasTex(1920, 90, (c, w, h) => {
    c.textBaseline = 'middle';
    c.font = `800 44px ${BODY}`;
    c.fillStyle = 'rgba(255,255,255,0.65)';
    c.textAlign = 'left';
    c.fillText('◄ LOW', 36, h / 2);
    c.textAlign = 'right';
    c.fillText('HIGH ►', w - 36, h / 2);
  });
  const endsDecal = decal(BOARD_W - 0.5, (BOARD_W - 0.5) * 90 / 1920, endsTex);
  endsDecal.position.set(0, -0.48, 0.075);
  guessGroup.add(endsDecal);

  const puck = new THREE.Group();
  puck.position.set(0, RAIL_Y, 0.15);
  const puckRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.12, 40), chrome());
  puckRing.rotation.x = Math.PI / 2;
  const puckBevel = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.028, 14, 40), chrome('#ffffff'));
  puckBevel.position.z = 0.055;
  const puckCore = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.14, 40), lacquer(C.sun));
  puckCore.rotation.x = Math.PI / 2;
  const puckTex = canvasTex(256, 256, (c, w, h) => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = C.paperInk;
    c.font = `182px ${FONT}`;
    c.fillText('?', w / 2, h / 2 + 10);
  });
  const puckDecal = decal(0.32, 0.32, puckTex);
  puckDecal.position.z = 0.082;
  puck.add(puckRing, puckBevel, puckCore, puckDecal);
  guessGroup.add(puck);

  // Reveal mode: dynamic guess pills, beads, stems, and the big glowing green answer flag
  const revealGroup = new THREE.Group();
  body.add(revealGroup);
  let marks = [];
  let answerObj = null;
  let emptyObj = null;

  const st = {
    mode: 'guess',
    promptSig: '',
    revealSig: '',
    inAt: -99,
    revealAt: -99,
    answerDelay: 0.6,
    accent: CYAN
  };
  const tmpCol = new THREE.Color();

  function setAccent(hex) {
    if (hex === st.accent) return;
    st.accent = hex;
    tmpCol.set(hex);
    trimMat.emissive.copy(tmpCol);
    railGlowMat.emissive.copy(tmpCol);
    capMat.color.copy(tmpCol);
  }

  function setGuess(c, t) {
    if (st.mode !== 'guess') {
      st.mode = 'guess';
      st.inAt = t;
      clearReveal();
    }
    setAccent(c.double ? C.red : CYAN);
    const line1 = c.year ? '📅 Type a year on your phone!' : `🔢 Type your guess in ${c.unit} on your phone!`;
    const line2 = '🎲 Double or Nothing: 500+ doubles your points, under 500 = 0!';
    const sig = `${line1}|${c.double}`;
    if (sig !== st.promptSig) {
      st.promptSig = sig;
      promptTex.redraw((x, w, h) => {
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = '#ffffff';
        x.shadowColor = 'rgba(10,4,36,0.55)'; x.shadowOffsetY = 5;
        fitText(x, line1, w - 80, 74);
        x.fillText(line1, w / 2, h * 0.34);
        x.shadowOffsetY = 3;
        x.fillStyle = c.double ? '#ffd23f' : '#9ee7f5';
        fitText(x, line2, w - 100, 44, BODY, '800');
        x.fillText(line2, w / 2, h * 0.76);
      });
    }
  }

  function clearReveal() {
    for (const m of marks) { revealGroup.remove(m.g); disposeTree(m.g); }
    marks = [];
    if (answerObj) { revealGroup.remove(answerObj.g); disposeTree(answerObj.g); answerObj = null; }
    if (emptyObj) { revealGroup.remove(emptyObj); disposeTree(emptyObj); emptyObj = null; }
    st.revealSig = '';
  }

  // Reusable scratch canvas for measuring pill label widths
  const measureCtx = document.createElement('canvas').getContext('2d');
  const PILL_PX = 240; // canvas pixels per world unit on guess pills

  function setReveal(s, c, q, t) {
    const players = s.order
      .filter((pid) => s.players[pid]?.unit && c.guesses?.[pid] !== undefined)
      .map((pid) => ({
        id: pid,
        name: s.players[pid].name,
        color: colorOf(s, pid),
        n: c.guesses[pid],
        ...(c.results?.[pid] || {}),
        best: c.best?.[s.players[pid].unit] === pid
      }));
    const sig = `${c.round}|${c.id}|${c.answer}|${players.map((p) => `${p.id}:${p.n}:${p.pts}`).join(',')}`;
    if (st.mode === 'reveal' && sig === st.revealSig) return;
    clearReveal();
    st.mode = 'reveal';
    st.revealSig = sig;
    st.revealAt = t;
    setAccent(players.some((p) => p.spot) ? C.sun : C.green);

    const fmt = (n) => formatNum(n, q);
    const unitText = c.unit ? ` ${c.unit}` : '';
    const { toX, log } = computeScale(c, players);

    // Optional tiny "log scale" tag when big spreads compress the axis
    if (log && players.length > 1) {
      const logTex = canvasTex(300, 70, (x, w, h) => {
        x.textAlign = 'right'; x.textBaseline = 'middle';
        x.fillStyle = 'rgba(255,255,255,0.45)';
        x.font = `800 34px ${BODY}`;
        x.fillText('log scale', w - 8, h / 2);
      });
      const ld = decal(1.1, 0.26, logTex);
      ld.position.set(BOARD_W / 2 - 0.72, -0.48, 0.08);
      revealGroup.add(ld);
      emptyObj = ld; // disposed together on clear
    }

    // Build non-overlapping player guess pills in two rows above the rail
    const sorted = [...players].sort((a, b) => a.n - b.n);
    const rowY = [0.1, 0.48];
    const rowRight = [-99, -99];
    const step = Math.min(0.22, 1.1 / Math.max(1, sorted.length));
    const halfSpan = BOARD_W / 2 - 0.22;
    const compact = sorted.length > 6;

    marks = sorted.map((p, i) => {
      const rx = toX(p.n);
      const badge = p.spot ? ' 🎯' : p.dbl ? (p.bust ? ' 💥' : ' 🎲') : '';
      const val = `${fmt(p.n)}${badge}`;
      const label = compact ? val : `${p.name} · ${val}`;

      measureCtx.font = `800 52px ${BODY}`;
      const tw = measureCtx.measureText(label).width;
      const pw = Math.max(1.38, Math.min(compact ? 1.7 : 2.8, tw / PILL_PX + 0.58));
      const ph = 0.37;

      let px = Math.max(-halfSpan + pw / 2, Math.min(halfSpan - pw / 2, rx));
      let row = 0;
      if (px - pw / 2 >= rowRight[0] + 0.08) row = 0;
      else if (px - pw / 2 >= rowRight[1] + 0.08) row = 1;
      else row = rowRight[0] <= rowRight[1] ? 0 : 1;
      if (px - pw / 2 < rowRight[row] + 0.06) {
        px = Math.min(halfSpan - pw / 2, rowRight[row] + 0.06 + pw / 2);
      }
      rowRight[row] = Math.max(rowRight[row], px + pw / 2);
      const py = rowY[row];

      const mg = new THREE.Group();
      revealGroup.add(mg);

      // High-poly bead + chrome collar on the 3D rail at the exact guess value
      const bead = new THREE.Group();
      bead.position.set(rx, RAIL_Y, 0.14);
      bead.add(
        new THREE.Mesh(new THREE.SphereGeometry(0.125, 24, 18), lacquer(p.color)),
        new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 10, 28), railMat)
      );
      mg.add(bead);

      // Stem connecting the bead on the rail to the bottom of the pill
      const dx = px - rx;
      const dy = (py - ph / 2) - RAIL_Y;
      const len = Math.hypot(dx, dy);
      const stem = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, Math.max(0.05, len), 0.03),
        satin(p.color)
      );
      stem.position.set((rx + px) / 2, RAIL_Y + dy / 2, 0.09);
      stem.rotation.z = -Math.atan2(dx, dy);
      mg.add(stem);

      // Glossy coloured pill with player name + guess
      const pill = new THREE.Group();
      pill.position.set(px, py, 0.14 + row * 0.03);
      const box = rbox(pw, ph, 0.11, 0.16, satin(p.color, { opacity: p.best ? 1 : 0.72, transparent: !p.best }));
      pill.add(box);
      const cw = Math.max(320, Math.round(pw * PILL_PX));
      const ch = 112;
      const tex = canvasTex(cw, ch, (x, w, h) => {
        if (p.spot) {
          x.strokeStyle = C.sun; x.lineWidth = 8;
          rr(x, 6, 6, w - 12, h - 12, 38); x.stroke();
        }
        x.textAlign = 'center'; x.textBaseline = 'middle';
        fitText(x, label, w - 64, 52, BODY, '800');
        x.lineJoin = 'round'; x.lineWidth = 10; x.strokeStyle = 'rgba(18,8,50,0.75)';
        x.strokeText(label, w / 2, h / 2 + 2);
        x.fillStyle = '#ffffff';
        x.fillText(label, w / 2, h / 2 + 2);
      });
      const d = decal(pw - 0.06, (pw - 0.06) * ch / cw, tex);
      d.position.z = 0.06;
      pill.add(d);
      mg.add(pill);

      return { g: mg, pill, bead, stem, py, delay: 0.2 + i * step };
    });

    if (!sorted.length) {
      const noTex = canvasTex(1400, 140, (x, w, h) => {
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = 'rgba(255,255,255,0.85)';
        x.font = `800 66px ${BODY}`;
        x.fillText('Nobody guessed this round!', w / 2, h / 2);
      });
      const nd = decal(5.6, 0.56, noTex);
      nd.position.set(0, 0.28, 0.09);
      revealGroup.add(nd);
      emptyObj = nd;
    }

    // Glowing green Answer Flag on and below the rail
    st.answerDelay = sorted.length ? 0.55 + sorted.length * step : 0.25;
    const ax = sorted.length ? toX(c.answer) : 0;
    const ansLabel = `✅ ${fmt(c.answer)}${unitText}`;
    measureCtx.font = `86px ${FONT}`;
    const aw = Math.max(2.35, Math.min(5.5, measureCtx.measureText(ansLabel).width / 210 + 0.88));
    const fx = Math.max(-halfSpan + aw / 2, Math.min(halfSpan - aw / 2, ax));

    const ag = new THREE.Group();
    revealGroup.add(ag);

    // Bright green needle straddling the exact answer spot on the rail
    const needle = rbox(0.1, 0.44, 0.14, 0.04, glow(C.green, 1.45));
    needle.position.set(ax, RAIL_Y - 0.02, 0.16);
    ag.add(needle);

    // Rounded green answer banner cleanly inside the lower rail zone (clear of player crowns)
    const flagY = -0.47;
    const ah = 0.45;
    const flag = new THREE.Group();
    flag.position.set(fx, flagY, 0.22);
    const flagMat = lacquer('#1ec95c', { emissive: C.green, emissiveIntensity: 0.34 });
    const flagBox = rbox(aw, ah, 0.18, 0.18, flagMat);
    flag.add(flagBox);
    const fw = Math.max(512, Math.round(aw * 240));
    const fh = 128;
    const fTex = canvasTex(fw, fh, (x, w, h) => {
      x.strokeStyle = 'rgba(255,255,255,0.72)'; x.lineWidth = 7;
      rr(x, 6, 6, w - 12, h - 12, 42); x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle';
      fitText(x, ansLabel, w - 92, 74);
      x.lineJoin = 'round'; x.lineWidth = 11; x.strokeStyle = 'rgba(6,48,20,0.75)';
      x.strokeText(ansLabel, w / 2, h / 2 + 4);
      x.fillStyle = '#ffffff';
      x.fillText(ansLabel, w / 2, h / 2 + 4);
    });
    const fd = decal(aw - 0.1, (aw - 0.1) * fh / fw, fTex);
    fd.position.z = 0.095;
    flag.add(fd);
    ag.add(flag);

    answerObj = { g: ag, flag, flagMat, needle, fx, ax, flagY };
  }

  function tick(t, still = false) {
    const inK = clamp01((t - st.inAt) / 0.5);
    const sK = still ? 1 : easeOutBack(inK);
    body.scale.setScalar(Math.max(0.001, sK));

    const guessing = st.mode === 'guess';
    guessGroup.visible = guessing;
    revealGroup.visible = !guessing;

    if (guessing) {
      puck.position.x = still ? 0 : Math.sin(t * 1.15) * (RAIL_W * 0.36);
      puck.rotation.z = still ? 0 : Math.sin(t * 2.3) * 0.08;
      return;
    }

    const dt = t - st.revealAt;
    for (const m of marks) {
      const k = clamp01((dt - m.delay) / 0.38);
      const vis = still || k > 0;
      m.g.visible = vis;
      if (!vis) continue;
      const e = still ? 1 : easeOutBack(k);
      m.pill.scale.setScalar(Math.max(0.001, e));
      m.pill.position.y = m.py + (1 - e) * 0.32;
      m.bead.scale.setScalar(Math.max(0.001, e));
      m.stem.scale.y = Math.max(0.001, clamp01(k * 1.4));
    }

    if (answerObj) {
      const ak = clamp01((dt - st.answerDelay) / 0.45);
      const vis = still || ak > 0;
      answerObj.g.visible = vis;
      if (vis) {
        const ae = still ? 1 : easeOutBack(ak);
        answerObj.flag.scale.setScalar(Math.max(0.001, ae));
        answerObj.flag.position.y = answerObj.flagY + (1 - ae) * 0.45;
        answerObj.needle.scale.y = Math.max(0.001, ae);
        answerObj.flagMat.emissiveIntensity = still ? 0.34 : 0.32 + Math.sin(t * 5) * 0.1;
      }
    }
  }

  return {
    group: g,
    setGuess,
    setReveal,
    tick,
    get answerDelay() { return st.answerDelay; },
    answerWorld(out) {
      if (answerObj) answerObj.flag.getWorldPosition(out);
      else g.getWorldPosition(out);
      return out;
    },
    show(t) { st.inAt = t; },
    dispose() { clearReveal(); disposeTree(g); }
  };
}

/* ---------------------------------------------------------------- the screen */

export function buildScreen(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const quiz = buildQuiz();
  quiz.group.position.set(0, QUIZ_Y, -0.8);
  quiz.show(0);
  root.add(quiz.group);

  const line = buildNumberLine();
  line.group.position.set(0, LINE_Y, LINE_Z);
  line.show(0);
  root.add(line.group);

  const party = confetti(scene);
  const answerWave = shockwaveRing(scene, { maxRadius: 2.5, dur: 0.8 });
  const answerSpark = sparkleBurst(scene, { count: 48, dur: 1.25, spread: 2.2 });
  const st = { qSig: '', burst: null };
  const burstPos = new THREE.Vector3();

  function update(s, { t, now }) {
    const c = s.close;
    if (!c) return;
    const q = questionById(c.id);
    if (!q) return;

    const reveal = s.phase === 'creveal';
    const qsig = `${c.round}|${c.id}`;
    if (qsig !== st.qSig) {
      st.qSig = qsig;
      st.burst = null;
      quiz.setOptions([]);
      quiz.setPlaque(null);
      quiz.replay(t);
      line.show(t);
    }

    quiz.setQuestion(c.q);
    quiz.setChips([
      [c.year ? '📅 Answer with a year' : `🔢 Answer in ${c.unit}`, CYAN],
      c.double ? [`⚡ Q${c.round}/${c.rounds} · 2× points!`, C.red] : [`Question ${c.round} of ${c.rounds}`, C.sun]
    ]);
    quiz.setMarquee(c.double ? C.red : CYAN_GLOW, !reveal);
    quiz.setRing(!reveal && c.until ? c.until - now : null, T.guess + T.intro);

    if (reveal) {
      line.setReveal(s, c, q, t);
      if (st.burst !== qsig) {
        st.burst = qsig;
        line.answerWorld(burstPos);
        const fireAt = t + line.answerDelay;
        answerWave.fire(burstPos, C.green, fireAt, { flat: false });
        const anyWon = Object.values(c.gained || {}).some((p) => p > 0);
        if (anyWon) {
          party.fire(burstPos, fireAt);
          answerSpark.fire(burstPos, C.sun, fireAt);
        }
      }
    } else {
      line.setGuess(c, t);
    }
  }

  function tick(t, still = false) {
    quiz.tick(t, still);
    line.tick(t, still);
    if (!still) {
      party.tick(t);
      answerWave.tick(t);
      answerSpark.tick(t);
    }
  }

  return {
    update,
    tick,
    dispose() { quiz.dispose(); line.dispose(); answerWave.dispose(); answerSpark.dispose(); }
  };
}

/* ---------------------------------------------------------------- podiums & big moments */

export function podiums(s) {
  const c = s.close;
  const ph = s.phase;
  const q = c ? questionById(c.id) : null;
  const fmt = (n) => formatNum(n, q);
  const top = Math.max(0, ...s.unitOrder.map((u) => s.units[u]?.score || 0));
  const leaders = s.unitOrder.filter((u) => top > 0 && (s.units[u]?.score || 0) === top);
  const bestPts = c && ph === 'creveal' ? Math.max(0, ...Object.values(c.gained || {})) : 0;

  const out = {};
  for (const uid of s.unitOrder) {
    let status = '';
    let color = '#ffffff';
    let lit = false;
    const members = playersOf(s, uid);

    if (c && ph === 'cguess') {
      const guessed = members.filter((pid) => c.guesses?.[pid] !== undefined);
      const anyDbl = guessed.some((pid) => c.dbl?.[pid]);
      if (members.length > 1) {
        if (!guessed.length) status = 'thinking…';
        else {
          status = `${anyDbl ? '🎲' : '🔒'} ${guessed.length}/${members.length} in`;
          color = guessed.length === members.length ? '#5ef08f' : '#ffffff';
        }
      } else if (guessed.length) {
        status = anyDbl ? '🎲 double or nothing' : '🔒 locked in';
        color = anyDbl ? '#ffd23f' : '#5ef08f';
      } else {
        status = 'thinking…';
      }
    } else if (c && ph === 'creveal') {
      const bestPid = c.best?.[uid] ?? members.find((pid) => c.guesses?.[pid] !== undefined);
      const pts = c.gained?.[uid] || 0;
      if (bestPid && c.guesses?.[bestPid] !== undefined) {
        const n = c.guesses[bestPid];
        const r = c.results?.[bestPid];
        if (r?.bust && pts === 0) {
          status = `${fmt(n)} 💥 Bust!`;
          color = '#ff8a9a';
        } else {
          const badge = r?.spot ? ' 🎯' : r?.dbl ? ' 🎲' : '';
          status = `${fmt(n)}${badge} · +${pts}`;
          lit = bestPts > 0 && pts === bestPts;
          color = r?.spot || lit ? '#ffd23f' : pts > 0 ? '#5ef08f' : '#ffffff';
        }
      } else {
        status = 'no guess';
        color = '#ff8a9a';
      }
    }

    out[uid] = { lit, status, statusColor: color, crown: leaders.length === 1 && leaders[0] === uid };
  }
  return out;
}

export function party(s) {
  const c = s.close;
  if (s.phase !== 'creveal' || !c) return null;
  const anyWon = Object.values(c.gained || {}).some((p) => p > 0);
  if (!anyWon) return null;
  const n = Object.keys(c.guesses || {}).length;
  const step = Math.min(0.22, 1.1 / Math.max(1, n));
  return { key: `close-${c.round}`, delay: 0.55 + n * step, len: 3.4 };
}

/** Close on the question + slider while guessing; pull out wide to show all podiums on reveal. */
const CLOSE = new Set(['cguess']);
export const shot = (s) => (CLOSE.has(s.phase) ? 'close' : 'wide');
