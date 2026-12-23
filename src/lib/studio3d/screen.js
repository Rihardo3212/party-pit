// The big screen of the booth stage, shared by every game: pages drawn flat on one canvas (so
// words stay sharp and colours exact), the strip with the timer along the bottom, and real
// objects that can stand in front of it (the wheel, a picked card). A game says what to show:
//   view(s, ctx) → { draw, key, prop?, …content }  draw: a page below or one of the game's own;
//     a new key flips the screen over; prop: which object stands in front of this page
//   ctx: { now: game clock (ms), age: seconds since the phase began, … } (all of it: booths.js)
import { THREE, FONT, BODY, C, LETTER_COLORS, TOY, canvasTex, rr, fitText, wrapText, clamp01, easeOutBack } from './kit.js';

export const PX = 2048;      // canvas width; the pages measure in u = 1% of the screen height
export const STRIP = 0.125;  // the strip's share of the screen height

/* ---------- drawing ---------- */

const lum = (c) => { const k = new THREE.Color(c); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; };
/** Ink or white, whichever reads best on this colour. */
export const on = (color) => (lum(color) > 0.6 ? TOY.ink : '#ffffff');

/** One line of text, shrunk to fit maxW. */
export function put(x, text, X, Y, maxW, size, color, { font = FONT, weight = '', align = 'center' } = {}) {
  x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = color;
  const s = fitText(x, text, maxW, size, font, weight);
  x.fillText(text, X, Y + s * 0.04);
}
export function block(x, [X, Y, W, H], color, r) { x.fillStyle = color; rr(x, X, Y, W, H, r); x.fill(); }
/** Words wrapped into a box round (cx, cy). */
export function para(x, text, cx, cy, maxW, maxH, size, color, o = {}) {
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color;
  const { lines, lh, size: s } = wrapText(x, text, maxW, maxH, size, o);
  lines.forEach((l, i) => x.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * lh + s * 0.04));
}
/** An answer from the left, its middle at cy: on one line, or two when that would get too small to read. */
export function putLines(x, text, X, cy, maxW, maxH, size, u, color = '#fff') {
  const o = { font: BODY, weight: '900' }, one = fitText(x, text, maxW, size, BODY, '900');
  if (one >= 5.6 * u) { put(x, text, X, cy, maxW, one, color, { ...o, align: 'left' }); return; }
  const w = wrapText(x, text, maxW, maxH * 0.96, 7 * u, { ...o, maxLines: 2, min: 3.4 * u, lh: 1.02 });
  x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = color;
  w.lines.forEach((l, i) => x.fillText(l, X, cy + (i - (w.lines.length - 1) / 2) * w.lh + w.size * 0.04));
}
/** Pills in a row from the top left: [text, colour]. */
export function drawChips(x, u, y, chips, X = 3.6 * u, maxW = 90 * u) {
  x.font = `${6.2 * u}px ${FONT}`;
  const ws = chips.map(([text]) => Math.min(maxW, x.measureText(text).width + 6 * u)), over = X + ws.reduce((a, w) => a + w + 2 * u, -2 * u) - 173.3 * u;
  if (over > 0) { const i = ws.indexOf(Math.max(...ws)); ws[i] = Math.max(16 * u, ws[i] - over); } // a very long name: that chip gets smaller letters
  chips.forEach(([text, color], i) => {
    const w = ws[i];
    block(x, [X, y, w, 9.4 * u], color, 4.7 * u);
    put(x, text, X + w / 2, y + 4.7 * u, w - 4 * u, 6.2 * u, on(color));
    X += w + 2 * u;
  });
}

/** Who picked this answer: name tags at its right end (many players: how many of each team). */
function drawTags(x, u, right, Y, ah, maxW, tags, slim) {
  const many = tags.length > 4;
  if (many) {
    const by = new Map();
    for (const t of tags) by.set(t.color, (by.get(t.color) || 0) + 1);
    tags = [...by].map(([color, n]) => ({ name: `×${n}`, color }));
  }
  const cols = tags.length > (slim ? 2 : 1) ? 2 : 1, rows = Math.ceil(tags.length / cols), g = 1.2 * u;
  const w = Math.min(cols === 1 && !slim ? 26 * u : many ? 10 * u : 17 * u, (maxW - g * (cols - 1)) / cols), h = rows > 1 ? 5.6 * u : 7.6 * u;
  tags.forEach((t, i) => {
    const X = right - w - (i % cols) * (w + g), y = Y + ah / 2 + (Math.floor(i / cols) - (rows - 1) / 2) * (h + g * 0.8) - h / 2;
    block(x, [X, y, w, h], t.color, h / 2);
    put(x, t.name, X + w / 2, y + h / 2, w * 0.84, h * 0.72, on(t.color));
  });
  return cols * w + (cols - 1) * g;
}

