/**
 * Al-Ehsan Service Worker (v4.4.5)
 * Hardened offline-first PWA architecture for Al-Ehsan Islamic Sanctuary + Noorani Qaida.
 * - Strict atomic CORE_ASSETS install (aborts on Lie-Fi instead of activating a broken cache).
 * - Preserves user-downloaded OFFLINE_PACKS_CACHE across SW upgrades.
 * - Dedicated navigation routing for root './', './noorani-qaida/', and './privacy.html'.
 * - Audio magic-byte validation (rejects HTML/JSON captive portals) + Blob.slice() RFC 9110 Range (206/416).
 * - Bounded AUDIO_CACHE (max 2500 entries) with LRU eviction and QuotaExceededError safety.
 * - Bypasses /api/, /cdn-cgi/, and binary downloads (.apk, .aab, .ipa, .zip, .pdf).
 * - Supports SKIP_WAITING, CLEAR_CACHES, and GET_CACHE_INFO messages.
 */

'use strict';

const SW_VERSION = '5.1.0';
const CORE_CACHE = 'al-ehsan-core-v23-20270102110945';
const FONTS_CACHE = 'al-ehsan-fonts-v4';
const DATA_CACHE = 'al-ehsan-data-v5';
const AUDIO_CACHE = 'al-ehsan-audio-v3';
const OFFLINE_PACKS_CACHE = 'al-ehsan-offline-packs-v1';
const VALID_CACHES = new Set([CORE_CACHE, FONTS_CACHE, DATA_CACHE, AUDIO_CACHE, OFFLINE_PACKS_CACHE]);

const NETWORK_TIMEOUT_MS = 3500;
const INSTALL_TIMEOUT_MS = 15000;
const DATA_REFRESH_TIMEOUT_MS = 8000;
const FONT_REFRESH_TIMEOUT_MS = 35000;
const MAX_AUDIO_ENTRIES = 2500;

let audioPutCount = 1;

const AUDIO_HOSTS = new Set([
  'everyayah.com',
  'www.everyayah.com',
  'verses.quran.foundation',
  'cdn.islamic.network',
  'mirrors.quranicaudio.com',
  'audios.quranwbw.com',
  'verses.quran.com'
]);

// Strict atomic shell assets (never './index.html', which Cloudflare Pages 308-redirects to '/')
const CORE_ASSETS = [
  './',
  './privacy.html',
  './manifest.json',
  './al_ehsan.css',
  './ae_recitation.css',
  './al_ehsan_search.css',
  './al_ehsan_app.js',
  './js/ae_recitation_ui.js',
  './js/ae_hizbul_bahr_guide.js',
  './js/ae_pdf_receipt.js',
  './js/mod_our_services.js',
  './js/mod_diary.js',
  './js/al_ehsan_diary.css',
  './js/mod_majlis_directory.js',
  './js/al_ehsan_search_engine.js',
  './js/mod_search.js',
  './js/mod_quran.js',
  './js/al_ehsan_wazifa_studio.js',
  './js/al_ehsan_wazifa_studio.css',
  './js/mod_mamulat_zikr.js',
  './js/mod_sulooq_guidance.js',
  './js/mod_duas_salat_masaail.js',
  './js/mod_bayanaat.js',
  './js/al_ehsan_bayanaat.css',
  './js/mod_books.js',
  './js/al_ehsan_books.css',
  './js/al_ehsan_namaz_widget.js',
  './js/al_ehsan_namaz_widget.css',
  './js/mod_hundi_announcements.js',
  './js/al_ehsan_hundi_ann.css',
  './data/announcements_seed.js',
  './js/al_ehsan_help.js',
  './js/al_ehsan_help.css',
  './js/al_ehsan_auth.css',
  './js/al_ehsan_admin.css',
  './js/al_ehsan_features.js',
  './js/al_ehsan_selfie.js',
  './js/al_ehsan_govid.js',
  './js/al_ehsan_auth.js',
  './js/al_ehsan_admin_features.js',
  './js/al_ehsan_admin_books.js',
  './js/al_ehsan_admin.js',
  './js/al_ehsan_reporter.js',
  './data/search_worker.js',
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
  './data/qaida_phonetic.js',
  './data/qaida_videos.js',
  './data/ae_fiqh_supplements.js',
  './data/taleem_audio_map.js',
  './data/taleem_guides.js',
  './data/qaida_audio_map.js',
  './data/salah_flight_map.js',
  './data/bayanaat_catalog.js',
  './data/books_catalog.js',
  './art/lataif_torso.webp',
  './art/qibla_kaaba.webp',
  './art/bayanaat_avatar.jpg',
  './art/bayanaat_banner.jpg',
  './noorani-qaida/',
  './noorani-qaida/qaida_app.css',
  './noorani-qaida/qaida_app.js',
  './noorani-qaida/data/nq_reporter.js',
  './data/qaida_chapter_guides.js',
  './data/qaida_visuals.js',
  './data/qaida_makharij.js',
  './data/qaida_practice.js'
];

