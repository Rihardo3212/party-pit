// Bot test players: plays every game mode with fake players, fast, in Node.
//
//   npm run bots                 all modes: solo (3 players) and teams (6)
//   npm run bots -- board peek   only these modes
//   npm run bots -- --seed 7     another random run (same seed = same run)
//   npm run bots -- --snap DIR   also save the room at the first moment of every phase (solo runs)
//                                as DIR/<game>-<phase>.json, for looking at every screen in the browser
//
// Bots press random buttons (any input a mode understands, with random values), so this finds
// crashes and games that never end, not wrong scores. It uses a fake clock (a 15-minute game
// takes a moment) and an in-memory database that behaves like Firebase (drops empty objects).
// After every database write it checks that the stored state equals the host's state.

const args = process.argv.slice(2);
const seedAt = args.indexOf('--seed');
const SEED = seedAt >= 0 ? Number(args.splice(seedAt, 2)[1]) || 1 : 1;
const snapAt = args.indexOf('--snap');
const SNAP = snapAt >= 0 ? args.splice(snapAt, 2)[1] : null;
let seed = SEED;
const only = args;

/* ---------- fake time and randomness (set before the game code loads) ---------- */

Math.random = () => { // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let clock = 1_800_000_000_000;
const realNow = Date.now;
Date.now = () => clock;
const timers = new Map();
let timerId = 0;
globalThis.setTimeout = (fn, ms = 0) => { timers.set(++timerId, { at: clock + Math.max(0, ms), fn }); return timerId; };
globalThis.clearTimeout = (id) => timers.delete(id);
globalThis.setInterval = () => 0; // the host's ticker: the bots call tick() themselves
globalThis.clearInterval = () => {};
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] };
const flush = () => new Promise((r) => setImmediate(r));

async function advance(ms) {
  const end = clock + ms;
  for (;;) {
    let next = null;
    for (const [id, t] of timers) if (t.at <= end && (!next || t.at < next[1].at)) next = [id, t];
    if (!next) break;
    timers.delete(next[0]);
    clock = Math.max(clock, next[1].at);
    try { next[1].fn(); } catch (e) { problem('timer', e); }
    await flush();
  }
  clock = end;
  await flush();
}

/* ---------- in-memory database, Firebase style ---------- */

const prune = (v) => {
  if (v === null || v === undefined) return undefined;
  if (typeof v !== 'object') return v;
  const out = {};
  for (const [k, x] of Object.entries(v)) { const p = prune(x); if (p !== undefined) out[k] = p; }
  if (!Object.keys(out).length) return undefined;
  return Array.isArray(v) && Object.keys(out).every((k, i) => String(i) === k) ? Object.values(out) : out;
};
const sorted = (v) => (v && typeof v === 'object'
  ? (Array.isArray(v) ? v.map(sorted) : Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])))
  : v);
const same = (a, b) => JSON.stringify(sorted(prune(JSON.parse(JSON.stringify(a ?? null))) ?? null)) === JSON.stringify(sorted(prune(b) ?? null));

