<script>
  // The 3D studio is one picture, so screen readers can't see it. This says the big screen's
  // status line in words (whose turn, what to do, who got it).
  import { STRIPS } from '../lib/studio3d/strips.js';

  let { game, s, now, since = null } = $props(); // since: performance.now() when the phase began
  const text = $derived(STRIPS[game]?.(s, now, { since: since === null || !now ? 999 : (performance.now() - since) / 1000 }).text || '');
</script>

<p class="line" role="status">{text}</p>

<style>
  .line { position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
