#!/usr/bin/env bash
# Ensaio de restauro: restaura o último backup numa base temporária e compara contagens com a base de origem.
set -euo pipefail
: "${DATABASE_URL:?defina DATABASE_URL}"
LAST=$(ls -d "${BACKUP_DIR:-./backups}"/*/ | sort | tail -1)
TMPDB="fixe_restore_test_$(date +%s)"
ADMIN_URL="${RESTORE_ADMIN_URL:-$DATABASE_URL}"
psql "$ADMIN_URL" -qc "CREATE DATABASE $TMPDB"
TURL="${DATABASE_URL%/*}/$TMPDB"
DUMP="$LAST/db.dump"; [ -f "$DUMP" ] || { openssl enc -d -aes-256-cbc -pbkdf2 -in "$DUMP.enc" -out /tmp/db.dump -pass env:BACKUP_PASSPHRASE; DUMP=/tmp/db.dump; }
START=$(date +%s); pg_restore --no-owner -d "$TURL" "$DUMP"; END=$(date +%s)
ok=1
for t in users enrolments payments activity_progress attempts lesson_progress attendance audit_log; do
  a=$(psql "$DATABASE_URL" -tAc "select count(*) from $t"); b=$(psql "$TURL" -tAc "select count(*) from $t")
  printf '%-18s origem=%-6s restaurado=%-6s %s\n' "$t" "$a" "$b" "$([ "$a" = "$b" ] && echo OK || echo DIFERENTE)"; [ "$a" = "$b" ] || ok=0
done
psql "$ADMIN_URL" -qc "DROP DATABASE $TMPDB"
echo "restauro em $((END-START)) s · backup: $LAST · resultado: $([ $ok = 1 ] && echo SUCESSO || echo FALHA)"
[ $ok = 1 ]
