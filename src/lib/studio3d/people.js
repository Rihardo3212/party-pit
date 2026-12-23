// Games where every player counts for themselves, also inside a team: who they are, their face on
// the big screen (a photo of their own character), and how far each booth is.
import { THREE, FONT, C, LETTER_COLORS, TOY, disposeTree } from './kit.js';
import { on, put, block, putLines } from './screen.js';
import { charsOf, toyMii, leaderOf } from './characters.js';
import { isChar } from '../character.js';

/** Everyone who plays, up to 16 in teams. */
export const playersOf = (s) => s.order.filter((p) => s.players[p]?.unit && s.units[s.players[p].unit]);
export const nameOf = (s, pid) => s.players[pid]?.name || '?';
export const colorOf = (s, pid) => (s.teamMode ? s.units[s.players[pid]?.unit]?.color : s.players[pid]?.color) || '#888888';

/* ---------- faces ---------- */

const FACES = new Map(); // character + colour → a square photo (canvas); shared by all games
let last = -1;

function photo(snap, char, color) {
  const g = new THREE.Group(), wall = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  const mii = toyMii(char, { side: 1 }), cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  wall.position.z = -1.5;
  mii.tick(0, 'happy', 'idle', 0, true);
  mii.holder.position.y = -1.5;
  g.add(wall, mii.holder);
  snap(g, 1.75, 1.75, 256, (src, w, h) => cv.getContext('2d').drawImage(src, 0, src.height - h, w, h, 0, 0, 256, 256));
  mii.dispose();
  disposeTree(g);
  return cv;
}

/** A player for the page: { name, color, face }. Their photo is taken when first asked for, one at a time. */
export function person(s, ctx, pid) {
  const color = colorOf(s, pid), av = ctx.avatars?.[pid], key = `${isChar(av) ? JSON.stringify({ ...av, mood: undefined }) : pid}|${color}`;
  if (!FACES.has(key) && ctx.snap && Math.abs(ctx.t - last) > 0.08) {
    last = ctx.t;
    if (FACES.size > 60) FACES.delete(FACES.keys().next().value);
    FACES.set(key, photo(ctx.snap, charsOf([isChar(av) ? av : pid])[0], color));
  }
  return { name: nameOf(s, pid), color, face: FACES.has(key) ? key : null };
}

/** Take everyone's photo while they are busy on their phones. */
export const prepare = (s, ctx) => { for (const p of playersOf(s)) person(s, ctx, p); };

/** A face in a round frame in their colour (their initial until the photo is there). */
export function drawFace(x, p, cx, cy, r, ring = '#ffffff') {
  const disc = (R, color) => { x.fillStyle = color; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); };
  disc(r, ring);
  disc(r * 0.92, p.color);
  const cv = FACES.get(p.face);
  if (!cv) { put(x, (p.name || '?').slice(0, 1).toUpperCase(), cx, cy, r * 1.4, r * 1.2, on(p.color), { font: FONT }); return; }
  x.save();
  x.beginPath(); x.arc(cx, cy, r * 0.92, 0, 7); x.clip();
  x.drawImage(cv, cx - r * 0.92, cy - r * 0.92, r * 1.84, r * 1.84);
  x.restore();
}
/** A name in a pill in their colour, its middle at (cx, cy). */
export function drawName(x, p, cx, cy, maxW, h) {
  x.font = `${h * 0.72}px ${FONT}`;
  const w = Math.min(maxW, x.measureText(p.name).width + h * 0.9);
  x.fillStyle = p.color; x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); x.fill();
  put(x, p.name, cx, cy, w - h * 0.6, h * 0.72, on(p.color));
}

/** Faces packed into a box round its middle, as big as they fit (max: their biggest radius). Too many to recognise: how many of each team. */
export function drawFaces(x, list, X, Y, W, H, max) {
  const n = list.length;
  let r = 0, cols = 1;
  for (let k = 1; k <= n; k++) { const q = Math.min(W / k, H / Math.ceil(n / k)) / 2.12; if (Math.min(q, max) > r * 1.02) { r = Math.min(q, max); cols = k; } }
  if (n > 6 && r < max * 0.62) {
    const by = new Map();
    for (const p of list) by.set(p.color, (by.get(p.color) || 0) + 1);
    if (by.size < n) return drawFaces(x, [...by].map(([color, k]) => ({ name: String(k), color, face: null })), X, Y, W, H, max);
  }
  const rows = Math.ceil(n / cols), d = r * 2.12;
  list.forEach((p, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
    drawFace(x, p, X + W / 2 + (i % cols - (inRow - 1) / 2) * d, Y + H / 2 + (row - (rows - 1) / 2) * d, r, p.gold ? '#ffd23f' : '#ffffff');
  });
}

