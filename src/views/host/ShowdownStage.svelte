<script>
  import Avatar from '../../components/Avatar.svelte';
  import Marquee from '../../components/Marquee.svelte';
  import Timer from '../../components/Timer.svelte';
  import Wheel from '../../components/Wheel.svelte';
  import { T, BETS, POINTS, WHEEL, catById } from '../../engine/showdown.js';

  let { s, avatars, now } = $props();

  const sd = $derived(s.sd);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const U = (id) => (id && s.units[id] ? { id, ...s.units[id] } : null);
  const units = $derived(s.unitOrder.map(U));
  const players = $derived(s.order.filter((pid) => s.players[pid]?.unit).map((pid) => ({ id: pid, ...s.players[pid] })));
  const colorOf = (p) => (s.teamMode ? s.units[p.unit]?.color : p.color) || p.color;
  const cat = $derived(sd?.cat ? catById(sd.cat) : null);
  const f = $derived(sd?.final);
  const fin = $derived(f ? [U(f.a), U(f.b)] : []);
  const inFinal = $derived(['sdback', 'sdfq', 'sdfreveal', 'sdfwin'].includes(s.phase));
  const asking = $derived(s.phase === 'sdq' || s.phase === 'sdfq');
  const revealQ = $derived(s.phase === 'sdreveal' || s.phase === 'sdfreveal');
  const answerers = $derived(s.phase === 'sdfq' || s.phase === 'sdfreveal' ? players.filter((p) => p.unit === f?.a || p.unit === f?.b) : players);
  const pickersOf = (i) => answerers.filter((p) => sd.answers[p.id] === i);
  const stars = (uid) => f?.stars?.[uid] || 0;
  const backersOf = (uid) => players.filter((p) => f?.backs?.[p.id] === uid);
  const crowdBackersOf = (uid) => Object.values(f?.crowdBacks || {}).filter((x) => x === uid).length;
  const crowdPicksOf = (i) => Object.values(f?.crowdPicks || {}).filter((x) => x === i).length;
</script>

