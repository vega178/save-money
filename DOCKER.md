# Docker Local Development Environment

For what the app does and how to run tests, see [README.md](README.md).

## Folder Structure

```
save-money/
├── docker-compose.yml          ← single entry point for the whole stack
├── .env                        ← active env vars (git-ignored)
├── .env.example                ← template to share with the team
├── docker/
│   └── mysql/
│       └── init/
│           └── 01_init.sql     ← runs once on first MySQL startup
├── backend/
│   └── save_money_nestjs/
│       ├── Dockerfile          ← multi-stage: development + production
│       └── .dockerignore
└── frontend/
    ├── Dockerfile              ← multi-stage: development + production
    ├── .dockerignore
    └── docker/
        └── nginx.conf          ← used by the production stage
```

---

## Quick Start (new machine)

Prerequisites: **Docker Desktop** installed and running.

```bash
# 1. Clone the repo
git clone <repo-url>
cd save-money

# 2. Create your local .env from the template
cp .env.example .env
# Edit .env and set real secrets if needed (defaults work out-of-the-box)

# 3. Start the whole stack
docker compose up
```

That's it. Three services start automatically:

| Service  | Local URL                    |
|----------|------------------------------|
| Frontend | http://localhost:3000 (public landing page at `/`, app at `/dashboard`) |
| Backend  | http://localhost:8080/api    |
| Swagger  | http://localhost:8080/api/docs |
| MySQL    | localhost:**3307** (to avoid conflicts with a local MySQL on 3306) |

---

## Common Commands

```bash
# Start everything (build images on first run)
docker compose up

# Start in the background (detached)
docker compose up -d

# Force rebuild images (after dependency changes)
docker compose up --build

# Rebuild a single service
docker compose up --build backend

# Stop containers (keep volumes)
docker compose down

# Stop containers AND delete the MySQL data volume (full reset)
docker compose down -v

# Tail logs for all services
docker compose logs -f

# Tail logs for a single service
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f mysql

# Open a shell inside a running container
docker compose exec backend sh
docker compose exec frontend sh
docker compose exec mysql mysql -u appuser -p db_save_money
```

---

## Hot Reload

Both the backend and frontend run in **development** mode with hot reload.

- **Backend**: NestJS watches `/app/src` via `nest start --watch`. The host
  directory `./backend/save_money_nestjs/src` is bind-mounted into the container,
  so any file save triggers an instant restart.

- **Frontend**: Create React App watches `/app/src` and `/app/public`. The
  `CHOKIDAR_USEPOLLING=true` and `WATCHPACK_POLLING=true` env vars ensure file
  changes are detected correctly on macOS bind mounts.

> **Lockfiles**: both images install with `npm ci`, which needs
> `package-lock.json`. The lockfiles are committed for that reason; after
> changing dependencies, commit the updated lockfile too.

> **Note**: `node_modules` is intentionally NOT mounted from the host. It lives
> only inside the container image. After adding/removing npm packages you must
> rebuild the affected image: `docker compose up --build backend`.

---

## Environment Variables

All variables are in the root `.env` file. Key values:

| Variable | Description |
|---|---|
| `MYSQL_ROOT_PASSWORD` | MySQL root password |
| `MYSQL_USER` / `MYSQL_PASSWORD` | App user credentials |
| `JWT_SECRET` | Must be a long random string in any real environment |
| `REACT_APP_API_URL` | Set to `http://localhost:8080/api` for local dev |

> `DB_HOST` is automatically overridden inside `docker-compose.yml` to `mysql`
> (the Docker service name) so the backend can reach the database container.
> The value in `.env` (`localhost`) is used only when running **outside** Docker.

---

## Production Build

The Dockerfiles contain a multi-stage `production` target. To build production
images locally:

```bash
# Backend production image
docker build \
  --target production \
  -t save-money-backend:prod \
  ./backend/save_money_nestjs

# Frontend production image (pass the API URL at build time)
docker build \
  --target production \
  --build-arg REACT_APP_API_URL=https://your-api.example.com/api \
  -t save-money-frontend:prod \
  ./frontend
```

Checked on 2026-12-08: both production images build from a clean checkout, and
the frontend image serves the landing page and app routes (unknown paths fall
back to `index.html`; missing assets return 404).

### Database migrations

- **Development and tests** (`NODE_ENV` is not `production`): TypeORM `synchronize`
  builds the schema from the entities, as before.
- **Production** (`NODE_ENV=production`, as in the production image): `synchronize`
  is off and the app applies pending migrations from
  `backend/save_money_nestjs/src/database/migrations` when it starts. A new, empty
  database gets every table on first start.
- **A database created before migrations existed** (built by `synchronize`): run
  the baseline step once **before** starting the production app against it. It
  records the migrations whose tables already exist, so only missing ones (for
  example the goals tables on a pre-Pawnwise database) run:

  ```bash
  docker compose exec backend npm run migration:baseline        # dev container
  docker run --rm --env-file .env save-money-backend:prod npm run migration:baseline:prod
  ```

- **After changing an entity**, generate a migration against a database that is
  up to date with the existing migrations, review the SQL, and commit it:

  ```bash
  cd backend/save_money_nestjs
  npm run migration:generate -- src/database/migrations/DescribeTheChange
  npm run migration:show     # [X] applied, [ ] pending
  npm run migration:revert   # undo the last one
  ```

The backend runs a daily job at 06:00 (server time) that adds due auto-moves,
plus one catch-up pass on startup. It is skipped when `NODE_ENV=test`. Run a
single backend replica, or the job runs once per replica (a database index
still prevents duplicate moves).

---

## Persistent Storage

| Volume | Purpose |
|---|---|
| `mysql_data` | MySQL table data – survives `docker compose down` |
| `backend_uploads` | Uploaded bill/birthday files |

Run `docker compose down -v` to wipe all volumes (useful for a clean reset).

---

## Security Notes

- Change `JWT_SECRET` to a cryptographically random value before any deployment.
- Never commit `.env` to git (it is in `.gitignore`).
- In production, set `NODE_ENV=production`: schema changes then come only from migrations (see above).
- The MySQL port is exposed as `3307` on the host only; containers talk
  internally on `3306` over the private `app_network`.
