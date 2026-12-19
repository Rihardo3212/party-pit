// The prize wheel of the 3D studio (Wedge Rush, Showdown): coloured slices with icons, pegs,
// a flapper that clicks over them, rim bulbs, and a hub icon. Slices run clockwise from the
// top, like the 2D wheel, and spinAngle() turns the game's spin into the same motion.
import { THREE, FONT, gloss, rbox, canvasTex, decal, disposeTree, clamp01 } from './kit.js';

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

const emojiTex = (icon, px = 180) => canvasTex(256, 256, (c, w, h) => {
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${px}px ${FONT}`; c.fillText(icon, w / 2, h / 2 + 12);
});

/** items: [{ icon, color }]; hub: the icon in the middle. R: the wheel's radius. */
export function buildWheel(items, { hub = '⚡', R = 2.05 } = {}) {
  const D = 0.32;
  const rig = new THREE.Group();
  const N = items.length, th = (Math.PI * 2) / N;
  const iconSize = N > 8 ? 0.62 : 0.85;

  // Stand down to the floor
  const pole = rbox(0.5, 4.2, 0.5, 0.1, gloss('#1d0e55'));
  pole.position.set(0, -2.1, -0.5);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.3, 48), gloss('#1d0e55'));
  foot.position.set(0, -4.05, -0.5);
  rig.add(pole, foot);

  const wheel = new THREE.Group();
  rig.add(wheel);
  const segMats = [];
  items.forEach((it, i) => {
    // theta 0 at the top, going clockwise (as seen from the front): slice i like the 2D wheel
    const geo = new THREE.CylinderGeometry(R, R, D, Math.max(12, Math.round(192 / N)), 1, false, i * th, th);
    const mat = gloss(it.color, { roughness: 0.45, envMapIntensity: 0.2, emissive: it.color, emissiveIntensity: 0 });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = true;
    wheel.add(m);
    segMats.push(mat);
    const mid = i * th + th / 2;
    const d = decal(iconSize, iconSize, emojiTex(it.icon));
    d.position.set(Math.sin(mid) * R * 0.66, Math.cos(mid) * R * 0.66, D / 2 + 0.01);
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

  const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, D + 0.25, 48), gloss('#2a1675', { metalness: 0.3 }));
  hubM.rotation.x = Math.PI / 2;
  wheel.add(hubM);
  const hubD = decal(0.72, 0.72, emojiTex(hub, 170));
  hubD.position.z = (D + 0.25) / 2 + 0.01;
  wheel.add(hubD);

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
    },
    dispose() { disposeTree(rig); }
  };
}
