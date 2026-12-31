// Google OAuth 2.0 + OIDC PKCE + RS256 JWKS verification helpers.
// Pure WebCrypto ESM with zero external dependencies.

import { isValidEmail, timingSafeEqualStr } from './http.js';

export const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

const VALID_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);
const jwksCacheByFetch = new WeakMap();

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input) {
  if (typeof input !== 'string' || !input || !/^[A-Za-z0-9_-]+$/.test(input)) {
    return null;
  }
  let b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const mod = b64.length % 4;
  if (mod === 1) return null;
  if (mod === 2) b64 += '==';
  else if (mod === 3) b64 += '=';
  try {
    const binary = atob(b64);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

function decodeBase64UrlJson(segment) {
  const bytes = base64UrlToBytes(segment);
  if (!bytes) return null;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseMaxAgeMs(cacheControlHeader) {
  if (typeof cacheControlHeader !== 'string') return 5 * 60 * 1000;
  const m = cacheControlHeader.match(/max-age=(\d+)/i);
  if (!m) return 5 * 60 * 1000;
  const sec = Math.max(60, Math.min(3600, parseInt(m[1], 10) || 300));
  return sec * 1000;
}

async function fetchJwksKeyByKid(kid, doFetch) {
  const now = Date.now();
  let cache = jwksCacheByFetch.get(doFetch);

  if (cache && cache.expiresAt > now && cache.keys.has(kid)) {
    return cache.keys.get(kid);
  }

  // Avoid hammering Google JWKS if we just fetched within 15 seconds for an unknown kid
  if (cache && (now - cache.fetchedAt) < 15000 && cache.keys.size > 0 && !cache.keys.has(kid)) {
    return null;
  }

  let res;
  try {
    const fetchOpts = {
      method: 'GET',
      headers: { Accept: 'application/json' }
    };
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      fetchOpts.signal = AbortSignal.timeout(8000);
    }
    res = await doFetch(GOOGLE_JWKS_URL, fetchOpts);
  } catch {
    return null;
  }
  if (!res || !res.ok) return null;

  let body;
  try {
    body = await res.json();
  } catch {
    return null;
  }
  if (!body || !Array.isArray(body.keys)) return null;

  const keys = new Map();
  for (let i = 0; i < body.keys.length; i++) {
    const k = body.keys[i];
    if (k && typeof k.kid === 'string' && k.kty === 'RSA' && typeof k.n === 'string' && typeof k.e === 'string') {
      keys.set(k.kid, k);
    }
  }

  const ttlMs = parseMaxAgeMs(res.headers && typeof res.headers.get === 'function' ? res.headers.get('Cache-Control') : '');
  cache = {
    keys,
    fetchedAt: now,
    expiresAt: now + ttlMs
  };
  jwksCacheByFetch.set(doFetch, cache);

  return keys.get(kid) || null;
}

export async function pkceChallengeS256(verifier) {
  const data = new TextEncoder().encode(String(verifier || ''));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return bytesToBase64Url(digest);
}

export function buildGoogleAuthUrl({
  clientId,
  redirectUri,
  state,
  nonce,
  codeChallenge,
  prompt = 'select_account',
  loginHint = ''
}) {
  const url = new URL(GOOGLE_AUTH_URL);
  url.searchParams.set('client_id', String(clientId || ''));
  url.searchParams.set('redirect_uri', String(redirectUri || ''));
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', String(state || ''));
  url.searchParams.set('nonce', String(nonce || ''));
  url.searchParams.set('code_challenge', String(codeChallenge || ''));
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('access_type', 'online');
  if (prompt) url.searchParams.set('prompt', String(prompt));
  if (loginHint) url.searchParams.set('login_hint', String(loginHint));
  return url.toString();
}

export async function exchangeGoogleCode({
  code,
  codeVerifier,
  clientId,
  clientSecret,
  redirectUri,
  fetchImpl
}) {
  const doFetch = typeof fetchImpl === 'function' ? fetchImpl : fetch;
  const form = new URLSearchParams();
  form.set('grant_type', 'authorization_code');
  form.set('code', String(code || ''));
  form.set('code_verifier', String(codeVerifier || ''));
  form.set('client_id', String(clientId || ''));
  form.set('client_secret', String(clientSecret || ''));
  form.set('redirect_uri', String(redirectUri || ''));

  let res;
  try {
    const fetchOpts = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json'
      },
      body: form.toString()
    };
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      fetchOpts.signal = AbortSignal.timeout(8000);
    }
    res = await doFetch(GOOGLE_TOKEN_URL, fetchOpts);
  } catch {
    return { ok: false, error: 'google_token_network_error', status: 502 };
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok || !data || typeof data.id_token !== 'string' || !data.id_token) {
    return {
      ok: false,
      error: (data && typeof data.error === 'string' && data.error) || 'google_token_exchange_failed',
      description: (data && typeof data.error_description === 'string' && data.error_description) || '',
      status: res.status || 400
    };
  }

  return {
    ok: true,
    idToken: data.id_token,
    accessToken: typeof data.access_token === 'string' ? data.access_token : '',
    tokenType: typeof data.token_type === 'string' ? data.token_type : 'Bearer',
    expiresIn: Number(data.expires_in) || 0,
    scope: typeof data.scope === 'string' ? data.scope : ''
  };
}

