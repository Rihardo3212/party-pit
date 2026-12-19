// Brain Board in the 3D studio: the category wall of point tiles, the shared quiz console,
// and the rules for the podiums (who is lit, what their caption says, when the studio parties).
import { THREE, FONT, C, gloss, glow, rbox, canvasTex, rr, fitText, decal, disposeTree, clamp01, easeOutBack, metal, satin } from './kit.js';
import { buildQuiz, confetti, TILE_BLUE } from './quiz.js';
import { T } from '../../engine/board.js';

const CAT_COLORS = ['#ff4757', '#3e8bff', '#22c55e', '#ffb400', '#a855f7', '#ff7a1a'];
const TILE_USED = '#1a0f4a';

/* ---------------------------------------------------------------- the wall */

function buildWall(board) {
  const g = new THREE.Group();
  const cats = board.cats, rows = board.rows;
  const TW = 2.25, TH = 0.92, GAP = 0.14, HH = 1.12;
  const W = cats.length * TW + (cats.length - 1) * GAP;
  const H = HH + rows * (TH + GAP);
  const inner = new THREE.Group();
  g.add(inner);
  // Fit any board (2×1 up to 6×5) into the same space above the podiums
  const s = Math.min(1.25, 10 / W, 4.1 / H);
  inner.scale.setScalar(s);

  const frame = rbox(W + 0.7, H + 0.7, 0.4, 0.22, metal('#3b2a8e', { roughness: 0.45 }));
  frame.position.set(0, H / 2, -0.3);
  inner.add(frame);
  for (const [w, h, x, y] of [[W + 0.5, 0.06, 0, H + 0.25], [W + 0.5, 0.06, 0, -0.25], [0.06, H + 0.5, -(W / 2 + 0.25), H / 2], [0.06, H + 0.5, W / 2 + 0.25, H / 2]]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), glow('#8b7cf0', 3));
    edge.position.set(x, y, -0.08);
    inner.add(edge);
  }
  for (const sx of [-1, 1]) {
    const leg = rbox(0.35, 3, 0.35, 0.08, metal('#3a2f6e'));
    leg.position.set(sx * (W / 2 - 0.4), -1.4, -0.3);
    inner.add(leg);
  }

  const tiles = [];
  cats.forEach((cat, ci) => {
    const color = CAT_COLORS[ci % CAT_COLORS.length];
    const x = -W / 2 + TW / 2 + ci * (TW + GAP);
    const head = new THREE.Group();
    head.position.set(x, H - HH / 2, 0);
    inner.add(head);
    head.add(rbox(TW, HH, 0.36, 0.12, satin(color)));
    const ht = canvasTex(600, 300, (c, w) => {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `100px ${FONT}`; c.fillText(cat.icon || '', w / 2, 90);
      const words = String(cat.name).split(' ');
      const two = words.length > 1 && (fitText(c, cat.name, w - 40, 76) < 60);
      c.lineWidth = 14; c.lineJoin = 'round'; c.strokeStyle = 'rgba(30,10,80,0.55)'; c.fillStyle = '#fff';
      if (two) {
        const mid = Math.ceil(words.length / 2);
        const a = words.slice(0, mid).join(' '), b = words.slice(mid).join(' ');
        const sz = Math.min(fitText(c, a, w - 40, 64), fitText(c, b, w - 40, 64));
        c.font = ` ${sz}px ${FONT}`;
        for (const [t, y] of [[a, 192], [b, 252]]) { c.strokeText(t, w / 2, y); c.fillText(t, w / 2, y); }
      } else {
        fitText(c, cat.name, w - 40, 76);
        c.strokeText(cat.name, w / 2, 222); c.fillText(cat.name, w / 2, 222);
      }
    });
    const hd = decal(TW - 0.1, (TW - 0.1) / 2, ht, { roughness: 0.5 });
    hd.position.z = 0.185;
    head.add(hd);
    tiles.push({ tile: head, ci, vi: -1, head: true });

    for (let vi = 0; vi < rows; vi++) {
      const tile = new THREE.Group();
      tile.position.set(x, H - HH - GAP - TH / 2 - vi * (TH + GAP), 0);
      inner.add(tile);
      const mat = gloss(TILE_BLUE);
      tile.add(rbox(TW, TH, 0.3, 0.1, mat));
      const vt = canvasTex(600, 250, (c, w, h) => {
        c.strokeStyle = color; c.lineWidth = 10; rr(c, 10, 10, w - 20, h - 20, 40); c.stroke();
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = C.sun; c.font = `150px ${FONT}`;
        c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowOffsetY = 8;
        c.fillText(String((vi + 1) * 100), w / 2, h / 2 + 8);
      });
      const label = decal(TW - 0.06, (TW - 0.06) * 250 / 600, vt);
      label.position.z = 0.155;
      tile.add(label);
      const halo = rbox(TW + 0.2, TH + 0.2, 0.05, 0.12, glow('#ffe066', 0));
      halo.position.z = -0.18;
      halo.visible = false;
      tile.add(halo);
      tiles.push({ tile, ci, vi, mat, label, halo, used: false });
    }
  });

  return {
    group: g, tiles,
    setUsed(used) {
      for (const tl of tiles) {
        if (tl.head) continue;
        const u = !!used[`${tl.ci}-${tl.vi}`];
        if (u === tl.used) continue;
        tl.used = u;
        tl.mat.color.set(u ? TILE_USED : TILE_BLUE);
        tl.label.visible = !u;
      }
    },
    find: (c, r) => tiles.find((tl) => tl.ci === c && tl.vi === r)
  };
}

