<script>
  // Phone: build your toy figure. Big preview on top, group + part tabs, picture tiles and color swatches below.
  import { tick } from 'svelte';
  import Character from './Character.svelte';
  import Mii3DView from './Mii3DView.svelte';
  import PartTile from './PartTile.svelte';
  import { PARTS, PALETTE, POSES, POSE_NAMES, ADJUST, ADJ_MAX, randomChar, plainChar, cleanChar, partSvg } from '../lib/character.js';
  import { sfx } from '../lib/sound.js';

  let { start = null, color = '#ffc400', onDone } = $props();
  // svelte-ignore state_referenced_locally
  let c = $state(cleanChar(start) || plainChar());
  let tab = $state(0);
  let mood = $state('happy');
  let spinTrigger = $state(0);
  let zoomOverride = $state(null);
  let moodT;

  // Parts, grouped: 4 big group buttons, and a slim row with the parts of the open group.
  const TABS = [
    { k: 'hd', icon: '🙂', label: 'Shape', colors: [['sk', 'Skin']] },
    { k: 'ey', icon: '👀', label: 'Eyes', colors: [['ec', 'Color']] },
    { k: 'br', icon: '🤨', label: 'Brows' },
    { k: 'no', icon: '👃', label: 'Nose' },
    { k: 'mo', icon: '👄', label: 'Mouth' },
    { k: 'mk', icon: '✨', label: 'Marks', colors: [['xc', 'Paint']] },
    { k: 'hr', icon: '💇', label: 'Hair', colors: [['hc', 'Color']] },
    { k: 'fh', icon: '🧔', label: 'Beard', colors: [['hc', 'Color']] },
    { k: 'ht', icon: '🎩', label: 'Hat', colors: [['kc', 'Color']] },
    { k: 'gl', icon: '👓', label: 'Glasses' },
    { k: 'ex', icon: '🐱', label: 'Extras', colors: [['xc', 'Color']] },
    { k: 'tp', icon: '👕', label: 'Outfit', colors: [['tc', 'Top'], ['pc', 'Pants']] },
    { k: 'ps', icon: '🕺', label: 'Pose' },
    { k: 'bg', icon: '🖼️', label: 'Backdrop' }
  ];
  const GROUPS = [
    { icon: '🙂', label: 'Face', parts: [0, 1, 2, 3, 4, 5] },
    { icon: '💇', label: 'Hair', parts: [6, 7] },
    { icon: '🎩', label: 'Gear', parts: [8, 9, 10] },
    { icon: '👕', label: 'Style', parts: [11, 12, 13] }
  ];
  const group = $derived(GROUPS.findIndex((g) => g.parts.includes(tab)));
  // each group remembers which of its parts was open last
  const lastPart = GROUPS.map((g) => g.parts[0]);
  function openGroup(gi) {
    if (gi === group) return;
    lastPart[group] = tab;
    openTab(lastPart[gi]);
    sfx.pop();
  }
  // Options that can be left off: the first tile is a red "none" sign.
  const NONE = ['hr', 'br', 'fh', 'mk', 'gl', 'ht', 'ex'];
  // Smallest area a tile shows, so small parts (a mole, a nose) keep a sensible size.
  const MIN = { ey: 56, br: 56, no: 14, mo: 30, fh: 56, mk: 22 };
  const t = $derived(TABS[tab]);
  const isBody = $derived(t.k === 'tp' || t.k === 'ps');
  const showFull = $derived(zoomOverride ?? isBody);
  const poseView = $derived(t.k === 'ps' ? POSES[c.ps] : null);
  const bgSvg = $derived(!showFull && c.bg > 0 ? partSvg(c, 'bg', 'mkbg') : '');
  // Face parts, glasses, hats and extras can also be moved and resized (sliders), as goofy as you like.
  let adjust = $state(false);
  const sliders = $derived(ADJUST[t.k] && !(['gl', 'ht', 'ex'].includes(t.k) && !c[t.k]) ? ADJUST[t.k] : null);
  const moving = $derived(adjust && !!sliders);

  // The maker takes exactly the space under the header (measured, so it is right on every phone).
  function fill(node) {
    const box = node.closest('.fit-box');
    const inner = box?.firstElementChild;
    const set = () => {
      if (!box || !inner) return;
      const cs = getComputedStyle(inner);
      const h = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (h > 0) node.style.height = `${Math.max(400, Math.min(900, Math.floor(h)))}px`;
    };
    const ro = new ResizeObserver(set);
    if (box) ro.observe(box);
    set();
    return { destroy: () => ro.disconnect() };
  }

  // "More below" hint when the options don't all fit.
  let area = $state(null);
  let more = $state(false);
  const checkMore = () => { if (area) more = area.scrollTop + area.clientHeight < area.scrollHeight - 10; };
  $effect(() => {
    tab; adjust; // re-check when the options change
    tick().then(checkMore);
    if (!area) return;
    const ro = new ResizeObserver(checkMore);
    ro.observe(area);
    return () => ro.disconnect();
  });
  const scrollMore = () => area?.scrollBy({ top: area.clientHeight * 0.7, behavior: 'smooth' });
  function openTab(i) {
    tab = i;
    adjust = false;
    zoomOverride = null;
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
    spinTrigger += 1;
    sfx.whoosh?.();
    smile();
  }
  $effect(() => { smile(); return () => clearTimeout(moodT); });
