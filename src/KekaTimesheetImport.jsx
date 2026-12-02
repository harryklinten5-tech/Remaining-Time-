import { useRef, useState } from 'react';
import { parseKekaTimesheet } from './kekaTimesheet.js';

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
  const inputRef = useRef(null);
  const [imported, setImported] = useState(loadImported);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      const rows = await parseKekaTimesheet(file);
      const result = {
        fileName: file.name,
        importedAt: new Date().toISOString(),
        rows
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      setImported(result);
      setMessage(`Imported ${rows.length} timesheet entries successfully.`);
    } catch (error) {
      setMessage(error.message || 'Unable to import this file.');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  }

  function clearImport() {
    localStorage.removeItem(STORAGE_KEY);
    setImported(null);
    setMessage('Imported timesheet data cleared from this device.');
  }

  return <section className="keka-import" aria-labelledby="keka-import-title">
    <div className="keka-import-heading">
      <div>
        <p className="eyebrow">MANUAL TIMESHEET IMPORT</p>
        <h2 id="keka-import-title">Import from Keka</h2>
        <p>Export or share your own timesheet from Keka, then select the exported file here.</p>
      </div>
      <span className="keka-mark" aria-hidden="true">K</span>
    </div>

    <ol className="import-steps">
      <li>Open Keka and go to your own Timesheet.</li>
      <li>Choose the available export or share option for the required date range.</li>
      <li>Save the export to your phone, then select it below.</li>
    </ol>

    <input
      ref={inputRef}
      className="file-input-hidden"
      type="file"
      accept=".csv,.xlsx,.xls,.json,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
      onChange={handleFile}
    />
    <button className="primary import-button" type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
      {busy ? 'Importing…' : 'Choose Keka export file'}
    </button>
    <p className="import-hint">Supported formats: CSV, Excel (.xlsx/.xls), JSON. The app does not log in to Keka or access its private APIs.</p>

    {message && <p className="import-message" role="status">{message}</p>}

    {imported && <>
      <div className="import-summary">
        <div><strong>{imported.rows.length}</strong><span>entries imported</span></div>
        <div><strong>{new Date(imported.importedAt).toLocaleString()}</strong><span>last import</span></div>
      </div>
      <p className="import-filename">File: {imported.fileName}</p>
      <div className="timesheet-table-wrap">
        <table className="timesheet-table">
          <thead><tr><th>Date</th><th>Project</th><th>Task</th><th>Hours</th></tr></thead>
          <tbody>
            {imported.rows.slice(0, 8).map((row, index) => <tr key={index}>
              <td>{row.date}</td><td>{row.project || '—'}</td><td>{row.task || '—'}</td><td>{row.hours}</td>
            </tr>)}
          </tbody>
        </table>
        {imported.rows.length > 8 && <p className="import-hint">Showing the first 8 of {imported.rows.length} imported entries.</p>}
      </div>
      <button className="secondary clear-import" type="button" onClick={clearImport}>Clear imported data</button>
    </>}
    <p className="privacy">Your imported timesheet stays in this browser on this device. It is not uploaded to a server.</p>
  </section>;
}