function memoryDb() {
  let tree = {};
  const childWatchers = [];
  const parts = (p) => p.split('/').filter(Boolean);
  const getAt = (p) => parts(p).reduce((n, k) => (n == null ? undefined : n[k]), tree) ?? null;
  const setAt = (p, v) => {
    const ks = parts(p);
    let n = tree;
    for (const k of ks.slice(0, -1)) { if (typeof n[k] !== 'object' || n[k] === null) n[k] = {}; n = n[k]; }
    const pv = prune(JSON.parse(JSON.stringify(v ?? null)));
    if (pv === undefined) delete n[ks.at(-1)]; else n[ks.at(-1)] = pv;
    tree = prune(tree) || {};
  };
  let pushes = 0;
  const db = {
    writes: 0,
    get: async (p) => getAt(p),
    set: async (p, v) => { setAt(p, v); if (p.endsWith('/state')) db.writes++; },
    update: async (p, obj) => {
      const ks = Object.keys(obj);
      for (const a of ks) for (const b of ks) if (a !== b && b.startsWith(a + '/')) throw new Error(`update has ${a} and ${b}`);
      for (const k of ks) setAt(`${p}/${k}`, obj[k]);
      if (p.endsWith('/state')) db.writes++;
    },
    remove: async (p) => setAt(p, null),
    push: (p, v) => {
      const key = `k${String(pushes++).padStart(9, '0')}`;
      setAt(`${p}/${key}`, v);
      for (const w of childWatchers) if (w.p === p) w.cb(key, getAt(`${p}/${key}`));
      return Promise.resolve();
    },
    serverTime: () => clock,
    now: () => clock,
    onValue: (p, cb) => { cb(getAt(p)); return () => {}; },
    onChildAdded: (p, cb) => { const w = { p, cb }; childWatchers.push(w); return () => childWatchers.splice(childWatchers.indexOf(w), 1); },
    removeOnDisconnect: () => {},
    onConnection: (cb) => cb(true),
    getAt
  };
  return db;
}

/* ---------- the game code ---------- */

const { GameHost, normalize } = await import('../src/engine/core.js');
const { MODES } = await import('../src/lib/modes.js');
const { TEAM_KEYS } = await import('../src/lib/room.js');

const GAME_INPUTS = ['answer', 'bet', 'bjact', 'bjbet', 'buzz', 'cguess', 'dChoose', 'finalAnswer',
  'fpick', 'guess', 'hcrowd', 'hvote', 'kpick', 'kwrite', 'lie', 'mdone', 'oclue', 'oguess', 'ovote',
  'pick', 'pin', 'rres', 'scstep', 'scvote', 'torder', 'wAnswer', 'wguess', 'wwrite',
  'xbuzz', 'xpick', 'ubuzz', 'upick', 'jbuzz', 'jpick',
  'mchoose', 'lpick', 't5lock', 'hlpick', 'sdcat', 'sdbet', 'sdans', 'sdback', 'next',
  'eChoose', 'eEmoji', 'eGuess', 'ccWrite', 'ccVote', 'bkpick', 'aubid', 'aupass', 'auitem',
  'react', 'cheer'];
const AUDIENCE_INPUTS = ['cheer', 'hcrowd', 'fcrowd', 'ocrowd', 'sccrowd', 'sdcrowd', 'sdfcrowd', 'wcrowd', 'ccCrowd', 'react'];
const WORDS = ['paris', 'banana', 'yes', 'no', '42', 'the moon', 'cat', 'red', 'apple', 'piano', ''];

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const int = (n) => Math.floor(Math.random() * n);

function payload(s) {
  const pids = Object.keys(s.players);
  const cols = s.board?.cats?.length || 4;
  const rows = s.board?.rows || 4;
  const fakeIds = (s.fake?.options || []).map((o) => o.id);
  const lineIds = (s.line?.cards || []).map((c) => c.id);
  const knowLen = s.know?.prompts?.length || 2;
  const whoSuspects = s.who?.suspects?.length ? s.who.suspects : pids;
  const sdFin = s.sd?.final ? [s.sd.final.a, s.sd.final.b] : [];
  const chainLen = s.chain?.len || 4;
  const aucFloor = s.auc ? (s.auc.bid ? s.auc.bid + 1 : s.auc.minBid || 3) : 3;
  return {
    i: s.phase === 'bkq' || s.phase === 'hlq' ? int(2) : int(s.sd?.question?.options?.length || 6),
    n: s.phase === 'aubid' ? aucFloor + int(3) : int(12),
    k: int(chainLen), v: int(100), p: int(101), r: int(rows), w: int(4),
    c: s.phase === 'sdchoose' ? pick([...(s.sd?.options || []), 'nope']) : int(cols),
    text: pick(WORDS),
    a: s.phase === 'kwrite' ? Array.from({ length: knowLen }, () => pick(WORDS) || 'blue') : pick(WORDS),
    q: pick(WORDS),
    guess: s.phase === 'hrate' ? int(11) : pick(WORDS),
    label: pick(WORDS), x: pick(['', '🍳']),
    ok: Math.random() < 0.5, foul: Math.random() < 0.1, miss: Math.random() < 0.3, alt: Math.random() < 0.5,
    pid: s.phase === 'wguess' ? pick(whoSuspects) : pick(pids),
    uid: s.phase === 'sdback' && sdFin.length ? pick(sdFin) : pick(s.unitOrder.length ? s.unitOrder : pids),
    id: s.phase === 'ccvote' ? pick(['a', 'b']) : s.phase === 'pick' && fakeIds.length ? pick(fakeIds) : pick(Object.keys(s.pack).concat('x')),
    move: pick(['hit', 'stand', 'double']), e: pick(['😂', '🍕', '🚀', '🦁', '❄️']),
    rate: int(11),
    bet: s.phase === 'sdbet' ? pick([1, 2, 3]) : pick([100, 200, 300]),
    amount: int(3000), score: int(1000) - 1,
    lat: Math.random() * 160 - 80, lng: Math.random() * 340 - 170, at: clock - int(5000),
    order: lineIds.length ? [...lineIds].sort(() => Math.random() - 0.5) : [0, 1, 2, 3].sort(() => Math.random() - 0.5),
    m: pick([...(s.mix?.options || []), 'closest', 'nope']),
    picks: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5).slice(0, int(7)), done: Math.random() < 0.7, dbl: Math.random() < 0.3
  };
}

