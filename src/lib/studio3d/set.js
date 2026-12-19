// The TV studio around the stage: shiny floor, LED video wall, bulb arch, lighting rig with
// moving spotlights, light towers, a studio audience, and Lewis at the host desk.
// buildSet(scene) adds it all and returns tick(t, mode) to animate it; mode 'party' is the
// big moment (everything flashes, the crowd jumps up).
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { THREE, pattern, gloss, glow, rbox, canvasTex, rr, decal, beam, bulbChain, FONT, lacquer, satin, metal, chrome, matte, felt } from './kit.js';

/* ---------- the whole set ---------- */

export function buildSet(scene) {
  const set = new THREE.Group();
  scene.add(set);
  const R = 9;

  // Deck
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.3, 0.4, 96), lacquer('#1d0e55', { metalness: 0.3 }));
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
    metal('#4a37a8', { roughness: 0.4 })
  );
  set.add(archFrame);
  const archBulbs = bulbChain(arch, { size: 0.09, colors: ['#ffe9a0', '#ffe9a0', '#ff7ab0'], every: 4, speed: 6 });
  set.add(archBulbs);

  // Light towers either side
  const towers = [];
  for (const s of [-1, 1]) {
    const tw = rbox(1.0, 8.4, 1.0, 0.18, satin('#1d0e55'));
    tw.position.set(s * 10.6, 4.0, -1.5);
    set.add(tw);
    const pts = [];
    for (let i = 0; i < 26; i++) pts.push(new THREE.Vector3(s * 10.6, 0.4 + i * 0.3, -0.98));
    const b = bulbChain(pts, { size: 0.11, colors: [s < 0 ? '#ff4fa3' : '#3ec8ff'], every: 5, speed: 7 });
    set.add(b);
    towers.push(b);
  }

  // Lighting rig: a truss with moving-head spotlights sweeping the stage
  const truss = new THREE.Group();
  truss.position.set(0, 8.3, -2.2);
  set.add(truss);
  const steel = metal('#9a94b8', { roughness: 0.38 });
  for (const [y, z] of [[0.25, 0.25], [0.25, -0.25], [-0.25, 0.25], [-0.25, -0.25]]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 26, 8), steel);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, y, z);
    truss.add(bar);
  }
  for (let x = -13; x <= 13; x += 0.5) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6), steel);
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
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.55, 16), metal('#221c38', { roughness: 0.5 }));
    head.add(can);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(4) }));
    lens.rotation.x = Math.PI / 2;
    lens.position.y = -0.28;
    head.add(lens);
    const b = beam(col, { top: 0.22, bottom: 1.9, height: 13, opacity: 0.085 });
    head.add(b);
    heads.push({ yoke, head, i, beam: b, lens });
  });

  // The moving heads play a light show: a new pattern (and colours) every few seconds,
  // blended smoothly, and a fast gold wave for the big moments.
  const PAT = [
    (t, i, o) => [Math.sin(t * 0.5 + i) * 0.6, Math.sin(t * 0.7 + i * 1.7) * 0.55 - o * 0.08, 0.25 + Math.sin(t * 0.6 + i * 0.6) * 0.2], // roam
    (t, i, o) => [0, o * 0.17 * (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 0.9))), 0.3], // fan out and in
    (t, i, o) => [0, (i % 2 ? 1 : -1) * Math.sin(t * 0.8) * 0.55 - o * 0.04, 0.3 + Math.cos(t * 0.8) * 0.12], // criss-cross
    (t, i, o) => [Math.sin(t * 1.1 - i * 0.5) * 0.3, Math.sin(t * 1.1 - i * 0.5) * 0.5, 0.3], // wave
    (t, i, o) => [Math.sin(t * 0.8 + i) * 0.2, -o * 0.11 + Math.sin(t * 0.6) * 0.14, 0.5 + Math.sin(t * 0.7 + i) * 0.1] // centre stage
  ];
  const PALETTES = [
    beamCols,
    ['#ffd23f', '#ff7a1a', '#ff4fa3', '#ffffff', '#ff4fa3', '#ff7a1a', '#ffd23f'],
    ['#3ec8ff', '#22c55e', '#3ec8ff', '#ffffff', '#3ec8ff', '#22c55e', '#3ec8ff'],
    ['#a855f7', '#ff4fa3', '#a855f7', '#ffffff', '#a855f7', '#ff4fa3', '#a855f7']
  ].map((p) => p.map((c) => new THREE.Color(c)));
  const SLOT = 7, BLEND = 2;
  const goldC = new THREE.Color('#ffd23f'), cA = new THREE.Color(), cB = new THREE.Color();
  let partyK = 0, lastT = 0;
  function tickLights(t, m) {
    const dt = Math.min(0.1, Math.max(0, t - lastT));
    lastT = t;
    partyK += ((m === 'party' ? 1 : 0) - partyK) * Math.min(1, dt * 4);
    const n = Math.floor(t / SLOT);
    const f = Math.min(1, (t - n * SLOT) / BLEND);
    const bl = f * f * (3 - 2 * f);
    const pa = PAT[(n + PAT.length - 1) % PAT.length], pb = PAT[n % PAT.length];
    const ca = PALETTES[(n + PALETTES.length - 1) % PALETTES.length], cb = PALETTES[n % PALETTES.length];
    heads.forEach(({ yoke, head, i, beam: bm, lens }) => {
      const o = i - 3;
      const a = pa(t, i, o), b = pb(t, i, o);
      const w = Math.sin(t * 2.6 - i * 0.7); // party: a fast wave
      const pr = [w * 0.35, w * 0.6, 0.3];
      const v = (j) => (a[j] + (b[j] - a[j]) * bl) * (1 - partyK) + pr[j] * partyK;
      yoke.rotation.y = v(0);
      head.rotation.z = v(1);
      head.rotation.x = v(2);
      cA.copy(ca[i]).lerp(cb[i], bl).lerp(goldC, partyK * (i % 2 ? 1 : 0.5));
      bm.material.color.copy(cA);
      bm.material.opacity = 0.085 + partyK * 0.05;
      lens.material.color.copy(cB.copy(cA).multiplyScalar(4));
    });
  }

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
    tickLights(t, m);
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

