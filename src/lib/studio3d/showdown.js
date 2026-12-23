// Showdown on the booth stage: the category wheel, cards for "last place picks" and the bets, the
// questions, and the final, where the two finalists collect stars on the roofs of their booths.
import { C } from './kit.js';
import { bigScreen } from './screen.js';
import { wheelProp } from './wheel.js';
import { STRIPS, LANDED, backers } from './strips.js';
import { T, BETS, POINTS, WHEEL, catById } from '../../engine/showdown.js';

const FINAL = new Set(['sdback', 'sdfq', 'sdfreveal', 'sdfwin']);
const BET_COLORS = { 1: '#16a34a', 2: '#f97316', 3: '#e11d48' };
const finalists = (sd) => (sd?.final ? [sd.final.a, sd.final.b] : []);
const playersOf = (s, uid) => Object.keys(s.players || {}).filter((pid) => s.players[pid]?.unit === uid);
const colorOf = (s, pid) => (s.teamMode ? s.units[s.players[pid]?.unit]?.color : s.players[pid]?.color) || '#888888';
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/* ---------------------------------------------------------------- the big screen */

function view(s, { now }) {
  const sd = s.sd, ph = s.phase, f = sd?.final;
  if (!sd) return { draw: 'blank', key: 'none' };
  const cat = catById(sd.cat);
  const U = (id) => ({ name: s.units[id]?.name || '?', color: s.units[id]?.color || '#888888' });
  const round = [`Question ${sd.round} of ${sd.rounds}`, C.sun];
  if (ph === 'sdspin') {
    return {
      draw: 'spin', key: `spin${sd.round}`, prop: 'wheel',
      cat: cat && now >= sd.until - LANDED ? { icon: cat.icon, name: cat.name, color: cat.color } : null,
      title: `Question ${sd.round}`, sub: `of ${sd.rounds}, then the final`
    };
  }
  if (ph === 'sdchoose') {
    return { draw: 'cards', key: `pick${sd.round}`, chips: [round], title: 'Last place picks!', sub: `${U(sd.chooser).name} ${s.teamMode ? 'choose' : 'chooses'} the category`, cards: sd.options.map(catById).filter(Boolean).map((k) => ({ icon: k.icon, title: k.name, color: k.color })) };
  }
  if (ph === 'sdbet' && cat) {
    return {
      draw: 'cards', key: `bet${sd.round}`, chips: [[`${cat.icon} ${cat.name}`, cat.color], round], title: 'Place your bets!', sub: 'How sure are you? A right answer is worth your bet × 500',
      cards: Object.entries(BETS).map(([k, b]) => ({ icon: b.icon, title: `${b.label} ×${k}`, sub: b.lose ? `wrong = −${b.lose}` : 'no risk', color: BET_COLORS[k] }))
    };
  }
  if (ph === 'sdback' && f) {
    return { draw: 'versus', key: 'versus', title: 'The Final Showdown', a: U(f.a), b: U(f.b), sub: backers(s) ? `Everyone else: back a finalist! Right = +${POINTS.back}` : `First to ${POINTS.stars} stars wins` };
  }
  if (ph === 'sdfwin' && f?.winner) {
    const paid = Object.keys(f.paid || {}).length;
    return { draw: 'winner', key: 'winner', title: s.teamMode ? '🏆 Champions! 🏆' : '🏆 Champion! 🏆', ...U(f.winner), sub: `+${POINTS.win} for the win${paid ? ` · ${paid} backer${paid > 1 ? 's' : ''} +${POINTS.back}` : ''}` };
  }
  if (!sd.question) return { draw: 'blank', key: 'none' };
  const final = FINAL.has(ph), reveal = ph === 'sdreveal' || ph === 'sdfreveal';
  const who = Object.keys(sd.answers || {});
  return {
    draw: 'question', key: `${final ? `f${f?.round}` : `q${sd.round}`}`, q: sd.question.q,
    chips: [...(cat ? [[`${cat.icon} ${cat.name}`, cat.color]] : []), final ? [`🏆 The final · question ${f?.round || 1}`, C.sun] : round],
    options: sd.question.options.map((text, i) => ({
      text, state: !reveal || sd.answer == null ? 'plain' : i === sd.answer ? 'correct' : 'faded',
      tags: reveal ? who.filter((p) => sd.answers[p] === i).map((p) => ({ name: s.players[p]?.name || '?', color: colorOf(s, p) })) : []
    }))
  };
}

export const screen = (w, h) => bigScreen(w, h, {
  view, strip: STRIPS.showdown,
  // Round 1 starts with the intro: the wheel waits for it, then spins
  props: { wheel: wheelProp(WHEEL, '⚔️', ({ sd }) => sd?.spin && { to: sd.spin.to, turns: sd.spin.turns, start: sd.until - T.spin, duration: T.spin - 400 }) }
});

/* ---------------------------------------------------------------- booths & big moments */

