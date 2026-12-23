// Timeline on the booth stage: the events are cards in a jumble. At the reveal they drop down and
// take their place on the line one by one, each turning over to its year.
import { BODY, C, TOY } from './kit.js';
import { bigScreen, put, block, para, drawChips } from './screen.js';
import { cardsProp } from './cards.js';
import { person, prepare, playersOf, progress, booths, drawFace, WIN, LOSE } from './people.js';
import { STRIPS, LINE_AT } from './strips.js';

const GOLD = '#eab308', TOP = 15, CH = 42; // the cards' row (u)
const allDown = (s, age) => s.phase === 'treveal' && age >= LINE_AT(s.line.cards.length);
const isRight = (l, id, i) => id === l.answer[i] || l.years[id] === l.years[l.answer[i]];

/* ---------------------------------------------------------------- the big screen */

/** Under the cards: which way it goes, then how well everybody (a team: its best) did. */
function drawLine(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, y = (TOP + CH + 5) * u;
  drawChips(x, u, pad, v.chips);
  block(x, [pad, y - 1.2 * u, W - pad * 2, 2.4 * u], TOY.gold, 1.2 * u);
  x.fillStyle = TOY.gold; x.beginPath(); x.moveTo(W - pad + 2 * u, y); x.lineTo(W - pad - 4.4 * u, y - 3.6 * u); x.lineTo(W - pad - 4.4 * u, y + 3.6 * u); x.fill();
  if (!v.rows) {
    if (!v.busy) return;
    put(x, '👴 OLDEST', pad, y + 9.4 * u, W * 0.4, 9 * u, '#fff', { align: 'left' });
    put(x, 'NEWEST 👶', W - pad, y + 9.4 * u, W * 0.4, 9 * u, '#fff', { align: 'right' });
    put(x, 'Which came first?', W / 2, y + 9.4 * u, W * 0.4, 7 * u, C.sun, { font: BODY, weight: '900' });
    return;
  }
  const n = v.rows.length, g = 2.4 * u, w = Math.min(84 * u, (W - pad * 2 - g * (n - 1)) / Math.max(1, n)), h = 18 * u, y0 = y + 5 * u;
  if (!n) put(x, 'Nobody sorted the cards in time!', W / 2, y0 + h / 2, W * 0.9, 9 * u, '#fff');
  v.rows.forEach((p, i) => {
    const X = (W - n * w - (n - 1) * g) / 2 + i * (w + g), r = 6.4 * u, L = X + 2 * r + 3 * u, d = Math.min(6 * u, (X + w - L - u) / p.marks.length);
    block(x, [X, y0, w, h], p.top ? C.sun : TOY.tile, 3.6 * u);
    drawFace(x, p, X + r + 1.4 * u, y0 + h / 2, r);
    p.marks.forEach((ok, k) => put(x, ok ? '✓' : '✗', L + d * (k + 0.5), y0 + h * 0.32, d, 7 * u, p.top ? (ok ? '#15803d' : '#b3261e') : ok ? '#5ef08f' : '#ff8a9a'));
    put(x, `+${p.pts}`, L, y0 + h * 0.72, X + w - L - u, 7 * u, p.top ? TOY.ink : '#fff', { align: 'left' });
  });
}

function view(s, ctx) {
  const l = s.line;
  if (!l) return { draw: 'blank', key: 'none' };
  const v = { draw: 'line', key: `l${l.round}`, prop: 'cards', busy: s.phase === 'tguess', chips: [['📅 Timeline', GOLD], [`Round ${l.round} of ${l.rounds}`, C.sun], ...(l.size > 4 ? [['🔥 5 cards!', C.red]] : [])] };
  if (s.phase === 'tguess') prepare(s, ctx);
  if (!allDown(s, ctx.age)) return v;
  // One tile per booth: the player, or the team's best
  const who = s.unitOrder.map((uid) => l.best[uid] || playersOf(s).find((p) => s.players[p].unit === uid && l.orders[p])).filter(Boolean);
  const top = Math.max(1, ...who.map((p) => l.results[p].pts));
  return { ...v, rows: who.map((p) => ({ ...person(s, ctx, p), marks: l.orders[p].map((id, i) => isRight(l, id, i)), pts: l.results[p].pts, top: l.results[p].pts === top })) };
}

function drawEvent(x, W, H, v, u) {
  x.font = `${13.5 * u}px ${BODY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TOY.ink;
  x.fillText(v.icon, W / 2, 9 * u);
  para(x, v.text, W / 2, 24.8 * u, W * 0.9, 16.4 * u, 6.6 * u, TOY.ink, { font: BODY, weight: '900', maxLines: 5, min: 24, lh: 1.05 });
  const bh = 8.6 * u;
  x.fillStyle = v.year === null ? '#e7dcc4' : GOLD;
  x.beginPath(); x.roundRect(0, H - bh, W, bh, [0, 0, 4 * u, 4 * u]); x.fill();
  put(x, v.year === null ? '?' : String(v.year), W / 2, H - bh / 2, W * 0.9, 8 * u, TOY.ink);
}

function list(s, { age }) {
  const l = s.line, n = l.cards.length, g = 3, w = (100 * 9.2 / 5.2 - 7.2 - g * (n - 1)) / n, y = TOP + CH / 2;
  const spot = (i) => 3.6 + w / 2 + i * (w + g);
  return l.cards.map((c, i) => {
    const to = s.phase === 'treveal' ? l.answer.indexOf(c.id) : -1, down = to >= 0 && age >= LINE_AT(to), card = { id: `${l.round}${c.id}`, wait: i * 0.12, v: { icon: c.e, text: c.t, year: down ? l.years[c.id] : null }, flip: down };
    if (to < 0) return { ...card, at: [spot(i), y, w, CH], tilt: (i % 2 ? -1 : 1) * (0.02 + (i % 3) * 0.012), bob: true };
    return down ? { ...card, at: [spot(to), y, w, CH] } : { ...card, at: [spot(i), 77, w * 0.42, CH * 0.42], z: 0.2, bob: true }; // waiting its turn below the line
  });
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.timeline, pages: { line: drawLine }, props: { cards: cardsProp({ list, draw: drawEvent })(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

export function podiums(s, { age }) {
  const l = s.line, top = l ? Math.max(1, ...Object.values(l.gained)) : 0, down = l && allDown(s, age);
  return booths(s, (uid, mine) => {
    if (!l) return {};
    if (s.phase === 'tguess') return { status: progress(s, uid, (p) => l.orders[p], '🤔 sorting…', '🔒 sorted!') };
    if (!down) return {};
    const r = l.results[l.best[uid] || mine.find((p) => l.results[p])], lit = l.gained[uid] === top;
    return { lit, status: !r ? 'too slow!' : r.perfect ? '🎯 all right!' : `${r.right} of ${l.answer.length} right`, act: lit ? WIN : r?.right ? null : LOSE };
  }, s.phase === 'treveal' && !down);
}
export const step = (s, { age }) => !!s.line && allDown(s, age);
export const party = (s, { age }) => (s.line && allDown(s, age) && Object.values(s.line.gained).some(Boolean) ? { key: `line-${s.line.round}`, delay: 0, len: 3 } : null);
