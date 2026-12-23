// Inside Jokes on the booth stage: a question somebody in the room wrote. Who it was comes out at the end.
import { C } from './kit.js';
import { buzzGame } from './buzz.js';
import { person, prepare, drawFace, nameOf } from './people.js';
import { jokeOf } from '../../engine/jokes.js';

const TEAL = '#14b8a6';

export const { screen, podiums, spotlight, party } = buzzGame({
  key: 'jokes', p: 'j',
  booth: (s, uid, r) => (r.writer && s.players[r.writer]?.unit === uid ? '✍️ wrote it' : null),
  view(s, ctx, r, { reveal, options }) {
    if (!reveal) prepare(s, ctx);
    const who = reveal && s.players[r.writer] ? person(s, ctx, r.writer) : null;
    return {
      draw: 'question', key: `j${r.round}`, q: r.q || jokeOf(s, r.id)?.q || '', options, who,
      chips: [['🤫 Inside Jokes', TEAL], [`Question ${r.round} of ${r.rounds}`, C.sun], who ? [`✍️ Written by ${nameOf(s, r.writer)}`, who.color] : ['✍️ By someone here… 🤫', '#ffffff']],
      beside: who ? (x, cx, cy, rad) => drawFace(x, who, cx, cy, rad, '#e7dcc4') : null
    };
  }
});
