<script>
  // The question bubble: a clean white card with a soft toy edge (the "Party Night" look).
  // `color` and `lit` are kept so callers don't change; they no longer draw bulbs.
  let { children, color = '#ffd23f', lit = true } = $props();
</script>

<div class="bubble" class:lit style="--b:{color}">
  {@render children()}
</div>

<style>
  .bubble {
    position: relative;
    width: 100%;
    background: var(--paper);
    color: var(--paper-ink);
    border-radius: 28px;
    box-shadow: var(--paper-lift);
  }
</style>
