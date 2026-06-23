# Recording Guide — How to Shoot for a Perfect 3D Tour

> The #1 factor in tour quality is the video. Great pipeline + bad video = bad tour. Mediocre pipeline + great video = good tour. **Send this guide to every agent.**

---

## The 6 Rules (non-negotiable)

### 1. Move SLOW
Walk at half your normal speed. Motion blur is the #1 killer — the pipeline drops blurry frames, so fast movement = fewer usable frames = holes in the tour.
- A 2BHK should take **3–5 minutes** to record, not 1.

### 2. Light everything
Open every curtain, turn on every light. Textureless dark walls are where floaters and blur appear.
- Shoot in the **daytime** with lights also on.
- Avoid shooting straight into bright windows (causes glare/blowout).

### 3. Keep the phone steady and LEVEL
Hold the phone with both hands, screen facing you, camera level (not tilted up/down).
- A ₹800 phone gimbal is the single best upgrade you can make.
- Don't swing the phone around — smooth, deliberate motion only.

### 4. Overlap every room transition
This is what stitches rooms together. When you walk from one room to the next:
- **Pause in the doorway.** Pan slowly so the camera sees BOTH rooms.
- Hold for 2–3 seconds showing the door frame and walls of both sides.
- Never hard-cut from one room to a totally different angle.

### 5. Cover each room from multiple angles
Don't just stand in the center and spin. Walk the **perimeter** of each room:
- Walk along the walls, keep the opposite wall in frame.
- Capture each corner from at least 2 positions.
- Look at furniture from a couple of sides.

### 6. Avoid the 3 enemies
- **Mirrors** — they reconstruct as garbage. Avoid framing them, or cover them.
- **Glass / glossy surfaces** — minimize; shoot at an angle, not head-on.
- **Moving things** — turn off ceiling fans, keep people/pets out of frame.

---

## The Ideal Path (walk pattern)

```
START at entrance
   ↓ slow walk in, pan left-to-right
LIVING ROOM → walk the perimeter, keep walls in view
   ↓ pause in doorway, pan to show both rooms
KITCHEN → walk perimeter, avoid head-on at glossy counters
   ↓ pause in doorway (overlap)
HALLWAY → walk through slowly
   ↓ pause at each bedroom door (overlap)
BEDROOM 1 → perimeter walk
BEDROOM 2 → perimeter walk
BATHROOMS → quick perimeter, avoid the mirror
   ↓ return toward entrance
END where you started (loop closure improves accuracy)
```

**Pro tip:** Ending where you started ("loop closure") helps COLMAP lock the whole house together accurately.

---

## Phone Camera Settings

| Setting | Value | Why |
|---|---|---|
| Resolution | 1080p or 4K | More detail; pipeline downsamples to 1600px anyway |
| FPS | 30 or 60 | More frames to choose the sharp ones from |
| Stabilization | ON | Reduces blur |
| HDR | OFF | HDR causes frame-to-frame inconsistency |
| Focus | Lock if possible | Prevents refocus blur mid-walk |
| Exposure | Lock after entering a room | Prevents flickering brightness (pipeline also corrects this) |

---

## Quick Quality Checklist (before you upload)

- [ ] Video is 2–5 minutes for a normal flat
- [ ] You walked slowly the whole time
- [ ] Every room transition has a doorway pause showing both rooms
- [ ] All lights were on, curtains open
- [ ] You walked the perimeter of each room, not just spun in place
- [ ] No long stares into mirrors or windows
- [ ] Phone stayed roughly level throughout

---

## What Good vs Bad Footage Produces

| Footage | Result |
|---|---|
| Slow, lit, overlapping, perimeter walk | 8/10 tour — agents will pay |
| Normal-speed handheld walkthrough | 5/10 — usable but soft, some holes |
| Fast, talking, waving phone, dark rooms | 2/10 — broken, floaters, missing walls |

**The work is in the recording. Get this right and the rest is automatic.**
