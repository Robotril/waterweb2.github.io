#!/bin/bash
# Packs the page files with the Worker and puts them live. Needs CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN KV_ID (the AUDIO namespace) and D1_ID (the blacktop-saves database).
# CMD="versions upload" puts it on a private preview address first, without touching the live game.
# The players (data/) travel with the Worker too, already compressed.
# Recordings go to KV separately (tools/cloudflare/audio.sh), under a new number when they change: the edge and browsers keep a copy for a day.
set -e; H=$(cd "$(dirname "$0")/../.." && pwd); D=$(mktemp -d); trap 'rm -rf "$D"' EXIT; mkdir -p "$D/src/p"; cp "$H/tools/cloudflare/worker.js" "$H/tools/cloudflare/saves.js" "$D/src/"
cd "$H"; n=0; m=""; : > "$D/src/files.js"; for f in index.html lab.html *.css js/*.js; do cp "$f" "$D/src/p/$n.txt"; echo "import f$n from './p/$n.txt';" >> "$D/src/files.js"; m="$m '/$f': f$n,"; n=$((n+1)); done; x=""; b=0; for f in data/*; do case "$f" in *.webp) cp "$f" "$D/src/p/b$b.bin"; z=0;; *) gzip -9nc "$f" > "$D/src/p/b$b.bin"; z=1;; esac; echo "import b$b from './p/b$b.bin';" >> "$D/src/files.js"; x="$x '/$f': [b$b, $z],"; b=$((b+1)); done; echo "export const X = {$x };" >> "$D/src/files.js"; echo "export const F = {$m };" >> "$D/src/files.js"; echo "$n page files, $b data files"
cat > "$D/wrangler.json" <<J
{ "name": "blacktop-dynasty", "main": "src/worker.js", "compatibility_date": "2026-12-01", "workers_dev": true, "rules": [{ "type": "Text", "globs": ["**/*.txt"] }, { "type": "Data", "globs": ["**/*.bin"] }], "ai": { "binding": "AI" }, "kv_namespaces": [{ "binding": "AUDIO", "id": "$KV_ID" }], "d1_databases": [{ "binding": "DB", "database_name": "blacktop-saves", "database_id": "$D1_ID" }], "version_metadata": { "binding": "V" } }
J
cd "$D"; WRANGLER_SEND_METRICS=false CI=1 npx -y wrangler@4 ${CMD:-deploy} "$@"
