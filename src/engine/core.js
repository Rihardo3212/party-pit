// Game engine core. Runs only on the big screen.
// Phones push inputs to rooms/CODE/inputs, the engine updates rooms/CODE/state,
// and every screen draws itself from that state.
//
// The core handles the lobby, teams, team drawing, reactions and the end screen.
// Everything in between belongs to the chosen game mode (see ./board.js etc.).
//
// A "unit" is whoever scores: a single player (solo) or a team.
// Solo: unit id = player id. Teams: unit id = "team-red" etc.

import { PLAYER_COLORS, MAX_SOLO, MAX_PLAYERS, TEAMS, TEAM_KEYS, REACTIONS } from '../lib/room.js';
const MAX_AUDIENCE = 40;
import { MODES, PACE, MIX_GROUP_IDS } from '../lib/modes.js';
import { addWin } from '../lib/wins.js';
import { pickAwards } from '../lib/awards.js';
import { shuffle } from './util.js';
import { diffState } from './statediff.js';
import board from './board.js';
import wedge from './wedge.js';
import fakeout from './fakeout.js';
import doodle from './doodle.js';
import pindrop from './pindrop.js';
import closest from './closest.js';
import mix, { setEngines } from './mix.js';
import scribble from './scribble.js';
import oddone from './oddone.js';
import whowrote from './whowrote.js';
import reflex from './reflex.js';
import sketch from './sketch.js';
import timeline from './timeline.js';
import hottake from './hottake.js';
import peek from './peek.js';
import hum from './hum.js';
import know from './know.js';
import blackjack from './blackjack.js';
import jokes, { MAX_PACK, MAX_Q, MAX_A } from './jokes.js';

import ladder from './ladder.js';
import top5 from './top5.js';
import hilo from './hilo.js';
import showdown from './showdown.js';
import emoji from './emoji.js';
import caption from './caption.js';
import buckets from './buckets.js';
import auction from './auction.js';

export const ENGINES = { board, wedge, fakeout, doodle, pindrop, closest, timeline, mix, scribble, oddone, whowrote, reflex, sketch, hottake, peek, hum, know, jokes,
  blackjack, ladder, top5, hilo, showdown, emoji, caption, buckets, auction };
setEngines(ENGINES);
// 'teamdraw' phase: the teams are shown as group shots of their characters (no drawing any more).
export const TEAM_DRAW_TIME = 12000;
export const INTRO_TIME = 14000; // how-to-play screen before each game
// Database writes: at most one per SAVE_GAP ms. A burst of saves (8 phones answering) becomes one write.
const SAVE_GAP = 100;
// Result screens wait for the VIP's Next tap, but move on by themselves after this long.
export const WAIT_MAX = { normal: 60000, relaxed: 90000 };
// Old rooms: each room is listed under the day it was last used (roomDays/DAY/CODE).
// A day's list can only be read once that day ended over a day ago (see database.rules.json),
// so a new room deletes rooms that are at least a day old and have nobody connected.
const DAY = 24 * 3600 * 1000;
const CLEAN_DAYS = 14; // how many past days a new room looks back
export const VIP_GRACE_MS = 12000; // auto-promote a connected player if the VIP is offline this long
const TIME_KEYS = new Set([
  'until', 'startAt', 'openAt', 'closeAt', 'answerUntil', 'betUntil',
  'revealUntil', 'nextAt', 'hintAt', 'lookUntil', 'readyUntil',
  'clueAt', 'revealAt', 'pickUntil', 'drawUntil', 'introUntil', 'at', 'from'
]);

function shiftTimestamps(obj, delta) {
  if (!obj || typeof obj !== 'object' || !delta) return;
  for (const [k, v] of Object.entries(obj)) {
    if (TIME_KEYS.has(k) && typeof v === 'number' && v > 1e12) obj[k] = v + delta;
    else if (v && typeof v === 'object') shiftTimestamps(v, delta);
  }
}

/* ---------- helpers shared with the UI ---------- */

