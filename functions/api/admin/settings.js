import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf
} from '../../_lib/http.js';
import {
  getDb,
  getOnboardingPolicy,
  recomputeAllUsersProfileCompleted,
  requirePermission,
  saveOnboardingPolicy,
  writeAuditLog
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, PUT, OPTIONS';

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

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const settings = await getOnboardingPolicy(db, { includeMeta: true });
    return jsonResponse(
      {
        ok: true,
        settings,
        onboardingPolicy: {
          requireSelfie: settings.requireSelfie,
          requireGovId: settings.requireGovId
        }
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

export async function onRequestPut(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requirePermission(req, env, 'AlEhsan::settings');
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
  }

  const parsed = await readJsonBody(req, 4096);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const hasRequireSelfie = Object.prototype.hasOwnProperty.call(body, 'requireSelfie') && body.requireSelfie !== undefined;
  const hasRequireGovId = Object.prototype.hasOwnProperty.call(body, 'requireGovId') && body.requireGovId !== undefined;

  if (
    (!hasRequireSelfie && !hasRequireGovId) ||
    (hasRequireSelfie && typeof body.requireSelfie !== 'boolean') ||
    (hasRequireGovId && typeof body.requireGovId !== 'boolean')
  ) {
    return jsonResponse(
      {
        ok: false,
        error: 'invalid_setting',
        message: 'requireSelfie and requireGovId must be booleans.'
      },
      400,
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
    const before = await getOnboardingPolicy(db, { includeMeta: true });
    const nextPolicy = {
      requireSelfie: hasRequireSelfie ? body.requireSelfie : before.requireSelfie,
      requireGovId: hasRequireGovId ? body.requireGovId : before.requireGovId
    };
    const actorId = (auth.user && auth.user.id) || 'admin';

    const saved = await saveOnboardingPolicy(db, nextPolicy, actorId);
    await recomputeAllUsersProfileCompleted(db, saved);

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'settings.onboarding_policy_update',
      targetType: 'app_settings',
      targetId: 'onboarding_policy',
      details: {
        before: {
          requireSelfie: before.requireSelfie,
          requireGovId: before.requireGovId
        },
        after: {
          requireSelfie: saved.requireSelfie,
          requireGovId: saved.requireGovId
        }
      },
      ipHash: await getClientIpHash(req, env)
    });

    return jsonResponse(
      {
        ok: true,
        settings: saved,
        onboardingPolicy: {
          requireSelfie: saved.requireSelfie,
          requireGovId: saved.requireGovId
        }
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
