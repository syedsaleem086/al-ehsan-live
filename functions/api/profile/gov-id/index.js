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
  getOnboardingPolicy,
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
  validateClarityMetrics,
  verifyGovIdExtractionToken
} from '../../../_lib/gov_id_parser.js';

const ALLOW_METHODS = 'GET, POST, DELETE, OPTIONS';
const MAX_JSON_BYTES = 1350 * 1024;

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
    const rawStored = safeParseJson(row.extracted_json);
    const extracted = createEmptyExtracted(rawStored);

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

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  const policy = await getOnboardingPolicy(db);
  if (!policy.requireGovId) {
    return jsonResponse(
      {
        ok: false,
        error: 'gov_id_disabled',
        message: 'Government ID verification is currently disabled by the administrator.'
      },
      403,
      req,
      env,
      cors
    );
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

  // Validate clarity metrics cross-checked against actual server-parsed JPEG/WebP pixel dimensions
  const clarity = validateClarityMetrics(body.clarityMetrics, { width: frontImg.width, height: frontImg.height });
  if (!clarity.ok) {
    return jsonResponse({ ok: false, error: clarity.error, message: clarity.message }, clarity.status, req, env, cors);
  }

  if (backImg && body.backClarityMetrics && typeof body.backClarityMetrics === 'object') {
    const backClarity = validateClarityMetrics(body.backClarityMetrics, { width: backImg.width, height: backImg.height });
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

  // Check optional server-signed extraction attestation token bound to (userId, frontSha256, backSha256)
  const tokenCheck = await verifyGovIdExtractionToken(env, body.extractionToken, {
    userId: auth.user.id,
    frontSha256: frontImg.sha256,
    backSha256: backImg ? backImg.sha256 : ''
  });

  // Never allow client-supplied body.extracted, ocrText, or unsigned qrPayload to bypass server-side AI verification
  let serverAiExtracted = null;
  let serverAiVerified = tokenCheck.aiVerified;

  if (!serverAiVerified && env && env.AI && typeof env.AI.run === 'function') {
    if (backImg) {
      const [backAi, frontAi] = await Promise.all([
        extractGovIdWithWorkersAI(env, backImg.bytes, backImg.mimeType),
        extractGovIdWithWorkersAI(env, frontImg.bytes, frontImg.mimeType)
      ]);
      const frontNotId = frontAi && frontAi.isGovId === false;
      const backNotId = backAi && backAi.isGovId === false;
      if (frontNotId && (!backAi || backNotId)) {
        return jsonResponse(
          { ok: false, error: 'not_a_government_id', message: 'Image does not appear to be a valid Government ID.' },
          400,
          req,
          env,
          cors
        );
      }
      if ((frontAi && frontAi.isClear === false) || (backAi && backAi.isClear === false)) {
        const issue = (frontAi && frontAi.clarityIssue) || (backAi && backAi.clarityIssue) ||
          'Government ID image is not clear enough to read.';
        return jsonResponse(
          { ok: false, error: 'gov_id_not_clear', message: issue },
          400,
          req,
          env,
          cors
        );
      }
      if (backAi || frontAi) {
        serverAiVerified = true;
        const addressFirst = mergeExtractedGovId(backAi, frontAi);
        const identityFirst = mergeExtractedGovId(frontAi, backAi);
        serverAiExtracted = createEmptyExtracted({
          ...addressFirst,
          idType: identityFirst.idType !== 'other_gov_id' ? identityFirst.idType : addressFirst.idType,
          idLast4: identityFirst.idLast4 || addressFirst.idLast4,
          fullName: identityFirst.fullName || addressFirst.fullName
        });
      }
    } else {
      const frontAi = await extractGovIdWithWorkersAI(env, frontImg.bytes, frontImg.mimeType);
      if (frontAi) {
        if (frontAi.isGovId === false) {
          return jsonResponse(
            { ok: false, error: 'not_a_government_id', message: 'Image does not appear to be a valid Government ID.' },
            400,
            req,
            env,
            cors
          );
        }
        if (frontAi.isClear === false) {
          return jsonResponse(
            {
              ok: false,
              error: 'gov_id_not_clear',
              message: frontAi.clarityIssue || 'Government ID image is not clear enough to read.'
            },
            400,
            req,
            env,
            cors
          );
        }
        serverAiVerified = true;
        serverAiExtracted = frontAi;
      }
    }
  }

  // Server-extracted fields take strict precedence; unsigned QR / OCR / client-supplied extracted are strictly sanitized unverified hints
  let extracted = serverAiExtracted ? createEmptyExtracted(serverAiExtracted) : createEmptyExtracted();
  let clientAssisted = false;

  const qrPayload = typeof body.qrPayload === 'string' ? body.qrPayload.trim() : '';
  if (qrPayload) {
    const qrParsed = parseAadhaarQrXml(qrPayload);
    if (qrParsed) {
      extracted = mergeExtractedGovId(extracted, qrParsed);
      clientAssisted = true;
    }
  }

  const ocrText = typeof body.ocrText === 'string' ? body.ocrText.trim() : '';
  if (ocrText) {
    const ocrParsed = parseAddressFromRawText(ocrText);
    if (ocrParsed && ocrParsed.parsedFieldsCount > 0) {
      extracted = mergeExtractedGovId(extracted, ocrParsed);
      clientAssisted = true;
    }
  }

  if (body.extracted && typeof body.extracted === 'object' && !Array.isArray(body.extracted)) {
    const sanitizedClientHint = createEmptyExtracted(body.extracted);
    if (sanitizedClientHint.parsedFieldsCount > 0) {
      // Only fill fields not already extracted by server AI/parsers
      extracted = mergeExtractedGovId(extracted, sanitizedClientHint);
      clientAssisted = true;
    }
  }

  const idType = normalizeGovIdType(
    (serverAiExtracted && serverAiExtracted.idType !== 'other_gov_id')
      ? serverAiExtracted.idType
      : ((typeof body.idType === 'string' && body.idType.trim()) ? body.idType : extracted.idType)
  );
  const idLast4 = sanitizeIdLast4(
    (serverAiExtracted && serverAiExtracted.idLast4)
      ? serverAiExtracted.idLast4
      : ((body.idLast4 !== undefined && body.idLast4 !== null && String(body.idLast4).trim() !== '')
          ? body.idLast4
          : extracted.idLast4)
  );
  extracted = createEmptyExtracted({
    ...extracted,
    idType,
    idLast4
  });

  // Record explicit provenance in stored extracted_json so human reviewers see verification source clearly
  const storedExtracted = {
    ...extracted,
    serverAiVerified,
    clientAssisted,
    qrSignatureVerified: false,
    claritySource: 'client_metrics_server_dims_verified',
    serverDimensions: {
      front: { width: frontImg.width, height: frontImg.height },
      back: backImg ? { width: backImg.width, height: backImg.height } : null
    },
    verificationSource: serverAiVerified
      ? 'workers_ai_pending_admin_review'
      : 'client_assisted_unverified_pending_admin_review'
  };

  try {
    const currentUser = await db.prepare('SELECT id, email FROM users WHERE id = ?').bind(auth.user.id).first();
    if (!currentUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, cors);
    }

    const nowStr = toSqliteUtc();
    const totalByteSize = frontImg.byteSize + (backImg ? backImg.byteSize : 0);
    const extractedJson = JSON.stringify(storedExtracted);
    const needSelfie = policy.requireSelfie && !auth.isSuperAdmin ? 1 : 0;

    // Atomic batch + SQL-computed profile_completed eliminates TOCTOU races across concurrent profile/selfie/gov-id writes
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
             profile_completed = CASE
               WHEN (? = 0 OR avatar_verified = 1)
                 AND length(trim(display_name)) BETWEEN 2 AND 80
                 AND length(trim(address_line1)) BETWEEN 3 AND 160
                 AND length(trim(city)) BETWEEN 2 AND 80
                 AND length(trim(state)) BETWEEN 2 AND 80
                 AND length(trim(postal_code)) BETWEEN 3 AND 16
                 AND length(trim(country_code)) = 2
               THEN 1 ELSE 0 END,
             updated_at = ?
         WHERE id = ?`
      ).bind(
        idType,
        idLast4,
        nowStr,
        needSelfie,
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
        frontDimensions: { width: frontImg.width, height: frontImg.height },
        clarityScore: clarity.clarityScore,
        serverAiVerified,
        clientAssisted,
        sha256: frontImg.sha256,
        parsedFieldsCount: extracted.parsedFieldsCount
      },
      ipHash: await getClientIpHash(req, env)
    });

    const updatedRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    const rbac = await resolveUserRbac(db, auth.user.id);
    const user = serializeUser(updatedRow, rbac, { onboardingPolicy: policy });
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
          serverAiVerified,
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
    const currentUser = await db.prepare('SELECT id, email FROM users WHERE id = ?').bind(auth.user.id).first();
    if (!currentUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, cors);
    }

    const nowStr = toSqliteUtc();
    const policy = await getOnboardingPolicy(db);
    const needSelfie = policy.requireSelfie && !auth.isSuperAdmin ? 1 : 0;
    const needGovId = policy.requireGovId && !auth.isSuperAdmin ? 1 : 0;

    await db.batch([
      db.prepare('DELETE FROM user_gov_ids WHERE user_id = ?').bind(auth.user.id),
      db.prepare(
        `UPDATE users
         SET gov_id_uploaded = 0,
             gov_id_status = 'missing',
             gov_id_type = '',
             gov_id_last4 = '',
             gov_id_updated_at = NULL,
             profile_completed = CASE
               WHEN ? = 0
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
      ).bind(needGovId, needSelfie, nowStr, auth.user.id)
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
      { ok: true, user: serializeUser(updatedRow, rbac, { onboardingPolicy: policy }) },
      200,
      req,
      env,
      cors
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