export function drawOptions(x, W, u, y0, options) {
  const pad = 3.6 * u, gap = 2.4 * u, aw = (W - pad * 2 - gap) / 2, ah = 15 * u;
  options.forEach((o, i) => {
    const X = pad + (i % 2) * (aw + gap), Y = y0 + Math.floor(i / 2) * (ah + gap);
    const right = o.state === 'correct', out = o.state === 'faded' || o.state === 'wrong';
    const dim = o.state === 'faded' ? 0.38 : o.state === 'wrong' ? 0.62 : 1;
    x.globalAlpha = dim;
    block(x, [X, Y, aw, ah], right ? '#16a34a' : TOY.tile, 3.4 * u);
    block(x, [X, Y, ah, ah], right ? '#ffffff' : out ? '#6a5aa8' : LETTER_COLORS[i], 3.4 * u);
    put(x, right ? '✓' : o.state === 'wrong' ? '✗' : 'ABCD'[i], X + ah / 2, Y + ah / 2, ah * 0.8, 10 * u, right ? '#16a34a' : '#fff');
    x.globalAlpha = 1;
    const tw = o.tags?.length ? drawTags(x, u, X + aw - 2 * u, Y, ah, aw * 0.46, o.tags, o.text.length > 14) + 2 * u : 0;
    x.globalAlpha = dim;
    putLines(x, o.text, X + ah + 3 * u, Y + ah / 2, aw - ah - 6 * u - tw, ah, 8.6 * u, u);
    x.globalAlpha = 1;
  });
}

/* ---------- the number line (Closest Call, and Wedge Rush's number questions) ---------- */

/** Where the bare line runs across the screen, as shares of the canvas (the "?" slides along it). */
export const RAIL = { from: 0.09, to: 0.91, y: 0.705 };

/** Seconds into the reveal: each guess lands in turn, then the answer. */
export const lineAnswerAt = (n) => 0.5 + Math.min(n, 4) * 0.35;

/**
 * v: { prompt, hint } while everyone guesses, or
 *    { rows: [{ name, color, n, text, best }], dots: [{ n, color }], answer, answerText, year, shown, done }
 */
