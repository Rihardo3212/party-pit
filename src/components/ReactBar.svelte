<script>
  // Emotes: tap one and your character acts it out on the big screen.
  import { EMOTES } from '../lib/emotes.js';
  let { onReact } = $props();
  let last = 0;
  let bumped = $state(null);
  function tap(e) {
    const t = Date.now();
    if (t - last < 350) return;
    last = t;
    bumped = null;
    requestAnimationFrame(() => (bumped = e));
    navigator.vibrate?.(15);
    onReact(e);
  }
</script>

<div class="bar">
  {#each Object.entries(EMOTES) as [e, { say }] (e)}
    <button class:bump={bumped === e} onclick={() => tap(e)}>
      <span class="icon" aria-hidden="true">{e}</span>
      <span class="say">{say}</span>
    </button>
  {/each}
</div>

<style>
  .bar {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem;
    width: 100%;
  }
  button {
    display: grid; align-content: center; justify-items: center; gap: 1px; height: 62px; padding: 0 2px; border-radius: 18px;
    background: var(--line-bg); border: 2px solid color-mix(in srgb, var(--line) 60%, transparent);
    position: relative;
    transition: transform 0.15s cubic-bezier(0.3, 1.6, 0.5, 1);
  }
  button:active { transform: scale(0.9); }
  .bump { animation: tapjelly 0.4s cubic-bezier(0.2, 1.6, 0.4, 1); }
  @keyframes tapjelly { 0% { transform: scale(0.88); } 50% { transform: scale(1.12); } 100% { transform: scale(1); } }
  .icon { font-size: 1.6rem; line-height: 1.1; }
  .say { font-size: 0.72rem; font-weight: 800; line-height: 1.1; white-space: nowrap; }
</style>
