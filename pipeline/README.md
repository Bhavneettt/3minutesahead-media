# Reel pipeline (Platform 9 onwards)

Everything that turns a script into a finished 1080x1920 reel. Rebuilt on 5 Dec 2026 because the Camera Three renderer was never saved in this repo.

## One-time setup (any Linux box with Node 20+, Python 3.11+, ffmpeg, Playwright's Chromium)
```
cd pipeline
npm install                      # three.js + fonts (see package.json)
pip install kokoro-onnx soundfile scipy numpy
mkdir -p models && cd models
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
```

## Making a part
1. Write `parts/<id>.json`: voice, speed, and lines (`say` is what the voice reads, `show` is what the captions print).
2. `python3 tts.py parts/<id>.json` -> `build/<id>/voice.wav` + `timing.json` (line and word timings).
3. Shots live in `web/main.js` (`buildTimeline` + `frame`), keyed to the line timings. Sets: `web/platform.js` (platform, train, stairs, gate, clock, board, Meera, narrator), `web/sets.js` (control room, logbook, timetable, concourse). Characters and helpers: `web/lib.js`.
4. Check stills: `node render.js <id> --stills 0.5,6,12` -> `build/<id>/stills/`.
5. Render: `node render.js <id>` -> `build/<id>/video.mp4` (silent) + `cues.json` (sound cues). Default is `--quality hq` (60 fps, full-res, light grain; ~0.6-0.85 s per frame on 2 cores, so ~25 min for a 40 s part). `--quality legacy` = the old 30 fps look (~0.3 s per frame). See *Quality spec* in `ops/playbook.md`.
6. Sound: `python3 sfx.py <id>` -> `build/<id>/mix.wav`. All sounds are synthesised in code (no samples, no real metro chimes); beds duck under the voice.
7. Final: see `make_reel.sh <id> <reel name>`: muxes, normalises to -14 LUFS, caps the bitrate so the file stays far under GitHub's 100 MB limit, and copies the reel + cover into `reels/` and `covers/`.
8. Cover: `node render.js <id> --cover 6.4` -> `build/<id>/cover_6.40.jpg`.

`node render.js` needs Playwright: run with `NODE_PATH=$(npm root -g)` if it is installed globally.

## Look and motion rules (from the week-1 report)
- Frame 0 moves: static burst, the train already in the tunnel, first caption at 0.03 s.
- Second anomaly by 6-8 s (Part 1: camera eight shows an empty platform).
- No "PART X" header for the first 3 s; it stays on the cover.
- Share card at the cliffhanger, share prompt as caption line 2.
- Every shot moves: PTZ pans and zooms, the train, walking figures, rewind and frame-step, flicker, dust.
