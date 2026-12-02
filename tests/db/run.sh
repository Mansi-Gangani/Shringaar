#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
bash tests/harness/pg.sh
psql -h /tmp -p "${PGPORT:-54329}" -U postgres -d shringaar_test -v ON_ERROR_STOP=1 -q -f tests/db/rls.test.sql
