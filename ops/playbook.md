# @3minutes.ahead posting playbook (researched 28 Nov 2026)

## How Instagram ranks Reels
- Instagram runs separate ranking systems for Feed, Stories, Explore and Reels. Reels are shown mostly to non-followers.
- Mosseri's three confirmed top signals are watch time, sends per reach (DM shares) and likes per reach. Several guides report sends weigh about 3–5x more than likes for non-follower reach.
- Total watch time and replays have replaced the old 3-second view. A short reel watched twice beats a long reel watched once.
- New reels get a cold-start test with a small mixed audience, and early watch time decides whether distribution expands.
- Original content is rewarded; reposting accounts are not recommended to non-followers.
- Reels over 3 minutes are not recommended to non-followers. Engagement peaks around 45–60 seconds.
- There is a hard 5-hashtag limit; keyword-rich captions matter for search.

## What that means for every reel we make
1. Frame 0 moves and works on mute: static burst, push-in, the first caption up at 0.03s, the first spoken word inside 0.5s.
2. Optimise for sends. Every caption gets one share prompt, e.g. "Send this to someone who works nights."
3. Keep parts 45–60s. Full cuts stay under 3:00.
4. Each first comment is a debatable question, which brings comments and return visits.
5. Test hooks with trial reels (non-followers first). Use genuinely different hooks, not just re-titled copies.
6. Recurring cameo (the yellow raincoat) gives viewers a reason to rewatch and comment.

## Timing: a hypothesis to test, not a fact
- Published studies disagree completely: 5 AM, midnight, 9 AM–12 PM, 2–5 PM IST, 7:30 PM IST, 8–10 PM IST.
- For India, two studies point to evenings: 7:30 PM IST on weekdays (Saturday 8:30 PM), and 8–10 PM IST for the highest Reels watch time.
- Our audience scrolls in bed, roughly 10 PM–2 AM. Posting at 9 PM gives the cold-start test an hour before that peak.
- Midweek (Tuesday–Thursday) tends to outperform; Saturday tends to underperform.
- Both skill packs say the same thing: the first two seconds matter far more than the hour, and only our own data counts.
- Test plan:
  - Hold 9 PM IST for 2 weeks.
  - Then run the same week's trial reels at 8 PM and 10:30 PM.
  - Switch only if a slot beats 9 PM on watch time and sends per reach by 20%+ across at least 3 posts.
  - Once there are ~100 followers, read Insights > Most active times and move to the follower peak.

## Weekly routine
- Posting approval (owner, 2026-12-01): no approval needed. The nightly task posts the queued reel automatically at 9 PM IST. To skip a day, the owner tells Claude in any chat, and that date's entry in ops/schedule.json gets a status other than "queued" (e.g. "hold - owner said don't post"). The task checks this again just before publishing.
- Monday to Friday: one part of the current series each night at 9 PM IST.
- Saturday: full cut of that series, under 3:00.
- Sunday: a standalone Case File, plus the weekly report (ig-audit method: outlier multiple, non-follower reach, sends per reach).
- Daily: a 20-minute engagement round in the app, by hand, before 9 PM (5 bigger horror accounts, 3 same-size peers). I draft comments; the user posts them.
- Daily story: a "tonight 9 PM" teaser frame. Stickers and polls can't be added through the API, so those are added by hand in the app if wanted.

## Quality spec (owner, 7 Dec: "Keep the quality high"; 11 Dec: reels look choppy on Instagram)
Every reel from Pump 7 onward:
- Render with `node render.js <id> --quality hq`: 60 fps, full 1080x1920 3D render (no 720p upscale), JPEG 0.97 frames, CRF 12 intermediate.
- Grain at 45% of the old strength, refreshed at 30 Hz, not every frame. On Platform 9 Part 4, about 57% of frame-to-frame change was grain, and that starves Instagram's re-encode.
- Final encode (`make_reel.sh`): H.264 High 4.2, CRF 17, max 14 Mbps, source frame rate kept, keyframe every 2 s.
- Motion: eased pans and zooms. Frame-step, rewind and glitch effects for one story beat per part only, and at most a 2-frame flash on cuts.
- Full cuts: don't drop to ~3.4 Mbps again. From Pump 7: encode separately at 30 fps, CRF 17, max 6 Mbps (`pipeline/make_fullcut_p7.py`), which keeps a ~2-minute cut under GitHub's 100 MB limit for the raw URL. Use a release asset only if a cut runs much longer.
- `--quality legacy` reproduces the Camera Three / Platform 9 look exactly, for re-renders only.

