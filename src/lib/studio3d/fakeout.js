// Fake Out on the booth stage: a true fact with a hole in it. Everyone's lie arrives in a sealed envelope,
// the answers go up, and then a big card turns over for every lie that worked: whose it was, and who
// fell for it. The liar's nose gives them away (emoter.js), and the last card is the truth.
import { THREE, FONT, BODY, C, TOY, paint, rbox, canvasTex, disposeTree, fitText, wrapText, clamp01, easeOutBack, easeOutCubic } from './kit.js';
import { bigScreen, put, block, drawChips, on } from './screen.js';
import { leaderOf } from './characters.js';
import { STRIPS } from './strips.js';
import { POINTS } from '../../engine/fakeout.js';

const LIE = '#ff4757', HOUSE = '#8b5cf6', TRUTH = '#16a34a', MID = -1; // MID: the middle of the space under the fact
const U = (s, id) => ({ name: s.units[id]?.name || '?', color: s.units[id]?.color || '#888888' });
/** The answer being revealed now (null: the drum roll before the first one). */
const cur = (s) => (s.phase === 'freveal' && s.fake.step >= 0 ? s.fake.options.find((o) => o.id === s.fake.order[s.fake.step]) || null : null);
const pickersOf = (s, id) => s.unitOrder.filter((u) => s.fake.picks[u]?.id === id);
const colorOf = (o) => (o.kind === 'truth' ? TRUTH : o.kind === 'house' ? HOUSE : LIE);

/* ---------------------------------------------------------------- the big screen */

/** The fact, wrapped, with a dashed line (or the answer, in its colour) where the hole is. */
function drawFact(x, [X, Y, W, H], [before, after = ''], fill, color, u) {
  // Words of coloured pieces: a full stop right after the hole stays with it
  const words = [[]];
  for (const [text, c] of [[before, TOY.ink], fill ? [fill, color] : [null, color], [after, TOY.ink]]) {
    if (text === null) { words.at(-1).push({ hole: true }); continue; }
    text.split(/\s+/).forEach((t, i) => { if (i) words.push([]); if (t) words.at(-1).push({ t, c }); });
  }
  const list = words.filter((w) => w.length);
  for (let size = 14 * u; ; size -= 0.5 * u) {
    x.font = `${size}px ${FONT}`;
    const wide = (p) => (p.hole ? size * 3.4 : x.measureText(p.t).width), sp = size * 0.26, lh = size * 1.14;
    const lines = [];
    let line = [], lw = 0;
    for (const w of list) {
      const ww = w.reduce((n, p) => n + wide(p), 0);
      if (line.length && lw + sp + ww > W) { lines.push([line, lw]); line = []; lw = 0; }
      lw += (line.length ? sp : 0) + ww;
      line.push(w);
    }
    lines.push([line, lw]);
    if ((lines.length > 3 || lines.length * lh > H || lines.some(([, n]) => n > W)) && size > 5 * u) continue;
    x.textAlign = 'left'; x.textBaseline = 'middle';
    lines.forEach(([l, n], i) => {
      let px = X + (W - n) / 2;
      const y = Y + H / 2 + (i - (lines.length - 1) / 2) * lh + size * 0.04;
      for (const w of l) {
        for (const p of w) {
          const pw = wide(p);
          if (p.hole) {
            x.strokeStyle = color; x.lineWidth = size * 0.11; x.lineCap = 'round';
            x.setLineDash([size * 0.32, size * 0.27]);
            x.beginPath(); x.moveTo(px + size * 0.16, y + size * 0.4); x.lineTo(px + pw - size * 0.12, y + size * 0.4); x.stroke();
            x.setLineDash([]);
          } else { x.fillStyle = p.c; x.fillText(p.t, px, y); }
          px += pw;
        }
        px += sp;
      }
    });
    return;
  }
}

