// Emotes outside the 3D stage: a see-through layer over the page where a player's character springs
// up (from behind their score card, or from the bottom edge), acts out the emote and drops away again.
// The layer is thrown away after a quiet while, so it costs nothing between emotes.
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { isChar } from '../character.js';
import { THREE, FONT, TOY, canvasTex, rr, fitText, disposeTree, clamp01, easeOutBack } from './kit.js';
import { charsOf, toyMii } from './characters.js';

const UNIT = 118;       // pixels per model unit on a 1080-pixel-high screen (a head is about 1 unit)
const TALL = 4.4;       // the layer's height in units: room for a head to take off
const SUNK = 0.72;      // how much of the body stays below the edge
const QUIET = 20000;

export class EmotePops {
  /** o: { onStart(e): an emote begins, onSlow(): this screen can't keep up } */
  constructor(o = {}) {
    this.o = o;
    this.people = new Map(); // id → { mii, key, holder, x, y, t0, leave }
    this.t0 = performance.now();
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.perf = { sum: 0, n: 0, last: 0 };
  }

  open() {
    if (this.renderer) return;
    const r = this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.04;
    Object.assign(r.domElement.style, { position: 'fixed', left: 0, top: 0, pointerEvents: 'none', zIndex: 60 });
    r.domElement.setAttribute('aria-hidden', 'true');
    document.body.appendChild(r.domElement);
    const scene = this.scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(r), room = new RoomEnvironment();
    this.env = pmrem.fromScene(room, 0.04).texture;
    pmrem.dispose(); room.dispose?.();
    scene.environment = this.env;
    const key = new THREE.DirectionalLight('#fff1da', 2.1), rim = new THREE.DirectionalLight('#ff7cc4', 1.5);
    key.position.set(-4, 11, 13); rim.position.set(6, 7, -7);
    scene.add(new THREE.HemisphereLight('#f3edff', '#5a35d0', 1.25), key, rim);
    this.camera = new THREE.PerspectiveCamera(14, 2, 1, 80);
  }

  /** The layer covers the screen's width and ends at the edge people pop up from. */
  fit(edge) {
    const w = innerWidth, px = this.px = UNIT * innerHeight / 1080, h = Math.min(edge, Math.round(TALL * px));
    const sig = `${w}|${h}|${edge}`;
    if (sig === this.sig) return;
    this.sig = sig;
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.top = `${edge - h}px`;
    this.w = w; this.units = h / px;
    const cam = this.camera;
    cam.aspect = w / h;
    // One unit is px pixels at z = 0, and y = 0 is the bottom edge
    cam.position.set(0, this.units / 2, this.units / 2 / Math.tan(cam.fov * Math.PI / 360));
    cam.updateProjectionMatrix();
  }

  /** who: { id, char, name (a tag is shown if given), color, x (px, or null), y (px: the edge), spot (0–1, or null: anywhere in
   *  zones, [[from, to], …]) } */
  play(e, who) {
    clearTimeout(this.quiet);
    this.open();
    const t = this.time(), char = isChar(who.char) ? { ...who.char, mood: undefined } : who.id, key = JSON.stringify([char, who.name, who.color]);
    let p = this.people.get(who.id);
    if (p && p.key !== key) { this.drop(who.id); p = null; }
    if (![...this.people.values()].some((q) => q.up)) this.fit(Math.round(who.y)); // the edge moves only while nobody is up
    const x = who.x ?? this.free(who.spot, who.zones || [[0.1, 0.9]]);
    if (!p) {
      const mii = toyMii(charsOf([char])[0], { side: x < innerWidth / 2 ? 1 : -1, rise: 1.7, onStart: this.o.onStart });
      const holder = new THREE.Group();
      holder.add(mii.holder);
      if (who.name) holder.add(nameTag(who.name, who.color));
      this.scene.add(holder);
      p = { mii, key, holder, x: 0, up: false, t0: 0, leave: 0 };
      this.people.set(who.id, p);
    }
    if (!p.up) Object.assign(p, { up: true, t0: t, leave: 0, x });
    p.leave = 0;
    p.mii.emotes.play(e, t);
    if (!this.running) { this.running = true; this.perf.last = 0; this.renderer.setAnimationLoop(() => this.frame()); }
  }

