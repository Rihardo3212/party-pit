// Pin Drop on the booth stage: the photo in a frame, then it moves aside for a map of the world where
// everybody's pin drops in, and last the right place.
import { THREE, FONT, BODY, C, TOY, paint, rbox, canvasTex, disposeTree, clamp01, easeOutCubic } from './kit.js';
import { bigScreen, put, para, block, drawChips } from './screen.js';
import { photoProp } from './photos.js';
import { person, prepare, playersOf, progress, drawFace, booths, WIN, LOSE } from './people.js';
import { STRIPS, PIN_AT, STAR_AT } from './strips.js';
import { placeById, photoUrl, preloadPhotos, formatKm, BULLSEYE_KM } from '../../engine/pindrop.js';

const LIME = '#84cc16', SEA = '#4aa8ff', MAP = { x: 3.6, y: 15.4, w: 106, h: 69.8 }, SIDE = { x: 113.2, w: 60.1 }; // u

/* ---------------------------------------------------------------- the big screen */

function drawPin(x, W, H, v) {
  const u = H / 100, X = SIDE.x * u, w = SIDE.w * u, cx = X + w / 2, small = { font: BODY, weight: '900' };
  drawChips(x, u, 3.6 * u, v.chips);
  if (v.name) {
    block(x, [X, 57.6 * u, w, 27.6 * u], '#ffffff', 3.6 * u);
    para(x, v.name, cx, 63.6 * u, w - 5 * u, 9.6 * u, 7 * u, TOY.ink, { maxLines: 2, min: 30, lh: 1 });
    put(x, `📌 ${v.where}`, cx, 70.8 * u, w - 5 * u, 4.4 * u, '#6a56b8', small);
    if (v.fact) para(x, v.fact, cx, 78.6 * u, w - 6 * u, 11.4 * u, 4.2 * u, '#4b3a94', { ...small, maxLines: 3, min: 26, lh: 1.08 });
    return;
  }
  const cards = [[TOY.tile, '#fff', 'Where in the world is this?', 11], ...(v.hint ? [[C.sun, TOY.ink, `🧭 ${v.hint}`, 7.4]] : []), ...(v.rush ? [['#ff4757', '#fff', `⏩ ${v.rush} locked in. Faster!`, 7.4]] : [])];
  const g = 2.4 * u, h = (66 * u - g * (cards.length - 1)) / cards.length;
  cards.forEach(([color, ink, text, size], i) => {
    const y = 15.4 * u + i * (h + g);
    block(x, [X, y, w, h], color, 4 * u);
    para(x, text, cx, y + h / 2, w - 7 * u, h * 0.86, size * u, ink, { maxLines: 4, min: 36, lh: 1.05 });
  });
  put(x, v.credit, X + w, 83.6 * u, w, 3 * u, '#a99be8', { ...small, align: 'right' });
}

function view(s, ctx) {
  const f = s.pin, place = f && placeById(f.id), end = s.phase === 'preveal' && f?.answer;
  if (!place) return { draw: 'blank', key: 'none' };
  preloadPhotos(f.list, f.round);
  if (!end) prepare(s, ctx);
  const chips = [['📍 Pin Drop', LIME], [`Photo ${f.round} of ${f.rounds}`, C.sun], ...(f.double ? [['🎯 Double points!', C.red]] : [])], v = { draw: 'pin', key: `p${f.round}`, prop: 'pin', chips };
  if (end) return { ...v, name: f.answer.name, where: f.answer.where, fact: f.answer.fact };
  return { ...v, hint: f.hint || '', rush: f.rush > 0 ? s.players[f.rushBy]?.name || 'Someone' : '', credit: `📷 ${place.credit} · Wikimedia` };
}

/* ---------- the map ---------- */

let world = null; // the land as closed shapes: [[lng, lat, lng, lat, …], …], fetched when this game starts
function land() {
  if (!world) {
    world = {};
    import('../../content/worldmap.js').then(({ SCALE, ARCS, RINGS }) => {
      const arcs = ARCS.map((a) => { let x = 0, y = 0; const out = []; for (let i = 0; i < a.length; i += 2) out.push([(x += a[i]) / SCALE, (y += a[i + 1]) / SCALE]); return out; });
      world.rings = RINGS.map((ring) => {
        const out = [];
        let last = null;
        for (const i of ring) for (const [lng, lat] of i < 0 ? [...arcs[~i]].reverse() : arcs[i]) { last = last === null ? lng : near(lng, last); out.push(last, lat); } // Russia goes on past 180°
        return out;
      });
    }).catch((e) => console.warn('No world map', e)); // then the pins stand on a plain blue sea
  }
  return world.rings || null;
}
const merc = (lat) => { const a = Math.max(-84, Math.min(84, lat)) * Math.PI / 180; return Math.log(Math.tan(Math.PI / 4 + a / 2)) * 180 / Math.PI; };
/** Longitude, taken the short way round from c. */
const near = (lng, c) => lng + Math.round((c - lng) / 360) * 360;

