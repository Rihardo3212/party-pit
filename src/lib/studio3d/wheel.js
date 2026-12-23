// The prize wheel (Wedge Rush, Showdown), made of the toy kit: coloured slices with icons, pegs,
// a flapper that clicks over them, a bulb rim like the big screen's, and a hub icon. Slices run clockwise from the
// top, like the 2D wheel, and spinAngle() turns the game's spin into the same motion.
import { THREE, FONT, TOY, paint, canvasTex, clamp01 } from './kit.js';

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

/**
 * How far the wheel has turned (radians, clockwise) at `now`, and the slice it landed on (-1 while
 * turning). n slices; to: the winning slice; turns: full turns first; start/duration in ms.
 */
export function spinAngle({ n, to, turns, start, duration, now, still = false }) {
  const th = (Math.PI * 2) / n;
  const final = turns * Math.PI * 2 + (Math.PI * 2 - (to + 0.5) * th);
  const p = clamp01((now - start) / duration);
  return { angle: (still ? (p > 0 ? 1 : 0) : spinEase(p)) * final, landed: p >= 1 ? to : -1 };
}

// Some icons are dark, so each sits on a cream disc
const emoji = (icon, size) => new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
  transparent: true, toneMapped: false,
  map: canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = TOY.cream; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 3, 0, 7); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = TOY.ink; c.font = `150px ${FONT}`; c.fillText(icon, w / 2, h / 2 + 10);
  })
}));

/** items: [{ icon, color }]; hub: the icon in the middle. R: the slices' radius. It faces +z. */
export function buildWheel(items, { hub = '⚡', R = 1.62 } = {}) {
  const D = 0.26, N = items.length, th = (Math.PI * 2) / N, RIM = R + 0.15;
  const rig = new THREE.Group(), wheel = new THREE.Group();
  const cream = paint(TOY.cream), gold = paint(TOY.gold), violet = paint(TOY.set);
  const disc = (r, h, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 72), mat); m.rotation.x = Math.PI / 2; m.castShadow = true; return m; };
  rig.add(wheel);
  const slices = items.map((it, i) => {
    // theta 0 at the top, going clockwise (as seen from the front): slice i like the 2D wheel
    const mat = paint(it.color, { emissive: it.color, emissiveIntensity: 0 });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, D, Math.max(12, Math.round(144 / N)), 1, false, i * th, th), mat);
    m.rotation.x = -Math.PI / 2;
    const mid = (i + 0.5) * th, a = i * th;
    const face = emoji(it.icon, N > 8 ? 0.58 : 0.8);
    face.position.set(Math.sin(mid) * R * 0.68, Math.cos(mid) * R * 0.68, D / 2 + 0.01);
    face.rotation.z = -mid;
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.05, R, D + 0.04), cream);
    line.position.set(Math.sin(a) * R / 2, Math.cos(a) * R / 2, 0);
    line.rotation.z = -a;
    // A peg at every divider: the flapper clicks over them
    const peg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), cream);
    peg.position.set(Math.sin(a) * RIM, Math.cos(a) * RIM, 0.24);
    wheel.add(m, face, line, peg);
    return mat;
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(RIM, 0.17, 20, 96), violet);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.045, 12, 96), gold);
  trim.position.z = D / 2 + 0.03;
  rim.castShadow = true;
  // Bulbs between the pegs
  const per = Math.max(2, Math.round(36 / N)), NB = N * per;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial(), NB);
  const m4 = new THREE.Matrix4(), bc = new THREE.Color('#ffe2a0'), tmp = new THREE.Color();
  for (let i = 0; i < NB; i++) {
    const a = ((i + 0.5) / NB) * Math.PI * 2;
    bulbs.setMatrixAt(i, m4.makeTranslation(Math.sin(a) * RIM, Math.cos(a) * RIM, 0.15));
    bulbs.setColorAt(i, bc);
  }
  const knob = disc(0.44, D + 0.2, gold), cap = disc(0.36, D + 0.26, violet), icon = emoji(hub, 0.56);
  icon.position.z = D / 2 + 0.14;
  wheel.add(rim, trim, bulbs, knob, cap, icon);

  // Flapper at the top: kicked by each peg going past
  const flap = new THREE.Group();
  flap.position.set(0, RIM + 0.2, 0.3);
  const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 24), paint('#ff4757'));
  tongue.rotation.z = Math.PI;
  tongue.scale.z = 0.5;
  tongue.position.y = -0.12;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), gold);
  pin.position.set(0, 0.1, 0.04);
  flap.add(tongue, pin);
  rig.add(flap);

  let lastPeg = 0, lastStep = '';
  return {
    group: rig,
    /** angle: how far it has turned (radians, clockwise); landed: the slice that won, or -1. */
    set(angle, landed, t, still) {
      wheel.rotation.z = -angle;
      const peg = Math.floor(angle / th);
      if (peg !== lastPeg) { lastPeg = peg; flap.rotation.z = -0.55; }
      flap.rotation.z *= still ? 0 : 0.86;
      slices.forEach((m, i) => { m.emissiveIntensity = i === landed ? 0.3 + (still ? 0 : Math.sin(t * 4) * 0.2) : 0; });
      const step = Math.floor(t * (landed >= 0 ? 3 : 8)), sig = `${landed}|${step}`;
      if (sig === lastStep) return;
      lastStep = sig;
      for (let i = 0; i < NB; i++) bulbs.setColorAt(i, tmp.copy(bc).multiplyScalar((landed >= 0 ? step % 2 === 0 : (i + step) % 3 === 0) ? 1.3 : 0.62));
      bulbs.instanceColor.needsUpdate = true;
    }
  };
}

/** The wheel as an object on the big screen (screen.js props), on its left half. spinOf(s): { to, turns, start, duration }. */
export function wheelProp(items, hub, spinOf) {
  const wheel = buildWheel(items, { hub }), group = new THREE.Group();
  group.add(wheel.group);
  group.position.set(-2.35, 0.22, 0.2);
  let last = { angle: 0, landed: -1 };
  return {
    group,
    tick({ t, still, now, s, on }) {
      const spin = on && spinOf(s);
      if (spin) last = spinAngle({ n: items.length, ...spin, now, still });
      wheel.set(last.angle, last.landed, t, still);
    }
  };
}