export function normalize(s) {
  if (!s) return s;
  s.players = s.players || {};
  s.order = s.order || [];
  s.settings = { game: 'board', length: 'quick', pace: 'normal', ...(s.settings || {}) };
  const validGroups = Array.isArray(s.settings.mixGroups)
    ? s.settings.mixGroups.filter((g, i, a) => MIX_GROUP_IDS.includes(g) && a.indexOf(g) === i)
    : [];
  s.settings.mixGroups = validGroups.length ? validGroups : [...MIX_GROUP_IDS];
  s.units = s.units || {};
  s.unitOrder = s.unitOrder || [];
  s.teamReady = s.teamReady || {};
  s.pscore = s.pscore || {}; // points per player this game (social modes show them)
  s.stats = s.stats || {}; // award stats this game: { key: { who: value } }
  s.streak = s.streak || {}; // right answers in a row per unit (trivia modes): { unitId: n }
  s.pack = s.pack || {}; // Inside Jokes questions written in the lobby: { id: { q, a, by } }
  // This room's night so far: games played and games won per player (a team win counts for each member).
  s.night = { games: 0, ...(s.night || {}) };
  s.night.wins = s.night.wins || {};
  s.audience = s.audience || {}; // watchers (late joiners or "Just watch"): { id: { name, fan } }
  for (const a of Object.values(s.audience)) a.fan = a.fan ?? null;
  for (const k of ['vip', 'turn', 'results', 'drawUntil', 'introUntil', 'wait', 'pausedAt']) s[k] = s[k] ?? null;
  s.teamMode = !!s.teamMode;
  for (const u of Object.values(s.units)) {
    u.members = u.members || [];
    u.wedges = u.wedges || {};
  }
  if (s.results) {
    s.results.ranked = s.results.ranked || [];
    s.results.winners = s.results.winners || [];
    s.results.awards = s.results.awards || [];
    s.results.places = s.results.places || {};
  }
  for (const e of Object.values(ENGINES)) e.normalize(s);
  return s;
}

export const unitOf = (s, pid) => s.players[pid]?.unit || null;

export function newLobbyState(code) {
  return normalize({
    code,
    phase: 'lobby',
    vip: null,
    settings: { game: 'board', length: 'quick', pace: 'normal', mixGroups: [...MIX_GROUP_IDS] },
    players: {},
    order: [],
    teamMode: false,
    units: {},
    unitOrder: [],
    teamReady: {},
    drawUntil: null,
    turn: null,
    results: null,
    pausedAt: null,
    game: 0
  });
}

/* ---------- the engine ---------- */

export class GameHost {
  constructor(db, code, { onChange, onReact, allowTiny = false }) {
    this.db = db;
    this.code = code;
    this.onChange = onChange;
    this.onReact = onReact || (() => {});
    this.allowTiny = allowTiny;
    this.state = null;
    this.presence = {};
    this.lastReact = {};
    this.unsubs = [];
    this.busy = false;
    this.mem = {}; // per-mode scratch space that doesn't need saving
    this.pack = {}; // Inside Jokes host-only pack { [id]: { q, a, by } }
    this.written = null; // the state as last written (flattened, see statediff.js)
    this.writing = null; // promise of the next database write
    this.lastWrite = 0;
    this.reactCount = 0;
    this.vipOffAt = null;
  }

  setPrivate(pid, data) {
    if (!pid || !data) return;
    return this.db.update(this.path(`private/${pid}`), data);
  }

  clearPrivate() {
    return this.db.remove(this.path('private'));
  }

  syncPackPrivate(pid) {
    if (!pid) return;
    const items = Object.entries(this.pack)
      .filter(([, x]) => x.by === pid)
      .map(([id, x]) => ({ id, q: x.q, a: x.a }));
    return this.setPrivate(pid, { pack: items.length ? items : null });
  }

  syncAllPackPrivate() {
    const authors = new Set(Object.values(this.pack).map((x) => x.by));
    for (const pid of authors) this.syncPackPrivate(pid);
  }

  path(p) { return `rooms/${this.code}/${p}`; }
  now() { return this.db.now(); }
  isHere(pid) { return !!this.presence[pid]; }
  unitHere(uid) { return (this.state.units[uid]?.members || []).some((p) => this.isHere(p)); }
  unitOf(pid) { return unitOf(this.state, pid); }
  // Players in the game who are still connected.
  playersHere() { return this.state.order.filter((p) => this.state.players[p]?.unit && this.isHere(p)); }

