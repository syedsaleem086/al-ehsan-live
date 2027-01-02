import { hasPermission } from '../../../_lib/acl.js';
import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  randomHex,
  readJsonBody,
  sanitizeText,
  verifyCsrf
} from '../../../_lib/http.js';
import {
  getDb,
  normalizeGender,
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../../../_lib/auth.js';

const ALLOW_METHODS = 'GET, PATCH, OPTIONS';
const VALID_ID_RE = /^[A-Za-z0-9_\-]{3,128}$/;
const VALID_QUEUE_STATUSES = new Set([
  'waiting',
  'called',
  'in_session',
  'completed',
  'cancelled',
  'no_show',
  'skipped'
]);

function canManageQueue(auth) {
  return Boolean(
    auth &&
    (auth.isSuperAdmin || hasPermission(auth, 'AlEhsan::mulaakhat_queue_manage'))
  );
}

function serializeQueueEntry(row) {
  const gender = normalizeGender(row.user_gender);
  const isFemale = gender === 'female';
  return {
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id,
    tokenNumber: Number(row.token_number) || 0,
    status: row.status,
    priorityLevel: Number(row.priority_level) || 0,
    priority: Number(row.priority_level) || 0,
    purpose: row.purpose || '',
    spocNotes: row.spoc_notes || '',
    notes: row.spoc_notes || '',
    calledBy: row.called_by || null,
    calledAt: row.called_at || null,
    startedAt: row.started_at || null,
    completedAt: row.completed_at || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
    saalik: {
      id: row.user_id,
      displayName: row.user_display_name || '',
      fatherHusbandName: row.user_father_husband_name || '',
      gender,
      dob: isFemale ? '' : (row.user_dob || ''),
      addressLine1: isFemale ? '' : (row.user_address_line1 || ''),
      addressLine2: row.user_address_line2 || '',
      city: row.user_city || '',
      state: row.user_state || '',
      countryCode: row.user_country_code || '',
      countryName: row.user_country_name || '',
      phone: isFemale ? '' : (row.user_phone || ''),
      whatsappNumber: isFemale ? '' : (row.user_whatsapp || ''),
      contactEmail: isFemale ? '' : (row.user_contact_email || ''),
      email: '',
      avatarUrl: null,
      photoUrl: null,
      profession: row.user_profession || '',
      deeniAcademics: row.user_deeni_academics || '',
      baithWhen: row.user_baith_when || '',
      shaikName: row.user_shaik_name || '',
      itekaafCount: Number(row.user_itekaaf_count) || 0,
      sabaqLevel: row.user_sabaq_level || '',
      rabtaMessageRecency: row.user_rabta_message_recency || '',
      rabtaMulaakhatRecency: row.user_rabta_mulaakhat_recency || ''
    }
  };
}

const QUEUE_SELECT_SQL = `
  SELECT q.id, q.session_id, q.user_id, q.token_number, q.status,
         q.priority_level, q.purpose, q.spoc_notes,
         q.called_by, q.called_at, q.started_at, q.completed_at,
         q.created_at, q.updated_at,
         u.display_name AS user_display_name,
         u.father_husband_name AS user_father_husband_name,
         u.gender AS user_gender,
         CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.dob, '') END AS user_dob,
         CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.address_line1, '') END AS user_address_line1,
         u.address_line2 AS user_address_line2,
         u.city AS user_city,
         u.state AS user_state,
         u.country_code AS user_country_code,
         u.country_name AS user_country_name,
         CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.phone, '') END AS user_phone,
         CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.whatsapp_number, '') END AS user_whatsapp,
         CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.contact_email, '') END AS user_contact_email,
         u.profession AS user_profession,
         u.deeni_academics AS user_deeni_academics,
         u.baith_when AS user_baith_when,
         u.shaik_name AS user_shaik_name,
         u.itekaaf_count AS user_itekaaf_count,
         u.sabaq_level AS user_sabaq_level,
         u.rabta_message_recency AS user_rabta_message_recency,
         u.rabta_mulaakhat_recency AS user_rabta_mulaakhat_recency
  FROM mulaakhat_queue q
  JOIN users u ON u.id = q.user_id
`;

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
  if (!canManageQueue(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::mulaakhat_queue_manage' },
      403,
      req,
      env,
      cors
    );
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  const url = new URL(req.url);
  const requestedSessionId = (url.searchParams.get('sessionId') || '').trim();
  const statusRaw = (url.searchParams.get('status') || '').trim().toLowerCase();
  const statusFilter = VALID_QUEUE_STATUSES.has(statusRaw) ? statusRaw : '';

  if (requestedSessionId && !VALID_ID_RE.test(requestedSessionId)) {
    return jsonResponse({ ok: false, error: 'invalid_session_id' }, 400, req, env, cors);
  }

  try {
    const session = requestedSessionId
      ? await db.prepare('SELECT * FROM mulaakhat_sessions WHERE id = ? LIMIT 1').bind(requestedSessionId).first()
      : await db
          .prepare(
            `SELECT * FROM mulaakhat_sessions
             WHERE status IN ('open', 'paused')
             ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END ASC, created_at DESC
             LIMIT 1`
          )
          .first();

    if (!session) {
      return jsonResponse(
        {
          ok: true,
          session: null,
          queue: [],
          items: [],
          counts: { waiting: 0, called: 0, inSession: 0, completed: 0, cancelled: 0, noShow: 0, skipped: 0, total: 0 }
        },
        200,
        req,
        env,
        cors
      );
    }

    const res = await db
      .prepare(
        `${QUEUE_SELECT_SQL}
         WHERE q.session_id = ?
           AND (? = '' OR q.status = ?)
         ORDER BY
           CASE
             WHEN q.status = 'in_session' THEN 0
             WHEN q.status = 'called' THEN 1
             WHEN q.status = 'waiting' THEN 2
             ELSE 3
           END ASC,
           q.priority_level DESC,
           q.token_number ASC`
      )
      .bind(session.id, statusFilter, statusFilter)
      .all();

    const rows = res && Array.isArray(res.results) ? res.results : [];
    const queue = rows.map(serializeQueueEntry);
    const counts = { waiting: 0, called: 0, inSession: 0, completed: 0, cancelled: 0, noShow: 0, skipped: 0, total: queue.length };
    for (let i = 0; i < queue.length; i++) {
      const s = queue[i].status;
      if (s === 'waiting') counts.waiting++;
      else if (s === 'called') counts.called++;
      else if (s === 'in_session') counts.inSession++;
      else if (s === 'completed') counts.completed++;
      else if (s === 'cancelled') counts.cancelled++;
      else if (s === 'no_show') counts.noShow++;
      else if (s === 'skipped') counts.skipped++;
    }

    return jsonResponse(
      {
        ok: true,
        session: {
          id: session.id,
          title: session.title_en || 'Mulaakhat Session',
          titleEn: session.title_en || '',
          titleUr: session.title_ur || '',
          location: session.location_en || '',
          locationEn: session.location_en || '',
          status: session.status,
          requestsEnabled: Boolean(Number(session.requests_enabled) === 1),
          currentTokenNumber: Number(session.current_token_number) || 0
        },
        queue,
        items: queue,
        counts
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
  if (!canManageQueue(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::mulaakhat_queue_manage' },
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

  const parsed = await readJsonBody(req, 16 * 1024);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const ticketId = String(body.id || body.ticketId || '').trim();
  if (!VALID_ID_RE.test(ticketId)) {
    return jsonResponse({ ok: false, error: 'invalid_ticket_id' }, 400, req, env, cors);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const existing = await db
      .prepare('SELECT * FROM mulaakhat_queue WHERE id = ? LIMIT 1')
      .bind(ticketId)
      .first();
    if (!existing) {
      return jsonResponse({ ok: false, error: 'ticket_not_found' }, 404, req, env, cors);
    }

    const session = await db
      .prepare('SELECT id, title_en, location_en FROM mulaakhat_sessions WHERE id = ? LIMIT 1')
      .bind(existing.session_id)
      .first();

    let nextStatus = existing.status;
    if (body.status !== undefined) {
      const s = String(body.status || '').trim().toLowerCase();
      if (!VALID_QUEUE_STATUSES.has(s)) {
        return jsonResponse(
          { ok: false, error: 'invalid_status', allowed: Array.from(VALID_QUEUE_STATUSES) },
          400,
          req,
          env,
          cors
        );
      }
      nextStatus = s;
    }

    let nextPriority = Number(existing.priority_level) || 0;
    const rawPriority = body.priorityLevel !== undefined ? body.priorityLevel : body.priority;
    if (rawPriority !== undefined) {
      const pNum = Number(rawPriority);
      if (!Number.isInteger(pNum) || pNum < -10 || pNum > 100) {
        return jsonResponse({ ok: false, error: 'invalid_priority' }, 400, req, env, cors);
      }
      nextPriority = pNum;
    }

    const rawNotes = body.spocNotes !== undefined
      ? body.spocNotes
      : (body.notes !== undefined ? body.notes : existing.spoc_notes);
    const nextNotes = sanitizeText(rawNotes || '', 1000, true);

    const nowStr = toSqliteUtc();
    const actorId = auth.user ? auth.user.id : null;
    const calledBy = nextStatus === 'called' ? actorId : existing.called_by;
    const calledAt = nextStatus === 'called' ? (existing.called_at || nowStr) : existing.called_at;
    const startedAt = nextStatus === 'in_session' ? (existing.started_at || nowStr) : existing.started_at;
    const completedAt = nextStatus === 'completed' ? (existing.completed_at || nowStr) : existing.completed_at;

    const transitioningToCompleted = nextStatus === 'completed' && existing.status !== 'completed';
    const stmts = [
      db
        .prepare(
          `UPDATE mulaakhat_queue
           SET status = ?, priority_level = ?, spoc_notes = ?,
               called_by = ?, called_at = ?, started_at = ?, completed_at = ?,
               updated_at = ?
           WHERE id = ?`
        )
        .bind(nextStatus, nextPriority, nextNotes, calledBy, calledAt, startedAt, completedAt, nowStr, ticketId)
    ];

    let rabtaLogId = null;
    if (transitioningToCompleted) {
      rabtaLogId = 'rbt_' + randomHex(10);
      const withWhom = (session && session.title_en) ? session.title_en : 'Hazrath DB';
      const summaryText = (session && session.location_en)
        ? ('Completed Mulaakhat at ' + session.location_en)
        : 'Completed Mulaakhat session';
      stmts.push(
        db
          .prepare(
            `INSERT INTO rabta_logs (
               id, user_id, rabta_type, channel, summary, recorded_by, session_id, rabta_at, created_at
             ) VALUES (?, ?, 'mulaakhat', ?, ?, ?, ?, ?, ?)`
          )
          .bind(rabtaLogId, existing.user_id, withWhom, summaryText, actorId, existing.session_id, nowStr, nowStr),
        db
          .prepare(
            `UPDATE users
             SET rabta_mulaakhat_recency = 'last_month', updated_at = ?
             WHERE id = ?`
          )
          .bind(nowStr, existing.user_id)
      );
    }

    await db.batch(stmts);

    await writeAuditLog(db, {
      actorUserId: actorId,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'mulaakhat.queue_update',
      targetType: 'mulaakhat_queue',
      targetId: ticketId,
      details: {
        sessionId: existing.session_id,
        userId: existing.user_id,
        beforeStatus: existing.status,
        afterStatus: nextStatus,
        priorityLevel: nextPriority,
        rabtaLogId
      },
      ipHash: await getClientIpHash(req, env)
    });

    const updatedRow = await db
      .prepare(`${QUEUE_SELECT_SQL} WHERE q.id = ? LIMIT 1`)
      .bind(ticketId)
      .first();

    return jsonResponse(
      {
        ok: true,
        ticket: serializeQueueEntry(updatedRow),
        rabtaLogged: Boolean(rabtaLogId),
        rabtaLogId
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
