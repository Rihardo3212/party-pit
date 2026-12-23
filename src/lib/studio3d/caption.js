// Caption Clash on the booth stage: a framed photo (every other round with two players standing in it),
// and two captions on big cards that fight for the votes.
import { THREE, FONT, BODY, C, TOY } from './kit.js';
import { bigScreen, put, para, block, on, drawChips } from './screen.js';
import { photoProp } from './photos.js';
import { cardsProp } from './cards.js';
import { person, prepare, progress, playersOf, drawFace, drawFaces, booths, WIN } from './people.js';
import { charsOf, toyMii } from './characters.js';
import { isChar } from '../character.js';
import { STRIPS } from './strips.js';
import { photoUrl } from '../../engine/pindrop.js';

const PINK = '#ec4899', AB = ['#ff4757', '#3e8bff'], BIG = [57.4, 50.6, 104, 67], SMALL = [34.6, 34.9, 60, 60 * 67 / 104], RIGHT = 113.2; // u

function drawScene(x, W, H, v) {
  const u = H / 100, small = { font: BODY, weight: '900' };
  drawChips(x, u, 3.6 * u, v.chips);
  if (v.write) {
    const w = W - (RIGHT + 3.6) * u, cx = RIGHT * u + w / 2;
    block(x, [RIGHT * u, 15.4 * u, w, 36 * u], '#ffffff', 4 * u);
    para(x, v.prompt, cx, 33.4 * u, w - 6 * u, 32 * u, 8.4 * u, TOY.ink, { maxLines: 5, min: 32, lh: 1.06 });
    block(x, [RIGHT * u, 53.8 * u, w, 27.6 * u], PINK, 4 * u);
    para(x, 'Write the funniest caption!', cx, 67.6 * u, w - 6 * u, 23 * u, 9.6 * u, '#fff', { maxLines: 3, min: 36, lh: 1.04 });
    put(x, v.credit, RIGHT * u + w, 83.8 * u, w, 3 * u, '#a99be8', { ...small, align: 'right' });
    return;
  }
  block(x, [3.6 * u, 57.4 * u, 62 * u, 24 * u], '#ffffff', 3.6 * u);
  para(x, v.prompt, 34.6 * u, 69.4 * u, 57 * u, 21.4 * u, 6.8 * u, TOY.ink, { maxLines: 4, min: 28, lh: 1.06 });
  put(x, v.credit, 3.8 * u, 83.8 * u, 61 * u, 3 * u, '#a99be8', { ...small, align: 'left' });
}

function view(s, ctx) {
  const c = s.cap;
  if (!c?.photo) return { draw: 'blank', key: 'none' };
  prepare(s, ctx);
  const chips = [['📸 Caption Clash', PINK], [`Round ${c.round} of ${c.rounds}`, C.sun]], v = { draw: 'scene', key: `c${c.round}`, prop: 'scene', prompt: c.prompt, credit: `📷 ${c.place} · ${c.credit}` };
  if (s.phase === 'ccwrite') return { ...v, write: true, chips };
  return { ...v, chips: [...chips, [`Battle ${c.idx + 1} of ${c.total}`, '#ffffff'], ...(s.phase === 'ccvote' && c.crowdCount ? [[`👀 ${c.crowdCount} crowd`, C.B]] : [])] };
}

