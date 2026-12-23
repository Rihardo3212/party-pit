// Blackjack on the booth stage: Ace the robot's cards are real ones that fly in and turn over; everyone's own
// hand lies on the table below.
import { FONT, BODY, C, TOY } from './kit.js';
import { bigScreen, put, block, para, drawChips } from './screen.js';
import { cardsProp } from './cards.js';
import { person, prepare, drawFace, membersOf, playersOf, tiles, booths, WIN, LOSE } from './people.js';
import { STRIPS } from './strips.js';
import { total, isBlackjack, isRed, rankOf, suitOf, DEALER, BETS } from '../../engine/blackjack.js';

const FELT = '#0f7a4d', FELT_DARK = '#0a5c3a', RED = '#d42d3f';
const OUT = { win: 'WIN', blackjack: 'BLACKJACK', push: 'TIE', lose: 'LOSE', bust: 'BUST' };

/* ---------------------------------------------------------------- the big screen */

/** A hand of small cards from the left, overlapping when there are many. */
function drawHand(x, cards, X, Y, maxW, h) {
  const w = h * 0.74, step = Math.min(w * 1.08, cards.length > 1 ? (maxW - w) / (cards.length - 1) : w);
  cards.forEach((c, i) => {
    const L = X + i * step;
    block(x, [L - h * 0.03, Y - h * 0.03, w + h * 0.06, h * 1.06], 'rgba(20,10,60,0.35)', h * 0.15);
    block(x, [L, Y, w, h], '#ffffff', h * 0.13);
    const ink = isRed(c) ? RED : TOY.ink, slim = step < w * 0.7;
    put(x, rankOf(c), L + (slim ? step / 2 : w / 2), Y + h * 0.32, (slim ? step : w) * 0.9, h * 0.5, ink);
    put(x, suitOf(c), L + (slim ? step / 2 : w / 2), Y + h * 0.74, (slim ? step : w) * 0.9, h * 0.44, ink, { font: BODY, weight: '900' });
  });
}

