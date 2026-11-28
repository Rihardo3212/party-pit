// Works out which parts of the game state changed since the last write,
// so the host sends only those parts (a database "update") instead of the whole state.
//
// The state is split into paths one or two levels deep:
//   { phase: '"vgo"', 'players/abc': '{...}', 'move/prog': '{...}' }
// Objects at the top level are split into their children; everything else is one path.

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const isEmpty = (v) => v == null || (typeof v === 'object' && !Object.keys(v).length);

export function flatten(state) {
  const out = {};
  for (const [k, v] of Object.entries(state)) {
    if (v === undefined) continue;
    if (isObj(v) && Object.keys(v).length) {
      for (const [c, x] of Object.entries(v)) if (x !== undefined) out[`${k}/${c}`] = JSON.stringify(x);
    } else out[k] = JSON.stringify(v);
  }
  return out;
}

// prev: the flattened state from the last write (null = nothing written yet).
// Returns { flat, patch }: patch is null when the whole state must be written,
// {} when nothing changed, else { path: value } with null for removed paths.
export function diffState(prev, state) {
  const flat = flatten(state);
  if (!prev) return { flat, patch: null };
  const patch = {};
  for (const [p, json] of Object.entries(flat)) if (prev[p] !== json) patch[p] = json;
  for (const p of Object.keys(prev)) if (!(p in flat)) patch[p] = null;

  // A top-level key that switched between "one path" and "split into children" can't be sent
  // as both "k" and "k/child" in one update (the database refuses that): send the whole "k".
  const whole = new Set(Object.keys(patch).filter((p) => !p.includes('/')));
  for (const p of Object.keys(patch)) {
    const top = p.split('/')[0];
    if (p.includes('/') && whole.has(top)) delete patch[p];
  }
  for (const p of Object.keys(patch)) {
    if (whole.has(p)) patch[p] = isEmpty(state[p]) ? null : JSON.parse(JSON.stringify(state[p]));
    else {
      const v = patch[p] === null ? null : JSON.parse(patch[p]);
      patch[p] = isEmpty(v) ? null : v;
    }
  }
  return { flat, patch };
}
