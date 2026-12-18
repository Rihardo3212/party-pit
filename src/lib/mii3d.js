// 3D Nintendo Mii-style character builder & animator using Three.js.
// Uses the exact same compact character recipe from ./character.js (v: 1) so all existing
// saved characters, palettes, parts, moods, poses, and face sliders work seamlessly in 3D!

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
  [0.88, 1.08, 0.92, -0.04, -0.02,  0.00], // 1: tall oval
  [1.04, 1.00, 0.95,  0.14,  0.06,  0.00], // 2: square jaw
  [0.95, 1.02, 0.96,  0.06,  0.02,  0.10], // 3: pear / chubby cheeks
  [1.02, 1.01, 0.95, -0.10, -0.08,  0.03], // 4: heart / pointed chin
  [1.10, 0.93, 0.98,  0.04,  0.02,  0.08]  // 5: wide chibi
];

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

function drawEye(ctx, x, y, c, K, mood, side, blink) {
  ctx.save();
  ctx.translate(x, y);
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
  if (mood === 'happy' || mood === 'cheer') {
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
      break;
  }
  ctx.restore();
}

function drawBrows(ctx, c, K, mood, F) {
  if (!c.br) return;
  const col = shade(K.hair, -0.22);
  const bs = grow(off(c, 'brS'), 0.07, 0.07);
  const by = (e) => e.y - 46 * Math.max(0.75, e.s) - off(c, 'brY') * 5.8;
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
    ctx.moveTo(126, 308);
    ctx.bezierCurveTo(146, 395, 210, 422, 256, 422);
    ctx.bezierCurveTo(302, 422, 366, 395, 386, 308);
    ctx.bezierCurveTo(362, 350, 316, 376, 256, 376);
    ctx.bezierCurveTo(196, 376, 150, 350, 126, 308);
    ctx.fill();
  } else if (c.fh === 4) { // soul patch / goatee
    ctx.beginPath();
    ctx.moveTo(230, 370 + moShift);
    ctx.bezierCurveTo(235, 408 + moShift, 277, 408 + moShift, 282, 370 + moShift);
    ctx.closePath(); ctx.fill();
  } else if (c.fh === 5) { // full beard
    ctx.beginPath();
    ctx.moveTo(116, 286);
    ctx.bezierCurveTo(122, 394, 186, 438, 256, 438);
    ctx.bezierCurveTo(326, 438, 390, 394, 396, 286);
    ctx.bezierCurveTo(378, 316, 358, 330, 336, 330);
    ctx.bezierCurveTo(318, 372, 294, 382, 256, 382);
    ctx.bezierCurveTo(218, 382, 194, 372, 176, 330);
    ctx.bezierCurveTo(154, 330, 134, 316, 116, 286);
    ctx.fill();
  } else if (c.fh === 6) { // chin strap
    ctx.beginPath();
    ctx.moveTo(116, 278);
    ctx.bezierCurveTo(126, 392, 192, 432, 256, 432);
    ctx.bezierCurveTo(320, 432, 386, 392, 396, 278);
    ctx.lineTo(380, 278);
    ctx.bezierCurveTo(372, 376, 314, 412, 256, 412);
    ctx.bezierCurveTo(198, 412, 140, 376, 132, 278);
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
  // Subtle natural Mii rosy cheek glow even on default faces (keeps clay warm!)
  ctx.fillStyle = '#ff6b8b';
  ctx.globalAlpha = c.mk === 2 ? 0.38 : 0.10;
  ctx.beginPath(); ctx.ellipse(166, 306, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(346, 306, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  switch (c.mk) {
    case 1: // freckles
      ctx.fillStyle = shade(K.skin, -0.32);
      for (const [x, y] of [[170, 292], [186, 305], [164, 310], [342, 292], [326, 305], [348, 310]]) {
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 3: // war paint
      ctx.strokeStyle = K.x; ctx.lineWidth = 10; ctx.lineCap = 'round';
      for (const [x1, y1, x2, y2] of [[152, 288, 190, 296], [152, 308, 190, 314], [360, 288, 322, 296], [360, 308, 322, 314]]) {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      break;
    case 4: // cheek star
      ctx.fillStyle = GOLD;
      drawStar(ctx, 342, 310, 18);
      ctx.fill();
      break;
    case 5: // beauty mole
      ctx.fillStyle = shade(K.skin, -0.5);
      ctx.beginPath(); ctx.arc(320, 322, 6, 0, Math.PI * 2); ctx.fill();
      break;
  }
  ctx.restore();
}

export function paintFaceCanvas(ctx, c, mood = 'idle', blink = false) {
  const K = paletteOf(c);
  ctx.clearRect(0, 0, 512, 512);
  ctx.fillStyle = K.skin;
  ctx.fillRect(0, 0, 512, 512);

  // Layout eyes on the 512x512 face canvas (center = 256, 256)
  const half = Math.max(22, 56 + off(c, 'eyX') * 6.2);
  const y = 248 - off(c, 'eyY') * 7.6;
  const s = grow(off(c, 'eyS'), 0.055, 0.10);
  const r = off(c, 'eyR') * 4;
  const w = off(c, 'eyW');
  const F = {
    L: { x: 256 - half, y: y - w * 5.0, s: s * (1 - w * 0.03), r: -r },
    R: { x: 256 + half, y: y + w * 5.0, s: s * (1 + w * 0.03), r },
    half, y, s
  };

  drawMarks(ctx, c, K);
  drawFacialHair(ctx, c, K);
  drawMouth(ctx, c, mood);

  for (const [e, side] of [[F.L, -1], [F.R, 1]]) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate((e.r * Math.PI) / 180);
    ctx.scale(e.s, e.s);
    drawEye(ctx, 0, 0, c, K, mood, side, blink);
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

/* ---------- 3D Geometry Helpers ---------- */

function clayMat(THREE, color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.52,
    metalness: opts.metalness ?? 0.04,
    ...opts
  });
}

function buildHeadGeometry(THREE, hdIndex) {
  const [sx, sy, sz, jaw, chin, cheek] = HEAD_SHAPES[hdIndex] || HEAD_SHAPES[0];
  const R = 0.46;
  const geo = new THREE.SphereGeometry(R, 40, 32);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / R, ny = y / R, nz = z / R;

    // Smooth Nintendo Mii sculpting
    let fx = sx;
    let fy = sy;
    let fz = sz;
    if (ny < 0) {
      // Lower face: jaw width & chin taper
      const t = -ny;
      fx *= 1 + jaw * t * 0.7 + cheek * Math.sin(t * Math.PI) * 0.7;
      fz *= 1 + chin * t * 0.35;
      if (hdIndex === 2 && t > 0.25 && t < 0.85) {
        // Gentle squircle jawline
        fx *= 1 + 0.08 * Math.pow(Math.abs(nx), 1.5);
      }
      if (hdIndex === 4 && t > 0.45) {
        // Heart chin taper
        fx *= 1 - 0.22 * (t - 0.45);
      }
    }
    x *= fx;
    y *= fy;
    z *= fz;
    pos.setXYZ(i, x, y, z);

    // Front-hemisphere planar-spherical UV mapping for crisp, seam-free face painting.
    // Back hemisphere maps cleanly to the solid skin corner (0.02, 0.02).
    if (nz > -0.04) {
      const u = 0.5 + (nx / 1.0) * 0.44;
      const v = 0.5 + (ny / 1.0) * 0.44;
      uv.setXY(i, Math.min(0.98, Math.max(0.02, u)), Math.min(0.98, Math.max(0.02, v)));
    } else {
      uv.setXY(i, 0.02, 0.02);
    }
  }
  geo.computeVertexNormals();
  return { geo, dims: { sx: sx * R, sy: sy * R, sz: sz * R } };
}

function addNose(THREE, headGroup, c, K, dims) {
  const noseGroup = new THREE.Group();
  const s = grow(off(c, 'noS'), 0.06, 0.12);
  const ny = -0.05 + off(c, 'noY') * 0.015;
  noseGroup.position.set(0, ny, dims.sz * 0.96);
  noseGroup.scale.setScalar(s);

  const skinDark = clayMat(THREE, shade(K.skin, -0.09), { roughness: 0.45 });
  const nostrilMat = clayMat(THREE, shade(K.skin, -0.45), { roughness: 0.8 });

  switch (c.no) {
    case 0: { // cute button
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), skinDark);
      m.scale.set(1.1, 0.85, 0.9);
      noseGroup.add(m);
      break;
    }
    case 1: { // round bulb
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 18, 14), skinDark);
      m.scale.set(1.0, 0.95, 1.05);
      noseGroup.add(m);
      break;
    }
    case 2: { // classic Nintendo Mii triangular wedge nose!
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.16, 3), skinDark);
      cone.rotation.x = Math.PI * 0.14;
      cone.rotation.y = Math.PI;
      cone.position.set(0, 0.01, 0.03);
      noseGroup.add(cone);
      break;
    }
    case 3: { // wide friendly nose with nostrils
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), skinDark);
      m.scale.set(1.45, 0.72, 0.85);
      noseGroup.add(m);
      for (const sx of [-0.042, 0.042]) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), nostrilMat);
        n.position.set(sx, -0.02, 0.045);
        noseGroup.add(n);
      }
      break;
    }
    case 4: { // tiny subtle nose
      for (const sx of [-0.032, 0.032]) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), nostrilMat);
        n.position.set(sx, 0, 0.015);
        noseGroup.add(n);
      }
      break;
    }
    default: { // cute pig snout
      const pig = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.075, 20), clayMat(THREE, '#ff9fbd', { roughness: 0.42 }));
      pig.rotation.x = Math.PI / 2;
      pig.scale.set(1.2, 1, 0.85);
      pig.position.z = 0.02;
      noseGroup.add(pig);
      const darkPink = clayMat(THREE, '#c2577a', { roughness: 0.7 });
      for (const sx of [-0.036, 0.036]) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), darkPink);
        n.scale.set(0.9, 1.25, 0.5);
        n.position.set(sx, 0, 0.06);
        noseGroup.add(n);
      }
      break;
    }
  }
  headGroup.add(noseGroup);
}

