// The lobby on the booth stage: the big screen shows how to join (QR code and room code) and the
// chosen game; players appear in booths as they join, or in their team's booth when there are many.
import QRCode from 'qrcode';
import { FONT, BODY, C, TOY } from './kit.js';
import { bigScreen, put, block, para, drawChips, on } from './screen.js';
import { STRIPS } from './strips.js';
import { isChar } from '../character.js';
import { MAX_SOLO, TEAMS, TEAM_KEYS } from '../room.js';
import { MODES, GROUPS, MIX_GROUP_IDS, lengthOf } from '../modes.js';
import { getWins } from '../wins.js';

/* ---------------------------------------------------------------- the big screen */

let qrFor = '', qr = null;
function drawQR(x, url, X, Y, size) {
  if (url !== qrFor) { qrFor = url; qr = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules; }
  // Whole pixels per module, so the edges stay crisp
  const px = Math.floor(size / qr.size), off = (size - px * qr.size) / 2;
  x.fillStyle = '#1b1530';
  for (let r = 0; r < qr.size; r++) for (let c = 0; c < qr.size; c++) if (qr.get(r, c)) x.fillRect(X + off + c * px, Y + off + r * px, px, px);
}

function drawLobby(x, W, H, v) {
  const u = H / 100, pad = 3.6 * u, h = 80.6 * u, jw = 60 * u;
  block(x, [pad, pad, jw, h], '#ffffff', 5 * u);
  const jx = pad + jw / 2;
  put(x, 'Join on your phone!', jx, pad + 6.4 * u, jw * 0.9, 6.6 * u, TOY.ink);
  if (v.url) drawQR(x, v.url, jx - 22.5 * u, pad + 10.6 * u, 45 * u);
  block(x, [pad + 5 * u, pad + 58 * u, jw - 10 * u, 14 * u], '#ff4757', 4 * u);
  put(x, v.code.split('').join(' '), jx, pad + 65 * u, jw - 16 * u, 13 * u, '#fff');
  put(x, v.site, jx, pad + 76 * u, jw * 0.92, 4.4 * u, '#5a48a8', { font: BODY, weight: '900' });

  const gx = pad + jw + 3 * u, gw = W - gx - pad, cx = gx + gw / 2;
  block(x, [gx, pad, gw, h], TOY.tile, 5 * u);
  block(x, [cx - 15 * u, pad + 4 * u, 30 * u, 30 * u], v.color, 8 * u);
  x.font = `${19 * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  x.fillText(v.icon, cx, pad + 20.4 * u);
  put(x, v.name, cx, pad + 42 * u, gw * 0.9, 14 * u, C.sun);
  para(x, v.tagline, cx, pad + 57 * u, gw * 0.86, 14 * u, 6.2 * u, '#fff', { font: BODY, weight: '900', maxLines: 2, min: 30 });
  x.font = `${6.2 * u}px ${FONT}`;
  const w = v.chips.reduce((n, [t]) => n + x.measureText(t).width + 6 * u, 2 * u * (v.chips.length - 1));
  drawChips(x, u, pad + 68 * u, v.chips, Math.max(gx + 2 * u, cx - w / 2), gw - 4 * u);
}

function view(s, { extra }) {
  const set = s.settings || {}, mode = MODES[set.game] || MODES.board, len = lengthOf(set), url = extra?.url || '';
  const groups = set.game === 'mix' && (set.mixGroups?.length || 0) < MIX_GROUP_IDS.length ? GROUPS.filter((g) => (set.mixGroups || []).includes(g.id)) : [];
  const secrets = Object.keys(s.pack || {}).length, games = s.night?.games || 0;
  const note = mode.needsPack ? `✍️ ${secrets} secret question${secrets === 1 ? '' : 's'}`
    : groups.length ? `${groups.map((g) => g.icon).join(' ')} Custom mix`
    : games > 0 ? `🌙 Game #${games + 1} tonight` : len.detail;
  return {
    draw: 'lobby', key: mode.id, url, code: s.code || '', site: extra?.local ? 'Local mode: join in another tab' : url.split('#')[0].replace(/^https?:\/\//, '').replace(/\/$/, ''),
    icon: mode.icon, name: mode.name, tagline: mode.tagline, color: mode.color,
    chips: [[len.label, mode.color], ...(note ? [[note, C.sun]] : [])]
  };
}

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.lobby, pages: { lobby: drawLobby } });

/* ---------------------------------------------------------------- who stands where */

/** One booth per player (open ones wait for more), or one per team when there are many. */
export function cast(s, av, extra) {
  const wins = getWins(), away = new Set(extra?.away || []);
  // A player still making their character is a mystery figure in their colour
  const look = (id) => (s.players[id]?.ready ? (isChar(av[id]) ? av[id] : id) : { mystery: s.players[id]?.color || '#8c7ae6' });
  const ready = (ids) => ids.filter((id) => s.players[id]?.ready);
  const ids = s.order.filter((id) => s.players[id]);
  if (ids.length > MAX_SOLO) {
    return TEAM_KEYS.map((k) => {
      const mine = ids.filter((id) => s.players[id].team === k), n = mine.length, making = n - ready(mine).length;
      return {
        id: k, unit: { name: TEAMS[k].name, color: TEAMS[k].color, score: null }, chars: mine.slice(0, 4).map(look), who: mine.slice(0, 4), ready: ready(mine),
        opts: { empty: !n, status: !n ? 'open' : `${n} player${n > 1 ? 's' : ''}${making ? ` · ${making} making…` : ''}`, crown: mine.includes(s.vip), relaxed: true }
      };
    });
  }
  return Array.from({ length: MAX_SOLO }, (_, i) => {
    const id = ids[i], p = s.players[id];
    if (!p) return { id: `slot${i}`, unit: { name: 'Open spot', color: '#7a63d8', score: null }, chars: [], ready: [], opts: { empty: true, status: 'scan to join' } };
    const w = wins[p.name?.trim()];
    return {
      id: `slot${i}`, unit: { name: p.name || 'Player', color: p.color, score: null }, chars: [look(id)], who: [id], ready: ready([id]),
      opts: { status: away.has(id) ? 'away…' : p.ready ? `ready!${w ? ` 🏆 ${w}` : ''}` : 'making a character…', out: away.has(id), crown: id === s.vip, relaxed: true }
    };
  });
}

export const party = () => null; // a booth throws its own when its player is ready
