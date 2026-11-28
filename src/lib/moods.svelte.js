// Live faces: who looks happy, sad or shocked right now (keyed by player id or unit id).
// trackMoods(prev, next) is called whenever the game state changes (host screen and phones).

export const moods = $state({});
const timers = {};

export function setMood(id, mood, ms = 3000) {
  if (!id) return;
  moods[id] = mood;
  clearTimeout(timers[id]);
  timers[id] = setTimeout(() => { delete moods[id]; }, ms);
}

export function clearMoods() {
  for (const id of Object.keys(moods)) { clearTimeout(timers[id]); delete moods[id]; }
}

const BUZZ = { answer: (s) => s.current?.buzzUnit, xanswer: (s) => s.peek?.buzzUnit, uanswer: (s) => s.hum?.buzzUnit, janswer: (s) => s.jokes?.buzzUnit };

export function trackMoods(a, b) {
  if (!a || !b) return;
  if (b.phase === 'lobby' || b.phase === 'end' || a.game !== b.game || a.phase === 'intro' || b.phase === 'intro') {
    if (a.phase !== b.phase && (b.phase === 'lobby' || b.phase === 'end')) clearMoods();
    return;
  }
  // Someone buzzed in: a gasp.
  if (a.phase !== b.phase && BUZZ[b.phase]) setMood(BUZZ[b.phase](b), 'shock', 1800);
  // Points won or lost: a big grin (or a cheer for a big win), or a sad face.
  for (const uid of b.unitOrder || []) {
    const d = (b.units[uid]?.score || 0) - (a.units?.[uid]?.score ?? b.units[uid]?.score ?? 0);
    if (d > 0) setMood(uid, d >= 500 ? 'cheer' : 'happy', 3200);
    else if (d < 0) setMood(uid, 'sad', 3200);
  }
  // Teams: the player who earned the points gets their own grin.
  if (b.teamMode) {
    for (const [pid, v] of Object.entries(b.pscore || {})) {
      const d = v - (a.pscore?.[pid] ?? 0);
      if (d > 0) setMood(pid, 'cheer', 3200);
    }
  }
}
