#!/usr/bin/env bash
# Dựng lại video quảng cáo: âm thanh → khung hình → MP4.
# Cần: python3 + numpy, node 22 + playwright (chromium), ffmpeg (libx264, aac).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
python3 audio.py out/music.wav
rm -rf out/frames
node render.mjs --out out/frames
ffmpeg -y -hide_banner -loglevel error \
  -framerate 30 -i out/frames/%05d.png -i out/music.wav \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -profile:v high \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest \
  out/love-story-promo-9x16.mp4
ffmpeg -y -hide_banner -loglevel error -ss 57.5 -i out/love-story-promo-9x16.mp4 -frames:v 1 out/cover.png
echo "Xong: out/love-story-promo-9x16.mp4"
