// The booth stage: one big screen in the middle, every player (or team) in a light-up booth in
// their own colour beside it, and Lewis centre stage. Everything is made from the same toy kit
// (kit.js: paint, TOY, limb), so the models match.
//   new BoothStage(container, game, opts), then update(s, avatars, extra, since), setNow(now),
//   play(game): the same stage and booths with another game's big screen, dispose().
//   A game brings { screen(w, h) → { group, update, tick, emote? } (screen.js), podiums(s, ctx): each
//   booth's { lit, out, status, crown, pie?, stars?, act?: [face, pose], count?: score counts up from 0 },
//   party(s, ctx): big moments, spotlight?(s, ctx): dim the rest ('roam': and keep the camera still),
//   cast?(s, avatars, extra, ctx): who stands where, when it isn't simply the players or teams,
//   step?(s, ctx): a key; when it changes on its own (a timed reveal) the booths are asked again,
//   acts?(s, ctx): [{ key, who, e }] emotes the characters do by themselves, once per key }.
//   ctx: { since: seconds since the phase began (999: joined halfway), age: same, but 999 with
//     reduced motion (skips slow reveals), still: reduced motion, now: game clock, extra, avatars, drawings: see setDrawings() }
//   Props on the big screen also get snap(), boothAt(id) and onPhoto() (the camera's click).
//   emote(from, e): that player's character acts it out (emoter.js); false if they aren't on stage.
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildCrown3D } from '../mii3d.js';
import { isChar } from '../character.js';
import { THREE, TOY, FONT, BODY, C, paint, limb, rbox, canvasTex, rr, fitText, bulbChain, disposeTree, confetti, clamp01, easeOutBack, easeOutCubic } from './kit.js';
import { charsOf, faceOf, playersCast, toyMii, mysteryMii } from './characters.js';
import { buildLewis } from './lewis.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const flat = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
const SCREEN = { w: 9.2, h: 5.2, y: 5.3 };
const BOOTH = { w: 2.75, h: 3.05 };
// Where each member of a team of 1–4 stands: [x, up, z, size]. Three or more: two rows.
const SEATS = [
  [[0, 0, -0.02, 1.18]],
  [[-0.58, 0, -0.02, 0.94], [0.58, 0, -0.02, 0.94]],
  [[-0.62, 0, 0.04, 0.8], [0.62, 0, 0.04, 0.8], [0, 0.62, -0.3, 0.8]],
  [[-0.36, 0, 0.04, 0.76], [0.74, 0, 0.04, 0.76], [-0.78, 0.66, -0.3, 0.76], [0.26, 0.66, -0.3, 0.76]]
];
const CAM = { pos: V(0, 4.5, 20.2), look: V(0, 4.15, 0), fov: 28 };

/* ---------- models ---------- */

/** A rounded frame around a w × h opening. */
function frame(w, h, t, depth, r, mat) {
  const path = (P, a, b, q) => {
    const x = a / 2, y = b / 2, p = new P();
    p.moveTo(-x + q, -y); p.lineTo(x - q, -y); p.absarc(x - q, -y + q, q, -Math.PI / 2, 0);
    p.lineTo(x, y - q); p.absarc(x - q, y - q, q, 0, Math.PI / 2);
    p.lineTo(-x + q, y); p.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI);
    p.lineTo(-x, -y + q); p.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5);
    return p;
  };
  const s = path(THREE.Shape, w + t * 2, h + t * 2, r + t);
  s.holes.push(path(THREE.Path, w, h, r));
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 16 });
  geo.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** A colour dark enough to read on the cream score plate. */
function inkOf(color) {
  const c = new THREE.Color(color), hsl = {};
  c.getHSL(hsl, THREE.SRGBColorSpace);
  const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  return `#${c.setHSL(hsl.h, hsl.s, hsl.l * (lum > 0.4 ? 0.62 : lum > 0.2 ? 0.74 : 0.86), THREE.SRGBColorSpace).getHexString()}`;
}

/** Wedge Rush: the pie on the booth's corner. Slices light up in their colour as they are won. */
function pieDisc() {
  const group = new THREE.Group(), R0 = 0.36;
  const disc = (r, d, color) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 48), paint(color)); m.rotation.x = Math.PI / 2; m.castShadow = true; return m; };
  group.add(disc(R0 + 0.1, 0.16, TOY.gold), disc(R0 + 0.035, 0.2, TOY.cream));
  group.visible = false;
  let slices = [], sig = '';
  return {
    group,
    set(list, t) {
      group.visible = !!list;
      if (!list) return;
      const s = list.map((x) => x.color).join();
      if (s !== sig) {
        sig = s;
        for (const x of slices) { group.remove(x.m); x.m.geometry.dispose(); x.m.material.dispose(); }
        const th = Math.PI * 2 / list.length;
        slices = list.map((x, i) => { // from the top, clockwise, like the wheel
          const m = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, 0.1, 12, 1, false, i * th + 0.05, th - 0.1), paint('#cbbcf2'));
          m.rotation.x = -Math.PI / 2;
          m.position.z = 0.1;
          group.add(m);
          return { m, on: null, at: -99 };
        });
      }
      list.forEach((x, i) => {
        const sl = slices[i];
        if (sl.on === x.on) return;
        sl.at = sl.on === null ? -99 : t; // it only pops when won while we watch
        sl.on = x.on;
        sl.m.material.color.set(x.on ? x.color : '#cbbcf2');
      });
    },
    tick(t, still) {
      if (!group.visible) return;
      for (const sl of slices) {
        const k = still ? 1 : clamp01((t - sl.at) / 0.7);
        sl.m.position.z = (sl.on ? 0.14 : 0.08) + Math.sin(Math.PI * k) * 0.3;
        sl.m.scale.x = sl.m.scale.z = 1 + Math.sin(Math.PI * k) * 0.35;
      }
    }
  };
}

