import { validateKekaConfig } from './config.js';
import { syncKekaAttendance } from './sync.js';
import { pool } from './db.js';

try {
  validateKekaConfig();
  const result = await syncKekaAttendance();
  console.info('Keka sync completed:', result);
} catch (error) {
  console.error('Keka sync failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
