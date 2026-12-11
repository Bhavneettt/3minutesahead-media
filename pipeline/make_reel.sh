#!/usr/bin/env bash
# make_reel.sh <id> <name>   e.g. make_reel.sh p9_part1 p9-part01
# Keeps the frame rate of build/<id>/video.mp4 (60 fps for --quality hq renders, 30 for legacy).
# HQ encode (from 11 Dec 2026, owner: "keep the quality high"): CRF 17, up to 14 Mbps. Instagram re-encodes every upload,
# so a cleaner, higher-bitrate source survives better. A 45 s part stays ~80 MB, under GitHub's 100 MB file limit.
set -euo pipefail
cd "$(dirname "$0")"
B=build/$1
FPS=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of default=nw=1:nk=1 $B/video.mp4)
ffmpeg -v error -y -i $B/video.mp4 -i $B/mix.wav -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 17 -maxrate 14M -bufsize 28M -profile:v high -level:v 4.2 -pix_fmt yuv420p -r "$FPS" \
  -x264-params "keyint=120:min-keyint=30" \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart \
  ../reels/$2.mp4
ls -1 $B/cover_*.jpg >/dev/null 2>&1 && cp "$(ls -1 $B/cover_*.jpg | tail -1)" ../covers/$2.jpg
ffprobe -v error -show_entries format=duration,size:stream=r_frame_rate,bit_rate -of compact ../reels/$2.mp4
