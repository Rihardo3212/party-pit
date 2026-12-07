<script>
  // Score cards along the bottom: they count up, race into score order, and +points fly up from them.
  import { tv } from '../../lib/tv.svelte.js';
  import { untrack } from 'svelte';
  import { flip } from 'svelte/animate';
  import { backOut } from 'svelte/easing';
  import Avatar from '../../components/Avatar.svelte';
  import Pie from '../../components/Pie.svelte';
  import CountUp from '../../components/CountUp.svelte';
  import { reduced } from '../../lib/motion.js';

  let { s, avatars, here } = $props();
  const order = $derived(s.unitOrder);
  // Highest score first; ties keep the join order.
  const units = $derived(
    order.map((id, i) => ({ id, i, ...s.units[id] })).sort((a, b) => (b.score || 0) - (a.score || 0) || a.i - b.i)
  );
  const cur = $derived(s.current);
  const unitHere = (u) => (u.members || []).some(here);
  const busy = (uid) => {
    if (s.phase === 'answer') return cur?.buzzUnit === uid;
    if (s.phase === 'board') return s.turn === uid;
    if (s.phase === 'ddraw' || s.phase === 'dchoose') return s.players[s.doodle?.drawer]?.unit === uid;
    return false;
  };

  // Floating "+300" bubbles when a score changes.
  let floats = $state([]);
  let prev = {};
  let fid = 0;
  $effect(() => {
    const next = {};
    for (const u of units) next[u.id] = u.score || 0;
    untrack(() => {
      for (const [id, v] of Object.entries(next)) {
        const d = v - (prev[id] ?? v);
        if (d) {
          const f = { id: ++fid, uid: id, d };
          floats = [...floats, f];
          setTimeout(() => (floats = floats.filter((x) => x.id !== f.id)), 1600);
        }
      }
      prev = next;
    });
  });
  const fdur = reduced() ? 0 : 650;

  // Size: the cards are made for a 1080p screen. Shorter screens (laptops) shrink them a bit
  // (down to 90%) so the game above keeps its room, and the row always fits the width (down to 60%).
  let avail = $state(0);
  let natW = $state(0);
  let natH = $state(0);
  let winH = $state(1080);
  const kh = $derived(Math.max(0.9, Math.min(1, winH / tv.z / 1080)));
  const kw = $derived(avail && natW ? avail / natW : 1);
  const k = $derived(Math.max(0.6, Math.min(kh, kw)));
</script>

<svelte:window bind:innerHeight={winH} />

<div class="fitbar" bind:clientWidth={avail} style:height={natH ? `${Math.ceil(natH * k)}px` : null}>
<footer class="scores" bind:offsetWidth={natW} bind:offsetHeight={natH} style:transform={k < 1 ? `scale(${k})` : null}>
  {#each units as u, rank (u.id)}
    <div
      class="sc"
      class:busy={busy(u.id)}
      class:lead={rank === 0 && (u.score || 0) > 0 && units.length > 1}
      class:out={cur?.lockedOut?.[u.id] && (s.phase === 'question' || s.phase === 'answer')}
      style="--c:{u.color}"
      animate:flip={{ duration: fdur, easing: backOut }}
    >
      <span class="bob" style="animation-delay:{-u.i * 0.37}s">
        <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={60} dim={!unitHere(u)} />
      </span>
      <div>
        <div class="sname">{u.name}</div>
        <div class="spts" class:neg={u.score < 0}><CountUp value={u.score || 0} /></div>
      </div>
      {#if (s.settings.sub || s.settings.game) === 'wedge'}<Pie wedges={u.wedges} size={46} />{/if}
      {#each floats.filter((f) => f.uid === u.id) as f (f.id)}
        <span class="float" class:minus={f.d < 0}>{f.d > 0 ? '+' : '−'}{Math.abs(f.d)}</span>
      {/each}
      {#if rank === 0 && (u.score || 0) > 0 && units.length > 1}<span class="crown">👑</span>{/if}
      {#if (s.streak?.[u.id] || 0) >= 2}{#key s.streak[u.id]}<span class="fire pop-in" title="Right in a row">🔥{s.streak[u.id]}</span>{/key}{/if}
    </div>
  {/each}
</footer>
</div>

<style>
  .fitbar { flex: 1; min-width: 0; display: flex; justify-content: center; align-items: flex-end; }
  .scores {
    flex: none; width: max-content; display: flex; gap: 1rem; padding: 0.9rem 1rem 1rem;
    position: relative; z-index: 2; transform-origin: bottom center;
  }
  .sc {
    position: relative;
    display: flex; align-items: center; gap: 0.75rem; color: #fff;
    background: rgba(255, 255, 255, 0.12);
    box-shadow: 0 5px 0 rgba(8, 2, 36, 0.35);
    /* Rounded rectangle whose corners follow the avatar's (30% of 60px + the padding), so the
       square avatar sits inside the card instead of poking out of a round pill. */
    border-radius: 26px; padding: 8px 1.4rem 10px 8px;
    transition: transform 0.35s cubic-bezier(0.2, 1.6, 0.4, 1), box-shadow 0.25s, opacity 0.25s;
  }
  .sc.busy { transform: translateY(-8px) scale(1.05); background: rgba(255, 255, 255, 0.2); box-shadow: 0 0 0 4px var(--c), 0 0 26px var(--c), 0 5px 0 rgba(8, 2, 36, 0.35); }
  .sc.out { opacity: 0.4; }
  .bob { display: inline-block; animation: bob 2.6s ease-in-out infinite; }
  @keyframes bob { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-5px) rotate(2deg); } }
  .sname { font-weight: 800; font-size: 1.1rem; opacity: 0.85; }
  .spts { font-family: var(--font-display); font-size: 1.9rem; line-height: 1; color: var(--sun); }
  .spts.neg { color: #ff8a94; }
  .fire {
    position: absolute; top: -14px; right: 6px; background: #f97316; color: #fff; font-family: var(--font-display);
    font-size: 1rem; border-radius: 999px; padding: 0 0.5rem 0.05rem; box-shadow: 0 4px 0 color-mix(in srgb, #f97316 60%, #1a0640);
  }
  .crown { position: absolute; top: -21px; left: 9px; font-size: 1.7rem; transform: rotate(-14deg); animation: crown 0.6s cubic-bezier(0.2, 1.8, 0.4, 1) both; }
  @keyframes crown { from { transform: translateY(-20px) rotate(-40deg) scale(0.3); opacity: 0; } }
  .float {
    position: absolute; left: 50%; top: -6px; font-family: var(--font-display); font-size: 2rem; color: #fff;
    background: var(--green); border-radius: 999px; padding: 0 0.6rem 0.08rem; white-space: nowrap;
    box-shadow: 0 6px 16px -4px rgba(0, 0, 0, 0.4); pointer-events: none;
    animation: fly 1.6s cubic-bezier(0.2, 1.2, 0.4, 1) both;
  }
  .float.minus { background: var(--red); }
  @keyframes fly {
    0% { transform: translate(-50%, 10px) scale(0.3); opacity: 0; }
    18% { transform: translate(-50%, -34px) scale(1.15); opacity: 1; }
    70% { transform: translate(-50%, -52px) scale(1); opacity: 1; }
    100% { transform: translate(-50%, -76px) scale(0.9); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .bob, .float, .crown { animation: none !important; }
  }
</style>
