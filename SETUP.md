# How to Create and Share a 3D Property Tour

---

## Step 1 — Record the video

**Read [RECORDING-GUIDE.md](RECORDING-GUIDE.md) first — this decides 80% of the final quality.**

Quick version:
- Walk **slowly** (3–5 min for a full flat), phone level and steady
- All lights on, curtains open
- **Pause in every doorway** and pan to show both rooms (this stitches rooms together)
- Walk the perimeter of each room, not just spin in place
- Avoid mirrors, glass, and moving fans

---

## Step 2 — Process on Google Colab

1. Go to [colab.research.google.com](https://colab.research.google.com)
2. Upload `pipeline/process_video.ipynb`
3. Runtime → Change runtime type → **T4 GPU**
4. Upload your `.mp4` video (left panel, Files icon)
5. Set `VIDEO_FILENAME` in the config cell
6. Runtime → Run all
7. **Total time: ~50–80 minutes**
   - Setup + Depth Anything weights download: ~8 min
   - Smart frame extraction (blur filtering): ~2 min
   - COLMAP: ~10–20 min
   - Depth maps: ~3 min
   - Training: ~25–40 min
8. If Step 4 prints ⚠️ (multiple components), run the **Step 4b merge cell**; otherwise skip it
9. Download `property_tour.splat` (always) and `property_tour.ksplat` (if you ran the premium cell)

**Two output formats:**
- `.splat` — small, streams fast on mobile (best for Indian networks). Use this by default.
- `.ksplat` — larger, has view-dependent lighting (glossy floors, window reflections look real). Use for hero/luxury listings.

---

## Step 3 — Host the .splat file

**Option A: Cloudflare R2 (free, fast, recommended)**
1. cloudflare.com → R2 → Create bucket (name: `property-tours`)
2. Upload `property_tour.splat`
3. Set bucket to public
4. Copy the public URL: `https://pub-xxx.r2.dev/property_tour.splat`

**Option B: GitHub Releases (free, easy)**
1. Create a GitHub repo
2. Go to Releases → Draft new release
3. Attach `property_tour.splat` as a release asset
4. Copy the download URL

---

## Step 4 — Deploy the viewer (one-time)

```bash
cd viewer
npm install
npx vercel --prod
# Follow prompts, copy the deployment URL e.g. https://tourthat.vercel.app
```

---

## Step 5 — Generate the tour link

```
https://YOUR-VERCEL-URL/?scene=SPLAT_URL&name=PROPERTY+NAME
```

Example:
```
https://tourthat.vercel.app/?scene=https://pub-abc.r2.dev/tour1.splat&name=3BHK+Jodhpur+Ratanada
```

Send this link over WhatsApp. Buyer opens it in browser, walks around.

---

## Cost per scan (your expense)

| Item | Cost |
|---|---|
| Colab T4 GPU (~1–1.5hr) | ₹0 (free tier) or ~₹110 (Colab Pro) |
| R2 storage (per 1GB) | ~₹7 |
| Vercel hosting | ₹0 (free tier) |
| **Total per scan** | **₹0–₹110** |

You charge agents ₹299–₹999. Margin = ~88%.

> Note: the free Colab T4 can disconnect on long runs. If you process many scans/day, Colab Pro (₹900/mo) or RunPod (~₹25/hr A100, ~3x faster) is worth it.

---

## Checklist before sharing with an agent

- [ ] Step 4 printed ✅ single model (or you ran the merge cell)
- [ ] Step 6 printed ✅ depth params ready
- [ ] `.splat` file downloaded (should be 15–80 MB)
- [ ] File hosted on R2 / GitHub
- [ ] Link opens in mobile browser and loads
- [ ] WASD controls work on desktop
- [ ] Touch/swipe works on mobile
- [ ] No obvious floaters on walls/ceilings (if there are, footage was too dark/blurry — re-record)
- [ ] "Share Tour" button copies link correctly