// Best-effort secondary assets & icons precached into CORE_CACHE without aborting strict install
const OPTIONAL_CORE_ASSETS = [
  './noorani-qaida/icons/icon-72.webp',
  './noorani-qaida/icons/icon-192.png',
  './noorani-qaida/icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon-180.png',
  './icons/apple-touch-icon-167.png',
  './icons/apple-touch-icon-152.png',
  './icons/jamia_logo_emblem_dark.png',
  './icons/jamia_logo_emblem_white.png',
  './icons/jamia_logo_full_dark.png',
  './icons/jamia_logo_full_white.png',
  './icons/help_hero_sanctuary.webp',
  './icons/help_reading_modes.webp',
  './icons/help_wazifa_worship.webp',
  './icons/help_hifz_study.webp',
  './art/taleem/world_wudu.webp',
  './art/qaida_hero.webp',
  './docs/Mamulat-Card-Shajra-Tayyiba-EN-UR.pdf',
  './art/mamulat_card/en_wazaif.webp',
  './art/mamulat_card/en_shajra.webp',
  './art/mamulat_card/ur_wazaif.webp',
  './art/mamulat_card/ur_shajra.webp',
  './art/muraqaba_sanctuary_bg.webp',
  './art/muraqaba_dashboard_banner.webp',
  './art/admin/guide_drag_sort.webp',
  './art/admin/guide_title_visibility.webp',
  './art/admin/guide_time_schedule.webp',
  './vendor/face-api/face-api.js',
  './vendor/face-api/models/tiny_face_detector_model-weights_manifest.json',
  './vendor/face-api/models/tiny_face_detector_model.bin',
  './vendor/face-api/models/face_landmark_68_tiny_model-weights_manifest.json',
  './vendor/face-api/models/face_landmark_68_tiny_model.bin'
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
  './audio/audio_duwa_guidance.mp3',
  './audio/muraqaba_allah_3x.mp3',
  './audio/muraqaba_start_guidance.mp3',
  './audio/muraqaba_end_kalima.mp3'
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

// Bare fetch without init dict so Safari no-cors Range probes never throw or strip Range
function fetchBareWithTimeout(request, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const tid = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Fetch timed out'));
      }
    }, timeoutMs);
    fetch(request).then((res) => {
      if (!settled) {
        settled = true;
        clearTimeout(tid);
        resolve(res);
      }
    }).catch((err) => {
      if (!settled) {
        settled = true;
        clearTimeout(tid);
        reject(err);
      }
    });
  });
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

function isSameOriginResponse(res) {
  if (!res || !res.url) return true;
  try {
    return new URL(res.url, self.location.origin).origin === self.location.origin;
  } catch (_) {
    return false;
  }
}

