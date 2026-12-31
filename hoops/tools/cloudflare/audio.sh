#!/bin/bash
# Uploads changed recordings: tools/cloudflare/audio.sh <number> vm vd me0 ... Run it BEFORE deploy.sh, with the number raised to match "mp3?<number>" in js/voice.js and js/speak.js.
# Needs CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN and KV_ID. Each file is stored twice: under the number for the game, and under its plain name for fetch-audio.sh.
set -e; cd "$(dirname "$0")/../.."; V=$1; shift; [[ $V =~ ^[0-9]+$ ]] || { echo "first argument is the number"; exit 1; }
B=https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/storage/kv/namespaces/$KV_ID/values; export B V CLOUDFLARE_API_TOKEN
for f in "$@"; do echo "$f.mp3%40$V $f"; echo "$f.mp3 $f"; done | xargs -P 4 -L 1 bash -c 'curl -sf -o /dev/null -X PUT "$B/$0" -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/octet-stream" --data-binary "@audio/$1.mp3" && echo "ok $0" || { echo "FAILED $0"; exit 1; }'
