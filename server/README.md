# Keka scheduled synchronization service

This service syncs Keka attendance records into PostgreSQL once per day. It keeps Keka credentials on the server and does not expose them to the React browser application.

## Requirements

- Node.js 20+
- PostgreSQL
- Keka API module enabled for the tenant
- Keka Global Admin-created API credentials with the **Attendance** scope
- The tenant-specific Keka API base URL

Keka API access is subscription- and permission-dependent. Ask your Keka Global Admin to enable API access, create a client ID/secret and API key, and grant only the required scope. Do not use an employee's browser session or password.

## Setup

```bash
cd server
cp .env.example .env
npm install
```

Fill in `.env` using credentials supplied securely by your Keka Global Admin. Never commit this file.

```bash
npm start
```

The worker runs at `KEKA_SYNC_CRON`, defaulting to 02:00 Asia/Kolkata. To run a one-off sync:

```bash
npm run sync
```

## API

- `GET /health` — process health.
- `GET /api/keka/attendance?page=1&pageSize=25&employee=<query>` — search locally synced attendance.
- `GET /api/keka/sync-status` — latest sync runs and errors.
- `POST /api/keka/sync` — manually run a sync; requires `Authorization: Bearer <SYNC_TRIGGER_TOKEN>`.

Protect the API with your organization’s authentication/reverse proxy before exposing it to employees. The sample read endpoints are not employee-authenticated yet and must remain private until that access-control layer is configured.

## Sync behavior and limitations

- Fetches the previous `KEKA_SYNC_LOOKBACK_DAYS` (7 by default), allowing recent corrections to be picked up.
- Uses Keka's attendance date-range and pagination API, capped at 200 records per page.
- Upserts by Keka attendance record ID, making re-runs safe.
- Stores the full Keka record as JSONB for future fields and reports.
- Records successful and failed sync runs.
- API scopes and available fields vary by tenant and Keka subscription. Validate the OAuth token endpoint and payload against the tenant's current Keka developer documentation before production rollout.

## Security and operations

- Use a dedicated integration identity/key approved by the organization, not an employee's personal credentials.
- Keep the Keka key, client secret, database URL and trigger token in the deployment platform's secret manager.
- Grant the minimum API scope required. Restrict database network access and encrypt connections.
- Enforce per-user authorization and row-level/project rules before exposing attendance data in the frontend.
- Monitor `sync_runs`; configure alerting for failures.
- Run exactly one scheduled worker instance to avoid duplicate scheduled executions.
