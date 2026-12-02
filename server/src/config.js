import 'dotenv/config';

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT || 3001),
  databaseUrl: process.env.DATABASE_URL,
  kekaBaseUrl: (process.env.KEKA_BASE_URL || '').replace(/\/$/, ''),
  kekaClientId: process.env.KEKA_CLIENT_ID,
  kekaClientSecret: process.env.KEKA_CLIENT_SECRET,
  kekaApiKey: process.env.KEKA_API_KEY,
  syncCron: process.env.KEKA_SYNC_CRON || '0 2 * * *',
  syncLookbackDays: Number(process.env.KEKA_SYNC_LOOKBACK_DAYS || 7),
  timezone: process.env.TZ || 'Asia/Kolkata'
};

export function validateKekaConfig() {
  required('KEKA_BASE_URL');
  required('KEKA_CLIENT_ID');
  required('KEKA_CLIENT_SECRET');
  required('KEKA_API_KEY');
  required('DATABASE_URL');
}
