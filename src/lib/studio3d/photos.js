// A framed photo standing in front of the big screen (Pixel Peek, Pin Drop, Caption Clash).
import { THREE, TOY, paint, rbox, canvasTex, clamp01 } from './kit.js';

const LOADED = new Map(); // url → its image (undefined .naturalWidth: still loading)
function load(url) {
  if (!LOADED.has(url)) {
    if (LOADED.size > 12) LOADED.delete(LOADED.keys().next().value);
    const im = new Image();
    im.decoding = 'async';
    im.src = url;
    LOADED.set(url, im);
  }
  const im = LOADED.get(url);
  return im.complete && im.naturalWidth ? im : null;
}

/** Fill W × H with the image, zoomed in (1 = the whole width or height) round (fx, fy). */
function crop(x, img, W, H, zoom = 1, fx = 0.5, fy = 0.5) {
  const k = Math.max(W / img.width, H / img.height) * zoom, cw = W / k, ch = H / k;
  const cx = Math.min(img.width - cw / 2, Math.max(cw / 2, fx * img.width)), cy = Math.min(img.height - ch / 2, Math.max(ch / 2, fy * img.height));
  x.drawImage(img, cx - cw / 2, cy - ch / 2, cw, ch, 0, 0, W, H);
}

/**
 * photoProp({ at, photo })(w, h). at(s, ctx) → [x, y, w, h] in u (it glides when that changes; always the same shape);
 * base: the size it is made in, for things standing on it (group: frame);
 * photo(s, ctx) → { url, sharp?: 0 (a few blocks, zoomed in) … 1 (the photo), fx, fy, over?(x, W, H), sig? }: over
 * draws on top of it, sig: a new value draws it again.
 */
export const photoProp = ({ at, photo, base = null }) => (w, h) => {
  const group = new THREE.Group(), g = new THREE.Group(), U = h / 100, small = document.createElement('canvas');
  group.add(g);
  let made = null, sig = '', drawnAt = -9, last = 0, pos = null;
  function build([, , cw, ch]) {
    const W = cw * U, H = ch * U, tex = canvasTex(Math.round(W * 200), Math.round(H * 200)), RIM = 0.09;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    pic.position.z = 0.086;
    g.add(rbox(W + RIM * 2, H + RIM * 2, 0.16, 0.08, paint(TOY.gold)), pic);
    return { cw, tex };
  }
  function draw(x, W, H, img, v, sharp) {
    x.fillStyle = '#24126b'; x.fillRect(0, 0, W, H);
    if (!img) { x.font = `${H * 0.2}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('📷', W / 2, H / 2); return; }
    if (sharp >= 1) {
      const a = img.width / img.height / (W / H);
      if (a > 0.72 && a < 1.45) crop(x, img, W, H);
      else { // a tall or very wide one: all of it, on a blurry copy of itself
        small.width = 12; small.height = 8;
        crop(small.getContext('2d'), img, 12, 8);
        x.imageSmoothingEnabled = true; x.drawImage(small, 0, 0, 12, 8, 0, 0, W, H);
        x.fillStyle = 'rgba(20,8,70,0.45)'; x.fillRect(0, 0, W, H);
        const k = Math.min(W / img.width, H / img.height);
        x.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
      }
    } else {
      const zoom = 1 + 5 * (1 - sharp) ** 1.6, cell = Math.max(1, Math.round((1 + 44 * (1 - sharp) ** 2) * W / 960));
      small.width = Math.max(1, Math.round(W / cell)); small.height = Math.max(1, Math.round(H / cell));
      crop(small.getContext('2d'), img, small.width, small.height, zoom, v.fx, v.fy);
      x.imageSmoothingEnabled = cell <= 1;
      x.drawImage(small, 0, 0, W, H);
    }
    v.over?.(x, W, H);
  }
  return {
    group, frame: g,
    tick(ctx) {
      const { s, t, still, on: here } = ctx, dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      if (!here) return;
      const spot = at(s, ctx), v = photo(s, ctx);
      if (!spot || !v) return;
      if (!made) made = build(base || spot);
      const to = [spot[0] * U - w / 2, h / 2 - spot[1] * U, spot[2] / made.cw];
      if (!pos || still || ctx.since > 900) pos = to; else pos = pos.map((n, i) => n + (to[i] - n) * Math.min(1, dt * 8));
      g.position.set(pos[0], pos[1], 0.1);
      g.scale.setScalar(pos[2]);
      const img = load(v.url), sharp = clamp01(v.sharp ?? 1), now = `${v.url}|${!!img}|${sharp >= 1 ? 1 : Math.round(sharp * 400)}|${v.sig ?? ''}`;
      if (now === sig || (t - drawnAt < 0.045 && sig.split('|')[0] === v.url && sharp < 1)) return;
      sig = now; drawnAt = t;
      made.tex.redraw((x, W, H) => draw(x, W, H, img, v, sharp));
    }
  };
};
