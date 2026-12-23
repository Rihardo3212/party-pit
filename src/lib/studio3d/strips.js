// What each game says on the strip along the bottom of the big screen: whose pick, buzz now, who
// got it. No 3D in here, so the page can read it out too (StudioLine.svelte).
//   strip(s, now, { since }) → { text, color, tone?, left?, total? }: left/total (ms) make it a
//   countdown; since: seconds since the phase began.
import { T as BOARD } from '../../engine/board.js';
import { T as WEDGE } from '../../engine/wedge.js';
import { T as SHOW, catById } from '../../engine/showdown.js';
import { T as CLOSE, formatNum, questionById } from '../../engine/closest.js';
import { T as FAKE } from '../../engine/fakeout.js';
import { T as ODD, POINTS as ODD_PTS } from '../../engine/oddone.js';
import { T as HOT, POINTS as HOT_PTS } from '../../engine/hottake.js';
import { T as WHO, POINTS as WHO_PTS } from '../../engine/whowrote.js';
import { T as KNOW } from '../../engine/know.js';
import { T as TOP5 } from '../../engine/top5.js';
import { T as HILO } from '../../engine/hilo.js';
import { T as LADDER, STEPS } from '../../engine/ladder.js';
import { T as BUCKETS } from '../../engine/buckets.js';
import { pointsAt } from '../../engine/buzzpick.js';
import { T as PEEK } from '../../engine/peek.js';
import { T as HUM } from '../../engine/hum.js';
import { T as JOKES } from '../../engine/jokes.js';
import { T as REFLEX, GAMES as REFLEXES } from '../../engine/reflex.js';
import { T as AUCTION, POINTS as AUCTION_PTS } from '../../engine/auction.js';
import { T as BLACKJACK, total as cardTotal, isBlackjack, DEALER } from '../../engine/blackjack.js';
import { T as PIN, BULLSEYE_KM, formatKm } from '../../engine/pindrop.js';
import { T as MIX } from '../../engine/mix.js';
import { T as CAPTION } from '../../engine/caption.js';
import { T as EMOJI } from '../../engine/emoji.js';
import { T as DOODLE } from '../../engine/doodle.js';
import { T as SCRIBBLE, kindOf, authorOf } from '../../engine/scribble.js';
import { T as SKETCH } from '../../engine/sketch.js';
import { WEDGES } from '../../content/wedges.js';
import { MODES } from '../modes.js';
import { MAX_SOLO } from '../room.js';
import { INTRO_TIME, TEAM_DRAW_TIME } from '../../engine/core.js';
import { AWARDS_AT, placeGroups, placeAt, drumAt, revealAt } from '../awards.js';

// Seconds into the reveal (with the sounds in Host.svelte)
export const ODD_AT = 0.7, WHO_AT = 0.7, HOT_AT = 0.9, HOT_CHILI_AT = 1.5, HILO_AT = 1.1, BUCKETS_AT = 0.9;
/** Timeline: the i-th event lands on the line; they have all landed at i = n. */
export const LINE_AT = (i) => 0.3 + i * 0.55;
/** Pin Drop: the i-th pin hits the map, and after all n of them the right place (with the sounds in Host.svelte). */
export const PIN_AT = (i) => 0.25 + i * 0.15, STAR_AT = (n) => 1.3 + n * 0.15;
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

/* Games where every player counts for themselves */
const here = (s) => s.order.filter((p) => s.players[p]?.unit && s.units[s.players[p].unit]);
const inOf = (list, s, not) => { const all = here(s).filter((p) => p !== not); return `${all.filter((p) => list[p] !== undefined && list[p] !== false).length} of ${all.length} in`; };
/** Names of players while they fit; else how many. */
const folks = (s, list) => { const all = and(list.map((p) => s.players[p]?.name || '?')); return list.length > 1 && all.length > 26 ? `${list.length} players` : all; };