  // Give points to one player. They count for the player's unit (themselves, or their team).
  // gained: optional map that collects this round's points per player.
  award(pid, pts, gained) {
    const s = this.state;
    const uid = this.unitOf(pid);
    if (!uid || !s.units[uid] || !pts) return;
    s.units[uid].score += pts;
    s.pscore[pid] = (s.pscore[pid] || 0) + pts;
    if (gained) gained[pid] = (gained[pid] || 0) + pts;
  }

  // "Best of team": everyone plays, each unit scores its best player's points.
  // byPlayer: { pid: points }. Returns { unitId: { pts, by } } and adds the points.
  awardBest(byPlayer, gained) {
    const best = {};
    for (const [pid, pts] of Object.entries(byPlayer)) {
      const uid = this.unitOf(pid);
      if (uid && (!best[uid] || pts > best[uid].pts)) best[uid] = { pts, by: pid };
    }
    for (const [uid, b] of Object.entries(best)) {
      if (!b.pts) continue;
      this.state.units[uid].score += b.pts;
      this.state.pscore[b.by] = (this.state.pscore[b.by] || 0) + b.pts;
      if (gained) gained[uid] = (gained[uid] || 0) + b.pts;
    }
    return best;
  }

  // "Team average": everyone plays, each unit gets the average of its players' points, rounded to 10.
  // results: { pid: { pts, right } } for the players who answered. Players who neither answered nor
  // are still here don't count. Returns { unitId: { pts, right } } (right = most of the unit was right)
  // without adding anything: the engine adds the points (and any streak bonus) itself.
  unitAverages(results) {
    const s = this.state;
    const by = {};
    for (const pid of Object.keys(s.players)) {
      const uid = this.unitOf(pid);
      const r = results[pid];
      if (!uid || !s.units[uid] || (!r && !this.isHere(pid))) continue;
      (by[uid] = by[uid] || []).push(r || { pts: 0, right: false });
    }
    const out = {};
    for (const [uid, list] of Object.entries(by)) {
      const hits = list.filter((r) => r.right).length;
      out[uid] = { pts: Math.round(list.reduce((a, r) => a + (r.pts || 0), 0) / list.length / 10) * 10, right: hits > 0 && hits * 2 >= list.length };
    }
    return out;
  }

  // Award stats (see lib/awards.js). who = player id or unit id.
  stat(who, key, n = 1) {
    if (!who || !n) return;
    const st = (this.state.stats[key] = this.state.stats[key] || {});
    st[who] = (st[who] || 0) + n;
  }
  // Keeps the lowest value, e.g. the fastest buzz in ms.
  statMin(who, key, v) {
    if (!who || typeof v !== 'number' || !isFinite(v)) return;
    const st = (this.state.stats[key] = this.state.stats[key] || {});
    st[who] = Math.min(st[who] ?? Infinity, Math.max(0, Math.round(v)));
  }
  // Keeps the highest value, e.g. the longest streak.
  statMax(who, key, v) {
    if (!who || typeof v !== 'number' || !isFinite(v)) return;
    const st = (this.state.stats[key] = this.state.stats[key] || {});
    st[who] = Math.max(st[who] ?? 0, Math.round(v));
  }

  // Right answers in a row, per unit. right: true / false. Returns the streak bonus for this answer:
  // from the `from`-th right answer in a row on, `step` more each time (up to `cap`).
  streak(uid, right, { step = 100, from = 3, cap = 300 } = {}) {
    if (!uid) return 0;
    const st = this.state.streak;
    st[uid] = right ? (st[uid] || 0) + 1 : 0;
    if (!right) { delete st[uid]; return 0; }
    this.statMax(uid, 'streak', st[uid]);
    return st[uid] >= from ? Math.min(cap, step * (st[uid] - from + 1)) : 0;
  }

  // One point for whoever had the top value this round (all of them on a tie). byWho: { who: number }.
  statTop(byWho, key, low = false) {
    const vals = Object.values(byWho).filter((v) => typeof v === 'number');
    if (!vals.length) return;
    const top = low ? Math.min(...vals) : Math.max(...vals);
    if (!low && top <= 0) return;
    for (const [who, v] of Object.entries(byWho)) if (v === top) this.stat(who, key);
  }

