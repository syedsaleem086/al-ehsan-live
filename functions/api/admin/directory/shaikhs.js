import { hasPermission } from '../../../_lib/acl.js';
import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  isValidEmail,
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
import { serializeShaikhRow } from '../../directory/shaikhs.js';

const ALLOW_METHODS = 'GET, POST, PUT, DELETE, OPTIONS';
const MAX_BODY_BYTES = 32 * 1024;
const VALID_ID_RE = /^[A-Za-z0-9_\-]{3,128}$/;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;
const PHONE_RE = /^\+?[0-9\s\-()]{5,24}$/;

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

function validateShaikhPayload(body, existing = null) {
  const getVal = (key, fallback) => (body[key] !== undefined ? body[key] : fallback);
  const nameEn = sanitizeText(getVal('nameEn', existing ? existing.name_en : ''), 140);
  if (!nameEn || nameEn.length < 2) {
    return { ok: false, error: 'invalid_name_en', message: 'nameEn is required (2-140 chars).' };
  }
  const nameUr = sanitizeText(getVal('nameUr', existing ? existing.name_ur : ''), 160);
  const titleEn = sanitizeText(getVal('titleEn', existing ? existing.title_en : ''), 140);
  const titleUr = sanitizeText(getVal('titleUr', existing ? existing.title_ur : ''), 160);
  const city = sanitizeText(getVal('city', existing ? existing.city : ''), 80);
  const state = sanitizeText(getVal('state', existing ? existing.state : ''), 80);
  const rawCountryCode = sanitizeText(getVal('countryCode', existing ? existing.country_code : ''), 4).toUpperCase();
  if (rawCountryCode && !COUNTRY_CODE_RE.test(rawCountryCode)) {
    return { ok: false, error: 'invalid_country_code' };
  }
  const countryName = sanitizeText(getVal('countryName', existing ? existing.country_name : ''), 80);
  const phone = sanitizeText(getVal('phone', existing ? existing.phone : ''), 24);
  if (phone && !PHONE_RE.test(phone)) {
    return { ok: false, error: 'invalid_phone' };
  }
  const whatsapp = sanitizeText(getVal('whatsapp', existing ? existing.whatsapp : ''), 24);
  if (whatsapp && !PHONE_RE.test(whatsapp)) {
    return { ok: false, error: 'invalid_whatsapp' };
  }
  const email = sanitizeText(getVal('email', existing ? existing.email : ''), 160).toLowerCase();
  if (email && !isValidEmail(email)) {
    return { ok: false, error: 'invalid_email' };
  }
  const address = sanitizeText(getVal('address', existing ? existing.address : ''), 240);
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
      nameEn,
      nameUr,
      titleEn,
      titleUr,
      city,
      state,
      countryCode: rawCountryCode,
      countryName,
      phone,
      whatsapp,
      email,
      address,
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
          `SELECT COUNT(*) AS total FROM khulafa_directory
           WHERE (? = '' OR LOWER(name_en) LIKE ? OR LOWER(name_ur) LIKE ? OR LOWER(city) LIKE ? OR LOWER(state) LIKE ? OR LOWER(country_name) LIKE ?)`
        )
        .bind(qLike, qLike, qLike, qLike, qLike, qLike)
        .first(),
      db
        .prepare(
          `SELECT id, name_en, name_ur, title_en, title_ur,
                  city, state, country_code, country_name,
                  phone, whatsapp, email, address,
                  notes_en, notes_ur, is_active, sort_order,
                  created_by, created_at, updated_at
           FROM khulafa_directory
           WHERE (? = '' OR LOWER(name_en) LIKE ? OR LOWER(name_ur) LIKE ? OR LOWER(city) LIKE ? OR LOWER(state) LIKE ? OR LOWER(country_name) LIKE ?)
           ORDER BY sort_order ASC, name_en ASC
           LIMIT ? OFFSET ?`
        )
        .bind(qLike, qLike, qLike, qLike, qLike, qLike, limit, offset)
        .all()
    ]);

    const rows = listRes && Array.isArray(listRes.results) ? listRes.results : [];
    const shaikhs = rows.map(serializeShaikhRow);
    return jsonResponse(
      { ok: true, shaikhs, items: shaikhs, total: Number(countRow && countRow.total) || 0, limit, offset },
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

  const checked = validateShaikhPayload(parsed.data, null);
  if (!checked.ok) {
    return jsonResponse({ ok: false, error: checked.error, message: checked.message }, 400, req, env, cors);
  }

  const d = checked.data;
  const id = 'shk_' + randomHex(10);
  const nowStr = toSqliteUtc();
  const createdBy = auth.user ? auth.user.id : null;

  try {
    await db
      .prepare(
        `INSERT INTO khulafa_directory (
           id, name_en, name_ur, title_en, title_ur,
           city, state, country_code, country_name,
           phone, whatsapp, email, address,
           notes_en, notes_ur, is_active, sort_order,
           created_by, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id, d.nameEn, d.nameUr, d.titleEn, d.titleUr,
        d.city, d.state, d.countryCode, d.countryName,
        d.phone, d.whatsapp, d.email, d.address,
        d.notesEn, d.notesUr, d.isActive, d.sortOrder,
        createdBy, nowStr, nowStr
      )
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'directory.shaikh_create',
      targetType: 'khulafa_directory',
      targetId: id,
      details: { nameEn: d.nameEn, city: d.city, countryName: d.countryName },
      ipHash: await getClientIpHash(req, env)
    });

    const row = await db.prepare('SELECT * FROM khulafa_directory WHERE id = ? LIMIT 1').bind(id).first();
    return jsonResponse({ ok: true, shaikh: serializeShaikhRow(row) }, 201, req, env, cors);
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
    return jsonResponse({ ok: false, error: 'invalid_shaikh_id' }, 400, req, env, cors);
  }

  try {
    const existing = await db.prepare('SELECT * FROM khulafa_directory WHERE id = ? LIMIT 1').bind(id).first();
    if (!existing) {
      return jsonResponse({ ok: false, error: 'shaikh_not_found' }, 404, req, env, cors);
    }

    const checked = validateShaikhPayload(parsed.data, existing);
    if (!checked.ok) {
      return jsonResponse({ ok: false, error: checked.error, message: checked.message }, 400, req, env, cors);
    }

    const d = checked.data;
    const nowStr = toSqliteUtc();
    await db
      .prepare(
        `UPDATE khulafa_directory
         SET name_en = ?, name_ur = ?, title_en = ?, title_ur = ?,
             city = ?, state = ?, country_code = ?, country_name = ?,
             phone = ?, whatsapp = ?, email = ?, address = ?,
             notes_en = ?, notes_ur = ?, is_active = ?, sort_order = ?,
             updated_at = ?
         WHERE id = ?`
      )
      .bind(
        d.nameEn, d.nameUr, d.titleEn, d.titleUr,
        d.city, d.state, d.countryCode, d.countryName,
        d.phone, d.whatsapp, d.email, d.address,
        d.notesEn, d.notesUr, d.isActive, d.sortOrder,
        nowStr, id
      )
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'directory.shaikh_update',
      targetType: 'khulafa_directory',
      targetId: id,
      details: { nameEn: d.nameEn, isActive: Boolean(d.isActive) },
      ipHash: await getClientIpHash(req, env)
    });

    const row = await db.prepare('SELECT * FROM khulafa_directory WHERE id = ? LIMIT 1').bind(id).first();
    return jsonResponse({ ok: true, shaikh: serializeShaikhRow(row) }, 200, req, env, cors);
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
    return jsonResponse({ ok: false, error: 'invalid_shaikh_id' }, 400, req, env, cors);
  }

  try {
    const res = await db.prepare('DELETE FROM khulafa_directory WHERE id = ?').bind(id).run();
    const deleted = Boolean(res && res.meta && Number(res.meta.changes) > 0);
    if (!deleted) {
      return jsonResponse({ ok: false, error: 'shaikh_not_found' }, 404, req, env, cors);
    }

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'directory.shaikh_delete',
      targetType: 'khulafa_directory',
      targetId: id,
      details: { deleted: true },
      ipHash: await getClientIpHash(req, env)
    });

    return jsonResponse({ ok: true, deletedId: id, deleted: true }, 200, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
