<script>
  // The audience: people watching (late joiners or "Just watch"). They react, cheer for one player,
  // and cast live crowd votes in supported games.
  import { onDestroy } from 'svelte';
  import Avatar from '../../components/Avatar.svelte';
  import ReactBar from '../../components/ReactBar.svelte';
  import StrokeView from '../../components/StrokeView.svelte';
  import { kindOf, key, authorOf } from '../../engine/scribble.js';
  import { MODES } from '../../lib/modes.js';
  import { MAX_PLAYERS } from '../../lib/room.js';
  import { sfx } from '../../lib/sound.js';

  let { s, id, avatars, send, react, db = null, now = Date.now() } = $props();

  const me = $derived(s.audience[id]);
  const players = $derived(s.order.filter((pid) => s.players[pid]).map((pid) => ({ id: pid, ...s.players[pid] })));
  const activePlayers = $derived(players.filter((p) => p.unit));
  const colorOf = (p) => (s.teamMode ? s.units[p.unit]?.color : p.color) || p.color;
  const fans = (pid) => Object.values(s.audience).filter((a) => a.fan === pid).length;
  const game = $derived(MODES[s.settings.sub || s.settings.game]);
  const canJoin = $derived(s.phase === 'lobby' && s.order.length < MAX_PLAYERS);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));

  // Hot Take crowd rating (counts half).
  const hot = $derived(s.phase === 'hrate' ? s.hot : null);
  const myRate = $derived(hot?.crowd?.[id]);
  let rate = $state(5);

  // Fake Out crowd pick (display-only).
  const fake = $derived(s.phase === 'pick' ? s.fake : null);
  const myFake = $derived(fake?.crowd?.[id]);

  // Odd One Out crowd suspect vote (display-only).
  const odd = $derived(s.phase === 'ovote' ? s.odd : null);
  const myOdd = $derived(odd?.crowd?.[id]);

  // Scribble Chain crowd favourite (display-only, needs db for StrokeView thumbnails).
  const chain = $derived(s.phase === 'scvote' && s.chain && !s.chain.tallied ? s.chain : null);
  const myChain = $derived(chain?.crowd?.[id]);
  let drawings = $state({});
  let unsub = null;
  let watching = null;
  $effect(() => {
    const path = db && chain ? `rooms/${s.code}/${chain.path}` : null;
    if (path === watching) return;
    unsub?.();
    unsub = null;
    watching = path;
    if (path) unsub = db.onValue(path, (v) => (drawings = v || {}));
    else drawings = {};
  });
  onDestroy(() => unsub?.());
  const chainOpts = $derived(
    chain
      ? Array.from({ length: chain.len }, (_, k) => ({
          k,
          kind: kindOf(k),
          by: authorOf(chain, chain.showIdx, k),
          text: chain.texts[key(chain.showIdx, k)],
          strokes: drawings[key(chain.showIdx, k)]
        }))
      : []
  );

  // Showdown Final crowd backing & final question picks (display-only).
  const sdBack = $derived(s.phase === 'sdback' && s.sd?.final ? s.sd.final : null);
  const mySdBack = $derived(sdBack?.crowdBacks?.[id]);
  const sdFinalists = $derived(sdBack ? [sdBack.a, sdBack.b].map((uid) => ({ id: uid, ...s.units[uid] })) : []);
  const sdFq = $derived(s.phase === 'sdfq' && s.sd?.final && s.sd?.question ? s.sd : null);
  const mySdFq = $derived(sdFq?.final?.crowdPicks?.[id]);

  // Who Wrote That? crowd guess (display-only, revealed on wshow).
  const who = $derived(s.phase === 'wguess' ? s.who : null);
  const myWhoDone = $derived(!!who?.crowdPicked?.[id]);
  let myWhoPick = $state(null);
  let lastWhoCard = null;
  $effect(() => {
    const card = who ? `${who.round}-${who.idx}` : null;
    if (card !== lastWhoCard) { lastWhoCard = card; myWhoPick = null; }
  });

  // Caption Clash crowd vote (display-only).
  const cap = $derived(s.phase === 'ccvote' ? s.cap : null);
  const myCap = $derived(cap?.crowd?.[id]);

  function cheer(pid) {
    sfx.pop();
    navigator.vibrate?.(30);
    send('cheer', { pid });
  }
  function pickFake(optId) {
    sfx.pop();
    navigator.vibrate?.(25);
    send('fcrowd', { id: optId });
  }
  function pickOdd(pid) {
    sfx.pop();
    navigator.vibrate?.(25);
    send('ocrowd', { pid });
  }
  function pickChain(k) {
    sfx.pop();
    navigator.vibrate?.(25);
    send('sccrowd', { k });
  }
  function pickSdBack(uid) {
    sfx.pop();
    navigator.vibrate?.(25);
    send('sdcrowd', { uid });
  }
  function pickSdFq(i) {
    sfx.pop();
    navigator.vibrate?.(25);
    send('sdfcrowd', { i });
  }
  function pickWho(pid) {
    sfx.pop();
    navigator.vibrate?.(25);
    myWhoPick = pid;
    send('wcrowd', { pid });
  }
  function pickCap(sideId) {
    sfx.pop();
    navigator.vibrate?.(25);
    send('ccCrowd', { id: sideId });
  }
