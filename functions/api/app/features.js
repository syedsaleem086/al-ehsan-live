import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  randomHex,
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
import {
  appendFrontendFeaturesHistory,
  buildHumanChangeSummary,
  buildResetFeaturesConfig,
  compactFeaturesConfig,
  describeTemplateChanges,
  FEATURE_BY_ID,
  FEATURE_CATALOG,
  getBuiltInFeatureTemplates,
  getFrontendFeaturesConfig,
  getFrontendFeaturesHistory,
  getFrontendFeaturesTemplates,
  MAX_FEATURE_TEMPLATES,
  saveFrontendFeaturesConfig,
  saveFrontendFeaturesTemplates,
  serializeHistoryForAdmin,
  serializeTemplatesForAdmin,
  summarizeFeatureChanges,
  validateAndNormalizeFeaturesConfig
} from '../../_lib/features.js';

const ALLOW_METHODS = 'GET, PUT, POST, DELETE, OPTIONS';
const MAX_BODY_BYTES = 524288;
const MEM_CACHE_TTL_MS = 5000;

// DB-scoped in-process fast cache (instant invalidation on write) + async write lock
const MEM_CACHE = new WeakMap();
const WRITE_LOCKS = new WeakMap();

export function invalidateFeaturesMemoryCache(db) {
  if (db && typeof db === 'object') {
    MEM_CACHE.delete(db);
  }
}

async function withFeaturesWriteLock(db, taskFn) {
  if (!db || typeof db !== 'object') return taskFn();
  const prev = WRITE_LOCKS.get(db) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => { release = resolve; });
  const chained = prev.then(() => current);
  WRITE_LOCKS.set(db, chained);
  await prev;
  try {
    return await taskFn();
  } finally {
    release();
    if (WRITE_LOCKS.get(db) === chained) {
      WRITE_LOCKS.delete(db);
    }
  }
}

const GROUP_LABELS = {
  sections: ['Main Sections', 'مرکزی حصے'],
  home_widgets: ['Home Widgets', 'ہوم اسکرین حصے'],
  tools: ['Menu & Tools', 'مینو اور سہولیات'],
  subfeatures: ['Inside Modules', 'اندرونی حصے']
};

const SUBGROUP_LABELS = {
  quran: ['Quran Features', 'قرآن کے اندرونی حصے'],
  salat: ['Salat & Saum Features', 'نماز و روزہ کے اندرونی حصے'],
  zikr: ['Zikr & Wazaif Features', 'ذکر و وظائف کے اندرونی حصے'],
  duas: ['Masnoon Duas Categories', 'مسنون دعاؤں کے حصے'],
  masaail: ['Masaail (Hanafi) Categories', 'مسائل (حنفی) کے حصے'],
  mamulat: ["5 Naqshbandi Ma'mulat Features", '۵ نقشبندی معمولات کے اندرونی حصے'],
  majlis_shaik: ['Majlis / Shaik Near Me', 'مجلس اور شیخِ قریب'],
  hundi: ['Digital Hundi & Zakaat Sections', 'ڈیجیٹل ہنڈی و زکوٰۃ کے حصے'],
  bayanaat: ['Bayanaat Tabs', 'بیانات کے حصے'],
  announcements: ['Announcements Options', 'اعلانات کے اختیارات'],
  books: ['Books (Hazrath Peer Zulfiqar DB)', 'کتبِ حضرت کے حصے']
};

export function getFeaturesCacheKey(req) {
  try {
    return new Request(new URL(req.url).origin + '/api/app/features?_cache=v2', { method: 'GET' });
  } catch {
    return null;
  }
}