// A classic stage microphone, held at its base (the group's origin) and pointing up its y axis:
// a ball of wire mesh on top, a chrome band, a tapered handle with a ribbed rubber grip,
// a small gold star badge and a cable trailing out of the bottom.
function buildMic() {
  const mic = new THREE.Group();
  // Wire mesh: light criss-cross wires over a dark foam ball you can just see through them
  const mesh = canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = '#2a2633'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#e8e6f4'; x.lineWidth = 2.2;
    for (let i = -h; i < w + h; i += 9) {
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke();
      x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke();
    }
  });
  mesh.repeat.set(3, 2);
  mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping;
  const grille = new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 20), new THREE.MeshStandardMaterial({
    map: mesh, metalness: 0.75, roughness: 0.4, bumpMap: mesh, bumpScale: 1.5, envMapIntensity: 1,
  }));
  grille.position.y = 0.42;
  // A ridge round the middle of the ball where the two halves of the grille meet
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 8, 40), chrome('#f2f0ff'));
  seam.rotation.x = Math.PI / 2;
  seam.position.y = 0.42;
  // Chrome collar that holds the ball
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.08, 0.05, 32), chrome('#f2f0ff'));
  collar.position.y = 0.315;
  const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.008, 8, 32), chrome('#f2f0ff'));
  lipRing.rotation.x = Math.PI / 2;
  lipRing.position.y = 0.34;
  // Handle: wider at the top, narrowing to the end, with a soft rounded tail
  const handleShape = [[0, -0.12], [0.03, -0.118], [0.04, -0.1], [0.045, 0], [0.058, 0.15], [0.074, 0.28], [0.078, 0.29], [0, 0.29]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const handle = new THREE.Mesh(new THREE.LatheGeometry(handleShape, 32), satin('#1d1a26', { roughness: 0.5 }));
  // Rubber grip on the lower part, with ribs running along it
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.048, 0.16, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: '#121018', roughness: 0.9, bumpMap: pattern('ribs'), bumpScale: 3 }),
  );
  grip.position.y = 0.05;
  for (const y of [-0.03, 0.13]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(y < 0 ? 0.048 : 0.057, 0.006, 6, 28), chrome('#c9c4dd'));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    mic.add(ring);
  }
  // Gold star badge on the front of the handle
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 0.011 : 0.025;
    (i ? star.lineTo : star.moveTo).call(star, Math.cos(a) * rr, -Math.sin(a) * rr);
  }
  const badge = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }), chrome('#ffc400'));
  badge.position.set(0, 0.22, 0.066);
  badge.rotation.x = -0.1;
  // Cable out of the bottom, curling away and down
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    [0, -0.11, 0], [0, -0.2, 0.01], [-0.06, -0.31, 0.03], [-0.2, -0.38, 0.04], [-0.4, -0.37, 0.02], [-0.6, -0.42, 0],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 40, 0.014, 8), satin('#15121c', { roughness: 0.6 }));
  mic.add(grille, seam, collar, lipRing, handle, grip, badge, cable);
  return mic;
}

