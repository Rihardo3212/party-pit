// Player characters: chunky toy figures built from parts on the phone.
// A character is a small object of numbers (part index or palette index), so it fits the
// database as-is (Firebase keeps 0) and the TV can draw it live with any face or pose.
// charSvg() returns the SVG as a string: Character.svelte shows it, the Pin Drop map uses it as a marker.

export const SKINS = ['#ffe3cc', '#f8cca4', '#eab184', '#d39766', '#b0764b', '#8a5734', '#5e3d27', '#86d97e', '#7cc6f7', '#c6a2f7', '#ff9fbd', '#b7bcc9'];
export const HAIR_COLORS = ['#231915', '#4e2f1d', '#83532a', '#c68a3d', '#f1cf6a', '#f3ead8', '#9aa0aa', '#d4432e', '#ff6fae', '#4f7cff', '#35c776', '#9b5cff', '#ff9a1f', '#151a33'];
export const EYE_COLORS = ['#3b2a20', '#73512f', '#2f80ed', '#22a35a', '#6f8090', '#9b51e0', '#e0213a', '#e8a200'];
export const COLORS = ['#ff3b4f', '#ff8a00', '#ffc400', '#22c55e', '#14b8a6', '#2f8cff', '#6d5dfc', '#c04cfd', '#ff5fa2', '#ffffff', '#9aa4b8', '#2b2240', '#8b5a2b', '#1e3a8a'];

// How many choices each part has (index 0 = "none" for the optional ones).
export const PARTS = { hd: 6, hr: 14, ey: 8, br: 7, no: 6, mo: 8, fh: 7, mk: 6, gl: 8, ht: 11, ex: 9, tp: 7, ps: 6, bg: 16 };
// Which palette each color key uses.
export const PALETTE = { sk: SKINS, hc: HAIR_COLORS, ec: EYE_COLORS, kc: COLORS, xc: COLORS, tc: COLORS, pc: COLORS };
export const POSES = ['wave', 'flex', 'cheer', 'dab', 'jump', 'peace'];
export const POSE_NAMES = ['Wave', 'Flex', 'Cheer', 'Dab', 'Jump', 'Peace'];

// Sliders for placing face parts (0-20, 10 = normal). Wide ranges on purpose: goofy faces welcome.
export const ADJ_MAX = 20;
export const ADJUST = {
  ey: [['eyY', 'Height'], ['eyX', 'Spacing'], ['eyS', 'Size'], ['eyR', 'Tilt'], ['eyW', 'Wonky']],
  br: [['brY', 'Height'], ['brR', 'Tilt'], ['brS', 'Size']],
  no: [['noY', 'Height'], ['noS', 'Size']],
  mo: [['moY', 'Height'], ['moS', 'Size'], ['moW', 'Width'], ['moR', 'Tilt']],
  gl: [['glY', 'Height'], ['glS', 'Size'], ['glR', 'Tilt']],
  ht: [['htY', 'Height'], ['htS', 'Size'], ['htR', 'Tilt']],
  ex: [['exY', 'Height'], ['exS', 'Size'], ['exR', 'Tilt']]
};
const ADJ_KEYS = Object.values(ADJUST).flat().map(([k]) => k);

export const isChar = (x) => !!x && typeof x === 'object' && x.v === 1;

// Only known keys, whole numbers in range: what a phone sends is cleaned before it is used.
export function cleanChar(c) {
  if (!c || typeof c !== 'object') return null;
  const out = { v: 1 };
  const all = { ...PARTS, ...Object.fromEntries(Object.entries(PALETTE).map(([k, p]) => [k, p.length])) };
  for (const [k, n] of Object.entries(all)) {
    const x = Math.floor(Number(c[k]));
    out[k] = Number.isFinite(x) && x >= 0 && x < n ? x : 0;
  }
  for (const k of ADJ_KEYS) {
    const x = Math.round(Number(c[k]));
    out[k] = Number.isFinite(x) ? Math.min(ADJ_MAX, Math.max(0, x)) : 10; // older characters: normal
  }
  return out;
}

const ri = (n) => Math.floor(Math.random() * n);
const maybe = (p, n) => (Math.random() < p ? 1 + ri(n - 1) : 0);

export function randomChar() {
  return {
    v: 1,
    sk: Math.random() < 0.85 ? ri(7) : 7 + ri(SKINS.length - 7),
    hd: ri(PARTS.hd),
    hr: Math.random() < 0.06 ? 0 : 1 + ri(PARTS.hr - 1),
    hc: Math.random() < 0.7 ? ri(7) : ri(HAIR_COLORS.length),
    ey: ri(PARTS.ey),
    ec: ri(EYE_COLORS.length),
    br: 1 + ri(PARTS.br - 1),
    no: ri(PARTS.no - 1),
    mo: ri(PARTS.mo),
    fh: maybe(0.25, PARTS.fh),
    mk: maybe(0.35, PARTS.mk),
    gl: maybe(0.3, PARTS.gl),
    ht: maybe(0.35, PARTS.ht),
    kc: ri(COLORS.length),
    ex: maybe(0.2, PARTS.ex),
    xc: ri(COLORS.length),
    tp: ri(PARTS.tp),
    tc: ri(COLORS.length),
    pc: ri(COLORS.length),
    ps: ri(PARTS.ps),
    bg: Math.random() < 0.4 ? 0 : 1 + ri(PARTS.bg - 1),
    // mostly normal faces, now and then a little off
    ...Object.fromEntries(ADJ_KEYS.map((k) => [k, Math.random() < 0.15 ? 7 + ri(7) : 10]))
  };
}

// A fresh start in the maker: a random face, but nothing on yet (no hat, glasses, extras,
// beard or marks), a plain backdrop and every slider at normal.
export function plainChar() {
  return { ...randomChar(), fh: 0, mk: 0, gl: 0, ht: 0, ex: 0, bg: 0, ...Object.fromEntries(ADJ_KEYS.map((k) => [k, 10])) };
}

// Every slider pushed somewhere silly.
export function goofyFace(c) {
  const out = { ...c };
  for (const k of ADJ_KEYS) out[k] = Math.random() < 0.5 ? ri(5) : ADJ_MAX - ri(5);
  out.eyR = 10 + (Math.random() < 0.5 ? -1 : 1) * (2 + ri(8));
  return out;
}

/* ---------- saved on this phone ---------- */

const KEY = 'bb-char';
export function loadChar() {
  try { return cleanChar(JSON.parse(localStorage.getItem(KEY))); } catch { return null; }
}
export function storeChar(c) {
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* private mode */ }
}

/* ---------- avatars with live faces ---------- */

