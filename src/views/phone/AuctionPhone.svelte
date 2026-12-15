<script>
  import ReactBar from '../../components/ReactBar.svelte';
  import { sfx } from '../../lib/sound.js';

  let { s, myUnit, send, now, react } = $props();

  const a = $derived(s.auc);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const leading = $derived(!!a && a.bidder === myUnit);
  const passed = $derived(!!a?.passed?.[myUnit]);
  const floor = $derived(a ? (a.bid ? a.bid + 1 : a.minBid) : 3);
  const steps = $derived(a ? [0, 1, 2].map((d) => floor + d).filter((n) => n <= a.maxBid) : []);

  let item = $state('');
  let lastRound = null;
  $effect(() => {
    if (a && a.round !== lastRound) { lastRound = a.round; item = ''; }
  });

  function bid(n) {
    sfx.pick();
    navigator.vibrate?.(30);
    send('aubid', { n });
  }
  function pass() {
    sfx.pop();
    send('aupass', {});
  }
  function submit(e) {
    e.preventDefault();
    if (!item.trim()) return;
    sfx.pop();
    send('auitem', { text: item.trim() });
    item = '';
  }
</script>

{#if a}
  {#if s.phase === 'aubid'}
    <div class="stack center">
      <p class="qmini">🔨 Auction {a.round} of {a.rounds} · ⏱ {secs(a.until)}</p>
      <h2 class="center-text">{a.icon} {a.title}</h2>
      <div class="cur">
        {#if a.bidder}
          Highest bid: <b>{a.bid}</b> by <b>{s.units[a.bidder]?.name}</b>
        {:else}
          No bids yet · min {a.minBid}
        {/if}
      </div>

      {#if leading}
        <div class="card center stack wide pop-in">
          <div class="bigemoji">🔨</div>
          <h3>You hold the bid at {a.bid}!</h3>
          <p class="muted">Get ready to name {a.bid} if nobody outbids you…</p>
        </div>
      {:else if passed}
        <div class="card center stack wide">
          <div class="bigemoji">🏳️</div>
          <h3>You passed</h3>
          <p class="muted">Let's see if they can deliver…</p>
          <ReactBar onReact={react} />
        </div>
      {:else}
        <div class="bids">
          {#each steps as n (n)}
            <button class="bidbtn" onclick={() => bid(n)}>
              <span class="bn">{n}</span>
              <span class="bl">I can name {n}</span>
            </button>
          {/each}
        </div>
        <button class="btn ghost block" onclick={pass}>🏳️ Pass</button>
      {/if}
    </div>

  {:else if s.phase === 'auplay'}
    {#if leading}
      <div class="stack">
        <p class="qmini">{a.icon} {a.title} · <b>{a.found.length} / {a.bid}</b> · ⏱ {secs(a.until)}</p>
        <form class="card stack" onsubmit={submit}>
          <input class="field big" maxlength="40" autocomplete="off" placeholder="Type an answer…" bind:value={item} />
          <button class="btn green big block" disabled={!item.trim()}>Submit ({a.found.length}/{a.bid})</button>
        </form>
        {#if a.lastMiss}
          <p class="miss shake">{a.lastMiss.kind === 'dup' ? `🔁 Already got "${a.lastMiss.text}"!` : `❌ Not recognized: "${a.lastMiss.text}"`}</p>
        {/if}
        {#if a.found.length}
          <div class="chips">
            {#each a.found as f (f.text)}<span class="chip ok">✅ {f.text}</span>{/each}
          </div>
        {/if}
      </div>
    {:else}
      <div class="stack center">
        <div class="bigemoji">👀</div>
        <h2>{s.units[a.bidder]?.name} must name {a.bid}!</h2>
        <p class="prog">{a.found.length} / {a.bid} · ⏱ {secs(a.until)}</p>
        <p class="muted">If they bust, you get a bluff bonus!</p>
        <ReactBar onReact={react} />
      </div>
    {/if}

  {:else if s.phase === 'aureveal'}
    <div class="stack center pop-in">
      <div class="bigemoji">{a.won ? (leading ? '🏆' : '👏') : (leading ? '💥' : '😈')}</div>
      <h2>{a.won ? `${s.units[a.bidder]?.name} delivered!` : `${s.units[a.bidder]?.name} busted!`}</h2>
      {#if leading}
        <p class="pts" class:bad={a.delta < 0}>{a.delta > 0 ? `+${a.delta}` : a.delta < 0 ? `−${-a.delta}` : '0'}</p>
      {:else if !a.won}
        <p class="pts">+200 bluff bonus!</p>
      {/if}
      <ReactBar onReact={react} />
    </div>
  {/if}
{/if}

<style>
  .cur { background: var(--surface); border-radius: 16px; padding: 0.5rem 1rem; font-weight: 800; text-align: center; }
  .bids { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; width: 100%; }
  .bidbtn {
    display: flex; flex-direction: column; align-items: center; gap: 0.15rem; padding: 0.85rem 0.4rem;
    border-radius: 20px; background: var(--line-bg); border: 3px solid var(--sun); color: #fff; cursor: pointer;
  }
  .bidbtn:active { transform: scale(0.95); background: var(--sun); color: #3a2400; }
  .bn { font-family: var(--font-display); font-size: 2.2rem; line-height: 1; }
  .bl { font-size: 0.72rem; font-weight: 900; opacity: 0.85; }
  .miss { color: var(--sun); font-weight: 900; text-align: center; margin: 0; }
  .chips { display: flex; flex-wrap: wrap; gap: 0.35rem; justify-content: center; }
  .chip.ok { background: var(--green); color: #fff; font-size: 0.82rem; padding: 0.2rem 0.65rem; border-radius: 999px; font-weight: 800; }
  .prog { font-family: var(--font-display); font-size: 2rem; color: var(--sun); margin: 0; }
  .pts { font-family: var(--font-display); font-size: 2.2rem; color: var(--green); margin: 0; }
  .pts.bad { color: var(--red); }
</style>
