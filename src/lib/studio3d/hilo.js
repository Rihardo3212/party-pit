// Higher or Lower on the booth stage: two big cards head to head. Their numbers count up, and the
// higher one steps forward in green while the other sinks back.
import { FONT, BODY, C, TOY, clamp01, easeOutCubic } from './kit.js';
import { bigScreen, put, block, para, drawChips } from './screen.js';
import { cardsProp } from './cards.js';
import { person, prepare, playersOf, progress, booths, drawFaces, WIN, LOSE } from './people.js';
import { STRIPS, HILO_AT } from './strips.js';

const GREEN = '#10b981';
const open = (s, age) => s.phase === 'hlreveal' && age >= HILO_AT;
const X = [46.5, 130.4]; // the cards' middles (u)

/* ---------------------------------------------------------------- the big screen */

function drawDuel(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u;
  drawChips(x, u, pad, v.chips);
  put(x, v.q, W / 2, 21.6 * u, W * 0.94, 13 * u, '#fff');
  if (!v.sides) return;
  v.sides.forEach((list, i) => (list.length ? drawFaces(x, list, (X[i] - 40) * u, 75.6 * u, 80 * u, 10.6 * u, 5 * u) : put(x, 'nobody', X[i] * u, 81 * u, 60 * u, 5.4 * u, '#a99be8', { font: BODY, weight: '900' })));
}

function view(s, ctx) {
  const h = s.hilo;
  if (!h || h.items.length < 2) return { draw: 'blank', key: 'none' };
  if (s.phase === 'hlq') prepare(s, ctx);
  const sides = s.phase === 'hlreveal' ? [0, 1].map((i) => playersOf(s).filter((p) => h.picks[p] === i).map((p) => person(s, ctx, p))) : null;
  return { draw: 'duel', key: `h${h.round}`, prop: 'cards', q: h.q, sides, chips: [['⚖️ Higher or Lower', GREEN], [`${h.round} of ${h.rounds}`, C.sun]] };
}

function drawThing(x, W, H, v, u) {
  if (v.vs) { put(x, 'VS', W / 2, H / 2, W * 0.8, 9 * u, '#fff'); return; }
  x.font = `${(v.value ? 13.5 : 17) * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TOY.ink;
  x.fillText(v.icon, W / 2, (v.value ? 8.8 : 12.4) * u);
  const ink = v.win ? '#ffffff' : TOY.ink;
  para(x, v.name, W / 2, (v.value ? 21.4 : 31) * u, W * 0.92, (v.value ? 11 : 16) * u, (v.value ? 7.4 : 10) * u, ink, { maxLines: 2, min: 40, lh: 1.02 });
  if (!v.value) return;
  block(x, [3 * u, H - 15.4 * u, W - 6 * u, 12.6 * u], v.win ? '#ffffff' : '#e7dcc4', 3 * u);
  put(x, v.value, W / 2, H - 9.1 * u, W * 0.84, 10.6 * u, v.win ? '#15803d' : TOY.ink);
}

function list(s, { age }) {
  const h = s.hilo, shown = s.phase === 'hlreveal' && h.values, end = open(s, age);
  // Years don't count up from zero: they come up at once
  const k = easeOutCubic(clamp01((age - 0.15) / (HILO_AT - 0.2)));
  const say = (n) => (h.unit === '' ? (end ? String(n) : '…') : `${Number(end ? n : Math.round(n * k)).toLocaleString('en-US')} ${h.unit}`);
  return [
    ...h.items.map((it, i) => {
      const win = end && h.answer === i, lose = end && !win;
      return { id: `${h.round}-${i}`, at: [X[i], shown ? 51.6 : 55, win ? 82 : lose ? 72 : 78, 43], wait: i * 0.12, z: win ? 0.35 : 0, glow: lose ? 0.55 : 1, tilt: lose ? (i ? -0.05 : 0.05) : 0, bob: !shown, fill: win ? '#16a34a' : TOY.cream, v: { icon: it.e, name: it.name, value: shown ? say(h.values[i]) : '', win } };
    }),
    { id: `${h.round}-vs`, at: [88.46, 55, 14, 14], wait: 0.3, z: 0.5, fill: C.red, hide: !!shown, v: { vs: true } }
  ];
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.hilo, pages: { duel: drawDuel }, props: { cards: cardsProp({ list, draw: drawThing })(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

/** A quick pick-one-of-two (Two Buckets too): in or not, then who had it right and their run. */
export function quickBooths(s, r, { asking, isIn, end }) {
  return booths(s, (uid, mine) => {
    if (asking) return { status: progress(s, uid, isIn, 'hmm…', '🔒 locked in!') };
    if (!end) return {};
    const lit = r.unitPts[uid]?.pts > 0, n = mine.filter((p) => r.results[p]?.right).length, run = s.streak?.[uid] || 0, any = mine.some((p) => r.results[p]);
    return { lit, status: !any ? 'too slow!' : `${n ? '✅' : '❌'} ${mine.length > 1 ? `${n} of ${mine.length} right` : n ? 'right!' : 'nope'}${run > 1 ? ` 🔥${run}` : ''}`, act: lit ? WIN : LOSE };
  }, !asking && !end);
}

export const podiums = (s, { age }) => (s.hilo ? quickBooths(s, s.hilo, { asking: s.phase === 'hlq', isIn: (p) => s.hilo.picks[p] !== undefined, end: open(s, age) }) : {});
export const step = (s, { age }) => open(s, age);
export const party = (s, { age }) => (open(s, age) && Object.values(s.hilo.unitPts).some((r) => r.pts > 0) ? { key: `hilo-${s.hilo.round}`, delay: 0, len: 2.2 } : null);
