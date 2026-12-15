// Client-side PNG highlight strip exporter for drawing games (Doodle Dash, Scribble Chain, Memory Sketch).
import { drawStroke } from '../engine/util.js';
import { figureFor } from '../content/sketches.js';
import { kindOf, key, authorOf } from '../engine/scribble.js';

function renderStrokes(ctx, strokes, x, y, size) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.clip();
  const list = Array.isArray(strokes) ? strokes : Object.values(strokes || {});
  const undone = new Set(list.filter((s) => s && s.undo).map((s) => s.undo));
  for (const st of list) {
    if (!st || st.undo || (st.sid && undone.has(st.sid))) continue;
    drawStroke(ctx, st, size);
  }
  ctx.restore();
}

function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  const lines = [];
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > maxW && line) { lines.push(line); line = w; }
    else line = next;
  }
  if (line) lines.push(line);
  const startY = y - ((lines.length - 1) * lineH) / 2;
  lines.slice(0, 5).forEach((l, i) => ctx.fillText(l, cx, startY + i * lineH, maxW));
}

export function canSaveKeepsake(s) {
  const g = s?.settings?.game;
  if (g === 'doodle') return (s.doodle?.history || []).length > 0;
  if (g === 'sketch') return (s.sketch?.history || []).length > 0;
  if (g === 'scribble') return (s.chain?.order || []).length > 0;
  return false;
}

export async function downloadKeepsake(s, db) {
  if (!s || !db || typeof document === 'undefined') return false;
  const g = s.settings.game;
  const cards = [];

  if (g === 'doodle') {
    for (const h of (s.doodle?.history || []).slice(0, 8)) {
      const raw = (await db.get(`rooms/${s.code}/${h.canvas}/s`).catch(() => null)) || {};
      cards.push({
        kind: 'draw',
        strokes: Object.values(raw),
        title: String(h.word || '').toUpperCase(),
        sub: `by ${s.players[h.drawer]?.name || 'Artist'}`
      });
    }
  } else if (g === 'sketch') {
    for (const h of (s.sketch?.history || []).slice(0, 8)) {
      const raw = h.bestPid ? (await db.get(`rooms/${s.code}/${h.path}/${h.bestPid}`).catch(() => null)) : null;
      cards.push({
        kind: 'sketch',
        target: figureFor(h.target),
        strokes: raw ? Object.values(raw) : [],
        title: h.bestPid ? `${s.players[h.bestPid]?.name || 'Player'} · ${h.bestPts || 0}` : 'Memory Sketch',
        sub: `Round ${h.round}`
      });
    }
  } else if (g === 'scribble') {
    const c = s.chain;
    const allDraw = (await db.get(`rooms/${s.code}/${c.path}`).catch(() => null)) || {};
    const chains = Math.min(c.order.length, 3);
    for (let i = 0; i < chains; i++) {
      for (let k = 0; k < c.len; k++) {
        const kd = kindOf(k);
        const by = s.players[authorOf(c, i, k)]?.name || 'Player';
        if (kd === 'draw') {
          cards.push({ kind: 'draw', strokes: allDraw[key(i, k)] || [], title: `Chain ${i + 1}`, sub: `drawn by ${by}` });
        } else {
          cards.push({ kind: 'text', text: c.texts[key(i, k)] || '…', title: `Chain ${i + 1}`, sub: `by ${by}` });
        }
      }
    }
  }

  if (!cards.length) return false;

  const cols = Math.min(4, cards.length);
  const rows = Math.ceil(cards.length / cols);
  const tile = 260;
  const pad = 24;
  const capH = 56;
  const headH = 84;
  const W = pad + cols * (tile + pad);
  const H = headH + pad + rows * (tile + capH + pad);

  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');

  // Party Night backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2a1675');
  grad.addColorStop(1, '#150a3c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const titleMap = { doodle: '✏️ Doodle Dash Highlights', scribble: '🔗 Scribble Chain Highlights', sketch: '🧠 Memory Sketch Highlights' };
  ctx.fillText(`PARTY PIT · ${titleMap[g] || 'Highlights'}`, W / 2, headH / 2 + 4);

  cards.forEach((card, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = pad + col * (tile + pad);
    const y = headH + pad + row * (tile + capH + pad);

    // Card frame
    ctx.fillStyle = '#3b28b0';
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 6, tile + 12, tile + capH + 12, 18);
    ctx.fill();

    if (card.kind === 'draw') {
      renderStrokes(ctx, card.strokes, x, y, tile);
    } else if (card.kind === 'sketch') {
      renderStrokes(ctx, card.target, x, y, tile);
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.rect(0, 0, tile, tile);
      ctx.clip();
      for (const st of card.strokes) drawStroke(ctx, { ...st, c: '#ec4899' }, tile);
      ctx.restore();
    } else {
      ctx.fillStyle = '#140838';
      ctx.fillRect(x, y, tile, tile);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px system-ui, sans-serif';
      wrapText(ctx, `“${card.text}”`, x + tile / 2, y + tile / 2, tile - 24, 28);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(card.title, x + tile / 2, y + tile + 20, tile);
    ctx.fillStyle = '#bcb1ee';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(card.sub, x + tile / 2, y + tile + 42, tile);
  });

  const a = document.createElement('a');
  a.download = `party-pit-${g}-${s.code || 'highlights'}.png`;
  a.href = cv.toDataURL('image/png');
  a.click();
  return true;
}
