# Pump 7: series bible and five-part outline

Series 3 on @3minutes.ahead. It's set in the same CCTV world as Camera Three and Platform 9, with a new place and a new rule. Five parts, one each night at 9 PM IST, then a full cut on Saturday. The owner chose the location ("Highway fuel station") on 11 Dec 2026.

## Premise
The night attendant at a 24-hour fuel station on an empty highway watches a white car pull into lane 4 at 3:33 AM. Nobody gets out. When he walks out to lane 4, it's empty.

## Narrator
A man in his early twenties on his third month of night shifts at the pump, alone in the cash booth from 10 PM to 6 AM. He's practical and talks like he's telling a friend, not a report. He rides a scooter home at the end of the shift. The voice must be new, not Platform 9's `am_michael`. Test Kokoro `am_eric`, `am_liam` and `bm_lewis` on Part 1's first three lines and pick one before rendering.

## Setting anchor
- **Forecourt:** a canopy with flat white tube lights over four lanes of dispensers, numbered 1 to 4. Lane 1 is nearest the booth and lane 4 nearest the highway. Each dispenser has a lit digital meter (amount, litres, rate).
- **Cash booth:** a glass window with a slot, a small monitor showing a four-way CCTV grid, a receipt printer and a red register.
- **Beyond the canopy:** a two-lane highway with dark trees. Trucks pass now and then: headlights sweep the frame and the sound passes left to right.
- **Cameras:** CAM 01 inside the booth, looking out through the window. CAM 02 on the canopy, looking down over all four lanes. CAM 03 at the highway entry. CAM 04 behind the lane 4 dispenser, facing the booth.

## Prop anchor
The lane 4 meter. It's dark every night until 3:33. Then it counts up on its own, with no nozzle in any car, and stops at 3.33 litres.

## Rules of the weirdness
1. The white car only appears on camera. On the forecourt in person, there is nothing, but the meter still runs.
2. Every night it parks one lane closer to the booth: lane 4, then 3, then 2, then 1, then the booth window.
3. It waits exactly as long as the attendant watches it. The moment he looks away from the monitor, it is gone.

## Secret (revealed in Part 5)
The car comes for whoever works the night shift. It moves one lane closer each night, and when it reaches the booth, the attendant goes with it. A year ago, his predecessor, Raju, left at 3:33 and never got home. The car's plate changes to match the attendant on shift. On the night it reached the booth, it had Raju's plate.

## Universe tie-in
In Part 3, a figure in a muted yellow raincoat crosses the highway behind the car for exactly one frame, on CAM 03. Nobody mentions it.

## Outline

| Part | Hook formula | Beat | Cliffhanger |
|---|---|---|---|
| 1 | Number | "Every night at 3:33, a white car pulls into lane 4. Nobody gets out." He walks out with a torch. Lane 4 is empty, but the meter is counting. | Back in the booth, the replay shows the car's driver door was open the whole time he stood beside it. |
| 2 | Broken rule | The owner's one rule: "after 3, you don't leave the booth." He leaves it anyway, filming on his phone. The phone shows nothing. CAM 02 shows the car in lane 3, one lane closer. | The meter stops at 3.33, and the receipt printer in the booth prints a receipt on its own. |
| 3 | Quiet escalation | He zooms CAM 03 in on the plate. It's covered in highway dust and he can't read it, so he rewinds frame by frame. (The yellow raincoat crosses the highway behind the car for one frame. Nobody mentions it.) | The plate comes clear. It's his scooter's registration. |
| 4 | Found object | The receipt pad under the register has a 3:33 receipt for every night of the last year: LANE 4, 3.33 L, signed "Raju". The last night's receipt has LANE 1 and then BOOTH. Tonight's receipt is already printed, with his name on it. | CAM 02 live: the car is in lane 1, and the driver's window is rolling down. |
| 5 | Countdown | "The car reaches the booth tonight." Reveal: Raju's final night on CCTV, when the car pulled up at the window and Raju got in. He covers CAM 01, unplugs the monitor and keeps his eyes shut until 3:34. | CAM 04 (still recording) shows the car at the booth window. The driver is him, looking up at the lens, and the booth behind him is empty. |

