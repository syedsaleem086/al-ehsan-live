import {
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
  resolveUserRbac,
  requireAuth,
  requirePermission,
  revokeUserSessions,
  countActiveSuperAdmins,
  writeAuditLog,
  serializeUser,
  toSqliteUtc
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, PATCH, DELETE, OPTIONS';
const POSTAL_CODE_RE = /^[A-Za-z0-9][A-Za-z0-9\s\-]{1,14}[A-Za-z0-9]$/;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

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
    return rbac.roles.some((r) => r && (r.slug === 'super_admin' || r.id === 'super_admin' || r === 'super_admin'));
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

function hasValidRequiredFieldsFromRow(userRow) {
  if (!userRow) return false;
  return hasValidRequiredFields({
    displayName: String(userRow.display_name || '').trim(),
    addressLine1: String(userRow.address_line1 || '').trim(),
    city: String(userRow.city || '').trim(),
    state: String(userRow.state || '').trim(),
    postalCode: String(userRow.postal_code || '').trim(),
    countryCode: String(userRow.country_code || '').trim().toUpperCase()
  });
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

  const auth = await requirePermission(req, env, 'AlEhsan::users_view');
  if (!auth.ok) return auth.response;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const url = new URL(req.url);
  const q = sanitizeText(url.searchParams.get('q') || '', 120);
  const roleFilter = sanitizeText(url.searchParams.get('role') || '', 60);
  const statusFilter = (url.searchParams.get('status') || '').trim().toLowerCase();
  const govIdStatusFilter = (url.searchParams.get('govIdStatus') || '').trim().toLowerCase();
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get('limit') || '25', 10) || 25));
  const offset = (page - 1) * limit;

  const safeStatus = (statusFilter === 'active' || statusFilter === 'suspended') ? statusFilter : '';
  const safeGovStatus = (
    govIdStatusFilter === 'missing' ||
    govIdStatusFilter === 'pending_review' ||
    govIdStatusFilter === 'verified' ||
    govIdStatusFilter === 'rejected'
  ) ? govIdStatusFilter : '';
  const qLike = q ? ('%' + q.toLowerCase() + '%') : '';

  try {
    const countRow = await db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM users u
         WHERE (? = '' OR u.status = ?)
           AND (? = '' OR u.gov_id_status = ?)
           AND (? = '' OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(u.display_name, '')) LIKE ? OR LOWER(COALESCE(u.city, '')) LIKE ? OR LOWER(COALESCE(u.country_name, '')) LIKE ?)
           AND (? = '' OR EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id AND (r.slug = ? OR r.id = ?)))`
      )
      .bind(safeStatus, safeStatus, safeGovStatus, safeGovStatus, qLike, qLike, qLike, qLike, qLike, roleFilter, roleFilter, roleFilter)
      .first();
    const total = Number(countRow && countRow.total) || 0;

    const listRes = await db
      .prepare(
        `SELECT u.*,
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
      )
      .bind(safeStatus, safeStatus, safeGovStatus, safeGovStatus, qLike, qLike, qLike, qLike, qLike, roleFilter, roleFilter, roleFilter, limit, offset)
      .all();

    const rows = listRes && Array.isArray(listRes.results) ? listRes.results : [];
    const users = await Promise.all(
      rows.map(async (row) => {
        const rbac = await resolveUserRbac(db, row.id);
        const serialized = serializeUser(row, rbac);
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
      })
    );

    return jsonResponse(
      { ok: true, users, total, page, limit },
      200,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}

