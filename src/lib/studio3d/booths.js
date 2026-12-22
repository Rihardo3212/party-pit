// The booth stage: one big screen in the middle, every player (or team) in a light-up booth in
// their own colour beside it, and Lewis centre stage. Everything is made from the same toy kit
// (kit.js: paint, TOY, limb), so the models match.
//   new BoothStage(container, game, opts): same use as Studio (studio.js). The game brings
//   { screen(w, h) → { group, update, tick }, podiums(s), party(s), spotlight?(s) }.
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildMii, animateMii, buildCrown3D } from '../mii3d.js';
import { COLORS, SKINS, isChar } from '../character.js';
import { THREE, TOY, FONT, BODY, C, paint, limb, rbox, canvasTex, rr, fitText, bulbChain, disposeTree, clamp01, easeOutBack, easeOutCubic } from './kit.js';
import { charsOf, faceOf } from './podium.js';
import { buildLewis } from './set.js';
import { confetti } from './quiz.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const flat = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
const SCREEN = { w: 9.2, h: 5.2, y: 5.3 };
const BOOTH = { w: 2.75, h: 3.05 };
// Where each member of a team of 1–4 stands: [x, up, z, size]. Three or more: two rows.
const SEATS = [
  [[0, 0, -0.02, 1.18]],
  [[-0.58, 0, -0.02, 0.94], [0.58, 0, -0.02, 0.94]],
  [[-0.62, 0, 0.04, 0.8], [0.62, 0, 0.04, 0.8], [0, 0.62, -0.3, 0.8]],
  [[-0.36, 0, 0.04, 0.76], [0.74, 0, 0.04, 0.76], [-0.78, 0.66, -0.3, 0.76], [0.26, 0.66, -0.3, 0.76]]
];
const CAM = { pos: V(0, 4.5, 20.2), look: V(0, 4.15, 0), fov: 28 };

/* ---------- models ---------- */

/** A rounded frame around a w × h opening. */
function frame(w, h, t, depth, r, mat) {
  const path = (P, a, b, q) => {
    const x = a / 2, y = b / 2, p = new P();
    p.moveTo(-x + q, -y); p.lineTo(x - q, -y); p.absarc(x - q, -y + q, q, -Math.PI / 2, 0);
    p.lineTo(x, y - q); p.absarc(x - q, y - q, q, 0, Math.PI / 2);
    p.lineTo(-x + q, y); p.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI);
    p.lineTo(-x, -y + q); p.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5);
    return p;
  };
  const s = path(THREE.Shape, w + t * 2, h + t * 2, r + t);
  s.holes.push(path(THREE.Path, w, h, r));
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 16 });
  geo.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** A player's character in the toy finish: same avatar, sturdier body, and real arms. */
function toyMii(char) {
  const rig = buildMii(THREE, char, { finish: 'studio' });
  const done = new Map();
  const toy = (m) => {
    if (m.isMeshBasicMaterial || m.transparent) return m;
    if (!done.has(m)) {
      done.set(m, paint(m.color, { map: m.map, side: m.side, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, emissiveMap: m.emissiveMap, vertexColors: m.vertexColors }));
    }
    return done.get(m);
  };
  rig.root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map(toy) : toy(o.material);
    o.castShadow = true;
  });
  const { torso, handL, handR } = rig.refs;
  torso.children.find((o) => o.geometry?.type === 'LatheGeometry')?.scale.set(1.22, 1, 1.02);
  const sleeve = paint(rig.c.tp === 3 ? SKINS[rig.c.sk] : COLORS[rig.c.tc]); // tank top: bare arms
  const arms = [[-0.29, handL], [0.29, handR]].map(([x, h]) => { h.scale.setScalar(1.14); return limb(torso, V(x, 0.44, 0), h, 0.092, sleeve); });
  const holder = new THREE.Group(); // animateMii resets the rig's own position and scale
  holder.add(rig.root);
  return {
    holder,
    tick(t, mood, pose, phase, still) {
      animateMii(rig, t, { mood, pose, phase, still });
      if (pose === 'idle') { handL.position.set(-0.36, 0.2, 0.36); handR.position.set(0.36, 0.2, 0.36); } // hands on the counter
      for (const a of arms) a();
    },
    dispose() { rig.dispose(); }
  };
}

