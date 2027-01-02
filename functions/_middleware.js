/**
 * Cloudflare Pages Middleware: Route-aware SSR <title> and <h1> parity for deep links.
 * Ensures initial HTML matches client-rendered heading on /?route=admin (zero hydration mismatch).
 */
export async function onRequest(context) {
  const response = await context.next();
  const req = context.request;
  if (!req || req.method !== 'GET') return response;

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) return response;

  let route = '';
  try {
    const url = new URL(req.url);
    if (url.pathname !== '/' && url.pathname !== '/index.html') return response;
    route = (url.searchParams.get('route') || '').trim().toLowerCase();
  } catch {
    return response;
  }

  if (route !== 'admin') return response;

  if (typeof HTMLRewriter !== 'undefined') {
    return new HTMLRewriter()
      .on('h1#ae-home-heading', {
        element(el) {
          el.setInnerContent('Feature Manager');
        }
      })
      .on('title', {
        element(el) {
          el.setInnerContent('Al-Ehsan Admin Console - Feature Manager');
        }
      })
      .transform(response);
  }

  const html = await response.text();
  const updated = html
    .replace(
      /(<h1 id="ae-home-heading"[^>]*>)[^<]*(<\/h1>)/i,
      '$1Feature Manager$2'
    )
    .replace(
      /<title>[^<]*<\/title>/i,
      '<title>Al-Ehsan Admin Console - Feature Manager</title>'
    );
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(updated, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
