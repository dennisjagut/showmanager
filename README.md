# Showmanager

A web app for bands: keep track of festival applications, plan shows and calculate the minimum fee for a gig. The user interface is in German.

## Features

- **Applications:** festivals with deadline and contacts from the contact list, status per season, search and filters, deadlines that are close are highlighted.
- **Shows:** gigs with fee, travel and hotel; venue, promoters and people to talk to are picked from the contacts. Also a running order from editable templates, a guest list with quota and a daysheet as PDF.
- **To-dos:** tasks with due date and assignee, grouped in projects that can be collapsed. On the phone, a swipe to the left deletes one. Push notifications on the phone tell when you get a new one and, at 9 a.m., what is due that day.
- **Contacts:** people and organizations (promoters, venues, booking agencies, festivals, labels …) with one or more roles each. People are linked to the organizations they work for, with their position there. Search and filters by kind and role. Each contact shows the shows it is linked to.
- **Master data:** data the shows build on, in tabs. So far packing lists (e.g. minimal and full setup), which a show picks and checks off item by item.
- **Calculator:** fixed costs of a gig from vehicles, accommodation, crew and other items plus a buffer. Saved automatically for the whole band.
- **Export:** CSV per module and a full backup as JSON.
- **Accounts:** every band member logs in with their own account. After 5 wrong passwords in a row, an account is locked for 15 minutes. Admins create accounts, set new passwords and unlock accounts.
- Can be added to the phone's home screen as an app.

The frontend is Next.js (`src/`), the backend a Python API with FastAPI (`backend/`). The data is in a SQLite file. The API is reachable under `/api/v1`, its documentation at `/api/v1/docs`.

## Deployment with Docker

The app runs in two containers: `web` is the Next.js frontend and `api` the Python API. The database is a SQLite file in the Docker volume `showmanager_data`. CI publishes the images after every change to `main`, tagged `latest` and with the SHA of the commit.

`deploy/stack.yml` is made for an x86-64 server with Docker Swarm, where [Traefik](https://traefik.io) already takes the requests. Traefik needs a network called `traefik-public`, an entrypoint `websecure` and a certificate resolver `letsencrypt`. The app only works over HTTPS: without it, the browser does not keep the login.

1. Create a DNS record that points your domain to the server.
2. Copy `deploy/stack.yml` to the server and start the app. `IMAGE_TAG` is the full SHA of the commit on `main`. The API creates the tables on its first start.

   ```bash
   DOMAIN=showmanager.example.com IMAGE_TAG=<SHA> docker stack deploy -c stack.yml showmanager
   ```

3. Open the app right away and create the first account: as long as there is none, whoever opens the app first creates it and becomes admin. Under _👤 your name_ (top right) you then create the accounts for the others.

4. For notifications, every band member opens _👤 their name_ on their phone and switches them on there. On the iPhone (iOS 16.4 or later), the app has to be added to the home screen first and opened from there.

The same command with another SHA updates the app, or brings it back to an older version. Then open the app: if a new version does not start, Docker goes back to the old one, but it does not notice when the app cannot be reached from the outside.

If the app cannot be reached although `docker service ls` shows `1/1`, restart Docker with `sudo systemctl restart docker`, which takes everything on the server offline for about a minute. Do the same before an update if Traefik failed to start in the meantime, e.g. because its port was taken: Docker 29 then miscounts the containers in the networks of Traefik and may cut off the app during the update.

To build the images and try them on your own machine:

```bash
docker compose -f deploy/compose.local.yml up --build
```

The app then runs at https://localhost:8443, with its own database. The browser warns about the certificate, because it is self-signed.

### Test environment

To try a branch before it goes to `main`, run a second copy of the app on the same server. It has its own domain, database and accounts, and its own network to Traefik, so that an update there does not cut off the real app.

1. Create a DNS record for the test domain.
2. Create the network, and add it to the Traefik service in Traefik's own stack file, next to `traefik-public`. Traefik restarts for this, so all apps on the server are offline for a moment.

   ```bash
   docker network create --driver overlay traefik-test
   ```

3. Publish the images of the branch:

   ```bash
   gh workflow run ci.yml --ref <branch>
   ```

4. When the run has finished, start the test environment on the server with the `stack.yml` of the branch. `APP` has to differ from the real app (`showmanager`), because Traefik knows the routers by it. `MEMORY_LIMIT` applies to each of the two containers and leaves enough memory for the real app.

   ```bash
   APP=showmanager-test TRAEFIK_NETWORK=traefik-test MEMORY_LIMIT=384M \
     DOMAIN=test.showmanager.example.com IMAGE_TAG=<SHA> docker stack deploy -c stack.yml showmanager-test
   ```

5. Open it right away and create the first account.

For a newer state of the branch, repeat steps 3 and 4. `docker stack rm showmanager-test` stops the test environment, `docker volume rm showmanager-test_data` then deletes its data.

### Push notifications

There is nothing to set up. The API creates its key pair on the first use and keeps it in the database, checks every minute what is due and sends the notifications through the push service of each browser (Google, Apple, Mozilla or Microsoft), so the server needs outgoing internet access. The content is encrypted for the device. `PUSH_CONTACT` tells these services whom to turn to, `deploy/stack.yml` sets it to the domain of the app.

Notifications belong to the login on a device: after a logout, nothing arrives there anymore. When the same account logs in again, they are back.

## Running locally

Requirements: Node.js ≥ 22 and Python 3.12

```bash
npm install
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
npm run dev        # http://localhost:3000, the API runs on port 8000
```

The settings are in `.env.example`. Locally, the SQLite file `data/showmanager.db` is used. It is created with the starting data on the first start, then the app asks you to create the first account.

After changing the API, run `npm run api:types`: it updates the TypeScript types of the frontend (`src/lib/api/schema.ts`) from the API.

To start over with an empty database: `.venv/bin/python -m backend.reset --yes`.

## Security

- Passwords are stored as scrypt hashes, never in plain text. A login creates a session with a random token: the browser keeps it in an HTTP-only cookie, the database only its SHA-256. Sessions end after 90 days, on logout, and when the password changes (changing your own password keeps the current session).
- After 5 wrong passwords in a row, the account is locked for 15 minutes, and every further wrong password locks it again until a login succeeds or an admin unlocks it. Unknown usernames get the same answer as wrong passwords.
- The backup (JSON) does not contain the accounts.

## Calculator as a single file

The calculator also exists on its own: one HTML file without a server or database, which saves in the browser. It is for anyone who only needs the calculator and does not want to set up the app. The data stays on that one device, a backup (JSON) moves it to another device or browser. A backup of the app can be loaded there as well.

```bash
npm run calculator:build   # → dist/kalkulator.html
npm run calculator:dev     # with reload while working on it
```

The file is built with Vite (`vite.calculator.config.mts`) from the same components as the app; only saving is different (`src/standalone/calculator/`). Changes to the calculator in the app therefore also end up in the file.

**Publishing:** a tag like `calculator-v1.0.0` builds the file, attaches it to a GitHub release and puts it on GitHub Pages. The latest version can always be downloaded at `https://github.com/<owner>/<repo>/releases/latest/download/kalkulator.html`. On the phone, the Pages address works better than the downloaded file: it can be added to the home screen.

```bash
git tag calculator-v1.0.0
git push origin calculator-v1.0.0
```

Set up once: under _Settings → Pages_, choose _GitHub Actions_ as the source, and under _Settings → Environments → github-pages_ allow the tags `calculator-v*` to deploy (by default only the main branch may).

## License

[MIT](LICENSE): free to use, change and share.
