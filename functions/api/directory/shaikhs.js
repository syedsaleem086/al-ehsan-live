import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  sanitizeText,
  sha256Hex
} from '../../_lib/http.js';
import { getDb } from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, OPTIONS';

export function serializeShaikhRow(row) {
  return {
    id: row.id,
    nameEn: row.name_en || '',
    nameUr: row.name_ur || '',
    titleEn: row.title_en || '',
    titleUr: row.title_ur || '',
    city: row.city || '',
    state: row.state || '',
    countryCode: row.country_code || '',
    countryName: row.country_name || '',
    phone: row.phone || '',
    whatsapp: row.whatsapp || '',
    email: row.email || '',
    address: row.address || '',
    notesEn: row.notes_en || '',
    notesUr: row.notes_ur || '',
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order) || 100,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null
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

  const db = getDb(env);
  if (!db) {
    return jsonResponse(
      { ok: true, shaikhs: [], items: [], total: 0, limit: 100, offset: 0 },
      200,
      req,
      env,
      cors
    );
  }

  const url = new URL(req.url);
  const country = sanitizeText(url.searchParams.get('country') || '', 80).toLowerCase();
  const state = sanitizeText(url.searchParams.get('state') || '', 80).toLowerCase();
  const city = sanitizeText(url.searchParams.get('city') || '', 80).toLowerCase();
  const q = sanitizeText(url.searchParams.get('q') || '', 120).toLowerCase();
  const limit = Math.max(1, Math.min(200, parseInt(url.searchParams.get('limit') || '100', 10) || 100));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);

  const stateLike = state ? ('%' + state + '%') : '';
  const cityLike = city ? ('%' + city + '%') : '';
  const qLike = q ? ('%' + q + '%') : '';

  try {
    const whereSql = `
      WHERE is_active = 1
        AND (? = '' OR LOWER(country_code) = ? OR LOWER(country_name) = ?)
        AND (? = '' OR LOWER(state) LIKE ?)
        AND (? = '' OR LOWER(city) LIKE ?)
        AND (
          ? = ''
          OR LOWER(name_en) LIKE ?
          OR LOWER(name_ur) LIKE ?
          OR LOWER(title_en) LIKE ?
          OR LOWER(title_ur) LIKE ?
          OR LOWER(city) LIKE ?
          OR LOWER(state) LIKE ?
          OR LOWER(country_name) LIKE ?
          OR LOWER(notes_en) LIKE ?
          OR LOWER(notes_ur) LIKE ?
        )
    `;

    const bindBase = [
      country, country, country,
      stateLike, stateLike,
      cityLike, cityLike,
      qLike, qLike, qLike, qLike, qLike, qLike, qLike, qLike, qLike, qLike
    ];

    const [countRow, listRes] = await Promise.all([
      db.prepare('SELECT COUNT(*) AS total FROM khulafa_directory ' + whereSql).bind(...bindBase).first(),
      db
        .prepare(
          `SELECT id, name_en, name_ur, title_en, title_ur,
                  city, state, country_code, country_name,
                  phone, whatsapp, email, address,
                  notes_en, notes_ur, is_active, sort_order,
                  created_at, updated_at
           FROM khulafa_directory
           ${whereSql}
           ORDER BY sort_order ASC, name_en ASC
           LIMIT ? OFFSET ?`
        )
        .bind(...bindBase, limit, offset)
        .all()
    ]);

    const rows = listRes && Array.isArray(listRes.results) ? listRes.results : [];
    const shaikhs = rows.map(serializeShaikhRow);
    const total = Number(countRow && countRow.total) || 0;

    const payload = {
      ok: true,
      shaikhs,
      items: shaikhs,
      total,
      limit,
      offset
    };
    const payloadStr = JSON.stringify(payload);
    const etag = 'W/"' + (await sha256Hex(payloadStr)).slice(0, 16) + '"';
    const cacheHeaders = {
      ETag: etag,
      'Cache-Control': 'public, max-age=120, s-maxage=300, stale-while-revalidate=600',
      ...cors
    };

    const inm = (req.headers.get('If-None-Match') || '').trim();
    if (inm) {
      const tags = inm.split(',').map((s) => s.trim());
      if (tags.includes(etag) || tags.includes(etag.replace(/^W\//, '')) || tags.includes('*')) {
        return new Response(null, {
          status: 304,
          headers: {
            'X-Content-Type-Options': 'nosniff',
            ...cacheHeaders
          }
        });
      }
    }

    return jsonResponse(payload, 200, req, env, cacheHeaders);
  } catch (err) {
    const msg = String((err && err.message) || err || '').toLowerCase();
    if (msg.includes('no such table')) {
      return jsonResponse({ ok: true, shaikhs: [], items: [], total: 0, limit, offset }, 200, req, env, cors);
    }
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
