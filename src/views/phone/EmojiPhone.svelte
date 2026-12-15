<script>
  import Avatar from '../../components/Avatar.svelte';
  import ReactBar from '../../components/ReactBar.svelte';
  import { DIFFICULTY, EMOJI_PALETTE } from '../../content/emoji.js';
  import { MAX_EMOJIS } from '../../engine/emoji.js';
  import { sfx } from '../../lib/sound.js';

  let { s, id, avatars, send, now, react, priv = null } = $props();

  let guess = $state('');
  let closeFlash = $state(false);
  const e = $derived(s.emoji);
  const amArtist = $derived(e?.drawer === id);
  const artist = $derived(e?.drawer ? { id: e.drawer, ...s.players[e.drawer] } : null);
  const mine = $derived(e?.guessed?.[id]);
  const myChoices = $derived(priv?.emoji?.choices || []);
  const myWord = $derived(priv?.emoji?.word || '');
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));

  let lastClose = 0;
  $effect(() => {
    const c = e?.close?.[id] || 0;
    if (c > lastClose) { closeFlash = true; navigator.vibrate?.(40); setTimeout(() => (closeFlash = false), 1800); }
    lastClose = c;
  });
  let lastRound = null;
  $effect(() => { if (e && e.round !== lastRound) { lastRound = e.round; guess = ''; lastClose = e.close?.[id] || 0; } });
  let wasGuessed = false;
  $effect(() => { if (mine && !wasGuessed) { sfx.correct(); navigator.vibrate?.([40, 30, 120]); } wasGuessed = !!mine; });

  function addEmoji(ch) {
    if (!e || e.emojis.length >= MAX_EMOJIS) return;
    sfx.pop();
    navigator.vibrate?.(15);
    send('eEmoji', { e: ch });
  }
  function submit(ev) {
    ev.preventDefault();
    if (!guess.trim()) return;
    send('eGuess', { text: guess });
    guess = '';
  }
</script>

