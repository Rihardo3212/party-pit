<script>
  // A player (or team) in a chunky plastic frame. src is a character (lib/character.js),
  // a team group shot ({ group: [characters] }), or an old picture URL.
  // full = the whole body without a frame (podium); mystery = still being made (silhouette).
  import Character from './Character.svelte';
  import { isChar } from '../lib/character.js';

  let { src = null, color = '#888', name = '', size = 72, crown = false, dim = false, mystery = false, full = false, pose = null, mood = null } = $props();
  const one = $derived(isChar(src));
  const group = $derived(src && typeof src === 'object' && Array.isArray(src.group) ? src.group.filter(isChar) : null);
  const m = $derived(mood || src?.mood || 'idle');
  // Group shots: a pose per member, so a team looks lively without everyone being a copy.
  const poseOf = (c, i) => pose === 'own' ? ['wave', 'flex', 'cheer', 'dab', 'jump', 'peace'][c.ps] : pose;
</script>

{#if full && (one || group?.length)}
  <div class="fullbody" class:dim style="--sz:{size}px; --n:{group ? group.length : 1}">
    {#if one}
      <div class="fig"><Character c={src} mood={m} pose={poseOf(src, 0)} full /></div>
    {:else}
      {#each group as c, i}
        <div class="fig" style="z-index:{group.length - Math.abs(i - (group.length - 1) / 2) * 2}"><Character c={c} mood={m} pose={poseOf(c, i)} full /></div>
      {/each}
    {/if}
    {#if crown}<span class="crown" title="VIP">👑</span>{/if}
  </div>
{:else}
  <div class="avatar" class:dim style="--c:{color}; --sz:{size}px">
    <div class="face" class:toy={one || group}>
      {#if one}
        <Character c={src} mood={m} />
      {:else if group?.length}
        <div class="group" style="--n:{group.length}">
          {#each group as c, i}
            <div class="gm" style="z-index:{10 - Math.abs(i - (group.length - 1) / 2) * 2}"><Character c={c} mood={m} nobg /></div>
          {/each}
        </div>
      {:else if group}
        <span class="initial">{src.emoji || (name || '?').slice(0, 1).toUpperCase()}</span>
      {:else if mystery}
        <svg class="mystery" viewBox="6 8 188 188" aria-hidden="true">
          <circle cx="100" cy="98" r="64" /><path d="M56 200C56 176 76 168 100 168C124 168 144 176 144 200Z" />
          <text x="100" y="122" text-anchor="middle">?</text>
        </svg>
      {:else if src}
        <img {src} alt={name} />
      {:else}
        <span class="initial">{(name || '?').slice(0, 1).toUpperCase()}</span>
      {/if}
    </div>
    {#if crown}<span class="crown" title="VIP">👑</span>{/if}
  </div>
{/if}

<style>
  /* a chunky plastic frame in the player's color */
  .avatar {
    position: relative;
    width: var(--sz);
    height: var(--sz);
    border-radius: 30%;
    padding: calc(var(--sz) * 0.075);
    background: var(--c);
    box-shadow:
      0 calc(var(--sz) * 0.05) 0 color-mix(in srgb, var(--c) 55%, #000),
      0 calc(var(--sz) * 0.09) calc(var(--sz) * 0.14) rgba(0, 0, 0, 0.3);
    flex-shrink: 0;
  }
  .face {
    width: 100%; height: 100%;
    border-radius: 24%;
    background: #fff;
    overflow: hidden;
    /* Safari does not clip animated children with overflow + border-radius alone: clip the backdrop too */
    clip-path: inset(0 round 24%);
    isolation: isolate;
    display: grid; place-items: center;
    box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.25);
  }
  /* characters stand on a soft tint of the player's color */
  .face.toy { background: radial-gradient(circle at 50% 35%, #fff, color-mix(in srgb, var(--c) 30%, #fff)); }
  .dim { opacity: 0.4; filter: grayscale(1); }
  img { width: 100%; height: 100%; object-fit: contain; }
  .initial { font-family: var(--font-display); font-size: calc(var(--sz) * 0.45); color: var(--c); }
  .mystery { width: 100%; height: 100%; }
  .mystery circle, .mystery path { fill: color-mix(in srgb, var(--c) 35%, var(--paper-ink)); }
  .mystery text { font-family: var(--font-display); font-size: 70px; fill: #fff; opacity: 0.85; }

  /* team group shot inside the frame: busts side by side, overlapping */
  .group { position: relative; width: 100%; height: 100%; display: flex; align-items: flex-end; justify-content: center; }
  .gm { position: relative; flex: none; width: calc(100% / (var(--n) * 0.62 + 0.38)); height: calc(100% / (var(--n) * 0.62 + 0.38)); margin-inline: calc(100% / (var(--n) * 0.62 + 0.38) * -0.19); }
  .group[style*='--n:1'] .gm { width: 100%; height: 100%; margin: 0; }

  .fullbody { position: relative; display: flex; justify-content: center; align-items: flex-end; flex-shrink: 0; height: calc(var(--sz) * 1.5); }
  .fig {
    --fh: calc(var(--sz) * 1.5 / (1 + (var(--n) - 1) * 0.22));
    position: relative; flex: none; height: var(--fh); aspect-ratio: 224 / 362;
    margin-inline: calc(var(--fh) * -0.07);
  }

  .crown {
    position: absolute;
    top: calc(var(--sz) * -0.34);
    right: calc(var(--sz) * -0.2);
    font-size: calc(var(--sz) * 0.4);
    transform: rotate(18deg);
    filter: drop-shadow(0 3px 0 rgba(0, 0, 0, 0.3));
  }
</style>
