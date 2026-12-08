# Pawnwise

**Small moves. Big endgame.** Pawnwise turns every savings goal into a chessboard: each move you save pushes a pawn up one of eight ranks until the goal is promoted.

Pawnwise is a tracker. It records what you save; it never holds or moves money.

## What it does

- **Goal boards**: target, saved, rank (0 to 8), pace and weeks left. Goals can be archived and restored.
- **Moves**: manual moves, plus **auto-moves** on paydays (for example the 15th and 30th) or a weekday. A daily job adds due moves and stops when the goal is reached.
- **Weekly tempo**: the streak of consecutive weeks with at least one move.
- **The Castle**: one protected emergency fund per user. A withdrawal needs a reason and the Castle's name typed again; it cannot be deleted while it holds money.
- **Insights**: plain-language tips from bills and goals (overdue bills, Castle coverage in months of bills, month-over-month change, top card, subscriptions).
- **Bills and birthdays**: the original Save Money features.
- **Public landing page** at `/`, with a savings simulator.
- **English and Spanish**, plus light, dark or system theme, switchable from every page. Interface strings live in `frontend/src/i18n/messages` (one file per area, both languages side by side); the API writes insights in either language (`?lang=es`).

Money is formatted for Colombia (COP by default; USD and EUR also available per goal).

## Stack

| Part | Tech | Folder |
|---|---|---|
| Frontend | React 18, Material UI 5, Create React App | `frontend/` |
| Backend | NestJS 10, TypeORM, MySQL 8, `@nestjs/schedule` | `backend/save_money_nestjs/` |
| Local stack | Docker Compose | `docker-compose.yml` |

## Run it

The quickest way is Docker; see [DOCKER.md](DOCKER.md).

```bash
cp .env.example .env
docker compose up
```

- App: http://localhost:3000 (landing page at `/`, sign in at `/auth/login`)
- API: http://localhost:8080/api (Swagger at `/api/docs`)

Without Docker, start MySQL yourself, fill in `.env`, then:

```bash
cd backend/save_money_nestjs && npm ci --legacy-peer-deps && npm run start:dev
```

```bash
cd frontend && npm ci --legacy-peer-deps && npm start
```

`--legacy-peer-deps` is needed because `@nestjs/swagger` 11 declares NestJS 11 as a peer while the app runs NestJS 10, and some CRA packages have similar conflicts.

## Database migrations

Development and tests build the schema with TypeORM `synchronize`. Production (`NODE_ENV=production`) applies the migrations in `backend/save_money_nestjs/src/database/migrations` on startup. A database created before migrations existed needs a one-off `npm run migration:baseline` first. See [DOCKER.md](DOCKER.md#database-migrations).

## Tests

Backend unit tests:

```bash
cd backend/save_money_nestjs && npm test
```

Backend e2e tests run against a real MySQL database. Point them at a separate test database, and run them one suite at a time (`--runInBand`) so suites do not race to create the schema:

```bash
cd backend/save_money_nestjs && DB_DATABASE=db_save_money_test npx jest --config ./test/jest-e2e.json --runInBand
```

`test/e2e/users.e2e-spec.ts` signs in with a placeholder password and fails until it is given a real seeded user.

## Deploying the frontend to Netlify

- Base directory: `frontend`. Build command: `npm run build`. Publish directory: `frontend/build`.
- Set `REACT_APP_API_URL` in the Netlify environment to the public API URL, for example `https://api.example.com/api`.
- `frontend/netlify.toml` sends every path to `index.html` so client-side routes work on reload.
- Netlify builds with `CI=true`, which turns lint warnings into errors. Run `CI=true npm run build` locally before pushing.
- Add the Netlify site's origin to the backend's `ALLOWED_ORIGINS`. The API accepts only GET, POST, PUT and DELETE (no PATCH).

## Before a public launch

- **Seed data in production**: on startup the seeder creates the `vega178` user (with a fixed password hash) and demo bills if they are missing, in production too. Demo goals are now development-only; decide whether the user and bills should be as well.
- **Landing page copy**: plans, prices, the security summary and the legal note are placeholders. They are marked `PLACEHOLDER` in `frontend/src/views/landing/landingContent.js`.
- **Open decisions**: whether the Pawn, Rook and Queen plans are real, and their prices. Round-ups are not built because bills carry no card transactions to round.
- **App routes are not guarded**: pages under the app layout render for signed-out visitors and show "Sign in again" errors instead of redirecting to the sign-in page.
