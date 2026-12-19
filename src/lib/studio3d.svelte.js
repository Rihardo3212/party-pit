// The 3D game-show studio on the big screen: on by default, can be switched off from the
// header, and turns itself off (for this visit) when the screen can't run it smoothly.

/** The games that play in the studio, and their phases there (the rest stay 2D). */
export const STUDIO_PHASES = {
  board: new Set(['board', 'question', 'answer', 'reveal', 'finalBet', 'finalQ', 'finalReveal']),
  wedge: new Set(['spin', 'wq', 'wreveal']),
  showdown: new Set(['sdspin', 'sdchoose', 'sdbet', 'sdq', 'sdreveal', 'sdback', 'sdfq', 'sdfreveal', 'sdfwin'])
};
export const inStudio = (game, phase) => !!STUDIO_PHASES[game]?.has(phase);
const KEY = 'bb-studio3d';
const read = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };

export const studio3d = $state({
  on: read(),
  /** WebGL missing or too slow on this screen: 2D for the rest of the visit. */
  failed: false,
  /** Lewis's mouth on screen (px), for his speech bubble. */
  anchor: null
});

export function setStudio3D(on) {
  studio3d.on = on;
  if (on) studio3d.failed = false;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ }
}

/** Screenshots (?shot) always use 3D: no speed check. */
export const forced3D = () => /[?&]shot\b/.test(location.search) || /[?&]shot\b/.test(location.hash);
