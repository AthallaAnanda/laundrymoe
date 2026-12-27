#!/usr/bin/env bash
# Creates a consistent PostgreSQL dump and uploads it to offsite Cloudflare R2 (via rclone).
set -euo pipefail

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUT_DIR=${BACKUP_LOCAL_DIR:-/var/backups/laundrymoe}
R2_REMOTE=${R2_BACKUP_REMOTE:-r2:laundrymoe-backups}
COMPOSE_FILE=${COMPOSE_FILE:-deploy/docker-compose.yml}

mkdir -p "$OUT_DIR"
DUMP_PATH="$OUT_DIR/laundrymoe-${STAMP}.dump"

docker compose -f "$COMPOSE_FILE" exec -T postgres \
  pg_dump -U "${POSTGRES_USER:-laundrymoe}" -d "${POSTGRES_DB:-laundrymoe}" -Fc --no-owner > "$DUMP_PATH"

sha256sum "$DUMP_PATH" > "${DUMP_PATH}.sha256"

if command -v rclone >/dev/null 2>&1; then
  rclone copy "$DUMP_PATH" "${R2_REMOTE}/pg/"
  rclone copy "${DUMP_PATH}.sha256" "${R2_REMOTE}/pg/"
  echo "Backup uploaded: ${DUMP_PATH}"
else
  echo "Backup written locally (install rclone for R2 offsite copy): ${DUMP_PATH}"
fi

# Retain 14 days of local dumps
find "$OUT_DIR" -type f -name 'laundrymoe-*.dump*' -mtime +14 -delete
