#!/usr/bin/env bash
# One-time preparation of the Oracle Cloud Ubuntu server. Run ON THE SERVER,
# in the project folder:
#   bash deploy/setup-server.sh
# Safe to run again: steps already done are skipped.
set -euo pipefail

echo "==> Stopping the old version (Nginx), if it is there"
if systemctl list-unit-files nginx.service >/dev/null 2>&1; then
  sudo systemctl disable --now nginx || true
fi

echo "==> Opening ports 80 and 443 in the server's own firewall"
# Oracle's Ubuntu images block incoming traffic here, in addition to the
# Security List in the Oracle Cloud console.
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y iptables-persistent
for PORT in 80 443; do
  if ! sudo iptables -C INPUT -p tcp --dport "$PORT" -j ACCEPT 2>/dev/null; then
    sudo iptables -I INPUT -p tcp --dport "$PORT" -j ACCEPT
  fi
done
if ! sudo iptables -C INPUT -p udp --dport 443 -j ACCEPT 2>/dev/null; then
  sudo iptables -I INPUT -p udp --dport 443 -j ACCEPT
fi
sudo netfilter-persistent save

# Docker after the firewall rules are saved, so its own rules are not saved with them.
echo "==> Installing Docker"
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo sh
fi
sudo usermod -aG docker "$USER"

echo "==> Adding 2 GB of swap if the server has little memory (building needs it)"
MEM_MB=$(free -m | awk '/^Mem:/ {print $2}')
if [ "$MEM_MB" -lt 3000 ] && [ ! -f /swapfile ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo "/swapfile none swap sw 0 0" | sudo tee -a /etc/fstab >/dev/null
fi

echo
echo "Server ready. Sign out (exit) and sign in again with ssh, so Docker works without sudo."