export async function purgeFeaturesEdgeCache(req) {
  const cache = (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
  const cacheKey = cache ? getFeaturesCacheKey(req) : null;
  if (cache && cacheKey) {
    try {
      await cache.delete(cacheKey);
    } catch {
      // Non-fatal cache purge failure
    }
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
  const cacheKey = cache ? getFeaturesCacheKey(req) : null;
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
                'Cache-Control': 'public, max-age=30, s-maxage=180, stale-while-revalidate=300',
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

  const db = getDb(env);
  const cacheControl = 'public, max-age=30, s-maxage=180, stale-while-revalidate=300';
  const inm = (req.headers.get('If-None-Match') || '').trim();

  // Fast DB-scoped in-process cache (sub-ms response under high concurrent load; cleared on every write)
  let memEntry = (!bypassEdgeCache && db && typeof db === 'object') ? MEM_CACHE.get(db) : null;
  if (memEntry && memEntry.expiresAt > Date.now()) {
    if (inm) {
      const tags = inm.split(',').map((s) => s.trim());
      if (tags.includes(memEntry.etag) || tags.includes(memEntry.etag.replace(/^W\//, '')) || tags.includes('*')) {
        return new Response(null, {
          status: 304,
          headers: {
            ETag: memEntry.etag,
            'Cache-Control': cacheControl,
            'X-Content-Type-Options': 'nosniff',
            ...cors
          }
        });
      }
    }
    return new Response(memEntry.payloadStr, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ETag: memEntry.etag,
        'Cache-Control': cacheControl,
        'X-Content-Type-Options': 'nosniff',
        ...cors
      }
    });
  }

  const featureConfig = await getFrontendFeaturesConfig(db, { includeMeta: false });
  const payload = { ok: true, featureConfig };
  const payloadStr = JSON.stringify(payload);
  const etag = 'W/"' + (await sha256Hex(payloadStr)).slice(0, 16) + '"';

  if (db && typeof db === 'object') {
    MEM_CACHE.set(db, { payloadStr, etag, expiresAt: Date.now() + MEM_CACHE_TTL_MS });
  }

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

  const response = new Response(payloadStr, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ETag: etag,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      ...cors
    }
  });

  if (cache && cacheKey) {
    const putPromise = cache.put(cacheKey, response.clone()).catch(() => {});
    if (context && typeof context.waitUntil === 'function') {
      context.waitUntil(putPromise);
    }
  }

  return response;
}

async function requireSuperAdminWrite(req, env, cors) {
  if (isDisallowedOrigin(req, env)) {
    return { ok: false, response: jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env) };
  }
  const auth = await requirePermission(req, env, 'AlEhsan::settings');
  if (!auth.ok) return { ok: false, response: auth.response };
  if (!auth.isSuperAdmin) {
    return {
      ok: false,
      response: jsonResponse(
        { ok: false, error: 'super_admin_required', message: 'Only a Super Admin can manage app features.' },
        403,
        req,
        env,
        cors
      )
    };
  }
  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return {
      ok: false,
      response: jsonResponse(
        { ok: false, error: csrf.error || 'csrf_invalid' },
        csrf.status || 403,
        req,
        env,
        cors
      )
    };
  }
  const db = getDb(env);
  if (!db) {
    return { ok: false, response: jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors) };
  }
  return { ok: true, auth, db };
}

