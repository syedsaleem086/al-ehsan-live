/*!
 * Al-Ehsan - Majlis & Shaik Directory + Volunteer for Khidmat Module
 * Exposes: window.AEMajlisDirectory
 * Registers 4 routes:
 *   - 'majlis-near-me'  : Hub (Shaik Near Me, Majlis Finder, Sulook FAQs, Ask a Question, Volunteer for Khidmat)
 *   - 'majlis-shaik'    : Authorized Khulafa / Shaik Near Me directory (GET /api/directory/shaikhs)
 *   - 'majlis-finder'   : Majlis Finder directory (GET /api/directory/majalis)
 *   - 'majlis-khidmat'  : Volunteer for Khidmat registration & status (GET/POST /api/khidmat)
 * Strict privacy: Never collects restricted phone/address PII from Female Saaliks.
 * Strict XSS safety: Escapes all dynamic text and validates external https:/http:/tel:/mailto: URLs.
 */
(function (global) {
  'use strict';

  var CACHE_TTL_MS = 3 * 60 * 1000;
  var memCache = {
    shaikhs: { items: null, fetchedAt: 0 },
    majalis: { items: null, fetchedAt: 0 }
  };

  var KHIDMAT_AREAS = [
    { id: "I'tikaf Management", en: "I'tikaf Management", ur: 'اعتکاف انتظامات' },
    { id: 'Majlis Audio/Media', en: 'Majlis Audio/Media', ur: 'مجلس آڈیو اور میڈیا' },
    { id: 'Langar/Hospitality', en: 'Langar/Hospitality', ur: 'لنگر اور مہمان نوازی' },
    { id: 'Tech & App',         en: 'Tech & App',         ur: 'ٹیکنالوجی اور ایپ' },
    { id: 'Translation',        en: 'Translation',        ur: 'ترجمہ و تالیف' },
    { id: 'SPOC/Coordination',  en: 'SPOC/Coordination',  ur: 'رابطہ و ہم آہنگی (SPOC)' },
    { id: 'General Khidmat',    en: 'General Khidmat',    ur: 'عمومی خدمت' }
  ];

  var AVAILABILITY_OPTIONS = [
    { value: 'Weekends',                  en: 'Weekends',                  ur: 'ہفتہ اور اتوار (ویک اینڈ)' },
    { value: 'Weekday Evenings',          en: 'Weekday Evenings',          ur: 'ہفتے کے دنوں میں شام کے وقت' },
    { value: "Ramadan & I'tikaf",         en: "Ramadan & I'tikaf",         ur: 'رمضان اور اعتکاف کے ایام' },
    { value: 'Events & Special Majalis',  en: 'Events & Special Majalis',  ur: 'خصوصی مجالس اور اجتماعات' },
    { value: 'Remote / Online Only',      en: 'Remote / Online Only',      ur: 'آن لائن / گھر سے خدمت' },
    { value: 'Flexible / Anytime',        en: 'Flexible / Anytime',        ur: 'لچکدار / کسی بھی وقت' }
  ];

  var FREQUENCY_OPTIONS = [
    { value: '',        en: 'All Schedules', ur: 'تمام اوقات' },
    { value: 'weekly',  en: 'Weekly',        ur: 'ہفتہ وار' },
    { value: 'monthly', en: 'Monthly',       ur: 'ماہانہ' },
    { value: 'daily',   en: 'Daily',         ur: 'روزانہ' },
    { value: 'special', en: 'Special',       ur: 'خصوصی' }
  ];

  var AUDIENCE_OPTIONS = [
    { value: '',      en: 'All Audiences',     ur: 'تمام شرکاء' },
    { value: 'men',   en: 'Men',               ur: 'مرد حضرات' },
    { value: 'women', en: 'Women (Masturaat)', ur: 'خواتین (مستورات)' },
    { value: 'both',  en: 'Men & Women',       ur: 'مرد اور خواتین دونوں' }
  ];

  var ICONS = {
    shaik: '<circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M12 2v1.5"/>',
    majlis: '<path d="M4 20h16"/><path d="M6 20v-7a6 6 0 0 1 12 0v7"/><path d="M12 7V4"/><circle cx="12" cy="3.2" r="1"/><path d="M10 20v-4a2 2 0 0 1 4 0v4"/>',
    faqs: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 1c0 1.8-2.5 2.1-2.5 3.6"/><circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none"/>',
    ask: '<path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    khidmat: '<path d="M12 21s-7-4.5-9-8.8C1.5 9 3.6 5.5 7 5.5c2 0 3.5 1.1 5 2.8 1.5-1.7 3-2.8 5-2.8 3.4 0 5.5 3.5 4 6.7-2 4.3-9 8.8-9 8.8z"/>',
    gps: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>',
    map: '<path d="M12 21s-6-5.4-6-10.2a6 6 0 1 1 12 0C18 15.6 12 21 12 21z"/><circle cx="12" cy="10.8" r="2.2"/>',
    stream: '<polygon points="6 4 20 12 6 20 6 4"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    chat: '<path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l2-5.5A8.5 8.5 0 1 1 21 11.5z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    arrow: '<polyline points="9 6 15 12 9 18"/>',
    check: '<polyline points="20 6 9 17 4 12"/>'
  };

  function getAE() {
    return global.AE || null;
  }

  function isUr() {
    var AE = getAE();
    return Boolean(AE && typeof AE.isUr === 'function' && AE.isUr());
  }

  function t(en, ur) {
    return isUr() && ur ? ur : en;
  }

  function esc(s) {
    var AE = getAE();
    if (AE && typeof AE.esc === 'function') return AE.esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function urCls() {
    return isUr() ? ' ae-ur' : '';
  }

  function toast(msg) {
    var AE = getAE();
    if (AE && typeof AE.toast === 'function') AE.toast(msg);
  }

  function iconSvg(name, size) {
    var body = ICONS[name] || ICONS.majlis;
    var sz = size || 20;
    return '<svg class="ae-md-svg" viewBox="0 0 24 24" width="' + sz + '" height="' + sz +
      '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      body + '</svg>';
  }

  function sanitizeHttpUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return '';
    var trimmed = rawUrl.trim();
    if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return '';
    if (!/^https?:\/\//i.test(trimmed)) return '';
    try {
      var parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
      if (!parsed.hostname) return '';
      return parsed.href;
    } catch (_) {
      return '';
    }
  }

  function sanitizeTelHref(rawPhone) {
    if (typeof rawPhone !== 'string') return '';
    var cleaned = rawPhone.replace(/[^0-9+]/g, '');
    if (cleaned.replace(/\+/g, '').length < 5) return '';
    return 'tel:' + cleaned;
  }

  function sanitizeWhatsappHref(rawWa) {
    if (typeof rawWa !== 'string') return '';
    var digits = rawWa.replace(/[^0-9]/g, '');
    if (digits.length < 7 || digits.length > 16) return '';
    return 'https://wa.me/' + digits;
  }

  function sanitizeMailtoHref(rawEmail) {
    if (typeof rawEmail !== 'string') return '';
    var trimmed = rawEmail.trim();
    if (!trimmed || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(trimmed)) return '';
    return 'mailto:' + trimmed;
  }

  function calcHaversineKm(lat1, lon1, lat2, lon2) {
    var AE = getAE();
    if (AE && typeof AE.haversineKm === 'function') {
      return AE.haversineKm(lat1, lon1, lat2, lon2);
    }
    var toRad = function (deg) { return (deg * Math.PI) / 180; };
    var R = 6371;
    var dLat = toRad(lat2 - lat1);
    var dLon = toRad(lon2 - lon1);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function resolveItemCoords(item) {
    if (!item || typeof item !== 'object') return null;
    var lat = Number(item.lat != null ? item.lat : item.latitude);
    var lon = Number(item.lng != null ? item.lng : (item.lon != null ? item.lon : item.longitude));
    if (isFinite(lat) && isFinite(lon) && (lat !== 0 || lon !== 0)) {
      return { lat: lat, lon: lon, approx: false };
    }
    var cityQ = String(item.city || '').trim();
    if (!cityQ || !global.MQCities || typeof global.MQCities.search !== 'function') return null;
    try {
      var hits = global.MQCities.search(cityQ, 6) || [];
      var cc = String(item.countryCode || '').trim().toUpperCase();
      for (var i = 0; i < hits.length; i++) {
        var h = hits[i];
        if (!h || !isFinite(Number(h.lat)) || !isFinite(Number(h.lon))) continue;
        if (!cc || !h.cc || String(h.cc).toUpperCase() === cc) {
          return { lat: Number(h.lat), lon: Number(h.lon), approx: true };
        }
      }
      if (hits[0] && isFinite(Number(hits[0].lat)) && isFinite(Number(hits[0].lon))) {
        return { lat: Number(hits[0].lat), lon: Number(hits[0].lon), approx: true };
      }
    } catch (_) {}
    return null;
  }

  function apiRequest(path, opts) {
    var options = opts && typeof opts === 'object' ? opts : {};
    var method = String(options.method || 'GET').toUpperCase();
    var headers = Object.assign({ Accept: 'application/json' }, options.headers || {});
    if (method !== 'GET' && method !== 'HEAD') {
      headers['X-AE-CSRF'] = '1';
      if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
    }
    if (global.AEAuth && typeof global.AEAuth.apiFetch === 'function') {
      return global.AEAuth.apiFetch(path, {
        method: method,
        headers: headers,
        body: options.body,
        skipLockout: true,
        timeoutMs: options.timeoutMs || 8000
      });
    }
    if (typeof global.fetch !== 'function' || (global.location && global.location.protocol === 'file:')) {
      return Promise.resolve({ ok: false, status: 0, data: null, error: 'offline' });
    }
    var fetchOpts = {
      method: method,
      headers: headers,
      credentials: 'same-origin'
    };
    if (options.body !== undefined && method !== 'GET' && method !== 'HEAD') {
      fetchOpts.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
    }
    return global.fetch(path, fetchOpts).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        return {
          ok: Boolean(res.ok && (!data || data.ok !== false)),
          status: res.status,
          data: data,
          error: (data && (data.error || data.message)) || (res.ok ? null : ('http_' + res.status))
        };
      });
    }).catch(function () {
      return { ok: false, status: 0, data: null, error: 'network_error' };
    });
  }

  function fetchShaikhs(force) {
    var cached = memCache.shaikhs;
    if (!force && Array.isArray(cached.items) && (Date.now() - cached.fetchedAt) < CACHE_TTL_MS) {
      return Promise.resolve({ ok: true, items: cached.items.slice(), cached: true });
    }
    return apiRequest('/api/directory/shaikhs?limit=200', { method: 'GET' }).then(function (res) {
      if (res && res.ok && res.data) {
        var list = Array.isArray(res.data.shaikhs)
          ? res.data.shaikhs
          : (Array.isArray(res.data.items) ? res.data.items : []);
        memCache.shaikhs = { items: list.slice(), fetchedAt: Date.now() };
        return { ok: true, items: list.slice(), cached: false };
      }
      if (Array.isArray(cached.items)) {
        return { ok: true, items: cached.items.slice(), cached: true, offline: true };
      }
      return { ok: false, items: [], error: (res && res.error) || 'unavailable' };
    });
  }

  function fetchMajalis(force) {
    var cached = memCache.majalis;
    if (!force && Array.isArray(cached.items) && (Date.now() - cached.fetchedAt) < CACHE_TTL_MS) {
      return Promise.resolve({ ok: true, items: cached.items.slice(), cached: true });
    }
    return apiRequest('/api/directory/majalis?limit=200', { method: 'GET' }).then(function (res) {
      if (res && res.ok && res.data) {
        var list = Array.isArray(res.data.majalis)
          ? res.data.majalis
          : (Array.isArray(res.data.items) ? res.data.items : []);
        memCache.majalis = { items: list.slice(), fetchedAt: Date.now() };
        return { ok: true, items: list.slice(), cached: false };
      }
      if (Array.isArray(cached.items)) {
        return { ok: true, items: cached.items.slice(), cached: true, offline: true };
      }
      return { ok: false, items: [], error: (res && res.error) || 'unavailable' };
    });
  }

  function getSafeProfileBasics() {
    var AE = getAE();
    var user = (global.AEAuth && typeof global.AEAuth.getUser === 'function') ? global.AEAuth.getUser() : null;
    var prof = (AE && AE.state && AE.state.profile) ? AE.state.profile : {};
    var isFemale = Boolean(
      (global.AEAuth && typeof global.AEAuth.isFemaleUser === 'function' && global.AEAuth.isFemaleUser()) ||
      String((user && user.gender) || prof.gender || '').toLowerCase() === 'female'
    );
    var city = String((user && user.city) || prof.city || (!isFemale && AE && AE.state && AE.state.cityName) || '').trim();
    var state = String((user && user.state) || prof.state || '').trim();
    var countryCode = String((user && user.countryCode) || prof.countryCode || '').trim().toUpperCase();
    var countryName = String((user && (user.countryName || user.country)) || prof.countryName || '').trim();
    if (!countryName && countryCode && global.MQCities && global.MQCities.CC && global.MQCities.CC[countryCode]) {
      countryName = global.MQCities.CC[countryCode][0] || '';
    }
    return {
      isSignedIn: Boolean(user && user.id),
      isFemale: isFemale,
      city: city,
      state: state,
      countryCode: countryCode,
      countryName: countryName
    };
  }

  function uniqueSortedValues(items, keyFn) {
    var map = Object.create(null);
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var val = String(keyFn(items[i]) || '').trim();
      if (!val) continue;
      var low = val.toLowerCase();
      if (!map[low]) {
        map[low] = true;
        out.push(val);
      }
    }
    out.sort(function (a, b) { return a.localeCompare(b); });
    return out;
  }

  function formatLocationLine(item) {
    var parts = [];
    if (item.city) parts.push(item.city);
    if (item.state) parts.push(item.state);
    if (item.countryName || item.countryCode) parts.push(item.countryName || item.countryCode);
    return parts.join(', ');
  }

  function hasMasturaatSupport(shaikh) {
    if (!shaikh) return false;
    if (shaikh.masturaat === true || shaikh.hasMasturaat === true) return true;
    var gs = String(shaikh.genderScope || shaikh.audience || '').toLowerCase();
    if (gs === 'female' || gs === 'women' || gs === 'both' || gs === 'all') return true;
    var notes = String(shaikh.notesEn || '') + ' ' + String(shaikh.notesUr || '') + ' ' + String(shaikh.scheduleEn || '');
    return /masturaat|masturat|women|sisters|ladies|خواتین|مستورات/i.test(notes);
  }

  function normalizeAudience(raw) {
    var v = String(raw || '').toLowerCase().trim();
    if (v === 'male' || v === 'men') return 'men';
    if (v === 'female' || v === 'women' || v === 'masturaat') return 'women';
    return 'both';
  }

  function audienceLabel(norm) {
    if (norm === 'men') return t('Men', 'مرد حضرات');
    if (norm === 'women') return t('Women (Masturaat)', 'خواتین (مستورات)');
    return t('Men & Women (Masturaat)', 'مرد اور خواتین (مستورات)');
  }

  function frequencyLabel(freq) {
    var v = String(freq || 'weekly').toLowerCase().trim();
    for (var i = 0; i < FREQUENCY_OPTIONS.length; i++) {
      if (FREQUENCY_OPTIONS[i].value === v) return t(FREQUENCY_OPTIONS[i].en, FREQUENCY_OPTIONS[i].ur);
    }
    return v ? (v.charAt(0).toUpperCase() + v.slice(1)) : t('Weekly', 'ہفتہ وار');
  }

  function statusMeta(status) {
    var s = String(status || 'pending').toLowerCase().trim();
    if (s === 'approved' || s === 'active') return { cls: 'is-ok', en: 'Approved', ur: 'منظور شدہ' };
    if (s === 'reviewed' || s === 'contacted') return { cls: 'is-info', en: 'Reviewed', ur: 'جائزہ مکمل' };
    if (s === 'declined' || s === 'inactive') return { cls: 'is-muted', en: 'Closed', ur: 'بند' };
    return { cls: 'is-warn', en: 'Pending Review', ur: 'زیرِ غور' };
  }

  function requestGpsLocation(onSuccess, onError) {
    if (!global.navigator || !global.navigator.geolocation) {
      if (typeof onError === 'function') {
        onError(t('GPS location is not supported on this device.', 'اس ڈیوائس پر GPS لوکیشن دستیاب نہیں ہے۔'));
      }
      return;
    }
    global.navigator.geolocation.getCurrentPosition(
      function (pos) {
        if (pos && pos.coords && typeof onSuccess === 'function') {
          onSuccess({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        }
      },
      function () {
        if (typeof onError === 'function') {
          onError(t('Could not access GPS location. Please allow location permission or filter by city.', 'GPS لوکیشن حاصل نہیں ہو سکی۔ براہِ کرم اجازت دیں یا شہر کے مطابق تلاش کریں۔'));
        }
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 }
    );
  }

  function injectDirectoryStyles() {
    if (!global.document || global.document.getElementById('ae-majlis-dir-styles')) return;
    var css = [
      '@media (min-width:1024px){#ae-main[data-route^="majlis-"] > *{max-width:920px;}}',
      '.ae-md-wrap{width:100%;max-width:920px;margin:0 auto;padding:2px 0 36px;display:flex;flex-direction:column;gap:12px;box-sizing:border-box;}',
      '.ae-md-hero{position:relative;overflow:hidden;border-radius:var(--radius-lg,18px);background-color:var(--accent-emerald,#0c4a38);background-image:var(--hero-grad,linear-gradient(135deg,#0c4a38 0%,#155c47 62%,#704904 100%));color:#fffdf6;border:1px solid rgba(229,184,99,0.36);box-shadow:var(--shadow-md,0 8px 24px rgba(48,32,6,0.12));padding:16px 18px;display:flex;flex-direction:column;gap:8px;}',
      '.ae-md-hero-row{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.ae-md-hero-copy{flex:0 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px;}',
      '.ae-md-hero-row .ae-md-hero-copy{flex:1 1 240px;}',
      '.ae-md-kicker{font-size:0.74rem;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:#f3d796;}',
      '.ae-md-kicker.ae-ur{font-size:0.95rem;letter-spacing:0;text-transform:none;font-weight:400;line-height:1.9;}',
      '.ae-md-hero h1{margin:0;font-size:1.25rem;font-weight:800;line-height:1.28;color:#ffffff;}',
      '.ae-md-hero h1.ae-ur{font-size:1.56rem;font-weight:400;line-height:1.92;}',
      '.ae-md-hero p{margin:0;font-size:0.85rem;line-height:1.5;color:rgba(255,253,246,0.92);}',
      '.ae-md-hero p.ae-ur{font-size:1.05rem;font-weight:400;line-height:2.0;}',
      '.ae-md-hub-grid{display:grid;grid-template-columns:1fr;gap:11px;}',
      '@media (min-width:640px){.ae-md-hub-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;}.ae-md-hub-grid .ae-md-hub-card:last-child:nth-child(odd){grid-column:1 / -1;}}',
      '.ae-md-hub-card{width:100%;text-align:start;background:var(--card-grad,var(--surface,#fffdf8));border:1.25px solid var(--border);border-radius:var(--radius-lg,18px);padding:15px 16px;min-height:84px;box-shadow:var(--shadow-card,var(--shadow-sm));display:flex;align-items:center;gap:13px;cursor:pointer;color:var(--text);transition:transform 0.14s ease,border-color 0.15s ease,box-shadow 0.15s ease;}',
      '.ae-md-hub-card:hover{border-color:var(--accent,#704904);box-shadow:var(--shadow-md);transform:translateY(-1px);}',
      '.ae-md-hub-ico{width:48px;height:48px;border-radius:14px;flex:0 0 48px;background:var(--tile-icon-bg,rgba(112,73,4,0.09));border:1px solid var(--tile-icon-border,rgba(112,73,4,0.22));color:var(--accent,#704904);display:inline-flex;align-items:center;justify-content:center;}',
      '.ae-md-hub-copy{min-width:0;flex:1 1 auto;display:flex;flex-direction:column;gap:3px;}',
      '.ae-md-hub-title-row{display:flex;align-items:center;gap:7px;flex-wrap:wrap;}',
      '.ae-md-hub-title{font-size:1rem;font-weight:800;color:var(--text);line-height:1.3;}',
      '.ae-md-hub-title.ae-ur{font-size:1.25rem;font-weight:400;line-height:1.9;}',
      '.ae-md-hub-sub{font-size:0.83rem;color:var(--text-muted);line-height:1.45;}',
      '.ae-md-hub-sub.ae-ur{font-size:1rem;font-weight:400;line-height:1.95;}',
      '.ae-md-arrow{color:var(--text-muted);flex:0 0 auto;display:inline-flex;align-items:center;}',
      'html[dir="rtl"] .ae-md-arrow{transform:scaleX(-1);}',
      '.ae-md-card{background:var(--card-grad,var(--surface,#fffdf8));border:1px solid var(--border);border-radius:var(--radius-lg,18px);padding:15px 16px;box-shadow:var(--shadow-card,var(--shadow-sm));display:flex;flex-direction:column;gap:10px;}',
      '.ae-md-filters{display:grid;grid-template-columns:1fr;gap:9px;}',
      '@media (min-width:560px){.ae-md-filters{grid-template-columns:repeat(2,minmax(0,1fr));}}',
      '@media (min-width:780px){.ae-md-filters{grid-template-columns:repeat(3,minmax(0,1fr));}}',
      '.ae-md-field{display:flex;flex-direction:column;gap:4px;min-width:0;}',
      '.ae-md-lbl{font-size:0.76rem;font-weight:700;color:var(--text-muted);}',
      '.ae-md-lbl.ae-ur{font-size:0.94rem;font-weight:400;line-height:1.85;}',
      '.ae-md-input,.ae-md-select,.ae-md-textarea{width:100%;min-height:44px;padding:9px 12px;border-radius:12px;border:1.25px solid var(--border);background:var(--surface-alt,#f5efe2);color:var(--text);font-size:0.9rem;font-family:inherit;box-sizing:border-box;}',
      '.ae-md-textarea{min-height:92px;resize:vertical;line-height:1.5;}',
      '.ae-md-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.ae-md-btn{min-height:44px;padding:8px 14px;border-radius:12px;border:1.25px solid var(--border);background:var(--surface-alt,#f3ecdc);color:var(--text);font-size:0.84rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;text-decoration:none;box-sizing:border-box;}',
      '.ae-md-btn.ae-ur{font-size:0.98rem;font-weight:400;line-height:1.9;}',
      '.ae-md-btn-pri{background:var(--accent-emerald,#0c4a38);border-color:var(--accent-emerald,#0c4a38);color:#ffffff;}',
      '[data-theme="dark-luxury"] .ae-md-btn-pri{background:#e5b863;border-color:#e5b863;color:#071012;}',
      '.ae-md-btn-gold{background:var(--accent,#704904);border-color:var(--accent,#704904);color:#ffffff;}',
      '[data-theme="dark-luxury"] .ae-md-btn-gold{background:rgba(229,184,99,0.2);border-color:rgba(229,184,99,0.55);color:#f3d796;}',
      '.ae-md-btn-hero{background:rgba(255,253,246,0.14);border-color:rgba(255,253,246,0.34);color:#fffdf6;}',
      '.ae-md-btn.is-active{background:var(--accent-emerald,#0c4a38);border-color:var(--accent-emerald,#0c4a38);color:#ffffff;}',
      '[data-theme="dark-luxury"] .ae-md-btn.is-active{background:#e5b863;border-color:#e5b863;color:#071012;}',
      '.ae-md-btn:disabled{opacity:0.55;cursor:not-allowed;}',
      '.ae-md-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;font-size:0.72rem;font-weight:700;line-height:1.35;background:var(--emerald-soft,rgba(12,74,56,0.11));color:var(--accent-emerald,#0c4a38);border:1px solid rgba(12,74,56,0.2);}',
      '[data-theme="dark-luxury"] .ae-md-badge{color:#9ae6c9;border-color:rgba(154,230,201,0.35);}',
      '.ae-md-badge-gold{background:rgba(180,109,30,0.13);color:var(--accent,#704904);border-color:rgba(180,109,30,0.32);}',
      '[data-theme="dark-luxury"] .ae-md-badge-gold{background:rgba(229,184,99,0.18);color:#f3d796;border-color:rgba(229,184,99,0.4);}',
      '.ae-md-badge-masturaat{background:rgba(139,69,139,0.12);color:#7b2e7b;border-color:rgba(139,69,139,0.3);}',
      '[data-theme="dark-luxury"] .ae-md-badge-masturaat{background:rgba(216,160,224,0.18);color:#ebb9f2;border-color:rgba(216,160,224,0.38);}',
      '.ae-md-badge.ae-ur{font-size:0.86rem;font-weight:400;line-height:1.85;padding:1px 10px;}',
      '.ae-md-list{display:grid;grid-template-columns:1fr;gap:11px;}',
      '@media (min-width:720px){.ae-md-list{grid-template-columns:repeat(2,minmax(0,1fr));}}',
      '.ae-md-item-title{margin:0;font-size:1.02rem;font-weight:800;color:var(--text);line-height:1.32;}',
      '.ae-md-item-title.ae-ur{font-size:1.28rem;font-weight:400;line-height:1.95;}',
      '.ae-md-meta-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:0.83rem;color:var(--text-muted);line-height:1.45;}',
      '.ae-md-meta-row.ae-ur{font-size:1rem;font-weight:400;line-height:1.95;}',
      '.ae-md-actions{display:flex;flex-wrap:wrap;gap:8px;padding-top:8px;border-top:1px solid var(--border);}',
      '.ae-md-empty{text-align:center;padding:24px 16px;color:var(--text-muted);display:flex;flex-direction:column;align-items:center;gap:8px;}',
      '.ae-md-empty strong{color:var(--text);font-size:0.98rem;}',
      '.ae-md-empty.ae-ur,.ae-md-empty strong.ae-ur{font-weight:400;line-height:1.95;}',
      '.ae-md-check-grid{display:grid;grid-template-columns:1fr;gap:8px;}',
      '@media (min-width:520px){.ae-md-check-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}',
      '.ae-md-check-pill{display:flex;align-items:center;gap:10px;min-height:48px;padding:8px 12px;border-radius:12px;border:1.25px solid var(--border);background:var(--surface-alt,#f5efe2);color:var(--text);cursor:pointer;font-size:0.86rem;font-weight:600;box-sizing:border-box;}',
      '.ae-md-check-pill input[type="checkbox"]{width:20px;height:20px;accent-color:var(--accent-emerald,#0c4a38);flex:0 0 20px;cursor:pointer;}',
      '.ae-md-check-pill.is-checked{border-color:var(--accent-emerald,#0c4a38);background:var(--emerald-soft,rgba(12,74,56,0.1));}',
      '[data-theme="dark-luxury"] .ae-md-check-pill.is-checked{border-color:#e5b863;background:rgba(229,184,99,0.15);}',
      '.ae-md-check-pill.ae-ur{font-size:1rem;font-weight:400;line-height:1.9;}',
      '.ae-md-privacy-note{padding:10px 12px;border-radius:12px;background:var(--emerald-soft,rgba(12,74,56,0.09));border:1px solid rgba(12,74,56,0.28);border-inline-start:4px solid var(--accent-emerald,#0c4a38);font-size:0.82rem;line-height:1.52;color:var(--text);}',
      '[data-theme="dark-luxury"] .ae-md-privacy-note{background:rgba(154,230,201,0.1);border-color:rgba(154,230,201,0.35);}',
      '.ae-md-privacy-note.ae-ur{font-size:1rem;font-weight:400;line-height:1.95;}',
      '.ae-md-status-pill{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:0.72rem;font-weight:700;}',
      '.ae-md-status-pill.is-ok{background:rgba(12,120,74,0.14);color:#0b6b43;}',
      '[data-theme="dark-luxury"] .ae-md-status-pill.is-ok{color:#86efac;}',
      '.ae-md-status-pill.is-warn{background:rgba(180,109,30,0.16);color:#8a4b00;}',
      '[data-theme="dark-luxury"] .ae-md-status-pill.is-warn{color:#fcd34d;}',
      '.ae-md-status-pill.is-info{background:rgba(37,99,235,0.14);color:#1d4ed8;}',
      '[data-theme="dark-luxury"] .ae-md-status-pill.is-info{color:#93c5fd;}',
      '.ae-md-status-pill.is-muted{background:var(--surface-alt);color:var(--text-muted);}',
      '.ae-md-svg{display:inline-block;flex-shrink:0;vertical-align:middle;}',
      'html.senior-mode .ae-md-btn,html[data-senior="on"] .ae-md-btn{min-height:50px;font-size:0.95rem;}',
      'html.senior-mode .ae-md-hub-title,html[data-senior="on"] .ae-md-hub-title{font-size:1.15rem;}',
      'html.senior-mode .ae-md-input,html.senior-mode .ae-md-select,html[data-senior="on"] .ae-md-input,html[data-senior="on"] .ae-md-select{min-height:50px;font-size:1rem;}'
    ].join('\n');
    var st = global.document.createElement('style');
    st.id = 'ae-majlis-dir-styles';
    st.textContent = css;
    global.document.head.appendChild(st);
  }

  // =========================================================================
  // VIEW 1: MAJLIS / SHAIK NEAR ME HUB ('majlis-near-me')
  // =========================================================================
  function renderMajlisHub(root) {
    var AE = getAE();
    injectDirectoryStyles();
    var F = global.AEFeatures || null;
    if (AE && typeof AE.setTopbar === 'function') {
      AE.setTopbar({
        title: F ? F.getTitle('majlis_near_me', 'Majlis / Shaik Near Me', 'مجلس / قریبی شیخ') : t('Majlis / Shaik Near Me', 'مجلس / قریبی شیخ'),
        productKey: 'majlis',
        showSearch: false
      });
    }

    var baseCards = [
      {
        fid: 'majlis_shaik',
        route: 'majlis-shaik',
        icon: 'shaik',
        en: 'Shaik Near Me',
        ur: 'قریبی شیخ / خلفاء',
        subEn: 'Authorized Khulafa directory by country, state & city',
        subUr: 'ملک، ریاست اور شہر کے مطابق مجاز خلفاء کی فہرست'
      },
      {
        fid: 'majlis_finder',
        route: 'majlis-finder',
        icon: 'majlis',
        en: 'Majlis Finder',
        ur: 'مجلس تلاش کریں',
        subEn: 'Find weekly, monthly, daily & special Majalis near you',
        subUr: 'اپنے قریب ہفتہ وار، ماہانہ اور خصوصی مجالس تلاش کریں'
      },
      {
        fid: 'sulooq_faqs',
        route: 'sulooq-faqs',
        icon: 'faqs',
        en: 'Sulook FAQs',
        ur: 'سلوک کے عام سوالات',
        subEn: "Clear answers on Muraqaba, Lataif, Ashghaal & Ma'mulat",
        subUr: 'مراقبہ، لطائف، اشغال اور معمولات کے عام سوالات کے جوابات'
      },
      {
        fid: 'sulooq_ask',
        route: 'sulooq-ask',
        icon: 'ask',
        en: 'Ask a Question',
        ur: 'سوال پوچھیں',
        subEn: 'Ask a personal Sulooq & Tarbiyah guidance question',
        subUr: 'سلوک اور روحانی تربیت سے متعلق رہنمائی کا سوال پوچھیں',
        badgeEn: 'Check FAQs first',
        badgeUr: 'پہلے عام سوالات دیکھیں'
      },
      {
        fid: 'majlis_khidmat',
        route: 'majlis-khidmat',
        icon: 'khidmat',
        en: 'Volunteer for Khidmat',
        ur: 'خدمت کے لیے رضاکار بنیں',
        subEn: "Offer Khidmat for I'tikaf, Majalis, Media, Tech & Khanqah",
        subUr: 'اعتکاف، مجالس، میڈیا، ٹیکنالوجی اور خانقاہ کی خدمت کے لیے رجسٹریشن'
      }
    ];

    var cards = baseCards;
    if (F && typeof F.applyList === 'function') {
      var hasDirMeta = typeof F.getMeta === 'function' && Boolean(F.getMeta('majlis_shaik'));
      if (hasDirMeta) {
        cards = F.applyList(baseCards, 'fid');
      } else {
        // Respect visibility even if new majlis_* feature IDs are not registered in catalog yet
        cards = baseCards.filter(function (c) {
          return typeof F.isVisible !== 'function' || F.isVisible(c.fid);
        });
      }
    }

    root.innerHTML =
      '<div class="ae-md-wrap">' +
        '<section class="ae-md-hero">' +
          '<div class="ae-md-hero-copy">' +
            '<div class="ae-md-kicker' + urCls() + '">' + esc(t('Khanqah Darul Ehsan · Silsilah Naqshbandiyyah', 'خانقاہ دارالاحسان · سلسلہ عالیہ نقشبندیہ')) + '</div>' +
            '<h1 class="' + urCls().trim() + '">' + esc(t('Majlis / Shaik Near Me', 'مجلس / قریبی شیخ')) + '</h1>' +
            '<p class="' + urCls().trim() + '">' + esc(t(
              'Connect with nearby authorized Khulafa, discover local or online Majalis, browse Sulook FAQs, or offer your time for Khidmat.',
              'اپنے قریب مجاز خلفاء سے رابطہ کریں، مقامی یا آن لائن مجالس تلاش کریں، سلوک کے عام سوالات پڑھیں یا خدمتِ خلق و خانقاہ میں حصہ لیں۔'
            )) + '</p>' +
          '</div>' +
        '</section>' +
        '<div class="ae-md-hub-grid">' +
          cards.map(function (c) {
            var titleTxt = (F && typeof F.getTitle === 'function' && c.fid !== 'sulooq_faqs' && c.fid !== 'sulooq_ask')
              ? F.getTitle(c.fid, c.en, c.ur)
              : t(c.en, c.ur);
            var subTxt = t(c.subEn, c.subUr);
            var badgeTxt = c.badgeEn ? t(c.badgeEn, c.badgeUr) : '';
            return (
              '<button type="button" class="ae-md-hub-card" data-md-route="' + esc(c.route) + '">' +
                '<span class="ae-md-hub-ico" aria-hidden="true">' + iconSvg(c.icon, 22) + '</span>' +
                '<span class="ae-md-hub-copy">' +
                  '<span class="ae-md-hub-title-row">' +
                    '<span class="ae-md-hub-title' + urCls() + '">' + esc(titleTxt) + '</span>' +
                    (badgeTxt ? '<span class="ae-md-badge ae-md-badge-gold' + urCls() + '">' + esc(badgeTxt) + '</span>' : '') +
                  '</span>' +
                  '<span class="ae-md-hub-sub' + urCls() + '">' + esc(subTxt) + '</span>' +
                '</span>' +
                '<span class="ae-md-arrow" aria-hidden="true">' + iconSvg('arrow', 18) + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-md-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var r = btn.getAttribute('data-md-route');
        if (r && AE && typeof AE.navigate === 'function') {
          AE.navigate(r);
        }
      });
    });
  }

  // =========================================================================
  // VIEW 2: SHAIK NEAR ME ('majlis-shaik')
  // =========================================================================
  function renderMajlisShaik(root) {
    var AE = getAE();
    injectDirectoryStyles();
    if (AE && typeof AE.setTopbar === 'function') {
      AE.setTopbar({
        title: t('Shaik Near Me', 'قریبی شیخ / خلفاء'),
        productKey: 'majlis',
        showSearch: false
      });
    }

    var state = {
      loading: true,
      error: '',
      items: [],
      country: '',
      stateFilter: '',
      city: '',
      q: '',
      gpsCoords: null,
      gpsLoading: false
    };
    var destroyed = false;

    function filteredItems() {
      var list = state.items.filter(function (it) {
        if (!it) return false;
        var cVal = String(it.countryName || it.countryCode || '').toLowerCase();
        if (state.country && cVal !== state.country.toLowerCase()) return false;
        if (state.stateFilter && String(it.state || '').toLowerCase() !== state.stateFilter.toLowerCase()) return false;
        if (state.city && String(it.city || '').toLowerCase() !== state.city.toLowerCase()) return false;
        if (state.q.trim()) {
          var ql = state.q.trim().toLowerCase();
          var hay = [it.nameEn, it.nameUr, it.titleEn, it.titleUr, it.city, it.state, it.countryName, it.address, it.notesEn, it.notesUr, it.scheduleEn, it.scheduleUr].join(' ').toLowerCase();
          if (hay.indexOf(ql) === -1) return false;
        }
        return true;
      }).map(function (it) {
        var distKm = null;
        if (state.gpsCoords) {
          var coords = resolveItemCoords(it);
          if (coords) {
            distKm = calcHaversineKm(state.gpsCoords.lat, state.gpsCoords.lon, coords.lat, coords.lon);
          }
        }
        return { item: it, distKm: distKm };
      });

      if (state.gpsCoords) {
        list.sort(function (a, b) {
          if (a.distKm !== null && b.distKm !== null) return a.distKm - b.distKm;
          if (a.distKm !== null) return -1;
          if (b.distKm !== null) return 1;
          return (a.item.sortOrder || 100) - (b.item.sortOrder || 100);
        });
      }
      return list;
    }

    function paint() {
      if (destroyed || !root) return;
      var countries = uniqueSortedValues(state.items, function (x) { return x.countryName || x.countryCode; });
      var states = uniqueSortedValues(
        state.items.filter(function (x) { return !state.country || String(x.countryName || x.countryCode || '').toLowerCase() === state.country.toLowerCase(); }),
        function (x) { return x.state; }
      );
      var cities = uniqueSortedValues(
        state.items.filter(function (x) {
          if (state.country && String(x.countryName || x.countryCode || '').toLowerCase() !== state.country.toLowerCase()) return false;
          if (state.stateFilter && String(x.state || '').toLowerCase() !== state.stateFilter.toLowerCase()) return false;
          return true;
        }),
        function (x) { return x.city; }
      );
      var rows = filteredItems();

      function buildShaikListHtml(rows) {
        if (state.loading) {
          return '<div class="ae-md-card ae-md-empty">' + esc(t('Loading authorized Khulafa directory...', 'مجاز خلفاء کی فہرست لوڈ ہو رہی ہے...')) + '</div>';
        }
        if (!state.items.length) {
          return '<div class="ae-md-card ae-md-empty' + urCls() + '">' +
            '<strong class="' + urCls().trim() + '">' + esc(state.error
              ? t('Directory temporarily unavailable offline', 'ڈائریکٹری فی الحال آف لائن دستیاب نہیں')
              : t('Shaik Directory Coming Soon', 'خلفاء ڈائریکٹری جلد شامل کی جا رہی ہے')) + '</strong>' +
            '<span>' + esc(state.error
              ? t('Please connect to the internet and tap Refresh to load the latest Shaik Near Me directory.', 'براہِ کرم انٹرنیٹ سے منسلک ہو کر تازہ کریں دبائیں۔')
              : t('No Khulafa entries have been published by the Khanqah administration yet. Please check back soon or browse Sulook FAQs.', 'خانقاہ انتظامیہ کی جانب سے ابھی خلفاء کا اندراج شائع نہیں ہوا۔ براہِ کرم جلد دوبارہ دیکھیں یا سلوک کے عام سوالات ملاحظہ کریں۔')) + '</span>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px;">' +
              '<button type="button" class="ae-md-btn ae-md-btn-pri' + urCls() + '" data-md-refresh="1">' + iconSvg('refresh', 16) + '<span>' + esc(t('Refresh', 'تازہ کریں')) + '</span></button>' +
              '<button type="button" class="ae-md-btn' + urCls() + '" data-md-go="sulooq-faqs">' + esc(t('Sulook FAQs', 'سلوک کے عام سوالات')) + '</button>' +
            '</div>' +
          '</div>';
        }
        if (!rows.length) {
          return '<div class="ae-md-card ae-md-empty' + urCls() + '">' +
            '<strong class="' + urCls().trim() + '">' + esc(t('No matching entries found', 'کوئی مطابق اندراج نہیں ملا')) + '</strong>' +
            '<span>' + esc(t('Try clearing one of the filters above to see all published Khulafa.', 'تمام خلفاء دیکھنے کے لیے اوپر سے کوئی فلٹر صاف کریں۔')) + '</span>' +
            '<button type="button" class="ae-md-btn' + urCls() + '" id="ae-sh-clear">' + esc(t('Reset Filters', 'فلٹر صاف کریں')) + '</button>' +
          '</div>';
        }
        return '<div class="ae-md-list">' + rows.map(function (entry) {
          var s = entry.item;
          var nameTxt = t(s.nameEn || s.nameUr, s.nameUr || s.nameEn);
          var titleTxt = t(s.titleEn || s.titleUr, s.titleUr || s.titleEn);
          var locTxt = formatLocationLine(s);
          var schedTxt = t(s.scheduleEn || s.notesEn || '', s.scheduleUr || s.notesUr || s.scheduleEn || s.notesEn || '');
          var telHref = sanitizeTelHref(s.phone);
          var waHref = sanitizeWhatsappHref(s.whatsapp || s.phone);
          var mailHref = sanitizeMailtoHref(s.email);
          var masturaat = hasMasturaatSupport(s);
          var distTxt = entry.distKm !== null ? ('~' + Math.round(entry.distKm).toLocaleString() + ' km') : '';

          return (
            '<article class="ae-md-card">' +
              '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
                '<div style="min-width:0;flex:1;">' +
                  '<h2 class="ae-md-item-title' + urCls() + '">' + esc(nameTxt) + '</h2>' +
                  (titleTxt ? '<div class="ae-md-meta-row' + urCls() + '" style="margin-top:2px;">' + esc(titleTxt) + '</div>' : '') +
                '</div>' +
                '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
                  (distTxt ? '<span class="ae-md-badge ae-md-badge-gold">' + esc(distTxt) + '</span>' : '') +
                  (masturaat ? '<span class="ae-md-badge ae-md-badge-masturaat' + urCls() + '">' + esc(t('Masturaat', 'مستورات')) + '</span>' : '') +
                '</div>' +
              '</div>' +
              (locTxt ? '<div class="ae-md-meta-row' + urCls() + '">' + iconSvg('map', 15) + '<span>' + esc(locTxt) + '</span></div>' : '') +
              (s.address ? '<div class="ae-md-meta-row' + urCls() + '">' + esc(s.address) + '</div>' : '') +
              (schedTxt ? '<div class="ae-md-meta-row' + urCls() + '">' + iconSvg('clock', 15) + '<span>' + esc(schedTxt) + '</span></div>' : '') +
              ((telHref || waHref || mailHref)
                ? '<div class="ae-md-actions">' +
                    (waHref ? '<a class="ae-md-btn ae-md-btn-pri' + urCls() + '" href="' + esc(waHref) + '" target="_blank" rel="noopener noreferrer">' + iconSvg('chat', 16) + '<span>' + esc(t('WhatsApp', 'واٹس ایپ')) + '</span></a>' : '') +
                    (telHref ? '<a class="ae-md-btn' + urCls() + '" href="' + esc(telHref) + '">' + iconSvg('phone', 16) + '<span>' + esc(t('Call', 'کال')) + '</span></a>' : '') +
                    (mailHref ? '<a class="ae-md-btn' + urCls() + '" href="' + esc(mailHref) + '">' + iconSvg('mail', 16) + '<span>' + esc(t('Email', 'ای میل')) + '</span></a>' : '') +
                  '</div>'
                : '') +
            '</article>'
          );
        }).join('') + '</div>';
      }

      function bindShaikListActions() {
        var clrBtn = root.querySelector('#ae-sh-clear');
        if (clrBtn) clrBtn.addEventListener('click', function () {
          state.country = ''; state.stateFilter = ''; state.city = ''; state.q = '';
          paint();
        });
        root.querySelectorAll('#ae-sh-list-slot [data-md-refresh]').forEach(function (b) {
          b.addEventListener('click', function () { load(true); });
        });
        root.querySelectorAll('#ae-sh-list-slot [data-md-go]').forEach(function (b) {
          b.addEventListener('click', function () {
            if (AE && typeof AE.navigate === 'function') AE.navigate(b.getAttribute('data-md-go'));
          });
        });
      }

      var listHtml = buildShaikListHtml(rows);

      root.innerHTML =
        '<div class="ae-md-wrap">' +
          '<section class="ae-md-hero">' +
            '<div class="ae-md-hero-row">' +
              '<div class="ae-md-hero-copy">' +
                '<h1 class="' + urCls().trim() + '">' + esc(t('Shaik Near Me', 'قریبی شیخ / خلفاء')) + '</h1>' +
                '<p class="' + urCls().trim() + '">' + esc(t(
                  'Search authorized Khulafa by country, state, city, or sort by nearest location.',
                  'ملک، ریاست، شہر یا قریبی GPS لوکیشن کے مطابق مجاز خلفاء تلاش کریں۔'
                )) + '</p>' +
              '</div>' +
              '<button type="button" class="ae-md-btn ae-md-btn-hero' + urCls() + '" data-md-refresh="1"' + (state.loading ? ' disabled' : '') + '>' +
                iconSvg('refresh', 16) + '<span>' + esc(t('Refresh', 'تازہ کریں')) + '</span>' +
              '</button>' +
            '</div>' +
          '</section>' +

          '<section class="ae-md-card">' +
            '<div class="ae-md-filters">' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('Search', 'تلاش')) + '</span>' +
                '<input type="search" id="ae-sh-q" class="ae-md-input" value="' + esc(state.q) + '" placeholder="' + esc(t('Name, city, title...', 'نام، شہر یا لقب...')) + '">' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('Country', 'ملک')) + '</span>' +
                '<select id="ae-sh-country" class="ae-md-select">' +
                  '<option value="">' + esc(t('All Countries', 'تمام ممالک')) + '</option>' +
                  countries.map(function (c) { return '<option value="' + esc(c) + '"' + (c === state.country ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') +
                '</select>' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('State / Region', 'ریاست / صوبہ')) + '</span>' +
                '<select id="ae-sh-state" class="ae-md-select">' +
                  '<option value="">' + esc(t('All States', 'تمام ریاستیں')) + '</option>' +
                  states.map(function (stName) { return '<option value="' + esc(stName) + '"' + (stName === state.stateFilter ? ' selected' : '') + '>' + esc(stName) + '</option>'; }).join('') +
                '</select>' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('City', 'شہر')) + '</span>' +
                '<select id="ae-sh-city" class="ae-md-select">' +
                  '<option value="">' + esc(t('All Cities', 'تمام شہر')) + '</option>' +
                  cities.map(function (ct) { return '<option value="' + esc(ct) + '"' + (ct === state.city ? ' selected' : '') + '>' + esc(ct) + '</option>'; }).join('') +
                '</select>' +
              '</label>' +
            '</div>' +
            '<div class="ae-md-toolbar">' +
              '<button type="button" class="ae-md-btn' + (state.gpsCoords ? ' is-active' : '') + urCls() + '" id="ae-sh-gps"' + (state.gpsLoading ? ' disabled' : '') + '>' +
                iconSvg('gps', 16) +
                '<span>' + esc(state.gpsLoading
                  ? t('Locating...', 'مقام تلاش ہو رہا ہے...')
                  : (state.gpsCoords ? t('Sorted by Nearest (GPS)', 'قریبی ترتیب فعال (GPS)') : t('Sort by Nearest (GPS)', 'قریبی ترتیب (GPS)'))) + '</span>' +
              '</button>' +
              '<span id="ae-sh-count" class="ae-md-lbl' + urCls() + '" role="status" aria-live="polite">' +
                esc(t(rows.length + ' result' + (rows.length === 1 ? '' : 's'), rows.length + ' نتائج')) +
              '</span>' +
            '</div>' +
          '</section>' +

          '<div id="ae-sh-list-slot">' + listHtml + '</div>' +
        '</div>';

      var qInp = root.querySelector('#ae-sh-q');
      if (qInp) {
        qInp.addEventListener('input', function () {
          state.q = qInp.value;
          var nextRows = filteredItems();
          var slot = root.querySelector('#ae-sh-list-slot');
          var cnt = root.querySelector('#ae-sh-count');
          if (slot) slot.innerHTML = buildShaikListHtml(nextRows);
          if (cnt) cnt.textContent = t(nextRows.length + ' result' + (nextRows.length === 1 ? '' : 's'), nextRows.length + ' نتائج');
          bindShaikListActions();
        });
      }
      var cSel = root.querySelector('#ae-sh-country');
      if (cSel) cSel.addEventListener('change', function () { state.country = cSel.value; state.stateFilter = ''; state.city = ''; paint(); });
      var sSel = root.querySelector('#ae-sh-state');
      if (sSel) sSel.addEventListener('change', function () { state.stateFilter = sSel.value; state.city = ''; paint(); });
      var ctSel = root.querySelector('#ae-sh-city');
      if (ctSel) ctSel.addEventListener('change', function () { state.city = ctSel.value; paint(); });

      var gpsBtn = root.querySelector('#ae-sh-gps');
      if (gpsBtn) {
        gpsBtn.addEventListener('click', function () {
          if (state.gpsCoords) {
            state.gpsCoords = null;
            paint();
            return;
          }
          state.gpsLoading = true;
          paint();
          requestGpsLocation(
            function (coords) {
              if (destroyed) return;
              state.gpsLoading = false;
              state.gpsCoords = coords;
              toast(t('Sorted by nearest distance.', 'قریبی فاصلے کے مطابق ترتیب دے دی گئی۔'));
              paint();
            },
            function (errMsg) {
              if (destroyed) return;
              state.gpsLoading = false;
              toast(errMsg);
              paint();
            }
          );
        });
      }

      bindShaikListActions();

      root.querySelectorAll('.ae-md-hero [data-md-refresh]').forEach(function (b) {
        b.addEventListener('click', function () { load(true); });
      });
    }

    function load(force) {
      state.loading = true;
      state.error = '';
      paint();
      fetchShaikhs(force).then(function (res) {
        if (destroyed) return;
        state.loading = false;
        state.items = Array.isArray(res.items) ? res.items : [];
        state.error = res.ok ? '' : (res.error || 'unavailable');
        paint();
      });
    }

    load(false);
    return function cleanupShaik() { destroyed = true; };
  }

  // =========================================================================
  // VIEW 3: MAJLIS FINDER ('majlis-finder')
  // =========================================================================
  function renderMajlisFinder(root) {
    var AE = getAE();
    injectDirectoryStyles();
    if (AE && typeof AE.setTopbar === 'function') {
      AE.setTopbar({
        title: t('Majlis Finder', 'مجلس تلاش کریں'),
        productKey: 'majlis',
        showSearch: false
      });
    }

    var state = {
      loading: true,
      error: '',
      items: [],
      country: '',
      stateFilter: '',
      city: '',
      frequency: '',
      audience: '',
      q: '',
      gpsCoords: null,
      gpsLoading: false
    };
    var destroyed = false;

    function filteredItems() {
      var list = state.items.filter(function (m) {
        if (!m) return false;
        var cVal = String(m.countryName || m.countryCode || '').toLowerCase();
        if (state.country && cVal !== state.country.toLowerCase()) return false;
        if (state.stateFilter && String(m.state || '').toLowerCase() !== state.stateFilter.toLowerCase()) return false;
        if (state.city && String(m.city || '').toLowerCase() !== state.city.toLowerCase()) return false;
        if (state.frequency && String(m.frequency || '').toLowerCase() !== state.frequency.toLowerCase()) return false;
        if (state.audience) {
          var normAud = normalizeAudience(m.audience || m.genderScope);
          if (state.audience === 'both') {
            if (normAud !== 'both') return false;
          } else if (normAud !== state.audience && normAud !== 'both') {
            return false;
          }
        }
        if (state.q.trim()) {
          var ql = state.q.trim().toLowerCase();
          var hay = [m.titleEn, m.titleUr, m.khalifaNameEn, m.khalifaNameUr, m.hostNameEn, m.hostNameUr, m.venueEn, m.venueUr, m.city, m.state, m.countryName, m.dayOfWeek, m.timeText, m.notesEn, m.notesUr].join(' ').toLowerCase();
          if (hay.indexOf(ql) === -1) return false;
        }
        return true;
      }).map(function (m) {
        var distKm = null;
        if (state.gpsCoords) {
          var coords = resolveItemCoords(m);
          if (coords) {
            distKm = calcHaversineKm(state.gpsCoords.lat, state.gpsCoords.lon, coords.lat, coords.lon);
          }
        }
        return { item: m, distKm: distKm };
      });

      if (state.gpsCoords) {
        list.sort(function (a, b) {
          if (a.distKm !== null && b.distKm !== null) return a.distKm - b.distKm;
          if (a.distKm !== null) return -1;
          if (b.distKm !== null) return 1;
          return (a.item.sortOrder || 100) - (b.item.sortOrder || 100);
        });
      }
      return list;
    }

    function paint() {
      if (destroyed || !root) return;
      var countries = uniqueSortedValues(state.items, function (x) { return x.countryName || x.countryCode; });
      var states = uniqueSortedValues(
        state.items.filter(function (x) { return !state.country || String(x.countryName || x.countryCode || '').toLowerCase() === state.country.toLowerCase(); }),
        function (x) { return x.state; }
      );
      var cities = uniqueSortedValues(
        state.items.filter(function (x) {
          if (state.country && String(x.countryName || x.countryCode || '').toLowerCase() !== state.country.toLowerCase()) return false;
          if (state.stateFilter && String(x.state || '').toLowerCase() !== state.stateFilter.toLowerCase()) return false;
          return true;
        }),
        function (x) { return x.city; }
      );
      var rows = filteredItems();

      function buildFinderListHtml(rows) {
        if (state.loading) {
          return '<div class="ae-md-card ae-md-empty">' + esc(t('Loading Majalis schedule...', 'مجالس کی فہرست لوڈ ہو رہی ہے...')) + '</div>';
        }
        if (!state.items.length) {
          return '<div class="ae-md-card ae-md-empty' + urCls() + '">' +
            '<strong class="' + urCls().trim() + '">' + esc(state.error
              ? t('Majlis directory unavailable offline', 'مجالس ڈائریکٹری فی الحال آف لائن دستیاب نہیں')
              : t('Majlis Directory Coming Soon', 'مجالس کا جدول جلد شامل کیا جا رہا ہے')) + '</strong>' +
            '<span>' + esc(state.error
              ? t('Connect to the internet and tap Refresh to view upcoming local and online Majalis.', 'مقامی اور آن لائن مجالس دیکھنے کے لیے انٹرنیٹ سے منسلک ہو کر تازہ کریں دبائیں۔')
              : t('No Majalis have been published yet by the Khanqah administration. Check Announcements or Bayanaat for live updates.', 'خانقاہ انتظامیہ کی جانب سے ابھی مجالس شائع نہیں ہوئیں۔ تازہ اطلاعات کے لیے اعلانات یا بیانات ملاحظہ کریں۔')) + '</span>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px;">' +
              '<button type="button" class="ae-md-btn ae-md-btn-pri' + urCls() + '" data-md-refresh="1">' + iconSvg('refresh', 16) + '<span>' + esc(t('Refresh', 'تازہ کریں')) + '</span></button>' +
              '<button type="button" class="ae-md-btn' + urCls() + '" data-md-go="announcements">' + esc(t('Announcements', 'اعلانات')) + '</button>' +
            '</div>' +
          '</div>';
        }
        if (!rows.length) {
          return '<div class="ae-md-card ae-md-empty' + urCls() + '">' +
            '<strong class="' + urCls().trim() + '">' + esc(t('No Majalis match these filters', 'ان فلٹرز کے مطابق کوئی مجلس نہیں ملی')) + '</strong>' +
            '<span>' + esc(t('Try resetting filters to see all scheduled Majalis.', 'تمام مجالس دیکھنے کے لیے فلٹرز صاف کریں۔')) + '</span>' +
            '<button type="button" class="ae-md-btn' + urCls() + '" id="ae-mf-clear">' + esc(t('Reset Filters', 'فلٹر صاف کریں')) + '</button>' +
          '</div>';
        }
        return '<div class="ae-md-list">' + rows.map(function (entry) {
          var m = entry.item;
          var titleTxt = t(m.titleEn || m.titleUr, m.titleUr || m.titleEn);
          var shaikhTxt = t(m.khalifaNameEn || m.hostNameEn || m.khalifaNameUr || m.hostNameUr, m.khalifaNameUr || m.hostNameUr || m.khalifaNameEn || m.hostNameEn);
          var venueTxt = t(m.venueEn || m.venueUr, m.venueUr || m.venueEn);
          var locTxt = formatLocationLine(m);
          var notesTxt = t(m.notesEn || m.notesUr, m.notesUr || m.notesEn);
          var normAud = normalizeAudience(m.audience || m.genderScope);
          var scheduleParts = [m.dayOfWeek, m.timeText, m.timezone].filter(Boolean).join(' · ');
          var mapHref = sanitizeHttpUrl(m.mapUrl);
          var streamHref = sanitizeHttpUrl(m.streamUrl);
          var telHref = sanitizeTelHref(m.contactPhone);
          var distTxt = entry.distKm !== null ? ('~' + Math.round(entry.distKm).toLocaleString() + ' km') : '';

          return (
            '<article class="ae-md-card">' +
              '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
                '<h2 class="ae-md-item-title' + urCls() + '" style="flex:1;min-width:0;">' + esc(titleTxt) + '</h2>' +
                '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
                  '<span class="ae-md-badge' + urCls() + '">' + esc(frequencyLabel(m.frequency)) + '</span>' +
                  '<span class="ae-md-badge ' + (normAud === 'women' ? 'ae-md-badge-masturaat' : 'ae-md-badge-gold') + urCls() + '">' + esc(audienceLabel(normAud)) + '</span>' +
                  (distTxt ? '<span class="ae-md-badge ae-md-badge-gold">' + esc(distTxt) + '</span>' : '') +
                '</div>' +
              '</div>' +
              (scheduleParts ? '<div class="ae-md-meta-row' + urCls() + '">' + iconSvg('clock', 15) + '<span>' + esc(scheduleParts) + '</span></div>' : '') +
              (shaikhTxt ? '<div class="ae-md-meta-row' + urCls() + '">' + iconSvg('shaik', 15) + '<span>' + esc(shaikhTxt) + '</span></div>' : '') +
              (venueTxt ? '<div class="ae-md-meta-row' + urCls() + '">' + iconSvg('majlis', 15) + '<span>' + esc(venueTxt) + '</span></div>' : '') +
              (locTxt ? '<div class="ae-md-meta-row' + urCls() + '">' + iconSvg('map', 15) + '<span>' + esc(locTxt) + '</span></div>' : '') +
              (notesTxt ? '<div class="ae-md-meta-row' + urCls() + '">' + esc(notesTxt) + '</div>' : '') +
              ((mapHref || streamHref || telHref)
                ? '<div class="ae-md-actions">' +
                    (mapHref ? '<a class="ae-md-btn ae-md-btn-pri' + urCls() + '" href="' + esc(mapHref) + '" target="_blank" rel="noopener noreferrer">' + iconSvg('map', 16) + '<span>' + esc(t('Google Maps', 'گوگل میپس')) + '</span></a>' : '') +
                    (streamHref ? '<a class="ae-md-btn ae-md-btn-gold' + urCls() + '" href="' + esc(streamHref) + '" target="_blank" rel="noopener noreferrer">' + iconSvg('stream', 15) + '<span>' + esc(t('Online Stream', 'آن لائن نشریات')) + '</span></a>' : '') +
                    (telHref ? '<a class="ae-md-btn' + urCls() + '" href="' + esc(telHref) + '">' + iconSvg('phone', 16) + '<span>' + esc(t('Contact', 'رابطہ')) + '</span></a>' : '') +
                  '</div>'
                : '') +
            '</article>'
          );
        }).join('') + '</div>';
      }

      function bindFinderListActions() {
        var clrBtn = root.querySelector('#ae-mf-clear');
        if (clrBtn) clrBtn.addEventListener('click', function () {
          state.country = ''; state.stateFilter = ''; state.city = ''; state.frequency = ''; state.audience = ''; state.q = '';
          paint();
        });
        root.querySelectorAll('#ae-mf-list-slot [data-md-refresh]').forEach(function (b) {
          b.addEventListener('click', function () { load(true); });
        });
        root.querySelectorAll('#ae-mf-list-slot [data-md-go]').forEach(function (b) {
          b.addEventListener('click', function () {
            if (AE && typeof AE.navigate === 'function') AE.navigate(b.getAttribute('data-md-go'));
          });
        });
      }

      var listHtml = buildFinderListHtml(rows);

      root.innerHTML =
        '<div class="ae-md-wrap">' +
          '<section class="ae-md-hero">' +
            '<div class="ae-md-hero-row">' +
              '<div class="ae-md-hero-copy">' +
                '<h1 class="' + urCls().trim() + '">' + esc(t('Majlis Finder', 'مجلس تلاش کریں')) + '</h1>' +
                '<p class="' + urCls().trim() + '">' + esc(t(
                  'Filter weekly, monthly, daily, or special Majalis by location, audience, or nearest GPS distance.',
                  'ملک، شہر، اوقات، شرکاء یا قریبی فاصلے کے مطابق مجالسِ ذکر و اصلاح تلاش کریں۔'
                )) + '</p>' +
              '</div>' +
              '<button type="button" class="ae-md-btn ae-md-btn-hero' + urCls() + '" data-md-refresh="1"' + (state.loading ? ' disabled' : '') + '>' +
                iconSvg('refresh', 16) + '<span>' + esc(t('Refresh', 'تازہ کریں')) + '</span>' +
              '</button>' +
            '</div>' +
          '</section>' +

          '<section class="ae-md-card">' +
            '<div class="ae-md-filters">' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('Search', 'تلاش')) + '</span>' +
                '<input type="search" id="ae-mf-q" class="ae-md-input" value="' + esc(state.q) + '" placeholder="' + esc(t('Majlis, Shaikh, venue, city...', 'مجلس، شیخ، مقام یا شہر...')) + '">' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('Country', 'ملک')) + '</span>' +
                '<select id="ae-mf-country" class="ae-md-select">' +
                  '<option value="">' + esc(t('All Countries', 'تمام ممالک')) + '</option>' +
                  countries.map(function (c) { return '<option value="' + esc(c) + '"' + (c === state.country ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') +
                '</select>' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('State / Region', 'ریاست / صوبہ')) + '</span>' +
                '<select id="ae-mf-state" class="ae-md-select">' +
                  '<option value="">' + esc(t('All States', 'تمام ریاستیں')) + '</option>' +
                  states.map(function (stName) { return '<option value="' + esc(stName) + '"' + (stName === state.stateFilter ? ' selected' : '') + '>' + esc(stName) + '</option>'; }).join('') +
                '</select>' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('City', 'شہر')) + '</span>' +
                '<select id="ae-mf-city" class="ae-md-select">' +
                  '<option value="">' + esc(t('All Cities', 'تمام شہر')) + '</option>' +
                  cities.map(function (ct) { return '<option value="' + esc(ct) + '"' + (ct === state.city ? ' selected' : '') + '>' + esc(ct) + '</option>'; }).join('') +
                '</select>' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('Frequency', 'دورانیہ')) + '</span>' +
                '<select id="ae-mf-freq" class="ae-md-select">' +
                  FREQUENCY_OPTIONS.map(function (opt) { return '<option value="' + esc(opt.value) + '"' + (opt.value === state.frequency ? ' selected' : '') + '>' + esc(t(opt.en, opt.ur)) + '</option>'; }).join('') +
                '</select>' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('Audience', 'شرکاء')) + '</span>' +
                '<select id="ae-mf-aud" class="ae-md-select">' +
                  AUDIENCE_OPTIONS.map(function (opt) { return '<option value="' + esc(opt.value) + '"' + (opt.value === state.audience ? ' selected' : '') + '>' + esc(t(opt.en, opt.ur)) + '</option>'; }).join('') +
                '</select>' +
              '</label>' +
            '</div>' +
            '<div class="ae-md-toolbar">' +
              '<button type="button" class="ae-md-btn' + (state.gpsCoords ? ' is-active' : '') + urCls() + '" id="ae-mf-gps"' + (state.gpsLoading ? ' disabled' : '') + '>' +
                iconSvg('gps', 16) +
                '<span>' + esc(state.gpsLoading
                  ? t('Locating...', 'مقام تلاش ہو رہا ہے...')
                  : (state.gpsCoords ? t('Sorted by Nearest (GPS)', 'قریبی ترتیب فعال (GPS)') : t('Sort by Nearest (GPS)', 'قریبی ترتیب (GPS)'))) + '</span>' +
              '</button>' +
              '<span id="ae-mf-count" class="ae-md-lbl' + urCls() + '" role="status" aria-live="polite">' +
                esc(t(rows.length + ' Majlis' + (rows.length === 1 ? '' : 'es') + ' shown', rows.length + ' مجالس دستیاب')) +
              '</span>' +
            '</div>' +
          '</section>' +

          '<div id="ae-mf-list-slot">' + listHtml + '</div>' +
        '</div>';

      var qInp = root.querySelector('#ae-mf-q');
      if (qInp) {
        qInp.addEventListener('input', function () {
          state.q = qInp.value;
          var nextRows = filteredItems();
          var slot = root.querySelector('#ae-mf-list-slot');
          var cnt = root.querySelector('#ae-mf-count');
          if (slot) slot.innerHTML = buildFinderListHtml(nextRows);
          if (cnt) cnt.textContent = t(nextRows.length + ' Majlis' + (nextRows.length === 1 ? '' : 'es') + ' shown', nextRows.length + ' مجالس دستیاب');
          bindFinderListActions();
        });
      }
      var cSel = root.querySelector('#ae-mf-country');
      if (cSel) cSel.addEventListener('change', function () { state.country = cSel.value; state.stateFilter = ''; state.city = ''; paint(); });
      var sSel = root.querySelector('#ae-mf-state');
      if (sSel) sSel.addEventListener('change', function () { state.stateFilter = sSel.value; state.city = ''; paint(); });
      var ctSel = root.querySelector('#ae-mf-city');
      if (ctSel) ctSel.addEventListener('change', function () { state.city = ctSel.value; paint(); });
      var fSel = root.querySelector('#ae-mf-freq');
      if (fSel) fSel.addEventListener('change', function () { state.frequency = fSel.value; paint(); });
      var aSel = root.querySelector('#ae-mf-aud');
      if (aSel) aSel.addEventListener('change', function () { state.audience = aSel.value; paint(); });

      var gpsBtn = root.querySelector('#ae-mf-gps');
      if (gpsBtn) {
        gpsBtn.addEventListener('click', function () {
          if (state.gpsCoords) {
            state.gpsCoords = null;
            paint();
            return;
          }
          state.gpsLoading = true;
          paint();
          requestGpsLocation(
            function (coords) {
              if (destroyed) return;
              state.gpsLoading = false;
              state.gpsCoords = coords;
              toast(t('Majalis sorted by nearest distance.', 'مجالس کو قریبی فاصلے کے مطابق ترتیب دے دیا گیا۔'));
              paint();
            },
            function (errMsg) {
              if (destroyed) return;
              state.gpsLoading = false;
              toast(errMsg);
              paint();
            }
          );
        });
      }

      bindFinderListActions();

      root.querySelectorAll('.ae-md-hero [data-md-refresh]').forEach(function (b) {
        b.addEventListener('click', function () { load(true); });
      });
    }

    function load(force) {
      state.loading = true;
      state.error = '';
      paint();
      fetchMajalis(force).then(function (res) {
        if (destroyed) return;
        state.loading = false;
        state.items = Array.isArray(res.items) ? res.items : [];
        state.error = res.ok ? '' : (res.error || 'unavailable');
        paint();
      });
    }

    load(false);
    return function cleanupFinder() { destroyed = true; };
  }

  // =========================================================================
  // VIEW 4: VOLUNTEER FOR KHIDMAT ('majlis-khidmat')
  // =========================================================================
  function renderMajlisKhidmat(root) {
    var AE = getAE();
    injectDirectoryStyles();
    if (AE && typeof AE.setTopbar === 'function') {
      AE.setTopbar({
        title: t('Volunteer for Khidmat', 'خدمت کے لیے رضاکار بنیں'),
        productKey: 'majlis',
        showSearch: false
      });
    }

    var basics = getSafeProfileBasics();
    var state = {
      loadingHistory: true,
      authRequired: false,
      offlineError: false,
      submitting: false,
      submissions: [],
      selectedAreas: [],
      availability: AVAILABILITY_OPTIONS[0].value,
      city: basics.city,
      stateVal: basics.state,
      countryName: basics.countryName,
      countryCode: basics.countryCode,
      skillsNote: ''
    };
    var destroyed = false;

    function formatShortDate(raw) {
      if (!raw) return '';
      var dt = new Date(raw);
      if (isNaN(dt.getTime())) return String(raw).slice(0, 10);
      return dt.toLocaleDateString(isUr() ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    function paint() {
      if (destroyed || !root) return;
      var subHtml = '';
      if (state.loadingHistory) {
        subHtml = '<div class="ae-md-meta-row' + urCls() + '">' + esc(t('Checking your Khidmat submissions...', 'آپ کی سابقہ درخواستیں دیکھی جا رہی ہیں...')) + '</div>';
      } else if (state.authRequired) {
        subHtml =
          '<div class="ae-md-privacy-note' + urCls() + '">' +
            esc(t('Please sign in to submit your Khidmat registration and view submission status.', 'خدمت کے لیے اندراج اور سابقہ درخواستوں کی کیفیت دیکھنے کے لیے براہِ کرم سائن ان کریں۔')) +
          '</div>';
      } else if (state.submissions.length) {
        subHtml = state.submissions.map(function (sub) {
          var sm = statusMeta(sub.status);
          var areasTxt = Array.isArray(sub.khidmatAreas) && sub.khidmatAreas.length ? sub.khidmatAreas.join(', ') : (sub.area || '');
          var locParts = [sub.city, sub.state, sub.countryName || sub.countryCode].filter(Boolean).join(', ');
          return (
            '<div style="padding:10px 12px;border:1px solid var(--border);border-radius:12px;background:var(--surface-alt);display:flex;flex-direction:column;gap:5px;">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
                '<strong style="font-size:0.88rem;">' + esc(areasTxt) + '</strong>' +
                '<span class="ae-md-status-pill ' + sm.cls + urCls() + '">' + esc(t(sm.en, sm.ur)) + '</span>' +
              '</div>' +
              '<div class="ae-md-meta-row' + urCls() + '" style="font-size:0.78rem;">' +
                esc([sub.availability, locParts, formatShortDate(sub.createdAt)].filter(Boolean).join(' · ')) +
              '</div>' +
              (sub.skillsNote || sub.skills
                ? '<div class="ae-md-meta-row' + urCls() + '" style="font-size:0.8rem;">' + esc(sub.skillsNote || sub.skills) + '</div>'
                : '') +
            '</div>'
          );
        }).join('');
      } else if (state.offlineError) {
        subHtml = '<div class="ae-md-meta-row' + urCls() + '">' + esc(t('Connect to the internet to view past Khidmat submissions or send a new one.', 'سابقہ درخواستیں دیکھنے یا نئی درخواست بھیجنے کے لیے انٹرنیٹ سے منسلک ہوں۔')) + '</div>';
      } else {
        subHtml = '<div class="ae-md-meta-row' + urCls() + '">' + esc(t('No Khidmat volunteer registrations submitted yet.', 'ابھی تک خدمت کی کوئی درخواست جمع نہیں کی گئی۔')) + '</div>';
      }

      root.innerHTML =
        '<div class="ae-md-wrap">' +
          '<section class="ae-md-hero">' +
            '<div class="ae-md-hero-copy">' +
              '<div class="ae-md-kicker' + urCls() + '">' + esc(t('Khidmat-e-Khalq & Khanqah Service', 'خدمتِ خلق اور خدمتِ خانقاہ')) + '</div>' +
              '<h1 class="' + urCls().trim() + '">' + esc(t('Volunteer for Khidmat', 'خدمت کے لیے رضاکار بنیں')) + '</h1>' +
              '<p class="' + urCls().trim() + '">' + esc(t(
                "Offer your time and skills for I'tikaf, Majalis, Hospitality, Media, Tech, or Translation.",
                'اعتکاف، مجالس، مہمان نوازی، میڈیا، ٹیکنالوجی یا ترجمہ میں اپنا وقت اور صلاحیتیں پیش کریں۔'
              )) + '</p>' +
            '</div>' +
          '</section>' +

          '<section class="ae-md-card">' +
            '<div class="ae-md-toolbar">' +
              '<strong class="' + urCls().trim() + '" style="font-size:0.96rem;">' + esc(t('Your Khidmat Registrations', 'آپ کی خدمت کی درخواستیں')) + '</strong>' +
              '<button type="button" class="ae-md-btn' + urCls() + '" id="ae-kh-refresh" style="min-height:44px;">' + iconSvg('refresh', 15) + '<span>' + esc(t('Refresh', 'تازہ کریں')) + '</span></button>' +
            '</div>' +
            subHtml +
          '</section>' +

          '<form class="ae-md-card" id="ae-kh-form" novalidate>' +
            '<strong class="' + urCls().trim() + '" style="font-size:0.98rem;">' + esc(t('Register for Khidmat', 'خدمت کے لیے نام درج کریں')) + '</strong>' +

            (basics.isFemale
              ? '<div class="ae-md-privacy-note' + urCls() + '">' + esc(t(
                  'Privacy Notice (Masturaat): No phone number, WhatsApp, or home address is requested here. Only your selected Khidmat areas, optional general region, and availability are shared with Khanqah coordinators.',
                  'پرائیویسی نوٹ (مستورات): یہاں فون نمبر، واٹس ایپ یا گھر کا پتہ نہیں مانگا جاتا۔ صرف منتخب کردہ خدمت کے شعبے، اختیاری شہر/علاقہ اور دستیابی خانقاہ انتظامیہ کے ساتھ شیئر ہوتی ہے۔'
                )) + '</div>'
              : '<div class="ae-md-privacy-note' + urCls() + '">' + esc(t(
                  'Safe Profile Pre-fill: Only your general City, State, and Country are pre-filled from your Profile Basic Info. No personal street address or restricted PII is collected.',
                  'محفوظ اندراج: صرف آپ کا شہر، ریاست اور ملک پروفائل سے خودکار بھرا گیا ہے۔ کوئی ذاتی گھر کا پتہ جمع نہیں کیا جاتا۔'
                )) + '</div>') +

            '<div class="ae-md-field">' +
              '<span class="ae-md-lbl' + urCls() + '">' + esc(t('1. Select Khidmat Areas (choose one or more) *', '1۔ خدمت کے شعبے منتخب کریں (کم از کم ایک) *')) + '</span>' +
              '<div class="ae-md-check-grid">' +
                KHIDMAT_AREAS.map(function (area, idx) {
                  var checked = state.selectedAreas.indexOf(area.id) !== -1;
                  return (
                    '<label class="ae-md-check-pill' + (checked ? ' is-checked' : '') + urCls() + '" for="ae-kh-area-' + idx + '">' +
                      '<input type="checkbox" id="ae-kh-area-' + idx + '" data-kh-area="' + esc(area.id) + '"' + (checked ? ' checked' : '') + '>' +
                      '<span>' + esc(t(area.en, area.ur)) + '</span>' +
                    '</label>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="ae-md-filters">' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('2. Availability', '2۔ دستیابی')) + '</span>' +
                '<select id="ae-kh-avail" class="ae-md-select">' +
                  AVAILABILITY_OPTIONS.map(function (opt) {
                    return '<option value="' + esc(opt.value) + '"' + (opt.value === state.availability ? ' selected' : '') + '>' + esc(t(opt.en, opt.ur)) + '</option>';
                  }).join('') +
                '</select>' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('City (Optional)', 'شہر (اختیاری)')) + '</span>' +
                '<input type="text" id="ae-kh-city" class="ae-md-input" maxlength="80" value="' + esc(state.city) + '" placeholder="' + esc(t('City', 'شہر')) + '">' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('State / Region (Optional)', 'ریاست / صوبہ (اختیاری)')) + '</span>' +
                '<input type="text" id="ae-kh-state" class="ae-md-input" maxlength="80" value="' + esc(state.stateVal) + '" placeholder="' + esc(t('State', 'ریاست')) + '">' +
              '</label>' +
              '<label class="ae-md-field">' +
                '<span class="ae-md-lbl' + urCls() + '">' + esc(t('Country (Optional)', 'ملک (اختیاری)')) + '</span>' +
                '<input type="text" id="ae-kh-country" class="ae-md-input" maxlength="80" value="' + esc(state.countryName) + '" placeholder="' + esc(t('Country', 'ملک')) + '">' +
              '</label>' +
            '</div>' +

            '<label class="ae-md-field">' +
              '<span class="ae-md-lbl' + urCls() + '">' + esc(t('3. Skills & Notes (Optional)', '3۔ مہارتیں اور تفصیل (اختیاری)')) + '</span>' +
              '<textarea id="ae-kh-skills" class="ae-md-textarea" maxlength="1000" placeholder="' + esc(t(
                'Share any helpful skills, languages spoken, or past Khidmat experience (avoid entering phone/address)...',
                'اپنی مہارتیں، زبانیں یا سابقہ خدمت کا تجربہ مختصراً لکھیں...'
              )) + '">' + esc(state.skillsNote) + '</textarea>' +
            '</label>' +

            '<button type="submit" class="ae-md-btn ae-md-btn-pri' + urCls() + '" id="ae-kh-submit" style="width:100%;min-height:48px;"' + (state.submitting ? ' disabled' : '') + '>' +
              iconSvg('check', 17) +
              '<span>' + esc(state.submitting ? t('Submitting...', 'ارسال ہو رہا ہے...') : t('Submit Volunteer Registration', 'خدمت کی درخواست جمع کریں')) + '</span>' +
            '</button>' +
          '</form>' +
        '</div>';

      var refBtn = root.querySelector('#ae-kh-refresh');
      if (refBtn) refBtn.addEventListener('click', loadSubmissions);

      root.querySelectorAll('[data-kh-area]').forEach(function (chk) {
        chk.addEventListener('change', function () {
          var val = chk.getAttribute('data-kh-area');
          var idx = state.selectedAreas.indexOf(val);
          if (chk.checked && idx === -1) state.selectedAreas.push(val);
          else if (!chk.checked && idx !== -1) state.selectedAreas.splice(idx, 1);
          var lbl = chk.closest('.ae-md-check-pill');
          if (lbl) lbl.classList.toggle('is-checked', chk.checked);
        });
      });

      var avSel = root.querySelector('#ae-kh-avail');
      if (avSel) avSel.addEventListener('change', function () { state.availability = avSel.value; });
      var cityInp = root.querySelector('#ae-kh-city');
      if (cityInp) cityInp.addEventListener('input', function () { state.city = cityInp.value; });
      var stInp = root.querySelector('#ae-kh-state');
      if (stInp) stInp.addEventListener('input', function () { state.stateVal = stInp.value; });
      var coInp = root.querySelector('#ae-kh-country');
      if (coInp) coInp.addEventListener('input', function () { state.countryName = coInp.value; state.countryCode = ''; });
      var skInp = root.querySelector('#ae-kh-skills');
      if (skInp) skInp.addEventListener('input', function () { state.skillsNote = skInp.value; });

      var form = root.querySelector('#ae-kh-form');
      if (form) {
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          if (state.submitting) return;
          if (!state.selectedAreas.length) {
            toast(t('Please select at least one Khidmat area.', 'براہِ کرم کم از کم ایک خدمت کا شعبہ منتخب کریں۔'));
            return;
          }
          state.submitting = true;
          paint();
          var payload = {
            khidmatAreas: state.selectedAreas.slice(),
            availability: state.availability,
            city: String(state.city || '').trim(),
            state: String(state.stateVal || '').trim(),
            countryCode: String(state.countryCode || '').trim(),
            countryName: String(state.countryName || '').trim(),
            skillsNote: String(state.skillsNote || '').trim()
          };
          apiRequest('/api/khidmat', {
            method: 'POST',
            headers: { 'X-AE-CSRF': '1' },
            body: payload
          }).then(function (res) {
            if (destroyed) return;
            state.submitting = false;
            if (res && res.ok && res.data && res.data.submission) {
              state.submissions.unshift(res.data.submission);
              state.selectedAreas = [];
              state.skillsNote = '';
              state.authRequired = false;
              toast(t('JazakAllah Khair! Your Khidmat registration has been submitted.', 'جزاک اللہ خیر! آپ کی خدمت کی درخواست موصول ہو گئی ہے۔'));
            } else if (res && res.status === 401) {
              state.authRequired = true;
              toast(t('Please sign in first to submit your Khidmat registration.', 'درخواست جمع کرنے کے لیے براہِ کرم پہلے سائن ان کریں۔'));
            } else {
              toast(t('Could not submit right now. Please check your internet connection and try again.', 'اس وقت درخواست جمع نہیں ہو سکی۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔'));
            }
            paint();
          });
        });
      }
    }

    function loadSubmissions() {
      state.loadingHistory = true;
      state.offlineError = false;
      paint();
      apiRequest('/api/khidmat', { method: 'GET' }).then(function (res) {
        if (destroyed) return;
        state.loadingHistory = false;
        if (res && res.ok && res.data) {
          state.authRequired = false;
          state.submissions = Array.isArray(res.data.submissions)
            ? res.data.submissions
            : (Array.isArray(res.data.items) ? res.data.items : []);
        } else if (res && res.status === 401) {
          state.authRequired = true;
          state.submissions = [];
        } else {
          state.offlineError = true;
        }
        paint();
      });
    }

    loadSubmissions();
    return function cleanupKhidmat() { destroyed = true; };
  }

  var AE = getAE();
  if (AE && typeof AE.registerView === 'function') {
    AE.registerView('majlis-near-me', renderMajlisHub);
    AE.registerView('majlis-shaik', renderMajlisShaik);
    AE.registerView('majlis-finder', renderMajlisFinder);
    AE.registerView('majlis-khidmat', renderMajlisKhidmat);
  }

  global.AEMajlisDirectory = {
    KHIDMAT_AREAS: KHIDMAT_AREAS.slice(),
    fetchShaikhs: fetchShaikhs,
    fetchMajalis: fetchMajalis,
    renderHub: renderMajlisHub,
    renderShaik: renderMajlisShaik,
    renderFinder: renderMajlisFinder,
    renderKhidmat: renderMajlisKhidmat
  };
})(typeof window !== 'undefined' ? window : globalThis);
