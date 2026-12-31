import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  sanitizeText
} from '../../_lib/http.js';
import {
  getDb,
  requirePermission
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, OPTIONS';

function parseDetails(raw) {
  if (raw === null || raw === undefined || raw === '') return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(String(raw));
  } catch {
    return {};
  }
}

function formatAuditRow(row) {
  return {
    id: row.id,
    actorUserId: row.actor_user_id || null,
    actorEmail: row.actor_email || '',
    action: row.action || '',
    targetType: row.target_type || '',
    targetId: row.target_id || '',
    details: parseDetails(row.details_json),
    ipHash: row.ip_hash || '',
    createdAt: row.created_at || null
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
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requirePermission(req, env, 'AlEhsan::rbac_audit_view');
  if (!auth.ok) return auth.response;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const url = new URL(req.url);
  const actionFilter = sanitizeText(url.searchParams.get('action') || '', 80);
  const actorFilter = sanitizeText(url.searchParams.get('actor') || '', 120);
  const limit = Math.max(1, Math.min(200, parseInt(url.searchParams.get('limit') || '50', 10) || 50));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);

  const escapeLike = (s) => s.replace(/[\\%_]/g, '\\$&');
  const actionLike = actionFilter ? ('%' + escapeLike(actionFilter.toLowerCase()) + '%') : '';
  const actorLike = actorFilter ? ('%' + escapeLike(actorFilter.toLowerCase()) + '%') : '';

  try {
    const [countRow, listRes] = await Promise.all([
      db
        .prepare(
          `SELECT COUNT(*) AS total
           FROM audit_logs
           WHERE (? = '' OR LOWER(action) LIKE ? ESCAPE '\\')
             AND (? = '' OR LOWER(COALESCE(actor_email, '')) LIKE ? ESCAPE '\\' OR actor_user_id = ?)`
        )
        .bind(actionLike, actionLike, actorLike, actorLike, actorFilter)
        .first(),
      db
        .prepare(
          `SELECT *
           FROM audit_logs
           WHERE (? = '' OR LOWER(action) LIKE ? ESCAPE '\\')
             AND (? = '' OR LOWER(COALESCE(actor_email, '')) LIKE ? ESCAPE '\\' OR actor_user_id = ?)
           ORDER BY created_at DESC
           LIMIT ? OFFSET ?`
        )
        .bind(actionLike, actionLike, actorLike, actorLike, actorFilter, limit, offset)
        .all()
    ]);
    const total = Number(countRow && countRow.total) || 0;

    const rows = listRes && Array.isArray(listRes.results) ? listRes.results : [];
    const items = rows.map(formatAuditRow);

    return jsonResponse(
      { ok: true, items, total, limit, offset },
      200,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}