// Tileable water textures, drawn once: gentle ripples (as a normal map) and the
// net of bright light lines you see on the bottom of a pool (caustics).
function waterTex(kind) {
  const N = 256, c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data, TAU = Math.PI * 2;
  const h = (u, v) => Math.sin(TAU * (2 * u + v)) * 0.5 + Math.sin(TAU * (-u + 3 * v)) * 0.35 + Math.sin(TAU * (3 * u - 2 * v)) * 0.25 + Math.sin(TAU * (5 * u + 4 * v)) * 0.12;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N, k = (j * N + i) * 4;
    if (kind === 'ripples') {
      const e = 1 / N, dx = (h(u + e, v) - h(u - e, v)) * 2.2, dy = (h(u, v + e) - h(u, v - e)) * 2.2;
      const l = Math.hypot(dx, dy, 1);
      d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255;
    } else {
      const f = h(u, v) + h(v * 2 % 1, u) * 0.6;
      const g = Math.exp(-f * f * 9) * 255;
      d[k] = d[k + 1] = d[k + 2] = g;
    }
    d[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (kind === 'ripples') t.colorSpace = THREE.NoColorSpace;
  return t;
}

function buildLewis() {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  // Watery slime: clear deep-ocean blue that gets darker where it's thick, with ripples on the surface
  const ripples = waterTex('ripples');
  ripples.repeat.set(3, 2);
  const blue = new THREE.MeshPhysicalMaterial({
    color: '#2367c8', roughness: 0.07, transmission: 0.82, thickness: 1.5, ior: 1.33,
    attenuationColor: '#002f80', attenuationDistance: 0.35,
    emissive: '#06347f', emissiveIntensity: 0.32,
    clearcoat: 0.5, clearcoatRoughness: 0.06, specularIntensity: 0.55, envMapIntensity: 0.35,
    normalMap: ripples, normalScale: new THREE.Vector2(0.16, 0.16),
  });
  // The hands and drips are small, so they need a cloudier slime or they look like dark glass
  const hand = blue.clone();
  hand.transmission = 0.45;
  hand.normalMap = null;
  hand.emissiveIntensity = 0.5;
  // Glowing edge: light scatters through thin slime at the edges (a soft additive rim)
  const rimMat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color('#14a6c8') }, k: { value: 0.6 } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 color; uniform float k; varying vec3 vN; varying vec3 vV;
      void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); gl_FragColor = vec4(color * f * k, 1.0); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const ink = satin('#16123a', { roughness: 0.6 });

  // Gumdrop jelly body
  const prof = [[0, 0], [0.82, 0.02], [0.92, 0.3], [0.9, 0.7], [0.8, 1.1], [0.6, 1.45], [0.32, 1.68], [0, 1.74]].map(([r, y]) => new THREE.Vector2(r, y));
  const bodyGeo = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(40), 64);
  bodyGeo.rotateY(Math.PI); // put the lathe's seam at the back, away from the face
  const bodyBase = bodyGeo.attributes.position.array.slice();
  const body = new THREE.Mesh(bodyGeo, blue);
  const rim = new THREE.Mesh(bodyGeo, rimMat);
  rim.scale.setScalar(1.008);
  rim.renderOrder = 2;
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
  inner.add(body, rim);
  // Goo running down his sides from under the hat, each ending in a fat drop
  const drips = [];
  for (const [a0, len] of [[-0.82, 0.52], [-1.3, 0.36], [0.9, 0.6], [1.45, 0.34], [2.6, 0.4], [-2.4, 0.35]]) {
    const y0 = 1.5, y1 = y0 - len;
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const y = y0 - (len * i) / 8;
      const r = surfZ(0, y, 0) - 0.03 + 0.03 * (i / 8);
      pts.push(new THREE.Vector3(Math.sin(a0) * r, y, Math.cos(a0) * r));
    }
    const run = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.055, 10), hand);
    // a teardrop: narrow at the top where it hangs from the run, round at the bottom
    const dropGeo = new THREE.SphereGeometry(0.075, 16, 12);
    const dp = dropGeo.attributes.position;
    for (let i = 0; i < dp.count; i++) { const yy = dp.getY(i); if (yy > 0) { const k = 1 - (yy / 0.075) * 0.55; dp.setX(i, dp.getX(i) * k); dp.setZ(i, dp.getZ(i) * k); dp.setY(i, yy * 1.6); } }
    dropGeo.computeVertexNormals();
    const drop = new THREE.Mesh(dropGeo, hand);
    const re = surfZ(0, y1, 0) + 0.01;
    drop.position.set(Math.sin(a0) * re, y1, Math.cos(a0) * re);
    drop.userData = { y1, ph: Math.random() * 6 };
    drips.push(drop);
    inner.add(run, drop);
  }
  // Drippy bottom blobs
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), blue);
    d.position.set(Math.sin(a) * 0.78, 0.08, Math.cos(a) * 0.78);
    inner.add(d);
  }
  // Inside: shimmering light lines, like sunlight through water, and bubbles that float up
  const caustic = waterTex('caustic');
  caustic.repeat.set(2, 2);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 32, 20),
    new THREE.MeshStandardMaterial({ color: '#0b3f8f', emissive: '#5fd2ff', emissiveMap: caustic, emissiveIntensity: 1, roughness: 0.8 }),
  );
  core.scale.set(1.1, 1.2, 0.75);
  core.position.set(0, 0.62, 0.12);
  inner.add(core);
  const bubbleMat = new THREE.MeshPhysicalMaterial({ color: '#e8f4ff', roughness: 0.3, transparent: true, opacity: 0.45, envMapIntensity: 0.5 });
  const bubbles = [];
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.035 + Math.random() * 0.04, 12, 8), bubbleMat);
    b.userData = { a: Math.random() * Math.PI * 2, r: 0.15 + Math.random() * 0.4, sp: 0.12 + Math.random() * 0.15, ph: Math.random() };
    bubbles.push(b);
    inner.add(b);
  }

  // Eyes, pupils, brows
  const face = new THREE.Group();
  inner.add(face);
  const pupils = [], eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), satin('#e6e6ee', { roughness: 0.45, clearcoat: 0.2 }));
    eye.scale.set(1, 1.15, 0.55);
    eye.position.set(s * 0.24, 1.22, 0.64);
    face.add(eye);
    eyes.push(eye);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), ink);
    p.scale.set(1, 1.2, 0.5);
    p.position.set(s * 0.25, 1.21, 0.73);
    face.add(p);
    pupils.push(p);
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 16, Math.PI * 0.7), ink);
    brow.rotation.z = Math.PI * 0.15;
    brow.position.set(s * 0.25, 1.36, surfZ(s * 0.25, 1.48, -0.02));
    face.add(brow);
    brows.push(brow);
  }
  // Monocle on his left (viewer's right) eye: a chunky gold rim with a glass lens, turned to
  // follow the curve of his face, and a chain of little links hanging down the side
  const gold = chrome('#ffc400', { roughness: 0.18 });
  const mono = new THREE.Group();
  // Far enough out that the eye and pupil never poke through, even when his body jiggles
  mono.position.set(0.24, 1.22, surfZ(0.24, 1.22, 0.18));
  mono.rotation.set(-0.12, 0.15, 0);
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.026, 12, 40), gold);
  const lip2 = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.01, 8, 40), gold);
  lip2.position.z = -0.012;
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.19, 40),
    new THREE.MeshPhysicalMaterial({ color: '#e6f6ff', roughness: 0.02, transparent: true, opacity: 0.16, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false }),
  );
  mono.add(rimRing, lip2, lens);
  face.add(mono);
  const chainCurve = new THREE.CatmullRomCurve3([[0.43, 1.16, 0.1], [0.5, 1.04], [0.56, 0.92], [0.6, 0.8], [0.62, 0.7]]
    .map(([x, y, out = 0.03]) => new THREE.Vector3(x, y, surfZ(x, y, out))));
  const linkGeo = new THREE.TorusGeometry(0.016, 0.0055, 6, 12);
  const nLinks = Math.round(chainCurve.getLength() / 0.026);
  for (let i = 0; i <= nLinks; i++) {
    const u = i / nLinks, link = new THREE.Mesh(linkGeo, gold);
    link.position.copy(chainCurve.getPointAt(u));
    link.lookAt(link.position.clone().add(chainCurve.getTangentAt(u)));
    link.rotateY(Math.PI / 2);
    link.rotateZ(i % 2 ? Math.PI / 2 : 0);
    face.add(link);
  }

  // Moustache: a drawn cartoon handlebar (thick in the middle with a little split, tapering
  // into curled-up tips), given soft rounded edges and wrapped onto the curve of his face
  const stache = satin('#1f1429', { roughness: 0.45 });
  const half = [[0, 0.992], [0.07, 1.004], [0.16, 0.997], [0.245, 0.984], [0.3, 0.987], [0.338, 1.004], [0.355, 1.03], [0.34, 1.054],
    [0.312, 1.056], [0.298, 1.04], [0.31, 1.026], [0.312, 1.012], [0.296, 0.993], [0.262, 0.966], [0.2, 0.933], [0.11, 0.917], [0.04, 0.928], [0, 0.948]]
    .map(([x, y]) => [x, y - 0.03]); // sits a little lower, clear of the monocle
  const outline = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape();
  shape.moveTo(outline[0].x, outline[0].y);
  shape.splineThru([...outline.slice(1), outline[0]]);
  const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.016, bevelSegments: 5, curveSegments: 40 });
  const sp = sg.attributes.position, sn = sg.attributes.normal;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const zs = surfZ(Math.abs(x), y, 0);
    sp.setZ(i, zs + 0.012 + z + 0.03);
    // turn the normal with the face's curve so the light falls on it the same way
    const ang = Math.asin(Math.max(-1, Math.min(1, x / Math.max(0.3, Math.hypot(x, zs)))));
    const nx = sn.getX(i), nz = sn.getZ(i);
    sn.setXYZ(i, nx * Math.cos(ang) + nz * Math.sin(ang), sn.getY(i), -nx * Math.sin(ang) + nz * Math.cos(ang));
  }
  face.add(new THREE.Mesh(sg, stache));
  const smilePts = [-0.13, -0.07, 0, 0.07, 0.13].map((x) => { const y = 0.86 - (0.13 * 0.13 - x * x) * 3; return new THREE.Vector3(x, y, surfZ(x, y, 0.015)); });
  const smile = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smilePts), 16, 0.022, 8), gloss('#3a0f3f'));
  face.add(smile);
  // Talking mouth: an open "D" (flat top, round bottom) with a tongue; the smile hides while it's open
  const mouth = new THREE.Group();
  mouth.position.set(0, 0.86, surfZ(0, 0.86, -0.035));
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.14, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gloss('#3a0f3f', { roughness: 0.6 }));
  cavity.scale.z = 0.5;
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 10), gloss('#ff6f91'));
  tongue.scale.set(1.15, 0.55, 0.5);
  tongue.position.set(0, -0.105, 0.025);
  const lip = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.27, 4, 8), gloss('#3a0f3f'));
  lip.rotation.z = Math.PI / 2;
  mouth.add(cavity, tongue, lip);
  mouth.scale.y = 0.05;
  mouth.visible = false;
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
  inner.add(hat);
  const dark = felt('#2b2547');
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 40), felt('#1e1a33'));
  hat.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.72, 40), dark);
  crown.position.y = 0.39;
  hat.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 0.14, 40), satin('#7b3fe4', { sheen: 0.8, sheenColor: new THREE.Color('#d9b8ff') }));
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
  const red = satin('#ff3b4f', { sheen: 0.8, sheenColor: new THREE.Color('#ffb3bd') });
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 4), red);
    w.rotation.z = s * Math.PI / 2;
    w.position.set(s * 0.13, 0.62, 0.9);
    inner.add(w);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), satin('#d61f37'));
  knot.position.set(0, 0.62, 0.92);
  inner.add(knot);

  // Hands: one waving, one holding the mic
  const handL = new THREE.Group();
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), hand);
  handL.add(hl);
  handL.position.set(-0.98, 0.95, 0.35);
  inner.add(handL);
  const handR = new THREE.Group();
  handR.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), hand));
  handR.add(buildMic());
  handR.position.set(0.82, 0.78, 0.6);
  handR.rotation.z = 0.3;
  inner.add(handR);

  // Idle: breathing, a gentle sway, blinking, looking around, the hat bobbing behind.
  // Talking: the mouth follows his voice, he nods along, his brows go up, the mic comes up and
  // the other hand gestures (a new gesture every second or so).
  const HAND_L = { x: -0.98, y: 0.95, z: 0.35 };
  const GESTURES = [[-1.05, 1.25, 0.55], [-0.85, 1.05, 0.8], [-1.15, 1.5, 0.35], [-0.7, 0.9, 0.85]];
  const sm = { lv: 0, talk: 0, last: 0, yaw: 0, yawTo: 0, yawAt: 2, blinkAt: 1.5, gest: 0, gestAt: 0, hand: new THREE.Vector3(HAND_L.x, HAND_L.y, HAND_L.z), mic: 0 };
  const handTo = new THREE.Vector3();
  const ease = (k, dt) => 1 - Math.exp(-k * dt);
  return {
    group: g,
    tick(t, { speaking = false, level = 0 } = {}) {
      const dt = Math.min(0.1, Math.max(0, t - sm.last));
      sm.last = t;
      // Smooth the voice so the mouth moves like speech, not like a flicker
      const target = speaking ? Math.min(1, level * 1.4) : 0;
      sm.lv += (target - sm.lv) * ease(target > sm.lv ? 28 : 16, dt);
      sm.talk += ((speaking ? 1 : 0) - sm.talk) * ease(5, dt);
      const lv = sm.lv, talk = sm.talk;

      // Body: breathe, sway, and nod with the words
      const br = Math.sin(t * 1.6);
      inner.scale.set(1 - br * 0.006 + lv * 0.012, 1 + br * 0.012 + lv * 0.02, 1 - br * 0.006 + lv * 0.012);
      inner.rotation.z = Math.sin(t * 0.6) * 0.03 + Math.sin(t * 3.1) * 0.02 * talk;
      inner.rotation.x = -lv * 0.07 + Math.sin(t * 0.9) * 0.01;
      // Look around now and then: at the camera, the contestants, the crowd
      if (t >= sm.yawAt) { sm.yawTo = [0, 0, -0.35, 0.25, -0.15][Math.floor(Math.random() * 5)]; sm.yawAt = t + 2.5 + Math.random() * 4; }
      if (talk > 0.5) sm.yawTo = Math.min(sm.yawTo, 0.05);
      sm.yaw += (sm.yawTo - sm.yaw) * ease(3, dt);
      inner.rotation.y = sm.yaw;
      // Jiggle: the goo ripples gently all the time and wobbles more when he talks.
      // Kept small at the front so his face stays on the surface.
      const pos = bodyGeo.attributes.position, arr = pos.array, amp = 0.018 + talk * 0.012 + lv * 0.02;
      for (let i = 0; i < arr.length; i += 3) {
        const x = bodyBase[i], y = bodyBase[i + 1], z = bodyBase[i + 2];
        const th = Math.atan2(x, z);
        const front = 0.3 + 0.7 * (1 - Math.cos(th)) / 2;
        const top = Math.min(1, y / 0.3) * Math.min(1, (1.74 - y) / 0.25);
        const w = 1 + amp * front * top * (Math.sin(3 * th + t * 1.8) * Math.sin(y * 5 - t * 2.2) * 0.6 + Math.sin(5 * th - t * 1.3 + y * 3) * 0.4);
        arr[i] = x * w; arr[i + 2] = z * w;
      }
      pos.needsUpdate = true;
      bodyGeo.computeVertexNormals();
      // Drops slowly stretch and spring back as if about to fall
      for (const d of drips) {
        const s = 1 + Math.max(0, Math.sin(t * 0.9 + d.userData.ph)) * 0.35;
        d.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
        d.position.y = d.userData.y1 - 0.03 - (s - 1) * 0.06;
      }
      // Bubbles rise through the body and start again at the bottom; the core pulses with his voice
      for (const b of bubbles) {
        const u = b.userData, k = (u.ph + t * u.sp) % 1, y = 0.15 + k * 1.15;
        const w = Math.max(0, 0.62 - Math.abs(y - 0.8) * 0.5) * u.r / 0.55;
        b.position.set(Math.sin(u.a + t * 0.3) * w, y, Math.cos(u.a + t * 0.3) * w * 0.7 - 0.05);
        b.scale.setScalar(Math.min(1, k * 8, (1 - k) * 8));
      }
      core.material.emissiveIntensity = 1.3 + lv * 0.8 + Math.sin(t * 1.6) * 0.08;
      // The water moves: ripples drift over the surface, light lines shimmer inside
      ripples.offset.set(t * 0.035, t * 0.05);
      caustic.offset.set(Math.sin(t * 0.4) * 0.15 + t * 0.02, t * 0.045);
      pupils.forEach((p, i) => { p.position.x = (i ? 0.25 : -0.25) + sm.yaw * 0.08 + Math.sin(t * 0.7) * 0.01; });
      // Blink every few seconds (sometimes twice)
      if (t >= sm.blinkAt + 0.14) sm.blinkAt = t + 2 + Math.random() * 3.5 - (Math.random() < 0.2 ? 1.85 : 0);
      const bl = t >= sm.blinkAt ? 0.12 : 1;
      eyes.forEach((e) => { e.scale.y = 1.15 * bl; });
      pupils.forEach((p) => { p.scale.y = 1.2 * bl; });
      brows.forEach((b) => { b.position.y = 1.36 + lv * 0.05 + talk * 0.015; });
      hat.rotation.z = -0.12 + Math.sin(t * 0.6 - 0.6) * 0.035 - lv * 0.03;
      hat.position.y = 1.66 + Math.max(0, Math.sin(t * 1.6 - 0.5)) * 0.01 + lv * 0.02;

      // Mouth: open with the voice, the smile shows when it closes
      mouth.visible = talk > 0.05;
      mouth.scale.y = 0.06 + lv * 1.3;
      mouth.scale.x = 0.95 + lv * 0.25;
      smile.visible = talk < 0.5;

      // Mic hand: while he talks he holds the mic out in front, level with his mouth and off to
      // the side, so it never sinks into his face or the desk. It comes forward first, then turns.
      sm.mic += ((speaking ? 1 : 0) - sm.mic) * ease(4, dt);
      const mk = sm.mic, fwd = Math.min(1, mk * 2);
      handR.position.set(0.82 - mk * 0.1, 0.78 + mk * 0.1 + Math.sin(t * 1.6) * 0.015, 0.6 + fwd * 0.42);
      handR.rotation.z = 0.3 + mk * 1.37;
      // Other hand: rests and bobs; while talking it gestures
      if (speaking && t >= sm.gestAt) { sm.gest = Math.floor(Math.random() * GESTURES.length); sm.gestAt = t + 0.8 + Math.random() * 0.9; }
      const gp = GESTURES[sm.gest];
      if (talk > 0.3) handTo.set(gp[0], gp[1] + lv * 0.08, gp[2]);
      else handTo.set(HAND_L.x, HAND_L.y + Math.sin(t * 1.6 + 0.4) * 0.03, HAND_L.z);
      sm.hand.lerp(handTo, ease(6, dt));
      handL.position.copy(sm.hand);
    }
  };
}

