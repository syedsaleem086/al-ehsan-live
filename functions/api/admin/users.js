import {
  ACL_ROOT_ID,
  expandPermissions,
  hasPermission,
  canActorManageTarget
} from '../../_lib/acl.js';
import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf,
  getClientIpHash,
  sanitizeText
} from '../../_lib/http.js';
import {
  getDb,
  getOnboardingPolicy,
  resolveUserRbac,
  resolveUsersRbacBatch,
  requireAuth,
  requirePermission,
  revokeUserSessions,
  writeAuditLog,
  serializeUser,
  toSqliteUtc
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, PATCH, DELETE, OPTIONS';
const POSTAL_CODE_RE = /^[A-Za-z0-9][A-Za-z0-9\s\-]{1,14}[A-Za-z0-9]$/;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

const OTHER_ACTIVE_SUPER_ADMIN_EXISTS_SQL = `EXISTS (
  SELECT 1
  FROM users u2
  JOIN user_roles ur2 ON ur2.user_id = u2.id
  JOIN roles r2 ON r2.id = ur2.role_id
  LEFT JOIN role_permissions rp2 ON rp2.role_id = r2.id AND rp2.resource_id = 'AlEhsan::all'
  WHERE u2.status = 'active'
    AND u2.id != ?
    AND (r2.resource_access = 'all' OR r2.slug = 'super_admin' OR rp2.resource_id IS NOT NULL)
)`;

function cleanStrictString(raw, minLen, maxLen, required) {
  if (raw === undefined || raw === null || raw === '') {
    return required ? { ok: false } : { ok: true, value: '' };
  }
  if (typeof raw !== 'string') return { ok: false };
  const stripped = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\u2014/g, '-')
    .trim();
  if (stripped.length > maxLen) return { ok: false };
  const cleaned = sanitizeText(stripped, maxLen);
  if (cleaned.length < minLen || cleaned.length > maxLen) return { ok: false };
  return { ok: true, value: cleaned };
}

function isTargetSuperAdmin(rbac) {
  if (!rbac) return false;
  if (rbac.isSuperAdmin === true) return true;
  if (Array.isArray(rbac.roles)) {
    return rbac.roles.some((r) => r && (r.slug === 'super_admin' || r.id === 'super_admin' || r.resourceAccess === 'all' || r === 'super_admin'));
  }
  return false;
}

function hasValidRequiredFields(fields) {
  return (
    fields.displayName.length >= 2 && fields.displayName.length <= 80 &&
    fields.addressLine1.length >= 3 && fields.addressLine1.length <= 160 &&
    fields.city.length >= 2 && fields.city.length <= 80 &&
    fields.state.length >= 2 && fields.state.length <= 80 &&
    fields.postalCode.length >= 3 && fields.postalCode.length <= 16 && POSTAL_CODE_RE.test(fields.postalCode) &&
    COUNTRY_CODE_RE.test(fields.countryCode)
  );
}

