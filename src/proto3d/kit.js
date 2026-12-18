// Shared bits for the 3D stage prototype: renderer + bloom, the TV studio set, text on 3D
// surfaces (canvas textures), player podiums with a 3D Mii behind each one.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildMii, animateMii, setupMiiLights, buildCrown3D } from '../lib/mii3d.js';

export { THREE };

export const FONT = `'Lilita One', 'Noto Color Emoji', 'Apple Color Emoji', sans-serif`;
export const BODY = `'Nunito', 'Noto Color Emoji', 'Apple Color Emoji', sans-serif`;

export const C = {
  bg: '#150a3c', surface: '#3b28b0', well: '#140838', edge: '#190b4f', paperInk: '#2a176e',
  A: '#ff4757', B: '#3e8bff', Cc: '#ffb400', D: '#22c55e', sun: '#ffd23f'
};

/* ---------- renderer, camera, bloom ---------- */

export function createStage(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = backdropTexture();
  scene.fog = new THREE.Fog('#1e0f52', 15, 30);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100);

  setupMiiLights(THREE, scene);
  // Those lights are tuned for a lone Mii on a plain backdrop; on a full stage with reflections
  // they blow out, so take them down a notch.
  scene.traverse((o) => { if (o.isLight) o.intensity *= 0.62; });
  // Coloured studio washes from the sides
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

  const tickers = [];
  const clock = new THREE.Clock();

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    for (const f of tickers) f(t);
    composer.render();
  });

  return { renderer, scene, camera, onTick: (f) => tickers.push(f) };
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
  x.fillStyle = 'rgba(255,255,255,0.06)';
  for (let yy = 12; yy < 720; yy += 34) for (let xx = 12; xx < 1280; xx += 34) {
    x.beginPath(); x.arc(xx, yy, 2, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- materials & shapes ---------- */

export const gloss = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.05, envMapIntensity: 0.55, ...o });
export const glow = (color, intensity = 2.2) =>
  new THREE.MeshStandardMaterial({ color: '#000000', emissive: color, emissiveIntensity: intensity, roughness: 0.4 });

export function rbox(w, h, d, r, mat) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/* ---------- text on 3D surfaces ---------- */

export function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  draw(x, w, h);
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
}

// A flat label stuck on the front of something (slightly in front to avoid z-fighting)
export function decal(w, h, tex, opts = {}) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, envMapIntensity: 0.15, ...opts })
  );
  return m;
}

/* ---------- the studio floor ---------- */

