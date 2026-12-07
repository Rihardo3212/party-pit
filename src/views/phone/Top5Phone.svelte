<script>
  import ReactBar from '../../components/ReactBar.svelte';
  import { sfx } from '../../lib/sound.js';

  let { s, id, send, now, react } = $props();

  const t = $derived(s.top5);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const locked = $derived(!!t?.locked?.[id]);
  const res = $derived(t?.results?.[id]);
  let picks = $state([]);
  let round = 0;
  $effect(() => {
    if (t && t.round !== round) { round = t.round; picks = [...(t.picks?.[id] || [])]; }
  });

  function toggle(i) {
    if (picks.includes(i)) picks = picks.filter((x) => x !== i);
    else if (picks.length < 5) picks = [...picks, i];
    else { navigator.vibrate?.([20, 30, 20]); return; }
    sfx.tick();
    send('t5lock', { picks, done: false }); // counts if time runs out
  }
  function lock() {
    sfx.pick();
    navigator.vibrate?.(40);
    send('t5lock', { picks, done: true });
  }
</script>

{#if t}
  {#if s.phase === 't5pick'}
    {#if locked}
      <div class="stack center pop-in">
        <div class="bigemoji">🔒</div>
        <h2>Locked in!</h2>
        <div class="mine">{#each t.picks[id] || [] as i}<span class="chosen">{t.options[i]}</span>{/each}</div>
        <p class="muted">Waiting for the others… {secs(t.until)}</p>
        <ReactBar onReact={react} />
      </div>
    {:else}
      <div class="stack">
        <p class="qmini">🏅 {picks.length} / 5 picked · ⏱ {secs(t.until)}</p>
        <h3 class="center-text">{t.q}</h3>
        <div class="grid">
          {#each t.options as o, i}
            <button class="pick" class:on={picks.includes(i)} onclick={() => toggle(i)}>{picks.includes(i) ? '✓ ' : ''}{o}</button>
          {/each}
        </div>
        <button class="btn green big block" disabled={!picks.length} onclick={lock}>🔒 Lock in {picks.length < 5 ? `(${picks.length})` : ''}</button>
      </div>
    {/if}

  {:else if s.phase === 't5reveal'}
    <div class="stack center pop-in">
      <div class="bigemoji">{res?.n === 5 ? '🏆' : res?.n >= 3 ? '👏' : '😅'}</div>
      <h2>{res ? `${res.n} out of 5!` : 'No picks this time'}</h2>
      {#if res?.pts}<p class="pts">+{res.pts}</p>{/if}
      <p class="muted">Watch the big screen for the real top 5.</p>
      <ReactBar onReact={react} />
    </div>
  {/if}
{/if}

<style>
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  .pick {
    border: none; font: inherit; font-weight: 900; font-size: 1rem; line-height: 1.15; min-height: 3.2rem; padding: 0.5rem 0.6rem;
    border-radius: 16px; background: #fff; color: var(--paper-ink); cursor: pointer; transition: transform 0.15s, background 0.2s;
    box-shadow: 0 5px 0 var(--paper-edge);
  }
  .pick:active { transform: scale(0.95); }
  .pick.on { background: var(--surface-hi); color: #fff; box-shadow: 0 0 0 3px #fff, 0 5px 0 var(--edge); }
  .mine { display: flex; flex-wrap: wrap; gap: 0.4rem; justify-content: center; }
  .chosen { background: var(--surface-hi); color: #fff; border-radius: 99px; padding: 0.2rem 0.8rem; font-weight: 900; }
  .pts { font-family: var(--font-display); font-size: 2.2rem; color: var(--green); margin: 0; }
</style>
