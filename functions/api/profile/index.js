import {
  getCorsHeaders,
  isDisallowedOrigin,
  isValidEmail,
  jsonResponse,
  readJsonBody,
  buildCookie,
  verifyCsrf,
  getClientIpHash,
  sanitizeText,
  sha256Hex
} from '../../_lib/http.js';
import {
  SESSION_COOKIE,
  ensureExtendedUsersSchema,
  getDb,
  getOnboardingPolicy,
  getPrivacyPinMeta,
  normalizeGender,
  normalizeRabtaRecency,
  normalizeSabaqLevel,
  resolveUserRbac,
  requireAuth,
  writeAuditLog,
  serializeUser,
  toSqliteUtc
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, PUT, DELETE, OPTIONS';
const POSTAL_CODE_RE = /^[A-Za-z0-9][A-Za-z0-9\s\-]{1,14}[A-Za-z0-9]$/;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const FEMALE_RESTRICTED_FIELDS = Object.freeze([
  'dob',
  'addressLine1',
  'phone',
  'whatsappNumber',
  'contactEmail'
]);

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

function parseOptionalDob(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: '' };
  }
  if (typeof raw !== 'string') return { ok: false };
  const s = raw.trim();
  if (!s) return { ok: true, value: '' };
  if (!ISO_DATE_RE.test(s)) return { ok: false };
  const [yStr, mStr, dStr] = s.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) return { ok: false };
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== (m - 1) ||
    dt.getUTCDate() !== d ||
    dt.getTime() > Date.now()
  ) {
    return { ok: false };
  }
  return { ok: true, value: s };
}

function parseOptionalItekaafCount(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: 0 };
  }
  if (typeof raw === 'boolean') return { ok: false };
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 100) {
    return { ok: false };
  }
  return { ok: true, value: n };
}

