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

## Import your Keka timesheet (no Developer API)

### Chrome extension

1. Follow [the extension installation guide](chrome-extension/README.md).
2. Sign in to Keka in Chrome and open your own Timesheet page and the required date range.
3. Click the extension and choose **Read visible timesheet**.
4. Save the generated JSON file.
5. In Remaining Time, choose **Import from Keka** and select the downloaded JSON file.

The extension reads table cells rendered in the active tab only after you click its button. It does not read passwords, cookies, or session tokens, and it does not call Keka APIs. If Keka paginates the timesheet, export each page/range separately.

### Manual file import

You can also select a Keka CSV, Excel (.xlsx/.xls), or JSON export directly. The importer maps common date, project, task, and logged-hours column names and previews the first eight entries.

## Privacy and limitations

- No Keka Developer API, OAuth credentials, private endpoints, or background Keka access are used.
- The extension downloads a local JSON file; Remaining Time stores imported records in this browser's localStorage. Nothing is uploaded to a server.
- The extension's table reader depends on the Keka UI layout used by your organization. If it cannot recognize the visible table, provide a redacted screenshot or sample export so the mapping can be adjusted.
- This is user-triggered import, not automatic scheduled sync. Chrome must be open and you initiate each export.