function drawLine(x, W, u, y0, v) {
  const pad = 3.6 * u, Lh = 33 * u;
  block(x, [pad, y0, W - pad * 2, Lh], TOY.tile, 4.4 * u);
  const rail = (y) => {
    x.strokeStyle = TOY.cream; x.lineWidth = 1.5 * u; x.lineCap = 'round';
    x.beginPath(); x.moveTo(W * RAIL.from, y); x.lineTo(W * RAIL.to, y); x.stroke();
  };
  if (!v.rows) {
    const y = RAIL.y * 100 * u;
    put(x, v.prompt, W / 2, y0 + 5.6 * u, W * 0.84, 7.4 * u, '#fff');
    rail(y);
    put(x, 'LOW', W * RAIL.from, y + 5 * u, 20 * u, 4.6 * u, '#c9bdff', { font: BODY, weight: '900', align: 'left' });
    put(x, 'HIGH', W * RAIL.to, y + 5 * u, 20 * u, 4.6 * u, '#c9bdff', { font: BODY, weight: '900', align: 'right' });
    if (v.hint) put(x, v.hint, W / 2, y0 + Lh - 4.4 * u, W * 0.6, 4.8 * u, C.sun, { font: BODY, weight: '900' });
    return;
  }
  // Guesses and answer on 4–96% of the line; a wide spread (not of years) uses a log scale, like the 2D stage
  const vals = [v.answer, ...v.rows.map((r) => r.n), ...v.dots.map((d) => d.n)];
  const lo = Math.min(...vals), hi = Math.max(...vals), log = !v.year && lo > 0 && hi / lo > 20;
  const f = (n) => (log ? Math.log10(n) : n);
  let a = f(lo), b = f(hi);
  if (a === b) { a -= 1; b += 1; }
  const p = (b - a) * 0.08;
  const X = (n) => W * (RAIL.from + (RAIL.to - RAIL.from) * clamp01((f(n) - a + p) / (b - a + 2 * p)));
  const y = y0 + 20.4 * u, dot = (cx, r, color) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, y, r + 0.45 * u, 0, 7); x.fill(); x.fillStyle = color; x.beginPath(); x.arc(cx, y, r, 0, 7); x.fill(); };
  rail(y);
  if (log) put(x, 'big numbers: not to scale', W - pad - 3 * u, y0 + Lh - 3.6 * u, 40 * u, 3.6 * u, '#a99be8', { font: BODY, weight: '800', align: 'right' });
  if (!v.rows.length) put(x, 'Nobody guessed!', W / 2, y0 + 8 * u, W * 0.8, 9 * u, '#fff');
  if (v.done) for (const d of v.dots) dot(X(d.n), 0.8 * u, d.color);
  // Two rows of flags, taken in turn, pushed apart so none cover each other
  const ph = 6.8 * u, side = pad + 2 * u, pills = v.rows.map((r, i) => {
    x.font = `900 ${4.9 * u}px ${BODY}`;
    const label = `${r.name} · ${r.text}`;
    return { ...r, i, label, row: i % 2, w: Math.min(W * 0.4, x.measureText(label).width + 5 * u), at: X(r.n) };
  });
  for (const row of [0, 1]) {
    const l = pills.filter((q) => q.row === row);
    l.forEach((q, i) => { q.x = Math.max(side + q.w / 2, i ? l[i - 1].x + l[i - 1].w / 2 + q.w / 2 + u : 0, q.at); });
    for (let i = l.length - 1; i >= 0; i--) l[i].x = Math.min(l[i].x, i < l.length - 1 ? l[i + 1].x - l[i + 1].w / 2 - l[i].w / 2 - u : W - side - l[i].w / 2);
  }
  const live = pills.filter((q) => q.i < v.shown);
  const py = (q) => y0 + (q.row ? 9.4 : 1.8) * u;
  for (const q of live) {
    x.strokeStyle = q.color; x.lineWidth = 0.8 * u;
    x.beginPath(); x.moveTo(q.x, py(q) + ph); x.lineTo(q.at, y); x.stroke();
  }
  for (const q of live) {
    dot(q.at, 1.3 * u, q.color);
    block(x, [q.x - q.w / 2 - 0.35 * u, py(q) - 0.35 * u, q.w + 0.7 * u, ph + 0.7 * u], v.done && q.best ? C.sun : TOY.tile, ph / 2);
    block(x, [q.x - q.w / 2, py(q), q.w, ph], q.color, ph / 2);
    put(x, q.label, q.x, py(q) + ph / 2, q.w - 3 * u, 4.9 * u, on(q.color), { font: BODY, weight: '900' });
  }
  if (!v.done) return;
  const at = X(v.answer);
  x.font = `${7 * u}px ${FONT}`;
  const aw = Math.min(W * 0.6, x.measureText(v.answerText).width + 8 * u), ax = Math.max(side + aw / 2, Math.min(W - side - aw / 2, at));
  x.fillStyle = '#22c55e';
  x.beginPath(); x.moveTo(at, y - 2.6 * u); x.lineTo(at + 1.9 * u, y + 3.6 * u); x.lineTo(at - 1.9 * u, y + 3.6 * u); x.fill();
  block(x, [ax - aw / 2, y + 2.6 * u, aw, 9 * u], '#22c55e', 4.5 * u);
  put(x, v.answerText, ax, y + 7.1 * u, aw - 4 * u, 7 * u, '#fff');
}

/* ---------- pages every game can use ---------- */

/** Question with four answers (options) or a number line (line). */
export function drawQuestion(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, qy = pad + 11.4 * u, qh = 35 * u;
  drawChips(x, u, pad, v.chips);
  block(x, [pad, qy, W - pad * 2, qh], '#ffffff', 4.4 * u);
  const side = v.beside ? qh : 0; // beside(x, cx, cy, r) draws who it's about, left of the question
  if (side) v.beside(x, pad + 3 * u + qh * 0.42, qy + qh / 2, qh * 0.42);
  para(x, v.q, (W + side) / 2, qy + qh / 2, W - pad * 2 - 8 * u - side, qh - 4 * u, 14.5 * u, TOY.ink, { maxLines: 3, min: 44 });
  const y0 = qy + qh + 2.4 * u;
  if (v.line) drawLine(x, W, u, y0, v.line);
  else drawOptions(x, W, u, y0, v.options || []);
}