function drawPage(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, qy = pad + 11.4 * u, qh = (v.answers?.length > 4 ? 28 : 35) * u; // three rows of answers need the room
  drawChips(x, u, pad, v.chips);
  block(x, [pad, qy, W - pad * 2, qh], '#ffffff', 4.4 * u);
  drawFact(x, [pad + 4 * u, qy + 2 * u, W - pad * 2 - 8 * u, qh - 4 * u], v.fact, v.fill, v.color, u);
  const list = v.answers;
  if (!list) return;
  // The answers, two by two; an odd one goes in the middle
  const y0 = qy + qh + 2.4 * u, rows = Math.ceil(list.length / 2), gap = 2.4 * u, aw = (W - pad * 2 - gap) / 2, ah = Math.min(15 * u, (H * 0.86 - y0 - gap * (rows - 1)) / rows);
  list.forEach((text, i) => {
    const alone = i === list.length - 1 && i % 2 === 0, X = alone ? (W - aw) / 2 : pad + (i % 2) * (aw + gap), Y = y0 + Math.floor(i / 2) * (ah + gap);
    block(x, [X, Y, aw, ah], TOY.tile, 3 * u);
    block(x, [X, Y, ah, ah], [C.A, C.B, C.C, C.D][i % 4], 3 * u);
    put(x, String(i + 1), X + ah / 2, Y + ah / 2, ah * 0.8, ah * 0.66, '#fff');
    // One line, or two when that would get too small to read
    const tx = X + ah + 2.4 * u, tw = aw - ah - 5 * u, o = { font: BODY, weight: '900' }, one = fitText(x, text, tw, Math.min(8.6 * u, ah * 0.7), BODY, '900');
    if (one >= 5.6 * u) { put(x, text, tx, Y + ah / 2, tw, one, '#fff', { ...o, align: 'left' }); return; }
    const w = wrapText(x, text, tw, ah * 0.96, 7 * u, { ...o, maxLines: 2, min: 3.4 * u, lh: 1.02 });
    x.textAlign = 'left'; x.fillStyle = '#fff';
    w.lines.forEach((l, j) => x.fillText(l, tx, Y + ah / 2 + (j - (w.lines.length - 1) / 2) * w.lh + w.size * 0.04));
  });
}

function view(s) {
  const f = s.fake;
  if (!f) return { draw: 'blank', key: 'none' };
  const o = cur(s), crowd = Object.keys(f.crowd || {}).length;
  return {
    draw: 'fact', key: `f${f.round}`, prop: s.phase === 'lie' ? 'mail' : s.phase === 'freveal' ? 'card' : undefined,
    chips: [['🤥 True or fake?', '#a855f7'], [`Fact ${f.round} of ${f.rounds}`, C.sun], ...(s.phase === 'pick' && crowd ? [[`👀 ${crowd} in the crowd`, '#ff4fa3']] : [])],
    fact: f.text.split('____').slice(0, 2), fill: o?.text || '', color: o ? colorOf(o) : '#a855f7',
    answers: s.phase === 'pick' ? f.options.map((a) => a.text) : null
  };
}

/** A lie for everyone: an open spot with a scribbling pencil, until their envelope flies in from their booth. */
function mailProp() {
  const group = new THREE.Group(), EH = 1.16, PX = 220;
  let slots = [], sig = '';
  function build(s) {
    for (const o of slots) { group.remove(o.spot, o.mail); disposeTree(o.spot); disposeTree(o.mail); }
    const n = s.unitOrder.length, gap = 0.18, w = Math.min(2.2, (8.6 - gap * (n - 1)) / n);
    const flat = (W, H, draw) => new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(Math.round(W * PX), Math.round(H * PX), draw) }));
    slots = s.unitOrder.map((id, i) => {
      const p = U(s, id), x0 = (i - (n - 1) / 2) * (w + gap), spot = new THREE.Group(), mail = new THREE.Group(), ink = on(p.color);
      spot.add(flat(w, EH + 0.44, (x, W, H) => { // the open spot, and whose it is
        const h = H * EH / (EH + 0.44);
        x.strokeStyle = p.color; x.lineWidth = 9; x.setLineDash([26, 18]); x.beginPath(); x.roundRect(8, 8, W - 16, h - 16, 30); x.stroke();
        put(x, p.name, W / 2, H - (H - h) * 0.42, W * 0.96, (H - h) * 0.66, '#fff');
      }));
      const pencil = flat(0.6, 0.6, (x, W, H) => { x.font = `${H * 0.72}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✏️', W / 2, H * 0.54); });
      pencil.position.set(0, 0.22, 0.08);
      spot.add(pencil);
      spot.position.set(x0, MID, 0.05);
      const face = flat(w, EH, (x, W, H) => {
        block(x, [0, 0, W, H], p.color, 26);
        x.fillStyle = 'rgba(255,255,255,0.26)'; x.beginPath(); x.moveTo(10, 8); x.lineTo(W - 10, 8); x.lineTo(W / 2, H * 0.6); x.fill(); // the flap
        x.strokeStyle = 'rgba(30,10,80,0.28)'; x.lineWidth = 7; x.lineJoin = 'round';
        x.beginPath(); x.moveTo(12, 10); x.lineTo(W / 2, H * 0.6); x.lineTo(W - 12, 10); x.moveTo(12, H - 12); x.lineTo(W * 0.36, H * 0.44); x.moveTo(W - 12, H - 12); x.lineTo(W * 0.64, H * 0.44); x.stroke();
        put(x, 'TOP SECRET', W / 2, H * 0.89, W * 0.7, H * 0.13, ink);
      });
      face.position.z = 0.075;
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.1, 40), paint(TOY.cream));
      seal.rotation.x = Math.PI / 2; seal.position.set(0, -0.06, 0.12); seal.castShadow = true;
      const nose = flat(0.42, 0.42, (x, W, H) => { x.font = `${H * 0.78}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🤥', W / 2, H * 0.55); });
      nose.position.set(0, -0.06, 0.18);
      mail.add(rbox(w, EH, 0.13, 0.1, paint(p.color)), face, seal, nose);
      mail.visible = false;
      group.add(spot, mail);
      return { id, x: x0, y: MID + 0.22, spot, mail, pencil, at: null, turn: (i % 2 ? 1 : -1) };
    });
  }
  return {
    group,
    tick({ s, t, still, on: here, boothAt }) {
      const f = s.fake;
      if (!f || !here) return;
      const key = JSON.stringify([f.round, s.unitOrder.map((u) => U(s, u))]), fresh = key !== sig;
      if (fresh) { sig = key; build(s); }
      slots.forEach((o, i) => {
        const has = !!f.lies[o.id];
        if (has && o.at === null) o.at = fresh ? -99 : t; // it only flies in when sent while we watch
        if (!has) o.at = null;
        const k = !has ? 0 : still ? 1 : clamp01((t - o.at) / 0.75), e = easeOutCubic(k), b = boothAt(o.id);
        o.pencil.visible = !has;
        if (!still) { o.pencil.position.x = Math.sin(t * 7 + i) * 0.16; o.pencil.rotation.z = Math.sin(t * 14 + i) * 0.14; }
        o.mail.visible = has;
        if (!has) return;
        const fx = b ? b.x : 0, fy = b ? b.y - 5.3 : 0;
        o.mail.position.set(fx + (o.x - fx) * e, fy + (o.y - fy) * e + Math.sin(Math.PI * k) * 0.9, 0.12 + (1 - e) * 2.2);
        o.mail.rotation.set(0, (1 - e) * Math.PI * 2 * o.turn, (1 - e) * 1.2 * o.turn + (still ? 0 : Math.sin(t * 1.4 + i * 2) * 0.015));
        o.mail.scale.setScalar(0.25 + 0.75 * easeOutBack(k));
      });
    }
  };
}

