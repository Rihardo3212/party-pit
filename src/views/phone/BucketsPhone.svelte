<script>
  import ReactBar from '../../components/ReactBar.svelte';
  import { sfx } from '../../lib/sound.js';

  let { s, id, send, now, react } = $props();

  const b = $derived(s.buckets);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const locked = $derived(!!b?.locked?.[id]);
  const res = $derived(b?.results?.[id]);
  const myUnit = $derived(s.players[id]?.unit);
  const ready = $derived(!!b && now >= b.startAt);
  const sides = $derived(b?.left && b?.right ? [b.left, b.right] : []);

  let myPick = $state(null);
  let lastRound = null;
  $effect(() => {
    if (b && b.round !== lastRound) { lastRound = b.round; myPick = null; }
  });

  function pick(i) {
    myPick = i;
    sfx.pick();
    navigator.vibrate?.(35);
    send('bkpick', { i });
  }
</script>

{#if b && sides.length === 2}
  {#if s.phase === 'bkq'}
    {#if locked || myPick !== null}
      {@const chosen = sides[myPick ?? 0]}
      <div class="stack center pop-in">
        <div class="bigemoji">{chosen?.icon || '🔒'}</div>
        <h2>{chosen ? chosen.label : 'Locked in!'}</h2>
        <p class="muted">Waiting for the reveal… {secs(b.until)}</p>
        <ReactBar onReact={react} />
      </div>
    {:else}
      <div class="stack">
        <p class="qmini">🗂️ {b.round} of {b.rounds} · ⏱ {secs(b.until)}</p>
        <p class="theme">{b.title}</p>
        <h2 class="center-text">{b.item}</h2>
        {#each sides as bk, i}
          <button class="side" style="--c:{bk.color}" disabled={!ready} onclick={() => pick(i)}>
            <span class="e">{bk.icon}</span><span>{bk.label}</span>
          </button>
        {/each}
      </div>
    {/if}

  {:else if s.phase === 'bkreveal'}
    <div class="stack center pop-in">
      <div class="bigemoji">{res?.right ? '✅' : b.picks[id] !== undefined ? '❌' : '🐢'}</div>
      <h2>{res?.right ? 'Spot on!' : b.picks[id] !== undefined ? 'Wrong bucket!' : 'Too slow!'}</h2>
      {#if b.note}<p class="muted center-text">{b.note}</p>{/if}
      {#if res?.pts}<p class="pts">+{res.pts}</p>{/if}
      {#if s.streak?.[myUnit] >= 2}<p class="fire">🔥 {s.streak[myUnit]} in a row!</p>{/if}
      <ReactBar onReact={react} />
    </div>
  {/if}
{/if}

<style>
  .theme { margin: 0; text-align: center; font-weight: 900; color: var(--sun); font-size: 0.9rem; }
  .side {
    display: flex; align-items: center; gap: 0.85rem; width: 100%; min-height: 6.2rem;
    border-radius: 26px; cursor: pointer; background: var(--line-bg); border: 3px solid var(--c);
    color: #fff; font: inherit; font-family: var(--font-display); font-size: 1.55rem; text-align: left; padding: 0.8rem 1.1rem;
    transition: transform 0.14s, background 0.2s;
  }
  .side:active:not(:disabled) { transform: scale(0.96); background: var(--c); }
  .side:disabled { opacity: 0.5; }
  .e { font-size: 2.5rem; }
  .pts { font-family: var(--font-display); font-size: 2.2rem; color: var(--green); margin: 0; }
  .fire { margin: 0; font-family: var(--font-display); font-size: 1.4rem; color: #f97316; }
</style>
