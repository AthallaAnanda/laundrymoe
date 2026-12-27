#!/usr/bin/env bash
# Isolated restore drill verifying backup integrity before pilot and monthly thereafter (T17).
set -euo pipefail

DUMP_FILE="${1:?Usage: restore-drill.sh /path/to/laundrymoe-*.dump}"
CONTAINER="lmoe-restore-drill-$$"

cleanup() {
  docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
}
trap cleanup EXIT

sha256sum -c "${DUMP_FILE}.sha256"
docker run -d --name "$CONTAINER" -e POSTGRES_PASSWORD=drill postgis/postgis:16-3.4-alpine >/dev/null

for _ in $(seq 1 60); do
  if docker exec "$CONTAINER" pg_isready -h 127.0.0.1 -U postgres -d postgres >/dev/null 2>&1 \
    && docker exec "$CONTAINER" psql -h 127.0.0.1 -U postgres -d postgres -tAc "SELECT 1;" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

docker exec "$CONTAINER" psql -h 127.0.0.1 -U postgres -d postgres -c "CREATE DATABASE drill TEMPLATE template0;" >/dev/null
docker exec -i "$CONTAINER" pg_restore -h 127.0.0.1 -U postgres -d drill --no-owner --no-privileges --exit-on-error < "$DUMP_FILE"
TABLE_COUNT=$(docker exec "$CONTAINER" psql -h 127.0.0.1 -U postgres -d drill -tA -c "SELECT count(*) FROM pg_tables WHERE schemaname = 'public';")
PERM_COUNT=$(docker exec "$CONTAINER" psql -h 127.0.0.1 -U postgres -d drill -tA -c "SELECT count(*) FROM permissions;")
echo "Restore drill PASSED: ${TABLE_COUNT} tables, ${PERM_COUNT} permissions verified."
