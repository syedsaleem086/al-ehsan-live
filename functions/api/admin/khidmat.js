import { hasPermission } from '../../_lib/acl.js';
import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  sanitizeText,
  verifyCsrf
} from '../../_lib/http.js';
import {
  getDb,
  normalizeGender,
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, PATCH, OPTIONS';
const VALID_ID_RE = /^[A-Za-z0-9_\-]{3,128}$/;
const STATUS_MAP = Object.assign(Object.create(null), {
  pending: 'pending',
  new: 'pending',
  approved: 'approved',
  active: 'active',
  reviewed: 'active',
  inactive: 'inactive',
  archived: 'inactive',
  rejected: 'rejected'
});

function canManageKhidmat(auth) {
  if (!auth) return false;
  if (auth.isSuperAdmin || hasPermission(auth, 'AlEhsan::khidmat_manage')) return true;
  const roles = Array.isArray(auth.roles) ? auth.roles : [];
  return roles.some((r) => r && (r.slug === 'admin' || r.id === 'admin'));
}

function normalizeStatus(raw) {
  if (typeof raw !== 'string') return '';
  const key = raw.trim().toLowerCase();
  return STATUS_MAP[key] || '';
}

function serializeAdminKhidmat(row) {
  const gender = normalizeGender(row.user_gender);
  const isFemale = gender === 'female';
  const areas = typeof row.area === 'string' && row.area.trim()
    ? row.area.split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  return {
    id: row.id,
    userId: row.user_id,
    area: row.area || '',
    khidmatAreas: areas,
    skills: row.skills || '',
    skillsNote: row.skills || row.notes || '',
    availability: row.availability || '',
    city: row.city || row.user_city || '',
    state: row.state || row.user_state || '',
    countryCode: row.country_code || row.user_country_code || '',
    countryName: row.user_country_name || row.country_code || '',
    notes: row.notes || '',
    status: row.status || 'pending',
    reviewedBy: row.reviewed_by || null,
    reviewedAt: row.reviewed_at || null,
    adminNote: row.admin_notes || '',
    adminNotes: row.admin_notes || '',
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
    saalik: {
      id: row.user_id,
      displayName: row.user_display_name || '',
      gender,
      city: row.user_city || '',
      state: row.user_state || '',
      countryCode: row.user_country_code || '',
      countryName: row.user_country_name || '',
      profession: row.user_profession || '',
      // Strict Female PII redaction on join
      phone: isFemale ? '' : (row.user_phone || ''),
      whatsappNumber: isFemale ? '' : (row.user_whatsapp || ''),
      contactEmail: isFemale ? '' : (row.user_contact_email || ''),
      email: ''
    }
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
  if (!canManageKhidmat(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::khidmat_manage' },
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
  const rawStatus = (url.searchParams.get('status') || '').trim();
  const statusFilter = rawStatus ? normalizeStatus(rawStatus) : '';
  const areaFilter = sanitizeText(url.searchParams.get('area') || '', 60).toLowerCase();
  const q = sanitizeText(url.searchParams.get('q') || '', 120).toLowerCase();
  const limit = Math.max(1, Math.min(200, parseInt(url.searchParams.get('limit') || '50', 10) || 50));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);

  const areaLike = areaFilter ? ('%' + areaFilter + '%') : '';
  const qLike = q ? ('%' + q + '%') : '';

  try {
    const whereSql = `
      WHERE (? = '' OR k.status = ?)
        AND (? = '' OR LOWER(k.area) LIKE ?)
        AND (
          ? = ''
          OR LOWER(COALESCE(u.display_name, '')) LIKE ?
          OR LOWER(k.city) LIKE ?
          OR LOWER(k.state) LIKE ?
          OR LOWER(k.area) LIKE ?
          OR LOWER(k.skills) LIKE ?
          OR LOWER(k.notes) LIKE ?
        )
    `;
    const bindBase = [
      statusFilter, statusFilter,
      areaLike, areaLike,
      qLike, qLike, qLike, qLike, qLike, qLike, qLike
    ];

    const [countRow, listRes] = await Promise.all([
      db
        .prepare('SELECT COUNT(*) AS total FROM khidmat_volunteers k LEFT JOIN users u ON u.id = k.user_id ' + whereSql)
        .bind(...bindBase)
        .first(),
      db
        .prepare(
          `SELECT k.id, k.user_id, k.area, k.skills, k.availability,
                  k.city, k.state, k.country_code, k.notes,
                  k.status, k.reviewed_by, k.reviewed_at, k.admin_notes,
                  k.created_at, k.updated_at,
                  u.display_name AS user_display_name,
                  u.gender AS user_gender,
                  u.city AS user_city,
                  u.state AS user_state,
                  u.country_code AS user_country_code,
                  u.country_name AS user_country_name,
                  u.profession AS user_profession,
                  CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.phone, '') END AS user_phone,
                  CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.whatsapp_number, '') END AS user_whatsapp,
                  CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.contact_email, '') END AS user_contact_email
           FROM khidmat_volunteers k
           LEFT JOIN users u ON u.id = k.user_id
           ${whereSql}
           ORDER BY k.created_at DESC
           LIMIT ? OFFSET ?`
        )
        .bind(...bindBase, limit, offset)
        .all()
    ]);

    const rows = listRes && Array.isArray(listRes.results) ? listRes.results : [];
    const submissions = rows.map(serializeAdminKhidmat);

    return jsonResponse(
      {
        ok: true,
        submissions,
        items: submissions,
        total: Number(countRow && countRow.total) || 0,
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
  if (!canManageKhidmat(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::khidmat_manage' },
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

  const id = String(body.id || body.submissionId || '').trim();
  if (!VALID_ID_RE.test(id)) {
    return jsonResponse({ ok: false, error: 'invalid_submission_id' }, 400, req, env, cors);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const existing = await db
      .prepare('SELECT id, status, admin_notes FROM khidmat_volunteers WHERE id = ? LIMIT 1')
      .bind(id)
      .first();
    if (!existing) {
      return jsonResponse({ ok: false, error: 'submission_not_found' }, 404, req, env, cors);
    }

    let nextStatus = existing.status;
    if (body.status !== undefined) {
      const normalized = normalizeStatus(body.status);
      if (!normalized) {
        return jsonResponse(
          { ok: false, error: 'invalid_status', allowed: ['pending', 'approved', 'active', 'inactive', 'rejected'] },
          400,
          req,
          env,
          cors
        );
      }
      nextStatus = normalized;
    }

    const rawNote = body.adminNote !== undefined
      ? body.adminNote
      : (body.adminNotes !== undefined ? body.adminNotes : existing.admin_notes);
    const adminNotes = sanitizeText(rawNote || '', 1200, true);
    const nowStr = toSqliteUtc();
    const reviewerId = auth.user ? auth.user.id : null;

    await db
      .prepare(
        `UPDATE khidmat_volunteers
         SET status = ?, admin_notes = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .bind(nextStatus, adminNotes, reviewerId, nowStr, nowStr, id)
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'khidmat.review',
      targetType: 'khidmat_volunteer',
      targetId: id,
      details: { beforeStatus: existing.status, afterStatus: nextStatus },
      ipHash: await getClientIpHash(req, env)
    });

    const updatedRow = await db
      .prepare(
        `SELECT k.id, k.user_id, k.area, k.skills, k.availability,
                k.city, k.state, k.country_code, k.notes,
                k.status, k.reviewed_by, k.reviewed_at, k.admin_notes,
                k.created_at, k.updated_at,
                u.display_name AS user_display_name,
                u.gender AS user_gender,
                u.city AS user_city,
                u.state AS user_state,
                u.country_code AS user_country_code,
                u.country_name AS user_country_name,
                u.profession AS user_profession,
                CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.phone, '') END AS user_phone,
                CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.whatsapp_number, '') END AS user_whatsapp,
                CASE WHEN LOWER(TRIM(COALESCE(u.gender, ''))) = 'female' THEN '' ELSE COALESCE(u.contact_email, '') END AS user_contact_email
         FROM khidmat_volunteers k
         LEFT JOIN users u ON u.id = k.user_id
         WHERE k.id = ? LIMIT 1`
      )
      .bind(id)
      .first();

    return jsonResponse(
      { ok: true, submission: serializeAdminKhidmat(updatedRow) },
      200,
      req,
      env,
      cors
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
