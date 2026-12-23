<script>
  // The 3D game-show studio behind the host screen (the lobby and four games). The engine is
  // loaded only when needed; without WebGL, or on a screen too slow for it, 2D takes over.
  // Mount it once per game ({#key game}): each game brings its own big screen.
  // extra: page facts for the stage (the lobby: { url, local, away: absent players' ids }).
  import { onMount } from 'svelte';
  import { tv } from '../lib/tv.svelte.js';
  import { lewis } from '../lib/presenter.svelte.js';
  import { studio3d, forced3D } from '../lib/studio3d.svelte.js';
  import { canWebGL } from '../lib/mii3d.js';
  import { sfx } from '../lib/sound.js';

  let { game, s, avatars, now, extra = null } = $props();

  const GAMES = {
    lobby: () => import('../lib/studio3d/lobby.js'),
    board: () => import('../lib/studio3d/board.js'),
    wedge: () => import('../lib/studio3d/wedge.js'),
    showdown: () => import('../lib/studio3d/showdown.js'),
    closest: () => import('../lib/studio3d/closest.js')
  };

  let box = $state(null);
  let engine = $state(null);
  let ready = $state(false);

  onMount(() => {
    if (!canWebGL()) { studio3d.failed = true; return; }
    let gone = false;
    (async () => {
      try {
        const [{ BoothStage }, { fontsReady }, rules] = await Promise.all([
          import('../lib/studio3d/booths.js'),
          import('../lib/studio3d/kit.js'),
          GAMES[game]()
        ]);
        await fontsReady();
        if (gone) return;
        engine = new BoothStage(box, rules, {
          force: forced3D(),
          voice: () => lewis,
          onSlow: () => { studio3d.failed = true; },
          onAnchor: (a) => { studio3d.anchor = a; },
          onEmote: (e) => sfx.emote(e)
        });
        studio3d.emote = (who, e) => !!engine?.emote(who, e);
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
      studio3d.anchor = studio3d.emote = null;
    };
  });

  // The page is zoomed for the TV: draw at the real screen resolution
  $effect(() => { engine?.setPixelRatio((devicePixelRatio || 1) * tv.z); });
  $effect(() => { engine?.setNow(now); });
  $effect(() => { engine?.update($state.snapshot(s), $state.snapshot(avatars), $state.snapshot(extra)); });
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