function isCacheableResponse(res, pathname, expectHtml) {
  if (!res || res.status !== 200) return false;
  if (res.type !== 'basic' && res.type !== 'cors' && res.type !== 'default') return false;
  if (res.redirected && !(expectHtml && isSameOriginResponse(res))) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  const lowerPath = String(pathname || '').split('?')[0].toLowerCase();
  if (expectHtml || lowerPath === '.' || lowerPath === './' || lowerPath.endsWith('/') || lowerPath.endsWith('.html') || lowerPath.endsWith('.htm')) {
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

function resolveAudioContentType(urlPath, headerCt) {
  const ct = String(headerCt || '').split(';')[0].trim().toLowerCase();
  if (ct.startsWith('audio/')) return ct;
  if (String(urlPath || '').toLowerCase().endsWith('.ogg')) return 'audio/ogg';
  return 'audio/mpeg';
}

function isValidAudioBytes(u, totalLen) {
  if (!u || u.length < 4 || totalLen < 500 || totalLen > 20 * 1024 * 1024) return false;
  let i = 0;
  while (i < u.length && (u[i] === 0x00 || u[i] === 0x20 || u[i] === 0x09 || u[i] === 0x0a || u[i] === 0x0d)) i++;
  if (i < u.length && (u[i] === 0x3c || u[i] === 0x7b || u[i] === 0x5b)) return false; // '<', '{', '['
  if (u.length >= 3 && u[0] === 0x49 && u[1] === 0x44 && u[2] === 0x33) return true; // ID3
  if (u.length >= 4 && u[0] === 0x4f && u[1] === 0x67 && u[2] === 0x67 && u[3] === 0x53) return true; // OggS
  for (let j = 0; j < u.length - 1; j++) {
    if (u[j] === 0xff && (u[j + 1] & 0xe0) === 0xe0) return true; // MPEG sync
  }
  return false;
}

async function isValidAudioBlob(blob) {
  if (!blob || blob.size < 500 || blob.size > 20 * 1024 * 1024) return false;
  const t = (blob.type || '').toLowerCase();
  if (t.includes('text/') || t.includes('html') || t.includes('xml') || t.includes('json')) return false;
  try {
    const ab = await blob.slice(0, 64).arrayBuffer();
    return isValidAudioBytes(new Uint8Array(ab), blob.size);
  } catch (_) {
    return false;
  }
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

function isQaidaNavPathname(pathname) {
  const scopePath = getScopePath();
  const qaidaBase = scopePath + 'noorani-qaida';
  return (
    pathname === qaidaBase ||
    pathname === qaidaBase + '/' ||
    pathname === qaidaBase + '/index.html' ||
    /\/noorani-qaida(?:\/(?:index\.html)?)?$/i.test(pathname)
  );
}

async function cacheMissingBatch(targetCache, urls, forceRefresh, strict, validateAudio) {
  const BATCH = 6;
  for (let i = 0; i < urls.length; i += BATCH) {
    const chunk = urls.slice(i, i + BATCH);
    const results = await Promise.allSettled(chunk.map(async (assetUrl) => {
      if (!forceRefresh) {
        const hit = await targetCache.match(assetUrl, { ignoreVary: true });
        if (hit) return;
      }
      const res = await fetchWithTimeout(
        assetUrl,
        { cache: 'reload', credentials: 'same-origin' },
        INSTALL_TIMEOUT_MS
      );
      const expectHtml = assetUrl === './' || assetUrl.endsWith('/') || assetUrl.endsWith('.html');
      if (!isCacheableResponse(res, assetUrl, expectHtml)) {
        throw new Error('Invalid precache response for ' + assetUrl);
      }
      const clean = await cleanResponse(res);
      if (validateAudio) {
        const blob = await clean.clone().blob();
        if (!(await isValidAudioBlob(blob))) {
          throw new Error('Invalid audio payload for ' + assetUrl);
        }
      }
      await targetCache.put(assetUrl, clean);
    }));
    if (strict) {
      const failed = results.find((r) => r.status === 'rejected');
      if (failed) throw failed.reason;
    }
  }
}

async function precacheOnInstall() {
  const [coreCache, fontsCache, audioCache] = await Promise.all([
    caches.open(CORE_CACHE),
    caches.open(FONTS_CACHE),
    caches.open(AUDIO_CACHE)
  ]);

  // Strict atomic shell precache: abort install on any failure so existing healthy SW stays active!
  await cacheMissingBatch(coreCache, CORE_ASSETS, true, true, false);
  // Best-effort secondary assets, fast fonts & bundled audio clips (do not force-reload unchanged optional blobs)
  await Promise.all([
    cacheMissingBatch(coreCache, OPTIONAL_CORE_ASSETS, false, false, false),
    cacheMissingBatch(fontsCache, PRECACHE_FONTS, false, false, false),
    cacheMissingBatch(audioCache, PRECACHE_AUDIO, false, false, true)
  ]);
}

async function trimAudioCache(cache, maxEntries) {
  try {
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const pinned = new Set();
    for (let i = 0; i < PRECACHE_AUDIO.length; i++) {
      try { pinned.add(new URL(PRECACHE_AUDIO[i], self.location.href).href); } catch (_) {}
    }
    const evictable = keys.filter((k) => !pinned.has(k.url));
    const excess = keys.length - maxEntries;
    await Promise.all(evictable.slice(0, excess).map((k) => cache.delete(k)));
  } catch (_) { }
}

async function putAudioSafe(cache, key, res) {
  const primary = res.clone();
  const retryCopy = res.clone();
  try {
    await cache.delete(key).catch(() => { });
    await cache.put(key, primary);
    if (retryCopy.body) retryCopy.body.cancel().catch(() => { });
    const shouldTrim = (audioPutCount % 25 === 0);
    audioPutCount++;
    if (shouldTrim) await trimAudioCache(cache, MAX_AUDIO_ENTRIES);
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

async function serveAudioBlobWithRange(blob, rangeHdr, contentType) {
  const totalLen = blob.size;
  if (!rangeHdr) {
    return new Response(blob, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(totalLen),
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges'
      }
    });
  }
  const bytes = rangeHdr.replace(/bytes=/i, '').trim().split('-');
  let start = 0;
  let end = totalLen - 1;
  if (bytes[0] === '' && bytes[1]) {
    const suffix = parseInt(bytes[1], 10) || 0;
    if (suffix <= 0) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + totalLen } });
    }
    start = Math.max(0, totalLen - suffix);
    end = totalLen - 1;
  } else {
    const parsedStart = parseInt(bytes[0], 10);
    if (isNaN(parsedStart) || parsedStart < 0 || parsedStart >= totalLen) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + totalLen } });
    }
    start = parsedStart;
    const parsedEnd = bytes[1] ? parseInt(bytes[1], 10) : totalLen - 1;
    end = Math.min(totalLen - 1, isNaN(parsedEnd) ? totalLen - 1 : parsedEnd);
    if (end < start) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + totalLen } });
    }
  }
  const sliced = blob.slice(start, end + 1, contentType);
  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': contentType,
      'Content-Range': 'bytes ' + start + '-' + end + '/' + totalLen,
      'Content-Length': String(sliced.size),
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges'
    }
  });
}

