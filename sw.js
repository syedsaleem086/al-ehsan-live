/**
 * Al-Ehsan Service Worker (v3.0.0)
 * Zero-staleness offline-first PWA architecture for Al-Ehsan Islamic Sanctuary.
 * - Precaches canonical './' (never './index.html') and core assets into CORE_CACHE.
 * - Precaches fast .woff2 fonts directly into FONTS_CACHE (zero offline font cache miss).
 * - Precaches core local audio/*.mp3 clips into AUDIO_CACHE.
 * - Preserves user-downloaded OFFLINE_PACKS_CACHE across SW upgrades.
 * - Network-First (3.5s AbortController timeout, cache: 'no-cache') for HTML, CSS, JS,
 *   top-level data/*.js, manifest.json, and icons/* with instant offline fallback.
 * - Prevents privacy.html cache poisoning: only root paths cache under './'.
 * - Cache-First with background refresh for FONTS_CACHE and DATA_CACHE (surahs/tafsir/topics/art).
 * - Bounded AUDIO_CACHE (max 200 entries) with LRU eviction and QuotaExceededError safety.
 * - Strips redirected responses via cleanResponse() for Safari and Cloudflare 308 safety.
 */

'use strict';

const CORE_CACHE = 'al-ehsan-core-v5-20261226-r2';
const FONTS_CACHE = 'al-ehsan-fonts-v3';
const DATA_CACHE = 'al-ehsan-data-v4';
const AUDIO_CACHE = 'al-ehsan-audio-v3';
const OFFLINE_PACKS_CACHE = 'al-ehsan-offline-packs-v1';
const VALID_CACHES = new Set([CORE_CACHE, FONTS_CACHE, DATA_CACHE, AUDIO_CACHE, OFFLINE_PACKS_CACHE]);

const NETWORK_TIMEOUT_MS = 3500;
const INSTALL_TIMEOUT_MS = 15000;
const DATA_REFRESH_TIMEOUT_MS = 8000;
const FONT_REFRESH_TIMEOUT_MS = 35000;
const MAX_AUDIO_ENTRIES = 200;

const AUDIO_HOSTS = new Set([
  'everyayah.com',
  'verses.quran.foundation',
  'cdn.islamic.network',
  'mirrors.quranicaudio.com',
  'verses.quran.com'
]);

const CORE_ASSETS = [
  './',
  './privacy.html',
  './manifest.json',
  './al_ehsan.css',
  './al_ehsan_app.js',
  './js/mod_quran.js',
  './js/al_ehsan_wazifa_studio.js',
  './js/al_ehsan_wazifa_studio.css',
  './js/mod_mamulat_zikr.js',
  './js/mod_duas_salat_masaail.js',
  './js/al_ehsan_help.js',
  './js/al_ehsan_help.css',
  './js/al_ehsan_reporter.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon-180.png',
  './icons/apple-touch-icon-167.png',
  './icons/apple-touch-icon-152.png',
  './icons/jamia_logo_emblem_dark.png',
  './icons/jamia_logo_emblem_white.png',
  './icons/help_hero_sanctuary.webp',
  './icons/help_reading_modes.webp',
  './icons/help_wazifa_worship.webp',
  './icons/help_hifz_study.webp',
  './data/quran_meta.js',
  './data/qaris_80.js',
  './data/mushaf15_indopak.js',
  './data/tajweed.js',
  './data/word_roots.js',
  './data/mutashabihat_data.js',
  './data/roman_urdu_engine.js',
  './data/azkar_data.js',
  './data/asma_ul_husna.js',
  './data/salah_astro_engine.js',
  './data/salah_geo_data.js',
  './data/taleem_curriculum.js',
  './data/taleem_duas.js',
  './data/qaida_pages.js',
  './data/qaida_curriculum.js',
  './data/ae_fiqh_supplements.js',
  './data/taleem_audio_map.js',
  './data/taleem_guides.js',
  './data/qaida_audio_map.js',
  './data/salah_flight_map.js',
  './art/taleem/world_wudu.webp',
  './art/qaida_hero.webp'
];

