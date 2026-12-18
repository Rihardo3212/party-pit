// 3D stage prototype: what the big screen could look like if the game world were 3D.
// The HUD (logo, room code, small chips) stays flat HTML on top; everything on stage is 3D.
//   /proto3d.html?scene=board | question | reveal | wedge
import '@fontsource/lilita-one';
import '@fontsource/nunito/800.css';
import {
  THREE, C, FONT, BODY, createStage, sparkles, podium, rbox, gloss, glow, canvasTex, decal,
  rr, fitText, beam, clamp01, easeOutBack, easeOutCubic
} from './kit.js';
import { randomChar } from '../lib/character.js';
import { buildSet } from './set.js';

// Same cast every time, so screenshots are comparable
function seeded(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const realRandom = Math.random;
Math.random = seeded(Number(new URLSearchParams(location.search).get('seed') || 7));
const PLAYERS = [
  { name: 'Maya', color: '#ff3b4f', score: 300 },
  { name: 'Jonas', color: '#22b8f0', score: 500 },
  { name: 'Lee', color: '#ffc400', score: 200 }
].map((p) => ({ ...p, char: { ...randomChar(), bg: 0, ht: 0 } }));
Math.random = realRandom;

const sceneName = new URLSearchParams(location.search).get('scene') || 'board';

await document.fonts.load(`80px 'Lilita One'`);
await document.fonts.load(`800 40px 'Nunito'`);

hud(sceneName);

const host = document.getElementById('stage');
const S = createStage(host);
const { scene, camera } = S;
let setMode = () => 'chase';
buildSet(S, { mode: (t) => setMode(t) });
S.onTick(sparkles(scene));

// Three podiums in a gentle arc at the front of the stage
function cast({ z = 3.2, spread = 2.6, curve = 0.35 } = {}) {
  return PLAYERS.map((p, i) => {
    const pd = podium(p);
    const off = i - (PLAYERS.length - 1) / 2;
    pd.group.position.set(off * spread, 0, z - Math.abs(off) * curve);
    pd.group.rotation.y = -off * 0.12;
    scene.add(pd.group);
    S.onTick(pd.tick);
    return pd;
  });
}

// TV camera: a crane swoop in from high and wide, then a gentle hand-held drift
function driftCamera(pos, look, amt = 0.35) {
  // ?cam=host: close-up on Lewis at the host desk
  if (new URLSearchParams(location.search).get('cam') === 'host') { pos = [-4.6, 2.5, 6.2]; look = [-6.3, 1.75, 2]; amt = 0.05; }
  const p = new THREE.Vector3(...pos), l = new THREE.Vector3(...look);
  S.onTick((t) => {
    const k = 1 - easeOutCubic(clamp01(t / 2.6));
    camera.position.set(
      p.x + Math.sin(t * 0.23) * amt + k * -6,
      p.y + Math.sin(t * 0.31) * amt * 0.3 + k * 5,
      p.z + k * 6
    );
    camera.lookAt(l.x, l.y + k * 1.5, l.z);
  });
}

const scenes = { board, question: () => question(false), reveal: () => question(true), wedge };
(scenes[sceneName] || board)();

/* =====================================================================
   Brain Board: the category grid becomes a physical game-show wall
   ===================================================================== */
function board() {
  const cats = [
    { icon: '💻', name: 'Tech & Games', color: '#ff4757' },
    { icon: '🔤', name: 'Word Nerd', color: '#3e8bff' },
    { icon: '🌍', name: 'Planet Earth', color: '#22c55e' },
    { icon: '🎬', name: 'Movie Night', color: '#ffb400' }
  ];
  const values = [100, 200, 300];
  const used = new Set(['1-0', '3-1', '0-2']);
  const pick = '2-1'; // the tile Maya is choosing right now

  const wall = new THREE.Group();
  wall.position.set(0, 2.15, -1.2);
  wall.rotation.x = -0.04;
  scene.add(wall);

  const TW = 2.25, TH = 0.92, GAP = 0.14, HH = 1.12;
  const W = cats.length * TW + (cats.length - 1) * GAP;
  const H = HH + values.length * TH + values.length * GAP;

  // Frame with an LED edge
  const frame = rbox(W + 0.7, H + 0.7, 0.4, 0.22, gloss('#1d0e55'));
  frame.position.set(0, H / 2, -0.3);
  wall.add(frame);
  for (const [w, h, x, y] of [[W + 0.5, 0.06, 0, H + 0.25], [W + 0.5, 0.06, 0, -0.25], [0.06, H + 0.5, -(W / 2 + 0.25), H / 2], [0.06, H + 0.5, W / 2 + 0.25, H / 2]]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), glow('#8b7cf0', 3));
    edge.position.set(x, y, -0.08);
    wall.add(edge);
  }
  // Wall legs
  for (const s of [-1, 1]) {
    const leg = rbox(0.35, 2.2, 0.35, 0.08, gloss('#1d0e55'));
    leg.position.set(s * (W / 2 - 0.4), -1.0, -0.3);
    wall.add(leg);
  }

  const tiles = [];
  cats.forEach((cat, ci) => {
    const x = -W / 2 + TW / 2 + ci * (TW + GAP);
    // Category header block
    const hdr = rbox(TW, HH, 0.36, 0.12, gloss(cat.color));
    hdr.position.set(x, H - HH / 2, 0);
    wall.add(hdr);
    const ht = canvasTex(600, 300, (c, w, h) => {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `110px ${FONT}`; c.fillText(cat.icon, w / 2, 95);
      fitText(c, cat.name, w - 40, 76);
      c.lineWidth = 14; c.lineJoin = 'round'; c.strokeStyle = 'rgba(30,10,80,0.55)'; c.strokeText(cat.name, w / 2, 222);
      c.fillStyle = '#fff'; c.fillText(cat.name, w / 2, 222);
    });
    const hd = decal(TW - 0.1, (TW - 0.1) / 2, ht, { roughness: 0.5 });
    hd.position.set(x, H - HH / 2, 0.185);
    wall.add(hd);

    values.forEach((v, vi) => {
      const key = `${ci}-${vi}`;
      const y = H - HH - GAP - TH / 2 - vi * (TH + GAP);
      const tile = new THREE.Group();
      tile.position.set(x, y, 0);
      wall.add(tile);
      const isUsed = used.has(key);
      const blk = rbox(TW, TH, 0.3, 0.1, gloss(isUsed ? '#1a0f4a' : '#2a1a86'));
      tile.add(blk);
      if (!isUsed) {
        const vt = canvasTex(600, 250, (c, w, h) => {
          c.strokeStyle = cat.color; c.lineWidth = 10; rr(c, 10, 10, w - 20, h - 20, 40); c.stroke();
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = C.sun; c.font = `150px ${FONT}`;
          c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowOffsetY = 8;
          c.fillText(v, w / 2, h / 2 + 8);
        });
        const d = decal(TW - 0.06, (TW - 0.06) * 250 / 600, vt);
        d.position.z = 0.155;
        tile.add(d);
      }
      tiles.push({ tile, key, ci, vi, isUsed, baseY: y });
    });
  });

  // Intro: tiles flip in row by row; the picked tile pops forward and glows
  const picked = tiles.find((t) => t.key === pick);
  const halo = rbox(TW + 0.2, TH + 0.2, 0.05, 0.12, glow('#ffe066', 2.4));
  halo.position.z = -0.18;
  picked.tile.add(halo);
  const spot = beam('#ffe9a0', { bottom: 1.6, height: 7, opacity: 0.0 });
  scene.add(spot);

  S.onTick((t) => {
    for (const tl of tiles) {
      const d = 0.15 + tl.ci * 0.12 + tl.vi * 0.1;
      const k = clamp01((t - d) / 0.6);
      tl.tile.rotation.x = (1 - easeOutBack(k)) * -Math.PI * 0.5;
      tl.tile.visible = k > 0;
    }
    const p = clamp01((t - 2.2) / 0.5);
    const pulse = 0.5 + Math.sin(t * 6) * 0.5;
    picked.tile.position.z = easeOutBack(p) * 0.45;
    picked.tile.scale.setScalar(1 + easeOutBack(p) * 0.08);
    picked.tile.rotation.y = Math.sin(t * 2) * 0.05 * p;
    halo.material.emissiveIntensity = (1.5 + pulse * 2) * p;
    const wp = new THREE.Vector3();
    picked.tile.getWorldPosition(wp);
    spot.position.set(wp.x, wp.y + 6, wp.z + 1.5);
    spot.lookAt(wp.x, wp.y - 1, wp.z + 1.5);
    spot.rotation.x = 0.25;
    spot.material.opacity = 0.14 * p;
  });

  const pods = cast({ z: 3.6 });
  pods[0].setLit(true);
  pods[0].setMood('happy', 'wave');
  driftCamera([0, 3.7, 15.4], [0, 3.15, 0]);
}

