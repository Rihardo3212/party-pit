// The 3D game-show studio on the big screen: on by default, can be switched off from the
// header, and turns itself off (for this visit) when the screen can't run it smoothly.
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