// Fast .woff2 fonts precached directly into FONTS_CACHE (5.5MB JameelNooriNastaleeq.woff2 caches lazily)
const PRECACHE_FONTS = [
  './fonts/AlQuranNeo5x3.woff2',
  './fonts/MaterialSymbolsRounded.woff2',
  './fonts/surahs_v4-Regular.woff2'
];

// Core bundled local Zikr/Dua audio clips precached directly into AUDIO_CACHE
const PRECACHE_AUDIO = [
  './audio/subhanallah.mp3',
  './audio/alhamdulillah.mp3',
  './audio/allahu_akbar.mp3',
  './audio/durood_short.mp3',
  './audio/durood_ibrahimi.mp3',
  './audio/taawwuz.mp3',
  './audio/tasmiyah.mp3',
  './audio/audio_duwa_guidance.mp3'
];

function waitUntilSafe(event, promise) {
  if (event && typeof event.waitUntil === 'function' && promise) {
    event.waitUntil(Promise.resolve(promise).catch(() => { }));
  }
}

async function fetchWithTimeout(input, init, timeoutMs) {
  if (typeof AbortController !== 'function' || !timeoutMs) {
    return fetch(input, init);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, Object.assign({}, init, { signal: controller.signal }));
  } finally {
    clearTimeout(timer);
  }
}

async function cleanResponse(res) {
  if (!res || !res.redirected) return res;
  const headers = new Headers(res.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  if (res.status === 204 || res.status === 205 || res.status === 304) {
    return new Response(null, {
      status: res.status,
      statusText: res.statusText || 'OK',
      headers
    });
  }
  const buf = await res.arrayBuffer();
  return new Response(buf, {
    status: res.status,
    statusText: res.statusText || 'OK',
    headers
  });
}

function isCacheableResponse(res, pathname, expectHtml) {
  if (!res || res.status !== 200) return false;
  if (res.type !== 'basic' && res.type !== 'cors' && res.type !== 'default') return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  const lowerPath = String(pathname || '').toLowerCase();
  if (expectHtml || lowerPath.endsWith('/') || lowerPath.endsWith('.html') || lowerPath.endsWith('.htm')) {
    return ct === '' || ct.indexOf('text/html') !== -1;
  }
  if (ct.indexOf('text/html') !== -1 || ct.indexOf('application/xhtml') !== -1) {
    return false;
  }
  if (/\.(js|mjs)$/i.test(lowerPath)) {
    return ct === '' || ct.indexOf('javascript') !== -1 || ct.indexOf('ecmascript') !== -1;
  }
  if (/\.css$/i.test(lowerPath)) {
    return ct === '' || ct.indexOf('text/css') !== -1;
  }
  if (/\.json$/i.test(lowerPath)) {
    return ct === '' || ct.indexOf('json') !== -1;
  }
  return true;
}

function getScopePath() {
  try {
    if (self.registration && self.registration.scope) {
      return new URL(self.registration.scope).pathname;
    }
  } catch (_) { }
  try {
    return new URL('./', self.location.href).pathname;
  } catch (_) {
    return '/';
  }
}

function isRootPathname(pathname) {
  const scopePath = getScopePath();
  const scopeTrimmed = scopePath.length > 1 ? scopePath.replace(/\/+$/, '') : scopePath;
  return (
    pathname === scopePath ||
    pathname === scopePath + 'index.html' ||
    pathname === scopeTrimmed ||
    pathname === '/' ||
    pathname === '/index.html'
  );
}

async function precacheOnInstall() {
  const [coreCache, fontsCache, audioCache] = await Promise.all([
    caches.open(CORE_CACHE),
    caches.open(FONTS_CACHE),
    caches.open(AUDIO_CACHE)
  ]);

  const coreJob = Promise.allSettled(
    CORE_ASSETS.map(async (url) => {
      try {
        const res = await fetchWithTimeout(
          url,
          { cache: 'reload', credentials: 'same-origin' },
          INSTALL_TIMEOUT_MS
        );
        if (!res || !res.ok || res.type !== 'basic') return;
        const clean = await cleanResponse(res);
        const expectHtml = url === './' || url.endsWith('.html');
        if (isCacheableResponse(clean, url, expectHtml)) {
          await coreCache.put(url, clean);
        }
      } catch (_) { }
    })
  );

  const fontJob = Promise.allSettled(
    PRECACHE_FONTS.map(async (fontUrl) => {
      try {
        const res = await fetchWithTimeout(
          fontUrl,
          { cache: 'reload', credentials: 'same-origin' },
          INSTALL_TIMEOUT_MS
        );
        if (!res || !res.ok) return;
        const clean = await cleanResponse(res);
        if (isCacheableResponse(clean, fontUrl, false)) {
          await fontsCache.put(fontUrl, clean);
        }
      } catch (_) { }
    })
  );

  const audioJob = Promise.allSettled(
    PRECACHE_AUDIO.map(async (audioUrl) => {
      try {
        const res = await fetchWithTimeout(
          audioUrl,
          { cache: 'reload', credentials: 'same-origin' },
          INSTALL_TIMEOUT_MS
        );
        if (!res || !res.ok) return;
        const clean = await cleanResponse(res);
        if (isCacheableResponse(clean, audioUrl, false)) {
          await audioCache.put(audioUrl, clean);
        }
      } catch (_) { }
    })
  );

  await Promise.all([coreJob, fontJob, audioJob]);
}

async function trimAudioCache(cache, maxEntries) {
  try {
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const excess = keys.length - maxEntries;
    for (let i = 0; i < excess; i++) {
      await cache.delete(keys[i]);
    }
  } catch (_) { }
}

async function touchAudioLru(cache, key, res) {
  try {
    const copy = res.clone();
    await cache.delete(key);
    await cache.put(key, copy);
    await trimAudioCache(cache, MAX_AUDIO_ENTRIES);
  } catch (_) { }
}

async function putAudioSafe(cache, key, res) {
  const primary = res.clone();
  const retryCopy = res.clone();
  try {
    await cache.delete(key).catch(() => { });
    await cache.put(key, primary);
    if (retryCopy.body) retryCopy.body.cancel().catch(() => { });
    await trimAudioCache(cache, MAX_AUDIO_ENTRIES);
  } catch (err) {
    if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
      try {
        const keys = await cache.keys();
        const dropCount = Math.max(5, Math.ceil(keys.length * 0.35));
        for (let i = 0; i < Math.min(dropCount, keys.length); i++) {
          await cache.delete(keys[i]);
        }
        await cache.put(key, retryCopy);
        await trimAudioCache(cache, MAX_AUDIO_ENTRIES);
      } catch (_) {
        if (retryCopy.body) retryCopy.body.cancel().catch(() => { });
      }
    } else if (retryCopy.body) {
      retryCopy.body.cancel().catch(() => { });
    }
  }
}

