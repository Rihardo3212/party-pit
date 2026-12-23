// "Up next" on the booth stage: the game's name across the big screen and its steps as four real
// cards that flip up one by one, while the players are introduced: their booths light up in turn.
import { THREE, FONT, BODY, C, TOY, paint, rbox, canvasTex, clamp01, easeOutBack } from './kit.js';
import { bigScreen, put, block, para, on } from './screen.js';
import { playersCast, namesOf } from './characters.js';
import { STRIPS } from './strips.js';
import { MODES, lengthOf } from '../modes.js';

/** Party Mix shows its next mini game the same way. */
const modeOf = (s) => MODES[(s.phase === 'mpick' && s.mix?.mode) || s.settings?.game] || MODES.board;

/* ---------------------------------------------------------------- the big screen */

export function drawIntro(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, h = 29 * u, ink = on(v.color), tx = pad + 30 * u, tw = W - tx - pad - 4 * u;
  block(x, [pad, pad, W - pad * 2, h], v.color, 5 * u);
  block(x, [pad + 3 * u, pad + 3 * u, h - 6 * u, h - 6 * u], TOY.cream, 4.4 * u);
  x.font = `${16 * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TOY.ink;
  x.fillText(v.icon, pad + h / 2, pad + h / 2 + 0.8 * u);
  put(x, v.name, tx, pad + 11.4 * u, tw, 17 * u, ink, { align: 'left' });
  put(x, v.length, tx, pad + 23 * u, tw, 6.4 * u, ink, { font: BODY, weight: '900', align: 'left' });
}

function view(s) {
  const m = modeOf(s), len = lengthOf(s.settings);
  return { draw: 'intro', key: m.id, prop: 'steps', icon: m.icon, name: m.name, color: m.color, length: len.detail.startsWith(len.label) ? len.detail : `${len.label} · ${len.detail}` };
}

/** The steps, as cards standing in front of the screen. Each waits its turn, then takes turns to step forward. */
export function stepsProp(w) {
  const group = new THREE.Group(), GAP = 0.2, CH = 2.44, PX = 260;
  const FIRST = 0.7, EACH = 0.6; // seconds: the first card, and between cards
  group.position.set(0, -0.46, 0);
  let cards = [], id = '';
  function build(m) {
    id = m.id;
    for (const c of cards) { group.remove(c.g); c.g.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
    const n = m.steps.length, cw = (w - 0.4 - GAP * (n - 1)) / n;
    cards = m.steps.map((st, i) => {
      const g = new THREE.Group(), W = Math.round(cw * PX), H = Math.round(CH * PX);
      const face = canvasTex(W, H, (x) => {
        block(x, [6, 6, W - 12, H - 12], TOY.cream, 0.16 * PX); // unlit, so the cream stays as bright as the booths' plates
        x.font = `${H * 0.27}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TOY.ink;
        x.fillText(st.icon, W / 2, H * 0.27);
        para(x, st.label, W / 2, H * (st.tag ? 0.605 : 0.68), W * 0.86, H * (st.tag ? 0.34 : 0.46), H * 0.125, TOY.ink, { maxLines: 4, min: 26, lh: 1.06 });
        if (!st.tag) return;
        x.font = `${H * 0.085}px ${FONT}`;
        const tw = Math.min(W * 0.86, x.measureText(st.tag).width + H * 0.12);
        block(x, [(W - tw) / 2, H * 0.815, tw, H * 0.125], '#16a34a', H * 0.0625);
        put(x, st.tag, W / 2, H * 0.878, tw - H * 0.08, H * 0.085, '#fff');
      });
      const front = new THREE.Mesh(new THREE.PlaneGeometry(cw, CH), new THREE.MeshBasicMaterial({ map: face, transparent: true, toneMapped: false }));
      front.position.z = 0.11;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 40), paint(m.color));
      disc.rotation.x = Math.PI / 2;
      disc.castShadow = true;
      const digit = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(128, 128, (x, a) => put(x, String(i + 1), a / 2, a / 2, a, 92, on(m.color))) }));
      digit.position.z = 0.07;
      const badge = new THREE.Group();
      badge.add(disc, digit);
      badge.position.set(-cw / 2 + 0.17, CH / 2 - 0.15, 0.16);
      g.add(rbox(cw, CH, 0.2, 0.18, paint(TOY.cream)), front, badge);
      group.add(g);
      return { g, x: (i - (n - 1) / 2) * (cw + GAP) };
    });
  }
  return {
    group,
    tick({ s, age, still }) {
      const m = modeOf(s);
      if (m.id !== id) build(m);
      const n = cards.length, all = FIRST + n * EACH + 0.6; // then one by one: read this, now this…
      cards.forEach((c, i) => {
        const k = clamp01((age - FIRST - i * EACH) / 0.55), e = easeOutBack(k);
        const q = still || age < all ? -1 : ((age - all) / 1.5) % (n + 1) - i;
        const up = q > 0 && q < 1 ? Math.min(1, Math.sin(Math.PI * q) * 1.6) : 0;
        c.g.visible = k > 0;
        c.g.position.set(c.x, (1 - e) * -0.9, 0.16 + up * 0.5);
        c.g.rotation.set(0, (1 - k) * -2.2, up * (i % 2 ? 0.03 : -0.03));
        c.g.scale.setScalar(Math.max(0.001, e) * (1 + up * 0.03));
      });
    }
  };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.intro, pages: { intro: drawIntro }, props: { steps: stepsProp(w) } });

/* ---------------------------------------------------------------- the players are introduced */

const ROLL = { from: 0.5, each: 0.6 };
const turnOf = (ctx) => Math.floor((ctx.age - ROLL.from) / ROLL.each);

/** No scores yet: a rematch still has the old ones until the game begins. */
export const cast = (s, av) => playersCast(s, av).map((c) => ({ ...c, unit: { ...c.unit, score: null } }));

export function podiums(s, ctx) {
  const now = turnOf(ctx), wins = s.night?.wins || {};
  return Object.fromEntries(s.unitOrder.map((uid, i) => {
    const won = wins[uid] || 0;
    const status = s.teamMode ? namesOf(s, uid) : won ? `🏆 ${won} win${won > 1 ? 's' : ''} tonight` : '';
    return [uid, { lit: now === i, act: now === i ? ['happy', 'cheer'] : null, status, relaxed: true }];
  }));
}
export const step = (s, ctx) => Math.max(-1, Math.min(s.unitOrder.length, turnOf(ctx)));
export const party = () => null;
