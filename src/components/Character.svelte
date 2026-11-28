<script>
  // A player's toy figure, drawn live so it can blink, react and pose.
  // full = whole body (podium, team shots); otherwise head and shoulders.
  // nobg = leave out the backdrop (team group shots, where backdrops would cover each other).
  import { charSvg } from '../lib/character.js';

  let { c, mood = 'idle', pose = null, full = false, still = false, nobg = false } = $props();
  const pid = $props.id();
  const uid = 'ch' + pid.replace(/[^a-z0-9]/gi, '');
  const svg = $derived(charSvg(c, { mood, pose, full, uid, still, nobg }));
</script>

<div class="char" class:full>{@html svg}</div>

<style>
  .char { width: 100%; height: 100%; display: grid; place-items: center; }
  .char { overflow: hidden; }
  .char :global(svg) { width: 100%; height: 100%; display: block; overflow: hidden; }

  /* Idle life: blinking (each character on its own clock) */
  .char :global(.bbc .eye) { animation: bbc-blink 4.8s var(--bd, 0s) infinite; }
  @keyframes bbc-blink { 0%, 94%, 100% { transform: scaleY(1); } 96.5% { transform: scaleY(0.08); } }

  /* Faces */
  .char :global(.bbc.m-happy .bbc-head) { animation: bbc-nod 0.42s ease-in-out 4; }
  @keyframes bbc-nod { 50% { transform: translateY(-5px) rotate(3deg); } }
  .char :global(.bbc.m-cheer .bbc-all) { animation: bbc-hop 0.5s cubic-bezier(0.3, 1.4, 0.5, 1) infinite alternate; }
  @keyframes bbc-hop { from { transform: translateY(0); } to { transform: translateY(-12px); } }
  .char :global(.bbc.m-shock .bbc-head) { animation: bbc-shake 0.09s linear 8; }
  @keyframes bbc-shake { 25% { transform: translateX(-3px); } 75% { transform: translateX(3px); } }
  .char :global(.bbc .tear) { animation: bbc-tear 1.4s ease-in infinite; }
  @keyframes bbc-tear { 0% { transform: translateY(-6px); opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(26px); opacity: 0; } }

  /* Poses (full body) */
  .char :global(.bbc .arm-wave) { animation: bbc-wave 0.5s ease-in-out infinite alternate; }
  @keyframes bbc-wave { from { transform: rotate(-12deg); } to { transform: rotate(14deg); } }
  .char :global(.bbc .arm-clap-L) { animation: bbc-clapL 0.32s ease-in-out infinite alternate; }
  .char :global(.bbc .arm-clap-R) { animation: bbc-clapR 0.32s ease-in-out infinite alternate; }
  @keyframes bbc-clapL { to { transform: rotate(14deg); } }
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
    .char :global(.bbc *) { animation: none !important; }
  }
</style>
