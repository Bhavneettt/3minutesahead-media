#!/usr/bin/env bash
# make_reel.sh <id> <name>   e.g. make_reel.sh p9_part1 p9-part01
set -euo pipefail
cd "$(dirname "$0")"
B=build/$1
ffmpeg -v error -y -i $B/video.mp4 -i $B/mix.wav -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 21 -maxrate 9M -bufsize 18M -profile:v high -pix_fmt yuv420p -r 30 \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart \
  ../reels/$2.mp4
ls -1 $B/cover_*.jpg >/dev/null 2>&1 && cp "$(ls -1 $B/cover_*.jpg | tail -1)" ../covers/$2.jpg
ffprobe -v error -show_entries format=duration,size -of compact ../reels/$2.mp4
