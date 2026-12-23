// Top 5 on the booth stage: ten answers to choose from, then the big board with five planks that
// turn over from number 5 to number 1 (a list without an order: all at once).
import { BODY, C, TOY } from './kit.js';
import { bigScreen, put, block, para, putLines, drawChips } from './screen.js';
import { cardsProp } from './cards.js';
import { person, prepare, playersOf, progress, booths, drawFaces, WIN, LOSE } from './people.js';
import { STRIPS, top5Shown } from './strips.js';

const AMBER = '#f59e0b';
const done = (s, now) => s.phase === 't5reveal' && top5Shown(s.top5, now) >= 5;

/* ---------------------------------------------------------------- the big screen */

function drawList(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, y = 15 * u, h = (v.options ? 21 : 18) * u;
  drawChips(x, u, pad, v.chips);
  block(x, [pad, y, W - pad * 2, h], '#ffffff', 4.4 * u);
  para(x, `${v.icon} ${v.q}`, W / 2, y + h / 2, W - pad * 2 - 8 * u, h - 2 * u, 11 * u, TOY.ink, { maxLines: 2, min: 44, lh: 1.05 });
  if (!v.options) return;
  const g = 1.7 * u, y0 = y + h + 2.2 * u, th = (85 * u - y0 - g * 4) / 5, w = (W - pad * 2 - g) / 2;
  v.options.forEach((o, i) => {
    const X = pad + (i % 2) * (w + g), Y = y0 + Math.floor(i / 2) * (th + g);
    block(x, [X, Y, w, th], TOY.tile, 2.6 * u);
    block(x, [X, Y, 2.4 * u, th], [AMBER, C.A, C.D, C.B, '#a855f7'][Math.floor(i / 2)], 1.2 * u);
    putLines(x, o, X + 5 * u, Y + th / 2, w - 8 * u, th, 6.8 * u, u);
  });
}

function view(s, ctx) {
  const t = s.top5;
  if (!t) return { draw: 'blank', key: 'none' };
  const v = { draw: 'list', key: `t${t.round}`, icon: t.icon, q: t.q, chips: [['🏅 Top 5', AMBER], [`List ${t.round} of ${t.rounds}`, C.sun], ...(t.ordered ? [] : [['Any order', '#ffffff']])] };
  if (s.phase !== 't5pick') return { ...v, key: `b${t.round}`, prop: 'board' };
  prepare(s, ctx);
  return { ...v, options: t.options };
}

function drawPlank(x, W, H, v, u) {
  const cy = H / 2, gold = v.ordered && v.rank === 0;
  block(x, [0, 0, v.ordered ? 15 * u : H, H], v.open ? (gold ? '#c77700' : '#0f7a37') : AMBER, 2 * u);
  put(x, v.ordered ? `#${v.rank + 1}` : v.open ? '✓' : '?', (v.ordered ? 7.5 * u : H / 2), cy, 13 * u, 7.4 * u, '#fff');
  if (!v.open) { put(x, '?', W / 2, cy, W * 0.5, 8 * u, '#8f7ff0'); return; }
  const fw = v.who.length ? Math.min(W * 0.42, H * 0.92 * v.who.length) : 0, L = (v.ordered ? 15 * u : H) + 3 * u;
  putLines(x, v.text, L, cy, W - L - fw - 3 * u, H, 7.4 * u, u);
  drawFaces(x, v.who, W - fw - u, 0, fw, H, H * 0.43);
  if (!v.who.length) put(x, 'nobody!', W - 2.4 * u, cy, 30 * u, 5 * u, 'rgba(255,255,255,0.75)', { font: BODY, weight: '900', align: 'right' });
}

function planks(s, ctx) {
  const t = s.top5, n = top5Shown(t, ctx.now), H = 8.6, g = 1.6;
  return t.answer.map((i, r) => {
    const open = !t.ordered ? ctx.age > 0.8 : 4 - r < n;
    const who = open ? playersOf(s).filter((p) => t.picks[p]?.includes(i)).map((p) => person(s, ctx, p)) : [];
    return { id: `${t.round}-${r}`, at: [88.46, 35 + H / 2 + r * (H + g), 169.7, H], wait: r * 0.08, flip: open, fill: !open ? TOY.tile : r === 0 && t.ordered ? '#e59500' : '#16a34a', v: { rank: r, ordered: t.ordered, open, text: open ? t.options[i] : '', who } };
  });
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.top5, pages: { list: drawList }, props: { board: cardsProp({ list: planks, draw: drawPlank })(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

export function podiums(s, { now }) {
  const t = s.top5, end = t && done(s, now), n = t && s.phase === 't5reveal' ? top5Shown(t, now) : 0;
  const pts = (uid) => t.unitPts[uid]?.pts || 0, top = end ? Math.max(1, ...s.unitOrder.map(pts)) : 0;
  return booths(s, (uid, mine) => {
    if (!t) return {};
    if (s.phase === 't5pick') return { status: progress(s, uid, (p) => t.locked[p], '🤔 picking 5…', '🔒 locked in!') };
    // So far: the best of the booth (it counts up with the board)
    const seen = t.answer.filter((_, r) => 4 - r < n), so = Math.max(0, ...mine.map((p) => (t.picks[p] || []).filter((i) => seen.includes(i)).length));
    const lit = end && pts(uid) === top;
    return { lit, status: mine.some((p) => t.picks[p]) ? `${mine.length > 1 && so ? 'best: ' : ''}${so} of 5 ✓` : 'no picks', act: end ? (lit ? WIN : so ? null : LOSE) : null };
  }, s.phase === 't5reveal' && !end);
}
export const step = (s, { now }) => (s.phase === 't5reveal' && s.top5 ? top5Shown(s.top5, now) : -1);
export const party = (s, { now }) => (s.top5 && done(s, now) && Object.keys(s.top5.picks).length ? { key: `top5-${s.top5.round}`, delay: 0.3, len: 3 } : null);