/** Showdown's final: stars on the booth's roof, filled in as they are won. */
function starRow() {
  const group = new THREE.Group(), shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.145 : 0.3, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4 });
  geo.translate(0, 0, -0.05);
  group.visible = false;
  let list = [];
  return {
    group,
    set(v, t) {
      group.visible = !!v;
      if (!v) return;
      while (list.length < v.max) {
        const m = new THREE.Mesh(geo, paint('#8a76dc'));
        m.castShadow = true;
        group.add(m);
        list.push({ m, on: null, at: -99 });
      }
      list.forEach((x, i) => {
        x.m.position.x = (i - (list.length - 1) / 2) * 0.78;
        const on = i < v.n;
        if (x.on === on) return;
        x.at = x.on === null ? -99 : t;
        x.on = on;
        x.m.material.color.set(on ? '#ffd23f' : '#8a76dc');
      });
    },
    tick(t, still) {
      if (!group.visible) return;
      for (const x of list) {
        const k = still ? 1 : clamp01((t - x.at) / 0.9);
        x.m.scale.setScalar((x.on ? 1 : 0.8) + Math.sin(Math.PI * k) * 0.6);
        x.m.rotation.y = easeOutCubic(k) * Math.PI * 2;
      }
    }
  };
}

/** A booth full of tears: rises to level (0–1) of the space above the counter. With a rubber duck. */
function water(w, h) {
  const group = new THREE.Group(), floor = -h / 2 + 0.84, D = 1.2;
  const deep = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 1, D), paint('#2f9bff', { transparent: true, opacity: 0.5, depthWrite: false }));
  const top = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.07, D + 0.02), paint('#c4ecff', { transparent: true, opacity: 0.85 }));
  deep.renderOrder = 5; top.renderOrder = 6;
  const duck = new THREE.Group(), yellow = paint('#ffd23f'), part = (r, x, y, z, mat, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; duck.add(m); };
  part(0.17, 0, 0.09, 0, yellow, 1.25, 0.8, 0.95); part(0.12, 0.13, 0.27, 0, yellow); part(0.06, 0.26, 0.25, 0, paint('#ff7a1a'), 1.2, 0.5, 1);
  part(0.07, -0.21, 0.15, 0, yellow, 1, 0.8, 0.8);
  part(0.022, 0.18, 0.31, 0.1, paint(TOY.ink));
  group.add(deep, top, duck);
  group.position.z = 0.02;
  group.visible = false;
  return {
    group,
    tick(level, t) {
      group.visible = level > 0.01;
      if (!group.visible) return;
      const y = level * 1.05, tilt = Math.sin(t * 3.4) * 0.05 * level;
      deep.scale.y = y; deep.position.y = floor + y / 2;
      top.position.y = floor + y; top.rotation.z = tilt;
      const x = Math.sin(t * 1.3) * (w / 2 - 0.45);
      duck.position.set(x, floor + y + x * tilt + 0.02 + Math.sin(t * 5) * 0.03, 0.42);
      duck.rotation.set(0, Math.cos(t * 1.3) > 0 ? 0.35 : Math.PI - 0.35, Math.sin(t * 4.1) * 0.16);
      duck.scale.setScalar(Math.min(1, level * 3) * 1.15);
    }
  };
}

