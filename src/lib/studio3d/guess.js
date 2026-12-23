// One player gives clues, everybody else types guesses: what Doodle Dash and Emoji Charades share on the
// booth stage. Who is choosing, the word's letters, and everyone's guesses.
import { BODY, C, TOY } from './kit.js';
import { put, para, block, putLines, drawChips } from './screen.js';
import { person, drawFace, nameOf, colorOf, booths, WIN, LOSE } from './people.js';

/** "Maya is the artist!": big, while they choose. v: { chips, who, title, sub } */
export function drawChooser(x, W, H, v) {
  const u = H / 100, L = 74 * u, w = W - L - 5 * u;
  drawChips(x, u, 3.6 * u, v.chips);
  drawFace(x, v.who, 39 * u, 49 * u, 27 * u);
  para(x, v.title, L + w / 2, 41 * u, w, 36 * u, 17 * u, C.sun, { maxLines: 2, min: 50, lh: 1.04 });
  put(x, v.sub, L + w / 2, 68 * u, w, 7.6 * u, '#fff', { font: BODY, weight: '900' });
}

/** The word in letter tiles ("_": still hidden) in the box [X, Y, W, H], over as many lines as reads best. */
export function drawWord(x, u, [X, Y, W, H], word, open) {
  const words = word.split(' ').filter(Boolean), GAP = 0.62; // a space, in tiles
  let best = null;
  for (let rows = 1; rows <= Math.min(3, words.length); rows++) {
    const goal = word.length / rows, lines = [[]];
    for (const w of words) {
      const cur = lines.at(-1), len = cur.reduce((n, q) => n + q.length + GAP, 0);
      if (cur.length && len + w.length / 2 > goal && lines.length < rows) lines.push([w]); else cur.push(w);
    }
    const wide = Math.max(...lines.map((l) => l.reduce((n, q) => n + q.length, 0) + (l.length - 1) * GAP)), s = Math.min(13 * u, W / wide, H / lines.length / 1.24);
    if (!best || s > best.s * 1.05) best = { s, lines };
  }
  const { s, lines } = best, th = s * 1.14;
  lines.forEach((l, i) => {
    let cx = X + (W - (l.reduce((n, q) => n + q.length, 0) + (l.length - 1) * GAP) * s) / 2;
    const y = Y + H / 2 + (i - (lines.length - 1) / 2) * s * 1.24 - th / 2;
    for (const w of l) {
      for (const ch of w) {
        const letter = ch !== '_';
        block(x, [cx + s * 0.05, y, s * 0.9, th], open ? '#16a34a' : letter ? C.sun : '#ffffff', s * 0.2);
        if (letter) put(x, ch.toUpperCase(), cx + s / 2, y + th / 2, s * 0.84, s * 0.86, open ? '#ffffff' : TOY.ink);
        else { x.fillStyle = '#c9bdff'; x.fillRect(cx + s * 0.24, y + th * 0.78, s * 0.52, s * 0.07); }
        cx += s;
      }
      cx += s * GAP;
    }
  });
}

/** Everyone's guesses in the box [X, Y, W, H], the newest at the bottom. list: [{ who: person, kind, text }] */
export function drawFeed(x, u, [X, Y, W, H], list) {
  block(x, [X, Y, W, H], TOY.tile, 3.6 * u);
  if (!list.length) { para(x, 'Type your guesses on your phone!', X + W / 2, Y + H / 2, W * 0.8, H * 0.7, 7 * u, '#d9d0ff', { font: BODY, weight: '900', maxLines: 3, min: 30 }); return; }
  const g = 1.2 * u, n = Math.max(1, Math.floor((H - 2 * u) / (9.2 * u))), h = (H - 2.4 * u - g * (n - 1)) / n;
  list.slice(-n).forEach((f, i) => {
    const y = Y + 1.2 * u + i * (h + g), ok = f.kind === 'ok', close = f.kind === 'close';
    block(x, [X + 1.2 * u, y, W - 2.4 * u, h], ok ? '#16a34a' : close ? '#ff7a1a' : '#ffffff', h * 0.3);
    drawFace(x, f.who, X + 1.6 * u + h * 0.5, y + h / 2, h * 0.43, f.who.color);
    const L = X + h + 3.2 * u, w = W - h - 6.4 * u;
    if (ok || close) put(x, ok ? `${f.who.name} got it! ✅` : `${f.who.name} is so close! 🔥`, L, y + h / 2, w, h * 0.6, '#fff', { align: 'left' });
    else putLines(x, f.text, L, y + h / 2, w, h, h * 0.6, u, TOY.ink);
  });
}
export const feedOf = (s, ctx, feed) => feed.map((f) => ({ who: person(s, ctx, f.pid), kind: f.kind, text: f.text || '' }));

/** podiums() for these games. doing: what the clue giver is up to. */
export const guessBooths = (s, d, { choosing, end, doing }) => booths(s, (uid, mine) => {
  if (!d) return {};
  const got = mine.filter((p) => d.guessed[p]), pts = got.reduce((n, p) => n + d.guessed[p].pts, 0), giver = mine.includes(d.drawer), rest = mine.filter((p) => p !== d.drawer);
  if (choosing) return giver ? { lit: true, status: 'choosing…' } : {};
  if (end) {
    if (giver) return { lit: d.artistPts > 0, status: d.artistPts ? `${doing.icon} +${d.artistPts + pts}` : 'nobody got it!', act: d.artistPts ? WIN : LOSE };
    return got.length ? { lit: true, status: `✅ +${pts}`, act: WIN } : { status: '❌ no luck', act: LOSE };
  }
  if (giver) return { lit: true, status: got.length ? `${doing.icon} ${got.length} of ${rest.length} got it` : doing.text };
  if (got.length) return { lit: true, status: mine.length > 1 ? `✅ ${got.length} of ${rest.length} got it` : `✅ got it! +${pts}`, act: got.length === rest.length ? WIN : null };
  return { status: rest.some((p) => d.close[p]) ? '🔥 so close!' : 'guessing…' };
});
export const giverOf = (s, ctx, pid) => ({ ...person(s, ctx, pid), name: nameOf(s, pid), color: colorOf(s, pid) });
