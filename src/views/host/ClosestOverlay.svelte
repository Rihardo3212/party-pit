<script>
  // Closest Call in the 3D studio: the TV banner on top (how many guesses are in,
  // then who was closest / spot-on). The question, timer and number line are in 3D.
  import StudioBanner from '../../components/StudioBanner.svelte';
  import { formatNum, questionById } from '../../engine/closest.js';

  let { s } = $props();

  const c = $derived(s.close);
  const q = $derived(c ? questionById(c.id) : null);
  const unitText = $derived(c?.unit ? ` ${c.unit}` : '');
  const fmt = (n) => formatNum(n, q);
  const players = $derived(s.order.filter((pid) => s.players[pid]?.unit));
  const locked = $derived(c ? players.filter((pid) => c.guesses?.[pid] !== undefined).length : 0);

  const bestPts = $derived(c ? Math.max(0, ...Object.values(c.gained || {})) : 0);
  const winners = $derived(
    c && bestPts > 0
      ? s.unitOrder.filter((uid) => (c.gained?.[uid] || 0) === bestPts).map((uid) => s.units[uid]).filter(Boolean)
      : []
  );
  const spots = $derived(
    c
      ? players.filter((pid) => c.results?.[pid]?.spot).map((pid) => s.players[pid]).filter(Boolean)
      : []
  );
</script>

<section class="overlay">
  {#if !c || !q}
    <!-- nothing yet -->
  {:else if s.phase === 'cguess'}
    <StudioBanner tone="go" pop={false}>
      🎯 Guess on your phone! <b>{locked} of {players.length}</b> locked in{#if c.double}<small class="tag">⚡ 2× Double points!</small>{/if}
    </StudioBanner>
  {:else if s.phase === 'creveal'}
    {#if spots.length}
      <StudioBanner tone="ok">
        🎯 SPOT ON! {#each spots as p, i (p.name)}{i ? (i === spots.length - 1 ? ' & ' : ', ') : ''}<b class="who" style="--u:{p.color}">{p.name}</b>{/each} <b>+{bestPts}</b>
      </StudioBanner>
    {:else if winners.length}
      <StudioBanner tone="ok">
        🏆 Closest: {#each winners as u, i (u.name)}{i ? (i === winners.length - 1 ? ' & ' : ', ') : ''}<b class="who" style="--u:{u.color}">{u.name}</b>{/each} <b>+{bestPts}</b>
      </StudioBanner>
    {:else if Object.keys(c.guesses || {}).length}
      <StudioBanner tone="dim">😬 Nobody scored! Answer: <b>{fmt(c.answer)}{unitText}</b></StudioBanner>
    {:else}
      <StudioBanner tone="dim">😬 Nobody guessed! Answer: <b>{fmt(c.answer)}{unitText}</b></StudioBanner>
    {/if}
  {/if}
</section>

<style>
  .overlay {
    display: flex; flex-direction: column; align-items: center; gap: 0.5rem;
    padding-top: 0.1rem; pointer-events: none; position: relative; z-index: 1;
  }
</style>