/** A colour dark enough to read on the cream score plate. */
function inkOf(color) {
  const c = new THREE.Color(color), hsl = {};
  c.getHSL(hsl, THREE.SRGBColorSpace);
  const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  return `#${c.setHSL(hsl.h, hsl.s, hsl.l * (lum > 0.4 ? 0.62 : lum > 0.2 ? 0.74 : 0.86), THREE.SRGBColorSpace).getHexString()}`;
}

function booth() {
  const { w, h } = BOOTH, g = new THREE.Group();
  const glowTex = canvasTex(256, 256, (x) => {
    const q = x.createRadialGradient(128, 116, 10, 128, 130, 190);
    q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#8a86a8');
    x.fillStyle = q; x.fillRect(0, 0, 256, 256);
  });
  const glowMat = flat({ map: glowTex });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowMat);
  back.position.z = -0.62;
  const trim = frame(w, h, 0.07, 0.06, 0.34, paint(TOY.gold));
  trim.position.z = 0.67;
  const frontMat = paint('#ffffff');
  const front = rbox(w, 0.86, 0.3, 0.14, frontMat);
  front.position.set(0, -h / 2 + 0.43, 0.56);
  g.add(back, frame(w, h, 0.17, 1.2, 0.34, paint(TOY.set)), trim, front);

  const PW = w - 0.26, PH = 0.68, plateTex = canvasTex(1024, Math.round(1024 * PH / PW));
  const plateMat = flat({ map: plateTex, transparent: true });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), plateMat);
  plate.position.set(0, -h / 2 + 0.43, 0.73);
  g.add(plate);

  // The leader's crown sits at a jaunty angle on the booth's top corner (never on a hat)
  const crown = buildCrown3D(THREE);
  crown.scale.setScalar(1.15);
  crown.position.set(0, h / 2 + 0.02, 0.62);
  crown.rotation.x = 0.12;
  crown.visible = false;
  g.add(crown);

  const popTex = canvasTex(512, 200);
  const pop = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.98), flat({ map: popTex, transparent: true, depthTest: false }));
  pop.renderOrder = 10;
  pop.visible = false;
  g.add(pop);

  const st = { color: '', ink: '', name: '', status: '', score: null, shown: 0, from: 0, at: -99, popAt: -99, mood: 'idle', key: '', rigs: [], lit: false, crown: false, out: false, glow: 1, phase: Math.random() * 10 };
  const base = new THREE.Color();

  function drawPlate() {
    plateTex.redraw((x, W, H) => {
      x.fillStyle = TOY.cream; rr(x, 0, 0, W, H, 54); x.fill();
      x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = TOY.ink;
      const two = !!st.status, lw = W * 0.58;
      fitText(x, st.name, lw, two ? 100 : 124);
      x.fillText(st.name, 44, H * (two ? 0.33 : 0.53));
      if (two) {
        x.fillStyle = '#6a56b8';
        fitText(x, st.status, lw, 88, BODY, '900');
        x.fillText(st.status, 44, H * 0.74);
      }
      x.textAlign = 'right'; x.fillStyle = st.ink;
      const v = String(Math.round(st.shown));
      fitText(x, v, W * 0.32, 168);
      x.fillText(v, W - 40, H * 0.54);
    });
  }

  function setChars(chars) {
    const key = JSON.stringify(chars);
    if (key === st.key) return;
    st.key = key;
    for (const r of st.rigs) { g.remove(r.holder); r.dispose(); }
    const n = chars.length;
    st.rigs = chars.map((c, i) => {
      const r = toyMii(c), [x, up, z, k] = SEATS[n - 1][i];
      // Tall hats and hair: shrink the character until it fits under the roof
      r.tick(0, 'idle', 'idle', 0, true);
      const tall = new THREE.Box3().setFromObject(r.holder).max.y - 0.7;
      const s = Math.min(k, (h - 1.03 - up) / tall);
      r.holder.scale.setScalar(s);
      r.holder.position.set(x, -h / 2 + 0.955 + up - 0.7 * s, z);
      g.add(r.holder);
      return r;
    });
  }

  return {
    group: g,
    update(unit, chars, mood, { lit = false, status = '', crown: lead = false, out = false }, t) {
      if (unit.color !== st.color) {
        st.color = unit.color || '#ffffff'; st.ink = inkOf(st.color);
        base.set(st.color); frontMat.color.set(st.color); st.name = '';
      }
      setChars(charsOf(chars));
      const side = g.position.x < 0 ? 1 : -1; // the corner nearest the screen
      crown.position.x = side * (w / 2 - 0.08);
      crown.rotation.z = side * -0.42;
      Object.assign(st, { lit, out, mood: mood || 'idle' });
      if (lead !== st.crown) { st.crown = lead; crown.visible = lead; }
      const score = unit.score || 0;
      let redraw = false;
      if (st.score === null) { st.score = st.shown = score; redraw = true; }
      else if (score !== st.score) {
        const d = score - st.score;
        Object.assign(st, { from: st.shown, score, at: t, popAt: t });
        popTex.redraw((x, W, H) => {
          x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
          x.font = `150px ${FONT}`; x.lineWidth = 22; x.strokeStyle = '#1a0b45';
          const txt = (d > 0 ? '+' : '−') + Math.abs(d);
          x.strokeText(txt, W / 2, H / 2 + 6);
          x.fillStyle = d > 0 ? C.sun : '#ff8a96';
          x.fillText(txt, W / 2, H / 2 + 6);
        });
      }
      if (unit.name !== st.name || status !== st.status) { st.name = unit.name || ''; st.status = status; redraw = true; }
      if (redraw) drawPlate();
    },
    /** dark: 0 (studio lights on) … 1 (only the lit booth stays bright). */
    tick(t, dt, dark, still) {
      if (st.shown !== st.score) {
        const k = clamp01((t - st.at) / 0.9);
        st.shown = k >= 1 ? st.score : st.from + (st.score - st.from) * easeOutCubic(k);
        drawPlate();
      }
      const to = st.lit ? 1.12 + (still ? 0 : Math.sin(t * 4) * 0.12) : (st.out ? 0.4 : 1) * (1 - 0.72 * dark);
      st.glow += (to - st.glow) * Math.min(1, dt * 8);
      glowMat.color.copy(base).multiplyScalar(st.glow);
      plateMat.color.setScalar(Math.min(1, 0.3 + 0.7 * st.glow));
      const p = (t - st.popAt) / 2.6;
      pop.visible = p >= 0 && p < 1;
      if (pop.visible) {
        pop.position.set(0, h / 2 - 0.3 + p * 0.35, 1.3); // over the roof, clear of the face
        pop.material.opacity = p < 0.75 ? 1 : (1 - p) * 4;
        pop.scale.setScalar(still ? 1 : easeOutBack(clamp01(p / 0.14)));
      }
      const [face, cheer] = faceOf(st.mood);
      const pose = cheer !== 'idle' ? cheer : st.lit && dark > 0.4 ? 'wave' : 'idle';
      st.rigs.forEach((r, i) => r.tick(t, face, pose, st.phase + i * 1.7, still));
    },
    dispose() { for (const r of st.rigs) r.dispose(); disposeTree(g); }
  };
}

