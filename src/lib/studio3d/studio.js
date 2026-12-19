// The 3D game-show studio on the big screen: the whole TV picture except the text banners.
// One studio (set, Lewis, crowd, contestant podiums, camera); each game brings its own
// "screen" (what stands in the middle of the stage) and rules for the podiums.
//   new Studio(container, game, opts) starts drawing; update(s, avatars) whenever the game
//   changes; setNow(ms) with the game clock; dispose() when leaving.
// Slow screens drop to a lighter look, then (onSlow) back to 2D.
import { THREE, createRenderer, sparkles, clamp01, easeOutCubic } from './kit.js';
import { isChar } from '../character.js';
import { buildSet } from './set.js';
import { podium } from './podium.js';

// Camera shots: the whole stage, and a close-up on the question sign. Each game says which
// one it wants (game.shot(s)); the camera glides between them like a studio camera on a crane.
const SHOTS = {
  wide: { pos: new THREE.Vector3(0, 3.7, 15.4), look: new THREE.Vector3(0, 3.15, 0) },
  close: { pos: new THREE.Vector3(0, 4.45, 9.7), look: new THREE.Vector3(0, 4.6, -0.8) }
};
const MOVE = 1.8; // seconds a camera move takes
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

export class Studio {
  /**
   * game: a game module (./board.js, ./wedge.js, ./showdown.js):
   *   { buildScreen(scene), podiums(s), party(s), shot?(s) ('wide' | 'close'), pies?(s), stars?(s) }.
   * opts.onSlow(): this screen is too slow for 3D, show 2D instead.
   * opts.onAnchor({x, y}): the spot just above Lewis's hat, in container pixels (his speech bubble).
   * opts.voice(): { on, speaking, level } of Lewis right now.
   * opts.force: always 3D (screenshots), no speed check.
   */
  constructor(container, game, { onSlow = () => {}, onAnchor = () => {}, voice = () => ({}), force = false } = {}) {
    this.container = container;
    this.game = game;
    this.opts = { onSlow, onAnchor, voice, force };
    // A TV show keeps moving. With "reduce motion" on, the camera only glides (no swing, no drift).
    this.still = false;
    this.gentle = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.r = createRenderer(container);
    const { scene } = this.r;
    this.studio = buildSet(scene);
    this.dust = sparkles(scene);
    this.screen = game.buildScreen(scene);
    this.pods = new Map();
    this.order = '';
    this.state = null;
    this.t0 = performance.now();
    this.perf = { frames: 0, sum: 0, last: 0, strikes: 0 };
    this.anchor = { x: -1, y: -1 };
    this.v = new THREE.Vector3();
    this.party = { key: null, from: 0, until: 0 };
    this.shot = { name: 'wide', at: -99, dir: 1, from: { pos: SHOTS.wide.pos.clone(), look: SHOTS.wide.look.clone() } };
    this.base = { pos: SHOTS.wide.pos.clone(), look: SHOTS.wide.look.clone() };
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.r.renderer.setAnimationLoop(() => this.frame());
    if (import.meta.env?.DEV) window.__studio = this; // for test scripts (camOverride)
  }

  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    this.r.resize(w, h, this.pixelRatio || Math.min(2, devicePixelRatio || 1));
  }

  setPixelRatio(pr) {
    this.pixelRatio = Math.min(2, pr);
    this.resize();
  }

  /** The game clock (ms), from the page's ticking clock. */
  setNow(now) {
    this.now = now;
    this.nowAt = performance.now();
  }

  /** The game changed: s is the room state (a plain copy), avatars from liveAvatars(). */
  update(s, avatars) {
    this.state = s;
    this.avatars = avatars || {};
    if (!s) return;
    const t = this.time();
    this.layout(s);
    const rules = this.game.podiums(s);
    const pies = this.game.pies?.(s);
    const stars = this.game.stars?.(s);
    for (const uid of s.unitOrder) {
      const unit = s.units[uid];
      const pd = this.pods.get(uid);
      if (!unit || !pd) continue;
      // Teams: up to three members behind one podium; solo: the player's own character
      const av = this.avatars[uid];
      const chars = s.teamMode
        ? (unit.members || []).slice(0, 3).map((m) => (isChar(this.avatars[m]) ? this.avatars[m] : m))
        : [isChar(av) ? av : uid];
      pd.update(unit, chars, av?.mood, { ...rules[uid], now: this.clock() });
      if (pies) pd.setPie(pies[uid], t);
      if (stars) pd.setStars(stars[uid], t);
    }
    // Big moments: the whole studio flashes and the crowd jumps up
    const p = this.game.party(s);
    if (p && p.key !== this.party.key) this.party = { key: p.key, from: t + (p.delay || 0), until: t + (p.delay || 0) + p.len };
    // Camera: start a move from wherever it is now
    const shot = SHOTS[this.game.shot?.(s)] ? this.game.shot(s) : 'wide';
    if (shot !== this.shot.name) {
      this.shot = { name: shot, at: t, dir: shot === 'close' ? 1 : -1, from: { pos: this.base.pos.clone(), look: this.base.look.clone() } };
    }
  }

  layout(s) {
    const order = s.unitOrder.join('|');
    if (order === this.order) return;
    this.order = order;
    for (const [uid, pd] of this.pods) {
      if (!s.unitOrder.includes(uid)) { this.r.scene.remove(pd.group); pd.dispose(); this.pods.delete(uid); }
    }
    const n = s.unitOrder.length;
    const spread = n >= 4 ? 2.35 : 2.6;
    s.unitOrder.forEach((uid, i) => {
      let pd = this.pods.get(uid);
      if (!pd) { pd = podium(); this.pods.set(uid, pd); this.r.scene.add(pd.group); }
      const off = i - (n - 1) / 2;
      pd.group.position.set(off * spread, 0, 3.6 - Math.abs(off) * 0.35);
      pd.group.rotation.y = -off * 0.12;
      pd.setSide(off < 0 ? -1 : 1);
    });
  }

  time() { return (performance.now() - this.t0) / 1000; }
  /** The game clock, moved on smoothly between the page's clock ticks (frozen while paused). */
  clock() {
    if (this.state?.pausedAt || !this.nowAt) return this.now || 0;
    return this.now + Math.min(1000, performance.now() - this.nowAt);
  }

  frame() {
    const t = this.time();
    const s = this.state;
    const now = this.clock();
    const still = this.still;
    if (s) this.screen.update(s, { t, now, avatars: this.avatars });
    this.screen.tick(t, still, now);
    for (const pd of this.pods.values()) pd.tick(t, now, still);
    const voice = this.opts.voice() || {};
    this.studio.setHost(voice.on !== false);
    const mode = t >= this.party.from && t < this.party.until ? 'party' : 'chase';
    this.studio.tick(still ? 0 : t, mode, voice);
    if (!still) this.dust(t);
    this.camera(t);
    this.r.render();
    this.trackAnchor();
    this.checkSpeed();
  }

  camera(t) {
    const cam = this.r.camera;
    if (this.camOverride) { cam.position.copy(this.camOverride.pos); cam.lookAt(this.camOverride.look); return; }
    const still = this.still;
    // Where the shot is right now: gliding from the last spot to the new shot, on a gentle arc
    const sh = this.shot, to = SHOTS[sh.name];
    const gentle = this.gentle;
    const m = still ? 1 : easeInOut(clamp01((t - sh.at) / (gentle ? MOVE * 1.4 : MOVE)));
    const { pos, look } = this.base;
    pos.lerpVectors(sh.from.pos, to.pos, m);
    look.lerpVectors(sh.from.look, to.look, m);
    const arc = gentle ? 0 : 1;
    pos.x += Math.sin(Math.PI * m) * 1.1 * sh.dir * arc;
    pos.y += Math.sin(Math.PI * m) * 0.35 * arc;
    const close = sh.name === 'close' ? m : 1 - m;
    // Keep the whole picture in frame on narrower windows: pull back
    const back = Math.max(1, (16 / 9) / cam.aspect);
    // The opening crane move, and a slow drift (less in the close-up)
    const k = still || gentle ? 0 : 1 - easeOutCubic(clamp01(t / 2.6));
    const amt = still || gentle ? 0 : 0.35 - close * 0.25;
    cam.position.set(
      pos.x + Math.sin(t * 0.23) * amt + k * -6,
      pos.y + Math.sin(t * 0.31) * amt * 0.3 + k * 5 + (back - 1) * 1.2,
      look.z + (pos.z - look.z) * back + k * 6
    );
    cam.lookAt(look.x, look.y + k * 1.5, look.z);
  }

  trackAnchor() {
    const host = this.studio.host;
    if (!host.group.visible) return;
    host.bubbleWorld(this.v).project(this.r.camera);
    const w = this.container.clientWidth, h = this.container.clientHeight;
    const x = (this.v.x * 0.5 + 0.5) * w, y = (-this.v.y * 0.5 + 0.5) * h;
    // Off screen (the close-up): his bubble goes to the corner instead
    const off = x < 30 || x > w - 30 || y < 160 || y > h;
    if (off !== this.anchor.off || (!off && (Math.abs(x - this.anchor.x) > 1 || Math.abs(y - this.anchor.y) > 1))) {
      this.anchor = { x, y, off };
      this.opts.onAnchor({ x, y, off });
    }
  }

  // Watch the frame time: too slow → drop mirror, bloom and shadows; still too slow → 2D.
  checkSpeed() {
    if (this.opts.force) return;
    const p = this.perf, n = performance.now();
    const dt = p.last ? n - p.last : 0;
    p.last = n;
    if (this.time() < 3 || dt <= 0 || dt > 1000 || document.hidden) return; // warm-up, or tab hidden
    p.sum += dt; p.frames++;
    if (p.frames < 90) return;
    const avg = p.sum / p.frames;
    p.sum = 0; p.frames = 0;
    if (this.r.quality === 'high' && avg > 34) {
      this.r.setQuality('low');
      this.studio.setMirror(false);
    } else if (this.r.quality === 'low' && avg > 60) {
      if (++p.strikes >= 2) this.opts.onSlow();
    } else p.strikes = 0;
  }

  dispose() {
    this.ro.disconnect();
    this.r.renderer.setAnimationLoop(null);
    for (const pd of this.pods.values()) pd.dispose();
    this.screen.dispose();
    this.r.dispose();
  }
}
