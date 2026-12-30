import {
  OAUTH_BIND_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_SEC,
  createSessionForUser,
  getDb,
  parseSqliteUtcMs,
  toSqliteUtc,
  upsertGoogleUser,
  writeAuditLog
} from '../../../_lib/auth.js';
import { exchangeGoogleCode, verifyGoogleIdToken } from '../../../_lib/google.js';
import {
  buildCookie,
  getClientIpHash,
  jsonResponse,
  parseCookies,
  randomBase64Url,
  redirectResponse,
  sanitizeReturnTo,
  sanitizeText,
  sha256Hex,
  timingSafeEqualStr
} from '../../../_lib/http.js';

const ANDROID_CALLBACK_BASE = 'app.alehsan://auth/callback';
const EXCHANGE_CODE_TTL_MS = 60 * 1000;

function clearBindCookie(req) {
  return buildCookie(OAUTH_BIND_COOKIE, '', {
    maxAge: 0,
    httpOnly: true,
    sameSite: 'Lax',
    path: '/api/auth/google',
    request: req
  });
}

function errorResponse(req, env, errorCode, status, platform = 'web', extra = null) {
  const clearCookie = clearBindCookie(req);
  const accept = (req.headers.get('Accept') || '').toLowerCase();
  const wantsHtml = accept.includes('text/html');

  if (platform === 'android' && wantsHtml) {
    const dest = ANDROID_CALLBACK_BASE + '?error=' + encodeURIComponent(errorCode);
    return redirectResponse(dest, 302, { 'Set-Cookie': clearCookie });
  }
  if (wantsHtml) {
    const dest = '/?auth_error=' + encodeURIComponent(errorCode);
    return redirectResponse(dest, 302, { 'Set-Cookie': clearCookie });
  }
  const payload = { ok: false, error: errorCode };
  if (extra && typeof extra === 'object') {
    Object.assign(payload, extra);
  }
  return jsonResponse(payload, status, req, env, { 'Set-Cookie': clearCookie });
}

