# TourThat — Viewer

The shipped browser app: a dual-mode property tour viewer built with Vite + Three.js. See the [root README](../README.md) for the full product context.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
npm run preview  # preview the production build
```

## Source map

| File | Responsibility |
|---|---|
| [`src/main.js`](src/main.js) | Router. Loads `tour.json`, resolves the start mode, mounts/teardowns viewers, drives the HUD (share, mode toggle, loader). |
| [`src/tour360.js`](src/tour360.js) | 360° multi-room virtual tour (Photo Sphere Viewer + Virtual Tour plugin). The always-works baseline. |
| [`src/splat.js`](src/splat.js) | Gaussian-splat 3D viewer with FPS controls (WASD, pointer-lock mouse-look, scroll-speed, mobile touch). Lazy-loaded. |
| [`src/placeholder.js`](src/placeholder.js) | Generates a labelled placeholder panorama for rooms with no photo yet. |

## How a property is described

Each property is one `tour.json` (see [`dist/tours/sample/tour.json`](dist/tours/sample/tour.json)):

- `rooms[]` — each room is a 360° node with `links[]` (floor arrows placed by compass `yaw`).
- `splat` — optional `.splat`/`.ksplat` URL that unlocks the "View in 3D" toggle.
- `defaultMode` / `startRoom` — which layer and room to open first.

Load it with `?tour=/tours/<name>/tour.json`.