// The avatars map from the database, plus each player's current mood and a group shot for every team.
export function liveAvatars(avatars, s, moods = {}) {
  const out = {};
  for (const [id, a] of Object.entries(avatars || {})) {
    if (!isChar(a)) { out[id] = a; continue; }
    const unit = s?.players?.[id]?.unit;
    out[id] = { ...a, mood: moods[id] || (unit && moods[unit]) || 'idle' };
  }
  if (s?.teamMode) {
    for (const uid of s.unitOrder || []) {
      const u = s.units?.[uid];
      if (!u) continue;
      out[uid] = { group: (u.members || []).map((m) => out[m]).filter(isChar), mood: moods[uid] || 'idle', color: u.color, emoji: u.emoji };
    }
  }
  return out;
}

/* ---------- drawing ---------- */

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// amt > 0 mixes toward white, < 0 toward black.
export function shade(c, amt) {
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  return '#' + hex(c).map((v) => Math.round(v + (t - v) * p).toString(16).padStart(2, '0')).join('');
}

const INK = '#2b2240';
const LIP = '#5a1f2b';
const TONGUE = '#ff7b93';
const GOLD = '#ffc400';

const HEADS = [
  'M100 36C137 36 166 62 166 100C166 140 137 166 100 166C63 166 34 140 34 100C34 62 63 36 100 36Z',
  'M100 30C135 30 158 58 158 98C158 142 132 170 100 170C68 170 42 142 42 98C42 58 65 30 100 30Z',
  'M76 36H124C150 36 166 52 166 78V134C166 155 154 166 134 166H66C46 166 34 155 34 134V78C34 52 50 36 76 36Z',
  'M100 38C132 38 152 60 158 94C166 136 148 168 100 168C52 168 34 136 42 94C48 60 68 38 100 38Z',
  'M100 36C140 36 166 60 166 96C166 130 138 158 100 170C62 158 34 130 34 96C34 60 60 36 100 36Z',
  'M100 42C143 42 172 64 172 100C172 138 142 160 100 160C58 160 28 138 28 100C28 64 57 42 100 42Z'
];

// How hair and ears fit each head: [hair width scale, hair up/down shift, ear distance from the middle]
const HEAD_FIT = [[1, 0, 66], [0.9, -6, 58], [1.08, 1, 67], [0.92, 2, 61], [1, 0, 66], [1.09, 6, 72]];
const hairFit = (c) => { const [sx, dy] = HEAD_FIT[c.hd] || HEAD_FIT[0]; return about(100, 100, `translate(0 ${dy}) scale(${sx} 1)`); };
function earsSvg(c, K) {
  const e = (HEAD_FIT[c.hd] || HEAD_FIT[0])[2];
  const L = 100 - e, R = 100 + e, d = shade(K.skin, -0.14);
  return `<circle cx="${L}" cy="106" r="12.5" fill="${K.skin}"/><circle cx="${R}" cy="106" r="12.5" fill="${K.skin}"/><circle cx="${L}" cy="106" r="6" fill="${d}"/><circle cx="${R}" cy="106" r="6" fill="${d}"/>`;
}

// Hair: [behind the head, over the head]
const SHORT = 'M30 104C26 52 60 22 100 22C140 22 174 52 170 104C164 84 156 70 146 64C126 72 92 74 66 62C50 70 38 84 30 104Z';
const HAIR = [
  ['', ''],
  ['', SHORT],
  ['', 'M34 96C32 54 62 30 100 30C138 30 168 54 166 96C160 74 146 60 100 58C54 60 40 74 34 96Z'],
  ['', 'M30 104C28 70 36 52 44 44L38 18L62 34L70 6L88 28L100 0L112 28L130 6L138 34L162 18L156 44C164 52 172 70 170 104C164 84 154 70 140 64C120 72 84 74 62 62C48 70 36 84 30 104Z'],
  ['CLOUD', 'M38 98C34 60 60 36 100 36C140 36 166 60 162 98C156 82 146 74 134 72C126 80 112 82 100 76C88 82 74 80 66 72C54 74 44 82 38 98Z'],
  ['M34 96C30 40 170 40 166 96L172 212C150 224 50 224 28 212Z', 'M30 112C24 50 62 22 100 22C138 22 176 50 170 112C164 90 156 74 140 62C118 64 96 56 84 46C76 62 56 74 44 80C38 90 32 100 30 112Z'],
  ['M30 100C26 40 174 40 170 100L172 158C160 172 140 172 132 164H68C60 172 40 172 28 158Z', 'M30 120C24 52 60 22 100 22C140 22 176 52 170 120C166 100 162 86 156 76H44C38 86 34 100 30 120Z'],
  ['M148 66C192 64 204 120 184 176C180 146 172 116 150 100Z', SHORT],
  ['BUN', 'M32 100C28 50 62 26 100 26C138 26 172 50 168 100C160 76 140 60 100 58C60 60 40 76 32 100Z'],
  ['', 'M84 72C80 40 88 6 100 -4C112 6 120 40 116 72C110 66 90 66 84 72Z'],
  ['', 'M30 104C26 50 64 22 104 22C150 22 176 50 170 104C166 86 160 74 150 66C130 76 96 86 58 84C78 74 88 64 90 56C70 64 48 80 30 104Z'],
  ['PIGTAILS', 'M34 100C30 50 64 26 100 26C136 26 170 50 166 100C158 72 132 54 100 52C68 54 42 72 34 100Z'],
  ['M32 96C28 40 172 40 168 96C176 130 160 150 176 180C164 210 146 200 140 216H60C54 200 36 210 24 180C40 150 24 130 32 96Z', 'M30 116C24 50 62 22 100 22C138 22 176 50 170 116C164 92 150 66 100 52C50 66 36 92 30 116Z'],
  ['', 'M30 104C24 60 50 26 86 22L78 8L100 18L112 4L118 22C150 24 176 52 170 104L160 80L150 94L144 70C124 78 100 66 92 72L84 60L70 82L62 66L50 92L44 78Z']
];

function star(cx, cy, r, inner = 0.45, n = 5) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI / n) * i - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }
  return d + 'Z';
}
const heart = (x, y, s) =>
  `M${x} ${y + 9 * s}C${x - 20 * s} ${y - 2 * s} ${x - 14 * s} ${y - 16 * s} ${x} ${y - 7 * s}C${x + 14 * s} ${y - 16 * s} ${x + 20 * s} ${y - 2 * s} ${x} ${y + 9 * s}Z`;

// Where the face parts sit, from the sliders (10 = normal).
const off = (c, k) => (c[k] ?? 10) - 10;
const grow = (v, down, up) => 1 + v * (v < 0 ? down : up);
const about = (x, y, t) => `translate(${x} ${y}) ${t} translate(${-x} ${-y})`;
function faceLayout(c) {
  const half = Math.max(0, 24 + off(c, 'eyX') * 2.8);
  const y = 100 - off(c, 'eyY') * 3.4; // slider right = higher
  const s = grow(off(c, 'eyS'), 0.055, 0.11);
  const r = off(c, 'eyR') * 4;
  const w = off(c, 'eyW');
  return {
    L: { x: 100 - half, y: y - w * 2.2, s: s * (1 - w * 0.03), r: -r },
    R: { x: 100 + half, y: y + w * 2.2, s: s * (1 + w * 0.03), r },
    half, y, s
  };
}