async function handleAudioCacheFirst(event, request, sameOrigin, pathname) {
  const cache = await caches.open(AUDIO_CACHE);
  const hit = await cache.match(request, { ignoreVary: true });
  if (hit) {
    waitUntilSafe(event, touchAudioLru(cache, request, hit));
    return hit;
  }
  if (sameOrigin) {
    try {
      const packCache = await caches.open(OFFLINE_PACKS_CACHE);
      const packHit = await packCache.match(request, { ignoreVary: true });
      if (packHit) return await cleanResponse(packHit);
    } catch (_) { }
  }
  try {
    const netRes = sameOrigin
      ? await fetchWithTimeout(request.url, { cache: 'no-cache', credentials: 'same-origin' }, DATA_REFRESH_TIMEOUT_MS)
      : await fetch(request);
    if (!netRes) {
      return new Response('Audio unavailable', { status: 503, statusText: 'Offline' });
    }
    if (netRes.type === 'opaque') {
      waitUntilSafe(event, putAudioSafe(cache, request, netRes));
      return netRes;
    }
    const clean = await cleanResponse(netRes);
    if (isCacheableResponse(clean, pathname, false)) {
      waitUntilSafe(event, putAudioSafe(cache, request, clean));
    }
    return clean;
  } catch (_) {
    return new Response('Audio unavailable offline', { status: 503, statusText: 'Offline' });
  }
}