  // Answer timers stretched by the pace the VIP picked in the lobby (Quick / Normal / Relaxed).
  pace(ms) { return Math.round(ms * (PACE[this.state.settings.pace]?.x || 1)); }

  // A result screen that would end at `at`: true once the game may move on.
  // Quick pace moves on at `at` (or earlier on the VIP's Next tap). Normal / Relaxed wait for the
  // VIP's Next tap (WAIT_MAX at most). Engines call this from tick() while the result is shown.
  resultDone(at) {
    const s = this.state;
    const now = this.now();
    if (!s.wait || s.wait.at !== at || s.wait.phase !== s.phase) {
      s.wait = { at, phase: s.phase, from: now, next: false };
      this.save();
      return false;
    }
    if (s.wait.next) return true;
    const pace = s.settings.pace;
    if (!WAIT_MAX[pace]) return now >= at;
    return now >= Math.max(at, s.wait.from + WAIT_MAX[pace]);
  }

  get engine() { return ENGINES[this.state?.settings.game] || board; }

  async start(resume) {
    const saved = resume ? await this.db.get(this.path('state')) : null;
    this.state = normalize(saved) || newLobbyState(this.code);
    if (!saved) {
      if (this.db.uid) await this.db.set(this.path('hostUid'), this.db.uid);
      await this.db.set(this.path('updatedAt'), this.db.serverTime());
      for (const p of ['inputs', 'avatars', 'private', 'hostSecret', 'doodle', 'sketch', 'chain', 'reacts']) await this.db.remove(this.path(p));
    } else {
      if (this.db.uid) await this.db.set(this.path('hostUid'), this.db.uid).catch(() => {});
      await this.db.set(this.path('updatedAt'), this.db.serverTime()).catch(() => {});
    }
    this.written = null; // first write sends the whole state
    await this.save();
    this.cleanOldRooms();
    this.unsubs.push(this.db.onValue(this.path('presence'), (p) => {
      this.presence = p || {};
      this.onChange(this.state, this.presence);
    }));
    this.unsubs.push(this.db.onChildAdded(this.path('inputs'), (key, input) => {
      this.db.remove(this.path(`inputs/${key}`));
      if (input) this.handle(input);
    }));
    this.ticker = setInterval(() => this.tick(), 200);
  }

  stop() {
    clearInterval(this.ticker);
    this.flushWrite();
    this.engine?.stop?.(this);
    this.unsubs.forEach((u) => u && u());
  }

  // The host screen updates at once; the database write is batched (see SAVE_GAP).
  save() {
    this.onChange(this.state, this.presence);
    if (!this.writing) {
      this.writing = new Promise((resolve) => (this.resolveWrite = resolve));
      const wait = this.lastWrite + SAVE_GAP - Date.now();
      // No wait: write right after the current input is handled (a microtask, so a background tab
      // doesn't slow it down). Otherwise wait for the gap to pass.
      if (wait <= 0) queueMicrotask(() => this.flushWrite());
      else this.writeTimer = setTimeout(() => this.flushWrite(), wait);
    }
    return this.writing;
  }

  flushWrite() {
    if (!this.writing) return;
    clearTimeout(this.writeTimer);
    const resolve = this.resolveWrite;
    this.writing = null;
    this.lastWrite = Date.now();
    resolve(this.write());
  }

  // Sends only what changed since the last write (the whole state the first time).
  async write() {
    const { flat, patch } = diffState(this.written, this.state);
    if (patch && !Object.keys(patch).length) return;
    this.written = flat;
    try {
      if (patch) await this.db.update(this.path('state'), patch);
      else await this.db.set(this.path('state'), JSON.parse(JSON.stringify(this.state)));
    } catch (e) {
      console.warn('state write failed, the next one sends everything', e);
      this.written = null;
    }
  }

  // Lists this room under today (so it is cleaned up later, not while in use).
  markUsed() {
    const day = Math.floor(this.now() / DAY);
    return this.db.update(`roomDays/${day}`, { end: (day + 1) * DAY, [this.code]: true });
  }