/** Each booth: lit or not, its caption, the crown, and in the final the finalists' stars. */
export function podiums(s) {
  const sd = s.sd, ph = s.phase, f = sd?.final;
  const fin = finalists(sd);
  const out = {};
  const top = Math.max(...s.unitOrder.map((u) => s.units[u].score || 0));
  const leaders = s.unitOrder.filter((u) => (s.units[u].score || 0) === top && top > 0);
  for (const uid of s.unitOrder) {
    let status = '', color = '#ffffff', lit = false;
    const members = playersOf(s, uid);
    const answered = members.filter((pid) => sd?.answers?.[pid] !== undefined).length;
    const lock = () => {
      if (members.length > 1) return answered ? [`${answered}/${members.length} in`, answered === members.length ? '#5ef08f' : '#ffffff'] : ['thinking…', '#ffffff'];
      return answered ? ['🔒 locked in', '#5ef08f'] : ['thinking…', '#ffffff'];
    };
    // Everyone else in the final: who they back
    const backing = () => {
      const picks = [...new Set(members.map((pid) => f?.backs?.[pid]).filter(Boolean))];
      if (picks.length === 1) return [`📣 backs ${s.units[picks[0]]?.name || '?'}`, '#ffd23f'];
      if (picks.length > 1) return ['📣 split vote', '#ffd23f'];
      return [ph === 'sdback' ? 'picking a side…' : '', 'rgba(255,255,255,0.7)'];
    };
    if (!sd) { /* nothing yet */ } else if (ph === 'sdchoose') {
      if (uid === sd.chooser) { status = '🫵 picking…'; color = '#ffd23f'; lit = true; }
    } else if (ph === 'sdbet') {
      [status, color] = sd.bets?.[uid] ? ['🔒 bet placed', '#5ef08f'] : ['🤔 betting…', '#ffffff'];
    } else if (ph === 'sdq') {
      const b = sd.bets?.[uid] || 1;
      status = `${BETS[b].icon}×${b} · ${members.length > 1 ? `${answered}/${members.length} in` : answered ? '🔒 in' : 'thinking'}`;
      if (answered === members.length) color = '#5ef08f';
    } else if (ph === 'sdreveal') {
      const r = sd.results?.[uid];
      if (r?.right) { status = `✅ ${signed(r.pts + (r.bonus || 0))}${r.bonus ? ' 🔥' : ''}`; color = '#5ef08f'; lit = true; }
      else if (r) { status = !answered ? 'no answer' : r.pts < 0 ? `❌ ${signed(r.pts)}` : '❌ wrong'; color = '#ff8a9a'; }
    } else if (fin.includes(uid)) {
      if (ph === 'sdback') { status = '⚔️ finalist'; color = '#ffd23f'; lit = true; }
      else if (ph === 'sdfq') [status, color] = lock();
      else if (ph === 'sdfreveal') {
        const right = members.some((pid) => sd.answers?.[pid] === sd.answer);
        if (f.point === uid) { status = '⭐ star!'; color = '#ffd23f'; lit = true; }
        else if (right) { status = '✅ too slow'; color = '#ffffff'; }
        else { status = answered ? '❌ wrong' : 'no answer'; color = '#ff8a9a'; }
      } else if (ph === 'sdfwin') {
        if (f.winner === uid) { status = `🏆 +${POINTS.win}`; color = '#ffd23f'; lit = true; }
        else { status = 'so close!'; color = '#ffffff'; }
      }
    } else if (FINAL.has(ph)) {
      if (ph === 'sdfwin') {
        const won = members.filter((pid) => f?.paid?.[pid]).length;
        [status, color] = won ? [`✅ backed +${POINTS.back}`, '#5ef08f'] : backing();
      } else [status, color] = backing();
    }
    const crown = ph === 'sdfwin' ? f?.winner === uid : !FINAL.has(ph) && leaders.length === 1 && leaders[0] === uid;
    // In the final everyone but the two finalists sits in the dark
    const inIt = fin.includes(uid), dim = FINAL.has(ph) && !inIt;
    out[uid] = { lit, out: dim, status, statusColor: color, crown, stars: FINAL.has(ph) && inIt ? { n: f.stars?.[uid] || 0, max: POINTS.stars } : null };
  }
  return out;
}

export function party(s) {
  const sd = s.sd, f = sd?.final;
  if (s.phase === 'sdreveal' && Object.values(sd?.results || {}).some((r) => r.right)) return { key: `r-${sd.round}`, delay: 0.35, len: 3 };
  if (s.phase === 'sdfreveal' && f?.point) return { key: `f-${f.round}`, delay: 0.35, len: 2.4 };
  if (s.phase === 'sdfwin' && f?.winner) return { key: 'win', delay: 0.4, len: 8, again: 2.6 };
  return null;
}

/** On the spot: whoever is picking, and the champion. */
export const spotlight = (s) => s.phase === 'sdchoose' || s.phase === 'sdfwin';
