#!/usr/bin/env bash
set -euo pipefail

# Script backup harian database PostgreSQL + folder /data/uploads untuk NAS
BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

echo "[backup] Memulai backup database PostgreSQL..."
docker compose exec -T postgres pg_dump -U "${POSTGRES_USER:-postgres}" "${POSTGRES_DB:-all_interior_ops}" > "$BACKUP_DIR/db_${TIMESTAMP}.sql"

echo "[backup] Mengarsipkan /data/uploads dari container..."
docker compose exec -T app tar -czf - -C /data uploads > "$BACKUP_DIR/uploads_${TIMESTAMP}.tar.gz"

echo "[backup] Selesai: $BACKUP_DIR/db_${TIMESTAMP}.sql & uploads_${TIMESTAMP}.tar.gz"
