#!/usr/bin/env node
/**
 * Promotes an already-uploaded Google Play Internal testing versionCode
 * to the Production track using only Node.js built-in crypto + fetch (zero deps).
 *
 * Required env:
 *   GOOGLE_PLAY_SERVICE_ACCOUNT_JSON - raw JSON key contents
 *   PACKAGE_NAME                     - e.g. com.oldtechnologies.voltzity
 *   VERSION_CODE                     - integer versionCode string (e.g. "116")
 * Optional env:
 *   RELEASE_NAME                     - e.g. "0.0.2 (116)"
 *   TARGET_TRACK                     - defaults to "production"
 */

import crypto from 'node:crypto';

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/androidpublisher',
      aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const signature = base64Url(signer.sign(sa.private_key));

  const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`OAuth token exchange failed (${res.status}): ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

async function playApi(token, method, path, body) {
  const res = await fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Play API ${method} ${path} failed (${res.status}): ${text}`);
  }
  return text ? JSON.parse(text) : {};
}

async function main() {
  const rawJson = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
  const packageName = process.env.PACKAGE_NAME;
  const versionCode = String(process.env.VERSION_CODE || '').trim();
  const targetTrack = process.env.TARGET_TRACK || 'production';
  const releaseName = process.env.RELEASE_NAME || versionCode;

  if (!rawJson) throw new Error('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON is missing.');
  if (!packageName) throw new Error('PACKAGE_NAME is missing.');
  if (!/^\d+$/.test(versionCode)) throw new Error(`Invalid VERSION_CODE: "${versionCode}"`);

  const sa = JSON.parse(rawJson);
  const token = await getAccessToken(sa);

  const edit = await playApi(token, 'POST', `/applications/${packageName}/edits`, {});
  console.log(`Created Play edit: ${edit.id}`);

  await playApi(token, 'PUT', `/applications/${packageName}/edits/${edit.id}/tracks/${targetTrack}`, {
    track: targetTrack,
    releases: [
      {
        name: releaseName,
        versionCodes: [versionCode],
        status: 'completed',
      },
    ],
  });

  const committed = await playApi(
    token,
    'POST',
    `/applications/${packageName}/edits/${edit.id}:commit`
  );
  console.log(`Promoted versionCode ${versionCode} (${releaseName}) to ${targetTrack}. Edit: ${committed.id}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
