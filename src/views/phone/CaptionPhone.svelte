<script>
  import ReactBar from '../../components/ReactBar.svelte';
  import { MAX_CAP } from '../../engine/caption.js';
  import { sfx } from '../../lib/sound.js';

  let { s, id, send, now, react, priv = null } = $props();

  const c = $derived(s.cap);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const written = $derived(!!c?.written?.[id]);
  const voted = $derived(!!c?.voted?.[id]);
  const inBattle = $derived(!!priv?.cap?.inBattle);
  const gained = $derived(c?.gained?.[id] || 0);

  let text = $state('');
  let sent = $state(false);
  let lastRound = null;
  $effect(() => {
    if (c && c.round !== lastRound) { lastRound = c.round; text = ''; sent = false; }
  });

  function submit(e) {
    e.preventDefault();
    if (!text.trim() || sent) return;
    sent = true;
    sfx.pop();
    send('ccWrite', { text: text.trim() });
  }
  function vote(sideId) {
    sfx.pick();
    navigator.vibrate?.(35);
    send('ccVote', { id: sideId });
  }
</script>

{#if c}
  {#if s.phase === 'ccwrite'}
    {#if written || sent}
      <div class="stack center pop-in">
        <div class="bigemoji">✅</div>
        <h2>Caption sent!</h2>
        <p class="muted">Waiting for everyone else… {secs(c.until)}</p>
        <ReactBar onReact={react} />
      </div>
    {:else}
      <form class="stack" onsubmit={submit}>
        <p class="qmini">📸 Round {c.round} of {c.rounds} · ⏱ {secs(c.until)}</p>
        <img class="thumb" src={`./places/${c.photo}.webp`} alt={c.place} />
        <h3 class="center-text">{c.prompt}</h3>
        <input class="field big" maxlength={MAX_CAP} autocomplete="off" placeholder="Write something funny…" bind:value={text} />
        <button class="btn green big block" disabled={!text.trim()}>Send caption</button>
      </form>
    {/if}

  {:else if s.phase === 'ccvote'}
    {#if inBattle}
      <div class="stack center pop-in">
        <div class="bigemoji bounce">🎭</div>
        <h2>Your caption is in this battle!</h2>
        <p class="muted">Hold your breath while everyone votes… {secs(c.until)}</p>
        <ReactBar onReact={react} />
      </div>
    {:else if voted}
      <div class="stack center pop-in">
        <div class="bigemoji">🗳️</div>
        <h2>Vote locked in!</h2>
        <p class="muted">Waiting for the others… {secs(c.until)}</p>
        <ReactBar onReact={react} />
      </div>
    {:else}
      <div class="stack">
        <p class="qmini">⚔️ Pick the funnier caption · ⏱ {secs(c.until)}</p>
        {#each c.pair as side, i (side.id)}
          <button class="opt" class:b={i === 1} onclick={() => vote(side.id)}>
            <span class="coin l{i}">{'AB'[i]}</span>
            <span class="ot">“{side.text}”</span>
          </button>
        {/each}
      </div>
    {/if}

  {:else if s.phase === 'ccreveal'}
    <div class="stack center pop-in">
      <div class="bigemoji">{gained ? '🏆' : '👏'}</div>
      <h2>{gained ? 'Crowd loved it!' : 'Clash results on the TV!'}</h2>
      {#if gained}<p class="pts">+{gained}</p>{/if}
      <ReactBar onReact={react} />
    </div>
  {/if}
{/if}

<style>
  .thumb { width: 100%; border-radius: 18px; aspect-ratio: 16 / 9; object-fit: cover; display: block; }
  h3 { margin: 0; }
  .opt {
    display: flex; align-items: center; gap: 0.7rem; width: 100%; min-height: 5.5rem;
    border-radius: 22px; padding: 0.85rem 1rem; text-align: left; cursor: pointer;
    --c: #2f8cff; background: var(--line-bg); border: 3px solid var(--c); color: #fff; font: inherit;
    transition: transform 0.14s, background 0.2s;
  }
  .opt.b { --c: #ff4fa3; }
  .opt:active { transform: scale(0.96); background: var(--c); }
  .ot { font-family: var(--font-display); font-size: 1.25rem; line-height: 1.2; word-break: break-word; }
  .pts { font-family: var(--font-display); font-size: 2.2rem; color: var(--green); margin: 0; }
</style>
