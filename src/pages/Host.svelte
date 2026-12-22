<script>
  // The big screen: runs the game engine and shows the room.
  // With `watch` set (#/watch/CODE) it only mirrors another big screen's room, for friends playing remotely.
  import { wipe } from '../lib/wipe.svelte.js';
  import { tv } from '../lib/tv.svelte.js';
  import { onMount, onDestroy } from 'svelte';
  import QRCode from 'qrcode';
  import Logo from '../components/Logo.svelte';
  import FxLayer from '../components/FxLayer.svelte';
  import CrowdChip from '../components/CrowdChip.svelte';
  import LobbyView from '../views/host/LobbyView.svelte';
  import LobbyOverlay from '../views/host/LobbyOverlay.svelte';
  import TeamDrawView from '../views/host/TeamDrawView.svelte';
  import IntroView from '../views/host/IntroView.svelte';
  import BoardStage from '../views/host/BoardStage.svelte';
  import BoardOverlay from '../views/host/BoardOverlay.svelte';
  import WedgeOverlay from '../views/host/WedgeOverlay.svelte';
  import ShowdownOverlay from '../views/host/ShowdownOverlay.svelte';
  import ClosestOverlay from '../views/host/ClosestOverlay.svelte';
  import HostMenu from '../components/HostMenu.svelte';
  import Studio3D from '../components/Studio3D.svelte';
  import { studio3d, inStudio } from '../lib/studio3d.svelte.js';
  import WedgeStage from '../views/host/WedgeStage.svelte';
  import FakeStage from '../views/host/FakeStage.svelte';
  import DoodleStage from '../views/host/DoodleStage.svelte';
  import PinStage from '../views/host/PinStage.svelte';
  import ClosestStage from '../views/host/ClosestStage.svelte';
  import MixStage from '../views/host/MixStage.svelte';
  import LadderStage from '../views/host/LadderStage.svelte';
  import Top5Stage from '../views/host/Top5Stage.svelte';
  import HiloStage from '../views/host/HiloStage.svelte';
  import ShowdownStage from '../views/host/ShowdownStage.svelte';
  import { T as TOP5_T } from '../engine/top5.js';
  import ScribbleStage from '../views/host/ScribbleStage.svelte';
  import OddStage from '../views/host/OddStage.svelte';
  import WhoStage from '../views/host/WhoStage.svelte';
  import ReflexStage from '../views/host/ReflexStage.svelte';
  import SketchStage from '../views/host/SketchStage.svelte';
  import TimelineStage from '../views/host/TimelineStage.svelte';
  import HotStage from '../views/host/HotStage.svelte';
  import PeekStage from '../views/host/PeekStage.svelte';
  import HumStage from '../views/host/HumStage.svelte';
  import KnowStage from '../views/host/KnowStage.svelte';
  import JokesStage from '../views/host/JokesStage.svelte';
  import BlackjackStage from '../views/host/BlackjackStage.svelte';
  import EmojiStage from '../views/host/EmojiStage.svelte';
  import CaptionStage from '../views/host/CaptionStage.svelte';
  import BucketsStage from '../views/host/BucketsStage.svelte';
  import AuctionStage from '../views/host/AuctionStage.svelte';
  import Backdrop from '../components/Backdrop.svelte';
  import TransitionLayer from '../components/TransitionLayer.svelte';
  import { hostScene, sceneIn } from '../lib/motion.js';
  import EndView from '../views/host/EndView.svelte';
  import ScoreBar from '../views/host/ScoreBar.svelte';
  import { getDb, isLocal } from '../lib/db.js';
  import { newRoomCode, joinUrl, cleanCode } from '../lib/room.js';
  import { GameHost, normalize } from '../engine/core.js';
  import { MODES } from '../lib/modes.js';
  import { MIX_PHASES } from '../engine/mix.js';
  import { WEDGES } from '../content/wedges.js';
  import { topWins } from '../lib/wins.js';
  import { AWARDS_AT, AWARD_GAP, placeGroups, placeAt, drumAt, revealAt } from '../lib/awards.js';
  import { sfx, isMuted, setMuted, unlockAudio, audioReady } from '../lib/sound.js';
  import { play as playMusic, stopMusic, musicEnabled, setMusicEnabled } from '../lib/music.js';
  import { fx } from '../lib/fx.js';
  import { DEVELOPER } from '../lib/brand.js';
  import Lewis from '../components/Lewis.svelte';
  import { lewis, hush } from '../lib/presenter.svelte.js';
  import { lewisReact, lewisHurry, clearCueTimers } from '../lib/presenter-cues.js';
  import { fit } from '../lib/fit.js';
  import { liveAvatars } from '../lib/character.js';
  import { moods, trackMoods } from '../lib/moods.svelte.js';
  import { keepAwake } from '../lib/wakelock.js';

  let { arg = '', watch = '' } = $props();
  // svelte-ignore state_referenced_locally
  const watching = !!watch; // the route remounts this page when the code changes
  let lost = $state(false); // watch mode: no room with that code

  let s = $state(null);
  let presence = $state({});
  let rawAvatars = $state({});
  const avatars = $derived(liveAvatars(rawAvatars, s, moods));
  let qr = $state('');
  let url = $state('');
  let dbNow = $state(Date.now());
  const now = $derived(s?.pausedAt ?? dbNow);
  let muted = $state(isMuted());
  let music = $state(musicEnabled());
  let wins = $state(topWins());
  let soundOn = $state(audioReady());
  let db = $state(null);

  let host;
  let clock;
  let releaseWake;
  let unsubAvatars;
  let prev = null;
  let lastTick = null;

  // Track all delayed phase SFX/stamps/music callbacks so they never fire after leaving a phase or unmounting.
  const phaseTimers = new Set();
  function after(fn, ms) {
    const id = setTimeout(() => { phaseTimers.delete(id); fn(); }, ms);
    phaseTimers.add(id);
  }
  function clearPhaseTimers() {
    for (const id of phaseTimers) clearTimeout(id);
    phaseTimers.clear();
  }

  async function openRoom(resume) {
    clearPhaseTimers();
    clearCueTimers();
    host?.stop();
    unsubAvatars?.();
    prev = null;
    let code = resume ? sessionStorage.getItem('bb-host-code') : null;
    if (!code) {
      for (let tries = 0; tries < 10; tries++) {
        const cand = newRoomCode();
        const exists = await db.get(`rooms/${cand}/state`).catch(() => null);
        if (!exists) { code = cand; break; }
      }
      code = code || newRoomCode();
      sessionStorage.setItem('bb-host-code', code);
    }
    url = joinUrl(code);
    qr = await QRCode.toDataURL(url, { margin: 1, width: 420, color: { dark: '#1b1530', light: '#ffffff' } });
    const allowTiny = arg === 'tiny';
    host = new GameHost(db, code, {
      allowTiny,
      onChange: (st, pr) => {
        const next = JSON.parse(JSON.stringify(st));
        react(prev, next);
        prev = next;
        s = next;
        presence = { ...(pr || {}) };
      },
      onReact: (r) => { fx.react(r.e, r.color); sfx.react(); }
    });
    unsubAvatars = db.onValue(`rooms/${code}/avatars`, (a) => (rawAvatars = a || {}));
    await host.start(!!resume);
    if (allowTiny && host.state.phase === 'lobby') { host.state.settings.length = 'tiny'; host.save(); }
  }

  // Watch mode: no engine here, just follow the room's state like a phone does.
  let watchUnsubs = [];
  async function openWatch() {
    const code = cleanCode(watch);
    url = joinUrl(code);
    qr = await QRCode.toDataURL(url, { margin: 1, width: 420, color: { dark: '#1b1530', light: '#ffffff' } });
    const opened = Date.now();
    watchUnsubs = [
      db.onValue(`rooms/${code}/state`, (raw) => {
        if (!raw) { lost = true; return; }
        const st = normalize(raw); // the database drops empty lists, put them back
        lost = false;
        react(prev, st);
        prev = st;
        s = st;
      }),
      db.onValue(`rooms/${code}/presence`, (pr) => (presence = { ...(pr || {}) })),
      db.onValue(`rooms/${code}/avatars`, (a) => (rawAvatars = a || {})),
      db.onChildAdded(`rooms/${code}/reacts`, (_k, r) => {
        if (r && r.t > opened - 2000 && r.t > Date.now() - 4000) { fx.react(r.e, r.color); sfx.react(); }
      })
    ];
  }

  onMount(async () => {
    releaseWake = keepAwake();
    db = await getDb();
    if (watching) await openWatch();
    else await openRoom(true);
    clock = setInterval(() => {
      dbNow = db.now();
      if (!s?.pausedAt) countdownTicks();
      soundOn = audioReady();
    }, 100);
  });

  onDestroy(() => {
    releaseWake?.();
    clearPhaseTimers();
    clearCueTimers();
    host?.stop();
    unsubAvatars?.();
    watchUnsubs.forEach((u) => u && u());
    clearInterval(clock);
    stopMusic();
    hush();
  });

  /* ---------- music, sounds and effects when the game changes ---------- */

  const MUSIC_FOR = {
    lobby: 'lobby', teamdraw: 'lobby', intro: 'lobby',
    board: 'board', question: 'think', answer: 'think', reveal: 'think',
    finalBet: 'final', finalQ: 'final', finalReveal: 'final',
    spin: 'board', wq: 'think', wreveal: 'think',
    lie: 'sneaky', pick: 'sneaky', freveal: 'sneaky',
    dchoose: 'chill', ddraw: 'chill', dreveal: 'chill',
    pguess: 'think', preveal: 'think',
    cguess: 'think', creveal: 'think',
    tguess: 'think', treveal: 'think',
    mchoose: 'board', mpick: 'board', mscore: 'board',
    scwrite: 'chill', scdraw: 'chill', scdesc: 'chill', scshow: 'chill', scvote: 'chill',
    oclue: 'sneaky', ovote: 'sneaky', oguess: 'sneaky', oresult: 'sneaky',
    wwrite: 'sneaky', wguess: 'sneaky', wshow: 'sneaky',
    rready: 'board', rgo: 'think', rresult: 'board',
    mlook: 'think', mdraw: 'chill', mreveal: 'chill',
    hrate: 'sneaky', hreveal: 'sneaky', kwrite: 'chill', kguess: 'sneaky', kreveal: 'sneaky',
    xplay: 'think', xanswer: 'think', xreveal: 'think',
    jplay: 'sneaky', janswer: 'sneaky', jreveal: 'sneaky',
    bjbet: 'sneaky', bjplay: 'sneaky', bjdealer: 'sneaky', bjresult: 'sneaky',
    lclue: 'think', lreveal: 'think', t5pick: 'think', t5reveal: 'board', hlq: 'think', hlreveal: 'think',
    sdspin: 'board', sdchoose: 'board', sdbet: 'board', sdq: 'think', sdreveal: 'think',
    sdback: 'final', sdfq: 'final', sdfreveal: 'final', sdfwin: 'final',
    echoose: 'chill', eplay: 'chill', ereveal: 'chill',
    ccwrite: 'sneaky', ccvote: 'sneaky', ccreveal: 'sneaky',
    bkq: 'think', bkreveal: 'think',
    aubid: 'board', auplay: 'think', aureveal: 'board'
  };
  // Phases where the background music stops (Hum Hunt plays its own tune).
  const SILENT = new Set(['uplay', 'uanswer', 'ureveal']);
  const STAGE = new Set(['question', 'answer', 'reveal', 'finalBet', 'finalQ', 'finalReveal', 'spin', 'wq', 'wreveal', 'lie', 'pick', 'freveal', 'dchoose', 'ddraw', 'dreveal', 'pguess', 'preveal', 'cguess', 'creveal', 'tguess', 'treveal', 'mchoose', 'mpick', 'mscore', 'scwrite', 'scdraw', 'scdesc', 'scshow', 'scvote', 'oclue', 'ovote', 'oguess', 'oresult', 'wwrite', 'wguess', 'wshow', 'rready', 'rgo', 'rresult', 'mlook', 'mdraw', 'mreveal', 'hrate', 'hreveal', 'xplay', 'xanswer', 'xreveal', 'uplay', 'uanswer', 'ureveal', 'kwrite', 'kguess', 'kreveal', 'jplay', 'janswer', 'jreveal', 'bjbet', 'bjplay', 'bjdealer', 'bjresult', 'lclue', 'lreveal', 't5pick', 't5reveal', 'hlq', 'hlreveal', 'sdspin', 'sdchoose', 'sdbet', 'sdq', 'sdreveal', 'sdback', 'sdfq', 'sdfreveal', 'sdfwin', 'echoose', 'eplay', 'ereveal', 'ccwrite', 'ccvote', 'ccreveal', 'bkq', 'bkreveal', 'aubid', 'auplay', 'aureveal']);
  const count = (o) => Object.keys(o || {}).length;

  function react(a, b) {
    if (!b) return;
    if (!a) { playMusic(MUSIC_FOR[b.phase] ?? 'lobby'); return; }

    if (b.order.length > a.order.length) sfx.join();
    // The audience: someone new watching, or a cheer
    const fansOf = (x) => Object.values(x.audience || {}).map((f) => f.fan || '').join();
    if (count(b.audience) > count(a.audience)) sfx.bloop();
    else if (fansOf(b) !== fansOf(a)) sfx.react();
    if (b.settings.game !== a.settings.game && b.phase === 'lobby') sfx.modeSwitch();
    if (b.phase === 'lobby' && a.phase === 'lobby') {
      const newlyReady = b.order.some((id) => b.players[id]?.ready && !a.players[id]?.ready);
      if (newlyReady) sfx.playerReady();
    }

    // Leftover confetti must not rain over the next question (fresh confetti for this moment stays).
    if (a.phase !== b.phase && b.phase !== 'end') fx.calm();
    if (a.phase !== b.phase) {
      clearPhaseTimers();
      if (SILENT.has(b.phase)) stopMusic();
      else if (b.phase !== 'end' && MUSIC_FOR[b.phase]) playMusic(MUSIC_FOR[b.phase]);
      if (a.phase === 'intro') { sfx.fanfare(); fx.stamp("LET'S PARTY!", MODES[b.settings.game].color, MODES[b.settings.game].name); }
      phaseEffects(a, b);
    }
    stepEffects(a, b);
    trackMoods(a, b);
    lewisReact(a, b);
  }

  function showWhoReveal(b) {
    const w = b.who;
    if (!w?.author) return;
    const right = Object.values(w.guesses).filter((p) => p === w.author).length;
    sfx.drumroll(0.6);
    after(() => {
      if (right) { sfx.correct(); fx.confetti(60, ['#14b8a6', '#ffffff']); }
      else { sfx.stamp(); }
      fx.stamp(`${b.players[w.author]?.name || '???'}!`, '#14b8a6', right ? `${right} got it` : 'Fooled everyone!');
    }, 700);
  }

  function phaseEffects(a, b) {
    const cb = b.current;
    switch (b.phase) {
      case 'teamdraw': sfx.whoosh(); fx.stamp('TEAM TIME!', '#2f8cff'); break;
      case 'intro': sfx.whoosh(); after(() => sfx.reveal(), 400); break;
      case 'question': if (a.phase === 'board') sfx.whoosh(); break;
      case 'answer': {
        const u = b.units[cb.buzzUnit];
        sfx.buzz(Math.max(0, b.unitOrder.indexOf(cb.buzzUnit)));
        fx.stamp('BUZZ!', u?.color || '#ff3b4f', b.players[cb.buzzer]?.name || '');
        break;
      }
      case 'reveal':
        if (cb.result === 'correct') {
          const u = b.units[cb.winner];
          sfx.correct();
          after(() => sfx.applause(1.4), 250);
          fx.stamp('CORRECT!', '#22c55e', `+${cb.value} ${u?.name || ''}`);
          fx.confetti(110, [u?.color || '#ffc400', '#ffc400', '#ffffff']);
        } else {
          sfx.sadTrombone();
          fx.stamp(cb.wrongs.length ? 'NOBODY!' : "TIME'S UP!", '#4b3f72', `It was: ${cb.answer}`);
        }
        break;
      case 'finalBet':
        sfx.rise();
        after(() => sfx.fanfare(), 600);
        fx.stamp('FINAL ROUND!', '#ff3b4f', 'Place your bets!');
        break;
      case 'finalQ': case 'wq': case 'pick': case 'ddraw': sfx.ding(); break;
      case 'finalReveal': sfx.drumroll(2); break;
      // Clue Ladder, Top 5, Higher or Lower, Showdown
      case 'lclue': case 'hlq': case 'sdq': sfx.open(); break;
      case 't5pick': case 'sdspin': case 'sdbet': sfx.whoosh(); break;
      case 'sdchoose': sfx.whoosh(); fx.stamp('YOUR PICK!', '#e11d48', b.units[b.sd?.chooser]?.name || ''); break;
      case 'lreveal': case 'hlreveal': case 'sdreveal': {
        const pts = b.ladder?.unitPts || b.hilo?.unitPts || {};
        const won = b.phase === 'sdreveal' ? Object.values(b.sd?.results || {}).some((r) => r.right) : Object.values(pts).some((r) => r.pts > 0);
        if (won) { sfx.correct(); fx.confetti(b.phase === 'hlreveal' ? 35 : 70, ['#22c55e', '#ffc400', '#ffffff']); }
        else sfx.wrong();
        break;
      }
      case 't5reveal': {
        const steps = b.top5?.ordered ? 5 : 1;
        sfx.drumroll(0.6);
        for (let i = 0; i < steps; i++) after(() => (i === steps - 1 ? sfx.fanfare() : sfx.reveal()), 300 + i * TOP5_T.step);
        break;
      }
      case 'sdback':
        sfx.fanfare();
        fx.stamp('THE FINAL!', '#e11d48', [b.sd?.final?.a, b.sd?.final?.b].map((u) => b.units[u]?.name).join(' vs '));
        break;
      case 'sdfq': sfx.ding(); break;
      case 'sdfreveal':
        if (b.sd?.final?.point) { sfx.correct(); fx.stamp('⭐ STAR!', '#ffc400', b.units[b.sd.final.point]?.name || ''); }
        else sfx.wrong();
        break;
      case 'sdfwin': {
        sfx.bigDrumroll(1.2);
        after(() => {
          sfx.fanfare(); sfx.applause(2);
          fx.confetti(160, ['#e11d48', '#ffc400', '#ffffff']);
          fx.stamp('CHAMPION!', '#e11d48', b.units[b.sd?.final?.winner]?.name || '');
        }, 1300);
        break;
      }
      case 'spin': case 'lie': case 'dchoose': case 'pguess': case 'cguess': case 'tguess': sfx.whoosh(); break;
      case 'scwrite': case 'scdesc': sfx.whoosh(); break;
      case 'scdraw': sfx.ding(); break;
      case 'scshow': sfx.reveal(); break;
      case 'scvote': sfx.ding(); break;
      case 'oclue': sfx.whoosh(); break;
      case 'ovote': sfx.ding(); break;
      case 'oguess': sfx.stamp(); fx.stamp('CAUGHT!', '#ff3b4f', b.odd.caught.map((p) => b.players[p]?.name).join(' & ')); break;
      case 'oresult': {
        const o = b.odd;
        const away = o.spies.filter((p) => !o.caught.includes(p));
        sfx.drumroll(0.6);
        after(() => {
          if (away.length) { sfx.sadTrombone(); fx.stamp('SPY ESCAPED!', '#8b5cf6', away.map((p) => b.players[p]?.name).join(' & ')); }
          else { sfx.correct(); fx.confetti(60, ['#8b5cf6', '#ffffff']); fx.stamp(o.word.toUpperCase(), '#8b5cf6', 'was the word'); }
        }, 700);
        break;
      }
      case 'wwrite': sfx.whoosh(); break;
      case 'wguess': sfx.ding(); break;
      case 'wshow': showWhoReveal(b); break;
      case 'rready': sfx.whoosh(); break;
      case 'hrate': sfx.whoosh(); break;
      case 'kwrite': sfx.whoosh(); break;
      case 'kguess': sfx.reveal(); break;
      case 'kreveal': {
        const k = b.know;
        const knew = Object.values(k?.picks || {}).filter((i) => i === k.correct).length;
        if (knew) { sfx.correct(); fx.confetti(40, ['#8b5cf6', '#ffffff']); } else sfx.sadTrombone();
        break;
      }
      case 'xanswer': case 'uanswer': case 'janswer': {
        const r = b.phase === 'xanswer' ? b.peek : b.phase === 'janswer' ? b.jokes : b.hum;
        sfx.buzz(Math.max(0, b.unitOrder.indexOf(r?.buzzUnit)));
        break;
      }
      case 'xplay': case 'uplay': case 'jplay': {
        if (['xanswer', 'uanswer', 'janswer'].includes(a.phase)) sfx.wrong();
        else if (b.phase !== 'uplay') sfx.whoosh();
        break;
      }
      case 'xreveal': case 'ureveal': case 'jreveal': {
        const r = b.phase === 'xreveal' ? b.peek : b.phase === 'jreveal' ? b.jokes : b.hum;
        if (r?.result === 'right') {
          sfx.correct(); fx.confetti(60, [b.units[r.winner]?.color || '#22c55e', '#ffffff']);
          if (r.bonus) after(() => fx.stamp(`🔥 ${b.streak?.[r.winner] || ''} IN A ROW!`, '#f97316', `+${r.bonus} streak bonus`), 700);
        }
        else { if (['xanswer', 'uanswer', 'janswer'].includes(a.phase)) sfx.wrong(); else sfx.sadTrombone(); }
        break;
      }
      case 'hreveal': {
        sfx.drumroll(0.8);
        after(() => { sfx.reveal(); fx.stamp(`Average: ${b.hot?.avg ?? '?'}`, '#e0213a', b.hot?.hot ? `🌶️ ${b.players[b.hot.hot]?.name}` : ''); }, 900);
        if (b.hot?.hot) after(() => fx.confetti(50, ['#e0213a', '#ff7a1a']), 1500);
        break;
      }
      case 'rgo': if (b.reflex.game !== 'green') sfx.open(); break;
      case 'bjplay': sfx.whoosh(); break;
      case 'bjresult': {
        const bj = b.bj;
        const win = Object.entries(bj.points).filter(([, p]) => p > 0).length;
        if (win) { sfx.correct(); fx.confetti(40, ['#15803d', '#ffc400', '#ffffff']); } else sfx.sadTrombone();
        break;
      }
      case 'rresult': {
        const r = b.reflex;
        const win = Object.entries(r.points).filter(([, p]) => p === 1000).map(([pid]) => b.players[pid]?.name);
        if (win.length) { sfx.correct(); fx.stamp('WINNER!', '#f97316', win.join(' & ')); fx.confetti(70, ['#f97316', '#ffc400', '#ffffff']); }
        else sfx.sadTrombone();
        break;
      }
      case 'mlook': sfx.whoosh(); break;
      case 'mdraw': sfx.ding(); break;
      case 'mreveal': {
        const m = b.sketch;
        sfx.drumroll(0.8);
        const top = Object.entries(m.results).filter(([, r]) => r.pts >= 800);
        after(() => {
          if (top.length) {
            sfx.correct();
            after(() => sfx.applause(1.2), 250);
            fx.confetti(90, ['#ec4899', '#ffffff', '#ffc400']);
            fx.stamp('MASTERPIECE!', '#ec4899', top.map(([pid]) => b.players[pid]?.name).join(' & '));
          } else if (count(m.results)) sfx.reveal();
          else sfx.sadTrombone();
        }, 900);
        break;
      }
      case 'treveal': {
        const l = b.line;
        sfx.drumroll(0.8);
        l.answer.forEach((_, i) => after(() => sfx.pinDrop(), 300 + i * 550));
        const perfect = Object.entries(l.results).filter(([, r]) => r.perfect);
        after(() => {
          if (perfect.length) {
            sfx.correct();
            after(() => sfx.applause(1.3), 250);
            fx.confetti(100, ['#eab308', '#ffffff', '#ffc400']);
            fx.stamp('PERFECT!', '#eab308', perfect.map(([pid]) => b.players[pid]?.name).join(' & '));
          } else if (count(l.orders)) sfx.reveal();
          else sfx.sadTrombone();
        }, 500 + l.answer.length * 550);
        break;
      }
      case 'creveal': {
        const c = b.close;
        const n = Object.keys(c.guesses).length;
        sfx.drumroll(1.1);
        for (let i = 0; i < n; i++) after(() => sfx.bloop(), 200 + i * 220);
        const spots = Object.entries(c.results).filter(([, r]) => r.spot);
        after(() => {
          sfx.pinDrop();
          if (spots.length) {
            sfx.correct();
            after(() => sfx.applause(1.4), 250);
            fx.confetti(110, ['#06b6d4', '#ffc400', '#ffffff']);
            fx.stamp('SPOT ON!', '#06b6d4', spots.map(([pid]) => b.players[pid]?.name).join(' & '));
          } else if (n) sfx.reveal();
          else sfx.sadTrombone();
        }, 600 + n * 220);
        break;
      }
      case 'preveal': {
        const p = b.pin;
        sfx.drumroll(1.1);
        const n = Object.keys(p.results).length;
        for (let i = 0; i < n; i++) after(() => sfx.pinDrop(), 250 + i * 150);
        const t = 1300 + n * 150;
        const hits = Object.entries(p.results).filter(([, r]) => r.km <= 25);
        after(() => {
          if (hits.length) {
            sfx.correct();
            after(() => sfx.applause(1.4), 250);
            fx.confetti(110, ['#ff8a1f', '#ffc400', '#ffffff']);
            fx.stamp('BULLSEYE!', '#ff8a1f', hits.map(([pid]) => b.players[pid]?.name).join(' & '));
          } else if (n) sfx.reveal();
          else sfx.sadTrombone();
        }, t);
        break;
      }
      case 'wreveal': {
        const w = b.wedge;
        const cat = WEDGES[w.spin.to];
        if (w.winner) {
          sfx.correct();
          after(() => sfx.applause(1.2), 250);
          fx.confetti(100, [cat.color, '#ffffff', '#ffc400']);
          fx.stamp('WEDGE!', cat.color, b.units[w.winner]?.name || '');
        } else {
          sfx.wrong();
        }
        break;
      }
      case 'freveal': sfx.drumroll(1.2); break;
      case 'dreveal': {
        const d = b.doodle;
        if (count(d.guessed)) { sfx.reveal(); fx.confetti(70, [b.players[d.drawer]?.color || '#22c55e', '#ffffff']); }
        else sfx.sadTrombone();
        fx.stamp(String(d.reveal || '').toUpperCase(), '#22c55e', count(d.guessed) ? `${count(d.guessed)} got it!` : 'Nobody got it!');
        break;
      }
      // Emoji Charades
      case 'echoose': sfx.whoosh(); break;
      case 'eplay': sfx.ding(); break;
      case 'ereveal': {
        const e = b.emoji;
        if (count(e?.guessed)) { sfx.reveal(); fx.confetti(70, [b.players[e.drawer]?.color || '#f59e0b', '#ffffff']); }
        else sfx.sadTrombone();
        fx.stamp(String(e?.reveal || '').toUpperCase(), '#f59e0b', count(e?.guessed) ? `${count(e.guessed)} got it!` : 'Nobody got it!');
        break;
      }
      // Caption Clash
      case 'ccwrite': sfx.whoosh(); break;
      case 'ccvote': sfx.ding(); break;
      case 'ccreveal': {
        const c = b.cap;
        if (c?.winner === 'tie') sfx.stamp();
        else { sfx.correct(); fx.confetti(65, ['#ec4899', '#ffc400', '#ffffff']); }
        break;
      }
      // Two Buckets
      case 'bkq': sfx.open(); break;
      case 'bkreveal': {
        const won = Object.values(b.buckets?.unitPts || {}).some((r) => r.pts > 0);
        if (won) { sfx.correct(); fx.confetti(35, ['#14b8a6', '#ffc400', '#ffffff']); }
        else sfx.wrong();
        break;
      }
      // Bid & Name
      case 'aubid': sfx.whoosh(); break;
      case 'auplay': sfx.ding(); fx.stamp(`BID: ${b.auc?.bid || 0}!`, '#f97316', b.units[b.auc?.bidder]?.name || ''); break;
      case 'aureveal': {
        if (b.auc?.won) {
          sfx.correct();
          after(() => sfx.applause(1.2), 250);
          fx.confetti(90, ['#22c55e', '#ffc400', '#ffffff']);
          fx.stamp('DELIVERED!', '#22c55e', b.units[b.auc.bidder]?.name || '');
        } else {
          sfx.sadTrombone();
          fx.stamp('BUSTED!', '#ef4444', 'Bluff bonus for rivals!');
        }
        break;
      }
      case 'end':
        stopMusic();
        {
          // Places pop up one by one from the bottom, then a drum roll, then the winner's big moment.
          const groups = placeGroups(b);
          const win = revealAt(b);
          const winColor = b.units[b.results?.winners?.[0]]?.color;
          groups.slice(1).reverse().forEach((_, k) => after(() => sfx.stamp(), placeAt(k)));
          after(() => sfx.bigDrumroll((win - drumAt(b)) / 1000), drumAt(b));
          after(() => {
            sfx.crash();
            sfx.fanfare();
            fx.cannon(160, winColor ? [winColor, '#ffc400', '#ffffff'] : null);
            fx.confetti(200);
          }, win);
          after(() => fx.cannon(110), win + 1100);
          after(() => fx.confetti(140, winColor ? [winColor, '#ffc400', '#ffffff'] : null), win + 2200);
          after(() => sfx.applause(3), win + 400);
          (b.results?.awards || []).forEach((_, i) => after(() => sfx.ding(), AWARDS_AT(b) + i * AWARD_GAP));
          after(() => playMusic('lobby'), win + 4500);
        }
        wins = topWins();
        break;
    }
  }

  function stepEffects(a, b) {
    // Party Mix: the next game is picked, and the results of each mini game.
    if (b.mix && MIX_PHASES.includes(b.phase)) {
      const x = b.mix;
      if (b.phase === 'mchoose' && a.phase !== 'mchoose') sfx.whoosh();
      if (b.phase === 'mpick' && a.phase !== 'mpick' && x.mode) {
        sfx.drumroll(0.8);
        after(() => { sfx.fanfare(); fx.stamp(MODES[x.mode].name.toUpperCase(), MODES[x.mode].color, 'Next game!'); }, 800);
      }
      if (b.phase === 'mscore' && a.phase !== 'mscore') {
        const top = Object.keys(x.place).filter((u) => x.place[u] === 500).map((u) => b.units[u]?.name);
        if (top.length) { sfx.correct(); fx.stamp('GAME WON!', '#22c55e', top.join(' & ')); }
        else sfx.stamp();
      }
    }
    const ca = a.current, cb = b.current;
    // Brain Board
    if (b.phase === 'question' && cb?.open && !(ca?.open && a.phase === 'question')) sfx.open();
    if (cb && ca && cb.wrongs.length > ca.wrongs.length && b.phase === 'question') {
      sfx.wrong();
      const w = cb.wrongs[cb.wrongs.length - 1];
      fx.stamp('NOPE!', '#ff3b4f', `-${cb.value} ${b.units[w.uid]?.name || ''}`);
    }
    if (b.final && a.final) {
      if (count(b.final.bets) > count(a.final.bets) && b.phase === 'finalBet') sfx.bloop();
      if (count(b.final.answers) > count(a.final.answers)) sfx.bloop();
      if (b.phase === 'finalReveal' && b.final.revealIdx > a.final.revealIdx && b.final.revealIdx < b.final.order.length) {
        const uid = b.final.order[b.final.revealIdx];
        if (b.final.judged[uid]) { sfx.correct(); fx.confetti(70, [b.units[uid].color, '#ffc400']); }
        else sfx.wrong();
        if (b.final.revealIdx + 1 < b.final.order.length) after(() => sfx.drumroll(1.6), 1700);
      }
    }
    // Wedge Rush
    if (b.wedge && a.wedge && b.phase === 'wq' && count(b.wedge.answers) > count(a.wedge.answers)) sfx.bloop();
    // Fake Out
    if (b.fake && a.fake) {
      if (b.phase === 'lie' && count(b.fake.lies) > count(a.fake.lies)) sfx.bloop();
      if (b.phase === 'pick' && count(b.fake.picks) > count(a.fake.picks)) sfx.bloop();
      if (b.phase === 'freveal' && b.fake.step > a.fake.step && b.fake.step < b.fake.order.length) {
        const opt = b.fake.options.find((o) => o.id === b.fake.order[b.fake.step]);
        if (opt?.kind === 'truth') { sfx.correct(); after(() => sfx.applause(1), 200); fx.confetti(80, ['#22c55e', '#ffffff', '#ffc400']); }
        else { sfx.stamp(); after(() => sfx.wrong(), 150); }
      }
    }
    // Pin Drop
    if (b.pin && a.pin && b.phase === 'pguess' && a.phase === 'pguess') {
      if (count(b.pin.pins) > count(a.pin.pins)) sfx.bloop();
      if (b.pin.rush > a.pin.rush) after(() => sfx.rise(), 120);
      if (b.pin.hint && !a.pin.hint) sfx.reveal();
    }
    // Closest Call
    if (b.close && a.close && b.phase === 'cguess' && count(b.close.guesses) > count(a.close.guesses)) sfx.bloop();
    // Scribble Chain
    if (b.chain && a.chain) {
      if (['scwrite', 'scdraw', 'scdesc'].includes(b.phase) && count(b.chain.done) > count(a.chain.done)) sfx.bloop();
      if (b.phase === 'scshow' && a.phase === 'scshow' && b.chain.showStep > a.chain.showStep) sfx.reveal();
      if (b.phase === 'scvote' && b.chain.tallied && !a.chain.tallied) {
        const top = Math.max(0, ...Object.values(b.chain.gained));
        if (top) { sfx.correct(); fx.confetti(40, ['#a855f7', '#ffffff']); } else sfx.stamp();
      }
    }
    // Odd One Out
    if (b.odd && a.odd && ['oclue', 'ovote'].includes(b.phase) && (count(b.odd.clues) > count(a.odd.clues) || count(b.odd.votes) > count(a.odd.votes))) sfx.bloop();
    // Who Wrote That?
    if (b.who && a.who) {
      if (['wwrite', 'wguess'].includes(b.phase) && (count(b.who.answers) > count(a.who.answers) || count(b.who.guesses) > count(a.who.guesses))) sfx.bloop();
      if (b.phase === 'wguess' && a.phase === 'wguess' && b.who.idx !== a.who.idx) sfx.ding();
      if (b.phase === 'wshow' && a.phase === 'wshow' && b.who.idx !== a.who.idx) { clearPhaseTimers(); showWhoReveal(b); }
    }
    // Hot Take
    if (b.hot && a.hot && b.phase === 'hrate' && count(b.hot.votes) > count(a.hot.votes)) sfx.bloop();
    // Who Knows Who
    if (b.know && a.know && ['kwrite', 'kguess'].includes(b.phase) && (count(b.know.answers) > count(a.know.answers) || count(b.know.picks) > count(a.know.picks))) sfx.bloop();
    // Reflex Rumble
    if (b.reflex && a.reflex && b.phase === 'rgo' && count(b.reflex.results) > count(a.reflex.results)) sfx.bloop();
    // Memory Sketch
    if (b.sketch && a.sketch && b.phase === 'mdraw' && count(b.sketch.done) > count(a.sketch.done)) sfx.bloop();
    // Timeline
    if (b.line && a.line && b.phase === 'tguess' && count(b.line.orders) > count(a.line.orders)) sfx.bloop();
    // Doodle Dash
    if (b.doodle && a.doodle && b.phase === 'ddraw' && a.phase === 'ddraw') {
      if (count(b.doodle.guessed) > count(a.doodle.guessed)) sfx.correct();
      else if (b.doodle.feed.length && b.doodle.feed.at(-1)?.kind === 'close' && JSON.stringify(b.doodle.feed) !== JSON.stringify(a.doodle.feed)) sfx.bloop();
      if (b.doodle.hint !== a.doodle.hint) sfx.reveal();
    }
    // Emoji Charades
    if (b.emoji && a.emoji && b.phase === 'eplay' && a.phase === 'eplay') {
      if (b.emoji.emojis.length > a.emoji.emojis.length) sfx.pop();
      if (count(b.emoji.guessed) > count(a.emoji.guessed)) sfx.correct();
      else if (b.emoji.feed.length && b.emoji.feed.at(-1)?.kind === 'close' && JSON.stringify(b.emoji.feed) !== JSON.stringify(a.emoji.feed)) sfx.bloop();
      if (b.emoji.hint !== a.emoji.hint) sfx.reveal();
    }
    // Caption Clash
    if (b.cap && a.cap) {
      if (b.phase === 'ccwrite' && count(b.cap.written) > count(a.cap.written)) sfx.bloop();
      if (b.phase === 'ccvote' && count(b.cap.voted) > count(a.cap.voted)) sfx.bloop();
    }
    // Two Buckets
    if (b.buckets && a.buckets && b.phase === 'bkq' && count(b.buckets.locked) > count(a.buckets.locked)) sfx.bloop();
    // Bid & Name
    if (b.auc && a.auc) {
      if (b.phase === 'aubid' && b.auc.bid > a.auc.bid) sfx.pick();
      if (b.phase === 'auplay' && b.auc.found.length > a.auc.found.length) sfx.correct();
      else if (b.phase === 'auplay' && b.auc.lastMiss && b.auc.lastMiss.id !== a.auc.lastMiss?.id) sfx.wrong();
    }
  }

  function deadline() {
    if (!s) return null;
    switch (s.phase) {
      case 'question': return s.current?.open ? s.current.closeAt : null;
      case 'answer': return s.current?.answerUntil;
      case 'finalBet': return s.final?.betUntil;
      case 'finalQ': return s.final?.until;
      case 'teamdraw': return s.drawUntil;
      case 'wq': return s.wedge?.until;
      case 'lie': case 'pick': return s.fake?.until;
      case 'ddraw': return s.doodle?.until;
      case 'eplay': return s.emoji?.until;
      case 'ccwrite': case 'ccvote': return s.cap?.until;
      case 'bkq': return s.buckets?.until;
      case 'aubid': case 'auplay': return s.auc?.until;
      case 'pguess': return s.pin?.until;
      case 'cguess': return s.close?.until;
      case 'mchoose': return s.mix?.until;
      case 'scwrite': return s.chain?.until;
      case 'scdraw': return s.chain?.until;
      case 'scdesc': return s.chain?.until;
      case 'scvote': return s.chain?.tallied ? null : s.chain?.until;
      case 'oclue': return s.odd?.until;
      case 'ovote': return s.odd?.until;
      case 'oguess': return s.odd?.until;
      case 'wwrite': return s.who?.until;
      case 'wguess': return s.who?.until;
      case 'rready': return s.reflex?.readyUntil;
      case 'bjbet': case 'bjplay': return s.bj?.until;
      case 'mdraw': return s.sketch?.until;
      case 'tguess': return s.line?.until;
      case 'hrate': return s.hot?.until;
      case 'kwrite': case 'kguess': return s.know?.until;
      case 'xanswer': return s.peek?.until;
      case 'uanswer': return s.hum?.until;
      case 'janswer': return s.jokes?.until;
      case 'lclue': return s.ladder?.until;
      case 't5pick': return s.top5?.until;
      case 'hlq': return s.hilo?.until;
      case 'sdchoose': case 'sdbet': case 'sdq': case 'sdback': case 'sdfq': return s.sd?.until;
      default: return null;
    }
  }
  function countdownTicks() {
    const d = deadline();
    if (!d) { lastTick = null; return; }
    const left = Math.ceil((d - now) / 1000);
    if (left !== lastTick && left > 0 && left <= 5) left % 2 ? sfx.tick() : sfx.tock();
    if (left !== lastTick && left === 5 && lastTick !== null) lewisHurry(s);
    lastTick = left;
  }

  /* ---------- header buttons ---------- */

  function newRoom() {
    if (!s || s.phase === 'lobby' || s.phase === 'end' || window.confirm('Start a new room? The current game ends.')) openRoom(false);
  }
  function enableSound() {
    unlockAudio();
    soundOn = true;
    if (s) playMusic(SILENT.has(s.phase) ? null : MUSIC_FOR[s.phase] ?? 'lobby', true);
  }
  function toggleMusic() {
    music = !music;
    unlockAudio();
    setMusicEnabled(music);
    if (music && s) playMusic(SILENT.has(s.phase) ? null : MUSIC_FOR[s.phase] ?? 'lobby', true);
  }
  function toggleSfx() {
    muted = !muted;
    setMuted(muted);
    unlockAudio();
  }

  // Fullscreen for the big screen (TV / laptop). The browser lets this start only from a tap or click.
  const canFull = typeof document !== 'undefined' && !!document.fullscreenEnabled;
  let full = $state(typeof document !== 'undefined' && !!document.fullscreenElement);
  $effect(() => {
    const on = () => (full = !!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  });
  function toggleFull() {
    unlockAudio();
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  }

  // TV scale: the layout is made for a 1280×720 screen. Bigger screens (a 1080p TV is 1.5×,
  // a 4K TV 3×) zoom everything up evenly, so it fills the TV and looks the same everywhere.
  // Smaller screens stay at 1 and lib/fit.js shrinks what doesn't fit.
  $effect(() => {
    const root = document.documentElement;
    const set = () => {
      const z = Math.max(1, Math.min(innerWidth / 1280, innerHeight / 720));
      const zr = Math.round(z * 100) / 100;
      tv.z = zr;
      root.style.setProperty('--tvz', String(zr));
    };
    set();
    addEventListener('resize', set);
    return () => { removeEventListener('resize', set); root.style.removeProperty('--tvz'); tv.z = 1; };
  });

  const here = (pid) => isLocal || !!presence[pid];
  const game = $derived(s?.settings.sub || s?.settings.game); // Party Mix: the running mini game
  // Lobby has its own 3D module so switching games in the lobby doesn't remount the studio.
  const studioKey = $derived(s?.phase === 'lobby' ? 'lobby' : game);
  const studioOn = $derived(!!s && studio3d.on && !studio3d.failed && inStudio(game, s.phase) && !lost);
  const stage = $derived(!!s && (STAGE.has(s.phase) || studioOn));
  // Phases with their own player cards (scores included), so the score bar would show everyone twice.
  const OWN_CARDS = new Set(['lobby', 'end', 'teamdraw', 'intro', 'finalBet', 'finalQ', 'finalReveal']);
  const round = $derived(!!s && !OWN_CARDS.has(s.phase)); // score bar showing
  const showLewis = $derived(lewis.on && !!s); // Lewis is on screen
  // During play (rounds and the final) Lewis is smaller, and smaller still on short (laptop)
  // screens, so the question keeps its height (and the end screen its tall podium).
  // Lobby and intro give him the full corner.
  const compact = $derived(round || !!s?.phase.startsWith('final') || s?.phase === 'end');
  let winH = $state(1080);
  let stageH = $state(0);
  const lewisSize = $derived(compact ? (winH / tv.z < 900 ? 112 : 140) : 172);
  function onKeydown(e) {
    if (watching || !host || e.repeat) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A') return;
    if (e.code === 'Space') {
      if (s?.phase === 'intro' || (s?.wait && s.wait.phase === s.phase)) {
        e.preventDefault();
        host.advance();
      }
    } else if (e.code === 'KeyP') {
      if (s && !['lobby', 'end'].includes(s.phase)) {
        e.preventDefault();
        host.togglePause();
      }
    }
  }
  function confirmHome(e) {
    if (!watching && s && !['lobby', 'end'].includes(s.phase)) {
      if (!window.confirm('Leave this game and return home?')) e.preventDefault();
    }
  }
</script>

<svelte:window bind:innerHeight={winH} onkeydown={onKeydown} />

<div class="screen" class:stage class:studio={studioOn} class:lobby-studio={studioOn && s?.phase === 'lobby'}>
  {#if studioOn}
    {#key studioKey}<Studio3D game={studioKey} {s} {avatars} {now} />{/key}
  {:else}
    <Backdrop {stage} />
  {/if}
  <FxLayer />
  <TransitionLayer {s} />

  <header>
    <a href="#/" class="home" aria-label="Home" onclick={confirmHome}><Logo size={0.5} /></a>
    {#if s}
      <span class="sticker code">Room <b>{s.code}</b></span>
      {#if watching}<span class="pill mode">👀 Watching</span>{/if}
      <CrowdChip {s} />
    {/if}
    <div class="right">
      {#if !soundOn}
        <button class="btn sun small" onclick={enableSound}>🔊 Turn on sound</button>
      {/if}
      {#if !watching && s && !['lobby', 'end'].includes(s.phase)}
        <button class="icon-btn" onclick={() => host?.togglePause()} aria-label={s.pausedAt ? 'Resume game' : 'Pause game'} title={s.pausedAt ? 'Resume (P)' : 'Pause (P)'}>{s.pausedAt ? '▶️' : '⏸️'}</button>
      {/if}
      <HostMenu {music} {muted} {full} {canFull} {watching} inGame={!!s && !['lobby', 'end'].includes(s.phase)}
        onMusic={toggleMusic} onSfx={toggleSfx} onFull={toggleFull} onNewRoom={newRoom}
        onLobby={() => { if (window.confirm('Return everyone to the lobby? The current game ends.')) host?.forceLobby(); }} />
    </div>
  </header>

  <!-- --stageh = the height left for the game between the header and the dock, for screens that size to it. -->
  <div class="fit-box" class:wiping={wipe.hide} use:fit={{ min: 0.45 }} bind:clientHeight={stageH} style:--stageh={stageH ? `${stageH}px` : null}><div class="fit-in">
  {#key hostScene(s)}<div class="scene" in:sceneIn>
  {#if lost}
    <div class="center"><div class="lost"><h2>No room {cleanCode(watch)} right now</h2><p class="muted">Check the code on the big screen. This page updates by itself once the room is open.</p><a class="btn" href="#/">Home</a></div></div>
  {:else if !s}
    <div class="center"><h2>{watching ? 'Connecting to the big screen…' : 'Opening room…'}</h2></div>
  {:else if s.phase === 'lobby' && studioOn}
    <LobbyOverlay {s} {qr} {url} {wins} {here} {watching} onKick={!watching ? (pid) => host?.kick(pid) : null} onPassVip={!watching ? (pid) => host?.passVip(pid) : null} />
  {:else if s.phase === 'lobby'}
    <LobbyView {s} {avatars} {qr} {url} {wins} {here} {watching} onKick={!watching ? (pid) => host?.kick(pid) : null} onPassVip={!watching ? (pid) => host?.passVip(pid) : null} />
  {:else if s.phase === 'teamdraw'}
    <TeamDrawView {s} {avatars} {now} />
  {:else if s.phase === 'intro'}
    <IntroView {s} {now} />
  {:else if s.phase === 'end' && s.results}
    <EndView {s} {avatars} {db} />
  {:else if game === 'board' && studioOn}
    <BoardOverlay {s} />
  {:else if game === 'board'}
    <BoardStage {s} {avatars} {now} />
  {:else if game === 'wedge' && studioOn}
    <WedgeOverlay {s} {now} />
  {:else if game === 'wedge'}
    <WedgeStage {s} {avatars} {now} />
  {:else if game === 'fakeout'}
    <FakeStage {s} {avatars} {now} />
  {:else if game === 'doodle'}
    <DoodleStage {s} {avatars} {now} {db} />
  {:else if game === 'pindrop'}
    <PinStage {s} {avatars} {now} />
  {:else if game === 'sketch'}
    <SketchStage {s} {avatars} {now} {db} />
  {:else if game === 'reflex'}
    <ReflexStage {s} {avatars} {now} />
  {:else if game === 'whowrote'}
    <WhoStage {s} {avatars} {now} />
  {:else if game === 'oddone'}
    <OddStage {s} {avatars} {now} />
  {:else if game === 'scribble'}
    <ScribbleStage {s} {avatars} {now} {db} />
  {:else if game === 'mix'}
    <MixStage {s} {avatars} {now} />
  {:else if game === 'closest' && studioOn}
    <ClosestOverlay {s} />
  {:else if game === 'closest'}
    <ClosestStage {s} {avatars} {now} />
  {:else if game === 'timeline'}
    <TimelineStage {s} {avatars} {now} />
  {:else if game === 'hottake'}
    <HotStage {s} {avatars} {now} />
  {:else if game === 'peek'}
    <PeekStage {s} {avatars} {now} />
  {:else if game === 'hum'}
    <HumStage {s} {avatars} {now} />
  {:else if game === 'know'}
    <KnowStage {s} {avatars} {now} />
  {:else if game === 'jokes'}
    <JokesStage {s} {avatars} {now} />
  {:else if game === 'blackjack'}
    <BlackjackStage {s} {avatars} {now} />
  {:else if game === 'ladder'}
    <LadderStage {s} {avatars} {now} />
  {:else if game === 'top5'}
    <Top5Stage {s} {avatars} {now} />
  {:else if game === 'hilo'}
    <HiloStage {s} {avatars} {now} />
  {:else if game === 'showdown' && studioOn}
    <ShowdownOverlay {s} {now} />
  {:else if game === 'showdown'}
    <ShowdownStage {s} {avatars} {now} />
  {:else if game === 'emoji'}
    <EmojiStage {s} {avatars} {now} />
  {:else if game === 'caption'}
    <CaptionStage {s} {avatars} {now} />
  {:else if game === 'buckets'}
    <BucketsStage {s} {avatars} {now} />
  {:else if game === 'auction'}
    <AuctionStage {s} {avatars} {now} />
  {/if}
  </div>{/key}
  </div></div>

  <!-- Bottom dock: Lewis has his own corner, the scores (or footer) sit in the middle,
       so neither ever covers the game above. -->
  {#if studioOn}
    <!-- In the studio Lewis stands at his desk in 3D; his bubble hangs beside his head. -->
    {#if showLewis && lewis.speaking && studio3d.anchor}
      {#key lewis.text}
        {#if studio3d.anchor.off}<div class="says studio-says corner">{lewis.text}</div>
        {:else if studio3d.anchor.beside}<div class="says studio-says beside" style:left="{studio3d.anchor.x}px" style:top="{studio3d.anchor.y}px">{lewis.text}</div>
        {:else}<div class="says studio-says" style:left="{studio3d.anchor.x - 90}px" style:top="{studio3d.anchor.y}px">{lewis.text}</div>{/if}
      {/key}
    {/if}
  {:else}
  <div class="dock" class:host={showLewis} class:round class:compact>
    {#if showLewis}
      <div class="presenter" class:quiet={!lewis.speaking}>
        <Lewis level={lewis.level} talking={lewis.speaking} size={lewisSize} />
      </div>
    {/if}
    <div class="mid">
      {#if round}
        <ScoreBar {s} {avatars} {here} />
      {:else if !(showLewis && lewis.speaking)}
        <footer class="footer">a {DEVELOPER} game</footer>
      {/if}
    </div>
    <!-- His subtitle is always a speech bubble right beside him. -->
    {#if showLewis && lewis.speaking}
      {#key lewis.text}<div class="says">{lewis.text}</div>{/key}
    {/if}
  </div>
  {/if}

  {#if s?.pausedAt}
    <div class="pause-overlay" role="status">
      <div class="pause-card card pop-in">
        <div class="bigemoji">⏸️</div>
        <h1>Game Paused</h1>
        <p class="muted">Timers are frozen.</p>
        {#if !watching}
          <div class="pause-actions">
            <button class="btn green big" onclick={() => host?.togglePause()}>▶ Resume (P)</button>
            <button class="btn ghost" onclick={() => { if (window.confirm('Return everyone to the lobby?')) host?.forceLobby(); }}>🏠 Return to lobby</button>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .screen { zoom: var(--tvz); height: calc(100 * var(--vh)); height: calc(100 * var(--dvh)); display: flex; flex-direction: column; position: relative; overflow: hidden; }

  /* Game-show stage for questions and rounds */
  .screen.stage { color: #fff; }
  .scene { flex: 1 0 auto; display: flex; flex-direction: column; }

  header { display: flex; align-items: center; gap: 0.9rem; padding: 1rem 1.5rem 0.6rem; position: relative; z-index: 2; flex-wrap: wrap; }
  .fit-box { position: relative; z-index: 1; }
  .home { text-decoration: none; margin-right: 0.4rem; }
  .code { font-size: 1.2rem; }
  .code b { color: var(--red); letter-spacing: 0.14em; }
  .right { margin-left: auto; display: flex; gap: 0.55rem; align-items: center; }
  .center { flex: 1; display: grid; place-items: center; }
  .lost { text-align: center; display: grid; gap: 0.8rem; justify-items: center; }
  .fit-box.wiping { visibility: hidden; }
  .fit-box { overflow: hidden; } /* nobody scrolls a TV: content is zoomed to fit instead */
  .stage .pill { background: rgba(255, 255, 255, 0.12); color: #fff; box-shadow: none; }
  .stage header .mode, .stage header :global(.crowd) { display: none; }
  .lobby-studio header :global(.crowd) { display: inline-flex; }
  .stage header .icon-btn { opacity: 0.3; transition: opacity 0.3s; }
  .lobby-studio header .icon-btn { opacity: 0.9; }
  .stage header .right:hover .icon-btn, .stage header .icon-btn:focus-visible, .stage header :global(.menu.open .icon-btn) { opacity: 1; }
  .stage header .code { font-size: 1rem; background: none; color: rgba(255, 255, 255, 0.55); box-shadow: none; transform: none; padding: 0; }
  .stage header .code b { color: rgba(255, 255, 255, 0.8); }
  .lobby-studio header .code {
    background: rgba(22, 10, 62, 0.82); color: rgba(255, 255, 255, 0.9);
    padding: 0.22rem 0.78rem; border-radius: 999px; border: 1px solid rgba(255, 255, 255, 0.24);
    backdrop-filter: blur(6px);
  }
  .lobby-studio header .code b { color: #ffd23f; }
  .stage header .home { opacity: 0.6; }
  .stage .footer { color: rgba(255, 255, 255, 0.6); }

  /* Bottom dock: [Lewis] [scores / subtitle / footer] [same width spacer], so the middle stays centred. */
  .dock {
    --lw: 0px;
    position: relative; z-index: 5; flex: none;
    display: grid; grid-template-columns: var(--lw) 1fr var(--lw); align-items: end;
    padding: 0 14px;
  }
  .dock.host { --lw: 184px; }
  .dock.host.compact { --lw: 152px; }
  .mid { grid-column: 2; min-width: 0; display: flex; justify-content: center; align-items: end; min-height: 2.6rem; }
  .dock.host .mid { min-height: 180px; }
  .dock.host.compact .mid { min-height: 0; }
  .presenter {
    grid-column: 1; grid-row: 1; padding-bottom: 8px; pointer-events: none;
    transition: transform 0.35s cubic-bezier(0.2, 1.4, 0.4, 1), opacity 0.3s;
    transform-origin: bottom left;
  }
  .presenter.quiet { transform: scale(0.9); opacity: 0.92; }
  /* The bubble sits just right of Lewis at mouth height, its tail pointing at him. */
  .says {
    position: absolute; left: calc(var(--lw) + 6px); bottom: 70px; z-index: 6;
    max-width: min(620px, calc(52 * var(--vw)));
    background: #fff; color: var(--paper-ink); font-weight: 700;
    border-radius: 22px 22px 22px 6px; padding: 0.7rem 1.2rem;
    font-size: 1.3rem; line-height: 1.3; box-shadow: var(--lift);
    animation: says-in 0.3s cubic-bezier(0.2, 1.6, 0.4, 1) both; transform-origin: bottom left;
  }
  .says::before {
    content: ''; position: absolute; left: -12px; bottom: 6px; width: 22px; height: 18px;
    background: #fff; clip-path: polygon(100% 0, 0 100%, 100% 70%);
  }
  /* With the score cards showing, the bubble floats above them (they are ~95px tall). */
  .round .says { bottom: 108px; font-size: 1.2rem; max-width: min(520px, calc(42 * var(--vw))); }
  /* Studio: hangs just above the 3D Lewis's hat, its tail pointing down at him */
  .says.studio-says {
    bottom: auto; transform: translateY(-100%); animation-name: says-in-up; transform-origin: 90px 100%;
    max-width: 290px; font-size: 1.15rem; border-radius: 22px;
  }
  .says.studio-says::before { left: 78px; bottom: -14px; width: 24px; height: 16px; clip-path: polygon(0 0, 100% 0, 30% 100%); }
  /* Lewis is out of the shot (close-up): his bubble sits in the bottom corner */
  .says.studio-says.corner { left: 18px; top: auto; bottom: 18px; transform: none; animation-name: says-in; transform-origin: 0 100%; }
  .says.studio-says.corner::before { display: none; }
  /* The booth stage: he stands in the middle, so it opens to his right */
  .says.studio-says.beside { transform: translateY(-50%); animation-name: says-in-beside; transform-origin: 0 50%; max-width: 270px; font-size: 1.1rem; }
  .says.studio-says.beside::before { left: -14px; bottom: calc(50% - 9px); width: 18px; height: 18px; clip-path: polygon(100% 0, 0 50%, 100% 100%); }
  @keyframes says-in-beside { from { transform: translateY(-50%) scale(0.6); opacity: 0; } }
  @keyframes says-in { from { transform: scale(0.6); opacity: 0; } }
  @keyframes says-in-up { from { transform: translateY(-100%) scale(0.6); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .says { animation: none; } }

  .pause-overlay {
    position: absolute; inset: 0; z-index: 40;
    background: rgba(15, 8, 42, 0.72); backdrop-filter: blur(6px);
    display: flex; align-items: center; justify-content: center; padding: 2rem;
  }
  .pause-card {
    display: flex; flex-direction: column; align-items: center; gap: 0.8rem;
    padding: 2rem 2.6rem; text-align: center; max-width: 460px; width: 100%;
  }
  .pause-card h1 { margin: 0; font-size: 2.6rem; }
  .pause-card p { margin: 0; font-size: 1.15rem; }
  .pause-actions { display: flex; gap: 0.8rem; flex-wrap: wrap; justify-content: center; margin-top: 0.4rem; }
</style>
