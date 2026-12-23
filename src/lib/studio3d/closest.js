// Closest Call on the booth stage: the question on the big screen with a number line under it. A "?"
// slides along it while everyone guesses; then the guesses land one by one, and the answer.
import { THREE, FONT, C, TOY, paint, canvasTex } from './kit.js';
import { bigScreen, RAIL, lineAnswerAt } from './screen.js';
import { STRIPS } from './strips.js';
import { formatNum, questionById } from '../../engine/closest.js';

const playersOf = (s, uid) => Object.keys(s.players || {}).filter((pid) => s.players[pid]?.unit === uid);

/* ---------------------------------------------------------------- the big screen */

/** The "?" that slides along the number line (screen.js props). */
export function puckProp(w, h) {
  const group = new THREE.Group(), puck = new THREE.Group();
  const disc = (r, d, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 48), mat); m.rotation.x = Math.PI / 2; m.castShadow = true; return m; };
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({
    transparent: true, toneMapped: false,
    map: canvasTex(256, 256, (c, W, H) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = TOY.ink; c.font = `210px ${FONT}`; c.fillText('?', W / 2, H / 2 + 10); })
  }));
  mark.position.z = 0.095;
  puck.add(disc(0.28, 0.12, paint(TOY.cream)), disc(0.225, 0.17, paint(TOY.gold)), mark);
  group.add(puck);
  group.position.set(0, (0.5 - RAIL.y) * h, 0.12);
  const reach = (0.5 - RAIL.from) * w * 0.7;
  return { group, tick({ t, still }) { puck.position.x = still ? 0 : Math.sin(t * 1.15) * reach; puck.rotation.z = still ? 0 : Math.cos(t * 1.15) * -0.25; } };
}

function view(s, { age }) {
  const c = s.close, q = c && questionById(c.id);
  if (!q) return { draw: 'blank', key: 'none' };
  const page = {
    draw: 'question', key: `q${c.round}|${c.id}`, q: c.q,
    chips: [[c.year ? '📅 Answer with a year' : `Answer in ${c.unit}`, '#0891b2'], c.double ? [`⚡ Last question: double points!`, C.red] : [`Question ${c.round} of ${c.rounds}`, C.sun]]
  };
  if (s.phase !== 'creveal') {
    return { ...page, prop: 'puck', line: { prompt: c.year ? 'Type a year on your phone!' : `Type your guess in ${c.unit} on your phone!`, hint: '🎲 Double or nothing: 500+ points double, less scores 0' } };
  }
  // A flag for each player, or for each team's best guess (its other guesses are dots)
  const all = s.order.filter((p) => s.players[p]?.unit && c.guesses?.[p] !== undefined);
  const unit = (p) => s.units[s.players[p].unit];
  const color = (p) => (s.teamMode ? unit(p)?.color : s.players[p].color) || '#888888';
  const flag = (p) => !s.teamMode || (c.best?.[s.players[p].unit] ?? all.find((o) => s.players[o].unit === s.players[p].unit)) === p;
  const top = Math.max(0, ...Object.values(c.gained || {}));
  const rows = all.filter(flag).map((p) => {
    const r = c.results?.[p] || {};
    return { name: s.teamMode ? unit(p)?.name || '?' : s.players[p].name, color: color(p), n: c.guesses[p], text: `${formatNum(c.guesses[p], q)}${r.spot ? ' 🎯' : r.bust ? ' 💥' : r.dbl ? ' 🎲' : ''}`, best: top > 0 && c.gained?.[s.players[p].unit] === top };
  }).sort((a, b) => a.n - b.n);
  return { ...page, line: {
    rows, dots: all.filter((p) => !flag(p)).map((p) => ({ n: c.guesses[p], color: color(p) })),
    answer: c.answer, answerText: `✓ ${formatNum(c.answer, q)} ${c.unit || ''}`.trim(), year: c.year,
    shown: Math.min(rows.length, Math.floor((age - 0.15) / 0.35)), done: age >= lineAnswerAt(rows.length)
  } };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.closest, props: { puck: puckProp(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

export function podiums(s) {
  const c = s.close;
  const ph = s.phase;
  const q = c ? questionById(c.id) : null;
  const fmt = (n) => formatNum(n, q);
  const top = Math.max(0, ...s.unitOrder.map((u) => s.units[u]?.score || 0));
  const leaders = s.unitOrder.filter((u) => top > 0 && (s.units[u]?.score || 0) === top);
  const bestPts = c && ph === 'creveal' ? Math.max(0, ...Object.values(c.gained || {})) : 0;

  const out = {};
  for (const uid of s.unitOrder) {
    let status = '';
    let color = '#ffffff';
    let lit = false;
    const members = playersOf(s, uid);

    if (c && ph === 'cguess') {
      const guessed = members.filter((pid) => c.guesses?.[pid] !== undefined);
      const anyDbl = guessed.some((pid) => c.dbl?.[pid]);
      if (members.length > 1) {
        if (!guessed.length) status = 'thinking…';
        else {
          status = `${anyDbl ? '🎲' : '🔒'} ${guessed.length}/${members.length} in`;
          color = guessed.length === members.length ? '#5ef08f' : '#ffffff';
        }
      } else if (guessed.length) {
        status = anyDbl ? '🎲 double!' : '🔒 locked in';
        color = anyDbl ? '#ffd23f' : '#5ef08f';
      } else {
        status = 'thinking…';
      }
    } else if (c && ph === 'creveal') {
      const bestPid = c.best?.[uid] ?? members.find((pid) => c.guesses?.[pid] !== undefined);
      const pts = c.gained?.[uid] || 0;
      if (bestPid && c.guesses?.[bestPid] !== undefined) {
        const n = c.guesses[bestPid];
        const r = c.results?.[bestPid];
        if (r?.bust && pts === 0) {
          status = `${fmt(n)} 💥 Bust!`;
          color = '#ff8a9a';
        } else {
          const badge = r?.spot ? ' 🎯' : r?.dbl ? ' 🎲' : '';
          status = `${fmt(n)}${badge} · +${pts}`;
          lit = bestPts > 0 && pts === bestPts;
          color = r?.spot || lit ? '#ffd23f' : pts > 0 ? '#5ef08f' : '#ffffff';
        }
      } else {
        status = 'no guess';
        color = '#ff8a9a';
      }
    }

    out[uid] = { lit, status, statusColor: color, crown: leaders.length === 1 && leaders[0] === uid };
  }
  return out;
}

export function party(s) {
  const c = s.close;
  if (s.phase !== 'creveal' || !c) return null;
  const anyWon = Object.values(c.gained || {}).some((p) => p > 0);
  if (!anyWon) return null;
  const n = s.teamMode ? new Set(Object.keys(c.guesses || {}).map((p) => s.players[p]?.unit)).size : Object.keys(c.guesses || {}).length;
  return { key: `close-${c.round}`, delay: lineAnswerAt(n), len: 3.4 };
}