  // Deletes rooms from past days that nobody is connected to any more.
  async cleanOldRooms() {
    try {
      await this.markUsed();
      const today = Math.floor(this.now() / DAY);
      await Promise.all(Array.from({ length: CLEAN_DAYS }, (_, i) => this.cleanDay(today - 2 - i)));
    } catch (e) {
      console.warn('old room cleanup skipped', e);
    }
  }

  async cleanDay(day) {
    const list = await this.db.get(`roomDays/${day}`);
    if (!list) return;
    for (const code of Object.keys(list)) {
      if (code === 'end' || code === this.code) continue;
      const here = await this.db.get(`rooms/${code}/presence`);
      if (here && Object.keys(here).length) continue; // still being played: keep it
      await this.db.remove(`rooms/${code}`);
    }
    await this.db.remove(`roomDays/${day}`);
  }

  handle(input) {
    const s = this.state;
    const from = input.from;
    const p = s.players[from];
    const isVip = from === s.vip;
    if (s.pausedAt && !['react', 'join', 'leave', 'watch', 'cheer'].includes(input.type)) return;

    switch (input.type) {
      case 'join': {
        const name = String(input.name || '').trim().slice(0, 14);
        if (!name) return;
        if (p) { p.name = name; break; }
        // Too late or too full to play: you join the audience instead.
        if (s.phase !== 'lobby' || s.order.length >= MAX_PLAYERS) { this.addWatcher(from, name); break; }
        delete s.audience[from];
        const used = s.order.map((id) => s.players[id].color);
        s.players[from] = {
          name,
          color: PLAYER_COLORS.find((c) => !used.includes(c)) || PLAYER_COLORS[s.order.length % PLAYER_COLORS.length],
          ready: false,
          team: null,
          unit: null
        };
        s.order.push(from);
        if (!s.vip) s.vip = from;
        break;
      }
      case 'leave':
        if (s.audience[from]) { delete s.audience[from]; break; }
        if (!p || s.phase !== 'lobby') return;
        this.removePlayer(from);
        break;
      case 'watch': {
        // "Just watch": a player in the lobby (or anyone new) moves to the audience.
        if (p) {
          if (s.phase !== 'lobby') return;
          this.removePlayer(from);
        }
        this.addWatcher(from, String(input.name || p?.name || '').trim().slice(0, 14) || 'Fan');
        break;
      }
      case 'cheer': {
        // The audience backs one player (fans count for the Crowd Favourite award).
        const a = s.audience[from];
        if (!a || !s.players[input.pid]) return;
        a.fan = input.pid;
        break;
      }
      case 'avatarDone':
        if (!p) return;
        p.ready = true;
        break;
      case 'pickTeam':
        if (!p || s.phase !== 'lobby' || !TEAMS[input.team]) return;
        p.team = input.team;
        break;
      case 'settings': {
        if (!isVip || s.phase !== 'lobby') return;
        if (input.game && MODES[input.game] && input.game !== s.settings.game) {
          s.settings.game = input.game;
          if (!MODES[input.game].lengths[s.settings.length] || MODES[input.game].lengths[s.settings.length].hidden && !this.allowTiny) {
            s.settings.length = 'quick';
          }
        }
        const len = MODES[s.settings.game].lengths[input.length];
        if (len && (!len.hidden || this.allowTiny)) s.settings.length = input.length;
        if (Array.isArray(input.mixGroups)) {
          const groups = input.mixGroups.filter((g, i, a) => MIX_GROUP_IDS.includes(g) && a.indexOf(g) === i);
          if (groups.length) s.settings.mixGroups = groups;
        }
        // The pace picker was removed (user's choice): phones never send a pace, so any settings change
        // puts it back to normal. The bots still send one to test the other paces.
        s.settings.pace = PACE[input.pace] ? input.pace : 'normal';
        break;
      }
      case 'packAdd': {
        // Inside Jokes: anyone in the lobby can add a question and its answer.
        const q = String(input.q || '').trim().slice(0, MAX_Q);
        const a = String(input.a || '').trim().slice(0, MAX_A);
        if (!p || s.phase !== 'lobby' || !q || !a || Object.keys(s.pack).length >= MAX_PACK) return;
        const id = `j${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
        this.pack[id] = { q, a, by: from };
        s.pack[id] = true;
        this.syncPackPrivate(from);
        break;
      }
      case 'packDel': {
        const x = this.pack[input.id] || (typeof s.pack[input.id] === 'object' ? s.pack[input.id] : null);
        if (!x || s.phase !== 'lobby' || (x.by !== from && !isVip)) return;
        delete this.pack[input.id];
        delete s.pack[input.id];
        this.syncPackPrivate(x.by);
        break;
      }
      case 'packImport': {
        if (!p || s.phase !== 'lobby' || !Array.isArray(input.items)) return;
        let added = 0;
        for (const item of input.items) {
          if (Object.keys(s.pack).length >= MAX_PACK) break;
          const q = String(item?.q || '').trim().slice(0, MAX_Q);
          const a = String(item?.a || '').trim().slice(0, MAX_A);
          if (!q || !a) continue;
          const id = `j${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
          this.pack[id] = { q, a, by: from };
          s.pack[id] = true;
          added += 1;
        }
        if (!added) return;
        this.syncPackPrivate(from);
        break;
      }
      case 'start':
        if (!isVip || s.phase !== 'lobby' || s.order.length < MODES[s.settings.game].min) return;
        if (MODES[s.settings.game].needsPack && !Object.keys(s.pack).length) return;
        this.startGame();
        return;
      case 'teamDone': {
        const uid = this.unitOf(from);
        if (s.phase !== 'teamdraw' || !uid) return;
        s.teamReady[uid] = true;
        if (s.unitOrder.every((u) => s.teamReady[u])) { this.finishTeamDraw(); return; }
        break;
      }
      case 'skipIntro':
        if (!isVip || s.phase !== 'intro') return;
        this.beginMode();
        return;
      case 'next':
        // The VIP moves on from a result screen (phone button, or the host screen's button).
        if (!isVip || !s.wait || s.wait.phase !== s.phase) return;
        s.wait.next = true;
        this.tick();
        return;
      case 'again':
        if (!isVip || s.phase !== 'end') return;
        this.backToLobby();
        break;
      case 'rematch':
        if (!isVip || s.phase !== 'end') return;
        this.rematch();
        return;
      case 'react': {
        if (!REACTIONS.includes(input.e)) return;
        const t = Date.now();
        if (t - (this.lastReact[from] || 0) < 350) return;
        this.lastReact[from] = t;
        const r = { from, e: input.e, color: p?.color || '#888' };
        this.onReact(r);
        // Watch screens (#/watch/CODE) can't see inputs, so mirror reactions for them,
        // and delete them again a few seconds later (watch screens skip old ones anyway).
        const key = `r${Date.now().toString(36)}${String(this.reactCount++ % 1000).padStart(3, '0')}`;
        this.db.set(this.path(`reacts/${key}`), { ...r, t: Date.now() });
        setTimeout(() => this.db.remove(this.path(`reacts/${key}`)), 5000);
        return;
      }
      default:
        if (!['lobby', 'teamdraw', 'intro', 'end'].includes(s.phase)) this.engine.input(this, from, input);
        return;
    }
    this.save();
  }

