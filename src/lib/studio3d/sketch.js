// Memory Sketch on the booth stage: a drawing on a big sheet that turns over, everybody's own from memory,
// and all of them side by side with the original under their lines.
import { BODY, C } from './kit.js';
import { bigScreen, put, para, block, drawChips } from './screen.js';
import { sheets, drawing, pile } from './sheets.js';
import { person, prepare, playersOf, progress, drawFace, booths, WIN, LOSE } from './people.js';
import { STRIPS } from './strips.js';
import { figureFor, figureName } from '../../content/sketches.js';

const PINK = '#ec4899', NAME = 6.6; // u: the row with a name under each drawing
const figures = new Map(); // one figure per target: the same lines every frame
const figureOf = (m) => { const k = JSON.stringify(m.target); if (!figures.has(k)) { figures.clear(); figures.set(k, figureFor(m.target)); } return figures.get(k); };
const looking = (m, now) => now >= m.lookUntil - m.look;
const ranked = (s) => playersOf(s).filter((p) => s.sketch.results[p]).sort((a, b) => s.sketch.results[b].pts - s.sketch.results[a].pts);

/** The drawings of n people in the space right of the original, as big as they fit → [{ x, y: middle, size, tag: width of the name under it }] (u) */
function grid(n) {
  const X = 60, W = 113.3, Y = 15.4, H = 70, g = 2;
  let size = 0, cols = 1;
  for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), q = Math.min((W - g * (c - 1)) / c, (H - (g + NAME) * r) / r); if (q > size * 1.05) { size = q; cols = c; } }
  const rows = Math.ceil(n / cols), sy = size + NAME + g, sx = size + Math.max(g, Math.min(size * 0.45, (W - cols * size) / cols)); // room to spare goes between them
  return Array.from({ length: n }, (_, i) => { const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols); return { x: X + W / 2 + (i % cols - (inRow - 1) / 2) * sx, y: Y + H / 2 + (row - (rows - 1) / 2) * sy - (NAME + g) / 2, size, tag: Math.min(sx - 1, size * 1.4) }; });
}

function drawSketch(x, W, H, v) {
  const u = H / 100;
  drawChips(x, u, 3.6 * u, v.chips);
  if (v.rows) {
    put(x, 'The original', 30 * u, 21 * u, 50 * u, 6.4 * u, '#d9d0ff', { font: BODY, weight: '900' });
    para(x, v.name, 30 * u, 79.4 * u, 52 * u, 11 * u, 8 * u, C.sun, { maxLines: 2, min: 30, lh: 1 });
    if (!v.rows.length) put(x, 'Nobody drew anything! 😬', 116 * u, 50 * u, 104 * u, 10 * u, '#fff');
    const at = grid(v.rows.length);
    v.rows.forEach((r, i) => {
      const q = at[i], w = q.tag * u, tiny = q.tag < 24, y = (q.y + q.size / 2 + NAME / 2 + 0.7) * u, cx = q.x * u, h = NAME * 0.92 * u;
      block(x, [cx - w / 2, y - h / 2, w, h], r.gold ? C.sun : '#3b26ae', h / 2);
      drawFace(x, r, cx - w / 2 + h / 2, y, h * 0.47, r.color);
      if (!tiny) put(x, r.name, cx - w / 2 + h * 1.2, y, w - h * 3.4, h * 0.6, r.gold ? '#2a176e' : '#fff', { align: 'left' });
      put(x, r.pts, cx + w / 2 - h * 0.36, y, h * 2.1, h * 0.64, r.gold ? '#16803c' : '#5ef08f', { align: 'right' });
    });
    return;
  }
  const L = 82 * u, w = W - L - 5 * u, cx = L + w / 2;
  para(x, v.title, cx, (v.count ? 33 : 28) * u, w, 28 * u, 14 * u, C.sun, { maxLines: 2, min: 44, lh: 1.04 });
  if (v.count) put(x, v.count, cx, 65 * u, w, 40 * u, '#fff');
  else block(x, [L, 47 * u, w, 38.2 * u], '#24126b', 4 * u);
}

