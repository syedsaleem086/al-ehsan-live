// Shared D1 Authentication, Session, RBAC, and Audit Log helpers for Al-Ehsan.
// Pure WebCrypto ESM compatible with Cloudflare Pages Functions and Node 22.

import { ACL_ROOT_ID, ALL_RESOURCE_IDS, expandPermissions, hasPermission } from './acl.js';
import {
  getClientIpHash,
  isValidEmail,
  jsonResponse,
  parseCookies,
  randomBase64Url,
  randomHex,
  sanitizeText,
  sha256Hex,
  timingSafeEqualStr
} from './http.js';

export const SESSION_COOKIE = 'ae_session';
export const OAUTH_BIND_COOKIE = 'ae_oauth_bind';
export const SESSION_TTL_SEC = 30 * 24 * 60 * 60;
export const DEFAULT_ONBOARDING_POLICY = Object.freeze({
  requireSelfie: true,
  requireGovId: true
});

const LAST_SEEN_THROTTLE_MS = 5 * 60 * 1000;

export function normalizeOnboardingPolicy(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    requireSelfie: src.requireSelfie !== false,
    requireGovId: src.requireGovId !== false
  };
}

export async function getOnboardingPolicy(db, opts = {}) {
  const includeMeta = Boolean(opts && opts.includeMeta === true);
  const fallback = includeMeta
    ? {
        requireSelfie: DEFAULT_ONBOARDING_POLICY.requireSelfie,
        requireGovId: DEFAULT_ONBOARDING_POLICY.requireGovId,
        updatedAt: null,
        updatedBy: ''
      }
    : {
        requireSelfie: DEFAULT_ONBOARDING_POLICY.requireSelfie,
        requireGovId: DEFAULT_ONBOARDING_POLICY.requireGovId
      };

  if (!db) return fallback;

  try {
    const row = await db
      .prepare("SELECT value_json, updated_at, updated_by FROM app_settings WHERE key = 'onboarding_policy' LIMIT 1")
      .first();
    if (!row) return fallback;

    let parsed = null;
    if (typeof row.value_json === 'string' && row.value_json.trim()) {
      try {
        parsed = JSON.parse(row.value_json);
      } catch {
        parsed = null;
      }
    }
    const normalized = normalizeOnboardingPolicy(parsed);
    if (includeMeta) {
      return {
        ...normalized,
        updatedAt: row.updated_at || null,
        updatedBy: row.updated_by || ''
      };
    }
    return normalized;
  } catch {
    return fallback;
  }
}

