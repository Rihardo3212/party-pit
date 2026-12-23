// What each game says on the strip along the bottom of the big screen: whose pick, buzz now, who
// got it. No 3D in here, so the page can read it out too (StudioLine.svelte).
//   strip(s, now, { since }) → { text, color, tone?, left?, total? }: left/total (ms) make it a
//   countdown; since: seconds since the phase began.
import { T as BOARD } from '../../engine/board.js';
import { T as WEDGE } from '../../engine/wedge.js';
import { T as SHOW, catById } from '../../engine/showdown.js';
import { T as CLOSE, formatNum, questionById } from '../../engine/closest.js';
import { T as FAKE } from '../../engine/fakeout.js';
import { WEDGES } from '../../content/wedges.js';
import { MODES } from '../modes.js';
import { MAX_SOLO } from '../room.js';
import { INTRO_TIME, TEAM_DRAW_TIME } from '../../engine/core.js';
import { AWARDS_AT, placeGroups, placeAt, drumAt, revealAt } from '../awards.js';

const RED = '#ff4757', GREEN = '#16a34a', DIM = '#4a35c4';
const LANDED = 450; // the wheel has stopped this long before the spin's time is up (ms)
const NONE = { text: '', color: DIM };
export const and = (list) => (list.length < 2 ? list[0] || '' : `${list.slice(0, -1).join(', ')} & ${list.at(-1)}`);
const name = (s, uid) => s.units[uid]?.name || '?';
/** A countdown to `until`. from: the clock starts at this moment (it stays full before). */
const timer = (until, total, now, from = 0) => (until ? { left: Math.max(0, until - Math.max(now, from)), total } : {});

function board(s, now) {
  const cur = s.current, fin = s.final, ph = s.phase;
  const unit = (id) => (id ? s.units[id] : null);
  if (ph === 'board' && unit(s.turn)) {
    const u = unit(s.turn);
    return { text: `${s.board?.comeback ? '🆘 Comeback! ' : ''}${u.name} ${s.teamMode ? 'pick' : 'picks'} the next question`, color: u.color };
  }
  if (ph === 'question' && cur) {
    return cur.open ? { text: 'BUZZ NOW!', color: RED, tone: 'go', ...timer(cur.closeAt, BOARD.buzz, now) } : { text: 'Read it… buzzers open soon', color: DIM };
  }
  if (ph === 'answer' && cur) {
    const u = unit(cur.buzzUnit), p = s.players[cur.buzzer];
    return { text: `${p?.name || u?.name || ''}${s.teamMode && u ? ` (${u.name})` : ''} is answering…`, color: u?.color || RED, ...timer(cur.answerUntil, BOARD.answer, now) };
  }
  if (ph === 'reveal' && cur) {
    const w = unit(cur.winner) || (cur.result === 'correct' ? unit(cur.buzzUnit) : null);
    return cur.result === 'correct' && w ? { text: `${w.name} got it! +${cur.value}`, color: GREEN } : { text: `The answer: ${cur.answer}`, color: DIM };
  }
  if (ph === 'finalBet' && fin) return { text: 'Bet on your phones!', color: RED, ...timer(fin.betUntil, BOARD.bet, now) };
  if (ph === 'finalQ' && fin) return { text: 'Answer on your phone!', color: RED, tone: 'go', ...timer(fin.until, BOARD.final, now) };
  if (ph === 'finalReveal' && fin) return fin.revealIdx >= 0 ? { text: `The answer: ${fin.answer}`, color: GREEN } : { text: '🥁 Drumroll please…', color: DIM, tone: 'go' };
  return NONE;
}

