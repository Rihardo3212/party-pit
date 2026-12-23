// Emotes acted out by a character: eyes that shoot out on stalks, a head that takes off, a flood of
// tears. Every one is a function of the seconds since it began, so it looks the same at any speed.
// emoter(rig, model) → { play(e, t), tick(t, still), busy, flood: 0–1, shake: 0–1 }.
//   Call tick right after animateMii (it adds to that pose) and before the arms are drawn.
import { EMOTES as PHONE, STAGE_EMOTES } from '../emotes.js';
import { THREE, TOY, FONT, paint, canvasTex, clamp01, easeOutBack } from './kit.js';

const EMOTES = { ...PHONE, ...STAGE_EMOTES };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { sin, cos, abs, exp, PI, max, min, floor } = Math;
const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Springs from 0 to 1, overshoots and settles. */
const boing = (x, speed = 17, damp = 5) => (x <= 0 ? 0 : 1 - exp(-damp * x) * cos(speed * x));
/** 0 → 1 with a bounce, stays, → 0 in the last `out` seconds. */
const hold = (a, secs, into = 0.28, out = 0.3) => easeOutBack(clamp01(a / into)) * smooth(0, 1, clamp01((secs - a) / out));
/** A steady pseudo-random number for particle i. */
const rnd = (i, k = 1) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5453; return x - floor(x); };
const flat = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !mat.transparent; return m; };
const ball = (r, mat) => mesh(new THREE.SphereGeometry(r, 28, 20), mat);
const RED = '#ff2f4e', WATER = '#5cc8ff';

function heartGeo(size) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.1, -0.52, 0.72, 0, 0.3); s.bezierCurveTo(0.52, 0.72, 0.9, 0.1, 0, -0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 5, curveSegments: 18 });
  g.translate(0, 0, -0.08); g.scale(size, size, size);
  return g;
}

/** Many of the same small thing. put(i, x, y, z, size, stretch, turn) places one; the rest stay hidden. */
function swarm(parent, geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  m.frustumCulled = false;
  parent.add(m);
  return {
    m,
    put(i, x, y, z, s, stretch = 1, turn = 0) { o.position.set(x, y, z); o.rotation.set(0, 0, turn); o.scale.set(max(s, 1e-4), max(s * stretch, 1e-4), max(s, 1e-4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); },
    done() { m.instanceMatrix.needsUpdate = true; }
  };
}

/** A word that flies out: "HA!", "SMACK!". */
function shout(text, color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), flat({
    transparent: true, depthTest: false,
    map: canvasTex(384, 192, (x, W, H) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `${text.length > 4 ? 88 : 130}px ${FONT}`; x.lineWidth = 26; x.strokeStyle = TOY.ink; x.strokeText(text, W / 2, H / 2); x.fillStyle = color; x.fillText(text, W / 2, H / 2); })
  }));
  m.renderOrder = 12;
  return m;
}

/* ---------- the acts: build(x) makes the props once and returns act(a, secs, still) ---------- */
// x: { rig, refs, top: group that stands still beside the body, head, torso, belly, headMesh, hatUp(), skin(red) }

