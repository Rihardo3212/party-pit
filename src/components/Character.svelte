<script>
  // A player's 3D Nintendo Mii figure, rendered via the shared offscreen Three.js snapshot cache
  // with instant 2D SVG fallback while loading or when WebGL is unavailable.
  // full = whole body (podium, team shots); otherwise head and shoulders.
  // nobg = leave out the backdrop (team group shots, where backdrops would cover each other).
  import { charSvg, partSvg, POSES, cleanChar } from '../lib/character.js';
  import { getCachedMiiSnap, renderMiiSnap } from '../lib/mii-snap.js';

  let { c, mood = 'idle', pose = null, full = false, still = false, nobg = false } = $props();
  const pid = $props.id();
  const uid = 'ch' + pid.replace(/[^a-z0-9]/gi, '');

  const clean = $derived(cleanChar(c));
  const P = $derived(full ? (pose === 'own' ? POSES[clean?.ps ?? 0] : pose || 'idle') : 'idle');
  const svg = $derived(charSvg(c, { mood, pose, full, uid, still, nobg }));
  const bgSvg = $derived(!full && !nobg && clean?.bg > 0 ? partSvg(clean, 'bg', `${uid}b`) : '');

  let snap = $state(null);

  $effect(() => {
    const opts = { mood, pose, full };
    const cached = getCachedMiiSnap(c, opts);
    if (cached) {
      snap = cached;
      return;
    }
    let alive = true;
    renderMiiSnap(c, opts).then((url) => {
      if (alive && url) snap = url;
    });
    return () => { alive = false; };
  });
</script>

<div class="char" class:full>
  {#if snap}
    <div class="mii-wrap m-{mood} p-{P}" class:still>
      {#if bgSvg}
        <div class="mii-bg" aria-hidden="true">{@html bgSvg}</div>
      {/if}
      <img class="mii-img" src={snap} alt="" draggable="false" />
    </div>
  {:else}
    {@html svg}
  {/if}
</div>

<style>
  .char { width: 100%; height: 100%; display: grid; place-items: center; overflow: hidden; }
  .char :global(svg) { width: 100%; height: 100%; display: block; overflow: hidden; }

  /* 3D Mii snapshot container + backdrop + lightweight mood/pose motion */
  .mii-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    display: grid;
    place-items: center;
    overflow: hidden;
  }
  .mii-bg {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
  }
  .mii-bg :global(svg) { width: 100%; height: 100%; display: block; }
  .mii-img {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
    pointer-events: none;
    user-select: none;
  }

  .mii-wrap.m-happy .mii-img { animation: mii-nod 0.42s ease-in-out 4; }
  @keyframes mii-nod { 50% { transform: translateY(-4%) rotate(3deg); } }
  .mii-wrap.m-cheer .mii-img, .mii-wrap.p-cheer .mii-img { animation: mii-hop 0.5s cubic-bezier(0.3, 1.4, 0.5, 1) infinite alternate; }
  @keyframes mii-hop { from { transform: translateY(0); } to { transform: translateY(-6%); } }
  .mii-wrap.m-shock .mii-img { animation: mii-shake 0.09s linear 8; }
  @keyframes mii-shake { 25% { transform: translateX(-3%); } 75% { transform: translateX(3%); } }
  .mii-wrap.p-jump .mii-img { animation: mii-jump 0.7s cubic-bezier(0.3, 0.9, 0.5, 1) infinite alternate; }
  @keyframes mii-jump { from { transform: translateY(0); } to { transform: translateY(-10%); } }
  .mii-wrap.p-flex .mii-img { animation: mii-flex 0.6s ease-in-out infinite alternate; transform-origin: 50% 85%; }
  @keyframes mii-flex { to { transform: scale(1.04, 0.98); } }
  .mii-wrap.still .mii-img { animation: none !important; }

  /* 2D SVG fallback animations */
  .char :global(.bbc .eye) { animation: bbc-blink 4.8s var(--bd, 0s) infinite; }
  @keyframes bbc-blink { 0%, 94%, 100% { transform: scaleY(1); } 96.5% { transform: scaleY(0.08); } }
  .char :global(.bbc.m-happy .bbc-head) { animation: bbc-nod 0.42s ease-in-out 4; }
  @keyframes bbc-nod { 50% { transform: translateY(-5px) rotate(3deg); } }
  .char :global(.bbc.m-cheer .bbc-all) { animation: bbc-hop 0.5s cubic-bezier(0.3, 1.4, 0.5, 1) infinite alternate; }
  @keyframes bbc-hop { from { transform: translateY(0); } to { transform: translateY(-12px); } }
  .char :global(.bbc.m-shock .bbc-head) { animation: bbc-shake 0.09s linear 8; }
  @keyframes bbc-shake { 25% { transform: translateX(-3px); } 75% { transform: translateX(3px); } }
  .char :global(.bbc .tear) { animation: bbc-tear 1.4s ease-in infinite; }
  @keyframes bbc-tear { 0% { transform: translateY(-6px); opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(26px); opacity: 0; } }
  .char :global(.bbc .arm-wave) { animation: bbc-wave 0.5s ease-in-out infinite alternate; }
  @keyframes bbc-wave { from { transform: rotate(-12deg); } to { transform: rotate(14deg); } }
  .char :global(.bbc .arm-clap-L) { animation: bbc-clapL 0.32s ease-in-out infinite alternate; }
  @keyframes bbc-clapL { to { transform: rotate(14deg); } }
  .char :global(.bbc .arm-clap-R) { animation: bbc-clapR 0.32s ease-in-out infinite alternate; }
  @keyframes bbc-clapR { to { transform: rotate(-14deg); } }
  .char :global(.bbc.p-jump .bbc-all) { animation: bbc-jump 0.7s cubic-bezier(0.3, 0.9, 0.5, 1) infinite alternate; }
  @keyframes bbc-jump { from { transform: translateY(0); } to { transform: translateY(-34px); } }
  .char :global(.bbc.p-flex .bbc-all) { animation: bbc-flex 0.6s ease-in-out infinite alternate; transform-origin: 100px 300px; }
  @keyframes bbc-flex { to { transform: scale(1.04, 0.98); } }
  .char :global(.bbc.p-cheer .bbc-all) { animation: bbc-hop 0.5s cubic-bezier(0.3, 1.4, 0.5, 1) infinite alternate; }
  .char :global(.bbc.p-sulk .bbc-head) { animation: none; }
  .char :global(.bbc .prop) { animation: bbc-prop 0.35s linear infinite; }
  @keyframes bbc-prop { 50% { transform: scaleX(-1); } }

  .char :global(.bbc.still *) { animation: none !important; }
  @media (prefers-reduced-motion: reduce) {
    .mii-wrap .mii-img, .char :global(.bbc *) { animation: none !important; }
  }
</style>
