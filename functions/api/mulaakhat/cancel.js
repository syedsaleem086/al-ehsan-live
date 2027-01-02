import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf
} from '../../_lib/http.js';
import {
  getDb,
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'POST, OPTIONS';
const VALID_ID_RE = /^[A-Za-z0-9_\-]{3,128}$/;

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

  let body = {};
  const cl = req.headers.get('Content-Length');
  const hasBody = cl === null || Number(cl) > 0;
  if (hasBody) {
    const parsed = await readJsonBody(req, 4096);
    if (parsed.ok) body = parsed.data;
  }

  const ticketId = typeof body.ticketId === 'string'
    ? body.ticketId.trim()
    : (typeof body.id === 'string' ? body.id.trim() : '');
  const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';

  if (ticketId && !VALID_ID_RE.test(ticketId)) {
    return jsonResponse({ ok: false, error: 'invalid_ticket_id' }, 400, req, env, cors);
  }
  if (sessionId && !VALID_ID_RE.test(sessionId)) {
    return jsonResponse({ ok: false, error: 'invalid_session_id' }, 400, req, env, cors);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    let target = null;
    if (ticketId) {
      target = await db
        .prepare('SELECT id, session_id, user_id, token_number, status FROM mulaakhat_queue WHERE id = ? AND user_id = ? LIMIT 1')
        .bind(ticketId, auth.user.id)
        .first();
    } else if (sessionId) {
      target = await db
        .prepare(
          `SELECT id, session_id, user_id, token_number, status
           FROM mulaakhat_queue
           WHERE session_id = ? AND user_id = ? AND status = 'waiting'
           ORDER BY created_at DESC LIMIT 1`
        )
        .bind(sessionId, auth.user.id)
        .first();
    } else {
      target = await db
        .prepare(
          `SELECT id, session_id, user_id, token_number, status
           FROM mulaakhat_queue
           WHERE user_id = ? AND status = 'waiting'
           ORDER BY created_at DESC LIMIT 1`
        )
        .bind(auth.user.id)
        .first();
    }

    if (!target) {
      return jsonResponse({ ok: false, error: 'waiting_ticket_not_found' }, 404, req, env, cors);
    }

    if (target.status !== 'waiting') {
      return jsonResponse(
        { ok: false, error: 'ticket_not_waiting', status: target.status },
        409,
        req,
        env,
        cors
      );
    }

    const nowStr = toSqliteUtc();
    const upd = await db
      .prepare(
        `UPDATE mulaakhat_queue
         SET status = 'cancelled', updated_at = ?
         WHERE id = ? AND user_id = ? AND status = 'waiting'`
      )
      .bind(nowStr, target.id, auth.user.id)
      .run();

    if (!upd || !upd.meta || Number(upd.meta.changes) === 0) {
      return jsonResponse({ ok: false, error: 'ticket_not_waiting' }, 409, req, env, cors);
    }

    try {
      await writeAuditLog(db, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email || '',
        action: 'mulaakhat.cancel_ticket',
        targetType: 'mulaakhat_queue',
        targetId: target.id,
        details: { sessionId: target.session_id, tokenNumber: target.token_number },
        ipHash: await getClientIpHash(req, env)
      });
    } catch {
      // Non-fatal audit failure
    }

    return jsonResponse(
      {
        ok: true,
        cancelled: true,
        ticket: {
          id: target.id,
          sessionId: target.session_id,
          tokenNumber: Number(target.token_number) || 0,
          status: 'cancelled',
          updatedAt: nowStr
        }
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
