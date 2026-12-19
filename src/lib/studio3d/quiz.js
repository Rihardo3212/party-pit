// The quiz console of the 3D studio, shared by the quiz games: a marquee question sign,
// two pills on its rim (category, points), a countdown ring, chunky answer keys (or one wide
// plaque for number questions), and a confetti burst. show()/hide() flip it in and out;
// tick() animates it.
import { THREE, FONT, BODY, C, LETTER_COLORS, gloss, rbox, roundedGeo, canvasTex, rr, fitText, wrapText, decal, disposeTree, clamp01, easeOutBack, easeOutCubic, metal, matte, lacquer } from './kit.js';

export const TILE_BLUE = '#2a1a86';

// Sizes in world units. The console has to fit between the banner at the top of the screen
// and the contestants' heads, so it is packed tight: pills sit on the sign's top rim.
const SW = 8.8, SH = 1.7;                  // question sign
const RIM = 0.3;                           // frame around the sign
const BW = 4.25, BH = 0.7, KGAP = 0.16;    // answer keys
const KY = 0.5;                            // first row of keys
const SY = KY + BH / 2 + 0.04 + SH / 2 + RIM; // sign centre, just above the keys

export function buildQuiz() {
  const g = new THREE.Group();

  const sign = new THREE.Group();
  sign.position.y = SY;
  g.add(sign);
  const back = rbox(SW + RIM * 2, SH + RIM * 2, 0.3, 0.3, metal('#3b2a8e', { roughness: 0.45 }));
  back.position.z = -0.2;
  sign.add(back);
  sign.add(rbox(SW, SH, 0.24, 0.22, matte('#f4f1ff', { roughness: 0.7, envMapIntensity: 0.25 })));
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

  // Two pills on the sign's top rim (the pill grows to fit its label)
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
  /** list: up to two [label, colour] pairs. */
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
        const darkText = color === C.sun;
        if (!darkText) { c.shadowColor = 'rgba(15,6,45,0.55)'; c.shadowOffsetY = 3; }
        c.fillStyle = darkText ? C.paperInk : '#fff';
        fitText(c, label, w - 180, 56);
        tw = c.measureText(label).width;
        c.fillText(label, w / 2, h / 2 + 2);
      });
      ch.w = Math.max(1.15, Math.min(1100 / PX, tw / PX + 0.78));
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
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 48), matte('#1d0e55'));
  disc.rotation.x = Math.PI / 2;
  ring.add(disc);
  const rTex = canvasTex(256, 256);
  const rFace = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), new THREE.MeshBasicMaterial({ map: rTex, transparent: true, toneMapped: false }));
  rFace.position.z = 0.075;
  ring.add(rFace);
  let ringSig = '';
  /** left: ms to go (null hides the ring); total: the full time. */
  function setRing(left, total) {
    ring.visible = left != null;
    if (left == null) return;
    left = Math.max(0, left);
    const frac = clamp01(left / total);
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

  // Answer keys, built per question (2 to 4 options, two columns)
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
      const base = rbox(BW, BH, 0.3, 0.2, metal(new THREE.Color(L).multiplyScalar(0.6), { roughness: 0.4 }));
      base.position.z = -0.08;
      const capMat = gloss(TILE_BLUE);
      const cap = rbox(BW - 0.08, BH - 0.08, 0.26, 0.18, capMat);
      cap.position.z = 0.06;
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 40), lacquer(L));
      coin.rotation.x = Math.PI / 2;
      coin.position.set(-BW / 2 + 0.42, 0, 0.21);
      const tex = canvasTex(1200, 200);
      const d = decal(BW - 0.1, (BW - 0.1) * 200 / 1200, tex);
      d.position.z = 0.275;
      kg.add(base, cap, coin, d);
      return { g: kg, capMat, tex, text: o, i, sig: null, state: 'plain', at: 0 };
    });
  }
  /** tags: [{ text, color }] little name pills on the right of the key (who picked it, who got it wrong). */
  function drawKey(k, tags = []) {
    const sig = `${k.text}|${JSON.stringify(tags)}`;
    if (k.sig === sig) return;
    k.sig = sig;
    k.tex.redraw((c, w, h) => {
      c.textBaseline = 'middle';
      // Name pills, right to left; the more names, the shorter each one
      const max = tags.length > 2 ? 170 : tags.length === 2 ? 230 : 300;
      let x = w - 20;
      for (const tag of tags.slice(0, 4)) {
        c.font = `800 54px ${BODY}`;
        const tw = Math.min(max, c.measureText(tag.text).width + 40);
        c.fillStyle = tag.color; rr(c, x - tw, h / 2 - 40, tw, 80, 40); c.fill();
        c.fillStyle = '#fff'; c.textAlign = 'center';
        fitText(c, tag.text, tw - 30, 54, BODY, '800');
        c.fillText(tag.text, x - tw / 2, h / 2 + 4);
        x -= tw + 12;
      }
      c.textAlign = 'left';
      c.fillStyle = '#fff';
      c.shadowColor = 'rgba(20,8,60,0.45)'; c.shadowOffsetY = 5;
      fitText(c, k.text, x - 260, 92, BODY, '800');
      c.fillText(k.text, 240, h / 2 + 4);
      c.shadowColor = 'transparent';
      c.textAlign = 'center'; c.font = `110px ${FONT}`;
      c.fillStyle = k.i === 2 ? '#3a2600' : '#fff';
      c.fillText('ABCD'[k.i], 116, h / 2 + 6);
    });
  }

  // Number questions: one wide plaque where the keys go ("type a number", then the answer)
  const plaque = new THREE.Group();
  const PW = BW * 2 + 0.3, PH = BH * 1.3;
  plaque.position.set(0, KY - (BH + KGAP) / 2, 0.2);
  g.add(plaque);
  const pMat = gloss(TILE_BLUE);
  const pBase = rbox(PW, PH, 0.3, 0.24, metal('#2a1d70', { roughness: 0.45 }));
  pBase.position.z = -0.08;
  const pCap = rbox(PW - 0.1, PH - 0.1, 0.26, 0.2, pMat);
  pCap.position.z = 0.06;
  const pTex = canvasTex(2400, 260);
  const pd = decal(PW - 0.3, (PW - 0.3) * 260 / 2400, pTex);
  pd.position.z = 0.2;
  plaque.add(pBase, pCap, pd);
  plaque.visible = false;
  const pState = { text: null, state: 'plain', at: 0 };
  /** text null hides it; state 'plain' | 'correct'. */
  function setPlaque(text, state = 'plain', t = 0) {
    if (text !== pState.text) {
      pState.text = text;
      if (text) pTex.redraw((c, w, h) => {
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
        c.shadowColor = 'rgba(20,8,60,0.45)'; c.shadowOffsetY = 6;
        fitText(c, text, w - 120, 130);
        c.fillText(text, w / 2, h / 2 + 8);
      });
    }
    if (state !== pState.state) { pState.state = state; pState.at = t; }
  }

  // Show / hide (flip in and out) and the marquee colour
  const anim = { inAt: -99, outAt: -99, marquee: '#ffe066', lit: true };
  const green = new THREE.Color(C.green), blue = new THREE.Color(TILE_BLUE), dim = new THREE.Color('#1a1240'), red = new THREE.Color('#8a1730');

  function animKey(obj, mat, state, at, t, still) {
    const r = clamp01((t - at) / 0.4);
    const er = still ? 1 : easeOutBack(r);
    const z0 = 0.2;
    if (state === 'correct') {
      obj.position.z = z0 + er * 0.5;
      obj.scale.setScalar(1 + er * 0.08);
      mat.color.lerpColors(blue, green, r);
      mat.emissive.copy(green);
      mat.emissiveIntensity = r * (0.25 + Math.sin(t * 6) * 0.1);
    } else if (state === 'wrong') {
      obj.position.z = z0 - r * 0.15;
      obj.scale.setScalar(1);
      mat.color.lerpColors(blue, red, r);
      mat.emissiveIntensity = 0;
      obj.rotation.z = still ? 0 : Math.sin(t * 34) * 0.025 * (1 - r);
    } else if (state === 'faded') {
      obj.position.z = z0 - r * 0.25;
      obj.scale.setScalar(1);
      mat.color.lerpColors(blue, dim, r);
      mat.emissiveIntensity = 0;
    } else {
      obj.position.z = z0; obj.scale.setScalar(1); obj.rotation.z = 0;
      mat.color.copy(blue); mat.emissiveIntensity = 0;
    }
  }

  function tick(t, still = false) {
    const shown = anim.outAt === null ? t >= anim.inAt : t < anim.outAt + 0.5;
    g.visible = shown;
    if (!shown) return;
    const inK = clamp01((t - anim.inAt) / 0.5);
    const outK = anim.outAt === null ? 0 : clamp01((t - anim.outAt) / 0.35);
    const sK = still ? 1 : easeOutBack(inK) * (1 - easeOutCubic(outK));
    sign.scale.setScalar(Math.max(0.001, sK));
    ring.scale.setScalar(Math.max(0.001, sK));
    const cK = still ? 1 : easeOutBack(clamp01((t - anim.inAt - 0.2) / 0.4)) * (1 - outK);
    for (const ch of chips) ch.grp.scale.setScalar(Math.max(0.001, cK));

    // Marquee chase in the phase colour (dim when the answer is out)
    const step = Math.floor(t * 8);
    if (bulbs.last !== step || bulbs.lastCol !== anim.marquee + anim.lit) {
      bulbs.last = step; bulbs.lastCol = anim.marquee + anim.lit;
      bulbCol.set(anim.marquee);
      for (let i = 0; i < perim.length; i++) {
        const on = anim.lit && (i + step) % 3 === 0;
        bulbs.setColorAt(i, tmp.copy(bulbCol).multiplyScalar(on ? 4 : anim.lit ? 0.7 : 0.45));
      }
      bulbs.instanceColor.needsUpdate = true;
    }

    const flip = (obj, delay) => {
      const kk = Math.min(clamp01((t - anim.inAt - 0.2 - delay) / 0.5), 1 - outK);
      obj.rotation.x = (1 - (still ? (kk > 0 ? 1 : 0) : easeOutBack(kk))) * -Math.PI / 2;
      obj.visible = kk > 0;
    };
    keys.forEach((k) => { flip(k.g, k.i * 0.1); animKey(k.g, k.capMat, k.state, k.at, t, still); });
    if (pState.text) { flip(plaque, 0); animKey(plaque, pMat, pState.state, pState.at, t, still); }
    else plaque.visible = false;
  }

  g.visible = false;
  return {
    group: g,
    get keys() { return keys; },
    setOptions, drawKey, setQuestion, setChips, setRing, setPlaque, tick,
    /** The colour of the bulbs, and whether they chase. */
    setMarquee(color, lit = true) { anim.marquee = color; anim.lit = lit; },
    setKeyState(k, state, t) { if (state !== k.state) { k.state = state; k.at = t; } },
    show(t) { anim.inAt = t; anim.outAt = null; },
    hide(t) { if (anim.outAt === null) anim.outAt = t; },
    /** Flip in again (a new question while already showing). */
    replay(t) { if (anim.outAt === null && t > anim.inAt) anim.inAt = t; },
    get showing() { return anim.outAt === null; },
    dispose() { disposeTree(g); }
  };

  function setQuestion(text, { title = null, titleColor = '#e0213a' } = {}) {
    const sig = `${title}|${titleColor}|${text}`;
    if (sig === setQuestion.sig) return;
    setQuestion.sig = sig;
    qTex.redraw((c, w, h) => {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      if (title) {
        c.fillStyle = titleColor;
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
}

/* ---------------------------------------------------------------- confetti */

export function confetti(scene) {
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
    /** Burst from a world position at time t (seconds, the studio clock). */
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