/** The verdict: a big card that turns over for every answer. */
function cardProp() {
  const group = new THREE.Group(), CW = 8.56, CH = 1.66, PX = 200;
  const mat = paint(TOY.tile), tex = canvasTex(Math.round(CW * PX), Math.round(CH * PX));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  face.position.z = 0.1;
  const card = new THREE.Group();
  card.add(rbox(CW, CH, 0.18, 0.16, mat), face);
  card.position.set(0, MID, 0.14);
  group.add(card);
  let sig = '', shown = '', at = -99, next = null;

  function pills(x, list, X, y, h, maxW) {
    const g = h * 0.22, w = Math.min(h * 4.6, (maxW - g * (list.length - 1)) / Math.max(1, list.length));
    for (const p of list) {
      x.font = `${h * 0.68}px ${FONT}`;
      const pw = Math.min(w, x.measureText(p.name).width + h * 0.9);
      block(x, [X - 4, y - h / 2 - 4, pw + 8, h + 8], '#ffffff', h / 2 + 4);
      block(x, [X, y - h / 2, pw, h], p.color, h / 2);
      put(x, p.name, X + pw / 2, y, pw - h * 0.6, h * 0.68, on(p.color));
      X += pw + g + 8;
    }
    return X;
  }
  function draw(v) {
    mat.color.set(v.color);
    tex.redraw((x, W, H) => {
      block(x, [3, 3, W - 6, H - 6], v.color, 32);
      if (v.wait) { put(x, v.title, W / 2, H / 2, W * 0.9, H * 0.42, '#fff'); return; }
      const L = H * 0.17, R = v.points ? W * 0.745 : W - L;
      x.font = `${H * 0.4}px ${FONT}`;
      const tw = Math.min(R - L, x.measureText(v.title).width);
      put(x, v.title, L, H * 0.3, R - L - (v.by.length ? H * 1.1 : 0), H * 0.4, '#fff', { align: 'left' });
      if (v.by.length) pills(x, v.by, L + tw + H * 0.14, H * 0.3, H * 0.27, R - L - tw - H * 0.2);
      x.font = `900 ${H * 0.2}px ${BODY}`;
      const lw = x.measureText(v.label).width;
      put(x, v.label, L, H * 0.73, R - L, H * 0.2, '#fff', { font: BODY, weight: '900', align: 'left' });
      const end = pills(x, v.who, L + lw + H * 0.12, H * 0.73, H * 0.25, R - L - lw - H * (v.crowd ? 0.85 : 0.2));
      if (v.crowd) put(x, `👀 +${v.crowd}`, end + H * 0.08, H * 0.73, H * 0.7, H * 0.2, '#fff', { align: 'left' });
      if (!v.points) return;
      block(x, [R + H * 0.06, H * 0.13, W - R - H * 0.2, H * 0.74], 'rgba(255,255,255,0.2)', H * 0.14);
      const cx = (R + H * 0.06 + W - H * 0.14) / 2;
      put(x, `+${v.points}`, cx, H * 0.42, W - R - H * 0.4, H * 0.4, '#fff');
      put(x, v.each, cx, H * 0.7, W - R - H * 0.4, H * 0.17, '#fff', { font: BODY, weight: '900' });
    });
  }
  function about(s) {
    const f = s.fake, o = cur(s);
    if (!o) return { wait: true, title: '🥁 Who fooled who?', color: TOY.tile };
    const who = pickersOf(s, o.id), all = who.length > 2 && who.length === s.unitOrder.length;
    const names = all ? [{ name: 'Everyone!', color: '#ffffff' }] : who.map((u) => U(s, u)), crowd = Object.values(f.crowd || {}).filter((x) => x === o.id).length;
    if (o.kind === 'truth') return { color: TRUTH, title: '✅ THE TRUTH!', by: [], label: who.length ? 'Found by' : 'Nobody found it 😬', who: names, crowd, points: who.length ? POINTS.truth : 0, each: who.length > 1 ? 'each' : 'points' };
    const by = o.kind === 'lie' ? o.authors.filter((a) => s.units[a]).map((a) => U(s, a)) : [];
    return { color: colorOf(o), title: by.length ? '🤥 A LIE by' : '🏠 Our lie!', by, label: 'Fooled', who: names, crowd, points: by.length ? POINTS.fool * who.length : 0, each: by.length > 1 ? 'each' : 'for the liar' };
  }
  return {
    group,
    tick({ s, t, still, on: here }) {
      if (!here || !s.fake) return;
      const key = `${s.fake.round}|${s.fake.step}`;
      if (key !== sig) { at = sig && !still ? t : -99; sig = key; }
      const k = clamp01((t - at) / 0.6);
      next = about(s);
      const vs = JSON.stringify(next);
      if (vs !== shown && (k >= 0.4 || !shown)) { shown = vs; draw(next); } // it changes while it's edge-on
      const q = k < 0.4 ? k / 0.4 : 1 - easeOutBack((k - 0.4) / 0.6);
      card.rotation.x = k >= 1 ? 0 : (k < 0.4 ? -1 : 1) * q * Math.PI / 2;
      card.position.z = 0.14 + Math.sin(Math.PI * k) * 0.6;
    }
  };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.fakeout, pages: { fact: drawPage }, props: { mail: mailProp(), card: cardProp() } });

