#!/bin/sh
# Runs inside the "backup" container (docker-compose.prod.yml): a copy of the
# database now, then once a day. Keeps the 14 newest files in /backups.
set -e

while true; do
  FILE="/backups/training-$(date -u +%Y-%m-%d-%H%M).sql.gz"
  if pg_dump --no-owner | gzip > "$FILE.tmp"; then
    mv "$FILE.tmp" "$FILE"
    echo "Backup saved: $(basename "$FILE")"
  else
    rm -f "$FILE.tmp"
    echo "Backup FAILED, trying again tomorrow"
  fi
  ls -1t /backups/training-*.sql.gz 2>/dev/null | tail -n +15 | xargs -r rm -f
  sleep 86400
done
