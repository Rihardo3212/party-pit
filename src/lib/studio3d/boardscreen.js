// Brain Board on the big screen: the tile board, the question with its answers, and the final
// round. A picked tile pops out of the screen as a real card before the question comes up.
import { THREE, FONT, BODY, C, TOY, paint, rbox, canvasTex, clamp01, easeOutBack, easeOutCubic } from './kit.js';
import { bigScreen, put, block, para, PX, STRIP } from './screen.js';
import { STRIPS } from './strips.js';

const CAT_COLORS = ['#ff4757', '#3e8bff', '#22c55e', '#ffb400', '#a855f7', '#ff7a1a'];
const catColor = (i) => CAT_COLORS[i % CAT_COLORS.length];
const HOLD = 1.05; // seconds the picked card is shown before the question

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

function drawFinalBet(x, W, H, v) {
  const u = H / 100;
  put(x, 'FINAL ROUND', W / 2, 21 * u, W * 0.9, 24 * u, C.sun);
  put(x, 'The category is', W / 2, 40 * u, W * 0.8, 7 * u, '#fff', { font: BODY, weight: '900' });
  block(x, [W * 0.09, 46 * u, W * 0.82, 23 * u], '#ffffff', 5 * u);
  put(x, `${v.icon} ${v.cat}`.trim(), W / 2, 57.5 * u, W * 0.74, 15 * u, TOY.ink);
  put(x, 'Bet up to your score, or up to 500 if you’re low.', W / 2, 78 * u, W * 0.86, 6.2 * u, '#d8ceff', { font: BODY, weight: '800' });
}

function view(s) {
  const cur = s.current, fin = s.final, ph = s.phase;
  if (['question', 'answer', 'reveal'].includes(ph) && cur) {
    const reveal = ph === 'reveal' && cur.correctIndex >= 0;
    return {
      draw: 'question', key: `q${cur.c}-${cur.r}`, q: cur.q,
      chips: [[`${cur.icon || ''} ${cur.cat}`.trim(), catColor(cur.c)], [String(cur.value), C.sun]],
      options: (cur.options || []).map((text, i) => {
        const w = (cur.wrongs || []).find((v) => v.i === i), u = w && s.units[w.uid];
        const state = reveal && i === cur.correctIndex ? 'correct' : w || (reveal && cur.chosen === i) ? 'wrong' : reveal ? 'faded' : 'plain';
        return { text, state, tags: u ? [{ name: u.name, color: u.color }] : [] };
      })
    };
  }
  if (ph === 'finalBet' && fin) return { draw: 'finalBet', key: 'bet', icon: fin.icon || '', cat: fin.cat };
  if ((ph === 'finalQ' || ph === 'finalReveal') && fin) {
    const shown = ph === 'finalReveal' && fin.revealIdx >= 0 && fin.correctIndex != null;
    return {
      draw: 'question', key: 'final', q: fin.q, chips: [['Final', C.sun], [`${fin.icon || ''} ${fin.cat}`.trim(), '#ff4757']],
      options: (fin.options || []).map((text, i) => ({ text, state: !shown ? 'plain' : i === fin.correctIndex ? 'correct' : 'faded' }))
    };
  }
  return { draw: 'board', key: 'board', cats: s.board?.cats || [], rows: s.board?.rows || 0, used: s.board?.used || {} };
}

export function screen(w, h) {
  // The picked tile, as a card in front of the screen. It comes and goes by its own clock.
  const holder = new THREE.Group(), card = new THREE.Group(), mat = paint('#ffffff'), tex = canvasTex(800, 480);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.98), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  face.position.z = 0.14;
  card.add(rbox(3.5, 2.1, 0.26, 0.26, mat), face);
  card.visible = false;
  holder.add(card);
  let pick = null;

  function turn(from, to, s, t) {
    const cur = s.current;
    if (from.draw !== 'board' || to.draw !== 'question' || !cur) return 0;
    const H = Math.round(PX * h / w), [X, Y, W2, H2] = boardRects(s.board.cats.length, s.board.rows, PX, H).tile(cur.c, cur.r);
    pick = { at: t, x: ((X + W2 / 2) / PX - 0.5) * w, y: (0.5 - (Y + H2 / 2) / H) * h, k: (W2 / PX) * w / 3.5 };
    mat.color.set(catColor(cur.c));
    tex.redraw((x, W, HH) => {
      put(x, `${cur.icon || ''} ${cur.cat}`.trim(), W / 2, HH * 0.24, W * 0.92, 84, '#fff');
      x.shadowColor = 'rgba(40,10,80,0.35)'; x.shadowOffsetY = 8;
      put(x, String(cur.value), W / 2, HH * 0.63, W * 0.9, 250, '#fff');
    });
    return HOLD;
  }

  const scr = bigScreen(w, h, { view, strip: STRIPS.board, pages: { board: drawBoard, finalBet: drawFinalBet }, turn });
  scr.group.add(holder);
  return {
    ...scr,
    tick(t, still) {
      scr.tick(t, still);
      card.visible = !!pick;
      if (!pick) return;
      const a = clamp01((t - pick.at) / 0.5), out = clamp01((t - pick.at - HOLD) / 0.22);
      const e = still ? 1 : easeOutBack(a), m = still ? 1 : easeOutCubic(a);
      card.position.set(pick.x * (1 - m), pick.y * (1 - m) + 0.25 * m, 0.1 + 1.1 * m);
      card.scale.setScalar(Math.max(0.001, (pick.k + (1.25 - pick.k) * e) * (1 - out)));
      card.rotation.y = still ? 0 : (1 - m) * -0.7;
      if (out >= 1) pick = null;
    }
  };
}