function view(s, ctx) {
  const m = s.sketch;
  if (!m?.target) return { draw: 'blank', key: 'none' };
  const v = { draw: 'sketch', key: `s${m.round}${s.phase === 'mreveal' ? 'r' : ''}`, prop: 'papers', chips: [['🧠 Memory Sketch', PINK], [`Drawing ${m.round} of ${m.rounds}`, C.sun]] };
  if (s.phase !== 'mreveal') prepare(s, ctx);
  if (s.phase === 'mlook') { const on = looking(m, ctx.now); return { ...v, title: on ? 'Memorize this!' : 'Get ready to memorize…', count: String(Math.max(0, Math.ceil(((on ? m.lookUntil : m.lookUntil - m.look) - ctx.now) / 1000))) }; }
  if (s.phase === 'mdraw') return { ...v, title: 'Draw it from memory!' };
  const all = ranked(s), top = all.length ? m.results[all[0]].pts : 0;
  return { ...v, name: figureName(m.target), rows: all.map((p) => { const { pts } = m.results[p], counts = m.best[s.players[p].unit] === p; return { ...person(s, ctx, p), pts: counts ? `+${pts}` : String(pts), gold: pts === top && pts > 0 }; }) };
}

function list(s, ctx) {
  const m = s.sketch;
  if (!m?.target) return [];
  const fig = figureOf(m), orig = { id: `o${m.round}`, fill: '#ffffff', at: [40, 50.4, 67, 67] };
  if (s.phase === 'mlook') { const on = looking(m, ctx.now); return [{ ...orig, flip: on ? 1 : 0, v: on ? drawing(fig) : { big: '👀' } }]; }
  if (s.phase === 'mdraw') return [{ ...orig, flip: 2, v: { big: '?' } }, ...pile(s, ctx, m.done, `d${m.round}`, [84, 48.6, 85.6, 35], '✏️')];
  const all = ranked(s), at = grid(all.length), data = ctx.drawings?.key === m.path ? ctx.drawings.value : null, n = all.length;
  return [{ ...orig, at: [30, 50.4, 50, 50], flip: 3, v: drawing(fig) }, ...all.map((p, i) => ({
    id: `r${m.round}-${p}`, at: [at[i].x, at[i].y, at[i].size, at[i].size], fill: '#ffffff', wait: 0.2 + (n - 1 - i) * Math.min(0.2, 0.9 / n), bob: i === 0, z: i === 0 ? 0.12 : 0, v: drawing(data?.[p], fig) // the best one last
  }))];
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.sketch, pages: { sketch: drawSketch }, props: { papers: sheets(list)(w, h) } });

export function podiums(s, { age }) {
  const m = s.sketch, end = s.phase === 'mreveal' && age > 1, top = Math.max(1, ...Object.values(m?.results || {}).map((r) => r.pts));
  return booths(s, (uid) => {
    if (!m || s.phase === 'mlook') return {};
    if (s.phase === 'mdraw') return { status: progress(s, uid, (p) => m.done[p], '✏️ drawing…', '✅ done!') };
    if (!end) return {};
    const r = m.results[m.best[uid]];
    return r ? { lit: r.pts === top, status: r.pts >= 800 ? `🖼️ +${r.pts}` : `+${r.pts}`, act: r.pts === top ? WIN : r.pts < 150 ? LOSE : null } : { status: '😴 no drawing', act: LOSE };
  }, s.phase === 'mreveal' && !end);
}
export const step = (s, { age }) => s.phase === 'mreveal' && age > 1;
/** The worst one of all: they can laugh about it themselves. */
export const acts = (s, { age }) => {
  if (s.phase !== 'mreveal' || age < 1.4) return [];
  const all = ranked(s), who = all.length > 2 ? all.at(-1) : null;
  return who && s.sketch.results[who].pts < 250 ? [{ key: `sketch-${s.sketch.round}`, who, e: '😂' }] : [];
};
export const party = (s, { age }) => (s.phase === 'mreveal' && age > 1 && Object.values(s.sketch.results).some((r) => r.pts > 0) ? { key: `sketch-${s.sketch.round}`, delay: 0, len: 2.4 } : null);
