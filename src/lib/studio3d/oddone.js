// Odd One Out on the booth stage: the clues arrive in sealed envelopes, then hang on the big screen
// while a magnifying glass goes round looking for the spy. Caught or not, the spy ends up in the
// world's worst disguise (emoter.js).
import { THREE, FONT, BODY, C, TOY, paint } from './kit.js';
import { bigScreen, put, block, drawChips } from './screen.js';
import { mailProp } from './props.js';
import { person, prepare, playersOf, membersOf, progress, colorOf, nameOf, drawFace } from './people.js';
import { leaderOf } from './characters.js';
import { STRIPS, ODD_AT } from './strips.js';

const VIOLET = '#8b5cf6';
const shown = (s, age) => s.phase === 'oresult' && age >= ODD_AT;

/* ---------------------------------------------------------------- the big screen */

/** Tiles for n people between y0 and y1 (all in u, 1% of the screen height; W: the width in u). */
function tiles(n, y0, y1, W) {
  const cols = n <= 2 ? n : n <= 4 ? 2 : n <= 6 ? 3 : 4, rows = Math.ceil(n / cols), g = n > 8 ? 1.6 : 2.4, pad = 3.6;
  const w = (W - pad * 2 - g * (cols - 1)) / cols, h = (y1 - y0 - g * (rows - 1)) / rows;
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), off = (cols - inRow) * (w + g) / 2; // a short last row stands in the middle
    return [pad + off + (i % cols) * (w + g), y0 + row * (h + g), w, h];
  });
}
const Y1 = 85.5, topOf = (v) => (v.word ? 34 : 15);

