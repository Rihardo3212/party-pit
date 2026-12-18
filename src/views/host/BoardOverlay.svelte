<script>
  // Brain Board on the 3D studio: everything else is drawn in 3D, this is the TV-style
  // banner at the top that says what's happening (whose pick, buzz now, who's answering).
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
      <div class="banner pop-in"><i class="plate">
        <span><b class="who" style="--u:{t.color}">{t.name}</b> {s.teamMode ? 'pick' : 'picks'} the next question{#if s.board.comeback}<small class="cb">🆘 Comeback pick!</small>{/if}</span>
      </i></div>
    {/key}
  {:else if ph === 'question' && cur}
    {#if !cur.open}
      <div class="banner dim"><i class="plate"><span>Read it… buzzers open soon</span></i></div>
    {:else}
      <div class="banner go"><i class="plate"><span>BUZZ NOW!</span></i></div>
    {/if}
  {:else if ph === 'answer' && cur}
    {@const u = U(cur.buzzUnit)}
    {@const b = P(cur.buzzer)}
    {#key cur.buzzer}
      <div class="banner pop-in" style="--c:{u?.color}"><i class="plate">
        <span><b class="who" style="--u:{u?.color}">{b?.name || u?.name}</b>{s.teamMode && u ? ` (${u.name})` : ''} is answering…</span>
      </i></div>
    {/key}
  {:else if ph === 'reveal' && cur}
    {@const w = U(cur.winner) || (cur.result === 'correct' ? U(cur.buzzUnit) : null)}
    <div class="banner pop-in" class:ok={cur.result === 'correct'}><i class="plate">
      {#if cur.result === 'correct' && w}
        <span>✅ <b class="who" style="--u:{w.color}">{w.name}</b> got it! <b>+{cur.value}</b></span>
      {:else}
        <span>The answer: <b>{cur.answer}</b></span>
      {/if}
    </i></div>
  {:else if ph === 'finalBet' && fin}
    <div class="banner pop-in"><i class="plate"><span>⚡ Final round: <b>bet on your phones!</b></span></i></div>
    <div class="sub pop-in">Bet up to your score, or up to 500 if you're low.</div>
  {:else if ph === 'finalQ' && fin}
    <div class="banner go"><i class="plate"><span>Answer on your phone!</span></i></div>
  {:else if ph === 'finalReveal' && fin}
    {#if fin.revealIdx >= 0}
      <div class="banner pop-in ok"><i class="plate"><span>✅ <b>{fin.answer}</b></span></i></div>
    {:else}
      <div class="banner drum"><i class="plate"><span>🥁 Drumroll please…</span></i></div>
    {/if}
  {/if}
</section>

<style>
  .overlay {
    display: flex; flex-direction: column; align-items: center; gap: 0.5rem;
    padding-top: 0.1rem; pointer-events: none; position: relative; z-index: 1;
  }
  /* Broadcast-style banner: slanted, glossy, gold rim */
  .banner { --c: transparent; --bg: linear-gradient(90deg, #ff3b4f, #c04cfd 60%, #6d5dfc); }
  .plate {
    display: block; position: relative; overflow: hidden; font-style: normal;
    transform: skewX(-12deg);
    background: var(--bg);
    border: 3px solid var(--sun);
    border-radius: 10px; padding: 0.35rem 2.1rem 0.45rem;
    font-family: var(--font-display); font-size: 1.9rem; color: #fff; white-space: nowrap;
    box-shadow: 0 6px 0 #4a1aa8, 0 16px 30px rgba(0, 0, 0, 0.45), 0 0 0 6px var(--c);
  }
  .plate::after {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0) 55%);
  }
  .plate span { display: inline-block; transform: skewX(12deg); text-shadow: 0 3px 0 rgba(40, 10, 90, 0.55); }
  .plate b { font-weight: 400; color: var(--sun); }
  /* A player's name: a little tag in their colour, readable on any banner colour */
  .plate .who {
    color: #fff; background: var(--u, #2a176e); border-radius: 8px; padding: 0 0.45rem 0.05rem;
    box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.25), 0 0 0 2px rgba(255, 255, 255, 0.85);
  }
  .plate .cb {
    font-size: 1.05rem; background: #f97316; border-radius: 99px; padding: 0.1rem 0.7rem;
    margin-left: 0.7rem; vertical-align: middle; text-shadow: none;
  }
  .dim .plate { background: rgba(30, 14, 82, 0.8); border-color: rgba(255, 255, 255, 0.35); box-shadow: 0 6px 0 rgba(20, 8, 56, 0.8); }
  .go { --bg: linear-gradient(90deg, #ff3b4f, #ff7a1a); animation: throb 0.5s ease-in-out infinite alternate; }
  .ok { --bg: linear-gradient(90deg, #15a34a, #22c55e 60%, #14b8a6); }
  .drum { animation: throb 0.25s ease-in-out infinite alternate; }
  .sub {
    font-size: 1.15rem; font-weight: 800; color: #fff;
    background: rgba(20, 8, 56, 0.7); border-radius: 99px; padding: 0.25rem 1rem;
  }
    @media (prefers-reduced-motion: reduce) { .go, .drum { animation: none; } }
</style>
