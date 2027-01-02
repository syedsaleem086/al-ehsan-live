/*!
 * Al-Ehsan Islamic Sanctuary - Core Application Engine
 * 100% Offline, Zero External Dependencies, Vanilla JS IIFE
 * Exposes window.AE, window.handleAndroidBack, window.handleAndroidVolumeDown
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'ae_state_v1';
  var VALID_THEMES = ['golden-glint', 'dark-luxury', 'classic-light'];
  var THEME_META = {
    'golden-glint': { hex: '#f8f4ea', isLight: true,  en: 'Golden Glint',  ur: 'سنہری جھلک',  dotBg: '#f8f4ea', dotRing: '#b68934' },
    'dark-luxury':  { hex: '#071012', isLight: false, en: 'Dark Luxury',   ur: 'شاہی تاریک',  dotBg: '#0c1a1d', dotRing: '#e5b863' },
    'classic-light':{ hex: '#f5f5f0', isLight: true,  en: 'Classic Light', ur: 'کلاسک روشن', dotBg: '#f5f5f0', dotRing: '#1b5e46' }
  };

  function cleanReciterName(name) {
    return String(name || '').replace(/\s*\(\d+\s*kbps\)/gi, '').trim();
  }

  var FALLBACK_RECITERS = [
    { id: 'Alafasy_128kbps', name: 'Mishary Rashid Alafasy', wbw: true },
    { id: 'Abdul_Basit_Murattal_192kbps', name: 'Abdul Basit Abdus Samad - Murattal', wbw: true },
    { id: 'Husary_128kbps', name: 'Mahmoud Khalil Al-Husary - Murattal', wbw: true },
    { id: 'Minshawy_Murattal_128kbps', name: 'Mohamed Siddiq Al-Minshawi - Murattal', wbw: false },
    { id: 'Abdurrahmaan_As-Sudais_192kbps', name: 'Abdurrahmaan As-Sudais', wbw: false },
    { id: 'Saood_ash-Shuraym_128kbps', name: 'Saood Ash-Shuraym', wbw: true },
    { id: 'Ghamadi_40kbps', name: 'Saad Al-Ghamdi', wbw: false }
  ];
  var RECITER_GROUPS = (Array.isArray(global.EVERYAYAH_RECITER_GROUPS) && global.EVERYAYAH_RECITER_GROUPS.length)
    ? global.EVERYAYAH_RECITER_GROUPS.map(function (grp) {
        return {
          group: grp.group,
          items: (grp.items || []).map(function (r) {
            return Object.assign({}, r, { name: cleanReciterName(r.name) });
          })
        };
      })
    : [{ group: 'Featured Reciters', items: FALLBACK_RECITERS }];
  var RECITERS = (Array.isArray(global.EVERYAYAH_RECITERS) && global.EVERYAYAH_RECITERS.length)
    ? global.EVERYAYAH_RECITERS.map(function (r) {
        return Object.assign({}, r, { name: cleanReciterName(r.name) });
      })
    : FALLBACK_RECITERS;
  var URDU_AUDIO_RECITERS = (Array.isArray(global.AE_URDU_AUDIO_RECITERS) && global.AE_URDU_AUDIO_RECITERS.length)
    ? global.AE_URDU_AUDIO_RECITERS.map(function (u) {
        return Object.assign({}, u, { name: cleanReciterName(u.name) });
      })
    : [
        { id: 'translations/urdu_shamshad_ali_khan_46kbps', name: 'Shamshad Ali Khan (Urdu Translation)', ur: 'شمشاد علی خان (اردو ترجمہ)' },
        { id: 'translations/urdu_farhat_hashmi', name: 'Dr. Farhat Hashmi (Lafzi Urdu)', ur: 'ڈاکٹر فرحت ہاشمی (لفظی ترجمہ)' }
      ];
  var DEFAULT_URDU_RECITER = 'translations/urdu_shamshad_ali_khan_46kbps';

  var PRAYER_NAMES = {
    fajr:    { en: 'Fajr',    ur: 'فجر' },
    sunrise: { en: 'Sunrise', ur: 'طلوعِ آفتاب' },
    dhuhr:   { en: 'Dhuhr',   ur: 'ظہر' },
    asr:     { en: 'Asr',     ur: 'عصر' },
    maghrib: { en: 'Maghrib', ur: 'مغرب' },
    isha:    { en: 'Isha',    ur: 'عشاء' }
  };

  var HIJRI_MONTHS_EN = [
    'Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani',
    'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Shaban',
    'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah'
  ];
  var HIJRI_MONTHS_UR = [
    'محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی',
    'جمادی الاولیٰ', 'جمادی الثانیہ', 'رجب', 'شعبان',
    'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ'
  ];
  var BANGALORE_TZ = 'Asia/Kolkata';
  var BANGALORE_HIJRI_OFFSET = -1; // Bangalore / India Ruet-e-Hilal relative to Umm al-Qura

  var FONT_WEIGHT_STROKES = {
    regular: '0em',
    medium: '0.015em',
    semibold: '0.026em',
    bold: '0.038em'
  };

  function sanitizeFontWeight(fw) {
    return (typeof fw === 'string' && Object.prototype.hasOwnProperty.call(FONT_WEIGHT_STROKES, fw))
      ? fw
      : 'regular';
  }

  function resolveDefaultCity() {
    try {
      if (global.MQCities && typeof global.MQCities.fromDeviceTimezone === 'function') {
        var autoC = global.MQCities.fromDeviceTimezone();
        if (autoC && typeof autoC.lat === 'number' && isFinite(autoC.lat) && typeof autoC.lon === 'number' && isFinite(autoC.lon)) {
          return {
            key: autoC.key || String(autoC.name || 'local').toLowerCase().replace(/\s+/g, '-'),
            name: autoC.name || 'Local City',
            lat: autoC.lat,
            lon: autoC.lon,
            tz: autoC.tz || (Intl && Intl.DateTimeFormat ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC') || 'UTC'
          };
        }
      }
    } catch (_) {}
    return { key: 'bengaluru', name: 'Bengaluru', lat: 12.9716, lon: 77.5946, tz: BANGALORE_TZ };
  }

  function getDefaultState() {
    var defCity = resolveDefaultCity();
    return {
      theme: 'golden-glint',
      lang: 'en',
      seniorMode: false,
      railCollapsed: true,
      homeViewMode: 'folder',
      homeQuickAccess: ['mamulat_muraqaba', 'hundi', 'mamulat_report', 'inbox'],
      home: {
        sadaqaClickedDate: ''
      },
      mashaikhAccess: false,
      mashaikhPasscode: '',
      hideMamulat: false,
      mamulatLabel: '',
      wuduGate: 'off',
      cityKey: defCity.key,
      cityName: defCity.name,
      cityLat: defCity.lat,
      cityLon: defCity.lon,
      cityTz: defCity.tz,
      calcMethod: 'karachi',
      madhab: 'hanafi',
      timeFormat: '12h',
      prayerOffsets: { fajr: 0, dhuhr: 0, asr: 1, maghrib: 4, isha: 1 },
      prayerBells: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
      reminders: true,
      quran: {
        mode: 'mushaf15',
        trans: 'both',
        wbwEn: true,
        wbwUr: true,
        wbwTr: true,
        fontSize: 32,
        fontWeight: 'regular',
        reciter: 'Alafasy_128kbps',
        reciterName: 'Mishary Rashid Alafasy',
        urduAudio: false,
        urduReciter: DEFAULT_URDU_RECITER,
        speed: 1.0,
        autoScrollSpeed: 1,
        tajweed: false,
        tajweedCb: false,
        romanUrdu: false,
        lastSurah: 67,
        lastAyah: 1,
        lastPage: 562,
        favSurahs: [36, 56, 67],
        bookmarks: [],
        notes: {},
        khatmPagesRead: 0,
        hifzBlur: false,
        hifzBlurMode: 'first-word'
      },
      reading: {
        preset: 'clean',
        prevPreset: 'clean',
        showEn: null,
        showUr: null,
        showTr: false,
        showRomanUr: false,
        notesMode: 'collapsed',
        urduScale: 'comfortable',
        haptics: true,
        beadSound: true,
        autoAdvance: false
      },
      mamulat: {
        restPause: false,
        privatePin: '',
        locked: false,
        todayDone: {
          muraqaba: false,
          tasbiyat: false,
          tilawat: false,
          wuquf: false,
          rabt: false
        },
        todayDate: '',
        history: {},
        reflections: [],
        muraqabaMin: 15,
        muraqabaLatifa: 'qalb',
        muraqabaSabaqMins: null,
        muraqabaVoiceAlarm: true,
        muraqabaSessions: 0,
        muraqabaLog: [],
        muraqabaPlan: null,
        wuqufIntervalMin: 60,
        awradTargets: { istighfar: 100, durood: 100, kalima: 100 },
        tilawatGoal: { tier: 'quarter', paras: 0.25 },
        tilawatLog: {},
        wuqufLog: {},
        rabtaHistory: [],
        wazaifDailyLog: {}
      },
      zikr: {
        presetId: 'fatimah',
        stepIdx: 0,
        count: 0,
        totalToday: 0,
        target: 33,
        haptics: true,
        volKey: true,
        autoAdvance: true,
        azkarDone: {},
        azkarDate: '',
        morningDone: false,
        eveningDone: false,
        salatTasbihRakaats: { date: '', r: [false, false, false, false] },
        customWazifas: []
      },
      duas: {
        bookmarks: [],
        counts: {},
        countsDate: ''
      },
      qaza: {
        fajr: 0,
        dhuhr: 0,
        asr: 0,
        maghrib: 0,
        isha: 0,
        witr: 0,
        totalInitial: 0,
        loggedDays: 0,
        femaleExemptionDays: 0,
        fasts: {
          remaining: 0,
          totalInitial: 0,
          completed: 0,
          manualCompleted: 0,
          missedYears: 0,
          daysPerRamadan: 30,
          extraDays: 0,
          femaleExemptYears: 0,
          femaleExemptDaysPerYr: 0,
          history: []
        }
      },
      zakaat: {
        currency: 'INR',
        nisabBasis: 'silver',
        goldRatePerGram: 0,
        silverRatePerGram: 0,
        hawlDay: 1,
        hawlMonth: 9,
        cycles: []
      },
      hijri: {
        fastedDays: []
      },
      masjids: [
        {
          id: 'm1',
          name: 'Local Jamia Masjid',
          area: 'City Center',
          jumuah: '1:15 PM',
          women: true,
          wudu: true
        }
      ],
      masaail: {
        bookmarks: []
      },
      qaida: {
        lastTakhti: 1,
        completed: [],
        quizBest: 0
      },
      bayanaat: {
        history: [],
        watchLater: [],
        liked: [],
        queue: [],
        progress: {},
        autoplay: true,
        notifyEnabled: false,
        unreadIds: [],
        liveItems: [],
        seenFeedIds: [],
        lastNotifiedId: '',
        speed: 1
      },
      profile: {
        name: '',
        goalMode: 'para',
        paraGoal: 1,
        dailyAyahGoal: 20,
        ayahsReadToday: 0,
        pagesReadToday: 0,
        ayahsReadDate: '',
        goalNotifiedDate: ''
      }
    };
  }

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function deepMerge(target, src) {
    if (!isPlainObject(src)) return target;
    var keys = Object.keys(src);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      var val = src[k];
      if (val === undefined) continue;
      if (isPlainObject(target[k]) && isPlainObject(val)) {
        deepMerge(target[k], val);
      } else {
        target[k] = val;
      }
    }
    return target;
  }

  function getLocalStorageSafe() {
    try {
      return global.localStorage || null;
    } catch (_) {
      return null;
    }
  }

  function safeStorageGet(key) {
    try {
      var ls = getLocalStorageSafe();
      return ls ? ls.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function isQuotaError(err) {
    if (!err) return false;
    var name = err.name || '';
    var code = err.code;
    return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22 || code === 1014;
  }

  function pruneNonEssentialStorageCache() {
    var pruned = false;
    var ls = getLocalStorageSafe();
    if (!ls) return false;
    var cacheKeys = ['ae_recent_searches_v1', 'ae_search_cache_v1', 'ae_bayanaat_cache_v1'];
    for (var i = 0; i < cacheKeys.length; i++) {
      try {
        if (ls.getItem(cacheKeys[i]) !== null) {
          ls.removeItem(cacheKeys[i]);
          pruned = true;
        }
      } catch (_) {}
    }
    return pruned;
  }

  function safeStorageSet(key, val) {
    var ls = getLocalStorageSafe();
    if (!ls) return false;
    try {
      ls.setItem(key, val);
      return true;
    } catch (err) {
      if (isQuotaError(err)) {
        if (pruneNonEssentialStorageCache()) {
          try {
            ls.setItem(key, val);
            return true;
          } catch (_) {}
        }
        try {
          if (typeof AE !== 'undefined' && AE && typeof AE.toast === 'function') {
            AE.toast(AE.t('Device storage is full. Please free space or export a backup.', 'ڈیوائس اسٹوریج بھر گیا ہے۔ براہِ کرم جگہ خالی کریں یا بیک اپ محفوظ کریں۔'));
          }
        } catch (_) {}
      }
      return false;
    }
  }

  function constantTimeEq(a, b) {
    var sa = String(a || '');
    var sb = String(b || '');
    var len = Math.max(sa.length, sb.length);
    var diff = sa.length ^ sb.length;
    for (var i = 0; i < len; i++) {
      diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
    }
    return diff === 0;
  }

  function sha256Hex(str) {
    if (!global.crypto || !global.crypto.subtle || typeof TextEncoder !== 'function') {
      return Promise.reject(new Error('WebCrypto unavailable'));
    }
    return global.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
      var arr = new Uint8Array(buf);
      var hex = '';
      for (var i = 0; i < arr.length; i++) hex += arr[i].toString(16).padStart(2, '0');
      return hex;
    });
  }

  function todayIso() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function sanitizeTheme(th) {
    return VALID_THEMES.indexOf(th) !== -1 ? th : 'golden-glint';
  }

  function loadInitialState() {
    var base = getDefaultState();
    var raw = safeStorageGet(STORAGE_KEY);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (isPlainObject(parsed)) {
          deepMerge(base, parsed);
        }
      } catch (_) {}
    }
    base.theme = sanitizeTheme(base.theme);
    base.lang = base.lang === 'ur' ? 'ur' : 'en';
    base.seniorMode = Boolean(base.seniorMode);
    if (['off', 'on-start', 'before-quran', 'every-reopen'].indexOf(base.wuduGate) === -1) {
      base.wuduGate = 'off';
    }
    if (!isPlainObject(base.quran)) {
      base.quran = getDefaultState().quran;
    }
    if (!isPlainObject(base.reading)) {
      base.reading = getDefaultState().reading;
    }
    if (base.quran.mode === 'verse') {
      base.quran.mode = 'normal';
    } else if (['normal', 'mushaf15', 'wbw'].indexOf(base.quran.mode) === -1) {
      base.quran.mode = 'mushaf15';
    }
    base.quran.urduAudio = Boolean(base.quran.urduAudio);
    if (!URDU_AUDIO_RECITERS.some(function (u) { return u.id === base.quran.urduReciter; })) {
      base.quran.urduReciter = DEFAULT_URDU_RECITER;
    }
    base.quran.fontWeight = sanitizeFontWeight(base.quran.fontWeight);
    if (!Array.isArray(base.masjids) || base.masjids.length === 0) {
      base.masjids = getDefaultState().masjids;
    }
    return base;
  }

  // =========================================================================
  // MULTI-TONE EDITORIAL PILLAR & GEOMETRIC LINE-ART SVG ICON PACK (48+ ICONS)
  // =========================================================================
  function svgWrap(inner, size) {
    var s = size || 28;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  }

  function svgPillar(inner) {
    return '<svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  }

  var ICONS = {
    quran: svgPillar(
      '<path d="M5.5 8.5C9 7.2 13 7.6 16 9.8C19 7.6 23 7.2 26.5 8.5V23.5C23 22.3 19 22.6 16 24.8C13 22.6 9 22.3 5.5 23.5V8.5Z" fill="currentColor" fill-opacity="0.14"/>' +
      '<path d="M16 9.8V24.8"/>' +
      '<path d="M9.5 13H13M19 13H22.5M9.5 17H13M19 17H22.5" stroke="var(--accent)" stroke-width="1.5"/>' +
      '<path d="M16 4.2L17.4 6.2L16 8.2L14.6 6.2Z" fill="var(--accent)" stroke="var(--accent)" stroke-width="0.8"/>'
    ),
    mamulat: svgPillar(
      '<circle cx="16" cy="16" r="10.8" fill="currentColor" fill-opacity="0.10"/>' +
      '<path d="M16 5.2L18.8 13.2L26.8 16L18.8 18.8L16 26.8L13.2 18.8L5.2 16L13.2 13.2Z" fill="var(--accent)" fill-opacity="0.22" stroke="var(--accent)"/>' +
      '<circle cx="16" cy="16" r="2.6" fill="currentColor" stroke="none"/>'
    ),
    zikr: svgPillar(
      '<circle cx="16" cy="13.5" r="8.4" fill="currentColor" fill-opacity="0.10" stroke-dasharray="1.8 3.6"/>' +
      '<circle cx="16" cy="5.1" r="1.8" fill="var(--accent)" stroke="var(--accent)"/>' +
      '<circle cx="24.4" cy="13.5" r="1.6" fill="currentColor"/>' +
      '<circle cx="7.6" cy="13.5" r="1.6" fill="currentColor"/>' +
      '<circle cx="22" cy="7.6" r="1.4" fill="var(--accent)" stroke="none"/>' +
      '<circle cx="10" cy="7.6" r="1.4" fill="var(--accent)" stroke="none"/>' +
      '<path d="M16 21.8V27.4M13.2 25L16 27.6L18.8 25" stroke="var(--accent)"/>'
    ),
    duas: svgPillar(
      '<path d="M16 25.5V14.2C16 12 14 10.9 12 12.3L7 16.5C5.9 17.4 5.7 19.1 6.6 20.2L11 25.5H16Z" fill="currentColor" fill-opacity="0.15"/>' +
      '<path d="M16 25.5V14.2C16 12 18 10.9 20 12.3L25 16.5C26.1 17.4 26.3 19.1 25.4 20.2L21 25.5H16Z" fill="currentColor" fill-opacity="0.15"/>' +
      '<path d="M16 4.8V8.5M11.2 6.5L13 9.2M20.8 6.5L19 9.2" stroke="var(--accent)" stroke-width="1.8"/>' +
      '<circle cx="16" cy="10.8" r="1.3" fill="var(--accent)" stroke="none"/>'
    ),
    salat: svgPillar(
      '<path d="M5.5 26.2H26.5"/>' +
      '<path d="M8.5 26.2V16.2C8.5 11.6 12.2 8.8 16 6C19.8 8.8 23.5 11.6 23.5 16.2V26.2Z" fill="currentColor" fill-opacity="0.14"/>' +
      '<path d="M13 26.2V19.6C13 17.9 14.3 16.6 16 16.6C17.7 16.6 19 17.9 19 19.6V26.2" fill="var(--accent)" fill-opacity="0.24" stroke="var(--accent)"/>' +
      '<path d="M16 3.5V6" stroke="var(--accent)"/>' +
      '<circle cx="16" cy="11.8" r="1.5" fill="var(--accent)" stroke="none"/>'
    ),
    masaail: svgPillar(
      '<path d="M16 6V25.5M10 25.5H22" stroke="var(--accent)" stroke-width="1.8"/>' +
      '<path d="M6.8 10.6H25.2"/>' +
      '<path d="M6.8 10.6L4.2 17.6H9.4L6.8 10.6Z" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M25.2 10.6L22.6 17.6H27.8L25.2 10.6Z" fill="currentColor" fill-opacity="0.18"/>' +
      '<circle cx="16" cy="6" r="1.7" fill="var(--accent)" stroke="none"/>'
    ),
    bayanaat: svgPillar(
      '<rect x="4.5" y="7" width="23" height="18" rx="4.5" fill="currentColor" fill-opacity="0.12"/>' +
      '<path d="M13.6 12.2L20.4 16L13.6 19.8V12.2Z" fill="var(--accent)" stroke="var(--accent)" stroke-linejoin="round"/>' +
      '<path d="M9.5 4.6C11.4 3.4 20.6 3.4 22.5 4.6" stroke="var(--accent)" stroke-opacity="0.7"/>'
    ),
    announcements: svgPillar(
      '<path d="M6.5 13.5H11.5L22.5 7.5V23.5L11.5 17.5H6.5C5.4 17.5 4.5 16.6 4.5 15.5C4.5 14.4 5.4 13.5 6.5 13.5Z" fill="currentColor" fill-opacity="0.14"/>' +
      '<path d="M10.5 17.5L12.2 24.2H15.2L13.8 18.8" stroke="var(--accent)"/>' +
      '<path d="M25.2 12.2C26.7 13.4 26.7 17.6 25.2 18.8" stroke="var(--accent)" stroke-width="1.8"/>'
    ),
    hundi: svgPillar(
      '<path d="M11.5 8.5H20.5L19.6 11.4C22.8 12.6 24.8 15.6 24.8 19.4V23.2C24.8 25.2 23.2 26.8 21.2 26.8H10.8C8.8 26.8 7.2 25.2 7.2 23.2V19.4C7.2 15.6 9.2 12.6 12.4 11.4L11.5 8.5Z" fill="currentColor" fill-opacity="0.15"/>' +
      '<circle cx="16" cy="5.2" r="2.1" fill="var(--accent)" stroke="var(--accent)"/>' +
      '<path d="M13.4 18.4H18.6M16 15.8V21" stroke="var(--accent)" stroke-width="1.8"/>'
    ),
    majlis: svgPillar(
      '<path d="M16 4.8C10.8 4.8 6.8 8.7 6.8 13.7C6.8 19.6 16 27.2 16 27.2C16 27.2 25.2 19.6 25.2 13.7C25.2 8.7 21.2 4.8 16 4.8Z" fill="currentColor" fill-opacity="0.14"/>' +
      '<path d="M11.8 16.5V13.4C11.8 11.4 13.7 10 16 8.8C18.3 10 20.2 11.4 20.2 13.4V16.5H11.8Z" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)"/>' +
      '<circle cx="16" cy="13.8" r="1.2" fill="var(--accent)" stroke="none"/>'
    ),
    books: svgPillar(
      '<path d="M6.5 7.5C6.5 6.1 7.6 5 9 5H22.5C23.9 5 25 6.1 25 7.5V23.5H9C7.6 23.5 6.5 24.6 6.5 26V7.5Z" fill="currentColor" fill-opacity="0.14"/>' +
      '<path d="M6.5 25C6.5 23.6 7.6 22.5 9 22.5H25V26.5H9C7.6 26.5 6.5 25.8 6.5 25Z" fill="var(--accent)" fill-opacity="0.22" stroke="var(--accent)"/>' +
      '<path d="M11 10.2H20.5M11 14.2H18.5" stroke="var(--accent)" stroke-width="1.8"/>'
    ),
    services: svgWrap('<circle cx="14" cy="14" r="9"/><path d="M5.5 14H22.5M14 5C16.6 7.5 18 10.6 18 14C18 17.4 16.6 20.5 14 23C11.4 20.5 10 17.4 10 14C10 10.6 11.4 7.5 14 5Z"/>'),
    receipt: svgWrap('<path d="M7 4.5H21V23.5L18.5 21.8L16.2 23.5L14 21.8L11.8 23.5L9.5 21.8L7 23.5V4.5Z"/><path d="M10.5 10H17.5M10.5 14H17.5M10.5 18H14.5"/>'),
    diary: svgWrap('<rect x="6" y="4.5" width="16" height="19" rx="2.4"/><path d="M9.5 4.5V23.5M12.5 10H18.5M12.5 14H18.5M12.5 18H16"/>'),
    folderView: svgWrap('<rect x="4.5" y="5" width="8" height="8" rx="1.8"/><rect x="15.5" y="5" width="8" height="8" rx="1.8"/><rect x="4.5" y="15.5" width="8" height="8" rx="1.8"/><rect x="15.5" y="15.5" width="8" height="8" rx="1.8"/>', 16),
    listView: svgWrap('<path d="M9.5 8H22.5M9.5 14H22.5M9.5 20H22.5"/><circle cx="5.8" cy="8" r="1.2" fill="currentColor" stroke="none"/><circle cx="5.8" cy="14" r="1.2" fill="currentColor" stroke="none"/><circle cx="5.8" cy="20" r="1.2" fill="currentColor" stroke="none"/>', 16),
    inbox: svgWrap('<rect x="4.5" y="6.5" width="19" height="15" rx="2.5"/><path d="M5.5 8.5L14 14.8L22.5 8.5"/>'),
    star8: svgWrap('<rect x="6" y="6" width="16" height="16" rx="1.4"/><rect x="6" y="6" width="16" height="16" rx="1.4" transform="rotate(45 14 14)"/><circle cx="14" cy="14" r="2.2"/>'),
    surahs: svgWrap('<path d="M6 7H22M6 12H22M6 17H18M6 22H14"/><circle cx="21" cy="19.5" r="2.5"/>'),
    paras: svgWrap('<rect x="5.5" y="5.5" width="7.2" height="7.2" rx="1.4"/><rect x="15.3" y="5.5" width="7.2" height="7.2" rx="1.4"/><rect x="5.5" y="15.3" width="7.2" height="7.2" rx="1.4"/><rect x="15.3" y="15.3" width="7.2" height="7.2" rx="1.4"/>'),
    mushaf: svgWrap('<rect x="5" y="4.5" width="18" height="19" rx="2"/><rect x="8" y="7.5" width="12" height="13" rx="1"/><path d="M10.5 11H17.5M10.5 14H17.5M10.5 17H15"/>'),
    bookmarks: svgWrap('<path d="M8 5.5H20V23L14 18.8L8 23V5.5Z"/><path d="M11 10.5H17"/>'),
    tafsir: svgWrap('<path d="M5.5 6.5H16.5C18 6.5 19.5 7.7 19.5 9.2V21.5H8.5C7 21.5 5.5 20.3 5.5 18.8V6.5Z"/><path d="M9 11H16M9 14.5H14.5"/><circle cx="19.5" cy="18.5" r="3.2"/><path d="M21.8 20.8L24 23"/>'),
    qaida: svgWrap('<rect x="5" y="5" width="18" height="18" rx="2.5"/><path d="M14 9V17.5"/><path d="M10.5 12.5C11.5 11 12.5 10.5 14 10.5"/><circle cx="17.5" cy="12" r="1"/><path d="M10 19H18"/>'),
    muraqaba: svgWrap('<circle cx="14" cy="14" r="9"/><circle cx="14" cy="14" r="5"/><circle cx="14" cy="14" r="1.5"/>'),
    tasbiyat: svgWrap('<circle cx="14" cy="14" r="8.5" stroke-dasharray="2 3.2"/><path d="M14 10V14L17 16"/>'),
    tilawat: svgWrap('<path d="M5 8.5C7.8 7.4 11.2 7.6 14 9.5C16.8 7.6 20.2 7.4 23 8.5V20.5C20.2 19.5 16.8 19.8 14 21.5C11.2 19.8 7.8 19.5 5 20.5V8.5Z"/><path d="M14 9.5V21.5"/><path d="M11 5.5C12.5 4.3 15.5 4.3 17 5.5"/>'),
    wuquf: svgWrap('<path d="M14 22.5C14 22.5 6 17.5 6 11.8C6 8.8 8.3 6.5 11 6.5C12.5 6.5 13.5 7.3 14 8.3C14.5 7.3 15.5 6.5 17 6.5C19.7 6.5 22 8.8 22 11.8C22 17.5 14 22.5 14 22.5Z"/><circle cx="14" cy="13.5" r="2"/>'),
    rabt: svgWrap('<circle cx="9.5" cy="14" r="4.5"/><circle cx="18.5" cy="14" r="4.5"/>'),
    report: svgWrap('<rect x="6" y="4.5" width="16" height="19" rx="2"/><path d="M10 10H18M10 14H18M10 18H14.5"/><path d="M16.5 18L18 19.5L21 16.5"/>'),
    tasbeeh: svgWrap('<circle cx="14" cy="14" r="9"/><path d="M14 8.5V14L18 14"/><circle cx="14" cy="14" r="1.4"/>'),
    adaab: svgWrap('<path d="M14 5L19.5 9V16C19.5 19.5 16.8 22 14 23.2C11.2 22 8.5 19.5 8.5 16V9L14 5Z"/><path d="M11.5 14.2L13.3 16L17 12"/>'),
    morning: svgWrap('<path d="M4.5 19.5H23.5"/><path d="M8.5 19.5C8.5 16.4 11 14 14 14C17 14 19.5 16.4 19.5 19.5"/><path d="M14 7V10.5M7.5 11L9.5 13M20.5 11L18.5 13"/>'),
    evening: svgWrap('<path d="M19.5 16.5C18.4 17 17.2 17.3 15.9 17.3C11.8 17.3 8.5 14 8.5 9.9C8.5 8.2 9.1 6.7 10 5.5C6.9 6.6 4.8 9.6 4.8 13.1C4.8 17.6 8.5 21.3 13 21.3C16.1 21.3 18.8 19.4 20 16.7Z"/><path d="M19 7V10M17.5 8.5H20.5"/>'),
    wazaif: svgWrap('<path d="M14 4.5L16.5 10.5L23 11.2L18 15.5L19.5 22L14 18.5L8.5 22L10 15.5L5 11.2L11.5 10.5Z"/>'),
    misc: svgWrap('<circle cx="8" cy="14" r="2"/><circle cx="14" cy="14" r="2"/><circle cx="20" cy="14" r="2"/>'),
    daily: svgWrap('<circle cx="14" cy="14" r="5.2"/><path d="M14 4.5V6.5M14 21.5V23.5M4.5 14H6.5M21.5 14H23.5M7.3 7.3L8.8 8.8M19.2 19.2L20.7 20.7M20.7 7.3L19.2 8.8M8.8 19.2L7.3 20.7"/>'),
    worship: svgWrap('<path d="M4.5 23H23.5"/><path d="M8.5 14.5C8.5 10.6 11 8.2 14 7C17 8.2 19.5 10.6 19.5 14.5"/><path d="M14 4.2C13 5 13 6.2 14 7C15 6.2 15 5 14 4.2Z"/><path d="M5.5 23V14L6.8 12.2L8.1 14V23"/><path d="M19.9 23V14L21.2 12.2L22.5 14V23"/><path d="M8.1 14.5H19.9V23H8.1Z"/><path d="M11.8 23V19.2C11.8 17.9 12.8 17 14 17C15.2 17 16.2 17.9 16.2 19.2V23"/>'),
    travel: svgWrap('<path d="M5 17.5L23 10.5L19.5 16.5L14 15.5L10.5 20L10 16.5L5 17.5Z"/><path d="M6 22.5H22"/>'),
    social: svgWrap('<circle cx="10.5" cy="10.5" r="3"/><circle cx="18.5" cy="11.5" r="2.4"/><path d="M5 21C5 17.8 7.5 16 10.5 16C13.5 16 16 17.8 16 21"/><path d="M16.5 16.3C19 16.5 22 17.8 22.5 21"/>'),
    protection: svgWrap('<path d="M14 4.5L21.5 7.8V14.2C21.5 18.8 18.2 22 14 23.5C9.8 22 6.5 18.8 6.5 14.2V7.8L14 4.5Z"/><path d="M10.5 14.5L13 17L18 11.5"/>'),
    timings: svgWrap('<circle cx="14" cy="14.5" r="8.5"/><path d="M14 10V14.5L17.5 16.5"/><path d="M10.5 4H17.5"/>'),
    inflight: svgWrap('<path d="M14 5L16.5 12.5L23 14.5V17L16.5 15.8L15.8 21L18 22.5V24L14 22.8L10 24V22.5L12.2 21L11.5 15.8L5 17V14.5L11.5 12.5L14 5Z"/>'),
    qibla: svgWrap('<circle cx="14" cy="14" r="9.5"/><path d="M17.5 10.5L15.2 15.2L10.5 17.5L12.8 12.8L17.5 10.5Z"/><circle cx="14" cy="14" r="1.2"/>'),
    masjid: svgWrap('<path d="M4.5 22.5H23.5"/><path d="M7.5 22.5V14.5C7.5 11.2 10.6 9 14 6.5C17.4 9 20.5 11.2 20.5 14.5V22.5"/><path d="M5 12V22.5M23 12V22.5M12 22.5V18C12 16.8 12.9 16 14 16C15.1 16 16 16.8 16 18V22.5"/>'),
    hijri: svgWrap('<rect x="5" y="6.5" width="18" height="16.5" rx="2"/><path d="M5 11.5H23M9.5 4.5V8M18.5 4.5V8"/><path d="M15.8 14.5C14.3 14.7 13.2 15.9 13.2 17.4C13.2 18.9 14.4 20 15.9 20C14.1 20.4 11.8 19.3 11.5 17.3C11.2 15.4 13.4 13.8 15.8 14.5Z"/>'),
    qaza: svgWrap('<path d="M6.5 14C6.5 9.8 9.9 6.5 14 6.5C18.1 6.5 21.5 9.8 21.5 14C21.5 18.2 18.1 21.5 14 21.5C11.6 21.5 9.5 20.4 8.2 18.6"/><path d="M6.5 9V14H11.5"/><path d="M14 10.5V14.5L16.8 16"/>'),
    aqaaid: svgWrap('<path d="M14 5L21 9.5V18.5L14 23L7 18.5V9.5L14 5Z"/><circle cx="14" cy="14" r="3"/>'),
    taharat: svgWrap('<path d="M14 5C14 5 7.5 12.4 7.5 16.8C7.5 20.4 10.4 23 14 23C17.6 23 20.5 20.4 20.5 16.8C20.5 12.4 14 5 14 5Z"/><path d="M11.2 17.5C11.5 19 12.7 20 14.2 20"/>'),
    tijarat: svgWrap('<rect x="5" y="8" width="18" height="14" rx="2"/><path d="M9.5 8V6.5C9.5 5.4 10.4 4.5 11.5 4.5H16.5C17.6 4.5 18.5 5.4 18.5 6.5V8"/><path d="M5 13.5H23M12.5 13.5V16H15.5V13.5"/>'),
    fasting: svgWrap('<path d="M18.5 17.5C17.4 18 16.2 18.3 14.9 18.3C10.9 18.3 7.7 15.1 7.7 11.1C7.7 9.4 8.3 7.8 9.2 6.5C6.2 7.6 4.2 10.5 4.2 13.9C4.2 18.3 7.8 21.8 12.2 21.8C15.1 21.8 17.6 20.1 18.8 17.6Z"/><path d="M19.5 8.5L20.5 10.8L23 11.1L21.1 12.7L21.6 15L19.5 13.8L17.4 15L17.9 12.7L16 11.1L18.5 10.8Z"/>'),
    settings: svgWrap('<circle cx="14" cy="14" r="3.2"/><path d="M14 5.5V7.5M14 20.5V22.5M5.5 14H7.5M20.5 14H22.5M8 8L9.5 9.5M18.5 18.5L20 20M20 8L18.5 9.5M9.5 18.5L8 20"/><circle cx="14" cy="14" r="6.8" stroke-dasharray="3 2.8"/>'),
    search: svgWrap('<circle cx="12.5" cy="12.5" r="6.5"/><path d="M17.3 17.3L22.5 22.5"/>'),
    help: svgWrap('<circle cx="14" cy="14" r="9.5"/><path d="M11.5 11.2C11.5 9.6 12.7 8.5 14.2 8.5C15.7 8.5 16.8 9.5 16.8 10.9C16.8 12.4 15.4 13 14.2 13.8C13.9 14 13.8 14.5 13.8 15.2"/><circle cx="14" cy="18.5" r="0.8" fill="currentColor"/>'),
    flag: svgWrap('<path d="M7.5 5V23"/><path d="M7.5 6.5H19.5L17.2 11L19.5 15.5H7.5"/>'),
    offline: svgWrap('<path d="M7.5 19H20C21.9 19 23.5 17.5 23.5 15.6C23.5 13.9 22.2 12.5 20.6 12.3C20.1 9.2 17.5 6.8 14.2 6.8C11.1 6.8 8.5 9 7.9 12C6 12.3 4.5 13.9 4.5 15.8C4.5 17.6 5.9 19 7.5 19Z"/><path d="M11.2 15L13.2 17L17.2 12.8"/>'),
    admin: svgWrap('<path d="M14 4.2L21.5 7.4V13.8C21.5 18.6 18.2 22.1 14 23.6C9.8 22.1 6.5 18.6 6.5 13.8V7.4L14 4.2Z" fill="currentColor" fill-opacity="0.14"/><path d="M10.4 14.2L12.9 16.7L18 11.4" stroke="var(--accent)" stroke-width="1.9"/>'),
    profile: svgWrap('<circle cx="14" cy="10" r="4"/><path d="M6.5 22.5C6.5 18.5 9.8 16 14 16C18.2 16 21.5 18.5 21.5 22.5"/>'),
    info: svgWrap('<circle cx="14" cy="14" r="9.5"/><path d="M14 13V19"/><circle cx="14" cy="9.5" r="0.8" fill="currentColor"/>'),
    lock: svgWrap('<rect x="6.5" y="12.5" width="15" height="10.5" rx="2"/><path d="M9.5 12.5V9.5C9.5 7 11.5 5 14 5C16.5 5 18.5 7 18.5 9.5V12.5"/><circle cx="14" cy="17.5" r="1.2"/>'),
    play: svgWrap('<path d="M9 7L21 14L9 21V7Z" fill="currentColor" stroke="none"/>', 16),
    chevron: svgWrap('<path d="M11 8L17 14L11 20"/>', 20),
    gps: svgWrap('<circle cx="14" cy="14" r="4.5"/><path d="M14 4.5V8M14 20V23.5M4.5 14H8M20 14H23.5"/>', 20),
    copy: svgWrap('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M6.5 16.5V7.5C6.5 6.4 7.4 5.5 8.5 5.5H17.5"/>', 18),
    check: svgWrap('<path d="M6.5 14.5L11.5 19.5L21.5 9"/>', 18),
    exportIcon: svgWrap('<path d="M14 5V16M9.5 9.5L14 5L18.5 9.5"/><path d="M6 17.5V21H22V17.5"/>', 20),
    importIcon: svgWrap('<path d="M14 16V5M9.5 11.5L14 16L18.5 11.5"/><path d="M6 17.5V21H22V17.5"/>', 20),
    mic: svgWrap('<rect x="10.5" y="4.5" width="7" height="11.5" rx="3.5"/><path d="M7.5 13.5C7.5 17.1 10.4 20 14 20C17.6 20 20.5 17.1 20.5 13.5"/><path d="M14 20V23.5M10.5 23.5H17.5"/>', 20)
  };

  // =========================================================================
  // INTERNAL REGISTRIES & RUNTIME STATE
  // =========================================================================
  var views = Object.create(null);
  var productSheets = Object.create(null);
  var loadedScripts = Object.create(null);
  var loadedScriptsDone = Object.create(null);
  var routeLoadGen = 0;
  var resolveAllModulesReady = null;
  var allModulesReadyPromise = new Promise(function (resolve) {
    resolveAllModulesReady = resolve;
  });
  var tafsirCache = Object.create(null);
  var tafsirUrduCache = Object.create(null);
  var searchIndexPromise = null;
  var audioEl = null;
  var toastTimer = null;
  var homeRefreshTimer = null;
  var reminderTimer = null;
  var lastRemindedKey = '';
  var activeViewCleanup = null;
  var activeBackHandler = null;
  var wuduCallback = null;

  // Unified Web / PWA History Controller (active only on http(s) without AndroidBridge)
  var isWebHistoryEnabled = Boolean(
    !global.AndroidBridge &&
    global.location &&
    String(global.location.protocol || '').indexOf('http') === 0 &&
    global.history &&
    typeof global.history.pushState === 'function' &&
    typeof global.history.replaceState === 'function'
  );
  var histSid = 'ae_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  var histIdx = 0;
  var pendingSilentPop = 0;
  var silentPopTimer = null;
  var queuedPopSteps = 0;
  var popFlushScheduled = false;
  var inPopState = false;
  var popStateBound = false;

  var AE = {
    VERSION: '1.2.0',
    RELEASE_DATE: '2027-01-02',
    BUILD: 3,
    STORAGE_KEY: STORAGE_KEY,
    VALID_THEMES: VALID_THEMES,
    THEME_META: THEME_META,
    RECITERS: RECITERS,
    RECITER_GROUPS: RECITER_GROUPS,
    URDU_AUDIO_RECITERS: URDU_AUDIO_RECITERS,
    icons: ICONS,
    state: loadInitialState(),
    navStack: [],
    session: {
      purityMode: 'full',
      wuduCleared: false,
      activeTitle: 'Al-Ehsan',
      activeProduct: null,
      showSearch: true,
      booted: false
    },
    audioState: {
      playing: false,
      url: '',
      label: ''
    }
  };

  // =========================================================================
  // STATE PERSISTENCE, GEOMETRY HELPERS & DAILY ROLLOVER
  // =========================================================================
  AE.todayIso = todayIso;

  AE.haversineKm = function (lat1, lon1, lat2, lon2) {
    var a1 = Number(lat1);
    var o1 = Number(lon1);
    var a2 = Number(lat2);
    var o2 = Number(lon2);
    if (!Number.isFinite(a1) || !Number.isFinite(o1) || !Number.isFinite(a2) || !Number.isFinite(o2)) {
      return Infinity;
    }
    var R = 6371;
    var dLat = (a2 - a1) * Math.PI / 180;
    var dLon = (o2 - o1) * Math.PI / 180;
    var s1 = Math.sin(dLat / 2);
    var s2 = Math.sin(dLon / 2);
    var h = s1 * s1 + Math.cos(a1 * Math.PI / 180) * Math.cos(a2 * Math.PI / 180) * s2 * s2;
    return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  };

  AE.resetLocalState = function () {
    AE.state = getDefaultState();
    ensureFamilyState();
    AE.state.mamulat.todayDate = todayIso();
    AE.state.zikr.azkarDate = todayIso();
    AE.state.duas.countsDate = todayIso();
    AE.state.profile.ayahsReadDate = todayIso();
  };

  AE.save = function () {
    AE.state.theme = sanitizeTheme(AE.state.theme);
    if (AE.Family && typeof AE.Family.syncActiveSnapshot === 'function') {
      try { AE.Family.syncActiveSnapshot(); } catch (_) {}
    }
    var json = JSON.stringify(AE.state);
    safeStorageSet(STORAGE_KEY, json);
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.saveNativeKv === 'function') {
        global.AndroidBridge.saveNativeKv(STORAGE_KEY, json);
      }
    } catch (_) {}
  };
  AE.saveState = AE.save;

  // =========================================================================
  // SINGLE-PROFILE MIGRATION (V1 -> V2) & COMPATIBILITY SHIM
  // =========================================================================
  var FAMILY_RELATIONS = [
    { id: 'self',     en: 'Primary Saaliq (Self)', ur: 'بنیادی سالک (خود)' },
    { id: 'wife',     en: 'Wife / Ahliya',         ur: 'اہلیہ (زوجہ)' },
    { id: 'daughter', en: 'Daughter',              ur: 'بیٹی' },
    { id: 'mother',   en: 'Mother',                ur: 'والدہ' },
    { id: 'sister',   en: 'Sister',                ur: 'بہن' },
    { id: 'son',      en: 'Son',                   ur: 'بیٹا' },
    { id: 'father',   en: 'Father',                ur: 'والد' },
    { id: 'other',    en: 'Family Member',         ur: 'خاندان کا فرد' }
  ];

  function cloneJsonSafe(obj) {
    try { return JSON.parse(JSON.stringify(obj)); } catch (_) { return {}; }
  }

  function scrubPinsFromTree(obj) {
    if (!obj || typeof obj !== 'object') return;
    if (obj.mamulat && typeof obj.mamulat === 'object') {
      delete obj.mamulat.privatePin;
      obj.mamulat.locked = false;
    }
    if (obj.qaza && typeof obj.qaza === 'object') {
      delete obj.qaza.pin;
    }
    if (typeof obj.pin === 'string') {
      delete obj.pin;
    }
    if (obj.data && typeof obj.data === 'object') {
      scrubPinsFromTree(obj.data);
    }
    if (obj.family && Array.isArray(obj.family.members)) {
      for (var fi = 0; fi < obj.family.members.length; fi++) {
        scrubPinsFromTree(obj.family.members[fi]);
      }
    }
    if (obj.deprecatedFamilyArchive && Array.isArray(obj.deprecatedFamilyArchive.members)) {
      for (var ai = 0; ai < obj.deprecatedFamilyArchive.members.length; ai++) {
        scrubPinsFromTree(obj.deprecatedFamilyArchive.members[ai]);
      }
    }
  }

  function ensureFamilyState() {
    var rawName = (AE.state.profile && typeof AE.state.profile.name === 'string') ? AE.state.profile.name.trim() : '';
    var initName = (rawName && rawName !== 'Seeker of Ihsan') ? rawName : '';
    if (!AE.state.family || typeof AE.state.family !== 'object' || !Array.isArray(AE.state.family.members) || !AE.state.family.members.length) {
      AE.state.family = {
        activeId: 'self',
        members: [
          {
            id: 'self',
            name: initName,
            relation: 'self',
            pin: '',
            createdAt: new Date().toISOString(),
            data: {
              mamulat: cloneJsonSafe(AE.state.mamulat || getDefaultState().mamulat),
              profile: cloneJsonSafe(AE.state.profile || getDefaultState().profile),
              qaza: cloneJsonSafe(AE.state.qaza || getDefaultState().qaza)
            }
          }
        ]
      };
    } else {
      AE.state.family.activeId = 'self';
      if (AE.state.family.members[0]) {
        AE.state.family.members[0].id = 'self';
        AE.state.family.members[0].relation = 'self';
        if (initName) AE.state.family.members[0].name = initName;
      }
    }
    return AE.state.family;
  }

  function migrateStateV1ToV2(skipSave) {
    var migrated = false;
    var fam = AE.state && AE.state.family;
    if (fam && typeof fam === 'object' && Array.isArray(fam.members) && fam.members.length > 1) {
      var activeId = fam.activeId || 'self';
      if (activeId !== 'self') {
        for (var i = 0; i < fam.members.length; i++) {
          var actM = fam.members[i];
          if (actM && actM.id === activeId) {
            actM.data = {
              mamulat: cloneJsonSafe(AE.state.mamulat || getDefaultState().mamulat),
              profile: cloneJsonSafe(AE.state.profile || getDefaultState().profile),
              qaza: cloneJsonSafe(AE.state.qaza || getDefaultState().qaza)
            };
            break;
          }
        }
      }
      var selfMember = null;
      var extras = [];
      for (var j = 0; j < fam.members.length; j++) {
        var mem = fam.members[j];
        if (!mem || typeof mem !== 'object') continue;
        if (!selfMember && mem.id === 'self') {
          selfMember = mem;
        } else {
          var archivedCopy = cloneJsonSafe(mem);
          scrubPinsFromTree(archivedCopy);
          extras.push(archivedCopy);
        }
      }
      if (!selfMember && fam.members[0]) {
        selfMember = fam.members[0];
      }
      if (activeId !== 'self' && selfMember && selfMember.data && typeof selfMember.data === 'object') {
        var def = getDefaultState();
        AE.state.mamulat = deepMerge(cloneJsonSafe(def.mamulat), cloneJsonSafe(selfMember.data.mamulat || {}));
        AE.state.profile = deepMerge(cloneJsonSafe(def.profile), cloneJsonSafe(selfMember.data.profile || {}));
        AE.state.qaza = deepMerge(cloneJsonSafe(def.qaza), cloneJsonSafe(selfMember.data.qaza || {}));
      }
      if (extras.length) {
        var existingArch = (AE.state.deprecatedFamilyArchive && Array.isArray(AE.state.deprecatedFamilyArchive.members))
          ? AE.state.deprecatedFamilyArchive.members
          : [];
        AE.state.deprecatedFamilyArchive = {
          migratedAt: new Date().toISOString(),
          members: existingArch.concat(extras)
        };
      }
      AE.state.family = {
        activeId: 'self',
        members: [
          {
            id: 'self',
            name: (AE.state.profile && AE.state.profile.name) || (selfMember && selfMember.name) || '',
            relation: 'self',
            pin: '',
            createdAt: (selfMember && selfMember.createdAt) || new Date().toISOString(),
            data: {
              mamulat: cloneJsonSafe(AE.state.mamulat || getDefaultState().mamulat),
              profile: cloneJsonSafe(AE.state.profile || getDefaultState().profile),
              qaza: cloneJsonSafe(AE.state.qaza || getDefaultState().qaza)
            }
          }
        ]
      };
      migrated = true;
    }

    // Ensure v2 state containers exist
    var defV2 = getDefaultState();
    if (AE.state.homeViewMode !== 'folder' && AE.state.homeViewMode !== 'list') {
      AE.state.homeViewMode = 'folder';
    }
    if (!Array.isArray(AE.state.homeQuickAccess) || !AE.state.homeQuickAccess.length) {
      AE.state.homeQuickAccess = defV2.homeQuickAccess.slice();
    } else if (AE.state.homeQuickAccess.length > 6) {
      AE.state.homeQuickAccess = AE.state.homeQuickAccess.slice(0, 6);
    }
    if (!isPlainObject(AE.state.home)) AE.state.home = cloneJsonSafe(defV2.home);
    if (!isPlainObject(AE.state.zakaat)) AE.state.zakaat = cloneJsonSafe(defV2.zakaat);
    if (!isPlainObject(AE.state.qaza)) AE.state.qaza = cloneJsonSafe(defV2.qaza);
    if (!isPlainObject(AE.state.qaza.fasts)) AE.state.qaza.fasts = cloneJsonSafe(defV2.qaza.fasts);
    if (!isPlainObject(AE.state.mamulat)) AE.state.mamulat = cloneJsonSafe(defV2.mamulat);
    if (!isPlainObject(AE.state.mamulat.awradTargets)) AE.state.mamulat.awradTargets = cloneJsonSafe(defV2.mamulat.awradTargets);
    if (!isPlainObject(AE.state.mamulat.tilawatGoal)) AE.state.mamulat.tilawatGoal = cloneJsonSafe(defV2.mamulat.tilawatGoal);
    if (!isPlainObject(AE.state.mamulat.tilawatLog)) AE.state.mamulat.tilawatLog = {};
    if (!isPlainObject(AE.state.mamulat.wuqufLog)) AE.state.mamulat.wuqufLog = {};
    if (!Array.isArray(AE.state.mamulat.rabtaHistory)) AE.state.mamulat.rabtaHistory = [];
    if (!isPlainObject(AE.state.mamulat.wazaifDailyLog)) AE.state.mamulat.wazaifDailyLog = {};
    if (AE.state.mamulat.todayDone && Object.prototype.hasOwnProperty.call(AE.state.mamulat.todayDone, 'report')) {
      delete AE.state.mamulat.todayDone.report;
    }
    if (!isPlainObject(AE.state.zikr)) AE.state.zikr = cloneJsonSafe(defV2.zikr);
    if (typeof AE.state.zikr.morningDone !== 'boolean') AE.state.zikr.morningDone = false;
    if (typeof AE.state.zikr.eveningDone !== 'boolean') AE.state.zikr.eveningDone = false;
    if (!isPlainObject(AE.state.zikr.salatTasbihRakaats) || !Array.isArray(AE.state.zikr.salatTasbihRakaats.r)) {
      AE.state.zikr.salatTasbihRakaats = cloneJsonSafe(defV2.zikr.salatTasbihRakaats);
    }

    ensureFamilyState();
    if (migrated && !skipSave) {
      AE.save();
    }
    return migrated;
  }

  AE.Family = {
    RELATIONS: FAMILY_RELATIONS,
    MAX_MEMBERS: 1,
    ensure: ensureFamilyState,
    getRelationLabel: function (relId) {
      for (var i = 0; i < FAMILY_RELATIONS.length; i++) {
        if (FAMILY_RELATIONS[i].id === relId) return AE.t(FAMILY_RELATIONS[i].en, FAMILY_RELATIONS[i].ur);
      }
      return AE.t('Primary Saaliq (Self)', 'بنیادی سالک (خود)');
    },
    listMembers: function () {
      var nm = (AE.state.profile && AE.state.profile.name && AE.state.profile.name !== 'Seeker of Ihsan')
        ? AE.state.profile.name
        : AE.t('Primary Saaliq', 'بنیادی سالک');
      var sabaq = (AE.state.mamulat && AE.state.mamulat.muraqabaLatifa) || 'qalb';
      return [{
        id: 'self',
        name: nm,
        relation: 'self',
        pin: '',
        sabaq: sabaq,
        isActive: true
      }];
    },
    getPrimaryMember: function () {
      return AE.Family.listMembers()[0];
    },
    getActiveMember: function () {
      return AE.Family.listMembers()[0];
    },
    syncActiveSnapshot: function () {
      var fam = ensureFamilyState();
      if (fam && fam.members && fam.members[0]) {
        var pn = (AE.state.profile && typeof AE.state.profile.name === 'string') ? AE.state.profile.name.trim() : '';
        if (pn && pn !== 'Seeker of Ihsan') fam.members[0].name = pn;
        fam.members[0].data = {
          mamulat: cloneJsonSafe(AE.state.mamulat || getDefaultState().mamulat),
          profile: cloneJsonSafe(AE.state.profile || getDefaultState().profile),
          qaza: cloneJsonSafe(AE.state.qaza || getDefaultState().qaza)
        };
      }
    },
    addMember: function () {
      return { ok: false, error: AE.t('Each Saalik uses their own individual Al-Ehsan account.', 'ہر سالک اپنا الگ الاحسان اکاؤنٹ استعمال کرتا ہے۔') };
    },
    removeMember: function () {
      return false;
    },
    switchTo: function (memberId) {
      return !memberId || memberId === 'self';
    },
    openQuickSwitchSheet: function () {
      AE.toast(AE.t('Single Saalik account mode is active.', 'انفرادی سالک اکاؤنٹ موڈ فعال ہے۔'));
    }
  };
  migrateStateV1ToV2(false);

  AE.checkDailyRollover = function () {
    var today = todayIso();
    var changed = false;

    if (!AE.state.mamulat) AE.state.mamulat = getDefaultState().mamulat;
    if (!isPlainObject(AE.state.mamulat.awradTargets)) AE.state.mamulat.awradTargets = { istighfar: 100, durood: 100, kalima: 100 };
    if (!isPlainObject(AE.state.mamulat.tilawatGoal)) AE.state.mamulat.tilawatGoal = { tier: 'quarter', paras: 0.25 };
    if (!isPlainObject(AE.state.mamulat.tilawatLog)) AE.state.mamulat.tilawatLog = {};
    if (!isPlainObject(AE.state.mamulat.wuqufLog)) AE.state.mamulat.wuqufLog = {};
    if (!Array.isArray(AE.state.mamulat.rabtaHistory)) AE.state.mamulat.rabtaHistory = [];
    if (!isPlainObject(AE.state.mamulat.wazaifDailyLog)) AE.state.mamulat.wazaifDailyLog = {};
    if (AE.state.mamulat.todayDate !== today) {
      var oldDate = AE.state.mamulat.todayDate;
      if (oldDate) {
        var doneMap = AE.state.mamulat.todayDone || {};
        if (!AE.state.mamulat.history || typeof AE.state.mamulat.history !== 'object') {
          AE.state.mamulat.history = {};
        }
        AE.state.mamulat.history[oldDate] = {
          muraqaba: Boolean(doneMap.muraqaba),
          tasbiyat: Boolean(doneMap.tasbiyat),
          tilawat: Boolean(doneMap.tilawat),
          wuquf: Boolean(doneMap.wuquf),
          rabt: Boolean(doneMap.rabt)
        };
        AE.state.mamulat.todayDone = {
          muraqaba: false,
          tasbiyat: false,
          tilawat: false,
          wuquf: false,
          rabt: false
        };
        AE.state.mamulat.awradChecks = { istighfar: false, durood: false, kalima: false, ikhlas: false };
        AE.state.mamulat.tilawatSurahs = {};
      }
      AE.state.mamulat.todayDate = today;
      changed = true;
    }

    if (!AE.state.zikr) AE.state.zikr = getDefaultState().zikr;
    if (AE.state.zikr.azkarDate !== today) {
      if (AE.state.zikr.azkarDate) {
        AE.state.zikr.azkarDone = {};
        AE.state.zikr.totalToday = 0;
        AE.state.zikr.morningDone = false;
        AE.state.zikr.eveningDone = false;
      }
      AE.state.zikr.azkarDate = today;
      changed = true;
    }
    if (!isPlainObject(AE.state.zikr.salatTasbihRakaats) || !Array.isArray(AE.state.zikr.salatTasbihRakaats.r)) {
      AE.state.zikr.salatTasbihRakaats = { date: today, r: [false, false, false, false] };
      changed = true;
    } else if (AE.state.zikr.salatTasbihRakaats.date && AE.state.zikr.salatTasbihRakaats.date !== today) {
      AE.state.zikr.salatTasbihRakaats = { date: today, r: [false, false, false, false] };
      changed = true;
    }

    if (!AE.state.duas) AE.state.duas = getDefaultState().duas;
    if (AE.state.duas.countsDate !== today) {
      if (AE.state.duas.countsDate) {
        AE.state.duas.counts = {};
      }
      AE.state.duas.countsDate = today;
      changed = true;
    }

    if (!AE.state.profile) AE.state.profile = getDefaultState().profile;
    if (AE.state.profile.ayahsReadDate !== today) {
      if (AE.state.profile.ayahsReadDate) {
        AE.state.profile.ayahsReadToday = 0;
        AE.state.profile.pagesReadToday = 0;
      }
      AE.state.profile.ayahsReadDate = today;
      changed = true;
    }

    if (!isPlainObject(AE.state.home)) { AE.state.home = { sadaqaClickedDate: '' }; changed = true; }
    if (!isPlainObject(AE.state.zakaat)) { AE.state.zakaat = getDefaultState().zakaat; changed = true; }
    if (!isPlainObject(AE.state.qaza)) { AE.state.qaza = getDefaultState().qaza; changed = true; }
    if (!isPlainObject(AE.state.qaza.fasts)) { AE.state.qaza.fasts = getDefaultState().qaza.fasts; changed = true; }

    if (changed) AE.save();
  };

  var TOTAL_QURAN_AYAHS = 6236;
  var AVERAGE_AYAHS_PER_PARA = TOTAL_QURAN_AYAHS / 30;
  var PAGES_PER_PARA = 20;

  function sanitizeParaGoal(val) {
    var p = Number(val);
    if (!isFinite(p) || p < 0.125 || p > 10) return null;
    return Math.round(p * 1000) / 1000;
  }

  AE.formatParaValue = function (paraVal, isUrFlag) {
    var p = Number(paraVal) || 0;
    var ur = typeof isUrFlag === 'boolean' ? isUrFlag : AE.isUr();
    var eq = function (a, b) { return Math.abs(a - b) < 0.005; };
    if (eq(p, 0.125)) return ur ? '⅛ پارہ' : '1/8 Para';
    if (eq(p, 0.25)) return ur ? 'پاؤ پارہ (¼)' : '1/4 Para';
    if (eq(p, 0.5)) return ur ? 'آدھا پارہ (½)' : '1/2 Para';
    if (eq(p, 0.75)) return ur ? 'پون پارہ (¾)' : '3/4 Para';
    if (eq(p, 1)) return ur ? '۱ پارہ' : '1 Para';
    if (eq(p, 1.5)) return ur ? 'ڈیڑھ پارہ' : '1.5 Paras';
    if (eq(p, 2)) return ur ? '۲ پارے' : '2 Paras';
    var num = Number(p.toFixed(2));
    return ur ? (num + ' پارہ') : (num + (num === 1 ? ' Para' : ' Paras'));
  };

  AE.formatParaProgressNum = function (val) {
    var v = Math.max(0, Number(val) || 0);
    if (v < 0.005) return '0';
    if (Math.abs(v - Math.round(v)) < 0.005) return String(Math.round(v));
    return v >= 1 ? v.toFixed(2).replace(/0$/, '') : v.toFixed(2);
  };

  AE.getReadingGoalStats = function () {
    AE.checkDailyRollover();
    var prof = AE.state.profile || {};
    var goalMode = prof.goalMode === 'ayahs' ? 'ayahs' : 'para';
    var paraGoal = sanitizeParaGoal(prof.paraGoal) || 1;
    var dailyGoal = Math.max(1, Math.min(1000, Math.round(Number(prof.dailyAyahGoal) || 20)));
    var todayAyahs = Math.max(0, Number(prof.ayahsReadToday) || 0);
    var todayPages = Math.max(0, Number(prof.pagesReadToday) || 0);
    var todayJuz = Math.min(30, Math.max(todayPages / PAGES_PER_PARA, todayAyahs / AVERAGE_AYAHS_PER_PARA));
    var isPara = goalMode === 'para';
    var todayPct = isPara
      ? Math.min(100, Math.round((todayJuz / paraGoal) * 100))
      : Math.min(100, Math.round((todayAyahs / dailyGoal) * 100));
    var goalMet = isPara ? ((todayJuz + 1e-6) >= paraGoal) : (todayAyahs >= dailyGoal);
    var khatmPagesRead = Math.min(610, Math.max(0, Number((AE.state.quran && AE.state.quran.khatmPagesRead) || 0)));
    var remPages = Math.max(0, 610 - khatmPagesRead);
    var khatmDaysFull = isPara ? Math.max(1, Math.ceil(30 / paraGoal)) : Math.max(1, Math.ceil(TOTAL_QURAN_AYAHS / dailyGoal));
    var khatmDaysRemaining = 0;
    if (remPages > 0) {
      if (isPara) {
        var remParas = Math.max(0, 30 - (khatmPagesRead / (610 / 30)));
        khatmDaysRemaining = remParas <= 1e-6 ? 0 : Math.max(1, Math.ceil((remParas / paraGoal) - 1e-9));
      } else {
        var remAyahs = Math.max(1, Math.round((remPages / 610) * TOTAL_QURAN_AYAHS));
        khatmDaysRemaining = Math.max(1, Math.ceil(remAyahs / dailyGoal));
      }
    }
    var estDailyMinutes = isPara
      ? Math.max(3, Math.round(paraGoal * 30))
      : Math.max(1, Math.round(dailyGoal * 0.21));
    var goalLabelEn = isPara ? AE.formatParaValue(paraGoal, false) : (dailyGoal + (dailyGoal === 1 ? ' Ayah' : ' Ayahs'));
    var goalLabelUr = isPara ? AE.formatParaValue(paraGoal, true) : (dailyGoal + ' آیات');
    var shortProgressEn = isPara
      ? (AE.formatParaProgressNum(todayJuz) + ' / ' + AE.formatParaValue(paraGoal, false))
      : (todayAyahs + '/' + dailyGoal);
    var shortProgressUr = isPara
      ? (AE.formatParaProgressNum(todayJuz) + ' / ' + AE.formatParaValue(paraGoal, true))
      : (todayAyahs + '/' + dailyGoal);

    return {
      goalMode: goalMode,
      isParaMode: isPara,
      paraGoal: paraGoal,
      dailyGoal: dailyGoal,
      todayAyahs: todayAyahs,
      todayPages: +todayPages.toFixed(2),
      todayJuz: +todayJuz.toFixed(4),
      todayPct: todayPct,
      goalMet: goalMet,
      khatmPagesRead: khatmPagesRead,
      khatmDaysFull: khatmDaysFull,
      khatmDaysRemaining: khatmDaysRemaining,
      estDailyMinutes: estDailyMinutes,
      goalLabelEn: goalLabelEn,
      goalLabelUr: goalLabelUr,
      shortProgressEn: shortProgressEn,
      shortProgressUr: shortProgressUr
    };
  };

  AE.setParaGoal = function (paraVal) {
    var p = sanitizeParaGoal(paraVal);
    if (!p) return false;
    if (!AE.state.profile) AE.state.profile = getDefaultState().profile;
    AE.state.profile.goalMode = 'para';
    AE.state.profile.paraGoal = p;
    AE.state.profile.dailyAyahGoal = Math.max(1, Math.min(1000, Math.round(p * AVERAGE_AYAHS_PER_PARA)));
    AE.save();
    return true;
  };

  AE.setDailyAyahGoal = function (goalVal) {
    var g = Math.round(Number(goalVal));
    if (!isFinite(g) || g < 1 || g > 1000) return false;
    if (!AE.state.profile) AE.state.profile = getDefaultState().profile;
    AE.state.profile.goalMode = 'ayahs';
    AE.state.profile.dailyAyahGoal = g;
    AE.save();
    return true;
  };

  AE.logAyahsRead = function (count, pageCount) {
    AE.checkDailyRollover();
    var add = Math.max(0, parseInt(count, 10) || 0);
    var addPages = Math.max(0, Number(pageCount) || 0);
    if (add <= 0 && addPages <= 0) add = 1;
    if (!AE.state.profile) AE.state.profile = getDefaultState().profile;
    var beforeSt = AE.getReadingGoalStats();
    var prev = Number(AE.state.profile.ayahsReadToday) || 0;
    var next = prev + add;
    AE.state.profile.ayahsReadToday = next;
    if (addPages > 0) {
      AE.state.profile.pagesReadToday = +((Number(AE.state.profile.pagesReadToday) || 0) + addPages).toFixed(2);
    }
    AE.state.profile.ayahsReadDate = todayIso();
    var afterSt = AE.getReadingGoalStats();
    if (!beforeSt.goalMet && afterSt.goalMet && AE.state.profile.goalNotifiedDate !== todayIso()) {
      AE.state.profile.goalNotifiedDate = todayIso();
      AE.toast(AE.t(
        'MashaAllah! Daily goal of ' + afterSt.goalLabelEn + ' reached.',
        'ماشاءاللہ! روزانہ ' + afterSt.goalLabelUr + ' کا ہدف مکمل ہو گیا۔'
      ));
    }
    AE.save();
    return next;
  };

  AE.logPagesRead = function (pages) {
    var pg = Math.max(0.5, Number(pages) || 1);
    var estAyahs = Math.max(1, Math.round(pg * (TOTAL_QURAN_AYAHS / 610)));
    if (AE.state.quran) {
      AE.state.quran.khatmPagesRead = Math.min(610, +((Number(AE.state.quran.khatmPagesRead) || 0) + pg).toFixed(1));
      if (AE.state.quran.khatm && typeof AE.state.quran.khatm === 'object') {
        AE.state.quran.khatm.pagesRead = AE.state.quran.khatmPagesRead;
      }
    }
    return AE.logAyahsRead(estAyahs, pg);
  };

  // =========================================================================
  // CORE HELPERS
  // =========================================================================
  AE.isUr = function () {
    return AE.state.lang === 'ur';
  };

  AE.t = function (en, ur) {
    if (AE.isUr() && ur !== undefined && ur !== null && ur !== '') {
      return String(ur);
    }
    return en === undefined || en === null ? '' : String(en);
  };

  AE.esc = function (str) {
    if (str === undefined || str === null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  AE.toast = function (msg) {
    if (!msg) return;
    var el = document.getElementById('ae-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ae-toast';
      el.className = 'ae-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      document.body.appendChild(el);
    }
    el.hidden = false;
    el.textContent = String(msg);
    el.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible');
      el.classList.remove('show');
    }, 2400);
  };

  AE.haptic = function (pat) {
    try {
      if (AE.state.zikr && AE.state.zikr.haptics === false) return;
      var bridge = global.AndroidBridge;
      var hasPattern = bridge && typeof bridge.hapticPattern === 'function';
      var hasTick = bridge && typeof bridge.hapticTick === 'function';
      var canVib = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

      if (typeof pat === 'string') {
        var key = pat.trim().toLowerCase();
        if (key === 'success' || key === 'complete') {
          if (hasPattern) { bridge.hapticPattern('complete'); return; }
          if (hasTick) { bridge.hapticTick(80); return; }
          if (canVib) navigator.vibrate([0, 25, 50, 30, 50, 55]);
          return;
        }
        if (key === 'medium' || key === 'milestone' || key === 'heavy') {
          if (hasPattern) { bridge.hapticPattern('milestone'); return; }
          if (hasTick) { bridge.hapticTick(45); return; }
          if (canVib) navigator.vibrate([0, 20, 45, 25]);
          return;
        }
        if (hasPattern) { bridge.hapticPattern('tick'); return; }
        if (hasTick) { bridge.hapticTick(12); return; }
        if (canVib) navigator.vibrate(12);
        return;
      }

      if (typeof pat === 'number' && isFinite(pat)) {
        var ms = Math.max(1, Math.min(200, Math.round(pat)));
        if (hasTick) { bridge.hapticTick(ms); return; }
        if (hasPattern) {
          bridge.hapticPattern(ms >= 70 ? 'complete' : (ms >= 35 ? 'milestone' : 'tick'));
          return;
        }
        if (canVib) navigator.vibrate(ms);
        return;
      }

      if (Array.isArray(pat)) {
        if (hasPattern) {
          bridge.hapticPattern(pat.length >= 5 ? 'complete' : (pat.length >= 3 ? 'milestone' : 'tick'));
          return;
        }
        if (canVib) navigator.vibrate(pat);
        return;
      }

      if (hasPattern) { bridge.hapticPattern('tick'); return; }
      if (hasTick) { bridge.hapticTick(12); return; }
      if (canVib) navigator.vibrate(12);
    } catch (_) {}
  };

  AE.copyText = function (text, label) {
    var clean = String(text || '').replace(/[\uE000-\uF8FF]/g, '').trim();
    if (!clean) return Promise.resolve(false);
    var doneMsg = label
      ? AE.t('Copied: ' + label, 'کاپی ہو گیا: ' + label)
      : AE.t('Copied to clipboard', 'کلپ بورڈ پر کاپی ہو گیا');

    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.copyToClipboard === 'function') {
        global.AndroidBridge.copyToClipboard(clean);
        AE.toast(doneMsg);
        return Promise.resolve(true);
      }
    } catch (_) {}

    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(clean).then(function () {
        AE.toast(doneMsg);
        return true;
      }).catch(function () {
        return fallbackCopy(clean, doneMsg);
      });
    }
    return Promise.resolve(fallbackCopy(clean, doneMsg));
  };

  function fallbackCopy(clean, doneMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = clean;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) AE.toast(doneMsg);
      return ok;
    } catch (_) {
      return false;
    }
  }

  var WAZIFA_BACKUP_KEYS = [
    'ae_wazifa_studio_v1',
    'ae_wazifa_draft_v1',
    'ae_wazifa_checkpoints_v1',
    'ae_wazifa_settings_v1'
  ];

  AE.exportBackup = function () {
    var safeState = cloneJsonSafe(AE.state);
    scrubPinsFromTree(safeState);
    var backupObj = {
      app: 'al-ehsan',
      version: AE.VERSION,
      exportedAt: new Date().toISOString(),
      state: safeState
    };
    try {
      if (global.localStorage) {
        var wz = {};
        var hasWz = false;
        for (var wi = 0; wi < WAZIFA_BACKUP_KEYS.length; wi++) {
          var wk = WAZIFA_BACKUP_KEYS[wi];
          var wv = global.localStorage.getItem(wk);
          if (typeof wv === 'string' && wv.length) {
            wz[wk] = wv;
            hasWz = true;
          }
        }
        if (hasWz) backupObj.wazifaStudio = wz;
        var nqRaw = global.localStorage.getItem('nq_state_v1');
        if (typeof nqRaw === 'string' && nqRaw.length) {
          backupObj.nqState = nqRaw;
        }
      }
    } catch (_) {}

    var payload = JSON.stringify(backupObj, null, 2);

    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.exportBackupJson === 'function') {
        global.AndroidBridge.exportBackupJson(payload, 'al-ehsan-backup-' + todayIso() + '.json');
        AE.toast(AE.t('Backup exported.', 'بیک اپ محفوظ ہو گیا۔'));
        return true;
      }
    } catch (_) {}

    try {
      var blob = new Blob([payload], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'al-ehsan-backup-' + todayIso() + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      AE.toast(AE.t('Backup saved.', 'بیک اپ فائل ڈاؤن لوڈ ہو گئی۔'));
      return true;
    } catch (_) {
      AE.toast(AE.t('Could not save backup.', 'بیک اپ محفوظ نہ ہو سکا۔'));
      return false;
    }
  };

  AE.setTheme = function (theme, opts) {
    var valid = sanitizeTheme(theme);
    var meta = THEME_META[valid] || THEME_META['golden-glint'];
    AE.state.theme = valid;

    var root = document.documentElement;
    root.setAttribute('data-theme', valid);
    root.setAttribute('data-scheme', meta.isLight ? 'light' : 'dark');

    var mc = document.querySelector('meta[name="theme-color"]');
    if (mc) mc.setAttribute('content', meta.hex);
    var sb = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (sb) sb.setAttribute('content', meta.isLight ? 'default' : 'black-translucent');

    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.setSystemBarColors === 'function') {
        global.AndroidBridge.setSystemBarColors(meta.hex, meta.isLight);
      }
    } catch (_) {}

    if (!opts || !opts.skipSave) AE.save();
    syncOverlayThemeDots();
    if ((!opts || !opts.skipRail) && typeof AE.renderDesktopRail === 'function') AE.renderDesktopRail();
    if (global.AEAuth && typeof global.AEAuth.syncGateTheme === 'function') {
      try { global.AEAuth.syncGateTheme(valid); } catch (_) {}
    }

    if (!opts || opts.rerender !== false) {
      if (AE.navStack.length) AE.rerender();
    }
  };

  function syncRecitationRoot() {
    if (global.AERecitation && typeof global.AERecitation.applyToRoot === 'function') {
      try { global.AERecitation.applyToRoot(); } catch (_) {}
    }
  }

  AE.setLang = function (lang, opts) {
    var l = lang === 'ur' ? 'ur' : 'en';
    AE.state.lang = l;

    var root = document.documentElement;
    root.lang = l;
    root.dir = l === 'ur' ? 'rtl' : 'ltr';
    root.setAttribute('data-lang', l);

    var langBtn = document.getElementById('ae-btn-lang');
    if (langBtn) {
      langBtn.innerHTML = 'EN / <span lang="ur" dir="rtl">اردو</span>';
      langBtn.setAttribute('data-active-lang', l);
      langBtn.setAttribute('aria-label', l === 'ur' ? 'EN / اردو - Switch to English' : 'EN / اردو - اردو میں تبدیل کریں');
    }

    var dtEl = document.getElementById('ae-topbar-datetime');
    if (dtEl) {
      var dtLbl = AE.t("Today's Date - Open Hijri Calendar", 'آج کی تاریخ - ہجری کیلنڈر کھولیں');
      dtEl.setAttribute('aria-label', dtLbl);
      dtEl.setAttribute('title', dtLbl);
    }
    var drawerEl = document.getElementById('ae-drawer');
    if (drawerEl) drawerEl.setAttribute('aria-label', AE.t('App Menu', 'ایپ مینو'));
    var menuBtn = document.getElementById('ae-btn-menu');
    if (menuBtn) menuBtn.setAttribute('aria-label', AE.t('Menu', 'مینو'));
    var searchBtn = document.getElementById('ae-btn-search');
    if (searchBtn) searchBtn.setAttribute('aria-label', AE.t('Search', 'تلاش'));
    var helpBtn = document.getElementById('ae-btn-help');
    if (helpBtn) helpBtn.setAttribute('aria-label', AE.t('Help', 'مدد'));
    var gearBtn = document.getElementById('ae-btn-gear');
    if (gearBtn) gearBtn.setAttribute('aria-label', AE.t('Settings', 'ترتیبات'));
    var railEl = document.getElementById('ae-desktop-rail');
    if (railEl) railEl.setAttribute('aria-label', AE.t('Primary Navigation', 'بنیادی نیویگیشن'));
    var sheetCloseBtn = document.getElementById('ae-sheet-close');
    if (sheetCloseBtn) sheetCloseBtn.setAttribute('aria-label', AE.t('Close', 'بند کریں'));
    var wuduModalEl = document.getElementById('ae-wudu-modal');
    if (wuduModalEl) wuduModalEl.setAttribute('aria-label', AE.t('Wudu Reminder', 'وضو کی یاد دہانی'));

    if (!opts || !opts.skipSave) AE.save();
    syncRecitationRoot();
    if ((!opts || !opts.skipRail) && typeof AE.renderDesktopRail === 'function') AE.renderDesktopRail();
    if (!opts || opts.rerender !== false) {
      if (global.AEAuth && typeof global.AEAuth.syncGateLang === 'function') {
        try { global.AEAuth.syncGateLang(l); } catch (_) {}
      }
      if (AE.navStack.length) AE.rerender();
    }
  };

  AE.setSeniorMode = function (bool, opts) {
    var on = Boolean(bool);
    AE.state.seniorMode = on;
    var root = document.documentElement;
    if (on) {
      root.classList.add('senior-mode');
      root.setAttribute('data-senior', 'on');
    } else {
      root.classList.remove('senior-mode');
      root.removeAttribute('data-senior');
    }
    if (!opts || !opts.skipSave) AE.save();
    syncRecitationRoot();
    if (!opts || opts.rerender !== false) {
      if (AE.navStack.length) AE.rerender();
    }
  };

  AE.applyQuranVisualVars = function () {
    var q = AE.state.quran || {};
    var root = document.documentElement;
    var fs = parseInt(q.fontSize, 10);
    if (isNaN(fs) || fs < 20 || fs > 64) fs = 32;
    var fw = sanitizeFontWeight(q.fontWeight);
    root.style.setProperty('--arabic-fs', fs + 'px');
    root.style.setProperty('--arabic-fw', '400');
    root.style.setProperty('--arabic-stroke', FONT_WEIGHT_STROKES[fw] || '0em');
    root.setAttribute('data-arabic-fw', fw);
    root.setAttribute('data-tajweed', q.tajweed ? 'on' : 'off');
    root.setAttribute('data-tajweed-cb', q.tajweedCb ? 'on' : 'off');
    syncRecitationRoot();
  };

  // =========================================================================
  // DYNAMIC OFFLINE ASSET LOADERS (SURAHS, TOPICS, TAFSIR)
  // =========================================================================
  function isHtmlResponse(res) {
    try {
      var ct = (res && res.headers && res.headers.get('content-type')) || '';
      return /text\/html|application\/xhtml/i.test(ct);
    } catch (_) {
      return false;
    }
  }

  function isSameOriginUrl(src) {
    try {
      var parsed = new URL(src, global.location.href);
      if (parsed.protocol === 'javascript:' || parsed.protocol === 'data:' || parsed.protocol === 'blob:' || parsed.protocol === 'vbscript:') {
        return false;
      }
      return parsed.origin === global.location.origin;
    } catch (_) {
      return false;
    }
  }

  function fetchJsonSafe(url, label) {
    return fetch(url, { credentials: 'same-origin' })
      .then(function (res) {
        if (!res || !res.ok) throw new Error(label + ' HTTP ' + (res ? res.status : 0));
        if (isHtmlResponse(res)) throw new Error(label + ' unexpected HTML response');
        return res.text();
      })
      .then(function (txt) {
        if (!txt || /^\s*</.test(txt)) throw new Error(label + ' invalid payload');
        return JSON.parse(txt);
      });
  }

  function normScriptKey(src) {
    return String(src || '').trim().replace(/^\.\//, '');
  }

  var deferredSyncTimer = null;
  function scheduleDeferredHomeSync() {
    if (deferredSyncTimer) return;
    deferredSyncTimer = setTimeout(function () {
      deferredSyncTimer = null;
      if (typeof AE.syncDeferredHomeWidgets === 'function') {
        AE.syncDeferredHomeWidgets();
      }
    }, 16);
  }

  function maybeSyncDeferredHomeKey(key) {
    if (
      key === 'js/mod_hundi_announcements.js' ||
      key === 'js/mod_bayanaat.js' ||
      key === 'js/al_ehsan_namaz_widget.js' ||
      key === 'data/salah_astro_engine.js' ||
      key === 'data/salah_geo_data.js' ||
      key === 'data/quran_meta.js'
    ) {
      scheduleDeferredHomeSync();
    }
  }

  AE.loadScriptTag = function (src) {
    if (typeof src !== 'string' || !src.trim() || !isSameOriginUrl(src)) {
      return Promise.reject(new Error('Blocked non-same-origin script: ' + src));
    }
    var key = normScriptKey(src);
    if (loadedScripts[key]) return loadedScripts[key];
    var canFetchVerify = (
      typeof fetch === 'function' &&
      (global.location.protocol === 'http:' || global.location.protocol === 'https:') &&
      isSameOriginUrl(src)
    );
    if (canFetchVerify) {
      loadedScripts[key] = fetch(src, { credentials: 'same-origin' })
        .then(function (res) {
          if (!res || !res.ok) throw new Error('Failed to load ' + src + ' (HTTP ' + (res ? res.status : 0) + ')');
          if (isHtmlResponse(res)) {
            var htmlErr = new Error('Unexpected HTML response for ' + src);
            htmlErr.isCaptivePortal = true;
            throw htmlErr;
          }
          return res.text();
        })
        .then(function (code) {
          if (!code || /^\s*</.test(code)) {
            var payloadErr = new Error('Invalid script payload for ' + src);
            payloadErr.isCaptivePortal = true;
            throw payloadErr;
          }
          var s = document.createElement('script');
          var srcUrl = '';
          try { srcUrl = new URL(src, global.location.href).href; } catch (_) { srcUrl = src; }
          s.textContent = code + '\n//# sourceURL=' + srcUrl;
          (document.body || document.head).appendChild(s);
          if (s.parentNode) s.parentNode.removeChild(s);
          loadedScriptsDone[key] = true;
          maybeSyncDeferredHomeKey(key);
          return true;
        })
        .catch(function (err) {
          delete loadedScripts[key];
          throw err;
        });
      return loadedScripts[key];
    }
    loadedScripts[key] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.defer = true;
      s.async = false;
      s.onload = function () {
        loadedScriptsDone[key] = true;
        maybeSyncDeferredHomeKey(key);
        resolve(true);
      };
      s.onerror = function () {
        delete loadedScripts[key];
        reject(new Error('Failed to load ' + src));
      };
      (document.body || document.head).appendChild(s);
    });
    return loadedScripts[key];
  };

  AE.loadScript = function (src) {
    if (typeof src !== 'string' || !src.trim() || !isSameOriginUrl(src)) {
      return Promise.reject(new Error('Blocked non-same-origin script: ' + src));
    }
    var key = normScriptKey(src);
    if (loadedScripts[key]) return loadedScripts[key];
    var canFetchVerify = (
      typeof fetch === 'function' &&
      (global.location.protocol === 'http:' || global.location.protocol === 'https:') &&
      isSameOriginUrl(src)
    );
    if (canFetchVerify) {
      loadedScripts[key] = fetch(src, { credentials: 'same-origin' })
        .then(function (res) {
          if (!res || !res.ok) throw new Error('Failed to load ' + src + ' (HTTP ' + (res ? res.status : 0) + ')');
          if (isHtmlResponse(res)) throw new Error('Unexpected HTML response for ' + src);
          return res.text();
        })
        .then(function (code) {
          if (!code || /^\s*</.test(code)) {
            throw new Error('Invalid script payload for ' + src);
          }
          var s = document.createElement('script');
          s.textContent = code;
          document.head.appendChild(s);
          if (s.parentNode) s.parentNode.removeChild(s);
          loadedScriptsDone[key] = true;
          return true;
        })
        .catch(function (err) {
          delete loadedScripts[key];
          throw err;
        });
      return loadedScripts[key];
    }
    return AE.loadScriptTag(src);
  };

  AE.loadScriptOnce = function (src) {
    return AE.loadScript(src);
  };

  var HEAVY_LAZY_SCRIPTS = {
    'js/mod_mamulat_zikr.js': true,
    'js/mod_quran.js': true,
    'js/mod_duas_salat_masaail.js': true,
    'js/al_ehsan_wazifa_studio.js': true,
    'js/al_ehsan_search_engine.js': true,
    'data/mushaf15_indopak.js': true,
    'data/taleem_curriculum.js': true,
    'data/bayanaat_catalog.js': true
  };

  function getRouteScripts(route) {
    var r = String(route || '');
    if (!r || r === 'home' || r === 'offline-manager' || r === 'app-info') {
      return [];
    }
    if (r === 'settings' || r === 'settings-advanced' || r === 'profile') {
      return ['data/salah_geo_data.js', 'data/salah_astro_engine.js'];
    }
    if (r === 'our-services') {
      return ['js/mod_our_services.js'];
    }
    if (r === 'personal-diary') {
      return ['js/mod_diary.js'];
    }
    if (r === 'majlis-near-me' || r === 'majlis-shaik' || r === 'majlis-finder' || r === 'majlis-khidmat' || r.indexOf('majlis') === 0) {
      return ['js/mod_sulooq_guidance.js', 'js/mod_majlis_directory.js'];
    }
    if (r.indexOf('mamulat') === 0 || r.indexOf('zikr') === 0) {
      return [
        './js/ae_recitation_ui.js',
        'js/mod_sulooq_guidance.js',
        'data/azkar_data.js',
        'data/asma_ul_husna.js',
        'data/tajweed.js',
        'data/taleem_audio_map.js',
        'js/ae_hizbul_bahr_guide.js',
        'js/mod_diary.js',
        'js/mod_mamulat_zikr.js'
      ];
    }
    if (r.indexOf('quran') === 0) {
      var qList = ['data/quran_meta.js', 'data/qaris_80.js', './js/ae_recitation_ui.js', 'data/tajweed.js', 'data/roman_urdu_engine.js'];
      if (r === 'quran-mushaf' || r === 'quran') qList.push('data/mushaf15_indopak.js');
      if (r === 'quran-qaida') qList.push('data/qaida_curriculum.js');
      if (r === 'quran-reader') {
        qList.push('data/word_roots.js', 'data/mutashabihat_data.js');
      }
      qList.push('js/mod_quran.js');
      return qList;
    }
    if (r.indexOf('duas') === 0 || r.indexOf('salat') === 0 || r.indexOf('masaail') === 0) {
      return [
        'data/salah_geo_data.js',
        'data/salah_astro_engine.js',
        './js/ae_recitation_ui.js',
        'data/roman_urdu_engine.js',
        'data/taleem_audio_map.js',
        'data/taleem_duas.js',
        'data/ae_fiqh_supplements.js',
        'data/taleem_curriculum.js',
        'js/mod_duas_salat_masaail.js'
      ];
    }
    if (r === 'search') {
      return ['data/quran_meta.js', 'data/mushaf15_indopak.js', 'js/al_ehsan_search_engine.js', 'js/mod_search.js'];
    }
    if (r.indexOf('hundi') === 0 || r === 'announcements' || r === 'inbox') {
      return ['js/ae_pdf_receipt.js', 'data/announcements_seed.js', 'js/mod_hundi_announcements.js'];
    }
    if (r.indexOf('majlis') === 0) {
      return ['js/mod_majlis_directory.js'];
    }
    if (r === 'personal-diary') {
      return ['js/mod_diary.js'];
    }
    if (r === 'our-services') {
      return ['js/mod_our_services.js'];
    }
    if (r.indexOf('bayanaat') === 0) {
      return ['data/bayanaat_catalog.js', 'js/mod_bayanaat.js'];
    }
    if (r === 'books' || r === 'books-reader' || r.indexOf('books') === 0) {
      return ['data/books_catalog.js', 'js/mod_books.js'];
    }
    if (r.indexOf('sulooq') === 0) {
      return ['js/mod_sulooq_guidance.js'];
    }
    if (r.indexOf('wazifa') === 0) {
      return ['./js/ae_recitation_ui.js', 'js/al_ehsan_wazifa_studio.js'];
    }
    if (r === 'admin') {
      return ['data/books_catalog.js', 'js/al_ehsan_admin_features.js', 'js/al_ehsan_admin_books.js', 'js/al_ehsan_admin.js'];
    }
    return [];
  }

  AE.ensureRouteReady = function (route) {
    var list = getRouteScripts(route);
    if (!list.length) return Promise.resolve(true);
    var pending = [];
    for (var i = 0; i < list.length; i++) {
      var key = normScriptKey(list[i]);
      if (!loadedScriptsDone[key]) {
        pending.push(AE.loadScriptTag(list[i]).catch(function () { return false; }));
      }
    }
    if (!pending.length) return Promise.resolve(true);
    return Promise.all(pending).then(function () { return true; });
  };

  AE.whenAllModulesReady = allModulesReadyPromise;

  var lazyQueueStarted = false;
  AE.registerLazyScriptQueue = function (list) {
    if (lazyQueueStarted) return allModulesReadyPromise;
    lazyQueueStarted = true;
    var items = Array.isArray(list) ? list.slice() : [];
    var idx = 0;
    var captiveFails = 0;
    var consecutiveFails = 0;

    function finishQueue() {
      if (typeof resolveAllModulesReady === 'function') {
        var fn = resolveAllModulesReady;
        resolveAllModulesReady = null;
        fn(true);
      }
      if (typeof AE.syncDeferredHomeWidgets === 'function') {
        setTimeout(AE.syncDeferredHomeWidgets, 0);
      }
    }

    function step() {
      while (idx < items.length && loadedScriptsDone[normScriptKey(items[idx])]) {
        idx++;
      }
      if (idx >= items.length) {
        finishQueue();
        return;
      }
      var src = items[idx++];
      var key = normScriptKey(src);
      var gapMs = HEAVY_LAZY_SCRIPTS[key] ? 16 : 0;
      AE.loadScriptTag(src).then(
        function () {
          consecutiveFails = 0;
          setTimeout(step, gapMs);
        },
        function (err) {
          consecutiveFails++;
          if (err && err.isCaptivePortal) captiveFails++;
          // Captive-portal / offline circuit breaker: stop background script queue cleanly
          if (captiveFails >= 2 || consecutiveFails >= 4) {
            finishQueue();
            return;
          }
          setTimeout(step, gapMs);
        }
      );
    }

    setTimeout(step, 0);
    return allModulesReadyPromise;
  };

  AE.loadSearchIndex = function () {
    if (Array.isArray(global.AYAH_SEARCH_INDEX) && global.AYAH_SEARCH_INDEX.length) {
      return Promise.resolve(global.AYAH_SEARCH_INDEX);
    }
    if (searchIndexPromise) return searchIndexPromise;
    searchIndexPromise = AE.loadScriptOnce('data/ayah_search_index.js').then(function () {
      if (Array.isArray(global.AYAH_SEARCH_INDEX)) {
        return global.AYAH_SEARCH_INDEX;
      }
      return [];
    }).catch(function (err) {
      searchIndexPromise = null;
      throw err;
    });
    return searchIndexPromise;
  };

  AE.loadSurah = function (id) {
    var num = parseInt(id, 10);
    if (isNaN(num) || num < 1 || num > 114) {
      return Promise.reject(new Error('Invalid surah id: ' + id));
    }
    if (global.SURAH_DATA && global.SURAH_DATA[num]) {
      return Promise.resolve(global.SURAH_DATA[num]);
    }
    return AE.loadScript('data/surahs/surah_' + num + '.js').then(function () {
      if (global.SURAH_DATA && global.SURAH_DATA[num]) {
        return global.SURAH_DATA[num];
      }
      throw new Error('Surah data missing for ' + num);
    });
  };

  AE.loadTopic = function (slug) {
    var clean = String(slug || '').replace(/[^a-z0-9\-_]/gi, '');
    if (!clean) return Promise.reject(new Error('Invalid topic slug'));
    if (global.TOPIC_DATA && global.TOPIC_DATA[clean]) {
      return Promise.resolve(global.TOPIC_DATA[clean]);
    }
    return AE.loadScript('data/topics/' + clean + '.js').then(function () {
      if (global.TOPIC_DATA && global.TOPIC_DATA[clean]) {
        return global.TOPIC_DATA[clean];
      }
      throw new Error('Topic data missing for ' + clean);
    });
  };

  AE.loadTafsir = function (surahId) {
    var num = parseInt(surahId, 10);
    if (isNaN(num) || num < 1 || num > 114) {
      return Promise.reject(new Error('Invalid tafsir surah id'));
    }
    if (tafsirCache[num]) return Promise.resolve(tafsirCache[num]);
    tafsirCache[num] = fetchJsonSafe('data/tafsir/en-tafsir-maarif-ul-quran/' + num + '.json', 'Tafsir')
      .then(function (json) {
        tafsirCache[num] = json;
        return json;
      })
      .catch(function (err) {
        delete tafsirCache[num];
        throw err;
      });
    return tafsirCache[num];
  };

  AE.loadTafsirUrdu = function (surahId) {
    var num = parseInt(surahId, 10);
    if (isNaN(num) || num < 1 || num > 114) {
      return Promise.reject(new Error('Invalid Urdu tafsir surah id'));
    }
    if (tafsirUrduCache[num]) return Promise.resolve(tafsirUrduCache[num]);
    tafsirUrduCache[num] = fetchJsonSafe('data/tafsir/ur-tafseer-ibn-e-kaseer/' + num + '.json', 'Urdu Tafsir')
      .then(function (json) {
        tafsirUrduCache[num] = json;
        return json;
      })
      .catch(function (err) {
        delete tafsirUrduCache[num];
        throw err;
      });
    return tafsirUrduCache[num];
  };

  // =========================================================================
  // SINGLETON AUDIO ENGINE
  // =========================================================================
  var audioPlaybackGen = 0;

  function ensureAudio() {
    if (!audioEl) {
      audioEl = document.createElement('audio');
      audioEl.preload = 'none';
      audioEl.addEventListener('ended', function () {
        if (audioEl._aeGen !== audioPlaybackGen) return;
        AE.audioState.playing = false;
        document.dispatchEvent(new CustomEvent('ae:audio-change', { detail: AE.audioState }));
      });
      audioEl.addEventListener('error', function () {
        if (audioEl._aeGen !== audioPlaybackGen || !AE.audioState.playing) return;
        AE.audioState.playing = false;
        AE.toast(AE.t('Audio unavailable offline. Connect to stream reciter.', 'آڈیو آف لائن دستیاب نہیں، تلاوت سننے کے لیے انٹرنیٹ سے جڑیں۔'));
        document.dispatchEvent(new CustomEvent('ae:audio-change', { detail: AE.audioState }));
      });
    }
    return audioEl;
  }

  AE.playAudio = function (url, label) {
    if (!url) return;
    var el = ensureAudio();
    var gen = ++audioPlaybackGen;
    el._aeGen = gen;
    try {
      el.pause();
      el.src = url;
      el.playbackRate = Number(AE.state.quran && AE.state.quran.speed) || 1.0;
      AE.audioState = { playing: true, url: url, label: label || '' };
      var p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function (err) {
          if (gen !== audioPlaybackGen) return;
          if (err && err.name === 'AbortError') return;
          AE.audioState.playing = false;
          AE.toast(AE.t('Could not start audio playback.', 'آڈیو چلانے میں دشواری پیش آئی۔'));
          document.dispatchEvent(new CustomEvent('ae:audio-change', { detail: AE.audioState }));
        });
      }
      if (label) {
        AE.toast(AE.t('Playing: ' + label, 'چل رہا ہے: ' + label));
      }
      document.dispatchEvent(new CustomEvent('ae:audio-change', { detail: AE.audioState }));
    } catch (_) {
      if (gen !== audioPlaybackGen) return;
      AE.audioState.playing = false;
      AE.toast(AE.t('Audio unavailable.', 'آڈیو دستیاب نہیں ہے۔'));
    }
  };

  AE.stopAudio = function () {
    audioPlaybackGen++;
    if (audioEl) {
      try {
        audioEl._aeGen = audioPlaybackGen;
        audioEl.pause();
        audioEl.currentTime = 0;
      } catch (_) {}
    }
    AE.audioState.playing = false;
    document.dispatchEvent(new CustomEvent('ae:audio-change', { detail: AE.audioState }));
  };

  AE.playSingleAyah = function (surahId, ayahNum) {
    var s = parseInt(surahId, 10);
    var a = parseInt(ayahNum, 10);
    if (!s || !a || s < 1 || s > 114) return;
    var rec = (AE.state && AE.state.quran && AE.state.quran.reciter) || 'Alafasy_128kbps';
    var encodedRec = String(rec).split('/').map(encodeURIComponent).join('/');
    var url = 'https://everyayah.com/data/' + encodedRec + '/' + String(s).padStart(3, '0') + String(a).padStart(3, '0') + '.mp3';
    AE.playAudio(url, AE.t('Surah ' + s + ':' + a, 'سورۃ ' + s + ':' + a));
  };

  // =========================================================================
  // HIJRI DATE (BANGALORE / INDIA RUET-E-HILAL) & SALAH ASTRO SUMMARY
  // =========================================================================
  AE.BANGALORE_TZ = BANGALORE_TZ;

  AE.getEffectiveHijriOffset = function () {
    var st = AE.state || {};
    if (st.hijriUserOffsetSet === true && typeof st.hijriOffset === 'number' && Number.isFinite(st.hijriOffset)) {
      return Math.max(-2, Math.min(2, Math.round(st.hijriOffset)));
    }
    if (st.hijri && st.hijri.userOffsetSet === true && typeof st.hijri.offset === 'number' && Number.isFinite(st.hijri.offset)) {
      return Math.max(-2, Math.min(2, Math.round(st.hijri.offset)));
    }
    return BANGALORE_HIJRI_OFFSET;
  };

  function getCivilYmdInTz(dateObj, tz) {
    var d = dateObj || new Date();
    try {
      var parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: tz || BANGALORE_TZ,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(d);
      var y = 0, m = 0, day = 0;
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'year') y = parseInt(parts[i].value, 10) || 0;
        else if (parts[i].type === 'month') m = parseInt(parts[i].value, 10) || 0;
        else if (parts[i].type === 'day') day = parseInt(parts[i].value, 10) || 0;
      }
      if (y > 0 && m >= 1 && m <= 12 && day >= 1 && day <= 31) {
        return { year: y, month: m, day: day };
      }
    } catch (_) {}
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }

  function fallbackHijriFromYmd(y, m, d, off) {
    var a = Math.floor((14 - m) / 12);
    var gy = y + 4800 - a;
    var gm = m + 12 * a - 3;
    var jdn = d + Math.floor((153 * gm + 2) / 5) + 365 * gy +
      Math.floor(gy / 4) - Math.floor(gy / 100) + Math.floor(gy / 400) - 32045 + (off || 0);
    var l = jdn - 1948440 + 10632;
    var n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
      Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
      Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    var im = Math.floor((24 * l) / 709);
    var id = l - Math.floor((709 * im) / 24);
    var iy = 30 * n + j - 30;
    var idx = Math.max(0, Math.min(11, im - 1));
    return {
      day: id,
      month: im,
      year: iy,
      en: id + ' ' + HIJRI_MONTHS_EN[idx] + ' ' + iy,
      ur: toUrduDigits(id) + ' ' + HIJRI_MONTHS_UR[idx] + ' ' + toUrduDigits(iy)
    };
  }

  AE.getHijriDate = function (date, opts) {
    var d = date || new Date();
    var o = opts && typeof opts === 'object' ? opts : {};
    var tz = o.timeZone || BANGALORE_TZ;
    var off = (typeof o.offsetDays === 'number' && Number.isFinite(o.offsetDays))
      ? Math.round(o.offsetDays)
      : AE.getEffectiveHijriOffset();
    var civil = getCivilYmdInTz(d, tz);
    try {
      var fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
        timeZone: 'UTC'
      });
      var resolved = fmt.resolvedOptions && fmt.resolvedOptions();
      if (resolved && resolved.calendar && resolved.calendar.indexOf('islamic') !== -1) {
        var shifted = new Date(Date.UTC(civil.year, civil.month - 1, civil.day + off, 12, 0, 0));
        var parts = fmt.formatToParts(shifted);
        var hDay = 0, hMon = 0, hYr = 0;
        for (var i = 0; i < parts.length; i++) {
          if (parts[i].type === 'day') hDay = parseInt(parts[i].value, 10) || 0;
          else if (parts[i].type === 'month') hMon = parseInt(parts[i].value, 10) || 0;
          else if (parts[i].type === 'year') hYr = parseInt(parts[i].value, 10) || 0;
        }
        if (hYr > 1300 && hYr < 1600 && hMon >= 1 && hMon <= 12 && hDay >= 1 && hDay <= 30) {
          return {
            day: hDay,
            month: hMon,
            year: hYr,
            en: hDay + ' ' + HIJRI_MONTHS_EN[hMon - 1] + ' ' + hYr,
            ur: toUrduDigits(hDay) + ' ' + HIJRI_MONTHS_UR[hMon - 1] + ' ' + toUrduDigits(hYr)
          };
        }
      }
    } catch (_) {}
    return fallbackHijriFromYmd(civil.year, civil.month, civil.day, off);
  };

  AE.getCurrentHijriDate = function (lang) {
    var h = AE.getHijriDate(new Date(), {
      timeZone: BANGALORE_TZ,
      offsetDays: AE.getEffectiveHijriOffset()
    });
    if (lang === 'obj' || lang === 'raw') return h;
    var targetLang = (lang === 'ur' || lang === 'en') ? lang : (AE.isUr() ? 'ur' : 'en');
    return targetLang === 'ur' ? h.ur : h.en;
  };

  AE.formatTime = function (ms, tz) {
    if (!Number.isFinite(ms)) return '--:--';
    var zone = tz || AE.state.cityTz || 'UTC';
    var is24 = AE.state.timeFormat === '24h';
    try {
      if (global.MQCities && typeof global.MQCities.formatWallTime === 'function') {
        return global.MQCities.formatWallTime(ms, zone, { hour12: !is24 });
      }
    } catch (_) {}
    try {
      return new Intl.DateTimeFormat('en-US', {
        hour: is24 ? '2-digit' : 'numeric',
        minute: '2-digit',
        hour12: !is24,
        timeZone: zone
      }).format(new Date(ms));
    } catch (_) {
      var d = new Date(ms);
      var h = d.getHours();
      var m = String(d.getMinutes()).padStart(2, '0');
      if (is24) return String(h).padStart(2, '0') + ':' + m;
      var ampm = h >= 12 ? 'PM' : 'AM';
      return ((h % 12) || 12) + ':' + m + ' ' + ampm;
    }
  };

  function formatCountdown(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return '0m';
    var totalMin = Math.ceil(ms / 60000);
    var hrs = Math.floor(totalMin / 60);
    var mins = totalMin % 60;
    if (hrs > 0) return hrs + 'h ' + String(mins).padStart(2, '0') + 'm';
    return mins + 'm';
  }

  AE.getNextPrayerSummary = function () {
    var now = new Date();
    var hijri = AE.getHijriDate(now);
    var astro = global.MQSalahAstro;
    if (!astro || typeof astro.computePrayerDay !== 'function') {
      return {
        nextKey: 'dhuhr',
        nextName: 'Dhuhr',
        nextNameUr: 'ظہر',
        currentKey: 'fajr',
        currentName: 'Fajr',
        currentNameUr: 'فجر',
        countdown: '--',
        remainingMs: 0,
        timeStr: '--:--',
        hijriStr: AE.isUr() ? hijri.ur : hijri.en,
        hijriStrEn: hijri.en,
        hijriStrUr: hijri.ur,
        schedule: null,
        live: null
      };
    }

    var rawLat = Number(AE.state.cityLat);
    var rawLon = Number(AE.state.cityLon);
    var resolvedTz = AE.state.cityTz || 'Australia/Melbourne';
    var opts = {
      lat: (AE.state.cityLat !== null && AE.state.cityLat !== '' && Number.isFinite(rawLat)) ? rawLat : -37.8136,
      lon: (AE.state.cityLon !== null && AE.state.cityLon !== '' && Number.isFinite(rawLon)) ? rawLon : 144.9631,
      tz: resolvedTz,
      timeZone: resolvedTz,
      method: AE.state.calcMethod || 'karachi',
      madhab: AE.state.madhab || 'hanafi',
      userOffsets: AE.state.prayerOffsets || {}
    };

    var yday = astro.computePrayerDay(Object.assign({ date: new Date(now.getTime() - 86400000) }, opts));
    var today = astro.computePrayerDay(Object.assign({ date: now }, opts));
    var tmrw = astro.computePrayerDay(Object.assign({ date: new Date(now.getTime() + 86400000) }, opts));
    var live = typeof astro.getLivePrayerState === 'function'
      ? astro.getLivePrayerState(now.getTime(), yday, today, tmrw)
      : null;

    var nextKey = (live && live.nextPrayer) ? live.nextPrayer : 'fajr';
    var curKey = (live && live.currentPrayer) ? live.currentPrayer : 'isha';
    var nextMeta = PRAYER_NAMES[nextKey] || { en: nextKey, ur: nextKey };
    var curMeta = PRAYER_NAMES[curKey] || { en: curKey, ur: curKey };
    var nextMs = (live && Number.isFinite(live.nextMs)) ? live.nextMs : (today && today[nextKey]);
    var remMs = (live && Number.isFinite(live.remainingMs)) ? live.remainingMs : Math.max(0, (nextMs || 0) - now.getTime());

    return {
      nextKey: nextKey,
      nextName: nextMeta.en,
      nextNameUr: nextMeta.ur,
      currentKey: curKey,
      currentName: curMeta.en,
      currentNameUr: curMeta.ur,
      countdown: formatCountdown(remMs),
      remainingMs: remMs,
      timeStr: AE.formatTime(nextMs, opts.tz),
      hijriStr: AE.isUr() ? hijri.ur : hijri.en,
      hijriStrEn: hijri.en,
      hijriStrUr: hijri.ur,
      schedule: today,
      live: live,
      day: today
    };
  };

  // =========================================================================
  // VIEW & PRODUCT SHEET REGISTRY + ROUTING
  // =========================================================================
  var pendingStartRoute = null;

  AE.registerView = function (route, fn) {
    if (route && typeof fn === 'function') {
      views[route] = fn;
      if (pendingStartRoute && pendingStartRoute === route) {
        if (!(document.documentElement && document.documentElement.classList.contains('ae-auth-locked'))) {
          pendingStartRoute = null;
          AE.navigate(route, {});
        }
      } else if (AE.session.booted && AE.navStack.length) {
        var top = AE.navStack[AE.navStack.length - 1];
        if (top && top.route === route && document.getElementById('ae-miss-back')) {
          renderCurrentView(false);
        }
      }
    }
  };

  AE.registerProductSheet = function (productKey, fn) {
    if (productKey && typeof fn === 'function') {
      productSheets[productKey] = fn;
    }
  };

  var SEARCH_HUB_ROUTES = {
    'quran': true,
    'quran-surahs': true,
    'duas': true,
    'masaail': true,
    'books': true
  };

  // =========================================================================
  // MASHAIKH ACCESS CONTROL & DESKTOP RAIL TOGGLE & BILINGUAL TOPBAR CLOCK
  // =========================================================================
  AE.ADVANCED_ZIKR_SLUGS = ['dua-e-saifi', 'khatm-khwajagan'];

  AE.isAdvancedZikrSlug = function (slug) {
    if (!slug) return false;
    return AE.ADVANCED_ZIKR_SLUGS.indexOf(String(slug).toLowerCase()) !== -1;
  };

  AE.isMashaikhAccess = function () {
    return Boolean(AE.state && AE.state.mashaikhAccess === true);
  };

  AE.setMashaikhAccess = function (enabled) {
    AE.state.mashaikhAccess = Boolean(enabled);
    AE.save();
    try {
      document.dispatchEvent(new CustomEvent('ae:state-change', { detail: { mashaikhAccess: AE.state.mashaikhAccess } }));
    } catch (_) {}
    AE.renderDesktopRail();
    return AE.state.mashaikhAccess;
  };

  AE.applyRailState = function () {
    var hidden = AE.state.railCollapsed !== false;
    document.documentElement.classList.toggle('ae-rail-hidden', hidden);
    var trigger = document.getElementById('ae-brand-trigger');
    if (trigger) {
      trigger.setAttribute('aria-expanded', hidden ? 'false' : 'true');
      var isDesk = global.matchMedia && global.matchMedia('(min-width: 1024px)').matches;
      if (isDesk) {
        trigger.setAttribute('title', hidden
          ? AE.t('Click logo to open side menu', 'سائیڈ مینو کھولنے کے لیے لوگو پر کلک کریں')
          : AE.t('Click logo to hide side menu', 'سائیڈ مینو چھپانے کے لیے لوگو پر کلک کریں'));
      }
    }
  };

  AE.toggleDesktopRail = function (forceHidden) {
    var nextHidden = typeof forceHidden === 'boolean' ? forceHidden : !(AE.state.railCollapsed !== false);
    AE.state.railCollapsed = nextHidden;
    AE.applyRailState();
    AE.save();
    return nextHidden;
  };

  var UR_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  var WEEKDAYS_UR = {
    Sun: 'اتوار', Mon: 'پیر', Tue: 'منگل', Wed: 'بدھ',
    Thu: 'جمعرات', Fri: 'جمعہ', Sat: 'ہفتہ'
  };
  var MONTHS_SHORT_UR = [
    'جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون',
    'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'
  ];
  var MONTHS_SHORT_EN_IDX = {
    Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
    Jul: 6, Aug: 7, Sep: 8, Sept: 8, Oct: 9, Nov: 10, Dec: 11
  };

  function toUrduDigits(str) {
    return String(str).replace(/\d/g, function (d) { return UR_DIGITS[Number(d)] || d; });
  }

  var topbarClockTimer = null;

  AE.updateTopbarDateTime = function () {
    var el = document.getElementById('ae-topbar-datetime');
    if (!el) return;
    var dtTitle = AE.t("Today's Date - Open Hijri Calendar", 'آج کی تاریخ - ہجری کیلنڈر کھولیں');
    el.removeAttribute('aria-label');
    el.setAttribute('title', dtTitle);
    var now = new Date();
    var tz = (AE.state && AE.state.cityTz) || BANGALORE_TZ;
    var isUr = AE.isUr();

    var gregDate = '';
    var hijriEn = '';
    var hijriUr = '';

    try {
      var dParts = new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).formatToParts(now);
      var pm = {};
      for (var i = 0; i < dParts.length; i++) pm[dParts[i].type] = dParts[i].value;
      if (isUr) {
        var wdUr = WEEKDAYS_UR[pm.weekday] || pm.weekday || '';
        var mIdx = MONTHS_SHORT_EN_IDX[pm.month];
        var moUr = (typeof mIdx === 'number' && MONTHS_SHORT_UR[mIdx]) ? MONTHS_SHORT_UR[mIdx] : (pm.month || '');
        gregDate = wdUr + '، ' + (pm.day || '') + ' ' + moUr + ' ' + (pm.year || '');
      } else {
        gregDate = (pm.weekday || '') + ', ' + (pm.day || '') + ' ' + (pm.month || '') + ' ' + (pm.year || '');
      }
    } catch (_) {
      gregDate = now.toDateString();
    }

    try {
      var hObj = AE.getCurrentHijriDate('obj');
      hijriEn = hObj.en;
      hijriUr = hObj.ur;
    } catch (_) {
      hijriUr = '';
    }

    var dateKey = (isUr ? 'ur' : 'en') + '|' + gregDate + '|' + hijriUr;
    if (el.dataset && el.dataset.aeDateKey === dateKey) return;
    if (el.dataset) el.dataset.aeDateKey = dateKey;

    el.innerHTML =
      '<span class="ae-dt-en' + (isUr ? ' ae-ur' : '') + '"' + (isUr ? ' lang="ur" dir="rtl"' : ' dir="ltr"') + '>' +
        '<span>' + AE.esc(gregDate) + '</span>' +
      '</span>' +
      '<span class="ae-dt-sep" aria-hidden="true"></span>' +
      '<span class="ae-dt-ur ae-ur" lang="ur" dir="rtl" title="' + AE.esc(hijriEn) + '">' +
        '<span>' + AE.esc(hijriUr) + '</span>' +
      '</span>';
  };

  var HIDE_DATE_ROUTES = {
    'quran-mushaf': true,
    'quran-reader': true,
    'quran-tafsir': true,
    'quran-qaida': true,
    'duas-cat': true,
    'zikr-tasbeeh': true,
    'zikr-adaab': true,
    'zikr-morning': true,
    'zikr-evening': true,
    'zikr-quranic': true,
    'zikr-misc': true,
    'mamulat-muraqaba': true,
    'mamulat-tasbiyat': true,
    'mamulat-tilawat': true,
    'mamulat-wuquf': true,
    'mamulat-rabt': true,
    'mamulat-card': true,
    'sulooq-ask': true,
    'sulooq-faqs': true,
    'masaail-cat': true,
    'salat-qibla': true,
    'bayanaat-watch': true,
    'bayanaat-shorts': true,
    'books-reader': true
  };

  function getHomeGreeting() {
    var rawName = AE.state.profile && typeof AE.state.profile.name === 'string' ? AE.state.profile.name.trim() : '';
    var displayName = (rawName && rawName !== 'Seeker of Ihsan') ? rawName : '';
    return {
      en: displayName ? ('Assalamu Alaikum, ' + displayName) : 'Assalamu Alaikum',
      ur: displayName
    };
  }

  var topbarUpdatedInView = false;
  var railRenderTimer = null;

  function scheduleDesktopRailRender() {
    if (railRenderTimer) return;
    railRenderTimer = setTimeout(function () {
      railRenderTimer = null;
      if (typeof AE.renderDesktopRail === 'function') AE.renderDesktopRail();
    }, 0);
  }

  function getCombinedInboxUnreadCount() {
    var stateTotal = 0;
    try {
      var ib = AE.state && AE.state.inbox;
      if (ib && typeof ib === 'object') {
        if (Array.isArray(ib.userMessages)) {
          for (var ui = 0; ui < ib.userMessages.length; ui++) {
            var um = ib.userMessages[ui];
            if (um && !um.read && !um.readAt && !um.read_at) stateTotal++;
          }
        }
        if (Array.isArray(ib.messages)) {
          for (var mi = 0; mi < ib.messages.length; mi++) {
            var rm = ib.messages[mi];
            if (rm && !rm.read && !rm.readAt && !rm.read_at) stateTotal++;
          }
        }
      }
    } catch (_) {}
    var modCount = (global.AEInbox && typeof global.AEInbox.getUnreadCount === 'function')
      ? Number(global.AEInbox.getUnreadCount()) || 0
      : 0;
    return Math.max(stateTotal, modCount);
  }

  AE.getInboxUnreadCount = getCombinedInboxUnreadCount;

  function formatReleaseDateShort() {
    var raw = String(AE.RELEASE_DATE || '2027-01-02');
    var m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return raw;
    var yr = m[1];
    var moIdx = Math.max(0, Math.min(11, parseInt(m[2], 10) - 1));
    var day = parseInt(m[3], 10);
    var EN_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return AE.isUr()
      ? (day + ' ' + MONTHS_SHORT_UR[moIdx] + ' ' + yr)
      : (day + ' ' + EN_MON[moIdx] + ' ' + yr);
  }

  function buildSidePanelGroups() {
    var cur = AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : { route: 'home', params: {} };
    var curRoute = cur.route || 'home';
    var curParams = (cur.params && typeof cur.params === 'object') ? cur.params : {};
    var primaryKey = curRoute.split('-')[0];
    var F = global.AEFeatures || null;
    var hasAdmin = Boolean(global.AEAuth && typeof global.AEAuth.hasAdminAccess === 'function' && global.AEAuth.hasAdminAccess());
    var verLabel = 'v' + AE.VERSION + ' · ' + formatReleaseDateShort();

    function keepVisible(item) {
      if (!F || !item.fid) return true;
      return F.isVisible(item.fid);
    }

    function applyLabel(item) {
      if (!F || !item.fid || item.keepFixedLabel) return item;
      return Object.assign({}, item, {
        en: F.getTitle(item.fid, item.en, item.ur, { lang: 'en' }),
        ur: F.getTitle(item.fid, item.en, item.ur, { lang: 'ur' })
      });
    }

    var group2 = [
      { fid: '',             route: 'home',         icon: 'star8',    en: 'Home',         ur: 'ہوم',         active: curRoute === 'home' },
      { fid: 'our_services', route: 'our-services', icon: 'services', en: 'Our Services', ur: 'ہماری خدمات', active: curRoute === 'our-services' }
    ].filter(keepVisible).map(applyLabel);

    var group3 = [
      { fid: '',               route: 'profile',        icon: 'profile', en: 'My Profile',              ur: 'میری پروفائل',           active: curRoute === 'profile' },
      { fid: 'inbox',          route: 'inbox',          icon: 'inbox',   en: 'My Message Inbox',        ur: 'میرا پیغام ان باکس',      params: { focusPane: 'messages' }, keepFixedLabel: true, inboxBadge: true, active: curRoute === 'inbox' && curParams.focusPane !== 'receipts' },
      { fid: 'inbox',          route: 'inbox',          icon: 'receipt', en: 'My Payment Receipts',     ur: 'میری ادائیگی کی رسیدیں', params: { focusPane: 'receipts' }, keepFixedLabel: true, active: curRoute === 'inbox' && curParams.focusPane === 'receipts' },
      { fid: 'mamulat_report', route: 'mamulat-report', icon: 'report',  en: 'My Report/Digital Parchi', ur: 'میری رپورٹ / ڈیجیٹل پرچی', keepFixedLabel: true, active: curRoute === 'mamulat-report' },
      { fid: 'personal_diary', route: 'personal-diary', icon: 'diary',   en: 'My Personal Diary',       ur: 'میری ذاتی ڈائری',        active: curRoute === 'personal-diary' }
    ].filter(keepVisible).map(applyLabel);

    var group4 = [
      { fid: 'offline_manager', route: 'offline-manager', icon: 'offline',  en: 'Offline Files', ur: 'آف لائن مواد', active: curRoute === 'offline-manager' },
      { fid: '',                route: 'settings',        icon: 'settings', en: 'Settings',      ur: 'ترتیبات',      active: primaryKey === 'settings' },
      { fid: 'help_center',     action: '__help__',       icon: 'help',     en: 'App Help',      ur: 'ایپ مدد',      helpAttr: true, keepFixedLabel: true },
      { fid: 'issue_reporter',  action: '__flag__',       icon: 'flag',     en: 'Report Issue',  ur: 'غلطی بتائیں' },
      { fid: '',                route: 'app-info',        icon: 'info',     en: 'App Version',   ur: 'ایپ ورژن',     active: curRoute === 'app-info', versionPill: verLabel }
    ].filter(keepVisible).map(applyLabel);

    var group5 = hasAdmin
      ? [{ fid: '', route: 'admin', icon: 'admin', en: 'Admin Console', ur: 'ایڈمن کنسول', active: curRoute === 'admin' }]
      : [];

    return [
      { id: 'home', items: group2 },
      { id: 'personal', items: group3 },
      { id: 'app', items: group4 },
      { id: 'admin', items: group5 }
    ].filter(function (g) { return g.items && g.items.length > 0; });
  }

  function renderSidePanelTopControlsHtml(variant) {
    var urCls = AE.isUr() ? ' ae-ur' : '';
    var cls = variant === 'drawer' ? 'ae-drawer-top-controls' : 'ae-rail-top-controls';
    var themes = [
      { id: 'golden-glint',  en: 'Gold',  ur: 'سنہری', dotBg: '#b8860b', dotRing: '#8a6206' },
      { id: 'dark-luxury',   en: 'Dark',  ur: 'تاریک', dotBg: '#0f1d20', dotRing: '#e5b863' },
      { id: 'classic-light', en: 'Light', ur: 'روشن',  dotBg: '#ffffff', dotRing: '#1b5e46' }
    ];
    var themeBtns = themes.map(function (th) {
      var meta = THEME_META[th.id] || {};
      var active = AE.state.theme === th.id;
      return (
        '<button type="button" class="ae-rail-theme-btn' + (active ? ' active' : '') + urCls + '" data-side-theme="' + th.id + '" data-rail-theme="' + th.id + '" data-ae-theme-pick="' + th.id + '" aria-pressed="' + (active ? 'true' : 'false') + '" title="' + AE.esc(AE.t(meta.en || th.en, meta.ur || th.ur)) + '">' +
          '<span class="ae-rail-theme-dot" aria-hidden="true" style="background:' + th.dotBg + ';border-color:' + th.dotRing + ';"></span>' +
          '<span>' + AE.esc(AE.t(th.en, th.ur)) + '</span>' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="' + cls + '" role="region" aria-label="' + AE.esc(AE.t('Language and Theme', 'زبان اور تھیم')) + '">' +
        '<button type="button" class="ae-rail-lang-btn" data-side-lang="1" data-rail-lang="1" aria-label="' + AE.esc(AE.isUr() ? 'EN / اردو - Switch to English' : 'EN / اردو - اردو میں تبدیل کریں') + '">' +
          '<span>EN / <span lang="ur" dir="rtl">اردو</span></span>' +
        '</button>' +
        '<div class="ae-rail-themes" role="group" aria-label="' + AE.esc(AE.t('Theme', 'تھیم')) + '">' + themeBtns + '</div>' +
      '</div>'
    );
  }

  AE.setTopbar = function (cfg) {
    topbarUpdatedInView = true;
    var c = cfg || {};
    var cur = AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : { route: 'home' };
    var isHome = cur.route === 'home';

    var showSearch;
    if (isHome) {
      showSearch = c.showSearch !== false;
    } else if (typeof c.showSearch === 'boolean') {
      showSearch = c.showSearch;
    } else {
      showSearch = Boolean(SEARCH_HUB_ROUTES[cur.route]);
    }

    var showLang = c.showLang !== undefined ? Boolean(c.showLang) : isHome;
    var showDate = typeof c.showDate === 'boolean' ? c.showDate : !HIDE_DATE_ROUTES[cur.route];

    AE.session.activeTitle = c.title || (isHome ? AE.t('Al-Ehsan', 'الْإِحْسَانُ') : cur.route);
    AE.session.activeProduct = c.productKey || null;
    AE.session.showSearch = showSearch;

    var topbar = document.getElementById('ae-topbar');
    var dtEl = document.getElementById('ae-topbar-datetime');
    var btnMenu = document.getElementById('ae-btn-menu');
    var btnBack = document.getElementById('ae-btn-back');
    var brandTrigger = document.getElementById('ae-brand-trigger');
    var titleEl = document.getElementById('ae-topbar-title');
    var btnSearch = document.getElementById('ae-btn-search');
    var btnInbox = document.getElementById('ae-btn-inbox');
    var btnGear = document.getElementById('ae-btn-gear');
    var btnLang = document.getElementById('ae-btn-lang');

    if (topbar) {
      topbar.dataset.home = isHome ? '1' : '0';
      topbar.dataset.showLang = showLang ? '1' : '0';
      topbar.dataset.showDate = showDate ? '1' : '0';
    }

    if (dtEl) {
      dtEl.hidden = !showDate;
    }

    if (btnMenu) {
      btnMenu.hidden = !isHome;
      btnMenu.setAttribute('aria-label', AE.t('Menu', 'مینو'));
      btnMenu.dataset.mode = isHome ? 'menu' : 'hidden';
    }

    if (btnBack) {
      btnBack.hidden = isHome;
      var backSvg = btnBack.querySelector('svg');
      if (backSvg) {
        backSvg.style.transform = AE.isUr() ? 'scaleX(-1)' : '';
      } else {
        var backIco = btnBack.querySelector('.material-symbols-rounded');
        if (backIco) backIco.textContent = AE.isUr() ? 'arrow_forward' : 'arrow_back';
        else btnBack.textContent = AE.isUr() ? '→' : '←';
      }
      btnBack.setAttribute('aria-label', AE.t('Back', 'واپس'));
    }

    if (titleEl) {
      var isHomeArBrand = isHome && AE.isUr();
      titleEl.textContent = isHomeArBrand ? 'الْإِحْسَانُ' : AE.session.activeTitle;
      titleEl.classList.toggle('ae-ar', isHomeArBrand);
      if (isHomeArBrand) {
        titleEl.setAttribute('lang', 'ar');
        titleEl.setAttribute('dir', 'rtl');
      } else {
        titleEl.removeAttribute('lang');
        titleEl.removeAttribute('dir');
      }
    }

    if (brandTrigger) {
      var isDesk = global.matchMedia && global.matchMedia('(min-width: 1024px)').matches;
      var star = brandTrigger.querySelector('.ae-brand-star');
      if (star) star.style.display = (isHome || isDesk) ? '' : 'none';
      brandTrigger.dataset.home = isHome ? '1' : '0';
      var visibleBrandText = (isHome && AE.isUr()) ? 'الْإِحْسَانُ' : AE.session.activeTitle;
      brandTrigger.setAttribute('aria-label', isDesk
        ? (visibleBrandText + ' - ' + AE.t('Show or Hide Side Panel', 'سائیڈ پینل دکھائیں یا چھپائیں'))
        : (isHome
          ? (visibleBrandText + ' - ' + AE.t('Quick Menu', 'فوری مینو'))
          : (visibleBrandText + ' - ' + AE.t('Return to Home', 'ہوم اسکرین پر جائیں'))));
    }

    if (btnSearch) {
      var featSearch = global.AEFeatures;
      var searchAllowed = !featSearch || featSearch.isVisible('search');
      btnSearch.hidden = !AE.session.showSearch || !searchAllowed;
    }

    var btnHelp = document.getElementById('ae-btn-help');
    if (btnHelp) {
      var featHelp = global.AEFeatures;
      btnHelp.hidden = Boolean(featHelp && !featHelp.isVisible('help_center'));
    }

    if (btnInbox) {
      var featInbox = global.AEFeatures;
      var inboxAllowed = !featInbox || featInbox.isVisible('inbox');
      btnInbox.hidden = !inboxAllowed;
      btnInbox.setAttribute('aria-label', featInbox ? featInbox.getTitle('inbox', 'Inbox', 'ان باکس') : AE.t('Inbox', 'ان باکس'));
      var inbCnt = getCombinedInboxUnreadCount();
      var inbBadge = btnInbox.querySelector('[data-ae-inbox-badge]');
      if (inbBadge) {
        inbBadge.textContent = inbCnt > 9 ? '9+' : String(inbCnt);
        inbBadge.hidden = inbCnt <= 0;
      }
    }

    if (btnGear) {
      var hasSheet = Boolean(AE.session.activeProduct && typeof productSheets[AE.session.activeProduct] === 'function');
      btnGear.hidden = !hasSheet;
      btnGear.dataset.product = AE.session.activeProduct || '';
    }

    if (btnLang) {
      btnLang.hidden = false;
      btnLang.setAttribute('data-active-lang', AE.state.lang);
    }

    AE.applyRailState();
    AE.updateTopbarDateTime();
    scheduleDesktopRailRender();
  };

  AE.renderDesktopRail = function () {
    var rail = document.getElementById('ae-desktop-rail');
    if (!rail) return;

    var cur = AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : { route: 'home', params: {} };
    var curRoute = cur.route || 'home';
    var curFocus = (cur.params && cur.params.focusPane) || '';
    var urCls = AE.isUr() ? ' ae-ur' : '';

    var hasAdmin = Boolean(global.AEAuth && typeof global.AEAuth.hasAdminAccess === 'function' && global.AEAuth.hasAdminAccess());
    var inbCntNow = getCombinedInboxUnreadCount();
    var F = global.AEFeatures || null;
    var featSig = F ? F.getStateSignature() : '';
    var railKey = [
      curRoute,
      curFocus,
      AE.state.lang,
      AE.state.theme,
      hasAdmin ? 1 : 0,
      AE.isMashaikhAccess() ? 1 : 0,
      inbCntNow,
      featSig
    ].join('|');
    if (rail.dataset && rail.dataset.aeRailKey === railKey && rail.firstChild) return;
    if (rail.dataset) rail.dataset.aeRailKey = railKey;

    var groups = buildSidePanelGroups();

    function renderRailItem(it) {
      var actAttr = it.route
        ? ' data-rail-route="' + AE.esc(it.route) + '"'
        : ' data-rail-action="' + AE.esc(it.action || '') + '"';
      var focusAttr = (it.params && it.params.focusPane)
        ? ' data-focus-pane="' + AE.esc(it.params.focusPane) + '"'
        : '';
      var helpAttr = it.helpAttr ? ' data-ae-open-help="1"' : '';
      var badgeHtml = '';
      if (it.inboxBadge) {
        badgeHtml = '<span class="ae-bay-nav-badge" data-ae-inbox-badge="1" aria-hidden="true"' + (inbCntNow > 0 ? '' : ' hidden') + '>' + (inbCntNow > 9 ? '9+' : inbCntNow) + '</span>';
      } else if (it.versionPill) {
        badgeHtml = '<span class="ae-rail-ver-pill" dir="ltr">' + AE.esc(it.versionPill) + '</span>';
      }
      return (
        '<button type="button" class="ae-rail-item' + (it.active ? ' is-active' : '') + urCls + '"' + actAttr + focusAttr + helpAttr + ' aria-label="' + AE.esc(AE.t(it.en, it.ur) + (it.versionPill ? (' ' + it.versionPill) : '')) + '"' + (it.active ? ' aria-current="page"' : '') + '>' +
          '<span class="ae-rail-ico" aria-hidden="true">' + (ICONS[it.icon] || '') + '</span>' +
          '<span class="ae-rail-lbl">' + AE.esc(AE.t(it.en, it.ur)) + '</span>' +
          badgeHtml +
        '</button>'
      );
    }

    var navGroupsHtml = groups.map(function (grp, idx) {
      return (idx > 0 ? '<div class="ae-rail-group-divider" role="separator"></div>' : '') +
        '<div class="ae-rail-group" data-side-group="' + AE.esc(grp.id) + '">' +
          grp.items.map(renderRailItem).join('') +
        '</div>';
    }).join('');

    var railBrandVisible = AE.isUr() ? 'الْإِحْسَانُ' : 'Al-Ehsan';
    rail.innerHTML =
      '<button type="button" class="ae-rail-brand" data-rail-action="__toggle_rail__" title="' + AE.esc(AE.t('Click logo to hide side panel', 'سائیڈ پینل چھپانے کے لیے کلک کریں')) + '" aria-label="' + AE.esc(railBrandVisible + ' - ' + AE.t('Hide Side Panel', 'سائیڈ پینل چھپائیں')) + '">' +
        '<span class="ae-rail-brand-emblem"><img src="icons/icon-192.png" alt="" width="34" height="34" aria-hidden="true"></span>' +
        '<span class="ae-rail-brand-copy">' +
          (AE.isUr()
            ? '<span class="ae-ar ae-rail-brand-ar" lang="ar" dir="rtl">الْإِحْسَانُ</span>'
            : '<span class="ae-rail-brand-title">Al-Ehsan</span>') +
        '</span>' +
        '<span style="margin-inline-start:auto;display:inline-flex;align-items:center;color:var(--text-muted);" aria-hidden="true"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5"/><path d="M7.5 3.5V16.5"/><path d="M13 8L10.8 10L13 12"/></svg></span>' +
      '</button>' +
      renderSidePanelTopControlsHtml('rail') +
      '<nav class="ae-rail-nav" aria-label="' + AE.esc(AE.t('Navigation', 'بنیادی حصے')) + '">' +
        navGroupsHtml +
      '</nav>';
  };

  function getHistUrl() {
    try {
      return (global.location.pathname || '/') + (global.location.search || '');
    } catch (_) {
      return '';
    }
  }

  function getEffectiveHistIdx() {
    return Math.max(0, histIdx - queuedPopSteps);
  }

  function flushQueuedPops() {
    popFlushScheduled = false;
    if (!isWebHistoryEnabled || inPopState || queuedPopSteps <= 0) {
      queuedPopSteps = 0;
      return;
    }
    var n = Math.min(queuedPopSteps, histIdx);
    queuedPopSteps = 0;
    if (n <= 0) return;
    histIdx -= n;
    pendingSilentPop++;
    if (silentPopTimer) clearTimeout(silentPopTimer);
    silentPopTimer = setTimeout(function () {
      pendingSilentPop = 0;
      silentPopTimer = null;
    }, 350);
    try {
      if (n === 1) global.history.back();
      else global.history.go(-n);
    } catch (_) {
      pendingSilentPop = Math.max(0, pendingSilentPop - 1);
    }
  }

  AE.pushHistoryStep = function (tag) {
    if (!isWebHistoryEnabled || inPopState) return;
    if (queuedPopSteps > 0) {
      queuedPopSteps--;
      if (queuedPopSteps === 0) {
        try {
          global.history.replaceState(
            { __aeNav: 1, sid: histSid, idx: histIdx, tag: tag || '' },
            '',
            getHistUrl()
          );
        } catch (_) {}
      }
      return;
    }
    histIdx++;
    try {
      global.history.pushState(
        { __aeNav: 1, sid: histSid, idx: histIdx, tag: tag || '' },
        '',
        getHistUrl()
      );
    } catch (_) {
      histIdx = Math.max(0, histIdx - 1);
    }
  };

  AE.replaceHistoryStep = function (tag) {
    if (!isWebHistoryEnabled || queuedPopSteps > 0) return;
    try {
      global.history.replaceState(
        { __aeNav: 1, sid: histSid, idx: histIdx, tag: tag || '' },
        '',
        getHistUrl()
      );
    } catch (_) {}
  };

  AE.popHistoryStep = function (steps) {
    if (!isWebHistoryEnabled || inPopState) return;
    var avail = Math.max(0, histIdx - queuedPopSteps);
    if (avail <= 0) return;
    var n = Math.min(Math.max(1, parseInt(steps, 10) || 1), avail);
    queuedPopSteps += n;
    if (!popFlushScheduled) {
      popFlushScheduled = true;
      Promise.resolve().then(flushQueuedPops);
    }
  };

  AE.resetHistoryToRoot = function () {
    if (!isWebHistoryEnabled || inPopState) return;
    var remaining = Math.max(0, histIdx - queuedPopSteps);
    if (remaining > 0) {
      AE.popHistoryStep(remaining);
    }
  };

  AE.registerBackHandler = function (fn) {
    activeBackHandler = typeof fn === 'function' ? fn : null;
  };

  AE.clearBackHandler = function (fn) {
    if (!fn || activeBackHandler === fn) {
      activeBackHandler = null;
    }
  };

  AE.isInPopState = function () {
    return inPopState;
  };

  AE.navigate = function (route, params, opts) {
    var target = route || 'home';
    var p = params || {};
    var o = opts || {};

    AE.checkDailyRollover();
    AE.closeBrandMenu();
    AE.closeDrawer();
    AE.closeSheet();

    // Super Admin Feature Management route guard (hidden or outside scheduled time)
    if (!o.skipFeatureGate && global.AEFeatures && typeof global.AEFeatures.isRouteAllowed === 'function') {
      var featGate = global.AEFeatures.isRouteAllowed(target, p);
      if (!featGate.allowed) {
        AE.toast(AE.t(featGate.noticeEn, featGate.noticeUr));
        if (!AE.navStack.length) {
          target = 'home';
          p = {};
        } else {
          return;
        }
      }
    }

    // Wudu Gate enforcement before Qur'an
    if (
      !o.skipWuduGate &&
      target.indexOf('quran') === 0 &&
      AE.state.wuduGate === 'before-quran' &&
      !AE.session.wuduCleared
    ) {
      AE.openWuduGate('before-quran', function () {
        AE.navigate(target, p, Object.assign({}, o, { skipWuduGate: true }));
      });
      return;
    }

    if (homeRefreshTimer) {
      clearInterval(homeRefreshTimer);
      homeRefreshTimer = null;
    }

    if (target === 'home') {
      AE.navStack = [{ route: 'home', params: p, _histIdx: 0 }];
      AE.resetHistoryToRoot();
    } else if (o.replace && AE.navStack.length) {
      AE.replaceHistoryStep(target);
      AE.navStack[AE.navStack.length - 1] = { route: target, params: p, _histIdx: getEffectiveHistIdx() };
    } else {
      var top = AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : null;
      if (!top || top.route !== target || JSON.stringify(top.params) !== JSON.stringify(p)) {
        AE.pushHistoryStep(target);
        AE.navStack.push({ route: target, params: p, _histIdx: getEffectiveHistIdx() });
      }
    }

    var reqScripts = getRouteScripts(target);
    var needsScriptLoad = false;
    for (var ri = 0; ri < reqScripts.length; ri++) {
      if (!loadedScriptsDone[normScriptKey(reqScripts[ri])]) {
        needsScriptLoad = true;
        break;
      }
    }

    var myLoadGen = ++routeLoadGen;
    renderCurrentView(o.preserveScroll);

    if (needsScriptLoad || typeof views[target] !== 'function') {
      AE.ensureRouteReady(target).then(function () {
        if (myLoadGen !== routeLoadGen) return;
        var curTop = AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : null;
        if (curTop && curTop.route === target && typeof views[target] === 'function') {
          renderCurrentView(o.preserveScroll);
        }
      }).catch(function () {});
    }
  };

  // Convenience navigation aliases used by Help Center & sub-modules
  AE.go = AE.navigate;
  AE.openMushaf = function (params) {
    AE.navigate('quran-mushaf', params || { page: AE.state.quran.lastPage || 562 });
  };
  AE.openSearch = function (params) {
    var p = typeof params === 'string'
      ? { q: params }
      : (params && typeof params === 'object' ? Object.assign({}, params) : {});
    if (p.query && !p.q) p.q = p.query;
    AE.navigate('search', p);
  };
  AE.openTasbeeh = function (params) {
    AE.navigate('zikr-tasbeeh', params || {});
  };

  AE.back = function () {
    if (AE.navStack.length <= 1) return false;
    AE.navStack.pop();
    if (!inPopState) {
      var nextTop = AE.navStack[AE.navStack.length - 1];
      if (!nextTop || nextTop.route === 'home' || AE.navStack.length <= 1) {
        AE.resetHistoryToRoot();
      } else {
        var curEff = getEffectiveHistIdx();
        var targetIdx = typeof nextTop._histIdx === 'number' ? nextTop._histIdx : Math.max(0, curEff - 1);
        var diff = curEff - targetIdx;
        if (diff > 0) AE.popHistoryStep(diff);
      }
    }
    if (homeRefreshTimer) {
      clearInterval(homeRefreshTimer);
      homeRefreshTimer = null;
    }
    renderCurrentView(false);
    return true;
  };

  AE.rerender = function (preserveScroll) {
    renderCurrentView(preserveScroll !== false);
  };

  // =========================================================================
  // UNIFIED SCREEN WAKE-LOCK CONTROLLER (Quran Reader, 15-Line Mushaf, Tafsir, Duas, Zikr)
  // =========================================================================
  var aeWakeSentinel = null;
  var aeWakePending = false;
  var aeWakeGen = 0;
  var aeWakePaused = false;
  var aeLastNativeKeepOn = null;
  var AE_WAKE_ROUTES = {
    'quran-reader': true,
    'quran-mushaf': true,
    'quran-tafsir': true,
    'duas-detail': true,
    'dua-detail': true,
    'zikr-tasbeeh': true,
    'zikr-muraqaba': true,
    'zikr-mamulat': true,
    'wazifa-player': true
  };

  function aeIsWakeRouteActive() {
    var top = AE.navStack && AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : null;
    var r = top && top.route ? String(top.route) : '';
    return Boolean(AE_WAKE_ROUTES[r]);
  }

  function aeHasNativeKeepAwake() {
    return Boolean(global.AndroidBridge && typeof global.AndroidBridge.setKeepScreenOn === 'function');
  }

  AE.syncScreenAwake = function (forceFlag) {
    var wantKeep = typeof forceFlag === 'boolean'
      ? forceFlag
      : Boolean(!document.hidden && !aeWakePaused && aeIsWakeRouteActive());

    if (aeHasNativeKeepAwake()) {
      if (aeLastNativeKeepOn !== wantKeep) {
        aeLastNativeKeepOn = wantKeep;
        try { global.AndroidBridge.setKeepScreenOn(wantKeep); } catch (_) {}
      }
      if (aeWakeSentinel) {
        aeWakeGen++;
        var oldNative = aeWakeSentinel;
        aeWakeSentinel = null;
        try { oldNative.release().catch(function () {}); } catch (_) {}
      }
      return;
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
        if (wantKeep && !aeWakeSentinel && !aeWakePending) {
          var myGen = ++aeWakeGen;
          aeWakePending = true;
          navigator.wakeLock.request('screen').then(function (sent) {
            aeWakePending = false;
            if (myGen !== aeWakeGen || document.hidden || aeWakePaused || !aeIsWakeRouteActive()) {
              try { sent.release().catch(function () {}); } catch (_) {}
              return;
            }
            aeWakeSentinel = sent;
            sent.addEventListener('release', function () {
              if (aeWakeSentinel === sent) aeWakeSentinel = null;
            });
          }).catch(function () { aeWakePending = false; });
        } else if (!wantKeep) {
          aeWakeGen++;
          if (aeWakeSentinel) {
            var oldSent = aeWakeSentinel;
            aeWakeSentinel = null;
            try { oldSent.release().catch(function () {}); } catch (_) {}
          }
        }
      }
    } catch (_) { aeWakePending = false; }
  };

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      aeWakePaused = true;
    } else {
      aeWakePaused = false;
      aeLastNativeKeepOn = null;
    }
    AE.syncScreenAwake();
  });
  global.addEventListener('pagehide', function () {
    aeWakePaused = true;
    AE.syncScreenAwake(false);
  });
  global.addEventListener('pointerdown', function () {
    if (!document.hidden && !aeWakePaused && !aeHasNativeKeepAwake() && !aeWakeSentinel && !aeWakePending && aeIsWakeRouteActive()) {
      AE.syncScreenAwake();
    }
  }, { passive: true });

  function renderCurrentView(preserveScroll) {
    var main = document.getElementById('ae-main');
    if (!main) return;
    var curScrollY = global.scrollY || document.documentElement.scrollTop || 0;
    var scrollY = preserveScroll ? curScrollY : 0;
    if (!preserveScroll && curScrollY > 0) {
      try { global.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (_) { global.scrollTo(0, 0); }
    }

    if (!AE.navStack.length) {
      AE.navStack.push({ route: 'home', params: {} });
    }
    var cur = AE.navStack[AE.navStack.length - 1];
    var fn = views[cur.route];

    if (typeof activeViewCleanup === 'function') {
      try { activeViewCleanup(); } catch (_) {}
      activeViewCleanup = null;
    }
    activeBackHandler = null;

    if (cur.route !== 'quran-mushaf') {
      document.body.classList.remove('ae-chrome-hidden');
    }

    main.dataset.route = cur.route;
    main.removeAttribute('data-rec-collapsed');
    main.removeAttribute('data-rec-custom-collapse');
    topbarUpdatedInView = false;

    if (typeof fn === 'function') {
      try {
        var cleanup = fn(main, cur.params || {});
        if (typeof cleanup === 'function') {
          activeViewCleanup = cleanup;
        }
      } catch (err) {
        main.innerHTML =
          '<section class="ae-card">' +
            '<h2 style="margin:0 0 8px;">' + AE.esc(AE.t('Could not display screen', 'اسکرین کھولنے میں دشواری')) + '</h2>' +
            '<p class="ae-muted">' + AE.esc(AE.t('Could not load this section right now. Please try again.', 'یہ سیکشن ابھی نہیں کھل سکا۔ براہِ کرم دوبارہ کوشش کریں۔')) + '</p>' +
            '<button type="button" class="ae-btn ae-btn-primary" id="ae-err-home">' + AE.esc(AE.t('Return Home', 'ہوم پر جائیں')) + '</button>' +
          '</section>';
        var btn = document.getElementById('ae-err-home');
        if (btn) btn.addEventListener('click', function () { AE.navigate('home'); });
      }
    } else {
      main.innerHTML =
        '<section class="ae-card">' +
          '<h2 style="margin:0 0 8px;">' + AE.esc(AE.t('Section Loading', 'سیکشن دستیاب نہیں')) + '</h2>' +
          '<p class="ae-muted">' + AE.esc(cur.route) + '</p>' +
          '<button type="button" class="ae-btn ae-btn-primary" id="ae-miss-back">' + AE.esc(AE.t('Go Back', 'واپس جائیں')) + '</button>' +
        '</section>';
      var backBtn = document.getElementById('ae-miss-back');
      if (backBtn) backBtn.addEventListener('click', function () { if (!AE.back()) AE.navigate('home'); });
    }

    if (!topbarUpdatedInView) {
      AE.setTopbar({
        title: cur.route === 'home' ? AE.t('Al-Ehsan', 'الْإِحْسَانُ') : cur.route,
        productKey: null
      });
    }

    if (preserveScroll && scrollY > 0) {
      if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(function () { global.scrollTo(0, scrollY); });
      } else {
        global.scrollTo(0, scrollY);
      }
    }

    document.dispatchEvent(new CustomEvent('ae:route', { detail: cur }));
    if (typeof AE.syncScreenAwake === 'function') AE.syncScreenAwake();
  }

  AE.getActiveContext = function () {
    var cur = AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : { route: 'home', params: {} };
    return {
      screen: cur.route,
      title: AE.session.activeTitle || cur.route,
      product: AE.session.activeProduct || (cur.route.split('-')[0] || 'home'),
      params: cur.params || {},
      theme: AE.state.theme,
      lang: AE.state.lang,
      seniorMode: AE.state.seniorMode,
      version: AE.VERSION + ' (Build ' + AE.BUILD + ')',
      summary: 'Screen: ' + cur.route + ' (' + (AE.session.activeTitle || cur.route) + '), Theme: ' + AE.state.theme + ', Lang: ' + AE.state.lang + (AE.state.seniorMode ? ', Senior Mode' : '')
    };
  };

  // =========================================================================
  // OVERLAYS: SHEET, DRAWER, BRAND MENU, WUDU GATE
  // =========================================================================
  function isOverlayOpen(id) {
    var el = document.getElementById(id);
    return Boolean(el && !el.hidden && !(el.dataset && el.dataset.closing === '1'));
  }

  var drawerOpenerEl = null;
  var drawerTrapHandler = null;
  var sheetOpenerEl = null;
  var sheetTrapHandler = null;
  var wuduOpenerEl = null;
  var wuduTrapHandler = null;
  var brandMenuOpenerEl = null;
  var brandMenuTrapHandler = null;
  var splashOpenerEl = null;
  var splashTrapHandler = null;
  var splashAutoTimer = null;
  var splashExitTimer = null;
  var splashBackdropBound = false;
  var splashDismissFn = null;
  var scrollLockSources = Object.create(null);
  var scrollLockGuardBound = false;

  function getFocusableChildren(root) {
    if (!root) return [];
    return Array.prototype.slice.call(
      root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) {
      return !el.hidden && el.offsetParent !== null;
    });
  }

  function makeTabTrapHandler(containerEl, onEscape) {
    return function (e) {
      if (!containerEl || containerEl.hidden) return;
      if (e.key === 'Escape' && typeof onEscape === 'function') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onEscape();
        return;
      }
      if (e.key !== 'Tab') return;
      var focusables = getFocusableChildren(containerEl);
      if (!focusables.length) {
        e.preventDefault();
        return;
      }
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      var active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !containerEl.contains(active)) {
          e.preventDefault();
          try { last.focus(); } catch (_) {}
        }
      } else if (active === last || !containerEl.contains(active)) {
        e.preventDefault();
        try { first.focus(); } catch (_) {}
      }
    };
  }

  function isAnyModalActive() {
    if (Object.keys(scrollLockSources).length > 0) return true;
    if (isOverlayOpen('ae-drawer-overlay') || isOverlayOpen('ae-sheet-overlay') || isOverlayOpen('ae-wudu-modal') || isOverlayOpen('ae-splash-overlay') || isOverlayOpen('ae-brand-menu')) {
      return true;
    }
    if (document.querySelector('#ae-help-modal.open, .ae-help-modal.open, #def-backdrop.open, #ae-wz-sheet-overlay.open, #ae-wz-sheet-overlay.is-open, #ae-wz-theater.open, #ae-wz-theater.is-open, .ae-hundi-modal-overlay:not([hidden])')) {
      return true;
    }
    return false;
  }

  function findScrollablePopupAncestor(target) {
    var node = target;
    while (node && node !== document.body && node !== document.documentElement) {
      if (node.nodeType === 1) {
        var cs = global.getComputedStyle ? global.getComputedStyle(node) : null;
        if (cs) {
          var oy = cs.overflowY;
          if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
            if (node.closest('#ae-drawer, #ae-sheet, .ae-wudu-card, .ae-splash-card, #ae-brand-menu, #ae-help-modal, #def-modal, #aewz-sheet-card, #ae-wz-theater, .ae-hundi-modal-card, [role="dialog"]')) {
              return node;
            }
          }
        }
      }
      node = node.parentNode;
    }
    return null;
  }

  var lastTouchY = 0;
  function bindScrollLockGuards() {
    if (scrollLockGuardBound) return;
    scrollLockGuardBound = true;
    document.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length) lastTouchY = e.touches[0].clientY;
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!isAnyModalActive()) return;
      var sc = findScrollablePopupAncestor(e.target);
      if (!sc) {
        e.preventDefault();
        return;
      }
      var curY = (e.touches && e.touches.length) ? e.touches[0].clientY : lastTouchY;
      var dy = lastTouchY - curY;
      lastTouchY = curY;
      var atTop = sc.scrollTop <= 0;
      var atBottom = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1;
      if ((dy < 0 && atTop) || (dy > 0 && atBottom)) {
        e.preventDefault();
      }
    }, { passive: false });
    document.addEventListener('wheel', function (e) {
      if (!isAnyModalActive()) return;
      var sc = findScrollablePopupAncestor(e.target);
      if (!sc) {
        e.preventDefault();
        return;
      }
      var dy = e.deltaY || 0;
      var atTop = sc.scrollTop <= 0;
      var atBottom = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1;
      if ((dy < 0 && atTop) || (dy > 0 && atBottom)) {
        e.preventDefault();
      }
    }, { passive: false });
  }

  function syncScrollLock(preSbw) {
    bindScrollLockGuards();
    var locked = isAnyModalActive();
    var wasLocked = document.documentElement.classList.contains('ae-scroll-lock');
    if (locked && !wasLocked) {
      var sbw = (typeof preSbw === 'number' && isFinite(preSbw))
        ? preSbw
        : Math.max(0, (global.innerWidth || 0) - (document.documentElement.clientWidth || 0));
      document.documentElement.style.setProperty('--ae-sb-w', sbw + 'px');
    } else if (!locked && wasLocked) {
      document.documentElement.style.removeProperty('--ae-sb-w');
    }
    document.documentElement.classList.toggle('ae-scroll-lock', locked);
    if (document.body) document.body.classList.toggle('ae-scroll-lock', locked);
  }

  AE.lockBodyScroll = function (sourceId, preSbw) {
    scrollLockSources[String(sourceId || 'modal')] = true;
    syncScrollLock(preSbw);
  };

  AE.unlockBodyScroll = function (sourceId) {
    delete scrollLockSources[String(sourceId || 'modal')];
    syncScrollLock();
  };

  AE.closeSplash = function () {
    if (typeof splashDismissFn === 'function') {
      splashDismissFn();
      return true;
    }
    var overlay = document.getElementById('ae-splash-overlay');
    if (!overlay || overlay.hidden) return false;
    if (splashAutoTimer) { clearTimeout(splashAutoTimer); splashAutoTimer = null; }
    if (splashExitTimer) { clearTimeout(splashExitTimer); splashExitTimer = null; }
    if (splashTrapHandler) {
      document.removeEventListener('keydown', splashTrapHandler, true);
      splashTrapHandler = null;
    }
    delete overlay.dataset.closing;
    overlay.hidden = true;
    overlay.classList.remove('is-exiting');
    AE.unlockBodyScroll('splash');
    if (splashOpenerEl && document.contains(splashOpenerEl) && typeof splashOpenerEl.focus === 'function') {
      try { splashOpenerEl.focus(); } catch (_) {}
    }
    splashOpenerEl = null;
    return true;
  };

  AE.showLaunchSplash = function (force) {
    if (document.documentElement && document.documentElement.classList.contains('ae-auth-locked')) {
      return false;
    }
    if (!force && global.AEFeatures && !global.AEFeatures.isVisible('welcome_splash')) {
      return false;
    }
    var overlay = document.getElementById('ae-splash-overlay');
    if (!overlay) return false;
    try {
      var ss = global.sessionStorage;
      if (!force && ss && ss.getItem('ae_splash_shown_v1') === '1') {
        return false;
      }
      if (ss) ss.setItem('ae_splash_shown_v1', '1');
    } catch (_) {}

    if (splashAutoTimer) { clearTimeout(splashAutoTimer); splashAutoTimer = null; }
    if (splashExitTimer) { clearTimeout(splashExitTimer); splashExitTimer = null; }
    if (splashTrapHandler) {
      document.removeEventListener('keydown', splashTrapHandler, true);
      splashTrapHandler = null;
    }

    splashOpenerEl = (typeof HTMLElement !== 'undefined' && document.activeElement instanceof HTMLElement && document.activeElement !== document.body)
      ? document.activeElement
      : null;

    var splashPreSbw = Math.max(0, (global.innerWidth || 0) - (document.documentElement.clientWidth || 0));

    var gr = getHomeGreeting();
    var urCls = AE.isUr() ? ' ae-ur' : '';
    var splashSubHtml = AE.isUr()
      ? (gr.ur ? '<h2 class="ae-splash-salam-en"><bdi dir="auto">' + AE.esc(gr.ur) + '</bdi></h2>' : '')
      : '<h2 class="ae-splash-salam-en">' + AE.esc(gr.en) + '</h2>';
    overlay.innerHTML =
      '<div class="ae-splash-card" role="dialog" aria-modal="true" aria-label="' + AE.esc(AE.t('Assalamu Alaikum Welcome', 'السلام علیکم خوش آمدید')) + '">' +
        '<div class="ae-splash-emblem"><img src="icons/icon-192.png" alt="Al-Ehsan" width="72" height="72"></div>' +
        '<div class="ae-splash-salam-ar ae-ar" lang="ar" dir="rtl">السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ</div>' +
        splashSubHtml +
        '<button type="button" class="ae-btn ae-btn-emerald ae-splash-enter' + urCls + '" id="ae-splash-enter-btn">' +
          AE.esc(AE.t('Open Al-Ehsan', 'الاحسان کھولیں')) +
        '</button>' +
        '<div class="ae-splash-bar" aria-hidden="true"><div class="ae-splash-bar-fill"></div></div>' +
      '</div>';

    delete overlay.dataset.closing;
    overlay.classList.remove('is-exiting');
    overlay.hidden = false;
    AE.lockBodyScroll('splash', splashPreSbw);

    var closed = false;
    function dismissSplash() {
      if (closed) return;
      closed = true;
      splashDismissFn = null;
      if (splashAutoTimer) { clearTimeout(splashAutoTimer); splashAutoTimer = null; }
      if (splashExitTimer) { clearTimeout(splashExitTimer); splashExitTimer = null; }
      if (splashTrapHandler) {
        document.removeEventListener('keydown', splashTrapHandler, true);
        splashTrapHandler = null;
      }
      overlay.dataset.closing = '1';
      overlay.classList.add('is-exiting');
      AE.unlockBodyScroll('splash');
      splashExitTimer = setTimeout(function () {
        splashExitTimer = null;
        delete overlay.dataset.closing;
        overlay.hidden = true;
        overlay.classList.remove('is-exiting');
        if (splashOpenerEl && document.contains(splashOpenerEl) && typeof splashOpenerEl.focus === 'function') {
          try { splashOpenerEl.focus(); } catch (_) {}
        }
        splashOpenerEl = null;
      }, 280);
    }
    splashDismissFn = dismissSplash;

    splashTrapHandler = makeTabTrapHandler(overlay, dismissSplash);
    document.addEventListener('keydown', splashTrapHandler, true);

    var enterBtn = document.getElementById('ae-splash-enter-btn');
    if (enterBtn) {
      enterBtn.addEventListener('click', dismissSplash);
      if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(function () {
          if (!overlay.hidden) { try { enterBtn.focus({ preventScroll: true }); } catch (_) { try { enterBtn.focus(); } catch (__) {} } }
        });
      } else {
        try { enterBtn.focus(); } catch (_) {}
      }
    }
    if (!splashBackdropBound) {
      splashBackdropBound = true;
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay && typeof splashDismissFn === 'function') splashDismissFn();
      });
    }
    splashAutoTimer = setTimeout(dismissSplash, 3600);
    return true;
  };

  AE.openSheet = function (title, html, onMount) {
    var overlay = document.getElementById('ae-sheet-overlay');
    var titleEl = document.getElementById('ae-sheet-title');
    var bodyEl = document.getElementById('ae-sheet-body');
    if (!overlay || !bodyEl) return;
    var wasOpen = !overlay.hidden;
    var sheetPreSbw = Math.max(0, (global.innerWidth || 0) - (document.documentElement.clientWidth || 0));
    if (!wasOpen) {
      sheetOpenerEl = (typeof HTMLElement !== 'undefined' && document.activeElement instanceof HTMLElement) ? document.activeElement : null;
    }
    if (titleEl) titleEl.textContent = title || '';
    bodyEl.innerHTML = html || '';
    overlay.hidden = false;
    syncScrollLock(sheetPreSbw);
    if (!wasOpen) AE.pushHistoryStep('sheet');
    if (sheetTrapHandler) {
      document.removeEventListener('keydown', sheetTrapHandler, true);
      sheetTrapHandler = null;
    }
    var sheetDialog = document.getElementById('ae-sheet') || overlay;
    sheetTrapHandler = makeTabTrapHandler(sheetDialog, function () { AE.closeSheet(); });
    document.addEventListener('keydown', sheetTrapHandler, true);
    if (typeof onMount === 'function') {
      try { onMount(bodyEl, overlay); } catch (_) {}
    }
    var sheetClose = document.getElementById('ae-sheet-close');
    if (sheetClose && (!sheetDialog.contains(document.activeElement) || document.activeElement === document.body)) {
      if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(function () {
          if (!overlay.hidden) { try { sheetClose.focus({ preventScroll: true }); } catch (_) { try { sheetClose.focus(); } catch (__) {} } }
        });
      } else {
        try { sheetClose.focus(); } catch (_) {}
      }
    }
  };

  AE.closeSheet = function (opts) {
    var overlay = document.getElementById('ae-sheet-overlay');
    if (!overlay || overlay.hidden) return false;
    overlay.hidden = true;
    if (sheetTrapHandler) {
      document.removeEventListener('keydown', sheetTrapHandler, true);
      sheetTrapHandler = null;
    }
    syncScrollLock();
    if (!(opts && opts.silentHistory)) AE.popHistoryStep(1);
    if (sheetOpenerEl && document.contains(sheetOpenerEl) && typeof sheetOpenerEl.focus === 'function') {
      try { sheetOpenerEl.focus(); } catch (_) {}
    }
    sheetOpenerEl = null;
    return true;
  };

  function syncOverlayThemeDots() {
    var dots = document.querySelectorAll('[data-ae-theme-pick], [data-theme-pick]');
    for (var i = 0; i < dots.length; i++) {
      var t = dots[i].getAttribute('data-theme-pick') || dots[i].getAttribute('data-ae-theme-pick');
      var active = t === AE.state.theme;
      dots[i].classList.toggle('active', active);
      dots[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  AE.openDrawer = function () {
    AE.closeBrandMenu();
    var overlay = document.getElementById('ae-drawer-overlay');
    var drawer = document.getElementById('ae-drawer');
    if (!overlay || !drawer) return;
    var drawerPreSbw = Math.max(0, (global.innerWidth || 0) - (document.documentElement.clientWidth || 0));
    drawer.setAttribute('aria-label', AE.t('App Menu', 'ایپ مینو'));

    var authApi = global.AEAuth || null;
    var authUser = (authApi && typeof authApi.getUser === 'function') ? authApi.getUser() : null;
    var urCls = AE.isUr() ? ' ae-ur' : '';
    var inbCntNow = getCombinedInboxUnreadCount();
    var groups = buildSidePanelGroups();

    function renderDrawerItem(r) {
      var extraAttr = r.helpAttr ? ' data-ae-open-help="1"' : '';
      var routeAttr = r.route ? ' data-drawer-route="' + AE.esc(r.route) + '"' : ' data-drawer-action="' + AE.esc(r.action || '') + '"';
      var focusAttr = (r.params && r.params.focusPane) ? ' data-focus-pane="' + AE.esc(r.params.focusPane) + '"' : '';
      var trailHtml = '';
      if (r.inboxBadge) {
        trailHtml = '<span class="ae-bay-nav-badge" data-ae-inbox-badge="1" aria-hidden="true"' + (inbCntNow > 0 ? '' : ' hidden') + '>' + (inbCntNow > 9 ? '9+' : inbCntNow) + '</span>';
      } else if (r.versionPill) {
        trailHtml = '<span class="ae-rail-ver-pill" dir="ltr">' + AE.esc(r.versionPill) + '</span>';
      } else {
        trailHtml = '<span class="ae-muted" style="display:inline-flex;">' + ICONS.chevron + '</span>';
      }
      return (
        '<button type="button" class="ae-drawer-item' + (r.active ? ' is-active' : '') + urCls + '"' + routeAttr + focusAttr + extraAttr + (r.active ? ' aria-current="page"' : '') + '>' +
          '<span style="color:var(--accent);display:inline-flex;flex:0 0 auto;">' + (ICONS[r.icon] || '') + '</span>' +
          '<span style="flex:1 1 auto;min-width:0;text-align:start;">' + AE.esc(AE.t(r.en, r.ur)) + '</span>' +
          trailHtml +
        '</button>'
      );
    }

    var groupsHtml = groups.map(function (grp, idx) {
      return (idx > 0 ? '<div class="ae-drawer-divider" role="separator"></div>' : '') +
        '<div class="ae-drawer-group" data-side-group="' + AE.esc(grp.id) + '">' +
          grp.items.map(renderDrawerItem).join('') +
        '</div>';
    }).join('');

    var rawProfName = AE.state.profile && typeof AE.state.profile.name === 'string' ? AE.state.profile.name.trim() : '';
    var customProfName = (rawProfName && rawProfName !== 'Seeker of Ihsan') ? rawProfName : '';
    var drawerHeaderHtml = '';
    if (authUser) {
      var drawerIsFemale = Boolean(typeof authApi.isFemaleSaalik === 'function' && authApi.isFemaleSaalik(authUser));
      var drawerRawAv = !drawerIsFemale
        ? ((authUser.photoUploaded && authUser.photoUrl) ? authUser.photoUrl : (authUser.avatarVerified ? authUser.avatarUrl : ''))
        : '';
      var drawerAvatarSrc = (drawerRawAv && typeof authApi.resolveAvatarUrl === 'function')
        ? authApi.resolveAvatarUrl(drawerRawAv)
        : '';
      var drawerDisplayName = authUser.displayName || customProfName || AE.t('Al-Ehsan', 'الاحسان');
      drawerHeaderHtml =
        '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
          (drawerAvatarSrc
            ? '<img id="ae-drawer-avatar-img" src="' + AE.esc(drawerAvatarSrc) + '" alt="' + AE.esc(drawerDisplayName) + '" width="40" height="40" style="width:40px;height:40px;border-radius:999px;object-fit:cover;flex:0 0 auto;border:2px solid var(--success,#15803d);box-shadow:0 2px 6px rgba(0,0,0,0.22);">'
            : '<img src="icons/icon-192.png" alt="" width="36" height="36" style="width:36px;height:36px;border-radius:10px;object-fit:cover;flex:0 0 auto;box-shadow:0 2px 6px rgba(0,0,0,0.28),0 0 0 1px rgba(212,169,77,0.45);" aria-hidden="true">') +
          '<div style="min-width:0;">' +
            '<div style="font-size:0.98rem;font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
              '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:175px;">' + AE.esc(drawerDisplayName) + '</span>' +
            '</div>' +
            (authUser.email
              ? '<div class="ae-muted" style="font-size:0.76rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><bdi dir="ltr">' + AE.esc(authUser.email) + '</bdi></div>'
              : '') +
          '</div>' +
        '</div>';
    } else {
      var drawerSub = customProfName ? AE.t('Assalamu Alaikum, ' + customProfName, customProfName) : '';
      drawerHeaderHtml =
        '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
          '<img src="icons/icon-192.png" alt="" width="36" height="36" style="width:36px;height:36px;border-radius:10px;object-fit:cover;flex:0 0 auto;box-shadow:0 2px 6px rgba(0,0,0,0.28),0 0 0 1px rgba(212,169,77,0.45);" aria-hidden="true">' +
          '<div style="min-width:0;">' +
            '<div style="font-size:1.05rem;font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
              (AE.isUr()
                ? '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.3rem;line-height:1.45;color:var(--text);">الْإِحْسَانُ</span>'
                : '<span>Al-Ehsan</span>') +
            '</div>' +
            (drawerSub ? '<div class="ae-muted" style="font-size:0.78rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + AE.esc(drawerSub) + '</div>' : '') +
          '</div>' +
        '</div>';
    }

    var drawerLogoutHtml = authUser
      ? '<button type="button" id="ae-drawer-logout-btn" class="ae-btn ae-btn-outline ae-btn-sm' + urCls + '" style="width:100%;margin-top:10px;min-height:46px;justify-content:center;gap:8px;">' +
          '' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon : function(){return '';})('logout', 18) + '' +
          '<span>' + AE.esc(AE.t('Sign Out', 'سائن آؤٹ')) + '</span>' +
        '</button>'
      : '';

    drawer.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 4px 10px;">' +
        drawerHeaderHtml +
        '<button type="button" class="ae-icon-btn" id="ae-drawer-close" aria-label="' + AE.esc(AE.t('Close Menu', 'مینو بند کریں')) + '">✕</button>' +
      '</div>' +
      renderSidePanelTopControlsHtml('drawer') +
      '<div class="ae-drawer-divider"></div>' +
      '<div>' + groupsHtml + '</div>' +
      '<div class="ae-drawer-divider"></div>' +
      '<div style="padding:4px 6px 8px;">' +
        drawerLogoutHtml +
        '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);display:flex;flex-direction:column;align-items:flex-start;gap:6px;">' +
          '<img src="' + (AE.state.theme === 'dark-luxury' ? 'icons/jamia_logo_full_white.png' : 'icons/jamia_logo_full_dark.png') + '" alt="Jamia Abi Hurairah" style="height:28px;width:auto;display:block;max-width:100%;" loading="lazy">' +
          '<div class="ae-muted" style="font-size:0.74rem;">&copy; ' + AE.esc(AE.t('Copyright Jamia Abi Hurairah', 'جملہ حقوق محفوظ: جامعہ ابی ہریرہ')) + ' &middot; v' + AE.VERSION + '</div>' +
        '</div>' +
      '</div>';

    var wasOpen = !overlay.hidden;
    if (!wasOpen) {
      var ae = document.activeElement;
      drawerOpenerEl = (typeof HTMLElement !== 'undefined' && ae instanceof HTMLElement && ae !== document.body && ae !== document.documentElement) ? ae : document.getElementById('ae-btn-menu');
    }
    var backdrop = document.getElementById('ae-drawer-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'ae-drawer-backdrop';
      backdrop.className = 'ae-drawer-backdrop';
      backdrop.setAttribute('aria-hidden', 'true');
      backdrop.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;inset:0;z-index:0;background:var(--scrim,rgba(0,0,0,0.48));';
      overlay.insertBefore(backdrop, drawer);
    }
    overlay.style.background = 'transparent';
    backdrop.hidden = false;
    overlay.hidden = false;
    syncScrollLock(drawerPreSbw);
    if (!wasOpen) AE.pushHistoryStep('drawer');
    var menuBtn = document.getElementById('ae-btn-menu');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');

    if (drawerTrapHandler) {
      document.removeEventListener('keydown', drawerTrapHandler, true);
      drawerTrapHandler = null;
    }
    drawerTrapHandler = function (e) {
      if (overlay.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        AE.closeDrawer();
        return;
      }
      if (e.key !== 'Tab') return;
      var focusables = Array.prototype.slice.call(
        drawer.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter(function (el) {
        return !el.hidden && el.offsetParent !== null;
      });
      if (!focusables.length) {
        e.preventDefault();
        return;
      }
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      var active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !drawer.contains(active)) {
          e.preventDefault();
          try { last.focus(); } catch (_) {}
        }
      } else if (active === last || !drawer.contains(active)) {
        e.preventDefault();
        try { first.focus(); } catch (_) {}
      }
    };
    document.addEventListener('keydown', drawerTrapHandler, true);

    var closeBtn = document.getElementById('ae-drawer-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', AE.closeDrawer);
      if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(function () {
          if (!overlay.hidden) { try { closeBtn.focus({ preventScroll: true }); } catch (_) { try { closeBtn.focus(); } catch (__) {} } }
        });
      } else {
        try { closeBtn.focus(); } catch (_) {}
      }
    }

    drawer.querySelectorAll('[data-drawer-route], [data-drawer-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var rt = btn.getAttribute('data-drawer-route');
        var act = btn.getAttribute('data-drawer-action');
        var focusPane = btn.getAttribute('data-focus-pane');
        AE.closeDrawer();
        if (rt) {
          AE.navigate(rt, focusPane ? { focusPane: focusPane } : {});
          return;
        }
        if (act === '__help__') return;
        if (act === '__flag__') openReporter();
      });
    });

    drawer.querySelectorAll('[data-side-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        AE.setTheme(btn.getAttribute('data-side-theme'));
        if (!overlay.hidden) AE.openDrawer();
      });
    });

    drawer.querySelectorAll('[data-side-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        AE.setLang(AE.isUr() ? 'en' : 'ur');
        if (!overlay.hidden) AE.openDrawer();
      });
    });

    var drawerAvImg = document.getElementById('ae-drawer-avatar-img');
    if (drawerAvImg) {
      drawerAvImg.addEventListener('error', function () {
        drawerAvImg.src = 'icons/icon-192.png';
      }, { once: true });
    }

    var drawerLogoutBtn = document.getElementById('ae-drawer-logout-btn');
    if (drawerLogoutBtn && authApi && typeof authApi.logout === 'function') {
      drawerLogoutBtn.addEventListener('click', function () {
        AE.closeDrawer();
        authApi.logout(false);
      });
    }
    syncOverlayThemeDots();
  };

  function buildThemeDot(themeId) {
    var m = THEME_META[themeId];
    var active = AE.state.theme === themeId;
    var label = AE.t(m.en, m.ur);
    return (
      '<button type="button" data-ae-theme-pick="' + themeId + '" class="' + (active ? 'active' : '') + '" ' +
        'aria-label="' + AE.esc(label) + '" title="' + AE.esc(label) + '" aria-pressed="' + (active ? 'true' : 'false') + '" ' +
        'style="min-width:48px;min-height:48px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;border:2px solid ' + (active ? 'var(--accent)' : 'transparent') + ';">' +
        '<span class="ae-swatch-dot" style="background:' + m.dotBg + ';border-color:' + m.dotRing + ';box-shadow:inset 0 0 0 4px ' + m.dotBg + ', inset 0 0 0 10px ' + m.dotRing + ';"></span>' +
      '</button>'
    );
  }

  AE.closeDrawer = function (opts) {
    var overlay = document.getElementById('ae-drawer-overlay');
    if (!overlay || overlay.hidden) return false;
    overlay.hidden = true;
    var backdrop = document.getElementById('ae-drawer-backdrop');
    if (backdrop) backdrop.hidden = true;
    if (drawerTrapHandler) {
      document.removeEventListener('keydown', drawerTrapHandler, true);
      drawerTrapHandler = null;
    }
    syncScrollLock();
    var menuBtn = document.getElementById('ae-btn-menu');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (!(opts && opts.silentHistory)) AE.popHistoryStep(1);
    var restoreEl = (drawerOpenerEl && drawerOpenerEl !== document.body && drawerOpenerEl !== document.documentElement && document.contains(drawerOpenerEl)) ? drawerOpenerEl : menuBtn;
    if (restoreEl && document.contains(restoreEl) && typeof restoreEl.focus === 'function') {
      try { restoreEl.focus(); } catch (_) {}
    }
    drawerOpenerEl = null;
    return true;
  };

  AE.openBrandMenu = function () {
    var menu = document.getElementById('ae-brand-menu');
    if (!menu) return;
    if (!menu.hidden) {
      AE.closeBrandMenu();
      return;
    }

    var isDark = AE.state.theme === 'dark-luxury';
    var jamiaLogo = isDark ? 'icons/jamia_logo_emblem_white.png' : 'icons/jamia_logo_emblem_dark.png';

    brandMenuOpenerEl = (typeof HTMLElement !== 'undefined' && document.activeElement instanceof HTMLElement && document.activeElement !== document.body)
      ? document.activeElement
      : document.getElementById('ae-brand-trigger');

    menu.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 8px 6px;">' +
        '<span style="font-size:0.86rem;font-weight:700;color:var(--accent);">' + AE.esc(AE.t('Al-Ehsan', 'الاحسان')) + '</span>' +
        '<button type="button" class="ae-icon-btn" id="ae-bm-close" style="min-width:44px;min-height:44px;" aria-label="' + AE.esc(AE.t('Close', 'بند کریں')) + '">✕</button>' +
      '</div>' +
      '<button type="button" class="ae-brand-menu-item" role="menuitem" data-bm="home">' + ICONS.star8 + '<span>' + AE.esc(AE.t('Home', 'ہوم')) + '</span></button>' +
      '<button type="button" class="ae-brand-menu-item" role="menuitem" data-bm="lang">' +
        '<span class="ae-badge ae-badge-gold">' + (AE.isUr() ? 'EN' : 'اردو') + '</span>' +
        '<span>' + AE.esc(AE.t('Switch to Urdu (اردو)', 'انگریزی میں تبدیل کریں')) + '</span>' +
      '</button>' +
      '<div class="ae-drawer-divider"></div>' +
      '<div style="padding:2px 6px 6px;display:flex;gap:6px;flex-wrap:wrap;">' +
        VALID_THEMES.map(function (th) {
          var active = AE.state.theme === th ? ' active' : '';
          return '<button type="button" class="ae-chip' + active + '" style="min-height:40px;padding:0 10px;font-size:0.76rem;" data-ae-theme-pick="' + th + '">' + AE.esc(AE.t(THEME_META[th].en, THEME_META[th].ur)) + '</button>';
        }).join('') +
      '</div>' +
      '<button type="button" class="ae-brand-menu-item" role="menuitem" data-bm="senior">' +
        '<span class="ae-badge ' + (AE.state.seniorMode ? 'ae-badge-emerald' : 'ae-badge-gold') + '">' + (AE.state.seniorMode ? AE.t('ON', 'آن') : AE.t('OFF', 'آف')) + '</span>' +
        '<span>' + AE.esc(AE.t('Large Text', 'بڑی تحریر')) + '</span>' +
      '</button>' +
      ((!global.AEFeatures || global.AEFeatures.isVisible('help_center'))
        ? '<button type="button" class="ae-brand-menu-item" role="menuitem" data-bm="help">' + ICONS.help + '<span>' + AE.esc(global.AEFeatures ? global.AEFeatures.getTitle('help_center', 'Help', 'مدد') : AE.t('Help', 'مدد')) + '</span></button>'
        : '') +
      ((!global.AEFeatures || global.AEFeatures.isVisible('issue_reporter'))
        ? '<button type="button" class="ae-brand-menu-item" role="menuitem" data-bm="flag">' + ICONS.flag + '<span>' + AE.esc(global.AEFeatures ? global.AEFeatures.getTitle('issue_reporter', 'Report Issue', 'غلطی بتائیں') : AE.t('Report Issue', 'غلطی بتائیں')) + '</span></button>'
        : '') +
      '<button type="button" class="ae-brand-menu-item" role="menuitem" data-bm="settings">' + ICONS.settings + '<span>' + AE.esc(AE.t('Settings', 'ترتیبات')) + '</span></button>' +
      '<div class="ae-drawer-divider"></div>' +
      '<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;font-size:0.76rem;color:var(--text-muted);">' +
        '<img src="' + jamiaLogo + '" alt="Jamia Abi Hurairah" width="24" height="24" loading="lazy">' +
        '<span>' + AE.esc(AE.t('Jamia Abi Hurairah', 'جامعہ ابی ہریرہ')) + '</span>' +
      '</div>';

    menu.hidden = false;
    AE.lockBodyScroll('brand-menu');
    AE.pushHistoryStep('brand-menu');
    var trigger = document.getElementById('ae-brand-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');

    if (brandMenuTrapHandler) {
      document.removeEventListener('keydown', brandMenuTrapHandler, true);
      brandMenuTrapHandler = null;
    }
    brandMenuTrapHandler = makeTabTrapHandler(menu, function () { AE.closeBrandMenu(); });
    document.addEventListener('keydown', brandMenuTrapHandler, true);

    var cBtn = document.getElementById('ae-bm-close');
    if (cBtn) {
      cBtn.addEventListener('click', AE.closeBrandMenu);
      try { cBtn.focus(); } catch (_) {}
    }

    menu.querySelectorAll('[data-ae-theme-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        AE.setTheme(b.getAttribute('data-ae-theme-pick'));
        AE.closeBrandMenu();
      });
    });

    menu.querySelectorAll('[data-bm]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-bm');
        AE.closeBrandMenu();
        if (act === 'home') AE.navigate('home');
        else if (act === 'lang') AE.setLang(AE.isUr() ? 'en' : 'ur');
        else if (act === 'senior') AE.setSeniorMode(!AE.state.seniorMode);
        else if (act === 'help') openHelpCenter();
        else if (act === 'flag') openReporter();
        else if (act === 'settings') AE.navigate('settings');
      });
    });
  };

  AE.closeBrandMenu = function (opts) {
    var menu = document.getElementById('ae-brand-menu');
    if (!menu || menu.hidden) return false;
    menu.hidden = true;
    if (brandMenuTrapHandler) {
      document.removeEventListener('keydown', brandMenuTrapHandler, true);
      brandMenuTrapHandler = null;
    }
    AE.unlockBodyScroll('brand-menu');
    var trigger = document.getElementById('ae-brand-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    if (!(opts && opts.silentHistory)) AE.popHistoryStep(1);
    var restoreEl = (brandMenuOpenerEl && document.contains(brandMenuOpenerEl)) ? brandMenuOpenerEl : trigger;
    if (restoreEl && typeof restoreEl.focus === 'function') {
      try { restoreEl.focus(); } catch (_) {}
    }
    brandMenuOpenerEl = null;
    return true;
  };

  AE.openWuduGate = function (reason, onAllow) {
    var modal = document.getElementById('ae-wudu-modal');
    if (!modal) return;
    wuduCallback = typeof onAllow === 'function' ? onAllow : null;
    modal.classList.add('ae-wudu-atmos');

    var renderGate = function () {
      modal.innerHTML =
        '<div class="ae-wudu-card" role="dialog" aria-modal="true" aria-label="' + AE.esc(AE.t('Wudu Reminder', 'وضو کی یاددہانی')) + '" data-theme="dark-luxury">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:10px;">' +
            '<button type="button" class="ae-lang-pill" id="ae-wudu-lang" style="color:#e5b863;min-height:44px;" aria-label="' + AE.esc(AE.t('EN / اردو - Switch Language', 'EN / اردو - زبان تبدیل کریں')) + '">EN / <span lang="ur" dir="rtl">اردو</span></button>' +
            '<button type="button" class="ae-icon-btn" id="ae-wudu-skip" style="color:#f5efe0;" aria-label="' + AE.esc(AE.t('Close', 'بند کریں')) + '">✕</button>' +
          '</div>' +
          '<div class="ae-wudu-medallion" aria-hidden="true">' +
            '<div class="ae-wudu-medallion-core">' + ICONS.taharat + '</div>' +
          '</div>' +
          '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:1.55rem;line-height:1.8;color:#f3d796;margin-bottom:4px;">لَا يَمَسُّهٗۤ إِلَّا الْمُطَهَّرُوْنَ</div>' +
          '<div style="font-size:0.72rem;' + (AE.isUr() ? 'letter-spacing:0;font-weight:400;text-transform:none;' : 'letter-spacing:0.1em;font-weight:700;text-transform:uppercase;') + 'color:rgba(229,184,99,0.85);margin-bottom:4px;">' + AE.esc(AE.t('SURAH AL-WAQIAH 56:79', 'سورۃ الواقعہ 56:79')) + '</div>' +
          '<h2 style="margin:0 0 8px;font-size:1.35rem;color:#ffffff;">' + AE.esc(AE.t('Enter with Wudu', 'وضو کے ساتھ داخل ہوں')) + '</h2>' +
          '<p style="margin:0 0 14px;font-size:0.88rem;color:rgba(245,239,224,0.82);line-height:1.6;">' +
            AE.esc(AE.t(
              'Confirm you have Wudu before reading the Qur\'an, or open Duas and Zikr.',
              'قرآنِ کریم پڑھنے سے پہلے وضو کی تصدیق کریں، یا دعائیں اور ذکر کھولیں۔'
            )) +
          '</p>' +
          '<div class="ae-wudu-twin">' +
            '<button type="button" class="ae-tile" id="ae-wudu-yes" style="background:linear-gradient(160deg,#124938,#0c3126);border-color:#e5b863;color:#ffffff;min-height:112px;">' +
              '<span class="ae-tile-icon" style="background:rgba(229,184,99,0.18);color:#e5b863;">' + ICONS.quran + '</span>' +
              '<span class="ae-tile-title" style="color:#ffffff;">' + AE.esc(AE.t('I Have Wudu', 'میں باوضو ہوں')) + '</span>' +
              '<span class="ae-tile-sub" style="color:rgba(255,255,255,0.82);">' + AE.esc(AE.t('Open Full Qur\'an', 'مکمل قرآنِ کریم کھولیں')) + '</span>' +
            '</button>' +
            '<button type="button" class="ae-tile" id="ae-wudu-no" style="background:#142428;border-color:rgba(229,184,99,0.28);color:#f5efe0;min-height:112px;">' +
              '<span class="ae-tile-icon" style="background:rgba(229,184,99,0.14);color:#e5b863;">' + ICONS.duas + '</span>' +
              '<span class="ae-tile-title" style="color:#f5efe0;">' + AE.esc(AE.t('Duas & Zikr', 'دعائیں اور ذکر')) + '</span>' +
              '<span class="ae-tile-sub" style="color:rgba(245,239,224,0.75);">' + AE.esc(AE.t('Continue without Wudu', 'بغیر وضو جاری رکھیں')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>';

      var langBtn = document.getElementById('ae-wudu-lang');
      if (langBtn) {
        langBtn.addEventListener('click', function () {
          AE.setLang(AE.isUr() ? 'en' : 'ur', { rerender: false });
          renderGate();
          var nextLang = document.getElementById('ae-wudu-lang');
          if (nextLang) { try { nextLang.focus(); } catch (_) {} }
        });
      }
      var skipBtn = document.getElementById('ae-wudu-skip');
      if (skipBtn) skipBtn.addEventListener('click', AE.closeWuduGate);

      var yesBtn = document.getElementById('ae-wudu-yes');
      if (yesBtn) {
        yesBtn.addEventListener('click', function () {
          var cb = wuduCallback;
          AE.session.wuduCleared = true;
          AE.session.purityMode = 'full';
          AE.closeWuduGate();
          if (cb) cb();
        });
      }
      var noBtn = document.getElementById('ae-wudu-no');
      if (noBtn) {
        noBtn.addEventListener('click', function () {
          AE.session.purityMode = 'dua-only';
          AE.closeWuduGate();
          AE.navigate('duas');
        });
      }
    };

    var wasOpen = !modal.hidden;
    var wuduPreSbw = Math.max(0, (global.innerWidth || 0) - (document.documentElement.clientWidth || 0));
    if (!wasOpen) {
      wuduOpenerEl = (typeof HTMLElement !== 'undefined' && document.activeElement instanceof HTMLElement && document.activeElement !== document.body)
        ? document.activeElement
        : null;
    }
    renderGate();
    modal.hidden = false;
    syncScrollLock(wuduPreSbw);
    if (!wasOpen) AE.pushHistoryStep('wudu-gate');
    if (wuduTrapHandler) {
      document.removeEventListener('keydown', wuduTrapHandler, true);
      wuduTrapHandler = null;
    }
    wuduTrapHandler = makeTabTrapHandler(modal, function () { AE.closeWuduGate(); });
    document.addEventListener('keydown', wuduTrapHandler, true);
    var firstYes = document.getElementById('ae-wudu-yes');
    if (firstYes) { try { firstYes.focus(); } catch (_) {} }
  };

  AE.closeWuduGate = function (opts) {
    var modal = document.getElementById('ae-wudu-modal');
    if (!modal || modal.hidden) return false;
    modal.hidden = true;
    if (wuduTrapHandler) {
      document.removeEventListener('keydown', wuduTrapHandler, true);
      wuduTrapHandler = null;
    }
    syncScrollLock();
    wuduCallback = null;
    if (!(opts && opts.silentHistory)) AE.popHistoryStep(1);
    if (wuduOpenerEl && document.contains(wuduOpenerEl) && typeof wuduOpenerEl.focus === 'function') {
      try { wuduOpenerEl.focus(); } catch (_) {}
    }
    wuduOpenerEl = null;
    return true;
  };

  function openHelpCenter() {
    if (global.AlEhsanHelp && typeof global.AlEhsanHelp.open === 'function') {
      global.AlEhsanHelp.open();
    } else {
      AE.toast(AE.t('Help is loading...', 'مدد کھل رہی ہے...'));
      AE.loadScriptTag('js/al_ehsan_help.js').then(function () {
        if (global.AlEhsanHelp && typeof global.AlEhsanHelp.open === 'function') {
          global.AlEhsanHelp.open();
        }
      }).catch(function () {});
    }
  }

  function openReporter() {
    if (global.AEFeatures && !global.AEFeatures.isVisible('issue_reporter')) return;
    if (global.AE_REPORTER && typeof global.AE_REPORTER.open === 'function') {
      global.AE_REPORTER.open();
    } else {
      AE.toast(AE.t('Opening issue form...', 'رپورٹ فارم کھل رہا ہے...'));
      AE.loadScriptTag('js/al_ehsan_reporter.js').then(function () {
        if (global.AE_REPORTER && typeof global.AE_REPORTER.open === 'function') {
          global.AE_REPORTER.open();
        }
      }).catch(function () {});
    }
  }

  // =========================================================================
  // STRICT LIFO UNIFIED BACK & HARDWARE VOLUME KEY HANDLERS
  // =========================================================================
  function handleBackStep(fromPopState) {
    if (document.documentElement && document.documentElement.classList.contains('ae-auth-locked')) {
      return false;
    }
    if (global.AE_REPORTER && typeof global.AE_REPORTER.isOpen === 'function' && global.AE_REPORTER.isOpen()) {
      if (typeof global.AE_REPORTER.handleBack === 'function') global.AE_REPORTER.handleBack(fromPopState);
      else if (typeof global.AE_REPORTER.close === 'function') global.AE_REPORTER.close();
      return true;
    }
    if (global.AlEhsanHelp && typeof global.AlEhsanHelp.isOpen === 'function' && global.AlEhsanHelp.isOpen()) {
      if (typeof global.AlEhsanHelp.handleBack === 'function') global.AlEhsanHelp.handleBack(fromPopState);
      else if (typeof global.AlEhsanHelp.close === 'function') global.AlEhsanHelp.close();
      return true;
    }
    if (global.AEWazifaStudio && typeof global.AEWazifaStudio.handleBack === 'function' && global.AEWazifaStudio.handleBack(fromPopState)) {
      return true;
    }
    if (isOverlayOpen('ae-splash-overlay')) {
      AE.closeSplash();
      return true;
    }
    if (isOverlayOpen('ae-wudu-modal')) {
      AE.closeWuduGate({ silentHistory: Boolean(fromPopState) });
      return true;
    }
    if (isOverlayOpen('ae-sheet-overlay')) {
      AE.closeSheet({ silentHistory: Boolean(fromPopState) });
      return true;
    }
    if (isOverlayOpen('ae-brand-menu')) {
      AE.closeBrandMenu({ silentHistory: Boolean(fromPopState) });
      return true;
    }
    if (isOverlayOpen('ae-drawer-overlay')) {
      AE.closeDrawer({ silentHistory: Boolean(fromPopState) });
      return true;
    }
    if (typeof activeBackHandler === 'function') {
      try {
        if (activeBackHandler(Boolean(fromPopState))) return true;
      } catch (_) {}
    }
    if (AE.back()) {
      return true;
    }
    return false;
  }

  Object.defineProperty(AE, 'currentRoute', {
    configurable: true,
    enumerable: true,
    get: function () {
      return AE.navStack.length ? AE.navStack[AE.navStack.length - 1].route : 'home';
    }
  });

  global.handleAndroidBack = function () {
    return Boolean(handleBackStep(false));
  };

  global.handleAndroidVolumeDown = function () {
    var cur = AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : null;
    if (
      cur &&
      cur.route === 'zikr-tasbeeh' &&
      AE.state.zikr &&
      AE.state.zikr.volKey &&
      typeof AE.tasbeehIncrement === 'function'
    ) {
      AE.tasbeehIncrement();
      return true;
    }
    return false;
  };

  global.onAppPause = function () {
    aeWakePaused = true;
    try { if (typeof AE.syncScreenAwake === 'function') AE.syncScreenAwake(false); } catch (_) {}
    try {
      AE.stopAudio();
    } catch (_) {}
    try {
      if (global.AEWazifaStudio && typeof global.AEWazifaStudio.pause === 'function') {
        global.AEWazifaStudio.pause();
      }
    } catch (_) {}
    try {
      if (global.AEBayanaat && typeof global.AEBayanaat.pausePlayback === 'function') {
        global.AEBayanaat.pausePlayback();
      }
    } catch (_) {}
  };

  global.onAppResume = function () {
    aeWakePaused = false;
    aeLastNativeKeepOn = null;
    try { if (typeof AE.syncScreenAwake === 'function') AE.syncScreenAwake(); } catch (_) {}
    try {
      document.dispatchEvent(new CustomEvent('ae:app-resume'));
    } catch (_) {}
  };

  // =========================================================================
  // HELPER: LAST SURAH META LOOKUP
  // =========================================================================
  function getSurahMeta(id) {
    var num = parseInt(id, 10) || 67;
    var list = global.QURAN_META && Array.isArray(global.QURAN_META.surahs) ? global.QURAN_META.surahs : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === num) return list[i];
    }
    return { id: num, name_en: 'Al-Mulk', name_ur: 'الملک', name_ar: 'الملك', verses: 30 };
  }

  // =========================================================================
  // DAILY AYAH / DUA WHISPER (7 VERIFIED HANAFI DUAL-MADD PASSAGES)
  // =========================================================================
  var DAILY_WHISPERS = [
    {
      kickerEn: 'Dua of the Day · Al-Anbiya 21:87',
      kickerUr: 'آج کی دعا · سورۃ الانبیاء 21:87',
      ar: 'لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ سُبْحَانَكَ إِنِّيْ كُنْتُ مِنَ الظَّالِمِيْنَ',
      en: 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
      ur: 'تیرے سوا کوئی معبود نہیں، تو پاک ہے، بے شک میں ہی قصوروار ہوں۔',
      route: 'quran-reader',
      params: { surah: 21, ayah: 87 }
    },
    {
      kickerEn: 'Ayah of the Day · Al-Baqarah 2:201',
      kickerUr: 'آج کی آیت · سورۃ البقرہ 2:201',
      ar: 'رَبَّنَاۤ اٰتِنَا فِي الدُّنْيَا حَسَنَةً وَّفِي الْاٰخِرَةِ حَسَنَةً وَّقِنَا عَذَابَ النَّارِ',
      en: 'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
      ur: 'اے ہمارے رب! ہمیں دنیا میں بھی بھلائی عطا فرما اور آخرت میں بھی بھلائی، اور ہمیں آگ کے عذاب سے بچا لے۔',
      route: 'quran-reader',
      params: { surah: 2, ayah: 201 }
    },
    {
      kickerEn: 'Ayah of the Day · Ar-Ra\'d 13:28',
      kickerUr: 'آج کی آیت · سورۃ الرعد 13:28',
      ar: 'أَلَا بِذِكْرِ اللّٰهِ تَطْمَئِنُّ الْقُلُوْبُ',
      en: 'Unquestionably, by the remembrance of Allah hearts are assured.',
      ur: 'خبردار! اللہ کے ذکر ہی سے دلوں کو اطمینان نصیب ہوتا ہے۔',
      route: 'quran-reader',
      params: { surah: 13, ayah: 28 }
    },
    {
      kickerEn: 'Ayah of the Day · Ash-Sharh 94:5-6',
      kickerUr: 'آج کی آیت · سورۃ الم نشرح 94:5-6',
      ar: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
      en: 'For indeed, with hardship comes ease. Indeed, with hardship comes ease.',
      ur: 'پس یقیناً مشکل کے ساتھ آسانی ہے۔ بے شک مشکل کے ساتھ آسانی ہے۔',
      route: 'quran-reader',
      params: { surah: 94, ayah: 5 }
    },
    {
      kickerEn: 'Ayah of the Day · Al-Baqarah 2:152',
      kickerUr: 'آج کی آیت · سورۃ البقرہ 2:152',
      ar: 'فَاذْكُرُوْنِيْۤ أَذْكُرْكُمْ وَاشْكُرُوْا لِيْ وَلَا تَكْفُرُوْنِ',
      en: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
      ur: 'پس تم مجھے یاد کرو میں تمہیں یاد کروں گا، اور میرا شکر ادا کرو اور میری ناشکری نہ کرو۔',
      route: 'quran-reader',
      params: { surah: 2, ayah: 152 }
    },
    {
      kickerEn: 'Ayah of the Day · Taha 20:114',
      kickerUr: 'آج کی آیت · سورۃ طٰہٰ 20:114',
      ar: 'وَقُلْ رَّبِّ زِدْنِيْ عِلْمًا',
      en: 'And say: My Lord, increase me in knowledge.',
      ur: 'اور دعا کرو کہ اے میرے رب! میرے علم میں اضافہ فرما۔',
      route: 'quran-reader',
      params: { surah: 20, ayah: 114 }
    },
    {
      kickerEn: 'Dua of the Day · Al-Furqan 25:74',
      kickerUr: 'آج کی دعا · سورۃ الفرقان 25:74',
      ar: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيّٰتِنَا قُرَّةَ أَعْيُنٍ وَّاجْعَلْنَا لِلْمُتَّقِيْنَ إِمَامًا',
      en: 'Our Lord, grant us from among our spouses and offspring comfort to our eyes, and make us a leader for the righteous.',
      ur: 'اے ہمارے رب! ہمیں ہماری بیویوں اور اولاد کی طرف سے آنکھوں کی ٹھنڈک عطا فرما اور ہمیں پرہیزگاروں کا پیشوا بنا۔',
      route: 'quran-reader',
      params: { surah: 25, ayah: 74 }
    }
  ];

  // =========================================================================
  // HOME DIRECTORY & QUICK ACCESS CATALOG (SLIDES 7, 8, 9)
  // =========================================================================
  var HOME_DEFAULT_QUICK_ACCESS = ['mamulat_muraqaba', 'hundi', 'mamulat_report', 'inbox'];

  function getHomeQuickAccessGroups() {
    var mamulatTitleEn = (AE.state.mamulatLabel && AE.state.mamulatLabel.trim()) || "5 Naqshbandi Ma'mulat";
    var mamulatTitleUr = (AE.state.mamulatLabel && AE.state.mamulatLabel.trim()) || '۵ نقشبندی معمولات';
    return [
      {
        id: 'quran', fid: 'quran', en: 'Quran', ur: 'قرآنِ کریم',
        items: [
          { id: 'quran', fid: 'quran', en: 'Quran Hub', ur: 'قرآنِ کریم ہب', route: 'quran' },
          { id: 'quran_surahs', fid: 'quran_surahs', en: '114 Surahs', ur: '۱۱۴ سورتیں', route: 'quran-surahs' },
          { id: 'quran_paras', fid: 'quran_paras', en: '30 Paras & 7 Manzils', ur: '۳۰ پارے اور ۷ منازل', route: 'quran-paras' },
          { id: 'quran_mushaf', fid: 'quran_mushaf', en: '15-Line Mushaf', ur: '۱۵ سطری مصحف', route: 'quran-mushaf' },
          { id: 'quran_bookmarks', fid: 'quran_bookmarks', en: 'Bookmarks & Khatm', ur: 'نشانیاں اور ختم', route: 'quran-bookmarks' },
          { id: 'quran_tafsir', fid: 'quran_tafsir', en: 'Tafsir & Hifz', ur: 'تفسیر اور حفظ', route: 'quran-tafsir' },
          { id: 'quran_qaida', fid: 'quran_qaida', en: 'Noorani Qaidah', ur: 'نورانی قاعدہ', route: 'quran-qaida' }
        ]
      },
      {
        id: 'salat', fid: 'salat', en: 'Salat & Saum', ur: 'نماز اور صوم',
        items: [
          { id: 'salat_timings', fid: 'salat_timings', en: 'Prayer Timings', ur: 'اوقاتِ نماز', route: 'salat-timings' },
          { id: 'salat_inflight', fid: 'salat_inflight', en: 'In-Flight Namaz', ur: 'دورانِ پرواز نماز', route: 'salat-inflight' },
          { id: 'salat_qibla', fid: 'salat_qibla', en: 'Qibla Compass', ur: 'قبلہ کمپاس', route: 'salat-qibla' },
          { id: 'salat_masjid', fid: 'salat_masjid', en: 'Masjid Near Me', ur: 'قریبی مساجد', route: 'salat-masjid' },
          { id: 'salat_hijri', fid: 'salat_hijri', en: 'Hijri Calendar & Fasting', ur: 'ہجری کیلنڈر اور روزے', route: 'salat-hijri' },
          { id: 'salat_qaza', fid: 'salat_qaza', en: 'Qaza-e-Umri (Namaz & Fasts)', ur: 'قضائے عمری (نماز و روزہ)', route: 'salat-qaza' }
        ]
      },
      {
        id: 'zikr', fid: 'zikr', en: 'Zikr & Wazaif', ur: 'ذکر و وظائف',
        items: [
          { id: 'zikr_tasbeeh', fid: 'zikr_tasbeeh', en: 'Smart Tasbeeh', ur: 'سمارٹ تسبیح', route: 'zikr-tasbeeh' },
          { id: 'zikr_adaab', fid: 'zikr_adaab', en: 'Adaab-e-Zikr', ur: 'آدابِ ذکر', route: 'zikr-adaab' },
          { id: 'zikr_morning', fid: 'zikr_morning', en: 'Morning Azkar', ur: 'صبح کے اذکار', route: 'zikr-morning' },
          { id: 'zikr_evening', fid: 'zikr_evening', en: 'Evening Azkar', ur: 'شام کے اذکار', route: 'zikr-evening' },
          { id: 'zikr_quranic', fid: 'zikr_quranic', en: 'Quranic Wazaif', ur: 'قرآنی وظائف', route: 'zikr-quranic' },
          { id: 'zikr_misc', fid: 'zikr_misc', en: 'Misc. Zikr & Litanies', ur: 'متفرق اذکار و وظائف', route: 'zikr-misc' },
          { id: 'misc_hizbul_bahr', fid: 'misc_hizbul_bahr', en: 'Hizb-ul-Bahr', ur: 'حزب البحر الشریف', route: 'zikr-misc', params: { tab: 'litanies', slug: 'hizbul-bahr' } },
          { id: 'misc_salat_tasbih', fid: 'misc_salat_tasbih', en: 'Salat-ul-Tasbih', ur: 'صلوٰۃ التسبیح', route: 'zikr-misc', params: { tab: 'litanies', slug: 'salat-ul-tasbih' } },
          { id: 'misc_dua_saifi', fid: 'misc_dua_saifi', en: 'Dua-e-Saifi', ur: 'دعائے سیفی', route: 'zikr-misc', params: { tab: 'litanies', slug: 'dua-e-saifi' }, mashaikhOnly: true },
          { id: 'khatm_khwajagan', fid: 'tasbiyat_tab_khwajagan', en: "Khatm-e-Jami' Khwajagan", ur: 'ختمِ جمیع خواجگان', route: 'zikr-misc', params: { tab: 'litanies', slug: 'khatm-khwajagan' }, mashaikhOnly: true },
          { id: 'khatmat_sharifah', fid: 'tasbiyat_tab_khatmat', en: 'Khatmat-e-Sharifah', ur: 'ختماتِ شریفہ', route: 'zikr-misc', params: { tab: 'litanies', slug: 'khatmat-sharifah' } },
          { id: 'shajrah_tayyibah', fid: 'rabt_shajrah', en: 'Shajrah Tayyibah', ur: 'شجرۂ طیبہ', route: 'zikr-misc', params: { tab: 'litanies', slug: 'shajrah-tayyibah' } },
          { id: 'misc_tab_names', fid: 'misc_tab_names', en: '99 Names of Allah', ur: '۹۹ اسماء الحسنیٰ', route: 'zikr-misc', params: { tab: 'names' } },
          { id: 'misc_tab_studio', fid: 'misc_tab_studio', en: 'Wazifa Studio', ur: 'وظیفہ اسٹوڈیو', route: 'zikr-misc', params: { tab: 'studio' } }
        ]
      },
      {
        id: 'duas', fid: 'duas', en: 'Masnoon Duas', ur: 'مسنون دعائیں',
        items: [
          { id: 'duas_daily', fid: 'duas_daily', en: 'Daily Routines', ur: 'روزمرہ کی دعائیں', route: 'duas-cat', params: { cat: 'daily' } },
          { id: 'duas_worship', fid: 'duas_worship', en: 'Worship & Masjid', ur: 'عبادت اور مسجد', route: 'duas-cat', params: { cat: 'worship' } },
          { id: 'duas_travel', fid: 'duas_travel', en: 'Travel & Safar', ur: 'سفر اور سواری', route: 'duas-cat', params: { cat: 'travel' } },
          { id: 'duas_social', fid: 'duas_social', en: 'Social & Home', ur: 'سماجی و مواقع', route: 'duas-cat', params: { cat: 'social' } },
          { id: 'duas_protection', fid: 'duas_protection', en: 'Protection & Relief', ur: 'حفاظت و پریشانی', route: 'duas-cat', params: { cat: 'protection' } },
          { id: 'duas_misc', fid: 'duas_misc', en: 'Misc. Duas & Kalimas', ur: 'متفرق دعائیں و کلمات', route: 'duas-cat', params: { cat: 'misc' } }
        ]
      },
      {
        id: 'masaail', fid: 'masaail', en: 'Masaail (Hanafi)', ur: 'مسائل (حنفی)',
        items: [
          { id: 'masaail_aqaaid', fid: 'masaail_aqaaid', en: 'Aqaaid', ur: 'عقائد و ایمان', route: 'masaail-cat', params: { cat: 'aqaaid' } },
          { id: 'masaail_taharat', fid: 'masaail_taharat', en: 'Taharat', ur: 'طہارت و پاکی', route: 'masaail-cat', params: { cat: 'taharat' } },
          { id: 'masaail_salat', fid: 'masaail_salat', en: 'Salat Masaail', ur: 'مسائلِ نماز', route: 'masaail-cat', params: { cat: 'salat' } },
          { id: 'masaail_tijarat', fid: 'masaail_tijarat', en: 'Tijarat & Mulazimat', ur: 'تجارت و ملازمت', route: 'masaail-cat', params: { cat: 'tijarat' } },
          { id: 'masaail_fasting', fid: 'masaail_fasting', en: 'Fasting & Ramadan', ur: 'روزہ و اعتکاف', route: 'masaail-cat', params: { cat: 'fasting' } },
          { id: 'masaail_misc', fid: 'masaail_misc', en: 'Misc. Masaail', ur: 'متفرق مسائل', route: 'masaail-cat', params: { cat: 'misc' } }
        ]
      },
      {
        id: 'mamulat', fid: 'mamulat', en: mamulatTitleEn, ur: mamulatTitleUr, hide: Boolean(AE.state.hideMamulat),
        items: [
          { id: 'mamulat_muraqaba', fid: 'mamulat_muraqaba', en: 'Muraqaba', ur: 'مراقبہ', route: 'mamulat-muraqaba' },
          { id: 'mamulat_tasbiyat', fid: 'mamulat_tasbiyat', en: 'Morning/Evening Tasbiyat', ur: 'صبح و شام تسبیحات', route: 'mamulat-tasbiyat' },
          { id: 'mamulat_tilawat', fid: 'mamulat_tilawat', en: 'Daily Tilawat', ur: 'روزانہ تلاوت', route: 'mamulat-tilawat' },
          { id: 'mamulat_wuquf', fid: 'mamulat_wuquf', en: 'Wuquf-e-Qalbi', ur: 'وقوفِ قلبی', route: 'mamulat-wuquf' },
          { id: 'mamulat_rabt', fid: 'mamulat_rabt', en: 'Rabt-e-Shaikh', ur: 'ربطِ شیخ', route: 'mamulat-rabt' },
          { id: 'mamulat_report', fid: 'mamulat_report', en: 'My Report / Digital Parchi', ur: 'میری رپورٹ / ڈیجیٹل پرچی', route: 'mamulat-report' },
          { id: 'mamulat_card', fid: 'mamulat_card', en: "Ma'mulat Card (PDF)", ur: 'معمولات کارڈ (PDF)', route: 'mamulat-card' }
        ]
      },
      {
        id: 'majlis', fid: 'majlis_near_me', en: 'Majlis / Shaik Near Me', ur: 'قریبی مجلس / شیخ',
        items: [
          { id: 'majlis_shaik', fid: 'majlis_shaik', en: 'Shaik / Khulafa Near Me', ur: 'قریبی شیخ و خلفاء', route: 'majlis-shaik' },
          { id: 'majlis_finder', fid: 'majlis_finder', en: 'Majlis Near Me', ur: 'قریبی مجالسِ ذکر', route: 'majlis-finder' },
          { id: 'sulooq_faqs', fid: 'sulooq_faqs', en: 'Saalik FAQs', ur: 'سالکین کے سوالات', route: 'sulooq-faqs' },
          { id: 'sulooq_ask', fid: 'sulooq_ask', en: 'Ask a Question (Sulooq)', ur: 'سوال پوچھیں (سلوک)', route: 'sulooq-ask' },
          { id: 'majlis_khidmat', fid: 'majlis_khidmat', en: 'Khidmat / Volunteer', ur: 'خدمت / رضاکار', route: 'majlis-khidmat' }
        ]
      },
      {
        id: 'hundi', fid: 'hundi', en: 'Digital Hundi & Zakaat', ur: 'ڈیجیٹل ہنڈی اور زکوٰۃ',
        items: [
          { id: 'hundi', fid: 'hundi', en: 'Digital Hundi', ur: 'ڈیجیٹل ہنڈی', route: 'hundi', params: { tab: 'hundi' } },
          { id: 'hundi_zakaat', fid: 'hundi_zakaat', en: 'Zakaat Calculator', ur: 'زکوٰۃ کیلکولیٹر', route: 'hundi', params: { tab: 'zakaat' } },
          { id: 'hundi_history_tabs', fid: 'hundi_history_tabs', en: 'Transfers & Receipts', ur: 'منتقلی اور رسیدیں', route: 'hundi', params: { tab: 'transfers' } }
        ]
      },
      {
        id: 'bayanaat', fid: 'bayanaat', en: 'Bayanaat', ur: 'بیانات',
        items: [
          { id: 'bayanaat_home', fid: 'bayanaat_home', en: 'Bayanaat Home', ur: 'بیانات ہوم', route: 'bayanaat', params: { tab: 'home' } },
          { id: 'bayanaat_videos', fid: 'bayanaat_videos', en: 'Full Videos', ur: 'مکمل بیانات', route: 'bayanaat', params: { tab: 'videos' } },
          { id: 'bayanaat_shorts', fid: 'bayanaat_shorts', en: 'Short Clips', ur: 'مختصر کلپس', route: 'bayanaat-shorts' },
          { id: 'bayanaat_live', fid: 'bayanaat_live', en: 'Live Majalis', ur: 'لائیو مجالس', route: 'bayanaat', params: { tab: 'live' } },
          { id: 'bayanaat_playlists', fid: 'bayanaat_playlists', en: 'Series & Playlists', ur: 'سلسلے', route: 'bayanaat', params: { tab: 'playlists' } },
          { id: 'bayanaat_library', fid: 'bayanaat_library', en: 'Saved Library', ur: 'محفوظ فہرست', route: 'bayanaat', params: { tab: 'library' } }
        ]
      },
      {
        id: 'announcements', fid: 'announcements', en: 'Announcements', ur: 'اعلانات',
        items: [
          { id: 'announcements', fid: 'announcements', en: 'All Announcements', ur: 'تمام اعلانات', route: 'announcements' },
          { id: 'announcements_cat_majlis', fid: 'announcements_cat_majlis', en: 'Majlis & Events', ur: 'مجالس و پروگرام', route: 'announcements', params: { filter: 'majlis' } },
          { id: 'announcements_cat_khankah', fid: 'announcements_cat_khankah', en: 'Khanqah & Madrasa', ur: 'خانقاہ و مدرسہ', route: 'announcements', params: { filter: 'khankah' } },
          { id: 'announcements_cat_safar', fid: 'announcements_cat_safar', en: 'Safar & Notices', ur: 'اسفار و اطلاعات', route: 'announcements', params: { filter: 'safar' } }
        ]
      },
      {
        id: 'books', fid: 'books', en: 'Books', ur: 'کتبِ حضرت',
        items: [
          { id: 'books', fid: 'books', en: 'All Books', ur: 'تمام کتب', route: 'books' },
          { id: 'books_popular', fid: 'books_popular', en: 'Most Popular Books', ur: 'مقبول ترین کتب', route: 'books', params: { filter: 'popular' } },
          { id: 'books_bookmarks', fid: 'books_bookmarks', en: 'Saved Books', ur: 'محفوظ کتب', route: 'books', params: { filter: 'saved' } }
        ]
      },
      {
        id: 'personal', fid: '', en: 'Personal & Tools', ur: 'ذاتی اور سہولیات', isToolsGroup: true,
        items: [
          { id: 'inbox', fid: 'inbox', en: 'My Message Inbox', ur: 'میرا پیغام ان باکس', route: 'inbox', params: { focusPane: 'messages' } },
          { id: 'inbox_receipts', fid: 'inbox', en: 'My Payment Receipts', ur: 'ادائیگی کی رسیدیں', route: 'inbox', params: { focusPane: 'receipts' } },
          { id: 'personal_diary', fid: 'personal_diary', en: 'My Personal Diary', ur: 'میری ذاتی ڈائری', route: 'personal-diary' },
          { id: 'our_services', fid: 'our_services', en: 'Our Services', ur: 'ہماری خدمات', route: 'our-services' },
          { id: 'search', fid: 'search', en: 'App Search', ur: 'ایپ تلاش', route: 'search' },
          { id: 'offline_manager', fid: 'offline_manager', en: 'Offline Files', ur: 'آف لائن مواد', route: 'offline-manager' },
          { id: 'profile', fid: '', en: 'My Profile', ur: 'میری پروفائل', route: 'profile' },
          { id: 'settings', fid: '', en: 'Settings', ur: 'ترتیبات', route: 'settings' }
        ]
      }
    ];
  }

  function isQuickAccessItemAllowed(item, groupFid, F) {
    if (!item) return false;
    if (item.mashaikhOnly && !AE.isMashaikhAccess()) return false;
    if (F) {
      if (groupFid && !F.isVisible(groupFid)) return false;
      if (item.fid && !F.isVisible(item.fid)) return false;
    }
    return true;
  }

  function getHomeCategoryTilesAndList() {
    var F = global.AEFeatures || null;
    var q = AE.state.quran || {};
    var khatmPages = Number(q.khatmPagesRead) || 0;
    var tasbeehToday = Number((AE.state.zikr && AE.state.zikr.totalToday) || 0);
    var mamulatTitleEn = (AE.state.mamulatLabel && AE.state.mamulatLabel.trim()) || "5 Naqshbandi Ma'mulat";
    var mamulatTitleUr = (AE.state.mamulatLabel && AE.state.mamulatLabel.trim()) || '۵ نقشبندی معمولات';

    var activeAnnCount = (global.AEAnnouncements && typeof global.AEAnnouncements.getActiveAnnouncements === 'function')
      ? global.AEAnnouncements.getActiveAnnouncements().length
      : 0;
    var hasHundiPending = Boolean(
      global.AEHundi &&
      typeof global.AEHundi.getPendingBalance === 'function' &&
      typeof global.AEHundi.getPendingBalanceFormatted === 'function' &&
      global.AEHundi.getPendingBalance() > 0
    );
    var hundiPendingText = hasHundiPending ? global.AEHundi.getPendingBalanceFormatted() : '';

    var majlisFid = (F && typeof F.getMeta === 'function' && F.getMeta('majlis'))
      ? 'majlis'
      : 'majlis_near_me';

    var tiles = [
      {
        fid: 'quran', route: 'quran', pillar: 'quran', icon: 'quran',
        en: 'Quran', ur: 'قرآنِ کریم',
        subEn: 'Mushaf, Tafsir & Noorani Qaidah', subUr: 'مصحف، تفسیر اور نورانی قاعدہ',
        metricEn: khatmPages > 0 ? (khatmPages + '/610') : '',
        metricUr: khatmPages > 0 ? (khatmPages + '/610 صفحات') : ''
      },
      {
        fid: 'salat', route: 'salat', pillar: 'salat', icon: 'salat',
        en: 'Salat & Saum', ur: 'نماز اور صوم',
        subEn: 'Timings, Qibla & Qaza', subUr: 'اوقات، قبلہ اور قضا',
        metricEn: '', metricUr: ''
      },
      {
        fid: 'zikr', route: 'zikr', pillar: 'zikr', icon: 'zikr',
        en: 'Zikr & Wazaif', ur: 'ذکر و وظائف',
        subEn: 'Tasbeeh, Azkar & Wird', subUr: 'تسبیح، اذکار اور وظائف',
        metricEn: tasbeehToday > 0 ? ('Tasbeeh · ' + tasbeehToday) : '',
        metricUr: tasbeehToday > 0 ? ('تسبیح · ' + tasbeehToday) : ''
      },
      {
        fid: 'duas', route: 'duas', pillar: 'duas', icon: 'duas',
        en: 'Masnoon Duas', ur: 'مسنون دعائیں',
        subEn: 'Daily Routine & Protection', subUr: 'روزمرہ اور حفاظت',
        metricEn: '', metricUr: ''
      },
      {
        fid: 'masaail', route: 'masaail', pillar: 'masaail', icon: 'masaail',
        en: 'Masaail (Hanafi)', ur: 'مسائل (حنفی)',
        subEn: 'Hanafi Fiqh', subUr: 'حنفی فقہ',
        metricEn: '', metricUr: ''
      },
      {
        fid: 'mamulat', route: 'mamulat', pillar: 'mamulat', icon: 'mamulat',
        en: mamulatTitleEn, ur: mamulatTitleUr,
        subEn: "Naqshbandi Ma'mulat & Asbaq", subUr: 'نقشبندی معمولات اور اسباق',
        metricEn: '', metricUr: '',
        hide: Boolean(AE.state.hideMamulat)
      },
      {
        fid: majlisFid, route: 'majlis-near-me', pillar: 'majlis', icon: 'majlis',
        en: 'Majlis / Shaik Near Me', ur: 'قریبی مجلس / شیخ',
        subEn: 'Majalis, FAQs & Khidmat', subUr: 'مجالس، سوالات اور خدمت',
        metricEn: '', metricUr: ''
      },
      {
        fid: 'hundi', route: 'hundi', pillar: 'hundi', icon: 'hundi',
        en: 'Digital Hundi & Zakaat', ur: 'ڈیجیٹل ہنڈی اور زکوٰۃ',
        subEn: 'Daily Sadaqa & Zakat Calculator', subUr: 'روزانہ صدقہ اور زکوٰۃ کیلکولیٹر',
        metricEn: hundiPendingText, metricUr: hundiPendingText,
        hundiBadge: true, deferredMetric: true
      },
      {
        fid: 'bayanaat', route: 'bayanaat', pillar: 'bayanaat', icon: 'bayanaat',
        en: 'Bayanaat', ur: 'بیانات',
        subEn: 'YouTube Channel of Hazrath DB & Reminders', subUr: 'حضرت دامت برکاتہم کا یوٹیوب چینل اور بیانات',
        metricEn: '', metricUr: '',
        bayBadge: true
      },
      {
        fid: 'announcements', route: 'announcements', pillar: 'announcements', icon: 'announcements',
        en: 'Announcements', ur: 'اعلانات',
        subEn: 'Majalis, Khanqah & Important', subUr: 'مجالس، خانقاہ اور اہم اعلانات',
        metricEn: activeAnnCount > 0 ? (activeAnnCount + ' Active') : '',
        metricUr: activeAnnCount > 0 ? (activeAnnCount + ' فعال') : '',
        annBadge: true, deferredMetric: true
      },
      {
        fid: 'books', route: 'books', pillar: 'books', icon: 'books',
        en: 'Books', ur: 'کتبِ حضرت',
        subEn: 'Hazrath Peer Zulfiqar DB', subUr: 'حضرت پیر ذوالفقار دامت برکاتہم',
        metricEn: ((global.AEBooks && typeof global.AEBooks.getPublishedCount === 'function') ? global.AEBooks.getPublishedCount() : 4) + ' Books',
        metricUr: ((global.AEBooks && typeof global.AEBooks.getPublishedCount === 'function') ? global.AEBooks.getPublishedCount() : 4) + ' کتب'
      }
    ].filter(function (t) { return !t.hide; });

    if (F) {
      var hasV2Catalog = Boolean(typeof F.getMeta === 'function' && (F.getMeta('majlis') || F.getMeta('majlis_near_me')));
      var cfgObj = typeof F.getConfig === 'function' ? F.getConfig() : null;
      var hasCustomOrder = Boolean(hasV2Catalog || (cfgObj && Number(cfgObj.revision) > 1));
      if (hasCustomOrder) {
        tiles = F.applyList(tiles, 'fid');
      } else {
        tiles = tiles.filter(function (t) { return !t.fid || F.isVisible(t.fid); });
      }
      tiles = tiles.map(function (t) {
        return Object.assign({}, t, {
          en: F.getTitle(t.fid, t.en, t.ur, { lang: 'en' }),
          ur: F.getTitle(t.fid, t.en, t.ur, { lang: 'ur' }),
          subEn: F.getSubtitle(t.fid, t.subEn, t.subUr, { lang: 'en' }),
          subUr: F.getSubtitle(t.fid, t.subEn, t.subUr, { lang: 'ur' })
        });
      });
    }
    return tiles;
  }

  function hasHundiEntryToday(today) {
    try {
      if (global.AEHundi && typeof global.AEHundi.hasAddedToday === 'function') {
        return Boolean(global.AEHundi.hasAddedToday());
      }
      var entries = AE.state && AE.state.hundi && Array.isArray(AE.state.hundi.entries) ? AE.state.hundi.entries : [];
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        if (!e) continue;
        var dtStr = String(e.date || e.day || e.createdAt || '').slice(0, 10);
        if (dtStr === today) return true;
      }
    } catch (_) {}
    return false;
  }

  function isRabtaDoneThisMonth(today) {
    var ym = String(today || todayIso()).slice(0, 7);
    var mam = AE.state && AE.state.mamulat ? AE.state.mamulat : {};
    if (mam.todayDone && mam.todayDone.rabt) return true;
    var hist = Array.isArray(mam.rabtaHistory) ? mam.rabtaHistory : [];
    for (var i = 0; i < hist.length; i++) {
      var item = hist[i];
      var dStr = typeof item === 'string'
        ? item
        : String((item && (item.date || item.sentAt || item.createdAt || item.at)) || '');
      if (dStr.slice(0, 7) === ym) return true;
    }
    var dayHist = mam.history && typeof mam.history === 'object' ? mam.history : {};
    var keys = Object.keys(dayHist);
    for (var k = 0; k < keys.length; k++) {
      if (keys[k].slice(0, 7) === ym && dayHist[keys[k]] && dayHist[keys[k]].rabt) return true;
    }
    return false;
  }

  function renderHomeRemindersInto(panelEl, snap) {
    if (!panelEl) return;
    var urCls = AE.isUr() ? ' ae-ur' : '';
    var F = global.AEFeatures || null;
    var s = snap || (global.AENamazWidget && typeof global.AENamazWidget.getSnapshot === 'function' ? global.AENamazWidget.getSnapshot() : null);
    var w = (s && s.windows) || {};
    var solar = (s && s.solar) || {};
    var now = Date.now();
    var today = todayIso();

    var items = [];
    // Always-on Heart / Dil medallion for Wuquf-e-Qalbi
    if (!F || F.isVisible('mamulat_wuquf')) {
      items.push({
        id: 'wuquf',
        alwaysOn: true,
        isHeart: true,
        en: 'Do Wuquf-e-Qalbi',
        ur: 'وقوفِ قلبی کریں',
        subEn: 'Turn your heart towards Allah',
        subUr: 'دل کو ذکرِ الٰہی کی طرف متوجہ کریں',
        route: 'mamulat-wuquf'
      });
    }

    var canSalat = !F || F.isVisible('salat_timings');
    if (canSalat && w.ishraq !== null && w.duhaEnd !== null && now >= w.ishraq && now < w.duhaEnd) {
      items.push({
        id: 'ishraq',
        blinking: true,
        en: 'Ishraaq / Chasht',
        ur: 'اشراق / چاشت',
        subEn: 'Nafl window open now',
        subUr: 'نفل نماز کا بابرکت وقت',
        route: 'salat-timings'
      });
    }
    if (canSalat && w.maghrib !== null && w.isha !== null && now >= w.maghrib && now < w.isha) {
      items.push({
        id: 'awwabeen',
        blinking: true,
        en: 'Awwabeen',
        ur: 'نمازِ اوابین',
        subEn: '6 rakats after Maghrib',
        subUr: 'مغرب کے بعد ۶ رکعت نفل',
        route: 'salat-timings'
      });
    }
    var inTahajjud = (
      (w.fajr !== null && w.ydayTahajjudStart !== null && now < w.fajr && now >= w.ydayTahajjudStart) ||
      (w.tahajjudStart !== null && w.tomorrowFajr !== null && now >= w.tahajjudStart && now < w.tomorrowFajr)
    );
    if (canSalat && inTahajjud) {
      items.push({
        id: 'tahajjud',
        blinking: true,
        en: 'Tahajjud',
        ur: 'نمازِ تہجد',
        subEn: 'Last third of the night',
        subUr: 'رات کا آخری پہر',
        route: 'salat-timings'
      });
    }
    if (
      Boolean(s && s.isFriday) &&
      !(solar && solar.makruh) &&
      w.ishraq !== null && w.sunsetMakruhStart !== null &&
      now >= w.ishraq && now < w.sunsetMakruhStart &&
      (!F || F.isVisible('misc_salat_tasbih'))
    ) {
      items.push({
        id: 'salat_tasbih',
        blinking: true,
        en: 'Salat-ul-Tasbih (Friday)',
        ur: 'صلوٰۃ التسبیح (جمعہ)',
        subEn: 'Recommended Friday prayer',
        subUr: 'جمعہ کے دن مسنون نفل',
        route: 'zikr-misc',
        params: { tab: 'litanies', slug: 'salat-ul-tasbih' }
      });
    }
    var sadaqaClickedToday = Boolean(AE.state.home && AE.state.home.sadaqaClickedDate === today);
    if (
      w.fajr !== null && w.sunrise !== null &&
      now >= w.fajr && now < w.sunrise &&
      !sadaqaClickedToday &&
      !hasHundiEntryToday(today) &&
      (!F || F.isVisible('hundi'))
    ) {
      items.push({
        id: 'sadaqa',
        blinking: true,
        isSadaqa: true,
        en: 'Give Sadaqa',
        ur: 'صبح کا صدقہ دیں',
        subEn: 'Morning charity in Digital Hundi',
        subUr: 'ڈیجیٹل ہنڈی میں صبح کا صدقہ',
        route: 'hundi'
      });
    }
    if (
      w.fajr !== null && w.duhaEnd !== null &&
      now >= w.fajr && now < w.duhaEnd &&
      !(AE.state.zikr && AE.state.zikr.morningDone) &&
      (!F || F.isVisible('zikr_morning'))
    ) {
      items.push({
        id: 'morning_azkar',
        blinking: true,
        en: 'Do Morning Azkar',
        ur: 'صبح کے اذکار پڑھیں',
        subEn: 'Protection after Fajr',
        subUr: 'فجر کے بعد حفاظت کے اذکار',
        route: 'zikr-morning'
      });
    }
    if (
      w.asr !== null && w.isha !== null &&
      now >= w.asr && now < w.isha &&
      !(AE.state.zikr && AE.state.zikr.eveningDone) &&
      (!F || F.isVisible('zikr_evening'))
    ) {
      items.push({
        id: 'evening_azkar',
        blinking: true,
        en: 'Do Evening Azkar',
        ur: 'شام کے اذکار پڑھیں',
        subEn: 'Evening & night protection',
        subUr: 'شام اور رات کا حصار',
        route: 'zikr-evening'
      });
    }

    var heartSvg =
      '<span class="ae-heart-medallion ae-heart-beat" aria-hidden="true">' +
        '<svg viewBox="0 0 44 40" width="38" height="34" fill="none" aria-hidden="true">' +
          '<path d="M22 37.2C22 37.2 3.5 25.8 3.5 13.6C3.5 7.5 8.1 3 13.8 3C17.4 3 20.4 4.9 22 7.6C23.6 4.9 26.6 3 30.2 3C35.9 3 40.5 7.5 40.5 13.6C40.5 25.8 22 37.2 22 37.2Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="2"/>' +
        '</svg>' +
        '<span class="ae-heart-ar ae-ar" lang="ar" dir="rtl">اللّٰه اللّٰه</span>' +
      '</span>';

    var listHtml = items.map(function (it, idx) {
      var cls = 'ae-rem-item' + (it.blinking ? ' is-active-window ae-rem-pulse' : '') + (it.isHeart ? ' is-heart' : '') + urCls;
      return (
        '<button type="button" class="' + cls + '" data-rem-idx="' + idx + '">' +
          (it.isHeart
            ? heartSvg
            : '<span class="ae-rem-dot" aria-hidden="true"></span>') +
          '<span class="ae-rem-copy">' +
            '<span class="ae-rem-title' + urCls + '">' + AE.esc(AE.t(it.en, it.ur)) + '</span>' +
            '<span class="ae-rem-sub' + urCls + '">' + AE.esc(AE.t(it.subEn, it.subUr)) + '</span>' +
          '</span>' +
        '</button>'
      );
    }).join('');

    panelEl.innerHTML =
      '<div class="ae-rem-panel-head">' +
        '<span class="ae-rem-panel-kicker' + urCls + '">' + AE.esc(AE.t('Live Reminders', 'اس وقت کی یاد دہانیاں')) + '</span>' +
      '</div>' +
      '<div class="ae-rem-list">' + listHtml + '</div>';

    panelEl.querySelectorAll('[data-rem-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-rem-idx'), 10);
        var it = items[idx];
        if (!it) return;
        if (it.isSadaqa) {
          if (!isPlainObject(AE.state.home)) AE.state.home = {};
          AE.state.home.sadaqaClickedDate = todayIso();
          AE.save();
        }
        AE.navigate(it.route, it.params || {});
      });
    });
  }

  function openQuickAccessPickerSheet(onSaved) {
    var F = global.AEFeatures || null;
    var urCls = AE.isUr() ? ' ae-ur' : '';
    var groups = getHomeQuickAccessGroups();
    var currentSel = Array.isArray(AE.state.homeQuickAccess)
      ? AE.state.homeQuickAccess.slice(0, 6)
      : HOME_DEFAULT_QUICK_ACCESS.slice();
    var selectedSet = Object.create(null);
    for (var si = 0; si < currentSel.length; si++) {
      selectedSet[currentSel[si]] = true;
    }

    var filteredGroups = [];
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      if (g.hide) continue;
      if (F && g.fid && !F.isVisible(g.fid)) continue;
      var visItems = g.items.filter(function (it) { return isQuickAccessItemAllowed(it, g.fid, F); });
      if (visItems.length) {
        filteredGroups.push({ id: g.id, en: g.en, ur: g.ur, items: visItems });
      }
    }

    var html =
      '<div class="ae-qa-sheet-wrap">' +
        '<div class="ae-qa-sheet-top">' +
          '<input id="ae-qa-search" class="ae-input" type="search" placeholder="' + AE.esc(AE.t('Search features to pin...', 'فوری رسائی کے لیے تلاش کریں...')) + '" aria-label="' + AE.esc(AE.t('Search shortcuts', 'شارٹ کٹس تلاش کریں')) + '">' +
          '<div class="ae-qa-count-row">' +
            '<span id="ae-qa-counter" class="ae-badge ae-badge-gold' + urCls + '">' + AE.esc(AE.t('Selected: ' + currentSel.length + ' / 6', 'منتخب: ' + currentSel.length + ' / 6')) + '</span>' +
            '<button type="button" id="ae-qa-reset-btn" class="ae-btn ae-btn-ghost ae-btn-sm' + urCls + '">' + AE.esc(AE.t('Reset Defaults', 'اصل بحال کریں')) + '</button>' +
          '</div>' +
        '</div>' +
        '<div id="ae-qa-groups" class="ae-qa-groups">' +
          filteredGroups.map(function (g) {
            return (
              '<div class="ae-qa-group" data-qa-group="' + AE.esc(g.id) + '">' +
                '<div class="ae-qa-group-title' + urCls + '">' + AE.esc(AE.t(g.en, g.ur)) + '</div>' +
                '<div class="ae-qa-checklist">' +
                  g.items.map(function (it) {
                    var checked = Boolean(selectedSet[it.id]);
                    var searchTxt = (it.en + ' ' + it.ur + ' ' + g.en + ' ' + g.ur).toLowerCase();
                    return (
                      '<label class="ae-qa-check-item' + (checked ? ' is-checked' : '') + urCls + '" data-qa-item-wrap="' + AE.esc(it.id) + '" data-qa-search="' + AE.esc(searchTxt) + '">' +
                        '<input type="checkbox" data-qa-cb="' + AE.esc(it.id) + '"' + (checked ? ' checked' : '') + '>' +
                        '<span>' + AE.esc(AE.t(it.en, it.ur)) + '</span>' +
                      '</label>'
                    );
                  }).join('') +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
        '<div class="ae-qa-sheet-foot">' +
          '<button type="button" id="ae-qa-cancel-btn" class="ae-btn ae-btn-outline ae-btn-sm' + urCls + '">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" id="ae-qa-save-btn" class="ae-btn ae-btn-emerald ae-btn-sm' + urCls + '">' + AE.esc(AE.t('Save Quick Access', 'فوری رسائی محفوظ کریں')) + '</button>' +
        '</div>' +
      '</div>';

    AE.openSheet(AE.t('Customize Quick Access (Max 6)', 'فوری رسائی ترتیب دیں (زیادہ سے زیادہ 6)'), html, function (bodyEl) {
      if (!bodyEl) return;
      var orderList = currentSel.slice();
      var counterEl = bodyEl.querySelector('#ae-qa-counter');
      var searchEl = bodyEl.querySelector('#ae-qa-search');

      function syncChecklistUi() {
        if (counterEl) {
          counterEl.textContent = AE.t('Selected: ' + orderList.length + ' / 6', 'منتخب: ' + orderList.length + ' / 6');
        }
        var atLimit = orderList.length >= 6;
        bodyEl.querySelectorAll('[data-qa-cb]').forEach(function (cb) {
          var id = cb.getAttribute('data-qa-cb');
          var isOn = orderList.indexOf(id) !== -1;
          cb.checked = isOn;
          cb.disabled = atLimit && !isOn;
          var wrap = cb.closest ? cb.closest('.ae-qa-check-item') : null;
          if (wrap) {
            wrap.classList.toggle('is-checked', isOn);
            wrap.classList.toggle('is-disabled', atLimit && !isOn);
          }
        });
      }

      bodyEl.querySelectorAll('[data-qa-cb]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          var id = cb.getAttribute('data-qa-cb');
          var idx = orderList.indexOf(id);
          if (cb.checked) {
            if (idx === -1) {
              if (orderList.length >= 6) {
                cb.checked = false;
                AE.toast(AE.t('Maximum 6 Quick Access shortcuts allowed.', 'زیادہ سے زیادہ 6 فوری رسائی بٹن منتخب ہو سکتے ہیں۔'));
                return;
              }
              orderList.push(id);
            }
          } else if (idx !== -1) {
            orderList.splice(idx, 1);
          }
          syncChecklistUi();
        });
      });

      if (searchEl) {
        searchEl.addEventListener('input', function () {
          var q = String(searchEl.value || '').trim().toLowerCase();
          bodyEl.querySelectorAll('.ae-qa-group').forEach(function (grpEl) {
            var anyVis = false;
            grpEl.querySelectorAll('[data-qa-item-wrap]').forEach(function (wrap) {
              var hay = wrap.getAttribute('data-qa-search') || '';
              var show = !q || hay.indexOf(q) !== -1;
              wrap.hidden = !show;
              if (show) anyVis = true;
            });
            grpEl.hidden = !anyVis;
          });
        });
      }

      var resetBtn = bodyEl.querySelector('#ae-qa-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          orderList = HOME_DEFAULT_QUICK_ACCESS.slice();
          syncChecklistUi();
        });
      }
      var cancelBtn = bodyEl.querySelector('#ae-qa-cancel-btn');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { AE.closeSheet(); });
      var saveBtn = bodyEl.querySelector('#ae-qa-save-btn');
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          AE.state.homeQuickAccess = orderList.length ? orderList.slice(0, 6) : HOME_DEFAULT_QUICK_ACCESS.slice();
          AE.save();
          AE.closeSheet();
          AE.toast(AE.t('Quick Access updated.', 'فوری رسائی محفوظ ہو گئی۔'));
          if (typeof onSaved === 'function') onSaved();
        });
      }
      syncChecklistUi();
    });
  }

  // =========================================================================
  // CORE VIEW 1: FLAGSHIP SANCTUARY HOME (SLIDES 7, 8, 9)
  // =========================================================================
  AE.registerView('home', function (container) {
    if (homeRefreshTimer) {
      clearInterval(homeRefreshTimer);
      homeRefreshTimer = null;
    }

    AE.setTopbar({
      title: AE.t('Al-Ehsan', 'الْإِحْسَانُ'),
      productKey: null,
      showSearch: true,
      showLang: true
    });

    AE.checkDailyRollover();
    var F = global.AEFeatures || null;
    var urCls = AE.isUr() ? ' ae-ur' : '';
    var today = todayIso();

    var q = AE.state.quran || {};
    var lastSurah = getSurahMeta(q.lastSurah || 67);
    var resumeLabel = AE.isUr() ? (lastSurah.name_ur || lastSurah.name_en) : lastSurah.name_en;
    var khatmPages = Number(q.khatmPagesRead) || 0;
    var hasStartedQuran = khatmPages > 0 || (q.bookmarks && q.bookmarks.length > 0);
    var resumeVerbEn = hasStartedQuran ? 'Resume ' : 'Read ';
    var resumeVerbUr = hasStartedQuran ? 'جاری رکھیں · ' : 'تلاوت · ';

    var doneMap = (AE.state.mamulat && AE.state.mamulat.todayDone) || {};
    var zikrSt = AE.state.zikr || {};
    var dailyAzkarDone = Boolean(
      zikrSt.morningDone ||
      zikrSt.eveningDone ||
      Object.keys(zikrSt.azkarDone || {}).length > 0 ||
      (AE.state.mamulat && AE.state.mamulat.wazaifDailyLog && AE.state.mamulat.wazaifDailyLog[today])
    );
    var rabtaMonthDone = isRabtaDoneThisMonth(today);

    var showNamaz = !F || F.isVisible('home_namaz_widget');
    var showAyahCrest = !F || F.isVisible('home_ayah_crest');
    var showQuran = !F || F.isVisible('quran');
    var showResumeCard = showQuran && (!F || F.isVisible('home_resume_card'));
    var showQuickAccess = !F || F.isVisible('home_quick_access');
    var showViewToggle = !F || F.isVisible('home_view_toggle');

    var crestTitleText = (F && F.getEntry('home_ayah_crest') && (AE.isUr() ? F.getEntry('home_ayah_crest').subUr : F.getEntry('home_ayah_crest').subEn))
      || AE.t('Indeed, Allah loves the good-doers.', 'بے شک اللہ احسان کرنے والوں سے محبت فرماتا ہے۔');

    var topAyatHeaderHtml = '<h1 id="ae-home-heading" class="ae-sr-only">Al-Ehsan</h1>' + (showAyahCrest
      ? '<div class="ae-home-ayat-h1">' +
          '<button type="button" id="ae-home-ayah-crest" class="ae-home-ayat-btn" title="' + AE.esc(AE.t('Open Surah Al-Baqarah 2:195 in Quran Reader', 'قرآن ریڈر میں سورۃ البقرۃ ۲:۱۹۵ کھولیں')) + '">' +
            '<span class="ae-home-ayat-ar ae-ar" lang="ar" dir="rtl">إِنَّ اللّٰهَ يُحِبُّ الْمُحْسِنِيْنَ</span>' +
            '<span class="ae-home-ayat-meta' + urCls + '">' +
              '<span class="ae-home-ayat-tr' + urCls + '">&ldquo;' + AE.esc(crestTitleText) + '&rdquo;</span>' +
              '<span aria-hidden="true"> &middot; </span>' +
              '<span class="ae-home-ayat-ref' + urCls + '">' + AE.esc(AE.t('2:195', '۲:۱۹۵')) + '</span>' +
            '</span>' +
          '</button>' +
        '</div>'
      : '<div class="ae-home-ayat-h1" style="text-align:center;color:var(--accent);font-size:1.1rem;font-weight:700;margin:0 0 8px;">' +
          (AE.isUr() ? '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.45rem;">الْإِحْسَانُ</span>' : 'Al-Ehsan') +
        '</div>');

    // Determine afternoon vs morning route for Daily Azkar/Wazaif pill
    var snapNow = (global.AENamazWidget && typeof global.AENamazWidget.getSnapshot === 'function')
      ? global.AENamazWidget.getSnapshot()
      : null;
    var isEveningSlot = Boolean(snapNow && snapNow.windows && snapNow.windows.asr !== null && Date.now() >= snapNow.windows.asr);
    var azkarTargetRoute = isEveningSlot ? 'zikr-evening' : 'zikr-morning';

    var statusPills = [
      { fid: 'mamulat_muraqaba', route: 'mamulat-muraqaba', en: 'Muraqaba', ur: 'مراقبہ', done: Boolean(doneMap.muraqaba) },
      { fid: 'mamulat_tasbiyat', route: 'mamulat-tasbiyat', en: 'Morning/Evening Tasbiyat', ur: 'صبح و شام تسبیحات', done: Boolean(doneMap.tasbiyat) },
      { fid: 'mamulat_tilawat',  route: 'mamulat-tilawat',  en: 'Daily Tilaawat', ur: 'روزانہ تلاوت', done: Boolean(doneMap.tilawat) },
      { fid: 'zikr_morning',     route: azkarTargetRoute,   en: 'Daily Azkar/Wazaif', ur: 'روزانہ اذکار و وظائف', done: dailyAzkarDone },
      { fid: 'mamulat_rabt',     route: 'mamulat-rabt',     en: 'Rabta-e-Shaik (Monthly)', ur: 'ربطِ شیخ (ماہانہ)', done: rabtaMonthDone }
    ].filter(function (st) { return !F || F.isVisible(st.fid); });

    var statusPanelHtml =
      '<div id="ae-home-mamulat-status" class="ae-home-status-panel" role="region" aria-label="' + AE.esc(AE.t('Mamulaat Status', 'معمولات کی کیفیت')) + '">' +
        '<div class="ae-rem-panel-head">' +
          '<span class="ae-rem-panel-kicker' + urCls + '">' + AE.esc(AE.t('Mamulaat Status', 'معمولات کی کیفیت')) + '</span>' +
        '</div>' +
        '<div class="ae-status-pills">' +
          statusPills.map(function (st) {
            return (
              '<button type="button" class="ae-status-pill' + (st.done ? ' is-done' : '') + urCls + '" data-status-route="' + AE.esc(st.route) + '">' +
                '<span class="ae-status-check" aria-hidden="true">' + (st.done ? ICONS.check : '') + '</span>' +
                '<span class="ae-status-lbl' + urCls + '">' + AE.esc(AE.t(st.en, st.ur)) + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
      '</div>';

    var remStatusBlockHtml =
      '<div id="ae-home-rem-status" class="ae-home-rem-status">' +
        '<div id="ae-home-reminders-panel" class="ae-home-rem-panel" role="region" aria-label="' + AE.esc(AE.t('Live Reminders', 'اس وقت کی یاد دہانیاں')) + '"></div>' +
        statusPanelHtml +
      '</div>';

    var seniorHero = (AE.state.seniorMode && showQuran && showResumeCard)
      ? '<button type="button" class="ae-btn ae-btn-emerald ae-btn-block" id="ae-senior-resume-btn" style="min-height:66px;margin-bottom:14px;font-size:1rem;">' +
          ICONS.play +
          '<span class="' + urCls.trim() + '">' + AE.esc(AE.t('CONTINUE READING · ' + resumeLabel, 'تلاوت جاری رکھیں · ' + resumeLabel)) + '</span>' +
        '</button>'
      : '';

    var tiles = getHomeCategoryTilesAndList();
    var viewMode = (showViewToggle && AE.state.homeViewMode === 'list') ? 'list' : 'folder';

    var viewToggleHtml = showViewToggle
      ? '<div id="ae-home-view-toggle" class="ae-home-view-toggle-bar">' +
          '<div class="ae-view-seg" role="tablist" aria-label="' + AE.esc(AE.t('Home Display View', 'ہوم اسکرین کا انداز')) + '">' +
            '<button type="button" role="tab" class="ae-view-seg-btn' + (viewMode === 'folder' ? ' is-active' : '') + urCls + '" data-home-view="folder" aria-selected="' + (viewMode === 'folder' ? 'true' : 'false') + '">' +
              ICONS.folderView + '<span>' + AE.esc(AE.t('Folder View', 'فولڈر ویو')) + '</span>' +
            '</button>' +
            '<button type="button" role="tab" class="ae-view-seg-btn' + (viewMode === 'list' ? ' is-active' : '') + urCls + '" data-home-view="list" aria-selected="' + (viewMode === 'list' ? 'true' : 'false') + '">' +
              ICONS.listView + '<span>' + AE.esc(AE.t('List View', 'فہرست ویو')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>'
      : '';

    var spanLastFull = tiles.length > 0 && (tiles.length % 3 === 1);
    var tilesHtml = tiles.map(function (t, idx) {
      var badgeHtml = '';
      if (t.bayBadge) {
        var bayCnt = (global.AEBayanaat && typeof global.AEBayanaat.getUnreadCount === 'function') ? global.AEBayanaat.getUnreadCount() : 0;
        badgeHtml = '<span class="ae-tile-count-badge" data-ae-bay-badge="1"' + (bayCnt > 0 ? '' : ' hidden') + '>' + (bayCnt > 9 ? '9+' : bayCnt) + '</span>';
      } else if (t.annBadge) {
        var annCnt = (global.AEAnnouncements && typeof global.AEAnnouncements.getUnreadCount === 'function') ? global.AEAnnouncements.getUnreadCount() : 0;
        badgeHtml = '<span class="ae-tile-count-badge" data-ae-ann-badge="1"' + (annCnt > 0 ? '' : ' hidden') + '>' + (annCnt > 9 ? '9+' : annCnt) + '</span>';
      } else if (t.hundiBadge) {
        var hCnt = (global.AEHundi && typeof global.AEHundi.getPendingCount === 'function') ? global.AEHundi.getPendingCount() : 0;
        badgeHtml = '<span class="ae-tile-count-badge is-emerald" data-ae-hundi-badge="1"' + (hCnt > 0 ? '' : ' hidden') + '>' + (hCnt > 9 ? '9+' : hCnt) + '</span>';
      }
      var metricText = AE.t(t.metricEn, t.metricUr);
      var metricHtml = metricText
        ? '<span class="ae-tile-metric' + urCls + '">' + AE.esc(metricText) + '</span>'
        : (t.deferredMetric ? '<span class="ae-tile-metric' + urCls + '" hidden></span>' : '');
      var isLastSpan = spanLastFull && idx === tiles.length - 1;
      return (
        '<button type="button" class="ae-tile' + (isLastSpan ? ' is-span-full' : '') + '" style="position:relative;" data-route="' + AE.esc(t.route) + '" data-pillar="' + AE.esc(t.pillar || t.route) + '">' +
          badgeHtml +
          '<span class="ae-tile-icon">' + (ICONS[t.icon] || '') + '</span>' +
          '<span class="ae-tile-title' + urCls + '">' + AE.esc(AE.t(t.en, t.ur)) + '</span>' +
          '<span class="ae-tile-sub' + urCls + '">' + AE.esc(AE.t(t.subEn, t.subUr)) + '</span>' +
          metricHtml +
        '</button>'
      );
    }).join('');

    // Build List View numbered 1..10 categories with all visible sub-items
    var qaGroupsById = Object.create(null);
    var allQaGroups = getHomeQuickAccessGroups();
    for (var gi = 0; gi < allQaGroups.length; gi++) {
      qaGroupsById[allQaGroups[gi].id] = allQaGroups[gi];
    }

    var listSubRoutesMap = Object.create(null);
    var listSubSeq = 0;
    var listViewHtml = tiles.map(function (t, idx) {
      var grp = qaGroupsById[t.pillar] || qaGroupsById[t.route] || null;
      var rawSubs = grp ? grp.items.filter(function (it) { return it.id !== t.pillar && isQuickAccessItemAllowed(it, t.fid, F); }) : [];
      if (F && rawSubs.length) {
        rawSubs = F.applyList(rawSubs, 'fid');
      }
      var subsHtml = rawSubs.map(function (sub) {
        var key = 'lv_' + (++listSubSeq);
        listSubRoutesMap[key] = { route: sub.route, params: sub.params || {} };
        var lbl = (F && sub.fid) ? F.getTitle(sub.fid, sub.en, sub.ur) : AE.t(sub.en, sub.ur);
        return (
          '<button type="button" class="ae-home-list-chip' + urCls + '" data-list-sub="' + key + '">' +
            '<span>' + AE.esc(lbl) + '</span>' +
            '<span class="ae-home-list-chip-arrow" aria-hidden="true">' + ICONS.chevron + '</span>' +
          '</button>'
        );
      }).join('');
      return (
        '<article class="ae-home-list-card" data-pillar="' + AE.esc(t.pillar || t.route) + '">' +
          '<button type="button" class="ae-home-list-head" data-route="' + AE.esc(t.route) + '">' +
            '<span class="ae-home-list-num" dir="ltr">' + (idx + 1) + '</span>' +
            '<span class="ae-home-list-ico" aria-hidden="true">' + (ICONS[t.icon] || '') + '</span>' +
            '<span class="ae-home-list-titles">' +
              '<span class="ae-home-list-title' + urCls + '">' + AE.esc(AE.t(t.en, t.ur)) + '</span>' +
              '<span class="ae-home-list-sub' + urCls + '">' + AE.esc(AE.t(t.subEn, t.subUr)) + '</span>' +
            '</span>' +
            '<span class="ae-muted" aria-hidden="true">' + ICONS.chevron + '</span>' +
          '</button>' +
          (subsHtml ? '<div class="ae-home-list-items">' + subsHtml + '</div>' : '') +
        '</article>'
      );
    }).join('');

    // Build Right Sidebar: Continue Reading + 6-Slot Quick Access with Settings Gear (NO Dua of the Day!)
    var qaItemLookup = Object.create(null);
    for (var qi = 0; qi < allQaGroups.length; qi++) {
      var qg = allQaGroups[qi];
      for (var qj = 0; qj < qg.items.length; qj++) {
        var qit = qg.items[qj];
        qaItemLookup[qit.id] = { item: qit, groupFid: qg.fid };
      }
    }

    var savedQaIds = Array.isArray(AE.state.homeQuickAccess) && AE.state.homeQuickAccess.length
      ? AE.state.homeQuickAccess.slice(0, 6)
      : HOME_DEFAULT_QUICK_ACCESS.slice();
    var qaResolved = [];
    for (var ri = 0; ri < savedQaIds.length; ri++) {
      var entry = qaItemLookup[savedQaIds[ri]];
      if (entry && isQuickAccessItemAllowed(entry.item, entry.groupFid, F)) {
        qaResolved.push(entry.item);
      }
    }
    if (!qaResolved.length) {
      for (var di = 0; di < HOME_DEFAULT_QUICK_ACCESS.length; di++) {
        var defEntry = qaItemLookup[HOME_DEFAULT_QUICK_ACCESS[di]];
        if (defEntry && isQuickAccessItemAllowed(defEntry.item, defEntry.groupFid, F)) {
          qaResolved.push(defEntry.item);
        }
      }
    }

    var sideBlocks = [];
    if (showResumeCard) {
      var customResumeTitle = F && F.getEntry('home_resume_card') && (AE.isUr() ? F.getEntry('home_resume_card').titleUr : F.getEntry('home_resume_card').titleEn);
      sideBlocks.push({
        fid: 'home_resume_card',
        html:
          '<button type="button" class="ae-context-resume ae-home-resume-btn' + urCls + '" id="ae-ctx-resume-btn">' +
            ICONS.play +
            '<span>' + AE.esc(customResumeTitle ? (customResumeTitle + ' · ' + resumeLabel) : AE.t(resumeVerbEn + resumeLabel, resumeVerbUr + resumeLabel)) + '</span>' +
          '</button>'
      });
    }
    if (showQuickAccess) {
      var qaHeading = F ? F.getTitle('home_quick_access', 'Quick Access', 'فوری رسائی') : AE.t('Quick Access', 'فوری رسائی');
      sideBlocks.push({
        fid: 'home_quick_access',
        html:
          '<div class="ae-card ae-side-quick-card" style="padding:12px 14px;display:flex;flex-direction:column;gap:8px;margin-bottom:0;">' +
            '<div class="ae-qa-card-head">' +
              '<div class="ae-qa-card-title' + urCls + '">' + AE.esc(qaHeading) + '</div>' +
              '<button type="button" id="ae-qa-settings-btn" class="ae-qa-gear-btn" aria-label="' + AE.esc(AE.t('Customize Quick Access', 'فوری رسائی ترتیب دیں')) + '" title="' + AE.esc(AE.t('Customize Quick Access', 'فوری رسائی ترتیب دیں')) + '">' +
                ICONS.settings +
              '</button>' +
            '</div>' +
            '<div class="ae-qa-grid">' +
              qaResolved.map(function (it, idx) {
                var lbl = (F && it.fid) ? F.getTitle(it.fid, it.en, it.ur) : AE.t(it.en, it.ur);
                return '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm ae-qa-btn' + urCls + '" data-qa-slot="' + idx + '">' + AE.esc(lbl) + '</button>';
              }).join('') +
            '</div>' +
          '</div>'
      });
    }

    container.innerHTML =
      '<section class="ae-home-bento">' +
        '<div class="ae-home-main">' +
          topAyatHeaderHtml +
          (showNamaz ? '<div id="ae-home-namaz-slot" class="ae-home-namaz-slot"></div>' : '') +
          remStatusBlockHtml +
          seniorHero +
          viewToggleHtml +
          '<div id="ae-home-grid" class="ae-tile-grid"' + (viewMode === 'folder' ? '' : ' hidden') + '>' + tilesHtml + '</div>' +
          '<div id="ae-home-list-view" class="ae-home-list-view"' + (viewMode === 'list' ? '' : ' hidden') + '>' + listViewHtml + '</div>' +
        '</div>' +
        (sideBlocks.length
          ? '<div class="ae-home-side">' + sideBlocks.map(function (b) { return b.html; }).join('') + '</div>'
          : '') +
      '</section>';

    var goResume = function () {
      var mode = (AE.state.quran && AE.state.quran.mode) || 'mushaf15';
      var target = mode === 'mushaf15' ? 'quran-mushaf' : 'quran-reader';
      AE.navigate(target, {
        surah: (AE.state.quran && AE.state.quran.lastSurah) || 67,
        ayah: (AE.state.quran && AE.state.quran.lastAyah) || 1,
        page: (AE.state.quran && AE.state.quran.lastPage) || 562,
        mode: mode
      });
    };

    var crestBtn = document.getElementById('ae-home-ayah-crest');
    if (crestBtn) {
      crestBtn.addEventListener('click', function () {
        AE.navigate('quran-reader', { surah: 2, ayah: 195 });
      });
    }
    var resBtn = document.getElementById('ae-ctx-resume-btn');
    if (resBtn) resBtn.addEventListener('click', goResume);
    var senBtn = document.getElementById('ae-senior-resume-btn');
    if (senBtn) senBtn.addEventListener('click', goResume);

    var qaGearBtn = document.getElementById('ae-qa-settings-btn');
    if (qaGearBtn) {
      qaGearBtn.addEventListener('click', function () {
        openQuickAccessPickerSheet(function () {
          AE.rerender(true);
        });
      });
    }
    container.querySelectorAll('[data-qa-slot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-qa-slot'), 10);
        var it = qaResolved[idx];
        if (it) AE.navigate(it.route, it.params || {});
      });
    });

    container.querySelectorAll('[data-status-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        AE.navigate(btn.getAttribute('data-status-route'));
      });
    });

    container.querySelectorAll('[data-home-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-home-view') === 'list' ? 'list' : 'folder';
        if (AE.state.homeViewMode === mode) return;
        AE.state.homeViewMode = mode;
        AE.save();
        var gridEl = document.getElementById('ae-home-grid');
        var listEl = document.getElementById('ae-home-list-view');
        if (gridEl) gridEl.hidden = mode !== 'folder';
        if (listEl) listEl.hidden = mode !== 'list';
        container.querySelectorAll('[data-home-view]').forEach(function (b) {
          var isAct = b.getAttribute('data-home-view') === mode;
          b.classList.toggle('is-active', isAct);
          b.setAttribute('aria-selected', isAct ? 'true' : 'false');
        });
      });
    });

    container.querySelectorAll('.ae-tile[data-route], .ae-home-list-head[data-route]').forEach(function (tile) {
      tile.addEventListener('click', function () {
        AE.navigate(tile.getAttribute('data-route'));
      });
    });

    container.querySelectorAll('[data-list-sub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var entry = listSubRoutesMap[btn.getAttribute('data-list-sub')];
        if (entry) AE.navigate(entry.route, entry.params);
      });
    });

    var remPanelEl = document.getElementById('ae-home-reminders-panel');
    renderHomeRemindersInto(remPanelEl, snapNow);

    var onNamazSnap = function (ev) {
      var panel = document.getElementById('ae-home-reminders-panel');
      if (!panel) return;
      renderHomeRemindersInto(panel, ev && ev.detail ? ev.detail : null);
    };
    document.addEventListener('ae:namaz-snapshot', onNamazSnap);

    var namazSlot = document.getElementById('ae-home-namaz-slot');
    var namazMountTimer = null;
    if (namazSlot && global.AENamazWidget && typeof global.AENamazWidget.mount === 'function') {
      namazMountTimer = setTimeout(function () {
        namazMountTimer = null;
        if (!document.contains(namazSlot)) return;
        try { global.AENamazWidget.mount(namazSlot); } catch (_) {}
      }, 0);
    }

    homeRefreshTimer = setInterval(function () {
      if (document.hidden) return;
      var panel = document.getElementById('ae-home-reminders-panel');
      if (panel) renderHomeRemindersInto(panel, null);
    }, 30000);

    return function () {
      document.removeEventListener('ae:namaz-snapshot', onNamazSnap);
      if (namazMountTimer) {
        clearTimeout(namazMountTimer);
        namazMountTimer = null;
      }
      if (homeRefreshTimer) {
        clearInterval(homeRefreshTimer);
        homeRefreshTimer = null;
      }
      if (global.AENamazWidget && typeof global.AENamazWidget.unmount === 'function') {
        try { global.AENamazWidget.unmount(); } catch (_) {}
      }
    };
  });

  // =========================================================================
  // CURATED TOPICS REGISTRY (Shared by mod_search.js & Offline Manager)
  // =========================================================================
  var CURATED_TOPICS = [
    { slug: 'manzil-sharif', group: 'zikr', badge: 'Quranic Wazaif', badgeUr: 'قرآنی وظائف', title: 'Manzil Sharif', titleUr: 'منزل شریف', sub: '33 Qur\'anic passages for protection & spiritual shield', subUr: 'حفاظت اور روحانی حصار کی 33 قرآنی آیات', kw: 'manzil sharif protection shield black magic sihr nazar evil eye 33 verses', route: 'zikr-quranic', params: { slug: 'manzil-sharif' } },
    { slug: 'seven-munjiyat', group: 'zikr', badge: 'Quranic Wazaif', badgeUr: 'قرآنی وظائف', title: 'Seven Munjiyat', titleUr: 'آیاتِ منجیات (7 آیات)', sub: '7 verses of deliverance, relief & deep tawakkul', subUr: 'نجات، راحت اور کامل توکل کی 7 قرآنی آیات', kw: 'seven munjiyat 7 ayat deliverance relief tawakkul hardship', route: 'zikr-quranic', params: { slug: 'seven-munjiyat' } },
    { slug: 'forty-rabbana-duas', group: 'zikr', badge: 'Quranic Wazaif', badgeUr: 'قرآنی وظائف', title: '40 Rabbana Duas', titleUr: 'چالیس ربّنا دعائیں', sub: 'Complete 40 Qur\'anic supplications beginning with Rabbana', subUr: 'ربّنا سے شروع ہونے والی مکمل 40 قرآنی دعائیں', kw: '40 forty rabbana duas quranic supplications', route: 'zikr-quranic', params: { slug: 'forty-rabbana-duas' } },
    { slug: 'ayat-e-shifa', group: 'zikr', badge: 'Quranic Wazaif', badgeUr: 'قرآنی وظائف', title: 'Ayat-e-Shifa', titleUr: 'آیاتِ شفا (6 آیات)', sub: '6 Qur\'anic verses of physical and spiritual healing', subUr: 'جسمانی اور روحانی شفا کی 6 قرآنی آیات', kw: 'ayat e shifa healing cure sick illness health 6 verses', route: 'zikr-quranic', params: { slug: 'ayat-e-shifa' } },
    { slug: 'ayat-e-sakina', group: 'zikr', badge: 'Quranic Wazaif', badgeUr: 'قرآنی وظائف', title: 'Ayat-e-Sakina', titleUr: 'آیاتِ سکینہ', sub: 'Verses of divine tranquility and serenity of heart', subUr: 'قلبی اطمینان اور سکونِ باطن کی آیات', kw: 'ayat e sakina sakeena tranquility calm peace anxiety heart', route: 'zikr-quranic', params: { slug: 'ayat-e-sakina' } },
    { slug: 'ayat-e-hifazat', group: 'zikr', badge: 'Quranic Wazaif', badgeUr: 'قرآنی وظائف', title: 'Ayat-e-Hifazat', titleUr: 'آیاتِ حفاظت', sub: 'Verses invoking Allah\'s constant guardianship', subUr: 'اللہ کی مسلسل حفاظت طلب کرنے کی آیات', kw: 'ayat e hifazat protection safety guard shield', route: 'zikr-quranic', params: { slug: 'ayat-e-hifazat' } },
    { slug: 'five-verses-protection', group: 'zikr', badge: 'Quranic Wazaif', badgeUr: 'قرآنی وظائف', title: 'Protection from Envy, Enemies & Fitnah (5 Verses)', titleUr: 'حاسدین، دشمنوں کے شر اور فتنہ سے حفاظت کی 5 آیات', sub: 'Recite after Fajr & Maghrib for protection from envy, enemies & fitnah (Allah Se Mango)', subUr: 'فجر اور مغرب کے بعد حاسدین کے حسد، دشمنوں کے شر اور فتنہ سے حفاظت کی 5 آیات', kw: 'protection envy enemies fitnah hasad dushman 5 verses five ayat fajr maghrib allah se mango 2:246 3:181 4:77 5:27 13:16', route: 'zikr-quranic', params: { slug: 'five-verses-protection' } },
    { slug: 'ruqyah-shariah', group: 'zikr', badge: 'Quranic Wazaif', badgeUr: 'قرآنی وظائف', title: 'Ruqyah Shariah', titleUr: 'رقیہ شرعیہ', sub: 'Authentic Qur\'anic & Prophetic healing litany', subUr: 'مستند قرآنی و مسنون دم اور روحانی علاج', kw: 'ruqyah ruqya shariah healing dam spiritual cure protection', route: 'zikr-quranic', params: { slug: 'ruqyah-shariah' } },
    { slug: 'hizbul-bahr', group: 'zikr', badge: 'Classical Litany', badgeUr: 'مستند وظائف', title: 'Hizb-ul-Bahr', titleUr: 'حزب البحر الشریف', sub: 'Litany of the Sea by Imam Abul Hasan ash-Shadhili (RH)', subUr: 'امام ابوالحسن شاذلیؒ کا مشہور وظیفہ', kw: 'hizb ul bahr hizbul bahr shadhili litany sea travel protection', route: 'zikr-misc', params: { tab: 'litanies', slug: 'hizbul-bahr' } },
    { slug: 'dua-e-saifi', group: 'zikr', badge: 'Classical Litany', badgeUr: 'مستند وظائف', title: 'Dua-e-Saifi', titleUr: 'دعائے سیفی', sub: 'Classical litany of spiritual strength & refuge', subUr: 'روحانی قوت اور حفاظت کی مشہور دعا', kw: 'dua e saifi hirz yamani classical litany protection strength', route: 'zikr-misc', params: { tab: 'litanies', slug: 'dua-e-saifi' } },
    { slug: 'dua-ganjul-arsh', group: 'zikr', badge: 'Classical Litany', badgeUr: 'مستند وظائف', title: 'Dua Ganjul Arsh', titleUr: 'دعائے گنج العرش', sub: 'Devotional invocation of Divine Names & Tawhid', subUr: 'اسماءِ الٰہی اور توحید کی بابرکت مناجات', kw: 'dua ganjul arsh ganj ul arsh divine names tawhid', route: 'zikr-misc', params: { tab: 'litanies', slug: 'dua-ganjul-arsh' } },
    { slug: 'durood-sharif-collection', group: 'zikr', badge: 'Classical Litany', badgeUr: 'درود شریف', title: 'Durood Collection', titleUr: 'مجموعہ درود شریف', sub: '20 authentic & classical Salawat upon Prophet (SAW)', subUr: 'نبی کریم ﷺ پر 20 مستند و منتخب درود شریف', kw: 'durood darood sharif salawat ibrahimi taj tunajjina collection', route: 'zikr-misc', params: { tab: 'litanies', slug: 'durood-sharif-collection' } },
    { slug: 'jawami-azkar-and-istighfar', group: 'zikr', badge: 'Classical Litany', badgeUr: 'اذکار و استغفار', title: 'Jawami\' al-Azkar & Istighfar', titleUr: 'جوامع الاذکار و استغفار', sub: 'Multiplied prophetic praise & repentance formulas', subUr: 'کثیر ثواب والے مسنون اذکار اور استغفار', kw: 'jawami azkar istighfar repentance tasbih praise', route: 'zikr-misc', params: { tab: 'litanies', slug: 'jawami-azkar-and-istighfar' } },
    { slug: 'khatm-khwajagan', group: 'zikr', badge: "Ma'mulat · Khatm", badgeUr: 'معمولات · ختم', title: "Khatm-e-Jami' Khwajagan", titleUr: 'ختمِ جمیع خواجگان', sub: 'Naqshbandi Mujaddidi collective Khatm litany', subUr: 'سلسلہ نقشبندیہ مجددیہ کا بابرکت ختمِ خواجگان', kw: 'khatm khwajagan khawajgan naqshbandi mujaddidi jami mamulat', route: 'zikr-misc', params: { tab: 'litanies', slug: 'khatm-khwajagan' } },
    { slug: 'khatmat-sharifah', group: 'zikr', badge: "Ma'mulat · Khatm", badgeUr: 'معمولات · ختمات', title: 'Khatmat-e-Sharifah', titleUr: 'ختماتِ شریفہ', sub: 'Blessed Khatmat & spiritual gatherings', subUr: 'بابرکت ختماتِ شریفہ اور مجالسِ ذکر', kw: 'khatmat sharifah khatam naqshbandi wazifa mamulat', route: 'zikr-misc', params: { tab: 'litanies', slug: 'khatmat-sharifah' } },
    { slug: 'shajrah-tayyibah', group: 'zikr', badge: "Ma'mulat · Rabt", badgeUr: 'معمولات · ربط', title: 'Shajrah Tayyibah', titleUr: 'شجرہ طیبہ', sub: 'Blessed spiritual lineage & silsilah chain', subUr: 'مبارک سلسلہ نسب اور روحانی شجرہ طیبہ', kw: 'shajrah shajara tayyibah silsilah lineage naqshbandi rabt', route: 'zikr-misc', params: { tab: 'litanies', slug: 'shajrah-tayyibah' } },
    { slug: 'morning-evening-masnoon-duas', group: 'zikr', badge: 'Morning & Evening', badgeUr: 'صبح و شام', title: 'Morning & Evening Masnoon Azkar', titleUr: 'صبح و شام کے مسنون اذکار', sub: 'Authentic subah wa sham daily remembrance', subUr: 'صبح و شام کے مستند مسنون اذکار', kw: 'morning evening subah sham masnoon azkar adhkar', route: 'zikr-morning', params: { slug: 'morning-evening-masnoon-duas' } },
    { slug: 'masnoon-daily-duas', group: 'duas', badge: 'Daily Routines', badgeUr: 'روزمرہ دعائیں', title: 'Masnoon Daily Duas', titleUr: 'روزمرہ کی مسنون دعائیں', sub: 'Waking, eating, entering home, sleeping & daily sunnahs', subUr: 'جاگنے، کھانے، گھر میں داخل ہونے اور سونے کی دعائیں', kw: 'masnoon daily duas routine eating waking sleeping home', route: 'duas-cat', params: { cat: 'daily' } },
    { slug: 'wudu-adhan-and-masjid-duas', group: 'duas', badge: 'Worship & Masjid', badgeUr: 'عبادت و مسجد', title: 'Wudu, Adhan & Masjid Duas', titleUr: 'وضو، اذان اور مسجد کی دعائیں', sub: 'Supplications for ablution, adhan & entering masjid', subUr: 'وضو، اذان اور مسجد میں داخل ہونے کی دعائیں', kw: 'wudu wudhu adhan azan masjid mosque duas ablution', route: 'duas-cat', params: { cat: 'worship' } },
    { slug: 'complete-salah-namaz-duas', group: 'duas', badge: 'Worship & Masjid', badgeUr: 'عبادت و نماز', title: 'Complete Salah & Namaz Duas', titleUr: 'نماز کی مکمل دعائیں', sub: 'Sana, ruku, sujood, tashahhud, qunoot & post-salah duas', subUr: 'ثناء، رکوع، سجود، تشہد، قنوت اور نماز کے بعد کی دعائیں', kw: 'complete salah namaz prayer sana tashahhud qunoot dua', route: 'duas-cat', params: { cat: 'worship' } },
    { slug: 'hisn-and-protection-duas', group: 'duas', badge: 'Protection & Distress', badgeUr: 'حفاظت و پریشانی', title: 'Hisn & Protection Duas', titleUr: 'حصن اور حفاظت کی دعائیں', sub: 'Fortress of the believer against harm, anxiety & fear', subUr: 'خوف، پریشانی اور ہر آفت سے حفاظت کا قلعہ', kw: 'hisn hisnul muslim protection refuge fortress distress anxiety', route: 'duas-cat', params: { cat: 'protection' } },
    { slug: 'salat-ul-hajat-and-isme-azam', group: 'duas', badge: 'Protection & Distress', badgeUr: 'حاجت و اسمِ اعظم', title: 'Salat-ul-Hajat & Ism-e-Azam', titleUr: 'صلاۃ الحاجت اور اسمِ اعظم', sub: 'Prayer of need and the Greatest Name supplications', subUr: 'نمازِ حاجت اور اسمِ اعظم کی مستند دعائیں', kw: 'salat ul hajat hajah need isme azam ism e azam dua', route: 'duas-cat', params: { cat: 'misc', slug: 'salat-ul-hajat-and-isme-azam' } },
    { slug: 'hajj-guide', group: 'duas', badge: 'Worship · Pilgrimage', badgeUr: 'حج و مناسک', title: 'Hajj Guide & Manasik', titleUr: 'حج گائیڈ اور مناسک', sub: 'Step-by-step Hanafi Hajj rituals, Talbiyah & Arafah duas', subUr: 'حنفی مناسکِ حج، تلبیہ اور عرفات کی دعائیں', kw: 'hajj guide manasik ihram mina arafah muzdalifah tawaf talbiyah makkah', route: 'duas-cat', params: { cat: 'worship' } },
    { slug: 'umrah-guide', group: 'duas', badge: 'Worship · Pilgrimage', badgeUr: 'عمرہ و تلبیہ', title: 'Umrah Guide & Talbiyah', titleUr: 'عمرہ گائیڈ اور تلبیہ', sub: 'Complete Umrah steps: Ihram, Tawaf, Sa\'i & Halq', subUr: 'احرام، طواف، سعی اور حلق کے مکمل مراحل', kw: 'umrah umra guide ihram tawaf sai safa marwa talbiyah makkah', route: 'duas-cat', params: { cat: 'worship' } },
    { slug: 'namaz-e-janazah-and-funeral', group: 'duas', badge: 'Social & Milestones', badgeUr: 'جنازہ و تدفین', title: 'Namaz-e-Janazah & Funeral Duas', titleUr: 'نمازِ جنازہ اور تدفین کی دعائیں', sub: 'Complete Hanafi funeral prayer method & grave supplications', subUr: 'نمازِ جنازہ کا مکمل حنفی طریقہ اور قبرستان کی دعائیں', kw: 'namaz e janazah janaza funeral burial grave dua condolence', route: 'duas-cat', params: { cat: 'social' } },
    { slug: 'six-kalimas-and-iman', group: 'duas', badge: 'Misc. Duas · Iman', badgeUr: 'ایمان و کلمے', title: 'Six Kalima & Iman', titleUr: 'چھ کلمے اور ایمان', sub: 'All Six Kalima, Iman-e-Mujmal & Iman-e-Mufassal with translations', subUr: 'چھ کلمے، ایمانِ مجمل اور ایمانِ مفصل مع ترجمہ', kw: 'six 6 kalimas kalima tayyibah shahadat tamjeed tawheed istighfar radde kufr iman', route: 'duas-cat', params: { cat: 'misc' } },
    { slug: 'salat-ul-tasbih', group: 'zikr', badge: 'Nafl Salah', badgeUr: 'نفل نماز', title: 'Salat-ul-Tasbih Guide', titleUr: 'صلاۃ التسبیح کا طریقہ', sub: 'Complete 4-rakah method & 300-tasbih sequence', subUr: 'چار رکعت اور 300 تسبیحات کا مکمل طریقہ', kw: 'salat ul tasbih tasbeeh nafl prayer 300', route: 'zikr-misc', params: { tab: 'litanies', slug: 'salat-ul-tasbih' } },
    { slug: 'jumuah-friday-sunnahs-and-virtues', group: 'zikr', badge: 'Jumuah · Sunnah', badgeUr: 'جمعہ · سنتیں', title: "Jumu'ah Friday Sunnahs & Virtues", titleUr: 'جمعہ کی سنتیں اور فضائل', sub: 'Surah Al-Kahf, Ghusl, Durood & Friday etiquette', subUr: 'سورۃ الکہف، غسل، درود شریف اور جمعہ کے آداب', kw: 'jumuah jumma friday sunnahs virtues kahf ghusl durood', route: 'zikr-misc', params: { tab: 'litanies', slug: 'jumuah-friday-sunnahs-and-virtues' } },
    { slug: 'ramadan-fasting-and-laylatul-qadr', group: 'zikr', badge: 'Fasting & Ramadan', badgeUr: 'رمضان اور روزے', title: 'Ramadan Fasting & Laylatul Qadr', titleUr: 'رمضان، روزے اور شبِ قدر', sub: 'Suhoor, Iftar, Taraweeh, Itikaf & Laylatul Qadr duas', subUr: 'سحری، افطار، تراویح، اعتکاف اور شبِ قدر کے مسائل و دعائیں', kw: 'ramadan ramazan fasting roza sawm laylatul qadr shab e qadr taraweeh itikaf suhoor iftar', route: 'zikr-misc', params: { tab: 'litanies', slug: 'ramadan-fasting-and-laylatul-qadr' } }
  ];

  AE.CURATED_TOPICS = CURATED_TOPICS;

  // =========================================================================
  // CITY & PRAYER SCHOOL PICKER BOTTOM SHEET (350 CITIES + GPS)
  // =========================================================================
  AE.getCity = function () {
    var rawLat = Number(AE.state.cityLat);
    var rawLon = Number(AE.state.cityLon);
    var validLat = AE.state.cityLat !== null && AE.state.cityLat !== '' && Number.isFinite(rawLat);
    var validLon = AE.state.cityLon !== null && AE.state.cityLon !== '' && Number.isFinite(rawLon);
    return {
      key: AE.state.cityKey || 'local',
      name: AE.state.cityName || 'Melbourne',
      lat: validLat ? rawLat : -37.8136,
      lon: validLon ? rawLon : 144.9631,
      tz: AE.state.cityTz || 'Australia/Melbourne'
    };
  };

  AE.openCitySchoolSheet = function (onUpdated) {
    var hasGeo = Boolean(navigator && navigator.geolocation);
    var html =
      '<div style="margin-bottom:12px;">' +
        '<div class="ae-muted" style="font-size:0.82rem;margin-bottom:6px;">' + AE.esc(AE.t('Asr School', 'عصر کا مسلک')) + '</div>' +
        '<div class="ae-seg">' +
          '<button type="button" class="ae-seg-btn' + (AE.state.madhab === 'hanafi' ? ' active' : '') + '" data-madhab="hanafi">' + AE.esc(AE.t('Hanafi', 'حنفی')) + '</button>' +
          '<button type="button" class="ae-seg-btn' + (AE.state.madhab === 'shafi' ? ' active' : '') + '" data-madhab="shafi">' + AE.esc(AE.t("Shafi'i", 'شافعی')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="ae-search-bar">' +
        '<input id="ae-city-search-input" class="ae-input" type="search" placeholder="' + AE.esc(AE.t('Search city (Lahore, London, Makkah)...', 'شہر تلاش کریں (لاہور، کراچی، مکہ، لندن)...')) + '">' +
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-city-gps-btn" style="flex:0 0 auto;" aria-label="' + AE.esc(AE.t('My Location', 'میرا مقام')) + '">' + ICONS.gps + '<span>' + AE.esc(AE.t('My Location', 'میرا مقام')) + '</span></button>' +
      '</div>' +
      '<div id="ae-city-results" class="ae-list"></div>';

    AE.openSheet(AE.t('Location & Prayer School', 'مقام اور فقہی مسلک'), html, function (body) {
      var input = body.querySelector('#ae-city-search-input');
      var listEl = body.querySelector('#ae-city-results');
      var gpsBtn = body.querySelector('#ae-city-gps-btn');

      body.querySelectorAll('[data-madhab]').forEach(function (b) {
        b.addEventListener('click', function () {
          AE.state.madhab = b.getAttribute('data-madhab') === 'shafi' ? 'shafi' : 'hanafi';
          AE.save();
          body.querySelectorAll('[data-madhab]').forEach(function (x) {
            x.classList.toggle('active', x === b);
          });
          AE.toast(AE.t('School updated to ' + (AE.state.madhab === 'hanafi' ? 'Hanafi' : "Shafi'i"), 'فقہی مسلک اپڈیٹ ہو گیا'));
          if (typeof onUpdated === 'function') onUpdated();
        });
      });

      function renderCities(q) {
        var cities = [];
        if (global.MQCities) {
          if (q && typeof global.MQCities.search === 'function') {
            cities = global.MQCities.search(q, 24) || [];
          } else if (typeof global.MQCities.getPopular === 'function') {
            cities = global.MQCities.getPopular() || [];
          } else if (typeof global.MQCities.all === 'function') {
            cities = (global.MQCities.all() || []).slice(0, 24);
          }
        }
        if (!cities.length) {
          listEl.innerHTML = '<p class="ae-muted">' + AE.esc(AE.t('No matching city found.', 'کوئی شہر نہیں ملا۔')) + '</p>';
          return;
        }
        listEl.innerHTML = cities.map(function (c, i) {
          var isCur = AE.state.cityName === c.name;
          return (
            '<button type="button" class="ae-list-item" data-cidx="' + i + '" style="' + (isCur ? 'border-color:var(--accent);' : '') + '">' +
              '<div class="ae-list-item-main">' +
                '<div class="ae-list-item-title">' + AE.esc(c.name) + (c.country ? ', ' + AE.esc(c.country) : '') + '</div>' +
              '</div>' +
              (isCur ? '<span style="color:var(--accent);">' + ICONS.check + '</span>' : '') +
            '</button>'
          );
        }).join('');

        listEl.querySelectorAll('[data-cidx]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var c = cities[parseInt(btn.getAttribute('data-cidx'), 10)];
            if (!c) return;
            AE.state.cityKey = c.key || c.name.toLowerCase();
            AE.state.cityName = c.name;
            AE.state.cityLat = Number(c.lat);
            AE.state.cityLon = Number(c.lon);
            AE.state.cityTz = c.tz || AE.state.cityTz;
            AE.save();
            AE.closeSheet();
            AE.toast(AE.t('Location set to ' + c.name, 'شہر منتخب ہو گیا: ' + c.name));
            if (typeof onUpdated === 'function') onUpdated();
            else AE.rerender();
          });
        });
      }

      if (input) {
        input.addEventListener('input', function () {
          renderCities(input.value.trim());
        });
      }

      if (gpsBtn) {
        gpsBtn.addEventListener('click', function () {
          if (!navigator.geolocation) {
            AE.toast(AE.t('Location unavailable. Search your city below.', 'مقام دستیاب نہیں۔ نیچے اپنا شہر تلاش کریں۔'));
            if (input) input.focus();
            return;
          }
          gpsBtn.disabled = true;
          navigator.geolocation.getCurrentPosition(function (pos) {
            var lat = pos.coords.latitude;
            var lon = pos.coords.longitude;
            var nearest = (global.MQCities && typeof global.MQCities.nearest === 'function')
              ? global.MQCities.nearest(lat, lon)
              : null;
            var cityObj = (nearest && nearest.city) ? nearest.city : nearest;
            AE.state.cityLat = lat;
            AE.state.cityLon = lon;
            if (cityObj && cityObj.name) {
              AE.state.cityKey = cityObj.key || String(cityObj.name).toLowerCase().replace(/\s+/g, '-');
              AE.state.cityName = cityObj.name;
              AE.state.cityTz = cityObj.tz || Intl.DateTimeFormat().resolvedOptions().timeZone || AE.state.cityTz;
            } else if (nearest && nearest.label) {
              AE.state.cityKey = 'gps';
              AE.state.cityName = nearest.label;
              AE.state.cityTz = Intl.DateTimeFormat().resolvedOptions().timeZone || AE.state.cityTz;
            } else {
              AE.state.cityKey = 'gps';
              AE.state.cityName = AE.t('My Location', 'میرا مقام');
              AE.state.cityTz = Intl.DateTimeFormat().resolvedOptions().timeZone || AE.state.cityTz;
            }
            AE.save();
            AE.closeSheet();
            AE.toast(AE.t('Location updated: ' + AE.state.cityName, 'مقام اپڈیٹ ہو گیا: ' + AE.state.cityName));
            if (typeof onUpdated === 'function') onUpdated();
            else AE.rerender();
          }, function () {
            gpsBtn.disabled = false;
            AE.toast(AE.t('Location unavailable. Search your city below.', 'مقام دستیاب نہیں۔ نیچے اپنا شہر تلاش کریں۔'));
          }, { timeout: 8000 });
        });
      }

      renderCities('');
    });
  };

  // =========================================================================
  // SWITCH HELPER (MATCHES al_ehsan.css .ae-switch > input + .ae-switch-track)
  // =========================================================================
  function buildSwitch(id, checked, ariaLabel) {
    return (
      '<label class="ae-switch">' +
        '<input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + ' aria-label="' + AE.esc(ariaLabel) + '">' +
        '<span class="ae-switch-track"></span>' +
      '</label>'
    );
  }

  function bindSwitch(id, onChange) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', function () {
      if (typeof onChange === 'function') onChange(Boolean(el.checked));
    });
  }

  // =========================================================================
  // CORE VIEW 3: SETTINGS (PLATE 02 LEFT - CLEAN 6 ESSENTIALS ONLY!)
  // =========================================================================
  AE.registerView('settings', function (container) {
    AE.setTopbar({
      title: AE.t('Settings', 'ترتیبات'),
      productKey: null,
      showSearch: false,
      showLang: false
    });

    var themeCards = [
      {
        id: 'dark-luxury',
        cls: 'ae-theme-preview-dark',
        screenBg: '#071012',
        barBg: 'linear-gradient(90deg,#0c3b2e,#135443)',
        barDot: '#e5b863',
        tileBg: '#102124',
        tileBorder: 'rgba(229,184,99,0.38)',
        tileDot: '#e5b863',
        pillBg: '#e5b863',
        pillFg: '#071012'
      },
      {
        id: 'golden-glint',
        cls: 'ae-theme-preview-gold',
        screenBg: '#f8f4ea',
        barBg: 'linear-gradient(90deg,#0c4a38,#704904)',
        barDot: '#f3d796',
        tileBg: '#fffdf8',
        tileBorder: 'rgba(112,73,4,0.30)',
        tileDot: '#704904',
        pillBg: '#0c4a38',
        pillFg: '#ffffff'
      },
      {
        id: 'classic-light',
        cls: 'ae-theme-preview-light',
        screenBg: '#f5f5f0',
        barBg: 'linear-gradient(90deg,#0f5249,#1a6e62)',
        barDot: '#ffffff',
        tileBg: '#ffffff',
        tileBorder: '#b7c8c2',
        tileDot: '#0f5249',
        pillBg: '#0f5249',
        pillFg: '#ffffff'
      }
    ];
    var urCls = AE.isUr() ? ' ae-ur' : '';
    var schoolLabel = AE.state.madhab === 'shafi' ? AE.t("Shafi'i", 'شافعی') : AE.t('Hanafi', 'حنفی');
    var F = global.AEFeatures || null;
    var showSetHelp = !F || F.isVisible('help_center');
    var showSetFlag = !F || F.isVisible('issue_reporter');
    var setSupportBtns = [];
    if (showSetHelp) {
      setSupportBtns.push(
        '<button type="button" class="ae-btn ae-btn-outline" data-ae-open-help="1" id="ae-set-help-btn">' +
          ICONS.help + '<span>' + AE.esc(F ? F.getTitle('help_center', 'Help', 'مدد') : AE.t('Help', 'مدد')) + '</span>' +
        '</button>'
      );
    }
    if (showSetFlag) {
      setSupportBtns.push(
        '<button type="button" class="ae-btn ae-btn-outline" id="ae-set-flag-btn">' +
          ICONS.flag + '<span>' + AE.esc(F ? F.getTitle('issue_reporter', 'Report Issue', 'غلطی بتائیں') : AE.t('Report Issue', 'غلطی بتائیں')) + '</span>' +
        '</button>'
      );
    }
    var setSupportRowHtml = setSupportBtns.length
      ? '<div style="display:grid;grid-template-columns:repeat(' + setSupportBtns.length + ',minmax(0,1fr));gap:10px;">' + setSupportBtns.join('') + '</div>'
      : '';

    container.innerHTML =
      '<section class="ae-settings-grid">' +
        '<div class="ae-settings-col">' +
          '<div class="ae-card">' +
            // 1. Language
            '<div class="ae-setting-row">' +
              '<div class="ae-list-item-main">' +
                '<div class="ae-list-item-title">' + AE.esc(AE.t('Language', 'زبان')) + '</div>' +
              '</div>' +
              '<div class="ae-seg" style="margin:0;width:152px;flex:0 0 auto;">' +
                '<button type="button" class="ae-seg-btn' + (!AE.isUr() ? ' active' : '') + '" data-set-lang="en">English</button>' +
                '<button type="button" class="ae-seg-btn ae-ur' + (AE.isUr() ? ' active' : '') + '" data-set-lang="ur" style="font-size:0.95rem;line-height:1.4;">اردو</button>' +
              '</div>' +
            '</div>' +

            // 2. App Theme (3 Plate 02 miniature phone-screen preview cards)
            '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('App Theme', 'ایپ تھیم')) + '</div>' +
              '<div class="ae-theme-swatches">' +
                themeCards.map(function (tc) {
                  var tm = THEME_META[tc.id];
                  var active = AE.state.theme === tc.id;
                  var lbl = AE.t(tm.en, tm.ur);
                  var miniTile =
                    '<span style="min-height:17px;border-radius:4px;background:' + tc.tileBg + ';border:1px solid ' + tc.tileBorder + ';display:flex;align-items:center;justify-content:center;">' +
                      '<span style="width:5px;height:5px;border-radius:2px;background:' + tc.tileDot + ';"></span>' +
                    '</span>';
                  return (
                    '<button type="button" class="ae-theme-swatch' + (active ? ' active' : '') + '" data-theme-pick="' + tc.id + '" data-ae-theme-pick="' + tc.id + '" aria-pressed="' + (active ? 'true' : 'false') + '" aria-label="' + AE.esc(lbl) + '" style="padding:7px 6px 8px;gap:7px;justify-content:flex-start;">' +
                      '<span class="ae-theme-preview ' + tc.cls + '" aria-hidden="true" style="position:relative;display:flex;flex-direction:column;gap:5px;width:100%;padding:5px;border-radius:10px;background:' + tc.screenBg + ';border:1px solid ' + tc.tileBorder + ';overflow:hidden;">' +
                        '<span class="ae-theme-preview-bar" style="display:flex;align-items:center;justify-content:space-between;height:11px;flex:0 0 auto;padding:0 4px;border-radius:4px;background:' + tc.barBg + ';">' +
                          '<span style="width:16px;height:3px;border-radius:2px;background:' + tc.barDot + ';opacity:0.95;"></span>' +
                          '<span style="width:5px;height:5px;border-radius:50%;background:' + tc.barDot + ';"></span>' +
                        '</span>' +
                        '<span class="ae-theme-preview-grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;flex:1 1 auto;">' +
                          miniTile + miniTile + miniTile + miniTile +
                        '</span>' +
                        (active ? '<span class="ae-theme-check" style="position:absolute;bottom:4px;inset-inline-end:4px;display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:' + tc.pillBg + ';color:' + tc.pillFg + ';font-size:10px;font-weight:800;line-height:1;">✓</span>' : '') +
                      '</span>' +
                      '<span class="ae-theme-label' + urCls + '" style="font-size:0.74rem;line-height:1.25;max-width:100%;overflow-wrap:break-word;">' + AE.esc(lbl) + '</span>' +
                    '</button>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +

            // 3. Large Text
            '<div class="ae-setting-row">' +
              '<div class="ae-list-item-main">' +
                '<div class="ae-list-item-title">' + AE.esc(AE.t('Large Text', 'بڑی تحریر')) + '</div>' +
                '<div class="ae-list-item-sub">' + AE.esc(AE.t('Bigger text & buttons', 'بڑی تحریر اور بڑے بٹن')) + '</div>' +
              '</div>' +
              buildSwitch('ae-sw-senior', AE.state.seniorMode, AE.t('Switch Large Text', 'بڑی تحریر تبدیل کریں')) +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="ae-settings-col">' +
          '<div class="ae-card">' +
            // 4. Location & Prayer School
            '<button type="button" class="ae-setting-row" id="ae-set-loc-row" style="width:100%;text-align:start;">' +
              '<div class="ae-list-item-main">' +
                '<div class="ae-list-item-title">' + AE.esc(AE.t('Location & Prayer School', 'مقام اور فقہی مسلک')) + '</div>' +
                '<div class="ae-list-item-sub">' + AE.esc(AE.state.cityName + ' · ' + schoolLabel) + '</div>' +
              '</div>' +
              '<span class="ae-muted" style="display:inline-flex;">' + ICONS.chevron + '</span>' +
            '</button>' +

            // 5. Daily Reminders
            '<div class="ae-setting-row">' +
              '<div class="ae-list-item-main">' +
                '<div class="ae-list-item-title">' + AE.esc(AE.t('Daily Reminders', 'روزانہ یاد دہانیاں')) + '</div>' +
                '<div class="ae-list-item-sub" id="ae-rem-status">' + AE.esc(getReminderStatusText()) + '</div>' +
              '</div>' +
              buildSwitch('ae-sw-reminders', AE.state.reminders, AE.t('Switch Daily Reminders', 'یاد دہانیاں تبدیل کریں')) +
            '</div>' +

            // 6. Advanced Settings
            '<button type="button" class="ae-setting-row" id="ae-set-adv-row" style="width:100%;text-align:start;">' +
              '<div class="ae-list-item-main">' +
                '<div class="ae-list-item-title">' + AE.esc(AE.t('Advanced Settings', 'مزید ترتیبات')) + '</div>' +
                '<div class="ae-list-item-sub">' + AE.esc(AE.t('Wudu Reminder, Tajweed, Audio, Offline, Backup', 'وضو کی یاد دہانی، تجوید، آڈیو، آف لائن، بیک اپ')) + '</div>' +
              '</div>' +
              '<span class="ae-muted" style="display:inline-flex;">' + ICONS.chevron + '</span>' +
            '</button>' +
          '</div>' +

          // Compact Support Row at bottom
          setSupportRowHtml +
        '</div>' +
      '</section>';

    container.querySelectorAll('[data-set-lang]').forEach(function (b) {
      b.addEventListener('click', function () {
        AE.setLang(b.getAttribute('data-set-lang'));
      });
    });

    container.querySelectorAll('[data-theme-pick], [data-ae-theme-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        AE.setTheme(b.getAttribute('data-theme-pick') || b.getAttribute('data-ae-theme-pick'));
      });
    });

    bindSwitch('ae-sw-senior', function (on) { AE.setSeniorMode(on); });

    bindSwitch('ae-sw-reminders', function (on) {
      AE.state.reminders = on;
      AE.save();
      var stEl = document.getElementById('ae-rem-status');
      if (!on) {
        if (stEl) stEl.textContent = getReminderStatusText();
        AE.toast(AE.t('Daily reminders paused', 'روزانہ یاد دہانیاں بند ہو گئیں'));
        return;
      }
      if (!global.AndroidBridge && typeof global.Notification === 'function' && global.Notification.permission === 'default') {
        try {
          global.Notification.requestPermission().then(function (perm) {
            if (stEl) stEl.textContent = getReminderStatusText();
            if (perm === 'granted') {
              AE.toast(AE.t('Daily reminders enabled', 'روزانہ یاد دہانیاں آن ہو گئیں'));
            } else {
              AE.toast(AE.t('In-app reminders enabled', 'ایپ میں یاد دہانیاں آن ہو گئیں'));
            }
          }).catch(function () {
            if (stEl) stEl.textContent = getReminderStatusText();
          });
        } catch (_) {
          if (stEl) stEl.textContent = getReminderStatusText();
        }
      } else {
        if (stEl) stEl.textContent = getReminderStatusText();
        AE.toast(AE.t('Daily reminders enabled', 'روزانہ یاد دہانیاں آن ہو گئیں'));
      }
    });

    var locRow = document.getElementById('ae-set-loc-row');
    if (locRow) locRow.addEventListener('click', function () { AE.openCitySchoolSheet(function () { AE.rerender(); }); });

    var advRow = document.getElementById('ae-set-adv-row');
    if (advRow) advRow.addEventListener('click', function () { AE.navigate('settings-advanced'); });

    var flagBtn = document.getElementById('ae-set-flag-btn');
    if (flagBtn) flagBtn.addEventListener('click', openReporter);
  });

  // =========================================================================
  // CORE VIEW 4: ADVANCED SETTINGS (PLATE 02 RIGHT)
  // =========================================================================
  AE.registerView('settings-advanced', function (container, params) {
    AE.setTopbar({
      title: AE.t('Advanced Settings', 'مزید ترتیبات'),
      productKey: null,
      showSearch: false
    });

    var wuduModes = [
      { id: 'off',          en: 'Off (Default)',  ur: 'بند (معیاری)' },
      { id: 'on-start',     en: 'On Start',       ur: 'آغاز پر' },
      { id: 'before-quran', en: "Before Qur'an",  ur: 'قرآن سے پہلے' },
      { id: 'every-reopen', en: 'Every Reopen',   ur: 'ہر بار کھولنے پر' }
    ];

    var methodsObj = (global.MQSalahAstro && global.MQSalahAstro.METHODS) ? global.MQSalahAstro.METHODS : {};
    var methodKeys = Object.keys(methodsObj);
    if (!methodKeys.length) methodKeys = ['Karachi', 'MWL', 'ISNA', 'UmmAlQura', 'Egyptian'];

    var speeds = [0.75, 1.0, 1.25, 1.5];
    var offsetPrayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    var hasPin = Boolean(AE.state.mamulat && AE.state.mamulat.privatePin);
    var F = global.AEFeatures || null;
    var showAdvOffline = !F || F.isVisible('offline_manager');

    container.innerHTML =
      '<section class="ae-settings-grid">' +
        '<div class="ae-settings-col">' +
        // SECTION 1: WUDU & PRIVACY
        '<div class="ae-section-title" style="margin-top:4px;">' + AE.esc(AE.t('Wudu & Privacy', 'وضو اور پرائیویسی')) + '</div>' +
        '<div class="ae-card">' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Wudu Reminder', 'وضو کی یاد دہانی')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t("Ask before opening Qur'an", 'قرآن کھولنے سے پہلے یاد دہانی')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-wudu-sw', AE.state.wuduGate !== 'off', AE.t('Switch Wudu Reminder', 'وضو کی یاد دہانی تبدیل کریں')) +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div class="ae-chip-row" style="padding-bottom:4px;">' +
              wuduModes.map(function (m) {
                return '<button type="button" class="ae-chip' + (AE.state.wuduGate === m.id ? ' active' : '') + '" data-wudu-mode="' + m.id + '">' + AE.esc(AE.t(m.en, m.ur)) + '</button>';
              }).join('') +
            '</div>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-adv-wudu-preview" style="align-self:flex-start;">' + AE.esc(AE.t('Preview', 'معائنہ')) + '</button>' +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('PIN Lock', 'پن لاک')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('Protect My Report & Qaza', 'میری رپورٹ اور قضا محفوظ رکھیں')) + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
              (hasPin
                ? '<input id="ae-adv-pin-cur" class="ae-input" style="flex:1 1 120px;min-width:120px;" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" ' +
                    'placeholder="' + AE.esc(AE.t('Current 4-digit PIN', 'موجودہ 4 ہندسوں کا پن')) + '" aria-label="' + AE.esc(AE.t('Current 4-digit PIN', 'موجودہ پن')) + '">'
                : '') +
              '<input id="ae-adv-pin-input" class="ae-input" style="flex:1 1 120px;min-width:120px;" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" ' +
                'placeholder="' + AE.esc(hasPin ? AE.t('New 4-digit PIN', 'نیا 4 ہندسوں کا پن') : AE.t('Enter 4-digit PIN', '4 ہندسوں کا پن')) + '" aria-label="' + AE.esc(AE.t('New 4-digit PIN', 'نیا پن')) + '">' +
              '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" id="ae-adv-pin-save">' + AE.esc(AE.t(hasPin ? 'Change PIN' : 'Save PIN', hasPin ? 'پن تبدیل کریں' : 'پن محفوظ')) + '</button>' +
              (hasPin ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-adv-pin-clear">' + AE.esc(AE.t('Clear', 'ختم کریں')) + '</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +

        // SECTION 2: QUR'AN & MUSHAF
        '<div class="ae-section-title">' + AE.esc(AE.t("Qur'an & Mushaf", 'قرآن اور مصحف')) + '</div>' +
        '<div class="ae-card">' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">' +
              '<label class="ae-list-item-title" for="ae-adv-font-slider">' + AE.esc(AE.t('Arabic Font Size', 'عربی خط کا سائز')) + '</label>' +
              '<span class="ae-badge ae-badge-gold" id="ae-adv-font-val">' + (Math.max(22, Math.min(64, parseInt(AE.state.quran.fontSize, 10) || 32))) + '</span>' +
            '</div>' +
            '<div class="ae-list-item-sub" style="margin-bottom:8px;">' + AE.esc(AE.t('Pinch to zoom while reading', 'تلاوت کے دوران زوم کر کے بھی سائز بدل سکتے ہیں')) + '</div>' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<span class="ae-muted" style="font-size:0.78rem;font-weight:700;flex:0 0 auto;" aria-hidden="true">A</span>' +
              '<input id="ae-adv-font-slider" type="range" min="22" max="64" step="1" value="' + (Math.max(22, Math.min(64, parseInt(AE.state.quran.fontSize, 10) || 32))) + '" ' +
                'aria-label="' + AE.esc(AE.t('Arabic Font Size', 'عربی خط کا سائز')) + '" ' +
                'style="flex:1 1 auto;min-width:0;height:44px;accent-color:var(--accent);cursor:pointer;">' +
              '<span class="ae-muted" style="font-size:1.25rem;font-weight:700;flex:0 0 auto;" aria-hidden="true">A</span>' +
            '</div>' +
            '<div id="ae-adv-font-preview" class="ae-ar" lang="ar" dir="rtl" ' +
              'style="margin-top:8px;padding:12px 10px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);text-align:center;font-family:\'AlQuran Neo v5x1\',serif;font-weight:400;-webkit-text-stroke:' + (FONT_WEIGHT_STROKES[sanitizeFontWeight(AE.state.quran.fontWeight)] || '0em') + ' currentColor;font-size:' + (Math.max(22, Math.min(64, parseInt(AE.state.quran.fontSize, 10) || 32))) + 'px;line-height:1.95;max-width:100%;overflow-wrap:break-word;">' +
              'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ' +
            '</div>' +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div class="ae-list-item-main" style="margin-bottom:8px;">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Arabic Boldness', 'عربی خط کی موٹائی')) + '</div>' +
            '</div>' +
            '<div class="ae-seg" id="ae-adv-fw-seg" role="group" aria-label="' + AE.esc(AE.t('Arabic Boldness', 'عربی خط کی موٹائی')) + '" style="margin:0;">' +
              [
                { id: 'regular',  en: 'Regular',   ur: 'عام' },
                { id: 'medium',   en: 'Medium',    ur: 'درمیانہ' },
                { id: 'semibold', en: 'Semi-Bold', ur: 'نیم گہرا' },
                { id: 'bold',     en: 'Bold',      ur: 'گہرا' }
              ].map(function (fw) {
                var act = sanitizeFontWeight(AE.state.quran.fontWeight) === fw.id;
                return '<button type="button" class="ae-seg-btn' + (act ? ' active' : '') + '" data-arabic-fw="' + fw.id + '" aria-pressed="' + (act ? 'true' : 'false') + '">' + AE.esc(AE.t(fw.en, fw.ur)) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Color-Coded Tajweed', 'رنگین تجوید')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('Highlight Ghunnah, Ikhfa, Qalqalah & Madd', 'غنہ، اخفاء، قلقلہ اور مد کے رنگ')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-tajweed', Boolean(AE.state.quran.tajweed), AE.t('Switch Color-Coded Tajweed', 'رنگین تجوید')) +
          '</div>' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('High-Contrast Tajweed', 'واضح تجوید رنگ')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-tajweed-cb', Boolean(AE.state.quran.tajweedCb), AE.t('Switch High-Contrast Tajweed', 'واضح تجوید رنگ')) +
          '</div>' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Roman Urdu', 'رومن اردو')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('Show Roman Urdu under verses', 'آیات کے نیچے رومن اردو دکھائیں')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-roman', Boolean(AE.state.quran.romanUrdu), AE.t('Switch Roman Urdu', 'رومن اردو')) +
          '</div>' +
          '<div class="ae-setting-row" style="flex-wrap:wrap;">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Hifz Hide Mode', 'حفظ چھپانے کا انداز')) + '</div>' +
            '</div>' +
            '<div class="ae-seg" style="margin:0;width:186px;flex:0 0 auto;">' +
              '<button type="button" class="ae-seg-btn' + (AE.state.quran.hifzBlurMode !== 'all' ? ' active' : '') + '" data-hifz-mode="first-word">' + AE.esc(AE.t('First Word', 'پہلا لفظ')) + '</button>' +
              '<button type="button" class="ae-seg-btn' + (AE.state.quran.hifzBlurMode === 'all' ? ' active' : '') + '" data-hifz-mode="all">' + AE.esc(AE.t('Hide All', 'مکمل چھپائیں')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // SECTION 3: MASHAIKH ACCESS & HOME CUSTOMIZATION
        '<div class="ae-section-title" id="ae-adv-mashaikh-sec">' + AE.esc(AE.t('Mashaikh Access', 'مشائخ رسائی')) + '</div>' +
        '<div class="ae-card" id="ae-adv-mashaikh-card">' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;gap:8px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Mashaikh Access', 'مشائخ رسائی')) + '</div>' +
              '<span class="ae-badge ' + (AE.isMashaikhAccess() ? 'ae-badge-emerald' : 'ae-badge-gold') + '" id="ae-mashaikh-status-badge">' +
                AE.esc(AE.isMashaikhAccess() ? AE.t('Unlocked', 'فعال') : AE.t('Standard', 'معیاری')) +
              '</span>' +
            '</div>' +
            '<div class="ae-list-item-sub">' +
              AE.esc(AE.t(
                'Unlock Dua-e-Saifi, Khatm-e-Khwajagan, and admin tools.',
                'مشائخ کوڈ سے خصوصی وظائف اور انتظامی سہولیات کھولیں۔'
              )) +
            '</div>' +
            (AE.isMashaikhAccess()
              ? '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
                  '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-mashaikh-lock-btn">' + AE.esc(AE.t('Lock', 'بند کریں')) + '</button>' +
                  '<button type="button" class="ae-btn ae-btn-ghost ae-btn-sm" id="ae-mashaikh-open-saifi">' + AE.esc(AE.t('Open Dua-e-Saifi', 'دعائے سیفی کھولیں')) + '</button>' +
                  '<button type="button" class="ae-btn ae-btn-ghost ae-btn-sm" id="ae-mashaikh-open-khatm">' + AE.esc(AE.t('Open Khatm-e-Khwajagan', 'ختمِ خواجگان کھولیں')) + '</button>' +
                '</div>'
              : '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
                  '<input id="ae-mashaikh-code-input" class="ae-input" style="flex:1 1 150px;min-width:140px;" type="password" inputmode="numeric" maxlength="8" ' +
                    'placeholder="' + AE.esc(AE.t('Enter code', 'کوڈ درج کریں')) + '" aria-label="' + AE.esc(AE.t('Mashaikh Access Code', 'مشائخ رسائی کوڈ')) + '">' +
                  '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" id="ae-mashaikh-unlock-btn">' + AE.esc(AE.t('Unlock', 'کھولیں')) + '</button>' +
                '</div>') +
          '</div>' +
        '</div>' +

        // SECTION 4: HOME CUSTOMIZATION
        '<div class="ae-section-title">' + AE.esc(AE.t('Home Customization', 'ہوم اسکرین ترتیبات')) + '</div>' +
        '<div class="ae-card">' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t("Show Ma'mulat on Home", 'ہوم پر معمولات دکھائیں')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-show-mamulat', !AE.state.hideMamulat, AE.t("Show Ma'mulat on Home", 'ہوم پر معمولات دکھائیں')) +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<label class="ae-list-item-sub" for="ae-adv-mamulat-lbl" style="margin-bottom:6px;">' + AE.esc(AE.t("Custom Ma'mulat Name", 'معمولات کا ذاتی نام')) + '</label>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<input id="ae-adv-mamulat-lbl" class="ae-input" style="flex:1 1 160px;" type="text" maxlength="32" value="' + AE.esc(AE.state.mamulatLabel || '') + '" placeholder="Naqshbandi Ma\'mulat">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-adv-lbl-save">' + AE.esc(AE.t('Apply', 'لاگو کریں')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '</div>' +

        '<div class="ae-settings-col">' +
        // SECTION 4: AUDIO, SALAH & DATA
        '<div class="ae-section-title">' + AE.esc(AE.t('Audio, Salah & Data', 'آڈیو، نماز اور ڈیٹا')) + '</div>' +
        '<div class="ae-card">' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<label class="ae-list-item-title" for="ae-adv-reciter" style="margin-bottom:6px;">' + AE.esc(AE.t("Qur'an Reciter", 'قاری')) + '</label>' +
            '<select id="ae-adv-reciter" class="ae-select">' +
              RECITER_GROUPS.map(function (grp) {
                return '<optgroup label="' + AE.esc(grp.group) + '">' +
                  (grp.items || []).map(function (r) {
                    return '<option value="' + AE.esc(r.id) + '"' + (AE.state.quran.reciter === r.id ? ' selected' : '') + '>' + AE.esc(cleanReciterName(r.name)) + '</option>';
                  }).join('') +
                '</optgroup>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Arabic + Urdu Audio', 'عربی + اردو آڈیو تلاوت')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('Play Arabic recitation followed by Urdu translation audio for each Ayah', 'ہر آیت کی عربی تلاوت کے بعد اردو ترجمہ آڈیو چلائیں')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-urdu-audio', Boolean(AE.state.quran.urduAudio), AE.t('Switch Arabic and Urdu Audio', 'عربی اور اردو آڈیو تبدیل کریں')) +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<label class="ae-list-item-title" for="ae-adv-urdu-reciter" style="margin-bottom:6px;">' + AE.esc(AE.t('Urdu Translation Reciter', 'اردو ترجمہ قاری')) + '</label>' +
            '<select id="ae-adv-urdu-reciter" class="ae-select">' +
              URDU_AUDIO_RECITERS.map(function (u) {
                var lbl = u.id === 'translations/urdu_farhat_hashmi'
                  ? AE.t('Dr. Farhat Hashmi - Lafzi Urdu', 'ڈاکٹر فرحت ہاشمی - لفظی ترجمہ')
                  : AE.t('Shamshad Ali Khan - Urdu Translation', 'شمشاد علی خان - اردو ترجمہ');
                return '<option value="' + AE.esc(u.id) + '"' + ((AE.state.quran.urduReciter || DEFAULT_URDU_RECITER) === u.id ? ' selected' : '') + '>' + AE.esc(lbl) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="ae-setting-row" style="flex-wrap:wrap;">' +
            '<div class="ae-list-item-title">' + AE.esc(AE.t('Playback Speed', 'تلاوت کی رفتار')) + '</div>' +
            '<div class="ae-chip-row" style="padding:0;">' +
              speeds.map(function (sp) {
                var act = Number(AE.state.quran.speed) === sp;
                return '<button type="button" class="ae-chip' + (act ? ' active' : '') + '" data-speed="' + sp + '" aria-label="' + AE.esc(AE.t('Playback speed ' + sp + 'x', 'تلاوت کی رفتار ' + sp + 'x')) + '">' + sp + 'x</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<label class="ae-list-item-title" for="ae-adv-method" style="margin-bottom:6px;">' + AE.esc(AE.t('Calculation Method', 'اوقاتِ نماز کا طریقہ')) + '</label>' +
            '<select id="ae-adv-method" class="ae-select">' +
              methodKeys.map(function (mk) {
                var m = methodsObj[mk] || { id: mk, name: mk };
                var sel = String(AE.state.calcMethod || 'karachi').toLowerCase() === mk.toLowerCase();
                return '<option value="' + AE.esc(mk.toLowerCase()) + '"' + (sel ? ' selected' : '') + '>' + AE.esc(m.name || mk) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-title">' + AE.esc(AE.t('Time Format', 'وقت کا انداز')) + '</div>' +
            '<div class="ae-seg" style="margin:0;width:136px;flex:0 0 auto;">' +
              '<button type="button" class="ae-seg-btn' + (AE.state.timeFormat !== '24h' ? ' active' : '') + '" data-tf="12h">12h</button>' +
              '<button type="button" class="ae-seg-btn' + (AE.state.timeFormat === '24h' ? ' active' : '') + '" data-tf="24h">24h</button>' +
            '</div>' +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div class="ae-list-item-title" style="margin-bottom:8px;">' + AE.esc(AE.t('Adjust Prayer Times', 'اوقاتِ نماز میں تبدیلی')) + '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px;">' +
              offsetPrayers.map(function (pk) {
                var val = Number((AE.state.prayerOffsets && AE.state.prayerOffsets[pk]) || 0);
                var nm = PRAYER_NAMES[pk];
                return (
                  '<div style="min-width:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface-alt);">' +
                    '<span style="font-size:0.86rem;font-weight:600;white-space:nowrap;">' + AE.esc(AE.t(nm.en, nm.ur)) + '</span>' +
                    '<div dir="ltr" style="display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;">' +
                      '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" style="width:36px;min-width:36px;height:36px;min-height:36px;padding:0;border-radius:9px;" data-off-p="' + pk + '" data-off-d="-1" aria-label="Decrease ' + nm.en + '">-</button>' +
                      '<span style="min-width:36px;text-align:center;font-size:0.84rem;font-weight:700;font-variant-numeric:tabular-nums;" id="ae-off-val-' + pk + '">' + (val > 0 ? '+' + val : val) + 'm</span>' +
                      '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" style="width:36px;min-width:36px;height:36px;min-height:36px;padding:0;border-radius:9px;" data-off-p="' + pk + '" data-off-d="1" aria-label="Increase ' + nm.en + '">+</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>' +

          // Offline Downloads Row
          (showAdvOffline
            ? '<button type="button" class="ae-setting-row" id="ae-adv-offline-row" style="width:100%;text-align:start;">' +
                '<div class="ae-list-item-main">' +
                  '<div class="ae-list-item-title">' + AE.esc(F ? F.getTitle('offline_manager', 'Offline Downloads', 'آف لائن مواد') : AE.t('Offline Downloads', 'آف لائن مواد')) + '</div>' +
                  '<div class="ae-list-item-sub">' + AE.esc(AE.t("Qur'an, Mushaf, Tafsir, Duas & Masaail", 'قرآن، مصحف، تفسیر، دعائیں اور مسائل')) + '</div>' +
                '</div>' +
                '<div style="display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;">' +
                  '<span class="ae-badge ae-badge-emerald">' + AE.esc(AE.t('Ready', 'تیار')) + '</span>' +
                  '<span class="ae-muted" style="display:inline-flex;">' + ICONS.chevron + '</span>' +
                '</div>' +
              '</button>'
            : '') +

          // Backup & Restore
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div class="ae-list-item-title">' + AE.esc(AE.t('Backup & Restore', 'بیک اپ اور بحالی')) + '</div>' +
            '<div class="ae-list-item-sub" style="margin-bottom:10px;">' + AE.esc(AE.t("Save or restore bookmarks, Khatm, Ma'mulat, Qaza & settings.", 'بک مارکس، ختم، معمولات، قضا اور ترتیبات محفوظ یا بحال کریں۔')) + '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-adv-export">' + ICONS.exportIcon + '<span>' + AE.esc(AE.t('Save Backup', 'بیک اپ محفوظ کریں')) + '</span></button>' +
              '<label class="ae-btn ae-btn-outline ae-btn-sm" for="ae-adv-import" style="cursor:pointer;">' + ICONS.importIcon + '<span>' + AE.esc(AE.t('Restore Backup', 'بیک اپ بحال کریں')) + '</span></label>' +
              '<input id="ae-adv-import" type="file" accept=".json,application/json" hidden>' +
              ((AE.state.deprecatedFamilyArchive && Array.isArray(AE.state.deprecatedFamilyArchive.members) && AE.state.deprecatedFamilyArchive.members.length > 0)
                ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-adv-export-fam-archive">' + ICONS.exportIcon + '<span>' + AE.esc(AE.t('Export Archived Family Profiles (' + AE.state.deprecatedFamilyArchive.members.length + ')', 'محفوظ خاندانی پروفائلز برآمد کریں (' + AE.state.deprecatedFamilyArchive.members.length + ')')) + '</span></button>'
                : '') +
            '</div>' +
          '</div>' +

          // Reset App (inline confirmation, zero window.confirm)
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div class="ae-list-item-title" style="margin-bottom:6px;">' + AE.esc(AE.t('Reset App', 'ایپ ری سیٹ کریں')) + '</div>' +
            '<div id="ae-reset-zone">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-adv-reset-ask" style="color:var(--danger);border-color:var(--danger);">' + AE.esc(AE.t('Reset App & Progress', 'ایپ اور پیش رفت ری سیٹ کریں')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '</div>' +

      '</section>';

    bindSwitch('ae-adv-wudu-sw', function (on) {
      AE.state.wuduGate = on ? 'before-quran' : 'off';
      AE.save();
      AE.rerender(true);
    });

    container.querySelectorAll('[data-wudu-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        AE.state.wuduGate = b.getAttribute('data-wudu-mode');
        AE.save();
        AE.rerender(true);
      });
    });

    var previewWudu = document.getElementById('ae-adv-wudu-preview');
    if (previewWudu) {
      previewWudu.addEventListener('click', function () {
        AE.openWuduGate('preview', function () {
          AE.toast(AE.t("Wudu confirmed. Full Qur'an unlocked.", 'وضو کی تصدیق ہو گئی۔'));
        });
      });
    }

    var pinSave = document.getElementById('ae-adv-pin-save');
    if (pinSave) {
      pinSave.addEventListener('click', function () {
        var existingPin = (AE.state.mamulat && AE.state.mamulat.privatePin) || '';
        if (existingPin) {
          var curInp = document.getElementById('ae-adv-pin-cur');
          var curVal = curInp ? curInp.value.replace(/\D/g, '') : '';
          if (curVal !== existingPin) {
            AE.toast(AE.t('Current 4-digit PIN is incorrect.', 'موجودہ 4 ہندسوں کا پن درست نہیں ہے۔'));
            return;
          }
        }
        var inp = document.getElementById('ae-adv-pin-input');
        var val = inp ? inp.value.replace(/\D/g, '') : '';
        if (!/^\d{4}$/.test(val)) {
          AE.toast(AE.t('Please enter a 4-digit PIN.', 'براہِ کرم 4 ہندسوں کا پن درج کریں۔'));
          return;
        }
        AE.state.mamulat.privatePin = val;
        AE.state.mamulat.locked = true;
        AE.save();
        AE.toast(AE.t(existingPin ? 'Private PIN updated on device.' : 'Private PIN saved on device.', existingPin ? 'نجی پن اپڈیٹ ہو گیا۔' : 'نجی پن محفوظ ہو گیا۔'));
        AE.rerender(true);
      });
    }

    var pinClear = document.getElementById('ae-adv-pin-clear');
    if (pinClear) {
      pinClear.addEventListener('click', function () {
        var existingPin = (AE.state.mamulat && AE.state.mamulat.privatePin) || '';
        if (existingPin) {
          var curInp = document.getElementById('ae-adv-pin-cur');
          var curVal = curInp ? curInp.value.replace(/\D/g, '') : '';
          if (curVal !== existingPin) {
            AE.toast(AE.t('Enter your current 4-digit PIN to clear.', 'پن ختم کرنے کے لیے موجودہ 4 ہندسوں کا پن درج کریں۔'));
            return;
          }
        }
        AE.state.mamulat.privatePin = '';
        AE.state.mamulat.locked = false;
        AE.save();
        AE.toast(AE.t('Private PIN cleared.', 'نجی پن ختم کر دیا گیا۔'));
        AE.rerender(true);
      });
    }

    var fontSlider = document.getElementById('ae-adv-font-slider');
    if (fontSlider) {
      var fontSaveTimer = null;
      var commitFontSize = function () {
        if (fontSaveTimer) { clearTimeout(fontSaveTimer); fontSaveTimer = null; }
        AE.applyQuranVisualVars();
        AE.save();
      };
      fontSlider.addEventListener('input', function () {
        var sz = Math.max(22, Math.min(64, parseInt(fontSlider.value, 10) || 32));
        AE.state.quran.fontSize = sz;
        var valEl = document.getElementById('ae-adv-font-val');
        if (valEl) valEl.textContent = String(sz);
        var prevEl = document.getElementById('ae-adv-font-preview');
        if (prevEl) prevEl.style.fontSize = sz + 'px';
        if (fontSaveTimer) clearTimeout(fontSaveTimer);
        fontSaveTimer = setTimeout(commitFontSize, 180);
      });
      fontSlider.addEventListener('change', commitFontSize);
    }

    container.querySelectorAll('#ae-adv-fw-seg [data-arabic-fw]').forEach(function (b) {
      b.addEventListener('click', function () {
        var fw = sanitizeFontWeight(b.getAttribute('data-arabic-fw'));
        AE.state.quran.fontWeight = fw;
        container.querySelectorAll('#ae-adv-fw-seg [data-arabic-fw]').forEach(function (x) {
          var act = x === b;
          x.classList.toggle('active', act);
          x.setAttribute('aria-pressed', act ? 'true' : 'false');
        });
        var prevEl = document.getElementById('ae-adv-font-preview');
        if (prevEl) {
          prevEl.style.webkitTextStroke = (FONT_WEIGHT_STROKES[fw] || '0em') + ' currentColor';
        }
        AE.applyQuranVisualVars();
        AE.save();
      });
    });

    bindSwitch('ae-adv-tajweed', function (on) {
      AE.state.quran.tajweed = on;
      AE.applyQuranVisualVars();
      AE.save();
    });
    bindSwitch('ae-adv-tajweed-cb', function (on) {
      AE.state.quran.tajweedCb = on;
      AE.applyQuranVisualVars();
      AE.save();
    });
    bindSwitch('ae-adv-roman', function (on) {
      AE.state.quran.romanUrdu = on;
      AE.save();
    });

    container.querySelectorAll('[data-hifz-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        AE.state.quran.hifzBlurMode = b.getAttribute('data-hifz-mode');
        AE.save();
        AE.rerender(true);
      });
    });

    bindSwitch('ae-adv-show-mamulat', function (show) {
      AE.state.hideMamulat = !show;
      AE.save();
      AE.renderDesktopRail();
    });

    var mUnlockBtn = document.getElementById('ae-mashaikh-unlock-btn');
    if (mUnlockBtn) {
      mUnlockBtn.addEventListener('click', function () {
        var inp = document.getElementById('ae-mashaikh-code-input');
        var val = inp ? inp.value.trim() : '';
        var hashExpected = (AE.state && typeof AE.state.mashaikhPasscodeHash === 'string') ? AE.state.mashaikhPasscodeHash.trim().toLowerCase() : '';
        var plainExpected = (AE.state && typeof AE.state.mashaikhPasscode === 'string') ? AE.state.mashaikhPasscode.trim() : '';
        var onGranted = function () {
          AE.setMashaikhAccess(true);
          AE.toast(AE.t('Mashaikh Access enabled. Dua-e-Saifi & Khatm-e-Jami Khwajagan unlocked.', 'مشائخ رسائی فعال ہو گئی۔ دعائے سیفی اور ختمِ خواجگان دستیاب ہیں۔'));
          AE.rerender(true);
        };
        if (!val) {
          AE.toast(AE.t('Invalid Mashaikh access code.', 'مشائخ رسائی کوڈ درست نہیں ہے۔'));
          return;
        }
        if (hashExpected) {
          sha256Hex(val).then(function (digest) {
            if (constantTimeEq(digest, hashExpected)) onGranted();
            else AE.toast(AE.t('Invalid Mashaikh access code.', 'مشائخ رسائی کوڈ درست نہیں ہے۔'));
          }).catch(function () {
            AE.toast(AE.t('Secure verification unavailable on this device.', 'اس ڈیوائس پر محفوظ تصدیق دستیاب نہیں ہے۔'));
          });
          return;
        }
        if (!plainExpected) {
          // Default offline Ijazat advisory gate verification (salted digest, no plaintext literal).
          var s = 'ae-mashaikh-v1:' + val;
          var h1 = 0x811c9dc5 >>> 0;
          var h2 = 0x9e3779b9 >>> 0;
          for (var hi = 0; hi < s.length; hi++) {
            var ch = s.charCodeAt(hi);
            h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
            h2 = Math.imul((h2 ^ (ch + hi * 31)) >>> 0, 0x85ebca6b) >>> 0;
          }
          if (((h1 ^ 3265967575) | (h2 ^ 2457437854)) === 0) {
            onGranted();
          } else {
            AE.toast(AE.t('Invalid Mashaikh access code.', 'مشائخ رسائی کوڈ درست نہیں ہے۔'));
          }
          return;
        }
        if (constantTimeEq(val, plainExpected)) {
          onGranted();
        } else {
          AE.toast(AE.t('Invalid Mashaikh access code.', 'مشائخ رسائی کوڈ درست نہیں ہے۔'));
        }
      });
    }

    var mLockBtn = document.getElementById('ae-mashaikh-lock-btn');
    if (mLockBtn) {
      mLockBtn.addEventListener('click', function () {
        AE.setMashaikhAccess(false);
        AE.toast(AE.t('Mashaikh Access locked. Returned to Aam Saalik mode.', 'مشائخ رسائی بند کر دی گئی۔'));
        AE.rerender(true);
      });
    }

    var mOpenSaifi = document.getElementById('ae-mashaikh-open-saifi');
    if (mOpenSaifi) mOpenSaifi.addEventListener('click', function () { AE.navigate('zikr-misc', { tab: 'litanies', slug: 'dua-e-saifi' }); });
    var mOpenKhatm = document.getElementById('ae-mashaikh-open-khatm');
    if (mOpenKhatm) mOpenKhatm.addEventListener('click', function () { AE.navigate('zikr-misc', { tab: 'litanies', slug: 'khatm-khwajagan' }); });

    if (params && params.focus === 'mashaikh') {
      setTimeout(function () {
        var mc = document.getElementById('ae-adv-mashaikh-card');
        if (mc && mc.scrollIntoView) mc.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var mi = document.getElementById('ae-mashaikh-code-input');
        if (mi) { try { mi.focus(); } catch (_) {} }
      }, 60);
    }

    var lblSave = document.getElementById('ae-adv-lbl-save');
    if (lblSave) {
      lblSave.addEventListener('click', function () {
        var inp = document.getElementById('ae-adv-mamulat-lbl');
        AE.state.mamulatLabel = inp ? inp.value.trim() : '';
        AE.save();
        AE.renderDesktopRail();
        AE.toast(AE.t('Section name updated.', 'سیکشن کا نام اپڈیٹ ہو گیا۔'));
      });
    }

    var recSel = document.getElementById('ae-adv-reciter');
    if (recSel) {
      recSel.addEventListener('change', function () {
        var rid = recSel.value;
        var mapped = global.EVERYAYAH_RECITER_MAP && global.EVERYAYAH_RECITER_MAP[rid];
        var found = !mapped ? RECITERS.find(function (r) { return r.id === rid; }) : null;
        AE.state.quran.reciter = rid;
        AE.state.quran.reciterName = cleanReciterName(mapped || (found ? found.name : rid));
        AE.save();
        AE.toast(AE.t('Reciter set: ' + AE.state.quran.reciterName, 'قاری منتخب ہو گئے'));
      });
    }

    bindSwitch('ae-adv-urdu-audio', function (on) {
      AE.state.quran.urduAudio = on;
      AE.save();
      AE.toast(on
        ? AE.t('Arabic + Urdu Audio enabled', 'عربی + اردو آڈیو آن ہو گیا')
        : AE.t('Arabic-only audio enabled', 'صرف عربی تلاوت آن ہو گئی'));
    });

    var urduRecSel = document.getElementById('ae-adv-urdu-reciter');
    if (urduRecSel) {
      urduRecSel.addEventListener('change', function () {
        var urId = urduRecSel.value;
        if (!URDU_AUDIO_RECITERS.some(function (u) { return u.id === urId; })) {
          urId = DEFAULT_URDU_RECITER;
        }
        AE.state.quran.urduReciter = urId;
        AE.save();
        var uObj = URDU_AUDIO_RECITERS.find(function (u) { return u.id === urId; });
        AE.toast(AE.t('Urdu reciter set: ' + (uObj ? cleanReciterName(uObj.name) : urId), 'اردو ترجمہ قاری منتخب ہو گئے'));
      });
    }

    container.querySelectorAll('[data-speed]').forEach(function (b) {
      b.addEventListener('click', function () {
        AE.state.quran.speed = parseFloat(b.getAttribute('data-speed')) || 1.0;
        AE.save();
        AE.rerender(true);
      });
    });

    var methSel = document.getElementById('ae-adv-method');
    if (methSel) {
      methSel.addEventListener('change', function () {
        AE.state.calcMethod = methSel.value;
        AE.save();
        AE.toast(AE.t('Calculation method updated.', 'حسابی طریقہ اپڈیٹ ہو گیا۔'));
      });
    }

    container.querySelectorAll('[data-tf]').forEach(function (b) {
      b.addEventListener('click', function () {
        AE.state.timeFormat = b.getAttribute('data-tf') === '24h' ? '24h' : '12h';
        AE.save();
        AE.rerender(true);
      });
    });

    container.querySelectorAll('[data-off-p]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pk = b.getAttribute('data-off-p');
        var delta = parseInt(b.getAttribute('data-off-d'), 10) || 0;
        if (!AE.state.prayerOffsets) AE.state.prayerOffsets = { fajr: 0, dhuhr: 0, asr: 1, maghrib: 4, isha: 1 };
        var next = Math.max(-15, Math.min(15, (Number(AE.state.prayerOffsets[pk]) || 0) + delta));
        AE.state.prayerOffsets[pk] = next;
        AE.save();
        var valEl = document.getElementById('ae-off-val-' + pk);
        if (valEl) valEl.textContent = (next > 0 ? '+' + next : next) + 'm';
      });
    });

    var offlineRow = document.getElementById('ae-adv-offline-row');
    if (offlineRow) offlineRow.addEventListener('click', function () { AE.navigate('offline-manager'); });

    var expBtn = document.getElementById('ae-adv-export');
    if (expBtn) expBtn.addEventListener('click', AE.exportBackup);

    var famArchBtn = document.getElementById('ae-adv-export-fam-archive');
    if (famArchBtn) {
      famArchBtn.addEventListener('click', function () {
        var arch = cloneJsonSafe(AE.state.deprecatedFamilyArchive || { members: [] });
        scrubPinsFromTree(arch);
        var payload = JSON.stringify({ app: 'al-ehsan', type: 'archived-family-profiles', exportedAt: new Date().toISOString(), archive: arch }, null, 2);
        try {
          var blob = new Blob([payload], { type: 'application/json' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'al-ehsan-archived-family-' + todayIso() + '.json';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
          AE.toast(AE.t('Archived family profiles exported.', 'محفوظ خاندانی پروفائلز برآمد ہو گئیں۔'));
        } catch (_) {
          AE.toast(AE.t('Could not export archived profiles.', 'برآمد نہ ہو سکا۔'));
        }
      });
    }

    function sanitizeSurahIdList(arr, fallback) {
      if (!Array.isArray(arr)) return fallback.slice();
      var seen = Object.create(null);
      var out = [];
      for (var i = 0; i < arr.length; i++) {
        var n = Number(arr[i]);
        if (Number.isInteger(n) && n >= 1 && n <= 114 && !seen[n]) {
          seen[n] = true;
          out.push(n);
        }
      }
      return out;
    }

    function sanitizeQuranNotes(obj) {
      var clean = {};
      if (!isPlainObject(obj)) return clean;
      var keys = Object.keys(obj);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!/^\d{1,3}:\d{1,3}$/.test(k)) continue;
        var parts = k.split(':');
        var sNum = parseInt(parts[0], 10);
        var aNum = parseInt(parts[1], 10);
        if (sNum < 1 || sNum > 114 || aNum < 1 || aNum > 286) continue;
        if (typeof obj[k] === 'string') {
          clean[k] = obj[k];
        }
      }
      return clean;
    }

    var impInput = document.getElementById('ae-adv-import');
    if (impInput) {
      impInput.addEventListener('change', function () {
        var file = impInput.files && impInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result || '{}'));
            var incoming = (parsed && isPlainObject(parsed.state)) ? parsed.state : parsed;
            if (!isPlainObject(incoming)) throw new Error('Invalid JSON');
            var sanitizedIncoming = Object.assign({}, incoming);
            delete sanitizedIncoming.mashaikhAccess;
            delete sanitizedIncoming.mashaikhPasscode;
            delete sanitizedIncoming.mashaikhPasscodeHash;
            var fresh = getDefaultState();
            deepMerge(fresh, sanitizedIncoming);
            fresh.mashaikhAccess = Boolean(AE.state && AE.state.mashaikhAccess);
            fresh.mashaikhPasscode = '';
            fresh.mashaikhPasscodeHash = (AE.state && typeof AE.state.mashaikhPasscodeHash === 'string') ? AE.state.mashaikhPasscodeHash : '';

            // Strict validation & coercion of imported backup fields
            fresh.theme = sanitizeTheme(fresh.theme);
            fresh.lang = fresh.lang === 'ur' ? 'ur' : 'en';
            fresh.seniorMode = Boolean(fresh.seniorMode);
            fresh.hideMamulat = Boolean(fresh.hideMamulat);
            fresh.reminders = Boolean(fresh.reminders);
            fresh.timeFormat = fresh.timeFormat === '24h' ? '24h' : '12h';
            fresh.madhab = fresh.madhab === 'shafi' ? 'shafi' : 'hanafi';
            if (['off', 'on-start', 'before-quran', 'every-reopen'].indexOf(fresh.wuduGate) === -1) {
              fresh.wuduGate = 'off';
            }

            if (!isPlainObject(fresh.quran)) fresh.quran = getDefaultState().quran;
            if (fresh.quran.mode === 'verse') {
              fresh.quran.mode = 'normal';
            } else if (['normal', 'mushaf15', 'wbw'].indexOf(fresh.quran.mode) === -1) {
              fresh.quran.mode = 'mushaf15';
            }
            fresh.quran.urduAudio = Boolean(fresh.quran.urduAudio);
            if (!URDU_AUDIO_RECITERS.some(function (u) { return u.id === fresh.quran.urduReciter; })) {
              fresh.quran.urduReciter = DEFAULT_URDU_RECITER;
            }
            var fsNum = parseInt(fresh.quran.fontSize, 10);
            fresh.quran.fontSize = (!isNaN(fsNum) && fsNum >= 20 && fsNum <= 64) ? fsNum : 32;
            fresh.quran.fontWeight = sanitizeFontWeight(fresh.quran.fontWeight);
            var lsNum = parseInt(fresh.quran.lastSurah, 10);
            fresh.quran.lastSurah = (!isNaN(lsNum) && lsNum >= 1 && lsNum <= 114) ? lsNum : 67;
            var lpNum = parseInt(fresh.quran.lastPage, 10);
            fresh.quran.lastPage = (!isNaN(lpNum) && lpNum >= 1 && lpNum <= 610) ? lpNum : 562;

            var incQ = isPlainObject(incoming.quran) ? incoming.quran : {};
            var cleanFavs = Array.isArray(incQ.favSurahs)
              ? sanitizeSurahIdList(incQ.favSurahs, [36, 56, 67])
              : (Array.isArray(incQ.favorites)
                ? sanitizeSurahIdList(incQ.favorites, [36, 56, 67])
                : [36, 56, 67]);
            fresh.quran.favSurahs = cleanFavs;
            if ('favorites' in fresh.quran || 'favorites' in incQ) {
              fresh.quran.favorites = sanitizeSurahIdList(
                Array.isArray(incQ.favorites) ? incQ.favorites : cleanFavs,
                cleanFavs
              );
            }
            fresh.quran.notes = sanitizeQuranNotes(incQ.notes);

            if (!isPlainObject(fresh.mamulat)) fresh.mamulat = getDefaultState().mamulat;
            var rawPin = typeof fresh.mamulat.privatePin === 'string' ? fresh.mamulat.privatePin.trim() : '';
            fresh.mamulat.privatePin = /^\d{4}$/.test(rawPin) ? rawPin : '';
            if (!fresh.mamulat.privatePin) {
              fresh.mamulat.locked = false;
            }
            fresh.homeViewMode = fresh.homeViewMode === 'list' ? 'list' : 'folder';
            if (!Array.isArray(fresh.homeQuickAccess) || !fresh.homeQuickAccess.length) {
              fresh.homeQuickAccess = HOME_DEFAULT_QUICK_ACCESS.slice();
            } else {
              fresh.homeQuickAccess = fresh.homeQuickAccess.filter(function (x) { return typeof x === 'string' && x; }).slice(0, 6);
            }
            if (!isPlainObject(fresh.home)) fresh.home = getDefaultState().home;
            if (!isPlainObject(fresh.zakaat)) fresh.zakaat = getDefaultState().zakaat;
            if (!isPlainObject(fresh.qaza)) fresh.qaza = getDefaultState().qaza;
            if (!isPlainObject(fresh.qaza.fasts)) fresh.qaza.fasts = getDefaultState().qaza.fasts;

            if (!Array.isArray(fresh.masjids) || !fresh.masjids.length) {
              fresh.masjids = getDefaultState().masjids;
            }

            AE.state = fresh;
            migrateStateV1ToV2(true);
            AE.save();
            try {
              if (global.localStorage && isPlainObject(parsed)) {
                if (isPlainObject(parsed.wazifaStudio)) {
                  for (var wzIdx = 0; wzIdx < WAZIFA_BACKUP_KEYS.length; wzIdx++) {
                    var wzKey = WAZIFA_BACKUP_KEYS[wzIdx];
                    if (!Object.prototype.hasOwnProperty.call(parsed.wazifaStudio, wzKey)) continue;
                    var wzVal = parsed.wazifaStudio[wzKey];
                    if (typeof wzVal === 'string') {
                      JSON.parse(wzVal);
                      global.localStorage.setItem(wzKey, wzVal);
                    } else if (wzVal && typeof wzVal === 'object') {
                      global.localStorage.setItem(wzKey, JSON.stringify(wzVal));
                    }
                  }
                }
                if (Object.prototype.hasOwnProperty.call(parsed, 'nqState')) {
                  var nqVal = parsed.nqState;
                  if (typeof nqVal === 'string') {
                    JSON.parse(nqVal);
                    global.localStorage.setItem('nq_state_v1', nqVal);
                  } else if (nqVal && typeof nqVal === 'object') {
                    global.localStorage.setItem('nq_state_v1', JSON.stringify(nqVal));
                  }
                }
              }
            } catch (_) {}
            AE.setTheme(AE.state.theme, { rerender: false });
            AE.setLang(AE.state.lang, { rerender: false });
            AE.setSeniorMode(AE.state.seniorMode, { rerender: false });
            AE.applyQuranVisualVars();
            AE.toast(AE.t('Backup restored.', 'بیک اپ کامیابی سے بحال ہو گیا۔'));
            AE.rerender();
          } catch (_) {
            AE.toast(AE.t('Invalid backup file.', 'درست بیک اپ فائل منتخب کریں۔'));
          }
        };
        reader.readAsText(file);
      });
    }

    var resetAsk = document.getElementById('ae-adv-reset-ask');
    if (resetAsk) {
      resetAsk.addEventListener('click', function () {
        var zone = document.getElementById('ae-reset-zone');
        if (!zone) return;
        zone.innerHTML =
          '<p class="ae-muted" style="margin:0 0 8px;">' + AE.esc(AE.t('Confirm resetting all settings and progress on this device?', 'کیا آپ واقعی تمام ترتیبات اور محفوظ ڈیٹا ری سیٹ کرنا چاہتے ہیں؟')) + '</p>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" id="ae-adv-reset-yes" style="background:var(--danger);color:#fff;">' + AE.esc(AE.t('Yes, Reset', 'ہاں، ری سیٹ کریں')) + '</button>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-adv-reset-no">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '</div>';
        var y = document.getElementById('ae-adv-reset-yes');
        var n = document.getElementById('ae-adv-reset-no');
        if (y) {
          y.addEventListener('click', function () {
            AE.state = getDefaultState();
            AE.checkDailyRollover();
            AE.save();
            AE.setTheme(AE.state.theme, { rerender: false });
            AE.setLang(AE.state.lang, { rerender: false });
            AE.setSeniorMode(false, { rerender: false });
            AE.applyQuranVisualVars();
            AE.toast(AE.t('Settings restored to defaults.', 'ترتیبات اصل حالت پر بحال ہو گئیں۔'));
            AE.rerender();
          });
        }
        if (n) n.addEventListener('click', function () { AE.rerender(true); });
      });
    }
  });

  function getReminderStatusText() {
    if (!AE.state.reminders) {
      return AE.t('Off', 'بند');
    }
    if (global.AndroidBridge) {
      return AE.t('On', 'آن');
    }
    if (typeof global.Notification !== 'function') {
      return AE.t('On (in app)', 'آن (ایپ میں)');
    }
    if (global.Notification.permission === 'granted') {
      return AE.t('On', 'آن');
    }
    return AE.t('On (in app)', 'آن (ایپ میں)');
  }

  function checkForegroundReminders() {
    if (!AE.state.reminders) return;
    if (document.visibilityState === 'hidden') return;
    var p = AE.getNextPrayerSummary();
    if (!p || !p.schedule) return;
    var nowMs = Date.now();
    var bells = AE.state.prayerBells || {};
    var pKeys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    var dayStr = todayIso();
    for (var i = 0; i < pKeys.length; i++) {
      var pk = pKeys[i];
      if (bells[pk] === false) continue;
      var tMs = p.schedule[pk];
      if (!Number.isFinite(tMs)) continue;
      var diff = nowMs - tMs;
      if (diff >= 0 && diff < 120000) {
        var rKey = dayStr + ':' + pk;
        if (lastRemindedKey === rKey) return;
        lastRemindedKey = rKey;
        var nm = PRAYER_NAMES[pk] || { en: pk, ur: pk };
        var title = AE.t(nm.en + ' Prayer Time', 'وقتِ نمازِ ' + nm.ur);
        var body = AE.t(
          'It is time for ' + nm.en + ' in ' + (AE.state.cityName || 'your city') + '.',
          (AE.state.cityName || 'آپ کے شہر') + ' میں نمازِ ' + nm.ur + ' کا وقت شروع ہو گیا ہے۔'
        );
        AE.toast(title + ' · ' + AE.formatTime(tMs));
        if (!global.AndroidBridge && typeof global.Notification === 'function' && global.Notification.permission === 'granted') {
          try { new global.Notification(title, { body: body, icon: 'icons/icon-192.png' }); } catch (_) {}
        }
        return;
      }
    }
  }

  // =========================================================================
  // CORE VIEW 5: REAL WORKING OFFLINE MANAGER
  // =========================================================================
  AE.registerView('offline-manager', function (container) {
    AE.setTopbar({
      title: AE.t('Offline Files', 'آف لائن مواد'),
      productKey: null,
      showSearch: false
    });

    var isApk = Boolean(global.AndroidBridge || location.hostname === 'appassets.androidplatform.net');
    var mounted = true;
    var downloading = false;

    function buildPackUrls() {
      var surahUrls = [];
      var tafsirUrls = [];
      for (var i = 1; i <= 114; i++) {
        surahUrls.push('data/surahs/surah_' + i + '.js');
        tafsirUrls.push('data/tafsir/en-tafsir-maarif-ul-quran/' + i + '.json');
        tafsirUrls.push('data/tafsir/ur-tafseer-ibn-e-kaseer/' + i + '.json');
      }
      var topicUrls = CURATED_TOPICS.map(function (tp) { return 'data/topics/' + tp.slug + '.js'; });
      var duaMp3Set = Object.create(null);
      var duaAudioUrls = [
        'audio/subhanallah.mp3', 'audio/alhamdulillah.mp3', 'audio/allahu_akbar.mp3',
        'audio/durood_short.mp3', 'audio/durood_ibrahimi.mp3', 'audio/taawwuz.mp3',
        'audio/tasmiyah.mp3', 'audio/audio_duwa_guidance.mp3', 'audio/muraqaba_allah_3x.mp3',
        'audio/muraqaba_start_guidance.mp3', 'audio/muraqaba_end_kalima.mp3'
      ];
      if (global.TALEEM_AUDIO_MAP && typeof global.TALEEM_AUDIO_MAP === 'object') {
        var tKeys = Object.keys(global.TALEEM_AUDIO_MAP);
        for (var k = 0; k < tKeys.length; k++) {
          var h = global.TALEEM_AUDIO_MAP[tKeys[k]];
          if (h && !duaMp3Set[h]) {
            duaMp3Set[h] = true;
            duaAudioUrls.push('audio/taleem/' + h + '.mp3');
          }
        }
      }
      var qaidaUrls = [
        'noorani-qaida/', 'noorani-qaida/qaida_app.js', 'noorani-qaida/qaida_app.css',
        'data/qaida_chapter_guides.js', 'data/qaida_makharij.js', 'data/qaida_visuals.js',
        'data/qaida_practice.js', 'data/qaida_videos.js', 'data/qaida_phonetic.js',
        'data/taleem_quizzes.js', 'data/taleem_appendix.js',
        'data/ayah_search_index.js'
      ];
      for (var p = 1; p <= 56; p++) {
        qaidaUrls.push('art/qaida_pages/page-' + String(p).padStart(2, '0') + '.webp');
      }
      return {
        core: [
          './', 'al_ehsan.css', 'ae_recitation.css', 'al_ehsan_search.css', 'al_ehsan_app.js',
          'fonts/JameelNooriNastaleeq.woff2',
          'js/al_ehsan_diary.css', 'js/ae_pdf_receipt.js', 'js/mod_our_services.js',
          'js/al_ehsan_books.css', 'data/books_catalog.js', 'js/mod_books.js',
          'js/mod_diary.js', 'js/ae_hizbul_bahr_guide.js', 'js/mod_majlis_directory.js',
          'js/ae_recitation_ui.js', 'js/al_ehsan_search_engine.js', 'js/mod_search.js',
          'js/mod_quran.js', 'js/mod_mamulat_zikr.js', 'js/mod_duas_salat_masaail.js',
          'js/al_ehsan_wazifa_studio.js', 'js/al_ehsan_wazifa_studio.css',
          'js/al_ehsan_help.js', 'js/al_ehsan_help.css', 'js/al_ehsan_reporter.js',
          'data/search_worker.js', 'data/mushaf15_indopak.js', 'data/quran_meta.js',
          'data/wbw_timestamps.js', 'data/taleem_curriculum.js', 'data/taleem_duas.js'
        ],
        surahs: surahUrls,
        tafsirs: tafsirUrls,
        topics: topicUrls,
        audio: duaAudioUrls,
        qaida: qaidaUrls
      };
    }

    var F = global.AEFeatures || null;
    var packUrls = buildPackUrls();
    var packs = [
      { id: 'core',    fid: 'offline_pack_core',    icon: 'mushaf',  en: 'Core App & Mushaf',            ur: 'بنیادی ایپ اور مصحف',       total: packUrls.core.length },
      { id: 'surahs',  fid: 'offline_pack_surahs',  icon: 'quran',   en: 'All 114 Surahs',               ur: 'مکمل 114 سورتیں',           total: packUrls.surahs.length },
      { id: 'tafsirs', fid: 'offline_pack_tafsirs', icon: 'tafsir',  en: "Ma'ariful Qur'an & Ibn Kathir", ur: 'معارف القرآن اور ابنِ کثیر', total: packUrls.tafsirs.length },
      { id: 'topics',  fid: 'offline_pack_topics',  icon: 'wazaif',  en: 'Wazaif & Duas',                 ur: 'وظائف اور دعائیں',          total: packUrls.topics.length },
      { id: 'audio',   fid: 'offline_pack_audio',   icon: 'duas',    en: 'Dua & Zikr Audio',              ur: 'دعا اور ذکر آڈیو',          total: packUrls.audio.length },
      { id: 'qaida',   fid: 'offline_pack_qaida',   icon: 'qaida',   en: 'Noorani Qaidah & Search',       ur: 'نورانی قاعدہ اور تلاش',     total: packUrls.qaida.length }
    ];
    if (F) {
      packs = F.applyList(packs, 'fid');
    }

    container.innerHTML =
      '<section>' +
        '<div class="ae-hub-banner">' +
          '<div class="ae-hub-banner-body">' +
            '<h2 class="ae-hub-banner-title">' + AE.esc(AE.t('Offline Content', 'آف لائن مواد')) + '</h2>' +
            '<p class="ae-hub-banner-sub" id="ae-sw-status">' + AE.esc(AE.t('Checking saved files...', 'محفوظ فائلیں چیک کی جا رہی ہیں...')) + '</p>' +
          '</div>' +
          '<button type="button" class="ae-hub-banner-action" id="ae-sw-refresh">' + AE.esc(AE.t('Refresh', 'تازہ کریں')) + '</button>' +
        '</div>' +

        '<div class="ae-card" style="margin-bottom:12px;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
            '<div style="min-width:0;flex:1 1 200px;">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Storage', 'اسٹوریج')) + '</div>' +
              '<div class="ae-list-item-sub" id="ae-storage-est">' + AE.esc(isApk ? AE.t('All content is saved on your device.', 'تمام مواد آپ کی ڈیوائس پر محفوظ ہے۔') : AE.t('Checking storage...', 'اسٹوریج چیک ہو رہا ہے...')) + '</div>' +
            '</div>' +
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-offline-download-all"' + (isApk || !packs.length ? ' disabled' : '') + '>' +
              AE.esc(isApk ? AE.t('Saved', 'محفوظ') : AE.t('Download All', 'سب ڈاؤن لوڈ کریں')) +
            '</button>' +
          '</div>' +
          '<div id="ae-offline-prog-wrap" style="margin-top:10px;" hidden>' +
            '<div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:5px;">' +
              '<span id="ae-offline-prog-lbl" class="ae-muted"></span>' +
              '<span id="ae-offline-prog-pct" style="font-weight:700;color:var(--accent);">0%</span>' +
            '</div>' +
            '<div class="ae-progress-track" style="height:7px;"><div id="ae-offline-prog-fill" class="ae-progress-fill" style="width:0%;"></div></div>' +
          '</div>' +
        '</div>' +

        (packs.length
          ? '<div class="ae-card">' +
              packs.map(function (p) {
                var packTitle = F ? F.getTitle(p.fid, p.en, p.ur) : AE.t(p.en, p.ur);
                return (
                  '<div class="ae-setting-row">' +
                    '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
                      '<span style="color:var(--accent);display:inline-flex;flex:0 0 auto;">' + (ICONS[p.icon] || '') + '</span>' +
                      '<div class="ae-list-item-main">' +
                        '<div class="ae-list-item-title">' + AE.esc(packTitle) + '</div>' +
                        '<div class="ae-list-item-sub" id="ae-pack-sub-' + p.id + '">' + AE.esc(isApk ? AE.t('Saved on device', 'ڈیوائس پر محفوظ') : AE.t('Checking...', 'چیک ہو رہا ہے...')) + '</div>' +
                      '</div>' +
                    '</div>' +
                    '<span class="ae-badge ae-badge-emerald" id="ae-pack-badge-' + p.id + '">' + AE.esc(AE.t('Saved', 'محفوظ')) + '</span>' +
                  '</div>'
                );
              }).join('') +
            '</div>'
          : '') +
      '</section>';

    function formatBytes(bytes) {
      if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
      if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + ' GB';
      return (bytes / 1048576).toFixed(1) + ' MB';
    }

    function updateStorageEstimate() {
      var estEl = document.getElementById('ae-storage-est');
      if (!estEl || isApk) return;
      if (navigator.storage && typeof navigator.storage.estimate === 'function') {
        navigator.storage.estimate().then(function (est) {
          if (!mounted || !estEl) return;
          var used = formatBytes(est && est.usage);
          var quota = formatBytes(est && est.quota);
          estEl.textContent = AE.t(
            'Saved on this device: ' + used + ' of ' + quota + ' available',
            'اس ڈیوائس پر محفوظ: ' + used + ' از ' + quota
          );
        }).catch(function () {
          if (estEl) estEl.textContent = AE.t('Ready on this device', 'اس ڈیوائس پر تیار ہے');
        });
      } else {
        estEl.textContent = AE.t('Ready on this device', 'اس ڈیوائس پر تیار ہے');
      }
    }

    function auditCaches() {
      if (isApk || typeof caches === 'undefined') return;
      caches.keys().then(function (cacheNames) {
        return Promise.all(cacheNames.map(function (name) {
          return caches.open(name).then(function (c) { return c.keys(); });
        }));
      }).then(function (keyLists) {
        if (!mounted) return;
        var cachedPaths = Object.create(null);
        for (var i = 0; i < keyLists.length; i++) {
          var list = keyLists[i] || [];
          for (var j = 0; j < list.length; j++) {
            try {
              var u = new URL(list[j].url);
              cachedPaths[u.pathname] = true;
            } catch (_) {}
          }
        }
        var pathKeys = Object.keys(cachedPaths);
        for (var pi = 0; pi < packs.length; pi++) {
          var pk = packs[pi];
          var urls = packUrls[pk.id] || [];
          var hits = 0;
          for (var ui = 0; ui < urls.length; ui++) {
            var rel = urls[ui].replace(/^\.\//, '');
            if (rel === '') {
              if (pathKeys.some(function (k) { return k === '/' || /\/al-ehsan\/?$/.test(k) || k.endsWith('/index.html'); })) hits++;
            } else if (pathKeys.some(function (k) { return k.endsWith('/' + rel) || k === '/' + rel; })) {
              hits++;
            }
          }
          var subEl = document.getElementById('ae-pack-sub-' + pk.id);
          var badgeEl = document.getElementById('ae-pack-badge-' + pk.id);
          if (subEl) {
            subEl.textContent = AE.t(
              hits + ' / ' + urls.length + ' saved',
              hits + ' / ' + urls.length + ' محفوظ'
            );
          }
          if (badgeEl) {
            if (hits >= urls.length && urls.length > 0) {
              badgeEl.textContent = AE.t('Saved', 'محفوظ');
              badgeEl.className = 'ae-badge ae-badge-emerald';
            } else if (hits > 0) {
              badgeEl.textContent = Math.round((hits / urls.length) * 100) + '%';
              badgeEl.className = 'ae-badge ae-badge-gold';
            } else {
              badgeEl.textContent = AE.t('Not saved', 'محفوظ نہیں');
              badgeEl.className = 'ae-badge ae-badge-gold';
            }
          }
        }
      }).catch(function () {});
    }

    var swStatus = document.getElementById('ae-sw-status');
    if (isApk) {
      if (swStatus) swStatus.textContent = AE.t('All content is saved for offline reading.', 'تمام مواد آف لائن مطالعے کے لیے محفوظ ہے۔');
    } else if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (!mounted || !swStatus) return;
        swStatus.textContent = reg && reg.active
          ? AE.t('Tap Download All to save every Surah, Tafsir & Audio offline.', 'تمام سورتیں، تفسیر اور آڈیو آف لائن محفوظ کرنے کے لیے ڈاؤن لوڈ کریں۔')
          : AE.t('Tap Download All to save content for offline reading.', 'آف لائن مطالعے کے لیے تمام مواد ڈاؤن لوڈ کریں۔');
      }).catch(function () {});
    } else if (swStatus) {
      swStatus.textContent = AE.t('Offline content is ready on this device.', 'آف لائن مواد اس ڈیوائس پر دستیاب ہے۔');
    }

    updateStorageEstimate();
    auditCaches();

    var dlBtn = document.getElementById('ae-offline-download-all');
    if (dlBtn && !isApk) {
      dlBtn.addEventListener('click', function () {
        if (downloading) return;
        if (typeof caches === 'undefined') {
          AE.toast(AE.t('Offline saving is unavailable here.', 'یہاں آف لائن محفوظ کرنا دستیاب نہیں۔'));
          return;
        }
        downloading = true;
        dlBtn.disabled = true;
        var progWrap = document.getElementById('ae-offline-prog-wrap');
        var progLbl = document.getElementById('ae-offline-prog-lbl');
        var progPct = document.getElementById('ae-offline-prog-pct');
        var progFill = document.getElementById('ae-offline-prog-fill');
        if (progWrap) progWrap.hidden = false;

        var allUrls = [];
        for (var ai = 0; ai < packs.length; ai++) {
          allUrls = allUrls.concat(packUrls[packs[ai].id] || []);
        }
        var total = allUrls.length;
        if (!total) {
          downloading = false;
          dlBtn.disabled = false;
          return;
        }
        var done = 0;
        var cachedOk = 0;
        var quotaHit = false;

        caches.open('al-ehsan-offline-packs-v1').then(function (cache) {
          var cursor = 0;
          function runBatch() {
            if (!mounted) {
              downloading = false;
              return;
            }
            if (quotaHit) {
              downloading = false;
              if (dlBtn) {
                dlBtn.disabled = false;
                dlBtn.textContent = AE.t('Retry Save Offline', 'دوبارہ محفوظ کریں');
              }
              if (progLbl) progLbl.textContent = AE.t('Storage full (' + cachedOk + '/' + total + ' saved)', 'اسٹوریج بھر گیا (' + cachedOk + '/' + total + ' محفوظ)');
              updateStorageEstimate();
              auditCaches();
              AE.toast(AE.t('Device storage is full. Free space and retry offline download.', 'ڈیوائس اسٹوریج بھر گیا ہے۔ جگہ خالی کر کے دوبارہ کوشش کریں۔'));
              return;
            }
            var slice = allUrls.slice(cursor, cursor + 8);
            cursor += 8;
            if (!slice.length) {
              downloading = false;
              var allComplete = cachedOk >= total;
              if (dlBtn) {
                dlBtn.disabled = false;
                dlBtn.textContent = allComplete ? AE.t('All Saved', 'سب محفوظ') : AE.t('Saved (' + cachedOk + '/' + total + ')', 'محفوظ (' + cachedOk + '/' + total + ')');
              }
              if (progLbl) progLbl.textContent = AE.t('Saved offline (' + cachedOk + '/' + total + ')', 'آف لائن محفوظ ہو گیا (' + cachedOk + '/' + total + ')');
              if (progPct) progPct.textContent = '100%';
              if (progFill) progFill.style.width = '100%';
              updateStorageEstimate();
              auditCaches();
              AE.toast(allComplete
                ? AE.t('All offline content saved.', 'آف لائن مواد محفوظ ہو گیا۔')
                : AE.t('Saved ' + cachedOk + ' of ' + total + ' files offline.', total + ' میں سے ' + cachedOk + ' فائلیں آف لائن محفوظ ہو گئیں۔'));
              return;
            }
            Promise.all(slice.map(function (u) {
              return cache.match(u, { ignoreVary: true }).then(function (hit) {
                if (hit) {
                  cachedOk++;
                  return;
                }
                var expectHtml = (u === './' || u.slice(-1) === '/' || /\.html?$/i.test(u));
                return fetch(u, { credentials: 'same-origin' }).then(function (res) {
                  if (res && res.ok && res.status === 200 && (expectHtml || !isHtmlResponse(res))) {
                    return cache.put(u, res).then(function () {
                      cachedOk++;
                    }, function (putErr) {
                      if (isQuotaError(putErr)) quotaHit = true;
                    });
                  }
                }).catch(function () {});
              }).finally(function () {
                done++;
              });
            })).then(function () {
              var pct = Math.min(100, Math.round((done / total) * 100));
              if (progLbl) progLbl.textContent = AE.t('Saving files: ' + done + ' / ' + total, 'فائلیں محفوظ ہو رہی ہیں: ' + done + ' / ' + total);
              if (progPct) progPct.textContent = pct + '%';
              if (progFill) progFill.style.width = pct + '%';
              setTimeout(runBatch, 10);
            });
          }
          runBatch();
        }).catch(function () {
          downloading = false;
          if (dlBtn) dlBtn.disabled = false;
          AE.toast(AE.t('Could not save files offline.', 'فائلیں محفوظ نہ ہو سکیں۔'));
        });
      });
    }

    var refBtn = document.getElementById('ae-sw-refresh');
    if (refBtn) {
      refBtn.addEventListener('click', function () {
        updateStorageEstimate();
        auditCaches();
        if ('serviceWorker' in navigator && !isApk) {
          navigator.serviceWorker.getRegistration().then(function (reg) {
            if (reg) {
              return reg.update().then(function () {
                AE.toast(AE.t('Offline files refreshed.', 'آف لائن مواد تازہ ہو گیا۔'));
              });
            }
            AE.toast(AE.t('All offline files are up to date.', 'تمام آف لائن فائلیں تازہ ہیں۔'));
          }).catch(function () {
            AE.toast(AE.t('All offline files are ready.', 'تمام فائلیں آف لائن تیار ہیں۔'));
          });
        } else {
          AE.toast(AE.t('All offline files are saved.', 'تمام آف لائن فائلیں محفوظ ہیں۔'));
        }
      });
    }

    return function () {
      mounted = false;
    };
  });

  // =========================================================================
  // CORE VIEW 6: MY PROFILE (SLIDES 5 & 6)
  // =========================================================================
  var pendingGovIdExtract = null;

  AE.registerView('profile', function (container) {
    AE.setTopbar({
      title: AE.t('My Profile', 'میری پروفائل'),
      productKey: null,
      showSearch: false
    });

    AE.checkDailyRollover();
    var rawProfName = (AE.state.profile && AE.state.profile.name) || '';
    var profInputVal = rawProfName === 'Seeker of Ihsan' ? '' : rawProfName;

    var authApi = global.AEAuth || null;
    var authUser = (authApi && typeof authApi.getUser === 'function') ? authApi.getUser() : null;
    var urCls = AE.isUr() ? ' ae-ur' : '';

    if (!authUser) {
      container.innerHTML =
        '<section>' +
          '<div class="ae-card">' +
            '<h1 class="ae-section-title' + urCls + '" style="margin-top:0;">' + AE.esc(AE.t('My Profile', 'میری پروفائل')) + '</h1>' +
            '<p class="ae-muted' + urCls + '">' + AE.esc(AE.t('Sign in with your Gmail account to view and manage your Al-Ehsan profile.', 'اپنی الاحسان پروفائل دیکھنے اور ترمیم کرنے کے لیے اپنے جی میل اکاؤنٹ سے سائن ان کریں۔')) + '</p>' +
          '</div>' +
        '</section>';
      return;
    }

    var userGender = (typeof authApi.normalizeGender === 'function')
      ? authApi.normalizeGender(authUser.gender)
      : String(authUser.gender || '').trim().toLowerCase();
    var isFemale = userGender === 'female';
    var hasSelfie = Boolean(authUser.avatarVerified);
    var hasPhoto = Boolean(authUser.photoUploaded && authUser.photoUrl);
    var rawAvatar = !isFemale
      ? (hasPhoto ? authUser.photoUrl : (hasSelfie ? authUser.avatarUrl : ''))
      : '';
    var avatarSrc = (rawAvatar && typeof authApi.resolveAvatarUrl === 'function')
      ? authApi.resolveAvatarUrl(rawAvatar)
      : '';
    var hasAdmin = Boolean(typeof authApi.hasAdminAccess === 'function' && authApi.hasAdminAccess());
    var isSuper = Boolean(typeof authApi.isSuperAdmin === 'function' && authApi.isSuperAdmin());
    var adminVerifRequested = Boolean(authUser.adminVerificationRequested);
    var showAdminVerification = Boolean((hasAdmin || adminVerifRequested) && !isFemale);
    var adminEligibleObj = (authUser.adminEligible && typeof authUser.adminEligible === 'object') ? authUser.adminEligible : {};

    var authIconFn = (global.AEAuth && typeof global.AEAuth.icon === 'function')
      ? global.AEAuth.icon
      : function () { return ''; };

    var genderBadgeHtml = userGender
      ? '<span id="ae-prof-gender-badge" class="ae-badge ae-badge-emerald' + urCls + '" style="display:inline-flex;align-items:center;gap:5px;">' +
          authIconFn(userGender === 'female' ? 'hijab' : 'pagadi', 15) +
          '<span>' + AE.esc(userGender === 'female' ? AE.t('Female Saalik', 'خاتون سالکہ') : AE.t('Male Saalik', 'مرد سالک')) + '</span>' +
        '</span>'
      : '<span id="ae-prof-gender-badge" class="ae-badge ae-badge-emerald' + urCls + '" hidden></span>';

    var roleBadgesHtml = '';
    if (Array.isArray(authUser.roles) && authUser.roles.length) {
      roleBadgesHtml = authUser.roles.map(function (r) {
        var slug = typeof r === 'string' ? r : String(r.slug || '');
        var nameEn = typeof r === 'string' ? r : String(r.name || r.slug || 'Member');
        var nameUr = typeof r === 'string' ? '' : String(r.nameUr || r.name_ur || '');
        var isRoleSuper = slug === 'super_admin' || (typeof r === 'object' && r && r.resourceAccess === 'all');
        var isRoleMember = slug === 'member';
        if (isRoleSuper) {
          return '<span class="ae-badge ae-badge-gold' + urCls + '">' + AE.esc(AE.t(nameEn, nameUr || 'سپر ایڈمن')) + '</span>';
        }
        if (isRoleMember) {
          return '<span class="ae-badge' + urCls + '" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t(nameEn, nameUr || 'رکن')) + '</span>';
        }
        return '<span class="ae-badge ae-badge-emerald' + urCls + '">' + AE.esc(AE.t(nameEn, nameUr || nameEn)) + '</span>';
      }).join('');
    } else if (isSuper) {
      roleBadgesHtml = '<span class="ae-badge ae-badge-gold' + urCls + '">' + AE.esc(AE.t('Super Admin', 'سپر ایڈمن')) + '</span>';
    } else if (hasAdmin) {
      roleBadgesHtml = '<span class="ae-badge ae-badge-emerald' + urCls + '">' + AE.esc(AE.t('Admin', 'ایڈمن')) + '</span>';
    } else {
      roleBadgesHtml = '<span class="ae-badge' + urCls + '" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('Saalik', 'سالک')) + '</span>';
    }

    var photoBadgeHtml = '';
    if (isFemale) {
      photoBadgeHtml = '<span id="ae-prof-photo-badge" class="ae-badge ae-female-photo-badge' + urCls + '">' + AE.esc(AE.t('Photo Disabled (Privacy)', 'تصویر غیر فعال (رازداری)')) + '</span>';
    } else if (hasAdmin || adminVerifRequested) {
      photoBadgeHtml = hasSelfie
        ? '<span id="ae-prof-photo-badge" class="ae-badge ae-badge-sunnah' + urCls + '">' + AE.esc(AE.t('Verified Selfie', 'تصدیق شدہ سیلفی')) + '</span>'
        : '<span id="ae-prof-photo-badge" class="ae-badge ae-badge-fard' + urCls + '">' + AE.esc(AE.t('Photo Required (Admin)', 'تصویر لازمی (ایڈمن)')) + '</span>';
    } else {
      photoBadgeHtml = '<span id="ae-prof-photo-badge" class="ae-badge ae-badge-gold' + urCls + '">' + AE.esc(hasPhoto || hasSelfie ? AE.t('Photo Saved', 'تصویر محفوظ') : AE.t('Photo Optional', 'تصویر اختیاری')) + '</span>';
    }

    var avatarIconName = isFemale ? 'hijab' : (userGender === 'male' ? 'pagadi' : 'face');
    var avatarIconSize = (avatarIconName === 'face') ? 40 : 48;
    var avatarInnerHtml = avatarSrc
      ? '<img id="ae-prof-avatar-img" class="ae-selfie-avatar-img" src="' + AE.esc(avatarSrc) + '" alt="' + AE.esc(AE.t('Profile photo', 'پروفائل تصویر')) + '" width="88" height="88">'
      : authIconFn(avatarIconName, avatarIconSize);

    var addrFieldsHtml = (typeof authApi.renderAddressFormFields === 'function')
      ? authApi.renderAddressFormFields('prof', authUser)
      : '';

    var GOV_ID_LABELS = {
      aadhaar:         ['Aadhaar Card', 'آدھار کارڈ'],
      passport:        ['Passport', 'پاسپورٹ'],
      driving_license: ['Driving License', 'ڈرائیونگ لائسنس'],
      voter_id:        ['Voter ID', 'ووٹر آئی ڈی'],
      national_id:     ['National ID', 'قومی شناختی کارڈ'],
      other_gov_id:    ['Government ID', 'سرکاری شناختی کارڈ']
    };
    function formatGovIdType(typeCode) {
      var k = String(typeCode || '').trim().toLowerCase();
      if (!k) return '';
      if (Object.prototype.hasOwnProperty.call(GOV_ID_LABELS, k)) {
        return AE.t(GOV_ID_LABELS[k][0], GOV_ID_LABELS[k][1]);
      }
      return k.replace(/_/g, ' ');
    }
    function buildGovIdBadgeHtml(status) {
      var st = String(status || 'missing').toLowerCase();
      if (st === 'verified' || st === 'approved') {
        return '<span class="ae-badge ae-badge-emerald' + urCls + '">' + AE.esc(AE.t('Verified', 'تصدیق شدہ')) + '</span>';
      }
      if (st === 'pending_review' || st === 'pending') {
        return '<span class="ae-badge ae-badge-gold' + urCls + '">' + AE.esc(AE.t('Pending Review', 'جائزے کے تحت')) + '</span>';
      }
      if (st === 'rejected') {
        return '<span class="ae-badge ae-badge-fard' + urCls + '">' + AE.esc(AE.t('Rejected', 'مسترد')) + '</span>';
      }
      return '<span class="ae-badge ae-badge-fard' + urCls + '">' + AE.esc(AE.t('Required for Admin', 'ایڈمن کے لیے لازمی')) + '</span>';
    }
    function buildGovIdMetaHtml(typeCode, last4) {
      var parts = [];
      var lbl = formatGovIdType(typeCode);
      if (lbl) parts.push('<span>' + AE.esc(lbl) + '</span>');
      if (last4) parts.push('<bdi dir="ltr">&bull;&bull;&bull;&bull; ' + AE.esc(String(last4).trim()) + '</bdi>');
      return parts.join(' &middot; ');
    }

    var govIdUploaded = Boolean(authUser.govIdUploaded || authUser.gov_id_uploaded || authUser.govIdImageUrl || authUser.gov_id_image_url);
    var rawGovStatus = String(authUser.govIdStatus || authUser.gov_id_status || '').trim().toLowerCase();
    var govIdStatus = (rawGovStatus === 'verified' || rawGovStatus === 'approved' || rawGovStatus === 'pending_review' || rawGovStatus === 'pending' || rawGovStatus === 'rejected' || rawGovStatus === 'missing')
      ? rawGovStatus
      : (govIdUploaded ? 'pending_review' : 'missing');
    var govIdType = String(authUser.govIdType || authUser.gov_id_type || '').trim();
    var govIdLast4 = String(authUser.govIdLast4 || authUser.gov_id_last4 || '').trim();
    var govIdRejectReason = String(authUser.govIdRejectReason || authUser.gov_id_reject_reason || authUser.govIdReviewReason || '').trim();
    var govIdMetaHtml = buildGovIdMetaHtml(govIdType, govIdLast4);

    var adminVerifBannerHtml = (adminVerifRequested && !adminEligibleObj.eligible && !isFemale)
      ? '<div class="ae-auth-alert is-warn' + urCls + '" id="ae-prof-admin-verif-banner" role="alert" style="margin-bottom:14px;">' +
          '<strong>' + AE.esc(AE.t('Action Required: Complete Live Selfie & Government ID for Admin Role', 'فوری کارروائی درکار ہے: ایڈمن رول کے لیے لائیو سیلفی اور سرکاری شناختی کارڈ مکمل کریں')) + '</strong>' +
        '</div>'
      : '';

    var adminVerificationCardsHtml = (hasAdmin || adminVerifRequested)
      ? '<div id="ae-prof-admin-verif-wrap"' + (showAdminVerification ? '' : ' hidden') + '>' +
          adminVerifBannerHtml +
          '<div class="ae-card" id="ae-prof-selfie-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">' +
              '<div class="ae-section-title' + urCls + '" style="margin:0;display:inline-flex;align-items:center;gap:8px;">' +
                authIconFn('photo_camera_front', 20) +
                '<span>' + AE.esc(AE.t('Verification Info (Live Selfie)', 'تصدیقی معلومات (لائیو سیلفی)')) + '</span>' +
              '</div>' +
              '<span id="ae-prof-selfie-status" class="ae-badge ' + (hasSelfie ? 'ae-badge-sunnah' : 'ae-badge-fard') + urCls + '">' +
                AE.esc(hasSelfie ? AE.t('Verified', 'تصدیق شدہ') : AE.t('Required for Admin', 'ایڈمن کے لیے لازمی')) +
              '</span>' +
            '</div>' +
            '<div class="ae-muted' + urCls + '" style="font-size:0.84rem;line-height:1.5;margin-bottom:12px;">' +
              AE.esc(AE.t(
                'Live camera selfie verification is required for Admin / SPOC roles to protect member data.',
                'اراکین کے ڈیٹا کے تحفظ کے لیے ایڈمن / SPOC ذمہ داریوں کے واسطے لائیو کیمرہ سیلفی تصدیق لازمی ہے۔'
              )) +
            '</div>' +
            '<button type="button" id="ae-prof-selfie-btn" class="ae-btn ae-btn-outline ae-btn-sm' + urCls + '" style="min-height:46px;">' +
              authIconFn('photo_camera_front', 18) +
              '<span>' + AE.esc(AE.t(hasSelfie ? 'Retake Live Selfie' : 'Take Live Selfie', hasSelfie ? 'لائیو سیلفی دوبارہ لیں' : 'لائیو سیلفی لیں')) + '</span>' +
            '</button>' +
          '</div>' +

          '<div class="ae-card" id="ae-prof-govid-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">' +
              '<div class="ae-section-title' + urCls + '" style="margin:0;display:inline-flex;align-items:center;gap:8px;">' +
                authIconFn('badge', 20) +
                '<span>' + AE.esc(AE.t('Govt ID Info', 'سرکاری شناختی کارڈ کی معلومات')) + '</span>' +
              '</div>' +
              '<span id="ae-prof-govid-status">' + buildGovIdBadgeHtml(govIdStatus) + '</span>' +
            '</div>' +
            '<div id="ae-prof-govid-meta" style="font-size:0.88rem;font-weight:600;color:var(--text);margin-bottom:6px;"' + (govIdMetaHtml ? '' : ' hidden') + '>' +
              govIdMetaHtml +
            '</div>' +
            '<div class="ae-muted' + urCls + '" style="font-size:0.84rem;line-height:1.5;margin-bottom:12px;">' +
              AE.esc(AE.t(
                'Upload a clear Government ID (Aadhaar, Passport, Driving License, Voter ID, or National ID) for Admin verification.',
                'ایڈمن تصدیق کے لیے واضح سرکاری شناختی کارڈ (آدھار، پاسپورٹ، ڈرائیونگ لائسنس، ووٹر آئی ڈی یا قومی شناختی کارڈ) اپ لوڈ کریں۔'
              )) +
            '</div>' +
            '<div id="ae-prof-govid-reject-box" class="ae-auth-alert is-danger' + urCls + '" style="margin-bottom:12px;"' + (govIdStatus === 'rejected' && govIdRejectReason ? '' : ' hidden') + '>' +
              '<strong>' + AE.esc(AE.t('Review Note:', 'جائزہ نوٹ:')) + '</strong> ' + AE.esc(govIdRejectReason) +
            '</div>' +
            '<button type="button" id="ae-prof-govid-btn" class="ae-btn ae-btn-outline ae-btn-sm' + urCls + '" style="min-height:46px;">' +
              authIconFn('upload_file', 18) +
              '<span>' + AE.esc(AE.t('Upload / Update Clear Government ID', 'واضح سرکاری شناختی کارڈ اپ لوڈ / اپڈیٹ کریں')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>'
      : '';

    container.innerHTML =
      '<section>' +
        '<div class="ae-card ae-profile-account-card">' +
          '<div class="ae-profile-account-head">' +
            '<div class="ae-selfie-avatar-frame' + (!isFemale && (hasSelfie || hasPhoto) ? ' is-verified' : '') + (isFemale ? ' is-female-locked' : '') + '" id="ae-prof-avatar-frame">' + avatarInnerHtml + '</div>' +
            '<div class="ae-profile-identity">' +
              '<h1 class="ae-profile-name" style="margin:0;">' + AE.esc(authUser.displayName || profInputVal || authUser.email) + '</h1>' +
              '<div class="ae-profile-email"><bdi dir="ltr">' + AE.esc(authUser.email || '') + '</bdi></div>' +
              '<div class="ae-profile-badges">' + genderBadgeHtml + photoBadgeHtml + roleBadgesHtml + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="ae-profile-account-actions">' +
            (hasAdmin
              ? '<button type="button" id="ae-prof-open-admin" class="ae-btn ae-btn-emerald ae-btn-sm' + urCls + '">' +
                  authIconFn('admin_panel_settings', 18) +
                  '<span>' + AE.esc(AE.t('Open Admin Console', 'ایڈمن کنسول کھولیں')) + '</span>' +
                '</button>'
              : '') +
            '<button type="button" id="ae-prof-logout-btn" class="ae-btn ae-btn-outline ae-btn-sm' + urCls + '">' +
              authIconFn('logout', 18) +
              '<span>' + AE.esc(AE.t('Sign Out', 'سائن آؤٹ')) + '</span>' +
            '</button>' +
            '<button type="button" id="ae-prof-logout-all-btn" class="ae-btn ae-btn-outline ae-btn-sm' + urCls + '">' +
              '<span>' + AE.esc(AE.t('Sign Out All Devices', 'تمام آلات سے سائن آؤٹ')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +

        adminVerificationCardsHtml +

        '<div class="ae-card" id="ae-prof-address-card">' +
          '<div id="ae-prof-addr-title" class="ae-section-title' + urCls + '" style="margin-top:0;">' +
            AE.esc(AE.t('Personal Details', 'ذاتی تفصیلات')) +
          '</div>' +
          '<div id="ae-prof-addr-sub" class="ae-muted' + urCls + '" style="font-size:0.82rem;margin-bottom:12px;">' +
            AE.esc(isFemale
              ? AE.t('Sensitive personal fields (DoB, Street Address 1, Contact & WhatsApp numbers, Contact Email, Photo) are disabled for Female Saalik privacy.', 'خاتون سالکہ کی رازداری کے لیے حساس ذاتی خانے (تاریخِ پیدائش، پتہ 1، فون و واٹس ایپ نمبر، رابطہ ای میل، تصویر) غیر فعال ہیں۔')
              : AE.t('Update your Basic Info, Baith Info, and Sabaq & Rabta Info below.', 'نیچے اپنی بنیادی معلومات، بیعت کی معلومات، اور سبق و رابطہ کی تفصیلات اپڈیٹ کریں۔')) +
          '</div>' +
          addrFieldsHtml +
          '<div id="ae-prof-addr-err" class="ae-auth-alert is-danger' + urCls + '" role="alert" style="margin-top:12px;" hidden></div>' +
          '<div style="display:flex;justify-content:flex-end;margin-top:14px;">' +
            '<button type="button" id="ae-prof-addr-save" class="ae-btn ae-btn-emerald' + urCls + '" style="min-height:48px;">' +
              AE.esc(AE.t('Save Profile', 'پروفائل محفوظ کریں')) +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="ae-card ae-profile-danger-card" id="ae-prof-danger-card" style="margin-top:18px;">' +
          '<h3 class="ae-profile-danger-title' + urCls + '">' +
            authIconFn('delete_forever', 20) +
            '<span>' + AE.esc(AE.t('Delete Account', 'اکاؤنٹ حذف کریں')) + '</span>' +
          '</h3>' +
          '<p class="ae-profile-danger-body' + urCls + '">' +
            AE.esc(AE.t(
              'Permanently delete your Al-Ehsan account, personal details, local diary, cached data, and active sessions. This action cannot be undone.',
              'اپنا الاحسان اکاؤنٹ، ذاتی تفصیلات، مقامی ڈائری، محفوظ ڈیٹا اور فعال سیشنز مستقل طور پر حذف کریں۔ یہ عمل واپس نہیں ہو سکتا۔'
            )) +
          '</p>' +
          '<div>' +
            '<button type="button" id="ae-prof-del-reveal" class="ae-btn ae-btn-danger-outline ae-btn-sm' + urCls + '">' +
              AE.esc(AE.t('Delete My Account', 'میرا اکاؤنٹ حذف کریں')) +
            '</button>' +
          '</div>' +
          '<div id="ae-prof-del-box" class="ae-danger-confirm-box" hidden>' +
            '<label for="ae-prof-del-input" class="ae-form-label' + urCls + '">' +
              AE.esc(AE.t('Type your exact Gmail address to confirm: ', 'تصدیق کے لیے اپنا درست جی میل ایڈریس لکھیں: ')) +
              '<bdi dir="ltr" style="font-weight:700;">' + AE.esc(authUser.email || '') + '</bdi>' +
            '</label>' +
            '<input id="ae-prof-del-input" class="ae-input" type="email" dir="ltr" autocomplete="off" placeholder="' + AE.esc(authUser.email || '') + '">' +
            '<div id="ae-prof-del-err" class="ae-auth-alert is-danger' + urCls + '" role="alert" hidden></div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" id="ae-prof-del-confirm" class="ae-btn ae-btn-danger ae-btn-sm' + urCls + '">' +
                AE.esc(AE.t('Permanently Delete Account', 'اکاؤنٹ مستقل حذف کریں')) +
              '</button>' +
              '<button type="button" id="ae-prof-del-cancel" class="ae-btn ae-btn-outline ae-btn-sm' + urCls + '">' +
                AE.esc(AE.t('Cancel', 'منسوخ')) +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>';

    var profAvImg = document.getElementById('ae-prof-avatar-img');
    if (profAvImg) {
      profAvImg.addEventListener('error', function () {
        var frame = document.getElementById('ae-prof-avatar-frame');
        if (frame) frame.innerHTML = authIconFn(avatarIconName, avatarIconSize);
      }, { once: true });
    }

    var profSelfieBtn = document.getElementById('ae-prof-selfie-btn');
    if (profSelfieBtn && typeof authApi.openSelfieCapture === 'function') {
      profSelfieBtn.addEventListener('click', function () {
        authApi.openSelfieCapture(function () {
          AE.rerender(true);
        });
      });
    }

    var applyExtractedAddressToProfileForm = function (extracted) {
      if (!extracted || typeof extracted !== 'object') return 0;
      var filledCount = 0;
      var setAddrInput = function (suffix, rawVal) {
        var cleanVal = String(rawVal || '').trim();
        if (!cleanVal) return;
        var el = document.getElementById('prof-' + suffix);
        if (!el || el.disabled) return;
        el.value = cleanVal;
        filledCount++;
      };

      setAddrInput('fullName', extracted.displayName || extracted.fullName || extracted.name);
      setAddrInput('addressLine1', extracted.addressLine1 || extracted.address_line1 || extracted.line1 || extracted.street);
      setAddrInput('addressLine2', extracted.addressLine2 || extracted.address_line2 || extracted.line2 || extracted.area || extracted.locality);
      setAddrInput('city', extracted.city);
      setAddrInput('state', extracted.state || extracted.province);
      setAddrInput('postalCode', extracted.postalCode || extracted.postal_code || extracted.pincode || extracted.zip || extracted.zipCode);
      setAddrInput('phone', extracted.phone);

      var ccSel = document.getElementById('prof-countryCode');
      if (ccSel) {
        var ccVal = String(extracted.countryCode || extracted.country_code || '').trim().toUpperCase();
        var cnVal = String(extracted.countryName || extracted.country_name || extracted.country || '').trim().toLowerCase();
        var matchedCc = '';
        if (ccVal) {
          for (var ci = 0; ci < ccSel.options.length; ci++) {
            if (String(ccSel.options[ci].value || '').toUpperCase() === ccVal) {
              matchedCc = ccSel.options[ci].value;
              break;
            }
          }
        }
        if (!matchedCc && cnVal) {
          for (var cj = 0; cj < ccSel.options.length; cj++) {
            if (String(ccSel.options[cj].textContent || '').trim().toLowerCase() === cnVal) {
              matchedCc = ccSel.options[cj].value;
              break;
            }
          }
        }
        if (matchedCc) {
          ccSel.value = matchedCc;
          filledCount++;
        }
      }
      return filledCount;
    };

    var profGovIdBtn = document.getElementById('ae-prof-govid-btn');
    if (profGovIdBtn) {
      profGovIdBtn.addEventListener('click', function () {
        if (typeof authApi.openGovIdUpload !== 'function') {
          AE.toast(AE.t(
            'Government ID verification module is still loading. Please try again in a moment.',
            'سرکاری شناختی کارڈ ماڈیول لوڈ ہو رہا ہے۔ براہِ کرم ایک لمحے بعد دوبارہ کوشش کریں۔'
          ));
          return;
        }
        authApi.openGovIdUpload(function (res) {
          var nextUser = (res && res.user) || (typeof authApi.getUser === 'function' ? authApi.getUser() : null) || {};
          var govObj = (res && res.govId && typeof res.govId === 'object') ? res.govId : {};
          var extracted = (res && res.extracted && typeof res.extracted === 'object')
            ? res.extracted
            : (govObj.extracted && typeof govObj.extracted === 'object' ? govObj.extracted : null);

          var nextStatus = String(
            nextUser.govIdStatus || nextUser.gov_id_status || govObj.govIdStatus || govObj.status || 'pending_review'
          ).trim().toLowerCase();
          var nextType = String(
            nextUser.govIdType || nextUser.gov_id_type || govObj.govIdType || govObj.idType || ''
          ).trim();
          var nextLast4 = String(
            nextUser.govIdLast4 || nextUser.gov_id_last4 || govObj.govIdLast4 || govObj.last4 || ''
          ).trim();

          var statusSlot = document.getElementById('ae-prof-govid-status');
          if (statusSlot) statusSlot.innerHTML = buildGovIdBadgeHtml(nextStatus);

          var metaSlot = document.getElementById('ae-prof-govid-meta');
          if (metaSlot) {
            var nextMeta = buildGovIdMetaHtml(nextType, nextLast4);
            metaSlot.innerHTML = nextMeta;
            metaSlot.hidden = !nextMeta;
          }

          var rejectBox = document.getElementById('ae-prof-govid-reject-box');
          if (rejectBox && nextStatus !== 'rejected') {
            rejectBox.hidden = true;
          }

          var filledCount = applyExtractedAddressToProfileForm(extracted);
          if (filledCount > 0) {
            pendingGovIdExtract = { data: extracted, expiresAt: Date.now() + 3000 };
            var addrCardEl = document.getElementById('ae-prof-address-card');
            if (addrCardEl && typeof addrCardEl.scrollIntoView === 'function') {
              try { addrCardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
            }
            AE.toast(AE.t(
              'Government ID saved & address auto-filled! Click Save Profile to confirm.',
              'سرکاری شناختی کارڈ محفوظ ہو گیا اور پتہ خودکار پُر ہو گیا! تصدیق کے لیے پروفائل محفوظ کریں پر کلک کریں۔'
            ));
          } else {
            AE.toast(AE.t(
              'Government ID saved for verification.',
              'سرکاری شناختی کارڈ تصدیق کے لیے محفوظ ہو گیا۔'
            ));
          }
        });
      });
    }

    var profAdminBtn = document.getElementById('ae-prof-open-admin');
    if (profAdminBtn) {
      profAdminBtn.addEventListener('click', function () {
        AE.navigate('admin');
      });
    }

    var profLogoutBtn = document.getElementById('ae-prof-logout-btn');
    if (profLogoutBtn && typeof authApi.logout === 'function') {
      profLogoutBtn.addEventListener('click', function () {
        authApi.logout(false);
      });
    }

    var profLogoutAllBtn = document.getElementById('ae-prof-logout-all-btn');
    if (profLogoutAllBtn && typeof authApi.logout === 'function') {
      profLogoutAllBtn.addEventListener('click', function () {
        authApi.logout(true);
      });
    }

    var addrCard = document.getElementById('ae-prof-address-card');
    if (addrCard && typeof authApi.bindAddressFormEnhancements === 'function') {
      authApi.bindAddressFormEnhancements(addrCard, 'prof');
    }

    var profGenderEl = document.getElementById('prof-gender');
    if (profGenderEl) {
      profGenderEl.addEventListener('change', function () {
        var nextGenderVal = String(profGenderEl.value || '').trim().toLowerCase();
        var nextFemale = nextGenderVal === 'female';
        var verifWrap = document.getElementById('ae-prof-admin-verif-wrap');
        var aSub = document.getElementById('ae-prof-addr-sub');
        var aErr = document.getElementById('ae-prof-addr-err');
        var avFrame = document.getElementById('ae-prof-avatar-frame');
        var photoBadge = document.getElementById('ae-prof-photo-badge');
        if (verifWrap) verifWrap.hidden = nextFemale || isFemale;
        if (aErr) aErr.hidden = true;
        if (avFrame) {
          avFrame.classList.toggle('is-female-locked', nextFemale);
          if (nextFemale) {
            avFrame.classList.remove('is-verified');
            avFrame.innerHTML = authIconFn('hijab', 48);
          } else if (avatarSrc) {
            avFrame.classList.add('is-verified');
            avFrame.innerHTML = '<img id="ae-prof-avatar-img" class="ae-selfie-avatar-img" src="' + AE.esc(avatarSrc) + '" alt="' + AE.esc(AE.t('Profile photo', 'پروفائل تصویر')) + '" width="88" height="88">';
          } else {
            avFrame.classList.remove('is-verified');
            avFrame.innerHTML = authIconFn(nextGenderVal === 'male' ? 'pagadi' : 'face', nextGenderVal === 'male' ? 48 : 40);
          }
        }
        if (photoBadge) {
          if (nextFemale) {
            photoBadge.className = 'ae-badge ae-female-photo-badge' + urCls;
            photoBadge.textContent = AE.t('Photo Disabled (Privacy)', 'تصویر غیر فعال (رازداری)');
          } else if (hasAdmin || adminVerifRequested) {
            photoBadge.className = 'ae-badge ' + (hasSelfie ? 'ae-badge-sunnah' : 'ae-badge-fard') + urCls;
            photoBadge.textContent = hasSelfie ? AE.t('Verified Selfie', 'تصدیق شدہ سیلفی') : AE.t('Photo Required (Admin)', 'تصویر لازمی (ایڈمن)');
          } else {
            photoBadge.className = 'ae-badge ae-badge-gold' + urCls;
            photoBadge.textContent = (hasPhoto || hasSelfie) ? AE.t('Photo Saved', 'تصویر محفوظ') : AE.t('Photo Optional', 'تصویر اختیاری');
          }
        }
        if (aSub) {
          aSub.textContent = nextFemale
            ? AE.t('Sensitive personal fields (DoB, Street Address 1, Contact & WhatsApp numbers, Contact Email, Photo) are disabled for Female Saalik privacy.', 'خاتون سالکہ کی رازداری کے لیے حساس ذاتی خانے (تاریخِ پیدائش، پتہ 1، فون و واٹس ایپ نمبر، رابطہ ای میل، تصویر) غیر فعال ہیں۔')
            : AE.t('Update your Basic Info, Baith Info, and Sabaq & Rabta Info below.', 'نیچے اپنی بنیادی معلومات، بیعت کی معلومات، اور سبق و رابطہ کی تفصیلات اپڈیٹ کریں۔');
        }
      });
    }

    if (pendingGovIdExtract) {
      if (Date.now() <= pendingGovIdExtract.expiresAt) {
        applyExtractedAddressToProfileForm(pendingGovIdExtract.data);
      } else {
        pendingGovIdExtract = null;
      }
    }

    var addrSaveBtn = document.getElementById('ae-prof-addr-save');
    if (addrSaveBtn && typeof authApi.readAddressFormValues === 'function' && typeof authApi.saveProfileAddress === 'function') {
      addrSaveBtn.addEventListener('click', function () {
        var errBox = document.getElementById('ae-prof-addr-err');
        var vals = authApi.readAddressFormValues('prof');
        if (typeof authApi.validateAddressValues === 'function') {
          var check = authApi.validateAddressValues(vals);
          if (!check.ok) {
            if (errBox) {
              errBox.textContent = AE.t(check.messageEn, check.messageUr);
              errBox.hidden = false;
            }
            var badEl = document.getElementById('prof-' + check.field);
            if (badEl && typeof badEl.focus === 'function') {
              try { badEl.focus(); } catch (_) {}
            }
            return;
          }
        }
        if (errBox) errBox.hidden = true;
        addrSaveBtn.disabled = true;
        addrSaveBtn.textContent = AE.t('Saving...', 'محفوظ ہو رہا ہے...');
        authApi.saveProfileAddress(vals).then(function (res) {
          if (res && res.ok) {
            pendingGovIdExtract = null;
            if (vals && vals.displayName) {
              AE.state.profile.name = vals.displayName;
              AE.save();
            }
            AE.toast(AE.t('Profile saved.', 'پروفائل محفوظ ہو گیا۔'));
            AE.rerender(true);
          } else {
            addrSaveBtn.disabled = false;
            addrSaveBtn.textContent = AE.t('Save Profile', 'پروفائل محفوظ کریں');
            if (errBox) {
              errBox.textContent = (res && res.message) || AE.t('Could not save profile. Please try again.', 'پروفائل محفوظ نہ ہو سکا۔ دوبارہ کوشش کریں۔');
              errBox.hidden = false;
            }
          }
        }).catch(function () {
          addrSaveBtn.disabled = false;
          addrSaveBtn.textContent = AE.t('Save Profile', 'پروفائل محفوظ کریں');
          if (errBox) {
            errBox.textContent = AE.t('Network error while saving profile. Check your connection.', 'نیٹ ورک کی خرابی۔ اپنا انٹرنیٹ چیک کریں۔');
            errBox.hidden = false;
          }
        });
      });
    }

    var delRevealBtn = document.getElementById('ae-prof-del-reveal');
    var delBox = document.getElementById('ae-prof-del-box');
    var delInput = document.getElementById('ae-prof-del-input');
    var delErr = document.getElementById('ae-prof-del-err');
    var delConfirmBtn = document.getElementById('ae-prof-del-confirm');
    var delCancelBtn = document.getElementById('ae-prof-del-cancel');

    if (delRevealBtn && delBox) {
      delRevealBtn.addEventListener('click', function () {
        delBox.hidden = false;
        delRevealBtn.hidden = true;
        if (delErr) delErr.hidden = true;
        if (delInput) {
          delInput.value = '';
          try { delInput.focus(); } catch (_) {}
        }
      });
    }
    if (delCancelBtn && delBox && delRevealBtn) {
      delCancelBtn.addEventListener('click', function () {
        delBox.hidden = true;
        delRevealBtn.hidden = false;
        if (delErr) delErr.hidden = true;
      });
    }
    if (delConfirmBtn && typeof authApi.deleteAccount === 'function') {
      delConfirmBtn.addEventListener('click', function () {
        var typedEmail = delInput ? String(delInput.value || '').trim() : '';
        if (delErr) delErr.hidden = true;
        delConfirmBtn.disabled = true;
        delConfirmBtn.textContent = AE.t('Deleting...', 'حذف ہو رہا ہے...');
        authApi.deleteAccount(typedEmail).then(function (res) {
          if (!res || !res.ok) {
            delConfirmBtn.disabled = false;
            delConfirmBtn.textContent = AE.t('Permanently Delete Account', 'اکاؤنٹ مستقل حذف کریں');
            if (delErr) {
              delErr.textContent = (res && res.message) || AE.t('Could not delete account. Please try again.', 'اکاؤنٹ حذف نہ ہو سکا۔ دوبارہ کوشش کریں۔');
              delErr.hidden = false;
            }
          }
        }).catch(function () {
          delConfirmBtn.disabled = false;
          delConfirmBtn.textContent = AE.t('Permanently Delete Account', 'اکاؤنٹ مستقل حذف کریں');
          if (delErr) {
            delErr.textContent = AE.t('Network error. Please check your connection and try again.', 'نیٹ ورک کی خرابی۔ دوبارہ کوشش کریں۔');
            delErr.hidden = false;
          }
        });
      });
    }
  });

  // =========================================================================
  // CORE VIEW 7: APP INFO & SOURCES (HADITH OF JIBRIL IN ALQURAN NEO)
  // =========================================================================
  AE.registerView('app-info', function (container) {
    AE.setTopbar({
      title: AE.t('About', 'ایپ کے بارے میں'),
      productKey: null,
      showSearch: false
    });

    var isDark = AE.state.theme === 'dark-luxury';
    var jamiaFullLogo = isDark ? 'icons/jamia_logo_full_white.png' : 'icons/jamia_logo_full_dark.png';
    var F = global.AEFeatures || null;
    var showInfoHelp = !F || F.isVisible('help_center');
    var showInfoFlag = !F || F.isVisible('issue_reporter');

    container.innerHTML =
      '<section>' +
        '<div class="ae-card" style="text-align:center;">' +
          '<div style="display:flex;justify-content:center;margin-bottom:10px;"><img src="icons/icon-192.png" alt="Al-Ehsan Logo" width="68" height="68" style="width:68px;height:68px;border-radius:18px;object-fit:cover;box-shadow:0 8px 20px rgba(0,0,0,0.28),0 0 0 1.5px rgba(212,169,77,0.55);"></div>' +
          '<h2 style="margin:0 0 4px;">' + (AE.isUr() ? '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.65rem;color:var(--accent);">الْإِحْسَانُ</span>' : 'Al-Ehsan') + '</h2>' +
          '<div class="ae-muted" id="ae-info-ver-trigger" style="font-size:0.84rem;margin-bottom:14px;cursor:pointer;user-select:none;" dir="ltr">v' + AE.esc(AE.VERSION) + ' &middot; ' + AE.esc(formatReleaseDateShort()) + '</div>' +
          '<blockquote style="margin:0;padding:14px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);">' +
            '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:1.65rem;margin-bottom:8px;">أَنْ تَعْبُدَ اللّٰهَ كَأَنَّكَ تَرَاهُ، فَإِنْ لَّمْ تَكُنْ تَرَاهُ فَإِنَّهُ يَرَاكَ</div>' +
            '<div class="' + (AE.isUr() ? 'ae-ur' : 'ae-en') + '" style="font-size:0.9rem;color:var(--text-muted);">' +
              AE.esc(AE.t(
                '"Ihsan is to worship Allah as though you see Him; and if you cannot see Him, know that He surely sees you." (Sahih al-Bukhari & Sahih Muslim, Hadith of Jibril)',
                '"احسان یہ ہے کہ تم اللہ کی عبادت اس طرح کرو گویا تم اسے دیکھ رہے ہو، پس اگر تم اسے نہیں دیکھ رہے تو یقیناً وہ تمہیں دیکھ رہا ہے۔" (صحیح بخاری و مسلم، حدیثِ جبریل)'
              )) +
            '</div>' +
          '</blockquote>' +
        '</div>' +

        '<div class="ae-card">' +
          '<div class="ae-section-title" style="margin-top:0;">' + AE.esc(AE.t('Sources', 'مآخذ')) + '</div>' +
          '<div class="ae-setting-row"><div class="ae-list-item-main"><div class="ae-list-item-title">' + AE.esc(AE.t("Holy Qur'an (15-Line IndoPak Hanafi)", 'قرآنِ کریم (15 سطری انڈوپاک حنفی)')) + '</div><div class="ae-list-item-sub">' + AE.esc(AE.t("IndoPak Hanafi script & Ma'ariful Qur'an (Mufti Muhammad Shafi RA)", 'انڈوپاک حنفی رسم الخط اور معارف القرآن (مفتی محمد شفیعؒ)')) + '</div></div></div>' +
          '<div class="ae-setting-row"><div class="ae-list-item-main"><div class="ae-list-item-title">' + AE.esc(AE.t('Hanafi Fiqh & Masaail', 'حنفی فقہ اور مسائل')) + '</div><div class="ae-list-item-sub">' + AE.esc(AE.t('Taleem-ul-Islam Complete 4 Parts (Mufti Kifayatullah Dehlawi RA) & 51 Verified Sunnahs of Salah', 'تعلیم الاسلام مکمل چار حصے (مفتی کفایت اللہ دہلوی رحمۃ اللہ علیہ)')) + '</div></div></div>' +
          '<div class="ae-setting-row"><div class="ae-list-item-main"><div class="ae-list-item-title">' + AE.esc(AE.t('Prayer Times & Qibla', 'اوقاتِ نماز اور قبلہ')) + '</div><div class="ae-list-item-sub">' + AE.esc(AE.t('Offline prayer times, Qibla compass & in-flight calculator', 'آف لائن اوقاتِ نماز، قبلہ کمپاس اور دورانِ پرواز کیلکولیٹر')) + '</div></div></div>' +
        '</div>' +

        '<div class="ae-card" style="display:flex;flex-direction:column;align-items:flex-start;gap:8px;">' +
          '<img src="' + jamiaFullLogo + '" alt="Jamia Abi Hurairah" style="height:40px;width:auto;max-width:100%;display:block;" loading="lazy">' +
          '<div>' +
            '<div class="ae-list-item-title">&copy; ' + AE.esc(AE.t('Copyright Jamia Abi Hurairah', 'جملہ حقوق محفوظ: جامعہ ابی ہریرہ')) + '</div>' +
            '<div class="ae-list-item-sub"><bdi dir="ltr">jamiasupport1@gmail.com</bdi></div>' +
          '</div>' +
        '</div>' +

        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          (showInfoHelp ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-ae-open-help="1" id="ae-info-help">' + ICONS.help + '<span>' + AE.esc(F ? F.getTitle('help_center', 'Help', 'مدد') : AE.t('Help', 'مدد')) + '</span></button>' : '') +
          (showInfoFlag ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-info-flag">' + ICONS.flag + '<span>' + AE.esc(F ? F.getTitle('issue_reporter', 'Report Issue', 'غلطی بتائیں') : AE.t('Report Issue', 'غلطی بتائیں')) + '</span></button>' : '') +
          '<a class="ae-btn ae-btn-outline ae-btn-sm" href="privacy.html" target="_blank" rel="noopener" style="text-decoration:none;">' + ICONS.lock + '<span>' + AE.esc(AE.t('Privacy Policy', 'پرائیویسی پالیسی')) + '</span></a>' +
        '</div>' +
      '</section>';

    var f = document.getElementById('ae-info-flag');
    if (f) f.addEventListener('click', openReporter);

    var verTaps = 0;
    var verTimer = null;
    var verEl = document.getElementById('ae-info-ver-trigger');
    if (verEl) {
      verEl.addEventListener('click', function () {
        verTaps++;
        if (verTimer) clearTimeout(verTimer);
        verTimer = setTimeout(function () { verTaps = 0; }, 2200);
        if (verTaps >= 5) {
          verTaps = 0;
          AE.navigate('settings-advanced', { focus: 'mashaikh' });
          AE.toast(AE.t('Mashaikh Access settings opened.', 'مشائخ رسائی ترتیبات کھل گئیں۔'));
        }
      });
    }
  });

  // =========================================================================
  // GLOBAL EVENT BINDINGS & BOOT
  // =========================================================================
  function bindShellEvents() {
    var btnMenu = document.getElementById('ae-btn-menu');
    if (btnMenu) {
      btnMenu.addEventListener('click', function () {
        AE.openDrawer();
      });
    }

    var btnBack = document.getElementById('ae-btn-back');
    if (btnBack) {
      btnBack.addEventListener('click', function () {
        if (!AE.back()) AE.navigate('home');
      });
    }

    var brandTrigger = document.getElementById('ae-brand-trigger');
    if (brandTrigger) {
      brandTrigger.addEventListener('click', function () {
        var isDesk = global.matchMedia && global.matchMedia('(min-width: 1024px)').matches;
        if (isDesk) {
          AE.toggleDesktopRail();
          return;
        }
        if (brandTrigger.dataset.home === '1') {
          AE.openBrandMenu();
        } else {
          AE.navigate('home');
        }
      });
    }

    var btnDateTime = document.getElementById('ae-topbar-datetime');
    if (btnDateTime) {
      btnDateTime.addEventListener('click', function () {
        if (global.AEFeatures && !global.AEFeatures.isVisible('salat_hijri')) {
          return;
        }
        var cur = AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : null;
        if (cur && cur.route === 'salat-hijri') {
          try { global.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { global.scrollTo(0, 0); }
          return;
        }
        AE.navigate('salat-hijri');
      });
    }

    var btnInbox = document.getElementById('ae-btn-inbox');
    if (btnInbox) {
      btnInbox.addEventListener('click', function () {
        AE.navigate('inbox');
      });
    }

    var btnSearch = document.getElementById('ae-btn-search');
    if (btnSearch) {
      btnSearch.addEventListener('click', function () {
        AE.navigate('search');
      });
    }

    var btnGear = document.getElementById('ae-btn-gear');
    if (btnGear) {
      btnGear.addEventListener('click', function () {
        var pk = AE.session.activeProduct;
        if (pk && typeof productSheets[pk] === 'function') {
          productSheets[pk]();
        }
      });
    }

    var btnLang = document.getElementById('ae-btn-lang');
    if (btnLang) {
      btnLang.addEventListener('click', function () {
        AE.setLang(AE.isUr() ? 'en' : 'ur');
      });
    }

    var drawerOverlay = document.getElementById('ae-drawer-overlay');
    if (drawerOverlay) {
      drawerOverlay.addEventListener('click', function (e) {
        var backdrop = document.getElementById('ae-drawer-backdrop');
        if (e.target === drawerOverlay || (backdrop && e.target === backdrop)) AE.closeDrawer();
      });
    }

    var sheetOverlay = document.getElementById('ae-sheet-overlay');
    if (sheetOverlay) {
      sheetOverlay.addEventListener('click', function (e) {
        if (e.target === sheetOverlay) AE.closeSheet();
      });
    }

    var sheetClose = document.getElementById('ae-sheet-close');
    if (sheetClose) {
      sheetClose.addEventListener('click', AE.closeSheet);
    }

    document.addEventListener('click', function (e) {
      var bm = document.getElementById('ae-brand-menu');
      var trigger = document.getElementById('ae-brand-trigger');
      if (!bm || bm.hidden) return;
      if (!bm.contains(e.target) && (!trigger || !trigger.contains(e.target))) {
        AE.closeBrandMenu();
      }
    });

    var railEl = document.getElementById('ae-desktop-rail');
    if (railEl) {
      railEl.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        var route = btn.getAttribute('data-rail-route');
        if (route) {
          var focusPane = btn.getAttribute('data-focus-pane');
          AE.navigate(route, focusPane ? { focusPane: focusPane } : {});
          return;
        }
        var act = btn.getAttribute('data-rail-action');
        if (act === '__toggle_rail__') {
          AE.toggleDesktopRail(true);
          return;
        }
        if (act === '__flag__') {
          openReporter();
          return;
        }
        if (act === '__help__') {
          return;
        }
        var th = btn.getAttribute('data-side-theme') || btn.getAttribute('data-rail-theme');
        if (th) {
          AE.setTheme(th);
          return;
        }
        if (btn.hasAttribute('data-side-lang') || btn.hasAttribute('data-rail-lang')) {
          AE.setLang(AE.isUr() ? 'en' : 'ur');
        }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (document.querySelector('#ae-help-modal.open, #ae-wz-sheet-overlay.open, #ae-wz-sheet-overlay.is-open, #ae-wz-theater.open, #ae-wz-theater.is-open, .ae-hundi-modal-overlay:not([hidden]), .ae-ha-modal-overlay:not([hidden])')) {
          return;
        }
        var closedOverlay = false;
        if (global.AE_REPORTER && typeof global.AE_REPORTER.isOpen === 'function' && global.AE_REPORTER.isOpen()) {
          if (typeof global.AE_REPORTER.handleBack === 'function') global.AE_REPORTER.handleBack(false);
          else if (typeof global.AE_REPORTER.close === 'function') global.AE_REPORTER.close();
          closedOverlay = true;
        } else if (isOverlayOpen('ae-splash-overlay')) {
          AE.closeSplash();
          closedOverlay = true;
        } else if (isOverlayOpen('ae-wudu-modal')) {
          AE.closeWuduGate();
          closedOverlay = true;
        } else if (isOverlayOpen('ae-sheet-overlay')) {
          AE.closeSheet();
          closedOverlay = true;
        } else if (isOverlayOpen('ae-brand-menu')) {
          AE.closeBrandMenu();
          closedOverlay = true;
        } else if (isOverlayOpen('ae-drawer-overlay')) {
          AE.closeDrawer();
          closedOverlay = true;
        }
        if (closedOverlay) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
        return;
      }

      var activeEl = document.activeElement;
      var tag = (activeEl && activeEl.tagName || '').toLowerCase();
      var isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || (activeEl && activeEl.isContentEditable);

      var anyOpen = isOverlayOpen('ae-auth-gate') || isOverlayOpen('ae-onboarding-gate') || isOverlayOpen('ae-selfie-modal') || isOverlayOpen('ae-splash-overlay') || isOverlayOpen('ae-wudu-modal') || isOverlayOpen('ae-sheet-overlay') || isOverlayOpen('ae-drawer-overlay') || isOverlayOpen('ae-brand-menu') ||
        (global.AlEhsanHelp && global.AlEhsanHelp.isOpen && global.AlEhsanHelp.isOpen()) ||
        (global.AE_REPORTER && global.AE_REPORTER.isOpen && global.AE_REPORTER.isOpen()) ||
        Boolean(document.querySelector('#ae-wz-sheet-overlay.open, #ae-wz-sheet-overlay.is-open, #ae-wz-theater.open, #ae-wz-theater.is-open, .ae-hundi-modal-overlay:not([hidden]), .ae-ha-modal-overlay:not([hidden])'));

      // Ctrl+K / Cmd+K -> Universal Search
      if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key || '').toLowerCase() === 'k') {
        if (!anyOpen && (!global.AEFeatures || global.AEFeatures.isVisible('search'))) {
          e.preventDefault();
          AE.navigate('search');
          setTimeout(function () {
            var sInp = document.getElementById('ae-search-input') || document.getElementById('ae-universal-search-input');
            if (sInp) sInp.focus();
          }, 30);
        }
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey || anyOpen) {
        return;
      }

      // '/' -> Universal Search
      if (e.key === '/') {
        if (global.AEFeatures && !global.AEFeatures.isVisible('search')) return;
        e.preventDefault();
        AE.navigate('search');
        setTimeout(function () {
          var sInp = document.getElementById('ae-search-input') || document.getElementById('ae-universal-search-input');
          if (sInp) sInp.focus();
        }, 30);
        return;
      }

      // '?' -> Help Center
      if (e.key === '?') {
        if (global.AEFeatures && !global.AEFeatures.isVisible('help_center')) return;
        e.preventDefault();
        openHelpCenter();
        return;
      }

      var curRoute = AE.navStack.length ? AE.navStack[AE.navStack.length - 1].route : 'home';

      // ArrowLeft / ArrowRight -> Mushaf page turn (RTL-aware) & Dua prev/next
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        var isRtl = document.documentElement.dir === 'rtl';
        var goNext = isRtl ? (e.key === 'ArrowLeft') : (e.key === 'ArrowRight');
        if (curRoute === 'quran-mushaf') {
          var mBtn = document.getElementById(goNext ? 'ae-m15-next' : 'ae-m15-prev');
          if (mBtn && !mBtn.disabled) {
            e.preventDefault();
            mBtn.click();
          }
          return;
        }
        if (curRoute === 'duas-cat') {
          var dBtn = document.getElementById(goNext ? 'dsm-dua-next' : 'dsm-dua-prev');
          if (dBtn && !dBtn.disabled) {
            e.preventDefault();
            dBtn.click();
          }
          return;
        }
      }

      // Space -> Smart Tasbeeh tap on zikr-tasbeeh
      if ((e.code === 'Space' || e.key === ' ') && curRoute === 'zikr-tasbeeh') {
        if (tag === 'button' && activeEl && activeEl.id !== 'mz-bead-tap') return;
        var tapBtn = document.getElementById('mz-bead-tap');
        if (tapBtn) {
          e.preventDefault();
          tapBtn.click();
        }
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && AE.state.wuduGate === 'every-reopen') {
        if (isOverlayOpen('ae-wudu-modal')) return;
        if (global.AE_REPORTER && typeof global.AE_REPORTER.isOpen === 'function' && global.AE_REPORTER.isOpen()) return;
        if (global.AlEhsanHelp && typeof global.AlEhsanHelp.isOpen === 'function' && global.AlEhsanHelp.isOpen()) return;
        AE.session.wuduCleared = false;
        AE.openWuduGate('every-reopen');
      }
    });

    if (isWebHistoryEnabled && !popStateBound) {
      popStateBound = true;
      global.addEventListener('popstate', function (e) {
        var st = e && e.state;
        if (pendingSilentPop > 0) {
          pendingSilentPop--;
          if (pendingSilentPop === 0 && silentPopTimer) {
            clearTimeout(silentPopTimer);
            silentPopTimer = null;
          }
          if (st && st.sid === histSid && typeof st.idx === 'number') {
            histIdx = Math.max(0, st.idx);
          }
          return;
        }
        queuedPopSteps = 0;
        if (st && st.sid === histSid && typeof st.idx === 'number') {
          histIdx = Math.max(0, st.idx);
        } else {
          histIdx = Math.max(0, histIdx - 1);
        }
        inPopState = true;
        try {
          handleBackStep(true);
        } finally {
          inPopState = false;
        }
      });
    }
  }

  var aeAuthBooted = false;
  var aeAuthListenerBound = false;
  var startupGateShown = false;

  AE.bootAuth = function () {
    if (aeAuthBooted) return;
    if (global.AEAuth && typeof global.AEAuth.init === 'function') {
      aeAuthBooted = true;
      global.AEAuth.init();
    }
  };

  var namazDeferredTimer = null;
  function syncDeferredHomeWidgets() {
    AE.bootAuth();
    var isLocked = Boolean(document.documentElement && document.documentElement.classList.contains('ae-auth-locked'));
    if (isLocked) return;
    var namazSlot = document.getElementById('ae-home-namaz-slot');
    var namazAllowed = !global.AEFeatures || global.AEFeatures.isVisible('home_namaz_widget');
    if (namazSlot && namazAllowed && !namazSlot.firstChild && !namazDeferredTimer && global.AENamazWidget && typeof global.AENamazWidget.mount === 'function' && global.MQSalahAstro) {
      namazDeferredTimer = setTimeout(function () {
        namazDeferredTimer = null;
        if (document.documentElement && document.documentElement.classList.contains('ae-auth-locked')) return;
        if (global.AEFeatures && !global.AEFeatures.isVisible('home_namaz_widget')) return;
        var slot = document.getElementById('ae-home-namaz-slot');
        if (slot && !slot.firstChild && global.AENamazWidget && typeof global.AENamazWidget.mount === 'function') {
          try { global.AENamazWidget.mount(slot); } catch (_) {}
          var remPanel = document.getElementById('ae-home-reminders-panel');
          if (remPanel) renderHomeRemindersInto(remPanel, null);
        }
      }, 24);
    }
    var remPanelNow = document.getElementById('ae-home-reminders-panel');
    if (remPanelNow) {
      renderHomeRemindersInto(remPanelNow, null);
    }
    if (global.AEAnnouncements && typeof global.AEAnnouncements.updateBadges === 'function') global.AEAnnouncements.updateBadges();
    if (global.AEInbox && typeof global.AEInbox.updateBadges === 'function') global.AEInbox.updateBadges();
    if (global.AEHundi && typeof global.AEHundi.updateBadges === 'function') global.AEHundi.updateBadges();
    if (global.AEBayanaat && typeof global.AEBayanaat.updateBadges === 'function') global.AEBayanaat.updateBadges();
    var inbCnt = getCombinedInboxUnreadCount();
    document.querySelectorAll('[data-ae-inbox-badge]').forEach(function (el) {
      el.textContent = inbCnt > 9 ? '9+' : String(inbCnt);
      el.hidden = inbCnt <= 0;
    });
    var annTileMetric = document.querySelector('.ae-tile[data-pillar="announcements"] .ae-tile-metric');
    if (annTileMetric && global.AEAnnouncements && typeof global.AEAnnouncements.getActiveAnnouncements === 'function') {
      var ac = global.AEAnnouncements.getActiveAnnouncements().length;
      annTileMetric.textContent = ac > 0 ? AE.t(ac + ' Active', ac + ' فعال') : '';
      annTileMetric.hidden = ac <= 0;
    }
    var hundiTileMetric = document.querySelector('.ae-tile[data-pillar="hundi"] .ae-tile-metric');
    if (hundiTileMetric && global.AEHundi && typeof global.AEHundi.getPendingBalanceFormatted === 'function') {
      var hasHBal = typeof global.AEHundi.getPendingBalance === 'function' ? global.AEHundi.getPendingBalance() > 0 : true;
      hundiTileMetric.textContent = hasHBal ? global.AEHundi.getPendingBalanceFormatted() : '';
      hundiTileMetric.hidden = !hasHBal;
    }
    scheduleDesktopRailRender();
  }
  AE.syncDeferredHomeWidgets = syncDeferredHomeWidgets;

  function hydrateUnlockedShell() {
    if (!AE.session.booted) {
      boot();
    }
    if (!AE.session.homeHydrated || !AE.navStack.length) {
      AE.session.homeHydrated = true;
      AE.navigate('home', {}, { skipWuduGate: true });
    }
    if (pendingStartRoute) {
      var targetRoute = pendingStartRoute;
      pendingStartRoute = null;
      AE.navigate(targetRoute, {});
    }
  }

  function bindAuthChangedListener() {
    if (aeAuthListenerBound) return;
    aeAuthListenerBound = true;
    global.addEventListener('ae-auth-changed', function (ev) {
      var isLocked = Boolean(document.documentElement && document.documentElement.classList.contains('ae-auth-locked'));
      if (isLocked) {
        AE.closeSplash();
        return;
      }
      var isPolicyOnly = Boolean(ev && ev.detail && ev.detail.reason === 'onboarding_policy');
      hydrateUnlockedShell();
      setTimeout(function () {
        if (document.documentElement && document.documentElement.classList.contains('ae-auth-locked')) return;
        syncDeferredHomeWidgets();
        var currentRoute = AE.currentRoute;
        if (currentRoute === 'profile' || (currentRoute === 'admin' && !isPolicyOnly)) {
          AE.rerender(true);
        }
        if (!startupGateShown) {
          startupGateShown = true;
          if (AE.state.wuduGate === 'on-start' || AE.state.wuduGate === 'every-reopen') {
            AE.openWuduGate(AE.state.wuduGate);
          } else {
            AE.showLaunchSplash(false);
          }
        }
      }, 0);
    });
  }

  function boot() {
    if (AE.session.booted) return;
    AE.session.booted = true;
    bindAuthChangedListener();

    // Ensure AlQuran Neo Arabic font loads cleanly on boot even if login gate is English
    try {
      if (document.fonts && typeof document.fonts.load === 'function') {
        document.fonts.load('400 24px "AlQuran Neo v5x1"', 'ا').catch(function () {});
      }
    } catch (_) {}

    if (global.AEAuth && typeof global.AEAuth.init === 'function') {
      AE.bootAuth();
    } else if (document.getElementById('ae-auth-gate') && document.documentElement) {
      document.documentElement.classList.add('ae-auth-locked');
    }

    if (isWebHistoryEnabled) {
      histIdx = 0;
      try {
        global.history.replaceState(
          { __aeNav: 1, sid: histSid, idx: 0, route: 'home' },
          '',
          getHistUrl()
        );
      } catch (_) {}
    }

    AE.checkDailyRollover();
    AE.setTheme(AE.state.theme, { rerender: false, skipRail: true, skipSave: true });
    AE.setLang(AE.state.lang, { rerender: false, skipRail: true, skipSave: true });
    AE.setSeniorMode(AE.state.seniorMode, { rerender: false, skipSave: true });
    AE.applyRailState();
    AE.applyQuranVisualVars();
    bindShellEvents();
    AE.updateTopbarDateTime();
    var lastFeatureSig = global.AEFeatures ? global.AEFeatures.getStateSignature() : '';
    function syncFeatureUiChange(skipAdminRerender) {
      if (global.AEFeatures) {
        lastFeatureSig = global.AEFeatures.getStateSignature();
      }
      var cur = AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : { route: 'home', params: {} };
      if (cur && cur.route && global.AEFeatures && !global.AEFeatures.isRouteAllowed(cur.route, cur.params).allowed) {
        var gate = global.AEFeatures.isRouteAllowed(cur.route, cur.params);
        AE.toast(AE.t(gate.noticeEn, gate.noticeUr));
        AE.navigate('home', {}, { skipWuduGate: true });
        return;
      }
      AE.renderDesktopRail();
      if (!skipAdminRerender || (cur && cur.route !== 'admin')) {
        if (cur && cur.route !== 'admin') {
          AE.rerender(true);
        } else {
          AE.setTopbar({ title: AE.session.activeTitle });
        }
      }
    }

    global.addEventListener('ae-features-changed', function () {
      if (document.documentElement && document.documentElement.classList.contains('ae-auth-locked')) return;
      syncFeatureUiChange(true);
    });

    if (!topbarClockTimer) {
      topbarClockTimer = setInterval(function () {
        if (document.hidden) return;
        AE.updateTopbarDateTime();
        if (global.AEFeatures) {
          var nextSig = global.AEFeatures.getStateSignature();
          if (nextSig !== lastFeatureSig) {
            syncFeatureUiChange(true);
          }
        }
      }, 30000);
    }

    var lockedNow = Boolean(document.documentElement && document.documentElement.classList.contains('ae-auth-locked'));
    try {
      var sp = new URLSearchParams(global.location.search || '');
      var startRoute = sp.get('route');
      if (startRoute && startRoute !== 'home') {
        pendingStartRoute = startRoute;
      }
    } catch (_) {}

    if (!lockedNow) {
      hydrateUnlockedShell();
      if (!startupGateShown) {
        startupGateShown = true;
        if (AE.state.wuduGate === 'on-start' || AE.state.wuduGate === 'every-reopen') {
          AE.openWuduGate(AE.state.wuduGate);
        } else {
          AE.showLaunchSplash(false);
        }
      }
    }
    try { document.documentElement.removeAttribute('data-wudu-boot-gate'); } catch (_) {}

    if (!reminderTimer) {
      reminderTimer = setInterval(checkForegroundReminders, 60000);
    }
  }

  global.AE = AE;
  bindAuthChangedListener();
  if (document.getElementById('ae-auth-gate') && document.documentElement && !aeAuthBooted) {
    document.documentElement.classList.add('ae-auth-locked');
  }

  if (document.getElementById('ae-main')) {
    boot();
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    setTimeout(boot, 0);
  }
})(typeof window !== 'undefined' ? window : globalThis);
