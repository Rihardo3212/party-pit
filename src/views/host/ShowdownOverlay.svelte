<script>
  // Showdown in the 3D studio: the TV banner on top (where the wheel landed, bets coming in,
  // who got it, the final's stars). The wheel, cards, question and stars are drawn in 3D.
  import StudioBanner from '../../components/StudioBanner.svelte';
  import { catById } from '../../engine/showdown.js';

  let { s, now } = $props();

  const sd = $derived(s.sd);
  const f = $derived(sd?.final);
  const ph = $derived(s.phase);
  const U = (id) => (id && s.units[id] ? s.units[id] : null);
  const cat = $derived(sd?.cat ? catById(sd.cat) : null);
  const landed = $derived(ph === 'sdspin' && now >= (sd?.until || 0) - 450);
  const betsIn = $derived(sd ? s.unitOrder.filter((u) => sd.bets?.[u]).length : 0);
  const winners = $derived(sd ? s.unitOrder.filter((u) => sd.results?.[u]?.right).map(U) : []);
  const crowdFor = (uid) => Object.values(f?.crowdBacks || {}).filter((x) => x === uid).length;
</script>

<section class="overlay">
  {#if !sd}
    <!-- nothing yet -->
  {:else if ph === 'sdspin'}
    {#if landed && cat}
      <StudioBanner bg={cat.color}>{cat.icon} {cat.name}!</StudioBanner>
    {:else}
      <StudioBanner tone="dim" pop={false}>Question {sd.round} of {sd.rounds} · spinning…</StudioBanner>
    {/if}
  {:else if ph === 'sdchoose' && U(sd.chooser)}
    {@const ch = U(sd.chooser)}
    <StudioBanner tone="drum" ring={ch.color}>
      <b class="who" style="--u:{ch.color}">{ch.name}</b> {s.teamMode ? 'pick' : 'picks'} on {s.teamMode ? 'their phones' : 'their phone'}!
    </StudioBanner>
  {:else if ph === 'sdbet'}
    <StudioBanner tone="go" pop={false}>🎲 Bet on your phone! <b>{betsIn} of {s.unitOrder.length}</b> locked in</StudioBanner>
  {:else if ph === 'sdq'}
    <StudioBanner tone="go" pop={false}>Everyone answers on their phone!</StudioBanner>
  {:else if ph === 'sdreveal'}
    {#if winners.length}
      <StudioBanner tone="ok">
        ✅ {#each winners as u, i (u.name)}{i ? (i === winners.length - 1 ? ' & ' : ', ') : ''}<b class="who" style="--u:{u.color}">{u.name}</b>{/each}
        {winners.length === 1 && !s.teamMode ? 'gets' : 'get'} it!
      </StudioBanner>
    {:else}
      <StudioBanner tone="dim">😬 Nobody got that one</StudioBanner>
    {/if}
  {:else if ph === 'sdback' && f}
    <StudioBanner tone="drum">
      <b class="who" style="--u:{U(f.a)?.color}">{U(f.a)?.name}</b> VS <b class="who" style="--u:{U(f.b)?.color}">{U(f.b)?.name}</b>
    </StudioBanner>
  {:else if ph === 'sdfq'}
    <StudioBanner tone="go" pop={false}>⭐ Finalists: fastest right answer wins a star!</StudioBanner>
  {:else if ph === 'sdfreveal' && f}
    {#if f.point && U(f.point)}
      {@const u = U(f.point)}
      <StudioBanner tone="ok">⭐ Star for <b class="who" style="--u:{u.color}">{u.name}</b>!</StudioBanner>
    {:else}
      <StudioBanner tone="dim">😬 No star this time</StudioBanner>
    {/if}
  {:else if ph === 'sdfwin' && f?.winner && U(f.winner)}
    <StudioBanner tone="ok">
      🎉 What a final!{#if crowdFor(f.winner)}<small class="tag">👀 {crowdFor(f.winner)} in the crowd called it!</small>{/if}
    </StudioBanner>
  {/if}
</section>

<style>
  .overlay {
    display: flex; flex-direction: column; align-items: center; gap: 0.5rem;
    padding-top: 0.1rem; pointer-events: none; position: relative; z-index: 1;
  }
</style>