  addWatcher(id, name) {
    const s = this.state;
    if (!s.audience[id] && Object.keys(s.audience).length >= MAX_AUDIENCE) return;
    s.audience[id] = { name, fan: s.audience[id]?.fan ?? null };
  }

  removePlayer(pid) {
    const s = this.state;
    delete s.players[pid];
    s.order = s.order.filter((id) => id !== pid);
    if (s.vip === pid) {
      s.vip = s.order.find((id) => this.isHere(id)) || s.order[0] || null;
      this.vipOffAt = null;
    }
  }

  /* ---------- host direct controls (big screen fallback) ---------- */

  advance() {
    const s = this.state;
    if (!s) return;
    if (s.phase === 'intro') { this.beginMode(); return; }
    if (s.wait && s.wait.phase === s.phase) {
      s.wait.next = true;
      this.tick();
    }
  }

  kick(pid) {
    const s = this.state;
    if (!s || s.phase !== 'lobby' || !s.players[pid]) return;
    this.removePlayer(pid);
    this.save();
  }

  passVip(pid) {
    const s = this.state;
    if (!s || s.phase !== 'lobby' || !s.players[pid] || s.vip === pid) return;
    s.vip = pid;
    this.vipOffAt = null;
    this.save();
  }

  forceLobby() {
    const s = this.state;
    if (!s || s.phase === 'lobby') return;
    this.backToLobby();
    this.save();
  }

