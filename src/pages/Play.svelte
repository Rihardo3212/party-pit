<script>
  // A player's phone (or an audience phone).
  import { onMount, onDestroy, untrack } from 'svelte';
  import Logo from '../components/Logo.svelte';
  import CharacterMaker from '../components/CharacterMaker.svelte';
  import Avatar from '../components/Avatar.svelte';
  import PhoneLobby from '../views/phone/PhoneLobby.svelte';
  import PhoneTips from '../views/phone/PhoneTips.svelte';
  import BoardPhone from '../views/phone/BoardPhone.svelte';
  import WedgePhone from '../views/phone/WedgePhone.svelte';
  import FakePhone from '../views/phone/FakePhone.svelte';
  import DoodlePhone from '../views/phone/DoodlePhone.svelte';
  import PinPhone from '../views/phone/PinPhone.svelte';
  import ClosestPhone from '../views/phone/ClosestPhone.svelte';
  import MixPhone from '../views/phone/MixPhone.svelte';
  import LadderPhone from '../views/phone/LadderPhone.svelte';
  import Top5Phone from '../views/phone/Top5Phone.svelte';
  import HiloPhone from '../views/phone/HiloPhone.svelte';
  import ShowdownPhone from '../views/phone/ShowdownPhone.svelte';
  import ScribblePhone from '../views/phone/ScribblePhone.svelte';
  import OddPhone from '../views/phone/OddPhone.svelte';
  import WhoPhone from '../views/phone/WhoPhone.svelte';
  import HotPhone from '../views/phone/HotPhone.svelte';
  import BuzzPickPhone from '../views/phone/BuzzPickPhone.svelte';
  import KnowPhone from '../views/phone/KnowPhone.svelte';
  import AudiencePhone from '../views/phone/AudiencePhone.svelte';
  import ReflexPhone from '../views/phone/ReflexPhone.svelte';
  import BlackjackPhone from '../views/phone/BlackjackPhone.svelte';
  import SketchPhone from '../views/phone/SketchPhone.svelte';
  import TimelinePhone from '../views/phone/TimelinePhone.svelte';
  import EmojiPhone from '../views/phone/EmojiPhone.svelte';
  import CaptionPhone from '../views/phone/CaptionPhone.svelte';
  import BucketsPhone from '../views/phone/BucketsPhone.svelte';
  import AuctionPhone from '../views/phone/AuctionPhone.svelte';
  import EndPhone from '../views/phone/EndPhone.svelte';
  import StepFlow from '../components/StepFlow.svelte';
  import { myTurn } from '../lib/turn.js';
  import { MODES } from '../lib/modes.js';
  import { getDb } from '../lib/db.js';
  import { myId, cleanCode, MAX_PLAYERS } from '../lib/room.js';
  import { normalize } from '../engine/core.js';
  import { sfx, unlockAudio } from '../lib/sound.js';
  import { fit } from '../lib/fit.js';
  import Backdrop from '../components/Backdrop.svelte';
  import { phoneScene, slideIn } from '../lib/motion.js';
  import { loadChar, storeChar, liveAvatars } from '../lib/character.js';
  import { moods, trackMoods } from '../lib/moods.svelte.js';
  import { keepAwake } from '../lib/wakelock.js';

  let { code: rawCode = '' } = $props();
  // svelte-ignore state_referenced_locally
  const code = cleanCode(rawCode);

  let id = $state(myId());
  let db = $state(null);
  let s = $state(undefined); // undefined = loading, null = no room
  let priv = $state(null);
  let rawAvatars = $state({});
  const avatars = $derived(liveAvatars(rawAvatars, s, moods));
  let name = $state(localStorage.getItem('bb-name') || '');
  let joining = $state(false);
  let redraw = $state(false);
  // First time on this phone: a short "how your phone works" screen in the lobby (once).
  let tipsSeen = $state(!!localStorage.getItem('bb-tips'));
  const doneTips = () => { localStorage.setItem('bb-tips', '1'); tipsSeen = true; };
  let codeInput = $state('');
  let dbNow = $state(Date.now());
  const now = $derived(s?.pausedAt ?? dbNow);
  let clock;
  let releaseWake;
  const unsubs = [];
  // Lost the connection (Wi-Fi dropped): after a short grace, say so instead of looking frozen.
  let online = true;
  let offTimer;
  let showOffline = $state(false);

  onMount(async () => {
    if (!code) { s = null; return; }
    releaseWake = keepAwake();
    db = await getDb();
    id = db.isLocal ? myId() : (db.uid || myId());
    unsubs.push(db.onValue(`rooms/${code}/state`, (v) => (s = normalize(v))));
    unsubs.push(db.onValue(`rooms/${code}/private/${id}`, (v) => (priv = v || null)));
    unsubs.push(db.onValue(`rooms/${code}/avatars`, (a) => (rawAvatars = a || {})));
    unsubs.push(db.onConnection((ok) => {
      online = ok;
      clearTimeout(offTimer);
      if (!ok) { offTimer = setTimeout(() => (showOffline = !online), 2500); return; }
      showOffline = false;
      db.set(`rooms/${code}/presence/${id}`, true);
      db.removeOnDisconnect(`rooms/${code}/presence/${id}`);
    }));
    clock = setInterval(() => (dbNow = db.now()), 250);
  });
  onDestroy(() => { releaseWake?.(); unsubs.forEach((u) => u && u()); clearInterval(clock); clearTimeout(offTimer); clearTimeout(upTimer); });

  function send(type, data = {}) {
    return db.push(`rooms/${code}/inputs`, { type, from: id, ts: db.serverTime(), ...data });
  }
  const react = (e) => send('react', { e });

  const me = $derived(s?.players?.[id]);
  const watcher = $derived(!!s?.audience?.[id]);
  const isVip = $derived(!!s && s.vip === id);
  const myUnit = $derived(me?.unit || null);
  const unit = $derived(myUnit && s?.units?.[myUnit] ? s.units[myUnit] : null);
  const game = $derived(s?.settings?.sub || s?.settings?.game); // Party Mix: the running mini game
  const secs = (until) => Math.max(0, Math.ceil((until - now) / 1000));

  function join(e) {
    e?.preventDefault();
    unlockAudio();
    const n = name.trim();
    if (!n) return;
    localStorage.setItem('bb-name', n);
    joining = true;
    send('join', { name: n });
  }
  function watch(e) {
    e?.preventDefault();
    unlockAudio();
    const n = name.trim() || 'Fan';
    localStorage.setItem('bb-name', n);
    joining = true;
    send('watch', { name: n });
  }
  // A late joiner becomes audience; joining from the audience back into the lobby needs the button again.
  $effect(() => { if (watcher) joining = false; });
  // The character saved on this phone: used straight away next time (Edit changes it).
  let saved = $state(loadChar());
  async function saveChar(c) {
    if (!c) return;
    storeChar(c);
    saved = c;
    redraw = false;
    await db.set(`rooms/${code}/avatars/${id}`, c);
    send('avatarDone');
    sfx.pop();
  }
  let autoSent = false;
  $effect(() => {
    if (me && !me.ready && saved && !redraw && !autoSent) { autoSent = true; saveChar(saved); }
    if (me?.ready) autoSent = false;
  });

  // Live faces on this phone too.
  let prevS = null;
  $effect(() => {
    const cur = s;
    untrack(() => { if (cur) trackMoods(prevS, cur); prevS = cur; });
  });

  // Little buzz when something needs this phone
  let prevPhase = null;
  $effect(() => {
    if (!s) return;
    if (s.phase !== prevPhase) {
      if (s.phase === 'answer' && s.current?.buzzer === id) navigator.vibrate?.([80, 40, 80]);
      if (s.phase === 'reveal' && s.current?.result === 'correct' && s.current?.winner === myUnit) { sfx.correct(); navigator.vibrate?.([40, 30, 40, 30, 120]); }
      if (['finalBet', 'wq', 'lie', 'pick', 'pguess', 'cguess', 'tguess', 'mchoose', 'lclue', 't5pick', 'hlq', 'sdbet', 'sdq', 'sdback', 'sdfq', 'scwrite', 'scdraw', 'scdesc', 'scvote', 'oclue', 'ovote', 'wwrite', 'wguess', 'rready', 'mdraw', 'hrate', 'xplay', 'uplay', 'jplay', 'kwrite', 'kguess', 'bjbet', 'bjplay'].includes(s.phase)) navigator.vibrate?.([60, 40, 60]);
      if (s.phase === 'wreveal' && s.wedge?.winner === myUnit) sfx.correct();
    }
    prevPhase = s.phase;
  });

  // "You're up!" banner (plus a sound and a buzz) when this phone has to pick or draw.
  const turn = $derived(myTurn(s, id, myUnit));
  let upMsg = $state(null);
  let upTimer;
  let prevTurn = null;
  $effect(() => {
    const t = turn;
    untrack(() => {
      if (t && !prevTurn) {
        upMsg = t;
        sfx.open();
        navigator.vibrate?.([100, 50, 100]);
        clearTimeout(upTimer);
        upTimer = setTimeout(() => (upMsg = null), 2600);
      }
      if (!t) upMsg = null;
      prevTurn = t;
    });
  });

  // A happy buzz when my points go up, a long one when they go down (any game).
  // Scores are zeroed when a new game starts, so a drop to 0 or a new game number is skipped.
  let prevPts = null;
  let prevGame = null;
  $effect(() => {
    const pts = unit?.score ?? null;
    const g = s?.game ?? null;
    untrack(() => {
      if (pts != null && prevPts != null && g === prevGame && pts !== 0) {
        if (pts > prevPts) navigator.vibrate?.([30, 30, 60]);
        else if (pts < prevPts) navigator.vibrate?.(250);
      }
      prevPts = pts;
      prevGame = g;
    });
  });

  function goCode(e) {
    e.preventDefault();
    if (cleanCode(codeInput).length === 4) location.hash = `#/join/${cleanCode(codeInput)}`;
  }
