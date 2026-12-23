// "Meet the teams!" on the booth stage: a photo shoot. Every team springs up on the big screen, all of
// them side by side with their names, somebody always pulls a face, FLASH, and the photo flies to
// the team's booth. Then all the photos hang on the big screen until the teams are ready.
// Everything runs on drawPlan (strips.js).
import { THREE, FONT, C, TOY, paint, rbox, canvasTex, disposeTree, clamp01, easeOutBack, easeOutCubic } from './kit.js';
import { bigScreen, put, block, on } from './screen.js';
import { charsOf, playersCast, toyMii, namesOf } from './characters.js';
import { STRIPS, drawPlan as plan } from './strips.js';

const W = 8.5, H = 3.35;           // the set: a stand in front of a wall in the team's colour
const FACES = ['😱', '😂', '😍', '🤯']; // who can keep a straight face? Nobody.
const membersOf = (s, uid) => (s.units[uid]?.members || []).filter((p) => s.players[p]);
/** Which team is up (-1: not begun, n: all done), and for how many seconds. */
function turnOf(s, ctx) {
  const pl = plan(s), i = ctx.age >= pl.wall ? pl.n : Math.floor((ctx.age - pl.from) / pl.each);
  return { pl, i: Math.max(-1, i), at: ctx.age - pl.from - i * pl.each };
}

/* ---------------------------------------------------------------- the big screen */

function drawTeam(x, PW, PH, v) {
  const u = PH / 100, pad = 3.6 * u;
  block(x, [pad, pad, PW - pad * 2, 16 * u], v.color, 5 * u);
  put(x, v.title, PW / 2, pad + 8 * u, PW * 0.86, 13 * u, on(v.color));
}
function drawWall(x, PW, PH, v) {
  const u = PH / 100;
  if (v.title) put(x, v.title, PW / 2, (v.mid ? 44 : 13) * u, PW * 0.92, (v.mid ? 19 : 15) * u, C.sun);
}
const titleOf = (u) => `${u.emoji || ''} ${u.name}`.trim();

function view(s, ctx) {
  const { pl, i } = turnOf(s, ctx), u = s.units[s.unitOrder[i]];
  if (u) return { draw: 'team', key: s.unitOrder[i], prop: 'shoot', title: titleOf(u), color: u.color };
  if (i < 0) return { draw: 'wall', key: 'hello', prop: 'shoot', title: 'Meet the teams!', mid: true };
  return { draw: 'wall', key: 'wall', prop: 'shoot', title: pl.n < 3 ? 'Ready to play?' : '' };
}

