// Scribble Chain on the booth stage: finished sheets fly in from the booths, then each chain is laid out
// sheet by sheet, and the votes land under them.
import { FONT, BODY, C } from './kit.js';
import { bigScreen, put, para, block, drawChips } from './screen.js';
import { sheets, drawing, pile } from './sheets.js';
import { person, prepare, progress, membersOf, drawFace, drawFaces, booths, WIN } from './people.js';
import { STRIPS } from './strips.js';
import { kindOf, key, authorOf, POINTS } from '../../engine/scribble.js';

const PURPLE = '#a855f7', MAKING = ['scwrite', 'scdraw', 'scdesc'];
const TODO = {
  write: ['✍️', 'Write a silly prompt!', 'Something fun to draw. Stuck? Tap 🎲 on your phone.'],
  draw: ['🎨', 'Draw what you got!', 'Draw the words on your phone. No letters allowed!'],
  desc: ['🤔', 'What is this drawing?', 'Describe the drawing on your phone in a few words.']
};

/** The sheets of a chain of n: their size and middles (u). */
const lay = (n) => { const gap = 5, size = Math.min(40, (169.7 - gap * (n - 1)) / n), y = 16.4 + 40 / 2; return { size, gap, y, x: (i) => 88.46 + (i - (n - 1) / 2) * (size + gap) }; };

