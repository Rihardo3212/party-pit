<script>
  // The end screen: a toy-block podium builds up, the places pop on one by one from last place,
  // then spotlights sweep during a drum roll, the mystery box bursts and the winner springs up
  // with a falling crown, a spotlight, sun rays and confetti cannons.
  // Everything is sized from the real stage height (k = scale), so the podium fills the screen.
  import Avatar from '../../components/Avatar.svelte';
  import MiiPodium3D from '../../components/MiiPodium3D.svelte';
  import Pie from '../../components/Pie.svelte';
  import AwardCards from '../../components/AwardCards.svelte';
  import { isChar } from '../../lib/character.js';
  import { MODES } from '../../lib/modes.js';
  import { AWARDS_AT, placeGroups, placeAt, drumAt, revealAt } from '../../lib/awards.js';
  import { canSaveKeepsake, downloadKeepsake } from '../../lib/keepsake.js';

  let { s, avatars, db = null } = $props();
  let podiumFallback = $state(false);
  let saving = $state(false);
  const canSave = $derived(!!db && canSaveKeepsake(s));
  async function saveStrip() {
    if (saving || !canSave) return;
    saving = true;
    try { await downloadKeepsake(s, db); } finally { saving = false; }
  }
  const U = (id) => (id && s.units[id] ? { id, ...s.units[id] } : null);
  const ctrlName = $derived(s.players[s.vip]?.name);
  // Tonight's wins (from the 2nd game on), most first; players still in the room only.
  const night = $derived(s.night?.games >= 2
    ? s.order.map((id) => ({ id, name: s.players[id]?.name, n: s.night.wins?.[id] || 0 })).sort((a, b) => b.n - a.n)
    : []);
  const hasAwards = $derived((s.results.awards || []).length > 0);

  const groups = $derived(placeGroups(s));
  // Podium: 2nd left, 1st in the middle, 3rd right. Everyone below 3rd gets a chip under the podium.
  const podium = $derived([groups[1], groups[0], groups[2]].filter(Boolean));
  const runners = $derived(groups.slice(3));
  const tierOf = (g) => groups.indexOf(g) + 1; // 1 = middle (tallest) block
  // When each group shows: the winners at revealAt, the others from the bottom up.
  const showAt = (g) => {
    const i = groups.indexOf(g);
    return i === 0 ? revealAt(s) : placeAt(groups.length - 1 - i);
  };

  // Sizes at scale 1: figure size, block height, column width, place number size.
  const TIER = { 1: { fig: 158, block: 196, col: 252, num: 84 }, 2: { fig: 122, block: 152, col: 216, num: 62 }, 3: { fig: 122, block: 124, col: 216, num: 46 } };
  // Toy-block colors per place: front, lid (top face), bottom lip, embossed number.
  const BLOCK = {
    1: ['#ffc400', '#ffe066', '#c98a00', '#b07800'],
    2: ['#cfd8ea', '#eef2fa', '#8e9bb8', '#8592b0'],
    3: ['#f08a4b', '#ffb07c', '#b4552a', '#b5592c']
  };
  const OTHER = ['#6d5dfc', '#988cff', '#4537b8', '#4a3cc4'];
  const SUFFIX = { 1: 'st', 2: 'nd', 3: 'rd' };
  const suffix = (n) => (n % 100 >= 11 && n % 100 <= 13 ? 'th' : SUFFIX[n % 10] || 'th');
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');
  const membersOf = (id) => s.units[id]?.members?.length || 1;
  // Rough width of a standing figure (team group shots are wider).
  const figW = (size, n) => size * (0.95 + (n - 1) * 0.42);
  const colWidth = (g, k) => {
    const t = TIER[tierOf(g)];
    const people = g.ids.reduce((a, id) => a + figW(t.fig * k, membersOf(id)), 0) + (g.ids.length - 1) * 14 * k + 36 * k;
    return Math.max(t.col * k, people);
  };

  // The stage box (Host's .fit-box) decides the scale.
  let box = $state({ w: 1280, h: 620 });
  function measure(node) {
    const fb = node.closest('.fit-box') || node.parentElement;
    const read = () => { if (fb.clientHeight) box = { w: fb.clientWidth, h: fb.clientHeight }; };
    const ro = new ResizeObserver(read);
    ro.observe(fb);
    read();
    return { destroy: () => ro.disconnect() };
  }
  const side = $derived(hasAwards && box.w >= 1000); // awards beside the podium, or under it
  const k = $derived.by(() => {
    // Fixed parts (mode sticker, title, hint, chips, awards below) + the winner's column at scale 1.
    const extraH = (runners.length ? 70 : 0) + (hasAwards && !side ? 130 : 0) + (night.length ? 36 : 0);
    const kH = (box.h - 165 - extraH) / (494 + (s.teamMode ? 18 : 0));
    const at1 = podium.reduce((a, g) => a + colWidth(g, 1), 0);
    const kW = (box.w - (side ? 350 : 0) - 70) / at1;
    return Math.max(0.5, Math.min(1.45, kH, kW));
  });

  // A clock from the moment the end screen shows; it drives the step-by-step reveal.
  let t = $state(0);
  $effect(() => {
    const start = performance.now();
    const until = AWARDS_AT(s) + 500;
    const id = setInterval(() => {
      t = performance.now() - start;
      if (t > until) clearInterval(id);
    }, 60);
    return () => clearInterval(id);
  });
  const drumming = $derived(t >= drumAt(s) && t < revealAt(s));
  const won = $derived(t >= revealAt(s));
  const tie = $derived(s.results.winners.length > 1);
  const winColor = $derived(U(s.results.winners[0])?.color || '#ffc400');
  // Characters on the podium: winners do their own victory pose (once revealed),
  // the other top places clap, and last place sulks.
  const lastPlace = $derived(groups.length > 2 ? groups[groups.length - 1].place : 0);
  const podiumLook = (g, top) => {
    if (top) return won ? { pose: 'own', mood: 'cheer' } : { mood: 'idle' };
    if (g.place === lastPlace) return { pose: 'sulk', mood: 'sad' };
    return won ? { pose: 'clap', mood: 'happy' } : { mood: 'idle' };
  };
  const charsOf = (id) => {
    const a = avatars?.[id];
    if (isChar(a)) return [a];
    if (a && Array.isArray(a.group)) return a.group.filter(isChar);
    return [];
  };
  const podiumSlots = $derived(
    podium.map((g) => {
      const tier = tierOf(g);
      const top = tier === 1;
      const look = podiumLook(g, top);
      return {
        place: g.place,
        tier,
        top,
        shown: t >= showAt(g),
        pose: look.pose || 'idle',
        mood: look.mood || 'idle',
        chars: g.ids.flatMap(charsOf)
      };
    })
  );
  const use3dPodium = $derived(!podiumFallback && podiumSlots.some((sl) => sl.chars.length > 0));
