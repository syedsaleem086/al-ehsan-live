import { hasPermission } from '../../../_lib/acl.js';
import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  randomHex,
  readJsonBody,
  sanitizeText,
  verifyCsrf
} from '../../../_lib/http.js';
import {
  getDb,
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../../../_lib/auth.js';
import { serializeMajlisRow } from '../../directory/majalis.js';

const ALLOW_METHODS = 'GET, POST, PUT, DELETE, OPTIONS';
const MAX_BODY_BYTES = 32 * 1024;
const VALID_ID_RE = /^[A-Za-z0-9_\-]{3,128}$/;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;
const PHONE_RE = /^\+?[0-9\s\-()]{5,24}$/;
const VALID_GENDER_SCOPES = new Set(['all', 'male', 'female']);

function isSafeHttpUrl(raw) {
  if (!raw) return true;
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > 512 || /[\u0000-\u001F\u007F]/.test(trimmed)) return false;
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const u = new URL(trimmed);
    return (u.protocol === 'https:' || u.protocol === 'http:') && Boolean(u.hostname);
  } catch {
    return false;
  }
}

function canManageDirectory(auth) {
  if (!auth) return false;
  if (auth.isSuperAdmin || hasPermission(auth, 'AlEhsan::directory_manage')) return true;
  const roles = Array.isArray(auth.roles) ? auth.roles : [];
  return roles.some((r) => r && (r.slug === 'admin' || r.id === 'admin'));
}

async function authorizeAdmin(req, env, cors, requireCsrf = false) {
  if (isDisallowedOrigin(req, env)) {
    return { ok: false, response: jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env) };
  }
  const auth = await requireAuth(req, env);
  if (!auth.ok) return { ok: false, response: auth.response };
  if (!canManageDirectory(auth)) {
    return {
      ok: false,
      response: jsonResponse(
        { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::directory_manage' },
        403,
        req,
        env,
        cors
      )
    };
  }
  if (requireCsrf) {
    const csrf = verifyCsrf(req, env);
    if (!csrf.ok) {
      return {
        ok: false,
        response: jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors)
      };
    }
  }
  const db = getDb(env);
  if (!db) {
    return { ok: false, response: jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors) };
  }
  return { ok: true, auth, db };
}