/* ---------------------------------------------------------------- booths & big moments */

export function podiums(s) {
  const f = s.fake, o = f && cur(s), lead = leaderOf(s);
  const who = o ? pickersOf(s, o.id) : [], authors = o?.kind === 'lie' ? o.authors : [];
  return Object.fromEntries(s.unitOrder.map((uid) => {
    let status = '', lit = false, act = null;
    if (f && s.phase === 'lie') status = f.lies[uid] ? '✉️ lie sent!' : f.rejects?.[uid] ? 'too true! 😅' : 'making it up…';
    else if (f && s.phase === 'pick') status = f.picks[uid] ? '🔒 locked in' : 'hmm…';
    else if (o?.kind === 'truth') {
      const ok = who.includes(uid), any = f.picks[uid];
      status = ok ? '✅ found it!' : any ? 'got fooled' : 'no answer';
      lit = ok; act = ok ? ['happy', 'cheer'] : ['sad', 'sulk'];
    } else if (o) {
      if (authors.includes(uid)) { status = `🤥 fooled ${who.length}!`; lit = true; }
      else if (who.includes(uid)) { status = 'fell for it!'; act = ['sad', 'sulk']; }
    }
    return [uid, { lit, status, act, crown: lead === uid }];
  }));
}

/** The liar's nose grows, and whoever fell for it takes it badly. */
export function acts(s) {
  const o = s.fake && cur(s), f = s.fake;
  if (!o || o.kind === 'truth') return [];
  const key = `fake-${f.round}-${f.step}`, first = (u) => s.units[u]?.members?.[0] || u, fooled = pickersOf(s, o.id);
  return [
    ...(o.kind === 'lie' ? o.authors : []).map((u) => ({ key: `${key}-${u}`, who: first(u), e: '🤥' })),
    ...fooled.slice(0, 1).map((u) => ({ key: `${key}-${u}`, who: f.picks[u]?.by || first(u), e: ['😱', '😡', '🤯'][f.step % 3] }))
  ];
}

export function party(s) {
  const o = s.fake && cur(s);
  return o?.kind === 'truth' && pickersOf(s, o.id).length ? { key: `fake-${s.fake.round}`, delay: 0.3, len: 3.2 } : null;
}
