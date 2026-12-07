<script>
  import ReactBar from '../../components/ReactBar.svelte';
  import { BETS, POINTS, catById } from '../../engine/showdown.js';
  import { sfx } from '../../lib/sound.js';

  let { s, id, myUnit, send, now, react } = $props();

  const sd = $derived(s.sd);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const cat = $derived(sd?.cat ? catById(sd.cat) : null);
  const f = $derived(sd?.final);
  const finalist = $derived(!!f && (f.a === myUnit || f.b === myUnit));
  const mine = $derived(sd?.answers?.[id]);
  const myBet = $derived(sd?.bets?.[myUnit]);
  const res = $derived(sd?.results?.[myUnit]);
  const U = (uid) => ({ id: uid, ...s.units[uid] });
  const tap = (type, data) => { sfx.pick(); navigator.vibrate?.(35); send(type, data); };
</script>

{#if sd}
  {#if s.phase === 'sdspin'}
    <div class="stack center">
      <div class="bigemoji spin">🎡</div>
      <h2>Spinning for a category…</h2>
      <ReactBar onReact={react} />
    </div>

  {:else if s.phase === 'sdchoose'}
    {#if sd.chooser === myUnit}
      <div class="stack">
        <h2 class="center-text">🫵 You pick the category!</h2>
        <p class="muted center-text">{s.teamMode ? 'Your team is' : "You're"} in last place, so choose one you're good at. ⏱ {secs(sd.until)}</p>
        {#each sd.options as c (c)}
          {@const k = catById(c)}
          <button class="cat" style="--mc:{k.color}" onclick={() => tap('sdcat', { c })}><span>{k.icon}</span>{k.name}</button>
        {/each}
      </div>
    {:else}
      <div class="stack center">
        <div class="bigemoji bounce">🤔</div>
        <h2><span style="color:{s.units[sd.chooser]?.color}">{s.units[sd.chooser]?.name}</span> is picking the category…</h2>
        <ReactBar onReact={react} />
      </div>
    {/if}

  {:else if s.phase === 'sdbet' && cat}
    <div class="stack">
      <p class="qmini" style="background:{cat.color}; color:#fff">{cat.icon} {cat.name} · ⏱ {secs(sd.until)}</p>
      <h2 class="center-text">How sure are you?</h2>
      {#each Object.entries(BETS) as [k, b]}
        <button class="betb" class:on={myBet === Number(k)} disabled={!!myBet} onclick={() => tap('sdbet', { bet: Number(k) })}>
          <span class="bi">{b.icon}</span>
          <span><b>{b.label} ×{k}</b><small>Right = +{POINTS.right * k}{b.lose ? ` · wrong = −${b.lose}` : ' · no risk'}</small></span>
        </button>
      {/each}
      {#if myBet}<p class="muted center-text">🔒 Bet placed! Waiting for the others…</p>{:else if s.teamMode}<p class="muted center-text">One bet per team: talk it over!</p>{/if}
    </div>

  {:else if s.phase === 'sdq' && sd.question}
    {#if mine !== undefined}
      <div class="stack center pop-in">
        <div class="bigemoji">🔒</div>
        <h2>Locked in!</h2>
        <p class="answertext">{sd.question.options[mine]}</p>
        <p class="muted">{BETS[myBet || 1].icon} You bet ×{myBet || 1} · {secs(sd.until)}</p>
      </div>
    {:else}
      <div class="stack">
        <p class="qmini" style="background:{cat?.color}; color:#fff">{cat?.icon} ×{myBet || 1} · ⏱ {secs(sd.until)}</p>
        <h3 class="center-text">{sd.question.q}</h3>
        {#each sd.question.options as o, i}
          <button class="opt" onclick={() => tap('sdans', { i })}><span class="coin l{i}">{'ABCD'[i]}</span>{o}</button>
        {/each}
      </div>
    {/if}

  {:else if s.phase === 'sdreveal' && sd.question}
    <div class="stack center pop-in">
      <div class="bigemoji">{res?.right ? '🎉' : '😬'}</div>
      <h2>{res?.right ? 'Right!' : mine !== undefined ? 'Wrong!' : 'Too slow!'}</h2>
      {#if res && res.pts !== 0}<p class="pts" class:neg={res.pts < 0}>{res.pts > 0 ? '+' : '−'}{Math.abs(res.pts)}</p>{/if}
      {#if res?.bonus}<p class="fire">🔥 Streak bonus +{res.bonus}</p>{/if}
      <p class="muted">The answer was</p>
      <p class="answertext">{sd.question.options[sd.answer]}</p>
      <ReactBar onReact={react} />
    </div>

  {:else if s.phase === 'sdback' && f}
    {#if finalist}
      <div class="stack center pop-in">
        <div class="bigemoji">⚔️</div>
        <h2>You're in the final!</h2>
        <p class="muted">First to {POINTS.stars} stars wins. Be right, and be fast!</p>
      </div>
    {:else}
      <div class="stack">
        <h2 class="center-text">📣 Who will win the final?</h2>
        <p class="muted center-text">Back the winner for +{POINTS.back}. ⏱ {secs(sd.until)}</p>
        {#each [f.a, f.b] as uid (uid)}
          {@const u = U(uid)}
          <button class="cat" class:on={f.backs[id] === uid} style="--mc:{u.color}" onclick={() => tap('sdback', { uid })}>{u.emoji || '⭐'} {u.name}</button>
        {/each}
      </div>
    {/if}

  {:else if s.phase === 'sdfq' && sd.question}
    {#if !finalist}
      <div class="stack center">
        <div class="bigemoji bounce">👀</div>
        <h2>Watch the final!</h2>
        {#if f.backs[id]}<p class="muted">You're backing <b style="color:{s.units[f.backs[id]]?.color}">{s.units[f.backs[id]]?.name}</b></p>{/if}
        <ReactBar onReact={react} />
      </div>
    {:else if mine !== undefined}
      <div class="stack center pop-in">
        <div class="bigemoji">🔒</div>
        <p class="answertext">{sd.question.options[mine]}</p>
      </div>
    {:else}
      <div class="stack">
        <p class="qmini">⚔️ Final · ⏱ {secs(sd.until)}</p>
        <h3 class="center-text">{sd.question.q}</h3>
        {#each sd.question.options as o, i}
          <button class="opt" disabled={now < sd.startAt} onclick={() => tap('sdans', { i })}><span class="coin l{i}">{'ABCD'[i]}</span>{o}</button>
        {/each}
      </div>
    {/if}

  {:else if s.phase === 'sdfreveal' && f}
    <div class="stack center pop-in">
      <div class="bigemoji">{f.point === myUnit ? '⭐' : finalist ? '😬' : '👀'}</div>
      <h2>{f.point ? `Star for ${s.units[f.point]?.name}!` : 'No star this time'}</h2>
      <p class="answertext">{sd.question.options[sd.answer]}</p>
    </div>

  {:else if s.phase === 'sdfwin' && f?.winner}
    <div class="stack center pop-in">
      <div class="bigemoji">{f.winner === myUnit ? '🏆' : f.paid[id] ? '🤑' : '👏'}</div>
      <h2>{f.winner === myUnit ? 'You won the Showdown!' : `${s.units[f.winner]?.name} won!`}</h2>
      {#if f.paid[id]}<p class="pts">+{f.paid[id]}</p><p class="muted">You backed the winner!</p>{/if}
      <ReactBar onReact={react} />
    </div>
  {/if}
{/if}

<style>
  .spin { animation: spin 1s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .cat {
    display: flex; align-items: center; gap: 0.7rem; width: 100%; border: none; border-radius: 22px; padding: 0.9rem 1.1rem; cursor: pointer;
    background: var(--line-bg); border: 3px solid var(--mc); color: #fff; font: inherit; font-family: var(--font-display); font-size: 1.5rem;
    transition: transform 0.15s, background 0.2s;
  }
  .cat span { font-size: 2rem; }
  .cat:active { transform: scale(0.96); }
  .cat.on, .cat:active { background: var(--mc); }
  .betb {
    display: flex; align-items: center; gap: 0.8rem; width: 100%; text-align: left; border: none; border-radius: 22px; padding: 0.8rem 1rem;
    background: var(--line-bg); border: 3px solid var(--line); color: var(--ink); font: inherit; cursor: pointer; transition: transform 0.15s, background 0.2s;
  }
  .betb:active { transform: scale(0.96); background: var(--line); }
  .betb b { display: block; font-family: var(--font-display); font-weight: 400; font-size: 1.4rem; }
  .betb small { display: block; opacity: 0.8; font-weight: 800; }
  .betb.on { background: #e11d48; color: #fff; }
  .betb:disabled:not(.on) { opacity: 0.4; }
  .bi { font-size: 2.2rem; }
  .pts { font-family: var(--font-display); font-size: 2.2rem; color: var(--green); margin: 0; }
  .pts.neg { color: var(--red); }
  .fire { margin: 0; font-family: var(--font-display); font-size: 1.3rem; color: #f97316; }
</style>
