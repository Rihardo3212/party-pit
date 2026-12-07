// Screen check: a screenshot of every game screen, TV and phone, in one go.
//
//   npm run screens                 every mode (takes a few minutes)
//   npm run screens -- top5 mix     only these modes
//   npm run screens -- --tv         TV only (--phone: phones only)
//
// How: the bots play every mode and save the room at each phase (tools/bots.mjs --snap), a Vite dev
// server starts, and a headless Chromium (Chrome, Edge, Helium…; set CHROME=path to pick one) opens each
// snapshot in local test mode: the TV at 1280×720, Bot 1's phone at 390×780.
// Pictures go to screens/ (git-ignored), with screens/index.html to look at them all on one page.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = join(ROOT, 'screens');
const SNAPS = join(OUT, 'snaps');
const args = process.argv.slice(2);
const flag = (f) => (args.includes(f) ? (args.splice(args.indexOf(f), 1), true) : false);
const tvOnly = flag('--tv');
const phoneOnly = flag('--phone');
const VIEWS = [
  !phoneOnly && { name: 'tv', w: 1280, h: 720, mobile: false, as: null },
  !tvOnly && { name: 'phone', w: 390, h: 780, mobile: true, as: 'bot0' }
].filter(Boolean);
const WAIT = 2600; // let the wipe, pop-ins and flips finish
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findBrowser() {
  if (process.env.CHROME) return process.env.CHROME;
  const pf = process.env.ProgramFiles || 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const local = process.env.LOCALAPPDATA || '';
  const paths = [
    `${pf}\\Google\\Chrome\\Application\\chrome.exe`, `${pf86}\\Google\\Chrome\\Application\\chrome.exe`,
    `${local}\\Google\\Chrome\\Application\\chrome.exe`, `${pf86}\\Microsoft\\Edge\\Application\\msedge.exe`,
    `${pf}\\Microsoft\\Edge\\Application\\msedge.exe`,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
  ];
  for (const p of paths) if (existsSync(p)) return p;
  if (process.platform === 'win32') {
    for (const exe of ['chrome.exe', 'msedge.exe']) {
      const r = spawnSync('reg', ['query', `HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\${exe}`, '/ve'], { encoding: 'utf8' });
      const m = r.stdout?.match(/REG_SZ\s+(.+\.exe)/i);
      if (m && existsSync(m[1].trim())) return m[1].trim();
    }
  }
  return null;
}

// A tiny Chrome DevTools Protocol client (Node has WebSocket built in).
async function openBrowser(exe) {
  const profile = join(tmpdir(), `bb-screens-${process.pid}`);
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
    '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((res, rej) => {
    let buf = '';
    const t = setTimeout(() => rej(new Error('the browser did not start')), 20000);
    proc.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); res(m[1]); } });
    proc.on('exit', () => rej(new Error('the browser closed')));
  });
  const port = new URL(wsUrl).port;
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let n = 0;
  const pending = new Map();
  const waiters = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    } else if (m.method) {
      for (const w of [...waiters]) if (w.method === m.method) { waiters.splice(waiters.indexOf(w), 1); w.res(m.params); }
    }
  });
  const send = (method, params = {}) => new Promise((res, rej) => { const id = ++n; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  const once = (method, ms = 15000) => new Promise((res) => { const w = { method, res }; waiters.push(w); setTimeout(() => res(null), ms); });
  const close = () => { ws.close(); proc.kill(); try { rmSync(profile, { recursive: true, force: true }); } catch { /* still locked */ } };
  return { send, once, close };
}

// Snapshot times were from the bots' fake clock; move them to now (same as snap.html).
function shiftRoom(d) {
  const shift = Date.now() - d.clock;
  const fix = (v) => (typeof v === 'number' && v > 1.7e12 && v < 1.95e12 ? v + shift
    : v && typeof v === 'object' ? (Array.isArray(v) ? v.map(fix) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]))) : v);
  const room = fix(d.room);
  delete room.inputs;
  return room;
}

async function main() {
  const exe = findBrowser();
  if (!exe) { console.error('No Chrome/Edge/Chromium found. Set CHROME=path\\to\\chrome.exe'); process.exit(1); }

  console.log('Bots are playing to make the snapshots…');
  rmSync(SNAPS, { recursive: true, force: true });
  const bots = spawnSync(process.execPath, [join(ROOT, 'tools', 'bots.mjs'), '--snap', SNAPS, ...args], { cwd: ROOT, encoding: 'utf8' });
  if (!existsSync(SNAPS)) { console.error(bots.stdout, bots.stderr); process.exit(1); }
  const files = readdirSync(SNAPS).filter((f) => f.endsWith('.json')).sort();

  const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5199, strictPort: false, host: '127.0.0.1' } });
  await server.listen();
  const base = server.resolvedUrls.local[0].replace(/\/$/, '');
  const b = await openBrowser(exe);
  await b.send('Page.enable');
  mkdirSync(OUT, { recursive: true });

  const shots = [];
  let i = 0;
  const started = Date.now();
  for (const f of files) {
    const d = JSON.parse(readFileSync(join(SNAPS, f), 'utf8'));
    const name = f.replace(/\.json$/, '');
    for (const v of VIEWS) {
      i++;
      await b.send('Emulation.setDeviceMetricsOverride', { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.mobile });
      // Load the app once to reach its origin, put the room in the local test database, then open the screen.
      let loaded = b.once('Page.loadEventFired');
      await b.send('Page.navigate', { url: `${base}/?local&prep=${i}#/` });
      await loaded;
      const room = JSON.stringify({ rooms: { SNAP: shiftRoom(d) } });
      await b.send('Runtime.evaluate', { expression: `localStorage.setItem('bb-local-db', ${JSON.stringify(room)}); localStorage.setItem('bb-tips', '1'); ${v.as ? `sessionStorage.setItem('bb-id', '${v.as}')` : `sessionStorage.removeItem('bb-id')`}` });
      loaded = b.once('Page.loadEventFired');
      await b.send('Page.navigate', { url: `${base}/?local&shot=${i}#/${v.as ? 'join' : 'watch'}/SNAP` });
      await loaded;
      await sleep(WAIT);
      const { data } = await b.send('Page.captureScreenshot', { format: 'png' });
      const file = `${name}.${v.name}.png`;
      writeFileSync(join(OUT, file), Buffer.from(data, 'base64'));
      shots.push({ name, view: v.name, file });
      process.stdout.write(`\r${i}/${files.length * VIEWS.length}  ${file.padEnd(50)}`);
    }
  }
  b.close();
  await server.close();

  // One page to look at them all: a row per screen, TV and phone side by side.
  const rows = [...new Set(shots.map((s) => s.name))].map((n) => `<section><h2>${n}</h2>${shots.filter((s) => s.name === n)
    .map((s) => `<a href="${s.file}"><img class="${s.view}" src="${s.file}" loading="lazy"></a>`).join('')}</section>`).join('\n');
  writeFileSync(join(OUT, 'index.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Screens</title>
<style>body{background:#111;color:#ddd;font:14px system-ui;margin:20px}section{display:flex;gap:12px;align-items:flex-start;margin:0 0 24px;flex-wrap:wrap}
h2{width:100%;margin:0;font-size:15px}img{border:1px solid #333;display:block}.tv{width:640px}.phone{width:195px}</style>\n${rows}`);
  console.log(`\n${shots.length} screenshots in ${Math.round((Date.now() - started) / 1000)} s → screens/index.html`);
}

main().catch((e) => { console.error(e); process.exit(1); });
