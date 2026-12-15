// Lewis, the presenter: plays pre-made voice clips from public/voice (see tools/voice).
// Lines play one after another. A line that waits too long is dropped, so Lewis never
// talks about something that's already over. Only the big screen uses this.

import { ac } from './sound.js';
import { duck } from './music.js';
import { voiceId, spoken } from '../content/presenter.js';

const KEY = 'bb-lewis';
const read = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };

/** Live state for the UI: is Lewis on, talking, how loud right now (mouth), what he's saying. */
export const lewis = $state({ on: read(), speaking: false, level: 0, text: '' });

export function setLewisOn(on) {
  lewis.on = on;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {}
  if (!on) hush();
}

const VOL = 1.0;
let manifest = null;     // id -> seconds, or {} when the files are missing
let loadingManifest = null;
const buffers = new Map(); // id -> Promise<AudioBuffer|null>

function loadManifest() {
  if (!loadingManifest) {
    loadingManifest = fetch('voice/manifest.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : {}))
      .then((m) => (manifest = m.lines || {}))
      .catch(() => (manifest = {}));
  }
  return loadingManifest;
}

/** Is there a clip for this text? (false until the manifest has loaded) */
export function hasLine(text) {
  return !!manifest && !!manifest[voiceId(text)];
}

function buffer(id) {
  if (!buffers.has(id)) {
    const c = ac();
    const p = fetch(`voice/${id}.ogg`)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((b) => (b && c ? c.decodeAudioData(b) : null))
      .catch(() => null);
    buffers.set(id, p);
  }
  return buffers.get(id);
}

/** Start downloading a line's clip so it plays without delay later. */
export async function preload(text) {
  await loadManifest();
  const id = voiceId(text);
  if (manifest[id]) buffer(id);
}

/* ---------- queue and playback ---------- */

let queue = [];        // { id, text, until }
let current = null;    // { src, gain } | { subTimer }
let busy = false;
let undock = null;
let raf = 0;

function stopCurrent() {
  if (!current) return;
  const cur = current;
  current = null;
  if (cur.subTimer) {
    clearTimeout(cur.subTimer);
    cancelAnimationFrame(raf);
    lewis.level = 0;
    lewis.speaking = false;
    cur.resolve?.();
    return;
  }
  const { src, gain } = cur;
  try {
    const c = ac();
    gain.gain.setTargetAtTime(0, c.currentTime, 0.03);
    src.stop(c.currentTime + 0.12);
  } catch {}
}

/** Stop talking and forget anything queued. */
export function hush() {
  queue = [];
  stopCurrent();
}

/**
 * Say a line (fixed text from src/content/presenter.js or a question).
 * interrupt: cut off whatever Lewis is saying first.
 * maxWait: drop the line if it can't start within this many ms.
 */
export async function say(text, { interrupt = false, maxWait = 3500 } = {}) {
  if (!lewis.on || !text) return;
  if (interrupt) hush(); // even without a clip: the moment has moved on
  await loadManifest();
  const id = voiceId(text);
  const clean = spoken(text);
  const c = ac();
  const audioOk = !!c && c.state === 'running' && !!manifest[id];
  if (audioOk) buffer(id);
  queue.push({ id, text: clean, until: performance.now() + maxWait, tryAudio: audioOk });
  pump();
}

async function pump() {
  if (busy) return;
  busy = true;
  while (queue.length) {
    const item = queue.shift();
    if (performance.now() > item.until) continue;
    let buf = null;
    if (item.tryAudio) buf = await buffer(item.id);
    if (!lewis.on || performance.now() > item.until + 800) continue;
    if (buf) await play(buf, item.text);
    else await playSubtitle(item.text, manifest?.[item.id]);
  }
  busy = false;
}

// Timed-subtitle fallback when audio is muted/locked, a clip hasn't been generated yet,
// or an older browser cannot decode Ogg/Opus.
function playSubtitle(text, manifestSecs) {
  const ms = Math.round(Math.max(1.5, Math.min(8, manifestSecs || text.length / 15)) * 1000);
  return new Promise((resolve) => {
    clearTimeout(undock);
    lewis.speaking = true;
    lewis.text = text;
    const t0 = performance.now();
    cancelAnimationFrame(raf);
    const pulse = () => {
      const e = (performance.now() - t0) / 1000;
      lewis.level = 0.25 + 0.35 * Math.abs(Math.sin(e * 11));
      raf = requestAnimationFrame(pulse);
    };
    pulse();
    const me = { subTimer: null, resolve };
    me.subTimer = setTimeout(() => {
      if (current === me) current = null;
      cancelAnimationFrame(raf);
      lewis.level = 0;
      if (!current) lewis.speaking = false;
      resolve();
    }, ms);
    current = me;
  });
}

function play(buf, text) {
  const c = ac();
  return new Promise((resolve) => {
    const src = c.createBufferSource();
    src.buffer = buf;
    const gain = c.createGain();
    gain.gain.value = VOL;
    const an = c.createAnalyser();
    an.fftSize = 512;
    src.connect(gain).connect(an).connect(c.destination);

    clearTimeout(undock);
    duck(true);
    lewis.speaking = true;
    lewis.text = text;
    const data = new Float32Array(an.fftSize);
    cancelAnimationFrame(raf);
    const meter = () => {
      an.getFloatTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += v * v;
      lewis.level = Math.min(1, Math.sqrt(sum / data.length) * 5);
      raf = requestAnimationFrame(meter);
    };
    meter();

    const me = { src, gain };
    src.onended = () => {
      if (current === me) current = null;
      cancelAnimationFrame(raf);
      lewis.level = 0;
      if (!current) {
        lewis.speaking = false;
        undock = setTimeout(() => { if (!lewis.speaking) duck(false); }, 300);
      }
      resolve();
    };
    current = me;
    src.start();
  });
}
