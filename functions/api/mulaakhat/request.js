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
    const parsed = await readJsonBody(req, 8192);
    if (parsed.ok) {
      body = parsed.data;
    } else if (parsed.status === 413) {
      return jsonResponse({ ok: false, error: parsed.error }, 413, req, env, cors);
    }
  }

  const requestedSessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
  if (requestedSessionId && !VALID_ID_RE.test(requestedSessionId)) {
    return jsonResponse({ ok: false, error: 'invalid_session_id' }, 400, req, env, cors);
  }
  const purpose = sanitizeText(body.purpose || '', 240);

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const session = requestedSessionId
      ? await db
          .prepare('SELECT * FROM mulaakhat_sessions WHERE id = ? LIMIT 1')
          .bind(requestedSessionId)
          .first()
      : await db
          .prepare(
            `SELECT * FROM mulaakhat_sessions
             WHERE status IN ('open', 'paused')
             ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END ASC, created_at DESC
             LIMIT 1`
          )
          .first();

    // Strict server-side gate: requests MUST be explicitly enabled on an open session
    if (!session || session.status !== 'open' || Number(session.requests_enabled) !== 1) {
      return jsonResponse(
        { ok: false, error: 'requests_disabled', message: 'Mulaakhat queue requests are currently disabled.' },
        403,
        req,
        env,
        cors
      );
    }

    // Reject duplicate active ticket for this user in this session
    const existingActive = await db
      .prepare(
        `SELECT id, session_id, token_number, status, priority_level, purpose, created_at
         FROM mulaakhat_queue
         WHERE session_id = ? AND user_id = ? AND status IN ('waiting', 'called', 'in_session')
         LIMIT 1`
      )
      .bind(session.id, auth.user.id)
      .first();

    if (existingActive) {
      return jsonResponse(
        {
          ok: false,
          error: 'already_in_queue',
          ticket: {
            id: existingActive.id,
            sessionId: existingActive.session_id,
            tokenNumber: Number(existingActive.token_number) || 0,
            status: existingActive.status,
            purpose: existingActive.purpose || '',
            createdAt: existingActive.created_at || null
          }
        },
        409,
        req,
        env,
        cors
      );
    }

    const maxSlots = Number(session.max_slots) || 0;
    if (maxSlots > 0) {
      const usedRow = await db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM mulaakhat_queue
           WHERE session_id = ? AND status IN ('waiting', 'called', 'in_session', 'completed')`
        )
        .bind(session.id)
        .first();
      if ((Number(usedRow && usedRow.cnt) || 0) >= maxSlots) {
        return jsonResponse(
          { ok: false, error: 'session_full', message: 'This Mulaakhat session has reached maximum capacity.' },
          409,
          req,
          env,
          cors
        );
      }
    }

    const nowStr = toSqliteUtc();
    const ticketId = 'mlq_' + randomHex(10);

    // Atomically increment current_token_number ONLY while session remains open & enabled
    const bumpRow = await db
      .prepare(
        `UPDATE mulaakhat_sessions
         SET current_token_number = current_token_number + 1, updated_at = ?
         WHERE id = ? AND status = 'open' AND requests_enabled = 1
         RETURNING current_token_number`
      )
      .bind(nowStr, session.id)
      .first();

    if (!bumpRow || !Number.isFinite(Number(bumpRow.current_token_number))) {
      return jsonResponse(
        { ok: false, error: 'requests_disabled', message: 'Mulaakhat queue requests are currently disabled.' },
        403,
        req,
        env,
        cors
      );
    }

    const tokenNumber = Number(bumpRow.current_token_number);

    try {
      await db
        .prepare(
          `INSERT INTO mulaakhat_queue (
             id, session_id, user_id, token_number, status, priority_level,
             purpose, spoc_notes, created_at, updated_at
           ) VALUES (?, ?, ?, ?, 'waiting', 0, ?, '', ?, ?)`
        )
        .bind(ticketId, session.id, auth.user.id, tokenNumber, purpose, nowStr, nowStr)
        .run();
    } catch (insertErr) {
      const msg = String((insertErr && insertErr.message) || insertErr || '').toLowerCase();
      if (msg.includes('unique')) {
        return jsonResponse({ ok: false, error: 'already_in_queue' }, 409, req, env, cors);
      }
      throw insertErr;
    }

    const aheadRow = await db
      .prepare(
        `SELECT COUNT(*) AS ahead
         FROM mulaakhat_queue
         WHERE session_id = ?
           AND status IN ('waiting', 'called', 'in_session')
           AND id != ?
           AND (
             status IN ('called', 'in_session')
             OR priority_level > 0
             OR (priority_level = 0 AND token_number < ?)
           )`
      )
      .bind(session.id, ticketId, tokenNumber)
      .first();

    const ticket = {
      id: ticketId,
      sessionId: session.id,
      tokenNumber,
      queueSeq: tokenNumber,
      status: 'waiting',
      purpose,
      peopleAhead: Number(aheadRow && aheadRow.ahead) || 0,
      createdAt: nowStr
    };

    try {
      await writeAuditLog(db, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email || '',
        action: 'mulaakhat.request_ticket',
        targetType: 'mulaakhat_queue',
        targetId: ticketId,
        details: { sessionId: session.id, tokenNumber },
        ipHash: await getClientIpHash(req, env)
      });
    } catch {
      // Non-fatal audit failure
    }

    return jsonResponse({ ok: true, ticket }, 201, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
