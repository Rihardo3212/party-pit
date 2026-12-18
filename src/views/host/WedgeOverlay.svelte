<script>
  // Wedge Rush in the 3D studio: the TV banner on top (round, where the wheel landed,
  // what to do, who grabbed the wedge). The wheel, question and pies are drawn in 3D.
  import StudioBanner from '../../components/StudioBanner.svelte';
  import { WEDGES } from '../../content/wedges.js';

  let { s, now } = $props();

  const w = $derived(s.wedge);
  const cat = $derived(w?.spin ? WEDGES[w.spin.to] : null);
  const landed = $derived(!!w?.spin && now >= w.spin.until - 450);
  const comeback = $derived(Object.keys(w?.comeback || {}).map((u) => s.units[u]?.name).filter(Boolean));
</script>

<section class="overlay">
  {#if w && s.phase === 'spin'}
    {#if landed && cat}
      <StudioBanner bg={cat.color}>{cat.icon} {cat.name}!</StudioBanner>
    {:else}
      <StudioBanner tone="dim" pop={false}>Round {w.round} · first to {w.need} wedge{w.need > 1 ? 's' : ''}</StudioBanner>
    {/if}
  {:else if w?.q && s.phase === 'wq'}
    <StudioBanner tone="go" pop={false}>
      {w.q.type === 'num' ? '🎯 Type a number: closest wins!' : 'Everyone answers on their phone!'}{#if comeback.length}<small class="tag">🆘 Comeback: {comeback.join(' & ')}</small>{/if}
    </StudioBanner>
  {:else if w?.q && s.phase === 'wreveal'}
    {#if w.winner && s.units[w.winner] && cat}
      {@const u = s.units[w.winner]}
      <StudioBanner tone="ok">
        🏆 <b class="who" style="--u:{u.color}">{u.name}</b> {s.teamMode ? 'grab' : 'grabs'} the {cat.icon} {cat.name} wedge! <b>+{w.results[w.winner]?.pts || 0}</b>
      </StudioBanner>
    {:else}
      <StudioBanner tone="dim">Nobody won the wedge this time 😬</StudioBanner>
    {/if}
  {/if}
</section>

<style>
  .overlay {
    display: flex; flex-direction: column; align-items: center; gap: 0.5rem;
    padding-top: 0.1rem; pointer-events: none; position: relative; z-index: 1;
  }
</style>
