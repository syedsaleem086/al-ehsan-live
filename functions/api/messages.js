import { hasPermission } from '../_lib/acl.js';
import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  randomHex,
  readJsonBody,
  sanitizeText,
  verifyCsrf
} from '../_lib/http.js';
import {
  getDb,
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../_lib/auth.js';

const ALLOW_METHODS = 'GET, POST, PATCH, DELETE, OPTIONS';
const VALID_CATEGORIES = new Set(['general', 'admin', 'hazrath', 'rabta', 'system']);
const VALID_MSG_ID_RE = /^[A-Za-z0-9_\-]{3,128}$/;
const MAX_BODY_BYTES = 32 * 1024;
const MAX_MUTATION_IDS = 100;
const _tablesEnsured = new WeakSet();

async function ensureMessageTables(db) {
  if (!db || _tablesEnsured.has(db)) return;
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS user_messages (
         id TEXT PRIMARY KEY,
         user_id TEXT DEFAULT NULL,
         category TEXT NOT NULL DEFAULT 'general',
         title_en TEXT NOT NULL DEFAULT '',
         title_ur TEXT NOT NULL DEFAULT '',
         body_en TEXT NOT NULL DEFAULT '',
         body_ur TEXT NOT NULL DEFAULT '',
         sender_en TEXT NOT NULL DEFAULT '',
         sender_ur TEXT NOT NULL DEFAULT '',
         created_at_ms INTEGER NOT NULL,
         expires_at_ms INTEGER DEFAULT NULL
       )`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS user_message_states (
         user_id TEXT NOT NULL,
         message_id TEXT NOT NULL,
         read_at TEXT DEFAULT NULL,
         deleted_at TEXT DEFAULT NULL,
         PRIMARY KEY (user_id, message_id)
       )`
    )
  ]);
  _tablesEnsured.add(db);
}

function extractMessageIds(body, urlId = '') {
  let rawIds = [];
  if (body && Array.isArray(body.ids)) {
    rawIds = body.ids;
  } else if (body && typeof body.id === 'string' && body.id.trim()) {
    rawIds = [body.id];
  } else if (urlId) {
    rawIds = [urlId];
  }
  if (!rawIds.length || rawIds.length > MAX_MUTATION_IDS) {
    return { ok: false, error: 'invalid_message_ids' };
  }
  const unique = [];
  const seen = new Set();
  for (let i = 0; i < rawIds.length; i++) {
    const mid = typeof rawIds[i] === 'string' ? rawIds[i].trim() : '';
    if (!VALID_MSG_ID_RE.test(mid)) {
      return { ok: false, error: 'invalid_message_id' };
    }
    if (!seen.has(mid)) {
      seen.add(mid);
      unique.push(mid);
    }
  }
  return { ok: true, ids: unique };
}

function serializeMessageRow(row) {
  const createdAtMs = Number(row.created_at_ms) || 0;
  return {
    id: row.id,
    userId: row.user_id || null,
    isBroadcast: !row.user_id,
    category: row.category || 'admin',
    titleEn: row.title_en || '',
    titleUr: row.title_ur || '',
    bodyEn: row.body_en || '',
    bodyUr: row.body_ur || '',
    senderEn: row.sender_en || 'Khanqah Admin',
    senderUr: row.sender_ur || 'انتظامیہ خانقاہ',
    createdAtMs,
    expiresAtMs: row.expires_at_ms !== null && row.expires_at_ms !== undefined ? Number(row.expires_at_ms) : null,
    createdAt: createdAtMs > 0 ? toSqliteUtc(createdAtMs) : null,
    read: Boolean(row.read_at),
    readAt: row.read_at || null
  };
}

