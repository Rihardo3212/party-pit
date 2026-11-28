<script>
  // One option in the character maker: just that part (the hair, the hat...), zoomed to fit the tile.
  import { partSvg } from '../lib/character.js';

  // min = smallest area to show (SVG units), so tiny parts like a mole don't get blown up.
  let { c, k, min = 0 } = $props();
  const pid = $props.id();
  const uid = 'pt' + pid.replace(/[^a-z0-9]/gi, '');
  const svg = $derived(partSvg(c, k, uid));
  let box = $state(null);

  $effect(() => {
    svg;
    const el = box?.querySelector('svg');
    const p = el?.querySelector('.part');
    if (!p) return;
    const b = p.getBBox();
    if (!b.width && !b.height) return;
    const ar = box.clientWidth / Math.max(1, box.clientHeight) || 1;
    // fit the part with a little room around it, in the tile's own shape
    let w = Math.max(b.width, min) * 1.25 + 4;
    let h = Math.max(b.height, min) * 1.25 + 4;
    if (w / h > ar) h = w / ar; else w = h * ar;
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    el.setAttribute('viewBox', `${cx - w / 2} ${cy - h / 2} ${w} ${h}`);
  });
</script>

<div class="pt" bind:this={box}>{@html svg}</div>

<style>
  .pt { width: 100%; height: 100%; overflow: hidden; border-radius: 11px; clip-path: inset(0 round 11px); }
  .pt :global(svg) { width: 100%; height: 100%; display: block; }
</style>
