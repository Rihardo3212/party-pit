<script>
  // Party Mix between mini games: last place picks the next game, the next game card, and the results.
  import Avatar from '../../components/Avatar.svelte';
  import Timer from '../../components/Timer.svelte';
  import StepFlow from '../../components/StepFlow.svelte';
  import { MODES } from '../../lib/modes.js';
  import { T } from '../../engine/mix.js';

  let { s, avatars, now } = $props();

  const x = $derived(s.mix);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const U = (uid) => ({ id: uid, ...s.units[uid] });
  const units = $derived(s.unitOrder.map(U));
  const mode = $derived(x?.mode ? MODES[x.mode] : null);
  const chooser = $derived(x?.chooser ? U(x.chooser) : null);
  const ranked = $derived(s.phase === 'mscore' ? [...units].sort((a, b) => (x.mini[b.id] || 0) - (x.mini[a.id] || 0)) : []);
  const total = $derived([...units].sort((a, b) => b.score - a.score));
</script>

{#if x}
  <section class="main">
    <div class="center">
      <div class="qhead">
        <span class="chip" style="--c:#ff4fa3; --cd:#c0267a">🎉 Party Mix</span>
        <span class="chip sun">Game {x.round} of {x.rounds}</span>
      </div>

      {#if s.phase === 'mchoose' && chooser}
        <div class="who pop-in">
          <Avatar src={avatars[chooser.id]} color={chooser.color} name={chooser.name} size={84} />
          <div>
            <div class="sticker big tilt-r">🫵 Last place picks!</div>
            <p class="note"><b style="color:{chooser.color}">{chooser.name}</b> is choosing the next game on {s.teamMode ? 'their phones' : 'their phone'}…</p>
          </div>
        </div>
        <div class="opts">
          {#each x.options as m, i (m)}
            <div class="opt flip-in" style="--mc:{MODES[m].color}; animation-delay:{i * 0.12}s">
              <span class="oi">{MODES[m].icon}</span>
              <span class="on">{MODES[m].name}</span>
              <span class="ot">{MODES[m].tagline}</span>
            </div>
          {/each}
        </div>
        <div class="tw"><Timer until={x.until} total={T.choose} {now} /><span class="secs-big">{secs(x.until)}</span></div>

      {:else if s.phase === 'mpick' && mode}
        <div class="sticker big tilt-r">{x.picked ? `🫵 ${s.players[x.picked]?.name || chooser?.name} picked…` : '🎰 The next game is…'}</div>
        <div class="pick pop-in" style="--mc:{mode.color}">
          <span class="pi">{mode.icon}</span>
          <div>
            <div class="pn">{mode.name}</div>
            <div class="pt">{mode.tagline}</div>
          </div>
        </div>
        <div class="steps"><StepFlow steps={mode.steps} color={mode.color} size="small" animate /></div>
        <div class="tw"><Timer until={x.until} total={T.pick} {now} /><span class="secs-big">{secs(x.until)}</span></div>

      {:else if s.phase === 'mscore'}
        <div class="sticker big tilt-r">{mode?.icon} {mode?.name} results</div>
        <div class="cols">
          <div class="results">
            {#each ranked as u, i (u.id)}
              <div class="res pop-in" style="animation-delay:{i * 0.12}s">
                <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={44} />
                <span class="rn">{u.name}</span>
                <span class="rm">{x.mini[u.id] || 0} pts</span>
                <span class="pill" class:ok={x.place[u.id] > 0}>+{x.place[u.id] || 0}</span>
              </div>
            {/each}
          </div>
          <div class="results standings">
            <div class="sh">Standings</div>
            {#each total as u, i (u.id)}
              <div class="res slim pop-in" style="animation-delay:{0.5 + i * 0.1}s">
                <span class="place">{i + 1}</span>
                <span class="rn" style="color:{u.color}">{u.name}</span>
                <span class="rm">{u.score}</span>
              </div>
            {/each}
          </div>
        </div>
        {#if x.round < x.rounds}<p class="note">Next: game {x.round + 1} of {x.rounds}</p>{:else}<p class="note">That was the last game!</p>{/if}
      {/if}
    </div>
  </section>
{/if}

<style>
  .main { flex: 1; display: flex; align-items: center; justify-content: center; padding: 0.3rem 1.5rem 0.6rem 170px; width: 100%; position: relative; z-index: 1; }
  .center {
    width: min(100%, 1100px); min-height: calc(60 * var(--vh));
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.9rem; padding: 0.6rem 1rem;
  }
  .qhead { display: flex; gap: 0.7rem; font-size: 1.3rem; }
  .sticker.big { font-size: 1.6rem; }
  .note { margin: 0; font-size: 1.25rem; }
  .who { display: flex; align-items: center; gap: 1rem; }
  .opts { display: flex; gap: 1rem; width: 100%; justify-content: center; }
  .opt {
    flex: 1; max-width: 300px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 0.2rem;
    background: var(--mc); color: #fff; border-radius: 26px; padding: 1rem 1rem 1.1rem; box-shadow: 0 6px 0 color-mix(in srgb, var(--mc) 60%, #1a0640);
  }
  .oi { font-size: 3.2rem; line-height: 1.1; }
  .on { font-family: var(--font-display); font-size: 1.7rem; }
  .ot { font-weight: 800; opacity: 0.9; }
  .tw { width: 100%; max-width: 560px; display: flex; align-items: center; gap: 1rem; }
  .secs-big { font-family: var(--font-display); font-size: 1.7rem; min-width: 2.5rem; }
  .pick { display: flex; align-items: center; gap: 1.2rem; background: var(--mc); color: #fff; border-radius: 28px; padding: 0.9rem 1.8rem; box-shadow: 0 6px 0 color-mix(in srgb, var(--mc) 60%, #1a0640); }
  .pi { font-size: 4rem; }
  .pn { font-family: var(--font-display); font-size: clamp(1.8rem, calc(3 * var(--vw)), 2.8rem); }
  .pt { font-weight: 800; opacity: 0.9; }
  .steps { width: 100%; max-width: 900px; }
  .cols { display: flex; gap: 2rem; align-items: flex-start; flex-wrap: wrap; justify-content: center; }
  .results { display: flex; flex-direction: column; gap: 0.45rem; min-width: 380px; }
  .standings { min-width: 260px; }
  .sh { font-family: var(--font-display); font-size: 1.3rem; opacity: 0.8; text-align: center; }
  .res { display: flex; align-items: center; gap: 0.7rem; background: var(--surface); border-radius: 17px; padding: 5px 0.9rem 5px 5px; font-size: 1.15rem; }
  .res.slim { padding: 0.45rem 0.9rem; }
  .place { font-family: var(--font-display); width: 1.6rem; text-align: center; opacity: 0.7; }
  .rn { font-weight: 900; flex: 1; }
  .rm { opacity: 0.8; font-weight: 800; }
  .pill.ok { background: var(--green); color: #fff; }
</style>
