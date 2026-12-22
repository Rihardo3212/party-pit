// Brain Board on the big screen of the booth stage: the tile board, the question with its
// answers, and the final round, each drawn flat on one canvas (so words stay sharp and colours
// exact). A picked tile pops out of the screen as a real card before the question comes up.
import { THREE, FONT, BODY, C, LETTER_COLORS, TOY, paint, rbox, canvasTex, rr, fitText, wrapText, clamp01, easeOutBack, easeOutCubic } from './kit.js';
import { stripFor } from './boardtext.js';

const CAT_COLORS = ['#ff4757', '#3e8bff', '#22c55e', '#ffb400', '#a855f7', '#ff7a1a'];
const catColor = (i) => CAT_COLORS[i % CAT_COLORS.length];
const PX = 2048;
const STRIP = 0.125; // the strip's share of the screen height
const HOLD = 1.05;   // seconds the picked card is shown before the question

/* ---------- drawing (u = 1% of the screen height) ---------- */

/** Where every heading and tile sits, in canvas pixels, for any board from 2×1 to 6×5. */
function boardRects(cats, rows, W, H) {
  const u = H / 100, gap = (rows > 4 ? 2.4 : 3.2) * u, pad = 3.6 * u;
  const cw = (W - pad * 2 - gap * (cats - 1)) / cats;
  const area = H * (1 - STRIP) - pad * 1.8;
  const head = Math.min(27 * u, area * (rows > 2 ? 0.27 : 0.4));
  const rh = Math.min(20 * u, (area - head - gap * rows) / rows);
  const y0 = pad + (area - head - rows * (rh + gap)) / 2;
  const x = (c) => pad + c * (cw + gap);
  return { u, head: (c) => [x(c), y0, cw, head], tile: (c, r) => [x(c), y0 + head + gap + r * (rh + gap), cw, rh] };
}

function put(x, text, X, Y, maxW, size, color, { font = FONT, weight = '', align = 'center' } = {}) {
  x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = color;
  const s = fitText(x, text, maxW, size, font, weight);
  x.fillText(text, X, Y + s * 0.04);
}
function block(x, [X, Y, W, H], color, r) { x.fillStyle = color; rr(x, X, Y, W, H, r); x.fill(); }
function para(x, text, cx, cy, maxW, maxH, size, color, o = {}) {
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color;
  const { lines, lh, size: s } = wrapText(x, text, maxW, maxH, size, o);
  lines.forEach((l, i) => x.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * lh + s * 0.04));
}