function booth(onEmote) {
  const { w, h } = BOOTH, g = new THREE.Group();
  const glowTex = canvasTex(256, 256, (x) => {
    const q = x.createRadialGradient(128, 116, 10, 128, 130, 190);
    q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#8a86a8');
    x.fillStyle = q; x.fillRect(0, 0, 256, 256);
  });
  const glowMat = flat({ map: glowTex });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowMat);
  back.position.z = -0.62;
  const trim = frame(w, h, 0.07, 0.06, 0.34, paint(TOY.gold));
  trim.position.z = 0.67;
  const frontMat = paint('#ffffff');
  const front = rbox(w, 0.86, 0.3, 0.14, frontMat);
  front.position.set(0, -h / 2 + 0.43, 0.56);
  g.add(back, frame(w, h, 0.17, 1.2, 0.34, paint(TOY.set)), trim, front);

  const PW = w - 0.26, PH = 0.68, plateTex = canvasTex(1024, Math.round(1024 * PH / PW));
  const plateMat = flat({ map: plateTex, transparent: true });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), plateMat);
  plate.position.set(0, -h / 2 + 0.43, 0.73);
  g.add(plate);

  // The leader's crown sits at a jaunty angle on the booth's top corner (never on a hat)
  const crown = buildCrown3D(THREE);
  crown.scale.setScalar(1.15);
  crown.position.set(0, h / 2 + 0.02, 0.62);
  crown.rotation.x = 0.12;
  crown.visible = false;
  g.add(crown);

  const popTex = canvasTex(512, 200);
  const pop = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.98), flat({ map: popTex, transparent: true, depthTest: false }));
  pop.renderOrder = 10;
  pop.visible = false;
  g.add(pop);

  // An open spot: a chunky plus where a player will stand
  const plus = new THREE.Group(), plusMat = paint('#cfc4ff');
  plus.add(rbox(0.95, 0.28, 0.2, 0.1, plusMat), rbox(0.28, 0.95, 0.2, 0.1, plusMat));
  plus.position.set(0, 0.45, 0);
  plus.visible = false;
  g.add(plus);

  const pie = pieDisc(), stars = starRow();
  pie.group.position.set(0, h / 2 - 0.2, 0.86);
  stars.group.position.set(0, h / 2 + 0.12, 0.72);
  const tears = water(w, h);
  g.add(pie.group, stars.group, tears.group);

  const st = { color: '', ink: '', name: '', status: '', score: undefined, shown: 0, from: 0, at: -99, popAt: -99, mood: 'idle', key: '', rigs: [], lit: false, crown: false, out: false, glow: 1, phase: Math.random() * 10, relaxed: false, empty: false, who: [], cheerAt: -99, act: null, crownAt: -99 };
  const base = new THREE.Color();

  function drawPlate() {
    plateTex.redraw((x, W, H) => {
      x.fillStyle = TOY.cream; rr(x, 0, 0, W, H, 54); x.fill();
      x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = TOY.ink;
      const two = !!st.status;
      if (st.score === null) { // no score (the lobby): name and status in the middle
        x.textAlign = 'center';
        fitText(x, st.name, W - 88, two ? 116 : 130);
        x.fillText(st.name, W / 2, H * (two ? 0.34 : 0.53));
        if (two) { x.fillStyle = '#6a56b8'; fitText(x, st.status, W - 88, 84, BODY, '900'); x.fillText(st.status, W / 2, H * 0.76); }
        return;
      }
      const lw = W * 0.58;
      fitText(x, st.name, lw, two ? 100 : 124);
      x.fillText(st.name, 44, H * (two ? 0.33 : 0.53));
      if (two) {
        x.fillStyle = '#6a56b8';
        fitText(x, st.status, lw, 88, BODY, '900');
        x.fillText(st.status, 44, H * 0.74);
      }
      x.textAlign = 'right'; x.fillStyle = st.ink;
      const v = String(Math.round(st.shown));
      fitText(x, v, W * 0.32, 168);
      x.fillText(v, W - 40, H * 0.54);
    });
  }

  function setChars(chars, side) {
    const key = JSON.stringify(chars) + side;
    if (key === st.key) return;
    st.key = key;
    for (const r of st.rigs) { g.remove(r.holder); r.dispose(); }
    const n = chars.length;
    st.rigs = chars.map((c, i) => {
      const [x, up, z, k] = SEATS[n - 1][i];
      const r = c.mystery ? mysteryMii(c.mystery) : toyMii(c, { side, rise: 0.95 / k, onStart: onEmote });
      // Tall hats and hair: shrink the character until it fits under the roof
      r.tick(0, 'idle', 'idle', 0, true);
      const tall = new THREE.Box3().setFromObject(r.holder).max.y - 0.7;
      const s = Math.min(k, (h - 1.03 - up) / tall);
      r.holder.scale.setScalar(s);
      r.holder.position.set(x * -side, -h / 2 + 0.955 + up - 0.7 * s, z);
      g.add(r.holder);
      return r;
    });
  }

  return {
    group: g,
    /** Somebody else moves in: no score to count on from. */
    reset() { Object.assign(st, { score: undefined, name: '', popAt: -99, cheerAt: -99, crownAt: -99 }); },
    /** Player who (one of this booth's people) acts out e. */
    emote(who, e, t) { return st.rigs[st.who.indexOf(who)]?.emotes?.play(e, t) || false; },
    update(unit, chars, who, mood, { lit = false, status = '', crown: lead = false, out = false, pie: slices = null, stars: won = null, relaxed = false, empty = false, act = null, count = false, hold = false }, t) {
      if (unit.color !== st.color) {
        st.color = unit.color || '#ffffff'; st.ink = inkOf(st.color);
        base.set(st.color); frontMat.color.set(st.color); st.name = '';
      }
      const side = g.position.x < 0 ? 1 : -1; // the corner nearest the screen
      setChars(charsOf(chars), side);
      st.who = who;
      pie.group.position.x = side * -(w / 2 - 0.24); // the other corner
      pie.set(slices, t);
      stars.group.position.x = side * -0.2; // clear of the crown
      stars.set(won, t);
      crown.position.x = side * (w / 2 - 0.08);
      crown.rotation.z = side * -0.42;
      Object.assign(st, { lit, out, relaxed, empty, act, mood: mood || 'idle' });
      plus.visible = empty;
      if (lead !== st.crown && !hold) { st.crown = lead; crown.visible = lead; st.crownAt = t; }
      const score = hold && typeof st.score === 'number' ? st.score : unit.score === null ? null : unit.score || 0; // hold: the reveal is still going
      let redraw = false;
      if (score !== st.score && score && count) { Object.assign(st, { from: 0, shown: 0, score, at: t }); redraw = true; }
      else if (score !== st.score && (score === null || typeof st.score !== 'number')) { st.score = st.shown = score; redraw = true; }
      else if (score !== st.score) {
        const d = score - st.score;
        Object.assign(st, { from: st.shown, score, at: t, popAt: t });
        popTex.redraw((x, W, H) => {
          x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
          x.font = `150px ${FONT}`; x.lineWidth = 22; x.strokeStyle = '#1a0b45';
          const txt = (d > 0 ? '+' : '−') + Math.abs(d);
          x.strokeText(txt, W / 2, H / 2 + 6);
          x.fillStyle = d > 0 ? C.sun : '#ff8a96';
          x.fillText(txt, W / 2, H / 2 + 6);
        });
      }
      if (unit.name !== st.name || status !== st.status) { st.name = unit.name || ''; st.status = status; redraw = true; }
      if (redraw) drawPlate();
    },
    /** dark: 0 (studio lights on) … 1 (only the lit booth stays bright). */
    tick(t, dt, dark, still) {
      if (st.score !== null && st.shown !== st.score) {
        const k = clamp01((t - st.at) / 0.9);
        st.shown = k >= 1 ? st.score : st.from + (st.score - st.from) * easeOutCubic(k);
        drawPlate();
      }
      const to = st.lit ? 1.12 + (still ? 0 : Math.sin(t * 4) * 0.12) : (st.empty ? 0.5 : st.out ? 0.4 : 1) * (1 - 0.72 * dark);
      st.glow += (to - st.glow) * Math.min(1, dt * 8);
      glowMat.color.copy(base).multiplyScalar(st.glow);
      plateMat.color.setScalar(st.empty ? 0.86 : Math.min(1, 0.3 + 0.7 * st.glow));
      if (st.empty) plus.scale.setScalar(still ? 1 : 1 + Math.sin(t * 2.4 + st.phase) * 0.07);
      pie.tick(t, still);
      stars.tick(t, still);
      const fall = still ? 1 : clamp01((t - st.crownAt) / 0.8); // the crown drops onto the roof and bounces
      crown.position.y = h / 2 + 0.02 + Math.abs(Math.cos(fall * Math.PI * 2.5)) * (1 - fall) ** 2 * 1.7;
      const p = (t - st.popAt) / 2.6;
      pop.visible = p >= 0 && p < 1;
      if (pop.visible) {
        pop.position.set(0, h / 2 - 0.3 + p * 0.35, 1.3); // over the roof, clear of the face
        pop.material.opacity = p < 0.75 ? 1 : (1 - p) * 4;
        pop.scale.setScalar(still ? 1 : easeOutBack(clamp01(p / 0.14)));
      }
      const [face, cheer] = st.act || faceOf(st.mood);
      const party = t - st.cheerAt < 2.4;
      st.rigs.forEach((r, i) => {
        const wave = !st.act && ((st.lit && dark > 0.4) || (st.relaxed && (t + st.phase * 1.3 + i * 2.9) % 9 < 1.8)); // in the lobby: a wave now and then
        r.tick(t, party || wave ? 'happy' : face, party ? 'cheer' : cheer !== 'idle' ? cheer : wave ? 'wave' : 'idle', st.phase + i * 1.7, still);
      });
      // Emotes spill over: the booth rattles, or fills with tears
      const most = (k) => st.rigs.reduce((n, r) => Math.max(n, r.emotes?.[k] || 0), 0), shake = most('shake');
      g.rotation.z = shake ? Math.sin(t * 67) * 0.022 * shake : 0;
      tears.tick(most('flood'), t);
    },
    cheer(t) { st.cheerAt = t; },
    dispose() { for (const r of st.rigs) r.dispose(); disposeTree(g); }
  };
}

