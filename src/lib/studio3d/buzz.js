// "Buzz in, then pick 1 of 4" on the booth stage, for the games that share engine/buzzpick.js
// (Pixel Peek, Hum Hunt, Inside Jokes): the answers, who is locked out, who is on the spot.
import { bigScreen } from './screen.js';
import { STRIPS } from './strips.js';
import { booths, WIN, LOSE } from './people.js';

/**
 * o: { key: the game's id and its state's name, p: its phases' first letter, pages, props(w, h),
 *   view(s, ctx, r, { reveal, options }) → the page: options have the colours of the moment }
 */
export function buzzGame({ key, p, pages, props = () => ({}), view, booth = () => null }) {
  const ANSWER = `${p}answer`, REVEAL = `${p}reveal`;
  const look = (s, ctx) => {
    const r = s[key];
    if (!r?.options.length) return { draw: 'blank', key: 'none' };
    const reveal = s.phase === REVEAL && r.correctIndex !== null;
    const options = r.options.map((text, i) => {
      const w = r.wrongs.find((x) => x.i === i), u = w && s.units[w.uid];
      return { text, state: reveal && i === r.correctIndex ? 'correct' : w ? 'wrong' : reveal ? 'faded' : '', tags: u ? [{ name: u.name, color: u.color }] : [] };
    });
    return view(s, ctx, r, { reveal, options });
  };
  return {
    screen: (w, h) => bigScreen(w, h, { view: look, strip: STRIPS[key], pages, props: props(w, h) }),
    podiums: (s) => booths(s, (uid) => {
      const r = s[key];
      if (!r) return {};
      const wrong = r.wrongs.some((w) => w.uid === uid), extra = s.phase === REVEAL ? booth(s, uid, r) : null;
      if (s.phase === REVEAL && r.result === 'right' && r.winner === uid) return { lit: true, status: '✅ got it!', act: WIN };
      if (s.phase === ANSWER && r.buzzUnit === uid) return { lit: true, status: 'picking…' };
      if (wrong) return { out: s.phase !== REVEAL, status: s.phase === REVEAL ? '❌ wrong!' : 'locked out', act: LOSE };
      return extra ? { status: extra } : {};
    }),
    spotlight: (s) => s.phase === ANSWER,
    party: (s) => (s.phase === REVEAL && s[key]?.result === 'right' ? { key: `${key}-${s[key].round}`, delay: 0.1, len: 3 } : null)
  };
}
