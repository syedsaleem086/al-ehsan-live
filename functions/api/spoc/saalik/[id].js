import { hasPermission } from '../../../_lib/acl.js';
import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse
} from '../../../_lib/http.js';
import * as AuthLib from '../../../_lib/auth.js';
import { formatSaalikForSpoc } from '../roster.js';

const ALLOW_METHODS = 'GET, OPTIONS';
const VALID_ID_RE = /^[A-Za-z0-9_\-]{3,128}$/;

// CRITICAL SECURITY LAW:
// Explicit SQL column allow-list physically excluding spiritual-lesson level, login email,
// google_sub, avatar/photo, and gov_id columns, with SQL-level female PII redaction.
const SPOC_SINGLE_USER_SQL = `
  SELECT
    u.id,
    u.display_name,
    u.father_husband_name,
    u.gender,
    CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.dob, '') END AS dob,
    CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.address_line1, '') END AS address_line1,
    u.address_line2,
    u.city,
    u.state,
    u.country_code,
    u.country_name,
    CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.phone, '') END AS phone,
    CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.whatsapp_number, '') END AS whatsapp_number,
    CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.contact_email, '') END AS contact_email,
    u.profession,
    u.deeni_academics,
    u.baith_when,
    u.shaik_name,
    u.itekaaf_count,
    u.rabta_message_recency,
    u.rabta_mulaakhat_recency,
    u.status,
    u.created_at
  FROM users u
  WHERE u.id = ?
  LIMIT 1
`;

function canViewSpoc(auth) {
  if (!auth) return false;
  if (auth.isSuperAdmin || hasPermission(auth, 'AlEhsan::mulaakhat_spoc_view')) return true;
  const roles = Array.isArray(auth.roles) ? auth.roles : [];
  return roles.some((r) => r && (r.slug === 'admin' || r.id === 'admin'));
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

  const auth = await AuthLib.requireAuth(req, env);
  if (!auth.ok) return auth.response;
  if (!canViewSpoc(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::mulaakhat_spoc_view' },
      403,
      req,
      env,
      cors
    );
  }

  const targetId = String((context.params && context.params.id) || '').trim();
  if (!VALID_ID_RE.test(targetId) || targetId.includes('..') || targetId.includes('/') || targetId.includes('\\')) {
    return jsonResponse({ ok: false, error: 'invalid_saalik_id' }, 400, req, env, cors);
  }

  const db = AuthLib.getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const [userRow, rabtaRes, ticketRow] = await Promise.all([
      db.prepare(SPOC_SINGLE_USER_SQL).bind(targetId).first(),
      db
        .prepare(
          `SELECT id, rabta_type, channel, summary, rabta_at, created_at
           FROM rabta_logs
           WHERE user_id = ?
             AND rabta_type IN ('message', 'mulaakhat')
             AND rabta_at >= datetime('now', '-365 days')
           ORDER BY rabta_at DESC
           LIMIT 50`
        )
        .bind(targetId)
        .all(),
      db
        .prepare(
          `SELECT q.id, q.session_id, q.token_number, q.status, q.priority_level,
                  q.purpose, q.spoc_notes, q.called_at, q.created_at,
                  s.title_en AS session_title
           FROM mulaakhat_queue q
           JOIN mulaakhat_sessions s ON s.id = q.session_id
           WHERE q.user_id = ?
             AND q.status IN ('waiting', 'called', 'in_session')
           ORDER BY q.created_at DESC
           LIMIT 1`
        )
        .bind(targetId)
        .first()
    ]);

    if (!userRow) {
      return jsonResponse({ ok: false, error: 'saalik_not_found' }, 404, req, env, cors);
    }

    const saalik = formatSaalikForSpoc(userRow);
    const rabtaRows = rabtaRes && Array.isArray(rabtaRes.results) ? rabtaRes.results : [];
    const rabtaHistory = rabtaRows.map((r) => ({
      id: r.id,
      rabtaType: r.rabta_type,
      withWhom: r.channel || 'Hazrath DB',
      channel: r.channel || 'Hazrath DB',
      summary: r.summary || '',
      occurredAt: r.rabta_at,
      rabtaAt: r.rabta_at,
      createdAt: r.created_at
    }));

    const activeTicket = ticketRow
      ? {
          id: ticketRow.id,
          sessionId: ticketRow.session_id,
          sessionTitle: ticketRow.session_title || '',
          tokenNumber: Number(ticketRow.token_number) || 0,
          status: ticketRow.status,
          priorityLevel: Number(ticketRow.priority_level) || 0,
          purpose: ticketRow.purpose || '',
          spocNotes: ticketRow.spoc_notes || '',
          calledAt: ticketRow.called_at || null,
          createdAt: ticketRow.created_at || null
        }
      : null;

    return jsonResponse(
      {
        ok: true,
        saalik,
        rabtaHistory,
        activeTicket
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
