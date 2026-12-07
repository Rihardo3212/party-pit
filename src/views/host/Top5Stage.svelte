<script>
  import Avatar from '../../components/Avatar.svelte';
  import Timer from '../../components/Timer.svelte';
  import { T } from '../../engine/top5.js';

  let { s, avatars, now } = $props();

  const t = $derived(s.top5);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const players = $derived(s.order.filter((pid) => s.players[pid]?.unit).map((pid) => ({ id: pid, ...s.players[pid] })));
  const colorOf = (p) => (s.teamMode ? s.units[p.unit]?.color : p.color) || p.color;
  const units = $derived(s.unitOrder.map((id) => ({ id, ...s.units[id] })));
  const reveal = $derived(s.phase === 't5reveal');
  // The countdown: #5 first, then #4… one every T.step. A set (no order) shows all five at once.
  const shownCount = $derived(!reveal ? 0 : !t.ordered ? 5 : Math.min(5, Math.floor((now - t.revealAt) / T.step) + 1));
  const done = $derived(reveal && shownCount >= 5);
  const rankOf = (i) => t.answer.indexOf(i); // 0 = #1, -1 = a fake
  const isShown = (i) => { const r = rankOf(i); return r >= 0 && 4 - r < shownCount; };
  const pickCount = (i) => players.filter((p) => (t.picks[p.id] || []).includes(i)).length;
</script>

{#if t}
  <section class="main">
    <div class="qhead">
      <span class="chip sun">List {t.round} of {t.rounds}</span>
    </div>
    {#key t.id}
      <div class="qcard pop-in"><h1>{t.icon} {t.q}</h1></div>
    {/key}

    <div class="board">
      {#if t.ordered}
        <div class="ranks">
          {#each [0, 1, 2, 3, 4] as r}
            {@const i = t.answer[r]}
            <div class="rank" class:on={reveal && 4 - r < shownCount}>
              <span class="rn">#{r + 1}</span>
              {#if reveal && 4 - r < shownCount}{#key r}<span class="rt pop-in">{t.options[i]}</span>{/key}{:else}<span class="rt q">?</span>{/if}
            </div>
          {/each}
        </div>
      {/if}
      <div class="opts" class:wide={!t.ordered}>
        {#each t.options as o, i}
          <div class="tile flip-in" style="animation-delay:{i * 60}ms" class:right={reveal && isShown(i)} class:fake={done && rankOf(i) < 0}>
            <span class="tt">{o}</span>
            {#if reveal && isShown(i) && t.ordered}<span class="badge">#{rankOf(i) + 1}</span>{/if}
            {#if done && pickCount(i)}<span class="cnt">👆 {pickCount(i)}</span>{/if}
          </div>
        {/each}
      </div>
    </div>

    {#if !reveal}
      <div class="locks">
        {#each players as p (p.id)}
          <div class="lock" class:on={t.locked[p.id]}>
            <Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={50} />
            <span>{t.locked[p.id] ? '🔒' : '🤔'}</span>
          </div>
        {/each}
      </div>
      <div class="tw"><Timer until={t.until} total={T.pick} {now} /><span class="secs-big">{secs(t.until)}</span></div>
    {:else if done}
      <div class="results">
        {#each units as u, i (u.id)}
          {@const r = t.unitPts[u.id]}
          <div class="res slide-up" style="animation-delay:{i * 120}ms">
            <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={36} />
            <span class="nm">{u.name}</span>
            {#if !s.teamMode && t.results[u.id]}<span class="pill">{t.results[u.id].n}/5</span>{/if}
            {#if r?.bonus}<span class="pill fire">🔥 +{r.bonus}</span>{/if}
            <span class="pill" class:ok={r?.pts > 0}>+{r?.pts || 0}</span>
          </div>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<style>
  .main {
    flex: 1; display: flex; flex-direction: column; gap: 0.9rem; align-items: center; justify-content: center;
    padding: 0.3rem 2rem 0.8rem; max-width: 1500px; width: 100%; margin: 0 auto; position: relative; z-index: 1;
  }
  .qhead { display: flex; gap: 0.7rem; font-size: 1.4rem; }
  .qcard { background: #fff; color: var(--paper-ink); border-radius: 28px; padding: 0.9rem 2.2rem 1.1rem; text-align: center; box-shadow: var(--paper-lift); }
  .qcard h1 { margin: 0; font-size: clamp(1.7rem, calc(3 * var(--vw)), 2.8rem); line-height: 1.15; }
  .board { display: flex; gap: 1.5rem; width: 100%; align-items: stretch; justify-content: center; }
  .ranks { display: flex; flex-direction: column; gap: 0.45rem; min-width: 300px; }
  .rank { display: flex; align-items: center; gap: 0.7rem; background: rgba(255, 255, 255, 0.08); border-radius: 18px; padding: 0.4rem 0.9rem 0.4rem 0.4rem; flex: 1; }
  .rank.on { background: var(--green); color: #fff; box-shadow: 0 6px 0 var(--green-dark); }
  .rank.on .rn { background: #fff; color: var(--green-dark); }
  .rn { font-family: var(--font-display); font-size: 1.5rem; background: rgba(0, 0, 0, 0.25); color: #fff; border-radius: 12px; min-width: 3rem; text-align: center; padding: 0.1rem 0.4rem; }
  .rt { font-family: var(--font-display); font-size: 1.45rem; }
  .rt.q { opacity: 0.4; }
  .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 0.55rem; flex: 1; max-width: 860px; }
  .opts.wide { grid-template-columns: repeat(5, 1fr); max-width: 1300px; }
  .tile {
    position: relative; display: flex; align-items: center; justify-content: center; text-align: center; min-height: 3.6rem;
    background: #fff; color: var(--paper-ink); border-radius: 18px; padding: 0.45rem 0.9rem; font-weight: 900;
    font-size: clamp(1.05rem, calc(1.5 * var(--vw)), 1.45rem); line-height: 1.15; transition: background 0.3s, color 0.3s, opacity 0.4s, transform 0.3s;
    box-shadow: 0 5px 0 var(--paper-edge);
  }
  .tile.right { background: var(--green); color: #fff; transform: scale(1.03); }
  .tile.fake { opacity: 0.35; text-decoration: line-through; }
  .badge { position: absolute; top: -10px; left: -8px; background: #fff; color: var(--green-dark); box-shadow: 0 3px 0 var(--green-dark); font-family: var(--font-display); border-radius: 99px; padding: 0 0.5rem; font-size: 1rem; }
  .cnt { position: absolute; bottom: -10px; right: -6px; background: var(--paper-ink); color: #fff; border-radius: 99px; padding: 0 0.45rem; font-size: 0.85rem; text-decoration: none; }
  .locks { display: flex; gap: 0.9rem; flex-wrap: wrap; justify-content: center; }
  .lock { display: flex; flex-direction: column; align-items: center; opacity: 0.5; transition: all 0.2s; }
  .lock.on { opacity: 1; transform: translateY(-4px); }
  .tw { width: 100%; max-width: 640px; display: flex; align-items: center; gap: 1rem; }
  .secs-big { font-family: var(--font-display); font-size: 1.7rem; min-width: 2.5rem; }
  .results { display: flex; gap: 0.6rem; flex-wrap: wrap; justify-content: center; }
  .res { display: flex; align-items: center; gap: 0.5rem; background: var(--surface); border-radius: 16px; padding: 4px 0.8rem 4px 4px; font-size: 1.1rem; }
  .nm { font-weight: 900; }
  .pill.ok { background: var(--green); color: #fff; }
  .pill.fire { background: #f97316; color: #fff; }
</style>
