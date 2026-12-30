import { hasPermission } from '../_lib/acl.js';
import {
  BLOCKED_KEYS,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  timingSafeEqualStr
} from '../_lib/http.js';
import {
  getDb,
  isAdminSecretMatch,
  resolveAuthContext
} from '../_lib/auth.js';

const VALID_RECEIPT_ID_RE = /^RG-\d{8}-[A-HJ-NP-Z2-9]{4,12}$/;
const ALLOW_METHODS = 'GET, OPTIONS';
const UNAUTH_ERROR = 'Authentication or valid receipt access token required';

async function isAdminRequest(request, env) {
  if (await isAdminSecretMatch(request, env)) {
    return true;
  }
  const authCtx = await resolveAuthContext(request, env);
  return Boolean(authCtx.authenticated && hasPermission(authCtx, 'AlEhsan::hundi_view'));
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

function parseD1ReceiptRows(rows) {
  const out = [];
  if (!Array.isArray(rows)) return out;
  for (let i = 0; i < rows.length; i++) {
    try {
      const parsed = JSON.parse(rows[i].payload_json);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        out.push(parsed);
      }
    } catch {
      // Skip malformed row
    }
  }
  return out;
}

function mergeReceipts(d1Rows, kvRows) {
  const map = new Map();
  for (let i = 0; i < kvRows.length; i++) {
    const r = kvRows[i];
    if (r && r.receiptId) map.set(r.receiptId, r);
  }
  for (let i = 0; i < d1Rows.length; i++) {
    const r = d1Rows[i];
    if (r && r.receiptId) map.set(r.receiptId, r);
  }
  const merged = Array.from(map.values());
  merged.sort((a, b) => {
    const am = Number(a.createdAtMs) || Date.parse(a.createdAt || '') || 0;
    const bm = Number(b.createdAtMs) || Date.parse(b.createdAt || '') || 0;
    return bm - am;
  });
  return merged;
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

  const url = new URL(req.url);
  const id = (url.searchParams.get('id') || '').trim();
  const email = (url.searchParams.get('email') || '').trim().toLowerCase();
  const mode = (url.searchParams.get('mode') || '').trim().toLowerCase();
  const token = (url.searchParams.get('token') || req.headers.get('X-Receipt-Token') || '').trim();
  const isAdmin = await isAdminRequest(req, env);
  const db = getDb(env);
  const kv = getReceiptsKv(env);

  try {
    if (id) {
      if (!isAdmin) {
        const tokenOk = VALID_RECEIPT_ID_RE.test(id) && token ? await verifyReceiptToken(env, id, token) : false;
        if (!tokenOk) {
          return jsonResponse({ ok: false, error: UNAUTH_ERROR }, 401, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
        }
      } else if (!VALID_RECEIPT_ID_RE.test(id)) {
        return jsonResponse({ ok: false, error: 'invalid_receipt_id' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }

      if (!db && !kv) {
        return jsonResponse({
          ok: true,
          storage: 'client_local',
          receipts: [],
          summary: summarizeReceipts([])
        }, 200, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }

      let one = null;
      let foundStorage = 'kv';

      if (db) {
        const row = await db.prepare('SELECT payload_json FROM receipts_store WHERE id = ?').bind(id).first();
        if (row && row.payload_json) {
          one = JSON.parse(row.payload_json);
          foundStorage = 'd1';
        }
      }
      if (!one && kv) {
        one = await kv.get('rcpt:' + id, 'json');
        foundStorage = 'kv';
      }

      if (!one || typeof one !== 'object' || Array.isArray(one) || one.receiptId !== id) {
        return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }
      return jsonResponse({
        ok: true,
        storage: foundStorage,
        receipt: one,
        receipts: [one]
      }, 200, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    // Email enumeration, full ledger, and default reads strictly require admin authentication
    if (!isAdmin) {
      return jsonResponse({ ok: false, error: UNAUTH_ERROR }, 401, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    if (!db && !kv) {
      return jsonResponse({
        ok: true,
        storage: 'client_local',
        receipts: [],
        summary: summarizeReceipts([])
      }, 200, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    if (email) {
      let d1Rows = [];
      let kvRows = [];
      if (db) {
        const res = await db
          .prepare('SELECT payload_json FROM receipts_store WHERE donor_email = ? ORDER BY created_at DESC LIMIT 100')
          .bind(email)
          .all();
        d1Rows = parseD1ReceiptRows(res && res.results);
      }
      if (kv) {
        const emIds = await kv.get('rcpt:email:' + email, 'json');
        const ids = Array.isArray(emIds) ? emIds.filter((rid) => typeof rid === 'string' && VALID_RECEIPT_ID_RE.test(rid)).slice(0, 100) : [];
        kvRows = (await Promise.all(ids.map((rid) => kv.get('rcpt:' + rid, 'json').catch(() => null))))
          .filter((r) => r && typeof r === 'object' && !Array.isArray(r));
      }
      const rows = mergeReceipts(d1Rows, kvRows).slice(0, 100);
      return jsonResponse({
        ok: true,
        storage: db ? 'd1' : 'kv',
        receipts: rows,
        summary: summarizeReceipts(rows)
      }, 200, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    if (mode === 'ledger') {
      let d1Rows = [];
      let kvRows = [];
      if (db) {
        const res = await db
          .prepare('SELECT payload_json FROM receipts_store ORDER BY created_at DESC LIMIT 200')
          .all();
        d1Rows = parseD1ReceiptRows(res && res.results);
      }
      if (kv) {
        const ledgerIds = await kv.get('rcpt:ledger', 'json');
        const ids = Array.isArray(ledgerIds) ? ledgerIds.filter((rid) => typeof rid === 'string' && VALID_RECEIPT_ID_RE.test(rid)).slice(0, 200) : [];
        kvRows = (await Promise.all(ids.map((rid) => kv.get('rcpt:' + rid, 'json').catch(() => null))))
          .filter((r) => r && typeof r === 'object' && !Array.isArray(r));
      }
      const rows = mergeReceipts(d1Rows, kvRows).slice(0, 200);
      return jsonResponse({
        ok: true,
        storage: db ? 'd1' : 'kv',
        receipts: rows,
        summary: summarizeReceipts(rows)
      }, 200, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    return jsonResponse({
      ok: true,
      storage: db ? 'd1' : 'kv',
      receipts: [],
      summary: summarizeReceipts([])
    }, 200, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  } catch {
    return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}
