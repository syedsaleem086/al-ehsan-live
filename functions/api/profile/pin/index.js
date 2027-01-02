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
  hashSecretPin,
  parseSqliteUtcMs,
  requireAuth,
  toSqliteUtc,
  verifySecretPin,
  writeAuditLog
} from '../../../_lib/auth.js';

const ALLOW_METHODS = 'GET, PUT, DELETE, OPTIONS';
const PIN_RE = /^\d{4}$/;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

function getActiveLockout(row, nowMs) {
  if (!row || !row.locked_until) return null;
  const lockMs = parseSqliteUtcMs(row.locked_until);
  if (!Number.isFinite(lockMs) || lockMs <= nowMs) return null;
  return {
    lockedUntil: row.locked_until,
    retryAfterSec: Math.max(1, Math.ceil((lockMs - nowMs) / 1000))
  };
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
    await ensureExtendedUsersSchema(db);
    const row = await db
      .prepare('SELECT pin_hash, temp_pin_must_change, locked_until FROM user_privacy_pins WHERE user_id = ? LIMIT 1')
      .bind(auth.user.id)
      .first();

    const nowMs = Date.now();
    const activeLock = getActiveLockout(row, nowMs);
    const hasPin = Boolean(row && typeof row.pin_hash === 'string' && row.pin_hash.trim() !== '');
    const mustChange = Boolean(row && row.temp_pin_must_change);

    return jsonResponse(
      {
        ok: true,
        hasPin,
        mustChange,
        lockedUntil: activeLock ? activeLock.lockedUntil : null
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

  const parsed = await readJsonBody(req, 4096);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const rawNewPin = body.pin !== undefined ? body.pin : body.newPin;
  if (typeof rawNewPin !== 'string' || !PIN_RE.test(rawNewPin)) {
    return jsonResponse(
      { ok: false, error: 'invalid_pin', message: 'Privacy PIN must be exactly 4 digits.' },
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
        `SELECT pin_hash, pin_version, temp_pin_hash, temp_pin_expires_at,
                temp_pin_must_change, failed_attempts, locked_until
         FROM user_privacy_pins
         WHERE user_id = ?
         LIMIT 1`
      )
      .bind(auth.user.id)
      .first();

    const activeLock = getActiveLockout(row, nowMs);
    if (activeLock) {
      return jsonResponse(
        {
          ok: false,
          error: 'pin_locked',
          lockedUntil: activeLock.lockedUntil,
          retryAfterSec: activeLock.retryAfterSec,
          message: 'Too many failed PIN attempts. Please try again later or use Forgot PIN.'
        },
        429,
        req,
        env,
        { ...cors, 'Retry-After': String(activeLock.retryAfterSec) }
      );
    }

    const hadExistingPin = Boolean(row && typeof row.pin_hash === 'string' && row.pin_hash.trim() !== '');
    const mustChangeBypass = Boolean(row && Number(row.temp_pin_must_change) === 1);

    if (hadExistingPin && !mustChangeBypass) {
      const currentPin = typeof body.currentPin === 'string' ? body.currentPin : '';
      if (!PIN_RE.test(currentPin)) {
        return jsonResponse(
          { ok: false, error: 'current_pin_required', message: 'Current 4-digit PIN is required to change your PIN.' },
          400,
          req,
          env,
          cors
        );
      }

      let verified = await verifySecretPin(currentPin, row.pin_hash);
      if (!verified && row.temp_pin_hash && row.temp_pin_expires_at) {
        const tempExpMs = parseSqliteUtcMs(row.temp_pin_expires_at);
        if (Number.isFinite(tempExpMs) && tempExpMs > nowMs) {
          verified = await verifySecretPin(currentPin, row.temp_pin_hash);
        }
      }

      if (!verified) {
        const nextFailed = (Number(row.failed_attempts) || 0) + 1;
        if (nextFailed >= MAX_FAILED_ATTEMPTS) {
          const lockedUntilStr = toSqliteUtc(nowMs + LOCKOUT_MS);
          await db
            .prepare(
              `UPDATE user_privacy_pins
               SET failed_attempts = ?, locked_until = ?, updated_at = ?
               WHERE user_id = ?`
            )
            .bind(nextFailed, lockedUntilStr, nowStr, auth.user.id)
            .run();
          return jsonResponse(
            {
              ok: false,
              error: 'pin_locked',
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
          .prepare('UPDATE user_privacy_pins SET failed_attempts = ?, updated_at = ? WHERE user_id = ?')
          .bind(nextFailed, nowStr, auth.user.id)
          .run();
        return jsonResponse(
          {
            ok: false,
            error: 'invalid_current_pin',
            attemptsRemaining: MAX_FAILED_ATTEMPTS - nextFailed,
            message: 'Current PIN is incorrect.'
          },
          401,
          req,
          env,
          cors
        );
      }
    }

    const newPinHash = await hashSecretPin(rawNewPin);
    const nextVersion = row ? ((Number(row.pin_version) || 0) + 1) : 1;

    await db
      .prepare(
        `INSERT INTO user_privacy_pins (
           user_id, pin_hash, pin_version,
           temp_pin_hash, temp_pin_expires_at, temp_pin_attempts, temp_pin_must_change,
           failed_attempts, locked_until, updated_at
         ) VALUES (?, ?, ?, '', NULL, 0, 0, 0, NULL, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           pin_hash = excluded.pin_hash,
           pin_version = excluded.pin_version,
           temp_pin_hash = '',
           temp_pin_expires_at = NULL,
           temp_pin_attempts = 0,
           temp_pin_must_change = 0,
           failed_attempts = 0,
           locked_until = NULL,
           updated_at = excluded.updated_at`
      )
      .bind(auth.user.id, newPinHash, nextVersion, nowStr)
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user.id,
      actorEmail: auth.user.email,
      action: hadExistingPin ? 'profile.pin_changed' : 'profile.pin_set',
      targetType: 'user_privacy_pin',
      targetId: auth.user.id,
      details: { viaTempReset: mustChangeBypass, version: nextVersion },
      ipHash: await getClientIpHash(req, env)
    });

    return jsonResponse(
      { ok: true, hasPin: true, mustChange: false, lockedUntil: null },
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

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    await ensureExtendedUsersSchema(db);
    const nowMs = Date.now();
    const nowStr = toSqliteUtc(nowMs);
    const row = await db
      .prepare('SELECT pin_hash, failed_attempts, locked_until FROM user_privacy_pins WHERE user_id = ? LIMIT 1')
      .bind(auth.user.id)
      .first();

    if (!row || !row.pin_hash) {
      return jsonResponse({ ok: true, hasPin: false, removed: false }, 200, req, env, cors);
    }

    const activeLock = getActiveLockout(row, nowMs);
    if (activeLock) {
      return jsonResponse(
        {
          ok: false,
          error: 'pin_locked',
          lockedUntil: activeLock.lockedUntil,
          retryAfterSec: activeLock.retryAfterSec
        },
        429,
        req,
        env,
        { ...cors, 'Retry-After': String(activeLock.retryAfterSec) }
      );
    }

    const currentPin = typeof body.currentPin === 'string'
      ? body.currentPin
      : (typeof body.pin === 'string' ? body.pin : '');
    if (!PIN_RE.test(currentPin)) {
      return jsonResponse(
        { ok: false, error: 'current_pin_required', message: 'Current 4-digit PIN is required to remove your PIN.' },
        400,
        req,
        env,
        cors
      );
    }

    const verified = await verifySecretPin(currentPin, row.pin_hash);
    if (!verified) {
      const nextFailed = (Number(row.failed_attempts) || 0) + 1;
      if (nextFailed >= MAX_FAILED_ATTEMPTS) {
        const lockedUntilStr = toSqliteUtc(nowMs + LOCKOUT_MS);
        await db
          .prepare('UPDATE user_privacy_pins SET failed_attempts = ?, locked_until = ?, updated_at = ? WHERE user_id = ?')
          .bind(nextFailed, lockedUntilStr, nowStr, auth.user.id)
          .run();
        return jsonResponse(
          {
            ok: false,
            error: 'pin_locked',
            attemptsRemaining: 0,
            lockedUntil: lockedUntilStr,
            retryAfterSec: 900
          },
          429,
          req,
          env,
          { ...cors, 'Retry-After': '900' }
        );
      }
      await db
        .prepare('UPDATE user_privacy_pins SET failed_attempts = ?, updated_at = ? WHERE user_id = ?')
        .bind(nextFailed, nowStr, auth.user.id)
        .run();
      return jsonResponse(
        {
          ok: false,
          error: 'invalid_current_pin',
          attemptsRemaining: MAX_FAILED_ATTEMPTS - nextFailed,
          message: 'Current PIN is incorrect.'
        },
        401,
        req,
        env,
        cors
      );
    }

    // Preserve reset rate-limit counters on the row while clearing active PIN hashes
    await db
      .prepare(
        `UPDATE user_privacy_pins
         SET pin_hash = '',
             temp_pin_hash = '',
             temp_pin_expires_at = NULL,
             temp_pin_attempts = 0,
             temp_pin_must_change = 0,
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
      action: 'profile.pin_removed',
      targetType: 'user_privacy_pin',
      targetId: auth.user.id,
      details: { removed: true },
      ipHash: await getClientIpHash(req, env)
    });

    return jsonResponse({ ok: true, hasPin: false, removed: true }, 200, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