</script>

<section class="main" use:measure style="--k:{k}; --win:{winColor}">
  <div class="sticker modename">{MODES[s.settings.game].icon} {MODES[s.settings.game].name}</div>

  <div class="head">
    {#if won}
      <h1 class="win-title slam">
        {#if tie}It's a tie!{:else}{U(s.results.winners[0])?.name} {s.teamMode ? 'win' : 'wins'}!{/if}
      </h1>
    {:else if drumming}
      <h2 class="drum-line"><span class="drum">🥁</span> And the winner is…</h2>
    {:else}
      <h2 class="soon">The results are in…</h2>
    {/if}
  </div>

  <div class="stage" class:side>
    <div class="arena" class:arena3d={use3dPodium} class:drumming class:won>
      {#if use3dPodium}
        {#if won}<div class="flash" aria-hidden="true"></div>{/if}
        <MiiPodium3D slots={podiumSlots} {drumming} {won} {winColor} onFallback={() => (podiumFallback = true)} />
        <div class="plates3d" style="--cols:{podium.length}">
          {#each podium as g (g.place)}
            {@const tier = tierOf(g)}
            {@const top = tier === 1}
            {@const shown = t >= showAt(g)}
            {@const bc = BLOCK[g.place] || OTHER}
            {@const lead = U(g.ids[0])}
            <div class="p3-card" class:top class:shown style="--bc:{bc[0]}; --bd:{bc[2]}">
              <span class="p3-badge">{g.place}<small>{suffix(g.place)}</small></span>
              <div class="plate p3-plate" class:on={shown}>
                {#if shown}
                  <div class="pname">{g.ids.map((id) => U(id).name).join(' & ')}</div>
                  {#if s.teamMode}<div class="mem">{g.ids.flatMap((id) => U(id).members.map((m) => s.players[m]?.name)).filter(Boolean).join(', ')}</div>{/if}
                  <div class="pscore">
                    {#if s.settings.game === 'wedge'}{#each g.ids as id (id)}<Pie wedges={U(id).wedges} size={top ? 30 : 24} />{/each}{/if}
                    <span class="score">{fmt(lead.score)}</span>
                  </div>
                {:else}
                  <div class="pname q">?</div>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      {:else}
        <!-- Spotlights: they sweep during the drum roll and land on the winner. -->
        <div class="beam l" aria-hidden="true"></div>
        <div class="beam r" aria-hidden="true"></div>
        {#if won}<div class="flash" aria-hidden="true"></div>{/if}

        <div class="podium">
          {#each podium as g, gi (g.place)}
            {@const tier = tierOf(g)}
            {@const top = tier === 1}
            {@const T = TIER[tier]}
            {@const shown = t >= showAt(g)}
            {@const bc = BLOCK[g.place] || OTHER}
            {@const lead = U(g.ids[0])}
            <div
              class="col t{tier}" class:top class:shown
              style="--w:{colWidth(g, k)}px; --bh:{(T.block + (s.teamMode ? 18 : 0)) * k}px; --fig:{T.fig * k}px; --num:{T.num * k}px;
                     --bc:{bc[0]}; --bl:{bc[1]}; --bd:{bc[2]}; --bn:{bc[3]}; --rise:{[0, 520, 260, 0][tier]}ms"
            >
              <div class="people">
                {#if top && won}
                  <div class="rays" aria-hidden="true"></div>
                  <div class="burst" aria-hidden="true"></div>
                {/if}
                {#if shown}
                  {#each g.ids as id, j (id)}
                    {@const u = U(id)}
                    <div class="who" class:drop={!top} class:spring={top} style="animation-delay:{j * 120}ms">
                      {#if top}
                        <!-- group shots draw each member smaller, so the crown sits lower -->
                        {@const drop = T.fig * k * 1.5 * (1 - 1 / (1 + (membersOf(id) - 1) * 0.22))}
                        <div class="crown" style="margin-top:{drop}px; animation-delay:{550 + j * 120}ms, {1300 + j * 120}ms">👑</div>
                      {/if}
                      <Avatar src={avatars[id]} color={u.color} name={u.name} size={T.fig * k} full {...podiumLook(g, top)} />
                    </div>
                  {/each}
                {:else if top}
                  <div class="mystery" class:shake={drumming}><span>?</span></div>
                {/if}
              </div>

              <div class="block">
                <div class="lid" aria-hidden="true"></div>
                <div class="num">{g.place}<small>{suffix(g.place)}</small></div>
                <div class="plate" class:on={shown}>
                  {#if shown}
                    <div class="pname">{g.ids.map((id) => U(id).name).join(' & ')}</div>
                    {#if s.teamMode}<div class="mem">{g.ids.flatMap((id) => U(id).members.map((m) => s.players[m]?.name)).filter(Boolean).join(', ')}</div>{/if}
                    <div class="pscore">
                      {#if s.settings.game === 'wedge'}{#each g.ids as id (id)}<Pie wedges={U(id).wedges} size={(top ? 34 : 28) * k} />{/each}{/if}
                      <span class="score">{fmt(lead.score)}</span>
                    </div>
                  {:else}
                    <div class="pname q">?</div>
                  {/if}
                </div>
              </div>
            </div>
          {/each}
        </div>
        <div class="floor" aria-hidden="true"></div>
      {/if}

      {#if runners.length}
        <div class="runners">
          {#each runners as g (g.place)}
            {#if t >= showAt(g)}
              {#each g.ids as id (id)}
                {@const u = U(id)}
                <div class="runner pop-in">
                  <span class="rplace">{g.place}<small>{suffix(g.place)}</small></span>
                  <Avatar src={avatars[id]} color={u.color} name={u.name} size={44} mood={g.place === lastPlace ? 'sad' : null} />
                  <b>{u.name}</b>
                  <span class="rscore">{fmt(u.score)}</span>
                </div>
              {/each}
            {/if}
          {/each}
        </div>
      {/if}
    </div>

    {#if hasAwards}
      <!-- Awards beside the podium (space kept from the start, so the podium never jumps). -->
      <div class="awards-side">
        {#if won}<AwardCards {s} {avatars} column={side} delay={AWARDS_AT(s) - revealAt(s)} />{/if}
      </div>
    {/if}
  </div>
  {#if night.length}
    <p class="tonight hint" class:on={t >= AWARDS_AT(s)}>
      <b>Tonight</b> <span class="muted">({s.night.games} games)</span>
      {#each night as p, i (p.id)}<span class="nw" class:lead={i === 0 && p.n > 0}>{i === 0 && p.n > 0 ? '👑 ' : ''}{p.name} <b>×{p.n}</b></span>{/each}
    </p>
  {/if}
  <div class="end-foot hint" class:on={t >= AWARDS_AT(s)}>
    {#if canSave}
      <button class="btn ghost small" disabled={saving} onclick={saveStrip}>{saving ? 'Saving…' : '🖼️ Save highlight strip'}</button>
    {/if}
    <p class="muted">{ctrlName} can start a new round from their phone.</p>
  </div>
</section>

<style>
  .main { flex: 1; position: relative; display: flex; flex-direction: column; gap: 0.3rem; align-items: center; justify-content: center; text-align: center; padding: 0.3rem 1.5rem; }
  .modename { font-size: 1.15rem; }
  .tonight { margin: 0; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0.35rem 0.6rem; font-size: 1.05rem; }
  .nw { background: var(--surface); border-radius: 999px; padding: 0.1rem 0.7rem; font-weight: 800; }
  .nw b { color: var(--sun); font-family: var(--font-display); font-weight: 400; }
  .nw.lead { background: var(--sun); color: #3a2400; }
  .nw.lead b { color: #3a2400; }
  .head { min-height: 4.6rem; display: grid; place-items: center; position: relative; z-index: 3; }
  .soon { font-size: clamp(1.8rem, calc(3.4 * var(--vw)), 2.8rem); color: var(--muted); margin: 0; }
  .drum-line { font-size: clamp(2.2rem, calc(4.5 * var(--vw)), 3.6rem); display: flex; align-items: center; gap: 0.6rem; margin: 0; animation: throb 0.3s ease-in-out infinite alternate; }
  .drum { display: inline-block; font-size: 1.3em; animation: hop 0.18s ease-in-out infinite alternate; }
  .win-title {
    font-size: clamp(3rem, calc(5.6 * var(--vw)), 5.4rem); color: var(--sun); margin: 0; line-height: 1.05;
    text-shadow: 0 3px 0 #ff8a00, 0 6px 0 #d96800, 0 10px 30px -8px rgba(224, 33, 58, 0.6), 0 14px 22px rgba(0, 0, 0, 0.35);
  }
  .slam { animation: slam 0.55s cubic-bezier(0.2, 1.5, 0.4, 1) both; }
  @keyframes slam { from { transform: scale(2.4) rotate(-6deg); opacity: 0; } 55% { opacity: 1; } to { transform: none; opacity: 1; } }

  .stage { display: flex; align-items: center; justify-content: center; gap: 2.2rem; width: 100%; flex-wrap: wrap; }
  .awards-side { flex: none; width: 300px; position: relative; z-index: 3; }
  .stage:not(.side) .awards-side { width: 100%; min-height: 7rem; }

  /* ---------- the podium ---------- */
  .arena { position: relative; display: flex; flex-direction: column; align-items: center; }
  .arena.arena3d { flex: 1 1 540px; width: min(860px, 100%); max-width: 860px; gap: 0.7rem; }
  .plates3d {
    width: 100%; display: grid; grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr));
    gap: 0.7rem; align-items: stretch; position: relative; z-index: 2;
  }
  .p3-card {
    position: relative; display: flex; flex-direction: column; align-items: center; gap: 0.3rem;
    padding: 0.55rem 0.65rem 0.65rem; border-radius: 18px;
    background: var(--bc); box-shadow: inset 0 -7px 0 var(--bd), 0 12px 24px -12px rgba(0, 0, 0, 0.7);
    min-width: 0;
  }
  .p3-card.top.shown {
    box-shadow: inset 0 -7px 0 var(--bd), 0 0 42px -6px color-mix(in srgb, var(--sun) 70%, transparent), 0 12px 24px -12px rgba(0, 0, 0, 0.7);
  }
  .p3-badge {
    font-family: var(--font-display); font-size: 1.45rem; line-height: 1; color: #2b1d00;
    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.45);
  }
  .p3-badge small { font-size: 0.55em; vertical-align: top; }
  .p3-plate { max-width: 100%; margin-top: 0; padding: 0.45rem 0.6rem; border-radius: 13px; }
  .p3-plate .pname { font-size: 1.35rem; }
  .p3-card.top .p3-plate .pname { font-size: 1.55rem; }
  .p3-plate .score { font-size: 1.15rem; padding: 0 0.75rem; }
  .p3-card.top .p3-plate .score { font-size: 1.3rem; }
  .podium { position: relative; z-index: 2; display: flex; align-items: flex-end; justify-content: center; }
  .col { width: var(--w); display: flex; flex-direction: column; align-items: center; }
  .col.top { z-index: 2; }

  /* Room for the characters is kept from the start, so nothing jumps when they arrive. */
  .people {
    position: relative; width: 100%; height: calc(var(--fig) * 1.5);
    display: flex; gap: calc(14px * var(--k)); justify-content: center; align-items: flex-end;
    margin-bottom: calc(-10px * var(--k)); /* feet stand on the lid */
    z-index: 2;
  }
  .top .people { height: calc(var(--fig) * 1.5 + 46px * var(--k)); }
  .who { position: relative; display: flex; flex-direction: column; align-items: center; z-index: 1; }

  /* A toy block: lid (top face, seen from a little above), flat front, darker bottom lip. */
  .block {
    position: relative; width: 100%; height: var(--bh);
    background: var(--bc); border-radius: 0 0 14px 14px;
    box-shadow: inset 0 calc(-12px * var(--k)) 0 var(--bd), 0 22px 34px -16px rgba(0, 0, 0, 0.75);
    display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
    padding: calc(14px * var(--k)) calc(12px * var(--k)) calc(20px * var(--k));
    transform-origin: 50% 100%;
    animation: build 0.7s cubic-bezier(0.25, 1.5, 0.45, 1) var(--rise) both;
  }
  .lid {
    position: absolute; left: 0; right: 0; bottom: 100%; height: calc(20px * var(--k));
    background: var(--bl); border-radius: 10px 10px 0 0;
    clip-path: polygon(5% 0, 95% 0, 100% 100%, 0 100%);
  }
  /* the middle block sits in front: hide the neighbours' inner lid corners behind it */
  .t2 .block { border-bottom-right-radius: 0; }
  .t3 .block { border-bottom-left-radius: 0; }
  @keyframes build { from { transform: scaleY(0); } to { transform: none; } }

  .num {
    font-family: var(--font-display); font-size: var(--num); line-height: 1; color: var(--bn);
    text-shadow: 0 2px 0 rgba(255, 255, 255, 0.35);
  }
  .num small { font-size: 0.42em; vertical-align: top; margin-left: 2px; }
  .plate {
    margin-top: auto; width: 100%; max-width: calc(var(--w) - 20px * var(--k));
    background: rgba(22, 14, 48, 0.88); border-radius: calc(14px * var(--k));
    padding: calc(6px * var(--k)) calc(10px * var(--k)) calc(8px * var(--k));
    display: flex; flex-direction: column; align-items: center; gap: calc(3px * var(--k));
  }
  .plate.on { animation: plate 0.5s cubic-bezier(0.2, 1.6, 0.4, 1) both; }
  @keyframes plate { from { transform: rotateX(90deg) scale(0.8); opacity: 0; } to { transform: none; opacity: 1; } }
  .pname { font-family: var(--font-display); font-size: calc(24px * var(--k)); line-height: 1.05; color: #fff; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .top .pname { font-size: calc(30px * var(--k)); }
  .pname.q { color: rgba(255, 255, 255, 0.35); }
  .mem { font-size: calc(13px * var(--k)); color: var(--muted); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pscore { display: flex; align-items: center; gap: calc(6px * var(--k)); }
  .score {
    font-family: var(--font-display); font-size: calc(21px * var(--k)); color: #3a2a00; line-height: 1.15;
    background: var(--sun); border-radius: 999px; padding: 0 calc(14px * var(--k));
  }
  .top .score { font-size: calc(26px * var(--k)); }
  .top.shown .block { box-shadow: inset 0 calc(-12px * var(--k)) 0 var(--bd), 0 0 80px -6px color-mix(in srgb, var(--sun) 70%, transparent), 0 22px 34px -16px rgba(0, 0, 0, 0.75); }

  /* the stage floor the podium stands on */
  .floor {
    position: relative; z-index: 1; width: calc(100% + 120px * var(--k)); height: calc(34px * var(--k)); margin-top: calc(-14px * var(--k));
    background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.5), transparent 70%);
  }
  .won .floor { background: radial-gradient(ellipse 30% 60% at center, color-mix(in srgb, var(--sun) 45%, transparent), transparent 80%), radial-gradient(ellipse at center, rgba(0, 0, 0, 0.5), transparent 70%); }

  /* ---------- the mystery box and the winner's entrance ---------- */
  .mystery {
    --m: calc(var(--fig) * 0.95);
    position: relative; width: var(--m); height: var(--m); border-radius: calc(var(--m) * 0.16);
    display: grid; place-items: center;
    background:
      linear-gradient(90deg, transparent 42%, #ff4fa3 42% 58%, transparent 58%),
      linear-gradient(0deg, transparent 42%, #ff4fa3 42% 58%, transparent 58%),
      #6d5dfc;
    box-shadow: inset 0 calc(var(--m) * -0.08) 0 #4537b8, 0 14px 24px -10px rgba(0, 0, 0, 0.6);
    margin-bottom: calc(10px * var(--k));
  }
  .mystery::before { content: '🎀'; position: absolute; top: calc(var(--m) * -0.32); font-size: calc(var(--m) * 0.42); }
  .mystery span {
    position: relative; font-family: var(--font-display); font-size: calc(var(--m) * 0.5); color: #fff;
    text-shadow: 0 3px 0 rgba(0, 0, 0, 0.25);
    background: #6d5dfc; border-radius: 50%; width: 1.15em; height: 1.15em; display: grid; place-items: center; line-height: 1;
  }
  .mystery.shake { animation: wobble 0.11s ease-in-out infinite alternate; }
  @keyframes wobble { from { transform: rotate(-6deg) scale(1.02); } to { transform: rotate(6deg) scale(1.08) translateY(-4px); } }

  .spring { animation: spring 0.9s cubic-bezier(0.2, 1.7, 0.4, 1) both; transform-origin: 50% 100%; }
  @keyframes spring { from { transform: translateY(40%) scale(0.3, 0.1); opacity: 0; } 30% { opacity: 1; } to { transform: none; opacity: 1; } }
  .drop { animation: drop 0.7s cubic-bezier(0.25, 1.6, 0.45, 1) both; }
  @keyframes drop { from { transform: translateY(-140px) scale(0.6); opacity: 0; } 60% { opacity: 1; } to { transform: none; opacity: 1; } }

  .crown {
    position: absolute; top: calc(-46px * var(--k)); left: 50%; margin-left: calc(-28px * var(--k));
    font-size: calc(56px * var(--k)); line-height: 1; z-index: 2;
    filter: drop-shadow(0 4px 0 rgba(0, 0, 0, 0.3));
    animation: crown-drop 0.75s cubic-bezier(0.3, 1.6, 0.5, 1) both, crown 0.9s ease-in-out infinite alternate;
  }
  @keyframes crown-drop { from { transform: translateY(-320px) rotate(-30deg); opacity: 0; } 40% { opacity: 1; } to { transform: rotate(-6deg); opacity: 1; } }
  @keyframes crown { from { transform: translateY(0) rotate(-6deg); } to { transform: translateY(-6px) rotate(6deg); } }

  /* sun rays turning slowly behind the winner */
  .rays {
    --r: calc(var(--fig) * 4.2);
    position: absolute; left: 50%; top: 52%; width: var(--r); height: var(--r); margin: calc(var(--r) / -2) 0 0 calc(var(--r) / -2);
    background: repeating-conic-gradient(from 0deg, color-mix(in srgb, var(--sun) 42%, transparent) 0 9deg, transparent 9deg 22deg);
    -webkit-mask: radial-gradient(circle, #000 15%, transparent 68%); mask: radial-gradient(circle, #000 15%, transparent 68%);
    border-radius: 50%; pointer-events: none; z-index: -1;
    animation: spin 16s linear infinite, fade-in 0.8s ease both;
  }
  @keyframes spin { to { transform: rotate(1turn); } }
  @keyframes fade-in { from { opacity: 0; } }
  /* the box bursts: a ring in the winner's color */
  .burst {
    position: absolute; left: 50%; bottom: 25%; width: calc(var(--fig) * 1.2); height: calc(var(--fig) * 1.2);
    margin-left: calc(var(--fig) * -0.6); border-radius: 50%; pointer-events: none; z-index: 3;
    border: calc(14px * var(--k)) solid var(--win);
    animation: burst 0.7s cubic-bezier(0.2, 0.8, 0.3, 1) both;
  }
  @keyframes burst { from { transform: scale(0.3); opacity: 1; } to { transform: scale(3.2); opacity: 0; border-width: 2px; } }
  .flash {
    position: absolute; inset: -40% -30%; z-index: 4; pointer-events: none;
    background: radial-gradient(circle at 50% 55%, rgba(255, 255, 255, 0.9), rgba(255, 240, 180, 0.4) 30%, transparent 60%);
    animation: flash 0.7s ease-out both;
  }
  @keyframes flash { from { opacity: 1; } to { opacity: 0; } }

  /* spotlights from above the stage */
  .beam {
    position: absolute; z-index: 1; top: calc(-150px * var(--k)); bottom: calc(20px * var(--k)); left: 50%;
    width: calc(340px * var(--k)); margin-left: calc(-170px * var(--k));
    transform-origin: 50% 0; pointer-events: none;
    clip-path: polygon(46% 0, 54% 0, 100% 100%, 0 100%);
    background: linear-gradient(to bottom, rgba(255, 246, 205, 0), rgba(255, 246, 205, 0.32) 85%, rgba(255, 246, 205, 0.12));
    opacity: 0; transition: opacity 0.4s, transform 0.5s cubic-bezier(0.2, 1.3, 0.4, 1);
  }
  .drumming .beam { opacity: 1; }
  .drumming .beam.l { animation: sweep 1.2s ease-in-out infinite alternate; }
  .drumming .beam.r { animation: sweep 1.2s ease-in-out -0.6s infinite alternate-reverse; }
  @keyframes sweep { from { transform: rotate(38deg); } to { transform: rotate(-38deg); } }
  .won .beam { opacity: 1; transform: rotate(0); animation: beam-off 1s ease 6s forwards; }
  .won .beam.r { opacity: 0; }
  @keyframes beam-off { to { opacity: 0.45; } }

  /* ---------- everyone below 3rd ---------- */
  .runners { position: relative; z-index: 2; display: flex; gap: 0.6rem; justify-content: center; flex-wrap: wrap; min-height: 62px; margin-top: 0.2rem; }
  .runner { display: flex; align-items: center; gap: 0.5rem; background: var(--surface); border-radius: 999px; padding: 6px 14px 6px 6px; box-shadow: none; }
  .rplace { font-family: var(--font-display); font-size: 1.35rem; color: var(--muted); min-width: 2.4rem; }
  .rplace small { font-size: 0.55em; vertical-align: top; }
  .runner b { font-family: var(--font-display); font-weight: normal; font-size: 1.25rem; }
  .rscore { font-family: var(--font-display); font-size: 1.05rem; color: #3a2a00; background: var(--sun); border-radius: 999px; padding: 0 0.7rem; }

  .end-foot { display: flex; align-items: center; justify-content: center; gap: 0.9rem; flex-wrap: wrap; margin: 0.2rem 0 0; }
  .end-foot p { margin: 0; }
  .hint { margin: 0.2rem 0 0; opacity: 0; transition: opacity 0.5s; }
  .hint.on { opacity: 1; }
  @keyframes hop { to { transform: translateY(-8px) rotate(8deg); } }

  @media (prefers-reduced-motion: reduce) {
    .drum-line, .drum, .crown, .rays, .mystery.shake, .drumming .beam, .burst { animation: none; }
    .burst, .flash { display: none; }
    .drop, .spring, .block, .slam, .plate.on { animation-duration: 0.01s; animation-delay: 0s; }
  }
</style>