export async function handleSuperAdminFeaturesPut(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  const guard = await requireSuperAdminWrite(req, env, cors);
  if (!guard.ok) return guard.response;
  const { auth, db } = guard;

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }

  try {
    return await withFeaturesWriteLock(db, async () => {
      const before = await getFrontendFeaturesConfig(db, { includeMeta: true });
      const payload = parsed.data && parsed.data.featureConfig && typeof parsed.data.featureConfig === 'object'
        ? parsed.data.featureConfig
        : parsed.data;

      const forceOverwrite = Boolean(parsed.data && parsed.data.forceOverwrite === true);
      const rawBaseRev = parsed.data && parsed.data.baseRevision !== undefined
        ? parsed.data.baseRevision
        : (payload && payload.baseRevision !== undefined ? payload.baseRevision : undefined);

      if (!forceOverwrite && rawBaseRev !== undefined && rawBaseRev !== null && rawBaseRev !== '') {
        const baseRevNum = Number(rawBaseRev);
        if (Number.isInteger(baseRevNum) && baseRevNum !== Number(before.revision)) {
          const latestHistory = await getFrontendFeaturesHistory(db);
          return jsonResponse(
            {
              ok: false,
              error: 'version_conflict',
              message: 'Another Super Admin saved newer changes while you were editing.',
              currentRevision: before.revision,
              featureConfig: before,
              history: serializeHistoryForAdmin(latestHistory)
            },
            409,
            req,
            env,
            { 'Cache-Control': 'no-store', ...cors }
          );
        }
      }

      const validated = validateAndNormalizeFeaturesConfig(payload, {
        strict: true,
        existing: before,
        bumpRevision: true
      });
      if (!validated.ok) {
        return jsonResponse(
          { ok: false, error: validated.error, message: validated.message },
          400,
          req,
          env,
          cors
        );
      }

      const actorId = (auth.user && auth.user.id) || 'super_admin';
      const actorName = (auth.user && (auth.user.displayName || auth.user.email)) || 'Super Admin';
      const saved = await saveFrontendFeaturesConfig(db, validated.value, actorId);
      invalidateFeaturesMemoryCache(db);
      await purgeFeaturesEdgeCache(req);

      const diff = summarizeFeatureChanges(before, saved);
      const summary = buildHumanChangeSummary(diff);
      const historyList = await appendFrontendFeaturesHistory(db, {
        id: `rev_${saved.revision}_${Date.now()}`,
        revision: saved.revision,
        action: 'save',
        labelEn: summary.en,
        labelUr: summary.ur,
        actorName,
        actorEmail: (auth.user && auth.user.email) || '',
        savedAt: saved.updatedAt,
        config: saved
      });

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'settings.frontend_features_update',
        targetType: 'app_settings',
        targetId: 'frontend_features',
        details: {
          revision: saved.revision,
          summary: summary.en,
          changes: diff
        },
        ipHash: await getClientIpHash(req, env)
      });

      return jsonResponse(
        {
          ok: true,
          featureConfig: saved,
          history: serializeHistoryForAdmin(historyList),
          catalogCount: FEATURE_CATALOG.length
        },
        200,
        req,
        env,
        {
          'Cache-Control': 'no-store',
          ...cors
        }
      );
    });
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}

