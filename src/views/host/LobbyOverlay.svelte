<script>
  // Lobby in the 3D studio: the code, the game and the players are all in the picture. On top
  // there is only a small button for whoever sits at this screen: make someone else VIP, or kick.
  import StudioLine from '../../components/StudioLine.svelte';
  import { MAX_SOLO, TEAMS } from '../../lib/room.js';
  import { isLocal } from '../../lib/db.js';

  let { s, url, here, watching = false, onKick = null, onPassVip = null } = $props();

  let open = $state(false);
  const players = $derived(s.order.map((id) => ({ id, ...s.players[id] })));
  const many = $derived(players.length > MAX_SOLO);
  const colorOf = (p) => (many ? TEAMS[p.team]?.color || '#8a85a6' : p.color);
  const site = $derived(url.split('#')[0].replace(/^https?:\/\//, '').replace(/\/$/, ''));
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') open = false; }} />

<section class="overlay">
  <StudioLine game="lobby" {s} />
  {#if !watching}
    <div class="manage">
      {#if open}
        <div class="panel pop-in" id="lobby-players">
          <h3>Players</h3>
          {#each players as p (p.id)}
            <div class="row" class:away={!here(p.id)}>
              <span class="dot" style:background={colorOf(p)}></span>
              <span class="name">{p.name}</span>
              {#if s.vip === p.id}<span class="vip">👑 VIP</span>
              {:else if onPassVip}<button class="act" onclick={() => onPassVip(p.id)} aria-label="Make {p.name} VIP">Make VIP</button>{/if}
              {#if onKick}<button class="act kick" onclick={() => onKick(p.id)} aria-label="Kick {p.name}">Kick</button>{/if}
            </div>
          {:else}
            <p>Nobody here yet.</p>
          {/each}
          {#if !isLocal}<p>Watch on another screen: <b>{site}/#/watch/{s.code}</b></p>{/if}
        </div>
      {/if}
      <button class="open" onclick={() => (open = !open)} aria-expanded={open} aria-controls="lobby-players">👥 Players</button>
    </div>
  {/if}
</section>

<style>
  .overlay { flex: 1; position: relative; z-index: 2; pointer-events: none; }
  .manage { position: absolute; left: 1.1rem; bottom: 0.7rem; display: flex; flex-direction: column; align-items: flex-start; gap: 0.6rem; pointer-events: auto; }
  .open {
    font-family: var(--font-display); font-size: 1rem; color: #fff; background: #4529b8;
    border-radius: 99px; padding: 0.3rem 1rem 0.36rem; opacity: 0.55; transition: opacity 0.2s;
  }
  .open:hover, .open:focus-visible, .open[aria-expanded='true'] { opacity: 1; }
  .panel {
    width: 330px; max-height: 480px; overflow-y: auto; background: #fff6e4; color: #2a176e;
    border-radius: 20px; padding: 0.8rem 1rem 0.9rem; box-shadow: 0 14px 34px rgba(10, 2, 40, 0.5);
  }
  h3 { margin: 0 0 0.4rem; font-size: 1.25rem; color: inherit; }
  .row { display: flex; align-items: center; gap: 0.5rem; padding: 0.28rem 0; }
  .row.away .name, .row.away .dot { opacity: 0.45; }
  .dot { flex: none; width: 14px; height: 14px; border-radius: 50%; }
  .name { flex: 1; min-width: 0; font-family: var(--font-display); font-size: 1.1rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vip { font-weight: 900; font-size: 0.9rem; }
  .act { font-weight: 900; font-size: 0.85rem; color: #fff; background: #4529b8; border-radius: 99px; padding: 0.25rem 0.7rem; }
  .act.kick { background: #d61f37; }
  p { margin: 0.5rem 0 0; font-size: 0.85rem; font-weight: 700; overflow-wrap: anywhere; }
</style>
