// Party Mix: a chain of mini games (short rounds of the other modes), one after another.
// The VIP picks how many games. From game 2 on, whoever is in last place picks the next game
// out of three (catch-up), or a random one is taken when time runs out.
// Mini games are scored by place (1st +500, 2nd +300...), so every mode counts the same.
//
// While a mini game runs, settings.sub holds its mode id. lengthOf() then returns that mode's short
// "mix" length, and every input and tick is passed to that mode's engine. The engine's finish()
// is caught and brings the game back to the mix.
import { MODES } from '../lib/modes.js';
import { shuffle, pick } from './util.js';

export const MIX_MODES = ['closest', 'timeline', 'pindrop', 'reflex', 'sketch', 'oddone', 'wedge', 'board', 'hottake', 'peek', 'hum',
  'know', 'blackjack', 'fakeout', 'whowrote', 'ladder', 'top5', 'hilo', 'emoji', 'caption', 'buckets', 'auction'];
export const T = { choose: 15000, pick: 9000, first: 2500 };
export const PLACE = [500, 300, 200, 100];
export const LAST_PLACE = 50;
export const MIX_PHASES = ['mchoose', 'mpick', 'mscore'];

// core.js hands over its engine list (importing it here would be circular).
let ENGINES = {};
export const setEngines = (e) => (ENGINES = e);

const okModes = (g) => {
  const n = g.playersHere().length || g.state.order.length;
  const playable = MIX_MODES.filter((m) => MODES[m] && n >= (MODES[m].min || 1));
  const groups = g.state.settings?.mixGroups;
  if (Array.isArray(groups) && groups.length) {
    const filtered = playable.filter((m) => groups.includes(MODES[m].group));
    if (filtered.length) return filtered;
  }
  return playable;
};

// Up to n games not played yet this mix (then the least recent ones), never the last one again.
function freshModes(g, n) {
  const x = g.state.mix;
  const ok = okModes(g);
  const last = x.played[x.played.length - 1];
  const fresh = shuffle(ok.filter((m) => !x.played.includes(m)));
  const old = x.played.filter((m) => ok.includes(m) && m !== last && !fresh.includes(m));
  const out = [...fresh, ...old].slice(0, n);
  return out.length ? out : [ok[0] || MIX_MODES[0]];
}

// The unit in last place picks (ties broken at random).
function lastPlace(g) {
  const s = g.state;
  const here = s.unitOrder.filter((u) => g.unitHere(u));
  const list = here.length ? here : s.unitOrder;
  const low = Math.min(...list.map((u) => s.units[u].score));
  const tied = list.filter((u) => s.units[u].score === low);
  return pick(tied) || list[0];
}

// The engine for the running mini game, with finish() sending the game back to the mix.
function subG(g) {
  const sg = Object.create(g);
  sg.finish = () => endSub(g);
  return sg;
}
const subEngine = (s) => (s.settings.sub ? ENGINES[s.settings.sub] : null);

function startRound(g) {
  const s = g.state;
  const x = s.mix;
  x.round += 1;
  x.mini = {};
  x.place = {};
  x.mode = null;
  if (x.round > 1 && s.unitOrder.length > 1) {
    x.chooser = lastPlace(g);
    x.options = freshModes(g, 3);
    x.until = g.now() + g.pace(T.choose);
    s.phase = 'mchoose';
    g.save();
    return;
  }
  x.chooser = null;
  x.options = [];
  pickMode(g, freshModes(g, 1)[0], T.first);
}

function pickMode(g, m, extra = 0) {
  const s = g.state;
  const x = s.mix;
  x.mode = m;
  x.played = [...x.played, m];
  x.until = g.now() + T.pick + extra;
  s.phase = 'mpick';
  g.save();
}

function choose(g, from, m) {
  const s = g.state;
  const x = s.mix;
  if (s.phase !== 'mchoose' || g.unitOf(from) !== x.chooser || !x.options.includes(m)) return;
  x.picked = from;
  pickMode(g, m);
}

function startSub(g) {
  const s = g.state;
  const x = s.mix;
  x.saved = {};
  for (const u of s.unitOrder) {
    x.saved[u] = s.units[u].score;
    s.units[u].score = 0; // the score bar shows this mini game's points while it runs
    s.units[u].wedges = {};
  }
  s.pscore = {};
  s.streak = {};
  s.settings.sub = x.mode;
  g.mem = {};
  ENGINES[x.mode].start(subG(g));
}

function endSub(g) {
  const s = g.state;
  const x = s.mix;
  const sub = subEngine(s);
  sub?.stop?.(g);
  sub?.reset(s);
  delete s.settings.sub;
  s.turn = null;
  x.mini = {};
  x.place = {};
  for (const u of s.unitOrder) x.mini[u] = s.units[u].score;
  // Points by place; ties share a place, nothing for 0 points.
  const ranked = [...s.unitOrder].sort((a, b) => x.mini[b] - x.mini[a]);
  ranked.forEach((u) => {
    if (x.mini[u] <= 0) { x.place[u] = 0; return; }
    const first = ranked.findIndex((v) => x.mini[v] === x.mini[u]);
    x.place[u] = first < PLACE.length ? PLACE[first] : LAST_PLACE;
  });
  const top = ranked[0];
  if (x.mini[top] > 0) ranked.filter((u) => x.mini[u] === x.mini[top]).forEach((u) => g.stat(u, 'mixWin'));
  for (const u of s.unitOrder) {
    s.units[u].score = (x.saved[u] || 0) + x.place[u];
    s.units[u].wedges = {};
  }
  s.pscore = {};
  x.until = g.now() + 7000;
  s.phase = 'mscore';
  g.save();
}

function next(g) {
  const x = g.state.mix;
  if (x.round >= x.rounds) g.finish();
  else startRound(g);
}

export default {
  normalize(s) {
    s.mix = s.mix ?? null;
    if (s.mix) {
      const x = s.mix;
      for (const k of ['mini', 'place', 'saved']) x[k] = x[k] || {};
      x.played = x.played || [];
      x.options = x.options || [];
      x.mode = x.mode ?? null;
      x.chooser = x.chooser ?? null;
      x.picked = x.picked ?? null;
    }
  },
  reset(s) {
    if (s.settings.sub) ENGINES[s.settings.sub]?.reset(s);
    delete s.settings.sub;
    s.mix = null;
  },
  start(g) {
    const s = g.state;
    const len = MODES.mix.lengths[s.settings.length] || MODES.mix.lengths.quick;
    s.mix = { rounds: len.rounds, round: 0, played: [], options: [], mini: {}, place: {}, saved: {}, mode: null, chooser: null, picked: null };
    startRound(g);
  },
  stop(g) { subEngine(g.state)?.stop?.(g); },
  input(g, from, input) {
    const s = g.state;
    if (s.settings.sub) { subEngine(s).input(subG(g), from, input); return; }
    if (input.type === 'mchoose') choose(g, from, input.m);
  },
  tick(g, now) {
    const s = g.state;
    if (s.settings.sub) { subEngine(s).tick(subG(g), now); return; }
    const x = s.mix;
    if (!x) return;
    if (s.phase === 'mchoose' && now >= x.until) pickMode(g, shuffle(x.options)[0] || okModes(g)[0] || MIX_MODES[0]);
    else if (s.phase === 'mpick' && now >= x.until) startSub(g);
    else if (s.phase === 'mscore' && g.resultDone(x.until)) next(g);
  }
};