function buildHostDesk() {
  const g = new THREE.Group();
  const CZ = -0.32; // shared centre for both Lewis and his wrap-around booth

  const shellMat = lacquer('#2c1c8e', { metalness: 0.38, roughness: 0.36, bumpMap: pattern('ribs'), bumpScale: 2.2 });
  const darkInner = satin('#160a42', { roughness: 0.72 });
  const goldMat = metal('#ffcf3a', { roughness: 0.26 });
  const chromeMat = chrome('#e6e2ff', { roughness: 0.14 });
  const floorLed = glow('#3ec8ff', 1.35);
  const basinGlow = glow('#1cb8e8', 1.25);

  const ARC = Math.PI * 1.24;
  const A0 = -ARC / 2;

  // Helper: build a smooth beveled C-arc slab in XZ centred at (0, y, CZ)
  function arcSlab(rIn, rOut, depth, bevel, arcHalf, mat) {
    const sh = new THREE.Shape();
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const a = -arcHalf + (i / steps) * (arcHalf * 2);
      const x = Math.sin(a) * rOut, y = Math.cos(a) * rOut;
      if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
    }
    for (let i = steps; i >= 0; i--) {
      const a = -arcHalf + (i / steps) * (arcHalf * 2);
      sh.lineTo(Math.sin(a) * rIn, Math.cos(a) * rIn);
    }
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4
    });
    geo.rotateX(Math.PI / 2); // 2D +Y -> 3D +Z (front), +Z extrusion -> -Y (down)
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function frontArcTorus(r, tube, arc, mat) {
    const geo = new THREE.TorusGeometry(r, tube, 12, 48, arc);
    geo.rotateZ(Math.PI / 2 - arc / 2);
    geo.rotateX(Math.PI / 2);
    return new THREE.Mesh(geo, mat);
  }

  // Stepped circular base plinth + glowing cyan under-trim reflecting in the mirror floor
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.17, 1.27, 0.14, 48, 1, false, A0, ARC), metal('#231668', { roughness: 0.38 }));
  plinth.position.set(0, 0.07, CZ);
  plinth.receiveShadow = true;
  g.add(plinth);

  const underLed = frontArcTorus(1.23, 0.024, ARC, floorLed);
  underLed.position.set(0, 0.14, CZ);
  g.add(underLed);

  // Flared wrap-around ribbed lacquer front body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.12, 0.94, 48, 1, false, A0, ARC), shellMat);
  body.position.set(0, 0.61, CZ);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Solid inner shelf / basin that Lewis sits inside, with a glowing watery-cyan waist collar
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.66, 40), darkInner);
  basin.position.set(0, 0.33, CZ);
  const basinRing = new THREE.Mesh(new THREE.TorusGeometry(0.915, 0.026, 12, 44), basinGlow);
  basinRing.rotation.x = Math.PI / 2;
  basinRing.position.set(0, 1.01, CZ);
  g.add(basin, basinRing);

  // Curved brushed-gold countertop (y = 1.10 top — leaves Lewis's red bow tie completely visible!)
  const counter = arcSlab(0.92, 1.33, 0.075, 0.028, Math.PI * 0.64, goldMat);
  counter.position.set(0, 1.1, CZ);
  g.add(counter);

  // Recessed dark satin writing pad inlay on the top of the curved counter
  const pad = arcSlab(0.97, 1.24, 0.014, 0.004, Math.PI * 0.58, darkInner);
  pad.position.set(0, 1.132, CZ);
  g.add(pad);

  // Curved brass molding trims framing the front badge area
  for (const [r, y] of [[1.235, 0.97], [1.145, 0.29]]) {
    const trim = frontArcTorus(r, 0.022, Math.PI * 0.96, goldMat);
    trim.position.set(0, y, CZ);
    g.add(trim);
  }

  // Curved front PARTY PIT broadcast badge wrapped tightly onto the desk arc
  const logo = canvasTex(768, 340, (x, w, h) => {
    x.fillStyle = 'rgba(18, 8, 56, 0.55)';
    rr(x, 28, 18, w - 56, h - 36, 56);
    x.fill();
    x.strokeStyle = '#ffcf3a';
    x.lineWidth = 10;
    rr(x, 28, 18, w - 56, h - 36, 56);
    x.stroke();
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `128px ${FONT}`;
    x.lineWidth = 18;
    x.lineJoin = 'round';
    x.strokeStyle = '#ff3b4f';
    x.strokeText('PARTY', w / 2, 118);
    x.fillStyle = '#fff';
    x.fillText('PARTY', w / 2, 118);
    x.strokeStyle = '#b57f00';
    x.strokeText('PIT', w / 2, 232);
    x.fillStyle = '#ffd23f';
    x.fillText('PIT', w / 2, 232);
  });
  const plaque = new THREE.Mesh(
    new THREE.CylinderGeometry(1.225, 1.155, 0.6, 36, 1, true, -0.58, 1.16),
    new THREE.MeshStandardMaterial({ map: logo, transparent: true, roughness: 0.42, envMapIntensity: 0.25 })
  );
  plaque.position.set(0, 0.63, CZ);
  g.add(plaque);

  // Curved marquee bulbs seated in chrome sockets along the lower front curve
  const pts = [];
  const NB = 15;
  const m4 = new THREE.Matrix4();
  const sockets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.044, 10, 8), chromeMat, NB);
  for (let i = 0; i < NB; i++) {
    const a = -0.78 + (i / (NB - 1)) * 1.56;
    const x = Math.sin(a) * 1.15;
    const z = CZ + Math.cos(a) * 1.15;
    pts.push(new THREE.Vector3(x, 0.21, z));
    sockets.setMatrixAt(i, m4.makeTranslation(Math.sin(a) * 1.12, 0.21, CZ + Math.cos(a) * 1.12));
  }
  const bulbs = bulbChain(pts, { size: 0.036, colors: ['#ffe9a0'], every: 3, speed: 3.5 });
  g.add(sockets, bulbs);

  // Glossy deep-ocean slime oozing seamlessly from Lewis's waist across the gold rim (flanking the plaque cleanly)
  const slimeMat = new THREE.MeshPhysicalMaterial({
    color: '#1b5ac2', roughness: 0.08, metalness: 0.02,
    emissive: '#062c70', emissiveIntensity: 0.28,
    clearcoat: 0.65, clearcoatRoughness: 0.08, envMapIntensity: 0.45,
    transparent: true, opacity: 0.92
  });
  const blobGeo = new THREE.SphereGeometry(1, 20, 14);
  for (const [a, r, sx, sy, sz] of [
    [-0.64, 0.96, 0.22, 0.032, 0.24],
    [-0.66, 1.16, 0.24, 0.034, 0.20],
    [-0.76, 1.24, 0.14, 0.030, 0.14],
    [0.64, 1.02, 0.16, 0.028, 0.19],
    [0.66, 1.22, 0.14, 0.028, 0.13],
  ]) {
    const b = new THREE.Mesh(blobGeo, slimeMat);
    b.scale.set(sx, sy, sz);
    b.position.set(Math.sin(a) * r, 1.132, CZ + Math.cos(a) * r);
    b.rotation.y = a;
    g.add(b);
  }
  for (const [ax, dropH, r] of [[-0.64, 0.21, 0.044], [-0.75, 0.13, 0.034], [0.66, 0.14, 0.036]]) {
    const sx = Math.sin(ax) * 1.32, sz = CZ + Math.cos(ax) * 1.32;
    const lip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.95, 12, 10), slimeMat);
    lip.scale.set(1.15, 0.7, 1.15);
    lip.position.set(sx, 1.11, sz);
    const run = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.62, dropH, 8, 12), slimeMat);
    run.position.set(sx, 1.095 - dropH / 2, sz);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), slimeMat);
    bead.scale.set(0.95, 1.22, 0.95);
    bead.position.set(sx, 1.075 - dropH, sz + 0.006);
    g.add(lip, run, bead);
  }

  // Host cue cards fanned neatly on the left wing of the curved desk
  const cardTex = canvasTex(128, 176, (x, w, h) => {
    x.fillStyle = '#fffdf7';
    rr(x, 4, 4, w - 8, h - 8, 14);
    x.fill();
    x.fillStyle = '#ff3b4f';
    rr(x, 14, 14, w - 28, 22, 8);
    x.fill();
    x.fillStyle = '#c4bce0';
    for (let i = 0; i < 4; i++) x.fillRect(16, 52 + i * 24, w - 32 - (i % 2) * 20, 10);
  });
  const cardMat = satin('#ffffff', { map: cardTex, roughness: 0.65 });
  const cardGeo = new THREE.BoxGeometry(0.24, 0.012, 0.32);
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(cardGeo, cardMat);
    c.position.set(-0.98 + i * 0.04, 1.14 + i * 0.012, CZ + 0.56 + i * 0.02);
    c.rotation.y = 0.72 - i * 0.22;
    c.castShadow = true;
    g.add(c);
  }

  // Brass-bezeled "ON AIR" studio tally dome on the right wing (brightens when Lewis speaks!)
  const tallyGroup = new THREE.Group();
  tallyGroup.position.set(0.88, 1.135, CZ + 0.74);
  const tallyBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.055, 24), goldMat);
  tallyBase.position.y = 0.027;
  const tallyMat = glow('#ff3b4f', 0.8);
  const tallyDome = new THREE.Mesh(new THREE.SphereGeometry(0.082, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), tallyMat);
  tallyDome.position.y = 0.052;
  tallyGroup.add(tallyBase, tallyDome);
  g.add(tallyGroup);

  // Lewis nestled snugly inside the curved booth
  const lewis = buildLewis();
  lewis.group.scale.setScalar(0.95);
  lewis.group.position.set(0, 0.64, CZ);
  g.add(lewis.group);

  // Keep him lit with a real (invisible) light from the rig above, not a floating cone
  const key = new THREE.SpotLight('#dfe9ff', 42, 14, 0.45, 0.6, 1.5);
  key.position.set(1.5, 7.5, 3.5);
  key.target.position.set(0, 1.6, CZ);
  g.add(key, key.target);

  const head = new THREE.Vector3(0.1, 2.55, 0);
  return {
    group: g,
    tick: (t, voice) => {
      lewis.tick(t, voice);
      bulbs.tick(t);
      const speaking = !!voice?.speaking;
      tallyMat.emissiveIntensity = speaking ? 2.6 + Math.sin(t * 10) * 0.6 : 0.75 + Math.sin(t * 2) * 0.15;
      basinGlow.emissiveIntensity = speaking ? 1.8 + (voice.level || 0) * 1.2 : 1.15 + Math.sin(t * 1.8) * 0.15;
    },
    /** Just above his hat, in the world (where his speech bubble hangs). */
    bubbleWorld: (out) => { lewis.group.updateWorldMatrix(true, false); return out.copy(head).applyMatrix4(lewis.group.matrixWorld); }
  };
}

