// Brain Board's big screen as 3D props: the category wall of point tiles, and the quiz
// console (a marquee question sign, category/value pills, chunky answer keys, a countdown
// ring). update() is told what the game is doing; tick() animates the changes.
import {
  THREE, FONT, BODY, C, LETTER_COLORS, gloss, glow, rbox, roundedGeo, canvasTex, rr, fitText, wrapText, decal,
  disposeTree, clamp01, easeOutBack, easeOutCubic
} from './kit.js';

const CAT_COLORS = ['#ff4757', '#3e8bff', '#22c55e', '#ffb400', '#a855f7', '#ff7a1a'];
const TILE_BLUE = '#2a1a86', TILE_USED = '#1a0f4a';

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

  const frame = rbox(W + 0.7, H + 0.7, 0.4, 0.22, gloss('#1d0e55'));
  frame.position.set(0, H / 2, -0.3);
  inner.add(frame);
  for (const [w, h, x, y] of [[W + 0.5, 0.06, 0, H + 0.25], [W + 0.5, 0.06, 0, -0.25], [0.06, H + 0.5, -(W / 2 + 0.25), H / 2], [0.06, H + 0.5, W / 2 + 0.25, H / 2]]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), glow('#8b7cf0', 3));
    edge.position.set(x, y, -0.08);
    inner.add(edge);
  }
  for (const sx of [-1, 1]) {
    const leg = rbox(0.35, 3, 0.35, 0.08, gloss('#1d0e55'));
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
    head.add(rbox(TW, HH, 0.36, 0.12, gloss(color)));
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

// Sizes in world units. The console has to fit between the banner at the top of the screen
// and the contestants' heads, so it is packed tight: pills sit on the sign's top rim.
const SW = 8.8, SH = 1.7;                  // question sign
const RIM = 0.3;                           // frame around the sign
const BW = 4.25, BH = 0.7, KGAP = 0.16;    // answer keys
const KY = 0.5;                            // first row of keys
const SY = KY + BH / 2 + 0.04 + SH / 2 + RIM; // sign centre, just above the keys

function buildQuiz() {
  const g = new THREE.Group();

  const sign = new THREE.Group();
  sign.position.y = SY;
  g.add(sign);
  const back = rbox(SW + RIM * 2, SH + RIM * 2, 0.3, 0.3, gloss('#2a1675'));
  back.position.z = -0.2;
  sign.add(back);
  sign.add(rbox(SW, SH, 0.24, 0.22, gloss('#f4f1ff', { roughness: 0.5, envMapIntensity: 0.2 })));
  const qTex = canvasTex(2048, 380);
  const qd = decal(SW - 0.2, (SW - 0.2) * 380 / 2048, qTex, { roughness: 0.4 });
  qd.position.z = 0.125;
  sign.add(qd);

  // Marquee bulbs around the sign: one instanced mesh, coloured per phase
  const perim = [];
  const bw = SW + RIM, bh = SH + RIM, step = 0.36;
  for (let x = -bw / 2; x <= bw / 2 + 0.01; x += step) perim.push([x, bh / 2], [x, -bh / 2]);
  for (let y = -bh / 2 + step; y < bh / 2 - 0.05; y += step) perim.push([-bw / 2, y], [bw / 2, y]);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshBasicMaterial(), perim.length);
  const m4 = new THREE.Matrix4(), tmp = new THREE.Color(), bulbCol = new THREE.Color('#ffe066');
  perim.forEach(([x, y], i) => { bulbs.setMatrixAt(i, m4.makeTranslation(x, y, 0.02)); bulbs.setColorAt(i, bulbCol); });
  sign.add(bulbs);

  // Two pills above the sign: category and points (the pill grows to fit its label)
  const PX = 220; // canvas pixels per world unit
  const chips = [0, 1].map(() => {
    const grp = new THREE.Group();
    grp.position.set(0, SY + SH / 2 + RIM, 0.12);
    g.add(grp);
    const mat = gloss('#ffffff');
    const pill = rbox(1, 0.5, 0.2, 0.25, mat);
    grp.add(pill);
    const tex = canvasTex(1100, 110);
    const d = decal(1100 / PX, 110 / PX, tex);
    d.position.z = 0.11;
    grp.add(d);
    return { grp, pill, mat, tex, d, sig: '', w: 1 };
  });
  function setChips(list) {
    chips.forEach((ch, i) => (ch.grp.visible = !!list[i]));
    list.forEach(([label, color], i) => {
      const ch = chips[i];
      const sig = label + color;
      if (ch.sig === sig) return;
      ch.sig = sig;
      let tw = 0;
      ch.tex.redraw((c, w, h) => {
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = color === C.sun ? C.paperInk : '#fff';
        fitText(c, label, w - 120, 62);
        tw = c.measureText(label).width;
        c.fillText(label, w / 2, h / 2 + 3);
      });
      ch.w = Math.max(0.95, tw / PX + 0.5);
      // Crop the label to the pill, so it never covers the other pill's text
      const f = Math.min(1, ch.w / (1100 / PX));
      ch.d.scale.x = f;
      ch.tex.repeat.x = f;
      ch.tex.offset.x = (1 - f) / 2;
      ch.pill.geometry.dispose();
      ch.pill.geometry = roundedGeo(ch.w, 0.5, 0.2, 0.25);
      ch.mat.color.set(color);
    });
    if (list.length < 2) { chips[0].grp.position.x = 0; return; }
    const gap = 0.25, total = chips[0].w + gap + chips[1].w;
    chips[0].grp.position.x = -total / 2 + chips[0].w / 2;
    chips[1].grp.position.x = total / 2 - chips[1].w / 2;
  }

  // Countdown ring: a dark disc with a lit arc painted on, and the seconds in the middle
  const ring = new THREE.Group();
  ring.position.set(SW / 2 + 0.55, SY + SH / 2 + 0.2, 0.2);
  g.add(ring);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 48), gloss('#1d0e55'));
  disc.rotation.x = Math.PI / 2;
  ring.add(disc);
  const rTex = canvasTex(256, 256);
  const rFace = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), new THREE.MeshBasicMaterial({ map: rTex, transparent: true, toneMapped: false }));
  rFace.position.z = 0.075;
  ring.add(rFace);
  let ringSig = '';
  function setRing(left, total) {
    ring.visible = left != null;
    if (left == null) return;
    const frac = clamp01(left / total);
    left = Math.max(0, left);
    const secs = Math.ceil(left / 1000);
    const sig = `${secs}|${Math.round(frac * 90)}`;
    if (sig === ringSig) return;
    ringSig = sig;
    rTex.redraw((c, w, h) => {
      c.lineWidth = 22; c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,255,255,0.12)';
      c.beginPath(); c.arc(w / 2, h / 2, 104, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = frac < 0.33 ? '#ff4757' : '#ffd23f';
      c.shadowColor = c.strokeStyle; c.shadowBlur = 14;
      if (frac > 0) { c.beginPath(); c.arc(w / 2, h / 2, 104, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); c.stroke(); }
      c.shadowBlur = 0;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
      c.font = `120px ${FONT}`; c.fillText(String(secs), w / 2, h / 2 + 8);
    });
  }

  // Answer keys, built per question (2 or 4 options, two columns)
  const keysGroup = new THREE.Group();
  g.add(keysGroup);
  let keys = [];
  function setOptions(opts) {
    for (const k of keys) { keysGroup.remove(k.g); disposeTree(k.g); }
    const n = opts.length;
    keys = opts.map((o, i) => {
      const kg = new THREE.Group();
      const col = i % 2, row = Math.floor(i / 2);
      const lastAlone = n % 2 === 1 && i === n - 1;
      kg.position.set(lastAlone ? 0 : (col - 0.5) * (BW + 0.3), KY - row * (BH + KGAP), 0.2);
      keysGroup.add(kg);
      const L = LETTER_COLORS[i % 4];
      const base = rbox(BW, BH, 0.3, 0.2, gloss(new THREE.Color(L).multiplyScalar(0.55)));
      base.position.z = -0.08;
      const capMat = gloss(TILE_BLUE);
      const cap = rbox(BW - 0.08, BH - 0.08, 0.26, 0.18, capMat);
      cap.position.z = 0.06;
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 40), gloss(L));
      coin.rotation.x = Math.PI / 2;
      coin.position.set(-BW / 2 + 0.42, 0, 0.21);
      const tex = canvasTex(1200, 200);
      const d = decal(BW - 0.1, (BW - 0.1) * 200 / 1200, tex);
      d.position.z = 0.275;
      kg.add(base, cap, coin, d);
      return { g: kg, capMat, tex, text: o, i, sig: null, z: 0.2, state: 'plain', at: 0 };
    });
  }
  function drawKey(k, tag, tagColor) {
    const sig = `${k.text}|${tag}|${tagColor}`;
    if (k.sig === sig) return;
    k.sig = sig;
    k.tex.redraw((c, w, h) => {
      c.textBaseline = 'middle';
      const right = tag ? 300 : 40;
      c.fillStyle = '#fff';
      c.shadowColor = 'rgba(20,8,60,0.45)'; c.shadowOffsetY = 5;
      fitText(c, k.text, w - 240 - right, 92, BODY, '800');
      c.fillText(k.text, 240, h / 2 + 4);
      c.shadowColor = 'transparent';
      c.textAlign = 'center'; c.font = `110px ${FONT}`;
      c.fillStyle = k.i === 2 ? '#3a2600' : '#fff';
      c.fillText('ABCD'[k.i], 116, h / 2 + 6);
      if (tag) {
        c.font = `800 58px ${BODY}`;
        const tw = Math.min(280, c.measureText(tag).width + 44);
        c.fillStyle = tagColor; rr(c, w - tw - 24, h / 2 - 42, tw, 84, 42); c.fill();
        c.fillStyle = '#fff'; fitText(c, tag, tw - 34, 58, BODY, '800');
        c.fillText(tag, w - 24 - tw / 2, h / 2 + 4);
      }
    });
  }

  let qSig = '';
  function setQuestion(text, { title = null } = {}) {
    const sig = `${title}|${text}`;
    if (sig === qSig) return;
    qSig = sig;
    qTex.redraw((c, w, h) => {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      if (title) {
        c.fillStyle = '#e0213a';
        fitText(c, title, w - 160, 150);
        c.fillText(title, w / 2, h * 0.36);
        c.fillStyle = C.paperInk;
        fitText(c, text, w - 200, 110);
        c.fillText(text, w / 2, h * 0.76);
        return;
      }
      c.fillStyle = C.paperInk;
      const { lines, lh } = wrapText(c, text, w - 140, h - 30, 120, { maxLines: 3, min: 54 });
      const y0 = h / 2 - ((lines.length - 1) * lh) / 2 + 6;
      lines.forEach((l, i) => c.fillText(l, w / 2, y0 + i * lh));
    });
  }

  return {
    group: g, sign, ring, keysGroup, chips,
    get keys() { return keys; },
    setOptions, drawKey, setQuestion, setChips, setRing,
    bulbs: { mesh: bulbs, n: perim.length, color: bulbCol, m4, tmp }
  };
}