/** What part of the world to show: every pin and the answer, with some room. → { x, y: its middle, k: map units (degrees) per width } */
function frameFor(answer, pins) {
  const pts = [answer, ...pins].map((p) => [near(p.lng, answer.lng), merc(p.lat)]), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), asp = MAP.w / MAP.h;
  const w = Math.min(360, Math.max(30, (Math.max(...xs) - Math.min(...xs)) * 1.3, (Math.max(...ys) - Math.min(...ys)) * 1.45 * asp)), hh = w / asp / 2, TOP = merc(84);
  const y = (Math.max(...ys) + Math.min(...ys)) / 2 + hh * 0.12; // the pins stand up, so a little more room above
  return { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: Math.max(-TOP + hh, Math.min(TOP - hh, y)), w };
}

function paintMap(x, W, H, rings, f) {
  const k = W / f.w, X = (lng) => (lng - f.x) * k + W / 2, Y = (lat) => H / 2 - (merc(lat) - f.y) * k;
  x.fillStyle = SEA; x.fillRect(0, 0, W, H);
  x.fillStyle = '#8edb78'; x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 2.4; x.lineJoin = 'round';
  for (const off of [-360, 0, 360]) {
    if (X(-200 + off) > W || X(200 + off) < 0) continue;
    x.beginPath();
    for (const r of rings) { for (let i = 0; i < r.length; i += 2) x[i ? 'lineTo' : 'moveTo'](X(r[i] + off), Y(r[i + 1])); x.closePath(); }
    x.fill('evenodd'); x.stroke();
  }
}

