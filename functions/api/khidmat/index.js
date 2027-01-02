import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  randomHex,
  readJsonBody,
  sanitizeText,
  verifyCsrf
} from '../../_lib/http.js';
import {
  getDb,
  requireAuth,
  toSqliteUtc,
  writeAuditLog
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, POST, OPTIONS';
const MAX_BODY_BYTES = 16 * 1024;
const COUNTRY_CODE_RE = /^[A-Z]{2}$/;

function parseAreas(areaStr) {
  if (typeof areaStr !== 'string' || !areaStr.trim()) return [];
  return areaStr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function serializeMemberKhidmat(row) {
  const areas = parseAreas(row.area);
  return {
    id: row.id,
    userId: row.user_id,
    area: row.area || '',
    khidmatAreas: areas,
    skills: row.skills || '',
    skillsNote: row.skills || row.notes || '',
    availability: row.availability || '',
    city: row.city || '',
    state: row.state || '',
    countryCode: row.country_code || '',
    countryName: row.country_code || '',
    notes: row.notes || '',
    status: row.status || 'pending',
    reviewedAt: row.reviewed_at || null,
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

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const res = await db
      .prepare(
        `SELECT id, user_id, area, skills, availability, city, state, country_code,
                notes, status, reviewed_at, created_at, updated_at
         FROM khidmat_volunteers
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 50`
      )
      .bind(auth.user.id)
      .all();
    const rows = res && Array.isArray(res.results) ? res.results : [];
    const submissions = rows.map(serializeMemberKhidmat);

    return jsonResponse(
      { ok: true, submissions, items: submissions },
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
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
  }

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  // Extract khidmatAreas[] or area string (never collects female-restricted PII)
  let areasList = [];
  if (Array.isArray(body.khidmatAreas)) {
    for (let i = 0; i < body.khidmatAreas.length && areasList.length < 12; i++) {
      const a = sanitizeText(body.khidmatAreas[i], 60);
      if (a && !areasList.includes(a)) areasList.push(a);
    }
  } else if (typeof body.area === 'string' && body.area.trim()) {
    const parts = body.area.split(',');
    for (let i = 0; i < parts.length && areasList.length < 12; i++) {
      const a = sanitizeText(parts[i], 60);
      if (a && !areasList.includes(a)) areasList.push(a);
    }
  }

  if (!areasList.length) {
    return jsonResponse(
      { ok: false, error: 'missing_khidmat_areas', message: 'Select at least one Khidmat area.' },
      400,
      req,
      env,
      cors
    );
  }

  const area = areasList.join(', ').slice(0, 240);
  const availability = sanitizeText(body.availability || '', 200);
  const city = sanitizeText(body.city !== undefined ? body.city : (auth.user.city || ''), 80);
  const state = sanitizeText(body.state !== undefined ? body.state : (auth.user.state || ''), 80);

  let countryCode = sanitizeText(
    body.countryCode !== undefined ? body.countryCode : (auth.user.countryCode || ''),
    4
  ).toUpperCase();
  if (countryCode && !COUNTRY_CODE_RE.test(countryCode)) {
    countryCode = '';
  }
  const countryNameInput = sanitizeText(
    body.countryName !== undefined ? body.countryName : (auth.user.countryName || ''),
    80
  );
  const storedCountry = countryCode || countryNameInput;

  const skills = sanitizeText(
    body.skillsNote !== undefined ? body.skillsNote : (body.skills || ''),
    1000,
    true
  );
  const notes = sanitizeText(body.notes || '', 1000, true);

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const id = 'khd_' + randomHex(10);
    const nowStr = toSqliteUtc();

    await db
      .prepare(
        `INSERT INTO khidmat_volunteers (
           id, user_id, area, skills, availability, city, state, country_code,
           notes, status, admin_notes, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', ?, ?)`
      )
      .bind(id, auth.user.id, area, skills, availability, city, state, storedCountry, notes, nowStr, nowStr)
      .run();

    await writeAuditLog(db, {
      actorUserId: auth.user.id,
      actorEmail: auth.user.email || '',
      action: 'khidmat.submit',
      targetType: 'khidmat_volunteer',
      targetId: id,
      details: { areas: areasList, city, state },
      ipHash: await getClientIpHash(req, env)
    });

    const row = await db
      .prepare(
        `SELECT id, user_id, area, skills, availability, city, state, country_code,
                notes, status, reviewed_at, created_at, updated_at
         FROM khidmat_volunteers
         WHERE id = ? LIMIT 1`
      )
      .bind(id)
      .first();

    const submission = serializeMemberKhidmat(row);
    if (countryNameInput) submission.countryName = countryNameInput;

    return jsonResponse({ ok: true, submission }, 201, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