function scrubReceiptPayload(rawPayload, redactedEmail) {
  let obj = null;
  if (typeof rawPayload === 'string' && rawPayload.trim()) {
    try {
      obj = JSON.parse(rawPayload);
    } catch {
      obj = null;
    }
  } else if (rawPayload && typeof rawPayload === 'object' && !Array.isArray(rawPayload)) {
    obj = { ...rawPayload };
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return null;
  }
  obj.donorEmail = redactedEmail;
  obj.donorName = 'Deleted Member';
  obj.userId = '';
  return obj;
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
    await ensureExtendedUsersSchema(db);
    const userRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    if (!userRow) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    const [rbac, onboardingPolicy, pinMeta] = await Promise.all([
      resolveUserRbac(db, userRow.id),
      getOnboardingPolicy(db),
      getPrivacyPinMeta(db, userRow.id)
    ]);
    return jsonResponse(
      {
        ok: true,
        user: serializeUser(userRow, rbac, {
          onboardingPolicy,
          hasPrivacyPin: pinMeta.hasPrivacyPin,
          privacyPinMustChange: pinMeta.privacyPinMustChange
        }),
        onboardingPolicy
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

export async function onRequestPut(context) {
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

  const parsed = await readJsonBody(req, 24 * 1024);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  let currentUser = null;
  try {
    await ensureExtendedUsersSchema(db);
    currentUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
  if (!currentUser) {
    return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, cors);
  }

  let effectiveGender = normalizeGender(currentUser.gender);
  if (body.gender !== undefined) {
    if (body.gender === null || body.gender === '') {
      effectiveGender = '';
    } else if (typeof body.gender === 'string') {
      const trimmedGender = body.gender.trim().toLowerCase();
      if (trimmedGender === '' || trimmedGender === 'male' || trimmedGender === 'female') {
        effectiveGender = trimmedGender;
      } else {
        return jsonResponse({ ok: false, error: 'invalid_gender', message: 'Gender must be male or female.' }, 400, req, env, cors);
      }
    } else {
      return jsonResponse({ ok: false, error: 'invalid_gender', message: 'Gender must be male or female.' }, 400, req, env, cors);
    }
  }
  const isFemale = effectiveGender === 'female';

  // Strict Female privacy enforcement: reject any explicit non-empty restricted field
  if (isFemale) {
    for (let i = 0; i < FEMALE_RESTRICTED_FIELDS.length; i++) {
      const field = FEMALE_RESTRICTED_FIELDS[i];
      const rawVal = body[field];
      if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') {
        return jsonResponse(
          {
            ok: false,
            error: 'female_restricted_field',
            field,
            message: 'This field is restricted for Female Saalik accounts to protect privacy.'
          },
          400,
          req,
          env,
          cors
        );
      }
    }
  }

  const displayName = cleanStrictString(body.displayName !== undefined ? body.displayName : body.fullName, 2, 80, true);
  if (!displayName.ok) {
    return jsonResponse({ ok: false, error: 'invalid_display_name', message: 'Display name must be 2 to 80 characters.' }, 400, req, env, cors);
  }

  const city = cleanStrictString(body.city, 2, 80, true);
  if (!city.ok) {
    return jsonResponse({ ok: false, error: 'invalid_city', message: 'City must be 2 to 80 characters.' }, 400, req, env, cors);
  }

  const state = cleanStrictString(body.state, 2, 80, true);
  if (!state.ok) {
    return jsonResponse({ ok: false, error: 'invalid_state', message: 'State or province must be 2 to 80 characters.' }, 400, req, env, cors);
  }

  // Address & location fields (addressLine2, postalCode, countryCode, countryName allowed for BOTH Male & Female)
  let addressLine1Val = isFemale ? '' : String(currentUser.address_line1 || '');
  if (!isFemale && body.addressLine1 !== undefined) {
    const isBlank = body.addressLine1 === '' || body.addressLine1 === null;
    if (isBlank) {
      addressLine1Val = '';
    } else {
      const a1 = cleanStrictString(body.addressLine1, 3, 160, true);
      if (!a1.ok) {
        return jsonResponse({ ok: false, error: 'invalid_address_line1', message: 'Address line 1 must be 3 to 160 characters.' }, 400, req, env, cors);
      }
      addressLine1Val = a1.value;
    }
  }

  let addressLine2Val = String(currentUser.address_line2 || '');
  if (body.addressLine2 !== undefined) {
    const a2 = cleanStrictString(body.addressLine2, 0, 160, false);
    if (!a2.ok) {
      return jsonResponse({ ok: false, error: 'invalid_address_line2', message: 'Address line 2 must be at most 160 characters.' }, 400, req, env, cors);
    }
    addressLine2Val = a2.value;
  }

  let postalCodeVal = String(currentUser.postal_code || '');
  if (body.postalCode !== undefined) {
    const pc = cleanStrictString(body.postalCode, 0, 16, false);
    if (!pc.ok || (pc.value && (pc.value.length < 3 || !POSTAL_CODE_RE.test(pc.value)))) {
      return jsonResponse({ ok: false, error: 'invalid_postal_code', message: 'Postal code must be 3 to 16 alphanumeric characters.' }, 400, req, env, cors);
    }
    postalCodeVal = pc.value;
  }

  let countryCodeVal = String(currentUser.country_code || '').toUpperCase();
  if (body.countryCode !== undefined) {
    if (body.countryCode === null || body.countryCode === '') {
      countryCodeVal = '';
    } else if (typeof body.countryCode === 'string') {
      const cc = body.countryCode.trim().toUpperCase();
      if (cc && !COUNTRY_CODE_RE.test(cc)) {
        return jsonResponse({ ok: false, error: 'invalid_country_code', message: 'Country code must be a 2-letter ISO code.' }, 400, req, env, cors);
      }
      countryCodeVal = cc;
    } else {
      return jsonResponse({ ok: false, error: 'invalid_country_code', message: 'Country code must be a 2-letter ISO code.' }, 400, req, env, cors);
    }
  }

  let countryNameVal = String(currentUser.country_name || '');
  if (body.countryName !== undefined || body.country !== undefined) {
    const rawCn = body.countryName !== undefined ? body.countryName : body.country;
    const isBlank = rawCn === '' || rawCn === null;
    if (isBlank) {
      countryNameVal = '';
    } else {
      const cn = cleanStrictString(rawCn, 2, 80, true);
      if (!cn.ok) {
        return jsonResponse({ ok: false, error: 'invalid_country_name', message: 'Country name must be 2 to 80 characters.' }, 400, req, env, cors);
      }
      countryNameVal = cn.value;
    }
  }

  let phoneVal = isFemale ? '' : String(currentUser.phone || '');
  if (!isFemale && body.phone !== undefined) {
    const p = cleanStrictString(body.phone, 0, 20, false);
    if (!p.ok || (p.value && !PHONE_RE.test(p.value))) {
      return jsonResponse({ ok: false, error: 'invalid_phone', message: 'Phone number format is invalid.' }, 400, req, env, cors);
    }
    phoneVal = p.value;
  }

  // Extended Slide 1 & Slide 5 fields
  let fatherHusbandNameVal = String(currentUser.father_husband_name || '');
  if (body.fatherHusbandName !== undefined) {
    const res = cleanStrictString(body.fatherHusbandName, 0, 100, false);
    if (!res.ok) {
      return jsonResponse({ ok: false, error: 'invalid_father_husband_name', message: 'Father or husband name must be at most 100 characters.' }, 400, req, env, cors);
    }
    fatherHusbandNameVal = res.value;
  }

  let dobVal = isFemale ? '' : String(currentUser.dob || '');
  if (!isFemale && body.dob !== undefined) {
    const res = parseOptionalDob(body.dob);
    if (!res.ok) {
      return jsonResponse({ ok: false, error: 'invalid_dob', message: 'Date of birth must be a valid YYYY-MM-DD date.' }, 400, req, env, cors);
    }
    dobVal = res.value;
  }

  let whatsappVal = isFemale ? '' : String(currentUser.whatsapp_number || '');
  if (!isFemale && body.whatsappNumber !== undefined) {
    const res = cleanStrictString(body.whatsappNumber, 0, 20, false);
    if (!res.ok || (res.value && !PHONE_RE.test(res.value))) {
      return jsonResponse({ ok: false, error: 'invalid_whatsapp_number', message: 'WhatsApp number format is invalid.' }, 400, req, env, cors);
    }
    whatsappVal = res.value;
  }

  let contactEmailVal = isFemale ? '' : String(currentUser.contact_email || '');
  if (!isFemale && body.contactEmail !== undefined) {
    const res = cleanStrictString(body.contactEmail, 0, 160, false);
    if (!res.ok) {
      return jsonResponse({ ok: false, error: 'invalid_contact_email', message: 'Contact email format is invalid.' }, 400, req, env, cors);
    }
    const lowered = res.value.toLowerCase();
    if (lowered && !isValidEmail(lowered)) {
      return jsonResponse({ ok: false, error: 'invalid_contact_email', message: 'Contact email format is invalid.' }, 400, req, env, cors);
    }
    contactEmailVal = lowered;
  }

  let professionVal = String(currentUser.profession || '');
  if (body.profession !== undefined) {
    const res = cleanStrictString(body.profession, 0, 120, false);
    if (!res.ok) {
      return jsonResponse({ ok: false, error: 'invalid_profession', message: 'Profession must be at most 120 characters.' }, 400, req, env, cors);
    }
    professionVal = res.value;
  }

  let deeniAcademicsVal = String(currentUser.deeni_academics || '');
  if (body.deeniAcademics !== undefined) {
    const res = cleanStrictString(body.deeniAcademics, 0, 240, false);
    if (!res.ok) {
      return jsonResponse({ ok: false, error: 'invalid_deeni_academics', message: 'Deeni academics must be at most 240 characters.' }, 400, req, env, cors);
    }
    deeniAcademicsVal = res.value;
  }

  let baithWhenVal = String(currentUser.baith_when || '');
  if (body.baithWhen !== undefined) {
    const res = cleanStrictString(body.baithWhen, 0, 80, false);
    if (!res.ok) {
      return jsonResponse({ ok: false, error: 'invalid_baith_when', message: 'Baith date/year must be at most 80 characters.' }, 400, req, env, cors);
    }
    baithWhenVal = res.value;
  }

  let shaikNameVal = String(currentUser.shaik_name || '');
  if (body.shaikName !== undefined) {
    const res = cleanStrictString(body.shaikName, 0, 120, false);
    if (!res.ok) {
      return jsonResponse({ ok: false, error: 'invalid_shaik_name', message: 'Shaikh name must be at most 120 characters.' }, 400, req, env, cors);
    }
    shaikNameVal = res.value;
  }

  let itekaafCountVal = Number.isFinite(Number(currentUser.itekaaf_count)) ? Math.max(0, Math.floor(Number(currentUser.itekaaf_count))) : 0;
  if (body.itekaafCount !== undefined) {
    const res = parseOptionalItekaafCount(body.itekaafCount);
    if (!res.ok) {
      return jsonResponse({ ok: false, error: 'invalid_itekaaf_count', message: 'Itekaaf count must be an integer between 0 and 100.' }, 400, req, env, cors);
    }
    itekaafCountVal = res.value;
  }

  let sabaqLevelVal = normalizeSabaqLevel(currentUser.sabaq_level) || '';
  if (body.sabaqLevel !== undefined) {
    const norm = normalizeSabaqLevel(body.sabaqLevel);
    if (norm === null) {
      return jsonResponse({ ok: false, error: 'invalid_sabaq_level', message: 'Invalid Sabaq level selection.' }, 400, req, env, cors);
    }
    sabaqLevelVal = norm;
  }

  let rabtaMsgVal = normalizeRabtaRecency(currentUser.rabta_message_recency) || '';
  if (body.rabtaMessageRecency !== undefined) {
    const norm = normalizeRabtaRecency(body.rabtaMessageRecency);
    if (norm === null) {
      return jsonResponse({ ok: false, error: 'invalid_rabta_message_recency', message: 'Invalid Rabta message recency selection.' }, 400, req, env, cors);
    }
    rabtaMsgVal = norm;
  }

  let rabtaMulVal = normalizeRabtaRecency(currentUser.rabta_mulaakhat_recency) || '';
  if (body.rabtaMulaakhatRecency !== undefined) {
    const norm = normalizeRabtaRecency(body.rabtaMulaakhatRecency);
    if (norm === null) {
      return jsonResponse({ ok: false, error: 'invalid_rabta_mulaakhat_recency', message: 'Invalid Rabta mulaakhat recency selection.' }, 400, req, env, cors);
    }
    rabtaMulVal = norm;
  }

  try {
    const nowStr = toSqliteUtc();
    const policy = await getOnboardingPolicy(db);

    if (isFemale) {
      // Atomic Female privacy scrub + Male->Female media purge
      await db.batch([
        db.prepare('DELETE FROM user_avatars WHERE user_id = ?').bind(auth.user.id),
        db.prepare('DELETE FROM user_photos WHERE user_id = ?').bind(auth.user.id),
        db.prepare('DELETE FROM user_gov_ids WHERE user_id = ?').bind(auth.user.id),
        db.prepare(
          `UPDATE users
           SET display_name = ?,
               father_husband_name = ?,
               gender = 'female',
               dob = '',
               address_line1 = '',
               address_line2 = ?,
               city = ?,
               state = ?,
               postal_code = ?,
               country_code = ?,
               country_name = ?,
               phone = '',
               whatsapp_number = '',
               contact_email = '',
               profession = ?,
               deeni_academics = ?,
               baith_when = ?,
               shaik_name = ?,
               itekaaf_count = ?,
               sabaq_level = ?,
               rabta_message_recency = ?,
               rabta_mulaakhat_recency = ?,
               avatar_verified = 0,
               avatar_updated_at = NULL,
               avatar_meta_json = NULL,
               gov_id_uploaded = 0,
               gov_id_status = 'missing',
               gov_id_type = '',
               gov_id_last4 = '',
               gov_id_updated_at = NULL,
               photo_uploaded = 0,
               photo_updated_at = NULL,
               profile_completed = 1,
               updated_at = ?
           WHERE id = ?`
        ).bind(
          displayName.value,
          fatherHusbandNameVal,
          addressLine2Val,
          city.value,
          state.value,
          postalCodeVal,
          countryCodeVal,
          countryNameVal,
          professionVal,
          deeniAcademicsVal,
          baithWhenVal,
          shaikNameVal,
          itekaafCountVal,
          sabaqLevelVal,
          rabtaMsgVal,
          rabtaMulVal,
          nowStr,
          auth.user.id
        )
      ]);
    } else {
      await db.prepare(
        `UPDATE users
         SET display_name = ?,
             father_husband_name = ?,
             gender = ?,
             dob = ?,
             address_line1 = ?,
             address_line2 = ?,
             city = ?,
             state = ?,
             postal_code = ?,
             country_code = ?,
             country_name = ?,
             phone = ?,
             whatsapp_number = ?,
             contact_email = ?,
             profession = ?,
             deeni_academics = ?,
             baith_when = ?,
             shaik_name = ?,
             itekaaf_count = ?,
             sabaq_level = ?,
             rabta_message_recency = ?,
             rabta_mulaakhat_recency = ?,
             profile_completed = 1,
             updated_at = ?
         WHERE id = ?`
      ).bind(
        displayName.value,
        fatherHusbandNameVal,
        effectiveGender,
        dobVal,
        addressLine1Val,
        addressLine2Val,
        city.value,
        state.value,
        postalCodeVal,
        countryCodeVal,
        countryNameVal,
        phoneVal,
        whatsappVal,
        contactEmailVal,
        professionVal,
        deeniAcademicsVal,
        baithWhenVal,
        shaikNameVal,
        itekaafCountVal,
        sabaqLevelVal,
        rabtaMsgVal,
        rabtaMulVal,
        nowStr,
        auth.user.id
      ).run();
    }

    const updatedRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();

    await writeAuditLog(db, {
      actorUserId: auth.user.id,
      actorEmail: currentUser.email,
      action: 'profile.update',
      targetType: 'user',
      targetId: auth.user.id,
      details: {
        gender: effectiveGender,
        countryCode: countryCodeVal,
        state: state.value,
        city: city.value,
        sabaqLevel: sabaqLevelVal,
        femalePrivacyPurged: isFemale,
        profileCompleted: Boolean(updatedRow && updatedRow.profile_completed)
      },
      ipHash: await getClientIpHash(req, env)
    });

    const [rbac, pinMeta] = await Promise.all([
      resolveUserRbac(db, auth.user.id),
      getPrivacyPinMeta(db, auth.user.id)
    ]);
    return jsonResponse(
      {
        ok: true,
        user: serializeUser(updatedRow, rbac, {
          onboardingPolicy: policy,
          hasPrivacyPin: pinMeta.hasPrivacyPin,
          privacyPinMustChange: pinMeta.privacyPinMustChange
        }),
        onboardingPolicy: policy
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

export async function onRequestDelete(context) {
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

  const parsed = await readJsonBody(req, 4096);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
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
      cors
    );
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    await ensureExtendedUsersSchema(db);
    const userId = auth.user.id;
    const ipHash = await getClientIpHash(req, env);
    const emailHash = await sha256Hex(accountEmail);
    const hash8 = emailHash.slice(0, 8);
    const redactedEmail = 'deleted_' + hash8 + '@redacted.invalid';

    const tablesRes = await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
    const existingTables = new Set(
      (Array.isArray(tablesRes && tablesRes.results) ? tablesRes.results : [])
        .map((t) => String(t && t.name ? t.name : ''))
    );

    // Collect user's receipts in D1 before atomic deletion so financial totals remain intact while PII is scrubbed
    let d1ReceiptRows = [];
    if (existingTables.has('receipts_store')) {
      try {
        const rRes = await db
          .prepare(
            `SELECT id, payload_json
             FROM receipts_store
             WHERE lower(trim(donor_email)) = ?
                OR json_extract(payload_json, '$.userId') = ?`
          )
          .bind(accountEmail, userId)
          .all();
        d1ReceiptRows = Array.isArray(rRes && rRes.results) ? rRes.results : [];
      } catch {
        const rRes = await db
          .prepare('SELECT id, payload_json FROM receipts_store WHERE lower(trim(donor_email)) = ?')
          .bind(accountEmail)
          .all();
        d1ReceiptRows = Array.isArray(rRes && rRes.results) ? rRes.results : [];
      }
    }

    // Statement 0: Atomic Last Super Admin guard inside SQL DELETE prevents TOCTOU lockout.
    // Subsequent statements execute ONLY if users row was actually deleted (NOT EXISTS guard).
    const stmts = [
      db.prepare(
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
      ).bind(userId)
    ];

    const childUserTables = [
      'user_avatars',
      'user_gov_ids',
      'user_photos',
      'user_privacy_pins',
      'user_message_states',
      'user_receipt_states',
      'user_messages',
      'mulaakhat_queue',
      'rabta_logs',
      'khidmat_volunteers',
      'sulooq_questions',
      'user_roles',
      'sessions'
    ];
    for (let i = 0; i < childUserTables.length; i++) {
      const tbl = childUserTables[i];
      if (!existingTables.has(tbl)) continue;
      stmts.push(
        db.prepare(`DELETE FROM ${tbl} WHERE user_id = ? AND NOT EXISTS (SELECT 1 FROM users WHERE id = ?)`)
          .bind(userId, userId)
      );
    }

    const d1ReceiptIds = [];
    for (let i = 0; i < d1ReceiptRows.length; i++) {
      const rr = d1ReceiptRows[i];
      if (!rr || !rr.id) continue;
      d1ReceiptIds.push(rr.id);
      const scrubbed = scrubReceiptPayload(rr.payload_json, redactedEmail);
      if (scrubbed) {
        stmts.push(
          db.prepare(
            `UPDATE receipts_store
             SET donor_email = ?, payload_json = ?
             WHERE id = ? AND NOT EXISTS (SELECT 1 FROM users WHERE id = ?)`
          ).bind(redactedEmail, JSON.stringify(scrubbed), rr.id, userId)
        );
      } else {
        stmts.push(
          db.prepare(
            `UPDATE receipts_store
             SET donor_email = ?
             WHERE id = ? AND NOT EXISTS (SELECT 1 FROM users WHERE id = ?)`
          ).bind(redactedEmail, rr.id, userId)
        );
      }
    }

    // Pseudonymize deleted user's email in audit_logs
    if (existingTables.has('audit_logs')) {
      stmts.push(
        db.prepare(
          `UPDATE audit_logs
           SET actor_email = ?, actor_user_id = NULL
           WHERE (lower(trim(actor_email)) = ? OR actor_user_id = ?)
             AND NOT EXISTS (SELECT 1 FROM users WHERE id = ?)`
        ).bind(redactedEmail, accountEmail, userId, userId)
      );
    }

    const batchResults = await db.batch(stmts);
    const delChanges = batchResults && batchResults[0] && batchResults[0].meta
      ? Number(batchResults[0].meta.changes)
      : 0;

    if (delChanges === 0) {
      const stillThere = await db.prepare('SELECT id FROM users WHERE id = ?').bind(userId).first();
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

    // Anonymize KV receipts (RECEIPTS_KV and/or AE_KV)
    const kvTargets = [];
    if (env && env.RECEIPTS_KV) kvTargets.push(env.RECEIPTS_KV);
    if (env && env.AE_KV && env.AE_KV !== env.RECEIPTS_KV) kvTargets.push(env.AE_KV);

    for (let k = 0; k < kvTargets.length; k++) {
      const kv = kvTargets[k];
      try {
        const emailKey = 'rcpt:email:' + accountEmail;
        const emIdsRaw = await kv.get(emailKey, 'json');
        const idSet = new Set(d1ReceiptIds);
        if (Array.isArray(emIdsRaw)) {
          for (let i = 0; i < emIdsRaw.length; i++) {
            if (typeof emIdsRaw[i] === 'string' && emIdsRaw[i]) {
              idSet.add(emIdsRaw[i]);
            }
          }
        }
        await kv.delete(emailKey);
        for (const rid of idSet) {
          const kvRec = await kv.get('rcpt:' + rid, 'json');
          if (!kvRec) continue;
          const scrubbed = scrubReceiptPayload(kvRec, redactedEmail);
          if (scrubbed) {
            await kv.put('rcpt:' + rid, JSON.stringify(scrubbed));
          }
        }
      } catch {
        // Non-fatal KV anonymization fallback
      }
    }

    // Log self-deletion using pseudonymized email only (never raw deleted email)
    await writeAuditLog(db, {
      actorUserId: null,
      actorEmail: redactedEmail,
      action: 'account.self_delete',
      targetType: 'user',
      targetId: userId,
      details: { selfDeleted: true, accountHash: hash8 },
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
        ...cors,
        'Set-Cookie': clearCookie
      }
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
