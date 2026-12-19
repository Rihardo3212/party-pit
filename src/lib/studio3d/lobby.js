// Lobby in the 3D studio: an architectural overhead marquee sign displaying the selected game
// (updating live with a pop & sparkle burst whenever the VIP switches modes), and sculpted
// circular spotlight pedestals on the mirror floor where players stand as mystery "?" figures
// while creating their character and pop into animated 3D Miis once ready.
import {
  THREE, FONT, BODY, C,
  gloss, glow, metal, matte, lacquer, chrome, satin,
  rbox, roundedGeo, canvasTex, rr, fitText, decal, beam,
  shockwaveRing, sparkleBurst, disposeTree,
  clamp01, easeOutBack
} from './kit.js';
import { confetti } from './quiz.js';
import { buildMii, animateMii, buildMysteryMii3D, buildCrown3D } from '../mii3d.js';
import { isChar, cleanChar } from '../character.js';
import { MAX_SOLO, TEAMS } from '../room.js';
import { MODES, GROUPS, MIX_GROUP_IDS, lengthOf } from '../modes.js';

const MARQUEE_Y = 4.68;
const MARQUEE_Z = -0.85;
const SW = 7.9;
const SH = 1.72;
const RIM = 0.28;

// Deepen mode colours so titles stay saturated and punchy on the brightly lit white marquee card
function legibleColor(hex) {
  const col = new THREE.Color(hex || '#ff3b4f');
  const luma = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
  col.multiplyScalar(luma > 0.45 ? 0.62 : 0.82);
  return `#${col.getHexString()}`;
}

function computeSpots(n, many) {
  if (!many) {
    const xs = [-2.55, -0.85, 0.85, 2.55];
    const zs = [2.85, 2.45, 2.45, 2.85];
    const rots = [0.16, 0.05, -0.05, -0.16];
    return Array.from({ length: n }, (_, i) => ({ x: xs[i] ?? 0, z: zs[i] ?? 2.5, rot: rots[i] ?? 0 }));
  }
  const frontN = Math.ceil(n / 2);
  const backN = n - frontN;
  const out = [];
  const spanF = Math.min(6.4, Math.max(2.8, (frontN - 1) * 1.25));
  for (let i = 0; i < frontN; i++) {
    const f = frontN === 1 ? 0 : i / (frontN - 1) - 0.5;
    out.push({ x: f * spanF, z: 3.1 + Math.abs(f) * 0.4, rot: -f * 0.3 });
  }
  const spanB = Math.min(6.2, Math.max(2.4, (backN - 1) * 1.25));
  for (let i = 0; i < backN; i++) {
    const f = backN === 1 ? 0 : i / (backN - 1) - 0.5;
    out.push({ x: f * spanB, z: 1.55 + Math.abs(f) * 0.35, rot: -f * 0.25 });
  }
  return out;
}

/* ---------------------------------------------------------------- game marquee sign */

