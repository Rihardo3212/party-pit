// The TV studio around the stage: shiny floor, LED video wall, bulb arch, lighting rig with
// moving spotlights, light towers, a studio audience, and Lewis at the host desk.
// buildSet(scene) adds it all and returns tick(t, mode) to animate it; mode 'party' is the
// big moment (everything flashes, the crowd jumps up).
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { THREE, gloss, glow, rbox, canvasTex, decal, beam, bulbChain, FONT } from './kit.js';

/* ---------- the whole set ---------- */

export function buildSet(scene) {
  const set = new THREE.Group();
  scene.add(set);
  const R = 9;

  // Deck
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.3, 0.4, 96), gloss('#1d0e55', { metalness: 0.4 }));
  deck.position.y = -0.2;
  deck.receiveShadow = true;
  set.add(deck);

  // Mirror-shiny floor: a real reflection under a see-through dotted top layer
  const mirror = new Reflector(new THREE.CircleGeometry(R - 0.05, 96), {
    textureWidth: 1024, textureHeight: 1024, color: '#9a86ff', clipBias: 0.003
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.y = 0.002;
  set.add(mirror);
  const top = new THREE.Mesh(
    new THREE.CircleGeometry(R - 0.05, 96),
    new THREE.MeshStandardMaterial({
      map: canvasTex(1024, 1024, (x, w, h) => {
        const g = x.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(70,40,170,0.55)'); g.addColorStop(1, 'rgba(25,10,80,0.85)');
        x.fillStyle = g; x.fillRect(0, 0, w, h);
        x.fillStyle = 'rgba(255,255,255,0.12)';
        for (let yy = 16; yy < h; yy += 40) for (let xx = 16; xx < w; xx += 40) { x.beginPath(); x.arc(xx, yy, 3, 0, 7); x.fill(); }
      }),
      transparent: true, roughness: 0.2, metalness: 0.1, envMapIntensity: 0.3
    })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.01;
  top.receiveShadow = true;
  set.add(top);

  // LED rings in the floor that pulse outward
  const rings = [3.2, 5.4, 7.4, 8.75].map((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, i === 3 ? 0.07 : 0.035, 8, 180), glow(i % 2 ? '#ff4fa3' : '#8b7cf0', 1));
    m.rotation.x = Math.PI / 2;
    m.position.y = 0.025;
    set.add(m);
    return m;
  });

  // Far floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: '#160a40', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.4;
  set.add(floor);

  // Curved LED video wall behind everything
  const wallMat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    side: THREE.BackSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `
      uniform float t; varying vec2 vUv;
      void main(){
        vec2 uv = vUv;
        vec2 g = fract(uv * vec2(220., 56.));
        float px = step(0.18, g.x) * step(0.18, g.y);
        // slow sunburst from the middle plus sweeping diagonal bands
        vec2 c = uv - vec2(0.5, 0.42); c.x *= 3.2;
        float ang = atan(c.y, c.x);
        float rays = smoothstep(0.55, 1.0, sin(ang * 14. + t * 0.6) * 0.5 + 0.5);
        float band = pow(max(0., sin((uv.x * 7. - uv.y * 2.) - t * 1.4)), 6.);
        vec3 deep = vec3(0.10, 0.04, 0.30), mid = vec3(0.32, 0.12, 0.70), hot = vec3(1.0, 0.30, 0.62);
        vec3 col = mix(deep, mid, rays * 0.8) + hot * band * 0.35;
        col *= mix(0.55, 1.0, px);
        col *= smoothstep(0.0, 0.35, uv.y) * 0.55;
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const L = 2.3;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 11, 96, 1, true, Math.PI - L / 2, L), wallMat);
  wall.position.set(0, 5.1, 4.5);
  set.add(wall);

  // Big bulb arch framing the stage
  const arch = [];
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * Math.PI;
    arch.push(new THREE.Vector3(Math.cos(a) * 8.6, 0.15 + Math.sin(a) * 8.4, -5.2));
  }
  const archFrame = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arch.map((p) => p.clone().setZ(-5.35))), 160, 0.16, 8),
    gloss('#2a1675', { metalness: 0.5 })
  );
  set.add(archFrame);
  const archBulbs = bulbChain(arch, { size: 0.09, colors: ['#ffe9a0', '#ffe9a0', '#ff7ab0'], every: 4 });
  set.add(archBulbs);

  // Light towers either side
  const towers = [];
  for (const s of [-1, 1]) {
    const tw = rbox(1.0, 8.4, 1.0, 0.18, gloss('#1d0e55', { metalness: 0.4 }));
    tw.position.set(s * 10.6, 4.0, -1.5);
    set.add(tw);
    const pts = [];
    for (let i = 0; i < 26; i++) pts.push(new THREE.Vector3(s * 10.6, 0.4 + i * 0.3, -0.98));
    const b = bulbChain(pts, { size: 0.11, colors: [s < 0 ? '#ff4fa3' : '#3ec8ff'], every: 5, speed: 12 });
    set.add(b);
    towers.push(b);
  }

  // Lighting rig: a truss with moving-head spotlights sweeping the stage
  const truss = new THREE.Group();
  truss.position.set(0, 8.3, -2.2);
  set.add(truss);
  const metal = gloss('#4b4470', { metalness: 0.8, roughness: 0.35 });
  for (const [y, z] of [[0.25, 0.25], [0.25, -0.25], [-0.25, 0.25], [-0.25, -0.25]]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 26, 8), metal);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, y, z);
    truss.add(bar);
  }
  for (let x = -13; x <= 13; x += 0.5) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6), metal);
    d.position.set(x, 0, 0.25);
    d.rotation.z = (Math.round(x * 2) % 2 ? 1 : -1) * 0.78;
    truss.add(d);
  }
  const heads = [];
  const beamCols = ['#ff4fa3', '#7f6bff', '#3ec8ff', '#ffffff', '#3ec8ff', '#7f6bff', '#ff4fa3'];
  beamCols.forEach((col, i) => {
    const x = -10.5 + i * 3.5;
    const yoke = new THREE.Group();
    yoke.position.set(x, -0.45, 0);
    truss.add(yoke);
    const head = new THREE.Group();
    yoke.add(head);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.55, 16), gloss('#15102a', { metalness: 0.6 }));
    head.add(can);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(4) }));
    lens.rotation.x = Math.PI / 2;
    lens.position.y = -0.28;
    head.add(lens);
    const b = beam(col, { top: 0.22, bottom: 1.9, height: 13, opacity: 0.085 });
    head.add(b);
    heads.push({ yoke, head, i });
  });

  // Host desk with Lewis
  const host = buildHostDesk();
  host.group.position.set(-6.4, 0, 2.0);
  host.group.rotation.y = 0.55;
  set.add(host.group);

  // Studio audience in the foreground
  const crowd = buildAudience();
  set.add(crowd.group);

  function tick(t, m = 'chase', voice = { speaking: false, level: 0 }) {
    wallMat.uniforms.t.value = t;
    archBulbs.tick(t, m === 'party' ? 'all' : 'chase');
    towers.forEach((b) => b.tick(t));
    rings.forEach((r, i) => { r.material.emissiveIntensity = 0.8 + Math.max(0, Math.sin(t * 3 - i * 0.9)) * (m === 'party' ? 4 : 2.2); });
    heads.forEach(({ yoke, head, i }) => {
      const k = m === 'party' ? 2.2 : 1;
      yoke.rotation.y = Math.sin(t * 0.5 * k + i) * 0.6;
      head.rotation.z = Math.sin(t * 0.7 * k + i * 1.7) * 0.55 + (i - 3) * -0.08;
      head.rotation.x = 0.25 + Math.sin(t * 0.6 * k + i * 0.6) * 0.2;
    });
    if (host.group.visible) host.tick(t, voice);
    crowd.tick(t, m);
  }

  return {
    set, host, crowd, tick,
    /** The mirror floor draws the whole scene a second time: off on slower screens. */
    setMirror(on) { mirror.visible = on; },
    setHost(on) { host.group.visible = on; }
  };
}

/* ---------- Lewis, the host ---------- */

function buildLewis() {
  const g = new THREE.Group();
  const blue = gloss('#3d8bff', { roughness: 0.35 });
  const shade = gloss('#2f74e6');
  const ink = gloss('#16123a', { roughness: 0.5 });

  // Gumdrop jelly body
  const prof = [[0, 0], [0.82, 0.02], [0.92, 0.3], [0.9, 0.7], [0.8, 1.1], [0.6, 1.45], [0.32, 1.68], [0, 1.74]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(40), 48), blue);
  // Depth of the body's front surface at (x, y), so face parts sit on it rather than inside it
  const surfZ = (x, y, out = 0.02) => {
    let r = 0;
    for (let i = 1; i < prof.length; i++) {
      const a = prof[i - 1], b = prof[i];
      if (y >= a.y && y <= b.y) { r = a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y)); break; }
    }
    return Math.sqrt(Math.max(0, r * r - x * x)) + out;
  };
  body.castShadow = true;
  g.add(body);
  // Drippy bottom blobs
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), blue);
    d.position.set(Math.sin(a) * 0.78, 0.08, Math.cos(a) * 0.78);
    g.add(d);
  }
  // Spots and tummy
  for (const [x, y, r] of [[-0.62, 0.9, 0.06], [-0.55, 1.1, 0.04], [0.68, 0.95, 0.05]]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), shade);
    s.position.set(x, y, Math.sqrt(Math.max(0, 0.8 - x * x)) * 0.95);
    g.add(s);
  }
  const tummy = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), gloss('#7db8ff'));
  tummy.scale.set(1, 0.65, 0.5);
  tummy.position.set(0, 0.38, 0.6);
  g.add(tummy);

  // Eyes, pupils, brows
  const face = new THREE.Group();
  g.add(face);
  const pupils = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), gloss('#ffffff', { roughness: 0.2 }));
    eye.scale.set(1, 1.15, 0.55);
    eye.position.set(s * 0.24, 1.22, 0.64);
    face.add(eye);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), ink);
    p.scale.set(1, 1.2, 0.5);
    p.position.set(s * 0.25, 1.21, 0.73);
    face.add(p);
    pupils.push(p);
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 16, Math.PI * 0.7), ink);
    brow.rotation.z = Math.PI * 0.15;
    brow.position.set(s * 0.25, 1.36, surfZ(s * 0.25, 1.48, -0.02));
    face.add(brow);
  }
  // Monocle on his left (viewer's right) eye, with a gold chain
  const gold = gloss('#ffc400', { metalness: 0.7, roughness: 0.2 });
  const mono = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.025, 10, 32), gold);
  mono.position.set(0.24, 1.22, 0.75);
  face.add(mono);
  const chain = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.4, 1.08, 0.72), new THREE.Vector3(0.55, 0.85, 0.68), new THREE.Vector3(0.52, 0.6, 0.78)
  ]), 20, 0.012, 6), gold);
  face.add(chain);
  // Grand handlebar moustache: out from the middle, curling up at the tips
  for (const s of [-1, 1]) {
    const pts = [[0.0, 1.02], [0.1, 0.99], [0.22, 0.98], [0.32, 1.02], [0.36, 1.1], [0.31, 1.14]]
      .map(([x, y]) => new THREE.Vector3(s * x, y, surfZ(x, y, 0.035)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.045, 10), ink);
    face.add(m);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), ink);
    tip.position.copy(pts[pts.length - 1]);
    face.add(tip);
  }
  const smilePts = [-0.13, -0.07, 0, 0.07, 0.13].map((x) => { const y = 0.86 - (0.13 * 0.13 - x * x) * 3; return new THREE.Vector3(x, y, surfZ(x, y, 0.015)); });
  const smile = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smilePts), 16, 0.022, 8), gloss('#3a0f3f'));
  face.add(smile);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), gloss('#3a0f3f'));
  mouth.scale.set(1.2, 0.3, 0.4);
  mouth.position.set(0, 0.82, surfZ(0, 0.82, 0));
  face.add(mouth);
  for (const s of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), new THREE.MeshBasicMaterial({ color: '#ff7ab0', transparent: true, opacity: 0.45 }));
    blush.position.set(s * 0.47, 1.02, surfZ(0.47, 1.02, 0.01));
    blush.rotation.y = s * 0.6;
    face.add(blush);
  }

  // Top hat with a purple band and a gold star
  const hat = new THREE.Group();
  hat.position.set(0.05, 1.66, 0);
  hat.rotation.z = -0.12;
  g.add(hat);
  const dark = gloss('#2b2547');
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 40), gloss('#1e1a33'));
  hat.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.72, 40), dark);
  crown.position.y = 0.39;
  hat.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 0.14, 40), gloss('#7b3fe4'));
  band.position.y = 0.12;
  hat.add(band);
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.05 : 0.11, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const st = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: false }), gold);
  st.position.set(0.12, 0.12, 0.35);
  st.rotation.y = 0.3;
  hat.add(st);

  // Bow tie
  const red = gloss('#ff3b4f');
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 4), red);
    w.rotation.z = s * Math.PI / 2;
    w.position.set(s * 0.13, 0.62, 0.9);
    g.add(w);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), gloss('#d61f37'));
  knot.position.set(0, 0.62, 0.92);
  g.add(knot);

  // Hands: one waving, one holding the mic
  const handL = new THREE.Group();
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), blue);
  handL.add(hl);
  handL.position.set(-0.98, 0.95, 0.35);
  g.add(handL);
  const handR = new THREE.Group();
  handR.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), blue));
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.42, 12), gloss('#2b2240'));
  stick.position.y = 0.18;
  handR.add(stick);
  const grill = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), gloss('#c9c4ea', { metalness: 0.6, roughness: 0.3 }));
  grill.position.y = 0.42;
  handR.add(grill);
  handR.position.set(0.82, 0.78, 0.55);
  handR.rotation.z = 0.3;
  g.add(handR);

  return {
    group: g,
    tick(t, { speaking = false, level = 0 } = {}) {
      const open = speaking ? Math.min(1, level * 1.3) : 0;
      const w = Math.sin(t * (speaking ? 6 : 2.2));
      const wob = speaking ? 0.03 + open * 0.03 : 0.015;
      g.scale.set(1 + w * wob, 1 - w * wob * 1.3, 1 + w * wob);
      const wave = speaking ? 1 : 0.25;
      handL.position.y = (speaking ? 1.15 : 0.95) + Math.sin(t * 5) * 0.1 * wave;
      handL.position.x = -0.98 + Math.sin(t * 5) * 0.06 * wave;
      mouth.scale.y = 0.15 + open * 1.1;
      const look = Math.sin(t * 0.7) * 0.025;
      pupils.forEach((p, i) => { p.position.x = (i ? 0.25 : -0.25) + look; });
    }
  };
}

function buildHostDesk() {
  const g = new THREE.Group();
  const desk = rbox(1.9, 1.15, 0.9, 0.16, gloss('#3b28b0'));
  desk.position.y = 0.575;
  g.add(desk);
  const topper = rbox(2.05, 0.14, 1.05, 0.06, gloss('#ffd23f', { metalness: 0.3 }));
  topper.position.y = 1.19;
  g.add(topper);
  const logo = canvasTex(640, 300, (x, w, h) => {
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `130px ${FONT}`;
    x.lineWidth = 18; x.lineJoin = 'round'; x.strokeStyle = '#ff3b4f';
    x.strokeText('PARTY', w / 2, 95); x.fillStyle = '#fff'; x.fillText('PARTY', w / 2, 95);
    x.strokeStyle = '#c99a10'; x.strokeText('PIT', w / 2, 215); x.fillStyle = '#ffd23f'; x.fillText('PIT', w / 2, 215);
  });
  const d = decal(1.6, 0.75, logo);
  d.position.set(0, 0.6, 0.46);
  g.add(d);
  const pts = [];
  for (let i = 0; i < 15; i++) pts.push(new THREE.Vector3(-0.84 + i * 0.12, 0.12, 0.47));
  const bulbs = bulbChain(pts, { size: 0.04, colors: ['#ffe9a0'], every: 3, speed: 10 });
  g.add(bulbs);

  const lewis = buildLewis();
  lewis.group.scale.setScalar(0.95);
  lewis.group.position.set(0, 0.62, -0.75);
  g.add(lewis.group);
  // Keep him lit with a real (invisible) light from the rig above, not a floating cone
  const key = new THREE.SpotLight('#dfe9ff', 40, 14, 0.45, 0.6, 1.5);
  key.position.set(1.5, 7.5, 3.5);
  key.target.position.set(0, 1.6, -0.6);
  g.add(key, key.target);
  const head = new THREE.Vector3(0.1, 2.55, 0);
  return {
    group: g,
    tick: (t, voice) => { lewis.tick(t, voice); bulbs.tick(t); },
    /** Just above his hat, in the world (where his speech bubble hangs). */
    bubbleWorld: (out) => { lewis.group.updateWorldMatrix(true, false); return out.copy(head).applyMatrix4(lewis.group.matrixWorld); }
  };
}

/* ---------- studio audience (dark silhouettes in the foreground) ---------- */

function buildAudience() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#0c0624', roughness: 0.9 });
  const bodyGeo = new THREE.CapsuleGeometry(0.3, 0.45, 4, 10);
  const headGeo = new THREE.SphereGeometry(0.22, 14, 10);
  const armGeo = new THREE.CapsuleGeometry(0.07, 0.55, 4, 6);
  const people = [];
  const rows = [{ z: 9.0, y: 0.14, n: 22 }, { z: 10.0, y: 0.5, n: 24 }];
  rows.forEach((row, ri) => {
    // Riser
    const riser = new THREE.Mesh(new THREE.BoxGeometry(30, 0.4, 1), new THREE.MeshStandardMaterial({ color: '#0a041c' }));
    riser.position.set(0, row.y - 0.2 + 0.0, row.z);
    g.add(riser);
    for (let i = 0; i < row.n; i++) {
      const p = new THREE.Group();
      const x = -12 + (i + (ri % 2) * 0.5) * (24 / row.n) + (Math.random() - 0.5) * 0.25;
      const hgt = 0.9 + Math.random() * 0.25;
      p.position.set(x, row.y + hgt * 0.4, row.z + (Math.random() - 0.5) * 0.2);
      const body = new THREE.Mesh(bodyGeo, mat);
      p.add(body);
      const head = new THREE.Mesh(headGeo, mat);
      head.position.y = 0.62;
      p.add(head);
      const arms = [];
      for (const s of [-1, 1]) {
        const a = new THREE.Mesh(armGeo, mat);
        a.position.set(s * 0.3, 0.3, 0);
        a.visible = false;
        p.add(a);
        arms.push(a);
      }
      // Some people hold up their phone, glowing
      let phone = null;
      if (Math.random() < 0.12) {
        phone = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe8ff').multiplyScalar(2.5) }));
        phone.position.set(0.35, 0.85, -0.05);
        phone.rotation.y = Math.PI;
        p.add(phone);
      }
      g.add(p);
      people.push({ p, arms, phase: Math.random() * 10, base: p.position.y, cheer: Math.random() < 0.65 });
    }
  });
  return {
    group: g,
    tick(t, mode) {
      for (const pp of people) {
        const party = mode === 'party' && pp.cheer;
        pp.p.position.y = pp.base + (party ? Math.abs(Math.sin(t * 7 + pp.phase)) * 0.18 : Math.sin(t * 1.5 + pp.phase) * 0.01);
        pp.arms.forEach((a, i) => {
          a.visible = party;
          if (party) {
            a.position.set((i ? 1 : -1) * 0.28, 0.85, 0);
            a.rotation.z = (i ? -1 : 1) * (0.35 + Math.sin(t * 9 + pp.phase + i) * 0.25);
          }
        });
      }
    }
  };
}
