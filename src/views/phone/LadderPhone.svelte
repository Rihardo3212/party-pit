<script>
  import ReactBar from '../../components/ReactBar.svelte';
  import { STEPS } from '../../engine/ladder.js';
  import { sfx } from '../../lib/sound.js';

  let { s, id, send, now, react } = $props();

  const l = $derived(s.ladder);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const mine = $derived(l?.picks?.[id]);
  const res = $derived(l?.results?.[id]);
  const shown = $derived(l ? l.clues.length : 0);
  const worth = $derived(STEPS[Math.max(0, shown - 1)] || 0);
  const LETTERS = 'ABCDEF';
  let sure = $state(null); // the option tapped once, waiting for the second tap to lock in
  let lastRound = null; // a new mystery forgets the first tap (other state updates must not)
  $effect(() => { const r = l?.round; if (r !== lastRound) { lastRound = r; sure = null; } });

  function tap(i) {
    if (sure !== i) { sure = i; sfx.tick(); return; }
    sfx.pick();
    navigator.vibrate?.(40);
    send('lpick', { i });
  }
</script>

{#if l}
  {#if s.phase === 'lclue'}
    {#if mine}
      <div class="stack center pop-in">
        <div class="bigemoji">🔒</div>
        <h2>Locked in on clue {mine.at + 1}!</h2>
        <p class="answertext">{l.options[mine.i]}</p>
        <p class="muted">Worth {STEPS[mine.at]} if you're right. Watch the clues…</p>
        <ReactBar onReact={react} />
      </div>
    {:else}
      <div class="stack">
        <p class="qmini">🪜 Clue {shown} of 5 · worth <b>{worth}</b> · ⏱ {secs(l.until)}</p>
        <p class="clue">{l.clues[shown - 1]}</p>
        <p class="muted center-text tip">Tap an answer, then tap again to lock it in.</p>
        {#each l.options as o, i}
          <button class="opt" class:sure={sure === i} onclick={() => tap(i)}>
            <span class="coin l{i % 4}">{LETTERS[i]}</span>{o}{#if sure === i}<span class="go">🔒 Lock</span>{/if}
          </button>
        {/each}
      </div>
    {/if}

  {:else if s.phase === 'lreveal'}
    <div class="stack center pop-in">
      <div class="bigemoji">{res?.right ? '🎉' : mine ? '😬' : '🐢'}</div>
      <h2>{res?.right ? `Right on clue ${mine.at + 1}!` : mine ? 'Not this time' : 'Too slow!'}</h2>
      {#if res?.pts}<p class="pts">+{res.pts}</p>{/if}
      <p class="muted">It was</p>
      <p class="answertext">{l.options[l.answer]}</p>
      {#if s.streak?.[s.players[id]?.unit] >= 2}<p class="fire">🔥 {s.streak[s.players[id].unit]} in a row!</p>{/if}
      <ReactBar onReact={react} />
    </div>
  {/if}
{/if}

<style>
  .clue {
    margin: 0; background: #fff; color: var(--paper-ink); border-radius: 20px; padding: 0.8rem 1rem; font-weight: 800; font-size: 1.15rem;
    text-align: center; box-shadow: 0 5px 0 var(--paper-edge);
  }
  .tip { margin: 0; font-size: 0.85rem; }
  .opt { width: 100%; font-size: 1.1rem; }
  .opt.sure { background: #fff; color: var(--paper-ink); box-shadow: 0 0 0 4px var(--sun), 0 6px 0 var(--paper-edge); }
  .opt.sure > .coin { background: var(--oc); color: #fff; }
  .go { margin-left: auto; font-family: var(--font-display); color: #0ea5e9; }
  .pts { font-family: var(--font-display); font-size: 2.2rem; color: var(--green); margin: 0; }
  .fire { margin: 0; font-family: var(--font-display); font-size: 1.4rem; color: #f97316; }
</style>
