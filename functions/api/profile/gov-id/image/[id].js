import { hasPermission } from '../../../../_lib/acl.js';
import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse
} from '../../../../_lib/http.js';
import {
  getDb,
  normalizeGender,
  requireAuth,
  writeAuditLog
} from '../../../../_lib/auth.js';
import {
  decodeBase64ToBytes,
  detectImageMimeFromBytes
} from '../../../../_lib/gov_id_parser.js';

const ALLOW_METHODS = 'GET, OPTIONS';
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/webp']);
const VALID_ID_RE = /^[A-Za-z0-9_\-]{1,128}$/;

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

  const targetId = String((context.params && context.params.id) || '').trim();
  if (!VALID_ID_RE.test(targetId) || targetId.includes('..') || targetId.includes('/') || targetId.includes('\\')) {
    return jsonResponse({ ok: false, error: 'invalid_user_id' }, 400, req, env, cors);
  }

  const url = new URL(req.url);
  const rawSide = (url.searchParams.get('side') || 'front').trim().toLowerCase();
  if (rawSide !== 'front' && rawSide !== 'back') {
    return jsonResponse({ ok: false, error: 'invalid_side' }, 400, req, env, cors);
  }
  const side = rawSide;

  const isSelf = Boolean(auth.user && auth.user.id === targetId);
  if (!isSelf && !hasPermission(auth, 'AlEhsan::users_gov_id_view')) {
    return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, cors);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const row = await db
      .prepare(
        `SELECT g.mime_type, g.data_base64, g.back_data_base64, u.gender
         FROM user_gov_ids g
         JOIN users u ON u.id = g.user_id
         WHERE g.user_id = ?
         LIMIT 1`
      )
      .bind(targetId)
      .first();

    if (!row || normalizeGender(row.gender) === 'female') {
      return jsonResponse({ ok: false, error: 'gov_id_not_found' }, 404, req, env, cors);
    }

    const base64Data = side === 'back' ? row.back_data_base64 : row.data_base64;
    if (!base64Data) {
      return jsonResponse({ ok: false, error: 'gov_id_not_found' }, 404, req, env, cors);
    }

    let bytes;
    try {
      bytes = decodeBase64ToBytes(base64Data);
    } catch {
      return jsonResponse({ ok: false, error: 'gov_id_corrupted' }, 500, req, env, cors);
    }

    const detectedMime = detectImageMimeFromBytes(bytes);
    if (!detectedMime || !ALLOWED_MIMES.has(detectedMime)) {
      return jsonResponse({ ok: false, error: 'gov_id_corrupted' }, 500, req, env, cors);
    }
    const safeMime = detectedMime;

    if (!isSelf) {
      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'gov_id.admin_viewed',
        targetType: 'user_gov_id',
        targetId,
        details: { side },
        ipHash: await getClientIpHash(req, env)
      });
    }

    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': safeMime,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        ...cors
      }
    });
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
