// The 3D game-show studio on the big screen: experimental, so off until it's switched on in
// the settings menu, and it turns itself off (for this visit) when the screen can't run it smoothly.

/** Every game's phases in the studio (Party Mix: only what comes between its mini games). */
export const STUDIO_PHASES = {
  board: new Set(['board', 'question', 'answer', 'reveal', 'finalBet', 'finalQ', 'finalReveal']),
  wedge: new Set(['spin', 'wq', 'wreveal']),
  showdown: new Set(['sdspin', 'sdchoose', 'sdbet', 'sdq', 'sdreveal', 'sdback', 'sdfq', 'sdfreveal', 'sdfwin']),
  closest: new Set(['cguess', 'creveal']),
  fakeout: new Set(['lie', 'pick', 'freveal']),
  oddone: new Set(['oclue', 'ovote', 'oguess', 'oresult']),
  hottake: new Set(['hrate', 'hreveal']),
  whowrote: new Set(['wwrite', 'wguess', 'wshow']),
  know: new Set(['kwrite', 'kguess', 'kreveal']),
  timeline: new Set(['tguess', 'treveal']),
  top5: new Set(['t5pick', 't5reveal']),
  hilo: new Set(['hlq', 'hlreveal']),
  ladder: new Set(['lclue', 'lreveal']),
  buckets: new Set(['bkq', 'bkreveal']),
  peek: new Set(['xplay', 'xanswer', 'xreveal']),
  hum: new Set(['uplay', 'uanswer', 'ureveal']),
  jokes: new Set(['jplay', 'janswer', 'jreveal']),
  reflex: new Set(['rready', 'rgo', 'rresult']),
  auction: new Set(['aubid', 'auplay', 'aureveal']),
  blackjack: new Set(['bjbet', 'bjplay', 'bjdealer', 'bjresult']),
  pindrop: new Set(['pguess', 'preveal']),
  caption: new Set(['ccwrite', 'ccvote', 'ccreveal']),
  emoji: new Set(['echoose', 'eplay', 'ereveal']),
  doodle: new Set(['dchoose', 'ddraw', 'dreveal']),
  scribble: new Set(['scwrite', 'scdraw', 'scdesc', 'scshow', 'scvote']),
  sketch: new Set(['mlook', 'mdraw', 'mreveal']),
  mix: new Set(['mchoose', 'mpick', 'mscore']) // between its mini games
};
/** Around every game: each has its own big screen. */
export const STUDIO_FRAME = ['lobby', 'teamdraw', 'intro', 'end'];
export const inStudio = (game, phase) => STUDIO_FRAME.includes(phase) || !!STUDIO_PHASES[game]?.has(phase);
/** Screenshots (?shot) always use 3D: no speed check. */
export const forced3D = () => /[?&]shot\b/.test(location.search) || /[?&]shot\b/.test(location.hash);
const KEY = 'bb-studio3d';
const read = () => { try { return localStorage.getItem(KEY) === '1' || forced3D(); } catch { return false; } };

export const studio3d = $state({
  on: read(),
  /** WebGL missing or too slow on this screen: 2D for the rest of the visit. */
  failed: false,
  /** Just beside Lewis on screen (px), for his speech bubble. */
  anchor: null,
  /** (player id, emote) → is their character on the stage to act it out? Set while the studio is up. */
  emote: null
});

export function setStudio3D(on) {
  studio3d.on = on;
  if (on) studio3d.failed = false;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ }
}

