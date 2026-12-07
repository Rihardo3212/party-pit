<script>
  // Background: the page itself draws the violet glow and dot grid (app.css). This only adds
  // one soft light at the top that breathes with the music, so the screen stays clean.
  import { onMount } from 'svelte';
  import { musicBpm } from '../lib/music.js';

  let { stage = false, lite = false } = $props();

  let beat = $state(0); // seconds per beat, 0 = no music
  onMount(() => {
    const read = () => { const b = musicBpm(); beat = b ? 60 / b : 0; };
    read();
    const t = setInterval(read, 1200);
    return () => clearInterval(t);
  });
</script>

<div class="backdrop" class:pulse={beat > 0 && !lite} style="--beat:{beat || 1}s" aria-hidden="true">
  <div class="glow"></div>
</div>

<style>
  .backdrop { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 0; }
  .glow {
    position: absolute; left: 50%; top: -30%; width: 120%; height: 70%; transform: translateX(-50%);
    background: radial-gradient(ellipse at 50% 50%, rgba(140, 100, 255, 0.22), transparent 65%);
  }
  .pulse .glow { animation: breathe calc(var(--beat) * 4) ease-in-out infinite; }
  @keyframes breathe { 0%, 100% { opacity: 0.7; } 50% { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .glow { animation: none !important; } }
</style>