function addEars(THREE, headGroup, c, K, dims) {
  const skinMat = clayMat(THREE, K.skin);
  const innerMat = clayMat(THREE, shade(K.skin, -0.14));
  for (const side of [-1, 1]) {
    if (c.ex === 8) {
      // Pointed elf ears
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 12), skinMat);
      cone.position.set(side * (dims.sx + 0.10), 0.04 + off(c, 'exY') * 0.015, -0.02);
      cone.rotation.z = -side * (Math.PI * 0.42 - off(c, 'exR') * 0.03);
      cone.scale.setScalar(grow(off(c, 'exS'), 0.05, 0.08));
      headGroup.add(cone);
    } else {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), skinMat);
      ear.scale.set(0.65, 1.0, 0.65);
      ear.position.set(side * (dims.sx * 0.98), -0.02, -0.03);
      headGroup.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), innerMat);
      inner.scale.set(0.5, 0.8, 0.5);
      inner.position.set(side * (dims.sx * 0.99), -0.02, 0.015);
      headGroup.add(inner);
    }
  }
}

function addHair(THREE, headGroup, c, K, dims) {
  if (!c.hr) return;
  const g = new THREE.Group();
  const mat = clayMat(THREE, K.hair, { roughness: 0.44, metalness: 0.05 });
  const tieMat = clayMat(THREE, K.x, { roughness: 0.35 });
  const sx = dims.sx / 0.46;
  const sy = dims.sy / 0.46;
  const sz = dims.sz / 0.46;
  g.scale.set(sx, sy, sz);

  // Helper: smooth Mii hair dome cap wrapping top & back of head
  const cap = (r = 0.485, phiStart = 0, phiLen = Math.PI * 2, thetaLen = Math.PI * 0.56, yOff = 0.03, zOff = -0.03) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24, phiStart, phiLen, 0, thetaLen), mat);
    m.position.set(0, yOff, zOff);
    m.rotation.x = -0.28;
    return m;
  };
  const puff = (x, y, z, r, scx = 1, scy = 1, scz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat);
    m.position.set(x, y, z);
    m.scale.set(scx, scy, scz);
    return m;
  };

  switch (c.hr) {
    case 1: // Classic Mii short crop with swoopy bangs
      g.add(cap(0.488, 0, Math.PI * 2, Math.PI * 0.58, 0.025, -0.035));
      g.add(puff(-0.18, 0.30, 0.34, 0.16, 1.35, 0.72, 0.85));
      g.add(puff(0.14, 0.32, 0.34, 0.16, 1.4, 0.68, 0.85));
      g.add(puff(0.0, 0.38, 0.28, 0.17, 1.35, 0.65, 0.9));
      break;
    case 2: { // Close buzz cut
      const buzzMat = clayMat(THREE, shade(K.hair, 0.08), { roughness: 0.8 });
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.474, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.5), buzzMat);
      m.position.set(0, 0.01, -0.02);
      m.rotation.x = -0.25;
      g.add(m);
      break;
    }
    case 3: // Spiky tuft crown
      g.add(cap(0.486, 0, Math.PI * 2, Math.PI * 0.56, 0.02, -0.03));
      for (const [x, y, z, rx, rz, h] of [
        [0, 0.58, 0.04, 0.1, 0, 0.34],
        [-0.22, 0.52, 0.06, 0.12, 0.45, 0.30],
        [0.22, 0.52, 0.06, 0.12, -0.45, 0.30],
        [-0.36, 0.38, 0.02, 0.1, 0.82, 0.25],
        [0.36, 0.38, 0.02, 0.1, -0.82, 0.25],
        [0, 0.46, 0.28, 0.45, 0, 0.24],
        [-0.18, 0.44, -0.18, -0.4, 0.35, 0.26],
        [0.18, 0.44, -0.18, -0.4, -0.35, 0.26]
      ]) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.115, h, 12), mat);
        sp.position.set(x, y, z);
        sp.rotation.set(rx, 0, rz);
        g.add(sp);
      }
      break;
    case 4: // Fluffy afro cloud
      g.add(cap(0.50, 0, Math.PI * 2, Math.PI * 0.62, 0.04, -0.04));
      for (const [x, y, z, r] of [
        [0, 0.44, 0.02, 0.32], [-0.30, 0.34, 0.05, 0.27], [0.30, 0.34, 0.05, 0.27],
        [-0.44, 0.14, -0.04, 0.24], [0.44, 0.14, -0.04, 0.24],
        [-0.26, 0.30, -0.26, 0.27], [0.26, 0.30, -0.26, 0.27], [0, 0.24, -0.36, 0.28],
        [-0.22, 0.34, 0.24, 0.20], [0.22, 0.34, 0.24, 0.20], [0, 0.38, 0.26, 0.20]
      ]) g.add(puff(x, y, z, r));
      break;
    case 5: { // Long straight flowing hair
      g.add(cap(0.492, 0, Math.PI * 2, Math.PI * 0.62, 0.03, -0.03));
      const back = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.92, 24, 1, false, Math.PI * 0.65, Math.PI * 1.7), mat);
      back.position.set(0, -0.28, -0.05);
      g.add(back);
      g.add(puff(-0.42, -0.22, 0.05, 0.15, 0.85, 3.0, 0.9));
      g.add(puff(0.42, -0.22, 0.05, 0.15, 0.85, 3.0, 0.9));
      g.add(puff(-0.18, 0.30, 0.35, 0.15, 1.3, 0.7, 0.8));
      g.add(puff(0.18, 0.30, 0.35, 0.15, 1.3, 0.7, 0.8));
      break;
    }
    case 6: { // Neat bob cut with straight bangs
      g.add(cap(0.494, 0, Math.PI * 2, Math.PI * 0.62, 0.03, -0.03));
      const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.54, 24, 1, false, Math.PI * 0.62, Math.PI * 1.76), mat);
      bob.position.set(0, -0.10, -0.03);
      g.add(bob);
      g.add(puff(0, 0.30, 0.37, 0.14, 2.5, 0.75, 0.75));
      g.add(puff(-0.42, -0.06, 0.06, 0.13, 0.85, 2.1, 1.0));
      g.add(puff(0.42, -0.06, 0.06, 0.13, 0.85, 2.1, 1.0));
      break;
    }
    case 7: { // Side ponytail
      g.add(cap(0.488, 0, Math.PI * 2, Math.PI * 0.58, 0.025, -0.035));
      g.add(puff(-0.16, 0.31, 0.34, 0.15, 1.3, 0.7, 0.8));
      g.add(puff(0.16, 0.31, 0.34, 0.15, 1.3, 0.7, 0.8));
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.032, 10, 18), tieMat);
      tie.position.set(0.44, 0.16, -0.16);
      tie.rotation.y = Math.PI / 3;
      g.add(tie);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 10, 16), mat);
      tail.position.set(0.56, -0.06, -0.22);
      tail.rotation.z = 0.28;
      g.add(tail);
      break;
    }
    case 8: { // Top bun
      g.add(cap(0.488, 0, Math.PI * 2, Math.PI * 0.58, 0.02, -0.03));
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.20, 20, 16), mat);
      bun.position.set(0, 0.58, -0.06);
      g.add(bun);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 10, 20), tieMat);
      tie.rotation.x = Math.PI / 2;
      tie.position.set(0, 0.47, -0.05);
      g.add(tie);
      break;
    }
    case 9: // Mohawk
      for (let i = 0; i < 6; i++) {
        const a = -0.75 + i * 0.34;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 10), mat);
        sp.position.set(0, Math.cos(a) * 0.54, Math.sin(a) * 0.54);
        sp.rotation.x = a;
        g.add(sp);
      }
      break;
    case 10: // Side-swept swoop
      g.add(cap(0.49, 0, Math.PI * 2, Math.PI * 0.58, 0.025, -0.03));
      g.add(puff(0.10, 0.32, 0.36, 0.16, 1.9, 0.72, 0.85));
      g.add(puff(-0.24, 0.28, 0.32, 0.14, 1.1, 0.75, 0.8));
      break;
    case 11: // Twin pigtails
      g.add(cap(0.488, 0, Math.PI * 2, Math.PI * 0.58, 0.02, -0.03));
      g.add(puff(-0.15, 0.31, 0.34, 0.14, 1.25, 0.65, 0.8));
      g.add(puff(0.15, 0.31, 0.34, 0.14, 1.25, 0.65, 0.8));
      for (const side of [-1, 1]) {
        const tie = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), tieMat);
        tie.position.set(side * 0.47, -0.02, -0.06);
        g.add(tie);
        const pig = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), mat);
        pig.scale.set(0.95, 1.2, 0.95);
        pig.position.set(side * 0.58, -0.16, -0.08);
        g.add(pig);
      }
      break;
    case 12: // Long wavy hair
      g.add(cap(0.495, 0, Math.PI * 2, Math.PI * 0.62, 0.03, -0.03));
      for (const side of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          g.add(puff(side * (0.43 + (k % 2 ? 0.04 : -0.02)), 0.06 - k * 0.24, -0.06 - k * 0.02, 0.17));
        }
      }
      for (let k = 0; k < 3; k++) {
        g.add(puff(0, -0.06 - k * 0.26, -0.36, 0.26, 1.4, 0.9, 0.7));
      }
      g.add(puff(-0.18, 0.30, 0.35, 0.15, 1.25, 0.7, 0.8));
      g.add(puff(0.18, 0.30, 0.35, 0.15, 1.25, 0.7, 0.8));
      break;
    default: // 13: Shaggy messy spikes
      g.add(cap(0.49, 0, Math.PI * 2, Math.PI * 0.60, 0.02, -0.03));
      for (const [x, y, z, rz, rx] of [
        [-0.28, 0.46, 0.20, 0.5, 0.25], [0.02, 0.54, 0.18, -0.1, 0.3], [0.28, 0.45, 0.18, -0.55, 0.22],
        [-0.44, 0.24, 0.12, 0.95, 0.1], [0.44, 0.24, 0.12, -0.95, 0.1],
        [-0.18, 0.42, -0.24, 0.35, -0.45], [0.20, 0.42, -0.24, -0.35, -0.45]
      ]) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.25, 10), mat);
        sp.position.set(x, y, z);
        sp.rotation.set(rx, 0, rz);
        g.add(sp);
      }
      break;
  }
  headGroup.add(g);
}

