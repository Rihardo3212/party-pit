<script>
  // Live 3D Nintendo Mii Victory Podium for EndView.
  // Renders 3D glossy toy-block pedestals (Gold/Silver/Bronze), sweeping spotlights during drumroll,
  // a shaking 3D mystery gift box before reveal, confetti burst, dropping 3D golden crown,
  // and live animated 3D Miis (victory poses, clapping, sulking) synced to EndView's reveal timeline.
  import { onMount } from 'svelte';
  import { isChar, cleanChar } from '../lib/character.js';

  let {
    slots = [], // [{ place, tier, shown, top, pose, mood, chars: [char, ...] }]
    drumming = false,
    won = false,
    winColor = '#ffc400',
    onFallback = () => {}
  } = $props();

  let host = $state(null);
  let ready3d = $state(false);

  let liveSlots = [];
  let liveDrumming = false;
  let liveWon = false;
  let liveWinColor = '#ffc400';

  const SUFFIX = { 1: 'st', 2: 'nd', 3: 'rd' };
  const suffix = (n) => (n % 100 >= 11 && n % 100 <= 13 ? 'th' : SUFFIX[n % 10] || 'th');

  const BLOCK_COLORS = {
    1: { main: 0xffc400, lid: 0xffe478, rim: 0xc98a00, text: '#8c5a00' },
    2: { main: 0xcfd8ea, lid: 0xf0f4fc, rim: 0x8a97b5, text: '#566484' },
    3: { main: 0xf08a4b, lid: 0xffb885, rim: 0xb4552a, text: '#7d3311' }
  };
  const OTHER_COLOR = { main: 0x6d5dfc, lid: 0x988cff, rim: 0x4537b8, text: '#2e2282' };

  const TIER_SPEC = {
    1: { x: 0, z: 0.30, h: 1.48, w: 1.85, delay: 0.45 },
    2: { x: -2.05, z: -0.08, h: 1.04, w: 1.68, delay: 0.22 },
    3: { x: 2.05, z: -0.08, h: 0.78, w: 1.68, delay: 0.0 }
  };

  let engine = null;
  let syncNeeded = false;

  $effect(() => {
    liveSlots = slots;
    liveDrumming = drumming;
    liveWon = won;
    liveWinColor = winColor;
    syncNeeded = true;
  });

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

  function makeBadgeTex(THREE, place, textColor, bgHex) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 192;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = `#${bgHex.toString(16).padStart(6, '0')}`;
    ctx.fillRect(0, 0, 256, 192);
    // Soft glossy highlight across top
    const g = ctx.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, 'rgba(255,255,255,0.22)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 192);

    ctx.fillStyle = textColor;
    ctx.font = '900 108px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = `${place}${suffix(place)}`;
    ctx.fillText(label, 128, 102);

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function buildMysteryBox(THREE) {
    const g = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x6d5dfc, roughness: 0.3, metalness: 0.1 });
    const ribMat = new THREE.MeshStandardMaterial({ color: 0xff4fa3, roughness: 0.25, metalness: 0.15 });

    // Front face with "?" badge
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#6d5dfc';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#ff4fa3';
    ctx.fillRect(108, 0, 40, 256);
    ctx.fillRect(0, 108, 256, 40);
    ctx.fillStyle = '#6d5dfc';
    ctx.beginPath(); ctx.arc(128, 128, 66, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 112px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 128, 134);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.1 });

    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 1.02, 1.02),
      [faceMat, faceMat, boxMat, boxMat, faceMat, faceMat]
    );
    cube.position.y = 0.51;
    cube.castShadow = true;
    g.add(cube);

    // Ribbon bands on top & bow loops
    const bandA = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.05, 0.2), ribMat);
    bandA.position.y = 1.03;
    g.add(bandA);
    const bandB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 1.06), ribMat);
    bandB.position.y = 1.03;
    g.add(bandB);

    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.048, 10, 20), ribMat);
      loop.position.set(s * 0.16, 1.16, 0);
      loop.rotation.z = s * 0.45;
      loop.rotation.y = 0.2;
      g.add(loop);
    }

    return { group: g, dispose: () => { tex.dispose(); disposeObject(g); } };
  }

  onMount(() => {
    let disposed = false;
    let raf = 0;
    let ro = null;
    let renderer = null;
    const staticDisposables = [];
    const textures = [];
    const tierState = new Map(); // tier -> { blockGroup, peopleGroup, shownAt, charsKey, rigs: [{ holder, rig, crown, crownBaseY, phase }], blockH, topY }
    let mysteryBox = null;
    let burstTriggered = false;
    const particles = [];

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

        // Celebration floor disc
        const floorGeo = new THREE.CylinderGeometry(4.7, 5.1, 0.24, 64);
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x261a58, roughness: 0.35, metalness: 0.2 });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.position.y = -0.12;
        floor.receiveShadow = true;
        scene.add(floor);
        staticDisposables.push(floor);

        // Glowing golden stage halo ring
        const haloGeo = new THREE.TorusGeometry(4.68, 0.06, 14, 72);
        const haloMat = new THREE.MeshStandardMaterial({
          color: 0xffc400,
          emissive: 0xffa800,
          emissiveIntensity: 0.4,
          roughness: 0.25,
          metalness: 0.5
        });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.0;
        scene.add(halo);
        staticDisposables.push(halo);

        // Volumetric-feeling 3D stage spotlights (sweep during drumroll, lock on winner)
        const beamGeo = new THREE.ConeGeometry(1.55, 7.6, 28, 1, true);
        beamGeo.translate(0, -3.8, 0);
        const beamMatL = new THREE.MeshBasicMaterial({
          color: 0xfff2b0,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const beamMatR = beamMatL.clone();
        const beamL = new THREE.Mesh(beamGeo, beamMatL);
        beamL.position.set(-2.4, 6.2, -0.3);
        const beamR = new THREE.Mesh(beamGeo, beamMatR);
        beamR.position.set(2.4, 6.2, -0.3);
        scene.add(beamL, beamR);
        staticDisposables.push(beamL, beamR);

        // Burst confetti particle group
        const confettiGroup = new THREE.Group();
        scene.add(confettiGroup);

        const podiumRoot = new THREE.Group();
        scene.add(podiumRoot);

        // Mystery box (attached to tier 1 top until revealed)
        mysteryBox = buildMysteryBox(THREE);
        mysteryBox.group.visible = false;
        scene.add(mysteryBox.group);

        // Build 3D podium blocks from initial slots
        function ensureBlocks(slotList) {
          for (const sl of slotList) {
            if (tierState.has(sl.tier)) continue;
            const spec = TIER_SPEC[sl.tier] || TIER_SPEC[3];
            const col = BLOCK_COLORS[sl.place] || OTHER_COLOR;
            const extraW = Math.max(0, (sl.chars.length - 1) * 0.42);
            const bw = Math.min(2.6, spec.w + extraW);
            const bh = spec.h;
            const bd = 1.48;

            const blockGroup = new THREE.Group();
            blockGroup.position.set(spec.x, 0, spec.z);

            const badgeTex = makeBadgeTex(THREE, sl.place, col.text, col.main);
            textures.push(badgeTex);

            const sideMat = new THREE.MeshStandardMaterial({ color: col.main, roughness: 0.28, metalness: 0.18 });
            const frontMat = new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.28, metalness: 0.14 });
            const lidMat = new THREE.MeshStandardMaterial({ color: col.lid, roughness: 0.22, metalness: 0.22 });
            const rimMat = new THREE.MeshStandardMaterial({ color: col.rim, roughness: 0.35, metalness: 0.2 });

            // Main block body (pivot at bottom so scale.y grows from the floor)
            const body = new THREE.Mesh(
              new THREE.BoxGeometry(bw, bh, bd),
              [sideMat, sideMat, lidMat, rimMat, frontMat, sideMat]
            );
            body.position.y = bh / 2;
            body.castShadow = true;
            body.receiveShadow = true;
            blockGroup.add(body);

            // Top glossy bevel lip
            const lid = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.1, 0.1, bd + 0.1), lidMat);
            lid.position.y = bh + 0.04;
            lid.receiveShadow = true;
            lid.castShadow = true;
            blockGroup.add(lid);

            // Bottom trim lip
            const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.08, 0.12, bd + 0.08), rimMat);
            baseTrim.position.y = 0.06;
            blockGroup.add(baseTrim);

            podiumRoot.add(blockGroup);

            const peopleGroup = new THREE.Group();
            peopleGroup.position.set(spec.x, bh + 0.09, spec.z);
            peopleGroup.visible = false;
            podiumRoot.add(peopleGroup);

            tierState.set(sl.tier, {
              tier: sl.tier,
              spec,
              bw,
              bh,
              topY: bh + 0.09,
              blockGroup,
              peopleGroup,
              shownAt: -1,
              charsKey: '',
              rigs: []
            });
          }
        }

        function syncPodium(nowSec) {
          ensureBlocks(liveSlots);
          for (const sl of liveSlots) {
            const st = tierState.get(sl.tier);
            if (!st) continue;

            // Rebuild Mii rigs on this block if characters changed
            const validChars = (sl.chars || []).filter(isChar).map((ch) => cleanChar(ch));
            const key = JSON.stringify(validChars);
            if (st.charsKey !== key) {
              for (const r of st.rigs) {
                st.peopleGroup.remove(r.holder);
                r.rig.dispose();
                disposeObject(r.crown);
              }
              st.rigs = [];
              const n = validChars.length;
              const spread = n > 1 ? Math.min(st.bw * 0.72, (n - 1) * 0.72) : 0;
              const sc = n === 1 ? (sl.top ? 1.08 : 0.96) : Math.max(0.62, (sl.top ? 0.96 : 0.86) - (n - 2) * 0.1);

              validChars.forEach((ch, idx) => {
                const holder = new THREE.Group();
                const fx = n === 1 ? 0 : (idx / (n - 1) - 0.5) * spread;
                const fz = n > 2 ? (idx % 2 ? -0.15 : 0.15) : 0;
                holder.position.set(fx, 0, fz);
                holder.scale.setScalar(sc);

                const rig = mii.buildMii(THREE, ch, { mood: sl.mood || 'idle', pose: sl.pose || 'idle' });
                holder.add(rig.root);

                let crown = null;
                let crownBaseY = 2.52;
                if (sl.top) {
                  crown = mii.buildCrown3D(THREE);
                  const tall = [3, 4, 7, 9].includes(ch.ht) || [2, 5, 6, 7].includes(ch.ex);
                  crownBaseY = tall ? 2.74 : 2.50;
                  crown.position.y = crownBaseY;
                  holder.add(crown);
                }

                st.peopleGroup.add(holder);
                st.rigs.push({ holder, rig, crown, crownBaseY, phase: idx * 1.4 + sl.tier * 0.8 });
              });
              st.charsKey = key;
            }

            if (sl.shown && st.shownAt < 0) {
              st.shownAt = nowSec;
              st.peopleGroup.visible = true;
            }
          }

          // Mystery box sits on tier 1 until winner is revealed
          const t1 = tierState.get(1);
          if (t1 && mysteryBox) {
            const topSlot = liveSlots.find((s) => s.tier === 1);
            mysteryBox.group.position.set(t1.spec.x, t1.topY, t1.spec.z);
            mysteryBox.group.visible = !!topSlot && !topSlot.shown;
          }

          // Spawn celebratory 3D confetti burst once when `won` flips true
          if (liveWon && !burstTriggered && t1) {
            burstTriggered = true;
            const palette = [0xffc400, 0xff3b4f, 0x22c55e, 0x2f8cff, 0xc04cfd, 0xff5fa2, new THREE.Color(liveWinColor).getHex()];
            for (let i = 0; i < 42; i++) {
              const pGeo = i % 2 === 0
                ? new THREE.BoxGeometry(0.12, 0.12, 0.03)
                : new THREE.OctahedronGeometry(0.08, 0);
              const pMat = new THREE.MeshStandardMaterial({
                color: palette[i % palette.length],
                roughness: 0.25,
                metalness: 0.35
              });
              const mesh = new THREE.Mesh(pGeo, pMat);
              mesh.position.set(t1.spec.x, t1.topY + 0.7, t1.spec.z);
              const ang = (i / 42) * Math.PI * 2 + Math.random() * 0.4;
              const spd = 1.8 + Math.random() * 2.8;
              confettiGroup.add(mesh);
              particles.push({
                mesh,
                vx: Math.cos(ang) * spd,
                vy: 2.8 + Math.random() * 3.4,
                vz: Math.sin(ang) * spd * 0.7,
                rx: (Math.random() - 0.5) * 10,
                ry: (Math.random() - 0.5) * 10,
                life: 0
              });
            }
          }
        }

        const camera = new THREE.PerspectiveCamera(32, 1.75, 0.1, 45);
        const camPos = new THREE.Vector3(0, 2.75, 9.4);
        const camLook = new THREE.Vector3(0, 1.75, 0);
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

        engine = { THREE, mii };
        syncPodium(0);
        ready3d = true;

        const targetPos = new THREE.Vector3();
        const targetLook = new THREE.Vector3();
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
        const start = performance.now();
        let lastMs = start;

        const loop = (nowMs) => {
          if (disposed) return;
          raf = requestAnimationFrame(loop);
          const dt = Math.min(0.05, (nowMs - lastMs) / 1000);
          lastMs = nowMs;
          const t = (nowMs - start) / 1000;

          if (syncNeeded) {
            syncNeeded = false;
            syncPodium(t);
          }

          // Smooth cinematic camera framing
          if (liveDrumming && !reduced) {
            targetPos.set(Math.sin(t * 1.4) * 0.45, 2.55, 8.2);
            targetLook.set(0, 2.0, 0.2);
          } else if (liveWon) {
            targetPos.set(reduced ? 0 : Math.sin(t * 0.55) * 0.55, 2.75, 9.15);
            targetLook.set(0, 1.85, 0.1);
          } else {
            targetPos.set(0, 2.7, 9.35);
            targetLook.set(0, 1.72, 0.1);
          }
          camPos.lerp(targetPos, 0.06);
          camLook.lerp(targetLook, 0.06);
          camera.position.copy(camPos);
          camera.lookAt(camLook);

          // Spotlights sweep during drumroll, then lock onto 1st place winner!
          if (liveDrumming) {
            beamMatL.opacity += (0.28 - beamMatL.opacity) * 0.12;
            beamMatR.opacity += (0.28 - beamMatR.opacity) * 0.12;
            beamL.rotation.z = reduced ? 0.25 : Math.sin(t * 3.4) * 0.52 + 0.15;
            beamR.rotation.z = reduced ? -0.25 : -Math.sin(t * 3.4 + 0.8) * 0.52 - 0.15;
          } else if (liveWon) {
            beamMatL.opacity += (0.24 - beamMatL.opacity) * 0.08;
            beamMatR.opacity += (0.24 - beamMatR.opacity) * 0.08;
            beamL.rotation.z += (0.37 - beamL.rotation.z) * 0.12;
            beamR.rotation.z += (-0.37 - beamR.rotation.z) * 0.12;
          } else {
            beamMatL.opacity *= 0.9;
            beamMatR.opacity *= 0.9;
          }

          // Animate blocks rising + Miis popping onto their podium blocks
          for (const sl of liveSlots) {
            const st = tierState.get(sl.tier);
            if (!st) continue;

            // Staggered block rise from floor
            const bAge = Math.max(0, t - st.spec.delay);
            const bU = reduced ? 1 : Math.min(1, bAge / 0.55);
            const bScale = bU >= 1 ? 1 : 1 - Math.pow(1 - bU, 3) * Math.cos(bU * Math.PI * 1.4);
            st.blockGroup.scale.y = Math.max(0.01, bScale);

            if (st.shownAt >= 0) {
              const pAge = Math.max(0, t - st.shownAt);
              if (sl.top) {
                // Winner springs up dramatically from the burst box!
                const u = reduced ? 1 : Math.min(1, pAge / 0.72);
                const sy = u >= 1 ? 1 : 1 - Math.pow(1 - u, 3) * Math.cos(u * Math.PI * 2.2);
                st.peopleGroup.scale.set(Math.max(0.1, sy), Math.max(0.1, sy), Math.max(0.1, sy));
                st.peopleGroup.position.y = st.topY;
              } else {
                // 2nd & 3rd drop in crisply from above
                const u = reduced ? 1 : Math.min(1, pAge / 0.55);
                const drop = (1 - u) * (1 - u) * 2.6;
                st.peopleGroup.position.y = st.topY + drop;
                st.peopleGroup.scale.setScalar(1);
              }

              for (const r of st.rigs) {
                mii.animateMii(r.rig, t, {
                  mood: sl.mood || 'idle',
                  pose: sl.pose || 'idle',
                  phase: r.phase,
                  still: !!reduced
                });
                if (r.crown) {
                  // Crown drops smoothly from above right after winner reveal
                  const cAge = Math.max(0, pAge - 0.35);
                  const cU = reduced ? 1 : Math.min(1, cAge / 0.55);
                  const cDrop = (1 - cU) * (1 - cU) * 2.4;
                  r.crown.visible = cAge > 0 || reduced;
                  r.crown.position.y = r.crownBaseY + cDrop + (reduced ? 0 : Math.sin(t * 3.5 + r.phase) * 0.05);
                  r.crown.rotation.y = reduced ? 0 : t * 1.6 + r.phase;
                }
              }
            }
          }

          // Mystery box shake during drumroll
          if (mysteryBox?.group.visible) {
            if (liveDrumming && !reduced) {
              mysteryBox.group.rotation.z = Math.sin(t * 28) * 0.14;
              mysteryBox.group.rotation.y = Math.sin(t * 14) * 0.18;
              const s = 1 + Math.abs(Math.sin(t * 16)) * 0.08;
              mysteryBox.group.scale.set(s, s, s);
            } else {
              mysteryBox.group.rotation.set(0, reduced ? 0 : Math.sin(t * 1.6) * 0.15, 0);
              mysteryBox.group.scale.setScalar(1);
            }
          }

          // Confetti physics
          for (const p of particles) {
            if (p.life > 4.5) {
              p.mesh.visible = false;
              continue;
            }
            p.life += dt;
            p.vy -= 5.8 * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y += p.vy * dt;
            p.mesh.position.z += p.vz * dt;
            p.mesh.rotation.x += p.rx * dt;
            p.mesh.rotation.y += p.ry * dt;
            if (p.mesh.position.y < 0.04) {
              p.mesh.position.y = 0.04;
              p.vy *= -0.35;
              p.vx *= 0.7;
              p.vz *= 0.7;
            }
          }

          haloMat.emissiveIntensity = liveWon ? 0.7 + Math.sin(t * 4) * 0.25 : 0.25;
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
      for (const st of tierState.values()) {
        for (const r of st.rigs) {
          r.rig.dispose();
          disposeObject(r.crown);
        }
        disposeObject(st.blockGroup);
      }
      tierState.clear();
      mysteryBox?.dispose();
      for (const p of particles) disposeObject(p.mesh);
      staticDisposables.forEach(disposeObject);
      textures.forEach((tx) => tx.dispose());
      engine = null;
      if (renderer) {
        renderer.dispose();
        renderer.domElement?.remove();
        renderer = null;
      }
    };
  });
</script>

<div class="podium3d" class:ready={ready3d} class:won>
  <div class="canvas-host" bind:this={host}></div>
</div>

<style>
  .podium3d {
    position: relative;
    width: 100%;
    height: clamp(260px, 44vh, 430px);
    border-radius: 28px;
    overflow: hidden;
    background:
      radial-gradient(ellipse 80% 60% at 50% 22%, rgba(124, 96, 255, 0.36), rgba(26, 17, 64, 0.85) 68%, rgba(16, 10, 38, 0.96)),
      linear-gradient(180deg, #2d1b6e 0%, #150d34 100%);
    box-shadow:
      inset 0 2px 0 rgba(255, 255, 255, 0.14),
      0 18px 40px -16px rgba(0, 0, 0, 0.75);
    transition: box-shadow 0.5s ease;
  }
  .podium3d.won {
    box-shadow:
      inset 0 2px 0 rgba(255, 224, 102, 0.35),
      0 0 60px -10px color-mix(in srgb, var(--win, #ffc400) 45%, transparent),
      0 18px 40px -16px rgba(0, 0, 0, 0.75);
  }
  .canvas-host {
    position: absolute;
    inset: 0;
  }
</style>
