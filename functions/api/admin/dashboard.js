import { ACL_TREE, hasPermission } from '../../_lib/acl.js';
import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse
} from '../../_lib/http.js';
import {
  getDb,
  getOnboardingPolicy,
  requirePermission
} from '../../_lib/auth.js';
import { FEATURE_CATALOG, getFrontendFeaturesConfig } from '../../_lib/features.js';

const ALLOW_METHODS = 'GET, OPTIONS';

function unwrapAuth(res, req, env) {
  if (!res || !res.ok) {
    if (res && res.response instanceof Response) return { ok: false, response: res.response };
    return {
      ok: false,
      response: jsonResponse(
        { ok: false, error: (res && res.error) || 'forbidden' },
        (res && res.status) || 403,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      )
    };
  }
  return { ok: true, auth: res.auth || res };
}

function parseDetails(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(String(raw));
  } catch {
    return null;
  }
}

function formatAuditRow(row) {
  return {
    id: row.id,
    actorUserId: row.actor_user_id !== undefined ? row.actor_user_id : (row.actor_id || null),
    actorEmail: row.actor_email || null,
    action: row.action || '',
    targetType: row.target_type || null,
    targetId: row.target_id || null,
    details: parseDetails(row.details_json !== undefined ? row.details_json : (row.meta_json !== undefined ? row.meta_json : row.details)),
    ipHash: row.ip_hash || null,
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

  const authCheck = unwrapAuth(await requirePermission(req, env, 'AlEhsan::dashboard'), req, env);
  if (!authCheck.ok) return authCheck.response;
  const auth = authCheck.auth;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'database_unavailable' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  try {
    const canViewAudit = Boolean(hasPermission(auth, 'AlEhsan::rbac_audit_view'));

    const [
      userAgg,
      rolesAgg,
      adminUsersAgg,
      annAgg,
      rcptAgg,
      auditRes,
      onboardingPolicy,
      featureConfig
    ] = await Promise.all([
      db.prepare(
        "SELECT COUNT(*) AS total_users, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_users, SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) AS suspended_users, SUM(CASE WHEN avatar_verified = 1 THEN 1 ELSE 0 END) AS verified_selfies, SUM(CASE WHEN profile_completed = 1 THEN 1 ELSE 0 END) AS completed_profiles, SUM(CASE WHEN gov_id_status = 'pending_review' THEN 1 ELSE 0 END) AS pending_gov_ids FROM users"
      ).first(),
      db.prepare('SELECT COUNT(*) AS cnt FROM roles').first(),
      db.prepare(
        "SELECT COUNT(DISTINCT ur.user_id) AS cnt FROM user_roles ur JOIN roles r ON r.id = ur.role_id LEFT JOIN role_permissions rp ON rp.role_id = r.id WHERE r.slug != 'member' AND (r.resource_access = 'all' OR rp.resource_id IS NOT NULL)"
      ).first(),
      db.prepare('SELECT COUNT(*) AS cnt FROM announcements_store').first().catch(() => ({ cnt: 0 })),
      db.prepare('SELECT COUNT(*) AS cnt, SUM(CASE WHEN verified = 1 THEN 1 ELSE 0 END) AS verified_cnt FROM receipts_store').first().catch(() => ({ cnt: 0, verified_cnt: 0 })),
      canViewAudit
        ? db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 10').all().catch(() => ({ results: [] }))
        : Promise.resolve({ results: [] }),
      getOnboardingPolicy(db),
      getFrontendFeaturesConfig(db, { includeMeta: true })
    ]);

    let hiddenFeaturesCount = 0;
    let scheduledFeaturesCount = 0;
    const fMap = (featureConfig && featureConfig.features) || {};
    for (let i = 0; i < FEATURE_CATALOG.length; i++) {
      const entry = fMap[FEATURE_CATALOG[i].id];
      if (!entry) continue;
      if (entry.visible === false) hiddenFeaturesCount++;
      else if (entry.schedule && entry.schedule.enabled) scheduledFeaturesCount++;
    }

    const stats = {
      totalUsers: Number(userAgg && userAgg.total_users) || 0,
      activeUsers: Number(userAgg && userAgg.active_users) || 0,
      suspendedUsers: Number(userAgg && userAgg.suspended_users) || 0,
      verifiedSelfies: Number(userAgg && userAgg.verified_selfies) || 0,
      completedProfiles: Number(userAgg && userAgg.completed_profiles) || 0,
      pendingGovIds: Number(userAgg && userAgg.pending_gov_ids) || 0,
      totalRoles: Number(rolesAgg && rolesAgg.cnt) || 0,
      adminUsersCount: Number(adminUsersAgg && adminUsersAgg.cnt) || 0,
      announcementsCount: Number(annAgg && annAgg.cnt) || 0,
      receiptsCount: Number(rcptAgg && rcptAgg.cnt) || 0,
      verifiedReceiptsCount: Number(rcptAgg && rcptAgg.verified_cnt) || 0,
      totalFeatures: FEATURE_CATALOG.length,
      hiddenFeaturesCount,
      scheduledFeaturesCount
    };

    const recentAudit = canViewAudit && auditRes && Array.isArray(auditRes.results)
      ? auditRes.results.map(formatAuditRow)
      : [];

    const permissions = Array.isArray(auth.permissions)
      ? auth.permissions
      : Array.from(auth.permissions || []);

    return jsonResponse(
      {
        ok: true,
        stats,
        recentAudit,
        aclTree: ACL_TREE,
        onboardingPolicy,
        actor: {
          id: auth.user ? auth.user.id : null,
          email: auth.user ? auth.user.email : null,
          roles: Array.isArray(auth.roles) ? auth.roles : [],
          permissions,
          isSuperAdmin: Boolean(auth.isSuperAdmin)
        }
      },
      200,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}
