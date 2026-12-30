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
  const returnTo = sanitizeReturnTo(url.searchParams.get('return_to') || '/');

  // Prune expired OAuth state records before inserting a fresh flow
  await db.prepare("DELETE FROM oauth_states WHERE expires_at <= datetime('now')").run();

  const state = randomBase64Url(32);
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
    .bind(stateHash, codeVerifier, nonce, bindHash, platform, returnTo, expiresAt, createdAt)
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

  const bindCookie = buildCookie(OAUTH_BIND_COOKIE, bindToken, {
    maxAge: Math.floor(OAUTH_STATE_TTL_MS / 1000),
    httpOnly: true,
    sameSite: 'Lax',
    path: '/api/auth/google',
    request: req
  });

  return redirectResponse(authUrl, 302, { 'Set-Cookie': bindCookie });
}
