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
  resolveUserRbac,
  requireAuth,
  writeAuditLog,
  serializeUser,
  toSqliteUtc
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'POST, DELETE, OPTIONS';
const MAX_JSON_BYTES = 200 * 1024;
const MIN_IMAGE_BYTES = 1500;
const MAX_IMAGE_BYTES = 120 * 1024;
const MAX_CAPTURE_SKEW_MS = 120 * 1000;
const DATA_URL_RE = /^data:(image\/jpeg|image\/webp);base64,([A-Za-z0-9+/=]+)$/;
const POSTAL_CODE_RE = /^[A-Za-z0-9][A-Za-z0-9\s\-]{1,14}[A-Za-z0-9]$/;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;

function decodeBase64ToBytes(b64) {
  const binStr = atob(b64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

function hasValidMagicBytes(mimeType, bytes) {
  if (mimeType === 'image/jpeg') {
    return bytes.byteLength >= 3 && bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF;
  }
  if (mimeType === 'image/webp') {
    return (
      bytes.byteLength >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    );
  }
  return false;
}

function hasValidRequiredProfileFields(userRow) {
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
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const parsed = await readJsonBody(req, MAX_JSON_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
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
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  if (!fv) {
    return jsonResponse(
      { ok: false, error: 'human_face_not_verified', message: 'Face verification metadata is required.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  if (fv.faceCount !== 1) {
    return jsonResponse(
      { ok: false, error: 'single_face_required', message: 'Exactly one human face must be visible.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  if (typeof fv.score !== 'number' || !Number.isFinite(fv.score) || fv.score < 0.72 || fv.score > 1.0) {
    return jsonResponse(
      { ok: false, error: 'face_confidence_too_low', message: 'Face detection confidence score is too low.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  if (fv.landmarksValid !== true || fv.anatomyValid !== true) {
    return jsonResponse(
      { ok: false, error: 'human_face_not_verified', message: 'Human facial landmarks and anatomy could not be verified.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  if (typeof fv.livenessFrames !== 'number' || !Number.isFinite(fv.livenessFrames) || fv.livenessFrames < 3) {
    return jsonResponse(
      { ok: false, error: 'liveness_check_required', message: 'At least 3 live verification frames are required.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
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
      getCorsHeaders(req, env, ALLOW_METHODS)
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
      getCorsHeaders(req, env, ALLOW_METHODS)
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
      getCorsHeaders(req, env, ALLOW_METHODS)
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
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  if (bytes.byteLength < MIN_IMAGE_BYTES) {
    return jsonResponse(
      { ok: false, error: 'image_too_small', message: 'Selfie image is too small or blank.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    return jsonResponse(
      { ok: false, error: 'image_too_large', message: 'Selfie image exceeds 120 KB limit.' },
      413,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  if (!hasValidMagicBytes(mimeType, bytes)) {
    return jsonResponse(
      { ok: false, error: 'invalid_image_magic_bytes', message: 'Image bytes do not match declared format.' },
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
    const currentUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    if (!currentUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    const sha256 = await sha256Hex(bytes);
    const nowStr = toSqliteUtc();
    const width = Math.round(widthVal);
    const height = Math.round(heightVal);
    const score = Math.round(fv.score * 10000) / 10000;

    await db.prepare(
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
    ).run();

    const avatarMeta = {
      captureMode: 'live_selfie',
      faceCount: 1,
      score,
      landmarksValid: true,
      anatomyValid: true,
      livenessFrames: Math.round(fv.livenessFrames),
      width,
      height,
      mimeType,
      byteSize: bytes.byteLength,
      sha256,
      capturedAt: capturedAtMs,
      verifiedAt: nowStr
    };

    const govIdReady = Number(currentUser.gov_id_uploaded) === 1 && currentUser.gov_id_status !== 'rejected';
    const profileCompleted = (govIdReady && hasValidRequiredProfileFields(currentUser)) ? 1 : 0;

    await db.prepare(
      'UPDATE users SET avatar_verified = 1, avatar_updated_at = ?, avatar_meta_json = ?, profile_completed = ?, updated_at = ? WHERE id = ?'
    ).bind(
      nowStr,
      JSON.stringify(avatarMeta),
      profileCompleted,
      nowStr,
      auth.user.id
    ).run();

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
        livenessFrames: avatarMeta.livenessFrames,
        sha256
      },
      ipHash: await getClientIpHash(req, env)
    });

    const updatedRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    const rbac = await resolveUserRbac(db, auth.user.id);
    const user = serializeUser(updatedRow, rbac);
    return jsonResponse(
      { ok: true, user, avatarUrl: user.avatarUrl },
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

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  try {
    const currentUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
    if (!currentUser) {
      return jsonResponse({ ok: false, error: 'user_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    const nowStr = toSqliteUtc();
    await db.prepare('DELETE FROM user_avatars WHERE user_id = ?').bind(auth.user.id).run();
    await db.prepare(
      'UPDATE users SET avatar_verified = 0, avatar_updated_at = NULL, avatar_meta_json = NULL, profile_completed = 0, updated_at = ? WHERE id = ?'
    ).bind(nowStr, auth.user.id).run();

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
      { ok: true, user: serializeUser(updatedRow, rbac) },
      200,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}
