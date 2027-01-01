import {
  ensureUsersGenderColumn,
  getDb,
  getOnboardingPolicy,
  parseSqliteUtcMs,
  resolveUserRbac,
  serializeUser,
  writeAuditLog
} from '../../_lib/auth.js';
import { pkceChallengeS256 } from '../../_lib/google.js';
import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  sha256Hex,
  timingSafeEqualStr
} from '../../_lib/http.js';

const ALLOW_METHODS = 'POST, OPTIONS';
const PKCE_VERIFIER_RE = /^[A-Za-z0-9._~-]{43,128}$/;

function decodeStoredExchangePayload(raw) {
  if (typeof raw !== 'string' || !raw) {
    return { sessionToken: '', codeChallenge: '' };
  }
  if (raw.startsWith('v2:')) {
    try {
      const parsed = JSON.parse(raw.slice(3));
      if (parsed && typeof parsed === 'object' && typeof parsed.t === 'string') {
        return {
          sessionToken: parsed.t,
          codeChallenge: typeof parsed.cc === 'string' ? parsed.cc.trim() : ''
        };
      }
    } catch {
      return { sessionToken: '', codeChallenge: '' };
    }
  }
  return { sessionToken: raw, codeChallenge: '' };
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

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env);
  }

  const parsed = await readJsonBody(req, 4096);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env);
  }

  const rawCode = typeof parsed.data.code === 'string' ? parsed.data.code.trim() : '';
  if (!rawCode || rawCode.length < 16 || rawCode.length > 256) {
    return jsonResponse({ ok: false, error: 'invalid_code' }, 400, req, env);
  }
  const rawVerifier = typeof parsed.data.code_verifier === 'string'
    ? parsed.data.code_verifier.trim()
    : (typeof parsed.data.codeVerifier === 'string' ? parsed.data.codeVerifier.trim() : '');

  const codeHash = await sha256Hex(rawCode);
  const codeRow = await db
    .prepare(
      `DELETE FROM oauth_exchange_codes
       WHERE code_hash = ?
       RETURNING code_hash, session_token, expires_at, created_at`
    )
    .bind(codeHash)
    .first();

  if (!codeRow) {
    return jsonResponse({ ok: false, error: 'invalid_or_expired_code' }, 401, req, env);
  }

  const codeExpiresMs = parseSqliteUtcMs(codeRow.expires_at);
  if (!Number.isFinite(codeExpiresMs) || codeExpiresMs <= Date.now()) {
    return jsonResponse({ ok: false, error: 'code_expired' }, 401, req, env);
  }

  const decoded = decodeStoredExchangePayload(codeRow.session_token);
  if (!decoded.sessionToken) {
    return jsonResponse({ ok: false, error: 'session_invalid' }, 401, req, env);
  }

  // Enforce RFC 7636 PKCE verification whenever bound (or globally required by env.REQUIRE_ANDROID_PKCE)
  const requirePkce = String((env && env.REQUIRE_ANDROID_PKCE) || '').trim().toLowerCase() === 'true';
  if (decoded.codeChallenge || requirePkce) {
    if (!decoded.codeChallenge || !PKCE_VERIFIER_RE.test(rawVerifier)) {
      return jsonResponse({ ok: false, error: 'invalid_code_verifier' }, 401, req, env);
    }
    const computedChallenge = await pkceChallengeS256(rawVerifier);
    if (!(await timingSafeEqualStr(computedChallenge, decoded.codeChallenge))) {
      return jsonResponse({ ok: false, error: 'invalid_code_verifier' }, 401, req, env);
    }
  }

  await ensureUsersGenderColumn(db);
  const tokenHash = await sha256Hex(decoded.sessionToken);
  const row = await db
    .prepare(
      `SELECT
         s.id AS session_id,
         s.platform AS session_platform,
         s.expires_at AS session_expires_at,
         u.*
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > datetime('now')
       LIMIT 1`
    )
    .bind(tokenHash)
    .first();

  if (!row) {
    return jsonResponse({ ok: false, error: 'session_invalid' }, 401, req, env);
  }

  // Fail closed on unparseable or expired session expiry timestamps
  const sessionExpiresMs = parseSqliteUtcMs(row.session_expires_at);
  if (!Number.isFinite(sessionExpiresMs) || sessionExpiresMs <= Date.now()) {
    return jsonResponse({ ok: false, error: 'session_expired' }, 401, req, env);
  }

  if (row.status === 'suspended') {
    return jsonResponse({
      ok: false,
      error: 'account_suspended',
      suspendedReason: row.suspended_reason || ''
    }, 403, req, env);
  }

  const [rbac, onboardingPolicy] = await Promise.all([
    resolveUserRbac(db, row.id),
    getOnboardingPolicy(db)
  ]);
  const user = serializeUser(row, rbac, { onboardingPolicy });

  await writeAuditLog(db, {
    actorUserId: row.id,
    actorEmail: row.email,
    action: 'auth.exchange',
    targetType: 'session',
    targetId: row.session_id,
    details: {
      platform: row.session_platform || 'android',
      pkceVerified: Boolean(decoded.codeChallenge)
    },
    ipHash: await getClientIpHash(req, env)
  });

  return jsonResponse({
    ok: true,
    token: decoded.sessionToken,
    user,
    onboardingPolicy
  }, 200, req, env);
}
