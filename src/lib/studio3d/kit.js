// Shared bits for the 3D game-show studio: renderer with bloom and quality levels, glossy
// materials, text on 3D surfaces (canvas textures), bulb chains, light cones and easing.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { setupMiiLights } from '../mii3d.js';

export { THREE };

export const FONT = `'Lilita One', 'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif`;
export const BODY = `'Nunito', 'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif`;

export const C = {
  bg: '#150a3c', paperInk: '#2a176e', sun: '#ffd23f',
  A: '#ff4757', B: '#3e8bff', C: '#ffb400', D: '#22c55e', red: '#ff4757', green: '#22c55e'
};
export const LETTER_COLORS = [C.A, C.B, C.C, C.D];

/** Load the display fonts before any text is drawn onto a canvas texture. */
export async function fontsReady() {
  try {
    // Every weight the canvases use, with accented letters too (they are a separate file)
    await Promise.all([`80px 'Lilita One'`, `800 40px 'Nunito'`, `900 40px 'Nunito'`].map((f) => document.fonts.load(f, 'aő')));
  } catch { /* draw with fallbacks */ }
}

/** Free everything a model holds on the graphics card. */
export function disposeTree(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      for (const m of [].concat(o.material)) {
        for (const k of ['map', 'emissiveMap']) m[k]?.dispose?.();
        m.dispose();
      }
    }
  });
}

/* ---------- the toy set: every model on the booth stage is made of these ---------- */

export const TOY = { set: '#4529b8', gold: '#ffc02e', cream: '#fff6e4', ink: '#2a176e', screen: '#170a48', tile: '#3b26ae' };
/** The one finish of the toy set: soft satin paint. No chrome, glass or metal next to it. */
export const paint = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0, ...o });
/** An arm from a fixed shoulder to a moving hand (both in parent's space). Returns its updater. */
export function limb(parent, shoulder, hand, r, mat) {
  const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, 1, 20), mat);
  const joint = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
  arm.castShadow = joint.castShadow = true;
  joint.position.copy(shoulder);
  parent.add(arm, joint);
  return () => {
    d.subVectors(hand.position, shoulder);
    const len = Math.max(0.001, d.length());
    arm.position.copy(shoulder).addScaledVector(d, 0.5);
    arm.scale.y = len;
    arm.quaternion.setFromUnitVectors(up, d.divideScalar(len));
  };
}

const roundedGeo = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2));
export function rbox(w, h, d, r, mat) {
  const m = new THREE.Mesh(roundedGeo(w, h, d, r), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/* ---------- text on 3D surfaces ---------- */

export function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  if (draw) draw(x, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.redraw = (fn) => { x.clearRect(0, 0, w, h); fn(x, w, h); t.needsUpdate = true; };
  return t;
}

export function rr(x, X, Y, W, H, R) {
  x.beginPath();
  x.roundRect(X, Y, W, H, R);
}

export function fitText(x, text, maxW, size, font = FONT, weight = '') {
  let s = size;
  do { x.font = `${weight} ${s}px ${font}`; s -= 2; } while (x.measureText(text).width > maxW && s > 10);
  return s + 2;
}

/** Word-wrap text into at most maxLines lines, shrinking the font until it fits the box. */
export function wrapText(x, text, maxW, maxH, size, { font = FONT, weight = '', maxLines = 3, lh = 1.12, min = 28 } = {}) {
  for (let s = size; s >= min; s -= 4) {
    x.font = `${weight} ${s}px ${font}`;
    const lines = [];
    let line = '';
    for (const word of String(text).split(/\s+/)) {
      const t = line ? `${line} ${word}` : word;
      if (x.measureText(t).width <= maxW || !line) line = t;
      else { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
    const fits = lines.length <= maxLines && lines.every((l) => x.measureText(l).width <= maxW) && lines.length * s * lh <= maxH;
    if (fits || s - 4 < min) return { lines, size: s, lh: s * lh };
  }
  return { lines: [text], size: min, lh: min * lh };
}

export function bulbChain(points, { size = 0.07, colors = ['#ffe9a0'], on = 4, off = 0.35, every = 3, speed = 8 } = {}) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 12, 8), new THREE.MeshBasicMaterial(), points.length);
  const m4 = new THREE.Matrix4();
  const base = colors.map((c) => new THREE.Color(c));
  const tmp = new THREE.Color();
  points.forEach((p, i) => {
    mesh.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z));
    mesh.setColorAt(i, tmp.copy(base[i % base.length]).multiplyScalar(off));
  });
  let last = -1;
  /** mode: 'chase' (running lights), 'all' (all blink together, slowly), 'glow' (all on, gently pulsing), 'off'. */
  mesh.tick = (t, mode = 'chase') => {
    if (mode === 'glow') {
      const k = off + (on - off) * (0.6 + 0.4 * Math.sin(t * 2.6));
      for (let i = 0; i < points.length; i++) mesh.setColorAt(i, tmp.copy(base[i % base.length]).multiplyScalar(k));
      mesh.instanceColor.needsUpdate = true;
      last = -1;
      return;
    }
    const step = Math.floor(t * (mode === 'all' ? 2.4 : speed));
    const key = step * 3 + (mode === 'all' ? 1 : mode === 'off' ? 2 : 0);
    if (key === last) return;
    last = key;
    for (let i = 0; i < points.length; i++) {
      const lit = mode === 'off' ? false : mode === 'all' ? step % 2 === 0 : (i + step) % every === 0;
      mesh.setColorAt(i, tmp.copy(base[i % base.length]).multiplyScalar(lit ? on : off));
    }
    mesh.instanceColor.needsUpdate = true;
  };
  return mesh;
}

/* ---------- confetti ---------- */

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

export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const easeOutBack = (v) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
export const easeOutCubic = (v) => 1 - Math.pow(1 - v, 3);
export const lerp = (a, b, k) => a + (b - a) * k;
