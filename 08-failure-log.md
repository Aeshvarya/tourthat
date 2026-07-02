# 08 — Real Footage Failure Log

> Fill one block per run, the moment you see the output, while it's fresh. This log answers the open question — *what breaks on real footage?* — and that answer decides which pipeline lever to pull next.
>
> Pipeline under test: [pipeline/process_video_v2_COLAB.ipynb](pipeline/process_video_v2_COLAB.ipynb) (GLOMAP + gsplat MCMC). Rationale: [09-consistency-fix.md](09-consistency-fix.md).

---

## Run #1 — CLEAN CONTROL (best-lit room, no glass/mirror), captured WITH the app

- **Date:**
- **Room:** (e.g. my bedroom, daytime, all lights on)
- **Video:** recorded via capture-app — length ___ sec, iPhone 16 Pro Max
- **GPU:** Colab T4 — total wall time ___ min

### Results
| # | Metric | Result | Notes |
|---|---|---|---|
| 1 | GLOMAP: single component or split? | | (split → real gap in footage) |
| 2 | Floaters on walls/ceilings? | | none / few / bad |
| 3 | Holes / missing geometry? | | where? |
| 4 | Blur / texture sharpness | | sharp / soft / mushy |
| 5 | `.splat` file size | ___ MB | MCMC caps this (~30–50MB expected) |
| 6 | FPS on my iPhone (browser) | ___ fps | |

### Overall grade (1–10) and the ONE thing most wrong:


### → Is the APP capture good, or the PIPELINE, or both?
(This is the whole point of the end-to-end test — clean splat = app guidance worked AND pipeline works.)


---

## Run #2 — STRESS: dark room (break "light everything")
- **Date:** / **Room:** / **What I broke:** low light only
- **Grade:** / **What failed:** / **Conclusion:**

## Run #3 — STRESS: glass/mirror in frame
- **Date:** / **Room:** / **What I broke:** faced a window + mirror
- **Grade:** / **What failed:** / **Conclusion:** ← THE core market problem (Indian homes full of this)

## Run #4 — STRESS: fast handheld walk (ignore the app's slow-down prompt)
- **Date:** / **Room:** / **What I broke:** walked fast despite guidance
- **Grade:** / **What failed:** / **Conclusion:** (does the app's pacing actually help?)

---

## Pattern summary (after 3–4 runs)
- **Most common failure:**
- **#1 lever to pull first:**
- **Does the capture app measurably improve output vs unguided?**
