# Hosting on Oracle Cloud

> **ישן:** ההוראות כאן הן לגרסה הראשונה (Expo, קבצים סטטיים, תגית `expo-last`). הן יוחלפו בשלב 3 בהעלאה עם Docker.

The app builds to static files (`dist/`) served by Nginx on an Oracle Cloud VM.

> Data is still saved in each phone's browser, not on the server.
> The server delivers the app; storing data centrally is Phase 2 (database + login).

## 1. Create the server (once, in the Oracle Cloud console)

1. **Compute → Instances → Create instance.**
   - Image: **Ubuntu 24.04**.
   - Shape: an *Always Free* shape (e.g. `VM.Standard.A1.Flex`, 1 OCPU / 6 GB).
   - SSH keys: upload your Mac's public key (`~/.ssh/id_ed25519.pub`; create one with `ssh-keygen -t ed25519` if you don't have it).
2. Note the instance's **public IP address**.
3. **Open ports 80 and 443:** Instance → Subnet → Security List → *Add Ingress Rules*:
   source `0.0.0.0/0`, TCP, destination port `80`; repeat for `443`.

## 2. Prepare the server (once, from your Mac)

```bash
scp -r deploy ubuntu@<server-ip>:~
ssh ubuntu@<server-ip> 'bash ~/deploy/setup-server.sh'
```

This installs Nginx, opens the VM's own firewall (Oracle images block ports by default), and installs `nginx.conf`.

## 3. Deploy (every time you want to update the site)

```bash
DEPLOY_HOST=ubuntu@<server-ip> npm run deploy
```

Builds the web app and uploads it. Then open `http://<server-ip>` on your phone.

## 4. HTTPS (recommended, needs a domain name)

Point a domain's DNS `A` record at the server IP, then on the server:

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

HTTPS is needed for a proper "Add to Home Screen" app on iPhone.