## Hashtags
Hashtags go in the first comment, never the caption, until a caption with `#` has been verified to display correctly through the Composio tool.
- 2026-11-28 (Part 1): first comment with a plain `#` (no %23 encoding) posted via INSTAGRAM_POST_IG_MEDIA_COMMENTS and read back intact, all 5 tags. Use plain `#` in comments. (The tool's description claims a 4-hashtag limit for comments, but 5 went through.)
- 2026-11-29 (Part 2): plain `#` again, all 5 tags read back intact. Confirmed: plain `#` works in comments.
- 2026-11-30 (Part 3): plain `#` again, all 5 tags read back intact.
- 2026-12-01 (Part 4): plain `#` again, all 5 tags read back intact. (Posted 21:15 IST, not 21:00, after a late approval; note this when comparing timing.)
- 2026-12-02 (Part 5): plain `#` again, all 5 tags read back intact. First automatic 21:00 IST post (no approval step).
- 2026-12-03 (Camera Three full cut): plain `#` again, all 5 tags read back intact. Note: the 2:38 / 67 MB full cut took ~11 min to reach FINISHED (parts take ~1–2 min), so create long-cut containers at least 15 min before 9 PM.
- 2026-12-07 (Platform 9 Part 1): plain `#` again, all 5 tags read back intact. Posted 21:17 IST, not 21:00: every container (including a known-good Camera Three file sent as a test) sat IN_PROGRESS for ~30 min, so it was Meta-side. Published the original 8.6 Mbps file; the 4.4 Mbps copy `reels/p9-part01-ig.mp4` was made as a fallback and not used. Note this when comparing timing.
- 2026-12-08 (Platform 9 Part 2): plain `#` again, all 5 tags read back intact. Container reached FINISHED in ~2 min; published 21:00:07 IST.
- 2026-12-09 (Platform 9 Part 3): plain `#` again, all 5 tags read back intact. Container created 20:45 IST, FINISHED in ~1 min; published 21:00:05 IST.
- 2026-12-10 (Platform 9 Part 4): plain `#` again, all 5 tags read back intact. Container created 20:45 IST, FINISHED in ~2 min; published 21:00:08 IST.
- 2026-12-11 (Platform 9 Part 5): plain `#` again, all 5 tags read back intact. Container created 20:46 IST, FINISHED in under 1 min; published 21:00:07 IST.
- 2026-12-12 (Platform 9 full cut): plain `#` again, all 5 tags read back intact. 2:57 / 78 MB full cut: container created 20:46 IST, FINISHED within ~4 min (much faster than Camera Three's ~11 min); published 21:00:05 IST.
- 2026-12-29 (Pump 7 Part 1): plain `#` again, all 5 tags read back intact. Container created 20:46 IST, FINISHED in ~2 min; published 21:00:06 IST. First post after a 16-day gap (cold account).
- 2026-12-30 (Pump 7 Part 2): plain `#` again, all 5 tags read back intact. Container created 20:46 IST, FINISHED in ~2 min; published 21:00:08 IST.
- 2026-12-31 (Pump 7 Part 3): plain `#` again, all 5 tags read back intact. Container created 20:46 IST, FINISHED in under 1 min; published 21:00:06 IST.
- 2027-01-01 (Pump 7 Part 4): plain `#` again, all 5 tags read back intact. Container created 20:46 IST, FINISHED in under 1 min; published 21:00:07 IST.

## Learnings log (the Sunday report appends here; newest first)
- 2026-12-27 (week 5 report, `ops/reports/2026-12-27.md`): **0 posts for the second week.** Pump 7 is still not rendered, so none of the tests ran. Followers 3 → 3 (none in 20 days). Daily reach 19–26 Dec: 0, 0, 1, 0, 1, 0, 0, 0; week totals 2 reached, 3 views, 0 interactions, 5 profile visits. Lifetime numbers barely moved (2,013 views, 1,584 summed reach, 2 sends, 4 saves, 1 viewer comment across 12 posts). The account has no carry-over: reach falls to ~0 within 48h of the last post. All-time best is still Camera Three Part 1 (1.55x, 2 saves, 41.0% skip); worst is Platform 9 Part 4 (65.1% skip, 4.2s watch). Timing test rule not met (no trial reels), so 9 PM IST holds. The three Pump 7 changes carry forward a second time; Part 1 will launch into a cold account, so also judge it against Camera Three Part 1:
  1. FRAME 0 IS THE CAR: the first 3s is CAM 02, 03 or 04 on the forecourt, the white car filling at least a third of the frame, something moving by 1.0s (meter, headlights, door). No booth interior, monitor grid or attendant-from-behind in the first 5s. Pass: 3s skip under 50% on 4 of 5 parts (P9: 1 of 5), and Part 1 at or below CT Part 1's 41.0%.
  2. FIRST LINE IS THE IMPOSSIBLE THING: 10 words or fewer, no setup, no names or objects from earlier parts; on-screen caption and caption line 1 match. Part 1: "Nobody gets out of the car in lane 4. It's not there." Part 2: "After 3, you don't leave the booth. I left." Pass: average watch 10s or more on 3 of 5 parts (P9: 0 of 5), and no part skips more than 5 points above Part 1.
  3. 25–30s PARTS ENDING ON AN ON-SCREEN CHOICE: by second 25 the cliffhanger lands with an A/B card ("A: GET IN · B: STAY IN THE BOOTH / COMMENT A OR B") and the send line ("send this to someone who drives at night"), replacing the "follow for Part N" end card. Full cut under 3:00. Pass: watch % of length 35% or more on 3 of 5 parts (P9 best 23.2%), and 3+ viewer comments in the week (P9: 0).
- 2026-12-20 (week 4 report, `ops/reports/2026-12-20.md`): **0 posts.** Pump 7 was never rendered, so the nightly task found nothing to post all week and none of last week's tests ran. Followers 3 → 3. Daily reach went 106 → 4 → 0 → 1 → 0 → 0 → 0 → 0 (12–19 Dec); the week's totals were 5 reached, 3 views, 0 interactions, 7 profile visits. Old reels earn almost nothing once posting stops (same as 5–6 Dec). All-time best is still Camera Three Part 1 (1.55x, 2 saves, 41.0% skip); worst is Platform 9 Part 4 (65.1% skip, 4.2s watch). Timing test rule not met (no trial reels), so 9 PM IST holds. The three Pump 7 changes carry forward unchanged, so they can still be judged against the Platform 9 baseline:
  1. FRAME 0 IS THE CAR: the first 3s is CAM 02, 03 or 04 on the forecourt, the white car filling at least a third of the frame, something moving by 1.0s (meter, headlights, door). No booth interior, monitor grid or attendant-from-behind in the first 5s (re-open Parts 4 and 5 on CAM 02 live). Pass: 3s skip under 50% on 4 of 5 parts (P9: 1 of 5).
  2. FIRST LINE IS THE IMPOSSIBLE THING: 10 words or fewer, no setup, no names or objects from earlier parts; on-screen caption and caption line 1 match. Part 1: "Nobody gets out of the car in lane 4. It's not there." Part 2: "After 3, you don't leave the booth. I left." Pass: average watch 10s or more on 3 of 5 parts (P9: 0 of 5), and no part skips more than 5 points above Part 1.
  3. 25–30s PARTS ENDING ON AN ON-SCREEN CHOICE: by second 25 the cliffhanger lands with an A/B card ("A: GET IN · B: STAY IN THE BOOTH / COMMENT A OR B") and the send line ("send this to someone who drives at night"), replacing the "follow for Part N" end card. Full cut under 3:00. Pass: watch % of length 35% or more on 3 of 5 parts (P9 best 23.2%), and 3+ viewer comments in the week (P9: 0).
- 2026-12-13 (week 3 report, `ops/reports/2026-12-13.md`): 6 Platform 9 posts, 814 views, 638 summed reach, 521 unique (517 non-followers). Followers 3 → 3 (16 profile visits, 0 follows). Viewer comments 0; sends 1; saves 1. Best: Part 2 (the only send and save, 0.90% each, 48.8% skip, Broken-rule hook, opens on the open gate as he walks down). Worst: Part 4 (65.1% skip, 4.3s average watch, opens on the control room, operator from behind; Found-object hook that needs Part 3). Every reel stalled at 91–129 reach (the first test pool) and daily reach sat flat at ~100. All of last week's three tests failed: every opener was CCTV, but skip median rose to 61.5% (CT 51.1%), because "CCTV" isn't the same as "the scary thing, big". Openers in the dangerous place with the anomaly in frame skipped 49–50%; control-room openers 60–65%; empty platform plus a setup line 63–73%. Average watch is capped at ~4–12s whatever the length, so end-of-reel send cards and comment questions go unseen. The 2-week 9 PM hold is done but no 8 PM / 10:30 PM trial reels have run, so the timing rule isn't met and 9 PM IST holds. Three changes to test this week (Pump 7):
  1. FRAME 0 IS THE CAR: the first 3s is CAM 02, 03 or 04 on the forecourt, with the white car filling at least a third of the frame and something moving by 1.0s (meter, headlights, door). No booth interior, monitor grid or attendant-from-behind in the first 5s (re-open Parts 4 and 5 on CAM 02 live). Pass: 3s skip under 50% on 4 of 5 parts (P9: 1 of 5).
  2. FIRST LINE IS THE IMPOSSIBLE THING: the first spoken line (and on-screen caption, and caption line 1) states the impossible thing in 10 words or fewer, with no setup line and no names or objects from earlier parts, e.g. "Nobody gets out of the car in lane 4. It's not there." Prefer the Broken-rule shape. Pass: average watch 10s or more on 3 of 5 parts (P9: 0 of 5, best 9.7s), and no part skips more than 5 points above Part 1.
  3. 25–30s PARTS ENDING ON AN ON-SCREEN CHOICE: parts run 25–30s, and by second 25 the cliffhanger lands with an on-screen A/B card ("A: GET IN · B: STAY IN THE BOOTH / COMMENT A OR B") plus the send line, replacing the "FOLLOW FOR PART N" end card. Full cut stays under 3:00. Pass: watch % of length 35% or more on 3 of 5 parts (P9 best 23.5%), and 3+ viewer comments in the week (P9: 0).
- 2026-12-06 (week 2 report, `ops/reports/2026-12-06.md`): 6 Camera Three posts, 1,171 views, 926 summed reach, 835 unique (100% non-followers). Followers 2 → 3. Best: Part 1 (1.30x, 2 saves, the only viewer comment, 41.1% skip). Worst: Part 4 (most views at 1.66x, but 73.7% skip, 6.5s average watch, no sends/saves/comments). It opened on a phone screen, not CCTV. Sends 1 in 926 reach. Openers showing a CCTV feed with the figure visible skipped 41–48%; static, car interior and phone screen skipped 52–74%. Reach drops to ~0 the day after posting stops. Last week's three tests weren't run (Camera Three was all rendered on 28 Nov), so they carry into Platform 9. Timing test rule not met, so 9 PM IST holds. Three changes to test this week (Platform 9):
  1. OPENING FRAME: the first 3s is always a CCTV frame (OSD, timestamp, REC) with the anomaly already visible. Never a phone screen, car interior, static or monitor-in-monitor; those beats come after second 5, as footage. Pass: 3s skip rate under 40% on at least 3 of 5 Platform 9 posts (median was 49.9%).
  2. STRANGER-PROOF PARTS: for the first 3s of Parts 2–5, an on-screen premise strip at the top, e.g. "THE 3:03 TRAIN ISN'T ON THE TIMETABLE". "Part N" stays off the video and out of caption line 1 (cover and caption line 3 only). Pass: Parts 2–5 each match or beat Part 1's watch % of length, and none skips above 50% (Camera Three slid from 18.6% to 10.9%).
  3. SENDS AND COMMENTS: a 1.5s on-screen card at the cliffhanger ("send this to someone who takes the last train"), and first comments as either/or picks ("…by choice, or something called her? A or B 👇"), not open questions. Pass: sends per reach of 1% or more on 2+ posts, and 5+ viewer comments in the week (was 1 send, 1 comment).
- 2026-11-29 (week 1 report, `ops/reports/2026-11-29.md`): Part 1 after 14h: 183 views, 152 reach, 6 likes, 1 viewer comment, 0 shares, 1 save, average watch 10.5s of 57.3s (18%), 3s skip rate 44.7%. Followers 0 → 2. Watch time and sends are the bottlenecks. Timing test rule not met, so 9 PM IST holds. Three changes to test this week:
  1. HOOK: put the impossible thing in frame 0. Show the feed timestamp (02:17) beside her watch (02:14), the figure filling a third of the frame, and on-screen text "this camera is 3 minutes ahead". No "PART X" label in the first 3s (keep it on the cover). Test it as a Part 1 re-cut trial reel and on the Sunday Case File. Pass: 3s skip rate under 35% and average watch 15s or more.
  2. SENDS: the share prompt becomes caption line 2 (straight after the hook), plus a 1.5s on-screen card at the cliffhanger beat: "send this to the friend who'd check the cameras". Pass: sends per reach of 1% or more on at least 2 posts this week (was 0%).
  3. LENGTH: new standalone pieces (Case Files, the next series) run 35–40s, with a second anomaly at 6–8s (timestamp jump, the figure moves, a sound cue) because viewers drop at about 10s. Pass: average watch of 40% of length or more (was 18%).
- 2026-11-28: Account launched. Baseline: 0 followers. Part 1 at 9 PM IST.
