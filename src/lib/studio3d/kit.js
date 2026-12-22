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

/* ---------- renderer, camera, bloom ---------- */

/**
 * quality 'high': mirror floor, bloom, shadows. 'low': none of those, for slower TVs and laptops.
 * The caller sizes it with resize(w, h, pixelRatio) and draws with render().
 */
export function createRenderer(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.style.display = 'block';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = backdropTexture();
  scene.fog = new THREE.Fog('#1e0f52', 22, 40);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = envTex;
  scene.environmentIntensity = 0.32;

  const camera = new THREE.PerspectiveCamera(39, 16 / 9, 0.1, 100);

  setupMiiLights(THREE, scene);
  // Those lights are tuned for a lone Mii on a plain backdrop; on a full stage they blow out.
  scene.traverse((o) => { if (o.isLight) o.intensity *= 0.62; });
  const wash1 = new THREE.PointLight('#8a5cff', 14, 30, 1.6);
  wash1.position.set(-8, 6, 2);
  const wash2 = new THREE.PointLight('#ff4fa3', 10, 30, 1.6);
  wash2.position.set(8, 5, 2);
  scene.add(wash1, wash2);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.3, 1.15);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let quality = 'high';
  let size = [1, 1, 1];

  return {
    renderer, scene, camera, composer,
    get quality() { return quality; },
    setQuality(q) {
      quality = q;
      bloom.enabled = q === 'high';
      renderer.shadowMap.enabled = q === 'high';
      scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true)); });
      this.resize(...size);
    },
    resize(w, h, pr) {
      size = [w, h, pr];
      const ratio = quality === 'high' ? pr : Math.min(pr, 1);
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(ratio);
      composer.setSize(w, h);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    },
    render() { composer.render(); },
    dispose() {
      renderer.setAnimationLoop(null);
      disposeTree(scene);
      scene.background?.dispose?.();
      envTex.dispose();
      composer.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer.domElement.remove();
    }
  };
}

export function disposeTree(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      for (const m of [].concat(o.material)) {
        for (const k of ['map', 'emissiveMap']) m[k]?.dispose?.();
        m.dispose();
      }
    }
    if (o.isReflector) o.getRenderTarget?.().dispose();
  });
}

