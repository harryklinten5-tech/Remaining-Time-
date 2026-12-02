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

1. Open the Keka mobile app and navigate to your own Timesheet.
2. Use the export/share option available in your Keka app/account to export the required date range.
3. Save the exported file on your phone.
4. In Remaining Time, choose **Import from Keka** and select that file.

Supported import formats are CSV, Excel (.xlsx/.xls), and JSON. The importer maps common date, project, task, and logged-hours column names and previews the first eight entries. If Keka only shares a PDF or image in your tenant, that format is not parsed by this importer; export CSV/Excel if Keka offers it, or the export format will need a separate parser.

No Keka login, API credentials, browser-session extraction, or background Keka access is used. The user explicitly chooses the exported file. Imported records are kept in this browser's localStorage and are not uploaded to a server. Re-import after exporting updated timesheet data.