/* ---------------------------------------------------------------- confetti */

function confetti(scene) {
  const N = 220;
  const cols = ['#ff4757', '#3e8bff', '#ffd23f', '#22c55e', '#ff4f8b', '#a855f7', '#ffffff'];
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.05), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), N);
  mesh.frustumCulled = false;
  const parts = [];
  const color = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 4;
    parts.push({ v: new THREE.Vector3(Math.cos(a) * sp * 0.8, 3 + Math.random() * 5, Math.sin(a) * sp * 0.4 + 1.5), r: Math.random() * 10, s: Math.random() * 8 - 4 });
    mesh.setColorAt(i, color.set(cols[i % cols.length]));
  }
  mesh.visible = false;
  scene.add(mesh);
  const origin = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  let at = -99;
  return {
    fire(pos, t) { origin.copy(pos); at = t; },
    tick(t) {
      const dt = t - at;
      mesh.visible = dt >= 0 && dt < 4;
      if (!mesh.visible) return;
      for (let i = 0; i < N; i++) {
        const pt = parts[i];
        p.set(origin.x + pt.v.x * dt, origin.y + pt.v.y * dt - 4.9 * dt * dt * 0.55, origin.z + pt.v.z * dt);
        if (p.y < 0.02) p.y = 0.02;
        e.set(pt.r + t * pt.s, pt.r * 2 + t * pt.s * 0.7, 0);
        q.setFromEuler(e);
        mesh.setMatrixAt(i, m4.compose(p, q, sc));
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

/* ---------------------------------------------------------------- the screen */

const WALL_Y = 2.4, QUIZ_Y = 2.95;

export function buildBoardScreen(scene) {
  const root = new THREE.Group();
  scene.add(root);
  let wall = null, wallSig = '';
  const quiz = buildQuiz();
  quiz.group.position.set(0, QUIZ_Y, -0.8);
  root.add(quiz.group);
  const party = confetti(scene);

  // What is showing: 'wall' | 'quiz', each with in/out times for the flip animations
  const view = { name: null, wallIn: -99, wallOut: null, quizIn: -99, quizOut: null, pick: null, at: 0 };
  const st = { marquee: '#ffe066', lit: true, keyFx: [], correctAt: null, correct: -1, qSig: '' };
  quiz.group.visible = false;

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
      if (from === 'quiz') { view.quizOut = t; view.wallIn = t + 0.35; } else view.wallIn = t;
      view.wallOut = null;
      view.pick = null;
    } else {
      // Show the picked tile popping out of the wall for a moment, then flip to the question
      const pickDelay = from === 'wall' && view.pick ? 1.0 : 0;
      if (from === 'wall') view.wallOut = t + pickDelay;
      view.quizIn = t + pickDelay + (from === 'wall' ? 0.35 : 0);
      view.quizOut = null;
    }
  }

  /**
   * What the screen shows for this game state.
   * ctx: { t, now, units } — t is the animation clock in seconds, now the game clock in ms.
   */
  function update(s, { t, now, T }) {
    const ph = s.phase;
    if (s.board) ensureWall(s.board, t);
    if (wall && s.board) wall.setUsed(s.board.used || {});
    const cur = s.current, fin = s.final;

    if (ph === 'board' || !s.board) { show('wall', t); return; }

    if (['question', 'answer', 'reveal'].includes(ph) && cur) {
      if (view.name === 'wall' && !view.pick && wall) {
        const tl = wall.find(cur.c, cur.r);
        if (tl && !tl.used) view.pick = { tl, at: t };
      }
      show('quiz', t);
      const qsig = `${cur.c}-${cur.r}|${cur.q}`;
      if (qsig !== st.qSig) {
        st.qSig = qsig;
        quiz.setOptions(cur.options);
        st.correctAt = null;
      }
      quiz.setQuestion(cur.q);
      quiz.setChips([[`${cur.icon || ''} ${cur.cat}`.trim(), CAT_COLORS[cur.c % CAT_COLORS.length]], [String(cur.value), C.sun]]);
      const buzzColor = s.units[cur.buzzUnit]?.color;
      st.marquee = ph === 'answer' ? (buzzColor || '#ffe066') : '#ffe066';
      st.lit = ph !== 'reveal';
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
        quiz.drawKey(k, unit ? `✗ ${unit.name}` : '', unit?.color || '#ff4757');
        if (state !== k.state) { k.state = state; k.at = t; }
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
      if (qsig !== st.qSig) {
        st.qSig = qsig;
        quiz.setOptions(betting ? [] : fin.options || []);
        st.correctAt = null;
        if (view.name === 'quiz' && t > view.quizIn) view.quizIn = t;
      }
      if (betting) quiz.setQuestion(`The category is ${fin.icon || ''} ${fin.cat}`, { title: '⚡ FINAL ROUND ⚡' });
      else quiz.setQuestion(fin.q);
      quiz.setChips(betting ? [] : [['⚡ Final', C.sun], [`${fin.icon || ''} ${fin.cat}`.trim(), '#ff4757']]);
      st.marquee = ph === 'finalReveal' ? '#ffe066' : '#ff3b4f';
      st.lit = true;
      if (betting && fin.betUntil) quiz.setRing(fin.betUntil - now, T.bet);
      else if (ph === 'finalQ' && fin.until) quiz.setRing(fin.until - now, T.final);
      else quiz.setRing(null);
      const shown = ph === 'finalReveal' && fin.revealIdx >= 0 && fin.correctIndex != null;
      for (const k of quiz.keys) {
        quiz.drawKey(k, '', '');
        const state = shown ? (k.i === fin.correctIndex ? 'correct' : 'faded') : 'plain';
        if (state !== k.state) { k.state = state; k.at = t; }
      }
      return;
    }
    show('wall', t);
  }

  const green = new THREE.Color(C.green), blue = new THREE.Color(TILE_BLUE), dim = new THREE.Color('#1a1240'), red = new THREE.Color('#8a1730');
  const wp = new THREE.Vector3();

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

    // Quiz console
    const qVis = view.name === 'quiz' ? t >= view.quizIn : view.quizOut !== null && t < view.quizOut + 0.5;
    quiz.group.visible = qVis;
    if (qVis) {
      const inK = clamp01((t - view.quizIn) / 0.5);
      const outK = view.name === 'quiz' ? 0 : clamp01((t - view.quizOut) / 0.35);
      const sK = still ? 1 : easeOutBack(inK) * (1 - easeOutCubic(outK));
      quiz.sign.scale.setScalar(Math.max(0.001, sK));
      for (const ch of quiz.chips) ch.grp.scale.setScalar(Math.max(0.001, still ? 1 : easeOutBack(clamp01((t - view.quizIn - 0.2) / 0.4)) * (1 - outK)));
      quiz.ring.scale.setScalar(Math.max(0.001, sK));

      // Marquee chase in the phase colour (off when the answer is revealed)
      const b = quiz.bulbs;
      const step = Math.floor(t * 8);
      if (b.last !== step || b.lastCol !== st.marquee + st.lit) {
        b.last = step; b.lastCol = st.marquee + st.lit;
        b.color.set(st.marquee);
        for (let i = 0; i < b.n; i++) {
          const on = st.lit && (i + step) % 3 === 0;
          b.mesh.setColorAt(i, b.tmp.copy(b.color).multiplyScalar(on ? 4 : st.lit ? 0.7 : 0.45));
        }
        b.mesh.instanceColor.needsUpdate = true;
      }

      quiz.keys.forEach((k) => {
        const kin = clamp01((t - view.quizIn - 0.2 - k.i * 0.1) / 0.5);
        const kk = Math.min(kin, 1 - outK);
        k.g.rotation.x = (1 - (still ? (kk > 0 ? 1 : 0) : easeOutBack(kk))) * -Math.PI / 2;
        k.g.visible = kk > 0;
        const r = clamp01((t - k.at) / 0.4);
        const er = still ? 1 : easeOutBack(r);
        if (k.state === 'correct') {
          k.g.position.z = 0.2 + er * 0.5;
          k.g.scale.setScalar(1 + er * 0.08);
          k.capMat.color.lerpColors(blue, green, r);
          k.capMat.emissive.copy(green);
          k.capMat.emissiveIntensity = r * (0.25 + Math.sin(t * 6) * 0.1);
        } else if (k.state === 'wrong') {
          k.g.position.z = 0.2 - r * 0.15;
          k.g.scale.setScalar(1);
          k.capMat.color.lerpColors(blue, red, r);
          k.capMat.emissiveIntensity = 0;
          k.g.rotation.z = still ? 0 : Math.sin(t * 34) * 0.025 * (1 - r);
        } else if (k.state === 'faded') {
          k.g.position.z = 0.2 - r * 0.25;
          k.g.scale.setScalar(1);
          k.capMat.color.lerpColors(blue, dim, r);
          k.capMat.emissiveIntensity = 0;
        } else {
          k.g.position.z = 0.2; k.g.scale.setScalar(1); k.g.rotation.z = 0;
          k.capMat.color.copy(blue); k.capMat.emissiveIntensity = 0;
        }
      });
    }
    if (!still) party.tick(t);
  }

  return {
    update, tick,
    dispose() { if (wall) disposeTree(wall.group); disposeTree(quiz.group); }
  };
}
