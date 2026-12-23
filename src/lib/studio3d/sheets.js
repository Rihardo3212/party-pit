// Sheets of paper as cards (cards.js): people's drawings and texts, and the pile of what is handed in
// (Scribble Chain, Memory Sketch).
import { BODY, TOY } from './kit.js';
import { put, para } from './screen.js';
import { cardsProp } from './cards.js';
import { person, playersOf, drawFace } from './people.js';
import { drawStroke } from '../../engine/util.js';

/** A drawing in a card's v: n makes a change count (functions don't). ghost: lines faintly under it. */
export const drawing = (strokes, ghost = null) => { const list = Object.values(strokes || {}); return { n: list.length, strokes: () => list, ghost: ghost ? () => ghost : undefined }; };

/** v: { n, strokes, ghost } a drawing (none: "No drawing") · { text } · { face, icon } someone's sheet, from the back · { big } one huge sign */
export function drawSheet(x, W, H, v, u) {
  if (v.face) {
    drawFace(x, v.face, W / 2, H * 0.4, Math.min(W * 0.36, H * 0.32), v.face.color);
    put(x, v.icon, W / 2, H * 0.84, W * 0.9, H * 0.2, TOY.ink);
  } else if (v.strokes) {
    const S = Math.min(W, H) * 0.92, X = (W - S) / 2, Y = (H - S) / 2;
    if (!v.n) { put(x, '🫥', W / 2, H * 0.42, W, H * 0.3, TOY.ink); put(x, 'No drawing', W / 2, H * 0.72, W * 0.86, H * 0.12, '#6a56b8', { font: BODY, weight: '900' }); }
    x.save(); x.translate(X, Y);
    if (v.ghost && v.n) { x.globalAlpha = 0.28; for (const q of v.ghost()) drawStroke(x, { ...q, c: '#22c55e', w: (q.w || 10) + 6 }, S); x.globalAlpha = 1; }
    for (const q of v.strokes()) if (q?.p) drawStroke(x, q, S);
    x.restore();
  } else if (v.big) put(x, v.big, W / 2, H / 2 + u, W * 0.9, H * 0.66, v.ink || '#ec4899');
  else para(x, `“${v.text || '🤷'}”`, W / 2, H / 2, W * 0.86, H * 0.88, 9 * u, TOY.ink, { maxLines: 6, min: 3.2 * u, lh: 1.06 });
}
export const sheets = (list) => cardsProp({ list, draw: drawSheet });

/** Who has handed theirs in: each sheet flies in from their booth onto a row (or two) in the box [X, Y, W, H] (u). */
export function pile(s, ctx, done, id, [X, Y, W, H], icon = '✅') {
  const all = playersOf(s), n = all.length, rows = n > 8 ? 2 : 1, cols = Math.ceil(n / rows), h = Math.min(30, (H - (rows - 1) * 2) / rows), w = Math.min(h * 0.8, (W - (cols - 1) * 1.4) / cols);
  return all.map((p, i) => ({ p, i })).filter(({ p }) => done[p]).map(({ p, i }) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
    return { id: `${id}-${p}`, from: s.players[p].unit, at: [X + W / 2 + (i % cols - (inRow - 1) / 2) * (w + 1.4), Y + H / 2 + (row - (rows - 1) / 2) * (h + 2), w, h], fill: '#ffffff', tilt: ((i * 37) % 7 - 3) * 0.018, v: { face: person(s, ctx, p), icon } };
  });
}