function addGlasses(THREE, headGroup, c, dims) {
  if (!c.gl) return;
  const g = new THREE.Group();
  const eyeY = 0.02 + off(c, 'eyY') * 0.018 + off(c, 'glY') * 0.015;
  const eyeHalf = Math.max(0.11, 0.165 + off(c, 'eyX') * 0.012);
  const sc = grow(off(c, 'glS'), 0.05, 0.08);
  g.position.set(0, eyeY, dims.sz * 0.96);
  g.rotation.z = -(off(c, 'glR') * 3 * Math.PI) / 180;
  g.scale.setScalar(sc);

  const frameMat = clayMat(THREE, c.gl === 5 ? GOLD : INK, { roughness: 0.25, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1
  });
  const shadeMat = new THREE.MeshStandardMaterial({
    color: c.gl === 4 ? '#ff5fa2' : c.gl === 7 ? '#e0213a' : '#140f24',
    roughness: 0.15, metalness: 0.35
  });

  const addBridgeAndTemples = (w = 0.018) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(w, w, eyeHalf * 0.7, 8), frameMat);
    br.rotation.z = Math.PI / 2;
    br.position.set(0, 0.01, 0.01);
    g.add(br);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.9, w * 0.9, dims.sz * 0.95, 8), frameMat);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(side * (eyeHalf + 0.11), 0.01, -dims.sz * 0.45);
      g.add(arm);
    }
  };

  if (c.gl === 5) { // monocle on right eye
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 10, 24), frameMat);
    rim.position.set(eyeHalf, 0, 0.02);
    g.add(rim);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.10, 20), glassMat);
    lens.position.set(eyeHalf, 0, 0.02);
    g.add(lens);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 6), frameMat);
    chain.position.set(eyeHalf + 0.11, -0.18, 0.0);
    chain.rotation.z = 0.18;
    g.add(chain);
  } else {
    addBridgeAndTemples(c.gl === 6 ? 0.024 : 0.015);
    for (const side of [-1, 1]) {
      const x = side * eyeHalf;
      if (c.gl === 1) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.015, 10, 24), frameMat);
        rim.position.set(x, 0, 0.02);
        g.add(rim);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.10, 20), glassMat);
        lens.position.set(x, 0, 0.02);
        g.add(lens);
      } else if (c.gl === 2 || c.gl === 6) {
        const thick = c.gl === 6 ? 0.032 : 0.016;
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.022), frameMat);
        rim.position.set(x, 0, 0.02);
        const hole = new THREE.Mesh(new THREE.BoxGeometry(0.22 - thick * 2, 0.16 - thick * 2, 0.026), glassMat);
        hole.position.set(x, 0, 0.02);
        g.add(rim, hole);
      } else if (c.gl === 3) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.028), shadeMat);
        lens.position.set(x, 0, 0.02);
        g.add(lens);
      } else if (c.gl === 4 || c.gl === 7) {
        const geo = c.gl === 4 ? new THREE.CylinderGeometry(0.12, 0.12, 0.024, 5) : new THREE.SphereGeometry(0.11, 14, 12);
        const lens = new THREE.Mesh(geo, shadeMat);
        if (c.gl === 4) lens.rotation.x = Math.PI / 2;
        else lens.scale.set(1.1, 0.95, 0.25);
        lens.position.set(x, 0, 0.02);
        g.add(lens);
      }
    }
  }
  headGroup.add(g);
}

