<script>
  // The big screen's settings menu: one ⚙️ button opens a panel with labelled switches
  // (Lewis, music, sound effects, fullscreen, the experimental 3D studio) and the room actions.
  // Pause stays outside it, next to the button: it's needed fast.
  import { lewis, setLewisOn } from '../lib/presenter.svelte.js';
  import { studio3d, setStudio3D } from '../lib/studio3d.svelte.js';
  import { unlockAudio } from '../lib/sound.js';

  let {
    music = false, muted = false, full = false, canFull = false, watching = false, inGame = false,
    onMusic, onSfx, onFull, onLobby, onNewRoom
  } = $props();

  let open = $state(false);
  let box = $state(null);

  function close() { open = false; }
  function outside(e) { if (open && box && !box.contains(e.target)) close(); }
  function key(e) { if (open && e.key === 'Escape') { close(); box?.querySelector('.menu-btn')?.focus(); } }
  const act = (fn) => () => { close(); fn?.(); };
</script>

<svelte:window onpointerdown={outside} onkeydown={key} />

{#snippet sw(label, on, toggle, note = '', badge = '')}
  <button class="row" role="switch" aria-checked={on} onclick={toggle}>
    <span class="txt">
      <span class="label">{label}{#if badge}<small class="badge">{badge}</small>{/if}</span>
      {#if note}<small class="note">{note}</small>{/if}
    </span>
    <span class="switch" class:on aria-hidden="true"><i></i></span>
  </button>
{/snippet}

<div class="menu" class:open bind:this={box}>
  <button class="icon-btn menu-btn" aria-label="Settings" aria-expanded={open} aria-haspopup="true" title="Settings" onclick={() => (open = !open)}>⚙️</button>
  {#if open}
    <div class="panel pop-in" role="menu">
      <h3>Sound</h3>
      {@render sw('🎙️ Lewis, the presenter', lewis.on, () => { unlockAudio(); setLewisOn(!lewis.on); })}
      {@render sw('🎵 Music', music, onMusic)}
      {@render sw('🔊 Sound effects', !muted, onSfx)}

      <h3>Screen</h3>
      {#if canFull}{@render sw('⛶ Fullscreen', full, onFull)}{/if}
      {@render sw('🎬 3D studio', studio3d.on && !studio3d.failed, () => setStudio3D(!(studio3d.on && !studio3d.failed)),
        studio3d.failed && studio3d.on ? 'Too slow on this screen, so it switched off. Turn it on to try again.' : 'The lobby, team photos, intros, results, Brain Board, Wedge Rush, Showdown, Closest Call, Fake Out, Odd One Out, Hot Take, Who Wrote That? and Who Knows Who in a 3D TV studio',
        'Experimental')}

      {#if !watching}
        <h3>Room</h3>
        <div class="acts">
          {#if inGame}<button class="act" onclick={act(onLobby)}>🏠 Back to lobby</button>{/if}
          <button class="act" onclick={act(onNewRoom)}>↻ New room</button>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .menu { position: relative; }
  .panel {
    position: absolute; right: 0; top: calc(100% + 10px); z-index: 50; width: 340px;
    background: #2a1a86; color: #fff; border-radius: 22px; padding: 0.4rem 0.9rem 0.9rem;
    box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.12), var(--lift); transform-origin: top right;
  }
  h3 {
    margin: 0.7rem 0 0.2rem; font-family: var(--font-body); font-weight: 800; font-size: 0.8rem;
    letter-spacing: 0.08em; text-transform: uppercase; color: rgba(255, 255, 255, 0.55);
  }
  .row {
    display: flex; align-items: center; gap: 0.8rem; width: 100%; padding: 0.5rem 0.6rem; margin: 0 -0.6rem;
    box-sizing: content-box; background: none; border: 0; border-radius: 14px; color: inherit; font: inherit; text-align: left; cursor: pointer;
  }
  .row:hover, .row:focus-visible { background: rgba(255, 255, 255, 0.08); outline: none; }
  .txt { flex: 1; display: grid; gap: 0.1rem; }
  .label { font-weight: 800; font-size: 1.05rem; display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
  .note { font-size: 0.8rem; color: rgba(255, 255, 255, 0.65); font-weight: 700; line-height: 1.25; }
  .badge {
    font-size: 0.68rem; font-weight: 900; text-transform: uppercase; letter-spacing: 0.05em;
    background: var(--sun); color: #3a2600; border-radius: 999px; padding: 0.05rem 0.5rem;
  }
  .switch {
    flex: none; width: 46px; height: 26px; border-radius: 999px; background: rgba(255, 255, 255, 0.2);
    position: relative; transition: background 0.2s;
  }
  .switch i { position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: transform 0.2s; }
  .switch.on { background: var(--green, #22c55e); }
  .switch.on i { transform: translateX(20px); }
  .acts { display: flex; gap: 0.5rem; margin-top: 0.3rem; }
  .act {
    flex: 1; border: 0; border-radius: 14px; padding: 0.55rem 0.6rem; cursor: pointer;
    background: rgba(255, 255, 255, 0.12); color: #fff; font: inherit; font-weight: 800; font-size: 0.95rem;
  }
  .act:hover, .act:focus-visible { background: rgba(255, 255, 255, 0.22); outline: none; }
  @media (prefers-reduced-motion: reduce) { .switch, .switch i { transition: none; } }
</style>
