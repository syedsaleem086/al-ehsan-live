import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  sanitizeText,
  verifyCsrf
} from '../../_lib/http.js';
import {
  getDb,
  requirePermission,
  toSqliteUtc,
  writeAuditLog
} from '../../_lib/auth.js';

const ALLOW_METHODS = 'GET, PUT, OPTIONS';
const SEMVER_RE = /^\d+\.\d+\.\d+$/;
const MAX_BODY_BYTES = 8192;

const DEFAULT_RELEASE = Object.freeze({
  latestWebVersion: '1.1.0',
  minWebVersion: '1.1.0',
  latestWebBuild: 2,
  minWebBuild: 2,
  latestAndroidVersion: '1.1.0',
  latestAndroidCode: 2,
  minAndroidCode: 2,
  forceUpdate: true,
  androidDownloadUrl: 'https://al-ehsan-live.pages.dev/',
  releaseNotesEn: '',
  releaseNotesUr: '',
  updatedAt: null,
  updatedBy: ''
});

function serializeRelease(row) {
  if (!row || typeof row !== 'object') {
    return { ...DEFAULT_RELEASE };
  }
  const latestWebBuild = Number(row.latest_web_build);
  const minWebBuild = Number(row.min_web_build);
  const latestAndroidCode = Number(row.latest_android_code);
  const minAndroidCode = Number(row.min_android_code);

  return {
    latestWebVersion: typeof row.latest_web_version === 'string' && SEMVER_RE.test(row.latest_web_version.trim())
      ? row.latest_web_version.trim()
      : DEFAULT_RELEASE.latestWebVersion,
    minWebVersion: typeof row.min_web_version === 'string' && SEMVER_RE.test(row.min_web_version.trim())
      ? row.min_web_version.trim()
      : DEFAULT_RELEASE.minWebVersion,
    latestWebBuild: Number.isInteger(latestWebBuild) && latestWebBuild >= 1 && latestWebBuild <= 999999
      ? latestWebBuild
      : DEFAULT_RELEASE.latestWebBuild,
    minWebBuild: Number.isInteger(minWebBuild) && minWebBuild >= 1 && minWebBuild <= 999999
      ? minWebBuild
      : DEFAULT_RELEASE.minWebBuild,
    latestAndroidVersion: typeof row.latest_android_version === 'string' && SEMVER_RE.test(row.latest_android_version.trim())
      ? row.latest_android_version.trim()
      : DEFAULT_RELEASE.latestAndroidVersion,
    latestAndroidCode: Number.isInteger(latestAndroidCode) && latestAndroidCode >= 1 && latestAndroidCode <= 999999
      ? latestAndroidCode
      : DEFAULT_RELEASE.latestAndroidCode,
    minAndroidCode: Number.isInteger(minAndroidCode) && minAndroidCode >= 1 && minAndroidCode <= 999999
      ? minAndroidCode
      : DEFAULT_RELEASE.minAndroidCode,
    forceUpdate: row.force_update === undefined || row.force_update === null
      ? DEFAULT_RELEASE.forceUpdate
      : Boolean(Number(row.force_update)),
    androidDownloadUrl: typeof row.android_download_url === 'string' && row.android_download_url.trim()
      ? row.android_download_url.trim()
      : DEFAULT_RELEASE.androidDownloadUrl,
    releaseNotesEn: typeof row.release_notes_en === 'string' ? row.release_notes_en : '',
    releaseNotesUr: typeof row.release_notes_ur === 'string' ? row.release_notes_ur : '',
    updatedAt: row.updated_at || null,
    updatedBy: row.updated_by || ''
  };
}

function validateSemver(raw, fallback) {
  if (raw === undefined) return { ok: true, value: fallback };
  if (typeof raw !== 'string') return { ok: false };
  const s = raw.trim();
  if (!SEMVER_RE.test(s)) return { ok: false };
  return { ok: true, value: s };
}

