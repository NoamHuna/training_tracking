#!/bin/bash
# Runs on the Mac, by itself (installed by deploy/setup-mac-backup.sh):
# copies the server's new backup files to a folder on the Mac. Files that were
# already copied are skipped, and the 90 newest are kept.
#   copy-backups.sh <user@server> <folder on the Mac>
set -uo pipefail
SERVER="$1"
FOLDER="$2"
KEEP=90
SSH_OPTIONS=(-o BatchMode=yes -o ConnectTimeout=20)

mkdir -p "$FOLDER" && chmod 700 "$FOLDER"
cd "$FOLDER" || exit 1
STATUS=0

if FILES="$(ssh "${SSH_OPTIONS[@]}" "$SERVER" 'ls -1 training_tracking/backups/')"; then
  # Only real backup names (not a file that is still being written).
  for FILE in $(printf '%s\n' "$FILES" | grep -E '^training-[0-9-]+\.sql\.gz$'); do
    [ -e "$FILE" ] && continue
    # Copied under another name first, so a copy that was cut is not taken for
    # a backup. An empty or broken file is not kept.
    if scp -q "${SSH_OPTIONS[@]}" "$SERVER:training_tracking/backups/$FILE" "$FILE.part" \
      && gzip -t < "$FILE.part" 2>/dev/null && [ "$(gunzip -c < "$FILE.part" | wc -c)" -gt 0 ]; then
      mv "$FILE.part" "$FILE"
      echo "$(date '+%Y-%m-%d %H:%M') Copied $FILE"
    else
      rm -f "$FILE.part"
      echo "$(date '+%Y-%m-%d %H:%M') FAILED to copy $FILE"
      STATUS=1
    fi
  done
else
  echo "$(date '+%Y-%m-%d %H:%M') Could not reach the server"
  STATUS=1
fi

# The names start with the date, so by name is also by time.
ls -1 | grep -E '^training-[0-9-]+\.sql\.gz$' | sort -r | tail -n +$((KEEP + 1)) | while read -r OLD; do rm -f "./$OLD"; done

# A notification on the Mac when no new backup was copied for 3 days.
if [ -z "$(find . -name 'training-*.sql.gz' -mtime -3)" ]; then
  echo "$(date '+%Y-%m-%d %H:%M') WARNING: no new backup for 3 days"
  osascript -e 'display notification "לא הגיע גיבוי חדש מהשרת כבר 3 ימים" with title "מעקב אימונים"' >/dev/null 2>&1 || true
fi
exit $STATUS
