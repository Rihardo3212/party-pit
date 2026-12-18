<script>
  // The 3D game-show studio behind the host screen (Brain Board). The engine is loaded only
  // when needed; without WebGL, or on a screen too slow for it, the 2D look takes over.
  import { onMount } from 'svelte';
  import { tv } from '../lib/tv.svelte.js';
  import { lewis } from '../lib/presenter.svelte.js';
  import { studio3d, forced3D } from '../lib/studio3d.svelte.js';
  import { canWebGL } from '../lib/mii3d.js';

  let { s, avatars, now } = $props();

  let box = $state(null);
  let engine = $state(null);
  let ready = $state(false);

  onMount(() => {
    if (!canWebGL()) { studio3d.failed = true; return; }
    let gone = false;
    (async () => {
      try {
        const [{ BoardStudio }, { fontsReady }] = await Promise.all([
          import('../lib/studio3d/board-studio.js'),
          import('../lib/studio3d/kit.js')
        ]);
        await fontsReady();
        if (gone) return;
        engine = new BoardStudio(box, {
          force: forced3D(),
          voice: () => lewis,
          onSlow: () => { studio3d.failed = true; },
          onAnchor: (a) => { studio3d.anchor = a; }
        });
        requestAnimationFrame(() => { ready = true; });
      } catch (e) {
        console.warn('3D studio unavailable', e);
        studio3d.failed = true;
      }
    })();
    return () => {
      gone = true;
      engine?.dispose();
      engine = null;
      studio3d.anchor = null;
    };
  });

  // The page is zoomed for the TV: draw at the real screen resolution
  $effect(() => { engine?.setPixelRatio((devicePixelRatio || 1) * tv.z); });
  $effect(() => { engine?.setNow(now); });
  $effect(() => { engine?.update($state.snapshot(s), $state.snapshot(avatars)); });
</script>

<div class="studio3d" class:ready bind:this={box} aria-hidden="true"></div>

<style>
  .studio3d {
    position: absolute; inset: 0; z-index: 0; overflow: hidden;
    background: radial-gradient(ellipse at 50% 0%, #4a2bb8, #2a1675 45%, #1e0f52);
  }
  .studio3d :global(canvas) { width: 100% !important; height: 100% !important; opacity: 0; transition: opacity 0.6s; }
  .studio3d.ready :global(canvas) { opacity: 1; }
</style>
