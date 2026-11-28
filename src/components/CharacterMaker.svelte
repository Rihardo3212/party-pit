<script>
  // Phone: build your toy figure. Big preview on top, part tabs, picture tiles and color swatches below.
  import Character from './Character.svelte';
  import { PARTS, PALETTE, POSES, POSE_NAMES, ADJUST, ADJ_MAX, randomChar, cleanChar } from '../lib/character.js';
  import { sfx } from '../lib/sound.js';

  let { start = null, color = '#ffc400', onDone } = $props();
  // svelte-ignore state_referenced_locally
  let c = $state(cleanChar(start) || randomChar());
  let tab = $state(0);
  let mood = $state('happy');
  let moodT;

  const TABS = [
    { k: 'hd', icon: '🙂', label: 'Face', colors: [['sk', 'Skin']] },
    { k: 'hr', icon: '💇', label: 'Hair', colors: [['hc', 'Color']] },
    { k: 'ey', icon: '👀', label: 'Eyes', colors: [['ec', 'Color']] },
    { k: 'br', icon: '🤨', label: 'Brows' },
    { k: 'no', icon: '👃', label: 'Nose' },
    { k: 'mo', icon: '👄', label: 'Mouth' },
    { k: 'fh', icon: '🧔', label: 'Beard', colors: [['hc', 'Color']] },
    { k: 'mk', icon: '✨', label: 'Marks', colors: [['xc', 'Paint']] },
    { k: 'gl', icon: '👓', label: 'Glasses' },
    { k: 'ht', icon: '🎩', label: 'Hat', colors: [['kc', 'Color']] },
    { k: 'ex', icon: '🐱', label: 'Extras', colors: [['xc', 'Color']] },
    { k: 'tp', icon: '👕', label: 'Outfit', colors: [['tc', 'Top'], ['pc', 'Pants']] },
    { k: 'ps', icon: '🕺', label: 'Pose' },
    { k: 'bg', icon: '🖼️', label: 'Backdrop' }
  ];
  const t = $derived(TABS[tab]);
  const isBody = $derived(t.k === 'tp' || t.k === 'ps');
  const poseView = $derived(t.k === 'ps' ? POSES[c.ps] : null);
  // Eyes, brows, nose and mouth can also be moved and resized (sliders), as goofy as you like.
  let adjust = $state(false);
  const sliders = $derived(ADJUST[t.k] || null);
  const moving = $derived(adjust && !!sliders);
  function openTab(i) {
    tab = i;
    adjust = false;
  }
  let tickT = 0;
  function slide(k, v) {
    c[k] = Number(v);
    mood = 'idle'; // a straight face while placing parts
    clearTimeout(moodT);
    const n = performance.now();
    if (n - tickT > 90) { sfx.tick?.(); tickT = n; }
  }
  function resetPart() {
    for (const [k] of sliders) c[k] = 10;
    sfx.pop();
  }
  function weird() {
    for (const [k] of sliders) c[k] = Math.random() < 0.5 ? Math.floor(Math.random() * 5) : ADJ_MAX - Math.floor(Math.random() * 5);
    sfx.whoosh?.();
  }

  function smile() {
    mood = 'happy';
    clearTimeout(moodT);
    moodT = setTimeout(() => (mood = 'idle'), 1100);
  }
  function pick(k, v) {
    c[k] = v;
    sfx.pop();
    smile();
  }
  function roll() {
    c = randomChar();
    sfx.whoosh?.();
    smile();
  }
  $effect(() => { smile(); return () => clearTimeout(moodT); });
</script>