function wedge(s, now) {
  const w = s.wedge, cat = w?.spin ? WEDGES[w.spin.to] : null;
  if (!w) return NONE;
  if (s.phase === 'spin') return cat && now >= w.spin.until - LANDED ? { text: `${cat.icon} ${cat.name}!`, color: cat.color } : { text: 'Round and round it goes…', color: DIM };
  if (s.phase === 'wq' && w.q) {
    const back = Object.keys(w.comeback || {}).filter((u) => s.units[u]).map((u) => name(s, u));
    const text = w.q.type === 'num' ? 'Type a number: closest wins!' : 'Everyone answers on their phone!';
    return { text: back.length ? `${text} 🆘 ${and(back)}` : text, color: RED, ...timer(w.until, w.q.type === 'num' ? WEDGE.num : WEDGE.mc, now, w.startAt) };
  }
  if (s.phase === 'wreveal') {
    return w.winner && cat && s.units[w.winner]
      ? { text: `🏆 ${name(s, w.winner)} ${s.teamMode ? 'grab' : 'grabs'} the ${cat.name} wedge! +${w.results?.[w.winner]?.pts || 0}`, color: GREEN }
      : { text: 'Nobody won the wedge this time 😬', color: DIM };
  }
  return NONE;
}

function showdown(s, now) {
  const sd = s.sd, f = sd?.final, ph = s.phase;
  if (!sd) return NONE;
  if (ph === 'sdspin') {
    const cat = catById(sd.cat);
    return cat && now >= sd.until - LANDED ? { text: `${cat.icon} ${cat.name}!`, color: cat.color } : { text: 'Round and round it goes…', color: DIM };
  }
  if (ph === 'sdchoose') return { text: `${name(s, sd.chooser)} ${s.teamMode ? 'pick on their phones' : 'picks on their phone'}!`, color: s.units[sd.chooser]?.color || RED, ...timer(sd.until, SHOW.choose, now) };
  if (ph === 'sdbet') {
    const n = s.unitOrder.filter((u) => sd.bets?.[u]).length;
    return { text: `Bet on your phone! ${n} of ${s.unitOrder.length} in`, color: RED, ...timer(sd.until, SHOW.bet, now) };
  }
  if (ph === 'sdq') return { text: 'Everyone answers on their phone!', color: RED, ...timer(sd.until, SHOW.q, now, sd.startAt) };
  if (ph === 'sdreveal') {
    const won = s.unitOrder.filter((u) => sd.results?.[u]?.right).map((u) => name(s, u));
    return won.length ? { text: `${and(won)} ${won.length === 1 && !s.teamMode ? 'gets' : 'get'} it!`, color: GREEN } : { text: 'Nobody got that one 😬', color: DIM };
  }
  if (ph === 'sdback' && f) return { text: 'Get ready…', color: RED, tone: 'go', ...timer(sd.until, backers(s) ? SHOW.back : SHOW.meet, now) };
  if (ph === 'sdfq') return { text: 'Finalists: fastest right answer wins a star!', color: RED, ...timer(sd.until, SHOW.fq, now, sd.startAt) };
  if (ph === 'sdfreveal' && f) return f.point ? { text: `⭐ Star for ${name(s, f.point)}!`, color: GREEN } : { text: 'No star this time 😬', color: DIM };
  if (ph === 'sdfwin' && f?.winner) {
    const crowd = Object.values(f.crowdBacks || {}).filter((u) => u === f.winner).length;
    return { text: crowd ? `👀 ${crowd} in the crowd called it!` : 'What a final!', color: GREEN };
  }
  return NONE;
}
/** The final: is there anyone who isn't a finalist, to back one? */
export const backers = (s) => Object.values(s.players || {}).some((p) => p.unit && p.unit !== s.sd.final?.a && p.unit !== s.sd.final?.b);