function validateMajlisPayload(body, existing = null) {
  const getVal = (key, fallback) => (body[key] !== undefined ? body[key] : fallback);
  const titleEn = sanitizeText(getVal('titleEn', existing ? existing.title_en : ''), 160);
  if (!titleEn || titleEn.length < 2) {
    return { ok: false, error: 'invalid_title_en', message: 'titleEn is required (2-160 chars).' };
  }
  const titleUr = sanitizeText(getVal('titleUr', existing ? existing.title_ur : ''), 180);

  let khalifaId = existing ? existing.khalifa_id : null;
  if (body.khalifaId !== undefined) {
    const rawKid = body.khalifaId === null ? '' : String(body.khalifaId).trim();
    if (!rawKid) {
      khalifaId = null;
    } else if (!VALID_ID_RE.test(rawKid)) {
      return { ok: false, error: 'invalid_khalifa_id' };
    } else {
      khalifaId = rawKid;
    }
  }

  const hostNameEn = sanitizeText(getVal('hostNameEn', existing ? existing.host_name_en : ''), 140);
  const hostNameUr = sanitizeText(getVal('hostNameUr', existing ? existing.host_name_ur : ''), 160);
  const dayOfWeek = sanitizeText(getVal('dayOfWeek', existing ? existing.day_of_week : ''), 40);
  const timeText = sanitizeText(getVal('timeText', existing ? existing.time_text : ''), 80);
  const timezone = sanitizeText(getVal('timezone', existing ? existing.timezone : 'Asia/Kolkata'), 64) || 'Asia/Kolkata';
  const frequency = sanitizeText(getVal('frequency', existing ? existing.frequency : 'weekly'), 40).toLowerCase() || 'weekly';
  const venueEn = sanitizeText(getVal('venueEn', existing ? existing.venue_en : ''), 240);
  const venueUr = sanitizeText(getVal('venueUr', existing ? existing.venue_ur : ''), 260);
  const city = sanitizeText(getVal('city', existing ? existing.city : ''), 80);
  const state = sanitizeText(getVal('state', existing ? existing.state : ''), 80);
  const countryCode = sanitizeText(getVal('countryCode', existing ? existing.country_code : ''), 4).toUpperCase();
  if (countryCode && !COUNTRY_CODE_RE.test(countryCode)) {
    return { ok: false, error: 'invalid_country_code' };
  }
  const countryName = sanitizeText(getVal('countryName', existing ? existing.country_name : ''), 80);

  const mapUrl = typeof getVal('mapUrl', existing ? existing.map_url : '') === 'string'
    ? String(getVal('mapUrl', existing ? existing.map_url : '')).trim()
    : '';
  if (!isSafeHttpUrl(mapUrl)) {
    return { ok: false, error: 'invalid_map_url' };
  }

  const streamUrl = typeof getVal('streamUrl', existing ? existing.stream_url : '') === 'string'
    ? String(getVal('streamUrl', existing ? existing.stream_url : '')).trim()
    : '';
  if (!isSafeHttpUrl(streamUrl)) {
    return { ok: false, error: 'invalid_stream_url' };
  }

  const contactPhone = sanitizeText(getVal('contactPhone', existing ? existing.contact_phone : ''), 24);
  if (contactPhone && !PHONE_RE.test(contactPhone)) {
    return { ok: false, error: 'invalid_contact_phone' };
  }

  const rawScope = body.genderScope !== undefined
    ? body.genderScope
    : (body.audience !== undefined ? body.audience : (existing ? existing.gender_scope : 'all'));
  const genderScope = String(rawScope || 'all').trim().toLowerCase();
  if (!VALID_GENDER_SCOPES.has(genderScope)) {
    return { ok: false, error: 'invalid_gender_scope' };
  }

  const notesEn = sanitizeText(getVal('notesEn', existing ? existing.notes_en : ''), 1200, true);
  const notesUr = sanitizeText(getVal('notesUr', existing ? existing.notes_ur : ''), 1400, true);

  const rawActive = getVal('isActive', existing ? Boolean(existing.is_active) : true);
  if (typeof rawActive !== 'boolean') {
    return { ok: false, error: 'invalid_is_active' };
  }
  const rawSort = getVal('sortOrder', existing ? Number(existing.sort_order) : 100);
  const sortOrder = Number.isFinite(Number(rawSort)) ? Math.max(0, Math.min(100000, Math.floor(Number(rawSort)))) : 100;

  return {
    ok: true,
    data: {
      titleEn,
      titleUr,
      khalifaId,
      hostNameEn,
      hostNameUr,
      dayOfWeek,
      timeText,
      timezone,
      frequency,
      venueEn,
      venueUr,
      city,
      state,
      countryCode,
      countryName,
      mapUrl,
      streamUrl,
      contactPhone,
      genderScope,
      notesEn,
      notesUr,
      isActive: rawActive ? 1 : 0,
      sortOrder
    }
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
  const guard = await authorizeAdmin(req, env, cors, false);
  if (!guard.ok) return guard.response;
  const { db } = guard;

  const url = new URL(req.url);
  const q = sanitizeText(url.searchParams.get('q') || '', 120).toLowerCase();
  const qLike = q ? ('%' + q + '%') : '';
  const limit = Math.max(1, Math.min(200, parseInt(url.searchParams.get('limit') || '100', 10) || 100));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);

  try {
    const [countRow, listRes] = await Promise.all([
      db
        .prepare(
          `SELECT COUNT(*) AS total FROM majalis_directory m
           WHERE (? = '' OR LOWER(m.title_en) LIKE ? OR LOWER(m.title_ur) LIKE ? OR LOWER(m.city) LIKE ? OR LOWER(m.state) LIKE ? OR LOWER(m.country_name) LIKE ?)`
        )
        .bind(qLike, qLike, qLike, qLike, qLike, qLike)
        .first(),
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
           WHERE (? = '' OR LOWER(m.title_en) LIKE ? OR LOWER(m.title_ur) LIKE ? OR LOWER(m.city) LIKE ? OR LOWER(m.state) LIKE ? OR LOWER(m.country_name) LIKE ?)
           ORDER BY m.sort_order ASC, m.title_en ASC
           LIMIT ? OFFSET ?`
        )
        .bind(qLike, qLike, qLike, qLike, qLike, qLike, limit, offset)
        .all()
    ]);

    const rows = listRes && Array.isArray(listRes.results) ? listRes.results : [];
    const majalis = rows.map(serializeMajlisRow);
    return jsonResponse(
      { ok: true, majalis, items: majalis, total: Number(countRow && countRow.total) || 0, limit, offset },
      200,
      req,
      env,
      cors
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  const guard = await authorizeAdmin(req, env, cors, true);
  if (!guard.ok) return guard.response;
  const { auth, db } = guard;

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }

  const checked = validateMajlisPayload(parsed.data, null);
  if (!checked.ok) {
    return jsonResponse({ ok: false, error: checked.error, message: checked.message }, 400, req, env, cors);
  }
  const d = checked.data;

  try {
    if (d.khalifaId) {
      const kExists = await db
        .prepare('SELECT id FROM khulafa_directory WHERE id = ? LIMIT 1')
        .bind(d.khalifaId)
        .first();
      if (!kExists) {
        return jsonResponse({ ok: false, error: 'khalifa_not_found' }, 400, req, env, cors);
      }
    }

    const id = 'maj_' + randomHex(10);
    const nowStr = toSqliteUtc();
    const createdBy = auth.user ? auth.user.id : null;

    await db
      .prepare(
        `INSERT INTO majalis_directory (
           id, title_en, title_ur, khalifa_id, host_name_en, host_name_ur,
           day_of_week, time_text, timezone, frequency, venue_en, venue_ur,
           city, state, country_code, country_name,
           map_url, stream_url, contact_phone, gender_scope,
           notes_en, notes_ur, is_active, sort_order,
           created_by, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id, d.titleEn, d.titleUr, d.khalifaId, d.hostNameEn, d.hostNameUr,
        d.dayOfWeek, d.timeText, d.timezone, d.frequency, d.venueEn, d.venueUr,
        d.city, d.state, d.countryCode, d.countryName,
        d.mapUrl, d.streamUrl, d.contactPhone, d.genderScope,
        d.notesEn, d.notesUr, d.isActive, d.sortOrder,
        createdBy, nowStr, nowStr
      )
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'directory.majlis_create',
      targetType: 'majalis_directory',
      targetId: id,
      details: { titleEn: d.titleEn, city: d.city, frequency: d.frequency, genderScope: d.genderScope },
      ipHash: await getClientIpHash(req, env)
    });

    const row = await db
      .prepare(
        `SELECT m.*, k.name_en AS khalifa_name_en, k.name_ur AS khalifa_name_ur
         FROM majalis_directory m
         LEFT JOIN khulafa_directory k ON k.id = m.khalifa_id
         WHERE m.id = ? LIMIT 1`
      )
      .bind(id)
      .first();
    return jsonResponse({ ok: true, majlis: serializeMajlisRow(row) }, 201, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}

export async function onRequestPut(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  const guard = await authorizeAdmin(req, env, cors, true);
  if (!guard.ok) return guard.response;
  const { auth, db } = guard;

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const url = new URL(req.url);
  const id = String(parsed.data.id || url.searchParams.get('id') || '').trim();
  if (!VALID_ID_RE.test(id)) {
    return jsonResponse({ ok: false, error: 'invalid_majlis_id' }, 400, req, env, cors);
  }

  try {
    const existing = await db.prepare('SELECT * FROM majalis_directory WHERE id = ? LIMIT 1').bind(id).first();
    if (!existing) {
      return jsonResponse({ ok: false, error: 'majlis_not_found' }, 404, req, env, cors);
    }

    const checked = validateMajlisPayload(parsed.data, existing);
    if (!checked.ok) {
      return jsonResponse({ ok: false, error: checked.error, message: checked.message }, 400, req, env, cors);
    }
    const d = checked.data;

    if (d.khalifaId) {
      const kExists = await db
        .prepare('SELECT id FROM khulafa_directory WHERE id = ? LIMIT 1')
        .bind(d.khalifaId)
        .first();
      if (!kExists) {
        return jsonResponse({ ok: false, error: 'khalifa_not_found' }, 400, req, env, cors);
      }
    }

    const nowStr = toSqliteUtc();
    await db
      .prepare(
        `UPDATE majalis_directory
         SET title_en = ?, title_ur = ?, khalifa_id = ?, host_name_en = ?, host_name_ur = ?,
             day_of_week = ?, time_text = ?, timezone = ?, frequency = ?, venue_en = ?, venue_ur = ?,
             city = ?, state = ?, country_code = ?, country_name = ?,
             map_url = ?, stream_url = ?, contact_phone = ?, gender_scope = ?,
             notes_en = ?, notes_ur = ?, is_active = ?, sort_order = ?,
             updated_at = ?
         WHERE id = ?`
      )
      .bind(
        d.titleEn, d.titleUr, d.khalifaId, d.hostNameEn, d.hostNameUr,
        d.dayOfWeek, d.timeText, d.timezone, d.frequency, d.venueEn, d.venueUr,
        d.city, d.state, d.countryCode, d.countryName,
        d.mapUrl, d.streamUrl, d.contactPhone, d.genderScope,
        d.notesEn, d.notesUr, d.isActive, d.sortOrder,
        nowStr, id
      )
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'directory.majlis_update',
      targetType: 'majalis_directory',
      targetId: id,
      details: { titleEn: d.titleEn, isActive: Boolean(d.isActive), genderScope: d.genderScope },
      ipHash: await getClientIpHash(req, env)
    });

    const row = await db
      .prepare(
        `SELECT m.*, k.name_en AS khalifa_name_en, k.name_ur AS khalifa_name_ur
         FROM majalis_directory m
         LEFT JOIN khulafa_directory k ON k.id = m.khalifa_id
         WHERE m.id = ? LIMIT 1`
      )
      .bind(id)
      .first();
    return jsonResponse({ ok: true, majlis: serializeMajlisRow(row) }, 200, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}

export async function onRequestDelete(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  const guard = await authorizeAdmin(req, env, cors, true);
  if (!guard.ok) return guard.response;
  const { auth, db } = guard;

  const url = new URL(req.url);
  let id = (url.searchParams.get('id') || '').trim();
  if (!id) {
    const parsed = await readJsonBody(req, 4096);
    if (parsed.ok && typeof parsed.data.id === 'string') {
      id = parsed.data.id.trim();
    }
  }
  if (!VALID_ID_RE.test(id)) {
    return jsonResponse({ ok: false, error: 'invalid_majlis_id' }, 400, req, env, cors);
  }

  try {
    const res = await db.prepare('DELETE FROM majalis_directory WHERE id = ?').bind(id).run();
    const deleted = Boolean(res && res.meta && Number(res.meta.changes) > 0);
    if (!deleted) {
      return jsonResponse({ ok: false, error: 'majlis_not_found' }, 404, req, env, cors);
    }

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'directory.majlis_delete',
      targetType: 'majalis_directory',
      targetId: id,
      details: { deleted: true },
      ipHash: await getClientIpHash(req, env)
    });

    return jsonResponse({ ok: true, deletedId: id, deleted: true }, 200, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