/** One team on its stand. sig: what it was built from. */
function buildSet(s, uid, looks, sig) {
  const g = new THREE.Group(), u = s.units[uid], ids = membersOf(s, uid), n = Math.max(1, ids.length), STAND = 0.62;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({
    transparent: true, toneMapped: false,
    map: canvasTex(1360, Math.round(1360 * H / W), (x, a, b) => {
      block(x, [0, 0, a, b], u.color, 40);
      x.clip();
      x.fillStyle = 'rgba(255,255,255,0.2)';
      for (let i = 0; i < 16; i++) { const q = (i / 16) * Math.PI * 2; x.beginPath(); x.moveTo(a / 2, b * 0.62); x.arc(a / 2, b * 0.62, a, q, q + Math.PI / 16); x.fill(); }
    })
  }));
  wall.position.z = 0.02;
  const box = (w, h, d, y, mat) => { const m = rbox(w, h, d, 0.08, mat); m.position.set(0, -H / 2 + y, 0.12 + d / 2); return m; };
  g.add(wall, box(W - 0.3, STAND, 0.8, STAND / 2 + 0.04, paint(TOY.set)), box(W - 0.22, 0.1, 0.86, STAND + 0.02, paint(TOY.gold)));
  const gap = Math.min(2.15, (W - 0.7) / n), top = -H / 2 + STAND + 0.09;
  const people = ids.map((id, i) => {
    const r = toyMii(looks[i], { side: i < n / 2 ? 1 : -1, rise: 0.3 }), x = (i - (n - 1) / 2) * gap;
    r.tick(0, 'happy', 'idle', 0, true);
    const tall = new THREE.Box3().setFromObject(r.holder).max.y, k = Math.min(1.42, (H - STAND - 0.2) / tall);
    r.holder.position.set(x, top, 0.55);
    const tw = gap - 0.16, tag = new THREE.Mesh(new THREE.PlaneGeometry(tw, 0.42), new THREE.MeshBasicMaterial({
      transparent: true, toneMapped: false,
      map: canvasTex(Math.round(tw * 220), 92, (c, a, b) => { block(c, [0, 0, a, b], TOY.cream, b / 2); put(c, s.players[id].name || '?', a / 2, b / 2, a - b * 0.7, b * 0.72, TOY.ink); })
    }));
    tag.position.set(x, -H / 2 + 0.32, 0.98);
    g.add(r.holder, tag);
    return { id, r, k, tag, phase: i * 1.7 };
  });
  return {
    g, sig, uid, people,
    /** at: seconds since they were called up. */
    tick(t, at, still) {
      people.forEach((p, i) => {
        const k = still ? 1 : clamp01((at - 0.12 - i * 0.09) / 0.5), e = easeOutBack(k); // up they spring, one after the other
        p.r.holder.scale.set(p.k * (1.25 - 0.25 * e), Math.max(0.01, p.k * e), p.k * (1.25 - 0.25 * e));
        p.tag.scale.setScalar(Math.max(0.001, e));
        p.r.tick(t, 'happy', at < 0.75 ? 'cheer' : 'own', p.phase, still);
      });
    },
    dispose() { g.removeFromParent(); for (const p of people) p.r.dispose(); disposeTree(g); }
  };
}

/** A printed photo with the team's name under it (and a tick once they're ready). */
const PHOTO = { w: 4, h: 4 * H / W, cap: 0.44, rim: 0.1 };
const CARD = { w: PHOTO.w + PHOTO.rim * 2, h: PHOTO.h + PHOTO.cap + PHOTO.rim };
function photoCard(u) {
  const g = new THREE.Group(), flat = (map, transparent = false) => new THREE.MeshBasicMaterial({ map, transparent, toneMapped: false });
  const tex = canvasTex(1024, Math.round(1024 * H / W)), cap = canvasTex(1024, Math.round(1024 * PHOTO.cap / PHOTO.w));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(CARD.w, CARD.h), flat(canvasTex(512, Math.round(512 * CARD.h / CARD.w), (x, a, b) => block(x, [2, 2, a - 4, b - 4], TOY.cream, 16)), true)); // unlit cream, like the plates
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(PHOTO.w, PHOTO.h), flat(tex)), text = new THREE.Mesh(new THREE.PlaneGeometry(PHOTO.w, PHOTO.cap), flat(cap));
  front.position.z = 0.055;
  pic.position.set(0, CARD.h / 2 - PHOTO.rim - PHOTO.h / 2, 0.06);
  text.position.set(0, -CARD.h / 2 + PHOTO.cap / 2, 0.06);
  g.add(rbox(CARD.w, CARD.h, 0.1, 0.05, paint(TOY.cream)), front, pic, text);
  g.visible = false;
  let was = null;
  return {
    g, sig: '', at: 0, late: false, // sig: who is on it; at: which turn it was taken in; late: afterwards
    print(canvas, sw, sh) {
      tex.redraw((x, a, b) => {
        x.fillStyle = TOY.cream; x.fillRect(0, 0, a, b);
        x.save(); // the wall's round corners stay round
        x.beginPath(); x.roundRect(0, 0, a, b, 36); x.clip();
        x.drawImage(canvas, 0, canvas.height - sh, sw, sh, 0, 0, a, b);
        x.restore();
      });
    },
    caption(ready) {
      if (ready === was) return;
      was = ready;
      cap.redraw((x, a, b) => {
        const pw = ready ? a * 0.27 : 0;
        x.fillStyle = TOY.cream; x.fillRect(0, 0, a, b);
        put(x, titleOf(u), a * 0.02, b * 0.5, a * 0.94 - pw, b * 0.72, TOY.ink, { align: 'left' });
        if (!ready) return;
        block(x, [a * 0.985 - pw, b * 0.14, pw, b * 0.72], '#16a34a', b * 0.36);
        put(x, '✓ ready!', a * 0.985 - pw / 2, b * 0.5, pw * 0.86, b * 0.52, '#fff', { font: FONT });
      });
    }
  };
}