function canSendMessages(auth) {
  return Boolean(
    auth &&
    (auth.isSuperAdmin ||
      hasPermission(auth, 'AlEhsan::messages_send') ||
      hasPermission(auth, 'AlEhsan::announcements_create'))
  );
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

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  const url = new URL(req.url);
  const categoryRaw = (url.searchParams.get('category') || '').trim().toLowerCase();
  const category = VALID_CATEGORIES.has(categoryRaw) ? categoryRaw : '';
  const unreadOnly = url.searchParams.get('unreadOnly') === '1' || url.searchParams.get('unreadOnly') === 'true' ? 1 : 0;
  const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get('limit') || '50', 10) || 50));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);
  const nowMs = Date.now();
  const userId = auth.user.id;

  try {
    await ensureMessageTables(db);

    const [listRes, unreadRow] = await Promise.all([
      db
        .prepare(
          `SELECT
             m.id, m.user_id, m.category,
             m.title_en, m.title_ur, m.body_en, m.body_ur,
             m.sender_en, m.sender_ur,
             m.created_at_ms, m.expires_at_ms,
             s.read_at
           FROM user_messages m
           LEFT JOIN user_message_states s
             ON s.message_id = m.id AND s.user_id = ?
           WHERE (m.user_id = ? OR m.user_id IS NULL)
             AND s.deleted_at IS NULL
             AND (m.expires_at_ms IS NULL OR m.expires_at_ms > ?)
             AND (? = '' OR m.category = ?)
             AND (? = 0 OR s.read_at IS NULL)
           ORDER BY m.created_at_ms DESC
           LIMIT ? OFFSET ?`
        )
        .bind(userId, userId, nowMs, category, category, unreadOnly, limit, offset)
        .all(),
      db
        .prepare(
          `SELECT COUNT(*) AS cnt
           FROM user_messages m
           LEFT JOIN user_message_states s
             ON s.message_id = m.id AND s.user_id = ?
           WHERE (m.user_id = ? OR m.user_id IS NULL)
             AND s.deleted_at IS NULL
             AND s.read_at IS NULL
             AND (m.expires_at_ms IS NULL OR m.expires_at_ms > ?)`
        )
        .bind(userId, userId, nowMs)
        .first()
    ]);

    const rows = listRes && Array.isArray(listRes.results) ? listRes.results : [];
    const messages = rows.map(serializeMessageRow);
    const unreadCount = Number(unreadRow && unreadRow.cnt) || 0;

    return jsonResponse(
      {
        ok: true,
        messages,
        items: messages,
        unreadCount,
        limit,
        offset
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

  const idCheck = extractMessageIds(body);
  if (!idCheck.ok) {
    return jsonResponse({ ok: false, error: idCheck.error }, 400, req, env, cors);
  }
  if (body.read !== undefined && typeof body.read !== 'boolean') {
    return jsonResponse({ ok: false, error: 'invalid_read_flag' }, 400, req, env, cors);
  }
  const markRead = body.read !== undefined ? body.read : true;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    await ensureMessageTables(db);
    const idsJson = JSON.stringify(idCheck.ids);
    const allowedRes = await db
      .prepare(
        `SELECT id FROM user_messages
         WHERE id IN (SELECT value FROM json_each(?))
           AND (user_id = ? OR user_id IS NULL)`
      )
      .bind(idsJson, auth.user.id)
      .all();

    const allowedIds = (allowedRes && Array.isArray(allowedRes.results) ? allowedRes.results : []).map((r) => String(r.id));
    if (allowedIds.length !== idCheck.ids.length) {
      return jsonResponse({ ok: false, error: 'message_not_found_or_forbidden' }, 404, req, env, cors);
    }

    const readAtVal = markRead ? toSqliteUtc() : null;
    const stmts = allowedIds.map((mid) =>
      db
        .prepare(
          `INSERT INTO user_message_states (user_id, message_id, read_at, deleted_at)
           VALUES (?, ?, ?, NULL)
           ON CONFLICT(user_id, message_id) DO UPDATE SET read_at = excluded.read_at`
        )
        .bind(auth.user.id, mid, readAtVal)
    );
    await db.batch(stmts);

    return jsonResponse(
      {
        ok: true,
        updatedIds: allowedIds,
        read: markRead,
        count: allowedIds.length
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

  const idCheck = extractMessageIds(body, urlId);
  if (!idCheck.ok) {
    return jsonResponse({ ok: false, error: idCheck.error }, 400, req, env, cors);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    await ensureMessageTables(db);
    const idsJson = JSON.stringify(idCheck.ids);
    const allowedRes = await db
      .prepare(
        `SELECT id FROM user_messages
         WHERE id IN (SELECT value FROM json_each(?))
           AND (user_id = ? OR user_id IS NULL)`
      )
      .bind(idsJson, auth.user.id)
      .all();

    const allowedIds = (allowedRes && Array.isArray(allowedRes.results) ? allowedRes.results : []).map((r) => String(r.id));
    if (allowedIds.length !== idCheck.ids.length) {
      return jsonResponse({ ok: false, error: 'message_not_found_or_forbidden' }, 404, req, env, cors);
    }

    const nowStr = toSqliteUtc();
    const stmts = allowedIds.map((mid) =>
      db
        .prepare(
          `INSERT INTO user_message_states (user_id, message_id, read_at, deleted_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(user_id, message_id) DO UPDATE SET
             deleted_at = excluded.deleted_at,
             read_at = COALESCE(user_message_states.read_at, excluded.read_at)`
        )
        .bind(auth.user.id, mid, nowStr, nowStr)
    );
    await db.batch(stmts);

    try {
      await writeAuditLog(db, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email || '',
        action: 'message.user_soft_delete',
        targetType: 'user_message',
        targetId: allowedIds.slice(0, 5).join(','),
        details: {
          count: allowedIds.length,
          ids: allowedIds
        },
        ipHash: await getClientIpHash(req, env)
      });
    } catch {
      // Non-fatal audit failure
    }

    return jsonResponse(
      {
        ok: true,
        deletedIds: allowedIds,
        count: allowedIds.length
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

export async function onRequestPost(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;
  if (!canSendMessages(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::messages_send' },
      403,
      req,
      env,
      cors
    );
  }

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
  }

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const categoryRaw = typeof body.category === 'string' ? body.category.trim().toLowerCase() : 'admin';
  const category = categoryRaw || 'admin';
  if (!VALID_CATEGORIES.has(category)) {
    return jsonResponse({ ok: false, error: 'invalid_category' }, 400, req, env, cors);
  }

  const titleEn = sanitizeText(body.titleEn || body.titleUr || '', 180);
  const titleUr = sanitizeText(body.titleUr || '', 220);
  const bodyEn = sanitizeText(body.bodyEn || body.bodyUr || '', 2800, true);
  const bodyUr = sanitizeText(body.bodyUr || '', 3200, true);
  const senderEn = sanitizeText(body.senderEn || '', 90) || 'Khanqah Admin';
  const senderUr = sanitizeText(body.senderUr || '', 110) || 'انتظامیہ خانقاہ';

  if (!titleEn || !bodyEn) {
    return jsonResponse({ ok: false, error: 'missing_title_or_body' }, 400, req, env, cors);
  }

  let targetUserId = null;
  if (body.userId !== undefined && body.userId !== null && String(body.userId).trim() !== '') {
    const uid = String(body.userId).trim();
    if (!VALID_MSG_ID_RE.test(uid)) {
      return jsonResponse({ ok: false, error: 'invalid_user_id' }, 400, req, env, cors);
    }
    targetUserId = uid;
  }

  let expiresAtMs = null;
  const nowMs = Date.now();
  if (body.expiresAtMs !== undefined && body.expiresAtMs !== null && body.expiresAtMs !== '') {
    const expNum = Number(body.expiresAtMs);
    if (!Number.isFinite(expNum) || expNum <= nowMs) {
      return jsonResponse({ ok: false, error: 'invalid_expires_at' }, 400, req, env, cors);
    }
    expiresAtMs = Math.floor(expNum);
  } else if (body.ttlDays !== undefined && body.ttlDays !== null && body.ttlDays !== '') {
    const days = Number(body.ttlDays);
    if (!Number.isFinite(days) || days < 0 || days > 365) {
      return jsonResponse({ ok: false, error: 'invalid_ttl_days' }, 400, req, env, cors);
    }
    expiresAtMs = days > 0 ? (nowMs + Math.round(days * 86400000)) : null;
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    await ensureMessageTables(db);

    if (targetUserId) {
      const targetExists = await db
        .prepare('SELECT id FROM users WHERE id = ? LIMIT 1')
        .bind(targetUserId)
        .first();
      if (!targetExists) {
        return jsonResponse({ ok: false, error: 'recipient_not_found' }, 404, req, env, cors);
      }
    }

    const id = 'msg_' + randomHex(12);
    const createdAt = toSqliteUtc(nowMs);

    await db
      .prepare(
        `INSERT INTO user_messages (
           id, user_id, category, title_en, title_ur, body_en, body_ur,
           sender_en, sender_ur, created_at_ms, expires_at_ms
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        targetUserId,
        category,
        titleEn,
        titleUr,
        bodyEn,
        bodyUr,
        senderEn,
        senderUr,
        nowMs,
        expiresAtMs
      )
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'message.send',
      targetType: 'user_message',
      targetId: id,
      details: {
        userId: targetUserId,
        isBroadcast: !targetUserId,
        category,
        titleEn,
        expiresAtMs
      },
      ipHash: await getClientIpHash(req, env)
    });

    const message = {
      id,
      userId: targetUserId,
      isBroadcast: !targetUserId,
      category,
      titleEn,
      titleUr,
      bodyEn,
      bodyUr,
      senderEn,
      senderUr,
      createdAtMs: nowMs,
      expiresAtMs,
      createdAt,
      read: false,
      readAt: null
    };

    return jsonResponse({ ok: true, message }, 201, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
