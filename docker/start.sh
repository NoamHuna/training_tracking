#!/bin/sh
# Runs inside the production "app" container on every start (on the server).
set -e

echo "==> Updating database tables (migrations)"
npx prisma migrate deploy

echo "==> Starting the app"
exec npx next start --hostname 0.0.0.0 --port 3000
