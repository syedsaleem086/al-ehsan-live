import {
  SESSION_COOKIE,
  getDb,
  resolveAuthContext,
  revokeUserSessions,
  toSqliteUtc,
  writeAuditLog
} from '../../_lib/auth.js';
import {
  buildCookie,
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  verifyCsrf
} from '../../_lib/http.js';

const ALLOW_METHODS = 'POST, OPTIONS';
const MAX_LOGOUT_BODY_BYTES = 4096;

async function readOptionalJsonBody(request) {
  const cl = request.headers.get('Content-Length');
  if (cl !== null) {
    const n = Number(cl);
    if (Number.isFinite(n) && n === 0) return { ok: true, data: {} };
    if (Number.isFinite(n) && n > MAX_LOGOUT_BODY_BYTES) {
      return { ok: false, status: 413, error: 'payload_too_large' };
    }
  }
  let raw = '';
  try {
    raw = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'invalid_body' };
  }
  if (!raw || !raw.trim()) return { ok: true, data: {} };
  if (new TextEncoder().encode(raw).byteLength > MAX_LOGOUT_BODY_BYTES) {
    return { ok: false, status: 413, error: 'payload_too_large' };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'invalid_json' };
    }
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, status: 400, error: 'invalid_json' };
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
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error }, 403, req, env);
  }

  const parsed = await readOptionalJsonBody(req);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env);
  }
  const allDevices = parsed.data && parsed.data.allDevices === true;

  const db = getDb(env);
  const ctx = await resolveAuthContext(req, env);
  const sessionId = ctx.authenticated ? ctx.session.id : (ctx.sessionId || null);
  const userId = ctx.authenticated ? ctx.user.id : (ctx.userId || null);
  const userEmail = ctx.authenticated ? ctx.user.email : (ctx.email || '');

  if (db && sessionId) {
    try {
      const nowStr = toSqliteUtc();
      if (allDevices && userId) {
        await revokeUserSessions(db, userId);
      } else {
        await db
          .prepare('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
          .bind(nowStr, sessionId)
          .run();
      }

      await writeAuditLog(db, {
        actorUserId: userId,
        actorEmail: userEmail,
        action: 'auth.logout',
        targetType: allDevices ? 'user' : 'session',
        targetId: allDevices ? (userId || sessionId) : sessionId,
        details: { allDevices },
        ipHash: await getClientIpHash(req, env)
      });
    } catch {
      // Always clear session cookie even if DB revocation fails transiently
    }
  }

  const clearCookie = buildCookie(SESSION_COOKIE, '', {
    maxAge: 0,
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    request: req
  });

  return jsonResponse({ ok: true }, 200, req, env, { 'Set-Cookie': clearCookie });
}