/** Evenly spaced points round a w × h rounded rectangle, clockwise, with one exactly on each corner. */
function roundPath(w, h, r, step) {
  const a = w / 2 - r, b = h / 2 - r, arc = Math.PI * r / 2;
  const top = 2 * a + arc, side = 2 * b + arc; // from corner to corner
  const ns = Math.round(side / step);
  let nt = Math.round(top / step);
  while ((nt + ns) % 3) nt++; // the chase lights every third bulb: make it close up
  // Half the outline, from the middle of the top left corner to the middle of the bottom right one
  const at = (d) => {
    const bend = (q, cx, cy) => [cx + Math.sin(q) * r, cy + Math.cos(q) * r];
    if (d < arc / 2) return bend(d / r - Math.PI / 4, -a, b);
    if (d < arc / 2 + 2 * a) return [d - arc / 2 - a, h / 2];
    if (d < top + arc / 2) return bend((d - arc / 2 - 2 * a) / r, a, b);
    if (d < top + arc / 2 + 2 * b) return [w / 2, b - (d - top - arc / 2)];
    return bend(Math.PI / 2 + (d - top - arc / 2 - 2 * b) / r, a, -b);
  };
  const half = [];
  for (let i = 0; i < nt; i++) half.push(at(i * top / nt));
  for (let i = 0; i < ns; i++) half.push(at(top + i * side / ns));
  return [...half, ...half.map(([x, y]) => [-x, -y])];
}