/** Answers in one column: options [{ text, state: ''|'correct'|'wrong'|'faded', faces }] in the box [X, Y, W, H]. */
export function drawColumn(x, u, [X, Y, W, H], options) {
  const n = options.length, g = 1.8 * u, h = Math.min(16 * u, (H - g * (n - 1)) / n), y0 = Y + (H - n * h - (n - 1) * g) / 2;
  options.forEach((o, i) => {
    const y = y0 + i * (h + g), right = o.state === 'correct', out = o.state === 'faded' || o.state === 'wrong', fw = o.faces?.length ? Math.min(W * 0.42, h * 0.84 * o.faces.length) : 0;
    x.globalAlpha = o.state === 'faded' ? 0.38 : o.state === 'wrong' ? 0.62 : 1;
    block(x, [X, y, W, h], right ? '#16a34a' : TOY.tile, 3 * u);
    block(x, [X, y, h, h], right ? '#ffffff' : out ? '#6a5aa8' : LETTER_COLORS[i % 4], 3 * u);
    put(x, right ? '✓' : o.state === 'wrong' ? '✗' : 'ABCDEF'[i], X + h / 2, y + h / 2, h * 0.8, h * 0.66, right ? '#16a34a' : '#fff');
    putLines(x, o.text, X + h + 2 * u, y + h / 2, W - h - 4 * u - fw, h, Math.min(8 * u, h * 0.6), u);
    x.globalAlpha = 1;
    if (fw) drawFaces(x, o.faces, X + W - fw - u, y, fw, h, h * 0.4);
  });
}

/** Tiles for n people between y0 and y1 (all in u, 1% of the screen height; W: the width in u) → [x, y, w, h]. */
export function tiles(n, y0, y1, W) {
  const cols = n <= 2 ? n : n <= 4 ? 2 : n <= 6 ? 3 : 4, rows = Math.ceil(n / cols), g = n > 8 ? 1.6 : 2.4, pad = 3.6;
  const w = (W - pad * 2 - g * (cols - 1)) / cols, h = (y1 - y0 - g * (rows - 1)) / rows;
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), off = (cols - inRow) * (w + g) / 2; // a short last row stands in the middle
    return [pad + off + (i % cols) * (w + g), y0 + row * (h + g), w, h];
  });
}

/** Results: a tile each with their face, name, what they did and their points. list: [person + { text, pts, gold, dim }] */
export function drawResults(x, W, u, y0, y1, list) {
  tiles(list.length, y0, y1, W / u).forEach((r, i) => {
    let [X, Y, w, h] = r.map((n) => n * u);
    const p = list[i], ink = p.gold ? TOY.ink : '#ffffff';
    if (h > 24 * u) { Y += (h - 24 * u) / 2; h = 24 * u; }
    x.globalAlpha = p.dim ? 0.5 : 1;
    block(x, [X, Y, w, h], p.gold ? C.sun : TOY.tile, Math.min(4 * u, h * 0.24));
    const many = list.length > 8, fr = h * (many ? 0.3 : 0.38), L = X + fr * 2 + h * 0.2, pw = p.pts ? Math.min(w * 0.3, h * 1.3) : 0, mw = X + w - L - pw - 2 * u;
    drawFace(x, p, X + fr + h * 0.1, Y + h / 2, fr);
    put(x, p.name, L, Y + h * (many ? 0.28 : 0.31), mw, h * 0.28, p.gold ? TOY.ink : '#d9d0ff', { align: 'left' });
    put(x, p.text, L, Y + h * 0.7, many ? mw + pw : mw, h * 0.36, ink, { align: 'left' }); // a crowd: the points go next to the name, so what they did stays readable
    if (p.pts) put(x, p.pts, X + w - 2 * u, Y + h * (many ? 0.28 : 0.5), pw, h * (many ? 0.28 : 0.34), p.gold ? '#16803c' : '#5ef08f', { align: 'right' });
    x.globalAlpha = 1;
  });
}

/* ---------- booths ---------- */

export const WIN = ['happy', 'cheer'], LOSE = ['sad', 'sulk'];
/** podiums() for every booth: fn(uid, its members) → { lit, status, act }. The leader wears the crown. hold: the new scores stay a secret for now. */
export function booths(s, fn, hold = false) {
  const lead = leaderOf(s);
  return Object.fromEntries(s.unitOrder.map((uid) => [uid, { crown: lead === uid, hold, ...fn(uid, membersOf(s, uid)) }]));
}


/** What a booth says while its people are busy on their phones. done(pid) → theirs is in. */
export function progress(s, uid, done, busy, ready) {
  const all = (s.units[uid]?.members || []).filter((p) => s.players[p]), n = all.filter(done).length;
  if (all.length < 2) return n ? ready : busy;
  return n === all.length ? ready : n ? `${n} of ${all.length} in` : busy;
}
export const membersOf = (s, uid) => (s.units[uid]?.members || []).filter((p) => s.players[p]);