const ACTS = {
  /** Head back, belly wobbling, tears squirting out sideways, one fist hammering. */
  '😂'({ refs, top, torso, head, belly }) {
    const drops = swarm(head, new THREE.SphereGeometry(1, 12, 10), paint(WATER), 44);
    const has = ['HA!', 'HA!', 'HEE!', 'HA!'].map((w, i) => { const m = shout(w, i % 2 ? '#ffffff' : '#ffd23f'); top.add(m); return m; });
    return (a, secs) => {
      const k = hold(a, secs, 0.2), ha = a * 19, hit = abs(sin(ha / 2));
      torso.rotation.x = (-0.16 + sin(ha) * 0.07) * k;
      torso.rotation.z = sin(a * 3.1) * 0.13 * k;
      head.rotation.set((-0.3 + sin(ha) * 0.13) * k, sin(a * 2.3) * 0.2, sin(a * 3.1 + 0.8) * 0.2 * k);
      belly(1 + (0.2 + hit * 0.3) * k, 1 - hit * 0.07 * k);
      refs.handL.position.set(-0.17, 0.26 + sin(ha) * 0.03, 0.5 + hit * 0.06);
      refs.handR.position.set(0.52, 0.18 + hit * 0.78 * k, 0.36);
      for (let i = 0; i < 44; i++) {
        const side = i % 2 ? 1 : -1, e = refs.eyes[side < 0 ? 0 : 1], life = 0.62, q = (a / life + rnd(i)) % 1, d = q * life;
        const s = (0.055 + rnd(i, 2) * 0.05) * smooth(0, 0.15, q) * (1 - smooth(0.8, 1, q)) * min(1, k);
        drops.put(i, e.x + side * (0.12 + (1.5 + rnd(i, 3) * 1.3) * d), e.y + (1.3 + rnd(i, 4) * 1.1) * d - 4.6 * d * d, e.z + 0.05 + rnd(i, 5) * 0.3, s, 1.35, side * (0.9 - q * 1.6));
      }
      drops.done();
      has.forEach((m, i) => {
        const q = ((a - 0.15 - i * 0.24) / 0.96) % 1, on = a > 0.15 + i * 0.24 && a < secs - 0.35;
        m.visible = on;
        if (on) { const side = i % 2 ? 1 : -1; m.position.set(side * (0.62 + q * 0.42), 1.55 + q * 0.75, 0.7); m.rotation.z = -side * 0.25; m.scale.setScalar(easeOutBack(clamp01(q / 0.18)) * (1 - smooth(0.75, 1, q)) * 0.85 + 1e-4); }
      });
      return { shake: hit * 0.5 * k };
    };
  },

  /** The eyes shoot out on stalks, the jaw hits the counter, the tongue rolls out. */
  '😱'({ refs, head, side, hatUp }) {
    const white = paint('#ffffff'), pink = paint('#ff8fa6'), ink = paint('#16123a'), veins = canvasTex(512, 256, (x, W, H) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.strokeStyle = '#ff5468'; x.lineCap = 'round';
      for (let i = 0; i < 16; i++) { let X = i / 16 * W, Y = H; x.lineWidth = 5; x.beginPath(); x.moveTo(X, Y); for (let j = 0; j < 4; j++) { X += (rnd(i, j) - 0.5) * 38; Y -= H * 0.13; x.lineTo(X, Y); } x.stroke(); }
    });
    const eyes = refs.eyes.map((e, i) => {
      const g = new THREE.Group(), stalk = mesh(new THREE.CylinderGeometry(0.055, 0.075, 1, 20), pink), ringG = new THREE.TorusGeometry(0.075, 0.028, 10, 24);
      const rings = [0, 1, 2, 3, 4, 5].map(() => { const r = mesh(ringG, pink); g.add(r); return r; });
      stalk.rotation.x = PI / 2;
      const eye = new THREE.Group(), b = ball(0.25, paint('#ffffff', { map: veins })), iris = ball(0.13, paint(['#3e8bff', '#22c55e'][0])), pupil = ball(0.075, ink), glint = ball(0.03, flat({ color: '#ffffff' }));
      b.rotation.x = PI / 2; // the veins gather at the back
      iris.scale.z = pupil.scale.z = 0.4; iris.position.z = 0.215; pupil.position.z = 0.262; glint.position.set(0.045, 0.05, 0.285);
      eye.add(b, iris, pupil, glint);
      g.add(stalk, eye);
      g.position.set(e.x * 0.9, e.y, e.z * 0.86);
      g.rotation.set(i ? -0.2 : 0.06, i ? 0.17 : -0.17, 0);
      head.add(g);
      return { g, stalk, rings, eye, pupil, iris };
    });
    const jaw = new THREE.Group(), m = refs.mouth;
    const hole = ball(0.2, paint('#4a1020')), lip = mesh(new THREE.TorusGeometry(0.2, 0.035, 12, 32), paint('#c23a55'));
    const tongue = new THREE.Group(), strap = mesh(new THREE.CylinderGeometry(0.105, 0.105, 1, 24), paint('#ff5f86')), tip = ball(0.14, strap.material);
    strap.scale.z = tip.scale.z = 0.42;
    tongue.add(strap, tip);
    hole.scale.z = 0.4; lip.position.z = 0.03;
    jaw.add(hole, lip, tongue);
    jaw.position.set(0, m.y, m.z * 0.94);
    head.add(jaw);
    return (a, secs) => {
      const pop = a - 0.24, back = smooth(secs - 0.34, secs - 0.12, a);
      const L = pop > 0 ? max(0, boing(pop, 19, 4.2) * (1 - back)) : 0, tense = smooth(0, 0.2, a) * (1 - smooth(0.24, 0.3, a));
      const buzz = L * (1 - back);
      head.scale.set(1 + tense * 0.12, 1 - tense * 0.22 + L * 0.05, 1 + tense * 0.1);
      head.rotation.set(-0.06 * L + sin(a * 47) * 0.02 * buzz, side * 0.62 * min(1, L) + sin(a * 53) * 0.025 * buzz, sin(a * 41) * 0.03 * buzz);
      eyes.forEach((e, i) => {
        const len = 0.05 + (i ? 1.12 : 0.92) * L + sin(a * 38 + i * 2) * 0.05 * buzz;
        e.g.visible = pop > 0;
        e.stalk.scale.y = len; e.stalk.position.z = len / 2;
        e.rings.forEach((r, j) => { r.position.z = len * (j + 0.6) / 6; });
        e.eye.position.z = len + 0.1;
        e.eye.scale.setScalar(0.45 + 0.62 * min(1.25, L));
        const tiny = 0.75 + 0.25 * sin(a * 30 + i);
        e.pupil.scale.set(tiny, tiny, 0.4);
      });
      const drop = L * (0.92 + sin(a * 11) * 0.05);
      jaw.scale.setScalar(max(0.001, min(1, L * 1.4)));
      hole.scale.y = lip.scale.y = 0.35 + drop * 1.35; hole.position.y = lip.position.y = -drop * 0.22;
      const tl = max(0.001, smooth(0.42, 0.75, a) * (1 - back)) * 0.62;
      strap.scale.y = tl; strap.position.set(0, -tl / 2 - 0.2, 0.1); tip.position.set(0, -tl - 0.2, 0.1);
      tongue.rotation.z = sin(a * 9) * 0.16; tongue.visible = tl > 0.02;
      refs.handL.position.set(-0.68 - sin(a * 34) * 0.04 * buzz, 0.3 + 0.75 * min(1, L), 0.12);
      refs.handR.position.set(0.68 + sin(a * 31) * 0.04 * buzz, 0.3 + 0.75 * min(1, L), 0.12);
      hatUp(pop > 0 ? max(0, sin(min(1, pop / 0.8) * PI)) * 0.5 : 0, pop > 0 && pop < 0.8 ? pop / 0.8 * PI * 2 : 0);
      return { shake: pop > 0 ? exp(-pop * 5) : 0, face: pop > 0 && L > 0.02 ? null : 'shock' };
    };
  },

  /** Hearts for eyes, a heart that beats right out of the chest, tongue hanging out. */
  '😍'({ rig, refs, torso, head, top }) {
    const red = paint(RED), pink = paint('#ff7eb0'), geo = heartGeo(0.42);
    const eyes = refs.eyes.map((e) => { const h = mesh(geo, red), st = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 16), pink); st.rotation.x = PI / 2; head.add(h, st); return { h, st, e }; });
    const chest = new THREE.Group(), heart = mesh(heartGeo(0.82), red), coil = [0, 1, 2, 3, 4, 5].map((i) => mesh(new THREE.TorusGeometry(0.17 + (i % 2) * 0.05, 0.035, 10, 28), pink));
    chest.add(heart, ...coil); chest.position.set(0, 0.42, 0.22); torso.add(chest);
    const tongue = mesh(new THREE.CapsuleGeometry(0.075, 0.2, 8, 20), paint('#ff5f86'));
    tongue.scale.z = 0.45; head.add(tongue);
    const small = swarm(top, heartGeo(1), paint('#ff5c9a'), 9);
    const lub = (a, d = 0) => { const p = (((a - d) % 0.62) + 0.62) % 0.62; return exp(-(((p - 0.08) / 0.055) ** 2)) + 0.75 * exp(-(((p - 0.27) / 0.065) ** 2)); };
    return (a, secs) => {
      const k = hold(a, secs), b = lub(a);
      rig.root.position.y = (0.05 + sin(a * 5) * 0.04) * k;
      torso.rotation.z = sin(a * 5) * 0.1 * k; torso.rotation.x = -0.12 * b * k;
      head.rotation.set(-0.08, sin(a * 2.5) * 0.12, -sin(a * 5) * 0.2 * k);
      for (const [i, { h, st, e }] of eyes.entries()) {
        const beat = lub(a, i * 0.05), len = (0.06 + 0.3 * beat) * k;
        h.position.set(e.x * (1 + 0.25 * beat), e.y, e.z + len); h.scale.setScalar(max(0.001, (0.82 + 0.5 * beat) * k));
        st.position.set(e.x, e.y, e.z + len / 2 - 0.05); st.scale.y = max(0.001, len + 0.1); st.visible = k > 0.1;
      }
      const out = (0.16 + 0.55 * b) * k;
      heart.position.set(0, -0.08 + 0.06 * b, 0.12 + out); heart.scale.setScalar(max(0.001, (0.5 + 0.3 * b) * k));
      coil.forEach((c, i) => { c.position.set(0, (-0.08 + 0.06 * b) * i / 6, 0.05 + out * i / 6); c.scale.setScalar(max(0.001, k)); });
      const tl = 0.8 + 0.25 * sin(a * 16);
      tongue.position.set(0.09, refs.mouth.y - 0.13 * tl, refs.mouth.z + 0.05); tongue.scale.set(max(0.001, k), max(0.001, k * tl), max(0.001, 0.45 * k));
      refs.handL.position.set(-0.58, 0.55 + sin(a * 12) * 0.1, 0.2); refs.handR.position.set(0.58, 0.55 + cos(a * 12) * 0.1, 0.2);
      for (let i = 0; i < 9; i++) { const q = (a / 1.5 + i / 9) % 1; small.put(i, (rnd(i) - 0.5) * 1.5 + sin(q * 7 + i) * 0.12, 1.5 + q * 1.15, 0.2 + rnd(i, 2) * 0.5, (0.12 + rnd(i, 3) * 0.12) * sin(q * PI) * min(1, k), 1, sin(q * 8 + i) * 0.3); }
      small.done();
      return { shake: b * 0.18 * k };
    };
  },

  /** Two fire hoses of tears. The booth fills up (booths.js draws the water, and the duck). */
  '😭'({ rig, refs, head }) {
    const N = 90, drops = swarm(head, new THREE.SphereGeometry(1, 12, 10), paint(WATER), N);
    return (a, secs) => {
      const k = hold(a, secs, 0.25, 0.6), flood = smooth(0.25, 1.7, a) * (1 - smooth(secs - 0.75, secs - 0.1, a));
      rig.root.position.y = flood * (0.16 + sin(a * 4.2) * 0.05);
      rig.root.rotation.z = sin(a * 3.1) * 0.09 * flood;
      head.rotation.set(-0.2 * k + sin(a * 26) * 0.02, sin(a * 3) * 0.1, sin(a * 6) * 0.1 * k);
      refs.handL.position.set(-0.62, 0.42 + abs(sin(a * 7)) * 0.4 * k, 0.3); refs.handR.position.set(0.62, 0.42 + abs(cos(a * 7)) * 0.4 * k, 0.3);
      for (let i = 0; i < N; i++) {
        const side = i % 2 ? 1 : -1, e = refs.eyes[side < 0 ? 0 : 1], life = 0.95, q = (a / life + i / N) % 1, d = q * life;
        const s = (0.075 + rnd(i, 2) * 0.035) * (0.5 + 0.6 * q) * (1 - smooth(0.86, 1, q)) * (d < a ? min(1, k) : 0);
        drops.put(i, e.x + side * (0.05 + (0.95 + rnd(i, 3) * 0.22) * d), e.y + (2.5 + rnd(i, 4) * 0.3) * d - 4.4 * d * d, e.z + 0.03 + d * 0.35, s, 1.25, side * (0.4 - q * 0.9));
      }
      drops.done();
      return { flood, shake: 0.06 * k };
    };
  },

  /** Red as a tomato, swelling up, steam out of both ears, hair on fire. */
  '😡'({ refs, head, torso, skin, hatUp }) {
    const puffs = swarm(head, new THREE.SphereGeometry(1, 16, 12), paint('#ffffff', { emissive: '#8f8fb0', emissiveIntensity: 0.5 }), 26);
    const fire = [-0.3, -0.16, 0, 0.16, 0.3].map((x, i) => {
      const g = new THREE.Group(), o = mesh(new THREE.SphereGeometry(0.15, 20, 16), flat({ color: '#ff5a1f' })), y = mesh(new THREE.SphereGeometry(0.09, 16, 12), flat({ color: '#ffd23f' }));
      for (const m of [o, y]) { const p = m.geometry.attributes.position, r = m === o ? 0.15 : 0.09; for (let j = 0; j < p.count; j++) if (p.getY(j) > 0) { const u = p.getY(j) / r; p.setX(j, p.getX(j) * (1 - u * 0.72)); p.setZ(j, p.getZ(j) * (1 - u * 0.72)); p.setY(j, p.getY(j) * 2.5); } m.castShadow = false; }
      y.position.set(0, -0.02, 0.09); g.add(o, y); g.position.set(x, refs.dims.sy * (1 - abs(x) * 0.7), 0.12); head.add(g);
      return { g, i };
    });
    return (a, secs) => {
      const k = hold(a, secs, 0.5), full = smooth(0.35, 0.9, a) * min(1, k * 1.2), z = sin(a * 61) * 0.03 * full;
      skin(0.75 * min(1, max(0, k)));
      const s = 1 + 0.2 * k + abs(sin(a * 14)) * 0.05 * full;
      head.scale.set(s * (1 + sin(a * 14) * 0.03 * full), s, s);
      head.rotation.set(0.1 * k + z, z * 1.4, z); torso.rotation.x = 0.06 * k;
      refs.handL.position.set(-0.6 + z, 0.6 + sin(a * 24) * 0.12 * k, 0.4); refs.handR.position.set(0.6 + z, 0.6 - sin(a * 24) * 0.12 * k, 0.4);
      for (let i = 0; i < 26; i++) {
        const side = i % 2 ? 1 : -1, q = (a / 0.55 + i / 26) % 1;
        puffs.put(i, side * (refs.dims.sx + 0.02 + q * 0.85), 0.03 + q * 0.28 + (rnd(i) - 0.5) * 0.22 * q, 0.02, (0.045 + q * 0.17) * (1 - smooth(0.6, 1, q)) * full);
      }
      puffs.done();
      for (const { g, i } of fire) { const f = full * (0.85 + 0.35 * sin(a * (15 + i * 2.3) + i * 2)); g.scale.set(max(0.001, full), max(0.001, f), max(0.001, full)); g.rotation.z = -g.position.x * 0.9 + sin(a * 13 + i) * 0.12; }
      hatUp(full * (0.32 + abs(sin(a * 22)) * 0.09), sin(a * 30) * 0.08 * full);
      return { shake: 0.35 * full };
    };
  },

  /** The head swells, goes BANG and takes off. The body looks for it; it comes back by parachute. */
  '🤯'({ refs, head, torso, top, skin, rise }) {
    const spring = [0, 1, 2, 3, 4, 5, 6].map(() => { const r = mesh(new THREE.TorusGeometry(0.1, 0.026, 10, 24), paint(TOY.gold)); r.rotation.x = PI / 2 + 0.16; torso.add(r); return r; });
    const flame = new THREE.Group(), f1 = mesh(new THREE.ConeGeometry(0.2, 0.7, 24), flat({ color: '#ff5a1f' })), f2 = mesh(new THREE.ConeGeometry(0.11, 0.42, 20), flat({ color: '#ffd23f' }));
    f1.rotation.x = f2.rotation.x = PI; f1.position.y = -0.35; f2.position.set(0, -0.24, 0.1); flame.add(f1, f2); flame.position.y = -refs.dims.sy * 0.85; head.add(flame);
    const chute = new THREE.Group(), dome = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => mesh(new THREE.SphereGeometry(0.62, 8, 14, i * PI / 4, PI / 4, 0, PI * 0.42), paint(i % 2 ? '#ffffff' : RED, { side: THREE.DoubleSide })));
    const ropes = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => { const r = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), paint(TOY.cream)), a = V(sx * 0.2, 0.1, sz * 0.12), b = V(sx * 0.42, 0.98, sz * 0.4); r.position.copy(a).lerp(b, 0.5); r.scale.y = a.distanceTo(b); r.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return r; }));
    const canopy = new THREE.Group(); canopy.add(...dome); canopy.position.y = 0.8; chute.add(canopy, ...ropes); chute.position.y = refs.dims.sy * 0.6; head.add(chute);
    const smoke = swarm(top, new THREE.SphereGeometry(1, 16, 12), paint('#ffffff', { emissive: '#8f8fb0', emissiveIntensity: 0.5 }), 26);
    const bits = swarm(top, new THREE.BoxGeometry(1, 1, 0.4), paint('#ffd23f'), 22), bang = shout('BANG!', '#ffd23f');
    top.add(bang);
    const T0 = 0.85; // the bang
    return (a, secs) => {
      const swell = smooth(0, T0, a) * (a < T0 ? 1 : 0), up = a - T0, land = secs - 0.55;
      const y = up <= 0 ? 0 : up < 0.5 ? rise * easeOutBack(clamp01(up / 0.5)) : rise * (1 - smooth(1.15, land - T0, up));
      const off = smooth(0, 0.15, y), glide = up > 0.7 ? off : 0, thud = a > land ? exp(-(a - land) * 9) * cos((a - land) * 26) : 0;
      skin(swell * 0.4);
      head.scale.set(1 + swell * 0.42 + sin(a * 45) * 0.03 * swell + thud * 0.18, 1 + swell * 0.36 - thud * 0.22, 1 + swell * 0.42 + thud * 0.18);
      head.position.y += y;
      head.position.z = smooth(0.1, 0.5, y) * 1.3; // out in front of the booth's roof
      head.position.x = sin(up * 3.4) * 0.16 * glide;
      head.rotation.set(0, up > 0 && up < 0.5 ? up / 0.5 * PI * 4 : 0, sin(a * 50) * 0.05 * swell + sin(up * 3.4 + 0.6) * 0.24 * glide);
      flame.visible = up > 0 && up < 0.75; flame.scale.set(1, 0.8 + 0.4 * abs(sin(a * 40)), 1);
      const open = clamp01((up - 0.6) / 0.25) * (1 - smooth(land - 0.02, land + 0.16, a));
      chute.visible = open > 0.01; chute.scale.set(max(0.001, easeOutBack(open)), max(0.001, open), max(0.001, easeOutBack(open)));
      const sp = min(1, y * 2.4) * (0.55 + 0.16 * sin(up * 21) * exp(-up * 1.4));
      spring.forEach((r, i) => { r.visible = y > 0.02; r.position.set(sin(up * 9) * 0.05 * i / 6 * off, 0.7 + sp * i / 6, 0); });
      if (up > 0.35 && off > 0.3) { // where did it go?
        refs.handL.position.set(-0.3 + sin(up * 7) * 0.2, 1.0 + cos(up * 9) * 0.13, 0.22); refs.handR.position.set(0.3 + cos(up * 8) * 0.2, 1.0 + sin(up * 10) * 0.13, 0.22);
        torso.rotation.y = sin(up * 5) * 0.3;
      } else { refs.handL.position.set(-0.55, 0.72 + 0.2 * swell, 0.2); refs.handR.position.set(0.55, 0.72 + 0.2 * swell, 0.2); }
      const neck = 1.25;
      for (let i = 0; i < 26; i++) { const q = clamp01(up / (0.6 + rnd(i) * 0.5)), an = i / 26 * PI * 2; smoke.put(i, cos(an) * q * (0.7 + rnd(i, 2) * 0.5), neck + sin(an) * q * 0.5 + q * 0.2, 0.1, up > 0 ? (0.1 + q * 0.2) * (1 - smooth(0.45, 1, q)) : 0); }
      smoke.done();
      for (let i = 0; i < 22; i++) { const d = max(0, up), an = rnd(i, 7) * PI * 2; bits.put(i, cos(an) * (1 + rnd(i, 3)) * d, neck + (1.5 + rnd(i, 4) * 2.2) * d - 3.6 * d * d, 0.5, up > 0 ? 0.075 * (1 - smooth(0.7, 1.2, d)) : 0, 1, an + d * 9); }
      bits.done();
      bang.visible = up > 0 && up < 0.7; bang.position.set(0, neck + 0.15, 0.95); bang.rotation.z = 0.12; bang.scale.setScalar(max(0.001, easeOutBack(clamp01(up / 0.12)) * 1.5 * (1 - smooth(0.5, 0.7, up))));
      return { shake: swell * 0.3 + (up > 0 ? exp(-up * 5) * 1.3 : 0) + abs(thud) * 0.5, face: a > T0 + 0.7 && a < land ? 'happy' : a > land ? 'squish' : null };
    };
  },

  /** Applause with giant gloves. The head is in the way. */
  '👏'({ refs, head, torso, top, hatUp }) {
    const white = paint('#ffffff'), gloves = [refs.handL, refs.handR].map((hand, i) => {
      const g = new THREE.Group(), s = i ? 1 : -1, add = (m, x, y, z, rz = 0) => { m.position.set(x, y, z); m.rotation.z = rz; g.add(m); return m; };
      const palm = add(ball(0.24, white), 0, 0, 0); palm.scale.set(0.5, 1, 0.95);
      for (const z of [-0.17, 0, 0.17]) add(mesh(new THREE.CapsuleGeometry(0.085, 0.24, 8, 18), white), 0, 0.3 - abs(z) * 0.3, z);
      const thumb = add(mesh(new THREE.CapsuleGeometry(0.075, 0.14, 8, 18), white), -s * 0.04, 0.06, 0.28); thumb.rotation.x = 0.9;
      const cuff = add(mesh(new THREE.TorusGeometry(0.115, 0.045, 12, 28), paint(RED)), 0, -0.25, 0); cuff.rotation.x = PI / 2;
      hand.add(g);
      return g;
    });
    const star = new THREE.Shape(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 0.5 : 1, an = i / 16 * PI * 2; i ? star.lineTo(cos(an) * r, sin(an) * r) : star.moveTo(r, 0); }
    const burst = swarm(top, new THREE.ExtrudeGeometry(star, { depth: 0.25, bevelEnabled: false }), flat({ color: '#ffd23f' }), 6), word = shout('SMACK!', '#ffffff');
    top.add(word);
    return (a, secs) => {
      const k = hold(a, secs, 0.3), P = 0.44, q = (a - 0.3) / P, p = q < 0 ? 0 : q % 1, n = floor(q);
      const shut = q < 0 ? 0 : exp(-(((p - 0.5) / 0.15) ** 2)), wide = 0.62 * (1 - shut);
      const sq = shut * k;
      head.scale.set(1 - 0.42 * sq, 1 + 0.26 * sq, 1 + 0.1 * sq);
      head.rotation.set(0, 0, (n % 2 ? 1 : -1) * 0.1 * (1 - shut) * k);
      torso.rotation.z = 0;
      const x = refs.dims.sx * (1 - 0.42 * sq) + 0.1 + wide;
      refs.handL.position.set(-0.5 + (0.5 - x) * min(1, k), 0.3 + 0.75 * min(1, k), 0.12); refs.handR.position.set(0.5 - (0.5 - x) * min(1, k), 0.3 + 0.75 * min(1, k), 0.12);
      gloves.forEach((g, i) => { g.scale.setScalar(max(0.001, k * 1.05)); g.rotation.set(0, (i ? -1 : 1) * 0.75, (i ? 1 : -1) * 0.5 * (1 - shut)); });
      const since = q < 0.5 ? -1 : ((q - 0.5) % 1) * P;
      for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, d = max(0, since); burst.put(i, side * (0.42 + d * 1.5), 1.5 + (floor(i / 2) - 1) * (0.2 + d * 1.6), 0.55, since >= 0 ? 0.12 * smooth(0, 0.05, d) * (1 - smooth(0.12, 0.28, d)) * min(1, k) : 0, 1, d * 6 + i); }
      burst.done();
      word.visible = since >= 0 && since < 0.3; word.position.set((n % 2 ? 1 : -1) * 0.25, 2.2, 0.8); word.rotation.z = (n % 2 ? -1 : 1) * 0.16; word.scale.setScalar(max(0.001, easeOutBack(clamp01(since / 0.1)) * min(1, k) * 1.15));
      hatUp(sq * 0.22, 0);
      return { shake: shut * 0.5 * k };
    };
  },

  /** Keels over, tongue out, lily in hand. The ghost floats up, waves, and is pulled back in. */
  '💀'({ refs, torso, head, top, skin }) {
    const g = new THREE.Group(), white = paint('#ffffff', { emissive: '#b9c6ff', emissiveIntensity: 0.55 }), ink = flat({ color: '#2a176e' });
    const prof = [[0.001, 0.62], [0.16, 0.58], [0.27, 0.44], [0.3, 0.22], [0.31, 0], [0.36, -0.24], [0.3, -0.28], [0.001, -0.2]].map(([x, y]) => new THREE.Vector2(x, y));
    const body = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof.slice(0, 6)).getPoints(30), 40), white);
    white.side = THREE.DoubleSide;
    g.add(body);
    for (const s of [-1, 1]) { const e = ball(0.052, ink); e.scale.set(1, 1.5, 0.5); e.position.set(s * 0.1, 0.36, 0.255); g.add(e); }
    const mouth = ball(0.05, ink); mouth.scale.set(1, 1.3, 0.5); mouth.position.set(0, 0.2, 0.285); g.add(mouth);
    const halo = mesh(new THREE.TorusGeometry(0.19, 0.035, 12, 36), flat({ color: '#ffd23f' })); halo.rotation.x = PI / 2 - 0.25; halo.position.y = 0.78; g.add(halo);
    const wings = [-1, 1].map((s) => { const w = new THREE.Group(); [[0.2, 0.13, 0.17], [0.34, 0.06, 0.13], [0.45, -0.02, 0.09]].forEach(([x, y, r]) => { const f = ball(r, white); f.scale.z = 0.4; f.position.set(s * x, y, 0); w.add(f); }); w.position.set(s * 0.2, 0.2, -0.12); g.add(w); return { w, s }; });
    const arm = mesh(new THREE.CapsuleGeometry(0.06, 0.2, 8, 16), white); g.add(arm);
    top.add(g);
    const lily = new THREE.Group(), stem = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 10), paint('#22a35a')), eye = ball(0.06, paint('#ffd23f'));
    lily.add(stem, eye); eye.position.set(0, 0.27, 0.03);
    for (let i = 0; i < 6; i++) { const p = ball(0.085, paint('#ffffff')); p.scale.set(0.62, 1.25, 0.35); const an = i / 6 * PI * 2; p.position.set(sin(an) * 0.11, 0.27 + cos(an) * 0.11, 0); p.rotation.z = -an; lily.add(p); }
    torso.add(lily);
    return (a, secs) => {
      const down = clamp01(a / 0.35), b = down * down * (3 - 2 * down), bounce = a > 0.35 ? exp(-(a - 0.35) * 7) * sin((a - 0.35) * 22) : 0, up = smooth(secs - 0.4, secs - 0.05, a), k = b * (1 - up);
      skin(-0.45 * k);
      torso.rotation.z = -0.16 * k; torso.position.y = -0.16 * k;
      head.rotation.set(0.12 * k, 0, (-0.92 - bounce * 0.3) * k); head.position.y = 1.07 - 0.1 * k; head.position.x = 0.16 * k;
      refs.handL.position.set(-0.07, 0.42, 0.42); refs.handR.position.set(0.07, 0.38, 0.42);
      if (k < 0.5) { refs.handL.position.set(-0.36, 0.2, 0.36); refs.handR.position.set(0.36, 0.2, 0.36); }
      lily.position.set(-0.16, 0.42, 0.52); lily.rotation.z = 0.5 + sin(a * 2) * 0.05; lily.scale.setScalar(max(0.001, easeOutBack(clamp01((a - 0.45) / 0.25)) * (1 - up)));
      const r = smooth(0.7, 1.5, a), sink = clamp01((a - (secs - 0.75)) / 0.35), out = r * (1 - sink * sink);
      g.visible = r > 0 && sink < 1;
      g.position.set(sin(a * 2.4) * 0.14 * out - 0.24 * out, 0.95 + out * 0.72, 0.35 + out * 0.75);
      g.scale.set(max(0.001, out * (1 - sink * 0.5)), max(0.001, out * (1 + sink * 0.8)), max(0.001, out)); g.rotation.z = sin(a * 2.4 + 1) * 0.12;
      wings.forEach(({ w, s }) => { w.rotation.z = s * (0.25 + sin(a * 13) * 0.45); });
      arm.position.set(0.36, 0.3 + 0.03 * sin(a * 11), 0.12); arm.rotation.z = -0.6 + sin(a * 11) * 0.45;
      return { shake: a > 0.3 ? exp(-(a - 0.3) * 8) * 0.8 : 0 };
    };
  },

  /** Caught lying: the nose turns to wood and grows, creak by creak. It sprouts a leaf, and a bird moves in. */
  '🤥'({ refs, head, torso, side }) {
    const wood = paint('#e0a060'), dark = paint('#b87838'), n = refs.nose.position, g = new THREE.Group();
    const stick = mesh(new THREE.CylinderGeometry(0.062, 0.085, 1, 24), wood), tip = ball(0.068, wood);
    stick.rotation.x = PI / 2;
    const rings = [0.3, 0.62, 0.86].map((at) => { const r = mesh(new THREE.TorusGeometry(0.076 - at * 0.016, 0.012, 8, 28), dark); g.add(r); return { r, at }; });
    const twig = new THREE.Group(), stem = mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.2, 10), dark), leaves = [-1, 1].map((k) => { const l = ball(0.1, paint('#22c55e')); l.scale.set(0.5, 1, 0.22); l.position.set(k * 0.07, 0.24, 0); l.rotation.z = -k * 0.7; twig.add(l); return l; });
    stem.position.y = 0.09; twig.add(stem);
    const bird = new THREE.Group(), blue = paint('#3e9bff'), ink = paint('#16123a');
    const part = (m, x, y, z, sx = 1, sy = 1, sz = 1) => { m.position.set(x, y, z); m.scale.set(sx, sy, sz); bird.add(m); return m; };
    part(ball(0.14, blue), 0, 0.13, 0, 1.15, 1, 1); part(ball(0.095, paint('#fff6e4')), 0.06, 0.1, 0.05, 1, 1, 1);
    part(ball(0.1, blue), 0.09, 0.28, 0); part(ball(0.02, ink), 0.13, 0.31, 0.085); part(ball(0.02, ink), 0.13, 0.31, -0.085);
    const beak = part(mesh(new THREE.ConeGeometry(0.035, 0.1, 14), paint('#ff9a1a')), 0.22, 0.28, 0); beak.rotation.z = -PI / 2;
    const tail = part(ball(0.08, blue), -0.18, 0.18, 0, 1.3, 0.35, 0.7); tail.rotation.z = -0.5;
    const wings = [-1, 1].map((k) => part(ball(0.09, paint('#2478dd')), -0.02, 0.16, k * 0.13, 1.1, 0.8, 0.3));
    bird.rotation.y = side > 0 ? 0 : PI; // it looks out over the end
    g.add(stick, tip, twig, bird);
    g.position.set(0, n.y, n.z * 0.92);
    head.add(g);
    const LAND = 1.72;
    return (a, secs) => {
      const back = smooth(secs - 0.42, secs - 0.24, a), jerk = (d) => boing(a - d, 16, 6);
      const L = max(0.02, (0.4 * jerk(0.25) + 0.45 * jerk(0.7) + 0.6 * jerk(1.15)) * (1 - back)), k = min(1, L * 3);
      const turn = smooth(0.05, 0.35, a) * (1 - smooth(secs - 0.25, secs, a)), sat = a > LAND ? 1 - smooth(secs - 0.6, secs - 0.42, a) : 0;
      const dip = a > LAND ? (0.13 + 0.16 * exp(-(a - LAND) * 4) * cos((a - LAND) * 15)) * sat : 0; // it bends under the bird
      head.rotation.set(-0.08 * turn, side * 0.78 * turn, 0);
      torso.rotation.y = side * 0.12 * turn;
      g.rotation.x = -0.1 + dip;
      g.scale.set(max(0.001, k), max(0.001, k), 1);
      stick.scale.y = L; stick.position.z = L / 2; tip.position.z = L;
      for (const { r, at } of rings) { r.position.z = L * at; r.visible = L > 0.3; }
      const s = easeOutBack(clamp01((a - 1.35) / 0.3)) * (1 - back);
      twig.visible = s > 0.01; twig.position.set(0, 0.05, L * 0.55); twig.scale.setScalar(max(0.001, s)); twig.rotation.z = sin(a * 5) * 0.08;
      leaves.forEach((l, i) => { l.rotation.x = sin(a * 7 + i) * 0.2; });
      const fly = clamp01((a - 1.1) / (LAND - 1.1)), off = clamp01((a - (secs - 0.6)) / 0.5);
      bird.visible = fly > 0 && off < 1;
      const air = max(1 - fly, off);
      bird.position.set(sin(a * 9) * 0.1 * air, 0.06 + (1 - fly) * 1.1 + off * off * 1.8 + (sat ? abs(sin(a * 13)) * 0.03 : 0), L - 0.12 + (1 - fly) * 0.6 + off * 0.5);
      bird.rotation.set(0, (side > 0 ? 0 : PI) + (sat ? sin(a * 6) * 0.35 : 0), 0);
      bird.scale.setScalar(1.15);
      wings.forEach((w, i) => { w.rotation.x = air > 0.02 ? (i ? 1 : -1) * sin(a * 45) * 0.9 : 0; });
      const hide = smooth(0.3, 0.6, a) * (1 - back); // hands up: who, me?
      refs.handL.position.set(-0.36 - 0.24 * hide, 0.2 + 0.42 * hide, 0.36 - 0.1 * hide); refs.handR.position.set(0.36 + 0.24 * hide, 0.2 + 0.42 * hide, 0.36 - 0.1 * hide);
      return { shake: exp(-max(0, a - 1.15) * 7) * (a > 1.15 ? 0.6 : 0), face: a > LAND ? 'happy' : a < 0.2 ? 'happy' : null };
    };
  },

  /** The spy: a whirl, and there they are in the world's worst disguise, tiptoeing off without getting anywhere. */
  '🕵️'({ rig, refs, head, torso, bare, belly }) {
    const kit = new THREE.Group(), ink = paint('#1d1638'), { sx, sy, sz } = refs.dims, felt = paint('#8a6a4a'), hair = paint('#4a2c1a');
    // Hat
    const hat = new THREE.Group(), brim = mesh(new THREE.CylinderGeometry(sx * 1.5, sx * 1.55, 0.05, 40), felt), crown = mesh(new THREE.CylinderGeometry(sx * 0.82, sx * 0.98, 0.34, 40), felt), band = mesh(new THREE.CylinderGeometry(sx * 0.99, sx * 1.01, 0.1, 40), ink);
    crown.position.y = 0.18; band.position.y = 0.07; hat.add(brim, crown, band); hat.position.y = sy * 0.72; hat.rotation.x = -0.1;
    // Glasses, brows, a big pink nose and a moustache
    const [l, r] = refs.eyes, ey = (l.y + r.y) / 2, ex = max(0.13, abs(l.x)), ez = max(l.z, sz * 0.9) + 0.06, mask = new THREE.Group();
    const brows = [-1, 1].map((k) => {
      const ring = mesh(new THREE.TorusGeometry(ex * 0.86, 0.03, 12, 36), ink); ring.position.set(k * ex, 0, 0); mask.add(ring);
      const b = mesh(new THREE.CapsuleGeometry(0.045, ex * 1.1, 8, 16), hair); b.rotation.z = PI / 2; mask.add(b);
      return { b, k };
    });
    const nose = ball(0.115, paint('#ffa58c')), tash = new THREE.Group();
    nose.scale.set(0.9, 1.25, 1.15); nose.position.set(0, -0.12, 0.09); mask.add(nose);
    for (const k of [-1, 1]) { const m = ball(0.115, hair); m.scale.set(1.35, 0.55, 0.6); m.position.set(k * 0.115, 0, 0); m.rotation.z = -k * 0.3; tash.add(m); }
    tash.position.set(0, -0.27, 0.05); mask.add(tash);
    mask.position.set(0, ey, ez);
    kit.add(hat, mask); head.add(kit);
    // Collar up
    const coat = mesh(new THREE.CylinderGeometry(0.4, 0.25, 0.3, 32, 1, true, 0.5, PI * 2 - 1), paint('#c9a26b', { side: THREE.DoubleSide }));
    coat.position.y = 0.72; torso.add(coat);
    return (a, secs) => {
      const IN = 0.62, OUT = secs - 0.45, on = a > IN && a < OUT, whirl = a < IN + 0.25 ? smooth(0, IN + 0.25, a) : a > OUT - 0.25 ? smooth(OUT - 0.25, secs, a) : 0;
      kit.visible = coat.visible = on; bare(on);
      const pop = on ? easeOutBack(clamp01((a - IN) / 0.22)) : 0; kit.scale.setScalar(max(0.001, 0.6 + 0.4 * pop));
      rig.root.rotation.y = whirl * PI * 6; rig.root.position.y = on ? 0 : sin(PI * whirl) * 0.1;
      const p = a - IN - 0.3, go = smooth(0, 0.3, p) * (1 - smooth(OUT - 0.5, OUT - 0.25, a)), beat = p / 0.64, step = abs(sin(beat * PI));
      rig.root.position.x = sin(beat * PI / 2) * 0.2 * go; rig.root.position.y += step * 0.13 * go;
      torso.rotation.set(0.12 * go, 0, sin(beat * PI) * 0.13 * go);
      belly(1 - 0.05 * go * step, 1 + 0.06 * go * step);
      const look = sin(beat * PI / 2 + 0.5); head.rotation.set(0.08 * go, look * 0.65 * go, -sin(beat * PI) * 0.1 * go); // left, right, left
      for (const { b, k } of brows) b.position.set(k * ex, ex * 1.12 + max(0, sin(a * 15 + (k > 0 ? 1.5 : 0))) * 0.09, 0.02);
      tash.rotation.z = sin(a * 13) * 0.13; hat.position.y = sy * 0.72 + step * 0.05 * go;
      refs.handL.position.set(-0.24, 0.66 + sin(beat * PI) * 0.08 * go, 0.5); refs.handR.position.set(0.24, 0.66 - sin(beat * PI) * 0.08 * go, 0.5); // paws up
      return { shake: a > IN && a < IN + 0.3 ? 0.4 : 0, face: on ? 'happy' : 'shock' };
    };
  },

  /** A whole chilli in one bite. It goes red from the neck up, and then the fire comes out. */
  '🌶️'({ refs, head, torso, side, skin, hatUp, belly }) {
    const red = paint('#ff2a2a'), chili = new THREE.Group(), my = refs.mouth.y, mz = refs.mouth.z;
    const curve = new THREE.CatmullRomCurve3([V(0, 0.3, 0), V(0.02, 0.1, 0), V(0.07, -0.1, 0), V(0.2, -0.28, 0)]);
    const tube = new THREE.TubeGeometry(curve, 28, 0.1, 18), pos = tube.attributes.position, c = V(0, 0, 0);
    for (let i = 0; i <= 28; i++) { curve.getPointAt(i / 28, c); const k = 1 - (i / 28) ** 2.2; for (let j = 0; j <= 18; j++) { const n = i * 19 + j; pos.setXYZ(n, c.x + (pos.getX(n) - c.x) * k, c.y + (pos.getY(n) - c.y) * k, c.z + (pos.getZ(n) - c.z) * k); } }
    tube.computeVertexNormals();
    const cap = ball(0.105, paint('#22a35a')), stem = mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.16, 10), cap.material);
    cap.scale.y = 0.55; cap.position.y = 0.3; stem.position.y = 0.4; chili.add(mesh(tube, red), cap, stem); head.add(chili);
    const jet = new THREE.Group(), N = 60, hot = swarm(jet, new THREE.SphereGeometry(1, 16, 12), flat({ color: '#ff4a12' }), N), mid = swarm(jet, new THREE.SphereGeometry(1, 16, 12), flat({ color: '#ff9a1a' }), N), core = swarm(jet, new THREE.SphereGeometry(1, 14, 10), flat({ color: '#ffe45c' }), N);
    jet.position.set(0, my, mz * 0.95); head.add(jet);
    const puffs = swarm(head, new THREE.SphereGeometry(1, 16, 12), paint('#ffffff', { emissive: '#8f8fb0', emissiveIntensity: 0.5 }), 16);
    return (a, secs) => {
      const FIRE = 1.4, END = secs - 0.75, eat = clamp01((a - 0.1) / 0.42), chew = a > 0.5 && a < 0.95, heat = smooth(0.75, FIRE, a) * (1 - smooth(END, secs - 0.1, a)), on = smooth(FIRE, FIRE + 0.14, a) * (1 - smooth(END - 0.15, END, a));
      chili.visible = a < 0.52;
      chili.position.set(side * 0.55 * (1 - eat), my + (1 - eat) * 0.5, mz + 0.16 + (1 - eat) * 0.35); chili.rotation.z = side * (1 - eat) * 1.6; chili.scale.setScalar(max(0.001, 1.25 - eat * eat * 0.95));
      skin(0.95 * heat);
      const swell = smooth(0.85, FIRE, a) * (1 - on), z = sin(a * 63) * 0.03 * max(on, swell * 0.7);
      head.scale.set(1 + 0.24 * swell + (chew ? sin(a * 26) * 0.05 : 0), 1 + 0.12 * swell - (chew ? sin(a * 26) * 0.05 : 0), 1 + 0.2 * swell);
      head.rotation.set(-0.26 * swell + 0.04 * on + z, side * 0.85 * smooth(FIRE - 0.18, FIRE, a) * (1 - smooth(END, secs - 0.15, a)), z);
      torso.rotation.x = -0.16 * swell + 0.1 * on; belly(1 + 0.16 * swell, 1);
      refs.handL.position.set(-0.6, 0.45 + 0.45 * max(swell, on) + sin(a * 40) * 0.06 * on, 0.2); refs.handR.position.set(0.6, 0.45 + 0.45 * max(swell, on) - sin(a * 40) * 0.06 * on, 0.2);
      hatUp(on * (0.3 + abs(sin(a * 24)) * 0.08) + swell * 0.08, sin(a * 30) * 0.1 * on);
      for (let i = 0; i < N; i++) {
        const q = (a / 0.42 + i / N) % 1, d = q * 1.55, w = 0.05 + q * 0.3, X = (rnd(i) - 0.5) * w * 1.5, Y = (rnd(i, 2) - 0.5) * w * 1.5 + q * q * 0.22, S = (0.07 + q * 0.17) * (1 - smooth(0.72, 1, q)) * on;
        hot.put(i, X, Y, d, S); // the brighter layers a little closer to us, or the red would hide them
        const o = 0.05 + q * 0.26, ox = -side * 0.8 * o, oz = 0.55 * o;
        mid.put(i, X * 0.6 + ox, Y * 0.7, d * 0.84 + oz, S * 0.78); core.put(i, X * 0.35 + ox * 1.8, Y * 0.45, d * 0.6 + oz * 1.8, S * 0.6);
      }
      hot.done(); mid.done(); core.done();
      for (let i = 0; i < 16; i++) { const q = (a - END - i * 0.02) / 0.6, s = i % 2 ? 1 : -1; puffs.put(i, s * (refs.dims.sx + 0.1 + q * 0.5) * 0.9, q * 0.7 + rnd(i) * 0.2, 0.1 + rnd(i, 2) * 0.3, q > 0 && q < 1 ? 0.13 * sin(q * PI) : 0); }
      puffs.done();
      return { shake: 0.3 * swell + 0.6 * on, face: a < 0.5 ? 'happy' : a < FIRE ? 'squish' : a > END ? 'dead' : 'shock' };
    };
  }
};

