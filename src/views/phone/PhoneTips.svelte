<script>
  // "How your phone works", shown once to first-time players (bb-tips in localStorage).
  // Visual and short on purpose: an icon per row, a few words each.
  let { onDone } = $props();
  const tips = [
    { icon: '📺', color: 'var(--blue)', label: 'Questions show on the TV', sub: 'Keep one eye on the big screen' },
    { icon: '👆', color: 'var(--green)', label: 'Answer on your phone', sub: 'Tap a choice, type, draw or drop a pin' },
    { icon: '🔴', color: 'var(--red)', label: 'Buzz in fast', sub: 'First to buzz gets to answer' },
    { icon: '🎉', color: 'var(--sun)', label: 'Send reactions', sub: 'Cheer or tease anytime' },
  ];
</script>

<div class="stack center tips">
  <h2>How your phone works</h2>
  <div class="rows">
    {#each tips as t, i}
      <div class="row slide-up" style="--c:{t.color}; animation-delay:{i * 120}ms">
        <span class="icon-tile" style="--sz:52px">{t.icon}</span>
        <div class="txt"><b>{t.label}</b><small>{t.sub}</small></div>
      </div>
    {/each}
  </div>
  <button class="btn green big block" onclick={onDone}>Got it! 👍</button>
</div>

<style>
  .tips { width: 100%; max-width: 380px; margin: 0 auto; }
  .rows { display: flex; flex-direction: column; gap: 0.6rem; width: 100%; }
  .row {
    display: flex; align-items: center; gap: 0.8rem; text-align: left;
    background: var(--line-bg); border: 3px solid color-mix(in srgb, var(--c) 75%, transparent);
    border-radius: 20px; padding: 0.55rem 0.8rem 0.55rem 0.55rem;
  }
  .row .icon-tile { --mc: color-mix(in srgb, var(--c) 35%, transparent); }
  .txt { display: flex; flex-direction: column; gap: 0.1rem; }
  .txt b { font-family: var(--font-display); font-weight: 400; font-size: 1.2rem; line-height: 1.1; }
  .txt small { color: var(--muted); font-weight: 800; font-size: 0.85rem; }
</style>
