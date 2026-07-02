# 11 — V2 Backlog (do NOT forget)

> Everything we deliberately deferred from V1 lives here so it doesn't get lost while we're heads-down on the V1 recording app. **V1 = guided recording app + manual pipeline (record → WhatsApp video to Aeshvarya → he runs splat → charges → sends link back). V2 = automate that loop + deepen the moat.**
>
> Rule: when a V2 item gets built, move it out of here into its own doc/code and check it off. Keep this list honest.

---

## The V1 → V2 dividing line
- **V1 proves:** can a non-technical agent produce a good-enough video with guidance, and will they pay for the tour? (Cheap validation, no infra.)
- **V2 builds:** the automated product once V1 says "yes."
- Don't build any V2 item until V1 validates. Building automation for an unvalidated loop is the trap.

---

## A. Automate the pipeline (the core V2 job)
Turn the manual "he runs Colab by hand" into a real service.

- [ ] **Wrap the pipeline as a headless callable script** (not a notebook) — the thing a worker runs. Start from `pipeline/process_video_v2_glomap_mcmc.ipynb` logic.
- [ ] **API layer (FastAPI):** create-property, upload-video, trigger-processing, poll-status, get-tour-link. (Python — matches pipeline + Aeshvarya's AI-eng path.)
- [ ] **GPU worker on RunPod** (RTX 4090 Community ~$0.34/hr, per-second billing, ~$0.10–0.25/property). Receives video → runs GLOMAP+MCMC → reports progress → outputs `.splat`.
- [ ] **Storage:** video in / `.splat` out → Cloudflare R2 (or S3), presigned URLs.
- [ ] **Data model:** agents, properties, rooms, tours, processing jobs.
- [ ] **Tour delivery:** host `.splat` + per-property viewer link (existing `viewer/`).
- [ ] **Decision pending:** stack = FastAPI + Postgres + R2 + RunPod, OR FastAPI + Supabase (Postgres+auth+storage out of the box, Supabase connector available). Pick when starting V2.

## B. In-app upload (replaces WhatsApp handoff)
- [ ] App uploads video directly (currently: saves to phone → agent shares via WhatsApp).
- [ ] Resumable uploads (big files, agents on mobile data).
- [ ] **SECURITY (must do before endpoints exist):**
  - [ ] Short-lived **presigned URLs** scoped to one object — never a public writable bucket.
  - [ ] **Rate-limit + size-cap** uploads (stranger can't dump files / burn GPU cost).
  - [ ] **Server-side validate** the file (real video, size, duration) BEFORE it hits COLMAP/ffmpeg — untrusted input to the pipeline is an attack surface.
  - [ ] Authn/z on every endpoint — an agent sees only their own properties.
  - [ ] Secrets via EAS secrets / server env, never in the app bundle.
  - [ ] Dependency + container scanning in CI.
  - [ ] Expand `capture-app/SECURITY.md` BEFORE writing endpoints, not after.

## C. L2 — Live AR coverage guidance (THE moat)
The Travvir-killer: live "you've covered this wall / this one's blank / go here."
- [ ] Reintroduce **react-native-vision-camera** (V1 uses expo-camera; vision-camera's GPU frame processors are needed here). Its v5.x is a Nitro rewrite — budget time for the new API.
- [ ] **ARKit (iOS) + ARCore (Android)** SLAM pose tracking via native modules.
- [ ] Live coverage map overlay (which surfaces/angles captured vs missed).
- [ ] Guidance logic: tell the user where to point next.
- [ ] **HARD CONSTRAINT:** NO LiDAR dependency (iPhone-Pro only). Must work on plain ARKit/ARCore feature-point SLAM on any modern phone (most Indian agents = Android). LiDAR = optional quality boost only.

## D. Guidance tuning (gated on the splat test)
- [ ] Wire the capture prompts to whatever the V2 splat test proves we're capturing for:
  - **If splat validates:** dense overlap, slow perimeter walks, loop closure, avoid glass/mirror, every surface from ≥2 angles.
  - **If splat fails on real rooms → 360 fallback:** clean panorama sweep points, level horizon, fixed capture spots.
  - App shell/flow/recording are identical either way — only the live guidance rules differ.

## E. Product / business layer (the "agent outcome" moat, from competitor teardown)
Splat services ignore all of this — it's worth more to an Indian agent than the 3D itself.
- [ ] Lead capture on the tour (buyer phone number).
- [ ] Room heatmap — which rooms buyers lingered in.
- [ ] WhatsApp auto-follow-up to interested buyers.
- [ ] Branded per-listing micro-sites.
- [ ] MagicBricks / 99acres embed.
- [ ] Agent accounts + dashboard.
- [ ] Payments (₹299–999/scan; ~88% margin, main cost = GPU).

## F. Pipeline quality upgrades (post-validation, ROI order)
- [ ] Viewer migration mkkellogg GaussianSplats3D (**dead project**) → **Spark** (`@sparkjs/core`, Three.js, World Labs, maintained). Reads SPZ/SOG/PLY/SPLAT.
- [ ] Premium manual tier (RealityScan / LichtFeld GUI on a Windows box) for hero/builder listings.
- [ ] `.ksplat` view-dependent lighting path for glossy/luxury listings.

## G. Level 4 — the real long-term moat (dream-startup tier)
- [ ] Our **own capture/reconstruction model** trained on Indian homes — not off-the-shelf 3DGS. This is where a funded IIT/IIM team (Travvir) can't follow fast. Aeshvarya stays TUTOR-mode / hands-on for this (must own the moat).

---

## Parking lot (ideas raised, not yet decided)
- Furniture placement / virtual staging ("design your dream home in the space"). Needs mesh+collision, not just splat → Level 3-4. Aeshvarya rated it "nice-to-have later."
- Flythrough MP4 teaser (WhatsApp/Instagram) as the hook before the full 3D link. (Already in old pipeline as optional cell.)
