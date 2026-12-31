import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  sanitizeText,
  sha256Hex,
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
const SHA256_HEX_RE = /^[a-f0-9]{64}$/i;
const MAX_BODY_BYTES = 8192;
const DEFAULT_ALLOWED_DOWNLOAD_HOSTS = Object.freeze([
  'al-ehsan-live.pages.dev',
  'play.google.com',
  'al-ehsan.org',
  'www.al-ehsan.org'
]);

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
  androidApkSha256: '',
  releaseNotesEn: '',
  releaseNotesUr: '',
  updatedAt: null
});

function getAllowedDownloadHosts(env) {
  const allowed = new Set(DEFAULT_ALLOWED_DOWNLOAD_HOSTS);
  const extra = env && typeof env.ALLOWED_DOWNLOAD_HOSTS === 'string' ? env.ALLOWED_DOWNLOAD_HOSTS : '';
  if (extra) {
    const parts = extra.split(',');
    for (let i = 0; i < parts.length; i++) {
      const h = parts[i].trim().toLowerCase();
      if (h && /^[a-z0-9.-]+$/.test(h) && !h.startsWith('.') && !h.endsWith('.')) {
        allowed.add(h);
      }
    }
  }
  return allowed;
}

function compareSemver(a, b) {
  const pa = String(a || '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
  }
  return 0;
}

function validateHttpsUrl(raw, fallback, env = null) {
  if (raw === undefined) return { ok: true, value: fallback };
  if (typeof raw !== 'string') return { ok: false };
  const s = raw.trim();
  if (!s || s.length > 512 || /[\s\u0000-\u001F\u007F]/.test(s)) return { ok: false };
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:' || !parsed.hostname) return { ok: false };
    if (parsed.username || parsed.password) return { ok: false };
    const allowedHosts = getAllowedDownloadHosts(env);
    if (!allowedHosts.has(parsed.hostname.toLowerCase())) return { ok: false };
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false };
  }
}

function normalizeSha256(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.trim().toLowerCase();
  return SHA256_HEX_RE.test(s) ? s : '';
}

