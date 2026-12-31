const CHANNEL_ID = 'UCth8_gG-1vSyWVfE1WmKX2Q';
const RSS_URL = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL_ID;
const LIVE_URL = 'https://www.youtube.com/channel/' + CHANNEL_ID + '/live';
const UPSTREAM_TIMEOUT_MS = 4000;
const MAX_LIVE_HTML_BYTES = 256 * 1024;

function decodeXml(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function getTimeoutSignal(ms = UPSTREAM_TIMEOUT_MS) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(ms);
  }
  return undefined;
}

function parseRss(xml) {
  const entries = [];
  const re = /<entry>([\s\S]*?)<\/entry>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const block = m[1];
    const idM = block.match(/<yt:videoId>([A-Za-z0-9_-]{11})<\/yt:videoId>/);
    if (!idM) continue;
    const titleM = block.match(/<title>([\s\S]*?)<\/title>/);
    const pubM = block.match(/<published>([\s\S]*?)<\/published>/);
    const viewsM = block.match(/views="(\d+)"/);
    const descM = block.match(/<media:description>([\s\S]*?)<\/media:description>/);
    const title = decodeXml(titleM ? titleM[1].trim() : '');
    const published = pubM ? pubM[1].trim() : '';
    const views = viewsM ? parseInt(viewsM[1], 10) : 0;
    const desc = decodeXml(descM ? descM[1].trim() : '').slice(0, 600);
    const isLiveTitle = /\blive\b|🔴|🛑/i.test(title);
    entries.push({
      id: idM[1],
      t: title,
      pub: published,
      v: Number.isFinite(views) ? views : 0,
      desc: desc,
      k: isLiveTitle ? 'l' : 'v'
    });
  }
  return entries;
}

async function checkLiveStatus() {
  try {
    const fetchOpts = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AlEhsanFeed/1.0)',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      redirect: 'follow'
    };
    const signal = getTimeoutSignal();
    if (signal) fetchOpts.signal = signal;

    const res = await fetch(LIVE_URL, fetchOpts);
    if (!res.ok) return { live: false };

    let html = '';
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let totalBytes = 0;
      let matchedId = '';
      let matchedTitle = '';
      let sawLive = false;

      try {
        while (totalBytes < MAX_LIVE_HTML_BYTES) {
          const { done, value } = await reader.read();
          if (done) break;
          totalBytes += value.byteLength;
          html += decoder.decode(value, { stream: true });

          if (!sawLive && html.includes('"isLiveNow":true')) {
            sawLive = true;
          }
          if (!matchedId) {
            const canonM = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})"/);
            const vidM = canonM || html.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
            if (vidM) matchedId = vidM[1];
          }
          if (!matchedTitle) {
            const titleM = html.match(/<meta name="title" content="([^"]+)"/);
            if (titleM) matchedTitle = decodeXml(titleM[1]);
          }
          if (sawLive && matchedId && matchedTitle) {
            try { await reader.cancel(); } catch {}
            return { live: true, id: matchedId, title: matchedTitle };
          }
        }
        try { await reader.cancel(); } catch {}
      } catch {
        try { await reader.cancel(); } catch {}
      }

      if (!sawLive || !matchedId) return { live: false };
      return {
        live: true,
        id: matchedId,
        title: matchedTitle || 'Live Majlis'
      };
    }

    html = (await res.text()).slice(0, MAX_LIVE_HTML_BYTES);
    if (!html.includes('"isLiveNow":true')) return { live: false };
    const canonM = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})"/);
    const vidM = canonM || html.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
    const titleM = html.match(/<meta name="title" content="([^"]+)"/);
    if (!vidM) return { live: false };
    return {
      live: true,
      id: vidM[1],
      title: decodeXml(titleM ? titleM[1] : 'Live Majlis')
    };
  } catch {
    return { live: false };
  }
}

export async function onRequestGet(context) {
  const cache = (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
  const cacheKey = cache
    ? new Request(new URL(context.request.url).origin + '/api/bayanaat/feed-v1', { method: 'GET' })
    : null;
  if (cache && cacheKey) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  try {
    const rssFetchOpts = {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AlEhsanFeed/1.0)' }
    };
    const signal = getTimeoutSignal();
    if (signal) rssFetchOpts.signal = signal;

    const [rssRes, liveInfo] = await Promise.all([
      fetch(RSS_URL, rssFetchOpts),
      checkLiveStatus()
    ]);

    if (!rssRes.ok) {
      return new Response(JSON.stringify({ ok: false, error: 'feed_unavailable' }), {
        status: 502,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff'
        }
      });
    }

    const xml = await rssRes.text();
    const items = parseRss(xml);
    const body = JSON.stringify({
      ok: true,
      channelId: CHANNEL_ID,
      fetchedAt: new Date().toISOString(),
      live: liveInfo,
      items: items
    });

    const response = new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=180, s-maxage=300',
        'X-Content-Type-Options': 'nosniff'
      }
    });
    if (cache && cacheKey && context && typeof context.waitUntil === 'function') {
      context.waitUntil(cache.put(cacheKey, response.clone()));
    }
    return response;
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'network_error' }), {
      status: 502,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  }
}
