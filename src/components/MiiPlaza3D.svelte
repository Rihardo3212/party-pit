<script>
  // Live 3D Nintendo Mii Plaza stage for the TV Lobby.
  // Renders joined players as live animated 3D Miis on a glossy circular plaza floor,
  // with mystery silhouettes while making, VIP 3D golden crown, pop-in celebrations,
  // and team/player rings. Cleanly disposes all WebGL resources on unmount.
  import { onMount } from 'svelte';
  import { isChar, cleanChar } from '../lib/character.js';
  import { MAX_SOLO, TEAMS } from '../lib/room.js';

  let {
    players = [],
    avatars = {},
    vip = '',
    here = () => true,
    many = false,
    onFallback = () => {}
  } = $props();

  let host = $state(null);
  let ready3d = $state(false);

  // Synced state read by Three.js loop
  let engine = null; // { THREE, mii, scene, stageGroup, emptyPads }
  const entries = new Map(); // pid -> { holder, rig, mystery, crown, ringMat, key, ready, popAt, phase, tx, ty, tz, trot, dim }
  let liveMany = false;
  let liveCount = 0;

  function disposeObject(obj) {
    if (!obj) return;
    obj.traverse((o) => {
      if (o.isMesh) {
        o.geometry?.dispose();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material?.dispose();
      }
    });
  }

  function computeLayout(list, isMany) {
    const n = list.length;
    if (!isMany) {
      // Classic 4-spot Mii Plaza front arc matching the 4 nameplate columns underneath
      const xs = [-2.22, -0.74, 0.74, 2.22];
      const zs = [0.22, -0.12, -0.12, 0.22];
      const rots = [0.16, 0.05, -0.05, -0.16];
      return list.map((_, i) => ({ x: xs[i] ?? 0, y: 0, z: zs[i] ?? 0, rot: rots[i] ?? 0 }));
    }
    const frontN = Math.ceil(n / 2);
    const backN = n - frontN;
    const out = [];
    const spanF = Math.min(5.8, Math.max(2.6, (frontN - 1) * 1.28));
    for (let i = 0; i < frontN; i++) {
      const f = frontN === 1 ? 0 : i / (frontN - 1) - 0.5;
      out.push({ x: f * spanF, y: 0, z: 0.45 + Math.abs(f) * 0.45, rot: -f * 0.35 });
    }
    const spanB = Math.min(5.6, Math.max(2.2, (backN - 1) * 1.28));
    for (let i = 0; i < backN; i++) {
      const f = backN === 1 ? 0 : i / (backN - 1) - 0.5;
      out.push({ x: f * spanB, y: 0.14, z: -1.15 + Math.abs(f) * 0.3, rot: -f * 0.3 });
    }
    return out;
  }

  function syncPlayers() {
    if (!engine) return;
    const { THREE, mii, stageGroup, emptyPads } = engine;
    const list = players || [];
    liveMany = many;
    liveCount = list.length;

    // Show empty glowing floor pads for unfilled solo slots (up to 4)
    emptyPads.forEach((pad, idx) => {
      pad.visible = !many && idx >= list.length;
    });

    const keep = new Set(list.map((p) => p.id));
    for (const [id, ent] of entries) {
      if (!keep.has(id)) {
        stageGroup.remove(ent.holder);
        ent.rig?.dispose();
        ent.mystery?.dispose();
        disposeObject(ent.crown);
        disposeObject(ent.ring);
        disposeObject(ent.shadow);
        entries.delete(id);
      }
    }

    const spots = computeLayout(list, many);
    const now = performance.now() / 1000;

    list.forEach((p, idx) => {
      const av = avatars?.[p.id];
      const isReady = !!p.ready && isChar(av);
      const clean = isReady ? cleanChar(av) : null;
      const key = isReady ? `r:${JSON.stringify(clean)}` : `m:${p.color}`;
      const ringCol = many && p.team && TEAMS[p.team] ? TEAMS[p.team].color : (p.color || '#ffc400');
      const isVip = p.id === vip;
      const isDim = !here(p.id);
      const sp = spots[idx] || { x: 0, y: 0, z: 0, rot: 0 };

      let ent = entries.get(p.id);
      if (!ent) {
        const holder = new THREE.Group();
        holder.position.set(sp.x, sp.y, sp.z);
        holder.rotation.y = sp.rot;

        // Player-colored glowing floor ring
        const ringGeo = new THREE.RingGeometry(0.42, 0.51, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(ringCol),
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.008;
        holder.add(ring);

        // Soft contact shadow
        const shGeo = new THREE.CircleGeometry(0.42, 24);
        const shMat = new THREE.MeshBasicMaterial({
          color: 0x120b29,
          transparent: true,
          opacity: 0.22,
          depthWrite: false
        });
        const shadow = new THREE.Mesh(shGeo, shMat);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.005;
        holder.add(shadow);

        const crown = mii.buildCrown3D(THREE);
        crown.position.y = 2.52;
        crown.visible = false;
        holder.add(crown);

        stageGroup.add(holder);
        const phase = (idx * 1.9 + (p.name?.length || 1) * 0.73) % 7;
        ent = {
          id: p.id, holder, ring, ringMat, shadow, crown,
          rig: null, mystery: null, key: '', ready: false,
          popAt: now, phase, crownBaseY: 2.50,
          tx: sp.x, ty: sp.y, tz: sp.z, trot: sp.rot,
          dim: isDim
        };
        entries.set(p.id, ent);
      }

      ent.tx = sp.x;
      ent.ty = sp.y;
      ent.tz = sp.z;
      ent.trot = sp.rot;
      ent.dim = isDim;
      ent.ringMat.color.set(ringCol);
      ent.ringMat.opacity = isDim ? 0.3 : 0.92;
      ent.crown.visible = isVip;

      if (ent.key !== key) {
        if (ent.rig) {
          ent.holder.remove(ent.rig.root);
          ent.rig.dispose();
          ent.rig = null;
        }
        if (ent.mystery) {
          ent.holder.remove(ent.mystery.root);
          ent.mystery.dispose();
          ent.mystery = null;
        }
        if (isReady && clean) {
          ent.rig = mii.buildMii(THREE, clean, { mood: 'happy', pose: 'cheer' });
          ent.holder.add(ent.rig.root);
          const tall = [3, 4, 7, 9].includes(clean.ht) || [2, 5, 6, 7].includes(clean.ex);
          ent.crownBaseY = tall ? 2.74 : 2.50;
          ent.crown.position.y = ent.crownBaseY;
          ent.popAt = now;
        } else {
          ent.mystery = mii.buildMysteryMii3D(THREE, p.color || '#8c7ae6');
          ent.holder.add(ent.mystery.root);
          ent.crownBaseY = 2.42;
          ent.crown.position.y = ent.crownBaseY;
          ent.popAt = now;
        }
        ent.key = key;
        ent.ready = isReady;
      }
    });
  }

  $effect(() => {
    // Re-sync whenever roster, avatars, VIP, or team mode changes
    void players;
    void avatars;
    void vip;
    void many;
    // Also read here() for each player to track presence reactivity
    for (const p of players || []) here(p.id);
    if (engine) syncPlayers();
  });

  onMount(() => {
    let disposed = false;
    let raf = 0;
    let ro = null;
    let renderer = null;
    let staticDisposables = [];

    (async () => {
      try {
        const [THREE, mii] = await Promise.all([
          import('three'),
          import('../lib/mii3d.js')
        ]);
        if (disposed) return;
        if (!mii.canWebGL() || !host) {
          onFallback();
          return;
        }

        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance'
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const canvas = renderer.domElement;
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.display = 'block';
        host.appendChild(canvas);

        const scene = new THREE.Scene();
        mii.setupMiiLights(THREE, scene);

        const stageGroup = new THREE.Group();
        scene.add(stageGroup);

        // Bright Nintendo Mii Plaza glossy circular floor platform
        const floorGeo = new THREE.CylinderGeometry(4.5, 4.85, 0.24, 64);
        const floorMat = new THREE.MeshStandardMaterial({
          color: 0xeef1ff,
          roughness: 0.28,
          metalness: 0.08
        });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.position.y = -0.12;
        floor.receiveShadow = true;
        stageGroup.add(floor);
        staticDisposables.push(floor);

        // Concentric glossy plaza rings for Wii / Switch Mii Plaza feel
        const outerRimGeo = new THREE.TorusGeometry(4.52, 0.055, 14, 72);
        const outerRimMat = new THREE.MeshStandardMaterial({
          color: 0xffc400,
          roughness: 0.25,
          metalness: 0.35
        });
        const outerRim = new THREE.Mesh(outerRimGeo, outerRimMat);
        outerRim.rotation.x = Math.PI / 2;
        outerRim.position.y = -0.01;
        stageGroup.add(outerRim);
        staticDisposables.push(outerRim);

        const innerRingGeo = new THREE.RingGeometry(2.65, 2.74, 64);
        const innerRingMat = new THREE.MeshBasicMaterial({
          color: 0xc8c2f0,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide
        });
        const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
        innerRing.rotation.x = -Math.PI / 2;
        innerRing.position.y = 0.003;
        stageGroup.add(innerRing);
        staticDisposables.push(innerRing);

        // 4 Empty glowing waiting pads for unfilled solo slots
        const padXs = [-2.22, -0.74, 0.74, 2.22];
        const padZs = [0.22, -0.12, -0.12, 0.22];
        const emptyPads = padXs.map((x, i) => {
          const pad = new THREE.Group();
          pad.position.set(x, 0.006, padZs[i]);
          const rGeo = new THREE.RingGeometry(0.36, 0.46, 32);
          const rMat = new THREE.MeshBasicMaterial({
            color: 0x8b7fd4,
            transparent: true,
            opacity: 0.42,
            side: THREE.DoubleSide
          });
          const rMesh = new THREE.Mesh(rGeo, rMat);
          rMesh.rotation.x = -Math.PI / 2;
          pad.add(rMesh);

          const cGeo = new THREE.CircleGeometry(0.35, 28);
          const cMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.22
          });
          const cMesh = new THREE.Mesh(cGeo, cMat);
          cMesh.rotation.x = -Math.PI / 2;
          cMesh.position.y = -0.001;
          pad.add(cMesh);

          stageGroup.add(pad);
          staticDisposables.push(pad);
          return pad;
        });

        const camera = new THREE.PerspectiveCamera(31, 2.4, 0.1, 40);
        const camPos = new THREE.Vector3(0, 2.35, 7.6);
        const camLook = new THREE.Vector3(0, 1.05, 0);
        camera.position.copy(camPos);
        camera.lookAt(camLook);

        const resize = () => {
          if (!host || !renderer) return;
          const w = Math.max(1, host.clientWidth);
          const h = Math.max(1, host.clientHeight);
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        ro = new ResizeObserver(resize);
        ro.observe(host);
        resize();

        engine = { THREE, mii, scene, stageGroup, emptyPads };
        syncPlayers();
        ready3d = true;

        const targetPos = new THREE.Vector3();
        const targetLook = new THREE.Vector3();
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
        const start = performance.now();

        const loop = (nowMs) => {
          if (disposed) return;
          raf = requestAnimationFrame(loop);
          const now = nowMs / 1000;
          const t = (nowMs - start) / 1000;

          // Smooth camera framing for solo (1-4) vs team mode (5-16)
          if (liveMany) {
            const extraZ = Math.min(2.6, Math.max(0, (liveCount - 6) * 0.24));
            targetPos.set(0, 2.95, 9.2 + extraZ);
            targetLook.set(0, 0.95, -0.2);
          } else {
            targetPos.set(0, 2.42, 7.55);
            targetLook.set(0, 1.02, 0.05);
          }
          camPos.lerp(targetPos, 0.08);
          camLook.lerp(targetLook, 0.08);
          camera.position.copy(camPos);
          camera.lookAt(camLook);

          // Pulse empty waiting pads gently
          emptyPads.forEach((pad, idx) => {
            if (!pad.visible) return;
            const s = reduced ? 1 : 1 + Math.sin(t * 2.2 + idx * 0.9) * 0.045;
            pad.scale.set(s, 1, s);
          });

          // Animate each player on the plaza
          for (const ent of entries.values()) {
            ent.holder.position.x += (ent.tx - ent.holder.position.x) * 0.14;
            ent.holder.position.y += (ent.ty - ent.holder.position.y) * 0.14;
            ent.holder.position.z += (ent.tz - ent.holder.position.z) * 0.14;
            ent.holder.rotation.y += (ent.trot - ent.holder.rotation.y) * 0.14;

            // Spring pop-in scale when first appearing or finishing Mii
            const age = Math.max(0, now - ent.popAt);
            let sc = 1;
            if (!reduced && age < 0.65) {
              const u = age / 0.65;
              // Crisp spring overshoot curve
              sc = 1 - Math.pow(1 - u, 3) * Math.cos(u * Math.PI * 2.1);
            }
            const baseScale = liveMany ? 0.88 : 1;
            ent.holder.scale.setScalar(Math.max(0.01, sc * baseScale));

            if (ent.crown.visible && !reduced) {
              ent.crown.rotation.y = t * 1.4 + ent.phase;
              ent.crown.position.y = ent.crownBaseY + Math.sin(t * 3.2 + ent.phase) * 0.045;
            }

            if (ent.rig) {
              let mood = 'idle';
              let pose = 'idle';
              if (ent.dim) {
                mood = 'sad';
                pose = 'sulk';
              } else if (age < 2.2) {
                mood = 'cheer';
                pose = 'cheer';
              } else {
                // Periodic friendly Mii Plaza wave
                const cycle = (t + ent.phase * 1.3) % 8.5;
                if (cycle < 1.8) {
                  mood = 'happy';
                  pose = 'wave';
                }
              }
              mii.animateMii(ent.rig, t, { mood, pose, phase: ent.phase, still: !!reduced });
            } else if (ent.mystery && !reduced) {
              ent.mystery.root.position.y = Math.sin(t * 3.0 + ent.phase) * 0.06;
              ent.mystery.head.rotation.y = Math.sin(t * 1.8 + ent.phase) * 0.25;
            }
          }

          renderer.render(scene, camera);
        };
        raf = requestAnimationFrame(loop);
      } catch {
        if (!disposed) onFallback();
      }
    })();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      for (const ent of entries.values()) {
        ent.rig?.dispose();
        ent.mystery?.dispose();
        disposeObject(ent.crown);
        disposeObject(ent.ring);
        disposeObject(ent.shadow);
      }
      entries.clear();
      staticDisposables.forEach(disposeObject);
      engine = null;
      if (renderer) {
        renderer.dispose();
        renderer.domElement?.remove();
        renderer = null;
      }
    };
  });