/* ---------------------------------------------------------------- the quiz console */

/* ---------------------------------------------------------------- the screen */

const WALL_Y = 2.4, QUIZ_Y = 2.95;

export function buildScreen(scene) {
  const root = new THREE.Group();
  scene.add(root);
  let wall = null, wallSig = '';
  const quiz = buildQuiz();
  quiz.group.position.set(0, QUIZ_Y, -0.8);
  root.add(quiz.group);
  const party = confetti(scene);

  // What is showing: 'wall' | 'quiz'. The wall flips its tiles in and out itself.
  const view = { name: null, wallIn: -99, wallOut: null, pick: null };
  const st = { correctAt: null, qSig: '' };

  function ensureWall(board, t) {
    const sig = board.cats.map((c) => c.id + c.name).join('|') + '/' + board.rows;
    if (sig === wallSig) return;
    if (wall) { root.remove(wall.group); disposeTree(wall.group); }
    wallSig = sig;
    wall = buildWall(board);
    wall.group.position.set(0, WALL_Y, -1.2);
    wall.group.rotation.x = -0.04;
    root.add(wall.group);
    view.wallIn = t;
  }

  function show(name, t) {
    if (view.name === name) return;
    const from = view.name;
    view.name = name;
    if (name === 'wall') {
      quiz.hide(t);
      view.wallIn = from === 'quiz' ? t + 0.35 : t;
      view.wallOut = null;
      view.pick = null;
    } else {
      // Show the picked tile popping out of the wall for a moment, then flip to the question
      const pickDelay = from === 'wall' && view.pick ? 1.0 : 0;
      if (from === 'wall') view.wallOut = t + pickDelay;
      quiz.show(t + pickDelay + (from === 'wall' ? 0.35 : 0));
    }
  }

  /** What the screen shows for this game state. t: studio clock (s); now: game clock (ms). */
  function update(s, { t, now }) {
    const ph = s.phase;
    if (s.board) ensureWall(s.board, t);
    if (wall && s.board) wall.setUsed(s.board.used || {});
    const cur = s.current, fin = s.final;

    if (['question', 'answer', 'reveal'].includes(ph) && cur) {
      if (view.name === 'wall' && !view.pick && wall) {
        const tl = wall.find(cur.c, cur.r);
        if (tl && !tl.used) view.pick = { tl, at: t };
      }
      show('quiz', t);
      const qsig = `${cur.c}-${cur.r}|${cur.q}`;
      if (qsig !== st.qSig) { st.qSig = qsig; quiz.setOptions(cur.options); st.correctAt = null; }
      quiz.setQuestion(cur.q);
      quiz.setChips([[`${cur.icon || ''} ${cur.cat}`.trim(), CAT_COLORS[cur.c % CAT_COLORS.length]], [String(cur.value), C.sun]]);
      quiz.setMarquee(ph === 'answer' ? (s.units[cur.buzzUnit]?.color || '#ffe066') : '#ffe066', ph !== 'reveal');
      if (ph === 'question' && cur.open && cur.closeAt) quiz.setRing(cur.closeAt - now, T.buzz);
      else if (ph === 'answer' && cur.answerUntil) quiz.setRing(cur.answerUntil - now, T.answer);
      else quiz.setRing(null);

      const reveal = ph === 'reveal' && cur.correctIndex != null && cur.correctIndex >= 0;
      for (const k of quiz.keys) {
        const wrong = (cur.wrongs || []).find((w) => w.i === k.i);
        const unit = wrong && s.units[wrong.uid];
        let state = 'plain';
        if (reveal) state = k.i === cur.correctIndex ? 'correct' : (cur.chosen === k.i || wrong) ? 'wrong' : 'faded';
        else if (wrong) state = 'wrong';
        quiz.drawKey(k, unit ? [{ text: `✗ ${unit.name}`, color: unit.color || '#ff4757' }] : []);
        quiz.setKeyState(k, state, t);
      }
      if (reveal && cur.result === 'correct' && st.correctAt === null) {
        st.correctAt = t;
        const k = quiz.keys[cur.correctIndex];
        if (k) { const p = new THREE.Vector3(); k.g.getWorldPosition(p); party.fire(p, t + 0.35); }
      }
      return;
    }

    if ((ph === 'finalBet' || ph === 'finalQ' || ph === 'finalReveal') && fin) {
      show('quiz', t);
      const betting = ph === 'finalBet';
      const qsig = `final|${betting}|${fin.q}`;
      if (qsig !== st.qSig) { st.qSig = qsig; quiz.setOptions(betting ? [] : fin.options || []); quiz.replay(t); }
      if (betting) quiz.setQuestion(`The category is ${fin.icon || ''} ${fin.cat}`, { title: '⚡ FINAL ROUND ⚡' });
      else quiz.setQuestion(fin.q);
      quiz.setChips(betting ? [] : [['⚡ Final', C.sun], [`${fin.icon || ''} ${fin.cat}`.trim(), '#ff4757']]);
      quiz.setMarquee(ph === 'finalReveal' ? '#ffe066' : '#ff3b4f');
      if (betting && fin.betUntil) quiz.setRing(fin.betUntil - now, T.bet);
      else if (ph === 'finalQ' && fin.until) quiz.setRing(fin.until - now, T.final);
      else quiz.setRing(null);
      const shown = ph === 'finalReveal' && fin.revealIdx >= 0 && fin.correctIndex != null;
      for (const k of quiz.keys) {
        quiz.drawKey(k, []);
        quiz.setKeyState(k, shown ? (k.i === fin.correctIndex ? 'correct' : 'faded') : 'plain', t);
      }
      return;
    }
    show('wall', t);
  }

  function tick(t, still = false) {
    // Wall: tiles flip in (and back out), the picked tile pops forward with a glowing halo
    if (wall) {
      const vis = view.name === 'wall' || (view.wallOut !== null && t < view.wallOut + 0.8);
      wall.group.visible = vis;
      if (vis) {
        for (const tl of wall.tiles) {
          const d = 0.1 + tl.ci * 0.08 + (tl.vi + 1) * 0.07;
          let k = clamp01((t - view.wallIn - d) / 0.55);
          if (view.wallOut !== null && view.name !== 'wall') k = Math.min(k, 1 - clamp01((t - view.wallOut - d * 0.5) / 0.3));
          tl.tile.rotation.x = (1 - (still ? (k > 0 ? 1 : 0) : easeOutBack(k))) * -Math.PI * 0.5;
          tl.tile.visible = k > 0;
        }
        const pk = view.pick;
        for (const tl of wall.tiles) {
          if (tl.head) continue;
          const on = pk && pk.tl === tl;
          tl.halo.visible = !!on;
          if (!on) { tl.tile.position.z = 0; tl.tile.scale.setScalar(1); continue; }
          const p = clamp01((t - pk.at) / 0.45);
          tl.tile.position.z = easeOutBack(p) * 0.45;
          tl.tile.scale.setScalar(1 + easeOutBack(p) * 0.1);
          tl.halo.material.emissiveIntensity = (1.5 + (0.5 + Math.sin(t * 10) * 0.5) * 2) * p;
        }
      }
    }
    quiz.tick(t, still);
    if (!still) party.tick(t);
  }

  return {
    update, tick,
    dispose() { if (wall) disposeTree(wall.group); quiz.dispose(); }
  };
}

