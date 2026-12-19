// Lobby in the 3D studio: the chosen game on a big marquee sign above center stage
// (updating live whenever the VIP picks a different mode), and the joined players standing
// right on the mirror studio floor — mystery "?" figures while making their character,
// full animated 3D Miis cheering & waving once ready, with empty glowing pads for open
// slots and the spinning golden crown above the VIP.
import {
  THREE, FONT, BODY, C,
  gloss, glow, metal, matte,
  rbox, roundedGeo, canvasTex, rr, fitText, decal, disposeTree,
  clamp01, easeOutBack
} from './kit.js';
import { confetti } from './quiz.js';
import { buildMii, animateMii, buildMysteryMii3D, buildCrown3D } from '../mii3d.js';
import { isChar, cleanChar } from '../character.js';
import { MAX_SOLO, TEAMS } from '../room.js';
import { MODES, GROUPS, MIX_GROUP_IDS, lengthOf } from '../modes.js';

const MARQUEE_Y = 4.68;
const MARQUEE_Z = -0.85;
const SW = 7.8;
const SH = 1.72;
const RIM = 0.28;

// Deepen mode colours slightly so titles stay punchy on the brightly lit white marquee card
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
  const sign = new THREE.Group();
  g.add(sign);

  const back = rbox(SW + RIM * 2, SH + RIM * 2, 0.3, 0.28, metal('#3b2a8e', { roughness: 0.42 }));
  back.position.z = -0.2;
  sign.add(back);
  sign.add(rbox(SW, SH, 0.24, 0.22, matte('#f4f1ff', { roughness: 0.7, envMapIntensity: 0.25 })));

  const faceTex = canvasTex(1800, 400);
  const face = decal(SW - 0.16, (SW - 0.16) * 400 / 1800, faceTex, { roughness: 0.4 });
  face.position.z = 0.125;
  sign.add(face);

  // Perimeter chasing bulbs (one instanced mesh, tinted to the chosen game's colour)
  const perim = [];
  const bw = SW + RIM, bh = SH + RIM, step = 0.36;
  for (let x = -bw / 2; x <= bw / 2 + 0.01; x += step) perim.push([x, bh / 2], [x, -bh / 2]);
  for (let y = -bh / 2 + step; y < bh / 2 - 0.05; y += step) perim.push([-bw / 2, y], [bw / 2, y]);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.072, 14, 10), new THREE.MeshBasicMaterial(), perim.length);
  const m4 = new THREE.Matrix4(), tmp = new THREE.Color(), bulbCol = new THREE.Color('#ff3b4f');
  perim.forEach(([x, y], i) => { bulbs.setMatrixAt(i, m4.makeTranslation(x, y, 0.02)); bulbs.setColorAt(i, bulbCol); });
  sign.add(bulbs);

  // Up to two pills sitting on the marquee's top rim (length detail + pack/mix/night chip)
  const PX = 220;
  const chips = [0, 1].map(() => {
    const grp = new THREE.Group();
    grp.position.set(0, SH / 2 + RIM, 0.12);
    sign.add(grp);
    const mat = gloss('#ffffff');
    const pill = rbox(1, 0.48, 0.2, 0.24, mat);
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
        c.fillStyle = color === C.sun ? C.paperInk : '#fff';
        fitText(c, label, w - 120, 58);
        tw = c.measureText(label).width;
        c.fillText(label, w / 2, h / 2 + 3);
      });
      ch.w = Math.max(0.95, tw / PX + 0.48);
      const f = Math.min(1, ch.w / (1200 / PX));
      ch.d.scale.x = f;
      ch.tex.repeat.x = f;
      ch.tex.offset.x = (1 - f) / 2;
      ch.pill.geometry.dispose();
      ch.pill.geometry = roundedGeo(ch.w, 0.48, 0.2, 0.24);
      ch.mat.color.set(color);
    });
    if (list.length < 2) { chips[0].grp.position.x = 0; return; }
    const gap = 0.24, total = chips[0].w + gap + chips[1].w;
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
    if (faceSig !== st.faceSig) {
      if (st.faceSig) st.popAt = t;
      else st.popAt = t;
      st.faceSig = faceSig;
      const titleCol = legibleColor(mode.color);
      faceTex.redraw((c, w, h) => {
        // Rounded game icon tile on the left
        const tileSz = 260, tileX = 76, tileY = (h - tileSz) / 2;
        c.fillStyle = mode.color;
        rr(c, tileX, tileY, tileSz, tileSz, 58);
        c.fill();
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = `155px ${FONT}`;
        c.fillText(mode.icon, tileX + tileSz / 2, tileY + tileSz / 2 + 12);

        // Mode title & tagline to the right
        const tx = tileX + tileSz + 60;
        const maxW = w - tx - 70;
        c.textAlign = 'left';
        c.fillStyle = titleCol;
        fitText(c, mode.name, maxW, 132);
        c.fillText(mode.name, tx, h * 0.37);

        c.fillStyle = C.paperInk;
        fitText(c, mode.tagline, maxW, 64, BODY, '800');
        c.fillText(mode.tagline, tx, h * 0.72);
      });
    }

    const chipList = [[`${len.label}${len.detail ? ` · ${len.detail}` : ''}`, mode.color]];
    if (mode.needsPack) {
      chipList.push([`✍️ ${packN} secret question${packN === 1 ? '' : 's'}`, C.sun]);
    } else if (mixGroups.length) {
      chipList.push([`${mixGroups.map((gr) => gr.icon).join(' ')} Custom mix`, C.sun]);
    } else if ((s.night?.games || 0) > 0) {
      chipList.push([`🌙 Game #${s.night.games + 1} tonight`, C.sun]);
    }
    setChips(chipList);
  }

  function tick(t, still = false) {
    const k = clamp01((t - st.popAt) / 0.45);
    const sc = still ? 1 : easeOutBack(k);
    sign.scale.setScalar(Math.max(0.001, sc));
    sign.position.y = still ? 0 : Math.sin(t * 1.4) * 0.04;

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

/* ---------------------------------------------------------------- the screen */

export function buildScreen(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const marquee = buildMarquee();
  marquee.group.position.set(0, MARQUEE_Y, MARQUEE_Z);
  root.add(marquee.group);

  // Stage group holding the 4 empty waiting floor pads and all joined 3D players
  const stage = new THREE.Group();
  root.add(stage);

  const soloSpots = computeSpots(MAX_SOLO, false);
  const emptyPads = soloSpots.map((sp) => {
    const pad = new THREE.Group();
    pad.position.set(sp.x, 0.032, sp.z);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.035, 10, 40),
      glow('#8b7cf0', 1.1)
    );
    ring.rotation.x = Math.PI / 2;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 32),
      new THREE.MeshBasicMaterial({ color: '#c4b8ff', transparent: true, opacity: 0.16, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = -0.004;
    pad.add(ring, disc);
    stage.add(pad);
    return pad;
  });

  const partyFx = confetti(scene);
  const entries = new Map(); // pid -> { holder, ringMat, crown, rig, mystery, key, ready, popAt, phase, crownBaseY, tx, tz, trot }
  const burstPos = new THREE.Vector3();
  let liveMany = false;
  let lastT = 0;

  function syncPlayers(s, avatars, t) {
    const order = s.order || [];
    const many = order.length > MAX_SOLO;
    liveMany = many;

    emptyPads.forEach((pad, idx) => {
      pad.visible = !many && idx >= order.length;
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
        holder.position.set(sp.x, 0.032, sp.z);
        holder.rotation.y = sp.rot;

        const ringMat = glow(ringCol, 1.35);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.04, 10, 40), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.01;
        holder.add(ring);

        const disc = new THREE.Mesh(
          new THREE.CircleGeometry(0.44, 28),
          new THREE.MeshBasicMaterial({ color: '#140838', transparent: true, opacity: 0.35, depthWrite: false })
        );
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.003;
        holder.add(disc);

        const crown = buildCrown3D(THREE);
        crown.position.y = 2.48;
        crown.visible = false;
        holder.add(crown);

        stage.add(holder);
        ent = {
          id: pid,
          holder,
          ringMat,
          crown,
          rig: null,
          mystery: null,
          key: '',
          ready: false,
          popAt: t,
          phase: (idx * 1.9 + (p.name?.length || 1) * 0.73) % 7,
          crownBaseY: 2.48,
          tx: sp.x,
          tz: sp.z,
          trot: sp.rot
        };
        entries.set(pid, ent);
      }

      ent.tx = sp.x;
      ent.tz = sp.z;
      ent.trot = sp.rot;
      ent.ringMat.emissive.set(ringCol);
      ent.crown.visible = isVip;

      if (ent.key !== key) {
        const wasReady = ent.ready;
        if (ent.rig) { ent.holder.remove(ent.rig.root); ent.rig.dispose(); ent.rig = null; }
        if (ent.mystery) { ent.holder.remove(ent.mystery.root); ent.mystery.dispose(); ent.mystery = null; }

        if (isReady && clean) {
          ent.rig = buildMii(THREE, clean, { mood: 'happy', pose: 'cheer', finish: 'studio' });
          ent.rig.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
          ent.holder.add(ent.rig.root);
          const tall = [3, 4, 7, 9].includes(clean.ht) || [2, 5, 6, 7].includes(clean.ex);
          ent.crownBaseY = tall ? 2.64 : 2.42;
          ent.crown.position.y = ent.crownBaseY;
          ent.popAt = t;
          // Burst confetti above a player who just finished making their character
          if (!wasReady && t > 0.6) {
            burstPos.set(sp.x, 2.0, sp.z);
            partyFx.fire(burstPos, t);
          }
        } else {
          ent.mystery = buildMysteryMii3D(THREE, p.color || '#8c7ae6');
          ent.holder.add(ent.mystery.root);
          ent.crownBaseY = 2.44;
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
    marquee.update(s, t);
    syncPlayers(s, avatars || {}, t);
  }

  function tick(t, still = false) {
    const dt = Math.min(0.1, Math.max(0, t - lastT));
    lastT = t;
    const follow = still ? 1 : 1 - Math.exp(-8 * dt);

    marquee.tick(t, still);

    emptyPads.forEach((pad, idx) => {
      if (!pad.visible) return;
      const sc = still ? 1 : 1 + Math.sin(t * 2.2 + idx * 0.9) * 0.045;
      pad.scale.set(sc, 1, sc);
    });

    const baseScale = liveMany ? 0.86 : 1.04;
    for (const ent of entries.values()) {
      ent.holder.position.x += (ent.tx - ent.holder.position.x) * follow;
      ent.holder.position.z += (ent.tz - ent.holder.position.z) * follow;
      ent.holder.rotation.y += (ent.trot - ent.holder.rotation.y) * follow;

      const age = Math.max(0, t - ent.popAt);
      const pop = !still && age < 0.55 ? easeOutBack(clamp01(age / 0.55)) : 1;
      ent.holder.scale.setScalar(Math.max(0.01, pop * baseScale));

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
        ent.mystery.root.position.y = still ? 0 : Math.sin(t * 3.0 + ent.phase) * 0.06;
        ent.mystery.head.rotation.y = still ? 0 : Math.sin(t * 1.8 + ent.phase) * 0.25;
      }
    }

    if (!still) partyFx.tick(t);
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
      disposeTree(stage);
    }
  };
}

/* ---------------------------------------------------------------- podiums & big moments */

// Lobby uses full-body characters on the mirror floor instead of contestant podiums.
export const podiums = () => ({});

export function party(s) {
  if (s.phase !== 'lobby') return null;
  const readyIds = (s.order || []).filter((id) => s.players?.[id]?.ready);
  if (!readyIds.length) return null;
  return { key: `ready-${readyIds.join(',')}`, delay: 0, len: 2.2 };
}

export const shot = () => 'wide';
