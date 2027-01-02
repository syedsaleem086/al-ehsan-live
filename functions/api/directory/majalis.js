import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  sanitizeText,
  sha256Hex
} from '../../_lib/http.js';
import { getDb } from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, OPTIONS';
const VALID_AUDIENCES = new Set(['all', 'male', 'female']);

export function serializeMajlisRow(row) {
  const scope = row.gender_scope || 'all';
  return {
    id: row.id,
    titleEn: row.title_en || '',
    titleUr: row.title_ur || '',
    khalifaId: row.khalifa_id || null,
    khalifaNameEn: row.khalifa_name_en || '',
    khalifaNameUr: row.khalifa_name_ur || '',
    hostNameEn: row.host_name_en || '',
    hostNameUr: row.host_name_ur || '',
    dayOfWeek: row.day_of_week || '',
    timeText: row.time_text || '',
    timezone: row.timezone || 'Asia/Kolkata',
    frequency: row.frequency || 'weekly',
    venueEn: row.venue_en || '',
    venueUr: row.venue_ur || '',
    city: row.city || '',
    state: row.state || '',
    countryCode: row.country_code || '',
    countryName: row.country_name || '',
    mapUrl: row.map_url || '',
    streamUrl: row.stream_url || '',
    contactPhone: row.contact_phone || '',
    genderScope: scope,
    audience: scope,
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
      { ok: true, majalis: [], items: [], total: 0, limit: 100, offset: 0 },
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
  const frequency = sanitizeText(url.searchParams.get('frequency') || '', 40).toLowerCase();
  const rawAudience = sanitizeText(
    url.searchParams.get('audience') || url.searchParams.get('genderScope') || '',
    20
  ).toLowerCase();
  const audience = VALID_AUDIENCES.has(rawAudience) ? rawAudience : '';
  const khalifaId = sanitizeText(url.searchParams.get('khalifaId') || '', 80);
  const q = sanitizeText(url.searchParams.get('q') || '', 120).toLowerCase();
  const limit = Math.max(1, Math.min(200, parseInt(url.searchParams.get('limit') || '100', 10) || 100));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);

  const stateLike = state ? ('%' + state + '%') : '';
  const cityLike = city ? ('%' + city + '%') : '';
  const qLike = q ? ('%' + q + '%') : '';

  try {
    const whereSql = `
      WHERE m.is_active = 1
        AND (? = '' OR LOWER(m.country_code) = ? OR LOWER(m.country_name) = ?)
        AND (? = '' OR LOWER(m.state) LIKE ?)
        AND (? = '' OR LOWER(m.city) LIKE ?)
        AND (? = '' OR LOWER(m.frequency) = ?)
        AND (? = '' OR m.gender_scope = ? OR (? != 'all' AND m.gender_scope = 'all'))
        AND (? = '' OR m.khalifa_id = ?)
        AND (
          ? = ''
          OR LOWER(m.title_en) LIKE ?
          OR LOWER(m.title_ur) LIKE ?
          OR LOWER(m.host_name_en) LIKE ?
          OR LOWER(m.host_name_ur) LIKE ?
          OR LOWER(m.venue_en) LIKE ?
          OR LOWER(m.venue_ur) LIKE ?
          OR LOWER(m.city) LIKE ?
          OR LOWER(m.state) LIKE ?
          OR LOWER(m.country_name) LIKE ?
          OR LOWER(m.day_of_week) LIKE ?
          OR LOWER(m.notes_en) LIKE ?
          OR LOWER(m.notes_ur) LIKE ?
        )
    `;

    const bindBase = [
      country, country, country,
      stateLike, stateLike,
      cityLike, cityLike,
      frequency, frequency,
      audience, audience, audience,
      khalifaId, khalifaId,
      qLike, qLike, qLike, qLike, qLike, qLike, qLike, qLike, qLike, qLike, qLike, qLike, qLike
    ];

    const [countRow, listRes] = await Promise.all([
      db.prepare('SELECT COUNT(*) AS total FROM majalis_directory m ' + whereSql).bind(...bindBase).first(),
      db
        .prepare(
          `SELECT m.id, m.title_en, m.title_ur, m.khalifa_id,
                  k.name_en AS khalifa_name_en, k.name_ur AS khalifa_name_ur,
                  m.host_name_en, m.host_name_ur, m.day_of_week, m.time_text,
                  m.timezone, m.frequency, m.venue_en, m.venue_ur,
                  m.city, m.state, m.country_code, m.country_name,
                  m.map_url, m.stream_url, m.contact_phone, m.gender_scope,
                  m.notes_en, m.notes_ur, m.is_active, m.sort_order,
                  m.created_at, m.updated_at
           FROM majalis_directory m
           LEFT JOIN khulafa_directory k ON k.id = m.khalifa_id
           ${whereSql}
           ORDER BY m.sort_order ASC, m.title_en ASC
           LIMIT ? OFFSET ?`
        )
        .bind(...bindBase, limit, offset)
        .all()
    ]);

    const rows = listRes && Array.isArray(listRes.results) ? listRes.results : [];
    const majalis = rows.map(serializeMajlisRow);
    const total = Number(countRow && countRow.total) || 0;

    const payload = {
      ok: true,
      majalis,
      items: majalis,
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
      return jsonResponse({ ok: true, majalis: [], items: [], total: 0, limit, offset }, 200, req, env, cors);
    }
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
