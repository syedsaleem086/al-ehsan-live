import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf
} from '../../../_lib/http.js';
import {
  ensureExtendedUsersSchema,
  getDb,
  parseSqliteUtcMs,
  requireAuth,
  toSqliteUtc,
  verifySecretPin,
  writeAuditLog
} from '../../../_lib/auth.js';

const ALLOW_METHODS = 'POST, OPTIONS';
const PIN_RE = /^\d{4}$/;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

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

  const parsed = await readJsonBody(req, 4096);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;
  const pin = typeof body.pin === 'string' ? body.pin : '';

  if (!PIN_RE.test(pin)) {
    return jsonResponse(
      { ok: false, error: 'invalid_pin', verified: false, message: 'PIN must be exactly 4 digits.' },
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
    const nowMs = Date.now();
    const nowStr = toSqliteUtc(nowMs);
    const row = await db
      .prepare(
        `SELECT pin_hash, temp_pin_hash, temp_pin_expires_at, temp_pin_attempts,
                temp_pin_must_change, failed_attempts, locked_until
         FROM user_privacy_pins
         WHERE user_id = ?
         LIMIT 1`
      )
      .bind(auth.user.id)
      .first();

    const hasPrimary = Boolean(row && typeof row.pin_hash === 'string' && row.pin_hash.trim() !== '');
    const hasTemp = Boolean(row && typeof row.temp_pin_hash === 'string' && row.temp_pin_hash.trim() !== '');

    if (!row || (!hasPrimary && !hasTemp)) {
      return jsonResponse(
        { ok: false, error: 'pin_not_set', verified: false },
        404,
        req,
        env,
        cors
      );
    }

    if (row.locked_until) {
      const lockMs = parseSqliteUtcMs(row.locked_until);
      if (Number.isFinite(lockMs) && lockMs > nowMs) {
        const retryAfterSec = Math.max(1, Math.ceil((lockMs - nowMs) / 1000));
        return jsonResponse(
          {
            ok: false,
            error: 'pin_locked',
            verified: false,
            lockedUntil: row.locked_until,
            retryAfterSec,
            message: 'Too many failed PIN attempts. Please wait or use Forgot PIN.'
          },
          429,
          req,
          env,
          { ...cors, 'Retry-After': String(retryAfterSec) }
        );
      }
    }

    // 1. Check primary PIN
    if (hasPrimary && await verifySecretPin(pin, row.pin_hash)) {
      await db
        .prepare(
          `UPDATE user_privacy_pins
           SET failed_attempts = 0, locked_until = NULL, updated_at = ?
           WHERE user_id = ?`
        )
        .bind(nowStr, auth.user.id)
        .run();

      return jsonResponse(
        {
          ok: true,
          verified: true,
          viaTempPin: false,
          mustChangePin: Boolean(row.temp_pin_must_change)
        },
        200,
        req,
        env,
        cors
      );
    }

    // 2. Check active single-use 15-minute temporary PIN
    const tempExpMs = row.temp_pin_expires_at ? parseSqliteUtcMs(row.temp_pin_expires_at) : NaN;
    const tempActive = hasTemp && Number.isFinite(tempExpMs) && tempExpMs > nowMs && (Number(row.temp_pin_attempts) || 0) < MAX_FAILED_ATTEMPTS;

    if (tempActive && await verifySecretPin(pin, row.temp_pin_hash)) {
      await db
        .prepare(
          `UPDATE user_privacy_pins
           SET temp_pin_hash = '',
               temp_pin_expires_at = NULL,
               temp_pin_attempts = 0,
               temp_pin_must_change = 1,
               failed_attempts = 0,
               locked_until = NULL,
               updated_at = ?
           WHERE user_id = ?`
        )
        .bind(nowStr, auth.user.id)
        .run();

      await writeAuditLog(db, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        action: 'profile.pin_verified_temp',
        targetType: 'user_privacy_pin',
        targetId: auth.user.id,
        details: { viaTempPin: true },
        ipHash: await getClientIpHash(req, env)
      });

      return jsonResponse(
        {
          ok: true,
          verified: true,
          viaTempPin: true,
          mustChangePin: true
        },
        200,
        req,
        env,
        cors
      );
    }

    // 3. Failed verification -> increment failure counter and enforce 5-attempt / 15-min lockout
    const nextFailed = (Number(row.failed_attempts) || 0) + 1;
    const nextTempAttempts = tempActive ? ((Number(row.temp_pin_attempts) || 0) + 1) : (Number(row.temp_pin_attempts) || 0);

    if (nextFailed >= MAX_FAILED_ATTEMPTS) {
      const lockedUntilStr = toSqliteUtc(nowMs + LOCKOUT_MS);
      await db
        .prepare(
          `UPDATE user_privacy_pins
           SET failed_attempts = ?,
               temp_pin_attempts = ?,
               locked_until = ?,
               updated_at = ?
           WHERE user_id = ?`
        )
        .bind(nextFailed, nextTempAttempts, lockedUntilStr, nowStr, auth.user.id)
        .run();

      await writeAuditLog(db, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        action: 'profile.pin_locked',
        targetType: 'user_privacy_pin',
        targetId: auth.user.id,
        details: { failedAttempts: nextFailed, lockedUntil: lockedUntilStr },
        ipHash: await getClientIpHash(req, env)
      });

      return jsonResponse(
        {
          ok: false,
          error: 'pin_locked',
          verified: false,
          attemptsRemaining: 0,
          lockedUntil: lockedUntilStr,
          retryAfterSec: 900,
          message: 'Too many failed PIN attempts. Locked for 15 minutes.'
        },
        429,
        req,
        env,
        { ...cors, 'Retry-After': '900' }
      );
    }

    await db
      .prepare(
        `UPDATE user_privacy_pins
         SET failed_attempts = ?,
             temp_pin_attempts = ?,
             updated_at = ?
         WHERE user_id = ?`
      )
      .bind(nextFailed, nextTempAttempts, nowStr, auth.user.id)
      .run();

    return jsonResponse(
      {
        ok: false,
        error: 'invalid_pin',
        verified: false,
        attemptsRemaining: MAX_FAILED_ATTEMPTS - nextFailed,
        message: 'Incorrect Privacy PIN.'
      },
      401,
      req,
      env,
      cors
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
