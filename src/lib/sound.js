// Synthesized sound effects (no audio files). Shares one AudioContext with the music.

let ctx = null;
let sfxGain = null;
let noiseBuf = null;
let muted = localStorage.getItem('bb-muted') === '1';

export function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    sfxGain = ctx.createGain();
    sfxGain.gain.value = muted ? 0 : 0.9;
    sfxGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function audioReady() { return !!ctx && ctx.state === 'running'; }
export function unlockAudio() { ac(); }

export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m;
  localStorage.setItem('bb-muted', m ? '1' : '0');
  if (sfxGain) sfxGain.gain.value = m ? 0 : 0.9;
}

export function noise() {
  const c = ac();
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  return src;
}

function out() { return sfxGain; }

function tone(freq, start, dur, type = 'sine', vol = 0.18, slideTo = null, dest = null) {
  const c = ac();
  if (!c || muted) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest || out());
  o.start(t);
  o.stop(t + dur + 0.05);
}

function hiss(start, dur, vol, type = 'bandpass', f1 = 2000, f2 = null, q = 1) {
  const c = ac();
  if (!c || muted) return;
  const t = c.currentTime + start;
  const n = noise();
  const flt = c.createBiquadFilter();
  flt.type = type;
  flt.Q.value = q;
  flt.frequency.setValueAtTime(f1, t);
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(flt).connect(g).connect(out());
  n.start(t, Math.random());
  n.stop(t + dur + 0.05);
}

const EMOTE_SOUND = {
  '😂': () => { for (let i = 0; i < 9; i++) tone(430 - (i % 4) * 45 + Math.random() * 30, 0.1 + i * 0.29, 0.15, 'triangle', 0.11, 250); },
  '😱': () => { tone(700, 0, 0.2, 'sine', 0.06, 300); tone(180, 0.24, 0.3, 'sawtooth', 0.09, 1400); for (let i = 0; i < 7; i++) tone(620 - i * 40, 0.5 + i * 0.13, 0.12, 'triangle', 0.09 - i * 0.009, 900 - i * 60); tone(1100, 2.5, 0.22, 'sine', 0.1, 190); },
  '😍': () => { for (let i = 0; i < 5; i++) { tone(95, i * 0.62 + 0.05, 0.16, 'sine', 0.3, 55); tone(80, i * 0.62 + 0.25, 0.16, 'sine', 0.22, 48); } tone(660, 0, 0.5, 'triangle', 0.06, 1320); },
  '😭': () => { for (let i = 0; i < 4; i++) tone(560 - i * 30, 0.1 + i * 0.62, 0.5, 'triangle', 0.09, 330); hiss(0.2, 2.6, 0.06, 'bandpass', 900, 1600, 0.8); tone(200, 2.9, 0.5, 'sine', 0.12, 620); },
  '😡': () => { tone(300, 0, 0.7, 'sawtooth', 0.05, 900); hiss(0.5, 2, 0.12, 'highpass', 3800, 5200, 0.7); tone(1900, 0.6, 1.8, 'sine', 0.05, 2250); },
  '🤯': () => { tone(160, 0, 0.85, 'sawtooth', 0.07, 720); hiss(0.85, 0.7, 0.3, 'lowpass', 1800, 200); tone(90, 0.85, 0.45, 'sine', 0.34, 36); tone(400, 1, 0.6, 'sine', 0.07, 1900); tone(1500, 1.8, 1.3, 'sine', 0.05, 420); tone(150, 3.15, 0.16, 'sine', 0.25, 70); },
  '👏': () => { for (let i = 0; i < 5; i++) { hiss(0.52 + i * 0.44, 0.09, 0.3, 'bandpass', 1500, 700, 0.8); tone(330, 0.52 + i * 0.44, 0.1, 'triangle', 0.1, 140); } },
  '💀': () => { tone(420, 0, 0.34, 'sine', 0.1, 140); tone(85, 0.35, 0.2, 'sine', 0.3, 45); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.85 + i * 0.13, 0.7, 'sine', 0.05)); tone(1300, 2.75, 0.4, 'sine', 0.08, 220); },
  '🤥': () => { // creak, creak, creak; tweet; boing
    [0.25, 0.7, 1.15].forEach((d, i) => { tone(150 + i * 60, d, 0.3, 'sawtooth', 0.05, 330 + i * 130); tone(300 + i * 120, d, 0.3, 'triangle', 0.09, 640 + i * 200); });
    [1.95, 2.1, 2.32].forEach((d) => tone(2500, d, 0.09, 'sine', 0.07, 3500));
    tone(900, 3.02, 0.3, 'triangle', 0.12, 170);
  },
  '🕵️': () => { // whirl, pop, and tiptoe
    tone(240, 0, 0.6, 'sawtooth', 0.05, 1300); tone(1200, 0.6, 0.12, 'triangle', 0.14, 500);
    [196, 233, 262, 277, 262, 233, 196].forEach((f, i) => tone(f, 0.95 + i * 0.32, 0.16, 'triangle', 0.13, f * 0.96));
    tone(900, 3.5, 0.4, 'sawtooth', 0.04, 200);
  },
  '🌶️': () => { // gulp… whistle… fire!
    tone(420, 0.5, 0.18, 'sine', 0.16, 130); tone(500, 0.8, 0.6, 'sine', 0.07, 2100);
    hiss(1.4, 1.5, 0.3, 'lowpass', 2600, 500, 0.6); tone(70, 1.4, 1.4, 'sawtooth', 0.1, 48);
    hiss(3.1, 0.4, 0.08, 'highpass', 4000, 2500);
  }
};

