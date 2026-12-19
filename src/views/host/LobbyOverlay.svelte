<script>
  // Lobby in the 3D studio: TV game-show broadcast overlay — top status banner,
  // gold-trimmed "JOIN LIVE" broadcast graphic on the right (matching StudioBanner),
  // and a slim lower-third cast strip along the bottom for host VIP / Kick controls.
  // The studio set, Lewis, stage-mounted marquee, and 3D risers with nameplates are in 3D.
  import StudioBanner from '../../components/StudioBanner.svelte';
  import { MAX_SOLO, TEAMS, TEAM_KEYS } from '../../lib/room.js';
  import { MODES } from '../../lib/modes.js';
  import { isLocal } from '../../lib/db.js';
  import { getWins } from '../../lib/wins.js';

  let { s, qr, url, wins, here, watching = false, onKick = null, onPassVip = null } = $props();

  const players = $derived(s.order.map((id) => ({ id, ...s.players[id] })));
  const mode = $derived(MODES[s.settings.game] || MODES.board);
  const ctrlName = $derived(s.players[s.vip]?.name);
  const teamCount = (k) => players.filter((p) => p.team === k).length;
  const many = $derived(players.length > MAX_SOLO);
  const winsBy = $derived((wins, getWins()));
  const site = $derived(url.split('#')[0].replace(/^https?:\/\//, '').replace(/\/$/, ''));
</script>

<section class="overlay">
  <div class="top">
    {#if players.length === 0}
      <StudioBanner tone="go" pop={false}>📱 Join on your phone! First to join is <b>VIP 👑</b></StudioBanner>
    {:else if players.length < mode.min}
      <StudioBanner tone="drum" pop={false}>⚠️ <b>{mode.name}</b> needs at least <b>{mode.min}</b> players</StudioBanner>
    {:else if many}
      <StudioBanner pop={false}>🎽 Team mode! Pick a team · 👑 <b>{ctrlName}</b> starts the game</StudioBanner>
    {:else}
      <StudioBanner pop={false}>👑 <b class="who" style="--u:{s.players[s.vip]?.color}">{ctrlName}</b> picks the game and starts it!</StudioBanner>
    {/if}
  </div>

  <!-- Game-show broadcast "JOIN LIVE" graphic on the right, balancing Lewis's desk on the left -->
  <aside class="join pop-in">
    <div class="join-head"><span>📱 JOIN LIVE</span></div>
    <div class="join-body">
      {#if qr}<div class="qrwrap"><img class="qr" src={qr} alt="QR code to join" /></div>{/if}
      <div class="bigcode">{s.code}</div>
      <p class="site">{site}</p>
      {#if isLocal}
        <p class="notice">Local mode: join in another tab</p>
      {:else if !watching}
        <p class="site remote">Watch: {site}/#/watch/{s.code}</p>
      {/if}
    </div>
  </aside>

  <!-- Slim lower-third broadcast cast strip (shows team totals + hover Make VIP / Kick controls) -->
  {#if players.length || many}
    <div class="bottom">
      {#if many}
        <div class="teams slide-up">
          {#each TEAM_KEYS as k}
            <span class="chip" style="--c:{TEAMS[k].color}; --cd:color-mix(in srgb, {TEAMS[k].color} 55%, #000)">{TEAMS[k].emoji} {TEAMS[k].name} · {teamCount(k)}</span>
          {/each}
        </div>
      {/if}

      <div class="cast" class:many>
        {#each players as p (p.id)}
          <div class="pill-card pop-in" class:dim={!here(p.id)} style="--pc:{many && p.team ? TEAMS[p.team].color : p.color}">
            {#if many}
              <span class="tdot" style="--c:{p.team ? TEAMS[p.team].color : '#8a85a6'}">{p.team ? TEAMS[p.team].emoji : '?'}</span>
            {:else}
              <span class="pdot"></span>
            {/if}
            {#if s.vip === p.id}<span class="vcrown" title="VIP">👑</span>{/if}
            <span class="ptext">{p.name}</span>
            <span class="pbadge" class:ready={p.ready}>
              {#if !p.ready}making…{:else if winsBy[p.name?.trim()]}🏆 {winsBy[p.name.trim()]}{:else}✓{/if}
            </span>
            {#if !watching && (onKick || onPassVip)}
              <div class="pctrl">
                {#if s.vip !== p.id && onPassVip}
                  <button class="pact" title="Make VIP" aria-label="Make {p.name} VIP" onclick={() => onPassVip(p.id)}>👑</button>
                {/if}
                {#if onKick}
                  <button class="pact kick" title="Kick {p.name}" aria-label="Kick {p.name}" onclick={() => onKick(p.id)}>✕</button>
                {/if}
              </div>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  {/if}
</section>

<style>
  .overlay {
    flex: 1; display: flex; flex-direction: column; align-items: center;
    position: relative; pointer-events: none; z-index: 1;
    padding: 0.1rem 1.25rem 0.5rem;
  }
  .top { display: flex; justify-content: center; width: 100%; }

  /* TV game-show broadcast "JOIN LIVE" graphic matching StudioBanner's gold-trimmed sheen */
  .join {
    position: absolute; top: 3.1rem; right: 1.1rem; width: 212px;
    pointer-events: auto; text-align: center; overflow: hidden;
    border-radius: 18px;
    border: 3px solid var(--sun);
    background: linear-gradient(180deg, rgba(36, 18, 98, 0.94), rgba(18, 8, 52, 0.94));
    box-shadow: 0 7px 0 #4a1aa8, 0 18px 34px rgba(0, 0, 0, 0.55);
  }
  .join-head {
    background: linear-gradient(90deg, #ff3b4f, #c04cfd 62%, #6d5dfc);
    padding: 0.34rem 0.6rem 0.38rem;
    border-bottom: 2px solid var(--sun);
    font-family: var(--font-display); font-size: 1.18rem; letter-spacing: 0.05em; color: #fff;
    text-shadow: 0 2px 0 rgba(40, 10, 90, 0.55);
    position: relative;
  }
  .join-head::after {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.25), rgba(255, 255, 255, 0) 60%);
  }
  .join-body {
    display: flex; flex-direction: column; align-items: center; gap: 0.42rem;
    padding: 0.65rem 0.75rem 0.7rem;
  }
  .qrwrap { background: #fff; padding: 7px; border-radius: 14px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35); }
  .qr { width: 150px; height: 150px; display: block; }
  .bigcode {
    font-family: var(--font-display); font-size: 2.55rem; letter-spacing: 0.14em; line-height: 1; color: #fff;
    background: linear-gradient(180deg, #ff4757, #e0213a);
    border: 2px solid rgba(255, 210, 63, 0.7);
    border-radius: 13px; padding: 0.1em 0.26em 0.13em 0.4em;
    box-shadow: 0 4px 0 #8c1222;
  }
  .site { margin: 0; font-size: 0.82rem; font-weight: 800; color: rgba(255, 255, 255, 0.88); overflow-wrap: anywhere; }
  .remote { font-size: 0.7rem; opacity: 0.8; }
  .notice {
    margin: 0; font-size: 0.72rem; font-weight: 800; color: #ffe7a0;
    background: rgba(255, 210, 63, 0.14); border: 1px solid rgba(255, 210, 63, 0.35);
    border-radius: 99px; padding: 0.18rem 0.55rem;
  }

  /* Slim lower-third broadcast cast strip */
  .bottom {
    margin-top: auto; width: 100%; max-width: 820px;
    display: flex; flex-direction: column; align-items: center; gap: 0.35rem;
    pointer-events: none;
  }
  .teams { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4rem; }
  .cast {
    display: flex; flex-wrap: wrap; justify-content: center; gap: 0.45rem;
    pointer-events: auto;
  }
  .pill-card {
    position: relative; display: flex; align-items: center; gap: 0.35rem;
    padding: 0.28rem 0.7rem; border-radius: 999px;
    background: rgba(20, 10, 58, 0.9);
    border: 2px solid var(--pc, var(--sun));
    box-shadow: 0 6px 14px rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(6px);
  }
  .pill-card.dim { opacity: 0.5; filter: grayscale(0.75); }
  .pill-card:hover .pctrl, .pill-card:focus-within .pctrl { opacity: 1; }
  .pctrl { position: absolute; top: -14px; right: -4px; display: flex; gap: 0.2rem; opacity: 0; transition: opacity 0.15s; z-index: 3; }
  .pact {
    width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center;
    background: var(--surface-hi); color: #fff; font-size: 0.75rem; font-weight: 900;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.45);
  }
  .pact.kick { background: rgba(255, 59, 79, 0.92); color: #fff; }
  .pdot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--pc); box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.45); }
  .vcrown { font-size: 0.9rem; line-height: 1; }
  .ptext { font-family: var(--font-display); font-size: 1.08rem; color: #fff; max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pbadge { font-size: 0.78rem; font-weight: 900; color: rgba(226, 220, 255, 0.8); }
  .pbadge.ready { color: #5ef08f; }
  .tdot { flex: none; width: 20px; height: 20px; border-radius: 50%; display: inline-grid; place-items: center; font-size: 0.72rem; background: var(--c); }
</style>
