import {
  SESSION_COOKIE,
  SESSION_TTL_SEC,
  createSessionForUser,
  ensureUsersGenderColumn,
  getDb,
  getOnboardingPolicy,
  getSuperAdminEmails,
  isLocalDevBypassAllowed,
  normalizeGender,
  resolveUserRbac,
  serializeUser,
  toSqliteUtc,
  writeAuditLog
} from '../../_lib/auth.js';
import {
  buildCookie,
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  isValidEmail,
  jsonResponse,
  randomHex,
  readJsonBody,
  sanitizeText,
  timingSafeEqualStr
} from '../../_lib/http.js';

const ALLOW_METHODS = 'POST, OPTIONS';

export async function onRequestOptions(context) {
  const req = context && context.request;
  const env = context && context.env;
  if (!isLocalDevBypassAllowed(req, env)) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404, req, env);
  }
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

export async function onRequestPost(context) {
  const req = context.request;
  const env = context.env;

  if (!isLocalDevBypassAllowed(req, env)) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404, req, env);
  }

  const providedSecret = (req.headers.get('X-Dev-Auth-Secret') || '').trim();
  const expectedSecret = env.DEV_AUTH_BYPASS_SECRET.trim();
  if (!(await timingSafeEqualStr(providedSecret, expectedSecret))) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404, req, env);
  }

  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env);
  }

  const parsed = await readJsonBody(req, 16384);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env);
  }
  const body = parsed.data;

  const email = sanitizeText(body.email || '', 160).toLowerCase();
  if (!isValidEmail(email)) {
    return jsonResponse({ ok: false, error: 'invalid_email' }, 400, req, env);
  }

  const displayName = sanitizeText(body.displayName || email.split('@')[0], 120);
  const gender = normalizeGender(body.gender);
  const googleSub = sanitizeText(body.googleSub || ('dev:' + email), 128);
  const status = body.status === 'suspended' ? 'suspended' : 'active';
  const suspendedReason = sanitizeText(body.suspendedReason || '', 240);
  const nowStr = toSqliteUtc();

  await ensureUsersGenderColumn(db);

  let existing = await db
    .prepare('SELECT * FROM users WHERE email = ? OR google_sub = ? LIMIT 1')
    .bind(email, googleSub)
    .first();

  let userId;
  if (!existing) {
    userId = 'usr_' + randomHex(12);
    const profileCompleted = body.profileCompleted === true ? 1 : 0;
    const avatarVerified = body.avatarVerified === true ? 1 : 0;
    const avatarUpdatedAt = avatarVerified ? nowStr : null;

    await db
      .prepare(
        `INSERT INTO users (
           id, google_sub, email, email_verified, display_name, gender,
           address_line1, address_line2, city, state, postal_code,
           country_code, country_name, phone,
           avatar_verified, avatar_updated_at, profile_completed,
           status, suspended_reason, last_login_at, created_at, updated_at
         ) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        userId,
        googleSub,
        email,
        displayName,
        gender,
        sanitizeText(body.addressLine1 || '', 180),
        sanitizeText(body.addressLine2 || '', 180),
        sanitizeText(body.city || '', 100),
        sanitizeText(body.state || '', 100),
        sanitizeText(body.postalCode || '', 32),
        sanitizeText(body.countryCode || '', 8).toUpperCase(),
        sanitizeText(body.countryName || '', 100),
        sanitizeText(body.phone || '', 40),
        avatarVerified,
        avatarUpdatedAt,
        profileCompleted,
        status,
        suspendedReason,
        nowStr,
        nowStr,
        nowStr
      )
      .run();
  } else {
    userId = existing.id;
    const nextDisplayName = body.displayName !== undefined ? displayName : existing.display_name;
    const nextGender = body.gender !== undefined ? gender : normalizeGender(existing.gender);
    const nextProfileCompleted = body.profileCompleted !== undefined
      ? (body.profileCompleted ? 1 : 0)
      : existing.profile_completed;
    const nextAvatarVerified = body.avatarVerified !== undefined
      ? (body.avatarVerified ? 1 : 0)
      : existing.avatar_verified;
    const nextAvatarUpdatedAt = nextAvatarVerified
      ? (existing.avatar_updated_at || nowStr)
      : null;
    const nextStatus = body.status !== undefined ? status : existing.status;
    const nextSuspendedReason = body.suspendedReason !== undefined
      ? suspendedReason
      : (nextStatus === 'active' ? '' : existing.suspended_reason);

    await db
      .prepare(
        `UPDATE users
         SET display_name = ?,
             gender = ?,
             address_line1 = ?,
             address_line2 = ?,
             city = ?,
             state = ?,
             postal_code = ?,
             country_code = ?,
             country_name = ?,
             phone = ?,
             avatar_verified = ?,
             avatar_updated_at = ?,
             profile_completed = ?,
             status = ?,
             suspended_reason = ?,
             last_login_at = ?,
             updated_at = ?
         WHERE id = ?`
      )
      .bind(
        nextDisplayName,
        nextGender,
        body.addressLine1 !== undefined ? sanitizeText(body.addressLine1, 180) : existing.address_line1,
        body.addressLine2 !== undefined ? sanitizeText(body.addressLine2, 180) : existing.address_line2,
        body.city !== undefined ? sanitizeText(body.city, 100) : existing.city,
        body.state !== undefined ? sanitizeText(body.state, 100) : existing.state,
        body.postalCode !== undefined ? sanitizeText(body.postalCode, 32) : existing.postal_code,
        body.countryCode !== undefined ? sanitizeText(body.countryCode, 8).toUpperCase() : existing.country_code,
        body.countryName !== undefined ? sanitizeText(body.countryName, 100) : existing.country_name,
        body.phone !== undefined ? sanitizeText(body.phone, 40) : existing.phone,
        nextAvatarVerified,
        nextAvatarUpdatedAt,
        nextProfileCompleted,
        nextStatus,
        nextSuspendedReason,
        nowStr,
        nowStr,
        userId
      )
      .run();
  }

  if (Array.isArray(body.assignRoles)) {
    const rolesList = body.assignRoles.slice(0, 10);
    await db.prepare('DELETE FROM user_roles WHERE user_id = ?').bind(userId).run();
    for (let i = 0; i < rolesList.length; i++) {
      const roleKey = sanitizeText(rolesList[i], 64);
      if (!roleKey) continue;
      const roleRow = await db
        .prepare('SELECT id FROM roles WHERE id = ? OR slug = ? LIMIT 1')
        .bind(roleKey, roleKey)
        .first();
      if (roleRow && roleRow.id) {
        await db
          .prepare(
            `INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by, assigned_at)
             VALUES (?, ?, 'dev_login', ?)`
          )
          .bind(userId, roleRow.id, nowStr)
          .run();
      }
    }
  } else {
    await db
      .prepare(
        `INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by, assigned_at)
         VALUES (?, 'member', 'dev_login', ?)`
      )
      .bind(userId, nowStr)
      .run();
    if (getSuperAdminEmails(env).has(email)) {
      await db
        .prepare(
          `INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by, assigned_at)
           VALUES (?, 'super_admin', 'system_bootstrap', ?)`
        )
        .bind(userId, nowStr)
        .run();
    }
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

  const platform = body.platform === 'android' ? 'android' : 'web';
  const session = await createSessionForUser(db, userId, req, env, platform);

  await writeAuditLog(db, {
    actorUserId: userId,
    actorEmail: userRow.email,
    action: 'auth.dev_login',
    targetType: 'session',
    targetId: session.id,
    details: {
      platform,
      roles: rbac.roles.map((r) => r.slug),
      status: userRow.status
    },
    ipHash: await getClientIpHash(req, env)
  });

  const sessionCookie = buildCookie(SESSION_COOKIE, session.token, {
    maxAge: SESSION_TTL_SEC,
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    request: req
  });

  return jsonResponse({
    ok: true,
    token: session.token,
    user
  }, 200, req, env, { 'Set-Cookie': sessionCookie });
}
