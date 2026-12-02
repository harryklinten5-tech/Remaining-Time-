import { useCallback, useEffect, useMemo, useState } from 'react';
import './KekaDemoPanel.css';

const API_BASE = (import.meta.env.VITE_KEKA_API_URL || 'https://remaining-time-keka-vqwvjbyzh-harryklinten5-7301s-projects.vercel.app').replace(/\/$/, '');
const TOKEN_KEY = 'remaining-time-keka-demo-token';
const DEFAULT_EMAIL = 'demo@remainingtime.app';
const DEFAULT_PASSWORD = 'Demo@12345';

async function request(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || `Request failed (${response.status})`);
  return payload;
}

function formatHours(minutes) {
  if (minutes == null) return 'In progress';
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(`${value}T00:00:00`));
}

export default function KekaDemoPanel() {
  const [email, setEmail] = useState(DEFAULT_EMAIL);
  const [password, setPassword] = useState(DEFAULT_PASSWORD);
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '');
  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [projects, setProjects] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [lastSynced, setLastSynced] = useState('');

  const projectNames = useMemo(
    () => Object.fromEntries(projects.map(project => [project.id, project.name])),
    [projects]
  );

  const loadData = useCallback(async activeToken => {
    const [me, overview, attendanceResult, timesheetResult, projectResult] = await Promise.all([
      request('/api/auth/me', { token: activeToken }),
      request('/api/keka/summary', { token: activeToken }),
      request('/api/keka/attendance', { token: activeToken }),
      request('/api/keka/timesheets', { token: activeToken }),
      request('/api/keka/projects', { token: activeToken })
    ]);
    setProfile(me.user);
    setSummary(overview.data);
    setAttendance(attendanceResult.data || []);
    setTimesheets(timesheetResult.data || []);
    setProjects(projectResult.data || []);
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setBusy(true);
    loadData(token)
      .catch(err => {
        if (!active) return;
        sessionStorage.removeItem(TOKEN_KEY);
        setToken('');
        setProfile(null);
        setError(err.message || 'Could not load demo data.');
      })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [token, loadData]);

  async function handleLogin(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await request('/api/auth/login', { method: 'POST', body: { email, password } });
      sessionStorage.setItem(TOKEN_KEY, result.token);
      setProfile(result.user);
      setToken(result.token);
      setNotice('Signed in. Seeded demo data is ready.');
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSync() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await request('/api/keka/sync', { token, method: 'POST' });
      await loadData(token);
      setLastSynced(result.syncedAt || new Date().toISOString());
      setNotice(`Demo sync completed: ${result.counts?.attendance || 0} attendance records, ${result.counts?.timesheets || 0} timesheet entries, ${result.counts?.projects || 0} projects.`);
    } catch (err) {
      setError(err.message || 'Sync failed.');
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
    setProfile(null);
    setSummary(null);
    setAttendance([]);
    setTimesheets([]);
    setProjects([]);
    setLastSynced('');
    setError('');
    setNotice('Signed out of the demo account.');
  }

  return (
    <section className="keka-panel" aria-labelledby="keka-title">
      <div className="keka-heading">
        <div>
          <p className="keka-eyebrow">HRMS DATA CONNECTOR</p>
          <h2 id="keka-title">Keka demo connection</h2>
          <p className="keka-subtitle">Explore seeded employee, attendance and timesheet data without connecting to a real Keka account.</p>
        </div>
        <span className="keka-demo-badge">DEMO DATA</span>
      </div>

      {!token ? (
        <form className="keka-login" onSubmit={handleLogin}>
          <div className="keka-login-copy">
            <strong>Sign in to the demo workspace</strong>
            <span>Use the prefilled demo account to load sample HRMS records.</span>
          </div>
          <label>Email address
            <input type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required />
          </label>
          <label>Password
            <input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required />
          </label>
          <button className="keka-primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in to demo'}</button>
        </form>
      ) : (
        <>
          <div className="keka-account">
            <div className="keka-avatar">{(profile?.firstName || 'D').slice(0, 1)}{(profile?.lastName || 'E').slice(0, 1)}</div>
            <div className="keka-account-info">
              <strong>{profile?.fullName || 'Demo employee'}</strong>
              <span>{profile?.designation || 'Employee'} · {profile?.department || 'Department'}</span>
              <span>{profile?.email}</span>
            </div>
            <button className="keka-text-button" type="button" onClick={handleLogout}>Sign out</button>
          </div>

          {summary && (
            <div className="keka-stats">
              <div><strong>{summary.attendanceDays}</strong><span>Attendance days</span></div>
              <div><strong>{summary.totalWorkedHours}h</strong><span>Recorded hours</span></div>
              <div><strong>{summary.timesheetEntries}</strong><span>Timesheet entries</span></div>
              <div><strong>{summary.pendingTimesheets}</strong><span>Pending approval</span></div>
            </div>
          )}

          <div className="keka-sync-row">
            <div><strong>Seeded HRMS records</strong><span>{lastSynced ? `Last synced ${new Date(lastSynced).toLocaleString()}` : 'Sample data loaded from the demo API'}</span></div>
            <button className="keka-primary" type="button" onClick={handleSync} disabled={busy}>{busy ? 'Working…' : 'Sync demo data'}</button>
          </div>

          <div className="keka-data-section">
            <div className="keka-section-title"><strong>Attendance</strong><span>{attendance.length} records</span></div>
            <div className="keka-table-wrap">
              <table className="keka-table">
                <thead><tr><th>Date</th><th>Check in</th><th>Check out</th><th>Worked</th></tr></thead>
                <tbody>{attendance.slice().reverse().map(item => (
                  <tr key={item.id}><td>{formatDate(item.date)}</td><td>{item.checkIn}</td><td>{item.checkOut || '—'}</td><td>{formatHours(item.workedMinutes)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </div>

          <div className="keka-data-section">
            <div className="keka-section-title"><strong>Timesheets</strong><span>{timesheets.length} entries</span></div>
            <div className="keka-timesheet-list">
              {timesheets.slice().reverse().map(item => (
                <article className="keka-timesheet" key={item.id}>
                  <div><strong>{item.description}</strong><span>{formatDate(item.date)} · {projectNames[item.projectId] || 'Project'}</span></div>
                  <div className="keka-timesheet-meta"><strong>{formatHours(item.minutes)}</strong><span className={`keka-status ${item.approvalStatus.toLowerCase()}`}>{item.approvalStatus}</span></div>
                </article>
              ))}
            </div>
          </div>
        </>
      )}

      {busy && token && <p className="keka-feedback" role="status">Loading demo records…</p>}
      {error && <p className="keka-feedback error" role="alert">{error}</p>}
      {notice && <p className="keka-feedback success" role="status">{notice}</p>}
      <p className="keka-disclaimer">Demo environment only · All records are synthetic · No live Keka account is accessed</p>
    </section>
  );
}