function backdropTexture() {
  const cv = document.createElement('canvas');
  cv.width = 1280; cv.height = 720;
  const x = cv.getContext('2d');
  const g = x.createRadialGradient(640, 40, 40, 640, 300, 900);
  g.addColorStop(0, '#4a2bb8');
  g.addColorStop(0.45, '#2a1675');
  g.addColorStop(1, '#1e0f52');
  x.fillStyle = g;
  x.fillRect(0, 0, 1280, 720);
  const v = x.createLinearGradient(0, 300, 0, 720);
  v.addColorStop(0, 'rgba(30,15,82,0)');
  v.addColorStop(0.25, 'rgba(30,15,82,1)');
  x.fillStyle = v;
  x.fillRect(0, 300, 1280, 420);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- materials & shapes ---------- */

export const gloss = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.05, envMapIntensity: 0.55, ...o });
// Surfaces, so the set isn't all one plastic:
//   lacquer: deep glossy paint with a clear coat (host desk, podium caps)
//   satin: soft sheen paint (podium bodies, towers, cards, wheel slices)
//   metal: brushed metal with fine streaks (truss, frames, stands)
//   chrome: mirror-bright (pegs, dividers, the mic)
//   matte: no shine (rubber, the audience)
//   felt: soft cloth with a fuzzy edge (Lewis's hat)
let brushedTex = null;
function brushed() {
  if (brushedTex) return brushedTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const v = 110 + Math.floor(Math.random() * 120);
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.globalAlpha = 0.35;
    x.fillRect(Math.random() * 256 - 40, Math.random() * 256, 40 + Math.random() * 160, 1);
  }
  brushedTex = new THREE.CanvasTexture(c);
  brushedTex.wrapS = brushedTex.wrapT = THREE.RepeatWrapping;
  brushedTex.repeat.set(3, 3);
  return brushedTex;
}
/** Surface patterns (bump / roughness maps), made once: 'ribs' (grooved panels), 'flake' (glitter). */
const patterns = {};
export function pattern(kind) {
  if (patterns[kind]) return patterns[kind];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  if (kind === 'ribs') {
    const g = x.createLinearGradient(0, 0, 32, 0);
    g.addColorStop(0, '#202020'); g.addColorStop(0.18, '#d0d0d0'); g.addColorStop(0.82, '#d0d0d0'); g.addColorStop(1, '#202020');
    x.fillStyle = g;
    for (let i = 0; i < 8; i++) { x.save(); x.translate(i * 32, 0); x.fillRect(0, 0, 32, 256); x.restore(); }
  } else {
    x.fillStyle = '#707070'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const v = Math.random() < 0.5 ? 20 + Math.random() * 60 : 160 + Math.random() * 90;
      x.fillStyle = `rgb(${v},${v},${v})`;
      x.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (kind === 'ribs') t.repeat.set(1.5, 1);
  else t.repeat.set(4, 4);
  return (patterns[kind] = t);
}
export const lacquer = (color, o = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.7, ...o });
export const satin = (color, o = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45, envMapIntensity: 0.45, ...o });
export const metal = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.9, roughnessMap: brushed(), envMapIntensity: 0.95, ...o });
export const chrome = (color = '#eef0ff', o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.07, metalness: 1, envMapIntensity: 1.3, ...o });
export const matte = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, envMapIntensity: 0.15, ...o });
export const felt = (color, o = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.9, metalness: 0, sheen: 0.5, sheenRoughness: 0.7, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.12), envMapIntensity: 0.15, ...o });
export const glow = (color, intensity = 2.2) =>
  new THREE.MeshStandardMaterial({ color: '#000000', emissive: color, emissiveIntensity: intensity, roughness: 0.4 });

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

export const roundedGeo = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2));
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

// A flat label stuck on the front of something
export function decal(w, h, tex, opts = {}) {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, envMapIntensity: 0.15, ...opts })
  );
}

// Soft additive light cone (only used where a lamp is visibly the source)
export function beam(color, { top = 0.15, bottom = 1.3, height = 9, opacity = 0.16 } = {}) {
  const geo = new THREE.CylinderGeometry(top, bottom, height, 32, 1, true);
  geo.translate(0, -height / 2, 0);
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  return new THREE.Mesh(geo, mat);
}

/* ---------- bulbs: one instanced mesh per chain, with chase patterns ---------- */

/**
 * Evenly spaced clockwise perimeter points around a bw × bh marquee frame, landing cleanly
 * on all 4 corners with uniform edge spacing and a total count divisible by `every` so the
 * chase pattern wraps seamlessly with no corner seam.
 */
export function marqueePerimeter(bw, bh, spacing = 0.38, every = 3) {
  let nx = Math.max(4, Math.round(bw / spacing));
  const ny = Math.max(2, Math.round(bh / spacing));
  // Ensure total bulbs 2*(nx + ny) is divisible by `every` for a seamless clockwise chase
  while ((2 * (nx + ny)) % every !== 0) nx += 1;
  const pts = [];
  for (let i = 0; i <= nx; i++) pts.push([-bw / 2 + (i / nx) * bw, bh / 2]);
  for (let j = 1; j < ny; j++) pts.push([bw / 2, bh / 2 - (j / ny) * bh]);
  for (let i = nx; i >= 0; i--) pts.push([-bw / 2 + (i / nx) * bw, -bh / 2]);
  for (let j = ny - 1; j >= 1; j--) pts.push([-bw / 2, bh / 2 - (j / ny) * bh]);
  return pts;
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

// Floating sparkle dust
export function sparkles(scene, n = 160, spread = 16) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 1] = Math.random() * 9;
    pos[i * 3 + 2] = (Math.random() - 0.7) * spread * 0.6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color: '#cbbcff', size: 0.06, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  scene.add(pts);
  return (t) => { pts.rotation.y = t * 0.02; pts.position.y = Math.sin(t * 0.3) * 0.2; };
}

