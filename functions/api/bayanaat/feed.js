const CHANNEL_ID = 'UCth8_gG-1vSyWVfE1WmKX2Q';
const RSS_URL = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL_ID;
const LIVE_URL = 'https://www.youtube.com/channel/' + CHANNEL_ID + '/live';

function decodeXml(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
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
    const res = await fetch(LIVE_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AlEhsanFeed/1.0)',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      redirect: 'follow'
    });
    if (!res.ok) return { live: false };
    const html = await res.text();
    const isLiveNow = html.includes('"isLiveNow":true');
    if (!isLiveNow) return { live: false };
    const canonM = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})"/);
    const vidM = canonM || html.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
    const titleM = html.match(/<meta name="title" content="([^"]+)"/);
    if (!vidM) return { live: false };
    return {
      live: true,
      id: vidM[1],
      title: decodeXml(titleM ? titleM[1] : 'Live Majlis')
    };
  } catch (_) {
    return { live: false };
  }
}

export async function onRequestGet(context) {
  const cache = caches.default;
  const cacheKey = new Request(new URL(context.request.url).origin + '/api/bayanaat/feed-v1', { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  try {
    const [rssRes, liveInfo] = await Promise.all([
      fetch(RSS_URL, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AlEhsanFeed/1.0)' }
      }),
      checkLiveStatus()
    ]);

    if (!rssRes.ok) {
      return new Response(JSON.stringify({ ok: false, error: 'feed_unavailable' }), {
        status: 502,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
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
    context.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch (_) {
    return new Response(JSON.stringify({ ok: false, error: 'network_error' }), {
      status: 502,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  }
}
