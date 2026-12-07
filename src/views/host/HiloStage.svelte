<script>
  import Avatar from '../../components/Avatar.svelte';
  import Timer from '../../components/Timer.svelte';
  import { T } from '../../engine/hilo.js';

  let { s, avatars, now } = $props();

  const h = $derived(s.hilo);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const players = $derived(s.order.filter((pid) => s.players[pid]?.unit).map((pid) => ({ id: pid, ...s.players[pid] })));
  const colorOf = (p) => (s.teamMode ? s.units[p.unit]?.color : p.color) || p.color;
  const units = $derived(s.unitOrder.map((id) => ({ id, ...s.units[id] })));
  const reveal = $derived(s.phase === 'hlreveal');
  const fmt = (v) => (h?.unit === '' ? String(v) : `${Number(v).toLocaleString('en-US')} ${h.unit}`);
  const side = (i) => players.filter((p) => h.picks[p.id] === i);
</script>

{#if h && h.items.length === 2}
  <section class="main">
    <div class="qhead">
      <span class="chip" style="--c:#10b981; --cd:#047857">⚖️ Higher or Lower</span>
      <span class="chip sun">{h.round} of {h.rounds}</span>
    </div>
    {#key h.round}<h1 class="q pop-in">{h.q}</h1>{/key}

    <div class="vs">
      {#each h.items as it, i}
        <div class="card2 flip-in" style="animation-delay:{i * 120}ms" class:win={reveal && h.answer === i} class:lose={reveal && h.answer !== i}>
          <span class="e">{it.e}</span>
          <span class="nm">{it.name}</span>
          {#if reveal}<span class="val pop-in">{fmt(h.values[i])}</span>{/if}
          {#if reveal}
            <div class="who">
              {#each side(i) as p (p.id)}<Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={34} />{/each}
            </div>
          {/if}
        </div>
        {#if i === 0}<span class="vsx">VS</span>{/if}
      {/each}
    </div>

    {#if !reveal}
      <div class="locks">
        {#each players as p (p.id)}
          <div class="lock" class:on={h.picks[p.id] !== undefined}>
            <Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={44} />
          </div>
        {/each}
      </div>
      <div class="tw"><Timer until={h.until} total={T.pick} {now} /><span class="secs-big">{secs(h.until)}</span></div>
    {:else}
      <div class="results">
        {#each units as u (u.id)}
          {@const r = h.unitPts[u.id]}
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
  .qhead { display: flex; gap: 0.7rem; font-size: 1.4rem; }
  .q { margin: 0; font-size: clamp(2rem, calc(3.6 * var(--vw)), 3.4rem); text-align: center; }
  .vs { display: flex; align-items: center; gap: 1.6rem; width: 100%; justify-content: center; }
  .card2 {
    flex: 1; max-width: 520px; display: flex; flex-direction: column; align-items: center; gap: 0.4rem; text-align: center;
    background: #fff; color: #2b2240; border-radius: 32px; padding: 1.3rem 1.2rem 1.2rem; box-shadow: 0 20px 46px -16px rgba(0, 0, 0, 0.6);
    transition: transform 0.35s cubic-bezier(0.2, 1.6, 0.4, 1), background 0.3s, opacity 0.3s;
  }
  .card2.win { background: var(--green); color: #fff; transform: scale(1.05); }
  .card2.lose { opacity: 0.55; }
  .e { font-size: clamp(3.5rem, calc(9 * var(--vh)), 6rem); line-height: 1.1; }
  .nm { font-family: var(--font-display); font-size: clamp(1.6rem, calc(2.6 * var(--vw)), 2.4rem); line-height: 1.1; }
  .val { font-family: var(--font-display); font-size: 1.8rem; background: rgba(0, 0, 0, 0.18); border-radius: 99px; padding: 0.05rem 1rem 0.15rem; }
  .who { display: flex; gap: 0.25rem; flex-wrap: wrap; justify-content: center; min-height: 34px; }
  .vsx { font-family: var(--font-display); font-size: 2.6rem; color: var(--sun); text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3); }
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
