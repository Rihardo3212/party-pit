<script>
  // The results in the 3D studio: it's all in the picture. On top there is only the button to save
  // the drawings of a drawing game, once the awards are up.
  import StudioLine from '../../components/StudioLine.svelte';
  import { AWARDS_AT } from '../../lib/awards.js';
  import { canSaveKeepsake, downloadKeepsake } from '../../lib/keepsake.js';

  let { s, now, since = null, db = null } = $props();

  let saving = $state(false);
  const up = $derived(!!db && canSaveKeepsake(s) && (since === null || (!!now && performance.now() - since >= AWARDS_AT(s))));
  async function save() {
    if (saving) return;
    saving = true;
    try { await downloadKeepsake(s, db); } finally { saving = false; }
  }
</script>

<section class="overlay">
  <StudioLine game="end" {s} {now} {since} />
  {#if up}<button class="save pop-in" disabled={saving} onclick={save}>{saving ? 'Saving…' : '🖼️ Save highlight strip'}</button>{/if}
</section>

<style>
  .overlay { flex: 1; position: relative; z-index: 2; pointer-events: none; }
  .save {
    position: absolute; left: 1.1rem; bottom: 0.7rem; pointer-events: auto; font-family: var(--font-display); font-size: 1rem;
    color: #fff; background: #4529b8; border-radius: 99px; padding: 0.3rem 1rem 0.36rem;
  }
</style>
