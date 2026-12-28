/**
 * Voltzity Cloudflare Worker entry point.
 * Powered by Better Auth + Cloudflare D1 (`voltzity-db`) + Brevo 6-digit OTP.
 * Non-`/api/*` requests fall through to Static Assets (`env.ASSETS`).
 */

import { createAuth, TRUSTED_ORIGINS } from './auth.js';
import {
  normalizeHandle,
  validateEmail,
  validateFullName,
  validatePassword,
  validateUsername,
} from './validation.js';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (TRUSTED_ORIGINS.includes(origin)) return true;
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowOrigin = isAllowedOrigin(origin) ? origin : 'https://voltzity.com';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Expose-Headers': 'set-auth-token',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function withCors(request, response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(corsHeaders(request))) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function jsonResponse(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(request),
    },
  });
}

function errorResponse(request, message, status = 400) {
  return jsonResponse(request, { error: message }, status);
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function getLinkedProviders(db, userId) {
  const { results } = await db
    .prepare('SELECT providerId FROM account WHERE userId = ?')
    .bind(userId)
    .all();
  const mapped = (results || []).map((r) =>
    r.providerId === 'credential' ? 'password' : r.providerId
  );
  return Array.from(new Set(mapped));
}

async function serializeUser(db, row) {
  const linkedProviders = await getLinkedProviders(db, row.id);
  const provider = linkedProviders.includes('google')
    ? 'google'
    : linkedProviders.includes('facebook')
      ? 'facebook'
      : 'password';
  return {
    uid: row.id,
    username: row.username || normalizeHandle(String(row.email || 'user').split('@')[0]),
    name: row.name,
    email: row.email,
    provider,
    linkedProviders: linkedProviders.length ? linkedProviders : [provider],
    hasChangedUsername: Boolean(row.hasChangedUsername),
    emailVerified: Boolean(row.emailVerified),
    role: row.role || 'free',
    createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString(),
  };
}

async function requireSession(request, env, ctx) {
  const auth = createAuth(env, ctx);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.id) return null;
  const row = await env.DB.prepare('SELECT * FROM user WHERE id = ?').bind(session.user.id).first();
  return row ? { user: row, auth } : null;
}

async function verifyGoogleToken(idToken, accessToken) {
  if (idToken) {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.email || data.email_verified === 'false') return null;
    return {
      providerAccountId: String(data.sub || data.email),
      email: String(data.email).toLowerCase(),
      name: data.name || data.email.split('@')[0],
    };
  }
  if (accessToken) {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.email) return null;
    return {
      providerAccountId: String(data.sub || data.email),
      email: String(data.email).toLowerCase(),
      name: data.name || data.email.split('@')[0],
    };
  }
  return null;
}

async function verifyFacebookToken(accessToken) {
  if (!accessToken) return null;
  const res = await fetch(
    `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(accessToken)}`
  );
  if (!res.ok) return null;
  const data = await res.json();
  if (!data.id) return null;
  return {
    providerAccountId: String(data.id),
    email: data.email ? String(data.email).toLowerCase() : `fb_${data.id}@users.voltzity.com`,
    name: data.name || 'Voltzity User',
  };
}

async function allocateUniqueHandle(db, preferred) {
  const base = normalizeHandle(preferred).slice(0, 7);
  const candidateBase = base.length >= 4 ? base : `${base}user`.slice(0, 7);
  const existing = await db.prepare('SELECT 1 FROM user WHERE username = ?').bind(candidateBase).first();
  if (!existing) return candidateBase;
  for (let i = 0; i < 6; i++) {
    const suffix = String(Math.floor(10 + Math.random() * 89));
    const candidate = `${candidateBase.slice(0, 5)}${suffix}`;
    const taken = await db.prepare('SELECT 1 FROM user WHERE username = ?').bind(candidate).first();
    if (!taken) return candidate;
  }
  return `${candidateBase.slice(0, 4)}${Date.now().toString(36).slice(-3)}`;
}

