import { config } from './config.js';

let cachedToken;
let tokenExpiresAt = 0;

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) return cachedToken;

  const response = await fetch(`${config.kekaBaseUrl}/connect/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      'User-Agent': 'Remaining-Time-Keka-Sync'
    },
    body: new URLSearchParams({
      grant_type: 'kekaapi',
      scope: 'kekaapi',
      client_id: config.kekaClientId,
      client_secret: config.kekaClientSecret,
      api_key: config.kekaApiKey
    })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.access_token) {
    throw new Error(`Keka token request failed (${response.status}): ${payload.error_description || payload.message || 'Unknown error'}`);
  }

  cachedToken = payload.access_token;
  tokenExpiresAt = Date.now() + Number(payload.expires_in || 3600) * 1000;
  return cachedToken;
}

export async function getAttendancePage({ from, to, pageNumber = 1, pageSize = 200 }) {
  const token = await getAccessToken();
  const url = new URL(`${config.kekaBaseUrl}/api/v1/time/attendance`);
  url.searchParams.set('from', from);
  url.searchParams.set('to', to);
  url.searchParams.set('pageNumber', String(pageNumber));
  url.searchParams.set('pageSize', String(Math.min(pageSize, 200)));

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'Remaining-Time-Keka-Sync'
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.succeeded === false) {
    throw new Error(`Keka attendance request failed (${response.status}): ${payload.message || payload.errors?.join(', ') || 'Unknown error'}`);
  }
  return payload;
}
