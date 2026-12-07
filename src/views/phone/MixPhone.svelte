<script>
  import ReactBar from '../../components/ReactBar.svelte';
  import StepFlow from '../../components/StepFlow.svelte';
  import { MODES } from '../../lib/modes.js';
  import { sfx } from '../../lib/sound.js';

  let { s, myUnit, send, now, react } = $props();

  const x = $derived(s.mix);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const mode = $derived(x?.mode ? MODES[x.mode] : null);
  const chooser = $derived(x?.chooser ? s.units[x.chooser] : null);
  const mine = $derived(!!x && x.chooser === myUnit);

  function choose(m) {
    sfx.pick();
    navigator.vibrate?.(40);
    send('mchoose', { m });
  }
</script>

{#if x}
  {#if s.phase === 'mchoose'}
    <div class="stack center">
      <p class="qmini">🎉 Game {x.round} of {x.rounds} · ⏱ {secs(x.until)}</p>
      {#if mine}
        <h2>🫵 You pick the next game!</h2>
        <p class="muted">{s.teamMode ? 'Your team is' : "You're"} in last place, so it's your call.</p>
        <div class="opts">
          {#each x.options as m (m)}
            <button class="opt" style="--mc:{MODES[m].color}" onclick={() => choose(m)}>
              <span class="oi">{MODES[m].icon}</span>
              <span><b>{MODES[m].name}</b><small>{MODES[m].tagline}</small></span>
            </button>
          {/each}
        </div>
      {:else}
        <div class="bigemoji bounce">🤔</div>
        <h2><span style="color:{chooser?.color}">{chooser?.name}</span> is picking the next game…</h2>
        <ReactBar onReact={react} />
      {/if}
    </div>

  {:else if s.phase === 'mpick' && mode}
    <div class="stack center" style="--mc:{mode.color}">
      <p class="muted">Next game</p>
      <span class="icon-tile" style="--sz:72px">{mode.icon}</span>
      <h2 style="color:{mode.color}">{mode.name}</h2>
      <div class="wide"><StepFlow steps={mode.steps} color={mode.color} size="small" animate /></div>
      <p class="muted">Starting in {secs(x.until)}…</p>
    </div>

  {:else if s.phase === 'mscore'}
    <div class="stack center pop-in">
      <div class="bigemoji">{x.place[myUnit] >= 500 ? '🏆' : x.place[myUnit] ? '👏' : '😅'}</div>
      <h2>{x.place[myUnit] >= 500 ? 'You won that one!' : x.place[myUnit] ? 'Nice!' : 'No points this time'}</h2>
      {#if x.place[myUnit]}<p class="pts">+{x.place[myUnit]}</p>{/if}
      <ReactBar onReact={react} />
    </div>
  {/if}
{/if}

<style>
  .qmini { margin: 0; text-align: center; }
  .wide { width: 100%; }
  .opts { display: flex; flex-direction: column; gap: 0.6rem; width: 100%; }
  .opt {
    display: flex; align-items: center; gap: 0.8rem; text-align: left; padding: 0.7rem 0.9rem; border-radius: 20px; border: none;
    background: var(--mc); color: #fff; font: inherit; cursor: pointer; box-shadow: 0 6px 0 color-mix(in srgb, var(--mc) 60%, #1a0640); transition: transform 0.15s;
  }
  .opt:active { transform: scale(0.96); }
  .oi { font-size: 2.2rem; }
  .opt b { display: block; font-family: var(--font-display); font-weight: 400; font-size: 1.3rem; }
  .opt small { display: block; opacity: 0.9; font-weight: 700; }
  .pts { font-family: var(--font-display); font-size: 2.2rem; color: var(--green); margin: 0; }
</style>