</script>

<div class="plaza3d" class:ready={ready3d}>
  <div class="canvas-host" bind:this={host}></div>
  {#if players.length === 0}
    <div class="empty-banner">Mii Plaza · Join on your phone!</div>
  {/if}
</div>

<style>
  .plaza3d {
    position: relative;
    width: 100%;
    height: clamp(210px, 31vh, 300px);
    border-radius: 26px;
    overflow: hidden;
    background:
      radial-gradient(ellipse 85% 65% at 50% 25%, rgba(132, 114, 255, 0.42), rgba(40, 26, 94, 0.78) 65%, rgba(22, 14, 52, 0.92)),
      linear-gradient(180deg, #35247a 0%, #1d1444 100%);
    box-shadow:
      inset 0 2px 0 rgba(255, 255, 255, 0.16),
      inset 0 -10px 24px rgba(10, 6, 26, 0.45),
      0 14px 32px -12px rgba(0, 0, 0, 0.65);
  }
  .canvas-host {
    position: absolute;
    inset: 0;
  }
  .empty-banner {
    position: absolute;
    left: 50%;
    top: 14px;
    transform: translateX(-50%);
    padding: 0.25rem 0.9rem;
    border-radius: 999px;
    font-family: var(--font-display);
    font-size: 1rem;
    letter-spacing: 0.4px;
    color: rgba(255, 255, 255, 0.88);
    background: rgba(25, 16, 58, 0.55);
    pointer-events: none;
  }
</style>
