# Shift Tracker (React)

Migrated from a single HTML file to React + Vite.

## Run locally

```sh
npm install
npm run dev
```

## Daily data

- Entries are stored in browser localStorage on the current device.
- The entry is scoped to the browser's local calendar date and is cleared when that date changes, including when the app is reopened after midnight.
- Time inputs validate hours/minutes and support HH:MM or HH.MM. Clock input validates 12-hour AM/PM or 24-hour format.
- With a shift start time, estimated end is start plus shift length. Without it, remaining duration counts down from now.

## Keka bookmarklet

The Keka integration is a browser bookmarklet. In the app, choose **Add Keka bookmark** and drag the **Remaining Time** tile onto your desktop browser's bookmarks bar. Open Keka and click the saved bookmark to show the floating shift widget.

If the browser does not support dragging links to the bookmarks bar (common on mobile), use **Copy for manual mobile setup** and create a bookmark named **Remaining Time** in the browser's bookmark manager, pasting the copied action into its URL field. The JavaScript is not displayed in the app.

The bookmark captures the current shift settings when it is added. Re-add it after changing the tracker settings. The widget stores its own settings in Keka-origin local storage and does not read or modify Keka attendance records.

