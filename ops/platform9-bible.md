# Platform 9: series bible and five-part outline

Series 2 on @3minutes.ahead. Same CCTV world as Camera Three, a new place and a new rule, five parts, one each night at 9 PM IST.

## Premise
A night-shift CCTV operator at a metro station watches a train arrive at Platform 9 at 3:03 AM. The last train left at 11:40. The timetable has never had a 3:03.

## Narrator
A man in his thirties on the station's control-room night shift. He is precise, keeps a logbook, and speaks in timestamps. He is not the Camera Three narrator: a new voice (Kokoro `am_michael` or `bm_george`, tested before rendering).

## Setting anchor
- An underground island platform with yellow tactile strips, columns, a platform clock, and a tunnel mouth at each end.
- The control room: a wall of monitors and a red logbook.

## Prop anchor
The train's front destination board. It is blank until Part 4, when it shows the narrator's home station.

## Rules of the weirdness
1. The 3:03 only appears on camera. On the platform in person, there is nothing.
2. Every night it stays one second longer than the night before.
3. Its doors open for whoever is standing closest to the yellow line.

## Secret (revealed in Part 5)
The train collects the people the station's cameras have recorded most. The narrator has been on more footage than anyone in the building.

## Universe tie-in
In Part 3, a figure in a muted yellow raincoat is sitting in the last carriage for one frame. It's never mentioned in the narration. Viewers will find it.

## Outline

| Part | Hook formula | Beat | Cliffhanger |
|---|---|---|---|
| 1 | Number | "The last train leaves at 11:40. At 3:03, camera nine showed another one arrive." He checks the timetable and the platform in person, and finds nothing there. | On the replay, the train's doors open, and someone on the platform steps in: a station cleaner who is supposed to be upstairs. |
| 2 | Broken rule | Rule: never go down to the platforms after the gates close. He goes down to find the cleaner. The platform is empty and the clock reads 3:02. | The clock ticks to 3:03 and the tunnel lights come on, one at a time, towards him. |
| 3 | Quiet escalation | Nothing arrives while he's there in person, but the cameras record it, and it stayed one second longer than last night. He finds the cleaner's ID card on the yellow line. | Back on the monitors, the last carriage's window shows the cleaner sitting inside, looking up at camera nine. (The yellow raincoat is sitting two seats behind, unmentioned.) |
| 4 | Found object | His own staff card is missing from his lanyard. The logbook has an entry for tomorrow in his handwriting. | The 3:03's destination board lights up for the first time with the name of his home station. |
| 5 | Countdown | Reveal: the train takes whoever the cameras have filmed most, which is him. He spends the night switching every camera off, one by one. | Camera nine is the only one he can't turn off. It shows him standing on the yellow line at 3:03, and he's in the control room. |

**Season sting for the end card:** "WHO'S ON THE YELLOW LINE?|FOLLOW FOR WHAT'S NEXT"

