import { hasPermission } from '../../_lib/acl.js';
import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  sanitizeText
} from '../../_lib/http.js';
import * as AuthLib from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, OPTIONS';
const VALID_ID_RE = /^[A-Za-z0-9_\-]{3,128}$/;

// CRITICAL SECURITY LAW:
// Explicit SQL column allow-list for SPOC views.
// Physically omits spiritual-lesson level, login email, google_sub, avatar/photo, and gov_id columns.
// Scrubs female-restricted fields at the SQL layer as defense in depth.
const SPOC_USER_COLUMNS_SQL = `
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
`;

function canViewSpoc(auth) {
  if (!auth) return false;
  if (auth.isSuperAdmin || hasPermission(auth, 'AlEhsan::mulaakhat_spoc_view')) return true;
  const roles = Array.isArray(auth.roles) ? auth.roles : [];
  return roles.some((r) => r && (r.slug === 'admin' || r.id === 'admin'));
}

export function formatSaalikForSpoc(row) {
  const base = typeof AuthLib.serializeUserForSpoc === 'function'
    ? AuthLib.serializeUserForSpoc(row)
    : {
        id: (row && row.id) || '',
        displayName: (row && row.display_name) || '',
        fatherHusbandName: (row && row.father_husband_name) || '',
        gender: AuthLib.normalizeGender(row && row.gender),
        addressLine2: (row && row.address_line2) || '',
        city: (row && row.city) || '',
        state: (row && row.state) || '',
        countryCode: (row && row.country_code) || '',
        countryName: (row && row.country_name) || '',
        profession: (row && row.profession) || '',
        deeniAcademics: (row && row.deeni_academics) || '',
        baithWhen: (row && row.baith_when) || '',
        shaikName: (row && row.shaik_name) || '',
        itekaafCount: Number(row && row.itekaaf_count) || 0,
        rabtaMessageRecency: (row && row.rabta_message_recency) || '',
        rabtaMulaakhatRecency: (row && row.rabta_mulaakhat_recency) || ''
      };

  const gender = AuthLib.normalizeGender(base.gender);
  const isFemale = gender === 'female';

  // Defense-in-depth enforcement: never return spiritual-lesson level, login email, avatar/photo, or govId
  // and guarantee empty/null for all female-restricted fields.
  const safe = {
    id: base.id || '',
    displayName: base.displayName || '',
    fatherHusbandName: base.fatherHusbandName || '',
    gender,
    dob: isFemale ? '' : (base.dob || ''),
    addressLine1: isFemale ? '' : (base.addressLine1 || ''),
    addressLine2: base.addressLine2 || '',
    city: base.city || '',
    state: base.state || '',
    countryCode: base.countryCode || '',
    countryName: base.countryName || '',
    phone: isFemale ? '' : (base.phone || ''),
    whatsappNumber: isFemale ? '' : (base.whatsappNumber || ''),
    contactEmail: isFemale ? '' : (base.contactEmail || ''),
    email: '',
    avatarUrl: null,
    photoUrl: null,
    govIdUploaded: false,
    govIdStatus: null,
    govIdType: '',
    govIdLast4: '',
    govIdImageUrl: null,
    profession: base.profession || '',
    deeniAcademics: base.deeniAcademics || '',
    baithWhen: base.baithWhen || '',
    shaikName: base.shaikName || '',
    itekaafCount: Number(base.itekaafCount) || 0,
    rabtaMessageRecency: base.rabtaMessageRecency || '',
    rabtaMulaakhatRecency: base.rabtaMulaakhatRecency || '',
    status: (row && row.status) || 'active'
  };
  return safe;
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

  const db = AuthLib.getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  const url = new URL(req.url);
  const q = sanitizeText(url.searchParams.get('q') || '', 120).toLowerCase();
  const city = sanitizeText(url.searchParams.get('city') || '', 80).toLowerCase();
  const state = sanitizeText(url.searchParams.get('state') || '', 80).toLowerCase();
  const country = sanitizeText(url.searchParams.get('country') || '', 80).toLowerCase();
  const genderFilter = AuthLib.normalizeGender(url.searchParams.get('gender') || '');
  const sessionId = (url.searchParams.get('sessionId') || '').trim();
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get('limit') || '50', 10) || 50));
  const offset = (page - 1) * limit;

  if (sessionId && !VALID_ID_RE.test(sessionId)) {
    return jsonResponse({ ok: false, error: 'invalid_session_id' }, 400, req, env, cors);
  }

  const qLike = q ? ('%' + q + '%') : '';
  const cityLike = city ? ('%' + city + '%') : '';
  const stateLike = state ? ('%' + state + '%') : '';

  try {
    // Search only non-restricted fields so female PII cannot be probed via search queries
    const whereSql = `
      WHERE u.status = 'active'
        AND (? = '' OR LOWER(TRIM(COALESCE(u.gender, ''))) = ?)
        AND (? = '' OR LOWER(u.country_code) = ? OR LOWER(u.country_name) = ?)
        AND (? = '' OR LOWER(u.state) LIKE ?)
        AND (? = '' OR LOWER(u.city) LIKE ?)
        AND (
          ? = ''
          OR LOWER(COALESCE(u.display_name, '')) LIKE ?
          OR LOWER(COALESCE(u.father_husband_name, '')) LIKE ?
          OR LOWER(COALESCE(u.city, '')) LIKE ?
          OR LOWER(COALESCE(u.state, '')) LIKE ?
          OR LOWER(COALESCE(u.country_name, '')) LIKE ?
          OR LOWER(COALESCE(u.profession, '')) LIKE ?
          OR LOWER(COALESCE(u.shaik_name, '')) LIKE ?
        )
    `;

    const bindBase = [
      genderFilter, genderFilter,
      country, country, country,
      stateLike, stateLike,
      cityLike, cityLike,
      qLike, qLike, qLike, qLike, qLike, qLike, qLike, qLike
    ];

    const [countRow, rosterRes, sessionRow] = await Promise.all([
      db.prepare('SELECT COUNT(*) AS total FROM users u ' + whereSql).bind(...bindBase).first(),
      db
        .prepare(
          `SELECT ${SPOC_USER_COLUMNS_SQL}
           FROM users u
           ${whereSql}
           ORDER BY u.display_name ASC, u.created_at DESC
           LIMIT ? OFFSET ?`
        )
        .bind(...bindBase, limit, offset)
        .all(),
      sessionId
        ? db.prepare('SELECT id, title_en, title_ur, location_en, status, requests_enabled FROM mulaakhat_sessions WHERE id = ? LIMIT 1').bind(sessionId).first()
        : db
            .prepare(
              `SELECT id, title_en, title_ur, location_en, status, requests_enabled
               FROM mulaakhat_sessions
               WHERE status IN ('open', 'paused')
               ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END ASC, created_at DESC
               LIMIT 1`
            )
            .first()
    ]);

    const userRows = rosterRes && Array.isArray(rosterRes.results) ? rosterRes.results : [];
    const saaliks = userRows.map(formatSaalikForSpoc);

    let queue = [];
    if (sessionRow) {
      const qRes = await db
        .prepare(
          `SELECT q.id AS ticket_id, q.session_id, q.token_number, q.status AS ticket_status,
                  q.priority_level, q.purpose, q.spoc_notes, q.called_at, q.created_at AS ticket_created_at,
                  ${SPOC_USER_COLUMNS_SQL}
           FROM mulaakhat_queue q
           JOIN users u ON u.id = q.user_id
           WHERE q.session_id = ?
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
        .bind(sessionRow.id)
        .all();

      const qRows = qRes && Array.isArray(qRes.results) ? qRes.results : [];
      queue = qRows.map((r) => ({
        id: r.ticket_id,
        sessionId: r.session_id,
        tokenNumber: Number(r.token_number) || 0,
        status: r.ticket_status,
        priorityLevel: Number(r.priority_level) || 0,
        purpose: r.purpose || '',
        spocNotes: r.spoc_notes || '',
        calledAt: r.called_at || null,
        createdAt: r.ticket_created_at || null,
        saalik: formatSaalikForSpoc(r)
      }));
    }

    return jsonResponse(
      {
        ok: true,
        session: sessionRow
          ? {
              id: sessionRow.id,
              title: sessionRow.title_en || 'Mulaakhat Session',
              titleEn: sessionRow.title_en || '',
              titleUr: sessionRow.title_ur || '',
              location: sessionRow.location_en || '',
              status: sessionRow.status,
              requestsEnabled: Boolean(Number(sessionRow.requests_enabled) === 1)
            }
          : null,
        queue,
        saaliks,
        roster: saaliks,
        total: Number(countRow && countRow.total) || 0,
        page,
        limit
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