/** Evenly spaced points round a w × h rounded rectangle, clockwise, with one exactly on each corner. */
function roundPath(w, h, r, step) {
  const a = w / 2 - r, b = h / 2 - r, arc = Math.PI * r / 2;
  const top = 2 * a + arc, side = 2 * b + arc; // from corner to corner
  const ns = Math.round(side / step);
  let nt = Math.round(top / step);
  while ((nt + ns) % 3) nt++; // the chase lights every third bulb: make it close up
  // Half the outline, from the middle of the top left corner to the middle of the bottom right one
  const at = (d) => {
    const bend = (q, cx, cy) => [cx + Math.sin(q) * r, cy + Math.cos(q) * r];
    if (d < arc / 2) return bend(d / r - Math.PI / 4, -a, b);
    if (d < arc / 2 + 2 * a) return [d - arc / 2 - a, h / 2];
    if (d < top + arc / 2) return bend((d - arc / 2 - 2 * a) / r, a, b);
    if (d < top + arc / 2 + 2 * b) return [w / 2, b - (d - top - arc / 2)];
    return bend(Math.PI / 2 + (d - top - arc / 2 - 2 * b) / r, a, -b);
  };
  const half = [];
  for (let i = 0; i < nt; i++) half.push(at(i * top / nt));
  for (let i = 0; i < ns; i++) half.push(at(top + i * side / ns));
  return [...half, ...half.map(([x, y]) => [-x, -y])];
}

