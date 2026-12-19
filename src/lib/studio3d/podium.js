// A contestant podium for the 3D studio: name and score on the front panel, a buzzer on top,
// the player's character (or the whole team) standing behind it, and a coloured spotlight
// from the rig that comes on when it's their turn.
import { buildMii, animateMii, buildCrown3D } from '../mii3d.js';
import { isChar, cleanChar, PARTS, PALETTE } from '../character.js';
import { THREE, pattern, FONT, BODY, C, gloss, glow, rbox, canvasTex, rr, fitText, decal, bulbChain, disposeTree, easeOutCubic, clamp01, satin, lacquer, matte, metal, chrome } from './kit.js';

// Bots and players without a character still get one: always the same one for the same id.
function seededChar(id) {
  let h = 2166136261;
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const c = { v: 1 };
  for (const [k, n] of Object.entries(PARTS)) c[k] = Math.floor(rnd() * n);
  for (const [k, p] of Object.entries(PALETTE)) c[k] = Math.floor(rnd() * p.length);
  c.sk = Math.floor(rnd() * 7);
  c.hc = Math.floor(rnd() * 7);
  for (const k of ['gl', 'ht', 'ex', 'mk', 'fh']) if (rnd() < 0.7) c[k] = 0;
  return cleanChar(c);
}

// A list of characters, or ids for players without one (they get a made-up one)
const charsOf = (list) => (list.length ? list : ['?']).map((c) => (isChar(c) ? c : seededChar(c)));
const keyOf = (chars) => JSON.stringify(chars);

/** "cheer" isn't a face: it's a happy face with the cheer pose. */
const faceOf = (mood) => (mood === 'cheer' ? ['happy', 'cheer'] : [mood || 'idle', 'idle']);