/** Where the photos hang: [x, y, size]. */
const WALL = {
  1: [[0, -0.3, 1.3]], 2: [[-2.2, -0.35, 1.02], [2.2, -0.35, 1.02]],
  3: [[-2.17, 1.41, 0.98], [2.17, 1.41, 0.98], [0, -0.8, 0.98]],
  4: [[-2.17, 1.41, 0.98], [2.17, 1.41, 0.98], [-2.17, -0.8, 0.98], [2.17, -0.8, 0.98]]
};

function shootProp() {
  const group = new THREE.Group(), REST = new THREE.Vector3(0, -0.22, 0);
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(8.55, 4.82), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, toneMapped: false }));
  flash.position.z = 1.2;
  flash.renderOrder = 20;
  flash.visible = false;
  group.add(flash);
  const cards = new Map();
  let set = null, next = null, flashAt = -99;

  const looksOf = (s, av, uid) => charsOf(membersOf(s, uid).map((id) => (av[id]?.v ? { ...av[id], mood: undefined } : id)));
  const sigOf = (s, av, uid) => JSON.stringify([uid, s.units[uid].name, membersOf(s, uid).map((p) => s.players[p].name), looksOf(s, av, uid)]);
  function ready(s, av, uid) { // the team's set: the one that stands ready, or a new one
    const sig = sigOf(s, av, uid);
    const same = [set, next].find((x) => x?.sig === sig);
    if (same) return same;
    const b = buildSet(s, uid, looksOf(s, av, uid), sig);
    b.g.position.copy(REST);
    b.g.visible = false;
    group.add(b.g);
    return b;
  }
  const drop = (x) => { x?.dispose(); return null; };
  function shoot(b, snap) {
    const c = cards.get(b.uid);
    c.sig = b.sig;
    b.g.visible = true;
    snap(b.g, W, H, 1024, (canvas, w, h) => c.print(canvas, w, h));
  }

  return {
    group,
    emote(who, e, t) { return set?.people.find((p) => p.id === who)?.r.emotes.play(e, t) || false; },
    tick({ s, avatars, snap, boothAt, onPhoto, still, t, age, ...ctx }) {
      if (s.phase !== 'teamdraw') return; // the next picture waits behind the wipe: hold this one
      const av = avatars || {}, { pl, i, at } = turnOf(s, { ...ctx, age }), uid = s.unitOrder[i];
      for (const id of s.unitOrder) if (!cards.has(id)) { const c = photoCard(s.units[id]); cards.set(id, c); group.add(c.g); }

      // The team that is up, and (while nobody looks) the one after it
      if (i < 0) { if (!next) next = ready(s, av, s.unitOrder[0]); }
      else if (uid) {
        const b = ready(s, av, uid);
        if (b !== set) { drop(set); if (next !== b) drop(next); set = b; next = null; }
        const c = cards.get(uid);
        set.g.visible = at < pl.flash;
        set.g.scale.setScalar(Math.max(0.001, easeOutBack(clamp01(at / 0.3))));
        set.tick(t, at, still);
        if (at >= pl.flash && c.at !== i + 1) {
          c.at = i + 1;
          set.g.scale.setScalar(1);
          shoot(set, snap);
          set.g.visible = false;
          flashAt = t;
          onPhoto();
        } else if (at >= pl.flash + 0.1 && !next && s.unitOrder[i + 1]) next = ready(s, av, s.unitOrder[i + 1]);
      } else {
        set = drop(set); next = drop(next);
        // Joined halfway, or less movement: take the photos now, one per frame (again if a character comes in late)
        const miss = s.unitOrder.find((id) => { const c = cards.get(id); return !c.sig || (c.late && c.sig !== sigOf(s, av, id)); });
        if (miss) { const b = ready(s, av, miss); b.tick(t, 9, true); shoot(b, snap); b.dispose(); cards.get(miss).late = true; }
      }

      const f = clamp01((t - flashAt) / 0.45);
      flash.visible = f < 1 && !still;
      flash.material.opacity = 0.95 * (1 - f) ** 1.5;

      // The photos: big after the flash, off to the booth, and at the end up on the wall
      const spots = WALL[pl.n] || WALL[4];
      s.unitOrder.forEach((id, k) => {
        const c = cards.get(id), [wx, wy, ws] = spots[k] || spots[0], tilt = (k % 2 ? 1 : -1) * 0.035, b = boothAt(id);
        const home = b ? [b.x, b.y - 5.3] : [0, 0];
        c.caption(!!s.teamReady?.[id]);
        if (i === k) {
          const q = at - pl.flash, out = easeOutCubic(clamp01((q - (pl.each - pl.flash - 0.42)) / 0.42)), z = 1.95 - 0.35 * easeOutCubic(clamp01(q / 0.4));
          c.g.visible = q >= 0;
          c.g.position.set(home[0] * out, 0.32 + (home[1] - 0.32) * out, 0.9 + 1.2 * out);
          c.g.rotation.z = tilt * 1.6 * clamp01(q / 0.4) + out * tilt * 6;
          c.g.scale.setScalar(Math.max(0.001, z * (1 - 0.92 * out)));
        } else if (i >= pl.n && c.sig) {
          const q = still ? 1 : clamp01((age - pl.wall - 0.1 - k * 0.12) / 0.6), e = easeOutBack(q), m = easeOutCubic(q);
          c.g.visible = q > 0;
          c.g.position.set(home[0] + (wx - home[0]) * m, home[1] + (wy - home[1]) * m, 0.16 + 1.8 * (1 - m));
          c.g.rotation.z = tilt * 0.7 + (still ? 0 : Math.sin(t * 1.1 + k * 2) * 0.006);
          c.g.scale.setScalar(Math.max(0.001, ws * e));
        } else c.g.visible = false;
      });
    }
  };
}

