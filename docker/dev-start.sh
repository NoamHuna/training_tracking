#!/bin/sh
# Runs inside the "app" container on every start.
set -e

# If package-lock.json changed since packages were installed (someone added a
# package), install again so the container matches the project.
LOCK_HASH="$(sha1sum package-lock.json | cut -d' ' -f1)"
if [ "$(cat node_modules/.lock-hash 2>/dev/null)" != "$LOCK_HASH" ]; then
  echo "==> Packages changed, installing (npm ci)"
  npm ci
  echo "$LOCK_HASH" > node_modules/.lock-hash
fi

# Rebuild the database client from prisma/schema.prisma, so new fields from a
# git pull are known to the code (npm ci above does this only when packages change).
echo "==> Preparing the database client (prisma generate)"
npx prisma generate

echo "==> Updating database tables (migrations)"
npx prisma migrate deploy

echo "==> Starting the app: open http://localhost:3100"
exec npx next dev --hostname 0.0.0.0 --port 3000
