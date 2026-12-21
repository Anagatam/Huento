import fs from 'node:fs';
import path from 'node:path';

const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

export function validateIndexNowPayload(payload, publicDir = null) {
  const errors = [];
  if (!payload || typeof payload !== 'object') errors.push('Payload must be a JSON object.');
  if (!payload?.host) errors.push('Missing host.');
  if (!payload?.key || !/^[a-zA-Z0-9-]{8,128}$/.test(String(payload.key))) errors.push('Invalid IndexNow key.');
  if (!payload?.keyLocation || !String(payload.keyLocation).startsWith('https://')) errors.push('keyLocation must be HTTPS.');
  if (!Array.isArray(payload?.urlList) || payload.urlList.length === 0) errors.push('urlList must contain at least one URL.');
  if (publicDir && payload?.key) {
    const keyFile = path.join(publicDir, `${payload.key}.txt`);
    if (!fs.existsSync(keyFile)) {
      errors.push(`Key file missing locally: ${keyFile}`);
    } else if (fs.readFileSync(keyFile, 'utf8').trim() !== payload.key) {
      errors.push(`Key file contents do not match payload key: ${keyFile}`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export async function runIndexNow(flags) {
  const payloadPath = flags.payload || 'public/indexnow-payload.json';
  const payload = JSON.parse(fs.readFileSync(String(payloadPath), 'utf8'));
  const check = validateIndexNowPayload(payload, flags['public-dir'] || path.dirname(String(payloadPath)));

  if (!check.valid) {
    console.error(JSON.stringify({ tool: 'colopha indexnow', valid: false, errors: check.errors }, null, 2));
    process.exitCode = 1;
    return check;
  }

  if (!flags.submit) {
    const result = {
      tool: 'colopha indexnow',
      mode: 'dry-run',
      valid: true,
      endpoint: INDEXNOW_ENDPOINT,
      urlCount: payload.urlList.length,
      note: 'Dry-run passed. Pass --submit after deploying your site and key file to push URLs to Bing/Copilot, Yandex, Seznam & Naver.'
    };
    console.log(JSON.stringify(result, null, 2));
    return result;
  }

  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000)
  });
  const out = {
    tool: 'colopha indexnow',
    mode: 'submit',
    endpoint: INDEXNOW_ENDPOINT,
    status: res.status,
    ok: res.status >= 200 && res.status < 300
  };
  console.log(JSON.stringify(out, null, 2));
  if (!out.ok) process.exitCode = 1;
  return out;
}
