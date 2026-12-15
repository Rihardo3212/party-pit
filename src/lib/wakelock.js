// Screen Wake Lock helper: keeps the TV / laptop and phones awake during a party session.
// Silently no-ops on browsers that don't support navigator.wakeLock.

export function keepAwake() {
  if (typeof navigator === 'undefined' || !navigator.wakeLock) return () => {};
  let lock = null;
  let stopped = false;

  async function request() {
    if (stopped || document.visibilityState !== 'visible') return;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener?.('release', () => { lock = null; });
    } catch {
      // Ignored: battery saver or unsupported context.
    }
  }

  const onVis = () => { if (document.visibilityState === 'visible' && !lock) request(); };
  document.addEventListener('visibilitychange', onVis);
  request();

  return () => {
    stopped = true;
    document.removeEventListener('visibilitychange', onVis);
    try { lock?.release?.(); } catch {}
    lock = null;
  };
}
