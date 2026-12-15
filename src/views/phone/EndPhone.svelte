<script>
  import ReactBar from '../../components/ReactBar.svelte';
  import { awardInfo, revealAt } from '../../lib/awards.js';
  import { canSaveKeepsake, downloadKeepsake } from '../../lib/keepsake.js';
  let { s, myId, myUnit, unit, send, isVip, react, db = null } = $props();
  let saving = $state(false);
  const canSave = $derived(!!db && canSaveKeepsake(s));
  async function saveStrip() {
    if (saving || !canSave) return;
    saving = true;
    try { await downloadKeepsake(s, db); } finally { saving = false; }
  }
  const place = $derived(s.results.places?.[myUnit] || s.results.ranked.indexOf(myUnit) + 1);
  // Don't spoil it: the phone waits until the big screen shows the winner.
  let hide = $state(true);
  $effect(() => { const t = setTimeout(() => (hide = false), revealAt(s)); return () => clearTimeout(t); });
  const won = $derived(s.results.winners.includes(myUnit));
  // Awards for me, or for my team when the mode only counted the team.
  const mine = $derived((s.results.awards || []).filter((a) => a.who === myId || a.who === myUnit).map((a) => awardInfo(a.key)).filter(Boolean));
</script>

{#if hide}
<div class="stack center pop-in">
  <div class="bigemoji bounce">🥁</div>
  <h2>Eyes on the screen!</h2>
  <p class="muted">The results are coming in…</p>
</div>
{:else}
<div class="stack center pop-in">
  <div class="bigemoji bounce">{won ? '🏆' : place === 2 ? '🥈' : place === 3 ? '🥉' : '🙃'}</div>
  <h2>{won ? (s.teamMode ? 'Your team wins!' : 'You win!') : `#${place}`}</h2>
  <p class="muted">{unit?.score ?? 0} points</p>
  {#if s.night?.games >= 2}<p class="tonight">🏆 {s.night.wins?.[myId] || 0} of {s.night.games} won tonight</p>{/if}
  {#each mine as a (a.key)}
    <div class="badge card" style="--mc:{a.color}"><span class="icon-tile" style="--sz:36px">{a.icon}</span> {a.name}</div>
  {/each}
  {#if canSave}
    <button class="btn ghost block" disabled={saving} onclick={saveStrip}>{saving ? 'Saving…' : '🖼️ Save highlight strip'}</button>
  {/if}
  {#if isVip}
    <div class="again">
      <button class="btn green big block" onclick={() => send('rematch')}>🔁 Rematch</button>
      <button class="btn ghost block" onclick={() => send('again')}>Pick another game</button>
    </div>
  {:else}
    <p class="muted">Waiting for {s.players[s.vip]?.name}…</p>
  {/if}
  <ReactBar onReact={react} />
</div>
{/if}

<style>
  .tonight { margin: 0; font-weight: 900; color: var(--sun); }
  .again { display: flex; flex-direction: column; gap: 0.6rem; width: 100%; max-width: 320px; }
  .badge { display: inline-flex; align-items: center; gap: 0.6rem; padding: 0.45rem 1rem 0.45rem 0.55rem; font-family: var(--font-display); font-size: 1.2rem; color: var(--mc); }
</style>
