# 09 — The Consistency Fix (GLOMAP + gsplat MCMC)

> **Decision (2026-06-18):** Aeshvarya's real splat output was inconsistent — "good in some rooms, bad in others" + "floaters & fuzzy walls." We diagnosed this as a **tooling problem, not a Gaussian-splatting problem**, and are testing the fix on the SAME video before considering any pivot away from splatting.

---

## The diagnosis (evidence-based)

| Symptom he saw | Root cause | This is NOT |
|---|---|---|
| **Good then bad across rooms** | COLMAP `sequential_matcher` drifts/fragments — poses wrong by room 3 | ...a splat quality issue. It's alignment. |
| **Floaters & fuzzy walls** | Too few sharp frames + INRIA densification sprays Gaussians + depth can't save broken poses | ...proof splatting is inconsistent. It's the 2023 trainer. |

**Conclusion:** He tested COLMAP-incremental + INRIA-3DGS — the *least consistent* splat stack that exists. Rejecting splatting on this evidence = judging LLMs by GPT-2. The modern stack is built for exactly these two failures.

## Why splatting is the ONLY path anyway (no escape hatch)

The dream = **photorealistic + walkable + (later) furniture**. In 2026 the full menu is:
- **Splatting** — photorealistic + walkable. The only tech that is both.
- **Photogrammetry mesh** — consistent but looks like a 2015 video game (plastic, no soft light). Kills the "wow it's real."
- **360 (Travvir)** — consistent but NOT walkable. Kills the differentiator.

There is no 4th door. "Walkable + photorealistic" *is* splatting. So we fix the pipeline, we don't abandon the tech.

## The two fixes (both ~one command)

### Fix 1 — Alignment: COLMAP sequential → GLOMAP (global SfM)
GLOMAP solves ALL camera poses globally at once instead of chaining them incrementally, so you don't get "great here, broken there." **As of 2026 GLOMAP is built into COLMAP** as `colmap global_mapper` (standalone `glomap mapper` also still works). This directly targets the "good then bad across rooms" symptom.

### Fix 2 — Trainer: INRIA 3DGS → gsplat MCMC
- **Fixed Gaussian budget** (`--strategy.cap-max`, e.g. 1.5M) → same room ≈ same output every run. Kills "different every time" AND caps file size (mobile-friendly, ~30–50MB — a real feature for Indian networks).
- **`--use_bilateral_grid`** → handles per-image lighting/exposure shifts (window glare) even better than the affine exposure comp in the old notebook.
- Quality matches INRIA (29.18 vs 28.4 PSNR — imperceptible) at ~15 min on a 4090.

⚠️ **Not a blind drop-in:** gsplat MCMC had documented pruning/quality regressions in some configs (GitHub #777, #822). That's WHY we keep the old notebook and A/B on the same video — trust the comparison, not the theory.

## The test (apples-to-apples)

1. Same `test1.mp4` he already shot (he has it).
2. Run through NEW pipeline: GLOMAP align → gsplat MCMC train → same `.splat` export.
3. Compare side-by-side with his old inconsistent INRIA result.

**Decision rule:**
- If GLOMAP+MCMC is consistent on the clean room → splatting is validated, the earlier output was just bad tooling. Proceed up the Level 0→4 ladder.
- If it's STILL inconsistent on a clean, well-lit room → NOW we have real evidence to consider a mesh-hybrid. Not before.

## Files
- **New pipeline (Colab — use this for the test):** `pipeline/process_video_v2_COLAB.ipynb` — T4 GPU, mounts Drive, runs the same GLOMAP + MCMC logic. This is the one to run.
- New pipeline (RunPod, for later/production): `pipeline/process_video_v2_glomap_mcmc.ipynb`
- Old pipeline kept as-is (fallback + the "before" in the A/B): `pipeline/process_video.ipynb`
- Log the comparison in [08-failure-log.md](08-failure-log.md).

## How to run the test (Colab)
1. [colab.research.google.com](https://colab.research.google.com) → upload `process_video_v2_COLAB.ipynb`.
2. Runtime → Change runtime type → **T4 GPU**.
3. Files panel (left) → upload your **same** `test1.mp4`.
4. Runtime → **Run all** (~40–70 min; output saves to Drive so a disconnect won't lose it).
5. Download `property_tour_mcmc.splat`, open in your viewer, compare to the old INRIA result.
6. Fill [08-failure-log.md](08-failure-log.md) under a new "Run — V2 GLOMAP+MCMC" block.

**Watch Cell F's output:** if GLOMAP prints "ONE clean component," that alone likely fixes the "good then bad across rooms" symptom.
