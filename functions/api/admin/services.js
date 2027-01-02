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
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../../_lib/auth.js';
import {
  isAllowedServiceUrl,
  loadOurServices,
  normalizeServiceCard,
  SERVICES_SETTING_KEY
} from '../services.js';

const ALLOW_METHODS = 'GET, PUT, OPTIONS';
const MAX_BODY_BYTES = 64 * 1024;
const MAX_SERVICES = 30;

function canManageServices(auth) {
  return Boolean(
    auth &&
    (auth.isSuperAdmin || hasPermission(auth, 'AlEhsan::services_manage'))
  );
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
  if (!canManageServices(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::services_manage' },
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

  const loaded = await loadOurServices(db);
  return jsonResponse(
    {
      ok: true,
      services: loaded.services,
      isDefault: loaded.isDefault,
      updatedAt: loaded.updatedAt,
      updatedBy: loaded.updatedBy
    },
    200,
    req,
    env,
    cors
  );
}

export async function onRequestPut(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;
  if (!canManageServices(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::services_manage' },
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

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;
  const rawList = Array.isArray(body.services)
    ? body.services
    : (Array.isArray(body.items) ? body.items : (Array.isArray(body.links) ? body.links : null));

  if (!Array.isArray(rawList)) {
    return jsonResponse(
      { ok: false, error: 'invalid_services', message: 'services must be an array.' },
      400,
      req,
      env,
      cors
    );
  }
  if (rawList.length > MAX_SERVICES) {
    return jsonResponse(
      { ok: false, error: 'too_many_services', message: 'At most 30 service cards are allowed.' },
      400,
      req,
      env,
      cors
    );
  }

  const validated = [];
  const seenIds = new Set();
  for (let i = 0; i < rawList.length; i++) {
    const raw = rawList[i];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return jsonResponse({ ok: false, error: 'invalid_service_item', index: i }, 400, req, env, cors);
    }
    if (typeof raw.url !== 'string' || !isAllowedServiceUrl(raw.url)) {
      return jsonResponse(
        {
          ok: false,
          error: 'invalid_service_url',
          index: i,
          message: 'Only https://, http://, and mailto: URLs are permitted.'
        },
        400,
        req,
        env,
        cors
      );
    }
    const card = normalizeServiceCard(raw, i);
    if (!card || !card.titleEn) {
      return jsonResponse(
        { ok: false, error: 'invalid_service_item', index: i, message: 'Each service card requires titleEn and a valid URL.' },
        400,
        req,
        env,
        cors
      );
    }
    if (seenIds.has(card.id)) {
      return jsonResponse(
        { ok: false, error: 'duplicate_service_id', id: card.id, index: i },
        400,
        req,
        env,
        cors
      );
    }
    seenIds.add(card.id);
    validated.push(card);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const updatedAt = toSqliteUtc();
    const updatedBy = sanitizeText((auth.user && auth.user.id) || 'admin', 128) || 'admin';
    const valueJson = JSON.stringify({ services: validated });

    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS app_settings (
           key TEXT PRIMARY KEY,
           value_json TEXT NOT NULL DEFAULT '{}',
           updated_by TEXT NOT NULL DEFAULT '',
           updated_at TEXT NOT NULL DEFAULT ''
         )`
      )
      .run();

    await db
      .prepare(
        `INSERT INTO app_settings (key, value_json, updated_by, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET
           value_json = excluded.value_json,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      )
      .bind(SERVICES_SETTING_KEY, valueJson, updatedBy, updatedAt)
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'services.update',
      targetType: 'app_settings',
      targetId: SERVICES_SETTING_KEY,
      details: {
        count: validated.length,
        ids: validated.map((s) => s.id)
      },
      ipHash: await getClientIpHash(req, env)
    });

    return jsonResponse(
      {
        ok: true,
        services: validated,
        isDefault: false,
        updatedAt,
        updatedBy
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
