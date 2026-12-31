import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf,
  sha256Hex,
  getClientIpHash
} from '../../_lib/http.js';
import {
  getDb,
  getOnboardingPolicy,
  resolveUserRbac,
  requireAuth,
  writeAuditLog,
  serializeUser,
  toSqliteUtc
} from '../../_lib/auth.js';
import {
  decodeBase64ToBytes,
  detectImageMimeFromBytes,
  parseImageDimensions
} from '../../_lib/gov_id_parser.js';

const ALLOW_METHODS = 'POST, DELETE, OPTIONS';
const MAX_JSON_BYTES = 200 * 1024;
const MIN_IMAGE_BYTES = 1500;
const MAX_IMAGE_BYTES = 120 * 1024;
const MAX_CAPTURE_SKEW_MS = 120 * 1000;
const DATA_URL_RE = /^data:(image\/jpeg|image\/webp);base64,([A-Za-z0-9+/=]+)$/;

async function verifySelfieFaceWithWorkersAI(env, imageBytes) {
  if (!env || !env.AI || typeof env.AI.run !== 'function' || !imageBytes || !imageBytes.byteLength) {
    return null;
  }
  const prompt = [
    'Inspect this selfie photo and return STRICT JSON ONLY (no markdown, no extra text):',
    '{"isHumanFace": true, "faceCount": 1, "isClear": true}',
    'Set isHumanFace=false if the image is blank, an object, an animal, text, cartoon, or clearly not a real human face.'
  ].join('\n');
  const model = '@cf/meta/llama-3.2-11b-vision-instruct';
  try {
    const raw = await env.AI.run(model, {
      messages: [{ role: 'user', content: prompt }],
      image: Array.from(imageBytes),
      max_tokens: 80
    });
    const text = typeof raw === 'string'
      ? raw
      : (raw && typeof raw.response === 'string' ? raw.response : '');
    const s = text.indexOf('{');
    const e = text.lastIndexOf('}');
    if (s < 0 || e <= s) return null;
    const parsed = JSON.parse(text.slice(s, e + 1));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return {
      isHumanFace: parsed.isHumanFace !== false,
      faceCount: Number.isFinite(Number(parsed.faceCount)) ? Number(parsed.faceCount) : 1,
      isClear: parsed.isClear !== false
    };
  } catch {
    return null;
  }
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
  if (!policy.requireSelfie) {
    return jsonResponse(
      {
        ok: false,
        error: 'selfie_disabled',
        message: 'Live selfie verification is currently disabled by the administrator.'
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

  // Support both canonical { captureMode, faceVerification, imageDataUrl }
  // and frontend capture envelope { dataUrl, width, height, meta } with identical strict rules
  const fv = (body.faceVerification && typeof body.faceVerification === 'object' && !Array.isArray(body.faceVerification))
    ? body.faceVerification
    : ((body.meta && typeof body.meta === 'object' && !Array.isArray(body.meta)) ? body.meta : null);

  const captureMode = body.captureMode !== undefined ? body.captureMode : (fv ? fv.captureMode : undefined);
  if (captureMode !== 'live_selfie') {
    return jsonResponse(
      { ok: false, error: 'selfie_only_required', message: 'Only live front-camera selfies are accepted.' },
      400,
      req,
      env,
      cors
    );
  }

  if (!fv) {
    return jsonResponse(
      { ok: false, error: 'human_face_not_verified', message: 'Face verification metadata is required.' },
      400,
      req,
      env,
      cors
    );
  }

  if (fv.faceCount !== 1) {
    return jsonResponse(
      { ok: false, error: 'single_face_required', message: 'Exactly one human face must be visible.' },
      400,
      req,
      env,
      cors
    );
  }

  if (typeof fv.score !== 'number' || !Number.isFinite(fv.score) || fv.score < 0.72 || fv.score > 1.0) {
    return jsonResponse(
      { ok: false, error: 'face_confidence_too_low', message: 'Face detection confidence score is too low.' },
      400,
      req,
      env,
      cors
    );
  }

  if (fv.landmarksValid !== true || fv.anatomyValid !== true) {
    return jsonResponse(
      { ok: false, error: 'human_face_not_verified', message: 'Human facial landmarks and anatomy could not be verified.' },
      400,
      req,
      env,
      cors
    );
  }

  if (typeof fv.livenessFrames !== 'number' || !Number.isFinite(fv.livenessFrames) || fv.livenessFrames < 3) {
    return jsonResponse(
      { ok: false, error: 'liveness_check_required', message: 'At least 3 live verification frames are required.' },
      400,
      req,
      env,
      cors
    );
  }

  const capturedAtMs = typeof fv.capturedAt === 'number'
    ? fv.capturedAt
    : (typeof fv.capturedAt === 'string' ? Date.parse(fv.capturedAt) : NaN);
  if (!Number.isFinite(capturedAtMs) || Math.abs(Date.now() - capturedAtMs) > MAX_CAPTURE_SKEW_MS) {
    return jsonResponse(
      { ok: false, error: 'stale_selfie_capture', message: 'Selfie capture timestamp expired. Please retake your selfie.' },
      400,
      req,
      env,
      cors
    );
  }

  const widthVal = fv.width !== undefined ? fv.width : body.width;
  const heightVal = fv.height !== undefined ? fv.height : body.height;
  if (
    typeof widthVal !== 'number' || !Number.isFinite(widthVal) || widthVal < 160 || widthVal > 512 ||
    typeof heightVal !== 'number' || !Number.isFinite(heightVal) || heightVal < 160 || heightVal > 512
  ) {
    return jsonResponse(
      { ok: false, error: 'invalid_image_dimensions', message: 'Selfie dimensions must be between 160x160 and 512x512.' },
      400,
      req,
      env,
      cors
    );
  }

  const imageDataUrl = typeof body.imageDataUrl === 'string'
    ? body.imageDataUrl.trim()
    : (typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '');
  const match = DATA_URL_RE.exec(imageDataUrl);
  if (!match) {
    return jsonResponse(
      { ok: false, error: 'invalid_image_format', message: 'Only JPEG or WebP selfie images are allowed.' },
      400,
      req,
      env,
      cors
    );
  }

  const mimeType = match[1];
  const b64 = match[2];

  let bytes;
  try {
    bytes = decodeBase64ToBytes(b64);
  } catch {
    return jsonResponse(
      { ok: false, error: 'invalid_image_format', message: 'Malformed base64 image payload.' },
      400,
      req,
      env,
      cors
    );
  }

  if (bytes.byteLength < MIN_IMAGE_BYTES) {
    return jsonResponse(
      { ok: false, error: 'image_too_small', message: 'Selfie image is too small or blank.' },
      400,
      req,
      env,
      cors
    );
  }

  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    return jsonResponse(
      { ok: false, error: 'image_too_large', message: 'Selfie image exceeds 120 KB limit.' },
      413,
      req,
      env,
      cors
    );
  }

  const detectedMime = detectImageMimeFromBytes(bytes);
  if (detectedMime !== mimeType) {
    return jsonResponse(
      { ok: false, error: 'invalid_image_magic_bytes', message: 'Image bytes do not match declared format.' },
      400,
      req,
      env,
      cors
    );
  }

  // Server-side binary header dimension parsing (never trust client-reported width/height alone)
  const actualDims = parseImageDimensions(mimeType, bytes);
  if (
    !actualDims ||
    actualDims.width < 160 || actualDims.width > 512 ||
    actualDims.height < 160 || actualDims.height > 512
  ) {
    return jsonResponse(
      { ok: false, error: 'invalid_image_dimensions', message: 'Uploaded selfie pixel dimensions must be between 160x160 and 512x512.' },
      400,
      req,
      env,
      cors
    );
  }
  if (Math.abs(Math.round(widthVal) - actualDims.width) > 4 || Math.abs(Math.round(heightVal) - actualDims.height) > 4) {
    return jsonResponse(
      { ok: false, error: 'invalid_image_dimensions', message: 'Reported selfie dimensions do not match image binary headers.' },
      400,
      req,
      env,
      cors
    );
  }

  // Optional server-side Workers AI Vision face verification when env.AI is bound
  let serverAiVerified = false;
  if (env && env.AI && typeof env.AI.run === 'function') {
    const aiCheck = await verifySelfieFaceWithWorkersAI(env, bytes);
    if (aiCheck) {
      if (!aiCheck.isHumanFace || aiCheck.faceCount !== 1 || !aiCheck.isClear) {
        return jsonResponse(
          { ok: false, error: 'human_face_not_verified', message: 'Server verification could not confirm a clear single human face.' },
          400,
          req,
          env,
          cors
        );
      }
      serverAiVerified = true;
    }
  }

  try {
    const currentUser = await db.prepare('SELECT id, email FROM users WHERE id = ?').bind(auth.user.id).first();
    if (!currentUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, cors);
    }

    const sha256 = await sha256Hex(bytes);
    const nowStr = toSqliteUtc();
    const width = actualDims.width;
    const height = actualDims.height;
    const score = Math.round(fv.score * 10000) / 10000;
    const needGovId = policy.requireGovId && !auth.isSuperAdmin ? 1 : 0;

    const avatarMeta = {
      captureMode: 'live_selfie',
      faceCount: 1,
      score,
      clientAttestedLandmarks: true,
      clientAttestedAnatomy: true,
      serverAiVerified,
      verificationSource: serverAiVerified ? 'workers_ai_verified' : 'client_attested_pending_review',
      livenessFrames: Math.round(fv.livenessFrames),
      width,
      height,
      mimeType,
      byteSize: bytes.byteLength,
      sha256,
      capturedAt: capturedAtMs,
      verifiedAt: nowStr
    };

    // Atomic batch + SQL-computed profile_completed eliminates orphaned avatars and TOCTOU races
    await db.batch([
      db.prepare(
        `INSERT INTO user_avatars (user_id, mime_type, data_base64, byte_size, sha256, face_confidence, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           mime_type = excluded.mime_type,
           data_base64 = excluded.data_base64,
           byte_size = excluded.byte_size,
           sha256 = excluded.sha256,
           face_confidence = excluded.face_confidence,
           updated_at = excluded.updated_at`
      ).bind(
        auth.user.id,
        mimeType,
        b64,
        bytes.byteLength,
        sha256,
        score,
        nowStr
      ),
      db.prepare(
        `UPDATE users
         SET avatar_verified = 1,
             avatar_updated_at = ?,
             avatar_meta_json = ?,
             profile_completed = CASE
               WHEN (? = 0 OR (gov_id_uploaded = 1 AND gov_id_status != 'rejected'))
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
        nowStr,
        JSON.stringify(avatarMeta),
        needGovId,
        nowStr,
        auth.user.id
      )
    ]);

    await writeAuditLog(db, {
      actorUserId: auth.user.id,
      actorEmail: currentUser.email,
      action: 'profile.selfie_verified',
      targetType: 'user',
      targetId: auth.user.id,
      details: {
        mimeType,
        byteSize: bytes.byteLength,
        width,
        height,
        score,
        serverAiVerified,
        livenessFrames: avatarMeta.livenessFrames,
        sha256
      },
      ipHash: await getClientIpHash(req, env)
    });

    const updatedRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    const rbac = await resolveUserRbac(db, auth.user.id);
    const user = serializeUser(updatedRow, rbac, { onboardingPolicy: policy });
    return jsonResponse(
      { ok: true, user, avatarUrl: user.avatarUrl },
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
      db.prepare('DELETE FROM user_avatars WHERE user_id = ?').bind(auth.user.id),
      db.prepare(
        `UPDATE users
         SET avatar_verified = 0,
             avatar_updated_at = NULL,
             avatar_meta_json = NULL,
             profile_completed = CASE
               WHEN ? = 0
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
      ).bind(needSelfie, needGovId, nowStr, auth.user.id)
    ]);

    await writeAuditLog(db, {
      actorUserId: auth.user.id,
      actorEmail: currentUser.email,
      action: 'profile.selfie_removed',
      targetType: 'user',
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
