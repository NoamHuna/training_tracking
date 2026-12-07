#!/usr/bin/env bash
# Build the web app and upload it to the server. Run on your Mac:
#   DEPLOY_HOST=ubuntu@<server-ip> npm run deploy
set -euo pipefail

: "${DEPLOY_HOST:?Set DEPLOY_HOST, for example: DEPLOY_HOST=ubuntu@1.2.3.4 npm run deploy}"

cd "$(dirname "$0")/.."
rm -rf dist
node node_modules/expo/bin/cli export -p web
rsync -avz --delete dist/ "$DEPLOY_HOST:/var/www/training/"

echo "Deployed. Open http://${DEPLOY_HOST#*@}"