function drawTable(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u;
  drawChips(x, u, pad, v.chips);
  block(x, [pad, 14.6 * u, W - pad * 2, 27 * u], FELT, 5 * u);
  block(x, [pad + 2 * u, 16.6 * u, 28 * u, 23 * u], FELT_DARK, 4 * u);
  x.font = `${14 * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(DEALER.icon, pad + 16 * u, 25.8 * u);
  put(x, `${DEALER.name}, the dealer`, pad + 16 * u, 36 * u, 25 * u, 4.6 * u, '#fff', { font: BODY, weight: '900' });
  if (v.ask) para(x, v.ask, (W + pad + 30 * u) / 2, 28 * u, W - pad * 2 - 40 * u, 22 * u, 10 * u, '#fff', { maxLines: 2, min: 40, lh: 1.06 });
  if (v.dealt) {
    block(x, [W - pad - 30 * u, 19.6 * u, 28 * u, 17 * u], v.dealtBad ? RED : TOY.cream, 5 * u);
    put(x, v.dealt, W - pad - 16 * u, 28.2 * u, 25 * u, 12 * u, v.dealtBad ? '#fff' : TOY.ink);
  }
  tiles(v.seats.length, 43.4, 85.4, W / u).forEach((r, i) => {
    let [X, Y, w, h] = r.map((n) => n * u);
    const p = v.seats[i], good = p.tone === 'good', bad = p.tone === 'bad', ink = good ? TOY.ink : '#fff';
    if (h > 22 * u) { Y += (h - 22 * u) / 2; h = 22 * u; }
    x.globalAlpha = bad ? 0.62 : 1;
    block(x, [X, Y, w, h], good ? C.sun : TOY.tile, h * 0.22);
    const many = v.seats.length > 8, fr = h * 0.36, L = X + fr * 2 + h * 0.18, tw = Math.min(w * 0.3, h * 1.5), mw = X + w - L - tw - 2 * u;
    drawFace(x, p, X + fr + h * 0.09, Y + h / 2, fr, p.color);
    put(x, p.bet && !many ? `${p.name} · 🪙${p.bet}` : p.name, L, Y + h * (many ? 0.23 : 0.2), mw, h * (many ? 0.34 : 0.22), good ? TOY.ink : '#d9d0ff', { align: 'left' });
    if (p.cards.length) drawHand(x, p.cards, L, Y + h * (many ? 0.45 : 0.36), mw, h * (many ? 0.48 : 0.54));
    else put(x, p.note, L, Y + h * 0.62, mw, h * 0.28, '#fff', { font: BODY, weight: '900', align: 'left' });
    const mid = X + w - tw / 2 - 1.4 * u;
    if (p.sum) put(x, p.sum, mid, Y + h * (p.pts ? 0.34 : 0.5), tw, h * (p.pts ? 0.3 : 0.42), ink);
    if (p.pts) put(x, p.pts, mid, Y + h * 0.7, tw, h * 0.34, good ? '#16803c' : ink);
    x.globalAlpha = 1;
  });
}

function view(s, ctx) {
  const b = s.bj;
  if (!b) return { draw: 'blank', key: 'none' };
  const bet = s.phase === 'bjbet', end = s.phase === 'bjresult', up = b.dealer.slice(0, b.shown), d = total(up);
  if (bet) prepare(s, ctx);
  const seats = playersOf(s).filter((p) => !s.players[p].away || b.hands[p]).map((p) => {
    const h = b.hands[p], cards = h && h.cards?.[0] !== '?' ? h.cards : [], t = total(cards), pts = b.points[p] || 0, out = end ? h?.out : null;
    return {
      ...person(s, ctx, p), bet: h?.bet || 0, cards, note: h?.bet ? '✅ bet is in' : bet ? '🤔 betting…' : '',
      sum: !cards.length ? '' : out ? OUT[out] : t > 21 ? 'BUST' : isBlackjack(cards) ? '21!' : `${t}${h.done && s.phase === 'bjplay' ? ' ✋' : ''}`,
      pts: out && pts ? (pts > 0 ? `+${pts}` : `−${-pts}`) : '', tone: out === 'win' || out === 'blackjack' ? 'good' : t > 21 || out === 'lose' ? 'bad' : ''
    };
  });
  return {
    draw: 'table', key: `h${b.round}`, prop: 'cards', seats, ask: bet ? `Bet ${BETS.slice(0, -1).join(', ')} or ${BETS.at(-1)}!` : '',
    dealt: bet || !up.length ? '' : b.shown < 2 ? `${d} + ?` : d > 21 ? 'BUST!' : isBlackjack(b.dealer) ? '21!' : String(d), dealtBad: d > 21,
    chips: [['🃏 Blackjack', FELT], [`Hand ${b.round} of ${b.rounds}`, C.sun], ...(bet ? [] : [['Beat the dealer!', '#ffffff']])]
  };
}

/** The dealer's cards. */
function list(s) {
  const b = s.bj;
  if (!b || s.phase === 'bjbet') return [];
  const n = b.dealer.length, step = Math.min(18, 86 / n), x0 = 87 - (n - 1) * step / 2;
  return b.dealer.map((c, i) => {
    const open = i < b.shown && c !== '?';
    return { id: `d${b.round}-${i}`, at: [x0 + i * step, 28.1, 16, 23], z: i * 0.03, wait: 0.2 + Math.min(i, 1) * 0.25, tilt: (i % 2 ? 0.03 : -0.03), flip: open, fill: open ? '#ffffff' : '#7c5cff', v: { c: open ? c : '' } };
  });
}
function drawCard(x, W, H, { c }) {
  if (!c) { // its back
    x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = W * 0.035; x.beginPath(); x.roundRect(W * 0.09, W * 0.09, W * 0.82, H - W * 0.18, W * 0.08); x.stroke();
    put(x, '?', W / 2, H / 2, W, H * 0.5, '#ffffff');
    return;
  }
  const ink = isRed(c) ? RED : TOY.ink;
  put(x, rankOf(c), W / 2, H * 0.31, W * 0.86, H * 0.46, ink);
  put(x, suitOf(c), W / 2, H * 0.73, W * 0.86, H * 0.42, ink, { font: BODY, weight: '900' });
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.blackjack, pages: { table: drawTable }, props: { cards: cardsProp({ list, draw: drawCard })(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

export const podiums = (s) => booths(s, (uid) => {
  const b = s.bj, mine = b ? membersOf(s, uid) : [], hands = mine.map((p) => b.hands[p]).filter((h) => h?.cards && h.cards[0] !== '?');
  if (!b) return {};
  if (s.phase === 'bjbet') { const n = mine.filter((p) => b.hands[p]?.bet).length; return { status: n === mine.length && n ? '✅ bet is in' : mine.length > 1 && n ? `${n} of ${mine.length} in` : '🤔 betting…' }; }
  if (!hands.length) return { status: '😴 sits out' };
  if (s.phase === 'bjresult') {
    const h = b.hands[b.best[uid]], pts = b.gained[uid] || 0;
    if (!h) return {};
    return { lit: h.out === 'blackjack' || h.out === 'win', status: `${OUT[h.out] || ''} ${pts > 0 ? `+${pts}` : pts < 0 ? `−${-pts}` : ''}`.trim(), act: h.out === 'win' || h.out === 'blackjack' ? WIN : h.out === 'push' ? null : LOSE };
  }
  const busy = hands.filter((h) => !h.done).length, tops = hands.map((h) => total(h.cards)).filter((t) => t <= 21);
  if (!tops.length) return { out: true, status: '💥 bust!', act: LOSE };
  return { status: s.phase === 'bjplay' && busy ? (hands.length > 1 ? `${busy} still playing` : `has ${tops[0]}…`) : `✋ stands on ${Math.max(...tops)}` };
});
export const party = (s) => (s.phase === 'bjresult' && Object.values(s.bj?.hands || {}).some((h) => h.out === 'win' || h.out === 'blackjack') ? { key: `blackjack-${s.bj.round}`, delay: 0.1, len: 2.8 } : null);
/** Went over 21: that hurts. */
export const acts = (s) => (s.phase === 'bjplay' || s.phase === 'bjdealer' ? playersOf(s).filter((p) => total(s.bj.hands[p]?.cards) > 21).map((who) => ({ key: `bust-${s.bj.round}-${who}`, who, e: '😭' })) : []);
