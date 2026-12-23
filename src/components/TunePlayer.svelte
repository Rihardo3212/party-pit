<script>
  // Plays Hum Hunt's tune on the big screen, whichever stage (2D or 3D) shows the game. No picture of its own.
  import { onDestroy } from 'svelte';
  import { T, tuneById } from '../engine/hum.js';
  import { playTune, tuneMs } from '../lib/tuneplayer.js';

  let { s, now } = $props();
  const r = $derived(s.hum);
  const tune = $derived(r ? tuneById(r.id) : null);
  const playing = $derived(s.phase === 'uplay' && !!r && now >= r.startAt && !s.pausedAt);

  let stop = null;
  let playingKey = null;
  const halt = () => { stop?.(); stop = null; playingKey = null; };

  // Play while the clue runs; stop when someone buzzes; play it once more, normally, on the reveal.
  $effect(() => {
    if (!r || !tune || s.pausedAt) { halt(); return; }
    const key = `${s.phase}|${r.round}|${r.wrongs.length}|${playing}`;
    if (key === playingKey) return;
    if (playing) {
      halt();
      playingKey = key;
      stop = playTune(tune, { wave: r.wave, speed: r.speed, repeat: Math.max(1, Math.ceil(T.play / (tuneMs(tune, r.speed) + 500))) });
    } else if (s.phase === 'ureveal') {
      halt();
      playingKey = key;
      stop = playTune(tune, { wave: 'triangle', speed: 1 });
    } else {
      halt();
      playingKey = key;
    }
  });
  onDestroy(halt);
</script>