/* =====================================================================
   Question / reveal: marquee sign, chunky answer buttons, buzz-in light
   ===================================================================== */
function question(reveal) {
  const q = 'What color is the classic YouTube play button?';
  const opts = ['Green', 'Red', 'Black', 'Blue'];
  const correct = 1;
  const letters = [C.A, C.B, C.Cc, C.D];

  const board = new THREE.Group();
  board.position.set(0, 3.15, -0.8);
  scene.add(board);

  // Question sign: white slab in a bulb-lit marquee frame
  const SW = 8.6, SH = 1.55;
  const back = rbox(SW + 0.8, SH + 0.8, 0.3, 0.3, gloss('#2a1675'));
  back.position.set(0, 1.55, -0.2);
  board.add(back);
  const slab = rbox(SW, SH, 0.24, 0.22, gloss('#f4f1ff', { roughness: 0.5, envMapIntensity: 0.2 }));
  slab.position.set(0, 1.55, 0);
  board.add(slab);
  const qt = canvasTex(2048, 370, (c, w, h) => {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = C.paperInk;
    fitText(c, q, w - 120, 120); c.fillText(q, w / 2, h / 2 + 6);
  });
  const qd = decal(SW - 0.2, (SW - 0.2) * 370 / 2048, qt, { roughness: 0.4 });
  qd.position.set(0, 1.55, 0.125);
  board.add(qd);

  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.075, 16, 12);
  const perim = [];
  const bw = SW + 0.42, bh = SH + 0.42, step = 0.36;
  for (let x = -bw / 2; x <= bw / 2 + 0.01; x += step) perim.push([x, bh / 2], [x, -bh / 2]);
  for (let y = -bh / 2 + step; y < bh / 2 - 0.05; y += step) perim.push([-bw / 2, y], [bw / 2, y]);
  perim.forEach(([x, y], i) => {
    const m = new THREE.Mesh(bulbGeo, glow('#ffe066', 2));
    m.position.set(x, 1.55 + y, 0.02);
    board.add(m);
    bulbs.push({ m, i });
  });

  // Category + value chips as little 3D pills above the sign
  [['💻 Tech & Games', '#ff4757', -0.85], ['100', C.sun, 1.25]].forEach(([label, col, x]) => {
    const w = label.length > 4 ? 2.3 : 0.95;
    const pill = rbox(w, 0.46, 0.2, 0.23, gloss(col));
    pill.position.set(x, 2.85, 0.05);
    board.add(pill);
    const tx = canvasTex(Math.round(w * 220), 100, (c, W, H) => {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col === C.sun ? C.paperInk : '#fff';
      c.font = `62px ${FONT}`; c.fillText(label, W / 2, H / 2 + 3);
    });
    const d = decal(w - 0.1, ((w - 0.1) * 100) / (w * 220), tx);
    d.position.set(x, 2.85, 0.16);
    board.add(d);
  });

  // Answer buttons: 2×2 chunky arcade keys with a letter coin
  const BW = 4.15, BH = 0.78;
  const keys = opts.map((o, i) => {
    const g = new THREE.Group();
    const col = i % 2, row = Math.floor(i / 2);
    g.position.set((col - 0.5) * (BW + 0.3), 0.2 - row * (BH + 0.22), 0.2);
    board.add(g);
    const base = rbox(BW, BH, 0.3, 0.2, gloss(new THREE.Color(letters[i]).multiplyScalar(0.55)));
    base.position.z = -0.08;
    g.add(base);
    const cap = rbox(BW - 0.08, BH - 0.08, 0.26, 0.18, gloss('#2a1a86'));
    cap.position.z = 0.06;
    g.add(cap);
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 40), gloss(letters[i]));
    coin.rotation.x = Math.PI / 2;
    coin.position.set(-BW / 2 + 0.42, 0, 0.21);
    g.add(coin);
    const lt = canvasTex(1200, 220, (c, w, h) => {
      c.textBaseline = 'middle'; c.fillStyle = '#fff';
      c.font = `800 96px ${BODY}`; c.fillText(o, 240, h / 2 + 4);
      c.textAlign = 'center'; c.font = `110px ${FONT}`;
      c.fillStyle = i === 2 ? '#3a2600' : '#fff'; c.fillText('ABCD'[i], 116, h / 2 + 6);
    });
    const d = decal(BW - 0.1, (BW - 0.1) * 220 / 1200, lt);
    d.position.set(0, 0, 0.275);
    g.add(d);
    return { g, cap, i };
  });

  // Reveal extras: confetti burst + floating "+100"
  let confetti = null, plus = null;
  if (reveal) {
    confetti = makeConfetti(keys[correct].g);
    const pt = canvasTex(400, 200, (c, w, h) => {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `150px ${FONT}`;
      c.lineWidth = 18; c.strokeStyle = '#128a3d'; c.strokeText('+100', w / 2, h / 2 + 8);
      c.fillStyle = '#fff'; c.fillText('+100', w / 2, h / 2 + 8);
    });
    plus = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, transparent: true }));
    plus.scale.set(1.6, 0.8, 1);
    scene.add(plus);
  }

  // Countdown ring above the sign
  const ringBg = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 10, 64), gloss('#1d0e55'));
  const ringGroup = new THREE.Group();
  ringGroup.position.set(5.35, 2.85, 0.1);
  ringGroup.add(ringBg);
  board.add(ringGroup);
  let ringFg = null;
  const secT = canvasTex(160, 160, () => {});
  const secD = decal(0.6, 0.6, secT);
  secD.position.z = 0.02;
  ringGroup.add(secD);
  if (reveal) ringGroup.visible = false;

  S.onTick((t) => {
    // Marquee chase
    bulbs.forEach(({ m, i }) => { m.material.emissiveIntensity = ((i + Math.floor(t * 8)) % 3 === 0) ? 4 : 0.7; });
    keys.forEach(({ g, cap, i }) => {
      const k = clamp01((t - 0.2 - i * 0.12) / 0.5);
      g.rotation.x = (1 - easeOutBack(k)) * -Math.PI / 2;
      g.visible = k > 0;
      if (reveal) {
        const r = clamp01((t - 1.4) / 0.4);
        if (i === correct) {
          g.position.z = 0.2 + easeOutBack(r) * 0.5;
          g.scale.setScalar(1 + easeOutBack(r) * 0.08);
          cap.material.color.lerpColors(new THREE.Color('#2a1a86'), new THREE.Color(C.D), r);
          cap.material.emissive.set(C.D);
          cap.material.emissiveIntensity = r * (0.25 + Math.sin(t * 6) * 0.1);
        } else {
          g.position.z = 0.2 - r * 0.25;
          cap.material.color.lerpColors(new THREE.Color('#2a1a86'), new THREE.Color('#1a1240'), r);
          if (i === 0) g.rotation.z = Math.sin(t * 30) * 0.02 * (1 - clamp01((t - 1.8) / 0.4)) * r;
        }
      }
    });
    if (!reveal) {
      const left = Math.max(0.0001, 1 - ((t % 9) / 9));
      if (ringFg) { ringGroup.remove(ringFg); ringFg.geometry.dispose(); }
      ringFg = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.075, 10, 64, Math.PI * 2 * left), glow(left < 0.33 ? '#ff4757' : '#ffd23f', 2.2));
      ringFg.rotation.z = Math.PI / 2;
      ringFg.rotation.y = Math.PI;
      ringGroup.add(ringFg);
      const n = Math.ceil(left * 9);
      if (secT.last !== n) {
        secT.last = n;
        secT.redraw((c, w, h) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = `96px ${FONT}`; c.fillText(n, w / 2, h / 2 + 6); });
      }
    }
    if (confetti) confetti(t);
    if (plus) {
      const p = clamp01((t - 1.6) / 0.6);
      plus.position.set(1.5, 1.95 + easeOutCubic(p) * 0.4, 4.6);
      plus.material.opacity = p;
      plus.scale.set(1.6 * (0.5 + easeOutBack(p) * 0.5), 0.8 * (0.5 + easeOutBack(p) * 0.5), 1);
    }
  });

  const pods = cast({ z: 3.6 });
  if (reveal) setMode = (t) => (t > 1.45 ? 'party' : 'chase');
  if (!reveal) {
    pods[1].setLit(true);
    pods[1].setMood('shock', 'idle');
  } else {
    pods[1].setLit(true);
    pods[1].setMood('happy', 'cheer');
    pods[1].setScore(600);
    pods[0].setMood('sad', 'idle');
    pods[2].setMood('idle', 'idle');
  }
  driftCamera([0, 3.7, 15.4], [0, 3.15, 0]);
}