export async function saveOnboardingPolicy(db, policy, updatedBy) {
  if (!db) {
    throw new Error('db_not_configured');
  }
  const next = {
    requireSelfie: Boolean(policy && policy.requireSelfie),
    requireGovId: Boolean(policy && policy.requireGovId)
  };
  const safeUpdatedBy = sanitizeText(updatedBy || 'admin', 128) || 'admin';
  const updatedAt = toSqliteUtc();
  const valueJson = JSON.stringify(next);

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
       VALUES ('onboarding_policy', ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value_json = excluded.value_json,
         updated_by = excluded.updated_by,
         updated_at = excluded.updated_at`
    )
    .bind(valueJson, safeUpdatedBy, updatedAt)
    .run();

  return {
    requireSelfie: next.requireSelfie,
    requireGovId: next.requireGovId,
    updatedAt,
    updatedBy: safeUpdatedBy
  };
}

export function hasValidProfileAddress(row) {
  if (!row || typeof row !== 'object') return false;
  const displayName = String(row.display_name || '').trim();
  const addressLine1 = String(row.address_line1 || '').trim();
  const city = String(row.city || '').trim();
  const state = String(row.state || '').trim();
  const postalCode = String(row.postal_code || '').trim();
  const countryCode = String(row.country_code || '').trim();
  return (
    displayName.length >= 2 && displayName.length <= 80 &&
    addressLine1.length >= 3 && addressLine1.length <= 160 &&
    city.length >= 2 && city.length <= 80 &&
    state.length >= 2 && state.length <= 80 &&
    postalCode.length >= 3 && postalCode.length <= 16 &&
    countryCode.length === 2
  );
}

export function computeProfileCompleted(userRow, rbac, policy) {
  const p = normalizeOnboardingPolicy(policy);
  const isSuper = Boolean(rbac && rbac.isSuperAdmin);
  const needSelfie = p.requireSelfie && !isSuper;
  const needGovId = p.requireGovId && !isSuper;
  const selfieOk = !needSelfie || Boolean(userRow && userRow.avatar_verified);
  const govIdOk = !needGovId || (Boolean(userRow && userRow.gov_id_uploaded) && userRow.gov_id_status !== 'rejected');
  return Boolean(hasValidProfileAddress(userRow) && selfieOk && govIdOk);
}

export async function recomputeAllUsersProfileCompleted(db, policy) {
  if (!db) return;
  const p = normalizeOnboardingPolicy(policy);
  await db
    .prepare(
      `UPDATE users
       SET profile_completed = CASE
         WHEN length(trim(display_name)) BETWEEN 2 AND 80
           AND length(trim(address_line1)) BETWEEN 3 AND 160
           AND length(trim(city)) BETWEEN 2 AND 80
           AND length(trim(state)) BETWEEN 2 AND 80
           AND length(trim(postal_code)) BETWEEN 3 AND 16
           AND length(trim(country_code)) = 2
           AND (
             (? = 0)
             OR EXISTS (
               SELECT 1 FROM user_roles ur
               JOIN roles r ON r.id = ur.role_id
               LEFT JOIN role_permissions rp ON rp.role_id = r.id AND rp.resource_id = 'AlEhsan::all'
               WHERE ur.user_id = users.id
                 AND (r.resource_access = 'all' OR r.slug = 'super_admin' OR rp.resource_id IS NOT NULL)
             )
             OR avatar_verified = 1
           )
           AND (
             (? = 0)
             OR EXISTS (
               SELECT 1 FROM user_roles ur2
               JOIN roles r2 ON r2.id = ur2.role_id
               LEFT JOIN role_permissions rp2 ON rp2.role_id = r2.id AND rp2.resource_id = 'AlEhsan::all'
               WHERE ur2.user_id = users.id
                 AND (r2.resource_access = 'all' OR r2.slug = 'super_admin' OR rp2.resource_id IS NOT NULL)
             )
             OR (gov_id_uploaded = 1 AND gov_id_status != 'rejected')
           )
         THEN 1 ELSE 0 END`
    )
    .bind(p.requireSelfie ? 1 : 0, p.requireGovId ? 1 : 0)
    .run();
}

export function toSqliteUtc(dateOrMs = Date.now()) {
  return new Date(dateOrMs).toISOString().slice(0, 19).replace('T', ' ');
}

export function parseSqliteUtcMs(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val !== 'string' || !val.trim()) return NaN;
  const s = val.trim();
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(s)) {
    return Date.parse(s.replace(' ', 'T') + 'Z');
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)) {
    return Date.parse(s);
  }
  return NaN;
}

export function getDb(env) {
  return (env && env.DB) || null;
}

export function getSuperAdminEmails(env) {
  const out = new Set();
  const raw = env && typeof env.SUPER_ADMIN_EMAILS === 'string' ? env.SUPER_ADMIN_EMAILS : '';
  if (!raw) return out;
  const parts = raw.split(',');
  for (let i = 0; i < parts.length; i++) {
    const email = parts[i].trim().toLowerCase();
    if (isValidEmail(email)) out.add(email);
  }
  return out;
}

export function isLocalDevBypassAllowed(request, env) {
  if (!request || !env || typeof env.DEV_AUTH_BYPASS_SECRET !== 'string') return false;
  // Fail closed in all production / Cloudflare Pages deployments
  const envName = String(env.ENVIRONMENT || env.NODE_ENV || '').trim().toLowerCase();
  if (envName === 'production' || envName === 'prod' || String(env.CF_PAGES || '').trim() === '1') {
    return false;
  }
  const secret = env.DEV_AUTH_BYPASS_SECRET.trim();
  if (secret.length < 16) return false;
  try {
    const parsed = new URL(request.url);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== 'http:' || (host !== 'localhost' && host !== '127.0.0.1')) {
      return false;
    }
    if (request.headers && typeof request.headers.get === 'function') {
      const cfIp = (request.headers.get('CF-Connecting-IP') || '').trim();
      if (cfIp && cfIp !== '127.0.0.1' && cfIp !== '::1') return false;
      const hostHdr = (request.headers.get('Host') || '').trim().toLowerCase();
      if (hostHdr) {
        const hdrHost = hostHdr.replace(/:\d+$/, '');
        if (hdrHost !== 'localhost' && hdrHost !== '127.0.0.1') return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function getAdminSecrets(env) {
  const out = [];
  if (!env || typeof env !== 'object') return out;
  const candidates = [env.ADMIN_SECRET, env.RG_ADMIN_KEY];
  for (let i = 0; i < candidates.length; i++) {
    const val = typeof candidates[i] === 'string' ? candidates[i].trim() : '';
    if (val && !out.includes(val)) out.push(val);
  }
  return out;
}

export async function isAdminSecretMatch(request, env) {
  const secrets = getAdminSecrets(env);
  if (!secrets.length || !request || !request.headers) return false;

  const provided = [];
  const auth = request.headers.get('Authorization') || '';
  if (/^bearer\s+/i.test(auth)) {
    const tok = auth.replace(/^bearer\s+/i, '').trim();
    if (tok) provided.push(tok);
  }
  const xAdmin = (request.headers.get('X-Admin-Secret') || '').trim();
  if (xAdmin) provided.push(xAdmin);
  const xRg = (request.headers.get('X-RG-Admin-Key') || '').trim();
  if (xRg) provided.push(xRg);
  if (!provided.length) return false;

  let matched = false;
  for (let i = 0; i < provided.length; i++) {
    for (let j = 0; j < secrets.length; j++) {
      if (await timingSafeEqualStr(provided[i], secrets[j])) {
        matched = true;
      }
    }
  }
  return matched;
}

export function extractSessionToken(request) {
  if (!request || !request.headers) {
    return { token: '', authMethod: null };
  }
  const authHeader = (request.headers.get('Authorization') || '').trim();
  if (/^bearer\s+\S+/i.test(authHeader)) {
    return {
      token: authHeader.replace(/^bearer\s+/i, '').trim(),
      authMethod: 'bearer'
    };
  }
  const cookies = parseCookies(request);
  const cookieToken = typeof cookies[SESSION_COOKIE] === 'string' ? cookies[SESSION_COOKIE].trim() : '';
  if (cookieToken) {
    return { token: cookieToken, authMethod: 'cookie' };
  }
  return { token: '', authMethod: null };
}

function buildUserRbacFromRows(roleRows, permsByRole) {
  const roles = [];
  const permissionSet = new Set();
  let isSuperAdmin = false;
  let maxPriority = 0;

  for (let i = 0; i < roleRows.length; i++) {
    const r = roleRows[i];
    const priority = Number(r.priority) || 0;
    if (priority > maxPriority) maxPriority = priority;
    const rolePermIds = permsByRole.get(r.id) || [];

    const roleIsSuper = (
      r.resource_access === 'all' ||
      r.slug === 'super_admin' ||
      rolePermIds.includes(ACL_ROOT_ID)
    );
    if (roleIsSuper) isSuperAdmin = true;

    const expanded = expandPermissions(roleIsSuper ? 'all' : r.resource_access, rolePermIds);
    for (const p of expanded) {
      permissionSet.add(p);
    }

    roles.push({
      id: r.id,
      slug: r.slug,
      name: r.name,
      nameUr: r.name_ur || '',
      description: r.description || '',
      resourceAccess: r.resource_access || 'custom',
      isSystem: Boolean(r.is_system),
      priority
    });
  }

  const permissions = Array.from(permissionSet).sort();
  let hasAdminAccess = isSuperAdmin || permissionSet.has('AlEhsan::dashboard');
  if (!hasAdminAccess) {
    for (const perm of permissionSet) {
      if (perm !== 'AlEhsan::sulooq_mashaikh') {
        hasAdminAccess = true;
        break;
      }
    }
  }
  const hasMashaikhAccess = isSuperAdmin || permissionSet.has('AlEhsan::sulooq_mashaikh');

  return {
    roles,
    permissions,
    permissionSet,
    isSuperAdmin,
    maxPriority,
    hasAdminAccess,
    hasMashaikhAccess
  };
}

export async function resolveUserRbac(db, userId) {
  if (!db || !userId) {
    return buildUserRbacFromRows([], new Map());
  }

  const [rolesRes, permsRes] = await Promise.all([
    db
      .prepare(
        `SELECT r.id, r.slug, r.name, r.name_ur, r.description, r.resource_access, r.is_system, r.priority
         FROM user_roles ur
         JOIN roles r ON r.id = ur.role_id
         WHERE ur.user_id = ?
         ORDER BY r.priority DESC, r.name ASC`
      )
      .bind(userId)
      .all(),
    db
      .prepare(
        `SELECT rp.role_id, rp.resource_id
         FROM user_roles ur
         JOIN role_permissions rp ON rp.role_id = ur.role_id
         WHERE ur.user_id = ?`
      )
      .bind(userId)
      .all()
  ]);

  const roleRows = Array.isArray(rolesRes && rolesRes.results) ? rolesRes.results : [];
  const permRows = Array.isArray(permsRes && permsRes.results) ? permsRes.results : [];

  const permsByRole = new Map();
  for (let i = 0; i < permRows.length; i++) {
    const row = permRows[i];
    if (!row || !row.role_id || !row.resource_id) continue;
    let list = permsByRole.get(row.role_id);
    if (!list) {
      list = [];
      permsByRole.set(row.role_id, list);
    }
    list.push(row.resource_id);
  }

  return buildUserRbacFromRows(roleRows, permsByRole);
}

export async function resolveUsersRbacBatch(db, userIds) {
  const out = new Map();
  if (!db || !Array.isArray(userIds) || userIds.length === 0) return out;
  const uniqueIds = Array.from(new Set(userIds.filter((id) => typeof id === 'string' && id)));
  if (!uniqueIds.length) return out;

  const idsJson = JSON.stringify(uniqueIds);
  const [rolesRes, permsRes] = await Promise.all([
    db
      .prepare(
        `SELECT ur.user_id, r.id, r.slug, r.name, r.name_ur, r.description, r.resource_access, r.is_system, r.priority
         FROM user_roles ur
         JOIN roles r ON r.id = ur.role_id
         WHERE ur.user_id IN (SELECT value FROM json_each(?))
         ORDER BY r.priority DESC, r.name ASC`
      )
      .bind(idsJson)
      .all(),
    db
      .prepare(
        `SELECT DISTINCT rp.role_id, rp.resource_id
         FROM user_roles ur
         JOIN role_permissions rp ON rp.role_id = ur.role_id
         WHERE ur.user_id IN (SELECT value FROM json_each(?))`
      )
      .bind(idsJson)
      .all()
  ]);

  const roleRows = Array.isArray(rolesRes && rolesRes.results) ? rolesRes.results : [];
  const permRows = Array.isArray(permsRes && permsRes.results) ? permsRes.results : [];

  const permsByRole = new Map();
  for (let i = 0; i < permRows.length; i++) {
    const row = permRows[i];
    if (!row || !row.role_id || !row.resource_id) continue;
    let list = permsByRole.get(row.role_id);
    if (!list) {
      list = [];
      permsByRole.set(row.role_id, list);
    }
    list.push(row.resource_id);
  }

  const rolesByUser = new Map();
  for (let i = 0; i < roleRows.length; i++) {
    const r = roleRows[i];
    if (!r || !r.user_id) continue;
    let list = rolesByUser.get(r.user_id);
    if (!list) {
      list = [];
      rolesByUser.set(r.user_id, list);
    }
    list.push(r);
  }

  for (let i = 0; i < uniqueIds.length; i++) {
    const uid = uniqueIds[i];
    out.set(uid, buildUserRbacFromRows(rolesByUser.get(uid) || [], permsByRole));
  }
  return out;
}

export function serializeUser(userRow, rbac, opts = {}) {
  const row = userRow || {};
  const includeGovId = opts && opts.includeGovId === false ? false : true;
  const r = rbac || {
    roles: [],
    permissions: [],
    isSuperAdmin: false,
    hasAdminAccess: false,
    hasMashaikhAccess: false
  };
  const avatarVerified = Boolean(row.avatar_verified);
  const profileCompleted = (opts && opts.onboardingPolicy)
    ? (Boolean(row.profile_completed) || computeProfileCompleted(row, r, opts.onboardingPolicy))
    : Boolean(row.profile_completed);
  const base = {
    id: row.id || '',
    email: row.email || '',
    displayName: row.display_name || '',
    addressLine1: row.address_line1 || '',
    addressLine2: row.address_line2 || '',
    city: row.city || '',
    state: row.state || '',
    postalCode: row.postal_code || '',
    countryCode: row.country_code || '',
    countryName: row.country_name || '',
    phone: row.phone || '',
    avatarVerified,
    avatarUrl: avatarVerified
      ? ('/api/profile/avatar/' + row.id + '?v=' + encodeURIComponent(row.avatar_updated_at || '1'))
      : null,
    avatarUpdatedAt: row.avatar_updated_at || null,
    profileCompleted,
    status: row.status || 'active',
    suspendedReason: row.suspended_reason || '',
    lastLoginAt: row.last_login_at || null,
    createdAt: row.created_at || null,
    roles: Array.isArray(r.roles) ? r.roles : [],
    permissions: Array.isArray(r.permissions) ? r.permissions : [],
    isSuperAdmin: Boolean(r.isSuperAdmin),
    hasAdminAccess: Boolean(r.hasAdminAccess),
    hasMashaikhAccess: Boolean(r.hasMashaikhAccess)
  };
  if (includeGovId) {
    const govIdUploaded = Boolean(row.gov_id_uploaded);
    const govIdStatus = row.gov_id_status || (govIdUploaded ? 'pending_review' : 'missing');
    const govIdType = row.gov_id_type || '';
    const govIdLast4 = row.gov_id_last4 || '';
    const govIdUpdatedAt = row.gov_id_updated_at || null;
    base.govIdUploaded = govIdUploaded;
    base.govIdStatus = govIdStatus;
    base.govIdType = govIdType;
    base.govIdLast4 = govIdLast4;
    base.govIdUpdatedAt = govIdUpdatedAt;
    base.govIdImageUrl = govIdUploaded && row.id
      ? ('/api/profile/gov-id/image/' + row.id + '?side=front&v=' + encodeURIComponent(govIdUpdatedAt || '1'))
      : null;
  }
  return base;
}

export async function resolveAuthContext(request, env) {
  const db = getDb(env);
  const { token, authMethod } = extractSessionToken(request);
  if (!token) {
    return {
      authenticated: false,
      suspended: false,
      error: 'unauthenticated',
      dbAvailable: Boolean(db)
    };
  }
  if (!db) {
    return {
      authenticated: false,
      suspended: false,
      error: 'db_not_configured',
      dbAvailable: false
    };
  }

  let row = null;
  try {
    const tokenHash = await sha256Hex(token);
    row = await db
      .prepare(
        `SELECT
           s.id AS session_id,
           s.platform AS session_platform,
           s.expires_at AS session_expires_at,
           s.last_seen_at AS session_last_seen_at,
           s.created_at AS session_created_at,
           u.id,
           u.google_sub,
           u.email,
           u.email_verified,
           u.display_name,
           u.address_line1,
           u.address_line2,
           u.city,
           u.state,
           u.postal_code,
           u.country_code,
           u.country_name,
           u.phone,
           u.avatar_verified,
           u.avatar_updated_at,
           u.avatar_meta_json,
           u.gov_id_uploaded,
           u.gov_id_status,
           u.gov_id_type,
           u.gov_id_last4,
           u.gov_id_updated_at,
           u.profile_completed,
           u.status,
           u.suspended_reason,
           u.last_login_at,
           u.created_at,
           u.updated_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ?
           AND s.revoked_at IS NULL
           AND s.expires_at > datetime('now')
         LIMIT 1`
      )
      .bind(tokenHash)
      .first();
  } catch {
    return {
      authenticated: false,
      suspended: false,
      error: 'db_error',
      dbAvailable: false
    };
  }

  if (!row) {
    return {
      authenticated: false,
      suspended: false,
      error: 'unauthenticated',
      dbAvailable: true
    };
  }

  const nowMs = Date.now();
  const expiresMs = parseSqliteUtcMs(row.session_expires_at);
  if (!Number.isFinite(expiresMs) || expiresMs <= nowMs) {
    return {
      authenticated: false,
      suspended: false,
      error: 'unauthenticated',
      dbAvailable: true
    };
  }

  if (row.status === 'suspended') {
    return {
      authenticated: false,
      suspended: true,
      error: 'account_suspended',
      suspendedReason: row.suspended_reason || '',
      userId: row.id,
      email: row.email || '',
      sessionId: row.session_id,
      dbAvailable: true
    };
  }

  const lastSeenMs = parseSqliteUtcMs(row.session_last_seen_at);
  if (!Number.isFinite(lastSeenMs) || (nowMs - lastSeenMs) >= LAST_SEEN_THROTTLE_MS) {
    const nowStr = toSqliteUtc(nowMs);
    try {
      await db
        .prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?')
        .bind(nowStr, row.session_id)
        .run();
      row.session_last_seen_at = nowStr;
    } catch {
      // Non-fatal throttle update failure
    }
  }

  let rbac;
  let onboardingPolicy;
  try {
    [rbac, onboardingPolicy] = await Promise.all([
      resolveUserRbac(db, row.id),
      getOnboardingPolicy(db)
    ]);
  } catch {
    return {
      authenticated: false,
      suspended: false,
      error: 'db_error',
      dbAvailable: false
    };
  }
  const user = serializeUser(row, rbac, { onboardingPolicy });

  return {
    authenticated: true,
    suspended: false,
    authMethod,
    onboardingPolicy,
    session: {
      id: row.session_id,
      platform: row.session_platform || 'web',
      expiresAt: row.session_expires_at,
      lastSeenAt: row.session_last_seen_at,
      createdAt: row.session_created_at
    },
    userRow: row,
    user,
    rbac,
    roles: rbac.roles,
    permissions: rbac.permissions,
    permissionSet: rbac.permissionSet,
    isSuperAdmin: rbac.isSuperAdmin,
    maxPriority: rbac.maxPriority,
    hasAdminAccess: rbac.hasAdminAccess,
    hasMashaikhAccess: rbac.hasMashaikhAccess
  };
}

export async function requireAuth(request, env) {
  const ctx = await resolveAuthContext(request, env);
  if (!ctx.authenticated) {
    if (ctx.error === 'db_not_configured' || ctx.error === 'db_error') {
      return {
        ok: false,
        status: 503,
        error: ctx.error,
        response: jsonResponse({ ok: false, authenticated: false, error: ctx.error }, 503, request, env)
      };
    }
    if (ctx.suspended || ctx.error === 'account_suspended') {
      const suspendedReason = ctx.suspendedReason || '';
      return {
        ok: false,
        status: 403,
        error: 'account_suspended',
        suspendedReason,
        response: jsonResponse(
          { ok: false, authenticated: false, error: 'account_suspended', suspendedReason },
          403,
          request,
          env
        )
      };
    }
    return {
      ok: false,
      status: 401,
      error: 'unauthenticated',
      response: jsonResponse({ ok: false, authenticated: false, error: 'unauthenticated' }, 401, request, env)
    };
  }
  return { ok: true, ...ctx };
}

export async function requirePermission(request, env, resourceId, opts = {}) {
  const auth = await requireAuth(request, env);
  if (!auth.ok) {
    if (opts && opts.allowAdminSecret === true && auth.status === 401 && await isAdminSecretMatch(request, env)) {
      const allPerms = Array.from(ALL_RESOURCE_IDS).sort();
      const permissionSet = new Set(ALL_RESOURCE_IDS);
      const rbac = {
        roles: [],
        permissions: allPerms,
        permissionSet,
        isSuperAdmin: true,
        maxPriority: 10000,
        hasAdminAccess: true,
        hasMashaikhAccess: true
      };
      return {
        ok: true,
        authenticated: true,
        suspended: false,
        viaAdminSecret: true,
        authMethod: 'admin_secret',
        session: null,
        userRow: null,
        user: {
          id: 'system_admin_secret',
          email: 'system@al-ehsan.local',
          displayName: 'System Admin Secret',
          status: 'active',
          roles: [],
          permissions: allPerms,
          isSuperAdmin: true,
          hasAdminAccess: true,
          hasMashaikhAccess: true
        },
        rbac,
        ...rbac
      };
    }
    return auth;
  }

  if (!hasPermission(auth, resourceId)) {
    return {
      ok: false,
      status: 403,
      error: 'forbidden',
      requiredPermission: resourceId,
      response: jsonResponse(
        { ok: false, error: 'forbidden', requiredPermission: resourceId },
        403,
        request,
        env
      )
    };
  }
  return auth;
}

export async function createSessionForUser(db, userId, request, env, platform = 'web', ttlSec = SESSION_TTL_SEC) {
  const id = 'ses_' + randomHex(16);
  const token = randomBase64Url(32);
  const tokenHash = await sha256Hex(token);
  const nowMs = Date.now();
  const nowStr = toSqliteUtc(nowMs);
  const safeTtl = (typeof ttlSec === 'number' && Number.isFinite(ttlSec) && ttlSec > 60) ? Math.floor(ttlSec) : SESSION_TTL_SEC;
  const expiresAt = toSqliteUtc(nowMs + safeTtl * 1000);
  const safePlatform = platform === 'android' ? 'android' : 'web';
  const userAgent = sanitizeText(
    request && request.headers ? (request.headers.get('User-Agent') || '') : '',
    256
  );
  const ipHash = await getClientIpHash(request, env);

  await db
    .prepare(
      `INSERT INTO sessions (id, token_hash, user_id, platform, user_agent, ip_hash, expires_at, revoked_at, last_seen_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`
    )
    .bind(id, tokenHash, userId, safePlatform, userAgent, ipHash, expiresAt, nowStr, nowStr)
    .run();

  return {
    id,
    token,
    tokenHash,
    platform: safePlatform,
    expiresAt,
    createdAt: nowStr
  };
}

export async function revokeUserSessions(db, userId, exceptSessionId = null) {
  if (!db || !userId) return;
  const nowStr = toSqliteUtc();
  if (exceptSessionId) {
    await db
      .prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND id != ? AND revoked_at IS NULL')
      .bind(nowStr, userId, exceptSessionId)
      .run();
  } else {
    await db
      .prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
      .bind(nowStr, userId)
      .run();
  }
}

export async function upsertGoogleUser(db, env, claims) {
  const googleSub = sanitizeText(claims && claims.sub, 128);
  const email = sanitizeText(claims && claims.email, 160).toLowerCase();
  if (!googleSub || !isValidEmail(email)) {
    throw new Error('invalid_google_claims');
  }
  const displayName = sanitizeText((claims && claims.name) || email.split('@')[0], 120);
  const nowStr = toSqliteUtc();

  async function findExisting() {
    let row = await db
      .prepare('SELECT * FROM users WHERE google_sub = ? LIMIT 1')
      .bind(googleSub)
      .first();
    if (!row) {
      row = await db
        .prepare('SELECT * FROM users WHERE email = ? LIMIT 1')
        .bind(email)
        .first();
    }
    return row;
  }

  let existing = await findExisting();
  let userId;
  let isNewUser = false;

  if (!existing) {
    isNewUser = true;
    userId = 'usr_' + randomHex(12);
    try {
      await db
        .prepare(
          `INSERT INTO users (
             id, google_sub, email, email_verified, display_name,
             profile_completed, status, last_login_at, created_at, updated_at
           ) VALUES (?, ?, ?, 1, ?, 0, 'active', ?, ?, ?)`
        )
        .bind(userId, googleSub, email, displayName, nowStr, nowStr, nowStr)
        .run();
    } catch (err) {
      const msg = String(err && err.message || err || '');
      if (/unique/i.test(msg)) {
        existing = await findExisting();
        if (!existing) throw err;
        isNewUser = false;
        userId = existing.id;
      } else {
        throw err;
      }
    }
  }

  if (existing && !isNewUser) {
    userId = existing.id;
    const nextDisplayName = existing.display_name ? existing.display_name : displayName;
    if (existing.status !== 'suspended') {
      try {
        await db
          .prepare(
            `UPDATE users
             SET google_sub = ?,
                 email = ?,
                 email_verified = 1,
                 display_name = ?,
                 last_login_at = ?,
                 updated_at = ?
             WHERE id = ?`
          )
          .bind(googleSub, email, nextDisplayName, nowStr, nowStr, userId)
          .run();
      } catch (err) {
        const msg = String(err && err.message || err || '');
        if (/unique/i.test(msg)) {
          // Email collision with another row: update last_login_at without crashing
          await db
            .prepare('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?')
            .bind(nowStr, nowStr, userId)
            .run();
        } else {
          throw err;
        }
      }
    }
  }

  await db
    .prepare(
      `INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by, assigned_at)
       VALUES (?, 'member', 'system', ?)`
    )
    .bind(userId, nowStr)
    .run();

  const superAdminEmails = getSuperAdminEmails(env);
  if (superAdminEmails.has(email)) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by, assigned_at)
         VALUES (?, 'super_admin', 'system_bootstrap', ?)`
      )
      .bind(userId, nowStr)
      .run();
  }

  const userRow = await db
    .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
    .bind(userId)
    .first();

  const [rbac, onboardingPolicy] = await Promise.all([
    resolveUserRbac(db, userId),
    getOnboardingPolicy(db)
  ]);
  const user = serializeUser(userRow, rbac, { onboardingPolicy });

  return { userRow, rbac, user, onboardingPolicy, isNewUser };
}

