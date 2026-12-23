// Real cards in front of the big screen, for any game: they pop up, fly to a new spot, flip over to
// show something else. A game only says which cards there are now; this does the moving.
import { THREE, TOY, paint, rbox, canvasTex, disposeTree, clamp01, easeOutBack } from './kit.js';
import { block } from './screen.js';

const PX = 220; // texture pixels per world unit: as sharp as the big screen itself

/**
 * cardsProp({ list, draw })(w, h) → { group, tick } for bigScreen's props (w × h: the screen).
 * list(s, ctx) → [{ id, at: [x, y, w, h], v, … }]
 *   at: its middle and size in u (1% of the screen height, from the top left); it glides there when this changes
 *   v: what its face shows, for draw(x, W, H, v, u), u: 1% of the screen height in canvas pixels (functions in v don't count as changes)
 *   fill: the face's colour, flip: a new value turns the card over, hide: not there (yet), wait: seconds before it pops up,
 *   from: the booth it flies in from, z: how far forward, tilt: turned a little, glow: brightness (1 = normal), bob: it sways
 */
export const cardsProp = ({ list, draw }) => (w, h) => {
  const group = new THREE.Group(), U = h / 100, cards = new Map();
  let last = 0;

  function make(o) {
    const [, , cw, ch] = o.at, W = cw * U, H = ch * U, r = Math.min(0.2, H * 0.2, W * 0.2);
    const g = new THREE.Group(), mat = paint(TOY.cream), tex = canvasTex(Math.round(W * PX), Math.round(H * PX));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
    const D = Math.min(0.18, H * 0.3);
    face.position.z = D / 2 + 0.006;
    g.add(rbox(W, H, D, r, mat), face);
    g.visible = false;
    group.add(g);
    return { g, mat, tex, face, r, cw, wide: W > H * 1.5, sig: null, flip: o.flip, flipAt: -99, bornAt: null, x: 0, y: 0, z: 0, tilt: 0, glow: 1, phase: cards.size * 1.9 };
  }
  function paintFace(c, o, sig) {
    c.sig = sig;
    c.fill = o.fill || TOY.cream;
    c.tex.redraw((x, W, H) => { block(x, [0, 0, W, H], c.fill, c.r * PX); draw(x, W, H, o.v, U * PX); });
  }

  return {
    group,
    tick(ctx) {
      const { s, t, still, on, since, boothAt } = ctx, dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      if (!on) return;
      const items = list(s, ctx), here = new Set(items.map((o) => o.id)), now = still || since > 900; // joined halfway: no show
      for (const [id, c] of cards) if (!here.has(id)) { group.remove(c.g); disposeTree(c.g); cards.delete(id); }
      for (const o of items) {
        const X = (o.at[0] * U) - w / 2, Y = h / 2 - o.at[1] * U, z = 0.12 + (o.z || 0);
        let c = cards.get(o.id);
        if (!c) cards.set(o.id, c = make(o));
        if (o.hide) { c.bornAt = null; c.g.visible = false; if (o.flip !== c.flip) c.flip = o.flip; continue; }
        if (c.bornAt === null) {
          const b = !now && o.from && boothAt(o.from);
          Object.assign(c, { bornAt: now ? -99 : t + (o.wait || 0), x: b ? b.x : X, y: b ? b.y - 5.3 : Y, z: b ? 2.2 : z, tilt: o.tilt || 0, glow: o.glow ?? 1, flip: o.flip });
        }
        const age = t - c.bornAt, k = clamp01(age / 0.42), sig = `${o.fill}|${JSON.stringify(o.v)}`;
        if (o.flip !== c.flip) { c.flip = o.flip; if (!now) c.flipAt = t; }
        const f = clamp01((t - c.flipAt) / 0.5);
        if (sig !== c.sig && (f >= 0.45 || c.sig === null)) paintFace(c, o, sig); // the face changes while the card is edge-on
        // Glide to the spot, a little off the screen while on the way
        const e = now ? 1 : age < 0 ? 0 : Math.min(1, dt * 8), far = Math.hypot(X - c.x, Y - c.y);
        c.x += (X - c.x) * e; c.y += (Y - c.y) * e; c.z += (z + Math.min(0.7, far * 0.4) - c.z) * (now ? 1 : Math.min(1, dt * 10));
        c.tilt += ((o.tilt || 0) - c.tilt) * e; c.glow += ((o.glow ?? 1) - c.glow) * (now ? 1 : Math.min(1, dt * 7));
        const sway = o.bob && !still ? Math.sin(t * 1.5 + c.phase) : 0;
        c.g.visible = k > 0;
        c.g.position.set(c.x, c.y + sway * 0.035, c.z + Math.sin(Math.PI * f) * 0.5);
        const turn = f >= 1 ? 0 : (f < 0.45 ? -f / 0.45 : 1 - easeOutBack((f - 0.45) / 0.55)) * Math.PI / 2;
        c.g.rotation.set(c.wide ? turn : 0, c.wide ? 0 : turn, c.tilt + sway * 0.012);
        c.g.scale.setScalar(Math.max(0.001, easeOutBack(k) * o.at[2] / c.cw));
        c.face.material.color.setScalar(c.glow);
        c.mat.color.set(c.fill).multiplyScalar(c.glow);
      }
    }
  };
};
