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

function getAndroidCallbackBase(env) {
  const appLink = env && typeof env.ANDROID_APP_LINK_CALLBACK_URL === 'string'
    ? env.ANDROID_APP_LINK_CALLBACK_URL.trim()
    : '';
  if (appLink) {
    try {
      const parsed = new URL(appLink);
      if (parsed.protocol === 'https:' && parsed.hostname && !parsed.username && !parsed.password) {
        return parsed.origin + parsed.pathname;
      }
    } catch {
      // Fall back to custom scheme
    }
  }
  return ANDROID_CALLBACK_BASE;
}

function inferPlatformFromState(rawState) {
  if (typeof rawState === 'string' && rawState.startsWith('a.')) return 'android';
  return 'web';
}

function parseAndroidPkceMeta(rawReturnTo) {
  if (typeof rawReturnTo !== 'string' || !rawReturnTo.startsWith('android_pkce:')) {
    return { cc: '', cs: '' };
  }
  try {
    const parsed = JSON.parse(rawReturnTo.slice('android_pkce:'.length));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return {
        cc: typeof parsed.cc === 'string' ? parsed.cc.trim() : '',
        cs: typeof parsed.cs === 'string' ? parsed.cs.trim() : ''
      };
    }
  } catch {
    // Ignore malformed metadata
  }
  return { cc: '', cs: '' };
}

function clearBindCookie(req, cookieName) {
  if (!cookieName) return null;
  return buildCookie(cookieName, '', {
    maxAge: 0,
    httpOnly: true,
    sameSite: 'Lax',
    path: '/api/auth/google',
    request: req
  });
}

function errorResponse(req, env, errorCode, status, platform = 'web', extra = null, bindCookieName = null, clientState = '') {
  const clearCookie = clearBindCookie(req, bindCookieName);
  const headers = clearCookie ? { 'Set-Cookie': clearCookie } : null;
  const accept = (req.headers.get('Accept') || '').toLowerCase();
  const wantsHtml = accept.includes('text/html');

  if (platform === 'android' && wantsHtml) {
    let dest = getAndroidCallbackBase(env) + '?error=' + encodeURIComponent(errorCode);
    if (clientState) dest += '&state=' + encodeURIComponent(clientState);
    return redirectResponse(dest, 302, headers);
  }
  if (wantsHtml) {
    const dest = '/?auth_error=' + encodeURIComponent(errorCode);
    return redirectResponse(dest, 302, headers);
  }
  const payload = { ok: false, error: errorCode };
  if (extra && typeof extra === 'object') {
    Object.assign(payload, extra);
  }
  return jsonResponse(payload, status, req, env, headers);
}

