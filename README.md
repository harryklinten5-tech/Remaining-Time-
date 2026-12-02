# Shift Tracker (React)

Migrated from a single HTML file to React + Vite.

## Run locally

```sh
npm install
npm run dev
```

## Daily data

- Shift entries are stored in browser localStorage on the current device and expire at local midnight.
- Time inputs validate hours/minutes and support HH:MM or HH.MM. Clock input validates 12-hour AM/PM or 24-hour format.
- With a shift start time, estimated end is start plus shift length. Without it, remaining duration counts down from now.

## Sync your Keka timesheet (no Developer API)

1. Install the unpacked extension using [the extension guide](chrome-extension/README.md).
2. Open Remaining Time in a Chrome tab. The local Vite default is `http://localhost:5173`.
3. Sign in to Keka in another tab and open your own Timesheet page and required date range.
4. Make the Keka tab active, click the extension, confirm the Remaining Time app URL, and choose **Sync visible timesheet**.
5. Allow Chrome's app-origin permission on first use. Synced rows appear in Remaining Time automatically.

The extension reads only the visible table after you click sync. It does not read passwords, cookies, or session tokens, and it does not call Keka APIs. If Keka paginates the timesheet, sync each visible page/range separately.

## Privacy and limitations

- No Keka Developer API, OAuth credentials, private endpoints, or background Keka access are used.
- The extension sends the extracted rows directly to the open Remaining Time tab. The app stores imported records in this browser's localStorage; nothing is uploaded to a server.
- The extension's table reader depends on the Keka UI layout used by your organization. Verify imported dates and hours, and share a redacted screenshot if the visible table cannot be recognized.
- This is user-triggered sync, not automatic scheduled sync. Chrome must be open and you initiate each sync.
