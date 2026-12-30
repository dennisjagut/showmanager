# Showmanager

A web app for bands: keep track of festival applications, plan shows and calculate the minimum fee for a gig. The user interface is in German.

## Features

- **Dashboard:** the start page with the next show and your own open to-dos
- **Applications:** festivals with deadline, contacts and status per season. Close deadlines are highlighted
- **Shows:** fee, travel, hotel, contacts and crew, a running order from templates, a guest list with quota and a daysheet as PDF
- **Songwriting:** songs as MP3 or WAV with a status, comments at points in time and replies to them. New versions are uploaded as revisions, two of them can be compared by switching between them while they play
- **To-dos:** tasks with due date and assignee, grouped in projects. Push notifications tell you about new ones and, at 9 a.m., what is due that day
- **Contacts:** people and organizations with their roles, linked to each other and to the shows
- **Master data:** packing lists, which a show picks and checks off item by item
- **Calculator:** fixed costs of a gig plus a buffer, saved for the whole band. Also available as a [single file](#calculator-as-a-single-file)
- **Export:** CSV per module and a full backup as JSON
- **Accounts:** one login per band member, managed by admins
- **Phone:** can be added to the home screen as an app

## How it is built

- **Frontend:** Next.js (`src/`)
- **Backend:** a Python API with FastAPI (`backend/`), under `/api/v1`, documentation at `/api/v1/docs`
- **Data:** one SQLite file, and the audio files of the songs in the folder `songs/` next to it

## Running locally

Requirements: Node.js ≥ 22, Python 3.12 and [ffmpeg](https://ffmpeg.org) (for the songs, e.g. `brew install ffmpeg`)

```bash
npm install
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
npm run dev        # http://localhost:3000, the API runs on port 8000
```

- **First start:** creates `data/showmanager.db` with the starting data and asks you to create the first account
- **Settings:** see `.env.example`
- **After changing the API:** `npm run api:types` updates the TypeScript types of the frontend
- **Start over with an empty database:** `.venv/bin/python -m backend.reset --yes`
- **Try the Docker images:** `docker compose -f deploy/compose.local.yml up --build` serves the app at https://localhost:8443, with its own database. The browser warns about the self-signed certificate

## Deployment

The app runs in two containers, `web` and `api`. The database and the songs are in the Docker volume `showmanager_data`.

What the server needs:

- x86-64 and Docker Swarm
- [Traefik](https://traefik.io) with a network `traefik-public`, an entrypoint `websecure` and a certificate resolver `letsencrypt`
- A domain that points to it. The app only works over HTTPS

### First start

1. Copy `deploy/stack.yml` and `deploy/deploy.sh` into a folder on the server.
2. Create `live.env` next to them:

   ```bash
   APP=showmanager
   DOMAIN=showmanager.example.com
   ```

3. Start the app with the full SHA of a commit on `main`:

   ```bash
   sudo ./deploy.sh <SHA> live
   ```

4. Open the app right away and create the first account: whoever does this first becomes admin.
5. Create the accounts for the others under _👤 your name_ (top right).
6. For notifications, everyone switches them on under _👤 their name_ on their phone. On the iPhone (iOS 16.4 or later), add the app to the home screen first and open it from there.

### Updates

```bash
sudo ./deploy.sh <SHA>        # to the test environment
sudo ./deploy.sh <SHA> live   # to the real app
```

- **Images:** CI publishes them for every commit on `main`. For another branch, start it with `gh workflow run ci.yml --ref <branch>`
- **Going back:** the same command with the older SHA. This changes the app, not the data, see [Backups](#backups)
- **Checks:** the script changes nothing if the images do not exist. Afterwards it checks that the new version runs and that all stages can be reached
- **Changes to `deploy/stack.yml`:** copy the file to the server again before the update

### Backups

Before every update, the script saves the database to `backups/<stage>/` and keeps the last 20. They contain everything including the accounts, except for the audio files of the songs. They are on the same server, so download them from time to time.

The audio files take up more space, so save them yourself when it matters. This writes all of them to one file:

```bash
sudo docker run --rm --user root -v showmanager_data:/data:ro ghcr.io/dennisjagut/showmanager-api:<SHA> \
  tar -c -C /data songs > songs.tar
```

To go back to one, together with the version from before the update:

```bash
sudo docker service scale showmanager_api=0
sudo docker run --rm --user root -v showmanager_data:/data -v "$PWD/backups/live:/backups:ro" ghcr.io/dennisjagut/showmanager-api:<SHA> \
  sh -c 'rm -f /data/showmanager.db-journal && install -o app -g app -m 644 /backups/<file> /data/showmanager.db'
sudo ./deploy.sh <SHA> live
```

### Test environment

A second copy of the app on the same server, to try a branch before it goes to `main`. It has its own domain, database and accounts, and its own network, so that an update there does not cut off the real app.

1. Create the network: `docker network create --driver overlay traefik-test`
2. Add it to Traefik in Traefik's own stack file, next to `traefik-public`, and update Traefik. All apps on the server are offline for a moment.
3. Create `test.env` next to `live.env`. The memory limit applies to each of the two containers:

   ```bash
   APP=showmanager-test
   DOMAIN=test.showmanager.example.com
   TRAEFIK_NETWORK=traefik-test
   MEMORY_LIMIT=384M
   ```

4. Start it with `sudo ./deploy.sh <SHA>`, open it right away and create the first account.

To remove it, delete `test.env` and run `docker stack rm showmanager-test`. `docker volume rm showmanager-test_data` also deletes its data.

### If the app cannot be reached

- **Although `docker service ls` shows `1/1`:** restart Docker with `sudo systemctl restart docker`. Everything on the server is offline for about a minute
- **After Traefik failed to start**, e.g. because its port was taken: restart Docker as well before the next update. Docker 29 then miscounts the containers in the networks of Traefik and may cut off the app

### Push notifications

- **Setup:** none. The API creates its keys on the first use and keeps them in the database
- **Internet access:** the server has to reach the push services of the browsers (Google, Apple, Mozilla, Microsoft). The content is encrypted for the device
- **Contact for these services:** `PUSH_CONTACT`, which `deploy/stack.yml` sets to the domain of the app
- **After a logout**, nothing arrives on that device until the same account logs in again

## Security

- **Passwords** are stored as scrypt hashes
- **Sessions** use a random token: an HTTP-only cookie in the browser, only its SHA-256 in the database. They end after 90 days, on logout and when the password changes. If you change it yourself, you stay logged in on that device
- **Wrong passwords:** after 5 in a row, the account is locked for 15 minutes, and again with every further one. An admin can unlock it. Unknown usernames get the same answer
- **The JSON backup** contains neither the accounts nor the audio files of the songs

## Calculator as a single file

The calculator also exists as one HTML file without a server, for anyone who does not need the rest of the app.

- **Data:** stays in the browser. A backup (JSON) moves it to another device, a backup of the app can be loaded as well
- **Code:** the same components as in the app, only saving is different (`src/standalone/calculator/`). Built with Vite

```bash
npm run calculator:build   # → dist/kalkulator.html
npm run calculator:dev     # with reload while working on it
```

To publish it, push a tag. This creates a GitHub release and updates GitHub Pages:

```bash
git tag calculator-v1.0.0
git push origin calculator-v1.0.0
```

- **Download:** `https://github.com/<owner>/<repo>/releases/latest/download/kalkulator.html`
- **On the phone:** use the Pages address, it can be added to the home screen
- **Set up once:** choose _GitHub Actions_ under _Settings → Pages_, and allow the tags `calculator-v*` under _Settings → Environments → github-pages_

## License

[MIT](LICENSE): free to use, change and share.