function drawTodo(x, W, H, v) {
  const u = H / 100;
  drawChips(x, u, 3.6 * u, v.chips);
  x.font = `${19 * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  x.fillText(v.todo[0], 17 * u, 33 * u);
  put(x, v.todo[1], 31 * u, 28.4 * u, W - 36 * u, 14 * u, C.sun, { align: 'left' });
  put(x, v.todo[2], 31 * u, 41 * u, W - 36 * u, 6.4 * u, '#fff', { font: BODY, weight: '900', align: 'left' });
  block(x, [3.6 * u, 50 * u, W - 7.2 * u, 35.2 * u], '#24126b', 4 * u);
}

function drawChain(x, W, H, v) {
  const u = H / 100, l = lay(v.steps.length), top = (l.y + l.size / 2 + 2) * u;
  drawChips(x, u, 3.6 * u, v.chips);
  v.steps.forEach((st, i) => {
    if (!st) return;
    const cx = l.x(i) * u, w = (l.size + l.gap - 1.4) * u;
    if (i) { x.fillStyle = C.sun; const ax = cx - (l.size / 2 + l.gap / 2) * u; x.beginPath(); x.moveTo(ax - 1.5 * u, l.y * u - 2.6 * u); x.lineTo(ax + 1.7 * u, l.y * u); x.lineTo(ax - 1.5 * u, l.y * u + 2.6 * u); x.fill(); }
    x.font = `${5.6 * u}px ${FONT}`;
    const nw = Math.min(w - 9 * u, x.measureText(st.by.name).width), L = cx - (nw + 9 * u) / 2;
    drawFace(x, st.by, L + 3.8 * u, top + 3.8 * u, 3.8 * u);
    put(x, st.by.name, L + 9 * u, top + 3.8 * u, nw + u, 5.6 * u, '#fff', { align: 'left' });
    if (st.votes) {
      if (st.votes.length) drawFaces(x, st.votes, cx - w / 2, top + 8.4 * u, w, (st.crowd ? 6 : 9) * u, 4 * u);
      if (st.pts) put(x, st.pts, cx, top + (st.crowd ? 17 : 20) * u, w, 5.4 * u, '#5ef08f');
      if (st.crowd) put(x, st.crowd, cx, top + 21.4 * u, w, 3.8 * u, '#d9d0ff', { font: BODY, weight: '900' });
    }
  });
  if (v.ask) para(x, v.ask, W / 2, 79 * u, W * 0.9, 9 * u, 7.4 * u, C.sun, { maxLines: 1, min: 30 });
}

function view(s, ctx) {
  const c = s.chain;
  if (!c?.order.length) return { draw: 'blank', key: 'none' };
  const chips = [['📜 Scribble Chain', PURPLE], ...(c.rounds > 1 ? [[`Round ${c.round} of ${c.rounds}`, C.sun]] : [])];
  prepare(s, ctx);
  if (MAKING.includes(s.phase)) return { draw: 'todo', key: `m${c.round}-${c.step}`, prop: 'papers', chips: [...chips, [`Step ${c.step + 1} of ${c.len}`, '#ffffff']], todo: TODO[kindOf(c.step)] };
  const crowd = Object.values(c.crowd), end = s.phase === 'scvote' && c.tallied;
  return {
    draw: 'chain', key: `v${c.round}-${c.showIdx}`, prop: 'papers', chips: [...chips, [`Chain ${c.showIdx + 1} of ${c.order.length}`, '#ffffff'], ...(s.phase === 'scvote' && !end && crowd.length ? [[`👀 ${crowd.length} crowd`, C.B]] : [])],
    ask: s.phase === 'scvote' && !end ? 'Which one is the best? Vote on your phone!' : '',
    steps: Array.from({ length: c.len }, (_, k) => {
      if (s.phase === 'scshow' && k > c.showStep) return null;
      const by = authorOf(c, c.showIdx, k), votes = end ? Object.keys(c.votes).filter((v) => c.votes[v] === k && s.players[v]) : null, n = end ? crowd.filter((q) => q === k).length : 0;
      return { by: s.players[by] ? person(s, ctx, by) : { name: '?', color: '#888888', face: null }, votes: votes?.map((v) => person(s, ctx, v)), pts: votes?.length ? `+${votes.length * POINTS.vote}` : '', crowd: n ? `👀 ${n} crowd` : '' };
    })
  };
}

function list(s, ctx) {
  const c = s.chain;
  if (!c?.order.length) return [];
  if (MAKING.includes(s.phase)) return pile(s, ctx, c.done, `m${c.round}-${c.step}`, [6, 52, 164.9, 31.4], s.phase === 'scdraw' ? '🎨' : '📝');
  const l = lay(c.len), data = ctx.drawings?.key === c.path ? ctx.drawings.value : null, end = s.phase === 'scvote' && c.tallied;
  const n = (k) => Object.values(c.votes).filter((v) => v === k).length, best = end ? Math.max(1, ...Array.from({ length: c.len }, (_, k) => n(k))) : 0;
  return Array.from({ length: c.len }, (_, k) => {
    const id = key(c.showIdx, k), win = end && n(k) === best, now = s.phase === 'scshow' && k === c.showStep;
    return {
      id: `${c.round}-${id}`, hide: s.phase === 'scshow' && k > c.showStep, at: [l.x(k), l.y, l.size, l.size], fill: win ? '#ffe9a3' : '#ffffff', z: now || win ? 0.35 : 0, glow: end && !win ? 0.62 : 1, tilt: (k % 2 ? 0.02 : -0.02), bob: win,
      v: kindOf(k) === 'draw' ? drawing(data?.[id]) : { text: c.texts[id] || '' }
    };
  });
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.scribble, pages: { todo: drawTodo, chain: drawChain }, props: { papers: sheets(list)(w, h) } });

export const podiums = (s) => booths(s, (uid) => {
  const c = s.chain, mine = membersOf(s, uid);
  if (!c) return {};
  if (MAKING.includes(s.phase)) return { status: progress(s, uid, (p) => c.done[p], s.phase === 'scdraw' ? '🎨 drawing…' : '✍️ writing…', '✅ done!') };
  if (s.phase === 'scshow') { const by = authorOf(c, c.showIdx, c.showStep); return mine.includes(by) ? { lit: true, status: kindOf(c.showStep) === 'draw' ? '🎨 drew this' : '✍️ wrote this' } : {}; }
  if (!c.tallied) return { status: progress(s, uid, (p) => c.votes[p] !== undefined, 'voting…', '✅ voted') };
  const pts = mine.reduce((n, p) => n + (c.gained[p] || 0), 0); // gained: per player
  return pts ? { lit: true, status: `⭐ +${pts}`, act: WIN } : {};
});
export const step = (s) => `${s.chain?.showIdx}-${s.chain?.showStep}-${s.chain?.tallied}`;
export const party = (s) => (s.phase === 'scvote' && s.chain?.tallied && Object.keys(s.chain.votes).length ? { key: `scribble-${s.chain.round}-${s.chain.showIdx}`, delay: 0.1, len: 2.2 } : null);
