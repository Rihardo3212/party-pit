// Shared single-context offscreen 3D Mii snapshot renderer + LRU cache.
// Keeps the entire app under 1 hidden WebGL context while rendering crisp 3D Miis everywhere
// (ScoreBar, voting grids, AudiencePhone, Pin Drop map pins, team group shots, etc.).

import { cleanChar, POSES } from './character.js';

const MAX_CACHE = 140;
const cache = new Map(); // key -> dataURL
const pending = new Map(); // key -> Promise<string | null>
let enginePromise = null;
let disabled = false;

// Lazy-init one shared offscreen WebGL renderer so the Home page never loads Three.js.
async function getEngine() {
  if (disabled || typeof document === 'undefined') return null;
  if (!enginePromise) {
    enginePromise = (async () => {
      try {
        const THREE = await import('three');
        const { buildMii, setupMiiLights } = await import('./mii3d.js');
        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(1);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        const scene = new THREE.Scene();
        setupMiiLights(THREE, scene);
        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
        return { THREE, buildMii, renderer, scene, camera };
      } catch {
        disabled = true;
        return null;
      }
    })();
  }
  return enginePromise;
}

export function snapKey(rawChar, { mood = 'idle', pose = null, full = false } = {}) {
  const c = cleanChar(rawChar);
  if (!c) return '';
  const P = full ? (pose === 'own' ? POSES[c.ps] : pose || 'idle') : 'idle';
  return `${JSON.stringify(c)}|${mood}|${P}|${full ? 1 : 0}`;
}

export function getCachedMiiSnap(rawChar, opts) {
  const k = snapKey(rawChar, opts);
  return k ? cache.get(k) || null : null;
}

/** Render (or return cached) transparent PNG data URL of this 3D Mii. */
export function renderMiiSnap(rawChar, opts = {}) {
  const c = cleanChar(rawChar);
  if (!c) return Promise.resolve(null);
  const { mood = 'idle', pose = null, full = false } = opts;
  const k = snapKey(c, { mood, pose, full });
  if (cache.has(k)) {
    const val = cache.get(k);
    // Refresh LRU order
    cache.delete(k);
    cache.set(k, val);
    return Promise.resolve(val);
  }
  if (pending.has(k)) return pending.get(k);

  const p = (async () => {
    const eng = await getEngine();
    if (!eng) return null;
    const { THREE, buildMii, renderer, scene, camera } = eng;
    const w = full ? 260 : 240;
    const h = full ? 400 : 240;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (full) {
      camera.fov = 33;
      camera.position.set(0.18, 1.32, 4.35);
      camera.lookAt(0, 1.16, 0);
    } else {
      camera.fov = 30;
      const tall = [3, 4, 7, 9].includes(c.ht) || [2, 5, 6, 7].includes(c.ex) || [3, 9].includes(c.hr);
      camera.position.set(0.14, tall ? 1.78 : 1.66, tall ? 2.55 : 2.15);
      camera.lookAt(0, tall ? 1.66 : 1.58, 0);
    }
    camera.updateProjectionMatrix();

    const P = full ? (pose === 'own' ? POSES[c.ps] : pose || 'idle') : 'idle';
    const rig = buildMii(THREE, c, { mood, pose: P });
    rig.root.rotation.y = -0.06; // subtle 3/4 Mii studio angle so 3D depth pops!
    scene.add(rig.root);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    scene.remove(rig.root);
    rig.dispose();

    cache.set(k, url);
    if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
    return url;
  })().finally(() => pending.delete(k));

  pending.set(k, p);
  return p;
}