const problems = [];
let current = '';
function problem(where, e) {
  problems.push(`${current} | ${where}: ${e?.stack?.split('\n').slice(0, 3).join(' / ') || e}`);
}

async function play(game, scenario) {
  const mode = MODES[game];
  const players = scenario === 'teams' ? 6 : 3;
  if (players < mode.min) return { result: 'skipped (needs more players)' };
  current = `${game} ${scenario}`;
  const db = memoryDb();
  const code = 'TEST';
  const host = new GameHost(db, code, { onChange: () => {}, allowTiny: true });
  await host.start(false);
  const send = (from, type, data = {}) => {
    try { db.push(`rooms/${code}/inputs`, { ...data, type, from, ts: clock }); } catch (e) { problem(`input ${type}`, e); }
  };
  const ids = Array.from({ length: players }, (_, i) => `bot${i}`);
  const audIds = ['aud0', 'aud1'];
  for (const id of [...ids, ...audIds]) db.set(`rooms/${code}/presence/${id}`, true);
  host.presence = Object.fromEntries([...ids, ...audIds].map((id) => [id, true]));
  ids.forEach((id, i) => {
    send(id, 'join', { name: `Bot ${i + 1}` });
    send(id, 'avatarDone');
    if (scenario === 'teams') send(id, 'pickTeam', { team: TEAM_KEYS[i % 3] });
  });
  audIds.forEach((id, i) => send(id, 'watch', { name: `Fan ${i + 1}` }));
  if (mode.needsPack) for (const id of ids) send(id, 'packAdd', { q: `Question from ${id}?`, a: `Answer ${id}` });
  const vip = ids[0];
  const seen = new Set();
  const snap = async () => {
    if (!SNAP || scenario !== 'solo') return;
    const st = host.state;
    const key = st.settings?.sub ? `${st.settings.sub}.${st.phase}` : st.phase;
    if (seen.has(key)) return;
    seen.add(key);
    const { mkdirSync, writeFileSync } = await import('node:fs');
    mkdirSync(SNAP, { recursive: true });
    const room = JSON.parse(JSON.stringify(db.getAt(`rooms/${code}`)));
    room.state = JSON.parse(JSON.stringify(st));
    writeFileSync(`${SNAP}/${game}-${key}.json`, JSON.stringify({ game, phase: key, clock, ids, room }));
  };
  const length = mode.lengths.tiny ? 'tiny' : 'quick';
  const extraSettings = game === 'mix' ? { mixGroups: scenario === 'teams' ? ['drawing', 'action'] : ['trivia', 'social'] } : {};
  send(vip, 'settings', { game, length, pace: pick(['quick', 'normal', 'relaxed']), ...extraSettings });
  send(vip, 'start');
  await advance(50);
  if (host.state.phase === 'lobby') return { result: 'FAILED: did not start' };
  for (const id of ids) send(id, 'teamDone');
  await advance(50);
  await snap();
  send(vip, 'skipIntro');

  const limit = clock + 60 * 60 * 1000; // an hour of game time at most
  let checks = 0;
  let saves = 0;
  const writes0 = db.writes;
  const save = host.save.bind(host);
  host.save = () => { saves++; return save(); };
  while (host.state.phase !== 'end' && clock < limit) {
    for (const id of ids) if (Math.random() < 0.3) send(id, pick(GAME_INPUTS), payload(host.state));
    for (const id of audIds) if (Math.random() < 0.35) send(id, pick(AUDIENCE_INPUTS), payload(host.state));
    try { host.tick(); } catch (e) { problem(`tick in ${host.state.phase}`, e); await advance(1000); }
    await advance(250);
    await snap();
    if (!host.writing) {
      checks++;
      const stored = db.getAt(`rooms/${code}/state`);
      if (!same(host.state, stored)) { problem('state check', 'the database state differs from the host state'); break; }
      try { normalize(JSON.parse(JSON.stringify(stored))); } catch (e) { problem('phone normalize', e); }
    }
    if (problems.length > 50) break;
  }
  const mins = Math.round((clock - (limit - 3600000)) / 60000);
  await advance(20000); // the end screen's reveal
  await snap();
  if (host.state.phase !== 'end') return { result: `FAILED: stuck in "${host.state.phase}" after ${mins} min`, saves, writes: db.writes - writes0 };
  // Solo runs test "Pick another game" (back to the lobby), team runs test "Rematch" (same teams, straight to the intro).
  let back = '';
  if (scenario === 'teams') {
    const units = JSON.stringify(host.state.unitOrder);
    send(vip, 'rematch');
    await advance(300);
    if (host.state.phase !== 'intro') back = ` (but "rematch" left it in ${host.state.phase})`;
    else if (JSON.stringify(host.state.unitOrder) !== units) back = ' (but "rematch" changed the teams)';
    else {
      for (let i = 0; i < 80; i++) { try { host.tick(); } catch (e) { problem('tick after rematch', e); break; } await advance(250); }
      if (host.state.phase === 'intro' || host.state.phase === 'end') back = ` (but after "rematch" it is still in ${host.state.phase})`;
    }
  } else {
    send(vip, 'again');
    await advance(300);
    if (host.state.phase !== 'lobby') back = ` (but "again" left it in ${host.state.phase})`;
  }
  host.stop();
  return { result: `ok, ${mins} min${back}`, saves, writes: db.writes - writes0, checks };
}

const started = realNow();
const games = Object.keys(MODES).filter((g) => !only.length || only.includes(g));
const rows = [];
for (const game of games) {
  for (const scenario of ['solo', 'teams']) {
    const before = problems.length;
    let r;
    try { r = await play(game, scenario); } catch (e) { problem('crash', e); r = { result: 'FAILED: crashed' }; }
    if (problems.length > before && r.result.startsWith('ok')) r.result = `errors (${problems.length - before})`;
    rows.push({ game, scenario, ...r });
    timers.clear();
  }
}

console.table(rows.map(({ game, scenario, result, saves, writes }) => ({ game, scenario, result, 'saves → writes': saves ? `${saves} → ${writes}` : '' })));
const uniq = [...new Set(problems)];
if (uniq.length) {
  console.log(`\n${uniq.length} problem(s):`);
  uniq.slice(0, 40).forEach((p) => console.log(' -', p));
}
const bad = rows.filter((r) => r.result.startsWith('FAILED') || r.result.startsWith('errors')).length;
console.log(`\n${rows.length} runs, ${bad} with problems, ${((realNow() - started) / 1000).toFixed(1)} s (seed ${SEED})`);
process.exit(bad ? 1 : 0);