/* ---------- studio audience (dark silhouettes in the foreground) ---------- */

function buildAudience() {
  const g = new THREE.Group();
  const mat = matte('#0c0624');
  const bodyGeo = new THREE.CapsuleGeometry(0.3, 0.45, 6, 14);
  const headGeo = new THREE.SphereGeometry(0.22, 16, 12);
  // Single clean cartoon arm capsule pivoted at its shoulder end so it always connects to the body
  const armGeo = new THREE.CapsuleGeometry(0.068, 0.42, 6, 10);
  armGeo.translate(0, 0.21, 0);
  const people = [];
  // Seated low along the bottom edge so heads & cheering arms stay completely clear of risers and podium nameplates
  const rows = [{ z: 9.2, y: -0.02, n: 22 }, { z: 10.3, y: 0.32, n: 24 }];
  rows.forEach((row, ri) => {
    const riser = new THREE.Mesh(new THREE.BoxGeometry(30, 0.45, 1.1), new THREE.MeshStandardMaterial({ color: '#0a041c', roughness: 0.95 }));
    riser.position.set(0, row.y - 0.22, row.z);
    g.add(riser);
    for (let i = 0; i < row.n; i++) {
      const p = new THREE.Group();
      const x = -12 + (i + (ri % 2) * 0.5) * (24 / row.n) + (Math.random() - 0.5) * 0.25;
      const hgt = 0.9 + Math.random() * 0.2;
      p.position.set(x, row.y + hgt * 0.38, row.z + (Math.random() - 0.5) * 0.2);
      const body = new THREE.Mesh(bodyGeo, mat);
      const head = new THREE.Mesh(headGeo, mat);
      head.position.y = 0.62;
      p.add(body, head);
      const arms = [];
      for (const s of [-1, 1]) {
        const a = new THREE.Mesh(armGeo, mat);
        a.position.set(s * 0.29, 0.26, 0);
        a.visible = false;
        p.add(a);
        arms.push(a);
      }
      // Some people hold up their phone, glowing
      let phone = null;
      if (Math.random() < 0.1) {
        phone = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.18), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe8ff').multiplyScalar(2.4) }));
        phone.position.set(0.34, 0.78, -0.05);
        phone.rotation.y = Math.PI;
        p.add(phone);
      }
      g.add(p);
      people.push({ p, head, arms, phone, phase: Math.random() * 10, base: p.position.y, cheer: Math.random() < 0.65, act: null, from: 0, until: 0, next: 1 + Math.random() * 10 });
    }
  });
  // Now and then someone claps or waves; in big moments most of them jump and cheer
  const ACTS = ['clap', 'clap', 'wave', 'lean'];
  function arm(a, side, rz, y = 0.26) {
    a.visible = true;
    a.position.set(side * 0.29, y, 0);
    a.rotation.set(0, 0, rz);
  }
  return {
    group: g,
    tick(t, mode) {
      for (const pp of people) {
        const party = mode === 'party' && pp.cheer;
        if (!pp.act && t >= pp.next) {
          pp.act = ACTS[Math.floor(Math.random() * ACTS.length)];
          pp.from = t;
          pp.until = t + 1.4 + Math.random() * 1.8;
        } else if (pp.act && t >= pp.until) {
          pp.act = null;
          pp.next = t + 5 + Math.random() * 14;
        }
        const act = party ? 'party' : pp.act;
        const ph = pp.phase;
        pp.p.rotation.z = Math.sin(t * 0.8 + ph) * 0.045 + (act === 'lean' ? Math.sin(Math.min(1, (t - pp.from) * 2) * Math.PI / 2) * 0.11 * (ph % 2 > 1 ? 1 : -1) : 0);
        pp.head.position.x = Math.sin(t * 0.45 + ph * 1.3) * 0.045;
        pp.head.position.y = 0.62 + (act === 'lean' ? 0.028 : 0);
        let y = pp.base + Math.sin(t * 1.7 + ph) * 0.018;
        const [l, r] = pp.arms;
        if (act === 'party') {
          y = pp.base + Math.abs(Math.sin(t * 7 + ph)) * 0.12;
          arm(l, -1, 0.36 + Math.sin(t * 9 + ph) * 0.22);
          arm(r, 1, -(0.36 + Math.sin(t * 9 + ph + 1) * 0.22));
        } else if (act === 'clap') {
          // Pivoted from the shoulders, swinging smoothly together so hands meet cleanly
          const c = Math.abs(Math.sin((t - pp.from) * 9));
          arm(l, -1, -(0.14 + c * 0.32), 0.3);
          arm(r, 1, 0.14 + c * 0.32, 0.3);
          y += c * 0.016;
        } else if (act === 'wave') {
          l.visible = false;
          arm(r, 1, -(0.34 + Math.sin((t - pp.from) * 7) * 0.32));
        } else {
          l.visible = false;
          r.visible = false;
        }
        pp.p.position.y = y;
        if (pp.phone) pp.phone.position.y = 0.78 + Math.sin(t * 1.3 + ph) * 0.035;
      }
    }
  };
}