function eye(x, y, c, K, mood, side) {
  const g = (inner) => `<g class="eye" style="transform-origin:${x}px ${y}px">${inner}</g>`;
  if (mood === 'happy' || mood === 'cheer')
    return `<path d="M${x - 10} ${y + 3}Q${x} ${y - 10} ${x + 10} ${y + 3}" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  if (mood === 'shock')
    return g(`<circle cx="${x}" cy="${y}" r="13" fill="#fff"/><circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`);
  const round = (r = 11, ir = 7.5) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x}" cy="${y + 1}" r="${ir}" fill="${K.eye}"/><circle cx="${x}" cy="${y + 1}" r="${ir / 2}" fill="#1b1530"/><circle cx="${x + 3}" cy="${y - 2.5}" r="2.6" fill="#fff"/>`;
  switch (c.ey) {
    case 0: return g(`<ellipse cx="${x}" cy="${y}" rx="5.5" ry="7.5" fill="${INK}"/><circle cx="${x + 2}" cy="${y - 3}" r="2" fill="#fff"/>`);
    case 1: return g(round());
    case 2: case 7: return g(
      `<ellipse cx="${x}" cy="${y}" rx="13" ry="15" fill="#fff"/><ellipse cx="${x}" cy="${y + 2}" rx="9.5" ry="10.5" fill="${K.eye}"/><circle cx="${x}" cy="${y + 2}" r="4.6" fill="#1b1530"/>` +
      (c.ey === 7 ? `<path d="${star(x + 3, y - 3, 5.5, 0.35, 4)}" fill="#fff"/>` : `<circle cx="${x + 4}" cy="${y - 3}" r="3.5" fill="#fff"/>`) +
      `<circle cx="${x - 3.5}" cy="${y + 6}" r="1.6" fill="#fff"/>`);
    case 3: return g(round() + `<path d="M${x - 12.5} ${y + 1}A12.5 12.5 0 0 1 ${x + 12.5} ${y + 1}Z" fill="${shade(K.skin, -0.08)}"/><path d="M${x - 12} ${y + 1}H${x + 12}" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`);
    case 4: return g(`<path d="M${x - 13} ${y}C${x - 6} ${y - 11} ${x + 6} ${y - 11} ${x + 13} ${y}C${x + 6} ${y + 9} ${x - 6} ${y + 9} ${x - 13} ${y}Z" fill="#fff"/><circle cx="${x}" cy="${y}" r="6.5" fill="${K.eye}"/><circle cx="${x}" cy="${y}" r="3.2" fill="#1b1530"/><circle cx="${x + 2.4}" cy="${y - 2.2}" r="1.8" fill="#fff"/>`);
    case 5: return g(round() + [[8, -8, 14, -13], [2, -11, 4, -17], [-4, -10, -7, -15]].map(([a, b, c2, d]) => `<path d="M${x + side * a} ${y + b}L${x + side * c2} ${y + d}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`).join(''));
    default: return g(`<ellipse cx="${x}" cy="${y}" rx="12" ry="6.5" fill="#fff"/><circle cx="${x}" cy="${y}" r="5" fill="${K.eye}"/><circle cx="${x}" cy="${y}" r="2.4" fill="#1b1530"/>`);
  }
}

function brows(c, K, mood, F) {
  const col = shade(K.hair, -0.25);
  if (!c.br) return '';
  const bs = grow(off(c, 'brS'), 0.07, 0.07);
  const by = (e) => e.y - 20 * Math.max(0.75, e.s) - off(c, 'brY') * 2.6;
  const bt = off(c, 'brR') * 3;
  const dy = mood === 'shock' ? -8 : mood === 'happy' || mood === 'cheer' ? -3 : 0;
  const tilt = mood === 'sad' ? -16 : mood === 'shock' ? -4 : 0;
  if (c.br === 5) {
    const t = mood === 'sad' ? 'M64 82Q82 70 100 72Q118 70 136 82' : 'M64 80Q82 72 100 78Q118 72 136 80';
    const tr = about(100, 78, `translate(0 ${dy + (by(F.L) + by(F.R)) / 2 - 80}) scale(${Math.max(0.3, F.half / 24)} ${bs})`);
    return `<path d="${t}" transform="${tr}" stroke="${col}" stroke-width="6.5" fill="none" stroke-linecap="round"/>`;
  }
  const shapes = {
    1: `<path d="M-10 2Q0 -4 10 0" stroke="${col}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`,
    2: `<path d="M-10 2Q0 -4 10 0" stroke="${col}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    3: `<path d="M-11 -3L10 4" stroke="${col}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`,
    4: `<path d="M-14 4C-12 -7 10 -9 14 0C8 2 -3 1 -14 4Z" fill="${col}"/>`,
    6: `<ellipse cx="0" cy="0" rx="5.5" ry="3.8" fill="${col}"/>`
  };
  const s = shapes[c.br] || '';
  return `<g transform="translate(${F.L.x} ${by(F.L) + dy}) rotate(${tilt - bt + F.L.r * 0.5}) scale(${bs})">${s}</g><g transform="translate(${F.R.x} ${by(F.R) + dy}) scale(-1 1) rotate(${tilt - bt - F.R.r * 0.5}) scale(${bs})">${s}</g>`;
}