/** The screen's frame with its bulbs; the game's own screen goes in the opening. */
function screenFrame({ w, h }) {
  const g = new THREE.Group();
  const trim = frame(w - 0.12, h - 0.12, 0.07, 0.1, 0.16, paint(TOY.gold));
  trim.position.z = 0.2;
  // Down the middle of the violet band, round its corners too (0.24 outside the screen, same curve)
  const pts = roundPath(w + 0.48, h + 0.48, 0.45, 0.5).map(([x, y]) => V(x, y, 0.24));
  const bulbs = bulbChain(pts, { size: 0.085, colors: ['#ffe2a0'], on: 1.3, off: 0.62, every: 3, speed: 3 });
  g.add(frame(w - 0.1, h - 0.1, 0.42, 0.3, 0.16, paint(TOY.set)), trim, bulbs);
  return { group: g, bulbs };
}

/** Slowly turning sunburst behind it all, floor, and Lewis's round stage. */
function backdrop(scene) {
  const rays = new THREE.Mesh(new THREE.CircleGeometry(20, 64), flat({
    map: canvasTex(1024, 1024, (x, W) => {
      x.fillStyle = '#2c1582'; x.fillRect(0, 0, W, W);
      x.fillStyle = '#3b1f9f';
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; x.beginPath(); x.moveTo(W / 2, W / 2); x.arc(W / 2, W / 2, W, a, a + Math.PI / 18); x.fill(); }
    })
  }));
  rays.position.set(0, 4.8, -6);
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), flat({
    transparent: true, depthWrite: false,
    map: canvasTex(1024, 614, (x, W, H) => {
      const q = x.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.5);
      q.addColorStop(0, 'rgba(255,90,170,0.3)'); q.addColorStop(0.45, 'rgba(60,20,140,0.12)'); q.addColorStop(1, 'rgba(14,4,50,0.88)');
      x.fillStyle = q; x.fillRect(0, 0, W, H);
    })
  }));
  haze.position.set(0, 4.8, -5.9);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 24), paint('#2a1480', { roughness: 0.32 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.5, 4);
  floor.receiveShadow = true;
  const cyl = (a, b, h, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 64), mat); m.position.set(0, y, 2.1); m.castShadow = m.receiveShadow = true; return m; };
  scene.add(rays, haze, floor,
    cyl(3.3, 3.4, 0.3, -0.35, paint(TOY.set)), cyl(3.44, 3.44, 0.08, -0.2, paint(TOY.gold)),
    cyl(3.24, 3.24, 0.02, -0.155, paint('#5a3bd6')), cyl(1.05, 1, 0.5, 0.05, paint(TOY.set)), cyl(1.16, 1.16, 0.15, 0.33, paint(TOY.gold)), cyl(1.04, 1.04, 0.02, 0.4, paint('#5a3bd6')));
  return (t, bright) => { rays.rotation.z = t * 0.012; rays.material.color.setScalar(bright); haze.material.opacity = 0.75 + 0.25 * bright; };
}

/* ---------- the stage ---------- */

/** Where the booths go for 1–4 players or teams: left column first, then right. */
function places(n) {
  const X = 6.75, top = 5.75, low = 2.1, mid = 3.95;
  if (n <= 1) return [[-X, mid]];
  if (n === 2) return [[-X, mid], [X, mid]];
  if (n === 3) return [[-X, top], [-X, low], [X, mid]];
  return [[-X, top], [-X, low], [X, top], [X, low]];
}

export class BoothStage {
  constructor(container, game, { onSlow = () => {}, onAnchor = () => {}, voice = () => ({}), force = false } = {}) {
    Object.assign(this, { container, game, opts: { onSlow, onAnchor, voice, force } });
    this.gentle = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.booths = new Map();
    this.order = '';
    this.state = null;
    this.dark = 0;
    this.shift = 0;    // one player: the picture moves over so screen and booth sit in the middle
    this.lean = 0;     // the camera leans towards whoever is on the spot
    this.moment = { key: null, from: 0, until: 0 };
    this.perf = { sum: 0, frames: 0, last: 0, strikes: 0 };
    this.anchor = {};
    this.quality = 'high';
    this.t0 = performance.now();
    this.lastT = 0;
    this.v = V(0, 0, 0);

    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; // keeps brand colours true
    r.toneMappingExposure = 1.04;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.domElement.style.display = 'block';
    container.appendChild(r.domElement);

    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#1a0b52');
    const pmrem = new THREE.PMREMGenerator(r), room = new RoomEnvironment();
    this.env = pmrem.fromScene(room, 0.04).texture;
    pmrem.dispose(); room.dispose?.();
    scene.environment = this.env;
    this.camera = new THREE.PerspectiveCamera(CAM.fov, 16 / 9, 0.5, 80);

    this.hemi = new THREE.HemisphereLight('#f3edff', '#5a35d0', 1.25);
    this.key = new THREE.DirectionalLight('#fff1da', 2.1);
    this.key.position.set(-4, 11, 13);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    Object.assign(this.key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 50 });
    Object.assign(this.key.shadow, { radius: 5, bias: -0.0004, normalBias: 0.03 });
    this.rim = new THREE.DirectionalLight('#ff7cc4', 1.5);
    this.rim.position.set(6, 7, -7);
    this.spot = new THREE.SpotLight('#fff0d8', 0, 0, 0.2, 0.7, 0);
    scene.add(this.hemi, this.key, this.rim, this.spot, this.spot.target);

