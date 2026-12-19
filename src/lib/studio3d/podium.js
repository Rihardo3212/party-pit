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

  // Shared materials harmonised with Lewis's curved studio host booth
  const bodyMat = lacquer('#2b1c8a', { metalness: 0.36, roughness: 0.36, bumpMap: pattern('ribs'), bumpScale: 2.2 });
  const darkPad = satin('#150c3d', { roughness: 0.72 });
  const goldMat = metal('#ffcf3a', { roughness: 0.26 });
  const chromeMat = chrome('#e6e2ff', { roughness: 0.14 });
  const capMat = lacquer(color, { metalness: 0.34, roughness: 0.36, roughnessMap: pattern('flake') });
  const stripMat = glow(color, 0.7);
  const plinthMat = metal('#221566', { roughness: 0.38 });
  const footMat = metal('#2b2050', { roughness: 0.36 });

  // Stepped sculpted base plinth + player-coloured under-LED bars (reflecting in the studio floor)
  const plinth = rbox(width + 0.18, 0.075, 1.06, 0.036, plinthMat);
  plinth.position.y = 0.038;
  const foot = rbox(width + 0.04, 0.065, 0.95, 0.03, footMat);
  foot.position.y = 0.105;
  const underBar = rbox(width + 0.10, 0.026, 0.03, 0.012, stripMat);
  underBar.position.set(0, 0.088, 0.518);
  g.add(plinth, foot, underBar);

  // Flared sculpted broadcast cabinet (wider at the top console, tapered smoothly to the base)
  const botHW = width * 0.435, topHW = width * 0.505;
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-botHW, 0.12);
  cabShape.lineTo(botHW, 0.12);
  cabShape.quadraticCurveTo(botHW + 0.045, 0.58, topHW, 1.02);
  cabShape.lineTo(-topHW, 1.02);
  cabShape.quadraticCurveTo(-botHW - 0.045, 0.58, -botHW, 0.12);
  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 0.84, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.042, bevelSegments: 4
  });
  cabGeo.translate(0, 0, -0.42);
  const body = new THREE.Mesh(cabGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Vertical glowing corner accent blades + brushed-gold side trim rods following the cabinet flare
  const bladeGeo = new THREE.CapsuleGeometry(0.015, 0.74, 6, 10);
  const rodGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.80, 12);
  const flareTilt = Math.atan2(topHW - botHW, 0.90);
  for (const sgn of [-1, 1]) {
    const midX = (botHW + topHW) * 0.5;
    const blade = new THREE.Mesh(bladeGeo, stripMat);
    blade.position.set(sgn * (midX - 0.02), 0.57, 0.468);
    blade.rotation.z = -sgn * flareTilt;
    const rod = new THREE.Mesh(rodGeo, goldMat);
    rod.position.set(sgn * (midX + 0.03), 0.57, 0.455);
    rod.rotation.z = -sgn * flareTilt;
    g.add(blade, rod);
  }

  // Sculpted player-coloured countertop with brushed-gold under-molding & recessed dark deck pad
  const capTrim = rbox(width + 0.16, 0.042, 1.04, 0.02, goldMat);
  capTrim.position.y = 1.042;
  const cap = rbox(width + 0.18, 0.13, 1.07, 0.056, capMat);
  cap.position.y = 1.115;
  const pad = rbox(width - 0.10, 0.02, 0.78, 0.008, darkPad);
  pad.position.set(0, 1.182, -0.02);
  const strip = rbox(width - 0.24, 0.036, 0.038, 0.015, stripMat);
  strip.position.set(0, 0.992, 0.478);
  g.add(capTrim, cap, pad, strip);

  // 11 warm marquee bulbs seated in chrome sockets across the front console lip
  const NB = 11;
  const capBulbs = [];
  const sockM = new THREE.Matrix4();
  const sockets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 10, 8), chromeMat, NB);
  for (let i = 0; i < NB; i++) {
    const bx = -width / 2 + 0.04 + i * (width - 0.08) / (NB - 1);
    capBulbs.push(new THREE.Vector3(bx, 1.12, 0.55));
    sockets.setMatrixAt(i, sockM.makeTranslation(bx, 1.12, 0.528));
  }
  const bulbs = bulbChain(capBulbs, { size: 0.031, colors: ['#ffe9a0'], every: 3, speed: 3.2, off: 0.45 });
  g.add(sockets, bulbs);

  const poolTex = canvasTex(256, 256);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.3, 40), new THREE.MeshBasicMaterial({
    map: poolTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.025;
  g.add(pool);

  // 3D recessed metallic-gold bezel framing the front digital LED scoreboard
  const panelW = width - 0.26, panelH = panelW * 300 / 512;
  const bezelGold = rbox(panelW + 0.07, panelH + 0.07, 0.042, 0.02, goldMat);
  bezelGold.position.set(0, 0.555, 0.464);
  const bezelDark = rbox(panelW + 0.02, panelH + 0.02, 0.044, 0.014, darkPad);
  bezelDark.position.set(0, 0.555, 0.47);
  const panel = canvasTex(512, 300);
  const face = decal(panelW, panelH, panel);
  face.position.set(0, 0.555, 0.496);
  g.add(bezelGold, bezelDark, face);

  // Sculpted illuminated game-show buzzer with stepped chrome collar & glowing base halo
  const btnBase = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.225, 0.055, 32), metal('#231e36', { roughness: 0.3 }));
  btnBase.position.set(0, 1.21, 0.20);
  const btnCollar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.018, 10, 32), chromeMat);
  btnCollar.rotation.x = Math.PI / 2;
  btnCollar.position.set(0, 1.235, 0.20);
  const btnHalo = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.012, 8, 32), stripMat);
  btnHalo.rotation.x = Math.PI / 2;
  btnHalo.position.set(0, 1.192, 0.20);
  const btnMat = gloss(color, { emissive: color, emissiveIntensity: 0.2 });
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.162, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), btnMat);
  btn.scale.y = 0.62;
  btn.position.set(0, 1.236, 0.20);
  g.add(btnBase, btnCollar, btnHalo, btn);

  // Compact brushed-chrome gooseneck contestant mic on the front-left corner (sits below face height)
  const micX = -width * 0.36;
  const micMount = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.024, 16), chromeMat);
  micMount.position.set(micX, 1.202, 0.22);
  const micStem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(micX, 1.21, 0.22),
    new THREE.Vector3(micX - 0.02, 1.32, 0.19),
    new THREE.Vector3(micX + 0.05, 1.37, 0.09),
    new THREE.Vector3(micX + 0.11, 1.36, 0.02),
  ]), 18, 0.011, 8), satin('#1c182c', { roughness: 0.45 }));
  const micFoam = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.036, 8, 12), matte('#221d33', { roughness: 0.92 }));
  micFoam.position.set(micX + 0.125, 1.356, 0.0);
  micFoam.rotation.set(Math.PI / 2 - 0.15, 0, -0.55);
  g.add(micMount, micStem, micFoam);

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
      // Broadcast LED scoreboard screen with subtle vertical sheen and team-coloured inner trim
      const bg = x.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#1d1052');
      bg.addColorStop(0.55, '#120736');
      bg.addColorStop(1, '#0c0526');
      x.fillStyle = bg;
      rr(x, 6, 6, w - 12, h - 12, 26);
      x.fill();

      // Subtle glossy studio reflection band across top of glass screen
      const sheen = x.createLinearGradient(0, 8, 0, 96);
      sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = sheen;
      rr(x, 12, 10, w - 24, 88, 22);
      x.fill();

      // Thin glowing inner border in the player's colour
      x.lineWidth = 6;
      x.strokeStyle = color;
      rr(x, 10, 10, w - 20, h - 20, 24);
      x.stroke();

      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = '#ffffff';
      fitText(x, st.name, w - 64, 66);
      x.fillText(st.name, w / 2, st.status ? 68 : 88);

      // Subtle divider rule under name
      x.fillStyle = 'rgba(255,255,255,0.14)';
      x.fillRect(54, st.status ? 108 : 132, w - 108, 3);

      // Score digits with crisp dark outline for sofa readability
      const v = String(Math.round(st.shown));
      fitText(x, v, w - 64, st.status ? 104 : 122);
      x.lineWidth = 10;
      x.lineJoin = 'round';
      x.strokeStyle = '#09031f';
      x.strokeText(v, w / 2, st.status ? 168 : 206);
      x.fillStyle = C.sun;
      x.fillText(v, w / 2, st.status ? 168 : 206);

      if (st.status) {
        // Broadcast lower-third status pill
        x.fillStyle = 'rgba(255,255,255,0.10)';
        rr(x, 34, 222, w - 68, 52, 24);
        x.fill();
        x.fillStyle = st.statusColor;
        fitText(x, st.status, w - 92, 38, BODY, '800');
        x.fillText(st.status, w / 2, 249);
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
      stripMat.emissiveIntensity = st.lit ? 1.85 + Math.sin(t * 2.6) * 0.35 : 0.55;
      btnMat.emissiveIntensity = st.lit ? 1.45 : 0.2;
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
