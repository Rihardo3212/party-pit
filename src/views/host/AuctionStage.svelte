<script>
  import Avatar from '../../components/Avatar.svelte';
  import Marquee from '../../components/Marquee.svelte';
  import Timer from '../../components/Timer.svelte';
  import { T, POINTS } from '../../engine/auction.js';

  let { s, avatars, now } = $props();

  const a = $derived(s.auc);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const U = (id) => (id && s.units[id] ? { id, ...s.units[id] } : null);
  const units = $derived(s.unitOrder.map(U));
  const bidder = $derived(U(a?.bidder));
  const gavel = $derived.by(() => {
    if (!a || s.phase !== 'aubid' || !a.bidder) return 'Who starts the bidding?';
    const left = secs(a.until);
    if (left <= 2) return '🔨 Going twice… SOLD soon!';
    if (left <= 4) return '🔨 Going once…';
    return '🔨 Highest bid!';
  });
</script>

{#if a}
  <section class="main">
    <div class="qhead">
      <span class="chip sun">Auction {a.round} of {a.rounds}</span>
      {#if a.bid > 0}<span class="chip">🎯 Target: {a.bid}</span>{/if}
    </div>

    <div class="qwrap pop-in">
      <Marquee color="#f59e0b" lit={s.phase !== 'aureveal'}>
        <h1 class="qtext">{a.icon} Name… {a.title}</h1>
      </Marquee>
    </div>

    {#if s.phase === 'aubid'}
      <div class="bidbox pop-in">
        {#if bidder}
          <Avatar src={avatars[bidder.id]} color={bidder.color} name={bidder.name} size={96} />
          <div class="bidinfo">
            <div class="bidnum">{a.bid}</div>
            <div class="bidwho" style="color:{bidder.color}">{bidder.name}</div>
            <div class="sticker tilt-r">{gavel}</div>
          </div>
        {:else}
          <div class="bidinfo center">
            <div class="sticker big tilt-r">🔨 Bid how many you can name!</div>
            <p class="muted">Minimum bid: {a.minBid} · Reward: +{POINTS.baseWin} + {POINTS.perItem} per item</p>
          </div>
        {/if}
      </div>
      <div class="units">
        {#each units as u (u.id)}
          <div class="uchip" class:lead={a.bidder === u.id} class:pass={!!a.passed[u.id]} style="--c:{u.color}">
            <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={36} />
            <span>{u.name}</span>
            <small>{a.bidder === u.id ? `🔨 ${a.bid}` : a.passed[u.id] ? 'Passed' : 'In'}</small>
          </div>
        {/each}
      </div>
      <div class="tw"><Timer until={a.until} total={a.bidder ? T.hammer : T.bid} {now} /><span class="secs-big">{secs(a.until)}</span></div>

    {:else if s.phase === 'auplay'}
      <div class="playhead">
        {#if bidder}
          <Avatar src={avatars[bidder.id]} color={bidder.color} name={bidder.name} size={64} />
          <span class="pname" style="color:{bidder.color}">{bidder.name}</span>
        {/if}
        <span class="prog">{a.found.length} / {a.bid}</span>
      </div>

      <div class="found card">
        {#if !a.found.length}
          <p class="muted">Type answers on your phone as fast as you can!</p>
        {/if}
        {#each a.found as item, i (item.text)}
          <span class="fitem pop-in">✅ {i + 1}. {item.text}</span>
        {/each}
      </div>

      {#if a.lastMiss}
        {#key a.lastMiss.id}
          <div class="miss shake">{a.lastMiss.kind === 'dup' ? `🔁 Already named "${a.lastMiss.text}"!` : `❌ "${a.lastMiss.text}" wasn't on the list`}</div>
        {/key}
      {/if}

      <div class="tw"><Timer until={a.until} total={a.startAt ? Math.max(1, a.until - a.startAt) : T.play} {now} /><span class="secs-big">{secs(a.until)}</span></div>

    {:else if s.phase === 'aureveal'}
      <div class="rescard pop-in" class:won={a.won} class:lost={!a.won}>
        <div class="stamp">{a.won ? `🏆 DELIVERED ${a.found.length}/${a.bid}!` : `💥 SHORT AT ${a.found.length}/${a.bid}!`}</div>
        {#if bidder}
          <div class="reswho">
            <Avatar src={avatars[bidder.id]} color={bidder.color} name={bidder.name} size={56} />
            <b>{bidder.name}</b>
            <span class="delta" class:good={a.delta > 0} class:bad={a.delta < 0}>
              {a.delta > 0 ? `+${a.delta}` : a.delta < 0 ? `−${-a.delta}` : '0'}
            </span>
          </div>
          {#if !a.won && units.length > 1}
            <p class="bluff">Everyone else gets +{POINTS.bluffBonus} for calling the bluff!</p>
          {/if}
        {/if}
      </div>

      {#if a.missed.length}
        <div class="missed">
          <span class="mlab">Also accepted:</span>
          {#each a.missed as m (m)}<span class="pill">{m}</span>{/each}
        </div>
      {/if}
    {/if}
  </section>
{/if}

<style>
  .main {
    flex: 1; display: flex; flex-direction: column; gap: 1rem; align-items: center; justify-content: center;
    padding: 0.3rem 2.2rem 0.9rem; max-width: 1400px; width: 100%; margin: 0 auto; position: relative; z-index: 1;
  }
  .qhead { display: flex; gap: 0.7rem; font-size: 1.4rem; }
  .qwrap { width: 100%; max-width: 1200px; }
  .qtext { font-size: clamp(1.9rem, calc(3.6 * var(--vw)), 3.4rem); line-height: 1.15; padding: 1rem 2rem; text-align: center; margin: 0; }
  .bidbox { display: flex; align-items: center; gap: 1.4rem; background: var(--surface); border-radius: 30px; padding: 1.1rem 2rem; }
  .bidinfo { display: flex; flex-direction: column; align-items: flex-start; gap: 0.25rem; }
  .bidinfo.center { align-items: center; text-align: center; }
  .bidnum { font-family: var(--font-display); font-size: 4.2rem; line-height: 1; color: var(--sun); text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3); }
  .bidwho { font-family: var(--font-display); font-size: 2rem; }
  .sticker.big { font-size: 1.65rem; }
  .units { display: flex; gap: 0.7rem; flex-wrap: wrap; justify-content: center; }
  .uchip {
    display: flex; align-items: center; gap: 0.45rem; background: var(--surface); border-radius: 999px;
    padding: 0.3rem 0.9rem 0.3rem 0.35rem; font-weight: 900; border: 3px solid transparent; transition: all 0.2s;
  }
  .uchip.lead { border-color: var(--sun); transform: scale(1.06); }
  .uchip.pass { opacity: 0.45; }
  .uchip small { color: var(--muted); font-size: 0.85rem; }
  .playhead { display: flex; align-items: center; gap: 0.9rem; }
  .pname { font-family: var(--font-display); font-size: 2.2rem; }
  .prog { font-family: var(--font-display); font-size: 2.8rem; background: var(--sun); color: #3a2400; border-radius: 20px; padding: 0.1rem 1rem; }
  .found {
    display: flex; flex-wrap: wrap; gap: 0.6rem; justify-content: center; align-items: center;
    min-height: 7rem; width: 100%; max-width: 1100px; padding: 1rem 1.4rem; color: var(--ink);
  }
  .found p { margin: 0; }
  .fitem { background: var(--green); color: #fff; font-weight: 900; font-size: 1.25rem; border-radius: 999px; padding: 0.3rem 0.95rem; }
  .miss { color: var(--sun); font-weight: 900; font-size: 1.25rem; }
  .rescard {
    display: flex; flex-direction: column; align-items: center; gap: 0.6rem;
    background: #fff; color: var(--paper-ink); border-radius: 30px; padding: 1.3rem 2.4rem; box-shadow: var(--paper-lift);
  }
  .rescard.won { box-shadow: 0 0 46px rgba(34, 197, 94, 0.65); }
  .rescard.lost { box-shadow: 0 0 46px rgba(239, 68, 68, 0.55); }
  .stamp { font-family: var(--font-display); font-size: 2.4rem; }
  .reswho { display: flex; align-items: center; gap: 0.7rem; font-size: 1.6rem; }
  .delta { font-family: var(--font-display); font-size: 2rem; }
  .delta.good { color: var(--green-dark); }
  .delta.bad { color: var(--red); }
  .bluff { margin: 0; font-weight: 900; color: #4b3f72; }
  .missed { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; justify-content: center; max-width: 1100px; }
  .mlab { font-weight: 900; color: var(--muted); }
  .tw { width: 100%; max-width: 640px; display: flex; align-items: center; gap: 1rem; }
  .secs-big { font-family: var(--font-display); font-size: 1.8rem; min-width: 2.5rem; }
</style>
