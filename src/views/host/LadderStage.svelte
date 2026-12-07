<script>
  import Avatar from '../../components/Avatar.svelte';
  import Timer from '../../components/Timer.svelte';
  import { T, STEPS } from '../../engine/ladder.js';

  let { s, avatars, now } = $props();

  const l = $derived(s.ladder);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const players = $derived(s.order.filter((pid) => s.players[pid]?.unit).map((pid) => ({ id: pid, ...s.players[pid] })));
  const colorOf = (p) => (s.teamMode ? s.units[p.unit]?.color : p.color) || p.color;
  const reveal = $derived(s.phase === 'lreveal');
  const shown = $derived(l ? l.clues.length : 0);
  const LETTERS = 'ABCDEF';
  // At the reveal: who picked what, and on which clue.
  const pickers = (i) => players.filter((p) => l.picks[p.id]?.i === i);
  const units = $derived(s.unitOrder.map((id) => ({ id, ...s.units[id] })));
</script>

{#if l}
  <section class="main">
    <div class="qhead">
      <span class="chip" style="--c:#0ea5e9; --cd:#0369a1">🪜 Clue Ladder</span>
      <span class="chip sun">Mystery {l.round} of {l.rounds}</span>
      <span class="chip" style="--c:#6d5bd0; --cd:#4c3ba8">❓ {l.kind}</span>
    </div>

    <div class="cols">
      <!-- the ladder: one rung per clue, worth less as it gets easier -->
      <div class="ladder">
        {#each STEPS as pts, i}
          {@const open = i < shown}
          <div class="rung" class:open class:now={!reveal && i === shown - 1} class:dim={reveal && !open}>
            <span class="rp">{pts}</span>
            {#if open}
              {#key l.clues[i]}<span class="rc pop-in">{l.clues[i]}</span>{/key}
            {:else}
              <span class="rc locked">🔒 Clue {i + 1}</span>
            {/if}
          </div>
        {/each}
      </div>

      <div class="side">
        <div class="opts">
          {#each l.options as o, i}
            <div class="opt flip-in" style="animation-delay:{i * 70}ms" class:correct={reveal && i === l.answer} class:faded={reveal && i !== l.answer}>
              <span class="coin l{i % 4}">{LETTERS[i]}</span>
              <span class="ot">{o}</span>
              {#if reveal}
                <span class="who">
                  {#each pickers(i) as p (p.id)}
                    <span class="pk"><Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={30} /><b>{l.picks[p.id].at + 1}</b></span>
                  {/each}
                </span>
              {/if}
            </div>
          {/each}
        </div>

        {#if !reveal}
          <div class="locks">
            {#each players as p (p.id)}
              <div class="lock" class:on={l.picks[p.id] !== undefined}>
                <Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={46} />
                <span>{l.picks[p.id] !== undefined ? `🔒 ${l.picks[p.id].at + 1}` : '🤔'}</span>
              </div>
            {/each}
          </div>
          <div class="tw">
            <Timer until={l.until} total={shown >= 5 ? T.last : T.clue} {now} />
            <span class="secs-big">{secs(l.until)}</span>
          </div>
          <p class="note">{shown < 5 ? `Next clue in ${secs(l.until)}… worth ${STEPS[shown]} then` : 'Last clue! Lock in now!'}</p>
        {:else}
          <div class="results">
            {#each units as u, i (u.id)}
              {@const r = l.unitPts[u.id]}
              <div class="res slide-up" style="animation-delay:{300 + i * 150}ms">
                <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={38} />
                <span class="rn">{u.name}</span>
                {#if r?.bonus}<span class="pill fire">🔥 +{r.bonus}</span>{/if}
                <span class="pill" class:ok={r?.pts > 0}>+{r?.pts || 0}</span>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    </div>
  </section>
{/if}

<style>
  .main {
    flex: 1; display: flex; flex-direction: column; gap: 1rem; align-items: center; justify-content: center;
    padding: 0.3rem 2rem 0.8rem; max-width: 1500px; width: 100%; margin: 0 auto; position: relative; z-index: 1;
  }
  .qhead { display: flex; gap: 0.7rem; font-size: 1.4rem; }
  .cols { display: grid; grid-template-columns: 1.25fr 1fr; gap: 1.6rem; width: 100%; align-items: start; }
  .ladder { display: flex; flex-direction: column-reverse; gap: 0.55rem; }
  .rung {
    display: flex; align-items: center; gap: 0.9rem; background: rgba(255, 255, 255, 0.07); border-radius: 22px;
    padding: 0.55rem 1rem 0.55rem 0.55rem; min-height: 3.6rem; transition: transform 0.3s, background 0.3s, opacity 0.3s;
  }
  .rung.open { background: #fff; color: #2b2240; box-shadow: 0 10px 26px -12px rgba(0, 0, 0, 0.6); }
  .rung.now { transform: scale(1.03); box-shadow: 0 0 0 4px #0ea5e9, 0 16px 34px -12px rgba(14, 165, 233, 0.7); }
  .rung.dim { opacity: 0.45; }
  .rp {
    flex: none; min-width: 4.6rem; text-align: center; font-family: var(--font-display); font-size: 1.5rem; color: #fff;
    background: #0ea5e9; border-radius: 16px; padding: 0.2rem 0.5rem;
  }
  .rc { font-size: clamp(1.15rem, calc(1.6 * var(--vw)), 1.55rem); font-weight: 800; line-height: 1.25; }
  .rc.locked { opacity: 0.6; font-family: var(--font-display); font-weight: 400; }
  .side { display: flex; flex-direction: column; gap: 0.9rem; align-items: center; }
  .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; width: 100%; }
  .opt { font-size: clamp(1.05rem, calc(1.4 * var(--vw)), 1.4rem); padding: 0.45rem 0.9rem 0.45rem 0.45rem; flex-wrap: wrap; }
  .ot { flex: 1; min-width: 0; }
  .who { display: flex; gap: 0.2rem; flex-wrap: wrap; width: 100%; padding-left: 2.6rem; }
  .who:empty { display: none; }
  .pk { position: relative; }
  .pk b {
    position: absolute; right: -4px; bottom: -4px; background: #0ea5e9; color: #fff; border-radius: 99px; font-size: 0.7rem;
    min-width: 1.1rem; text-align: center; font-family: var(--font-display); font-weight: 400;
  }
  .locks { display: flex; gap: 0.8rem; flex-wrap: wrap; justify-content: center; }
  .lock { display: flex; flex-direction: column; align-items: center; opacity: 0.5; transition: all 0.2s; font-weight: 800; }
  .lock.on { opacity: 1; transform: translateY(-4px); }
  .tw { width: 100%; display: flex; align-items: center; gap: 1rem; }
  .secs-big { font-family: var(--font-display); font-size: 1.7rem; min-width: 2.5rem; }
  .note { margin: 0; font-size: 1.1rem; opacity: 0.85; }
  .results { display: flex; flex-direction: column; gap: 0.4rem; width: 100%; max-width: 460px; }
  .res { display: flex; align-items: center; gap: 0.6rem; background: var(--surface); border-radius: 16px; padding: 4px 0.8rem 4px 4px; font-size: 1.1rem; }
  .rn { flex: 1; font-weight: 900; }
  .pill.ok { background: var(--green); color: #fff; }
  .pill.fire { background: #f97316; color: #fff; }
</style>
