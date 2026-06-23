// splat.js — Gaussian splat viewer with FPS controls
import * as GaussianSplats3D from '@mkkellogg/gaussian-splats-3d';
import * as THREE from 'three';

const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const keys  = {};
let yaw     = 0;
let pitch   = 0;
let speed   = 2.0;
const SENS  = 0.002;
const MAX_P = Math.PI / 2 - 0.05;

function updateCamera(camera) {
  const qY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const qX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch);
  camera.quaternion.copy(qY.multiply(qX));
}

export function startSplat(container, splatUrl, onProgress) {
  const viewer = new GaussianSplats3D.Viewer({
    el: container,
    cameraUp: [0, 1, 0],
    initialCameraPosition: [0, 1, 3],
    initialCameraLookAt:   [0, 1, 0],
    selfDrivenMode: true,
    useBuiltInControls: false,
    dynamicScene: false,
    webXRMode: GaussianSplats3D.WebXRMode.None,
    renderMode: GaussianSplats3D.RenderMode.Always,
    antialiased: true,
    sphericalHarmonicsDegree: isMobile ? 0 : 1,
    splatSortDistanceMapPrecision: 16,
    splatRenderMode: GaussianSplats3D.SplatRenderMode.ThreeD,
    sharedMemoryForWorkers: false,
  });

  return viewer
    .addSplatScene(splatUrl, {
      progressiveLoad: true,
      showLoadingUI: false,
      splatAlphaRemovalThreshold: 5,
      onProgress: (percent) => onProgress?.(percent / 100),
      rotation: [0, 0, 0, 1],
      position: [0, 0, 0],
      scale:    [1, 1, 1],
    })
    .then(() => {
      viewer.start();
      const camera = viewer.camera;

      // set initial look direction
      yaw = 0; pitch = 0;
      updateCamera(camera);

      // ── pointer lock ──────────────────────────────────────
      const canvas = container.querySelector('canvas') || container;

      canvas.addEventListener('click', () => canvas.requestPointerLock());

      document.addEventListener('mousemove', (e) => {
        if (document.pointerLockElement !== canvas) return;
        yaw   -= e.movementX * SENS;
        pitch -= e.movementY * SENS;
        pitch  = Math.max(-MAX_P, Math.min(MAX_P, pitch));
        updateCamera(camera);
      });

      // ── keyboard ──────────────────────────────────────────
      document.addEventListener('keydown', (e) => { keys[e.code] = true; });
      document.addEventListener('keyup',   (e) => { keys[e.code] = false; });

      // ── scroll = speed ────────────────────────────────────
      document.addEventListener('wheel', (e) => {
        speed = Math.max(0.3, Math.min(15, speed - e.deltaY * 0.005));
      }, { passive: true });

      // ── mobile touch look ─────────────────────────────────
      if (isMobile) {
        let lx = 0, ly = 0;
        container.addEventListener('touchstart', (e) => {
          lx = e.touches[0].clientX;
          ly = e.touches[0].clientY;
        }, { passive: true });
        container.addEventListener('touchmove', (e) => {
          yaw   -= (e.touches[0].clientX - lx) * SENS * 2;
          pitch -= (e.touches[0].clientY - ly) * SENS * 2;
          pitch  = Math.max(-MAX_P, Math.min(MAX_P, pitch));
          lx = e.touches[0].clientX;
          ly = e.touches[0].clientY;
          updateCamera(camera);
        }, { passive: true });
      }

      // ── click-to-play overlay ─────────────────────────────
      const hint = document.createElement('div');
      hint.textContent = 'Click to enter FPS mode  •  WASD = walk  •  Mouse = look  •  Scroll = speed  •  Q/E = up/down';
      Object.assign(hint.style, {
        position: 'absolute', inset: '0', display: 'flex', pointerEvents: 'none',
        alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        color: '#fff', fontSize: '15px', fontFamily: 'sans-serif',
        background: 'rgba(0,0,0,0.52)', padding: '24px', zIndex: '10',
      });
      container.style.position = 'relative';
      container.appendChild(hint);

      document.addEventListener('pointerlockchange', () => {
        hint.style.display = document.pointerLockElement ? 'none' : 'flex';
      });

      // ── movement tick (runs alongside viewer's own render loop) ──
      let last = performance.now();
      function tick() {
        const now = performance.now();
        const dt  = Math.min((now - last) / 1000, 0.1);
        last = now;

        const d   = speed * dt;
        const cos = Math.cos(yaw);
        const sin = Math.sin(yaw);
        // forward = -sin, 0, -cos  (horizontal only, no flying with WASD)
        // right   =  cos, 0, -sin

        if (keys['KeyW'] || keys['ArrowUp'])    { camera.position.x -= sin * d; camera.position.z -= cos * d; }
        if (keys['KeyS'] || keys['ArrowDown'])  { camera.position.x += sin * d; camera.position.z += cos * d; }
        if (keys['KeyA'] || keys['ArrowLeft'])  { camera.position.x -= cos * d; camera.position.z += sin * d; }
        if (keys['KeyD'] || keys['ArrowRight']) { camera.position.x += cos * d; camera.position.z -= sin * d; }
        if (keys['KeyQ']) camera.position.y -= d;
        if (keys['KeyE']) camera.position.y += d;

        requestAnimationFrame(tick);
      }
      tick();

      return viewer;
    });
}
