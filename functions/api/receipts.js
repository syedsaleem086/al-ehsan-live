import { hasPermission } from '../_lib/acl.js';
import {
  BLOCKED_KEYS,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse
} from '../_lib/http.js';
import {
  getDb,
  isAdminSecretMatch,
  requireAuth
} from '../_lib/auth.js';

const VALID_RECEIPT_ID_RE = /^RG-\d{8}-[A-HJ-NP-Z2-9]{4,24}$/;
const ALLOW_METHODS = 'GET, OPTIONS';

function getReceiptsKv(env) {
  return (env && (env.RECEIPTS_KV || env.AE_KV)) || null;
}

function isReceiptOwnedByUser(receipt, user) {
  if (!receipt || typeof receipt !== 'object' || !user) return false;
  if (receipt.userId && user.id) {
    return String(receipt.userId) === String(user.id);
  }
  const rEmail = typeof receipt.donorEmail === 'string' ? receipt.donorEmail.trim().toLowerCase() : '';
  const uEmail = typeof user.email === 'string' ? user.email.trim().toLowerCase() : '';
  return Boolean(rEmail && uEmail && rEmail === uEmail);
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

function sortReceiptsDesc(list) {
  list.sort((a, b) => {
    const am = Number(a.createdAtMs) || Date.parse(a.createdAt || '') || 0;
    const bm = Number(b.createdAtMs) || Date.parse(b.createdAt || '') || 0;
    return bm - am;
  });
  return list;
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
  const verifiedTotalsByCurrency = Object.create(null);
  let verifiedCount = 0;

  for (let i = 0; i < receipts.length; i++) {
    const r = receipts[i];
    if (!r || typeof r !== 'object') continue;
    const cur = typeof r.currency === 'string' && !BLOCKED_KEYS.has(r.currency) ? r.currency : 'INR';
    const amt = Number(r.amount) || 0;
    totalsByCurrency[cur] = Math.round(((totalsByCurrency[cur] || 0) + amt) * 100) / 100;
    if (r.verified === true) {
      verifiedCount++;
      verifiedTotalsByCurrency[cur] = Math.round(((verifiedTotalsByCurrency[cur] || 0) + amt) * 100) / 100;
    }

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
    verifiedCount,
    totalsByCurrency,
    verifiedTotalsByCurrency,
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
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);

  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  // Strictly enforce authentication on all receipt reads (no unauthenticated IDOR)
  const viaAdminSecret = await isAdminSecretMatch(req, env);
  let auth = null;
  let isHundiAdmin = viaAdminSecret;

  if (!viaAdminSecret) {
    auth = await requireAuth(req, env);
    if (!auth.ok) return auth.response;
    isHundiAdmin = hasPermission(auth, 'AlEhsan::hundi_view');
  }

  const url = new URL(req.url);
  const id = (url.searchParams.get('id') || '').trim();
  const email = (url.searchParams.get('email') || '').trim().toLowerCase();
  const mode = (url.searchParams.get('mode') || '').trim().toLowerCase();
  const summaryOnly = url.searchParams.get('summaryOnly') === '1' || url.searchParams.get('summaryOnly') === 'true';
  const verifiedOnly = url.searchParams.get('verifiedOnly') === '1' || url.searchParams.get('verifiedOnly') === 'true';
  const limit = Math.max(1, Math.min(200, parseInt(url.searchParams.get('limit') || '50', 10) || 50));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);

  const db = getDb(env);
  const kv = getReceiptsKv(env);

  // 1. Single receipt lookup by ID
  if (id) {
    if (!VALID_RECEIPT_ID_RE.test(id)) {
      return jsonResponse({ ok: false, error: 'invalid_receipt_id' }, 400, req, env, cors);
    }
    if (!db && !kv) {
      return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404, req, env, cors);
    }

    let one = null;
    let foundStorage = 'kv';
    let d1Failed = false;
    let kvFailed = false;

    if (db) {
      try {
        const row = await db.prepare('SELECT payload_json FROM receipts_store WHERE id = ?').bind(id).first();
        if (row && row.payload_json) {
          try {
            const parsed = JSON.parse(row.payload_json);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              one = parsed;
              foundStorage = 'd1';
            }
          } catch {
            d1Failed = true;
          }
        }
      } catch {
        d1Failed = true;
      }
    }

    if (!one && kv) {
      try {
        const kvVal = await kv.get('rcpt:' + id, 'json');
        if (kvVal && typeof kvVal === 'object' && !Array.isArray(kvVal)) {
          one = kvVal;
          foundStorage = 'kv';
        }
      } catch {
        kvFailed = true;
      }
    }

    if (!one && (db ? d1Failed : true) && (kv ? kvFailed : true)) {
      return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env, cors);
    }

    if (!one || one.receiptId !== id) {
      return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404, req, env, cors);
    }

    // Strict ownership enforcement: non-admin users may only access their own receipts
    if (!isHundiAdmin && !isReceiptOwnedByUser(one, auth && auth.user)) {
      return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, cors);
    }

    return jsonResponse({
      ok: true,
      storage: foundStorage,
      receipt: one,
      receipts: [one]
    }, 200, req, env, cors);
  }

  // 2. Full global ledger requires AlEhsan::hundi_view permission
  if (mode === 'ledger') {
    if (!isHundiAdmin) {
      return jsonResponse({ ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::hundi_view' }, 403, req, env, cors);
    }
    if (!db && !kv) {
      return jsonResponse({
        ok: true,
        storage: 'client_local',
        receipts: [],
        summary: summarizeReceipts([]),
        limit,
        offset
      }, 200, req, env, cors);
    }

    let rows = null;
    let usedStorage = 'd1';
    let d1Failed = false;

    if (db) {
      try {
        const sql = verifiedOnly
          ? 'SELECT payload_json FROM receipts_store WHERE verified = 1 ORDER BY created_at DESC LIMIT ? OFFSET ?'
          : 'SELECT payload_json FROM receipts_store ORDER BY created_at DESC LIMIT ? OFFSET ?';
        const res = await db.prepare(sql).bind(limit, offset).all();
        rows = parseD1ReceiptRows(res && res.results);
      } catch {
        d1Failed = true;
      }
    }

    // Only fall back to KV when D1 is unavailable or failed (eliminates unconditional N+1 KV fan-out)
    if (rows === null && kv) {
      usedStorage = 'kv';
      try {
        const ledgerIds = await kv.get('rcpt:ledger', 'json');
        const ids = Array.isArray(ledgerIds)
          ? ledgerIds.filter((rid) => typeof rid === 'string' && VALID_RECEIPT_ID_RE.test(rid)).slice(offset, offset + limit)
          : [];
        const fetched = (await Promise.all(ids.map((rid) => kv.get('rcpt:' + rid, 'json').catch(() => null))))
          .filter((r) => r && typeof r === 'object' && !Array.isArray(r));
        rows = sortReceiptsDesc(verifiedOnly ? fetched.filter((r) => r.verified === true) : fetched);
      } catch {
        if (d1Failed || !db) {
          return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env, cors);
        }
        rows = [];
      }
    }

    if (rows === null) {
      return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env, cors);
    }

    const summary = summarizeReceipts(rows);
    return jsonResponse({
      ok: true,
      storage: usedStorage,
      receipts: summaryOnly ? [] : rows,
      summary,
      limit,
      offset
    }, 200, req, env, cors);
  }

  // 3. Per-donor email lookup (or default own receipts for authenticated users)
  const sessionEmail = auth && auth.user && typeof auth.user.email === 'string'
    ? auth.user.email.trim().toLowerCase()
    : '';
  let targetEmail = email;

  if (!isHundiAdmin) {
    if (targetEmail && targetEmail !== sessionEmail) {
      return jsonResponse({ ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::hundi_view' }, 403, req, env, cors);
    }
    targetEmail = sessionEmail;
  }

  if (!targetEmail) {
    return jsonResponse({
      ok: true,
      storage: db ? 'd1' : (kv ? 'kv' : 'client_local'),
      receipts: [],
      summary: summarizeReceipts([]),
      limit,
      offset
    }, 200, req, env, cors);
  }

  if (!db && !kv) {
    return jsonResponse({
      ok: true,
      storage: 'client_local',
      receipts: [],
      summary: summarizeReceipts([]),
      limit,
      offset
    }, 200, req, env, cors);
  }

  let rows = null;
  let usedStorage = 'd1';
  let d1Failed = false;

  if (db) {
    try {
      const sql = verifiedOnly
        ? 'SELECT payload_json FROM receipts_store WHERE donor_email = ? AND verified = 1 ORDER BY created_at DESC LIMIT ? OFFSET ?'
        : 'SELECT payload_json FROM receipts_store WHERE donor_email = ? ORDER BY created_at DESC LIMIT ? OFFSET ?';
      const res = await db.prepare(sql).bind(targetEmail, limit, offset).all();
      rows = parseD1ReceiptRows(res && res.results);
    } catch {
      d1Failed = true;
    }
  }

  if (rows === null && kv) {
    usedStorage = 'kv';
    try {
      const emIds = await kv.get('rcpt:email:' + targetEmail, 'json');
      const ids = Array.isArray(emIds)
        ? emIds.filter((rid) => typeof rid === 'string' && VALID_RECEIPT_ID_RE.test(rid)).slice(offset, offset + limit)
        : [];
      const fetched = (await Promise.all(ids.map((rid) => kv.get('rcpt:' + rid, 'json').catch(() => null))))
        .filter((r) => r && typeof r === 'object' && !Array.isArray(r));
      rows = sortReceiptsDesc(verifiedOnly ? fetched.filter((r) => r.verified === true) : fetched);
    } catch {
      if (d1Failed || !db) {
        return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env, cors);
      }
      rows = [];
    }
  }

  if (rows === null) {
    return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env, cors);
  }

  // Defense in depth: filter non-admin results strictly to rows owned by auth.user
  if (!isHundiAdmin) {
    rows = rows.filter((r) => isReceiptOwnedByUser(r, auth && auth.user));
  }

  const summary = summarizeReceipts(rows);
  return jsonResponse({
    ok: true,
    storage: usedStorage,
    receipts: summaryOnly ? [] : rows,
    summary,
    limit,
    offset
  }, 200, req, env, cors);
}
