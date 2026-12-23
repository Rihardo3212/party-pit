// 3D Nintendo Mii-style character builder & animator using Three.js.
// Uses the exact same compact character recipe from ./character.js (v: 1) so all existing
// saved characters, palettes, parts, moods, poses, and face sliders work seamlessly in 3D.

import {
  SKINS, HAIR_COLORS, EYE_COLORS, COLORS, POSES,
  cleanChar, randomChar, shade
} from './character.js';

const INK = '#231932';
const LIP = '#5a1f2b';
const TONGUE = '#ff7b93';
const GOLD = '#ffc400';

const off = (c, k) => (c[k] ?? 10) - 10;
const grow = (v, down, up) => 1 + v * (v < 0 ? down : up);

// 6 Mii head shape proportions: [sx, sy, sz, jaw, chin, cheek]
const HEAD_SHAPES = [
  [1.00, 1.00, 0.96,  0.00,  0.00,  0.04], // 0: classic round Mii
  [0.88, 1.10, 0.92, -0.05, -0.02,  0.00], // 1: tall slim oval
  [1.04, 1.00, 0.95,  0.16,  0.05,  0.02], // 2: square jaw
  [0.93, 1.02, 0.96,  0.08,  0.02,  0.14], // 3: pear / chubby cheeks
  [1.03, 1.02, 0.95, -0.10, -0.06,  0.04], // 4: heart / pointed chin
  [1.12, 0.92, 0.98,  0.04,  0.02,  0.08]  // 5: wide chibi
];

// Spherical UV span covering the front face cleanly without edge distortion.
const UV_SPAN = Math.PI * 0.56;

function paletteOf(c) {
  return {
    skin: SKINS[c.sk] || SKINS[0],
    hair: HAIR_COLORS[c.hc] || HAIR_COLORS[0],
    eye: EYE_COLORS[c.ec] || EYE_COLORS[0],
    hat: COLORS[c.kc] || COLORS[0],
    x: COLORS[c.xc] || COLORS[0],
    top: COLORS[c.tc] || COLORS[0],
    pants: COLORS[c.pc] || COLORS[0]
  };
}

// Convert a 512x512 face-canvas coordinate to the exact 3D point on the sculpted head surface.
function faceToHead3D(cx, cy, dims, radiusScale = 1.0) {
  const u = cx / 512;
  const v = 1 - cy / 512;
  const theta = ((u - 0.5) / 0.48) * UV_SPAN;
  const phi = ((v - 0.5) / 0.48) * UV_SPAN;
  const cp = Math.cos(phi);
  return {
    x: Math.sin(theta) * cp * dims.sx * radiusScale,
    y: Math.sin(phi) * dims.sy * radiusScale,
    z: Math.cos(theta) * cp * dims.sz * radiusScale,
    theta,
    phi
  };
}

function faceLayoutCanvas(c) {
  const half = Math.max(22, 56 + off(c, 'eyX') * 6.0);
  const y = 248 - off(c, 'eyY') * 7.2;
  const s = grow(off(c, 'eyS'), 0.055, 0.10);
  const r = off(c, 'eyR') * 4;
  const w = off(c, 'eyW');
  return {
    L: { x: 256 - half, y: y - w * 4.8, s: s * (1 - w * 0.03), r: -r },
    R: { x: 256 + half, y: y + w * 4.8, s: s * (1 + w * 0.03), r },
    half, y, s
  };
}

/* ---------- 2D Canvas Face Texture (projected onto curved 3D Mii head) ---------- */

