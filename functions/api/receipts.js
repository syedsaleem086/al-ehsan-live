const VALID_RECEIPT_ID_RE = /^RG-\d{8}-[A-HJ-NP-Z2-9]{4,12}$/;
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOW_METHODS = 'GET, OPTIONS';
const ALLOW_HEADERS = 'Content-Type, Authorization, X-Admin-Secret, X-RG-Admin-Key, X-Receipt-Token';
const UNAUTH_ERROR = 'Authentication or valid receipt access token required';

function getCorsHeaders(request, env) {
  const headers = { Vary: 'Origin' };
  if (!request) return headers;
  const origin = request.headers.get('Origin') || '';
  if (!origin) return headers;

  const allowed = new Set();
  try {
    allowed.add(new URL(request.url).origin);
  } catch {}

  const extra = env && typeof env.ALLOWED_ORIGINS === 'string' ? env.ALLOWED_ORIGINS : '';
  if (extra) {
    const parts = extra.split(',');
    for (let i = 0; i < parts.length; i++) {
      const o = parts[i].trim();
      if (o && o !== '*') allowed.add(o);
    }
  }

  if (allowed.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = ALLOW_METHODS;
    headers['Access-Control-Allow-Headers'] = ALLOW_HEADERS;
  }
  return headers;
}

function isDisallowedOrigin(request, env) {
  const origin = request ? (request.headers.get('Origin') || '') : '';
  if (!origin) return false;
  return !getCorsHeaders(request, env)['Access-Control-Allow-Origin'];
}

function jsonResponse(payload, status = 200, request = null, env = null) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...getCorsHeaders(request, env)
    }
  });
}

async function timingSafeEqualStr(a, b) {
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

function getAdminSecrets(env) {
  const out = [];
  if (!env || typeof env !== 'object') return out;
  const candidates = [env.ADMIN_SECRET, env.RG_ADMIN_KEY];
  for (let i = 0; i < candidates.length; i++) {
    const val = typeof candidates[i] === 'string' ? candidates[i].trim() : '';
    if (val && !out.includes(val)) out.push(val);
  }
  return out;
}

async function isAdminRequest(request, env) {
  const secrets = getAdminSecrets(env);
  if (!secrets.length) return false;

  const provided = [];
  const auth = request.headers.get('Authorization') || '';
  if (/^bearer\s+/i.test(auth)) {
    const tok = auth.replace(/^bearer\s+/i, '').trim();
    if (tok) provided.push(tok);
  }
  const xAdmin = (request.headers.get('X-Admin-Secret') || '').trim();
  if (xAdmin) provided.push(xAdmin);
  const xRg = (request.headers.get('X-RG-Admin-Key') || '').trim();
  if (xRg) provided.push(xRg);
  if (!provided.length) return false;

  let matched = false;
  for (let i = 0; i < provided.length; i++) {
    for (let j = 0; j < secrets.length; j++) {
      if (await timingSafeEqualStr(provided[i], secrets[j])) {
        matched = true;
      }
    }
  }
  return matched;
}

function getHmacSecret(env) {
  if (!env || typeof env !== 'object') return '';
  const candidates = [env.RECEIPT_HMAC_SECRET, env.ADMIN_SECRET, env.RG_ADMIN_KEY];
  for (let i = 0; i < candidates.length; i++) {
    const val = typeof candidates[i] === 'string' ? candidates[i].trim() : '';
    if (val) return val;
  }
  return '';
}

async function verifyReceiptToken(env, receiptId, token) {
  const secret = getHmacSecret(env);
  if (!secret || !receiptId || typeof token !== 'string') return false;
  const cleaned = token.trim();
  if (!cleaned) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('receipt:' + receiptId)));
  let expected = '';
  for (let i = 0; i < sig.length; i++) {
    expected += sig[i].toString(16).padStart(2, '0');
  }
  return timingSafeEqualStr(cleaned, expected);
}

function getReceiptsKv(env) {
  return (env && (env.RECEIPTS_KV || env.AE_KV)) || null;
}