function closest(s, now) {
  const c = s.close, q = c && questionById(c.id);
  if (!q) return NONE;
  if (s.phase === 'cguess') {
    const ids = s.order.filter((p) => s.players[p]?.unit), n = ids.filter((p) => c.guesses?.[p] !== undefined).length;
    return { text: `Guess on your phone! ${n} of ${ids.length} in`, color: RED, ...timer(c.until, CLOSE.guess + CLOSE.intro, now) };
  }
  if (s.phase === 'creveal') {
    const best = Math.max(0, ...Object.values(c.gained || {}));
    const spot = s.order.filter((p) => c.results?.[p]?.spot && s.players[p]).map((p) => s.players[p].name);
    const won = best > 0 ? s.unitOrder.filter((u) => c.gained?.[u] === best).map((u) => name(s, u)) : [];
    if (spot.length && best > 0) return { text: `🎯 SPOT ON! ${and(spot)} +${best}`, color: GREEN };
    if (won.length) return { text: `Closest: ${and(won)} +${best}`, color: GREEN };
    return { text: `${Object.keys(c.guesses || {}).length ? 'Nobody scored' : 'Nobody guessed'}! It was ${formatNum(c.answer, q)} ${c.unit || ''}`.trim(), color: DIM };
  }
  return NONE;
}

function fakeout(s, now) {
  const f = s.fake;
  if (!f) return NONE;
  const sent = (list) => `${s.unitOrder.filter((u) => list[u]).length} of ${s.unitOrder.length} in`;
  if (s.phase === 'lie') return { text: `Write a fake answer on your phone! ${sent(f.lies)}`, color: '#a855f7', ...timer(f.until, FAKE.lie + FAKE.intro, now) };
  if (s.phase === 'pick') return { text: `Which one is the TRUTH? ${sent(f.picks)}`, color: RED, ...timer(f.until, FAKE.pick, now) };
  const o = f.step >= 0 ? f.options.find((x) => x.id === f.order[f.step]) : null;
  if (!o) return { text: 'Let’s see who fooled who…', color: DIM, tone: 'go' };
  // Names while they fit; else how many
  const people = (list) => {
    const all = and(list.map((u) => name(s, u)));
    return list.length > 2 && list.length === s.unitOrder.length ? 'Everyone' : list.length > 1 && all.length > 26 ? `${list.length} ${s.teamMode ? 'teams' : 'players'}` : all;
  };
  const who = people(s.unitOrder.filter((u) => f.picks[u]?.id === o.id));
  if (o.kind === 'truth') return { text: who ? `${who} found the truth: ${o.text}` : `Nobody found the truth: ${o.text}`, color: who ? GREEN : DIM };
  const liars = people((o.authors || []).filter((a) => s.units[a]));
  return { text: o.kind === 'lie' && liars ? `${liars} fooled ${who || 'nobody'}!` : `${who || 'Nobody'} fell for our lie!`, color: o.kind === 'lie' ? RED : '#8b5cf6' };
}

function lobby(s) {
  const mode = MODES[s.settings?.game] || MODES.board, n = s.order.length, vip = s.players[s.vip];
  if (!n) return { text: 'First to join is the VIP 👑', color: RED };
  if (n < mode.min) return { text: `${mode.name} needs at least ${mode.min} players`, color: DIM };
  if (n > MAX_SOLO) {
    const lost = s.order.filter((p) => !s.players[p]?.team).map((p) => s.players[p]?.name).filter(Boolean);
    return lost.length ? { text: `Pick a team: ${lost.length > 4 ? `${lost.slice(0, 3).join(', ')} +${lost.length - 3}` : and(lost)}`, color: RED } : { text: `Team mode! ${vip?.name || 'The VIP'} starts the game`, color: DIM };
  }
  return { text: `${vip?.name || 'The VIP'} picks the game and starts it!`, color: vip?.color || DIM };
}

function intro(s, now) {
  const vip = s.players[s.vip]?.name;
  return { text: vip ? `Starting soon! ${vip} can start right away` : 'Starting soon!', color: (MODES[s.settings?.game] || MODES.board).color, ...timer(s.introUntil, INTRO_TIME, now) };
}

