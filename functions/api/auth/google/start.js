import { OAUTH_BIND_COOKIE, getDb, toSqliteUtc } from '../../../_lib/auth.js';
import { buildGoogleAuthUrl, pkceChallengeS256 } from '../../../_lib/google.js';
import {
  buildCookie,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  randomBase64Url,
  redirectResponse,
  sanitizeReturnTo,
  sha256Hex
} from '../../../_lib/http.js';

const ALLOW_METHODS = 'GET, OPTIONS';
const OAUTH_STATE_TTL_MS = 5 * 60 * 1000;
const PKCE_CHALLENGE_RE = /^[A-Za-z0-9_-]{43,128}$/;
const CLIENT_STATE_RE = /^[A-Za-z0-9._-]{16,128}$/;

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

export async function onRequestGet(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env);
  }

  const clientId = env && typeof env.GOOGLE_CLIENT_ID === 'string' ? env.GOOGLE_CLIENT_ID.trim() : '';
  const clientSecret = env && typeof env.GOOGLE_CLIENT_SECRET === 'string' ? env.GOOGLE_CLIENT_SECRET.trim() : '';
  if (!clientId || !clientSecret) {
    return jsonResponse({ ok: false, error: 'google_oauth_not_configured' }, 503, req, env);
  }

  const url = new URL(req.url);
  const rawPlatform = (url.searchParams.get('platform') || 'web').trim().toLowerCase();
  if (rawPlatform !== 'web' && rawPlatform !== 'android') {
    return jsonResponse({ ok: false, error: 'invalid_platform' }, 400, req, env);
  }
  const platform = rawPlatform;

  let storedReturnTo = sanitizeReturnTo(url.searchParams.get('return_to') || '/');

  // Optional RFC 7636 PKCE + client state binding for Android native exchange protection
  if (platform === 'android') {
    const rawChallenge = (url.searchParams.get('code_challenge') || '').trim();
    const rawMethod = (url.searchParams.get('code_challenge_method') || 'S256').trim().toUpperCase();
    const rawClientState = (url.searchParams.get('client_state') || '').trim();

    if (rawChallenge) {
      if (!PKCE_CHALLENGE_RE.test(rawChallenge) || rawMethod !== 'S256') {
        return jsonResponse({ ok: false, error: 'invalid_code_challenge' }, 400, req, env);
      }
    }
    if (rawClientState && !CLIENT_STATE_RE.test(rawClientState)) {
      return jsonResponse({ ok: false, error: 'invalid_client_state' }, 400, req, env);
    }
    if (rawChallenge || rawClientState) {
      storedReturnTo = 'android_pkce:' + JSON.stringify({
        cc: rawChallenge || '',
        cs: rawClientState || ''
      });
    }
  }

  // Prune expired OAuth state records before inserting a fresh flow
  await db.prepare("DELETE FROM oauth_states WHERE expires_at <= datetime('now')").run();

  // Prefix platform tag so callback always knows platform even if state was already consumed/replayed
  const state = (platform === 'android' ? 'a.' : 'w.') + randomBase64Url(32);
  const stateHash = await sha256Hex(state);
  const codeVerifier = randomBase64Url(48);
  const codeChallenge = await pkceChallengeS256(codeVerifier);
  const nonce = randomBase64Url(24);
  const bindToken = randomBase64Url(32);
  const bindHash = await sha256Hex(bindToken);

  const nowMs = Date.now();
  const createdAt = toSqliteUtc(nowMs);
  const expiresAt = toSqliteUtc(nowMs + OAUTH_STATE_TTL_MS);

  await db
    .prepare(
      `INSERT INTO oauth_states (
         state_hash, code_verifier, nonce, bind_hash, platform, return_to, expires_at, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(stateHash, codeVerifier, nonce, bindHash, platform, storedReturnTo, expiresAt, createdAt)
    .run();

  const redirectUri = (
    env && typeof env.GOOGLE_REDIRECT_URI === 'string' && env.GOOGLE_REDIRECT_URI.trim()
      ? env.GOOGLE_REDIRECT_URI.trim()
      : (url.origin + '/api/auth/google/callback')
  );

  const authUrl = buildGoogleAuthUrl({
    clientId,
    redirectUri,
    state,
    nonce,
    codeChallenge
  });

  // Key bind cookie per OAuth attempt so concurrent tabs/restarts never clobber each other
  const bindCookieName = OAUTH_BIND_COOKIE + '_' + stateHash.slice(0, 12);
  const bindCookie = buildCookie(bindCookieName, bindToken, {
    maxAge: Math.floor(OAUTH_STATE_TTL_MS / 1000),
    httpOnly: true,
    sameSite: 'Lax',
    path: '/api/auth/google',
    request: req
  });

  return redirectResponse(authUrl, 302, { 'Set-Cookie': bindCookie });
}
