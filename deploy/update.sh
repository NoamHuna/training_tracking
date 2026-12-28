#!/usr/bin/env bash
# Puts the newest version from GitHub (main) on the server. Run ON THE SERVER,
# in the project folder, after a pull request was merged:
#   bash deploy/update.sh
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Getting the newest code from GitHub"
git pull --ff-only

# Restarting the backup also makes a copy right away, before the new version
# changes the database, and loads backup.sh if it was updated.
echo "==> Saving a backup before the update"
docker compose -f docker-compose.prod.yml up -d --force-recreate backup

echo "==> Building and restarting (a few minutes)"
docker compose -f docker-compose.prod.yml up -d --build

echo "==> Removing old unused images (frees disk space)"
docker image prune -f

echo "Done. The site runs the newest version."
