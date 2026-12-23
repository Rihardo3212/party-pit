// Clue Ladder on the booth stage: a real ladder whose rungs turn over one by one. The higher up you
// lock in, the more it's worth.
import { BODY, C, TOY, paint, rbox } from './kit.js';
import { bigScreen, put, block, para, drawChips } from './screen.js';
import { cardsProp } from './cards.js';
import { person, prepare, playersOf, booths, drawColumn, WIN, LOSE } from './people.js';
import { STRIPS } from './strips.js';
import { STEPS } from '../../engine/ladder.js';

const SKY = '#0ea5e9';
const RUNG = { x: 55.6, w: 104, h: 12.4, y0: 15.4, gap: 2.1 }; // u

/* ---------------------------------------------------------------- the big screen */

function drawPage(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, L = 111.6 * u;
  drawChips(x, u, pad, v.chips);
  drawColumn(x, u, [L, 15.4 * u, W - pad - L, 70.4 * u], v.options);
}

function view(s, ctx) {
  const l = s.ladder;
  if (!l) return { draw: 'blank', key: 'none' };
  const reveal = s.phase === 'lreveal';
  if (!reveal) prepare(s, ctx);
  return {
    draw: 'ladder', key: `m${l.round}`, prop: 'rungs', chips: [['🪜 Clue Ladder', SKY], [`Mystery ${l.round} of ${l.rounds}`, C.sun], [`❓ ${l.kind}`, '#ffffff']],
    options: l.options.map((text, i) => ({ text, state: !reveal ? '' : i === l.answer ? 'correct' : 'faded', faces: reveal ? playersOf(s).filter((p) => l.picks[p]?.i === i).map((p) => person(s, ctx, p)) : [] }))
  };
}

function drawRung(x, W, H, v, u) {
  const pw = 17 * u, ink = v.now ? TOY.ink : v.open ? TOY.ink : '#b9adf5';
  block(x, [1.4 * u, 1.4 * u, pw, H - 2.8 * u], v.now ? '#ffffff' : v.open ? TOY.gold : 'rgba(255,255,255,0.12)', 2.4 * u);
  put(x, String(v.pts), 1.4 * u + pw / 2, H / 2, pw * 0.86, 7 * u, ink);
  const L = pw + 4 * u;
  if (v.open) para(x, v.text, (L + W - 2 * u) / 2, H / 2, W - L - 3 * u, H - 1.4 * u, 5.4 * u, TOY.ink, { font: BODY, weight: '900', maxLines: 2, min: 30, lh: 1.04 });
  else put(x, `🔒 Clue ${v.n}`, (L + W) / 2, H / 2, W - L, 5.6 * u, ink, { font: BODY, weight: '900' });
}

function list(s) {
  const l = s.ladder, n = l.clues.length, asking = s.phase === 'lclue';
  return STEPS.map((pts, i) => {
    const open = i < n, now = asking && i === n - 1;
    return { id: `${l.round}-${i}`, at: [RUNG.x, RUNG.y0 + RUNG.h / 2 + i * (RUNG.h + RUNG.gap), RUNG.w, RUNG.h], wait: i * 0.08, flip: open, z: now ? 0.22 : 0, glow: !asking && !open ? 0.6 : 1, fill: now ? C.sun : open ? TOY.cream : TOY.tile, v: { pts, n: i + 1, open, now, text: l.clues[i] || '' } };
  });
}

/** The rungs, between two poles. */
function ladderProp(w, h) {
  const p = cardsProp({ list, draw: drawRung })(w, h), U = h / 100;
  for (const x of [RUNG.x - 44, RUNG.x + 44]) {
    const pole = rbox(3 * U, 74 * U, 0.1, 0.05, paint(TOY.gold));
    pole.position.set(x * U - w / 2, h / 2 - 50.6 * U, 0.05);
    p.group.add(pole);
  }
  return p;
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.ladder, pages: { ladder: drawPage }, props: { rungs: ladderProp(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

export function podiums(s) {
  const l = s.ladder;
  return booths(s, (uid, mine) => {
    if (!l) return {};
    const picked = mine.filter((p) => l.picks[p]);
    if (s.phase === 'lclue') return { status: !picked.length ? 'thinking…' : mine.length > 1 ? `🔒 ${picked.length} of ${mine.length} in` : `🔒 for ${STEPS[l.picks[picked[0]].at]}` };
    const lit = l.unitPts[uid]?.pts > 0, right = picked.filter((p) => l.results[p]?.right);
    return { lit, status: !picked.length ? 'no answer' : right.length ? `✅ on clue ${Math.min(...right.map((p) => l.picks[p].at)) + 1}` : `❌ ${mine.length > 1 ? 'nope' : l.options[l.picks[picked[0]].i]}`, act: lit ? WIN : LOSE };
  });
}
export const party = (s) => (s.phase === 'lreveal' && Object.values(s.ladder?.unitPts || {}).some((r) => r.pts > 0) ? { key: `ladder-${s.ladder.round}`, delay: 0.2, len: 3 } : null);
