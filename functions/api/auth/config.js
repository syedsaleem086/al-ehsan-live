import { getDb, isLocalDevBypassAllowed } from '../../_lib/auth.js';
import { getCorsHeaders, isDisallowedOrigin, jsonResponse } from '../../_lib/http.js';

const ALLOW_METHODS = 'GET, OPTIONS';

const DEFAULT_APP_RELEASE = Object.freeze({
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
  releaseNotesUr: ''
});

function serializeAppRelease(row) {
  if (!row || typeof row !== 'object') {
    return { ...DEFAULT_APP_RELEASE };
  }
  const latestWebBuild = Number(row.latest_web_build);
  const minWebBuild = Number(row.min_web_build);
  const latestAndroidCode = Number(row.latest_android_code);
  const minAndroidCode = Number(row.min_android_code);
  return {
    latestWebVersion: typeof row.latest_web_version === 'string' && row.latest_web_version.trim()
      ? row.latest_web_version.trim()
      : DEFAULT_APP_RELEASE.latestWebVersion,
    minWebVersion: typeof row.min_web_version === 'string' && row.min_web_version.trim()
      ? row.min_web_version.trim()
      : DEFAULT_APP_RELEASE.minWebVersion,
    latestWebBuild: Number.isInteger(latestWebBuild) && latestWebBuild > 0
      ? latestWebBuild
      : DEFAULT_APP_RELEASE.latestWebBuild,
    minWebBuild: Number.isInteger(minWebBuild) && minWebBuild > 0
      ? minWebBuild
      : DEFAULT_APP_RELEASE.minWebBuild,
    latestAndroidVersion: typeof row.latest_android_version === 'string' && row.latest_android_version.trim()
      ? row.latest_android_version.trim()
      : DEFAULT_APP_RELEASE.latestAndroidVersion,
    latestAndroidCode: Number.isInteger(latestAndroidCode) && latestAndroidCode > 0
      ? latestAndroidCode
      : DEFAULT_APP_RELEASE.latestAndroidCode,
    minAndroidCode: Number.isInteger(minAndroidCode) && minAndroidCode > 0
      ? minAndroidCode
      : DEFAULT_APP_RELEASE.minAndroidCode,
    forceUpdate: row.force_update === undefined || row.force_update === null
      ? DEFAULT_APP_RELEASE.forceUpdate
      : Boolean(Number(row.force_update)),
    androidDownloadUrl: typeof row.android_download_url === 'string' && row.android_download_url.trim()
      ? row.android_download_url.trim()
      : DEFAULT_APP_RELEASE.androidDownloadUrl,
    releaseNotesEn: typeof row.release_notes_en === 'string' ? row.release_notes_en : '',
    releaseNotesUr: typeof row.release_notes_ur === 'string' ? row.release_notes_ur : '',
    updatedAt: row.updated_at || null,
    updatedBy: row.updated_by || ''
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
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const db = getDb(env);
  const hasDb = Boolean(db);
  const clientId = env && typeof env.GOOGLE_CLIENT_ID === 'string' ? env.GOOGLE_CLIENT_ID.trim() : '';
  const clientSecret = env && typeof env.GOOGLE_CLIENT_SECRET === 'string' ? env.GOOGLE_CLIENT_SECRET.trim() : '';
  const googleConfigured = Boolean(clientId && clientSecret);
  const devLoginEnabled = isLocalDevBypassAllowed(req, env);
  const rawRestrict = env && env.RESTRICT_GMAIL_ONLY !== undefined ? String(env.RESTRICT_GMAIL_ONLY).trim().toLowerCase() : '';
  const restrictGmailOnly = rawRestrict === 'true' || rawRestrict === '1';
  const recoveryHash = env && typeof env.ADMIN_RECOVERY_PASSWORD_HASH === 'string' ? env.ADMIN_RECOVERY_PASSWORD_HASH.trim() : '';
  const recoverySecret = env && typeof env.ADMIN_RECOVERY_SECRET === 'string' ? env.ADMIN_RECOVERY_SECRET.trim() : '';
  const superAdmins = env && typeof env.SUPER_ADMIN_EMAILS === 'string' ? env.SUPER_ADMIN_EMAILS.trim() : '';
  const recoveryEnabled = Boolean(hasDb && superAdmins && (recoveryHash || recoverySecret));

  let appRelease = { ...DEFAULT_APP_RELEASE };
  if (db) {
    try {
      const row = await db
        .prepare("SELECT * FROM app_releases WHERE id = 'current' LIMIT 1")
        .first();
      if (row) {
        appRelease = serializeAppRelease(row);
      }
    } catch {
      // Fall back to defaults when app_releases table is unavailable
    }
  }

  return jsonResponse({
    ok: true,
    authRequired: true,
    hasDb,
    googleConfigured,
    recoveryEnabled,
    devLoginEnabled,
    restrictGmailOnly,
    appRelease
  }, 200, req, env);
}
