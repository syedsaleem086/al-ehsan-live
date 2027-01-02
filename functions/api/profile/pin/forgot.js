import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  isValidEmail,
  jsonResponse,
  verifyCsrf
} from '../../../_lib/http.js';
import {
  ensureExtendedUsersSchema,
  getDb,
  hashSecretPin,
  isLocalDevBypassAllowed,
  parseSqliteUtcMs,
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../../../_lib/auth.js';
import { maskEmail, sendEmail } from '../../../_lib/email.js';

const ALLOW_METHODS = 'POST, OPTIONS';
const TEMP_PIN_TTL_SEC = 900; // 15 minutes
const COOLDOWN_MS = 60 * 1000;
const HOUR_WINDOW_MS = 60 * 60 * 1000;
const MAX_SENDS_PER_HOUR = 3;

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Rejection-sampled CSPRNG 4-digit PIN (uniform across 0000..9999)
function generateTempPin4() {
  const buf = new Uint16Array(1);
  const limit = 60000; // Largest multiple of 10000 below 65536
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) {
      return String(buf[0] % 10000).padStart(4, '0');
    }
  }
}

function buildTempPinEmail(displayName, tempPin) {
  const safeName = escHtml(displayName || 'Saalik');
  const safePin = escHtml(tempPin);
  const html = (
    '<!doctype html><html><body style="margin:0;padding:24px;background:#f8f4ea;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif;color:#1c1914;">' +
      '<div style="max-width:540px;margin:0 auto;background:#fffdf8;border:1px solid #d9c79e;border-radius:16px;overflow:hidden;">' +
        '<div style="background:linear-gradient(135deg,#0c4a38,#704904);padding:22px 24px;color:#fffdf6;text-align:center;">' +
          '<div style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#f3d796;font-weight:700;">Al-Ehsan Sanctuary</div>' +
          '<h1 style="margin:8px 0 4px;font-size:20px;">Temporary Privacy PIN Reset</h1>' +
          '<div dir="rtl" style="font-size:16px;opacity:0.95;margin-top:4px;">عارضی پرائیویسی پن ری سیٹ</div>' +
        '</div>' +
        '<div style="padding:24px;">' +
          '<p style="margin:0 0 14px;font-size:14px;line-height:1.6;">Assalamu Alaikum ' + safeName + ',</p>' +
          '<p style="margin:0 0 16px;font-size:14px;line-height:1.6;">Use this single-use 4-digit temporary PIN to unlock your Al-Ehsan Privacy Lock. It expires in <strong>15 minutes</strong>. Please set a new PIN right after unlocking.</p>' +
          '<div style="text-align:center;padding:18px;background:#f3ecdc;border:1px dashed #c8a862;border-radius:12px;margin:18px 0;">' +
            '<div style="font-size:11px;color:#575148;text-transform:uppercase;letter-spacing:1px;">Temporary 4-Digit PIN</div>' +
            '<div style="font-size:34px;font-weight:800;letter-spacing:10px;color:#0c4a38;margin-top:6px;font-family:monospace;">' + safePin + '</div>' +
          '</div>' +
          '<div dir="rtl" style="text-align:right;margin-top:18px;padding-top:16px;border-top:1px solid #eee5d3;font-size:15px;line-height:1.9;color:#1c1914;">' +
            '<p style="margin:0 0 8px;">السلام علیکم،</p>' +
            '<p style="margin:0 0 8px;">اپنا الاحسان پرائیویسی لاک کھولنے کے لیے اوپر دیا گیا 4 ہندسوں کا عارضی پن استعمال کریں۔ یہ پن صرف ایک مرتبہ اور <strong>15 منٹ</strong> تک کارآمد ہے۔ کھولنے کے فوراً بعد نیا پن مقرر کریں۔</p>' +
            '<p style="margin:0;color:#575148;font-size:13px;">اگر آپ نے یہ درخواست نہیں کی تو اس ای میل کو نظر انداز کر دیں۔</p>' +
          '</div>' +
          '<p style="margin:18px 0 0;font-size:12px;color:#575148;">If you did not request a Privacy PIN reset, you may safely ignore this message. Your existing PIN remains active until you change it.</p>' +
        '</div>' +
      '</div>' +
    '</body></html>'
  );
  const text = [
    'Al-Ehsan Temporary Privacy PIN Reset',
    '',
    'Assalamu Alaikum ' + (displayName || 'Saalik') + ',',
    'Your single-use 4-digit temporary Privacy PIN is: ' + tempPin,
    'It expires in 15 minutes. Please change your PIN right after unlocking.',
    '',
    'If you did not request this reset, please ignore this email.'
  ].join('\n');
  return { html, text };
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

  // Strictly send only to the authenticated server-side account email
  const accountEmail = String((auth.user && auth.user.email) || '').trim().toLowerCase();
  if (!isValidEmail(accountEmail)) {
    return jsonResponse(
      { ok: false, error: 'invalid_account_email', message: 'No valid account email is available for PIN reset.' },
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

  const isDevLocal = isLocalDevBypassAllowed(req, env);
  const hasResendKey = Boolean(env && typeof env.RESEND_API_KEY === 'string' && env.RESEND_API_KEY.trim());

  if (!hasResendKey && !isDevLocal) {
    return jsonResponse(
      { ok: false, error: 'email_not_configured', message: 'Email delivery is not configured on this server.' },
      503,
      req,
      env,
      cors
    );
  }

  try {
    await ensureExtendedUsersSchema(db);
    const nowMs = Date.now();
    const nowStr = toSqliteUtc(nowMs);
    const expiresStr = toSqliteUtc(nowMs + TEMP_PIN_TTL_SEC * 1000);

    const row = await db
      .prepare(
        `SELECT reset_send_count_hour, reset_window_started_at, last_reset_sent_at
         FROM user_privacy_pins
         WHERE user_id = ?
         LIMIT 1`
      )
      .bind(auth.user.id)
      .first();

    // Enforce 60-second cooldown
    if (row && row.last_reset_sent_at) {
      const lastSentMs = parseSqliteUtcMs(row.last_reset_sent_at);
      if (Number.isFinite(lastSentMs) && (nowMs - lastSentMs) < COOLDOWN_MS) {
        const retryAfterSec = Math.max(1, Math.ceil((COOLDOWN_MS - (nowMs - lastSentMs)) / 1000));
        return jsonResponse(
          {
            ok: false,
            error: 'rate_limited_cooldown',
            retryAfterSec,
            message: 'Please wait before requesting another temporary PIN.'
          },
          429,
          req,
          env,
          { ...cors, 'Retry-After': String(retryAfterSec) }
        );
      }
    }

    // Enforce 3 sends per rolling hour
    let nextWindowStart = nowStr;
    let nextSendCount = 1;
    if (row && row.reset_window_started_at) {
      const winStartMs = parseSqliteUtcMs(row.reset_window_started_at);
      if (Number.isFinite(winStartMs) && (nowMs - winStartMs) < HOUR_WINDOW_MS) {
        const currentCount = Number(row.reset_send_count_hour) || 0;
        if (currentCount >= MAX_SENDS_PER_HOUR) {
          const retryAfterSec = Math.max(1, Math.ceil((HOUR_WINDOW_MS - (nowMs - winStartMs)) / 1000));
          return jsonResponse(
            {
              ok: false,
              error: 'rate_limited_hourly',
              retryAfterSec,
              message: 'Hourly PIN reset limit reached. Please try again later.'
            },
            429,
            req,
            env,
            { ...cors, 'Retry-After': String(retryAfterSec) }
          );
        }
        nextWindowStart = row.reset_window_started_at;
        nextSendCount = currentCount + 1;
      }
    }

    const tempPin = generateTempPin4();
    const tempPinHash = await hashSecretPin(tempPin);

    if (hasResendKey) {
      const { html, text } = buildTempPinEmail(auth.user && auth.user.displayName, tempPin);
      const emailRes = await sendEmail(env, {
        to: accountEmail,
        subject: 'Al-Ehsan Temporary Privacy PIN (Valid 15 Minutes)',
        html,
        text
      });
      if (!emailRes.ok) {
        const status = emailRes.error === 'email_not_configured' ? 503 : 502;
        return jsonResponse(
          { ok: false, error: emailRes.error || 'email_send_failed', message: 'Failed to send reset email.' },
          status,
          req,
          env,
          cors
        );
      }
    }

    await db
      .prepare(
        `INSERT INTO user_privacy_pins (
           user_id, pin_hash, pin_version,
           temp_pin_hash, temp_pin_expires_at, temp_pin_attempts, temp_pin_must_change,
           failed_attempts, locked_until,
           reset_send_count_hour, reset_window_started_at, last_reset_sent_at, updated_at
         ) VALUES (?, '', 1, ?, ?, 0, 0, 0, NULL, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           temp_pin_hash = excluded.temp_pin_hash,
           temp_pin_expires_at = excluded.temp_pin_expires_at,
           temp_pin_attempts = 0,
           failed_attempts = 0,
           locked_until = NULL,
           reset_send_count_hour = excluded.reset_send_count_hour,
           reset_window_started_at = excluded.reset_window_started_at,
           last_reset_sent_at = excluded.last_reset_sent_at,
           updated_at = excluded.updated_at`
      )
      .bind(
        auth.user.id,
        tempPinHash,
        expiresStr,
        nextSendCount,
        nextWindowStart,
        nowStr,
        nowStr
      )
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user.id,
      actorEmail: accountEmail,
      action: 'profile.pin_reset_sent',
      targetType: 'user_privacy_pin',
      targetId: auth.user.id,
      details: {
        sentToMasked: maskEmail(accountEmail),
        expiresInSec: TEMP_PIN_TTL_SEC,
        devMode: !hasResendKey && isDevLocal
      },
      ipHash: await getClientIpHash(req, env)
    });

    const payload = {
      ok: true,
      sentToMasked: maskEmail(accountEmail),
      expiresInSec: TEMP_PIN_TTL_SEC
    };
    if (isDevLocal) {
      payload.devTempPin = tempPin;
    }

    return jsonResponse(payload, 200, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