async function networkFirstNav(event, request, url) {
  const cache = await caches.open(CORE_CACHE);
  const isRoot = isRootPathname(url.pathname);
  const isPrivacy = /\/privacy(\.html)?$/i.test(url.pathname);
  const noHashUrl = new URL(url.href);
  noHashUrl.hash = '';
  const fetchTarget = isRoot ? './' : noHashUrl.href;
  const cacheKey = isRoot ? './' : noHashUrl.href;

  try {
    const netRes = await fetchWithTimeout(
      fetchTarget,
      { cache: 'no-cache', credentials: 'same-origin' },
      NETWORK_TIMEOUT_MS
    );
    if (!netRes || netRes.status >= 500) {
      throw new Error('Server error');
    }
    const isBasicNet = netRes.type === 'basic';
    const clean = await cleanResponse(netRes);
    if (isBasicNet && isCacheableResponse(clean, url.pathname, true)) {
      const copy = clean.clone();
      waitUntilSafe(event, cache.put(cacheKey, copy));
    }
    return clean;
  } catch (_) {
    if (isRoot) {
      const rootHit = await cache.match('./', { ignoreVary: true });
      if (rootHit) return await cleanResponse(rootHit);
    } else {
      const exactHit = await cache.match(noHashUrl.href, { ignoreVary: true, ignoreSearch: true })
        || await cache.match(request, { ignoreVary: true, ignoreSearch: true });
      if (exactHit) return await cleanResponse(exactHit);
      if (isPrivacy) {
        const privacyHit = await cache.match('./privacy.html', { ignoreVary: true });
        if (privacyHit) return await cleanResponse(privacyHit);
      }
    }
    return new Response('Offline', { status: 503, statusText: 'Offline' });
  }
}

async function networkFirstAsset(event, request, cacheName, pathname) {
  const cache = await caches.open(cacheName);
  try {
    const netRes = await fetchWithTimeout(
      request.url,
      { cache: 'no-cache', credentials: 'same-origin' },
      NETWORK_TIMEOUT_MS
    );
    if (!netRes || netRes.status >= 500) {
      throw new Error('Server error');
    }
    const isBasicNet = netRes.type === 'basic';
    const clean = await cleanResponse(netRes);
    if (isBasicNet && isCacheableResponse(clean, pathname, false)) {
      const copy = clean.clone();
      waitUntilSafe(event, cache.put(request, copy));
      return clean;
    }
    if (isCacheableResponse(clean, pathname, false)) {
      return clean;
    }
    const cachedOnInvalid = await cache.match(request, { ignoreVary: true });
    if (cachedOnInvalid) return await cleanResponse(cachedOnInvalid);
    return clean;
  } catch (_) {
    const cached = await cache.match(request, { ignoreVary: true });
    if (cached) return await cleanResponse(cached);
    try {
      const packCache = await caches.open(OFFLINE_PACKS_CACHE);
      const packHit = await packCache.match(request, { ignoreVary: true });
      if (packHit) return await cleanResponse(packHit);
    } catch (_) { }
    return new Response('', { status: 504, statusText: 'Gateway Timeout' });
  }
}

