#!/usr/bin/env bash
# Cópia de segurança: base de dados (pg_dump, formato custom) + uploads privados. Opcional: encriptação com BACKUP_PASSPHRASE.
set -euo pipefail
: "${DATABASE_URL:?defina DATABASE_URL}"
OUT="${BACKUP_DIR:-./backups}/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$OUT"
pg_dump --format=custom --no-owner "$DATABASE_URL" -f "$OUT/db.dump"
tar -czf "$OUT/uploads.tgz" -C "${STORAGE_DIR:-./storage}" uploads 2>/dev/null || tar -czf "$OUT/uploads.tgz" --files-from /dev/null
if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  for f in "$OUT"/*; do openssl enc -aes-256-cbc -pbkdf2 -salt -in "$f" -out "$f.enc" -pass env:BACKUP_PASSPHRASE && rm "$f"; done
fi
sha256sum "$OUT"/* > "$OUT/SHA256SUMS"
echo "backup: $OUT"
