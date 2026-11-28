<script>
  // Team time: every team as a group shot of its members' characters.
  import Avatar from '../../components/Avatar.svelte';
  import Timer from '../../components/Timer.svelte';
  import { TEAM_DRAW_TIME } from '../../engine/core.js';

  let { s, avatars, now } = $props();
  const units = $derived(s.unitOrder.map((id) => ({ id, ...s.units[id] })));
</script>

<section class="main">
  <h1 class="title bounce">Meet the teams!</h1>
  <div class="tw"><Timer until={s.drawUntil} total={TEAM_DRAW_TIME} {now} /></div>
  <div class="grid" style="--n:{units.length}">
    {#each units as u, i (u.id)}
      <div class="panel card pop-in" style="--c:{u.color}; animation-delay:{i * 150}ms">
        <h2 style="color:{u.color}">{u.emoji} {u.name} {#if s.teamReady[u.id]}<span class="done">✓</span>{/if}</h2>
        <div class="shot">
          <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={units.length > 2 ? 170 : 220} full pose="own" />
        </div>
        <div class="names">{u.members.map((m) => s.players[m]?.name).join(' · ')}</div>
      </div>
    {/each}
  </div>
</section>

<style>
  .main { flex: 1; display: flex; flex-direction: column; gap: 1rem; align-items: center; padding: 0.3rem 2.5rem 1.5rem; width: 100%; max-width: 1500px; margin: 0 auto; }
  .title { font-size: 3.2rem; color: var(--sun); text-shadow: 0 8px 20px -6px color-mix(in srgb, var(--sun) 70%, transparent), 0 8px 14px rgba(0, 0, 0, 0.3); }
  .tw { width: 100%; max-width: 700px; }
  .grid { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 1.2rem; width: 100%; }
  .panel { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; }
  .panel h2 { font-size: 1.5rem; text-align: center; text-shadow: 0 2px 0 rgba(0, 0, 0, 0.2); }
  .shot {
    width: 100%; display: flex; justify-content: center; padding-top: 1.2rem; border-radius: 22px;
    background: radial-gradient(ellipse at 50% 90%, color-mix(in srgb, var(--c) 55%, transparent), transparent 70%);
  }
  .done { color: var(--green); }
  .names { font-weight: 800; text-align: center; opacity: 0.85; }
</style>