  togglePause() {
    const s = this.state;
    if (!s || s.phase === 'lobby' || s.phase === 'end') return;
    if (!s.pausedAt) {
      s.pausedAt = this.now();
      if (this.mem.buzzTimer) { clearTimeout(this.mem.buzzTimer); this.mem.buzzTimer = null; this.mem.pendingBuzzes = null; }
    } else {
      const delta = Math.max(0, this.now() - s.pausedAt);
      shiftTimestamps(s, delta);
      if (typeof this.mem.buzzOpenAt === 'number') this.mem.buzzOpenAt += delta;
      s.pausedAt = null;
    }
    this.save();
  }

  /* ---------- start / teams ---------- */

  startGame() {
    const s = this.state;
    s.teamMode = s.order.length > MAX_SOLO;
    this.markUsed().catch(() => {}); // still in use today
    this.db.set(this.path('updatedAt'), this.db.serverTime()).catch(() => {});
    s.units = {};
    s.unitOrder = [];
    s.results = null;
    if (s.teamMode) {
      const teams = this.assignTeams();
      for (const [k, members] of Object.entries(teams)) {
        const uid = `team-${k}`;
        s.units[uid] = { name: TEAMS[k].name, color: TEAMS[k].color, emoji: TEAMS[k].emoji, team: k, score: 0, wedges: {}, members };
        s.unitOrder.push(uid);
        members.forEach((pid) => (s.players[pid].unit = uid));
      }
      s.teamReady = {};
      s.drawUntil = this.now() + TEAM_DRAW_TIME;
      s.phase = 'teamdraw';
      this.save();
    } else {
      for (const pid of s.order) {
        const p = s.players[pid];
        s.units[pid] = { name: p.name, color: p.color, score: 0, wedges: {}, members: [pid] };
        s.unitOrder.push(pid);
        p.unit = pid;
      }
      this.startIntro();
    }
  }

  // Show how the chosen mode works before it starts.
  startIntro() {
    const s = this.state;
    s.introUntil = this.now() + INTRO_TIME;
    s.phase = 'intro';
    this.save();
  }

  beginMode() {
    const s = this.state;
    s.pausedAt = null;
    this.clearPrivate();
    s.unitOrder.forEach((u) => { s.units[u].score = 0; s.units[u].wedges = {}; });
    s.pscore = {};
    s.stats = {};
    s.streak = {};
    s.game += 1;
    this.mem = {};
    this.engine.start(this);
  }

  assignTeams() {
    const s = this.state;
    const n = s.order.length;
    const picked = TEAM_KEYS.filter((k) => s.order.some((pid) => s.players[pid].team === k));
    const count = Math.min(4, Math.max(2, picked.length, Math.ceil(n / 4)));
    const used = [...picked];
    for (const k of TEAM_KEYS) if (used.length < count && !used.includes(k)) used.push(k);

    const teams = Object.fromEntries(used.map((k) => [k, []]));
    const unpicked = [];
    for (const pid of s.order) {
      const t = s.players[pid].team;
      if (t && teams[t]) teams[t].push(pid);
      else unpicked.push(pid);
    }
    const smallest = () => used.reduce((a, b) => (teams[b].length < teams[a].length ? b : a));
    const largest = () => used.reduce((a, b) => (teams[b].length > teams[a].length ? b : a));
    for (const pid of shuffle(unpicked)) teams[smallest()].push(pid);
    // No empty teams, and no team more than 2 players bigger than another.
    for (let guard = 0; guard < 50; guard++) {
      const big = largest();
      const small = smallest();
      if (teams[big].length - teams[small].length <= (teams[small].length === 0 ? 0 : 2)) break;
      teams[small].push(teams[big].pop());
    }
    for (const [k, members] of Object.entries(teams)) members.forEach((pid) => (s.players[pid].team = k));
    return teams;
  }

