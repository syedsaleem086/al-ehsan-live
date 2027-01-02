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
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../../../_lib/auth.js';

const ALLOW_METHODS = 'GET, POST, PATCH, OPTIONS';
const VALID_ID_RE = /^[A-Za-z0-9_\-]{3,128}$/;
const VALID_STATUSES = new Set(['scheduled', 'open', 'paused', 'closed']);

function canControlSession(auth) {
  return Boolean(
    auth &&
    (auth.isSuperAdmin || hasPermission(auth, 'AlEhsan::mulaakhat_session_control'))
  );
}

function serializeSession(row, counts = null) {
  if (!row) return null;
  const out = {
    id: row.id,
    title: row.title_en || 'Mulaakhat Session',
    titleEn: row.title_en || '',
    titleUr: row.title_ur || '',
    shaikhName: 'Hazrath DB',
    location: row.location_en || '',
    locationEn: row.location_en || '',
    locationUr: row.location_ur || '',
    sessionDate: row.session_date || '',
    status: row.status || 'open',
    requestsEnabled: Boolean(Number(row.requests_enabled) === 1),
    maxSlots: Number(row.max_slots) || 0,
    currentTokenNumber: Number(row.current_token_number) || 0,
    notesEn: row.notes_en || '',
    notesUr: row.notes_ur || '',
    createdBy: row.created_by || null,
    openedAt: row.opened_at || null,
    closedAt: row.closed_at || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null
  };
  if (counts) {
    out.counts = counts;
  }
  return out;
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
  if (!canControlSession(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::mulaakhat_session_control' },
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

  try {
    const [sessionsRes, countsRes] = await Promise.all([
      db
        .prepare(
          `SELECT * FROM mulaakhat_sessions
           ORDER BY CASE WHEN status = 'open' THEN 0 WHEN status = 'paused' THEN 1 WHEN status = 'scheduled' THEN 2 ELSE 3 END ASC,
                    created_at DESC
           LIMIT 30`
        )
        .all(),
      db
        .prepare(
          `SELECT session_id, status, COUNT(*) AS cnt
           FROM mulaakhat_queue
           GROUP BY session_id, status`
        )
        .all()
    ]);

    const countMap = new Map();
    const countRows = countsRes && Array.isArray(countsRes.results) ? countsRes.results : [];
    for (let i = 0; i < countRows.length; i++) {
      const r = countRows[i];
      if (!r || !r.session_id) continue;
      let bucket = countMap.get(r.session_id);
      if (!bucket) {
        bucket = { waiting: 0, called: 0, inSession: 0, completed: 0, cancelled: 0, noShow: 0, skipped: 0, total: 0 };
        countMap.set(r.session_id, bucket);
      }
      const n = Number(r.cnt) || 0;
      bucket.total += n;
      if (r.status === 'waiting') bucket.waiting += n;
      else if (r.status === 'called') bucket.called += n;
      else if (r.status === 'in_session') bucket.inSession += n;
      else if (r.status === 'completed') bucket.completed += n;
      else if (r.status === 'cancelled') bucket.cancelled += n;
      else if (r.status === 'no_show') bucket.noShow += n;
      else if (r.status === 'skipped') bucket.skipped += n;
    }

    const rows = sessionsRes && Array.isArray(sessionsRes.results) ? sessionsRes.results : [];
    const sessions = rows.map((row) =>
      serializeSession(
        row,
        countMap.get(row.id) || { waiting: 0, called: 0, inSession: 0, completed: 0, cancelled: 0, noShow: 0, skipped: 0, total: 0 }
      )
    );
    const activeSession = sessions.find((s) => s.status === 'open' || s.status === 'paused') || null;

    return jsonResponse(
      { ok: true, activeSession, session: activeSession, sessions },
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
  if (!canControlSession(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::mulaakhat_session_control' },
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

  const titleEn = sanitizeText(body.titleEn !== undefined ? body.titleEn : (body.title || ''), 160);
  if (!titleEn || titleEn.length < 2) {
    return jsonResponse(
      { ok: false, error: 'invalid_title', message: 'Session title is required (2-160 chars).' },
      400,
      req,
      env,
      cors
    );
  }
  const titleUr = sanitizeText(body.titleUr || '', 180);
  const locationEn = sanitizeText(body.locationEn !== undefined ? body.locationEn : (body.location || ''), 200);
  const locationUr = sanitizeText(body.locationUr || '', 220);
  const sessionDate = sanitizeText(body.sessionDate || '', 32);
  const status = typeof body.status === 'string' && body.status.trim()
    ? body.status.trim().toLowerCase()
    : 'open';
  if (!VALID_STATUSES.has(status) || status === 'closed') {
    return jsonResponse({ ok: false, error: 'invalid_status' }, 400, req, env, cors);
  }

  // Default requests_enabled = 0 for safety; only enabled when explicitly requested on an open session
  const requestsEnabled = body.requestsEnabled === true && status === 'open' ? 1 : 0;
  const maxSlotsRaw = Number(body.maxSlots);
  const maxSlots = Number.isFinite(maxSlotsRaw) && maxSlotsRaw >= 0
    ? Math.min(10000, Math.floor(maxSlotsRaw))
    : 0;
  const notesEn = sanitizeText(body.notesEn !== undefined ? body.notesEn : (body.notes || ''), 800, true);
  const notesUr = sanitizeText(body.notesUr || '', 900, true);

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const id = 'mses_' + randomHex(10);
    const nowStr = toSqliteUtc();
    const openedAt = status === 'open' ? nowStr : null;
    const createdBy = auth.user ? auth.user.id : null;

    await db
      .prepare(
        `INSERT INTO mulaakhat_sessions (
           id, title_en, title_ur, location_en, location_ur, session_date,
           status, requests_enabled, max_slots, current_token_number,
           notes_en, notes_ur, created_by, opened_at, closed_at, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, NULL, ?, ?)`
      )
      .bind(
        id, titleEn, titleUr, locationEn, locationUr, sessionDate,
        status, requestsEnabled, maxSlots,
        notesEn, notesUr, createdBy, openedAt, nowStr, nowStr
      )
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'mulaakhat.session_create',
      targetType: 'mulaakhat_session',
      targetId: id,
      details: { titleEn, status, requestsEnabled: Boolean(requestsEnabled), maxSlots },
      ipHash: await getClientIpHash(req, env)
    });

    const row = await db.prepare('SELECT * FROM mulaakhat_sessions WHERE id = ? LIMIT 1').bind(id).first();
    return jsonResponse({ ok: true, session: serializeSession(row) }, 201, req, env, cors);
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
  if (!canControlSession(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::mulaakhat_session_control' },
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

  const id = String(body.id || body.sessionId || '').trim();
  if (!VALID_ID_RE.test(id)) {
    return jsonResponse({ ok: false, error: 'invalid_session_id' }, 400, req, env, cors);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const existing = await db.prepare('SELECT * FROM mulaakhat_sessions WHERE id = ? LIMIT 1').bind(id).first();
    if (!existing) {
      return jsonResponse({ ok: false, error: 'session_not_found' }, 404, req, env, cors);
    }

    let nextStatus = existing.status;
    if (body.status !== undefined) {
      const s = String(body.status || '').trim().toLowerCase();
      if (!VALID_STATUSES.has(s)) {
        return jsonResponse({ ok: false, error: 'invalid_status' }, 400, req, env, cors);
      }
      nextStatus = s;
    }

    let nextReqEnabled = Number(existing.requests_enabled) === 1 ? 1 : 0;
    if (body.requestsEnabled !== undefined) {
      if (typeof body.requestsEnabled !== 'boolean') {
        return jsonResponse({ ok: false, error: 'invalid_requests_enabled' }, 400, req, env, cors);
      }
      if (body.requestsEnabled && nextStatus !== 'open') {
        return jsonResponse(
          { ok: false, error: 'session_not_open', message: 'Session must be open to enable queue requests.' },
          400,
          req,
          env,
          cors
        );
      }
      nextReqEnabled = body.requestsEnabled ? 1 : 0;
    }
    if (nextStatus !== 'open') {
      nextReqEnabled = 0;
    }

    const titleEn = body.titleEn !== undefined
      ? sanitizeText(body.titleEn, 160)
      : (body.title !== undefined ? sanitizeText(body.title, 160) : existing.title_en);
    if (!titleEn || titleEn.length < 2) {
      return jsonResponse({ ok: false, error: 'invalid_title' }, 400, req, env, cors);
    }
    const titleUr = body.titleUr !== undefined ? sanitizeText(body.titleUr, 180) : existing.title_ur;
    const locationEn = body.locationEn !== undefined
      ? sanitizeText(body.locationEn, 200)
      : (body.location !== undefined ? sanitizeText(body.location, 200) : existing.location_en);
    const locationUr = body.locationUr !== undefined ? sanitizeText(body.locationUr, 220) : existing.location_ur;
    const sessionDate = body.sessionDate !== undefined ? sanitizeText(body.sessionDate, 32) : existing.session_date;
    const maxSlots = body.maxSlots !== undefined
      ? (Number.isFinite(Number(body.maxSlots)) && Number(body.maxSlots) >= 0 ? Math.min(10000, Math.floor(Number(body.maxSlots))) : Number(existing.max_slots) || 0)
      : (Number(existing.max_slots) || 0);
    const notesEn = body.notesEn !== undefined
      ? sanitizeText(body.notesEn, 800, true)
      : (body.notes !== undefined ? sanitizeText(body.notes, 800, true) : existing.notes_en);
    const notesUr = body.notesUr !== undefined ? sanitizeText(body.notesUr, 900, true) : existing.notes_ur;

    const nowStr = toSqliteUtc();
    const openedAt = nextStatus === 'open' && !existing.opened_at ? nowStr : existing.opened_at;
    const closedAt = nextStatus === 'closed' ? (existing.closed_at || nowStr) : (nextStatus === 'open' ? null : existing.closed_at);

    await db
      .prepare(
        `UPDATE mulaakhat_sessions
         SET title_en = ?, title_ur = ?, location_en = ?, location_ur = ?, session_date = ?,
             status = ?, requests_enabled = ?, max_slots = ?,
             notes_en = ?, notes_ur = ?, opened_at = ?, closed_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .bind(
        titleEn, titleUr, locationEn, locationUr, sessionDate,
        nextStatus, nextReqEnabled, maxSlots,
        notesEn, notesUr, openedAt, closedAt, nowStr, id
      )
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'mulaakhat.session_update',
      targetType: 'mulaakhat_session',
      targetId: id,
      details: {
        beforeStatus: existing.status,
        afterStatus: nextStatus,
        beforeRequestsEnabled: Boolean(Number(existing.requests_enabled) === 1),
        afterRequestsEnabled: Boolean(nextReqEnabled === 1)
      },
      ipHash: await getClientIpHash(req, env)
    });

    const updated = await db.prepare('SELECT * FROM mulaakhat_sessions WHERE id = ? LIMIT 1').bind(id).first();
    return jsonResponse({ ok: true, session: serializeSession(updated) }, 200, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
