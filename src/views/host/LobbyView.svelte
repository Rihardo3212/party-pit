<script>
  // TV lobby. Kept clean on purpose (user asked): the join card on the left, then the chosen game,
  // the players and one status line. No how-to steps here: the intro shows them before every game.
  import Avatar from '../../components/Avatar.svelte';
  import MiiPlaza3D from '../../components/MiiPlaza3D.svelte';
  import { MAX_SOLO, TEAMS, TEAM_KEYS } from '../../lib/room.js';
  import { MODES, GROUPS, MIX_GROUP_IDS, lengthOf } from '../../lib/modes.js';
  import { isLocal } from '../../lib/db.js';
  import { getWins } from '../../lib/wins.js';

  let { s, avatars, qr, url, wins, here, watching = false, onKick = null, onPassVip = null } = $props();
  let plazaFallback = $state(false);

  const players = $derived(s.order.map((id) => ({ id, ...s.players[id] })));
  const mode = $derived(MODES[s.settings.game]);
  const len = $derived(lengthOf(s.settings));
  const ctrlName = $derived(s.players[s.vip]?.name);
  const teamCount = (k) => players.filter((p) => p.team === k).length;
  const many = $derived(players.length > MAX_SOLO);
  // Wins per name, shown under each player (wins = Host's list, here only to refresh after a game).
  const winsBy = $derived((wins, getWins()));
  // The address people type, without http(s):// so it reads short on the TV.
  const site = $derived(url.split('#')[0].replace(/^https?:\/\//, '').replace(/\/$/, ''));
  const packN = $derived(Object.keys(s.pack || {}).length);
  const mixGroups = $derived(
    s.settings.game === 'mix' && (s.settings.mixGroups?.length || 0) < MIX_GROUP_IDS.length
      ? GROUPS.filter((g) => (s.settings.mixGroups || []).includes(g.id))
      : []
  );
</script>

<section class="lobby">
  <div class="join card pop-in">
    <h2>Join on your phone</h2>
    {#if qr}<div class="qrwrap"><img class="qr" src={qr} alt="QR code to join" /></div>{/if}
    <div class="bigcode">{s.code}</div>
    <p class="site">{site}</p>
    {#if isLocal}
      <p class="notice">Local test mode: open the join link in another tab of this browser.</p>
    {:else if !watching}
      <p class="site remote">Far away? Watch at {site}/#/watch/{s.code}</p>
    {/if}
  </div>

  <div class="side">
    {#key s.settings.game}
      <div class="mode pop-in" style="--mc:{mode.color}">
        <span class="icon-tile" style="--sz:96px">{mode.icon}</span>
        <div class="mtxt">
          <h1>{mode.name} <span class="lenchip">{len.label}</span></h1>
          <p class="tag">{mode.tagline}</p>
        </div>
      </div>
    {/key}
    {#if mixGroups.length}
      <div class="mixchips pop-in">
        {#each mixGroups as g (g.id)}<span class="pill">{g.icon} {g.label}</span>{/each}
      </div>
    {/if}
    {#if mode.needsPack}
      {#key packN}<p class="packn pop-in">✍️ <b>{packN}</b> secret questions written</p>{/key}
    {/if}

    {#if !plazaFallback}
      <div class="plaza-wrap">
        <MiiPlaza3D {players} {avatars} vip={s.vip} {here} {many} onFallback={() => (plazaFallback = true)} />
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
    {:else}
      <div class="slots" class:many>
        {#each players as p (p.id)}
          <div class="slot pop-in">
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
            {#key p.ready ? JSON.stringify(avatars[p.id]) : ''}<span class="rv" class:on={p.ready}><span class="bob" style="animation-delay:-{(p.name?.length || 1) * 0.31}s"><Avatar src={p.ready ? avatars[p.id] : null} mystery={!p.ready} color={p.color} name={p.name} size={many ? 84 : 132} crown={s.vip === p.id} dim={!here(p.id)} /></span></span>{/key}
            <div class="pname">
              {#if many}<span class="tdot" style="--c:{p.team ? TEAMS[p.team].color : '#8a85a6'}">{p.team ? TEAMS[p.team].emoji : '?'}</span>{/if}
              {p.name}
            </div>
            <div class="pstate">
              {#if !p.ready}making…{:else if winsBy[p.name?.trim()]}🏆 {winsBy[p.name.trim()]}{:else}Ready!{/if}
            </div>
          </div>
        {/each}
        {#each Array(Math.max(0, MAX_SOLO - players.length)) as _}
          <div class="slot">
            <div class="empty" class:small={many}>?</div>
            <div class="pstate">waiting</div>
          </div>
        {/each}
      </div>
    {/if}

    {#if many}
      <div class="teams slide-up">
        {#each TEAM_KEYS as k}
          <span class="chip" style="--c:{TEAMS[k].color}; --cd:color-mix(in srgb, {TEAMS[k].color} 55%, #000)">{TEAMS[k].emoji} {TEAMS[k].name} · {teamCount(k)}</span>
        {/each}
      </div>
    {/if}

    <p class="status">
      {#if players.length === 0}
        The first to join is the VIP 👑 and picks the game.
      {:else if players.length < mode.min}
        <span class="warn">{mode.name} needs at least {mode.min} players.</span>
      {:else if many}
        Team mode! Pick a team on your phone. 👑 <b>{ctrlName}</b> starts the game.
      {:else}
        👑 <b>{ctrlName}</b> picks the game and starts it.
      {/if}
    </p>
  </div>
</section>

<style>
  /* a character pops in when its player presses "That's me!" */
  .rv { display: inline-block; }
  .rv.on { animation: rv 0.75s cubic-bezier(0.2, 1.7, 0.4, 1) both; }
  @keyframes rv { from { transform: scale(0.3) rotate(-16deg); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .rv.on { animation: none; } }

  .lobby {
    flex: 1; display: grid; grid-template-columns: 340px 1fr; gap: 3rem;
    padding: 0.5rem 3rem 1rem; align-items: center; max-width: 1280px; margin: 0 auto; width: 100%;
  }
  .join { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.7rem; padding: 1.4rem 1.4rem 1.2rem; }
  .join h2 { font-size: 1.6rem; }
  .qrwrap { background: #fff; padding: 12px; border-radius: 22px; box-shadow: none; }
  .qr { width: 100%; max-width: 220px; display: block; }
  .bigcode {
    font-family: var(--font-display); font-size: 4.2rem; letter-spacing: 0.14em; line-height: 1; color: #fff;
    background: var(--red); border-radius: 22px; padding: 0.08em 0.3em 0.14em 0.44em;
    box-shadow: none;
  }
  .site { margin: 0; font-size: 1rem; color: var(--muted); overflow-wrap: anywhere; }
  .remote { font-size: 0.8rem; opacity: 0.8; }

  .side { display: flex; flex-direction: column; gap: 1.45rem; min-width: 0; }
  .mode { display: flex; align-items: center; gap: 1.2rem; }
  .mtxt { min-width: 0; }
  .mode h1 { font-size: 3.4rem; line-height: 1; color: var(--mc); }
  .tag { margin: 0.35rem 0 0; color: var(--muted); font-size: 1.35rem; }
  .lenchip {
    display: inline-block; vertical-align: middle; margin-left: 0.4rem; color: #fff; font-family: var(--font-display); font-size: 1.1rem;
    padding: 0.25em 0.9em 0.3em; border-radius: 999px; background: var(--surface-hi); box-shadow: none;
  }
  .mixchips { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: -0.7rem 0 0; }
  .packn { margin: -0.5rem 0 0; font-size: 1.3rem; font-weight: 800; }

  .plaza-wrap { display: flex; flex-direction: column; gap: 0.65rem; min-width: 0; }
  .roster { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.65rem; }
  .roster.many { grid-template-columns: repeat(auto-fill, minmax(124px, 1fr)); gap: 0.45rem; }
  .rcard {
    position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 0.1rem; text-align: center; min-width: 0;
    padding: 0.5rem 0.55rem; border-radius: 16px;
    background: var(--surface); border-top: 4px solid var(--pc, var(--surface-hi));
    box-shadow: 0 6px 14px -8px rgba(0, 0, 0, 0.5);
  }
  .rcard.dim { opacity: 0.45; filter: grayscale(0.75); }
  .rcard.empty-r { border-top-color: transparent; border: 2px dashed color-mix(in srgb, var(--muted) 32%, transparent); background: transparent; box-shadow: none; }
  .rcard:hover .pctrl, .rcard:focus-within .pctrl { opacity: 1; }
  .pdot { flex: none; width: 12px; height: 12px; border-radius: 50%; background: var(--pc); box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.35); }
  .vcrown { font-size: 0.95em; line-height: 1; }
  .ptext { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }

  .slots { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; }
  .slots.many { grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 0.8rem 0.6rem; }
  .slot { position: relative; display: flex; flex-direction: column; align-items: center; gap: 0.3rem; text-align: center; }
  .pctrl { position: absolute; top: -8px; right: -4px; display: flex; gap: 0.25rem; opacity: 0; transition: opacity 0.15s; z-index: 3; }
  .slot:hover .pctrl, .slot:focus-within .pctrl { opacity: 1; }
  .pact {
    width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center;
    background: var(--surface-hi); color: #fff; font-size: 0.85rem; font-weight: 900;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35);
  }
  .pact.kick { background: rgba(255, 59, 79, 0.9); color: #fff; }
  .empty {
    width: 132px; height: 132px; border-radius: 30%; display: grid; place-items: center;
    font-family: var(--font-display); font-size: 2.6rem; color: color-mix(in srgb, var(--muted) 60%, transparent);
    border: 4px dashed color-mix(in srgb, var(--muted) 35%, transparent);
  }
  .empty.small { width: 84px; height: 84px; font-size: 1.8rem; }
  .pname { font-family: var(--font-display); font-size: 1.35rem; display: flex; align-items: center; justify-content: center; gap: 0.3rem; max-width: 100%; }
  .many .pname { font-size: 1.05rem; }
  .pstate { color: var(--muted); font-size: 0.95rem; font-weight: 800; }
  .tdot { flex: none; width: 24px; height: 24px; border-radius: 50%; display: inline-grid; place-items: center; font-size: 0.8rem; background: var(--c); }

  .teams { display: flex; flex-wrap: wrap; gap: 0.6rem; }
  .status { margin: 0; font-size: 1.35rem; color: var(--muted); }
  .status b { color: #fff; }
  .warn { color: var(--sun); font-weight: 900; }
</style>
