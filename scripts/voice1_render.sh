#!/usr/bin/env bash
# One command from the recording to the finished episode:
#   bash scripts/voice1_render.sh /path/to/recording.m4a
# Reads the silence map, writes the per-paragraph timings, cuts the scenes to
# them and renders the mp4 with the recording as the soundtrack.
set -euo pipefail
cd "$(dirname "$0")/.."
AUDIO="${1:?usage: bash scripts/voice1_render.sh /path/to/recording.m4a}"
python3 scripts/voice1_prep.py "$AUDIO" --write
npx remotion render src/index.ts VoiceFull out/voice1.mp4 \
  --image-format=jpeg --jpeg-quality=88 \
  --browser-executable=/usr/bin/google-chrome --concurrency=2
echo "wrote out/voice1.mp4"