    this.bg = backdrop(scene);
    this.frame3 = screenFrame(SCREEN);
    this.frame3.group.position.set(0, SCREEN.y, -0.6);
    this.screen = game.screen(SCREEN.w, SCREEN.h);
    this.frame3.group.add(this.screen.group);
    scene.add(this.frame3.group);
    this.lewis = buildLewis({ toy: true });
    this.lewis.group.position.set(0, 0.41, 2.1);
    this.lewis.group.scale.setScalar(0.94);
    scene.add(this.lewis.group);
    this.confetti = confetti(scene);

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    r.setAnimationLoop(() => this.frame());
    if (import.meta.env?.DEV) window.__studio = this; // for test scripts
  }

  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    const pr = this.pixelRatio || Math.min(2, devicePixelRatio || 1);
    this.renderer.setPixelRatio(this.quality === 'high' ? pr : Math.min(1, pr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  setPixelRatio(pr) { this.pixelRatio = Math.min(2, pr); this.resize(); }
  /** The game clock (ms), from the page's ticking clock. */
  setNow(now) { this.now = now; this.nowAt = performance.now(); }
  time() { return (performance.now() - this.t0) / 1000; }
  /** The game clock, moved on smoothly between the page's ticks (frozen while paused). */
  clock() {
    if (this.state?.pausedAt || !this.nowAt) return this.now || 0;
    return this.now + Math.min(1000, performance.now() - this.nowAt);
  }

  /** The game changed: s is the room state (a plain copy), avatars from liveAvatars(). */
  update(s, avatars) {
    this.state = s;
    if (!s) return;
    const av = avatars || {}, t = this.time();
    this.layout(s);
    const rules = this.game.podiums(s);
    this.lit = null;
    for (const uid of s.unitOrder) {
      const unit = s.units[uid], b = this.booths.get(uid);
      if (!unit || !b) continue;
      const own = (id) => (isChar(av[id]) ? av[id] : id);
      const chars = s.teamMode ? (unit.members || []).slice(0, 4).map(own) : [own(uid)];
      if (rules[uid]?.lit) this.lit = b;
      b.update(unit, chars.map((c) => (isChar(c) ? { ...c, mood: undefined } : c)), av[uid]?.mood, rules[uid] || {}, t);
    }
    this.onSpot = !!this.game.spotlight?.(s) && !!this.lit;
    const p = this.game.party(s);
    if (p && p.key !== this.moment.key) {
      this.moment = { key: p.key, from: t + (p.delay || 0), until: t + (p.delay || 0) + p.len };
      if (this.lit && !this.gentle) this.confetti.fire(this.v.copy(this.lit.group.position).add(V(0, 0, 1.4)), this.moment.from);
    }
  }

  layout(s) {
    const order = s.unitOrder.join('|');
    if (order === this.order) return;
    this.order = order;
    for (const [uid, b] of this.booths) {
      if (!s.unitOrder.includes(uid)) { this.scene.remove(b.group); b.dispose(); this.booths.delete(uid); }
    }
    const spots = places(s.unitOrder.length), few = s.unitOrder.length < 3;
    this.shift = s.unitOrder.length === 1 ? -1.75 : 0;
    s.unitOrder.slice(0, 4).forEach((uid, i) => {
      let b = this.booths.get(uid);
      if (!b) { b = booth(); this.booths.set(uid, b); this.scene.add(b.group); }
      const [x, y] = spots[i];
      b.group.position.set(x, y, 0);
      b.group.rotation.y = x < 0 ? 0.2 : -0.2;
      b.group.scale.setScalar(few ? 1.05 : 1);
    });
  }

  frame() {
    const t = this.time(), dt = Math.min(0.1, t - this.lastT), now = this.clock(), still = this.gentle;
    this.lastT = t;
    if (this.state) this.screen.update(this.state, { t, now });
    this.screen.tick(t, still);
    // Lights: down for everyone but the booth on the spot
    const ease = Math.min(1, dt * 6);
    this.dark += ((this.onSpot ? 1 : 0) - this.dark) * ease;
    const L = 1 - 0.76 * this.dark;
    this.hemi.intensity = 1.25 * L; this.key.intensity = 2.1 * L; this.rim.intensity = 1.5 * L;
    this.scene.environmentIntensity = 0.3 * L;
    this.bg(still ? 0 : t, 0.4 + 0.6 * L);
    if (this.lit) {
      const p = this.lit.group.position;
      this.spot.target.position.set(p.x, p.y, 0.4);
      this.spot.position.set(p.x * 0.7, p.y + 9, 10.4);
    }
    this.spot.intensity = 6 * this.dark;
    for (const b of this.booths.values()) b.tick(t, dt, this.dark, still);
    const party = t >= this.moment.from && t < this.moment.until;
    this.frame3.bulbs.tick(still ? 0 : t, party ? 'all' : 'chase');
    const voice = this.opts.voice() || {};
    this.lewis.group.visible = voice.on !== false;
    if (this.lewis.group.visible) this.lewis.tick(still ? 0 : t, voice);
    this.confetti.tick(t);
    this.moveCamera(t, ease * 0.6, still);
    this.renderer.render(this.scene, this.camera);
    this.trackLewis();
    this.checkSpeed();
  }

  moveCamera(t, ease, still) {
    const cam = this.camera;
    if (this.camOverride) { cam.position.copy(this.camOverride.pos); cam.lookAt(this.camOverride.look); return; }
    this.lean += ((this.onSpot && !still ? Math.sign(this.lit.group.position.x) : 0) - this.lean) * ease;
    const back = Math.max(1, (16 / 9) / cam.aspect);                  // narrow windows: step back
    const open = still ? 0 : 1 - easeOutCubic(clamp01(t / 1.8));      // the opening move
    const drift = still ? 0 : Math.sin(t * 0.25) * 0.22;
    cam.position.set(this.shift + drift + this.lean * 0.5, CAM.pos.y + open * 1.6, CAM.pos.z * back + open * 5 - Math.abs(this.lean) * 0.35);
    cam.lookAt(this.shift + this.lean * 0.12, CAM.look.y, 0);
  }

  // His speech bubble hangs beside him, in the gap between him and the right-hand booths
  trackLewis() {
    if (!this.lewis.group.visible) return;
    this.v.set(1.12, 1.7, 2.1).project(this.camera);
    const x = (this.v.x * 0.5 + 0.5) * this.container.clientWidth, y = (-this.v.y * 0.5 + 0.5) * this.container.clientHeight;
    if (Math.abs(x - (this.anchor.x ?? -99)) > 1 || Math.abs(y - this.anchor.y) > 1) {
      this.anchor = { x, y, beside: true };
      this.opts.onAnchor(this.anchor);
    }
  }

  // Too slow: first no shadows and fewer pixels, then (onSlow) back to 2D.
  checkSpeed() {
    if (this.opts.force) return;
    const p = this.perf, n = performance.now(), dt = p.last ? n - p.last : 0;
    p.last = n;
    if (this.time() < 3 || dt <= 0 || dt > 1000 || document.hidden) return; // warm-up, or tab hidden
    p.sum += dt;
    if (++p.frames < 90) return;
    const avg = p.sum / p.frames;
    p.sum = 0; p.frames = 0;
    if (this.quality === 'high' && avg > 34) {
      this.quality = 'low';
      this.key.castShadow = false;
      this.resize();
    } else if (this.quality === 'low' && avg > 60) {
      if (++p.strikes >= 2) this.opts.onSlow();
    } else p.strikes = 0;
  }

  dispose() {
    this.ro.disconnect();
    this.renderer.setAnimationLoop(null);
    for (const b of this.booths.values()) b.dispose();
    disposeTree(this.scene);
    this.env.dispose();
    this.key.shadow.map?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}