  finishTeamDraw() {
    if (this.state.phase === 'teamdraw') this.startIntro();
  }

  /* ---------- end ---------- */

  // Modes call this when the game is over. rank: optional sort function for unit ids.
  finish(rank) {
    const s = this.state;
    const byScore = (a, b) => s.units[b].score - s.units[a].score;
    const ranked = [...s.unitOrder].sort(rank || byScore);
    const best = ranked[0];
    const winners = ranked.filter((u) => (rank || byScore)(u, best) === 0);
    // Places: units that tie share one (two players on 0 are both #3, not #3 and #4).
    const places = {};
    ranked.forEach((u, i) => { places[u] = i > 0 && (rank || byScore)(u, ranked[i - 1]) === 0 ? places[ranked[i - 1]] : i + 1; });
    // Crowd Favourite: fans in the audience (only the ones still watching).
    for (const [id, a] of Object.entries(s.audience)) if (a.fan && s.players[a.fan] && this.isHere(id)) this.stat(a.fan, 'crowd');
    let awards = [];
    try { awards = pickAwards(s.stats); } catch (e) { console.warn('awards failed', e); }
    s.results = { ranked, winners, places, awards };
    winners.forEach((u) => addWin(s.units[u].name));
    s.night.games += 1;
    for (const u of winners) for (const m of s.units[u].members) s.night.wins[m] = (s.night.wins[m] || 0) + 1;
    s.phase = 'end';
    s.pausedAt = null;
    this.clearPrivate();
    this.save();
  }

  // Same game, same length, same teams: straight to the intro (no lobby, no "Meet the teams").
  // If players left or joined since, start normally instead so the units get rebuilt.
  rematch() {
    const s = this.state;
    const members = s.unitOrder.flatMap((u) => s.units[u]?.members || []);
    const same = s.unitOrder.length > 0 && members.length === s.order.length && members.every((m) => s.players[m]);
    this.engine.stop?.(this);
    this.engine.reset(s);
    s.pausedAt = null;
    this.clearPrivate();
    s.results = null;
    s.turn = null;
    s.wait = null;
    s.teamReady = {};
    if (!same) {
      s.order.forEach((pid) => (s.players[pid].unit = null));
      this.startGame();
      return;
    }
    this.markUsed().catch(() => {});
    this.db.set(this.path('updatedAt'), this.db.serverTime()).catch(() => {});
    s.unitOrder.forEach((u) => { s.units[u].score = 0; s.units[u].wedges = {}; });
    this.startIntro();
  }

  backToLobby() {
    const s = this.state;
    this.engine.stop?.(this);
    this.engine.reset(s);
    s.pausedAt = null;
    this.clearPrivate();
    this.syncAllPackPrivate();
    s.phase = 'lobby';
    s.units = {};
    s.unitOrder = [];
    s.teamMode = false;
    s.teamReady = {};
    s.results = null;
    s.turn = null;
    s.wait = null;
    s.order.forEach((pid) => (s.players[pid].unit = null));
  }

  tick() {
    const s = this.state;
    if (!s || s.pausedAt) return;
    const now = this.now();
    // Auto-promote a connected player if the VIP disconnects for more than VIP_GRACE_MS.
    if (s.vip && !this.isHere(s.vip)) {
      if (this.vipOffAt == null) this.vipOffAt = now;
      else if (now - this.vipOffAt >= VIP_GRACE_MS) {
        const nextVip = s.order.find((id) => id !== s.vip && this.isHere(id));
        if (nextVip) {
          s.vip = nextVip;
          this.vipOffAt = null;
          this.save();
        }
      }
    } else {
      this.vipOffAt = null;
    }
    if (s.phase === 'teamdraw') {
      if (now >= s.drawUntil) this.finishTeamDraw();
      return;
    }
    if (s.phase === 'intro') {
      if (now >= s.introUntil) this.beginMode();
      return;
    }
    if (s.phase === 'lobby' || s.phase === 'end') return;
    this.engine.tick(this, now);
    // The result screen is over: no more Next button.
    if (s.wait && s.wait.phase !== s.phase) { s.wait = null; this.save(); }
  }
}
