// Who Wrote That? on the booth stage: the answers come in sealed, each one hangs above a line-up of
// suspects, and at the end a big card turns over with the writer's face on it.
import { FONT, BODY, C, TOY } from './kit.js';
import { bigScreen, put, para, block, drawChips } from './screen.js';
import { mailProp, cardProp } from './props.js';
import { person, prepare, playersOf, membersOf, progress, colorOf, nameOf, drawFace, drawName } from './people.js';
import { leaderOf } from './characters.js';
import { STRIPS, WHO_AT } from './strips.js';
import { POINTS } from '../../engine/whowrote.js';

const TEAL = '#14b8a6';
const shown = (s, age) => s.phase === 'wshow' && age >= WHO_AT && !!s.who.author;
const rightOnes = (w) => Object.keys(w.guesses).filter((p) => w.guesses[p] === w.author);

/* ---------------------------------------------------------------- the big screen */

function drawPrompt(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, y = 15 * u, h = 35 * u;
  drawChips(x, u, pad, v.chips);
  block(x, [pad, y, W - pad * 2, h], '#ffffff', 4.4 * u);
  if (!v.answer) { para(x, v.prompt, W / 2, y + h / 2, W - pad * 2 - 8 * u, h - 4 * u, 14.5 * u, TOY.ink, { maxLines: 3, min: 44 }); return; }
  put(x, v.prompt, W / 2, y + 6.4 * u, W - pad * 2 - 10 * u, 6 * u, '#6a56b8', { font: BODY, weight: '900' });
  para(x, `“${v.answer}”`, W / 2, y + 21.6 * u, W - pad * 2 - 8 * u, 23 * u, 13.5 * u, TOY.ink, { font: FONT, maxLines: 2, min: 40, lh: 1.08 });
  // The usual suspects
  const n = v.list?.length || 0, col = Math.min(34 * u, (W - pad * 2) / Math.max(1, n)), r = Math.min(12.4 * u, col * 0.44);
  v.list?.forEach((p, i) => {
    const cx = W / 2 + (i - (n - 1) / 2) * col;
    drawFace(x, p, cx, 66 * u, r);
    drawName(x, p, cx, 82 * u, col - 2 * u, 7 * u);
  });
}

function view(s, ctx) {
  const w = s.who;
  if (!w) return { draw: 'blank', key: 'none' };
  const chips = [['📝 Who wrote that?', TEAL], [`Prompt ${w.round} of ${w.rounds}`, C.sun]];
  if (s.phase === 'wwrite') { prepare(s, ctx); return { draw: 'prompt', key: `w${w.round}`, prop: 'mail', chips, prompt: w.prompt }; }
  chips.push([`Answer ${w.idx + 1} of ${w.total || w.queue.length}`, '#ffffff'], ...(w.crowdCount ? [[`👀 ${w.crowdCount}`, '#ff4fa3']] : []));
  const show = s.phase === 'wshow';
  return {
    draw: 'prompt', key: `${show ? 's' : 'g'}${w.round}-${w.idx}`, prop: show ? 'card' : undefined, chips, prompt: w.prompt, answer: w.text || '…',
    list: show ? null : (w.suspects || []).filter((p) => s.players[p]).map((p) => person(s, ctx, p))
  };
}

const mail = mailProp({
  round: (s) => s.who?.round, seal: '✍️', stamp: 'MY ANSWER',
  list: (s) => playersOf(s).map((p) => ({ id: p, booth: s.players[p].unit, name: nameOf(s, p), color: colorOf(s, p) })), sent: (s, p) => !!s.who.answers[p]
});
const card = cardProp({
  key: (s, { age }) => (s.who && s.phase === 'wshow' ? `${s.who.round}|${s.who.idx}|${shown(s, age)}` : null),
  about(s, ctx) {
    const w = s.who;
    if (!shown(s, ctx.age)) return { wait: true, title: '🥁 And the writer is…', color: TOY.tile };
    const right = rightOnes(w), fooled = Object.keys(w.guesses).length - right.length, crowd = Object.values(w.crowd || {}).filter((p) => p === w.author).length;
    return {
      color: right.length ? '#0f8f82' : '#8b5cf6', title: `It was ${nameOf(s, w.author)}!`, by: [], face: person(s, ctx, w.author),
      label: right.length ? 'Spotted by' : fooled ? `Fooled ${fooled > 1 ? `all ${fooled} of you` : 'you'}! 😈` : 'Nobody guessed!', who: right.map((p) => ({ name: nameOf(s, p), color: colorOf(s, p) })), crowd,
      points: right.length ? POINTS.right : fooled * POINTS.fooled, each: right.length > 1 ? 'each' : right.length ? 'points' : 'for the writer'
    };
  }
});

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.whowrote, pages: { prompt: drawPrompt }, props: { mail: mail(), card: card() } });

/* ---------------------------------------------------------------- booths & big moments */

export function podiums(s, { age }) {
  const w = s.who, lead = leaderOf(s), done = w && shown(s, age), right = done ? rightOnes(w) : [];
  return Object.fromEntries(s.unitOrder.map((uid) => {
    const mine = membersOf(s, uid);
    let status = '', lit = false, act = null;
    if (w && s.phase === 'wwrite') status = progress(s, uid, (p) => w.answers[p], 'writing…', '✉️ answer sent!');
    // While guessing nothing: the one booth that can't guess would give the writer away
    else if (done) {
      const guessed = mine.filter((p) => w.guesses[p]), ok = mine.filter((p) => right.includes(p));
      if (mine.includes(w.author)) { status = mine.length > 1 ? `✍️ ${nameOf(s, w.author)} did!` : '✍️ guilty!'; lit = true; act = Object.keys(w.guesses).length > right.length ? ['happy', 'cheer'] : null; }
      else if (ok.length) { status = mine.length > 1 ? `✅ ${ok.length} got it!` : '✅ got it!'; act = ['happy', 'cheer']; }
      else { status = !guessed.length ? 'no guess' : mine.length > 1 ? 'all fooled!' : `said ${nameOf(s, w.guesses[guessed[0]])}`; act = ['sad', 'sulk']; }
    }
    return [uid, { lit, status, act, crown: lead === uid }];
  }));
}

export const step = (s, { age }) => (s.who ? shown(s, age) : false);

/** The writer laughs at everyone, or can't believe they were seen through. */
export function acts(s, { age }) {
  const w = s.who;
  if (!w || !shown(s, age)) return [];
  const n = Object.keys(w.guesses).length, right = rightOnes(w).length;
  return n && (!right || right === n) ? [{ key: `who-${w.round}-${w.idx}`, who: w.author, e: right ? '😱' : '😂' }] : [];
}
export const party = (s, { age }) => (s.who && shown(s, age) && rightOnes(s.who).length ? { key: `who-${s.who.round}-${s.who.idx}`, delay: 0.2, len: 2.8 } : null);
