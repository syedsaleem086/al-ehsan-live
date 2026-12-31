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

const LAST_SEEN_THROTTLE_MS = 5 * 60 * 1000;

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
    profileCompleted: Boolean(row.profile_completed),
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
  try {
    rbac = await resolveUserRbac(db, row.id);
  } catch {
    return {
      authenticated: false,
      suspended: false,
      error: 'db_error',
      dbAvailable: false
    };
  }
  const user = serializeUser(row, rbac);

  return {
    authenticated: true,
    suspended: false,
    authMethod,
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

  const rbac = await resolveUserRbac(db, userId);
  const user = serializeUser(userRow, rbac);

  return { userRow, rbac, user, isNewUser };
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
