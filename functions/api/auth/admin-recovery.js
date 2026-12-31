import {
  SESSION_COOKIE,
  createSessionForUser,
  getDb,
  getOnboardingPolicy,
  getSuperAdminEmails,
  serializeUser,
  toSqliteUtc,
  upsertGoogleUser,
  writeAuditLog
} from '../../_lib/auth.js';
import {
  buildCookie,
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  isValidEmail,
  jsonResponse,
  readJsonBody,
  sanitizeText,
  timingSafeEqualStr,
  verifyCsrf
} from '../../_lib/http.js';

const ALLOW_METHODS = 'POST, OPTIONS';
const RECOVERY_SESSION_TTL_SEC = 24 * 60 * 60; // 24 hours for break-glass sessions
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;   // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 5;

function hexToBytes(hex) {
  if (typeof hex !== 'string' || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

async function verifyPbkdf2Hash(password, encoded) {
  const parts = String(encoded || '').split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = parseInt(parts[1], 10);
  // Cloudflare Workers WebCrypto PBKDF2 enforces a hard 100,000 iteration ceiling
  if (!Number.isFinite(iterations) || iterations < 10000 || iterations > 100000) return false;
  const saltBytes = hexToBytes(parts[2]);
  const expectedHex = parts[3].toLowerCase();
  if (!saltBytes || saltBytes.length < 8 || expectedHex.length !== 64) return false;

  try {
    const enc = new TextEncoder();
    const keyMat = await crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' },
      keyMat,
      256
    );
    const actualHex = bytesToHex(new Uint8Array(derived));
    return timingSafeEqualStr(actualHex, expectedHex);
  } catch {
    return false;
  }
}

async function verifyRecoverySecret(password, env) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 256) return false;
  const hashSpec = env && typeof env.ADMIN_RECOVERY_PASSWORD_HASH === 'string'
    ? env.ADMIN_RECOVERY_PASSWORD_HASH.trim()
    : '';
  if (hashSpec) {
    return verifyPbkdf2Hash(password, hashSpec);
  }
  const plainSecret = env && typeof env.ADMIN_RECOVERY_SECRET === 'string'
    ? env.ADMIN_RECOVERY_SECRET.trim()
    : '';
  if (plainSecret && plainSecret.length >= 12) {
    return timingSafeEqualStr(password, plainSecret);
  }
  return false;
}

export async function onRequestOptions(context) {
  const req = context && context.request;
  const env = context && context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }
  return new Response(null, {
    status: 204,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...getCorsHeaders(req, env, ALLOW_METHODS)
    }
  });
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context.env;

  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_failed' }, csrf.status || 403, req, env);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env);
  }

  const superAdmins = getSuperAdminEmails(env);
  const hasSecret = Boolean(
    (env && typeof env.ADMIN_RECOVERY_PASSWORD_HASH === 'string' && env.ADMIN_RECOVERY_PASSWORD_HASH.trim()) ||
    (env && typeof env.ADMIN_RECOVERY_SECRET === 'string' && env.ADMIN_RECOVERY_SECRET.trim().length >= 12)
  );
  if (!hasSecret || superAdmins.size === 0) {
    return jsonResponse({ ok: false, error: 'recovery_not_configured' }, 404, req, env);
  }

  const parsed = await readJsonBody(req, 4096);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error || 'invalid_body' }, parsed.status || 400, req, env);
  }

  const body = parsed.data || {};
  const email = sanitizeText(body.email, 160).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const platform = body.platform === 'android' ? 'android' : 'web';

  if (!isValidEmail(email) || !password) {
    return jsonResponse({ ok: false, error: 'invalid_credentials' }, 400, req, env);
  }

  const ipHash = await getClientIpHash(req, env);
  const windowCutoff = toSqliteUtc(Date.now() - RATE_LIMIT_WINDOW_MS);

  const failRow = await db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM audit_logs
       WHERE action = 'auth.recovery_failed'
         AND created_at >= ?
         AND (ip_hash = ? OR actor_email = ?)`
    )
    .bind(windowCutoff, ipHash, email)
    .first();

  if ((Number(failRow && failRow.cnt) || 0) >= RATE_LIMIT_MAX_ATTEMPTS) {
    return jsonResponse(
      { ok: false, error: 'rate_limited', message: 'Too many failed recovery attempts. Try again in 15 minutes.' },
      429,
      req,
      env,
      { 'Retry-After': '900' }
    );
  }

  const isAllowedOwner = superAdmins.has(email);
  const passwordOk = await verifyRecoverySecret(password, env);

  if (!isAllowedOwner || !passwordOk) {
    await writeAuditLog(db, {
      actorUserId: null,
      actorEmail: email,
      action: 'auth.recovery_failed',
      targetType: 'auth',
      targetId: email,
      details: { reason: isAllowedOwner ? 'bad_password' : 'email_not_super_admin' },
      ipHash
    });
    return jsonResponse({ ok: false, error: 'invalid_credentials' }, 401, req, env);
  }

  const existingByEmail = await db
    .prepare('SELECT google_sub, display_name, status, suspended_reason FROM users WHERE email = ? LIMIT 1')
    .bind(email)
    .first();

  if (existingByEmail && existingByEmail.status === 'suspended') {
    await writeAuditLog(db, {
      actorUserId: null,
      actorEmail: email,
      action: 'auth.recovery_blocked_suspended',
      targetType: 'user',
      targetId: email,
      details: { reason: existingByEmail.suspended_reason || '' },
      ipHash
    });
    return jsonResponse(
      { ok: false, error: 'account_suspended', suspendedReason: existingByEmail.suspended_reason || '' },
      403,
      req,
      env
    );
  }

  const effectiveSub = (existingByEmail && existingByEmail.google_sub)
    ? existingByEmail.google_sub
    : ('owner-recovery:' + email);
  const effectiveName = (existingByEmail && existingByEmail.display_name)
    ? existingByEmail.display_name
    : 'Super Admin';

  const { userRow, rbac } = await upsertGoogleUser(db, env, {
    sub: effectiveSub,
    email,
    name: effectiveName
  });

  if (userRow.status === 'suspended') {
    return jsonResponse(
      { ok: false, error: 'account_suspended', suspendedReason: userRow.suspended_reason || '' },
      403,
      req,
      env
    );
  }

  const onboardingPolicy = await getOnboardingPolicy(db);
  const user = serializeUser(userRow, rbac, { onboardingPolicy });

  const session = await createSessionForUser(db, userRow.id, req, env, platform, RECOVERY_SESSION_TTL_SEC);

  await writeAuditLog(db, {
    actorUserId: userRow.id,
    actorEmail: userRow.email,
    action: 'auth.recovery_login',
    targetType: 'session',
    targetId: session.id,
    details: { platform, ttlHours: 24, isSuperAdmin: rbac.isSuperAdmin },
    ipHash
  });

  const extraHeaders = {};
  if (platform === 'web') {
    extraHeaders['Set-Cookie'] = buildCookie(SESSION_COOKIE, session.token, {
      request: req,
      maxAge: RECOVERY_SESSION_TTL_SEC,
      httpOnly: true,
      sameSite: 'Lax',
      path: '/'
    });
  }

  return jsonResponse(
    {
      ok: true,
      authenticated: true,
      recoverySession: true,
      token: platform === 'android' ? session.token : undefined,
      user,
      onboardingPolicy
    },
    200,
    req,
    env,
    extraHeaders
  );
}