// Only return full residential/Gov-ID PII if the actor actually holds the matching view permissions
function formatPatchUserResponse(auth, userRow, rbac, onboardingPolicy = null) {
  if (hasPermission(auth, 'AlEhsan::users_view')) {
    return serializeUser(userRow, rbac, {
      includeGovId: hasPermission(auth, 'AlEhsan::users_gov_id_view'),
      onboardingPolicy
    });
  }
  const row = userRow || {};
  const r = rbac || { roles: [], permissions: [], isSuperAdmin: false };
  return {
    id: row.id || '',
    displayName: row.display_name || '',
    status: row.status || 'active',
    suspendedReason: row.suspended_reason || '',
    profileCompleted: Boolean(row.profile_completed),
    updatedAt: row.updated_at || null,
    roles: Array.isArray(r.roles) ? r.roles : [],
    permissions: Array.isArray(r.permissions) ? r.permissions : [],
    isSuperAdmin: Boolean(r.isSuperAdmin)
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

  const auth = await requirePermission(req, env, 'AlEhsan::users_view');
  if (!auth.ok) return auth.response;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  const canViewGovId = hasPermission(auth, 'AlEhsan::users_gov_id_view');
  const url = new URL(req.url);
  const q = sanitizeText(url.searchParams.get('q') || '', 120);
  const roleFilter = sanitizeText(url.searchParams.get('role') || '', 60);
  const statusFilter = (url.searchParams.get('status') || '').trim().toLowerCase();
  const govIdStatusFilter = canViewGovId ? (url.searchParams.get('govIdStatus') || '').trim().toLowerCase() : '';
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get('limit') || '25', 10) || 25));
  const offset = (page - 1) * limit;

  const safeStatus = (statusFilter === 'active' || statusFilter === 'suspended') ? statusFilter : '';
  const safeGovStatus = canViewGovId && (
    govIdStatusFilter === 'missing' ||
    govIdStatusFilter === 'pending_review' ||
    govIdStatusFilter === 'verified' ||
    govIdStatusFilter === 'rejected'
  ) ? govIdStatusFilter : '';
  const qLike = q ? ('%' + q.toLowerCase() + '%') : '';

  try {
    const listSql = canViewGovId
      ? `SELECT u.*,
                g.clarity_score AS gov_id_clarity_score,
                g.rejection_reason AS gov_id_rejection_reason,
                g.reviewed_at AS gov_id_reviewed_at,
                (g.back_data_base64 IS NOT NULL AND g.back_data_base64 != '') AS gov_id_has_back
         FROM users u
         LEFT JOIN user_gov_ids g ON g.user_id = u.id
         WHERE (? = '' OR u.status = ?)
           AND (? = '' OR u.gov_id_status = ?)
           AND (? = '' OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(u.display_name, '')) LIKE ? OR LOWER(COALESCE(u.city, '')) LIKE ? OR LOWER(COALESCE(u.country_name, '')) LIKE ?)
           AND (? = '' OR EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id AND (r.slug = ? OR r.id = ?)))
         ORDER BY u.created_at DESC LIMIT ? OFFSET ?`
      : `SELECT u.*
         FROM users u
         WHERE (? = '' OR u.status = ?)
           AND (? = '' OR u.gov_id_status = ?)
           AND (? = '' OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(u.display_name, '')) LIKE ? OR LOWER(COALESCE(u.city, '')) LIKE ? OR LOWER(COALESCE(u.country_name, '')) LIKE ?)
           AND (? = '' OR EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id AND (r.slug = ? OR r.id = ?)))
         ORDER BY u.created_at DESC LIMIT ? OFFSET ?`;

    const [countRow, listRes] = await Promise.all([
      db
        .prepare(
          `SELECT COUNT(*) AS total
           FROM users u
           WHERE (? = '' OR u.status = ?)
             AND (? = '' OR u.gov_id_status = ?)
             AND (? = '' OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(u.display_name, '')) LIKE ? OR LOWER(COALESCE(u.city, '')) LIKE ? OR LOWER(COALESCE(u.country_name, '')) LIKE ?)
             AND (? = '' OR EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id AND (r.slug = ? OR r.id = ?)))`
        )
        .bind(safeStatus, safeStatus, safeGovStatus, safeGovStatus, qLike, qLike, qLike, qLike, qLike, roleFilter, roleFilter, roleFilter)
        .first(),
      db
        .prepare(listSql)
        .bind(safeStatus, safeStatus, safeGovStatus, safeGovStatus, qLike, qLike, qLike, qLike, qLike, roleFilter, roleFilter, roleFilter, limit, offset)
        .all()
    ]);

    const total = Number(countRow && countRow.total) || 0;
    const rows = listRes && Array.isArray(listRes.results) ? listRes.results : [];

    // Batch-load roles + permissions in 2 queries total instead of 2N N+1 queries
    const [rbacMap, onboardingPolicy] = await Promise.all([
      resolveUsersRbacBatch(db, rows.map((r) => r.id)),
      getOnboardingPolicy(db)
    ]);

    const users = rows.map((row) => {
      const rbac = rbacMap.get(row.id);
      const serialized = serializeUser(row, rbac, { includeGovId: canViewGovId, onboardingPolicy });
      if (!canViewGovId) {
        return serialized;
      }
      const hasBack = Boolean(row.gov_id_has_back);
      return {
        ...serialized,
        govIdHasBack: hasBack,
        govIdBackImageUrl: hasBack && serialized.govIdUploaded
          ? ('/api/profile/gov-id/image/' + row.id + '?side=back&v=' + encodeURIComponent(row.gov_id_updated_at || '1'))
          : null,
        govIdRejectionReason: row.gov_id_rejection_reason || '',
        govIdClarityScore: Number(row.gov_id_clarity_score) || 0,
        govIdReviewedAt: row.gov_id_reviewed_at || null
      };
    });

    return jsonResponse(
      { ok: true, users, total, page, limit },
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

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
  }

  const parsed = await readJsonBody(req, 32 * 1024);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const targetId = typeof body.userId === 'string'
    ? body.userId.trim()
    : (typeof body.id === 'string' ? body.id.trim() : '');
  const action = typeof body.action === 'string' ? body.action.trim() : '';

  if (!targetId || targetId.length > 128) {
    return jsonResponse({ ok: false, error: 'missing_user_id' }, 400, req, env, cors);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const targetUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first();
    if (!targetUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, cors);
    }

    const targetRbac = await resolveUserRbac(db, targetId);
    const isSelf = Boolean(auth.user && auth.user.id === targetId);
    const ipHash = await getClientIpHash(req, env);
    const nowStr = toSqliteUtc();

    if (action === 'assign_roles') {
      if (!hasPermission(auth, 'AlEhsan::rbac_users_assign')) {
        return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, cors);
      }

      if (!auth.isSuperAdmin && (isSelf || !canActorManageTarget(auth, targetRbac))) {
        return jsonResponse(
          { ok: false, error: 'cannot_manage_target_user', message: 'You cannot change roles for this user.' },
          403,
          req,
          env,
          cors
        );
      }

      if (!Array.isArray(body.roleIds) || body.roleIds.length === 0 || body.roleIds.length > 20) {
        return jsonResponse(
          { ok: false, error: 'invalid_role_ids', message: 'At least one valid role ID is required.' },
          400,
          req,
          env,
          cors
        );
      }

      const requestedIds = [];
      const seen = new Set();
      for (let i = 0; i < body.roleIds.length; i++) {
        const raw = body.roleIds[i];
        if (typeof raw !== 'string' || !raw.trim() || raw.trim().length > 80) {
          return jsonResponse({ ok: false, error: 'invalid_role_ids' }, 400, req, env, cors);
        }
        const cleaned = raw.trim();
        if (!seen.has(cleaned)) {
          seen.add(cleaned);
          requestedIds.push(cleaned);
        }
      }

      const requestedIdsJson = JSON.stringify(requestedIds);
      const [rolesRes, rpRes] = await Promise.all([
        db
          .prepare('SELECT * FROM roles WHERE id IN (SELECT value FROM json_each(?))')
          .bind(requestedIdsJson)
          .all(),
        db
          .prepare('SELECT role_id, resource_id FROM role_permissions WHERE role_id IN (SELECT value FROM json_each(?))')
          .bind(requestedIdsJson)
          .all()
      ]);

      const foundRoles = rolesRes && Array.isArray(rolesRes.results) ? rolesRes.results : [];
      if (foundRoles.length !== requestedIds.length) {
        return jsonResponse(
          { ok: false, error: 'invalid_role_ids', message: 'One or more requested roles do not exist.' },
          400,
          req,
          env,
          cors
        );
      }

      const rpMap = new Map();
      const rpRows = rpRes && Array.isArray(rpRes.results) ? rpRes.results : [];
      for (let i = 0; i < rpRows.length; i++) {
        if (!rpMap.has(rpRows[i].role_id)) rpMap.set(rpRows[i].role_id, []);
        rpMap.get(rpRows[i].role_id).push(rpRows[i].resource_id);
      }

      if (!auth.isSuperAdmin) {
        const actorPerms = auth.permissionSet instanceof Set ? auth.permissionSet : new Set(auth.permissions || []);
        const actorMaxPriority = Number(auth.maxPriority) || 0;

        for (let i = 0; i < foundRoles.length; i++) {
          const role = foundRoles[i];
          const rolePerms = rpMap.get(role.id) || [];
          const roleIsFull = role.resource_access === 'all' || role.slug === 'super_admin' || rolePerms.includes(ACL_ROOT_ID);
          if (roleIsFull || (Number(role.priority) || 0) >= actorMaxPriority) {
            return jsonResponse(
              { ok: false, error: 'privilege_escalation_denied', message: 'Cannot assign a role with equal or higher privileges.' },
              403,
              req,
              env,
              cors
            );
          }
          const expanded = expandPermissions(role.resource_access, rolePerms);
          for (const permId of expanded) {
            if (!actorPerms.has(permId)) {
              return jsonResponse(
                { ok: false, error: 'privilege_escalation_denied', message: 'Cannot assign a role containing permissions you do not hold.' },
                403,
                req,
                env,
                cors
              );
            }
          }
        }
      }

      const targetHadSuper = isTargetSuperAdmin(targetRbac);
      const nextHasSuper = foundRoles.some((r) => {
        const perms = rpMap.get(r.id) || [];
        return r.slug === 'super_admin' || r.id === 'super_admin' || r.resource_access === 'all' || perms.includes(ACL_ROOT_ID);
      });
      const assignedBy = auth.user ? auth.user.id : 'admin';

      // Atomic Last Super Admin Guard inside db.batch prevents concurrent TOCTOU admin lockout
      if (targetHadSuper && !nextHasSuper && targetUser.status === 'active') {
        const guardedStmts = [
          db.prepare(`DELETE FROM user_roles WHERE user_id = ? AND ${OTHER_ACTIVE_SUPER_ADMIN_EXISTS_SQL}`)
            .bind(targetId, targetId)
        ];
        for (let i = 0; i < requestedIds.length; i++) {
          guardedStmts.push(
            db.prepare(
              `INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by, assigned_at)
               SELECT ?, ?, ?, ? WHERE ${OTHER_ACTIVE_SUPER_ADMIN_EXISTS_SQL}`
            ).bind(targetId, requestedIds[i], assignedBy, nowStr, targetId)
          );
        }
        const batchResults = await db.batch(guardedStmts);
        const delChanges = batchResults && batchResults[0] && batchResults[0].meta ? Number(batchResults[0].meta.changes) : 0;
        if (delChanges === 0) {
          return jsonResponse(
            { ok: false, error: 'last_super_admin_protected', message: 'Cannot remove Super Admin from the last active Super Admin.' },
            409,
            req,
            env,
            cors
          );
        }
      } else {
        const stmts = [
          db.prepare('DELETE FROM user_roles WHERE user_id = ?').bind(targetId)
        ];
        for (let i = 0; i < requestedIds.length; i++) {
          stmts.push(
            db.prepare('INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by, assigned_at) VALUES (?, ?, ?, ?)')
              .bind(targetId, requestedIds[i], assignedBy, nowStr)
          );
        }
        await db.batch(stmts);
      }

      const [freshRbac, policy] = await Promise.all([
        resolveUserRbac(db, targetId),
        getOnboardingPolicy(db)
      ]);
      const needSelfie = policy.requireSelfie && !freshRbac.isSuperAdmin ? 1 : 0;
      const needGovId = policy.requireGovId && !freshRbac.isSuperAdmin ? 1 : 0;

      await db.prepare(
        `UPDATE users
         SET profile_completed = CASE
           WHEN (? = 0 OR avatar_verified = 1)
             AND (? = 0 OR (gov_id_uploaded = 1 AND gov_id_status != 'rejected'))
             AND length(trim(display_name)) BETWEEN 2 AND 80
             AND length(trim(address_line1)) BETWEEN 3 AND 160
             AND length(trim(city)) BETWEEN 2 AND 80
             AND length(trim(state)) BETWEEN 2 AND 80
             AND length(trim(postal_code)) BETWEEN 3 AND 16
             AND length(trim(country_code)) = 2
           THEN 1 ELSE 0 END,
           updated_at = ?
         WHERE id = ?`
      ).bind(needSelfie, needGovId, nowStr, targetId).run();

      const previousRoleSlugs = Array.isArray(targetRbac && targetRbac.roles)
        ? targetRbac.roles.map((r) => (typeof r === 'string' ? r : r.slug || r.id))
        : [];

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'rbac.user_roles_update',
        targetType: 'user',
        targetId,
        details: {
          targetEmail: targetUser.email,
          beforeRoles: previousRoleSlugs,
          afterRoles: foundRoles.map((r) => r.slug)
        },
        ipHash
      });

      const freshUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first();
      return jsonResponse(
        { ok: true, user: formatPatchUserResponse(auth, freshUser, freshRbac, policy) },
        200,
        req,
        env,
        cors
      );
    }

    if (action === 'suspend' || action === 'unsuspend') {
      if (!hasPermission(auth, 'AlEhsan::users_suspend')) {
        return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, cors);
      }

      if (action === 'suspend' && isSelf) {
        return jsonResponse(
          { ok: false, error: 'cannot_suspend_self', message: 'You cannot suspend your own account.' },
          400,
          req,
          env,
          cors
        );
      }

      if (!auth.isSuperAdmin && !canActorManageTarget(auth, targetRbac)) {
        return jsonResponse(
          { ok: false, error: 'cannot_manage_target_user', message: 'You cannot change status for this user.' },
          403,
          req,
          env,
          cors
        );
      }

      if (action === 'suspend') {
        const reasonRes = cleanStrictString(body.reason !== undefined ? body.reason : body.suspendedReason, 0, 240, false);
        if (!reasonRes.ok) {
          return jsonResponse({ ok: false, error: 'invalid_reason' }, 400, req, env, cors);
        }
        const reason = reasonRes.value || 'Suspended by administrator';

        // Atomic Last Super Admin Guard inside SQL UPDATE prevents TOCTOU lockout
        const updRes = await db.prepare(
          `UPDATE users
           SET status = 'suspended', suspended_reason = ?, updated_at = ?
           WHERE id = ?
             AND (
               NOT EXISTS (
                 SELECT 1 FROM user_roles ur
                 JOIN roles r ON r.id = ur.role_id
                 LEFT JOIN role_permissions rp ON rp.role_id = r.id AND rp.resource_id = 'AlEhsan::all'
                 WHERE ur.user_id = users.id
                   AND (r.resource_access = 'all' OR r.slug = 'super_admin' OR rp.resource_id IS NOT NULL)
               )
               OR ${OTHER_ACTIVE_SUPER_ADMIN_EXISTS_SQL}
             )`
        ).bind(reason, nowStr, targetId, targetId).run();

        if (!updRes || !updRes.meta || Number(updRes.meta.changes) === 0) {
          return jsonResponse(
            { ok: false, error: 'last_super_admin_protected', message: 'Cannot suspend the last active Super Admin.' },
            409,
            req,
            env,
            cors
          );
        }

        await revokeUserSessions(db, targetId);

        await writeAuditLog(db, {
          actorUserId: auth.user ? auth.user.id : null,
          actorEmail: auth.user ? auth.user.email : '',
          action: 'user.suspend',
          targetType: 'user',
          targetId,
          details: { targetEmail: targetUser.email, reason },
          ipHash
        });
      } else {
        await db.prepare(
          "UPDATE users SET status = 'active', suspended_reason = '', updated_at = ? WHERE id = ?"
        ).bind(nowStr, targetId).run();

        await writeAuditLog(db, {
          actorUserId: auth.user ? auth.user.id : null,
          actorEmail: auth.user ? auth.user.email : '',
          action: 'user.unsuspend',
          targetType: 'user',
          targetId,
          details: { targetEmail: targetUser.email },
          ipHash
        });
      }

      const freshUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first();
      const freshRbac = await resolveUserRbac(db, targetId);
      return jsonResponse(
        { ok: true, user: formatPatchUserResponse(auth, freshUser, freshRbac) },
        200,
        req,
        env,
        cors
      );
    }

    if (action === 'edit_profile') {
      if (!hasPermission(auth, 'AlEhsan::users_edit')) {
        return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, cors);
      }

      if (!isSelf && !auth.isSuperAdmin && !canActorManageTarget(auth, targetRbac)) {
        return jsonResponse(
          { ok: false, error: 'cannot_manage_target_user', message: 'You cannot edit this user profile.' },
          403,
          req,
          env,
          cors
        );
      }

      const fields = {
        displayName: String(targetUser.display_name || ''),
        addressLine1: String(targetUser.address_line1 || ''),
        addressLine2: String(targetUser.address_line2 || ''),
        city: String(targetUser.city || ''),
        state: String(targetUser.state || ''),
        postalCode: String(targetUser.postal_code || ''),
        countryCode: String(targetUser.country_code || '').toUpperCase(),
        countryName: String(targetUser.country_name || ''),
        phone: String(targetUser.phone || '')
      };

      const changedFields = [];

      if (body.displayName !== undefined) {
        const res = cleanStrictString(body.displayName, 2, 80, true);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_display_name' }, 400, req, env, cors);
        fields.displayName = res.value;
        changedFields.push('displayName');
      }
      if (body.addressLine1 !== undefined) {
        const isBlank = body.addressLine1 === '' || body.addressLine1 === null;
        const res = isBlank ? { ok: true, value: '' } : cleanStrictString(body.addressLine1, 3, 160, true);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_address_line1' }, 400, req, env, cors);
        fields.addressLine1 = res.value;
        changedFields.push('addressLine1');
      }
      if (body.addressLine2 !== undefined) {
        const res = cleanStrictString(body.addressLine2, 0, 160, false);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_address_line2' }, 400, req, env, cors);
        fields.addressLine2 = res.value;
        changedFields.push('addressLine2');
      }
      if (body.city !== undefined) {
        const isBlank = body.city === '' || body.city === null;
        const res = isBlank ? { ok: true, value: '' } : cleanStrictString(body.city, 2, 80, true);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_city' }, 400, req, env, cors);
        fields.city = res.value;
        changedFields.push('city');
      }
      if (body.state !== undefined) {
        const isBlank = body.state === '' || body.state === null;
        const res = isBlank ? { ok: true, value: '' } : cleanStrictString(body.state, 2, 80, true);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_state' }, 400, req, env, cors);
        fields.state = res.value;
        changedFields.push('state');
      }
      if (body.postalCode !== undefined) {
        const isBlank = body.postalCode === '' || body.postalCode === null;
        if (isBlank) {
          fields.postalCode = '';
        } else {
          const res = cleanStrictString(body.postalCode, 3, 16, true);
          if (!res.ok || !POSTAL_CODE_RE.test(res.value)) {
            return jsonResponse({ ok: false, error: 'invalid_postal_code' }, 400, req, env, cors);
          }
          fields.postalCode = res.value;
        }
        changedFields.push('postalCode');
      }
      if (body.countryCode !== undefined) {
        const isBlank = body.countryCode === '' || body.countryCode === null;
        if (isBlank) {
          fields.countryCode = '';
        } else {
          const cc = typeof body.countryCode === 'string' ? body.countryCode.trim().toUpperCase() : '';
          if (!COUNTRY_CODE_RE.test(cc)) {
            return jsonResponse({ ok: false, error: 'invalid_country_code' }, 400, req, env, cors);
          }
          fields.countryCode = cc;
        }
        changedFields.push('countryCode');
      }
      if (body.countryName !== undefined) {
        const isBlank = body.countryName === '' || body.countryName === null;
        const res = isBlank ? { ok: true, value: '' } : cleanStrictString(body.countryName, 2, 80, true);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_country_name' }, 400, req, env, cors);
        fields.countryName = res.value;
        changedFields.push('countryName');
      }
      if (body.phone !== undefined) {
        const res = cleanStrictString(body.phone, 0, 20, false);
        if (!res.ok || (res.value && !PHONE_RE.test(res.value))) {
          return jsonResponse({ ok: false, error: 'invalid_phone' }, 400, req, env, cors);
        }
        fields.phone = res.value;
        changedFields.push('phone');
      }

      const clearSelfie = body.clearSelfie === true;
      const fieldsValid = hasValidRequiredFields(fields) ? 1 : 0;
      const policy = await getOnboardingPolicy(db);
      const targetIsSuper = isTargetSuperAdmin(targetRbac);
      const needSelfie = policy.requireSelfie && !targetIsSuper ? 1 : 0;
      const needGovId = policy.requireGovId && !targetIsSuper ? 1 : 0;

      // Atomic batch for clearSelfie + SQL-computed profile_completed (never overwrite concurrent selfie/gov_id state)
      if (clearSelfie) {
        changedFields.push('clearSelfie');
        await db.batch([
          db.prepare('DELETE FROM user_avatars WHERE user_id = ?').bind(targetId),
          db.prepare(
            `UPDATE users
             SET display_name = ?, address_line1 = ?, address_line2 = ?, city = ?, state = ?,
                 postal_code = ?, country_code = ?, country_name = ?, phone = ?,
                 avatar_verified = 0, avatar_updated_at = NULL, avatar_meta_json = NULL,
                 profile_completed = CASE
                   WHEN ? = 0
                     AND (? = 0 OR (gov_id_uploaded = 1 AND gov_id_status != 'rejected'))
                     AND ? = 1
                   THEN 1 ELSE 0 END,
                 updated_at = ?
             WHERE id = ?`
          ).bind(
            fields.displayName,
            fields.addressLine1,
            fields.addressLine2,
            fields.city,
            fields.state,
            fields.postalCode,
            fields.countryCode,
            fields.countryName,
            fields.phone,
            needSelfie,
            needGovId,
            fieldsValid,
            nowStr,
            targetId
          )
        ]);
      } else {
        await db.prepare(
          `UPDATE users
           SET display_name = ?, address_line1 = ?, address_line2 = ?, city = ?, state = ?,
               postal_code = ?, country_code = ?, country_name = ?, phone = ?,
               profile_completed = CASE
                 WHEN (? = 0 OR avatar_verified = 1)
                   AND (? = 0 OR (gov_id_uploaded = 1 AND gov_id_status != 'rejected'))
                   AND ? = 1
                 THEN 1 ELSE 0 END,
               updated_at = ?
           WHERE id = ?`
        ).bind(
          fields.displayName,
          fields.addressLine1,
          fields.addressLine2,
          fields.city,
          fields.state,
          fields.postalCode,
          fields.countryCode,
          fields.countryName,
          fields.phone,
          needSelfie,
          needGovId,
          fieldsValid,
          nowStr,
          targetId
        ).run();
      }

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'user.admin_edit',
        targetType: 'user',
        targetId,
        details: {
          targetEmail: targetUser.email,
          changedFields,
          clearSelfie
        },
        ipHash
      });

      const freshUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first();
      const freshRbac = await resolveUserRbac(db, targetId);
      return jsonResponse(
        { ok: true, user: formatPatchUserResponse(auth, freshUser, freshRbac, policy) },
        200,
        req,
        env,
        cors
      );
    }

    if (action === 'review_gov_id') {
      if (!hasPermission(auth, 'AlEhsan::users_edit') || !hasPermission(auth, 'AlEhsan::users_gov_id_view')) {
        return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, cors);
      }

      if (!auth.isSuperAdmin && (isSelf || !canActorManageTarget(auth, targetRbac))) {
        return jsonResponse(
          { ok: false, error: 'cannot_manage_target_user', message: 'You cannot review Government ID for this user.' },
          403,
          req,
          env,
          cors
        );
      }

      const decision = typeof body.decision === 'string' ? body.decision.trim().toLowerCase() : '';
      if (decision !== 'verified' && decision !== 'rejected') {
        return jsonResponse(
          { ok: false, error: 'invalid_decision', message: 'Decision must be verified or rejected.' },
          400,
          req,
          env,
          cors
        );
      }

      const reasonRes = cleanStrictString(
        body.reason !== undefined ? body.reason : body.rejectionReason,
        0,
        240,
        false
      );
      if (!reasonRes.ok) {
        return jsonResponse({ ok: false, error: 'invalid_reason' }, 400, req, env, cors);
      }
      const rejectionReason = decision === 'rejected'
        ? (reasonRes.value || 'Government ID was rejected. Please upload a clearer Government ID.')
        : '';

      const govIdRow = await db
        .prepare('SELECT user_id, id_type, id_last4, verification_status FROM user_gov_ids WHERE user_id = ? LIMIT 1')
        .bind(targetId)
        .first();
      if (!govIdRow) {
        return jsonResponse(
          { ok: false, error: 'gov_id_not_found', message: 'User has not uploaded a Government ID.' },
          404,
          req,
          env,
          cors
        );
      }

      const reviewerId = auth.user ? auth.user.id : 'admin';
      const policy = await getOnboardingPolicy(db);
      const targetIsSuper = isTargetSuperAdmin(targetRbac);
      const needSelfie = policy.requireSelfie && !targetIsSuper ? 1 : 0;
      const needGovId = policy.requireGovId && !targetIsSuper ? 1 : 0;

      await db.batch([
        db.prepare(
          `UPDATE user_gov_ids
           SET verification_status = ?,
               rejection_reason = ?,
               reviewed_by = ?,
               reviewed_at = ?,
               updated_at = ?
           WHERE user_id = ?`
        ).bind(decision, rejectionReason, reviewerId, nowStr, nowStr, targetId),
        db.prepare(
          `UPDATE users
           SET gov_id_status = ?,
               profile_completed = CASE
                 WHEN (? = 0 OR ? = 'verified')
                   AND (? = 0 OR avatar_verified = 1)
                   AND length(trim(display_name)) BETWEEN 2 AND 80
                   AND length(trim(address_line1)) BETWEEN 3 AND 160
                   AND length(trim(city)) BETWEEN 2 AND 80
                   AND length(trim(state)) BETWEEN 2 AND 80
                   AND length(trim(postal_code)) BETWEEN 3 AND 16
                   AND length(trim(country_code)) = 2
                 THEN 1 ELSE 0 END,
               updated_at = ?
           WHERE id = ?`
        ).bind(decision, needGovId, decision, needSelfie, nowStr, targetId)
      ]);

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: decision === 'verified' ? 'gov_id.verified' : 'gov_id.rejected',
        targetType: 'user_gov_id',
        targetId,
        details: {
          targetEmail: targetUser.email,
          decision,
          idType: govIdRow.id_type || '',
          idLast4: govIdRow.id_last4 || '',
          previousStatus: govIdRow.verification_status || '',
          rejectionReason
        },
        ipHash
      });

      const freshUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first();
      const freshRbac = await resolveUserRbac(db, targetId);
      return jsonResponse(
        { ok: true, user: formatPatchUserResponse(auth, freshUser, freshRbac, policy) },
        200,
        req,
        env,
        cors
      );
    }

    return jsonResponse({ ok: false, error: 'invalid_action' }, 400, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}