function validatePositiveInt(raw, fallback) {
  if (raw === undefined) return { ok: true, value: fallback };
  if (typeof raw === 'boolean' || raw === null) return { ok: false };
  if (typeof raw === 'string' && !/^\d+$/.test(raw.trim())) return { ok: false };
  if (typeof raw !== 'number' && typeof raw !== 'string') return { ok: false };
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 999999) return { ok: false };
  return { ok: true, value: n };
}

function validateHttpsUrl(raw, fallback) {
  if (raw === undefined) return { ok: true, value: fallback };
  if (typeof raw !== 'string') return { ok: false };
  const s = raw.trim();
  if (!s || s.length > 512 || /[\s\u0000-\u001F\u007F]/.test(s)) return { ok: false };
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:' || !parsed.hostname) return { ok: false };
    if (parsed.username || parsed.password) return { ok: false };
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false };
  }
}

function validateReleaseNotes(raw, maxLen, fallback) {
  if (raw === undefined) return { ok: true, value: fallback };
  if (raw === null) return { ok: true, value: '' };
  if (typeof raw !== 'string') return { ok: false };
  return { ok: true, value: sanitizeText(raw, maxLen, true) };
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

  let release = { ...DEFAULT_RELEASE };
  const db = getDb(env);
  if (db) {
    try {
      const row = await db
        .prepare("SELECT * FROM app_releases WHERE id = 'current' LIMIT 1")
        .first();
      if (row) {
        release = serializeRelease(row);
      }
    } catch {
      // Fallback to default release if table is not yet migrated or DB is temporarily unavailable
    }
  }

  return jsonResponse(
    { ok: true, release },
    200,
    req,
    env,
    {
      'Cache-Control': 'no-store',
      ...getCorsHeaders(req, env, ALLOW_METHODS)
    }
  );
}