function serializeRelease(row, env = null, { includeAdminMeta = false } = {}) {
  const envApkSha = normalizeSha256(env && env.ANDROID_APK_SHA256);
  if (!row || typeof row !== 'object') {
    return { ...DEFAULT_RELEASE, androidApkSha256: envApkSha };
  }
  const latestWebBuild = Number(row.latest_web_build);
  const minWebBuild = Number(row.min_web_build);
  const latestAndroidCode = Number(row.latest_android_code);
  const minAndroidCode = Number(row.min_android_code);

  // Re-validate android_download_url on read against HTTPS + pinned hostname allowlist
  const safeUrlCheck = validateHttpsUrl(
    typeof row.android_download_url === 'string' ? row.android_download_url : '',
    DEFAULT_RELEASE.androidDownloadUrl,
    env
  );
  const safeDownloadUrl = safeUrlCheck.ok ? safeUrlCheck.value : DEFAULT_RELEASE.androidDownloadUrl;
  const apkSha = normalizeSha256(row.android_apk_sha256) || envApkSha;

  const out = {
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
    androidDownloadUrl: safeDownloadUrl,
    androidApkSha256: apkSha,
    releaseNotesEn: typeof row.release_notes_en === 'string' ? row.release_notes_en : '',
    releaseNotesUr: typeof row.release_notes_ur === 'string' ? row.release_notes_ur : '',
    updatedAt: row.updated_at || null
  };

  // Never expose admin email/updatedBy PII on public unauthenticated GET
  if (includeAdminMeta) {
    out.updatedBy = row.updated_by || '';
  }
  return out;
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

function validateReleaseNotes(raw, maxLen, fallback) {
  if (raw === undefined) return { ok: true, value: fallback };
  if (raw === null) return { ok: true, value: '' };
  if (typeof raw !== 'string') return { ok: false };
  return { ok: true, value: sanitizeText(raw, maxLen, true) };
}

function getVersionCacheKey(req) {
  try {
    return new Request(new URL(req.url).origin + '/api/app/version?_cache=v2', { method: 'GET' });
  } catch {
    return null;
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

export async function onRequestGet(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const cache = (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
  const cacheKey = cache ? getVersionCacheKey(req) : null;
  const reqCacheControl = (req.headers.get('Cache-Control') || '').toLowerCase();
  const bypassEdgeCache = reqCacheControl.includes('no-cache') || reqCacheControl.includes('no-store');

  if (cache && cacheKey && !bypassEdgeCache) {
    try {
      const cached = await cache.match(cacheKey);
      if (cached) {
        const cachedEtag = cached.headers.get('ETag') || '';
        const inm = (req.headers.get('If-None-Match') || '').trim();
        if (cachedEtag && inm) {
          const tags = inm.split(',').map((s) => s.trim());
          if (tags.includes(cachedEtag) || tags.includes(cachedEtag.replace(/^W\//, '')) || tags.includes('*')) {
            return new Response(null, {
              status: 304,
              headers: {
                ETag: cachedEtag,
                'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
                'X-Content-Type-Options': 'nosniff',
                ...cors
              }
            });
          }
        }
        const headers = new Headers(cached.headers);
        Object.entries(cors).forEach(([k, v]) => headers.set(k, v));
        return new Response(cached.body, { status: cached.status, headers });
      }
    } catch {
      // Fall through to D1 read
    }
  }

  let release = serializeRelease(null, env, { includeAdminMeta: false });
  const db = getDb(env);
  if (db) {
    try {
      const row = await db
        .prepare("SELECT * FROM app_releases WHERE id = 'current' LIMIT 1")
        .first();
      if (row) {
        release = serializeRelease(row, env, { includeAdminMeta: false });
      }
    } catch {
      // Fallback to default release if table is not yet migrated or DB is temporarily unavailable
    }
  }

  const payload = { ok: true, release };
  const payloadStr = JSON.stringify(payload);
  const etag = 'W/"' + (await sha256Hex(payloadStr)).slice(0, 16) + '"';
  const cacheControl = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600';

  const inm = (req.headers.get('If-None-Match') || '').trim();
  if (inm) {
    const tags = inm.split(',').map((s) => s.trim());
    if (tags.includes(etag) || tags.includes(etag.replace(/^W\//, '')) || tags.includes('*')) {
      return new Response(null, {
        status: 304,
        headers: {
          ETag: etag,
          'Cache-Control': cacheControl,
          'X-Content-Type-Options': 'nosniff',
          ...cors
        }
      });
    }
  }

  const response = jsonResponse(
    payload,
    200,
    req,
    env,
    {
      ETag: etag,
      'Cache-Control': cacheControl,
      ...cors
    }
  );

  if (cache && cacheKey) {
    const putPromise = cache.put(cacheKey, response.clone()).catch(() => {});
    if (context && typeof context.waitUntil === 'function') {
      context.waitUntil(putPromise);
    }
  }

  return response;
}

export async function onRequestPut(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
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
      cors
    );
  }

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  let currentRelease = serializeRelease(null, env, { includeAdminMeta: true });
  try {
    const existingRow = await db
      .prepare("SELECT * FROM app_releases WHERE id = 'current' LIMIT 1")
      .first();
    if (existingRow) {
      currentRelease = serializeRelease(existingRow, env, { includeAdminMeta: true });
    }
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }

  const latestWebVersion = validateSemver(body.latestWebVersion, currentRelease.latestWebVersion);
  if (!latestWebVersion.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_latest_web_version', message: 'latestWebVersion must be a valid semver string (e.g. 1.1.0).' },
      400,
      req,
      env,
      cors
    );
  }

  const minWebVersion = validateSemver(body.minWebVersion, currentRelease.minWebVersion);
  if (!minWebVersion.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_min_web_version', message: 'minWebVersion must be a valid semver string (e.g. 1.1.0).' },
      400,
      req,
      env,
      cors
    );
  }

  const latestWebBuild = validatePositiveInt(body.latestWebBuild, currentRelease.latestWebBuild);
  if (!latestWebBuild.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_latest_web_build', message: 'latestWebBuild must be an integer between 1 and 999999.' },
      400,
      req,
      env,
      cors
    );
  }

  const minWebBuild = validatePositiveInt(body.minWebBuild, currentRelease.minWebBuild);
  if (!minWebBuild.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_min_web_build', message: 'minWebBuild must be an integer between 1 and 999999.' },
      400,
      req,
      env,
      cors
    );
  }

  const latestAndroidVersion = validateSemver(body.latestAndroidVersion, currentRelease.latestAndroidVersion);
  if (!latestAndroidVersion.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_latest_android_version', message: 'latestAndroidVersion must be a valid semver string (e.g. 1.1.0).' },
      400,
      req,
      env,
      cors
    );
  }

  const latestAndroidCode = validatePositiveInt(body.latestAndroidCode, currentRelease.latestAndroidCode);
  if (!latestAndroidCode.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_latest_android_code', message: 'latestAndroidCode must be an integer between 1 and 999999.' },
      400,
      req,
      env,
      cors
    );
  }

  const minAndroidCode = validatePositiveInt(body.minAndroidCode, currentRelease.minAndroidCode);
  if (!minAndroidCode.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_min_android_code', message: 'minAndroidCode must be an integer between 1 and 999999.' },
      400,
      req,
      env,
      cors
    );
  }

  // Enforce server-side monotonicity invariants so an inverted policy can never lock clients in an endless update loop
  if (compareSemver(minWebVersion.value, latestWebVersion.value) > 0) {
    return jsonResponse(
      { ok: false, error: 'invalid_version_range', message: 'minWebVersion cannot exceed latestWebVersion.' },
      400,
      req,
      env,
      cors
    );
  }
  if (minWebBuild.value > latestWebBuild.value) {
    return jsonResponse(
      { ok: false, error: 'invalid_build_range', message: 'minWebBuild cannot exceed latestWebBuild.' },
      400,
      req,
      env,
      cors
    );
  }
  if (minAndroidCode.value > latestAndroidCode.value) {
    return jsonResponse(
      { ok: false, error: 'invalid_android_code_range', message: 'minAndroidCode cannot exceed latestAndroidCode.' },
      400,
      req,
      env,
      cors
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
        cors
      );
    }
    forceUpdate = body.forceUpdate;
  }

  const androidDownloadUrl = validateHttpsUrl(body.androidDownloadUrl, currentRelease.androidDownloadUrl, env);
  if (!androidDownloadUrl.ok) {
    return jsonResponse(
      {
        ok: false,
        error: 'invalid_android_download_url',
        message: 'androidDownloadUrl must be an HTTPS URL on an allowed release domain.'
      },
      400,
      req,
      env,
      cors
    );
  }

  if (body.androidApkSha256 !== undefined && body.androidApkSha256 !== null && body.androidApkSha256 !== '') {
    if (typeof body.androidApkSha256 !== 'string' || !SHA256_HEX_RE.test(body.androidApkSha256.trim())) {
      return jsonResponse(
        { ok: false, error: 'invalid_apk_sha256', message: 'androidApkSha256 must be a 64-character SHA-256 hex digest.' },
        400,
        req,
        env,
        cors
      );
    }
  }

  const releaseNotesEn = validateReleaseNotes(body.releaseNotesEn, 500, currentRelease.releaseNotesEn);
  if (!releaseNotesEn.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_release_notes_en', message: 'releaseNotesEn must be a string (max 500 chars).' },
      400,
      req,
      env,
      cors
    );
  }

  const releaseNotesUr = validateReleaseNotes(body.releaseNotesUr, 600, currentRelease.releaseNotesUr);
  if (!releaseNotesUr.ok) {
    return jsonResponse(
      { ok: false, error: 'invalid_release_notes_ur', message: 'releaseNotesUr must be a string (max 600 chars).' },
      400,
      req,
      env,
      cors
    );
  }

  // Store non-PII user ID in public-facing release table (admin email is recorded only in private audit_logs)
  const updatedBy = sanitizeText((auth.user && auth.user.id) || 'admin', 128);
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

    // Immediately purge cached public GET /api/app/version entry
    const cache = (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
    const cacheKey = cache ? getVersionCacheKey(req) : null;
    if (cache && cacheKey) {
      try {
        await cache.delete(cacheKey);
      } catch {
        // Non-fatal cache purge failure
      }
    }

    const savedRow = await db
      .prepare("SELECT * FROM app_releases WHERE id = 'current' LIMIT 1")
      .first();
    const release = serializeRelease(savedRow, env, { includeAdminMeta: true });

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
        ...cors
      }
    );
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
