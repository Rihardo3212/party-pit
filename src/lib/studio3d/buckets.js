// Two Buckets on the booth stage: two real buckets and a mystery parcel dangling between them, which
// flies into the right one.
import { THREE, FONT, BODY, C, TOY, paint, rbox, canvasTex, clamp01, easeOutCubic } from './kit.js';
import { bigScreen, put, block, para, drawChips } from './screen.js';
import { person, prepare, playersOf, drawFaces } from './people.js';
import { quickBooths } from './hilo.js';
import { STRIPS, BUCKETS_AT } from './strips.js';

const TEAL = '#14b8a6', X = [52, 124.9]; // the buckets' middles (u)
const open = (s, age) => s.phase === 'bkreveal' && age >= BUCKETS_AT;

/* ---------------------------------------------------------------- the big screen */

function drawItem(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, y = 15 * u, h = 26 * u;
  drawChips(x, u, pad, v.chips);
  block(x, [pad, y, W - pad * 2, h], '#ffffff', 4.4 * u);
  para(x, v.item, W / 2, y + h * (v.note ? 0.31 : 0.5), W - pad * 2 - 8 * u, h * (v.note ? 0.5 : 0.88), 14 * u, TOY.ink, { maxLines: 2, min: 44, lh: 1.05 });
  if (v.note) para(x, v.note, W / 2, y + h * 0.78, W - pad * 2 - 8 * u, h * 0.38, 5.6 * u, '#6a56b8', { font: BODY, weight: '900', maxLines: 2, min: 30, lh: 1.02 });
  // Who chose which: beside their bucket, on the outside
  v.sides?.forEach((list, i) => drawFaces(x, list, i ? W - 31 * u : pad, 46 * u, 27.4 * u, 39 * u, 7 * u));
}

function view(s, ctx) {
  const b = s.buckets;
  if (!b?.left || !b.right) return { draw: 'blank', key: 'none' };
  if (s.phase === 'bkq') prepare(s, ctx);
  return {
    draw: 'item', key: `b${b.round}`, prop: 'buckets', item: b.item, note: open(s, ctx.age) ? b.note : '', chips: [['🗂️ Two Buckets', TEAL], [`${b.round} of ${b.rounds}`, C.sun], [b.title, '#ffffff']],
    sides: s.phase === 'bkreveal' ? [0, 1].map((i) => playersOf(s).filter((p) => b.picks[p] === i).map((p) => person(s, ctx, p))) : null
  };
}

function bucketsProp(w, h) {
  const group = new THREE.Group(), U = h / 100, R = 0.86, TALL = 1.42, FLOOR = h / 2 - 85.6 * U;
  const make = (x) => {
    const g = new THREE.Group(), mat = paint('#ffffff', { side: THREE.DoubleSide }), rim = paint(TOY.cream);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.74, TALL, 48, 1, true), mat), lip = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 12, 48), rim);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(R * 0.98, 0.035, 10, 40, Math.PI), rim), bottom = new THREE.Mesh(new THREE.CircleGeometry(R * 0.74, 32), mat);
    body.position.y = TALL / 2; lip.position.y = TALL; lip.rotation.x = Math.PI / 2;
    handle.position.y = TALL; handle.rotation.x = -1.9; // fallen to the back
    bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.02;
    const tex = canvasTex(512, 400), label = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.11), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
    label.position.set(0, TALL * 0.47, R * 0.9); label.rotation.x = 0.1;
    body.castShadow = lip.castShadow = true;
    g.add(body, lip, handle, bottom, label);
    g.scale.z = 0.55; // flat enough to stand on the edge of the screen
    g.position.set(x * U - w / 2, FLOOR, 0.62);
    g.rotation.x = 0.16;
    group.add(g);
    return { g, mat, tex, label, sig: '', glow: 1 };
  };
  const two = X.map(make);
  // The parcel nobody has opened yet
  const parcel = new THREE.Group(), PW = 0.74;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.8, PW * 0.8), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(256, 256, (x, W, H) => put(x, '?', W / 2, H / 2, W, 220, TOY.ink)) }));
  mark.position.z = PW * 0.31;
  parcel.add(rbox(PW, PW, PW * 0.6, 0.1, paint(TOY.gold)), mark);
  group.add(parcel);
  const HANG = [0, h / 2 - 57 * U, 0.7];
  return {
    group,
    tick({ s, t, age, still, on: here }) {
      const b = s.buckets;
      if (!b?.left || !here) return;
      const k = s.phase === 'bkreveal' ? clamp01((age - 0.25) / (BUCKETS_AT - 0.25)) : 0, end = open(s, age), hit = end && !still ? Math.max(0, 1 - (age - BUCKETS_AT) / 0.9) : 0;
      [b.left, b.right].forEach((d, i) => {
        const o = two[i], sig = JSON.stringify(d), lose = end && b.answer !== i, win = end && !lose;
        if (sig !== o.sig) {
          o.sig = sig;
          o.tex.redraw((x, W, H) => {
            block(x, [4, 4, W - 8, H - 8], TOY.cream, 60);
            x.font = `170px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TOY.ink; x.fillText(d.icon, W / 2, H * 0.34);
            para(x, d.label, W / 2, H * 0.78, W * 0.9, H * 0.34, 92, TOY.ink, { maxLines: 2, min: 40, lh: 1 });
          });
        }
        o.glow += ((lose ? 0.42 : 1) - o.glow) * (still ? 1 : 0.12);
        o.mat.color.set(d.color).multiplyScalar(o.glow);
        o.label.material.color.setScalar(0.3 + 0.7 * o.glow);
        const wob = win ? Math.sin((age - BUCKETS_AT) * 22) * hit : 0;
        o.g.rotation.z = wob * 0.09;
        o.g.scale.set(1 + wob * 0.05, (win ? 1.06 : lose ? 0.92 : 1) - wob * 0.05, 0.55);
      });
      // From between the buckets in a high arc into the right one, and gone
      const to = two[b.answer ?? 0].g.position.x, e = easeOutCubic(k), swing = still ? 0 : Math.sin(t * 2.1);
      parcel.visible = k < 1;
      parcel.position.set(HANG[0] + (to - HANG[0]) * e + swing * 0.3 * (1 - k), HANG[1] + Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.95 - Math.max(0, k - 0.7) * 1.5 + (still ? 0 : Math.abs(Math.sin(t * 2.1)) * 0.1 * (1 - k)), HANG[2] - k * 0.1);
      parcel.rotation.set(0, still ? 0 : Math.sin(t * 1.3) * 0.5 + k * 5, swing * 0.16 * (1 - k));
      parcel.scale.setScalar(1 - 0.3 * k);
    }
  };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.buckets, pages: { item: drawItem }, props: { buckets: bucketsProp(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

export const podiums = (s, { age }) => (s.buckets ? quickBooths(s, s.buckets, { asking: s.phase === 'bkq', isIn: (p) => s.buckets.locked[p], end: open(s, age) }) : {});
export const step = (s, { age }) => open(s, age);
export const party = (s, { age }) => (open(s, age) && Object.values(s.buckets.unitPts).some((r) => r.pts > 0) ? { key: `bucket-${s.buckets.round}`, delay: 0, len: 2.2 } : null);
