import { ACL_TREE } from '../../_lib/acl.js';
import { getDb, resolveAuthContext } from '../../_lib/auth.js';
import { getFrontendFeaturesConfig } from '../../_lib/features.js';
import { getCorsHeaders, isDisallowedOrigin, jsonResponse } from '../../_lib/http.js';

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
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const ctx = await resolveAuthContext(req, env);
  if (!ctx.authenticated) {
    if (ctx.error === 'db_not_configured' || ctx.error === 'db_error') {
      return jsonResponse({
        ok: false,
        authenticated: false,
        error: ctx.error
      }, 503, req, env);
    }
    if (ctx.suspended || ctx.error === 'account_suspended') {
      return jsonResponse({
        ok: false,
        authenticated: false,
        error: 'account_suspended',
        suspendedReason: ctx.suspendedReason || ''
      }, 403, req, env);
    }
    return jsonResponse({
      ok: false,
      authenticated: false,
      error: 'unauthenticated'
    }, 401, req, env);
  }

  const featureConfig = await getFrontendFeaturesConfig(getDb(env), { includeMeta: false });

  return jsonResponse({
    ok: true,
    authenticated: true,
    user: ctx.user,
    onboardingPolicy: ctx.onboardingPolicy,
    featureConfig,
    aclTree: ctx.rbac.hasAdminAccess ? ACL_TREE : undefined
  }, 200, req, env);
}