function oddone(s, now, { since = 999 } = {}) {
  const o = s.odd;
  if (!o) return NONE;
  if (s.phase === 'oclue') return { text: `Type a ONE-word clue: not too obvious! ${inOf(o.clues, s)}`, color: '#8b5cf6', ...timer(o.until, ODD.clue, now) };
  if (s.phase === 'ovote') return { text: `Who is the spy? Vote! ${inOf(o.votes, s)}`, color: RED, ...timer(o.until, ODD.vote, now) };
  const caught = folks(s, o.caught);
  if (s.phase === 'oguess') return { text: `🚨 Caught: ${caught}! What’s the word? +${ODD_PTS.steal}`, color: RED, ...timer(o.until, ODD.guess, now) };
  if (since < ODD_AT) return { text: o.caught.length ? '🥁 Did the spy know the word?' : '🥁 And the spy is…', color: DIM, tone: 'go' };
  const away = o.spies.filter((p) => !o.caught.includes(p)), stole = o.caught.filter((p) => o.stole[p]);
  if (away.length) return { text: `😎 ${folks(s, away)} got away! +${ODD_PTS.escaped}`, color: '#8b5cf6' };
  return { text: stole.length ? `Spy caught! But ${folks(s, stole)} knew the word: +${ODD_PTS.steal}` : `🎉 Spy caught! Everyone else +${ODD_PTS.caught}`, color: GREEN };
}

function hottake(s, now, { since = 999 } = {}) {
  const h = s.hot;
  if (!h) return NONE;
  if (s.phase === 'hrate') return { text: `Rate it, then guess the group’s average! ${inOf(h.votes, s)}`, color: '#e0213a', ...timer(h.until, HOT.rate, now) };
  if (h.avg === null) return { text: 'Nobody rated it!', color: DIM };
  if (since < HOT_AT) return { text: '🥁 What does everybody think?', color: DIM, tone: 'go' };
  if (h.hot && since > 5 && since < 900) return { text: `🌶️ Hottest take: ${s.players[h.hot]?.name || '?'}! +${HOT_PTS.hot}`, color: '#e0213a' };
  const best = Math.max(0, ...Object.values(h.results).map((r) => r.pts)), who = Object.keys(h.results).filter((p) => best && h.results[p].pts === best);
  return { text: `The average is ${h.avg}! ${who.length ? `${folks(s, who)} guessed closest` : 'Nobody was close'}`, color: who.length ? GREEN : DIM };
}

function whowrote(s, now, { since = 999 } = {}) {
  const w = s.who;
  if (!w) return NONE;
  if (s.phase === 'wwrite') return { text: `Write your answer on your phone! ${inOf(w.answers, s)}`, color: '#0f8f82', ...timer(w.until, WHO.write, now) };
  const n = Object.keys(w.guesses).length;
  if (s.phase === 'wguess') return { text: `Who wrote that? Guess on your phone!${n ? ` ${n} in` : ''}`, color: RED, ...timer(w.until, WHO.guess, now) };
  if (since < WHO_AT || !w.author) return { text: '🥁 Who was it?', color: DIM, tone: 'go' };
  const right = Object.keys(w.guesses).filter((p) => w.guesses[p] === w.author), me = s.players[w.author]?.name || '?', fooled = n - right.length;
  if (!n) return { text: `${me} wrote it, and nobody guessed!`, color: DIM };
  if (!right.length) return { text: `${me} fooled everyone! +${fooled * WHO_PTS.fooled}`, color: '#8b5cf6' };
  return { text: `${right.length === n && n > 1 ? 'Everyone' : folks(s, right)} knew it was ${me}!${fooled ? ` ${fooled} fooled: +${fooled * WHO_PTS.fooled}` : ''}`, color: GREEN };
}

function know(s, now) {
  const k = s.know;
  if (!k) return NONE;
  if (s.phase === 'kwrite') return { text: `Answer on your phone, secretly! ${inOf(k.answers, s)}`, color: '#8b5cf6', ...timer(k.until, KNOW.write + KNOW.intro, now) };
  const me = s.players[k.subject]?.name || '?';
  if (s.phase === 'kguess') return { text: `Do you know ${me}? ${inOf(k.picks, s, k.subject)}`, color: RED, ...timer(k.until, KNOW.guess, now) };
  const knew = Object.values(k.picks).filter((i) => i === k.correct).length;
  return knew ? { text: `${knew} ${knew > 1 ? 'friends' : 'friend'} knew! ${me} +${k.gained[k.subject] || 0}`, color: GREEN } : { text: `Nobody knew ${me}! 🙈`, color: DIM };
}

