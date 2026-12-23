// Objects for the big screen that more than one game uses. They stand in the space under the question.
//   mailProp({...})() and cardProp({...})() make one → { group, tick } for bigScreen's props.
import { THREE, FONT, BODY, TOY, paint, rbox, canvasTex, disposeTree, clamp01, easeOutBack, easeOutCubic } from './kit.js';
import { put, block, on } from './screen.js';
import { drawFace } from './people.js';

const MID = -1; // the middle of that space

/**
 * Everyone writes something: an open spot with a scribbling pencil each, until their sealed envelope
 * flies in from their booth. o: { round(s), list(s) → [{ id, booth, name, color }], sent(s, id), seal, stamp }
 */
export const mailProp = ({ round, list, sent, seal: emoji, stamp }) => () => {
  const group = new THREE.Group(), PX = 220;
  let slots = [], sig = '';
  function build(all) {
    for (const o of slots) { group.remove(o.spot, o.mail); disposeTree(o.spot); disposeTree(o.mail); }
    // One row of up to five, else two
    const n = all.length, rows = n > 5 ? 2 : 1, per = Math.ceil(n / rows), gap = rows > 1 ? 0.12 : 0.18, w = Math.min(rows > 1 ? 1.5 : 2.2, (8.6 - gap * (per - 1)) / per);
    const EH = rows > 1 ? 0.58 : 1.16, LB = rows > 1 ? 0.24 : 0.44, k = EH / 1.16;
    const flat = (W, H, draw) => new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(Math.round(W * PX), Math.round(H * PX), draw) }));
    const icon = (size, text) => flat(size, size, (x, W, H) => { x.font = `${H * 0.76}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H * 0.55); });
    slots = all.map((p, i) => {
      const row = Math.floor(i / per), inRow = Math.min(per, n - row * per);
      const x0 = (i % per - (inRow - 1) / 2) * (w + gap), y0 = MID + (rows > 1 ? (0.5 - row) * 0.88 : 0), spot = new THREE.Group(), mail = new THREE.Group();
      spot.add(flat(w, EH + LB, (x, W, H) => { // the open spot, and whose it is
        const h = H * EH / (EH + LB);
        x.strokeStyle = p.color; x.lineWidth = 9 * Math.sqrt(k); x.setLineDash([26 * k, 18 * k]); x.beginPath(); x.roundRect(8, 8, W - 16, h - 16, 30 * k); x.stroke();
        put(x, p.name, W / 2, H - (H - h) * 0.42, W * 0.96, (H - h) * 0.72, '#fff');
      }));
      const pencil = icon(0.6 * k, '✏️');
      pencil.position.set(0, LB / 2, 0.08);
      spot.add(pencil);
      spot.position.set(x0, y0, 0.05);
      const face = flat(w, EH, (x, W, H) => {
        block(x, [0, 0, W, H], p.color, 26 * k);
        x.fillStyle = 'rgba(255,255,255,0.26)'; x.beginPath(); x.moveTo(10, 8); x.lineTo(W - 10, 8); x.lineTo(W / 2, H * 0.6); x.fill(); // the flap
        x.strokeStyle = 'rgba(30,10,80,0.28)'; x.lineWidth = 7 * k; x.lineJoin = 'round';
        x.beginPath(); x.moveTo(12, 10); x.lineTo(W / 2, H * 0.6); x.lineTo(W - 12, 10); x.moveTo(12, H - 12); x.lineTo(W * 0.36, H * 0.44); x.moveTo(W - 12, H - 12); x.lineTo(W * 0.64, H * 0.44); x.stroke();
        put(x, stamp, W / 2, H * 0.89, W * 0.7, H * 0.13, on(p.color));
      });
      face.position.z = 0.075;
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.27 * k, 0.29 * k, 0.1, 40), paint(TOY.cream)), pic = icon(0.42 * k, emoji);
      wax.rotation.x = Math.PI / 2; wax.position.set(0, -0.06 * k, 0.12); wax.castShadow = true;
      pic.position.set(0, -0.06 * k, 0.18);
      mail.add(rbox(w, EH, 0.13, 0.1 * k, paint(p.color)), face, wax, pic);
      mail.visible = false;
      group.add(spot, mail);
      return { id: p.id, booth: p.booth, x: x0, y: y0 + LB / 2, k, spot, mail, pencil, at: null, turn: (i % 2 ? 1 : -1) };
    });
  }
  return {
    group,
    tick({ s, t, still, on: here, boothAt }) {
      const r = round(s);
      if (r === undefined || r === null || !here) return;
      const all = list(s), key = JSON.stringify([r, all]), fresh = key !== sig;
      if (fresh) { sig = key; build(all); }
      slots.forEach((o, i) => {
        const has = sent(s, o.id);
        if (has && o.at === null) o.at = fresh ? -99 : t; // it only flies in when sent while we watch
        if (!has) o.at = null;
        const k = !has ? 0 : still ? 1 : clamp01((t - o.at) / 0.75), e = easeOutCubic(k), b = boothAt(o.booth);
        o.pencil.visible = !has;
        if (!still) { o.pencil.position.x = Math.sin(t * 7 + i) * 0.16 * o.k; o.pencil.rotation.z = Math.sin(t * 14 + i) * 0.14; }
        o.mail.visible = has;
        if (!has) return;
        const fx = b ? b.x : 0, fy = b ? b.y - 5.3 : 0;
        o.mail.position.set(fx + (o.x - fx) * e, fy + (o.y - fy) * e + Math.sin(Math.PI * k) * 0.9, 0.12 + (1 - e) * 2.2);
        o.mail.rotation.set(0, (1 - e) * Math.PI * 2 * o.turn, (1 - e) * 1.2 * o.turn + (still ? 0 : Math.sin(t * 1.4 + i * 2) * 0.015));
        o.mail.scale.setScalar(0.25 + 0.75 * easeOutBack(k));
      });
    }
  };
};

/** Name pills; more than five: just how many. */
function pills(x, list, X, y, h, maxW) {
  if (list.length > 5) list = [{ name: `${list.length} players`, color: '#ffffff' }];
  const g = h * 0.22, w = Math.min(h * 4.6, (maxW - (g + 8) * (list.length - 1)) / Math.max(1, list.length));
  x.font = `${h * 0.68}px ${FONT}`;
  if (list.length > 1 && list.some((p) => x.measureText(p.name).width > (w - h * 0.4) * 2.4)) return pills(x, [{ name: `${list.length} players`, color: '#ffffff' }], X, y, h, maxW);
  for (const p of list) {
    x.font = `${h * 0.68}px ${FONT}`;
    const pw = Math.min(w, x.measureText(p.name).width + h * 0.9);
    block(x, [X - 4, y - h / 2 - 4, pw + 8, h + 8], '#ffffff', h / 2 + 4);
    block(x, [X, y - h / 2, pw, h], p.color, h / 2);
    put(x, p.name, X + pw / 2, y, pw - h * 0.4, h * 0.68, on(p.color));
    X += pw + g + 8;
  }
  return X;
}

/**
 * The verdict: a big card that turns over whenever key(s, ctx) changes. about(s, ctx) says what's on it:
 *   { color, title, by: [person], label, who: [person], crowd, points, each, face?: person } or { wait, color, title }
 */
export const cardProp = ({ key, about }) => () => {
  const group = new THREE.Group(), CW = 8.56, CH = 1.66, PX = 200;
  const mat = paint(TOY.tile), tex = canvasTex(Math.round(CW * PX), Math.round(CH * PX));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  face.position.z = 0.1;
  const card = new THREE.Group();
  card.add(rbox(CW, CH, 0.18, 0.16, mat), face);
  card.position.set(0, MID, 0.14);
  group.add(card);
  let sig = '', shown = '', at = -99;

  function draw(v) {
    mat.color.set(v.color);
    tex.redraw((x, W, H) => {
      block(x, [3, 3, W - 6, H - 6], v.color, 32);
      if (v.wait) { put(x, v.title, W / 2, H / 2, W * 0.9, H * 0.42, '#fff'); return; }
      if (v.face) drawFace(x, v.face, H * 0.5, H * 0.5, H * 0.41);
      const L = v.face ? H * 1.04 : H * 0.17, R = v.points ? W * 0.745 : W - H * 0.17;
      x.font = `${H * 0.4}px ${FONT}`;
      const tw = Math.min(R - L, x.measureText(v.title).width);
      put(x, v.title, L, H * 0.3, R - L - (v.by.length ? H * 1.1 : 0), H * 0.4, '#fff', { align: 'left' });
      if (v.by.length) pills(x, v.by, L + tw + H * 0.14, H * 0.3, H * 0.27, R - L - tw - H * 0.2);
      x.font = `900 ${H * 0.2}px ${BODY}`;
      const lw = x.measureText(v.label).width;
      put(x, v.label, L, H * 0.73, R - L, H * 0.2, '#fff', { font: BODY, weight: '900', align: 'left' });
      const end = pills(x, v.who, L + lw + H * 0.12, H * 0.73, H * 0.25, R - L - lw - H * (v.crowd ? 0.9 : 0.14));
      if (v.crowd) put(x, `👀 +${v.crowd}`, end + H * 0.08, H * 0.73, H * 0.52, H * 0.2, '#fff', { align: 'left' });
      if (!v.points) return;
      block(x, [R + H * 0.06, H * 0.13, W - R - H * 0.2, H * 0.74], 'rgba(255,255,255,0.2)', H * 0.14);
      const cx = (R + H * 0.06 + W - H * 0.14) / 2;
      put(x, `+${v.points}`, cx, H * 0.42, W - R - H * 0.4, H * 0.4, '#fff');
      put(x, v.each, cx, H * 0.7, W - R - H * 0.4, H * 0.17, '#fff', { font: BODY, weight: '900' });
    });
  }
  return {
    group,
    tick(ctx) {
      const { s, t, still, on: here } = ctx, id = here ? key(s, ctx) : null;
      if (id === null) return;
      if (id !== sig) { at = sig && !still ? t : -99; sig = id; }
      const k = clamp01((t - at) / 0.6), v = about(s, ctx), vs = JSON.stringify(v);
      if (vs !== shown && (k >= 0.4 || !shown)) { shown = vs; draw(v); } // it changes while it's edge-on
      const q = k < 0.4 ? k / 0.4 : 1 - easeOutBack((k - 0.4) / 0.6);
      card.rotation.x = k >= 1 ? 0 : (k < 0.4 ? -1 : 1) * q * Math.PI / 2;
      card.position.z = 0.14 + Math.sin(Math.PI * k) * 0.6;
    }
  };
};