export async function countActiveSuperAdmins(db) {
  if (!db) return 0;
  const row = await db
    .prepare(
      `SELECT COUNT(DISTINCT u.id) AS cnt
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r ON r.id = ur.role_id
       LEFT JOIN role_permissions rp ON rp.role_id = r.id AND rp.resource_id = 'AlEhsan::all'
       WHERE u.status = 'active'
         AND (r.resource_access = 'all' OR r.slug = 'super_admin' OR rp.resource_id IS NOT NULL)`
    )
    .first();
  return Number(row && row.cnt) || 0;
}

export async function writeAuditLog(db, entry = {}) {
  if (!db) return null;
  const id = 'aud_' + randomHex(12);
  const rawActorId = entry.actorUserId !== undefined ? entry.actorUserId : entry.actorId;
  const actorUserId = rawActorId ? String(rawActorId) : null;
  const actorEmail = sanitizeText(entry.actorEmail || '', 160).toLowerCase();
  const action = sanitizeText(entry.action || 'unknown', 100) || 'unknown';
  const targetType = sanitizeText(entry.targetType || '', 64);
  const targetId = sanitizeText(entry.targetId || '', 128);
  let detailsJson = '{}';
  try {
    const rawJson = typeof entry.detailsJson === 'string'
      ? entry.detailsJson
      : JSON.stringify(entry.details && typeof entry.details === 'object' ? entry.details : {});
    detailsJson = rawJson.length > 16384 ? rawJson.slice(0, 16384) : rawJson;
  } catch {
    detailsJson = '{}';
  }
  let ipHash = sanitizeText(entry.ipHash || '', 128);
  if (!ipHash && entry.request) {
    ipHash = await getClientIpHash(entry.request, entry.env);
  }
  const createdAt = toSqliteUtc();

  await db
    .prepare(
      `INSERT INTO audit_logs (
         id, actor_user_id, actor_email, action, target_type, target_id, details_json, ip_hash, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(id, actorUserId, actorEmail, action, targetType, targetId, detailsJson, ipHash, createdAt)
    .run();

  return id;
}