function addHat(THREE, headGroup, c, K, dims, refs) {
  if (!c.ht) return;
  const g = new THREE.Group();
  const mat = clayMat(THREE, K.hat, { roughness: 0.48 });
  const dark = clayMat(THREE, shade(K.hat, -0.25), { roughness: 0.55 });
  const light = clayMat(THREE, shade(K.hat, 0.28), { roughness: 0.45 });
  const gold = clayMat(THREE, GOLD, { roughness: 0.28, metalness: 0.45 });

  const hy = dims.sy * 0.85 + off(c, 'htY') * 0.02;
  g.position.set(0, hy, 0);
  g.rotation.z = -(off(c, 'htR') * 3.5 * Math.PI) / 180;
  g.scale.setScalar(grow(off(c, 'htS'), 0.05, 0.07));

  switch (c.ht) {
    case 1: { // Baseball cap
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), mat);
      dome.position.y = -0.14;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.045, 24, 1, false, -Math.PI * 0.42, Math.PI * 0.84), dark);
      brim.position.set(0, -0.13, 0.18);
      brim.rotation.x = 0.08;
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), dark);
      btn.position.y = 0.31;
      g.add(dome, brim, btn);
      break;
    }
    case 2: { // Beanie + pom-pom
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
      dome.position.y = -0.14;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.07, 12, 28), dark);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.12;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), clayMat(THREE, '#ffffff'));
      pom.position.y = 0.36;
      g.add(dome, cuff, pom);
      break;
    }
    case 3: { // Royal crown
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.18, 16), gold);
      base.position.y = 0.08;
      g.add(base);
      const gems = ['#e0213a', '#2f8cff', '#22c55e', '#a855f7', '#ff5fa2'];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), gold);
        pt.position.set(Math.sin(a) * 0.27, 0.24, Math.cos(a) * 0.27);
        g.add(pt);
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), clayMat(THREE, gems[i], { roughness: 0.2, metalness: 0.3 }));
        gem.position.set(Math.sin(a) * 0.30, 0.09, Math.cos(a) * 0.30);
        g.add(gem);
      }
      break;
    }
    case 4: { // Top hat
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.045, 28), dark);
      brim.position.y = 0.02;
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.28, 0.48, 24), mat);
      cyl.position.y = 0.26;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.288, 0.08, 24), light);
      band.position.y = 0.09;
      g.add(brim, cyl, band);
      break;
    }
    case 5: { // Cowboy hat
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 28), mat);
      brim.scale.set(1.05, 1, 0.85);
      brim.position.y = 0.0;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.30, 20), mat);
      crown.position.y = 0.16;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.34, 0.06, 20), dark);
      band.position.y = 0.05;
      g.add(brim, crown, band);
      break;
    }
    case 6: { // Sport headband
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.055, 10, 28), mat);
      band.rotation.x = Math.PI / 2 + 0.16;
      band.position.set(0, -0.16, 0.02);
      g.add(band);
      break;
    }
    case 7: { // Party cone hat
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.54, 18), mat);
      cone.position.set(-0.04, 0.25, 0.02);
      cone.rotation.z = 0.22;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), gold);
      pom.position.set(-0.10, 0.52, 0.02);
      g.add(cone, pom);
      break;
    }
    case 8: { // Side bow
      const bow = new THREE.Group();
      bow.position.set(0.24, 0.08, 0.12);
      bow.rotation.z = -0.32;
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.20, 8), mat);
        wing.rotation.z = side * Math.PI / 2;
        wing.position.x = side * 0.10;
        bow.add(wing);
      }
      bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), dark));
      g.add(bow);
      break;
    }
    case 9: { // Spinning propeller cap!
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), mat);
      dome.position.y = -0.14;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), clayMat(THREE, INK));
      stick.position.y = 0.34;
      const prop = new THREE.Group();
      prop.position.y = 0.40;
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.07), clayMat(THREE, '#ff3b4f'));
      b1.position.x = -0.13;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.07), clayMat(THREE, '#2f8cff'));
      b2.position.x = 0.13;
      prop.add(b1, b2, new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), gold));
      refs.prop = prop;
      g.add(dome, stick, prop);
      break;
    }
    case 10: { // Flower crown
      const cols = ['#ff5fa2', GOLD, '#ffffff', '#ff5fa2', GOLD, '#ffffff', '#ff5fa2', GOLD];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), clayMat(THREE, cols[i]));
        fl.scale.set(1, 0.7, 1);
        fl.position.set(Math.sin(a) * 0.42, -0.06, Math.cos(a) * 0.42);
        g.add(fl);
      }
      break;
    }
  }
  headGroup.add(g);
}

