<script>
  import Avatar from '../../components/Avatar.svelte';
  import Timer from '../../components/Timer.svelte';
  import { T, MAX_EMOJIS } from '../../engine/emoji.js';
  import { DIFFICULTY } from '../../content/emoji.js';

  let { s, avatars, now } = $props();

  const e = $derived(s.emoji);
  const artist = $derived(e?.drawer ? { id: e.drawer, ...s.players[e.drawer] } : null);
  const P = (id) => (id && s.players[id] ? { id, ...s.players[id] } : null);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const guessedList = $derived(e ? Object.entries(e.guessed).sort((a, b) => a[1].order - b[1].order) : []);
</script>

{#if e && artist}
  <section class="main">
    <div class="qhead">
      <span class="chip sun">Round {e.round} of {e.rounds}</span>
      {#if e.cat && s.phase !== 'echoose'}<span class="chip">🏷️ {e.cat}</span>{/if}
    </div>

    {#if s.phase === 'echoose'}
      <div class="choosing pop-in">
        <Avatar src={avatars[artist.id]} color={artist.color} name={artist.name} size={140} />
        <h1>{artist.name} gives the emoji clues!</h1>
        <p class="sticker">🤫 Picking a secret phrase… {secs(e.until)}</p>
      </div>
    {:else}
      <div class="stage">
        <div class="board card">
          <div class="artist">
            <Avatar src={avatars[artist.id]} color={artist.color} name={artist.name} size={56} />
            <div>
              <div class="muted">Clue-giver</div>
              <div class="aname">{artist.name}</div>
            </div>
            {#if e.diff}<span class="sticker tilt-r diff">{DIFFICULTY[e.diff].label} ×{DIFFICULTY[e.diff].mult}</span>{/if}
          </div>

          <div class="slots">
            {#each Array(MAX_EMOJIS) as _, i}
              {@const ch = e.emojis[i]}
              <div class="slot" class:filled={!!ch}>
                {#if ch}<span class="em pop-in">{ch}</span>{:else}<span class="dot">·</span>{/if}
              </div>
            {/each}
          </div>

          {#if s.phase === 'eplay'}
            <div class="hint">{e.hint}</div>
            <div class="tw"><Timer until={e.until} total={e.startAt ? Math.max(1, e.until - e.startAt) : T.play} {now} /><span class="secs-big">{secs(e.until)}</span></div>
          {:else}
            <div class="word pop-in">{e.reveal}</div>
          {/if}
        </div>

        <div class="info">
          <div class="feed card">
            {#if !e.feed.length}
              <p class="muted">Type your guesses on your phone!</p>
            {/if}
            {#each e.feed as item, i (item.id ?? i)}
              {@const p = P(item.pid)}
              <div class="fi slide-up" class:ok={item.kind === 'ok'} class:close={item.kind === 'close'}>
                <Avatar src={avatars[item.pid]} color={p?.color} name={p?.name} size={34} />
                {#if item.kind === 'ok'}
                  <span><b>{p?.name}</b> guessed it! ✅</span>
                {:else if item.kind === 'close'}
                  <span><b>{p?.name}</b> is so close! 🔥</span>
                {:else}
                  <span class="bubble">{item.text}</span>
                {/if}
              </div>
            {/each}
          </div>

          {#if guessedList.length}
            <div class="got">
              {#each guessedList as [pid, g] (pid)}
                <span class="pill">{P(pid)?.name} <b>+{g.pts}</b></span>
              {/each}
            </div>
          {/if}
        </div>
      </div>
    {/if}
  </section>
{/if}

<style>
  .main {
    flex: 1; display: flex; flex-direction: column; gap: 1rem; align-items: center; justify-content: center;
    padding: 0.3rem 2.5rem 1rem; max-width: 1400px; width: 100%; margin: 0 auto; position: relative; z-index: 1;
  }
  .qhead { display: flex; gap: 0.7rem; font-size: 1.4rem; }
  .choosing { display: flex; flex-direction: column; align-items: center; gap: 1rem; }
  .choosing h1 { font-size: 3rem; text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3); text-align: center; }
  .choosing .sticker { font-size: 1.6rem; }
  .stage { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(300px, 0.9fr); gap: 1.8rem; width: 100%; align-items: start; }
  .board { display: flex; flex-direction: column; gap: 1.2rem; padding: 1.3rem 1.5rem; color: var(--ink); }
  .artist { display: flex; align-items: center; gap: 0.8rem; }
  .aname { font-family: var(--font-display); font-size: 1.6rem; }
  .diff { margin-left: auto; font-size: 1.1rem; }
  .slots { display: grid; grid-template-columns: repeat(6, 1fr); gap: 0.65rem; }
  .slot {
    aspect-ratio: 1; border-radius: 22px; display: grid; place-items: center;
    background: var(--well); border: 3px dashed color-mix(in srgb, var(--muted) 35%, transparent);
  }
  .slot.filled { background: var(--surface-hi); border-style: solid; border-color: #f59e0b; }
  .em { font-size: clamp(2.4rem, calc(5 * var(--vw)), 4.4rem); line-height: 1; }
  .dot { font-size: 2rem; color: var(--muted); opacity: 0.5; }
  .hint { font-family: var(--font-display); font-size: clamp(2rem, calc(3.2 * var(--vw)), 3.1rem); letter-spacing: 0.22em; text-align: center; white-space: pre-wrap; color: #fff; text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3); }
  .word {
    font-family: var(--font-display); font-size: 3rem; text-align: center; color: #fff;
    background: var(--green); border-radius: 24px; padding: 0.25rem 1rem 0.35rem; text-transform: uppercase;
  }
  .tw { display: flex; align-items: center; gap: 1rem; }
  .secs-big { font-family: var(--font-display); font-size: 1.8rem; min-width: 2.5rem; }
  .info { display: flex; flex-direction: column; gap: 0.9rem; }
  .feed { display: flex; flex-direction: column; gap: 0.45rem; min-height: 18rem; color: var(--ink); padding: 0.9rem; }
  .feed p { margin: 0; }
  .fi { display: flex; align-items: center; gap: 0.55rem; font-size: 1.15rem; }
  .fi.ok { color: var(--green); }
  .fi.close { color: var(--sun); }
  .bubble { background: var(--surface-2); border-radius: 14px 14px 14px 4px; padding: 0.2rem 0.75rem; font-weight: 800; }
  .got { display: flex; gap: 0.5rem; flex-wrap: wrap; }
</style>
