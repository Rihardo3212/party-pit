// Party Mix on the booth stage, between two mini games: last place picks the next one, what it is and
// how it works, and what the last one was worth.
import { FONT, BODY, C } from './kit.js';
import { bigScreen, put, para, drawChips, on } from './screen.js';
import { cardsProp } from './cards.js';
import { drawIntro, stepsProp } from './intro.js';
import { person, prepare, drawResults, membersOf, booths, WIN, LOSE } from './people.js';
import { STRIPS } from './strips.js';
import { MODES } from '../modes.js';

const PINK = '#ff4f8b';

function drawChoose(x, W, H, v) {
  const u = H / 100;
  drawChips(x, u, 3.6 * u, v.chips);
  put(x, v.title, W / 2, 22.4 * u, W * 0.92, 13 * u, C.sun);
  put(x, v.sub, W / 2, 33.4 * u, W * 0.9, 6.4 * u, '#fff', { font: BODY, weight: '900' });
}
function drawScore(x, W, H, v) {
  const u = H / 100;
  drawChips(x, u, 3.6 * u, v.chips);
  drawResults(x, W, u, 15.4, 85.4, v.list);
}

function view(s, ctx) {
  const x = s.mix, mode = MODES[x?.mode], chips = [['🎉 Party Mix', PINK], [`Game ${x?.round} of ${x?.rounds}`, C.sun]];
  if (!x) return { draw: 'blank', key: 'none' };
  prepare(s, ctx);
  if (s.phase === 'mchoose' && s.units[x.chooser]) return { draw: 'choose', key: `c${x.round}`, prop: 'cards', chips, title: `${s.units[x.chooser].name} ${s.teamMode ? 'pick' : 'picks'} the next game`, sub: `🫵 Last place picks, on ${s.teamMode ? 'their phones' : 'their phone'}` };
  if (s.phase === 'mpick' && mode) return { draw: 'intro', key: `p${x.round}`, prop: 'steps', icon: mode.icon, name: mode.name, color: mode.color, length: mode.tagline };
  if (s.phase !== 'mscore') return { draw: 'blank', key: 'none' };
  const list = [...s.unitOrder].sort((a, b) => (x.mini[b] || 0) - (x.mini[a] || 0)).map((u) => {
    const pid = membersOf(s, u)[0], pts = x.place[u] || 0;
    return { ...(pid ? person(s, ctx, pid) : { face: null }), name: s.units[u].name, color: s.units[u].color, text: `${x.mini[u] || 0} points`, pts: `+${pts}`, gold: pts === 500, dim: !pts };
  });
  return { draw: 'score', key: `s${x.round}`, chips: [...chips, ...(mode ? [[`${mode.icon} ${mode.name}`, mode.color]] : [])], list };
}

function list(s) {
  const x = s.mix;
  if (s.phase !== 'mchoose' || !x) return [];
  const n = x.options.length, w = Math.min(60, (169.7 - 3 * (n - 1)) / n);
  return x.options.map((id, i) => ({ id: `${x.round}-${id}`, at: [88.46 + (i - (n - 1) / 2) * (w + 3), 62, w, 45], fill: MODES[id].color, wait: 0.35 + i * 0.18, bob: true, tilt: (i - (n - 1) / 2) * -0.02, v: { icon: MODES[id].icon, name: MODES[id].name, tag: MODES[id].tagline, ink: on(MODES[id].color) } }));
}
function drawGame(x, W, H, v, u) {
  x.font = `${15 * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  x.fillText(v.icon, W / 2, 11.4 * u);
  put(x, v.name, W / 2, 25 * u, W * 0.9, 8.6 * u, v.ink);
  para(x, v.tag, W / 2, 36.4 * u, W * 0.88, 14 * u, 5 * u, v.ink, { font: BODY, weight: '900', maxLines: 3, min: 26, lh: 1.05 });
}

export const screen = (w, h) => bigScreen(w, h, {
  view, strip: STRIPS.mix, pages: { choose: drawChoose, intro: drawIntro, score: drawScore },
  props: { cards: cardsProp({ list, draw: drawGame })(w, h), steps: stepsProp(w) }
});

export const podiums = (s) => booths(s, (uid) => {
  const x = s.mix;
  if (!x) return {};
  if (s.phase === 'mchoose') return x.chooser === uid ? { lit: true, status: '🫵 picking…' } : {};
  if (s.phase === 'mpick') return { status: x.picked && x.chooser === uid ? '🫵 picked it!' : '' };
  const pts = x.place[uid] || 0;
  return { lit: pts === 500, status: pts ? `+${pts}` : 'no points', act: pts === 500 ? WIN : pts ? null : LOSE };
});
export const spotlight = (s) => s.phase === 'mchoose';
export const party = (s) => (s.phase === 'mscore' && Object.values(s.mix?.place || {}).some((p) => p > 0) ? { key: `mix-${s.mix.round}`, delay: 0.1, len: 3 } : null);