export async function handleSuperAdminFeaturesAction(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  const guard = await requireSuperAdminWrite(req, env, cors);
  if (!guard.ok) return guard.response;
  const { auth, db } = guard;

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data || {};
  const action = String(body.action || '').trim().toLowerCase();

  try {
    return await withFeaturesWriteLock(db, async () => {
    const before = await getFrontendFeaturesConfig(db, { includeMeta: true });
    const actorId = (auth.user && auth.user.id) || 'super_admin';
    const actorName = (auth.user && (auth.user.displayName || auth.user.email)) || 'Super Admin';

    if (action === 'restore_defaults') {
      const scope = String(body.scope || 'all').trim().toLowerCase();
      const group = String(body.group || '').trim().toLowerCase();
      const parent = String(body.parent || '').trim().toLowerCase();
      const featureId = String(body.featureId || '').trim();

      if (!['all', 'group', 'subgroup', 'parent', 'feature'].includes(scope)) {
        return jsonResponse({ ok: false, error: 'invalid_restore_scope', message: 'Invalid restore scope.' }, 400, req, env, cors);
      }

      const built = buildResetFeaturesConfig(before, { scope, group, parent, featureId });
      if (built.resetCount === 0) {
        return jsonResponse({ ok: false, error: 'unknown_restore_target', message: 'Nothing matched the selected restore target.' }, 400, req, env, cors);
      }

      const saved = await saveFrontendFeaturesConfig(db, built.config, actorId);
      invalidateFeaturesMemoryCache(db);
      await purgeFeaturesEdgeCache(req);

      let labelEn = 'Restored complete app to default settings';
      let labelUr = 'پوری ایپ کی ترتیبات اصل حالت پر بحال کی گئیں';
      if (scope === 'group') {
        const gl = GROUP_LABELS[group] || [group, group];
        labelEn = `Restored "${gl[0]}" group to defaults`;
        labelUr = `"${gl[1]}" گروپ اصل حالت پر بحال کیا گیا`;
      } else if (scope === 'subgroup') {
        const sl = SUBGROUP_LABELS[parent] || [parent, parent];
        labelEn = `Restored "${sl[0]}" to defaults`;
        labelUr = `"${sl[1]}" اصل حالت پر بحال کیا گیا`;
      } else if (scope === 'parent') {
        const pm = FEATURE_BY_ID[parent];
        const pEn = pm ? pm.titleEn : parent;
        const pUr = pm ? pm.titleUr : parent;
        labelEn = `Restored "${pEn}" inner options to defaults`;
        labelUr = `"${pUr}" کے اندرونی اختیارات اصل حالت پر بحال کیے گئے`;
      } else if (scope === 'feature') {
        const fm = FEATURE_BY_ID[featureId];
        labelEn = `Restored "${fm ? fm.titleEn : featureId}" to defaults`;
        labelUr = `"${fm ? fm.titleUr : featureId}" اصل حالت پر بحال کیا گیا`;
      }

      const historyList = await appendFrontendFeaturesHistory(db, {
        id: `rev_${saved.revision}_${Date.now()}`,
        revision: saved.revision,
        action: `restore_${scope}`,
        labelEn,
        labelUr,
        actorName,
        actorEmail: (auth.user && auth.user.email) || '',
        savedAt: saved.updatedAt,
        config: saved
      });

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'settings.frontend_features_reset',
        targetType: 'app_settings',
        targetId: 'frontend_features',
        details: {
          revision: saved.revision,
          scope,
          group: group || undefined,
          parent: parent || undefined,
          featureId: featureId || undefined,
          resetCount: built.resetCount,
          summary: labelEn
        },
        ipHash: await getClientIpHash(req, env)
      });

      return jsonResponse(
        {
          ok: true,
          featureConfig: saved,
          history: serializeHistoryForAdmin(historyList),
          resetCount: built.resetCount
        },
        200,
        req,
        env,
        { 'Cache-Control': 'no-store', ...cors }
      );
    }

    if (action === 'restore_history') {
      const historyId = String(body.historyId || '').trim();
      const targetRevision = Number(body.revision);
      const history = await getFrontendFeaturesHistory(db);
      const match = history.find((h) => (historyId && h.id === historyId) || (Number.isInteger(targetRevision) && h.revision === targetRevision));
      if (!match || !match.config) {
        return jsonResponse({ ok: false, error: 'history_entry_not_found', message: 'Saved version could not be found.' }, 404, req, env, cors);
      }

      const validated = validateAndNormalizeFeaturesConfig(match.config, {
        strict: false,
        replaceAll: true,
        existing: before,
        bumpRevision: true
      });
      const saved = await saveFrontendFeaturesConfig(db, validated.value, actorId);
      invalidateFeaturesMemoryCache(db);
      await purgeFeaturesEdgeCache(req);

      const labelEn = `Restored version #${match.revision} (${match.labelEn || 'Previous version'})`;
      const labelUr = `ورژن #${match.revision} بحال کیا گیا`;

      const historyList = await appendFrontendFeaturesHistory(db, {
        id: `rev_${saved.revision}_${Date.now()}`,
        revision: saved.revision,
        action: 'restore_history',
        labelEn,
        labelUr,
        actorName,
        actorEmail: (auth.user && auth.user.email) || '',
        savedAt: saved.updatedAt,
        config: saved
      });

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'settings.frontend_features_restore',
        targetType: 'app_settings',
        targetId: 'frontend_features',
        details: {
          revision: saved.revision,
          restoredFromRevision: match.revision,
          summary: labelEn
        },
        ipHash: await getClientIpHash(req, env)
      });

      return jsonResponse(
        {
          ok: true,
          featureConfig: saved,
          history: serializeHistoryForAdmin(historyList),
          restoredFromRevision: match.revision
        },
        200,
        req,
        env,
        { 'Cache-Control': 'no-store', ...cors }
      );
    }

    if (action === 'create_template') {
      const name = sanitizeText(String(body.name || ''), 80);
      const description = sanitizeText(String(body.description || ''), 220);
      if (name.length < 2) {
        return jsonResponse({ ok: false, error: 'invalid_template_name', message: 'Please enter a template name (at least 2 characters).' }, 400, req, env, cors);
      }

      const customList = await getFrontendFeaturesTemplates(db);
      if (customList.length >= MAX_FEATURE_TEMPLATES) {
        return jsonResponse(
          { ok: false, error: 'template_limit_reached', message: `You can save up to ${MAX_FEATURE_TEMPLATES} custom templates. Delete an old template first.` },
          400,
          req,
          env,
          cors
        );
      }

      let snapshotCfg = before;
      if (body.featureConfig && typeof body.featureConfig === 'object') {
        const val = validateAndNormalizeFeaturesConfig(body.featureConfig, { strict: true, replaceAll: true });
        if (!val.ok) {
          return jsonResponse({ ok: false, error: val.error, message: val.message }, 400, req, env, cors);
        }
        snapshotCfg = val.value;
      }

      const nowIso = toSqliteUtc();
      const newTpl = {
        id: `tpl_${randomHex(8)}`,
        name,
        description,
        builtIn: false,
        createdBy: actorName,
        createdAt: nowIso,
        updatedAt: nowIso,
        config: compactFeaturesConfig(snapshotCfg)
      };

      const savedList = await saveFrontendFeaturesTemplates(db, [newTpl, ...customList], actorId);
      const serialized = serializeTemplatesForAdmin(savedList);
      const createdSummary = serialized.find((t) => t.id === newTpl.id) || null;

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'settings.frontend_features_template_create',
        targetType: 'app_settings',
        targetId: newTpl.id,
        details: { templateId: newTpl.id, name, description },
        ipHash: await getClientIpHash(req, env)
      });

      return jsonResponse(
        { ok: true, template: createdSummary, templates: serialized },
        200,
        req,
        env,
        { 'Cache-Control': 'no-store', ...cors }
      );
    }

    if (action === 'update_template') {
      const templateId = String(body.templateId || '').trim();
      if (!templateId) {
        return jsonResponse({ ok: false, error: 'missing_template_id', message: 'Template ID is required.' }, 400, req, env, cors);
      }
      const builtIns = getBuiltInFeatureTemplates();
      if (builtIns.some((t) => t.id === templateId)) {
        return jsonResponse({ ok: false, error: 'builtin_template_readonly', message: 'Built-in starter templates cannot be edited. Save a custom copy instead.' }, 400, req, env, cors);
      }
      const customList = await getFrontendFeaturesTemplates(db);
      const idx = customList.findIndex((t) => t.id === templateId);
      if (idx === -1) {
        return jsonResponse({ ok: false, error: 'template_not_found', message: 'Saved template could not be found.' }, 404, req, env, cors);
      }

      const prev = customList[idx];
      const nextName = body.name !== undefined ? sanitizeText(String(body.name || ''), 80) : prev.name;
      if (nextName.length < 2) {
        return jsonResponse({ ok: false, error: 'invalid_template_name', message: 'Template name must be at least 2 characters.' }, 400, req, env, cors);
      }
      const nextDesc = body.description !== undefined ? sanitizeText(String(body.description || ''), 220) : (prev.description || '');
      let nextCfg = prev.config;
      if (body.updateConfig === true) {
        if (body.featureConfig && typeof body.featureConfig === 'object') {
          const val = validateAndNormalizeFeaturesConfig(body.featureConfig, { strict: true, replaceAll: true });
          if (!val.ok) {
            return jsonResponse({ ok: false, error: val.error, message: val.message }, 400, req, env, cors);
          }
          nextCfg = compactFeaturesConfig(val.value);
        } else {
          nextCfg = compactFeaturesConfig(before);
        }
      }

      const nextList = customList.slice();
      nextList[idx] = {
        ...prev,
        name: nextName,
        description: nextDesc,
        updatedAt: toSqliteUtc(),
        config: nextCfg
      };

      const savedList = await saveFrontendFeaturesTemplates(db, nextList, actorId);
      const serialized = serializeTemplatesForAdmin(savedList);

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'settings.frontend_features_template_update',
        targetType: 'app_settings',
        targetId: templateId,
        details: { templateId, name: nextName, updatedConfig: Boolean(body.updateConfig) },
        ipHash: await getClientIpHash(req, env)
      });

      return jsonResponse(
        { ok: true, template: serialized.find((t) => t.id === templateId) || null, templates: serialized },
        200,
        req,
        env,
        { 'Cache-Control': 'no-store', ...cors }
      );
    }

    if (action === 'delete_template') {
      const templateId = String(body.templateId || '').trim();
      if (!templateId) {
        return jsonResponse({ ok: false, error: 'missing_template_id', message: 'Template ID is required.' }, 400, req, env, cors);
      }
      const builtIns = getBuiltInFeatureTemplates();
      if (builtIns.some((t) => t.id === templateId)) {
        return jsonResponse({ ok: false, error: 'builtin_template_readonly', message: 'Built-in starter templates cannot be deleted.' }, 400, req, env, cors);
      }
      const customList = await getFrontendFeaturesTemplates(db);
      const found = customList.find((t) => t.id === templateId);
      if (!found) {
        return jsonResponse({ ok: false, error: 'template_not_found', message: 'Saved template could not be found.' }, 404, req, env, cors);
      }

      const nextList = customList.filter((t) => t.id !== templateId);
      const savedList = await saveFrontendFeaturesTemplates(db, nextList, actorId);
      const serialized = serializeTemplatesForAdmin(savedList);

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'settings.frontend_features_template_delete',
        targetType: 'app_settings',
        targetId: templateId,
        details: { templateId, name: found.name },
        ipHash: await getClientIpHash(req, env)
      });

      return jsonResponse(
        { ok: true, deletedId: templateId, templates: serialized },
        200,
        req,
        env,
        { 'Cache-Control': 'no-store', ...cors }
      );
    }

    if (action === 'get_template') {
      const templateId = String(body.templateId || '').trim();
      const customList = await getFrontendFeaturesTemplates(db);
      const all = [...customList, ...getBuiltInFeatureTemplates()];
      const match = all.find((t) => t.id === templateId);
      if (!match) {
        return jsonResponse({ ok: false, error: 'template_not_found', message: 'Saved template could not be found.' }, 404, req, env, cors);
      }
      const hydrated = validateAndNormalizeFeaturesConfig(match.config || {}, { strict: false, replaceAll: true }).value;
      const desc = describeTemplateChanges(hydrated);
      return jsonResponse(
        {
          ok: true,
          template: {
            id: match.id,
            name: match.name,
            nameUr: match.nameUr || '',
            description: match.description || '',
            descriptionUr: match.descriptionUr || '',
            builtIn: Boolean(match.builtIn),
            createdBy: match.createdBy || 'Super Admin',
            createdAt: match.createdAt || null,
            updatedAt: match.updatedAt || null,
            summary: {
              totalModified: desc.totalModified,
              hiddenCount: desc.hiddenCount,
              renamedCount: desc.renamedCount,
              reorderedCount: desc.reorderedCount,
              scheduledCount: desc.scheduledCount,
              audienceCount: desc.audienceCount
            },
            changesPreview: desc.changesPreview
          },
          featureConfig: hydrated
        },
        200,
        req,
        env,
        { 'Cache-Control': 'no-store', ...cors }
      );
    }

    if (action === 'apply_template') {
      const templateId = String(body.templateId || '').trim();
      const customList = await getFrontendFeaturesTemplates(db);
      const all = [...customList, ...getBuiltInFeatureTemplates()];
      const match = all.find((t) => t.id === templateId);
      if (!match) {
        return jsonResponse({ ok: false, error: 'template_not_found', message: 'Saved template could not be found.' }, 404, req, env, cors);
      }

      const validated = validateAndNormalizeFeaturesConfig(match.config || {}, {
        strict: false,
        replaceAll: true,
        existing: before,
        bumpRevision: true
      });
      const saved = await saveFrontendFeaturesConfig(db, validated.value, actorId);
      invalidateFeaturesMemoryCache(db);
      await purgeFeaturesEdgeCache(req);

      const labelEn = `Applied template "${match.name}"`;
      const labelUr = `ٹیمپلیٹ "${match.nameUr || match.name}" لاگو کیا گیا`;

      const historyList = await appendFrontendFeaturesHistory(db, {
        id: `rev_${saved.revision}_${Date.now()}`,
        revision: saved.revision,
        action: 'apply_template',
        labelEn,
        labelUr,
        actorName,
        actorEmail: (auth.user && auth.user.email) || '',
        savedAt: saved.updatedAt,
        config: saved
      });

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'settings.frontend_features_template_apply',
        targetType: 'app_settings',
        targetId: match.id,
        details: { revision: saved.revision, templateId: match.id, name: match.name },
        ipHash: await getClientIpHash(req, env)
      });

      return jsonResponse(
        {
          ok: true,
          featureConfig: saved,
          history: serializeHistoryForAdmin(historyList),
          templates: serializeTemplatesForAdmin(customList),
          appliedTemplate: { id: match.id, name: match.name }
        },
        200,
        req,
        env,
        { 'Cache-Control': 'no-store', ...cors }
      );
    }

    return jsonResponse({ ok: false, error: 'invalid_action', message: 'Unknown feature action.' }, 400, req, env, cors);
    });
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}

