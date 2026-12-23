// Reflex Rumble on the booth stage: one giant phone does what everybody's own phone does.
import { THREE, FONT, BODY, C, TOY, paint, rbox, canvasTex, clamp01, easeOutBack } from './kit.js';
import { bigScreen, put, para, block, drawChips } from './screen.js';
import { person, prepare, playersOf, progress, booths, drawResults, WIN, LOSE } from './people.js';
import { STRIPS } from './strips.js';
import { GAMES, STOP_HIDE, formatResult } from '../../engine/reflex.js';

const ORANGE = '#f97316';

/* ---------------------------------------------------------------- the big screen */

function drawGame(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, L = pad, mw = 112 * u;
  drawChips(x, u, pad, v.chips);
  if (v.list) {
    if (!v.list.length) { put(x, 'Nobody played! Wake up! 😴', W / 2, 50 * u, W * 0.9, 11 * u, '#fff'); return; }
    drawResults(x, W, u, 15.4, 85.4, v.list);
    return;
  }
  block(x, [L, 15.4 * u, mw, 69.6 * u], '#ffffff', 5 * u);
  x.font = `${17 * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TOY.ink;
  x.fillText(v.icon, L + mw / 2, 27.4 * u);
  put(x, v.name, L + mw / 2, 45 * u, mw * 0.92, 15 * u, ORANGE);
  para(x, v.how, L + mw / 2, 67.6 * u, mw * 0.9, 29 * u, 9 * u, TOY.ink, { font: BODY, weight: '900', maxLines: 4, min: 40, lh: 1.08 });
}

function view(s, ctx) {
  const r = s.reflex, g = r && GAMES[r.game];
  if (!g) return { draw: 'blank', key: 'none' };
  const v = { draw: 'game', key: `r${r.round}`, chips: [['⚡ Reflex Rumble', ORANGE], [`Game ${r.round} of ${r.rounds}`, C.sun]] };
  if (s.phase !== 'rresult') { prepare(s, ctx); return { ...v, prop: 'phone', icon: g.icon, name: g.name, how: g.how }; }
  const all = playersOf(s).filter((p) => r.results[p]).sort((a, b) => (r.points[b] || 0) - (r.points[a] || 0));
  return {
    ...v, key: `r${r.round}r`, chips: [...v.chips, [`${g.icon} ${g.name}`, '#ffffff']],
    list: all.map((p) => { const pts = r.points[p] || 0; return { ...person(s, ctx, p), text: formatResult(r.game, r.results[p]), pts: pts ? `+${pts}` : '', gold: pts === 1000, dim: !pts }; })
  };
}

function phoneProp(w, h) {
  const group = new THREE.Group(), g = new THREE.Group(), PW = 1.86, PH = 3.42, tex = canvasTex(420, 800);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(PW - 0.2, PH - 0.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  const finger = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(256, 256, (x, W, H) => { x.font = `200px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('👆', W / 2, H / 2 + 14); }) }));
  glass.position.z = 0.125;
  g.add(rbox(PW, PH, 0.24, 0.2, paint(TOY.gold)), glass, finger);
  group.add(g);
  group.position.set((146 / 100) * h - w / 2, h / 2 - 0.502 * h, 0.35);
  let sig = '';
  return {
    group,
    tick({ s, t, now, age, still, on: here }) {
      const r = s.reflex;
      if (!r || !here) return;
      const go = s.phase === 'rgo', left = Math.ceil((r.readyUntil - now) / 1000), k = r.game, tap = go && (k === 'mash' || k === 'green') ? 0.5 + 0.5 * Math.sin(t * (k === 'mash' ? 34 : 2)) : 0;
      const secs = Math.floor(age * 30) / 30, n = Math.floor(age * 5.4);
      const look = !go ? [left > 3 ? 'Ready?' : String(Math.max(1, left)), left > 3 ? '#3b26ae' : ORANGE, '']
        : k === 'green' ? ['WAIT…', '#d42d3f', 'not yet…'] : k === 'mash' ? [still ? 'TAP!' : String(n), ORANGE, 'TAP! TAP! TAP!']
        : k === 'stop5' ? [age * 1000 < STOP_HIDE && !still ? secs.toFixed(2) : '?.??', '#3b26ae', 'count in your head'] : ['SHAKE!', '#a855f7', 'shake your phone'];
      if (look.join() !== sig) {
        sig = look.join();
        tex.redraw((x, W, H) => {
          block(x, [0, 0, W, H], look[1], 44);
          put(x, look[0], W / 2, H * (look[2] ? 0.42 : 0.5), W * 0.88, look[0].length < 3 ? 300 : 150, '#fff');
          if (look[2]) put(x, look[2], W / 2, H * 0.68, W * 0.86, 60, '#fff', { font: BODY, weight: '900' });
        });
      }
      const shake = go && k === 'shake' && !still ? 1 : 0, tick = go || still ? 0 : 1 - clamp01((1 - (((r.readyUntil - now) / 1000) % 1)) / 0.3); // a hop every second
      g.position.set(Math.sin(t * 47) * 0.13 * shake, Math.sin(t * 39) * 0.16 * shake + tick * 0.12, 0);
      g.rotation.set(0, -0.28 + (still ? 0 : Math.sin(t * 1.2) * 0.12), -0.07 + Math.sin(t * 43) * 0.2 * shake + (still ? 0 : Math.sin(t * 0.9) * 0.03));
      g.scale.setScalar(1 + (go && !still ? 0.06 * easeOutBack(clamp01(age / 0.3)) : 0));
      finger.visible = go && k !== 'shake';
      finger.position.set(0.42, -0.95 - tap * 0.12, 0.5 + tap * 0.22);
      finger.rotation.z = 0.35;
    }
  };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.reflex, pages: { game: drawGame }, props: { phone: phoneProp(w, h) } });

/* ---------------------------------------------------------------- booths & big moments */

export function podiums(s) {
  const r = s.reflex;
  return booths(s, (uid, mine) => {
    if (!r) return {};
    if (s.phase === 'rready') return { status: 'phones ready…' };
    if (s.phase === 'rgo') return { lit: false, status: mine.length === 1 && r.results[mine[0]]?.foul ? '🚫 too early!' : progress(s, uid, (p) => r.results[p], '⚡ go go go!', '✅ done!') };
    const best = r.best[uid] || mine.find((p) => r.results[p]), pts = r.gained[uid] || 0;
    return { lit: pts === 1000, status: best ? formatResult(r.game, r.results[best]) : '😴 didn’t play', act: pts === 1000 ? WIN : pts ? null : LOSE };
  });
}
export const party = (s) => (s.phase === 'rresult' && Object.values(s.reflex?.points || {}).includes(1000) ? { key: `reflex-${s.reflex.round}`, delay: 0.1, len: 3 } : null);
