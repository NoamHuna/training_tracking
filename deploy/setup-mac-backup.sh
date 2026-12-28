#!/bin/bash
# Run ONCE on the Mac (not on the server), in the project folder:
#   bash deploy/setup-mac-backup.sh ubuntu@<server-ip>
# From then on the Mac copies the server's backups by itself, every few hours
# while it is on, to the folder "training-backups" in your home folder.
# Running it again updates it. To stop it:
#   bash deploy/setup-mac-backup.sh --remove     (the copied backups stay)
set -euo pipefail
cd "$(dirname "$0")"

NAME="com.trainingtracking.copy-backups"
# Not in Documents: macOS does not let background jobs read it, and it is synced to iCloud.
APP="$HOME/Library/Application Support/training-backups"
FOLDER="$HOME/training-backups"
PLIST="$HOME/Library/LaunchAgents/$NAME.plist"

if [ "$(uname)" != "Darwin" ]; then
  echo "This script is for the Mac, not for the server."
  exit 1
fi
if [ "${1:-}" = "--remove" ]; then
  launchctl bootout "gui/$(id -u)/$NAME" 2>/dev/null || true
  rm -f "$PLIST" "$APP/copy-backups.sh"
  echo "Stopped. The backups that were copied are still in $FOLDER"
  exit 0
fi
SERVER="${1:-}"
if ! [[ "$SERVER" =~ ^[A-Za-z0-9._-]+@[A-Za-z0-9.-]+$ ]]; then
  echo "Usage: bash deploy/setup-mac-backup.sh ubuntu@<server-ip>"
  exit 1
fi

echo "==> Copying the backups for the first time"
mkdir -p "$APP" "$HOME/Library/LaunchAgents"
cp copy-backups.sh "$APP/copy-backups.sh"
if ! ssh -o BatchMode=yes -o ConnectTimeout=20 -o StrictHostKeyChecking=accept-new "$SERVER" true; then
  echo "Could not sign in to $SERVER without a password. Check that this works: ssh $SERVER"
  exit 1
fi
# A single bad file on the server does not stop the setup; having none does.
bash "$APP/copy-backups.sh" "$SERVER" "$FOLDER" || true
if [ -z "$(find "$FOLDER" -name 'training-*.sql.gz')" ]; then
  echo "No backup was copied, so nothing was installed."
  echo "On the server, check: docker compose -f docker-compose.prod.yml logs backup"
  exit 1
fi

echo "==> Setting the Mac to do it by itself"
cat > "$PLIST" <<PLIST_END
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$NAME</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>$APP/copy-backups.sh</string>
    <string>$SERVER</string>
    <string>$FOLDER</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>StartInterval</key><integer>14400</integer>
  <key>StandardOutPath</key><string>$APP/log.txt</string>
  <key>StandardErrorPath</key><string>$APP/log.txt</string>
</dict>
</plist>
PLIST_END
launchctl bootout "gui/$(id -u)/$NAME" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"

echo "Done. The backups are in $FOLDER:"
ls -lh "$FOLDER"
