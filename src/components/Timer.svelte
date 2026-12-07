<script>
  // A countdown bar. `total` is the timer's normal length; when the pace setting makes the timer
  // longer, the bar uses the time it had when it first showed instead, so it still starts full.
  let { until, total, now } = $props();
  let key = null;
  let first = 0;
  const frac = $derived.by(() => {
    const left = until - now;
    if (until !== key) { key = until; first = left; }
    return Math.max(0, Math.min(1, left / Math.max(total || 1, first)));
  });
</script>

<div class="timer" class:low={frac < 0.25}><div style="transform:scaleX({frac})"></div></div>

<style>
  .low > div { background: var(--red); }
</style>