export async function onRequestGet(context) {
  const req = context.request;
  const env = context.env;
  const url = new URL(req.url);

  const rawState = (url.searchParams.get('state') || '').trim();
  const rawCode = (url.searchParams.get('code') || '').trim();
  const oauthErr = sanitizeText(url.searchParams.get('error') || '', 64);
  const inferredPlatform = inferPlatformFromState(rawState);

  const db = getDb(env);
  if (!db) {
    return errorResponse(req, env, 'db_not_configured', 503, inferredPlatform);
  }

  const clientId = env && typeof env.GOOGLE_CLIENT_ID === 'string' ? env.GOOGLE_CLIENT_ID.trim() : '';
  const clientSecret = env && typeof env.GOOGLE_CLIENT_SECRET === 'string' ? env.GOOGLE_CLIENT_SECRET.trim() : '';
  if (!clientId || !clientSecret) {
    return errorResponse(req, env, 'google_oauth_not_configured', 503, inferredPlatform);
  }

  if (oauthErr) {
    let platform = inferredPlatform;
    let bindCookieName = null;
    let clientState = '';
    if (rawState) {
      const errStateHash = await sha256Hex(rawState);
      bindCookieName = OAUTH_BIND_COOKIE + '_' + errStateHash.slice(0, 12);
      const deleted = await db
        .prepare('DELETE FROM oauth_states WHERE state_hash = ? RETURNING platform, return_to')
        .bind(errStateHash)
        .first();
      if (deleted && deleted.platform === 'android') {
        platform = 'android';
        clientState = parseAndroidPkceMeta(deleted.return_to).cs;
      }
    }
    const safeErr = oauthErr.replace(/[^a-zA-Z0-9_.-]/g, '_') || 'oauth_error';
    return errorResponse(req, env, safeErr, 400, platform, { oauthError: safeErr }, bindCookieName, clientState);
  }

  if (!rawCode || !rawState) {
    return errorResponse(req, env, 'missing_code_or_state', 400, inferredPlatform);
  }

  const stateHash = await sha256Hex(rawState);
  const perAttemptCookieName = OAUTH_BIND_COOKIE + '_' + stateHash.slice(0, 12);

  // Read oauth_states BEFORE deleting so bind mismatch or replay does not clobber another tab or strand Android Custom Tabs
  const peekRow = await db
    .prepare(
      `SELECT state_hash, code_verifier, nonce, bind_hash, platform, return_to, expires_at, created_at
       FROM oauth_states
       WHERE state_hash = ?
       LIMIT 1`
    )
    .bind(stateHash)
    .first();

  if (!peekRow) {
    return errorResponse(req, env, 'invalid_or_replayed_state', 400, inferredPlatform, null, perAttemptCookieName);
  }

  const platform = peekRow.platform === 'android' ? 'android' : 'web';
  const androidMeta = platform === 'android' ? parseAndroidPkceMeta(peekRow.return_to) : { cc: '', cs: '' };
  const stateExpiresMs = parseSqliteUtcMs(peekRow.expires_at);
  if (!Number.isFinite(stateExpiresMs) || stateExpiresMs <= Date.now()) {
    await db.prepare('DELETE FROM oauth_states WHERE state_hash = ?').bind(stateHash).run();
    return errorResponse(req, env, 'state_expired', 400, platform, null, perAttemptCookieName, androidMeta.cs);
  }

  // Constant-time verification of the per-attempt HttpOnly bind cookie (prevents Login CSRF & cross-tab clobbering)
  const cookies = parseCookies(req);
  let activeCookieName = perAttemptCookieName;
  let bindToken = typeof cookies[perAttemptCookieName] === 'string' ? cookies[perAttemptCookieName].trim() : '';
  if (!bindToken && typeof cookies[OAUTH_BIND_COOKIE] === 'string' && cookies[OAUTH_BIND_COOKIE].trim()) {
    bindToken = cookies[OAUTH_BIND_COOKIE].trim();
    activeCookieName = OAUTH_BIND_COOKIE;
  }
  if (!bindToken) {
    // Do not delete oauth_states on missing bind cookie so stray prefetches cannot invalidate an active flow
    return errorResponse(req, env, 'oauth_bind_missing', 403, platform, null, null, androidMeta.cs);
  }
  const actualBindHash = await sha256Hex(bindToken);
  if (!(await timingSafeEqualStr(actualBindHash, peekRow.bind_hash))) {
    return errorResponse(req, env, 'oauth_bind_mismatch', 403, platform, null, null, androidMeta.cs);
  }

  // Atomically consume the validated state row (prevents concurrent double redemption)
  const stateRow = await db
    .prepare(
      `DELETE FROM oauth_states
       WHERE state_hash = ?
       RETURNING state_hash, code_verifier, nonce, bind_hash, platform, return_to, expires_at, created_at`
    )
    .bind(stateHash)
    .first();

  if (!stateRow) {
    return errorResponse(req, env, 'invalid_or_replayed_state', 400, platform, null, activeCookieName, androidMeta.cs);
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
    }, activeCookieName, androidMeta.cs);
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
    return errorResponse(req, env, verified.error, status, platform, null, activeCookieName, androidMeta.cs);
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
    }, activeCookieName, androidMeta.cs);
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

  const clearBind = clearBindCookie(req, activeCookieName);

  if (platform === 'android') {
    await db.prepare("DELETE FROM oauth_exchange_codes WHERE expires_at <= datetime('now')").run();
    const rawExchangeCode = randomBase64Url(32);
    const codeHash = await sha256Hex(rawExchangeCode);
    const nowMs = Date.now();
    const createdAt = toSqliteUtc(nowMs);
    const expiresAt = toSqliteUtc(nowMs + EXCHANGE_CODE_TTL_MS);

    // Bind client PKCE code_challenge to the exchange code when supplied by Android client
    const storedExchangeVal = androidMeta.cc
      ? ('v2:' + JSON.stringify({ t: session.token, cc: androidMeta.cc }))
      : session.token;

    await db
      .prepare(
        `INSERT INTO oauth_exchange_codes (code_hash, session_token, expires_at, created_at)
         VALUES (?, ?, ?, ?)`
      )
      .bind(codeHash, storedExchangeVal, expiresAt, createdAt)
      .run();

    let dest = getAndroidCallbackBase(env) + '?code=' + encodeURIComponent(rawExchangeCode);
    if (androidMeta.cs) {
      dest += '&state=' + encodeURIComponent(androidMeta.cs);
    }
    return redirectResponse(dest, 302, clearBind ? { 'Set-Cookie': clearBind } : null);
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
    'Set-Cookie': clearBind ? [sessionCookie, clearBind] : [sessionCookie]
  });
}