function buildMarquee() {
  const g = new THREE.Group();

  // Twin brushed-steel suspension struts hanging the marquee cleanly from the overhead rig
  const steel = metal('#6c6496', { roughness: 0.36 });
  const bracketMat = chrome('#e4e0ff', { roughness: 0.14 });
  for (const sx of [-1, 1]) {
    const x = sx * (SW * 0.36);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.2, 16), steel);
    strut.position.set(x, SH / 2 + RIM + 1.45, -0.2);
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 20), bracketMat);
    clamp.position.set(x, SH / 2 + RIM + 0.06, -0.2);
    g.add(strut, clamp);
  }

  const sign = new THREE.Group();
  g.add(sign);

  // Sculpted outer brushed-metal frame, inner chrome bezel trim, and bright matte face
  const back = rbox(SW + RIM * 2, SH + RIM * 2, 0.34, 0.28, metal('#3b2a8e', { roughness: 0.4 }));
  back.position.z = -0.2;
  const innerBezel = rbox(SW + 0.1, SH + 0.1, 0.22, 0.24, bracketMat);
  innerBezel.position.z = -0.02;
  const card = rbox(SW, SH, 0.24, 0.22, matte('#f5f2ff', { roughness: 0.72, envMapIntensity: 0.22 }));
  sign.add(back, innerBezel, card);

  const faceTex = canvasTex(2048, 440);
  const face = decal(SW - 0.16, (SW - 0.16) * 440 / 2048, faceTex, { roughness: 0.42 });
  face.position.z = 0.126;
  sign.add(face);

  // Raised glossy 3D icon badge positioned dynamically with the centred title block
  const badgeGroup = new THREE.Group();
  badgeGroup.position.set(-2.6, 0, 0.15);
  const badgeMat = lacquer('#ff3b4f', { roughness: 0.26 });
  const badgeBox = rbox(1.18, 1.18, 0.16, 0.26, badgeMat);
  const badgeTex = canvasTex(256, 256);
  const badgeDecal = decal(0.96, 0.96, badgeTex);
  badgeDecal.position.z = 0.088;
  badgeGroup.add(badgeBox, badgeDecal);
  sign.add(badgeGroup);

  // Perimeter chasing bulbs seated in chrome sockets (two instanced meshes, zero overhead)
  const perim = [];
  const bw = SW + RIM, bh = SH + RIM, step = 0.36;
  for (let x = -bw / 2; x <= bw / 2 + 0.01; x += step) perim.push([x, bh / 2], [x, -bh / 2]);
  for (let y = -bh / 2 + step; y < bh / 2 - 0.05; y += step) perim.push([-bw / 2, y], [bw / 2, y]);
  const sockets = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.088, 0.095, 0.08, 14), bracketMat, perim.length);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.072, 16, 12), new THREE.MeshBasicMaterial(), perim.length);
  const m4 = new THREE.Matrix4(), qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const sc1 = new THREE.Vector3(1, 1, 1), p3 = new THREE.Vector3();
  const tmp = new THREE.Color(), bulbCol = new THREE.Color('#ff3b4f');
  perim.forEach(([x, y], i) => {
    sockets.setMatrixAt(i, m4.compose(p3.set(x, y, -0.02), qx, sc1));
    bulbs.setMatrixAt(i, m4.makeTranslation(x, y, 0.04));
    bulbs.setColorAt(i, bulbCol);
  });
  sign.add(sockets, bulbs);

  // Up to two pills sitting on the marquee's top rim with generous padding so text never crowds edges
  const PX = 220;
  const chips = [0, 1].map(() => {
    const grp = new THREE.Group();
    grp.position.set(0, SH / 2 + RIM + 0.04, 0.14);
    sign.add(grp);
    const mat = gloss('#ffffff');
    const pill = rbox(1, 0.5, 0.2, 0.25, mat);
    grp.add(pill);
    const tex = canvasTex(1200, 110);
    const d = decal(1200 / PX, 110 / PX, tex);
    d.position.z = 0.11;
    grp.add(d);
    return { grp, pill, mat, tex, d, sig: '', w: 1 };
  });

  function setChips(list) {
    chips.forEach((ch, i) => (ch.grp.visible = !!list[i]));
    list.forEach(([label, color], i) => {
      const ch = chips[i];
      const sig = `${label}|${color}`;
      if (ch.sig === sig) return;
      ch.sig = sig;
      let tw = 0;
      ch.tex.redraw((c, w, h) => {
        c.textAlign = 'center'; c.textBaseline = 'middle';
        const darkText = color === C.sun;
        if (!darkText) { c.shadowColor = 'rgba(15,6,45,0.55)'; c.shadowOffsetY = 3; }
        c.fillStyle = darkText ? C.paperInk : '#fff';
        fitText(c, label, w - 180, 56);
        tw = c.measureText(label).width;
        c.fillText(label, w / 2, h / 2 + 2);
      });
      ch.w = Math.max(1.15, Math.min(1200 / PX, tw / PX + 0.8));
      const f = Math.min(1, ch.w / (1200 / PX));
      ch.d.scale.x = f;
      ch.tex.repeat.x = f;
      ch.tex.offset.x = (1 - f) / 2;
      ch.pill.geometry.dispose();
      ch.pill.geometry = roundedGeo(ch.w, 0.5, 0.2, 0.25);
      ch.mat.color.set(color);
    });
    if (list.length < 2) { chips[0].grp.position.x = 0; return; }
    const gap = 0.26, total = chips[0].w + gap + chips[1].w;
    chips[0].grp.position.x = -total / 2 + chips[0].w / 2;
    chips[1].grp.position.x = total / 2 - chips[1].w / 2;
  }

  const st = { faceSig: '', popAt: -99, color: '#ff3b4f', lastStep: -1, lastCol: '' };

  function update(s, t) {
    const mode = MODES[s.settings?.game] || MODES.board;
    const len = lengthOf(s.settings);
    const packN = Object.keys(s.pack || {}).length;
    const mixGroups = s.settings?.game === 'mix' && (s.settings.mixGroups?.length || 0) < MIX_GROUP_IDS.length
      ? GROUPS.filter((gr) => (s.settings.mixGroups || []).includes(gr.id))
      : [];

    st.color = mode.color;
    const faceSig = `${mode.id}|${len.label}|${len.detail}`;
    let switched = false;
    if (faceSig !== st.faceSig) {
      switched = !!st.faceSig;
      st.popAt = t;
      st.faceSig = faceSig;
      const titleCol = legibleColor(mode.color);
      badgeMat.color.set(mode.color);
      badgeTex.redraw((c, w, h) => {
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = `165px ${FONT}`;
        c.fillText(mode.icon, w / 2, h / 2 + 12);
      });

      // Measure title & tagline so the [3D icon plaque + text block] sits optically centred
      faceTex.redraw((c, w, h) => {
        const badgeW = 310;
        const gap = 64;
        const maxTextW = w - badgeW - gap - 220;

        const titleSz = fitText(c, mode.name, maxTextW, 138);
        c.font = `${titleSz}px ${FONT}`;
        const titleW = c.measureText(mode.name).width;

        const tagSz = fitText(c, mode.tagline, maxTextW, 64, BODY, '800');
        c.font = `800 ${tagSz}px ${BODY}`;
        const tagW = c.measureText(mode.tagline).width;

        const blockW = badgeW + gap + Math.max(titleW, tagW);
        const startX = (w - blockW) / 2;
        const badgeCenterPx = startX + badgeW / 2;
        const textX = startX + badgeW + gap;

        // Place the 3D icon badge to match the measured pixel centre
        const worldW = SW - 0.16;
        badgeGroup.position.x = (badgeCenterPx / w - 0.5) * worldW;

        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.font = `${titleSz}px ${FONT}`;
        c.fillStyle = titleCol;
        c.fillText(mode.name, textX, h * 0.37);

        c.font = `800 ${tagSz}px ${BODY}`;
        c.fillStyle = C.paperInk;
        c.fillText(mode.tagline, textX, h * 0.72);
      });
    }

    // Split length label and detail across two clean pills so text never crowds the rounded ends
    const chipList = [[len.label, mode.color]];
    if (mode.needsPack) {
      chipList.push([`✍️ ${packN} secret question${packN === 1 ? '' : 's'}`, C.sun]);
    } else if (mixGroups.length) {
      chipList.push([`${mixGroups.map((gr) => gr.icon).join(' ')} Custom mix`, C.sun]);
    } else if ((s.night?.games || 0) > 0) {
      chipList.push([`🌙 Game #${s.night.games + 1} tonight`, C.sun]);
    } else if (len.detail) {
      chipList.push([len.detail, C.sun]);
    }
    setChips(chipList);
    return { switched, color: mode.color };
  }

  function tick(t, still = false) {
    const k = clamp01((t - st.popAt) / 0.45);
    const sc = still ? 1 : easeOutBack(k);
    sign.scale.setScalar(Math.max(0.001, sc));
    sign.position.y = still ? 0 : Math.sin(t * 1.4) * 0.035;
    badgeGroup.rotation.y = still ? 0 : Math.sin(t * 1.8) * 0.08;

    const step = still ? 0 : Math.floor(t * 7);
    if (step !== st.lastStep || st.color !== st.lastCol) {
      st.lastStep = step;
      st.lastCol = st.color;
      bulbCol.set(st.color);
      for (let i = 0; i < perim.length; i++) {
        const on = (i + step) % 3 === 0;
        bulbs.setColorAt(i, tmp.copy(bulbCol).multiplyScalar(on ? 3.8 : 0.65));
      }
      bulbs.instanceColor.needsUpdate = true;
    }
  }

  return { group: g, update, tick, dispose() { disposeTree(g); } };
}

