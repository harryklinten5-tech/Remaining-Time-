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

## Keka bookmarklet

- Open **Add Keka bookmark** in the app and copy the bookmarklet into a browser bookmark's URL field.
- Open your signed-in Keka workspace, preferably the Attendance Logs page, then run the bookmark.
- The bookmarklet makes a read-only, same-origin request to Keka's attendance summary API using the existing signed-in browser session.
- It reads the day's effective hours, shift target, break duration and attendance punches. It refreshes from Keka every 30 seconds and updates the countdown every second.
- The active session is detected by comparing the latest IN punch with the latest completed OUT pair. This handles Keka's extra status events after an IN punch.
- It does not send attendance data to the Remaining Time app or write attendance changes to Keka.
- If the bookmarklet code changes, delete the old bookmark and create it again because saved bookmarks do not update automatically.

If your browser blocks JavaScript bookmarks (some mobile browsers do), use a supported desktop browser or move to a browser extension.
