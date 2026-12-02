import pg from 'pg';
import { config } from './config.js';

const { Pool } = pg;
export const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
  max: 5,
  idleTimeoutMillis: 30_000
});

export async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS keka_attendance (
      id TEXT PRIMARY KEY,
      employee_identifier TEXT,
      employee_number TEXT,
      attendance_date TIMESTAMPTZ,
      raw_data JSONB NOT NULL,
      synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_keka_attendance_employee_date
      ON keka_attendance (employee_identifier, attendance_date DESC);
    CREATE TABLE IF NOT EXISTS sync_runs (
      id BIGSERIAL PRIMARY KEY,
      provider TEXT NOT NULL,
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      completed_at TIMESTAMPTZ,
      status TEXT NOT NULL,
      records_synced INTEGER NOT NULL DEFAULT 0,
      error TEXT
    );
  `);
}

export async function upsertAttendance(records) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const record of records) {
      if (!record?.id) continue;
      await client.query(
        `INSERT INTO keka_attendance (id, employee_identifier, employee_number, attendance_date, raw_data, synced_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET
           employee_identifier = EXCLUDED.employee_identifier,
           employee_number = EXCLUDED.employee_number,
           attendance_date = EXCLUDED.attendance_date,
           raw_data = EXCLUDED.raw_data,
           synced_at = NOW()`,
        [
          String(record.id),
          record.employeeIdentifier || record.employeeId || null,
          record.employeeNumber || null,
          record.attendanceDate || null,
          JSON.stringify(record)
        ]
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