function summarizeReceipts(receipts) {
  const byCategory = Object.create(null);
  byCategory.sadaqa = Object.create(null);
  byCategory.ahdiya = Object.create(null);
  byCategory.atiya = Object.create(null);
  byCategory.zakaat = Object.create(null);
  byCategory.khankah = Object.create(null);
  byCategory.madrasa = Object.create(null);
  const totalsByCurrency = Object.create(null);

  for (let i = 0; i < receipts.length; i++) {
    const r = receipts[i];
    if (!r || typeof r !== 'object') continue;
    const cur = typeof r.currency === 'string' && !BLOCKED_KEYS.has(r.currency) ? r.currency : 'INR';
    const amt = Number(r.amount) || 0;
    totalsByCurrency[cur] = Math.round(((totalsByCurrency[cur] || 0) + amt) * 100) / 100;

    const fb = r.fundBreakdown && typeof r.fundBreakdown === 'object' && Object.keys(r.fundBreakdown).length
      ? r.fundBreakdown
      : { [r.fundCategory || 'sadaqa']: amt };

    const entries = Object.entries(fb);
    for (let j = 0; j < entries.length; j++) {
      const cat = entries[j][0];
      if (BLOCKED_KEYS.has(cat)) continue;
      const val = Number(entries[j][1]) || 0;
      if (!byCategory[cat]) byCategory[cat] = Object.create(null);
      byCategory[cat][cur] = Math.round(((byCategory[cat][cur] || 0) + val) * 100) / 100;
    }
  }

  return {
    count: receipts.length,
    totalsByCurrency,
    byCategory
  };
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
      ...getCorsHeaders(req, env)
    }
  });
}

export async function onRequestGet(context) {
  const req = context.request;
  const env = context.env;

  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const url = new URL(req.url);
  const id = (url.searchParams.get('id') || '').trim();
  const email = (url.searchParams.get('email') || '').trim().toLowerCase();
  const mode = (url.searchParams.get('mode') || '').trim().toLowerCase();
  const token = (url.searchParams.get('token') || req.headers.get('X-Receipt-Token') || '').trim();
  const isAdmin = await isAdminRequest(req, env);
  const kv = getReceiptsKv(env);

  try {
    if (id) {
      if (!isAdmin) {
        const tokenOk = VALID_RECEIPT_ID_RE.test(id) && token ? await verifyReceiptToken(env, id, token) : false;
        if (!tokenOk) {
          return jsonResponse({ ok: false, error: UNAUTH_ERROR }, 401, req, env);
        }
      } else if (!VALID_RECEIPT_ID_RE.test(id)) {
        return jsonResponse({ ok: false, error: 'invalid_receipt_id' }, 400, req, env);
      }

      if (!kv) {
        return jsonResponse({
          ok: true,
          storage: 'client_local',
          receipts: [],
          summary: summarizeReceipts([])
        }, 200, req, env);
      }

      const one = await kv.get('rcpt:' + id, 'json');
      if (!one || typeof one !== 'object' || Array.isArray(one) || one.receiptId !== id) {
        return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404, req, env);
      }
      return jsonResponse({
        ok: true,
        storage: 'kv',
        receipt: one,
        receipts: [one]
      }, 200, req, env);
    }

    // Email enumeration, full ledger, and default reads strictly require admin authentication
    if (!isAdmin) {
      return jsonResponse({ ok: false, error: UNAUTH_ERROR }, 401, req, env);
    }

    if (!kv) {
      return jsonResponse({
        ok: true,
        storage: 'client_local',
        receipts: [],
        summary: summarizeReceipts([])
      }, 200, req, env);
    }

    if (email) {
      const emIds = await kv.get('rcpt:email:' + email, 'json');
      const ids = Array.isArray(emIds) ? emIds.filter((rid) => typeof rid === 'string' && VALID_RECEIPT_ID_RE.test(rid)).slice(0, 100) : [];
      const rows = (await Promise.all(ids.map((rid) => kv.get('rcpt:' + rid, 'json').catch(() => null))))
        .filter((r) => r && typeof r === 'object' && !Array.isArray(r));
      return jsonResponse({
        ok: true,
        storage: 'kv',
        receipts: rows,
        summary: summarizeReceipts(rows)
      }, 200, req, env);
    }

    if (mode === 'ledger') {
      const ledgerIds = await kv.get('rcpt:ledger', 'json');
      const ids = Array.isArray(ledgerIds) ? ledgerIds.filter((rid) => typeof rid === 'string' && VALID_RECEIPT_ID_RE.test(rid)).slice(0, 200) : [];
      const rows = (await Promise.all(ids.map((rid) => kv.get('rcpt:' + rid, 'json').catch(() => null))))
        .filter((r) => r && typeof r === 'object' && !Array.isArray(r));
      return jsonResponse({
        ok: true,
        storage: 'kv',
        receipts: rows,
        summary: summarizeReceipts(rows)
      }, 200, req, env);
    }

    return jsonResponse({
      ok: true,
      storage: 'kv',
      receipts: [],
      summary: summarizeReceipts([])
    }, 200, req, env);
  } catch {
    return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env);
  }
}
