# Remaining Time — Keka Chrome Sync

This unpacked Chrome extension reads the **visible timesheet table** in your active Keka tab and sends those rows directly to an open Remaining Time app tab. No export file or upload step is required.

## Install in Chrome

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select the `chrome-extension` folder.
5. Pin **Remaining Time — Keka Sync** to the toolbar.

After updating an existing installation, click **Reload** on the extension's card.

## Use

1. Open Remaining Time in one Chrome tab (local Vite default: `http://localhost:5173`).
2. Sign in to Keka yourself in another Chrome tab and open your own Timesheet page/date range.
3. Make the Keka tab active, click the extension, and confirm the Remaining Time app URL in the popup.
4. Click **Sync visible timesheet**. On first use, Chrome asks permission for the app origin; allow it to continue.
5. Switch back to Remaining Time. The synced rows appear in the Keka sync section.

The extension reads only table cells currently rendered in the active Keka tab. Navigate/paginate through Keka and sync each page/range if Keka does not render all entries at once.

## Privacy and limitations

- No Keka Developer API, private endpoints, OAuth credentials, passwords, cookies, or session tokens are used or read.
- The extension only reads the visible Keka page after you click the sync button.
- Chrome requests access to the specific Remaining Time origin entered in the popup. You can revoke this permission in Chrome extension settings.
- Timesheet rows are passed directly to the open app tab and saved in that browser's localStorage; no server upload is involved.
- Keka's UI differs between organizations. If the table uses different headings or a non-table layout, the generic reader may need adjustment. Test with your own Keka page and verify dates/hours before relying on the imported values.
- This is user-triggered sync, not unattended scheduled sync. Chrome must be open and you initiate each sync.
