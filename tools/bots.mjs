// Bot test players: plays every game mode with fake players, fast, in Node.
//
//   npm run bots                 all modes: solo (3 players), teams (6) and host mode (host + 3)
//   npm run bots -- board peek   only these modes
//   npm run bots -- --seed 7     another random run (same seed = same run)
//
// Bots press random buttons (any input a mode understands, with random values), so this finds
// crashes and games that never end, not wrong scores. It uses a fake clock (a 15-minute game
// takes a moment) and an in-memory database that behaves like Firebase (drops empty objects).
// After every database write it checks that the stored state equals the host's state.

const args = process.argv.slice(2);
const seedAt = args.indexOf('--seed');
const SEED = seedAt >= 0 ? Number(args.splice(seedAt, 2)[1]) || 1 : 1;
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
    olderThan: async (p, before, limit) => Object.entries(getAt(p) || {}).filter(([, v]) => v < before).slice(0, limit).map(([k]) => k),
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

const GAME_INPUTS = ['answer', 'bet', 'bjact', 'bjbet', 'buzz', 'bvote', 'bword', 'cguess', 'dChoose', 'finalAnswer', 'finalBet',
  'finalDone', 'fpick', 'guess', 'hcrowd', 'hvote', 'kpick', 'kwrite', 'lie', 'mc', 'mdone', 'num', 'oclue', 'oguess', 'ovote',
  'pick', 'pin', 'rres', 'scstep', 'scvote', 'titem', 'torder', 'troll', 'vprog', 'vres', 'vswing', 'wAnswer', 'wguess', 'wwrite',
  'react', 'cheer'];
const HOST_INPUTS = ['judge', 'finalJudge', 'finalDone', 'finalQ', 'finalReveal', 'question', 'reveal', 'skip'];
const WORDS = ['paris', 'banana', 'yes', 'no', '42', 'the moon', 'cat', 'red', ''];

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const int = (n) => Math.floor(Math.random() * n);

function payload(s) {
  const pids = Object.keys(s.players);
  return {
    i: int(6), n: int(12), k: int(4), v: int(100), p: int(101), r: int(4), c: int(4), w: int(4),
    text: pick(WORDS), a: pick(WORDS), q: pick(WORDS), guess: pick(WORDS), label: pick(WORDS), x: pick(['', '🍳']),
    ok: Math.random() < 0.5, foul: Math.random() < 0.1, miss: Math.random() < 0.3, alt: Math.random() < 0.5,
    pid: pick(pids), uid: pick(s.unitOrder.length ? s.unitOrder : pids), id: pick(Object.keys(s.pack).concat('x')),
    move: pick(['hit', 'stand', 'double', 'up', 'down', 'left', 'right']), e: '😂',
    rate: int(11), bet: pick([0, 100, 200, 300, 5000]), amount: int(3000), score: int(1000) - 1,
    lat: Math.random() * 160 - 80, lng: Math.random() * 340 - 170, at: clock - int(5000),
    order: [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5)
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
  const hostId = scenario === 'host' ? 'host0' : null;
  for (const id of [...ids, hostId].filter(Boolean)) db.set(`rooms/${code}/presence/${id}`, true);
  host.presence = Object.fromEntries([...ids, hostId].filter(Boolean).map((id) => [id, true]));
  if (hostId) send(hostId, 'joinHost', { name: 'Host' });
  ids.forEach((id, i) => {
    send(id, 'join', { name: `Bot ${i + 1}` });
    send(id, 'avatarDone');
    if (scenario === 'teams') send(id, 'pickTeam', { team: TEAM_KEYS[i % 3] });
  });
  if (mode.needsPack) for (const id of ids) send(id, 'packAdd', { q: `Question from ${id}?`, a: `Answer ${id}` });
  const ctrl = hostId || ids[0];
  const length = mode.lengths.tiny ? 'tiny' : 'quick';
  send(ctrl, 'settings', { game, length });
  send(ctrl, 'start');
  await advance(50);
  if (host.state.phase === 'lobby') return { result: 'FAILED: did not start' };
  for (const id of ids) send(id, 'teamDone');
  await advance(50);
  send(ctrl, 'skipIntro');

  const limit = clock + 60 * 60 * 1000; // an hour of game time at most
  let checks = 0;
  let saves = 0;
  const writes0 = db.writes;
  const save = host.save.bind(host);
  host.save = () => { saves++; return save(); };
  while (host.state.phase !== 'end' && clock < limit) {
    for (const id of ids) if (Math.random() < 0.3) send(id, pick(GAME_INPUTS), payload(host.state));
    if (hostId && Math.random() < 0.15) send(hostId, pick(HOST_INPUTS), payload(host.state));
    try { host.tick(); } catch (e) { problem(`tick in ${host.state.phase}`, e); await advance(1000); }
    await advance(250);
    if (!host.writing) {
      checks++;
      const stored = db.getAt(`rooms/${code}/state`);
      if (!same(host.state, stored)) { problem('state check', 'the database state differs from the host state'); break; }
      try { normalize(JSON.parse(JSON.stringify(stored))); } catch (e) { problem('phone normalize', e); }
    }
    if (problems.length > 50) break;
  }
  const mins = Math.round((clock - (limit - 3600000)) / 60000);
  if (host.state.phase !== 'end') return { result: `FAILED: stuck in "${host.state.phase}" after ${mins} min`, saves, writes: db.writes - writes0 };
  send(ctrl, 'again');
  await advance(300);
  const back = host.state.phase === 'lobby' ? '' : ` (but "again" left it in ${host.state.phase})`;
  host.stop();
  return { result: `ok, ${mins} min${back}`, saves, writes: db.writes - writes0, checks };
}

const started = realNow();
const games = Object.keys(MODES).filter((g) => !only.length || only.includes(g));
const rows = [];
for (const game of games) {
  for (const scenario of ['solo', 'teams', 'host']) {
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