async function handleAudioRequest(event, request, url, sameOrigin) {
  const audioCache = await caches.open(AUDIO_CACHE);
  const urlKey = url.href;
  let cached = await audioCache.match(urlKey, { ignoreVary: true }) || await audioCache.match(request, { ignoreVary: true });
  let cachedFrom = audioCache;

  if (!cached && sameOrigin) {
    try {
      const packCache = await caches.open(OFFLINE_PACKS_CACHE);
      const packHit = await packCache.match(urlKey, { ignoreVary: true }) || await packCache.match(request, { ignoreVary: true });
      if (packHit) {
        cached = packHit;
        cachedFrom = packCache;
      }
    } catch (_) { }
  }

  if (cached && cached.type !== 'opaque' && cached.status === 200) {
    try {
      const blob = await cached.clone().blob();
      if (await isValidAudioBlob(blob)) {
        const ct = resolveAudioContentType(url.pathname, cached.headers.get('Content-Type'));
        return await serveAudioBlobWithRange(blob, request.headers.get('range'), ct);
      }
      waitUntilSafe(event, cachedFrom.delete(urlKey));
    } catch (_) {
      waitUntilSafe(event, cachedFrom.delete(urlKey));
    }
  } else if (cached) {
    waitUntilSafe(event, cachedFrom.delete(urlKey));
  }

  try {
    const hasRange = request.headers && request.headers.has('range');
    let netRes;
    if (hasRange || request.mode === 'no-cors') {
      netRes = await fetchBareWithTimeout(request, 15000);
    } else if (sameOrigin) {
      netRes = await fetchWithTimeout(request.url, { cache: 'no-cache', credentials: 'same-origin' }, 15000);
    } else {
      netRes = await fetchWithTimeout(request.url, { mode: 'cors' }, 15000);
    }

    if (netRes && netRes.type !== 'opaque') {
      const ct = (netRes.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/') || ct.includes('html') || ct.includes('xml') || ct.includes('json')) {
        return new Response('Invalid audio response', { status: 502, statusText: 'Bad Gateway' });
      }
      if (!hasRange && netRes.status === 200) {
        const blob = await netRes.clone().blob();
        if (!(await isValidAudioBlob(blob))) {
          return new Response('Invalid audio payload', { status: 502, statusText: 'Bad Gateway' });
        }
        const audioCt = resolveAudioContentType(url.pathname, netRes.headers.get('Content-Type'));
        const cleanRes = new Response(blob, {
          status: 200,
          headers: {
            'Content-Type': audioCt,
            'Content-Length': String(blob.size),
            'Accept-Ranges': 'bytes',
            'Access-Control-Allow-Origin': '*'
          }
        });
        waitUntilSafe(event, putAudioSafe(audioCache, urlKey, cleanRes.clone()));
        return cleanRes;
      }
    }
    return netRes;
  } catch (_) {
    return new Response('Audio unavailable offline', { status: 503, statusText: 'Offline' });
  }
}