/** Who won a quick question: "Maya & Sam get it! +300 (🔥 +100)" or that nobody did. pts: { unit: { pts } } */
function gotIt(s, pts, none) {
  const won = s.unitOrder.filter((u) => pts[u]?.pts > 0), n = Math.max(0, ...won.map((u) => pts[u].pts));
  if (!won.length) return { text: none, color: DIM };
  const all = and(won.map((u) => name(s, u))), who = won.length > 1 && won.length === s.unitOrder.length ? 'Everybody' : won.length > 1 && all.length > 26 ? `${won.length} ${s.teamMode ? 'teams' : 'players'}` : all;
  return { text: `${who} got it! ${won.length > 1 ? 'Up to ' : ''}+${n}`, color: GREEN };
}

function timeline(s, now, { since = 999 } = {}) {
  const l = s.line;
  if (!l) return NONE;
  if (s.phase === 'tguess') return { text: `Oldest first! Sort them on your phone: ${inOf(l.orders, s)}`, color: '#b98900', ...timer(l.until, l.until - l.startAt, now, l.startAt) };
  if (since < LINE_AT(l.cards.length)) return { text: '🥁 The right order is…', color: DIM, tone: 'go' };
  const ids = here(s).filter((p) => l.results[p]), top = Math.max(0, ...ids.map((p) => l.results[p].pts)), perfect = ids.filter((p) => l.results[p].perfect);
  if (perfect.length) return { text: `🎯 PERFECT! ${folks(s, perfect)} +${top}`, color: GREEN };
  if (!ids.length) return { text: 'Nobody sorted the cards in time!', color: DIM };
  return top ? { text: `Best: ${folks(s, ids.filter((p) => l.results[p].pts === top))} +${top}`, color: GREEN } : { text: 'Not one card in the right place 😬', color: DIM };
}

/** How many of the five are on the board (a list without an order opens all at once). */
export const top5Shown = (t, now) => (t.ordered ? Math.max(0, Math.min(5, Math.floor((now - t.revealAt) / TOP5.step) + 1)) : 5);
function top5(s, now) {
  const t = s.top5;
  if (!t) return NONE;
  if (s.phase === 't5pick') return { text: `Pick 5 on your phone! ${inOf(Object.fromEntries(here(s).map((p) => [p, !!t.locked[p]])), s)}`, color: '#d97706', ...timer(t.until, TOP5.pick, now, t.startAt) };
  const n = top5Shown(t, now);
  if (n < 5) return { text: n ? `And number ${5 - n} is…` : '🥁 Number 5 is…', color: DIM, tone: 'go' };
  const ids = here(s).filter((p) => t.results[p]), top = Math.max(0, ...ids.map((p) => t.results[p].n)), who = ids.filter((p) => t.results[p].n === top);
  return top ? { text: `${top === 5 ? '🏅 ALL FIVE: ' : ''}${folks(s, who)}${top === 5 ? '!' : ` found ${top} of 5!`}`, color: GREEN } : { text: 'Nobody found a single one 😬', color: DIM };
}

function hilo(s, now, { since = 999 } = {}) {
  const h = s.hilo;
  if (!h) return NONE;
  if (s.phase === 'hlq') return { text: `Pick one on your phone! ${inOf(h.picks, s)}`, color: '#0b8f64', ...timer(h.until, HILO.pick, now, h.startAt) };
  return since < HILO_AT ? { text: '🥁 And it is…', color: DIM, tone: 'go' } : gotIt(s, h.unitPts, `Nobody! It was ${h.items[h.answer]?.name}`);
}

function ladder(s, now) {
  const l = s.ladder;
  if (!l) return NONE;
  const n = l.clues.length;
  if (s.phase === 'lclue') {
    const wait = now < l.clueAt || !n;
    return { text: n >= 5 ? 'Last clue! Lock in now!' : wait ? 'Who or what am I?' : `Worth ${STEPS[n - 1]} now, ${STEPS[n]} after the next clue`, color: n >= 5 ? RED : '#0284c7', ...timer(l.until, n >= 5 ? LADDER.last : LADDER.clue, now, l.clueAt) };
  }
  return gotIt(s, l.unitPts, `Nobody! It was ${l.options[l.answer]}`);
}