  /** A place along the bottom, clear of whoever is up already. */
  free(spot, zones) {
    const taken = [...this.people.values()].filter((p) => p.up).map((p) => p.x), gap = 1.9 * this.px;
    const any = () => { const [a, b] = zones[Math.floor(Math.random() * zones.length)]; return innerWidth * (a + Math.random() * (b - a)); };
    let x = spot == null ? any() : innerWidth * spot;
    for (let i = 0; i < 20 && taken.some((v) => Math.abs(v - x) < gap); i++) x = any();
    return x;
  }

  time() { return (performance.now() - this.t0) / 1000; }

  frame(t = this.time()) {
    let up = 0;
    for (const p of this.people.values()) {
      p.holder.visible = p.up;
      if (!p.up) continue;
      up++;
      p.mii.tick(t, 'idle', 'idle', 0, this.still);
      if (!p.mii.emotes.busy && !p.leave) p.leave = t;
      const into = this.still ? 1 : easeOutBack(clamp01((t - p.t0) / 0.32)), out = p.leave ? clamp01((t - p.leave) / 0.24) : 0;
      if (out >= 1) { p.up = false; p.holder.visible = false; continue; }
      const shake = p.mii.emotes.shake;
      p.holder.position.set((p.x - this.w / 2) / this.px + Math.sin(t * 67) * 0.03 * shake, -SUNK - 2 * (1 - into) - 2 * out * out, 0);
    }
    this.renderer.render(this.scene, this.camera);
    if (!up) {
      this.renderer.setAnimationLoop(null);
      this.running = false;
      if (this.slow) this.o.onSlow?.();
      else this.quiet = setTimeout(() => this.close(), QUIET);
    } else this.checkSpeed();
  }

  /** A screen that can only manage a slide show gets floating emoji next time. */
  checkSpeed() {
    const p = this.perf, n = performance.now(), dt = p.last ? n - p.last : 0;
    p.last = n;
    if (dt <= 0 || dt > 1500 || document.hidden || this.o.force) return;
    p.sum += dt;
    if (++p.n < 45) return;
    const avg = p.sum / p.n;
    p.sum = p.n = 0;
    if (avg > 110) this.slow = true;
  }

  drop(id) {
    const p = this.people.get(id);
    if (!p) return;
    this.people.delete(id);
    this.scene.remove(p.holder);
    p.mii.dispose();
    disposeTree(p.holder);
  }

  close() {
    clearTimeout(this.quiet);
    if (!this.renderer) return;
    this.renderer.setAnimationLoop(null);
    this.running = false;
    for (const id of [...this.people.keys()]) this.drop(id);
    disposeTree(this.scene);
    this.env.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
    this.renderer = this.sig = null;
  }
  dispose() { this.close(); }
}

/** Who that is, on a plate in front of them (people without a score card on screen). */
function nameTag(name, color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), new THREE.MeshBasicMaterial({
    transparent: true, toneMapped: false, depthTest: false,
    map: canvasTex(500, 120, (x, W, H) => {
      x.fillStyle = color || TOY.set; rr(x, 0, 0, W, H, 60); x.fill();
      x.fillStyle = TOY.cream; rr(x, 9, 9, W - 18, H - 18, 51); x.fill();
      x.fillStyle = TOY.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; fitText(x, name, W - 70, 66, FONT); x.fillText(name, W / 2, H / 2 + 4);
    })
  }));
  m.position.set(0, SUNK + 0.24, 0.8);
  m.renderOrder = 20;
  return m;
}