function makeConfetti(anchor) {
  const N = 220;
  const cols = ['#ff4757', '#3e8bff', '#ffd23f', '#22c55e', '#ff4f8b', '#a855f7', '#ffffff'];
  const geo = new THREE.PlaneGeometry(0.09, 0.05);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), N);
  const parts = [];
  const color = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 4;
    parts.push({ v: new THREE.Vector3(Math.cos(a) * sp * 0.8, 3 + Math.random() * 5, Math.sin(a) * sp * 0.4 + 1.5), r: Math.random() * 10, s: Math.random() * 8 - 4 });
    mesh.setColorAt(i, color.set(cols[i % cols.length]));
  }
  scene.add(mesh);
  const origin = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  return (t) => {
    anchor.getWorldPosition(origin);
    const dt = Math.max(0, t - 1.45);
    for (let i = 0; i < N; i++) {
      const pt = parts[i];
      p.set(origin.x + pt.v.x * dt, origin.y + pt.v.y * dt - 4.9 * dt * dt * 0.55, origin.z + pt.v.z * dt);
      if (p.y < 0.02) p.y = 0.02;
      e.set(pt.r + t * pt.s, pt.r * 2 + t * pt.s * 0.7, 0);
      q.setFromEuler(e);
      sc.setScalar(dt > 0 ? 1 : 0);
      mesh.setMatrixAt(i, m4.compose(p, q, sc));
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

/* =====================================================================
   Wedge Rush: a real spinning prize wheel with pegs and a flapper
   ===================================================================== */
function wedge() {
  const segs = [
    { icon: '⚽', color: '#ff7a1a' }, { icon: '✨', color: '#a855f7' }, { icon: '🌍', color: '#3e8bff' },
    { icon: '🎮', color: '#ff4f8b' }, { icon: '🏛️', color: '#ffc400' }, { icon: '🧪', color: '#22c55e' }
  ];
  const R = 2.45, D = 0.32, N = segs.length;

  const rigG = new THREE.Group();
  rigG.position.set(0, 3.55, -0.6);
  rigG.rotation.x = -0.12;
  scene.add(rigG);

  // Stand
  const pole = rbox(0.5, 3.4, 0.5, 0.1, gloss('#1d0e55'));
  pole.position.set(0, -1.9, -0.5);
  rigG.add(pole);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.3, 48), gloss('#1d0e55'));
  foot.position.set(0, -3.5, -0.5);
  foot.rotation.x = 0.12;
  rigG.add(foot);

  const wheel = new THREE.Group();
  rigG.add(wheel);

  segs.forEach((s, i) => {
    const th = (Math.PI * 2) / N;
    const g = new THREE.CylinderGeometry(R, R, D, 32, 1, false, i * th, th);
    const m = new THREE.Mesh(g, gloss(s.color, { roughness: 0.45, envMapIntensity: 0.2 }));
    m.rotation.x = Math.PI / 2;
    m.castShadow = true;
    wheel.add(m);
    // Emoji icon on each wedge, pointing outward
    const mid = i * th + th / 2;
    const tx = canvasTex(256, 256, (c, w, h) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `190px ${FONT}`; c.fillText(s.icon, w / 2, h / 2 + 12); });
    const d = decal(0.9, 0.9, tx);
    // CylinderGeometry theta starts at +Z and turns toward +X; rotated a quarter turn, +Z becomes -Y
    d.position.set(Math.sin(mid) * R * 0.64, -Math.cos(mid) * R * 0.64, D / 2 + 0.01);
    d.rotation.z = Math.atan2(d.position.y, d.position.x) - Math.PI / 2;
    wheel.add(d);
    // White divider + peg
    const a = i * th;
    const div = new THREE.Mesh(new THREE.BoxGeometry(0.06, R, D + 0.04), gloss('#ffffff'));
    div.position.set(Math.sin(a) * R / 2, Math.cos(a) * R / 2, 0);
    div.rotation.z = -a;
    wheel.add(div);
  });
  // Rim, pegs and bulbs
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.1, 0.16, 16, 96), gloss('#2a1675', { metalness: 0.3 }));
  wheel.add(rim);
  const pegGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.35, 12);
  const bulbs = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (i % 4 === 0) {
      const peg = new THREE.Mesh(pegGeo, gloss('#e9e3ff', { metalness: 0.6, roughness: 0.2 }));
      peg.rotation.x = Math.PI / 2;
      peg.position.set(Math.sin(a) * (R + 0.1), Math.cos(a) * (R + 0.1), 0.22);
      wheel.add(peg);
    }
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), glow('#ffe066', 2));
    b.position.set(Math.sin(a + 0.13) * (R + 0.1), Math.cos(a + 0.13) * (R + 0.1), 0.15);
    wheel.add(b);
    bulbs.push(b);
  }
  // Hub
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, D + 0.25, 48), gloss('#2a1675', { metalness: 0.3 }));
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);
  const bolt = decal(0.8, 0.8, canvasTex(256, 256, (c, w, h) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `170px ${FONT}`; c.fillText('⚡', w / 2, h / 2 + 10); }));
  bolt.position.z = (D + 0.25) / 2 + 0.01;
  wheel.add(bolt);

  // Flapper at the top
  const flap = new THREE.Group();
  flap.position.set(0, R + 0.35, 0.3);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 3), gloss('#ffffff'));
  fl.rotation.z = Math.PI;
  fl.position.y = -0.15;
  flap.add(fl);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), gloss('#ff4757'));
  pin.position.y = 0.12;
  flap.add(pin);
  rigG.add(flap);

  // Spin: fast start, long ease-out, settle, repeat
  const CYCLE = 7;
  let lastPeg = 0;
  S.onTick((t) => {
    const k = (t % CYCLE) / 5.5;
    const e = easeOutCubic(Math.min(1, k));
    const ang = Math.floor(t / CYCLE) * 1.3 + e * Math.PI * 2 * 3.35;
    wheel.rotation.z = -ang;
    const pegIdx = Math.floor((ang / (Math.PI * 2)) * 6);
    if (pegIdx !== lastPeg) { lastPeg = pegIdx; flap.rotation.z = 0.5; }
    flap.rotation.z *= 0.86;
    bulbs.forEach((b, i) => { b.material.emissiveIntensity = (i + Math.floor(t * 10)) % 2 ? 3.5 : 0.6; });
  });

  // Players with 3D pie trackers above their podiums
  const pods = cast({ z: 3.9, spread: 3.3, curve: 0.5 });
  const filled = [[0, 2], [0, 1, 3, 5], [4]];
  pods.forEach((pd, pi) => {
    const pie = new THREE.Group();
    pie.position.set(1.05, 1.75, 0.35);
    pie.rotation.x = 1.25;
    for (let i = 0; i < N; i++) {
      const th = (Math.PI * 2) / N;
      const on = filled[pi].includes(i);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, on ? 0.14 : 0.06, 16, 1, false, i * th + 0.03, th - 0.06),
        on ? gloss(segs[i].color, { emissive: segs[i].color, emissiveIntensity: 0.25 }) : gloss('#2a1a6a'));
      m.position.y = on ? 0.04 : 0;
      pie.add(m);
    }
    pd.group.add(pie);
    S.onTick((t) => { pie.rotation.z = Math.sin(t * 1.3 + pi) * 0.15; });
  });
  pods[1].addCrown();
  pods[1].setMood('happy', 'idle');
  pods[0].setMood('idle', 'idle');
  driftCamera([0, 3.7, 15.4], [0, 3.15, 0]);
}

