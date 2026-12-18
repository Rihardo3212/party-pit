<script>
  // Interactive 360° Nintendo Mii Studio 3D viewport for CharacterMaker.
  // Smoothly zooms between face close-up and full-body, supports drag-to-spin,
  // celebratory 360° spin on randomize, and falls back to 2D SVG if WebGL is unavailable.
  import { onMount } from 'svelte';
  import Character from './Character.svelte';
  import { cleanChar } from '../lib/character.js';

  let {
    c,
    mood = 'idle',
    pose = null,
    full = false,
    spinTrigger = 0,
    bgColor = '#ffc400'
  } = $props();

  let host = $state(null);
  let ready = $state(false);
  let fallback = $state(false);

  // Live reactive values read inside the Three.js animation loop
  let liveMood = 'idle';
  let livePose = null;
  let liveFull = false;
  let liveTall = false;
  let lastSpin = 0;

  let engine = null; // { THREE, buildMii, animateMii, holder, ringMat }
  let rig = null;
  let targetYaw = -0.14;
  let currentYaw = -0.14;
  let dragVel = 0;
  let dragging = false;
  let lastX = 0;

  const charKey = $derived(JSON.stringify(cleanChar(c)));
  const isTall = $derived(
    [3, 4, 7, 9].includes(c?.ht) || [2, 5, 6, 7].includes(c?.ex) || [3, 9].includes(c?.hr)
  );

  $effect(() => {
    liveMood = mood;
    livePose = pose;
    liveFull = full;
    liveTall = isTall;
  });

  $effect(() => {
    if (spinTrigger > lastSpin) {
      lastSpin = spinTrigger;
      // Celebratory 360° Mii Studio spin, landing slightly angled
      targetYaw = Math.round(targetYaw / (Math.PI * 2)) * Math.PI * 2 + Math.PI * 2 - 0.14;
    }
  });

  $effect(() => {
    const col = bgColor;
    if (engine?.ringMat) engine.ringMat.color.set(col || '#ffc400');
  });

  function rebuildRig(raw) {
    if (!engine) return;
    const { THREE, buildMii, holder } = engine;
    if (rig) {
      holder.remove(rig.root);
      rig.dispose();
      rig = null;
    }
    const clean = cleanChar(raw);
    if (!clean) return;
    rig = buildMii(THREE, clean, { mood: liveMood, pose: livePose || 'idle' });
    holder.add(rig.root);
  }

  $effect(() => {
    // Track charKey so any part/color/slider edit updates the 3D Mii immediately
    void charKey;
    if (engine) rebuildRig(c);
  });

  onMount(() => {
    let disposed = false;
    let raf = 0;
    let ro = null;
    let renderer = null;
    let cleanupFns = [];

    (async () => {
      try {
        const [THREE, mii] = await Promise.all([
          import('three'),
          import('../lib/mii3d.js')
        ]);
        if (disposed) return;
        if (!mii.canWebGL() || !host) {
          fallback = true;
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
        renderer.toneMappingExposure = 1.06;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const canvas = renderer.domElement;
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.display = 'block';
        canvas.style.touchAction = 'none';
        host.appendChild(canvas);

        const scene = new THREE.Scene();
        mii.setupMiiLights(THREE, scene);

        // Nintendo Mii Studio glossy turntable pedestal
        const pedGroup = new THREE.Group();
        const pedGeo = new THREE.CylinderGeometry(0.68, 0.75, 0.09, 44);
        const pedMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.25,
          metalness: 0.08
        });
        const ped = new THREE.Mesh(pedGeo, pedMat);
        ped.position.y = -0.045;
        ped.receiveShadow = true;
        pedGroup.add(ped);

        const ringGeo = new THREE.TorusGeometry(0.7, 0.028, 14, 48);
        const ringMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(bgColor || '#ffc400'),
          roughness: 0.3,
          metalness: 0.15
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.01;
        pedGroup.add(ring);

        // Soft contact shadow disc under the Mii's shoes
        const shadGeo = new THREE.CircleGeometry(0.46, 32);
        const shadMat = new THREE.MeshBasicMaterial({
          color: 0x1b1530,
          transparent: true,
          opacity: 0.18,
          depthWrite: false
        });
        const shad = new THREE.Mesh(shadGeo, shadMat);
        shad.rotation.x = -Math.PI / 2;
        shad.position.y = 0.004;
        pedGroup.add(shad);
        scene.add(pedGroup);

        const holder = new THREE.Group();
        holder.rotation.y = currentYaw;
        scene.add(holder);

        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
        const camPos = new THREE.Vector3(0, liveFull ? 1.24 : 1.67, liveFull ? 4.25 : 2.15);
        const camLook = new THREE.Vector3(0, liveFull ? 1.1 : 1.58, 0);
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

        // Pointer drag to spin 360°
        const onDown = (e) => {
          dragging = true;
          dragVel = 0;
          lastX = e.clientX;
          try { canvas.setPointerCapture(e.pointerId); } catch {}
        };
        const onMove = (e) => {
          if (!dragging) return;
          const dx = e.clientX - lastX;
          lastX = e.clientX;
          const delta = dx * 0.013;
          targetYaw += delta;
          dragVel = delta;
        };
        const onUp = (e) => {
          if (!dragging) return;
          dragging = false;
          targetYaw += dragVel * 6;
          try { canvas.releasePointerCapture(e.pointerId); } catch {}
        };
        const onDbl = () => {
          // Double-tap smoothly faces the camera again
          targetYaw = Math.round(targetYaw / (Math.PI * 2)) * Math.PI * 2 - 0.14;
        };

        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerup', onUp);
        canvas.addEventListener('pointercancel', onUp);
        canvas.addEventListener('dblclick', onDbl);
        cleanupFns.push(() => {
          canvas.removeEventListener('pointerdown', onDown);
          canvas.removeEventListener('pointermove', onMove);
          canvas.removeEventListener('pointerup', onUp);
          canvas.removeEventListener('pointercancel', onUp);
          canvas.removeEventListener('dblclick', onDbl);
        });

        engine = { THREE, buildMii: mii.buildMii, animateMii: mii.animateMii, holder, ringMat };
        rebuildRig(c);
        ready = true;

        const targetPos = new THREE.Vector3();
        const targetLook = new THREE.Vector3();
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
        const start = performance.now();

        const loop = (now) => {
          if (disposed) return;
          raf = requestAnimationFrame(loop);
          const t = (now - start) / 1000;

          // Smooth camera zoom between Head close-up and Full Body
          if (liveFull) {
            targetPos.set(0, 1.24, 4.45);
            targetLook.set(0, 1.04, 0);
            pedGroup.visible = true;
          } else {
            targetPos.set(0, liveTall ? 1.68 : 1.56, liveTall ? 2.52 : 2.12);
            targetLook.set(0, liveTall ? 1.57 : 1.48, 0);
            pedGroup.visible = false;
          }
          camPos.lerp(targetPos, 0.12);
          camLook.lerp(targetLook, 0.12);
          camera.position.copy(camPos);
          camera.lookAt(camLook);

          // Smooth turntable yaw
          currentYaw += (targetYaw - currentYaw) * (dragging ? 0.45 : 0.12);
          holder.rotation.y = currentYaw;
          pedGroup.rotation.y = currentYaw;

          if (rig) {
            mii.animateMii(rig, t, {
              mood: liveMood,
              pose: liveFull ? (livePose || 'idle') : 'idle',
              still: !!reduced
            });
          }
          renderer.render(scene, camera);
        };
        raf = requestAnimationFrame(loop);

        cleanupFns.push(() => {
          pedGeo.dispose(); pedMat.dispose();
          ringGeo.dispose(); ringMat.dispose();
          shadGeo.dispose(); shadMat.dispose();
        });
      } catch {
        if (!disposed) fallback = true;
      }
    })();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      cleanupFns.forEach((fn) => fn());
      if (rig) {
        rig.dispose();
        rig = null;
      }
      engine = null;
      if (renderer) {
        renderer.dispose();
        renderer.domElement?.remove();
        renderer = null;
      }
    };
  });
</script>

<div class="mii3d-view" class:grab={ready}>
  {#if fallback}
    <div class="fb" class:bust={!full}>
      <Character {c} {mood} {pose} {full} nobg />
    </div>
  {:else}
    <div class="canvas-host" bind:this={host}></div>
    {#if !ready}
      <div class="fb loading" class:bust={!full}>
        <Character {c} {mood} {pose} {full} nobg />
      </div>
    {/if}
  {/if}
</div>

<style>
  .mii3d-view {
    position: relative;
    width: 100%;
    height: 100%;
    display: grid;
    place-items: center;
    user-select: none;
    -webkit-user-select: none;
  }
  .mii3d-view.grab { cursor: grab; }
  .mii3d-view.grab:active { cursor: grabbing; }
  .canvas-host {
    position: absolute;
    inset: 0;
    z-index: 1;
  }
  .fb {
    height: 100%;
    aspect-ratio: 224 / 362;
    pointer-events: none;
  }
  .fb.bust {
    aspect-ratio: 1;
    height: calc(100% - 0.5rem);
  }
  .fb.loading { opacity: 0.7; }
</style>