function addExtras(THREE, headGroup, c, K, dims, refs) {
  if (!c.ex || c.ex === 8) return; // 8 = elf ears handled in addEars
  const g = new THREE.Group();
  const mat = clayMat(THREE, K.x, { roughness: 0.45 });
  const pink = clayMat(THREE, '#ff9fbd', { roughness: 0.5 });
  const gold = clayMat(THREE, GOLD, { roughness: 0.25, metalness: 0.5, emissive: '#ffc400', emissiveIntensity: 0.22 });

  g.position.set(0, dims.sy * 0.85 + off(c, 'exY') * 0.02, 0);
  g.rotation.z = -(off(c, 'exR') * 3.5 * Math.PI) / 180;
  g.scale.setScalar(grow(off(c, 'exS'), 0.05, 0.08));

  switch (c.ex) {
    case 1: // Cat ears
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), mat);
        ear.position.set(side * 0.27, 0.10, 0.02);
        ear.rotation.z = -side * 0.34;
        const inn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), pink);
        inn.position.set(side * 0.27, 0.08, 0.07);
        inn.rotation.z = -side * 0.34;
        g.add(ear, inn);
      }
      break;
    case 2: // Bunny ears
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.38, 10, 14), mat);
        ear.position.set(side * 0.19, 0.28, -0.02);
        ear.rotation.z = -side * 0.18;
        const inn = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.26, 8, 10), pink);
        inn.position.set(side * 0.19, 0.26, 0.05);
        inn.rotation.z = -side * 0.18;
        g.add(ear, inn);
      }
      break;
    case 3: // Bear ears
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), mat);
        ear.scale.set(1, 1, 0.6);
        ear.position.set(side * 0.34, 0.06, -0.02);
        const inn = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), clayMat(THREE, shade(K.x, -0.2)));
        inn.scale.set(1, 1, 0.5);
        inn.position.set(side * 0.34, 0.06, 0.04);
        g.add(ear, inn);
      }
      break;
    case 4: // Devil horns
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 12), mat);
        horn.position.set(side * 0.22, 0.14, 0.06);
        horn.rotation.set(0.2, 0, -side * 0.38);
        g.add(horn);
      }
      break;
    case 5: // Bug antennae
      for (const side of [-1, 1]) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.32, 8), clayMat(THREE, INK));
        stem.position.set(side * 0.16, 0.20, 0.04);
        stem.rotation.z = -side * 0.32;
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), mat);
        ball.position.set(side * 0.22, 0.36, 0.04);
        g.add(stem, ball);
      }
      break;
    case 6: { // Floating halo!
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.042, 12, 28), gold);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.28;
      refs.halo = halo;
      g.add(halo);
      break;
    }
    case 7: { // Unicorn horn
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.42, 16), mat);
      horn.position.set(0, 0.22, 0.18);
      horn.rotation.x = 0.35;
      g.add(horn);
      break;
    }
  }
  headGroup.add(g);
}

