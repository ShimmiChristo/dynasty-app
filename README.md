# Dynasty App (Phase 1)

Public dynasty league site powered by:

- Sleeper league data (teams, rosters, players)
- Google Sheets contract data (commissioner-editable)
- Prisma + SQLite as the serving layer

## What Phase 1 Includes

- Sync pipeline: Sleeper + Google Sheets CSV -> local database
- Protected sync trigger route: `POST /api/sync`
- Public API routes:
	- `GET /api/public/league`
	- `GET /api/public/teams/:teamId`
- Public UI:
	- League overview on `/`
	- Team roster + contract page on `/teams/[teamId]`

## Environment Variables

Copy values from `.env.example` into `.env`.

Required:

- `DATABASE_URL` (SQLite local example: `file:./dev.db`)
- `JWT_SECRET` (at least 32 chars)

Dynasty sync configuration:

- `SLEEPER_LEAGUE_ID`
- `GOOGLE_SHEETS_CONTRACTS_SHEET_ID`
- `GOOGLE_SHEETS_CONTRACTS_GID`

Optional:

- `GOOGLE_SHEETS_CONTRACTS_CSV_URL` (overrides sheet id + gid)
- `SYNC_SHARED_SECRET` (allow automation with `x-sync-token` header)

## Google Sheet Contract Format

Use a `contracts` tab with one row per player contract, and include these columns:

- `season`
- `team_sleeper_roster_id`
- `player_id`
- `contract_type`
- `start_year`
- `end_year`
- `annual_salary`
- `guaranteed_amount`
- `status`
- `notes`

Notes:

- Keep `player_id` as Sleeper player ID.
- Do not merge cells.
- Prefer plain values over formula-only business logic.

## Run Locally

Install dependencies:

```bash
npm install
```

Run migrations:

```bash
npx prisma migrate dev
```

Start dev server:

```bash
npm run dev
```

## Trigger Sync

Sign in, then call:

```bash
curl -X POST http://localhost:3000/api/sync
```

Or call with shared secret:

```bash
curl -X POST http://localhost:3000/api/sync \
	-H "x-sync-token: YOUR_SYNC_SHARED_SECRET"
```

Check sync status:

```bash
curl http://localhost:3000/api/sync
```