async function createBetterAuthSession(db, userId) {
  const id = crypto.randomUUID();
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const token = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  await db
    .prepare(
      'INSERT INTO session (id, expiresAt, token, createdAt, updatedAt, userId) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .bind(id, expiresAt, token, now, now, userId)
    .run();
  return token;
}

async function handleNativeOAuth(request, env, ctx, isLink) {
  const body = await readJson(request);
  if (!body) return errorResponse(request, 'Invalid JSON body.');

  const provider = body.provider;
  if (provider !== 'google' && provider !== 'facebook') {
    return errorResponse(request, 'Unsupported OAuth provider.');
  }

  const verified =
    provider === 'google'
      ? await verifyGoogleToken(body.idToken, body.accessToken)
      : await verifyFacebookToken(body.accessToken);

  if (!verified) {
    return errorResponse(request, `Could not verify ${provider} OAuth token.`, 401);
  }

  const db = env.DB;
  const now = Date.now();

  if (isLink) {
    const current = await requireSession(request, env, ctx);
    if (!current) return errorResponse(request, 'Authentication required.', 401);

    const existingAcct = await db
      .prepare('SELECT 1 FROM account WHERE userId = ? AND providerId = ?')
      .bind(current.user.id, provider)
      .first();
    if (!existingAcct) {
      await db
        .prepare(
          'INSERT INTO account (id, accountId, providerId, userId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .bind(crypto.randomUUID(), verified.providerAccountId, provider, current.user.id, now, now)
        .run();
    }
    await db
      .prepare('UPDATE user SET emailVerified = 1, updatedAt = ? WHERE id = ?')
      .bind(now, current.user.id)
      .run();
    const updated = await db.prepare('SELECT * FROM user WHERE id = ?').bind(current.user.id).first();
    return jsonResponse(request, { user: await serializeUser(db, updated) });
  }

  let userRow = await db.prepare('SELECT * FROM user WHERE email = ?').bind(verified.email).first();
  if (!userRow) {
    const userId = crypto.randomUUID();
    const handle = await allocateUniqueHandle(db, verified.email.split('@')[0] || 'user');
    await db
      .prepare(
        `INSERT INTO user (id, name, email, emailVerified, createdAt, updatedAt, username, displayUsername, role, hasChangedUsername)
         VALUES (?, ?, ?, 1, ?, ?, ?, ?, 'free', 0)`
      )
      .bind(userId, verified.name.slice(0, 80), verified.email, now, now, handle, handle)
      .run();
    userRow = await db.prepare('SELECT * FROM user WHERE id = ?').bind(userId).first();
  } else {
    await db
      .prepare('UPDATE user SET emailVerified = 1, updatedAt = ? WHERE id = ?')
      .bind(now, userRow.id)
      .run();
  }

  const existingAcct = await db
    .prepare('SELECT 1 FROM account WHERE userId = ? AND providerId = ?')
    .bind(userRow.id, provider)
    .first();
  if (!existingAcct) {
    await db
      .prepare(
        'INSERT INTO account (id, accountId, providerId, userId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .bind(crypto.randomUUID(), verified.providerAccountId, provider, userRow.id, now, now)
      .run();
  }

  const token = await createBetterAuthSession(db, userRow.id);
  const freshUser = await db.prepare('SELECT * FROM user WHERE id = ?').bind(userRow.id).first();
  return jsonResponse(request, { token, user: await serializeUser(db, freshUser) });
}

async function handleApi(request, env, ctx, url) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(request) });
  }

  const path = url.pathname;
  const method = request.method;
  const db = env.DB;

  if (!db) {
    return errorResponse(request, 'Database binding DB is not configured.', 500);
  }

  if (path === '/api/health' && method === 'GET') {
    return jsonResponse(request, { ok: true, service: 'voltzity-api', auth: 'better-auth' });
  }

  // Native Tauri RFC 8252 OAuth verification (skips OTP, sets emailVerified = 1)
  if ((path === '/api/auth/oauth' || path === '/api/auth/oauth/link') && method === 'POST') {
    return handleNativeOAuth(request, env, ctx, path === '/api/auth/oauth/link');
  }

  // Enriched profile fetch for clients
  if (path === '/api/auth/me' && method === 'GET') {
    const current = await requireSession(request, env, ctx);
    if (!current) return errorResponse(request, 'Authentication required.', 401);
    return jsonResponse(request, { user: await serializeUser(db, current.user) });
  }

  // Pre-validate disposable emails & reserved usernames before Better Auth signup
  if (path === '/api/auth/sign-up/email' && method === 'POST') {
    const clone = request.clone();
    const body = await readJson(clone);
    if (body) {
      const emailCheck = validateEmail(body.email);
      if (!emailCheck.valid) return errorResponse(request, emailCheck.error, 400);
      if (body.username !== undefined) {
        const userCheck = validateUsername(body.username);
        if (!userCheck.valid) return errorResponse(request, userCheck.error, 400);
      }
      if (body.name !== undefined) {
        const nameCheck = validateFullName(body.name);
        if (!nameCheck.valid) return errorResponse(request, nameCheck.error, 400);
      }
      const passCheck = validatePassword(body.password);
      if (!passCheck.valid) return errorResponse(request, passCheck.error, 400);
    }
  }

  // Delegate all standard /api/auth/* routes to Better Auth
  if (path.startsWith('/api/auth/')) {
    if (!env.BETTER_AUTH_SECRET) {
      return errorResponse(request, 'BETTER_AUTH_SECRET runtime secret is not configured.', 500);
    }
    const auth = createAuth(env, ctx);
    const res = await auth.handler(request);
    return withCors(request, res);
  }

  // Authenticated /api/user/* routes
  if (path.startsWith('/api/user/')) {
    const current = await requireSession(request, env, ctx);
    if (!current) return errorResponse(request, 'Authentication required.', 401);
    const uid = current.user.id;

    if (path === '/api/user/profile' && method === 'PUT') {
      const body = await readJson(request);
      if (!body) return errorResponse(request, 'Invalid JSON body.');

      let nextName = current.user.name;
      if (typeof body.name === 'string' && body.name.trim()) {
        const nameCheck = validateFullName(body.name);
        if (!nameCheck.valid) return errorResponse(request, nameCheck.error);
        nextName = nameCheck.value;
      }

      let nextUsername = current.user.username;
      let nextHasChanged = Number(current.user.hasChangedUsername || 0);
      if (typeof body.username === 'string' && body.username.trim()) {
        const candidate = body.username.trim().toLowerCase();
        if (candidate !== current.user.username) {
          if (nextHasChanged) {
            return errorResponse(request, 'Username can only be changed once in a lifetime.', 400);
          }
          const userCheck = validateUsername(candidate);
          if (!userCheck.valid) return errorResponse(request, userCheck.error);
          const taken = await db
            .prepare('SELECT 1 FROM user WHERE username = ? AND id != ?')
            .bind(userCheck.value, uid)
            .first();
          if (taken) return errorResponse(request, 'This username is already taken.', 409);
          nextUsername = userCheck.value;
          nextHasChanged = 1;
        }
      }

      const now = Date.now();
      await db
        .prepare(
          'UPDATE user SET name = ?, username = ?, displayUsername = ?, hasChangedUsername = ?, updatedAt = ? WHERE id = ?'
        )
        .bind(nextName, nextUsername, nextUsername, nextHasChanged, now, uid)
        .run();

      const updated = await db.prepare('SELECT * FROM user WHERE id = ?').bind(uid).first();
      return jsonResponse(request, { user: await serializeUser(db, updated) });
    }

    if (path === '/api/user/subscription' && method === 'GET') {
      const plan = current.user.role === 'free' ? 'free' : 'pro';
      return jsonResponse(request, {
        subscription: {
          plan,
          cycle: 'monthly',
          status: 'active',
          autoRenew: false,
          updatedAt: new Date(current.user.updatedAt).toISOString(),
        },
      });
    }

    if (path === '/api/user/devices' && method === 'GET') {
      const { results } = await db
        .prepare('SELECT * FROM devices WHERE uid = ? ORDER BY last_seen_at DESC LIMIT 20')
        .bind(uid)
        .all();
      return jsonResponse(request, {
        devices: (results || []).map((d) => ({
          deviceId: d.device_id,
          name: d.name,
          os: d.os,
          arch: d.arch,
          appVersion: d.app_version,
          lastSeenAt: d.last_seen_at,
        })),
      });
    }

    if (path === '/api/user/devices' && method === 'POST') {
      const body = await readJson(request);
      if (!body?.deviceId) return errorResponse(request, 'deviceId is required.');
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO devices (uid, device_id, name, os, arch, app_version, last_seen_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(uid, device_id) DO UPDATE SET
             name = excluded.name,
             os = excluded.os,
             arch = excluded.arch,
             app_version = excluded.app_version,
             last_seen_at = excluded.last_seen_at`
        )
        .bind(
          uid,
          String(body.deviceId).slice(0, 64),
          String(body.name || 'Device').trim().slice(0, 80),
          String(body.os || 'Unknown').slice(0, 32),
          String(body.arch || 'unknown').slice(0, 32),
          String(body.appVersion || '0.0.1').slice(0, 32),
          now
        )
        .run();
      return jsonResponse(request, { ok: true });
    }

    if (path.startsWith('/api/user/devices/') && method === 'DELETE') {
      const deviceId = decodeURIComponent(path.slice('/api/user/devices/'.length));
      await db.prepare('DELETE FROM devices WHERE uid = ? AND device_id = ?').bind(uid, deviceId).run();
      return jsonResponse(request, { ok: true });
    }

    if (path === '/api/user/autopilot-rules' && method === 'GET') {
      const { results } = await db
        .prepare('SELECT * FROM autopilot_rules WHERE uid = ? ORDER BY updated_at DESC LIMIT 50')
        .bind(uid)
        .all();
      return jsonResponse(request, {
        rules: (results || []).map((r) => ({
          id: r.id,
          category: r.category,
          name: r.name,
          trigger: r.trigger_text,
          enabled: Boolean(r.enabled),
          updatedAt: r.updated_at,
        })),
      });
    }

    if (path === '/api/user/autopilot-rules' && method === 'POST') {
      const body = await readJson(request);
      if (!body?.id) return errorResponse(request, 'Rule id is required.');
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO autopilot_rules (uid, id, category, name, trigger_text, enabled, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(uid, id) DO UPDATE SET
             category = excluded.category,
             name = excluded.name,
             trigger_text = excluded.trigger_text,
             enabled = excluded.enabled,
             updated_at = excluded.updated_at`
        )
        .bind(
          uid,
          String(body.id).slice(0, 64),
          String(body.category || 'Memory').slice(0, 32),
          String(body.name || 'Rule').trim().slice(0, 100),
          String(body.trigger || '').trim().slice(0, 200),
          body.enabled === false ? 0 : 1,
          now
        )
        .run();
      return jsonResponse(request, { ok: true });
    }

    if (path.startsWith('/api/user/autopilot-rules/') && method === 'DELETE') {
      const ruleId = decodeURIComponent(path.slice('/api/user/autopilot-rules/'.length));
      await db.prepare('DELETE FROM autopilot_rules WHERE uid = ? AND id = ?').bind(uid, ruleId).run();
      return jsonResponse(request, { ok: true });
    }

    if (path === '/api/user/optimization-logs' && method === 'GET') {
      const maxItems = Math.min(Math.max(Number(url.searchParams.get('limit') || 25), 1), 100);
      const { results } = await db
        .prepare('SELECT * FROM optimization_logs WHERE uid = ? ORDER BY id DESC LIMIT ?')
        .bind(uid, maxItems)
        .all();
      return jsonResponse(request, {
        logs: (results || []).map((l) => ({
          id: String(l.id),
          kind: l.kind,
          actionTaken: l.action_taken,
          target: l.target,
          freedBytes: l.freed_bytes,
          timestamp: l.timestamp,
        })),
      });
    }

    if (path === '/api/user/optimization-logs' && method === 'POST') {
      const body = await readJson(request);
      if (!body?.actionTaken) return errorResponse(request, 'actionTaken is required.');
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO optimization_logs (uid, kind, action_taken, target, freed_bytes, timestamp)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(
          uid,
          body.kind === 'automated' ? 'automated' : 'manual',
          String(body.actionTaken).trim().slice(0, 120),
          String(body.target || '').trim().slice(0, 120),
          Math.max(0, Math.round(Number(body.freedBytes || 0))),
          now
        )
        .run();
      return jsonResponse(request, { ok: true }, 201);
    }
  }

  return errorResponse(request, 'Not found.', 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env, ctx, url);
      } catch {
        return errorResponse(request, 'Internal server error.', 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