function addBody(THREE, root, c, K, refs) {
  const body = new THREE.Group();
  const topMat = clayMat(THREE, K.top, { roughness: 0.56 });
  const topDark = clayMat(THREE, shade(K.top, -0.22), { roughness: 0.6 });
  const topLight = clayMat(THREE, shade(K.top, 0.48), { roughness: 0.55 });
  const pantsMat = clayMat(THREE, K.pants, { roughness: 0.62 });
  const skinMat = clayMat(THREE, K.skin, { roughness: 0.50 });
  const shoeMat = clayMat(THREE, INK, { roughness: 0.32, metalness: 0.1 });

  // Classic Nintendo Mii smooth rounded bell torso (LatheGeometry)
  const pts = c.tp === 6
    ? [ // Dress flare
        new THREE.Vector2(0.001, 0.38),
        new THREE.Vector2(0.36, 0.38),
        new THREE.Vector2(0.30, 0.64),
        new THREE.Vector2(0.26, 0.88),
        new THREE.Vector2(0.24, 1.12),
        new THREE.Vector2(0.14, 1.18),
        new THREE.Vector2(0.001, 1.18)
      ]
    : [ // Classic Wii Mii rounded capsule-bell torso
        new THREE.Vector2(0.001, 0.52),
        new THREE.Vector2(0.24, 0.52),
        new THREE.Vector2(0.31, 0.64),
        new THREE.Vector2(0.30, 0.90),
        new THREE.Vector2(0.26, 1.12),
        new THREE.Vector2(0.14, 1.19),
        new THREE.Vector2(0.001, 1.19)
      ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), topMat);
  torso.scale.set(1.06, 1, 0.86);
  torso.castShadow = true;
  body.add(torso);

  // Outfit details (tp 0..6)
  if (c.tp === 1) { // Hoodie: hood ring + drawstrings + pocket
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.06, 10, 22), topDark);
    hood.rotation.x = Math.PI / 2;
    hood.position.set(0, 1.14, -0.04);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), topDark);
    pocket.position.set(0, 0.68, 0.24);
    body.add(hood, pocket);
  } else if (c.tp === 2) { // Collared shirt + buttons
    const col = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.042, 8, 18), clayMat(THREE, '#ffffff'));
    col.rotation.x = Math.PI / 2;
    col.position.set(0, 1.16, 0.02);
    body.add(col);
    for (const by of [0.96, 0.82, 0.68]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), topDark);
      b.position.set(0, by, 0.26);
      body.add(b);
    }
  } else if (c.tp === 4) { // Jacket + white shirt front
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.08), clayMat(THREE, '#ffffff'));
    shirt.position.set(0, 0.84, 0.23);
    body.add(shirt);
  } else if (c.tp === 5) { // Horizontal stripes
    for (const sy of [0.96, 0.80, 0.64]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.065, 24), topLight);
      band.scale.set(1.07, 1, 0.88);
      band.position.y = sy;
      body.add(band);
    }
  }

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.18, 16), clayMat(THREE, shade(K.skin, -0.10)));
  neck.position.y = 1.24;
  body.add(neck);

  // Legs & glossy Mii shoes
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 8, 14), pantsMat);
    leg.position.set(side * 0.13, 0.32, 0);
    leg.castShadow = true;
    body.add(leg);

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), shoeMat);
    shoe.scale.set(0.95, 0.58, 1.38);
    shoe.position.set(side * 0.135, 0.065, 0.045);
    shoe.castShadow = true;
    body.add(shoe);
  }

  // Articulated Mii arms + plump rounded Mii hands!
  const hasSleeve = c.tp !== 3 && c.tp !== 6;
  const sleeveMat = clayMat(THREE, shade(K.top, -0.05), { roughness: 0.56 });
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.31, 1.07, 0);
    if (hasSleeve) {
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, c.tp === 0 ? 0.13 : 0.30, 8, 12), sleeveMat);
      upper.position.y = c.tp === 0 ? -0.08 : -0.16;
      arm.add(upper);
    }
    const skinArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.30, 8, 12), skinMat);
    skinArm.position.y = -0.18;
    arm.add(skinArm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), skinMat);
    hand.position.y = -0.37;
    arm.add(hand);

    if (side === -1) refs.armL = arm;
    else refs.armR = arm;
    body.add(arm);
  }

  refs.body = body;
  root.add(body);
}

