import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  sha256Hex
} from '../../_lib/http.js';
import {
  getDb,
  requireAuth
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, OPTIONS';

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

  try {
    const sessionRow = await db
      .prepare(
        `SELECT id, title_en, title_ur, location_en, location_ur, session_date,
                status, requests_enabled, max_slots, current_token_number,
                notes_en, notes_ur, opened_at, updated_at
         FROM mulaakhat_sessions
         WHERE status IN ('open', 'paused')
         ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END ASC, created_at DESC
         LIMIT 1`
      )
      .first();

    const requestsEnabled = Boolean(
      sessionRow && sessionRow.status === 'open' && Number(sessionRow.requests_enabled) === 1
    );

    let session = null;
    let myTicket = null;

    if (sessionRow) {
      session = {
        id: sessionRow.id,
        title: sessionRow.title_en || 'Mulaakhat Session',
        titleEn: sessionRow.title_en || 'Mulaakhat Session',
        titleUr: sessionRow.title_ur || '',
        shaikhName: 'Hazrath DB',
        location: sessionRow.location_en || '',
        locationEn: sessionRow.location_en || '',
        locationUr: sessionRow.location_ur || '',
        sessionDate: sessionRow.session_date || '',
        status: sessionRow.status
      };

      const ticketRow = await db
        .prepare(
          `SELECT id, session_id, token_number, status, priority_level, purpose,
                  called_at, started_at, completed_at, created_at, updated_at
           FROM mulaakhat_queue
           WHERE session_id = ? AND user_id = ?
           ORDER BY CASE WHEN status IN ('in_session', 'called', 'waiting') THEN 0 ELSE 1 END ASC, created_at DESC
           LIMIT 1`
        )
        .bind(sessionRow.id, auth.user.id)
        .first();

      if (ticketRow) {
        let peopleAhead = 0;
        if (ticketRow.status === 'waiting') {
          const aheadRow = await db
            .prepare(
              `SELECT COUNT(*) AS ahead
               FROM mulaakhat_queue
               WHERE session_id = ?
                 AND status IN ('waiting', 'called', 'in_session')
                 AND id != ?
                 AND (
                   status IN ('called', 'in_session')
                   OR priority_level > ?
                   OR (priority_level = ? AND token_number < ?)
                 )`
            )
            .bind(
              sessionRow.id,
              ticketRow.id,
              Number(ticketRow.priority_level) || 0,
              Number(ticketRow.priority_level) || 0,
              Number(ticketRow.token_number) || 0
            )
            .first();
          peopleAhead = Number(aheadRow && aheadRow.ahead) || 0;
        }

        myTicket = {
          id: ticketRow.id,
          sessionId: ticketRow.session_id,
          tokenNumber: Number(ticketRow.token_number) || 0,
          status: ticketRow.status,
          purpose: ticketRow.purpose || '',
          peopleAhead,
          calledAt: ticketRow.called_at || null,
          startedAt: ticketRow.started_at || null,
          completedAt: ticketRow.completed_at || null,
          createdAt: ticketRow.created_at || null,
          updatedAt: ticketRow.updated_at || null
        };
      }
    }

    const payload = {
      ok: true,
      requestsEnabled,
      session,
      myTicket
    };
    const payloadStr = JSON.stringify(payload);
    const etag = 'W/"' + (await sha256Hex(auth.user.id + '|' + payloadStr)).slice(0, 16) + '"';
    const headers = {
      ETag: etag,
      'Cache-Control': 'private, no-cache',
      ...cors
    };

    const inm = (req.headers.get('If-None-Match') || '').trim();
    if (inm) {
      const tags = inm.split(',').map((s) => s.trim());
      if (tags.includes(etag) || tags.includes(etag.replace(/^W\//, '')) || tags.includes('*')) {
        return new Response(null, {
          status: 304,
          headers: {
            'X-Content-Type-Options': 'nosniff',
            ...headers
          }
        });
      }
    }

    return jsonResponse(payload, 200, req, env, headers);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
