#!/usr/bin/env bash
# One-time setup of an Oracle Cloud Ubuntu VM. Run ON THE SERVER:
#   bash setup-server.sh
set -euo pipefail

SITE_DIR=/var/www/training

sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y nginx iptables-persistent

# Oracle's Ubuntu images block incoming traffic in the VM's own firewall,
# in addition to the cloud Security List. Open web ports here too.
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save

sudo mkdir -p "$SITE_DIR"
sudo chown "$USER":"$USER" "$SITE_DIR"

sudo cp "$(dirname "$0")/nginx.conf" /etc/nginx/sites-available/training
sudo ln -sf /etc/nginx/sites-available/training /etc/nginx/sites-enabled/training
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

echo "Server ready. Now run 'npm run deploy' from your Mac."
