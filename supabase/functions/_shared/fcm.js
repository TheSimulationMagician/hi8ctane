// Notifications to the Android app (Firebase Cloud Messaging, HTTP v1), without dependencies, on WebCrypto, so it runs the
// same in the Supabase Edge Function (Deno) and in Node 20+.
//
// The key is a service account's JSON file (Firebase > Project settings > Service accounts > Generate new private key),
// pasted by the founder into the Edge Function's secrets as FCM_SERVICE_ACCOUNT. Until then the Android part waits.
import { b64u } from './webpush.js';

const C = globalThis.crypto.subtle;
const te = new TextEncoder();
const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';

export function fcmConfig(env) {
  let j; try { j = JSON.parse(env.FCM_SERVICE_ACCOUNT || 'null'); } catch (e) { return null; }
  if (!j || !j.project_id || !j.client_email || !j.private_key) return null;
  return { project: j.project_id, email: j.client_email, key: j.private_key, tokenUrl: j.token_uri || 'https://oauth2.googleapis.com/token', host: 'https://fcm.googleapis.com' };
}

function pem(p) { const r = atob(String(p).replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '').replace(/\s+/g, '')), o = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }

// our signed request for an access token (RS256), swapped at Google for a token that lasts an hour; kept for 50 minutes
let cached = null;
export async function fcmToken(cfg, f = fetch, now = Date.now()) {
  if (cached && cached.email === cfg.email && now - cached.at < 50 * 60 * 1000) return cached.token;
  const key = await C.importKey('pkcs8', pem(cfg.key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const iat = Math.floor(now / 1000), head = b64u(te.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const body = b64u(te.encode(JSON.stringify({ iss: cfg.email, scope: SCOPE, aud: cfg.tokenUrl, iat, exp: iat + 3600 })));
  const jwt = head + '.' + body + '.' + b64u(new Uint8Array(await C.sign('RSASSA-PKCS1-v1_5', key, te.encode(head + '.' + body))));
  const r = await f(cfg.tokenUrl, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }).toString() });
  if (!r.ok) throw new Error('google_token_' + r.status);
  const j = await r.json(); if (!j.access_token) throw new Error('google_token_empty');
  cached = { token: j.access_token, at: now, email: cfg.email };
  return cached.token;
}

// the message as the phone gets it. "crews" is the channel the app makes (native.js); data is what native.js opens on a tap
export function fcmMessage(token, q) {
  const n = { channel_id: 'crews', icon: 'ic_stat_hi8', color: '#FF2D78' };
  if (q.tag) n.tag = String(q.tag).slice(0, 64);
  return { message: { token, notification: { title: String(q.title || ''), body: String(q.body || '') }, data: { url: String(q.url || ''), ref: String(q.tag || '') },
    android: { priority: 'high', ttl: '21600s', notification: n } } };
}

// one message to one phone. Returns 'ok' | 'gone' (the app was removed: forget the token) | 'failed'
export async function sendFcm(t, q, cfg, opts = {}) {
  const f = opts.fetch || fetch; let r, txt = '';
  try {
    r = await f(cfg.host + '/v1/projects/' + encodeURIComponent(cfg.project) + '/messages:send',
      { method: 'POST', headers: { authorization: 'Bearer ' + await fcmToken(cfg, f), 'content-type': 'application/json' }, body: JSON.stringify(fcmMessage(t.token, q)) });
    txt = await r.text();
  } catch (e) { if (opts.debug) opts.debug('fcm', e.message || e); return 'failed'; }
  if (r.status === 200) return 'ok';
  if (opts.debug) opts.debug('fcm', r.status, txt.slice(0, 200));
  if (r.status === 401) cached = null;
  if (/UNREGISTERED|SENDER_ID_MISMATCH/.test(txt)) return 'gone';
  return 'failed';
}
