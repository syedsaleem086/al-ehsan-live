import { getDb, getOnboardingPolicy, isLocalDevBypassAllowed } from '../../_lib/auth.js';
import { getFrontendFeaturesConfig } from '../../_lib/features.js';
import { getCorsHeaders, isDisallowedOrigin, jsonResponse } from '../../_lib/http.js';

const ALLOW_METHODS = 'GET, OPTIONS';
const SHA256_HEX_RE = /^[a-f0-9]{64}$/i;
const DEFAULT_ALLOWED_DOWNLOAD_HOSTS = Object.freeze([
  'al-ehsan-live.pages.dev',
  'play.google.com',
  'al-ehsan.org',
  'www.al-ehsan.org'
]);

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
  androidApkSha256: '',
  releaseNotesEn: '',
  releaseNotesUr: ''
});

function sanitizeDownloadUrl(raw, env) {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 512) {
    return DEFAULT_APP_RELEASE.androidDownloadUrl;
  }
  const allowed = new Set(DEFAULT_ALLOWED_DOWNLOAD_HOSTS);
  const extra = env && typeof env.ALLOWED_DOWNLOAD_HOSTS === 'string' ? env.ALLOWED_DOWNLOAD_HOSTS : '';
  if (extra) {
    const parts = extra.split(',');
    for (let i = 0; i < parts.length; i++) {
      const h = parts[i].trim().toLowerCase();
      if (h && /^[a-z0-9.-]+$/.test(h)) allowed.add(h);
    }
  }
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) {
      return DEFAULT_APP_RELEASE.androidDownloadUrl;
    }
    if (!allowed.has(parsed.hostname.toLowerCase())) {
      return DEFAULT_APP_RELEASE.androidDownloadUrl;
    }
    return parsed.toString();
  } catch {
    return DEFAULT_APP_RELEASE.androidDownloadUrl;
  }
}

function isValidRecoveryHashSpec(spec) {
  const parts = String(spec || '').split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = parseInt(parts[1], 10);
  return Number.isFinite(iterations) && iterations >= 10000 && iterations <= 100000 && /^[0-9a-f]{16,}$/i.test(parts[2]) && /^[0-9a-f]{64}$/i.test(parts[3]);
}

function serializeAppRelease(row, env) {
  const envApkSha = env && typeof env.ANDROID_APK_SHA256 === 'string' && SHA256_HEX_RE.test(env.ANDROID_APK_SHA256.trim())
    ? env.ANDROID_APK_SHA256.trim().toLowerCase()
    : '';
  if (!row || typeof row !== 'object') {
    return { ...DEFAULT_APP_RELEASE, androidApkSha256: envApkSha };
  }
  const latestWebBuild = Number(row.latest_web_build);
  const minWebBuild = Number(row.min_web_build);
  const latestAndroidCode = Number(row.latest_android_code);
  const minAndroidCode = Number(row.min_android_code);
  const rowSha = typeof row.android_apk_sha256 === 'string' && SHA256_HEX_RE.test(row.android_apk_sha256.trim())
    ? row.android_apk_sha256.trim().toLowerCase()
    : '';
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
    androidDownloadUrl: sanitizeDownloadUrl(row.android_download_url, env),
    androidApkSha256: rowSha || envApkSha,
    releaseNotesEn: typeof row.release_notes_en === 'string' ? row.release_notes_en : '',
    releaseNotesUr: typeof row.release_notes_ur === 'string' ? row.release_notes_ur : '',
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
  const recoveryEnabled = Boolean(
    hasDb &&
    superAdmins &&
    (isValidRecoveryHashSpec(recoveryHash) || recoverySecret.length >= 12)
  );

  let appRelease = serializeAppRelease(null, env);
  if (db) {
    try {
      const row = await db
        .prepare("SELECT * FROM app_releases WHERE id = 'current' LIMIT 1")
        .first();
      if (row) {
        appRelease = serializeAppRelease(row, env);
      }
    } catch {
      // Fall back to defaults when app_releases table is unavailable
    }
  }

  const [onboardingPolicy, featureConfig] = await Promise.all([
    getOnboardingPolicy(db),
    getFrontendFeaturesConfig(db, { includeMeta: false })
  ]);

  return jsonResponse({
    ok: true,
    authRequired: true,
    hasDb,
    googleConfigured,
    recoveryEnabled,
    devLoginEnabled,
    restrictGmailOnly,
    appRelease,
    onboardingPolicy,
    featureConfig
  }, 200, req, env);
}
