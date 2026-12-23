// The results on the booth stage. The places flip over on the big screen from the bottom up; the
// top two (or more, if tied) stay a secret while the spotlight jumps between their booths; then the
// winner stands on the big screen with a crown, and the awards drop in beside them.
// Everything runs on the times in awards.js, which the sounds, Lewis and the phones follow too.
import { buildCrown3D } from '../mii3d.js';
import { THREE, FONT, BODY, C, TOY, paint, rbox, canvasTex, disposeTree, clamp01, easeOutBack } from './kit.js';
import { bigScreen, put, block, para, drawChips, on } from './screen.js';
import { charsOf, playersCast, toyMii } from './characters.js';
import { pieOf } from './wedge.js';
import { STRIPS, endPlan as plan, ordinal, and } from './strips.js';
import { MODES } from '../modes.js';
import { awardInfo, AWARD_GAP } from '../awards.js';

const MEDAL = { 1: '#ffc400', 2: '#cfd8ea', 3: '#f08a4b' };
const fmt = (n) => Number(n || 0).toLocaleString('en-US').replace('-', '−');
const U = (s, id) => ({ name: s.units[id]?.name || '?', color: s.units[id]?.color || '#888888', score: s.units[id]?.score || 0 });
const namesOf = (s, id) => (s.units[id]?.members || []).map((p) => s.players[p]?.name).filter(Boolean).join(', ');
/** A picture on a flat card: canvas and plane in one. */
function label(w, h, px) {
  const tex = canvasTex(Math.round(w * px), Math.round(h * px));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  return { m, draw: (fn) => tex.redraw(fn) };
}

/* ---------------------------------------------------------------- the places */

function drawRanking(x, W, H, v) {
  const u = H / 100;
  put(x, v.title, W / 2, 14.5 * u, W * 0.92, 14 * u, C.sun);
}

/** One bar per player: "?" until their place is known, then it flips over. */
function rowsProp(w) {
  const group = new THREE.Group(), RW = w - 0.5, TOP = 1.16, BOTTOM = -1.76, GAP = 0.12;
  let rows = [], sig = '';
  function paintRow(r, s, open) {
    const p = U(s, r.id), team = s.teamMode ? namesOf(s, r.id) : '';
    const place = open ? r.place : r.row, medal = MEDAL[place] || '#8f7df0'; // a tie stays a secret too: closed rows just count down
    r.mat.color.set(open ? p.color : TOY.tile);
    r.face.draw((x, W, H) => {
      const ink = open ? on(p.color) : '#fff';
      block(x, [H * 0.16, H * 0.14, H * 1.5, H * 0.72], medal, H * 0.36);
      put(x, s.unitOrder.length === 1 ? '⭐' : ordinal(place), H * 0.91, H * 0.5, H * 1.3, H * 0.5, on(medal));
      if (!open) { put(x, '?', W / 2, H * 0.5, H, H * 0.74, '#b9a9ff'); return; }
      const nw = W * (team ? 0.36 : 0.6);
      put(x, p.name, H * 1.95, H * 0.5, nw, H * 0.6, ink, { align: 'left' });
      if (team) put(x, team, H * 1.95 + nw + H * 0.3, H * 0.52, W * 0.3, H * 0.34, ink, { font: BODY, weight: '900', align: 'left' });
      put(x, fmt(p.score), W - H * 0.35, H * 0.5, W * 0.18, H * 0.62, ink, { align: 'right' });
    });
  }
  return {
    group,
    tick({ s, since, still, t }) {
      const pl = plan(s), list = pl.groups.flatMap((g) => g.ids.map((id) => ({ id, place: g.place })));
      const key = JSON.stringify(list);
      if (key !== sig) {
        sig = key;
        for (const r of rows) { group.remove(r.g); disposeTree(r.g); }
        const n = list.length, rh = Math.min(0.78, (TOP - BOTTOM - GAP * (n - 1)) / n), all = n * rh + (n - 1) * GAP;
        rows = list.map((e, i) => {
          const g = new THREE.Group(), mat = paint(TOY.tile), face = label(RW, rh, 190);
          face.m.position.z = 0.1;
          g.add(rbox(RW, rh, 0.18, 0.16, mat), face.m);
          g.position.set(0, (TOP + BOTTOM) / 2 + all / 2 - rh / 2 - i * (rh + GAP), 0.12);
          group.add(g);
          return { ...e, row: i + 1, g, mat, face, open: null };
        });
      }
      const drum = since >= pl.drum && !still;
      for (const r of rows) {
        const at = pl.shownAt(r.id), open = since >= at, k = clamp01((since - at) / 0.6);
        if (open !== r.open) { r.open = open; paintRow(r, s, open); }
        r.g.rotation.x = open && !still ? (1 - easeOutBack(k)) * Math.PI : 0;
        r.g.position.z = 0.12 + (open && !still ? Math.sin(Math.PI * k) * 0.5 : 0);
        r.g.rotation.z = drum && !open ? Math.sin(t * 38 + r.place * 2) * 0.006 : 0; // the last secrets tremble
      }
    }
  };
}

