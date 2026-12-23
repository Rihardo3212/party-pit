// Games where every player counts for themselves, also inside a team: who they are, their face on
// the big screen (a photo of their own character), and how far each booth is.
import { THREE, FONT, disposeTree } from './kit.js';
import { on, put } from './screen.js';
import { charsOf, toyMii } from './characters.js';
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

/* ---------- booths ---------- */

/** What a booth says while its people are busy on their phones. done(pid) → theirs is in. */
export function progress(s, uid, done, busy, ready) {
  const all = (s.units[uid]?.members || []).filter((p) => s.players[p]), n = all.filter(done).length;
  if (all.length < 2) return n ? ready : busy;
  return n === all.length ? ready : n ? `${n} of ${all.length} in` : busy;
}
export const membersOf = (s, uid) => (s.units[uid]?.members || []).filter((p) => s.players[p]);
