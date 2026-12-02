#!/usr/bin/env bash
# Browser tests against the LOCAL TEST SERVER (see tests/harness/emulator.mjs), not Supabase Cloud.
set -euo pipefail
cd "$(dirname "$0")/../.."
bash tests/harness/pg.sh
VITE_SUPABASE_URL=http://127.0.0.1:54331 VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_local_test \
  npx vite build --outDir dist-e2e --logLevel warn
node tests/e2e/app.e2e.mjs