/* ---------------------------------------------------------------- the winner */

function drawChampion(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, pw = W * 0.385, h = 80.6 * u, X = pad + pw + 3.2 * u, rw = W - X - pad;
  // Their colour, with rays, behind the character
  x.save();
  block(x, [pad, pad, pw, h], v.color, 5 * u);
  x.clip();
  x.fillStyle = 'rgba(255,255,255,0.2)';
  const cx = pad + pw / 2, cy = pad + h * 0.52;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, H, a, a + Math.PI / 12); x.fill(); }
  x.restore();
  drawChips(x, u, pad, v.chips, X, rw);
  para(x, v.title, X + rw / 2, pad + 23 * u, rw, 23 * u, 17 * u, C.sun, { maxLines: 2, min: 44, lh: 1.02 });
  if (!v.big) return;
  put(x, v.big, X + rw / 2, pad + 52 * u, rw, 34 * u, '#fff');
  put(x, 'points', X + rw / 2, pad + 72 * u, rw, 9 * u, '#c9bdff', { font: BODY, weight: '900' });
}

/** What drops in beside the winner: the awards, or the other places when nobody earned one. */
function sideList(s) {
  const awards = (s.results?.awards || []).map((a) => ({ a, info: awardInfo(a.key) })).filter((r) => r.info);
  if (awards.length) {
    return awards.slice(0, 3).map(({ a, info }) => {
      const p = s.players[a.who] || s.units[a.who] || {};
      return { icon: info.icon, title: info.name, sub: info.what(a.value), who: p.name || '?', color: info.color, tag: (s.teamMode && s.units[p.unit]?.color) || p.color || '#888888' };
    });
  }
  const all = plan(s).groups; // winners who share it are listed too, so everyone's name is up there
  return all.slice(all[0]?.ids.length > 1 ? 0 : 1).flatMap((g) => g.ids.map((id) => ({ place: g.place, title: U(s, id).name, who: fmt(U(s, id).score), color: MEDAL[g.place] || '#8f7df0', tag: U(s, id).color }))).slice(0, 4);
}