**Premise strip (Parts 2 to 5, first 3 s):** "THE WHITE CAR ONLY EXISTS ON CAMERA"
**Share card at each cliffhanger:** "send this to someone who drives at night"
**Season sting for the end card:** "WHO'S IN THE BOOTH?|FOLLOW FOR WHAT'S NEXT"
**First comments:** either/or picks, e.g. "Would you walk out to lane 4, or stay in the booth? A or B 👇"

## Look rules (week-2 tests, plus the 11 Dec quality fix)
- Each part opens on a CCTV frame with the white car already in shot, with the OSD, timestamp and REC showing. Never open on a phone screen, receipt or monitor-in-monitor. Those beats can come after 5 s, as footage.
- "Part N" stays off the video and off caption line 1. It goes on the cover and on caption line 3.
- Render with `--quality hq`: 60 fps, full 1080×1920, light grain at 30 Hz. See *Quality spec* in `ops/playbook.md`.
- Motion is smooth by default: pans and zooms ease in and out, and the car glides. Frame-step, rewind and glitch effects are saved for one story beat per part, not used on every cut. Cuts get at most a 2-frame flash.

## Production notes
- **New sets:** the forecourt canopy and four dispensers with canvas-texture meters, the cash booth interior (window, CCTV monitor, receipt printer), the highway with trees and passing truck headlights, and the white hatchback (boxes, with a lit plate and a dark windscreen).
- **New sounds, all synthesised:** a passing truck with Doppler, the canopy tube-light hum, the dispenser meter's tick and beep, the receipt printer, crickets, and the car idling. No real brand jingles.
- **No real fuel brand** anywhere: the canopy is a plain colour with a made-up name, "HIGHWAY 7 FUELS".
- **Production rhythm:** build the sets and Part 1 first, show the owner, then render Parts 2 to 5 as a batch.

## Schedule
- Sun 13 Dec: a standalone Case File (35 to 40 s), which can tease the white car.
- Mon 14 to Fri 18 Dec: Parts 1 to 5.
- Sat 19 Dec: the full cut. At 60 fps and HQ bitrate, a 3-minute cut is far over GitHub's 100 MB file limit. Either host full cuts as a GitHub release asset, or encode the full cut separately at 30 fps and about 4 Mbps. Decide before 19 Dec.

## Production status
- 2026-12-29: Owner approved Part 1 ("Pump it") and asked for Parts 2, 3 and 4 to be rendered. `post_pending_approval` renamed to `post`; Part 1 queued for 29 Dec 21:00 IST. Parts 2-4 to follow on 30 Dec, 31 Dec and 1 Jan once rendered.
- 2026-12-27: Owner said go ahead. Set, car and Part 1 built (`pipeline/web/pump7.js`, `web/parts/p7_part1.js`, `parts/p7_part1.json`); reel `reels/p7-part01.mp4`, cover `covers/p7-part01.jpg`. Voice: `am_eric` (picked on pitch and pace, not by ear). **Part 1 is waiting for the owner's OK.** Its post copy is under `post_pending_approval`, so the nightly auto-fill skips it. Once approved, rename that key to `post` and queue it. Parts 2 to 5 are not rendered. New dates: Part 1 on the first night after approval, then one a night.
- Part 1 as built: first line "The car in lane four isn't there."; on tape the cliffhanger is the open driver's door right behind him. The dispenser stands on the driver's side (+z), so he has his back to the car. On-screen A/B card (`TXT.ab`, `TM.ab0`) replaces the follow card.
- 2026-12-11: Bible written. The `--quality hq` render profile was added to the pipeline and tested on a Platform 9 Part 4 segment. Nothing is rendered yet.
