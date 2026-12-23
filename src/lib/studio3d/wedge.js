// Wedge Rush on the booth stage: the prize wheel in front of the big screen (it lands on the slice
// the game picked, in step with the game clock), the question, and a pie on every booth.
import { C } from './kit.js';
import { bigScreen, lineAnswerAt } from './screen.js';
import { wheelProp } from './wheel.js';
import { puckProp } from './closest.js';
import { STRIPS, LANDED } from './strips.js';
import { WEDGES } from '../../content/wedges.js';
import { T } from '../../engine/wedge.js';

const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : String(n ?? ''));

/* ---------------------------------------------------------------- the big screen */

function view(s, { now, age }) {
  const w = s.wedge;
  if (!w) return { draw: 'blank', key: 'none' };
  const cat = w.spin ? WEDGES[w.spin.to] : null;
  if (s.phase === 'spin' || !w.q || !cat) {
    const landed = cat && now >= w.spin.until - LANDED;
    return {
      draw: 'spin', key: `spin${w.round}`, prop: 'wheel',
      cat: landed ? { icon: cat.icon, name: cat.name, color: cat.color } : null,
      title: `Round ${w.round}`, sub: `First to ${w.need} wedge${w.need > 1 ? 's' : ''} wins`
    };
  }
  const q = w.q, reveal = s.phase === 'wreveal';
  const page = {
    draw: 'question', key: `q${w.round}`, q: q.text,
    chips: [[`${cat.icon} ${cat.name}`, cat.color], [q.type === 'num' ? 'Closest wins' : 'Everyone answers', C.sun]]
  };
  const picked = (test) => s.unitOrder.filter((u) => s.units[u] && w.answers?.[u] && test(w.answers[u]));
  if (q.type !== 'num') {
    return {
      ...page,
      options: q.options.map((text, i) => ({
        text, state: !reveal || q.correctIndex == null ? 'plain' : i === q.correctIndex ? 'correct' : 'faded',
        tags: reveal ? picked((a) => a.i === i).map((u) => ({ name: s.units[u].name, color: s.units[u].color })) : []
      }))
    };
  }
  if (!reveal) return { ...page, prop: 'puck', line: { prompt: `Type a number on your phone${q.unit ? ` (${q.unit})` : ''}` } };
  const rows = picked((a) => typeof a.n === 'number').map((u) => ({ name: s.units[u].name, color: s.units[u].color, n: w.answers[u].n, text: fmt(w.answers[u].n), best: u === w.winner })).sort((a, b) => a.n - b.n);
  return { ...page, line: { rows, dots: [], answer: q.answer, answerText: `✓ ${fmt(q.answer)} ${q.unit || ''}`.trim(), year: !q.unit, shown: Math.min(rows.length, Math.floor((age - 0.15) / 0.35)), done: age >= lineAnswerAt(rows.length) } };
}

export const screen = (w, h) => bigScreen(w, h, {
  view, strip: STRIPS.wedge,
  props: {
    wheel: wheelProp(WEDGES, '⚡', ({ wedge: w }) => w?.spin && { to: w.spin.to, turns: w.spin.turns, start: w.spin.until - T.spin, duration: T.spin - 400 }),
    puck: puckProp(w, h)
  }
});

/* ---------------------------------------------------------------- booths & big moments */

const wedgeCount = (u) => Object.keys(u?.wedges || {}).length;

/** A player's pie, slice by slice, for the disc on their booth. */
export const pieOf = (u) => WEDGES.map((wd) => ({ color: wd.color, on: !!u?.wedges?.[wd.id] }));

/** Each booth: lit or not, its caption, the crown (most wedges), and its pie. */
export function podiums(s) {
  const w = s.wedge, ph = s.phase;
  const out = {};
  const best = Math.max(0, ...s.unitOrder.map((u) => wedgeCount(s.units[u])));
  const tops = s.unitOrder.filter((u) => best > 0 && wedgeCount(s.units[u]) === best);
  const topScore = Math.max(...tops.map((u) => s.units[u].score || 0));
  const leaders = tops.filter((u) => (s.units[u].score || 0) === topScore);
  for (const uid of s.unitOrder) {
    let status = '', color = '#ffffff';
    const a = w?.answers?.[uid], r = w?.results?.[uid];
    if (ph === 'wq') {
      if (a) { status = '🔒 locked in'; color = '#5ef08f'; }
      else if (w?.comeback?.[uid]) { status = '🆘 comeback'; color = '#ffb070'; }
      else status = 'thinking…';
    } else if (ph === 'wreveal' && w?.q) {
      if (w.q.type === 'num') {
        if (a) { status = `${fmt(a.n)} · off ${fmt(r?.dist)}`; color = r?.ok ? '#5ef08f' : '#ffffff'; }
        else { status = 'no answer'; color = '#ff8a9a'; }
      } else if (r?.ok) { status = `✅ +${r.pts}`; color = '#5ef08f'; }
      else { status = a ? '❌ wrong' : 'no answer'; color = '#ff8a9a'; }
      if (uid === w.winner) { status = `🏆 ${status}`; color = '#ffd23f'; }
    } else if (ph === 'spin' && w?.comeback?.[uid]) { status = '🆘 comeback'; color = '#ffb070'; }
    out[uid] = { lit: ph === 'wreveal' && uid === w?.winner, status, statusColor: color, crown: leaders.length === 1 && leaders[0] === uid, pie: pieOf(s.units[uid]) };
  }
  return out;
}

export function party(s) {
  const w = s.wedge;
  if (s.phase === 'wreveal' && w?.winner) {
    const n = w.q?.type === 'num' ? Object.keys(w.answers || {}).length : 0;
    return { key: `round-${w.round}`, delay: n ? lineAnswerAt(n) : 0.35, len: 3.4 };
  }
  return null;
}