/** The winner (or winners, or the whole team) on a gold block, their crown, and the cards beside them. */
function champProp(w) {
  const group = new THREE.Group(), stand = new THREE.Group(), RW = 4.94, RH = 0.72, PX = 260;
  stand.position.set(-2.575, -1.74, 0.62);
  const BACK = 1.5; // the height of the back row's step
  const step = (sw, h, y, z, mat) => { const m = rbox(sw, h, 0.9, 0.1, mat); m.position.set(0, y, z); return m; };
  const back = step(2.9, BACK, BACK / 2, -0.55, paint('#3a219e'));
  stand.add(step(3.2, 0.5, 0.25, 0, paint(TOY.set)), step(3.28, 0.1, 0.5, 0.02, paint(TOY.gold)), back);
  const one = label(0.5, 0.42, 200);
  one.m.position.set(0, 0.21, 0.47);
  one.draw((x, W, H) => put(x, '1', W / 2, H / 2, W, H, C.sun));
  const crown = buildCrown3D(THREE);
  stand.add(one.m, crown);
  group.add(stand);
  let people = [], cards = [], sig = '', cardSig = '', top = 2;

  function cast(s, av) {
    const ids = (s.results?.winners || []).flatMap((u) => (s.teamMode ? s.units[u]?.members || [] : [u])).slice(0, 4);
    const looks = charsOf(ids.map((id) => (av[id]?.v ? { ...av[id], mood: undefined } : id)));
    const key = JSON.stringify([ids, looks]);
    if (key === sig) return;
    sig = key;
    for (const p of people) { stand.remove(p.r.holder); p.r.dispose(); }
    const n = ids.length;
    // One in the middle, two side by side, three or four with a back row on the higher step
    const spots = [[[0, 0]], [[-0.68, 0], [0.68, 0]], [[-0.7, 0], [0.7, 0], [0, 1]], [[-0.7, 0], [0.7, 0], [-0.7, 1], [0.7, 1]]][n - 1] || [];
    back.visible = n > 2;
    people = ids.map((id, i) => {
      const r = toyMii(looks[i], { side: 1, rise: 0.4 }), [x, row] = spots[i];
      r.tick(0, 'happy', 'idle', 0, true);
      const box = new THREE.Box3().setFromObject(r.holder), room = n === 1 ? 2.85 : n === 2 ? 2.7 : 1.95;
      const k = Math.min(n === 1 ? 2.05 : n === 2 ? 1.25 : 1.12, room / box.max.y);
      r.holder.scale.setScalar(k);
      r.holder.position.set(x, row ? BACK : 0.57, row ? -0.55 : 0.05);
      stand.add(r.holder);
      return { id, r, y: r.holder.position.y, k, tall: box.max.y * k, phase: i * 1.7 };
    });
    top = Math.max(...people.map((p) => p.y + p.tall), 1);
    crown.scale.setScalar(n === 1 ? 1.25 : 1.45);
  }

  function deal(s) {
    const list = sideList(s), key = JSON.stringify(list);
    if (key === cardSig) return;
    cardSig = key;
    for (const c of cards) { group.remove(c.g); disposeTree(c.g); }
    cards = list.map((r, i) => {
      const g = new THREE.Group(), tight = list.length > 3 ? 0.72 : 1, face = label(RW, RH, PX); // four cards: a bit smaller
      face.m.position.z = 0.09;
      g.add(rbox(RW, RH, 0.16, 0.16, paint(TOY.cream)), face.m);
      g.position.set(1.94, 0.56 - (RH / 2) * tight - i * (RH + 0.1) * tight, 0.14);
      face.draw((x, W, H) => {
        block(x, [5, 5, W - 10, H - 10], TOY.cream, H * 0.2);
        block(x, [H * 0.1, H * 0.1, H * 0.8, H * 0.8], r.color, H * 0.18);
        if (r.icon) { x.font = `${H * 0.5}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(r.icon, H * 0.5, H * 0.53); }
        else put(x, ordinal(r.place), H * 0.5, H * 0.5, H * 0.7, H * 0.4, on(r.color));
        const tw = W * 0.29, tx = W - tw - H * 0.14, lw = tx - H * 1.28;
        put(x, r.title, H * 1.08, H * (r.sub ? 0.34 : 0.5), lw, H * (r.sub ? 0.4 : 0.52), TOY.ink, { align: 'left' });
        if (r.sub) put(x, r.sub, H * 1.08, H * 0.72, lw, H * 0.25, '#6a56b8', { font: BODY, weight: '900', align: 'left' });
        block(x, [tx, H * 0.24, tw, H * 0.52], r.tag, H * 0.26);
        put(x, r.who, tx + tw / 2, H * 0.5, tw * 0.86, H * 0.33, on(r.tag));
      });
      group.add(g);
      return { g, x: 1.94, k: tight };
    });
  }

  return {
    group,
    emote(who, e, t) { return people.find((p) => p.id === who)?.r.emotes.play(e, t) || false; },
    tick({ s, avatars, since, still, t, on: here }) {
      if (!here && !people.length) return;
      cast(s, avatars || {});
      deal(s);
      const pl = plan(s), a = since - pl.win - 0.17; // the page has turned
      people.forEach((p, i) => {
        const k = still ? 1 : clamp01((a - i * 0.12) / 0.7), e = easeOutBack(k); // they spring up out of the block
        p.r.holder.scale.set(p.k * (1.25 - 0.25 * e), Math.max(0.01, p.k * e), p.k * (1.25 - 0.25 * e));
        p.r.tick(t, 'happy', a < 3 ? 'cheer' : 'own', p.phase, still);
      });
      const fall = still ? 1 : clamp01((a - 0.7) / 0.9);
      crown.visible = fall > 0;
      crown.position.set(0, top + 0.22 + Math.abs(Math.cos(fall * Math.PI * 2.5)) * (1 - fall) ** 2 * 2.4 + (still ? 0 : Math.sin(t * 2.2) * 0.03), 0.1);
      crown.rotation.set(0.1, still ? 0 : Math.sin(t * 0.9) * 0.5, 0);
      const from = s.results?.awards?.length ? pl.awards : pl.win + 1.4;
      cards.forEach((c, i) => {
        const k = still ? Number(since >= from) : clamp01((since - from - i * AWARD_GAP / 1000) / 0.5);
        c.g.visible = k > 0;
        c.g.position.x = c.x + (1 - easeOutBack(k)) * 1.6;
        c.g.scale.setScalar((0.4 + 0.6 * k) * c.k);
      });
    }
  };
}

/* ---------------------------------------------------------------- the big screen */

function view(s, { since }) {
  if (!s.results) return { draw: 'blank', key: 'none' };
  const pl = plan(s), m = MODES[s.settings?.game] || MODES.board, w = s.results.winners || [];
  if (since >= pl.win) {
    const names = w.map((id) => U(s, id).name), solo = s.unitOrder.length === 1;
    return {
      draw: 'champion', key: 'champion', prop: 'champ', color: w.length > 1 ? '#7c4dff' : U(s, w[0]).color,
      big: solo && !sideList(s).length ? fmt(U(s, w[0]).score) : '',
      title: w.length > 1 ? 'It’s a tie!' : solo ? `Well played, ${names[0]}!` : `${names[0] || '?'} ${s.teamMode ? 'win' : 'wins'}!`,
      chips: [[`${m.icon} ${m.name}`, m.color], ...(new Set(w.map((id) => U(s, id).score)).size === 1 && !(solo && !sideList(s).length) ? [[`${fmt(U(s, w[0]).score)} points`, C.sun]] : [])]
    };
  }
  const title = since >= pl.drum ? (s.unitOrder.length === 1 ? 'And the score is…' : 'And the winner is…')
    : pl.top.length > 1 && since >= pl.two ? (pl.top.length > 2 ? `Down to the last ${pl.top.length}!` : `It’s down to ${and(pl.top.map((id) => U(s, id).name))}!`)
    : 'The results are in…';
  return { draw: 'ranking', key: 'ranking', prop: 'rows', title };
}

export function screen(w, h) {
  const champ = champProp(w);
  const scr = bigScreen(w, h, { view, strip: STRIPS.end, pages: { ranking: drawRanking, champion: drawChampion }, props: { rows: rowsProp(w), champ } });
  return { ...scr, emote: champ.emote };
}

/* ---------------------------------------------------------------- booths & big moments */

/** During the drum roll the light jumps between the top booths, slower and slower. */
function jump(pl, ctx) {
  const p = clamp01((ctx.since - pl.drum) / (pl.win - pl.drum));
  return Math.floor(13 * (1 - (1 - p) ** 1.8));
}
const phaseOf = (pl, since) => (since >= pl.awards ? 'after' : since >= pl.win ? 'win' : since >= pl.drum ? 'drum' : since >= pl.two ? 'two' : 'low');

/** A score stays a secret until that place is known. */
export function cast(s, av, extra, ctx) {
  const pl = plan(s);
  return playersCast(s, av).map((c) => (ctx.since >= pl.shownAt(c.id) ? c : { ...c, unit: { ...c.unit, score: null } }));
}

export function podiums(s, ctx) {
  const pl = plan(s), ph = phaseOf(pl, ctx.since), done = ph === 'win' || ph === 'after', wedge = s.settings?.game === 'wedge';
  const spot = ph === 'drum' && pl.top.length > 1 && !ctx.still ? pl.top[jump(pl, ctx) % pl.top.length] : null;
  const last = pl.groups.length > 1 ? pl.groups.at(-1) : null, solo = s.unitOrder.length === 1;
  return Object.fromEntries(s.unitOrder.map((uid) => {
    const shown = ctx.since >= pl.shownAt(uid), won = done && pl.groups[0]?.ids.includes(uid), top = pl.top.includes(uid);
    const place = pl.placeOf(uid);
    return [uid, {
      lit: won || (!shown && top && (ph === 'two' || (ph === 'drum' && (!spot || spot === uid)))),
      status: won ? (solo ? '⭐ final score' : '🏆 winner!') : shown ? `${ordinal(place)} place` : top && ph !== 'low' && !solo ? 'still in it!' : '',
      crown: won, count: shown, pie: wedge ? pieOf(s.units[uid]) : null,
      act: won ? ['happy', 'cheer'] : shown && last?.ids.includes(uid) ? ['sad', 'sulk'] : done ? ['happy', 'clap'] : !shown && ph === 'drum' && top ? ['shock', 'idle'] : ['idle', 'idle']
    }];
  }));
}

export function step(s, ctx) {
  const pl = plan(s), ph = phaseOf(pl, ctx.since);
  return `${ph}${ph === 'drum' ? jump(pl, ctx) : ''}${s.unitOrder.filter((u) => ctx.since >= pl.shownAt(u)).length}`;
}

/** Nobody loses quietly: last place floods their booth, and whoever just missed out can't believe it. */
export function acts(s, ctx) {
  const pl = plan(s), out = [], first = (g) => { const u = g?.ids[0]; return s.units[u]?.members?.[0] || u; };
  const at = (g, e, from, n) => { if (g && ctx.since >= from && ctx.since < from + 1.5) out.push({ key: `${ctx.phaseT}-${n}`, who: first(g), e }); };
  if (pl.groups.length > 2) at(pl.groups.at(-1), '😭', pl.shownAt(pl.groups.at(-1).ids[0]), 'last');
  if (pl.groups.length > 1) at(pl.groups[1], '😱', pl.win, 'second');
  return out;
}

export function party(s, ctx) {
  return ctx.since >= plan(s).win ? { key: 'win', delay: 0.1, len: 8, again: 2.6 } : null;
}

export function spotlight(s, ctx) {
  const pl = plan(s), ph = phaseOf(pl, ctx.since);
  return ph === 'drum' && !ctx.still && 'roam';
}