/** Beside the wheel (which covers the left half): what's being played for, then where it landed. */
function drawSpin(x, W, H, v) {
  const u = H / 100, cx = W * 0.735, mw = W * 0.45;
  if (v.cat) {
    block(x, [cx - 16 * u, 8 * u, 32 * u, 32 * u], TOY.cream, 8 * u); // some icons are dark: give them a light card
    x.font = `${22 * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TOY.ink;
    x.fillText(v.cat.icon, cx, 25.4 * u);
    block(x, [cx - mw / 2, 44 * u, mw, 28 * u], v.cat.color, 5 * u);
    para(x, v.cat.name, cx, 58 * u, mw * 0.88, 24 * u, 14 * u, on(v.cat.color), { maxLines: 2, min: 40, lh: 1 });
    return;
  }
  para(x, v.title, cx, 34 * u, mw, 34 * u, 19 * u, C.sun, { maxLines: 2, min: 50, lh: 1.02 });
  para(x, v.sub, cx, 60 * u, mw, 20 * u, 8 * u, '#fff', { font: BODY, weight: '900', maxLines: 2, min: 30 });
}

/** A title, a line under it, and big cards: [{ icon, title, sub, color }]. */
function drawCards(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, gap = 2.6 * u, n = v.cards.length, cw = (W - pad * 2 - gap * (n - 1)) / n;
  drawChips(x, u, pad, v.chips || []);
  put(x, v.title, W / 2, 22 * u, W * 0.92, 14 * u, v.titleColor || C.sun);
  put(x, v.sub, W / 2, 34 * u, W * 0.9, 7 * u, '#fff', { font: BODY, weight: '900' });
  v.cards.forEach((c, i) => {
    const X = pad + i * (cw + gap), cx = X + cw / 2, ink = on(c.color);
    block(x, [X, 41 * u, cw, 43.5 * u], c.color, 5 * u);
    x.font = `${17 * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    x.fillText(c.icon, cx, 53 * u);
    para(x, c.title, cx, (c.sub ? 68 : 72) * u, cw * 0.88, (c.sub ? 11 : 20) * u, 10.5 * u, ink, { maxLines: c.sub ? 1 : 2, min: 30, lh: 1.02 });
    if (c.sub) put(x, c.sub, cx, 78 * u, cw * 0.86, 6.4 * u, ink, { font: BODY, weight: '900' });
  });
}

/** Two names head to head. */
function drawVersus(x, W, H, v) {
  const u = H / 100, bw = W * 0.4, y = 32 * u, bh = 32 * u;
  put(x, v.title, W / 2, 17 * u, W * 0.92, 15 * u, C.sun);
  [[v.a, W * 0.235], [v.b, W * 0.765]].forEach(([p, cx]) => {
    block(x, [cx - bw / 2, y, bw, bh], p.color, 6 * u);
    para(x, p.name, cx, y + bh / 2, bw * 0.88, bh * 0.84, 15 * u, on(p.color), { maxLines: 2, min: 40, lh: 1.02 });
  });
  x.fillStyle = '#fff'; x.beginPath(); x.arc(W / 2, y + bh / 2, 9.5 * u, 0, 7); x.fill();
  put(x, 'VS', W / 2, y + bh / 2, 16 * u, 10 * u, '#ff4757');
  put(x, v.sub, W / 2, 75 * u, W * 0.92, 7 * u, '#fff', { font: BODY, weight: '900' });
}

/** The winner. */
function drawWinner(x, W, H, v) {
  const u = H / 100;
  put(x, v.title, W / 2, 18 * u, W * 0.92, 19 * u, C.sun);
  block(x, [W * 0.1, 33 * u, W * 0.8, 31 * u], v.color, 6 * u);
  para(x, v.name, W / 2, 48.5 * u, W * 0.72, 27 * u, 23 * u, on(v.color), { maxLines: 2, min: 50, lh: 1 });
  put(x, v.sub, W / 2, 75 * u, W * 0.92, 8 * u, '#fff', { font: BODY, weight: '900' });
}

const PAGES = { question: drawQuestion, spin: drawSpin, cards: drawCards, versus: drawVersus, winner: drawWinner, blank: () => {} };

/* ---------- the screen itself ---------- */

/**
 * Fills a w × h screen face. o: { view, strip, pages?: the game's own pages,
 *   props?: { name: { group, tick({ ...ctx, t, still, s, on }) } }, on: its page is up,
 *   turn?(from, to, s, t): called when the page is about to change; returns seconds to hold it }
 */
