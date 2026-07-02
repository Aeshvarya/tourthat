# 10 — Guided Capture App Architecture

> **Note:** the app itself lives in its **own separate repo** (`../tourthat-capture-app`, GitHub: `tourthat-capture-app`). This doc is the design record kept alongside the research/pipeline repo. The app repo has its own README/SECURITY/BUILD docs.

> **The product insight (2026-06-18):** Tour quality is decided at capture. Agents won't read a 6-rule guide — they walk fast, skip corners, face mirrors → broken splats ("good then bad across rooms", holes). A **guided capture app** (Travvir-style: live "record here / you're missing this wall / go there") turns the #1 quality risk into an enforced-at-source solution. This app is arguably a bigger moat than the splat pipeline — it's what makes non-technical agents succeed, and it's the hardest thing for a competitor to copy.

## Strategic position
- Travvir's real moat is their **capture app**, not their tech (they're 360, no splat).
- Us = **guided capture (their strength) → walkable splat (their gap)**. Beats them on both ends.

## Platform decision
- **React Native, iOS + Android, ONE codebase.** Most Indian agents are on Android → can't be iOS-only. Can't afford to fork.
- **Bare RN / Expo + custom dev client** (NOT Expo Go) — required by vision-camera and native AR modules.

## Stack
| Concern | Choice | Why |
|---|---|---|
| Camera + live frames | **react-native-vision-camera** | GPU frame processors = real-time coverage/quality analysis on live feed. Expo Camera can't. |
| AR / spatial tracking | **ARKit (iOS) + ARCore (Android)** via native modules | SLAM pose tracking for coverage overlay. Built toward, not day 1. |
| Nav / state | React Navigation + Zustand | Simple, proven |
| Upload | Direct-to-storage (R2/S3 presigned) + resumable | Video files are big; agents on mobile data |
| Backend (later) | FastAPI trigger → RunPod pipeline | Matches existing pipeline plan |

⚠️ **Hard constraint — no LiDAR dependency.** LiDAR room-scan (iPhone Pro only) is NOT available on the Android phones most Indian agents use. All coverage guidance must work on **plain SLAM feature-point tracking**, which both ARKit and ARCore give on any modern phone. LiDAR = optional quality boost on Pro iPhones, never required.

## The guidance ladder (build order)
| Level | Experience | Tech | Status |
|---|---|---|---|
| **L0** | Room-by-room flow: shot list, slow-walk pacer, "next room" gating, tick-offs | Pure RN + timer, no AR | **Build first** — kills 60-70% of bad captures (behavioral) |
| **L1** | On-screen framed prompts: "point at corner", "pause in doorway", per-room checklist | vision-camera overlays + simple heuristics | Next |
| **L2** | Live AR coverage map: "you've covered this / this wall is blank / go here" | ARKit/ARCore SLAM + coverage tracking | The moat. Build toward once L0/L1 ship + agents pay. |

**Why this order:** the biggest capture killers (too fast, skipped rooms, no doorway overlap) are *behavioral* — L0 solves them without any AR. L2 is the wow, but L0 delivers most of the quality lift for a fraction of the work. We aim L2 at whatever the splat test says we're capturing for.

## What the capture must optimize for (SET BY THE V2 SPLAT TEST — pending)
- **If splat validates:** dense overlap, slow perimeter walks, loop closure, avoid glass/mirror, cover every surface from ≥2 angles. (Matches [RECORDING-GUIDE.md](RECORDING-GUIDE.md).)
- **If splat fails on real rooms → 360 fallback:** clean panorama sweep points, level horizon, fixed capture spots.
- The app shell / flow / recording / upload are **identical either way** — only the live guidance rules differ. That's why we build the shell now and wire guidance after the test.

## Directory (in repo)
```
capture-app/
  src/
    screens/       # Onboarding, PropertySetup, RoomCapture, Review, Upload
    capture/       # camera, frame-processor, guidance engine
    guidance/      # L0 room flow + shot lists (test-independent)
    state/         # zustand stores (property, rooms, session)
    lib/           # upload, api
  app.json / package.json
```