async function networkFirstNav(event, request, url) {
  const cache = await caches.open(CORE_CACHE);
  const isRoot = isRootPathname(url.pathname);
  const isQaida = isQaidaNavPathname(url.pathname);
  const isPrivacy = /\/privacy(\.html)?$/i.test(url.pathname);
  const noHashUrl = new URL(url.href);
  noHashUrl.hash = '';
  const fetchTarget = isRoot ? './' : (isQaida ? './noorani-qaida/' : noHashUrl.href);
  const cacheKey = isRoot ? './' : (isQaida ? './noorani-qaida/' : (isPrivacy ? './privacy.html' : noHashUrl.href));

  try {
    const netRes = await fetchWithTimeout(
      fetchTarget,
      { cache: 'no-cache', credentials: 'same-origin', redirect: 'follow' },
      NETWORK_TIMEOUT_MS
    );
    if (!netRes || netRes.status >= 500) {
      throw new Error('Server error');
    }
    const isBasicNet = netRes.type === 'basic';
    const cacheable = isCacheableResponse(netRes, url.pathname, true);
    const clean = await cleanResponse(netRes);
    if (isBasicNet && cacheable) {
      waitUntilSafe(event, cache.put(cacheKey, clean.clone()));
    }
    return clean;
  } catch (_) {
    if (isRoot) {
      const rootHit = await cache.match('./', { ignoreVary: true });
      if (rootHit) return await cleanResponse(rootHit);
    } else if (isQaida) {
      const qaidaHit = await cache.match('./noorani-qaida/', { ignoreVary: true })
        || await caches.match('./noorani-qaida/', { ignoreVary: true });
      if (qaidaHit) return await cleanResponse(qaidaHit);
    } else if (isPrivacy) {
      const privacyHit = await cache.match('./privacy.html', { ignoreVary: true });
      if (privacyHit) return await cleanResponse(privacyHit);
    } else {
      const exactHit = await cache.match(noHashUrl.href, { ignoreVary: true, ignoreSearch: true })
        || await cache.match(request, { ignoreVary: true, ignoreSearch: true });
      if (exactHit) return await cleanResponse(exactHit);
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
    const cacheable = isCacheableResponse(netRes, pathname, false);
    const clean = await cleanResponse(netRes);
    if (isBasicNet && cacheable) {
      waitUntilSafe(event, cache.put(request, clean.clone()));
      return clean;
    }
    if (cacheable) {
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
  if (!cached && cacheName !== CORE_CACHE) {
    try {
      const coreCache = await caches.open(CORE_CACHE);
      cached = await coreCache.match(request, { ignoreVary: true });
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
      const cacheable = isCacheableResponse(netRes, pathname, false);
      const clean = await cleanResponse(netRes);
      if (isBasicNet && cacheable) {
        await cache.put(request, clean.clone()).catch(() => { });
        return clean;
      }
      return cacheable ? clean : null;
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
  const data = event.data;
  if (data === 'SKIP_WAITING' || data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data === 'CLEAR_CACHES' || data.type === 'CLEAR_CACHES') {
    const includeAudio = !!(data && data.includeAudio === true);
    const includeOfflinePacks = !!(data && data.includeOfflinePacks === true);
    const clearWork = caches.keys().then((keys) => Promise.all(
      keys.map((key) => {
        if (!includeAudio && key === AUDIO_CACHE) return undefined;
        if (!includeOfflinePacks && key === OFFLINE_PACKS_CACHE) return undefined;
        return caches.delete(key);
      })
    )).then(() => {
      const reply = { type: 'CACHES_CLEARED', ok: true };
      if (event.ports && event.ports[0]) {
        event.ports[0].postMessage(reply);
      } else if (event.source && typeof event.source.postMessage === 'function') {
        event.source.postMessage(reply);
      }
    });
    waitUntilSafe(event, clearWork);
    return;
  }
  if (data.type === 'GET_CACHE_INFO') {
    const info = {
      type: 'CACHE_INFO',
      version: SW_VERSION,
      coreCache: CORE_CACHE,
      dataCache: DATA_CACHE,
      fontsCache: FONTS_CACHE,
      audioCache: AUDIO_CACHE,
      offlinePacksCache: OFFLINE_PACKS_CACHE
    };
    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage(info);
    } else if (event.source && typeof event.source.postMessage === 'function') {
      event.source.postMessage(info);
    }
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const sameOrigin = url.origin === self.location.origin;
  const p = url.pathname;

  // Serve bundled Al-Ehsan docs & Noorani Qaida Hardoi PDF offline-first from CORE_CACHE / DATA_CACHE
  if (sameOrigin && (p.indexOf('/docs/') !== -1 || p.indexOf('/noorani-qaida/book/') !== -1) && /\.pdf$/i.test(p)) {
    event.respondWith(cacheFirstWithRefresh(event, req, CORE_CACHE, p, DATA_REFRESH_TIMEOUT_MS));
    return;
  }

  // Never intercept APIs, Cloudflare trace, explicit no-store, or external binary packages/PDFs
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/cdn-cgi/') ||
    req.cache === 'no-store' ||
    /\.(apk|aab|ipa|zip|pdf)$/i.test(url.pathname)
  ) {
    return;
  }

  const isKnownAudioHost = !sameOrigin && AUDIO_HOSTS.has(url.hostname.toLowerCase());
  const isLocalAudio = sameOrigin && (p.indexOf('/audio/') !== -1 || /\.(mp3|ogg)$/i.test(p));

  if (isKnownAudioHost || isLocalAudio) {
    event.respondWith(handleAudioRequest(event, req, url, sameOrigin));
    return;
  }

  if (!sameOrigin) return;

  if (
    req.mode === 'navigate' ||
    isRootPathname(p) ||
    isQaidaNavPathname(p) ||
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
    event.respondWith(cacheFirstWithRefresh(event, req, DATA_CACHE, p, DATA_REFRESH_TIMEOUT_MS));
    return;
  }

  if (
    p.indexOf('/data/surahs/') !== -1 ||
    p.indexOf('/data/tafsir/') !== -1 ||
    p.indexOf('/data/topics/') !== -1 ||
    p.endsWith('/ayah_search_index.js') ||
    p.endsWith('/wbw_timestamps.js')
  ) {
    event.respondWith(cacheFirstWithRefresh(event, req, DATA_CACHE, p, DATA_REFRESH_TIMEOUT_MS));
    return;
  }

  // Shell CSS, JS, top-level data/*.js, manifest.json, icons/*: Network-First (3.5s timeout, no-cache)
  event.respondWith(networkFirstAsset(event, req, CORE_CACHE, p));
});

// Background periodic check for new bayans (Chrome/Edge/Android installed PWA)
self.addEventListener('periodicsync', (event) => {
  if (!event || event.tag !== 'ae-bayanaat-check') return;
  event.waitUntil((async () => {
    try {
      const res = await fetch('./api/bayanaat/feed', { cache: 'no-store' });
      if (!res || !res.ok) return;
      const data = await res.json();
      if (!data || !data.ok) return;
      const cache = await caches.open(DATA_CACHE);
      const markerReq = new Request(self.registration.scope + '__ae_bay_last_id__');
      const prevRes = await cache.match(markerReq);
      const prevId = prevRes ? (await prevRes.text()).trim() : '';

      let target = null;
      let isLive = false;
      if (data.live && data.live.live && data.live.id) {
        target = { id: data.live.id, t: data.live.title || 'Live Majlis' };
        isLive = true;
      } else if (Array.isArray(data.items) && data.items[0] && data.items[0].id) {
        target = data.items[0];
      }
      if (!target || !target.id) return;

      if (!prevId) {
        await cache.put(markerReq, new Response(target.id));
        return;
      }
      if (target.id !== prevId) {
        await cache.put(markerReq, new Response(target.id));
        await self.registration.showNotification(
          isLive ? 'Live Majlis Started' : 'New Bayan Available',
          {
            body: target.t || 'Peer Talha Qasmi Naqshbandi Official',
            icon: './icons/icon-192.png',
            badge: './icons/icon-192.png',
            tag: 'ae-bayan-' + target.id,
            data: { url: './#bayanaat-watch?v=' + encodeURIComponent(target.id) }
          }
        );
      }
    } catch (_) { }
  })());
});

self.addEventListener('notificationclick', (event) => {
  if (!event || !event.notification) return;
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil((async () => {
    const absUrl = new URL(targetUrl, self.registration.scope).href;
    const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (let i = 0; i < allClients.length; i++) {
      const c = allClients[i];
      if (c.url && c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) {
        await c.focus();
        if ('navigate' in c) {
          try { await c.navigate(absUrl); } catch (_) { }
        }
        return;
      }
    }
    if (self.clients.openWindow) {
      await self.clients.openWindow(absUrl);
    }
  })());
});
