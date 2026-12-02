import express from 'express';
import cron from 'node-cron';
import { config, validateKekaConfig } from './config.js';
import { initializeDatabase, pool } from './db.js';
import { syncKekaAttendance } from './sync.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.get('/api/keka/attendance', async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 25)));
  const employee = typeof req.query.employee === 'string' ? req.query.employee.trim() : '';
  try {
    const result = await pool.query(
      `SELECT id, employee_identifier, employee_number, attendance_date, raw_data, synced_at
       FROM keka_attendance
       WHERE ($1 = '' OR employee_identifier ILIKE $1 OR employee_number ILIKE $1)
       ORDER BY attendance_date DESC NULLS LAST
       LIMIT $2 OFFSET $3`,
      [employee ? `%${employee}%` : '', pageSize, (page - 1) * pageSize]
    );
    res.json({ data: result.rows, page, pageSize });
  } catch (error) {
    res.status(500).json({ error: 'Unable to read synced attendance data.' });
  }
});

app.get('/api/keka/sync-status', async (_req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, started_at, completed_at, status, records_synced, error FROM sync_runs WHERE provider = $1 ORDER BY id DESC LIMIT 10',
      ['keka-attendance']
    );
    res.json({ runs: result.rows });
  } catch {
    res.status(500).json({ error: 'Unable to read sync status.' });
  }
});

// Restrict manual sync to a private server-side bearer token.
app.post('/api/keka/sync', async (req, res) => {
  const expected = process.env.SYNC_TRIGGER_TOKEN;
  const supplied = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!expected || supplied !== expected) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const result = await syncKekaAttendance();
    res.json({ status: 'success', ...result });
  } catch (error) {
    res.status(502).json({ error: 'Keka synchronization failed.' });
  }
});

async function start() {
  validateKekaConfig();
  await initializeDatabase();
  cron.schedule(config.syncCron, async () => {
    try {
      const result = await syncKekaAttendance();
      console.info('Keka sync completed', result);
    } catch (error) {
      console.error('Keka sync failed:', error.message);
    }
  }, { timezone: config.timezone });

  app.listen(config.port, () => console.info(`API listening on :${config.port}; Keka sync schedule: ${config.syncCron} (${config.timezone})`));
}

start().catch(error => {
  console.error(error);
  process.exit(1);
});