export async function verifyGoogleIdToken(idToken, {
  expectedAud,
  expectedNonce,
  restrictGmailOnly = false,
  fetchImpl,
  nowSec
} = {}) {
  if (typeof idToken !== 'string' || !idToken) {
    return { ok: false, error: 'missing_id_token' };
  }
  const segments = idToken.split('.');
  if (segments.length !== 3) {
    return { ok: false, error: 'malformed_jwt' };
  }

  const [headerB64, payloadB64, sigB64] = segments;
  const header = decodeBase64UrlJson(headerB64);
  const payload = decodeBase64UrlJson(payloadB64);
  const sigBytes = base64UrlToBytes(sigB64);
  if (!header || !payload || !sigBytes || sigBytes.byteLength === 0) {
    return { ok: false, error: 'malformed_jwt' };
  }

  if (header.alg !== 'RS256') {
    return { ok: false, error: 'unsupported_alg' };
  }
  if (typeof header.kid !== 'string' || !header.kid.trim()) {
    return { ok: false, error: 'missing_kid' };
  }

  const doFetch = typeof fetchImpl === 'function' ? fetchImpl : fetch;
  const jwk = await fetchJwksKeyByKid(header.kid, doFetch);
  if (!jwk) {
    return { ok: false, error: 'unknown_signing_key' };
  }
  if (jwk.use && jwk.use !== 'sig') {
    return { ok: false, error: 'invalid_signing_key' };
  }
  if (jwk.alg && jwk.alg !== 'RS256') {
    return { ok: false, error: 'invalid_signing_key' };
  }

  let cryptoKey;
  try {
    cryptoKey = await crypto.subtle.importKey(
      'jwk',
      {
        kty: jwk.kty,
        n: jwk.n,
        e: jwk.e,
        alg: 'RS256',
        ext: true
      },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
  } catch {
    return { ok: false, error: 'jwk_import_failed' };
  }

  const signingInput = new TextEncoder().encode(headerB64 + '.' + payloadB64);
  let validSig = false;
  try {
    validSig = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      sigBytes,
      signingInput
    );
  } catch {
    validSig = false;
  }
  if (!validSig) {
    return { ok: false, error: 'invalid_signature' };
  }

  if (typeof payload.iss !== 'string' || !VALID_ISSUERS.has(payload.iss)) {
    return { ok: false, error: 'invalid_issuer' };
  }

  if (typeof expectedAud !== 'string' || !expectedAud || payload.aud !== expectedAud) {
    return { ok: false, error: 'invalid_audience' };
  }

  const now = Number.isFinite(nowSec) ? nowSec : Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || !(payload.exp > now - 60)) {
    return { ok: false, error: 'token_expired' };
  }
  if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat) || !(payload.iat <= now + 300)) {
    return { ok: false, error: 'invalid_iat' };
  }

  if (
    typeof expectedNonce !== 'string' ||
    !expectedNonce ||
    typeof payload.nonce !== 'string' ||
    !(await timingSafeEqualStr(payload.nonce, expectedNonce))
  ) {
    return { ok: false, error: 'invalid_nonce' };
  }

  if (typeof payload.sub !== 'string' || !payload.sub.trim()) {
    return { ok: false, error: 'missing_sub' };
  }

  if (payload.email_verified !== true) {
    return { ok: false, error: 'email_not_verified' };
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!isValidEmail(email)) {
    return { ok: false, error: 'invalid_email' };
  }

  if (restrictGmailOnly) {
    const isGmail = email.endsWith('@gmail.com') || email.endsWith('@googlemail.com');
    if (!isGmail) {
      return { ok: false, error: 'gmail_only_required' };
    }
  }

  return {
    ok: true,
    claims: {
      sub: payload.sub.trim(),
      email,
      emailVerified: true,
      name: typeof payload.name === 'string' ? payload.name.trim() : '',
      givenName: typeof payload.given_name === 'string' ? payload.given_name.trim() : '',
      familyName: typeof payload.family_name === 'string' ? payload.family_name.trim() : '',
      picture: typeof payload.picture === 'string' ? payload.picture : '',
      hd: typeof payload.hd === 'string' ? payload.hd : '',
      iss: payload.iss,
      aud: payload.aud,
      nonce: payload.nonce,
      iat: payload.iat,
      exp: payload.exp
    }
  };
}