<!-- data-nofit: the maker fills the phone screen itself (the tiles scroll), so it is never shrunk -->
<div class="maker" style="--me:{color}" data-nofit>
  <div class="preview">
    <!-- face parts: a close-up; outfit and pose: the whole body -->
    {#if isBody}
      <div class="fig"><Character {c} mood={t.k === 'ps' ? 'cheer' : mood} pose={poseView} full /></div>
    {:else}
      <div class="fig bust"><Character {c} {mood} /></div>
    {/if}
    <button class="dice" aria-label="Random character" onclick={roll}>🎲</button>
  </div>

  <div class="tabs" role="tablist">
    {#each TABS as x, i}
      <button role="tab" class="tab" class:on={tab === i} aria-selected={tab === i} onclick={() => openTab(i)}>
        <span class="ti">{x.icon}</span><span class="tl">{x.label}</span>
      </button>
    {/each}
  </div>

  {#if sliders}
    <div class="seg" role="group" aria-label="Pick a style or move it">
      <button class:on={!adjust} onclick={() => (adjust = false)}>🎨 Style</button>
      <button class:on={adjust} onclick={() => (adjust = true)}>🎚️ Move & size</button>
    </div>
  {/if}

  <div class="area">
  {#if moving}
    <div class="adjust">
      {#each sliders as [k, label]}
        <label class="sl-row">
          <span class="sl-name">{label}</span>
          <input type="range" min="0" max={ADJ_MAX} step="1" value={c[k] ?? 10} oninput={(e) => slide(k, e.currentTarget.value)} />
        </label>
      {/each}
      <div class="adj-btns">
        <button class="btn ghost small" onclick={resetPart}>↺ Normal</button>
        <button class="btn ghost small" onclick={weird}>🤪 Make it weird</button>
      </div>
    </div>
  {:else}
  <div class="tiles" class:body={isBody}>
    {#each Array(PARTS[t.k]) as _, i}
      <button class="tile" class:on={c[t.k] === i} onclick={() => pick(t.k, i)} aria-label="{t.label} {i + 1}">
        {#if t.k === 'ps'}
          <Character c={c} pose={POSES[i]} full still />
          <span class="pn">{POSE_NAMES[i]}</span>
        {:else}
          <Character c={{ ...c, [t.k]: i }} full={isBody} still />
          {#if i === 0 && ['fh', 'mk', 'gl', 'ht', 'ex', 'hr'].includes(t.k)}<span class="none">none</span>{/if}
          {#if i === 0 && t.k === 'bg'}<span class="none">your color</span>{/if}
        {/if}
      </button>
    {/each}
  </div>
  {/if}
  </div>

  {#each moving ? [] : t.colors || [] as [ck, label]}
    <div class="swatches">
      {#if (t.colors || []).length > 1}<span class="sl">{label}</span>{/if}
      {#each PALETTE[ck] as col, i}
        <button class="sw" class:on={c[ck] === i} style="--sw:{col}" aria-label="{label} color {i + 1}" onclick={() => pick(ck, i)}></button>
      {/each}
    </div>
  {/each}

  <button class="btn green big block" onclick={() => onDone(cleanChar(c))}>✓ That's me!</button>
</div>

<style>
  /* Fills the screen under the header: preview, tabs and button stay put, the tile area scrolls. */
  .maker {
    display: flex; flex-direction: column; gap: 0.5rem; width: 100%;
    height: calc(100dvh - 72px - max(0px, env(safe-area-inset-top) - 11px) - max(0px, env(safe-area-inset-bottom) - 16px));
    max-height: 900px;
  }
  .maker > * { flex: none; }
  .maker > .area { flex: 1 1 0; min-height: 96px; overflow-y: auto; overscroll-behavior: contain; padding: 0.05rem 0.15rem; }
  .preview {
    position: relative; height: clamp(130px, 25dvh, 260px); border-radius: 26px;
    background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--me) 35%, #fff), color-mix(in srgb, var(--me) 70%, #2b2240));
    box-shadow: inset 0 -10px 0 color-mix(in srgb, var(--me) 50%, #000), 0 10px 22px -10px rgba(0, 0, 0, 0.6);
    display: flex; justify-content: center; overflow: hidden; padding-top: 0.4rem;
  }
  .fig { height: 100%; aspect-ratio: 224 / 362; flex: none; }
  .fig.bust { aspect-ratio: 1; height: calc(100% - 0.5rem); border-radius: 22px; overflow: hidden; }
  .dice {
    position: absolute; right: 0.6rem; top: 0.6rem; width: 52px; height: 52px; border-radius: 16px;
    font-size: 1.7rem; background: #fff; box-shadow: 0 6px 14px -4px rgba(0, 0, 0, 0.45);
    transition: transform 0.15s;
  }
  .dice:active { transform: scale(0.88) rotate(-20deg); }

  .tabs { display: flex; gap: 0.35rem; overflow-x: auto; padding: 0.15rem 0.1rem 0.35rem; scrollbar-width: none; }
  .tabs::-webkit-scrollbar { display: none; }
  .tab {
    flex: none; display: flex; flex-direction: column; align-items: center; gap: 0.05rem;
    min-width: 58px; padding: 0.35rem 0.4rem; border-radius: 14px;
    background: var(--surface-hi); color: var(--text, #fff); font-weight: 800; font-size: 0.72rem;
    box-shadow: 0 4px 10px -5px rgba(0, 0, 0, 0.5);
  }
  .tab .ti { font-size: 1.35rem; line-height: 1.1; }
  .tab.on { background: var(--me); color: #fff; box-shadow: 0 6px 16px -6px color-mix(in srgb, var(--me) 80%, transparent); }

  .tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.45rem; }
  .tile {
    position: relative; aspect-ratio: 1; border-radius: 16px; padding: 3px;
    background: radial-gradient(circle at 50% 35%, #fff, #e4ddf3);
    box-shadow: 0 4px 10px -5px rgba(0, 0, 0, 0.5); border: 3px solid transparent;
    transition: transform 0.12s;
  }
  .tiles.body .tile { aspect-ratio: 0.72; }
  .tile:active { transform: scale(0.92); }
  .tile.on { border-color: var(--me); box-shadow: 0 0 0 3px #fff, 0 6px 16px -6px color-mix(in srgb, var(--me) 80%, transparent); }
  .none, .pn {
    position: absolute; left: 50%; bottom: 4px; transform: translateX(-50%);
    font-size: 0.62rem; font-weight: 900; color: #fff; background: rgba(43, 34, 64, 0.8); border-radius: 999px; padding: 0 0.4rem; white-space: nowrap;
  }

  .seg { display: flex; gap: 0.3rem; background: var(--surface); border-radius: 14px; padding: 0.25rem; }
  .seg button { flex: 1; padding: 0.35rem 0.3rem; border-radius: 11px; font-weight: 900; font-size: 0.88rem; color: var(--text, #fff); background: transparent; }
  .seg button.on { background: var(--me); color: #fff; box-shadow: 0 4px 12px -5px color-mix(in srgb, var(--me) 80%, transparent); }

  .adjust { display: flex; flex-direction: column; gap: 0.05rem; padding: 0 0.2rem; }
  .sl-row { display: grid; grid-template-columns: 5.6rem 1fr; align-items: center; gap: 0.5rem; }
  .sl-name { font-weight: 900; font-size: 0.85rem; text-align: left; }
  input[type='range'] { -webkit-appearance: none; appearance: none; width: 100%; height: 30px; background: transparent; touch-action: pan-y; }
  input[type='range']::-webkit-slider-runnable-track { height: 10px; border-radius: 999px; background: var(--surface-hi); box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.35); }
  input[type='range']::-moz-range-track { height: 10px; border-radius: 999px; background: var(--surface-hi); }
  input[type='range']::-webkit-slider-thumb {
    -webkit-appearance: none; width: 28px; height: 28px; margin-top: -9px; border-radius: 50%;
    background: var(--me); border: 3px solid #fff; box-shadow: 0 3px 8px rgba(0, 0, 0, 0.45);
  }
  input[type='range']::-moz-range-thumb { width: 24px; height: 24px; border-radius: 50%; background: var(--me); border: 3px solid #fff; }
  .adj-btns { display: flex; gap: 0.5rem; justify-content: center; margin-top: 0.1rem; }
  .adj-btns .btn { padding: 0.35rem 0.8rem; font-size: 0.85rem; }

  /* one row of colors that scrolls sideways */
  .swatches { display: flex; gap: 0.4rem; align-items: center; overflow-x: auto; padding: 0.3rem 0.2rem; scrollbar-width: none; }
  .swatches::-webkit-scrollbar { display: none; }
  .sl { font-weight: 900; font-size: 0.78rem; opacity: 0.8; flex: none; }
  .sw { flex: none; width: 30px; height: 30px; border-radius: 50%; background: var(--sw); box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.2), 0 3px 8px -3px rgba(0, 0, 0, 0.5); border: 3px solid transparent; }
  .sw.on { border-color: #fff; transform: scale(1.15); }
</style>
