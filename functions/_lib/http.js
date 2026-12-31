// Shared HTTP, CORS, CSRF, cookie, crypto, and sanitization helpers.
// Pure WebCrypto ESM compatible with Cloudflare Pages Functions and Node 22.

export const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const DEFAULT_ALLOW_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
const ALLOW_HEADERS = [
  'Content-Type',
  'Authorization',
  'X-AE-CSRF',
  'X-Admin-Secret',
  'X-RG-Admin-Key',
  'X-Receipt-Token',
  'X-Payment-Webhook-Secret',
  'X-Dev-Auth-Secret'
].join(', ');

function getAllowedOrigins(request, env) {
  const allowed = new Set();
  if (request && request.url) {
    try {
      allowed.add(new URL(request.url).origin);
    } catch {}
  }
  const extra = env && typeof env.ALLOWED_ORIGINS === 'string' ? env.ALLOWED_ORIGINS : '';
  if (extra) {
    const parts = extra.split(',');
    for (let i = 0; i < parts.length; i++) {
      const o = parts[i].trim();
      if (o && o !== '*') allowed.add(o);
    }
  }
  return allowed;
}

function applyExtraHeaders(headers, extraHeaders) {
  if (!extraHeaders) return;
  if (extraHeaders instanceof Headers) {
    extraHeaders.forEach((value, key) => {
      if (key.toLowerCase() === 'set-cookie') {
        headers.append(key, value);
      } else {
        headers.set(key, value);
      }
    });
    return;
  }
  if (Array.isArray(extraHeaders)) {
    for (let i = 0; i < extraHeaders.length; i++) {
      const pair = extraHeaders[i];
      if (!Array.isArray(pair) || pair.length < 2) continue;
      const key = String(pair[0]);
      const val = String(pair[1]);
      if (key.toLowerCase() === 'set-cookie') {
        headers.append(key, val);
      } else {
        headers.set(key, val);
      }
    }
    return;
  }
  if (typeof extraHeaders === 'object') {
    const keys = Object.keys(extraHeaders);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (BLOCKED_KEYS.has(key)) continue;
      const val = extraHeaders[key];
      if (val === undefined || val === null) continue;
      if (Array.isArray(val)) {
        for (let j = 0; j < val.length; j++) {
          if (val[j] !== undefined && val[j] !== null) {
            headers.append(key, String(val[j]));
          }
        }
      } else if (key.toLowerCase() === 'set-cookie') {
        headers.append(key, String(val));
      } else {
        headers.set(key, String(val));
      }
    }
  }
}

export function getCorsHeaders(request, env, allowMethods = DEFAULT_ALLOW_METHODS) {
  const headers = { Vary: 'Origin' };
  if (!request) return headers;
  const origin = (request.headers.get('Origin') || '').trim();
  if (!origin) return headers;

  const allowed = getAllowedOrigins(request, env);
  if (allowed.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = allowMethods || DEFAULT_ALLOW_METHODS;
    headers['Access-Control-Allow-Headers'] = ALLOW_HEADERS;
    headers['Access-Control-Allow-Credentials'] = 'true';
  }
  return headers;
}

export function isDisallowedOrigin(request, env) {
  const origin = request ? (request.headers.get('Origin') || '').trim() : '';
  if (!origin) return false;
  return !getCorsHeaders(request, env)['Access-Control-Allow-Origin'];
}

export function jsonResponse(payload, status = 200, request = null, env = null, extraHeaders = null) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...getCorsHeaders(request, env)
  });
  applyExtraHeaders(headers, extraHeaders);
  return new Response(JSON.stringify(payload), { status, headers });
}

