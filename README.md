<div align="center">

# 🏠 TourThat

### Turn a phone video of a house into a shareable, browser-based 3D walkthrough.

**No app. No special hardware. No 3D expertise.** Just a video → a link a buyer can open and *walk through*.

[![Status](https://img.shields.io/badge/status-V1%20shipped%20%E2%86%92%20V2%20in%20progress-2ea44f)]()
[![Three.js](https://img.shields.io/badge/Three.js-r184-000000?logo=three.js&logoColor=white)]()
[![Gaussian Splatting](https://img.shields.io/badge/3D-Gaussian%20Splatting-7b2ff7)]()
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)]()
[![Deploy](https://img.shields.io/badge/deploy-Vercel-000000?logo=vercel&logoColor=white)]()
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

</div>

---

## What it is

Most 3D property tours need a $3,000 camera and a $300/month subscription. TourThat takes a different path: an agent shoots an ordinary **phone video**, a GPU pipeline reconstructs the space with **Gaussian Splatting**, and the buyer gets a **URL** they open on any phone and explore in 3D — no app install, no plugin.

This repo contains a **working web viewer** (shipped) and the **video → 3D reconstruction pipeline** (Colab/RunPod) behind it.

---

## ✨ What's actually built (and runs today)

| Layer | Status | What it does |
|---|:--:|---|
| **360° Tour viewer** | ✅ Shipped | Multi-room walkthrough from ordinary phone panoramas. Works on *every* device, no GPU. The guaranteed baseline. |
| **3D Gaussian Splat viewer** | ✅ Shipped | Free-walk FPS-style navigation through a true 3D reconstruction (WASD + mouse-look, pointer-lock, mobile touch). |
| **Dual-mode router** | ✅ Shipped | One viewer, two render modes. Auto-selects, falls back gracefully, lets buyers toggle 360° ↔ 3D. |
| **Reconstruction pipeline** | 🚧 V2 | FFmpeg → COLMAP → 3D Gaussian Splatting, with blur rejection, exposure normalization, AA. Colab/RunPod. |

---

## 🏗️ Architecture

The product is a **two-layer viewer**: an always-works 360° baseline and a premium 3D splat layer, behind a single router that picks the right one and degrades gracefully.

```mermaid
flowchart TD
    A[Agent shoots phone video / panoramas] --> B{Capture type}

    B -->|Panoramas| C[360 Tour layer<br/>Photo Sphere Viewer]
    B -->|Walkthrough video| D[Reconstruction pipeline]

    subgraph PIPE[GPU pipeline · Colab / RunPod]
      D --> E[FFmpeg<br/>extract + blur-reject frames]
      E --> F[COLMAP<br/>Structure-from-Motion · camera poses]
      F --> G[3D Gaussian Splatting<br/>30k-100k iters]
      G --> H[(.splat / .ply asset)]
    end

    H --> I[Cloudflare R2 / Vercel CDN]
    C --> J
    I --> J[Browser Viewer · this repo]

    subgraph VIEW[Viewer · main.js router]
      J --> K{tour.json}
      K -->|rooms| L[360 mode · tour360.js]
      K -->|splat url| M[3D mode · splat.js<br/>lazy-loaded]
      M -.->|splat fails| L
    end

    L --> N[Shareable URL to buyer's phone]
    M --> N
```

### Why these decisions (the parts a reviewer cares about)

- **Two render modes, one router.** [`main.js`](viewer/src/main.js) loads a per-property `tour.json`, resolves a start mode, mounts the right viewer, and tears the old one down cleanly so two WebGL contexts never leak.
- **Reliability over flash.** A splat can fail on glass, mirrors, or dark rooms. If the 3D layer errors, the router **falls back to the 360° tour** rather than stranding the buyer on a black screen ([`main.js`](viewer/src/main.js)). A 12s loader safety-net prevents infinite hangs.
- **Mobile-data aware.** The heavy Gaussian-splat library is **lazy-imported** only when a 3D listing is actually opened — a 360-only listing never downloads it.
- **Device-adaptive rendering.** [`splat.js`](viewer/src/splat.js) drops spherical-harmonics degree to 0 on mobile, switches to touch-look, and runs its own movement tick alongside the renderer's loop.
- **Config-driven, not code-driven.** Adding a property is editing one [`tour.json`](viewer/dist/tours/sample/tour.json) — rooms, hotspot arrows (by compass yaw), and an optional splat URL. Missing panoramas auto-generate a labelled placeholder so a tour always runs.

---

## 🧰 Tech stack

**Viewer (shipped)**
- **Three.js** (r184) — WebGL rendering
- **[@mkkellogg/gaussian-splats-3d](https://github.com/mkkellogg/GaussianSplats3D)** — Gaussian splat rendering with progressive load
- **[Photo Sphere Viewer](https://photo-sphere-viewer.js.org/)** v5 + Virtual Tour & Markers plugins — 360° room-to-room navigation
- **Vite 5** — dev server + build
- **Vercel** — hosting

**Pipeline (V2)**
- **FFmpeg** — frame extraction + quality filtering
- **COLMAP** — Structure-from-Motion / camera pose estimation
- **3D Gaussian Splatting** (graphdeco-inria) — neural 3D reconstruction
- **Google Colab (T4)** / **RunPod (A100)** — GPU compute

---

## 🚀 Run the viewer locally

```bash
git clone https://github.com/Aeshvarya/tourthat.git
cd tourthat/viewer
npm install
npm run dev          # → http://localhost:5173
```

Open it and the bundled **demo 3BHK apartment** (360° tour) loads automatically.

### URL parameters

| Param | Example | Effect |
|---|---|---|
| `?tour=` | `?tour=/tours/sample/tour.json` | Load a property config (the normal path) |
| `?mode=` | `?mode=360` · `?mode=splat` | Force a starting render mode |
| `?scene=` | `?scene=/property_tour.splat` | Jump straight to a bare splat (legacy) |

> The 24 MB sample `.splat` asset is intentionally **git-ignored** (assets are regenerated by the pipeline and hosted on a CDN, not committed). Drop a `.splat`/`.ksplat` into `viewer/public/` and point a `tour.json` at it to see the 3D mode.

### Add your own property

Create `viewer/public/tours/<name>/tour.json`:

```jsonc
{
  "property": { "name": "2BHK · Bandra West" },
  "defaultMode": "360",
  "startRoom": "living",
  "splat": null,                    // or "/tours/bandra/scene.splat" to unlock 3D
  "rooms": [
    {
      "id": "living", "name": "Living Room",
      "panorama": "/tours/bandra/living.jpg",
      "links": [{ "to": "kitchen", "yaw": "70deg" }]   // arrow on the floor
    },
    { "id": "kitchen", "name": "Kitchen",
      "links": [{ "to": "living", "yaw": "180deg" }] }
  ]
}
```

Then open `?tour=/tours/bandra/tour.json`.

---

## 📂 Repository layout

```
tourthat/
├── viewer/                     # The shipped browser app (Vite + Three.js)
│   └── src/
│       ├── main.js             # Router: tour.json → mode select → mount/teardown + HUD
│       ├── splat.js            # Gaussian-splat viewer + FPS controls (lazy-loaded)
│       ├── tour360.js          # 360° multi-room virtual tour (Photo Sphere Viewer)
│       └── placeholder.js      # Generated labelled panorama when a room has no photo
├── pipeline/
│   └── process_video.ipynb     # Video → frames → COLMAP → Gaussian Splat (Colab/RunPod)
├── SETUP.md                    # Step-by-step: record → process → host → share
├── RECORDING-GUIDE.md          # How to shoot a property for max reconstruction quality
├── CONTRIBUTING.md
└── README.md
```

---

## 🗺️ Roadmap

- [x] **V1 — 360° tour** from phone panoramas, hosted on Vercel
- [x] **3D splat viewer** with FPS navigation + graceful fallback
- [x] **Dual-mode router** with config-driven properties
- [ ] **V2 — automated pipeline**: upload video → processed splat, no manual steps
- [ ] **FastAPI + Celery** backend for async processing at scale
- [ ] WhatsApp share with OG preview cards

---

## 📝 License

[MIT](LICENSE) © 2026 Aeshvarya Awasthi

<div align="center">

**Built by [Aeshvarya Awasthi](https://github.com/Aeshvarya)** — IIT Jodhpur

*If you found this interesting, a ⭐ means a lot.*

</div>