## Production notes
- **New sets for the renderer:** an island platform (columns, track bed as a lowered floor, tactile-strip textures, tunnel mouths as dark boxes), a train (boxes with lit window bands and a destination board), and a control room (reuse the monitor wall from scene 3).
- **New sounds:** a distant train rumble growing, door-chime tones (original, not any real metro's chime), tunnel wind, and the platform clock tick.
- **Reuse:** OSD overlays (CAM 09 PLATFORM 9), the pipeline, captions, sound mixing and the posting flow are all unchanged.
- **Production rhythm:** build sets and Part 1 first, show you, then render Parts 2–5 as a batch, so a whole series is ready before Part 1 goes live.

## Production status
- 2026-12-09: Series complete. Parts 4 and 5 rendered (`reels/p9-part04.mp4` 41 s, `reels/p9-part05.mp4` 39 s; covers in `covers/`; post copy in `pipeline/parts/p9_part4.json` / `p9_part5.json`). Full cut `reels/p9-full-cut.mp4` (2:57, 78 MB, `pipeline/make_fullcut.py`): Parts 1-5 without the Part 1-4 share/end cards, minus three repeat shots (P1 timetable, P3 24 s/25 s comparison, P4 "So I checked the cameras"). Cover `covers/p9-full-cut.jpg` (`pipeline/parts/p9_full.json`, `web/parts/p9_full.js`). Queued: Part 4 on 10 Dec, Part 5 on 11 Dec, full cut on 12 Dec. Engine additions: projected tracking tags (`out.tags`, `ctx.scr`), `Human.card`, the control room exports `narr`/`chair`, new sound `train_depart`. Nothing is rendered for 13 Dec onwards (Sunday Case File, next series).
- 2026-12-07: Part 1 posted (21:17 IST; Instagram processing stalled). Part 2 queued for 8 Dec. Part 3 rendered: `reels/p9-part03.mp4`, `covers/p9-part03.jpg`; post copy in `pipeline/parts/p9_part3.json`. Engine: `TXT.premise` draws the week-2 premise strip for the first 3 s (used from Part 3 on). Owner on 7 Dec: "We don't need any empty days. Post everyday" and "Keep the quality high".
- 2026-12-06: Part 2 rendered: `reels/p9-part02.mp4`, `covers/p9-part02.jpg`; post copy in `pipeline/parts/p9_part2.json`. Shots per part now live in `pipeline/web/parts/<id>.js`. Still nothing queued.
- 2026-12-05: Pipeline rebuilt in `pipeline/` (see its README). Part 1 rendered: `reels/p9-part01.mp4` (48s), `covers/p9-part01.jpg`. Waiting for the owner's OK on Part 1 before rendering Parts 2–5 and queueing the series. Draft caption, first comment and hashtags are in `pipeline/parts/p9_part1.json`. Nothing is queued in `ops/schedule.json` yet.

## Continuity ledger after Part 1
- Hook formula used: Number ("The last train leaves Platform 9 at 11:40. At 3:03…").
- CAM 09 (the -x end, over the yellow line) showed the train arrive from the far tunnel: tunnel lights switched on one by one, it stopped at 03:03:03 with its front well short of the stairs. Destination board blank. The platform indicator board kept scrolling "SERVICE ENDED - LAST TRAIN DEPARTED 23:40".
- CAM 08, covering the same platform from the other end, showed it empty at the same time.
- He logged it in the red night log: "03:04 CAM 09 - UNSCHEDULED TRAIN ??". An earlier entry on the same page: "02:45 CLEANING - CONCOURSE (MEERA)".
- Platform timetable: last train 23:40, "NO SERVICE 23:40 – 05:30".
- He went down the stairs to the platform gate (a roller lattice at the bottom of the stairs, "NO ENTRY - PLATFORM CLOSED") and looked through without opening it, so Part 2's broken rule still holds. There was no train and the tunnel was dark. The platform clock read about 03:09.
- Playback: the doors opened at 03:03:20. Meera, the night cleaner (hi-vis vest, "CLEANING" on the back, hair in a bun), walked out from behind a column to the yellow line, paused, and stepped in. She never looked at the camera; save that for Part 3.
- Live CAM 02 (concourse) at 03:10: her yellow mop bucket and a wet-floor sign, but no Meera. The mop fell over by itself and the light above it flickered out.
- End card: "WHERE DID MEERA GO? / FOLLOW FOR PART 2".

## Continuity ledger after Part 2
- Hook formula used: Broken rule ("There's one rule on night shift. Never go down to the platforms after the gates close.").
- Same night. At 03:12:40 (cameras and his watch) he rolled up the gate at the bottom of the stairs and walked onto Platform 9 towards the far (+x) tunnel, the one the 3:03 came out of.
- Both platform boards (one at each end) glitched at about 03:12:47 and changed from "SERVICE ENDED" to a blinking "NEXT TRAIN 03:03". The board clocks still read 03:12.
- He stopped on the yellow line about two-thirds of the way down and called "Meera?". The echo came back from the tunnel twice, the second one slightly lower.
- The platform clock read 03:02:5x while his watch (digital, "SAT", 03:13) was right. He watched the second hand climb, and the clock jumped to 03:03.
- At 03:03 on the platform clock, the tunnel lights came on one at a time from deep in the tunnel towards the mouth. He backed away along the yellow line, and the platform's own lights flickered and went out.
- No CCTV angle showed the platform at the clock's 3:03. What the cameras recorded while he was down there is Part 3's reveal.
- End card: "WOULD YOU HAVE RUN? / FOLLOW FOR PART 3".

## Continuity ledger after Part 3
- Hook formula used: Quiet escalation ("Camera nine filmed a train stopping right next to me. I was standing there. I never saw it."). Opens on CAM 09 (REC, 03:13:18) with the train already standing at the platform; premise strip for the first 3 s.
- Same night. CAM 09 recorded the 3:03 standing at Platform 9 at 03:13 (the platform clock's 3:03) with him on the yellow line beside car 2's middle door (x 24.3), facing the far tunnel, not reacting. Platform tubes dim. That makes two arrivals tonight: 03:03 (Part 1, Meera boarded the front car) and 03:13 (this one).
- In person: the lights stuttered back on; no train, dark tunnel. Meera's staff card lay on the yellow line a step ahead of him: "METRO RAIL - STAFF / MEERA S. / HOUSEKEEPING / NIGHT SHIFT / ID 0417".
- Playback (control room, CAM 01 at 03:26): the doors opened right in front of him (rule 3: closest to the yellow line). He never turned.
- Last night's recording (06 DEC, 03:03): the train was there too, platform lit and empty, "STOPPED 00:24" before it left. Tonight's: "STOPPED 00:25 +1s" (rule 2).
- Zoom on the last carriage (frame-stepping a paused frame, ~30x): Meera standing in the middle doorway (changed from the outline's "sitting at a window": CAM 09 sees the side windows edge-on, so only someone in a doorway reads). Her head turns and tilts up to the lens in steps while the frame is paused; IR eye-shine when she looks in. Reticle tag: "ID: MEERA S. - 0417".
- The yellow raincoat stands in the next doorway of the same carriage for exactly one frame (frame-step flash at about 31.1 s), unmentioned.
- His staff card is still on his lanyard at the end of Part 3 (Part 4 opens with it missing).
- End card: "WHO ELSE / IS ON BOARD? / FOLLOW FOR PART 4".

## Continuity ledger after Part 4
- Hook formula used: Found object ("I came back up from Platform 9 with Meera's staff card. Mine was gone."). Opens on CAM 01 live, 03:31, with the badge tracker's red tag "OPERATOR 0212 ID: --" and a "STAFF ID NOT DETECTED" bar; premise strip for the first 3 s.
- His staff ID is 0212. The CCTV system tags staff badges on screen (green = detected).
- Insert: his lanyard clip (blue "METRO RAIL" ribbon, black bulldog clip) is shut on nothing.
- CAM 11 playback (03:12:40): the card is on him as he ducks under the gate. CAM 09 playback (03:13): still on him as the doors open; when they close, his tag reads NOT DETECTED and an "ID 0212" tag sits in car 2's middle doorway.
- The red night log, page "PLATFORMS 7-10 · 07 DEC": his 03:04 entry, his unfinished "03:31 MY ID CARD - MISS...", and lower down, in the same hand and red pen: "- 08 DEC - / 03:03 PF 9 - I GOT ON."
- CAM 09 playback of the departure: the train pulls away towards CAM 09 and its destination board lights up for the first time, amber dot matrix: SHANTI NAGAR (his home station). The train passes under the camera: NO SIGNAL.
- End card: "IT KNOWS / HIS STOP / FOLLOW FOR PART 5".

## Continuity ledger after Part 5 (finale)
- Hook formula used: Countdown ("I had twenty minutes to switch off every camera in this station."). Next night, 08 DEC, CAM 01 live at 02:43 with a "03:03 IN 20:00" bar; his tag reads "ID 0212 219 h MOST RECORDED".
- The face log (MOST RECORDED, LAST 30 DAYS): last week #1 MEERA S. 0417 (212 h), #2 OPERATOR 0212. Tonight they swap: he is #1 (219 h); Meera reads "NO RECORD SINCE 07 DEC 03:03". Also listed: R. KHANNA (security), A. DAS (ticketing), P. IYER (maintenance).
- Reveal (the bible's secret): the train takes whoever the cameras know best. Callback: CAM 09 playback of Meera stepping in, tagged "#1 MOST RECORDED".
- 02:55: he switches off eleven of twelve cameras (CAM 02, 11, 08 by name, then the rest; CAM 01, which films him, goes last: NO SIGNAL). CAM 09: "CANNOT DISABLE".
- 03:03 (08 DEC), CAM 09 live: the train pulls in. Someone is standing on the yellow line at x 24.3 facing the train: him (tag "ID 0212 OPERATOR ✓"). The doors open in front of him. Enhanced zoom: he turns his head up into the lens in steps, IR eye-shine, and the tag changes to "ID 0212 LOC: CONTROL RM". Whether he got on is left open.
- End card (season sting): "WHO'S ON THE / YELLOW LINE? / FOLLOW FOR WHAT'S NEXT".