function buckets(s, now, { since = 999 } = {}) {
  const b = s.buckets;
  if (!b?.left) return NONE;
  if (s.phase === 'bkq') return { text: `Which bucket? Pick on your phone! ${inOf(b.locked, s)}`, color: '#0f8f82', ...timer(b.until, BUCKETS.pick, now, b.startAt) };
  return since < BUCKETS_AT ? { text: '🥁 It goes in…', color: DIM, tone: 'go' } : gotIt(s, b.unitPts, `Nobody! It’s ${[b.left, b.right][b.answer]?.label}`);
}

/** The games that share engine/buzzpick.js: key: their state, p: their phases' first letter. */
const buzzpick = (key, p, T) => (s, now) => {
  const r = s[key];
  if (!r) return NONE;
  if (s.phase === `${p}play`) {
    if (now < r.startAt && !r.wrongs.length) return { text: 'Get ready…', color: DIM };
    return { text: `BUZZ NOW! Worth ${Math.round(pointsAt(now - r.startAt, T.play) / 10) * 10}`, color: RED, tone: 'go', ...timer(r.until, T.play, now) };
  }
  if (s.phase === `${p}answer`) {
    const u = s.units[r.buzzUnit], me = s.players[r.buzzer]?.name || u?.name || '';
    return { text: `${me}${s.teamMode && u ? ` (${u.name})` : ''} is picking…`, color: u?.color || RED, ...timer(r.until, T.answer, now) };
  }
  if (r.result !== 'right') return { text: `Nobody got it! ${r.answer ? `It was ${r.answer}` : ''}`, color: DIM };
  return { text: `${s.players[r.by]?.name || name(s, r.winner)} got it! +${r.pts}${r.bonus ? ` 🔥 +${r.bonus} for ${s.streak?.[r.winner] || ''} in a row` : ''}`, color: GREEN };
};

function reflex(s, now) {
  const r = s.reflex, g = r && REFLEXES[r.game];
  if (!g) return NONE;
  if (s.phase === 'rready') return { text: 'Phones up! Get ready…', color: '#ea580c', ...timer(r.readyUntil, REFLEX.ready, now) };
  if (s.phase === 'rgo') return { text: r.game === 'green' ? 'Watch your phone… wait for GREEN!' : r.game === 'stop5' ? 'Stop it at exactly 5 seconds!' : r.game === 'mash' ? 'TAP TAP TAP!' : 'SHAKE SHAKE SHAKE!', color: RED, tone: 'go' };
  const won = here(s).filter((p) => r.points[p] === 1000);
  return won.length ? { text: `⚡ ${folks(s, won)} ${won.length > 1 ? 'win' : 'wins'} it! +1000`, color: GREEN } : { text: 'No winner this time 😬', color: DIM };
}

function auction(s, now) {
  const a = s.auc, u = a && s.units[a.bidder];
  if (!a) return NONE;
  if (s.phase === 'aubid') return u ? { text: `🔨 ${u.name} ${s.teamMode ? 'bid' : 'bids'} ${a.bid}! Who can name more?`, color: u.color, ...timer(a.until, AUCTION.hammer, now) } : { text: 'Bid on your phone!', color: RED, ...timer(a.until, AUCTION.bid, now) };
  if (s.phase === 'auplay') {
    const time = timer(a.until, a.startAt ? Math.max(1, a.until - a.startAt) : AUCTION.play, now), miss = a.lastMiss;
    return miss ? { text: miss.kind === 'dup' ? `🔁 Already named: ${miss.text}` : `❌ Not on the list: ${miss.text}`, color: '#d42d3f', ...time } : { text: `${u?.name || ''}: ${a.found.length} of ${a.bid}! Keep typing!`, color: u?.color || RED, ...time };
  }
  if (a.won) return { text: `🏆 DELIVERED! ${u?.name || ''} +${a.delta}`, color: GREEN };
  return { text: `💥 Short! ${u?.name || ''} ${a.delta ? `−${-a.delta}` : 'gets nothing'}${s.unitOrder.length > 1 ? `, everyone else +${AUCTION_PTS.bluffBonus}` : ''}`, color: '#d42d3f' };
}