function nose(c, K) {
  const d = shade(K.skin, -0.16);
  switch (c.no) {
    case 0: return `<ellipse cx="100" cy="118" rx="6.5" ry="5" fill="${d}"/><circle cx="98" cy="116" r="1.8" fill="${shade(K.skin, 0.35)}"/>`;
    case 1: return `<circle cx="100" cy="117" r="9.5" fill="${shade(K.skin, -0.1)}"/><circle cx="97" cy="113.5" r="3" fill="${shade(K.skin, 0.35)}"/>`;
    case 2: return `<path d="M101 102L93 122H104" stroke="${shade(K.skin, -0.32)}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 3: return `<ellipse cx="100" cy="119" rx="12.5" ry="7" fill="${d}"/><circle cx="95" cy="121" r="2.2" fill="${shade(K.skin, -0.42)}"/><circle cx="105" cy="121" r="2.2" fill="${shade(K.skin, -0.42)}"/>`;
    case 4: return `<circle cx="95.5" cy="119" r="2.6" fill="${shade(K.skin, -0.4)}"/><circle cx="104.5" cy="119" r="2.6" fill="${shade(K.skin, -0.4)}"/>`;
    default: return `<ellipse cx="100" cy="119" rx="13" ry="9" fill="#ff9fbd"/><ellipse cx="95" cy="119" rx="2.6" ry="3.4" fill="#c2577a"/><ellipse cx="105" cy="119" rx="2.6" ry="3.4" fill="#c2577a"/>`;
  }
}

function mouth(c, mood) {
  const line = (d, w = 4) => `<path d="${d}" stroke="${LIP}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  if (mood === 'happy' || mood === 'cheer') c = { ...c, mo: 4 };
  if (mood === 'sad') return line('M88 145Q100 133 112 145');
  if (mood === 'shock') return `<ellipse cx="100" cy="142" rx="9" ry="12" fill="${LIP}"/><ellipse cx="100" cy="148" rx="5.5" ry="4" fill="${TONGUE}"/>`;
  switch (c.mo) {
    case 0: return line('M86 134Q100 148 114 134');
    case 1: return `<path d="M84 132Q100 156 116 132Z" fill="${LIP}"/><path d="M85 132.5H115Q114 137.5 112 139H88Q86 137.5 85 132.5Z" fill="#fff"/>`;
    case 2: return line('M88 139Q104 143 116 130');
    case 3: return line('M90 138H110');
    case 4: return `<path d="M82 130Q100 164 118 130Z" fill="${LIP}"/><path d="M83 130.5H117Q116 135 114 136H86Q84 135 83 130.5Z" fill="#fff"/><ellipse cx="100" cy="143" rx="8" ry="4.2" fill="${TONGUE}"/>`;
    case 5: return `<path d="M95 139Q95 154 100 154Q105 154 105 139Z" fill="${TONGUE}"/>` + line('M86 134Q100 148 114 134');
    case 6: return line('M86 134Q100 148 114 134') + `<rect x="94.5" y="139.5" width="11" height="8" rx="2" fill="#fff" stroke="${LIP}" stroke-width="1.4"/><path d="M100 140V147" stroke="${LIP}" stroke-width="1.2"/>`;
    default: return `<ellipse cx="100" cy="139" rx="5.5" ry="6.5" fill="${LIP}"/>`;
  }
}

function beardBack(c, K) {
  const h = K.hair;
  switch (c.fh) {
    case 1: return `<path d="M44 122C52 160 80 170 100 170C120 170 148 160 156 122C146 140 126 152 100 152C74 152 54 140 44 122Z" fill="${h}" opacity="0.3"/>`;
    case 4: return `<path d="M89 150C91 166 109 166 111 150C105 154 95 154 89 150Z" transform="translate(0 ${-off(c, 'moY') * 2.4})" fill="${h}"/>`;
    case 5: return `<path d="M38 110C40 158 70 180 100 180C130 180 160 158 162 110C154 124 146 130 136 130C128 150 118 154 100 154C82 154 72 150 64 130C54 130 46 124 38 110Z" fill="${h}"/>`;
    case 6: return `<path d="M38 106C42 158 72 176 100 176C128 176 158 158 162 106H155C152 150 126 166 100 166C74 166 48 150 45 106Z" fill="${h}"/>`;
    default: return '';
  }
}
function moustache(c, K) {
  const h = K.hair;
  if (c.fh === 2 || c.fh === 5) return `<path d="M100 130C92 123 77 125 73 134C84 131 92 136 100 134C108 136 116 131 127 134C123 125 108 123 100 130Z" fill="${h}"/>`;
  if (c.fh === 3) return `<path d="M100 129C90 122 76 126 70 132C64 136 62 128 57 125C57 136 66 141 74 137C84 134 92 135 100 134C108 135 116 134 126 137C134 141 143 136 143 125C138 128 136 136 130 132C124 126 110 122 100 129Z" fill="${h}"/>`;
  return '';
}

function marks(c, K) {
  switch (c.mk) {
    case 1: return [[64, 117], [71, 123], [61, 125], [136, 117], [129, 123], [139, 125]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="${shade(K.skin, -0.32)}"/>`).join('');
    case 2: return `<ellipse cx="63" cy="124" rx="10" ry="6" fill="#ff5f87" opacity="0.4"/><ellipse cx="137" cy="124" rx="10" ry="6" fill="#ff5f87" opacity="0.4"/>`;
    case 3: return `<path d="M56 116L72 119M56 125L72 127M144 116L128 119M144 125L128 127" stroke="${K.x}" stroke-width="4.5" stroke-linecap="round"/>`;
    case 4: return `<path d="${star(137, 126, 8)}" fill="${GOLD}"/>`;
    case 5: return `<circle cx="127" cy="131" r="2.5" fill="${shade(K.skin, -0.5)}"/>`;
    default: return '';
  }
}

function glasses(c, F) {
  if (!c.gl) return '';
  const avgY = (F.L.y + F.R.y) / 2;
  const sx = Math.min(2.2, Math.max(0.4, F.half / 24));
  const sy = Math.min(1.7, Math.max(0.7, (F.L.s + F.R.s) / 2));
  const tilt = Math.atan2(F.R.y - F.L.y, Math.max(1, F.R.x - F.L.x)) * 180 / Math.PI;
  const own = about(100, avgY, `translate(0 ${-off(c, 'glY') * 2.6}) rotate(${off(c, 'glR') * 3}) scale(${grow(off(c, 'glS'), 0.05, 0.08)})`);
  return `<g transform="${own}"><g transform="${about(100, 100, `translate(0 ${avgY - 100}) rotate(${tilt}) scale(${sx} ${sy})`)}">${lenses(c)}</g></g>`;
}
function lenses(c) {
  const frame = (shape) => shape + `<path d="M91 99Q100 93 109 99" stroke="${INK}" stroke-width="3.5" fill="none"/>`;
  switch (c.gl) {
    case 1: return frame(`<circle cx="76" cy="100" r="15" fill="#fff" fill-opacity="0.15" stroke="${INK}" stroke-width="3.5"/><circle cx="124" cy="100" r="15" fill="#fff" fill-opacity="0.15" stroke="${INK}" stroke-width="3.5"/>`);
    case 2: return frame(`<rect x="60" y="88" width="32" height="24" rx="6" fill="#fff" fill-opacity="0.15" stroke="${INK}" stroke-width="3.5"/><rect x="108" y="88" width="32" height="24" rx="6" fill="#fff" fill-opacity="0.15" stroke="${INK}" stroke-width="3.5"/>`);
    case 3: return frame(`<rect x="57" y="88" width="37" height="24" rx="10" fill="#1b1530"/><rect x="106" y="88" width="37" height="24" rx="10" fill="#1b1530"/><path d="M64 95L72 95M113 95L121 95" stroke="#fff" stroke-opacity="0.5" stroke-width="3" stroke-linecap="round"/>`);
    case 4: return frame(`<path d="${star(76, 101, 19, 0.55)}" fill="#ff5fa2" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="${star(124, 101, 19, 0.55)}" fill="#ff5fa2" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`);
    case 5: return `<circle cx="124" cy="100" r="15" fill="#fff" fill-opacity="0.2" stroke="${GOLD}" stroke-width="4"/><path d="M138 106Q152 140 142 170" stroke="${GOLD}" stroke-width="2" fill="none"/>`;
    case 6: return frame(`<rect x="59" y="89" width="34" height="22" rx="4" fill="#fff" fill-opacity="0.15" stroke="#1b1530" stroke-width="7"/><rect x="107" y="89" width="34" height="22" rx="4" fill="#fff" fill-opacity="0.15" stroke="#1b1530" stroke-width="7"/>`);
    case 7: return frame(`<path d="${heart(76, 101, 1.15)}" fill="#e0213a" stroke="${INK}" stroke-width="2.5"/><path d="${heart(124, 101, 1.15)}" fill="#e0213a" stroke="${INK}" stroke-width="2.5"/>`);
    default: return '';
  }
}

function hat(c, K, id) {
  const k = K.hat, d = shade(K.hat, -0.25), l = shade(K.hat, 0.3);
  switch (c.ht) {
    case 1: return `<path d="M34 78C34 22 166 22 166 78Z" fill="url(#${id('hat')})"/><ellipse cx="100" cy="80" rx="74" ry="11" fill="${d}"/><circle cx="100" cy="30" r="5" fill="${d}"/>`;
    case 2: return `<path d="M30 88C30 14 170 14 170 88Z" fill="url(#${id('hat')})"/><rect x="27" y="70" width="146" height="22" rx="11" fill="${d}"/><circle cx="100" cy="14" r="14" fill="#fff"/>`;
    case 3: return `<path d="M44 62L46 14L72 40L100 6L128 40L154 14L156 62Z" fill="${GOLD}" stroke="#c98a00" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="48" r="6" fill="#e0213a"/><circle cx="72" cy="52" r="4.5" fill="#2f8cff"/><circle cx="128" cy="52" r="4.5" fill="#22c55e"/>`;
    case 4: return `<rect x="60" y="-28" width="80" height="76" rx="6" fill="url(#${id('hat')})"/><rect x="60" y="30" width="80" height="12" fill="${l}"/><ellipse cx="100" cy="48" rx="66" ry="11" fill="${d}"/>`;
    case 5: return `<path d="M58 52C56 8 80 0 100 14C120 0 144 8 142 52Z" fill="url(#${id('hat')})"/><path d="M58 44H142V52H58Z" fill="${d}"/><path d="M8 52C40 66 160 66 192 52C188 72 150 80 100 80C50 80 12 72 8 52Z" fill="${shade(K.hat, -0.1)}"/>`;
    case 6: return `<path d="M32 74C60 60 140 60 168 74V88C140 76 60 76 32 88Z" fill="${k}"/><path d="M40 72C70 64 130 64 160 72" stroke="${l}" stroke-width="2.5" fill="none" stroke-dasharray="6 6"/>`;
    case 7: return `<g transform="rotate(-12 100 40)"><path d="M70 44L100 -26L130 44Z" fill="url(#${id('hat')})"/><circle cx="92" cy="16" r="4" fill="#fff"/><circle cx="108" cy="30" r="4" fill="#fff"/><circle cx="100" cy="-4" r="3.5" fill="#fff"/><circle cx="100" cy="-28" r="9" fill="${GOLD}"/></g>`;
    case 8: return `<g transform="translate(132 40) rotate(18)"><path d="M0 0L-26 -16L-26 16Z M0 0L26 -16L26 16Z" fill="${k}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/><circle r="7" fill="${d}"/></g>`;
    case 9: return `<path d="M38 70C38 18 162 18 162 70Z" fill="${k}"/><path d="M100 22V70H162C162 40 136 22 100 22Z" fill="${shade(K.hat, -0.2)}"/><path d="M38 70C38 40 64 22 100 22V70Z" fill="${l}"/><rect x="97" y="8" width="6" height="16" fill="${INK}"/><g class="prop" style="transform-origin:100px 8px"><ellipse cx="82" cy="8" rx="18" ry="5" fill="#ff3b4f"/><ellipse cx="118" cy="8" rx="18" ry="5" fill="#2f8cff"/></g><circle cx="100" cy="8" r="4" fill="${GOLD}"/>`;
    case 10: return [[40, 70, '#ff5fa2'], [56, 50, GOLD], [76, 38, '#ffffff'], [100, 33, '#ff5fa2'], [124, 38, GOLD], [144, 50, '#ffffff'], [160, 70, '#ff5fa2']].map(([x, y, f]) => `<g transform="translate(${x} ${y})"><path d="${star(0, 0, 11, 0.6, 5)}" fill="${f}" stroke="${d}" stroke-width="2" stroke-linejoin="round"/><circle r="3.5" fill="${k}"/></g>`).join('');
    default: return '';
  }
}

// Extras behind the head (ears, antennae) and on top of it (horns, halo).
function extraBack(c, K) {
  const x = K.x, d = shade(K.x, -0.2);
  switch (c.ex) {
    case 1: return `<path d="M40 76L40 14L88 44Z" fill="${x}"/><path d="M160 76L160 14L112 44Z" fill="${x}"/><path d="M48 60L48 30L72 46Z" fill="#ff9fbd"/><path d="M152 60L152 30L128 46Z" fill="#ff9fbd"/>`;
    case 2: return `<ellipse cx="74" cy="-4" rx="15" ry="46" transform="rotate(-10 74 40)" fill="${x}"/><ellipse cx="126" cy="-4" rx="15" ry="46" transform="rotate(10 126 40)" fill="${x}"/><ellipse cx="74" cy="0" rx="7" ry="32" transform="rotate(-10 74 40)" fill="#ff9fbd"/><ellipse cx="126" cy="0" rx="7" ry="32" transform="rotate(10 126 40)" fill="#ff9fbd"/>`;
    case 3: return `<circle cx="46" cy="50" r="21" fill="${x}"/><circle cx="154" cy="50" r="21" fill="${x}"/><circle cx="46" cy="50" r="11" fill="${d}"/><circle cx="154" cy="50" r="11" fill="${d}"/>`;
    case 5: return `<path d="M84 44Q76 16 66 -6M116 44Q124 16 134 -6" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="66" cy="-8" r="9" fill="${x}"/><circle cx="134" cy="-8" r="9" fill="${x}"/>`;
    default: return '';
  }
}
function extraFront(c, K) {
  const x = K.x;
  switch (c.ex) {
    case 4: return `<path d="M64 46C54 26 58 8 72 0C68 18 74 30 84 40Z" fill="${x}"/><path d="M136 46C146 26 142 8 128 0C132 18 126 30 116 40Z" fill="${x}"/>`;
    case 6: return `<ellipse cx="100" cy="4" rx="40" ry="10" fill="none" stroke="${GOLD}" stroke-width="7"/>`;
    case 7: return `<path d="M88 46L100 -20L112 46Z" fill="${x}" stroke="${shade(x, -0.25)}" stroke-width="2" stroke-linejoin="round"/><path d="M91 32L108 26M94 16L105 11M97 2L102 0" stroke="${shade(x, -0.3)}" stroke-width="2.5" stroke-linecap="round"/>`;
    default: return '';
  }
}

function hairBack(c, K, id) {
  const k = HAIR[c.hr][0];
  const f = `url(#${id('hair')})`;
  if (!k) return '';
  if (k === 'CLOUD') return [[100, 50, 48], [56, 72, 36], [144, 72, 36], [42, 110, 30], [158, 110, 30], [70, 38, 30], [130, 38, 30]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join('');
  if (k === 'BUN') return `<circle cx="100" cy="20" r="23" fill="${f}"/>`;
  if (k === 'PIGTAILS') return `<circle cx="26" cy="128" r="22" fill="${f}"/><circle cx="174" cy="128" r="22" fill="${f}"/><circle cx="40" cy="116" r="6" fill="${K.x}"/><circle cx="160" cy="116" r="6" fill="${K.x}"/>`;
  return `<path d="${k}" fill="${f}"/>`;
}

/* ---------- body ---------- */

const TORSO = 'M60 186C60 174 76 168 100 168C124 168 140 174 140 186L144 252C144 260 138 266 130 266H70C62 266 56 260 56 252Z';
const SH = { L: [64, 186], R: [136, 186] };
// Arm shapes per pose: [elbow (curve control point), hand]
const ARMS = {
  idle: { L: [[54, 220], [56, 252]], R: [[146, 220], [144, 252]] },
  wave: { L: [[54, 220], [56, 252]], R: [[178, 182], [174, 126]] },
  flex: { L: [[28, 202], [42, 160]], R: [[172, 202], [158, 160]] },
  cheer: { L: [[48, 150], [38, 112]], R: [[152, 150], [162, 112]] },
  jump: { L: [[48, 150], [38, 112]], R: [[152, 150], [162, 112]] },
  dab: { L: [[40, 160], [16, 126]], R: [[174, 136], [124, 124]] },
  peace: { L: [[54, 220], [56, 252]], R: [[168, 198], [152, 136]] },
  clap: { L: [[68, 236], [95, 214]], R: [[132, 236], [105, 214]] },
  sulk: { L: [[60, 224], [70, 256]], R: [[140, 224], [130, 256]] }
};

function arm(side, pose, c, K) {
  const [sx, sy] = SH[side];
  const [[ex, ey], [hx, hy]] = ARMS[pose][side];
  const skin = K.skin;
  const sleeve = c.tp === 3 || c.tp === 6 ? null : shade(K.top, -0.06);
  let s = `<path d="M${sx} ${sy}Q${ex} ${ey} ${hx} ${hy}" stroke="${skin}" stroke-width="16" fill="none" stroke-linecap="round"/>`;
  if (sleeve) {
    if (c.tp === 0) {
      // T-shirt: a short sleeve (the first part of the curve)
      const t = 0.42;
      const q0 = [sx + (ex - sx) * t, sy + (ey - sy) * t];
      const q1 = [ex + (hx - ex) * t, ey + (hy - ey) * t];
      const b = [q0[0] + (q1[0] - q0[0]) * t, q0[1] + (q1[1] - q0[1]) * t];
      s += `<path d="M${sx} ${sy}Q${q0[0]} ${q0[1]} ${b[0]} ${b[1]}" stroke="${sleeve}" stroke-width="19" fill="none" stroke-linecap="round"/>`;
    } else {
      s += `<path d="M${sx} ${sy}Q${ex} ${ey} ${hx} ${hy}" stroke="${sleeve}" stroke-width="18" fill="none" stroke-linecap="round"/>`;
    }
  }
  if (pose === 'peace' && side === 'R') s += `<path d="M146 128L140 110M155 128L160 110" stroke="${skin}" stroke-width="6" stroke-linecap="round"/>`;
  s += `<circle cx="${hx}" cy="${hy}" r="10.5" fill="${skin}"/><circle cx="${hx - 3}" cy="${hy - 3}" r="3" fill="${shade(skin, 0.35)}" opacity="0.7"/>`;
  const cls = pose === 'wave' && side === 'R' ? 'arm-wave' : pose === 'clap' ? `arm-clap-${side}` : '';
  return `<g class="${cls}" style="transform-origin:${sx}px ${sy}px">${s}</g>`;
}

function body(c, K, id, pose) {
  const top = `url(#${id('top')})`;
  const d = shade(K.top, -0.22);
  const legs = `<rect x="71" y="248" width="25" height="54" rx="11" fill="url(#${id('pants')})"/><rect x="104" y="248" width="25" height="54" rx="11" fill="url(#${id('pants')})"/>` +
    `<ellipse cx="82" cy="304" rx="16" ry="9" fill="${INK}"/><ellipse cx="118" cy="304" rx="16" ry="9" fill="${INK}"/><ellipse cx="78" cy="300" rx="6" ry="2.5" fill="#fff" opacity="0.25"/><ellipse cx="114" cy="300" rx="6" ry="2.5" fill="#fff" opacity="0.25"/>`;
  let t = `<rect x="88" y="150" width="24" height="26" fill="${shade(K.skin, -0.14)}"/>`;
  switch (c.tp) {
    case 1: t += `<path d="M66 180C70 158 130 158 134 180C124 170 76 170 66 180Z" fill="${d}"/><path d="${TORSO}" fill="${top}"/><path d="M92 176V200M108 176V200" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="76" y="226" width="48" height="24" rx="10" fill="${d}" opacity="0.6"/>`; break;
    case 2: t += `<path d="${TORSO}" fill="${top}"/><path d="M86 168L100 184L90 192L78 172Z M114 168L100 184L110 192L122 172Z" fill="#fff"/><circle cx="100" cy="204" r="2.6" fill="${d}"/><circle cx="100" cy="222" r="2.6" fill="${d}"/><circle cx="100" cy="240" r="2.6" fill="${d}"/>`; break;
    case 3: t += `<path d="${TORSO}" fill="${top}"/><path d="M82 168C82 194 118 194 118 168Z" fill="${K.skin}"/><path d="M60 182C62 174 70 170 76 169V188H60Z M140 182C138 174 130 170 124 169V188H140Z" fill="${K.skin}"/>`; break;
    case 4: t += `<path d="${TORSO}" fill="${top}"/><path d="M90 170H110L106 266H94Z" fill="#fff"/><path d="M90 170L100 200L86 214M110 170L100 200L114 214" stroke="${d}" stroke-width="4" fill="none" stroke-linejoin="round"/>`; break;
    case 5: t += `<clipPath id="${id('clip')}"><path d="${TORSO}"/></clipPath><path d="${TORSO}" fill="${top}"/><g clip-path="url(#${id('clip')})" fill="${shade(K.top, 0.55)}"><rect x="50" y="196" width="100" height="10"/><rect x="50" y="218" width="100" height="10"/><rect x="50" y="240" width="100" height="10"/></g><path d="M88 168Q100 180 112 168" stroke="${d}" stroke-width="5" fill="none"/>`; break;
    case 6: t += `<path d="${TORSO}" fill="${top}"/><path d="M60 228H140L160 286C130 296 70 296 40 286Z" fill="${top}"/><path d="M60 228H140" stroke="${d}" stroke-width="5"/><path d="M90 168Q100 182 110 168Z" fill="${K.skin}"/>`; break;
    default: t += `<path d="${TORSO}" fill="${top}"/><path d="M90 168L100 182L110 168Z" fill="${K.skin}"/>`;
  }
  return legs + t + arm('L', pose, c, K) + arm('R', pose, c, K);
}

/* ---------- background (head-and-shoulders view only) ---------- */

const BG_BOX = 'x="-30" y="-40" width="260" height="260"';
function background(c, id) {
  const lin = (a, b) => `<linearGradient id="${id('bg')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><rect ${BG_BOX} fill="url(#${id('bg')})"/>`;
  const pat = (base, w, h, inner, extra = '') => `<pattern id="${id('bgp')}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"${extra}>${inner}</pattern><rect ${BG_BOX} fill="${base}"/><rect ${BG_BOX} fill="url(#${id('bgp')})"/>`;
  const stars = (col, list) => list.map(([x, y, r]) => `<path d="${star(x, y, r, 0.45, 4)}" fill="${col}"/>`).join('');
  switch (c.bg) {
    case 1: return lin('#8fd3ff', '#e8f7ff');
    case 2: return lin('#ff7a59', '#ffd36e');
    case 3: return lin('#6fdcb9', '#e6fff6');
    case 4: return lin('#b99bff', '#f1e8ff');
    case 5: return lin('#ffd84d', '#fff8d6');
    case 6: return lin('#1e2a6e', '#6d5dfc') + stars('#fff', [[30, 30, 6], [160, 40, 5], [40, 150, 4], [175, 140, 6], [110, 10, 3]]);
    case 7: return pat('#ff9fbd', 24, 24, '<circle cx="6" cy="6" r="4" fill="#fff" opacity="0.7"/><circle cx="18" cy="18" r="4" fill="#fff" opacity="0.7"/>');
    case 8: return pat('#ffc400', 28, 28, '<rect width="14" height="28" fill="#ffe27a"/>', ' patternTransform="rotate(35)"');
    case 9: return pat('#2f8cff', 32, 32, '<rect width="16" height="16" fill="#62a9ff"/><rect x="16" y="16" width="16" height="16" fill="#62a9ff"/>');
    case 10: return `<rect ${BG_BOX} fill="#ff8a00"/>` + Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2, b = a + Math.PI / 12, R = 260;
      return `<path d="M100 100L${100 + Math.cos(a) * R} ${100 + Math.sin(a) * R}L${100 + Math.cos(b) * R} ${100 + Math.sin(b) * R}Z" fill="#ffc04d"/>`;
    }).join('');
    case 11: return pat('#ffd6e4', 36, 36, `<path d="${heart(10, 12, 0.45)}" fill="#ff5f87" opacity="0.6"/><path d="${heart(28, 30, 0.45)}" fill="#ff5f87" opacity="0.6"/>`);
    case 12: return `<rect ${BG_BOX} fill="#151a33"/><circle cx="160" cy="44" r="22" fill="#ff8a00"/><ellipse cx="160" cy="44" rx="36" ry="7" fill="none" stroke="#ffd36e" stroke-width="4" transform="rotate(-20 160 44)"/>` + stars('#fff', [[30, 30, 5], [60, 160, 4], [20, 110, 3], [175, 150, 5], [100, 4, 3]]);
    case 13: return lin('#7cc6f7', '#d8f1ff') + `<circle cx="40" cy="36" r="18" fill="#ffd84d"/><path d="M-30 170C40 140 120 150 230 165V220H-30Z" fill="#35c776"/><path d="M-30 190C60 170 150 178 230 186V220H-30Z" fill="#22a35a"/>`;
    case 14: return pat('#fff7ea', 40, 40, '<rect x="4" y="6" width="7" height="4" rx="1" fill="#ff3b4f" transform="rotate(20 7 8)"/><rect x="24" y="4" width="7" height="4" rx="1" fill="#2f8cff" transform="rotate(-30 27 6)"/><rect x="14" y="24" width="7" height="4" rx="1" fill="#ffc400" transform="rotate(50 17 26)"/><rect x="30" y="28" width="7" height="4" rx="1" fill="#22c55e" transform="rotate(-10 33 30)"/>');
    case 15: return lin('#2b1650', '#6b3fa0') + `<circle cx="158" cy="40" r="26" fill="#fff4c2"/><circle cx="168" cy="34" r="22" fill="#3b1f66"/><path d="M28 40l8 4 6-6 6 6 8-4-6 10h-16z M150 150l7 3 5-5 5 5 7-3-5 8h-14z" fill="#1b0f33"/>`;
    default: return '';
  }
}

/* ---------- whole character ---------- */

const TALL = (c) => [3, 4, 7, 9].includes(c.ht) || [2, 5, 6, 7].includes(c.ex) || [3, 9].includes(c.hr);

// mood: idle | happy | cheer | sad | shock. pose: a POSES name (or clap/sulk); only used with full.
export function charSvg(c, { mood = 'idle', pose = null, full = false, uid = 'c', still = false, nobg = false } = {}) {
  c = cleanChar(c) || randomChar();
  const K = {
    skin: SKINS[c.sk], hair: HAIR_COLORS[c.hc], eye: EYE_COLORS[c.ec], hat: COLORS[c.kc],
    x: COLORS[c.xc], top: COLORS[c.tc], pants: COLORS[c.pc]
  };
  const id = (n) => `${uid}-${n}`;
  const P = full ? pose || (mood === 'cheer' ? 'cheer' : mood === 'sad' ? 'sulk' : 'idle') : 'idle';
  const tilt = P === 'dab' ? 'rotate(14 100 160)' : P === 'sulk' || mood === 'sad' ? 'translate(0 3) rotate(-5 100 160)' : '';

  const grad = (n, col, kind = 'r') => kind === 'r'
    ? `<radialGradient id="${id(n)}" cx="0.38" cy="0.3" r="0.8"><stop offset="0" stop-color="${shade(col, 0.22)}"/><stop offset="0.55" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -0.16)}"/></radialGradient>`
    : `<linearGradient id="${id(n)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(col, 0.14)}"/><stop offset="1" stop-color="${shade(col, -0.14)}"/></linearGradient>`;
  const defs = `<defs>${grad('skin', K.skin)}${grad('hair', K.hair)}${grad('hat', K.hat)}${grad('top', K.top, 'l')}${grad('pants', K.pants, 'l')}</defs>`;

  const ears = c.ex === 8
    ? `<path d="M40 96L4 70L38 124Z" fill="${K.skin}"/><path d="M160 96L196 70L162 124Z" fill="${K.skin}"/>`
    : earsSvg(c, K);
  // Hats and extras can be moved, resized and tilted too.
  const hatT = about(100, 50, `translate(0 ${-off(c, 'htY') * 3}) rotate(${off(c, 'htR') * 3.5}) scale(${grow(off(c, 'htS'), 0.05, 0.07)})`);
  const exT = about(100, c.ex === 8 ? 100 : 55, `translate(0 ${-off(c, 'exY') * 3}) rotate(${off(c, 'exR') * 3.5}) scale(${grow(off(c, 'exS'), 0.05, 0.08)})`);
  const exG = (inner) => (inner ? `<g transform="${exT}">${inner}</g>` : '');
  const F = faceLayout(c);
  const tear = mood === 'sad' ? `<g transform="translate(${F.L.x - 76} ${F.L.y - 100})"><path class="tear" d="M66 110C62 118 62 124 66 124C70 124 70 118 66 110Z" fill="#7cc6f7"/></g>` : '';
  const placeEye = (e, side) => `<g transform="${about(e.x, e.y, `rotate(${e.r}) scale(${e.s})`)}">${eye(e.x, e.y, c, K, mood, side)}</g>`;
  const noseT = about(100, 118, `translate(0 ${-off(c, 'noY') * 2.6}) scale(${grow(off(c, 'noS'), 0.06, 0.12)})`);
  const moS = grow(off(c, 'moS'), 0.06, 0.11);
  const mouthT = about(100, 138, `translate(0 ${-off(c, 'moY') * 2.4}) rotate(${off(c, 'moR') * 3}) scale(${moS * grow(off(c, 'moW'), 0.06, 0.07)} ${moS})`);
  const stacheT = `translate(0 ${-off(c, 'moY') * 2.4})`;

  const hairT = hairFit(c);
  const back = exG(extraBack(c, K)) + `<g transform="${hairT}">${hairBack(c, K, id)}</g>` + (c.ex === 8 ? exG(ears) : ears);
  const face = `<path d="${HEADS[c.hd]}" fill="url(#${id('skin')})"/>` +
    marks(c, K) + beardBack(c, K) + `<g transform="${noseT}">${nose(c, K)}</g>` +
    `<g transform="${mouthT}">${mouth(c, mood)}</g><g transform="${stacheT}">${moustache(c, K)}</g>` +
    (HAIR[c.hr][1] ? `<path d="${HAIR[c.hr][1]}" transform="${hairT}" fill="url(#${id('hair')})"${c.hr === 2 ? ' opacity="0.75"' : ''}/>` : '') +
    // eyes over the hair, so eyes moved up onto the forehead stay visible
    placeEye(F.L, -1) + placeEye(F.R, 1) + tear +
    brows(c, K, mood, F) + exG(extraFront(c, K)) + (c.ht ? `<g transform="${hatT}">${hat(c, K, id)}</g>` : '') + glasses(c, F);

  const vb = full ? '-12 -40 224 362' : TALL(c) ? '-8 -14 216 216' : '8 16 186 186';
  const delay = -((uid.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) % 50) / 10);
  const head = (inner) => `<g transform="${tilt}"><g class="bbc-head">${inner}</g></g>`;
  return `<svg class="bbc m-${mood} p-${P}${still ? ' still' : ''}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" style="--bd:${delay}s" aria-hidden="true">${defs}` +
    (full ? `<ellipse cx="100" cy="312" rx="58" ry="9" fill="#000" opacity="0.22"/>` : nobg ? '' : background(c, id)) +
    `<g class="bbc-all">${head(back)}${body(c, K, id, P)}${head(face)}</g></svg>`;
}