{#if sd}
  <section class="main">
    <div class="qhead">
      {#if inFinal}<span class="chip sun">🏆 The Final{f?.round ? ` · question ${f.round}` : ''}</span>
      {:else}<span class="chip sun">Question {sd.round} of {sd.rounds}</span>{/if}
      {#if cat && !['sdspin', 'sdchoose', 'sdbet'].includes(s.phase)}<span class="chip" style="--c:{cat.color}; --cd:color-mix(in srgb, {cat.color} 55%, #000)">{cat.icon} {cat.name}</span>{/if}
    </div>

    {#if s.phase === 'sdspin' && sd.spin}
      {#key sd.round}<Wheel items={WHEEL} target={sd.spin.to} turns={sd.spin.turns} duration={T.spin - 400} size={420} hub="⚔️" />{/key}
      {#if now >= sd.until - 450 && cat}<div class="landed pop-in" style="--c:{cat.color}">{cat.icon} {cat.name}!</div>
      {:else}<div class="landed dim">Spinning…</div>{/if}

    {:else if s.phase === 'sdchoose'}
      {@const ch = U(sd.chooser)}
      <div class="who pop-in">
        <Avatar src={avatars[ch.id]} color={ch.color} name={ch.name} size={84} />
        <div><div class="sticker big tilt-r">🫵 Last place picks!</div><p class="note"><b style="color:{ch.color}">{ch.name}</b> chooses the category…</p></div>
      </div>
      <div class="cats">
        {#each sd.options as c, i (c)}
          {@const k = catById(c)}
          <div class="catc flip-in" style="--mc:{k.color}; animation-delay:{i * 120}ms"><span class="ci">{k.icon}</span>{k.name}</div>
        {/each}
      </div>
      <div class="tw"><Timer until={sd.until} total={T.choose} {now} /><span class="secs-big">{secs(sd.until)}</span></div>

    {:else if s.phase === 'sdbet' && cat}
      <div class="landed big pop-in" style="--c:{cat.color}">{cat.icon} {cat.name}</div>
      <div class="sticker big tilt-r">🎲 Place your bets on your phone!</div>
      <div class="bets">
        {#each Object.entries(BETS) as [k, b]}
          <div class="bet"><span class="bi">{b.icon}</span><b>{b.label} ×{k}</b><small>{b.lose ? `wrong = −${b.lose}` : 'no risk'}</small></div>
        {/each}
      </div>
      <div class="locks">
        {#each units as u (u.id)}
          <div class="lock" class:on={!!sd.bets[u.id]}><Avatar src={avatars[u.id]} color={u.color} name={u.name} size={50} /><span>{sd.bets[u.id] ? '🔒' : '🤔'}</span></div>
        {/each}
      </div>
      <div class="tw"><Timer until={sd.until} total={T.bet} {now} /><span class="secs-big">{secs(sd.until)}</span></div>

    {:else if (asking || revealQ) && sd.question}
      {#if inFinal}
        <div class="duel">
          {#each fin as u, i (u.id)}
            <div class="duelist" class:got={s.phase === 'sdfreveal' && f.point === u.id} style="--c:{u.color}">
              <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={56} />
              <span class="dn">{u.name}</span>
              <span class="stars">{#each Array(POINTS.stars) as _, k}<span class:lit={k < stars(u.id)}>★</span>{/each}</span>
            </div>
            {#if i === 0}<span class="vsx">VS</span>{/if}
          {/each}
        </div>
      {/if}
      <div class="qwrap pop-in">
        <Marquee color={inFinal ? '#ffc400' : cat?.color || '#e11d48'} lit={asking}><h1 class="qtext">{sd.question.q}</h1></Marquee>
      </div>
      {#key sd.question.q}<div class="options">
        {#each sd.question.options as o, i}
          <div class="opt big flip-in" style="animation-delay:{120 + i * 80}ms" class:correct={revealQ && i === sd.answer} class:faded={revealQ && i !== sd.answer}>
            <span class="coin l{i}">{'ABCD'[i]}</span> {o}
            {#if revealQ}
              <span class="pickers">
                {#each pickersOf(i) as p (p.id)}<Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={30} />{/each}
                {#if s.phase === 'sdfreveal' && crowdPicksOf(i)}<span class="crowd-tag">👀 {crowdPicksOf(i)}</span>{/if}
              </span>
            {/if}
          </div>
        {/each}
      </div>{/key}
      {#if asking}
        <div class="status">
          <div class="locks">
            {#each answerers as p (p.id)}
              <div class="lock" class:on={sd.answers[p.id] !== undefined}><Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={40} /></div>
            {/each}
          </div>
          <Timer until={sd.until} total={s.phase === 'sdfq' ? T.fq : T.q} {now} /><span class="secs-big">{secs(sd.until)}</span>
        </div>
      {:else if s.phase === 'sdreveal'}
        <div class="results">
          {#each units as u, i (u.id)}
            {@const r = sd.results[u.id]}
            {#if r}
              <div class="res slide-up" class:ok={r.right} class:bad={!r.right && r.pts < 0} style="animation-delay:{300 + i * 140}ms">
                <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={40} />
                <span class="rn">{u.name}</span>
                <span class="pill">{BETS[r.bet].icon} ×{r.bet}</span>
                <span class="rp">{r.pts > 0 ? `+${r.pts}` : r.pts < 0 ? `−${-r.pts}` : r.answered ? '0' : '—'}</span>
                {#if r.bonus}<span class="pill fire">🔥 +{r.bonus}</span>{/if}
              </div>
            {/if}
          {/each}
        </div>
      {:else}
        <div class="sticker big tilt-r pop-in">{f.point ? `⭐ Star for ${U(f.point)?.name}!` : '😬 No star this time'}</div>
      {/if}

    {:else if s.phase === 'sdback' && f}
      <h1 class="title pop-in">⚔️ The Final Showdown ⚔️</h1>
      <p class="note">First to {POINTS.stars} stars wins the game. Fastest right answer gets the star!</p>
      <div class="duel big">
        {#each fin as u, i (u.id)}
          <div class="duelist" style="--c:{u.color}">
            <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={110} full={!s.teamMode} />
            <span class="dn">{u.name}</span>
            <span class="fans">{#each backersOf(u.id) as p (p.id)}<Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={32} />{/each}</span>
            {#if crowdBackersOf(u.id)}<span class="crowd-tag">👀 {crowdBackersOf(u.id)} crowd</span>{/if}
          </div>
          {#if i === 0}<span class="vsx">VS</span>{/if}
        {/each}
      </div>
      {#if players.some((p) => p.unit !== f.a && p.unit !== f.b)}
        <div class="sticker tilt-r">📣 Everyone else: back a finalist on your phone! Right = +{POINTS.back}</div>
      {/if}
      <div class="tw"><Timer until={sd.until} total={T.back} {now} /><span class="secs-big">{secs(sd.until)}</span></div>

    {:else if s.phase === 'sdfwin' && f?.winner}
      {@const w = U(f.winner)}
      <div class="winner pop-in" style="--c:{w.color}">
        <span class="trophy">🏆</span>
        <Avatar src={avatars[w.id]} color={w.color} name={w.name} size={150} full={!s.teamMode} pose="own" />
        <h1>{w.name} {s.teamMode ? 'win' : 'wins'} the Showdown!</h1>
        <span class="pill ok">+{POINTS.win}</span>
        {#if crowdBackersOf(w.id)}<span class="crowd-tag">👀 {crowdBackersOf(w.id)} in the crowd called it!</span>{/if}
      </div>
      {#if Object.keys(f.paid).length}
        <div class="paid">
          {#each Object.keys(f.paid) as pid (pid)}
            {@const p = players.find((x) => x.id === pid)}
            {#if p}<span class="res slim"><Avatar src={avatars[p.id]} color={colorOf(p)} name={p.name} size={30} /> {p.name} +{POINTS.back}</span>{/if}
          {/each}
        </div>
      {/if}
    {/if}
  </section>
{/if}

<style>
  .main {
    flex: 1; display: flex; flex-direction: column; gap: 0.9rem; align-items: center; justify-content: center;
    padding: 0.3rem 2.2rem 0.8rem; max-width: 1400px; width: 100%; margin: 0 auto; position: relative; z-index: 1;
  }
  .qhead { display: flex; gap: 0.7rem; align-items: center; font-size: 1.4rem; }
  .crowd-tag { background: #ff4fa3; color: #fff; border-radius: 999px; padding: 0.1rem 0.6rem; font-weight: 900; font-size: 0.9rem; display: inline-flex; align-items: center; }
  .landed {
    font-family: var(--font-display); font-size: 2.6rem; color: #fff; background: var(--c); border-radius: 999px; padding: 0.1em 0.9em 0.18em;
    box-shadow: none; text-shadow: 0 3px 0 rgba(0, 0, 0, 0.25);
  }
  .landed.big { font-size: 3.4rem; }
  .landed.dim { background: none; box-shadow: none; opacity: 0.85; }
  .sticker.big { font-size: 1.6rem; }
  .note { margin: 0; font-size: 1.25rem; }
  .who { display: flex; align-items: center; gap: 1rem; }
  .cats { display: flex; gap: 1rem; }
  .catc {
    display: flex; flex-direction: column; align-items: center; gap: 0.2rem; min-width: 220px; padding: 1rem; border-radius: 24px;
    background: var(--mc); color: #fff; font-family: var(--font-display); font-size: 1.6rem; box-shadow: none;
  }
  .ci { font-size: 3rem; }
  .bets { display: flex; gap: 1rem; }
  .bet { display: flex; flex-direction: column; align-items: center; background: var(--surface); border-radius: 20px; padding: 0.6rem 1.2rem; font-size: 1.2rem; }
  .bi { font-size: 2.2rem; }
  .bet small { opacity: 0.75; font-weight: 800; }
  .locks { display: flex; gap: 0.8rem; flex-wrap: wrap; justify-content: center; }
  .lock { display: flex; flex-direction: column; align-items: center; opacity: 0.45; transition: all 0.2s; }
  .lock.on { opacity: 1; transform: translateY(-4px); }
  .tw { width: 100%; max-width: 640px; display: flex; align-items: center; gap: 1rem; }
  .secs-big { font-family: var(--font-display); font-size: 1.7rem; min-width: 2.5rem; }
  .qwrap { width: 100%; max-width: 1260px; }
  .qtext { font-size: clamp(1.8rem, min(calc(3.3 * var(--vw)), calc(5 * var(--vh))), 3.4rem); line-height: 1.15; padding: clamp(0.9rem, calc(2.2 * var(--vh)), 1.7rem) 2rem; text-align: center; margin: 0; }
  .options { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; width: 100%; max-width: 1260px; }
  .opt.big { font-size: clamp(1.4rem, calc(2.9 * var(--vh)), 2rem); }
  .pickers { margin-left: auto; display: flex; gap: 0.2rem; }
  .status { display: flex; align-items: center; gap: 1rem; width: 100%; max-width: 1000px; }
  .status :global(.timer) { flex: 1; }
  .results { display: flex; gap: 0.6rem; flex-wrap: wrap; justify-content: center; }
  .res { display: flex; align-items: center; gap: 0.5rem; background: var(--surface); border-radius: 16px; padding: 4px 0.9rem 4px 4px; font-size: 1.15rem; }
  .res.ok { box-shadow: 0 0 0 3px var(--green); }
  .res.bad { box-shadow: 0 0 0 3px var(--red); }
  .res.slim { padding: 3px 0.8rem 3px 3px; font-weight: 800; }
  .rn { font-weight: 900; }
  .rp { font-family: var(--font-display); font-size: 1.4rem; }
  .pill.fire { background: #f97316; color: #fff; }
  .pill.ok { background: var(--green); color: #fff; font-size: 1.6rem; }
  .duel { display: flex; align-items: center; gap: 1.4rem; }
  .duelist {
    display: flex; align-items: center; gap: 0.6rem; background: var(--surface); border-radius: 22px; padding: 0.4rem 1rem 0.4rem 0.4rem;
    box-shadow: 0 0 0 3px var(--c); transition: transform 0.3s;
  }
  .duelist.got { transform: scale(1.08); box-shadow: 0 0 0 4px #ffc400, 0 0 30px #ffc400; }
  .duel.big .duelist { flex-direction: column; padding: 1rem 1.6rem; gap: 0.4rem; }
  .dn { font-family: var(--font-display); font-size: 1.5rem; }
  .duel.big .dn { font-size: 2rem; }
  .stars { font-size: 1.6rem; letter-spacing: 0.1em; color: rgba(255, 255, 255, 0.25); }
  .stars .lit { color: #ffc400; text-shadow: 0 0 12px #ffc400; }
  .fans { display: flex; gap: 0.2rem; flex-wrap: wrap; justify-content: center; min-height: 32px; }
  .vsx { font-family: var(--font-display); font-size: 2.6rem; color: var(--sun); text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3); }
  .title { margin: 0; font-size: clamp(2.4rem, calc(4 * var(--vw)), 3.8rem); color: var(--sun); text-shadow: 0 5px 0 rgba(0, 0, 0, 0.3); }
  .winner { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; text-align: center; }
  .winner h1 { margin: 0; font-size: clamp(2.2rem, calc(3.8 * var(--vw)), 3.6rem); color: var(--c); text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3); }
  .trophy { font-size: 4.5rem; animation: bob 1.4s ease-in-out infinite alternate; }
  @keyframes bob { to { transform: translateY(-8px) rotate(6deg); } }
  .paid { display: flex; gap: 0.5rem; flex-wrap: wrap; justify-content: center; }
  @media (prefers-reduced-motion: reduce) { .trophy { animation: none; } }
</style>