{#if e && artist}
  {#if s.phase === 'echoose'}
    {#if amArtist}
      <div class="stack">
        <h2 class="center-text">🎭 You give the clues!</h2>
        <p class="muted center-text">Pick a secret phrase · {secs(e.until)}</p>
        {#each myChoices as c, i}
          <button class="word {c.diff}" onclick={() => { sfx.pop(); send('eChoose', { i }); }}>
            <span class="w">{c.word}</span>
            <span class="dl">{c.cat} · {DIFFICULTY[c.diff].label} ×{DIFFICULTY[c.diff].mult}</span>
          </button>
        {/each}
      </div>
    {:else}
      <div class="stack center">
        <Avatar src={avatars[artist.id]} color={artist.color} name={artist.name} size={110} />
        <h2>{artist.name} is picking a phrase…</h2>
        <ReactBar onReact={react} />
      </div>
    {/if}

  {:else if s.phase === 'eplay'}
    {#if amArtist}
      <div class="stack">
        <p class="qmini">Clue for: <b class="secret">{myWord}</b> · ⏱ {secs(e.until)}</p>
        <div class="tray">
          <div class="slots">
            {#each Array(MAX_EMOJIS) as _, i}
              <span class="slot" class:on={!!e.emojis[i]}>{e.emojis[i] || '·'}</span>
            {/each}
          </div>
          <div class="tacts">
            <button type="button" class="btn ghost small" disabled={!e.emojis.length} onclick={() => { sfx.pop(); send('eEmoji', { pop: true }); }}>⌫ Undo</button>
            <button type="button" class="btn ghost small" disabled={!e.emojis.length} onclick={() => { sfx.pop(); send('eEmoji', { clear: true }); }}>Clear</button>
          </div>
        </div>
        <div class="palette">
          {#each EMOJI_PALETTE as ch}
            <button type="button" class="ep" disabled={e.emojis.length >= MAX_EMOJIS} onclick={() => addEmoji(ch)}>{ch}</button>
          {/each}
        </div>
        <p class="muted center-text">{Object.keys(e.guessed).length} guessed it · up to {MAX_EMOJIS} emojis</p>
      </div>
    {:else}
      <div class="stack">
        <p class="qmini">{e.cat ? `🏷️ ${e.cat} · ` : ''}⏱ {secs(e.until)}</p>
        <div class="live">
          {#if e.emojis.length}
            {#each e.emojis as ch}<span class="lem">{ch}</span>{/each}
          {:else}
            <span class="muted">Waiting for {artist.name}'s emojis…</span>
          {/if}
        </div>
        <div class="hint">{e.hint}</div>
        {#if mine}
          <div class="card center stack pop-in">
            <h2>✅ You got it!</h2>
            <p class="pts">+{mine.pts}</p>
          </div>
          <ReactBar onReact={react} />
        {:else}
          <form class="card stack" onsubmit={submit}>
            <input class="field" maxlength="36" autocomplete="off" autocapitalize="off" placeholder="Your guess" bind:value={guess} />
            {#if closeFlash}<p class="close shake">🔥 So close!</p>{/if}
            <button class="btn green big block" disabled={!guess.trim()}>Guess · {secs(e.until)}</button>
          </form>
        {/if}
      </div>
    {/if}

  {:else if s.phase === 'ereveal'}
    <div class="stack center pop-in">
      <p class="muted">It was</p>
      <p class="answertext">{e.reveal}</p>
      {#if e.emojis.length}<div class="live">{#each e.emojis as ch}<span class="lem">{ch}</span>{/each}</div>{/if}
      {#if amArtist}
        <p class="pts">+{e.artistPts || 0} for your clues</p>
      {:else if mine}
        <p class="pts">+{mine.pts}</p>
      {:else}
        <div class="bigemoji">😅</div>
      {/if}
      <ReactBar onReact={react} />
    </div>
  {/if}
{/if}

<style>
  .word {
    display: flex; flex-direction: column; align-items: center; gap: 0.1rem;
    border-radius: 22px; padding: 0.8rem; color: #fff;
    --c: var(--green); background: var(--line-bg); border: 3px solid var(--c);
  }
  .word:active { transform: scale(0.96); background: var(--c); }
  .word.medium { --c: var(--blue); }
  .word.hard { --c: var(--purple); }
  .w { font-family: var(--font-display); font-size: 1.7rem; text-transform: capitalize; }
  .dl { font-weight: 900; opacity: 0.9; font-size: 0.85rem; }
  .secret { font-family: var(--font-display); font-weight: 400; font-size: 1.25rem; color: var(--sun); text-transform: uppercase; }
  .tray { display: flex; flex-direction: column; gap: 0.45rem; background: var(--surface); border-radius: 18px; padding: 0.55rem; }
  .slots { display: grid; grid-template-columns: repeat(6, 1fr); gap: 0.3rem; }
  .slot {
    aspect-ratio: 1; border-radius: 12px; display: grid; place-items: center; font-size: 1.55rem;
    background: var(--well); color: var(--muted);
  }
  .slot.on { background: var(--surface-hi); color: #fff; }
  .tacts { display: flex; justify-content: flex-end; gap: 0.4rem; }
  .palette {
    display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.25rem;
    max-height: 220px; overflow-y: auto; padding: 0.35rem; background: var(--well); border-radius: 16px;
  }
  .ep {
    aspect-ratio: 1; border-radius: 10px; font-size: 1.45rem; display: grid; place-items: center;
    background: var(--surface); cursor: pointer;
  }
  .ep:active:not(:disabled) { transform: scale(0.88); background: var(--surface-hi); }
  .ep:disabled { opacity: 0.4; }
  .live { display: flex; gap: 0.4rem; justify-content: center; flex-wrap: wrap; min-height: 2.8rem; align-items: center; }
  .lem { font-size: 2.2rem; line-height: 1; }
  .hint { font-family: var(--font-display); font-size: 1.8rem; letter-spacing: 0.2em; text-align: center; white-space: pre-wrap; }
  .close { color: var(--sun); margin: 0; font-weight: 900; text-align: center; }
  .pts { font-family: var(--font-display); font-size: 2rem; color: var(--green); margin: 0; }
</style>
