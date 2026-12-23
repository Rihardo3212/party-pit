// Lewis, the presenter, on the booth stage: a solid blue gumdrop with a top hat, monocle and
// microphone. tick(t, voice) moves him; his mouth follows his voice.
import { THREE, TOY, paint, limb } from './kit.js';

export function buildLewis() {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  const blue = paint('#2f86ff');
  const ink = paint('#16123a');

  // Gumdrop jelly body
  const prof = [[0, 0], [0.82, 0.02], [0.92, 0.3], [0.9, 0.7], [0.8, 1.1], [0.6, 1.45], [0.32, 1.68], [0, 1.74]].map(([r, y]) => new THREE.Vector2(r, y));
  const bodyGeo = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(40), 64);
  bodyGeo.rotateY(Math.PI); // put the lathe's seam at the back, away from the face
  const bodyBase = bodyGeo.attributes.position.array.slice();
  const body = new THREE.Mesh(bodyGeo, blue);
  // Depth of the body's front surface at (x, y), so face parts sit on it rather than inside it
  const surfZ = (x, y, out = 0.02) => {
    let r = 0;
    for (let i = 1; i < prof.length; i++) {
      const a = prof[i - 1], b = prof[i];
      if (y >= a.y && y <= b.y) { r = a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y)); break; }
    }
    return Math.sqrt(Math.max(0, r * r - x * x)) + out;
  };
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.62, 40, 28), paint('#7db8ff'));
  belly.scale.set(1, 0.72, 0.4);
  belly.position.set(0, 0.36, 0.7);
  inner.add(body, belly);

  // Eyes, pupils, brows
  const face = new THREE.Group();
  inner.add(face);
  const pupils = [], eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), paint('#ffffff'));
    eye.scale.set(1, 1.15, 0.55);
    eye.position.set(s * 0.24, 1.22, 0.64);
    face.add(eye);
    eyes.push(eye);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), ink);
    p.scale.set(1, 1.2, 0.5);
    p.position.set(s * 0.25, 1.21, 0.73);
    face.add(p);
    pupils.push(p);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    glint.position.set(0.035, 0.035, 0.075);
    p.add(glint);
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 16, Math.PI * 0.7), ink);
    brow.rotation.z = Math.PI * 0.15;
    brow.position.set(s * 0.25, 1.36, surfZ(s * 0.25, 1.48, -0.02));
    face.add(brow);
    brows.push(brow);
  }
  // Monocle on his left (viewer's right) eye: a chunky gold rim with a glass lens, turned to
  // follow the curve of his face
  const gold = paint(TOY.gold);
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

  // Moustache: a drawn cartoon handlebar (thick in the middle with a little split, tapering
  // into curled-up tips), given soft rounded edges and wrapped onto the curve of his face
  const stache = paint('#1f1429');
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
  const smile = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smilePts), 16, 0.022, 8), paint('#3a0f3f'));
  face.add(smile);
  // Talking mouth: an open "D" (flat top, round bottom) with a tongue; the smile hides while it's open
  const mouth = new THREE.Group();
  mouth.position.set(0, 0.86, surfZ(0, 0.86, -0.035));
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.14, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), paint('#3a0f3f'));
  cavity.scale.z = 0.5;
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 10), paint('#ff6f91'));
  tongue.scale.set(1.15, 0.55, 0.5);
  tongue.position.set(0, -0.105, 0.025);
  const lip = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.27, 4, 8), paint('#3a0f3f'));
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
  const dark = paint('#43308f');
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 40), dark);
  hat.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.72, 40), dark);
  crown.position.y = 0.39;
  hat.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 0.14, 40), paint('#8b45f0'));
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
  const red = paint('#ff3b4f');
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 4), red);
    w.rotation.z = s * Math.PI / 2;
    w.position.set(s * 0.13, 0.62, 0.9);
    inner.add(w);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), paint('#d61f37'));
  knot.position.set(0, 0.62, 0.92);
  inner.add(knot);

  // Hands: one waving, one holding the mic
  const handL = new THREE.Group();
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), blue);
  handL.add(hl);
  handL.position.set(-0.98, 0.95, 0.35);
  inner.add(handL);
  const handR = new THREE.Group();
  handR.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), blue));
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 6, 20), dark);
  grip.position.y = 0.12;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 18), gold);
  ball.position.y = 0.44;
  handR.add(grip, ball);
  handR.position.set(0.82, 0.78, 0.6);
  handR.rotation.z = 0.3;
  inner.add(handR);
  const arms = [[-0.7, handL], [0.7, handR]].map(([x, h]) => limb(inner, new THREE.Vector3(x, 0.86, 0.2), h, 0.13, blue));
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });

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
      // Jiggle: his body ripples gently all the time and wobbles more when he talks.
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
      for (const a of arms) a();
    }
  };
}
