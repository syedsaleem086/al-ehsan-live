import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse
} from '../../_lib/http.js';
import {
  getDb,
  requirePermission
} from '../../_lib/auth.js';
import {
  FEATURE_CATALOG,
  getFrontendFeaturesConfig,
  getFrontendFeaturesHistory,
  getFrontendFeaturesTemplates,
  serializeHistoryForAdmin,
  serializeTemplatesForAdmin
} from '../../_lib/features.js';
import {
  handleSuperAdminFeaturesAction,
  handleSuperAdminFeaturesPut,
  handleSuperAdminFeaturesReset
} from '../app/features.js';

const ALLOW_METHODS = 'GET, PUT, POST, DELETE, OPTIONS';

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

  const auth = await requirePermission(req, env, 'AlEhsan::settings');
  if (!auth.ok) return auth.response;
  if (!auth.isSuperAdmin) {
    return jsonResponse(
      { ok: false, error: 'super_admin_required', message: 'Only a Super Admin can manage app features.' },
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
    const [featureConfig, rawHistory, customTemplates] = await Promise.all([
      getFrontendFeaturesConfig(db, { includeMeta: true }),
      getFrontendFeaturesHistory(db),
      getFrontendFeaturesTemplates(db)
    ]);
    return jsonResponse(
      {
        ok: true,
        featureConfig,
        history: serializeHistoryForAdmin(rawHistory),
        templates: serializeTemplatesForAdmin(customTemplates),
        catalog: FEATURE_CATALOG
      },
      200,
      req,
      env,
      {
        'Cache-Control': 'no-store',
        ...cors
      }
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}

export async function onRequestPut(context) {
  return handleSuperAdminFeaturesPut(context);
}

export async function onRequestPost(context) {
  return handleSuperAdminFeaturesAction(context);
}

export async function onRequestDelete(context) {
  return handleSuperAdminFeaturesReset(context);
}