export function screen(w, h) {
  const shoot = shootProp();
  return { ...bigScreen(w, h, { view, strip: STRIPS.teamdraw, pages: { team: drawTeam, wall: drawWall }, props: { shoot } }), emote: shoot.emote };
}

/* ---------------------------------------------------------------- booths & big moments */

/** No scores yet: a rematch still has the old ones until the game begins. */
export const cast = (s, av) => playersCast(s, av).map((c) => ({ ...c, unit: { ...c.unit, score: null } }));

export function podiums(s, ctx) {
  const { i } = turnOf(s, ctx);
  return Object.fromEntries(s.unitOrder.map((uid, k) => {
    return [uid, { lit: i === k, act: i === k ? ['happy', 'cheer'] : null, status: s.teamReady?.[uid] ? '✓ ready!' : k <= i ? namesOf(s, uid) : '', relaxed: true }];
  }));
}

const MUG = 0.85; // seconds before the flash that somebody starts pulling a face
export function step(s, ctx) {
  const { pl, i, at } = turnOf(s, ctx);
  return `${i}${i >= 0 && i < pl.n && at >= pl.flash - MUG}`;
}

/** In every team photo somebody gets carried away: another player and another face each game. */
export function acts(s, ctx) {
  const { pl, i, at } = turnOf(s, ctx), who = membersOf(s, s.unitOrder[i]), seed = (s.night?.games || 0) + i;
  return who.length && at >= pl.flash - MUG && at < pl.flash ? [{ key: `${ctx.phaseT}-${i}`, who: who[(seed * 2 + 1) % who.length], e: FACES[seed % FACES.length] }] : [];
}

export const party = (s, ctx) => (turnOf(s, ctx).i >= plan(s).n && !ctx.still && ctx.since < 900 ? { key: 'wall', delay: 0.5, len: 1.8 } : null);