export async function onRequestPut(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requirePermission(req, env, 'AlEhsan::settings');
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse(
      { ok: false, error: csrf.error || 'csrf_invalid' },
      csrf.status || 403,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse(
      { ok: false, error: parsed.error },
      parsed.status,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }
  const body = parsed.data;

  const db = getDb(env);
  if (!db) {
    return jsonResponse(
      { ok: false, error: 'db_not_configured' },
      503,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  let currentRelease = { ...DEFAULT_RELEASE };
  try {
    const existingRow = await db
      .prepare("SELECT * FROM app_releases WHERE id = 'current' LIMIT 1")
      .first();
    if (existingRow) {
      currentRelease = serializeRelease(existingRow);
    }
  } catch {
    return jsonResponse(
      { ok: false, error: 'database_error' },
      500,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const latestWebVersion = validateSemver(body.latestWebVersion, currentRelease.latestWebVersion);
  if (!latestWebVersion.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_latest_web_version', message: 'latestWebVersion must be a valid semver string (e.g. 1.1.0).' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const minWebVersion = validateSemver(body.minWebVersion, currentRelease.minWebVersion);
  if (!minWebVersion.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_min_web_version', message: 'minWebVersion must be a valid semver string (e.g. 1.1.0).' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const latestWebBuild = validatePositiveInt(body.latestWebBuild, currentRelease.latestWebBuild);
  if (!latestWebBuild.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_latest_web_build', message: 'latestWebBuild must be an integer between 1 and 999999.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const minWebBuild = validatePositiveInt(body.minWebBuild, currentRelease.minWebBuild);
  if (!minWebBuild.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_min_web_build', message: 'minWebBuild must be an integer between 1 and 999999.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const latestAndroidVersion = validateSemver(body.latestAndroidVersion, currentRelease.latestAndroidVersion);
  if (!latestAndroidVersion.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_latest_android_version', message: 'latestAndroidVersion must be a valid semver string (e.g. 1.1.0).' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const latestAndroidCode = validatePositiveInt(body.latestAndroidCode, currentRelease.latestAndroidCode);
  if (!latestAndroidCode.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_latest_android_code', message: 'latestAndroidCode must be an integer between 1 and 999999.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const minAndroidCode = validatePositiveInt(body.minAndroidCode, currentRelease.minAndroidCode);
  if (!minAndroidCode.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_min_android_code', message: 'minAndroidCode must be an integer between 1 and 999999.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  let forceUpdate = currentRelease.forceUpdate;
  if (body.forceUpdate !== undefined) {
    if (typeof body.forceUpdate !== 'boolean') {
      return jsonResponse(
        { ok: false, error: 'invalid_force_update', message: 'forceUpdate must be a boolean.' },
        400,
        req,
        env,
        getCorsHeaders(req, env, ALLOW_METHODS)
      );
    }
    forceUpdate = body.forceUpdate;
  }

  const androidDownloadUrl = validateHttpsUrl(body.androidDownloadUrl, currentRelease.androidDownloadUrl);
  if (!androidDownloadUrl.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_android_download_url', message: 'androidDownloadUrl must be a valid HTTPS URL.' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const releaseNotesEn = validateReleaseNotes(body.releaseNotesEn, 500, currentRelease.releaseNotesEn);
  if (!releaseNotesEn.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_release_notes_en', message: 'releaseNotesEn must be a string (max 500 chars).' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const releaseNotesUr = validateReleaseNotes(body.releaseNotesUr, 600, currentRelease.releaseNotesUr);
  if (!releaseNotesUr.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_release_notes_ur', message: 'releaseNotesUr must be a string (max 600 chars).' },
      400,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }

  const updatedBy = sanitizeText(
    (auth.user && (auth.user.email || auth.user.displayName || auth.user.id)) || '',
    160
  );
  const updatedAt = toSqliteUtc();

  try {
    await db
      .prepare(
        `INSERT INTO app_releases (
           id,
           latest_web_version,
           min_web_version,
           latest_web_build,
           min_web_build,
           latest_android_version,
           latest_android_code,
           min_android_code,
           force_update,
           android_download_url,
           release_notes_en,
           release_notes_ur,
           updated_by,
           updated_at
         ) VALUES ('current', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           latest_web_version = excluded.latest_web_version,
           min_web_version = excluded.min_web_version,
           latest_web_build = excluded.latest_web_build,
           min_web_build = excluded.min_web_build,
           latest_android_version = excluded.latest_android_version,
           latest_android_code = excluded.latest_android_code,
           min_android_code = excluded.min_android_code,
           force_update = excluded.force_update,
           android_download_url = excluded.android_download_url,
           release_notes_en = excluded.release_notes_en,
           release_notes_ur = excluded.release_notes_ur,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      )
      .bind(
        latestWebVersion.value,
        minWebVersion.value,
        latestWebBuild.value,
        minWebBuild.value,
        latestAndroidVersion.value,
        latestAndroidCode.value,
        minAndroidCode.value,
        forceUpdate ? 1 : 0,
        androidDownloadUrl.value,
        releaseNotesEn.value,
        releaseNotesUr.value,
        updatedBy,
        updatedAt
      )
      .run();

    const savedRow = await db
      .prepare("SELECT * FROM app_releases WHERE id = 'current' LIMIT 1")
      .first();
    const release = serializeRelease(savedRow);

    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'settings.app_version_update',
      targetType: 'app_release',
      targetId: 'current',
      details: {
        before: currentRelease,
        after: release
      },
      ipHash: await getClientIpHash(req, env)
    });

    return jsonResponse(
      { ok: true, release },
      200,
      req,
      env,
      {
        'Cache-Control': 'no-store',
        ...getCorsHeaders(req, env, ALLOW_METHODS)
      }
    );
  } catch {
    return jsonResponse(
      { ok: false, error: 'database_error' },
      500,
      req,
      env,
      getCorsHeaders(req, env, ALLOW_METHODS)
    );
  }
}