/* ---------- one part on its own (option tiles in the maker) ---------- */

// Just one part (k) of character c: the hair, the hat, the nose... Face bits sit on a patch of skin.
// Sliders are left at normal so every option shows the same way. The tile zooms to the .part group.
export function partSvg(c, k, uid = 'p') {
  c = cleanChar(c) || randomChar();
  for (const a of ADJ_KEYS) c[a] = 10;
  const K = { skin: SKINS[c.sk], hair: HAIR_COLORS[c.hc], eye: EYE_COLORS[c.ec], hat: COLORS[c.kc], x: COLORS[c.xc], top: COLORS[c.tc], pants: COLORS[c.pc] };
  const id = (n) => `${uid}-${n}`;
  const grad = (n, col, kind = 'r') => kind === 'r'
    ? `<radialGradient id="${id(n)}" cx="0.38" cy="0.3" r="0.8"><stop offset="0" stop-color="${shade(col, 0.22)}"/><stop offset="0.55" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -0.16)}"/></radialGradient>`
    : `<linearGradient id="${id(n)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(col, 0.14)}"/><stop offset="1" stop-color="${shade(col, -0.14)}"/></linearGradient>`;
  const defs = `<defs>${grad('skin', K.skin)}${grad('hair', K.hair)}${grad('hat', K.hat)}${grad('top', K.top, 'l')}${grad('pants', K.pants, 'l')}</defs>`;
  // face bits: a close-up on plain skin
  const skin = `<rect x="-200" y="-200" width="600" height="600" fill="${K.skin}"/>`;
  const ears = earsSvg(c, K);
  const F = faceLayout(c);
  let ctx = '', part = '';
  switch (k) {
    case 'hd': part = ears + `<path d="${HEADS[c.hd]}" fill="url(#${id('skin')})"/>`; break;
    case 'hr': part = hairBack(c, K, id) + (HAIR[c.hr][1] ? `<path d="${HAIR[c.hr][1]}" fill="url(#${id('hair')})"${c.hr === 2 ? ' opacity="0.75"' : ''}/>` : ''); break;
    case 'ey': ctx = skin; part = eye(F.L.x, F.L.y, c, K, 'idle', -1) + eye(F.R.x, F.R.y, c, K, 'idle', 1); break;
    case 'br': ctx = skin; part = brows(c, K, 'idle', F); break;
    case 'no': ctx = skin; part = nose(c, K); break;
    case 'mo': ctx = skin; part = mouth(c, 'idle'); break;
    case 'fh': ctx = skin; part = beardBack(c, K) + moustache(c, K); break;
    case 'mk': ctx = skin; part = marks(c, K); break;
    case 'gl': part = lenses(c); break;
    case 'ht': part = hat(c, K, id); break;
    case 'ex': part = c.ex === 8
      ? `<path d="M40 96L4 70L38 124Z" fill="${K.skin}"/><path d="M160 96L196 70L162 124Z" fill="${K.skin}"/>`
      : extraBack(c, K) + extraFront(c, K); break;
    case 'tp': part = body(c, K, id, 'idle'); break;
    case 'bg': return `<svg viewBox="8 16 186 186" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${defs}${background(c, id)}</svg>`;
  }
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${defs}<g class="ctx">${ctx}</g><g class="part">${part}</g></svg>`;
}