export function redirectResponse(location, status = 302, extraHeaders = null) {
  const headers = new Headers({
    Location: String(location || '/'),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  applyExtraHeaders(headers, extraHeaders);
  return new Response(null, { status, headers });
}

export async function readJsonBody(request, maxBytes = 65536) {
  if (!request) {
    return { ok: false, status: 400, error: 'invalid_body' };
  }
  const cl = request.headers.get('Content-Length');
  if (cl !== null) {
    const n = Number(cl);
    if (Number.isFinite(n) && n > maxBytes) {
      return { ok: false, status: 413, error: 'payload_too_large' };
    }
  }

  let raw = '';
  if (request.body && typeof request.body.getReader === 'function') {
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
          try { await reader.cancel(); } catch {}
          return { ok: false, status: 413, error: 'payload_too_large' };
        }
        raw += decoder.decode(value, { stream: true });
      }
      raw += decoder.decode();
    } catch {
      return { ok: false, status: 400, error: 'invalid_body' };
    }
  } else {
    try {
      raw = await request.text();
    } catch {
      return { ok: false, status: 400, error: 'invalid_body' };
    }
    if (new TextEncoder().encode(raw).byteLength > maxBytes) {
      return { ok: false, status: 413, error: 'payload_too_large' };
    }
  }

  if (!raw.trim()) {
    return { ok: false, status: 400, error: 'invalid_json' };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'invalid_json' };
    }
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, status: 400, error: 'invalid_json' };
  }
}

export function parseCookies(request) {
  const out = Object.create(null);
  let header = '';
  if (typeof request === 'string') {
    header = request;
  } else if (request && request.headers && typeof request.headers.get === 'function') {
    header = request.headers.get('Cookie') || '';
  }
  if (!header) return out;

  const parts = header.split(';');
  for (let i = 0; i < parts.length; i++) {
    const segment = parts[i].trim();
    if (!segment) continue;
    const eq = segment.indexOf('=');
    if (eq <= 0) continue;
    const name = segment.slice(0, eq).trim();
    if (!name || BLOCKED_KEYS.has(name)) continue;
    const rawVal = segment.slice(eq + 1).trim();
    try {
      out[name] = decodeURIComponent(rawVal);
    } catch {
      out[name] = rawVal;
    }
  }
  return out;
}

export function buildCookie(name, value, opts = {}) {
  const encodedVal = value === undefined || value === null ? '' : encodeURIComponent(String(value));
  const parts = [String(name) + '=' + encodedVal];

  const path = opts.path !== undefined ? opts.path : '/';
  if (path) parts.push('Path=' + path);
  if (opts.domain) parts.push('Domain=' + opts.domain);

  if (typeof opts.maxAge === 'number' && Number.isFinite(opts.maxAge)) {
    const sec = Math.max(0, Math.floor(opts.maxAge));
    parts.push('Max-Age=' + sec);
    if (sec === 0 && !opts.expires) {
      parts.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
    }
  }
  if (opts.expires) {
    const expStr = opts.expires instanceof Date ? opts.expires.toUTCString() : String(opts.expires);
    parts.push('Expires=' + expStr);
  }

  const httpOnly = opts.httpOnly !== undefined ? Boolean(opts.httpOnly) : true;
  if (httpOnly) parts.push('HttpOnly');

  const sameSite = opts.sameSite !== undefined ? opts.sameSite : 'Lax';
  if (sameSite) parts.push('SameSite=' + sameSite);

  let isSecure;
  if (typeof opts.secure === 'boolean') {
    isSecure = opts.secure;
  } else if (opts.request && opts.request.url) {
    try {
      const parsed = new URL(opts.request.url);
      const host = parsed.hostname.toLowerCase();
      isSecure = !(parsed.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1'));
    } catch {
      isSecure = true;
    }
  } else if (typeof opts.url === 'string' && opts.url) {
    try {
      const parsed = new URL(opts.url);
      const host = parsed.hostname.toLowerCase();
      isSecure = !(parsed.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1'));
    } catch {
      isSecure = true;
    }
  } else {
    isSecure = true;
  }
  if (isSecure) parts.push('Secure');

  return parts.join('; ');
}

export function verifyCsrf(request, env) {
  if (!request) {
    return { ok: false, status: 403, error: 'csrf_invalid_request' };
  }
  const method = String(request.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return { ok: true };
  }

  const auth = (request.headers.get('Authorization') || '').trim();
  if (/^bearer\s+\S+/i.test(auth)) {
    return { ok: true };
  }

  const csrfHeader = (request.headers.get('X-AE-CSRF') || '').trim();
  if (csrfHeader !== '1') {
    return { ok: false, status: 403, error: 'csrf_header_required' };
  }

  const allowed = getAllowedOrigins(request, env);
  const origin = (request.headers.get('Origin') || '').trim();
  if (origin) {
    if (allowed.has(origin)) return { ok: true };
    return { ok: false, status: 403, error: 'csrf_origin_mismatch' };
  }

  const referer = (request.headers.get('Referer') || '').trim();
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (allowed.has(refOrigin)) return { ok: true };
    } catch {}
    return { ok: false, status: 403, error: 'csrf_origin_mismatch' };
  }

  return { ok: false, status: 403, error: 'csrf_origin_required' };
}

