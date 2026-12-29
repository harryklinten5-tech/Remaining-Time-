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

The **Add Keka bookmark** action generates a bookmarklet from the values currently entered in the tracker.

1. Open the tracker and choose **Add Keka bookmark**.
2. Copy the generated bookmark code.
3. Create a browser bookmark called **Remaining Time** and paste the code into its URL/address field.
4. Open your Keka workspace and click the bookmark. A small countdown widget appears in the bottom-right corner.
5. Use the widget fields to adjust shift length, completed time, start date, and start time. Its settings are saved in that browser's Keka site storage for the current local day.

The widget displays the live time remaining, estimated finish time, completed time, and a progress bar. Click its × control to remove it; click the bookmark again to toggle it off.

### Browser security and data boundaries

A bookmarklet cannot read another website's local storage. Therefore, the generated bookmark contains a snapshot of the tracker values at the time it is copied. If the tracker values change later, regenerate the bookmark code and update the saved bookmark. Changes made inside the Keka widget are stored separately under Keka's origin.

The bookmarklet runs only on keka.com and its subdomains. It renders inside a Shadow DOM overlay to avoid interfering with Keka's page styles. It does not call Keka APIs, scrape attendance data, change Keka records, or transmit data to a server. The widget is a personal display/calculator only.