const BUZZ_PITCH = [196, 233, 262, 294, 330, 175, 220, 247];

export const sfx = {
  pop: () => tone(660, 0, 0.12, 'triangle', 0.2, 990),
  bloop: () => tone(420, 0, 0.1, 'sine', 0.18, 720),
  join: () => { tone(523, 0, 0.12, 'triangle'); tone(784, 0.09, 0.12, 'triangle'); tone(1047, 0.18, 0.2, 'triangle', 0.14); },
  ding: () => { tone(1568, 0, 0.6, 'sine', 0.16); tone(2093, 0, 0.45, 'sine', 0.08); },
  pick: () => { tone(392, 0, 0.09, 'square', 0.07); tone(587, 0.07, 0.09, 'square', 0.07); tone(784, 0.14, 0.18, 'square', 0.07); },
  whoosh: () => hiss(0, 0.45, 0.25, 'bandpass', 400, 4000, 1.5),
  buzz: (i = 0) => {
    const f = BUZZ_PITCH[i % BUZZ_PITCH.length];
    tone(f, 0, 0.45, 'sawtooth', 0.13);
    tone(f * 1.5, 0, 0.45, 'square', 0.06);
  },
  open: () => { tone(880, 0, 0.08, 'sine', 0.14); tone(1320, 0.08, 0.14, 'sine', 0.12); },
  correct: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.25, 'triangle', 0.16));
    tone(1568, 0.32, 0.5, 'sine', 0.08);
  },
  applause: (dur = 1.6) => {
    const c = ac();
    if (!c || muted) return;
    for (let i = 0; i < 70; i++) {
      const t = Math.random() * dur;
      hiss(t, 0.05 + Math.random() * 0.05, 0.09 * (1 - t / (dur * 1.3)), 'bandpass', 1200 + Math.random() * 1800, null, 1.2);
    }
  },
  sadTrombone: () => {
    const c = ac();
    if (!c || muted) return;
    const notes = [[392, 0, 0.35], [370, 0.38, 0.35], [349, 0.76, 0.35], [330, 1.14, 1.0]];
    for (const [f, s, d] of notes) {
      const t = c.currentTime + s;
      const o = c.createOscillator();
      const lfo = c.createOscillator();
      const lg = c.createGain();
      const flt = c.createBiquadFilter();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.value = f / 2;
      lfo.frequency.value = d > 0.5 ? 6 : 0;
      lg.gain.value = d > 0.5 ? 4 : 0;
      lfo.connect(lg).connect(o.frequency);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(500, t);
      flt.frequency.linearRampToValueAtTime(1100, t + 0.08);
      flt.frequency.linearRampToValueAtTime(600, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.04);
      g.gain.setValueAtTime(0.22, t + d - 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(flt).connect(g).connect(out());
      o.start(t); lfo.start(t);
      o.stop(t + d + 0.05); lfo.stop(t + d + 0.05);
    }
  },
  wrong: () => { tone(220, 0, 0.16, 'square', 0.1); tone(155, 0.14, 0.32, 'square', 0.1); },
  boom: () => { tone(95, 0, 0.7, 'sine', 0.45, 30); hiss(0, 1.1, 0.45, 'lowpass', 2600, 180); },
  tick: () => tone(1250, 0, 0.04, 'sine', 0.08),
  tock: () => tone(900, 0, 0.05, 'sine', 0.08),
  stamp: () => { tone(110, 0, 0.18, 'sine', 0.35, 50); hiss(0, 0.12, 0.2, 'lowpass', 900); },
  drumroll: (dur = 2) => {
    const c = ac();
    if (!c || muted) return;
    const hits = Math.floor(dur * 22);
    for (let i = 0; i < hits; i++) {
      const t = (i / hits) * dur;
      hiss(t, 0.06, 0.05 + 0.18 * (i / hits), 'bandpass', 1800, null, 0.8);
    }
  },
  // A snare roll that swells, with low tom hits under it (for the winner reveal).
  bigDrumroll: (dur = 2) => {
    const c = ac();
    if (!c || muted) return;
    const hits = Math.floor(dur * 26);
    for (let i = 0; i < hits; i++) {
      const t = (i / hits) * dur;
      hiss(t, 0.05, 0.05 + 0.22 * Math.pow(i / hits, 1.5), 'bandpass', 2200, null, 0.9);
    }
    for (let i = 0; i < Math.floor(dur * 2); i++) tone(95, i * 0.5, 0.18, 'sine', 0.12 + i * 0.03, 60);
  },
  crash: () => { hiss(0, 1.6, 0.26, 'highpass', 5000, 3000, 0.5); tone(70, 0, 0.3, 'sine', 0.3, 40); },
  rise: () => tone(220, 0, 0.9, 'sawtooth', 0.07, 880),
  reveal: () => { tone(330, 0, 0.12, 'triangle', 0.14); tone(494, 0.1, 0.12, 'triangle', 0.14); tone(659, 0.2, 0.4, 'triangle', 0.14); },
  fanfare: () => {
    const seq = [[523, 0, 0.15], [523, 0.16, 0.08], [523, 0.26, 0.08], [659, 0.36, 0.2], [523, 0.58, 0.15], [659, 0.75, 0.15], [784, 0.92, 0.7]];
    for (const [f, s, d] of seq) { tone(f, s, d, 'square', 0.08); tone(f * 2, s, d, 'triangle', 0.05); }
    [523, 659, 784].forEach((f) => tone(f, 0.92, 0.9, 'sawtooth', 0.04));
  },
  react: () => tone(900 + Math.random() * 500, 0, 0.08, 'sine', 0.07, 1500),
  // Cartoon noises for the emotes (lib/emotes.js), in step with what the character does
  emote: (e) => EMOTE_SOUND[e]?.(),
  /** A camera: click-clack, and the flash fizzing out. */
  shutter: () => { hiss(0, 0.05, 0.4, 'highpass', 3200); tone(1900, 0, 0.03, 'square', 0.08); hiss(0.09, 0.07, 0.32, 'bandpass', 1800, 900, 1.2); tone(3200, 0.12, 0.5, 'sine', 0.035, 6400); },
  // falling whistle + thunk, for a map pin landing
  pinDrop: () => { tone(1500, 0, 0.32, 'sine', 0.1, 450); tone(170, 0.3, 0.16, 'sine', 0.32, 60); hiss(0.3, 0.08, 0.12, 'lowpass', 1200); },
  // Studio-grade broadcast wipe: silky air sweep + warm harmonic sparkle chord
  stageWipe: () => {
    hiss(0, 0.48, 0.18, 'bandpass', 320, 3400, 1.4);
    hiss(0.08, 0.36, 0.1, 'highpass', 2400, 5200, 0.9);
    tone(140, 0, 0.24, 'sine', 0.16, 260);
    [523.25, 659.25, 783.99, 1174.66].forEach((f, i) => tone(f, 0.05 + i * 0.035, 0.34, 'sine', 0.065));
  },
  // Crisp tactile broadcast detent + bright shimmer when switching games in the lobby
  modeSwitch: () => {
    tone(320, 0, 0.045, 'triangle', 0.14, 520);
    tone(783.99, 0.03, 0.16, 'sine', 0.11, 1046.5);
    tone(1567.98, 0.06, 0.24, 'sine', 0.055);
  },
  // Joyful ascending chime + bell sparkle when a player finishes making their 3D character
  playerReady: () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.055, 0.28, 'triangle', 0.11));
    tone(2093, 0.22, 0.42, 'sine', 0.055);
  },
  // Dramatic warm studio swell + crystalline accent
  spotlight: () => {
    tone(110, 0, 0.38, 'sine', 0.18, 165);
    tone(880, 0.06, 0.32, 'sine', 0.08, 1318.5);
  }
};
