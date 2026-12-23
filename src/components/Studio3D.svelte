<script>
  // The 3D game-show studio behind the host screen (the lobby, team photos, intros, results and the games that are ready for it).
  // The engine is loaded only when needed; without WebGL, or on a screen too slow for it, 2D takes over.
  // One stage for them all: when `game` changes, only the big screen does.
  // extra: page facts for the stage (the lobby: { url, local, away: absent players' ids }).
  import { onMount } from 'svelte';
  import { tv } from '../lib/tv.svelte.js';
  import { lewis } from '../lib/presenter.svelte.js';
  import { studio3d, forced3D } from '../lib/studio3d.svelte.js';
  import { canWebGL } from '../lib/mii3d.js';
  import { sfx } from '../lib/sound.js';
  import { wipe } from '../lib/wipe.svelte.js';

  // drawings: { key, value }: what players draw, straight from the room
  // since: performance.now() when this phase began (null: the page opened halfway through it)
  let { game, s, avatars, now, extra = null, drawings = null, since = null } = $props();

  const GAMES = {
    lobby: () => import('../lib/studio3d/lobby.js'),
    teamdraw: () => import('../lib/studio3d/teamdraw.js'),
    intro: () => import('../lib/studio3d/intro.js'),
    end: () => import('../lib/studio3d/end.js'),
    board: () => import('../lib/studio3d/board.js'),
    wedge: () => import('../lib/studio3d/wedge.js'),
    showdown: () => import('../lib/studio3d/showdown.js'),
    closest: () => import('../lib/studio3d/closest.js'),
    fakeout: () => import('../lib/studio3d/fakeout.js'),
    oddone: () => import('../lib/studio3d/oddone.js'),
    hottake: () => import('../lib/studio3d/hottake.js'),
    whowrote: () => import('../lib/studio3d/whowrote.js'),
    know: () => import('../lib/studio3d/know.js'),
    timeline: () => import('../lib/studio3d/timeline.js'),
    top5: () => import('../lib/studio3d/top5.js'),
    hilo: () => import('../lib/studio3d/hilo.js'),
    ladder: () => import('../lib/studio3d/ladder.js'),
    buckets: () => import('../lib/studio3d/buckets.js'),
    peek: () => import('../lib/studio3d/peek.js'),
    hum: () => import('../lib/studio3d/hum.js'),
    jokes: () => import('../lib/studio3d/jokes.js'),
    reflex: () => import('../lib/studio3d/reflex.js'),
    auction: () => import('../lib/studio3d/auction.js'),
    blackjack: () => import('../lib/studio3d/blackjack.js'),
    pindrop: () => import('../lib/studio3d/pindrop.js'),
    mix: () => import('../lib/studio3d/mix.js'),
    caption: () => import('../lib/studio3d/caption.js'),
    emoji: () => import('../lib/studio3d/emoji.js'),
    doodle: () => import('../lib/studio3d/doodle.js'),
    scribble: () => import('../lib/studio3d/scribble.js'),
    sketch: () => import('../lib/studio3d/sketch.js')
  };

  let box = $state(null);
  let engine = $state.raw(null);
  let rules = $state.raw(null); // { game, mod }: the rules that are loaded
  let ready = $state(false);

  onMount(() => {
    if (!canWebGL()) { studio3d.failed = true; return; }
    let gone = false;
    (async () => {
      try {
        const [{ BoothStage }, { fontsReady }, first] = await Promise.all([
          import('../lib/studio3d/booths.js'),
          import('../lib/studio3d/kit.js'),
          GAMES[game]()
        ]);
        await fontsReady();
        if (gone) return;
        engine = new BoothStage(box, first, {
          force: forced3D(),
          voice: () => lewis,
          onSlow: () => { studio3d.failed = true; },
          onAnchor: (a) => { studio3d.anchor = a; },
          onEmote: (e) => sfx.emote(e),
          onPhoto: () => sfx.shutter()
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
  $effect(() => { engine?.setDrawings(drawings); });
  $effect(() => {
    const g = game;
    GAMES[g]().then((mod) => { if (g === game) rules = { game: g, mod }; })
      .catch((e) => { console.warn('3D studio unavailable', e); studio3d.failed = true; });
  });
  // The picture waits until a colour wipe covers it, like the 2D screens do
  $effect(() => {
    if (!engine || rules?.game !== game || wipe.hide) return;
    engine.play(rules.mod);
    engine.update($state.snapshot(s), $state.snapshot(avatars), $state.snapshot(extra), since);
  });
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