</script>

<div class="phone" style="--me:{(unit?.color || me?.color) ?? '#ffc400'}">
  <header>
    <a href="#/" aria-label="Home"><Logo size={0.4} /></a>
    <div class="hright">
      {#if me}
        <div class="me">
          <span class="mname">{me.name}</span>
          <span class="mscore">{unit ? unit.score : 0}</span>
        </div>
      {/if}
    </div>
  </header>

  <Backdrop lite />
  <main class="fit-box" use:fit={{ min: 0.6 }}><div class="fit-in">
    {#key phoneScene(s) + (me ? '1' : '0')}<div class="scene" in:slideIn>
    {#if s === undefined}
      <p class="center-text">Connecting…</p>

    {:else if s === null}
      <div class="card stack center pop-in">
        <h2>{code ? `Room ${code} not found` : 'Enter room code'}</h2>
        <p class="muted">Check the code on the big screen.</p>
        <form onsubmit={goCode} class="stack wide">
          <input class="field code" maxlength="4" placeholder="ABCD" bind:value={codeInput} oninput={() => (codeInput = cleanCode(codeInput))} />
          <button class="btn block" disabled={codeInput.length !== 4}>Join</button>
        </form>
      </div>

    {:else if !me && watcher}
      <AudiencePhone {s} {id} {avatars} {send} {react} {db} {now} />

    {:else if !me}
      {#if s.phase !== 'lobby' || s.order.length >= MAX_PLAYERS}
        <form class="card stack center pop-in" onsubmit={watch}>
          <h2>{s.phase !== 'lobby' ? 'Game in progress' : 'Room is full'}</h2>
          <p class="muted">Join the audience: react, and cheer for your favourite!{s.phase !== 'lobby' ? ' You can play in the next game.' : ''}</p>
          <input class="field" maxlength="14" autocomplete="off" bind:value={name} placeholder="Name" />
          <button class="btn big block" disabled={!name.trim() || joining}>👀 Watch & cheer</button>
        </form>
      {:else}
        <form class="card stack center pop-in" onsubmit={join}>
          <h2>Room {code}</h2>
          <label for="name" class="muted">Your name</label>
          <input id="name" class="field" maxlength="14" autocomplete="off" bind:value={name} placeholder="Name" />
          <button class="btn big block" disabled={!name.trim() || joining}>{joining ? 'Joining…' : "I'm in!"}</button>
          <button type="button" class="btn ghost block" disabled={joining} onclick={watch}>👀 Just watch</button>
        </form>
      {/if}

    {:else if redraw || (!me.ready && !saved)}
      <CharacterMaker start={saved} color={me.color} onDone={saveChar} />

    {:else if !me.ready}
      <p class="center-text">Getting ready…</p>

    {:else if s.phase === 'lobby' && !tipsSeen}
      <PhoneTips onDone={doneTips} />

    {:else if s.phase === 'lobby'}
      <PhoneLobby {s} {id} {me} {avatars} {send} {isVip} {priv} onRedraw={() => (redraw = true)} />

    {:else if s.phase === 'teamdraw' && unit}
      <div class="stack center">
        <h2 style="color:{unit.color}">{unit.emoji} {unit.name}</h2>
        <div class="pop-in"><Avatar src={avatars[myUnit]} color={unit.color} name={unit.name} size={150} full pose="own" /></div>
        <p class="muted">{unit.members.map((m) => s.players[m]?.name).join(' · ')}</p>
        {#if s.teamReady[myUnit]}
          <p>✓ Your team is ready. Waiting for the others… ⏱ {secs(s.drawUntil)}</p>
        {:else}
          <button class="btn green big block" onclick={() => send('teamDone')}>We're ready! ⏱ {secs(s.drawUntil)}</button>
        {/if}
      </div>

    {:else if s.phase === 'intro'}
      {@const m = MODES[game]}
      <div class="stack center" style="--mc:{m.color}">
        <span class="icon-tile" style="--sz:76px">{m.icon}</span>
        <h2 style="color:{m.color}">{m.name}</h2>
        <p class="muted">Here's how it works:</p>
        <div class="wide"><StepFlow steps={m.steps} color={m.color} size="small" animate /></div>
        {#if isVip}
          <button class="btn green big block" onclick={() => send('skipIntro')}>Got it, start! ▶</button>
        {:else}
          <p class="muted">Starting in {secs(s.introUntil)}…</p>
        {/if}
      </div>

    {:else if s.phase === 'end' && s.results}
      <EndPhone {s} myId={id} {myUnit} {unit} {send} {isVip} {react} {db} />

    {:else if game === 'board'}
      <BoardPhone {s} {id} {myUnit} {unit} {avatars} {send} {now} {react} />
    {:else if game === 'wedge'}
      <WedgePhone {s} {myUnit} {unit} {send} {now} {react} />
    {:else if game === 'fakeout'}
      <FakePhone {s} {myUnit} {send} {now} {react} {priv} />
    {:else if game === 'doodle'}
      <DoodlePhone {s} {id} {avatars} {send} {now} {react} {db} {priv} />
    {:else if game === 'pindrop'}
      <PinPhone {s} {id} {myUnit} {unit} {send} {now} {react} />
    {:else if game === 'sketch'}
      <SketchPhone {s} {id} {myUnit} {send} {now} {react} {db} />
    {:else if game === 'reflex'}
      <ReflexPhone {s} {id} {myUnit} {send} {react} />
    {:else if game === 'blackjack'}
      <BlackjackPhone {s} {id} {myUnit} {send} {react} />
    {:else if game === 'whowrote'}
      <WhoPhone {s} {id} {avatars} {send} {now} {react} {priv} />
    {:else if game === 'oddone'}
      <OddPhone {s} {id} {avatars} {send} {now} {react} {priv} />
    {:else if game === 'scribble'}
      <ScribblePhone {s} {id} {send} {now} {react} {db} />
    {:else if game === 'mix'}
      <MixPhone {s} {myUnit} {send} {now} {react} />
    {:else if game === 'ladder'}
      <LadderPhone {s} {id} {send} {now} {react} />
    {:else if game === 'top5'}
      <Top5Phone {s} {id} {send} {now} {react} />
    {:else if game === 'hilo'}
      <HiloPhone {s} {id} {send} {now} {react} />
    {:else if game === 'showdown'}
      <ShowdownPhone {s} {id} {myUnit} {send} {now} {react} />
    {:else if game === 'closest'}
      <ClosestPhone {s} {id} {myUnit} {send} {now} {react} />
    {:else if game === 'timeline'}
      <TimelinePhone {s} {id} {myUnit} {send} {now} {react} />
    {:else if game === 'hottake'}
      <HotPhone {s} {id} {send} {now} {react} />
    {:else if game === 'peek'}
      <BuzzPickPhone {s} {id} {myUnit} {avatars} {send} {now} {react} k="peek" p="x" icon="🔍" ask="What is it?" />
    {:else if game === 'hum'}
      <BuzzPickPhone {s} {id} {myUnit} {avatars} {send} {now} {react} k="hum" p="u" icon="🎶" ask="Name that tune!" />
    {:else if game === 'know'}
      <KnowPhone {s} {id} {send} {now} {react} />
    {:else if game === 'jokes'}
      <BuzzPickPhone {s} {id} {myUnit} {avatars} {send} {now} {react} {priv} k="jokes" p="j" icon="🤫" ask="Who? What? When?" />
    {:else if game === 'emoji'}
      <EmojiPhone {s} {id} {avatars} {send} {now} {react} {priv} />
    {:else if game === 'caption'}
      <CaptionPhone {s} {id} {send} {now} {react} {priv} />
    {:else if game === 'buckets'}
      <BucketsPhone {s} {id} {send} {now} {react} />
    {:else if game === 'auction'}
      <AuctionPhone {s} {myUnit} {send} {now} {react} />
    {/if}
    </div>{/key}
  </div></main>

  {#if upMsg}
    <div class="upnudge" role="status"><b>🫵 You're up!</b><span>{upMsg}</span></div>
  {/if}
  {#if showOffline}
    <div class="offline" role="status">📡 Reconnecting…<small>Check your Wi-Fi. The game keeps going.</small></div>
  {/if}
  {#if s?.pausedAt}
    <div class="paused-banner" role="status">⏸️ Game paused<small>Waiting for the host to resume.</small></div>
  {/if}

  <!-- Result screens wait for the VIP: they tap Next when everyone is done talking. -->
  {#if isVip && me?.ready && s?.wait && s.wait.phase === s.phase}
    <div class="nextbar pop-in">
      <button class="btn green big block" disabled={now - s.wait.from < 1500} onclick={() => { sfx.pick(); send('next'); }}>Next ▶</button>
    </div>
  {/if}
</div>

<style>
  .scene { flex: 1 0 auto; display: flex; flex-direction: column; justify-content: center; }
  main { position: relative; z-index: 1; touch-action: pan-y; }
  /* pan-y: the phone page only ever moves up and down, never sideways (maps and canvases handle their own touches) */
  .phone { position: relative; height: 100vh; height: 100dvh; display: flex; flex-direction: column; max-width: 520px; margin: 0 auto; overflow-x: clip; touch-action: pan-y; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  header { display: flex; align-items: center; justify-content: space-between; padding: max(0.7rem, env(safe-area-inset-top)) 1rem 0.4rem; gap: 0.5rem; flex-shrink: 0; }
  header a { text-decoration: none; }
  .hright { display: flex; align-items: center; gap: 0.5rem; }
  .me { display: flex; align-items: center; gap: 0.5rem; background: var(--surface-hi); box-shadow: var(--shine), 0 6px 16px -6px rgba(0, 0, 0, 0.5); border-radius: 999px; padding: 0.25rem 0.3rem 0.25rem 0.9rem; }
  .mname { font-weight: 900; max-width: 7rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mscore { font-family: var(--font-display); background: var(--me); color: #fff; border-radius: 999px; padding: 0.05rem 0.75rem 0.12rem; text-shadow: 0 2px 0 rgba(0, 0, 0, 0.2); }
  .fit-in { padding: 0.4rem 1.1rem max(1rem, env(safe-area-inset-bottom)); justify-content: center; }
  .nextbar { position: relative; z-index: 2; flex-shrink: 0; padding: 0.3rem 1.1rem max(0.8rem, env(safe-area-inset-bottom)); text-align: center; }

  .upnudge, .offline, .paused-banner {
    position: absolute; left: 50%; top: 4.2rem; z-index: 20; transform: translateX(-50%);
    display: flex; flex-direction: column; align-items: center; gap: 0.05rem; pointer-events: none;
    border-radius: 22px; padding: 0.55rem 1.4rem 0.65rem; text-align: center; width: max-content; max-width: 90%;
    box-shadow: 0 14px 30px -10px rgba(0, 0, 0, 0.6);
    animation: nudge-in 0.5s cubic-bezier(0.2, 1.7, 0.4, 1) both;
  }
  .upnudge { background: var(--sun); color: #3a2400; }
  .upnudge b { font-family: var(--font-display); font-weight: 400; font-size: 1.7rem; line-height: 1.1; }
  .upnudge span { font-weight: 900; font-size: 0.95rem; }
  .offline { background: var(--red); color: #fff; font-family: var(--font-display); font-size: 1.3rem; }
  .offline small { font-family: var(--font-body); font-weight: 800; font-size: 0.8rem; opacity: 0.9; }
  .paused-banner { background: var(--purple, #6d5dfc); color: #fff; font-family: var(--font-display); font-size: 1.3rem; }
  .paused-banner small { font-family: var(--font-body); font-weight: 800; font-size: 0.8rem; opacity: 0.9; }
  @keyframes nudge-in { from { transform: translateX(-50%) translateY(-30px) scale(0.6); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .upnudge, .offline, .paused-banner { animation: none; } }

  .code { letter-spacing: 0.4em; text-transform: uppercase; }
</style>
