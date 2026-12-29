# Remaining Time for Keka — Chrome extension

This Manifest V3 extension waits for Keka's Angular Attendance Logs component, reads today's rendered attendance row, and injects a small Remaining Time widget into the same tab.

## Install locally

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose this repository's `extension` folder.
6. Open your signed-in Keka workspace and navigate to **Me → Attendance → Logs & Requests → Attendance Log**.
7. The widget appears after Keka inserts today's attendance row into the DOM.
8. Click the extension icon to configure the required effective-hours target (default: 8 hours).

## DOM mapping

The reader uses the structure verified in the supplied Keka HTML sample:

- Root component: `employee-attendance-logs`
- Current-day row: `.attendance-logs-row.ng-star-inserted`
- Date cell: `.w-250`
- Header labels: `.card-header label.w-50`
- Row values: `.w-50` cells mapped by those header labels:
  - Effective Hours
  - Break Taken
  - Gross Hours
  - Arrival

It waits for the row whose date matches the browser's local date. It does not accidentally use yesterday's row when today's row is missing.

## Calculation

`remaining effective time = required effective duration - today's effective hours`

Gross hours and break taken are displayed for context but are not added to effective hours. Estimated finish is labelled as an estimate and assumes no additional breaks.

## Privacy and limits

- Reads only values already rendered in the current Keka page DOM.
- Makes no Keka API, fetch, XHR, or backend requests.
- Does not read cookies, tokens, or local Keka storage.
- Does not write to or change Keka attendance data.
- Attendance data stays in the current browser tab; only the configured target duration is stored using Chrome extension local storage.
- The countdown is a remaining effective-duration value, not a second-by-second live work clock. It refreshes when Keka changes the visible DOM or when the user presses Refresh.
- If Keka changes its DOM, use **Show detected values** to inspect the row and update the selectors.

The extension is currently a locally installable developer build, not a published Chrome Web Store listing.