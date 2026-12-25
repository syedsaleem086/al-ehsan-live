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

  var FALLBACK_RECITERS = [
    { id: 'Alafasy_128kbps', name: 'Mishary Rashid Alafasy (128kbps)', wbw: true },
    { id: 'Abdul_Basit_Murattal_192kbps', name: 'Abdul Basit Abdus Samad - Murattal (192kbps)', wbw: true },
    { id: 'Husary_128kbps', name: 'Mahmoud Khalil Al-Husary - Murattal (128kbps)', wbw: true },
    { id: 'Minshawy_Murattal_128kbps', name: 'Mohamed Siddiq Al-Minshawi - Murattal (128kbps)', wbw: false },
    { id: 'Abdurrahmaan_As-Sudais_192kbps', name: 'Abdurrahmaan As-Sudais (192kbps)', wbw: false },
    { id: 'Saood_ash-Shuraym_128kbps', name: 'Saood Ash-Shuraym (128kbps)', wbw: true },
    { id: 'Ghamadi_40kbps', name: 'Saad Al-Ghamdi (40kbps)', wbw: false }
  ];
  var RECITER_GROUPS = (Array.isArray(global.EVERYAYAH_RECITER_GROUPS) && global.EVERYAYAH_RECITER_GROUPS.length)
    ? global.EVERYAYAH_RECITER_GROUPS
    : [{ group: 'Featured Reciters', items: FALLBACK_RECITERS }];
  var RECITERS = (Array.isArray(global.EVERYAYAH_RECITERS) && global.EVERYAYAH_RECITERS.length)
    ? global.EVERYAYAH_RECITERS
    : FALLBACK_RECITERS;
  var URDU_AUDIO_RECITERS = (Array.isArray(global.AE_URDU_AUDIO_RECITERS) && global.AE_URDU_AUDIO_RECITERS.length)
    ? global.AE_URDU_AUDIO_RECITERS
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
    'محرم الحرام', 'صفر المظفر', 'ربیع الاول', 'ربیع الثانی',
    'جمادی الاولیٰ', 'جمادی الثانیہ', 'رجب المرجب', 'شعبان المعظم',
    'رمضان المبارک', 'شوال المکرم', 'ذوالقعدہ', 'ذوالحجہ'
  ];

  var SURAH_ALIASES = {
    'ayatul kursi': { surah: 2, ayah: 255, label: 'Ayat-ul-Kursi (2:255)', labelUr: 'آیت الکرسی (2:255)' },
    'ayat ul kursi': { surah: 2, ayah: 255, label: 'Ayat-ul-Kursi (2:255)', labelUr: 'آیت الکرسی (2:255)' },
    'kursi': { surah: 2, ayah: 255, label: 'Ayat-ul-Kursi (2:255)', labelUr: 'آیت الکرسی (2:255)' },
    'ayat e karimah': { surah: 21, ayah: 87, label: 'Ayat-e-Karimah (21:87)', labelUr: 'آیتِ کریمہ (21:87)' },
    'ayate karima': { surah: 21, ayah: 87, label: 'Ayat-e-Karimah (21:87)', labelUr: 'آیتِ کریمہ (21:87)' },
    'yaseen': { surah: 36, ayah: 1, label: 'Surah Yaseen (36)', labelUr: 'سورۃ یٰسٓ (36)' },
    'yasin': { surah: 36, ayah: 1, label: 'Surah Yaseen (36)', labelUr: 'سورۃ یٰسٓ (36)' },
    'ya sin': { surah: 36, ayah: 1, label: 'Surah Yaseen (36)', labelUr: 'سورۃ یٰسٓ (36)' },
    'mulk': { surah: 67, ayah: 1, label: 'Surah Al-Mulk (67)', labelUr: 'سورۃ الملک (67)' },
    'al mulk': { surah: 67, ayah: 1, label: 'Surah Al-Mulk (67)', labelUr: 'سورۃ الملک (67)' },
    'tabarak': { surah: 67, ayah: 1, label: 'Surah Al-Mulk (67)', labelUr: 'سورۃ الملک (67)' },
    'rahman': { surah: 55, ayah: 1, label: 'Surah Ar-Rahman (55)', labelUr: 'سورۃ الرحمٰن (55)' },
    'ar rahman': { surah: 55, ayah: 1, label: 'Surah Ar-Rahman (55)', labelUr: 'سورۃ الرحمٰن (55)' },
    'waqiah': { surah: 56, ayah: 1, label: 'Surah Al-Waqiah (56)', labelUr: 'سورۃ الواقعہ (56)' },
    'waqia': { surah: 56, ayah: 1, label: 'Surah Al-Waqiah (56)', labelUr: 'سورۃ الواقعہ (56)' },
    'al waqiah': { surah: 56, ayah: 1, label: 'Surah Al-Waqiah (56)', labelUr: 'سورۃ الواقعہ (56)' },
    'kahf': { surah: 18, ayah: 1, label: 'Surah Al-Kahf (18)', labelUr: 'سورۃ الکہف (18)' },
    'al kahf': { surah: 18, ayah: 1, label: 'Surah Al-Kahf (18)', labelUr: 'سورۃ الکہف (18)' },
    'fatiha': { surah: 1, ayah: 1, label: 'Surah Al-Fatihah (1)', labelUr: 'سورۃ الفاتحہ (1)' },
    'fatihah': { surah: 1, ayah: 1, label: 'Surah Al-Fatihah (1)', labelUr: 'سورۃ الفاتحہ (1)' },
    'al fatihah': { surah: 1, ayah: 1, label: 'Surah Al-Fatihah (1)', labelUr: 'سورۃ الفاتحہ (1)' },
    'ikhlas': { surah: 112, ayah: 1, label: 'Surah Al-Ikhlas (112)', labelUr: 'سورۃ الاخلاص (112)' },
    'al ikhlas': { surah: 112, ayah: 1, label: 'Surah Al-Ikhlas (112)', labelUr: 'سورۃ الاخلاص (112)' },
    'falaq': { surah: 113, ayah: 1, label: 'Surah Al-Falaq (113)', labelUr: 'سورۃ الفلق (113)' },
    'nas': { surah: 114, ayah: 1, label: 'Surah An-Nas (114)', labelUr: 'سورۃ الناس (114)' },
    'baqarah': { surah: 2, ayah: 1, label: 'Surah Al-Baqarah (2)', labelUr: 'سورۃ البقرہ (2)' },
    'al baqarah': { surah: 2, ayah: 1, label: 'Surah Al-Baqarah (2)', labelUr: 'سورۃ البقرہ (2)' },
    'muzammil': { surah: 73, ayah: 1, label: 'Surah Al-Muzzammil (73)', labelUr: 'سورۃ المزمل (73)' }
  };

  function getDefaultState() {
    return {
      theme: 'golden-glint',
      lang: 'en',
      seniorMode: false,
      hideMamulat: false,
      mamulatLabel: '',
      wuduGate: 'off',
      cityKey: 'melbourne',
      cityName: 'Melbourne',
      cityLat: -37.8136,
      cityLon: 144.9631,
      cityTz: 'Australia/Melbourne',
      calcMethod: 'karachi',
      madhab: 'hanafi',
      timeFormat: '12h',
      prayerOffsets: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      prayerBells: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
      reminders: true,
      quran: {
        mode: 'mushaf15',
        trans: 'both',
        fontSize: 32,
        reciter: 'Alafasy_128kbps',
        reciterName: 'Mishary Rashid Alafasy',
        urduAudio: false,
        urduReciter: DEFAULT_URDU_RECITER,
        speed: 1.0,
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
      mamulat: {
        restPause: false,
        privatePin: '',
        locked: false,
        todayDone: {
          muraqaba: false,
          tasbiyat: false,
          tilawat: false,
          wuquf: false,
          rabt: false,
          report: false
        },
        todayDate: '',
        history: {},
        reflections: [],
        muraqabaMin: 20,
        muraqabaSessions: 0,
        wuqufIntervalMin: 60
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
        customWazifas: []
      },
      duas: {
        bookmarks: [],
        counts: {}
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
        femaleExemptionDays: 0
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
      profile: {
        name: '',
        dailyAyahGoal: 10,
        ayahsReadToday: 0,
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

  function safeStorageGet(key) {
    try {
      return global.localStorage ? global.localStorage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, val);
        return true;
      }
    } catch (_) {}
    return false;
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
    if (base.quran.mode === 'verse') {
      base.quran.mode = 'normal';
    } else if (['normal', 'mushaf15', 'wbw'].indexOf(base.quran.mode) === -1) {
      base.quran.mode = 'mushaf15';
    }
    base.quran.urduAudio = Boolean(base.quran.urduAudio);
    if (!URDU_AUDIO_RECITERS.some(function (u) { return u.id === base.quran.urduReciter; })) {
      base.quran.urduReciter = DEFAULT_URDU_RECITER;
    }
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
    worship: svgWrap('<path d="M7 22H21"/><path d="M9 22V13.5C9 10.2 11.4 8 14 6C16.6 8 19 10.2 19 13.5V22"/><path d="M14 11V17M11.5 14H16.5"/>'),
    travel: svgWrap('<path d="M5 17.5L23 10.5L19.5 16.5L14 15.5L10.5 20L10 16.5L5 17.5Z"/><path d="M6 22.5H22"/>'),
    social: svgWrap('<circle cx="10.5" cy="10.5" r="3"/><circle cx="18.5" cy="11.5" r="2.4"/><path d="M5 21C5 17.8 7.5 16 10.5 16C13.5 16 16 17.8 16 21"/><path d="M16.5 16.3C19 16.5 22 17.8 22.5 21"/>'),
    protection: svgWrap('<path d="M14 4.5L21.5 7.8V14.2C21.5 18.8 18.2 22 14 23.5C9.8 22 6.5 18.8 6.5 14.2V7.8L14 4.5Z"/><path d="M14 9.5V17.5M10.5 13.5H17.5"/>'),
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
  var deepSearchState = { running: false, done: 0, total: 114, matches: [] };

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
    VERSION: '1.0.0',
    BUILD: 1,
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
  // STATE PERSISTENCE & DAILY ROLLOVER
  // =========================================================================
  AE.todayIso = todayIso;

  AE.save = function () {
    AE.state.theme = sanitizeTheme(AE.state.theme);
    safeStorageSet(STORAGE_KEY, JSON.stringify(AE.state));
  };

  AE.checkDailyRollover = function () {
    var today = todayIso();
    var changed = false;

    if (!AE.state.mamulat) AE.state.mamulat = getDefaultState().mamulat;
    if (AE.state.mamulat.todayDate !== today) {
      var oldDate = AE.state.mamulat.todayDate;
      if (oldDate) {
        var doneMap = AE.state.mamulat.todayDone || {};
        var doneCount = 0;
        var keys = Object.keys(doneMap);
        for (var i = 0; i < keys.length; i++) {
          if (doneMap[keys[i]]) doneCount++;
        }
        if (!AE.state.mamulat.history || typeof AE.state.mamulat.history !== 'object') {
          AE.state.mamulat.history = {};
        }
        AE.state.mamulat.history[oldDate] = doneCount;
        AE.state.mamulat.todayDone = {
          muraqaba: false,
          tasbiyat: false,
          tilawat: false,
          wuquf: false,
          rabt: false,
          report: false
        };
      }
      AE.state.mamulat.todayDate = today;
      changed = true;
    }

    if (!AE.state.zikr) AE.state.zikr = getDefaultState().zikr;
    if (AE.state.zikr.azkarDate !== today) {
      if (AE.state.zikr.azkarDate) {
        AE.state.zikr.azkarDone = {};
        AE.state.zikr.totalToday = 0;
      }
      AE.state.zikr.azkarDate = today;
      changed = true;
    }

    if (!AE.state.profile) AE.state.profile = getDefaultState().profile;
    if (AE.state.profile.ayahsReadDate !== today) {
      if (AE.state.profile.ayahsReadDate) {
        AE.state.profile.ayahsReadToday = 0;
      }
      AE.state.profile.ayahsReadDate = today;
      changed = true;
    }

    if (changed) AE.save();
  };

  AE.logAyahsRead = function (count) {
    AE.checkDailyRollover();
    var add = Math.max(1, parseInt(count, 10) || 1);
    if (!AE.state.profile) AE.state.profile = getDefaultState().profile;
    var prev = Number(AE.state.profile.ayahsReadToday) || 0;
    var next = prev + add;
    AE.state.profile.ayahsReadToday = next;
    AE.state.profile.ayahsReadDate = todayIso();
    var goal = Math.max(1, Number(AE.state.profile.dailyAyahGoal) || 10);
    if (prev < goal && next >= goal && AE.state.profile.goalNotifiedDate !== todayIso()) {
      AE.state.profile.goalNotifiedDate = todayIso();
      AE.toast(AE.t('MashaAllah! Daily goal of ' + goal + ' Ayahs reached.', 'ماشاءاللہ! روزانہ ' + goal + ' آیات کا ہدف مکمل ہو گیا۔'));
    }
    AE.save();
    return next;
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
      document.body.appendChild(el);
    }
    el.textContent = String(msg);
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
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

  AE.exportBackup = function () {
    var payload = JSON.stringify({
      app: 'al-ehsan',
      version: AE.VERSION,
      exportedAt: new Date().toISOString(),
      state: AE.state
    }, null, 2);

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
      AE.toast(AE.t('Backup JSON downloaded.', 'بیک اپ فائل ڈاؤن لوڈ ہو گئی۔'));
      return true;
    } catch (_) {
      AE.toast(AE.t('Export failed on this browser.', 'بیک اپ محفوظ نہ ہو سکا۔'));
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

    AE.save();
    syncOverlayThemeDots();
    if (typeof AE.renderDesktopRail === 'function') AE.renderDesktopRail();

    if (!opts || opts.rerender !== false) {
      if (AE.navStack.length) AE.rerender();
    }
  };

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

    AE.save();
    if (typeof AE.renderDesktopRail === 'function') AE.renderDesktopRail();
    if (!opts || opts.rerender !== false) {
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
    AE.save();
    if (!opts || opts.rerender !== false) {
      if (AE.navStack.length) AE.rerender();
    }
  };

  AE.applyQuranVisualVars = function () {
    var q = AE.state.quran || {};
    var root = document.documentElement;
    var fs = parseInt(q.fontSize, 10);
    if (isNaN(fs) || fs < 20 || fs > 64) fs = 32;
    root.style.setProperty('--arabic-fs', fs + 'px');
    root.setAttribute('data-tajweed', q.tajweed ? 'on' : 'off');
    root.setAttribute('data-tajweed-cb', q.tajweedCb ? 'on' : 'off');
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
      return new URL(src, global.location.href).origin === global.location.origin;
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

  AE.loadScript = function (src) {
    if (loadedScripts[src]) return loadedScripts[src];
    var canFetchVerify = (
      typeof fetch === 'function' &&
      (global.location.protocol === 'http:' || global.location.protocol === 'https:') &&
      isSameOriginUrl(src)
    );
    if (canFetchVerify) {
      loadedScripts[src] = fetch(src, { credentials: 'same-origin' })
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
          return true;
        })
        .catch(function (err) {
          delete loadedScripts[src];
          throw err;
        });
      return loadedScripts[src];
    }
    loadedScripts[src] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(true); };
      s.onerror = function () {
        delete loadedScripts[src];
        reject(new Error('Failed to load ' + src));
      };
      document.head.appendChild(s);
    });
    return loadedScripts[src];
  };

  AE.loadScriptOnce = function (src) {
    return AE.loadScript(src);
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
    return fetchJsonSafe('data/tafsir/en-tafsir-maarif-ul-quran/' + num + '.json', 'Tafsir')
      .then(function (json) {
        tafsirCache[num] = json;
        return json;
      });
  };

  AE.loadTafsirUrdu = function (surahId) {
    var num = parseInt(surahId, 10);
    if (isNaN(num) || num < 1 || num > 114) {
      return Promise.reject(new Error('Invalid Urdu tafsir surah id'));
    }
    if (tafsirUrduCache[num]) return Promise.resolve(tafsirUrduCache[num]);
    return fetchJsonSafe('data/tafsir/ur-tafseer-ibn-e-kaseer/' + num + '.json', 'Urdu Tafsir')
      .then(function (json) {
        tafsirUrduCache[num] = json;
        return json;
      });
  };

  // =========================================================================
  // SINGLETON AUDIO ENGINE
  // =========================================================================
  function ensureAudio() {
    if (!audioEl) {
      audioEl = document.createElement('audio');
      audioEl.preload = 'none';
      audioEl.addEventListener('ended', function () {
        AE.audioState.playing = false;
        document.dispatchEvent(new CustomEvent('ae:audio-change', { detail: AE.audioState }));
      });
      audioEl.addEventListener('error', function () {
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
    try {
      el.pause();
      el.src = url;
      el.playbackRate = Number(AE.state.quran && AE.state.quran.speed) || 1.0;
      AE.audioState = { playing: true, url: url, label: label || '' };
      var p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {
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
      AE.audioState.playing = false;
      AE.toast(AE.t('Audio unavailable.', 'آڈیو دستیاب نہیں ہے۔'));
    }
  };

  AE.stopAudio = function () {
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.currentTime = 0;
      } catch (_) {}
    }
    AE.audioState.playing = false;
    document.dispatchEvent(new CustomEvent('ae:audio-change', { detail: AE.audioState }));
  };

  // =========================================================================
  // HIJRI DATE & SALAH ASTRO SUMMARY
  // =========================================================================
  function fallbackHijri(date) {
    var d = date || new Date();
    var day = d.getDate();
    var month = d.getMonth() + 1;
    var year = d.getFullYear();
    var m = month;
    var y = year;
    if (m < 3) { y -= 1; m += 12; }
    var a = Math.floor(y / 100);
    var b = 2 - a + Math.floor(a / 4);
    var jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;
    var iyear = 10631 / 30;
    var epochastro = 1948084;
    var shift1 = 8.01 / 60;
    var z = jd - epochastro;
    var cyc = Math.floor(z / 10631);
    z = z - 10631 * cyc;
    var j = Math.floor((z - shift1) / iyear);
    var iy = 30 * cyc + j;
    z = z - Math.floor(j * iyear + shift1);
    var im = Math.floor((z + 28.5001) / 29.5);
    if (im === 13) im = 12;
    var id = Math.floor(z - Math.floor(29.5001 * im - 29));
    var idx = Math.max(0, Math.min(11, im - 1));
    return {
      day: id,
      month: im,
      year: iy,
      en: id + ' ' + HIJRI_MONTHS_EN[idx] + ' ' + iy + ' AH',
      ur: id + ' ' + HIJRI_MONTHS_UR[idx] + ' ' + iy + ' ہجری'
    };
  }

  AE.getHijriDate = function (date) {
    var d = date || new Date();
    try {
      var fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
        timeZone: AE.state.cityTz || undefined
      });
      var parts = fmt.formatToParts(d);
      var hDay = 1, hMon = 1, hYr = 1447;
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'day') hDay = parseInt(parts[i].value, 10) || 1;
        if (parts[i].type === 'month') hMon = parseInt(parts[i].value, 10) || 1;
        if (parts[i].type === 'year') hYr = parseInt(parts[i].value, 10) || 1447;
      }
      if (hYr > 1300 && hYr < 1600 && hMon >= 1 && hMon <= 12) {
        return {
          day: hDay,
          month: hMon,
          year: hYr,
          en: hDay + ' ' + HIJRI_MONTHS_EN[hMon - 1] + ' ' + hYr + ' AH',
          ur: hDay + ' ' + HIJRI_MONTHS_UR[hMon - 1] + ' ' + hYr + ' ہجری'
        };
      }
    } catch (_) {}
    return fallbackHijri(d);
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

    var opts = {
      lat: Number(AE.state.cityLat) || -37.8136,
      lon: Number(AE.state.cityLon) || 144.9631,
      tz: AE.state.cityTz || 'Australia/Melbourne',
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
  AE.registerView = function (route, fn) {
    if (route && typeof fn === 'function') {
      views[route] = fn;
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
    'masaail': true
  };

  AE.setTopbar = function (cfg) {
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

    AE.session.activeTitle = c.title || (isHome ? AE.t('Al-Ehsan', 'الاحسان') : cur.route);
    AE.session.activeProduct = c.productKey || null;
    AE.session.showSearch = showSearch;

    var topbar = document.getElementById('ae-topbar');
    var btnMenu = document.getElementById('ae-btn-menu');
    var btnBack = document.getElementById('ae-btn-back');
    var brandTrigger = document.getElementById('ae-brand-trigger');
    var titleEl = document.getElementById('ae-topbar-title');
    var btnSearch = document.getElementById('ae-btn-search');
    var btnGear = document.getElementById('ae-btn-gear');
    var btnLang = document.getElementById('ae-btn-lang');

    if (topbar) {
      topbar.dataset.home = isHome ? '1' : '0';
      topbar.dataset.showLang = showLang ? '1' : '0';
    }

    if (btnMenu) {
      btnMenu.hidden = !isHome;
      btnMenu.setAttribute('aria-label', AE.t('Menu', 'مینو'));
      btnMenu.dataset.mode = isHome ? 'menu' : 'hidden';
    }

    if (btnBack) {
      btnBack.hidden = isHome;
      var backIco = btnBack.querySelector('.material-symbols-rounded');
      if (backIco) backIco.textContent = AE.isUr() ? 'arrow_forward' : 'arrow_back';
      else btnBack.textContent = AE.isUr() ? '→' : '←';
      btnBack.setAttribute('aria-label', AE.t('Back', 'واپس'));
    }

    if (titleEl) {
      titleEl.textContent = AE.session.activeTitle;
    }

    if (brandTrigger) {
      var star = brandTrigger.querySelector('.ae-brand-star');
      if (star) star.style.display = isHome ? '' : 'none';
      brandTrigger.dataset.home = isHome ? '1' : '0';
      brandTrigger.setAttribute('aria-label', isHome
        ? AE.t('Al-Ehsan Quick Menu', 'الاحسان فوری مینو')
        : (AE.session.activeTitle + ' - ' + AE.t('Return to Home', 'ہوم اسکرین پر جائیں')));
      if (isHome) {
        brandTrigger.setAttribute('aria-haspopup', 'menu');
        brandTrigger.removeAttribute('title');
      } else {
        brandTrigger.removeAttribute('aria-haspopup');
        brandTrigger.setAttribute('aria-expanded', 'false');
        brandTrigger.setAttribute('title', AE.t('Tap to return Home', 'ہوم اسکرین پر جانے کے لیے ٹیپ کریں'));
      }
    }

    if (btnSearch) {
      btnSearch.hidden = !AE.session.showSearch;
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

    AE.renderDesktopRail();
  };

  AE.renderDesktopRail = function () {
    var rail = document.getElementById('ae-desktop-rail');
    if (!rail) return;

    var cur = AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : { route: 'home' };
    var curRoute = cur.route || 'home';
    var primaryKey = curRoute.split('-')[0];
    var urCls = AE.isUr() ? ' ae-ur' : '';

    var mamulatTitleEn = (AE.state.mamulatLabel && AE.state.mamulatLabel.trim()) || "Ma'mulat";
    var mamulatTitleUr = (AE.state.mamulatLabel && AE.state.mamulatLabel.trim()) || 'معمولات';

    var primaryLinks = [
      { route: 'home',    icon: 'star8',   en: 'Home',         ur: 'ہوم',          active: curRoute === 'home' },
      { route: 'quran',   icon: 'quran',   en: "Qur'an",       ur: 'قرآنِ کریم',   active: primaryKey === 'quran' },
      { route: 'mamulat', icon: 'mamulat', en: mamulatTitleEn, ur: mamulatTitleUr, active: primaryKey === 'mamulat', hide: Boolean(AE.state.hideMamulat) },
      { route: 'zikr',    icon: 'zikr',    en: 'Zikr & Wazaif',ur: 'ذکر و وظائف',  active: primaryKey === 'zikr' },
      { route: 'duas',    icon: 'duas',    en: 'Masnoon Duas', ur: 'مسنون دعائیں', active: primaryKey === 'duas' },
      { route: 'salat',   icon: 'salat',   en: 'Salat',        ur: 'نماز',         active: primaryKey === 'salat' },
      { route: 'masaail', icon: 'masaail', en: 'Masaail',      ur: 'مسائل',        active: primaryKey === 'masaail' }
    ].filter(function (it) { return !it.hide; });

    var utilLinks = [
      { route: 'search',          icon: 'search',   en: 'Universal Search', ur: 'تلاش کریں',       active: curRoute === 'search', kbd: 'Ctrl+K' },
      { route: 'profile',         icon: 'profile',  en: 'Profile & Goals',  ur: 'پروفائل و اہداف', active: curRoute === 'profile' },
      { route: 'offline-manager', icon: 'offline',  en: 'Offline Manager',  ur: 'آف لائن مینیجر',  active: curRoute === 'offline-manager' },
      { route: 'settings',        icon: 'settings', en: 'Settings',         ur: 'ترتیبات',         active: primaryKey === 'settings' },
      { action: '__help__',       icon: 'help',     en: 'Help Center',      ur: 'مدد کا مرکز',     helpAttr: true },
      { action: '__flag__',       icon: 'flag',     en: 'Flag Screen',      ur: 'اسکرین رپورٹ' }
    ];

    var themeBtns = [
      { id: 'golden-glint',  en: 'Gold',  ur: 'سنہری' },
      { id: 'dark-luxury',   en: 'Dark',  ur: 'تاریک' },
      { id: 'classic-light', en: 'Light', ur: 'روشن' }
    ].map(function (th) {
      var meta = THEME_META[th.id] || {};
      var active = AE.state.theme === th.id;
      return (
        '<button type="button" class="ae-rail-theme-btn' + (active ? ' active' : '') + urCls + '" data-rail-theme="' + th.id + '" aria-pressed="' + (active ? 'true' : 'false') + '" title="' + AE.esc(AE.t(meta.en || th.en, meta.ur || th.ur)) + '">' +
          '<span class="ae-rail-theme-dot" style="background:' + (meta.dotBg || '#f8f4ea') + ';border-color:' + (meta.dotRing || 'currentColor') + ';"></span>' +
          '<span>' + AE.esc(AE.t(th.en, th.ur)) + '</span>' +
        '</button>'
      );
    }).join('');

    function renderRailItem(it) {
      var actAttr = it.route
        ? ' data-rail-route="' + it.route + '"'
        : ' data-rail-action="' + it.action + '"';
      var helpAttr = it.helpAttr ? ' data-ae-open-help="1"' : '';
      return (
        '<button type="button" class="ae-rail-item' + (it.active ? ' is-active' : '') + urCls + '"' + actAttr + helpAttr + (it.active ? ' aria-current="page"' : '') + '>' +
          '<span class="ae-rail-ico">' + (ICONS[it.icon] || '') + '</span>' +
          '<span class="ae-rail-lbl">' + AE.esc(AE.t(it.en, it.ur)) + '</span>' +
          (it.kbd ? '<kbd class="ae-rail-kbd">' + it.kbd + '</kbd>' : '') +
        '</button>'
      );
    }

    rail.innerHTML =
      '<button type="button" class="ae-rail-brand" data-rail-route="home" aria-label="' + AE.esc(AE.t('Al-Ehsan Home', 'الاحسان ہوم')) + '">' +
        '<span class="ae-rail-brand-emblem">' + ICONS.star8 + '</span>' +
        '<span class="ae-rail-brand-copy">' +
          '<span class="ae-rail-brand-title' + urCls + '">' + AE.esc(AE.t('Al-Ehsan', 'الاحسان')) + '</span>' +
          '<span class="ae-ar ae-rail-brand-ar" lang="ar" dir="rtl" aria-hidden="true">الْإِحْسَانُ</span>' +
        '</span>' +
      '</button>' +
      '<nav class="ae-rail-nav" aria-label="' + AE.esc(AE.t('Sanctuary Pillars', 'بنیادی حصے')) + '">' +
        '<div class="ae-rail-section' + urCls + '">' + AE.esc(AE.t('Sanctuary', 'روحانی مرکز')) + '</div>' +
        primaryLinks.map(renderRailItem).join('') +
        '<div class="ae-rail-section' + urCls + '">' + AE.esc(AE.t('Utilities', 'سہولیات')) + '</div>' +
        utilLinks.map(renderRailItem).join('') +
      '</nav>' +
      '<div class="ae-rail-footer">' +
        '<div class="ae-rail-themes" role="group" aria-label="' + AE.esc(AE.t('Quick Theme', 'فوری تھیم')) + '">' + themeBtns + '</div>' +
        '<button type="button" class="ae-rail-lang-btn" data-rail-lang="1" aria-label="' + AE.esc(AE.isUr() ? 'EN / اردو - Switch to English' : 'EN / اردو - اردو میں تبدیل کریں') + '">' +
          '<span>EN / <span lang="ur" dir="rtl">اردو</span></span>' +
        '</button>' +
      '</div>';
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

    renderCurrentView(o.preserveScroll);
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

  function renderCurrentView(preserveScroll) {
    var main = document.getElementById('ae-main');
    if (!main) return;
    var scrollY = preserveScroll ? (global.scrollY || document.documentElement.scrollTop || 0) : 0;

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
    AE.setTopbar({
      title: cur.route === 'home' ? AE.t('Al-Ehsan', 'الاحسان') : cur.route,
      productKey: null
    });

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
            '<p class="ae-muted">' + AE.esc(err && err.message ? err.message : 'Unexpected error') + '</p>' +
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

    if (preserveScroll) {
      global.scrollTo(0, scrollY);
    } else {
      global.scrollTo(0, 0);
    }

    document.dispatchEvent(new CustomEvent('ae:route', { detail: cur }));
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
    return Boolean(el && !el.hidden);
  }

  var drawerOpenerEl = null;
  var sheetOpenerEl = null;

  AE.openSheet = function (title, html, onMount) {
    var overlay = document.getElementById('ae-sheet-overlay');
    var titleEl = document.getElementById('ae-sheet-title');
    var bodyEl = document.getElementById('ae-sheet-body');
    if (!overlay || !bodyEl) return;
    var wasOpen = !overlay.hidden;
    if (!wasOpen) {
      sheetOpenerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    if (titleEl) titleEl.textContent = title || '';
    bodyEl.innerHTML = html || '';
    overlay.hidden = false;
    if (!wasOpen) AE.pushHistoryStep('sheet');
    if (typeof onMount === 'function') {
      try { onMount(bodyEl, overlay); } catch (_) {}
    }
    var sheetClose = document.getElementById('ae-sheet-close');
    if (sheetClose) {
      try { sheetClose.focus(); } catch (_) {}
    }
  };

  AE.closeSheet = function (opts) {
    var overlay = document.getElementById('ae-sheet-overlay');
    if (!overlay || overlay.hidden) return false;
    overlay.hidden = true;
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

    var rows = [
      { id: 'profile',         icon: 'profile',  en: 'My Profile & Goals',          ur: 'میری پروفائل اور اہداف' },
      { id: 'settings',        icon: 'settings', en: 'Settings',                    ur: 'ترتیبات' },
      { id: 'offline-manager', icon: 'offline',  en: 'Offline Manager',             ur: 'آف لائن مینیجر' },
      { id: '__help__',        icon: 'help',     en: 'Help Center & Tour',          ur: 'مدد اور گائیڈ ٹور', helpAttr: true },
      { id: '__flag__',        icon: 'flag',     en: 'Flag Screen with Screenshot', ur: 'اسکرین شاٹ کے ساتھ اطلاع دیں' },
      { id: 'app-info',        icon: 'info',     en: 'App Info & Sources',          ur: 'ایپ کی معلومات اور مآخذ' }
    ];

    var rowsHtml = rows.map(function (r) {
      var extraAttr = r.helpAttr ? ' data-ae-open-help="1"' : '';
      return (
        '<button type="button" class="ae-drawer-item" data-drawer-action="' + r.id + '"' + extraAttr + '>' +
          '<span style="color:var(--accent);display:inline-flex;flex:0 0 auto;">' + (ICONS[r.icon] || '') + '</span>' +
          '<span style="flex:1 1 auto;min-width:0;">' + AE.esc(AE.t(r.en, r.ur)) + '</span>' +
          '<span class="ae-muted" style="display:inline-flex;">' + ICONS.chevron + '</span>' +
        '</button>'
      );
    }).join('');

    var rawProfName = AE.state.profile && typeof AE.state.profile.name === 'string' ? AE.state.profile.name.trim() : '';
    var customProfName = (rawProfName && rawProfName !== 'Seeker of Ihsan') ? rawProfName : '';
    var drawerSub = customProfName
      ? AE.t('Assalamu Alaikum, ' + customProfName, 'السلام علیکم، ' + customProfName)
      : AE.t('Offline Sanctuary · Private', 'آف لائن روحانی مرکز · محفوظ');

    drawer.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 4px 12px;">' +
        '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
          '<span style="color:var(--accent);display:inline-flex;flex:0 0 auto;">' + ICONS.star8 + '</span>' +
          '<div style="min-width:0;">' +
            '<div style="font-size:1.05rem;font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
              '<span>' + AE.esc(AE.t('Al-Ehsan', 'الاحسان')) + '</span>' +
              '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.1rem;line-height:1.2;color:var(--accent);">الْإِحْسَانُ</span>' +
            '</div>' +
            '<div class="ae-muted" style="font-size:0.78rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + AE.esc(drawerSub) + '</div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="ae-icon-btn" id="ae-drawer-close" aria-label="' + AE.esc(AE.t('Close Menu', 'مینو بند کریں')) + '">✕</button>' +
      '</div>' +
      '<div class="ae-drawer-divider"></div>' +
      '<div>' + rowsHtml + '</div>' +
      '<div class="ae-drawer-divider"></div>' +
      '<div style="padding:6px 8px;">' +
        '<div class="ae-muted" style="font-size:0.74rem;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px;">' + AE.esc(AE.t('Quick Theme', 'فوری تھیم')) + '</div>' +
        '<div style="display:flex;align-items:center;gap:12px;" role="group" aria-label="' + AE.esc(AE.t('Choose Theme', 'تھیم منتخب کریں')) + '">' +
          buildThemeDot('dark-luxury') +
          buildThemeDot('golden-glint') +
          buildThemeDot('classic-light') +
        '</div>' +
        '<div class="ae-muted" style="font-size:0.74rem;margin-top:14px;">v' + AE.VERSION + ' · ' + AE.esc(AE.t('100% Offline · No Ads', 'مکمل آف لائن · بغیر اشتہارات')) + '</div>' +
      '</div>';

    var wasOpen = !overlay.hidden;
    if (!wasOpen) {
      drawerOpenerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    overlay.hidden = false;
    if (!wasOpen) AE.pushHistoryStep('drawer');
    var menuBtn = document.getElementById('ae-btn-menu');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');

    var closeBtn = document.getElementById('ae-drawer-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', AE.closeDrawer);
      try { closeBtn.focus(); } catch (_) {}
    }

    drawer.querySelectorAll('[data-drawer-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-drawer-action');
        AE.closeDrawer();
        if (act === '__help__') return;
        if (act === '__flag__') openReporter();
        else AE.navigate(act);
      });
    });

    drawer.querySelectorAll('[data-ae-theme-pick]').forEach(function (dot) {
      dot.addEventListener('click', function () {
        AE.setTheme(dot.getAttribute('data-ae-theme-pick'));
      });
    });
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
    var menuBtn = document.getElementById('ae-btn-menu');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (!(opts && opts.silentHistory)) AE.popHistoryStep(1);
    if (drawerOpenerEl && document.contains(drawerOpenerEl) && typeof drawerOpenerEl.focus === 'function') {
      try { drawerOpenerEl.focus(); } catch (_) {}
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

    menu.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 8px 6px;">' +
        '<span style="font-size:0.86rem;font-weight:700;color:var(--accent);">' + AE.esc(AE.t('Al-Ehsan Quick Menu', 'الاحسان فوری مینو')) + '</span>' +
        '<button type="button" class="ae-icon-btn" id="ae-bm-close" style="min-width:40px;min-height:40px;" aria-label="' + AE.esc(AE.t('Close', 'بند کریں')) + '">✕</button>' +
      '</div>' +
      '<button type="button" class="ae-brand-menu-item" data-bm="home">' + ICONS.star8 + '<span>' + AE.esc(AE.t('Home Sanctuary', 'ہوم اسکرین')) + '</span></button>' +
      '<button type="button" class="ae-brand-menu-item" data-bm="lang">' +
        '<span class="ae-badge ae-badge-gold">' + (AE.isUr() ? 'EN' : 'اردو') + '</span>' +
        '<span>' + AE.esc(AE.t('Switch to Urdu (اردو)', 'انگریزی میں تبدیل کریں')) + '</span>' +
      '</button>' +
      '<div class="ae-drawer-divider"></div>' +
      '<div style="padding:2px 6px 6px;display:flex;gap:6px;flex-wrap:wrap;">' +
        VALID_THEMES.map(function (th) {
          var active = AE.state.theme === th ? ' active' : '';
          return '<button type="button" class="ae-chip' + active + '" style="min-height:38px;padding:0 10px;font-size:0.76rem;" data-ae-theme-pick="' + th + '">' + AE.esc(AE.t(THEME_META[th].en, THEME_META[th].ur)) + '</button>';
        }).join('') +
      '</div>' +
      '<button type="button" class="ae-brand-menu-item" data-bm="senior">' +
        '<span class="ae-badge ' + (AE.state.seniorMode ? 'ae-badge-emerald' : 'ae-badge-gold') + '">' + (AE.state.seniorMode ? AE.t('ON', 'آن') : AE.t('OFF', 'آف')) + '</span>' +
        '<span>' + AE.esc(AE.t('Easy / Senior Mode', 'آسان / بزرگ موڈ')) + '</span>' +
      '</button>' +
      '<button type="button" class="ae-brand-menu-item" data-bm="help">' + ICONS.help + '<span>' + AE.esc(AE.t('Help & 60s Tour', 'مدد اور 60 سیکنڈ ٹور')) + '</span></button>' +
      '<button type="button" class="ae-brand-menu-item" data-bm="flag">' + ICONS.flag + '<span>' + AE.esc(AE.t('Flag an Issue', 'مسئلے کی اطلاع دیں')) + '</span></button>' +
      '<button type="button" class="ae-brand-menu-item" data-bm="settings">' + ICONS.settings + '<span>' + AE.esc(AE.t('Settings', 'ترتیبات')) + '</span></button>' +
      '<div class="ae-drawer-divider"></div>' +
      '<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;font-size:0.76rem;color:var(--text-muted);">' +
        '<img src="' + jamiaLogo + '" alt="Jamia Abi Hurairah" width="24" height="24" loading="lazy">' +
        '<span>' + AE.esc(AE.t('Jamia Abi Hurairah', 'جامعہ ابی ہریرہ')) + '</span>' +
      '</div>';

    menu.hidden = false;
    AE.pushHistoryStep('brand-menu');
    var trigger = document.getElementById('ae-brand-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');

    var cBtn = document.getElementById('ae-bm-close');
    if (cBtn) cBtn.addEventListener('click', AE.closeBrandMenu);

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
    var trigger = document.getElementById('ae-brand-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    if (!(opts && opts.silentHistory)) AE.popHistoryStep(1);
    return true;
  };

  AE.openWuduGate = function (reason, onAllow) {
    var modal = document.getElementById('ae-wudu-modal');
    if (!modal) return;
    wuduCallback = typeof onAllow === 'function' ? onAllow : null;
    modal.classList.add('ae-wudu-atmos');

    var renderGate = function () {
      modal.innerHTML =
        '<div class="ae-wudu-card" data-theme="dark-luxury">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:10px;">' +
            '<button type="button" class="ae-lang-pill" id="ae-wudu-lang" style="color:#e5b863;min-height:44px;" aria-label="' + AE.esc(AE.t('EN / اردو - Switch Language', 'EN / اردو - زبان تبدیل کریں')) + '">EN / <span lang="ur" dir="rtl">اردو</span></button>' +
            '<span class="ae-badge ae-badge-gold" style="font-size:0.7rem;">' + AE.esc(AE.t('Optional · Sacred Adab', 'اختیاری · ادبِ قرآن')) + '</span>' +
            '<button type="button" class="ae-icon-btn" id="ae-wudu-skip" style="color:#f5efe0;" aria-label="' + AE.esc(AE.t('Skip Wudu Gate', 'وضو گیٹ بند کریں')) + '">✕</button>' +
          '</div>' +
          '<div class="ae-wudu-medallion" aria-hidden="true">' +
            '<div class="ae-wudu-medallion-core">' + ICONS.taharat + '</div>' +
          '</div>' +
          '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:1.55rem;line-height:1.8;color:#f3d796;margin-bottom:4px;">لَا يَمَسُّهٗۤ إِلَّا الْمُطَهَّرُوْنَ</div>' +
          '<div style="font-size:0.72rem;letter-spacing:0.1em;font-weight:700;color:rgba(229,184,99,0.85);text-transform:uppercase;margin-bottom:4px;">' + AE.esc(AE.t('SURAH AL-WAQIAH 56:79', 'سورۃ الواقعہ 56:79')) + '</div>' +
          '<h2 style="margin:0 0 8px;font-size:1.35rem;color:#ffffff;">' + AE.esc(AE.t('Enter with Wudu', 'وضو کے ساتھ داخل ہوں')) + '</h2>' +
          '<p style="margin:0 0 14px;font-size:0.88rem;color:rgba(245,239,224,0.82);line-height:1.6;">' +
            AE.esc(AE.t(
              'Out of reverence for the Noble Qur\'an, please confirm your state of ritual purity, or continue peacefully to Duas and Zikr.',
              'قرآنِ کریم کے ادب و احترام کے پیشِ نظر طہارت کی حالت کی تصدیق فرمائیں، یا بغیر وضو مسنون دعاؤں اور ذکر میں داخل ہوں۔'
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
    renderGate();
    modal.hidden = false;
    if (!wasOpen) AE.pushHistoryStep('wudu-gate');
  };

  AE.closeWuduGate = function (opts) {
    var modal = document.getElementById('ae-wudu-modal');
    if (!modal || modal.hidden) return false;
    modal.hidden = true;
    wuduCallback = null;
    if (!(opts && opts.silentHistory)) AE.popHistoryStep(1);
    return true;
  };

  function openHelpCenter() {
    if (global.AlEhsanHelp && typeof global.AlEhsanHelp.open === 'function') {
      global.AlEhsanHelp.open();
    } else {
      AE.toast(AE.t('Help Center is loading...', 'مدد کا مرکز کھل رہا ہے...'));
    }
  }

  function openReporter() {
    if (global.AE_REPORTER && typeof global.AE_REPORTER.open === 'function') {
      global.AE_REPORTER.open();
    } else {
      AE.toast(AE.t('Issue Reporter is loading...', 'رپورٹر کھل رہا ہے...'));
    }
  }

  // =========================================================================
  // STRICT LIFO UNIFIED BACK & HARDWARE VOLUME KEY HANDLERS
  // =========================================================================
  function handleBackStep(fromPopState) {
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
    try {
      AE.stopAudio();
    } catch (_) {}
  };

  global.onAppResume = function () {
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
  // CORE VIEW 1: FLAGSHIP SANCTUARY HOME (PLATE 01 & PLATE 13 RIGHT)
  // =========================================================================
  AE.registerView('home', function (container) {
    if (homeRefreshTimer) {
      clearInterval(homeRefreshTimer);
      homeRefreshTimer = null;
    }

    AE.setTopbar({
      title: AE.t('Al-Ehsan', 'الاحسان'),
      productKey: null,
      showSearch: true,
      showLang: true
    });

    function formatPrayerCountdownText(p) {
      var nLbl = AE.isUr() ? p.nextNameUr : p.nextName;
      if (!AE.isUr()) return nLbl + ' in ' + p.countdown;
      var urCd = String(p.countdown || '')
        .replace(/(\d+)h\s*(\d+)m/i, '$1 گھنٹے $2 منٹ')
        .replace(/(\d+)h/i, '$1 گھنٹہ')
        .replace(/(\d+)m/i, '$1 منٹ')
        .trim();
      return nLbl + ' میں ' + urCd;
    }

    var prayer = AE.getNextPrayerSummary();
    var q = AE.state.quran || {};
    var lastSurah = getSurahMeta(q.lastSurah || 67);
    var resumeLabel = AE.isUr() ? (lastSurah.name_ur || lastSurah.name_en) : lastSurah.name_en;
    var khatmPages = Number(q.khatmPagesRead) || 0;
    var hasStartedQuran = khatmPages > 0 || (q.bookmarks && q.bookmarks.length > 0);
    var resumeVerbEn = hasStartedQuran ? 'Resume ' : 'Read ';
    var resumeVerbUr = hasStartedQuran ? 'جاری رکھیں · ' : 'تلاوت · ';

    var mamulatTitleEn = (AE.state.mamulatLabel && AE.state.mamulatLabel.trim()) || "Naqshbandi Ma'mulat";
    var mamulatTitleUr = (AE.state.mamulatLabel && AE.state.mamulatLabel.trim()) || 'نقشبندی معمولات';

    var doneMap = (AE.state.mamulat && AE.state.mamulat.todayDone) || {};
    var mamulatDone = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).length;
    var tasbeehToday = Number((AE.state.zikr && AE.state.zikr.totalToday) || 0);
    var ayahsToday = Number((AE.state.profile && AE.state.profile.ayahsReadToday) || 0);
    var ayahGoal = Math.max(1, Number((AE.state.profile && AE.state.profile.dailyAyahGoal) || 10));

    var rawName = AE.state.profile && typeof AE.state.profile.name === 'string' ? AE.state.profile.name.trim() : '';
    var displayName = (rawName && rawName !== 'Seeker of Ihsan') ? rawName : '';
    var greetingEn = displayName ? ('Assalamu Alaikum, ' + displayName) : 'Assalamu Alaikum';
    var greetingUr = displayName ? ('السلام علیکم، ' + displayName) : 'السلام علیکم ورحمۃ اللہ';

    var tiles = [
      {
        route: 'quran', icon: 'quran',
        en: 'Quran', ur: 'قرآنِ کریم',
        subEn: 'Mushaf, Tafsir & Qaidah', subUr: 'مصحف، تفسیر اور قاعدہ',
        metricEn: khatmPages > 0 ? (khatmPages + '/610p') : '114 Surahs',
        metricUr: khatmPages > 0 ? (khatmPages + '/610 صفحات') : '114 سورتیں'
      },
      {
        route: 'mamulat', icon: 'mamulat',
        en: mamulatTitleEn, ur: mamulatTitleUr,
        subEn: 'Daily Spiritual Path', subUr: 'روزانہ معمولات و مراقبہ',
        metricEn: mamulatDone + '/6 Today',
        metricUr: 'آج ' + mamulatDone + '/6',
        hide: Boolean(AE.state.hideMamulat)
      },
      {
        route: 'zikr', icon: 'zikr',
        en: 'Zikr & Wazaif', ur: 'ذکر و وظائف',
        subEn: 'Tasbeeh, Azkar & Wird', subUr: 'تسبیح، اذکار اور وظائف',
        metricEn: tasbeehToday > 0 ? ('Tasbeeh · ' + tasbeehToday) : 'Tasbeeh',
        metricUr: tasbeehToday > 0 ? ('تسبیح · ' + tasbeehToday) : 'تسبیح'
      },
      {
        route: 'duas', icon: 'duas',
        en: 'Masnoon Duas', ur: 'مسنون دعائیں',
        subEn: 'Authentic Prophetic Duas', subUr: 'مستند مسنون دعائیں',
        metricEn: '160+ Duas',
        metricUr: '160+ دعائیں'
      },
      {
        route: 'salat', icon: 'salat',
        en: 'Salat', ur: 'نماز',
        subEn: 'Timings, Qibla & Qaza', subUr: 'اوقات، قبلہ اور قضا',
        metricEn: 'Timings & Qibla',
        metricUr: 'اوقات و قبلہ'
      },
      {
        route: 'masaail', icon: 'masaail',
        en: 'Masaail', ur: 'مسائل',
        subEn: 'Verified Hanafi Fiqh', subUr: 'مستند حنفی فقہ',
        metricEn: '684+ Masaail',
        metricUr: '684+ مسائل'
      }
    ].filter(function (t) { return !t.hide; });

    var urCls = AE.isUr() ? ' ae-ur' : '';

    var seniorHero = AE.state.seniorMode
      ? '<button type="button" class="ae-btn ae-btn-emerald ae-btn-block" id="ae-senior-resume-btn" style="min-height:66px;margin-bottom:14px;font-size:1rem;">' +
          ICONS.play +
          '<span class="' + urCls.trim() + '">' + AE.esc(AE.t('CONTINUE READING · ' + resumeLabel, 'تلاوت جاری رکھیں · ' + resumeLabel)) + '</span>' +
        '</button>'
      : '';

    var tilesHtml = tiles.map(function (t) {
      return (
        '<button type="button" class="ae-tile" data-route="' + t.route + '" data-pillar="' + t.route + '">' +
          '<span class="ae-tile-icon">' + (ICONS[t.icon] || '') + '</span>' +
          '<span class="ae-tile-title' + urCls + '">' + AE.esc(AE.t(t.en, t.ur)) + '</span>' +
          '<span class="ae-tile-sub' + urCls + '">' + AE.esc(AE.t(t.subEn, t.subUr)) + '</span>' +
          '<span class="ae-tile-metric' + urCls + '">' + AE.esc(AE.t(t.metricEn, t.metricUr)) + '</span>' +
        '</button>'
      );
    }).join('');

    var mamPct = Math.min(100, Math.round((mamulatDone / 6) * 100));
    var tasPct = Math.min(100, Math.round((tasbeehToday / 100) * 100));
    var goalPct = Math.min(100, Math.round((ayahsToday / ayahGoal) * 100));

    var nowDay = Math.floor(Date.now() / 86400000);
    var whisper = DAILY_WHISPERS[nowDay % DAILY_WHISPERS.length] || DAILY_WHISPERS[0];

    container.innerHTML =
      '<section class="ae-home-bento">' +
        '<div class="ae-home-main">' +
          '<div class="ae-home-greeting">' +
            '<div style="min-width:0;flex:1 1 auto;">' +
              '<h1 class="ae-home-greeting-text' + urCls + '">' + AE.esc(AE.t(greetingEn, greetingUr)) + '</h1>' +
            '</div>' +
            '<span class="ae-home-greeting-callig" lang="ar" dir="rtl" aria-hidden="true">الْإِحْسَانُ</span>' +
          '</div>' +

          seniorHero +
          '<div id="ae-home-grid" class="ae-tile-grid">' + tilesHtml + '</div>' +

          '<div class="ae-sanctuary-progress" aria-label="' + AE.esc(AE.t("Today's Sanctuary Progress", 'آج کی روحانی پیش رفت')) + '">' +
            '<button type="button" class="ae-prog-pill" id="ae-prog-mamulat">' +
              '<div class="ae-prog-top">' +
                '<span class="ae-prog-label' + urCls + '">' + AE.esc(AE.t("Ma'mulat", 'معمولات')) + '</span>' +
                '<span class="ae-prog-val">' + mamulatDone + '/6</span>' +
              '</div>' +
              '<div class="ae-progress-track"><div class="ae-progress-fill" style="width:' + mamPct + '%;"></div></div>' +
            '</button>' +
            '<button type="button" class="ae-prog-pill" id="ae-prog-tasbeeh">' +
              '<div class="ae-prog-top">' +
                '<span class="ae-prog-label' + urCls + '">' + AE.esc(AE.t('Tasbeeh', 'تسبیح')) + '</span>' +
                '<span class="ae-prog-val">' + tasbeehToday + '</span>' +
              '</div>' +
              '<div class="ae-progress-track"><div class="ae-progress-fill" style="width:' + tasPct + '%;"></div></div>' +
            '</button>' +
            '<button type="button" class="ae-prog-pill" id="ae-prog-goal">' +
              '<div class="ae-prog-top">' +
                '<span class="ae-prog-label' + urCls + '">' + AE.esc(AE.t('Ayah Goal', 'تلاوت ہدف')) + '</span>' +
                '<span class="ae-prog-val">' + ayahsToday + '/' + ayahGoal + '</span>' +
              '</div>' +
              '<div class="ae-progress-track"><div class="ae-progress-fill" style="width:' + goalPct + '%;"></div></div>' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="ae-home-side">' +
          '<div class="ae-context-strip">' +
            '<div class="ae-context-info" style="flex:1 1 0;min-width:0;overflow:hidden;">' +
              '<div class="ae-ctx-top-meta">' +
                '<button type="button" class="ae-ctx-city-pill' + urCls + '" id="ae-ctx-city-btn" aria-label="' + AE.esc(AE.t('Change city: ' + (AE.state.cityName || 'Melbourne'), 'شہر تبدیل کریں: ' + (AE.state.cityName || 'Melbourne'))) + '">' +
                  '<span aria-hidden="true">◉</span>' +
                  '<span>' + AE.esc(AE.state.cityName || 'Melbourne') + '</span>' +
                '</button>' +
              '</div>' +
              '<button type="button" id="ae-ctx-prayer-btn" style="text-align:start;display:flex;flex-direction:column;justify-content:center;gap:1px;min-width:0;min-height:44px;max-width:100%;">' +
                '<span class="ae-context-prayer' + urCls + '" id="ae-ctx-next-txt">' +
                  AE.esc(formatPrayerCountdownText(prayer)) +
                '</span>' +
                '<span class="ae-context-hijri' + urCls + '">' +
                  AE.esc(prayer.timeStr) + ' · ' + AE.esc(prayer.hijriStr) +
                '</span>' +
              '</button>' +
            '</div>' +
            '<button type="button" class="ae-context-resume' + urCls + '" id="ae-ctx-resume-btn" style="flex-shrink:0;white-space:nowrap;">' +
              ICONS.play +
              '<span>' + AE.esc(AE.t(resumeVerbEn + resumeLabel, resumeVerbUr + resumeLabel)) + '</span>' +
            '</button>' +
          '</div>' +

          '<article class="ae-daily-whisper" aria-label="' + AE.esc(AE.t('Daily Inspiration', 'آج کی آیت و دعا')) + '">' +
            '<div class="ae-daily-head">' +
              '<span class="ae-daily-kicker' + urCls + '">' + AE.esc(AE.t(whisper.kickerEn, whisper.kickerUr)) + '</span>' +
              '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t('Daily Reflection', 'روزانہ غور و فکر')) + '</span>' +
            '</div>' +
            '<div class="ae-daily-ar ae-ar" lang="ar" dir="rtl">' + AE.esc(whisper.ar) + '</div>' +
            '<p class="ae-daily-tr' + urCls + '">' + AE.esc(AE.t(whisper.en, whisper.ur)) + '</p>' +
            '<div class="ae-daily-actions">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-daily-open-btn">' + AE.esc(AE.t('Read in Context', 'سیاق میں پڑھیں')) + '</button>' +
              '<button type="button" class="ae-btn ae-btn-ghost ae-btn-sm" id="ae-daily-copy-btn">' + ICONS.copy + '<span>' + AE.esc(AE.t('Copy', 'کاپی')) + '</span></button>' +
            '</div>' +
          '</article>' +
        '</div>' +

        '<footer class="ae-footer-credo">' +
          '<div style="margin-bottom:6px;">' + AE.esc(AE.t('Offline · No Ads · Private', 'آف لائن · بغیر اشتہارات · محفوظ')) + '</div>' +
          '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="ae-btn ae-btn-ghost ae-btn-sm" data-ae-open-help="1" id="ae-home-help-btn">' +
              AE.esc(AE.t('Help & Guide', 'مدد اور گائیڈ')) +
            '</button>' +
          '</div>' +
        '</footer>' +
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

    var cityBtn = document.getElementById('ae-ctx-city-btn');
    if (cityBtn) cityBtn.addEventListener('click', function () { AE.openCitySchoolSheet(function () { AE.rerender(); }); });
    var prayerBtn = document.getElementById('ae-ctx-prayer-btn');
    if (prayerBtn) prayerBtn.addEventListener('click', function () { AE.navigate('salat-timings'); });
    var resBtn = document.getElementById('ae-ctx-resume-btn');
    if (resBtn) resBtn.addEventListener('click', goResume);
    var senBtn = document.getElementById('ae-senior-resume-btn');
    if (senBtn) senBtn.addEventListener('click', goResume);

    var pMam = document.getElementById('ae-prog-mamulat');
    if (pMam) pMam.addEventListener('click', function () { AE.navigate('mamulat'); });
    var pTas = document.getElementById('ae-prog-tasbeeh');
    if (pTas) pTas.addEventListener('click', function () { AE.navigate('zikr-tasbeeh'); });
    var pGoal = document.getElementById('ae-prog-goal');
    if (pGoal) pGoal.addEventListener('click', function () { AE.navigate('profile'); });

    var dOpen = document.getElementById('ae-daily-open-btn');
    if (dOpen) dOpen.addEventListener('click', function () { AE.navigate(whisper.route, whisper.params); });
    var dCopy = document.getElementById('ae-daily-copy-btn');
    if (dCopy) {
      dCopy.addEventListener('click', function () {
        AE.copyText(whisper.ar + '\n' + AE.t(whisper.en, whisper.ur), AE.t('Daily Reflection', 'آج کی آیت'));
      });
    }

    container.querySelectorAll('.ae-tile[data-route]').forEach(function (tile) {
      tile.addEventListener('click', function () {
        AE.navigate(tile.getAttribute('data-route'));
      });
    });

    homeRefreshTimer = setInterval(function () {
      var nextEl = document.getElementById('ae-ctx-next-txt');
      if (!nextEl) return;
      var p = AE.getNextPrayerSummary();
      nextEl.textContent = formatPrayerCountdownText(p);
    }, 30000);

    return function () {
      if (homeRefreshTimer) {
        clearInterval(homeRefreshTimer);
        homeRefreshTimer = null;
      }
    };
  });

  // =========================================================================
  // CORE VIEW 2: UNIVERSAL OFFLINE SEARCH (PLATE 03 CENTER)
  // =========================================================================
  function normalizeSearchKey(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[\u2018\u2019'`\-_.,:;()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizePhonetic(str) {
    return normalizeSearchKey(str)
      .replace(/\s+/g, '')
      .replace(/aa/g, 'a')
      .replace(/ee/g, 'i')
      .replace(/oo/g, 'u')
      .replace(/ah$/g, 'a');
  }

  function stripArabicDiacritics(str) {
    return String(str || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\uE000-\uF8FF]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ی/g, 'ي')
      .replace(/ک/g, 'ك')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripEmDash(str) {
    return String(str || '').replace(/\u2014/g, ' - ');
  }

  function extractVerseFields(v) {
    var ar = String((v && (v.arabic || v.ar)) || '').replace(/[\uE000-\uF8FF]/g, '').trim();
    var en = stripEmDash((v && (v.trans_en || v.en)) || '').trim();
    var ur = stripEmDash((v && (v.trans_ur || v.ur)) || '').trim();
    var tr = stripEmDash((v && v.tr) || '');
    if (!tr && v && Array.isArray(v.words) && v.words.length) {
      var trParts = [];
      for (var wi = 0; wi < v.words.length; wi++) {
        if (v.words[wi] && v.words[wi].tr) trParts.push(v.words[wi].tr);
      }
      tr = stripEmDash(trParts.join(' '));
    }
    return { ar: ar, en: en, ur: ur, tr: tr };
  }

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
    { slug: 'khatm-khwajagan', group: 'zikr', badge: "Ma'mulat · Khatm", badgeUr: 'معمولات · ختم', title: "Khatm-e-Jami' Khwajagan", titleUr: 'ختمِ جمیع خواجگان', sub: 'Naqshbandi Mujaddidi collective Khatm litany', subUr: 'سلسلہ نقشبندیہ مجددیہ کا بابرکت ختمِ خواجگان', kw: 'khatm khwajagan khawajgan naqshbandi mujaddidi jami mamulat', route: 'mamulat-tasbiyat', params: { tab: 'khatm-khwajagan' } },
    { slug: 'khatmat-sharifah', group: 'zikr', badge: "Ma'mulat · Khatm", badgeUr: 'معمولات · ختمات', title: 'Khatmat-e-Sharifah', titleUr: 'ختماتِ شریفہ', sub: 'Blessed Khatmat & spiritual gatherings', subUr: 'بابرکت ختماتِ شریفہ اور مجالسِ ذکر', kw: 'khatmat sharifah khatam naqshbandi wazifa mamulat', route: 'mamulat-tasbiyat', params: { tab: 'khatmat-sharifah' } },
    { slug: 'shajrah-tayyibah', group: 'zikr', badge: "Ma'mulat · Rabt", badgeUr: 'معمولات · ربط', title: 'Shajrah Tayyibah', titleUr: 'شجرہ طیبہ', sub: 'Blessed spiritual lineage & silsilah chain', subUr: 'مبارک سلسلہ نسب اور روحانی شجرہ طیبہ', kw: 'shajrah shajara tayyibah silsilah lineage naqshbandi rabt', route: 'mamulat-rabt', params: { slug: 'shajrah-tayyibah' } },
    { slug: 'morning-evening-masnoon-duas', group: 'zikr', badge: 'Morning & Evening', badgeUr: 'صبح و شام', title: 'Morning & Evening Masnoon Azkar', titleUr: 'صبح و شام کے مسنون اذکار', sub: 'Authentic subah wa sham daily remembrance', subUr: 'صبح و شام کے مستند مسنون اذکار', kw: 'morning evening subah sham masnoon azkar adhkar', route: 'zikr-morning', params: { slug: 'morning-evening-masnoon-duas' } },
    { slug: 'masnoon-daily-duas', group: 'duas', badge: 'Daily Routines', badgeUr: 'روزمرہ دعائیں', title: 'Masnoon Daily Duas', titleUr: 'روزمرہ کی مسنون دعائیں', sub: 'Waking, eating, entering home, sleeping & daily sunnahs', subUr: 'جاگنے، کھانے، گھر میں داخل ہونے اور سونے کی دعائیں', kw: 'masnoon daily duas routine eating waking sleeping home', route: 'duas-cat', params: { cat: 'daily' } },
    { slug: 'wudu-adhan-and-masjid-duas', group: 'duas', badge: 'Worship & Masjid', badgeUr: 'عبادت و مسجد', title: 'Wudu, Adhan & Masjid Duas', titleUr: 'وضو، اذان اور مسجد کی دعائیں', sub: 'Supplications for ablution, adhan & entering masjid', subUr: 'وضو، اذان اور مسجد میں داخل ہونے کی دعائیں', kw: 'wudu wudhu adhan azan masjid mosque duas ablution', route: 'duas-cat', params: { cat: 'worship' } },
    { slug: 'complete-salah-namaz-duas', group: 'duas', badge: 'Worship & Masjid', badgeUr: 'عبادت و نماز', title: 'Complete Salah & Namaz Duas', titleUr: 'نماز کی مکمل دعائیں', sub: 'Sana, ruku, sujood, tashahhud, qunoot & post-salah duas', subUr: 'ثناء، رکوع، سجود، تشہد، قنوت اور نماز کے بعد کی دعائیں', kw: 'complete salah namaz prayer sana tashahhud qunoot dua', route: 'duas-cat', params: { cat: 'worship' } },
    { slug: 'hisn-and-protection-duas', group: 'duas', badge: 'Protection & Distress', badgeUr: 'حفاظت و پریشانی', title: 'Hisn & Protection Duas', titleUr: 'حصن اور حفاظت کی دعائیں', sub: 'Fortress of the believer against harm, anxiety & fear', subUr: 'خوف، پریشانی اور ہر آفت سے حفاظت کا قلعہ', kw: 'hisn hisnul muslim protection refuge fortress distress anxiety', route: 'duas-cat', params: { cat: 'protection' } },
    { slug: 'salat-ul-hajat-and-isme-azam', group: 'duas', badge: 'Protection & Distress', badgeUr: 'حاجت و اسمِ اعظم', title: 'Salat-ul-Hajat & Ism-e-Azam', titleUr: 'صلاۃ الحاجت اور اسمِ اعظم', sub: 'Prayer of need and the Greatest Name supplications', subUr: 'نمازِ حاجت اور اسمِ اعظم کی مستند دعائیں', kw: 'salat ul hajat hajah need isme azam ism e azam dua', route: 'duas-cat', params: { cat: 'protection', slug: 'salat-ul-hajat-and-isme-azam' } },
    { slug: 'hajj-guide', group: 'duas', badge: 'Worship · Pilgrimage', badgeUr: 'حج و مناسک', title: 'Hajj Guide & Manasik', titleUr: 'حج گائیڈ اور مناسک', sub: 'Step-by-step Hanafi Hajj rituals, Talbiyah & Arafah duas', subUr: 'حنفی مناسکِ حج، تلبیہ اور عرفات کی دعائیں', kw: 'hajj guide manasik ihram mina arafah muzdalifah tawaf talbiyah makkah', route: 'duas-cat', params: { cat: 'worship' } },
    { slug: 'umrah-guide', group: 'duas', badge: 'Worship · Pilgrimage', badgeUr: 'عمرہ و تلبیہ', title: 'Umrah Guide & Talbiyah', titleUr: 'عمرہ گائیڈ اور تلبیہ', sub: 'Complete Umrah steps: Ihram, Tawaf, Sa\'i & Halq', subUr: 'احرام، طواف، سعی اور حلق کے مکمل مراحل', kw: 'umrah umra guide ihram tawaf sai safa marwa talbiyah makkah', route: 'duas-cat', params: { cat: 'worship' } },
    { slug: 'namaz-e-janazah-and-funeral', group: 'duas', badge: 'Social & Milestones', badgeUr: 'جنازہ و تدفین', title: 'Namaz-e-Janazah & Funeral Duas', titleUr: 'نمازِ جنازہ اور تدفین کی دعائیں', sub: 'Complete Hanafi funeral prayer method & grave supplications', subUr: 'نمازِ جنازہ کا مکمل حنفی طریقہ اور قبرستان کی دعائیں', kw: 'namaz e janazah janaza funeral burial grave dua condolence', route: 'duas-cat', params: { cat: 'social' } },
    { slug: 'six-kalimas-and-iman', group: 'duas', badge: 'Misc. Duas · Iman', badgeUr: 'ایمان و کلمے', title: 'Six Kalimas & Iman', titleUr: 'چھ کلمے اور ایمان', sub: 'All 6 Kalimas, Iman-e-Mujmal & Iman-e-Mufassal with translations', subUr: 'چھ کلمے، ایمانِ مجمل اور ایمانِ مفصل مع ترجمہ', kw: 'six 6 kalimas kalima tayyibah shahadat tamjeed tawheed istighfar radde kufr iman', route: 'duas-cat', params: { cat: 'misc' } },
    { slug: 'salat-ul-tasbih', group: 'zikr', badge: 'Nafl Salah', badgeUr: 'نفل نماز', title: 'Salat-ul-Tasbih Guide', titleUr: 'صلاۃ التسبیح کا طریقہ', sub: 'Complete 4-rakah method & 300-tasbih sequence', subUr: 'چار رکعت اور 300 تسبیحات کا مکمل طریقہ', kw: 'salat ul tasbih tasbeeh nafl prayer 300', route: 'zikr-misc', params: { tab: 'litanies', slug: 'salat-ul-tasbih' } },
    { slug: 'jumuah-friday-sunnahs-and-virtues', group: 'zikr', badge: 'Jumuah · Sunnah', badgeUr: 'جمعہ · سنتیں', title: "Jumu'ah Friday Sunnahs & Virtues", titleUr: 'جمعہ کی سنتیں اور فضائل', sub: 'Surah Al-Kahf, Ghusl, Durood & Friday etiquette', subUr: 'سورۃ الکہف، غسل، درود شریف اور جمعہ کے آداب', kw: 'jumuah jumma friday sunnahs virtues kahf ghusl durood', route: 'zikr-misc', params: { tab: 'litanies', slug: 'jumuah-friday-sunnahs-and-virtues' } },
    { slug: 'ramadan-fasting-and-laylatul-qadr', group: 'masaail', badge: 'Fasting & Ramadan', badgeUr: 'رمضان اور روزے', title: 'Ramadan Fasting & Laylatul Qadr', titleUr: 'رمضان، روزے اور شبِ قدر', sub: 'Suhoor, Iftar, Taraweeh, Itikaf & Laylatul Qadr duas', subUr: 'سحری، افطار، تراویح، اعتکاف اور شبِ قدر کے مسائل و دعائیں', kw: 'ramadan ramazan fasting roza sawm laylatul qadr shab e qadr taraweeh itikaf suhoor iftar', route: 'masaail-cat', params: { cat: 'fasting' } }
  ];

  function verseMatchesQuery(fields, qRaw, qLow, qNorm, qArClean) {
    if (fields.en && fields.en.toLowerCase().indexOf(qLow) !== -1) return true;
    if (fields.ur && (fields.ur.toLowerCase().indexOf(qLow) !== -1 || fields.ur.indexOf(qRaw) !== -1)) return true;
    if (fields.tr) {
      if (fields.tr.toLowerCase().indexOf(qLow) !== -1) return true;
      if (qNorm.length >= 2 && normalizeSearchKey(fields.tr).indexOf(qNorm) !== -1) return true;
    }
    if (fields.ar) {
      if (fields.ar.indexOf(qRaw) !== -1) return true;
      if (qArClean.length >= 2 && stripArabicDiacritics(fields.ar).indexOf(qArClean) !== -1) return true;
    }
    return false;
  }

  function runUniversalSearch(rawQuery, filter) {
    var q = String(rawQuery || '').trim();
    var qLow = q.toLowerCase();
    var qNorm = normalizeSearchKey(q);
    var qPhon = normalizePhonetic(q);
    var qArClean = stripArabicDiacritics(q);
    var out = { quran: [], duas: [], masaail: [], zikr: [] };
    if (!q) return out;

    // 0. Curated Verified Topic Litanies (all 28 bundled offline topics)
    for (var ti = 0; ti < CURATED_TOPICS.length; ti++) {
      var tp = CURATED_TOPICS[ti];
      if (filter !== 'all' && filter !== tp.group) continue;
      var tHay = (tp.title + ' ' + tp.titleUr + ' ' + tp.sub + ' ' + tp.kw + ' ' + tp.slug.replace(/-/g, ' ')).toLowerCase();
      var tNorm = normalizeSearchKey(tp.title + ' ' + tp.kw + ' ' + tp.slug);
      var tPhon = normalizePhonetic(tp.title + ' ' + tp.kw);
      var tHit =
        tHay.indexOf(qLow) !== -1 ||
        tp.titleUr.indexOf(q) !== -1 ||
        (qNorm.length >= 2 && tNorm.indexOf(qNorm) !== -1) ||
        (qPhon.length >= 3 && tPhon.indexOf(qPhon) !== -1);
      if (tHit) {
        out[tp.group].push({
          badge: stripEmDash(AE.t(tp.badge, tp.badgeUr)),
          title: stripEmDash(tp.title),
          titleUr: stripEmDash(tp.titleUr),
          sub: stripEmDash(AE.t(tp.sub, tp.subUr)),
          route: tp.route,
          params: tp.params
        });
      }
    }

    // 1. Quran: Direct Ayah jump, Aliases, 114 Surah names, Instant 6,236-Ayah Index, Loaded Surahs
    if (filter === 'all' || filter === 'quran') {
      var refMatch = q.match(/^(\d{1,3})\s*[:\s\-\/]\s*(\d{1,3})$/);
      if (refMatch) {
        var sNum = parseInt(refMatch[1], 10);
        var aNum = parseInt(refMatch[2], 10);
        if (sNum >= 1 && sNum <= 114) {
          var sm = getSurahMeta(sNum);
          var clampedAyah = Math.max(1, Math.min(aNum, sm.verses || aNum));
          out.quran.push({
            badge: sNum + ':' + clampedAyah,
            title: 'Surah ' + sm.name_en + ' · Ayah ' + clampedAyah,
            titleUr: 'سورۃ ' + (sm.name_ur || sm.name_en) + ' · آیت ' + clampedAyah,
            sub: AE.t(sm.translation_en || '', sm.translation_ur || sm.name_ur || ''),
            ar: sm.name_ar || '',
            route: 'quran-reader',
            params: { surah: sNum, ayah: clampedAyah }
          });
        }
      }

      if (qNorm.length >= 2) {
        var aliasKeys = Object.keys(SURAH_ALIASES);
        for (var ak = 0; ak < aliasKeys.length; ak++) {
          var akNorm = normalizeSearchKey(aliasKeys[ak]);
          var akPhon = normalizePhonetic(aliasKeys[ak]);
          var aliasHit =
            akNorm.indexOf(qNorm) !== -1 ||
            qNorm.indexOf(akNorm) !== -1 ||
            (qPhon.length >= 3 && (akPhon.indexOf(qPhon) !== -1 || qPhon.indexOf(akPhon) !== -1));
          if (aliasHit) {
            var al = SURAH_ALIASES[aliasKeys[ak]];
            var dupAlias = out.quran.some(function (x) { return x.params.surah === al.surah && x.params.ayah === al.ayah; });
            if (!dupAlias) {
              out.quran.push({
                badge: al.surah + ':' + al.ayah,
                title: al.label,
                titleUr: al.labelUr || al.label,
                sub: AE.t('Direct Qur\'an Jump', 'قرآنِ کریم کی براہِ راست آیت'),
                route: 'quran-reader',
                params: { surah: al.surah, ayah: al.ayah }
              });
            }
          }
        }
      }

      var surahs = (global.QURAN_META && Array.isArray(global.QURAN_META.surahs)) ? global.QURAN_META.surahs : [];
      for (var i = 0; i < surahs.length && out.quran.length < 25; i++) {
        var s = surahs[i];
        var hay = (s.id + ' ' + s.name_en + ' ' + s.name_ar + ' ' + (s.name_ur || '') + ' ' + (s.translation_en || '')).toLowerCase();
        var sNorm = normalizeSearchKey(s.name_en + ' ' + (s.translation_en || ''));
        var sPhon = normalizePhonetic(s.name_en);
        var sArClean = stripArabicDiacritics((s.name_ar || '') + ' ' + (s.name_ur || ''));
        var surahHit =
          hay.indexOf(qLow) !== -1 ||
          (qNorm.length >= 2 && sNorm.indexOf(qNorm) !== -1) ||
          (qPhon.length >= 3 && (sPhon.indexOf(qPhon) !== -1 || qPhon.indexOf(sPhon) !== -1)) ||
          (s.name_ar && s.name_ar.indexOf(q) !== -1) ||
          (s.name_ur && s.name_ur.indexOf(q) !== -1) ||
          (qArClean.length >= 2 && sArClean.indexOf(qArClean) !== -1);
        if (surahHit) {
          var exists = out.quran.some(function (x) { return x.params.surah === s.id && x.params.ayah === 1; });
          if (!exists) {
            out.quran.push({
              badge: '#' + s.id,
              title: s.name_en + ' (' + s.translation_en + ')',
              titleUr: (s.name_ur || s.name_en) + ' (' + s.verses + ' آیات)',
              sub: AE.t(s.revelation + ' · ' + s.verses + ' Ayahs', (s.revelation === 'Meccan' ? 'مکی' : 'مدنی') + ' · ' + s.verses + ' آیات'),
              ar: s.name_ar,
              route: 'quran-reader',
              params: { surah: s.id, ayah: 1 }
            });
          }
        }
      }

      // Instant 6,236-Ayah Search via lazy-loaded AYAH_SEARCH_INDEX
      if (Array.isArray(global.AYAH_SEARCH_INDEX) && global.AYAH_SEARCH_INDEX.length && q.length >= 2) {
        var idxArr = global.AYAH_SEARCH_INDEX;
        for (var xi = 0; xi < idxArr.length && out.quran.length < 40; xi++) {
          var rec = idxArr[xi];
          var enTxt = rec.en || '';
          var urTxt = rec.ur || '';
          var arcTxt = rec.arc || '';
          var arTxt = rec.ar || '';
          var hitIdx =
            (enTxt && enTxt.toLowerCase().indexOf(qLow) !== -1) ||
            (urTxt && (urTxt.indexOf(q) !== -1 || urTxt.toLowerCase().indexOf(qLow) !== -1)) ||
            (qArClean.length >= 2 && arcTxt && arcTxt.indexOf(qArClean) !== -1) ||
            (arTxt && arTxt.indexOf(q) !== -1);
          if (hitIdx) {
            var dupIdx = out.quran.some(function (x) { return x.params.surah === rec.s && x.params.ayah === rec.a; });
            if (!dupIdx) {
              var rMeta = getSurahMeta(rec.s);
              var cleanAr = String(arTxt).replace(/[\uE000-\uF8FF]/g, '').trim();
              out.quran.push({
                badge: rec.s + ':' + rec.a,
                title: (rMeta.name_en || rec.sn || ('Surah ' + rec.s)) + ' · Ayah ' + rec.a,
                titleUr: (rMeta.name_ur || rMeta.name_en) + ' · آیت ' + rec.a,
                sub: stripEmDash(AE.isUr() ? (urTxt || enTxt) : (enTxt || urTxt)).slice(0, 125),
                ar: cleanAr.slice(0, 72),
                route: 'quran-reader',
                params: { surah: rec.s, ayah: rec.a }
              });
            }
          }
        }
      } else if (global.SURAH_DATA && q.length >= 3) {
        var loadedIds = Object.keys(global.SURAH_DATA);
        for (var li = 0; li < loadedIds.length && out.quran.length < 35; li++) {
          var sd = global.SURAH_DATA[loadedIds[li]];
          if (!sd || !Array.isArray(sd.verses)) continue;
          for (var vi = 0; vi < sd.verses.length && out.quran.length < 35; vi++) {
            var v = sd.verses[vi];
            var vf = extractVerseFields(v);
            if (verseMatchesQuery(vf, q, qLow, qNorm, qArClean)) {
              var dupVerse = out.quran.some(function (x) { return x.params.surah === sd.id && x.params.ayah === v.ayah; });
              if (!dupVerse) {
                out.quran.push({
                  badge: sd.id + ':' + v.ayah,
                  title: (sd.name_en || ('Surah ' + sd.id)) + ' · Ayah ' + v.ayah,
                  titleUr: (sd.name_ur || sd.name_en) + ' · آیت ' + v.ayah,
                  sub: (AE.isUr() ? (vf.ur || vf.en) : (vf.en || vf.ur)).slice(0, 120),
                  ar: vf.ar.slice(0, 72),
                  route: 'quran-reader',
                  params: { surah: sd.id, ayah: v.ayah }
                });
              }
            }
          }
        }
      }
    }

    // 2. Duas (Curated Need-Based Duas + 87 TALEEM_DUAS)
    if (filter === 'all' || filter === 'duas') {
      var needDuas = [
        {
          id: 'cur_karimah', cat: 'protection',
          kw: 'anxiety distress relief hardship worry stress fear grief sorrow karimah yunus peace calm پریشانی غم مشکل',
          badge: 'Protection & Distress', badgeUr: 'حفاظت و پریشانی',
          title: 'Ayat-e-Karimah (Dua for Anxiety, Distress & Relief)',
          titleUr: 'آیتِ کریمہ (پریشانی، غم اور مشکل سے نجات کی دعا)',
          sub: 'Al-Anbiya 21:87 · Sahih Tirmidhi', subUr: 'سورۃ الانبیاء 21:87 · جامع ترمذی',
          ar: 'لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ سُبْحَانَكَ إِنِّيْ كُنْتُ مِنَ الظَّالِمِيْنَ'
        },
        {
          id: 'cur_sayyid', cat: 'protection',
          kw: 'forgiveness istighfar repentance mercy peace calm morning evening protection استغفار معافی',
          badge: 'Protection & Distress', badgeUr: 'حفاظت و استغفار',
          title: 'Sayyid-ul-Istighfar (Master Supplication for Forgiveness)',
          titleUr: 'سید الاستغفار',
          sub: 'Sahih al-Bukhari 6306', subUr: 'صحیح بخاری 6306',
          ar: 'اَللّٰهُمَّ أَنْتَ رَبِّيْ لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ خَلَقْتَنِيْ'
        },
        {
          id: 'cur_travel', cat: 'travel',
          kw: 'travel journey vehicle car flight safar trip returning سفر سواری',
          badge: 'Travel & Movement', badgeUr: 'سفر و آمدورفت',
          title: 'Dua for Starting a Journey & Boarding',
          titleUr: 'سفر اور سواری کی مسنون دعا',
          sub: 'Sahih Muslim 1342', subUr: 'صحیح مسلم 1342',
          ar: 'سُبْحٰنَ الَّذِيْ سَخَّرَ لَنَا هٰذَا وَمَا كُنَّا لَهٗ مُقْرِنِيْنَ'
        },
        {
          id: 'cur_sleep', cat: 'daily',
          kw: 'sleep night bedtime waking peace rest insomnia سونا جاگنا',
          badge: 'Daily Routines', badgeUr: 'روزمرہ دعائیں',
          title: 'Dua Before Sleeping & Waking Up',
          titleUr: 'سونے اور جاگنے کی مسنون دعا',
          sub: 'Sahih al-Bukhari 6324', subUr: 'صحیح بخاری 6324',
          ar: 'بِاسْمِكَ اللّٰهُمَّ أَمُوْتُ وَأَحْيَا'
        },
        {
          id: 'cur_shifa', cat: 'social',
          kw: 'healing sick shifa illness health cure pain fever شفا بیماری عیادت',
          badge: 'Social & Milestones', badgeUr: 'معاشرتی دعائیں',
          title: 'Dua for Healing & Visiting the Sick',
          titleUr: 'شفاء اور عیادتِ مریض کی دعا',
          sub: 'Sahih al-Bukhari 5675', subUr: 'صحیح بخاری 5675',
          ar: 'أَذْهِبِ الْبَأْسَ رَبَّ النَّاسِ وَاشْفِ أَنْتَ الشَّافِيْ'
        },
        {
          id: 'cur_hidayat', cat: 'misc',
          kw: 'guidance hidayat peace tawfiq light wisdom ہدایت توفیق',
          badge: 'Misc. Duas', badgeUr: 'متفرق دعائیں',
          title: 'Dua for Guidance & Righteousness (Hidayat)',
          titleUr: 'ہدایت اور توفیقِ خیر کی دعا',
          sub: 'Masnoon & Ma\'thur Duas', subUr: 'مسنون و ماثور دعائیں',
          ar: 'اَللّٰهُمَّ اهْدِنَا وَاهْدِ بِنَا وَاجْعَلْنَا سَبَبًا لِمَنِ اهْتَدٰى'
        }
      ];
      for (var ni = 0; ni < needDuas.length; ni++) {
        var nd = needDuas[ni];
        var nHay = (nd.kw + ' ' + nd.title + ' ' + nd.titleUr + ' ' + nd.sub).toLowerCase();
        if (nHay.indexOf(qLow) !== -1 || nd.titleUr.indexOf(q) !== -1 || nd.ar.indexOf(q) !== -1) {
          out.duas.push({
            badge: AE.t(nd.badge, nd.badgeUr),
            title: nd.title,
            titleUr: nd.titleUr,
            sub: AE.t(nd.sub, nd.subUr),
            ar: nd.ar,
            route: 'duas-cat',
            params: { cat: nd.cat, duaId: nd.id, q: q }
          });
        }
      }

      var duas = Array.isArray(global.TALEEM_DUAS) ? global.TALEEM_DUAS : [];
      for (var di = 0; di < duas.length && out.duas.length < 25; di++) {
        var d = duas[di];
        var dHay = ((d.titleEn || '') + ' ' + (d.titleUr || '') + ' ' + (d.enTr || '') + ' ' + (d.urTr || '') + ' ' + (d.ar || '') + ' ' + (d.catEn || '') + ' ' + (d.catUr || '')).toLowerCase();
        if (dHay.indexOf(qLow) !== -1 || (d.ar && d.ar.indexOf(q) !== -1) || (d.titleUr && d.titleUr.indexOf(q) !== -1)) {
          out.duas.push({
            badge: stripEmDash(AE.t(d.catEn || 'Dua', d.catUr || 'دعا')),
            title: stripEmDash(d.titleEn || d.titleUr),
            titleUr: stripEmDash(d.titleUr || d.titleEn),
            sub: stripEmDash(AE.isUr() ? (d.urTr || d.enTr || '') : (d.enTr || d.urTr || '')).slice(0, 120),
            ar: (d.ar || '').slice(0, 72),
            route: 'duas-cat',
            params: { cat: d.catId || 'daily', duaId: d.id, q: q }
          });
        }
      }
    }

    // 3. Zikr (MASNOON_AZKAR + ASMA_UL_HUSNA_99)
    if (filter === 'all' || filter === 'zikr') {
      var azBadgeUr = { morning: 'صبح کے اذکار', evening: 'شام کے اذکار', salah: 'نماز کے اذکار', jumuah: 'جمعہ کے اذکار', sleep: 'سونے کے اذکار' };
      var az = global.MASNOON_AZKAR || {};
      var azKeys = Object.keys(az);
      for (var zi = 0; zi < azKeys.length && out.zikr.length < 20; zi++) {
        var catKey = azKeys[zi];
        var arr = Array.isArray(az[catKey]) ? az[catKey] : [];
        for (var ai = 0; ai < arr.length && out.zikr.length < 20; ai++) {
          var item = arr[ai];
          var aHay = ((item.title_en || '') + ' ' + (item.title_ur || '') + ' ' + (item.en || item.translation_en || '') + ' ' + (item.ur || item.translation_ur || '') + ' ' + (item.arabic || '') + ' ' + (item.ref || '')).toLowerCase();
          if (aHay.indexOf(qLow) !== -1 || (item.arabic && item.arabic.indexOf(q) !== -1)) {
            var zRoute = (catKey === 'morning' || catKey === 'salah' || catKey === 'jumuah')
              ? 'zikr-morning'
              : (catKey === 'evening' ? 'zikr-evening' : 'zikr-misc');
            out.zikr.push({
              badge: stripEmDash(AE.t(catKey.toUpperCase(), azBadgeUr[catKey] || 'اذکار')),
              title: stripEmDash(item.title_en || item.title_ur || catKey),
              titleUr: stripEmDash(item.title_ur || item.title_en || catKey),
              sub: stripEmDash(item.ref || ''),
              ar: (item.arabic || '').slice(0, 72),
              route: zRoute,
              params: { cat: catKey, id: item.id }
            });
          }
        }
      }

      var asma = Array.isArray(global.ASMA_UL_HUSNA_99) ? global.ASMA_UL_HUSNA_99 : [];
      for (var si = 0; si < asma.length && out.zikr.length < 28; si++) {
        var row = asma[si];
        var asHay = (row[0] + ' ' + (row[1] || '') + ' ' + (row[2] || '') + ' ' + (row[3] || '') + ' ' + (row[4] || '')).toLowerCase();
        if (asHay.indexOf(qLow) !== -1 || (row[1] && row[1].indexOf(q) !== -1)) {
          out.zikr.push({
            badge: AE.t('Asma #' + row[0], 'اسم #' + row[0]),
            title: stripEmDash(row[2] + ' - ' + row[3]),
            titleUr: stripEmDash(row[2] + ' - ' + row[4]),
            sub: stripEmDash(row[5] ? (AE.t('Ref: ', 'حوالہ: ') + row[5]) : AE.t('99 Names of Allah', 'اسماء الحسنیٰ')),
            ar: row[1],
            route: 'zikr-misc',
            params: { tab: 'names', num: row[0] }
          });
        }
      }
    }

    // 4. Masaail (684 TALEEM_CURRICULUM Q&As + 51 AE_SUNNAHS_51 + AE_EXTRA_MASAAIL)
    if (filter === 'all' || filter === 'masaail') {
      var curr = global.TALEEM_CURRICULUM;
      var chapters = curr && Array.isArray(curr.chapters) ? curr.chapters : [];
      for (var ci = 0; ci < chapters.length && out.masaail.length < 25; ci++) {
        var ch = chapters[ci];
        var items = Array.isArray(ch.items) ? ch.items : [];
        for (var qi = 0; qi < items.length && out.masaail.length < 25; qi++) {
          var qa = items[qi];
          var mHay = ((qa.qEn || '') + ' ' + (qa.aEn || '') + ' ' + (qa.qUr || '') + ' ' + (qa.aUr || '') + ' ' + (ch.titleEn || '') + ' ' + (ch.titleUr || '')).toLowerCase();
          if (mHay.indexOf(qLow) !== -1 || (qa.qUr && qa.qUr.indexOf(q) !== -1)) {
            out.masaail.push({
              badge: stripEmDash(ch.branchEn || ('Part ' + ch.part)),
              title: stripEmDash(qa.qEn || qa.qUr || ch.titleEn),
              titleUr: stripEmDash(qa.qUr || qa.qEn || ch.titleUr),
              sub: stripEmDash(AE.isUr() ? (qa.aUr || qa.aEn || '') : (qa.aEn || qa.aUr || '')).slice(0, 120),
              route: 'masaail-cat',
              params: { cat: ch.branchId || 'aqaaid', chapterId: ch.id, qaId: qa.id || qi, q: q }
            });
          }
        }
      }

      var sunnahs = Array.isArray(global.AE_SUNNAHS_51) ? global.AE_SUNNAHS_51 : [];
      for (var sui = 0; sui < sunnahs.length && out.masaail.length < 32; sui++) {
        var sn = sunnahs[sui];
        var snHay = ((sn.stage || '') + ' ' + (sn.en || '') + ' ' + (sn.ur || '')).toLowerCase();
        if (snHay.indexOf(qLow) !== -1 || (sn.ur && sn.ur.indexOf(q) !== -1)) {
          out.masaail.push({
            badge: 'Sunnah #' + sn.num,
            title: stripEmDash(sn.en),
            titleUr: stripEmDash(sn.ur),
            sub: stripEmDash(sn.stage + ' · ' + (sn.hukm || 'Sunnah')),
            route: 'masaail-cat',
            params: { cat: 'sunnahs', num: sn.num }
          });
        }
      }

      var extra = global.AE_EXTRA_MASAAIL || {};
      var exKeys = Object.keys(extra);
      for (var ek = 0; ek < exKeys.length && out.masaail.length < 38; ek++) {
        var eCat = exKeys[ek];
        var eArr = Array.isArray(extra[eCat]) ? extra[eCat] : [];
        for (var ei = 0; ei < eArr.length && out.masaail.length < 38; ei++) {
          var ex = eArr[ei];
          var eHay = ((ex.qEn || '') + ' ' + (ex.aEn || '') + ' ' + (ex.qUr || '') + ' ' + (ex.aUr || '')).toLowerCase();
          if (eHay.indexOf(qLow) !== -1 || (ex.qUr && ex.qUr.indexOf(q) !== -1)) {
            out.masaail.push({
              badge: stripEmDash(eCat.toUpperCase()),
              title: stripEmDash(ex.qEn || ex.qUr),
              titleUr: stripEmDash(ex.qUr || ex.qEn),
              sub: stripEmDash(AE.isUr() ? (ex.aUr || ex.aEn || '') : (ex.aEn || ex.aUr || '')).slice(0, 120),
              route: 'masaail-cat',
              params: { cat: eCat, q: q }
            });
          }
        }
      }
    }

    return out;
  }

  AE.registerView('search', function (container, params) {
    AE.setTopbar({
      title: AE.t('Universal Search', 'تلاش کریں'),
      productKey: null,
      showSearch: false
    });

    var activeFilter = (params && params.filter) || 'all';
    var currentQuery = (params && (params.q || params.query)) || '';
    var searchMounted = true;

    var filters = [
      { id: 'all',     en: 'All',     ur: 'سب' },
      { id: 'quran',   en: 'Quran',   ur: 'قرآن' },
      { id: 'duas',    en: 'Duas',    ur: 'دعائیں' },
      { id: 'masaail', en: 'Masaail', ur: 'مسائل' },
      { id: 'zikr',    en: 'Zikr',    ur: 'ذکر' }
    ];

    container.innerHTML =
      '<section>' +
        '<div class="ae-search-bar">' +
          '<input id="ae-universal-search-input" class="ae-input" type="search" autocomplete="off" ' +
            'placeholder="' + AE.esc(AE.t('Search 6,236 Ayahs, 2:255, Yaseen, Manzil, Wudu, Duas...', '6,236 آیات، 2:255، یٰسٓ، منزل، وضو، دعائیں اور مسائل تلاش کریں...')) + '" ' +
            'value="' + AE.esc(currentQuery) + '">' +
          '<button type="button" id="ae-search-mic" class="ae-icon-btn" aria-label="' + AE.esc(AE.t('Voice Search', 'صوتی تلاش')) + '" title="' + AE.esc(AE.t('Voice Search', 'صوتی تلاش')) + '" aria-pressed="false">' + ICONS.mic + '</button>' +
          '<button type="button" id="ae-search-clear" class="ae-icon-btn" aria-label="' + AE.esc(AE.t('Clear search', 'تلاش صاف کریں')) + '" ' + (currentQuery ? '' : 'hidden') + '>✕</button>' +
        '</div>' +
        '<div class="ae-chip-row" id="ae-search-chips">' +
          filters.map(function (f) {
            return '<button type="button" class="ae-chip' + (activeFilter === f.id ? ' active' : '') + '" data-filter="' + f.id + '">' + AE.esc(AE.t(f.en, f.ur)) + '</button>';
          }).join('') +
        '</div>' +
        '<div id="ae-search-index-bar" class="ae-muted" style="font-size:0.75rem;margin:-4px 2px 8px;">' +
          AE.esc(Array.isArray(global.AYAH_SEARCH_INDEX) && global.AYAH_SEARCH_INDEX.length
            ? AE.t('Instant 6,236-Ayah offline search ready', 'تمام 6,236 آیات کی فوری آف لائن تلاش تیار ہے')
            : AE.t('Loading 6,236-Ayah offline search index...', 'تمام 6,236 آیات کا آف لائن انڈیکس لوڈ ہو رہا ہے...')) +
        '</div>' +
        '<div id="ae-search-results"></div>' +
      '</section>';

    var input = document.getElementById('ae-universal-search-input');
    var micBtn = document.getElementById('ae-search-mic');
    var clearBtn = document.getElementById('ae-search-clear');
    var resultsEl = document.getElementById('ae-search-results');
    var indexBarEl = document.getElementById('ae-search-index-bar');
    var speechRec = null;
    var listening = false;
    var queryHistPushed = false;
    var initialQueryAtMount = String(currentQuery || '').trim();

    function syncSearchQueryHistory(q) {
      if (q) {
        if (!queryHistPushed && !initialQueryAtMount) {
          queryHistPushed = true;
          AE.pushHistoryStep('search-q');
        }
      } else {
        initialQueryAtMount = '';
        if (queryHistPushed) {
          queryHistPushed = false;
          AE.popHistoryStep(1);
        }
      }
    }

    AE.registerBackHandler(function (fromPopState) {
      var q = input ? input.value.trim() : '';
      if (!q) return false;
      if (fromPopState && !queryHistPushed) return false;
      if (input) input.value = '';
      initialQueryAtMount = '';
      if (queryHistPushed) {
        queryHistPushed = false;
        AE.popHistoryStep(1);
      }
      renderResults();
      return true;
    });

    function renderResults() {
      var q = input ? input.value.trim() : '';
      if (clearBtn) clearBtn.hidden = !q;
      syncSearchQueryHistory(q);

      if (!q) {
        var quickChips = [
          { q: '2:255', en: '2:255', ur: '2:255' },
          { q: 'Yaseen', en: 'Yaseen', ur: 'یٰسٓ' },
          { q: 'Mulk', en: 'Mulk', ur: 'الملک' },
          { q: 'Wudu', en: 'Wudu', ur: 'وضو' },
          { q: 'Fasting', en: 'Fasting', ur: 'روزہ' },
          { q: 'Patience', en: 'Patience', ur: 'صبر' },
          { q: 'Morning', en: 'Morning', ur: 'صبح کے اذکار' }
        ];
        resultsEl.innerHTML =
          '<div class="ae-card">' +
            '<div class="ae-section-title" style="margin-top:0;">' + AE.esc(AE.t('Instant Offline Search', 'فوری آف لائن تلاش')) + '</div>' +
            '<p class="ae-muted" style="margin:0 0 12px;">' +
              AE.esc(AE.t(
                'Search all 6,236 Ayahs in Arabic, English & Urdu (e.g. patience, mercy, 2:255), all 114 Surahs, 87+ Masnoon Duas, 99 Names, Azkar, and 684 verified Hanafi Masaail.',
                'عربی، اردو اور انگریزی میں تمام 6,236 آیات (مثلاً صبر، رحمت، 2:255)، تمام 114 سورتیں، 87+ مسنون دعائیں، اسماء الحسنیٰ، اذکار اور 684 حنفی مسائل فوری تلاش کریں۔'
              )) +
            '</p>' +
            '<div class="ae-chip-row">' +
              quickChips.map(function (c) {
                var val = AE.isUr() ? c.ur : c.q;
                return '<button type="button" class="ae-chip ae-quick-q" data-qq="' + AE.esc(val) + '">' + AE.esc(AE.t(c.en, c.ur)) + '</button>';
              }).join('') +
            '</div>' +
          '</div>';
        resultsEl.querySelectorAll('.ae-quick-q').forEach(function (b) {
          b.addEventListener('click', function () {
            input.value = b.getAttribute('data-qq');
            renderResults();
          });
        });
        return;
      }

      var res = runUniversalSearch(q, activeFilter);
      var groups = [
        { key: 'quran',   en: 'Qur\'an',       ur: 'قرآنِ کریم', list: res.quran },
        { key: 'duas',    en: 'Masnoon Duas',  ur: 'مسنون دعائیں', list: res.duas },
        { key: 'masaail', en: 'Masaail',       ur: 'مسائل', list: res.masaail },
        { key: 'zikr',    en: 'Zikr & Asma',   ur: 'ذکر و اسماء', list: res.zikr }
      ];

      var total = 0;
      var html = '';
      var flatItems = [];

      for (var g = 0; g < groups.length; g++) {
        var grp = groups[g];
        if (!grp.list.length) continue;
        total += grp.list.length;
        html += '<div class="ae-section-title">' + AE.esc(AE.t(grp.en, grp.ur)) + ' (' + grp.list.length + ')</div>' +
          '<div class="ae-list">';
        for (var i = 0; i < grp.list.length; i++) {
          var item = grp.list[i];
          var idx = flatItems.length;
          flatItems.push(item);
          html +=
            '<button type="button" class="ae-list-item" data-sidx="' + idx + '">' +
              '<div class="ae-list-item-main">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
                  '<span class="ae-badge ae-badge-gold">' + AE.esc(item.badge) + '</span>' +
                  (item.ar ? '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.25rem;line-height:1.5;color:var(--accent);">' + AE.esc(item.ar) + '</span>' : '') +
                '</div>' +
                '<div class="ae-list-item-title">' + AE.esc(stripEmDash(AE.t(item.title, item.titleUr))) + '</div>' +
                (item.sub ? '<div class="ae-list-item-sub">' + AE.esc(stripEmDash(item.sub)) + '</div>' : '') +
              '</div>' +
            '</button>';
        }
        html += '</div>';
      }

      var hasFastIndex = Array.isArray(global.AYAH_SEARCH_INDEX) && global.AYAH_SEARCH_INDEX.length > 0;
      if ((activeFilter === 'all' || activeFilter === 'quran') && !hasFastIndex) {
        html +=
          '<div class="ae-card" style="margin-top:14px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
              '<div style="min-width:0;flex:1 1 180px;">' +
                '<div class="ae-list-item-title">' + AE.esc(AE.t('Deep Qur\'an Ayah Search', 'قرآن کی تمام آیات میں گہری تلاش')) + '</div>' +
                '<div class="ae-list-item-sub" id="ae-deep-status">' + AE.esc(AE.t('Scan all 114 offline Surah files for "' + q + '"', 'تمام 114 سورتوں میں "' + q + '" تلاش کریں')) + '</div>' +
              '</div>' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-deep-search-btn">' + AE.esc(AE.t('Scan All 114', '114 سورتیں اسکین')) + '</button>' +
            '</div>' +
            '<div id="ae-deep-results" class="ae-list" style="margin-top:10px;"></div>' +
          '</div>';
      }

      if (!total) {
        html =
          '<div class="ae-card">' +
            '<p class="ae-muted" style="margin:0;">' + AE.esc(AE.t('No instant matches for "' + q + '". Try another term or Surah:Ayah (e.g. 2:255).', '"' + q + '" کے لیے کوئی فوری نتیجہ نہیں ملا۔ کوئی دوسرا لفظ یا سورۃ:آیت (مثلاً 2:255) آزمائیں۔')) + '</p>' +
          '</div>' + html;
      }

      resultsEl.innerHTML = html;

      resultsEl.querySelectorAll('[data-sidx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var item = flatItems[parseInt(btn.getAttribute('data-sidx'), 10)];
          if (item) AE.navigate(item.route, item.params || {});
        });
      });

      var deepBtn = document.getElementById('ae-deep-search-btn');
      if (deepBtn) {
        deepBtn.addEventListener('click', function () {
          runDeepQuranSearch(q);
        });
      }
    }

    function runDeepQuranSearch(query) {
      var qRaw = String(query || '').trim();
      var qLow = qRaw.toLowerCase();
      var qNorm = normalizeSearchKey(qRaw);
      var qArClean = stripArabicDiacritics(qRaw);
      var statusEl = document.getElementById('ae-deep-status');
      var listEl = document.getElementById('ae-deep-results');
      var btnEl = document.getElementById('ae-deep-search-btn');
      if (!statusEl || !listEl || deepSearchState.running) return;

      deepSearchState = { running: true, done: 0, total: 114, matches: [] };
      if (btnEl) btnEl.disabled = true;

      var idx = 1;
      function nextBatch() {
        if (!document.getElementById('ae-deep-results')) {
          deepSearchState.running = false;
          return;
        }
        var batch = [];
        for (var k = 0; k < 6 && idx <= 114; k++, idx++) {
          batch.push(AE.loadSurah(idx).catch(function () { return null; }));
        }
        Promise.all(batch).then(function (arr) {
          for (var i = 0; i < arr.length; i++) {
            var sd = arr[i];
            deepSearchState.done++;
            if (!sd || !Array.isArray(sd.verses)) continue;
            for (var v = 0; v < sd.verses.length && deepSearchState.matches.length < 40; v++) {
              var verse = sd.verses[v];
              var vf = extractVerseFields(verse);
              if (verseMatchesQuery(vf, qRaw, qLow, qNorm, qArClean)) {
                deepSearchState.matches.push({
                  surah: sd.id,
                  nameEn: sd.name_en,
                  nameUr: sd.name_ur,
                  ayah: verse.ayah,
                  ar: vf.ar,
                  text: AE.isUr() ? (vf.ur || vf.en) : (vf.en || vf.ur)
                });
              }
            }
          }

          var curStatus = document.getElementById('ae-deep-status');
          var curList = document.getElementById('ae-deep-results');
          if (curStatus) {
            curStatus.textContent = AE.t(
              'Scanned ' + deepSearchState.done + '/114 Surahs · ' + deepSearchState.matches.length + ' matches',
              deepSearchState.done + '/114 سورتیں اسکین · ' + deepSearchState.matches.length + ' نتائج'
            );
          }

          if (idx <= 114 && deepSearchState.matches.length < 40) {
            setTimeout(nextBatch, 15);
          } else {
            deepSearchState.running = false;
            var curBtn = document.getElementById('ae-deep-search-btn');
            if (curBtn) curBtn.disabled = false;
            if (curList) {
              if (!deepSearchState.matches.length) {
                curList.innerHTML = '<p class="ae-muted" style="margin:4px 0 0;">' + AE.esc(AE.t('No verse matches found.', 'کوئی آیت نہیں ملی۔')) + '</p>';
              } else {
                curList.innerHTML = deepSearchState.matches.map(function (m, mi) {
                  return (
                    '<button type="button" class="ae-list-item" data-didx="' + mi + '">' +
                      '<div class="ae-list-item-main">' +
                        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
                          '<span class="ae-badge ae-badge-emerald">' + m.surah + ':' + m.ayah + '</span>' +
                          '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.2rem;line-height:1.5;">' + AE.esc(m.ar.slice(0, 72)) + '</span>' +
                        '</div>' +
                        '<div class="ae-list-item-title">' + AE.esc(stripEmDash(AE.t(m.nameEn, m.nameUr))) + ' · ' + m.surah + ':' + m.ayah + '</div>' +
                        '<div class="ae-list-item-sub">' + AE.esc(stripEmDash(m.text).slice(0, 120)) + '</div>' +
                      '</div>' +
                    '</button>'
                  );
                }).join('');
                curList.querySelectorAll('[data-didx]').forEach(function (b) {
                  b.addEventListener('click', function () {
                    var m = deepSearchState.matches[parseInt(b.getAttribute('data-didx'), 10)];
                    if (m) AE.navigate('quran-reader', { surah: m.surah, ayah: m.ayah });
                  });
                });
              }
            }
          }
        });
      }
      nextBatch();
    }

    var debounceTimer = null;
    if (input) {
      input.addEventListener('input', function () {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(renderResults, 120);
      });
      setTimeout(function () { try { input.focus(); } catch (_) {} }, 60);
    }
    if (micBtn) {
      micBtn.addEventListener('click', function () {
        var SpeechCtor = global.SpeechRecognition || global.webkitSpeechRecognition;
        if (!SpeechCtor) {
          AE.toast(AE.t('Voice search requires browser speech support. Type to search offline.', 'صوتی تلاش دستیاب نہیں۔ آف لائن تلاش کے لیے لکھیں۔'));
          if (input) input.focus();
          return;
        }
        if (listening && speechRec) {
          try { speechRec.stop(); } catch (_) {}
          return;
        }
        try {
          speechRec = new SpeechCtor();
          speechRec.lang = AE.isUr() ? 'ur-PK' : 'en-US';
          speechRec.interimResults = false;
          speechRec.maxAlternatives = 1;
          listening = true;
          micBtn.setAttribute('aria-pressed', 'true');
          micBtn.style.color = 'var(--accent)';
          AE.toast(AE.t('Listening...', 'سن رہا ہے...'));
          speechRec.onresult = function (ev) {
            var transcript = ev && ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
            if (transcript && input) {
              input.value = transcript.trim();
              renderResults();
            }
          };
          speechRec.onerror = function () {
            AE.toast(AE.t('Could not capture voice. Please type to search.', 'آواز سنائی نہیں دی، براہِ کرم لکھ کر تلاش کریں۔'));
          };
          speechRec.onend = function () {
            listening = false;
            if (micBtn) {
              micBtn.setAttribute('aria-pressed', 'false');
              micBtn.style.color = '';
            }
          };
          speechRec.start();
        } catch (_) {
          listening = false;
          micBtn.setAttribute('aria-pressed', 'false');
          micBtn.style.color = '';
          AE.toast(AE.t('Voice search unavailable offline.', 'صوتی تلاش آف لائن دستیاب نہیں۔'));
        }
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (input) {
          input.value = '';
          input.focus();
        }
        renderResults();
      });
    }
    container.querySelectorAll('#ae-search-chips .ae-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        activeFilter = chip.getAttribute('data-filter') || 'all';
        container.querySelectorAll('#ae-search-chips .ae-chip').forEach(function (c) {
          c.classList.toggle('active', c === chip);
        });
        renderResults();
      });
    });

    renderResults();

    // Lazy-load the full 6,236-Ayah offline search index cleanly on Search open
    AE.loadSearchIndex().then(function () {
      if (!searchMounted) return;
      if (indexBarEl) {
        indexBarEl.textContent = AE.t('Instant 6,236-Ayah offline search ready', 'تمام 6,236 آیات کی فوری آف لائن تلاش تیار ہے');
      }
      if (input && input.value.trim()) {
        renderResults();
      }
    }).catch(function () {
      if (!searchMounted) return;
      if (indexBarEl) {
        indexBarEl.textContent = AE.t('Using Surah & Deep Scan offline search', 'سورتوں اور گہری تلاش کا آف لائن موڈ فعال ہے');
      }
    });

    return function () {
      searchMounted = false;
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      if (speechRec && listening) {
        try { speechRec.abort(); } catch (_) {}
      }
      listening = false;
      speechRec = null;
    };
  });

  // =========================================================================
  // CITY & PRAYER SCHOOL PICKER BOTTOM SHEET (350 CITIES + GPS)
  // =========================================================================
  AE.openCitySchoolSheet = function (onUpdated) {
    var isAndroidPrivacy = Boolean(global.AndroidBridge);
    var html =
      '<div style="margin-bottom:12px;">' +
        '<div class="ae-muted" style="font-size:0.82rem;margin-bottom:6px;">' + AE.esc(AE.t('Asr Juristic School (Madhab)', 'عصر کا فقہی مسلک')) + '</div>' +
        '<div class="ae-seg">' +
          '<button type="button" class="ae-seg-btn' + (AE.state.madhab === 'hanafi' ? ' active' : '') + '" data-madhab="hanafi">' + AE.esc(AE.t('Hanafi (Default)', 'حنفی (معیاری)')) + '</button>' +
          '<button type="button" class="ae-seg-btn' + (AE.state.madhab === 'shafi' ? ' active' : '') + '" data-madhab="shafi">' + AE.esc(AE.t('Shafi / Standard', 'شافعی / جمہور')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="ae-search-bar">' +
        '<input id="ae-city-search-input" class="ae-input" type="search" placeholder="' + AE.esc(AE.t('Search 385+ cities (Lahore, London, Makkah)...', '385+ شہروں میں تلاش کریں (لاہور، کراچی، مکہ، لندن)...')) + '">' +
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-city-gps-btn" style="flex:0 0 auto;" aria-label="' + AE.esc(AE.t(isAndroidPrivacy ? 'Offline Privacy Search' : 'Auto GPS', isAndroidPrivacy ? 'آف لائن شہر تلاش' : 'جی پی ایس')) + '">' + ICONS.gps + '<span>' + AE.esc(AE.t(isAndroidPrivacy ? 'Offline' : 'GPS', isAndroidPrivacy ? 'آف لائن' : 'جی پی ایس')) + '</span></button>' +
      '</div>' +
      (isAndroidPrivacy
        ? '<p class="ae-muted" style="font-size:0.78rem;margin:-4px 0 10px;">' + AE.esc(AE.t('GPS is disabled in the offline Android app for privacy. Use instant 385-city search above.', 'پرائیویسی کے لیے آف لائن اینڈرائیڈ ایپ میں جی پی ایس بند ہے۔ اوپر 385+ شہروں میں فوری تلاش کریں۔')) + '</p>'
        : '') +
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
          AE.toast(AE.t('School updated to ' + (AE.state.madhab === 'hanafi' ? 'Hanafi' : 'Shafi'), 'فقہی مسلک اپڈیٹ ہو گیا'));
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
                '<div class="ae-list-item-sub">' + AE.esc(c.tz || '') + ' · ' + Number(c.lat).toFixed(2) + ', ' + Number(c.lon).toFixed(2) + '</div>' +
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
          if (global.AndroidBridge) {
            AE.toast(AE.t('GPS is disabled for offline privacy. Search 385+ cities below.', 'پرائیویسی کے لیے جی پی ایس بند ہے۔ نیچے 385+ شہروں میں تلاش کریں۔'));
            if (input) input.focus();
            return;
          }
          if (!navigator.geolocation) {
            AE.toast(AE.t('GPS not available on this device. Search 385+ cities below.', 'اس آلے پر جی پی ایس دستیاب نہیں۔ نیچے شہر تلاش کریں۔'));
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
              AE.state.cityName = cityObj.name + ' (GPS)';
              AE.state.cityTz = cityObj.tz || Intl.DateTimeFormat().resolvedOptions().timeZone || AE.state.cityTz;
            } else if (nearest && nearest.label) {
              AE.state.cityKey = 'gps';
              AE.state.cityName = nearest.label + ' (GPS)';
              AE.state.cityTz = Intl.DateTimeFormat().resolvedOptions().timeZone || AE.state.cityTz;
            } else {
              AE.state.cityKey = 'gps';
              AE.state.cityName = 'GPS (' + lat.toFixed(2) + ', ' + lon.toFixed(2) + ')';
              AE.state.cityTz = Intl.DateTimeFormat().resolvedOptions().timeZone || AE.state.cityTz;
            }
            AE.save();
            AE.closeSheet();
            AE.toast(AE.t('GPS location updated: ' + AE.state.cityName, 'جی پی ایس مقام اپڈیٹ ہو گیا'));
            if (typeof onUpdated === 'function') onUpdated();
            else AE.rerender();
          }, function () {
            gpsBtn.disabled = false;
            AE.toast(AE.t('Could not detect GPS location.', 'جی پی ایس مقام معلوم نہ ہو سکا۔'));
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
    var schoolLabel = AE.state.madhab === 'shafi' ? AE.t('Shafi', 'شافعی') : AE.t('Hanafi', 'حنفی');

    container.innerHTML =
      '<section class="ae-settings-grid">' +
        '<div class="ae-settings-col">' +
          '<div class="ae-card">' +
            // 1. Language
            '<div class="ae-setting-row">' +
              '<div class="ae-list-item-main">' +
                '<div class="ae-list-item-title">' + AE.esc(AE.t('Language', 'زبان')) + '</div>' +
                '<div class="ae-list-item-sub">' + AE.esc(AE.t('English or Urdu Nastaliq', 'انگریزی یا اردو نستعلیق')) + '</div>' +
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

            // 3. Easy / Senior Mode
            '<div class="ae-setting-row">' +
              '<div class="ae-list-item-main">' +
                '<div class="ae-list-item-title">' + AE.esc(AE.t('Easy / Senior Mode', 'آسان / بزرگ موڈ')) + '</div>' +
                '<div class="ae-list-item-sub">' + AE.esc(AE.t('Larger text & simpler spacing · 140% Scale', 'بڑا متن اور آسان فاصلے · 140% اسکیل')) + '</div>' +
              '</div>' +
              buildSwitch('ae-sw-senior', AE.state.seniorMode, AE.t('Toggle Easy Senior Mode', 'بزرگ موڈ تبدیل کریں')) +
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
              buildSwitch('ae-sw-reminders', AE.state.reminders, AE.t('Toggle Daily Reminders', 'یاد دہانیاں تبدیل کریں')) +
            '</div>' +

            // 6. Advanced Settings
            '<button type="button" class="ae-setting-row" id="ae-set-adv-row" style="width:100%;text-align:start;">' +
              '<div class="ae-list-item-main">' +
                '<div class="ae-list-item-title">' + AE.esc(AE.t('Advanced Settings', 'مزید ترتیبات')) + '</div>' +
                '<div class="ae-list-item-sub">' + AE.esc(AE.t('Wudu Gate, Tajweed, Audio, Offline, Backup', 'وضو گیٹ، تجوید، آڈیو، آف لائن، بیک اپ')) + '</div>' +
              '</div>' +
              '<span class="ae-muted" style="display:inline-flex;">' + ICONS.chevron + '</span>' +
            '</button>' +
          '</div>' +

          // Compact Support Row at bottom
          '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">' +
            '<button type="button" class="ae-btn ae-btn-outline" data-ae-open-help="1" id="ae-set-help-btn">' +
              ICONS.help + '<span>' + AE.esc(AE.t('Help Center', 'مدد کا مرکز')) + '</span>' +
            '</button>' +
            '<button type="button" class="ae-btn ae-btn-outline" id="ae-set-flag-btn">' +
              ICONS.flag + '<span>' + AE.esc(AE.t('Flag Screen', 'اسکرین رپورٹ')) + '</span>' +
            '</button>' +
          '</div>' +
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
              AE.toast(AE.t('Daily reminders & notifications enabled', 'روزانہ یاد دہانیاں اور نوٹیفکیشنز آن ہو گئیں'));
            } else {
              AE.toast(AE.t('In-app reminders active (browser notifications blocked)', 'ایپ کے اندر یاد دہانی فعال ہے (براؤزر نوٹیفکیشن بند ہیں)'));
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
  AE.registerView('settings-advanced', function (container) {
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

    container.innerHTML =
      '<section class="ae-settings-grid">' +
        '<div class="ae-settings-col">' +
        // SECTION 1: SACRED ADAB & PURITY
        '<div class="ae-section-title" style="margin-top:4px;">' + AE.esc(AE.t('Sacred Adab & Purity', 'ادبِ قرآن اور طہارت')) + '</div>' +
        '<div class="ae-card">' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Wudu Gate (Optional)', 'وضو گیٹ (اختیاری)')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('Gentle ritual-purity reminder before Qur\'an', 'قرآن کھولنے سے پہلے وضو کی یاد دہانی')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-wudu-sw', AE.state.wuduGate !== 'off', AE.t('Toggle Wudu Gate', 'وضو گیٹ تبدیل کریں')) +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div class="ae-chip-row" style="padding-bottom:4px;">' +
              wuduModes.map(function (m) {
                return '<button type="button" class="ae-chip' + (AE.state.wuduGate === m.id ? ' active' : '') + '" data-wudu-mode="' + m.id + '">' + AE.esc(AE.t(m.en, m.ur)) + '</button>';
              }).join('') +
            '</div>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-adv-wudu-preview" style="align-self:flex-start;">' + AE.esc(AE.t('Preview Wudu Gate', 'وضو گیٹ کا معائنہ کریں')) + '</button>' +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Private PIN Lock', 'نجی پن لاک')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('On-device 4-digit PIN protecting Muhasabah & Qaza-e-Umri', 'محاسبہ اور قضا عمری کے لیے 4 ہندسوں کا پن')) + '</div>' +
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
              '<span class="ae-badge ae-badge-gold" id="ae-adv-font-val">' + (Math.max(22, Math.min(64, parseInt(AE.state.quran.fontSize, 10) || 32))) + 'px</span>' +
            '</div>' +
            '<div class="ae-list-item-sub" style="margin-bottom:8px;">' + AE.esc(AE.t('Pinch-to-zoom also adjusts font size live while reading', 'تلاوت کے دوران دو انگلیوں سے زوم کر کے بھی سائز بدلا جا سکتا ہے')) + '</div>' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<span class="ae-muted" style="font-size:0.78rem;font-weight:700;flex:0 0 auto;">22px</span>' +
              '<input id="ae-adv-font-slider" type="range" min="22" max="64" step="1" value="' + (Math.max(22, Math.min(64, parseInt(AE.state.quran.fontSize, 10) || 32))) + '" ' +
                'aria-label="' + AE.esc(AE.t('Arabic Font Size', 'عربی خط کا سائز')) + '" ' +
                'style="flex:1 1 auto;min-width:0;height:44px;accent-color:var(--accent);cursor:pointer;">' +
              '<span class="ae-muted" style="font-size:0.78rem;font-weight:700;flex:0 0 auto;">64px</span>' +
            '</div>' +
            '<div id="ae-adv-font-preview" class="ae-ar" lang="ar" dir="rtl" ' +
              'style="margin-top:8px;padding:12px 10px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);text-align:center;font-family:\'AlQuran Neo v5x1\',serif;font-size:' + (Math.max(22, Math.min(64, parseInt(AE.state.quran.fontSize, 10) || 32))) + 'px;line-height:1.95;max-width:100%;overflow-wrap:break-word;">' +
              'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ' +
            '</div>' +
          '</div>' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Color-Coded Tajweed', 'رنگین تجوید')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('Highlight Ghunnah, Ikhfa, Qalqalah & Madd', 'غنہ، اخفاء، قلقلہ اور مد کے رنگ')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-tajweed', Boolean(AE.state.quran.tajweed), AE.t('Toggle Color-Coded Tajweed', 'رنگین تجوید')) +
          '</div>' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Colorblind-Safe Palette', 'کلر بلائنڈ محفوظ رنگ')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('High-contrast accessible Tajweed colors', 'زیادہ واضح اور محفوظ تجوید رنگ')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-tajweed-cb', Boolean(AE.state.quran.tajweedCb), AE.t('Toggle Colorblind-Safe Palette', 'کلر بلائنڈ رنگ')) +
          '</div>' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Roman Urdu Transliteration', 'رومن اردو ترجمہ')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('Phonetic Latin-script Urdu under verses', 'آیات کے نیچے رومن اردو')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-roman', Boolean(AE.state.quran.romanUrdu), AE.t('Toggle Roman Urdu', 'رومن اردو')) +
          '</div>' +
          '<div class="ae-setting-row" style="flex-wrap:wrap;">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Hifz Recall Blur Mode', 'حفظ دہرائی موڈ')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('Show first word or blur full verse', 'پہلا لفظ دکھائیں یا پوری آیت چھپائیں')) + '</div>' +
            '</div>' +
            '<div class="ae-seg" style="margin:0;width:186px;flex:0 0 auto;">' +
              '<button type="button" class="ae-seg-btn' + (AE.state.quran.hifzBlurMode !== 'all' ? ' active' : '') + '" data-hifz-mode="first-word">' + AE.esc(AE.t('First Word', 'پہلا لفظ')) + '</button>' +
              '<button type="button" class="ae-seg-btn' + (AE.state.quran.hifzBlurMode === 'all' ? ' active' : '') + '" data-hifz-mode="all">' + AE.esc(AE.t('Blur All', 'مکمل چھپائیں')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // SECTION 3: HOME CUSTOMIZATION
        '<div class="ae-section-title">' + AE.esc(AE.t('Home Customization', 'ہوم اسکرین ترتیبات')) + '</div>' +
        '<div class="ae-card">' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t("Show Naqshbandi Ma'mulat Tile", 'نقشبندی معمولات ٹائل دکھائیں')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('Hide or show the spiritual path tile on Home', 'ہوم اسکرین پر دکھائیں یا چھپائیں')) + '</div>' +
            '</div>' +
            buildSwitch('ae-adv-show-mamulat', !AE.state.hideMamulat, AE.t("Show Ma'mulat Tile", 'معمولات ٹائل')) +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<label class="ae-list-item-sub" for="ae-adv-mamulat-lbl" style="margin-bottom:6px;">' + AE.esc(AE.t("Custom Ma'mulat Tile Label (Optional)", 'معمولات کا ذاتی نام (اختیاری)')) + '</label>' +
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
            '<label class="ae-list-item-title" for="ae-adv-reciter" style="margin-bottom:6px;">' + AE.esc(AE.t('Qur\'an Reciter (' + RECITERS.length + ' Qaris)', 'قاری منتخب کریں (' + RECITERS.length + ' قراء)')) + '</label>' +
            '<select id="ae-adv-reciter" class="ae-select">' +
              RECITER_GROUPS.map(function (grp) {
                return '<optgroup label="' + AE.esc(grp.group) + '">' +
                  (grp.items || []).map(function (r) {
                    return '<option value="' + AE.esc(r.id) + '"' + (AE.state.quran.reciter === r.id ? ' selected' : '') + '>' + AE.esc(r.name) + '</option>';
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
            buildSwitch('ae-adv-urdu-audio', Boolean(AE.state.quran.urduAudio), AE.t('Toggle Arabic and Urdu Audio', 'عربی اور اردو آڈیو تبدیل کریں')) +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<label class="ae-list-item-title" for="ae-adv-urdu-reciter" style="margin-bottom:6px;">' + AE.esc(AE.t('Urdu Audio Voice', 'اردو ترجمہ آواز')) + '</label>' +
            '<select id="ae-adv-urdu-reciter" class="ae-select">' +
              URDU_AUDIO_RECITERS.map(function (u) {
                var lbl = u.id === 'translations/urdu_farhat_hashmi'
                  ? AE.t('Dr. Farhat Hashmi - Lafzi Urdu (32kbps)', 'ڈاکٹر فرحت ہاشمی - لفظی ترجمہ (32kbps)')
                  : AE.t('Shamshad Ali Khan - Urdu Translation (46kbps)', 'شمشاد علی خان - اردو ترجمہ (46kbps)');
                return '<option value="' + AE.esc(u.id) + '"' + ((AE.state.quran.urduReciter || DEFAULT_URDU_RECITER) === u.id ? ' selected' : '') + '>' + AE.esc(lbl) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="ae-setting-row" style="flex-wrap:wrap;">' +
            '<div class="ae-list-item-title">' + AE.esc(AE.t('Playback Speed', 'تلاوت کی رفتار')) + '</div>' +
            '<div class="ae-chip-row" style="padding:0;">' +
              speeds.map(function (sp) {
                var act = Number(AE.state.quran.speed) === sp;
                return '<button type="button" class="ae-chip' + (act ? ' active' : '') + '" data-speed="' + sp + '">' + sp + 'x</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<label class="ae-list-item-title" for="ae-adv-method" style="margin-bottom:6px;">' + AE.esc(AE.t('Astronomical Calculation Method (14 Authorities)', 'اوقاتِ نماز کا حسابی طریقہ')) + '</label>' +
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
            '<div class="ae-list-item-title" style="margin-bottom:8px;">' + AE.esc(AE.t('Manual Prayer Offsets (+/- 15 min)', 'اوقاتِ نماز میں دستی ترمیم (+/- 15 منٹ)')) + '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;">' +
              offsetPrayers.map(function (pk) {
                var val = Number((AE.state.prayerOffsets && AE.state.prayerOffsets[pk]) || 0);
                var nm = PRAYER_NAMES[pk];
                return (
                  '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt);">' +
                    '<span style="font-size:0.84rem;font-weight:600;">' + AE.esc(AE.t(nm.en, nm.ur)) + '</span>' +
                    '<div style="display:inline-flex;align-items:center;gap:4px;">' +
                      '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" style="min-width:34px;min-height:34px;padding:0;" data-off-p="' + pk + '" data-off-d="-1" aria-label="Decrease ' + nm.en + '">-</button>' +
                      '<span style="min-width:34px;text-align:center;font-size:0.82rem;font-weight:700;" id="ae-off-val-' + pk + '">' + (val > 0 ? '+' + val : val) + 'm</span>' +
                      '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" style="min-width:34px;min-height:34px;padding:0;" data-off-p="' + pk + '" data-off-d="1" aria-label="Increase ' + nm.en + '">+</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>' +

          // Offline Packs Row (Plate 02 Right -> offline-manager)
          '<button type="button" class="ae-setting-row" id="ae-adv-offline-row" style="width:100%;text-align:start;">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Offline Packs', 'آف لائن پیکس')) + '</div>' +
              '<div class="ae-list-item-sub">' + AE.esc(AE.t('114 Surahs, 610p Mushaf, Tafsir, Duas & Masaail', '114 سورتیں، 610 صفحات مصحف، تفسیر، دعائیں اور مسائل')) + '</div>' +
            '</div>' +
            '<div style="display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;">' +
              '<span class="ae-badge ae-badge-emerald">' + AE.esc(AE.t('34 MB Ready', '34 ایم بی تیار')) + '</span>' +
              '<span class="ae-muted" style="display:inline-flex;">' + ICONS.chevron + '</span>' +
            '</div>' +
          '</button>' +

          // Backup & Restore JSON
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div class="ae-list-item-title">' + AE.esc(AE.t('Backup & Restore (JSON)', 'ڈیٹا بیک اپ اور بحالی (JSON)')) + '</div>' +
            '<div class="ae-list-item-sub" style="margin-bottom:10px;">' + AE.esc(AE.t("Export all bookmarks, Khatm, Ma'mulat, Qaza & settings offline.", 'تمام بک مارکس، ختم، معمولات، قضا اور ترتیبات محفوظ کریں۔')) + '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-adv-export">' + ICONS.exportIcon + '<span>' + AE.esc(AE.t('Export JSON', 'بیک اپ محفوظ')) + '</span></button>' +
              '<label class="ae-btn ae-btn-outline ae-btn-sm" for="ae-adv-import" style="cursor:pointer;">' + ICONS.importIcon + '<span>' + AE.esc(AE.t('Import JSON', 'بیک اپ بحال')) + '</span></label>' +
              '<input id="ae-adv-import" type="file" accept=".json,application/json" hidden>' +
            '</div>' +
          '</div>' +

          // Reset to Defaults (inline confirmation, zero window.confirm)
          '<div class="ae-setting-row" style="flex-direction:column;align-items:stretch;">' +
            '<div class="ae-list-item-title" style="margin-bottom:6px;">' + AE.esc(AE.t('Reset to Defaults', 'ترتیبات ری سیٹ کریں')) + '</div>' +
            '<div id="ae-reset-zone">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-adv-reset-ask" style="color:var(--danger);border-color:var(--danger);">' + AE.esc(AE.t('Reset All Local Settings', 'تمام ترتیبات بحال کریں')) + '</button>' +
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
      fontSlider.addEventListener('input', function () {
        var sz = Math.max(22, Math.min(64, parseInt(fontSlider.value, 10) || 32));
        AE.state.quran.fontSize = sz;
        var valEl = document.getElementById('ae-adv-font-val');
        if (valEl) valEl.textContent = sz + 'px';
        var prevEl = document.getElementById('ae-adv-font-preview');
        if (prevEl) prevEl.style.fontSize = sz + 'px';
        AE.applyQuranVisualVars();
        AE.save();
      });
    }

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

    var lblSave = document.getElementById('ae-adv-lbl-save');
    if (lblSave) {
      lblSave.addEventListener('click', function () {
        var inp = document.getElementById('ae-adv-mamulat-lbl');
        AE.state.mamulatLabel = inp ? inp.value.trim() : '';
        AE.save();
        AE.renderDesktopRail();
        AE.toast(AE.t('Tile label updated.', 'ٹائل کا نام اپڈیٹ ہو گیا۔'));
      });
    }

    var recSel = document.getElementById('ae-adv-reciter');
    if (recSel) {
      recSel.addEventListener('change', function () {
        var rid = recSel.value;
        var mapped = global.EVERYAYAH_RECITER_MAP && global.EVERYAYAH_RECITER_MAP[rid];
        var found = !mapped ? RECITERS.find(function (r) { return r.id === rid; }) : null;
        AE.state.quran.reciter = rid;
        AE.state.quran.reciterName = mapped || (found ? found.name : rid);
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
        AE.toast(AE.t('Urdu voice set: ' + (uObj ? uObj.name : urId), 'اردو آواز منتخب ہو گئی'));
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
        if (!AE.state.prayerOffsets) AE.state.prayerOffsets = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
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
            var fresh = getDefaultState();
            deepMerge(fresh, incoming);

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

            if (!Array.isArray(fresh.masjids) || !fresh.masjids.length) {
              fresh.masjids = getDefaultState().masjids;
            }

            AE.state = fresh;
            AE.save();
            AE.setTheme(AE.state.theme, { rerender: false });
            AE.setLang(AE.state.lang, { rerender: false });
            AE.setSeniorMode(AE.state.seniorMode, { rerender: false });
            AE.applyQuranVisualVars();
            AE.toast(AE.t('Backup restored cleanly!', 'بیک اپ کامیابی سے بحال ہو گیا!'));
            AE.rerender();
          } catch (_) {
            AE.toast(AE.t('Invalid backup JSON file.', 'درست بیک اپ فائل منتخب کریں۔'));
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
      return AE.t('Paused · Salah & Sunnah nudges off', 'بند · نماز اور سنت کی یاد دہانی موقوف ہے');
    }
    if (global.AndroidBridge) {
      return AE.t('In-app prayer & Sunnah reminders active', 'ایپ کے اندر نماز و سنت یاد دہانی فعال ہے');
    }
    if (typeof global.Notification !== 'function') {
      return AE.t('In-app reminders active (browser notifications unsupported)', 'ایپ کے اندر یاد دہانی فعال ہے');
    }
    if (global.Notification.permission === 'granted') {
      return AE.t('Active · Browser & in-app prayer nudges enabled', 'فعال · براؤزر اور ایپ نوٹیفکیشنز آن ہیں');
    }
    if (global.Notification.permission === 'denied') {
      return AE.t('In-app reminders only (notifications blocked in browser)', 'صرف ایپ یاد دہانی (براؤزر میں نوٹیفکیشن بند ہیں)');
    }
    return AE.t('Active in-app · Toggle off/on to enable system alerts', 'ایپ میں فعال · سسٹم الرٹس کے لیے آن کریں');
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
      title: AE.t('Offline Manager', 'آف لائن مینیجر'),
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
        'audio/tasmiyah.mp3', 'audio/audio_duwa_guidance.mp3'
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
        'data/qaida_chapter_guides.js', 'data/qaida_makharij.js', 'data/qaida_visuals.js',
        'data/qaida_practice.js', 'data/taleem_quizzes.js', 'data/taleem_appendix.js',
        'data/ayah_search_index.js'
      ];
      for (var p = 1; p <= 56; p++) {
        qaidaUrls.push('art/qaida_pages/page-' + String(p).padStart(2, '0') + '.webp');
      }
      return {
        core: ['./', 'al_ehsan.css', 'al_ehsan_app.js', 'data/mushaf15_indopak.js', 'data/quran_meta.js', 'data/taleem_curriculum.js', 'data/taleem_duas.js'],
        surahs: surahUrls,
        tafsirs: tafsirUrls,
        topics: topicUrls,
        audio: duaAudioUrls,
        qaida: qaidaUrls
      };
    }

    var packUrls = buildPackUrls();
    var packs = [
      { id: 'core',    icon: 'mushaf',  en: 'Core App & 610p Mushaf',                ur: 'بنیادی ایپ اور 610 صفحات مصحف',     total: packUrls.core.length },
      { id: 'surahs',  icon: 'quran',   en: '114 Complete Surahs (IndoPak Hanafi)',  ur: 'مکمل 114 سورتیں (انڈوپاک حنفی)',    total: packUrls.surahs.length },
      { id: 'tafsirs', icon: 'tafsir',  en: "Ma'ariful & Urdu Ibn Kathir Tafsirs",   ur: 'معارف القرآن اور اردو ابنِ کثیر',   total: packUrls.tafsirs.length },
      { id: 'topics',  icon: 'wazaif',  en: packUrls.topics.length + ' Curated Wazaif & Duas', ur: packUrls.topics.length + ' مستند وظائف اور دعائیں', total: packUrls.topics.length },
      { id: 'audio',   icon: 'duas',    en: '163 Authentic Dua MP3s & Core Audio',   ur: '163 مستند دعا آڈیو اور بنیادی کلپس', total: packUrls.audio.length },
      { id: 'qaida',   icon: 'qaida',   en: 'Noorani Qaidah 56 Book Pages & Search', ur: 'نورانی قاعدہ 56 صفحات اور انڈیکس',   total: packUrls.qaida.length }
    ];

    container.innerHTML =
      '<section>' +
        '<div class="ae-hub-banner">' +
          '<div class="ae-hub-banner-body">' +
            '<div class="ae-hub-banner-eyebrow">' + AE.esc(AE.t('100% OFFLINE SANCTUARY', 'مکمل آف لائن پیک')) + '</div>' +
            '<h2 class="ae-hub-banner-title">' + AE.esc(AE.t('34 MB Ready · Offline Storage', '34 ایم بی تیار · آف لائن اسٹوریج')) + '</h2>' +
            '<p class="ae-hub-banner-sub" id="ae-sw-status">' + AE.esc(AE.t('Inspecting device storage & caches...', 'ڈیوائس اسٹوریج اور کیش کی جانچ جاری ہے...')) + '</p>' +
          '</div>' +
          '<button type="button" class="ae-hub-banner-action" id="ae-sw-refresh">' + AE.esc(AE.t('Refresh Cache', 'کیش تازہ کریں')) + '</button>' +
        '</div>' +

        '<div class="ae-card" style="margin-bottom:12px;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
            '<div style="min-width:0;flex:1 1 200px;">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t('Device Storage Usage', 'ڈیوائس اسٹوریج کا استعمال')) + '</div>' +
              '<div class="ae-list-item-sub" id="ae-storage-est">' + AE.esc(isApk ? AE.t('Bundled inside Android APK · Zero downloads required', 'اینڈرائیڈ ایپ میں مکمل آف لائن محفوظ ہے') : AE.t('Measuring local browser storage...', 'اسٹوریج کا اندازہ لگایا جا رہا ہے...')) + '</div>' +
            '</div>' +
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-offline-download-all"' + (isApk ? ' disabled' : '') + '>' +
              AE.esc(isApk ? AE.t('Ready Offline (APK)', 'ایپ میں تیار') : AE.t('Download / Cache All for 100% Offline', '100% آف لائن کے لیے سب محفوظ کریں')) +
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

        '<div class="ae-card">' +
          packs.map(function (p) {
            return (
              '<div class="ae-setting-row">' +
                '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
                  '<span style="color:var(--accent);display:inline-flex;flex:0 0 auto;">' + (ICONS[p.icon] || '') + '</span>' +
                  '<div class="ae-list-item-main">' +
                    '<div class="ae-list-item-title">' + AE.esc(AE.t(p.en, p.ur)) + '</div>' +
                    '<div class="ae-list-item-sub" id="ae-pack-sub-' + p.id + '">' + AE.esc(isApk ? AE.t('Bundled in APK · ' + p.total + ' files', 'ایپ میں محفوظ · ' + p.total + ' فائلیں') : AE.t('Checking cache...', 'کیش چیک ہو رہا ہے...')) + '</div>' +
                  '</div>' +
                '</div>' +
                '<span class="ae-badge ae-badge-emerald" id="ae-pack-badge-' + p.id + '">' + AE.esc(isApk ? AE.t('Ready Offline', 'آف لائن تیار') : AE.t('Ready', 'تیار')) + '</span>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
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
            'Cached on this device: ' + used + ' of ' + quota + ' available',
            'اس ڈیوائس پر محفوظ کیش: ' + used + ' از ' + quota
          );
        }).catch(function () {
          if (estEl) estEl.textContent = AE.t('Browser Cache Storage ready', 'براؤزر آف لائن اسٹوریج تیار ہے');
        });
      } else {
        estEl.textContent = AE.t('Local browser storage ready', 'مقامی براؤزر اسٹوریج تیار ہے');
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
              hits + ' / ' + urls.length + ' files cached locally',
              hits + ' / ' + urls.length + ' فائلیں کیش میں محفوظ'
            );
          }
          if (badgeEl) {
            if (hits >= urls.length && urls.length > 0) {
              badgeEl.textContent = AE.t('Ready Offline', 'آف لائن تیار');
              badgeEl.className = 'ae-badge ae-badge-emerald';
            } else if (hits > 0) {
              badgeEl.textContent = Math.round((hits / urls.length) * 100) + '%';
              badgeEl.className = 'ae-badge ae-badge-gold';
            } else {
              badgeEl.textContent = AE.t('On-Demand', 'ضرورت پر');
              badgeEl.className = 'ae-badge ae-badge-gold';
            }
          }
        }
      }).catch(function () {});
    }

    var swStatus = document.getElementById('ae-sw-status');
    if (isApk) {
      if (swStatus) swStatus.textContent = AE.t('Bundled inside Android APK assets (100% Ready Offline).', 'اینڈرائیڈ ایپ کے اندر مکمل آف لائن محفوظ ہے۔');
    } else if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (!mounted || !swStatus) return;
        swStatus.textContent = reg && reg.active
          ? AE.t('PWA Service Worker active · Tap Download All to pre-cache every Surah, Tafsir & Audio.', 'آف لائن سروس ورکر فعال ہے · مکمل آف لائن کے لیے نیچے ڈاؤن لوڈ بٹن دبائیں۔')
          : AE.t('Core assets ready · Tap Download All to cache all offline packs.', 'بنیادی ڈیٹا تیار ہے · مکمل آف لائن پیک محفوظ کریں۔');
      }).catch(function () {});
    } else if (swStatus) {
      swStatus.textContent = AE.t('All core packs loaded locally.', 'تمام ڈیٹا مقامی طور پر دستیاب ہے۔');
    }

    updateStorageEstimate();
    auditCaches();

    var dlBtn = document.getElementById('ae-offline-download-all');
    if (dlBtn && !isApk) {
      dlBtn.addEventListener('click', function () {
        if (downloading) return;
        if (typeof caches === 'undefined') {
          AE.toast(AE.t('Cache Storage is unavailable in this browser context.', 'اس براؤزر میں آف لائن کیش دستیاب نہیں۔'));
          return;
        }
        downloading = true;
        dlBtn.disabled = true;
        var progWrap = document.getElementById('ae-offline-prog-wrap');
        var progLbl = document.getElementById('ae-offline-prog-lbl');
        var progPct = document.getElementById('ae-offline-prog-pct');
        var progFill = document.getElementById('ae-offline-prog-fill');
        if (progWrap) progWrap.hidden = false;

        var allUrls = []
          .concat(packUrls.core)
          .concat(packUrls.surahs)
          .concat(packUrls.tafsirs)
          .concat(packUrls.topics)
          .concat(packUrls.audio)
          .concat(packUrls.qaida);
        var total = allUrls.length;
        var done = 0;
        var cachedOk = 0;

        caches.open('al-ehsan-offline-packs-v1').then(function (cache) {
          var cursor = 0;
          function runBatch() {
            if (!mounted) {
              downloading = false;
              return;
            }
            var slice = allUrls.slice(cursor, cursor + 8);
            cursor += 8;
            if (!slice.length) {
              downloading = false;
              if (dlBtn) {
                dlBtn.disabled = false;
                dlBtn.textContent = AE.t('All Packs Cached (' + cachedOk + ')', 'تمام پیک محفوظ (' + cachedOk + ')');
              }
              if (progLbl) progLbl.textContent = AE.t('100% offline cache complete (' + cachedOk + '/' + total + ' files)', 'آف لائن کیش مکمل ہو گیا (' + cachedOk + '/' + total + ')');
              if (progPct) progPct.textContent = '100%';
              if (progFill) progFill.style.width = '100%';
              updateStorageEstimate();
              auditCaches();
              AE.toast(AE.t('Offline packs cached cleanly!', 'آف لائن پیک کامیابی سے محفوظ ہو گئے!'));
              return;
            }
            Promise.all(slice.map(function (u) {
              return cache.match(u, { ignoreVary: true }).then(function (hit) {
                if (hit) {
                  cachedOk++;
                  return;
                }
                return fetch(u, { credentials: 'same-origin' }).then(function (res) {
                  if (res && res.ok && res.status === 200 && !isHtmlResponse(res)) {
                    cachedOk++;
                    return cache.put(u, res);
                  }
                }).catch(function () {});
              }).finally(function () {
                done++;
              });
            })).then(function () {
              var pct = Math.min(100, Math.round((done / total) * 100));
              if (progLbl) progLbl.textContent = AE.t('Caching offline files: ' + done + ' / ' + total, 'فائلیں محفوظ ہو رہی ہیں: ' + done + ' / ' + total);
              if (progPct) progPct.textContent = pct + '%';
              if (progFill) progFill.style.width = pct + '%';
              setTimeout(runBatch, 10);
            });
          }
          runBatch();
        }).catch(function () {
          downloading = false;
          if (dlBtn) dlBtn.disabled = false;
          AE.toast(AE.t('Could not write to offline cache.', 'آف لائن کیش میں محفوظ نہ ہو سکا۔'));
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
                AE.toast(AE.t('Offline cache checked & refreshed.', 'آف لائن کیش تازہ ہو گیا۔'));
              });
            }
            AE.toast(AE.t('All local assets are up to date.', 'تمام مقامی فائلیں تازہ ہیں۔'));
          }).catch(function () {
            AE.toast(AE.t('All local assets are ready offline.', 'تمام فائلیں آف لائن تیار ہیں۔'));
          });
        } else {
          AE.toast(AE.t('Bundled APK offline assets verified.', 'ایپ کی آف لائن فائلیں محفوظ ہیں۔'));
        }
      });
    }

    return function () {
      mounted = false;
    };
  });

  // =========================================================================
  // CORE VIEW 6: PROFILE & DAILY ISTIQAMAH SUMMARY (LOCAL-ONLY)
  // =========================================================================
  AE.registerView('profile', function (container) {
    AE.setTopbar({
      title: AE.t('My Profile & Goals', 'میری پروفائل اور اہداف'),
      productKey: null,
      showSearch: false
    });

    AE.checkDailyRollover();
    var doneMap = (AE.state.mamulat && AE.state.mamulat.todayDone) || {};
    var mamulatDone = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).length;
    var khatmPages = Number((AE.state.quran && AE.state.quran.khatmPagesRead) || 0);
    var khatmPct = Math.min(100, Math.round((khatmPages / 610) * 100));
    var tasbeehToday = Number((AE.state.zikr && AE.state.zikr.totalToday) || 0);
    var qz = AE.state.qaza || {};
    var qazaRemaining = (qz.fajr || 0) + (qz.dhuhr || 0) + (qz.asr || 0) + (qz.maghrib || 0) + (qz.isha || 0) + (qz.witr || 0);
    var goal = Math.max(1, Number((AE.state.profile && AE.state.profile.dailyAyahGoal) || 10));
    var ayahsToday = Number((AE.state.profile && AE.state.profile.ayahsReadToday) || 0);
    var ayahGoalPct = Math.min(100, Math.round((ayahsToday / goal) * 100));
    var rawProfName = (AE.state.profile && AE.state.profile.name) || '';
    var profInputVal = rawProfName === 'Seeker of Ihsan' ? '' : rawProfName;

    container.innerHTML =
      '<section>' +
        '<div class="ae-card">' +
          '<div class="ae-section-title" style="margin-top:0;">' + AE.esc(AE.t('Local Profile · No Login Needed', 'مقامی پروفائل · بغیر لاگ اِن')) + '</div>' +
          '<div class="ae-muted" style="font-size:0.8rem;margin-bottom:8px;">' + AE.esc(AE.t('Shown in your Home Salam greeting and Menu header.', 'ہوم اسکرین کے سلام اور مینو ہیڈر میں ظاہر ہوتا ہے۔')) + '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
            '<input id="ae-prof-name" class="ae-input" style="flex:1 1 160px;" type="text" maxlength="40" value="' + AE.esc(profInputVal) + '" placeholder="' + AE.esc(AE.t('Your name (e.g. Hafiz Ahmad)', 'آپ کا نام (مثلاً حافظ احمد)')) + '">' +
            '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" id="ae-prof-save">' + AE.esc(AE.t('Save', 'محفوظ')) + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="ae-kpi-grid-4">' +
          '<div class="ae-card" style="margin:0;text-align:center;">' +
            '<div style="font-size:1.4rem;font-weight:700;color:var(--accent);">' + khatmPages + ' / 610</div>' +
            '<div class="ae-muted" style="font-size:0.82rem;">' + AE.esc(AE.t('Khatm Pages (' + khatmPct + '%)', 'ختم صفحات (' + khatmPct + '%)')) + '</div>' +
          '</div>' +
          '<div class="ae-card" style="margin:0;text-align:center;">' +
            '<div style="font-size:1.4rem;font-weight:700;color:var(--accent-emerald);">' + mamulatDone + ' / 6</div>' +
            '<div class="ae-muted" style="font-size:0.82rem;">' + AE.esc(AE.t("Today's Ma'mulat", 'آج کے معمولات')) + '</div>' +
          '</div>' +
          '<div class="ae-card" style="margin:0;text-align:center;">' +
            '<div style="font-size:1.4rem;font-weight:700;color:var(--accent);">' + tasbeehToday + '</div>' +
            '<div class="ae-muted" style="font-size:0.82rem;">' + AE.esc(AE.t('Tasbeeh Today', 'آج کی تسبیحات')) + '</div>' +
          '</div>' +
          '<div class="ae-card" style="margin:0;text-align:center;">' +
            '<div style="font-size:1.4rem;font-weight:700;color:var(--text);">' + qazaRemaining + '</div>' +
            '<div class="ae-muted" style="font-size:0.82rem;">' + AE.esc(AE.t('Qaza Remaining', 'باقی قضا نمازیں')) + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="ae-card">' +
          '<div class="ae-setting-row">' +
            '<div class="ae-list-item-main">' +
              '<div class="ae-list-item-title">' + AE.esc(AE.t("Daily Qur'an Ayah Goal", 'روزانہ تلاوت کا ہدف (آیات)')) + '</div>' +
              '<div class="ae-list-item-sub" id="ae-goal-progress-txt">' + AE.esc(AE.t('Today: ' + ayahsToday + ' / ' + goal + ' Ayahs (' + ayahGoalPct + '%)', 'آج: ' + ayahsToday + ' / ' + goal + ' آیات (' + ayahGoalPct + '%)')) + '</div>' +
            '</div>' +
            '<div style="display:inline-flex;align-items:center;gap:8px;">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-goal-dec" style="min-width:44px;padding:0;" aria-label="' + AE.esc(AE.t('Decrease goal', 'ہدف کم کریں')) + '">-</button>' +
              '<span style="min-width:34px;text-align:center;font-weight:700;" id="ae-goal-val">' + goal + '</span>' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-goal-inc" style="min-width:44px;padding:0;" aria-label="' + AE.esc(AE.t('Increase goal', 'ہدف بڑھائیں')) + '">+</button>' +
            '</div>' +
          '</div>' +
          '<div class="ae-progress-track" style="height:7px;margin:10px 0 12px;"><div id="ae-goal-bar" class="ae-progress-fill" style="width:' + ayahGoalPct + '%;"></div></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-goal-log-btn">' + AE.esc(AE.t('+ Log 1 Ayah Read', '+ 1 آیت درج کریں')) + '</button>' +
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-goal-read-btn">' + AE.esc(AE.t("Open Qur'an", 'قرآنِ کریم کھولیں')) + '</button>' +
          '</div>' +
        '</div>' +
      '</section>';

    var saveBtn = document.getElementById('ae-prof-save');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var inp = document.getElementById('ae-prof-name');
        AE.state.profile.name = (inp && inp.value.trim()) || '';
        AE.save();
        AE.toast(AE.t('Profile name updated.', 'نام محفوظ ہو گیا۔'));
      });
    }

    function syncGoalUi() {
      var g = Math.max(1, Number(AE.state.profile.dailyAyahGoal) || 10);
      var a = Number(AE.state.profile.ayahsReadToday) || 0;
      var pct = Math.min(100, Math.round((a / g) * 100));
      var el = document.getElementById('ae-goal-val');
      if (el) el.textContent = String(g);
      var txt = document.getElementById('ae-goal-progress-txt');
      if (txt) txt.textContent = AE.t('Today: ' + a + ' / ' + g + ' Ayahs (' + pct + '%)', 'آج: ' + a + ' / ' + g + ' آیات (' + pct + '%)');
      var bar = document.getElementById('ae-goal-bar');
      if (bar) bar.style.width = pct + '%';
    }

    function updateGoal(delta) {
      var cur = Number(AE.state.profile.dailyAyahGoal) || 10;
      var next = Math.max(1, Math.min(200, cur + delta));
      AE.state.profile.dailyAyahGoal = next;
      AE.save();
      syncGoalUi();
    }

    var dec = document.getElementById('ae-goal-dec');
    var inc = document.getElementById('ae-goal-inc');
    if (dec) dec.addEventListener('click', function () { updateGoal(-5); });
    if (inc) inc.addEventListener('click', function () { updateGoal(5); });

    var logBtn = document.getElementById('ae-goal-log-btn');
    if (logBtn) {
      logBtn.addEventListener('click', function () {
        AE.logAyahsRead(1);
        syncGoalUi();
      });
    }
    var readBtn = document.getElementById('ae-goal-read-btn');
    if (readBtn) {
      readBtn.addEventListener('click', function () {
        AE.navigate('quran-reader', { surah: (AE.state.quran && AE.state.quran.lastSurah) || 67, ayah: (AE.state.quran && AE.state.quran.lastAyah) || 1 });
      });
    }
  });

  // =========================================================================
  // CORE VIEW 7: APP INFO & SOURCES (HADITH OF JIBRIL IN ALQURAN NEO)
  // =========================================================================
  AE.registerView('app-info', function (container) {
    AE.setTopbar({
      title: AE.t('App Info & Sources', 'ایپ کی معلومات اور مآخذ'),
      productKey: null,
      showSearch: false
    });

    var isDark = AE.state.theme === 'dark-luxury';
    var jamiaLogo = isDark ? 'icons/jamia_logo_emblem_white.png' : 'icons/jamia_logo_emblem_dark.png';

    container.innerHTML =
      '<section>' +
        '<div class="ae-card" style="text-align:center;">' +
          '<div style="color:var(--accent);margin-bottom:6px;">' + ICONS.star8 + '</div>' +
          '<h2 style="margin:0 0 4px;">Al-Ehsan · <span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.5rem;color:var(--accent);">الْإِحْسَانُ</span></h2>' +
          '<div class="ae-muted" style="font-size:0.84rem;margin-bottom:14px;">v' + AE.VERSION + ' (Build ' + AE.BUILD + ') · ' + AE.esc(AE.t('Darul-Ehsan Offline Sanctuary', 'دارالاحسان آف لائن روحانی مرکز')) + '</div>' +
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
          '<div class="ae-section-title" style="margin-top:0;">' + AE.esc(AE.t('Verified Sources & Editions', 'مستند مآخذ اور ایڈیشنز')) + '</div>' +
          '<div class="ae-setting-row"><div class="ae-list-item-main"><div class="ae-list-item-title">' + AE.esc(AE.t("Holy Qur'an (15-Line IndoPak Hanafi)", 'قرآنِ کریم (15 سطری انڈوپاک حنفی)')) + '</div><div class="ae-list-item-sub">' + AE.esc(AE.t("AlQuran Neo v5x1 dual-Madd typography with Ma'ariful Qur'an Tafsir (Mufti Muhammad Shafi RA)", 'القرآن نیو رسم الخط مع معارف القرآن')) + '</div></div></div>' +
          '<div class="ae-setting-row"><div class="ae-list-item-main"><div class="ae-list-item-title">' + AE.esc(AE.t('Hanafi Fiqh & Masaail', 'حنفی فقہ اور مسائل')) + '</div><div class="ae-list-item-sub">' + AE.esc(AE.t('Taleem-ul-Islam Complete 4 Parts (Mufti Kifayatullah Dehlawi RA) & 51 Verified Sunnahs of Salah', 'تعلیم الاسلام مکمل چار حصے (مفتی کفایت اللہ دہلوی رحمۃ اللہ علیہ)')) + '</div></div></div>' +
          '<div class="ae-setting-row"><div class="ae-list-item-main"><div class="ae-list-item-title">' + AE.esc(AE.t('Astronomical Salah & Qibla', 'فلکیاتی اوقاتِ نماز و قبلہ')) + '</div><div class="ae-list-item-sub">' + AE.esc(AE.t('Jean Meeus Solar Ephemeris, WGS84 Vincenty Qibla, NOAA WMM-2025 & 3D In-Flight Solver', 'فلکیاتی حسابات، ڈبلیو جی ایس 84 قبلہ اور پرواز کے اوقات')) + '</div></div></div>' +
        '</div>' +

        '<div class="ae-card" style="display:flex;align-items:center;gap:12px;">' +
          '<img src="' + jamiaLogo + '" alt="Jamia Abi Hurairah" width="44" height="44" loading="lazy">' +
          '<div>' +
            '<div class="ae-list-item-title">' + AE.esc(AE.t('Jamia Abi Hurairah', 'جامعہ ابی ہریرہ')) + '</div>' +
            '<div class="ae-list-item-sub">jamiasupport1@gmail.com</div>' +
          '</div>' +
        '</div>' +

        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-ae-open-help="1" id="ae-info-help">' + ICONS.help + '<span>' + AE.esc(AE.t('Help Center', 'مدد کا مرکز')) + '</span></button>' +
          '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-info-flag">' + ICONS.flag + '<span>' + AE.esc(AE.t('Flag Issue', 'مسئلے کی اطلاع')) + '</span></button>' +
          '<a class="ae-btn ae-btn-outline ae-btn-sm" href="privacy.html" target="_blank" rel="noopener" style="text-decoration:none;">' + ICONS.lock + '<span>' + AE.esc(AE.t('Privacy Policy', 'پرائیویسی پالیسی')) + '</span></a>' +
        '</div>' +
      '</section>';

    var f = document.getElementById('ae-info-flag');
    if (f) f.addEventListener('click', openReporter);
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
        AE.back();
      });
    }

    var brandTrigger = document.getElementById('ae-brand-trigger');
    if (brandTrigger) {
      brandTrigger.addEventListener('click', function () {
        if (brandTrigger.dataset.home === '1') {
          AE.openBrandMenu();
        } else {
          AE.navigate('home');
        }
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
        if (e.target === drawerOverlay) AE.closeDrawer();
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
          AE.navigate(route);
          return;
        }
        var act = btn.getAttribute('data-rail-action');
        if (act === '__flag__') {
          openReporter();
          return;
        }
        if (act === '__help__') {
          return;
        }
        var th = btn.getAttribute('data-rail-theme');
        if (th) {
          AE.setTheme(th);
          return;
        }
        if (btn.hasAttribute('data-rail-lang')) {
          AE.setLang(AE.isUr() ? 'en' : 'ur');
        }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (document.querySelector('#ae-wz-sheet-overlay.open, #ae-wz-sheet-overlay.is-open, #ae-wz-theater.open, #ae-wz-theater.is-open')) {
          return;
        }
        if (global.handleAndroidBack()) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
        return;
      }

      var activeEl = document.activeElement;
      var tag = (activeEl && activeEl.tagName || '').toLowerCase();
      var isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || (activeEl && activeEl.isContentEditable);

      var anyOpen = isOverlayOpen('ae-wudu-modal') || isOverlayOpen('ae-sheet-overlay') || isOverlayOpen('ae-drawer-overlay') || isOverlayOpen('ae-brand-menu') ||
        (global.AlEhsanHelp && global.AlEhsanHelp.isOpen && global.AlEhsanHelp.isOpen()) ||
        (global.AE_REPORTER && global.AE_REPORTER.isOpen && global.AE_REPORTER.isOpen()) ||
        Boolean(document.querySelector('#ae-wz-sheet-overlay.open, #ae-wz-sheet-overlay.is-open, #ae-wz-theater.open, #ae-wz-theater.is-open'));

      // Ctrl+K / Cmd+K -> Universal Search
      if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key || '').toLowerCase() === 'k') {
        if (!anyOpen) {
          e.preventDefault();
          AE.navigate('search');
          setTimeout(function () {
            var sInp = document.getElementById('ae-universal-search-input');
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
        e.preventDefault();
        AE.navigate('search');
        setTimeout(function () {
          var sInp = document.getElementById('ae-universal-search-input');
          if (sInp) sInp.focus();
        }, 30);
        return;
      }

      // '?' -> Help Center
      if (e.key === '?') {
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

  function boot() {
    if (AE.session.booted) return;
    AE.session.booted = true;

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
    AE.setTheme(AE.state.theme, { rerender: false });
    AE.setLang(AE.state.lang, { rerender: false });
    AE.setSeniorMode(AE.state.seniorMode, { rerender: false });
    AE.applyQuranVisualVars();
    bindShellEvents();

    AE.navigate('home', {}, { skipWuduGate: true });

    if (AE.state.wuduGate === 'on-start' || AE.state.wuduGate === 'every-reopen') {
      AE.openWuduGate(AE.state.wuduGate);
    }

    if (!reminderTimer) {
      reminderTimer = setInterval(checkForegroundReminders, 60000);
    }
  }

  global.AE = AE;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    setTimeout(boot, 0);
  }
})(typeof window !== 'undefined' ? window : globalThis);
