// splat.js — Gaussian splat viewer on the PlayCanvas engine (same engine SuperSplat uses).
//
// Why PlayCanvas: it loads the trained .ply DIRECTLY, keeping full spherical
// harmonics (view-dependent color) instead of the flat DC-only color the old
// .splat format kept. Combined with ACES tone mapping that gives noticeably
// richer lighting. NOTE: this does NOT fix bad training data — spikes/blur come
// from bad COLMAP poses upstream; see pipeline/process_video.ipynb.
//
// Public contract (unchanged so main.js needs no edits):
//   startSplat(container, splatUrl, onProgress) -> Promise<{ dispose() }>
//   onProgress is called with a 0..1 fraction.

import * as pc from 'playcanvas';

const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const SENS = 0.002;
const MAX_P = Math.PI / 2 - 0.05;

export function startSplat(container, splatUrl, onProgress) {
  // ── canvas ──────────────────────────────────────────────────────────────
  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  container.style.position = 'relative';
  container.appendChild(canvas);

  return (async () => {
    // ── graphics device ─────────────────────────────────────────────────────
    // antialias off: gaussian splats don't benefit from MSAA and it's expensive.
    const device = await pc.createGraphicsDevice(canvas, {
      deviceTypes: ['webgl2'],
      antialias: false,
    });
    // Cap pixel ratio so retina/mobile don't melt the GPU. 2 desktop, 1.5 mobile.
    device.maxPixelRatio = Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2);

    const opts = new pc.AppOptions();
    opts.graphicsDevice = device;
    opts.componentSystems = [pc.CameraComponentSystem, pc.GSplatComponentSystem];
    opts.resourceHandlers = [pc.GSplatHandler];

    const app = new pc.AppBase(canvas);
    app.init(opts);
    app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);

    const resize = () => app.resizeCanvas();
    window.addEventListener('resize', resize);

    // Higher SH bands on desktop = full view-dependent color; mobile drops them
    // to save bandwidth/VRAM. AUTO picks the best renderer for the device.
    app.scene.gsplat.renderer = pc.GSPLAT_RENDERER_AUTO;
    // Discard near-transparent splats — kills faint floater haze without
    // touching solid geometry (this is the cheap, safe floater cleanup).
    app.scene.gsplat.alphaClip = 0.3;

    // ── load the splat ────────────────────────────────────────────────────
    const asset = new pc.Asset('scene-splat', 'gsplat', { url: splatUrl });
    app.assets.add(asset);

    await new Promise((resolve, reject) => {
      asset.on('load', resolve);
      asset.on('error', reject);
      // PlayCanvas doesn't surface a clean 0..1 stream for gsplat, so we drive a
      // soft indeterminate bar to ~0.9 and snap to 1 on load — better UX than a
      // bar that sits frozen at 0%.
      let p = 0;
      const fake = setInterval(() => {
        p = Math.min(0.9, p + 0.05);
        onProgress?.(p);
      }, 120);
      asset.on('load', () => { clearInterval(fake); onProgress?.(1); });
      asset.on('error', () => clearInterval(fake));
      app.assets.load(asset);
    });

    app.start();

    // ── splat entity ──────────────────────────────────────────────────────
    const splat = new pc.Entity('splat');
    splat.addComponent('gsplat', { asset });
    // INRIA gaussian-splatting trains in a Y-down/Z-forward convention; PlayCanvas
    // is Y-up. Flip 180° about Z so the scene isn't upside-down (matches the
    // rotation the old viewer applied). Adjust if your scene loads inverted.
    splat.setLocalEulerAngles(0, 0, 180);
    app.root.addChild(splat);

    // ── camera ──────────────────────────────────────────────────────────────
    const camera = new pc.Entity('camera');
    camera.addComponent('camera', {
      clearColor: new pc.Color(0.02, 0.02, 0.02),
      toneMapping: pc.TONEMAP_ACES,   // filmic — rescues blown windows / dark corners
      fov: 70,
      nearClip: 0.05,
      farClip: 1000,
    });
    // Place camera at a sensible eye height looking into the scene.
    camera.setPosition(0, 1, 3);
    app.root.addChild(camera);

    // ── FPS controls (yaw/pitch + WASD walk) ────────────────────────────────
    let yaw = 0;
    let pitch = 0;
    let speed = 2.0;
    const keys = {};

    function applyLook() {
      // yaw about world-up, then pitch about local-right.
      const q = new pc.Quat()
        .setFromEulerAngles(0, yaw, 0)
        .mul(new pc.Quat().setFromEulerAngles(pitch, 0, 0));
      camera.setRotation(q);
    }
    applyLook();

    // Drag-to-look (works on trackpads) + click-for-pointerlock (mouse free-look).
    let dragging = false;
    let lastX = 0, lastY = 0;
    let movedWhileDown = false;

    const onMouseDown = (e) => {
      dragging = true; movedWhileDown = false;
      lastX = e.clientX; lastY = e.clientY;
    };
    const onMouseUp = () => {
      if (dragging && !movedWhileDown && !document.pointerLockElement) {
        canvas.requestPointerLock?.();
      }
      dragging = false;
    };
    const onMouseMove = (e) => {
      if (document.pointerLockElement) {
        yaw   -= e.movementX * SENS;
        pitch -= e.movementY * SENS;
      } else if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) movedWhileDown = true;
        lastX = e.clientX; lastY = e.clientY;
        yaw   -= dx * SENS;
        pitch -= dy * SENS;
      } else return;
      pitch = Math.max(-MAX_P, Math.min(MAX_P, pitch));
      applyLook();
    };
    const onKeyDown = (e) => { keys[e.code] = true; };
    const onKeyUp   = (e) => { keys[e.code] = false; };
    const onWheel   = (e) => { speed = Math.max(0.3, Math.min(15, speed - e.deltaY * 0.005)); };

    window.addEventListener('mousedown', onMouseDown, true);
    window.addEventListener('mouseup', onMouseUp, true);
    window.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('wheel', onWheel, { passive: true });

    // mobile one-finger look
    let touchHandlers = null;
    if (isMobile) {
      let lx = 0, ly = 0;
      const ts = (e) => { lx = e.touches[0].clientX; ly = e.touches[0].clientY; };
      const tm = (e) => {
        yaw   -= (e.touches[0].clientX - lx) * SENS * 2;
        pitch -= (e.touches[0].clientY - ly) * SENS * 2;
        pitch  = Math.max(-MAX_P, Math.min(MAX_P, pitch));
        lx = e.touches[0].clientX; ly = e.touches[0].clientY;
        applyLook();
      };
      container.addEventListener('touchstart', ts, { passive: true });
      container.addEventListener('touchmove', tm, { passive: true });
      touchHandlers = { ts, tm };
    }

    // ── movement tick ─────────────────────────────────────────────────────
    const onUpdate = (dt) => {
      const d = speed * Math.min(dt, 0.1);
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const pos = camera.getPosition();
      let x = pos.x, y = pos.y, z = pos.z;
      // forward = (-sin, 0, -cos), right = (cos, 0, -sin) — horizontal walk only.
      if (keys['KeyW'] || keys['ArrowUp'])    { x -= sin * d; z -= cos * d; }
      if (keys['KeyS'] || keys['ArrowDown'])  { x += sin * d; z += cos * d; }
      if (keys['KeyA'] || keys['ArrowLeft'])  { x -= cos * d; z += sin * d; }
      if (keys['KeyD'] || keys['ArrowRight']) { x += cos * d; z -= sin * d; }
      if (keys['KeyQ']) y -= d;
      if (keys['KeyE']) y += d;
      camera.setPosition(x, y, z);
    };
    app.on('update', onUpdate);

    // ── teardown (called by main.js teardown()) ─────────────────────────────
    return {
      _app: app,
      dispose() {
        window.removeEventListener('resize', resize);
        window.removeEventListener('mousedown', onMouseDown, true);
        window.removeEventListener('mouseup', onMouseUp, true);
        window.removeEventListener('mousemove', onMouseMove, true);
        document.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('keyup', onKeyUp);
        document.removeEventListener('wheel', onWheel);
        if (touchHandlers) {
          container.removeEventListener('touchstart', touchHandlers.ts);
          container.removeEventListener('touchmove', touchHandlers.tm);
        }
        if (document.pointerLockElement) document.exitPointerLock?.();
        try { app.destroy(); } catch (e) { /* already gone */ }
        canvas.remove();
      },
    };
  })();
}