function drawStar(ctx, cx, cy, r, inner = 0.45, n = 5) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI / n) * i - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawEye(ctx, x, y, c, K, mood, side, blink, wink = false) {
  ctx.save();
  ctx.translate(x, y);
  if (wink && side === 1 && mood !== 'shock') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 5);
    ctx.quadraticCurveTo(0, -16, 22, 5);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (blink && mood !== 'happy' && mood !== 'cheer') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, 2);
    ctx.quadraticCurveTo(0, 12, 24, 2);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if ((mood === 'happy' || mood === 'cheer') && !wink) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, 8);
    ctx.quadraticCurveTo(0, -24, 24, 8);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (mood === 'shock') {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const drawRound = (r = 25, ir = 17) => {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = K.eye;
    ctx.beginPath(); ctx.arc(0, 2, ir, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#140f24';
    ctx.beginPath(); ctx.arc(0, 2, ir * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(7, -6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  };
  switch (c.ey) {
    case 0: // classic Mii oval dot eyes
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(0, 0, 13.5, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(4.5, -7, 4.8, 0, Math.PI * 2); ctx.fill();
      break;
    case 1:
      drawRound();
      break;
    case 2:
    case 7: // big anime / starry eyes
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(0, 0, 29, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = K.eye;
      ctx.beginPath(); ctx.ellipse(0, 4, 21, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#140f24';
      ctx.beginPath(); ctx.arc(0, 4, 10.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      if (c.ey === 7) { drawStar(ctx, 7, -7, 13, 0.35, 4); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(9, -7, 8, 0, Math.PI * 2); ctx.fill(); }
      ctx.beginPath(); ctx.arc(-8, 13, 3.8, 0, Math.PI * 2); ctx.fill();
      break;
    case 3: // sleepy half-lid eyes
      drawRound();
      ctx.fillStyle = shade(K.skin, -0.08);
      ctx.beginPath(); ctx.arc(0, 2, 28, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-27, 2); ctx.lineTo(27, 2); ctx.stroke();
      break;
    case 4: // almond eyes
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(-29, 0);
      ctx.bezierCurveTo(-14, -24, 14, -24, 29, 0);
      ctx.bezierCurveTo(14, 20, -14, 20, -29, 0);
      ctx.fill();
      ctx.fillStyle = K.eye;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#140f24';
      ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(5.5, -5, 4.2, 0, Math.PI * 2); ctx.fill();
      break;
    case 5: // lashed eyes
      drawRound();
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (const [a, b, c2, d] of [[18, -18, 32, -30], [5, -25, 9, -38], [-9, -23, -15, -34]]) {
        ctx.beginPath(); ctx.moveTo(side * a, b); ctx.lineTo(side * c2, d); ctx.stroke();
      }
      break;
    default: // squinted chill eyes
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(0, 0, 27, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = K.eye;
      ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#140f24';
      ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(4, -3.5, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(0, 0, 27, 15, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      break;
  }
  ctx.restore();
}

function drawBrows(ctx, c, K, mood, F) {
  if (!c.br) return;
  const col = shade(K.hair, -0.22);
  const bs = grow(off(c, 'brS'), 0.07, 0.07);
  const by = (e) => e.y - 44 * Math.max(0.75, e.s) - off(c, 'brY') * 5.5;
  const bt = off(c, 'brR') * 3;
  const dy = mood === 'shock' ? -18 : mood === 'happy' || mood === 'cheer' ? -7 : 0;
  const tilt = mood === 'sad' ? -16 : mood === 'shock' ? -4 : 0;

  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineCap = 'round';
  if (c.br === 5) {
    ctx.lineWidth = 14 * bs;
    const midY = (by(F.L) + by(F.R)) / 2 + dy;
    const span = Math.max(54, F.half + 26);
    ctx.beginPath();
    ctx.moveTo(256 - span, midY + 4);
    ctx.quadraticCurveTo(256, midY + (mood === 'sad' ? -14 : 8), 256 + span, midY + 4);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const drawOne = (e, flip) => {
    ctx.save();
    ctx.translate(e.x, by(e) + dy);
    if (flip) ctx.scale(-1, 1);
    ctx.rotate(((tilt - bt + (flip ? -e.r : e.r) * 0.5) * Math.PI) / 180);
    ctx.scale(bs, bs);
    switch (c.br) {
      case 1:
        ctx.lineWidth = 8.5;
        ctx.beginPath(); ctx.moveTo(-23, 5); ctx.quadraticCurveTo(0, -10, 23, 0); ctx.stroke();
        break;
      case 2:
        ctx.lineWidth = 16;
        ctx.beginPath(); ctx.moveTo(-23, 5); ctx.quadraticCurveTo(0, -10, 23, 0); ctx.stroke();
        break;
      case 3:
        ctx.lineWidth = 13;
        ctx.beginPath(); ctx.moveTo(-25, -7); ctx.lineTo(23, 9); ctx.stroke();
        break;
      case 4:
        ctx.beginPath();
        ctx.moveTo(-31, 9);
        ctx.bezierCurveTo(-26, -16, 22, -20, 31, 0);
        ctx.bezierCurveTo(18, 4, -7, 2, -31, 9);
        ctx.fill();
        break;
      case 6:
        ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
        break;
    }
    ctx.restore();
  };
  drawOne(F.L, false);
  drawOne(F.R, true);
  ctx.restore();
}

function drawMouth(ctx, c, mood) {
  const moS = grow(off(c, 'moS'), 0.06, 0.11);
  const moW = moS * grow(off(c, 'moW'), 0.06, 0.07);
  const my = 342 - off(c, 'moY') * 5.6;
  const mr = (off(c, 'moR') * 3 * Math.PI) / 180;
  ctx.save();
  ctx.translate(256, my);
  ctx.rotate(mr);
  ctx.scale(moW, moS);
  ctx.strokeStyle = LIP;
  ctx.fillStyle = LIP;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mood === 'sad') {
    ctx.beginPath(); ctx.moveTo(-28, 14); ctx.quadraticCurveTo(0, -14, 28, 14); ctx.stroke();
    ctx.restore();
    return;
  }
  if (mood === 'shock') {
    ctx.beginPath(); ctx.ellipse(0, 6, 20, 27, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = TONGUE;
    ctx.beginPath(); ctx.ellipse(0, 20, 12, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const kind = (mood === 'happy' || mood === 'cheer') ? 4 : c.mo;
  switch (kind) {
    case 0:
      ctx.beginPath(); ctx.moveTo(-32, -8); ctx.quadraticCurveTo(0, 24, 32, -8); ctx.stroke();
      break;
    case 1:
      ctx.beginPath(); ctx.moveTo(-36, -12); ctx.quadraticCurveTo(0, 42, 36, -12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-32, -10); ctx.lineTo(32, -10); ctx.lineTo(26, 4); ctx.lineTo(-26, 4); ctx.closePath(); ctx.fill();
      break;
    case 2:
      ctx.beginPath(); ctx.moveTo(-28, 4); ctx.quadraticCurveTo(8, 12, 34, -18); ctx.stroke();
      break;
    case 3:
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.stroke();
      break;
    case 4:
      ctx.beginPath(); ctx.moveTo(-40, -16); ctx.quadraticCurveTo(0, 58, 40, -16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-36, -14); ctx.lineTo(36, -14); ctx.lineTo(30, -1); ctx.lineTo(-30, -1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = TONGUE;
      ctx.beginPath(); ctx.ellipse(0, 14, 18, 9.5, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 5:
      ctx.fillStyle = TONGUE;
      ctx.beginPath(); ctx.moveTo(-12, 2); ctx.quadraticCurveTo(-12, 36, 0, 36); ctx.quadraticCurveTo(12, 36, 12, 2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-32, -8); ctx.quadraticCurveTo(0, 24, 32, -8); ctx.stroke();
      break;
    case 6:
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = LIP; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(-13, 3, 26, 18, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, 20); ctx.stroke();
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(-32, -8); ctx.quadraticCurveTo(0, 24, 32, -8); ctx.stroke();
      break;
    default:
      ctx.beginPath(); ctx.ellipse(0, 2, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
      break;
  }
  ctx.restore();
}

function drawFacialHair(ctx, c, K) {
  if (!c.fh) return;
  ctx.save();
  ctx.fillStyle = K.hair;
  const moShift = -off(c, 'moY') * 5.6;
  if (c.fh === 1) { // stubble
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.moveTo(116, 304);
    ctx.bezierCurveTo(136, 405, 204, 442, 256, 442);
    ctx.bezierCurveTo(308, 442, 376, 405, 396, 304);
    ctx.bezierCurveTo(368, 354, 320, 382, 256, 382);
    ctx.bezierCurveTo(192, 382, 144, 354, 116, 304);
    ctx.fill();
  } else if (c.fh === 4) { // soul patch / goatee
    ctx.beginPath();
    ctx.moveTo(230, 370 + moShift);
    ctx.bezierCurveTo(235, 412 + moShift, 277, 412 + moShift, 282, 370 + moShift);
    ctx.closePath(); ctx.fill();
  } else if (c.fh === 5) { // full beard
    ctx.beginPath();
    ctx.moveTo(106, 276);
    ctx.bezierCurveTo(112, 404, 182, 464, 256, 464);
    ctx.bezierCurveTo(330, 464, 400, 404, 406, 276);
    ctx.bezierCurveTo(384, 314, 360, 330, 336, 330);
    ctx.bezierCurveTo(318, 374, 294, 386, 256, 386);
    ctx.bezierCurveTo(218, 386, 194, 374, 176, 330);
    ctx.bezierCurveTo(152, 330, 128, 314, 106, 276);
    ctx.fill();
  } else if (c.fh === 6) { // chin strap
    ctx.beginPath();
    ctx.moveTo(104, 266);
    ctx.bezierCurveTo(116, 408, 186, 464, 256, 464);
    ctx.bezierCurveTo(326, 464, 396, 408, 408, 266);
    ctx.lineTo(382, 266);
    ctx.bezierCurveTo(372, 378, 314, 424, 256, 424);
    ctx.bezierCurveTo(198, 424, 140, 378, 130, 266);
    ctx.closePath(); ctx.fill();
  }
  if (c.fh === 2 || c.fh === 5) { // classic moustache
    const y = 324 + moShift;
    ctx.beginPath();
    ctx.moveTo(256, y - 6);
    ctx.bezierCurveTo(238, y - 22, 204, y - 16, 194, y + 6);
    ctx.bezierCurveTo(220, y - 2, 238, y + 10, 256, y + 4);
    ctx.bezierCurveTo(274, y + 10, 292, y - 2, 318, y + 6);
    ctx.bezierCurveTo(308, y - 16, 274, y - 22, 256, y - 6);
    ctx.fill();
  } else if (c.fh === 3) { // handlebar moustache
    const y = 322 + moShift;
    ctx.beginPath();
    ctx.moveTo(256, y - 6);
    ctx.bezierCurveTo(234, y - 22, 202, y - 12, 188, y + 2);
    ctx.bezierCurveTo(174, y + 12, 168, y - 8, 158, y - 14);
    ctx.bezierCurveTo(158, y + 10, 178, y + 22, 196, y + 12);
    ctx.bezierCurveTo(220, y + 4, 238, y + 8, 256, y + 5);
    ctx.bezierCurveTo(274, y + 8, 292, y + 4, 316, y + 12);
    ctx.bezierCurveTo(334, y + 22, 354, y + 10, 354, y - 14);
    ctx.bezierCurveTo(344, y - 8, 338, y + 12, 324, y + 2);
    ctx.bezierCurveTo(310, y - 12, 278, y - 22, 256, y - 6);
    ctx.fill();
  }
  ctx.restore();
}

function drawMarks(ctx, c, K) {
  ctx.save();
  // Subtle natural Mii rosy cheek glow
  ctx.fillStyle = '#ff6b8b';
  ctx.globalAlpha = c.mk === 2 ? 0.42 : 0.10;
  ctx.beginPath(); ctx.ellipse(164, 304, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(348, 304, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  switch (c.mk) {
    case 1: // freckles
      ctx.fillStyle = shade(K.skin, -0.34);
      for (const [x, y] of [[168, 292], [184, 305], [162, 310], [344, 292], [328, 305], [350, 310]]) {
        ctx.beginPath(); ctx.arc(x, y, 4.8, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 3: // war paint
      ctx.strokeStyle = K.x; ctx.lineWidth = 10; ctx.lineCap = 'round';
      for (const [x1, y1, x2, y2] of [[148, 286, 188, 294], [148, 306, 188, 312], [364, 286, 324, 294], [364, 306, 324, 312]]) {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      break;
    case 4: // cheek star
      ctx.fillStyle = GOLD;
      drawStar(ctx, 344, 308, 19);
      ctx.fill();
      break;
    case 5: // beauty mole
      ctx.fillStyle = shade(K.skin, -0.52);
      ctx.beginPath(); ctx.arc(322, 322, 6.2, 0, Math.PI * 2); ctx.fill();
      break;
  }
  ctx.restore();
}

/** The faces of the big emotes (emotes.js): painted large, over whatever mouth and eyes they have. */
const EMOTE_FACES = new Set(['wow', 'love', 'laugh', 'bawl', 'rage', 'squish', 'dead']);
function drawEmoteFace(ctx, c, K, F, mood) {
  const my = Math.min(372, 342 - off(c, 'moY') * 5.6), s = Math.max(0.85, Math.min(1.35, F.s));
  ctx.lineCap = ctx.lineJoin = 'round';
  const line = (w, color, ...pts) => { ctx.lineWidth = w; ctx.strokeStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
  const eyes = (fn) => { for (const [e, side] of [[F.L, -1], [F.R, 1]]) { ctx.save(); ctx.translate(e.x, e.y); ctx.scale(s * side, s); fn(); ctx.restore(); } }; // x: away from the nose
  const mouth = (path, tongue) => { ctx.save(); ctx.translate(256, my); ctx.fillStyle = LIP; ctx.beginPath(); path(); ctx.closePath(); ctx.fill(); ctx.clip(); tongue?.(); ctx.restore(); };
  const teeth = (y, h) => { ctx.fillStyle = '#fff'; ctx.fillRect(-120, y, 240, h); };
  const tongue = (y, w, h) => { ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.ellipse(0, y, w, h, 0, 0, 7); ctx.fill(); };
  if (mood === 'wow' || mood === 'love') { // empty sockets: the eyes are out (3D)
    eyes(() => { ctx.fillStyle = shade(K.skin, -0.45); ctx.beginPath(); ctx.ellipse(0, 0, 25, 27, 0, 0, 7); ctx.fill(); });
    if (mood === 'love') mouth(() => { ctx.moveTo(-78, -30); ctx.quadraticCurveTo(0, 0, 78, -30); ctx.quadraticCurveTo(64, 66, 0, 68); ctx.quadraticCurveTo(-64, 66, -78, -30); }, () => { teeth(-40, 34); tongue(58, 44, 30); });
  } else if (mood === 'laugh') { // > <
    eyes(() => line(13, INK, [28, -20], [-22, 2], [28, 22]));
    mouth(() => { ctx.moveTo(-92, -34); ctx.quadraticCurveTo(0, -12, 92, -34); ctx.quadraticCurveTo(84, 96, 0, 98); ctx.quadraticCurveTo(-84, 96, -92, -34); }, () => { teeth(-44, 38); tongue(80, 58, 38); });
  } else if (mood === 'bawl') {
    eyes(() => { ctx.lineWidth = 13; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-26, -8); ctx.quadraticCurveTo(0, 20, 30, 10); ctx.stroke(); line(9, INK, [-30, -44], [22, -30]); });
    mouth(() => { ctx.moveTo(-50, -26); ctx.bezierCurveTo(-20, -44, 20, -8, 50, -26); ctx.bezierCurveTo(98, 20, 96, 92, 66, 78); ctx.bezierCurveTo(26, 56, -20, 98, -62, 80); ctx.bezierCurveTo(-98, 90, -96, 18, -50, -26); }, () => { teeth(-40, 20); tongue(74, 46, 28); });
  } else if (mood === 'rage') {
    eyes(() => {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-28, 2); ctx.lineTo(34, -26); ctx.quadraticCurveTo(38, 26, 2, 26); ctx.quadraticCurveTo(-24, 24, -28, 2); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(2, 8, 8, 0, 7); ctx.fill();
      line(17, INK, [-32, -4], [38, -38]);
    });
    ctx.save(); ctx.translate(256, my + 8);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = LIP; ctx.lineWidth = 9; ctx.beginPath(); ctx.roundRect(-76, -32, 152, 66, 26); ctx.fill(); ctx.stroke();
    line(6, LIP, [-74, 1], [74, 1]);
    for (const x of [-48, -24, 0, 24, 48]) line(5, LIP, [x, -30], [x, 32]);
    ctx.restore();
  } else if (mood === 'squish') {
    eyes(() => { ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(-2, 0, 17, 0.4, 5.6); ctx.stroke(); });
    ctx.save(); ctx.translate(256, my); // fish lips
    ctx.fillStyle = '#e8547a'; for (const y of [-15, 15]) { ctx.beginPath(); ctx.ellipse(0, y, 27, 18, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = LIP; ctx.beginPath(); ctx.ellipse(0, 0, 13, 7, 0, 0, 7); ctx.fill();
    ctx.restore();
  } else if (mood === 'dead') {
    eyes(() => { for (const [w, col] of [[25, '#fff'], [13, INK]]) { line(w, col, [-23, -23], [23, 23]); line(w, col, [23, -23], [-23, 23]); } });
    ctx.save(); ctx.translate(256, my);
    ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.roundRect(8, 0, 40, 72, 20); ctx.fill();
    line(5, '#d9506d', [28, 8], [28, 46]); line(12, LIP, [-56, 0], [56, 0]);
    ctx.restore();
  }
}

export function paintFaceCanvas(ctx, c, mood = 'idle', blink = false, wink = false) {
  const K = paletteOf(c);
  ctx.clearRect(0, 0, 512, 512);
  ctx.fillStyle = K.skin;
  ctx.fillRect(0, 0, 512, 512);

  const F = faceLayoutCanvas(c);

  drawMarks(ctx, c, K);
  drawFacialHair(ctx, c, K);
  if (EMOTE_FACES.has(mood)) { drawEmoteFace(ctx, c, K, F, mood); return; }
  drawMouth(ctx, c, mood);

  for (const [e, side] of [[F.L, -1], [F.R, 1]]) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate((e.r * Math.PI) / 180);
    ctx.scale(e.s, e.s);
    drawEye(ctx, 0, 0, c, K, mood, side, blink, wink);
    ctx.restore();
  }
  if (mood === 'sad') {
    ctx.fillStyle = '#7cc6f7';
    ctx.beginPath();
    ctx.moveTo(F.L.x - 10, F.L.y + 24);
    ctx.bezierCurveTo(F.L.x - 20, F.L.y + 44, F.L.x - 20, F.L.y + 56, F.L.x - 10, F.L.y + 56);
    ctx.bezierCurveTo(F.L.x, F.L.y + 56, F.L.x, F.L.y + 44, F.L.x - 10, F.L.y + 24);
    ctx.fill();
  }
  drawBrows(ctx, c, K, mood, F);
}

/* ---------- 3D Geometry & Option 3 Glossy Rim Material Helpers ---------- */

/**
 * Enhance any MeshStandardMaterial with Option 3's satin-gloss vinyl finish and a tight,
 * view-space grazing Fresnel rim glow (stays strictly on the outer silhouette edge at every 360° angle!).
 */
function applyGlossyRim(mat, rimStrength = 0.34) {
  mat.customProgramCacheKey = () => `mii-glossy-rim-${Math.round(rimStrength * 100)}`;
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      vec3 _rimN = normalize(normal);
      vec3 _rimV = normalize(vViewPosition);
      float _rimRaw = 1.0 - max(dot(_rimN, _rimV), 0.0);
      float _rimEdge = smoothstep(0.46, 0.94, _rimRaw);
      _rimEdge = _rimEdge * _rimEdge;
      vec3 _rimTint = mix(vec3(0.46, 0.92, 1.0), vec3(1.0, 0.56, 0.84), smoothstep(-0.6, 0.6, _rimN.x));
      _rimTint = mix(_rimTint, vec3(1.0, 0.98, 0.94), smoothstep(0.25, 0.85, _rimN.y) * 0.68);
      gl_FragColor.rgb += _rimTint * _rimEdge * ${(rimStrength).toFixed(3)};
      #include <dithering_fragment>
      `
    );
  };
  return mat;
}

// The finish of the Mii being built: 'vinyl' (glossy toy, the default) or 'studio' (the 3D TV
// studio: soft skin, cloth clothes and hats, satin hair; shoes, gold and gems stay shiny).
let FINISH = 'vinyl';
const STUDIO_FINISH = { skin: [0.56, 0.45], cloth: [0.84, 0.25], hair: [0.55, 0.55] };

// Studio finish: a knit weave for cloth, fine strands for hair (bump maps, made once)
const weaves = {};
function weave(THREE, kind) {
  if (weaves[kind]) return weaves[kind];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128);
  if (kind === 'cloth') {
    // rows of little V stitches
    x.strokeStyle = '#d8d8d8'; x.lineWidth = 3;
    for (let yy = 0; yy < 128; yy += 8) for (let xx = 0; xx < 128; xx += 8) {
      x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + 4, yy + 7); x.lineTo(xx + 8, yy); x.stroke();
    }
  } else {
    for (let i = 0; i < 260; i++) {
      const v = 60 + Math.random() * 160;
      x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 1 + Math.random() * 1.5;
      const xx = Math.random() * 128;
      x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx + (Math.random() - 0.5) * 6, 128); x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(kind === 'cloth' ? 7 : 4, kind === 'cloth' ? 7 : 1);
  return (weaves[kind] = t);
}

function clayMat(THREE, color, opts = {}) {
  let { rim = 0.34, kind = null, ...rest } = opts;
  if (FINISH === 'studio' && STUDIO_FINISH[kind]) {
    const [r, k] = STUDIO_FINISH[kind];
    rest = { ...rest, roughness: r };
    if (kind === 'cloth' || kind === 'hair') rest = { ...rest, bumpMap: weave(THREE, kind), bumpScale: kind === 'cloth' ? 1.2 : 0.8 };
    rim *= k;
  }
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: rest.roughness ?? 0.32,
    metalness: rest.metalness ?? 0.06,
    ...rest
  });
  return rim > 0 ? applyGlossyRim(mat, rim) : mat;
}

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function smoothstep(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** Build a smooth tapered 3D curved hair lock / horn along control points. */
function makeTaperedTube(THREE, pts, radiusFn, mat, segs = 28, radialSegs = 18, squashFn = null) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const frames = curve.computeFrenetFrames(segs, false);
  const positions = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = Math.max(0.002, radiusFn(t));
    const [sqN, sqB] = squashFn ? squashFn(t) : [1, 1];
    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a) * r * sqN;
      const sa = Math.sin(a) * r * sqB;
      positions.push(
        p.x + N.x * ca + B.x * sa,
        p.y + N.y * ca + B.y * sa,
        p.z + N.z * ca + B.z * sa
      );
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Build a solid, watertight skull-conforming Nintendo Mii hair shell!
 * `radiusFn(nx, ny, nz, az, el)` returns the radial distance from head center (head surface is 0.46):
 *  - > 0.46 sits cleanly outside the head as sculpted hair
 *  - < 0.45 tucks seamlessly inside the head so the face opening has crisp organic edges with zero paper-thin gaps!
 */
function makeHairShell(THREE, mat, radiusFn, segW = 64, segH = 48) {
  const geo = new THREE.SphereGeometry(1, segW, segH);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i);
    const ny = pos.getY(i);
    const nz = pos.getZ(i);
    // az = 0 at front (+Z), ±PI at back (-Z), +PI/2 on right (+X), -PI/2 on left (-X)
    const az = Math.atan2(nx, nz);
    const el = Math.asin(Math.max(-1, Math.min(1, ny)));
    const r = radiusFn(nx, ny, nz, az, el);
    pos.setXYZ(i, nx * r, ny * r, nz * r);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/** Build a sculpted back-and-sides hair drape (Long straight / Bob / Long wavy) that blends seamlessly into the crown and NEVER blocks the face. */
function makeBackDrape(THREE, mat, {
  topY = 0.36,
  bottomY = -0.64,
  openAngle = 0.96, // radians on each side of front +Z left open for the face!
  topR = 0.495,
  profileFn = null,
  segU = 38,
  segV = 24
}) {
  const startA = openAngle;
  const sweepA = Math.PI * 2 - openAngle * 2;
  const positions = [];
  const indices = [];

  const evalPt = (u, v, inner) => {
    const a = startA + u * sweepA; // a=PI is straight back (-Z)
    // Taper the front cheek edges back gracefully near the top so there is zero vertical boxy corner!
    const edgeFade = smoothstep(0, 0.16, u) * smoothstep(0, 0.16, 1 - u);
    const y = topY + (bottomY - topY) * v;
    const thick = (0.032 + 0.042 * edgeFade) * (1 - v * 0.25) * smoothstep(0, 0.15, v);
    // Near the top (v -> 0), curve radius smoothly inward to follow the spherical skull crown!
    const crownCurve = Math.sqrt(Math.max(0.25, 1 - Math.pow(Math.max(0, y) / 0.56, 2)));
    const topBlend = smoothstep(0, 0.28, v);
    const desiredR = profileFn ? profileFn(u, v, a) : topR + v * 0.04;
    const baseR = desiredR * topBlend + (0.485 * crownCurve) * (1 - topBlend);
    // Slightly tuck the front-most edge into the temple/cheek contour so 3/4 view is silky-smooth
    const edgeTuck = (1 - edgeFade) * 0.045;
    const r = (inner ? Math.max(0.18, baseR - thick) : baseR) - edgeTuck;
    const yOff = v > 0.85 && !inner ? (1 - edgeFade) * 0.055 : 0;
    return [Math.sin(a) * r, y + yOff, Math.cos(a) * r];
  };

  const strideU = segU + 1;
  const strideV = segV + 1;
  const ringCount = strideU * strideV;

  for (let side = 0; side < 2; side++) {
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const [x, y, z] = evalPt(u, v, side === 1);
        positions.push(x, y, z);
      }
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * strideU + iu;
      const b = a + 1;
      const c = (iv + 1) * strideU + iu;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
      const ia = ringCount + a;
      const ib = ringCount + b;
      const ic = ringCount + c;
      const id = ringCount + d;
      indices.push(ia, ib, ic, ib, id, ic);
    }
  }
  // Stitch bottom rim & side edges so drape is watertight
  for (let iu = 0; iu < segU; iu++) {
    const o1 = segV * strideU + iu, o2 = o1 + 1;
    const i1 = ringCount + o1, i2 = ringCount + o2;
    indices.push(o1, i1, o2, o2, i1, i2);
  }
  for (let iv = 0; iv < segV; iv++) {
    const o1 = iv * strideU, o2 = (iv + 1) * strideU;
    const i1 = ringCount + o1, i2 = ringCount + o2;
    indices.push(o1, i1, o2, o2, i1, i2);
    const r1 = iv * strideU + segU, r2 = (iv + 1) * strideU + segU;
    const ir1 = ringCount + r1, ir2 = ringCount + r2;
    indices.push(r1, r2, ir1, r2, ir2, ir1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function buildHeadGeometry(THREE, hdIndex) {
  const [sx, sy, sz, jaw, chin, cheek] = HEAD_SHAPES[hdIndex] || HEAD_SHAPES[0];
  const R = 0.46;
  const geo = new THREE.SphereGeometry(R, 48, 36);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / R, ny = y / R, nz = z / R;

    let fx = sx, fy = sy, fz = sz;
    if (hdIndex === 2) {
      // Smooth superellipsoid squircle (rounded-square head with zero mid-cheek crease!)
      const p = 3.2;
      const superR = Math.pow(Math.pow(Math.abs(nx), p) + Math.pow(Math.abs(ny), p) + Math.pow(Math.abs(nz), p), -1 / p);
      const blend = 1 + (superR - 1) * 0.58;
      fx = 0.99 * blend;
      fy = 0.97 * blend;
      fz = 0.94 * blend;
    } else if (ny < 0) {
      const t = -ny;
      fx *= 1 + jaw * t * 0.55 + cheek * Math.sin(t * Math.PI) * 0.65;
      fz *= 1 + chin * t * 0.3;
      if (hdIndex === 4 && t > 0.35) {
        fx *= 1 - 0.26 * (t - 0.35);
      }
    }
    x *= fx;
    y *= fy;
    z *= fz;
    pos.setXYZ(i, x, y, z);

    // Seamless 360° spherical UV projection: smoothly clamps u at the pure-skin left/right edges
    // and glides v into the pure-skin top border (v = 0.99) behind nz < 0 so NO triangle ever
    // interpolates across facial features (eliminating the side-of-head dotted seam line!).
    const theta = Math.atan2(nx, Math.max(0.001, nz));
    const phi = Math.asin(Math.max(-1, Math.min(1, ny)));
    const u = Math.min(0.985, Math.max(0.015, 0.5 + (theta / UV_SPAN) * 0.48));
    let v = Math.min(0.985, Math.max(0.015, 0.5 + (phi / UV_SPAN) * 0.48));
    const backBlend = smoothstep(0.02, -0.20, nz);
    v = v * (1 - backBlend) + 0.992 * backBlend;
    uv.setXY(i, u, v);
  }
  geo.computeVertexNormals();
  return { geo, dims: { sx: sx * R, sy: sy * R, sz: sz * R } };
}

function addNose(THREE, headGroup, c, K, dims) {
  const noseGroup = new THREE.Group();
  const s = grow(off(c, 'noS'), 0.06, 0.12);
  const noseCanvasY = 294 - off(c, 'noY') * 5.6;
  const pt = faceToHead3D(256, noseCanvasY, dims, 0.99);
  noseGroup.position.set(0, pt.y, pt.z);
  noseGroup.scale.setScalar(s);

  const skinDark = clayMat(THREE, shade(K.skin, -0.09), { roughness: 0.46, kind: 'skin' });
  const nostrilMat = clayMat(THREE, shade(K.skin, -0.45), { roughness: 0.78 });

  switch (c.no) {
    case 0: { // cute button nose
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 14), skinDark);
      m.scale.set(1.18, 0.84, 0.76);
      m.position.z = 0.012;
      noseGroup.add(m);
      break;
    }
    case 1: { // plump round bulb
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 16), skinDark);
      m.scale.set(1.02, 0.96, 0.92);
      m.position.z = 0.024;
      noseGroup.add(m);
      break;
    }
    case 2: { // classic sculpted Nintendo Mii triangular wedge nose
      const shape = new THREE.Shape();
      shape.moveTo(0, 0.085);
      shape.lineTo(0.055, -0.042);
      shape.quadraticCurveTo(0, -0.058, -0.055, -0.042);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.045,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.014,
        bevelSegments: 4
      });
      // Taper the top of the bridge flush into the face
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        const z = p.getZ(i);
        const factor = smoothstep(0.095, -0.055, y);
        p.setZ(i, z * (0.28 + 0.72 * factor));
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, skinDark);
      m.position.set(0, 0.01, -0.008);
      noseGroup.add(m);
      break;
    }
    case 3: { // wide friendly nose with nostrils
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), skinDark);
      m.scale.set(1.42, 0.70, 0.74);
      m.position.z = 0.014;
      noseGroup.add(m);
      for (const sx of [-0.042, 0.042]) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), nostrilMat);
        n.scale.set(1.1, 0.8, 0.5);
        n.position.set(sx, -0.018, 0.056);
        noseGroup.add(n);
      }
      break;
    }
    case 4: { // minimalist twin nostril dots with tiny bridge bump
      const tiny = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), clayMat(THREE, shade(K.skin, -0.04)));
      tiny.scale.set(1.4, 0.65, 0.55);
      tiny.position.set(0, 0.004, 0.004);
      noseGroup.add(tiny);
      for (const sx of [-0.032, 0.032]) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), nostrilMat);
        n.scale.set(1, 0.9, 0.45);
        n.position.set(sx, -0.004, 0.022);
        noseGroup.add(n);
      }
      break;
    }
    default: { // cute pink pig snout
      const pig = new THREE.Mesh(
        new THREE.CylinderGeometry(0.082, 0.090, 0.065, 24),
        clayMat(THREE, '#ff9fbd', { roughness: 0.42 })
      );
      pig.rotation.x = Math.PI / 2;
      pig.scale.set(1.22, 1, 0.84);
      pig.position.z = 0.022;
      noseGroup.add(pig);
      const darkPink = clayMat(THREE, '#c2577a', { roughness: 0.72 });
      for (const sx of [-0.036, 0.036]) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), darkPink);
        n.scale.set(0.85, 1.32, 0.42);
        n.position.set(sx, 0, 0.056);
        noseGroup.add(n);
      }
      break;
    }
  }
  headGroup.add(noseGroup);
}

function addEars(THREE, headGroup, c, K, dims) {
  const skinMat = clayMat(THREE, K.skin, { kind: 'skin' });
  const innerMat = clayMat(THREE, shade(K.skin, -0.15), { kind: 'skin' });
  for (const side of [-1, 1]) {
    if (c.ex === 8) {
      // Sculpted pointed elf ears sweeping cleanly outward & slightly back
      const sc = grow(off(c, 'exS'), 0.05, 0.08);
      const ear = makeTaperedTube(
        THREE,
        [
          [side * (dims.sx * 0.88), -0.02, -0.02],
          [side * (dims.sx * 1.16), 0.04, -0.04],
          [side * (dims.sx * 1.44), 0.14, -0.08]
        ],
        (t) => 0.085 * (1 - t * 0.88),
        skinMat,
        14,
        10,
        () => [0.55, 1.0]
      );
      ear.position.y = off(c, 'exY') * 0.016;
      ear.rotation.z = -side * (off(c, 'exR') * 0.025);
      ear.scale.setScalar(sc);
      headGroup.add(ear);
    } else {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.092, 16, 12), skinMat);
      ear.scale.set(0.58, 1.0, 0.65);
      ear.position.set(side * (dims.sx * 0.97), -0.025, -0.03);
      headGroup.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), innerMat);
      inner.scale.set(0.45, 0.78, 0.42);
      inner.position.set(side * (dims.sx * 0.99), -0.025, 0.01);
      headGroup.add(inner);
    }
  }
}

/* ---------- Sculpted 3D Nintendo Mii Hairstyles (hr 0..13) ---------- */

// Hats that snugly cover the crown dome (we subtly tuck top crown lift so hair never pokes through!)
const DOME_HATS = new Set([1, 2, 4, 5, 9]);

function addHair(THREE, headGroup, c, K, dims) {
  if (!c.hr) return;
  const g = new THREE.Group();
  const mat = clayMat(THREE, K.hair, { roughness: 0.42, metalness: 0.06, kind: 'hair' });
  const tieMat = clayMat(THREE, K.x, { roughness: 0.35 });
  const sx = dims.sx / 0.46;
  const sy = dims.sy / 0.46;
  const sz = dims.sz / 0.46;
  g.scale.set(sx, sy, sz);

  const hasDomeHat = DOME_HATS.has(c.ht);
  // Subtle crown tuck when wearing a dome hat so hair never clips through the hat top
  const crownCap = (r, ny) => (hasDomeHat && ny > 0.32 ? Math.min(r, 0.486) : r);

  // Standard Mii short-crop skull shell with smooth sculpted hairline & temple sideburns
  const makeShortShell = ({
    lift = 0.042,
    bangDip = 0.0,
    partX = -0.25,
    napeY = -0.42,
    sideburns = true,
    straightFringe = false,
    centerPart = false,
    shaggy = false
  } = {}) => makeHairShell(THREE, mat, (nx, ny, nz, az, el) => {
    const absAz = Math.abs(az); // 0 = front, PI = back
    // Face opening mask: 0 = open face, 1 = covered by hair
    let hairlineEl;
    if (absAz < 1.18) {
      // Front forehead & temples
      const t = absAz / 1.18;
      if (straightFringe) {
        // Neat straight bob fringe dipping cleanly down over forehead
        hairlineEl = 0.36 + 0.04 * t * t;
      } else if (centerPart) {
        // Soft M-arch parting in center sweeping down around temples
        hairlineEl = 0.56 - 0.24 * Math.sin(t * Math.PI * 0.85) - 0.14 * t;
      } else if (shaggy) {
        // Jagged playful bangs
        const jag = Math.sin(az * 7.5) * 0.07 + Math.cos(az * 13) * 0.035;
        hairlineEl = 0.42 + jag - 0.16 * t;
      } else {
        // Classic Nintendo Mii gentle curved swoosh hairline
        const partNotch = Math.exp(-Math.pow((az - partX) * 4.0, 2)) * 0.11;
        hairlineEl = 0.48 - bangDip + partNotch - 0.18 * Math.pow(t, 1.5);
      }
      // Sideburn dip right in front of ears
      if (sideburns && absAz > 0.92 && absAz < 1.25) {
        hairlineEl -= 0.28 * Math.sin(((absAz - 0.92) / 0.33) * Math.PI);
      }
    } else {
      // Sides behind ears & back of head down to nape
      const backT = (absAz - 1.18) / (Math.PI - 1.18);
      hairlineEl = Math.asin(napeY) + (1 - backT) * 0.24;
      // Clean ear-arch curve over the ear (around absAz = PI/2 ≈ 1.57) so ears never poke a pinhole through hair!
      if (sideburns && absAz > 1.24 && absAz < 1.84) {
        hairlineEl += 0.34 * Math.sin(((absAz - 1.24) / 0.60) * Math.PI);
      }
    }

    const mask = smoothstep(hairlineEl - 0.10, hairlineEl + 0.06, el);
    const baseThick = 0.495 + lift * Math.max(0, ny) * 0.85;
    // Slight plush volume around bangs and crown
    const wave = shaggy ? Math.sin(az * 9 + el * 4) * 0.012 : 0;
    const r = 0.425 + mask * (baseThick + wave - 0.425);
    return crownCap(r, ny);
  });

  switch (c.hr) {
    case 1: { // Classic Mii short crop with soft side-parted bangs
      g.add(makeShortShell({ lift: 0.045, bangDip: 0.05, partX: -0.32, napeY: -0.44 }));
      // Two subtle sculpted sweeping bang locks tucked cleanly along the brow
      g.add(makeTaperedTube(
        THREE,
        [[-0.14, 0.36, 0.32], [0.05, 0.31, 0.41], [0.24, 0.23, 0.38]],
        (t) => 0.062 * Math.sin(t * Math.PI * 0.85 + 0.2),
        mat, 14, 10, () => [0.55, 1.1]
      ));
      g.add(makeTaperedTube(
        THREE,
        [[-0.14, 0.36, 0.32], [-0.26, 0.28, 0.38], [-0.36, 0.17, 0.32]],
        (t) => 0.054 * Math.sin(t * Math.PI * 0.85 + 0.2),
        mat, 12, 10, () => [0.55, 1.05]
      ));
      break;
    }
    case 2: { // Close buzz cut (tight matte cap)
      const buzzMat = clayMat(THREE, shade(K.hair, 0.06), { roughness: 0.82, metalness: 0.02, kind: 'hair' });
      g.add(makeHairShell(THREE, buzzMat, (nx, ny, nz, az, el) => {
        const absAz = Math.abs(az);
        const hairline = absAz < 1.15 ? 0.50 - 0.16 * Math.pow(absAz / 1.15, 1.6) : -0.32;
        const mask = smoothstep(hairline - 0.08, hairline + 0.06, el);
        return 0.43 + mask * (0.478 - 0.43);
      }));
      break;
    }
    case 3: { // Spiky tuft crown (chunky, broad, stylized Nintendo Mii spikes!)
      g.add(makeShortShell({ lift: 0.05, bangDip: 0.05, napeY: -0.42 }));
      const spikes = [
        // Broad hero center tuft
        [[0, 0.38, 0.05], [0, 0.58, 0.06], [0, 0.75, 0.02]],
        // Inner-left & inner-right chunky tufts
        [[-0.14, 0.36, 0.06], [-0.23, 0.55, 0.06], [-0.32, 0.69, 0.01]],
        [[0.14, 0.36, 0.06], [0.23, 0.55, 0.06], [0.32, 0.69, 0.01]],
        // Outer-left & outer-right swept tufts
        [[-0.27, 0.27, 0.04], [-0.41, 0.41, 0.04], [-0.50, 0.53, -0.01]],
        [[0.27, 0.27, 0.04], [0.41, 0.41, 0.04], [0.50, 0.53, -0.01]],
        // Front crown & back volume tufts
        [[-0.08, 0.34, 0.22], [-0.12, 0.48, 0.30], [-0.14, 0.56, 0.34]],
        [[0.09, 0.34, 0.22], [0.13, 0.48, 0.30], [0.15, 0.55, 0.34]],
        [[-0.16, 0.32, -0.20], [-0.22, 0.46, -0.34], [-0.26, 0.55, -0.42]],
        [[0.16, 0.32, -0.20], [0.22, 0.46, -0.34], [0.26, 0.55, -0.42]],
        [[0, 0.34, -0.24], [0, 0.49, -0.39], [0, 0.59, -0.46]]
      ];
      if (!hasDomeHat) {
        for (const pts of spikes) {
          g.add(makeTaperedTube(THREE, pts, (t) => 0.145 * Math.pow(1 - t, 0.9), mat, 12, 10, () => [0.78, 1.05]));
        }
      }
      break;
    }
    case 4: { // Fluffy afro cloud (lush unified organic curly silhouette!)
      g.add(makeHairShell(THREE, mat, (nx, ny, nz, az, el) => {
        const absAz = Math.abs(az);
        const scallop = Math.cos(az * 7) * 0.04;
        const hairline = absAz < 1.28 ? 0.44 + scallop - 0.28 * Math.pow(absAz / 1.28, 2.2) : -0.58;
        const mask = smoothstep(hairline - 0.12, hairline + 0.08, el);
        const puffBump =
          Math.sin(nx * 10.5) * Math.cos(ny * 10.5) * 0.028 +
          Math.cos(nz * 11.0 + nx * 7.0) * 0.022;
        const topVol = 0.63 + 0.07 * Math.max(0, ny) + puffBump;
        const r = 0.43 + mask * (topVol - 0.43);
        return crownCap(r, ny);
      }, 56, 42));
      if (!hasDomeHat) {
        for (const [x, y, z, r] of [
          [0, 0.46, -0.02, 0.29],
          [-0.30, 0.38, -0.02, 0.25], [0.30, 0.38, -0.02, 0.25],
          [-0.46, 0.16, -0.08, 0.23], [0.46, 0.16, -0.08, 0.23],
          [-0.28, 0.30, -0.28, 0.25], [0.28, 0.30, -0.28, 0.25],
          [0, 0.22, -0.38, 0.26],
          [-0.42, -0.08, -0.14, 0.20], [0.42, -0.08, -0.14, 0.20]
        ]) {
          const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat);
          m.position.set(x, y, z);
          m.castShadow = true;
          g.add(m);
        }
      }
      break;
    }
    case 5: { // Long straight flowing hair (parted top + seamless shoulder-length drape!)
      g.add(makeShortShell({ lift: 0.048, centerPart: true, napeY: -0.45, sideburns: false }));
      g.add(makeBackDrape(THREE, mat, {
        topY: 0.36,
        bottomY: -0.78,
        openAngle: 0.94,
        profileFn: (u, v) => 0.495 + v * 0.055
      }));
      // Soft side-swept bangs blending smoothly from part down the cheeks
      g.add(makeTaperedTube(
        THREE,
        [[-0.04, 0.42, 0.26], [-0.25, 0.31, 0.35], [-0.41, 0.08, 0.26], [-0.45, -0.24, 0.15]],
        (t) => 0.062 * Math.sin(t * Math.PI * 0.8 + 0.2),
        mat, 16, 10, () => [0.50, 1.05]
      ));
      g.add(makeTaperedTube(
        THREE,
        [[0.02, 0.42, 0.26], [0.24, 0.31, 0.35], [0.41, 0.08, 0.26], [0.45, -0.24, 0.15]],
        (t) => 0.062 * Math.sin(t * Math.PI * 0.8 + 0.2),
        mat, 16, 10, () => [0.50, 1.05]
      ));
      break;
    }
    case 6: { // Neat chin-length bob cut with crisp straight fringe!
      g.add(makeShortShell({ lift: 0.052, straightFringe: true, napeY: -0.45, sideburns: false }));
      g.add(makeBackDrape(THREE, mat, {
        topY: 0.36,
        bottomY: -0.44,
        openAngle: 0.98,
        profileFn: (u, v) => 0.502 + Math.sin(v * Math.PI * 0.85) * 0.042 - v * v * 0.042
      }));
      break;
    }
    case 7: { // Side ponytail (neat crop + scrunchie + lush curved flowing tail on right!)
      g.add(makeShortShell({ lift: 0.045, bangDip: 0.04, partX: -0.28, napeY: -0.44 }));
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.032, 12, 20), tieMat);
      tie.position.set(0.42, 0.14, -0.18);
      tie.rotation.set(0.2, Math.PI * 0.35, -0.35);
      g.add(tie);
      g.add(makeTaperedTube(
        THREE,
        [
          [0.39, 0.14, -0.16],
          [0.56, 0.12, -0.22],
          [0.64, -0.08, -0.24],
          [0.59, -0.34, -0.20],
          [0.49, -0.54, -0.16]
        ],
        (t) => 0.065 + Math.sin(t * Math.PI) * 0.095 * (1 - t * 0.35),
        mat, 22, 14
      ));
      g.add(makeTaperedTube(
        THREE,
        [
          [0.41, 0.12, -0.17],
          [0.62, 0.04, -0.14],
          [0.68, -0.20, -0.14],
          [0.58, -0.46, -0.12]
        ],
        (t) => 0.042 + Math.sin(t * Math.PI) * 0.065 * (1 - t * 0.3),
        mat, 18, 10
      ));
      break;
    }
    case 8: { // Sleek top bun with colored scrunchie
      g.add(makeShortShell({ lift: 0.032, bangDip: 0.0, centerPart: false, napeY: -0.44 }));
      if (!hasDomeHat) {
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.034, 12, 24), tieMat);
        tie.rotation.x = Math.PI / 2;
        tie.position.set(0, 0.49, -0.05);
        g.add(tie);
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.205, 24, 18), mat);
        bun.scale.set(1.04, 0.88, 1.04);
        bun.position.set(0, 0.61, -0.06);
        bun.castShadow = true;
        g.add(bun);
      }
      break;
    }
    case 9: { // Mohawk (plush sculpted triangular-tapered crest fin!)
      g.add(makeHairShell(THREE, mat, (nx, ny, nz, az, el) => {
        const inStrip = Math.abs(nx) < 0.19 && el > -0.35 && (nz < 0.72 || ny > 0.30);
        const stripMask = inStrip ? smoothstep(0.19, 0.05, Math.abs(nx)) * smoothstep(-0.35, -0.15, el) : 0;
        const frontMask = smoothstep(0.76, 0.56, nz - ny * 0.45);
        const m = stripMask * frontMask;
        const r = 0.43 + m * (0.505 - 0.43);
        return crownCap(r, ny);
      }));
      if (!hasDomeHat) {
        const shape = new THREE.Shape();
        shape.moveTo(0.32, 0.32);
        shape.quadraticCurveTo(0.42, 0.58, 0.22, 0.73);
        shape.quadraticCurveTo(0.04, 0.82, -0.12, 0.75);
        shape.quadraticCurveTo(-0.36, 0.68, -0.53, 0.47);
        shape.quadraticCurveTo(-0.62, 0.25, -0.60, 0.02);
        shape.quadraticCurveTo(-0.56, -0.18, -0.48, -0.26);
        shape.lineTo(-0.38, -0.20);
        shape.quadraticCurveTo(-0.42, 0.14, -0.24, 0.38);
        shape.quadraticCurveTo(0.02, 0.44, 0.32, 0.32);
        shape.closePath();

        const finGeo = new THREE.ExtrudeGeometry(shape, {
          depth: 0.14,
          bevelEnabled: true,
          bevelThickness: 0.032,
          bevelSize: 0.028,
          bevelSegments: 4
        });
        finGeo.translate(0, 0, -0.07);
        finGeo.rotateY(-Math.PI / 2);
        // Taper the outer crest ridge cleanly to a plush sculpted peak so it isn't a flat wall!
        const fp = finGeo.attributes.position;
        for (let i = 0; i < fp.count; i++) {
          const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i);
          const rad = Math.hypot(y, z);
          const taper = 1 - smoothstep(0.45, 0.80, rad) * 0.72;
          fp.setX(i, x * taper);
        }
        finGeo.computeVertexNormals();
        const fin = new THREE.Mesh(finGeo, mat);
        fin.castShadow = true;
        g.add(fin);
      }
      break;
    }
    case 10: { // Side-swept swoop (snug, sleek forehead-hugging asymmetrical swoop!)
      g.add(makeShortShell({ lift: 0.052, bangDip: 0.04, partX: 0.48, napeY: -0.44 }));
      // Sleek curved swoop hugging the forehead contour cleanly with zero gap!
      g.add(makeTaperedTube(
        THREE,
        [
          [0.24, 0.36, 0.24],
          [0.06, 0.35, 0.38],
          [-0.14, 0.28, 0.41],
          [-0.31, 0.18, 0.34],
          [-0.41, 0.06, 0.21]
        ],
        (t) => 0.038 + Math.sin(t * Math.PI) * 0.052,
        mat, 22, 12, () => [0.48, 1.1]
      ));
      break;
    }
    case 11: { // Twin pigtails (center-parted shell + colored hair ties + cute curved tapered tails!)
      g.add(makeShortShell({ lift: 0.042, centerPart: true, napeY: -0.44 }));
      for (const side of [-1, 1]) {
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.028, 10, 18), tieMat);
        tie.position.set(side * 0.46, -0.02, -0.10);
        tie.rotation.y = side * Math.PI * 0.42;
        g.add(tie);

        g.add(makeTaperedTube(
          THREE,
          [
            [side * 0.45, -0.02, -0.10],
            [side * 0.58, -0.08, -0.11],
            [side * 0.64, -0.24, -0.10],
            [side * 0.59, -0.42, -0.08]
          ],
          (t) => 0.058 + Math.sin(t * Math.PI * 0.92) * 0.095,
          mat, 18, 14
        ));
      }
      break;
    }
    case 12: { // Long wavy flowing hair (undulating sculpted S-curve back & sides drape!)
      g.add(makeShortShell({ lift: 0.054, centerPart: true, napeY: -0.45, sideburns: false }));
      g.add(makeBackDrape(THREE, mat, {
        topY: 0.36,
        bottomY: -0.80,
        openAngle: 0.94,
        segU: 42,
        segV: 28,
        profileFn: (u, v, a) => {
          const waveY = Math.sin(v * Math.PI * 4.5) * 0.040;
          const waveA = Math.cos(a * 6 + v * 5) * 0.018;
          return 0.502 + v * 0.072 + waveY + waveA;
        }
      }));
      for (const side of [-1, 1]) {
        g.add(makeTaperedTube(
          THREE,
          [
            [side * 0.04, 0.42, 0.26],
            [side * 0.28, 0.30, 0.34],
            [side * 0.44, 0.08, 0.24],
            [side * 0.48, -0.18, 0.18],
            [side * 0.44, -0.44, 0.16],
            [side * 0.48, -0.68, 0.14]
          ],
          (t) => 0.064 * Math.sin(t * Math.PI * 0.85 + 0.15),
          mat, 22, 10, () => [0.55, 1.05]
        ));
      }
      break;
    }
    default: { // 13: Shaggy messy bangs + playful top tufts (zero weird horizontal side pokers!)
      g.add(makeShortShell({ lift: 0.052, shaggy: true, napeY: -0.46 }));
      // Chunky jagged forward bangs hugging the brow
      for (const [x0, x1, y1, z1] of [
        [-0.26, -0.34, 0.15, 0.36],
        [-0.10, -0.14, 0.19, 0.43],
        [0.06, 0.10, 0.18, 0.44],
        [0.24, 0.32, 0.15, 0.37]
      ]) {
        g.add(makeTaperedTube(
          THREE,
          [[x0, 0.38, 0.24], [(x0 + x1) * 0.5, 0.30, 0.37], [x1, y1, z1]],
          (t) => 0.064 * (1 - t * 0.78),
          mat, 10, 8, () => [0.52, 1.05]
        ));
      }
      // Subtle shaggy cowlick tufts on crown
      if (!hasDomeHat) {
        for (const pts of [
          [[-0.08, 0.44, 0.04], [-0.15, 0.57, 0.06], [-0.24, 0.63, 0.05]],
          [[0.07, 0.45, 0.02], [0.15, 0.58, 0.04], [0.22, 0.64, 0.02]]
        ]) {
          g.add(makeTaperedTube(THREE, pts, (t) => 0.085 * (1 - t * 0.82), mat, 10, 8));
        }
      }
      break;
    }
  }
  headGroup.add(g);
}

/* ---------- True Hollow & Shaped 3D Glasses (gl 0..7) ---------- */

function makeRoundedRectShape(THREE, w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2;
  const cr = Math.min(r, hw, hh);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function makeRoundedRectPath(THREE, w, h, r) {
  const p = new THREE.Path();
  const hw = w / 2, hh = h / 2;
  const cr = Math.min(r, hw, hh);
  p.moveTo(-hw + cr, -hh);
  p.lineTo(hw - cr, -hh);
  p.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  p.lineTo(hw, hh - cr);
  p.quadraticCurveTo(hw, hh, hw - cr, hh);
  p.lineTo(-hw + cr, hh);
  p.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  p.lineTo(-hw, -hh + cr);
  p.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return p;
}

function makeStarShape(THREE, outerR, innerR, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function makeHeartShape(THREE, sc = 0.115) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.88 * sc);
  s.bezierCurveTo(1.25 * sc, -0.15 * sc, 1.15 * sc, 0.92 * sc, 0, 0.42 * sc);
  s.bezierCurveTo(-1.15 * sc, 0.92 * sc, -1.25 * sc, -0.15 * sc, 0, -0.88 * sc);
  return s;
}

function addGlasses(THREE, headGroup, c, dims) {
  if (!c.gl) return;
  const g = new THREE.Group();
  const F = faceLayoutCanvas(c);
  const avgCanvasY = (F.L.y + F.R.y) / 2 - off(c, 'glY') * 5.2;
  const ptL = faceToHead3D(F.L.x, avgCanvasY, dims, 1.03);
  const ptR = faceToHead3D(F.R.x, avgCanvasY, dims, 1.03);
  const ptC = faceToHead3D(256, avgCanvasY, dims, 1.05);

  const eyeHalf = Math.max(0.115, Math.min(0.24, Math.abs(ptR.x - ptL.x) * 0.5));
  const sc = grow(off(c, 'glS'), 0.05, 0.08);
  g.position.set(0, ptC.y, ptC.z + 0.015);
  g.rotation.z = -(off(c, 'glR') * 3 * Math.PI) / 180;
  g.scale.setScalar(sc);

  const frameMat = clayMat(THREE, c.gl === 5 ? GOLD : INK, { roughness: 0.25, metalness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.20,
    roughness: 0.08,
    metalness: 0.1,
    depthWrite: false
  });

  const lensW = c.gl === 3 ? 0.22 : 0.205;
  const lensH = 0.145;
  const outerEdgeX = eyeHalf + lensW * 0.48;

  const addBridgeAndTemples = (thick = 0.014) => {
    // Gently arched nose bridge
    const span = Math.max(0.03, eyeHalf - lensW * 0.46);
    g.add(makeTaperedTube(
      THREE,
      [[-span, 0.01, 0.0], [0, 0.032, 0.015], [span, 0.01, 0.0]],
      () => thick,
      frameMat, 8, 8
    ));
    // Curved temple arms reaching cleanly around the head to rest above the ears!
    const earX = dims.sx * 0.99;
    const earZ = -ptC.z - 0.04;
    for (const side of [-1, 1]) {
      g.add(makeTaperedTube(
        THREE,
        [
          [side * outerEdgeX, 0.015, -0.005],
          [side * Math.max(outerEdgeX + 0.04, earX * 0.96), 0.015, earZ * 0.35],
          [side * earX, 0.01, earZ * 0.85],
          [side * (earX * 0.96), -0.055, earZ - 0.06]
        ],
        () => thick * 0.85,
        frameMat, 12, 8
      ));
    }
  };

  if (c.gl === 5) { // Gold monocle on right eye + graceful drooping gold chain!
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.015, 12, 28), frameMat);
    rim.position.set(eyeHalf, 0, 0);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.094, 24), glassMat);
    lens.position.set(eyeHalf, 0, 0);
    g.add(rim, lens);
    // Curved gold chain drooping gracefully down the cheek
    g.add(makeTaperedTube(
      THREE,
      [
        [eyeHalf + 0.098, -0.01, 0],
        [eyeHalf + 0.145, -0.14, -0.03],
        [eyeHalf + 0.135, -0.28, -0.07],
        [eyeHalf + 0.08, -0.39, -0.10]
      ],
      () => 0.0075,
      frameMat, 14, 8
    ));
  } else {
    addBridgeAndTemples(c.gl === 6 ? 0.018 : 0.013);
    for (const side of [-1, 1]) {
      const x = side * eyeHalf;
      const lensHolder = new THREE.Group();
      lensHolder.position.set(x, 0, 0);
      // Slight subtle wrap-around tilt following the face curve
      lensHolder.rotation.y = -side * 0.14;

      if (c.gl === 1) { // Round wire glasses
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 12, 28), frameMat);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.092, 24), glassMat);
        lensHolder.add(rim, lens);
      } else if (c.gl === 2 || c.gl === 6) { // REAL hollow rectangular frames (thin or thick nerd!)
        const border = c.gl === 6 ? 0.032 : 0.018;
        const cr = c.gl === 6 ? 0.025 : 0.036;
        const outer = makeRoundedRectShape(THREE, lensW, lensH, cr);
        const hole = makeRoundedRectPath(THREE, lensW - border * 2, lensH - border * 2, Math.max(0.008, cr - border * 0.5));
        outer.holes.push(hole);
        const rimGeo = new THREE.ExtrudeGeometry(outer, {
          depth: 0.020,
          bevelEnabled: true,
          bevelThickness: 0.005,
          bevelSize: 0.004,
          bevelSegments: 2
        });
        rimGeo.translate(0, 0, -0.010);
        const rim = new THREE.Mesh(rimGeo, frameMat);
        const lensShape = makeRoundedRectShape(THREE, lensW - border * 1.8, lensH - border * 1.8, Math.max(0.008, cr - border * 0.5));
        const lens = new THREE.Mesh(new THREE.ShapeGeometry(lensShape), glassMat);
        lensHolder.add(rim, lens);
      } else if (c.gl === 3) { // Cool dark rounded sunglasses + crisp glossy white reflection bar!
        const sh = makeRoundedRectShape(THREE, 0.22, 0.145, 0.056);
        const geo = new THREE.ExtrudeGeometry(sh, {
          depth: 0.018,
          bevelEnabled: true,
          bevelThickness: 0.006,
          bevelSize: 0.005,
          bevelSegments: 3
        });
        geo.translate(0, 0, -0.009);
        const shadeMat = new THREE.MeshStandardMaterial({ color: '#140f24', roughness: 0.14, metalness: 0.35 });
        const lens = new THREE.Mesh(geo, shadeMat);
        const shine = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.011, 0.052, 4, 8),
          new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.72 })
        );
        shine.rotation.z = Math.PI / 2 - 0.18;
        shine.position.set(-0.032, 0.032, 0.018);
        lensHolder.add(lens, shine);
      } else if (c.gl === 4) { // TRUE 5-pointed bright pink star glasses!
        const starOut = makeStarShape(THREE, 0.130, 0.070, 5);
        const rimGeo = new THREE.ExtrudeGeometry(starOut, {
          depth: 0.010,
          bevelEnabled: true,
          bevelThickness: 0.003,
          bevelSize: 0.003,
          bevelSegments: 2
        });
        rimGeo.translate(0, 0, -0.005);
        const rim = new THREE.Mesh(rimGeo, frameMat);
        const starIn = makeStarShape(THREE, 0.112, 0.058, 5);
        const lensGeo = new THREE.ExtrudeGeometry(starIn, { depth: 0.024, bevelEnabled: false });
        lensGeo.translate(0, 0, -0.012);
        const pinkMat = new THREE.MeshStandardMaterial({
          color: '#ff5fa2',
          emissive: '#ff2a85',
          emissiveIntensity: 0.16,
          roughness: 0.24,
          metalness: 0.06
        });
        const lens = new THREE.Mesh(lensGeo, pinkMat);
        lensHolder.add(rim, lens);
      } else if (c.gl === 7) { // TRUE sculpted bright red heart glasses!
        const heartOut = makeHeartShape(THREE, 0.124);
        const rimGeo = new THREE.ExtrudeGeometry(heartOut, {
          depth: 0.010,
          bevelEnabled: true,
          bevelThickness: 0.003,
          bevelSize: 0.003,
          bevelSegments: 2
        });
        rimGeo.translate(0, 0, -0.005);
        const rim = new THREE.Mesh(rimGeo, frameMat);
        const heartIn = makeHeartShape(THREE, 0.106);
        const lensGeo = new THREE.ExtrudeGeometry(heartIn, { depth: 0.024, bevelEnabled: false });
        lensGeo.translate(0, 0, -0.012);
        const redMat = new THREE.MeshStandardMaterial({
          color: '#e6223d',
          emissive: '#b50d25',
          emissiveIntensity: 0.16,
          roughness: 0.24,
          metalness: 0.06
        });
        const lens = new THREE.Mesh(lensGeo, redMat);
        lensHolder.add(rim, lens);
      }
      g.add(lensHolder);
    }
  }
  headGroup.add(g);
}

/* ---------- Sculpted 3D Hats (ht 0..10) ---------- */

function addHat(THREE, headGroup, c, K, dims, refs) {
  if (!c.ht) return;
  const g = new THREE.Group();
  const mat = clayMat(THREE, K.hat, { roughness: 0.45, kind: 'cloth' });
  const dark = clayMat(THREE, shade(K.hat, -0.25), { roughness: 0.52, kind: 'cloth' });
  const light = clayMat(THREE, shade(K.hat, 0.30), { roughness: 0.44, kind: 'cloth' });
  const gold = clayMat(THREE, GOLD, { roughness: 0.24, metalness: 0.55 });

  // Scale snugly to head shape so hats never float or clip
  const hsx = dims.sx / 0.46;
  const hsz = dims.sz / 0.46;
  const hy = dims.sy * 0.84 + off(c, 'htY') * 0.02;
  g.position.set(0, hy, 0);
  g.rotation.z = -(off(c, 'htR') * 3.5 * Math.PI) / 180;
  const userSc = grow(off(c, 'htS'), 0.05, 0.07);
  g.scale.set(hsx * userSc, userSc, hsz * userSc);

  switch (c.ht) {
    case 1: { // Baseball cap (snug dome + prominent curved sculpted front visor!)
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.518, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
      dome.position.set(0, -0.24, -0.01);
      dome.rotation.x = -0.06;
      dome.castShadow = true;

      // Prominent sculpted baseball visor jutting clearly forward over the brow!
      const billShape = new THREE.Shape();
      billShape.moveTo(-0.43, 0);
      billShape.quadraticCurveTo(-0.42, 0.44, 0, 0.49);
      billShape.quadraticCurveTo(0.42, 0.44, 0.43, 0);
      billShape.quadraticCurveTo(0, 0.08, -0.43, 0);
      const billGeo = new THREE.ExtrudeGeometry(billShape, {
        depth: 0.028,
        bevelEnabled: true,
        bevelThickness: 0.010,
        bevelSize: 0.008,
        bevelSegments: 3
      });
      billGeo.rotateX(Math.PI / 2);
      const bp = billGeo.attributes.position;
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
        bp.setY(i, y - x * x * 0.28 - z * 0.07);
      }
      billGeo.computeVertexNormals();
      const bill = new THREE.Mesh(billGeo, dark);
      bill.position.set(0, -0.20, 0.25);
      bill.castShadow = true;

      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), dark);
      btn.position.set(0, 0.275, -0.03);
      g.add(dome, bill, btn);
      break;
    }
    case 2: { // Knit beanie + thick cuff + fluffy white pom-pom nestled snugly on top
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.520, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
      dome.position.set(0, -0.24, -0.015);
      dome.rotation.x = -0.10;
      dome.castShadow = true;

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.076, 16, 36), dark);
      cuff.rotation.x = Math.PI / 2 - 0.10;
      cuff.position.set(0, -0.21, -0.01);
      cuff.castShadow = true;

      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.112, 18, 14), clayMat(THREE, '#ffffff', { roughness: 0.72 }));
      pom.position.set(0, 0.30, -0.05);
      pom.castShadow = true;
      g.add(dome, cuff, pom);
      break;
    }
    case 3: { // Royal golden crown with continuous scalloped points & jewels
      const crownGeo = new THREE.CylinderGeometry(0.35, 0.31, 0.24, 30, 6, true);
      const cp = crownGeo.attributes.position;
      for (let i = 0; i < cp.count; i++) {
        const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
        if (y > 0) {
          const a = Math.atan2(x, z);
          const spike = Math.pow(Math.abs(Math.cos(a * 2.5)), 1.6);
          cp.setY(i, y + spike * 0.16);
        }
      }
      crownGeo.computeVertexNormals();
      const crownMat = clayMat(THREE, GOLD, { roughness: 0.22, metalness: 0.6, side: THREE.DoubleSide });
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.y = 0.13;
      crown.castShadow = true;
      g.add(crown);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.032, 12, 32), gold);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.02;
      g.add(rim);

      const gems = ['#e0213a', '#2f8cff', '#22c55e', '#a855f7', '#ff5fa2'];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        // Gold orb on each peak
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), gold);
        orb.position.set(Math.sin(a) * 0.35, 0.42, Math.cos(a) * 0.35);
        g.add(orb);
        // Jewel centered on the band below each point
        const gem = new THREE.Mesh(
          new THREE.SphereGeometry(0.042, 12, 10),
          clayMat(THREE, gems[i], { roughness: 0.16, metalness: 0.3 })
        );
        gem.scale.set(1, 1.15, 0.6);
        gem.position.set(Math.sin(a) * 0.335, 0.10, Math.cos(a) * 0.335);
        g.add(gem);
      }
      break;
    }
    case 4: { // Classic Top Hat
      const brimGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.042, 36);
      const bp = brimGeo.attributes.position;
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
        // Gentle classic top-hat side curl
        bp.setY(i, y + x * x * 0.18 - z * z * 0.06);
      }
      brimGeo.computeVertexNormals();
      const brim = new THREE.Mesh(brimGeo, dark);
      brim.position.y = 0.03;
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.50, 28), mat);
      cyl.position.y = 0.28;
      cyl.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.326, 0.318, 0.09, 28), light);
      band.position.y = 0.10;
      g.add(brim, cyl, band);
      break;
    }
    case 5: { // Sculpted Cowboy Hat (rolled-up sides + pinched center crease!)
      const brimGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.04, 40, 4);
      const bp = brimGeo.attributes.position;
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
        const r = Math.hypot(x, z);
        if (r > 0.28) {
          const edge = (r - 0.28) / 0.40;
          // Roll sides UP strongly, dip front & back slightly down!
          const sideFactor = (x * x - z * z * 0.45) / (r * r + 0.001);
          bp.setY(i, y + sideFactor * edge * edge * 0.22);
        }
      }
      brimGeo.computeVertexNormals();
      const brim = new THREE.Mesh(brimGeo, clayMat(THREE, shade(K.hat, -0.08)));
      brim.scale.set(1.06, 1, 0.90);
      brim.position.y = 0.01;
      brim.castShadow = true;

      // Pinched cattleman cowboy crown
      const crownGeo = new THREE.SphereGeometry(0.37, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58);
      const cp = crownGeo.attributes.position;
      for (let i = 0; i < cp.count; i++) {
        const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
        // Center crease dip along X=0 at top of crown + subtle side pinches
        const crease = Math.exp(-Math.pow(x / 0.11, 2)) * smoothstep(0.18, 0.36, y) * 0.095;
        cp.setY(i, y * 1.12 - crease);
      }
      crownGeo.computeVertexNormals();
      const crown = new THREE.Mesh(crownGeo, mat);
      crown.position.y = -0.01;
      crown.castShadow = true;

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.378, 0.075, 28), dark);
      band.position.y = 0.06;
      g.add(brim, crown, band);
      break;
    }
    case 6: { // Sport headband (wraps cleanly OUTSIDE head & hair + dashed stripe!)
      const cv = document.createElement('canvas');
      cv.width = 256; cv.height = 64;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = K.hat;
      ctx.fillRect(0, 0, 256, 64);
      ctx.strokeStyle = shade(K.hat, 0.35);
      ctx.lineWidth = 8;
      ctx.setLineDash([18, 14]);
      ctx.beginPath(); ctx.moveTo(0, 32); ctx.lineTo(256, 32); ctx.stroke();
      const tex = new THREE.CanvasTexture(cv);
      tex.wrapS = THREE.RepeatWrapping;
      tex.repeat.set(3, 1);
      tex.colorSpace = THREE.SRGBColorSpace;
      const bandMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.505, 0.515, 0.11, 36, 1, true), bandMat);
      band.position.set(0, -0.17, 0.01);
      band.rotation.x = -0.16;
      // Add inner wall so it has cozy cloth thickness
      const bandThick = new THREE.Mesh(new THREE.TorusGeometry(0.506, 0.032, 10, 36), bandMat);
      bandThick.rotation.x = Math.PI / 2 - 0.16;
      bandThick.position.set(0, -0.17, 0.01);
      g.add(band, bandThick);
      break;
    }
    case 7: { // Polka-dot Party Cone Hat + golden pom-pom!
      const cv = document.createElement('canvas');
      cv.width = 256; cv.height = 256;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = K.hat;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#ffffff';
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 6; col++) {
          ctx.beginPath();
          ctx.arc((col + (row % 2) * 0.5) * 44, row * 52 + 24, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      const dotMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 });

      const party = new THREE.Group();
      party.position.set(-0.04, 0.02, 0.02);
      party.rotation.z = 0.22;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.54, 24), dotMat);
      cone.position.y = 0.25;
      cone.castShadow = true;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), gold);
      pom.position.y = 0.54;
      party.add(cone, pom);
      g.add(party);
      break;
    }
    case 8: { // Cute sculpted 3D Side Hair Bow
      const bow = new THREE.Group();
      bow.position.set(0.30, 0.04, 0.16);
      bow.rotation.set(-0.15, 0.35, -0.42);
      for (const side of [-1, 1]) {
        const wingShape = new THREE.Shape();
        wingShape.moveTo(0, 0);
        wingShape.bezierCurveTo(side * 0.08, 0.13, side * 0.23, 0.14, side * 0.24, 0);
        wingShape.bezierCurveTo(side * 0.23, -0.14, side * 0.08, -0.13, 0, 0);
        const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
          depth: 0.045,
          bevelEnabled: true,
          bevelThickness: 0.022,
          bevelSize: 0.015,
          bevelSegments: 4
        });
        wingGeo.translate(0, 0, -0.0225);
        const wing = new THREE.Mesh(wingGeo, mat);
        wing.castShadow = true;
        bow.add(wing);
      }
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), dark);
      knot.scale.set(0.9, 1.15, 1.0);
      bow.add(knot);
      g.add(bow);
      break;
    }
    case 9: { // Multi-panel Spinning Propeller Beanie Cap!
      const cv = document.createElement('canvas');
      cv.width = 512; cv.height = 128;
      const ctx = cv.getContext('2d');
      const cols = K.hat.toLowerCase() === '#ffffff'
        ? ['#ff3b4f', '#ffc400', '#2f8cff', '#22c55e', '#ff8a00', '#9b5cff']
        : [K.hat, shade(K.hat, 0.36), shade(K.hat, -0.26), K.hat, shade(K.hat, 0.36), shade(K.hat, -0.26)];
      const segW = 512 / cols.length;
      cols.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(i * segW, 0, segW + 1, 128);
      });
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      const panelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.44 });

      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.515, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.54), panelMat);
      dome.position.set(0, -0.26, -0.01);
      dome.castShadow = true;

      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.11, 10), clayMat(THREE, INK));
      stick.position.y = 0.27;

      const prop = new THREE.Group();
      prop.position.y = 0.32;
      const bladeGeo = new THREE.CapsuleGeometry(0.044, 0.19, 6, 10);
      bladeGeo.rotateZ(Math.PI / 2);
      const b1 = new THREE.Mesh(bladeGeo, clayMat(THREE, '#ff3b4f', { roughness: 0.26 }));
      b1.scale.set(1, 0.45, 1.1);
      b1.position.x = -0.145;
      const b2 = new THREE.Mesh(bladeGeo, clayMat(THREE, '#2f8cff', { roughness: 0.26 }));
      b2.scale.set(1, 0.45, 1.1);
      b2.position.x = 0.145;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), gold);
      prop.add(b1, b2, cap);
      refs.prop = prop;
      g.add(dome, stick, prop);
      break;
    }
    case 10: { // 3D 5-Petal Flower Crown wrapping cleanly OUTSIDE hair!
      const vine = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.022, 8, 36), clayMat(THREE, '#22a35a', { roughness: 0.55 }));
      vine.rotation.x = Math.PI / 2 - 0.16;
      vine.position.set(0, -0.13, 0.0);
      g.add(vine);

      const cols = ['#ff5fa2', GOLD, '#ffffff', '#ff5fa2', GOLD, '#ffffff', '#ff5fa2', GOLD];
      const centerMat = clayMat(THREE, K.hat, { roughness: 0.38 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const fl = new THREE.Group();
        const fx = Math.sin(a) * 0.51;
        const fz = Math.cos(a) * 0.51;
        const fy = -0.13 + Math.cos(a) * 0.075;
        fl.position.set(fx, fy, fz);
        fl.lookAt(fx * 2, fy + 0.12, fz * 2);

        const pMat = clayMat(THREE, cols[i], { roughness: 0.42 });
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), pMat);
          petal.scale.set(1, 1, 0.45);
          petal.position.set(Math.cos(pa) * 0.052, Math.sin(pa) * 0.052, 0);
          fl.add(petal);
        }
        const bud = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), centerMat);
        bud.position.z = 0.018;
        fl.add(bud);
        g.add(fl);
      }
      break;
    }
  }
  headGroup.add(g);
}

/* ---------- Sculpted Organic 3D Extras (ex 0..8) ---------- */

function addExtras(THREE, headGroup, c, K, dims, refs) {
  if (!c.ex || c.ex === 8) return; // 8 = elf ears handled in addEars
  const g = new THREE.Group();
  const mat = clayMat(THREE, K.x, { roughness: 0.44 });
  const pink = clayMat(THREE, '#ff9fbd', { roughness: 0.48 });
  const gold = clayMat(THREE, GOLD, { roughness: 0.22, metalness: 0.55, emissive: '#ffc400', emissiveIntensity: 0.24 });

  const hsx = dims.sx / 0.46;
  const hsz = dims.sz / 0.46;
  g.position.set(0, dims.sy * 0.85 + off(c, 'exY') * 0.02, 0);
  g.rotation.z = -(off(c, 'exR') * 3.5 * Math.PI) / 180;
  const userSc = grow(off(c, 'exS'), 0.05, 0.08);
  g.scale.set(hsx * userSc, userSc, hsz * userSc);

  switch (c.ex) {
    case 1: { // Sculpted rounded triangular Cat Ears + recessed pink inner ear
      const outerShape = new THREE.Shape();
      outerShape.moveTo(-0.13, -0.02);
      outerShape.quadraticCurveTo(-0.12, 0.14, 0, 0.27);
      outerShape.quadraticCurveTo(0.12, 0.14, 0.13, -0.02);
      outerShape.closePath();
      const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
        depth: 0.045,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.016,
        bevelSegments: 4
      });
      outerGeo.translate(0, 0, -0.0225);

      const innerShape = new THREE.Shape();
      innerShape.moveTo(-0.07, 0.02);
      innerShape.quadraticCurveTo(-0.06, 0.12, 0, 0.19);
      innerShape.quadraticCurveTo(0.06, 0.12, 0.07, 0.02);
      innerShape.closePath();
      const innerGeo = new THREE.ExtrudeGeometry(innerShape, { depth: 0.012, bevelEnabled: false });

      for (const side of [-1, 1]) {
        const eg = new THREE.Group();
        eg.position.set(side * 0.29, -0.02, 0.0);
        eg.rotation.set(0.08, -side * 0.18, -side * 0.36);
        const ear = new THREE.Mesh(outerGeo, mat);
        ear.castShadow = true;
        const inn = new THREE.Mesh(innerGeo, pink);
        inn.position.z = 0.036;
        eg.add(ear, inn);
        g.add(eg);
      }
      break;
    }
    case 2: { // Tall graceful tapered Bunny Ears + soft pink inner ovals
      const earGeo = new THREE.SphereGeometry(0.11, 20, 16);
      earGeo.scale(0.88, 2.75, 0.45);
      const innGeo = new THREE.SphereGeometry(0.062, 16, 12);
      innGeo.scale(0.75, 2.45, 0.28);
      for (const side of [-1, 1]) {
        const eg = new THREE.Group();
        eg.position.set(side * 0.19, 0.26, -0.03);
        eg.rotation.set(0.06, -side * 0.12, -side * 0.18);
        const ear = new THREE.Mesh(earGeo, mat);
        ear.castShadow = true;
        const inn = new THREE.Mesh(innGeo, pink);
        inn.position.set(0, -0.02, 0.038);
        eg.add(ear, inn);
        g.add(eg);
      }
      break;
    }
    case 3: { // Plump round Bear Ears (positioned cleanly outside hair!)
      const darkIn = clayMat(THREE, shade(K.x, -0.22));
      for (const side of [-1, 1]) {
        const eg = new THREE.Group();
        eg.position.set(side * 0.38, 0.03, -0.02);
        eg.rotation.y = -side * 0.15;
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), mat);
        ear.scale.set(1, 1, 0.56);
        ear.castShadow = true;
        const inn = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), darkIn);
        inn.scale.set(1, 1, 0.42);
        inn.position.z = 0.052;
        eg.add(ear, inn);
        g.add(eg);
      }
      break;
    }
    case 4: { // Curved sculpted Devil Horns (curving upward and inward!)
      for (const side of [-1, 1]) {
        g.add(makeTaperedTube(
          THREE,
          [
            [side * 0.21, -0.02, 0.06],
            [side * 0.30, 0.12, 0.09],
            [side * 0.29, 0.27, 0.10],
            [side * 0.20, 0.37, 0.11]
          ],
          (t) => 0.082 * Math.pow(1 - t, 0.88),
          mat, 16, 12
        ));
      }
      break;
    }
    case 5: { // Curved Bug Antennae + glossy bobbles!
      const stemMat = clayMat(THREE, INK, { roughness: 0.35 });
      for (const side of [-1, 1]) {
        g.add(makeTaperedTube(
          THREE,
          [
            [side * 0.11, -0.02, 0.04],
            [side * 0.16, 0.16, 0.07],
            [side * 0.26, 0.35, 0.08]
          ],
          () => 0.018,
          stemMat, 12, 8
        ));
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.074, 16, 14), mat);
        ball.position.set(side * 0.26, 0.36, 0.08);
        ball.castShadow = true;
        g.add(ball);
      }
      break;
    }
    case 6: { // Floating golden Halo
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.044, 14, 32), gold);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.28;
      refs.halo = halo;
      g.add(halo);
      break;
    }
    case 7: { // Twisted Spiral Unicorn Horn!
      const hGeo = new THREE.ConeGeometry(0.088, 0.44, 24, 20);
      const hp = hGeo.attributes.position;
      for (let i = 0; i < hp.count; i++) {
        const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
        const r = Math.hypot(x, z);
        if (r > 0.002) {
          const a = Math.atan2(z, x);
          const ridge = 1 + Math.sin(a * 3 + y * 34) * 0.12;
          hp.setX(i, x * ridge);
          hp.setZ(i, z * ridge);
        }
      }
      hGeo.computeVertexNormals();
      const horn = new THREE.Mesh(hGeo, clayMat(THREE, K.x, { roughness: 0.28, metalness: 0.22 }));
      horn.position.set(0, 0.18, 0.22);
      horn.rotation.x = 0.42;
      horn.castShadow = true;
      g.add(horn);
      break;
    }
  }
  headGroup.add(g);
}

/* ---------- Outfits & Mii Body (tp 0..6) ---------- */

function paintTorsoTexture(THREE, c, K) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  const d = shade(K.top, -0.22);
  const l = shade(K.top, 0.52);

  // Base shirt color
  ctx.fillStyle = K.top;
  ctx.fillRect(0, 0, 512, 512);

  // Note: Three.js LatheGeometry maps u=0..1 around 0..2*PI starting at +X -> -Z -> -X -> +Z!
  // Let's map front center (+Z) accurately: in LatheGeometry, x = r*sin(phi), z = r*cos(phi),
  // so phi = 0 (u = 0 and u = 1) IS +Z (FRONT CENTER)!!
  // Helper to paint symmetrically around u=0 / u=1 (wrapping cleanly across x=0 and x=512)!
  const drawFront = (fn) => {
    for (const cx of [0, 512]) {
      ctx.save();
      ctx.translate(cx, 0);
      fn(ctx);
      ctx.restore();
    }
  };

  // Top of torso is v=1 -> canvas y=0; bottom of torso is v=0 -> canvas y=512
  if (c.tp === 0) {
    // Classic T-shirt: crisp skin V-neck at top front
    drawFront((ctx) => {
      ctx.fillStyle = K.skin;
      ctx.beginPath();
      ctx.moveTo(-48, 0);
      ctx.lineTo(0, 128);
      ctx.lineTo(48, 0);
      ctx.closePath();
      ctx.fill();
    });
  } else if (c.tp === 1) {
    // Hoodie: white drawstrings + soft kangaroo pocket contour
    drawFront((ctx) => {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-24, 95); ctx.lineTo(-26, 225); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(24, 95); ctx.lineTo(26, 225); ctx.stroke();
      ctx.fillStyle = d;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.roundRect(-78, 305, 156, 108, 32);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  } else if (c.tp === 2) {
    // Collared shirt: crisp white pointed collar lapels + subtle front placket line
    drawFront((ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, 120);
      ctx.lineTo(-68, 52);
      ctx.lineTo(-34, 148);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 120);
      ctx.lineTo(68, 52);
      ctx.lineTo(34, 148);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = d;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 120); ctx.lineTo(0, 460); ctx.stroke();
    });
  } else if (c.tp === 3) {
    // Tank top: wide scooped skin neckline + clearly visible bare shoulders/straps!
    drawFront((ctx) => {
      ctx.fillStyle = K.skin;
      ctx.beginPath();
      ctx.moveTo(-72, 0);
      ctx.quadraticCurveTo(0, 225, 72, 0);
      ctx.closePath();
      ctx.fill();
    });
    // Bare outer shoulders leaving clean vertical tank straps
    ctx.fillStyle = K.skin;
    ctx.beginPath(); ctx.ellipse(122, 72, 54, 92, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(390, 72, 54, 92, 0, 0, Math.PI * 2); ctx.fill();
  } else if (c.tp === 4) {
    // Jacket: crisp white inner shirt strip + dark jacket lapels!
    drawFront((ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-34, 65, 68, 440);
      ctx.strokeStyle = d;
      ctx.lineWidth = 10;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-36, 75); ctx.lineTo(-66, 195); ctx.lineTo(-32, 235);
      ctx.moveTo(36, 75); ctx.lineTo(66, 195); ctx.lineTo(32, 235);
      ctx.stroke();
    });
  } else if (c.tp === 5) {
    // Striped sweater: clean wrapped horizontal light stripes + darker ribbed collar!
    ctx.fillStyle = l;
    ctx.fillRect(0, 185, 512, 46);
    ctx.fillRect(0, 280, 512, 46);
    ctx.fillRect(0, 375, 512, 46);
    ctx.fillStyle = d;
    ctx.fillRect(0, 0, 512, 92);
  } else if (c.tp === 6) {
    // Dress: curved skin neckline + darker waist sash belt!
    drawFront((ctx) => {
      ctx.fillStyle = K.skin;
      ctx.beginPath();
      ctx.moveTo(-54, 0);
      ctx.quadraticCurveTo(0, 138, 54, 0);
      ctx.closePath();
      ctx.fill();
    });
    ctx.fillStyle = d;
    ctx.fillRect(0, 286, 512, 34);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildMinimalShoeGeo(THREE) {
  const geo = new THREE.SphereGeometry(1, 32, 24);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) * 0.106;
    let y = p.getY(i) * 0.072;
    let z = p.getZ(i) * 0.152;
    // Slight tapered toe & sculpted heel counter
    if (z > 0.03) { x *= 1 - (z - 0.03) * 0.55; y *= 0.9; }
    if (y < -0.022) y = -0.022 + (y + 0.022) * 0.22; // clean flat sneaker sole
    p.setXYZ(i, x, y + 0.034, z + 0.044);
  }
  geo.computeVertexNormals();
  return geo;
}

function addBody(THREE, root, c, K, refs) {
  const body = new THREE.Group();
  const torsoTex = paintTorsoTexture(THREE, c, K);
  const topMat = applyGlossyRim(
    new THREE.MeshStandardMaterial({ map: torsoTex, roughness: FINISH === 'studio' ? 0.84 : 0.34, metalness: FINISH === 'studio' ? 0 : 0.05, ...(FINISH === 'studio' ? { bumpMap: weave(THREE, 'cloth'), bumpScale: 1.2 } : {}) }),
    FINISH === 'studio' ? 0.09 : 0.34
  );
  const topDark = clayMat(THREE, shade(K.top, -0.22), { roughness: 0.38, kind: 'cloth' });
  const pantsMat = clayMat(THREE, K.pants, { roughness: 0.42, kind: 'cloth' });
  const skinMat = clayMat(THREE, K.skin, { roughness: 0.32, kind: 'skin' });
  const shoeMat = clayMat(THREE, '#ffffff', { roughness: 0.24, metalness: 0.08, rim: 0.28 });
  const soleMat = clayMat(THREE, shade(K.top, -0.15), { roughness: 0.45, metalness: 0.04, rim: 0.12 });

  // Hips pivot at y = 0.50 so feet rest cleanly flush at y = 0!
  const hips = new THREE.Group();
  hips.position.y = 0.50;
  body.add(hips);
  refs.hips = hips;

  // Articulated Wii Mii legs (Hip -> Thigh -> Knee -> Shin -> Sculpted Sneaker!)
  const legGeo = new THREE.CapsuleGeometry(0.082, 0.22, 12, 24);
  const shoeGeo = buildMinimalShoeGeo(THREE);
  const soleGeo = new THREE.CylinderGeometry(0.104, 0.108, 0.024, 28);
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.128, 0.02, 0);

    const thigh = new THREE.Mesh(legGeo, pantsMat);
    thigh.position.y = -0.13;
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.25;

    const shin = new THREE.Mesh(legGeo, pantsMat);
    shin.position.y = -0.12;
    shin.castShadow = true;
    knee.add(shin);

    const shoe = new THREE.Group();
    shoe.position.y = -0.26;
    const upper = new THREE.Mesh(shoeGeo, shoeMat);
    upper.castShadow = true;
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.scale.set(1.0, 1, 1.38);
    sole.position.set(0, 0.012, 0.042);
    shoe.add(upper, sole);
    knee.add(shoe);

    leg.add(knee);
    hips.add(leg);

    if (side === -1) { refs.legL = leg; refs.kneeL = knee; }
    else { refs.legR = leg; refs.kneeR = knee; }
  }

  // Upper body group (pivots cleanly at the hips so poses lean/tilt naturally!)
  const torsoGroup = new THREE.Group();
  hips.add(torsoGroup);
  refs.torso = torsoGroup;

  // Smooth spline-interpolated Mii bell torso (or flared dress for tp=6)
  const ctrl = c.tp === 6
    ? [
        new THREE.Vector2(0.001, -0.12),
        new THREE.Vector2(0.39, -0.12),
        new THREE.Vector2(0.35, -0.02),
        new THREE.Vector2(0.30, 0.14),
        new THREE.Vector2(0.245, 0.36),
        new THREE.Vector2(0.205, 0.54),
        new THREE.Vector2(0.135, 0.62),
        new THREE.Vector2(0.001, 0.635)
      ]
    : [
        new THREE.Vector2(0.001, 0.00),
        new THREE.Vector2(0.26, 0.00),
        new THREE.Vector2(0.32, 0.06),
        new THREE.Vector2(0.31, 0.18),
        new THREE.Vector2(0.285, 0.32),
        new THREE.Vector2(0.225, 0.50),
        new THREE.Vector2(0.145, 0.61),
        new THREE.Vector2(0.001, 0.635)
      ];
  const smoothPts = new THREE.SplineCurve(ctrl).getPoints(28);
  const torso = new THREE.Mesh(new THREE.LatheGeometry(smoothPts, 56), topMat);
  torso.scale.set(1.05, 1, 0.88);
  torso.castShadow = true;
  torsoGroup.add(torso);

  // Clean minimal 3D outfit accents matching the Wii Mii aesthetic
  if (c.tp === 1) { // Hoodie: cozy 3D folded hood behind neck
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.056, 18, 36), topDark);
    hood.rotation.x = Math.PI / 2 + 0.18;
    hood.position.set(0, 0.59, -0.042);
    torsoGroup.add(hood);
  } else if (c.tp === 2) { // Collared shirt: neat sculpted buttons
    for (const by of [0.42, 0.30, 0.18]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.020, 14, 12), topDark);
      b.position.set(0, by, 0.248);
      torsoGroup.add(b);
    }
  } else if (c.tp === 6) { // Dress: clean waist sash belt
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.025, 14, 40), topDark);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.05, 0.88, 1);
    belt.position.y = 0.25;
    torsoGroup.add(belt);
  } else {
    // Subtle collar hem ring so the neck-to-shirt join looks finished
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.018, 12, 32), topDark);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1.05, 0.9, 1);
    collar.position.y = 0.618;
    torsoGroup.add(collar);
  }

  // Neat smooth neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.104, 0.16, 28), clayMat(THREE, shade(K.skin, -0.08), { rim: 0.15, kind: 'skin' }));
  neck.position.y = 0.66;
  torsoGroup.add(neck);

  // Iconic Detached Floating Classic Wii Mii Sphere Hands (high-poly smooth!)
  for (const side of [-1, 1]) {
    const hand = new THREE.Group();
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.105, 32, 24), skinMat);
    orb.castShadow = true;
    hand.add(orb);

    if (side === 1) {
      // Cute minimal rounded V peace fingers shown during 'peace' pose
      const peace = new THREE.Group();
      for (const f of [-1, 1]) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.09, 10, 16), skinMat);
        finger.position.set(f * 0.042, 0.115, 0);
        finger.rotation.z = -f * 0.24;
        finger.castShadow = true;
        peace.add(finger);
      }
      peace.visible = false;
      refs.peace = peace;
      hand.add(peace);
    }

    if (side === -1) refs.handL = hand;
    else refs.handR = hand;
    torsoGroup.add(hand);
  }

  refs.body = body;
  refs.extraTextures.push(torsoTex);
  root.add(body);
}

/* ---------- Public API ---------- */

export function setupMiiLights(THREE, scene) {
  // Bright, warm glossy Nintendo Switch / Wii Mii Studio lighting
  const hemi = new THREE.HemisphereLight('#ffffff', '#ffe4d4', 1.42);
  hemi.position.set(0, 5, 0);
  scene.add(hemi);

  const key = new THREE.DirectionalLight('#ffffff', 1.25);
  key.position.set(1.9, 3.8, 4.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  scene.add(key);

  const fill = new THREE.DirectionalLight('#f2f6ff', 0.50);
  fill.position.set(-2.6, 1.8, 2.6);
  scene.add(fill);

  const rim = new THREE.DirectionalLight('#ffffff', 0.45);
  rim.position.set(0, 2.6, -3.2);
  scene.add(rim);
}

/** Build a complete animated 3D Mii rig from a character.js recipe. */
/** finish: 'vinyl' (default) or 'studio' (softer, for the 3D TV studio). */
export function buildMii(THREE, rawChar, { mood = 'idle', pose = null, finish = 'vinyl' } = {}) {
  FINISH = finish;
  try { return buildMiiNow(THREE, rawChar, mood, pose); } finally { FINISH = 'vinyl'; }
}

function buildMiiNow(THREE, rawChar, mood, pose) {
  const c = cleanChar(rawChar) || randomChar();
  const K = paletteOf(c);
  const root = new THREE.Group();
  const refs = {
    body: null, hips: null, torso: null,
    legL: null, kneeL: null, legR: null, kneeR: null,
    handL: null, handR: null, head: null,
    prop: null, halo: null, peace: null,
    extraTextures: []
  };

  addBody(THREE, root, c, K, refs);

  // Face canvas + texture
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext('2d');
  paintFaceCanvas(faceCtx, c, mood, false, false);

  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  faceTex.needsUpdate = true;

  // Head assembly (attached to refs.torso so the head naturally leans with full-body poses!)
  const head = new THREE.Group();
  head.position.set(0, 1.07, 0); // 0.50 hips + 1.07 = 1.57 world height
  const { geo: headGeo, dims } = buildHeadGeometry(THREE, c.hd);
  const headMat = applyGlossyRim(
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: FINISH === 'studio' ? 0.52 : 0.34, metalness: FINISH === 'studio' ? 0 : 0.04 }),
    FINISH === 'studio' ? 0.16 : 0.34
  );
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.castShadow = true;
  head.add(headMesh);

  addEars(THREE, head, c, K, dims);
  addNose(THREE, head, c, K, dims);
  refs.nose = head.children[head.children.length - 1];
  addHair(THREE, head, c, K, dims);
  addGlasses(THREE, head, c, dims);
  if (c.gl) refs.glasses = head.children[head.children.length - 1];
  addHat(THREE, head, c, K, dims, refs);
  if (c.ht) refs.hat = head.children[head.children.length - 1];
  addExtras(THREE, head, c, K, dims, refs);
  // Where the face is on the head, for things that come out of it (emotes)
  const F = faceLayoutCanvas(c);
  refs.eyes = [F.L, F.R].map((e) => faceToHead3D(e.x, e.y, dims));
  refs.mouth = faceToHead3D(256, Math.min(372, 342 - off(c, 'moY') * 5.6), dims);
  refs.dims = dims;

  refs.head = head;
  refs.torso.add(head);

  const rig = {
    root,
    c,
    refs,
    faceCanvas,
    faceCtx,
    faceTex,
    mood,
    pose: pose || 'idle',
    blinking: false,
    winking: false,
    setMood(nextMood, forceBlink = false, forceWink = false) {
      if (nextMood === this.mood && forceBlink === this.blinking && forceWink === this.winking) return;
      this.mood = nextMood;
      this.blinking = forceBlink;
      this.winking = forceWink;
      paintFaceCanvas(this.faceCtx, this.c, this.mood, this.blinking, this.winking);
      this.faceTex.needsUpdate = true;
    },
    dispose() {
      this.faceTex.dispose();
      for (const tx of this.refs.extraTextures || []) tx.dispose();
      this.root.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose();
          const disposeMat = (m) => {
            if (!m) return;
            if (m.map && m.map !== this.faceTex) m.map.dispose();
            m.dispose();
          };
          if (Array.isArray(o.material)) o.material.forEach(disposeMat);
          else disposeMat(o.material);
        }
      });
    }
  };

  animateMii(rig, 0, { mood, pose: pose || 'idle', still: true });
  return rig;
}

/** Update rig joints, floating hands, articulated knees, torso lean, blinking, and accessories for time `t`. */
export function animateMii(rig, t = 0, { mood = rig.mood, pose = rig.pose, phase = 0, still = false } = {}) {
  const { root, refs } = rig;
  const P = pose === 'own' ? (POSES[rig.c.ps] || 'wave') : (pose || 'idle');
  const m = mood || 'idle';

  // Automatic blinking every ~4.6s + playful wink on Peace pose!
  const blinkCycle = (t + phase * 1.37) % 4.6;
  const shouldBlink = !still && blinkCycle > 4.44;
  const shouldWink = P === 'peace' && m !== 'sad' && m !== 'shock';
  rig.setMood(m, shouldBlink, shouldWink);

  // Reset base transforms
  root.position.y = 0;
  root.scale.set(1, 1, 1);
  refs.torso.rotation.set(0, 0, 0);
  refs.head.rotation.set(0, 0, 0);
  refs.head.position.y = 1.07;
  refs.legL.rotation.set(0, 0, -0.04);
  refs.legR.rotation.set(0, 0,  0.04);
  refs.kneeL.rotation.set(0, 0, 0);
  refs.kneeR.rotation.set(0, 0, 0);
  refs.handL.position.set(-0.46, 0.14, 0.08);
  refs.handR.position.set( 0.46, 0.14, 0.08);
  refs.handL.rotation.set(0, 0, 0);
  refs.handR.rotation.set(0, 0, 0);
  if (refs.peace) refs.peace.visible = P === 'peace';

  const w = still ? 0 : t + phase;
  // Gentle breathing / floating hand hover
  if (!still) {
    refs.head.rotation.y = Math.sin(w * 0.9) * 0.09;
    refs.head.rotation.x = Math.sin(w * 1.4) * 0.03;
    refs.head.position.y = 1.07 + Math.sin(w * 2.2) * 0.012;
    refs.handL.position.y += Math.sin(w * 2.4) * 0.022;
    refs.handR.position.y += Math.sin(w * 2.4 + 0.6) * 0.022;
  }

  // Accessories
  if (refs.prop && !still) refs.prop.rotation.y = t * 11;
  if (refs.halo && !still) refs.halo.position.y = 0.28 + Math.sin(w * 3.0) * 0.035;

  // Mood expressions
  if (m === 'happy') {
    refs.head.rotation.x += Math.sin(w * 7) * 0.07;
    refs.head.rotation.z = Math.sin(w * 3.5) * 0.06;
  } else if (m === 'shock') {
    refs.head.rotation.y += Math.sin(w * 24) * 0.12;
  } else if (m === 'sad' || P === 'sulk') {
    refs.torso.rotation.x = 0.16;
    refs.head.rotation.x = 0.30;
    refs.head.rotation.z = -0.11;
    refs.legL.rotation.set(0, 0.26, -0.02);
    refs.legR.rotation.set(0, -0.26, 0.02);
    refs.kneeL.rotation.x = 0.10;
    refs.kneeR.rotation.x = 0.10;
    refs.handL.position.set(-0.26, 0.04 + (still ? 0 : Math.sin(w * 2) * 0.015), 0.24);
    refs.handR.position.set( 0.26, 0.04 + (still ? 0 : Math.sin(w * 2) * 0.015), 0.24);
  }

  // Choreographed full-body Wii Mii poses (negative legL.z & positive legR.z splay legs cleanly outward!)
  switch (P) {
    case 'wave': {
      refs.torso.rotation.z = 0.09;
      refs.head.rotation.z = -0.10;
      refs.legL.rotation.z = -0.08;
      refs.legR.rotation.z = 0.12;
      refs.kneeR.rotation.x = 0.18;
      refs.handL.position.set(-0.42, 0.16, 0.10);
      const sw = still ? 0.06 : Math.sin(w * 7.2) * 0.11;
      const sy = still ? 0.02 : Math.cos(w * 7.2) * 0.045;
      refs.handR.position.set(0.50 + sw, 0.88 + sy, 0.20);
      break;
    }
    case 'flex': {
      const pump = still ? 0.03 : Math.sin(w * 5.2) * 0.04;
      refs.torso.rotation.x = -0.10;
      const sx = 1.04 + pump * 0.3;
      const sy = 0.97 - pump * 0.2;
      root.scale.set(sx, sy, sx);
      refs.legL.rotation.z = -0.22;
      refs.legR.rotation.z = 0.22;
      refs.kneeL.rotation.x = 0.22;
      refs.kneeR.rotation.x = 0.22;
      refs.handL.position.set(-0.54, 0.58 + pump, 0.18);
      refs.handR.position.set( 0.54, 0.58 + pump, 0.18);
      break;
    }
    case 'cheer': {
      const hop = still ? 0.65 : Math.abs(Math.sin(w * 5.6));
      root.position.y = hop * 0.16;
      const sy = 0.95 + hop * 0.09;
      const sx = 1 / Math.sqrt(sy);
      root.scale.set(sx, sy, sx);
      refs.legL.rotation.z = -0.16;
      refs.legR.rotation.z = 0.16;
      refs.kneeL.rotation.x = 0.30 * hop;
      refs.kneeR.rotation.x = 0.30 * hop;
      const alt = still ? 0.04 : Math.sin(w * 7.5) * 0.09;
      refs.handL.position.set(-0.46, 0.88 + alt, 0.14);
      refs.handR.position.set( 0.46, 0.88 - alt, 0.14);
      break;
    }
    case 'jump': {
      const hop = still ? 0.88 : Math.abs(Math.sin(w * 4.6));
      root.position.y = hop * 0.34;
      const sy = 0.94 + hop * 0.11;
      const sx = 1 / Math.sqrt(sy);
      root.scale.set(sx, sy, sx);
      refs.torso.rotation.x = -0.08 * hop;
      refs.head.rotation.x = -0.10;
      refs.legL.rotation.set(-0.24 * hop, 0, -0.26 * hop);
      refs.legR.rotation.set(-0.24 * hop, 0,  0.26 * hop);
      refs.kneeL.rotation.x = 1.05 * hop;
      refs.kneeR.rotation.x = 1.05 * hop;
      refs.handL.position.set(-0.56, 0.78 + hop * 0.22, 0.14);
      refs.handR.position.set( 0.56, 0.78 + hop * 0.22, 0.14);
      break;
    }
    case 'dab': {
      refs.torso.rotation.set(0, -0.24, 0.20);
      refs.head.rotation.set(0.36, -0.34, 0.26);
      refs.legL.rotation.z = -0.28;
      refs.legR.rotation.z = 0.18;
      refs.kneeL.rotation.x = 0.28;
      refs.handL.position.set(-0.78, 1.02, -0.05);
      refs.handR.position.set( 0.14, 0.84, 0.46);
      break;
    }
    case 'peace': {
      refs.torso.rotation.set(0, -0.08, -0.09);
      refs.head.rotation.set(0, 0.08, -0.14);
      refs.legL.rotation.z = -0.08;
      refs.legR.rotation.set(-0.22, 0, 0.18);
      refs.kneeR.rotation.x = 0.44;
      refs.handL.position.set(-0.40, 0.18, 0.14);
      refs.handR.position.set( 0.43, 0.78 + (still ? 0 : Math.sin(w * 3.2) * 0.02), 0.30);
      break;
    }
    case 'clap': {
      const cl = still ? 0.15 : Math.abs(Math.sin(w * 8.5));
      root.position.y = (1 - cl) * 0.05;
      refs.torso.rotation.x = 0.04;
      refs.legL.rotation.z = -0.08;
      refs.legR.rotation.z = 0.08;
      refs.handL.position.set(-0.11 - cl * 0.22, 0.42, 0.38);
      refs.handR.position.set( 0.11 + cl * 0.22, 0.42, 0.38);
      break;
    }
  }
}

/** Build a high-poly regal game-show golden crown (VIP / 1st-place winner). */
export function buildCrown3D(THREE) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xffcc22,
    roughness: 0.18,
    metalness: 0.85,
    clearcoat: 0.7,
    clearcoatRoughness: 0.1,
    emissive: 0x5c3600,
    emissiveIntensity: 0.16
  });
  const velvetMat = new THREE.MeshPhysicalMaterial({
    color: 0xb81434,
    roughness: 0.92,
    metalness: 0,
    sheen: 0.65,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color('#ff6b8a')
  });
  const gemColors = [0xff2452, 0x22a6ff, 0x22d67a, 0x22a6ff, 0xff2452];
  const gemMats = gemColors.map((col) => new THREE.MeshPhysicalMaterial({
    color: col,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1,
    emissive: col,
    emissiveIntensity: 0.28
  }));

  // Sculpted flared band via smooth spline lathe
  const bandPts = new THREE.SplineCurve([
    new THREE.Vector2(0.195, -0.07),
    new THREE.Vector2(0.205, -0.02),
    new THREE.Vector2(0.225, 0.035),
    new THREE.Vector2(0.248, 0.085)
  ]).getPoints(16);
  const band = new THREE.Mesh(new THREE.LatheGeometry(bandPts, 48), goldMat);
  band.castShadow = true;
  g.add(band);

  // Plush red velvet dome inside the crown
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.195, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.6), velvetMat);
  cap.scale.y = 0.78;
  cap.position.y = 0.02;
  g.add(cap);

  // Dual beveled gold rims (bottom & upper molding)
  for (const [r, tube, y] of [[0.202, 0.024, -0.062], [0.244, 0.018, 0.075]]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, 48), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y;
    g.add(rim);
  }

  // Smooth tapered prongs (curved lathe spires instead of 5-sided cones) + polished tips + inset gems
  const prongPts = new THREE.SplineCurve([
    new THREE.Vector2(0.068, 0),
    new THREE.Vector2(0.056, 0.05),
    new THREE.Vector2(0.036, 0.12),
    new THREE.Vector2(0.018, 0.175),
    new THREE.Vector2(0.001, 0.185)
  ]).getPoints(14);
  const prongGeo = new THREE.LatheGeometry(prongPts, 24);
  const tipGeo = new THREE.SphereGeometry(0.036, 20, 16);
  const bezelGeo = new THREE.TorusGeometry(0.032, 0.008, 10, 24);
  const gemGeo = new THREE.OctahedronGeometry(0.028, 1);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);

    const prong = new THREE.Mesh(prongGeo, goldMat);
    prong.position.set(ca * 0.205, 0.062, sa * 0.205);
    prong.rotation.z = -ca * 0.18;
    prong.rotation.x = sa * 0.18;
    prong.castShadow = true;
    g.add(prong);

    const tip = new THREE.Mesh(tipGeo, i === 0 ? gemMats[0] : goldMat);
    tip.position.set(ca * 0.238, 0.245, sa * 0.238);
    g.add(tip);

    // Bezel-set cabochon jewel centered on the band under each prong
    const bezel = new THREE.Mesh(bezelGeo, goldMat);
    bezel.position.set(ca * 0.222, 0.008, sa * 0.222);
    bezel.lookAt(ca * 2, 0.008, sa * 2);
    g.add(bezel);

    const gem = new THREE.Mesh(gemGeo, gemMats[i % gemMats.length]);
    gem.scale.set(1, 1.12, 0.55);
    gem.position.set(ca * 0.226, 0.008, sa * 0.226);
    gem.lookAt(ca * 2, 0.008, sa * 2);
    g.add(gem);
  }
  return g;
}

/** Build a sculpted, glossy high-poly 3D mystery Mii figure while a player is making their character. */
export function buildMysteryMii3D(THREE, tint = '#8c7ae6') {
  const root = new THREE.Group();
  const baseCol = new THREE.Color(tint).lerp(new THREE.Color('#2d1e5c'), 0.32);
  const darkCol = new THREE.Color(tint).lerp(new THREE.Color('#1a103a'), 0.58);
  const bodyMat = applyGlossyRim(
    new THREE.MeshPhysicalMaterial({
      color: baseCol,
      roughness: 0.26,
      metalness: 0.12,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      transparent: true,
      opacity: 0.92
    }),
    0.42
  );
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: darkCol,
    roughness: 0.35,
    metalness: 0.15,
    clearcoat: 0.45
  });

  // Smooth spline-interpolated Mii bell torso matching full Miis
  const torsoPts = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.32, 0.06),
    new THREE.Vector2(0.305, 0.2),
    new THREE.Vector2(0.27, 0.36),
    new THREE.Vector2(0.215, 0.52),
    new THREE.Vector2(0.14, 0.61),
    new THREE.Vector2(0.001, 0.635)
  ]).getPoints(24);
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 48), bodyMat);
  torso.scale.set(1.05, 1, 0.88);
  torso.position.y = 0.50;
  torso.castShadow = true;
  root.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.104, 0.16, 24), accentMat);
  neck.position.y = 1.16;
  root.add(neck);

  // Smooth legs + sculpted sneakers + floating mystery hands
  const legGeo = new THREE.CapsuleGeometry(0.082, 0.34, 12, 22);
  const shoeGeo = buildMinimalShoeGeo(THREE);
  const handGeo = new THREE.SphereGeometry(0.102, 24, 18);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, accentMat);
    leg.position.set(sx * 0.128, 0.27, 0);
    leg.castShadow = true;
    root.add(leg);

    const shoe = new THREE.Mesh(shoeGeo, bodyMat);
    shoe.position.set(sx * 0.128, 0.0, 0);
    shoe.castShadow = true;
    root.add(shoe);

    const hand = new THREE.Mesh(handGeo, bodyMat);
    hand.position.set(sx * 0.44, 0.78, 0.06);
    hand.castShadow = true;
    root.add(hand);
  }

  // Crisp high-res glowing "?" head decal on a smooth 48x36 sphere
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = baseCol.getStyle();
  ctx.fillRect(0, 0, 512, 512);
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 175);
  grad.addColorStop(0, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 140, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `230px 'Lilita One', system-ui, sans-serif`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 20;
  ctx.strokeStyle = 'rgba(20,8,56,0.45)';
  ctx.strokeText('?', 256, 266);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('?', 256, 266);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const headMat = applyGlossyRim(
    new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.24, metalness: 0.08, clearcoat: 0.6, clearcoatRoughness: 0.16 }),
    0.4
  );
  const headGeo = new THREE.SphereGeometry(0.47, 48, 36);
  const pos = headGeo.attributes.position;
  const uv = headGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (z > 0) {
      const u = 0.5 + Math.atan2(x, z) / Math.PI;
      const v = 0.5 + Math.asin(Math.max(-1, Math.min(1, y / 0.47))) / Math.PI;
      uv.setXY(i, u, v);
    } else {
      uv.setXY(i, 0.02, 0.02);
    }
  }
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 1.62;
  head.castShadow = true;
  root.add(head);

  return {
    root,
    head,
    dispose() {
      tex.dispose();
      root.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material?.dispose();
        }
      });
    }
  };
}

export const canWebGL = () => {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
};
