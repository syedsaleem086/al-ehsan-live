import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf
} from '../../../_lib/http.js';
import {
  getDb,
  requireAuth,
  resolveUserRbac,
  serializeUser,
  toSqliteUtc,
  writeAuditLog
} from '../../../_lib/auth.js';
import {
  createEmptyExtracted,
  extractGovIdWithWorkersAI,
  mergeExtractedGovId,
  normalizeGovIdType,
  parseAadhaarQrXml,
  parseAddressFromRawText,
  sanitizeIdLast4,
  validateAndDecodeIdImage,
  validateClarityMetrics
} from '../../../_lib/gov_id_parser.js';

const ALLOW_METHODS = 'GET, POST, DELETE, OPTIONS';
const MAX_JSON_BYTES = 950 * 1024;
const POSTAL_CODE_RE = /^[A-Za-z0-9][A-Za-z0-9\s\-]{1,14}[A-Za-z0-9]$/;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;

function hasValidRequiredAddressFields(userRow) {
  if (!userRow) return false;
  const dn = String(userRow.display_name || '').trim();
  const a1 = String(userRow.address_line1 || '').trim();
  const city = String(userRow.city || '').trim();
  const state = String(userRow.state || '').trim();
  const pc = String(userRow.postal_code || '').trim();
  const cc = String(userRow.country_code || '').trim().toUpperCase();
  return (
    dn.length >= 2 && dn.length <= 80 &&
    a1.length >= 3 && a1.length <= 160 &&
    city.length >= 2 && city.length <= 80 &&
    state.length >= 2 && state.length <= 80 &&
    pc.length >= 3 && pc.length <= 16 && POSTAL_CODE_RE.test(pc) &&
    COUNTRY_CODE_RE.test(cc)
  );
}

