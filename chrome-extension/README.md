# Remaining Time — Keka Chrome Sync

This unpacked Chrome extension reads the **visible timesheet table** in the active Keka tab and exports those rows as JSON for the existing Remaining Time importer.

## Install in Chrome

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select the `chrome-extension` folder.
5. Pin **Remaining Time — Keka Sync** to the toolbar.

## Use

1. Sign in to Keka yourself in Chrome.
2. Navigate to your own Timesheet page and open the date range/table you want to import.
3. Click the extension icon, then **Read visible timesheet**.
4. Save the generated JSON file.
5. Open Remaining Time and use **Choose Keka export file** to import the JSON.

The extension only reads table cells currently rendered in the active tab. Navigate/paginate through Keka and export each page/range if Keka does not render all entries at once.

## Privacy and limitations

- No Keka Developer API, private endpoints, OAuth credentials, passwords, cookies, or session tokens are used or read.
- The extension requests only `activeTab`, `scripting`, and `downloads) permissions. It runs extraction only after you click the button.
- Data is saved as a local JSON download and is not sent to a server.
- Keka's UI differs between organizations and may use a layout this generic table reader cannot recognize. If extraction fails, share a redacted screenshot or sample export so the column mapping can be adjusted.
- This is a user-triggered export, not a background or scheduled sync. Chrome must be open and you must initiate each export.