/** The screen's frame with its bulbs; the game's own screen goes in the opening. */
function screenFrame({ w, h }) {
  const g = new THREE.Group();
  const trim = frame(w - 0.12, h - 0.12, 0.07, 0.1, 0.16, paint(TOY.gold));
  trim.position.z = 0.2;
  // Down the middle of the violet band, round its corners too (0.24 outside the screen, same curve)
  const pts = roundPath(w + 0.48, h + 0.48, 0.45, 0.5).map(([x, y]) => V(x, y, 0.24));
  const bulbs = bulbChain(pts, { size: 0.085, colors: ['#ffe2a0'], on: 1.3, off: 0.62, every: 3, speed: 3 });
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat({ color: TOY.screen })); // while a new page folds open
  dark.position.z = -0.03;
  g.add(dark, frame(w - 0.1, h - 0.1, 0.42, 0.3, 0.16, paint(TOY.set)), trim, bulbs);
  return { group: g, bulbs };
}

/** Slowly turning sunburst behind it all, floor, and Lewis's round stage. */
function backdrop(scene) {
  const rays = new THREE.Mesh(new THREE.CircleGeometry(20, 64), flat({
    map: canvasTex(1024, 1024, (x, W) => {
      x.fillStyle = '#2c1582'; x.fillRect(0, 0, W, W);
      x.fillStyle = '#3b1f9f';
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; x.beginPath(); x.moveTo(W / 2, W / 2); x.arc(W / 2, W / 2, W, a, a + Math.PI / 18); x.fill(); }
    })
  }));
  rays.position.set(0, 4.8, -6);
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), flat({
    transparent: true, depthWrite: false,
    map: canvasTex(1024, 614, (x, W, H) => {
      const q = x.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.5);
      q.addColorStop(0, 'rgba(255,90,170,0.3)'); q.addColorStop(0.45, 'rgba(60,20,140,0.12)'); q.addColorStop(1, 'rgba(14,4,50,0.88)');
      x.fillStyle = q; x.fillRect(0, 0, W, H);
    })
  }));
  haze.position.set(0, 4.8, -5.9);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 24), paint('#2a1480', { roughness: 0.32 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.5, 4);
  floor.receiveShadow = true;
  const cyl = (a, b, h, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 64), mat); m.position.set(0, y, 2.1); m.castShadow = m.receiveShadow = true; return m; };
  scene.add(rays, haze, floor,
    cyl(3.3, 3.4, 0.3, -0.35, paint(TOY.set)), cyl(3.44, 3.44, 0.08, -0.2, paint(TOY.gold)),
    cyl(3.24, 3.24, 0.02, -0.155, paint('#5a3bd6')), cyl(1.05, 1, 0.5, 0.05, paint(TOY.set)), cyl(1.16, 1.16, 0.15, 0.33, paint(TOY.gold)), cyl(1.04, 1.04, 0.02, 0.4, paint('#5a3bd6')));
  return (t, bright) => { rays.rotation.z = t * 0.012; rays.material.color.setScalar(bright); haze.material.opacity = 0.75 + 0.25 * bright; };
}

/* ---------- the stage ---------- */

/** Where the booths go for 1–4 players or teams: left column first, then right. */
function places(n) {
  const X = 6.75, top = 5.75, low = 2.1, mid = 3.95;
  if (n <= 1) return [[-X, mid]];
  if (n === 2) return [[-X, mid], [X, mid]];
  if (n === 3) return [[-X, top], [-X, low], [X, mid]];
  return [[-X, top], [-X, low], [X, top], [X, low]];
}

