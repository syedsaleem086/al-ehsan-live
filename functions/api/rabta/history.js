import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  randomHex,
  readJsonBody,
  sanitizeText,
  verifyCsrf
} from '../../_lib/http.js';
import {
  getDb,
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, POST, OPTIONS';
const VALID_RABTA_TYPES = new Set(['message', 'mulaakhat']);
const DAY_MS = 24 * 60 * 60 * 1000;

function parseOccurredAtToSqliteUtc(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: toSqliteUtc(Date.now()), ms: Date.now() };
  }
  if (typeof raw !== 'string' && typeof raw !== 'number') {
    return { ok: false, error: 'invalid_occurred_at' };
  }
  let ms = NaN;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    ms = raw;
  } else {
    const s = String(raw).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      ms = Date.parse(s + 'T12:00:00Z');
    } else if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(s)) {
      ms = Date.parse(s.replace(' ', 'T') + 'Z');
    } else {
      ms = Date.parse(s);
    }
  }
  if (!Number.isFinite(ms)) {
    return { ok: false, error: 'invalid_occurred_at' };
  }
  const nowMs = Date.now();
  if (ms > nowMs + DAY_MS) {
    return { ok: false, error: 'occurred_at_in_future' };
  }
  if (ms < nowMs - 730 * DAY_MS) {
    return { ok: false, error: 'occurred_at_too_old' };
  }
  return { ok: true, value: toSqliteUtc(ms), ms };
}

function serializeRabtaRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    rabtaType: row.rabta_type,
    withWhom: row.channel || 'Hazrath DB',
    channel: row.channel || 'Hazrath DB',
    summary: row.summary || '',
    recordedBy: row.recorded_by || null,
    sessionId: row.session_id || null,
    occurredAt: row.rabta_at,
    rabtaAt: row.rabta_at,
    createdAt: row.created_at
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

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  const url = new URL(req.url);
  const rawType = (url.searchParams.get('type') || url.searchParams.get('rabtaType') || '').trim().toLowerCase();
  const typeFilter = VALID_RABTA_TYPES.has(rawType) ? rawType : '';
  const limit = Math.max(1, Math.min(200, parseInt(url.searchParams.get('limit') || '100', 10) || 100));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);

  try {
    // Strictly returns only message and mulaakhat logs from last 365 days (never Ask a Question)
    const res = await db
      .prepare(
        `SELECT id, user_id, rabta_type, channel, summary, recorded_by, session_id, rabta_at, created_at
         FROM rabta_logs
         WHERE user_id = ?
           AND rabta_type IN ('message', 'mulaakhat')
           AND rabta_at >= datetime('now', '-365 days')
           AND (? = '' OR rabta_type = ?)
         ORDER BY rabta_at DESC
         LIMIT ? OFFSET ?`
      )
      .bind(auth.user.id, typeFilter, typeFilter, limit, offset)
      .all();

    const rows = res && Array.isArray(res.results) ? res.results : [];
    const history = rows.map(serializeRabtaRow);

    return jsonResponse(
      {
        ok: true,
        windowDays: 365,
        history,
        logs: history,
        items: history,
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

export async function onRequestPost(context) {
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

  const parsed = await readJsonBody(req, 8192);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const rabtaType = typeof body.rabtaType === 'string'
    ? body.rabtaType.trim().toLowerCase()
    : (typeof body.type === 'string' ? body.type.trim().toLowerCase() : '');

  if (!VALID_RABTA_TYPES.has(rabtaType)) {
    return jsonResponse(
      { ok: false, error: 'invalid_rabta_type', allowed: ['message', 'mulaakhat'] },
      400,
      req,
      env,
      cors
    );
  }

  const withWhom = sanitizeText(
    body.withWhom !== undefined ? body.withWhom : (body.channel || 'Hazrath DB'),
    120
  ) || 'Hazrath DB';
  const summary = sanitizeText(
    body.summary !== undefined ? body.summary : (body.note || ''),
    500,
    true
  );

  const timeParsed = parseOccurredAtToSqliteUtc(
    body.occurredAt !== undefined ? body.occurredAt : body.rabtaAt
  );
  if (!timeParsed.ok) {
    return jsonResponse({ ok: false, error: timeParsed.error }, 400, req, env, cors);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const id = 'rbt_' + randomHex(10);
    const nowStr = toSqliteUtc();

    await db
      .prepare(
        `INSERT INTO rabta_logs (
           id, user_id, rabta_type, channel, summary, recorded_by, session_id, rabta_at, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`
      )
      .bind(id, auth.user.id, rabtaType, withWhom, summary, auth.user.id, timeParsed.value, nowStr)
      .run();

    // Update user recency indicator when log is within the last 31 days
    if (Date.now() - timeParsed.ms <= 31 * DAY_MS) {
      const col = rabtaType === 'mulaakhat' ? 'rabta_mulaakhat_recency' : 'rabta_message_recency';
      try {
        await db
          .prepare(`UPDATE users SET ${col} = 'last_month', updated_at = ? WHERE id = ?`)
          .bind(nowStr, auth.user.id)
          .run();
      } catch {
        // Non-fatal if column migration pending
      }
    }

    await writeAuditLog(db, {
      actorUserId: auth.user.id,
      actorEmail: auth.user.email || '',
      action: 'rabta.log_create',
      targetType: 'rabta_log',
      targetId: id,
      details: { rabtaType, withWhom, occurredAt: timeParsed.value },
      ipHash: await getClientIpHash(req, env)
    });

    const row = await db
      .prepare(
        `SELECT id, user_id, rabta_type, channel, summary, recorded_by, session_id, rabta_at, created_at
         FROM rabta_logs WHERE id = ? LIMIT 1`
      )
      .bind(id)
      .first();

    return jsonResponse({ ok: true, entry: serializeRabtaRow(row) }, 201, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
