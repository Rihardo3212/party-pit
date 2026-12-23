// Bid & Name on the booth stage: a real gavel bangs on every bid, then the answers fill the numbered places.
import { THREE, BODY, C, TOY, paint, rbox } from './kit.js';
import { bigScreen, put, para, block, drawChips } from './screen.js';
import { person, prepare, drawFace, drawName, membersOf, booths, WIN, LOSE } from './people.js';
import { STRIPS } from './strips.js';
import { POINTS } from '../../engine/auction.js';

const AMBER = '#f59e0b';

/* ---------------------------------------------------------------- the big screen */

function drawAuction(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, small = { font: BODY, weight: '900' };
  drawChips(x, u, pad, v.chips);
  block(x, [pad, 15 * u, W - pad * 2, 17 * u], '#ffffff', 4.4 * u);
  put(x, v.title, W / 2, 23.6 * u, W - pad * 2 - 6 * u, 11.4 * u, TOY.ink);
  if (v.slots) { // the places to fill, one for each answer that was promised
    const n = v.slots.length, cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), g = (n > 12 ? 1 : 1.7) * u, bottom = v.missed ? 73.6 : 85.2;
    const w = (W - pad * 2 - g * (cols - 1)) / cols, h = Math.min(15 * u, ((bottom - 34.6) * u - g * (rows - 1)) / rows), y0 = 34.6 * u + ((bottom - 34.6) * u - rows * h - (rows - 1) * g) / 2;
    v.slots.forEach((t, i) => {
      const X = pad + (i % cols) * (w + g), Y = y0 + Math.floor(i / cols) * (h + g);
      block(x, [X, Y, w, h], t ? '#16a34a' : TOY.tile, h * 0.26);
      block(x, [X, Y, h, h], t ? '#ffffff' : v.missed ? '#d42d3f' : '#6a5aa8', h * 0.26);
      put(x, t || !v.missed ? String(i + 1) : '✗', X + h / 2, Y + h / 2, h * 0.8, h * 0.6, t ? '#16a34a' : '#fff');
      if (t) put(x, t, X + h + 2 * u, Y + h / 2, w - h - 4 * u, h * (n > 12 ? 0.74 : 0.56), '#fff', { ...small, align: 'left' });
    });
    if (v.missed?.length) para(x, `Also right: ${v.missed.join(', ')}`, W / 2, 80.4 * u, W - pad * 2, 11 * u, 5 * u, '#d9d0ff', { ...small, maxLines: 2, min: 30, lh: 1.06 });
    return;
  }
  const mw = 112 * u, cx = pad + mw / 2;
  block(x, [pad, 34.6 * u, mw, 50.6 * u], v.who ? v.who.color : TOY.tile, 5 * u);
  if (!v.who) {
    para(x, 'How many can you name?', cx, 52 * u, mw * 0.88, 26 * u, 14 * u, '#fff', { maxLines: 2, min: 50, lh: 1.04 });
    put(x, v.hint, cx, 74.6 * u, mw * 0.9, 6.4 * u, C.sun, small);
    return;
  }
  block(x, [pad + 2 * u, 36.6 * u, mw - 4 * u, 46.6 * u], TOY.cream, 3.6 * u);
  drawFace(x, v.who, pad + 22 * u, 56.4 * u, 15.6 * u, v.who.color);
  drawName(x, v.who, pad + 22 * u, 76.6 * u, 36 * u, 8.6 * u);
  put(x, String(v.bid), pad + 76 * u, 55.4 * u, 60 * u, 44 * u, AMBER);
  put(x, v.gavel, pad + 76 * u, 77 * u, 66 * u, 7.4 * u, TOY.ink);
}

function view(s, ctx) {
  const a = s.auc;
  if (!a?.title) return { draw: 'blank', key: 'none' };
  const v = { draw: 'auction', key: `a${a.round}${s.phase === 'aubid' ? 'b' : ''}`, title: `${a.icon} Name… ${a.title}`, chips: [['🔨 Bid & Name', AMBER], [`Auction ${a.round} of ${a.rounds}`, C.sun]] };
  const u = s.units[a.bidder], pid = u && (a.by && s.players[a.by]?.unit === a.bidder ? a.by : membersOf(s, a.bidder)[0]);
  if (s.phase === 'aubid') {
    prepare(s, ctx);
    const left = (a.until - ctx.now) / 1000;
    return { ...v, prop: 'gavel', bid: a.bid, who: u ? { ...person(s, ctx, pid), name: u.name } : null, gavel: left <= 2 ? 'Going twice…' : left <= 4 ? 'Going once…' : 'Highest bid!', hint: `At least ${a.minBid} · win +${POINTS.baseWin} and +${POINTS.perItem} each` };
  }
  if (u) v.chips.push([`${u.name} promised ${a.bid}`, u.color]);
  return { ...v, slots: Array.from({ length: Math.max(a.bid, a.found.length) }, (_, i) => a.found[i]?.text || ''), missed: s.phase === 'aureveal' ? a.missed : null };
}

