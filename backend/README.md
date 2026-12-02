# Remaining Time — Keka Demo API

A clean, seeded demo backend for developing the Remaining Time HRMS integration without live Keka credentials.

> **Demo only:** This API returns synthetic seed data. It does not connect to Keka or retrieve real employee records. Do not use the seeded account in production.

## Demo login

- Email: `demo@remainingtime.app`
- Password: `Demo@12345`

Override these with `DEMO_EMAIL` and `DEMO_PASSWORD`.

## Run locally

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

API: `http://localhost:4000`

## Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---:|---|
| GET | `/api/health` | No | Health check |
| POST | `/api/auth/login` | No | Demo login |
| GET | `/api/auth/me` | Yes | Current demo user |
| GET | `/api/keka/status` | Yes | Demo connection status |
| GET | `/api/keka/employee` | Yes | Employee profile |
| GET | `/api/keka/attendance` | Yes | Attendance records; optional `from`, `to` |
| GET | `/api/keka/timesheets` | Yes | Timesheets; optional `from`, `to`, `status` |
| GET | `/api/keka/projects` | Yes | Projects |
| GET | `/api/keka/summary` | Yes | Personal work summary |
| POST | `/api/keka/sync` | Yes | Return seeded dataset and sync counts |

Send authenticated requests with `Authorization: Bearer <token>`.

### Login example

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@remainingtime.app","password":"Demo@12345"}'
```

### Sync example

```bash
curl -X POST http://localhost:4000/api/keka/sync \
  -H "Authorization: Bearer <token>"
```

## Seed data

The deterministic seed dataset contains:
- One demo employee
- 13 attendance records, including today's open shift
- 12 timesheet entries with approved and pending states
- Three projects

All records are synthetic and tagged with `source: DEMO_SEED`.

## Environment variables

See `.env.example`. For deployment, set a long random `JWT_SECRET`, set the frontend's exact origin in `CORS_ORIGIN`, and use a non-default demo password. Set `DEMO_MODE=false` to disable demo login.

## Production deployment note

The Vercel project is configured with `backend` as its Root Directory. This directory now contains the Express entry point (`index.js`) and package manifest. Configure `JWT_SECRET`, `DEMO_EMAIL`, `DEMO_PASSWORD`, `DEMO_MODE`, and `CORS_ORIGIN` in Vercel before enabling the deployment.

The seeded dataset is intentionally in-memory and read-only. A later phase should add a persistent database and replace the demo provider with an authorised Keka API/OAuth provider behind the same response contract.
