<script>
  // The slanted, glossy TV banner across the top of the 3D studio.
  // tone: '' (party colours), 'go' (red, throbbing), 'ok' (green), 'dim', 'drum' (throbbing fast).
  // ring: a glow in a player's colour around it. bg: a custom colour (a category's).
  let { tone = '', ring = null, bg = null, pop = true, children } = $props();
</script>

<div class="banner {tone}" class:pop-in={pop} style:--c={ring} style:--bg={bg}>
  <i class="plate"><span>{@render children()}</span></i>
</div>

<style>
  .banner { --c: transparent; --bg: linear-gradient(90deg, #ff3b4f, #c04cfd 60%, #6d5dfc); }
  .plate {
    display: block; position: relative; overflow: hidden; font-style: normal;
    transform: skewX(-12deg);
    background: var(--bg);
    border: 3px solid var(--sun);
    border-radius: 10px; padding: 0.35rem 2.1rem 0.45rem;
    font-family: var(--font-display); font-size: 1.9rem; color: #fff; white-space: nowrap;
    box-shadow: 0 6px 0 #4a1aa8, 0 16px 30px rgba(0, 0, 0, 0.45), 0 0 0 6px var(--c);
  }
  .plate::after {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0) 55%);
  }
  .plate span { display: inline-block; transform: skewX(12deg); text-shadow: 0 3px 0 rgba(40, 10, 90, 0.55); }
  .plate :global(b) { font-weight: 400; color: var(--sun); }
  /* A player's name: a little tag in their colour, readable on any banner colour */
  .plate :global(.who) {
    color: #fff; background: var(--u, #2a176e); border-radius: 8px; padding: 0 0.45rem 0.05rem;
    box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.25), 0 0 0 2px rgba(255, 255, 255, 0.85);
  }
  .plate :global(.tag) {
    font-size: 1.05rem; background: #f97316; border-radius: 99px; padding: 0.1rem 0.7rem;
    margin-left: 0.7rem; vertical-align: middle; text-shadow: none;
  }
  .dim .plate { background: rgba(30, 14, 82, 0.8); border-color: rgba(255, 255, 255, 0.35); box-shadow: 0 6px 0 rgba(20, 8, 56, 0.8); }
  .go { --bg: linear-gradient(90deg, #ff3b4f, #ff7a1a); animation: throb 0.5s ease-in-out infinite alternate; }
  .ok { --bg: linear-gradient(90deg, #15a34a, #22c55e 60%, #14b8a6); }
  .drum { animation: throb 0.25s ease-in-out infinite alternate; }
  @media (prefers-reduced-motion: reduce) { .go, .drum { animation: none; } }
</style>
