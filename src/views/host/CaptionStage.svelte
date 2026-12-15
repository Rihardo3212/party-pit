<script>
  import Avatar from '../../components/Avatar.svelte';
  import Timer from '../../components/Timer.svelte';
  import { T, POINTS } from '../../engine/caption.js';

  let { s, avatars, now } = $props();

  const c = $derived(s.cap);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const P = (pid) => (pid && s.players[pid] ? { id: pid, ...s.players[pid] } : null);
  const players = $derived(s.order.filter((pid) => s.players[pid]?.unit).map(P));
  const colorOf = (p) => (p ? ((s.teamMode ? s.units[p.unit]?.color : p.color) || p.color) : '#888');
  const votesFor = (side) => Object.keys(c?.votes || {}).filter((pid) => c.votes[pid] === side);
  const crowdFor = (side) => Object.values(c?.crowd || {}).filter((x) => x === side).length;
  const authorOf = (side) => {
    const a = c?.authors?.[side];
    return a && a !== 'house' ? P(a) : null;
  };
</script>

{#if c}
  <section class="main">
    <div class="qhead">
      <span class="chip sun">Round {c.round} of {c.rounds}</span>
      {#if s.phase !== 'ccwrite'}<span class="chip">Battle {c.idx + 1} of {c.total}</span>{/if}
      {#if s.phase === 'ccvote' && c.crowdCount}<span class="chip crowd-chip">👀 {c.crowdCount} crowd</span>{/if}
    </div>

    <div class="scene-card pop-in" class:compact={s.phase !== 'ccwrite'}>
      <div class="photowrap">
        <img class="photo" src={`./places/${c.photo}.webp`} alt={c.place} />
        {#if c.duo?.length}
          <div class="duo">
            {#each c.duo as pid, i (pid)}
              {@const p = P(pid)}
              {#if p}
                <div class="duop" class:right={i === 1}>
                  <Avatar src={avatars[pid]} color={colorOf(p)} name={p.name} size={s.phase === 'ccwrite' ? 96 : 68} full />
                </div>
              {/if}
            {/each}
          </div>
        {/if}
        <span class="credit">{c.place} · {c.credit}</span>
      </div>
      <div class="prompt">{c.prompt}</div>
    </div>

    {#if s.phase === 'ccwrite'}
      <div class="locks">
        {#each players as p (p.id)}
          <div class="lock" class:on={!!c.written[p.id]}>
            <Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={52} />
            <span>{c.written[p.id] ? '✅' : '✍️'}</span>
          </div>
        {/each}
      </div>
      <div class="tw"><Timer until={c.until} total={T.write} {now} /><span class="secs-big">{secs(c.until)}</span></div>

    {:else if s.phase === 'ccvote' || s.phase === 'ccreveal'}
      <div class="battle">
        {#each c.pair as side, i (side.id)}
          {@const reveal = s.phase === 'ccreveal'}
          {@const win = reveal && c.winner === side.id}
          {@const lose = reveal && c.winner && c.winner !== 'tie' && c.winner !== side.id}
          {@const au = reveal ? authorOf(side.id) : null}
          <div class="capcard flip-in" style="animation-delay:{i * 120}ms" class:win class:lose>
            <span class="coin l{i}">{'AB'[i]}</span>
            <div class="captxt">“{side.text}”</div>
            {#if reveal}
              <div class="who">
                {#if au}
                  <Avatar src={avatars[au.id]} color={colorOf(au)} name={au.name} size={36} />
                  <b>{au.name}</b>
                  {#if c.gained?.[au.id]}<span class="pill ok">+{c.gained[au.id]}</span>{/if}
                {:else}
                  <span class="pill">🏠 House Caption</span>
                {/if}
              </div>
              <div class="votes">
                {#each votesFor(side.id) as vid (vid)}
                  {@const vp = P(vid)}
                  {#if vp}<Avatar src={avatars[vid]} color={colorOf(vp)} name={vp.name} size={28} />{/if}
                {/each}
                {#if crowdFor(side.id)}<span class="crowd-tag">👀 {crowdFor(side.id)} crowd</span>{/if}
              </div>
            {/if}
          </div>
          {#if i === 0}<span class="vsx">VS</span>{/if}
        {/each}
      </div>

      {#if s.phase === 'ccvote'}
        <div class="tw"><Timer until={c.until} total={T.vote} {now} /><span class="secs-big">{secs(c.until)}</span></div>
      {:else}
        <div class="sticker big tilt-r pop-in">
          {#if c.winner === 'tie'}🤝 It's a tie!
          {:else if authorOf(c.winner)}🏆 {authorOf(c.winner).name} wins the clash!
          {:else}🏠 House Caption takes it!{/if}
        </div>
      {/if}
    {/if}
  </section>
{/if}

<style>
  .main {
    flex: 1; display: flex; flex-direction: column; gap: 0.9rem; align-items: center; justify-content: center;
    padding: 0.3rem 2.2rem 0.9rem; max-width: 1400px; width: 100%; margin: 0 auto; position: relative; z-index: 1;
  }
  .qhead { display: flex; gap: 0.7rem; font-size: 1.4rem; }
  .crowd-chip { --c: #ff4fa3; --cd: #a31d5f; }
  .crowd-tag { background: #ff4fa3; color: #fff; border-radius: 999px; padding: 0.08rem 0.55rem; font-weight: 900; font-size: 0.85rem; display: inline-flex; align-items: center; }
  .scene-card {
    display: flex; flex-direction: column; align-items: center; gap: 0.65rem;
    background: #fff; color: var(--paper-ink); border-radius: 28px; padding: 0.8rem 1rem 1rem;
    box-shadow: var(--paper-lift); max-width: 760px; width: 100%;
  }
  .scene-card.compact { flex-direction: row; max-width: 960px; gap: 1.2rem; padding: 0.65rem 1.2rem 0.65rem 0.65rem; }
  .photowrap { position: relative; width: 100%; max-width: 680px; border-radius: 20px; overflow: hidden; aspect-ratio: 16 / 9; background: #161028; flex-shrink: 0; }
  .scene-card.compact .photowrap { width: 320px; max-width: 320px; }
  .photo { width: 100%; height: 100%; object-fit: cover; display: block; }
  .duo { position: absolute; inset: auto 0 0 0; display: flex; justify-content: space-between; padding: 0 10%; pointer-events: none; }
  .duop { filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.55)); transform: translateY(8%); }
  .credit { position: absolute; right: 8px; bottom: 6px; background: rgba(0, 0, 0, 0.55); color: #fff; font-size: 0.7rem; padding: 0.12rem 0.5rem; border-radius: 999px; max-width: 92%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .prompt { font-family: var(--font-display); font-size: clamp(1.5rem, calc(2.5 * var(--vw)), 2.3rem); text-align: center; line-height: 1.15; }
  .scene-card.compact .prompt { text-align: left; font-size: clamp(1.35rem, calc(2.1 * var(--vw)), 2rem); }
  .locks { display: flex; gap: 1rem; flex-wrap: wrap; justify-content: center; }
  .lock { display: flex; flex-direction: column; align-items: center; gap: 0.1rem; opacity: 0.45; transition: all 0.2s; }
  .lock.on { opacity: 1; transform: translateY(-4px); }
  .battle { display: flex; align-items: stretch; gap: 1.2rem; width: 100%; max-width: 1260px; justify-content: center; }
  .capcard {
    flex: 1; max-width: 560px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.7rem;
    background: var(--surface); border: 4px solid rgba(255, 255, 255, 0.14); border-radius: 28px; padding: 1.2rem 1.4rem;
    text-align: center; transition: transform 0.35s, border-color 0.3s, opacity 0.3s;
  }
  .capcard.win { border-color: var(--green); background: color-mix(in srgb, var(--green) 20%, var(--surface)); transform: scale(1.04); }
  .capcard.lose { opacity: 0.55; }
  .captxt { font-family: var(--font-display); font-size: clamp(1.5rem, calc(2.5 * var(--vw)), 2.4rem); line-height: 1.2; word-break: break-word; }
  .who { display: flex; align-items: center; gap: 0.45rem; font-size: 1.15rem; }
  .votes { display: flex; align-items: center; gap: 0.25rem; flex-wrap: wrap; justify-content: center; min-height: 28px; }
  .vsx { align-self: center; font-family: var(--font-display); font-size: 2.5rem; color: var(--sun); text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3); }
  .pill.ok { background: var(--green); color: #fff; }
  .sticker.big { font-size: 1.6rem; }
  .tw { width: 100%; max-width: 640px; display: flex; align-items: center; gap: 1rem; }
  .secs-big { font-family: var(--font-display); font-size: 1.8rem; min-width: 2.5rem; }
</style>