export function podium({ width = 1.5 } = {}) {
  const g = new THREE.Group();
  let color = '#ffffff';

  // Grooved panels on the sides, glitter in the coloured top
  const bodyMat = satin('#3b28b0', { bumpMap: pattern('ribs'), bumpScale: 2.5 });
  const body = rbox(width, 1.05, 0.95, 0.14, bodyMat);
  body.position.y = 0.525;
  const capMat = lacquer(color, { metalness: 0.35, roughness: 0.4, roughnessMap: pattern('flake') });
  const cap = rbox(width + 0.12, 0.16, 1.07, 0.07, capMat);
  cap.position.y = 1.1;
  const stripMat = glow(color, 0.6);
  const strip = rbox(width - 0.1, 0.06, 0.04, 0.02, stripMat);
  strip.position.set(0, 0.97, 0.49);
  const footMat = matte('#222');
  const foot = rbox(width + 0.16, 0.1, 1.1, 0.05, footMat);
  foot.position.y = 0.05;
  g.add(body, cap, strip, foot);

  const capBulbs = [];
  for (let i = 0; i < 11; i++) capBulbs.push(new THREE.Vector3(-width / 2 + 0.06 + i * (width - 0.12) / 10, 1.1, 0.545));
  const bulbs = bulbChain(capBulbs, { size: 0.035, colors: ['#ffe9a0'], every: 3, speed: 3.5, off: 0.5 });
  g.add(bulbs);

  const poolTex = canvasTex(256, 256);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), new THREE.MeshBasicMaterial({
    map: poolTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.03;
  g.add(pool);

  // Front panel: name, score, and a small status line ("answering…", "bet 300")
  const panel = canvasTex(512, 300);
  const face = decal(width - 0.2, (width - 0.2) * 300 / 512, panel);
  face.position.set(0, 0.52, 0.48);
  g.add(face);

  const btnBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.06, 32), metal('#2a2a33', { roughness: 0.35 }));
  btnBase.position.set(0, 1.21, 0.22);
  const btnMat = gloss(color, { emissive: color, emissiveIntensity: 0.15 });
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), btnMat);
  btn.scale.y = 0.6;
  btn.position.set(0, 1.23, 0.22);
  g.add(btnBase, btn);

  const key = new THREE.SpotLight(color, 0, 14, 0.42, 0.5, 1.5);
  key.position.set(0, 7.5, 2.5);
  key.target.position.set(0, 1.2, -0.3);
  g.add(key, key.target);

  // Floating "+300" / "−200" over the podium when the score changes
  const popTex = canvasTex(512, 200);
  const pop = new THREE.Sprite(new THREE.SpriteMaterial({ map: popTex, transparent: true, depthWrite: false, depthTest: false }));
  pop.scale.set(1.9, 0.74, 1);
  pop.renderOrder = 10;
  pop.visible = false;
  g.add(pop);

  // Wedge Rush: a little pie on a stand at the podium's right corner, one slice per category
  // (on an arm at the podium's side, so it never covers the player's face)
  const pie = new THREE.Group();
  pie.position.set(width / 2 + 0.36, 0.78, 0.2);
  pie.rotation.set(-0.1, -0.2, 0);
  pie.visible = false;
  g.add(pie);
  const pieArm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 10), chrome());
  pieArm.rotation.z = Math.PI / 2;
  pieArm.position.set(-0.3, 0, -0.06);
  pie.add(pieArm);
  const pieBack = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 40), gloss('#ffffff'));
  pieBack.rotation.x = Math.PI / 2;
  pieBack.position.z = -0.03;
  pie.add(pieBack);
  let slices = [], pieSig = '';

  // Showdown final: a column of stars on a pole standing on the podium's back corner, beside
  // the player's head (stars won so far)
  const starCol = new THREE.Group();
  starCol.position.set(width / 2 - 0.02, 1.12, -0.3);
  starCol.visible = false;
  g.add(starCol);
  const starPoleMat = metal('#d9d2ff', { roughness: 0.3 });
  const starPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.3, 10), starPoleMat);
  starPole.position.set(0, 0.65, -0.08);
  starCol.add(starPole);
  let stars = [];
  const gold = new THREE.Color('#ffc400'), starDark = new THREE.Color('#4b3a9a');
  function starGeo() {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.08 : 0.185, a = (i / 10) * Math.PI * 2;
      sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
    }
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 });
    geo.translate(0, 0, -0.03);
    return geo;
  }
  /** p: { n: stars won, max } or null (no stars). A star won while we watch pops and spins. */
  function setStars(p, t) {
    starCol.visible = !!p;
    if (!p) return;
    if (stars.length !== p.max) {
      for (const x of stars) { starCol.remove(x.m); x.m.geometry.dispose(); x.m.material.dispose(); }
      stars = Array.from({ length: p.max }, (_, i) => {
        const m = new THREE.Mesh(starGeo(), metal('#ffc400', { emissive: '#ffc400', emissiveIntensity: 0, roughness: 0.25, roughnessMap: null }));
        m.position.y = 0.42 + i * 0.4;
        m.castShadow = true;
        starCol.add(m);
        return { m, on: null, at: -99 };
      });
    }
    stars.forEach((x, i) => {
      const on = i < p.n;
      if (x.on === on) return;
      x.at = x.on === null ? -99 : t;
      x.on = on;
    });
  }
  function tickStars(t, still) {
    if (!starCol.visible) return;
    stars.forEach((x, i) => {
      const k = clamp01((t - x.at) / 1.2);
      const fresh = t - x.at < 3 && !still;
      x.m.material.color.copy(x.on ? gold : starDark);
      x.m.material.emissiveIntensity = x.on ? (fresh ? 1.2 + Math.sin(t * 6) * 0.5 : 0.45) : 0;
      x.m.scale.setScalar(x.on ? (fresh ? 1 + Math.sin(Math.PI * k) * 0.5 : 1) : 0.8);
      x.m.rotation.y = still ? 0 : x.on && fresh ? easeOutCubic(k) * Math.PI * 4 : Math.sin(t * 1.4 + i + st.phase) * 0.25;
    });
  }

  const st = {
    name: '', status: '', statusColor: '#ffffff', score: null, shown: 0, from: 0, scoreAt: 0,
    lit: false, mood: 'idle', crown: false, popAt: -10, charKey: '', rigs: [], phase: Math.random() * 10
  };

  function drawPanel() {
    panel.redraw((x, w, h) => {
      x.clearRect(0, 0, w, h);
      x.fillStyle = '#140838'; rr(x, 14, 14, w - 28, h - 28, 34); x.fill();
      x.lineWidth = 8; x.strokeStyle = color; rr(x, 14, 14, w - 28, h - 28, 34); x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = '#ffffff';
      fitText(x, st.name, w - 80, 70);
      x.fillText(st.name, w / 2, st.status ? 82 : 96);
      x.fillStyle = C.sun;
      const v = Math.round(st.shown);
      fitText(x, String(v), w - 80, st.status ? 104 : 120);
      x.fillText(String(v), w / 2, st.status ? 170 : 200);
      if (st.status) {
        x.fillStyle = st.statusColor;
        fitText(x, st.status, w - 90, 46, BODY, '800');
        x.fillText(st.status, w / 2, 248);
      }
    });
  }

  function setColor(c) {
    if (c === color) return;
    color = c;
    capMat.color.set(c);
    stripMat.color.set(c); stripMat.emissive.set(c);
    btnMat.color.set(c); btnMat.emissive.set(c);
    key.color.set(c);
    starPoleMat.color.set(c);
    footMat.color.set(new THREE.Color(c).multiplyScalar(0.45));
    poolTex.redraw((x, w, h) => {
      x.clearRect(0, 0, w, h);
      const gg = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gg.addColorStop(0, c); gg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = gg; x.fillRect(0, 0, w, h);
    });
    drawPanel();
  }

  function setChars(chars) {
    const k = keyOf(chars);
    if (k === st.charKey) return;
    st.charKey = k;
    for (const r of st.rigs) { g.remove(r.root); r.dispose(); }
    const n = chars.length;
    const scale = n === 1 ? 0.92 : n === 2 ? 0.74 : 0.6;
    const gap = n === 1 ? 0 : n === 2 ? 0.6 : 0.48;
    st.rigs = chars.map((c, i) => {
      const rig = buildMii(THREE, c, { mood: 'idle', pose: 'idle', finish: 'studio' });
      rig.root.scale.setScalar(scale);
      rig.x = (i - (n - 1) / 2) * gap;
      rig.z = -0.62 - (n === 3 && i === 1 ? 0.18 : 0);
      rig.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      g.add(rig.root);
      return rig;
    });
    st.crownObj = null;
    if (st.crown) addCrown();
  }

  function addCrown() {
    const rig = st.rigs[Math.floor(st.rigs.length / 2)];
    if (!rig || st.crownObj) return;
    const crown = buildCrown3D(THREE);
    crown.scale.setScalar(0.55);
    crown.position.y = 0.62;
    rig.refs.head.add(crown);
    st.crownObj = crown;
  }

  /** p: { slices: [{ id, color, on }] } or null (no pie). A slice turned on pops and glows. */
  function setPie(p, t) {
    pie.visible = !!p;
    if (!p) return;
    const sig = p.slices.map((x) => x.id + x.color).join('|');
    if (sig !== pieSig) {
      pieSig = sig;
      for (const sl of slices) { pie.remove(sl.m); sl.m.geometry.dispose(); sl.m.material.dispose(); }
      const n = p.slices.length, th = (Math.PI * 2) / n;
      slices = p.slices.map((x, i) => {
        // theta 0 at the top, going clockwise (the same order as the wheel)
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 16, 1, false, i * th + 0.04, th - 0.08),
          gloss(x.color, { emissive: x.color, emissiveIntensity: 0 }));
        m.rotation.x = -Math.PI / 2;
        pie.add(m);
        return { m, color: new THREE.Color(x.color), on: null, at: -99 };
      });
    }
    p.slices.forEach((x, i) => {
      const sl = slices[i];
      if (sl.on === x.on) return;
      // pop only when it is won while we watch, not when the studio first appears
      sl.at = sl.on === null ? -99 : t;
      sl.on = x.on;
    });
  }
  const dark = new THREE.Color('#2a1a6a');
  function tickPie(t, still) {
    if (!pie.visible) return;
    for (const sl of slices) {
      const k = clamp01((t - sl.at) / 0.5);
      const fresh = t - sl.at < 3;
      sl.m.material.color.copy(sl.on ? sl.color : dark);
      sl.m.material.emissiveIntensity = sl.on ? (fresh && !still ? 0.5 + Math.sin(t * 6) * 0.35 : 0.22) : 0;
      sl.m.scale.y = sl.on ? 1 : 0.4;
      sl.m.position.z = sl.on ? (still ? 0.03 : 0.03 + (fresh ? Math.sin(Math.PI * k) * 0.25 : 0)) : 0;
    }
    pie.rotation.z = still ? 0 : Math.sin(t * 1.3 + st.phase) * 0.08;
  }

  return {
    group: g,
    setPie,
    setStars,
    /** Which side the star pole stands on: -1 left, 1 right (the side away from the middle). */
    setSide(side) { starCol.position.x = side * (width / 2 - 0.02); },
    /** unit: { name, color, score }; chars: characters (or ids); status: short line under the score. */
    update(unit, chars, mood, { lit = false, status = '', statusColor = '#ffffff', crown = false, now = 0 } = {}) {
      setColor(unit.color || '#ffffff');
      setChars(charsOf(chars));
      st.lit = lit;
      st.mood = mood || 'idle';
      if (crown !== st.crown) {
        st.crown = crown;
        if (crown) addCrown();
        else if (st.crownObj) { st.crownObj.parent?.remove(st.crownObj); disposeTree(st.crownObj); st.crownObj = null; }
      }
      const score = unit.score || 0;
      let redraw = false;
      if (st.score === null) { st.shown = score; st.score = score; redraw = true; }
      else if (score !== st.score) {
        const d = score - st.score;
        st.from = st.shown; st.score = score; st.scoreAt = now;
        st.popAt = now;
        popTex.redraw((x, w, h) => {
          x.clearRect(0, 0, w, h);
          x.textAlign = 'center'; x.textBaseline = 'middle';
          x.font = `150px ${FONT}`;
          x.lineWidth = 18; x.strokeStyle = '#1a0b45'; x.lineJoin = 'round';
          const txt = (d > 0 ? '+' : '−') + Math.abs(d);
          x.strokeText(txt, w / 2, h / 2 + 6);
          x.fillStyle = d > 0 ? C.sun : '#ff5a6e';
          x.fillText(txt, w / 2, h / 2 + 6);
        });
      }
      if (unit.name !== st.name || status !== st.status || statusColor !== st.statusColor) {
        st.name = unit.name || ''; st.status = status; st.statusColor = statusColor; redraw = true;
      }
      if (redraw) drawPanel();
    },
    tick(t, now, still = false) {
      // Score counts up over 0.9 s
      if (st.shown !== st.score) {
        const k = Math.min(1, (now - st.scoreAt) / 900);
        st.shown = st.from + (st.score - st.from) * easeOutCubic(k);
        if (k >= 1) st.shown = st.score;
        drawPanel();
      }
      const pk = (now - st.popAt) / 2600;
      pop.visible = pk >= 0 && pk < 1;
      if (pop.visible) {
        pop.position.set(0, 2.55 + pk * 0.7, 0.2);
        pop.material.opacity = pk < 0.75 ? 1 : 1 - (pk - 0.75) / 0.25;
        const s = pk < 0.12 ? 0.4 + pk / 0.12 * 0.6 : 1;
        pop.scale.set(1.9 * s, 0.74 * s, 1);
      }
      const [mood, pose] = faceOf(st.mood);
      st.rigs.forEach((rig, i) => {
        animateMii(rig, t, { mood, pose, phase: st.phase + i * 1.7, still });
        rig.root.position.set(rig.x, rig.root.position.y + 0.3, rig.z);
      });
      const k = st.lit ? 0.75 + Math.sin(t * 2.6) * 0.25 : 0;
      stripMat.emissiveIntensity = st.lit ? 2.6 + Math.sin(t * 2.6) * 0.6 : 0.6;
      btnMat.emissiveIntensity = st.lit ? 1.6 : 0.15;
      key.intensity += ((st.lit ? 70 : 0) - key.intensity) * 0.1;
      if (st.crownObj) st.crownObj.rotation.y = t * 1.2;
      tickPie(t, still);
      tickStars(t, still);
      bulbs.tick(t, st.lit ? 'glow' : 'chase');
      pool.material.opacity = st.lit ? 0.9 : 0.45;
      g.position.y = st.lit && !still ? Math.abs(Math.sin(t * 3)) * 0.03 * k : 0;
    },
    get color() { return color; },
    dispose() {
      for (const r of st.rigs) { g.remove(r.root); r.dispose(); }
      st.rigs = [];
      disposeTree(g);
    }
  };
}
