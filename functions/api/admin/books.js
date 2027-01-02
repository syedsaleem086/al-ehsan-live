import { hasPermission } from '../../_lib/acl.js';
import {
  getClientIpHash,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf
} from '../../_lib/http.js';
import {
  getDb,
  requireAuth,
  writeAuditLog
} from '../../_lib/auth.js';
import {
  BOOKS_SETTING_KEY,
  getDefaultBooksClone,
  isAllowedBookUrl,
  loadBooksCatalog,
  MAX_BOOKS,
  normalizeBookRecord,
  saveBooksCatalog
} from '../../_lib/books.js';

const ALLOW_METHODS = 'GET, PUT, POST, OPTIONS';
const MAX_BODY_BYTES = 512 * 1024;

function canManageBooks(auth) {
  return Boolean(
    auth &&
    (
      auth.isSuperAdmin ||
      hasPermission(auth, 'AlEhsan::books_manage') ||
      hasPermission(auth, 'AlEhsan::services_manage') ||
      hasPermission(auth, 'AlEhsan::bayanaat_manage')
    )
  );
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
  if (!canManageBooks(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::books_manage' },
      403,
      req,
      env,
      cors
    );
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  const loaded = await loadBooksCatalog(db);
  return jsonResponse(
    {
      ok: true,
      books: loaded.books,
      popularIds: loaded.popularIds,
      isDefault: loaded.isDefault,
      updatedAt: loaded.updatedAt,
      updatedBy: loaded.updatedBy
    },
    200,
    req,
    env,
    cors
  );
}

export async function onRequestPut(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;
  if (!canManageBooks(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::books_manage' },
      403,
      req,
      env,
      cors
    );
  }

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
  }

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;
  const rawList = Array.isArray(body && body.books) ? body.books : null;
  if (!Array.isArray(rawList)) {
    return jsonResponse(
      { ok: false, error: 'invalid_books', message: 'books must be an array.' },
      400,
      req,
      env,
      cors
    );
  }
  if (rawList.length > MAX_BOOKS) {
    return jsonResponse(
      { ok: false, error: 'too_many_books', message: 'At most 100 books are allowed.' },
      400,
      req,
      env,
      cors
    );
  }

  const validated = [];
  const seenIds = new Set();
  for (let i = 0; i < rawList.length; i++) {
    const raw = rawList[i];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return jsonResponse({ ok: false, error: 'invalid_book_item', index: i }, 400, req, env, cors);
    }
    if (
      !isAllowedBookUrl(raw.pdfUrlEn) ||
      !isAllowedBookUrl(raw.pdfUrlUr) ||
      !isAllowedBookUrl(raw.externalUrl)
    ) {
      return jsonResponse(
        {
          ok: false,
          error: 'invalid_book_url',
          index: i,
          message: 'Only https://, http://, or relative docs/*.pdf URLs are permitted.'
        },
        400,
        req,
        env,
        cors
      );
    }
    const rec = normalizeBookRecord(raw, i);
    if (!rec) {
      return jsonResponse(
        { ok: false, error: 'invalid_book_item', index: i, message: 'Each book requires a title.' },
        400,
        req,
        env,
        cors
      );
    }
    if (seenIds.has(rec.id)) {
      return jsonResponse(
        { ok: false, error: 'duplicate_book_id', id: rec.id, index: i },
        400,
        req,
        env,
        cors
      );
    }
    seenIds.add(rec.id);
    validated.push(rec);
  }

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    const saved = await saveBooksCatalog(db, validated, (auth.user && auth.user.id) || 'admin');
    await writeAuditLog(db, {
      actorUserId: auth.user ? auth.user.id : null,
      actorEmail: auth.user ? auth.user.email : '',
      action: 'books.update',
      targetType: 'app_settings',
      targetId: BOOKS_SETTING_KEY,
      details: {
        count: saved.books.length,
        publishedCount: saved.books.filter((b) => b.status === 'published').length,
        popularIds: saved.popularIds
      },
      ipHash: await getClientIpHash(req, env)
    });

    return jsonResponse(
      {
        ok: true,
        books: saved.books,
        popularIds: saved.popularIds,
        isDefault: false,
        updatedAt: saved.updatedAt,
        updatedBy: saved.updatedBy
      },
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
  if (!canManageBooks(auth)) {
    return jsonResponse(
      { ok: false, error: 'forbidden', requiredPermission: 'AlEhsan::books_manage' },
      403,
      req,
      env,
      cors
    );
  }

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
  }

  const parsed = await readJsonBody(req, 64 * 1024);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data || {};
  const action = String(body.action || '').trim().toLowerCase();

  const db = getDb(env);
  if (!db) {
    return jsonResponse({ ok: false, error: 'db_not_configured' }, 503, req, env, cors);
  }

  try {
    if (action === 'reset_defaults') {
      const defaults = getDefaultBooksClone();
      const saved = await saveBooksCatalog(db, defaults, (auth.user && auth.user.id) || 'admin');
      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'books.reset_defaults',
        targetType: 'app_settings',
        targetId: BOOKS_SETTING_KEY,
        details: { count: saved.books.length, popularIds: saved.popularIds },
        ipHash: await getClientIpHash(req, env)
      });
      return jsonResponse({ ok: true, ...saved }, 200, req, env, cors);
    }

    if (action === 'set_popular') {
      const ids = Array.isArray(body.popularIds) ? body.popularIds.map((s) => String(s || '').trim()).filter(Boolean) : null;
      if (!ids) {
        return jsonResponse({ ok: false, error: 'invalid_popular_ids' }, 400, req, env, cors);
      }
      const loaded = await loadBooksCatalog(db);
      const rankMap = new Map();
      ids.forEach((id, i) => {
        if (!rankMap.has(id)) rankMap.set(id, i + 1);
      });
      let fallbackRank = ids.length + 1;
      const updatedBooks = loaded.books.map((b) => {
        if (rankMap.has(b.id)) {
          return { ...b, isPopular: true, popularOrder: rankMap.get(b.id) };
        }
        return { ...b, isPopular: false, popularOrder: fallbackRank++ };
      });
      const saved = await saveBooksCatalog(db, updatedBooks, (auth.user && auth.user.id) || 'admin');
      await writeAuditLog(db, {
        actorUserId: auth.user ? auth.user.id : null,
        actorEmail: auth.user ? auth.user.email : '',
        action: 'books.set_popular',
        targetType: 'app_settings',
        targetId: BOOKS_SETTING_KEY,
        details: { popularIds: saved.popularIds },
        ipHash: await getClientIpHash(req, env)
      });
      return jsonResponse({ ok: true, ...saved }, 200, req, env, cors);
    }

    return jsonResponse({ ok: false, error: 'unknown_action' }, 400, req, env, cors);
  } catch {
    return jsonResponse({ ok: false, error: 'database_error' }, 500, req, env, cors);
  }
}
