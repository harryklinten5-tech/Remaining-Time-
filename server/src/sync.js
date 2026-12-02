import { config } from './config.js';
import { initializeDatabase, pool, upsertAttendance } from './db.js';
import { getAttendancePage } from './keka.js';

function isoDate(date) {
  return date.toISOString();
}

export async function syncKekaAttendance() {
  await initializeDatabase();
  const run = await pool.query(
    "INSERT INTO sync_runs (provider, status) VALUES ('keka-attendance', 'running') RETURNING id"
  );
  const runId = run.rows[0].id;

  try {
    const to = new Date();
    const from = new Date(to.getTime() - config.syncLookbackDays * 24 * 60 * 60 * 1000);
    let pageNumber = 1;
    let synced = 0;
    let totalPages = 1;

    do {
      const payload = await getAttendancePage({
        from: isoDate(from),
        to: isoDate(to),
        pageNumber,
        pageSize: 200
      });
      const records = Array.isArray(payload.data) ? payload.data : [];
      await upsertAttendance(records);
      synced += records.length;
      totalPages = Number(payload.totalPages || payload.pagination?.totalPages || (records.length < 200 ? pageNumber : pageNumber + 1));
      pageNumber += 1;
    } while (pageNumber <= totalPages);

    await pool.query(
      "UPDATE sync_runs SET status = 'success', records_synced = $1, completed_at = NOW() WHERE id = $2",
      [synced, runId]
    );
    return { runId, synced };
  } catch (error) {
    await pool.query(
      "UPDATE sync_runs SET status = 'failed', error = $1, completed_at = NOW() WHERE id = $2",
      [String(error.message || error).slice(0, 2000), runId]
    );
    throw error;
  }
}