function blackjack(s, now) {
  const b = s.bj;
  if (!b) return NONE;
  if (s.phase === 'bjbet') return { text: 'Place your bets on your phones!', color: RED, ...timer(b.until, BLACKJACK.bet, now) };
  if (s.phase === 'bjplay') return { text: 'Hit, stand or double? Everyone at once!', color: RED, ...timer(b.until, BLACKJACK.play, now) };
  const d = cardTotal(b.dealer.slice(0, b.shown)), what = d > 21 ? 'is BUST!' : isBlackjack(b.dealer) ? 'has a blackjack!' : `has ${d}`;
  if (s.phase === 'bjdealer') return { text: `${DEALER.icon} ${DEALER.name} ${what}${d < 17 ? '…' : ''}`, color: DIM, tone: 'go' };
  const won = here(s).filter((p) => ['win', 'blackjack'].includes(b.hands[p]?.out));
  return won.length ? { text: `${DEALER.name} ${what} ${won.length === here(s).length ? 'Everybody wins!' : `${folks(s, won)} ${won.length > 1 ? 'win' : 'wins'}!`}`.replace(/(\d) /, '$1. '), color: GREEN } : { text: `${DEALER.name} ${what}${/!$/.test(what) ? '' : '.'} The house wins!`, color: '#d42d3f' };
}

function pindrop(s, now, { since = 99 } = {}) {
  const f = s.pin;
  if (!f) return NONE;
  if (s.phase === 'pguess') {
    const all = here(s), n = all.filter((p) => f.pins[p]).length;
    return { text: n ? `Drop your pin! ${n} of ${all.length} in` : 'Drop your pin on your phone!', color: RED, ...timer(f.until, PIN.guess + PIN.intro, now) };
  }
  const pins = Object.keys(f.results);
  if (!pins.length) return { text: 'Nobody dropped a pin! 😴', color: DIM };
  if (since < STAR_AT(pins.length)) return { text: 'And it is…', color: DIM, tone: 'go' };
  const best = pins.reduce((a, b) => (f.results[b].km < f.results[a].km ? b : a)), r = f.results[best];
  return { text: `${r.km <= BULLSEYE_KM ? '🎯 BULLSEYE! ' : ''}${s.players[best]?.name || '?'} is closest: ${formatKm(r.km)}! +${r.pts}`, color: GREEN };
}

function mix(s, now) {
  const x = s.mix, u = x && s.units[x.chooser];
  if (!x) return NONE;
  if (s.phase === 'mchoose') return { text: `${u?.name || ''}, pick one on your ${s.teamMode ? 'phones' : 'phone'}!`, color: u?.color || RED, ...timer(x.until, MIX.choose, now) };
  if (s.phase === 'mpick') return { text: x.picked && u ? `🫵 ${s.players[x.picked]?.name || u.name} picked this one!` : '🎰 The next game!', color: MODES[x.mode]?.color || DIM, ...timer(x.until, MIX.pick, now) };
  const won = s.unitOrder.filter((id) => x.place[id] === 500);
  return { text: `${won.length ? `🏆 ${and(won.map((id) => name(s, id)))} +500! ` : ''}${x.round < x.rounds ? `Next: game ${x.round + 1} of ${x.rounds}` : 'That was the last game!'}`, color: won.length ? GREEN : DIM };
}

/** Doodle Dash and Emoji Charades: d: their state, p: their phases' first letter. */
const guessing = (key, p, T, play, what) => (s, now) => {
  const d = s[key], who = s.players[d?.drawer]?.name || '';
  if (!d) return NONE;
  if (s.phase === `${p}choose`) return { text: `${who} is picking a secret ${what}…`, color: s.players[d.drawer]?.color || DIM, ...timer(d.until, T.choose, now) };
  const all = here(s).filter((q) => q !== d.drawer), n = Object.keys(d.guessed).length;
  if (s.phase === `${p}${play}`) return { text: n ? `${n} of ${all.length} got it! Keep guessing!` : 'What is it? Guess on your phone!', color: RED, ...timer(d.until, d.startAt ? Math.max(1, d.until - d.startAt) : T[play], now) };
  return n ? { text: n === all.length && n > 1 ? 'Everybody got it!' : `${folks(s, Object.keys(d.guessed))} got it!`, color: GREEN } : { text: 'Nobody got it! 😬', color: DIM };
};

