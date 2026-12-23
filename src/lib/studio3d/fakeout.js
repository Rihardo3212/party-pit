// Fake Out on the booth stage: a true fact with a hole in it. Everyone's lie arrives in a sealed envelope,
// the answers go up, and then a big card turns over for every lie that worked: whose it was, and who
// fell for it. The liar's nose gives them away (emoter.js), and the last card is the truth.
import { FONT, C, TOY } from './kit.js';
import { bigScreen, put, putLines, block, drawChips } from './screen.js';
import { mailProp, cardProp } from './props.js';
import { leaderOf } from './characters.js';
import { STRIPS } from './strips.js';
import { POINTS } from '../../engine/fakeout.js';

const LIE = '#ff4757', HOUSE = '#8b5cf6', TRUTH = '#16a34a';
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
    putLines(x, text, X + ah + 2.4 * u, Y + ah / 2, aw - ah - 5 * u, ah, Math.min(8.6 * u, ah * 0.7), u);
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

const mail = mailProp({
  round: (s) => s.fake?.round, seal: '🤥', stamp: 'TOP SECRET',
  list: (s) => s.unitOrder.map((id) => ({ id, booth: id, ...U(s, id) })), sent: (s, id) => !!s.fake.lies[id]
});

function about(s) {
  const f = s.fake, o = cur(s);
  if (!o) return { wait: true, title: '🥁 Who fooled who?', color: TOY.tile };
  const who = pickersOf(s, o.id), all = who.length > 2 && who.length === s.unitOrder.length;
  const names = all ? [{ name: 'Everyone!', color: '#ffffff' }] : who.map((u) => U(s, u)), crowd = Object.values(f.crowd || {}).filter((x) => x === o.id).length;
  if (o.kind === 'truth') return { color: TRUTH, title: '✅ THE TRUTH!', by: [], label: who.length ? 'Found by' : 'Nobody found it 😬', who: names, crowd, points: who.length ? POINTS.truth : 0, each: who.length > 1 ? 'each' : 'points' };
  const by = o.kind === 'lie' ? o.authors.filter((a) => s.units[a]).map((a) => U(s, a)) : [];
  return { color: colorOf(o), title: by.length ? '🤥 A LIE by' : '🏠 Our lie!', by, label: 'Fooled', who: names, crowd, points: by.length ? POINTS.fool * who.length : 0, each: by.length > 1 ? 'each' : 'for the liar' };
}
const card = cardProp({ key: (s) => (s.fake ? `${s.fake.round}|${s.fake.step}` : null), about });

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.fakeout, pages: { fact: drawPage }, props: { mail: mail(), card: card() } });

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