/* ---------------------------------------------------------------- podiums & big moments */

/** Who is lit, each podium's caption, who wears the crown. */
export function podiums(s) {
  const fin = s.final, cur = s.current, ph = s.phase;
  const lit = ph === 'board' ? s.turn
    : ph === 'answer' ? cur?.buzzUnit
    : ph === 'reveal' && cur?.result === 'correct' ? (cur.winner && s.units[cur.winner] ? cur.winner : cur.buzzUnit)
    : ph === 'finalReveal' && fin && fin.revealIdx >= 0 ? fin.order?.[fin.revealIdx]
    : null;
  const top = Math.max(...s.unitOrder.map((u) => s.units[u]?.score || 0));
  const leaders = s.unitOrder.filter((u) => top > 0 && (s.units[u]?.score || 0) === top);
  const out = {};
  for (const uid of s.unitOrder) {
    let status = '', color = '#ffffff';
    if (ph === 'board' && uid === s.turn) { status = 'picking…'; color = '#ffd23f'; }
    else if ((ph === 'question' || ph === 'answer') && cur?.wrongs?.some((w) => w.uid === uid)) { status = 'locked out'; color = '#ff8a9a'; }
    else if (ph === 'answer' && uid === cur?.buzzUnit) { status = 'answering…'; color = '#ffd23f'; }
    else if (ph === 'reveal' && uid === lit) { status = '✅ got it!'; color = '#5ef08f'; }
    else if (ph === 'finalBet' && fin) { const b = fin.bets?.[uid] !== undefined; status = b ? '🔒 bet locked' : '🤔 thinking…'; color = b ? '#5ef08f' : '#ffffff'; }
    else if (ph === 'finalQ' && fin) { const a = !!fin.answers?.[uid]; status = a ? '🔒 locked in' : '✍️ answering…'; color = a ? '#5ef08f' : '#ffffff'; }
    else if (ph === 'finalReveal' && fin) {
      const i = (fin.order || []).indexOf(uid);
      if (i >= 0 && i <= fin.revealIdx) {
        const a = fin.answers?.[uid];
        const ok = !!fin.judged?.[uid];
        status = `${ok ? '✅' : '❌'} ${a ? fin.options[a.i] : 'no answer'}`;
        color = ok ? '#5ef08f' : '#ff8a9a';
      } else status = '???';
    }
    out[uid] = { lit: uid === lit, status, statusColor: color, crown: leaders.length === 1 && leaders[0] === uid };
  }
  return out;
}

/** A big moment (studio flashes, crowd jumps up): a key that changes each time, and how long. */
export function party(s) {
  const cur = s.current, fin = s.final;
  if (s.phase === 'reveal' && cur?.result === 'correct') return { key: `${cur.c}-${cur.r}`, delay: 0.35, len: 3.6 };
  if (s.phase === 'finalReveal' && fin && fin.revealIdx >= 0) {
    const uid = fin.order?.[fin.revealIdx];
    if (uid && fin.judged?.[uid]) return { key: `final-${uid}`, delay: 0, len: 2.6 };
  }
  return null;
}

/** The camera: close on the question sign while a question is open (back out wide when someone buzzes, and for the answer). */
const CLOSE = new Set(['question', 'finalQ']);
export const shot = (s) => (CLOSE.has(s.phase) ? 'close' : 'wide');