</script>

{#if me}
  <div class="stack center">
    <div class="badge sticker">👀 You're in the audience</div>
    {#if s.phase !== 'lobby' && game}<p class="muted now">Now playing: <b>{game.icon} {game.name}</b></p>{/if}

    {#if hot}
      <div class="card stack wide crowdbox pop-in">
        <p class="ht">🌶️ “{hot.text}”</p>
        {#if myRate !== undefined}
          <p class="muted tip">You said <b>{myRate}</b>. The crowd counts half!</p>
        {:else}
          <input class="slider" type="range" min="0" max="10" step="1" bind:value={rate} />
          <button class="btn sun block" onclick={() => { sfx.pop(); send('hcrowd', { rate }); }}>📣 I'd say {rate}/10</button>
        {/if}
      </div>
    {:else if fake}
      <div class="card stack wide crowdbox pop-in">
        <p class="ctitle">🕵️ Crowd pick: which is the TRUTH? · ⏱ {secs(fake.until)}</p>
        {#if myFake}
          {@const chosen = fake.options.find((o) => o.id === myFake)}
          <p class="muted tip">👀 You picked <b>“{chosen?.text || '…'}”</b>. Watch the reveal!</p>
        {:else}
          <div class="clist">
            {#each fake.options as o, i (o.id)}
              <button class="copt" onclick={() => pickFake(o.id)}>
                <span class="coin l{i % 4}">{i + 1}</span>
                <span>{o.text}</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {:else if odd}
      <div class="card stack wide crowdbox pop-in">
        <p class="ctitle">🔎 Crowd vote: who is the spy? · ⏱ {secs(odd.until)}</p>
        {#if myOdd}
          <p class="muted tip">👀 You suspect <b>{s.players[myOdd]?.name || 'someone'}</b>!</p>
        {:else}
          <div class="grid">
            {#each activePlayers as p (p.id)}
              <button class="fan" onclick={() => pickOdd(p.id)}>
                <Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={46} />
                <span class="nm">{p.name}</span>
                <span class="clue-sm">“{odd.clues[p.id] || '…'}”</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {:else if chain}
      <div class="card stack wide crowdbox pop-in">
        <p class="ctitle">⭐ Crowd favourite step? · ⏱ {secs(chain.until)}</p>
        {#if myChain !== undefined}
          <p class="muted tip">👀 Crowd vote sent!</p>
        {:else}
          <div class="scgrid">
            {#each chainOpts as o (o.k)}
              <button class="scopt" onclick={() => pickChain(o.k)}>
                {#if o.kind === 'draw'}
                  {#if o.strokes}<StrokeView strokes={o.strokes} size={92} border="#ff4fa3" />{:else}<span>🫥</span>{/if}
                {:else}
                  <span class="sctxt">“{o.text || '🤷'}”</span>
                {/if}
                <span class="nm">{s.players[o.by]?.name}</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {:else if sdBack}
      <div class="card stack wide crowdbox pop-in">
        <p class="ctitle">⚔️ Crowd pick: who wins the Final? · ⏱ {secs(s.sd.until)}</p>
        <div class="duel">
          {#each sdFinalists as u (u.id)}
            <button class="fan big" class:on={mySdBack === u.id} onclick={() => pickSdBack(u.id)}>
              <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={56} />
              <span class="nm">{u.name}</span>
            </button>
          {/each}
        </div>
        {#if mySdBack}<p class="muted tip">👀 You're backing <b>{s.units[mySdBack]?.name}</b>!</p>{/if}
      </div>
    {:else if sdFq}
      <div class="card stack wide crowdbox pop-in">
        <p class="ctitle">⚡ Play along in the Final! · ⏱ {secs(sdFq.until)}</p>
        <p class="ht">{sdFq.question.q}</p>
        {#if mySdFq !== undefined}
          <p class="muted tip">👀 Locked in: <b>{'ABCD'[mySdFq]}</b>!</p>
        {:else}
          <div class="clist">
            {#each sdFq.question.options as opt, i}
              <button class="copt" onclick={() => pickSdFq(i)}>
                <span class="coin l{i % 4}">{'ABCD'[i]}</span>
                <span>{opt}</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {:else if who}
      <div class="card stack wide crowdbox pop-in">
        <p class="ctitle">🤔 Crowd guess: who wrote that? · ⏱ {secs(who.until)}</p>
        <p class="ht">“{who.text}”</p>
        {#if myWhoDone}
          <p class="muted tip">👀 {myWhoPick && s.players[myWhoPick] ? `You guessed ${s.players[myWhoPick].name}!` : 'Crowd guess sent!'} Revealed at the end.</p>
        {:else}
          <div class="grid">
            {#each who.suspects as pid (pid)}
              {@const p = s.players[pid]}
              {#if p}
                <button class="fan" onclick={() => pickWho(pid)}>
                  <Avatar src={avatars[pid]} color={colorOf(p)} name={p.name} size={46} />
                  <span class="nm">{p.name}</span>
                </button>
              {/if}
            {/each}
          </div>
        {/if}
      </div>
    {:else if cap}
      <div class="card stack wide crowdbox pop-in">
        <p class="ctitle">📸 Crowd vote: funnier caption? · ⏱ {secs(cap.until)}</p>
        {#if myCap}
          <p class="muted tip">👀 You voted for <b>{myCap.toUpperCase()}</b>!</p>
        {:else}
          <div class="clist">
            {#each cap.pair as side, i (side.id)}
              <button class="copt" onclick={() => pickCap(side.id)}>
                <span class="coin l{i}">{'AB'[i]}</span>
                <span>“{side.text}”</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {/if}

    <h3>📣 Cheer for a player</h3>
    {#if players.length}
      <div class="grid">
        {#each players as p (p.id)}
          <button class="fan" class:on={me.fan === p.id} onclick={() => cheer(p.id)}>
            <Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={50} />
            <span class="nm">{p.name}</span>
            {#if fans(p.id)}<span class="cnt">📣 {fans(p.id)}</span>{/if}
          </button>
        {/each}
      </div>
      <p class="muted tip">{me.fan ? `You're cheering for ${s.players[me.fan]?.name}! The most cheered player wins Crowd Favourite.` : 'Pick your favourite. You can change your mind.'}</p>
    {:else}
      <p class="muted">Nobody has joined yet.</p>
    {/if}

    <ReactBar onReact={react} />

    {#if canJoin}
      <button class="btn green block" onclick={() => send('join', { name: me.name })}>🎮 Join the game instead</button>
    {:else if s.phase !== 'lobby'}
      <p class="muted tip">You can join as a player when this game ends.</p>
    {/if}
  </div>
{/if}

<style>
  .now { margin: 0; }
  .crowdbox { gap: 0.55rem; border: 2px solid color-mix(in srgb, #ff4fa3 55%, transparent); }
  .ctitle { margin: 0; font-size: 0.85rem; font-weight: 900; color: #ff85c0; text-align: center; }
  .ht { margin: 0; font-weight: 900; text-align: center; }
  .clist { display: flex; flex-direction: column; gap: 0.45rem; width: 100%; }
  .copt {
    display: flex; align-items: center; gap: 0.6rem; padding: 0.55rem 0.75rem; border-radius: 14px;
    background: var(--surface-hi); color: var(--ink); font: inherit; font-weight: 800; text-align: left; cursor: pointer;
  }
  .copt:active { transform: scale(0.97); }
  .clue-sm { font-size: 0.76rem; color: var(--muted); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .scgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 0.5rem; width: 100%; }
  .scopt {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.3rem; padding: 0.5rem;
    border-radius: 16px; background: var(--surface-hi); color: var(--ink); font: inherit; cursor: pointer;
  }
  .scopt:active { transform: scale(0.96); }
  .sctxt { font-weight: 800; font-size: 0.85rem; text-align: center; word-break: break-word; }
  .duel { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; width: 100%; }
  .fan.big { padding: 0.75rem 0.5rem; }
  h3 { margin: 0.3rem 0 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 0.5rem; width: 100%; }
  .fan {
    display: flex; flex-direction: column; align-items: center; gap: 0.2rem; padding: 0.5rem 0.3rem; border-radius: 18px;
    border: 3px solid transparent; background: var(--surface-hi); color: var(--ink); font: inherit; cursor: pointer;
    transition: transform 0.15s;
  }
  .fan:active { transform: scale(0.95); }
  .fan.on { border-color: #ff4fa3; box-shadow: 0 0 18px -4px #ff4fa3; }
  .nm { font-weight: 800; font-size: 0.9rem; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cnt { font-size: 0.8rem; font-weight: 800; }
  .tip { margin: 0; font-size: 0.85rem; text-align: center; }
</style>