export async function onRequestGet(context) {
  const req = context.request;
  const env = context.env;
  const url = new URL(req.url);

  const db = getDb(env);
  if (!db) {
    return errorResponse(req, env, 'db_not_configured', 503);
  }

  const clientId = env && typeof env.GOOGLE_CLIENT_ID === 'string' ? env.GOOGLE_CLIENT_ID.trim() : '';
  const clientSecret = env && typeof env.GOOGLE_CLIENT_SECRET === 'string' ? env.GOOGLE_CLIENT_SECRET.trim() : '';
  if (!clientId || !clientSecret) {
    return errorResponse(req, env, 'google_oauth_not_configured', 503);
  }

  const oauthErr = sanitizeText(url.searchParams.get('error') || '', 64);
  const rawState = (url.searchParams.get('state') || '').trim();
  const rawCode = (url.searchParams.get('code') || '').trim();

  if (oauthErr) {
    let platform = 'web';
    if (rawState) {
      const errStateHash = await sha256Hex(rawState);
      const deleted = await db
        .prepare('DELETE FROM oauth_states WHERE state_hash = ? RETURNING platform')
        .bind(errStateHash)
        .first();
      if (deleted && deleted.platform === 'android') platform = 'android';
    }
    const safeErr = oauthErr.replace(/[^a-zA-Z0-9_.-]/g, '_') || 'oauth_error';
    return errorResponse(req, env, safeErr, 400, platform, { oauthError: safeErr });
  }

  if (!rawCode || !rawState) {
    return errorResponse(req, env, 'missing_code_or_state', 400);
  }

  const stateHash = await sha256Hex(rawState);
  const stateRow = await db
    .prepare(
      `DELETE FROM oauth_states
       WHERE state_hash = ?
       RETURNING state_hash, code_verifier, nonce, bind_hash, platform, return_to, expires_at, created_at`
    )
    .bind(stateHash)
    .first();

  if (!stateRow) {
    return errorResponse(req, env, 'invalid_or_replayed_state', 400);
  }

  const platform = stateRow.platform === 'android' ? 'android' : 'web';
  const stateExpiresMs = parseSqliteUtcMs(stateRow.expires_at);
  if (!Number.isFinite(stateExpiresMs) || stateExpiresMs <= Date.now()) {
    return errorResponse(req, env, 'state_expired', 400, platform);
  }

  // Constant-time verification of the HttpOnly bind cookie (prevents Login CSRF)
  const cookies = parseCookies(req);
  const bindToken = typeof cookies[OAUTH_BIND_COOKIE] === 'string' ? cookies[OAUTH_BIND_COOKIE].trim() : '';
  if (!bindToken) {
    return errorResponse(req, env, 'oauth_bind_missing', 403, platform);
  }
  const actualBindHash = await sha256Hex(bindToken);
  if (!(await timingSafeEqualStr(actualBindHash, stateRow.bind_hash))) {
    return errorResponse(req, env, 'oauth_bind_mismatch', 403, platform);
  }

  const redirectUri = (
    env && typeof env.GOOGLE_REDIRECT_URI === 'string' && env.GOOGLE_REDIRECT_URI.trim()
      ? env.GOOGLE_REDIRECT_URI.trim()
      : (url.origin + '/api/auth/google/callback')
  );
  const fetchImpl = env && typeof env.__FETCH_IMPL === 'function' ? env.__FETCH_IMPL : undefined;

  const tokenRes = await exchangeGoogleCode({
    code: rawCode,
    codeVerifier: stateRow.code_verifier,
    clientId,
    clientSecret,
    redirectUri,
    fetchImpl
  });

  if (!tokenRes.ok) {
    return errorResponse(req, env, 'token_exchange_failed', 400, platform, {
      detail: tokenRes.error
    });
  }

  const rawRestrict = env && env.RESTRICT_GMAIL_ONLY !== undefined ? String(env.RESTRICT_GMAIL_ONLY).trim().toLowerCase() : '';
  const restrictGmailOnly = rawRestrict === 'true' || rawRestrict === '1';

  const verified = await verifyGoogleIdToken(tokenRes.idToken, {
    expectedAud: clientId,
    expectedNonce: stateRow.nonce,
    restrictGmailOnly,
    fetchImpl
  });

  if (!verified.ok) {
    const status = verified.error === 'gmail_only_required' ? 403 : 400;
    return errorResponse(req, env, verified.error, status, platform);
  }

  const upserted = await upsertGoogleUser(db, env, verified.claims);
  const ipHash = await getClientIpHash(req, env);

  if (upserted.userRow.status === 'suspended') {
    await writeAuditLog(db, {
      actorUserId: upserted.userRow.id,
      actorEmail: upserted.userRow.email,
      action: 'auth.login_blocked_suspended',
      targetType: 'user',
      targetId: upserted.userRow.id,
      details: { provider: 'google', platform },
      ipHash
    });
    return errorResponse(req, env, 'account_suspended', 403, platform, {
      suspendedReason: upserted.userRow.suspended_reason || ''
    });
  }

  const session = await createSessionForUser(db, upserted.userRow.id, req, env, platform);

  await writeAuditLog(db, {
    actorUserId: upserted.userRow.id,
    actorEmail: upserted.userRow.email,
    action: 'auth.login',
    targetType: 'session',
    targetId: session.id,
    details: {
      provider: 'google',
      platform,
      isNewUser: upserted.isNewUser
    },
    ipHash
  });

  const clearBind = clearBindCookie(req);

  if (platform === 'android') {
    await db.prepare("DELETE FROM oauth_exchange_codes WHERE expires_at <= datetime('now')").run();
    const rawExchangeCode = randomBase64Url(32);
    const codeHash = await sha256Hex(rawExchangeCode);
    const nowMs = Date.now();
    const createdAt = toSqliteUtc(nowMs);
    const expiresAt = toSqliteUtc(nowMs + EXCHANGE_CODE_TTL_MS);

    await db
      .prepare(
        `INSERT INTO oauth_exchange_codes (code_hash, session_token, expires_at, created_at)
         VALUES (?, ?, ?, ?)`
      )
      .bind(codeHash, session.token, expiresAt, createdAt)
      .run();

    const dest = ANDROID_CALLBACK_BASE + '?code=' + encodeURIComponent(rawExchangeCode);
    return redirectResponse(dest, 302, { 'Set-Cookie': clearBind });
  }

  const sessionCookie = buildCookie(SESSION_COOKIE, session.token, {
    maxAge: SESSION_TTL_SEC,
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    request: req
  });

  const returnTo = sanitizeReturnTo(stateRow.return_to || '/');
  return redirectResponse(returnTo, 302, {
    'Set-Cookie': [sessionCookie, clearBind]
  });
}
