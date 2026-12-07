<script>
  import ReactBar from '../../components/ReactBar.svelte';
  import { sfx } from '../../lib/sound.js';

  let { s, id, send, now, react } = $props();

  const h = $derived(s.hilo);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const mine = $derived(h?.picks?.[id]);
  const res = $derived(h?.results?.[id]);
  const myUnit = $derived(s.players[id]?.unit);
  const ready = $derived(!!h && now >= h.startAt);

  function pick(i) {
    sfx.pick();
    navigator.vibrate?.(35);
    send('hlpick', { i });
  }
</script>

{#if h && h.items.length === 2}
  {#if s.phase === 'hlq'}
    {#if mine !== undefined}
      <div class="stack center pop-in">
        <div class="bigemoji">{h.items[mine].e}</div>
        <h2>{h.items[mine].name}</h2>
        <p class="muted">Locked in! {secs(h.until)}</p>
        <ReactBar onReact={react} />
      </div>
    {:else}
      <div class="stack">
        <p class="qmini">⚖️ {h.round} of {h.rounds} · ⏱ {secs(h.until)}</p>
        <h2 class="center-text">{h.q}</h2>
        {#each h.items as it, i}
          <button class="side" class:b={i === 1} disabled={!ready} onclick={() => pick(i)}>
            <span class="e">{it.e}</span><span>{it.name}</span>
          </button>
        {/each}
      </div>
    {/if}

  {:else if s.phase === 'hlreveal'}
    <div class="stack center pop-in">
      <div class="bigemoji">{res?.right ? '✅' : mine !== undefined ? '❌' : '🐢'}</div>
      <h2>{res?.right ? 'Right!' : mine !== undefined ? 'Wrong!' : 'Too slow!'}</h2>
      {#if res?.pts}<p class="pts">+{res.pts}</p>{/if}
      {#if s.streak?.[myUnit] >= 2}<p class="fire">🔥 {s.streak[myUnit]} in a row!</p>{/if}
      <ReactBar onReact={react} />
    </div>
  {/if}
{/if}

<style>
  .side {
    display: flex; align-items: center; gap: 0.8rem; width: 100%; min-height: 6.5rem; border: none; border-radius: 26px; cursor: pointer;
    background: #2f8cff; color: #fff; font: inherit; font-family: var(--font-display); font-size: 1.5rem; text-align: left; padding: 0.8rem 1.1rem;
    box-shadow: 0 6px 0 color-mix(in srgb, #2f8cff 60%, #1a0640); transition: transform 0.15s;
  }
  .side.b { background: #ff3b4f; box-shadow: 0 6px 0 color-mix(in srgb, #ff3b4f 60%, #1a0640); }
  .side:active:not(:disabled) { transform: scale(0.96); }
  .side:disabled { opacity: 0.5; }
  .e { font-size: 2.6rem; }
  .pts { font-family: var(--font-display); font-size: 2.2rem; color: var(--green); margin: 0; }
  .fire { margin: 0; font-family: var(--font-display); font-size: 1.4rem; color: #f97316; }
</style>
