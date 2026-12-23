// The people in the booths, in the toy finish: a player's own character, a made-up one for bots, or
// a mystery figure while someone is still making theirs. Each: { holder, tick(t, mood, pose, phase, still), dispose() },
// and a player's own also has emotes: { play, busy, flood, shake } (emoter.js).
import { buildMii, animateMii, buildMysteryMii3D } from '../mii3d.js';
import { COLORS, SKINS, PARTS, PALETTE, isChar, cleanChar } from '../character.js';
import { THREE, paint, limb, disposeTree } from './kit.js';
import { emoter } from './emoter.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Bots and players without a character still get one: always the same one for the same id.
function seededChar(id) {
  let h = 2166136261;
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const c = { v: 1 };
  for (const [k, n] of Object.entries(PARTS)) c[k] = Math.floor(rnd() * n);
  for (const [k, p] of Object.entries(PALETTE)) c[k] = Math.floor(rnd() * p.length);
  c.sk = Math.floor(rnd() * 7);
  c.hc = Math.floor(rnd() * 7);
  for (const k of ['gl', 'ht', 'ex', 'mk', 'fh']) if (rnd() < 0.7) c[k] = 0;
  return cleanChar(c);
}

// A list of characters, { mystery: colour }, or ids for players without one (they get a made-up one)
export const charsOf = (list) => list.map((c) => (isChar(c) || c?.mystery ? c : seededChar(c)));

/** One booth per player, or per team with up to four of its members. */
export function playersCast(s, av) {
  const own = (id) => (isChar(av[id]) ? av[id] : id);
  return s.unitOrder.filter((uid) => s.units[uid]).map((uid) => ({
    id: uid, unit: s.units[uid], mood: av[uid]?.mood,
    chars: s.teamMode ? (s.units[uid].members || []).slice(0, 4).map(own) : [own(uid)],
    who: s.teamMode ? (s.units[uid].members || []).slice(0, 4) : s.units[uid].members || [uid]
  }));
}

/** Who wears the crown: the only one with the highest score. */
export function leaderOf(s) {
  const score = (u) => s.units[u]?.score || 0, top = Math.max(0, ...s.unitOrder.map(score)), first = s.unitOrder.filter((u) => score(u) === top);
  return top > 0 && first.length === 1 ? first[0] : null;
}

/** The team's names for the plate on its booth; a long list ends in "+2", so it stays readable. */
export function namesOf(s, uid, room = 26) {
  const all = (s.units[uid]?.members || []).map((p) => s.players[p]?.name).filter(Boolean);
  let n = all.length;
  while (n > 1 && all.slice(0, n).join(', ').length > room) n--;
  return all.slice(0, n).join(', ') + (n < all.length ? ` +${all.length - n}` : '');
}

/** "cheer" isn't a face: it's a happy face with the cheer pose. */
export const faceOf = (mood) => (mood === 'cheer' ? ['happy', 'cheer'] : [mood || 'idle', 'idle']);

/** Repaint a model: every shiny material becomes the toy set's paint. all: see-through ones too. */
function toyFinish(root, all = false) {
  const done = new Map();
  const toy = (m) => {
    if (m.isMeshBasicMaterial || (m.transparent && !all)) return m;
    if (!done.has(m)) {
      done.set(m, paint(m.color, { map: m.map, side: m.side, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, emissiveMap: m.emissiveMap, vertexColors: m.vertexColors }));
    }
    return done.get(m);
  };
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map(toy) : toy(o.material);
    o.castShadow = true;
  });
}

/** A player's character in the toy finish: same avatar, sturdier body, and real arms. o: see emoter(). */
export function toyMii(char, o) {
  const rig = buildMii(THREE, char, { finish: 'studio' });
  toyFinish(rig.root);
  const { torso, handL, handR } = rig.refs;
  torso.children.find((o) => o.geometry?.type === 'LatheGeometry')?.scale.set(1.22, 1, 1.02);
  const sleeve = paint(rig.c.tp === 3 ? SKINS[rig.c.sk] : COLORS[rig.c.tc]); // tank top: bare arms
  const arms = [[-0.29, handL], [0.29, handR]].map(([x, h]) => { h.scale.setScalar(1.14); return limb(torso, V(x, 0.44, 0), h, 0.092, sleeve); });
  const holder = new THREE.Group(); // animateMii resets the rig's own position and scale
  holder.add(rig.root);
  const emotes = emoter(rig, holder, o);
  return {
    holder, emotes,
    tick(t, mood, pose, phase, still) {
      if (emotes.busy) pose = 'idle';
      animateMii(rig, t, { mood: emotes.face || mood, pose, phase, still });
      if (pose === 'idle') { handL.position.set(-0.36, 0.2, 0.36); handR.position.set(0.36, 0.2, 0.36); } // hands on the counter
      emotes.tick(t, still);
      for (const a of arms) a();
    },
    dispose() { rig.dispose(); disposeTree(holder); }
  };
}

/** Someone still making their character: a "?" figure in their colour. */
export function mysteryMii(color) {
  const m = buildMysteryMii3D(THREE, color), holder = new THREE.Group();
  toyFinish(m.root, true);
  holder.add(m.root);
  return {
    holder,
    tick(t, mood, pose, phase, still) {
      m.root.position.y = still ? 0 : Math.sin(t * 3 + phase) * 0.04;
      m.head.rotation.y = still ? 0 : Math.sin(t * 1.8 + phase) * 0.3;
    },
    dispose() { m.dispose?.(); disposeTree(holder); }
  };
}