export async function onRequestDelete(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requirePermission(req, env, 'AlEhsan::users_delete');
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
  }

  const url = new URL(req.url);
  let targetId = (url.searchParams.get('id') || url.searchParams.get('userId') || '').trim();
  if (!targetId) {
    const parsed = await readJsonBody(req, 4096);
    if (parsed.ok) {
      targetId = typeof parsed.data.id === 'string'
        ? parsed.data.id.trim()
        : (typeof parsed.data.userId === 'string' ? parsed.data.userId.trim() : '');
    }
  }
  if (!targetId || targetId.length > 128) {
    return jsonResponse({ ok: false, error: 'missing_user_id' }, 400, req, env, cors);
  }

  if (auth.user && auth.user.id === targetId) {
    return jsonResponse(
      { ok: false, error: 'use_profile_self_delete', message: 'Use DELETE /api/profile to delete your own account.' },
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
    const targetUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first();
    if (!targetUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, cors);
    }

    const targetRbac = await resolveUserRbac(db, targetId);
    if (!auth.isSuperAdmin && !canActorManageTarget(auth, targetRbac)) {
      return jsonResponse(
        { ok: false, error: 'cannot_manage_target_user', message: 'You cannot delete this user.' },
        403,
        req,
        env,
        cors
      );
    }

    // Atomic Last Super Admin Guard inside SQL DELETE prevents TOCTOU total admin lockout
    const delRes = await db.prepare(
      `DELETE FROM users
       WHERE id = ?
         AND (
           NOT EXISTS (
             SELECT 1 FROM user_roles ur
             JOIN roles r ON r.id = ur.role_id
             LEFT JOIN role_permissions rp ON rp.role_id = r.id AND rp.resource_id = 'AlEhsan::all'
             WHERE ur.user_id = users.id
               AND (r.resource_access = 'all' OR r.slug = 'super_admin' OR rp.resource_id IS NOT NULL)
           )
           OR ${OTHER_ACTIVE_SUPER_ADMIN_EXISTS_SQL}
         )`
    ).bind(targetId, targetId).run();

    if (!delRes || !delRes.meta || Number(delRes.meta.changes) === 0) {
      const stillThere = await db.prepare('SELECT id FROM users WHERE id = ?').bind(targetId).first();
      if (stillThere) {
        return jsonResponse(
          { ok: false, error: 'last_super_admin_protected', message: 'Cannot delete the last active Super Admin.' },
          409,
          req,
          env,
          cors
        );
      }
    }

    await revokeUserSessions(db, targetId);

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'user.admin_delete',
      targetType: 'user',
      targetId,
      details: { deletedEmail: targetUser.email },
      ipHash: await getClientIpHash(req, env)
    });

    return jsonResponse(
      { ok: true, deletedId: targetId },
      200,
      req,
      env,
      cors
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
