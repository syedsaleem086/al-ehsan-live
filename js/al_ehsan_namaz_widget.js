/*!
 * Al-Ehsan Namaz Timing Widget (MyQuran-Style 2-Row Compact Luxury Sanctuary)
 * Standalone IIFE exposing window.AENamazWidget = { mount, refresh, unmount, getSnapshot }
 * Uses window.MQSalahAstro, window.MQCities, and window.AE
 */
(function (global) {
  'use strict';

  var MS_PER_MIN = 60000;
  var MS_PER_DAY = 86400000;
  var KAABA_LAT = 21.422487;
  var KAABA_LON = 39.826206;
  var VALID_THEMES = ['golden-glint', 'dark-luxury', 'classic-light'];
  var CARDINAL_16 = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'
  ];

  var HIJRI_MONTHS_EN = [
    'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani",
    'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', "Sha'ban",
    'Ramadan', 'Shawwal', "Dhul-Qi'dah", 'Dhul-Hijjah'
  ];

  var HIJRI_MONTHS_SHORT_EN = [
    'Muh.', 'Saf.', 'Rab. I', 'Rab. II',
    'Jum. I', 'Jum. II', 'Raj.', "Sha.",
    'Ram.', 'Shaw.', 'Dhul-Q.', 'Dhul-H.'
  ];

  var HIJRI_MONTHS_UR = [
    'محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی',
    'جمادی الاولیٰ', 'جمادی الاخریٰ', 'رجب', 'شعبان',
    'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ'
  ];

  var HIJRI_MONTHS_SHORT_UR = [
    'محرم', 'صفر', 'ربیع ۱', 'ربیع ۲',
    'جمادی ۱', 'جمادی ۲', 'رجب', 'شعبان',
    'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ'
  ];

  var PRAYER_META = {
    fajr:    { en: 'Fajr',    ur: 'فجر' },
    sunrise: { en: 'Sunrise', ur: 'طلوع' },
    dhuhr:   { en: 'Dhuhr',   ur: 'ظہر' },
    jumuah:  { en: "Jumu'ah", ur: 'جمعہ' },
    asr:     { en: 'Asr',     ur: 'عصر' },
    maghrib: { en: 'Maghrib', ur: 'مغرب' },
    isha:    { en: 'Isha',    ur: 'عشاء' }
  };

  var SVG_PIN = '<svg class="aenw-pin-ico" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>';
  var SVG_WARN = '<svg class="aenw-makruh-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';

  // Runtime lifecycle state
  var mountEl = null;
  var tickTimer = null;
  var attrObserver = null;
  var listenersAttached = false;
  var lastRenderSig = '';
  var cachedDayKey = '';
  var cachedDayObj = null;
  var cachedYdayObj = null;
  var cachedSnapKey = '';
  var cachedSnapBase = null;
  var cachedCdNode = null;
  var cachedStatusNode = null;
  var lastAnnouncedPhase = '';
  var lastWindowBucket = '';

  // =========================================================================
  // UTILITIES
  // =========================================================================

  function isFeatVis(id) {
    var F = global.AEFeatures;
    if (!F || typeof F.isVisible !== 'function') return true;
    return Boolean(F.isVisible(id));
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var UR_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

  function toUrduDigits(str) {
    return String(str).replace(/\d/g, function (d) { return UR_DIGITS[Number(d)] || d; });
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function formatCountdown(deltaMs, isUr) {
    var sec = Math.max(0, Math.floor((Number(deltaMs) || 0) / 1000));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    if (isUr) {
      if (h > 0) return toUrduDigits(h) + ' گھنٹے ' + toUrduDigits(pad2(m)) + ' منٹ ' + toUrduDigits(pad2(s)) + ' سیکنڈ';
      return toUrduDigits(pad2(m)) + ' منٹ ' + toUrduDigits(pad2(s)) + ' سیکنڈ';
    }
    if (h > 0) return h + 'h ' + pad2(m) + 'm ' + pad2(s) + 's';
    return pad2(m) + 'm ' + pad2(s) + 's';
  }

  function getActiveTheme() {
    var slug = '';
    if (typeof document !== 'undefined' && document.documentElement) {
      slug = String(document.documentElement.getAttribute('data-theme') || '').trim();
    }
    if (!slug && global.AE && global.AE.state && typeof global.AE.state.theme === 'string') {
      slug = global.AE.state.theme.trim();
    }
    return VALID_THEMES.indexOf(slug) !== -1 ? slug : 'golden-glint';
  }

  function isUrduLang() {
    if (typeof document !== 'undefined' && document.documentElement) {
      var dl = document.documentElement.getAttribute('data-lang') || document.documentElement.lang;
      if (dl === 'ur') return true;
      if (dl === 'en') return false;
    }
    if (global.AE) {
      if (typeof global.AE.isUr === 'function') return Boolean(global.AE.isUr());
      if (global.AE.state && global.AE.state.lang === 'ur') return true;
    }
    return false;
  }

  function readAppConfig() {
    var st = (global.AE && global.AE.state && typeof global.AE.state === 'object') ? global.AE.state : {};
    var rawLat = Number(st.cityLat);
    var rawLon = Number(st.cityLon);
    var hasLat = st.cityLat !== null && st.cityLat !== undefined && st.cityLat !== '' && Number.isFinite(rawLat) && Math.abs(rawLat) <= 90;
    var hasLon = st.cityLon !== null && st.cityLon !== undefined && st.cityLon !== '' && Number.isFinite(rawLon) && Math.abs(rawLon) <= 180;
    var lat = hasLat ? rawLat : -37.8136;
    var lon = hasLon ? rawLon : 144.9631;

    var rawTz = (typeof st.cityTz === 'string' && st.cityTz.trim()) ? st.cityTz.trim() : 'Australia/Melbourne';
    var tz = rawTz;
    try {
      if (global.MQCities && typeof global.MQCities.safeResolveTz === 'function') {
        tz = global.MQCities.safeResolveTz(rawTz, lon);
      }
    } catch (_) {}

    var rawOffsets = (st.prayerOffsets && typeof st.prayerOffsets === 'object') ? st.prayerOffsets : {};
    var prayerOffsets = {
      fajr: Number.isFinite(Number(rawOffsets.fajr)) ? Math.round(Number(rawOffsets.fajr)) : 0,
      dhuhr: Number.isFinite(Number(rawOffsets.dhuhr)) ? Math.round(Number(rawOffsets.dhuhr)) : 0,
      asr: Number.isFinite(Number(rawOffsets.asr)) ? Math.round(Number(rawOffsets.asr)) : 0,
      maghrib: Number.isFinite(Number(rawOffsets.maghrib)) ? Math.round(Number(rawOffsets.maghrib)) : 0,
      isha: Number.isFinite(Number(rawOffsets.isha)) ? Math.round(Number(rawOffsets.isha)) : 0
    };

    var ae = global.AE;
    var hasEffHijri = Boolean(ae && typeof ae.getEffectiveHijriOffset === 'function');
    var hijriOffset = hasEffHijri ? ae.getEffectiveHijriOffset() : -1;
    if (!hasEffHijri) {
      if (st.hijri && st.hijri.userOffsetSet === true && typeof st.hijri.offset === 'number' && Number.isFinite(st.hijri.offset)) {
        hijriOffset = Math.max(-2, Math.min(2, Math.round(st.hijri.offset)));
      } else if (st.hijriUserOffsetSet === true && typeof st.hijriOffset === 'number' && Number.isFinite(st.hijriOffset)) {
        hijriOffset = Math.max(-2, Math.min(2, Math.round(st.hijriOffset)));
      }
    }

    var madhab = (typeof st.madhab === 'string' && st.madhab.toLowerCase() === 'shafi') ? 'shafi' : 'hanafi';
    var calcMethod = (typeof st.calcMethod === 'string' && st.calcMethod.trim()) ? st.calcMethod.trim() : 'Karachi';
    var timeFormat = st.timeFormat === '24h' ? '24h' : '12h';
    var cityName = (typeof st.cityName === 'string' && st.cityName.trim()) ? st.cityName.trim() : 'Melbourne';

    var sig = [
      cityName,
      lat.toFixed(4),
      lon.toFixed(4),
      tz,
      calcMethod,
      madhab,
      timeFormat,
      hijriOffset,
      prayerOffsets.fajr,
      prayerOffsets.dhuhr,
      prayerOffsets.asr,
      prayerOffsets.maghrib,
      prayerOffsets.isha
    ].join('|');

    return {
      cityName: cityName,
      lat: lat,
      lon: lon,
      tz: tz,
      calcMethod: calcMethod,
      madhab: madhab,
      timeFormat: timeFormat,
      use24h: timeFormat === '24h',
      prayerOffsets: prayerOffsets,
      hijriOffset: hijriOffset,
      sig: sig
    };
  }

  function getCityCivilDate(now, tz) {
    var dt = now instanceof Date ? now : new Date();
    var y = dt.getFullYear();
    var m = dt.getMonth() + 1;
    var d = dt.getDate();

    try {
      if (global.MQCities && typeof global.MQCities.getTargetDate === 'function') {
        var td = global.MQCities.getTargetDate(dt.getTime(), tz);
        if (td && Number.isFinite(td.y) && Number.isFinite(td.m) && Number.isFinite(td.d)) {
          y = td.y;
          m = td.m;
          d = td.d;
        }
      } else if (tz) {
        var parts = new Intl.DateTimeFormat('en-US', {
          timeZone: tz,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        }).formatToParts(dt);
        var map = {};
        for (var i = 0; i < parts.length; i++) map[parts[i].type] = parts[i].value;
        var py = parseInt(map.year, 10);
        var pm = parseInt(map.month, 10);
        var pd = parseInt(map.day, 10);
        if (Number.isFinite(py) && Number.isFinite(pm) && Number.isFinite(pd)) {
          y = py;
          m = pm;
          d = pd;
        }
      }
    } catch (_) {}

    var utcNoon = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return {
      year: y,
      month: m,
      day: d,
      dateKey: y + '-' + pad2(m) + '-' + pad2(d),
      isFriday: utcNoon.getUTCDay() === 5
    };
  }

  function computeHijri(civilDate, offsetDays) {
    var y = civilDate.year;
    var m = civilDate.month;
    var d = civilDate.day;
    var off = Number.isFinite(offsetDays) ? offsetDays : 0;
    var hDay = 0;
    var hMonth = 0;
    var hYear = 0;

    // 1. Primary: Intl Umm al-Qura calendar on shifted UTC noon
    try {
      var fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'numeric',
        year: 'numeric'
      });
      var resolved = fmt.resolvedOptions && fmt.resolvedOptions();
      if (resolved && resolved.calendar && resolved.calendar.indexOf('islamic') !== -1) {
        var shifted = new Date(Date.UTC(y, m - 1, d + off, 12, 0, 0));
        var parts = fmt.formatToParts(shifted);
        for (var i = 0; i < parts.length; i++) {
          if (parts[i].type === 'day') hDay = parseInt(parts[i].value, 10) || 0;
          else if (parts[i].type === 'month') hMonth = parseInt(parts[i].value, 10) || 0;
          else if (parts[i].type === 'year') hYear = parseInt(parts[i].value, 10) || 0;
        }
      }
    } catch (_) {}

    // 2. Offline fallback: Kuwaiti tabular Hijri algorithm
    if (!(hYear > 1300 && hYear < 1600 && hMonth >= 1 && hMonth <= 12 && hDay >= 1 && hDay <= 30)) {
      var a = Math.floor((14 - m) / 12);
      var gy = y + 4800 - a;
      var gm = m + 12 * a - 3;
      var jdn = d + Math.floor((153 * gm + 2) / 5) + 365 * gy +
        Math.floor(gy / 4) - Math.floor(gy / 100) + Math.floor(gy / 400) - 32045 + off;
      var l = jdn - 1948440 + 10632;
      var n = Math.floor((l - 1) / 10631);
      l = l - 10631 * n + 354;
      var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
        Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
      l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
        Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
      hMonth = Math.floor((24 * l) / 709);
      hDay = l - Math.floor((709 * hMonth) / 24);
      hYear = 30 * n + j - 30;
    }

    var idx = Math.max(0, Math.min(11, hMonth - 1));
    var monEn = HIJRI_MONTHS_EN[idx];
    var monShortEn = HIJRI_MONTHS_SHORT_EN[idx];
    var monUr = HIJRI_MONTHS_UR[idx];
    var monShortUr = HIJRI_MONTHS_SHORT_UR[idx];

    var hDayUr = toUrduDigits(hDay);
    var hYearUr = toUrduDigits(hYear);

    return {
      day: hDay,
      month: hMonth,
      year: hYear,
      en: hDay + ' ' + monEn + ' ' + hYear,
      enFull: hDay + ' ' + monEn,
      enShort: hDay + ' ' + monShortEn,
      ur: hDayUr + ' ' + monUr + ' ' + hYearUr,
      urFull: hDayUr + ' ' + monUr,
      urShort: hDayUr + ' ' + monShortUr,
      yearStr: String(hYear),
      yearStrUr: hYearUr
    };
  }

  function bearingToCardinal16(deg) {
    if (!Number.isFinite(deg)) return '';
    var norm = ((deg % 360) + 360) % 360;
    return CARDINAL_16[Math.round(norm / 22.5) % 16] || '';
  }

  function computeQiblaInfo(lat, lon) {
    var astro = global.MQSalahAstro;
    var bearing = null;
    var cardinal = '';
    var distKm = null;

    if (astro) {
      try {
        if (typeof astro.qiblaBearing === 'function') {
          var qb = astro.qiblaBearing(lat, lon);
          if (typeof qb === 'number' && Number.isFinite(qb)) {
            bearing = qb;
          } else if (qb && typeof qb === 'object' && Number.isFinite(qb.bearing)) {
            bearing = qb.bearing;
            if (typeof qb.cardinal16 === 'string') cardinal = qb.cardinal16;
            if (Number.isFinite(qb.distKm)) distKm = qb.distKm;
          }
        }
      } catch (_) {}

      if (bearing === null && typeof astro.computeQibla === 'function') {
        try {
          var cq = astro.computeQibla(lat, lon);
          if (cq && Number.isFinite(cq.bearing)) {
            bearing = cq.bearing;
            if (typeof cq.cardinal16 === 'string') cardinal = cq.cardinal16;
            if (Number.isFinite(cq.distKm)) distKm = cq.distKm;
          }
        } catch (_) {}
      }
    }

    // Spherical great-circle fallback if engine not yet loaded
    if (bearing === null && Number.isFinite(lat) && Number.isFinite(lon)) {
      var rad = Math.PI / 180;
      var phi1 = lat * rad;
      var phi2 = KAABA_LAT * rad;
      var dLon = (KAABA_LON - lon) * rad;
      var y = Math.sin(dLon) * Math.cos(phi2);
      var x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
      bearing = ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
    }

    if (!Number.isFinite(bearing)) return null;
    var roundedDeg = Math.round(((bearing % 360) + 360) % 360) % 360;
    return {
      bearing: bearing,
      roundedDeg: roundedDeg,
      cardinal: cardinal || bearingToCardinal16(roundedDeg),
      distKm: distKm
    };
  }

  function formatTimeInTz(epochMs, tz, use24h, isUr) {
    if (!Number.isFinite(epochMs)) return '--:--';
    var out = '';
    try {
      if (global.MQCities && typeof global.MQCities.formatWallTime === 'function') {
        out = global.MQCities.formatWallTime(epochMs, tz, Boolean(use24h));
      }
    } catch (_) {}

    if (!out) {
      try {
        var dtf = new Intl.DateTimeFormat('en-US', {
          timeZone: tz,
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23'
        });
        var parts = dtf.formatToParts(new Date(epochMs));
        var hr = 0;
        var mn = 0;
        for (var i = 0; i < parts.length; i++) {
          if (parts[i].type === 'hour') hr = parseInt(parts[i].value, 10) % 24;
          else if (parts[i].type === 'minute') mn = parseInt(parts[i].value, 10);
        }
        if (use24h) out = pad2(hr) + ':' + pad2(mn);
        else {
          var suffix = hr >= 12 ? 'PM' : 'AM';
          out = ((hr % 12) || 12) + ':' + pad2(mn) + ' ' + suffix;
        }
      } catch (_) {
        var dt = new Date(epochMs);
        var h = dt.getHours();
        var m = pad2(dt.getMinutes());
        if (use24h) out = pad2(h) + ':' + m;
        else out = ((h % 12) || 12) + ':' + m + (h >= 12 ? ' PM' : ' AM');
      }
    }

    if (isUr) {
      return toUrduDigits(out).replace(/\bAM\b/g, 'صبح').replace(/\bPM\b/g, 'شام');
    }
    return out;
  }

  // =========================================================================
  // ASTRONOMICAL PRAYER SCHEDULE & SOLAR/MAKRUH STATE ENGINE
  // =========================================================================

  function getCachedPrayerDays(now, cfg, civil) {
    var astro = global.MQSalahAstro;
    if (!astro || typeof astro.computePrayerDay !== 'function') return null;

    var key = civil.dateKey + '|' + cfg.sig;
    if (cachedDayKey === key && cachedDayObj) {
      return { today: cachedDayObj, yesterday: cachedYdayObj };
    }

    // CRITICAL: Always pass `timeZone: cfg.tz` (NEVER `tz:`) to MQSalahAstro.computePrayerDay
    var baseOpts = {
      lat: cfg.lat,
      lon: cfg.lon,
      timeZone: cfg.tz,
      method: cfg.calcMethod,
      madhab: cfg.madhab,
      userOffsets: cfg.prayerOffsets
    };

    var todayObj = astro.computePrayerDay(Object.assign({
      year: civil.year,
      month: civil.month,
      day: civil.day
    }, baseOpts));

    if (!todayObj || todayObj.error || !Number.isFinite(todayObj.fajr)) return null;

    // Also compute yesterday cleanly for high-latitude post-midnight Isha accuracy
    var yDate = new Date(Date.UTC(civil.year, civil.month - 1, civil.day - 1, 12, 0, 0));
    var ydayObj = astro.computePrayerDay(Object.assign({
      year: yDate.getUTCFullYear(),
      month: yDate.getUTCMonth() + 1,
      day: yDate.getUTCDate()
    }, baseOpts));

    cachedDayKey = key;
    cachedDayObj = todayObj;
    cachedYdayObj = (ydayObj && !ydayObj.error) ? ydayObj : null;
    return { today: cachedDayObj, yesterday: cachedYdayObj };
  }

  function computeSolarState(nowMs, prayers, byKey, tomorrowFajrMs, ydayObj, isFriday, cfg, todayObj, isUr) {
    var fajr = byKey.fajr.epochMs;
    var sunrise = byKey.sunrise.epochMs;
    var dhuhr = byKey.dhuhr.epochMs;
    var asr = byKey.asr.epochMs;
    var maghrib = byKey.maghrib.epochMs;
    var isha = byKey.isha.epochMs;
    var tomFajr = Number.isFinite(tomorrowFajrMs) && tomorrowFajrMs > isha ? tomorrowFajrMs : (fajr + MS_PER_DAY);

    var mk = todayObj && todayObj.makruh;
    var sunriseMakruhStart = (mk && Array.isArray(mk.sunrise) && Number.isFinite(mk.sunrise[0])) ? mk.sunrise[0] : sunrise;
    var sunriseMakruhEnd = (mk && Array.isArray(mk.sunrise) && Number.isFinite(mk.sunrise[1])) ? mk.sunrise[1] : (sunrise + 15 * MS_PER_MIN);
    var zawalStart = (mk && Array.isArray(mk.istiwa) && Number.isFinite(mk.istiwa[0]))
      ? mk.istiwa[0]
      : (todayObj && Number.isFinite(todayObj.transit) ? (todayObj.transit - 5 * MS_PER_MIN) : (dhuhr - 10 * MS_PER_MIN));
    var zawalEnd = (mk && Array.isArray(mk.istiwa) && Number.isFinite(mk.istiwa[1]))
      ? mk.istiwa[1]
      : (todayObj && Number.isFinite(todayObj.transit) ? todayObj.transit : dhuhr);
    var sunsetMakruhStart = (mk && Array.isArray(mk.sunset) && Number.isFinite(mk.sunset[0]))
      ? mk.sunset[0]
      : (todayObj && Number.isFinite(todayObj.sunset) ? (todayObj.sunset - 15 * MS_PER_MIN) : (maghrib - 15 * MS_PER_MIN));
    var sunsetMakruhEnd = (mk && Array.isArray(mk.sunset) && Number.isFinite(mk.sunset[1]))
      ? mk.sunset[1]
      : (todayObj && Number.isFinite(todayObj.sunset) ? todayObj.sunset : maghrib);

    var phase = 'ISHA';
    var makruh = null;

    if (nowMs < fajr) {
      phase = 'ISHA';
    } else if (nowMs < sunriseMakruhStart) {
      phase = 'FAJR';
    } else if (nowMs < sunriseMakruhEnd) {
      phase = 'SUNRISE_MAKRUH';
      makruh = {
        kind: 'sunrise',
        titleEn: 'Makruh: Sunrise',
        noteEn: 'Avoid Salah for 15 min after sunrise; Ishraq opens after.',
        titleUr: 'مکروہ وقت: طلوعِ آفتاب',
        noteUr: 'طلوعِ آفتاب کے 15 منٹ بعد تک نماز مکروہ ہے، اس کے بعد اشراق کا وقت ہے۔',
        endMs: sunriseMakruhEnd
      };
    } else if (nowMs < zawalStart) {
      phase = 'ISHRAQ_DUHA';
    } else if (nowMs < zawalEnd) {
      phase = 'ZAWAL_MAKRUH';
      makruh = {
        kind: 'zawal',
        titleEn: 'Makruh: Zawal',
        noteEn: isFriday ? "Wait for Jumu'ah." : 'Wait for Dhuhr.',
        titleUr: 'مکروہ وقت: زوالِ آفتاب',
        noteUr: isFriday ? 'زوال کا وقت ہے، نمازِ جمعہ تک انتظار کریں۔' : 'زوال کا وقت ہے، نمازِ ظہر تک انتظار کریں۔',
        endMs: Math.max(zawalEnd, dhuhr)
      };
    } else if (nowMs < dhuhr) {
      phase = 'ISHRAQ_DUHA';
    } else if (nowMs < asr) {
      phase = 'DHUHR';
    } else if (nowMs < sunsetMakruhStart) {
      phase = 'ASR';
    } else if (nowMs < sunsetMakruhEnd) {
      phase = 'SUNSET_MAKRUH';
      makruh = {
        kind: 'sunset',
        titleEn: 'Makruh: Sunset',
        noteEn: cfg.madhab === 'hanafi'
          ? "Avoid Nafl Salah; only today's unprayed Fard Asr is permitted."
          : 'Avoid Nafl Salah during the 15 min before sunset.',
        titleUr: 'مکروہ وقت: غروبِ آفتاب',
        noteUr: cfg.madhab === 'hanafi'
          ? 'غروب سے 15 منٹ پہلے نفل نماز مکروہ ہے (صرف آج کی فرض عصر ادا کی جا سکتی ہے)۔'
          : 'غروبِ آفتاب سے 15 منٹ پہلے نفل نماز مکروہ ہے۔',
        endMs: Math.max(sunsetMakruhEnd, maghrib)
      };
    } else if (nowMs < maghrib) {
      phase = 'ASR';
    } else if (nowMs < isha) {
      phase = 'MAGHRIB';
    } else {
      phase = 'ISHA';
    }

    var currentPrayer = null;
    var currentEndMs = null;
    var nextPrayer = null;

    // Handle extreme high-latitude post-midnight Isha from yesterday before today's Fajr
    if (ydayObj && Number.isFinite(ydayObj.isha) && nowMs < ydayObj.isha && nowMs < fajr) {
      currentPrayer = {
        key: 'maghrib',
        name: PRAYER_META.maghrib.en,
        nameEn: PRAYER_META.maghrib.en,
        nameUr: PRAYER_META.maghrib.ur,
        epochMs: ydayObj.maghrib,
        timeStr: formatTimeInTz(ydayObj.maghrib, cfg.tz, cfg.use24h, isUr),
        isFard: true
      };
      currentEndMs = ydayObj.isha;
      nextPrayer = {
        key: 'isha',
        name: PRAYER_META.isha.en,
        nameEn: PRAYER_META.isha.en,
        nameUr: PRAYER_META.isha.ur,
        epochMs: ydayObj.isha,
        timeStr: formatTimeInTz(ydayObj.isha, cfg.tz, cfg.use24h, isUr),
        isFard: true
      };
      phase = 'MAGHRIB';
    } else if (nowMs < fajr) {
      currentPrayer = {
        key: 'isha',
        name: PRAYER_META.isha.en,
        nameEn: PRAYER_META.isha.en,
        nameUr: PRAYER_META.isha.ur,
        epochMs: (ydayObj && Number.isFinite(ydayObj.isha)) ? ydayObj.isha : (isha - MS_PER_DAY),
        timeStr: byKey.isha.timeStr,
        isFard: true
      };
      currentEndMs = fajr;
      nextPrayer = byKey.fajr;
    } else if (nowMs < sunrise) {
      currentPrayer = byKey.fajr;
      currentEndMs = sunrise;
      nextPrayer = byKey.sunrise;
    } else if (nowMs < dhuhr) {
      currentPrayer = byKey.sunrise;
      currentEndMs = dhuhr;
      nextPrayer = byKey.dhuhr;
    } else if (nowMs < asr) {
      currentPrayer = byKey.dhuhr;
      currentEndMs = asr;
      nextPrayer = byKey.asr;
    } else if (nowMs < maghrib) {
      currentPrayer = byKey.asr;
      currentEndMs = maghrib;
      nextPrayer = byKey.maghrib;
    } else if (nowMs < isha) {
      currentPrayer = byKey.maghrib;
      currentEndMs = isha;
      nextPrayer = byKey.isha;
    } else {
      currentPrayer = byKey.isha;
      currentEndMs = tomFajr;
      nextPrayer = {
        key: 'fajr',
        name: PRAYER_META.fajr.en,
        nameEn: PRAYER_META.fajr.en,
        nameUr: PRAYER_META.fajr.ur,
        epochMs: tomFajr,
        timeStr: formatTimeInTz(tomFajr, cfg.tz, cfg.use24h, isUr),
        isFard: true
      };
    }

    var isFajrActive = Boolean(currentPrayer && currentPrayer.key === 'fajr' && nextPrayer && nextPrayer.key === 'sunrise');

    return {
      phase: phase,
      makruh: makruh,
      currentPrayer: currentPrayer,
      currentEndMs: currentEndMs,
      nextPrayer: nextPrayer,
      nextDeltaMs: Math.max(0, nextPrayer.epochMs - nowMs),
      isFajrActive: isFajrActive
    };
  }

  function finiteOrNull(v) {
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  }

  function buildWindows(days) {
    var td = days && days.today ? days.today : null;
    var yd = days && days.yesterday ? days.yesterday : null;
    if (!td) {
      return {
        fajr: null,
        sunrise: null,
        ishraq: null,
        duhaEnd: null,
        zawalStart: null,
        dhuhr: null,
        asr: null,
        sunsetMakruhStart: null,
        maghrib: null,
        isha: null,
        islamicMidnight: null,
        tahajjudStart: null,
        tomorrowFajr: null,
        ydayTahajjudStart: null
      };
    }
    var mk = td.makruh || null;
    var zawalStart = (mk && Array.isArray(mk.istiwa) && Number.isFinite(mk.istiwa[0]))
      ? mk.istiwa[0]
      : (Number.isFinite(td.transit)
          ? (td.transit - 5 * MS_PER_MIN)
          : (Number.isFinite(td.dhuhr) ? (td.dhuhr - 10 * MS_PER_MIN) : null));
    var sunsetMakruhStart = (mk && Array.isArray(mk.sunset) && Number.isFinite(mk.sunset[0]))
      ? mk.sunset[0]
      : (Number.isFinite(td.sunset)
          ? (td.sunset - 15 * MS_PER_MIN)
          : (Number.isFinite(td.maghrib) ? (td.maghrib - 15 * MS_PER_MIN) : null));
    var ishraq = finiteOrNull(td.ishraq);
    if (ishraq === null && td.ishraq === undefined && Number.isFinite(td.sunrise)) {
      ishraq = td.sunrise + 15 * MS_PER_MIN;
    }
    var duhaEnd = finiteOrNull(td.duhaEnd);
    if (duhaEnd === null && td.duhaEnd === undefined && Number.isFinite(zawalStart)) {
      duhaEnd = zawalStart - 5 * MS_PER_MIN;
    }
    return {
      fajr: finiteOrNull(td.fajr),
      sunrise: finiteOrNull(td.sunrise),
      ishraq: ishraq,
      duhaEnd: duhaEnd,
      zawalStart: zawalStart,
      dhuhr: finiteOrNull(td.dhuhr),
      asr: finiteOrNull(td.asr),
      sunsetMakruhStart: sunsetMakruhStart,
      maghrib: finiteOrNull(td.maghrib),
      isha: finiteOrNull(td.isha),
      islamicMidnight: finiteOrNull(td.islamicMidnight),
      tahajjudStart: finiteOrNull(td.tahajjudLastThird),
      tomorrowFajr: finiteOrNull(td.tomorrowFajr),
      ydayTahajjudStart: yd ? finiteOrNull(yd.tahajjudLastThird) : null
    };
  }

  function getWindowBucket(nowMs, w) {
    if (!w) return '';
    var yT = (w.ydayTahajjudStart !== null && w.fajr !== null && nowMs >= w.ydayTahajjudStart && nowMs < w.fajr) ? 1 : 0;
    var duha = (w.ishraq !== null && w.duhaEnd !== null && nowMs >= w.ishraq && nowMs < w.duhaEnd) ? 1 : 0;
    var mid = (w.islamicMidnight !== null && nowMs >= w.islamicMidnight) ? 1 : 0;
    var tah = (w.tahajjudStart !== null && nowMs >= w.tahajjudStart) ? 1 : 0;
    return '' + yT + duha + mid + tah;
  }

  function dispatchSnapshot(snap) {
    if (typeof document === 'undefined' || typeof document.dispatchEvent !== 'function') return;
    try {
      var ev;
      if (typeof CustomEvent === 'function') {
        ev = new CustomEvent('ae:namaz-snapshot', { detail: snap });
      } else {
        ev = document.createEvent('CustomEvent');
        ev.initCustomEvent('ae:namaz-snapshot', false, false, snap);
      }
      document.dispatchEvent(ev);
    } catch (_) {}
  }

  function buildSnapshot(now) {
    var dt = now instanceof Date ? now : new Date();
    var nowMs = dt.getTime();
    var cfg = readAppConfig();
    var theme = getActiveTheme();
    var isUr = isUrduLang();
    var civil = getCityCivilDate(dt, cfg.tz);
    var days = getCachedPrayerDays(dt, cfg, civil);
    var hasAstro = Boolean(days && days.today);
    var snapKey = civil.dateKey + '|' + cfg.sig + '|' + (isUr ? 'ur' : 'en') + '|astro:' + (hasAstro ? 1 : 0);

    var base = cachedSnapKey === snapKey ? cachedSnapBase : null;
    if (!base) {
      var bangaloreTz = (global.AE && global.AE.BANGALORE_TZ) || 'Asia/Kolkata';
      var bangaloreCivil = getCityCivilDate(dt, bangaloreTz);
      var aeHijri = null;
      if (global.AE && typeof global.AE.getHijriDate === 'function') {
        try { aeHijri = global.AE.getHijriDate(dt, { timeZone: bangaloreTz, offsetDays: cfg.hijriOffset }); } catch (_) {}
      } else if (global.AE && typeof global.AE.getCurrentHijriDate === 'function') {
        try { aeHijri = global.AE.getCurrentHijriDate('obj'); } catch (_) {}
      }
      var hijri = (aeHijri && aeHijri.year > 1300 && aeHijri.month >= 1 && aeHijri.month <= 12 && aeHijri.day >= 1)
        ? (function () {
            var hIdx = Math.max(0, Math.min(11, aeHijri.month - 1));
            var hDayUr = toUrduDigits(aeHijri.day);
            var hYearUr = toUrduDigits(aeHijri.year);
            return {
              day: aeHijri.day,
              month: aeHijri.month,
              year: aeHijri.year,
              en: aeHijri.en || (aeHijri.day + ' ' + HIJRI_MONTHS_EN[hIdx] + ' ' + aeHijri.year),
              enFull: aeHijri.day + ' ' + HIJRI_MONTHS_EN[hIdx],
              enShort: aeHijri.day + ' ' + HIJRI_MONTHS_SHORT_EN[hIdx],
              ur: aeHijri.ur || (hDayUr + ' ' + HIJRI_MONTHS_UR[hIdx] + ' ' + hYearUr),
              urFull: hDayUr + ' ' + HIJRI_MONTHS_UR[hIdx],
              urShort: hDayUr + ' ' + HIJRI_MONTHS_SHORT_UR[hIdx],
              yearStr: String(aeHijri.year),
              yearStrUr: hYearUr
            };
          })()
        : computeHijri(bangaloreCivil, cfg.hijriOffset);
      var qibla = computeQiblaInfo(cfg.lat, cfg.lon);

      var order = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
      var prayers = [];
      var byKey = Object.create(null);
      var tomorrowFajrMs = null;

      if (hasAstro) {
        for (var i = 0; i < order.length; i++) {
          var k = order[i];
          var ms = days.today[k];
          var meta = (k === 'dhuhr' && civil.isFriday) ? PRAYER_META.jumuah : PRAYER_META[k];
          var item = {
            key: k,
            name: isUr ? meta.ur : meta.en,
            nameEn: meta.en,
            nameUr: meta.ur,
            epochMs: ms,
            timeStr: formatTimeInTz(ms, cfg.tz, cfg.use24h, isUr),
            isFard: k !== 'sunrise'
          };
          prayers.push(item);
          byKey[k] = item;
        }
        tomorrowFajrMs = days.today.tomorrowFajr;
      } else {
        // Graceful fallback if astro engine is temporarily absent
        var baseMs = Date.UTC(civil.year, civil.month - 1, civil.day, 0, 0, 0);
        var fallbackHrs = { fajr: 5.25, sunrise: 6.5, dhuhr: 12.5, asr: 16.5, maghrib: 18.25, isha: 19.75 };
        for (var j = 0; j < order.length; j++) {
          var fk = order[j];
          var fms = baseMs + Math.round(fallbackHrs[fk] * 3600000);
          var fmeta = (fk === 'dhuhr' && civil.isFriday) ? PRAYER_META.jumuah : PRAYER_META[fk];
          var fitem = {
            key: fk,
            name: isUr ? fmeta.ur : fmeta.en,
            nameEn: fmeta.en,
            nameUr: fmeta.ur,
            epochMs: fms,
            timeStr: '--:--',
            isFard: fk !== 'sunrise'
          };
          prayers.push(fitem);
          byKey[fk] = fitem;
        }
        tomorrowFajrMs = byKey.fajr.epochMs + MS_PER_DAY;
      }

      base = {
        hijri: hijri,
        qibla: qibla,
        prayers: prayers,
        byKey: byKey,
        tomorrowFajrMs: tomorrowFajrMs,
        windows: buildWindows(days),
        hasAstro: hasAstro,
        timesSig: prayers.map(function (p) { return p.timeStr; }).join(',')
      };
      cachedSnapKey = snapKey;
      cachedSnapBase = base;
    }

    var solar = computeSolarState(
      nowMs,
      base.prayers,
      base.byKey,
      base.tomorrowFajrMs,
      days ? days.yesterday : null,
      civil.isFriday,
      cfg,
      days ? days.today : null,
      isUr
    );

    var featFlags = {
      city: isFeatVis('nw_city_picker'),
      qibla: isFeatVis('nw_qibla_btn') && isFeatVis('salat_qibla'),
      madhab: isFeatVis('nw_madhab_pill'),
      countdown: isFeatVis('nw_countdown_pill'),
      makruh: isFeatVis('nw_makruh_strip')
    };
    var featSig = [
      featFlags.city ? 1 : 0,
      featFlags.qibla ? 1 : 0,
      featFlags.madhab ? 1 : 0,
      featFlags.countdown ? 1 : 0,
      featFlags.makruh ? 1 : 0
    ].join('');

    var docSig = theme + '|' + (isUr ? 'ur' : 'en');
    var renderSig = [
      civil.dateKey,
      base.hijri.en,
      'astro:' + (base.hasAstro ? 1 : 0),
      base.timesSig,
      solar.phase,
      solar.currentPrayer ? solar.currentPrayer.key : '',
      solar.nextPrayer ? solar.nextPrayer.key : '',
      solar.makruh ? solar.makruh.kind : '',
      cfg.sig,
      docSig,
      'f:' + featSig
    ].join('||');

    return {
      cityName: cfg.cityName,
      lat: cfg.lat,
      lon: cfg.lon,
      tz: cfg.tz,
      calcMethod: cfg.calcMethod,
      madhab: cfg.madhab,
      timeFormat: cfg.timeFormat,
      dateKey: civil.dateKey,
      isFriday: Boolean(civil && civil.isFriday),
      hijri: base.hijri,
      qibla: base.qibla,
      prayers: base.prayers,
      tomorrowFajrMs: base.tomorrowFajrMs,
      windows: base.windows,
      solar: solar,
      featFlags: featFlags,
      theme: theme,
      lang: isUr ? 'ur' : 'en',
      isUr: isUr,
      renderSig: renderSig,
      updatedAtMs: nowMs
    };
  }

  // =========================================================================
  // RENDERING (ZERO-REBUILD 1-SECOND COUNTDOWN UPDATES)
  // =========================================================================

  function renderWidgetHtml(snap) {
    var isUr = snap.isUr;
    var solar = snap.solar;
    var nextP = solar.nextPrayer;
    var curP = solar.currentPrayer;
    var nextKey = nextP ? nextP.key : '';
    var curKey = curP ? curP.key : '';

    var madhabEn = snap.madhab === 'shafi' ? "Shafi'i" : 'Hanafi';
    var madhabUr = snap.madhab === 'shafi' ? 'شافعی' : 'حنفی';
    var madhabLabel = isUr ? madhabUr : madhabEn;
    var madhabTitle = isUr
      ? ('مسلک: ' + madhabUr)
      : ('Prayer school: ' + madhabEn);

    var cityTitle = isUr
      ? (snap.cityName + ' - شہر اور مسلک تبدیل کریں')
      : (snap.cityName + ' - change city and prayer school');

    var hijriFull = isUr ? snap.hijri.urFull : snap.hijri.enFull;
    var hijriShort = isUr ? (snap.hijri.urShort || snap.hijri.urFull) : snap.hijri.enShort;
    var hijriTitle = isUr ? snap.hijri.ur : snap.hijri.en;

    var ff = snap.featFlags || {
      city: isFeatVis('nw_city_picker'),
      qibla: isFeatVis('nw_qibla_btn') && isFeatVis('salat_qibla'),
      madhab: isFeatVis('nw_madhab_pill'),
      countdown: isFeatVis('nw_countdown_pill'),
      makruh: isFeatVis('nw_makruh_strip')
    };

    var qiblaHtml = '';
    if (ff.qibla && snap.qibla) {
      var qTitle = isUr
        ? ('قبلہ ' + toUrduDigits(snap.qibla.roundedDeg) + '° - قبلہ کمپاس کھولیں (' + snap.qibla.cardinal + ')')
        : ('Qibla ' + snap.qibla.roundedDeg + '° ' + snap.qibla.cardinal + ' - Open Qibla Compass');
      qiblaHtml =
        '<span class="aenw-meta-dot aenw-qibla-dot" aria-hidden="true">&middot;</span>' +
        '<button type="button" class="aenw-qibla-btn" data-aenw-action="qibla" dir="' + (isUr ? 'rtl' : 'ltr') + '"' + (isUr ? ' lang="ur"' : '') + ' title="' + esc(qTitle) + '" aria-label="' + esc(qTitle) + '">' +
          (isUr
            ? '<span class="aenw-qibla-lbl ae-ur" lang="ur" dir="rtl">قبلہ</span> <bdi dir="ltr">' + esc(toUrduDigits(snap.qibla.roundedDeg)) + '&deg;</bdi>'
            : '<bdi dir="ltr">Qibla ' + snap.qibla.roundedDeg + '&deg;</bdi> <span class="aenw-qibla-card" dir="ltr">' + esc(snap.qibla.cardinal) + '</span>') +
        '</button>';
    }

    var nextLabelEn = solar.isFajrActive ? 'Fajr Ends' : (nextP ? nextP.nameEn : 'Salah');
    var nextLabelUr = solar.isFajrActive ? 'اختتامِ فجر' : (nextP ? nextP.nameUr : 'نماز');
    var nextLabel = isUr ? nextLabelUr : nextLabelEn;
    var cdText = formatCountdown(solar.nextDeltaMs, isUr);
    var cdTitle = solar.isFajrActive
      ? (isUr
          ? ('اختتامِ فجر (طلوعِ آفتاب): ' + (nextP ? nextP.timeStr : ''))
          : ('Fajr ends (Sunrise) at ' + (nextP ? nextP.timeStr : '')))
      : (isUr
          ? (nextLabelUr + ' کا وقت: ' + (nextP ? nextP.timeStr : ''))
          : (nextLabelEn + ' at ' + (nextP ? nextP.timeStr : '')));

    var cdPillHtml = ff.countdown
      ? '<button type="button" class="aenw-cd-pill" data-aenw-action="timings" dir="' + (isUr ? 'rtl' : 'ltr') + '"' + (isUr ? ' lang="ur"' : '') + ' title="' + esc(cdTitle) + '">' +
          (isUr
            ? '<span class="aenw-cd-name ae-ur" lang="ur" dir="rtl">' + esc(nextLabel) + '</span> ' +
              '<bdi class="aenw-cd-val ae-ur" data-aenw-cd="1" dir="rtl">' + esc(cdText) + '</bdi> ' +
              '<span class="aenw-cd-in ae-ur" lang="ur" dir="rtl">باقی</span>'
            : '<span class="aenw-cd-name">' + esc(nextLabel) + '</span> ' +
              '<span class="aenw-cd-in">in</span> ' +
              '<bdi class="aenw-cd-val" data-aenw-cd="1" dir="ltr">' + esc(cdText) + '</bdi>') +
        '</button>'
      : '';

    var makruhHtml = '';
    if (ff.makruh && solar.makruh) {
      var mTitle = isUr ? solar.makruh.titleUr : solar.makruh.titleEn;
      var mNote = isUr ? solar.makruh.noteUr : solar.makruh.noteEn;
      makruhHtml =
        '<div class="aenw-makruh-strip" role="status" aria-live="polite"' + (isUr ? ' dir="rtl"' : '') + '>' +
          SVG_WARN +
          '<div class="aenw-makruh-txt">' +
            '<span class="aenw-makruh-title' + (isUr ? ' ae-ur' : '') + '"' + (isUr ? ' lang="ur" dir="rtl"' : '') + '>' + esc(mTitle) + '</span>' +
            '<span class="aenw-makruh-note' + (isUr ? ' ae-ur' : '') + '"' + (isUr ? ' lang="ur" dir="rtl"' : '') + '>' + esc(mNote) + '</span>' +
          '</div>' +
        '</div>';
    }

    var fardButtons = [];
    for (var i = 0; i < snap.prayers.length; i++) {
      var p = snap.prayers[i];
      if (!p.isFard) continue;
      var isNext = p.key === nextKey;
      var isCur = p.key === curKey && !isNext;
      var cls = 'aenw-p-cell' + (isNext ? ' is-next' : '') + (isCur ? ' is-current' : '');
      var lbl = isUr ? p.nameUr : p.nameEn;
      var statusNote = isNext
        ? (isUr ? ' (اگلی نماز)' : ' (Next)')
        : (isCur ? (isUr ? ' (موجودہ وقت)' : ' (Current)') : '');
      var btnTitle = lbl + ' ' + p.timeStr + statusNote;
      var stateAttr = isNext ? ' data-aenw-state="next"' : (isCur ? ' data-aenw-state="current" aria-current="time"' : '');
      fardButtons.push(
        '<div class="aenw-p-item" role="listitem">' +
          '<button type="button" class="' + cls + '" data-aenw-action="timings" data-aenw-prayer="' + esc(p.key) + '"' + stateAttr + ' dir="' + (isUr ? 'rtl' : 'ltr') + '"' + (isUr ? ' lang="ur"' : '') + ' title="' + esc(btnTitle) + '" aria-label="' + esc(btnTitle) + '">' +
            '<span class="aenw-p-name' + (isUr ? ' ae-ur' : '') + '"' + (isUr ? ' lang="ur" dir="rtl"' : '') + '>' + esc(lbl) + '</span> ' +
            '<bdi class="aenw-p-time" dir="' + (isUr ? 'rtl' : 'ltr') + '">' + esc(p.timeStr) + '</bdi>' +
          '</button>' +
        '</div>'
      );
    }

    var cardAria = isUr ? 'اوقاتِ نماز' : 'Prayer Times';

    var cityHtml = ff.city
      ? '<button type="button" class="aenw-city-btn" data-aenw-action="city" title="' + esc(cityTitle) + '" aria-label="' + esc(cityTitle) + '">' +
          SVG_PIN +
          '<span class="aenw-city-name" dir="ltr">' + esc(snap.cityName) + '</span>' +
        '</button>' +
        '<span class="aenw-meta-dot aenw-hijri-dot" aria-hidden="true">&middot;</span>'
      : '';

    var madhabHtml = ff.madhab
      ? '<button type="button" class="aenw-madhab-btn' + (isUr ? ' ae-ur' : '') + '" data-aenw-action="madhab"' + (isUr ? ' lang="ur" dir="rtl"' : '') + ' title="' + esc(madhabTitle) + '" aria-label="' + esc(madhabTitle) + '">' +
          esc(madhabLabel) +
        '</button>'
      : '';

    return (
      '<section class="aenw-card' + (isUr ? ' aenw-is-ur' : '') + '"' +
      ' data-aenw-theme="' + esc(snap.theme) + '"' +
      ' data-aenw-phase="' + esc(solar.phase) + '"' +
      ' dir="' + (isUr ? 'rtl' : 'ltr') + '"' +
      (isUr ? ' lang="ur"' : '') +
      ' aria-label="' + esc(cardAria) + '">' +
        '<div class="aenw-arabesque" aria-hidden="true"></div>' +
        '<div class="aenw-row1">' +
          '<div class="aenw-meta">' +
            cityHtml +
            '<span class="aenw-hijri' + (isUr ? ' ae-ur' : '') + '" dir="' + (isUr ? 'rtl' : 'ltr') + '"' + (isUr ? ' lang="ur"' : '') + ' title="' + esc(hijriTitle) + '">' +
              '<span class="aenw-hijri-full">' + esc(hijriFull) + '</span>' +
              '<span class="aenw-hijri-short">' + esc(hijriShort) + '</span>' +
              '<span class="aenw-hijri-yr">&nbsp;' + esc(isUr ? snap.hijri.yearStrUr : snap.hijri.yearStr) + '</span>' +
            '</span>' +
            qiblaHtml +
            madhabHtml +
          '</div>' +
          (cdPillHtml ? '<div class="aenw-row1-end">' + cdPillHtml + '</div>' : '') +
        '</div>' +
        makruhHtml +
        '<div class="aenw-prayer-strip" role="list" aria-label="' + esc(isUr ? 'پانچ فرض نمازوں کے اوقات' : 'Five Daily Prayer Times') + '">' +
          fardButtons.join('') +
        '</div>' +
      '</section>'
    );
  }

  function ensureLiveStatusNode() {
    if (!mountEl || typeof document === 'undefined') return null;
    if (cachedStatusNode && mountEl.contains(cachedStatusNode)) return cachedStatusNode;
    var node = mountEl.querySelector('[data-aenw-live]');
    if (!node) {
      node = document.createElement('div');
      node.setAttribute('data-aenw-live', '1');
      node.setAttribute('role', 'status');
      node.setAttribute('aria-live', 'polite');
      node.setAttribute('aria-atomic', 'true');
      node.className = 'aenw-sr-only';
      mountEl.appendChild(node);
    }
    cachedStatusNode = node;
    return node;
  }

  function renderIntoMount(snap) {
    if (!mountEl || typeof document === 'undefined' || !document.contains(mountEl)) return false;
    var focusSel = '';
    var active = document.activeElement;
    if (active && mountEl.contains(active)) {
      var act = active.getAttribute('data-aenw-action');
      var pr = active.getAttribute('data-aenw-prayer');
      if (pr) focusSel = '[data-aenw-prayer="' + pr + '"]';
      else if (act) focusSel = '[data-aenw-action="' + act + '"]';
    }

    mountEl.classList.add('aenw-root');
    var cardWrap = mountEl.querySelector('[data-aenw-card-wrap]');
    if (!cardWrap) {
      mountEl.innerHTML = '<div data-aenw-card-wrap="1"></div>';
      cardWrap = mountEl.querySelector('[data-aenw-card-wrap]');
    }
    cardWrap.innerHTML = renderWidgetHtml(snap);
    var liveNode = ensureLiveStatusNode();
    if (liveNode) {
      var phaseSig = snap.solar.phase + '|' + (snap.solar.makruh ? snap.solar.makruh.kind : '');
      if (lastAnnouncedPhase && lastAnnouncedPhase !== phaseSig) {
        var nextP = snap.solar.nextPrayer;
        var allowMakruh = !snap.featFlags || snap.featFlags.makruh;
        var msg = (allowMakruh && snap.solar.makruh)
          ? (snap.isUr ? snap.solar.makruh.titleUr : snap.solar.makruh.titleEn)
          : (nextP ? (snap.isUr ? ('اگلی نماز: ' + nextP.nameUr + ' ' + nextP.timeStr) : ('Next prayer: ' + nextP.nameEn + ' at ' + nextP.timeStr)) : '');
        liveNode.textContent = msg;
      }
      lastAnnouncedPhase = phaseSig;
    }

    lastRenderSig = snap.renderSig;
    lastWindowBucket = getWindowBucket(snap.updatedAtMs, snap.windows);
    cachedCdNode = mountEl.querySelector('[data-aenw-cd]');
    if (focusSel) {
      var toFocus = mountEl.querySelector(focusSel);
      if (toFocus && typeof toFocus.focus === 'function') {
        try { toFocus.focus({ preventScroll: true }); } catch (_) { try { toFocus.focus(); } catch (__) {} }
      }
    }
    dispatchSnapshot(snap);
    return true;
  }

  // =========================================================================
  // INTERACTION HANDLERS & 1-SECOND ZERO-REBUILD TICKER
  // =========================================================================

  function onMountClick(ev) {
    var target = ev.target && typeof ev.target.closest === 'function'
      ? ev.target.closest('[data-aenw-action]')
      : null;
    if (!target || !mountEl || !mountEl.contains(target)) return;

    var action = target.getAttribute('data-aenw-action');
    var ae = global.AE;
    if (!ae) return;

    if (action === 'city' || action === 'madhab') {
      if (action === 'city' && !isFeatVis('nw_city_picker')) return;
      if (action === 'madhab' && !isFeatVis('nw_madhab_pill')) return;
      var triggerSelector = '[data-aenw-action="' + action + '"]';
      if (typeof ae.openCitySchoolSheet === 'function') {
        ae.openCitySchoolSheet(function () {
          if (typeof ae.rerender === 'function') {
            try { ae.rerender(); } catch (_) {}
          }
          refresh();
          if (mountEl) {
            var restored = mountEl.querySelector(triggerSelector);
            if (restored && typeof restored.focus === 'function') {
              try { restored.focus({ preventScroll: true }); } catch (_) {}
            }
          }
        });
      }
    } else if (action === 'qibla') {
      if (!isFeatVis('nw_qibla_btn') || !isFeatVis('salat_qibla')) return;
      if (typeof ae.navigate === 'function') {
        ae.navigate('salat-qibla');
      }
    } else if (action === 'timings') {
      if (target.classList && target.classList.contains('aenw-cd-pill') && !isFeatVis('nw_countdown_pill')) return;
      if (typeof ae.navigate === 'function') {
        ae.navigate('salat-timings');
      }
    }
  }

  function tick() {
    if (!mountEl || typeof document === 'undefined') {
      stopTicker();
      return;
    }
    if (!document.contains(mountEl)) {
      stopTicker();
      return;
    }
    if (document.visibilityState === 'hidden') {
      stopTicker();
      return;
    }

    var snap = buildSnapshot(new Date());
    if (snap.renderSig !== lastRenderSig) {
      renderIntoMount(snap);
      return;
    }

    var windowBucket = getWindowBucket(snap.updatedAtMs, snap.windows);
    if (windowBucket !== lastWindowBucket) {
      lastWindowBucket = windowBucket;
      dispatchSnapshot(snap);
    }

    // Zero-DOM-rebuild in-place countdown text update
    if (!cachedCdNode || !mountEl.contains(cachedCdNode)) {
      cachedCdNode = mountEl.querySelector('[data-aenw-cd]');
    }
    if (cachedCdNode) {
      var nextText = formatCountdown(snap.solar.nextDeltaMs, snap.isUr);
      if (cachedCdNode.textContent !== nextText) {
        cachedCdNode.textContent = nextText;
      }
    }
  }

  function startTicker() {
    if (tickTimer !== null) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    tickTimer = setInterval(tick, 1000);
  }

  function stopTicker() {
    if (tickTimer !== null) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  }

  function onVisibilityChange() {
    if (typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') {
      stopTicker();
    } else if (mountEl && document.contains(mountEl)) {
      tick();
      startTicker();
    }
  }

  function onExternalStateChange() {
    if (!mountEl || typeof document === 'undefined' || !document.contains(mountEl)) return;
    refresh();
  }

  function attachGlobalListeners() {
    if (listenersAttached || typeof document === 'undefined') return;
    listenersAttached = true;

    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('ae:state-change', onExternalStateChange);
    document.addEventListener('ae:app-resume', onExternalStateChange);
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('ae:state-change', onExternalStateChange);
      global.addEventListener('ae-features-changed', onExternalStateChange);
    }

    if (typeof MutationObserver === 'function' && document.documentElement) {
      attrObserver = new MutationObserver(function () {
        if (!mountEl || !document.contains(mountEl)) return;
        refresh();
      });
      attrObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'data-lang', 'lang', 'dir', 'data-senior']
      });
    }
  }

  function detachGlobalListeners() {
    if (!listenersAttached || typeof document === 'undefined') return;
    listenersAttached = false;

    document.removeEventListener('visibilitychange', onVisibilityChange);
    document.removeEventListener('ae:state-change', onExternalStateChange);
    document.removeEventListener('ae:app-resume', onExternalStateChange);
    if (typeof global.removeEventListener === 'function') {
      global.removeEventListener('ae:state-change', onExternalStateChange);
      global.removeEventListener('ae-features-changed', onExternalStateChange);
    }

    if (attrObserver) {
      try { attrObserver.disconnect(); } catch (_) {}
      attrObserver = null;
    }
  }

  // =========================================================================
  // PUBLIC API: window.AENamazWidget
  // =========================================================================

  function mount(container) {
    var el = container;
    if (typeof el === 'string' && typeof document !== 'undefined') {
      el = document.querySelector(el);
    }
    if (!el || el.nodeType !== 1) return null;

    if (mountEl && mountEl !== el) {
      mountEl.removeEventListener('click', onMountClick);
    }
    if (mountEl !== el) {
      mountEl = el;
      mountEl.addEventListener('click', onMountClick);
    }

    lastRenderSig = '';
    cachedCdNode = null;
    var snap = buildSnapshot(new Date());
    renderIntoMount(snap);
    attachGlobalListeners();
    startTicker();
    return snap;
  }

  function refresh() {
    if (!mountEl || typeof document === 'undefined' || !document.contains(mountEl)) {
      stopTicker();
      return null;
    }
    // Force prayer day cache check against latest AE.state
    var snap = buildSnapshot(new Date());
    renderIntoMount(snap);
    if (document.visibilityState !== 'hidden') {
      startTicker();
    }
    return snap;
  }

  function unmount() {
    stopTicker();
    detachGlobalListeners();
    if (mountEl) {
      mountEl.removeEventListener('click', onMountClick);
      mountEl.innerHTML = '';
      mountEl.classList.remove('aenw-root');
      mountEl = null;
    }
    cachedCdNode = null;
    cachedStatusNode = null;
    lastAnnouncedPhase = '';
    lastWindowBucket = '';
    lastRenderSig = '';
    cachedDayKey = '';
    cachedDayObj = null;
    cachedYdayObj = null;
    cachedSnapKey = '';
    cachedSnapBase = null;
  }

  function getSnapshot() {
    return buildSnapshot(new Date());
  }

  global.AENamazWidget = {
    mount: mount,
    refresh: refresh,
    unmount: unmount,
    getSnapshot: getSnapshot
  };
})(typeof window !== 'undefined' ? window : globalThis);
