const VALID_ID = /^[A-Za-z0-9_-]{11}$/;
const QUALITY_MAP = {
  mq: 'mqdefault.jpg',
  hq: 'hqdefault.jpg',
  sd: 'sddefault.jpg',
  max: 'maxresdefault.jpg'
};
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/webp', 'image/png']);
const UPSTREAM_TIMEOUT_MS = 5000;

function getFetchOpts() {
  const opts = {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AlEhsanMedia/1.0)' }
  };
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    opts.signal = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
  }
  return opts;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = url.searchParams.get('id') || '';
  const q = url.searchParams.get('q') || 'hq';

  if (!VALID_ID.test(id)) {
    return new Response('Invalid video id', {
      status: 400,
      headers: { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }
    });
  }

  const file = QUALITY_MAP[q] || 'hqdefault.jpg';
  const cache = (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
  const cacheKey = cache
    ? new Request(url.origin + '/api/bayanaat/thumb?id=' + id + '&q=' + (QUALITY_MAP[q] ? q : 'hq'), { method: 'GET' })
    : null;
  if (cache && cacheKey) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  try {
    let upstream = await fetch('https://i.ytimg.com/vi/' + id + '/' + file, getFetchOpts());
    if (!upstream.ok && file !== 'hqdefault.jpg') {
      upstream = await fetch('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg', getFetchOpts());
    }
    if (!upstream.ok) {
      return new Response('Not found', {
        status: 404,
        headers: { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }
      });
    }

    const rawCt = (upstream.headers.get('Content-Type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_IMAGE_MIMES.has(rawCt)) {
      return new Response('Unsupported media type', {
        status: 502,
        headers: { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }
      });
    }

    const headers = new Headers();
    headers.set('Content-Type', rawCt);
    headers.set('Cache-Control', 'public, max-age=604800, s-maxage=2592000, immutable');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Content-Security-Policy', "default-src 'none'; sandbox");

    const response = new Response(upstream.body, { status: 200, headers });
    if (cache && cacheKey && context && typeof context.waitUntil === 'function') {
      context.waitUntil(cache.put(cacheKey, response.clone()));
    }
    return response;
  } catch {
    return new Response('Unavailable', {
      status: 502,
      headers: { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }
    });
  }
}
