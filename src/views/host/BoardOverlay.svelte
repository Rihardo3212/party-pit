<script>
  // Brain Board in the 3D studio: everything else is drawn in 3D, this is the TV banner on top
  // that says what's happening (whose pick, buzz now, who's answering).
  import StudioBanner from '../../components/StudioBanner.svelte';

  let { s } = $props();

  const cur = $derived(s.current);
  const fin = $derived(s.final);
  const U = (id) => (id && s.units[id] ? s.units[id] : null);
  const P = (id) => (id && s.players[id] ? s.players[id] : null);
  const ph = $derived(s.phase);
</script>

<section class="overlay">
  {#if ph === 'board' && U(s.turn)}
    {@const t = U(s.turn)}
    {#key s.turn}
      <StudioBanner>
        <b class="who" style="--u:{t.color}">{t.name}</b> {s.teamMode ? 'pick' : 'picks'} the next question{#if s.board.comeback}<small class="tag">🆘 Comeback pick!</small>{/if}
      </StudioBanner>
    {/key}
  {:else if ph === 'question' && cur}
    {#if !cur.open}
      <StudioBanner tone="dim" pop={false}>Read it… buzzers open soon</StudioBanner>
    {:else}
      <StudioBanner tone="go" pop={false}>BUZZ NOW!</StudioBanner>
    {/if}
  {:else if ph === 'answer' && cur}
    {@const u = U(cur.buzzUnit)}
    {@const b = P(cur.buzzer)}
    {#key cur.buzzer}
      <StudioBanner ring={u?.color}>
        <b class="who" style="--u:{u?.color}">{b?.name || u?.name}</b>{s.teamMode && u ? ` (${u.name})` : ''} is answering…
      </StudioBanner>
    {/key}
  {:else if ph === 'reveal' && cur}
    {@const w = U(cur.winner) || (cur.result === 'correct' ? U(cur.buzzUnit) : null)}
    {#if cur.result === 'correct' && w}
      <StudioBanner tone="ok">✅ <b class="who" style="--u:{w.color}">{w.name}</b> got it! <b>+{cur.value}</b></StudioBanner>
    {:else}
      <StudioBanner>The answer: <b>{cur.answer}</b></StudioBanner>
    {/if}
  {:else if ph === 'finalBet' && fin}
    <StudioBanner>⚡ Final round: <b>bet on your phones!</b></StudioBanner>
    <div class="sub pop-in">Bet up to your score, or up to 500 if you're low.</div>
  {:else if ph === 'finalQ' && fin}
    <StudioBanner tone="go" pop={false}>Answer on your phone!</StudioBanner>
  {:else if ph === 'finalReveal' && fin}
    {#if fin.revealIdx >= 0}
      <StudioBanner tone="ok">✅ <b>{fin.answer}</b></StudioBanner>
    {:else}
      <StudioBanner tone="drum" pop={false}>🥁 Drumroll please…</StudioBanner>
    {/if}
  {/if}
</section>

<style>
  .overlay {
    display: flex; flex-direction: column; align-items: center; gap: 0.5rem;
    padding-top: 0.1rem; pointer-events: none; position: relative; z-index: 1;
  }
  .sub {
    font-size: 1.15rem; font-weight: 800; color: #fff;
    background: rgba(20, 8, 56, 0.7); border-radius: 99px; padding: 0.25rem 1rem;
  }
</style>
