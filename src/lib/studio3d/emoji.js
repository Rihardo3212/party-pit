// Emoji Charades on the booth stage: up to six emoji pop up as big tiles, next to everybody's guesses.
import { FONT, C, TOY } from './kit.js';
import { bigScreen, block, drawChips } from './screen.js';
import { cardsProp } from './cards.js';
import { prepare } from './people.js';
import { drawChooser, drawWord, drawFeed, feedOf, guessBooths, giverOf } from './guess.js';
import { STRIPS } from './strips.js';
import { MAX_EMOJIS } from '../../engine/emoji.js';
import { DIFFICULTY } from '../../content/emoji.js';

const AMBER = '#f59e0b', TILE = { w: 34.6, h: 21.6 };
const spot = (i) => [3.6 + TILE.w / 2 + (i % 3) * (TILE.w + 2.2), 15.4 + TILE.h / 2 + Math.floor(i / 3) * (TILE.h + 2.2)];

function drawClues(x, W, H, v) {
  const u = H / 100;
  drawChips(x, u, 3.6 * u, v.chips);
  for (let i = 0; i < MAX_EMOJIS; i++) { const [cx, cy] = spot(i); block(x, [(cx - TILE.w / 2) * u, (cy - TILE.h / 2) * u, TILE.w * u, TILE.h * u], '#24126b', 3 * u); }
  drawWord(x, u, [3.6 * u, 62.6 * u, 108.2 * u, 22.6 * u], v.word, v.open);
  drawFeed(x, u, [114.6 * u, 15.4 * u, W - 118.2 * u, 69.8 * u], v.feed);
}

function view(s, ctx) {
  const e = s.emoji;
  if (!e?.drawer || !s.players[e.drawer]) return { draw: 'blank', key: 'none' };
  prepare(s, ctx);
  const chips = [['🎭 Emoji Charades', AMBER], [`Round ${e.round} of ${e.rounds}`, C.sun]], who = giverOf(s, ctx, e.drawer);
  if (s.phase === 'echoose') return { draw: 'chooser', key: `c${e.round}`, chips, who, title: `${who.name} gives the emoji clues!`, sub: '🤫 Picking a secret phrase…' };
  const d = DIFFICULTY[e.diff];
  return {
    draw: 'clues', key: `e${e.round}`, prop: 'tiles', chips: [...chips, ...(e.cat ? [[`🏷️ ${e.cat}`, '#ffffff']] : []), ...(d ? [[`${d.label} ×${d.mult}`, C.red]] : [])],
    word: s.phase === 'ereveal' && e.reveal ? e.reveal : e.hint, open: s.phase === 'ereveal', feed: feedOf(s, ctx, e.feed)
  };
}

const list = (s) => (s.phase === 'echoose' ? [] : s.emoji?.emojis || []).map((c, i) => ({ id: `${s.emoji.round}-${i}`, at: [...spot(i), TILE.w, TILE.h], fill: TOY.cream, flip: c, bob: true, z: 0.05, v: c }));
const drawTile = (x, W, H, v, u) => { x.font = `${15 * u}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TOY.ink; x.fillText(v, W / 2, H / 2 + 1.2 * u); };

export const screen = (w, h) => bigScreen(w, h, { view, strip: STRIPS.emoji, pages: { chooser: drawChooser, clues: drawClues }, props: { tiles: cardsProp({ list, draw: drawTile })(w, h) } });

export const podiums = (s) => guessBooths(s, s.emoji, { choosing: s.phase === 'echoose', end: s.phase === 'ereveal', doing: { icon: '🎭', text: 'giving clues…' } });
export const spotlight = (s) => s.phase === 'echoose';
export const party = (s) => (s.phase === 'ereveal' && Object.keys(s.emoji?.guessed || {}).length ? { key: `emoji-${s.emoji.round}`, delay: 0.1, len: 2.6 } : null);
