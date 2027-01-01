import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  buildCookie,
  verifyCsrf,
  getClientIpHash,
  sanitizeText
} from '../../_lib/http.js';
import {
  SESSION_COOKIE,
  getDb,
  getOnboardingPolicy,
  normalizeGender,
  resolveUserRbac,
  requireAuth,
  revokeUserSessions,
  writeAuditLog,
  serializeUser,
  toSqliteUtc
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, PUT, DELETE, OPTIONS';
const POSTAL_CODE_RE = /^[A-Za-z0-9][A-Za-z0-9\s\-]{1,14}[A-Za-z0-9]$/;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

function cleanStrictString(raw, minLen, maxLen, required) {
  if (raw === undefined || raw === null || raw === '') {
    return required ? { ok: false } : { ok: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { ok: false };
  }
  const stripped = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\u2014/g, '-')
    .trim();
  if (stripped.length > maxLen) {
    return { ok: false };
  }
  const cleaned = sanitizeText(stripped, maxLen);
  if (cleaned.length < minLen || cleaned.length > maxLen) {
    return { ok: false };
  }
  return { ok: true, value: cleaned };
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

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  try {
    const userRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    if (!userRow) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    const [rbac, onboardingPolicy] = await Promise.all([
      resolveUserRbac(db, userRow.id),
      getOnboardingPolicy(db)
    ]);
    return jsonResponse(
      { ok: true, user: serializeUser(userRow, rbac, { onboardingPolicy }), onboardingPolicy },
      200,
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

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const parsed = await readJsonBody(req, 16 * 1024);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const body = parsed.data;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  let currentUser = null;
  try {
    currentUser = await db.prepare('SELECT id, email, gender FROM users WHERE id = ?').bind(auth.user.id).first();
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  if (!currentUser) {
    return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  let effectiveGender = normalizeGender(currentUser.gender);
  if (body.gender !== undefined) {
    if (body.gender === null || body.gender === '') {
      effectiveGender = '';
    } else if (typeof body.gender === 'string') {
      const trimmedGender = body.gender.trim().toLowerCase();
      if (trimmedGender === '') {
        effectiveGender = '';
      } else if (trimmedGender === 'male' || trimmedGender === 'female') {
        effectiveGender = trimmedGender;
      } else {
        return jsonResponse({ ok: false, error: 'invalid_gender', message: 'Gender must be male or female.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }
    } else {
      return jsonResponse({ ok: false, error: 'invalid_gender', message: 'Gender must be male or female.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
  }
  const isFemale = effectiveGender === 'female';

  const displayName = cleanStrictString(body.displayName !== undefined ? body.displayName : body.fullName, 2, 80, true);
  if (!displayName.ok) {
    return jsonResponse({ ok: false, error: 'invalid_display_name', message: 'Display name must be 2 to 80 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const city = cleanStrictString(body.city, 2, 80, true);
  if (!city.ok) {
    return jsonResponse({ ok: false, error: 'invalid_city', message: 'City must be 2 to 80 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const state = cleanStrictString(body.state, 2, 80, true);
  if (!state.ok) {
    return jsonResponse({ ok: false, error: 'invalid_state', message: 'State or province must be 2 to 80 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  let addressLine1Val = '';
  let addressLine2Val = '';
  let postalCodeVal = '';
  let rawCountryCode = '';
  let countryNameVal = '';

  if (isFemale) {
    // No street/postal/country address details required for Female Saalik; only State and City.
    const a1 = cleanStrictString(body.addressLine1, 0, 160, false);
    if (!a1.ok) {
      return jsonResponse({ ok: false, error: 'invalid_address_line1', message: 'Address line 1 must be at most 160 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    addressLine1Val = a1.value;

    const a2 = cleanStrictString(body.addressLine2, 0, 160, false);
    if (!a2.ok) {
      return jsonResponse({ ok: false, error: 'invalid_address_line2', message: 'Address line 2 must be at most 160 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    addressLine2Val = a2.value;

    const pc = cleanStrictString(body.postalCode, 0, 16, false);
    if (!pc.ok || (pc.value && (pc.value.length < 3 || !POSTAL_CODE_RE.test(pc.value)))) {
      return jsonResponse({ ok: false, error: 'invalid_postal_code', message: 'Postal code must be 3 to 16 alphanumeric characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    postalCodeVal = pc.value;

    const ccRaw = typeof body.countryCode === 'string' ? body.countryCode.trim().toUpperCase() : '';
    if (ccRaw && !COUNTRY_CODE_RE.test(ccRaw)) {
      return jsonResponse({ ok: false, error: 'invalid_country_code', message: 'Country code must be a 2-letter ISO code.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    rawCountryCode = ccRaw;

    const cn = cleanStrictString(body.countryName !== undefined ? body.countryName : body.country, 0, 80, false);
    if (!cn.ok) {
      return jsonResponse({ ok: false, error: 'invalid_country_name', message: 'Country name must be at most 80 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    countryNameVal = cn.value;
  } else {
    const addressLine1 = cleanStrictString(body.addressLine1, 3, 160, true);
    if (!addressLine1.ok) {
      return jsonResponse({ ok: false, error: 'invalid_address_line1', message: 'Address line 1 must be 3 to 160 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    addressLine1Val = addressLine1.value;

    const addressLine2 = cleanStrictString(body.addressLine2, 0, 160, false);
    if (!addressLine2.ok) {
      return jsonResponse({ ok: false, error: 'invalid_address_line2', message: 'Address line 2 must be at most 160 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    addressLine2Val = addressLine2.value;

    const postalCode = cleanStrictString(body.postalCode, 3, 16, true);
    if (!postalCode.ok || !POSTAL_CODE_RE.test(postalCode.value)) {
      return jsonResponse({ ok: false, error: 'invalid_postal_code', message: 'Postal code must be 3 to 16 alphanumeric characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    postalCodeVal = postalCode.value;

    rawCountryCode = typeof body.countryCode === 'string' ? body.countryCode.trim().toUpperCase() : '';
    if (!COUNTRY_CODE_RE.test(rawCountryCode)) {
      return jsonResponse({ ok: false, error: 'invalid_country_code', message: 'Country code must be a 2-letter ISO code.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    const countryName = cleanStrictString(body.countryName !== undefined ? body.countryName : body.country, 2, 80, true);
    if (!countryName.ok) {
      return jsonResponse({ ok: false, error: 'invalid_country_name', message: 'Country name must be 2 to 80 characters.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    countryNameVal = countryName.value;
  }

  const phone = cleanStrictString(body.phone, 0, 20, false);
  if (!phone.ok || (phone.value && !PHONE_RE.test(phone.value))) {
    return jsonResponse({ ok: false, error: 'invalid_phone', message: 'Phone number format is invalid.' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  try {
    const nowStr = toSqliteUtc();
    const policy = await getOnboardingPolicy(db);

    // Selfie & Gov ID are optional for Male Saalik (required only for I'tikaf registration)
    // and not required for Female Saalik, so saving valid details completes the profile.
    await db.prepare(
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
           profile_completed = 1,
           updated_at = ?
       WHERE id = ?`
    ).bind(
      displayName.value,
      effectiveGender,
      addressLine1Val,
      addressLine2Val,
      city.value,
      state.value,
      postalCodeVal,
      rawCountryCode,
      countryNameVal,
      phone.value,
      nowStr,
      auth.user.id
    ).run();

    const updatedRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();

    await writeAuditLog(db, {
      actorUserId: auth.user.id,
      actorEmail: currentUser.email,
      action: 'profile.update',
      targetType: 'user',
      targetId: auth.user.id,
      details: {
        gender: effectiveGender,
        countryCode: rawCountryCode,
        state: state.value,
        city: city.value,
        profileCompleted: Boolean(updatedRow && updatedRow.profile_completed)
      },
      ipHash: await getClientIpHash(req, env)
    });

    const rbac = await resolveUserRbac(db, auth.user.id);
    return jsonResponse(
      { ok: true, user: serializeUser(updatedRow, rbac, { onboardingPolicy: policy }), onboardingPolicy: policy },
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

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const parsed = await readJsonBody(req, 4096);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const body = parsed.data;

  const confirmEmail = typeof body.confirmEmail === 'string' ? body.confirmEmail.trim().toLowerCase() : '';
  const accountEmail = String((auth.user && auth.user.email) || '').trim().toLowerCase();
  if (!confirmEmail || !accountEmail || confirmEmail !== accountEmail) {
    return jsonResponse(
      { ok: false, error: 'confirm_email_mismatch', message: 'Confirmation email must match your account email.' },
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
    const userId = auth.user.id;
    const ipHash = await getClientIpHash(req, env);

    // Atomic Last Super Admin guard inside SQL DELETE prevents TOCTOU total admin lockout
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
           OR (
             SELECT COUNT(DISTINCT u2.id)
             FROM users u2
             JOIN user_roles ur2 ON ur2.user_id = u2.id
             JOIN roles r2 ON r2.id = ur2.role_id
             LEFT JOIN role_permissions rp2 ON rp2.role_id = r2.id AND rp2.resource_id = 'AlEhsan::all'
             WHERE u2.status = 'active'
               AND u2.id != users.id
               AND (r2.resource_access = 'all' OR r2.slug = 'super_admin' OR rp2.resource_id IS NOT NULL)
           ) >= 1
         )`
    ).bind(userId).run();

    if (!delRes || !delRes.meta || Number(delRes.meta.changes) === 0) {
      const stillThere = await db.prepare('SELECT id FROM users WHERE id = ?').bind(userId).first();
      if (stillThere) {
        return jsonResponse(
          { ok: false, error: 'last_super_admin_protected', message: 'Cannot delete the last active Super Admin.' },
          409,
          req,
          env,
          getCorsHeaders(req, env, ALLOW_METHODS)
        );
      }
    }

    await revokeUserSessions(db, userId);

    await writeAuditLog(db, {
      actorUserId: null,
      actorEmail: accountEmail,
      action: 'account.self_delete',
      targetType: 'user',
      targetId: userId,
      details: { selfDeleted: true },
      ipHash
    });

    const clearCookie = buildCookie(SESSION_COOKIE, '', {
      maxAge: 0,
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
      request: req
    });

    return jsonResponse(
      { ok: true, deleted: true },
      200,
      req,
      env,
      {
        ...getCorsHeaders(req, env, ALLOW_METHODS),
        'Set-Cookie': clearCookie
      }
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}