/** The two captions. */
function list(s, ctx) {
  const c = s.cap;
  if (s.phase === 'ccwrite' || !c?.pair.length) return [];
  const end = s.phase === 'ccreveal';
  return c.pair.map((p, i) => {
    const win = end && c.winner === p.id, lose = end && c.winner !== 'tie' && !win, pid = c.authors[p.id], by = end && s.players[pid] ? pid : null;
    return {
      id: `${c.round}-${c.idx}-${p.id}`, at: [121.2, i ? 68.6 : 32.4, 104, 33], wait: 0.25 + i * 0.35, z: win ? 0.35 : 0, glow: lose ? 0.6 : 1, tilt: i ? -0.012 : 0.012, bob: win, fill: win ? C.sun : TOY.cream, flip: end ? 1 : 0,
      v: { i, text: p.text, end, by: by ? person(s, ctx, by) : null, pts: by && c.gained[by] ? `+${c.gained[by]}` : '', votes: end ? playersOf(s).filter((q) => c.votes[q] === p.id).map((q) => person(s, ctx, q)) : [], crowd: end ? Object.values(c.crowd).filter((q) => q === p.id).length : 0 }
    };
  });
}
function drawCaption(x, W, H, v, u) {
  block(x, [2 * u, 2 * u, 15 * u, H - 4 * u], AB[v.i], 3 * u);
  put(x, 'AB'[v.i], 9.5 * u, H / 2, 13 * u, 13 * u, '#fff');
  const L = 20 * u, w = W - L - 3 * u, foot = v.end ? 10.6 * u : 0;
  para(x, `“${v.text}”`, L + w / 2, (H - foot) / 2 + (v.end ? 0.8 * u : 0), w, H - foot - 3 * u, (v.end ? 8.4 : 10) * u, TOY.ink, { maxLines: 3, min: 34, lh: 1.05 });
  if (!v.end) return;
  const y = H - 6.6 * u, who = v.by || { name: 'House Caption', color: '#6a5aa8', face: null };
  if (v.by) drawFace(x, who, L + 4 * u, y, 4.2 * u, who.color); else put(x, '🏠', L + 4 * u, y, 8 * u, 6.4 * u, TOY.ink);
  x.font = `${5.8 * u}px ${FONT}`;
  const nw = Math.min(30 * u, x.measureText(who.name).width);
  put(x, who.name, L + 9.6 * u, y, 30 * u, 5.8 * u, TOY.ink, { align: 'left' });
  let X = L + 9.6 * u + nw + 2 * u;
  if (v.pts) { block(x, [X, y - 3.6 * u, 13 * u, 7.2 * u], '#16a34a', 3.6 * u); put(x, v.pts, X + 6.5 * u, y, 11 * u, 5 * u, on('#16a34a')); X += 14.6 * u; }
  if (v.crowd) { put(x, `👀${v.crowd}`, W - 3 * u, y, 10 * u, 4.6 * u, '#6a56b8', { font: BODY, weight: '900', align: 'right' }); }
  const vw = W - X - (v.crowd ? 14 : 3) * u;
  if (v.votes.length) drawFaces(x, v.votes, X, y - 4.4 * u, vw, 8.8 * u, 4.2 * u);
}

function sceneProp(w, h) {
  const group = new THREE.Group(), U = h / 100, cards = cardsProp({ list, draw: drawCaption })(w, h);
  const pic = photoProp({ at: (s) => (s.phase === 'ccwrite' ? BIG : SMALL), photo: (s) => ({ url: photoUrl(s.cap.photo) }), base: BIG })(w, h);
  group.add(pic.group, cards.group);
  let key = '', duo = [];
  return {
    group,
    tick(ctx) {
      const { s, t, still, avatars } = ctx, c = s.cap;
      if (!c?.photo) return;
      const pids = c.duo.filter((p) => s.players[p]), now = JSON.stringify([c.round, pids, pids.map((p) => (isChar(avatars?.[p]) ? avatars[p] : p))]);
      if (now !== key) {
        key = now;
        for (const m of duo) { pic.frame.remove(m.holder); m.dispose(); }
        duo = charsOf(pids.map((p) => (isChar(avatars?.[p]) ? avatars[p] : p))).map((ch, i) => {
          const m = toyMii(ch, { side: i ? -1 : 1 });
          m.holder.position.set((i ? 1 : -1) * BIG[2] * U * 0.27, -BIG[3] * U / 2 + 0.02, 0.36);
          m.holder.rotation.y = i ? -0.3 : 0.3;
          m.holder.scale.setScalar(1.05);
          pic.frame.add(m.holder);
          return m;
        });
      }
      duo.forEach((m, i) => m.tick(t, 'happy', s.phase === 'ccreveal' ? 'cheer' : 'wave', i * 1.7, still));
      pic.tick(ctx);
      cards.tick(ctx);
    }
  };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.caption, pages: { scene: drawScene }, props: { scene: sceneProp(w, h) } });

export const podiums = (s) => booths(s, (uid, mine) => {
  const c = s.cap;
  if (!c) return {};
  if (s.phase === 'ccwrite') return { status: progress(s, uid, (p) => c.written[p], '✍️ writing…', '✅ written') };
  if (s.phase === 'ccvote') return { status: progress(s, uid, (p) => c.voted[p], '', '✅ voted') };
  const side = ['a', 'b'].filter((q) => mine.includes(c.authors[q])), pts = mine.reduce((n, p) => n + (c.gained[p] || 0), 0); // gained: per player
  if (side.includes(c.winner)) return { lit: true, status: `🏆 +${pts}`, act: WIN };
  return side.length ? { status: pts ? `✍️ +${pts}` : '✍️ no votes…' } : {};
});
export const party = (s) => (s.phase === 'ccreveal' && s.cap?.winner && s.cap.winner !== 'tie' ? { key: `caption-${s.cap.round}-${s.cap.idx}`, delay: 0.1, len: 2.4 } : null);
