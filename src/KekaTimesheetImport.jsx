import { useEffect, useState } from 'react';

const STORAGE_KEY = 'remaining-time-keka-timesheet-v1';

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
        setMessage('Keka sync did not contain any timesheet entries.');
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
        setMessage('No valid date and hours entries were found. Check the visible Keka table columns.');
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
        setMessage(`Synced ${rows.length} timesheet entries from Keka.`);
      } catch {
        setMessage('Could not save the Keka timesheet in this browser. Check available storage.');
      }
    }

    window.addEventListener('remaining-time:keka-sync', receiveKekaSync);
    return () => window.removeEventListener('remaining-time:keka-sync', receiveKekaSync);
  }, []);

  function clearImport() {
    localStorage.removeItem(STORAGE_KEY);
    setImported(null);
    setMessage('Synced timesheet data cleared from this device.');
  }

  return <section className="keka-import" aria-labelledby="keka-import-title">
    <div className="keka-import-heading">
      <div>
        <p className="eyebrow">KEKA TIMESHEET</p>
        <h2 id="keka-import-title">Keka sync</h2>
        <p>Open your logged-in Keka Timesheet in Chrome, then use the Remaining Time extension to sync the visible entries directly here.</p>
      </div>
      <span className="keka-mark" aria-hidden="true">K</span>
    </div>

    <ol className="import-steps">
      <li>Keep this Remaining Time app open in a Chrome tab.</li>
      <li>In another tab, sign in to Keka and open your own Timesheet page and required date range.</li>
      <li>Click the Remaining Time extension and choose <strong>Sync visible timesheet</strong>.</li>
      <li>Return to this page. Synced entries appear below automatically.</li>
    </ol>

    <p className="import-hint">No file export or upload is needed. Sync runs only when you click the extension and reads the visible Keka table.</p>
    {message && <p className="import-message" role="status">{message}</p>}

    {imported && <>
      <div className="import-summary">
        <div><strong>{imported.rows.length}</strong><span>entries synced</span></div>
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
    <p className="privacy">Timesheet entries are stored locally in this browser. They are not uploaded to a server.</p>
  </section>;
}
