<script>
  import Avatar from '../../components/Avatar.svelte';
  import Marquee from '../../components/Marquee.svelte';
  import Timer from '../../components/Timer.svelte';
  import { T, POINTS } from '../../engine/fakeout.js';

  let { s, avatars, now } = $props();

  const f = $derived(s.fake);
  const units = $derived(s.unitOrder.map((id) => ({ id, ...s.units[id] })));
  const U = (id) => (id && s.units[id] ? { id, ...s.units[id] } : null);
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));
  const parts = $derived(f ? f.text.split('____') : ['', '']);
  const pickersOf = (id) => units.filter((u) => f.picks[u.id]?.id === id);
  const crowdFor = (id) => Object.values(f?.crowd || {}).filter((x) => x === id).length;
  const crowdTotal = $derived(Object.keys(f?.crowd || {}).length);
  const current = $derived(f && s.phase === 'freveal' && f.step >= 0 ? f.options.find((o) => o.id === f.order[f.step]) : null);
  const revealed = $derived(f && s.phase === 'freveal' ? new Set(f.order.slice(0, f.step + 1)) : new Set());
</script>

{#if f}
  <section class="main">
    <div class="qhead">
      <span class="chip sun">Fact {f.round} of {f.rounds}</span>
      {#if s.phase === 'pick' && crowdTotal}<span class="chip crowd-chip">👀 {crowdTotal} crowd</span>{/if}
    </div>

    <div class="qwrap pop-in">
      <Marquee color="#c084fc" lit={s.phase !== 'freveal'}>
        <h1 class="qtext">
          {parts[0]}<span class="blank" class:filled={s.phase === 'freveal' && current}>{s.phase === 'freveal' && current ? current.text : '_____'}</span>{parts[1]}
        </h1>
      </Marquee>
    </div>

    {#if s.phase === 'lie'}
      <div class="sticker big">✍️ Write a fake answer that sounds real!</div>
      <div class="locks">
        {#each units as u (u.id)}
          <div class="lock" class:on={!!f.lies[u.id]}>
            <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={56} />
            <span>{f.lies[u.id] ? '🔒 Lie locked' : '🤔'}</span>
          </div>
        {/each}
      </div>
      <div class="tw"><Timer until={f.until} total={T.lie + T.intro} {now} /><span class="secs-big">{secs(f.until)}</span></div>

    {:else if s.phase === 'pick'}
      <div class="sticker big tilt-r">🕵️ Which one is the TRUTH?</div>
      <div class="options" class:many={f.options.length > 4}>
        {#each f.options as o, i (o.id)}
          <div class="opt big flip-in" style="animation-delay:{i * 80}ms"><span class="coin l{i % 4}">{i + 1}</span>{o.text}</div>
        {/each}
      </div>
      <!-- Who has picked and the timer share one row, so 5+ answers still fit without shrinking. -->
      <div class="pickfoot">
        <div class="locks">
          {#each units as u (u.id)}
            <div class="lock" class:on={!!f.picks[u.id]}>
              <Avatar src={avatars[u.id]} color={u.color} name={u.name} size={44} />
              <span>{f.picks[u.id] ? '🔒' : '…'}</span>
            </div>
          {/each}
        </div>
        <div class="tw"><Timer until={f.until} total={T.pick} {now} /><span class="secs-big">{secs(f.until)}</span></div>
      </div>

    {:else if s.phase === 'freveal'}
      {#if current}
        {#key current.id}
          <div class="reveal pop-in" class:truth={current.kind === 'truth'}>
            <div class="rtext">"{current.text}"</div>
            <div class="rwho">
              {#if current.kind === 'truth'}
                <span class="stamp good">✅ THE TRUTH!</span>
              {:else if current.kind === 'house'}
                <span class="stamp bad">🏠 Our lie!</span>
              {:else}
                <span class="stamp bad">🤥 A LIE by</span>
                {#each current.authors as a}<span class="author"><Avatar src={avatars[a]} color={U(a)?.color} name={U(a)?.name} size={44} /> {U(a)?.name}</span>{/each}
              {/if}
            </div>
            <div class="rpick">
              {#if pickersOf(current.id).length}
                <span class="muted">{current.kind === 'truth' ? 'Found it:' : 'Fooled:'}</span>
                {#each pickersOf(current.id) as u (u.id)}
                  <span class="picker"><Avatar src={avatars[u.id]} color={u.color} name={u.name} size={40} /> {u.name}</span>
                {/each}
                <span class="pts">{current.kind === 'truth' ? `+${POINTS.truth} each` : current.kind === 'lie' ? `+${POINTS.fool * pickersOf(current.id).length} for the liar` : ''}</span>
              {:else}
                <span class="muted">Nobody picked it.</span>
              {/if}
              {#if crowdFor(current.id)}
                <span class="crowd-tag">👀 {crowdFor(current.id)} crowd</span>
              {/if}
            </div>
          </div>
        {/key}
      {:else}
        <div class="sticker big bounce">🥁 Let's see who fooled who…</div>
      {/if}
      <div class="mini">
        {#each f.options as o (o.id)}
          <span class="mopt" class:shown={revealed.has(o.id)} class:t={o.kind === 'truth' && revealed.has(o.id)}>{o.text}</span>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<style>
  .main {
    flex: 1; display: flex; flex-direction: column; gap: clamp(0.6rem, calc(1.5 * var(--vh)), 1.1rem); align-items: center; justify-content: center;
    padding: 0.3rem 2.5rem 1rem; max-width: 1400px; width: 100%; margin: 0 auto; position: relative; z-index: 1;
  }
  .qhead { display: flex; gap: 0.7rem; font-size: 1.45rem; }
  .crowd-chip { --c: #ff4fa3; --cd: #a31d5f; }
  .crowd-tag { background: #ff4fa3; color: #fff; border-radius: 999px; padding: 0.12rem 0.65rem; font-weight: 900; font-size: 0.95rem; }
  .qwrap { width: 100%; max-width: 1260px; }
  .qtext { font-size: clamp(1.9rem, min(calc(3.4 * var(--vw)), calc(5 * var(--vh))), 3.5rem); line-height: 1.2; padding: clamp(1rem, calc(2.6 * var(--vh)), 1.9rem) 2.2rem; text-align: center; }
  .blank {
    display: inline-block; min-width: 3.5em; color: var(--purple);
    border-bottom: 0.1em dashed var(--purple); padding: 0 0.2em; margin: 0 0.1em;
  }
  .blank.filled { border-bottom-style: solid; animation: pop-in 0.4s cubic-bezier(0.2, 1.6, 0.4, 1); }
  .sticker.big { font-size: clamp(1.45rem, calc(2.6 * var(--vh)), 1.9rem); }
  .options { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; width: 100%; max-width: 1260px; }
  .options.many .opt.big { font-size: clamp(1.3rem, calc(2.5 * var(--vh)), 1.75rem); }
  .opt.big { font-size: clamp(1.5rem, calc(3.1 * var(--vh)), 2.15rem); }
  .locks { display: flex; gap: 1rem; flex-wrap: wrap; justify-content: center; }
  .pickfoot { display: flex; align-items: center; justify-content: center; gap: 1.6rem 2.2rem; flex-wrap: wrap; width: 100%; }
  .pickfoot .tw { flex: 1 1 360px; max-width: 560px; }
  .lock { display: flex; flex-direction: column; align-items: center; gap: 0.15rem; opacity: 0.5; transition: all 0.2s; }
  .lock.on { opacity: 1; transform: translateY(-4px); }
  .tw { width: 100%; max-width: 640px; display: flex; align-items: center; gap: 1rem; }
  .secs-big { font-family: var(--font-display); font-size: 1.8rem; min-width: 2.5rem; }
  .reveal {
    display: flex; flex-direction: column; align-items: center; gap: 0.7rem;
    background: #ffffff; color: var(--paper-ink); border-radius: 30px; padding: 1.2rem 2rem;
    box-shadow: var(--paper-lift);
  }
  .reveal.truth { box-shadow: 0 0 50px rgba(34, 197, 94, 0.6); }
  .rtext { font-family: var(--font-display); font-size: 2.8rem; }
  .rwho, .rpick { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; justify-content: center; font-weight: 900; font-size: 1.2rem; }
  .stamp { font-family: var(--font-display); font-size: 1.8rem; padding: 0.1em 0.7em; border-radius: 14px; color: #fff; }
  .stamp.good { background: var(--green); box-shadow: none; }
  .stamp.bad { background: var(--purple); box-shadow: none; }
  .author, .picker { display: inline-flex; align-items: center; gap: 0.35rem; }
  .pts { color: var(--green-dark); font-family: var(--font-display); font-size: 1.5rem; }
  .mini { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; max-width: 1100px; }
  .mopt { background: rgba(255, 255, 255, 0.12); color: #fff; border-radius: 999px; padding: 0.25rem 0.9rem; opacity: 0.6; }
  .mopt.shown { opacity: 1; text-decoration: line-through; }
  .mopt.t { background: var(--green); text-decoration: none; }
</style>