async function cacheFirstWithRefresh(event, request, cacheName, pathname, timeoutMs) {
  const cache = await caches.open(cacheName);
  let cached = await cache.match(request, { ignoreVary: true });
  if (!cached) {
    try {
      const packCache = await caches.open(OFFLINE_PACKS_CACHE);
      cached = await packCache.match(request, { ignoreVary: true });
    } catch (_) { }
  }

  const refreshOp = fetchWithTimeout(
    request.url,
    { cache: 'no-cache', credentials: 'same-origin' },
    timeoutMs
  )
    .then(async (netRes) => {
      if (!netRes || netRes.status >= 500) return null;
      const isBasicNet = netRes.type === 'basic';
      const clean = await cleanResponse(netRes);
      if (isBasicNet && isCacheableResponse(clean, pathname, false)) {
        await cache.put(request, clean.clone()).catch(() => { });
        return clean;
      }
      return isCacheableResponse(clean, pathname, false) ? clean : null;
    })
    .catch(() => null);

  if (cached) {
    waitUntilSafe(event, refreshOp);
    return await cleanResponse(cached);
  }

  const netFresh = await refreshOp;
  if (netFresh) return netFresh;
  return new Response('', { status: 503, statusText: 'Offline' });
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheOnInstall().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => (VALID_CACHES.has(key) ? Promise.resolve() : caches.delete(key)))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (!event || !event.data) return;
  if (event.data === 'SKIP_WAITING' || event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function handleAudioRange(event, request, pathname) {
  const rangeHdr = request.headers.get('range') || '';
  const urlOnlyReq = new Request(request.url, { method: 'GET' });
  const audioCache = await caches.open(AUDIO_CACHE);
  let fullRes = await audioCache.match(urlOnlyReq, { ignoreVary: true });
  if (!fullRes) {
    try {
      const packCache = await caches.open(OFFLINE_PACKS_CACHE);
      fullRes = await packCache.match(urlOnlyReq, { ignoreVary: true });
    } catch (_) { }
  }
  if (!fullRes) {
    try {
      const net = await fetchWithTimeout(request.url, { credentials: 'same-origin' }, DATA_REFRESH_TIMEOUT_MS);
      if (net && net.status === 200 && net.type === 'basic') {
        const clean = await cleanResponse(net);
        if (isCacheableResponse(clean, pathname, false)) {
          waitUntilSafe(event, putAudioSafe(audioCache, urlOnlyReq, clean.clone()));
        }
        fullRes = clean;
      } else {
        return fetch(request);
      }
    } catch (_) {
      return new Response('', { status: 503, statusText: 'Offline Audio Unavailable' });
    }
  }
  const buf = await fullRes.arrayBuffer();
  const total = buf.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHdr.trim());
  if (!m) {
    return new Response(buf, {
      status: 200,
      headers: { 'Content-Type': fullRes.headers.get('content-type') || 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': String(total) }
    });
  }
  let start = m[1] ? parseInt(m[1], 10) : 0;
  let end = m[2] ? parseInt(m[2], 10) : (total - 1);
  if (!m[1] && m[2]) {
    const suffix = parseInt(m[2], 10);
    start = Math.max(0, total - suffix);
    end = total - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= total || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + total } });
  }
  end = Math.min(end, total - 1);
  const slice = buf.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': fullRes.headers.get('content-type') || 'audio/mpeg',
      'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
      'Content-Length': String(slice.byteLength)
    }
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const sameOrigin = url.origin === self.location.origin;

  if (req.headers && req.headers.has('range')) {
    if (sameOrigin && url.pathname.indexOf('/audio/') !== -1) {
      event.respondWith(handleAudioRange(event, req, url.pathname));
    }
    return;
  }

  if (!sameOrigin) {
    if (AUDIO_HOSTS.has(url.hostname)) {
      event.respondWith(handleAudioCacheFirst(event, req, false, url.pathname));
    }
    return;
  }

  const p = url.pathname;

  if (
    req.mode === 'navigate' ||
    isRootPathname(p) ||
    /\.html?$/i.test(p) ||
    /\/privacy$/i.test(p)
  ) {
    event.respondWith(networkFirstNav(event, req, url));
    return;
  }

  if (p.indexOf('/fonts/') !== -1 || req.destination === 'font') {
    event.respondWith(cacheFirstWithRefresh(event, req, FONTS_CACHE, p, FONT_REFRESH_TIMEOUT_MS));
    return;
  }

  if (p.indexOf('/art/') !== -1) {
    event.respondWith(networkFirstAsset(event, req, DATA_CACHE, p));
    return;
  }

  if (
    p.indexOf('/data/surahs/') !== -1 ||
    p.indexOf('/data/tafsir/') !== -1 ||
    p.indexOf('/data/topics/') !== -1
  ) {
    event.respondWith(cacheFirstWithRefresh(event, req, DATA_CACHE, p, DATA_REFRESH_TIMEOUT_MS));
    return;
  }

  if (p.indexOf('/audio/') !== -1) {
    event.respondWith(handleAudioCacheFirst(event, req, true, p));
    return;
  }

  // Shell CSS, JS, top-level data/*.js, manifest.json, icons/*: Network-First (3.5s timeout, no-cache)
  event.respondWith(networkFirstAsset(event, req, CORE_CACHE, p));
});