export async function handleSuperAdminFeaturesReset(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  const guard = await requireSuperAdminWrite(req, env, cors);
  if (!guard.ok) return guard.response;
  const { auth, db } = guard;

  try {
    return await withFeaturesWriteLock(db, async () => {
      const before = await getFrontendFeaturesConfig(db, { includeMeta: true });
      const built = buildResetFeaturesConfig(before, { scope: 'all' });
      const actorId = (auth.user && auth.user.id) || 'super_admin';
      const actorName = (auth.user && (auth.user.displayName || auth.user.email)) || 'Super Admin';
      const saved = await saveFrontendFeaturesConfig(db, built.config, actorId);
      invalidateFeaturesMemoryCache(db);
      await purgeFeaturesEdgeCache(req);

      const historyList = await appendFrontendFeaturesHistory(db, {
        id: `rev_${saved.revision}_${Date.now()}`,
        revision: saved.revision,
        action: 'restore_all',
        labelEn: 'Restored complete app to default settings',
        labelUr: 'پوری ایپ کی ترتیبات اصل حالت پر بحال کی گئیں',
        actorName,
        actorEmail: (auth.user && auth.user.email) || '',
        savedAt: saved.updatedAt,
        config: saved
      });

      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'settings.frontend_features_reset',
        targetType: 'app_settings',
        targetId: 'frontend_features',
        details: {
          revision: saved.revision,
          scope: 'all',
          resetAllToDefaults: true
        },
        ipHash: await getClientIpHash(req, env)
      });

      return jsonResponse(
        {
          ok: true,
          featureConfig: saved,
          history: serializeHistoryForAdmin(historyList),
          catalogCount: FEATURE_CATALOG.length
        },
        200,
        req,
        env,
        {
          'Cache-Control': 'no-store',
          ...cors
        }
      );
    });
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}

export async function onRequestPut(context) {
  return handleSuperAdminFeaturesPut(context);
}

export async function onRequestPost(context) {
  return handleSuperAdminFeaturesAction(context);
}

export async function onRequestDelete(context) {
  return handleSuperAdminFeaturesReset(context);
}
