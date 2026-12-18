// Brain Board in the 3D game-show studio: the whole TV picture except the text banners.
// new BoardStudio(container, opts) starts drawing; update(s, avatars, now) whenever the game
// changes; dispose() when leaving. Slow screens drop to a lighter look, then (onSlow) to 2D.
import { THREE, createRenderer, sparkles, clamp01, easeOutCubic } from './kit.js';
import { isChar } from '../character.js';
import { buildSet } from './set.js';
import { podium } from './podium.js';
import { buildBoardScreen } from './board.js';
import { T } from '../../engine/board.js';

const CAM = { pos: new THREE.Vector3(0, 3.7, 15.4), look: new THREE.Vector3(0, 3.15, 0) };

export class BoardStudio {
  /**
   * opts.onSlow(): this screen is too slow for 3D, show 2D instead.
   * opts.onAnchor({x, y}): the spot just above Lewis's hat, in container pixels (for his speech bubble).
   * opts.voice(): { on, speaking, level } of Lewis right now.
   * opts.force: always 3D (screenshots), no speed check.
   */
  constructor(container, { onSlow = () => {}, onAnchor = () => {}, voice = () => ({}), force = false } = {}) {
    this.container = container;
    this.opts = { onSlow, onAnchor, voice, force };
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.r = createRenderer(container);
    const { scene } = this.r;
    this.studio = buildSet(scene);
    this.dust = sparkles(scene);
    this.screen = buildBoardScreen(scene);
    this.pods = new Map();
    this.order = '';
    this.state = null;
    this.t0 = performance.now();
    this.perf = { frames: 0, sum: 0, last: 0, strikes: 0 };
    this.anchor = { x: -1, y: -1 };
    this.v = new THREE.Vector3();
    this.party = { until: 0 };
    this.lastReveal = -2;
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.r.renderer.setAnimationLoop(() => this.frame());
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
    const fin = s.final, cur = s.current, ph = s.phase;
    const lit = ph === 'board' ? s.turn
      : ph === 'answer' ? cur?.buzzUnit
      : ph === 'reveal' && cur?.result === 'correct' ? (cur.winner && s.units[cur.winner] ? cur.winner : cur.buzzUnit)
      : ph === 'finalReveal' && fin && fin.revealIdx >= 0 ? fin.order?.[fin.revealIdx]
      : null;
    const scores = s.unitOrder.map((u) => s.units[u]?.score || 0);
    const top = Math.max(...scores);
    const leaders = s.unitOrder.filter((u) => top > 0 && (s.units[u]?.score || 0) === top);

    for (const uid of s.unitOrder) {
      const unit = s.units[uid];
      const pd = this.pods.get(uid);
      if (!unit || !pd) continue;
      let status = '', color = '#ffffff';
      if (ph === 'board' && uid === s.turn) { status = 'picking…'; color = '#ffd23f'; }
      else if ((ph === 'question' || ph === 'answer') && cur?.wrongs?.some((w) => w.uid === uid)) { status = 'locked out'; color = '#ff8a9a'; }
      else if (ph === 'answer' && uid === cur?.buzzUnit) { status = 'answering…'; color = '#ffd23f'; }
      else if (ph === 'reveal' && uid === lit) { status = '✓ got it!'; color = '#5ef08f'; }
      else if (ph === 'finalBet' && fin) { const b = fin.bets?.[uid] !== undefined; status = b ? '🔒 bet locked' : '🤔 thinking…'; color = b ? '#5ef08f' : '#ffffff'; }
      else if (ph === 'finalQ' && fin) { const a = !!fin.answers?.[uid]; status = a ? '🔒 locked in' : '✍️ answering…'; color = a ? '#5ef08f' : '#ffffff'; }
      else if (ph === 'finalReveal' && fin) {
        const i = (fin.order || []).indexOf(uid);
        if (i >= 0 && i <= fin.revealIdx) {
          const a = fin.answers?.[uid];
          const ok = !!fin.judged?.[uid];
          status = `${ok ? '✓' : '✗'} ${a ? fin.options[a.i] : 'no answer'}`;
          color = ok ? '#5ef08f' : '#ff8a9a';
        } else status = '???';
      }
      // Teams: up to three members behind one podium; solo: the player's own character
      const av = this.avatars[uid];
      const chars = s.teamMode
        ? (unit.members || []).slice(0, 3).map((m) => (isChar(this.avatars[m]) ? this.avatars[m] : m))
        : [isChar(av) ? av : uid];
      pd.update(unit, chars, av?.mood, {
        lit: uid === lit, status, statusColor: color, crown: leaders.length === 1 && leaders[0] === uid, now: this.clock()
      });
    }

    // Big moments: the whole studio flashes and the crowd jumps up
    if (ph === 'reveal' && cur?.result === 'correct' && this.party.key !== `${cur.c}-${cur.r}`) {
      this.party = { key: `${cur.c}-${cur.r}`, from: t + 0.35, until: t + 4 };
    }
    if (ph === 'finalReveal' && fin && fin.revealIdx !== this.lastReveal) {
      this.lastReveal = fin.revealIdx;
      const uid = fin.order?.[fin.revealIdx];
      if (uid && fin.judged?.[uid]) this.party = { key: `final-${uid}`, from: t, until: t + 2.6 };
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
    });
  }

  time() { return (performance.now() - this.t0) / 1000; }
  /** The game clock, moved on smoothly between updates. */
  clock() {
    if (this.state?.pausedAt || !this.nowAt) return this.now || 0;
    return this.now + Math.min(1000, performance.now() - this.nowAt);
  }

  frame() {
    const t = this.time();
    const s = this.state;
    const now = this.clock();
    const still = this.still;
    if (s) this.screen.update(s, { t, now, T });
    this.screen.tick(t, still);
    for (const pd of this.pods.values()) pd.tick(t, now, still);
    const voice = this.opts.voice() || {};
    this.studio.setHost(voice.on !== false);
    const mode = t >= (this.party.from ?? 0) && t < this.party.until ? 'party' : 'chase';
    this.studio.tick(still ? 0 : t, mode, voice);
    if (!still) this.dust(t);
    this.camera(t);
    this.r.render();
    this.trackAnchor();
    this.checkSpeed();
  }

  camera(t) {
    const cam = this.r.camera;
    // Keep the whole stage in frame on narrower windows: pull back
    const back = Math.max(1, (16 / 9) / cam.aspect);
    const k = this.still ? 0 : 1 - easeOutCubic(clamp01(t / 2.6));
    const amt = this.still ? 0 : 0.35;
    const p = CAM.pos, l = CAM.look;
    cam.position.set(
      p.x + Math.sin(t * 0.23) * amt + k * -6,
      p.y + Math.sin(t * 0.31) * amt * 0.3 + k * 5 + (back - 1) * 1.2,
      l.z + (p.z - l.z) * back + k * 6
    );
    cam.lookAt(l.x, l.y + k * 1.5, l.z);
  }

  trackAnchor() {
    const host = this.studio.host;
    if (!host.group.visible) return;
    host.bubbleWorld(this.v).project(this.r.camera);
    const w = this.container.clientWidth, h = this.container.clientHeight;
    const x = (this.v.x * 0.5 + 0.5) * w, y = (-this.v.y * 0.5 + 0.5) * h;
    if (Math.abs(x - this.anchor.x) > 1 || Math.abs(y - this.anchor.y) > 1) {
      this.anchor = { x, y };
      this.opts.onAnchor({ x, y });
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
