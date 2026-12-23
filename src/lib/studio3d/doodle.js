// Doodle Dash on the booth stage: the drawing grows live on a big board, with a giant pencil following the artist's line.
import { THREE, C, TOY, paint, rbox, canvasTex } from './kit.js';
import { bigScreen, drawChips } from './screen.js';
import { prepare } from './people.js';
import { drawChooser, drawWord, drawFeed, feedOf, guessBooths, giverOf } from './guess.js';
import { STRIPS } from './strips.js';
import { drawStroke } from '../../engine/util.js';
import { DIFFICULTY } from '../../content/doodle.js';

const GREEN = '#22c55e', BOARD = { x: 38.4, y: 50.2, s: 67.6 }, RIGHT = 77; // u

function drawPage(x, W, H, v) {
  const u = H / 100, w = W - (RIGHT + 3.6) * u;
  drawChips(x, u, 3.6 * u, v.chips);
  drawWord(x, u, [RIGHT * u, 15.4 * u, w, 22 * u], v.word, v.open);
  drawFeed(x, u, [RIGHT * u, 40 * u, w, 45.2 * u], v.feed);
}

function view(s, ctx) {
  const d = s.doodle;
  if (!d?.drawer || !s.players[d.drawer]) return { draw: 'blank', key: 'none' };
  prepare(s, ctx);
  const chips = [['🎨 Doodle Dash', GREEN], [`Round ${d.round} of ${d.rounds}`, C.sun]], who = giverOf(s, ctx, d.drawer);
  if (s.phase === 'dchoose') return { draw: 'chooser', key: `c${d.round}`, chips, who, title: `${who.name} is the artist!`, sub: '🤫 Picking a secret word…' };
  const f = DIFFICULTY[d.diff], end = s.phase === 'dreveal';
  return { draw: 'page', key: `d${d.round}`, prop: 'board', chips: [...chips, ...(f ? [[`${f.label} ×${f.mult}`, C.red]] : [])], word: end && d.reveal ? d.reveal : d.hint, open: end, feed: feedOf(s, ctx, d.feed) };
}

/** What is on the canvas now: the strokes in order, without the ones that were undone. */
function strokesOf(data) {
  const all = Object.values(data?.s || {}), gone = new Set(all.filter((q) => q?.undo).map((q) => q.undo));
  return { list: all.filter((q) => q?.p && !(q.sid && gone.has(q.sid))), gone: gone.size, v: data?.v ?? null };
}

function boardProp(w, h) {
  const group = new THREE.Group(), U = h / 100, S = BOARD.s * U, RIM = 0.1, tex = canvasTex(900, 900);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  sheet.position.z = 0.086;
  group.add(rbox(S + RIM * 2, S + RIM * 2, 0.16, 0.08, paint('#c97a34')), sheet);
  group.position.set(BOARD.x * U - w / 2, h / 2 - BOARD.y * U, 0.1);
  // The pencil: its point is at (0, 0), it leans to the right
  const pencil = new THREE.Group(), body = new THREE.Group(), R = 0.12;
  const part = (r1, r2, len, y, mat, n = 6) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, n), mat); m.position.y = y; m.castShadow = true; body.add(m); return m; };
  const ink = paint('#2b2240');
  part(0.035, 0.006, 0.09, 0.045, ink, 16); part(R, 0.035, 0.24, 0.21, paint('#ffe2b8'), 16); part(R, R, 1.25, 0.955, paint(TOY.gold)); part(R * 1.04, R * 1.04, 0.12, 1.64, paint('#b9b2d9'), 24); part(R, R, 0.17, 1.785, paint('#ff7aa8'), 24);
  body.rotation.set(0.5, 0, -0.62);
  pencil.add(body);
  group.add(pencil);
  let data, on = null, round = null, movedAt = -99, at = [0.3, -0.3], pos = [0.3, -0.3];
  return {
    group,
    tick({ s, t, still, drawings, on: here }) {
      const d = s.doodle;
      if (!d || !here || s.phase === 'dchoose') return;
      if (round !== d.round) { round = d.round; on = null; data = undefined; movedAt = -99; tex.redraw((x, W, H) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); }); }
      const now = drawings?.key === d.canvas ? drawings.value : null;
      if (now !== data) {
        data = now;
        const next = strokesOf(now), more = on && next.gone === on.gone && next.v === on.v && next.list.length >= on.n; // only new lines: draw just those
        const fresh = more ? next.list.slice(on.n) : next.list, x = tex.image.getContext('2d');
        if (!more) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 900, 900); }
        for (const q of fresh) drawStroke(x, q, 900);
        tex.needsUpdate = true;
        const tip = fresh.at(-1);
        if (tip) { at = [(tip.p.at(-2) / 1000 - 0.5) * S, (0.5 - tip.p.at(-1) / 1000) * S]; ink.color.set(tip.c === '#ffffff' ? '#d9d0ff' : tip.c); if (on) movedAt = t; }
        on = { n: next.list.length, gone: next.gone, v: next.v };
      }
      const busy = s.phase === 'ddraw' && t - movedAt < 1.4, to = busy ? at : [S * 0.36, -S * 0.42], k = still ? 1 : 0.16;
      pos = pos.map((n, i) => n + (to[i] - n) * k);
      pencil.visible = s.phase === 'ddraw';
      pencil.position.set(pos[0], pos[1], 0.1 + (busy ? 0.02 : 0.12));
      pencil.rotation.z = still ? 0 : busy ? Math.sin(t * 21) * 0.05 : Math.sin(t * 1.5) * 0.04;
    }
  };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.doodle, pages: { chooser: drawChooser, page: drawPage }, props: { board: boardProp(w, h) } });

export const podiums = (s) => guessBooths(s, s.doodle, { choosing: s.phase === 'dchoose', end: s.phase === 'dreveal', doing: { icon: '🎨', text: 'drawing…' } });
export const spotlight = (s) => s.phase === 'dchoose';
export const party = (s) => (s.phase === 'dreveal' && Object.keys(s.doodle?.guessed || {}).length ? { key: `doodle-${s.doodle.round}`, delay: 0.1, len: 2.6 } : null);
