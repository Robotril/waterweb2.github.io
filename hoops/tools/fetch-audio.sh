#!/bin/bash
# The voice and crowd recordings are not in git (20 MB). This pulls the live ones into audio/.
cd "$(dirname "$0")/.." && mkdir -p audio && B=${1:-https://blacktop-dynasty.potcake.workers.dev}
for n in $(cat tools/audio.txt); do curl -sf -o "audio/$n.mp3" "$B/audio/$n.mp3" || echo "missing $n"; done