function caption(s, now) {
  const c = s.cap;
  if (!c) return NONE;
  if (s.phase === 'ccwrite') return { text: `Write a caption on your phone! ${inOf(c.written, s)}`, color: RED, ...timer(c.until, CAPTION.write, now) };
  if (s.phase === 'ccvote') return { text: 'Which caption wins? Vote on your phone!', color: RED, ...timer(c.until, CAPTION.vote, now) };
  if (c.winner === 'tie') return { text: "🤝 It's a tie!", color: DIM };
  const by = s.players[c.authors[c.winner]];
  return by ? { text: `🏆 ${by.name} wins the clash!`, color: GREEN } : { text: '🏠 The House Caption takes it!', color: DIM };
}

function scribble(s, now) {
  const c = s.chain;
  if (!c) return NONE;
  if (['scwrite', 'scdraw', 'scdesc'].includes(s.phase)) { const k = kindOf(c.step); return { text: `${{ write: 'Write', draw: 'Draw', desc: 'Describe it' }[k]} on your phone! ${Object.keys(c.done).length} of ${c.order.length} in`, color: RED, ...timer(c.until, SCRIBBLE[k], now) }; }
  if (s.phase === 'scshow') {
    const by = s.players[authorOf(c, c.showIdx, c.showStep)]?.name || '?', k = kindOf(c.showStep);
    return { text: k === 'write' ? `It all started with ${by}…` : k === 'draw' ? `${by} drew this!` : `${by} thought it was this!`, color: '#8b5cf6' };
  }
  if (!c.tallied) return { text: 'Vote for your favorite!', color: RED, ...timer(c.until, SCRIBBLE.vote, now) };
  const top = Math.max(0, ...Object.values(c.gained)), won = Object.keys(c.gained).filter((p) => c.gained[p] === top);
  return top ? { text: `⭐ ${folks(s, won)} +${top}!`, color: GREEN } : { text: 'Nobody voted! 😴', color: DIM };
}

function sketch(s, now, { since = 99 } = {}) {
  const m = s.sketch;
  if (!m) return NONE;
  if (s.phase === 'mlook') return now < m.lookUntil - m.look ? { text: 'Look closely, it goes fast!', color: DIM } : { text: '👀 Look look look!', color: RED, tone: 'go', ...timer(m.lookUntil, m.look, now) };
  if (s.phase === 'mdraw') return { text: `Draw it on your phone! ${inOf(m.done, s)}`, color: RED, ...timer(m.until, SKETCH.draw, now) };
  if (since < 1) return { text: 'And the best artist is…', color: DIM, tone: 'go' };
  const all = Object.entries(m.results), top = Math.max(0, ...all.map(([, r]) => r.pts)), won = all.filter(([, r]) => r.pts === top).map(([p]) => p);
  return top ? { text: `${top >= 800 ? '🖼️ MASTERPIECE!' : '🖍️'} ${folks(s, won)} +${top}`, color: GREEN } : { text: all.length ? 'Zero points! What was that? 😂' : 'Nobody drew anything! 😬', color: DIM };
}

/** A moment on the big screen: when this changes, its clock (age) starts again. */
export const momentOf = (s) => [s.phase,
  s.phase === 'wshow' && s.who?.idx,
  s.phase === 'lclue' && s.ladder?.clues.length,
  s.phase === 'aubid' && s.auc?.bid,
  s.phase === 'scshow' && `${s.chain?.showIdx}-${s.chain?.showStep}`,
  s.phase === 'scvote' && s.chain?.tallied,
  s.phase === 'ccvote' && s.cap?.idx
].join('|');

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

export const STRIPS = { board, wedge, showdown, closest, fakeout, oddone, hottake, whowrote, know, timeline, top5, hilo, ladder, buckets, reflex, auction, blackjack, pindrop, mix, caption, scribble, sketch, lobby,
  emoji: guessing('emoji', 'e', EMOJI, 'play', 'phrase'), doodle: guessing('doodle', 'd', DOODLE, 'draw', 'word'),
  peek: buzzpick('peek', 'x', PEEK), hum: buzzpick('hum', 'u', HUM), jokes: buzzpick('jokes', 'j', JOKES), teamdraw, intro, end };
export { LANDED };
