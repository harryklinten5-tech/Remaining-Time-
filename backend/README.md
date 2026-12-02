# Remaining Time — Activity Intelligence API

Backend foundation for Remaining Time, an AI-powered time-management product. It combines user-authorised activity sources, time analytics, and coaching recommendations to help people understand where their time goes and improve how they plan it.

> **Current status:** This branch adds an activity-capture API, demo activity history, rule-based analytics, and a connector catalogue. It is not yet an automatic tracker and does not yet call an LLM or persist data in a database. All demo activity is synthetic.

## Demo login
- Email: `demo@remainingtime.app`
- Password: `Demo@12345`

## Run locally
```bash
cd backend
cp .env.example .env
npm install
npm run dev
npm test
```
API: `http://localhost:4000`

## Product architecture
1. **Connectors** — browser extension, desktop agent, calendar, Keka, GitHub and future providers. Each source requires explicit user authorisation.
2. **Activity ingestion** — normalises app/domain activity into timestamped sessions.
3. **Time intelligence** — aggregates focus, communication, meetings, research, administration, learning, entertainment and unclassified time.
4. **Coaching** — detects patterns and provides explainable suggestions. The current engine is deterministic rules, not an LLM.
5. **Reports** — daily and summary reports that can later power weekly/monthly trends and goals.

The product must not silently inspect page contents, messages, keystrokes, screenshots, or private documents. The current event schema intentionally stores only app/source identifiers, timestamps, optional category, and productivity classification.

## API endpoints
All routes except health and login require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/login` | Demo login |
| GET | `/api/auth/me` | Current user |
| GET | `/api/integrations` | Connector catalogue and status |
| GET | `/api/activity/events` | Activity sessions; optional `from`, `to` |
| POST | `/api/activity/events` | Ingest an authorised activity session |
| PATCH | `/api/activity/events/:eventId/classification` | User-correct category/productivity label |
| GET | `/api/insights/summary` | Time totals, category/app breakdown, recommendations |
| GET | `/api/insights/daily` | Per-day report buckets |
| GET | `/api/insights/recommendations` | Explainable coaching suggestions |
| GET | `/api/keka/status` | Demo Keka connection status |
| GET | `/api/keka/employee` | Demo employee profile |
| GET | `/api/keka/attendance` | Demo attendance |
| GET | `/api/keka/timesheets` | Demo timesheets |
| GET | `/api/keka/projects` | Demo projects |
| GET | `/api/keka/summary` | Demo HRMS summary |
| POST | `/api/keka/sync` | Demo data sync |

### Ingest activity example
```json
{
  "sourceType": "DESKTOP_APP",
  "appName": "Visual Studio Code",
  "appId": "com.microsoft.VSCode",
  "category": "FOCUS",
  "productive": true,
  "startedAt": "2026-12-02T09:00:00+05:30",
  "endedAt": "2026-12-02T09:45:00+05:30"
}
```

### Report example
```bash
curl http://localhost:4000/api/insights/summary -H "Authorization: Bearer <token>"
```

## Activity categories
`FOCUS`, `COMMUNICATION`, `MEETING`, `RESEARCH`, `ADMIN`, `LEARNING`, `ENTERTAINMENT`, `UNCLASSIFIED`.

Unclassified or personal time is not automatically labelled as wasted. Users can correct categories and productivity labels.

## Connector status
The integration catalogue reports planned/demo status only. Browser and desktop tracking adapters are not implemented in this phase. Keka continues to use synthetic demo data until a supported, authorised provider integration is configured.

## Important engineering gaps before production
- Replace the in-memory event store with PostgreSQL and tenant/user-scoped migrations.
- Add user accounts, refresh-token/session management, consent records, data export and deletion.
- Build the browser extension and desktop agent with opt-in permissions and visible pause controls.
- Add background jobs for aggregation and scheduled reports.
- Add an LLM provider abstraction with data minimisation, user consent, explainable output and a rules-based fallback.
- Add integration OAuth flows, encrypted token storage, webhook verification and retry handling.
- Add retention policies, audit logs, request quotas, monitoring and integration-specific tests.

## Environment variables
See `.env.example`. Production requires a strong random `JWT_SECRET`, exact frontend `CORS_ORIGIN`, non-default demo credentials, persistent storage, and disabled demo login.
