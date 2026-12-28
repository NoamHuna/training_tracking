# Running the app on the server (Oracle Cloud)

The server runs four Docker containers from `docker-compose.prod.yml`:

- `db`: PostgreSQL (the data, in the Docker volume `trainingtracking-prod_db-data`).
- `app`: the app, built from `Dockerfile` (`next start`). Runs migrations on every start.
- `caddy`: receives ports 80/443, gets the https certificate by itself, passes requests to `app` (`deploy/Caddyfile`).
- `backup`: a compressed copy of the database once a day, and before every `deploy/update.sh`, in `backups/`, the 14 newest are kept (`deploy/backup.sh`).

Settings and passwords are in `.env` on the server (from `deploy/server.env.example`), never in git.

## First time

1. Oracle Cloud console: the instance's subnet Security List allows TCP 80 and 443 from `0.0.0.0/0`.
2. DNS: the domain (DuckDNS) points to the server's public IP.
3. On the server, a read-only deploy key for GitHub, then clone:
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N "" -C "training-server"
   cat ~/.ssh/github_deploy.pub   # add in GitHub: repo Settings > Deploy keys (no write access)
   printf 'Host github.com\n  IdentityFile ~/.ssh/github_deploy\n' >> ~/.ssh/config
   git clone git@github.com:NoamHuna/training_tracking.git
   cd training_tracking
   ```
4. `bash deploy/setup-server.sh`, then sign out and in again.
5. `cp deploy/server.env.example .env` and fill it in (`nano .env`).
6. `docker compose -f docker-compose.prod.yml up -d --build`
7. First admin:
   ```bash
   docker compose -f docker-compose.prod.yml exec app npm run make-admin -- you@example.com "Your Name" "your-password"
   ```

## Every update (after merging a pull request)

```bash
cd ~/training_tracking && bash deploy/update.sh
```

## Useful commands (on the server, in the project folder)

```bash
docker compose -f docker-compose.prod.yml ps              # what is running
docker compose -f docker-compose.prod.yml logs -f app     # the app's messages (Ctrl+C to stop)
docker compose -f docker-compose.prod.yml logs backup     # backup messages
ls -lh backups/                                           # the backup files
```

## Backups

The files above are on the server itself, so the Mac keeps a second copy. Set it up once, on the Mac, in the project folder:

```bash
bash deploy/setup-mac-backup.sh ubuntu@<server-ip>
```

From then on the Mac copies new backups by itself every few hours while it is on, to `~/training-backups` (the 90 newest are kept), and shows a notification when none was copied for 3 days. Its log: `~/Library/Application Support/training-backups/log.txt`. To stop: `bash deploy/setup-mac-backup.sh --remove`.

Copy all backups by hand (run on the Mac):

```bash
scp "ubuntu@<server-ip>:training_tracking/backups/*.sql.gz" ~/Downloads/
```

Restore one backup (on the server; replaces the current data):

```bash
docker compose -f docker-compose.prod.yml stop app
gunzip -c backups/<file>.sql.gz | docker compose -f docker-compose.prod.yml exec -T db sh -c 'dropdb -U postgres training && createdb -U postgres training && psql -q -U postgres training'
docker compose -f docker-compose.prod.yml start app
```
