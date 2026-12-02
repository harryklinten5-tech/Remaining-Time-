import { useEffect, useState } from 'react';

const STORAGE_KEY = 'remaining-time-keka-timesheet-v1';
const EXTENSION_GUIDE = 'https://github.com/harryklinten5-tech/Remaining-Time-/tree/feature/keka-chrome-extension-sync/chrome-extension';

function loadImported() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return Array.isArray(saved?.rows) ? saved : null;
  } catch {
    return null;
  }
}

export default function KekaTimesheetImport() {
  const [imported, setImported] = useState(loadImported);
  const [message, setMessage] = useState('');

  useEffect(() => {
    function receiveKekaSync(event) {
      const incoming = event.detail;
      if (!Array.isArray(incoming?.data) || !incoming.data.length) {
        setMessage('Keka did not send any attendance or timesheet rows. Keep the Keka page open and try again.');
        return;
      }

      const rows = incoming.data.map(row => ({
        date: String(row.date ?? '').trim(),
        project: String(row.project ?? '').trim(),
        task: String(row.task ?? '').trim(),
        hours: String(row.hours ?? '').trim(),
        employee: String(row.employee ?? '').trim()
      })).filter(row => row.date && row.hours);

      if (!rows.length) {
        setMessage('Keka data was received, but no rows had both a date and hours value.');
        return;
      }

      const result = {
        fileName: 'Keka browser sync',
        importedAt: new Date().toISOString(),
        rows
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
        setImported(result);
        setMessage(`Successfully received ${rows.length} Keka entries.`);
      } catch {
        setMessage('Could not save Keka data in this browser. Check available storage.');
      }
    }

    window.addEventListener('remaining-time:keka-sync', receiveKekaSync);
    return () => window.removeEventListener('remaining-time:keka-sync', receiveKekaSync);
  }, []);

  function clearImport() {
    localStorage.removeItem(STORAGE_KEY);
    setImported(null);
    setMessage('Synced Keka data cleared from this device.');
  }

  return <section className="keka-import" aria-labelledby="keka-import-title">
    <div className="keka-import-heading">
      <div>
        <p className="eyebrow">OPTIONAL INTEGRATION</p>
        <h2 id="keka-import-title">Connect Keka attendance</h2>
        <p>There is no built-in “Sync to Remaining Time” button inside Keka. This connection uses our separate Chrome extension to transfer the data you can already see in Keka.</p>
      </div>
      <span className="keka-mark" aria-hidden="true">K</span>
    </div>

    <div className="import-instructions">
      <h3>What you need</h3>
      <p><strong>A Windows or Mac computer with desktop Google Chrome.</strong> The extension workflow does not run in regular Android Chrome or inside the Keka mobile app.</p>
      <h3>Set it up once</h3>
      <ol className="import-steps">
        <li>Download this repository's branch ZIP and extract it on your computer.</li>
        <li>Open <code>chrome://extensions</code> in desktop Chrome and switch on <strong>Developer mode</strong>.</li>
        <li>Click <strong>Load unpacked</strong> and select the extracted <code>chrome-extension</code> folder. Pin the Remaining Time extension.</li>
      </ol>
      <p><a href="https://github.com/harryklinten5-tech/Remaining-Time-/archive/refs/heads/feature/keka-chrome-extension-sync.zip" target="_blank" rel="noreferrer">Download extension project ZIP</a> · <a href={EXTENSION_GUIDE} target="_blank" rel="noreferrer">View installation guide</a></p>
      <h3>Sync whenever you need it</h3>
      <ol className="import-steps">
        <li>Open Remaining Time in one Chrome tab.</li>
        <li>In another tab, sign in to Keka and open your Attendance or Timesheet page. Select the date range you want.</li>
        <li>Make the Keka tab active and click the pinned <strong>Remaining Time — Keka Sync</strong> extension.</li>
        <li>Enter your Remaining Time app URL in the extension (for local development, use <code>http://localhost:5173</code>) and click <strong>Sync visible attendance / timesheet</strong>.</li>
        <li>Allow Chrome's permission request. Return to this tab; the received entries appear below.</li>
      </ol>
    </div>

    <p className="import-hint"><strong>Important:</strong> Keka itself will not show a new button. You start the sync from the Chrome extension. Only rows currently visible on the Keka page can be read; this is a manual, click-to-sync process, not automatic scheduled sync. If you only have an Android phone, this extension method is not available in regular Chrome for Android.</p>
    {message && <p className="import-message" role="status">{message}</p>}

    {imported && <>
      <div className="import-summary">
        <div><strong>{imported.rows.length}</strong><span>entries received</span></div>
        <div><strong>{new Date(imported.importedAt).toLocaleString()}</strong><span>last sync</span></div>
      </div>
      <p className="import-filename">Source: {imported.fileName}</p>
      <div className="timesheet-table-wrap">
        <table className="timesheet-table">
          <thead><tr><th>Date</th><th>Project</th><th>Task</th><th>Hours</th></tr></thead>
          <tbody>
            {imported.rows.slice(0, 8).map((row, index) => <tr key={index}>
              <td>{row.date}</td><td>{row.project || '—'}</td><td>{row.task || '—'}</td><td>{row.hours}</td>
            </tr>)}
          </tbody>
        </table>
        {imported.rows.length > 8 && <p className="import-hint">Showing the first 8 of {imported.rows.length} synced entries.</p>}
      </div>
      <button className="secondary clear-import" type="button" onClick={clearImport}>Clear synced data</button>
    </>}
    <p className="privacy">Received entries are stored locally in this browser. They are not uploaded to a server.</p>
  </section>;
}
