# Remaining Time — Keka Chrome Sync

This unpacked Chrome extension reads the **visible attendance or timesheet rows** in your active Keka tab and sends those rows directly to an open Remaining Time app tab. No export file or upload step is required.

## Install in Chrome

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select the `chrome-extension` folder.
5. Pin **Remaining Time — Keka Sync** to the toolbar.
6. After updating an existing installation, click **Reload** on the extension's card.

## Use

1. Open Remaining Time in one Chrome tab (local Vite default: `http://localhost:5173`).
2. Sign in to Keka yourself in another Chrome tab and open your Attendance dashboard or Timesheet page.
3. Make the Keka tab active, click the extension, confirm the Remaining Time app URL, and choose **Sync visible attendance / timesheet**.
4. Allow Chrome's app-origin permission on first use.
5. Switch back to Remaining Time. Synced rows appear in the Keka sync section.

For the Keka Attendance dashboard, the extension recognizes responsive day rows and uses the first duration column (Effective Hours); Break Hours and Gross Hours are not treated as worked time. Missing-swipe and weekly-off rows without effective hours are skipped. If Keka paginates or lazy-loads dates, sync each visible page/range separately.

## Privacy and limitations

- No Keka Developer API, private endpoints, OAuth credentials, passwords, cookies, or session tokens are used or read.
- The extension only reads the visible Keka page after you click the sync button.
- Chrome requests access to the specific Remaining Time origin entered in the popup. You can revoke this permission in Chrome extension settings.
- Timesheet rows are passed directly to the open app tab and saved in that browser's localStorage; no server upload is involved.
- Keka's UI differs between organizations. Verify imported dates and effective hours against the page before relying on the data. If extraction fails, share a screenshot with popovers closed and the date/hour columns visible.
- This is user-triggered sync, not unattended scheduled sync. Chrome must be open and you initiate each sync.
