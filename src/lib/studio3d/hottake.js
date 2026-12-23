// Hot Take on the booth stage: a statement and a meter from 0 to 10. Everyone's face lands on their
// rating, then the big pointer flies to the average. The hottest take gets a chilli (emoter.js).
import { THREE, FONT, BODY, C, TOY, paint, rbox, canvasTex, clamp01, easeOutBack } from './kit.js';
import { bigScreen, put, para, block, drawChips, on } from './screen.js';
import { person, prepare, playersOf, membersOf, progress, drawFace } from './people.js';
import { leaderOf } from './characters.js';
import { STRIPS, HOT_AT, HOT_CHILI_AT } from './strips.js';

const RED = '#e0213a';
const BAR = { x0: 0.085, x1: 0.915, y: 0.605, h: 0.08 }; // the meter, as shares of the screen: 0 and 10 at x0 and x1
const at = (n) => BAR.x0 + (BAR.x1 - BAR.x0) * n / 10;

/* ---------------------------------------------------------------- the big screen */

function drawTake(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, y = 15 * u, h = 24 * u;
  drawChips(x, u, pad, v.chips);
  block(x, [pad, y, W - pad * 2, h], '#ffffff', 4.4 * u);
  para(x, `“${v.text}”`, W / 2, y + h / 2, W - pad * 2 - 8 * u, h - 3 * u, 13 * u, TOY.ink, { maxLines: 2, min: 44, lh: 1.05 });
  // The meter: cold to hot
  const by = BAR.y * H, bh = BAR.h * H, X0 = at(0) * W - 7 * u, X1 = at(10) * W + 7 * u;
  block(x, [X0 - u, by - u, X1 - X0 + 2 * u, bh + 2 * u], TOY.cream, bh / 2 + u);
  const q = x.createLinearGradient(X0, 0, X1, 0);
  [['#3e8bff', 0], ['#22c1c3', 0.25], ['#ffc02e', 0.5], ['#ff7a1a', 0.75], ['#ff2f4e', 1]].forEach(([c, k]) => q.addColorStop(k, c));
  block(x, [X0, by, X1 - X0, bh], q, bh / 2);
  for (let i = 0; i <= 10; i++) put(x, String(i), at(i) * W, by + bh / 2, 9 * u, 6.4 * u, '#ffffff');
  if (!v.stacks) {
    put(x, '🙅 No way', X0 + u, by - 7 * u, 50 * u, 6.4 * u, '#c9bdff', { font: BODY, weight: '900', align: 'left' });
    put(x, 'Totally! 🔥', X1 - u, by - 7 * u, 50 * u, 6.4 * u, '#c9bdff', { font: BODY, weight: '900', align: 'right' });
    return;
  }
  // Faces stand on their number; a tall pile shrinks to fit
  const room = by - u - (y + h) - 2 * u, col = (at(1) - at(0)) * W;
  for (const { n, list } of v.stacks) {
    let r = 0, wide = 1; // as many side by side as makes the faces biggest
    for (const k of [1, 2, 3]) { const q = Math.min(col * 0.47 / k, room / 2, room / (2 + (Math.ceil(list.length / k) - 1) * 1.7)); if (q > r * 1.05) { r = q; wide = k; } }
    list.forEach((p, i) => {
      const row = Math.floor(i / wide), inRow = Math.min(wide, list.length - row * wide), X = at(n) * W + (i % wide - (inRow - 1) / 2) * r * 2, Y = by - 1.6 * u - r - row * r * 1.7;
      drawFace(x, p, X, Y, r, p.hot ? '#ffd23f' : '#ffffff');
      if (p.hot) { x.font = `${r * 1.1}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🌶️', X + r * 0.85, Y - r * 0.6); }
    });
  }
  if (v.crowd !== null) {
    const cx = at(v.crowd) * W, w = 21 * u, X = Math.max(X0 + w / 2, Math.min(X1 - w / 2, cx + (cx > v.avgAt * W ? 1 : -1) * 23 * u));
    block(x, [X - w / 2, by + bh + 3.4 * u, w, 7 * u], '#ff4fa3', 3.5 * u);
    put(x, `👀 crowd ${v.crowd}`, X, by + bh + 6.9 * u, w - 3 * u, 4.4 * u, '#fff', { font: BODY, weight: '900' });
  }
  if (!v.stacks.length && v.empty) put(x, 'Nobody rated it!', W / 2, by - 9 * u, W * 0.8, 9 * u, '#fff');
}

function view(s, { age, ...ctx }) {
  const h = s.hot;
  if (!h) return { draw: 'blank', key: 'none' };
  const v = { draw: 'take', key: `t${h.round}`, prop: 'mark', chips: [['🌶️ Hot take', RED], [`Take ${h.round} of ${h.rounds}`, C.sun]], text: h.text.replace(/\.$/, ''), stacks: null };
  if (s.phase !== 'hreveal') { prepare(s, ctx); return v; }
  const voters = playersOf(s).filter((p) => h.votes[p]), faces = voters.map((p) => person(s, ctx, p));
  const n = Math.floor(clamp01((age - 0.05) / (HOT_AT - 0.2)) * voters.length + 1e-6), by = new Map();
  voters.slice(0, n).forEach((p, i) => { const r = h.votes[p].r; if (!by.has(r)) by.set(r, []); by.get(r).push({ ...faces[i], hot: age >= HOT_CHILI_AT && h.hot === p }); });
  v.stacks = [...by].map(([r, list]) => ({ n: r, list }));
  v.empty = !voters.length;
  v.crowd = age >= HOT_AT ? h.crowdAvg : null;
  v.avgAt = at(h.avg ?? 5);
  return v;
}

/** The pointer under the meter: wonders about while people rate, then flies to the average. */
function markProp(w, h) {
  const group = new THREE.Group(), g = new THREE.Group(), PW = 1.3, PH = 0.56;
  const tex = canvasTex(440, Math.round(440 * PH / PW));
  const mat = paint(TOY.gold), body = rbox(PW, PH, 0.2, 0.2, mat);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 4), mat);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  tip.position.y = PH / 2 + 0.12; tip.rotation.y = Math.PI / 4; tip.scale.z = 0.5; tip.castShadow = true;
  label.position.z = 0.11;
  g.add(body, tip, label);
  group.add(g);
  let text = '', from = 5, cur = 5;
  const y = h / 2 - (BAR.y + BAR.h) * h - 0.38 - PH / 2;
  return {
    group,
    tick({ s, t, age, still, on: here }) {
      const o = s.hot;
      if (!o || !here) return;
      const done = s.phase === 'hreveal' && age >= HOT_AT && o.avg !== null, k = done ? clamp01((age - HOT_AT) / 0.6) : 0;
      if (!done) from = cur = still ? 5 : 5 + Math.sin(t * 0.9) * 3.6 + Math.sin(t * 2.1) * 0.9;
      else cur = from + (o.avg - from) * easeOutBack(k);
      const now = done ? String(o.avg) : '?';
      if (now !== text) {
        text = now;
        mat.color.set(done ? RED : TOY.gold);
        tex.redraw((x, W, H) => put(x, text, W / 2, H / 2, W * 0.8, H * 0.86, on(done ? RED : TOY.gold)));
      }
      g.position.set((at(Math.min(10.2, Math.max(-0.2, cur))) - 0.5) * w, y, 0.14);
      g.scale.setScalar(done ? 1 + Math.sin(k * Math.PI) * 0.35 : 0.86);
      g.rotation.z = done || still ? 0 : Math.cos(t * 0.9) * -0.12;
    }
  };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.hottake, pages: { take: drawTake }, props: { mark: markProp(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

const done = (s, age) => s.phase === 'hreveal' && age >= HOT_AT;

export function podiums(s, { age }) {
  const h = s.hot, lead = leaderOf(s);
  const pts = (uid) => membersOf(s, uid).reduce((n, p) => n + (h.results[p]?.pts || 0), 0), best = h && done(s, age) ? Math.max(0, ...s.unitOrder.map(pts)) : 0;
  return Object.fromEntries(s.unitOrder.map((uid) => {
    const mine = membersOf(s, uid);
    let status = '', lit = false, act = null;
    if (h && s.phase === 'hrate') status = progress(s, uid, (p) => h.votes[p], 'hmm…', '🌡️ rated it!');
    else if (h && done(s, age)) {
      const n = pts(uid), voted = mine.filter((p) => h.votes[p]);
      status = !voted.length ? 'no rating' : mine.length > 1 ? `+${n} together` : `guessed ${h.votes[voted[0]].g}`;
      lit = best > 0 && n === best;
      act = lit ? ['happy', 'cheer'] : n ? null : ['sad', 'sulk'];
    }
    return [uid, { lit, status, act, crown: lead === uid }];
  }));
}

export const step = (s, { age }) => (s.phase === 'hreveal' ? (age >= HOT_AT) + (age >= HOT_CHILI_AT) : 0);
export const acts = (s, { age }) => (s.hot?.hot && s.phase === 'hreveal' && age >= HOT_CHILI_AT ? [{ key: `hot-${s.hot.round}`, who: s.hot.hot, e: '🌶️' }] : []);
export const party = (s, { age }) => (s.hot && done(s, age) && s.hot.avg !== null ? { key: `hot-${s.hot.round}`, delay: 0.3, len: 3 } : null);