function bytesToHex(bytes) {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256Hex(str) {
  let data;
  if (str instanceof Uint8Array) {
    data = str;
  } else if (str instanceof ArrayBuffer) {
    data = new Uint8Array(str);
  } else {
    data = new TextEncoder().encode(String(str ?? ''));
  }
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return bytesToHex(digest);
}

export async function hmacSha256Hex(secret, message) {
  if (typeof secret !== 'string' || !secret) return '';
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(String(message ?? ''))));
  return bytesToHex(sig);
}

export function randomHex(bytes = 32) {
  const arr = new Uint8Array(Math.max(1, Math.floor(bytes)));
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export function randomBase64Url(bytes = 32) {
  const arr = new Uint8Array(Math.max(1, Math.floor(bytes)));
  crypto.getRandomValues(arr);
  return bytesToBase64Url(arr);
}

export async function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const enc = new TextEncoder();
  const ha = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(a)));
  const hb = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(b)));
  if (crypto.subtle && typeof crypto.subtle.timingSafeEqual === 'function') {
    return crypto.subtle.timingSafeEqual(ha, hb);
  }
  let diff = 0;
  for (let i = 0; i < ha.byteLength; i++) {
    diff |= ha[i] ^ hb[i];
  }
  return diff === 0;
}

export async function getClientIpHash(request, env) {
  let ip = 'unknown';
  if (request && request.headers && typeof request.headers.get === 'function') {
    const cfIp = (request.headers.get('CF-Connecting-IP') || '').trim();
    const xff = (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim();
    const realIp = (request.headers.get('X-Real-IP') || '').trim();
    ip = cfIp || xff || realIp || 'unknown';
  }
  const salt = (env && (env.IP_HASH_SALT || env.ADMIN_SECRET)) || 'al-ehsan-ip-v1';
  return sha256Hex(String(salt) + ':' + ip);
}

export function sanitizeText(val, maxLen = 255, allowNewlines = false) {
  if (val === undefined || val === null) return '';
  const str = typeof val === 'string' ? val : String(val);
  const ctrlRe = allowNewlines
    ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
    : /[\u0000-\u001F\u007F]/g;
  const cleaned = str
    .replace(/\r\n?/g, allowNewlines ? '\n' : ' ')
    .replace(ctrlRe, ' ')
    .replace(/\u2014/g, '-')
    .trim();
  return maxLen > 0 ? cleaned.slice(0, maxLen) : cleaned;
}

export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  if (email.length < 5 || email.length > 160) return false;
  if (/[\s\r\n\u0000-\u001F\u007F]/.test(email)) return false;
  const at = email.indexOf('@');
  if (at <= 0 || at !== email.lastIndexOf('@')) return false;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (local.length > 64 || domain.length < 4 || domain.length > 253) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) return false;
  const lastDot = domain.lastIndexOf('.');
  if (lastDot <= 0) return false;
  const tld = domain.slice(lastDot + 1);
  return tld.length >= 2 && /^[a-zA-Z]+$/.test(tld);
}

export function sanitizeReturnTo(raw) {
  if (typeof raw !== 'string') return '/';
  const s = raw.trim();
  if (!s || s.length > 512) return '/';
  if (/[\u0000-\u001F\u007F]/.test(s)) return '/';
  if (!s.startsWith('/')) return '/';
  if (s.startsWith('//') || s.startsWith('/\\')) return '/';
  if (s.includes('\\')) return '/';
  const beforeQuery = s.split(/[?#]/)[0];
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(beforeQuery) || /^\/+[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(beforeQuery)) {
    return '/';
  }
  try {
    const parsed = new URL(s, 'https://alehsan.invalid');
    if (parsed.origin !== 'https://alehsan.invalid') return '/';
    const normalized = parsed.pathname + parsed.search + parsed.hash;
    if (!normalized.startsWith('/') || normalized.startsWith('//')) return '/';
    return normalized;
  } catch {
    return '/';
  }
}
