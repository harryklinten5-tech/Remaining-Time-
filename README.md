# Shift Tracker (React)

Migrated from a single HTML file to React + Vite.

## Run the frontend locally

```sh
npm install
npm run dev
```

## Daily data

- Entries are stored in browser localStorage on the current device.
- The entry is scoped to the browser's local calendar date and is cleared when that date changes, including when the app is reopened after midnight.
- Time inputs validate hours/minutes and support HH:MM or HH.MM. Clock input validates 12-hour AM/PM or 24-hour format.
- With a shift start time, estimated end is start plus shift length. Without it, remaining duration counts down from now.

## Keka synchronization service

A separate Node.js service under `server/` can sync authorized Keka attendance records to PostgreSQL on a daily schedule. See [server/README.md](server/README.md) for setup, Keka admin prerequisites, environment variables, API routes, and security requirements.

The service is not enabled by the frontend by default. Keka credentials must only be configured in the backend deployment environment.
