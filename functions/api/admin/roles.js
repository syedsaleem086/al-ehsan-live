import {
  ACL_ROOT_ID,
  ACL_TREE,
  ALL_RESOURCE_IDS,
  expandPermissions,
  hasPermission,
  canActorGrantResources
} from '../../_lib/acl.js';
import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf,
  randomHex,
  getClientIpHash,
  sanitizeText
} from '../../_lib/http.js';
import {
  getDb,
  requireAuth,
  requirePermission,
  writeAuditLog,
  toSqliteUtc
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, POST, PUT, DELETE, OPTIONS';
const SLUG_RE = /^[a-z0-9_]{2,40}$/;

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

function autoSlugify(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

function validatePermissionsInput(resourceAccess, rawPermissions) {
  if (resourceAccess === 'all') {
    return { ok: true, permissions: ['AlEhsan::all'] };
  }
  if (rawPermissions === undefined || rawPermissions === null) {
    return { ok: true, permissions: [] };
  }
  if (!Array.isArray(rawPermissions) || rawPermissions.length > 200) {
    return { ok: false, error: 'invalid_permissions' };
  }
  const seen = new Set();
  const out = [];
  for (let i = 0; i < rawPermissions.length; i++) {
    const item = rawPermissions[i];
    if (typeof item !== 'string') {
      return { ok: false, error: 'invalid_permissions' };
    }
    const id = item.trim();
    if (!id || id === ACL_ROOT_ID || !ALL_RESOURCE_IDS.has(id)) {
      return { ok: false, error: 'invalid_permissions' };
    }
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  const expanded = expandPermissions(resourceAccess, out);
  return { ok: true, permissions: Array.from(expanded).sort() };
}

function serializeRole(row, permIds, userCount) {
  const resourceAccess = row.resource_access === 'all' ? 'all' : 'custom';
  const perms = Array.isArray(permIds) ? permIds : [];
  const expanded = expandPermissions(resourceAccess, perms);
  const expandedList = Array.from(expanded).sort();
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameUr: row.name_ur || '',
    description: row.description || '',
    resourceAccess,
    permissions: resourceAccess === 'all' ? ['AlEhsan::all'] : expandedList,
    effectivePermissions: expandedList,
    priority: Number(row.priority) || 0,
    isSystem: Number(row.is_system) === 1,
    userCount: Number(userCount) || 0,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null
  };
}

async function loadRoleById(db, roleId) {
  const row = await db.prepare('SELECT * FROM roles WHERE id = ?').bind(roleId).first();
  if (!row) return null;
  const [permRes, cntRow] = await Promise.all([
    db.prepare('SELECT resource_id FROM role_permissions WHERE role_id = ?').bind(roleId).all(),
    db.prepare('SELECT COUNT(*) AS cnt FROM user_roles WHERE role_id = ?').bind(roleId).first()
  ]);
  const perms = (permRes && Array.isArray(permRes.results) ? permRes.results : []).map((p) => p.resource_id);
  return serializeRole(row, perms, cntRow ? cntRow.cnt : 0);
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

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  if (
    !hasPermission(auth, 'AlEhsan::rbac_roles_view') &&
    !hasPermission(auth, 'AlEhsan::rbac_users_assign')
  ) {
    return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  try {
    const [rolesRes, permsRes, countsRes] = await Promise.all([
      db.prepare('SELECT * FROM roles ORDER BY priority DESC, name ASC').all(),
      db.prepare('SELECT role_id, resource_id FROM role_permissions').all(),
      db.prepare('SELECT role_id, COUNT(*) AS cnt FROM user_roles GROUP BY role_id').all()
    ]);

    const permMap = new Map();
    const permRows = permsRes && Array.isArray(permsRes.results) ? permsRes.results : [];
    for (let i = 0; i < permRows.length; i++) {
      const r = permRows[i];
      if (!permMap.has(r.role_id)) permMap.set(r.role_id, []);
      permMap.get(r.role_id).push(r.resource_id);
    }

    const countMap = new Map();
    const countRows = countsRes && Array.isArray(countsRes.results) ? countsRes.results : [];
    for (let i = 0; i < countRows.length; i++) {
      countMap.set(countRows[i].role_id, Number(countRows[i].cnt) || 0);
    }

    const roleRows = rolesRes && Array.isArray(rolesRes.results) ? rolesRes.results : [];
    const roles = roleRows.map((row) =>
      serializeRole(row, permMap.get(row.id) || [], countMap.get(row.id) || 0)
    );

    return jsonResponse(
      { ok: true, roles, aclTree: ACL_TREE },
      200,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requirePermission(req, env, 'AlEhsan::rbac_roles_manage');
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

  const name = cleanStrictString(body.name, 2, 60, true);
  if (!name.ok) {
    return jsonResponse({ ok: false, error: 'invalid_role_name', message: 'Role name must be 2 to 60 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const nameUr = cleanStrictString(body.nameUr, 0, 80, false);
  if (!nameUr.ok) {
    return jsonResponse({ ok: false, error: 'invalid_role_name_ur', message: 'Urdu role name must be at most 80 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const rawSlug = body.slug !== undefined && body.slug !== null && String(body.slug).trim() !== ''
    ? String(body.slug).trim().toLowerCase()
    : autoSlugify(name.value);
  if (!SLUG_RE.test(rawSlug)) {
    return jsonResponse({ ok: false, error: 'invalid_role_slug', message: 'Role slug must be 2 to 40 lowercase alphanumeric or underscore characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const description = cleanStrictString(body.description, 0, 240, false);
  if (!description.ok) {
    return jsonResponse({ ok: false, error: 'invalid_description', message: 'Description must be at most 240 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const resourceAccess = body.resourceAccess === undefined || body.resourceAccess === null || body.resourceAccess === ''
    ? 'custom'
    : body.resourceAccess;
  if (resourceAccess !== 'all' && resourceAccess !== 'custom') {
    return jsonResponse({ ok: false, error: 'invalid_resource_access' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const permCheck = validatePermissionsInput(resourceAccess, body.permissions);
  if (!permCheck.ok) {
    return jsonResponse({ ok: false, error: permCheck.error }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const permissions = permCheck.permissions;

  const rawPriority = body.priority === undefined || body.priority === null ? 50 : body.priority;
  const priority = Number(rawPriority);
  if (typeof rawPriority === 'boolean' || !Number.isInteger(priority) || priority < 20 || priority > 999) {
    return jsonResponse({ ok: false, error: 'invalid_priority', message: 'Priority must be an integer between 20 and 999.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  // Privilege escalation protection
  if (!canActorGrantResources(auth, resourceAccess, resourceAccess === 'all' ? [] : permissions)) {
    return jsonResponse(
      { ok: false, error: 'privilege_escalation_denied', message: 'You cannot grant permissions you do not hold.' },
      403,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }
  if (!auth.isSuperAdmin && priority >= (Number(auth.maxPriority) || 0)) {
    return jsonResponse(
      { ok: false, error: 'privilege_escalation_denied', message: 'Role priority must be lower than your own priority.' },
      403,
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
    const existing = await db.prepare('SELECT id FROM roles WHERE slug = ? OR id = ?').bind(rawSlug, rawSlug).first();
    if (existing) {
      return jsonResponse(
        { ok: false, error: 'role_slug_exists', message: 'A role with this slug already exists.' },
        409,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    const nowStr = toSqliteUtc();
    const roleId = 'role_' + randomHex(8);

    const stmts = [
      db.prepare(
        'INSERT INTO roles (id, slug, name, name_ur, description, resource_access, is_system, priority, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)'
      ).bind(
        roleId,
        rawSlug,
        name.value,
        nameUr.value,
        description.value,
        resourceAccess,
        priority,
        nowStr,
        nowStr
      )
    ];

    for (let i = 0; i < permissions.length; i++) {
      stmts.push(
        db.prepare('INSERT OR IGNORE INTO role_permissions (role_id, resource_id) VALUES (?, ?)').bind(roleId, permissions[i])
      );
    }

    await db.batch(stmts);

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'rbac.role_create',
      targetType: 'role',
      targetId: roleId,
      details: {
        slug: rawSlug,
        name: name.value,
        resourceAccess,
        priority,
        permissions
      },
      ipHash: await getClientIpHash(req, env)
    });

    const created = await loadRoleById(db, roleId);
    return jsonResponse(
      { ok: true, role: created },
      201,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}

export async function onRequestPut(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requirePermission(req, env, 'AlEhsan::rbac_roles_manage');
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

  const roleId = typeof body.id === 'string' ? body.id.trim() : '';
  if (!roleId || roleId.length > 80) {
    return jsonResponse({ ok: false, error: 'missing_role_id' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  try {
    const targetRole = await db.prepare('SELECT * FROM roles WHERE id = ?').bind(roleId).first();
    if (!targetRole) {
      return jsonResponse({ ok: false, error: 'role_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    const existingPermRes = await db
      .prepare('SELECT resource_id FROM role_permissions WHERE role_id = ?')
      .bind(roleId)
      .all();
    const existingPerms = (existingPermRes && Array.isArray(existingPermRes.results) ? existingPermRes.results : []).map(
      (r) => r.resource_id
    );

    const targetPriority = Number(targetRole.priority) || 0;
    const actorMaxPriority = Number(auth.maxPriority) || 0;

    if (!auth.isSuperAdmin && targetPriority >= actorMaxPriority) {
      return jsonResponse(
        { ok: false, error: 'cannot_edit_higher_or_equal_role', message: 'You cannot edit a role with higher or equal priority.' },
        403,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    const isSuperAdminRole = targetRole.slug === 'super_admin' || targetRole.id === 'super_admin';
    const isFullAccessRole = (
      isSuperAdminRole ||
      targetRole.resource_access === 'all' ||
      existingPerms.includes(ACL_ROOT_ID)
    );
    const isMemberRole = targetRole.slug === 'member' || targetRole.id === 'member';

    if (isFullAccessRole && !auth.isSuperAdmin) {
      return jsonResponse(
        { ok: false, error: 'cannot_edit_higher_or_equal_role', message: 'Only a Super Admin can update a full-access role.' },
        403,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    const nextNameRes = body.name !== undefined
      ? cleanStrictString(body.name, 2, 60, true)
      : { ok: true, value: targetRole.name };
    if (!nextNameRes.ok) {
      return jsonResponse({ ok: false, error: 'invalid_role_name' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    const nextNameUrRes = body.nameUr !== undefined
      ? cleanStrictString(body.nameUr, 0, 80, false)
      : { ok: true, value: targetRole.name_ur || '' };
    if (!nextNameUrRes.ok) {
      return jsonResponse({ ok: false, error: 'invalid_role_name_ur' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    const nextDescRes = body.description !== undefined
      ? cleanStrictString(body.description, 0, 240, false)
      : { ok: true, value: targetRole.description || '' };
    if (!nextDescRes.ok) {
      return jsonResponse({ ok: false, error: 'invalid_description' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    let nextResourceAccess = body.resourceAccess !== undefined
      ? body.resourceAccess
      : (targetRole.resource_access === 'all' ? 'all' : 'custom');
    if (nextResourceAccess !== 'all' && nextResourceAccess !== 'custom') {
      return jsonResponse({ ok: false, error: 'invalid_resource_access' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    let nextPriority = body.priority !== undefined ? Number(body.priority) : targetPriority;
    let nextPermissions = existingPerms;

    if (isSuperAdminRole) {
      if (nextResourceAccess !== 'all' || (body.priority !== undefined && (!Number.isInteger(nextPriority) || nextPriority < targetPriority))) {
        return jsonResponse(
          { ok: false, error: 'super_admin_role_locked', message: 'Super Admin role must keep full access and cannot have its priority lowered.' },
          400,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }
      nextResourceAccess = 'all';
      nextPermissions = ['AlEhsan::all'];
      nextPriority = Math.max(targetPriority, Number.isInteger(nextPriority) ? nextPriority : targetPriority);
    } else if (isMemberRole) {
      if (nextResourceAccess === 'all' || (Array.isArray(body.permissions) && body.permissions.length > 0)) {
        return jsonResponse(
          { ok: false, error: 'member_role_cannot_have_admin_permissions', message: 'Default member role cannot be assigned admin permissions.' },
          400,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }
      nextResourceAccess = 'custom';
      nextPermissions = [];
      nextPriority = targetPriority;
    } else {
      if (body.priority !== undefined) {
        if (typeof body.priority === 'boolean' || !Number.isInteger(nextPriority) || nextPriority < 20 || nextPriority > 999) {
          return jsonResponse({ ok: false, error: 'invalid_priority', message: 'Priority must be an integer between 20 and 999.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
        }
      }
      // Prevent downgrading resource_access from 'all' to 'custom' from inheriting AlEhsan::all
      if (isFullAccessRole && nextResourceAccess === 'custom') {
        if (body.permissions === undefined) {
          return jsonResponse(
            { ok: false, error: 'permissions_required', message: 'Explicit permissions array is required when downgrading a full-access role.' },
            400,
            req,
            env,
            getCorsHeaders(req, env, ALLOW_METHODS)
          );
        }
        // Prevent super-admin lockout if no other role provides an active Super Admin
        const otherSuperRow = await db.prepare(
          `SELECT COUNT(DISTINCT u.id) AS cnt
           FROM users u
           JOIN user_roles ur ON ur.user_id = u.id
           JOIN roles r ON r.id = ur.role_id
           LEFT JOIN role_permissions rp ON rp.role_id = r.id AND rp.resource_id = 'AlEhsan::all'
           WHERE u.status = 'active'
             AND r.id != ?
             AND (r.resource_access = 'all' OR r.slug = 'super_admin' OR rp.resource_id IS NOT NULL)`
        ).bind(roleId).first();
        if ((Number(otherSuperRow && otherSuperRow.cnt) || 0) < 1) {
          return jsonResponse(
            { ok: false, error: 'last_super_admin_protected', message: 'Cannot downgrade this role because no other active Super Admin would remain.' },
            409,
            req,
            env,
            getCorsHeaders(req, env, ALLOW_METHODS)
          );
        }
      }

      const permCheck = body.permissions !== undefined || nextResourceAccess === 'all'
        ? validatePermissionsInput(nextResourceAccess, body.permissions)
        : validatePermissionsInput(nextResourceAccess, existingPerms.filter((p) => p !== ACL_ROOT_ID));
      if (!permCheck.ok) {
        return jsonResponse({ ok: false, error: permCheck.error }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }
      nextPermissions = permCheck.permissions;

      if (!canActorGrantResources(auth, nextResourceAccess, nextResourceAccess === 'all' ? [] : nextPermissions)) {
        return jsonResponse(
          { ok: false, error: 'privilege_escalation_denied', message: 'You cannot grant permissions you do not hold.' },
          403,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }
      if (!auth.isSuperAdmin && nextPriority >= actorMaxPriority) {
        return jsonResponse(
          { ok: false, error: 'privilege_escalation_denied', message: 'Role priority must be lower than your own priority.' },
          403,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }
    }

    const nowStr = toSqliteUtc();
    const stmts = [
      db.prepare(
        'UPDATE roles SET name = ?, name_ur = ?, description = ?, resource_access = ?, priority = ?, updated_at = ? WHERE id = ?'
      ).bind(
        nextNameRes.value,
        nextNameUrRes.value,
        nextDescRes.value,
        nextResourceAccess,
        nextPriority,
        nowStr,
        roleId
      ),
      db.prepare('DELETE FROM role_permissions WHERE role_id = ?').bind(roleId)
    ];

    for (let i = 0; i < nextPermissions.length; i++) {
      stmts.push(
        db.prepare('INSERT OR IGNORE INTO role_permissions (role_id, resource_id) VALUES (?, ?)').bind(roleId, nextPermissions[i])
      );
    }

    await db.batch(stmts);

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'rbac.role_update',
      targetType: 'role',
      targetId: roleId,
      details: {
        slug: targetRole.slug,
        before: {
          name: targetRole.name,
          resourceAccess: targetRole.resource_access,
          priority: targetPriority,
          permissions: existingPerms
        },
        after: {
          name: nextNameRes.value,
          resourceAccess: nextResourceAccess,
          priority: nextPriority,
          permissions: nextPermissions
        }
      },
      ipHash: await getClientIpHash(req, env)
    });

    const updated = await loadRoleById(db, roleId);
    return jsonResponse(
      { ok: true, role: updated },
      200,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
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

  const auth = await requirePermission(req, env, 'AlEhsan::rbac_roles_manage');
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const url = new URL(req.url);
  let roleId = (url.searchParams.get('id') || '').trim();
  if (!roleId) {
    const parsed = await readJsonBody(req, 4096);
    if (parsed.ok) {
      roleId = typeof parsed.data.id === 'string' ? parsed.data.id.trim() : '';
    }
  }
  if (!roleId || roleId.length > 80) {
    return jsonResponse({ ok: false, error: 'missing_role_id' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  try {
    const targetRole = await db.prepare('SELECT * FROM roles WHERE id = ?').bind(roleId).first();
    if (!targetRole) {
      return jsonResponse({ ok: false, error: 'role_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    if (Number(targetRole.is_system) === 1 || targetRole.slug === 'super_admin' || targetRole.slug === 'member') {
      return jsonResponse(
        { ok: false, error: 'cannot_delete_system_role', message: 'System roles cannot be deleted.' },
        400,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    const delPermRes = await db
      .prepare('SELECT resource_id FROM role_permissions WHERE role_id = ?')
      .bind(roleId)
      .all();
    const delPerms = (delPermRes && Array.isArray(delPermRes.results) ? delPermRes.results : []).map((r) => r.resource_id);
    const isFullAccessRole = targetRole.resource_access === 'all' || delPerms.includes(ACL_ROOT_ID);

    if (isFullAccessRole && !auth.isSuperAdmin) {
      return jsonResponse(
        { ok: false, error: 'cannot_edit_higher_or_equal_role', message: 'Only a Super Admin can delete a full-access role.' },
        403,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    if (!auth.isSuperAdmin && (Number(targetRole.priority) || 0) >= (Number(auth.maxPriority) || 0)) {
      return jsonResponse(
        { ok: false, error: 'cannot_edit_higher_or_equal_role', message: 'You cannot delete a role with higher or equal priority.' },
        403,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }

    if (isFullAccessRole) {
      const otherSuperRow = await db.prepare(
        `SELECT COUNT(DISTINCT u.id) AS cnt
         FROM users u
         JOIN user_roles ur ON ur.user_id = u.id
         JOIN roles r ON r.id = ur.role_id
         LEFT JOIN role_permissions rp ON rp.role_id = r.id AND rp.resource_id = 'AlEhsan::all'
         WHERE u.status = 'active'
           AND r.id != ?
           AND (r.resource_access = 'all' OR r.slug = 'super_admin' OR rp.resource_id IS NOT NULL)`
      ).bind(roleId).first();
      if ((Number(otherSuperRow && otherSuperRow.cnt) || 0) < 1) {
        return jsonResponse(
          { ok: false, error: 'last_super_admin_protected', message: 'Cannot delete this role because no other active Super Admin would remain.' },
          409,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }
    }

    const [affectedCntRow, memberRole] = await Promise.all([
      db.prepare('SELECT COUNT(*) AS cnt FROM user_roles WHERE role_id = ?').bind(roleId).first(),
      db.prepare("SELECT id FROM roles WHERE slug = 'member' OR id = 'member' LIMIT 1").first()
    ]);
    const affectedUsersCount = Number(affectedCntRow && affectedCntRow.cnt) || 0;
    const nowStr = toSqliteUtc();

    // Atomic delete + set-based member fallback inside a single db.batch (no N+1 loop, no zero-role race)
    const batchStmts = [
      db.prepare('DELETE FROM role_permissions WHERE role_id = ?').bind(roleId),
      db.prepare('DELETE FROM user_roles WHERE role_id = ?').bind(roleId),
      db.prepare('DELETE FROM roles WHERE id = ?').bind(roleId)
    ];
    if (memberRole && memberRole.id) {
      batchStmts.push(
        db.prepare(
          `INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by, assigned_at)
           SELECT u.id, ?, 'system_fallback', ?
           FROM users u
           WHERE NOT EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id)`
        ).bind(memberRole.id, nowStr)
      );
    }
    await db.batch(batchStmts);

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'rbac.role_delete',
      targetType: 'role',
      targetId: roleId,
      details: {
        slug: targetRole.slug,
        name: targetRole.name,
        affectedUsersCount
      },
      ipHash: await getClientIpHash(req, env)
    });

    return jsonResponse(
      { ok: true, deletedId: roleId },
      200,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}
