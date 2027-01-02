import { hasPermission } from '../../../_lib/acl.js';
import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse
} from '../../../_lib/http.js';
import {
  getDb,
  normalizeGender,
  requireAuth
} from '../../../_lib/auth.js';
import {
  decodeBase64ToBytes,
  detectImageMimeFromBytes
} from '../../../_lib/gov_id_parser.js';

const ALLOW_METHODS = 'GET, OPTIONS';
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/webp']);
const VALID_ID_RE = /^[A-Za-z0-9_\-]{1,128}$/;

function unwrapAuth(res, req, env) {
  if (!res || !res.ok) {
    if (res && res.response instanceof Response) return { ok: false, response: res.response };
    return {
      ok: false,
      response: jsonResponse(
        { ok: false, error: (res && res.error) || 'unauthorized' },
        (res && res.status) || 401,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      )
    };
  }
  return { ok: true, auth: res.auth || res };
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

  const authCheck = unwrapAuth(await requireAuth(req, env), req, env);
  if (!authCheck.ok) return authCheck.response;
  const auth = authCheck.auth;

  const targetId = String((context.params && context.params.id) || '').trim();
  if (!VALID_ID_RE.test(targetId) || targetId.includes('..') || targetId.includes('/') || targetId.includes('\\')) {
    return jsonResponse({ ok: false, error: 'invalid_user_id' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const isSelf = auth.user && auth.user.id === targetId;
  if (!isSelf && !hasPermission(auth, 'AlEhsan::users_view')) {
    return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'database_unavailable' }, 503, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  try {
    const row = await db
      .prepare(
        `SELECT a.mime_type, a.data_base64, a.sha256, u.gender
         FROM user_avatars a
         JOIN users u ON u.id = a.user_id
         WHERE a.user_id = ?
         LIMIT 1`
      )
      .bind(targetId)
      .first();

    if (!row || !row.data_base64 || normalizeGender(row.gender) === 'female') {
      return jsonResponse({ ok: false, error: 'avatar_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    const etag = '"' + String(row.sha256 || '') + '"';
    const cors = getCorsHeaders(req, env, ALLOW_METHODS);

    const inm = (req.headers.get('If-None-Match') || '').trim();
    if (inm) {
      const tags = inm.split(',').map((s) => s.trim().replace(/^W\//, ''));
      if (tags.includes(etag) || tags.includes('*')) {
        return new Response(null, {
          status: 304,
          headers: {
            ETag: etag,
            'Cache-Control': 'private, max-age=300',
            'X-Content-Type-Options': 'nosniff',
            'Content-Security-Policy': "default-src 'none'; sandbox",
            ...cors
          }
        });
      }
    }

    let bytes;
    try {
      bytes = decodeBase64ToBytes(row.data_base64);
    } catch {
      return jsonResponse({ ok: false, error: 'avatar_corrupted' }, 500, req, env, cors);
    }

    const detectedMime = detectImageMimeFromBytes(bytes);
    if (!detectedMime || !ALLOWED_MIMES.has(detectedMime)) {
      return jsonResponse({ ok: false, error: 'avatar_corrupted' }, 500, req, env, cors);
    }

    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': detectedMime,
        ETag: etag,
        'Cache-Control': 'private, max-age=300',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        ...cors
      }
    });
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
}
