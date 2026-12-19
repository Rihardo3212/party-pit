<script>
  // Lobby in the 3D studio: top status banner, floating QR / room-code join card on the right,
  // and interactive player nameplates (with Make VIP / Kick controls) along the bottom.
  // The studio set, Lewis, game marquee and live 3D player characters are drawn in 3D behind it.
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

  <aside class="join pop-in">
    <h2>Join on your phone</h2>
    {#if qr}<div class="qrwrap"><img class="qr" src={qr} alt="QR code to join" /></div>{/if}
    <div class="bigcode">{s.code}</div>
    <p class="site">{site}</p>
    {#if isLocal}
      <p class="notice">Local test mode: open the join link in another tab.</p>
    {:else if !watching}
      <p class="site remote">Watch: {site}/#/watch/{s.code}</p>
    {/if}
  </aside>

  <div class="bottom">
    {#if many}
      <div class="teams slide-up">
        {#each TEAM_KEYS as k}
          <span class="chip" style="--c:{TEAMS[k].color}; --cd:color-mix(in srgb, {TEAMS[k].color} 55%, #000)">{TEAMS[k].emoji} {TEAMS[k].name} · {teamCount(k)}</span>
        {/each}
      </div>
    {/if}

    <div class="roster" class:many>
      {#each players as p (p.id)}
        <div class="rcard pop-in" class:dim={!here(p.id)} style="--pc:{many && p.team ? TEAMS[p.team].color : p.color}">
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
          <div class="pname">
            {#if many}
              <span class="tdot" style="--c:{p.team ? TEAMS[p.team].color : '#8a85a6'}">{p.team ? TEAMS[p.team].emoji : '?'}</span>
            {:else}
              <span class="pdot"></span>
            {/if}
            {#if s.vip === p.id}<span class="vcrown" title="VIP">👑</span>{/if}
            <span class="ptext">{p.name}</span>
          </div>
          <div class="pstate">
            {#if !p.ready}making…{:else if winsBy[p.name?.trim()]}🏆 {winsBy[p.name.trim()]}{:else}Ready!{/if}
          </div>
        </div>
      {/each}
      {#if !many}
        {#each Array(Math.max(0, MAX_SOLO - players.length)) as _}
          <div class="rcard empty-r">
            <div class="pstate">waiting…</div>
          </div>
        {/each}
      {/if}
    </div>
  </div>
</section>

<style>
  .overlay {
    flex: 1; display: flex; flex-direction: column; align-items: center;
    position: relative; pointer-events: none; z-index: 1;
    padding: 0.1rem 1.25rem 0.7rem;
  }
  .top { display: flex; justify-content: center; width: 100%; }

  /* Floating glossy Join Card on the open right side (clear of Lewis on the left and the stage center) */
  .join {
    position: absolute; top: 0.55rem; right: 1.15rem; width: 228px;
    pointer-events: auto; text-align: center;
    display: flex; flex-direction: column; align-items: center; gap: 0.45rem;
    padding: 0.9rem 0.95rem 0.8rem; border-radius: 22px;
    background: rgba(25, 13, 72, 0.84);
    border: 2px solid rgba(255, 255, 255, 0.2);
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.16);
    backdrop-filter: blur(8px);
  }
  .join h2 { margin: 0; font-size: 1.25rem; color: #fff; }
  .qrwrap { background: #fff; padding: 8px; border-radius: 16px; }
  .qr { width: 158px; height: 158px; display: block; }
  .bigcode {
    font-family: var(--font-display); font-size: 2.75rem; letter-spacing: 0.14em; line-height: 1; color: #fff;
    background: var(--red); border-radius: 16px; padding: 0.1em 0.28em 0.14em 0.42em;
    box-shadow: 0 4px 0 #a31827;
  }
  .site { margin: 0; font-size: 0.85rem; color: rgba(255, 255, 255, 0.82); overflow-wrap: anywhere; }
  .remote { font-size: 0.72rem; opacity: 0.8; }
  .notice {
    margin: 0; font-size: 0.74rem; line-height: 1.25; color: #ffe7a0;
    background: rgba(255, 210, 63, 0.14); border: 1px solid rgba(255, 210, 63, 0.35);
    border-radius: 10px; padding: 0.3rem 0.5rem;
  }

  /* Bottom interactive player nameplates sitting over the dark audience strip */
  .bottom {
    margin-top: auto; width: 100%; max-width: 760px;
    display: flex; flex-direction: column; align-items: center; gap: 0.45rem;
    pointer-events: none;
  }
  .teams { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.45rem; }
  .roster {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.6rem;
    width: 100%; pointer-events: auto;
  }
  .roster.many { grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); gap: 0.4rem; }
  .rcard {
    position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 0.05rem; text-align: center; min-width: 0;
    padding: 0.4rem 0.5rem; border-radius: 14px;
    background: rgba(25, 13, 72, 0.88);
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-top: 4px solid var(--pc, var(--surface-hi));
    box-shadow: 0 8px 18px rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(6px);
  }
  .rcard.dim { opacity: 0.5; filter: grayscale(0.75); }
  .rcard.empty-r {
    border: 2px dashed rgba(255, 255, 255, 0.28);
    background: rgba(20, 10, 58, 0.72);
    box-shadow: none;
  }
  .rcard:hover .pctrl, .rcard:focus-within .pctrl { opacity: 1; }
  .pctrl { position: absolute; top: -10px; right: -4px; display: flex; gap: 0.25rem; opacity: 0; transition: opacity 0.15s; z-index: 3; }
  .pact {
    width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center;
    background: var(--surface-hi); color: #fff; font-size: 0.8rem; font-weight: 900;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.45);
  }
  .pact.kick { background: rgba(255, 59, 79, 0.92); color: #fff; }
  .pname { font-family: var(--font-display); font-size: 1.2rem; color: #fff; display: flex; align-items: center; justify-content: center; gap: 0.28rem; max-width: 100%; }
  .many .pname { font-size: 0.98rem; }
  .pdot { flex: none; width: 11px; height: 11px; border-radius: 50%; background: var(--pc); box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.4); }
  .vcrown { font-size: 0.92em; line-height: 1; }
  .ptext { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
  .pstate { color: rgba(226, 220, 255, 0.82); font-size: 0.86rem; font-weight: 800; }
  .tdot { flex: none; width: 22px; height: 22px; border-radius: 50%; display: inline-grid; place-items: center; font-size: 0.75rem; background: var(--c); }
</style>