/* ---------- flat HUD on top ---------- */
function hud(name) {
  const el = document.getElementById('hud');
  const label = { board: 'Brain Board · pick a tile', question: 'Brain Board · buzz in', reveal: 'Brain Board · reveal', wedge: 'Wedge Rush · spin' }[name] || name;
  el.innerHTML = `
    <div class="logo">PARTY<span>PIT</span></div>
    <div class="pill">Room <b>TEST</b></div>
    ${name === 'board' ? `<div class="turn"><span><b>MAYA</b> picks the next question</span></div>` : ''}
    ${name === 'wedge' ? `<div class="turn"><span>ROUND 1 · first to 3 wedges</span></div>` : ''}
    <div class="tag">3D prototype · ${label}</div>`;
  const st = document.createElement('style');
  st.textContent = `
    html,body{margin:0;height:100%;background:${C.bg};overflow:hidden;font-family:Nunito,sans-serif}
    #stage{position:fixed;inset:0}
    #hud{position:fixed;inset:0;pointer-events:none;color:#fff}
    .logo{position:absolute;left:24px;top:18px;font:34px 'Lilita One';letter-spacing:1px;color:#fff;text-shadow:0 3px 0 #ff4757}
    .logo span{color:#ffd23f;margin-left:6px}
    .pill{position:absolute;left:210px;top:22px;background:#fff;color:#2a176e;border-radius:99px;padding:6px 16px;font:22px 'Lilita One'}
    .pill b{color:#ff4757;font-weight:400;letter-spacing:2px}
    .turn{position:absolute;left:50%;top:16px;transform:translateX(-50%) skewX(-12deg);background:linear-gradient(90deg,#ff3b4f,#c04cfd 60%,#6d5dfc);border:3px solid #ffd23f;border-radius:10px;padding:8px 34px;font:28px 'Lilita One';white-space:nowrap;box-shadow:0 6px 0 #4a1aa8,0 16px 30px rgba(0,0,0,.45);overflow:hidden}
    .turn::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,0) 55%)}
    .turn span{display:inline-block;transform:skewX(12deg);text-shadow:0 3px 0 rgba(40,10,90,.55)}
    .turn b{color:#ffd23f;font-weight:400}
    .tag{position:absolute;right:18px;bottom:14px;font:800 14px Nunito;color:#bcb1ee;background:rgba(20,8,56,.6);padding:5px 12px;border-radius:99px}`;
  document.head.appendChild(st);
}
