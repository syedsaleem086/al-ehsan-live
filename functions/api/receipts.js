import { hasPermission } from '../_lib/acl.js';
import {
  BLOCKED_KEYS,
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf
} from '../_lib/http.js';
import {
  getDb,
  isAdminSecretMatch,
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../_lib/auth.js';

const VALID_RECEIPT_ID_RE = /^RG-\d{8}-[A-HJ-NP-Z2-9]{4,24}$/;
const ALLOW_METHODS = 'GET, PATCH, DELETE, OPTIONS';
const MAX_MUTATION_IDS = 100;
const _receiptStatesEnsured = new WeakSet();

async function ensureReceiptStatesTable(db) {
  if (!db || _receiptStatesEnsured.has(db)) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS user_receipt_states (
         user_id TEXT NOT NULL,
         receipt_id TEXT NOT NULL,
         read_at TEXT DEFAULT NULL,
         deleted_at TEXT DEFAULT NULL,
         PRIMARY KEY (user_id, receipt_id)
       )`
    )
    .run();
  _receiptStatesEnsured.add(db);
}

async function loadReceiptById(db, kv, receiptId) {
  if (db) {
    try {
      const row = await db
        .prepare('SELECT payload_json FROM receipts_store WHERE id = ? LIMIT 1')
        .bind(receiptId)
        .first();
      if (row && row.payload_json) {
        const parsed = JSON.parse(row.payload_json);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Fall through to KV lookup
    }
  }
  if (kv) {
    try {
      const kvVal = await kv.get('rcpt:' + receiptId, 'json');
      if (kvVal && typeof kvVal === 'object' && !Array.isArray(kvVal)) {
        return kvVal;
      }
    } catch {
      // Ignore KV failure
    }
  }
  return null;
}

async function loadUserReceiptStates(db, userId) {
  const map = new Map();
  if (!db || !userId) return map;
  try {
    const res = await db
      .prepare('SELECT receipt_id, read_at, deleted_at FROM user_receipt_states WHERE user_id = ?')
      .bind(userId)
      .all();
    const rows = res && Array.isArray(res.results) ? res.results : [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r && r.receipt_id) {
        map.set(String(r.receipt_id), {
          readAt: r.read_at || null,
          deletedAt: r.deleted_at || null
        });
      }
    }
  } catch {
    // Table may not exist on older snapshots; treat all as unread and visible
  }
  return map;
}

function extractValidatedIds(body, urlId = '') {
  let rawIds = [];
  if (body && Array.isArray(body.ids)) {
    rawIds = body.ids;
  } else if (body && typeof body.id === 'string' && body.id.trim()) {
    rawIds = [body.id];
  } else if (urlId) {
    rawIds = [urlId];
  }
  if (!rawIds.length || rawIds.length > MAX_MUTATION_IDS) {
    return { ok: false, error: 'invalid_receipt_ids' };
  }
  const unique = [];
  const seen = new Set();
  for (let i = 0; i < rawIds.length; i++) {
    const rid = typeof rawIds[i] === 'string' ? rawIds[i].trim() : '';
    if (!VALID_RECEIPT_ID_RE.test(rid)) {
      return { ok: false, error: 'invalid_receipt_id' };
    }
    if (!seen.has(rid)) {
      seen.add(rid);
      unique.push(rid);
    }
  }
  return { ok: true, ids: unique };
}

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

    let decorated = one;
    if (auth && auth.user && auth.user.id && isReceiptOwnedByUser(one, auth.user)) {
      const states = await loadUserReceiptStates(db, auth.user.id);
      const st = states.get(id);
      decorated = { ...one, read: Boolean(st && st.readAt), readAt: (st && st.readAt) || null };
    }

    return jsonResponse({
      ok: true,
      storage: foundStorage,
      receipt: decorated,
      receipts: [decorated]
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
  } else if (!targetEmail && sessionEmail) {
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

  // Apply per-user soft-hide and read state for member inbox view (never touches mode=ledger)
  const isPersonalInboxView = Boolean(
    auth && auth.user && auth.user.id && (!email || targetEmail === sessionEmail)
  );
  let unreadCount = 0;
  if (isPersonalInboxView) {
    const stateMap = await loadUserReceiptStates(db, auth.user.id);
    const visible = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rid = String(r.receiptId || '');
      const st = rid ? stateMap.get(rid) : null;
      if (st && st.deletedAt) continue;
      const isRead = Boolean(st && st.readAt);
      if (!isRead) unreadCount++;
      visible.push({
        ...r,
        read: isRead,
        readAt: (st && st.readAt) || null
      });
    }
    rows = visible;
  }

  const summary = summarizeReceipts(rows);
  return jsonResponse({
    ok: true,
    storage: usedStorage,
    receipts: summaryOnly ? [] : rows,
    unreadCount,
    summary,
    limit,
    offset
  }, 200, req, env, cors);
}

export async function onRequestPatch(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);

  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
  }

  const parsed = await readJsonBody(req, 16 * 1024);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const idCheck = extractValidatedIds(body);
  if (!idCheck.ok) {
    return jsonResponse({ ok: false, error: idCheck.error }, 400, req, env, cors);
  }
  if (body.read !== undefined && typeof body.read !== 'boolean') {
    return jsonResponse({ ok: false, error: 'invalid_read_flag' }, 400, req, env, cors);
  }
  const markRead = body.read !== undefined ? body.read : true;

  const db = getDb(env);
  const kv = getReceiptsKv(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    for (let i = 0; i < idCheck.ids.length; i++) {
      const rid = idCheck.ids[i];
      const rcpt = await loadReceiptById(db, kv, rid);
      if (!rcpt || rcpt.receiptId !== rid) {
        return jsonResponse({ ok: false, error: 'receipt_not_found', receiptId: rid }, 404, req, env, cors);
      }
      if (!isReceiptOwnedByUser(rcpt, auth.user)) {
        return jsonResponse({ ok: false, error: 'forbidden', receiptId: rid }, 403, req, env, cors);
      }
    }

    await ensureReceiptStatesTable(db);
    const readAtVal = markRead ? toSqliteUtc() : null;
    const stmts = idCheck.ids.map((rid) =>
      db
        .prepare(
          `INSERT INTO user_receipt_states (user_id, receipt_id, read_at, deleted_at)
           VALUES (?, ?, ?, NULL)
           ON CONFLICT(user_id, receipt_id) DO UPDATE SET read_at = excluded.read_at`
        )
        .bind(auth.user.id, rid, readAtVal)
    );
    await db.batch(stmts);

    return jsonResponse(
      {
        ok: true,
        updatedIds: idCheck.ids,
        read: markRead,
        count: idCheck.ids.length
      },
      200,
      req,
      env,
      cors
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}

export async function onRequestDelete(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);

  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
  }

  const url = new URL(req.url);
  const urlId = (url.searchParams.get('id') || '').trim();
  let body = null;
  if (!urlId) {
    const parsed = await readJsonBody(req, 16 * 1024);
    if (!parsed.ok) {
      return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
    }
    body = parsed.data;
  }

  const idCheck = extractValidatedIds(body, urlId);
  if (!idCheck.ok) {
    return jsonResponse({ ok: false, error: idCheck.error }, 400, req, env, cors);
  }

  const db = getDb(env);
  const kv = getReceiptsKv(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    for (let i = 0; i < idCheck.ids.length; i++) {
      const rid = idCheck.ids[i];
      const rcpt = await loadReceiptById(db, kv, rid);
      if (!rcpt || rcpt.receiptId !== rid) {
        return jsonResponse({ ok: false, error: 'receipt_not_found', receiptId: rid }, 404, req, env, cors);
      }
      if (!isReceiptOwnedByUser(rcpt, auth.user)) {
        return jsonResponse({ ok: false, error: 'forbidden', receiptId: rid }, 403, req, env, cors);
      }
    }

    await ensureReceiptStatesTable(db);
    const nowStr = toSqliteUtc();
    const stmts = idCheck.ids.map((rid) =>
      db
        .prepare(
          `INSERT INTO user_receipt_states (user_id, receipt_id, read_at, deleted_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(user_id, receipt_id) DO UPDATE SET
             deleted_at = excluded.deleted_at,
             read_at = COALESCE(user_receipt_states.read_at, excluded.read_at)`
        )
        .bind(auth.user.id, rid, nowStr, nowStr)
    );
    await db.batch(stmts);

    try {
      await writeAuditLog(db, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email || '',
        action: 'receipt.user_soft_delete',
        targetType: 'receipt',
        targetId: idCheck.ids.slice(0, 5).join(','),
        details: {
          count: idCheck.ids.length,
          ids: idCheck.ids
        },
        ipHash: await getClientIpHash(req, env)
      });
    } catch {
      // Non-fatal audit write failure
    }

    return jsonResponse(
      {
        ok: true,
        hiddenIds: idCheck.ids,
        deletedIds: idCheck.ids,
        count: idCheck.ids.length
      },
      200,
      req,
      env,
      cors
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