export class BoothStage {
  constructor(container, game, { onSlow = () => {}, onAnchor = () => {}, voice = () => ({}), onEmote = () => {}, onPhoto = () => {}, force = false } = {}) {
    Object.assign(this, { container, opts: { onSlow, onAnchor, onEmote, onPhoto, voice, force } });
    this.gentle = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.booths = new Map();
    this.snapper = (...a) => this.snap(...a);
    this.boothAt = (id) => this.booths.get(id)?.group.position;
    this.ids = [];
    this.state = null;
    this.phaseT = -Infinity;  // when the phase began, on the stage's clock
    this.acted = new Set();   // emotes the characters did by themselves
    this.dark = 0;
    this.shift = 0;    // one player: the picture moves over so screen and booth sit in the middle
    this.lean = 0;     // the camera leans towards whoever is on the spot
    this.moment = { from: 0, until: 0 };
    this.greeted = new Set(); // players whose arrival was celebrated
    this.perf = { sum: 0, frames: 0, last: 0, strikes: 0 };
    this.anchor = {};
    this.quality = 'high';
    this.t0 = performance.now();
    this.lastT = 0;
    this.v = V(0, 0, 0);

    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; // keeps brand colours true
    r.toneMappingExposure = 1.04;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.domElement.style.display = 'block';
    container.appendChild(r.domElement);

    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#1a0b52');
    const pmrem = new THREE.PMREMGenerator(r), room = new RoomEnvironment();
    this.env = pmrem.fromScene(room, 0.04).texture;
    pmrem.dispose(); room.dispose?.();
    scene.environment = this.env;
    this.camera = new THREE.PerspectiveCamera(CAM.fov, 16 / 9, 0.5, 80);

    this.hemi = new THREE.HemisphereLight('#f3edff', '#5a35d0', 1.25);
    this.key = new THREE.DirectionalLight('#fff1da', 2.1);
    this.key.position.set(-4, 11, 13);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    Object.assign(this.key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 50 });
    Object.assign(this.key.shadow, { radius: 5, bias: -0.0004, normalBias: 0.03 });
    this.rim = new THREE.DirectionalLight('#ff7cc4', 1.5);
    this.rim.position.set(6, 7, -7);
    this.spot = new THREE.SpotLight('#fff0d8', 0, 0, 0.2, 0.7, 0);
    scene.add(this.hemi, this.key, this.rim, this.spot, this.spot.target);