/* ---------- Public API ---------- */

export function setupMiiLights(THREE, scene) {
  const hemi = new THREE.HemisphereLight('#ffffff', '#9aa4d6', 1.15);
  hemi.position.set(0, 5, 0);
  scene.add(hemi);

  const key = new THREE.DirectionalLight('#fff8ee', 1.25);
  key.position.set(2.4, 4.2, 3.6);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  key.shadow.radius = 4;
  scene.add(key);

  const fill = new THREE.DirectionalLight('#cde4ff', 0.45);
  fill.position.set(-2.6, 1.6, 2.2);
  scene.add(fill);

  const rim = new THREE.DirectionalLight('#ffe4f0', 0.55);
  rim.position.set(0, 2.8, -3.2);
  scene.add(rim);
}

/** Build a complete animated 3D Mii rig from a character.js recipe. */
export function buildMii(THREE, rawChar, { mood = 'idle', pose = null } = {}) {
  const c = cleanChar(rawChar) || randomChar();
  const K = paletteOf(c);
  const root = new THREE.Group();
  const refs = { armL: null, armR: null, body: null, head: null, prop: null, halo: null };

  addBody(THREE, root, c, K, refs);

  // Face canvas + texture
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext('2d');
  paintFaceCanvas(faceCtx, c, mood, false);

  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  faceTex.needsUpdate = true;

  // Head assembly
  const head = new THREE.Group();
  head.position.set(0, 1.67, 0);
  const { geo: headGeo, dims } = buildHeadGeometry(THREE, c.hd);
  const headMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.48,
    metalness: 0.02
  });
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.castShadow = true;
  head.add(headMesh);

  addEars(THREE, head, c, K, dims);
  addNose(THREE, head, c, K, dims);
  addHair(THREE, head, c, K, dims);
  addGlasses(THREE, head, c, dims);
  addHat(THREE, head, c, K, dims, refs);
  addExtras(THREE, head, c, K, dims, refs);

  refs.head = head;
  root.add(head);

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
    setMood(nextMood, forceBlink = false) {
      if (nextMood === this.mood && forceBlink === this.blinking) return;
      this.mood = nextMood;
      this.blinking = forceBlink;
      paintFaceCanvas(this.faceCtx, this.c, this.mood, this.blinking);
      this.faceTex.needsUpdate = true;
    },
    dispose() {
      this.faceTex.dispose();
      this.root.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material?.dispose();
        }
      });
    }
  };

  animateMii(rig, 0, { mood, pose: pose || 'idle', still: true });
  return rig;
}

