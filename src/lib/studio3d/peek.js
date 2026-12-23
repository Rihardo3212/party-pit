// Pixel Peek on the booth stage: a framed photo that starts as a few big blocks and slowly zooms out.
import { BODY, C } from './kit.js';
import { put, drawChips } from './screen.js';
import { photoProp } from './photos.js';
import { drawColumn } from './people.js';
import { buzzGame } from './buzz.js';
import { T, peekPlace } from '../../engine/peek.js';
import { photoUrl, preloadPhotos } from '../../engine/pindrop.js';

const SKY = '#0ea5e9';
function drawPeek(x, W, H, v) {
  const u = H / 100;
  drawChips(x, u, 3.6 * u, v.chips);
  drawColumn(x, u, [113 * u, 15.4 * u, W - 116.6 * u, 70 * u], v.options);
}

/** The place's name on a bar along the bottom of its photo, and who took it. */
export function drawPlace(x, W, H, place) {
  const h = H * 0.17;
  x.fillStyle = 'rgba(28,12,92,0.88)'; x.fillRect(0, H - h, W, h);
  put(x, place.name, W * 0.025, H - h * 0.64, W * 0.95, h * 0.5, C.sun, { align: 'left' });
  put(x, place.where, W * 0.025, H - h * 0.22, W * 0.5, h * 0.28, '#fff', { font: BODY, weight: '900', align: 'left' });
  put(x, `📷 ${place.credit}`, W * 0.975, H - h * 0.22, W * 0.44, h * 0.2, '#d9d0ff', { font: BODY, weight: '800', align: 'right' });
}

const photo = (s, { now }) => {
  const r = s.peek, reveal = s.phase === 'xreveal', place = peekPlace(r.id);
  const gone = s.phase === 'xanswer' ? r.elapsed : now - r.startAt;
  return { url: photoUrl(r.id), sharp: reveal ? 1 : Math.min(0.999, Math.max(0, gone / T.play)), fx: r.fx, fy: r.fy, sig: reveal, over: reveal && place ? (x, W, H) => drawPlace(x, W, H, place) : null };
};

export const { screen, podiums, spotlight, party } = buzzGame({
  key: 'peek', p: 'x', pages: { peek: drawPeek },
  props: (w, h) => ({ photo: photoProp({ at: () => [57.4, 50.6, 104, 67], photo })(w, h) }),
  view(s, ctx, r, { options }) {
    preloadPhotos(r.list, r.round);
    return { draw: 'peek', key: `x${r.round}`, prop: 'photo', options, chips: [['🔍 Pixel Peek', SKY], [`Photo ${r.round} of ${r.rounds}`, C.sun], ['What is it?', '#ffffff']] };
  }
});