/* ---------- studio VFX (zero per-frame allocations) ---------- */

/**
 * Expanding additive energy ring on the floor or around a prop (mode switches, player ready,
 * answer slam). fire(pos, color, t, { flat }) triggers a ripple; tick(t) animates it.
 */
export function shockwaveRing(scene, { maxRadius = 2.6, dur = 0.85 } = {}) {
  const mat = new THREE.MeshBasicMaterial({
    color: '#ffd23f', transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(0.76, 1.0, 56), mat);
  mesh.visible = false;
  scene.add(mesh);
  let at = -99;
  return {
    fire(pos, color, t, { flat = true } = {}) {
      mesh.position.copy(pos);
      mesh.rotation.set(flat ? -Math.PI / 2 : 0, 0, 0);
      mat.color.set(color || '#ffd23f');
      at = t;
    },
    tick(t) {
      const k = (t - at) / dur;
      mesh.visible = k >= 0 && k < 1;
      if (!mesh.visible) return;
      const e = easeOutCubic(k);
      mesh.scale.setScalar(0.25 + e * maxRadius);
      mat.opacity = (1 - e) * 0.85;
    },
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); }
  };
}

/**
 * Twinkling additive diamond sparkles that erupt from a world point on big studio beats
 * (player joins/ready, mode switch, spot-on answer). One instanced mesh, zero allocations in tick.
 */
export function sparkleBurst(scene, { count = 56, dur = 1.35, spread = 2.4 } = {}) {
  const geo = new THREE.OctahedronGeometry(0.085, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: '#ffffff', transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const parts = Array.from({ length: count }, () => {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.4 + Math.random() * 0.9) * spread;
    return {
      vx: Math.cos(a) * sp,
      vy: 0.8 + Math.random() * 2.2,
      vz: Math.sin(a) * sp * 0.45,
      spin: (Math.random() - 0.5) * 9,
      ph: Math.random() * 6.28,
      sz: 0.55 + Math.random() * 0.9
    };
  });
  const origin = new THREE.Vector3();
  const c1 = new THREE.Color('#ffd23f'), c2 = new THREE.Color('#ffffff'), tmp = new THREE.Color();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
  const p = new THREE.Vector3(), sc = new THREE.Vector3();
  let at = -99;
  return {
    fire(pos, color, t) {
      origin.copy(pos);
      c1.set(color || '#ffd23f');
      for (let i = 0; i < count; i++) {
        mesh.setColorAt(i, tmp.copy(i % 3 === 0 ? c2 : c1).multiplyScalar(1.8));
      }
      mesh.instanceColor.needsUpdate = true;
      at = t;
    },
    tick(t) {
      const dt = t - at;
      const k = dt / dur;
      mesh.visible = k >= 0 && k < 1;
      if (!mesh.visible) return;
      const fade = 1 - k * k;
      for (let i = 0; i < count; i++) {
        const pt = parts[i];
        const drag = 1 - k * 0.45;
        p.set(
          origin.x + pt.vx * dt * drag,
          origin.y + pt.vy * dt * drag - 1.1 * dt * dt,
          origin.z + pt.vz * dt * drag
        );
        const tw = (0.45 + 0.55 * Math.abs(Math.sin(t * 14 + pt.ph))) * fade * pt.sz;
        sc.set(tw * 0.7, tw * 1.4, tw * 0.7);
        eu.set(pt.ph + t * pt.spin, t * pt.spin * 0.8, 0);
        q.setFromEuler(eu);
        mesh.setMatrixAt(i, m4.compose(p, q, sc));
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); }
  };
}

/* ---------- easing ---------- */
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const easeOutBack = (v) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
export const easeOutCubic = (v) => 1 - Math.pow(1 - v, 3);
export const lerp = (a, b, k) => a + (b - a) * k;