function mapProp(w, h) {
  const group = new THREE.Group(), U = h / 100, W = MAP.w * U, H = MAP.h * U, RIM = 0.09;
  const tex = canvasTex(Math.round(W * 200), Math.round(H * 200)), sheet = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  sheet.position.z = 0.086;
  group.add(rbox(W + RIM * 2 - 0.06, H + RIM * 2 - 0.06, 0.16, 0.08, paint(TOY.gold)), sheet);
  const X = (MAP.x + MAP.w / 2) * U - w / 2, Y0 = h / 2 - (MAP.y + MAP.h / 2) * U;
  let key = '', drawn = false, pins = [], path = null;

  function pin(p, x, y, size) {
    const g = new THREE.Group(), body = new THREE.Group(), mat = paint(p.color);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 28), mat), ball = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 40), mat);
    tip.rotation.x = Math.PI; tip.position.y = 0.2; ball.rotation.x = Math.PI / 2; ball.position.y = 0.58;
    tip.scale.z = 0.5;
    tip.castShadow = ball.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.29, 40), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(160, 160, (c, a) => { if (p.star) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(a / 2, a / 2, a / 2, 0, 7); c.fill(); c.font = `112px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⭐', a / 2, a / 2 + 8); } else drawFace(c, p, a / 2, a / 2, a / 2); }) }));
    cap.position.set(0, 0.58, 0.085);
    body.add(tip, ball, cap);
    g.add(body);
    g.position.set(x, y, 0.13);
    g.scale.setScalar(size);
    group.add(g);
    return { g, body };
  }

  return {
    group,
    tick(ctx) {
      const { s, t, age, still, on: here } = ctx, f = s.pin, end = s.phase === 'preveal' && !!f?.answer;
      group.visible = end;
      if (!here || !f) return;
      const m = land();
      if (!end) { key = ''; return; } // every reveal starts with a fresh map
      const now = `${f.round}|${f.id}`;
      if (key !== now) {
        key = now; drawn = false;
        tex.redraw((x, a, b) => { x.fillStyle = SEA; x.fillRect(0, 0, a, b); });
        for (const p of pins) { group.remove(p.g); disposeTree(p.g); }
        if (path) { group.remove(path); disposeTree(path); }
        const all = playersOf(s).filter((p) => f.results[p] && f.pins[p]).sort((a, b) => f.results[b].km - f.results[a].km); // the closest drops last
        const fr = frameFor(f.answer, all.map((p) => f.pins[p])), at = (q) => [(near(q.lng, fr.x) - fr.x) / fr.w * W, (merc(q.lat) - fr.y) / fr.w * W];
        const [ax, ay] = at({ lng: near(f.answer.lng, fr.x), lat: f.answer.lat });
        pins = all.map((p) => { const [x, y] = at(f.pins[p]), top = f.best[s.players[p].unit] === p; return { ...pin(person(s, ctx, p), x, y, top ? (all.length > 8 ? 0.85 : 1) : 0.6), x, y, z: top ? 0.02 : 0 }; });
        pins.push({ ...pin({ color: TOY.gold, star: true }, ax, ay, 1.25), x: ax, y: ay, z: 0.12, star: true });
        const by = pins.filter((p) => !p.star && Math.hypot(ax - p.x, ay - p.y) < 0.75); // right next to it: they lean apart, so both faces show
        for (const p of by) p.lean = 0.55;
        if (by.length) pins.at(-1).lean = -0.5;
        // A dotted line from each pin that counts to the right place
        const dots = [];
        pins.forEach((p) => { if (p.star || !p.z) return; const d = Math.hypot(ax - p.x, ay - p.y), n = Math.min(40, Math.floor(d / 0.16)); for (let i = 1; i < n; i++) dots.push([p.x + (ax - p.x) * i / n, p.y + (ay - p.y) * i / n]); });
        path = new THREE.InstancedMesh(new THREE.CircleGeometry(0.032, 14), new THREE.MeshBasicMaterial({ color: '#2a176e', toneMapped: false }), Math.max(1, dots.length));
        const mt = new THREE.Matrix4();
        path.count = dots.length;
        dots.forEach(([x, y], i) => path.setMatrixAt(i, mt.makeTranslation(x, y, 0.095)));
        path.frustumCulled = false;
        group.add(path);
        pins.frame = fr;
      }
      if (!drawn && m) { drawn = true; tex.redraw((x, a, b) => paintMap(x, a, b, m, pins.frame)); }
      const pop = still ? 1 : easeOutCubic(clamp01(age / 0.35)), n = pins.length - 1, star = STAR_AT(n);
      group.position.set(X, Y0 + (1 - pop) * -0.6, 0.1 - (1 - pop) * 0.2);
      group.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * pop));
      pins.forEach((p, i) => {
        const hit = p.star ? star : PIN_AT(i), k = still ? 1 : clamp01(1 + (age - hit) / 0.34), hop = still || k < 1 ? 0 : Math.max(0, 1 - (age - hit) * 3);
        p.g.visible = k > 0;
        p.g.position.set(p.x, p.y + (1 - k * k) * 2.2, 0.13 + p.z + (1 - k) * 0.8);
        p.body.scale.set(1 + hop * 0.16, 1 - hop * 0.22, 1);
        p.body.rotation.z = (p.lean || 0) + (p.star && !still && k >= 1 ? Math.sin(t * 2.4) * 0.07 : 0);
      });
      path.visible = still || age > star;
    }
  };
}

/** The photo and the map stand in front of the same page: the photo moves aside for the map. */
function pinProp(w, h) {
  const group = new THREE.Group(), map = mapProp(w, h), pic = photoProp({
    at: (s) => (s.phase === 'preveal' ? [SIDE.x + SIDE.w / 2, 35, SIDE.w - 1.4, (SIDE.w - 1.4) * 67 / 104] : [57.4, 50.6, 104, 67]),
    photo: (s) => ({ url: photoUrl(s.pin.id) })
  })(w, h);
  group.add(map.group, pic.group);
  return { group, tick(ctx) { map.tick(ctx); if (ctx.s.pin?.id) pic.tick(ctx); } };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.pindrop, pages: { pin: drawPin }, props: { pin: pinProp(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

const landed = (s, { age }) => s.phase === 'preveal' && age >= STAR_AT(Object.keys(s.pin?.results || {}).length);
export function podiums(s, ctx) {
  const f = s.pin, end = landed(s, ctx), top = Math.max(1, ...Object.values(f?.gained || {}));
  return booths(s, (uid) => {
    if (!f) return {};
    if (s.phase === 'pguess') return { status: progress(s, uid, (p) => f.pins[p], '🗺️ looking…', '📍 pinned!') };
    if (!end) return {};
    const r = f.results[f.best[uid]];
    if (!r) return { status: '😴 no pin', act: LOSE };
    const won = r.pts === top;
    return { lit: won, status: `${r.km <= BULLSEYE_KM ? '🎯 bullseye' : formatKm(r.km)} · +${r.pts}`, act: won ? WIN : r.pts < 50 ? LOSE : null };
  }, s.phase === 'preveal' && !end);
}
export const step = (s, ctx) => landed(s, ctx);
export const party = (s, ctx) => (landed(s, ctx) && Object.values(s.pin.gained).some((p) => p > 0) ? { key: `pin-${s.pin.round}`, delay: 0, len: 2.6 } : null);