function safeParseJson(str) {
  if (typeof str !== 'string' || !str.trim()) return {};
  try {
    const parsed = JSON.parse(str);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function buildGovIdImageUrl(userId, side, version) {
  return '/api/profile/gov-id/image/' + encodeURIComponent(userId) +
    '?side=' + (side === 'back' ? 'back' : 'front') +
    '&v=' + encodeURIComponent(version || '1');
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

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const row = await db
      .prepare(
        `SELECT
           user_id,
           id_type,
           id_last4,
           mime_type,
           byte_size,
           clarity_score,
           extracted_json,
           verification_status,
           rejection_reason,
           reviewed_at,
           updated_at,
           (back_data_base64 IS NOT NULL AND back_data_base64 != '') AS has_back_image
         FROM user_gov_ids
         WHERE user_id = ?
         LIMIT 1`
      )
      .bind(auth.user.id)
      .first();

    if (!row) {
      return jsonResponse({ ok: true, uploaded: false, govId: null }, 200, req, env, cors);
    }

    const hasBackImage = Boolean(row.has_back_image);
    const frontImageUrl = buildGovIdImageUrl(row.user_id, 'front', row.updated_at);
    const backImageUrl = hasBackImage ? buildGovIdImageUrl(row.user_id, 'back', row.updated_at) : null;
    const extracted = createEmptyExtracted(safeParseJson(row.extracted_json));

    return jsonResponse(
      {
        ok: true,
        uploaded: true,
        govId: {
          idType: normalizeGovIdType(row.id_type),
          idLast4: sanitizeIdLast4(row.id_last4),
          verificationStatus: row.verification_status || 'pending_review',
          status: row.verification_status || 'pending_review',
          rejectionReason: row.rejection_reason || '',
          clarityScore: Number(row.clarity_score) || 0,
          extracted,
          hasBackImage,
          frontImageUrl,
          backImageUrl,
          imageUrl: frontImageUrl,
          byteSize: Number(row.byte_size) || 0,
          mimeType: row.mime_type || 'image/jpeg',
          reviewedAt: row.reviewed_at || null,
          updatedAt: row.updated_at || null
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

export async function onRequestPost(context) {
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

  const parsed = await readJsonBody(req, MAX_JSON_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const imageDataUrl = typeof body.imageDataUrl === 'string'
    ? body.imageDataUrl
    : (typeof body.dataUrl === 'string' ? body.dataUrl : '');
  const frontImg = await validateAndDecodeIdImage(imageDataUrl);
  if (!frontImg.ok) {
    return jsonResponse({ ok: false, error: frontImg.error, message: frontImg.message }, frontImg.status, req, env, cors);
  }

  let backImg = null;
  if (typeof body.backImageDataUrl === 'string' && body.backImageDataUrl.trim()) {
    const backRes = await validateAndDecodeIdImage(body.backImageDataUrl);
    if (!backRes.ok) {
      return jsonResponse({ ok: false, error: backRes.error, message: 'Back side: ' + backRes.message }, backRes.status, req, env, cors);
    }
    backImg = backRes;
  }

  const clarity = validateClarityMetrics(body.clarityMetrics);
  if (!clarity.ok) {
    return jsonResponse({ ok: false, error: clarity.error, message: clarity.message }, clarity.status, req, env, cors);
  }

  if (body.backClarityMetrics && typeof body.backClarityMetrics === 'object') {
    const backClarity = validateClarityMetrics(body.backClarityMetrics);
    if (!backClarity.ok) {
      return jsonResponse(
        { ok: false, error: backClarity.error, message: 'Back side: ' + backClarity.message },
        backClarity.status,
        req,
        env,
        cors
      );
    }
  }

  // Build sanitized extracted payload from passed extracted + qrPayload + ocrText + optional Workers AI
  const passedExtracted = (body.extracted && typeof body.extracted === 'object' && !Array.isArray(body.extracted))
    ? createEmptyExtracted(body.extracted)
    : null;
  let extracted = passedExtracted ? passedExtracted : createEmptyExtracted();

  const qrPayload = typeof body.qrPayload === 'string' ? body.qrPayload.trim() : '';
  if (qrPayload) {
    const qrParsed = parseAadhaarQrXml(qrPayload);
    if (qrParsed) {
      extracted = mergeExtractedGovId(qrParsed, extracted);
    }
  }

  const ocrText = typeof body.ocrText === 'string' ? body.ocrText.trim() : '';
  if (ocrText) {
    const ocrParsed = parseAddressFromRawText(ocrText);
    if (ocrParsed && ocrParsed.parsedFieldsCount > 0) {
      extracted = mergeExtractedGovId(extracted, ocrParsed);
    }
  }

  if (!passedExtracted && extracted.parsedFieldsCount === 0 && env && env.AI && typeof env.AI.run === 'function') {
    const aiTarget = backImg || frontImg;
    const aiRes = await extractGovIdWithWorkersAI(env, aiTarget.bytes, aiTarget.mimeType);
    if (aiRes) {
      if (aiRes.isGovId === false) {
        return jsonResponse(
          { ok: false, error: 'not_a_government_id', message: 'Image does not appear to be a valid Government ID.' },
          400,
          req,
          env,
          cors
        );
      }
      if (aiRes.isClear === false) {
        return jsonResponse(
          {
            ok: false,
            error: 'gov_id_not_clear',
            message: aiRes.clarityIssue || 'Government ID image is not clear enough to read.'
          },
          400,
          req,
          env,
          cors
        );
      }
      extracted = mergeExtractedGovId(extracted, aiRes);
    }
  }

  const idType = normalizeGovIdType(
    (typeof body.idType === 'string' && body.idType.trim()) ? body.idType : extracted.idType
  );
  const idLast4 = sanitizeIdLast4(
    (body.idLast4 !== undefined && body.idLast4 !== null && String(body.idLast4).trim() !== '')
      ? body.idLast4
      : extracted.idLast4
  );
  extracted = createEmptyExtracted({
    ...extracted,
    idType,
    idLast4
  });

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const currentUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    if (!currentUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, cors);
    }

    const nowStr = toSqliteUtc();
    const totalByteSize = frontImg.byteSize + (backImg ? backImg.byteSize : 0);
    const extractedJson = JSON.stringify(extracted);
    const profileCompleted = (
      Number(currentUser.avatar_verified) === 1 &&
      hasValidRequiredAddressFields(currentUser)
    ) ? 1 : 0;

    await db.batch([
      db.prepare(
        `INSERT INTO user_gov_ids (
           user_id, id_type, id_last4, mime_type, data_base64, back_data_base64,
           byte_size, sha256, clarity_score, extracted_json,
           verification_status, rejection_reason, reviewed_by, reviewed_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', '', NULL, NULL, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           id_type = excluded.id_type,
           id_last4 = excluded.id_last4,
           mime_type = excluded.mime_type,
           data_base64 = excluded.data_base64,
           back_data_base64 = excluded.back_data_base64,
           byte_size = excluded.byte_size,
           sha256 = excluded.sha256,
           clarity_score = excluded.clarity_score,
           extracted_json = excluded.extracted_json,
           verification_status = 'pending_review',
           rejection_reason = '',
           reviewed_by = NULL,
           reviewed_at = NULL,
           updated_at = excluded.updated_at`
      ).bind(
        auth.user.id,
        idType,
        idLast4,
        frontImg.mimeType,
        frontImg.base64,
        backImg ? backImg.base64 : null,
        totalByteSize,
        frontImg.sha256,
        clarity.clarityScore,
        extractedJson,
        nowStr
      ),
      db.prepare(
        `UPDATE users
         SET gov_id_uploaded = 1,
             gov_id_status = 'pending_review',
             gov_id_type = ?,
             gov_id_last4 = ?,
             gov_id_updated_at = ?,
             profile_completed = ?,
             updated_at = ?
         WHERE id = ?`
      ).bind(
        idType,
        idLast4,
        nowStr,
        profileCompleted,
        nowStr,
        auth.user.id
      )
    ]);

    await writeAuditLog(db, {
      actorUserId: auth.user.id,
      actorEmail: currentUser.email,
      action: 'profile.gov_id_uploaded',
      targetType: 'user_gov_id',
      targetId: auth.user.id,
      details: {
        idType,
        idLast4,
        hasBackImage: Boolean(backImg),
        byteSize: totalByteSize,
        clarityScore: clarity.clarityScore,
        sha256: frontImg.sha256,
        parsedFieldsCount: extracted.parsedFieldsCount
      },
      ipHash: await getClientIpHash(req, env)
    });

    const updatedRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    const rbac = await resolveUserRbac(db, auth.user.id);
    const user = serializeUser(updatedRow, rbac);
    const frontImageUrl = buildGovIdImageUrl(auth.user.id, 'front', nowStr);
    const backImageUrl = backImg ? buildGovIdImageUrl(auth.user.id, 'back', nowStr) : null;

    return jsonResponse(
      {
        ok: true,
        user,
        govId: {
          idType,
          idLast4,
          status: 'pending_review',
          verificationStatus: 'pending_review',
          clarityScore: clarity.clarityScore,
          hasBackImage: Boolean(backImg),
          frontImageUrl,
          backImageUrl,
          extracted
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

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const currentUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    if (!currentUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, cors);
    }

    const nowStr = toSqliteUtc();
    await db.batch([
      db.prepare('DELETE FROM user_gov_ids WHERE user_id = ?').bind(auth.user.id),
      db.prepare(
        `UPDATE users
         SET gov_id_uploaded = 0,
             gov_id_status = 'missing',
             gov_id_type = '',
             gov_id_last4 = '',
             gov_id_updated_at = NULL,
             profile_completed = 0,
             updated_at = ?
         WHERE id = ?`
      ).bind(nowStr, auth.user.id)
    ]);

    await writeAuditLog(db, {
      actorUserId: auth.user.id,
      actorEmail: currentUser.email,
      action: 'profile.gov_id_removed',
      targetType: 'user_gov_id',
      targetId: auth.user.id,
      details: { removed: true },
      ipHash: await getClientIpHash(req, env)
    });

    const updatedRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    const rbac = await resolveUserRbac(db, auth.user.id);
    return jsonResponse(
      { ok: true, user: serializeUser(updatedRow, rbac) },
      200,
      req,
      env,
      cors
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