</script>

<!-- data-nofit: the maker fills the phone screen itself (the tiles scroll), so it is never shrunk -->
<div class="maker" style="--me:{color}" data-nofit use:fill>
  <div class="preview">
    {#if bgSvg}
      <div class="bg-layer" aria-hidden="true">{@html bgSvg}</div>
    {/if}
    <!-- Live 360° 3D Mii viewport: zooms smoothly between head close-up and full body -->
    <div class="stage3d">
      <Mii3DView {c} mood={t.k === 'ps' ? 'cheer' : mood} pose={poseView} full={showFull} {spinTrigger} bgColor={color} />
    </div>
    <button
      class="zoom-btn"
      aria-label={showFull ? 'Zoom to face' : 'Show full body'}
      title={showFull ? 'Zoom to face' : 'Show full body'}
      onclick={() => { zoomOverride = !showFull; sfx.pop(); }}
    >{showFull ? '🙂' : '🧍'}</button>
    <button class="dice" aria-label="Random character" onclick={roll}>🎲</button>
    <span class="spin-hint" aria-hidden="true">↔ Drag to spin</span>
  </div>

  <div class="groups" role="tablist">
    {#each GROUPS as g, gi}
      <button role="tab" class="grp" class:on={group === gi} aria-selected={group === gi} onclick={() => openGroup(gi)}>
        <span class="gi">{g.icon}</span><span class="gl">{g.label}</span>
      </button>
    {/each}
  </div>
  <div class="parts" role="tablist" style="--n:{GROUPS[group].parts.length}">
    {#each GROUPS[group].parts as i (i)}
      <button role="tab" class="part" class:on={tab === i} aria-selected={tab === i} onclick={() => openTab(i)}>{TABS[i].label}</button>
    {/each}
  </div>

  {#if sliders}
    <div class="seg" role="group" aria-label="Pick a style or move it">
      <button class:on={!adjust} onclick={() => (adjust = false)}>🎨 Style</button>
      <button class:on={adjust} onclick={() => (adjust = true)}>🎚️ Move & size</button>
    </div>
  {/if}

  <div class="areawrap">
  <div class="area" bind:this={area} onscroll={checkMore}>
  {#each moving ? [] : t.colors || [] as [ck, label]}
    <div class="swatches">
      {#if (t.colors || []).length > 1}<span class="sl">{label}</span>{/if}
      {#each PALETTE[ck] as col, i}
        <button class="sw" class:on={c[ck] === i} style="--sw:{col}" aria-label="{label} color {i + 1}" onclick={() => pick(ck, i)}></button>
      {/each}
    </div>
  {/each}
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
          <div class="sil"><Character c={c} pose={POSES[i]} full still /></div>
          <span class="pn">{POSE_NAMES[i]}</span>
        {:else if i === 0 && NONE.includes(t.k)}
          <svg class="nosign" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="33" fill="none" stroke="#e0213a" stroke-width="10"/><path d="M27 27L73 73" stroke="#e0213a" stroke-width="10"/></svg>
        {:else if i === 0 && t.k === 'bg'}
          <div class="mycolor"></div>
          <span class="pn">your color</span>
        {:else}
          <PartTile c={{ ...c, [t.k]: i }} k={t.k} min={MIN[t.k] || 0} />
        {/if}
      </button>
    {/each}
  </div>
  {/if}
  </div>
  {#if more}<button class="more" onclick={scrollMore} aria-label="Show more options">More ▾</button>{/if}
  </div>

  <button class="btn green big block" onclick={() => onDone(cleanChar(c))}>✓ That's me!</button>
</div>

<style>
  /* Fills the screen under the header: preview, tabs and button stay put, the tile area scrolls. */
  .maker {
    overflow-x: clip;
    display: flex; flex-direction: column; gap: 0.5rem; width: 100%;
    height: calc(100dvh - 72px - max(0px, env(safe-area-inset-top) - 11px) - max(0px, env(safe-area-inset-bottom) - 16px));
    max-height: 900px;
  }
  .maker > * { flex: none; }
  .maker > .areawrap { flex: 1 1 0; min-height: 100px; position: relative; display: flex; flex-direction: column; }
  .area { flex: 1; min-height: 0; touch-action: pan-y; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; padding: 7px 7px 0.6rem; /* room for the white ring of the picked tile */ display: flex; flex-direction: column; gap: 0.45rem; }
  .area > *, .maker > * { min-width: 0; max-width: 100%; }
  /* a fade and a "More" chip at the bottom while there are more options below */
  .areawrap:has(.more)::after {
    content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 46px; pointer-events: none;
    background: linear-gradient(to bottom, transparent, var(--bg, #1b1530));
  }
  .more {
    position: absolute; left: 50%; bottom: 4px; transform: translateX(-50%); z-index: 2;
    padding: 0.3rem 0.9rem; border-radius: 999px; font-weight: 900; font-size: 0.85rem;
    background: #fff; color: var(--paper-ink); box-shadow: none;
    animation: more-bob 1.1s ease-in-out infinite alternate;
  }
  @keyframes more-bob { to { transform: translate(-50%, -4px); } }
  @media (prefers-reduced-motion: reduce) { .more { animation: none; } }
  .preview {
    position: relative; height: clamp(132px, 26dvh, 270px); border-radius: 26px;
    background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--me) 35%, #fff), color-mix(in srgb, var(--me) 70%, var(--paper-ink)));
    box-shadow: inset 0 -10px 0 color-mix(in srgb, var(--me) 50%, #000), 0 10px 22px -10px rgba(0, 0, 0, 0.6);
    display: flex; justify-content: center; overflow: hidden;
  }
  .bg-layer {
    position: absolute; inset: 0; pointer-events: none; z-index: 0;
    display: grid; place-items: center; overflow: hidden;
  }
  .bg-layer :global(svg) { width: 100%; height: auto; min-height: 100%; aspect-ratio: 1; display: block; opacity: 0.92; }
  .stage3d { position: relative; z-index: 1; width: 100%; height: 100%; }
  .zoom-btn, .dice {
    position: absolute; top: 0.6rem; z-index: 2; width: 46px; height: 46px; border-radius: 15px;
    font-size: 1.45rem; background: rgba(255, 255, 255, 0.95); box-shadow: 0 4px 10px -4px rgba(0, 0, 0, 0.45);
    transition: transform 0.15s;
  }
  .zoom-btn { left: 0.6rem; }
  .dice { right: 0.6rem; width: 52px; height: 52px; font-size: 1.7rem; }
  .zoom-btn:active { transform: scale(0.88); }
  .dice:active { transform: scale(0.88) rotate(-20deg); }
  .spin-hint {
    position: absolute; left: 0.6rem; bottom: 0.45rem; z-index: 2;
    pointer-events: none; padding: 0.14rem 0.55rem; border-radius: 999px;
    font-size: 0.68rem; font-weight: 800; letter-spacing: 0.2px;
    color: rgba(255, 255, 255, 0.92); background: rgba(27, 21, 48, 0.48);
    backdrop-filter: blur(4px); white-space: nowrap;
  }

  /* 4 big group buttons, then a slim strip with that group's parts (all visible, nothing scrolls sideways) */
  .groups { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.4rem; }
  .grp {
    display: flex; align-items: center; justify-content: center; gap: 0.3rem; min-width: 0;
    padding: 0.45rem 0.2rem; border-radius: 14px;
    background: var(--surface-hi); color: var(--text, #fff); font-family: var(--font-display); font-size: 1rem; letter-spacing: 0.3px;
    box-shadow: none; transition: transform 0.12s;
  }
  .grp:active { transform: scale(0.94); }
  .grp .gi { font-size: 1.25rem; line-height: 1; }
  .grp .gl { white-space: nowrap; overflow: hidden; }
  .grp.on { background: var(--me); color: #fff; box-shadow: none; }
  .parts { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 0.2rem; background: var(--surface); border-radius: 12px; padding: 0.2rem; }
  .part {
    min-width: 0; padding: 0.3rem 0.1rem; border-radius: 9px; white-space: nowrap; overflow: hidden;
    font-weight: 900; font-size: 0.8rem; color: var(--text, #fff); opacity: 0.75; background: transparent;
  }
  .part.on { background: #fff; color: var(--paper-ink); opacity: 1; box-shadow: none; }

  .tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.45rem; }
  .tile {
    min-width: 0; overflow: hidden;
    position: relative; aspect-ratio: 1; border-radius: 16px; padding: 3px;
    background: radial-gradient(circle at 50% 35%, #fff, #e4ddf3);
    box-shadow: none; border: 3px solid transparent;
    transition: transform 0.12s;
  }
  .tiles.body .tile { aspect-ratio: 0.72; }
  .tile :global(.char) { border-radius: 11px; clip-path: inset(0 round 11px); }
  /* placed exactly in the middle (Safari doesn't size a 100%-high svg inside a button reliably) */
  .nosign { position: absolute; left: 12%; top: 12%; width: 76%; height: 76%; display: block; }
  .mycolor { width: 100%; height: 100%; border-radius: 11px; background: radial-gradient(circle at 50% 35%, #fff, color-mix(in srgb, var(--me) 45%, #fff)); }
  /* poses: just the shape of the pose */
  .sil { width: 100%; height: 100%; filter: brightness(0); opacity: 0.72; }
  .tile:active { transform: scale(0.92); }
  .tile.on { border-color: var(--me); box-shadow: 0 0 0 3px #fff, 0 6px 16px -6px color-mix(in srgb, var(--me) 80%, transparent); }
  .pn {
    position: absolute; left: 50%; bottom: 4px; transform: translateX(-50%);
    font-size: 0.62rem; font-weight: 900; color: #fff; background: rgba(43, 34, 64, 0.8); border-radius: 999px; padding: 0 0.4rem; white-space: nowrap;
  }

  .seg { display: flex; gap: 0.3rem; background: var(--surface); border-radius: 14px; padding: 0.25rem; }
  .seg button { flex: 1; padding: 0.35rem 0.3rem; border-radius: 11px; font-weight: 900; font-size: 0.88rem; color: var(--text, #fff); background: transparent; }
  .seg button.on { background: var(--me); color: #fff; box-shadow: none; }

  .adjust { display: flex; flex-direction: column; gap: 0.05rem; padding: 0 0.2rem; }
  .sl-row { display: grid; grid-template-columns: 5.6rem minmax(0, 1fr); align-items: center; gap: 0.5rem; }
  .sl-name { font-weight: 900; font-size: 0.85rem; text-align: left; }
  input[type='range'] { -webkit-appearance: none; appearance: none; width: 100%; height: 30px; background: transparent; touch-action: pan-y; }
  input[type='range']::-webkit-slider-runnable-track { height: 10px; border-radius: 999px; background: var(--surface-hi); box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.35); }
  input[type='range']::-moz-range-track { height: 10px; border-radius: 999px; background: var(--surface-hi); }
  input[type='range']::-webkit-slider-thumb {
    -webkit-appearance: none; width: 28px; height: 28px; margin-top: -9px; border-radius: 50%;
    background: var(--me); border: 3px solid #fff; box-shadow: 0 3px 8px rgba(0, 0, 0, 0.45);
  }
  input[type='range']::-moz-range-thumb { width: 24px; height: 24px; border-radius: 50%; background: var(--me); border: 3px solid #fff; }
  .adj-btns { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; margin-top: 0.1rem; }
  .adj-btns .btn { padding: 0.35rem 0.8rem; font-size: 0.85rem; }

  /* every color visible (wraps), nothing hidden off to the side */
  .swatches { display: flex; flex-wrap: wrap; gap: 0.35rem; align-items: center; justify-content: center; padding: 0.15rem 0; }
  .sl { font-weight: 900; font-size: 0.78rem; opacity: 0.8; width: 100%; text-align: left; }
  .sw { flex: none; width: 28px; height: 28px; border-radius: 50%; background: var(--sw); box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.2), 0 3px 8px -3px rgba(0, 0, 0, 0.5); border: 3px solid transparent; }
  .sw.on { border-color: #fff; transform: scale(1.15); }
</style>
