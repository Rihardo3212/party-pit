// Who Knows Who on the booth stage: everyone sends in their secrets, then the big screen asks about one
// player, their face beside the question. Friends who knew melt their heart; if nobody did, the booth floods.
import { BODY, C, TOY } from './kit.js';
import { bigScreen, drawQuestion, put, block, drawChips } from './screen.js';
import { mailProp } from './props.js';
import { person, prepare, playersOf, membersOf, progress, colorOf, nameOf, drawFace } from './people.js';
import { leaderOf } from './characters.js';
import { STRIPS } from './strips.js';
import { promptOf } from '../../engine/know.js';

const VIOLET = '#8b5cf6';

/* ---------------------------------------------------------------- the big screen */

function drawAsk(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, y = 15 * u, h = 35 * u, n = v.asks.length, lh = (h - 16 * u) / Math.max(2, n);
  drawChips(x, u, pad, v.chips);
  block(x, [pad, y, W - pad * 2, h], '#ffffff', 4.4 * u);
  put(x, 'Tell us about yourself!', W / 2, y + 8 * u, W * 0.86, 10.5 * u, TOY.ink);
  v.asks.forEach((q, i) => put(x, q, W / 2, y + 14.5 * u + lh * (i + 0.5) + (n < 2 ? lh / 2 : 0), W * 0.86, Math.min(7 * u, lh * 0.86), '#6a56b8', { font: BODY, weight: '900' }));
}
const drawAbout = (x, W, H, v) => drawQuestion(x, W, H, { ...v, beside: (c, cx, cy, r) => drawFace(c, v.who, cx, cy, r, v.who.color) });

function view(s, ctx) {
  const k = s.know;
  if (!k) return { draw: 'blank', key: 'none' };
  const chips = [['🤝 Who knows who?', VIOLET]];
  if (s.phase === 'kwrite') { prepare(s, ctx); return { draw: 'ask', key: 'ask', prop: 'mail', chips, asks: k.prompts.map((_, i) => promptOf(s, i)?.me || '') }; }
  const who = person(s, ctx, k.subject), reveal = s.phase === 'kreveal';
  return {
    draw: 'about', key: `q${k.idx}`, chips: [...chips, [`Question ${k.idx + 1} of ${k.queue.length}`, C.sun]], who,
    q: (promptOf(s, k.slot)?.q || '').replace('{name}', who.name),
    options: k.options.map((text, i) => ({
      text, state: !reveal ? '' : i === k.correct ? 'correct' : 'faded',
      tags: reveal ? playersOf(s).filter((p) => k.picks[p] === i).map((p) => ({ name: nameOf(s, p), color: colorOf(s, p) })) : []
    }))
  };
}

const mail = mailProp({
  round: (s) => (s.know ? 1 : null), seal: '🤫', stamp: 'ABOUT ME',
  list: (s) => playersOf(s).map((p) => ({ id: p, booth: s.players[p].unit, name: nameOf(s, p), color: colorOf(s, p) })), sent: (s, p) => !!s.know.answers[p]
});

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.know, pages: { ask: drawAsk, about: drawAbout }, props: { mail: mail() } });

/* ---------------------------------------------------------------- booths & big moments */

const knewIt = (k) => Object.keys(k.picks).filter((p) => k.picks[p] === k.correct);

export function podiums(s) {
  const k = s.know, lead = leaderOf(s);
  return Object.fromEntries(s.unitOrder.map((uid) => {
    const mine = membersOf(s, uid), others = mine.filter((p) => p !== k?.subject), about = mine.includes(k?.subject);
    let status = '', lit = false, act = null;
    if (k && s.phase === 'kwrite') status = progress(s, uid, (p) => k.answers[p], 'writing…', '🤫 sent!');
    else if (k && s.phase === 'kguess') {
      lit = about;
      const n = others.filter((p) => k.picks[p] !== undefined).length;
      status = !others.length ? 'that’s me! 🤫' : others.length > 1 ? `${n} of ${others.length} in` : n ? '🔒 locked in' : 'hmm…';
    } else if (k) {
      const ok = others.filter((p) => k.picks[p] === k.correct).length, any = others.some((p) => k.picks[p] !== undefined);
      if (about) { lit = true; const n = knewIt(k).length; status = n ? `💜 ${n} knew!` : 'nobody knew…'; act = n ? ['happy', 'cheer'] : ['sad', 'sulk']; }
      else { status = ok ? (mine.length > 1 ? `✅ ${ok} knew it!` : '✅ knew it!') : any ? 'no idea!' : 'no answer'; act = ok ? ['happy', 'cheer'] : ['sad', 'sulk']; }
    }
    return [uid, { lit, status, act, crown: lead === uid }];
  }));
}

export const acts = (s) => (s.know && s.phase === 'kreveal' ? [{ key: `know-${s.know.idx}`, who: s.know.subject, e: knewIt(s.know).length ? '😍' : '😭' }] : []);
export const party = (s) => (s.know && s.phase === 'kreveal' && knewIt(s.know).length ? { key: `know-${s.know.idx}`, delay: 0.1, len: 2.8 } : null);