/* ---------------------------------------------------------------- sculpted stage pads */

function buildPedestal(color, { waiting = false } = {}) {
  const g = new THREE.Group();
  const baseMat = lacquer(waiting ? '#261768' : '#1e1058', { roughness: 0.28, metalness: 0.25 });
  const rimMat = chrome('#d8d4f8', { roughness: 0.16 });
  const ringMat = glow(color, waiting ? 0.95 : 1.45);

  // Sculpted beveled stage disc riser (high-poly 48 radial segments)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.6, 0.085, 48), baseMat);
  base.position.y = 0.042;
  base.receiveShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.022, 12, 48), rimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.08;
  const led = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.028, 12, 48), ringMat);
  led.rotation.x = Math.PI / 2;
  led.position.y = 0.088;
  const topDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 40),
    satin(waiting ? '#2e1c82' : '#231364', { roughness: 0.45 })
  );
  topDisc.rotation.x = -Math.PI / 2;
  topDisc.position.y = 0.086;
  g.add(base, collar, led, topDisc);

  let cone = null;
  if (!waiting) {
    // Soft translucent overhead spotlight cone descending onto the joined player's pedestal
    cone = beam(color, { top: 0.18, bottom: 0.65, height: 6.2, opacity: 0.085 });
    cone.position.y = 6.28;
    g.add(cone);
  }
  return { group: g, ringMat, cone };
}