export function bigScreen(w, h, { view, strip, pages = {}, props = {}, turn = () => 0 }) {
  const DRAW = { ...PAGES, ...pages };
  const group = new THREE.Group();
  const H = Math.round(PX * h / w), sh = h * STRIP;
  const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...o });
  group.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(null, { color: TOY.screen })));

  const page = canvasTex(PX, H);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(page, { transparent: true }));
  face.position.z = 0.006;
  group.add(face);

  // The strip: a solid bar that drains as time runs out, with the words on top
  const bottom = new THREE.Group();
  bottom.position.set(0, -h / 2 + sh / 2 + 0.05, 0.012); // clear of the frame's edge
  group.add(bottom);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(w, sh), flat(null));
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(1, sh), flat(null));
  bar.position.z = 0.004;
  const words = canvasTex(PX, Math.round(PX * sh / w));
  const label = new THREE.Mesh(new THREE.PlaneGeometry(w, sh), flat(words, { transparent: true }));
  label.position.set(0, 0.03, 0.008);
  bottom.add(under, bar, label);

  const objects = Object.entries(props).map(([name, p]) => { p.group.visible = false; group.add(p.group); return { name, p, shown: 0 }; });

  let cur = null, sig = '', next = null, flipAt = -99, holding = false, stripSig = '', tone = '';
  let state = null, ctx = {}, lastT = 0;
  const draw = (v) => page.redraw((x, W, HH) => DRAW[v.draw](x, W, HH, v));

  function update(s, c) {
    state = s; ctx = c;
    const t = c.t, v = view(s, c), vs = JSON.stringify(v);
    if (!cur) { cur = v; sig = vs; draw(v); } // first picture: no flip
    else if (vs !== sig) {
      sig = vs;
      if (v.key === (next || cur).key) { if (next) next = v; else { cur = v; draw(v); } }
      else {
        const hold = next ? 0 : turn(cur, v, s, t);
        holding = hold > 0;
        next = v;
        flipAt = t + hold;
      }
    }
    if (holding && next) return; // the strip keeps its words until the new page is really up
    const st = strip(s, c.now, c);
    const secs = st.left === undefined ? '' : String(Math.ceil(st.left / 1000));
    const ss = `${st.text}|${st.color}|${secs}`;
    tone = st.tone || '';
    if (ss !== stripSig) {
      stripSig = ss;
      bar.material.color.set(st.color);
      under.material.color.set(st.color).multiplyScalar(0.42);
      const edge = lum(st.color) > 0.5 ? 12 : 0; // pale colours: white words get a dark outline
      words.redraw((x, W, HH) => {
        const say = (text, X, maxW, size) => {
          if (edge) { x.lineWidth = edge; x.lineJoin = 'round'; x.strokeStyle = TOY.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; const z = fitText(x, text, maxW, size); x.strokeText(text, X, HH / 2 + z * 0.04); }
          else { x.shadowColor = 'rgba(20,6,60,0.55)'; x.shadowOffsetY = 5; }
          put(x, text, X, HH / 2, maxW, size, '#fff');
        };
        say(st.text, W / 2, W - (secs ? 480 : 160), HH * 0.7);
        if (secs) say(secs, W - 150, 150, HH * 0.74); // room for the "go!" pulse
      });
    }
    const k = st.left === undefined ? 1 : clamp01(st.left / st.total);
    bar.scale.x = Math.max(0.0001, w * k);
    bar.position.x = -w / 2 + (w * k) / 2;
  }

  function tick(t, still = false) {
    const dt = Math.min(0.1, Math.max(0, t - lastT));
    lastT = t;
    // Turn the page: the picture folds shut, changes, and folds open again
    const f = clamp01((t - flipAt) / 0.34);
    if (next && f >= 0.5) { cur = next; next = null; holding = false; draw(cur); }
    face.scale.y = still || flipAt < 0 || f <= 0 || f >= 1 ? 1 : Math.max(0.001, Math.abs(1 - 2 * f));
    for (const o of objects) {
      const here = cur?.prop === o.name && !(next && !holding);
      o.shown = still ? (here ? 1 : 0) : clamp01(o.shown + (here ? dt / 0.45 : -dt / 0.2));
      o.p.group.visible = o.shown > 0;
      if (o.shown > 0) o.p.group.scale.setScalar(Math.max(0.001, here ? easeOutBack(o.shown) : o.shown));
      if (state) o.p.tick({ ...ctx, t, still, s: state, on: here });
    }
    label.scale.setScalar(tone === 'go' && !still ? 1 + Math.abs(Math.sin(t * 5)) * 0.06 : 1);
  }

  return { group, update, tick };
}