/** The team photos, in seconds since the phase began: each team is up for `each` (flash: when in its turn), then all the photos hang on the wall. */
export function drawPlan(s) {
  const n = s.unitOrder.length, from = 1, all = TEAM_DRAW_TIME / 1000, each = Math.min(2.8, (all - from - 2.6) / Math.max(1, n));
  return { n, from, each, flash: each - 0.95, wall: from + each * n };
}

function teamdraw(s, now, { since = 999, still = false } = {}) {
  const pl = drawPlan(s), i = still ? pl.n : Math.floor((since - pl.from) / pl.each), u = s.units[s.unitOrder[i]];
  if (i < 0) return { text: '📸 Smile for the team photo!', color: '#2f8cff' };
  if (i < pl.n && u) return { text: `📸 ${and((u.members || []).map((p) => s.players[p]?.name).filter(Boolean))}`, color: u.color };
  const done = s.unitOrder.filter((id) => s.teamReady?.[id]).length;
  return { text: `Tap “We're ready!” on your phone${done ? ` · ${done} of ${pl.n} ready` : ''}`, color: '#2f8cff', ...timer(s.drawUntil, still ? TEAM_DRAW_TIME : TEAM_DRAW_TIME - pl.wall * 1000, now) };
}

/* ---------- the results: who is revealed when (seconds since the end screen came up) ---------- */

export const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');

/**
 * groups: [{ place, ids }] best first. top: the places still a secret at the drum roll (1st and 2nd),
 * announced as the last ones left at `two`, when the 2D end screen shows 2nd place.
 */
export function endPlan(s) {
  const groups = placeGroups(s), n = groups.length, win = revealAt(s) / 1000;
  const at = groups.map((_, i) => (i < 2 ? win : placeAt(n - 1 - i) / 1000)), i = (id) => groups.findIndex((g) => g.ids.includes(id));
  return {
    groups, win, drum: drumAt(s) / 1000, awards: AWARDS_AT(s) / 1000,
    two: n > 1 ? placeAt(n - 2) / 1000 : 0,
    top: s.unitOrder.filter((id) => i(id) === 0 || i(id) === 1), // in booth order: naming them gives nothing away
    placeOf: (id) => groups[i(id)]?.place,
    shownAt: (id) => at[i(id)] ?? 0
  };
}

function end(s, now, { since = 999 } = {}) {
  if (!s.results) return NONE;
  const pl = endPlan(s), w = s.results.winners || [], u = s.units[w[0]];
  if (since < pl.drum) {
    const shown = pl.groups.slice(2).filter((g) => since >= pl.shownAt(g.ids[0]))[0];
    return shown && since < pl.two ? { text: `${ordinal(shown.place)} place: ${and(shown.ids.map((id) => name(s, id)))}`, color: s.units[shown.ids[0]]?.color || DIM } : { text: pl.top.length > 1 && since >= pl.two ? 'Who takes it?' : 'Let’s see how you did…', color: DIM };
  }
  if (since < pl.win) return { text: '🥁 Drumroll please…', color: RED, tone: 'go' };
  if (since < pl.awards + 3) return { text: w.length > 1 ? `${and(w.map((id) => name(s, id)))} share the win!` : `🎉 Congratulations, ${name(s, w[0])}! 🎉`, color: w.length > 1 ? '#7c4dff' : u?.color || GREEN };
  // Then what's next, and from the second game on, who has won how often tonight
  const night = (s.night?.games >= 2 ? s.order.filter((p) => s.night.wins?.[p] && s.players[p]) : []).sort((a, b) => s.night.wins[b] - s.night.wins[a]).slice(0, 4);
  if (night.length && Math.floor((since - pl.awards - 3) / 6) % 2 === 0) return { text: `🌙 Wins tonight: ${night.map((p) => `${s.players[p].name} ×${s.night.wins[p]}`).join(' · ')}`, color: DIM };
  return { text: `${s.players[s.vip]?.name || 'The VIP'} can start a new round from their phone`, color: DIM };
}

export const STRIPS = { board, wedge, showdown, closest, fakeout, lobby, teamdraw, intro, end };
export { LANDED };