export function buildStudio(scene, { radius = 9, ring = '#8b7cf0' } = {}) {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius + 0.25, 0.4, 96),
    new THREE.MeshStandardMaterial({ color: '#2a1675', roughness: 0.22, metalness: 0.25 })
  );
  deck.position.y = -0.2;
  deck.receiveShadow = true;
  g.add(deck);

  // Dot-grid inlay, echoing the 2D background
  const inlay = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.6, 96),
    new THREE.MeshStandardMaterial({
      map: canvasTex(1024, 1024, (x, w, h) => {
        const gg = x.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w / 2);
        gg.addColorStop(0, '#3a2399'); gg.addColorStop(1, '#22125f');
        x.fillStyle = gg; x.fillRect(0, 0, w, h);
        x.fillStyle = 'rgba(255,255,255,0.10)';
        for (let yy = 16; yy < h; yy += 40) for (let xx = 16; xx < w; xx += 40) { x.beginPath(); x.arc(xx, yy, 3, 0, 7); x.fill(); }
      }),
      roughness: 0.25, metalness: 0.2
    })
  );
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.y = 0.005;
  inlay.receiveShadow = true;
  g.add(inlay);

  const led = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.3, 0.06, 8, 160), glow(ring, 2.6));
  led.rotation.x = Math.PI / 2;
  led.position.y = 0.02;
  g.add(led);

  // Far floor so the deck doesn't float in space
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshStandardMaterial({ color: '#1e0f52', roughness: 0.95 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.4;
  floor.receiveShadow = true;
  g.add(floor);

  scene.add(g);
  return g;
}

// Soft additive light cone, for spotlights hitting the stage
export function beam(color, { top = 0.15, bottom = 1.3, height = 9, opacity = 0.16 } = {}) {
  const geo = new THREE.CylinderGeometry(top, bottom, height, 32, 1, true);
  geo.translate(0, -height / 2, 0);
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  const m = new THREE.Mesh(geo, mat);
  return m;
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

/* ---------- player podium with a Mii behind it ---------- */

export function podium(player, { width = 1.5 } = {}) {
  const g = new THREE.Group();
  const col = new THREE.Color(player.color);
  const dark = col.clone().multiplyScalar(0.45);

  const body = rbox(width, 1.05, 0.95, 0.14, gloss('#3b28b0'));
  body.position.y = 0.525;
  g.add(body);

  const cap = rbox(width + 0.12, 0.16, 1.07, 0.07, gloss(player.color));
  cap.position.y = 1.1;
  g.add(cap);

  const strip = rbox(width - 0.1, 0.06, 0.04, 0.02, glow(player.color, 0.6));
  strip.position.set(0, 0.97, 0.49);
  g.add(strip);

  const foot = rbox(width + 0.16, 0.1, 1.1, 0.05, gloss(dark));
  foot.position.y = 0.05;
  g.add(foot);

  const panel = canvasTex(512, 300, () => {});
  const drawPanel = (score) => panel.redraw((x, w, h) => {
    x.fillStyle = '#140838'; rr(x, 14, 14, w - 28, h - 28, 34); x.fill();
    x.lineWidth = 8; x.strokeStyle = player.color; rr(x, 14, 14, w - 28, h - 28, 34); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#ffffff'; fitText(x, player.name, w - 80, 74);
    x.fillText(player.name, w / 2, 100);
    x.fillStyle = C.sun; x.font = `120px ${FONT}`;
    x.fillText(String(score), w / 2, 205);
  });
  drawPanel(player.score ?? 0);
  const face = decal(width - 0.2, (width - 0.2) * 300 / 512, panel);
  face.position.set(0, 0.52, 0.48);
  g.add(face);

  // Buzzer button on top
  const btnBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.06, 32), gloss('#222'));
  btnBase.position.set(0, 1.21, 0.22);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), gloss(player.color, { emissive: player.color, emissiveIntensity: 0.15 }));
  btn.scale.y = 0.6;
  btn.position.set(0, 1.23, 0.22);
  g.add(btnBase, btn);

  // The Mii stands behind the podium, chest-high like a TV quiz show
  const rig = buildMii(THREE, player.char, { mood: 'idle', pose: 'idle' });
  rig.root.scale.setScalar(0.92);
  rig.root.position.set(0, 0.3, -0.62);
  rig.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.add(rig.root);

  const lightBeam = beam(player.color, { top: 0.5, bottom: 1.15, height: 4.2, opacity: 0 });
  lightBeam.position.set(0, 4.2, -0.3);
  g.add(lightBeam);

  const state = { lit: false, mood: 'idle', pose: 'idle', phase: Math.random() * 10, crown: null };

  return {
    group: g, rig,
    setScore: drawPanel,
    setLit(on) { state.lit = on; },
    setMood(mood, pose = 'idle') { state.mood = mood; state.pose = pose; },
    addCrown() {
      const crown = buildCrown3D(THREE);
      crown.scale.setScalar(0.55);
      rig.refs.head.add(crown);
      crown.position.y = 0.62;
      state.crown = crown;
    },
    tick(t) {
      animateMii(rig, t, { mood: state.mood, pose: state.pose, phase: state.phase });
      rig.root.position.set(0, rig.root.position.y + 0.3, -0.62);
      const k = state.lit ? 0.75 + Math.sin(t * 8) * 0.25 : 0;
      strip.material.emissiveIntensity = state.lit ? 3 + Math.sin(t * 8) : 0.6;
      btn.material.emissiveIntensity = state.lit ? 1.6 : 0.15;
      lightBeam.material.opacity += ((state.lit ? 0.22 : 0) - lightBeam.material.opacity) * 0.1;
      if (state.crown) state.crown.rotation.y = t * 1.2;
      g.position.y = state.lit ? Math.abs(Math.sin(t * 4)) * 0.04 * k : 0;
    }
  };
}

/* ---------- easing ---------- */
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const easeOutBack = (v) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
export const easeOutCubic = (v) => 1 - Math.pow(1 - v, 3);
