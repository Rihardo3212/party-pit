<script>
  import Avatar from '../../components/Avatar.svelte';
  import Timer from '../../components/Timer.svelte';
  import { T } from '../../engine/buckets.js';

  let { s, avatars, now } = $props();

  const b = $derived(s.buckets);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const players = $derived(s.order.filter((pid) => s.players[pid]?.unit).map((pid) => ({ id: pid, ...s.players[pid] })));
  const colorOf = (p) => (s.teamMode ? s.units[p.unit]?.color : p.color) || p.color;
  const units = $derived(s.unitOrder.map((id) => ({ id, ...s.units[id] })));
  const reveal = $derived(s.phase === 'bkreveal');
  const side = (i) => players.filter((p) => b?.picks?.[p.id] === i);
  const sides = $derived(b?.left && b?.right ? [b.left, b.right] : []);
</script>

{#if b && sides.length === 2}
  <section class="main">
    <div class="qhead">
      <span class="chip sun">{b.round} of {b.rounds}</span>
      <span class="chip">{b.title}</span>
    </div>

    {#key b.round}
      <div class="item pop-in">
        <h1>{b.item}</h1>
        {#if reveal && b.note}<p class="note pop-in">{b.note}</p>{/if}
      </div>
    {/key}

    <div class="buckets">
      {#each sides as bk, i}
        <div class="bucket flip-in" style="--bc:{bk.color}; animation-delay:{i * 100}ms" class:win={reveal && b.answer === i} class:lose={reveal && b.answer !== i}>
          <span class="bi">{bk.icon}</span>
          <span class="bl">{bk.label}</span>
          {#if reveal}
            <div class="who">
              {#each side(i) as p (p.id)}<Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={36} />{/each}
            </div>
          {/if}
        </div>
        {#if i === 0}<span class="or">OR</span>{/if}
      {/each}
    </div>

    {#if !reveal}
      <div class="locks">
        {#each players as p (p.id)}
          <div class="lock" class:on={!!b.locked[p.id]}>
            <Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={44} />
          </div>
        {/each}
      </div>
      <div class="tw"><Timer until={b.until} total={T.pick} {now} /><span class="secs-big">{secs(b.until)}</span></div>
    {:else}
      <div class="results">
        {#each units as u (u.id)}
          {@const r = b.unitPts[u.id]}
          <div class="res slide-up">
            <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={32} />
            <span class="pill" class:ok={r?.pts > 0}>+{r?.pts || 0}</span>
            {#if s.streak?.[u.id] >= 2}<span class="pill fire">🔥{s.streak[u.id]}{r?.bonus ? ` +${r.bonus}` : ''}</span>{/if}
          </div>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<style>
  .main {
    flex: 1; display: flex; flex-direction: column; gap: 1rem; align-items: center; justify-content: center;
    padding: 0.3rem 2rem 0.8rem; max-width: 1400px; width: 100%; margin: 0 auto; position: relative; z-index: 1;
  }
  .qhead { display: flex; gap: 0.7rem; font-size: 1.4rem; flex-wrap: wrap; justify-content: center; }
  .item {
    background: #fff; color: var(--paper-ink); border-radius: 30px; padding: 1.1rem 2.4rem;
    max-width: 1060px; width: 100%; text-align: center; box-shadow: var(--paper-lift);
  }
  .item h1 { margin: 0; font-size: clamp(2rem, calc(4 * var(--vw)), 3.6rem); line-height: 1.15; }
  .note { margin: 0.5rem 0 0; font-size: 1.25rem; font-weight: 800; color: #4b3f72; }
  .buckets { display: flex; align-items: center; gap: 1.4rem; width: 100%; justify-content: center; }
  .bucket {
    flex: 1; max-width: 480px; display: flex; flex-direction: column; align-items: center; gap: 0.4rem; text-align: center;
    background: var(--surface); border: 4px solid var(--bc); border-radius: 28px; padding: 1.1rem 1.2rem;
    transition: transform 0.35s cubic-bezier(0.2, 1.6, 0.4, 1), background 0.3s, opacity 0.3s;
  }
  .bucket.win { background: var(--green); border-color: var(--green); color: #fff; transform: scale(1.06); }
  .bucket.lose { opacity: 0.45; }
  .bi { font-size: clamp(2.8rem, calc(7 * var(--vh)), 4.6rem); line-height: 1.1; }
  .bl { font-family: var(--font-display); font-size: clamp(1.6rem, calc(2.6 * var(--vw)), 2.3rem); line-height: 1.1; }
  .who { display: flex; gap: 0.25rem; flex-wrap: wrap; justify-content: center; min-height: 36px; }
  .or { font-family: var(--font-display); font-size: 2.3rem; color: var(--sun); text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3); }
  .locks { display: flex; gap: 0.7rem; flex-wrap: wrap; justify-content: center; }
  .lock { opacity: 0.4; transition: all 0.2s; }
  .lock.on { opacity: 1; transform: translateY(-4px); }
  .tw { width: 100%; max-width: 640px; display: flex; align-items: center; gap: 1rem; }
  .secs-big { font-family: var(--font-display); font-size: 1.7rem; min-width: 2.5rem; }
  .results { display: flex; gap: 0.6rem; flex-wrap: wrap; justify-content: center; }
  .res { display: flex; align-items: center; gap: 0.4rem; background: var(--surface); border-radius: 16px; padding: 4px 0.6rem 4px 4px; }
  .pill.ok { background: var(--green); color: #fff; }
  .pill.fire { background: #f97316; color: #fff; }
</style>
