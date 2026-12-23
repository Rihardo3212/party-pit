// Hum Hunt on the booth stage: a row of bars dances to the tune (the page plays it: TunePlayer.svelte),
// then the record itself turns beside its title.
import { THREE, BODY, C, TOY, paint, rbox, canvasTex } from './kit.js';
import { put, para, block, drawChips, drawOptions } from './screen.js';
import { buzzGame } from './buzz.js';
import { tuneById } from '../../engine/hum.js';
import { TUNE_CATS } from '../../content/tunes.js';

const MINT = '#10b981', BOX = { y: 15, h: 35 }; // u
const COLORS = ['#ff4757', '#ff7a1a', '#ffb400', '#22c55e', '#14b8a6', '#3e8bff', '#7c5cff', '#a855f7', '#ff4f8b'];

function drawTune(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, y = BOX.y * u, h = BOX.h * u;
  drawChips(x, u, pad, v.chips);
  block(x, [pad, y, W - pad * 2, h], v.title ? '#ffffff' : TOY.tile, 4.4 * u);
  if (v.title) {
    const L = pad + h + 6 * u, mw = W - pad - L - 5 * u, cx = L + mw / 2;
    para(x, v.title, cx, y + 13.4 * u, mw, 21 * u, 14 * u, TOY.ink, { maxLines: 2, min: 44, lh: 1.02 });
    put(x, `${v.by} · ${v.cat}`, cx, y + 28.6 * u, mw, 6.2 * u, '#6a56b8', { font: BODY, weight: '900' });
  }
  drawOptions(x, W, u, y + h + 2.4 * u, v.options);
}

function barsProp(w, h) {
  const group = new THREE.Group(), U = h / 100, N = 17, base = h / 2 - (BOX.y + BOX.h - 3.4) * U;
  const bars = Array.from({ length: N }, (_, i) => {
    const m = rbox(0.34, 1, 0.24, 0.08, paint(COLORS[i % COLORS.length]));
    m.position.x = (i - (N - 1) / 2) * 0.48;
    group.add(m);
    return { m, now: 0.2 };
  });
  const floor = rbox(8.4, 0.09, 0.34, 0.04, paint(TOY.gold));
  floor.position.set(0, base, 0.2);
  group.add(floor);
  return {
    group,
    tick({ s, t, now, still }) {
      const r = s.hum, on = !!r && s.phase === 'uplay' && now >= r.startAt && !s.pausedAt, sp = (r?.speed || 1) * 2.1;
      bars.forEach((b, i) => {
        const wave = 0.5 + 0.5 * Math.sin(t * 6.3 * sp / 2.1 + i * 1.7) * Math.sin(t * 3.1 + i * 0.9), beat = 1 - ((t * sp + (i % 3) * 0.09) % 1);
        const to = !on ? 0.12 + (still ? 0 : 0.05 * Math.sin(t * 2 + i * 0.5)) : still ? 0.5 + 0.35 * Math.sin(i * 1.9) : 0.22 + 0.75 * wave * (0.55 + 0.45 * beat) + 0.35 * beat * (i % 4 === 0);
        b.now += (to - b.now) * (still ? 1 : 0.28);
        const tall = Math.max(0.1, b.now) * 1.42;
        b.m.scale.y = tall;
        b.m.position.set(b.m.position.x, base + tall / 2, 0.2);
      });
    }
  };
}

function recordProp(w, h) {
  const group = new THREE.Group(), g = new THREE.Group(), U = h / 100, R = 15.4 * U;
  const flat = (r, z, map) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false })); m.position.z = z; return m; };
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.08, 72), paint('#1c1440'));
  disc.rotation.x = Math.PI / 2; disc.castShadow = true;
  g.add(disc, flat(R * 0.98, 0.045, canvasTex(512, 512, (x, W) => {
    x.fillStyle = '#1c1440'; x.fillRect(0, 0, W, W);
    x.translate(W / 2, W / 2);
    for (let r = 100; r < 250; r += 9) { x.strokeStyle = r % 2 ? '#30235f' : '#2a1f56'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,0.13)';
    for (const a of [0.5, 0.5 + Math.PI]) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 250, a, a + 0.5); x.fill(); }
    x.fillStyle = MINT; x.beginPath(); x.arc(0, 0, 92, 0, 7); x.fill();
    x.font = '96px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('🎵', 0, 6);
  })));
  group.add(g);
  group.position.set((3.6 + BOX.h / 2 + 1.4) * U - w / 2, h / 2 - (BOX.y + BOX.h / 2) * U, 0.1);
  return { group, tick({ t, still }) { g.rotation.z = still ? 0 : -t * 2.2; } };
}

export const { screen, podiums, spotlight, party } = buzzGame({
  key: 'hum', p: 'u', pages: { tune: drawTune },
  props: (w, h) => ({ bars: barsProp(w, h), record: recordProp(w, h) }),
  view(s, ctx, r, { reveal, options }) {
    const v = { draw: 'tune', key: `u${r.round}`, prop: 'bars', options, chips: [['🎶 Hum Hunt', MINT], [`Tune ${r.round} of ${r.rounds}`, C.sun], ...(r.speed > 1.05 ? [[`⏩ ×${r.speed}`, C.red]] : [])] };
    const tune = reveal && tuneById(r.id);
    return tune ? { ...v, prop: 'record', title: tune.title, by: tune.by, cat: TUNE_CATS[tune.cat] } : { ...v, chips: [...v.chips, ['Name that tune!', '#ffffff']] };
  }
});
