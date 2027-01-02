import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  sha256Hex
} from '../_lib/http.js';
import { getDb } from '../_lib/auth.js';
import { getPopularBookIds, loadBooksCatalog } from '../_lib/books.js';

const ALLOW_METHODS = 'GET, OPTIONS';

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
  const loaded = await loadBooksCatalog(db);
  // Public feed excludes hidden admin drafts; keeps published and coming_soon books
  const publicBooks = (loaded.books || []).filter((b) => b && b.status !== 'hidden');
  const popularIds = getPopularBookIds(publicBooks);
  const publishedCount = publicBooks.filter((b) => b.status === 'published').length;
  const comingSoonCount = publicBooks.filter((b) => b.status === 'coming_soon').length;

  const payload = {
    ok: true,
    isDefault: loaded.isDefault,
    updatedAt: loaded.updatedAt,
    publishedCount,
    comingSoonCount,
    popularIds,
    books: publicBooks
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
}