/** Update rig joints, bouncing, blinking, and accessories for time `t` (seconds). */
export function animateMii(rig, t = 0, { mood = rig.mood, pose = rig.pose, phase = 0, still = false } = {}) {
  const { root, refs } = rig;
  const P = pose === 'own' ? (POSES[rig.c.ps] || 'wave') : (pose || 'idle');
  const m = mood || 'idle';

  // Automatic blinking every ~4.5s (unless still)
  const blinkCycle = (t + phase * 1.37) % 4.6;
  const shouldBlink = !still && blinkCycle > 4.44;
  rig.setMood(m, shouldBlink);

  // Reset base transforms
  root.position.y = 0;
  refs.head.rotation.set(0, 0, 0);
  refs.head.position.y = 1.67;
  refs.armL.rotation.set(0, 0, 0.16);
  refs.armR.rotation.set(0, 0, -0.16);

  const w = still ? 0 : t + phase;
  // Gentle breathing / idle life
  if (!still) {
    refs.head.rotation.y = Math.sin(w * 0.9) * 0.10;
    refs.head.rotation.x = Math.sin(w * 1.4) * 0.03;
    refs.head.position.y = 1.67 + Math.sin(w * 2.2) * 0.012;
  }

  // Accessories
  if (refs.prop && !still) refs.prop.rotation.y = t * 11;
  if (refs.halo && !still) refs.halo.position.y = 0.28 + Math.sin(w * 3.0) * 0.035;

  // Mood animations
  if (m === 'happy') {
    refs.head.rotation.x += Math.sin(w * 7) * 0.09;
    refs.head.rotation.z = Math.sin(w * 3.5) * 0.07;
  } else if (m === 'shock') {
    refs.head.rotation.y += Math.sin(w * 24) * 0.12;
  } else if (m === 'sad' || P === 'sulk') {
    refs.head.rotation.x = 0.22;
    refs.head.rotation.z = -0.10;
    refs.armL.rotation.z = 0.06;
    refs.armR.rotation.z = -0.06;
    refs.armL.rotation.x = 0.18;
    refs.armR.rotation.x = 0.18;
  }

  // Pose animations
  switch (P) {
    case 'wave':
      refs.armR.rotation.z = -2.45 + Math.sin(w * 6.5) * 0.32;
      refs.armR.rotation.x = -0.25;
      break;
    case 'flex':
      refs.armL.rotation.z = 1.65;
      refs.armR.rotation.z = -1.65;
      refs.armL.rotation.x = -0.6;
      refs.armR.rotation.x = -0.6;
      if (!still) root.position.y = Math.abs(Math.sin(w * 4)) * 0.03;
      break;
    case 'cheer':
      refs.armL.rotation.z = 2.65 + Math.sin(w * 7) * 0.18;
      refs.armR.rotation.z = -2.65 - Math.sin(w * 7) * 0.18;
      if (!still) root.position.y = Math.abs(Math.sin(w * 5.2)) * 0.14;
      break;
    case 'jump':
      refs.armL.rotation.z = 2.75;
      refs.armR.rotation.z = -2.75;
      if (!still) root.position.y = Math.abs(Math.sin(w * 4.8)) * 0.28;
      break;
    case 'dab':
      refs.armL.rotation.z = 2.25;
      refs.armR.rotation.z = -1.75;
      refs.armR.rotation.x = -0.95;
      refs.head.rotation.set(0.28, -0.35, 0.24);
      break;
    case 'peace':
      refs.armR.rotation.z = -2.35;
      refs.armR.rotation.x = -0.35;
      refs.head.rotation.z = -0.10;
      break;
    case 'clap':
      refs.armL.rotation.set(-0.95, 0, 0.52 - Math.abs(Math.sin(w * 9)) * 0.24);
      refs.armR.rotation.set(-0.95, 0, -0.52 + Math.abs(Math.sin(w * 9)) * 0.24);
      break;
  }
}

/** Build a glossy 3D Nintendo-style golden crown (VIP / 1st-place winner). */
export function buildCrown3D(THREE) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffc81a,
    roughness: 0.22,
    metalness: 0.65,
    emissive: 0x553300,
    emissiveIntensity: 0.18
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0xff2e55,
    roughness: 0.15,
    metalness: 0.2,
    emissive: 0x660015,
    emissiveIntensity: 0.25
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.13, 20), goldMat);
  base.castShadow = true;
  g.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.024, 10, 24), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.055;
  g.add(rim);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.17, 5), goldMat);
    spike.position.set(Math.cos(a) * 0.185, 0.13, Math.sin(a) * 0.185);
    spike.rotation.z = -Math.cos(a) * 0.16;
    spike.rotation.x = Math.sin(a) * 0.16;
    spike.castShadow = true;
    g.add(spike);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), i === 0 ? gemMat : goldMat);
    tip.position.set(Math.cos(a) * 0.21, 0.225, Math.sin(a) * 0.21);
    g.add(tip);
  }
  return g;
}

/** Build a playful animated 3D mystery Mii silhouette while a player is still making their character. */
export function buildMysteryMii3D(THREE, tint = '#8c7ae6') {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(tint).lerp(new THREE.Color('#2b2240'), 0.45),
    roughness: 0.35,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88
  });

  // Simple Mii silhouette torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.78, 20), bodyMat);
  torso.position.y = 0.72;
  torso.castShadow = true;
  root.add(torso);

  // Legs
  for (const sx of [-0.13, 0.13]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 8, 12), bodyMat);
    leg.position.set(sx, 0.21, 0);
    leg.castShadow = true;
    root.add(leg);
  }

  // Head with floating "?" canvas texture on front
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = new THREE.Color(tint).lerp(new THREE.Color('#352a54'), 0.42).getStyle();
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 148px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 128, 134);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const headMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.1 });
  const headGeo = new THREE.SphereGeometry(0.50, 28, 22);
  // Map front hemisphere so '?' faces +Z cleanly
  const pos = headGeo.attributes.position;
  const uv = headGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (z > 0) {
      const u = 0.5 + Math.atan2(x, z) / Math.PI;
      const v = 0.5 + Math.asin(Math.max(-1, Math.min(1, y / 0.50))) / Math.PI;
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
