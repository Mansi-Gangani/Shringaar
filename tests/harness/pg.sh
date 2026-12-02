#!/usr/bin/env bash
# Starts a throwaway local Postgres cluster and loads the stub + real migrations + seed-free DB.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BIN="${PG_BIN:-$(dirname "$(command -v pg_ctl || echo /usr/lib/postgresql/16/bin/pg_ctl)")}"
export PGDATA_DIR="${PGDATA_DIR:-/tmp/shringaar-pg}" PGPORT="${PGPORT:-54329}"
AS=(); if [ "$(id -u)" = 0 ]; then AS=(runuser -u postgres --); fi
if ! "${AS[@]}" "$BIN/pg_ctl" -D "$PGDATA_DIR" status >/dev/null 2>&1; then
  rm -rf "$PGDATA_DIR"; mkdir -p "$PGDATA_DIR"
  if [ "$(id -u)" = 0 ]; then chown postgres "$PGDATA_DIR"; fi
  "${AS[@]}" "$BIN/initdb" -D "$PGDATA_DIR" -U postgres --auth=trust >/dev/null
  "${AS[@]}" "$BIN/pg_ctl" -D "$PGDATA_DIR" -o "-p $PGPORT -k /tmp" -l "$PGDATA_DIR/server.log" -w start >/dev/null
fi
PSQL=(psql -h /tmp -p "$PGPORT" -U postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -c "drop database if exists shringaar_test with (force)" -c "create database shringaar_test"
for f in "$ROOT/tests/harness/supabase-stub.sql" "$ROOT"/supabase/migrations/*.sql; do
  "${PSQL[@]}" -d shringaar_test -f "$f"
done
echo "Database ready (port $PGPORT)"