    this.bg = backdrop(scene);
    this.frame3 = screenFrame(SCREEN);
    this.frame3.group.position.set(0, SCREEN.y, -0.6);
    scene.add(this.frame3.group);
    this.lewis = buildLewis();
    this.lewis.group.position.set(0, 0.41, 2.1);
    this.lewis.group.scale.setScalar(0.94);
    scene.add(this.lewis.group);
    this.confetti = confetti(scene);
    this.play(game);

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    r.setAnimationLoop(() => this.frame());
    if (import.meta.env?.DEV) window.__studio = this; // for test scripts
  }

  /** Another game takes over the stage: its big screen folds open, everyone stays where they are. */
  play(game) {
    if (game === this.game) return;
    if (this.screen) { this.frame3.group.remove(this.screen.group); disposeTree(this.screen.group); this.openAt = this.time(); }
    this.game = game;
    this.partyKey = this.stepKey = undefined;
    this.moment.again = 0;
    this.screen = game.screen(SCREEN.w, SCREEN.h);
    this.frame3.group.add(this.screen.group);
  }

  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    const pr = this.pixelRatio || Math.min(2, devicePixelRatio || 1);
    this.renderer.setPixelRatio(this.quality === 'high' ? pr : Math.min(1, pr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  setPixelRatio(pr) { this.pixelRatio = Math.min(2, pr); this.resize(); }
  /** The game clock (ms), from the page's ticking clock. */
  /** What players draw on their phones, live from the room: { key: its path there, value } */
  setDrawings(d) { this.drawings = d; }
  setNow(now) { this.now = now; this.nowAt = performance.now(); }
  time() { return (performance.now() - this.t0) / 1000; }
  /** The game clock, moved on smoothly between the page's ticks (frozen while paused). */
  clock() {
    if (this.state?.pausedAt || !this.nowAt) return this.now || 0;
    return this.now + Math.min(1000, performance.now() - this.nowAt);
  }

  /**
   * The game changed: s is the room state (a plain copy), avatars from liveAvatars(), extra: page facts
   * a game asked for, since: performance.now() when this phase began (null: we joined halfway).
   */
  update(s, avatars, extra, since = null) {
    Object.assign(this, { state: s, avatars: avatars || {}, extra });
    if (since !== this.since) { this.since = since; this.phaseT = since === null ? -Infinity : this.time() - (performance.now() - since) / 1000; }
    if (s) this.refresh();
  }

  ctx() {
    const since = Math.min(999, this.time() - this.phaseT), still = this.gentle;
    return { snap: this.snapper, boothAt: this.boothAt, onPhoto: this.opts.onPhoto, t: this.time(), phaseT: this.phaseT, now: this.clock(), extra: this.extra, drawings: this.drawings, avatars: this.avatars, since, age: still ? 999 : since, still };
  }

  /** Booths, lights and big moments, for the state as it is at this moment. */
  refresh() {
    const s = this.state, t = this.time(), ctx = this.ctx();
    this.stepKey = this.game.step?.(s, ctx);
    const cast = (this.game.cast || playersCast)(s, this.avatars, this.extra, ctx);
    this.layout(cast.map((c) => c.id));
    const rules = this.game.podiums?.(s, ctx) || {};
    const lit = [];
    for (const { id, unit, chars, who, mood, ready = [], opts } of cast) {
      const b = this.booths.get(id), rule = opts || rules[id] || {};
      if (!b) continue;
      if (rule.lit) lit.push(b);
      b.update(unit, chars.map((c) => (isChar(c) ? { ...c, mood: undefined } : c)), who || [], mood, rule, t);
      // The lobby: somebody's character is ready
      for (const p of ready) {
        if (this.greeted.has(p)) continue;
        this.greeted.add(p);
        if (t < 1) continue;
        b.cheer(t);
        this.celebrate(b, t, 2.2);
      }
    }
    this.lit = lit[0] || null;
    const spot = this.game.spotlight?.(s, ctx);
    this.onSpot = !!spot && !!this.lit;
    this.roam = spot === 'roam';
    for (const { key, who, e } of this.game.acts?.(s, ctx) || []) {
      if (!this.acted.has(key)) { this.acted.add(key); this.emote(who, e); }
    }
    const p = this.game.party(s, ctx);
    if (p && p.key !== this.partyKey) this.celebrate(lit.length === 1 ? lit[0] : null, t + (p.delay || 0), p.len, p.again);
    this.partyKey = p?.key;
  }

  /** Bulbs flash and confetti flies: from a booth, or in front of the screen. again: seconds between more bursts. */
  celebrate(b, from, len, again = 0) {
    this.moment = { from, until: from + len, again, next: from + again, at: b ? b.group.position.clone().add(V(0, 0, 1.4)) : V(0, 5, 1) };
    if (!this.gentle) this.confetti.fire(this.moment.at, from);
  }

  /**
   * A photo of a w × h object (its middle at 0,0, facing us), in full studio light whatever the lights are
   * doing now. use(canvas, width, height): the picture is in the canvas's bottom left corner, only until use returns.
   */
  snap(obj, w, h, px, use) {
    const r = this.renderer, home = obj.parent, at = obj.position.clone(), D = 20, FAR = 200; // far above the set: nothing else in view
    const cam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / D)), w / h, 1, 40);
    cam.position.set(0, FAR, D);
    const lights = [this.hemi, this.key, this.rim, this.spot].map((l) => [l, l.intensity]), env = this.scene.environmentIntensity;
    [this.hemi.intensity, this.key.intensity, this.rim.intensity, this.spot.intensity] = [1.25, 2.1, 1.5, 0];
    this.scene.environmentIntensity = 0.3;
    r.shadowMap.autoUpdate = false;
    this.scene.add(obj);
    obj.position.set(0, FAR, 0);
    const pr = r.getPixelRatio(), sw = Math.min(px, r.domElement.width, Math.floor(r.domElement.height * w / h)), sh = Math.round(sw * h / w);
    r.setViewport(0, 0, sw / pr, sh / pr);
    r.render(this.scene, cam);
    use(r.domElement, sw, sh);
    r.setViewport(0, 0, r.domElement.width / pr, r.domElement.height / pr);
    r.shadowMap.autoUpdate = true;
    for (const [l, v] of lights) l.intensity = v;
    this.scene.environmentIntensity = env;
    if (home) home.add(obj); else this.scene.remove(obj);
    obj.position.copy(at);
  }

  emote(who, e) {
    const big = this.screen.emote?.(who, e, this.time()); // their double on the big screen joins in
    for (const b of this.booths.values()) if (b.emote(who, e, this.time())) return true;
    return !!big;
  }

  layout(ids) {
    const was = this.ids;
    if (ids.join('|') === was.join('|')) return;
    this.ids = ids;
    // The booth in the same spot is kept for whoever stands there now (a lobby spot becomes a player's booth)
    ids.forEach((id, i) => {
      const b = !this.booths.has(id) && was[i] && !ids.includes(was[i]) && this.booths.get(was[i]);
      if (b) { this.booths.delete(was[i]); this.booths.set(id, b); b.reset(); }
    });
    for (const [id, b] of this.booths) {
      if (!ids.includes(id)) { this.scene.remove(b.group); b.dispose(); this.booths.delete(id); }
    }
    const spots = places(ids.length), few = ids.length < 3;
    this.shift = ids.length === 1 ? -1.75 : 0;
    ids.slice(0, 4).forEach((id, i) => {
      let b = this.booths.get(id);
      if (!b) { b = booth(this.opts.onEmote); this.booths.set(id, b); this.scene.add(b.group); }
      const [x, y] = spots[i];
      b.group.position.set(x, y, 0);
      b.group.rotation.y = x < 0 ? 0.2 : -0.2;
      b.group.scale.setScalar(few ? 1.05 : 1);
    });
  }

  frame() {
    const t = this.time(), dt = Math.min(0.1, t - this.lastT), still = this.gentle;
    this.lastT = t;
    if (this.state) {
      const ctx = this.ctx();
      if (this.game.step && this.game.step(this.state, ctx) !== this.stepKey) this.refresh();
      this.screen.update(this.state, ctx);
    }
    this.screen.tick(t, still);
    this.screen.group.scale.y = still || !this.openAt ? 1 : Math.max(0.001, easeOutCubic(clamp01((t - this.openAt) / 0.35)));
    // Lights: down for everyone but the booth on the spot
    const ease = Math.min(1, dt * 6);
    this.dark += ((this.onSpot ? 1 : 0) - this.dark) * ease;
    const L = 1 - 0.76 * this.dark;
    this.hemi.intensity = 1.25 * L; this.key.intensity = 2.1 * L; this.rim.intensity = 1.5 * L;
    this.scene.environmentIntensity = 0.3 * L;
    this.bg(still ? 0 : t, 0.4 + 0.6 * L);
    if (this.lit) {
      const p = this.lit.group.position;
      this.spot.target.position.set(p.x, p.y, 0.4);
      this.spot.position.set(p.x * 0.7, p.y + 9, 10.4);
    }
    this.spot.intensity = 6 * this.dark;
    for (const b of this.booths.values()) b.tick(t, dt, this.dark, still);
    const m = this.moment, party = t >= m.from && t < m.until;
    if (party && m.again && t >= m.next && !still) { m.next += m.again; this.confetti.fire(m.at, t); }
    this.frame3.bulbs.tick(still ? 0 : t, party ? 'all' : 'chase');
    const voice = this.opts.voice() || {};
    this.lewis.group.visible = voice.on !== false;
    if (this.lewis.group.visible) this.lewis.tick(still ? 0 : t, voice);
    this.confetti.tick(t);
    this.moveCamera(t, ease * 0.6, still);
    this.renderer.render(this.scene, this.camera);
    this.trackLewis();
    this.checkSpeed();
  }

  moveCamera(t, ease, still) {
    const cam = this.camera;
    if (this.camOverride) { cam.position.copy(this.camOverride.pos); cam.lookAt(this.camOverride.look); return; }
    this.lean += ((this.onSpot && !this.roam && !still ? Math.sign(this.lit.group.position.x) : 0) - this.lean) * ease;
    const back = Math.max(1, (16 / 9) / cam.aspect);                  // narrow windows: step back
    const open = still ? 0 : 1 - easeOutCubic(clamp01(t / 1.8));      // the opening move
    const drift = still ? 0 : Math.sin(t * 0.25) * 0.22;
    cam.position.set(this.shift + drift + this.lean * 0.5, CAM.pos.y + open * 1.6, CAM.pos.z * back + open * 5 - Math.abs(this.lean) * 0.35);
    cam.lookAt(this.shift + this.lean * 0.12, CAM.look.y, 0);
  }

  // His speech bubble hangs beside him, in the gap between him and the right-hand booths
  trackLewis() {
    if (!this.lewis.group.visible) return;
    this.v.set(1.12, 1.7, 2.1).project(this.camera);
    const x = (this.v.x * 0.5 + 0.5) * this.container.clientWidth, y = (-this.v.y * 0.5 + 0.5) * this.container.clientHeight;
    if (Math.abs(x - (this.anchor.x ?? -99)) > 1 || Math.abs(y - this.anchor.y) > 1) {
      this.anchor = { x, y };
      this.opts.onAnchor(this.anchor);
    }
  }

  // Too slow: first no shadows and fewer pixels, then (onSlow) back to 2D.
  checkSpeed() {
    if (this.opts.force) return;
    const p = this.perf, n = performance.now(), dt = p.last ? n - p.last : 0;
    p.last = n;
    if (this.time() < 3 || dt <= 0 || dt > 1000 || document.hidden) return; // warm-up, or tab hidden
    p.sum += dt;
    if (++p.frames < 90) return;
    const avg = p.sum / p.frames;
    p.sum = 0; p.frames = 0;
    if (this.quality === 'high' && avg > 34) {
      this.quality = 'low';
      this.key.castShadow = false;
      this.resize();
    } else if (this.quality === 'low' && avg > 60) {
      if (++p.strikes >= 2) this.opts.onSlow();
    } else p.strikes = 0;
  }

  dispose() {
    this.ro.disconnect();
    this.renderer.setAnimationLoop(null);
    for (const b of this.booths.values()) b.dispose();
    disposeTree(this.scene);
    this.env.dispose();
    this.key.shadow.map?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}