export async function onRequestPatch(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const parsed = await readJsonBody(req, 32 * 1024);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const body = parsed.data;

  const targetId = typeof body.userId === 'string'
    ? body.userId.trim()
    : (typeof body.id === 'string' ? body.id.trim() : '');
  const action = typeof body.action === 'string' ? body.action.trim() : '';

  if (!targetId || targetId.length > 128) {
    return jsonResponse({ ok: false, error: 'missing_user_id' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  try {
    const targetUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first();
    if (!targetUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    const targetRbac = await resolveUserRbac(db, targetId);
    const isSelf = auth.user && auth.user.id === targetId;
    const ipHash = await getClientIpHash(req, env);
    const nowStr = toSqliteUtc();

    if (action === 'assign_roles') {
      if (!hasPermission(auth, 'AlEhsan::rbac_users_assign')) {
        return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }

      if (!auth.isSuperAdmin && (isSelf || !canActorManageTarget(auth, targetRbac))) {
        return jsonResponse(
          { ok: false, error: 'cannot_manage_target_user', message: 'You cannot change roles for this user.' },
          403,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }

      if (!Array.isArray(body.roleIds) || body.roleIds.length === 0 || body.roleIds.length > 20) {
        return jsonResponse(
          { ok: false, error: 'invalid_role_ids', message: 'At least one valid role ID is required.' },
          400,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }

      const requestedIds = [];
      const seen = new Set();
      for (let i = 0; i < body.roleIds.length; i++) {
        const raw = body.roleIds[i];
        if (typeof raw !== 'string' || !raw.trim() || raw.trim().length > 80) {
          return jsonResponse({ ok: false, error: 'invalid_role_ids' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
        }
        const cleaned = raw.trim();
        if (!seen.has(cleaned)) {
          seen.add(cleaned);
          requestedIds.push(cleaned);
        }
      }

      const requestedIdsJson = JSON.stringify(requestedIds);
      const rolesRes = await db
        .prepare('SELECT * FROM roles WHERE id IN (SELECT value FROM json_each(?))')
        .bind(requestedIdsJson)
        .all();
      const foundRoles = rolesRes && Array.isArray(rolesRes.results) ? rolesRes.results : [];
      if (foundRoles.length !== requestedIds.length) {
        return jsonResponse(
          { ok: false, error: 'invalid_role_ids', message: 'One or more requested roles do not exist.' },
          400,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }

      if (!auth.isSuperAdmin) {
        const actorPerms = auth.permissionSet instanceof Set ? auth.permissionSet : new Set(auth.permissions || []);
        const actorMaxPriority = Number(auth.maxPriority) || 0;
        const rpRes = await db
          .prepare('SELECT role_id, resource_id FROM role_permissions WHERE role_id IN (SELECT value FROM json_each(?))')
          .bind(requestedIdsJson)
          .all();
        const rpMap = new Map();
        const rpRows = rpRes && Array.isArray(rpRes.results) ? rpRes.results : [];
        for (let i = 0; i < rpRows.length; i++) {
          if (!rpMap.has(rpRows[i].role_id)) rpMap.set(rpRows[i].role_id, []);
          rpMap.get(rpRows[i].role_id).push(rpRows[i].resource_id);
        }

        for (let i = 0; i < foundRoles.length; i++) {
          const role = foundRoles[i];
          if (role.resource_access === 'all' || (Number(role.priority) || 0) >= actorMaxPriority) {
            return jsonResponse(
              { ok: false, error: 'privilege_escalation_denied', message: 'Cannot assign a role with equal or higher privileges.' },
              403,
              req,
              env,
              getCorsHeaders(req, env, ALLOW_METHODS)
            );
          }
          const expanded = expandPermissions(role.resource_access, rpMap.get(role.id) || []);
          for (const permId of expanded) {
            if (!actorPerms.has(permId)) {
              return jsonResponse(
                { ok: false, error: 'privilege_escalation_denied', message: 'Cannot assign a role containing permissions you do not hold.' },
                403,
                req,
                env,
                getCorsHeaders(req, env, ALLOW_METHODS)
              );
            }
          }
        }
      }

      // Last Super Admin Guard
      const targetHadSuper = isTargetSuperAdmin(targetRbac);
      const nextHasSuper = foundRoles.some((r) => r.slug === 'super_admin' || r.id === 'super_admin' || r.resource_access === 'all');
      if (targetHadSuper && !nextHasSuper && targetUser.status === 'active') {
        const activeSuperAdmins = await countActiveSuperAdmins(db);
        if (activeSuperAdmins <= 1) {
          return jsonResponse(
            { ok: false, error: 'last_super_admin_protected', message: 'Cannot remove Super Admin from the last active Super Admin.' },
            409,
            req,
            env,
            getCorsHeaders(req, env, ALLOW_METHODS)
          );
        }
      }

      const assignedBy = auth.user ? auth.user.id : 'admin';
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
      const freshRbac = await resolveUserRbac(db, targetId);
      return jsonResponse(
        { ok: true, user: serializeUser(freshUser, freshRbac) },
        200,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    if (action === 'suspend' || action === 'unsuspend') {
      if (!hasPermission(auth, 'AlEhsan::users_suspend')) {
        return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }

      if (action === 'suspend' && isSelf) {
        return jsonResponse(
          { ok: false, error: 'cannot_suspend_self', message: 'You cannot suspend your own account.' },
          400,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }

      if (!auth.isSuperAdmin && !canActorManageTarget(auth, targetRbac)) {
        return jsonResponse(
          { ok: false, error: 'cannot_manage_target_user', message: 'You cannot change status for this user.' },
          403,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }

      if (action === 'suspend') {
        if (isTargetSuperAdmin(targetRbac) && targetUser.status === 'active') {
          const activeSuperAdmins = await countActiveSuperAdmins(db);
          if (activeSuperAdmins <= 1) {
            return jsonResponse(
              { ok: false, error: 'last_super_admin_protected', message: 'Cannot suspend the last active Super Admin.' },
              409,
              req,
              env,
              getCorsHeaders(req, env, ALLOW_METHODS)
            );
          }
        }

        const reasonRes = cleanStrictString(body.reason !== undefined ? body.reason : body.suspendedReason, 0, 240, false);
        if (!reasonRes.ok) {
          return jsonResponse({ ok: false, error: 'invalid_reason' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
        }
        const reason = reasonRes.value || 'Suspended by administrator';

        await db.prepare(
          "UPDATE users SET status = 'suspended', suspended_reason = ?, updated_at = ? WHERE id = ?"
        ).bind(reason, nowStr, targetId).run();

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
        { ok: true, user: serializeUser(freshUser, freshRbac) },
        200,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    if (action === 'edit_profile') {
      if (!hasPermission(auth, 'AlEhsan::users_edit')) {
        return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }

      if (!isSelf && !auth.isSuperAdmin && !canActorManageTarget(auth, targetRbac)) {
        return jsonResponse(
          { ok: false, error: 'cannot_manage_target_user', message: 'You cannot edit this user profile.' },
          403,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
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
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_display_name' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
        fields.displayName = res.value;
        changedFields.push('displayName');
      }
      if (body.addressLine1 !== undefined) {
        const isBlank = body.addressLine1 === '' || body.addressLine1 === null;
        const res = isBlank ? { ok: true, value: '' } : cleanStrictString(body.addressLine1, 3, 160, true);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_address_line1' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
        fields.addressLine1 = res.value;
        changedFields.push('addressLine1');
      }
      if (body.addressLine2 !== undefined) {
        const res = cleanStrictString(body.addressLine2, 0, 160, false);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_address_line2' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
        fields.addressLine2 = res.value;
        changedFields.push('addressLine2');
      }
      if (body.city !== undefined) {
        const isBlank = body.city === '' || body.city === null;
        const res = isBlank ? { ok: true, value: '' } : cleanStrictString(body.city, 2, 80, true);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_city' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
        fields.city = res.value;
        changedFields.push('city');
      }
      if (body.state !== undefined) {
        const isBlank = body.state === '' || body.state === null;
        const res = isBlank ? { ok: true, value: '' } : cleanStrictString(body.state, 2, 80, true);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_state' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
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
            return jsonResponse({ ok: false, error: 'invalid_postal_code' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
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
            return jsonResponse({ ok: false, error: 'invalid_country_code' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
          }
          fields.countryCode = cc;
        }
        changedFields.push('countryCode');
      }
      if (body.countryName !== undefined) {
        const isBlank = body.countryName === '' || body.countryName === null;
        const res = isBlank ? { ok: true, value: '' } : cleanStrictString(body.countryName, 2, 80, true);
        if (!res.ok) return jsonResponse({ ok: false, error: 'invalid_country_name' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
        fields.countryName = res.value;
        changedFields.push('countryName');
      }
      if (body.phone !== undefined) {
        const res = cleanStrictString(body.phone, 0, 20, false);
        if (!res.ok || (res.value && !PHONE_RE.test(res.value))) {
          return jsonResponse({ ok: false, error: 'invalid_phone' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
        }
        fields.phone = res.value;
        changedFields.push('phone');
      }

      const clearSelfie = body.clearSelfie === true;
      let avatarVerified = Number(targetUser.avatar_verified) === 1 ? 1 : 0;
      let avatarUpdatedAt = targetUser.avatar_updated_at || null;
      let avatarMetaJson = targetUser.avatar_meta_json || null;

      if (clearSelfie) {
        await db.prepare('DELETE FROM user_avatars WHERE user_id = ?').bind(targetId).run();
        avatarVerified = 0;
        avatarUpdatedAt = null;
        avatarMetaJson = null;
        changedFields.push('clearSelfie');
      }

      const govIdReady = Number(targetUser.gov_id_uploaded) === 1 && targetUser.gov_id_status !== 'rejected';
      const profileCompleted = (avatarVerified === 1 && govIdReady && hasValidRequiredFields(fields)) ? 1 : 0;

      await db.prepare(
        'UPDATE users SET display_name = ?, address_line1 = ?, address_line2 = ?, city = ?, state = ?, postal_code = ?, country_code = ?, country_name = ?, phone = ?, avatar_verified = ?, avatar_updated_at = ?, avatar_meta_json = ?, profile_completed = ?, updated_at = ? WHERE id = ?'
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
        avatarVerified,
        avatarUpdatedAt,
        avatarMetaJson,
        profileCompleted,
        nowStr,
        targetId
      ).run();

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
        { ok: true, user: serializeUser(freshUser, freshRbac) },
        200,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    if (action === 'review_gov_id') {
      if (!hasPermission(auth, 'AlEhsan::users_edit') || !hasPermission(auth, 'AlEhsan::users_gov_id_view')) {
        return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }

      if (!auth.isSuperAdmin && (isSelf || !canActorManageTarget(auth, targetRbac))) {
        return jsonResponse(
          { ok: false, error: 'cannot_manage_target_user', message: 'You cannot review Government ID for this user.' },
          403,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }

      const decision = typeof body.decision === 'string' ? body.decision.trim().toLowerCase() : '';
      if (decision !== 'verified' && decision !== 'rejected') {
        return jsonResponse(
          { ok: false, error: 'invalid_decision', message: 'Decision must be verified or rejected.' },
          400,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }

      const reasonRes = cleanStrictString(
        body.reason !== undefined ? body.reason : body.rejectionReason,
        0,
        240,
        false
      );
      if (!reasonRes.ok) {
        return jsonResponse({ ok: false, error: 'invalid_reason' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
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
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }

      const reviewerId = auth.user ? auth.user.id : 'admin';
      const nextProfileCompleted = decision === 'rejected'
        ? 0
        : ((Number(targetUser.avatar_verified) === 1 && hasValidRequiredFieldsFromRow(targetUser)) ? 1 : 0);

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
               profile_completed = ?,
               updated_at = ?
           WHERE id = ?`
        ).bind(decision, nextProfileCompleted, nowStr, targetId)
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
        { ok: true, user: serializeUser(freshUser, freshRbac) },
        200,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    return jsonResponse({ ok: false, error: 'invalid_action' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}

export async function onRequestDelete(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requirePermission(req, env, 'AlEhsan::users_delete');
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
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
    return jsonResponse({ ok: false, error: 'missing_user_id' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  if (auth.user && auth.user.id === targetId) {
    return jsonResponse(
      { ok: false, error: 'use_profile_self_delete', message: 'Use DELETE /api/profile to delete your own account.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  try {
    const targetUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first();
    if (!targetUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    const targetRbac = await resolveUserRbac(db, targetId);
    if (!auth.isSuperAdmin && !canActorManageTarget(auth, targetRbac)) {
      return jsonResponse(
        { ok: false, error: 'cannot_manage_target_user', message: 'You cannot delete this user.' },
        403,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    if (isTargetSuperAdmin(targetRbac) && targetUser.status === 'active') {
      const activeSuperAdmins = await countActiveSuperAdmins(db);
      if (activeSuperAdmins <= 1) {
        return jsonResponse(
          { ok: false, error: 'last_super_admin_protected', message: 'Cannot delete the last active Super Admin.' },
          409,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }
    }

    await revokeUserSessions(db, targetId);
    await db.prepare('DELETE FROM users WHERE id = ?').bind(targetId).run();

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
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}
