# Remaining Time (React)

A local-first shift tracker built with React and Vite.

## Run the web app

```sh
npm install
npm run dev
npm run build
```

## Daily data

- Manual tracker entries are stored in browser localStorage on the current device.
- Entries are scoped to the browser's local calendar date and cleared when that date changes.
- Time inputs validate hours/minutes and support HH:MM or HH.MM.

## Keka Chrome extension

The Manifest V3 extension lives in `extension/`.

1. Download the repository ZIP from GitHub and extract it.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the extracted `extension` folder.
5. Open the signed-in Keka workspace and navigate to **Me → Attendance → Logs & Requests → Attendance Log**.
6. The widget appears automatically after Keka inserts today's Angular attendance row.
7. Click the extension icon to configure the required effective-hours target (default: 8 hours).

### Verified DOM mapping

The reader is based on the supplied Keka HTML sample:

- Root: `employee-attendance-logs`
- Row: `.attendance-logs-row.ng-star-inserted`
- Date: `.w-250`
- Column labels: `.card-header label.w-50`
- Row values: `.w-50` cells mapped by header label (Effective Hours, Break Taken, Gross Hours, Arrival)

The extension waits for the row matching the browser's current local date. It will not silently use yesterday's row if today's row has not appeared.

### Calculation

`remaining effective time = required effective duration - today's effective hours`

Gross hours and break taken are shown for context and are not added to effective hours. Estimated finish assumes no additional breaks.

### Privacy and limitations

- Reads only attendance values already rendered in the current Keka page DOM.
- Makes no Keka API, fetch, XHR, or backend requests.
- Does not read cookies, tokens, or Keka local storage.
- Does not modify Keka attendance data.
- Attendance data is processed in the current browser tab. Only the configured required-hours target is saved in Chrome extension local storage.
- The displayed remaining value is remaining effective duration, not a second-by-second work clock. It refreshes when Keka changes the DOM or when Refresh is clicked.
- If Keka changes its DOM structure, use **Show detected values** to inspect the current row and adjust selectors.

This is a locally installable developer extension, not yet a Chrome Web Store release.
