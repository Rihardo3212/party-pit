<script>
  // Big screen: a player tapped an emote, so their own character acts it out. On the 3D stage it
  // happens in their booth. Anywhere else (the 2D games, the audience) their character springs up
  // from behind their score card or from the bottom edge. Without 3D the emoji floats up instead.
  import { onMount } from 'svelte';
  import { fx, onFx } from '../lib/fx.js';
  import { sfx } from '../lib/sound.js';
  import { studio3d } from '../lib/studio3d.svelte.js';
  import { canWebGL } from '../lib/mii3d.js';

  let { s, avatars } = $props();

  let pops = null;      // the small 3D layer, loaded at the first emote
  let loading = null;
  let off = false;      // no WebGL here, or far too slow

  function load() {
    loading ||= (async () => {
      try {
        if (!canWebGL()) throw new Error('no WebGL');
        const [{ EmotePops }, { fontsReady }] = await Promise.all([import('../lib/studio3d/emotepops.js'), import('../lib/studio3d/kit.js')]);
        await fontsReady();
        pops = new EmotePops({ onStart: (e) => sfx.emote(e), onSlow: () => { off = true; pops?.dispose(); pops = null; } });
      } catch (err) { console.warn('3D emotes unavailable', err); off = true; }
    })();
    return loading;
  }

  async function show({ from, e, color }) {
    if (studio3d.emote?.(from, e)) return;
    if (!off && !pops) await load();
    if (off || !pops) { fx.float(e, color); sfx.react(); return; }
    const p = s?.players?.[from], fan = s?.audience?.[from];
    const card = p?.unit && document.querySelector(`[data-unit="${CSS.escape(p.unit)}"]`);
    // Teams share a card: spread its members along it
    const mates = (p?.unit && s.units[p.unit]?.members) || [from], i = Math.max(0, mates.indexOf(from));
    const all = s?.order || [], n = all.indexOf(from);
    const box = card?.getBoundingClientRect();
    pops.play(e, {
      id: from, char: $state.snapshot(avatars[from]), color: (s?.teamMode && s.units[p?.unit]?.color) || color,
      name: box ? '' : p?.name || fan?.name || '',
      x: box ? box.left + box.width * (i + 1) / (mates.length + 1) : null,
      y: box ? box.top + 6 : innerHeight,
      spot: n >= 0 && !studio3d.emote ? (n + 1) / (all.length + 1) : null,
      zones: studio3d.emote ? [[0.26, 0.38], [0.62, 0.74]] : [[0.1, 0.9]] // on the stage: either side of Lewis
    });
  }

  onMount(() => {
    const stop = onFx((ev) => { if (ev.type === 'react') show(ev.r); });
    return () => { stop(); off = true; pops?.dispose(); };
  });
</script>