/* ---------------------------------------------------------------- the screen */

export function buildScreen(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const marquee = buildMarquee();
  marquee.group.position.set(0, MARQUEE_Y, MARQUEE_Z);
  root.add(marquee.group);

  const stage = new THREE.Group();
  root.add(stage);

  // 4 sculpted waiting pedestals for open solo spots
  const soloSpots = computeSpots(MAX_SOLO, false);
  const emptyPads = soloSpots.map((sp) => {
    const ped = buildPedestal('#8b7cf0', { waiting: true });
    ped.group.position.set(sp.x, 0.005, sp.z);
    stage.add(ped.group);
    return ped;
  });

  // Reusable 3D VFX: confetti, floor shockwave ripple, and twinkling diamond sparkles
  const partyFx = confetti(scene);
  const floorWave = shockwaveRing(scene, { maxRadius: 2.3, dur: 0.9 });
  const marqueeWave = shockwaveRing(scene, { maxRadius: 3.4, dur: 0.75 });
  const sparklesFx = sparkleBurst(scene, { count: 52, dur: 1.3, spread: 2.2 });

  const entries = new Map();
  const burstPos = new THREE.Vector3();
  const marqueePos = new THREE.Vector3(0, MARQUEE_Y, MARQUEE_Z + 0.3);
  let liveMany = false;
  let lastT = 0;

  function syncPlayers(s, avatars, t) {
    const order = s.order || [];
    const many = order.length > MAX_SOLO;
    liveMany = many;

    emptyPads.forEach((pad, idx) => {
      pad.group.visible = !many && idx >= order.length;
    });

    const keep = new Set(order);
    for (const [id, ent] of entries) {
      if (!keep.has(id)) {
        stage.remove(ent.holder);
        ent.rig?.dispose();
        ent.mystery?.dispose();
        disposeTree(ent.holder);
        entries.delete(id);
      }
    }

    const spots = computeSpots(order.length, many);
    order.forEach((pid, idx) => {
      const p = s.players?.[pid];
      if (!p) return;
      const av = avatars?.[pid];
      const isReady = !!p.ready && isChar(av);
      const clean = isReady ? cleanChar(av) : null;
      const key = isReady ? `r:${JSON.stringify(clean)}` : `m:${p.color}`;
      const ringCol = many && p.team && TEAMS[p.team] ? TEAMS[p.team].color : (p.color || '#ffc400');
      const isVip = pid === s.vip;
      const sp = spots[idx] || { x: 0, z: 2.5, rot: 0 };

      let ent = entries.get(pid);
      if (!ent) {
        const holder = new THREE.Group();
        holder.position.set(sp.x, 0.005, sp.z);
        holder.rotation.y = sp.rot;

        const ped = buildPedestal(ringCol);
        holder.add(ped.group);

        const charGroup = new THREE.Group();
        charGroup.position.y = 0.088; // stand cleanly on top of the beveled pedestal
        holder.add(charGroup);

        const crown = buildCrown3D(THREE);
        crown.position.y = 2.52;
        crown.visible = false;
        charGroup.add(crown);

        stage.add(holder);
        ent = {
          id: pid,
          holder,
          charGroup,
          ringMat: ped.ringMat,
          cone: ped.cone,
          crown,
          rig: null,
          mystery: null,
          key: '',
          ready: false,
          popAt: t,
          phase: (idx * 1.9 + (p.name?.length || 1) * 0.73) % 7,
          crownBaseY: 2.52,
          tx: sp.x,
          tz: sp.z,
          trot: sp.rot
        };
        entries.set(pid, ent);
        if (t > 0.6) {
          burstPos.set(sp.x, 0.1, sp.z);
          floorWave.fire(burstPos, ringCol, t, { flat: true });
        }
      }

      ent.tx = sp.x;
      ent.tz = sp.z;
      ent.trot = sp.rot;
      ent.ringMat.emissive.set(ringCol);
      if (ent.cone) ent.cone.material.color.set(ringCol);
      ent.crown.visible = isVip;

      if (ent.key !== key) {
        const wasReady = ent.ready;
        if (ent.rig) { ent.charGroup.remove(ent.rig.root); ent.rig.dispose(); ent.rig = null; }
        if (ent.mystery) { ent.charGroup.remove(ent.mystery.root); ent.mystery.dispose(); ent.mystery = null; }

        if (isReady && clean) {
          ent.rig = buildMii(THREE, clean, { mood: 'happy', pose: 'cheer', finish: 'studio' });
          ent.rig.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
          ent.charGroup.add(ent.rig.root);
          const tall = [3, 4, 7, 9].includes(clean.ht) || [2, 5, 6, 7].includes(clean.ex);
          ent.crownBaseY = tall ? 2.66 : 2.44;
          ent.crown.position.y = ent.crownBaseY;
          ent.popAt = t;
          if (!wasReady && t > 0.6) {
            burstPos.set(sp.x, 1.9, sp.z);
            partyFx.fire(burstPos, t);
            sparklesFx.fire(burstPos, ringCol, t);
            burstPos.set(sp.x, 0.1, sp.z);
            floorWave.fire(burstPos, ringCol, t, { flat: true });
          }
        } else {
          ent.mystery = buildMysteryMii3D(THREE, p.color || '#8c7ae6');
          ent.charGroup.add(ent.mystery.root);
          ent.crownBaseY = 2.46;
          ent.crown.position.y = ent.crownBaseY;
          ent.popAt = t;
        }
        ent.key = key;
        ent.ready = isReady;
      }
    });
  }

  function update(s, { t, avatars }) {
    if (!s || s.phase !== 'lobby') return;
    const { switched, color } = marquee.update(s, t);
    if (switched && t > 0.6) {
      sparklesFx.fire(marqueePos, color, t);
      marqueeWave.fire(marqueePos, color, t, { flat: false });
    }
    syncPlayers(s, avatars || {}, t);
  }

  function tick(t, still = false) {
    const dt = Math.min(0.1, Math.max(0, t - lastT));
    lastT = t;
    const follow = still ? 1 : 1 - Math.exp(-8 * dt);

    marquee.tick(t, still);

    emptyPads.forEach((pad, idx) => {
      if (!pad.group.visible) return;
      pad.ringMat.emissiveIntensity = still ? 0.95 : 0.75 + Math.sin(t * 2.4 + idx * 0.9) * 0.35;
    });

    const baseScale = liveMany ? 0.86 : 1.04;
    for (const ent of entries.values()) {
      ent.holder.position.x += (ent.tx - ent.holder.position.x) * follow;
      ent.holder.position.z += (ent.tz - ent.holder.position.z) * follow;
      ent.holder.rotation.y += (ent.trot - ent.holder.rotation.y) * follow;

      const age = Math.max(0, t - ent.popAt);
      const pop = !still && age < 0.55 ? easeOutBack(clamp01(age / 0.55)) : 1;
      ent.charGroup.scale.setScalar(Math.max(0.01, pop * baseScale));
      ent.ringMat.emissiveIntensity = still ? 1.45 : 1.3 + Math.sin(t * 2.6 + ent.phase) * 0.25;
      if (ent.cone) ent.cone.material.opacity = still ? 0.08 : 0.065 + Math.sin(t * 1.9 + ent.phase) * 0.025;

      if (ent.crown.visible) {
        ent.crown.rotation.y = still ? 0 : t * 1.4 + ent.phase;
        ent.crown.position.y = ent.crownBaseY + (still ? 0 : Math.sin(t * 3.2 + ent.phase) * 0.045);
      }

      if (ent.rig) {
        let mood = 'idle', pose = 'idle';
        if (age < 2.2) {
          mood = 'happy'; pose = 'cheer';
        } else {
          const cycle = (t + ent.phase * 1.3) % 8.5;
          if (cycle < 1.8) { mood = 'happy'; pose = 'wave'; }
        }
        animateMii(ent.rig, t, { mood, pose, phase: ent.phase, still });
      } else if (ent.mystery) {
        ent.mystery.root.position.y = still ? 0 : Math.sin(t * 3.0 + ent.phase) * 0.05;
        ent.mystery.head.rotation.y = still ? 0 : Math.sin(t * 1.8 + ent.phase) * 0.25;
      }
    }

    if (!still) {
      partyFx.tick(t);
      floorWave.tick(t);
      marqueeWave.tick(t);
      sparklesFx.tick(t);
    }
  }

  return {
    update,
    tick,
    dispose() {
      for (const ent of entries.values()) {
        ent.rig?.dispose();
        ent.mystery?.dispose();
      }
      entries.clear();
      marquee.dispose();
      floorWave.dispose();
      marqueeWave.dispose();
      sparklesFx.dispose();
      disposeTree(stage);
    }
  };
}

/* ---------------------------------------------------------------- podiums & big moments */

export const podiums = () => ({});

export function party(s) {
  if (s.phase !== 'lobby') return null;
  const readyIds = (s.order || []).filter((id) => s.players?.[id]?.ready);
  if (!readyIds.length) return null;
  return { key: `ready-${readyIds.join(',')}`, delay: 0, len: 2.2 };
}

export const shot = () => 'wide';