function drawSecret(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, y = 15 * u, h = 35 * u;
  drawChips(x, u, pad, v.chips);
  block(x, [pad, y, W - pad * 2, h], '#ffffff', 4.4 * u);
  block(x, [pad + 4 * u, y + 4 * u, h - 8 * u, h - 8 * u], '#ece5ff', 5 * u);
  x.font = `${19 * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TOY.ink;
  x.fillText(v.icon, pad + h / 2, y + h / 2 + 1.4 * u);
  const L = pad + h + 2 * u, mw = W - pad - L - 5 * u;
  put(x, 'The secret word is about', L, y + 7.4 * u, mw, 6 * u, '#6a56b8', { font: BODY, weight: '900', align: 'left' });
  put(x, v.cat, L, y + 17.4 * u, mw, 14 * u, TOY.ink, { align: 'left' });
  put(x, 'Everybody knows it… except the spy!', L, y + 28.4 * u, mw, 6 * u, '#6a56b8', { font: BODY, weight: '900', align: 'left' });
}

function drawClues(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u;
  drawChips(x, u, pad, v.chips);
  if (v.word) {
    block(x, [pad, 15 * u, W - pad * 2, 16.6 * u], '#ffffff', 4.4 * u);
    x.font = `900 ${7 * u}px ${BODY}`;
    const a = 'The word was', aw = x.measureText(a).width;
    x.font = `${12 * u}px ${FONT}`;
    const bw = Math.min(W * 0.6, x.measureText(v.word).width), X = (W - aw - bw - 3 * u) / 2;
    put(x, a, X, 23.4 * u, aw + u, 7 * u, '#6a56b8', { font: BODY, weight: '900', align: 'left' });
    put(x, v.word, X + aw + 3 * u, 23.4 * u, W * 0.6, 12 * u, VIOLET, { align: 'left' });
  }
  tiles(v.list.length, topOf(v), Y1, W / u).forEach((r, i) => {
    const [X, Y, w, h] = r.map((n) => n * u), p = v.list[i], spy = p.spy;
    x.globalAlpha = p.dim ? 0.5 : 1;
    block(x, [X, Y, w, h], spy ? '#ffd23f' : TOY.tile, Math.min(4 * u, h * 0.2));
    // Face and name on the left, the clue beside them (small tiles) or below the name (tall ones)
    const tall = h > 24 * u, r0 = tall ? h * 0.24 : h * 0.36, cx = X + r0 + h * 0.1, ink = spy ? TOY.ink : '#ffffff';
    drawFace(x, p, cx, Y + (tall ? h * 0.3 : h * 0.42), r0);
    const L = cx + r0 + h * 0.1, mw = X + w - L - 2 * u;
    if (tall) {
      put(x, p.name, L, Y + h * 0.3, mw, h * 0.2, p.dim || spy ? ink : '#d9d0ff', { align: 'left' });
      put(x, p.clue ? `“${p.clue}”` : '…', X + w / 2, Y + h * (p.foot ? 0.65 : 0.74), w - 4 * u, h * 0.27, ink);
    } else {
      put(x, p.name, L, Y + h * 0.24, mw, h * 0.24, p.dim || spy ? ink : '#d9d0ff', { align: 'left' });
      put(x, p.clue ? `“${p.clue}”` : '…', L, Y + h * (p.foot ? 0.53 : 0.62), mw, h * 0.36, ink, { align: 'left' });
    }
    const fy = Y + h * (tall ? 0.89 : 0.84), fh = h * (tall ? 0.14 : 0.2);
    if (p.foot) put(x, p.foot, tall ? X + w / 2 : L, fy, tall ? w - 4 * u : mw, fh, ink, { font: BODY, weight: '900', align: tall ? 'center' : 'left' });
    if (p.votes) { // how many votes, on the corner
      const vh = Math.min(8 * u, h * 0.34), vw = vh * 1.9;
      block(x, [X + w - vw - u, Y + u, vw, vh], '#ff4757', vh / 2);
      put(x, `🗳️ ${p.votes}`, X + w - vw / 2 - u, Y + u + vh / 2, vw * 0.86, vh * 0.64, '#fff');
    }
    x.globalAlpha = 1;
  });
}

function view(s, ctx) {
  const o = s.odd;
  if (!o) return { draw: 'blank', key: 'none' };
  const chips = [['🕵️ Odd One Out', VIOLET], [`Round ${o.round} of ${o.rounds}`, C.sun], ...((o.spyCount || o.spies.length) > 1 ? [['2 spies!', '#ff4757']] : [])];
  if (s.phase === 'oclue') prepare(s, ctx);
  if (s.phase === 'oclue') return { draw: 'secret', key: `c${o.round}`, prop: 'mail', chips, icon: o.icon, cat: o.cat };
  const done = shown(s, ctx.age), counted = s.phase !== 'ovote', crowd = (p) => Object.values(o.crowd || {}).filter((v) => v === p).length;
  const list = playersOf(s).map((p) => {
    const caught = counted && o.caught.includes(p), guess = done && o.guesses[p] !== undefined ? `Guessed “${o.guesses[p]}” ${o.stole[p] ? '✅' : '❌'}` : '';
    const spy = done ? o.spies.includes(p) : caught;
    return {
      ...person(s, ctx, p), clue: o.clues[p] || '', spy, dim: (done || s.phase === 'oguess' || caught) && !spy,
      votes: counted ? Object.values(o.votes).filter((v) => v === p).length : 0,
      foot: guess || (crowd(p) ? `👀 ${crowd(p)} in the crowd` : '')
    };
  });
  chips.splice(1, 0, [`${o.icon} ${o.cat}`, '#ffffff']);
  return { draw: 'clues', key: `v${o.round}${done ? 'r' : ''}`, prop: s.phase === 'ovote' ? 'glass' : undefined, chips, list, word: done ? o.word : '' };
}

/** The magnifying glass, going from clue to clue. */
function glassProp(w, h) {
  const group = new THREE.Group(), g = new THREE.Group(), R = 0.62;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.085, 20, 64), paint(TOY.gold));
  const lens = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }));
  const shine = new THREE.Mesh(new THREE.RingGeometry(R * 0.68, R * 0.8, 32, 1, 1.9, 0.9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, toneMapped: false }));
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.62, 8, 24), paint('#ff4757')), neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 20), paint(TOY.gold));
  shine.position.z = 0.02; neck.position.y = -R - 0.12; grip.position.y = -R - 0.55;
  ring.castShadow = grip.castShadow = true;
  const tool = new THREE.Group();
  tool.add(ring, lens, shine, neck, grip); tool.rotation.z = 0.7;
  g.add(tool); group.add(g);
  return {
    group,
    tick({ s, t, still }) {
      if (!s.odd) return;
      const at = tiles(playersOf(s).length, 15, Y1, 100 * w / h), n = at.length, STAY = 1.9;
      const spot = (i) => { const [X, Y, W, H] = at[((i * (n > 3 ? 3 : 1)) + (n % 3 ? 0 : Math.floor(i / n))) % n]; return [(X + W * (still ? 0.9 : 0.8)) * h / 100 - w / 2, h / 2 - (Y + H * 0.62) * h / 100, Y + H > 80 ? 0.75 : 0]; }; // on the bottom row the grip points sideways, clear of the strip
      const i = Math.floor(t / STAY), k = still ? 0 : clampEase((t / STAY - i - 0.6) / 0.4), a = spot(still ? 0 : i), b = spot(still ? 0 : i + 1);
      g.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 0.3, 0.45);
      g.scale.setScalar(Math.min(1, at[0][3] / 24) * (still ? 1 : 1 + Math.sin(t * 5) * 0.03));
      g.rotation.z = a[2] + (b[2] - a[2]) * k + (still ? 0 : Math.sin(t * 2.3) * 0.12);
    }
  };
}
const clampEase = (k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

const mail = mailProp({
  round: (s) => s.odd?.round, seal: '💬', stamp: 'MY CLUE',
  list: (s) => playersOf(s).map((p) => ({ id: p, booth: s.players[p].unit, name: nameOf(s, p), color: colorOf(s, p) })), sent: (s, p) => !!s.odd.clues[p]
});

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.oddone, pages: { secret: drawSecret, clues: drawClues }, props: { mail: mail(), glass: glassProp(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

export function podiums(s, { age }) {
  const o = s.odd, lead = leaderOf(s), done = shown(s, age);
  return Object.fromEntries(s.unitOrder.map((uid) => {
    const mine = membersOf(s, uid);
    let status = '', lit = false, act = null;
    if (o && s.phase === 'oclue') status = mine.length < 2 && o.rejects[mine[0]] && !o.clues[mine[0]] ? 'too obvious! 😅' : progress(s, uid, (p) => o.clues[p], 'thinking…', '💬 clue sent!');
    else if (o && s.phase === 'ovote') status = progress(s, uid, (p) => o.votes[p], 'who is it…', '🗳️ voted!');
    else if (o && !done) {
      const spy = mine.find((p) => o.caught.includes(p));
      if (spy) { status = mine.length > 1 ? `🚨 ${nameOf(s, spy)}!` : '🚨 caught!'; lit = true; }
      else if (o.caught.length) status = 'phew!';
    } else if (o) {
      const spy = mine.find((p) => o.spies.includes(p)), free = o.spies.some((p) => !o.caught.includes(p));
      if (spy) {
        const away = !o.caught.includes(spy), who = mine.length > 1 ? nameOf(s, spy) : '';
        status = away ? `😎 ${who ? `${who} ` : ''}got away!` : o.stole[spy] ? '🧠 knew the word!' : who ? `🕵️ it was ${who}` : '🕵️ the spy!';
        lit = away; act = away || o.stole[spy] ? ['happy', 'cheer'] : ['sad', 'sulk'];
      } else {
        const saw = mine.some((p) => o.spies.includes(o.votes[p]));
        status = saw ? '👀 good eye!' : free ? 'fooled!' : 'phew!';
        act = free ? ['sad', 'sulk'] : ['happy', 'cheer'];
      }
    }
    return [uid, { lit, status, act, crown: lead === uid }];
  }));
}

export const step = (s, { age }) => shown(s, age);
export const spotlight = (s) => s.phase === 'oguess';

export function acts(s, { age }) {
  const o = s.odd;
  if (o && s.phase === 'oguess') return o.caught.map((p) => ({ key: `odd-${o.round}-${p}`, who: p, e: '😱' }));
  return o && shown(s, age) ? o.spies.map((p) => ({ key: `odd-${o.round}-${p}-x`, who: p, e: '🕵️' })) : [];
}

export const party = (s, { age }) => (s.odd && shown(s, age) ? { key: `odd-${s.odd.round}`, delay: 0, len: 3.2 } : null);
