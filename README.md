# Shift Tracker (React)

Migrated from a single HTML file to React + Vite.

## Run locally

```sh
npm install
npm run dev
```

## Daily data

- Manual tracker entries are stored in browser localStorage on the current device.
- Entries are scoped to the browser's local calendar date and cleared when that date changes.
- Time inputs validate hours/minutes and support HH:MM or HH.MM. Clock input validates 12-hour AM/PM or 24-hour format.

## Keka DOM integration

- Open **Add Keka bookmark** in the app and copy the bookmarklet into a browser bookmark's URL field.
- Open your signed-in Keka workspace on Attendance Logs and run the bookmark.
- Keka renders Attendance Logs as Angular `div` rows, not a standard HTML table. The bookmark reads `.attendance-logs-row` and its visible `.w-50` cells: Effective Hours, Break Taken, Gross Hours, and Arrival.\n- The required effective-hours target comes from the shift length configured in the Remaining Time app; the bookmark does not mistake Keka’s “Today (Flexible Timings) Duration” for a work target.
- It uses a MutationObserver to rescan when the page content changes and updates the countdown locally.
- It does not call Keka attendance APIs, use fetch/XHR, read cookies, send attendance data to a backend, or modify Keka.
- The DOM mapping follows the supplied Keka Attendance Logs sample. Use **Show captured text** in the overlay if your workspace renders a different structure.
- If the bookmarklet code changes, delete the old bookmark and create it again because saved bookmarks do not update automatically.