function drawBoard(x, W, H, v) {
  const R = boardRects(v.cats.length, v.rows, W, H), u = R.u;
  v.cats.forEach((cat, c) => {
    const h = R.head(c);
    block(x, h, catColor(c), 3.4 * u);
    x.font = `${h[3] * 0.36}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    x.fillText(cat.icon || '', h[0] + h[2] / 2, h[1] + h[3] * 0.26);
    para(x, cat.name, h[0] + h[2] / 2, h[1] + h[3] * 0.69, h[2] * 0.92, h[3] * 0.5, 9.5 * u, '#fff', { maxLines: 2, min: 34, lh: 1.02 });
    for (let r = 0; r < v.rows; r++) {
      if (v.used[`${c}-${r}`]) continue;
      const t = R.tile(c, r);
      block(x, t, TOY.tile, 3.2 * u);
      put(x, String((r + 1) * 100), t[0] + t[2] / 2, t[1] + t[3] / 2, t[2] * 0.8, Math.min(t[3] * 0.82, 14 * u), C.sun);
    }
  });
}

function drawChips(x, u, y, chips) {
  let X = 3.6 * u;
  for (const [text, color] of chips) {
    x.font = `${6.2 * u}px ${FONT}`;
    const w = Math.min(90 * u, x.measureText(text).width + 6 * u);
    block(x, [X, y, w, 9.4 * u], color, 4.7 * u);
    put(x, text, X + w / 2, y + 4.7 * u, w - 4 * u, 6.2 * u, color === C.sun ? TOY.ink : '#fff');
    X += w + 2 * u;
  }
}

function drawQuestion(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, qy = pad + 11.4 * u, qh = 35 * u;
  drawChips(x, u, pad, v.chips);
  block(x, [pad, qy, W - pad * 2, qh], '#ffffff', 4.4 * u);
  para(x, v.q, W / 2, qy + qh / 2, W - pad * 2 - 8 * u, qh - 4 * u, 14.5 * u, TOY.ink, { maxLines: 3, min: 44 });
  const gap = 2.4 * u, aw = (W - pad * 2 - gap) / 2, ah = 15 * u, y0 = qy + qh + gap;
  v.options.forEach((o, i) => {
    const X = pad + (i % 2) * (aw + gap), Y = y0 + Math.floor(i / 2) * (ah + gap);
    const right = o.state === 'correct', out = o.state === 'faded' || o.state === 'wrong';
    x.globalAlpha = o.state === 'faded' ? 0.38 : o.state === 'wrong' ? 0.62 : 1;
    block(x, [X, Y, aw, ah], right ? '#16a34a' : TOY.tile, 3.4 * u);
    block(x, [X, Y, ah, ah], right ? '#ffffff' : out ? '#6a5aa8' : LETTER_COLORS[i], 3.4 * u);
    put(x, right ? '✓' : o.state === 'wrong' ? '✗' : 'ABCD'[i], X + ah / 2, Y + ah / 2, ah * 0.8, 10 * u, right ? '#16a34a' : '#fff');
    const tagW = o.by ? aw * 0.3 : 0;
    put(x, o.text, X + ah + 3 * u, Y + ah / 2, aw - ah - 6 * u - tagW, 8.6 * u, '#fff', { font: BODY, weight: '900', align: 'left' });
    x.globalAlpha = 1;
    if (o.by) {
      block(x, [X + aw - tagW - 2 * u, Y + ah * 0.22, tagW, ah * 0.56], o.by.color, ah * 0.28);
      put(x, o.by.name, X + aw - tagW / 2 - 2 * u, Y + ah / 2, tagW * 0.86, 5.6 * u, '#fff');
    }
  });
}

function drawFinalBet(x, W, H, v) {
  const u = H / 100;
  put(x, 'FINAL ROUND', W / 2, 21 * u, W * 0.9, 24 * u, C.sun);
  put(x, 'The category is', W / 2, 40 * u, W * 0.8, 7 * u, '#fff', { font: BODY, weight: '900' });
  block(x, [W * 0.09, 46 * u, W * 0.82, 23 * u], '#ffffff', 5 * u);
  put(x, `${v.icon} ${v.cat}`.trim(), W / 2, 57.5 * u, W * 0.74, 15 * u, TOY.ink);
  put(x, 'Bet up to your score, or up to 500 if you’re low.', W / 2, 78 * u, W * 0.86, 6.2 * u, '#d8ceff', { font: BODY, weight: '800' });
}

const DRAW = { board: drawBoard, question: drawQuestion, finalBet: drawFinalBet };

/* ---------- game state → what the screen shows ---------- */

/** key: which page this is (a new key flips the screen over). Everything else: its content. */
function viewOf(s) {
  const cur = s.current, fin = s.final, ph = s.phase;
  if (['question', 'answer', 'reveal'].includes(ph) && cur) {
    const reveal = ph === 'reveal' && cur.correctIndex >= 0;
    return {
      draw: 'question', key: `q${cur.c}-${cur.r}`, q: cur.q,
      chips: [[`${cur.icon || ''} ${cur.cat}`.trim(), catColor(cur.c)], [String(cur.value), C.sun]],
      options: (cur.options || []).map((text, i) => {
        const w = (cur.wrongs || []).find((v) => v.i === i), u = w && s.units[w.uid];
        const state = reveal && i === cur.correctIndex ? 'correct' : w || (reveal && cur.chosen === i) ? 'wrong' : reveal ? 'faded' : 'plain';
        return { text, state, by: u ? { name: u.name, color: u.color } : null };
      })
    };
  }
  if (ph === 'finalBet' && fin) return { draw: 'finalBet', key: 'bet', icon: fin.icon || '', cat: fin.cat };
  if ((ph === 'finalQ' || ph === 'finalReveal') && fin) {
    const shown = ph === 'finalReveal' && fin.revealIdx >= 0 && fin.correctIndex != null;
    return {
      draw: 'question', key: 'final', q: fin.q, chips: [['Final', C.sun], [`${fin.icon || ''} ${fin.cat}`.trim(), '#ff4757']],
      options: (fin.options || []).map((text, i) => ({ text, state: !shown ? 'plain' : i === fin.correctIndex ? 'correct' : 'faded', by: null }))
    };
  }
  return { draw: 'board', key: 'board', cats: s.board?.cats || [], rows: s.board?.rows || 0, used: s.board?.used || {} };
}

/* ---------- the screen itself ---------- */

/** Fills a w × h screen face. group sits on the front of the screen's frame. */
export function boardScreen(w, h) {
  const group = new THREE.Group();
  const H = Math.round(PX * h / w), sh = h * STRIP;
  const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...o });
  group.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(null, { color: TOY.screen })));

  const page = canvasTex(PX, H);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(page, { transparent: true }));
  face.position.z = 0.006;
  group.add(face);

  // The strip: a solid bar that drains as time runs out, with the words on top
  const strip = new THREE.Group();
  strip.position.set(0, -h / 2 + sh / 2 + 0.05, 0.012); // clear of the frame's edge
  group.add(strip);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(w, sh), flat(null));
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(1, sh), flat(null));
  bar.position.z = 0.004;
  const wordsH = Math.round(PX * sh / w);
  const words = canvasTex(PX, wordsH);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(w, sh), flat(words, { transparent: true }));
  label.position.set(0, 0.03, 0.008);
  strip.add(under, bar, label);

  // The picked tile, as a card in front of the screen
  const card = new THREE.Group();
  card.visible = false;
  const cardMat = paint('#ffffff');
  const cardTex = canvasTex(800, 480);
  const cardFace = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.98), flat(cardTex, { transparent: true }));
  cardFace.position.z = 0.14;
  card.add(rbox(3.5, 2.1, 0.26, 0.26, cardMat), cardFace);
  group.add(card);

  let view = null, sig = '', next = null, flipAt = -99, flipped = true, pick = null, stripSig = '', tone = '';

  const draw = (v) => page.redraw((x, W, HH) => DRAW[v.draw](x, W, HH, v));

  function update(s, { t, now }) {
    const v = viewOf(s), vs = JSON.stringify(v);
    if (!view) { view = v; sig = vs; draw(v); } // first picture: no flip
    else if (vs !== sig) {
      sig = vs;
      if (v.key === (next || view).key) { if (next) next = v; else { view = v; draw(v); } }
      else {
        const cur = s.current;
        const fromBoard = view.draw === 'board' && v.key.startsWith('q') && cur;
        if (fromBoard) startPick(s, cur, t);
        next = v; flipped = false;
        flipAt = fromBoard ? t + HOLD : t;
      }
    }
    // The strip keeps the board's words until the question is really up
    if (pick && next) return;
    const st = stripFor(s);
    const left = st.until ? Math.max(0, st.until - now) : null;
    const secs = left === null ? '' : String(Math.ceil(left / 1000));
    const ss = `${st.text}|${st.color}|${secs}`;
    tone = st.tone || '';
    if (ss !== stripSig) {
      stripSig = ss;
      bar.material.color.set(st.color);
      under.material.color.set(st.color).multiplyScalar(0.42);
      words.redraw((x, W, HH) => {
        x.shadowColor = 'rgba(20,6,60,0.55)'; x.shadowOffsetY = 5;
        put(x, st.text, W / 2, HH / 2, W - 420, HH * 0.7, '#fff');
        if (secs) put(x, secs, W - 100, HH / 2, 150, HH * 0.74, '#fff');
      });
    }
    const k = left === null ? 1 : clamp01(left / st.total);
    bar.scale.x = Math.max(0.0001, w * k);
    bar.position.x = -w / 2 + (w * k) / 2;
  }

  function startPick(s, cur, t) {
    const [X, Y, W2, H2] = boardRects(s.board.cats.length, s.board.rows, PX, H).tile(cur.c, cur.r);
    pick = { at: t, x: ((X + W2 / 2) / PX - 0.5) * w, y: (0.5 - (Y + H2 / 2) / H) * h, k: (W2 / PX) * w / 3.5 };
    cardMat.color.set(catColor(cur.c));
    cardTex.redraw((x, W, HH) => {
      put(x, `${cur.icon || ''} ${cur.cat}`.trim(), W / 2, HH * 0.24, W * 0.92, 84, '#fff');
      x.shadowColor = 'rgba(40,10,80,0.35)'; x.shadowOffsetY = 8;
      put(x, String(cur.value), W / 2, HH * 0.63, W * 0.9, 250, '#fff');
    });
  }

  function tick(t, still = false) {
    // Turn the page: the picture folds shut, changes, and folds open again
    const f = clamp01((t - flipAt) / 0.34);
    if (next && f >= 0.5) { view = next; next = null; flipped = true; draw(view); }
    face.scale.y = still || flipAt < 0 ? 1 : f <= 0 || f >= 1 ? 1 : Math.max(0.001, Math.abs(1 - 2 * f));
    card.visible = !!pick;
    if (pick) {
      const a = clamp01((t - pick.at) / 0.5), out = clamp01((t - pick.at - HOLD) / 0.22);
      const e = still ? 1 : easeOutBack(a), m = still ? 1 : easeOutCubic(a);
      card.position.set(pick.x * (1 - m), pick.y * (1 - m) + 0.25 * m, 0.1 + 1.1 * m);
      card.scale.setScalar(Math.max(0.001, (pick.k + (1.25 - pick.k) * e) * (1 - out)));
      card.rotation.y = still ? 0 : (1 - m) * -0.7;
      if (out >= 1) pick = null;
    }
    label.scale.setScalar(tone === 'go' && !still ? 1 + Math.abs(Math.sin(t * 5)) * 0.06 : 1);
  }

  return { group, update, tick };
}
