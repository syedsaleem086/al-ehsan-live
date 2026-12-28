const VALID_ID = /^[A-Za-z0-9_-]{11}$/;
const QUALITY_MAP = {
  mq: 'mqdefault.jpg',
  hq: 'hqdefault.jpg',
  sd: 'sddefault.jpg',
  max: 'maxresdefault.jpg'
};

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = url.searchParams.get('id') || '';
  const q = url.searchParams.get('q') || 'hq';

  if (!VALID_ID.test(id)) {
    return new Response('Invalid video id', { status: 400 });
  }

  const file = QUALITY_MAP[q] || 'hqdefault.jpg';
  const cache = caches.default;
  const cacheKey = new Request(url.origin + '/api/bayanaat/thumb?id=' + id + '&q=' + (QUALITY_MAP[q] ? q : 'hq'), { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  try {
    let upstream = await fetch('https://i.ytimg.com/vi/' + id + '/' + file, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AlEhsanMedia/1.0)' }
    });
    if (!upstream.ok && file !== 'hqdefault.jpg') {
      upstream = await fetch('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg', {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AlEhsanMedia/1.0)' }
      });
    }
    if (!upstream.ok) {
      return new Response('Not found', { status: 404 });
    }
    const headers = new Headers();
    headers.set('Content-Type', upstream.headers.get('Content-Type') || 'image/jpeg');
    headers.set('Cache-Control', 'public, max-age=604800, s-maxage=2592000, immutable');
    headers.set('X-Content-Type-Options', 'nosniff');

    const response = new Response(upstream.body, { status: 200, headers });
    context.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch (_) {
    return new Response('Unavailable', { status: 502 });
  }
}