/**
 * o: { side: which way the eyes fly (1 = to the viewer's right), rise: how high a head may take off,
 *      onStart(e): it begins now (for the sound) }
 */
export function emoter(rig, model, o = {}) {
  const { refs } = rig, { head, torso } = refs, headMesh = head.children[0];
  const top = new THREE.Group(); // stands beside the body: ghosts, smoke, words
  model.add(top);
  const bodyMesh = torso.children.find((m) => m.geometry?.type === 'LatheGeometry'), body0 = bodyMesh?.scale.clone();
  const lids = [refs.hat, refs.glasses].filter(Boolean).map((g) => ({ g, y: g.position.y, r: g.rotation.z }));
  const spin = refs.hat;
  // The skin changes colour: every material in their skin tone, and the painted face
  const tone = refs.handL.children[0].material.color.getHex(), skins = new Set([headMesh.material]);
  rig.root.traverse((m) => { if (m.isMesh && m.material.color?.getHex() === tone) skins.add(m.material); });
  const red = new THREE.Color('#ff1a00');
  const x = {
    rig, refs, head, torso, top, headMesh, side: o.side || 1, rise: o.rise || 1.5,
    belly(wide, tall) { bodyMesh?.scale.set(body0.x * wide, body0.y * tall, body0.z * (1 + (wide - 1) * 1.5)); },
    hatUp(y, turn) { for (const l of lids) { l.g.position.y = l.y + y * (l.g === spin ? 1 : 0.7); l.g.rotation.z = l.r + (l.g === spin ? turn : 0); } },
    /** Their own hat and glasses off (and back on). */
    bare(off) { for (const l of lids) l.g.visible = !off; },
    /** 0 … 1: red in the face; below 0: grey as a ghost. */
    skin(k) { for (const m of skins) { m.emissive.copy(k < 0 ? red.set('#8fa4c8') : red.set('#ff1a00')); m.emissiveIntensity = abs(k) * (k < 0 ? 0.55 : 0.8); } }
  };
  const built = {}; // e → { act, parts }
  let cur = null, next = null, at = 0;

  function show(e, on) { for (const p of built[e]?.parts || []) p.visible = on; }
  function begin(e, t) {
    if (!built[e]) {
      // Remember what this act adds, to hide it afterwards
      const homes = [head, torso, top, refs.handL, refs.handR], before = homes.map((h) => h.children.length);
      const act = ACTS[e](x);
      built[e] = { act, parts: homes.flatMap((h, i) => h.children.slice(before[i])) };
    }
    cur = e; at = t;
    show(e, true);
    o.onStart?.(e);
  }
  function rest() {
    head.scale.set(1, 1, 1); head.position.x = head.position.z = 0; torso.position.y = torsoY; rig.root.rotation.z = 0;
    x.belly(1, 1); x.hatUp(0, 0); x.skin(0); x.bare(false);
    rig.root.rotation.y = 0; rig.root.position.x = 0;
  }
  const torsoY = torso.position.y;

  return {
    flood: 0, shake: 0,
    get busy() { return !!(cur || next); },
    /** The face to paint this frame (null: their own). */
    face: null,
    play(e, t) {
      if (!ACTS[e]) return false;
      if (!cur) begin(e, t);
      // The same one again: only once it's nearly over, so hammering the button doesn't queue a minute of it
      else if (e !== cur || t - at > EMOTES[cur].secs * 0.6) next = e;
      return true;
    },
    tick(t, still) {
      this.flood = this.shake = 0; this.face = null;
      if (cur && (t - at >= EMOTES[cur].secs || (next && next !== cur && t - at > 1.6))) {
        show(cur, false); rest(); cur = null;
        if (next) { const e = next; next = null; begin(e, t); }
      }
      if (!cur) return;
      const { secs, face } = EMOTES[cur];
      const a = still ? secs * 0.45 : t - at; // reduced motion: one funny picture
      rest();
      const r = built[cur].act(a, secs, still) || {};
      this.flood = r.flood || 0; this.shake = still ? 0 : r.shake || 0;
      this.face = a > secs - 0.12 ? null : r.face || face;
    }
  };
}