function gavelProp(w, h) {
  const group = new THREE.Group(), arm = new THREE.Group(), U = h / 100, wood = paint('#b4622a'), dark = paint('#8a4518'), gold = paint(TOY.gold);
  const tube = (r, len, mat, x = 0, y = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 40), mat); m.position.set(x, y, 0); m.castShadow = true; return m; };
  // The arm turns round its hand (right), the head hangs at the other end
  const handle = tube(0.11, 2.1, dark, -1.05); handle.rotation.z = Math.PI / 2;
  arm.add(handle, tube(0.42, 1.0, wood, -2.1), tube(0.445, 0.14, gold, -2.1, 0.3), tube(0.445, 0.14, gold, -2.1, -0.3));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), gold); arm.add(knob);
  const pad = new THREE.Group();
  pad.add(rbox(1.7, 0.2, 1.0, 0.09, dark), rbox(1.4, 0.16, 0.84, 0.07, gold));
  pad.children[1].position.y = 0.16;
  pad.position.set(-2.1, -0.74, 0);
  group.add(arm, pad);
  group.position.set(169 * U - w / 2, h / 2 - 66 * U, 0.6);
  group.scale.setScalar(0.88);
  group.rotation.y = -0.22;
  /** The arm's angle, d seconds before a hit (after: d < 0): it winds up, bangs, and lifts again. */
  const swing = (d) => { if (d > 0.42) return 0.5; if (d > 0) { const p = 1 - d / 0.42; return p < 0.6 ? 0.5 + p * 0.75 : 0.95 * (1 - (p - 0.6) / 0.4); } return Math.min(0.5, Math.max(0, -d - 0.12) * 1.5); };
  return {
    group,
    tick({ s, t, age, now, still }) {
      const a = s.auc;
      if (!a) return;
      const left = (a.until - now) / 1000, hits = a.bidder ? [0.42 - age, left - 4, left - 2] : [], live = hits.filter((d) => d < 0.42 && d > -0.5);
      const angle = still || !live.length ? 0.5 + (still ? 0 : Math.sin(t * 1.6) * 0.05) : Math.min(...live.map(swing)), bang = still ? 0 : Math.max(0, ...hits.map((d) => (d <= 0 && d > -0.25 ? 1 + d * 4 : 0)));
      arm.rotation.z = -angle;
      pad.scale.set(1 + bang * 0.08, 1 - bang * 0.2, 1 + bang * 0.08);
    }
  };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.auction, pages: { auction: drawAuction }, props: { gavel: gavelProp(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

export const podiums = (s) => booths(s, (uid) => {
  const a = s.auc, mine = a?.bidder === uid, end = s.phase === 'aureveal';
  if (!a) return {};
  if (s.phase === 'aubid') return { lit: mine, out: !!a.passed[uid], status: mine ? `🔨 bids ${a.bid}` : a.passed[uid] ? 'passed' : 'bidding…', act: null };
  if (!mine) return end && !a.won ? { status: `+${POINTS.bluffBonus} 😏`, act: WIN } : {};
  if (end) return { lit: a.won, status: `${a.won ? '✅' : '💥'} ${a.found.length} of ${a.bid}`, act: a.won ? WIN : LOSE };
  return { lit: true, status: `${a.found.length} of ${a.bid}` };
});
export const spotlight = (s) => s.phase === 'auplay';
export const party = (s) => (s.phase === 'aureveal' && s.auc?.won ? { key: `auction-${s.auc.round}`, delay: 0.1, len: 3.4 } : null);
export const acts = (s) => {
  const a = s.auc, who = a && (a.by && s.players[a.by]?.unit === a.bidder ? a.by : membersOf(s, a.bidder)[0]);
  return s.phase === 'aureveal' && !a?.won && who ? [{ key: `auction-${a.round}`, who, e: '😭' }] : [];
};
