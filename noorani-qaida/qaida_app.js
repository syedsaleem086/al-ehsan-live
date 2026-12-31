/* ============================================================================
 * Mukammal Noorani Qaida (Hardoi Edition) - Core Application Engine
 * Pure ES6+ Vanilla JS, Offline-First PWA, Zero External Dependencies
 * Strict Single-Language Engine (ur | ro | en), Guided Lessons, Hardoi Book,
 * Haram & Qari Mashq YouTube Player, Spotlight & Global 4-Script Search
 * Exposes window.NQ and window.handleAndroidBack
 * ============================================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'nq_state_v1';
  const MAX_MISTAKES = 80;
  const FORBID_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

  const THEMES = [
    { id: 'theme-noorani-parchment', slug: 'noorani-parchment', nameUr: 'نورانی کاغذ', nameRo: 'Noorani Kaghaz',   nameEn: 'Noorani Parchment', hex: '#fbf7ee', isLight: true,  dot: 'linear-gradient(135deg,#fbf7ee 0%,#0d5c48 65%,#b8860b 100%)' },
    { id: 'theme-classic-light',     slug: 'classic-light',     nameUr: 'کلاسک سفید',  nameRo: 'Classic Safaid',   nameEn: 'Classic Ivory',     hex: '#f5f5f0', isLight: true,  dot: 'linear-gradient(135deg,#f5f5f0 0%,#0f766e 65%,#b58121 100%)' },
    { id: 'theme-jamia-royal',       slug: 'jamia-royal',       nameUr: 'جامعہ رائل',  nameRo: 'Jamia Royal',      nameEn: 'Jamia Royal',       hex: '#f8fafc', isLight: true,  dot: 'linear-gradient(135deg,#f8fafc 0%,#1d4ed8 65%,#c2922a 100%)' },
    { id: 'theme-emerald-sanctuary', slug: 'emerald-sanctuary', nameUr: 'زمردِ حرم',   nameRo: 'Zamarrud-e-Haram', nameEn: 'Emerald Sanctuary', hex: '#041514', isLight: false, dot: 'linear-gradient(135deg,#041514 0%,#10b981 65%,#e0b354 100%)' },
    { id: 'theme-dark-luxury',       slug: 'dark-luxury',       nameUr: 'تہجد شب',     nameRo: 'Tahajjud Shab',    nameEn: 'Dark Luxury',       hex: '#071012', isLight: false, dot: 'linear-gradient(135deg,#071012 0%,#2dd4bf 65%,#d4af37 100%)' },
    { id: 'theme-royal-night',       slug: 'royal-night',       nameUr: 'نیلگوں رات',  nameRo: 'Neelgoon Raat',    nameEn: 'Royal Night',       hex: '#0b1324', isLight: false, dot: 'linear-gradient(135deg,#0b1324 0%,#38bdf8 65%,#f0c45c 100%)' },
    { id: 'theme-jamia-night',       slug: 'jamia-night',       nameUr: 'جامعہ شب',    nameRo: 'Jamia Shab',       nameEn: 'Jamia Night',       hex: '#080e1e', isLight: false, dot: 'linear-gradient(135deg,#080e1e 0%,#34d399 65%,#e5b84b 100%)' },
    { id: 'theme-oled-black',        slug: 'oled-black',        nameUr: 'سیاہ رات',    nameRo: 'Siyah Raat',       nameEn: 'OLED Black',        hex: '#000000', isLight: false, dot: 'linear-gradient(135deg,#000000 0%,#22c55e 65%,#eab308 100%)' }
  ];

  const THEME_MAP = Object.create(null);
  THEMES.forEach(function (th) { THEME_MAP[th.id] = th; });

  const TAKHTI_SAMPLES = {
    1: 'ا ب ت', 2: 'لا جا', 3: 'دَرَسَ', 4: 'بَا بِیْ بُوْ', 5: 'بَوْ بَیْ',
    6: 'خَلَقَ', 7: 'مًا مٍ مٌ', 8: 'تًا تَنْ', 9: 'مِنْ خَوْفٍ', 10: 'مِنْ قَبْلِ',
    11: 'اَبْ اَقْ', 12: 'یَأْكُلُ', 13: 'اِنَّ ثُمَّ', 14: 'اَرْ اِرْ', 15: 'وَالْقَمَرِ',
    16: 'قَالَ اللّٰهُ', 17: 'اَحَدٌ', 18: 'عِلِّیِّیْنَ', 19: 'جَآءَ', 20: 'الضَّآلِّیْنَ',
    21: 'الٓمّٓ', 22: 'تَرْمِیْهِمْ', 23: 'مِنْۢ بَعْدِ', 24: 'مِنْ رَّبِّهِمْ', 25: 'اَفَاۡئِنْ',
    26: 'ط ج مـ', 27: 'اَلْحَمْدُ لِلّٰهِ', 28: 'لَاۤ اِلٰهَ اِلَّا اللّٰهُ', 29: 'اَللّٰهُ اَكْبَرْ'
  };

  const SHAPE_NOTE_I18N = {
    'open U-style lam-alif': {
      ur: 'کھلی شکل والا لام الف',
      ro: 'Khuli U-shakl wala Laam-Alif',
      en: 'Open U-style Lam-Alif'
    },
    'tall crossed lam-alif': {
      ur: 'لمبی کراس شکل والا لام الف',
      ro: 'Lambi cross shakl wala Laam-Alif',
      en: 'Tall crossed Lam-Alif'
    },
    'V-looped crossed lam-alif': {
      ur: 'گول حلقے والا کراس لام الف',
      ro: 'Gol halqe wala cross Laam-Alif',
      en: 'V-looped crossed Lam-Alif'
    },
    'initial kaf with top kaf-mark': {
      ur: 'ابتدائی کاف اوپر چھوٹی کاف کی علامت کے ساتھ',
      ro: 'Ibtidai Kaaf oopar chhoti Kaaf nishan ke sath',
      en: 'Initial Kaf with top Kaf-mark'
    },
    'wide flat reclining kaf': {
      ur: 'چوڑی کشیدہ شکل والا کاف',
      ro: 'Chauri kashidah shakl wala Kaaf',
      en: 'Wide flat reclining Kaf'
    },
    'upright bent kaf': {
      ur: 'سیدھی مڑی ہوئی شکل والا کاف',
      ro: 'Seedhi muri hui shakl wala Kaaf',
      en: 'Upright bent Kaf'
    },
    'medial kaf with top kaf-mark; ba and ta printed striped, kaf printed solid black': {
      ur: 'درمیانی کاف اوپر علامت کے ساتھ؛ با اور تا دھاری دار، کاف سیاہ',
      ro: 'Darmiyani Kaaf oopar nishan ke sath; Baa aur Taa dhari-dar, Kaaf siyah',
      en: 'Medial Kaf with top mark; Ba and Ta striped, Kaf solid black'
    },
    'tha is printed striped and mim is printed solid black': {
      ur: 'ثا دھاری دار اور میم سیاہ چھپا ہوا ہے',
      ro: 'Thaa dhari-dar aur Meem siyah chhapa hua hai',
      en: 'Tha is striped and Meem is solid black'
    },
    'final downward-hooked ha; both ta and ha printed solid black': {
      ur: 'آخری نیچے مڑی ہوئی ہا؛ تا اور ہا دونوں سیاہ چھپے ہیں',
      ro: 'Aakhri neeche muri hui Haa; Taa aur Haa dono siyah chhape hain',
      en: 'Final downward-hooked Ha; both Ta and Ha solid black'
    }
  };

  const VIDEO_THUMB_FALLBACK = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0%" stop-color="#062c25"/><stop offset="100%" stop-color="#115e4b"/>' +
    '</linearGradient></defs>' +
    '<rect width="480" height="270" fill="url(#g)"/>' +
    '<circle cx="240" cy="135" r="40" fill="rgba(212,175,55,0.22)" stroke="#e5c158" stroke-width="2.5"/>' +
    '<polygon points="229,117 229,153 261,135" fill="#fbf7ee"/>' +
    '</svg>'
  );

  const DEFAULT_STATE = {
    theme: 'theme-noorani-parchment',
    lang: 'ur',
    arFs: 36,
    urFs: 19,
    enFs: 15,
    tajweed: false,
    tajweedCb: false,
    showPhonetic: false,
    compoundMode: 'color',
    bookPaper: 'parchment',
    bookPaperManual: false,
    bookMode: 'digital',
    homeView: 'path',
    audioMode: 'rawaan',
    audioSpeed: 1.0,
    audioRepeat: 1,
    pauseForRepeat: false,
    sfx: true,
    lastTakhti: 1,
    lastPage: 10,
    completedTakhtis: [],
    bookmarks: [],
    mistakes: [],
    quizBest: {},
    xp: 0,
    streak: 0,
    lastStudyDate: null,
    profile: { student: '', teacher: '', madrasa: '' }
  };

  const DESK_RAIL_STORAGE_KEY = 'nq_desk_rail_collapsed';
  const DESK_CTX_STORAGE_KEY = 'nq_desk_context_collapsed';

  function readBoolFlag(key) {
    try {
      return !!(window.localStorage && window.localStorage.getItem(key) === '1');
    } catch (_) {
      return false;
    }
  }

  function writeBoolFlag(key, val) {
    try {
      if (window.localStorage) window.localStorage.setItem(key, val ? '1' : '0');
    } catch (_) {}
  }

  let mqDesktop = null;
  let mqWideRail = null;
  let headerHeightRaf = 0;

  const runtime = {
    tab: 'learn',
    learnView: 'home',
    activeTakhti: 1,
    takhtiStep: 'board',
    takhtiPage: 'auto',
    tipOpen: false,
    activePage: 10,
    bookOptionsOpen: false,
    bookScanFull: false,
    stageFilter: 'all',
    homeQuery: '',
    labSub: 'makharij',
    practiceSub: 'hub',
    handbookPage: 1,
    hidayatOpen: false,
    resetConfirmPending: false,
    drawerOpen: false,
    deskRailCollapsed: readBoolFlag(DESK_RAIL_STORAGE_KEY),
    deskContextCollapsed: readBoolFlag(DESK_CTX_STORAGE_KEY),
    deskContextTab: 'visual',
    studioHarakat: 'zabar',
    studioLetter: 'ب',
    studioAlifRule: 'hamza',
    studioMakhGroup: 'halq',
    studioJoinLetter: 'ب',
    studioBeatMode: 'maddah',
    studioMistakeIdx: 0,
    studioCheckedTips: {},
    desktopFocus: false,
    lessonSheetOpen: false,
    lessonSheetTab: 'controls',
    returnToTakhti: null,
    activeModal: null,
    currentAudioText: '',
    currentAudioMeta: '',
    currentAudioQari: '',
    currentSpotlightItem: null,
    cellMenuTarget: null,
    cellMenuItem: null,
    lastTapKey: '',
    lastTapAt: 0,
    navStack: []
  };

  const activeVideoState = {
    mode: null,
    takhtiId: null,
    category: 'all',
    query: '',
    selectedTakhti: 0,
    playingId: null,
    playingVideo: null,
    returnToVideoGallery: false,
    gallerySnapshot: null,
    inlineHistoryPushed: false
  };

  const externalModalClosers = [];

  const audioEl = new Audio();
  audioEl.preload = 'auto';
  let audioGen = 0;
  let audioTimer = null;
  let activePlayEl = null;
  let audioPaused = false;
  let audioHasActiveClip = false;
  let lastDurationMs = 1100;
  const autoRecite = {
    active: false,
    paused: false,
    items: [],
    index: 0,
    container: null
  };

  let sfxCtx = null;
  let sfxSuspendTimer = null;
  let searchVvSync = null;
  let mirrorRec = null;
  let mirrorStream = null;
  let mirrorChunks = [];
  let mirrorUrl = null;
  let mirrorAudio = null;
  let mirrorTimer = null;
  let toastTimer = null;
  let saveDebounceTimer = null;
  let searchDebounceTimer = null;
  let vidSearchDebounceTimer = null;
  let longPressTimer = null;
  let longPressStartX = 0;
  let longPressStartY = 0;
  let longPressTriggered = false;
  let curriculumHydrated = false;
  let takhtiByIdMap = null;
  let pageByNumMap = null;
  let videoByIdMap = null;
  let videosByTakhtiMap = null;
  const takhtiHijjeCache = new Map();
  const prefetchedPages = new Set();
  let syncingHash = false;

  // --------------------------------------------------------------------------
  // 1. Safe Sanitized State & Persistence
  // --------------------------------------------------------------------------
  function clampInt(val, min, max, fallback) {
    const n = parseInt(val, 10);
    return Number.isNaN(n) ? fallback : Math.min(max, Math.max(min, n));
  }

  function safeParseJson(str) {
    if (typeof str !== 'string' || !str.trim()) return null;
    try {
      const obj = JSON.parse(str, function (key, val) {
        if (FORBID_KEYS.has(key)) return undefined;
        return val;
      });
      return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : null;
    } catch (_) {
      return null;
    }
  }

  function isValidIsoDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const p = s.split('-');
    const y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function isoDayNum(iso) {
    if (!isValidIsoDate(iso)) return null;
    const p = iso.split('-');
    return Math.floor(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])) / 86400000);
  }

  function sanitizeState(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const out = Object.assign({}, DEFAULT_STATE, {
      completedTakhtis: [],
      bookmarks: [],
      mistakes: [],
      quizBest: {},
      profile: { student: '', teacher: '', madrasa: '' }
    });

    let th = typeof src.theme === 'string' ? src.theme.trim() : '';
    if (th && !th.startsWith('theme-')) th = 'theme-' + th;
    out.theme = THEME_MAP[th] ? th : DEFAULT_STATE.theme;

    const rawLg = typeof src.lang === 'string'
      ? src.lang.trim()
      : (typeof src.uiLang === 'string' ? src.uiLang.trim() : 'ur');
    const migratedLg = rawLg === 'both' ? 'en' : rawLg;
    out.lang = (migratedLg === 'ur' || migratedLg === 'ro' || migratedLg === 'en') ? migratedLg : 'ur';

    out.arFs = clampInt(src.arFs !== undefined ? src.arFs : src.ar_fs, 24, 60, 36);
    out.urFs = clampInt(src.urFs !== undefined ? src.urFs : src.ur_fs, 15, 28, 19);
    out.enFs = clampInt(src.enFs !== undefined ? src.enFs : src.en_fs, 12, 22, 15);

    out.tajweed = !!(src.tajweed !== undefined ? src.tajweed : src.tajweedColors);
    out.tajweedCb = !!(src.tajweedCb !== undefined ? src.tajweedCb : src.tajweedCB);
    out.showPhonetic = !!src.showPhonetic;
    out.compoundMode = ['color', 'stripe', 'plain'].includes(src.compoundMode) ? src.compoundMode : 'color';
    out.bookPaper = ['parchment', 'white', 'night'].includes(src.bookPaper) ? src.bookPaper : 'parchment';
    out.bookPaperManual = !!src.bookPaperManual;
    out.bookMode = ['digital', 'scan', 'split'].includes(src.bookMode) ? src.bookMode : 'digital';
    out.homeView = src.homeView === 'grid' ? 'grid' : 'path';
    out.audioMode = src.audioMode === 'hijje' ? 'hijje' : 'rawaan';

    const sp = Number(src.audioSpeed);
    if (sp === 0.72 || sp === 0.85 || sp === 0.75) out.audioSpeed = 0.75;
    else if (sp === 1.25) out.audioSpeed = 1.25;
    else out.audioSpeed = 1.0;

    const rawRp = src.audioRepeat;
    if (rawRp === 'loop' || rawRp === 5 || rawRp === '5') out.audioRepeat = 'loop';
    else if (parseInt(rawRp, 10) === 3) out.audioRepeat = 3;
    else out.audioRepeat = 1;

    out.pauseForRepeat = !!src.pauseForRepeat;
    out.sfx = src.sfx !== undefined ? !!src.sfx : true;

    out.lastTakhti = clampInt(src.lastTakhti, 1, 29, 1);
    out.lastPage = clampInt(src.lastPage, 1, 56, 10);

    if (Array.isArray(src.completedTakhtis)) {
      const uniq = new Set();
      src.completedTakhtis.forEach(function (v) {
        const n = parseInt(v, 10);
        if (n >= 1 && n <= 29) uniq.add(n);
      });
      out.completedTakhtis = Array.from(uniq).sort(function (a, b) { return a - b; });
    }

    if (Array.isArray(src.bookmarks)) {
      const seenBm = new Set();
      src.bookmarks.forEach(function (bm) {
        if (!bm || typeof bm !== 'object') return;
        const type = bm.type === 'page' ? 'page' : (bm.type === 'takhti' ? 'takhti' : null);
        const id = parseInt(bm.id, 10);
        if (!type || Number.isNaN(id)) return;
        if (type === 'page' && (id < 1 || id > 56)) return;
        if (type === 'takhti' && (id < 1 || id > 29)) return;
        const key = type + ':' + id;
        if (seenBm.has(key)) return;
        seenBm.add(key);
        out.bookmarks.push({ type: type, id: id });
      });
    }

    const rawMistakes = Array.isArray(src.mistakes)
      ? src.mistakes
      : (src.mistakes && typeof src.mistakes === 'object' ? Object.values(src.mistakes) : []);
    const seenMistakes = new Set();
    rawMistakes.slice(0, MAX_MISTAKES).forEach(function (m) {
      if (!m || typeof m !== 'object') return;
      const rawText = typeof m.ar === 'string' && m.ar.trim()
        ? m.ar.trim()
        : (typeof m.text === 'string' ? m.text.trim() : '');
      if (!rawText) return;
      const ar = rawText.slice(0, 140);
      const detKey = (typeof m.key === 'string' && m.key.trim())
        ? m.key.trim().slice(0, 160)
        : (normAudioKey(ar) || ar);
      if (seenMistakes.has(detKey)) return;
      seenMistakes.add(detKey);
      const kind = typeof m.kind === 'string' && m.kind ? m.kind.slice(0, 40) : (typeof m.type === 'string' && m.type ? m.type.slice(0, 40) : 'drill');
      out.mistakes.push({
        key: detKey,
        text: ar,
        ar: ar,
        takhtiId: clampInt(m.takhtiId !== undefined ? m.takhtiId : m.takhti, 0, 29, 0),
        kind: kind,
        type: typeof m.type === 'string' && m.type ? m.type.slice(0, 40) : kind,
        hintUr: typeof m.hintUr === 'string' ? m.hintUr.slice(0, 220) : '',
        hintRo: typeof m.hintRo === 'string' ? m.hintRo.slice(0, 220) : '',
        hintEn: typeof m.hintEn === 'string' ? m.hintEn.slice(0, 220) : '',
        srsOk: clampInt(m.srsOk, 0, 20, 0),
        count: clampInt(m.count, 1, 999, 1),
        ts: Number(m.ts) || Date.now()
      });
    });

    if (src.quizBest && typeof src.quizBest === 'object' && !Array.isArray(src.quizBest)) {
      Object.keys(src.quizBest).forEach(function (k) {
        if (FORBID_KEYS.has(k) || k.length > 60) return;
        const entry = src.quizBest[k];
        if (entry && typeof entry === 'object') {
          const total = clampInt(entry.total, 1, 1000, 1);
          const score = clampInt(entry.score, 0, total, 0);
          const pct = entry.pct !== undefined ? clampInt(entry.pct, 0, 100, 0) : Math.min(100, Math.round((score / total) * 100));
          out.quizBest[k] = { score: score, total: total, pct: pct, ts: Number(entry.ts) || Date.now() };
        } else if (typeof entry === 'number') {
          const pct = clampInt(entry, 0, 100, 0);
          out.quizBest[k] = { score: pct, total: 100, pct: pct, ts: Date.now() };
        }
      });
    }

    out.xp = clampInt(src.xp, 0, 9999999, 0);
    out.streak = clampInt(src.streak, 0, 9999, 0);
    out.lastStudyDate = isValidIsoDate(src.lastStudyDate) ? src.lastStudyDate : null;

    if (src.profile && typeof src.profile === 'object') {
      out.profile = {
        student: typeof src.profile.student === 'string' ? src.profile.student.trim().slice(0, 80) : '',
        teacher: typeof src.profile.teacher === 'string' ? src.profile.teacher.trim().slice(0, 80) : '',
        madrasa: typeof src.profile.madrasa === 'string' ? src.profile.madrasa.trim().slice(0, 100) : ''
      };
    }

    return out;
  }

  function loadState() {
    try {
      const raw = window.localStorage ? window.localStorage.getItem(STORAGE_KEY) : null;
      if (raw) return sanitizeState(safeParseJson(raw));
      const aeRaw = window.localStorage ? window.localStorage.getItem('ae_state_v1') : null;
      const aeSt = safeParseJson(aeRaw);
      if (aeSt && typeof aeSt === 'object') {
        const seed = {};
        if (aeSt.lang === 'en' || aeSt.lang === 'ur') seed.lang = aeSt.lang;
        if (aeSt.theme === 'dark-luxury') seed.theme = 'theme-dark-luxury';
        else if (aeSt.theme === 'classic-light') seed.theme = 'theme-classic-light';
        else if (aeSt.theme === 'golden-glint') seed.theme = 'theme-noorani-parchment';
        return sanitizeState(seed);
      }
      return sanitizeState(null);
    } catch (_) {
      return sanitizeState(null);
    }
  }

  let state = loadState();
  runtime.activeTakhti = state.lastTakhti;
  runtime.activePage = state.lastPage;

  function saveState() {
    if (saveDebounceTimer) {
      clearTimeout(saveDebounceTimer);
      saveDebounceTimer = null;
    }
    try {
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch (_) {}
  }

  function debouncedSaveState() {
    if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
    saveDebounceTimer = setTimeout(saveState, 200);
  }

  function flushSaveState() {
    if (saveDebounceTimer) saveState();
  }

  function getTodayIso() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function getActiveStreak() {
    const raw = clampInt(state.streak, 0, 9999, 0);
    if (!raw || !state.lastStudyDate) return 0;
    const prevDay = isoDayNum(state.lastStudyDate);
    const curDay = isoDayNum(getTodayIso());
    if (prevDay === null || curDay === null) return 0;
    const diffDays = curDay - prevDay;
    if (diffDays > 1) return 0;
    return raw;
  }

  function touchStudyDate() {
    const today = getTodayIso();
    if (state.lastStudyDate === today) return;
    const prevDay = state.lastStudyDate ? isoDayNum(state.lastStudyDate) : null;
    const curDay = isoDayNum(today);
    if (prevDay !== null && curDay !== null) {
      const diffDays = curDay - prevDay;
      if (diffDays < 0) {
        state.streak = Math.max(1, state.streak || 0);
        saveState();
        return;
      }
      state.streak = diffDays === 1 ? (state.streak || 0) + 1 : 1;
    } else {
      state.streak = 1;
    }
    state.lastStudyDate = today;
    saveState();
  }

  function addXp(amount) {
    const n = parseInt(amount, 10);
    if (!n || n <= 0) return;
    state.xp = (state.xp || 0) + n;
    touchStudyDate();
    saveState();
  }

  function recordMistake(item) {
    if (!item) return;
    const isStr = typeof item === 'string';
    const rawAr = isStr
      ? item.trim()
      : String(item.ar || item.text || '').trim();
    if (!rawAr) return;

    const ar = rawAr.slice(0, 140);
    const normK = normAudioKey(ar) || ar;
    const key = (!isStr && typeof item.key === 'string' && item.key.trim())
      ? item.key.trim().slice(0, 160)
      : normK;

    if (!Array.isArray(state.mistakes)) state.mistakes = [];
    const idx = state.mistakes.findIndex(function (m) {
      if (!m) return false;
      const mNorm = normAudioKey(m.ar || m.text || '') || m.ar || m.text || '';
      return m.key === key || mNorm === normK;
    });

    const kind = (!isStr && (item.kind || item.type)) ? String(item.kind || item.type).slice(0, 40) : 'quiz';
    const type = (!isStr && (item.type || item.kind)) ? String(item.type || item.kind).slice(0, 40) : kind;

    if (idx >= 0) {
      const existing = state.mistakes.splice(idx, 1)[0];
      existing.key = existing.key || key;
      existing.text = ar;
      existing.ar = ar;
      existing.count = (existing.count || 1) + 1;
      existing.srsOk = 0;
      existing.ts = Date.now();
      if (!isStr) {
        if (item.takhtiId !== undefined) existing.takhtiId = clampInt(item.takhtiId, 0, 29, existing.takhtiId || 0);
        if (item.hintUr) existing.hintUr = String(item.hintUr).slice(0, 220);
        if (item.hintRo) existing.hintRo = String(item.hintRo).slice(0, 220);
        if (item.hintEn) existing.hintEn = String(item.hintEn).slice(0, 220);
      }
      state.mistakes.unshift(existing);
    } else {
      state.mistakes.unshift({
        key: key,
        text: ar,
        ar: ar,
        takhtiId: clampInt(!isStr ? (item.takhtiId !== undefined ? item.takhtiId : item.takhti) : undefined, 0, 29, runtime.activeTakhti || 0),
        kind: kind,
        type: type,
        hintUr: (!isStr && item.hintUr) ? String(item.hintUr).slice(0, 220) : '',
        hintRo: (!isStr && item.hintRo) ? String(item.hintRo).slice(0, 220) : '',
        hintEn: (!isStr && item.hintEn) ? String(item.hintEn).slice(0, 220) : '',
        srsOk: 0,
        count: 1,
        ts: Date.now()
      });
    }
    if (state.mistakes.length > MAX_MISTAKES) {
      state.mistakes.length = MAX_MISTAKES;
    }
    saveState();
  }

  function clearMistake(keyOrText) {
    if (!keyOrText || !Array.isArray(state.mistakes)) return false;
    const raw = String(keyOrText).trim();
    if (!raw) return false;
    const normTarget = normAudioKey(raw) || raw;
    const before = state.mistakes.length;
    state.mistakes = state.mistakes.filter(function (m) {
      if (!m) return false;
      const mNorm = normAudioKey(m.ar || m.text || '') || m.ar || m.text || '';
      return m.key !== raw && m.ar !== raw && m.text !== raw && mNorm !== normTarget;
    });
    if (state.mistakes.length !== before) {
      saveState();
      return true;
    }
    return false;
  }

  function saveQuizBest(key, score, total) {
    if (!key || typeof key !== 'string') return null;
    const cleanKey = key.trim().slice(0, 60);
    if (!cleanKey || FORBID_KEYS.has(cleanKey)) return null;
    const tot = clampInt(total, 1, 1000, 1);
    const sc = clampInt(score, 0, tot, 0);
    const pct = Math.min(100, Math.round((sc / tot) * 100));
    if (!state.quizBest || typeof state.quizBest !== 'object') state.quizBest = {};
    const prev = state.quizBest[cleanKey];
    const isBetter = !prev || pct > (prev.pct || 0) || (pct === (prev.pct || 0) && sc > (prev.score || 0));
    if (isBetter) {
      state.quizBest[cleanKey] = { score: sc, total: tot, pct: pct, ts: Date.now() };
      saveState();
    }
    return state.quizBest[cleanKey];
  }

  function getTakhtiQuizBest(takhtiId) {
    if (!state.quizBest || typeof state.quizBest !== 'object') return null;
    const id = Number(takhtiId);
    const keys = ['takhti_' + id, 'takhti-' + id, 't' + id, 'quiz_' + id, String(id)];
    for (let i = 0; i < keys.length; i++) {
      if (state.quizBest[keys[i]]) return state.quizBest[keys[i]];
    }
    return null;
  }

  function getTotalTakhtis() {
    const list = getCurriculum().takhtis;
    return (Array.isArray(list) && list.length) ? list.length : 29;
  }

  function isTakhtiCompleted(id) {
    return state.completedTakhtis.indexOf(Number(id)) !== -1;
  }

  function markTakhtiDone(id) {
    const num = parseInt(id, 10);
    const maxId = getTotalTakhtis();
    if (Number.isNaN(num) || num < 1 || num > maxId) return false;
    if (state.completedTakhtis.indexOf(num) === -1) {
      state.completedTakhtis.push(num);
      state.completedTakhtis.sort(function (a, b) { return a - b; });
      addXp(25);
      playSfx('complete');
      bridgeHaptic('success');
      saveState();
      updateProgressBar();
      if (isRailDockedNow()) syncDesktopRail();
      return true;
    }
    return false;
  }

  function toggleTakhtiComplete(id) {
    const num = parseInt(id, 10);
    const maxId = getTotalTakhtis();
    if (Number.isNaN(num) || num < 1 || num > maxId) return false;
    const idx = state.completedTakhtis.indexOf(num);
    let nowDone = false;
    if (idx >= 0) {
      state.completedTakhtis.splice(idx, 1);
      saveState();
      updateProgressBar();
      if (isRailDockedNow()) syncDesktopRail();
    } else {
      markTakhtiDone(num);
      nowDone = true;
    }
    showToast(nowDone
      ? tr('ماشاءاللہ! تختی مکمل ہو گئی (+۲۵ نکات)', 'MashaAllah! Takhti mukammal ho gayi (+25 XP)', 'MashaAllah! Lesson marked mastered (+25 XP)')
      : tr('تختی کی تکمیل ہٹا دی گئی', 'Takhti ki takmeel hata di gayi', 'Lesson mastery cleared')
    );
    return nowDone;
  }

  function isBookmarked(type, id) {
    const n = Number(id);
    return state.bookmarks.some(function (b) { return b.type === type && b.id === n; });
  }

  function toggleBookmark(type, id) {
    const n = Number(id);
    const idx = state.bookmarks.findIndex(function (b) { return b.type === type && b.id === n; });
    let added = false;
    if (idx >= 0) {
      state.bookmarks.splice(idx, 1);
    } else {
      state.bookmarks.unshift({ type: type, id: n });
      added = true;
    }
    saveState();
    bridgeHaptic('tick');
    showToast(added
      ? tr('نشانی محفوظ کر لی گئی', 'Nishani mehfooz kar li gayi', 'Bookmark saved')
      : tr('نشانی ہٹا دی گئی', 'Nishani hata di gayi', 'Bookmark removed')
    );
    return added;
  }

  function formatBookmarkLabel(bm) {
    if (!bm) return '';
    if (bm.type === 'page') {
      const po = getPageObj(bm.id);
      const pgPrefix = tr('صفحہ ' + toUrDigits(bm.id), 'Safha ' + bm.id, 'Page ' + bm.id);
      if (po && po.headingUr) {
        const heading = tx(po.headingUr).slice(0, 28);
        return pgPrefix + ': ' + heading;
      }
      return pgPrefix;
    }
    const tk = getTakhti(bm.id);
    if (!tk) return tr('تختی ' + toUrDigits(bm.id), 'Takhti ' + bm.id, 'Lesson ' + bm.id);
    const tkName = getTakhtiTitle(tk);
    if (tk.isAppendix) {
      return tr('ضمیمہ: ' + tkName, 'Zamimah: ' + tkName, 'Bonus: ' + tkName);
    }
    return tr('تختی ' + tk.numUr + ': ' + tkName, 'Takhti ' + tk.id + ': ' + tkName, 'Lesson ' + tk.id + ': ' + tkName);
  }

  // --------------------------------------------------------------------------
  // 2. Native Bridges & Web Audio SFX
  // --------------------------------------------------------------------------
  function bridgeHaptic(kind) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.haptic === 'function') {
        window.AndroidBridge.haptic(kind || 'tick');
        return;
      }
      if (window.webkit && window.webkit.messageHandlers) {
        if (window.webkit.messageHandlers.haptic) {
          window.webkit.messageHandlers.haptic.postMessage(kind || 'tick');
          return;
        }
        if (window.webkit.messageHandlers.myquranIOS) {
          window.webkit.messageHandlers.myquranIOS.postMessage({ action: 'haptic', kind: kind || 'tick' });
          return;
        }
      }
      if (navigator.vibrate) {
        navigator.vibrate(kind === 'success' ? [18, 40, 22] : 12);
      }
    } catch (_) {}
  }

  function bridgeSystemBar(hex, isLight) {
    try {
      const mc = document.querySelector('meta[name="theme-color"]');
      if (mc) mc.setAttribute('content', hex);
      const sb = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
      if (sb) sb.setAttribute('content', isLight ? 'default' : 'black-translucent');
      if (window.AndroidBridge && typeof window.AndroidBridge.setSystemBarColors === 'function') {
        window.AndroidBridge.setSystemBarColors(hex, !!isLight);
      } else if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.myquranIOS) {
        window.webkit.messageHandlers.myquranIOS.postMessage({
          action: 'setSystemBarColors',
          hexColor: hex,
          isLight: !!isLight
        });
      }
    } catch (_) {}
  }

  function bridgeSpeakArabic(text, rate) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.speakArabic === 'function') {
        window.AndroidBridge.speakArabic(text, rate || 1.0);
        return true;
      }
      if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.myquranIOS) {
        window.webkit.messageHandlers.myquranIOS.postMessage({
          action: 'speakArabic',
          text: text,
          rate: rate || 1.0
        });
        return true;
      }
    } catch (_) {}
    return false;
  }

  function suspendSfxCtx() {
    if (sfxSuspendTimer) {
      clearTimeout(sfxSuspendTimer);
      sfxSuspendTimer = null;
    }
    if (sfxCtx && sfxCtx.state === 'running') {
      try {
        sfxCtx.suspend().catch(function () {});
      } catch (_) {}
    }
  }

  function teardownPractice() {
    try {
      if (window.NooraniPractice && typeof window.NooraniPractice.teardown === 'function') {
        window.NooraniPractice.teardown();
      }
      if (window.QAIDA_PRACTICE && typeof window.QAIDA_PRACTICE.teardown === 'function') {
        window.QAIDA_PRACTICE.teardown();
      }
    } catch (_) {}
  }

  function playSfx(kind) {
    if (!state.sfx) return;
    const k = kind === 'ok'
      ? 'correct'
      : (kind === 'err' ? 'wrong' : (kind === 'win' ? 'celebrate' : kind));
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sfxCtx) sfxCtx = new AC();
      if (sfxCtx.state === 'suspended') sfxCtx.resume().catch(function () {});
      if (sfxSuspendTimer) {
        clearTimeout(sfxSuspendTimer);
        sfxSuspendTimer = null;
      }
      const now = sfxCtx.currentTime;
      const osc = sfxCtx.createOscillator();
      const gain = sfxCtx.createGain();
      osc.connect(gain);
      gain.connect(sfxCtx.destination);
      let durMs = 60;
      if (k === 'celebrate') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        osc.start(now);
        osc.stop(now + 0.35);
        durMs = 350;
      } else if (k === 'correct' || k === 'complete') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(k === 'correct' ? 587.33 : 523.25, now);
        osc.frequency.exponentialRampToValueAtTime(k === 'correct' ? 783.99 : 880, now + 0.16);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
        durMs = 250;
      } else if (k === 'wrong') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(175, now + 0.14);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
        durMs = 170;
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(k === 'flip' ? 420 : 520, now);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        osc.start(now);
        osc.stop(now + 0.06);
        durMs = 60;
      }
      sfxSuspendTimer = setTimeout(suspendSfxCtx, durMs + 800);
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // 3. Strict Single-Language Helpers (ur | ro | en) & Script Segregation
  // --------------------------------------------------------------------------
  function escHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const UR_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  function toUrDigits(v) {
    return String(v === null || v === undefined ? '' : v).replace(/\d/g, function (d) {
      return UR_DIGITS[Number(d)];
    });
  }

  function toAsciiDigits(v) {
    return String(v === null || v === undefined ? '' : v).replace(/[\u06F0-\u06F9\u0660-\u0669]/g, function (ch) {
      const code = ch.charCodeAt(0);
      return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
    });
  }

  function numLabel(n) {
    return state.lang === 'ur' ? toUrDigits(n) : toAsciiDigits(n);
  }

  function ratioHtml(a, b, spaced) {
    const sep = spaced ? ' / ' : '/';
    return '<span class="nq-ratio-num" dir="ltr">' + escHtml(numLabel(a) + sep + numLabel(b)) + '</span>';
  }

  function previewSlice(str, maxLen) {
    const s = String(str || '').trim();
    if (s.length <= maxLen) return s;
    let cut = s.slice(0, maxLen);
    const sp = cut.lastIndexOf(' ');
    if (sp > Math.floor(maxLen * 0.5)) cut = cut.slice(0, sp);
    else cut = cut.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]+$/, '');
    return cut.replace(/[\s,،؛(\-]+$/, '') + '...';
  }

  function formatTipPreviewHtml(text) {
    if (!text) return '';
    return formatMixedHtml(previewSlice(text, 90)).replace(/\s+(?:data-speak="[^"]*"|tabindex="0")/g, '');
  }

  function langCls() {
    return state.lang === 'ur' ? 'ur' : (state.lang === 'ro' ? 'ro' : 'en');
  }

  function langAttrs() {
    if (state.lang === 'ur') return 'lang="ur" dir="rtl"';
    if (state.lang === 'ro') return 'lang="ur-Latn" dir="ltr"';
    return 'lang="en" dir="ltr"';
  }

  // Strict single-language plain text helper (supports 2-arg fallback: tr(ur, en))
  function tr(ur, ro, en) {
    const u = ur === null || ur === undefined ? '' : String(ur);
    const hasThird = en !== undefined;
    const r = ro === null || ro === undefined ? '' : String(ro);
    const e = hasThird ? (en === null || en === undefined ? '' : String(en)) : r;
    if (state.lang === 'ur') return u;
    if (state.lang === 'ro') return r || e || u;
    return e || r || u;
  }

  // Strict single-language HTML span helper (single script only)
  function trHtml(ur, ro, en, extraCls) {
    const text = tr(ur, ro, en);
    const cls = extraCls ? (' ' + extraCls) : '';
    if (state.lang === 'ur') return '<span class="ur' + cls + '" lang="ur" dir="rtl">' + escHtml(text) + '</span>';
    if (state.lang === 'ro') return '<span class="ro' + cls + '" lang="ur-Latn" dir="ltr">' + escHtml(text) + '</span>';
    return '<span class="en' + cls + '" lang="en" dir="ltr">' + escHtml(text) + '</span>';
  }

  let i18nNormCache = null;
  function getI18nMap() {
    if (i18nNormCache) return i18nNormCache;
    const guides = window.QAIDA_CHAPTER_GUIDES;
    if (!guides || !guides.i18n) return null;
    const map = Object.create(null);
    Object.keys(guides.i18n).forEach(function (k) {
      map[k] = guides.i18n[k];
      const norm = k.replace(/\s+/g, ' ').trim();
      if (!map[norm]) map[norm] = guides.i18n[k];
    });
    i18nNormCache = map;
    return map;
  }

  function lookupI18n(raw) {
    if (!raw) return null;
    const map = getI18nMap();
    if (!map) return null;
    const s = String(raw);
    if (map[s]) return map[s];
    const norm = s.replace(/\s+/g, ' ').trim();
    if (map[norm]) return map[norm];
    return null;
  }

  function smartFallbackTranslate(urText) {
    let s = String(urText || '').trim();
    if (!s) return '';
    // Handle common Hardoi page/takhti/para references if absent from i18n
    s = s.replace(/صفحہ\s*([۰-۹٠-٩0-9]+)/g, function (_, d) {
      return state.lang === 'ro' ? ('Safha ' + toAsciiDigits(d)) : ('Page ' + toAsciiDigits(d));
    });
    s = s.replace(/تختی\s*(?:نمبر)?\s*([۰-۹٠-٩0-9]+)/g, function (_, d) {
      return state.lang === 'ro' ? ('Takhti ' + toAsciiDigits(d)) : ('Lesson ' + toAsciiDigits(d));
    });
    s = s.replace(/پ\s*([۰-۹٠-٩0-9]+)\s*ع\s*([۰-۹٠-٩0-9]+)/g, function (_, p, r) {
      return 'Para ' + toAsciiDigits(p) + ' Ruku ' + toAsciiDigits(r);
    });
    s = s.replace(/\(بقیہ\)/g, state.lang === 'ro' ? '(Baqiyah)' : '(cont.)');
    return toAsciiDigits(s);
  }

  function tx(urSource) {
    if (!urSource) return '';
    const raw = String(urSource);
    if (state.lang === 'ur') return raw;

    const entry = lookupI18n(raw);
    if (entry) {
      if (state.lang === 'ro') return entry.ro || entry.en || raw;
      return entry.en || entry.ro || raw;
    }

    if (raw.indexOf('\n') !== -1) {
      return raw.split('\n').map(function (ln) {
        const sub = lookupI18n(ln);
        if (sub) return state.lang === 'ro' ? (sub.ro || sub.en || ln) : (sub.en || sub.ro || ln);
        return smartFallbackTranslate(ln);
      }).join('\n');
    }

    return smartFallbackTranslate(raw);
  }

  const URDU_ONLY_RE = /[\u0679\u067E\u0686\u0688\u0691\u0698\u06A9\u06AF\u06BA\u06BE\u06C1-\u06C3\u06D2\u06D3]/;
  const TASHKEEL_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
  const ARABIC_BASE_RE = /[\u0621-\u063A\u0641-\u064A\u0671\u06CC]/g;
  const URDU_TASHKEEL_EXEMPT = /^(اِس|اِن|اُن|اِسی|اِسے|مُعلمین|مُعلم|مدِّ|قُرب|اِبتدا|مُتَعَلِّق|حُروف|مُفردات|سِرا|مُتَّصل|مُنفصل)$/;
  const ARABIC_INLINE_RUN_RE = /([\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+(?:[ \u00A0]+[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+)*)/g;

  function isVowelledArabicToken(tok) {
    if (!tok || URDU_ONLY_RE.test(tok)) return false;
    if (URDU_TASHKEEL_EXEMPT.test(tok)) return false;
    if (/[A-Za-z0-9۰-۹٠-٩]/.test(tok)) return false;
    if (/[\u0640\u06D6-\u06ED]/.test(tok)) return true;
    const marks = tok.match(TASHKEEL_RE);
    if (!marks || !marks.length) return false;
    const bases = tok.match(ARABIC_BASE_RE);
    if (!bases) return true;
    if (marks.length === 1 && bases.length > 3) return false;
    return true;
  }

  function fmtUr(text) {
    if (!text) return '';
    return String(text).split('\n').map(function (line) {
      const parts = line.split(/([\s،۔():؛«»[\]"]+)/);
      const out = [];
      let run = [];

      function flushRun() {
        if (!run.length) return;
        let tail = '';
        while (run.length && /^\s+$/.test(run[run.length - 1])) {
          tail = run.pop() + tail;
        }
        const phrase = run.join('');
        run = [];
        if (phrase) {
          ARABIC_BASE_RE.lastIndex = 0;
          const hasBase = ARABIC_BASE_RE.test(phrase);
          const cleanSpeak = normAudioKey(phrase);
          if (hasBase && cleanSpeak) {
            out.push(
              '<bdi class="ar-inline" lang="ar" dir="rtl" data-speak="' + escHtml(cleanSpeak) + '" tabindex="0">' +
              escHtml(phrase) + '</bdi>'
            );
          } else {
            out.push('<bdi class="ar-inline" lang="ar" dir="rtl">' + escHtml(phrase) + '</bdi>');
          }
        }
        if (tail) out.push(escHtml(tail));
      }

      for (let i = 0; i < parts.length; i++) {
        const tok = parts[i];
        if (!tok) continue;
        if (/^\s+$/.test(tok)) {
          if (run.length) run.push(tok);
          else out.push(escHtml(tok));
        } else if (/^[،۔():؛«»[\]"]+$/.test(tok)) {
          flushRun();
          out.push(escHtml(tok));
        } else if (isVowelledArabicToken(tok)) {
          run.push(tok);
        } else {
          flushRun();
          out.push(escHtml(tok));
        }
      }
      flushRun();
      return out.join('');
    }).join('<br>');
  }

  function wrapArabicInLatin(text) {
    if (!text) return '';
    return String(text).split('\n').map(function (line) {
      let out = '';
      let lastIdx = 0;
      ARABIC_INLINE_RUN_RE.lastIndex = 0;
      let m;
      while ((m = ARABIC_INLINE_RUN_RE.exec(line)) !== null) {
        if (m.index > lastIdx) {
          out += escHtml(line.slice(lastIdx, m.index));
        }
        const seg = m[0];
        ARABIC_BASE_RE.lastIndex = 0;
        const hasBase = ARABIC_BASE_RE.test(seg);
        const cleanSpeak = normAudioKey(seg);
        if (hasBase && cleanSpeak) {
          out += '<bdi class="ar-inline" lang="ar" dir="rtl" data-speak="' + escHtml(cleanSpeak) + '" tabindex="0">' +
            escHtml(seg) + '</bdi>';
        } else {
          out += '<bdi class="ar-inline" lang="ar" dir="rtl">' + escHtml(seg) + '</bdi>';
        }
        lastIdx = m.index + seg.length;
      }
      if (lastIdx < line.length) {
        out += escHtml(line.slice(lastIdx));
      }
      return out;
    }).join('<br>');
  }

  function formatMixedHtml(text) {
    if (!text) return '';
    return state.lang === 'ur' ? fmtUr(text) : wrapArabicInLatin(text);
  }

  function txHtml(urSource) {
    if (!urSource) return '';
    if (state.lang === 'ur') return fmtUr(urSource);
    return wrapArabicInLatin(tx(urSource));
  }

  // Exact match to compile_qaida_data.py norm_audio_key
  function normAudioKey(s) {
    if (!s) return '';
    return String(s)
      .trim()
      .replace(/[○❖•۔،\u060D؀؎؂()[\]۱-۹0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // --------------------------------------------------------------------------
  // 4. Data Accessors, O(1) Lookup Maps, Phonetic Hints, & Tajweed Rendering
  // --------------------------------------------------------------------------
  function hydrateCurriculumOnce() {
    if (curriculumHydrated) return;
    curriculumHydrated = true;
    try {
      if (
        window.QAIDA_CURRICULUM &&
        typeof window.QAIDA_CURRICULUM.hydrateFromPages === 'function' &&
        window.QAIDA_PAGES
      ) {
        window.QAIDA_CURRICULUM.hydrateFromPages(window.QAIDA_PAGES);
      }
    } catch (_) {}
  }

  function ensureLookupMaps() {
    hydrateCurriculumOnce();
    if (!takhtiByIdMap && window.QAIDA_CURRICULUM && Array.isArray(window.QAIDA_CURRICULUM.takhtis)) {
      takhtiByIdMap = new Map();
      window.QAIDA_CURRICULUM.takhtis.forEach(function (tk) {
        if (tk && tk.id !== undefined) takhtiByIdMap.set(Number(tk.id), tk);
      });
    }
    if (!pageByNumMap && window.QAIDA_PAGES && Array.isArray(window.QAIDA_PAGES.pages)) {
      pageByNumMap = new Map();
      window.QAIDA_PAGES.pages.forEach(function (p) {
        if (p && p.page !== undefined) pageByNumMap.set(Number(p.page), p);
      });
    }
  }

  function getCurriculum() {
    hydrateCurriculumOnce();
    return window.QAIDA_CURRICULUM || {
      stages: [], takhtis: [], handbookPages: [], letters: [], makharij: [], contrastPairs: [], rasmulKhat: [], waqfSigns: []
    };
  }

  function getPagesData() {
    return window.QAIDA_PAGES || { meta: { totalPages: 56, pdfPath: 'book/noorani-qaida-hardoi.pdf' }, pages: [] };
  }

  function getChapterGuide(tid) {
    const g = window.QAIDA_CHAPTER_GUIDES;
    if (!g || !g.chapters) return null;
    return g.chapters[Number(tid)] || g.chapters[String(tid)] || null;
  }

  function getTakhti(id) {
    ensureLookupMaps();
    const num = Number(id);
    if (takhtiByIdMap) return takhtiByIdMap.get(num) || null;
    return (getCurriculum().takhtis || []).find(function (tk) { return tk.id === num; }) || null;
  }

  function getTakhtiTitle(tk) {
    if (!tk) return '';
    const ch = getChapterGuide(tk.id);
    const titleRo = tk.titleRo || (ch && ch.titleRo) || tk.titleEn;
    return tr(tk.titleUr, titleRo, tk.titleEn);
  }

  function getTakhtiGoal(tk) {
    if (!tk) return '';
    const ch = getChapterGuide(tk.id);
    const goalRo = tk.goalRo || (ch && ch.goalRo) || tk.goalEn;
    return tr(tk.goalUr, goalRo, tk.goalEn);
  }

  function getPageObj(pageNum) {
    ensureLookupMaps();
    const num = Number(pageNum);
    if (pageByNumMap) return pageByNumMap.get(num) || null;
    return (getPagesData().pages || []).find(function (p) { return p.page === num; }) || null;
  }

  function getPhonetic(ar, takhtiId, opts) {
    if (!ar || !window.QaidaPhonetic || typeof window.QaidaPhonetic.toPhonetic !== 'function') return '';
    try {
      return window.QaidaPhonetic.toPhonetic(ar, takhtiId || 0, state.lang, opts || {}) || '';
    } catch (_) {
      return '';
    }
  }

  function cellPhonHtml(ar, takhtiId, opts) {
    if (!state.showPhonetic || state.lang === 'ur' || !ar) return '';
    const phon = getPhonetic(ar, takhtiId, opts);
    if (!phon) return '';
    return '<span class="nq-cell-phon" lang="ur-Latn" dir="ltr">' + escHtml(phon) + '</span>';
  }

  let letterIndexCache = null;
  function getLetterInfo(ch) {
    if (!ch) return null;
    if (!letterIndexCache) {
      letterIndexCache = Object.create(null);
      (getCurriculum().letters || []).forEach(function (l) {
        letterIndexCache[l.ar] = l;
        if (l.ar === 'ا') {
          letterIndexCache['آ'] = l;
          letterIndexCache['ٱ'] = l;
        }
        if (l.ar === 'ء') {
          letterIndexCache['أ'] = l;
          letterIndexCache['إ'] = l;
          letterIndexCache['ؤ'] = l;
          letterIndexCache['ئ'] = l;
        }
        if (l.ar === 'ت') {
          letterIndexCache['ة'] = l;
        }
        if (l.ar === 'ی') {
          letterIndexCache['ي'] = l;
          letterIndexCache['ے'] = l;
          letterIndexCache['ى'] = l;
        }
        if (l.ar === 'ك') letterIndexCache['ک'] = l;
        if (l.ar === 'ه') {
          letterIndexCache['ہ'] = l;
          letterIndexCache['ھ'] = l;
        }
      });
    }
    const clean = String(ch).replace(/[\u200C\u200D\u0640\s]/g, '');
    if (letterIndexCache[clean]) return letterIndexCache[clean];
    const baseOnly = clean.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
    return letterIndexCache[baseOnly] || null;
  }

  function getLocalizedLetterName(ar, fallbackUr) {
    const li = getLetterInfo(ar);
    if (state.lang === 'ur') {
      return fallbackUr || (li && li.nameUr) || ar || '';
    }
    if (state.lang === 'ro') {
      if (li && (li.nameRo || li.tr)) return li.nameRo || li.tr;
    } else if (li && li.tr) {
      return li.tr;
    }
    if (window.QaidaPhonetic && typeof window.QaidaPhonetic.getLetterName === 'function') {
      return window.QaidaPhonetic.getLetterName(ar);
    }
    return fallbackUr || ar || '';
  }

  function renderArabicText(ar, useTajweed) {
    if (!ar) return '';
    if (useTajweed && state.tajweed && window.TajweedEngine && typeof window.TajweedEngine.renderText === 'function') {
      try {
        return window.TajweedEngine.renderText(ar, { enabled: true });
      } catch (_) {}
    }
    return escHtml(ar);
  }

  function detectTajweedRules(ar) {
    if (!ar || !window.TajweedEngine || typeof window.TajweedEngine.renderText !== 'function') return [];
    try {
      const html = window.TajweedEngine.renderText(ar, { enabled: true });
      const matches = html.match(/tj-[a-z0-9-]+/g);
      if (!matches || !matches.length) return [];
      const seen = new Set();
      const rules = [];
      matches.forEach(function (cls) {
        if (seen.has(cls)) return;
        seen.add(cls);
        const info = window.TajweedEngine.getRuleInfo(cls);
        if (info) rules.push(info);
      });
      return rules;
    } catch (_) {
      return [];
    }
  }

  // Compound letter coloring & Hardoi stripe rendering (100% cursive-joining & Lam-Alif ligature safe)
  function renderCompoundHtml(cell) {
    const ar = cell.ar || '';
    if (!ar) return '';
    const mode = state.compoundMode || 'color';
    if (mode === 'plain') return escHtml(ar);

    const COMBINING_MARK_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;
    const ALIF_RE = /[اأإآٱ]/;
    const chars = Array.from(ar);
    const striped = Array.isArray(cell.striped) ? cell.striped : null;

    // Group combining marks onto their base letter and keep mandatory Lam-Alif (لا) atomic
    const clusters = [];
    let basePos = 0;
    for (let i = 0; i < chars.length; ) {
      const ch = chars[i];
      if (/\s/.test(ch)) {
        clusters.push({ text: ch, isSpace: true, baseIndices: [] });
        i++;
        continue;
      }
      if (COMBINING_MARK_RE.test(ch)) {
        if (clusters.length && !clusters[clusters.length - 1].isSpace) {
          clusters[clusters.length - 1].text += ch;
        } else {
          clusters.push({ text: ch, isSpace: false, baseIndices: [basePos++] });
        }
        i++;
        continue;
      }
      let txt = ch;
      const bIdx = [basePos++];
      i++;
      while (i < chars.length && COMBINING_MARK_RE.test(chars[i])) {
        txt += chars[i++];
      }
      if (ch === 'ل' && i < chars.length && ALIF_RE.test(chars[i])) {
        txt += chars[i++];
        bIdx.push(basePos++);
        while (i < chars.length && COMBINING_MARK_RE.test(chars[i])) {
          txt += chars[i++];
        }
      }
      clusters.push({ text: txt, isSpace: false, baseIndices: bIdx, isLamAlif: bIdx.length === 2 });
    }

    if (mode === 'stripe') {
      let cIdx = 0;
      return clusters.map(function (cl) {
        if (cl.isSpace) return cl.text;
        const idx = cIdx++;
        if (cl.isLamAlif && striped) {
          if (striped[cl.baseIndices[0]]) {
            return '<span class="cp-stripe">' + escHtml(cl.text) + '</span>';
          }
          if (striped[cl.baseIndices[1]]) {
            return '<span class="cp-stripe-alt">' + escHtml(cl.text) + '</span>';
          }
          return escHtml(cl.text);
        }
        const isStriped = striped ? !!striped[cl.baseIndices[0]] : (idx % 2 === 1);
        return isStriped
          ? '<span class="cp-stripe">' + escHtml(cl.text) + '</span>'
          : escHtml(cl.text);
      }).join('');
    }

    let colorIdx = 0;
    return clusters.map(function (cl) {
      if (cl.isSpace) return cl.text;
      const cls = 'cp-' + (colorIdx % 4);
      colorIdx++;
      return '<span class="' + cls + '">' + escHtml(cl.text) + '</span>';
    }).join('');
  }

  // --------------------------------------------------------------------------
  // 5. Unified Studio Audio, Qari Attribution, Hijje Mode & Teacher Engine
  // --------------------------------------------------------------------------
  function formatAudioPath(val) {
    if (!val || typeof val !== 'string') return null;
    if (/^https?:\/\//i.test(val) || val.indexOf('../audio/qaida/') === 0) return val;
    var clean = val.replace(/^\.?\/*audio\/(?:qaida\/)?/, '');
    if (clean.indexOf('.mp3') === -1) clean += '.mp3';
    return '../audio/qaida/' + clean;
  }

  function resolveBookPageWebp(pObj, pageNum) {
    const raw = (pObj && pObj.webp) ? String(pObj.webp) : ('page-' + String(pageNum).padStart(2, '0') + '.webp');
    if (/^https?:\/\//i.test(raw) || raw.indexOf('../art/qaida_pages/') === 0) return raw;
    const file = raw.replace(/^.*\/(page-\d+\.webp)$/i, '$1').replace(/^book_pages\//i, '');
    return '../art/qaida_pages/' + file;
  }

  function lookupHashInMap(map, rawText) {
    if (!map || !rawText) return null;
    const key = normAudioKey(rawText);
    if (!key) return null;
    if (map[key]) return map[key];

    const stripped = key.replace(/[\u200C\u200D\u0640]/g, '').trim();
    if (stripped && map[stripped]) return map[stripped];

    const canonical = stripped
      .replace(/[\u06DF\u06E0]/g, '\u06E1')
      .replace(/([\u064B-\u0650\u0670])\u0651/g, '\u0651$1')
      .replace(/[يےى]/g, 'ی')
      .replace(/ک/g, 'ك')
      .replace(/[ہھ]/g, 'ه')
      .replace(/ٱ/g, 'ا')
      .replace(/\u0652\u06E2/g, '\u06E2\u0652');
    if (canonical && map[canonical]) return map[canonical];

    const sifrAlt = canonical.replace(/\u06E1/g, '\u06DF');
    if (sifrAlt && sifrAlt !== canonical && map[sifrAlt]) return map[sifrAlt];

    const taVariant = canonical.replace(/ة/g, 'ت');
    if (taVariant && taVariant !== canonical && map[taVariant]) return map[taVariant];

    const iqlabSwap = canonical.replace(/\u06E2\u0652/g, '\u0652\u06E2');
    if (iqlabSwap && iqlabSwap !== canonical && map[iqlabSwap]) return map[iqlabSwap];

    if (Array.from(canonical).length <= 2) {
      const ltr = getLetterInfo(canonical) || getLetterInfo(stripped);
      if (ltr) {
        if (map[ltr.ar]) return map[ltr.ar];
        if (ltr.nameAr && map[ltr.nameAr]) return map[ltr.nameAr];
        const nm = normAudioKey(ltr.nameAr || '');
        if (nm && map[nm]) return map[nm];
      }
    }
    return null;
  }

  function getQariLabelForHash(hash) {
    if (!hash || !window.QAIDA_AUDIO_QARI) return '';
    const cleanHash = String(hash).replace(/^audio\//, '').replace(/\.mp3$/i, '');
    const qKey = window.QAIDA_AUDIO_QARI[hash] || window.QAIDA_AUDIO_QARI[cleanHash];
    if (!qKey) return '';
    const labels = window.QAIDA_AUDIO_QARI_LABELS;
    if (labels && labels[qKey]) {
      const entry = labels[qKey];
      if (typeof entry === 'string') return entry;
      return entry[state.lang] || entry.en || entry.ro || entry.ur || '';
    }
    return '';
  }

  function resolveAudioEntry(rawText, modeOpt) {
    const mode = modeOpt || state.audioMode || 'rawaan';
    if (mode === 'hijje' && window.QAIDA_AUDIO_HIJJE_MAP) {
      const hHash = lookupHashInMap(window.QAIDA_AUDIO_HIJJE_MAP, rawText);
      if (hHash) {
        return {
          url: formatAudioPath(hHash),
          hash: hHash,
          qariLabel: getQariLabelForHash(hHash),
          isHijje: true
        };
      }
    }
    const hash = lookupHashInMap(window.QAIDA_AUDIO_MAP, rawText);
    if (!hash) return null;
    return {
      url: formatAudioPath(hash),
      hash: hash,
      qariLabel: getQariLabelForHash(hash),
      isHijje: false
    };
  }

  function resolveAudioUrl(rawText, modeOpt) {
    const entry = resolveAudioEntry(rawText, modeOpt);
    return entry ? entry.url : null;
  }

  function takhtiHasHijje(tk) {
    if (!tk || !window.QAIDA_AUDIO_HIJJE_MAP) return false;
    if (takhtiHijjeCache.has(tk.id)) return takhtiHijjeCache.get(tk.id);
    const map = window.QAIDA_AUDIO_HIJJE_MAP;
    let found = false;
    const blocks = tk.blocks || [];
    for (let i = 0; i < blocks.length && !found; i++) {
      const b = blocks[i];
      if (!b) continue;
      if (b.rows && Array.isArray(b.rows)) {
        for (let r = 0; r < b.rows.length && !found; r++) {
          const row = b.rows[r];
          if (Array.isArray(row)) {
            for (let c = 0; c < row.length && !found; c++) {
              const cell = row[c];
              const ar = typeof cell === 'string' ? cell : (cell && (cell.ar || cell.tanween || cell.written));
              if (ar && lookupHashInMap(map, ar)) found = true;
            }
          } else if (row && Array.isArray(row.items)) {
            for (let c = 0; c < row.items.length && !found; c++) {
              const it = row.items[c];
              const ar = typeof it === 'string' ? it : (it && it.ar);
              if (ar && lookupHashInMap(map, ar)) found = true;
            }
          }
        }
      }
    }
    takhtiHijjeCache.set(tk.id, found);
    return found;
  }

  function renderAudioEqHtml(isPlaying) {
    if (window.QAIDA_VISUALS && typeof window.QAIDA_VISUALS.renderAudioEqSvg === 'function') {
      try {
        const html = window.QAIDA_VISUALS.renderAudioEqSvg(!!isPlaying);
        if (html) return html;
      } catch (_) {}
    }
    const h = isPlaying ? [14, 9, 16, 11, 13] : [4, 4, 4, 4, 4];
    return '<svg viewBox="0 0 22 18" width="22" height="18" aria-hidden="true">' +
      h.map(function (barH, idx) {
        const x = 1 + idx * 4.4;
        const y = 17 - barH;
        return '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="2.6" height="' + barH + '" rx="1.3" fill="currentColor"' +
          (isPlaying ? ' opacity="0.9"' : ' opacity="0.38"') + '/>';
      }).join('') +
    '</svg>';
  }

  function clearPlayingHighlight() {
    if (activePlayEl) {
      activePlayEl.classList.remove('is-playing');
      activePlayEl = null;
    }
  }

  function updateAudioBar(opts) {
    const bar = document.getElementById('nq-audio-bar');
    if (!bar) return;
    if (opts && opts.hide) {
      bar.hidden = true;
      document.body.classList.remove('has-audio-bar');
      return;
    }
    bar.hidden = false;
    document.body.classList.add('has-audio-bar');

    const arEl = document.getElementById('nq-ab-ar');
    const metaEl = document.getElementById('nq-ab-meta');
    const qariEl = document.getElementById('nq-ab-qari');
    const eqEl = document.getElementById('nq-ab-eq');
    const speedBtn = document.getElementById('nq-ab-speed');
    const repBtn = document.getElementById('nq-ab-repeat');
    const playBtn = document.getElementById('nq-ab-play');
    const stopBtn = document.getElementById('nq-ab-stop');
    const detailBtn = document.getElementById('nq-ab-detail');
    const detailLbl = document.getElementById('nq-ab-detail-lbl');

    const isPaused = audioPaused || (autoRecite.active && autoRecite.paused);

    if (arEl && opts && opts.ar !== undefined) arEl.textContent = opts.ar;
    if (metaEl && opts && opts.meta !== undefined) {
      runtime.currentAudioMeta = opts.meta;
      metaEl.textContent = opts.meta;
    }
    if (opts && opts.qari !== undefined) {
      runtime.currentAudioQari = opts.qari || '';
    }
    if (qariEl) {
      if (runtime.currentAudioQari) {
        qariEl.textContent = runtime.currentAudioQari;
        qariEl.hidden = false;
      } else {
        qariEl.textContent = '';
        qariEl.hidden = true;
      }
    }
    if (eqEl) {
      eqEl.innerHTML = renderAudioEqHtml(!isPaused);
    }
    if (speedBtn) {
      const sp = state.audioSpeed || 1.0;
      speedBtn.textContent = sp === 1 ? '1x' : sp + 'x';
      speedBtn.setAttribute('aria-label', tr('رفتار', 'Raftar', 'Speed'));
    }
    if (repBtn) {
      const rp = state.audioRepeat || 1;
      const isLoop = rp === 'loop';
      const isMulti = isLoop || Number(rp) > 1;
      repBtn.setAttribute('aria-pressed', isMulti ? 'true' : 'false');
      repBtn.setAttribute('aria-label', tr('دہرائی', 'Dohrai', 'Repeat'));
      repBtn.innerHTML = '<span class="msr" aria-hidden="true">' + (isLoop ? 'all_inclusive' : 'repeat') + '</span>' +
        (!isLoop && Number(rp) > 1 ? '<span style="font-size:11px;margin-inline-start:2px">' + numLabel(rp) + '</span>' : '');
    }
    if (playBtn) {
      playBtn.innerHTML = '<span class="msr" aria-hidden="true">' + (isPaused ? 'play_arrow' : 'pause') + '</span>';
      playBtn.setAttribute('aria-label', isPaused
        ? tr('چلائیں', 'Chalayein', 'Play')
        : tr('روکیں', 'Rokein', 'Pause'));
    }
    if (stopBtn) {
      stopBtn.setAttribute('aria-label', tr('بند کریں', 'Band Karein', 'Stop'));
    }
    if (detailBtn) {
      detailBtn.setAttribute('aria-label', tr('تفصیل دیکھیں', 'Tafseel Dekhein', 'Inspect details'));
    }
    if (detailLbl) {
      detailLbl.textContent = tr('تفصیل', 'Tafseel', 'Inspect');
    }
  }

  function updateAutoReciteButtons() {
    document.querySelectorAll('[data-action="toggle-auto-recite"]').forEach(function (btn) {
      const active = autoRecite.active;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      const isCompact = btn.classList.contains('nq-focus-play-btn');
      const ico = btn.querySelector('.msr');
      if (ico) ico.textContent = isCompact ? (active ? 'stop' : 'play_arrow') : (active ? 'stop_circle' : 'play_circle');
      if (isCompact) {
        const ariaTxt = active ? tr('تلاوت بند کریں', 'Tilawat Band Karein', 'Stop Play All') : tr('سب سنیں', 'Sab Sunein', 'Play All');
        btn.setAttribute('aria-label', ariaTxt);
        btn.setAttribute('title', ariaTxt);
      }
      const lbl = btn.querySelector('.nq-ar-lbl');
      if (lbl) {
        lbl.innerHTML = active
          ? trHtml('بند کریں', 'Band Karein', 'Stop')
          : trHtml('سب سنیں', 'Sab Sunein', 'Play All');
      }
    });
  }

  function stopAudio(hideBar) {
    audioGen++;
    audioPaused = false;
    audioHasActiveClip = false;
    if (audioTimer) {
      clearTimeout(audioTimer);
      audioTimer = null;
    }
    autoRecite.active = false;
    autoRecite.paused = false;
    autoRecite.items = [];
    autoRecite.index = 0;
    try {
      audioEl.onended = null;
      audioEl.onerror = null;
      audioEl.pause();
      audioEl.currentTime = 0;
    } catch (_) {}
    if (mirrorAudio) {
      try { mirrorAudio.pause(); mirrorAudio.currentTime = 0; } catch (_) {}
    }
    try {
      if (window.QAIDA_LAB && typeof window.QAIDA_LAB.stopSequence === 'function') {
        window.QAIDA_LAB.stopSequence();
      }
    } catch (_) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.abandonAudioFocus === 'function') {
        window.AndroidBridge.abandonAudioFocus();
      }
    } catch (_) {}
    clearPlayingHighlight();
    updateAutoReciteButtons();
    if (hideBar !== false) updateAudioBar({ hide: true });
  }

  function speakFallbackTts(text, rate, gen, done) {
    if (bridgeSpeakArabic(text, rate)) {
      const est = Math.max(750, Math.min(3500, text.length * 140 / (rate || 1)));
      audioTimer = setTimeout(function () {
        if (gen !== audioGen) return;
        done();
      }, est);
      return;
    }
    if (window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function') {
      try {
        window.speechSynthesis.cancel();
        const u = new window.SpeechSynthesisUtterance(text);
        u.lang = 'ar-SA';
        u.rate = Math.max(0.55, Math.min(1.2, rate || 1.0));
        const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
        const arVoice = voices.find(function (v) { return /^ar/i.test(v.lang || ''); });
        if (arVoice) u.voice = arVoice;
        let finished = false;
        const finishOnce = function () {
          if (finished || gen !== audioGen) return;
          finished = true;
          done();
        };
        u.onend = finishOnce;
        u.onerror = finishOnce;
        window.speechSynthesis.speak(u);
        audioTimer = setTimeout(finishOnce, Math.max(1800, text.length * 220));
        return;
      } catch (_) {}
    }
    audioTimer = setTimeout(function () {
      if (gen !== audioGen) return;
      done();
    }, 650);
  }

  function speak(arabicText, opts) {
    const o = opts || {};
    const clean = normAudioKey(arabicText);
    if (!clean) {
      if (typeof o.onEnd === 'function') o.onEnd();
      return;
    }

    stopVideo(true);

    if (!o._fromAuto && autoRecite.active) {
      autoRecite.active = false;
      autoRecite.paused = false;
      updateAutoReciteButtons();
    }

    const gen = ++audioGen;
    audioPaused = false;
    audioHasActiveClip = false;
    if (audioTimer) {
      clearTimeout(audioTimer);
      audioTimer = null;
    }
    try {
      audioEl.onended = null;
      audioEl.onerror = null;
      audioEl.pause();
    } catch (_) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.requestAudioFocus === 'function') {
        window.AndroidBridge.requestAudioFocus();
      }
    } catch (_) {}

    clearPlayingHighlight();
    if (o.el) {
      activePlayEl = o.el;
      o.el.classList.add('is-playing');
    }

    runtime.currentAudioText = clean;
    if (o.spotlightItem) {
      runtime.currentSpotlightItem = o.spotlightItem;
    } else if (!o._fromAuto) {
      runtime.currentSpotlightItem = { ar: arabicText, takhtiId: runtime.activeTakhti };
    }

    const isLoop = o.repeat === 'loop';
    const totalReps = isLoop ? Infinity : Math.max(1, parseInt(o.repeat || 1, 10));
    const speed = Number(o.speed || o.rate || state.audioSpeed || 1.0);
    const entry = resolveAudioEntry(arabicText, o.audioMode);
    const url = entry ? entry.url : null;
    const qariLabel = entry ? entry.qariLabel : '';
    let repIndex = 0;

    if (typeof o.onStart === 'function') o.onStart();
    touchStudyDate();

    function playOnce() {
      if (gen !== audioGen) return;
      repIndex++;

      const metaParts = [];
      if (o.label) metaParts.push(o.label);
      if (entry && entry.isHijje) {
        metaParts.push(tr('ہجے', 'Hijje', 'Spelling'));
      }
      if (isLoop) {
        metaParts.push(tr('مسلسل دہرائی', 'Loop Dohrai', 'Loop'));
      } else if (totalReps > 1) {
        metaParts.push(tr(
          'دہرائی \u2066' + toUrDigits(repIndex) + ' / ' + toUrDigits(totalReps) + '\u2069',
          'Dohrai ' + repIndex + '/' + totalReps,
          'Repeat ' + repIndex + '/' + totalReps
        ));
      } else if (autoRecite.active) {
        metaParts.push(tr(
          'معلم \u2066' + toUrDigits(autoRecite.index + 1) + ' / ' + toUrDigits(autoRecite.items.length) + '\u2069',
          'Muallim ' + (autoRecite.index + 1) + '/' + autoRecite.items.length,
          'Teacher ' + (autoRecite.index + 1) + '/' + autoRecite.items.length
        ));
      }
      if (!o.silentBar) {
        updateAudioBar({ ar: clean, meta: metaParts.join(' : '), qari: qariLabel });
      }

      function afterOne() {
        if (gen !== audioGen) return;
        audioHasActiveClip = false;
        if (repIndex < totalReps) {
          const gapMs = state.pauseForRepeat
            ? Math.max(900, Math.min(2800, Math.round(lastDurationMs * 1.15)))
            : 280;
          if (state.pauseForRepeat && !o.silentBar) {
            updateAudioBar({ ar: clean, meta: tr('اب آپ دہرائیں...', 'Ab aap dohrayein...', 'Your turn to repeat...') });
          }
          audioTimer = setTimeout(playOnce, gapMs);
        } else {
          if (!o._fromAuto) {
            clearPlayingHighlight();
            if (!o.silentBar) {
              audioPaused = true;
              updateAudioBar({ ar: clean, meta: o.label || tr('دوبارہ سننے کے لیے دبائیں', 'Dobara sunne ke liye dabayein', 'Tap Play to replay') });
            }
          }
          if (typeof o.onEnd === 'function') o.onEnd();
        }
      }

      if (!url) {
        speakFallbackTts(clean, speed, gen, afterOne);
        return;
      }

      const startTs = Date.now();
      let errorHandled = false;
      function handleClipError(err) {
        if (errorHandled || gen !== audioGen) return;
        if (audioPaused && err && err.name === 'AbortError') return;
        if (audioPaused) return;
        errorHandled = true;
        audioHasActiveClip = false;
        const safeDelay = Math.max(680, Math.min(1800, clean.length * 85));
        audioTimer = setTimeout(function () {
          if (gen !== audioGen || audioPaused) return;
          afterOne();
        }, safeDelay);
      }

      audioEl.onended = function () {
        if (gen !== audioGen) return;
        audioHasActiveClip = false;
        const dur = audioEl.duration && Number.isFinite(audioEl.duration)
          ? Math.round((audioEl.duration * 1000) / (speed || 1))
          : (Date.now() - startTs);
        lastDurationMs = Math.max(450, dur);
        afterOne();
      };
      audioEl.onerror = handleClipError;

      try {
        audioEl.src = url;
        audioEl.preservesPitch = true;
        audioEl.mozPreservesPitch = true;
        audioEl.webkitPreservesPitch = true;
        audioEl.playbackRate = speed;
        audioHasActiveClip = true;
        const pr = audioEl.play();
        if (pr && typeof pr.catch === 'function') {
          pr.catch(handleClipError);
        }
      } catch (_) {
        handleClipError();
      }
    }

    playOnce();
  }

  function startAutoRecite(containerEl, startEl) {
    const scope = containerEl || document.getElementById('nq-main');
    if (!scope) return;
    const nodes = Array.from(scope.querySelectorAll('.nq-page-frame .nq-cell[data-speak], .nq-page-frame .nq-phrase[data-speak]')).filter(function (el) {
      return el.offsetParent !== null && normAudioKey(el.getAttribute('data-speak') || '').length > 0;
    });
    const list = nodes.length
      ? nodes
      : Array.from(scope.querySelectorAll('.nq-cell[data-speak], .nq-phrase[data-speak]')).filter(function (el) {
          return el.offsetParent !== null && normAudioKey(el.getAttribute('data-speak') || '').length > 0;
        });
    if (!list.length) {
      showToast(tr('اس صفحے پر پڑھنے کے لیے کوئی عربی عبارت نہیں', 'Is safhe par parhne ke liye koi Arabi ibarat nahi', 'No Arabic drills found on this page'));
      return;
    }

    stopVideo(true);
    stopAudio(false);
    autoRecite.active = true;
    autoRecite.paused = false;
    autoRecite.items = list;
    const startIdx = startEl ? list.indexOf(startEl) : 0;
    autoRecite.index = startIdx >= 0 ? startIdx : 0;
    autoRecite.container = scope;
    updateAutoReciteButtons();
    stepAutoRecite();
  }

  function stepAutoRecite() {
    if (!autoRecite.active || autoRecite.paused) return;
    while (autoRecite.index < autoRecite.items.length) {
      const candidate = autoRecite.items[autoRecite.index];
      const txt = candidate ? (candidate.getAttribute('data-speak') || '') : '';
      if (normAudioKey(txt)) break;
      autoRecite.index++;
    }
    if (autoRecite.index >= autoRecite.items.length) {
      if (state.audioRepeat === 'loop' && autoRecite.items.length > 0) {
        autoRecite.index = 0;
      } else {
        playSfx('complete');
        addXp(10);
        showToast(tr('ماشاءاللہ! تلاوت مکمل ہوئی (+۱۰ نکات)', 'MashaAllah! Tilawat mukammal hui (+10 XP)', 'MashaAllah! Read-along complete (+10 XP)'));
        stopAudio(false);
        audioPaused = true;
        updateAudioBar({ meta: tr('تلاوت مکمل ہوئی', 'Tilawat mukammal hui', 'Read-along complete') });
        return;
      }
    }

    const el = autoRecite.items[autoRecite.index];
    const text = el.getAttribute('data-speak') || '';
    const clean = normAudioKey(text);
    if (!clean) {
      autoRecite.index++;
      stepAutoRecite();
      return;
    }

    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}

    const itemPayload = extractItemFromEl(el);
    runtime.currentSpotlightItem = itemPayload;
    const genSnap = audioGen + 1;

    speak(text, {
      _fromAuto: true,
      el: el,
      repeat: state.audioRepeat === 'loop' ? 1 : (state.audioRepeat || 1),
      speed: state.audioSpeed || 1.0,
      spotlightItem: itemPayload,
      onEnd: function () {
        if (!autoRecite.active || autoRecite.paused || audioGen !== genSnap) return;
        const delay = state.pauseForRepeat
          ? Math.max(950, Math.min(2800, Math.round(lastDurationMs * 1.15)))
          : 340;
        if (state.pauseForRepeat) {
          updateAudioBar({ ar: clean, meta: tr('اب آپ دہرائیں...', 'Ab aap dohrayein...', 'Student repeat pause...') });
        }
        audioTimer = setTimeout(function () {
          if (!autoRecite.active || autoRecite.paused || audioGen !== genSnap) return;
          autoRecite.index++;
          stepAutoRecite();
        }, delay);
      }
    });
  }

  function toggleAutoRecite(containerEl) {
    if (autoRecite.active) stopAudio(true);
    else startAutoRecite(containerEl);
  }

  function speakSequence(phrases, opts) {
    const list = (phrases || []).filter(function (p) { return normAudioKey(p).length > 0; });
    if (!list.length) return;
    stopVideo(true);
    stopAudio(false);
    let idx = 0;
    const label = (opts && opts.label) || '';
    function next() {
      if (idx >= list.length) {
        clearPlayingHighlight();
        audioPaused = true;
        audioHasActiveClip = false;
        updateAudioBar({
          meta: label || tr('دوبارہ سننے کے لیے دبائیں', 'Dobara sunne ke liye dabayein', 'Tap Play to replay')
        });
        if (opts && typeof opts.onEnd === 'function') opts.onEnd();
        return;
      }
      const p = list[idx++];
      const genSnap = audioGen + 1;
      speak(p, {
        _fromAuto: true,
        label: label,
        repeat: 1,
        speed: state.audioSpeed || 1.0,
        onEnd: function () {
          if (audioGen !== genSnap) return;
          audioTimer = setTimeout(next, 260);
        }
      });
    }
    next();
  }

  // --------------------------------------------------------------------------
  // 6. Theme, Strict Single-Language Switcher, Desktop Nav Docking & Chrome
  // --------------------------------------------------------------------------
  function getEffectiveBookPaper() {
    const th = THEME_MAP[state.theme] || THEMES[0];
    if (state.bookPaperManual) return state.bookPaper || 'parchment';
    return th.isLight ? 'parchment' : 'night';
  }

  function applyAppearance() {
    const r = document.documentElement;
    const th = THEME_MAP[state.theme] || THEMES[0];
    r.className = th.id;
    r.setAttribute('data-theme', th.slug);
    r.setAttribute('data-scheme', th.isLight ? 'light' : 'dark');
    r.dir = state.lang === 'ur' ? 'rtl' : 'ltr';
    r.lang = state.lang === 'ur' ? 'ur' : (state.lang === 'ro' ? 'ur-Latn' : 'en');
    r.setAttribute('data-lang', state.lang);
    r.setAttribute('data-tajweed', state.tajweed ? 'on' : 'off');
    r.setAttribute('data-tajweed-cb', state.tajweedCb ? 'on' : 'off');
    r.setAttribute('data-compound-mode', state.compoundMode);
    r.setAttribute('data-book-paper', getEffectiveBookPaper());
    r.style.setProperty('--ar-fs', state.arFs + 'px');
    r.style.setProperty('--ur-fs', state.urFs + 'px');
    r.style.setProperty('--en-fs', state.enFs + 'px');
    bridgeSystemBar(th.hex, th.isLight);
    updateStaticChromeLabels();
  }

  function updateStaticChromeLabels() {
    document.title = tr(
      'مکمل نورانی قاعدہ (ہردوئی)',
      'Mukammal Noorani Qaida (Hardoi)',
      'Noorani Qaida (Hardoi Edition)'
    );

    const skipEl = document.getElementById('nq-skip-link');
    if (skipEl) {
      skipEl.textContent = tr('مواد پر جائیں', 'Asl mawad par jayein', 'Skip to main content');
    }

    const brandTitle = tr('مکمل نورانی قاعدہ', 'Noorani Qaida', 'Noorani Qaida');
    const brandSub = tr('ہردوئی ایڈیشن', 'Hardoi Edition', 'Hardoi Edition');
    const titleEl = document.getElementById('nq-brand-title');
    const subEl = document.getElementById('nq-brand-sub');
    const brandBtn = document.getElementById('nq-brand-btn');
    if (titleEl) {
      titleEl.className = 'nq-brand-title ' + langCls();
      titleEl.textContent = brandTitle;
    }
    if (subEl) {
      subEl.className = 'nq-brand-sub ' + langCls();
      subEl.textContent = brandSub;
    }
    if (brandBtn) brandBtn.setAttribute('aria-label', brandTitle);

    const aeBackBtn = document.getElementById('nq-ae-back-btn');
    const aeBackIco = document.querySelector('#nq-ae-back-btn .msr');
    const aeBackLbl = document.getElementById('nq-ae-back-lbl');
    if (aeBackBtn) {
      const aeLbl = tr('الاحسان', 'Al-Ehsan', 'Al-Ehsan');
      const aeAria = tr('الاحسان پر واپس جائیں', 'Al-Ehsan par wapas jayein', 'Back to Al-Ehsan');
      aeBackBtn.setAttribute('aria-label', aeAria);
      aeBackBtn.setAttribute('title', aeLbl);
      if (aeBackIco) aeBackIco.textContent = state.lang === 'ur' ? 'arrow_forward' : 'arrow_back';
      if (aeBackLbl) {
        aeBackLbl.textContent = aeLbl;
        aeBackLbl.className = 'nq-ae-back-lbl ' + langCls();
      }
    }

    const searchPh = document.getElementById('nq-search-ph');
    if (searchPh) {
      searchPh.className = 'nq-pill-search-ph ' + langCls();
      searchPh.textContent = tr('نورانی قاعدہ تلاش کریں...', 'Noorani Qaida talash...', 'Search Noorani Qaida...');
    }

    const langCycleBtn = document.getElementById('nq-lang-cycle-btn');
    const langCycleLbl = document.getElementById('nq-lang-cycle-lbl');
    if (langCycleBtn) {
      const langLbl = state.lang === 'ur' ? 'اردو' : (state.lang === 'ro' ? 'Roman' : 'EN');
      const langAria = tr('زبان تبدیل کریں: اردو', 'Zaban tabdeel karein: Roman', 'Switch Language: EN');
      langCycleBtn.setAttribute('aria-label', langAria);
      langCycleBtn.setAttribute('title', langAria);
      if (langCycleLbl) {
        langCycleLbl.textContent = langLbl;
        langCycleLbl.className = langCls();
        langCycleLbl.setAttribute('lang', state.lang === 'ur' ? 'ur' : (state.lang === 'ro' ? 'ur-Latn' : 'en'));
        langCycleLbl.setAttribute('dir', state.lang === 'ur' ? 'rtl' : 'ltr');
      }
    }

    const nav = document.getElementById('nq-nav');
    if (nav) {
      nav.setAttribute('aria-label', tr('بنیادی مینو', 'Bunyadi Menu', 'Primary Navigation'));
    }

    const navLabels = {
      learn: ['ہوم', 'Home', 'Home'],
      book: ['کتاب', 'Kitab', 'Book'],
      lab: ['مخارج', 'Makharij', 'Makharij'],
      practice: ['مشق', 'Mashq', 'Practice']
    };
    document.querySelectorAll('#nq-nav .nq-nav-btn').forEach(function (btn) {
      const tb = btn.getAttribute('data-tab');
      const trio = navLabels[tb];
      const lbl = btn.querySelector('.nq-nav-lbl');
      if (trio && lbl) {
        lbl.textContent = tr(trio[0], trio[1], trio[2]);
      }
      const active = tb === runtime.tab;
      btn.classList.toggle('active', active);
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    const iconLabels = [
      ['nq-menu-btn', 'نصاب اور مینو', 'Nisaab aur Menu', 'Curriculum & Menu'],
      ['nq-theme-btn', 'تھیم تبدیل کریں', 'Theme Tabdeel Karein', 'Switch Theme'],
      ['nq-search-btn', 'نورانی قاعدہ تلاش کریں', 'Noorani Qaida talash karein', 'Search Noorani Qaida'],
      ['nq-report-btn', 'غلطی کی نشاندہی کریں', 'Masla Report Karein', 'Report Issue'],
      ['nq-settings-btn', 'ترتیبات', 'Tarteebat', 'Settings'],
      ['nq-back-btn', 'واپس جائیں', 'Wapas Jayein', 'Go back']
    ];
    iconLabels.forEach(function (row) {
      const el = document.getElementById(row[0]);
      if (el) {
        const lbl = tr(row[1], row[2], row[3]);
        el.setAttribute('aria-label', lbl);
        el.setAttribute('title', lbl);
      }
    });

    const backIco = document.querySelector('#nq-back-btn .msr');
    if (backIco) backIco.textContent = state.lang === 'ur' ? 'arrow_forward' : 'arrow_back';

    const audioBar = document.getElementById('nq-audio-bar');
    if (audioBar) {
      audioBar.setAttribute('aria-label', tr('آڈیو پلیئر', 'Audio Player', 'Audio Player'));
      if (!audioBar.hidden) updateAudioBar({});
    }
    const abSpeed = document.getElementById('nq-ab-speed');
    if (abSpeed) abSpeed.setAttribute('aria-label', tr('رفتار', 'Raftar', 'Speed'));
    const abRep = document.getElementById('nq-ab-repeat');
    if (abRep) abRep.setAttribute('aria-label', tr('دہرائی', 'Dohrai', 'Repeat'));
    const abPlay = document.getElementById('nq-ab-play');
    if (abPlay) {
      const isPaused = audioPaused || (autoRecite.active && autoRecite.paused);
      abPlay.setAttribute('aria-label', isPaused ? tr('چلائیں', 'Chalayein', 'Play') : tr('روکیں', 'Rokein', 'Pause'));
    }
    const abStop = document.getElementById('nq-ab-stop');
    if (abStop) abStop.setAttribute('aria-label', tr('بند کریں', 'Band Karein', 'Stop'));
    const abDetail = document.getElementById('nq-ab-detail');
    if (abDetail) abDetail.setAttribute('aria-label', tr('تفصیل دیکھیں', 'Tafseel Dekhein', 'Inspect details'));
    const abDetailLbl = document.getElementById('nq-ab-detail-lbl');
    if (abDetailLbl) abDetailLbl.textContent = tr('تفصیل', 'Tafseel', 'Inspect');

    updateProgressBar();
  }

  function cycleLang() {
    const order = ['ur', 'ro', 'en'];
    const next = order[(order.indexOf(state.lang) + 1) % order.length];
    setLang(next);
    showToast(next === 'ur' ? 'زبان: اردو' : (next === 'ro' ? 'Zaban: Roman Urdu' : 'Language: English'));
  }

  function setLang(lg) {
    if (lg !== 'ur' && lg !== 'ro' && lg !== 'en') return;
    if (state.lang === lg) {
      updateStaticChromeLabels();
      return;
    }
    state.lang = lg;
    saveState();
    applyAppearance();

    const prevModal = runtime.activeModal;
    let savedSearch = '';
    let savedSettingsScroll = 0;
    if (prevModal === 'search') {
      const inp = document.getElementById('nq-global-search-input');
      if (inp) savedSearch = inp.value || '';
    } else if (prevModal === 'settings') {
      const body = document.querySelector('#nq-settings-modal .nq-modal-body');
      if (body) savedSettingsScroll = body.scrollTop || 0;
    }

    rerenderActiveView({ keepVideoModal: prevModal === 'video' });

    if (runtime.drawerOpen || isRailDockedNow()) {
      renderCurriculumDrawer({ docked: isRailDockedNow() });
    }
    if (runtime.lessonSheetOpen) renderLessonSheet();
    updateZenExitPillLabel();

    if (prevModal === 'spotlight' && runtime.currentSpotlightItem) {
      openSpotlight(runtime.currentSpotlightItem);
    } else if (prevModal === 'search') {
      openSearchModal(savedSearch);
    } else if (prevModal === 'settings') {
      openSettingsModal();
      const body = document.querySelector('#nq-settings-modal .nq-modal-body');
      if (body && savedSettingsScroll > 0) body.scrollTop = savedSettingsScroll;
    } else if (prevModal === 'video') {
      relocalizeVideoModal();
    }

    try {
      window.dispatchEvent(new CustomEvent('nq:langchange', {
        detail: { lang: lg, dir: lg === 'ur' ? 'rtl' : 'ltr' }
      }));
    } catch (_) {}
  }

  function syncFocusBodyClasses() {
    const inFocusLesson = runtime.tab === 'learn' && runtime.learnView === 'takhti';
    const inFocusChalkboard = runtime.tab === 'practice' && runtime.practiceSub === 'slate';
    document.body.classList.toggle('nq-focus-lesson', inFocusLesson);
    document.body.classList.toggle('nq-focus-chalkboard', inFocusChalkboard);
  }

  function syncHeaderHeightVar() {
    if (headerHeightRaf) cancelAnimationFrame(headerHeightRaf);
    headerHeightRaf = requestAnimationFrame(function () {
      headerHeightRaf = 0;
      const hdr = document.getElementById('nq-header');
      const h = hdr ? Math.round(hdr.getBoundingClientRect().height) : 67;
      document.documentElement.style.setProperty('--nq-rail-top', h + 'px');
    });
  }

  function canDockDesktopRail() {
    return !!(
      mqWideRail &&
      mqWideRail.matches &&
      (runtime.tab === 'learn' || runtime.tab === 'book') &&
      !runtime.desktopFocus
    );
  }

  function isRailDockedNow() {
    return canDockDesktopRail() && !runtime.deskRailCollapsed;
  }

  function syncDesktopRail(opts) {
    const o = opts || {};
    const bd = document.getElementById('nq-drawer-backdrop');
    const panel = document.getElementById('nq-drawer-panel');
    const menuBtn = document.getElementById('nq-menu-btn');
    const shouldDock = isRailDockedNow();

    if (shouldDock) {
      if (runtime.drawerOpen) {
        runtime.drawerOpen = false;
        NqHistory.popSilent(1);
      }
      const prevBody = panel ? panel.querySelector('.nq-drawer-body') : null;
      const prevScroll = prevBody ? prevBody.scrollTop : 0;

      renderCurriculumDrawer({ docked: true });

      const nextBody = panel ? panel.querySelector('.nq-drawer-body') : null;
      if (nextBody) {
        if (o.scrollCurrent) {
          const curItem = nextBody.querySelector('.nq-drawer-item.is-current');
          if (curItem) {
            try { curItem.scrollIntoView({ block: 'nearest' }); } catch (_) {}
          }
        } else if (prevScroll > 0) {
          nextBody.scrollTop = prevScroll;
        }
      }

      document.body.classList.add('nq-rail-docked');
      if (bd) bd.hidden = false;
      if (panel) {
        panel.removeAttribute('aria-modal');
        panel.setAttribute('role', 'navigation');
      }
      if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    } else {
      const wasDocked = document.body.classList.contains('nq-rail-docked');
      document.body.classList.remove('nq-rail-docked');
      if (wasDocked) {
        runtime.drawerOpen = false;
      }
      if (bd && !runtime.drawerOpen) bd.hidden = true;
      if (panel) {
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('role', 'dialog');
      }
      if (menuBtn) menuBtn.setAttribute('aria-expanded', runtime.drawerOpen ? 'true' : 'false');
    }
    syncHeaderHeightVar();
  }

  function ensureZenExitPill() {
    let pill = document.getElementById('nq-zen-exit-pill');
    if (!pill) {
      pill = document.createElement('button');
      pill.type = 'button';
      pill.id = 'nq-zen-exit-pill';
      pill.className = 'nq-zen-exit-pill';
      pill.setAttribute('data-action', 'exit-desktop-focus');
      pill.hidden = true;
      document.body.appendChild(pill);
    }
    return pill;
  }

  function updateZenExitPillLabel() {
    const pill = document.getElementById('nq-zen-exit-pill');
    if (!pill) return;
    const lc = langCls();
    const la = langAttrs();
    pill.innerHTML =
      '<span class="msr" aria-hidden="true">close</span>' +
      '<span class="' + lc + '" ' + la + '>' + escHtml(tr('توجہ موڈ بند کریں', 'Focus Band Karein', 'Exit Focus')) + '</span>' +
      '<kbd class="nq-kbd-hint" dir="ltr">Esc</kbd>';
    pill.setAttribute('aria-label', tr('توجہ موڈ بند کریں (Esc)', 'Focus Mode band karein (Esc)', 'Exit Focus Mode (Esc)'));
  }

  function setDesktopFocus(on, silent) {
    const allowed = !!(mqDesktop && mqDesktop.matches) &&
      ((runtime.tab === 'learn' && runtime.learnView === 'takhti') || runtime.tab === 'book');
    const next = !!(on && allowed);
    const changed = runtime.desktopFocus !== next;
    runtime.desktopFocus = next;
    if (changed) {
      if (next) NqHistory.push('overlay:focus');
      else NqHistory.popSilent(1);
    }
    document.body.classList.toggle('nq-desktop-focus', next);

    const pill = ensureZenExitPill();
    updateZenExitPillLabel();
    pill.hidden = !next;

    document.querySelectorAll('[data-action="toggle-desktop-focus"]').forEach(function (btn) {
      btn.classList.toggle('is-active', next);
      btn.setAttribute('aria-pressed', next ? 'true' : 'false');
    });

    syncDesktopRail();
    syncHeaderHeightVar();
    if (changed && !silent) {
      showToast(next
        ? tr('توجہ موڈ آن (Esc یا F سے بند کریں)', 'Focus Mode ON (Esc ya F se band karein)', 'Focus Mode ON (press Esc or F to exit)')
        : tr('توجہ موڈ بند', 'Focus Mode OFF', 'Focus Mode OFF'));
    }
  }

  function initDesktopNavDocking() {
    if (typeof window.matchMedia !== 'function') return;
    mqDesktop = window.matchMedia('(min-width: 900px)');
    mqWideRail = window.matchMedia('(min-width: 1200px)');

    function syncNavDock() {
      const nav = document.getElementById('nq-nav');
      const slot = document.getElementById('nq-header-nav-slot');
      if (!nav || !slot) return;
      if (mqDesktop.matches) {
        if (nav.parentElement !== slot) slot.appendChild(nav);
        nav.classList.add('is-docked');
      } else {
        if (nav.parentElement !== document.body) {
          const audioBar = document.getElementById('nq-audio-bar');
          if (audioBar && audioBar.parentElement === document.body) {
            document.body.insertBefore(nav, audioBar.nextSibling);
          } else {
            document.body.appendChild(nav);
          }
        }
        nav.classList.remove('is-docked');
        if (runtime.desktopFocus) setDesktopFocus(false, true);
      }
      syncHeaderHeightVar();
    }

    function reconcileRailBreakpoint() {
      const bd = document.getElementById('nq-drawer-backdrop');
      const panel = document.getElementById('nq-drawer-panel');
      const menuBtn = document.getElementById('nq-menu-btn');
      if (!mqWideRail.matches) {
        // Crossing below 1200px: guarantee modal backdrop is NEVER stuck open/dimmed
        document.body.classList.remove('nq-rail-docked');
        if (runtime.drawerOpen) {
          runtime.drawerOpen = false;
          NqHistory.popSilent(1);
        }
        if (bd) bd.hidden = true;
        if (panel) {
          panel.setAttribute('aria-modal', 'true');
          panel.setAttribute('role', 'dialog');
        }
        if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
        syncHeaderHeightVar();
      } else {
        // Crossing >= 1200px: close any open modal drawer and reconcile docked rail
        if (runtime.drawerOpen) {
          runtime.drawerOpen = false;
          NqHistory.popSilent(1);
          if (bd) bd.hidden = true;
        }
        syncDesktopRail();
      }
    }

    syncNavDock();
    reconcileRailBreakpoint();

    if (typeof mqDesktop.addEventListener === 'function') {
      mqDesktop.addEventListener('change', syncNavDock);
    } else if (typeof mqDesktop.addListener === 'function') {
      mqDesktop.addListener(syncNavDock);
    }
    if (typeof mqWideRail.addEventListener === 'function') {
      mqWideRail.addEventListener('change', reconcileRailBreakpoint);
    } else if (typeof mqWideRail.addListener === 'function') {
      mqWideRail.addListener(reconcileRailBreakpoint);
    }
    window.addEventListener('resize', syncHeaderHeightVar, { passive: true });
  }

  function updateProgressBar() {
    const bar = document.getElementById('nq-progress-bar');
    if (!bar) return;
    const total = getTotalTakhtis();
    const doneCount = state.completedTakhtis.filter(function (id) { return id >= 1 && id <= total; }).length;
    bar.style.width = Math.min(100, Math.round((doneCount / total) * 100)) + '%';
  }

  function showToast(urOrMsg, roOpt, enOpt) {
    const el = document.getElementById('nq-toast');
    if (!el) return;
    let msg = '';
    if (enOpt !== undefined) msg = tr(urOrMsg, roOpt, enOpt);
    else if (roOpt !== undefined) msg = tr(urOrMsg, roOpt, roOpt);
    else msg = String(urOrMsg || '');
    el.textContent = msg;
    el.setAttribute('dir', state.lang === 'ur' ? 'rtl' : 'ltr');
    el.hidden = false;
    el.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 2500);
  }

  function setSubbar(visible, titleHtml, actionsHtml) {
    const sub = document.getElementById('nq-subbar');
    const titleEl = document.getElementById('nq-sub-title');
    const actEl = document.getElementById('nq-sub-actions');
    if (!sub) return;
    sub.hidden = !visible;
    document.body.classList.toggle('nq-has-subbar', !!visible);
    if (titleEl) titleEl.innerHTML = titleHtml || '';
    if (actEl) actEl.innerHTML = actionsHtml || '';
    syncHeaderHeightVar();
  }

  const NqHistory = (function () {
    const enabled = !!(
      typeof window !== 'undefined' &&
      !window.AndroidBridge &&
      window.location &&
      window.location.protocol &&
      window.location.protocol.startsWith('http') &&
      window.history &&
      typeof window.history.pushState === 'function' &&
      typeof window.history.replaceState === 'function'
    );
    const sid = 'nq_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
    let idx = 0;
    let pendingSilentPop = 0;
    let inPopState = false;
    let popSafetyTimer = null;
    let silentSafetyTimer = null;
    let queuedPop = 0;
    let queuedPopTimer = null;
    let holdCount = 0;
    let lastPopHandledAt = 0;
    let pendingRootHash = null;

    function armPopSafety() {
      if (popSafetyTimer) clearTimeout(popSafetyTimer);
      popSafetyTimer = setTimeout(function () {
        popSafetyTimer = null;
        inPopState = false;
      }, 350);
    }

    function clearPopSafety() {
      if (popSafetyTimer) {
        clearTimeout(popSafetyTimer);
        popSafetyTimer = null;
      }
    }

    function armSilentSafety() {
      if (silentSafetyTimer) clearTimeout(silentSafetyTimer);
      silentSafetyTimer = setTimeout(function () {
        silentSafetyTimer = null;
        pendingSilentPop = 0;
      }, 600);
    }

    function clearSilentSafety() {
      if (silentSafetyTimer) {
        clearTimeout(silentSafetyTimer);
        silentSafetyTimer = null;
      }
    }

    function flushQueuedPop() {
      queuedPopTimer = null;
      if (!enabled || inPopState || holdCount > 0) return;
      const n = Math.min(queuedPop, idx);
      queuedPop = 0;
      const rootHash = pendingRootHash;
      pendingRootHash = null;
      if (n <= 0) {
        if (rootHash) replace('home', rootHash);
        return;
      }
      idx -= n;
      pendingSilentPop += 1;
      armSilentSafety();
      try {
        if (n === 1) window.history.back();
        else window.history.go(-n);
      } catch (_) {
        pendingSilentPop = Math.max(0, pendingSilentPop - 1);
        if (pendingSilentPop === 0) clearSilentSafety();
      }
      if (rootHash) {
        setTimeout(function () {
          if (idx === 0 && window.location.hash !== rootHash) {
            replace('home', rootHash);
          }
        }, 60);
      }
    }

    function scheduleQueuedPop() {
      if (holdCount > 0 || queuedPopTimer) return;
      queuedPopTimer = setTimeout(flushQueuedPop, 0);
    }

    function init(hash) {
      if (!enabled) return;
      idx = 0;
      pendingSilentPop = 0;
      inPopState = false;
      queuedPop = 0;
      holdCount = 0;
      pendingRootHash = null;
      if (queuedPopTimer) { clearTimeout(queuedPopTimer); queuedPopTimer = null; }
      clearPopSafety();
      clearSilentSafety();
      try {
        window.history.replaceState(
          { __nqNav: 1, sid: sid, idx: 0, tag: 'root' },
          '',
          hash || window.location.href
        );
      } catch (_) {}
    }

    function push(tag, hash) {
      if (!enabled || inPopState) return false;
      if (queuedPop > 0) {
        queuedPop -= 1;
        pendingRootHash = null;
        if (queuedPop === 0 && queuedPopTimer) {
          clearTimeout(queuedPopTimer);
          queuedPopTimer = null;
        }
        return replace(tag, hash);
      }
      idx += 1;
      try {
        window.history.pushState(
          { __nqNav: 1, sid: sid, idx: idx, tag: tag || '' },
          '',
          hash || window.location.href
        );
        return true;
      } catch (_) {
        idx = Math.max(0, idx - 1);
        return false;
      }
    }

    function replace(tag, hash) {
      if (!enabled) return false;
      try {
        window.history.replaceState(
          { __nqNav: 1, sid: sid, idx: idx, tag: tag || '' },
          '',
          hash || window.location.href
        );
        return true;
      } catch (_) {
        return false;
      }
    }

    function popSilent(steps) {
      if (!enabled || inPopState || idx <= 0) return false;
      const avail = Math.max(0, idx - queuedPop);
      const n = Math.min(Math.max(1, Number(steps) || 1), avail);
      if (n <= 0) return false;
      queuedPop += n;
      scheduleQueuedPop();
      return true;
    }

    function resetToRoot(hash) {
      if (!enabled) return;
      const targetHash = hash || '#learn';
      if (idx > 0 && !inPopState) {
        queuedPop = idx;
        pendingRootHash = targetHash;
        scheduleQueuedPop();
      } else {
        queuedPop = 0;
        pendingRootHash = null;
        if (queuedPopTimer) { clearTimeout(queuedPopTimer); queuedPopTimer = null; }
        replace('home', targetHash);
      }
    }

    function beginHold() {
      if (!enabled) return;
      holdCount += 1;
      if (queuedPopTimer) {
        clearTimeout(queuedPopTimer);
        queuedPopTimer = null;
      }
    }

    function endHold() {
      if (!enabled) return;
      holdCount = Math.max(0, holdCount - 1);
      if (holdCount === 0 && queuedPop > 0) {
        scheduleQueuedPop();
      }
    }

    function onPopState(e, handler) {
      if (!enabled) return;
      lastPopHandledAt = Date.now();
      const st = e && e.state;
      if (pendingSilentPop > 0) {
        pendingSilentPop -= 1;
        if (pendingSilentPop === 0) clearSilentSafety();
        if (st && st.__nqNav === 1 && st.sid === sid && typeof st.idx === 'number') {
          idx = st.idx;
        }
        return;
      }
      if (queuedPop > 0) {
        queuedPop -= 1;
        if (queuedPop === 0 && queuedPopTimer) {
          clearTimeout(queuedPopTimer);
          queuedPopTimer = null;
        }
      }
      if (st && st.__nqNav === 1 && st.sid === sid && typeof st.idx === 'number') {
        idx = st.idx;
      } else {
        idx = Math.max(0, idx - 1);
      }
      inPopState = true;
      armPopSafety();
      try {
        if (typeof handler === 'function') {
          handler({ fromPopState: true });
        }
      } finally {
        clearPopSafety();
        inPopState = false;
      }
    }

    return {
      isEnabled: function () { return enabled; },
      isInPopState: function () { return inPopState; },
      wasRecentPop: function () { return (Date.now() - lastPopHandledAt) < 160; },
      getIdx: function () { return idx; },
      init: init,
      push: push,
      replace: replace,
      popSilent: popSilent,
      resetToRoot: resetToRoot,
      beginHold: beginHold,
      endHold: endHold,
      onPopState: onPopState
    };
  })();

  let navSuppressDepth = 0;

  function isNavSuppressed() {
    return navSuppressDepth > 0 || syncingHash || NqHistory.isInPopState();
  }

  function runNavSuppressed(fn) {
    navSuppressDepth += 1;
    try {
      return fn();
    } finally {
      navSuppressDepth -= 1;
    }
  }

  function getCurrentRouteHash() {
    let targetHash = 'learn';
    if (runtime.tab === 'learn') {
      if (runtime.learnView === 'takhti') targetHash = 'learn/takhti/' + runtime.activeTakhti;
      else if (runtime.learnView === 'handbook') targetHash = 'learn/handbook/' + runtime.handbookPage;
      else targetHash = 'learn';
    } else if (runtime.tab === 'book') {
      targetHash = 'book/' + runtime.activePage;
    } else if (runtime.tab === 'lab') {
      targetHash = 'lab/' + (runtime.labSub || 'makharij');
    } else if (runtime.tab === 'practice') {
      targetHash = 'practice/' + (runtime.practiceSub || 'hub');
    }
    return '#' + targetHash;
  }

  function captureNavSnapshot() {
    const labSubSt = (window.QAIDA_LAB && typeof window.QAIDA_LAB.getSubState === 'function')
      ? window.QAIDA_LAB.getSubState()
      : null;
    return {
      tab: runtime.tab,
      learnView: runtime.learnView,
      takhtiId: runtime.activeTakhti,
      takhtiStep: runtime.takhtiStep,
      takhtiPage: runtime.takhtiPage,
      handbookPage: runtime.handbookPage,
      bookPage: runtime.activePage,
      labSub: (labSubSt && labSubSt.subView) || runtime.labSub || 'makharij',
      labTajweedTab: (labSubSt && labSubSt.tajweedTab) || 'diagrams',
      labHandbookTab: (labSubSt && labSubSt.handbookTab) || 'guide',
      practiceSub: runtime.practiceSub || 'hub'
    };
  }

  function sameNavSnapshot(a, b) {
    if (!a || !b) return false;
    if (a.tab !== b.tab) return false;
    if (a.tab === 'learn') {
      if (a.learnView !== b.learnView) return false;
      if (a.learnView === 'takhti') {
        return a.takhtiId === b.takhtiId &&
          a.takhtiStep === b.takhtiStep &&
          String(a.takhtiPage) === String(b.takhtiPage);
      }
      if (a.learnView === 'handbook') {
        return a.handbookPage === b.handbookPage;
      }
      return true;
    }
    if (a.tab === 'book') return a.bookPage === b.bookPage;
    if (a.tab === 'lab') {
      return a.labSub === b.labSub &&
        a.labTajweedTab === b.labTajweedTab &&
        a.labHandbookTab === b.labHandbookTab;
    }
    if (a.tab === 'practice') return a.practiceSub === b.practiceSub;
    return true;
  }

  function pushNavSnapshot(beforeSnap, tag, targetHash) {
    if (!beforeSnap) return;
    const prev = runtime.navStack.length ? runtime.navStack[runtime.navStack.length - 1] : null;
    if (!sameNavSnapshot(prev, beforeSnap)) {
      runtime.navStack.push(beforeSnap);
      if (runtime.navStack.length > 40) runtime.navStack.shift();
    }
    NqHistory.push(tag || 'nav', targetHash || getCurrentRouteHash());
  }

  function commitNavTransition(beforeSnap, tag) {
    if (isNavSuppressed() || !beforeSnap) return;
    const afterSnap = captureNavSnapshot();
    if (sameNavSnapshot(beforeSnap, afterSnap)) return;
    pushNavSnapshot(beforeSnap, tag, getCurrentRouteHash());
  }

  function closeBookOptions(silent) {
    if (!runtime.bookOptionsOpen) return false;
    runtime.bookOptionsOpen = false;
    NqHistory.popSilent(1);
    if (!silent) bridgeHaptic('tick');
    return true;
  }

  function restoreNavSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return;
    runNavSuppressed(function () {
      closeCellMenu();
      closeDrawer(true);
      closeLessonSheet(true);
      closeBookOptions(true);
      stopVideo(true);
      stopAudio(true);
      if (runtime.tab === 'practice' && snap.tab !== 'practice') {
        teardownPractice();
      } else if (runtime.tab === 'learn' && runtime.learnView === 'takhti' && runtime.takhtiStep === 'quiz') {
        if (!(snap.tab === 'learn' && snap.learnView === 'takhti' && snap.takhtiId === runtime.activeTakhti && snap.takhtiStep === 'quiz')) {
          teardownPractice();
        }
      }
      if (snap.tab !== 'book') {
        runtime.returnToTakhti = null;
      }

      if (snap.tab === 'learn') {
        runtime.tab = 'learn';
        if (snap.learnView === 'takhti') {
          runtime.learnView = 'takhti';
          runtime.activeTakhti = clampInt(snap.takhtiId, 1, getTotalTakhtis(), 1);
          runtime.takhtiStep = (snap.takhtiStep === 'guide' || snap.takhtiStep === 'quiz') ? snap.takhtiStep : 'board';
          runtime.takhtiPage = snap.takhtiPage !== undefined ? snap.takhtiPage : 'auto';
          updateStaticChromeLabels();
          renderTakhtiView(runtime.activeTakhti, { preserveSubState: true });
        } else if (snap.learnView === 'handbook') {
          runtime.handbookPage = clampInt(snap.handbookPage, 1, 56, 1);
          updateStaticChromeLabels();
          renderHandbookView(runtime.handbookPage);
        } else {
          runtime.learnView = 'home';
          updateStaticChromeLabels();
          renderHome();
        }
      } else if (snap.tab === 'book') {
        runtime.tab = 'book';
        updateStaticChromeLabels();
        renderBookTab(clampInt(snap.bookPage, 1, 56, runtime.activePage));
      } else if (snap.tab === 'lab') {
        runtime.tab = 'lab';
        runtime.labSub = snap.labSub || 'makharij';
        updateStaticChromeLabels();
        renderLabTab(runtime.labSub, {
          tajweedTab: snap.labTajweedTab || 'diagrams',
          handbookTab: snap.labHandbookTab || 'guide'
        });
      } else if (snap.tab === 'practice') {
        runtime.tab = 'practice';
        runtime.practiceSub = snap.practiceSub || 'hub';
        updateStaticChromeLabels();
        renderPracticeTab(runtime.practiceSub);
      }
    });
  }

  // --------------------------------------------------------------------------
  // 6B. Curriculum Slide-Out Drawer (4 Stages / 29 Takhtis + Quick Jumps)
  // --------------------------------------------------------------------------
  function renderCurriculumDrawer(opts) {
    const panel = document.getElementById('nq-drawer-panel');
    if (!panel) return;
    const isDocked = !!(opts && opts.docked);
    const curr = getCurriculum();
    const stages = curr.stages || [];
    const takhtis = curr.takhtis || [];
    const total = takhtis.length || 29;
    const doneCount = state.completedTakhtis.filter(function (id) { return id >= 1 && id <= total; }).length;
    const pct = Math.min(100, Math.round((doneCount / total) * 100));
    const currentId = (runtime.tab === 'learn' && runtime.learnView === 'takhti') ? runtime.activeTakhti : state.lastTakhti;
    const lc = langCls();
    const la = langAttrs();

    const stagesHtml = stages.map(function (st) {
      const items = takhtis.filter(function (tk) { return tk.stage === st.id; });
      if (!items.length) return '';
      const stDone = items.filter(function (tk) { return isTakhtiCompleted(tk.id); }).length;
      const rows = items.map(function (tk) {
        const done = isTakhtiCompleted(tk.id);
        const isCur = tk.id === currentId;
        const numTxt = tk.isAppendix ? '+' : numLabel(tk.id);
        const title = getTakhtiTitle(tk);
        return '<button type="button" class="nq-drawer-item' + (done ? ' is-done' : '') + (isCur ? ' is-current' : '') + '" data-action="drawer-open-takhti" data-takhti="' + tk.id + '">' +
          '<span class="nq-drawer-num" dir="ltr">' + escHtml(numTxt) + '</span>' +
          '<span class="nq-drawer-copy">' +
            '<span class="nq-drawer-title-txt ' + lc + '" ' + la + '>' + escHtml(title) + '</span>' +
            '<span class="nq-drawer-meta ' + lc + '" ' + la + '>' + escHtml(formatPageBadge(tk.pages)) + '</span>' +
          '</span>' +
          (done
            ? '<span class="nq-drawer-chk" aria-hidden="true"><span class="msr msr-xs">check</span></span>'
            : '<span class="msr msr-sm nq-drawer-chev" aria-hidden="true">' + (state.lang === 'ur' ? 'chevron_left' : 'chevron_right') + '</span>') +
        '</button>';
      }).join('');

      return '<section class="nq-drawer-stage" data-stage="' + st.id + '">' +
        '<div class="nq-drawer-stage-head">' +
          '<span class="' + lc + '" ' + la + '>' + escHtml(tr(st.titleUr, st.titleRo, st.titleEn)) + '</span>' +
          '<span class="nq-drawer-stage-pill">' + ratioHtml(stDone, items.length, false) + '</span>' +
        '</div>' +
        '<div class="nq-drawer-list">' + rows + '</div>' +
      '</section>';
    }).join('');

    const closeLbl = isDocked
      ? tr('سائیڈ بار چھپائیں', 'Sidebar Chhupayein', 'Collapse Curriculum Rail')
      : tr('بند کریں', 'Band Karein', 'Close');

    panel.innerHTML =
      '<div class="nq-drawer-head">' +
        '<div class="nq-drawer-brand">' +
          '<img src="icons/icon-72.webp" alt="" class="nq-drawer-logo" width="38" height="38" decoding="async" onerror="this.onerror=null;this.src=\'icons/icon-192.png\'">' +
          '<div class="nq-drawer-brand-copy">' +
            '<h2 id="nq-drawer-title" class="nq-drawer-heading ' + lc + '" ' + la + '>' + escHtml(tr('مکمل نورانی قاعدہ', 'Noorani Qaida', 'Noorani Qaida')) + '</h2>' +
            '<div class="nq-drawer-prog-row">' +
              '<span>' + ratioHtml(doneCount, total, true) + '</span>' +
              '<span class="nq-drawer-prog-bar" aria-hidden="true"><span style="width:' + pct + '%"></span></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="nq-hdr-btn" data-action="close-drawer" aria-label="' + escHtml(closeLbl) + '" title="' + escHtml(closeLbl) + '">' +
          '<span class="msr" aria-hidden="true">close</span>' +
        '</button>' +
      '</div>' +
      '<div class="nq-drawer-quick">' +
        '<button type="button" class="nq-drawer-qbtn" data-action="drawer-go-book">' +
          '<span class="msr" aria-hidden="true">auto_stories</span>' +
          '<span class="' + lc + '" ' + la + '>' + escHtml(tr('اصل کتاب', 'Asl Kitab', 'Original Book')) + '</span>' +
        '</button>' +
        '<button type="button" class="nq-drawer-qbtn" data-action="drawer-go-lab">' +
          '<span class="msr" aria-hidden="true">record_voice_over</span>' +
          '<span class="' + lc + '" ' + la + '>' + escHtml(tr('مخارج لیب', 'Makharij Lab', 'Makharij Lab')) + '</span>' +
        '</button>' +
        '<button type="button" class="nq-drawer-qbtn" data-action="drawer-go-practice">' +
          '<span class="msr" aria-hidden="true">school</span>' +
          '<span class="' + lc + '" ' + la + '>' + escHtml(tr('مشق ہب', 'Mashq Hub', 'Practice Hub')) + '</span>' +
        '</button>' +
      '</div>' +
      '<div class="nq-drawer-body">' + stagesHtml + '</div>';
  }

  function openDrawer() {
    closeCellMenu();
    closeLessonSheet(true);
    if (runtime.activeModal) closeAllModals(true);
    captureModalReturnFocus();
    document.body.classList.remove('nq-rail-docked');
    runtime.drawerOpen = true;
    renderCurriculumDrawer({ docked: false });
    const bd = document.getElementById('nq-drawer-backdrop');
    const panel = document.getElementById('nq-drawer-panel');
    if (panel) {
      panel.setAttribute('aria-modal', 'true');
      panel.setAttribute('role', 'dialog');
    }
    if (bd) bd.hidden = false;
    const menuBtn = document.getElementById('nq-menu-btn');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    if (panel) {
      const closeBtn = panel.querySelector('[data-action="close-drawer"]');
      if (closeBtn && typeof closeBtn.focus === 'function') {
        try { closeBtn.focus({ preventScroll: true }); } catch (_) {}
      }
    }
    NqHistory.push('overlay:drawer');
    bridgeHaptic('tick');
  }

  function closeDrawer(silent) {
    if (!runtime.drawerOpen) return;
    runtime.drawerOpen = false;
    const bd = document.getElementById('nq-drawer-backdrop');
    if (bd && !isRailDockedNow()) bd.hidden = true;
    const menuBtn = document.getElementById('nq-menu-btn');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', isRailDockedNow() ? 'true' : 'false');
    if (!silent) {
      const ret = runtime.modalReturnFocus || menuBtn;
      runtime.modalReturnFocus = null;
      if (ret && document.contains(ret) && typeof ret.focus === 'function') {
        try { ret.focus({ preventScroll: true }); } catch (_) {}
      }
    }
    NqHistory.popSilent(1);
    if (!silent) bridgeHaptic('tick');
  }

  // --------------------------------------------------------------------------
  // 6C. 2-Tab Takhti Quick Switcher Bottom Sheet (Pages & Audio | All 29 Takhtis)
  // --------------------------------------------------------------------------
  function renderLessonSheet() {
    const sheet = document.getElementById('nq-lesson-sheet');
    if (!sheet) return;
    const tk = getTakhti(runtime.activeTakhti);
    if (!tk) return;

    const curr = getCurriculum();
    const stages = curr.stages || [];
    const takhtis = curr.takhtis || [];
    const totalTakhtis = takhtis.length || 29;
    const pagesArr = Array.isArray(tk.pages) ? tk.pages : [];
    const activePageChunk = (pagesArr.length > 1 && runtime.takhtiPage !== 'all' && pagesArr.indexOf(Number(runtime.takhtiPage)) !== -1)
      ? Number(runtime.takhtiPage)
      : 'all';
    const firstPg = (activePageChunk !== 'all' ? activePageChunk : pagesArr[0]) || 10;
    const bmOn = isBookmarked('takhti', tk.id);
    const hasHijje = takhtiHasHijje(tk);
    const allowTajweed = tk.id >= 4;
    const tkVideos = getVideosForTakhti(tk.id);
    const activeTab = runtime.lessonSheetTab === 'takhtis' ? 'takhtis' : 'controls';
    const lc = langCls();
    const la = langAttrs();

    let bodyHtml = '';
    if (activeTab === 'controls') {
      const pageChunkHtml = pagesArr.length > 1
        ? '<div class="nq-ls-section">' +
            '<div class="nq-ls-label ' + lc + '" ' + la + '>' + escHtml(tr('تختی کے صفحات', 'Takhti ke Safhat', 'Lesson Pages')) + '</div>' +
            '<div class="nq-ls-pills">' +
              pagesArr.map(function (pgNum) {
                const active = activePageChunk === pgNum;
                return '<button type="button" class="nq-tool-btn' + (active ? ' is-active' : '') + '" data-action="set-takhti-page" data-page="' + pgNum + '">' +
                  trHtml('صفحہ ' + toUrDigits(pgNum), 'Safha ' + pgNum, 'Page ' + pgNum) + '</button>';
              }).join('') +
              '<button type="button" class="nq-tool-btn' + (activePageChunk === 'all' ? ' is-active' : '') + '" data-action="set-takhti-page" data-page="all">' +
                trHtml('تمام (' + toUrDigits(pagesArr.length) + ')', 'Tamam (' + pagesArr.length + ')', 'All (' + pagesArr.length + ')') + '</button>' +
            '</div>' +
          '</div>'
        : '';

      const speedHtml =
        '<div class="nq-ls-row">' +
          '<span class="nq-ls-label ' + lc + '" ' + la + '>' + escHtml(tr('تلاوت کی رفتار', 'Tilawat ki Raftar', 'Audio Speed')) + '</span>' +
          '<div class="nq-tool-group" data-ls-speed-grp>' +
            [0.75, 1.0, 1.25].map(function (sp) {
              const lbl = sp === 1 ? '1x' : sp + 'x';
              return '<button type="button" class="nq-tool-btn' + (state.audioSpeed === sp ? ' is-active' : '') + '" data-action="set-speed" data-speed="' + sp + '">' + lbl + '</button>';
            }).join('') +
          '</div>' +
        '</div>';

      const repeatOpts = [
        { val: 1, ur: '۱ بار', ro: '1x', en: '1x' },
        { val: 3, ur: '۳ بار', ro: '3x', en: '3x' },
        { val: 'loop', ur: 'مسلسل', ro: 'Loop', en: 'Loop' }
      ];
      const repeatHtml =
        '<div class="nq-ls-row">' +
          '<span class="nq-ls-label ' + lc + '" ' + la + '>' + escHtml(tr('دہرائی', 'Dohrai', 'Repeat')) + '</span>' +
          '<div class="nq-tool-group" data-ls-repeat-grp>' +
            repeatOpts.map(function (opt) {
              const active = String(state.audioRepeat || 1) === String(opt.val);
              return '<button type="button" class="nq-tool-btn' + (active ? ' is-active' : '') + '" data-action="set-repeat" data-repeat="' + opt.val + '">' +
                trHtml(opt.ur, opt.ro, opt.en) + '</button>';
            }).join('') +
          '</div>' +
        '</div>';

      const hijjeHtml = hasHijje
        ? '<div class="nq-ls-row">' +
            '<span class="nq-ls-label ' + lc + '" ' + la + '>' + escHtml(tr('پڑھنے کا انداز', 'Parhne ka Andaz', 'Recitation Mode')) + '</span>' +
            '<div class="nq-tool-group">' +
              '<button type="button" class="nq-tool-btn' + (state.audioMode !== 'hijje' ? ' is-active' : '') + '" data-action="set-audio-mode" data-mode="rawaan">' + trHtml('رواں', 'Rawaan', 'Flow') + '</button>' +
              '<button type="button" class="nq-tool-btn' + (state.audioMode === 'hijje' ? ' is-active' : '') + '" data-action="set-audio-mode" data-mode="hijje">' + trHtml('ہجے', 'Hijje', 'Spelling') + '</button>' +
            '</div>' +
          '</div>'
        : '';

      const compoundHtml = tk.id === 2
        ? '<div class="nq-ls-row">' +
            '<span class="nq-ls-label ' + lc + '" ' + la + '>' + escHtml(tr('مرکبات کا انداز', 'Murakkabat Andaz', 'Compound Style')) + '</span>' +
            '<div class="nq-tool-group">' +
              [
                ['color', 'رنگین', 'Rangin', 'Color'],
                ['stripe', 'دھاری', 'Dhari', 'Stripes'],
                ['plain', 'سادہ', 'Sada', 'Plain']
              ].map(function (opt) {
                return '<button type="button" class="nq-tool-btn' + (state.compoundMode === opt[0] ? ' is-active' : '') + '" data-action="set-compound-mode" data-mode="' + opt[0] + '">' +
                  trHtml(opt[1], opt[2], opt[3]) + '</button>';
              }).join('') +
            '</div>' +
          '</div>'
        : '';

      bodyHtml =
        pageChunkHtml +
        '<div class="nq-ls-section">' +
          '<button type="button" class="nq-btn nq-btn-primary nq-ls-play-btn' + (autoRecite.active ? ' is-active' : '') + '" data-action="toggle-auto-recite" aria-pressed="' + (autoRecite.active ? 'true' : 'false') + '">' +
            '<span class="msr" aria-hidden="true">' + (autoRecite.active ? 'stop_circle' : 'play_circle') + '</span>' +
            '<span class="nq-ar-lbl">' + (autoRecite.active ? trHtml('بند کریں', 'Band Karein', 'Stop') : trHtml('سب سنیں', 'Sab Sunein', 'Play All')) + '</span>' +
          '</button>' +
          speedHtml +
          repeatHtml +
          hijjeHtml +
          compoundHtml +
        '</div>' +
        '<div class="nq-ls-actions-grid">' +
          '<button type="button" class="nq-ls-act-btn' + (state.showPhonetic ? ' is-active' : '') + '" data-action="toggle-phonetic" aria-pressed="' + (state.showPhonetic ? 'true' : 'false') + '">' +
            '<span class="msr" aria-hidden="true">translate</span>' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr('تلفظ اشارے', 'Talaffuz', 'Pronunciation')) + '</span>' +
          '</button>' +
          (allowTajweed
            ? '<button type="button" class="nq-ls-act-btn' + (state.tajweed ? ' is-active' : '') + '" data-action="toggle-tajweed" aria-pressed="' + (state.tajweed ? 'true' : 'false') + '">' +
                '<span class="msr" aria-hidden="true">palette</span>' +
                '<span class="' + lc + '" ' + la + '>' + escHtml(tr('تجوید رنگ', 'Tajweed Rang', 'Tajweed Colors')) + '</span>' +
              '</button>'
            : '') +
          '<button type="button" class="nq-ls-act-btn" data-action="open-takhti-videos" data-takhti="' + tk.id + '">' +
            '<span class="msr" aria-hidden="true">smart_display</span>' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr('قاری شارٹس', 'Qari Shorts', 'Haram Qari Shorts') + (tkVideos.length ? ' (' + numLabel(tkVideos.length) + ')' : '')) + '</span>' +
          '</button>' +
          '<button type="button" class="nq-ls-act-btn' + (bmOn ? ' is-active' : '') + '" data-action="bm-takhti" data-takhti="' + tk.id + '">' +
            '<span class="msr" aria-hidden="true">' + (bmOn ? 'bookmark' : 'bookmark_border') + '</span>' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(bmOn ? tr('نشانی لگی ہے', 'Bookmarked', 'Bookmarked') : tr('نشانی لگائیں', 'Nishani', 'Bookmark')) + '</span>' +
          '</button>' +
          '<button type="button" class="nq-ls-act-btn nq-ls-act-wide" data-action="jump-page-from-takhti" data-page="' + firstPg + '" data-takhti="' + tk.id + '">' +
            '<span class="msr" aria-hidden="true">auto_stories</span>' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr('اصل کتاب صفحہ ' + toUrDigits(firstPg) + ' کھولیں', 'Asl Kitab Safha ' + firstPg + ' Kholein', 'Open Original Book Page ' + firstPg)) + '</span>' +
          '</button>' +
        '</div>';
    } else {
      const stagesListHtml = stages.map(function (st) {
        const items = takhtis.filter(function (t) { return t.stage === st.id; });
        if (!items.length) return '';
        return '<div class="nq-drawer-stage" data-stage="' + st.id + '">' +
          '<div class="nq-drawer-stage-head">' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr(st.titleUr, st.titleRo, st.titleEn)) + '</span>' +
          '</div>' +
          '<div class="nq-drawer-list">' +
            items.map(function (t) {
              const done = isTakhtiCompleted(t.id);
              const isCur = t.id === tk.id;
              return '<button type="button" class="nq-drawer-item' + (done ? ' is-done' : '') + (isCur ? ' is-current' : '') + '" data-action="drawer-open-takhti" data-takhti="' + t.id + '">' +
                '<span class="nq-drawer-num" dir="ltr">' + escHtml(t.isAppendix ? '+' : numLabel(t.id)) + '</span>' +
                '<span class="nq-drawer-copy">' +
                  '<span class="nq-drawer-title-txt ' + lc + '" ' + la + '>' + escHtml(getTakhtiTitle(t)) + '</span>' +
                  '<span class="nq-drawer-meta ' + lc + '" ' + la + '>' + escHtml(formatPageBadge(t.pages)) + '</span>' +
                '</span>' +
                (done ? '<span class="nq-drawer-chk" aria-hidden="true"><span class="msr msr-xs">check</span></span>' : '') +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>';
      }).join('');

      bodyHtml =
        '<div class="nq-ls-pn-row">' +
          '<button type="button" class="nq-btn" data-action="prev-takhti"' + (tk.id <= 1 ? ' disabled' : '') + '>' +
            '<span class="msr" aria-hidden="true">' + (state.lang === 'ur' ? 'chevron_right' : 'chevron_left') + '</span>' +
            '<span>' + trHtml('پچھلی تختی', 'Pichli Takhti', 'Prev Takhti') + '</span>' +
          '</button>' +
          '<button type="button" class="nq-btn" data-action="next-takhti"' + (tk.id >= totalTakhtis ? ' disabled' : '') + '>' +
            '<span>' + trHtml('اگلی تختی', 'Agli Takhti', 'Next Takhti') + '</span>' +
            '<span class="msr" aria-hidden="true">' + (state.lang === 'ur' ? 'chevron_left' : 'chevron_right') + '</span>' +
          '</button>' +
        '</div>' +
        '<div class="nq-ls-takhtis-scroll">' + stagesListHtml + '</div>';
    }

    sheet.innerHTML =
      '<div class="nq-sheet-handle" aria-hidden="true"></div>' +
      '<div class="nq-ls-head">' +
        '<h2 id="nq-lesson-sheet-title" class="sr-only">' + escHtml(tr('تختی کے اختیارات اور فہرست', 'Takhti Options aur Fehrist', 'Lesson Controls & Switcher')) + '</h2>' +
        '<div class="nq-ls-tabs" role="tablist">' +
          '<button type="button" class="nq-ls-tab' + (activeTab === 'controls' ? ' is-active' : '') + '" role="tab" aria-selected="' + (activeTab === 'controls' ? 'true' : 'false') + '" data-action="lesson-sheet-tab" data-tab="controls">' +
            trHtml('صفحات اور آڈیو', 'Safhat o Audio', 'Pages & Audio') +
          '</button>' +
          '<button type="button" class="nq-ls-tab' + (activeTab === 'takhtis' ? ' is-active' : '') + '" role="tab" aria-selected="' + (activeTab === 'takhtis' ? 'true' : 'false') + '" data-action="lesson-sheet-tab" data-tab="takhtis">' +
            trHtml('تمام ۲۹ تختیاں', 'Tamam 29 Takhtiyan', 'All 29 Takhtis') +
          '</button>' +
        '</div>' +
        '<button type="button" class="nq-hdr-btn" data-action="close-lesson-sheet" aria-label="' + escHtml(tr('بند کریں', 'Band Karein', 'Close')) + '">' +
          '<span class="msr" aria-hidden="true">close</span>' +
        '</button>' +
      '</div>' +
      '<div class="nq-ls-body">' + bodyHtml + '</div>';
  }

  function openLessonSheet(tabOpt) {
    closeCellMenu();
    closeDrawer(true);
    if (runtime.activeModal) closeAllModals(true);
    captureModalReturnFocus();
    if (tabOpt === 'controls' || tabOpt === 'takhtis') {
      runtime.lessonSheetTab = tabOpt;
    }
    runtime.lessonSheetOpen = true;
    renderLessonSheet();
    const bd = document.getElementById('nq-lesson-sheet-backdrop');
    if (bd) bd.hidden = false;
    const titleBtn = document.getElementById('nq-focus-title-btn');
    if (titleBtn) titleBtn.setAttribute('aria-expanded', 'true');
    const closeBtn = bd ? bd.querySelector('[data-action="close-lesson-sheet"]') : null;
    if (closeBtn && typeof closeBtn.focus === 'function') {
      try { closeBtn.focus({ preventScroll: true }); } catch (_) {}
    }
    NqHistory.push('overlay:sheet');
    bridgeHaptic('tick');
  }

  function closeLessonSheet(silent) {
    if (!runtime.lessonSheetOpen) return;
    runtime.lessonSheetOpen = false;
    const bd = document.getElementById('nq-lesson-sheet-backdrop');
    if (bd) bd.hidden = true;
    const titleBtn = document.getElementById('nq-focus-title-btn');
    if (titleBtn) titleBtn.setAttribute('aria-expanded', 'false');
    if (!silent) {
      const ret = runtime.modalReturnFocus || titleBtn;
      runtime.modalReturnFocus = null;
      if (ret && document.contains(ret) && typeof ret.focus === 'function') {
        try { ret.focus({ preventScroll: true }); } catch (_) {}
      }
    }
    NqHistory.popSilent(1);
    if (!silent) bridgeHaptic('tick');
  }

  // --------------------------------------------------------------------------
  // 7. Complete 25-Type Canonical Hardoi Block Renderer (100% Trilingual)
  // --------------------------------------------------------------------------
  function starOrnamentHtml() {
    return '<span aria-hidden="true" style="display:inline-flex;align-items:center;justify-content:center">' +
      '<svg viewBox="0 0 36 36" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6">' +
      '<rect x="7" y="7" width="22" height="22" rx="1"/>' +
      '<rect x="7" y="7" width="22" height="22" rx="1" transform="rotate(45 18 18)"/>' +
      '<circle cx="18" cy="18" r="3.2" fill="currentColor"/>' +
      '</svg></span>';
  }

  function zoomBtnHtml() {
    return '<button type="button" class="nq-cell-zoom" data-action="zoom-cell" aria-label="' +
      escHtml(tr('بڑا کر کے دیکھیں', 'Bara kar ke dekhein', 'Inspect magnified')) + '">' +
      '<span class="msr" aria-hidden="true">zoom_in</span></button>';
  }

  function renderCellGlyphHtml(ar, innerHtml) {
    const trimmed = String(ar || '').trim();
    if (/^ے[\u064B-\u0652\u0670\u0656\u0657]*$/.test(trimmed)) {
      return '<span class="ur-cell" lang="ur" dir="rtl">' + escHtml(trimmed) + '</span>';
    }
    return '<span class="ar-cell" lang="ar" dir="rtl">' + (innerHtml !== undefined ? innerHtml : escHtml(ar)) + '</span>';
  }

  function getFootnoteMarker(footnoteRefs, rIdx, cIdx, cell) {
    if (cell && cell.footnoteRef) return String(cell.footnoteRef);
    if (!footnoteRefs) return '';
    if (Array.isArray(footnoteRefs)) {
      const hit = footnoteRefs.find(function (f) { return f.row === rIdx && f.col === cIdx; });
      return hit ? String(hit.marker || hit.footnoteRef || hit.ref || '') : '';
    }
    if (typeof footnoteRefs === 'object') {
      const val = footnoteRefs[rIdx + ',' + cIdx];
      if (!val) return '';
      if (typeof val === 'string') return val;
      if (typeof val === 'object') return String(val.footnoteRef || val.marker || val.ref || '');
    }
    return '';
  }

  function renderMakharijSubItems(items) {
    if (!Array.isArray(items) || !items.length) return '';
    const lc = langCls();
    const la = langAttrs();
    return '<div class="nq-hidayat-sublist" style="display:flex;flex-direction:column;gap:8px;margin-top:8px">' +
      items.map(function (mi) {
        if (!mi) return '';
        const ltrs = mi.lettersAr || '';
        return '<div class="nq-hidayat-makh-row" style="display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border-radius:10px;background:var(--surface-2,rgba(0,0,0,0.03))">' +
          (ltrs ? '<button type="button" class="nq-letter-chip ar" lang="ar" dir="rtl" data-speak="' + escHtml(ltrs) + '" style="flex-shrink:0">' + escHtml(ltrs) + '</button>' : '') +
          '<div class="' + lc + '" ' + la + ' style="flex:1">' + txHtml(mi.textUr || '') + '</div>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function renderNestedRuleBox(rb) {
    if (!rb || typeof rb !== 'object') return '';
    const lc = langCls();
    const la = langAttrs();
    const ltrs = Array.isArray(rb.lettersAr) ? rb.lettersAr : (Array.isArray(rb.letters) ? rb.letters : []);
    return '<div class="nq-rule-box" style="margin-top:10px">' +
      (rb.titleUr ? '<div class="nq-rule-title ' + lc + '" ' + la + '>' + escHtml(tx(rb.titleUr)) + '</div>' : '') +
      (rb.textUr ? '<p class="nq-rule-text ' + lc + '" ' + la + '>' + txHtml(rb.textUr) + '</p>' : '') +
      (ltrs.length ? '<div class="nq-letter-chip-row">' + ltrs.map(function (l) {
        return '<button type="button" class="nq-letter-chip ar" lang="ar" dir="rtl" data-speak="' + escHtml(l) + '">' + escHtml(l) + '</button>';
      }).join('') + '</div>' : '') +
    '</div>';
  }

  function renderDotRecognitionBox(dotCell) {
    if (!dotCell || !dotCell.dotBox) return '';
    const lc = langCls();
    const la = langAttrs();
    const patterns = Array.isArray(dotCell.patterns) ? dotCell.patterns : [];
    return '<div class="nq-dot-box">' +
      (dotCell.headingUr ? '<div class="nq-rule-title ' + lc + '" ' + la + ' style="margin-bottom:8px">' + escHtml(tx(dotCell.headingUr)) + '</div>' : '') +
      '<div class="nq-letter-chip-row" style="justify-content:center;gap:10px;flex-wrap:wrap">' +
        patterns.map(function (pt) {
          const posLabel = pt.position === 'below'
            ? tr('نیچے', 'Neeche', 'below')
            : tr('اوپر', 'Oopar', 'above');
          const dotLabel = tr(
            toUrDigits(pt.dots) + ' نقطے ' + posLabel,
            pt.dots + (pt.dots === 1 ? ' nuqta ' : ' nuqte ') + posLabel,
            pt.dots + (pt.dots === 1 ? ' dot ' : ' dots ') + posLabel
          );
          return '<button type="button" class="nq-letter-chip" style="flex-direction:column;min-width:68px;padding:6px 10px;gap:2px" data-speak="' + escHtml(pt.letter || '') + '" data-kind="letter" data-takhti="1">' +
            '<span class="ar" lang="ar" dir="rtl" style="font-size:28px;line-height:1.2">' + escHtml(pt.displayGlyph || pt.letter || '') + '</span>' +
            '<span class="' + lc + '" ' + la + ' style="font-size:11.5px;color:var(--muted);line-height:1.25">' + escHtml(getLocalizedLetterName(pt.letter)) + '</span>' +
            '<span class="' + lc + '" ' + la + ' style="font-size:10.5px;opacity:0.78;line-height:1.2">' + escHtml(dotLabel) + '</span>' +
          '</button>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderBlock(b, ctx) {
    if (!b || !b.type) return '';
    const takhtiNum = b.takhtiNum || (ctx && ctx.takhtiId) || 0;
    const allowTajweed = !!(ctx && ctx.allowTajweed !== false) && (takhtiNum >= 4 || takhtiNum === 0);
    const lc = langCls();
    const la = langAttrs();

    switch (b.type) {
      case 'title_page': {
        const fields = Array.isArray(b.formFields) ? b.formFields : ['اسم گرامی متعلم :', 'اسم گرامی متعلقہ استاذ :', 'مدرسہ / مکتب :'];
        const profKeys = ['student', 'teacher', 'madrasa'];
        return '<section class="nq-title-page">' +
          '<div class="nq-dua-banner nq-phrase" role="button" tabindex="0" data-speak="' + escHtml(b.bismillahAr || '') + '" style="width:100%">' +
            '<div class="nq-dua-line ar" lang="ar" dir="rtl">' + renderArabicText(b.bismillahAr || '', allowTajweed) + '</div>' +
          '</div>' +
          '<div class="nq-rule-box" style="width:100%;text-align:center">' +
            '<div class="nq-dua-line nq-phrase ar" role="button" tabindex="0" lang="ar" dir="rtl" data-speak="' + escHtml(b.hadithAr || '') + '">' +
              renderArabicText(b.hadithAr || '', allowTajweed) + '</div>' +
            '<div class="nq-rule-text ' + lc + '" ' + la + '>' + txHtml(b.hadithUr || '') + '</div>' +
          '</div>' +
          '<div class="nq-title-calligraphy ar" lang="ar" dir="rtl">' + escHtml(b.titleCalligraphy || b.titleUr || '') + '</div>' +
          '<h1 class="nq-heading ' + lc + '" ' + la + ' style="margin:0">' + escHtml(tx(b.titleUr || '')) + '</h1>' +
          (b.subtitleUr ? '<p class="nq-prose ' + lc + '" ' + la + ' style="text-align:center;max-width:560px">' + txHtml(b.subtitleUr) + '</p>' : '') +
          '<div class="nq-title-form-box">' +
            fields.map(function (lbl, idx) {
              const pk = profKeys[idx] || ('field_' + idx);
              const val = state.profile[pk] || '';
              return '<label style="display:flex;flex-direction:column;gap:4px;margin-bottom:10px">' +
                '<span class="' + lc + '" ' + la + '>' + escHtml(tx(lbl)) + '</span>' +
                '<input type="text" class="nq-input ' + lc + '" ' + la + ' data-profile-key="' + escHtml(pk) + '" value="' + escHtml(val) + '" placeholder="' + escHtml(tr('یہاں نام لکھیں...', 'Yahan naam likhein...', 'Enter name...')) + '">' +
              '</label>';
            }).join('') +
          '</div>' +
        '</section>';
      }

      case 'dua_banner': {
        const lines = Array.isArray(b.lines) ? b.lines : [];
        return '<div class="nq-dua-banner">' +
          lines.map(function (ln) {
            return '<div class="nq-dua-line nq-phrase ar" role="button" tabindex="0" lang="ar" dir="rtl" data-speak="' + escHtml(ln) + '">' +
              renderArabicText(ln, allowTajweed) + '</div>';
          }).join('') +
          (b.textUr ? '<div class="' + lc + '" ' + la + ' style="margin-top:4px">' + txHtml(b.textUr) + '</div>' : '') +
        '</div>';
      }

      case 'banner': {
        if (ctx && ctx.inTakhtiView) return '';
        const numText = b.numUr ? ('تَخْتِیْ نَمْبَرْ ' + b.numUr) : '';
        const rawTitle = (b.titleUr || b.text || '').trim();
        let subTitle = rawTitle;
        if (state.lang === 'ur' && numText) {
          subTitle = subTitle.replace(/^تَ?خْ?تِ?یْ?\s*نَ?مْ?بَ?رْ?\s*\(?[۰-۹0-9]+\)?\s*[:\-]?\s*/, '').trim();
        } else if (state.lang !== 'ur') {
          subTitle = tx(rawTitle);
        }
        return '<div class="nq-banner-cartouche">' +
          (numText ? '<div class="nq-banner-title-ar ar" lang="ar" dir="rtl">' + escHtml(numText) + '</div>' : '') +
          (subTitle ? '<div class="nq-banner-sub-ur ' + lc + '" ' + la + '>' + escHtml(subTitle) + '</div>' : '') +
        '</div>';
      }

      case 'section_banner': {
        return '<div class="nq-section-banner">' +
          '<span class="nq-phrase ar" role="button" tabindex="0" lang="ar" dir="rtl" data-speak="' + escHtml(b.textAr || '') + '">' +
            escHtml(b.textAr || '') +
          '</span>' +
        '</div>';
      }

      case 'part_banner': {
        return '<div class="nq-part-banner ' + lc + '" ' + la + '>' + txHtml(b.textUr || '') + '</div>';
      }

      case 'section_symbol': {
        return '<div class="nq-section-symbol">' +
          '<button type="button" class="nq-letter-chip nq-phrase ar" lang="ar" dir="rtl" data-speak="' + escHtml(b.textAr || '') + '">' +
            escHtml(b.textAr || '') +
          '</button>' +
        '</div>';
      }

      case 'heading': {
        const lvl = clampInt(b.level, 1, 3, 2);
        const tag = lvl === 1 ? 'h2' : (lvl === 2 ? 'h3' : 'h4');
        return '<div class="nq-heading">' +
          (b.textAr ? '<div class="nq-phrase ar" role="button" tabindex="0" lang="ar" dir="rtl" data-speak="' + escHtml(b.textAr) + '">' + renderArabicText(b.textAr, allowTajweed) + '</div>' : '') +
          (b.textUr ? '<' + tag + ' class="' + lc + '" ' + la + ' style="margin:4px 0">' + txHtml(b.textUr) + '</' + tag + '>' : '') +
          (b.subtitleUr ? '<div class="' + lc + '" ' + la + ' style="opacity:0.8">' + txHtml(b.subtitleUr) + '</div>' : '') +
        '</div>';
      }

      case 'prose': {
        const role = b.role || 'body';
        const isSig = role === 'signature';
        const dates = Array.isArray(b.datesUr) ? b.datesUr.filter(Boolean) : [];
        return '<div class="nq-prose' + (isSig ? ' is-signature' : '') + (role === 'instruction' || role === 'note' ? ' nq-rule-box' : '') + '">' +
          (b.labelUr ? '<div class="nq-rule-title ' + lc + '" ' + la + '>' + escHtml(tx(b.labelUr)) + '</div>' : '') +
          (b.textUr ? '<p class="' + lc + '" ' + la + ' style="margin:0">' + txHtml(b.textUr) + '</p>' : '') +
          (dates.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;justify-content:flex-end">' + dates.map(function (d) {
            return '<span class="nq-pill ' + lc + '" ' + la + '>' + escHtml(tx(d)) + '</span>';
          }).join('') + '</div>' : '') +
          (b.citationUr && (!b.textUr || b.textUr.indexOf(b.citationUr) === -1)
            ? '<div class="nq-citation-pill ' + lc + '" ' + la + ' style="margin-top:6px;display:inline-block">' + escHtml(tx(b.citationUr)) + '</div>' : '') +
        '</div>';
      }

      case 'list': {
        const items = Array.isArray(b.items) ? b.items : [];
        return '<ol class="nq-list">' +
          items.map(function (it) {
            const lbl = it.label ? (state.lang === 'ur' ? it.label : toAsciiDigits(it.label).replace(/[؂؎]/g, '')) : '';
            return '<li class="nq-list-item">' +
              (lbl ? '<span class="nq-list-badge ' + lc + '" ' + la + '>' + escHtml(lbl) + '</span>' : '') +
              '<span class="' + lc + '" ' + la + '>' + txHtml(it.textUr || '') +
                (it.citationUr ? ' <span class="nq-pill" style="padding:1px 8px">' + escHtml(tx(it.citationUr)) + '</span>' : '') +
              '</span>' +
            '</li>';
          }).join('') +
        '</ol>';
      }

      case 'hidayat': {
        const pts = Array.isArray(b.points) ? b.points : [];
        const ex = Array.isArray(b.examplesAr) ? b.examplesAr.filter(Boolean) : [];
        const titleBase = b.titleUr ? tx(b.titleUr) : '';
        const contSuffix = b.isContinuation ? (' ' + tr('(بقیہ)', '(Baqiyah)', '(cont.)')) : '';
        const pgSuffix = b.printedPage
          ? (' (' + tr('صفحہ ' + b.printedPage, 'Safha ' + toAsciiDigits(b.printedPage), 'p. ' + toAsciiDigits(b.printedPage)) + ')')
          : '';
        return '<section class="nq-rule-box">' +
          (titleBase ? '<div class="nq-rule-title ' + lc + '" ' + la + '>' + escHtml(titleBase + pgSuffix + contSuffix) + '</div>' : '') +
          (b.textUr ? '<p class="nq-rule-text ' + lc + '" ' + la + '>' + txHtml(b.textUr) + '</p>' : '') +
          (pts.length ? '<ol class="nq-list">' + pts.map(function (pt) {
            if (!pt) return '';
            const showBadge = !pt.unnumbered && !pt.continuedFromPreviousPage;
            let badgeText = '';
            if (showBadge) {
              if (pt.marker) badgeText = state.lang === 'ur' ? pt.marker : toAsciiDigits(pt.marker).replace(/[؎؂]/g, '');
              else if (pt.markerUr) badgeText = state.lang === 'ur' ? pt.markerUr : toAsciiDigits(pt.markerUr);
              else if (pt.num !== undefined && pt.num !== null && pt.num !== '') {
                badgeText = typeof pt.num === 'number' ? numLabel(pt.num) : (state.lang === 'ur' ? String(pt.num) : toAsciiDigits(pt.num));
              }
            }
            const ptEx = [].concat(
              Array.isArray(pt.arabicExamples) ? pt.arabicExamples : [],
              Array.isArray(pt.examplesAr) ? pt.examplesAr : []
            ).filter(Boolean);
            const ptTitle = pt.titleUr ? tx(pt.titleUr) : '';
            const ptBody = pt.textUr ? txHtml(pt.textUr) : '';
            const showSeparateTitle = ptTitle && (!pt.textUr || (state.lang !== 'ur' && tx(pt.textUr).toLowerCase().indexOf(ptTitle.toLowerCase()) !== 0) || (state.lang === 'ur' && pt.textUr.indexOf(pt.titleUr) !== 0));
            const condHtml = (!pt.textUr && Array.isArray(pt.conditions) && pt.conditions.length)
              ? '<ul style="margin:6px 0 0;padding-inline-start:18px;display:flex;flex-direction:column;gap:4px">' +
                  pt.conditions.map(function (c) {
                    return '<li class="' + lc + '" ' + la + '>' + txHtml(c.textUr || '') + '</li>';
                  }).join('') +
                '</ul>'
              : '';
            return '<li class="nq-list-item" style="align-items:flex-start">' +
              (badgeText ? '<span class="nq-list-badge ' + lc + '">' + escHtml(badgeText) + '</span>' : '') +
              '<div style="flex:1;min-width:0">' +
                (showSeparateTitle ? '<div class="nq-rule-title ' + lc + '" ' + la + ' style="margin-bottom:3px">' + escHtml(ptTitle) + '</div>' : '') +
                (ptBody ? '<div class="' + lc + '" ' + la + '>' + ptBody + '</div>' : '') +
                condHtml +
                renderMakharijSubItems(pt.makharijItems) +
                renderNestedRuleBox(pt.ruleBox) +
                renderMakharijSubItems(pt.closingMakharijItems) +
                (ptEx.length ? '<div class="nq-letter-chip-row" style="margin-top:8px">' + ptEx.map(function (a) {
                  return '<button type="button" class="nq-letter-chip ar" lang="ar" dir="rtl" data-speak="' + escHtml(a) + '">' + escHtml(a) + '</button>';
                }).join('') + '</div>' : '') +
              '</div>' +
            '</li>';
          }).join('') + '</ol>' : '') +
          (ex.length ? '<div class="nq-letter-chip-row">' + ex.map(function (a) {
            return '<button type="button" class="nq-letter-chip ar" lang="ar" dir="rtl" data-speak="' + escHtml(a) + '">' + escHtml(a) + '</button>';
          }).join('') + '</div>' : '') +
        '</section>';
      }

      case 'rule_box': {
        const letters = Array.isArray(b.letters) ? b.letters.filter(Boolean)
          : (Array.isArray(b.lettersAr) ? b.lettersAr.filter(Boolean) : []);
        const items = Array.isArray(b.items) ? b.items : [];
        const showLead = !!(b.leadUr && (!b.textUr || b.textUr.indexOf(b.leadUr) === -1));
        return '<section class="nq-rule-box">' +
          (b.subTopic ? '<div class="nq-rule-title ' + lc + '" ' + la + '>' + escHtml(tx(b.subTopic)) + '</div>' : '') +
          (showLead ? '<div class="nq-rule-title ' + lc + '" ' + la + '>' + escHtml(tx(b.leadUr)) + '</div>' : '') +
          (b.textUr ? '<p class="nq-rule-text ' + lc + '" ' + la + '>' + txHtml(b.textUr) + '</p>' : '') +
          (letters.length ? '<div class="nq-letter-chip-row">' + letters.map(function (l) {
            return '<button type="button" class="nq-letter-chip ar" lang="ar" dir="rtl" data-speak="' + escHtml(l) + '">' + escHtml(l) + '</button>';
          }).join('') + '</div>' : '') +
          (items.length ? '<div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">' + items.map(function (it) {
            if (typeof it === 'string') {
              return '<div class="nq-rule-text ' + lc + '" ' + la + '>' + txHtml(it) + '</div>';
            }
            if (!it || typeof it !== 'object') return '';
            const subLtrs = Array.isArray(it.letters) ? it.letters.filter(Boolean) : [];
            const hasFullText = !!it.textUr;
            const showStandaloneLabel = !!(it.labelUr && (!hasFullText || (state.lang === 'ur' && it.textUr.indexOf(it.labelUr) === -1)));
            return '<div>' +
              (showStandaloneLabel
                ? '<div class="nq-rule-title ' + lc + '" ' + la + '>' + (it.num ? escHtml(it.num) + ' ' : '') + escHtml(tx(it.labelUr)) + '</div>'
                : '') +
              (hasFullText ? '<div class="nq-rule-text ' + lc + '" ' + la + '>' + txHtml(it.textUr) + '</div>' : '') +
              (subLtrs.length ? '<div class="nq-letter-chip-row">' + subLtrs.map(function (l) {
                return '<button type="button" class="nq-letter-chip ar" lang="ar" dir="rtl" data-speak="' + escHtml(l) + '">' + escHtml(l) + '</button>';
              }).join('') + '</div>' : '') +
            '</div>';
          }).join('') + '</div>' : '') +
        '</section>';
      }

      case 'mufradat_grid': {
        const rows = Array.isArray(b.rows) ? b.rows : [];
        const flatCells = [];
        const dotBoxes = [];
        rows.forEach(function (row) {
          (row || []).forEach(function (cell) {
            if (cell && cell.dotBox) {
              dotBoxes.push(cell);
              flatCells.push({ ornament: true });
            } else {
              flatCells.push(cell);
            }
          });
        });
        return '<section>' +
          '<div class="nq-mufradat-grid">' +
            flatCells.map(function (cell) {
              if (!cell || cell.empty) {
                return '<div class="nq-mufradat-cell is-empty" aria-hidden="true"></div>';
              }
              if (cell.ornament) {
                return '<div class="nq-ornament-cell" aria-hidden="true">' + starOrnamentHtml() + '</div>';
              }
              const ar = cell.ar || '';
              const ltr = getLetterInfo(ar);
              const posCls = cell.namePosition === 'bottom-left' ? ' pos-bottom-left' : '';
              const displayName = getLocalizedLetterName(ar, cell.nameUr || (ltr && ltr.nameUr) || '');
              return '<div class="nq-cell nq-mufradat-cell has-zoom" ' +
                'data-speak="' + escHtml(ar) + '" data-kind="letter" data-name-ur="' + escHtml(cell.nameUr || (ltr && ltr.nameUr) || '') + '" data-takhti="1">' +
                '<button type="button" class="nq-cell-hit">' +
                  renderCellGlyphHtml(ar) +
                '</button>' +
                '<div class="nq-cell-foot">' +
                  zoomBtnHtml() +
                  (displayName ? '<span class="nq-cell-name' + posCls + ' ' + lc + '" ' + la + '>' + escHtml(displayName) + '</span>' : '') +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
          dotBoxes.map(renderDotRecognitionBox).join('') +
        '</section>';
      }

      case 'joined_forms': {
        const rows = Array.isArray(b.rows) ? b.rows : [];
        const flat = rows.reduce(function (acc, r) { return acc.concat(r || []); }, []);
        return '<section>' +
          (b.headingUr ? '<div class="nq-heading ' + lc + '" ' + la + '>' + escHtml(tx(b.headingUr)) + '</div>' : '') +
          '<div class="nq-joined-forms-grid">' +
            flat.map(function (item) {
              if (!item || !item.base) return '';
              const forms = Array.isArray(item.forms) ? item.forms : [];
              const ltrLabel = getLocalizedLetterName(item.base);
              return '<div class="nq-cell nq-joined-card" role="button" tabindex="0" data-speak="' + escHtml(item.base) + '" data-kind="letter" data-takhti="2">' +
                '<div class="nq-joined-base" lang="ar" dir="rtl">' + escHtml(item.base) + '</div>' +
                '<div class="nq-joined-variants">' +
                  forms.map(function (f) {
                    return '<span class="ar-cell" lang="ar" dir="rtl">' + escHtml(f.glyph || '') + '</span>';
                  }).join('') +
                '</div>' +
                (state.showPhonetic && state.lang !== 'ur' ? '<span class="nq-cell-phon" dir="ltr">' + escHtml(ltrLabel) + '</span>' : '') +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>';
      }

      case 'murakkabat_group': {
        const anchors = Array.isArray(b.anchors) ? b.anchors : [];
        const rows = Array.isArray(b.rows) ? b.rows : [];
        const maxCols = rows.reduce(function (mx, r) { return Math.max(mx, (r || []).length); }, 4);
        const cols = Math.min(6, Math.max(3, maxCols));
        const flat = [];
        rows.forEach(function (r) { (r || []).forEach(function (c) { flat.push(c); }); });
        return '<section class="nq-murakkabat-group">' +
          (anchors.length ? '<div class="nq-anchor-row">' +
            anchors.map(function (a) {
              return '<button type="button" class="nq-anchor-circle" lang="ar" dir="rtl" data-speak="' + escHtml(a) + '">' + escHtml(a) + '</button>';
            }).join('') +
          '</div>' : '') +
          '<div class="nq-drill-grid" data-cols="' + cols + '" style="--cols:' + cols + ';margin:0;border:none;border-radius:0">' +
            flat.map(function (cell) {
              if (!cell || cell.empty) return '<div class="nq-cell is-empty" aria-hidden="true"></div>';
              if (cell.ornament) return '<div class="nq-ornament-cell" aria-hidden="true">' + starOrnamentHtml() + '</div>';
              const ar = cell.ar || '';
              const partsAttr = Array.isArray(cell.parts) ? escHtml(cell.parts.join('|')) : '';
              const shapeAttr = cell.shapeNote ? escHtml(cell.shapeNote) : '';
              return '<div class="nq-cell nq-compound-cell has-zoom" ' +
                'data-speak="' + escHtml(ar) + '" data-kind="compound" data-parts="' + partsAttr + '" data-shape-note="' + shapeAttr + '" data-takhti="2">' +
                '<button type="button" class="nq-cell-hit">' +
                  '<span class="ar-cell" lang="ar" dir="rtl">' + renderCompoundHtml(cell) + '</span>' +
                  cellPhonHtml(ar, 2, { parts: cell.parts }) +
                '</button>' +
                '<div class="nq-cell-foot">' +
                  zoomBtnHtml() +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>';
      }

      case 'drill_grid': {
        const rows = Array.isArray(b.rows) ? b.rows : [];
        const inferredCols = rows.reduce(function (mx, r) { return Math.max(mx, (r || []).length); }, 4);
        const rawCols = (b.cols && b.cols > 0) ? b.cols : inferredCols;
        const wrapped = rawCols > 6;
        const flatNonEmpty = [];
        rows.forEach(function (row) {
          (row || []).forEach(function (cell) {
            if (cell && !cell.empty) flatNonEmpty.push(cell);
          });
        });
        let cols = wrapped ? Math.min(6, Math.max(2, Math.ceil(rawCols / 2))) : Math.min(6, Math.max(2, rawCols));
        // Fix 9-col Takhti 1 Imtihan (25 real letters -> 5x5) and 8-col 30-letter grids (30 -> 5x6) symmetry
        if (wrapped && flatNonEmpty.length === 25) cols = 5;
        else if (wrapped && flatNonEmpty.length === 30) cols = 5;

        const role = b.role || 'grid';
        const isCompoundImtihan = role === 'imtihan_words';
        const cellsHtml = [];
        rows.forEach(function (row, rIdx) {
          (row || []).forEach(function (cell, cIdx) {
            if (!cell || cell.empty) {
              if (!wrapped) cellsHtml.push('<div class="nq-cell is-empty" aria-hidden="true"></div>');
              return;
            }
            if (cell.ornament) {
              cellsHtml.push('<div class="nq-ornament-cell" aria-hidden="true">' + starOrnamentHtml() + '</div>');
              return;
            }
            const ar = typeof cell === 'string' ? cell : (cell.ar || '');
            if (!ar) {
              if (!wrapped) cellsHtml.push('<div class="nq-cell is-empty" aria-hidden="true"></div>');
              return;
            }
            const fn = getFootnoteMarker(b.footnoteRefs, rIdx, cIdx, cell);
            const partsAttr = Array.isArray(cell.parts) ? escHtml(cell.parts.join('|')) : '';
            const innerHtml = (isCompoundImtihan || (takhtiNum === 2 && cell.parts))
              ? renderCompoundHtml(cell)
              : renderArabicText(ar, allowTajweed);
            cellsHtml.push(
              '<div class="nq-cell has-zoom' + (isCompoundImtihan ? ' nq-compound-cell' : '') + '" ' +
              'data-speak="' + escHtml(ar) + '" data-kind="' + (isCompoundImtihan ? 'compound' : 'drill') + '" ' +
              (partsAttr ? 'data-parts="' + partsAttr + '" ' : '') + 'data-takhti="' + takhtiNum + '">' +
                (fn ? '<span class="nq-cell-footnote-ref" aria-hidden="true">' + escHtml(fn) + '</span>' : '') +
                '<button type="button" class="nq-cell-hit">' +
                  renderCellGlyphHtml(ar, innerHtml) +
                  cellPhonHtml(ar, takhtiNum, { parts: cell.parts }) +
                '</button>' +
                '<div class="nq-cell-foot">' +
                  zoomBtnHtml() +
                '</div>' +
              '</div>'
            );
          });
        });

        return '<section>' +
          (b.headingAr ? '<div class="nq-drill-heading ar" lang="ar" dir="rtl">' +
            (b.ornamentalFlanks ? '<span class="nq-drill-sep" aria-hidden="true">❖</span> ' : '') +
            '<span class="nq-phrase" role="button" tabindex="0" data-speak="' + escHtml(b.headingAr) + '">' + escHtml(b.headingAr) + '</span>' +
            (b.ornamentalFlanks ? ' <span class="nq-drill-sep" aria-hidden="true">❖</span>' : '') +
          '</div>' : '') +
          (b.labelUr ? '<div class="nq-heading ' + lc + '" ' + la + ' style="margin:8px 0 4px">' + txHtml(b.labelUr) + '</div>' : '') +
          '<div class="nq-drill-grid" data-cols="' + cols + '" style="--cols:' + cols + '">' + cellsHtml.join('') + '</div>' +
        '</section>';
      }

      case 'comparison_table': {
        const rows = Array.isArray(b.rows) ? b.rows : [];
        const colCount = rows.length && Array.isArray(rows[0]) ? rows[0].length : 3;
        const headLabel = tr('تنوین | نونِ ساکن', 'Tanween | Noon Sakin', 'Tanween | Noon Sakin');
        const theadHtml = '<thead><tr>' +
          Array.from({ length: colCount }).map(function () {
            return '<th class="' + lc + '" ' + la + ' style="padding:8px 6px;font-size:13px;border-bottom:1.5px solid var(--paper-line,var(--border));text-align:center">' +
              escHtml(headLabel) + '</th>';
          }).join('') +
        '</tr></thead>';
        return '<div class="nq-table-scroll"><table class="nq-comparison-table">' + theadHtml + '<tbody>' +
          rows.map(function (row) {
            return '<tr>' + (row || []).map(function (cell) {
              if (!cell) return '<td></td>';
              const lAr = cell.tanween || '';
              const rAr = cell.nunSakin || '';
              return '<td><div style="display:flex;align-items:center;justify-content:center;gap:6px;direction:rtl">' +
                '<button type="button" class="nq-cell nq-drill-phrase" style="border:none;min-height:48px;padding:4px 8px;flex-direction:column" data-speak="' + escHtml(lAr) + '" data-kind="drill" data-takhti="' + takhtiNum + '">' +
                  '<span class="ar-cell" lang="ar" dir="rtl">' + renderArabicText(lAr, allowTajweed) + '</span>' +
                  cellPhonHtml(lAr, takhtiNum) +
                '</button>' +
                '<span class="nq-drill-sep" aria-hidden="true">|</span>' +
                '<button type="button" class="nq-cell nq-drill-phrase" style="border:none;min-height:48px;padding:4px 8px;flex-direction:column" data-speak="' + escHtml(rAr) + '" data-kind="drill" data-takhti="' + takhtiNum + '">' +
                  '<span class="ar-cell" lang="ar" dir="rtl">' + renderArabicText(rAr, allowTajweed) + '</span>' +
                  cellPhonHtml(rAr, takhtiNum) +
                '</button>' +
              '</div></td>';
            }).join('') + '</tr>';
          }).join('') +
        '</tbody></table></div>';
      }

      case 'labeled_drills': {
        const groups = Array.isArray(b.groups) ? b.groups : [];
        const sep = b.separator || '•';
        return '<div class="nq-table-scroll"><table class="nq-labeled-table"><tbody>' +
          groups.map(function (g) {
            const rows = Array.isArray(g.rows) ? g.rows : [];
            return '<tr>' +
              '<th style="width:128px"><span class="nq-row-label ' + lc + '" ' + la + '>' + escHtml(tx(g.labelUr || '')) + '</span></th>' +
              '<td>' +
                rows.map(function (row) {
                  return '<div class="nq-drill-row" style="border-bottom:none;padding:6px 4px">' +
                    (row || []).map(function (phrase, idx) {
                      const ar = typeof phrase === 'string' ? phrase : (phrase && phrase.ar ? phrase.ar : '');
                      if (!ar) return '';
                      return '<span class="nq-drill-phrase nq-phrase" role="button" tabindex="0" style="display:inline-flex;flex-direction:column;align-items:center" data-speak="' + escHtml(ar) + '" data-kind="phrase" data-takhti="' + takhtiNum + '">' +
                        '<span class="ar-cell" lang="ar" dir="rtl">' + renderArabicText(ar, allowTajweed) + '</span>' +
                        cellPhonHtml(ar, takhtiNum) +
                      '</span>' +
                      (idx < row.length - 1 ? '<span class="nq-drill-sep" aria-hidden="true">' + escHtml(sep) + '</span>' : '');
                    }).join('') +
                  '</div>';
                }).join('') +
              '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>';
      }

      case 'drill_rows': {
        const verses = Array.isArray(b.completeVerses) ? b.completeVerses.filter(Boolean) : [];
        const rows = Array.isArray(b.rows) ? b.rows : [];
        return '<div class="nq-drill-rows">' +
          (b.sectionUr ? '<div class="nq-drill-heading ' + lc + '" ' + la + '>' + txHtml(b.sectionUr) + '</div>' : '') +
          verses.map(function (v) {
            return '<div class="nq-drill-row">' +
              '<div class="nq-drill-phrase nq-phrase" role="button" tabindex="0" style="display:flex;flex-direction:column;align-items:center" data-speak="' + escHtml(v) + '" data-kind="phrase" data-takhti="' + takhtiNum + '">' +
                '<span class="ar-cell" lang="ar" dir="rtl">' + renderArabicText(v, allowTajweed) + '</span>' +
                cellPhonHtml(v, takhtiNum) +
              '</div>' +
            '</div>';
          }).join('') +
          rows.map(function (r) {
            const items = Array.isArray(r.items) ? r.items : [];
            const sep = r.separator || '';
            return '<div class="nq-drill-row">' +
              (r.ornamentalFlanks ? '<span class="nq-drill-sep" aria-hidden="true">❖</span>' : '') +
              items.map(function (it, idx) {
                const ar = typeof it === 'string' ? it : (it && it.ar ? it.ar : '');
                if (!ar) return '';
                const waqfList = (it && Array.isArray(it.waqfMarks))
                  ? it.waqfMarks
                      .map(function (w) { return typeof w === 'string' ? w : (w && w.symbol ? w.symbol : ''); })
                      .filter(function (sym) { return sym && !(sym === '○' && ar.indexOf('○') !== -1); })
                  : [];
                const waqf = waqfList.length
                  ? ' <span class="nq-pill ar" lang="ar" style="padding:0 6px;font-size:18px">' + escHtml(waqfList.join(' ')) + '</span>' : '';
                const sepAfter = (idx < items.length - 1 && (it.separatorAfter || sep))
                  ? '<span class="nq-drill-sep" aria-hidden="true">' + escHtml(it.separatorAfter || sep) + '</span>' : '';
                return '<div class="nq-drill-phrase nq-phrase" role="button" tabindex="0" style="display:inline-flex;flex-direction:column;align-items:center" data-speak="' + escHtml(ar) + '" data-kind="phrase" data-takhti="' + takhtiNum + '">' +
                  '<span class="ar-cell" lang="ar" dir="rtl">' + renderArabicText(ar, allowTajweed) + waqf + '</span>' +
                  cellPhonHtml(ar, takhtiNum) +
                '</div>' + sepAfter;
              }).join('') +
              (r.ornamentalFlanks ? '<span class="nq-drill-sep" aria-hidden="true">❖</span>' : '') +
            '</div>';
          }).join('') +
        '</div>';
      }

      case 'rasmul_khat': {
        const rows = Array.isArray(b.rows) ? b.rows : [];
        const flat = [];
        rows.forEach(function (r) { (r || []).forEach(function (item) { if (item && item.written) flat.push(item); }); });
        const arrow = state.lang === 'ur' ? '←' : '→';
        return '<div class="nq-rasmul-khat-grid">' +
          flat.map(function (item) {
            const speakTxt = item.pronounced || item.written;
            const refText = item.referenceUr ? tx(item.referenceUr) : '';
            const silentNote = item.silentLetter
              ? tr(
                  'خاموش حرف: ' + item.silentLetter,
                  'Khamosh harf: ' + item.silentLetter,
                  'Silent letter: ' + item.silentLetter
                )
              : '';
            return '<div class="nq-rasmul-card nq-cell" role="button" tabindex="0" ' +
              'data-speak="' + escHtml(speakTxt) + '" data-kind="rasm" data-written="' + escHtml(item.written) + '" ' +
              'data-pronounced="' + escHtml(item.pronounced || '') + '" data-ref="' + escHtml(item.referenceUr || '') + '" data-takhti="25">' +
              '<div class="nq-rasmul-col">' +
                '<span class="nq-rasmul-label">' + trHtml('لکھا ہوا', 'Likha Hua', 'Written') + '</span>' +
                '<span class="ar-cell" lang="ar" dir="rtl">' + renderArabicText(item.written, allowTajweed) + '</span>' +
              '</div>' +
              '<span class="nq-rasmul-arrow" aria-hidden="true">' + arrow + '</span>' +
              '<div class="nq-rasmul-col">' +
                '<span class="nq-rasmul-label">' + trHtml('پڑھا ہوا', 'Parha Hua', 'Pronounced') + '</span>' +
                '<span class="ar-cell" lang="ar" dir="rtl">' + renderArabicText(item.pronounced || '', allowTajweed) + '</span>' +
                cellPhonHtml(item.pronounced || item.written, 25) +
              '</div>' +
              (refText ? '<span class="nq-citation-pill ' + lc + '" ' + la + '>' + escHtml(refText) + '</span>' : '') +
              (silentNote ? '<span class="nq-citation-pill ' + lc + '" ' + la + ' style="opacity:0.82">' + formatMixedHtml(silentNote) + '</span>' : '') +
            '</div>';
          }).join('') +
        '</div>';
      }

      case 'waqf_signs': {
        const headers = Array.isArray(b.headersUr) ? b.headersUr : [];
        const allSigns = [].concat(b.rightColumn || [], b.leftColumn || []);
        const headHtml = headers.length >= 2
          ? '<div style="display:flex;justify-content:space-between;padding:4px 10px 8px;font-weight:600;color:var(--muted);font-size:13px">' +
              '<span class="' + lc + '" ' + la + '>' + escHtml(tx(headers[0])) + '</span>' +
              '<span class="' + lc + '" ' + la + '>' + escHtml(tx(headers[1])) + '</span>' +
            '</div>'
          : '';
        return '<section>' + headHtml + '<div class="nq-waqf-grid">' +
          allSigns.map(function (s) {
            return '<div class="nq-waqf-card">' +
              '<div class="nq-waqf-sym" lang="ar" dir="rtl">' + escHtml(s.symbol || '') + '</div>' +
              '<div class="nq-waqf-body">' +
                '<div class="nq-waqf-desc ' + lc + '" ' + la + '>' + txHtml(s.explanationUr || '') + '</div>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div></section>';
      }

      case 'kalima': {
        const rows = Array.isArray(b.rows) ? b.rows : [];
        const rowArList = rows.map(function (r) { return r.arabic || ''; }).filter(Boolean);
        const fullAr = b.fullArabic || rowArList.join(' ');
        const badgeText = tx(b.badgeUr || '');
        const rowsJson = escHtml(JSON.stringify(rowArList));
        return '<section class="nq-kalima-card">' +
          '<div class="nq-kalima-head">' +
            '<span class="nq-kalima-badge ' + lc + '" ' + la + '>' +
              '<span>' + escHtml(numLabel(b.order || '')) + '.</span> ' +
              '<span>' + escHtml(badgeText) + '</span>' +
            '</span>' +
            '<button type="button" class="nq-play-btn" data-action="play-kalima" data-kalima-ar="' + escHtml(fullAr) + '" data-kalima-rows="' + rowsJson + '" data-kalima-label="' + escHtml(badgeText) + '">' +
              '<span class="msr" aria-hidden="true">volume_up</span>' +
              '<span>' + trHtml('مکمل کلمہ سنیں', 'Mukammal Kalima Sunein', 'Play Full Kalima') + '</span>' +
            '</button>' +
          '</div>' +
          rows.map(function (r) {
            return '<div style="margin-bottom:10px">' +
              '<div class="nq-kalima-ar nq-phrase ar" role="button" tabindex="0" lang="ar" dir="rtl" data-speak="' + escHtml(r.arabic || '') + '" data-kind="kalima" data-takhti="28">' +
                renderArabicText(r.arabic || '', allowTajweed) +
              '</div>' +
              cellPhonHtml(r.arabic || '', 28) +
              (r.translationUr ? '<div class="nq-kalima-tr ' + lc + '" ' + la + '>' + txHtml(r.translationUr) + '</div>' : '') +
            '</div>';
          }).join('') +
          (b.continuesOnNextPage ? '<div class="nq-citation-pill ' + lc + '" ' + la + '>' + escHtml(tr('بقیہ اگلے صفحے پر...', 'Baqiyah agle safhe par...', 'Continued on next page...')) + '</div>' : '') +
        '</section>';
      }

      case 'azan': {
        const phrases = Array.isArray(b.phrases) ? b.phrases : [];
        const phraseListJson = escHtml(JSON.stringify(phrases.map(function (p) { return p.arabic || ''; })));
        return '<section class="nq-azan-card">' +
          '<div class="nq-kalima-head">' +
            '<span class="nq-kalima-badge">' + trHtml('اذان کے کلمات', 'Azan ke Kalimaat', 'Words of Azan') + '</span>' +
            '<button type="button" class="nq-play-btn" data-action="play-azan" data-azan-phrases="' + phraseListJson + '">' +
              '<span class="msr" aria-hidden="true">campaign</span>' +
              '<span>' + trHtml('مکمل اذان سنیں', 'Mukammal Azan Sunein', 'Play Full Azan') + '</span>' +
            '</button>' +
          '</div>' +
          '<div class="nq-drill-rows" style="margin:0">' +
            phrases.map(function (p) {
              return '<div class="nq-drill-row">' +
                '<span class="nq-list-badge ' + lc + '" style="margin:0">' + escHtml(numLabel(p.phraseNum || '')) + '</span>' +
                '<div class="nq-drill-phrase nq-phrase" role="button" tabindex="0" style="display:inline-flex;flex-direction:column;align-items:center" data-speak="' + escHtml(p.arabic || '') + '" data-kind="azan" data-takhti="29">' +
                  '<span class="ar-cell" lang="ar" dir="rtl">' + renderArabicText(p.arabic || '', allowTajweed) + '</span>' +
                  cellPhonHtml(p.arabic || '', 29) +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>';
      }

      case 'footnote': {
        const items = Array.isArray(b.items) ? b.items : [];
        if (!items.length) return '';
        return '<aside class="nq-footnote-box">' +
          items.map(function (it) {
            return '<div class="' + lc + '" ' + la + '>' + txHtml(it.textUr || '') + '</div>';
          }).join('') +
        '</aside>';
      }

      case 'ornament_footer': {
        const cnt = clampInt(b.count, 1, 8, 4);
        return '<div class="nq-ornament-footer" aria-hidden="true">' + Array(cnt + 1).join(' ❖ ') + '</div>';
      }

      case 'publisher_seal': {
        return '<div class="nq-publisher-seal">' +
          '<div class="ar" lang="ar" dir="rtl" style="font-size:28px;line-height:1.4">' + escHtml(b.arabic || '') + '</div>' +
          (b.english ? '<div class="en" lang="en" dir="ltr" style="font-size:12px;letter-spacing:1.4px;opacity:0.75">' + escHtml(b.english) + '</div>' : '') +
        '</div>';
      }

      default:
        return '';
    }
  }

  function mergeSplitKalimas(blocks) {
    if (!Array.isArray(blocks) || !blocks.length) return [];
    const out = [];
    for (let i = 0; i < blocks.length; i++) {
      const cur = blocks[i];
      const next = blocks[i + 1];
      if (
        cur && cur.type === 'kalima' &&
        next && next.type === 'kalima' &&
        cur.order !== undefined && cur.order === next.order &&
        (cur.continuesOnNextPage || next.continuedFromPreviousPage)
      ) {
        out.push(Object.assign({}, cur, {
          rows: [].concat(cur.rows || [], next.rows || []),
          fullArabic: next.fullArabic || cur.fullArabic || '',
          continuesOnNextPage: false,
          continuedFromPreviousPage: false
        }));
        i++;
      } else {
        out.push(cur);
      }
    }
    return out;
  }

  function renderBlocks(blocks, ctx) {
    if (!Array.isArray(blocks) || !blocks.length) return '';
    const list = (ctx && ctx.inTakhtiView) ? mergeSplitKalimas(blocks) : blocks;
    return list.map(function (b) { return renderBlock(b, ctx); }).join('');
  }

  // --------------------------------------------------------------------------
  // 8. Tab 1: Learn (Duolingo Focus Home, Guided Path/Grid, 3-Step Takhti, Handbook)
  // --------------------------------------------------------------------------
  function formatPageBadge(pages) {
    if (!Array.isArray(pages) || !pages.length) return '';
    if (pages.length === 1) {
      return tr('ص ' + toUrDigits(pages[0]), 'Safha ' + pages[0], 'p. ' + pages[0]);
    }
    const first = pages[0];
    const last = pages[pages.length - 1];
    return tr(
      'ص ' + toUrDigits(first) + '-' + toUrDigits(last),
      'Safha ' + first + '-' + last,
      'pp. ' + first + '-' + last
    );
  }

  function renderProgressRingHtml(doneCount, totalCount) {
    const pct = totalCount > 0 ? Math.min(100, Math.round((doneCount / totalCount) * 100)) : 0;
    const lbl = numLabel(doneCount) + '/' + numLabel(totalCount);
    if (window.QAIDA_VISUALS && typeof window.QAIDA_VISUALS.renderProgressRingSvg === 'function') {
      try {
        const html = window.QAIDA_VISUALS.renderProgressRingSvg(pct, {
          size: 66,
          stroke: 6,
          label: lbl
        });
        if (html) return html;
      } catch (_) {}
    }
    const r = 27;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - pct / 100);
    return '<svg viewBox="0 0 66 66" width="66" height="66" aria-hidden="true">' +
      '<circle cx="33" cy="33" r="' + r + '" fill="none" stroke="var(--hero-track-bg)" stroke-width="6"/>' +
      '<circle cx="33" cy="33" r="' + r + '" fill="none" stroke="var(--hero-accent)" stroke-width="6" stroke-linecap="round" ' +
        'stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 33 33)"/>' +
      '<text x="33" y="36" text-anchor="middle" direction="ltr" unicode-bidi="isolate" fill="var(--hero-text)" font-size="13" font-weight="700">' + escHtml(lbl) + '</text>' +
    '</svg>';
  }

  function renderTakhtiVisualHtml(takhtiId) {
    if (!window.QAIDA_VISUALS || typeof window.QAIDA_VISUALS.renderTakhtiVisual !== 'function') return '';
    try {
      const html = window.QAIDA_VISUALS.renderTakhtiVisual(Number(takhtiId), state.lang);
      return html ? ('<div class="nq-visual-diagram-box">' + html + '</div>') : '';
    } catch (_) {
      return '';
    }
  }

  function getNextTargetTakhtiId(takhtis) {
    if (state.lastTakhti && !isTakhtiCompleted(state.lastTakhti)) return state.lastTakhti;
    for (let i = 0; i < takhtis.length; i++) {
      if (!isTakhtiCompleted(takhtis[i].id)) return takhtis[i].id;
    }
    return state.lastTakhti || 1;
  }

  function renderHomeSectionsHtml() {
    const curr = getCurriculum();
    const stages = curr.stages || [];
    const takhtis = curr.takhtis || [];
    const activeTargetId = getNextTargetTakhtiId(takhtis);
    const isGrid = state.homeView === 'grid';
    const lc = langCls();
    const la = langAttrs();

    const q = normalizeSearch(runtime.homeQuery || '');
    const filteredTakhtis = takhtis.filter(function (tk) {
      if (runtime.stageFilter !== 'all' && String(tk.stage) !== String(runtime.stageFilter)) return false;
      if (!q) return true;
      const hay = normalizeSearch(
        tk.titleUr + ' ' + (tk.titleRo || '') + ' ' + tk.titleEn + ' ' +
        tk.goalUr + ' ' + (tk.goalRo || '') + ' ' + tk.goalEn + ' ' + tk.id + ' ' + tk.numUr
      );
      return hay.indexOf(q) !== -1;
    });

    const html = stages.map(function (st) {
      const items = filteredTakhtis.filter(function (tk) { return tk.stage === st.id; });
      if (!items.length) return '';
      const doneInStage = items.filter(function (tk) { return isTakhtiCompleted(tk.id); }).length;
      const stageRange = tr(st.range, st.rangeRo, st.rangeEn);

      if (isGrid) {
        return '<section class="nq-stage-section" data-stage="' + st.id + '">' +
          '<div class="nq-stage-head">' +
            '<div class="nq-stage-head-main">' +
              '<span class="nq-stage-badge">' + escHtml(numLabel(st.id)) + '</span>' +
              '<div>' +
                '<h2 class="nq-stage-title">' + trHtml(st.titleUr, st.titleRo, st.titleEn) + '</h2>' +
                '<p class="nq-stage-sub ' + lc + '" ' + la + '>' + escHtml(stageRange) + '</p>' +
              '</div>' +
            '</div>' +
            '<span class="nq-stage-count">' + ratioHtml(doneInStage, items.length, true) + '</span>' +
          '</div>' +
          '<div class="nq-takhti-grid">' +
            items.map(function (tk) {
              const done = isTakhtiCompleted(tk.id);
              const isCurrent = tk.id === activeTargetId;
              const sampleAr = TAKHTI_SAMPLES[tk.id] || '';
              const title = getTakhtiTitle(tk);
              const goal = getTakhtiGoal(tk);
              const qb = getTakhtiQuizBest(tk.id);
              const stars = qb ? (qb.pct >= 90 ? 3 : (qb.pct >= 70 ? 2 : (qb.pct >= 40 ? 1 : 0))) : 0;
              const starHtml = qb
                ? '<span class="nq-path-stars" title="' + escHtml(tr('بہترین اسکور: ' + toUrDigits(qb.pct) + '%', 'Behtareen score: ' + qb.pct + '%', 'Best quiz: ' + qb.pct + '%')) + '">' +
                    '<span class="msr" style="font-size:15px" aria-hidden="true">' + (stars >= 2 ? 'star' : 'star_half') + '</span>' +
                    '<span>' + escHtml(numLabel(qb.pct) + '%') + '</span>' +
                  '</span>'
                : '';
              const badgeLbl = tk.isAppendix
                ? tr('ضمیمہ', 'Zamimah', 'Bonus')
                : tr('تختی ' + tk.numUr, 'Takhti ' + tk.id, 'Lesson ' + tk.id);
              return '<button type="button" class="nq-takhti-card' + (done ? ' is-mastered' : '') + (isCurrent ? ' is-current' : '') + '" data-action="open-takhti" data-takhti="' + tk.id + '" title="' + escHtml(badgeLbl + ': ' + title) + '">' +
                '<div class="nq-takhti-card-top">' +
                  '<span class="nq-takhti-num">' + (tk.isAppendix ? trHtml('ضمیمہ', 'Zamimah', 'Bonus') : escHtml(numLabel(tk.id))) + '</span>' +
                  (sampleAr ? '<span class="nq-takhti-sample" lang="ar" dir="rtl">' + escHtml(sampleAr) + '</span>' : '') +
                '</div>' +
                '<h3 class="nq-takhti-card-title ' + lc + '" ' + la + '>' + escHtml(title) + '</h3>' +
                (goal ? '<p class="nq-path-goal ' + lc + '" ' + la + '>' + escHtml(goal) + '</p>' : '') +
                '<div class="nq-takhti-card-foot">' +
                  '<span class="nq-page-pill">' + escHtml(formatPageBadge(tk.pages)) + '</span>' +
                  starHtml +
                  '<span class="nq-mastery-check">' +
                    '<span class="msr" style="font-size:18px" aria-hidden="true">' + (done ? 'check_circle' : (state.lang === 'ur' ? 'arrow_circle_left' : 'arrow_circle_right')) + '</span>' +
                    '<span>' + (done ? trHtml('مکمل', 'Mukammal', 'Mastered') : trHtml('پڑھیں', 'Parhein', 'Study')) + '</span>' +
                  '</span>' +
                '</div>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</section>';
      }

      return '<section class="nq-stage-section" data-stage="' + st.id + '">' +
        '<div class="nq-unit-banner">' +
          '<div class="nq-unit-banner-main">' +
            '<span class="nq-unit-badge">' + escHtml(numLabel(st.id)) + '</span>' +
            '<div>' +
              '<h2 class="nq-unit-title">' + trHtml(st.titleUr, st.titleRo, st.titleEn) + '</h2>' +
              '<p class="nq-unit-sub ' + lc + '" ' + la + '>' + escHtml(stageRange) + '</p>' +
            '</div>' +
          '</div>' +
          '<span class="nq-unit-count">' + ratioHtml(doneInStage, items.length, true) + '</span>' +
        '</div>' +
        '<div class="nq-path-track">' +
          items.map(function (tk) {
            const done = isTakhtiCompleted(tk.id);
            const isCurrent = tk.id === activeTargetId;
            const sampleAr = TAKHTI_SAMPLES[tk.id] || '';
            const title = getTakhtiTitle(tk);
            const goal = getTakhtiGoal(tk);
            const qb = getTakhtiQuizBest(tk.id);
            const stars = qb ? (qb.pct >= 90 ? 3 : (qb.pct >= 70 ? 2 : (qb.pct >= 40 ? 1 : 0))) : 0;
            const dotInner = done
              ? '<span class="msr" style="font-size:17px" aria-hidden="true">check</span>'
              : (isCurrent
                  ? '<span class="msr" style="font-size:16px" aria-hidden="true">play_arrow</span>'
                  : escHtml(tk.isAppendix ? '+' : numLabel(tk.id)));
            const starHtml = qb
              ? '<span class="nq-path-stars" title="' + escHtml(tr('بہترین اسکور: ' + toUrDigits(qb.pct) + '%', 'Behtareen score: ' + qb.pct + '%', 'Best quiz: ' + qb.pct + '%')) + '">' +
                  '<span class="msr" style="font-size:15px" aria-hidden="true">' + (stars >= 2 ? 'star' : 'star_half') + '</span>' +
                  '<span>' + escHtml(numLabel(qb.pct) + '%') + '</span>' +
                '</span>'
              : '';
            const badgeLbl = tk.isAppendix
              ? tr('ضمیمہ', 'Zamimah', 'Bonus')
              : tr('تختی ' + tk.numUr, 'Takhti ' + tk.id, 'Lesson ' + tk.id);
            return '<button type="button" class="nq-takhti-card nq-path-node' + (done ? ' is-mastered' : '') + (isCurrent ? ' is-current' : '') + '" data-action="open-takhti" data-takhti="' + tk.id + '" title="' + escHtml(badgeLbl + ': ' + title) + '">' +
              '<span class="nq-path-dot" aria-hidden="true">' + dotInner + '</span>' +
              '<div class="nq-path-body">' +
                '<div class="nq-path-top-meta">' +
                  '<span class="nq-page-pill">' + escHtml(badgeLbl) + '</span>' +
                  '<span class="nq-page-pill" style="opacity:0.8">' + escHtml(formatPageBadge(tk.pages)) + '</span>' +
                  starHtml +
                '</div>' +
                '<h3 class="nq-path-title ' + lc + '" ' + la + '>' + escHtml(title) + '</h3>' +
                (goal ? '<p class="nq-path-goal ' + lc + '" ' + la + '>' + escHtml(goal) + '</p>' : '') +
              '</div>' +
              '<div class="nq-path-end">' +
                (sampleAr ? '<span class="nq-takhti-sample" lang="ar" dir="rtl">' + escHtml(sampleAr) + '</span>' : '') +
                (isCurrent
                  ? '<span class="nq-path-continue-pill">' + trHtml('جاری رکھیں', 'Jari Rakhein', 'Continue') + '</span>'
                  : (done ? '<span class="nq-mastery-check"><span class="msr" style="font-size:17px" aria-hidden="true">check_circle</span></span>' : '')) +
              '</div>' +
            '</button>';
          }).join('') +
        '</div>' +
      '</section>';
    }).join('');

    return html || '<div class="nq-card" style="text-align:center">' + trHtml('کوئی تختی نہیں ملی', 'Koi Takhti nahi mili', 'No matching lessons found') + '</div>';
  }

  function renderHome() {
    closeCellMenu();
    closeLessonSheet(true);
    closeBookOptions(true);
    runtime.tab = 'learn';
    runtime.learnView = 'home';
    if (runtime.desktopFocus) setDesktopFocus(false, true);
    syncFocusBodyClasses();
    setSubbar(false);
    syncDesktopRail();
    const main = document.getElementById('nq-main');
    if (!main) return;

    const curr = getCurriculum();
    const stages = curr.stages || [];
    const takhtis = curr.takhtis || [];
    const totalTakhtis = takhtis.length || 29;
    const doneCount = state.completedTakhtis.filter(function (id) { return id >= 1 && id <= totalTakhtis; }).length;
    const targetId = getNextTargetTakhtiId(takhtis);
    const resumeTk = getTakhti(targetId) || takhtis[0];
    const isFreshStart = doneCount === 0 && state.lastTakhti <= 1 && (state.xp || 0) === 0;
    const studentName = (state.profile && state.profile.student) ? state.profile.student.trim() : '';
    const lc = langCls();
    const la = langAttrs();

    const bookmarksHtml = state.bookmarks.length
      ? '<section class="nq-home-bookmarks" style="margin-bottom:12px">' +
          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
            '<span class="nq-pill ' + lc + '" ' + la + ' style="font-weight:600;opacity:0.85">' +
              '<span class="msr" style="font-size:15px" aria-hidden="true">bookmarks</span> ' +
              escHtml(tr('نشانیاں', 'Nishaniyan', 'Bookmarks')) +
            '</span>' +
            state.bookmarks.slice(0, 6).map(function (bm) {
              const icon = bm.type === 'page' ? 'auto_stories' : 'bookmark';
              return '<button type="button" class="nq-pill" data-action="open-bookmark" data-bm-type="' + escHtml(bm.type) + '" data-bm-id="' + bm.id + '">' +
                '<span class="msr" style="font-size:15px" aria-hidden="true">' + icon + '</span>' +
                '<span class="' + lc + '" ' + la + '>' + escHtml(formatBookmarkLabel(bm)) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</section>'
      : '';

    const ctaLabel = isFreshStart
      ? trHtml('تختی ۱ شروع کریں', 'Takhti 1 Shuru Karein', 'Start Lesson 1')
      : trHtml(
          'تختی ' + toUrDigits(resumeTk ? resumeTk.id : 1) + ' جاری رکھیں',
          'Takhti ' + (resumeTk ? resumeTk.id : 1) + ' Jari Rakhein',
          'Continue Lesson ' + (resumeTk ? resumeTk.id : 1)
        );

    const activeStreak = getActiveStreak();
    main.innerHTML =
      '<div class="nq-view is-active">' +
        '<section class="nq-focus-card">' +
          '<div class="nq-focus-left">' +
            '<div class="nq-focus-ring">' + renderProgressRingHtml(doneCount, totalTakhtis) + '</div>' +
            '<div class="nq-focus-copy">' +
              '<h1 class="nq-focus-greeting">' +
                (studentName
                  ? trHtml('السلام علیکم، ' + studentName, 'Assalamu Alaikum, ' + studentName, 'Assalamu Alaikum, ' + studentName)
                  : trHtml('مکمل نورانی قاعدہ (ہردوئی)', 'Mukammal Noorani Qaida (Hardoi)', 'Noorani Qaida (Hardoi)')) +
              '</h1>' +
              '<div class="nq-focus-stats">' +
                '<span class="nq-stat-pill"><span class="msr" aria-hidden="true">local_fire_department</span>' +
                  trHtml(toUrDigits(activeStreak) + ' دن', activeStreak + ' din', activeStreak + 'd') + '</span>' +
                '<span class="nq-stat-pill"><span class="msr" aria-hidden="true">stars</span>' +
                  trHtml(toUrDigits(state.xp || 0) + ' نکات', (state.xp || 0) + ' XP', (state.xp || 0) + ' XP') + '</span>' +
                '<span class="nq-stat-pill"><span class="msr" aria-hidden="true">task_alt</span>' +
                  ratioHtml(doneCount, totalTakhtis, false) + '</span>' +
              '</div>' +
              '<div class="nq-focus-hadith">' +
                '<span class="ar nq-phrase" role="button" tabindex="0" lang="ar" dir="rtl" data-speak="خَیْرُكُمْ مَنْ تَعَلَّمَ الْقُرْاٰنَ وَعَلَّمَهُ">خَیْرُكُمْ مَنْ تَعَلَّمَ الْقُرْاٰنَ وَعَلَّمَهُ</span>' +
                '<span class="' + lc + '" ' + la + '>' + escHtml(tr(
                  'تم میں سب سے بہتر وہ ہیں جو قرآن سیکھیں اور سکھائیں',
                  'Tum mein sab se behtar woh hain jo Quran seekhein aur sikhayein',
                  'The best among you learn the Quran and teach it'
                )) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="nq-duo-cta" data-action="open-takhti" data-takhti="' + (resumeTk ? resumeTk.id : 1) + '">' +
            '<span class="msr" aria-hidden="true">play_circle</span>' +
            '<span>' + ctaLabel + '</span>' +
          '</button>' +
        '</section>' +

        bookmarksHtml +

        '<section class="nq-home-bar">' +
          '<div class="nq-home-stage-pills" role="group" aria-label="' + escHtml(tr('مراحل فلٹر', 'Marahil Filter', 'Stage Filter')) + '">' +
            '<button type="button" class="nq-tool-btn' + (runtime.stageFilter === 'all' ? ' is-active' : '') + '" data-action="filter-stage" data-stage="all" aria-pressed="' + (runtime.stageFilter === 'all' ? 'true' : 'false') + '">' +
              trHtml('تمام', 'Tamam', 'All') + '</button>' +
            stages.map(function (st) {
              const isAct = String(runtime.stageFilter) === String(st.id);
              return '<button type="button" class="nq-tool-btn' + (isAct ? ' is-active' : '') + '" data-action="filter-stage" data-stage="' + st.id + '" aria-pressed="' + (isAct ? 'true' : 'false') + '">' +
                trHtml('مرحلہ ' + toUrDigits(st.id), 'Marhala ' + st.id, 'Stage ' + st.id) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="nq-home-bar-right">' +
            '<div class="nq-view-toggle" role="group" aria-label="' + escHtml(tr('انداز', 'Andaz', 'Layout view')) + '">' +
              '<button type="button" class="nq-view-toggle-btn' + (state.homeView !== 'grid' ? ' is-active' : '') + '" data-action="set-home-view" data-view="path" aria-pressed="' + (state.homeView !== 'grid' ? 'true' : 'false') + '" aria-label="' + escHtml(tr('ترتیب وار راستہ', 'Rasta View', 'Guided Path')) + '">' +
                '<span class="msr" style="font-size:19px" aria-hidden="true">route</span>' +
              '</button>' +
              '<button type="button" class="nq-view-toggle-btn' + (state.homeView === 'grid' ? ' is-active' : '') + '" data-action="set-home-view" data-view="grid" aria-pressed="' + (state.homeView === 'grid' ? 'true' : 'false') + '" aria-label="' + escHtml(tr('گرڈ انداز', 'Grid View', 'Grid View')) + '">' +
                '<span class="msr" style="font-size:19px" aria-hidden="true">grid_view</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<div id="nq-takhti-sections">' + renderHomeSectionsHtml() + '</div>' +
      '</div>';

    syncRouteHash();
  }

  function getDefaultTakhtiPage(tk) {
    if (!tk || !Array.isArray(tk.pages) || tk.pages.length <= 1) return 'all';
    const blocks = tk.blocks || [];
    if (tk.id !== 28 && (tk.pages.length >= 3 || blocks.length >= 12)) {
      return tk.pages[0];
    }
    return 'all';
  }

  function extractFirstSentence(text) {
    if (!text) return '';
    const cleaned = String(text).replace(/\s+/g, ' ').trim();
    if (cleaned.length <= 155) return cleaned;
    const m = cleaned.match(/^.{30,180}?[۔.!?](?=\s|$)/);
    return m ? m[0].trim() : cleaned;
  }

  function getTakhtiTeacherData(tk) {
    const chGuide = getChapterGuide(tk.id);
    const quickSum = chGuide && chGuide.quickSummary
      ? (chGuide.quickSummary[state.lang] || chGuide.quickSummary.en || chGuide.quickSummary.ur || '')
      : '';
    const goalCue = getTakhtiGoal(tk) || '';
    const takeaway = goalCue || extractFirstSentence(quickSum);
    const mistakes = (chGuide && Array.isArray(chGuide.commonMistakes))
      ? chGuide.commonMistakes.map(function (cm) {
          return cm ? (cm[state.lang] || cm.en || cm.ur || '') : '';
        }).filter(Boolean)
      : [];

    const tips = [];
    if (Array.isArray(tk.hidayat) && tk.hidayat.length) {
      tk.hidayat.forEach(function (h) {
        if (!h) return;
        if (h.textUr) {
          tips.push({
            title: h.titleUr ? tx(h.titleUr) : '',
            text: tx(h.textUr),
            conditions: [],
            examples: Array.isArray(h.examplesAr) ? h.examplesAr.filter(Boolean) : []
          });
        }
        if (Array.isArray(h.points) && h.points.length) {
          h.points.forEach(function (pt) {
            if (!pt) return;
            if (typeof pt === 'string') {
              if (pt.trim()) tips.push({ title: '', text: tx(pt), conditions: [], examples: [] });
              return;
            }
            const rawTxt = pt.textUr || pt.ur || pt.en || '';
            const textStr = rawTxt ? tx(rawTxt) : '';
            const titleStr = pt.titleUr ? tx(pt.titleUr) : '';
            const showTitle = titleStr && (!textStr || textStr.toLowerCase().indexOf(titleStr.toLowerCase()) !== 0);
            const conds = Array.isArray(pt.conditions)
              ? pt.conditions.map(function (c) { return c && c.textUr ? tx(c.textUr) : ''; }).filter(Boolean)
              : [];
            const ex = [].concat(
              Array.isArray(pt.arabicExamples) ? pt.arabicExamples : [],
              Array.isArray(pt.examplesAr) ? pt.examplesAr : []
            ).filter(Boolean);
            const subMakh = [].concat(
              Array.isArray(pt.makharijItems) ? pt.makharijItems : [],
              Array.isArray(pt.closingMakharijItems) ? pt.closingMakharijItems : []
            );
            if (textStr || showTitle || conds.length) {
              tips.push({
                title: showTitle ? titleStr : '',
                text: textStr,
                conditions: conds,
                examples: ex
              });
            }
            if (pt.ruleBox && (pt.ruleBox.textUr || pt.ruleBox.titleUr)) {
              tips.push({
                title: pt.ruleBox.titleUr ? tx(pt.ruleBox.titleUr) : '',
                text: pt.ruleBox.textUr ? tx(pt.ruleBox.textUr) : '',
                conditions: [],
                examples: Array.isArray(pt.ruleBox.lettersAr) ? pt.ruleBox.lettersAr.filter(Boolean) : []
              });
            }
            subMakh.forEach(function (mi) {
              if (!mi || !mi.textUr) return;
              tips.push({
                title: '',
                text: tx(mi.textUr),
                conditions: [],
                examples: mi.lettersAr ? [mi.lettersAr] : []
              });
            });
          });
        }
      });
    }

    const visualHtml = renderTakhtiVisualHtml(tk.id);
    const tkVideos = getVideosForTakhti(tk.id);
    const hasInteractiveLab = tk.id >= 1 && tk.id <= 6;
    const tabs = [
      { id: 'visual', icon: 'lightbulb', label: tr('بصری نقشہ', 'Visual', 'Visual'), count: 0 }
    ];
    if (mistakes.length) {
      tabs.push({ id: 'mistakes', icon: 'warning', label: tr('غلطیاں', 'Ghaltiyan', 'Mistakes'), count: mistakes.length });
    }
    if (tips.length) {
      tabs.push({ id: 'teacher', icon: 'menu_book', label: tr('معلم', 'Muallim', 'Teacher'), count: tips.length });
    }
    let activeTab = runtime.deskContextTab || 'visual';
    if (!tabs.some(function (t) { return t.id === activeTab; })) {
      activeTab = tabs[0].id;
    }

    return {
      quickSum: quickSum,
      goalCue: goalCue,
      takeaway: takeaway,
      mistakes: mistakes,
      tips: tips,
      visualHtml: visualHtml,
      tkVideos: tkVideos,
      hasInteractiveLab: hasInteractiveLab,
      tabs: tabs,
      activeTab: activeTab
    };
  }

  function renderStudioHarakatLabHtml(isSpotlight) {
    const lc = langCls();
    const la = langAttrs();
    const hKey = (runtime.studioHarakat === 'zer' || runtime.studioHarakat === 'pesh') ? runtime.studioHarakat : 'zabar';
    const sampleLetters = ['ا', 'ب', 'ت', 'ر', 'س'];
    const curLtr = sampleLetters.indexOf(runtime.studioLetter) !== -1 ? runtime.studioLetter : 'ب';
    const alifMode = runtime.studioAlifRule === 'alif' ? 'alif' : 'hamza';

    const harakatMap = {
      zabar: {
        mark: '\u064E',
        tone: 'is-zabar',
        color: '#0b7a5e',
        pillUr: 'زبر',
        pillRo: 'Zabar',
        pillEn: 'Zabar',
        badgeAr: 'ـَ',
        dirGlyph: '↑',
        cueUr: 'آواز اوپر · منہ کھلا',
        cueRo: 'Aawaz Oopar · Munh Khula',
        cueEn: 'Sound Up · Open Mouth',
        subUr: 'حرف کے اوپر ترچھی لکیر',
        subRo: 'Harf ke oopar tirchhi lakeer',
        subEn: 'Slanted mark above letter',
        svg: '<svg class="nq-tlab-posture-svg" viewBox="0 0 120 88" aria-hidden="true">' +
          '<circle cx="60" cy="44" r="36" fill="rgba(11,122,94,0.12)" stroke="rgba(11,122,94,0.34)" stroke-width="1.5"/>' +
          '<path class="nq-tlab-arrow-anim is-up" d="M60 66 V22 M43 39 L60 21 L77 39" fill="none" stroke="#0b7a5e" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M40 73 Q60 82 80 73" fill="none" stroke="#0b7a5e" stroke-width="2.4" stroke-linecap="round" opacity="0.72"/>' +
        '</svg>'
      },
      zer: {
        mark: '\u0650',
        tone: 'is-zer',
        color: '#0369a1',
        pillUr: 'زیر',
        pillRo: 'Zer',
        pillEn: 'Zer',
        badgeAr: 'ـِ',
        dirGlyph: '↓',
        cueUr: 'آواز نیچے · معروف',
        cueRo: 'Aawaz Neeche (Ma\'roof)',
        cueEn: 'Sound Down · Crisp "i"',
        subUr: 'حرف کے نیچے ترچھی لکیر',
        subRo: 'Harf ke neeche tirchhi lakeer',
        subEn: 'Slanted mark below letter',
        svg: '<svg class="nq-tlab-posture-svg" viewBox="0 0 120 88" aria-hidden="true">' +
          '<circle cx="60" cy="44" r="36" fill="rgba(3,105,161,0.12)" stroke="rgba(3,105,161,0.34)" stroke-width="1.5"/>' +
          '<path class="nq-tlab-arrow-anim is-down" d="M60 22 V66 M43 49 L60 67 L77 49" fill="none" stroke="#0369a1" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M42 16 Q60 22 78 16" fill="none" stroke="#0369a1" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>' +
        '</svg>'
      },
      pesh: {
        mark: '\u064F',
        tone: 'is-pesh',
        color: '#b45309',
        pillUr: 'پیش',
        pillRo: 'Pesh',
        pillEn: 'Pesh',
        badgeAr: 'ـُ',
        dirGlyph: '○',
        cueUr: 'ہونٹ گول · معروف',
        cueRo: 'Honth Gol (Ma\'roof)',
        cueEn: 'Lips Rounded · Crisp "u"',
        subUr: 'حرف کے اوپر چھوٹا واؤ جیسا نشان',
        subRo: 'Harf ke oopar gol pesh nishan',
        subEn: 'Small loop above letter',
        svg: '<svg class="nq-tlab-posture-svg" viewBox="0 0 120 88" aria-hidden="true">' +
          '<circle cx="60" cy="44" r="36" fill="rgba(180,83,9,0.12)" stroke="rgba(180,83,9,0.34)" stroke-width="1.5"/>' +
          '<circle class="nq-tlab-lip-anim" cx="60" cy="44" r="21" fill="none" stroke="#b45309" stroke-width="4.5"/>' +
          '<circle cx="60" cy="44" r="8.5" fill="rgba(180,83,9,0.22)" stroke="#b45309" stroke-width="2"/>' +
        '</svg>'
      }
    };

    const cur = harakatMap[hKey];
    const combinedAr = curLtr + cur.mark;

    return '<section class="nq-tlab-card' + (isSpotlight ? ' is-spotlight' : '') + '">' +
      '<div class="nq-tlab-top-lbl ' + lc + '" ' + la + '>' +
        '<span class="msr" aria-hidden="true">play_arrow</span>' +
        '<span>' + escHtml(tr('لائیو مشق: حرکت اور حرف چُنیں', 'Live Mashq: Harakat aur Harf Chunein', 'Interactive Lab: Tap Vowel & Letter')) + '</span>' +
      '</div>' +
      '<div class="nq-tlab-vowel-bar" role="group" aria-label="' + escHtml(tr('حرکت منتخب کریں', 'Harakat chunein', 'Select vowel')) + '">' +
        ['zabar', 'zer', 'pesh'].map(function (k) {
          const item = harakatMap[k];
          const active = hKey === k;
          return '<button type="button" class="nq-tlab-vbtn ' + item.tone + (active ? ' is-active' : '') + '" data-action="studio-set-harakat" data-val="' + k + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr(item.pillUr, item.pillRo, item.pillEn)) + '</span>' +
            '<span class="nq-tlab-mark-ar" lang="ar" dir="rtl">' + escHtml(item.badgeAr) + '</span>' +
            '<span class="nq-tlab-dir-glyph" aria-hidden="true">' + escHtml(item.dirGlyph) + '</span>' +
          '</button>';
        }).join('') +
      '</div>' +
      '<div class="nq-tlab-ltr-row" dir="rtl" role="group" aria-label="' + escHtml(tr('نمونہ حرف چنیں', 'Namoona harf chunein', 'Choose sample letter')) + '">' +
        sampleLetters.map(function (ltr) {
          const active = curLtr === ltr;
          return '<button type="button" class="nq-tlab-lbtn ar' + (active ? ' is-active' : '') + '" lang="ar" dir="rtl" data-action="studio-set-letter" data-val="' + escHtml(ltr) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
            escHtml(ltr) +
          '</button>';
        }).join('') +
      '</div>' +
      '<div class="nq-tlab-stage ' + cur.tone + '">' +
        '<div class="nq-tlab-glyph-col">' +
          '<button type="button" class="nq-tlab-big-glyph" data-action="play-demo-audio" data-speak="' + escHtml(combinedAr) + '" aria-label="' + escHtml(tr('آواز سنیں: ' + combinedAr, 'Sunein: ' + combinedAr, 'Listen: ' + combinedAr)) + '">' +
            '<span class="nq-tlab-ar-hero" lang="ar" dir="rtl">' + escHtml(combinedAr) + '</span>' +
            '<span class="nq-tlab-play-pill">' +
              '<span class="msr" aria-hidden="true">volume_up</span>' +
              '<span class="' + lc + '" ' + la + '>' + escHtml(tr('سنیں', 'Sunein', 'Play')) + '</span>' +
            '</span>' +
          '</button>' +
        '</div>' +
        '<div class="nq-tlab-posture-col">' +
          cur.svg +
          '<div class="nq-tlab-cue ' + lc + '" ' + la + '>' + escHtml(tr(cur.cueUr, cur.cueRo, cur.cueEn)) + '</div>' +
          '<div class="nq-tlab-sub ' + lc + '" ' + la + '>' + escHtml(tr(cur.subUr, cur.subRo, cur.subEn)) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="nq-tlab-beat-strip">' +
        '<div class="nq-tlab-beat-pill is-ok">' +
          '<span class="nq-tlab-pulse-dot" aria-hidden="true"></span>' +
          '<span class="' + lc + '" ' + la + '>' + escHtml(tr('✓ ۱ حرکت · فوراً پڑھیں', '✓ 1 Beat · Fauran Parhein', '✓ 1 Beat · Crisp & Instant')) + '</span>' +
        '</div>' +
        '<div class="nq-tlab-beat-pill is-no">' +
          '<span class="' + lc + '" ' + la + '>' + escHtml(tr('✗ کھینچنا منع', '✗ Kheenchana Mana', '✗ No Stretching')) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="nq-tlab-alif-box">' +
        '<div class="nq-tlab-alif-hdr ' + lc + '" ' + la + '>' + escHtml(tr('اہم فرق: الف اور ہمزہ', 'Aham Farq: Alif aur Hamza', 'Key Rule: Alif vs. Hamza')) + '</div>' +
        '<div class="nq-tlab-alif-grid">' +
          '<button type="button" class="nq-tlab-alif-tile' + (alifMode === 'alif' ? ' is-active' : '') + '" data-action="studio-set-alif-rule" data-val="alif" data-speak="ا" aria-pressed="' + (alifMode === 'alif' ? 'true' : 'false') + '">' +
            '<span class="nq-tlab-alif-ar" lang="ar" dir="rtl">ا</span>' +
            '<span class="nq-tlab-alif-name ' + lc + '" ' + la + '>' + escHtml(tr('اَلِف (خالی)', 'Alif (Khali)', 'Alif (Empty)')) + '</span>' +
            '<span class="nq-tlab-alif-desc ' + lc + '" ' + la + '>' + escHtml(tr('بغیر حرکت کے', 'Bina harakat ke', 'No vowel mark')) + '</span>' +
          '</button>' +
          '<button type="button" class="nq-tlab-alif-tile is-hamza' + (alifMode === 'hamza' ? ' is-active' : '') + '" data-action="studio-set-alif-rule" data-val="hamza" data-speak="اَ" aria-pressed="' + (alifMode === 'hamza' ? 'true' : 'false') + '">' +
            '<span class="nq-tlab-alif-ar nq-tlab-alif-trio" lang="ar" dir="rtl"><span>اَ</span><span>اِ</span><span>اُ</span></span>' +
            '<span class="nq-tlab-alif-name ' + lc + '" ' + la + '>' + escHtml(tr('ہَمْزَہ (حرکت والا)', 'Hamza (Harakat Wala)', 'Hamza (Vowelled)')) + '</span>' +
            '<span class="nq-tlab-alif-desc ' + lc + '" ' + la + '>' + escHtml(tr('حرکت لگتے ہی ہمزہ!', 'Harakat lagte hi Hamza!', 'Any vowel = Hamza!')) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function renderStudioMufradatLabHtml(isSpotlight) {
    const lc = langCls();
    const la = langAttrs();
    const groups = [
      {
        id: 'halq',
        tone: 'is-sky',
        lblUr: 'حلق (۶)', lblRo: 'Halq (6)', lblEn: 'Throat (6)',
        letters: ['ء', 'ه', 'ع', 'ح', 'غ', 'خ'],
        tipUr: 'حلق کے ۳ حصے: نچلا (ء ہ)، درمیانی (ع ح)، اوپری (غ خ)۔ کسی حرف پر ٹیپ کر کے آواز سنیں۔',
        tipRo: 'Halq ke 3 hisse: nichla (ء ه), darmiyani (ع ح), oopri (غ خ). Sunne ke liye harf par tap karein.',
        tipEn: '3 throat levels: deep (ء ه), middle (ع ح), upper (غ خ). Tap any letter to hear Qari audio.'
      },
      {
        id: 'lisan',
        tone: 'is-em',
        lblUr: 'زبان (۱۸)', lblRo: 'Zaban (18)', lblEn: 'Tongue (18)',
        letters: ['ق', 'ك', 'ج', 'ش', 'ی', 'ض', 'ل', 'ن', 'ر', 'ط', 'د', 'ت', 'ص', 'ز', 'س', 'ظ', 'ذ', 'ث'],
        tipUr: 'زبان کے ۱۰ مخارج (جڑ، درمیان، کروٹ، کنارہ اور نوک) سے یہ ۱۸ حروف ادا ہوتے ہیں۔',
        tipRo: 'Zaban ke 10 makharij (jar, darmiyan, karwat, kinara, nok) se yeh 18 huroof ada hote hain.',
        tipEn: '10 tongue articulation zones (root, middle, side, edge, tip) produce these 18 letters.'
      },
      {
        id: 'shafatan',
        tone: 'is-violet',
        lblUr: 'ہونٹ (۴)', lblRo: 'Honth (4)', lblEn: 'Lips (4)',
        letters: ['ف', 'ب', 'م', 'و'],
        tipUr: 'ب، م، و دونوں ہونٹوں سے اور ف اوپر کے دانت نچلے ہونٹ کے اندرونی حصے سے ادا ہوتا ہے۔',
        tipRo: 'ب, م, و dono honthon se aur ف oopar ke daant nichle honth ke andar se ada hota hai.',
        tipEn: 'ب م و use both lips; ف uses the upper front teeth gently touching the inner lower lip.'
      },
      {
        id: 'heavy',
        tone: 'is-gold',
        lblUr: 'پُر (۷)', lblRo: 'Pur (7)', lblEn: '7 Heavy',
        letters: ['خ', 'ص', 'ض', 'غ', 'ط', 'ق', 'ظ'],
        tipUr: 'حروفِ مستعلیہ: یہ ۷ حروف ہمیشہ موٹی اور پُر آواز کے ساتھ پڑھے جاتے ہیں۔',
        tipRo: 'Huroof-e-Musta\'liyah: yeh 7 huroof hamesha moti aur pur aawaz se parhe jate hain.',
        tipEn: 'Musta\'liyah: these 7 letters are always pronounced heavy and full-mouthed.'
      },
      {
        id: 'dots',
        tone: 'is-rose',
        lblUr: 'نقطے', lblRo: 'Nuqte', lblEn: 'Dot Twins',
        letters: ['ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق'],
        tipUr: 'ہم شکل حروف کی پہچان صرف نقطوں کی تعداد اور جگہ (اوپر / نیچے) سے ہوتی ہے۔',
        tipRo: 'Ham-shakl huroof ki pehchan sirf nuqton ki tadaad aur jagah (oopar/neeche) se hoti hai.',
        tipEn: 'Identical letter frames are told apart strictly by dot count and above/below placement.'
      }
    ];
    const activeId = groups.some(function (g) { return g.id === runtime.studioMakhGroup; }) ? runtime.studioMakhGroup : 'halq';
    const cur = groups.find(function (g) { return g.id === activeId; }) || groups[0];

    return '<section class="nq-tlab-card' + (isSpotlight ? ' is-spotlight' : '') + '">' +
      '<div class="nq-tlab-top-lbl ' + lc + '" ' + la + '>' +
        '<span class="msr" aria-hidden="true">stars</span>' +
        '<span>' + escHtml(tr('حروف کے ۵ رنگین گروپ (ٹیپ کر کے سنیں)', 'Huroof ke 5 Groups (Tap karke Sunein)', '5 Letter Groups (Tap Any Letter)')) + '</span>' +
      '</div>' +
      '<div class="nq-tlab-filter-row" role="group">' +
        groups.map(function (g) {
          const active = g.id === activeId;
          return '<button type="button" class="nq-tlab-fbtn ' + g.tone + (active ? ' is-active' : '') + '" data-action="studio-set-makh-group" data-val="' + g.id + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr(g.lblUr, g.lblRo, g.lblEn)) + '</span>' +
          '</button>';
        }).join('') +
      '</div>' +
      '<div class="nq-tlab-group-stage ' + cur.tone + '">' +
        '<div class="nq-tlab-letter-cloud" dir="rtl">' +
          cur.letters.map(function (l) {
            return '<button type="button" class="nq-tlab-cloud-pill ar" lang="ar" dir="rtl" data-action="play-demo-audio" data-speak="' + escHtml(l) + '">' + escHtml(l) + '</button>';
          }).join('') +
        '</div>' +
        '<p class="nq-tlab-group-tip ' + lc + '" ' + la + '>' + formatMixedHtml(tr(cur.tipUr, cur.tipRo, cur.tipEn)) + '</p>' +
      '</div>' +
    '</section>';
  }

  function renderStudioMurakkabatLabHtml(isSpotlight) {
    const lc = langCls();
    const la = langAttrs();
    const picks = ['ب', 'ج', 'س', 'ع', 'ف', 'ك', 'م', 'ه'];
    const curLtr = picks.indexOf(runtime.studioJoinLetter) !== -1 ? runtime.studioJoinLetter : 'ب';
    const info = getLetterInfo(curLtr) || { ar: curLtr, nameUr: curLtr, forms: [curLtr, curLtr + 'ـ', 'ـ' + curLtr + 'ـ', 'ـ' + curLtr] };
    const forms = Array.isArray(info.forms) && info.forms.length === 4 ? info.forms : [curLtr, curLtr + 'ـ', 'ـ' + curLtr + 'ـ', 'ـ' + curLtr];
    const formMeta = [
      { ur: 'الگ', ro: 'Alag', en: 'Isolated' },
      { ur: 'شروع', ro: 'Shuru', en: 'Initial' },
      { ur: 'درمیان', ro: 'Darmiyan', en: 'Medial' },
      { ur: 'آخر', ro: 'Aakhir', en: 'Final' }
    ];
    const dotSvg = (window.QAIDA_VISUALS && typeof window.QAIDA_VISUALS.renderDotAnatomySvg === 'function')
      ? window.QAIDA_VISUALS.renderDotAnatomySvg(curLtr, state.lang)
      : '';

    return '<section class="nq-tlab-card' + (isSpotlight ? ' is-spotlight' : '') + '">' +
      '<div class="nq-tlab-top-lbl ' + lc + '" ' + la + '>' +
        '<span class="msr" aria-hidden="true">grid_view</span>' +
        '<span>' + escHtml(tr('جُڑنے کی ۴ شکلیں: کوئی حرف چُنیں', 'Jurne ki 4 Shaklein: Harf Chunein', '4 Joining Shapes: Pick a Letter')) + '</span>' +
      '</div>' +
      '<div class="nq-tlab-ltr-row" dir="rtl">' +
        picks.map(function (ltr) {
          const active = curLtr === ltr;
          return '<button type="button" class="nq-tlab-lbtn ar' + (active ? ' is-active' : '') + '" lang="ar" dir="rtl" data-action="studio-set-join-letter" data-val="' + escHtml(ltr) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + escHtml(ltr) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="nq-tlab-join-grid" dir="rtl">' +
        forms.map(function (fm, idx) {
          return '<div class="nq-tlab-join-tile">' +
            '<span class="nq-tlab-join-ar" lang="ar" dir="rtl">' + escHtml(fm) + '</span>' +
            '<span class="nq-tlab-join-lbl ' + lc + '" ' + la + '>' + escHtml(tr(formMeta[idx].ur, formMeta[idx].ro, formMeta[idx].en)) + '</span>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<div class="nq-tlab-join-foot">' +
        (dotSvg ? '<div class="nq-tlab-dot-svg">' + dotSvg + '</div>' : '') +
        '<button type="button" class="nq-btn nq-btn-primary nq-tlab-join-play" data-action="play-demo-audio" data-speak="' + escHtml(curLtr) + '">' +
          '<span class="msr" aria-hidden="true">volume_up</span>' +
          '<span class="' + lc + '" ' + la + '>' + escHtml(tr('حرف کی آواز سنیں', 'Harf ki Aawaz Sunein', 'Play Letter Audio')) + '</span>' +
        '</button>' +
      '</div>' +
    '</section>';
  }

  function renderStudioBeatRulerLabHtml(isSpotlight) {
    const lc = langCls();
    const la = langAttrs();
    const modes = [
      {
        id: 'short',
        tone: 'is-zabar',
        lblUr: '۱ حرکت', lblRo: '1 Beat', lblEn: '1 Beat',
        subUr: 'حرکات (فوراً)', subRo: 'Harakat (Short)', subEn: 'Short Vowel',
        bars: 1,
        wave: false,
        examples: ['بَ', 'بِ', 'بُ'],
        cueUr: '۱ حرکت: فوراً صاف پڑھیں، ذرا بھی نہ کھینچیں۔',
        cueRo: '1 Harakat: fauran saaf parhein, zara bhi na kheenchein.',
        cueEn: '1 Beat: pronounce crisply and instantly with zero stretching.'
      },
      {
        id: 'maddah',
        tone: 'is-zer',
        lblUr: '۲ حرکات', lblRo: '2 Beats', lblEn: '2 Beats',
        subUr: 'مدّہ / کھڑی', subRo: 'Maddah', subEn: 'Maddah / Vertical',
        bars: 2,
        wave: false,
        examples: ['بَا', 'بِیْ', 'بُوْ', 'بٰ'],
        cueUr: '۲ حرکات (ایک الف): برابر اور ہموار کھینچ کر پڑھیں۔',
        cueRo: '2 Harakat (1 Alif): barabar aur hamwar kheench kar parhein.',
        cueEn: '2 Beats (1 Alif): elongate smoothly for two even counts.'
      },
      {
        id: 'leen',
        tone: 'is-pesh',
        lblUr: 'نرم لین', lblRo: 'Soft Leen', lblEn: 'Soft Leen',
        subUr: 'واؤ / یائے لین', subRo: 'Leen Glide', subEn: 'Soft Diphthong',
        bars: 2,
        wave: true,
        examples: ['بَوْ', 'بَیْ'],
        cueUr: 'حروفِ لین: بغیر جھٹکے اور بغیر مد کے نرمی سے جلد پڑھیں۔',
        cueRo: 'Huroof-e-Leen: bina jhatke aur bina madd ke narmi se jald parhein.',
        cueEn: 'Leen Letters: glide softly and quickly without jerking or stretching.'
      }
    ];
    const activeId = modes.some(function (m) { return m.id === runtime.studioBeatMode; }) ? runtime.studioBeatMode : 'maddah';
    const cur = modes.find(function (m) { return m.id === activeId; }) || modes[1];

    return '<section class="nq-tlab-card' + (isSpotlight ? ' is-spotlight' : '') + '">' +
      '<div class="nq-tlab-top-lbl ' + lc + '" ' + la + '>' +
        '<span class="msr" aria-hidden="true">volume_up</span>' +
        '<span>' + escHtml(tr('آواز کا پیمانہ: ۱ حرکت بمقابلہ ۲ حرکات اور لین', 'Aawaz ka Paimana: 1 vs 2 Beats & Leen', 'Interactive Beat Ruler: Compare & Listen')) + '</span>' +
      '</div>' +
      '<div class="nq-tlab-vowel-bar" role="group">' +
        modes.map(function (m) {
          const active = m.id === activeId;
          return '<button type="button" class="nq-tlab-vbtn ' + m.tone + (active ? ' is-active' : '') + '" data-action="studio-set-beat-mode" data-val="' + m.id + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr(m.lblUr, m.lblRo, m.lblEn)) + '</span>' +
          '</button>';
        }).join('') +
      '</div>' +
      '<div class="nq-tlab-ruler-stage ' + cur.tone + '">' +
        '<div class="nq-tlab-meter-row" aria-hidden="true">' +
          (cur.wave
            ? '<span class="nq-tlab-meter-wave">≈  ≈</span>'
            : '<span class="nq-tlab-meter-seg"></span>' + (cur.bars >= 2 ? '<span class="nq-tlab-meter-seg"></span>' : '<span class="nq-tlab-meter-seg is-ghost"></span>')) +
        '</div>' +
        '<div class="nq-tlab-ex-chips" dir="rtl">' +
          cur.examples.map(function (ex) {
            return '<button type="button" class="nq-tlab-ex-big ar" lang="ar" dir="rtl" data-action="play-demo-audio" data-speak="' + escHtml(ex) + '">' +
              '<span>' + escHtml(ex) + '</span>' +
              '<span class="msr" aria-hidden="true">volume_up</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<p class="nq-tlab-group-tip ' + lc + '" ' + la + '>' + escHtml(tr(cur.cueUr, cur.cueRo, cur.cueEn)) + '</p>' +
      '</div>' +
    '</section>';
  }

  function renderTakhtiInteractiveLabHtml(tk, isSpotlight) {
    if (!tk) return '';
    if (tk.id === 3) return renderStudioHarakatLabHtml(isSpotlight);
    if (tk.id === 1) return renderStudioMufradatLabHtml(isSpotlight);
    if (tk.id === 2) return renderStudioMurakkabatLabHtml(isSpotlight);
    if (tk.id === 4 || tk.id === 5 || tk.id === 6) return renderStudioBeatRulerLabHtml(isSpotlight);
    return '';
  }

  function renderTeacherStudioTabsHtml(data, activeTab) {
    if (!data || !data.tabs || data.tabs.length <= 1) return '';
    const lc = langCls();
    const la = langAttrs();
    return '<div class="nq-ctx-tabs" role="tablist" aria-label="' + escHtml(tr('رہنمائے معلم حصے', 'Rahnuma-e-Muallim Tabs', 'Teacher Studio Sections')) + '">' +
      data.tabs.map(function (tb) {
        const isActive = tb.id === activeTab;
        return '<button type="button" class="nq-ctx-tab' + (isActive ? ' is-active' : '') + (tb.id === 'mistakes' ? ' is-warn' : '') + '" data-action="set-desk-context-tab" data-ctx-tab="' + tb.id + '" role="tab" aria-selected="' + (isActive ? 'true' : 'false') + '">' +
          '<span class="msr" aria-hidden="true">' + tb.icon + '</span>' +
          '<span class="nq-ctx-tab-lbl ' + lc + '" ' + la + '>' + escHtml(tb.label) + '</span>' +
          (tb.count ? '<span class="nq-ctx-tab-cnt">' + escHtml(numLabel(tb.count)) + '</span>' : '') +
        '</button>';
      }).join('') +
    '</div>';
  }

  function renderTeacherStudioBodyHtml(tk, data, activeTab, isSpotlight) {
    const lc = langCls();
    const la = langAttrs();

    if (activeTab === 'mistakes' && data.mistakes.length) {
      const total = data.mistakes.length;
      const curIdx = Math.max(0, Math.min(total - 1, Number(runtime.studioMistakeIdx) || 0));
      const curTxt = data.mistakes[curIdx];
      const prevIcon = state.lang === 'ur' ? 'chevron_right' : 'chevron_left';
      const nextIcon = state.lang === 'ur' ? 'chevron_left' : 'chevron_right';

      return '<div class="nq-ctx-mistakes-wrap' + (isSpotlight ? ' is-spotlight' : '') + '">' +
        '<div class="nq-ctx-step-nav">' +
          '<button type="button" class="nq-ctx-nav-btn" data-action="studio-step-mistake" data-delta="-1"' + (curIdx <= 0 ? ' disabled' : '') + ' aria-label="' + escHtml(tr('پچھلی غلطی', 'Pichli Ghalti', 'Previous Mistake')) + '">' +
            '<span class="msr" aria-hidden="true">' + prevIcon + '</span>' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr('پچھلی', 'Pichli', 'Prev')) + '</span>' +
          '</button>' +
          '<span class="nq-ctx-step-counter ' + lc + '" ' + la + '>' +
            (state.lang === 'en'
              ? escHtml('Mistake ' + (curIdx + 1) + ' of ' + total)
              : (escHtml(tr('غلطی ', 'Ghalti ', 'Mistake ')) + ratioHtml(curIdx + 1, total, true))) +
          '</span>' +
          '<button type="button" class="nq-ctx-nav-btn" data-action="studio-step-mistake" data-delta="1"' + (curIdx >= total - 1 ? ' disabled' : '') + ' aria-label="' + escHtml(tr('اگلی غلطی', 'Agli Ghalti', 'Next Mistake')) + '">' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr('اگلی', 'Agli', 'Next')) + '</span>' +
            '<span class="msr" aria-hidden="true">' + nextIcon + '</span>' +
          '</button>' +
        '</div>' +
        '<div class="nq-ctx-mistake-focus">' +
          '<div class="nq-ctx-mistake-hdr">' +
            '<span class="nq-ctx-num-badge is-warn">' + escHtml(numLabel(curIdx + 1)) + '</span>' +
            '<span class="nq-ctx-avoid-pill ' + lc + '" ' + la + '>' +
              '<span class="msr" aria-hidden="true">warning</span>' +
              '<span>' + escHtml(tr('اس غلطی سے بچیں', 'Is Ghalti se Bachein', 'Avoid This Mistake')) + '</span>' +
            '</span>' +
            (!isSpotlight
              ? '<button type="button" class="nq-ctx-mini-spot" data-action="open-teacher-spotlight" title="' + escHtml(tr('کلاس کے لیے بڑا دکھائیں', 'Class ke liye Bara Dikhayein', 'Project for Class')) + '">' +
                  '<span class="msr" aria-hidden="true">open_in_full</span>' +
                '</button>'
              : '') +
          '</div>' +
          '<p class="nq-ctx-mistake-copy ' + lc + '" ' + la + '>' + formatMixedHtml(curTxt) + '</p>' +
        '</div>' +
        (total > 1
          ? '<div class="nq-ctx-mistake-list">' +
              data.mistakes.map(function (mTxt, i) {
                const active = i === curIdx;
                return '<button type="button" class="nq-ctx-mistake-row' + (active ? ' is-active' : '') + '" data-action="studio-set-mistake" data-idx="' + i + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
                  '<span class="nq-ctx-num-badge is-warn is-sm">' + escHtml(numLabel(i + 1)) + '</span>' +
                  '<span class="nq-ctx-mistake-preview ' + lc + '" ' + la + '>' + escHtml(extractFirstSentence(mTxt)) + '</span>' +
                '</button>';
              }).join('') +
            '</div>'
          : '') +
      '</div>';
    }

    if (activeTab === 'teacher' && data.tips.length) {
      const checkedMap = runtime.studioCheckedTips || {};
      let checkedCount = 0;
      data.tips.forEach(function (_, i) {
        if (checkedMap[tk.id + ':' + i]) checkedCount++;
      });

      return '<div class="nq-ctx-teacher-wrap' + (isSpotlight ? ' is-spotlight' : '') + '">' +
        '<div class="nq-ctx-teacher-banner">' +
          '<div class="nq-ctx-teacher-role">' +
            '<span class="msr" aria-hidden="true">school</span>' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr('صرف معلم کے لیے · ہردوئی ہدایات', 'Sirf Muallim ke liye · Hardoi Hidayat', 'Teacher Cues Only · Hardoi Method')) + '</span>' +
          '</div>' +
          '<span class="nq-ctx-teacher-prog ' + lc + '" ' + la + '>' +
            ratioHtml(checkedCount, data.tips.length, true) +
          '</span>' +
        '</div>' +
        '<div class="nq-ctx-tips-list">' +
          data.tips.map(function (tip, idx) {
            const key = tk.id + ':' + idx;
            const isDone = !!checkedMap[key];
            return '<div class="nq-ctx-tip-card' + (isDone ? ' is-checked' : '') + '">' +
              '<button type="button" class="nq-ctx-tip-check" data-action="studio-toggle-tip" data-tip-key="' + escHtml(key) + '" aria-pressed="' + (isDone ? 'true' : 'false') + '" title="' + escHtml(tr('پڑھا دیا گیا نشان لگائیں', 'Complete mark karein', 'Mark teaching cue covered')) + '">' +
                (isDone
                  ? '<span class="msr" aria-hidden="true">check_circle</span>'
                  : '<span class="nq-ctx-num-badge">' + escHtml(numLabel(idx + 1)) + '</span>') +
              '</button>' +
              '<div class="nq-ctx-tip-content">' +
                '<div class="nq-ctx-tip-meta ' + lc + '" ' + la + '>' +
                  escHtml(tr('مرحلہ ' + numLabel(idx + 1), 'Marhala ' + (idx + 1), 'Step ' + (idx + 1))) +
                  (tip.title ? (' · ' + escHtml(tip.title)) : '') +
                '</div>' +
                (tip.text ? '<p class="nq-ctx-tip-copy ' + lc + '" ' + la + '>' + formatMixedHtml(tip.text) + '</p>' : '') +
                (tip.conditions && tip.conditions.length
                  ? '<ul class="nq-ctx-tip-conds">' +
                      tip.conditions.map(function (c) {
                        return '<li class="' + lc + '" ' + la + '>' + formatMixedHtml(c) + '</li>';
                      }).join('') +
                    '</ul>'
                  : '') +
                (tip.examples && tip.examples.length
                  ? '<div class="nq-ctx-ex-row" dir="rtl">' +
                      tip.examples.map(function (ex) {
                        return '<button type="button" class="nq-ctx-ex-chip ar" lang="ar" dir="rtl" data-action="play-demo-audio" data-speak="' + escHtml(ex) + '">' + escHtml(ex) + '</button>';
                      }).join('') +
                    '</div>'
                  : '') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
    }

    // Default Tab 1: Visual Studio (Live Interactive Lab + Crisp SVG Diagram + 1-Line Key Takeaway)
    const labHtml = renderTakhtiInteractiveLabHtml(tk, isSpotlight);
    const hasVisualOrLab = !!(labHtml || data.visualHtml);
    const summaryText = hasVisualOrLab ? data.takeaway : (data.quickSum || data.takeaway);

    return '<div class="nq-ctx-visual-wrap' + (isSpotlight ? ' is-spotlight' : '') + '">' +
      labHtml +
      (data.visualHtml
        ? '<div class="nq-ctx-vis-card">' +
            (!isSpotlight
              ? '<div class="nq-ctx-vis-bar">' +
                  '<span class="nq-ctx-vis-tag ' + lc + '" ' + la + '>' + escHtml(tr('بصری چارٹ', 'Basari Chart', 'Visual Diagram')) + '</span>' +
                  '<button type="button" class="nq-ctx-vis-zoom" data-action="open-teacher-spotlight" title="' + escHtml(tr('بڑا کر کے دیکھیں', 'Bara karke Dekhein', 'Zoom Diagram')) + '">' +
                    '<span class="msr" aria-hidden="true">zoom_in</span>' +
                    '<span class="' + lc + '" ' + la + '>' + escHtml(tr('بڑا دیکھیں', 'Zoom', 'Zoom')) + '</span>' +
                  '</button>' +
                '</div>'
              : '') +
            '<div class="nq-ctx-vis-svg-host">' + data.visualHtml + '</div>' +
          '</div>'
        : '') +
      (summaryText
        ? '<div class="nq-ctx-rule-card' + (hasVisualOrLab ? ' is-takeaway' : '') + '">' +
            '<div class="nq-ctx-rule-kicker ' + lc + '" ' + la + '>' +
              '<span class="msr" aria-hidden="true">lightbulb</span>' +
              '<span>' + escHtml(hasVisualOrLab
                ? tr('اہم نکتہ', 'Aham Nukta', 'Key Takeaway')
                : tr('بنیادی قاعدہ', 'Bunyadi Qaida', 'Core Rule')) + '</span>' +
            '</div>' +
            '<p class="nq-ctx-rule-copy ' + lc + '" ' + la + '>' + formatMixedHtml(summaryText) + '</p>' +
          '</div>'
        : '') +
    '</div>';
  }

  function renderTakhtiContextPanelInnerHtml(tk, data) {
    const lc = langCls();
    const la = langAttrs();
    const collapseLbl = tr('رہنمائے معلم پینل چھپائیں', 'Panel Chhupayein', 'Collapse Teacher Studio');
    const spotLbl = tr('کلاس کے لیے بڑا دکھائیں', 'Class ke liye Bara Dikhayein', 'Enlarge for Class');

    return '<div class="nq-ctx-head">' +
        '<div class="nq-ctx-title-wrap">' +
          '<span class="msr" aria-hidden="true">school</span>' +
          '<h3 class="nq-ctx-title ' + lc + '" ' + la + '>' + escHtml(tr('رہنمائے معلم', 'Rahnuma-e-Muallim', 'Teacher Studio')) + '</h3>' +
        '</div>' +
        '<div class="nq-ctx-head-actions">' +
          '<button type="button" class="nq-ctx-spot-btn" data-action="open-teacher-spotlight" aria-label="' + escHtml(spotLbl) + '" title="' + escHtml(spotLbl) + '">' +
            '<span class="msr" aria-hidden="true">open_in_full</span>' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr('بڑا دکھائیں', 'Project', 'Project')) + '</span>' +
          '</button>' +
          '<button type="button" class="nq-ctx-close-btn" data-action="toggle-desk-context" aria-label="' + escHtml(collapseLbl) + '" title="' + escHtml(collapseLbl) + '">' +
            '<span class="msr" aria-hidden="true">close</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
      renderTeacherStudioTabsHtml(data, data.activeTab) +
      '<div class="nq-ctx-body">' +
        renderTeacherStudioBodyHtml(tk, data, data.activeTab, false) +
        '<div class="nq-ctx-foot">' +
          '<button type="button" class="nq-tool-btn nq-ctx-foot-btn" data-action="set-takhti-step" data-step="guide">' +
            '<span class="msr" aria-hidden="true">menu_book</span>' +
            '<span>' + trHtml('مکمل قواعد اور خاکے', 'Mukammal Qawaid', 'Full Rules & Visuals') + '</span>' +
          '</button>' +
          (data.tkVideos.length
            ? '<button type="button" class="nq-tool-btn nq-ctx-foot-btn" data-action="open-takhti-videos" data-takhti="' + tk.id + '">' +
                '<span class="msr" aria-hidden="true">smart_display</span>' +
                '<span>' + trHtml('قاری شارٹس (' + toUrDigits(data.tkVideos.length) + ')', 'Qari Shorts (' + data.tkVideos.length + ')', 'Qari Shorts (' + data.tkVideos.length + ')') + '</span>' +
              '</button>'
            : '') +
        '</div>' +
      '</div>';
  }

  function renderTakhtiContextPanelHtml(tk) {
    const data = getTakhtiTeacherData(tk);
    return '<aside class="nq-takhti-context-aside" id="nq-teacher-studio-aside" data-takhti-id="' + tk.id + '" aria-label="' + escHtml(tr('رہنمائے معلم اسٹوڈیو', 'Rahnuma-e-Muallim Studio', 'Interactive Teacher Studio')) + '">' +
      renderTakhtiContextPanelInnerHtml(tk, data) +
    '</aside>';
  }

  function syncTeacherStudioPanels(resetScroll) {
    const tk = getTakhti(runtime.activeTakhti);
    if (!tk) return;
    const data = getTakhtiTeacherData(tk);

    const aside = document.getElementById('nq-teacher-studio-aside');
    if (aside) {
      const bodyBefore = aside.querySelector('.nq-ctx-body');
      const prevBodyScroll = (!resetScroll && bodyBefore) ? bodyBefore.scrollTop : 0;
      aside.innerHTML = renderTakhtiContextPanelInnerHtml(tk, data);
      const bodyAfter = aside.querySelector('.nq-ctx-body');
      if (bodyAfter) bodyAfter.scrollTop = resetScroll ? 0 : prevBodyScroll;
    }

    if (runtime.activeModal === 'teacher-spotlight') {
      const tabsHost = document.getElementById('nq-tspot-tabs');
      const bodyHost = document.getElementById('nq-tspot-body');
      if (tabsHost) tabsHost.innerHTML = renderTeacherStudioTabsHtml(data, data.activeTab);
      if (bodyHost) {
        const prevModalScroll = resetScroll ? 0 : bodyHost.scrollTop;
        bodyHost.innerHTML = renderTeacherStudioBodyHtml(tk, data, data.activeTab, true);
        bodyHost.scrollTop = prevModalScroll;
      }
    }
  }

  function openTeacherSpotlight(takhtiId) {
    const tk = getTakhti(takhtiId || runtime.activeTakhti);
    if (!tk) return;
    const data = getTakhtiTeacherData(tk);

    captureModalReturnFocus();
    closeAllModals(true, { keepFocusOrigin: true });
    runtime.activeModal = 'teacher-spotlight';

    const modal = document.getElementById('nq-spotlight-modal');
    if (!modal) return;

    const lc = langCls();
    const la = langAttrs();
    const tkName = getTakhtiTitle(tk);
    const lessonPill = tk.isAppendix
      ? tr('ضمیمہ · ' + tkName, 'Zamimah · ' + tkName, 'Bonus · ' + tkName)
      : tr('تختی ' + tk.numUr + ' · ' + tkName, 'Takhti ' + tk.id + ' · ' + tkName, 'Takhti ' + tk.id + ' · ' + tkName);

    modal.innerHTML =
      '<div class="nq-sheet nq-tspot-dialog">' +
        '<div class="nq-sheet-handle" aria-hidden="true"></div>' +
        '<div class="nq-modal-head nq-tspot-head">' +
          '<div class="nq-tspot-title-col">' +
            '<span class="nq-tspot-lesson-pill ' + lc + '" ' + la + '>' + escHtml(lessonPill) + '</span>' +
            '<h3 id="nq-spotlight-title" class="nq-tspot-heading ' + lc + '" ' + la + '>' +
              '<span class="msr" aria-hidden="true">school</span>' +
              '<span>' + escHtml(tr('کلاس اسپاٹ لائٹ · رہنمائے معلم', 'Class Spotlight · Rahnuma-e-Muallim', 'Classroom Spotlight · Teacher Studio')) + '</span>' +
            '</h3>' +
          '</div>' +
          '<button type="button" class="nq-icon-btn" data-action="close-modal" aria-label="' + escHtml(tr('بند کریں (Esc)', 'Band Karein (Esc)', 'Close (Esc)')) + '" title="' + escHtml(tr('بند کریں (Esc)', 'Band Karein (Esc)', 'Close (Esc)')) + '">' +
            '<span class="msr" aria-hidden="true">close</span>' +
          '</button>' +
        '</div>' +
        '<div id="nq-tspot-tabs" class="nq-tspot-tabs-bar">' +
          renderTeacherStudioTabsHtml(data, data.activeTab) +
        '</div>' +
        '<div class="nq-modal-body nq-tspot-body" id="nq-tspot-body">' +
          renderTeacherStudioBodyHtml(tk, data, data.activeTab, true) +
        '</div>' +
        '<div class="nq-tspot-foot">' +
          '<button type="button" class="nq-btn nq-btn-primary" data-action="close-modal">' +
            '<span class="msr" aria-hidden="true">grid_on</span>' +
            '<span>' + trHtml('مشق تختی پر واپس جائیں', 'Board par Wapas', 'Back to Practice Board') + '</span>' +
          '</button>' +
          '<button type="button" class="nq-btn" data-action="tspot-open-guide">' +
            '<span class="msr" aria-hidden="true">menu_book</span>' +
            '<span>' + trHtml('مکمل قواعد اور خاکے', 'Mukammal Qawaid', 'Full Rules & Visuals') + '</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    modal.hidden = false;
    activateModalA11y(modal);
    NqHistory.push('overlay:teacher-spotlight');
  }

  function renderTakhtiView(id, opts) {
    const o = opts || {};
    const tk = getTakhti(id);
    if (!tk) { renderHome(); return; }

    const beforeSnap = o._beforeSnap || captureNavSnapshot();
    closeCellMenu();
    closeLessonSheet(true);
    closeBookOptions(true);
    const isSameTakhti = runtime.learnView === 'takhti' && runtime.activeTakhti === tk.id;
    const prevStep = runtime.takhtiStep;
    runtime.tab = 'learn';
    runtime.learnView = 'takhti';
    runtime.activeTakhti = tk.id;
    if (o.step === 'board' || o.step === 'guide' || o.step === 'quiz') {
      runtime.takhtiStep = o.step;
    } else if (!o.preserveSubState || !isSameTakhti) {
      runtime.takhtiStep = 'board';
    }
    if (o.takhtiPage !== undefined) {
      runtime.takhtiPage = o.takhtiPage;
    } else if (!o.preserveSubState || !isSameTakhti) {
      runtime.takhtiPage = getDefaultTakhtiPage(tk);
      runtime.tipOpen = false;
      runtime.deskContextTab = 'visual';
      runtime.studioMistakeIdx = 0;
    }
    if (prevStep === 'quiz' && runtime.takhtiStep !== 'quiz') {
      teardownPractice();
    }
    commitNavTransition(beforeSnap, 'takhti:' + tk.id + ':' + runtime.takhtiStep);
    state.lastTakhti = tk.id;
    saveState();
    syncFocusBodyClasses();

    const totalTakhtis = getTotalTakhtis();
    const pagesArr = Array.isArray(tk.pages) ? tk.pages : [];
    const activePageChunk = (pagesArr.length > 1 && runtime.takhtiPage !== 'all' && pagesArr.indexOf(Number(runtime.takhtiPage)) !== -1)
      ? Number(runtime.takhtiPage)
      : 'all';
    const firstPg = (activePageChunk !== 'all' ? activePageChunk : pagesArr[0]) || 10;
    const tkName = getTakhtiTitle(tk);
    const lc = langCls();
    const la = langAttrs();

    const hasHidayat = Array.isArray(tk.hidayat) && tk.hidayat.length > 0;
    const chGuide = getChapterGuide(tk.id);
    const quickSum = chGuide && chGuide.quickSummary ? (chGuide.quickSummary[state.lang] || chGuide.quickSummary.en || chGuide.quickSummary.ur || '') : '';
    const commonMistakes = (chGuide && Array.isArray(chGuide.commonMistakes)) ? chGuide.commonMistakes : [];
    const done = isTakhtiCompleted(tk.id);
    const bmOn = isBookmarked('takhti', tk.id);
    const hasHijje = takhtiHasHijje(tk);
    const nextTk = tk.id < totalTakhtis ? getTakhti(tk.id + 1) : null;
    const allowTajweed = tk.id >= 4;
    const tkVideos = getVideosForTakhti(tk.id);
    const visualHtml = renderTakhtiVisualHtml(tk.id);
    const activeStep = (runtime.takhtiStep === 'guide' || runtime.takhtiStep === 'quiz') ? runtime.takhtiStep : 'board';

    const shortLabel = tk.isAppendix
      ? tr('ضمیمہ · ' + tkName, 'Zamimah · ' + tkName, 'Bonus · ' + tkName)
      : tr('تختی ' + tk.numUr + ' · ' + tkName, 'Takhti ' + tk.id + ' · ' + tkName, 'Takhti ' + tk.id + ' · ' + tkName);

    const prevIcon = state.lang === 'ur' ? 'chevron_right' : 'chevron_left';
    const nextIcon = state.lang === 'ur' ? 'chevron_left' : 'chevron_right';
    const focusTitleBtnHtml =
      '<div class="nq-sub-nav-cluster">' +
        '<button type="button" class="nq-hdr-btn nq-sub-desk-only" data-action="prev-takhti"' + (tk.id <= 1 ? ' disabled' : '') + ' aria-label="' + escHtml(tr('پچھلی تختی ([)', 'Pichli Takhti ([)', 'Previous Takhti ([)')) + '" title="' + escHtml(tr('پچھلی تختی ([)', 'Pichli Takhti ([)', 'Previous Takhti ([)')) + '">' +
          '<span class="msr" aria-hidden="true">' + prevIcon + '</span>' +
        '</button>' +
        '<button type="button" id="nq-focus-title-btn" class="nq-focus-title-btn" data-action="toggle-lesson-sheet" aria-expanded="false" aria-controls="nq-lesson-sheet" aria-label="' + escHtml(tr('تختی تبدیل کریں یا آڈیو اختیارات کھولیں', 'Takhti tabdeel karein ya audio options kholein', 'Switch Takhti or open pages and audio controls')) + '">' +
          '<span class="nq-focus-title-txt ' + lc + '" ' + la + '>' + escHtml(shortLabel) + '</span>' +
          '<span class="msr nq-focus-title-caret" aria-hidden="true">expand_more</span>' +
        '</button>' +
        '<button type="button" class="nq-hdr-btn nq-sub-desk-only" data-action="next-takhti"' + (tk.id >= totalTakhtis ? ' disabled' : '') + ' aria-label="' + escHtml(tr('اگلی تختی (])', 'Agli Takhti (])', 'Next Takhti (])')) + '" title="' + escHtml(tr('اگلی تختی (])', 'Agli Takhti (])', 'Next Takhti (])')) + '">' +
          '<span class="msr" aria-hidden="true">' + nextIcon + '</span>' +
        '</button>' +
      '</div>';

    const speedValTxt = state.audioSpeed === 1 ? '1x' : (state.audioSpeed + 'x');
    const repVal = state.audioRepeat || 1;
    const repValTxt = repVal === 'loop' ? tr('مسلسل', 'Loop', 'Loop') : (numLabel(repVal) + 'x');
    const repMulti = repVal === 'loop' || Number(repVal) > 1;
    const nextAudioMode = state.audioMode === 'hijje' ? 'rawaan' : 'hijje';
    const cmpLbl = state.compoundMode === 'stripe'
      ? tr('دھاری', 'Dhari', 'Stripes')
      : (state.compoundMode === 'plain' ? tr('سادہ', 'Sada', 'Plain') : tr('رنگین', 'Rangin', 'Color'));

    const subActions =
      '<button type="button" class="nq-hdr-btn nq-focus-play-btn' + (autoRecite.active ? ' is-active' : '') + '" data-action="toggle-auto-recite" aria-pressed="' + (autoRecite.active ? 'true' : 'false') + '" aria-label="' + escHtml(autoRecite.active ? tr('تلاوت بند کریں', 'Tilawat Band Karein', 'Stop Play All') : tr('سب سنیں', 'Sab Sunein', 'Play All')) + '" title="' + escHtml(autoRecite.active ? tr('بند کریں', 'Band Karein', 'Stop') : tr('سب سنیں', 'Sab Sunein', 'Play All')) + '">' +
        '<span class="msr" aria-hidden="true">' + (autoRecite.active ? 'stop' : 'play_arrow') + '</span>' +
        '<span class="nq-ar-lbl nq-sub-desk-lbl">' + (autoRecite.active ? trHtml('بند کریں', 'Band', 'Stop') : trHtml('سب سنیں', 'Sab Sunein', 'Play All')) + '</span>' +
      '</button>' +
      '<div class="nq-sub-desk-cmds">' +
        '<button type="button" class="nq-sub-cmd-btn" data-action="cycle-speed" aria-label="' + escHtml(tr('تلاوت کی رفتار', 'Tilawat Raftar', 'Recitation Speed')) + '" title="' + escHtml(tr('تلاوت کی رفتار', 'Tilawat Raftar', 'Recitation Speed')) + '">' +
          '<span class="nq-speed-val" dir="ltr">' + escHtml(speedValTxt) + '</span>' +
        '</button>' +
        '<button type="button" class="nq-sub-cmd-btn' + (repMulti ? ' is-active' : '') + '" data-action="cycle-repeat" aria-label="' + escHtml(tr('دہرائی', 'Dohrai', 'Repeat')) + '" title="' + escHtml(tr('دہرائی', 'Dohrai', 'Repeat')) + '">' +
          '<span class="msr" aria-hidden="true">' + (repVal === 'loop' ? 'repeat_on' : 'repeat') + '</span>' +
          '<span class="nq-repeat-val">' + escHtml(repValTxt) + '</span>' +
        '</button>' +
        (hasHijje
          ? '<button type="button" class="nq-sub-cmd-btn' + (state.audioMode === 'hijje' ? ' is-active' : '') + '" data-action="set-audio-mode" data-mode="' + nextAudioMode + '" aria-pressed="' + (state.audioMode === 'hijje' ? 'true' : 'false') + '" title="' + escHtml(tr('رواں / ہجے انداز تبدیل کریں', 'Rawaan / Hijje tabdeel karein', 'Toggle Flow / Spelling Mode')) + '">' +
              '<span class="msr" aria-hidden="true">spellcheck</span>' +
              '<span>' + (state.audioMode === 'hijje' ? trHtml('ہجے', 'Hijje', 'Hijje') : trHtml('رواں', 'Rawaan', 'Flow')) + '</span>' +
            '</button>'
          : '') +
        (tk.id === 2
          ? '<button type="button" class="nq-sub-cmd-btn' + (state.compoundMode !== 'plain' ? ' is-active' : '') + '" data-action="cycle-compound-mode" title="' + escHtml(tr('مرکبات کا انداز تبدیل کریں', 'Murakkabat andaz tabdeel karein', 'Cycle Compound Style')) + '">' +
              '<span class="msr" aria-hidden="true">palette</span>' +
              '<span class="' + lc + '" ' + la + '>' + escHtml(cmpLbl) + '</span>' +
            '</button>'
          : '') +
        '<button type="button" class="nq-sub-cmd-btn' + (state.showPhonetic ? ' is-active' : '') + '" data-action="toggle-phonetic" aria-pressed="' + (state.showPhonetic ? 'true' : 'false') + '" aria-label="' + escHtml(tr('تلفظ اشارے', 'Talaffuz Ishare', 'Phonetics')) + '" title="' + escHtml(tr('تلفظ اشارے', 'Talaffuz Ishare', 'Phonetics')) + '">' +
          '<span class="msr" aria-hidden="true">translate</span>' +
        '</button>' +
        (allowTajweed
          ? '<button type="button" class="nq-sub-cmd-btn' + (state.tajweed ? ' is-active' : '') + '" data-action="toggle-tajweed" aria-pressed="' + (state.tajweed ? 'true' : 'false') + '" aria-label="' + escHtml(tr('تجوید رنگ', 'Tajweed Rang', 'Tajweed Colors')) + '" title="' + escHtml(tr('تجوید رنگ', 'Tajweed Rang', 'Tajweed Colors')) + '">' +
              '<span class="msr" aria-hidden="true">palette</span>' +
            '</button>'
          : '') +
        '<button type="button" class="nq-sub-cmd-btn" data-action="jump-page-from-takhti" data-page="' + firstPg + '" data-takhti="' + tk.id + '" aria-label="' + escHtml(tr('اصل کتاب صفحہ ' + toUrDigits(firstPg), 'Asl Kitab Safha ' + firstPg, 'Book Page ' + firstPg)) + '" title="' + escHtml(tr('اصل کتاب صفحہ ' + toUrDigits(firstPg), 'Asl Kitab Safha ' + firstPg, 'Book Page ' + firstPg)) + '">' +
          '<span class="msr" aria-hidden="true">auto_stories</span>' +
        '</button>' +
        '<button type="button" class="nq-sub-cmd-btn' + (bmOn ? ' is-active' : '') + '" data-action="bm-takhti" data-takhti="' + tk.id + '" aria-pressed="' + (bmOn ? 'true' : 'false') + '" aria-label="' + escHtml(bmOn ? tr('نشانی لگی ہے', 'Bookmarked', 'Bookmarked') : tr('نشانی لگائیں', 'Nishani', 'Bookmark')) + '" title="' + escHtml(bmOn ? tr('نشانی لگی ہے', 'Bookmarked', 'Bookmarked') : tr('نشانی لگائیں', 'Nishani', 'Bookmark')) + '">' +
          '<span class="msr" aria-hidden="true">' + (bmOn ? 'bookmark' : 'bookmark_border') + '</span>' +
        '</button>' +
        (activeStep === 'board'
          ? '<button type="button" class="nq-sub-cmd-btn nq-sub-ctx-btn' + (!runtime.deskContextCollapsed ? ' is-active' : '') + '" data-action="toggle-desk-context" aria-pressed="' + (!runtime.deskContextCollapsed ? 'true' : 'false') + '" aria-label="' + escHtml(tr('رہنمائے معلم اسٹوڈیو', 'Teacher Studio', 'Teacher Studio')) + '" title="' + escHtml(tr('رہنمائے معلم اسٹوڈیو', 'Teacher Studio', 'Teacher Studio')) + '">' +
              '<span class="msr" aria-hidden="true">school</span>' +
            '</button>'
          : '') +
        '<button type="button" class="nq-sub-cmd-btn' + (runtime.desktopFocus ? ' is-active' : '') + '" data-action="toggle-desktop-focus" aria-pressed="' + (runtime.desktopFocus ? 'true' : 'false') + '" aria-label="' + escHtml(tr('توجہ موڈ (F)', 'Focus Mode (F)', 'Focus / Zen Mode (F)')) + '" title="' + escHtml(tr('توجہ موڈ (F)', 'Focus Mode (F)', 'Focus / Zen Mode (F)')) + '">' +
          '<span class="msr" aria-hidden="true">open_in_full</span>' +
        '</button>' +
      '</div>' +
      '<button type="button" id="nq-focus-more-btn" class="nq-hdr-btn" data-action="toggle-lesson-sheet" aria-label="' + escHtml(tr('تختی کے اختیارات', 'Takhti Options', 'Lesson Options')) + '" title="' + escHtml(tr('اختیارات', 'Options', 'Options')) + '">' +
        '<span class="msr" aria-hidden="true">more_vert</span>' +
      '</button>';

    setSubbar(true, focusTitleBtnHtml, subActions);
    syncDesktopRail();

    // Always-visible sleek 1-row 3-Step Guided Lesson Bar (1. Board | 2. Rules | 3. Quiz)
    const stepBarHtml =
      '<div class="nq-lesson-steps" role="tablist" aria-label="' + escHtml(tr('سبق کے مراحل', 'Sabaq ke Marahil', 'Lesson Steps')) + '">' +
        '<button type="button" class="nq-step-pill' + (activeStep === 'board' ? ' is-active' : '') + '" data-action="set-takhti-step" data-step="board" role="tab" aria-selected="' + (activeStep === 'board' ? 'true' : 'false') + '">' +
          '<span class="nq-step-num">' + escHtml(numLabel(1)) + '</span>' +
          '<span>' + trHtml('مشق تختی', 'Board', 'Board') + '</span>' +
        '</button>' +
        '<button type="button" class="nq-step-pill' + (activeStep === 'guide' ? ' is-active' : '') + '" data-action="set-takhti-step" data-step="guide" role="tab" aria-selected="' + (activeStep === 'guide' ? 'true' : 'false') + '">' +
          '<span class="nq-step-num">' + escHtml(numLabel(2)) + '</span>' +
          '<span>' + trHtml('قاعدہ', 'Qawaid', 'Rules') + '</span>' +
        '</button>' +
        '<button type="button" class="nq-step-pill' + (activeStep === 'quiz' ? ' is-active' : '') + '" data-action="set-takhti-step" data-step="quiz" role="tab" aria-selected="' + (activeStep === 'quiz' ? 'true' : 'false') + '">' +
          '<span class="nq-step-num">' + escHtml(numLabel(3)) + '</span>' +
          '<span>' + trHtml('جانچ', 'Quiz', 'Quiz') + '</span>' +
        '</button>' +
      '</div>';

    let stepContentHtml = '';

    if (activeStep === 'guide') {
      stepContentHtml =
        '<div style="max-width:var(--page-max);margin:0 auto 14px;display:flex;flex-direction:column;gap:12px">' +
          (quickSum
            ? '<section class="nq-card">' +
                '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;font-weight:700;color:var(--accent)">' +
                  '<span class="msr" style="font-size:20px" aria-hidden="true">lightbulb</span>' +
                  '<span>' + trHtml('خلاصۂ سبق', 'Khulasa-e-Sabaq', 'Quick Rule Summary') + '</span>' +
                '</div>' +
                '<p class="' + lc + '" ' + la + ' style="margin:0;line-height:1.7">' + formatMixedHtml(quickSum) + '</p>' +
              '</section>'
            : '') +
          visualHtml +
          (commonMistakes.length
            ? '<section class="nq-card">' +
                '<div class="nq-rule-title ' + lc + '" ' + la + ' style="display:flex;align-items:center;gap:6px;margin-bottom:8px">' +
                  '<span class="msr" style="font-size:20px;color:var(--gold,#b8860b)" aria-hidden="true">warning</span>' +
                  '<span>' + escHtml(tr('عام غلطیاں (ان سے بچیں)', 'Aam Ghaltiyan (In se Bachein)', 'Common Mistakes to Avoid')) + '</span>' +
                '</div>' +
                '<ul style="margin:0;padding-inline-start:18px;display:flex;flex-direction:column;gap:8px">' +
                  commonMistakes.map(function (cm) {
                    const txt = cm[state.lang] || cm.en || cm.ur || '';
                    return '<li class="' + lc + '" ' + la + '>' + formatMixedHtml(txt) + '</li>';
                  }).join('') +
                '</ul>' +
              '</section>'
            : '') +
          (hasHidayat
            ? '<section class="nq-card">' +
                '<div class="nq-rule-title ' + lc + '" ' + la + ' style="display:flex;align-items:center;gap:6px;margin-bottom:8px">' +
                  '<span class="msr" style="font-size:20px" aria-hidden="true">menu_book</span>' +
                  '<span>' + escHtml(tr('ہردوئی ہدایاتِ معلم', 'Hardoi Hidayat-e-Muallim', 'Authentic Hardoi Teacher Guidance')) + '</span>' +
                '</div>' +
                tk.hidayat.map(function (h) {
                  return renderBlock({
                    type: 'hidayat',
                    titleUr: h.titleUr || '',
                    printedPage: h.printedPage || '',
                    textUr: h.textUr || '',
                    points: h.points || [],
                    examplesAr: h.examplesAr || [],
                    isContinuation: !!h.isContinuation
                  }, { takhtiId: tk.id, allowTajweed: false });
                }).join('') +
              '</section>'
            : '') +
          '<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">' +
            '<button type="button" class="nq-duo-cta" data-action="set-takhti-step" data-step="board">' +
              '<span class="msr" aria-hidden="true">grid_on</span>' +
              '<span>' + trHtml('مشق تختی کھولیں', 'Mashq Takhti Kholein', 'Go to Practice Board') + '</span>' +
            '</button>' +
            '<button type="button" class="nq-btn" data-action="open-takhti-videos" data-takhti="' + tk.id + '">' +
              '<span class="msr" aria-hidden="true">smart_display</span>' +
              '<span>' + trHtml('سبق شارٹس دیکھیں', 'Sabaq Shorts Dekhein', 'Watch Lesson Shorts') + '</span>' +
            '</button>' +
          '</div>' +
        '</div>';
    } else if (activeStep === 'quiz') {
      stepContentHtml = '<div id="nq-takhti-quiz-host" class="nq-takhti-quiz-host"></div>';
    } else {
      // Step 1: Calm Full-Height Practice Board (top chrome <= 145dp above board!)
      const visibleBlocks = activePageChunk === 'all'
        ? (tk.blocks || [])
        : (tk.blocks || []).filter(function (b) {
            const bp = b && (b._page || b.page);
            return !bp || Number(bp) === activePageChunk;
          });

      const pageStepBarHtml = pagesArr.length > 1
        ? '<div class="nq-page-steps" role="group" aria-label="' + escHtml(tr('صفحات', 'Safhat', 'Lesson Pages')) + '">' +
            pagesArr.map(function (pgNum) {
              const active = activePageChunk === pgNum;
              return '<button type="button" class="nq-page-step-btn' + (active ? ' is-active' : '') + '" data-action="set-takhti-page" data-page="' + pgNum + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
                trHtml('ص ' + toUrDigits(pgNum), 'P.' + pgNum, 'P.' + pgNum) + '</button>';
            }).join('') +
            '<button type="button" class="nq-page-step-btn' + (activePageChunk === 'all' ? ' is-active' : '') + '" data-action="set-takhti-page" data-page="all" aria-pressed="' + (activePageChunk === 'all' ? 'true' : 'false') + '">' +
              trHtml('تمام', 'All', 'All') + '</button>' +
          '</div>'
        : '';

      let chunkFooterHtml = '';
      if (pagesArr.length > 1 && activePageChunk !== 'all') {
        const idx = pagesArr.indexOf(activePageChunk);
        const prevPg = idx > 0 ? pagesArr[idx - 1] : null;
        const nextPg = (idx >= 0 && idx < pagesArr.length - 1) ? pagesArr[idx + 1] : null;
        chunkFooterHtml =
          '<div class="nq-page-chunk-footer">' +
            '<button type="button" class="nq-btn" data-action="set-takhti-page" data-page="' + (prevPg || activePageChunk) + '"' + (prevPg ? '' : ' disabled') + '>' +
              '<span class="msr" aria-hidden="true">' + (state.lang === 'ur' ? 'chevron_right' : 'chevron_left') + '</span>' +
              '<span>' + trHtml('پچھلا صفحہ', 'Pichla', 'Prev') + '</span>' +
            '</button>' +
            '<button type="button" class="nq-tool-btn" data-action="set-takhti-page" data-page="all">' +
              trHtml('تمام صفحات دکھائیں', 'Sab Safhat', 'Show All') +
            '</button>' +
            (nextPg
              ? '<button type="button" class="nq-btn nq-btn-primary" data-action="set-takhti-page" data-page="' + nextPg + '">' +
                  '<span>' + trHtml('اگلا صفحہ (' + toUrDigits(nextPg) + ')', 'Agla (' + nextPg + ')', 'Next (' + nextPg + ')') + '</span>' +
                  '<span class="msr" aria-hidden="true">' + (state.lang === 'ur' ? 'chevron_left' : 'chevron_right') + '</span>' +
                '</button>'
              : '<button type="button" class="nq-btn nq-btn-primary" data-action="set-takhti-step" data-step="quiz">' +
                  '<span class="msr" aria-hidden="true">quiz</span>' +
                  '<span>' + trHtml('مختصر جانچ', 'Fauri Jaiza', 'Quick Check') + '</span>' +
                '</button>') +
          '</div>';
      }

      const activeBadgeText = activePageChunk !== 'all'
        ? tr('ص ' + toUrDigits(activePageChunk), 'Safha ' + activePageChunk, 'Page ' + activePageChunk)
        : formatPageBadge(tk.pages);

      const hasContextContent = !!(quickSum || commonMistakes.length || hasHidayat || visualHtml || getTakhtiGoal(tk));
      const contextAsideHtml = hasContextContent
        ? renderTakhtiContextPanelHtml(tk)
        : '';

      stepContentHtml =
        '<div class="nq-takhti-desk-shell' + ((!hasContextContent || runtime.deskContextCollapsed) ? ' is-context-collapsed' : '') + '">' +
          '<div class="nq-takhti-board-col">' +
            pageStepBarHtml +
            '<div class="nq-page-frame">' +
              '<div class="nq-page-num-pill">' + escHtml(activeBadgeText) + '</div>' +
              renderBlocks(visibleBlocks, { takhtiId: tk.id, allowTajweed: allowTajweed, inTakhtiView: true }) +
              chunkFooterHtml +
            '</div>' +
          '</div>' +
          contextAsideHtml +
        '</div>';
    }

    const main = document.getElementById('nq-main');
    if (!main) return;

    main.innerHTML =
      '<article class="nq-view is-active" data-takhti-id="' + tk.id + '">' +
        stepBarHtml +
        stepContentHtml +

        (activeStep !== 'quiz' ? renderLessonShortsStrip(tk, tkVideos) : '') +

        '<div class="nq-card" style="max-width:var(--page-max);margin:0 auto 18px;display:flex;flex-direction:column;gap:14px">' +
          '<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">' +
            (activeStep !== 'quiz'
              ? '<button type="button" class="nq-duo-cta" data-action="set-takhti-step" data-step="quiz">' +
                  '<span class="msr" aria-hidden="true">quiz</span>' +
                  '<span>' + trHtml('مختصر امتحان', 'Mukhtasar Imtihan', 'Quick Check Quiz') + '</span>' +
                '</button>'
              : '<button type="button" class="nq-btn" data-action="set-takhti-step" data-step="board">' +
                  '<span class="msr" aria-hidden="true">grid_on</span>' +
                  '<span>' + trHtml('مشق تختی پر واپس جائیں', 'Board par Wapas', 'Back to Board') + '</span>' +
                '</button>') +
            '<button type="button" class="nq-btn' + (done ? ' nq-btn-gold' : '') + '" data-action="toggle-mastered" data-takhti="' + tk.id + '">' +
              '<span class="msr" aria-hidden="true">' + (done ? 'check_circle' : 'radio_button_unchecked') + '</span>' +
              '<span>' + (done ? trHtml('تختی مکمل شدہ', 'Takhti Mukammal', 'Mastered') : trHtml('یہ تختی مکمل ہوئی', 'Mukammal Nishan Lagayein', 'Mark Mastered')) + '</span>' +
            '</button>' +
          '</div>' +
          (nextTk
            ? '<button type="button" class="nq-takhti-card" style="width:100%" data-action="open-takhti" data-takhti="' + nextTk.id + '">' +
                '<div class="nq-takhti-card-top">' +
                  '<span class="nq-pill">' + trHtml('اگلی تختی', 'Agli Takhti', 'Next Lesson') + '</span>' +
                  '<span class="msr" aria-hidden="true">' + (state.lang === 'ur' ? 'arrow_back' : 'arrow_forward') + '</span>' +
                '</div>' +
                '<div class="nq-takhti-card-title ' + lc + '" ' + la + '>' + escHtml(nextTk.isAppendix
                  ? tr('ضمیمہ: ' + getTakhtiTitle(nextTk), 'Zamimah: ' + getTakhtiTitle(nextTk), 'Bonus: ' + getTakhtiTitle(nextTk))
                  : tr('تختی نمبر ' + nextTk.numUr + ': ' + getTakhtiTitle(nextTk), 'Takhti ' + nextTk.id + ': ' + getTakhtiTitle(nextTk), 'Lesson ' + nextTk.id + ': ' + getTakhtiTitle(nextTk))) + '</div>' +
              '</button>'
            : '') +
        '</div>' +
      '</article>';

    if (activeStep === 'quiz') {
      const quizHost = document.getElementById('nq-takhti-quiz-host');
      const practiceMod = window.QAIDA_PRACTICE || window.NooraniPractice;
      if (quizHost && practiceMod && typeof practiceMod.startTakhtiQuiz === 'function') {
        practiceMod.startTakhtiQuiz(tk.id, quizHost);
      } else if (quizHost) {
        quizHost.innerHTML = '<div class="nq-card" style="text-align:center;max-width:var(--page-max);margin:0 auto 14px">' +
          '<p>' + trHtml('مختصر جانچ کا ماڈیول دستیاب نہیں ہے۔', 'Quick quiz module abhi load nahi hua.', 'Quick quiz module is loading.') + '</p>' +
          '<button type="button" class="nq-btn nq-btn-primary" data-action="go-practice-hub">' + trHtml('مشق ہب کھولیں', 'Practice Hub Kholein', 'Open Practice Hub') + '</button>' +
        '</div>';
      }
    }

    ensureMainH1(main, shortLabel);
    syncRouteHash();
    if (!o.keepScroll) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function ensureMainH1(main, label) {
    if (!main || main.querySelector('h1')) return;
    const h = document.createElement('h1');
    h.className = 'sr-only ' + langCls();
    h.setAttribute('lang', state.lang === 'ur' ? 'ur' : (state.lang === 'ro' ? 'ur-Latn' : 'en'));
    h.setAttribute('dir', state.lang === 'ur' ? 'rtl' : 'ltr');
    h.textContent = label || tr('مکمل نورانی قاعدہ', 'Noorani Qaida', 'Noorani Qaida');
    main.insertBefore(h, main.firstChild);
  }

  function renderHandbookView(pageNum, opts) {
    const o = opts || {};
    const beforeSnap = o._beforeSnap || captureNavSnapshot();
    closeCellMenu();
    closeLessonSheet(true);
    closeBookOptions(true);
    const curr = getCurriculum();
    const hbPages = (curr.handbookPages && curr.handbookPages.length) ? curr.handbookPages : [1, 2, 3, 4, 5, 6, 7, 8, 9, 25, 26, 27];
    const targetPg = hbPages.indexOf(Number(pageNum)) >= 0 ? Number(pageNum) : hbPages[0];
    runtime.tab = 'learn';
    runtime.learnView = 'handbook';
    runtime.handbookPage = targetPg;
    if (runtime.desktopFocus) setDesktopFocus(false, true);
    commitNavTransition(beforeSnap, 'handbook:' + targetPg);
    syncFocusBodyClasses();
    const lc = langCls();
    const la = langAttrs();

    setSubbar(
      true,
      trHtml('ہدایاتِ معلم (ہردوئی ایڈیشن)', 'Hidayat-e-Muallim (Hardoi Edition)', 'Hardoi Teacher Handbook'),
      '<button type="button" class="nq-icon-btn" data-action="jump-page" data-page="' + targetPg + '" aria-label="' + escHtml(tr('اصل صفحہ', 'Asl Safha', 'Book Page')) + '">' +
        '<span class="msr" aria-hidden="true">auto_stories</span></button>'
    );
    syncDesktopRail();

    const pObj = getPageObj(targetPg);
    const main = document.getElementById('nq-main');
    if (!main) return;

    main.innerHTML =
      '<div class="nq-view is-active">' +
        '<div class="nq-lab-tabs">' +
          hbPages.map(function (pg) {
            const po = getPageObj(pg);
            const rawHead = po && po.headingUr ? tx(po.headingUr) : tr('صفحہ ' + toUrDigits(pg), 'Safha ' + pg, 'Page ' + pg);
            const lbl = rawHead.length > 28 ? (rawHead.slice(0, 27) + '...') : rawHead;
            return '<button type="button" class="nq-tool-btn' + (pg === targetPg ? ' is-active' : '') + '" data-action="open-hb-page" data-page="' + pg + '">' +
              '<span class="' + lc + '" ' + la + '>' + escHtml(numLabel(pg) + ': ' + lbl) + '</span></button>';
          }).join('') +
        '</div>' +
        '<div class="nq-page-frame">' +
          '<div class="nq-page-num-pill">' + escHtml(state.lang === 'ur' ? ((pObj && pObj.printedPage) || toUrDigits(targetPg)) : tr('صفحہ ' + toUrDigits(targetPg), 'Safha ' + targetPg, 'Page ' + targetPg)) + '</div>' +
          (pObj ? renderBlocks(pObj.blocks, { takhtiId: pObj.takhtiNum || 0, allowTajweed: false }) : '') +
        '</div>' +
      '</div>';

    ensureMainH1(main, tr('ہدایاتِ معلم - صفحہ ' + toUrDigits(targetPg), 'Hidayat-e-Muallim - Safha ' + targetPg, 'Teacher Handbook - Page ' + targetPg));
    syncRouteHash();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // --------------------------------------------------------------------------
  // 9. Tab 2: Minimal Distraction-Free 56-Page Hardoi Book Reader
  // --------------------------------------------------------------------------
  function prefetchAdjacentBookPages(pg) {
    if (state.bookMode !== 'scan' && state.bookMode !== 'split') return;
    [pg - 1, pg + 1].forEach(function (n) {
      if (n < 1 || n > 56 || prefetchedPages.has(n)) return;
      prefetchedPages.add(n);
      const po = getPageObj(n);
      const src = resolveBookPageWebp(po, n);
      try {
        const im = new Image();
        im.decoding = 'async';
        im.src = src;
      } catch (_) {}
    });
  }

  function buildBookPageOptions(activePg) {
    const pages = getPagesData().pages || [];
    const groups = [
      { label: tr('ابتدائیہ و ہدایات (صفحات ۱ تا ۹)', 'Ibtidaiyah o Hidayat (Safha 1-9)', 'Front Matter & Guidance (pp. 1-9)'), list: [] },
      { label: tr('تختیاں ۱ تا ۱۴ (صفحات ۱۰ تا ۳۸)', 'Takhtiyan 1-14 (Safha 10-38)', 'Lessons 1-14 (pp. 10-38)'), list: [] },
      { label: tr('تختیاں ۱۵ تا ۲۸ اور اذان (صفحات ۳۹ تا ۵۶)', 'Takhtiyan 15-28 aur Azan (Safha 39-56)', 'Lessons 15-28 & Azan (pp. 39-56)'), list: [] }
    ];
    pages.forEach(function (p) {
      const idx = p.page <= 9 ? 0 : (p.page <= 38 ? 1 : 2);
      let titlePart = '';
      if (p.headingUr) {
        titlePart = tx(p.headingUr).slice(0, 34);
      } else if (p.takhtiNum) {
        titlePart = tr('تختی نمبر ' + toUrDigits(p.takhtiNum), 'Takhti ' + p.takhtiNum, 'Lesson ' + p.takhtiNum);
      } else if (p.sectionType === 'hidayat') {
        titlePart = tr('ہدایاتِ معلم', 'Hidayat-e-Muallim', 'Teacher Guidance');
      }
      const pgPrefix = tr('صفحہ ' + toUrDigits(p.page), 'Safha ' + p.page, 'Page ' + p.page);
      const optLabel = pgPrefix + (titlePart ? ' : ' + titlePart : '');
      groups[idx].list.push('<option value="' + p.page + '"' + (p.page === activePg ? ' selected' : '') + '>' + escHtml(optLabel) + '</option>');
    });
    return groups.map(function (g) {
      return '<optgroup label="' + escHtml(g.label) + '">' + g.list.join('') + '</optgroup>';
    }).join('');
  }

  function renderBookTab(pageNum, opts) {
    const o = opts || {};
    const beforeSnap = o._beforeSnap || captureNavSnapshot();
    const pg = clampInt(pageNum !== undefined ? pageNum : runtime.activePage, 1, 56, 10);
    closeCellMenu();
    closeLessonSheet(true);
    if (!o.keepOptions) closeBookOptions(true);
    runtime.tab = 'book';
    runtime.activePage = pg;
    commitNavTransition(beforeSnap, 'book:' + pg);
    state.lastPage = pg;
    saveState();
    syncFocusBodyClasses();

    setSubbar(false);
    syncDesktopRail();
    const pObj = getPageObj(pg);
    const main = document.getElementById('nq-main');
    if (!main) return;

    const bmOn = isBookmarked('page', pg);
    const pdfPath = (getPagesData().meta && getPagesData().meta.pdfPath) || 'book/noorani-qaida-hardoi.pdf';
    const webpPath = resolveBookPageWebp(pObj, pg);
    const allowTajweed = pg >= 19;
    const isScanOnly = state.bookMode === 'scan';
    const hasScanPane = state.bookMode === 'scan' || state.bookMode === 'split';
    const effPaper = getEffectiveBookPaper();
    const lc = langCls();
    const la = langAttrs();

    const digitalHtml =
      '<div class="nq-page-frame">' +
        '<div class="nq-page-num-pill">' + escHtml(state.lang === 'ur' ? ((pObj && pObj.printedPage) || toUrDigits(pg)) : tr('صفحہ ' + toUrDigits(pg), 'Safha ' + pg, 'Page ' + pg)) + '</div>' +
        (pObj ? renderBlocks(pObj.blocks, { takhtiId: pObj.takhtiNum || 0, allowTajweed: allowTajweed }) : '') +
      '</div>';

    const scanHtml =
      '<div class="nq-scan-wrap' + (runtime.bookScanFull ? ' is-scan-full' : '') + '">' +
        '<img class="nq-scan-img" width="917" height="1459" src="' + escHtml(webpPath) + '" alt="' + escHtml(tr('اصل مطبوعہ صفحہ ' + toUrDigits(pg), 'Asl matbooa safha ' + pg, 'Original Hardoi scan page ' + pg)) + '" loading="eager" decoding="async">' +
      '</div>';

    let bodyHtml = digitalHtml;
    if (isScanOnly) {
      bodyHtml = scanHtml;
    } else if (state.bookMode === 'split') {
      bodyHtml = '<div class="nq-book-split-grid">' +
        '<div class="nq-book-split-digital">' + digitalHtml + '</div>' +
        '<div class="nq-book-split-scan">' + scanHtml + '</div>' +
      '</div>';
    }

    const optionsPopoverHtml = runtime.bookOptionsOpen
      ? '<div class="nq-book-popover" id="nq-book-popover">' +
          (!isScanOnly
            ? '<div class="nq-book-pop-row">' +
                '<div class="nq-tool-group" role="group" aria-label="' + escHtml(tr('کاغذ کا رنگ', 'Kaghaz ka Rang', 'Paper Theme')) + '">' +
                  [
                    ['parchment', 'کاغذ', 'Kaghaz', 'Parchment'],
                    ['white', 'سفید', 'Safaid', 'White'],
                    ['night', 'رات', 'Raat', 'Night']
                  ].map(function (pp) {
                    return '<button type="button" class="nq-tool-btn' + (effPaper === pp[0] ? ' is-active' : '') + '" data-action="set-book-paper" data-paper="' + pp[0] + '">' +
                      trHtml(pp[1], pp[2], pp[3]) + '</button>';
                  }).join('') +
                '</div>' +
                '<div class="nq-tool-group" role="group" aria-label="' + escHtml(tr('عربی فونٹ سائز', 'Arabi Font Size', 'Arabic Text Size')) + '">' +
                  '<button type="button" class="nq-tool-btn" data-action="zoom-ar" data-delta="-3" aria-label="' + escHtml(tr('فونٹ چھوٹا کریں', 'Font Chhota Karein', 'Decrease Arabic size')) + '">A-</button>' +
                  '<button type="button" class="nq-tool-btn" data-action="zoom-ar" data-delta="3" aria-label="' + escHtml(tr('فونٹ بڑا کریں', 'Font Bara Karein', 'Increase Arabic size')) + '">A+</button>' +
                '</div>' +
              '</div>'
            : '') +
          '<div class="nq-book-pop-row">' +
            '<button type="button" class="nq-tool-btn' + (bmOn ? ' is-active' : '') + '" data-action="bm-page" data-page="' + pg + '">' +
              '<span class="msr" aria-hidden="true">' + (bmOn ? 'bookmark' : 'bookmark_border') + '</span>' +
              '<span>' + trHtml('نشانی لگائیں', 'Nishani', 'Bookmark') + '</span>' +
            '</button>' +
            '<button type="button" class="nq-tool-btn" data-action="open-pdf" data-pdf="' + escHtml(pdfPath) + '">' +
              '<span class="msr" aria-hidden="true">picture_as_pdf</span>' +
              '<span>' + trHtml('PDF کھولیں', 'PDF Kholein', 'Open PDF') + '</span>' +
            '</button>' +
            (pObj && pObj.takhtiNum
              ? '<button type="button" class="nq-tool-btn" data-action="open-takhti" data-takhti="' + pObj.takhtiNum + '">' +
                  '<span class="msr" aria-hidden="true">school</span>' +
                  '<span>' + trHtml('تختی ' + toUrDigits(pObj.takhtiNum) + ' پر جائیں', 'Takhti ' + pObj.takhtiNum + ' Kholein', 'Jump to Lesson ' + pObj.takhtiNum) + '</span>' +
                '</button>'
              : '') +
          '</div>' +
        '</div>'
      : '';

    const returnTk = runtime.returnToTakhti ? getTakhti(runtime.returnToTakhti) : null;
    const returnBarHtml = returnTk
      ? '<div class="nq-book-return-bar">' +
          '<button type="button" class="nq-btn nq-book-return-btn" data-action="return-to-takhti">' +
            '<span class="msr" aria-hidden="true">' + (state.lang === 'ur' ? 'arrow_forward' : 'arrow_back') + '</span>' +
            '<span class="' + lc + '" ' + la + '>' + escHtml(tr('واپس تختی ' + returnTk.numUr + ' پر جائیں', 'Wapas Takhti ' + returnTk.id + ' par jayein', 'Back to Takhti ' + returnTk.id)) + '</span>' +
          '</button>' +
        '</div>'
      : '';

    main.innerHTML =
      '<div class="nq-view is-active" id="nq-book-swipe-zone" data-page="' + pg + '" data-book-mode="' + escHtml(state.bookMode) + '">' +
        returnBarHtml +
        '<div class="nq-book-bar">' +
          '<select id="nq-page-select" class="nq-input ' + lc + '" ' + la + ' style="flex:1;min-width:170px;max-width:300px;min-height:44px" aria-label="' + escHtml(tr('صفحہ منتخب کریں', 'Safha Muntakhab Karein', 'Select page')) + '">' +
            buildBookPageOptions(pg) +
          '</select>' +

          '<div class="nq-tool-group" role="group">' +
            [
              ['digital', 'ڈیجیٹل', 'Digital', 'Digital'],
              ['scan', 'اصل صفحہ', 'Scan', 'Scan'],
              ['split', 'دونوں', 'Dono', 'Split']
            ].map(function (m) {
              return '<button type="button" class="nq-tool-btn' + (state.bookMode === m[0] ? ' is-active' : '') + '" data-action="set-book-mode" data-mode="' + m[0] + '">' +
                trHtml(m[1], m[2], m[3]) + '</button>';
            }).join('') +
          '</div>' +

          '<div class="nq-book-bar-actions">' +
            (hasScanPane
              ? '<button type="button" class="nq-tool-btn nq-desk-only-btn' + (runtime.bookScanFull ? ' is-active' : '') + '" data-action="toggle-scan-zoom" aria-pressed="' + (runtime.bookScanFull ? 'true' : 'false') + '" title="' + escHtml(runtime.bookScanFull ? tr('اسکرین کے مطابق فٹ کریں', 'Screen Fit Karein', 'Fit to Screen') : tr('پوری چوڑائی دیکھیں', 'Asl Chaurai Dekhein', 'Actual Width')) + '">' +
                  '<span class="msr" aria-hidden="true">zoom_in</span>' +
                  '<span class="nq-scan-zoom-lbl">' + (runtime.bookScanFull ? trHtml('فٹ', 'Fit', 'Fit') : trHtml('بڑا', 'Full', '100%')) + '</span>' +
                '</button>'
              : '') +
            (!isScanOnly
              ? '<button type="button" class="nq-tool-btn' + (autoRecite.active ? ' is-active' : '') + '" data-action="toggle-auto-recite">' +
                  '<span class="msr" aria-hidden="true">' + (autoRecite.active ? 'stop_circle' : 'play_circle') + '</span>' +
                  '<span class="nq-ar-lbl">' + (autoRecite.active ? trHtml('بند کریں', 'Band Karein', 'Stop') : trHtml('صفحہ سنیں', 'Safha Parhein', 'Read Page')) + '</span>' +
                '</button>'
              : '') +
            '<button type="button" class="nq-tool-btn nq-desk-only-btn' + (runtime.desktopFocus ? ' is-active' : '') + '" data-action="toggle-desktop-focus" aria-pressed="' + (runtime.desktopFocus ? 'true' : 'false') + '" aria-label="' + escHtml(tr('توجہ موڈ (F)', 'Focus Mode (F)', 'Focus / Zen Mode (F)')) + '" title="' + escHtml(tr('توجہ موڈ (F)', 'Focus Mode (F)', 'Focus / Zen Mode (F)')) + '">' +
              '<span class="msr" aria-hidden="true">open_in_full</span>' +
            '</button>' +
            '<button type="button" class="nq-tool-btn' + (runtime.bookOptionsOpen ? ' is-active' : '') + '" data-action="toggle-book-options" aria-expanded="' + (runtime.bookOptionsOpen ? 'true' : 'false') + '">' +
              '<span class="msr" aria-hidden="true">tune</span>' +
              '<span>' + trHtml('اختیارات', 'Options', 'Options') + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +

        optionsPopoverHtml +

        bodyHtml +

        '<div class="nq-book-controls" style="justify-content:space-between">' +
          '<button type="button" class="nq-btn" data-action="book-prev" ' + (pg <= 1 ? 'disabled' : '') + '>' +
            '<span class="msr" aria-hidden="true">' + (state.lang === 'ur' ? 'chevron_right' : 'chevron_left') + '</span>' +
            '<span>' + trHtml('پچھلا صفحہ', 'Pichla', 'Prev') + '</span>' +
          '</button>' +
          '<div style="flex:1;min-width:120px;display:flex;flex-direction:column;align-items:center;gap:4px">' +
            '<span class="nq-pager-count ' + lc + '" ' + la + '>' + escHtml(tr('صفحہ', 'Safha', 'Page')) + ' ' + ratioHtml(pg, 56, true) + '</span>' +
            '<input type="range" id="nq-page-slider" style="width:100%;max-width:280px" min="1" max="56" value="' + pg + '" aria-label="' + escHtml(tr('صفحہ سلائیڈر', 'Safha Slider', 'Page slider')) + '">' +
          '</div>' +
          '<button type="button" class="nq-btn" data-action="book-next" ' + (pg >= 56 ? 'disabled' : '') + '>' +
            '<span>' + trHtml('اگلا صفحہ', 'Agla', 'Next') + '</span>' +
            '<span class="msr" aria-hidden="true">' + (state.lang === 'ur' ? 'chevron_left' : 'chevron_right') + '</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    ensureMainH1(main, tr('نورانی قاعدہ کتاب - صفحہ ' + toUrDigits(pg), 'Noorani Qaida Kitab - Safha ' + pg, 'Noorani Qaida Book - Page ' + pg));
    bindBookSwipe();
    prefetchAdjacentBookPages(pg);
    syncRouteHash();
    if (!o.keepScroll) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function bindBookSwipe() {
    const zone = document.getElementById('nq-book-swipe-zone');
    if (!zone) return;
    let startX = 0;
    let startY = 0;
    let swipeIgnored = false;
    zone.addEventListener('touchstart', function (e) {
      swipeIgnored = false;
      if (!e.touches || e.touches.length !== 1) { swipeIgnored = true; return; }
      const t = e.target;
      if (t instanceof Element && (
        t.id === 'nq-page-slider' ||
        t.closest('#nq-page-slider, .nq-table-scroll, input, select, textarea')
      )) {
        swipeIgnored = true;
        return;
      }
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    zone.addEventListener('touchend', function (e) {
      if (swipeIgnored || !e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      const isRtl = document.documentElement.dir === 'rtl';
      const goNext = isRtl ? (dx > 0) : (dx < 0);
      const nextPg = runtime.activePage + (goNext ? 1 : -1);
      if (nextPg >= 1 && nextPg <= 56) {
        playSfx('flip');
        renderBookTab(nextPg);
      }
    }, { passive: true });
  }

  // --------------------------------------------------------------------------
  // 10. Tab 3 (QAIDA_LAB), Tab 4 (QAIDA_PRACTICE), URL Hash Routing & Cell Menu
  // --------------------------------------------------------------------------
  function syncRouteHash() {
    if (syncingHash || typeof window === 'undefined') return;
    const desired = getCurrentRouteHash();
    if (window.location.hash !== desired) {
      NqHistory.replace(null, desired);
    }
  }

  function applyRouteFromHash(hashStr) {
    const clean = String(hashStr || '').replace(/^#\/?/, '').trim();
    if (!clean) return false;
    const parts = clean.split('/').filter(Boolean);
    const rootTab = parts[0];
    syncingHash = true;
    try {
      if (rootTab === 'learn') {
        if (parts[1] === 'takhti' && parts[2]) {
          const tid = clampInt(parts[2], 1, getTotalTakhtis(), 1);
          switchTab('learn', { takhti: tid });
          return true;
        }
        if (parts[1] === 'handbook') {
          runtime.handbookPage = clampInt(parts[2], 1, 56, 1);
          switchTab('learn', 'handbook');
          return true;
        }
        switchTab('learn');
        return true;
      }
      if (rootTab === 'book') {
        const pg = clampInt(parts[1], 1, 56, state.lastPage || 10);
        switchTab('book', pg);
        return true;
      }
      if (rootTab === 'lab') {
        const sv = parts[1] || 'makharij';
        switchTab('lab', sv);
        return true;
      }
      if (rootTab === 'practice') {
        const sv = parts[1] || 'hub';
        switchTab('practice', sv);
        return true;
      }
    } finally {
      syncingHash = false;
    }
    return false;
  }

  function closeCellMenu() {
    const menu = document.getElementById('nq-cell-menu');
    const wasOpen = !!(runtime.cellMenuTarget || (menu && !menu.hidden));
    if (menu) {
      menu.hidden = true;
      menu.innerHTML = '';
    }
    runtime.cellMenuTarget = null;
    runtime.cellMenuItem = null;
    if (wasOpen) {
      NqHistory.popSilent(1);
    }
  }

  function openCellMenu(cellEl, clientX, clientY) {
    if (!cellEl) return;
    const item = extractItemFromEl(cellEl);
    if (!item || !item.ar) return;
    const menu = document.getElementById('nq-cell-menu');
    if (!menu) return;

    const wasOpen = !!(runtime.cellMenuTarget || !menu.hidden);
    runtime.cellMenuTarget = cellEl;
    runtime.cellMenuItem = item;
    if (!wasOpen) {
      NqHistory.push('overlay:cell-menu');
    }
    bridgeHaptic('tick');

    menu.innerHTML =
      '<div class="nq-cell-menu-head">' +
        '<span class="nq-cell-menu-ar ar" lang="ar" dir="rtl">' + escHtml(item.ar.slice(0, 28)) + '</span>' +
        '<button type="button" class="nq-icon-btn" style="min-width:34px;min-height:34px" data-action="close-cell-menu" aria-label="' + escHtml(tr('بند کریں', 'Band Karein', 'Close')) + '">' +
          '<span class="msr" style="font-size:18px" aria-hidden="true">close</span>' +
        '</button>' +
      '</div>' +
      '<button type="button" class="nq-cell-menu-item" role="menuitem" data-action="cell-menu-play">' +
        '<span class="msr" aria-hidden="true">volume_up</span>' +
        '<span>' + trHtml('صرف یہ سنیں', 'Sirf Yeh Sunein', 'Play Only This') + '</span>' +
      '</button>' +
      '<button type="button" class="nq-cell-menu-item" role="menuitem" data-action="cell-menu-loop" data-loop="3">' +
        '<span class="msr" aria-hidden="true">repeat</span>' +
        '<span>' + trHtml('۳ بار دہرائیں', '3 Bar Dohrayein', 'Loop 3x') + '</span>' +
      '</button>' +
      '<button type="button" class="nq-cell-menu-item" role="menuitem" data-action="cell-menu-loop" data-loop="5">' +
        '<span class="msr" aria-hidden="true">repeat_on</span>' +
        '<span>' + trHtml('۵ بار دہرائیں', '5 Bar Dohrayein', 'Loop 5x') + '</span>' +
      '</button>' +
      '<button type="button" class="nq-cell-menu-item" role="menuitem" data-action="cell-menu-from-here">' +
        '<span class="msr" aria-hidden="true">playlist_play</span>' +
        '<span>' + trHtml('یہاں سے آگے پڑھیں', 'Yahan se Aage Parhein', 'Play From Here') + '</span>' +
      '</button>' +
      '<button type="button" class="nq-cell-menu-item" role="menuitem" data-action="cell-menu-inspect">' +
        '<span class="msr" aria-hidden="true">zoom_in</span>' +
        '<span>' + trHtml('مخرج اور تجوید دیکھیں', 'Makhraj aur Tajweed Dekhein', 'Inspect Makhraj & Tajweed') + '</span>' +
      '</button>';

    menu.hidden = false;
    const rect = menu.getBoundingClientRect();
    const vw = window.innerWidth || 360;
    const vh = window.innerHeight || 640;
    const cellRect = cellEl.getBoundingClientRect();
    let x = typeof clientX === 'number' ? clientX : (cellRect.left + cellRect.width / 2 - rect.width / 2);
    let y = typeof clientY === 'number' ? clientY : (cellRect.bottom + 6);
    if (x + rect.width > vw - 10) x = Math.max(10, vw - rect.width - 10);
    if (x < 10) x = 10;
    if (y + rect.height > vh - 12) y = Math.max(12, cellRect.top - rect.height - 8);
    if (y < 12) y = 12;
    menu.style.left = Math.round(x) + 'px';
    menu.style.top = Math.round(y) + 'px';
  }

  function renderLabTab(subView, opts) {
    const o = opts || {};
    const beforeSnap = o._beforeSnap || captureNavSnapshot();
    closeCellMenu();
    closeLessonSheet(true);
    closeBookOptions(true);
    runtime.tab = 'lab';
    if (subView) runtime.labSub = subView;
    if (runtime.desktopFocus) setDesktopFocus(false, true);
    syncFocusBodyClasses();
    setSubbar(false);
    syncDesktopRail();
    const main = document.getElementById('nq-main');
    if (!main) return;

    const mod = window.QAIDA_LAB || window.QAIDA_MAKHARIJ;
    if (mod && typeof mod.render === 'function') {
      mod.render(main, runtime.labSub, o);
      ensureMainH1(main, tr('مخارجِ حروف و تجوید', 'Makharij-e-Huroof o Tajweed', 'Makharij & Tajweed Lab'));
      commitNavTransition(beforeSnap, 'lab:' + (runtime.labSub || 'makharij'));
      syncRouteHash();
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    const curr = getCurriculum();
    main.innerHTML = '<div class="nq-view is-active">' +
      '<div class="nq-section-title"><h2>' + trHtml('مخارجِ حروف و تجوید', 'Makharij-e-Huroof o Tajweed', 'Makharij & Tajweed Lab') + '</h2></div>' +
      '<div class="nq-makh-list">' +
        (curr.makharij || []).map(function (m) {
          return '<div class="nq-card nq-makh-card">' +
            '<div class="ar" lang="ar" dir="rtl">' + escHtml(m.nameAr) + '</div>' +
            '<div>' + trHtml(m.nameUr, m.nameRo, m.nameEn) + '</div>' +
            '<p>' + trHtml(m.descUr, m.descRo, m.descEn) + '</p>' +
            '<div class="nq-letter-chip-row">' + (m.letters || []).map(function (l) {
              return '<button type="button" class="nq-letter-chip" lang="ar" dir="rtl" data-speak="' + escHtml(l) + '">' + escHtml(l) + '</button>';
            }).join('') + '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
    ensureMainH1(main, tr('مخارجِ حروف و تجوید', 'Makharij-e-Huroof o Tajweed', 'Makharij & Tajweed Lab'));
    commitNavTransition(beforeSnap, 'lab:' + (runtime.labSub || 'makharij'));
    syncRouteHash();
  }

  function renderPracticeTab(subView, opts) {
    const o = opts || {};
    const beforeSnap = o._beforeSnap || captureNavSnapshot();
    closeCellMenu();
    closeLessonSheet(true);
    closeBookOptions(true);
    runtime.tab = 'practice';
    if (subView) runtime.practiceSub = subView;
    if (runtime.desktopFocus) setDesktopFocus(false, true);
    commitNavTransition(beforeSnap, 'practice:' + (runtime.practiceSub || 'hub'));
    syncFocusBodyClasses();
    setSubbar(false);
    syncDesktopRail();
    const main = document.getElementById('nq-main');
    if (!main) return;

    const mod = window.QAIDA_PRACTICE;
    if (mod && typeof mod.render === 'function') {
      mod.render(main, runtime.practiceSub);
      ensureMainH1(main, tr('مشق اور امتحان', 'Mashq aur Imtihan', 'Practice & Quiz'));
      syncRouteHash();
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    main.innerHTML = '<div class="nq-card" style="text-align:center">' +
      trHtml('مشق و امتحان کا حصہ لوڈ ہو رہا ہے...', 'Mashq o Imtihan load ho raha hai...', 'Practice & Quiz module loading...') + '</div>';
    ensureMainH1(main, tr('مشق اور امتحان', 'Mashq aur Imtihan', 'Practice & Quiz'));
    syncRouteHash();
  }

  function switchTab(tabId, subOpt, opts) {
    const o = opts || {};
    const beforeSnap = o._beforeSnap || captureNavSnapshot();
    const prevTab = runtime.tab;
    closeCellMenu();
    closeDrawer(true);
    closeLessonSheet(true);
    if (tabId !== 'book') closeBookOptions(true);
    stopVideo(true);
    stopAudio(true);
    if (prevTab === 'practice' && tabId !== 'practice') {
      teardownPractice();
    } else if (prevTab === 'learn' && runtime.learnView === 'takhti' && runtime.takhtiStep === 'quiz') {
      teardownPractice();
    }
    if (!o.preserveReturnToTakhti) {
      runtime.returnToTakhti = null;
    }
    if (tabId === 'learn') {
      if (subOpt && subOpt.takhti) {
        runtime.tab = 'learn';
        updateStaticChromeLabels();
        renderTakhtiView(subOpt.takhti, Object.assign({}, o, { _beforeSnap: beforeSnap }));
      } else if (subOpt === 'handbook') {
        runtime.tab = 'learn';
        updateStaticChromeLabels();
        renderHandbookView(runtime.handbookPage, { _beforeSnap: beforeSnap });
      } else {
        runtime.tab = 'learn';
        runtime.learnView = 'home';
        if (!isNavSuppressed()) {
          runtime.navStack = [];
          NqHistory.resetToRoot('#learn');
        }
        updateStaticChromeLabels();
        renderHome();
      }
    } else if (tabId === 'book') {
      runtime.tab = 'book';
      updateStaticChromeLabels();
      renderBookTab(typeof subOpt === 'number' ? subOpt : runtime.activePage, { _beforeSnap: beforeSnap });
    } else if (tabId === 'lab') {
      runtime.tab = 'lab';
      updateStaticChromeLabels();
      renderLabTab(typeof subOpt === 'string' ? subOpt : runtime.labSub, { _beforeSnap: beforeSnap });
    } else if (tabId === 'practice') {
      runtime.tab = 'practice';
      updateStaticChromeLabels();
      renderPracticeTab(typeof subOpt === 'string' ? subOpt : 'hub', { _beforeSnap: beforeSnap });
    } else {
      runtime.tab = tabId;
      syncFocusBodyClasses();
      updateStaticChromeLabels();
    }
  }

  // --------------------------------------------------------------------------
  // 11. Spotlight Magnification Modal (Phonetic, Letter, Compound, Tajweed, Voice Mirror)
  // --------------------------------------------------------------------------
  function extractItemFromEl(el) {
    if (!el) return null;
    const ar = el.getAttribute('data-speak') || '';
    const kind = el.getAttribute('data-kind') || '';
    const partsRaw = el.getAttribute('data-parts') || '';
    const parts = partsRaw ? partsRaw.split('|').filter(Boolean) : null;
    const shapeNote = el.getAttribute('data-shape-note') || '';
    const nameUr = el.getAttribute('data-name-ur') || '';
    const written = el.getAttribute('data-written') || '';
    const pronounced = el.getAttribute('data-pronounced') || '';
    const ref = el.getAttribute('data-ref') || '';
    const takhtiId = parseInt(el.getAttribute('data-takhti') || runtime.activeTakhti || 0, 10);
    return { ar: ar, kind: kind, parts: parts, shapeNote: shapeNote, nameUr: nameUr, written: written, pronounced: pronounced, ref: ref, takhtiId: takhtiId };
  }

  function localizeShapeNote(note) {
    if (!note) return '';
    const entry = SHAPE_NOTE_I18N[note];
    if (entry) return tr(entry.ur, entry.ro, entry.en);
    return note;
  }

  function cleanupVoiceMirror(revokeBlob) {
    if (mirrorTimer) {
      clearTimeout(mirrorTimer);
      mirrorTimer = null;
    }
    try { if (mirrorRec && mirrorRec.state === 'recording') mirrorRec.stop(); } catch (_) {}
    mirrorRec = null;
    if (mirrorStream) {
      try { mirrorStream.getTracks().forEach(function (track) { track.stop(); }); } catch (_) {}
      mirrorStream = null;
    }
    if (mirrorAudio) {
      try { mirrorAudio.pause(); } catch (_) {}
      mirrorAudio = null;
    }
    if (revokeBlob && mirrorUrl) {
      try { URL.revokeObjectURL(mirrorUrl); } catch (_) {}
      mirrorUrl = null;
    }
  }

  function openSpotlight(rawItem) {
    const item = typeof rawItem === 'string'
      ? { ar: rawItem, takhtiId: 0 }
      : (rawItem && typeof rawItem === 'object' ? Object.assign({}, rawItem, { ar: rawItem.ar || rawItem.arabic || '' }) : null);
    if (!item || !item.ar) return;

    captureModalReturnFocus();
    closeAllModals(true, { keepFocusOrigin: true });
    runtime.activeModal = 'spotlight';
    runtime.currentSpotlightItem = item;
    cleanupVoiceMirror(true);

    const modal = document.getElementById('nq-spotlight-modal');
    if (!modal) return;

    const clean = normAudioKey(item.ar);
    const tid = Number(item.takhtiId) || 0;
    const bareChars = Array.from(clean.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200C\u200D\s]/g, ''));
    const singleLtr = bareChars.length === 1 ? getLetterInfo(clean) || getLetterInfo(bareChars[0]) : null;
    const parts = Array.isArray(item.parts) && item.parts.length > 1 ? item.parts : null;
    // Never run Tajweed on unvowelled T2 or short T3 harakat; always run on T4+ (or vowelled free phrases)
    const allowTj = !parts && (
      tid >= 4 ||
      (tid === 0 && !singleLtr && /[\u064B-\u065F\u0670]/.test(item.ar))
    );
    const rules = allowTj ? detectTajweedRules(item.ar) : [];
    const phon = getPhonetic(item.ar, tid, { parts: parts });
    const lc = langCls();
    const la = langAttrs();

    let heroArabicHtml = escHtml(item.ar);
    if (parts) {
      heroArabicHtml = renderCompoundHtml({ ar: item.ar, parts: parts });
    } else if (allowTj && state.tajweed) {
      heroArabicHtml = renderArabicText(item.ar, true);
    }

    let detailHtml = '';
    if (singleLtr) {
      const forms = Array.isArray(singleLtr.forms) ? singleLtr.forms : [];
      const formLabels = [
        ['الگ', 'Alag', 'Isolated'],
        ['ابتدائی', 'Ibtidai', 'Initial'],
        ['درمیانی', 'Darmiyani', 'Medial'],
        ['آخری', 'Aakhri', 'Final']
      ];
      detailHtml +=
        '<div class="nq-card" style="margin-top:12px">' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">' +
            '<span class="nq-pill">' + trHtml(singleLtr.nameUr + ' (' + singleLtr.nameAr + ')', singleLtr.nameRo || singleLtr.tr, singleLtr.tr) + '</span>' +
            '<span class="nq-pill">' + (singleLtr.heavy
              ? trHtml('پُر (موٹا حرف)', 'Pur (Mota Harf)', 'Heavy (Tafkheem)')
              : trHtml('باریک حرف', 'Bareek Harf', 'Light (Tarqeeq)')) + '</span>' +
            '<span class="nq-pill">' + trHtml('نقطے: ' + toUrDigits(singleLtr.dots), 'Nuqte: ' + singleLtr.dots, 'Dots: ' + singleLtr.dots) + '</span>' +
          '</div>' +
          '<div style="margin-bottom:12px">' +
            '<div style="font-size:13px;color:var(--muted)">' + trHtml('مخرج', 'Makhraj', 'Articulation Point (Makhraj)') + '</div>' +
            '<div class="' + lc + '" ' + la + '>' + escHtml(tr(singleLtr.makhrajUr, singleLtr.makhrajRo, singleLtr.makhrajEn)) + '</div>' +
          '</div>' +
          (forms.length === 4 ? '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;direction:rtl">' + forms.map(function (f, i) {
            return '<div class="nq-joined-card">' +
              '<div class="ar-cell" lang="ar" dir="rtl" style="font-size:32px">' + escHtml(f) + '</div>' +
              '<div style="font-size:12px;color:var(--muted)">' + trHtml(formLabels[i][0], formLabels[i][1], formLabels[i][2]) + '</div>' +
            '</div>';
          }).join('') + '</div>' : '') +
        '</div>';
    }

    if (parts) {
      const noteLocal = localizeShapeNote(item.shapeNote);
      detailHtml +=
        '<div class="nq-card" style="margin-top:12px;text-align:center">' +
          '<div style="margin-bottom:10px;color:var(--muted)">' + trHtml('حروف کی پہچان (الگ الگ سنیں)', 'Huroof ki Pehchan (Alag Alag Sunein)', 'Constituent Letters (Tap Each)') + '</div>' +
          '<div class="nq-letter-chip-row">' +
            parts.map(function (pt, idx) {
              const nm = getLocalizedLetterName(pt);
              return (idx > 0 ? '<span class="nq-drill-sep" aria-hidden="true">+</span>' : '') +
                '<button type="button" class="nq-letter-chip" style="flex-direction:column;padding:6px 14px" data-speak="' + escHtml(pt) + '">' +
                  '<span class="cp-' + (idx % 4) + '" lang="ar" dir="rtl">' + escHtml(pt) + '</span>' +
                  (nm ? '<span class="' + lc + '" ' + la + ' style="font-size:13px;line-height:1.25;color:var(--muted)">' + escHtml(nm) + '</span>' : '') +
                '</button>';
            }).join('') +
          '</div>' +
          (noteLocal ? '<div class="' + lc + '" ' + la + ' style="margin-top:8px;font-size:13px;color:var(--muted)">' + escHtml(noteLocal) + '</div>' : '') +
        '</div>';
    }

    if (item.kind === 'rasm' && item.written) {
      const arrow = state.lang === 'ur' ? '←' : '→';
      detailHtml +=
        '<div class="nq-rasmul-card" style="margin-top:12px">' +
          '<div class="nq-rasmul-col"><span class="nq-rasmul-label">' + trHtml('لکھا ہوا', 'Likha Hua', 'Written') + '</span><span class="ar-cell" lang="ar" dir="rtl">' + escHtml(item.written) + '</span></div>' +
          '<span class="nq-rasmul-arrow" aria-hidden="true">' + arrow + '</span>' +
          '<div class="nq-rasmul-col"><span class="nq-rasmul-label">' + trHtml('پڑھا ہوا', 'Parha Hua', 'Pronounced') + '</span><span class="ar-cell" lang="ar" dir="rtl">' + escHtml(item.pronounced || item.ar) + '</span></div>' +
          (item.ref ? '<span class="nq-citation-pill ' + lc + '" ' + la + '>' + escHtml(tx(item.ref)) + '</span>' : '') +
        '</div>';
    }

    if (rules.length) {
      detailHtml +=
        '<div class="nq-card" style="margin-top:12px">' +
          '<div style="margin-bottom:8px;color:var(--muted)">' + trHtml('اس لفظ میں تجوید کے قواعد', 'Is Lafz mein Tajweed ke Qawaid', 'Detected Tajweed Rules') + '</div>' +
          '<div style="display:flex;flex-direction:column;gap:8px">' +
            rules.map(function (r) {
              return '<div style="display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:10px;background:var(--surface-2)">' +
                '<strong class="' + escHtml(r.cls) + '">' + trHtml(r.nameUr || r.nameAr, r.nameRo || r.nameEn, r.nameEn || r.name) + '</strong>' +
                '<span class="' + lc + '" ' + la + ' style="font-size:13.5px;color:var(--muted)">' + formatMixedHtml(tr(r.descUr || r.desc, r.descRo || r.desc, r.desc || r.descUr)) + '</span>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';
    }

    modal.innerHTML =
      '<div class="nq-sheet">' +
        '<div class="nq-sheet-handle" aria-hidden="true"></div>' +
        '<div class="nq-modal-head">' +
          '<h3 id="nq-spotlight-title">' + trHtml('بڑی تصویر اور تفصیل', 'Bari Tasweer aur Tafseel', 'Spotlight & Tajweed') + '</h3>' +
          '<button type="button" class="nq-icon-btn" data-action="close-modal" aria-label="' + escHtml(tr('بند کریں', 'Band Karein', 'Close')) + '">' +
            '<span class="msr" aria-hidden="true">close</span></button>' +
        '</div>' +
        '<div class="nq-modal-body">' +
          '<div class="nq-spotlight-glyph">' +
            '<div class="ar-huge" lang="ar" dir="rtl">' + heroArabicHtml + '</div>' +
            (phon && state.lang !== 'ur'
              ? '<div class="nq-spotlight-phon" lang="ur-Latn" dir="ltr" style="margin-top:8px;font-size:17px;font-weight:600;color:var(--accent);letter-spacing:0.2px">' + escHtml(phon) + '</div>'
              : '') +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">' +
            '<button type="button" class="nq-btn nq-btn-primary" data-action="sp-play" data-speed="1" data-repeat="1">' +
              '<span class="msr" aria-hidden="true">volume_up</span><span>' + trHtml('سنیں', 'Sunein', 'Listen') + '</span></button>' +
            '<button type="button" class="nq-btn" data-action="sp-play" data-speed="0.72" data-repeat="1">' +
              '<span class="msr" aria-hidden="true">slow_motion_video</span><span>' + trHtml('آہستہ', 'Aahista', 'Slow') + '</span></button>' +
            '<button type="button" class="nq-btn" data-action="sp-play" data-speed="' + (state.audioSpeed || 1) + '" data-repeat="3">' +
              '<span class="msr" aria-hidden="true">repeat</span><span>' + trHtml('۳ بار', '3 Bar', '3x') + '</span></button>' +
            '<button type="button" class="nq-btn" id="nq-mirror-btn" data-action="sp-mirror">' +
              '<span class="msr" aria-hidden="true">mic</span><span>' + trHtml('اپنی آواز جانچیں', 'Apni Aawaz Janchein', 'Voice Mirror') + '</span></button>' +
          '</div>' +
          '<div id="nq-mirror-status" style="margin-top:10px;text-align:center" hidden></div>' +
          detailHtml +
        '</div>' +
      '</div>';

    modal.hidden = false;
    activateModalA11y(modal);
    NqHistory.push('overlay:spotlight');
  }

  function handleVoiceMirror() {
    if (window.QAIDA_PRACTICE && typeof window.QAIDA_PRACTICE.openVoiceMirror === 'function' && runtime.currentSpotlightItem) {
      const ar = runtime.currentSpotlightItem.ar;
      closeAllModals(true);
      window.QAIDA_PRACTICE.openVoiceMirror(ar);
      return;
    }

    const btn = document.getElementById('nq-mirror-btn');
    const st = document.getElementById('nq-mirror-status');
    if (!btn || !st) return;

    if (mirrorRec && mirrorRec.state === 'recording') {
      try { mirrorRec.stop(); } catch (_) {}
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      showToast(tr('اس براؤزر میں مائیکروفون ریکارڈنگ دستیاب نہیں', 'Is browser mein microphone recording dastiyab nahi', 'Microphone recording unavailable'));
      return;
    }

    stopAudio(false);
    cleanupVoiceMirror(false);

    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      if (runtime.activeModal !== 'spotlight') {
        try { stream.getTracks().forEach(function (track) { track.stop(); }); } catch (_) {}
        return;
      }
      mirrorStream = stream;
      mirrorChunks = [];
      const rec = new window.MediaRecorder(stream);
      mirrorRec = rec;
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size > 0) mirrorChunks.push(ev.data); };
      rec.onstop = function () {
        if (mirrorTimer) { clearTimeout(mirrorTimer); mirrorTimer = null; }
        if (mirrorStream) {
          try { mirrorStream.getTracks().forEach(function (track) { track.stop(); }); } catch (_) {}
          mirrorStream = null;
        }
        const curBtn = document.getElementById('nq-mirror-btn');
        const curSt = document.getElementById('nq-mirror-status');
        if (curBtn) {
          curBtn.innerHTML = '<span class="msr" aria-hidden="true">mic</span><span>' + trHtml('دوبارہ ریکارڈ', 'Dobara Record', 'Record Again') + '</span>';
        }
        if (!mirrorChunks.length || runtime.activeModal !== 'spotlight' || !curSt) return;
        if (mirrorUrl) { try { URL.revokeObjectURL(mirrorUrl); } catch (_) {} }
        mirrorUrl = URL.createObjectURL(new Blob(mirrorChunks, { type: rec.mimeType || 'audio/webm' }));
        curSt.hidden = false;
        curSt.innerHTML =
          '<button type="button" class="nq-btn nq-btn-gold" id="nq-mirror-play">' +
            '<span class="msr" aria-hidden="true">play_arrow</span><span>' + trHtml('اپنی آواز سنیں', 'Apni Aawaz Sunein', 'Play My Voice') + '</span></button>';
        const playEl = document.getElementById('nq-mirror-play');
        if (playEl) {
          playEl.addEventListener('click', function () {
            stopAudio(false);
            if (mirrorAudio) { try { mirrorAudio.pause(); } catch (_) {} }
            mirrorAudio = new Audio(mirrorUrl);
            mirrorAudio.play().catch(function () {});
          });
        }
      };
      rec.start();
      btn.innerHTML = '<span class="msr" aria-hidden="true">stop</span><span>' + trHtml('روکیں', 'Rokein', 'Stop') + '</span>';
      st.hidden = false;
      st.innerHTML = trHtml('اب بلند آواز سے پڑھیں (۵ سیکنڈ)...', 'Ab buland aawaz se parhein (5 sec)...', 'Recite aloud now (5s)...');
      mirrorTimer = setTimeout(function () {
        if (mirrorRec && mirrorRec.state === 'recording') {
          try { mirrorRec.stop(); } catch (_) {}
        }
      }, 5000);
    }).catch(function () {
      showToast(tr('مائیکروفون کی اجازت نہیں ملی', 'Microphone ki ijazat nahi mili', 'Microphone permission denied'));
    });
  }

  // --------------------------------------------------------------------------
  // 12. Haram & Qari Mashq YouTube Video Player Engine (#nq-video-modal + Gallery)
  // --------------------------------------------------------------------------
  function isValidYtId(id) {
    return typeof id === 'string' && YT_ID_RE.test(id);
  }

  function getAllValidVideos() {
    const data = window.QAIDA_VIDEOS;
    if (!data || !Array.isArray(data.videos)) return [];
    return data.videos.filter(function (v) { return v && isValidYtId(v.id); });
  }

  function ensureVideoMaps() {
    if (videoByIdMap && videosByTakhtiMap) return;
    const valid = getAllValidVideos();
    videoByIdMap = new Map();
    videosByTakhtiMap = new Map();
    valid.forEach(function (v) {
      videoByIdMap.set(v.id, v);
      if (Array.isArray(v.takhtis)) {
        v.takhtis.forEach(function (tid) {
          const k = Number(tid);
          if (!videosByTakhtiMap.has(k)) videosByTakhtiMap.set(k, []);
          videosByTakhtiMap.get(k).push(v);
        });
      }
    });
    videosByTakhtiMap.forEach(function (list) {
      list.sort(function (a, b) {
        const aAli = (a.channel === 'Learn Quran With Ali') ? 2 : 0;
        const bAli = (b.channel === 'Learn Quran With Ali') ? 2 : 0;
        const aShort = a.isShort ? 1 : 0;
        const bShort = b.isShort ? 1 : 0;
        return (bAli + bShort) - (aAli + aShort);
      });
    });
  }

  function getVideosForTakhti(takhtiId) {
    ensureVideoMaps();
    return (videosByTakhtiMap && videosByTakhtiMap.get(Number(takhtiId))) || [];
  }

  function getVideoById(vidId) {
    if (!isValidYtId(vidId)) return null;
    ensureVideoMaps();
    return (videoByIdMap && videoByIdMap.get(vidId)) || null;
  }

  function vidTitle(v) {
    if (!v) return '';
    return tr(v.titleUr, v.titleRo, v.titleEn);
  }

  function vidQari(v) {
    if (!v) return '';
    return tr(v.qariUr, v.qariRo, v.qariEn);
  }

  function vidCategoryLabel(cat) {
    if (cat === 'shorts') return tr('مختصر شارٹس', 'Quick Shorts', 'Quick Shorts');
    if (cat === 'haram') return tr('قراءِ حرم', 'Haram Qaris', 'Haram Qaris');
    if (cat === 'makharij') return tr('مخارج و تجوید', 'Makharij o Tajweed', 'Makharij');
    if (cat === 'takhti') return tr('تختی سبق', 'Takhti Sabaq', 'Lesson');
    return tr('تمام', 'Tamam', 'All');
  }

  function formatVidDuration(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (!s) return '';
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m + ':' + (rem < 10 ? '0' + rem : String(rem));
  }

  function vidThumbUrl(v) {
    const variant = (v && v.thumb) ? v.thumb : ((v && v.isShort) ? 'hq2.jpg' : 'hqdefault.jpg');
    return 'https://i.ytimg.com/vi/' + encodeURIComponent(v.id) + '/' + variant;
  }

  function renderLessonShortsStrip(tk, tkVideos) {
    if (!tkVideos || !tkVideos.length) return '';
    const lc = langCls();
    const la = langAttrs();
    const countTxt = tr(
      toUrDigits(tkVideos.length) + ' مختصر ویڈیوز',
      tkVideos.length + ' Short' + (tkVideos.length > 1 ? 's' : ''),
      tkVideos.length + ' Short' + (tkVideos.length > 1 ? 's' : '')
    );

    const cardsHtml = tkVideos.map(function (v) {
      const title = vidTitle(v);
      const qari = vidQari(v);
      const dur = formatVidDuration(v.durationSec);
      const isShort = !!v.isShort;
      const thumb = vidThumbUrl(v);
      return '<button type="button" class="nq-short-tile' + (isShort ? ' is-portrait' : ' is-wide') + '" data-action="play-lesson-short" data-vid-id="' + escHtml(v.id) + '" data-takhti="' + tk.id + '">' +
        '<span class="nq-short-thumb-box">' +
          '<img class="nq-short-thumb" width="' + (isShort ? '122' : '222') + '" height="158" src="' + escHtml(thumb) + '" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + VIDEO_THUMB_FALLBACK + '\'">' +
          (isShort ? '<span class="nq-short-pill" aria-hidden="true">SHORTS</span>' : '') +
          (dur ? '<span class="nq-short-dur" aria-hidden="true">' + escHtml(dur) + '</span>' : '') +
          '<span class="nq-short-play" aria-hidden="true"><span class="msr">play_arrow</span></span>' +
        '</span>' +
        '<span class="nq-short-copy">' +
          '<span class="nq-short-title ' + lc + '" ' + la + '>' + escHtml(title) + '</span>' +
          '<span class="nq-short-ch ' + lc + '" ' + la + '>' + escHtml(qari) + '</span>' +
        '</span>' +
      '</button>';
    }).join('');

    return '<section class="nq-lesson-shorts" id="nq-lesson-shorts" data-takhti-shorts="' + tk.id + '" aria-label="' + escHtml(tr('مختصر سبق ویڈیوز', 'Mukhtasar Sabaq Videos', 'Quick Lesson Shorts')) + '">' +
      '<div class="nq-lesson-shorts-head">' +
        '<div class="nq-lesson-shorts-heading">' +
          '<span class="nq-shorts-badge-ic" aria-hidden="true"><span class="msr">smart_display</span></span>' +
          '<span class="nq-lesson-shorts-title ' + lc + '" ' + la + '>' +
            escHtml(tr('مختصر سبق ویڈیوز (شارٹس)', 'Mukhtasar Sabaq Videos (Shorts)', 'Quick Lesson Shorts')) +
          '</span>' +
          '<span class="nq-pill nq-shorts-count ' + lc + '" ' + la + '>' + escHtml(countTxt) + '</span>' +
        '</div>' +
        '<button type="button" class="nq-shorts-all-btn" data-action="open-videos-gallery">' +
          '<span class="msr" aria-hidden="true">video_library</span>' +
          '<span>' + trHtml('تمام ویڈیوز', 'Tamam Videos', 'All Videos') + '</span>' +
        '</button>' +
      '</div>' +
      '<div id="nq-lesson-short-stage" class="nq-lesson-short-stage" hidden></div>' +
      '<div class="nq-shorts-rail">' + cardsHtml + '</div>' +
    '</section>';
  }

  function stopVideo(closeModal, opts) {
    const o = opts || {};
    document.querySelectorAll('iframe.nq-vid-iframe, iframe[src*="youtube.com"]').forEach(function (ifr) {
      try { ifr.src = 'about:blank'; } catch (_) {}
      try { ifr.remove(); } catch (_) {}
    });

    document.querySelectorAll('.nq-short-tile.is-playing, .nq-vid-card.is-playing').forEach(function (el) {
      el.classList.remove('is-playing');
    });

    const inlineStage = document.getElementById('nq-lesson-short-stage');
    if (inlineStage) {
      inlineStage.innerHTML = '';
      inlineStage.hidden = true;
    }

    const modalStage = document.getElementById('nq-vid-active-stage');
    if (modalStage && !closeModal) {
      modalStage.innerHTML = '';
      modalStage.hidden = true;
    }

    activeVideoState.playingId = null;
    activeVideoState.playingVideo = null;
    if (activeVideoState.inlineHistoryPushed) {
      activeVideoState.inlineHistoryPushed = false;
      NqHistory.popSilent(1);
    }

    if (closeModal) {
      const wasVideoModal = runtime.activeModal === 'video';
      const hadGalBehind = !!(wasVideoModal && activeVideoState.mode === 'theater' && activeVideoState.returnToVideoGallery);
      const modal = document.getElementById('nq-video-modal');
      if (modal) {
        modal.hidden = true;
        modal.innerHTML = '';
      }
      if (wasVideoModal) {
        runtime.activeModal = null;
        activeVideoState.returnToVideoGallery = false;
        activeVideoState.gallerySnapshot = null;
        if (!o.fromCloseAllModals) {
          NqHistory.popSilent(hadGalBehind ? 2 : 1);
        }
      }
    }
  }

  function renderVideoOfflineCard(v) {
    const lc = langCls();
    const la = langAttrs();
    return '<div class="nq-vid-offline nq-card" style="text-align:center;padding:24px 18px;display:flex;flex-direction:column;align-items:center;gap:12px">' +
      '<span class="msr" style="font-size:40px;color:var(--gold,#d4a238)" aria-hidden="true">wifi_off</span>' +
      '<div class="' + lc + '" ' + la + ' style="font-weight:700;font-size:15.5px">' +
        escHtml(tr('انٹرنیٹ کنکشن دستیاب نہیں', 'Internet connection dastiyab nahi', 'You are currently offline')) +
      '</div>' +
      '<p class="' + lc + '" ' + la + ' style="margin:0;font-size:13.5px;color:var(--muted);max-width:340px;line-height:1.6">' +
        escHtml(tr(
          'مختصر سبق ویڈیو چلانے کے لیے انٹرنیٹ ضروری ہے۔ آپ کی تمام ۲۹ تختیاں اور قاری آڈیو آف لائن ۱۰۰٪ کام کرتے ہیں۔',
          'Short sabaq video chalane ke liye internet zaroori hai. Aap ki tamam 29 Takhtiyan aur Qari audio offline 100% kaam karte hain.',
          'An internet connection is needed to play lesson Shorts. All 29 lessons and Qari audio work 100% offline.'
        )) +
      '</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">' +
        '<button type="button" class="nq-btn nq-btn-primary" data-action="retry-video" data-vid-id="' + escHtml(v.id) + '">' +
          '<span class="msr" aria-hidden="true">refresh</span>' +
          '<span>' + trHtml('دوبارہ کوشش کریں', 'Dobara Koshish Karein', 'Retry') + '</span>' +
        '</button>' +
        '<button type="button" class="nq-btn" data-action="close-modal">' +
          '<span class="msr" aria-hidden="true">close</span>' +
          '<span>' + trHtml('بند کریں', 'Band Karein', 'Close') + '</span>' +
        '</button>' +
      '</div>' +
    '</div>';
  }

  function renderVideoFacadeCard(v, opts) {
    if (!v || !isValidYtId(v.id)) return '';
    const o = opts || {};
    const lc = langCls();
    const la = langAttrs();
    const title = vidTitle(v);
    const qari = vidQari(v);
    const dur = formatVidDuration(v.durationSec);
    const thumb = vidThumbUrl(v);
    const isShort = !!v.isShort;
    const tkBadge = (Array.isArray(v.takhtis) && v.takhtis.length)
      ? tr('تختی ' + toUrDigits(v.takhtis[0]), 'Takhti ' + v.takhtis[0], 'Lesson ' + v.takhtis[0])
      : vidCategoryLabel(v.category);

    return '<article class="nq-vid-card' + (o.featured ? ' is-featured' : '') + (isShort ? ' is-short-card' : '') + '" data-vid-card="' + escHtml(v.id) + '">' +
      '<button type="button" class="nq-vid-thumb-btn" data-action="play-video" data-vid-id="' + escHtml(v.id) + '" aria-label="' + escHtml(tr('ویڈیو چلائیں: ' + title, 'Video chalayein: ' + title, 'Play video: ' + title)) + '" style="position:relative;display:block;width:100%;aspect-ratio:16/9;padding:0;border:0;background:#0a1c19;cursor:pointer;overflow:hidden">' +
        '<img class="nq-vid-thumb" width="320" height="180" src="' + escHtml(thumb) + '" alt="" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;display:block" onerror="this.onerror=null;this.src=\'' + VIDEO_THUMB_FALLBACK + '\'">' +
        (isShort ? '<span class="nq-short-pill" aria-hidden="true">SHORTS</span>' : '') +
        (dur ? '<span class="nq-short-dur" aria-hidden="true">' + escHtml(dur) + '</span>' : '') +
        '<span class="nq-vid-play-badge" aria-hidden="true" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.24)">' +
          '<span style="width:52px;height:52px;border-radius:50%;background:rgba(13,92,72,0.94);color:#fff;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(0,0,0,0.38);border:2px solid rgba(255,244,212,0.85)">' +
            '<span class="msr" style="font-size:30px">play_arrow</span>' +
          '</span>' +
        '</span>' +
      '</button>' +
      '<div class="nq-vid-meta" style="padding:10px 12px;display:flex;flex-direction:column;gap:6px;flex:1">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">' +
          '<span class="nq-pill nq-vid-qari ' + lc + '" ' + la + ' style="font-size:11.5px;padding:2px 8px">' + escHtml(qari) + '</span>' +
          '<span class="nq-page-pill ' + lc + '" ' + la + ' style="font-size:11px">' + escHtml(tkBadge) + '</span>' +
        '</div>' +
        '<div class="nq-vid-title ' + lc + '" ' + la + ' style="font-weight:600;line-height:1.45;font-size:14px">' + escHtml(title) + '</div>' +
        '<div style="display:flex;align-items:center;justify-content:flex-start;gap:8px;margin-top:auto;padding-top:4px">' +
          '<button type="button" class="nq-tool-btn is-active" data-action="play-video" data-vid-id="' + escHtml(v.id) + '" style="width:100%;justify-content:center">' +
            '<span class="msr" aria-hidden="true">play_circle</span>' +
            '<span>' + trHtml('ایپ میں چلائیں', 'App mein Chalayein', 'Watch Lesson') + '</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderVideoFileProtocolCard() {
    const lc = langCls();
    const la = langAttrs();
    return '<div class="nq-vid-offline nq-card" style="text-align:center;padding:24px 18px;display:flex;flex-direction:column;align-items:center;gap:12px">' +
      '<span class="msr" style="font-size:40px;color:var(--gold,#d4a238)" aria-hidden="true">public</span>' +
      '<div class="' + lc + '" ' + la + ' style="font-weight:700;font-size:15.5px">' +
        escHtml(tr('ویب سرور پر کھولیں', 'Web Server par Kholein', 'Open via Web Server to Play Videos')) +
      '</div>' +
      '<p class="' + lc + '" ' + la + ' style="margin:0;font-size:13.5px;color:var(--muted);max-width:340px;line-height:1.6">' +
        escHtml(tr(
          'براؤزر file:// پر ویڈیو چلانے کی اجازت نہیں دیتا۔ ایپ کو لوکل ویب سرور یا ویب سائٹ (http:// یا https://) پر کھولیں تاکہ تمام شارٹس بغیر کسی خرابی کے ایپ کے اندر چلیں۔',
          'Browser file:// par embedded video chalane ki ijazat nahi deta. App ko local web server ya HTTPS website par kholein taake tamam Shorts app ke andar chalein.',
          'Browsers block embedded video headers on file://. Open this app via a local web server or HTTPS to play all lesson Shorts cleanly inside the app.'
        )) +
      '</p>' +
      '<button type="button" class="nq-btn nq-btn-primary" data-action="close-modal">' +
        '<span class="msr" aria-hidden="true">close</span>' +
        '<span>' + trHtml('بند کریں', 'Band Karein', 'Close') + '</span>' +
      '</button>' +
    '</div>';
  }

  function buildLockedEmbedSrc(vidId) {
    const idEnc = encodeURIComponent(vidId);
    const validOrigin = (typeof window !== 'undefined' && (window.location.protocol === 'http:' || window.location.protocol === 'https:'))
      ? window.location.origin
      : '';
    return 'https://www.youtube.com/embed/' + idEnc +
      '?autoplay=1&playsinline=1&rel=0&fs=0&iv_load_policy=3&loop=1&playlist=' + idEnc +
      (validOrigin ? '&origin=' + encodeURIComponent(validOrigin) : '');
  }

  function openShortTheater(videoId, takhtiId, playlistOpt) {
    if (!isValidYtId(videoId)) return;
    const v = getVideoById(videoId);
    if (!v) return;

    const alreadyInTheater = (runtime.activeModal === 'video' && activeVideoState.mode === 'theater');
    const fromGallery = (runtime.activeModal === 'video' && (activeVideoState.mode === 'gallery' || activeVideoState.mode === 'takhti'));
    const prevReturnToGallery = alreadyInTheater ? !!activeVideoState.returnToVideoGallery : fromGallery;
    const prevGallerySnapshot = alreadyInTheater
      ? activeVideoState.gallerySnapshot
      : (fromGallery ? {
          mode: activeVideoState.mode,
          takhtiId: activeVideoState.takhtiId,
          category: activeVideoState.category,
          selectedTakhti: activeVideoState.selectedTakhti,
          query: activeVideoState.query
        } : null);

    captureModalReturnFocus();
    closeAllModals(true, { skipHistoryPop: alreadyInTheater || fromGallery, keepFocusOrigin: true });
    stopAudio(true);
    cleanupVoiceMirror(false);
    runtime.activeModal = 'video';
    activeVideoState.returnToVideoGallery = prevReturnToGallery;
    activeVideoState.gallerySnapshot = prevGallerySnapshot;

    const modal = document.getElementById('nq-video-modal');
    if (!modal) return;

    const tid = takhtiId ? Number(takhtiId) : ((Array.isArray(v.takhtis) && v.takhtis.length) ? Number(v.takhtis[0]) : 0);
    const playlist = (Array.isArray(playlistOpt) && playlistOpt.length)
      ? playlistOpt
      : (tid ? getVideosForTakhti(tid) : [v]);

    activeVideoState.mode = 'theater';
    activeVideoState.takhtiId = tid || null;
    activeVideoState.playingId = v.id;
    activeVideoState.playingVideo = v;
    activeVideoState.playlist = playlist;

    const lc = langCls();
    const la = langAttrs();
    const title = vidTitle(v);
    const qari = vidQari(v);
    const dur = formatVidDuration(v.durationSec);
    const isShort = !!v.isShort;
    const tk = tid ? getTakhti(tid) : null;
    const plIdx = playlist.findIndex(function (pv) { return pv.id === v.id; });
    const prevVid = plIdx > 0 ? playlist[plIdx - 1] : null;
    const nextVid = (plIdx >= 0 && plIdx < playlist.length - 1) ? playlist[plIdx + 1] : null;

    const lessonPill = tk
      ? tr('تختی ' + tk.numUr + ': ' + getTakhtiTitle(tk), 'Takhti ' + tk.id + ': ' + getTakhtiTitle(tk), 'Lesson ' + tk.id + ': ' + getTakhtiTitle(tk))
      : vidCategoryLabel(v.category);

    const isFileProto = (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:');
    const isOffline = (typeof navigator !== 'undefined' && navigator.onLine === false);
    const embedSrc = buildLockedEmbedSrc(v.id);

    // sandbox omits allow-popups & allow-top-navigation so ZERO clicks inside player can ever leave the app
    const viewportHtml = isOffline
      ? renderVideoOfflineCard(v)
      : (isFileProto
          ? renderVideoFileProtocolCard()
          : '<div class="nq-theater-viewport ' + (isShort ? 'is-portrait' : 'is-wide') + '">' +
              '<iframe class="nq-vid-iframe" src="' + escHtml(embedSrc) + '" ' +
                'referrerpolicy="strict-origin-when-cross-origin" ' +
                'sandbox="allow-scripts allow-same-origin allow-presentation" ' +
                'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
                'title="' + escHtml(title) + '"></iframe>' +
            '</div>');

    const queueChipsHtml = playlist.length > 1
      ? '<div class="nq-theater-queue" role="group">' +
          playlist.map(function (pv, idx) {
            const act = pv.id === v.id;
            const pdur = formatVidDuration(pv.durationSec);
            return '<button type="button" class="nq-theater-qchip' + (act ? ' is-active' : '') + '" data-action="play-lesson-short" data-vid-id="' + escHtml(pv.id) + '" data-takhti="' + escHtml(String(tid || '')) + '" aria-pressed="' + (act ? 'true' : 'false') + '">' +
              '<span class="msr" aria-hidden="true">' + (act ? 'graphic_eq' : 'play_arrow') + '</span>' +
              '<span>' + escHtml(tr('ویڈیو ' + toUrDigits(idx + 1), 'Short ' + (idx + 1), 'Short ' + (idx + 1))) + (pdur ? ' · ' + pdur : '') + '</span>' +
            '</button>';
          }).join('') +
        '</div>'
      : '';

    const navRowHtml = playlist.length > 1
      ? '<div class="nq-theater-nav">' +
          '<button type="button" class="nq-theater-nav-btn" data-action="play-lesson-short" data-vid-id="' + escHtml(prevVid ? prevVid.id : '') + '" data-takhti="' + escHtml(String(tid || '')) + '"' + (prevVid ? '' : ' disabled') + '>' +
            '<span class="msr" aria-hidden="true">' + (state.lang === 'ur' ? 'skip_next' : 'skip_previous') + '</span>' +
            '<span>' + trHtml('پچھلی ویڈیو', 'Pichhli', 'Previous') + '</span>' +
          '</button>' +
          '<span class="nq-theater-counter">' + ratioHtml(plIdx + 1, playlist.length, true) + '</span>' +
          '<button type="button" class="nq-theater-nav-btn" data-action="play-lesson-short" data-vid-id="' + escHtml(nextVid ? nextVid.id : '') + '" data-takhti="' + escHtml(String(tid || '')) + '"' + (nextVid ? '' : ' disabled') + '>' +
            '<span>' + trHtml('اگلی ویڈیو', 'Agli', 'Next') + '</span>' +
            '<span class="msr" aria-hidden="true">' + (state.lang === 'ur' ? 'skip_previous' : 'skip_next') + '</span>' +
          '</button>' +
        '</div>'
      : '';

    modal.innerHTML =
      '<div class="nq-shorts-theater ' + (isShort ? 'is-portrait' : 'is-wide') + '" role="dialog" aria-modal="true" aria-labelledby="nq-video-title">' +
        '<div class="nq-theater-head">' +
          '<div class="nq-theater-head-left">' +
            (isShort ? '<span class="nq-short-pill-inline">SHORTS</span>' : '<span class="nq-short-pill-inline is-clip">VIDEO</span>') +
            '<span id="nq-video-title" class="nq-theater-lesson ' + lc + '" ' + la + '>' + escHtml(lessonPill) + '</span>' +
          '</div>' +
          '<button type="button" class="nq-theater-close" data-action="close-modal" aria-label="' + escHtml(tr('بند کریں', 'Band Karein', 'Close')) + '">' +
            '<span class="msr" aria-hidden="true">close</span>' +
          '</button>' +
        '</div>' +
        viewportHtml +
        '<div class="nq-theater-foot">' +
          '<div class="nq-theater-meta">' +
            '<div id="nq-vid-stage-title" class="nq-theater-title ' + lc + '" ' + la + '>' + escHtml(title) + '</div>' +
            '<div class="nq-theater-subrow">' +
              '<span id="nq-vid-stage-qari" class="nq-theater-qari ' + lc + '" ' + la + '>' +
                '<span class="msr" aria-hidden="true">person</span>' +
                '<span>' + escHtml(qari) + '</span>' +
              '</span>' +
              (dur ? '<span class="nq-theater-dur">' + escHtml(dur) + '</span>' : '') +
            '</div>' +
          '</div>' +
          queueChipsHtml +
          navRowHtml +
        '</div>' +
      '</div>';

    modal.hidden = false;
    activateModalA11y(modal);
    if (!alreadyInTheater) {
      NqHistory.push(fromGallery ? 'overlay:video-theater' : 'overlay:video');
    }
  }

  function mountVideoInStage(videoId, targetStage, opts) {
    if (!isValidYtId(videoId)) return;
    const v = getVideoById(videoId);
    if (!v) return;
    const o = opts || {};

    stopVideo(false);
    stopAudio(true);
    cleanupVoiceMirror(false);

    const stage = targetStage || document.getElementById('nq-vid-active-stage');
    if (!stage) {
      openShortTheater(v.id, o.takhtiId || 0, o.playlist);
      return;
    }

    activeVideoState.playingId = v.id;
    activeVideoState.playingVideo = v;
    activeVideoState.inlineHistoryPushed = true;
    NqHistory.push('overlay:video-inline');
    stage.hidden = false;

    document.querySelectorAll('[data-vid-id="' + v.id + '"], [data-vid-card="' + v.id + '"]').forEach(function (el) {
      el.classList.add('is-playing');
    });

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      stage.innerHTML = renderVideoOfflineCard(v);
      try { stage.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
      return;
    }

    if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
      stage.innerHTML = renderVideoFileProtocolCard();
      try { stage.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
      return;
    }

    const lc = langCls();
    const la = langAttrs();
    const title = vidTitle(v);
    const qari = vidQari(v);
    const dur = formatVidDuration(v.durationSec);
    const isShort = !!v.isShort;
    const embedSrc = buildLockedEmbedSrc(v.id);

    stage.innerHTML =
      '<div class="nq-vid-player-box' + (isShort ? ' is-short-player' : ' is-wide-player') + '">' +
        '<div class="nq-vid-aspect ' + (isShort ? 'nq-vid-aspect-short' : 'nq-vid-aspect-wide') + '">' +
          '<iframe class="nq-vid-iframe" src="' + escHtml(embedSrc) + '" ' +
            'referrerpolicy="strict-origin-when-cross-origin" ' +
            'sandbox="allow-scripts allow-same-origin allow-presentation" ' +
            'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
            'title="' + escHtml(title) + '"></iframe>' +
        '</div>' +
        '<div class="nq-vid-stage-bar">' +
          '<div class="nq-vid-stage-info">' +
            '<div class="nq-vid-stage-badges">' +
              (isShort ? '<span class="nq-short-pill-inline">SHORTS</span>' : '') +
              (dur ? '<span class="nq-page-pill">' + escHtml(dur) + '</span>' : '') +
            '</div>' +
            '<div id="nq-vid-stage-title" class="' + lc + '" ' + la + ' style="font-weight:600;font-size:14.5px">' + escHtml(title) + '</div>' +
            '<div id="nq-vid-stage-qari" class="' + lc + '" ' + la + ' style="font-size:12.5px;color:var(--muted)">' + escHtml(qari) + '</div>' +
          '</div>' +
          '<div class="nq-vid-stage-actions">' +
            '<button type="button" class="nq-tool-btn" data-action="stop-video-stage">' +
              '<span class="msr" aria-hidden="true">close</span>' +
              '<span>' + trHtml('بند کریں', 'Band', 'Close') + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    try { stage.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
  }

  function getFilteredGalleryVideos() {
    const allVids = getAllValidVideos();
    const cat = activeVideoState.category || 'all';
    const selTk = Number(activeVideoState.selectedTakhti) || 0;
    const q = normalizeSearch(activeVideoState.query || '');
    return allVids.filter(function (v) {
      if (cat === 'shorts' && !v.isShort) return false;
      if (cat !== 'all' && cat !== 'shorts' && v.category !== cat) return false;
      if (selTk > 0 && (!Array.isArray(v.takhtis) || v.takhtis.indexOf(selTk) === -1)) return false;
      if (q) {
        const hay = normalizeSearch(
          (v.titleUr || '') + ' ' + (v.titleRo || '') + ' ' + (v.titleEn || '') + ' ' +
          (v.qariUr || '') + ' ' + (v.qariRo || '') + ' ' + (v.qariEn || '') + ' ' +
          (v.channel || '') + ' ' + (Array.isArray(v.takhtis) ? v.takhtis.join(' ') : '')
        );
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderVideoGridCardsHtml() {
    const filtered = getFilteredGalleryVideos();
    return filtered.length
      ? filtered.map(function (v) { return renderVideoFacadeCard(v); }).join('')
      : '<div class="nq-card" style="grid-column:1/-1;text-align:center">' + trHtml('کوئی ویڈیو نہیں ملی', 'Koi video nahi mili', 'No matching videos found') + '</div>';
  }

  function renderVideoGallery(containerEl, opts) {
    if (!containerEl) return;
    const o = opts || {};
    if (o.category) activeVideoState.category = o.category;
    if (o.takhtiId !== undefined) activeVideoState.selectedTakhti = Number(o.takhtiId) || 0;
    if (o.query !== undefined) activeVideoState.query = String(o.query || '');

    const cat = activeVideoState.category || 'all';
    const selTk = Number(activeVideoState.selectedTakhti) || 0;
    const lc = langCls();
    const la = langAttrs();

    const cats = [
      ['all', 'تمام', 'Tamam', 'All'],
      ['shorts', 'مختصر شارٹس', 'Quick Shorts', 'Quick Shorts'],
      ['haram', 'قراءِ حرم', 'Haram Qaris', 'Haram Qaris'],
      ['makharij', 'مخارج و تجوید', 'Makharij', 'Makharij'],
      ['takhti', 'تختی اسباق', 'Takhti Asbaq', 'Lessons']
    ];

    const currTakhtis = getCurriculum().takhtis || [];
    const tkOptions = '<option value="0">' + escHtml(tr('تمام تختیاں', 'Tamam Takhtiyan', 'All Lessons')) + '</option>' +
      currTakhtis.map(function (tk) {
        const lbl = tk.isAppendix
          ? tr('ضمیمہ: ' + getTakhtiTitle(tk), 'Zamimah: ' + getTakhtiTitle(tk), 'Bonus: ' + getTakhtiTitle(tk))
          : tr('تختی ' + tk.numUr + ': ' + getTakhtiTitle(tk), 'Takhti ' + tk.id + ': ' + getTakhtiTitle(tk), 'Lesson ' + tk.id + ': ' + getTakhtiTitle(tk));
        return '<option value="' + tk.id + '"' + (selTk === tk.id ? ' selected' : '') + '>' + escHtml(lbl) + '</option>';
      }).join('');

    containerEl.innerHTML =
      '<div class="nq-vid-gallery" data-vid-gallery="1">' +
        '<div id="nq-vid-active-stage" hidden></div>' +
        '<div class="nq-vid-filters" style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px">' +
          '<div class="nq-lab-tabs" style="margin-bottom:0;padding-bottom:2px" role="group">' +
            cats.map(function (c) {
              return '<button type="button" class="nq-tool-btn' + (cat === c[0] ? ' is-active' : '') + '" data-action="vid-filter-cat" data-cat="' + c[0] + '">' +
                trHtml(c[1], c[2], c[3]) + '</button>';
            }).join('') +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
            '<select id="nq-vid-takhti-select" class="nq-input ' + lc + '" ' + la + ' style="flex:1;min-width:170px" aria-label="' + escHtml(tr('تختی کے لحاظ سے فلٹر', 'Takhti ke mutabiq filter', 'Filter by lesson')) + '">' +
              tkOptions +
            '</select>' +
            '<input type="search" id="nq-vid-search-input" class="nq-input ' + lc + '" ' + la + ' style="flex:1;min-width:170px" value="' + escHtml(activeVideoState.query || '') + '" placeholder="' + escHtml(tr('قاری یا سبق تلاش کریں...', 'Qari ya sabaq talash karein...', 'Search Qari or lesson...')) + '">' +
          '</div>' +
        '</div>' +
        '<div id="nq-vid-grid" class="nq-vid-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,265px),1fr));gap:12px">' +
          renderVideoGridCardsHtml() +
        '</div>' +
      '</div>';

    const sel = containerEl.querySelector('#nq-vid-takhti-select');
    if (sel) {
      sel.addEventListener('change', function () {
        activeVideoState.selectedTakhti = parseInt(sel.value, 10) || 0;
        if (activeVideoState.selectedTakhti > 0) activeVideoState.category = 'all';
        renderVideoGallery(containerEl, {});
      });
    }
    const inp = containerEl.querySelector('#nq-vid-search-input');
    if (inp) {
      inp.addEventListener('input', function () {
        activeVideoState.query = inp.value || '';
        if (vidSearchDebounceTimer) clearTimeout(vidSearchDebounceTimer);
        vidSearchDebounceTimer = setTimeout(function () {
          const grid = containerEl.querySelector('#nq-vid-grid');
          if (grid) grid.innerHTML = renderVideoGridCardsHtml();
        }, 100);
      });
    }
  }

  function openVideoModal(opts, navOpts) {
    const o = opts || {};
    const skipHist = !!(navOpts && navOpts.skipHistory);
    captureModalReturnFocus();
    closeAllModals(true, { skipHistoryPop: skipHist, keepFocusOrigin: true });
    runtime.activeModal = 'video';

    const modal = document.getElementById('nq-video-modal');
    if (!modal) return;

    const takhtiId = o.takhtiId ? Number(o.takhtiId) : 0;
    const isGallery = o.mode === 'gallery' || !takhtiId;
    activeVideoState.mode = isGallery ? 'gallery' : 'takhti';
    activeVideoState.takhtiId = takhtiId || null;
    if (isGallery) {
      activeVideoState.category = o.category || 'all';
      activeVideoState.selectedTakhti = o.selectedTakhti !== undefined ? (Number(o.selectedTakhti) || 0) : (takhtiId || 0);
      activeVideoState.query = o.query !== undefined ? String(o.query || '') : '';
    }

    const tk = takhtiId ? getTakhti(takhtiId) : null;
    const modalHeading = isGallery
      ? trHtml('مختصر سبق شارٹس اور قراءِ حرم', 'Lesson Shorts aur Haram Qaris', 'Lesson Shorts & Haram Qaris')
      : trHtml(
          'سبق شارٹس : تختی ' + (tk ? tk.numUr : toUrDigits(takhtiId)),
          'Sabaq Shorts : Takhti ' + takhtiId,
          'Lesson Shorts : Lesson ' + takhtiId
        );

    modal.innerHTML =
      '<div class="nq-sheet" style="max-width:860px;margin:0 auto">' +
        '<div class="nq-sheet-handle" aria-hidden="true"></div>' +
        '<div class="nq-modal-head">' +
          '<h3 id="nq-video-title">' + modalHeading + '</h3>' +
          '<button type="button" class="nq-icon-btn" data-action="close-modal" aria-label="' + escHtml(tr('بند کریں', 'Band Karein', 'Close')) + '">' +
            '<span class="msr" aria-hidden="true">close</span></button>' +
        '</div>' +
        '<div class="nq-modal-body" id="nq-video-modal-body"></div>' +
      '</div>';

    const body = document.getElementById('nq-video-modal-body');
    if (body) {
      if (isGallery) {
        renderVideoGallery(body, { category: activeVideoState.category, takhtiId: activeVideoState.selectedTakhti });
      } else {
        const tkVids = getVideosForTakhti(takhtiId);
        const bonusHaram = getAllValidVideos().filter(function (v) { return v.category === 'haram'; }).slice(0, 2);
        const lc = langCls();
        const la = langAttrs();
        body.innerHTML =
          '<div id="nq-vid-active-stage" hidden></div>' +
          (tk ? '<p class="' + lc + '" ' + la + ' style="margin:0 0 12px;color:var(--muted);font-size:14px">' + escHtml(getTakhtiTitle(tk)) + '</p>' : '') +
          '<div class="nq-vid-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:12px">' +
            (tkVids.length
              ? tkVids.map(function (v) { return renderVideoFacadeCard(v); }).join('')
              : bonusHaram.map(function (v) { return renderVideoFacadeCard(v); }).join('')) +
          '</div>' +
          '<div style="margin-top:16px;text-align:center">' +
            '<button type="button" class="nq-btn" data-action="open-videos-gallery">' +
              '<span class="msr" aria-hidden="true">video_library</span>' +
              '<span>' + trHtml('تمام قراءِ حرم اور مشق ویڈیوز دیکھیں', 'Tamam Haram Qari Mashq Videos Dekhein', 'Browse All Haram & Qari Videos') + '</span>' +
            '</button>' +
          '</div>';
      }
    }

    modal.hidden = false;
    activateModalA11y(modal);
    if (!skipHist) {
      NqHistory.push('overlay:video');
    }
    if (o.videoId && isValidYtId(o.videoId)) {
      mountVideoInStage(o.videoId, document.getElementById('nq-vid-active-stage'));
    }
  }

  function relocalizeVideoModal() {
    if (runtime.activeModal !== 'video') return;
    if (!activeVideoState.playingId) {
      openVideoModal({
        mode: activeVideoState.mode,
        takhtiId: activeVideoState.takhtiId,
        category: activeVideoState.category,
        selectedTakhti: activeVideoState.selectedTakhti,
        query: activeVideoState.query
      }, { skipHistory: true });
      return;
    }
    const titleEl = document.getElementById('nq-video-title');
    if (titleEl) {
      const tk = activeVideoState.takhtiId ? getTakhti(activeVideoState.takhtiId) : null;
      if (activeVideoState.mode === 'theater') {
        titleEl.textContent = tk
          ? tr('تختی ' + tk.numUr + ': ' + getTakhtiTitle(tk), 'Takhti ' + tk.id + ': ' + getTakhtiTitle(tk), 'Lesson ' + tk.id + ': ' + getTakhtiTitle(tk))
          : vidCategoryLabel(activeVideoState.playingVideo ? activeVideoState.playingVideo.category : 'all');
      } else {
        titleEl.innerHTML = activeVideoState.mode === 'gallery'
          ? trHtml('مختصر سبق شارٹس اور قراءِ حرم', 'Lesson Shorts aur Haram Qaris', 'Lesson Shorts & Haram Qaris')
          : trHtml(
              'سبق شارٹس : تختی ' + (tk ? tk.numUr : toUrDigits(activeVideoState.takhtiId)),
              'Sabaq Shorts : Takhti ' + activeVideoState.takhtiId,
              'Lesson Shorts : Lesson ' + activeVideoState.takhtiId
            );
      }
    }
    if (activeVideoState.playingVideo) {
      const stTitle = document.getElementById('nq-vid-stage-title');
      const stQari = document.getElementById('nq-vid-stage-qari');
      if (stTitle) stTitle.textContent = vidTitle(activeVideoState.playingVideo);
      if (stQari) {
        const span = stQari.querySelector('span:last-child');
        if (span && stQari.classList.contains('nq-theater-qari')) span.textContent = vidQari(activeVideoState.playingVideo);
        else stQari.textContent = vidQari(activeVideoState.playingVideo);
      }
    }
  }

  // --------------------------------------------------------------------------
  // 13. Global 4-Script Search Modal (Arabic, Urdu, Roman Urdu, English, Pages)
  // --------------------------------------------------------------------------
  const ROMAN_KEYWORDS = {
    mufradat: { takhtis: [1], ur: 'مفردات', ro: 'Mufradat', en: 'Single Letters' },
    alphabet: { takhtis: [1], ur: 'حروفِ تہجی', ro: 'Huroof-e-Tahajji', en: 'Arabic Alphabet' },
    murakkabat: { takhtis: [2], ur: 'مرکبات', ro: 'Murakkabat', en: 'Compound Letters' },
    harakat: { takhtis: [3], ur: 'حرکات', ro: 'Harakat', en: 'Short Vowels' },
    zabar: { takhtis: [3], ur: 'زبر', ro: 'Zabar', en: 'Fathah / Zabar' },
    fatha: { takhtis: [3], ur: 'فتحہ (زبر)', ro: 'Fatha (Zabar)', en: 'Fathah' },
    fathah: { takhtis: [3], ur: 'فتحہ (زبر)', ro: 'Fathah (Zabar)', en: 'Fathah' },
    zair: { takhtis: [3], ur: 'زیر', ro: 'Zer', en: 'Kasrah / Zer' },
    zer: { takhtis: [3], ur: 'زیر', ro: 'Zer', en: 'Kasrah / Zer' },
    kasra: { takhtis: [3], ur: 'کسرہ (زیر)', ro: 'Kasra (Zer)', en: 'Kasrah' },
    kasrah: { takhtis: [3], ur: 'کسرہ (زیر)', ro: 'Kasrah (Zer)', en: 'Kasrah' },
    pesh: { takhtis: [3], ur: 'پیش', ro: 'Pesh', en: 'Zammah / Pesh' },
    zamma: { takhtis: [3], ur: 'ضمہ (پیش)', ro: 'Zamma (Pesh)', en: 'Zammah' },
    zammah: { takhtis: [3], ur: 'ضمہ (پیش)', ro: 'Zamma (Pesh)', en: 'Zammah' },
    damma: { takhtis: [3], ur: 'ضمہ (پیش)', ro: 'Zamma (Pesh)', en: 'Zammah' },
    dammah: { takhtis: [3], ur: 'ضمہ (پیش)', ro: 'Zamma (Pesh)', en: 'Zammah' },
    maddah: { takhtis: [4], ur: 'حروفِ مدّہ', ro: 'Huroof-e-Maddah', en: 'Maddah Letters' },
    khari: { takhtis: [4], ur: 'کھڑی حرکات', ro: 'Khari Harakat', en: 'Standing Vowels' },
    leen: { takhtis: [5], ur: 'حروفِ لین', ro: 'Huroof-e-Leen', en: 'Soft Diphthongs' },
    tanween: { takhtis: [7, 8], ur: 'تنوین', ro: 'Tanween', en: 'Tanween' },
    noon: { takhtis: [8, 9, 10, 23, 24], ur: 'نون ساکن', ro: 'Noon Sakin', en: 'Noon Sakinah' },
    izhar: { takhtis: [9, 22], ur: 'اظہار', ro: 'Izhar', en: 'Izhar (Clear)' },
    ikhfa: { takhtis: [10, 22], ur: 'اخفاء', ro: 'Ikhfa', en: 'Ikhfa (Hidden)' },
    jazm: { takhtis: [11, 12], ur: 'جزم و سکون', ro: 'Jazm o Sukoon', en: 'Jazm & Sukoon' },
    sukoon: { takhtis: [11, 12], ur: 'سکون', ro: 'Sukoon', en: 'Sukoon' },
    qalqalah: { takhtis: [11], ur: 'قلقلہ', ro: 'Qalqalah', en: 'Qalqalah' },
    hamza: { takhtis: [12], ur: 'ہمزہ ساکنہ', ro: 'Hamzah Sakinah', en: 'Hamzah Sakinah' },
    tashdeed: { takhtis: [13, 18, 20], ur: 'تشدید', ro: 'Tashdeed', en: 'Tashdeed / Shaddah' },
    shaddah: { takhtis: [13, 18, 20], ur: 'تشدید', ro: 'Shaddah / Tashdeed', en: 'Shaddah' },
    ghunnah: { takhtis: [13, 22, 24], ur: 'غنہ', ro: 'Ghunnah', en: 'Ghunnah' },
    ra: { takhtis: [14], ur: 'را کے قاعدے', ro: 'Raa ke Qaide', en: 'Rules of Raa' },
    raa: { takhtis: [14], ur: 'را کے قاعدے', ro: 'Raa ke Qaide', en: 'Rules of Raa' },
    qamari: { takhtis: [15], ur: 'حروفِ قمری', ro: 'Huroof-e-Qamari', en: 'Moon Letters' },
    shamsi: { takhtis: [15], ur: 'حروفِ شمسی', ro: 'Huroof-e-Shamsi', en: 'Sun Letters' },
    allah: { takhtis: [16], ur: 'لفظ اللّٰہ', ro: 'Lafz-e-Allah', en: 'Name of Allah' },
    waqf: { takhtis: [17, 26], ur: 'وقف و علامات', ro: 'Waqf o Alamat', en: 'Stopping Rules & Signs' },
    madd: { takhtis: [4, 19, 20], ur: 'مد کا بیان', ro: 'Madd ka Bayan', en: 'Rules of Madd' },
    muqattaat: { takhtis: [21], ur: 'حروفِ مقطعات', ro: 'Huroof-e-Muqattaat', en: 'Disjointed Letters' },
    meem: { takhtis: [22], ur: 'میم ساکن', ro: 'Meem Sakinah', en: 'Meem Sakinah' },
    iqlab: { takhtis: [23], ur: 'اقلاب', ro: 'Iqlab', en: 'Iqlab' },
    idgham: { takhtis: [24], ur: 'ادغامِ یرملون', ro: 'Idgham-e-Yarmaloon', en: 'Idgham Yarmaloon' },
    yarmaloon: { takhtis: [24], ur: 'یرملون', ro: 'Yarmaloon', en: 'Yarmaloon' },
    rasm: { takhtis: [25], ur: 'رسم الخط', ro: 'Rasm-ul-Khat', en: 'Quranic Orthography' },
    ijra: { takhtis: [27], ur: 'اجرائے قواعد', ro: 'Ijra-e-Qawaid', en: 'Applied Practice' },
    kalima: { takhtis: [28], ur: 'کلماتِ اسلام', ro: 'Kalimaat-e-Islam', en: 'Six Kalimas' },
    kalma: { takhtis: [28], ur: 'کلماتِ اسلام', ro: 'Kalimaat-e-Islam', en: 'Six Kalimas' },
    kalmah: { takhtis: [28], ur: 'کلماتِ اسلام', ro: 'Kalimaat-e-Islam', en: 'Six Kalimas' },
    kalimaat: { takhtis: [28], ur: 'کلماتِ اسلام', ro: 'Kalimaat-e-Islam', en: 'Six Kalimas' },
    iman: { takhtis: [28], ur: 'ایمان مجمل و مفصل', ro: 'Iman Mujmal o Mufassal', en: 'Articles of Faith' },
    azan: { takhtis: [29], ur: 'اذان و اقامت', ro: 'Azan o Iqamat', en: 'Azan & Iqamat' },
    adhan: { takhtis: [29], ur: 'اذان و اقامت', ro: 'Azan o Iqamat', en: 'Adhan & Iqamat' },
    iqamat: { takhtis: [29], ur: 'اقامت', ro: 'Iqamat', en: 'Iqamat' },
    makharij: { lab: 'makharij', ur: 'مخارجِ حروف', ro: 'Makharij-e-Huroof', en: 'Articulation Points' },
    hidayat: { lab: 'handbook', ur: 'ہدایاتِ معلم', ro: 'Hidayat-e-Muallim', en: 'Teacher Handbook' },
    videos: { action: 'videos', ur: 'قراءِ حرم مشق ویڈیوز', ro: 'Haram Qari Mashq Videos', en: 'Haram & Qari Videos' },
    video: { action: 'videos', ur: 'قراءِ حرم مشق ویڈیوز', ro: 'Haram Qari Mashq Videos', en: 'Haram & Qari Videos' },
    haram: { action: 'videos', ur: 'قراءِ حرم مشق ویڈیوز', ro: 'Haram Qari Mashq Videos', en: 'Haram & Qari Videos' }
  };

  function normalizeSearch(str) {
    if (!str) return '';
    return toAsciiDigits(str)
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ىئيے]/g, 'ی')
      .replace(/[کك]/g, 'ك')
      .replace(/[ةۀہھ]/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim();
  }

  let staticSearchIndex = null;
  function getStaticSearchIndex() {
    if (staticSearchIndex) return staticSearchIndex;
    const curr = getCurriculum();
    const pages = getPagesData().pages || [];
    staticSearchIndex = {
      takhtis: (curr.takhtis || []).map(function (tk) {
        const ch = getChapterGuide(tk.id);
        const sumText = ch && ch.quickSummary
          ? ((ch.quickSummary.ur || '') + ' ' + (ch.quickSummary.ro || '') + ' ' + (ch.quickSummary.en || ''))
          : '';
        return {
          tk: tk,
          hay: normalizeSearch(
            tk.titleUr + ' ' + (tk.titleRo || '') + ' ' + tk.titleEn + ' ' +
            tk.goalUr + ' ' + (tk.goalRo || '') + ' ' + tk.goalEn + ' ' +
            sumText + ' تختی ' + tk.id
          )
        };
      }),
      letters: (curr.letters || []).map(function (ltr) {
        return {
          ltr: ltr,
          hay: normalizeSearch(
            ltr.ar + ' ' + ltr.nameUr + ' ' + (ltr.nameRo || '') + ' ' + ltr.nameAr + ' ' + ltr.tr + ' ' +
            ltr.makhrajUr + ' ' + (ltr.makhrajRo || '') + ' ' + ltr.makhrajEn
          )
        };
      }),
      pages: pages.filter(function (p) { return !!p.headingUr; }).map(function (p) {
        return {
          p: p,
          hayUr: normalizeSearch(p.headingUr)
        };
      })
    };
    return staticSearchIndex;
  }

  let drillSearchIndex = null;
  function getDrillSearchIndex() {
    if (drillSearchIndex) return drillSearchIndex;
    const out = [];
    const seen = new Set();
    const curr = getCurriculum();

    function pushItem(ar, tid) {
      if (!ar || typeof ar !== 'string') return;
      const clean = normAudioKey(ar);
      const norm = normalizeSearch(clean);
      if (!norm || norm.length < 2) return;
      const key = tid + ':' + norm;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ ar: clean, norm: norm, takhtiId: tid });
    }

    (curr.takhtis || []).forEach(function (tk) {
      (tk.blocks || []).forEach(function (b) {
        if (!b) return;
        if (b.type === 'drill_grid' || b.type === 'murakkabat_group' || b.type === 'mufradat_grid') {
          (b.rows || []).forEach(function (row) {
            (row || []).forEach(function (cell) {
              if (!cell || cell.empty || cell.ornament || cell.dotBox) return;
              pushItem(typeof cell === 'string' ? cell : cell.ar, tk.id);
            });
          });
        } else if (b.type === 'comparison_table') {
          (b.rows || []).forEach(function (row) {
            (row || []).forEach(function (cell) {
              if (!cell) return;
              pushItem(cell.tanween, tk.id);
              pushItem(cell.nunSakin, tk.id);
            });
          });
        } else if (b.type === 'labeled_drills') {
          (b.groups || []).forEach(function (g) {
            (g.rows || []).forEach(function (row) {
              (row || []).forEach(function (ph) {
                pushItem(typeof ph === 'string' ? ph : (ph && ph.ar), tk.id);
              });
            });
          });
        } else if (b.type === 'drill_rows') {
          (b.completeVerses || []).forEach(function (v) { pushItem(v, tk.id); });
          (b.rows || []).forEach(function (r) {
            (r.items || []).forEach(function (it) {
              pushItem(typeof it === 'string' ? it : (it && it.ar), tk.id);
            });
          });
        } else if (b.type === 'kalima') {
          (b.rows || []).forEach(function (r) { pushItem(r && r.arabic, tk.id); });
        } else if (b.type === 'azan') {
          (b.phrases || []).forEach(function (p) { pushItem(p && p.arabic, tk.id); });
        }
      });
    });

    drillSearchIndex = out;
    return out;
  }

  function runGlobalSearch(rawQuery) {
    const q = normalizeSearch(rawQuery);
    const curr = getCurriculum();
    const pages = getPagesData().pages || [];
    const totalTakhtis = getTotalTakhtis();
    const results = [];
    const seenIds = new Set();

    function pushResult(key, obj) {
      if (seenIds.has(key)) return;
      seenIds.add(key);
      results.push(obj);
    }

    if (!q) {
      (curr.takhtis || []).slice(0, 6).forEach(function (tk) {
        pushResult('tk:' + tk.id, {
          kind: 'takhti',
          id: tk.id,
          badge: tr('تختی ' + tk.numUr, 'Takhti ' + tk.id, 'Lesson ' + tk.id),
          title: getTakhtiTitle(tk),
          sub: formatPageBadge(tk.pages)
        });
      });
      return results;
    }

    // Direct Takhti jump: "takhti 14", "lesson 4", "sabaq 7", "تختی 12"
    const tkMatch = q.match(/^(?:تختی|تختي|takhti|lesson|sabaq|chapter|ch|t)\s*(?:نمبر|number|no\.?)?\s*(\d{1,2})$/);
    if (tkMatch) {
      const tn = parseInt(tkMatch[1], 10);
      if (tn >= 1 && tn <= totalTakhtis) {
        const tk = getTakhti(tn);
        if (tk) {
          pushResult('tk:' + tk.id, {
            kind: 'takhti',
            id: tk.id,
            badge: tk.isAppendix ? tr('ضمیمہ', 'Zamimah', 'Bonus') : tr('تختی ' + tk.numUr, 'Takhti ' + tk.id, 'Lesson ' + tk.id),
            title: getTakhtiTitle(tk),
            sub: formatPageBadge(tk.pages)
          });
        }
      }
    }

    // Direct Book Page jump: "page 41", "safha 49", "صفحہ 49", "41"
    const pgMatch = q.match(/^(?:صفحه|صفحہ|ص|safha|safhah|page|pg|p)?\s*(\d{1,2})$/);
    if (pgMatch) {
      const pn = parseInt(pgMatch[1], 10);
      if (pn >= 1 && pn <= 56) {
        const po = getPageObj(pn);
        pushResult('pg:' + pn, {
          kind: 'page',
          id: pn,
          badge: tr('صفحہ ' + toUrDigits(pn), 'Safha ' + pn, 'Page ' + pn),
          title: (po && po.headingUr) ? tx(po.headingUr) : tr('اصل کتاب کا صفحہ ' + toUrDigits(pn), 'Asl Kitab ka Safha ' + pn, 'Hardoi Book Page ' + pn),
          sub: tr('اصل کتاب کھولیں', 'Asl Kitab Kholein', 'Jump to Original Book')
        });
      }
    }

    // Prefix-matched Roman/English keywords (zero false-positive substrings!)
    const qWords = q.split(/\s+/).filter(Boolean);
    Object.keys(ROMAN_KEYWORDS).forEach(function (kw) {
      const matched = qWords.some(function (w) {
        if (kw.length <= 2) return w === kw;
        return w.length >= 2 && kw.startsWith(w);
      });
      if (!matched) return;
      const cfg = ROMAN_KEYWORDS[kw];
      const cfgLbl = tr(cfg.ur, cfg.ro, cfg.en);
      if (cfg.action === 'videos') {
        pushResult('act:videos', {
          kind: 'videos',
          id: 'all',
          badge: tr('ویڈیوز', 'Videos', 'Videos'),
          title: tr('قراءِ حرم اور مشق ویڈیوز', 'Haram Qari Mashq Videos', 'Haram & Qari Mashq Videos'),
          sub: cfgLbl
        });
      }
      if (cfg.lab) {
        pushResult('lab:' + cfg.lab, {
          kind: 'lab',
          id: cfg.lab,
          badge: tr('مخارج و تجوید', 'Lab', 'Lab'),
          title: cfg.lab === 'handbook'
            ? tr('ہدایاتِ معلم (ہردوئی ایڈیشن)', 'Hidayat-e-Muallim (Hardoi)', 'Hardoi Teacher Handbook')
            : tr('مخارجِ حروف کا نقشہ', 'Makharij-e-Huroof ka Naqsha', 'Makharij Vocal Map'),
          sub: cfgLbl
        });
      }
      (cfg.takhtis || []).forEach(function (tid) {
        const tk = getTakhti(tid);
        if (tk) {
          pushResult('tk:' + tk.id, {
            kind: 'takhti',
            id: tk.id,
            badge: tk.isAppendix ? tr('ضمیمہ', 'Zamimah', 'Bonus') : tr('تختی ' + tk.numUr, 'Takhti ' + tk.id, 'Lesson ' + tk.id),
            title: getTakhtiTitle(tk),
            sub: formatPageBadge(tk.pages)
          });
        }
      });
    });

    const sIdx = getStaticSearchIndex();

    // Search all 29 Takhtis in Urdu, Roman Urdu, English & Quick Summaries (pre-normalized)
    sIdx.takhtis.forEach(function (entry) {
      if (entry.hay.indexOf(q) !== -1) {
        const tk = entry.tk;
        pushResult('tk:' + tk.id, {
          kind: 'takhti',
          id: tk.id,
          badge: tk.isAppendix ? tr('ضمیمہ', 'Zamimah', 'Bonus') : tr('تختی ' + tk.numUr, 'Takhti ' + tk.id, 'Lesson ' + tk.id),
          title: getTakhtiTitle(tk),
          sub: getTakhtiGoal(tk)
        });
      }
    });

    // Search all 29 Letters (pre-normalized)
    sIdx.letters.forEach(function (entry) {
      if (entry.hay.indexOf(q) !== -1) {
        const ltr = entry.ltr;
        pushResult('ltr:' + ltr.ar, {
          kind: 'letter',
          ar: ltr.ar,
          badge: tr('حرف', 'Harf', 'Letter'),
          title: ltr.ar + ' : ' + tr(ltr.nameUr, ltr.nameRo || ltr.tr, ltr.tr),
          sub: tr(ltr.makhrajUr, ltr.makhrajRo, ltr.makhrajEn)
        });
      }
    });

    // Search Arabic drills/words across all 29 Takhtis when query contains Arabic characters
    if (/[\u0600-\u06FF]/.test(q) && q.length >= 2) {
      const idx = getDrillSearchIndex();
      let drillHits = 0;
      for (let i = 0; i < idx.length && drillHits < 8; i++) {
        if (idx[i].norm.indexOf(q) !== -1) {
          const tk = getTakhti(idx[i].takhtiId);
          pushResult('drill:' + idx[i].takhtiId + ':' + idx[i].norm, {
            kind: 'drill',
            id: idx[i].takhtiId,
            ar: idx[i].ar,
            badge: tk ? tr('تختی ' + tk.numUr, 'Takhti ' + tk.id, 'Lesson ' + tk.id) : tr('مشق', 'Mashq', 'Drill'),
            title: idx[i].ar,
            sub: tk ? getTakhtiTitle(tk) : '',
            isArabicTitle: true
          });
          drillHits++;
        }
      }
    }

    // Search Waqf signs
    (curr.waqfSigns || []).forEach(function (w) {
      const expLocal = tx(w.explanationUr || '');
      const hay = normalizeSearch((w.symbol || '') + ' ' + (w.explanationUr || '') + ' ' + expLocal);
      if (hay.indexOf(q) !== -1) {
        pushResult('waqf:' + w.symbol, {
          kind: 'takhti',
          id: 26,
          badge: tr('علامتِ وقف', 'Alamat-e-Waqf', 'Waqf Sign'),
          title: (w.symbol || '') + ' : ' + expLocal.slice(0, 64),
          sub: tr('تختی ۲۶ (صفحہ ۴۹)', 'Takhti 26 (Safha 49)', 'Lesson 26 (p. 49)')
        });
      }
    });

    // Search Rasm-ul-Khat
    (curr.rasmulKhat || []).forEach(function (rk) {
      const refLocal = tx(rk.referenceUr || '');
      const hay = normalizeSearch((rk.written || '') + ' ' + (rk.pronounced || '') + ' ' + (rk.referenceUr || '') + ' ' + refLocal);
      if (hay.indexOf(q) !== -1) {
        pushResult('rk:' + rk.written, {
          kind: 'takhti',
          id: 25,
          badge: tr('رسم الخط', 'Rasm-ul-Khat', 'Rasm-ul-Khat'),
          title: (rk.written || '') + (state.lang === 'ur' ? ' ← ' : ' → ') + (rk.pronounced || ''),
          sub: refLocal || tr('تختی ۲۵', 'Takhti 25', 'Lesson 25')
        });
      }
    });

    // Search Book page headings (Urdu + translated Roman/English)
    pages.forEach(function (p) {
      if (!p.headingUr) return;
      const headLocal = tx(p.headingUr);
      const hay = normalizeSearch(p.headingUr + ' ' + headLocal);
      if (hay.indexOf(q) !== -1) {
        pushResult('pg:' + p.page, {
          kind: 'page',
          id: p.page,
          badge: tr('صفحہ ' + toUrDigits(p.page), 'Safha ' + p.page, 'Page ' + p.page),
          title: headLocal,
          sub: tr('اصل کتاب', 'Asl Kitab', 'Original Book')
        });
      }
    });

    return results.slice(0, 28);
  }

  function renderSearchResults(query) {
    const listEl = document.getElementById('nq-search-results');
    if (!listEl) return;
    const hits = runGlobalSearch(query);
    if (!hits.length) {
      listEl.innerHTML = '<div class="nq-card" style="text-align:center">' + trHtml('کوئی نتیجہ نہیں ملا', 'Koi nateeja nahi mila', 'No results found') + '</div>';
      return;
    }
    const lc = langCls();
    const la = langAttrs();
    listEl.innerHTML = hits.map(function (h) {
      const titleCls = h.isArabicTitle ? 'ar' : lc;
      const titleAttr = h.isArabicTitle ? 'lang="ar" dir="rtl" style="font-size:24px;line-height:1.4"' : la;
      return '<button type="button" class="nq-search-item" data-sr-kind="' + escHtml(h.kind) + '" data-sr-id="' + escHtml(h.id !== undefined ? h.id : '') + '" data-sr-ar="' + escHtml(h.ar || '') + '">' +
        '<div style="display:flex;flex-direction:column;gap:2px;min-width:0;text-align:start">' +
          '<span class="' + titleCls + '" ' + titleAttr + '>' + escHtml(h.title) + '</span>' +
          (h.sub ? '<span class="' + lc + '" ' + la + ' style="font-size:13px;color:var(--muted)">' + escHtml(h.sub) + '</span>' : '') +
        '</div>' +
        '<span class="nq-pill ' + lc + '" ' + la + '>' + escHtml(h.badge) + '</span>' +
      '</button>';
    }).join('');
  }

  function attachSearchViewportSync(modalEl) {
    detachSearchViewportSync(modalEl);
    const vv = window.visualViewport;
    if (!vv || !modalEl) return;
    searchVvSync = function () {
      if (runtime.activeModal !== 'search') return;
      if (window.innerWidth < 600 || vv.height < window.innerHeight - 80) {
        modalEl.style.top = Math.max(0, Math.round(vv.offsetTop)) + 'px';
        modalEl.style.height = Math.max(220, Math.round(vv.height)) + 'px';
        modalEl.style.bottom = 'auto';
      } else {
        modalEl.style.top = '';
        modalEl.style.height = '';
        modalEl.style.bottom = '';
      }
    };
    searchVvSync();
    vv.addEventListener('resize', searchVvSync, { passive: true });
    vv.addEventListener('scroll', searchVvSync, { passive: true });
  }

  function detachSearchViewportSync(modalEl) {
    const vv = window.visualViewport;
    if (vv && searchVvSync) {
      vv.removeEventListener('resize', searchVvSync);
      vv.removeEventListener('scroll', searchVvSync);
    }
    searchVvSync = null;
    const el = modalEl || document.getElementById('nq-search-modal');
    if (el) {
      el.style.top = '';
      el.style.height = '';
      el.style.bottom = '';
    }
  }

  function openSearchModal(initialQuery) {
    closeDrawer(true);
    closeLessonSheet(true);
    captureModalReturnFocus();
    closeAllModals(true, { keepFocusOrigin: true });
    runtime.activeModal = 'search';
    const modal = document.getElementById('nq-search-modal');
    if (!modal) return;

    const lc = langCls();
    const la = langAttrs();
    const quickChips = state.lang === 'ur'
      ? ['مد', 'قلقلہ', 'اخفاء', 'وقف', 'کلمات', 'اذان', 'صفحہ ۴۹']
      : (state.lang === 'ro'
        ? ['Madd', 'Qalqalah', 'Ikhfa', 'Waqf', 'Kalima', 'Azan', 'Safha 49']
        : ['Madd', 'Qalqalah', 'Ikhfa', 'Waqf', 'Kalima', 'Azan', 'Page 49']);
    const initVal = initialQuery || '';

    modal.innerHTML =
      '<div class="nq-sheet nq-search-sheet">' +
        '<h3 id="nq-search-title" class="sr-only">' + trHtml('تلاش (تختیاں، صفحات، حروف، قواعد)', 'Talash (Takhtiyan, Safhat, Huroof, Qawaid)', 'Search Lessons, Pages, Letters & Drills') + '</h3>' +
        '<div class="nq-search-head">' +
          '<div class="nq-search-input-wrap">' +
            '<span class="msr nq-search-input-ico" aria-hidden="true">search</span>' +
            '<input type="search" id="nq-global-search-input" class="nq-search-input ' + lc + '" ' + la + ' autocomplete="off" value="' + escHtml(initVal) + '" aria-label="' + escHtml(tr('نورانی قاعدہ تلاش کریں', 'Noorani Qaida talash karein', 'Search Noorani Qaida')) + '" placeholder="' +
              escHtml(tr('مد، قلقلہ، اخفاء، اذان، صفحہ ۴۱، یا عربی لفظ لکھیں...', 'Madd, Qalqalah, Ikhfa, Azan, safha 41, ya Arabi lafz likhein...', 'Type Madd, Qalqalah, Ikhfa, Azan, page 41, or Arabic...')) + '">' +
            '<button type="button" id="nq-search-clear-btn" class="nq-search-clear-btn"' + (initVal ? '' : ' hidden') + ' aria-label="' + escHtml(tr('صاف کریں', 'Saaf Karein', 'Clear search')) + '">' +
              '<span class="msr msr-sm" aria-hidden="true">close</span>' +
            '</button>' +
          '</div>' +
          '<button type="button" class="nq-hdr-btn" data-action="close-modal" aria-label="' + escHtml(tr('بند کریں', 'Band Karein', 'Close')) + '">' +
            '<span class="msr" aria-hidden="true">close</span></button>' +
        '</div>' +
        '<div class="nq-modal-body">' +
          '<div class="nq-search-chips">' +
            quickChips.map(function (kw) {
              return '<button type="button" class="nq-pill ' + lc + '" ' + la + ' data-action="fill-search" data-q="' + escHtml(kw) + '">' + escHtml(kw) + '</button>';
            }).join('') +
          '</div>' +
          '<div id="nq-search-results" class="nq-search-results"></div>' +
        '</div>' +
      '</div>';

    modal.hidden = false;
    activateModalA11y(modal, { skipInitialFocus: true });
    attachSearchViewportSync(modal);
    NqHistory.push('overlay:search');
    renderSearchResults(initVal);

    const inp = document.getElementById('nq-global-search-input');
    if (inp) {
      try { inp.focus({ preventScroll: true }); } catch (_) { try { inp.focus(); } catch (__) {} }
    }
    const clearBtn = document.getElementById('nq-search-clear-btn');
    if (clearBtn && inp) {
      clearBtn.addEventListener('click', function () {
        inp.value = '';
        clearBtn.hidden = true;
        renderSearchResults('');
        inp.focus();
      });
    }
    if (inp) {
      inp.addEventListener('input', function () {
        if (clearBtn) clearBtn.hidden = !inp.value;
        if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(function () {
          renderSearchResults(inp.value);
        }, 100);
      });
      setTimeout(function () { inp.focus(); }, 30);
    }
  }

  // --------------------------------------------------------------------------
  // 14. Settings Modal (3-Language, 8 Themes, In-Place Reactive Toggles, Font Sliders)
  // --------------------------------------------------------------------------
  const NQ_APP_VERSION = '3.3.3';
  const NQ_SUPPORT_EMAIL = 'jamiasupport1@gmail.com';
  const NQ_ORG_URL = 'https://www.jamiaabihurairah.com/';

  const NQ_SVG = {
    shield: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    chevDown: '<svg class="nq-contact-chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    mail: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    diag: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>',
    flag: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11.5l-1.8 4 1.8 4H5"/></svg>',
    policy: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
  };

  function buildReportContext() {
    let locationLabel = 'Home';
    if (runtime.tab === 'learn') {
      if (runtime.learnView === 'takhti') {
        const tk = getTakhti(runtime.activeTakhti);
        const tkName = tk ? (tk.en || tk.ro || tk.ur || '') : '';
        locationLabel = 'Lesson ' + runtime.activeTakhti + (tkName ? ' - ' + tkName : '') + ' (' + runtime.takhtiStep + ')';
      } else if (runtime.learnView === 'handbook') {
        locationLabel = 'Handbook Page ' + (runtime.handbookPage || 1);
      } else {
        locationLabel = 'Home (' + (state.homeView || 'path') + ')';
      }
    } else if (runtime.tab === 'book') {
      locationLabel = 'Hardoi Book Page ' + (runtime.activePage || 1) + ' (' + (state.bookMode || 'digital') + ')';
    } else if (runtime.tab === 'lab') {
      locationLabel = 'Makharij Lab (' + (runtime.labSub || 'makharij') + ')';
    } else if (runtime.tab === 'practice') {
      locationLabel = 'Practice (' + (runtime.practiceSub || 'hub') + ')';
    }

    const extraLines = [
      'Tajweed: ' + (state.tajweed ? 'on' : 'off') + ' | Phonetic: ' + (state.showPhonetic ? 'on' : 'off') + ' | Book Paper: ' + getEffectiveBookPaper(),
      'Audio: ' + (state.audioSpeed || 1) + 'x | Repeat: ' + (state.audioRepeat || 1) + ' | Pause: ' + (state.pauseForRepeat ? 'on' : 'off'),
      'Fonts: ar=' + state.arFs + 'px, ur=' + state.urFs + 'px, en=' + state.enFs + 'px',
      'Progress: ' + (Array.isArray(state.completedTakhtis) ? state.completedTakhtis.length : 0) + '/29 lessons'
    ];
    if (window.location && window.location.hash) {
      extraLines.push('Route: ' + window.location.hash);
    }

    return {
      version: NQ_APP_VERSION,
      tab: runtime.tab,
      locationLabel: locationLabel,
      extraLines: extraLines
    };
  }

  function buildSupportDebugReport() {
    const ctx = buildReportContext();
    const isApk = !!(window.AndroidBridge);
    const dpr = Math.round((window.devicePixelRatio || 1) * 100) / 100;
    const lines = [
      'App: Noorani Qaida: Hardoi Edition v' + NQ_APP_VERSION,
      'Platform: ' + (isApk ? 'Android APK' : 'Web / PWA'),
      'Screen: ' + ctx.locationLabel,
      'Language: ' + state.lang,
      'Theme: ' + state.theme
    ].concat(ctx.extraLines || []).concat([
      'Viewport: ' + window.innerWidth + 'x' + window.innerHeight + ' @ ' + dpr + 'x',
      'Time: ' + new Date().toISOString()
    ]);
    return lines.join('\n');
  }

  function buildSupportMailto() {
    const ctx = buildReportContext();
    const subj = '[Noorani Qaida v' + NQ_APP_VERSION + '] Support Request - ' + ctx.locationLabel;
    const body = 'Assalamu Alaikum,\n\n[Please describe your question or feedback here]\n\n--- Auto Diagnostics ---\n' + buildSupportDebugReport();
    return 'mailto:' + NQ_SUPPORT_EMAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
        return legacyCopyText(text);
      });
    }
    return Promise.resolve(legacyCopyText(text));
  }

  function legacyCopyText(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (_) {
      return false;
    }
  }

  function openErrorReporter() {
    const hadOverlay = !!(runtime.activeModal || runtime.drawerOpen || runtime.lessonSheetOpen);
    if (hadOverlay) NqHistory.beginHold();
    if (runtime.drawerOpen) closeDrawer(true);
    if (runtime.lessonSheetOpen) closeLessonSheet(true);
    if (runtime.activeModal) closeAllModals(true);

    const launch = function () {
      if (window.NQ_REPORTER && typeof window.NQ_REPORTER.open === 'function') {
        const res = window.NQ_REPORTER.open();
        if (hadOverlay) {
          Promise.resolve(res).then(
            function () { NqHistory.endHold(); },
            function () { NqHistory.endHold(); }
          );
        }
      } else {
        if (hadOverlay) NqHistory.endHold();
        showToast(tr('رپورٹ ٹول لوڈ نہیں ہو سکا', 'Report tool load nahi ho saka', 'Issue reporter is unavailable'));
      }
    };

    if (hadOverlay) {
      requestAnimationFrame(function () {
        requestAnimationFrame(launch);
      });
    } else {
      launch();
    }
  }

  function switchBtnHtml(id, on, action, labelId) {
    return '<button type="button" id="' + id + '" class="nq-switch' + (on ? ' is-on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-labelledby="' + escHtml(labelId) + '" data-action="' + action + '"></button>';
  }

  function syncSettingsSwitch(id, on) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('is-on', !!on);
    el.setAttribute('aria-checked', on ? 'true' : 'false');
  }

  function openSettingsModal(ev) {
    captureModalReturnFocus(ev && ev.currentTarget ? ev.currentTarget : null);
    closeAllModals(true, { keepFocusOrigin: true });
    runtime.activeModal = 'settings';
    runtime.resetConfirmPending = false;
    const modal = document.getElementById('nq-settings-modal');
    if (!modal) return;

    const lc = langCls();
    const la = langAttrs();

    modal.innerHTML =
      '<div class="nq-sheet">' +
        '<div class="nq-sheet-handle" aria-hidden="true"></div>' +
        '<div class="nq-modal-head">' +
          '<h3 id="nq-settings-title">' + trHtml('ترتیبات و ظاہری انداز', 'Tarteebat o Zahiri Andaz', 'Settings & Appearance') + '</h3>' +
          '<button type="button" class="nq-icon-btn" data-action="close-modal" aria-label="' + escHtml(tr('بند کریں', 'Band Karein', 'Close')) + '">' +
            '<span class="msr" aria-hidden="true">close</span></button>' +
        '</div>' +
        '<div class="nq-modal-body">' +

          '<section class="nq-settings-group">' +
            '<div style="margin-bottom:8px;font-weight:600">' + trHtml('ایپ کی زبان', 'App ki Zaban', 'Interface Language') + '</div>' +
            '<div class="nq-tool-group" role="group" aria-label="' + escHtml(tr('ایپ کی زبان', 'App ki Zaban', 'Interface Language')) + '" style="width:100%;display:grid;grid-template-columns:repeat(3,1fr)">' +
              [
                ['ur', 'اردو', 'ur', 'rtl'],
                ['ro', 'Roman Urdu', 'ur-Latn', 'ltr'],
                ['en', 'English', 'en', 'ltr']
              ].map(function (lg) {
                const isOn = state.lang === lg[0];
                return '<button type="button" class="nq-tool-btn' + (isOn ? ' is-active' : '') + '" data-action="set-lang" data-lang="' + lg[0] + '" aria-pressed="' + (isOn ? 'true' : 'false') + '" lang="' + lg[2] + '" dir="' + lg[3] + '">' + escHtml(lg[1]) + '</button>';
              }).join('') +
            '</div>' +
          '</section>' +

          '<section class="nq-settings-group">' +
            '<div style="margin-bottom:8px;font-weight:600">' + trHtml('تھیم (۸ رنگ)', 'Theme (8 Rang)', 'Theme (8 Palettes)') + '</div>' +
            '<div class="nq-theme-grid">' +
              THEMES.map(function (th) {
                const active = state.theme === th.id;
                return '<button type="button" class="nq-theme-swatch' + (active ? ' is-active' : '') + '" data-action="set-theme" data-theme="' + th.id + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
                  '<span class="nq-theme-dot" style="background:' + th.dot + '"></span>' +
                  '<span>' + trHtml(th.nameUr, th.nameRo, th.nameEn) + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</section>' +

          '<section class="nq-settings-group">' +
            '<div style="margin-bottom:8px;font-weight:600">' + trHtml('فونٹ کا سائز اور لائیو جھلک', 'Font Size aur Live Jhalak', 'Font Sizes & Live Preview') + '</div>' +
            '<div class="nq-card" style="text-align:center;margin-bottom:10px">' +
              '<div class="ar" lang="ar" dir="rtl">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ</div>' +
              '<div class="' + lc + '" ' + la + ' style="margin-top:4px">' + escHtml(tr(
                'مکمل نورانی قاعدہ : ہردوئی ایڈیشن',
                'Mukammal Noorani Qaida : Hardoi Edition',
                'Complete Noorani Qaida : Hardoi Edition'
              )) + '</div>' +
            '</div>' +
            '<div class="nq-range-row">' +
              '<label for="nq-ar-fs-range">' + trHtml('عربی فونٹ', 'Arabi Font', 'Arabic Font') + ' (<b id="nq-ar-fs-val">' + escHtml(numLabel(state.arFs)) + '</b>px)</label>' +
              '<input type="range" id="nq-ar-fs-range" min="24" max="60" value="' + state.arFs + '" style="flex:1;max-width:200px">' +
            '</div>' +
            '<div class="nq-range-row">' +
              '<label for="nq-ur-fs-range">' + trHtml('اردو فونٹ', 'Urdu Font', 'Urdu Font') + ' (<b id="nq-ur-fs-val">' + escHtml(numLabel(state.urFs)) + '</b>px)</label>' +
              '<input type="range" id="nq-ur-fs-range" min="15" max="28" value="' + state.urFs + '" style="flex:1;max-width:200px">' +
            '</div>' +
            '<div class="nq-range-row">' +
              '<label for="nq-en-fs-range">' + trHtml('انگریزی / رومن فونٹ', 'Roman / English Font', 'English / Roman Font') + ' (<b id="nq-en-fs-val">' + escHtml(numLabel(state.enFs)) + '</b>px)</label>' +
              '<input type="range" id="nq-en-fs-range" min="12" max="22" value="' + state.enFs + '" style="flex:1;max-width:200px">' +
            '</div>' +
          '</section>' +

          '<section class="nq-settings-group">' +
            '<div style="margin-bottom:8px;font-weight:600">' + trHtml('تجوید اور آڈیو ترتیبات', 'Tajweed aur Audio Tarteebat', 'Tajweed & Audio') + '</div>' +
            '<div class="nq-toggle-row"><span id="nq-lbl-tajweed">' + trHtml('تجوید رنگین حروف', 'Tajweed Rangin Huroof', 'Tajweed Color Highlighting') + '</span>' + switchBtnHtml('nq-sw-tajweed', state.tajweed, 'set-toggle-tajweed', 'nq-lbl-tajweed') + '</div>' +
            '<div class="nq-toggle-row"><span id="nq-lbl-cb">' + trHtml('رنگ شناسی مددگار (Okabe-Ito)', 'Colorblind-Safe Palette', 'Colorblind-Safe Palette') + '</span>' + switchBtnHtml('nq-sw-cb', state.tajweedCb, 'set-toggle-cb', 'nq-lbl-cb') + '</div>' +
            '<div class="nq-toggle-row"><span id="nq-lbl-phon">' + trHtml('تلفظ کے اشارے (رومن / انگریزی)', 'Talaffuz Hints (Har Lafz par)', 'Pronunciation Hints on Grid') + '</span>' + switchBtnHtml('nq-sw-phon', state.showPhonetic, 'set-toggle-phonetic', 'nq-lbl-phon') + '</div>' +
            '<div class="nq-toggle-row">' +
              '<span>' + trHtml('تلاوت کی رفتار', 'Tilawat ki Raftar', 'Audio Speed') + '</span>' +
              '<div class="nq-tool-group" id="nq-set-speed-grp" role="group" aria-label="' + escHtml(tr('تلاوت کی رفتار', 'Tilawat ki Raftar', 'Audio Speed')) + '">' +
                [0.75, 1.0, 1.25].map(function (sp) {
                  const lbl = sp === 1 ? '1x' : (sp + 'x');
                  const isOn = state.audioSpeed === sp;
                  const ariaLbl = tr('تلاوت کی رفتار ' + lbl, 'Audio speed ' + lbl, 'Audio speed ' + lbl);
                  return '<button type="button" class="nq-tool-btn' + (isOn ? ' is-active' : '') + '" data-action="set-speed" data-speed="' + sp + '" aria-pressed="' + (isOn ? 'true' : 'false') + '" aria-label="' + escHtml(ariaLbl) + '">' + lbl + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="nq-toggle-row">' +
              '<span>' + trHtml('دہرائی کی تعداد', 'Dohrai ki Taadad', 'Repeat Count') + '</span>' +
              '<div class="nq-tool-group" id="nq-set-repeat-grp" role="group" aria-label="' + escHtml(tr('دہرائی کی تعداد', 'Dohrai ki Taadad', 'Repeat Count')) + '">' +
                [
                  { val: 1, ur: '۱x', ro: '1x', en: '1x' },
                  { val: 3, ur: '۳x', ro: '3x', en: '3x' },
                  { val: 'loop', ur: 'مسلسل', ro: 'Loop', en: 'Loop' }
                ].map(function (rp) {
                  const isOn = String(state.audioRepeat || 1) === String(rp.val);
                  const ariaLbl = tr('دہرائی ' + rp.ur, 'Dohrai ' + rp.ro, 'Repeat ' + rp.en);
                  return '<button type="button" class="nq-tool-btn' + (isOn ? ' is-active' : '') + '" data-action="set-repeat" data-repeat="' + rp.val + '" aria-pressed="' + (isOn ? 'true' : 'false') + '" aria-label="' + escHtml(ariaLbl) + '">' + trHtml(rp.ur, rp.ro, rp.en) + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="nq-toggle-row"><span id="nq-lbl-pause">' + trHtml('طالب علم کے دہرانے کے لیے وقفہ', 'Talib-e-Ilm ke Dohrane ka Waqfa', 'Pause for Student Repeat') + '</span>' + switchBtnHtml('nq-sw-pause', state.pauseForRepeat, 'set-toggle-pause', 'nq-lbl-pause') + '</div>' +
            '<div class="nq-toggle-row"><span id="nq-lbl-sfx">' + trHtml('آوازی اثرات (SFX)', 'Aawazi Asaraat (SFX)', 'Sound Effects (SFX)') + '</span>' + switchBtnHtml('nq-sw-sfx', state.sfx, 'set-toggle-sfx', 'nq-lbl-sfx') + '</div>' +
          '</section>' +

          '<section class="nq-settings-group">' +
            '<div style="margin-bottom:8px;font-weight:600">' + trHtml('طالب علم، استاذ اور مدرسہ', 'Talib-e-Ilm, Ustad aur Madrasa', 'Student, Teacher & Madrasa') + '</div>' +
            '<div style="display:flex;flex-direction:column;gap:8px">' +
              '<label for="nq-prof-student" class="' + lc + '" ' + la + ' style="font-size:13px;color:var(--muted)">' + escHtml(tr('اسم گرامی متعلم (طالب علم)', 'Talib-e-Ilm ka Naam', 'Student Name')) + '</label>' +
              '<input type="text" id="nq-prof-student" class="nq-input ' + lc + '" ' + la + ' data-profile-key="student" value="' + escHtml(state.profile.student || '') + '" placeholder="' + escHtml(tr('طالب علم کا نام لکھیں...', 'Talib-e-ilm ka naam...', 'Enter student name...')) + '">' +
              '<label for="nq-prof-teacher" class="' + lc + '" ' + la + ' style="font-size:13px;color:var(--muted)">' + escHtml(tr('اسم گرامی استاذ', 'Ustad ka Naam', 'Teacher Name')) + '</label>' +
              '<input type="text" id="nq-prof-teacher" class="nq-input ' + lc + '" ' + la + ' data-profile-key="teacher" value="' + escHtml(state.profile.teacher || '') + '" placeholder="' + escHtml(tr('استاذ کا نام لکھیں...', 'Ustad ka naam...', 'Enter teacher name...')) + '">' +
              '<label for="nq-prof-madrasa" class="' + lc + '" ' + la + ' style="font-size:13px;color:var(--muted)">' + escHtml(tr('مدرسہ / مکتب', 'Madrasa / Maktab', 'Madrasa / Maktab')) + '</label>' +
              '<input type="text" id="nq-prof-madrasa" class="nq-input ' + lc + '" ' + la + ' data-profile-key="madrasa" value="' + escHtml(state.profile.madrasa || '') + '" placeholder="' + escHtml(tr('مدرسہ یا مکتب کا نام...', 'Madrasa ya maktab ka naam...', 'Enter madrasa or school...')) + '">' +
            '</div>' +
          '</section>' +

          '<section class="nq-settings-group">' +
            '<div style="margin-bottom:8px;font-weight:600">' + trHtml('بیک اپ اور بحالی (JSON)', 'Backup aur Bahali (JSON)', 'Backup & Restore (JSON)') + '</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">' +
              '<button type="button" class="nq-btn" data-action="export-backup">' +
                '<span class="msr" aria-hidden="true">download</span><span>' + trHtml('بیک اپ محفوظ کریں', 'Backup Export Karein', 'Export JSON') + '</span></button>' +
              '<label class="nq-btn" style="cursor:pointer">' +
                '<span class="msr" aria-hidden="true">upload</span><span>' + trHtml('بیک اپ بحال کریں', 'Backup Restore Karein', 'Restore JSON') + '</span>' +
                '<input type="file" id="nq-import-file" accept=".json,application/json" hidden>' +
              '</label>' +
            '</div>' +
            '<button type="button" class="nq-btn nq-btn-ghost" id="nq-reset-btn" style="width:100%;color:var(--err,#b91c1c);border-color:var(--err,#b91c1c)" data-action="reset-progress">' +
              '<span class="msr" aria-hidden="true">restart_alt</span><span>' + trHtml('تمام پیشرفت صاف کریں', 'Tamam Progress Saaf Karein', 'Reset All Progress') + '</span>' +
            '</button>' +
          '</section>' +

          '<section class="nq-settings-group nq-about-section">' +
            '<div style="margin-bottom:10px;font-weight:600">' + trHtml('ایپ کی معلومات، پرائیویسی اور رابطہ', 'App ki Maloomat, Privacy aur Rabta', 'About, Privacy & Support') + '</div>' +

            '<div class="nq-trust-card">' +
              '<div class="nq-trust-head">' +
                '<span class="nq-trust-ico" aria-hidden="true">' + NQ_SVG.shield + '</span>' +
                '<div class="nq-trust-title ' + lc + '" ' + la + '>' + escHtml(tr(
                  'ہمیشہ مفت • بلا اشتہارات • بلا ٹریکنگ',
                  'Hamesha Muft • Zero Ads • Zero Tracking',
                  'Forever Free • Zero Ads • Zero Tracking'
                )) + '</div>' +
              '</div>' +
              '<p class="nq-trust-desc ' + lc + '" ' + la + '>' + escHtml(tr(
                'مکمل نورانی قاعدہ (ہردوئی ایڈیشن) v' + NQ_APP_VERSION + ' • جامعہ ابی ہریرہ • تمام اسباق، آڈیو اور کتاب مکمل طور پر آپ کے آلے پر آف لائن رہتے ہیں۔ کوئی اکاؤنٹ، اشتہار یا ڈیٹا ٹریکنگ نہیں۔',
                'Mukammal Noorani Qaida (Hardoi Edition) v' + NQ_APP_VERSION + ' • Jamia Abi Hurairah • Tamam asbaaq, audio aur kitab 100% aapke device par offline rehte hain. Koi account, ads ya tracking nahi.',
                'Noorani Qaida: Hardoi Edition v' + NQ_APP_VERSION + ' • Jamia Abi Hurairah • All lessons, Qari audio, and book pages stay 100% offline on your device with zero accounts, ads, or user tracking.'
              )) + '</p>' +
              '<a class="nq-btn nq-trust-link" href="../privacy.html">' +
                NQ_SVG.policy +
                '<span>' + trHtml('مکمل پرائیویسی پالیسی پڑھیں', 'Mukammal Privacy Policy Parhein', 'Read Full Privacy Policy') + '</span>' +
              '</a>' +
            '</div>' +

            '<details class="nq-contact-card" id="nq-contact-dev-card">' +
              '<summary class="nq-contact-summary">' +
                '<span class="nq-contact-emblem-wrap" aria-hidden="true">' +
                  '<img class="nq-jamia-emblem nq-emblem-light" src="../icons/jamia_logo_emblem_dark.png" alt="" width="36" height="36" loading="lazy" decoding="async">' +
                  '<img class="nq-jamia-emblem nq-emblem-dark" src="../icons/jamia_logo_emblem_white.png" alt="" width="36" height="36" loading="lazy" decoding="async">' +
                '</span>' +
                '<span class="nq-contact-copy">' +
                  '<span class="nq-contact-title ' + lc + '" ' + la + '>' + escHtml(tr('ڈویلپر سے رابطہ', 'Developer se Rabta', 'Contact Developer')) + '</span>' +
                  '<span class="nq-contact-sub ' + lc + '" ' + la + '>' + escHtml(tr('جامعہ ابی ہریرہ • ای میل سپورٹ', 'Jamia Abi Hurairah • Email Support', 'Jamia Abi Hurairah • Email Support')) + '</span>' +
                '</span>' +
                NQ_SVG.chevDown +
              '</summary>' +
              '<div class="nq-contact-body">' +
                '<p class="nq-contact-note ' + lc + '" ' + la + '>' + escHtml(tr(
                  'کسی لفظ، آڈیو یا صفحے میں غلطی کی نشاندہی یا تجویز کے لیے براہِ راست سپورٹ ٹیم سے رابطہ کریں۔',
                  'Kisi lafz, audio ya safhay mein ghalti ki nishandahi ya tajweez ke liye seedha support team se rabta karein.',
                  'Need help or spotted a typo, audio, or layout issue? Reach the Jamia Abi Hurairah support team directly.'
                )) + '</p>' +
                '<div class="nq-contact-actions">' +
                  '<a class="nq-btn nq-btn-primary nq-contact-act-full" id="nq-contact-email-link" href="' + escHtml(buildSupportMailto()) + '">' +
                    NQ_SVG.mail +
                    '<span>' + trHtml('ای میل سپورٹ (خودکار تفصیل کے ساتھ)', 'Email Support (Diagnostics ke sath)', 'Email Support') + '</span>' +
                  '</a>' +
                  '<div class="nq-contact-grid">' +
                    '<button type="button" class="nq-btn nq-contact-act" data-action="copy-support-email">' +
                      NQ_SVG.copy +
                      '<span>' + trHtml('سپورٹ ای میل کاپی', 'Support Email Copy', 'Copy Support Email') + '</span>' +
                    '</button>' +
                    '<button type="button" class="nq-btn nq-contact-act" data-action="copy-debug-report">' +
                      NQ_SVG.diag +
                      '<span>' + trHtml('ڈیبگ رپورٹ کاپی', 'Debug Report Copy', 'Copy Debug Report') + '</span>' +
                    '</button>' +
                  '</div>' +
                  '<button type="button" class="nq-btn nq-contact-flag-btn nq-contact-act-full" data-action="open-error-flag">' +
                    NQ_SVG.flag +
                    '<span>' + trHtml('اسکرین فلیگ / مسئلہ رپورٹ کریں', 'Flag Screen / Masla Report Karein', 'Flag Screen / Report Issue') + '</span>' +
                  '</button>' +
                '</div>' +
                '<div class="nq-contact-foot">' +
                  '<a class="nq-contact-site" href="' + NQ_ORG_URL + '" target="_blank" rel="noopener noreferrer" dir="ltr">www.jamiaabihurairah.com</a>' +
                '</div>' +
              '</div>' +
            '</details>' +
          '</section>' +
        '</div>' +
      '</div>';

    modal.hidden = false;
    activateModalA11y(modal);
    NqHistory.push('overlay:settings');
    bindSettingsControls();
  }

  function bindSettingsControls() {
    const arRange = document.getElementById('nq-ar-fs-range');
    const urRange = document.getElementById('nq-ur-fs-range');
    const enRange = document.getElementById('nq-en-fs-range');
    if (arRange) {
      arRange.addEventListener('input', function () {
        state.arFs = clampInt(arRange.value, 24, 60, 36);
        document.documentElement.style.setProperty('--ar-fs', state.arFs + 'px');
        const v = document.getElementById('nq-ar-fs-val');
        if (v) v.textContent = numLabel(state.arFs);
        debouncedSaveState();
      });
    }
    if (urRange) {
      urRange.addEventListener('input', function () {
        state.urFs = clampInt(urRange.value, 15, 28, 19);
        document.documentElement.style.setProperty('--ur-fs', state.urFs + 'px');
        const v = document.getElementById('nq-ur-fs-val');
        if (v) v.textContent = numLabel(state.urFs);
        debouncedSaveState();
      });
    }
    if (enRange) {
      enRange.addEventListener('input', function () {
        state.enFs = clampInt(enRange.value, 12, 22, 15);
        document.documentElement.style.setProperty('--en-fs', state.enFs + 'px');
        const v = document.getElementById('nq-en-fs-val');
        if (v) v.textContent = numLabel(state.enFs);
        debouncedSaveState();
      });
    }
    const imp = document.getElementById('nq-import-file');
    if (imp) {
      imp.addEventListener('change', function () {
        const file = imp.files && imp.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function () {
          const parsed = safeParseJson(String(reader.result || ''));
          const isValidEnvelope = Boolean(
            parsed && typeof parsed === 'object' && !Array.isArray(parsed) &&
            parsed.app === 'noorani-qaida-hardoi' &&
            parsed.state && typeof parsed.state === 'object' && !Array.isArray(parsed.state)
          );
          const recognizedKeys = ['lang', 'theme', 'completedTakhtis', 'lastTakhti', 'lastPage', 'bookmarks', 'xp', 'audioSpeed'];
          const isValidLegacy = Boolean(
            parsed && typeof parsed === 'object' && !Array.isArray(parsed) &&
            recognizedKeys.some(function (k) { return Object.prototype.hasOwnProperty.call(parsed, k); })
          );
          if (!isValidEnvelope && !isValidLegacy) {
            showToast(tr('بیک اپ فائل درست نہیں ہے', 'Backup file durust nahi hai', 'Invalid backup JSON file'));
            return;
          }
          const payload = isValidEnvelope ? parsed.state : parsed;
          state = sanitizeState(payload);
          runtime.activeTakhti = state.lastTakhti;
          runtime.activePage = state.lastPage;
          if (window.QAIDA_PRACTICE && typeof window.QAIDA_PRACTICE.resetSrsCache === 'function') {
            window.QAIDA_PRACTICE.resetSrsCache();
          }
          saveState();
          applyAppearance();
          rerenderActiveView();
          openSettingsModal();
          showToast(tr('بیک اپ کامیابی سے بحال ہو گیا', 'Backup kamyabi se bahal ho gaya', 'Backup restored successfully'));
        };
        reader.readAsText(file);
      });
    }
  }

  function exportBackupJson() {
    const payload = {
      app: 'noorani-qaida-hardoi',
      version: 1,
      exportedAt: new Date().toISOString(),
      state: state
    };
    const jsonStr = JSON.stringify(payload, null, 2);
    const fname = 'noorani-qaida-backup-' + getTodayIso() + '.json';
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.saveBackupJson === 'function') {
        const ok = window.AndroidBridge.saveBackupJson(fname, jsonStr);
        if (ok !== false) {
          showToast(tr('بیک اپ محفوظ ہو گیا', 'Backup mehfooz ho gaya', 'Backup exported'));
          return;
        }
      }
    } catch (_) {}

    try {
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      showToast(tr('بیک اپ ڈاؤن لوڈ ہو گیا', 'Backup download ho gaya', 'Backup JSON downloaded'));
    } catch (_) {
      showToast(tr('بیک اپ محفوظ کرنے میں دشواری ہوئی', 'Backup export karne mein masla aaya', 'Unable to export backup'));
    }
  }

  const NQ_MODAL_IDS = ['nq-spotlight-modal', 'nq-search-modal', 'nq-settings-modal', 'nq-video-modal'];
  const NQ_FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

  function getActiveModalEl() {
    for (let i = 0; i < NQ_MODAL_IDS.length; i++) {
      const el = document.getElementById(NQ_MODAL_IDS[i]);
      if (el && !el.hidden) return el;
    }
    return null;
  }

  function getModalFocusables(modalEl) {
    if (!modalEl) return [];
    return Array.prototype.slice.call(modalEl.querySelectorAll(NQ_FOCUSABLE_SELECTOR)).filter(function (el) {
      if (el.hidden || el.getAttribute('aria-hidden') === 'true') return false;
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      return el.getClientRects().length > 0;
    });
  }

  function captureModalReturnFocus(triggerEl) {
    if (runtime.modalReturnFocus && document.contains(runtime.modalReturnFocus)) return;
    const cand = (triggerEl && triggerEl instanceof Element) ? triggerEl : document.activeElement;
    if (!cand || cand === document.body || cand === document.documentElement) return;
    if (typeof cand.closest === 'function' && cand.closest('.nq-modal-backdrop')) return;
    runtime.modalReturnFocus = cand;
  }

  function activateModalA11y(modalEl, opts) {
    const o = opts || {};
    document.documentElement.classList.add('nq-modal-open');
    document.body.classList.add('nq-modal-open');
    if (!modalEl || o.skipInitialFocus) return;
    if (!modalEl.hasAttribute('tabindex')) modalEl.setAttribute('tabindex', '-1');
    const closeBtn = modalEl.querySelector('.nq-modal-head [data-action="close-modal"], [data-action="close-modal"]');
    const focusables = getModalFocusables(modalEl);
    const target = (closeBtn && focusables.indexOf(closeBtn) !== -1) ? closeBtn : (focusables[0] || modalEl);
    if (target && typeof target.focus === 'function') {
      try { target.focus({ preventScroll: true }); } catch (_) { try { target.focus(); } catch (__) {} }
    }
  }

  function closeAllModals(silent, opts) {
    const o = opts || {};
    closeCellMenu();
    detachSearchViewportSync();
    cleanupVoiceMirror(true);
    const hadModal = !!runtime.activeModal;
    const hadGalleryBehind = !!(runtime.activeModal === 'video' && activeVideoState.mode === 'theater' && activeVideoState.returnToVideoGallery);
    activeVideoState.returnToVideoGallery = false;
    activeVideoState.gallerySnapshot = null;
    stopVideo(true, { fromCloseAllModals: true });
    runtime.activeModal = null;
    NQ_MODAL_IDS.forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.hidden = true;
        el.innerHTML = '';
      }
    });
    document.documentElement.classList.remove('nq-modal-open');
    document.body.classList.remove('nq-modal-open');
    if (!o.keepFocusOrigin) {
      const returnEl = runtime.modalReturnFocus;
      runtime.modalReturnFocus = null;
      if (hadModal && returnEl && document.contains(returnEl) && typeof returnEl.focus === 'function') {
        try { returnEl.focus({ preventScroll: true }); } catch (_) { try { returnEl.focus(); } catch (__) {} }
      }
    }
    if (hadModal && !o.skipHistoryPop) {
      NqHistory.popSilent(hadGalleryBehind ? 2 : 1);
    }
    if (!silent) bridgeHaptic('tick');
  }

  function rerenderActiveView(opts) {
    const o = opts || {};
    if (!o.keepVideoModal) {
      stopVideo(false);
    }
    if (runtime.tab === 'learn') {
      if (runtime.learnView === 'takhti') {
        renderTakhtiView(runtime.activeTakhti, { preserveSubState: true, keepScroll: !!o.keepScroll });
      } else if (runtime.learnView === 'handbook') {
        renderHandbookView(runtime.handbookPage);
      } else {
        renderHome();
      }
    } else if (runtime.tab === 'book') {
      renderBookTab(runtime.activePage, { keepOptions: runtime.bookOptionsOpen, keepScroll: !!o.keepScroll });
    } else if (runtime.tab === 'lab') {
      renderLabTab(runtime.labSub);
    } else if (runtime.tab === 'practice') {
      renderPracticeTab(runtime.practiceSub);
    }
  }

  function registerExternalModalCloser(fn) {
    if (typeof fn === 'function' && externalModalClosers.indexOf(fn) === -1) {
      externalModalClosers.push(fn);
    }
  }

  // --------------------------------------------------------------------------
  // 15. Global Event Delegation, Lifecycle Guards, Keyboard & Android Back
  // --------------------------------------------------------------------------
  function syncInPlaceSpeedUI() {
    const label = state.audioSpeed === 1 ? '1x' : state.audioSpeed + 'x';
    try { audioEl.playbackRate = state.audioSpeed; } catch (_) {}
    document.querySelectorAll('[data-action="cycle-speed"] .nq-speed-val').forEach(function (el) {
      el.textContent = label;
    });
    document.querySelectorAll('[data-action="set-speed"]').forEach(function (btn) {
      btn.classList.toggle('is-active', Number(btn.getAttribute('data-speed')) === state.audioSpeed);
    });
    const bar = document.getElementById('nq-audio-bar');
    if (bar && !bar.hidden) updateAudioBar({});
  }

  function syncInPlaceRepeatUI() {
    const rp = state.audioRepeat || 1;
    const isMulti = rp === 'loop' || Number(rp) > 1;
    document.querySelectorAll('[data-action="cycle-repeat"]').forEach(function (btn) {
      btn.classList.toggle('is-active', isMulti);
      const ico = btn.querySelector('.msr');
      if (ico) ico.textContent = rp === 'loop' ? 'repeat_on' : 'repeat';
      const valEl = btn.querySelector('.nq-repeat-val');
      if (valEl) valEl.textContent = rp === 'loop' ? tr('مسلسل', 'Loop', 'Loop') : (numLabel(rp) + 'x');
    });
    document.querySelectorAll('[data-action="set-repeat"]').forEach(function (btn) {
      btn.classList.toggle('is-active', String(btn.getAttribute('data-repeat')) === String(rp));
    });
    const bar = document.getElementById('nq-audio-bar');
    if (bar && !bar.hidden) updateAudioBar({});
  }

  function handleActionClick(actionEl, e) {
    const act = actionEl.getAttribute('data-action');
    if (!act) return false;

    switch (act) {
      case 'cycle-lang':
        cycleLang();
        return true;
      case 'toggle-drawer':
        if (canDockDesktopRail()) {
          runtime.deskRailCollapsed = !runtime.deskRailCollapsed;
          writeBoolFlag(DESK_RAIL_STORAGE_KEY, runtime.deskRailCollapsed);
          syncDesktopRail({ scrollCurrent: !runtime.deskRailCollapsed });
          bridgeHaptic('tick');
          return true;
        }
        if (runtime.drawerOpen) closeDrawer();
        else openDrawer();
        return true;
      case 'close-drawer':
        if (document.body.classList.contains('nq-rail-docked')) {
          runtime.deskRailCollapsed = true;
          writeBoolFlag(DESK_RAIL_STORAGE_KEY, true);
          syncDesktopRail();
          bridgeHaptic('tick');
          return true;
        }
        closeDrawer();
        return true;
      case 'drawer-open-takhti': {
        const tid = parseInt(actionEl.getAttribute('data-takhti'), 10);
        const wasDocked = document.body.classList.contains('nq-rail-docked');
        if (!wasDocked) closeDrawer(true);
        closeLessonSheet(true);
        if (tid >= 1 && tid <= getTotalTakhtis()) {
          stopVideo(true);
          stopAudio(true);
          teardownPractice();
          runtime.hidayatOpen = false;
          runtime.returnToTakhti = null;
          renderTakhtiView(tid);
          updateStaticChromeLabels();
        }
        return true;
      }
      case 'drawer-go-book':
        closeDrawer(true);
        switchTab('book', state.lastPage);
        return true;
      case 'drawer-go-lab':
        closeDrawer(true);
        switchTab('lab', runtime.labSub || 'makharij');
        return true;
      case 'drawer-go-practice':
        closeDrawer(true);
        switchTab('practice', 'hub');
        return true;
      case 'toggle-lesson-sheet':
        if (runtime.lessonSheetOpen) closeLessonSheet();
        else openLessonSheet('controls');
        return true;
      case 'close-lesson-sheet':
        closeLessonSheet();
        return true;
      case 'lesson-sheet-tab': {
        const tb = actionEl.getAttribute('data-tab') === 'takhtis' ? 'takhtis' : 'controls';
        if (runtime.lessonSheetTab !== tb) {
          runtime.lessonSheetTab = tb;
          renderLessonSheet();
        }
        return true;
      }
      case 'jump-page-from-takhti': {
        const pg = parseInt(actionEl.getAttribute('data-page'), 10) || state.lastPage || 10;
        const fromTid = parseInt(actionEl.getAttribute('data-takhti'), 10) || runtime.activeTakhti || null;
        closeLessonSheet(true);
        runtime.returnToTakhti = fromTid;
        switchTab('book', pg, { preserveReturnToTakhti: true });
        return true;
      }
      case 'return-to-takhti': {
        const backTid = runtime.returnToTakhti || state.lastTakhti || 1;
        runtime.returnToTakhti = null;
        const top = runtime.navStack.length ? runtime.navStack[runtime.navStack.length - 1] : null;
        if (top && top.tab === 'learn' && top.learnView === 'takhti' && top.takhtiId === backTid) {
          runtime.navStack.pop();
          restoreNavSnapshot(top);
          NqHistory.popSilent(1);
        } else {
          switchTab('learn', { takhti: backTid }, { preserveSubState: true });
        }
        return true;
      }
      case 'go-practice-hub':
        switchTab('practice', 'hub');
        return true;
      case 'open-takhti': {
        const tid = parseInt(actionEl.getAttribute('data-takhti'), 10);
        if (tid >= 1 && tid <= getTotalTakhtis()) {
          stopVideo(true);
          stopAudio(true);
          teardownPractice();
          runtime.hidayatOpen = false;
          runtime.returnToTakhti = null;
          renderTakhtiView(tid);
          updateStaticChromeLabels();
        }
        return true;
      }
      case 'prev-takhti':
        if (runtime.activeTakhti > 1) {
          closeLessonSheet(true);
          stopVideo(true);
          stopAudio(true);
          runtime.hidayatOpen = false;
          renderTakhtiView(runtime.activeTakhti - 1);
        }
        return true;
      case 'next-takhti':
        if (runtime.activeTakhti < getTotalTakhtis()) {
          closeLessonSheet(true);
          stopVideo(true);
          stopAudio(true);
          runtime.hidayatOpen = false;
          renderTakhtiView(runtime.activeTakhti + 1);
        }
        return true;
      case 'bm-takhti': {
        const tid = parseInt(actionEl.getAttribute('data-takhti'), 10);
        const on = toggleBookmark('takhti', tid);
        document.querySelectorAll('[data-action="bm-takhti"][data-takhti="' + tid + '"]').forEach(function (btn) {
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
          const ico = btn.querySelector('.msr');
          if (ico) ico.textContent = on ? 'bookmark' : 'bookmark_border';
        });
        if (runtime.lessonSheetOpen) renderLessonSheet();
        return true;
      }
      case 'bm-page': {
        const pg = parseInt(actionEl.getAttribute('data-page'), 10);
        const on = toggleBookmark('page', pg);
        actionEl.classList.toggle('is-active', on);
        const ico = actionEl.querySelector('.msr');
        if (ico) ico.textContent = on ? 'bookmark' : 'bookmark_border';
        return true;
      }
      case 'open-bookmark': {
        const bt = actionEl.getAttribute('data-bm-type');
        const bid = parseInt(actionEl.getAttribute('data-bm-id'), 10);
        if (bt === 'page') switchTab('book', bid);
        else if (bt === 'takhti') switchTab('learn', { takhti: bid });
        return true;
      }
      case 'jump-page': {
        const pg = parseInt(actionEl.getAttribute('data-page'), 10);
        const fromTakhti = (runtime.tab === 'learn' && runtime.learnView === 'takhti') ? runtime.activeTakhti : null;
        if (fromTakhti) {
          runtime.returnToTakhti = fromTakhti;
          switchTab('book', pg, { preserveReturnToTakhti: true });
        } else {
          switchTab('book', pg);
        }
        return true;
      }
      case 'go-book':
        switchTab('book', state.lastPage);
        return true;
      case 'go-makharij':
        switchTab('lab', 'makharij');
        return true;
      case 'go-tracing':
        switchTab('practice', 'slate');
        return true;
      case 'go-handbook':
        if (window.QAIDA_LAB && typeof window.QAIDA_LAB.render === 'function') {
          switchTab('lab', 'handbook');
        } else {
          switchTab('learn', 'handbook');
        }
        return true;
      case 'open-hb-page':
        renderHandbookView(parseInt(actionEl.getAttribute('data-page'), 10));
        return true;
      case 'filter-stage': {
        runtime.stageFilter = actionEl.getAttribute('data-stage') || 'all';
        document.querySelectorAll('[data-action="filter-stage"]').forEach(function (b) {
          b.classList.toggle('is-active', (b.getAttribute('data-stage') || 'all') === runtime.stageFilter);
        });
        const host = document.getElementById('nq-takhti-sections');
        if (host) host.innerHTML = renderHomeSectionsHtml();
        else renderHome();
        return true;
      }
      case 'set-home-view': {
        const vw = actionEl.getAttribute('data-view') === 'grid' ? 'grid' : 'path';
        if (state.homeView !== vw) {
          state.homeView = vw;
          saveState();
          document.querySelectorAll('[data-action="set-home-view"]').forEach(function (b) {
            const on = b.getAttribute('data-view') === vw;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          const host = document.getElementById('nq-takhti-sections');
          if (host) host.innerHTML = renderHomeSectionsHtml();
          else renderHome();
        }
        return true;
      }
      case 'set-takhti-step': {
        const rawStep = actionEl.getAttribute('data-step');
        const stp = (rawStep === 'guide' || rawStep === 'quiz') ? rawStep : 'board';
        if (runtime.takhtiStep !== stp) {
          const beforeSnap = captureNavSnapshot();
          if (stp === 'quiz') {
            stopVideo(true);
            stopAudio(true);
          }
          renderTakhtiView(runtime.activeTakhti, { preserveSubState: true, step: stp, _beforeSnap: beforeSnap });
        }
        return true;
      }
      case 'set-takhti-page': {
        const rawPg = actionEl.getAttribute('data-page');
        const nextTakhtiPg = rawPg === 'all' ? 'all' : parseInt(rawPg, 10);
        const beforeSnap = captureNavSnapshot();
        closeLessonSheet(true);
        stopAudio(true);
        renderTakhtiView(runtime.activeTakhti, { preserveSubState: true, takhtiPage: nextTakhtiPg, _beforeSnap: beforeSnap });
        return true;
      }
      case 'toggle-tip': {
        runtime.tipOpen = !runtime.tipOpen;
        const tb = document.getElementById('nq-tip-bar');
        if (tb) tb.classList.toggle('is-open', runtime.tipOpen);
        actionEl.setAttribute('aria-expanded', runtime.tipOpen ? 'true' : 'false');
        return true;
      }
      case 'set-audio-mode': {
        const am = actionEl.getAttribute('data-mode') === 'hijje' ? 'hijje' : 'rawaan';
        if (state.audioMode !== am) {
          state.audioMode = am;
          saveState();
          const savedScroll = window.scrollY || 0;
          const wasSheet = runtime.lessonSheetOpen;
          const prevSheetTab = runtime.lessonSheetTab || 'controls';
          rerenderActiveView({ keepScroll: true });
          window.scrollTo({ top: savedScroll, behavior: 'instant' });
          if (wasSheet) openLessonSheet(prevSheetTab);
        }
        return true;
      }
      case 'toggle-book-options': {
        if (runtime.bookOptionsOpen) {
          closeBookOptions();
          renderBookTab(runtime.activePage, { keepScroll: true });
        } else {
          runtime.bookOptionsOpen = true;
          NqHistory.push('overlay:book-options');
          renderBookTab(runtime.activePage, { keepOptions: true, keepScroll: true });
        }
        return true;
      }
      case 'close-cell-menu':
        closeCellMenu();
        return true;
      case 'cell-menu-play': {
        const item = runtime.cellMenuItem;
        const cell = runtime.cellMenuTarget;
        closeCellMenu();
        if (item && item.ar) speak(item.ar, { el: cell, repeat: 1, spotlightItem: item });
        return true;
      }
      case 'cell-menu-loop': {
        const item = runtime.cellMenuItem;
        const cell = runtime.cellMenuTarget;
        const reps = parseInt(actionEl.getAttribute('data-loop'), 10) || 3;
        closeCellMenu();
        if (item && item.ar) speak(item.ar, { el: cell, repeat: reps, spotlightItem: item });
        return true;
      }
      case 'cell-menu-from-here': {
        const cell = runtime.cellMenuTarget;
        closeCellMenu();
        if (cell) startAutoRecite(document.getElementById('nq-main'), cell);
        return true;
      }
      case 'cell-menu-inspect': {
        const item = runtime.cellMenuItem;
        closeCellMenu();
        if (item) openSpotlight(item);
        return true;
      }
      case 'toggle-auto-recite':
        toggleAutoRecite(document.getElementById('nq-main'));
        return true;
      case 'cycle-speed': {
        const speeds = [0.75, 1.0, 1.25];
        const curIdx = speeds.indexOf(state.audioSpeed);
        state.audioSpeed = speeds[(curIdx + 1) % speeds.length];
        saveState();
        syncInPlaceSpeedUI();
        const lbl = state.audioSpeed === 1 ? '1x' : state.audioSpeed + 'x';
        showToast(tr('رفتار: ' + lbl, 'Raftar: ' + lbl, 'Speed: ' + lbl));
        return true;
      }
      case 'cycle-repeat': {
        const reps = [1, 3, 'loop'];
        const curIdx = reps.indexOf(state.audioRepeat);
        state.audioRepeat = reps[(curIdx + 1) % reps.length];
        saveState();
        syncInPlaceRepeatUI();
        const rpLbl = state.audioRepeat === 'loop'
          ? tr('مسلسل (Loop)', 'Loop', 'Loop')
          : tr(toUrDigits(state.audioRepeat) + ' بار', state.audioRepeat + 'x', state.audioRepeat + 'x');
        showToast(tr('دہرائی: ' + rpLbl, 'Dohrai: ' + rpLbl, 'Repeat: ' + rpLbl));
        return true;
      }
      case 'toggle-phonetic': {
        state.showPhonetic = !state.showPhonetic;
        saveState();
        const savedScroll = window.scrollY || 0;
        const wasSheet = runtime.lessonSheetOpen;
        rerenderActiveView({ keepScroll: true });
        window.scrollTo({ top: savedScroll, behavior: 'instant' });
        if (wasSheet) openLessonSheet('controls');
        return true;
      }
      case 'toggle-tajweed': {
        state.tajweed = !state.tajweed;
        saveState();
        applyAppearance();
        const savedScroll = window.scrollY || 0;
        const wasSheet = runtime.lessonSheetOpen;
        rerenderActiveView({ keepScroll: true });
        window.scrollTo({ top: savedScroll, behavior: 'instant' });
        if (wasSheet) openLessonSheet('controls');
        return true;
      }
      case 'toggle-hidayat': {
        runtime.hidayatOpen = !runtime.hidayatOpen;
        const dr = document.getElementById('nq-hidayat-drawer');
        if (dr) dr.classList.toggle('is-open', runtime.hidayatOpen);
        actionEl.setAttribute('aria-expanded', runtime.hidayatOpen ? 'true' : 'false');
        return true;
      }
      case 'set-compound-mode': {
        const m = actionEl.getAttribute('data-mode');
        if (['color', 'stripe', 'plain'].includes(m)) {
          state.compoundMode = m;
          saveState();
          applyAppearance();
          const savedScroll = window.scrollY || 0;
          const wasSheet = runtime.lessonSheetOpen;
          rerenderActiveView({ keepScroll: true });
          window.scrollTo({ top: savedScroll, behavior: 'instant' });
          if (wasSheet) openLessonSheet('controls');
        }
        return true;
      }
      case 'cycle-compound-mode': {
        const modes = ['color', 'stripe', 'plain'];
        const idx = modes.indexOf(state.compoundMode);
        state.compoundMode = modes[(idx + 1) % modes.length];
        saveState();
        applyAppearance();
        const savedScroll = window.scrollY || 0;
        rerenderActiveView({ keepScroll: true });
        window.scrollTo({ top: savedScroll, behavior: 'instant' });
        return true;
      }
      case 'toggle-desk-context': {
        runtime.deskContextCollapsed = !runtime.deskContextCollapsed;
        writeBoolFlag(DESK_CTX_STORAGE_KEY, runtime.deskContextCollapsed);
        const shell = document.querySelector('.nq-takhti-desk-shell');
        if (shell) shell.classList.toggle('is-context-collapsed', runtime.deskContextCollapsed);
        document.querySelectorAll('[data-action="toggle-desk-context"]').forEach(function (btn) {
          if (btn.classList.contains('nq-sub-ctx-btn')) {
            btn.classList.toggle('is-active', !runtime.deskContextCollapsed);
            btn.setAttribute('aria-pressed', !runtime.deskContextCollapsed ? 'true' : 'false');
          }
        });
        return true;
      }
      case 'set-desk-context-tab': {
        const nextTab = actionEl.getAttribute('data-ctx-tab');
        if (nextTab === 'visual' || nextTab === 'mistakes' || nextTab === 'teacher') {
          runtime.deskContextTab = nextTab;
          syncTeacherStudioPanels(true);
        }
        return true;
      }
      case 'open-teacher-spotlight':
        openTeacherSpotlight(runtime.activeTakhti);
        return true;
      case 'tspot-open-guide':
        closeAllModals(true);
        renderTakhtiView(runtime.activeTakhti, { step: 'guide', preserveSubState: true });
        return true;
      case 'play-demo-audio': {
        const demoAr = actionEl.getAttribute('data-speak') || '';
        if (demoAr) {
          bridgeHaptic('tick');
          speak(demoAr, { el: actionEl, repeat: 1 });
        }
        return true;
      }
      case 'studio-set-harakat': {
        const v = actionEl.getAttribute('data-val');
        if (v === 'zabar' || v === 'zer' || v === 'pesh') {
          runtime.studioHarakat = v;
          syncTeacherStudioPanels(false);
        }
        return true;
      }
      case 'studio-set-letter': {
        const ltr = actionEl.getAttribute('data-val');
        if (ltr) {
          runtime.studioLetter = ltr;
          syncTeacherStudioPanels(false);
        }
        return true;
      }
      case 'studio-set-alif-rule': {
        const val = actionEl.getAttribute('data-val');
        const sp = actionEl.getAttribute('data-speak');
        if (val === 'alif' || val === 'hamza') {
          runtime.studioAlifRule = val;
          syncTeacherStudioPanels(false);
          if (sp) speak(sp, { repeat: 1 });
        }
        return true;
      }
      case 'studio-set-makh-group': {
        const g = actionEl.getAttribute('data-val');
        if (g) {
          runtime.studioMakhGroup = g;
          syncTeacherStudioPanels(false);
        }
        return true;
      }
      case 'studio-set-join-letter': {
        const jl = actionEl.getAttribute('data-val');
        if (jl) {
          runtime.studioJoinLetter = jl;
          syncTeacherStudioPanels(false);
        }
        return true;
      }
      case 'studio-set-beat-mode': {
        const bm = actionEl.getAttribute('data-val');
        if (bm === 'short' || bm === 'maddah' || bm === 'leen') {
          runtime.studioBeatMode = bm;
          syncTeacherStudioPanels(false);
        }
        return true;
      }
      case 'studio-step-mistake': {
        const tk = getTakhti(runtime.activeTakhti);
        const data = tk ? getTakhtiTeacherData(tk) : null;
        const maxIdx = data ? Math.max(0, data.mistakes.length - 1) : 0;
        const delta = parseInt(actionEl.getAttribute('data-delta'), 10) || 0;
        runtime.studioMistakeIdx = Math.max(0, Math.min(maxIdx, (Number(runtime.studioMistakeIdx) || 0) + delta));
        syncTeacherStudioPanels(false);
        return true;
      }
      case 'studio-set-mistake': {
        const idx = parseInt(actionEl.getAttribute('data-idx'), 10);
        if (!isNaN(idx) && idx >= 0) {
          runtime.studioMistakeIdx = idx;
          syncTeacherStudioPanels(false);
        }
        return true;
      }
      case 'studio-toggle-tip': {
        const tipKey = actionEl.getAttribute('data-tip-key');
        if (tipKey) {
          runtime.studioCheckedTips = runtime.studioCheckedTips || {};
          runtime.studioCheckedTips[tipKey] = !runtime.studioCheckedTips[tipKey];
          bridgeHaptic('tick');
          syncTeacherStudioPanels(false);
        }
        return true;
      }
      case 'toggle-desktop-focus':
        setDesktopFocus(!runtime.desktopFocus);
        return true;
      case 'exit-desktop-focus':
        setDesktopFocus(false);
        return true;
      case 'toggle-scan-zoom': {
        runtime.bookScanFull = !runtime.bookScanFull;
        document.querySelectorAll('.nq-scan-wrap').forEach(function (w) {
          w.classList.toggle('is-scan-full', runtime.bookScanFull);
        });
        actionEl.classList.toggle('is-active', runtime.bookScanFull);
        actionEl.setAttribute('aria-pressed', runtime.bookScanFull ? 'true' : 'false');
        const lbl = actionEl.querySelector('.nq-scan-zoom-lbl');
        if (lbl) {
          lbl.innerHTML = runtime.bookScanFull ? trHtml('فٹ', 'Fit', 'Fit') : trHtml('بڑا', 'Full', '100%');
        }
        actionEl.setAttribute('title', runtime.bookScanFull
          ? tr('اسکرین کے مطابق فٹ کریں', 'Screen Fit Karein', 'Fit to Screen')
          : tr('پوری چوڑائی دیکھیں', 'Asl Chaurai Dekhein', 'Actual Width'));
        return true;
      }
      case 'set-book-mode': {
        const m = actionEl.getAttribute('data-mode');
        if (['digital', 'scan', 'split'].includes(m)) {
          state.bookMode = m;
          saveState();
          renderBookTab(runtime.activePage);
        }
        return true;
      }
      case 'set-book-paper': {
        const pp = actionEl.getAttribute('data-paper');
        if (['parchment', 'white', 'night'].includes(pp)) {
          state.bookPaper = pp;
          state.bookPaperManual = true;
          saveState();
          applyAppearance();
          renderBookTab(runtime.activePage, { keepOptions: true, keepScroll: true });
        }
        return true;
      }
      case 'zoom-ar': {
        const delta = parseInt(actionEl.getAttribute('data-delta'), 10) || 0;
        state.arFs = clampInt(state.arFs + delta, 24, 60, 36);
        saveState();
        document.documentElement.style.setProperty('--ar-fs', state.arFs + 'px');
        return true;
      }
      case 'book-prev':
        if (runtime.activePage > 1) { playSfx('flip'); renderBookTab(runtime.activePage - 1); }
        return true;
      case 'book-next':
        if (runtime.activePage < 56) { playSfx('flip'); renderBookTab(runtime.activePage + 1); }
        return true;
      case 'open-pdf': {
        const pdf = actionEl.getAttribute('data-pdf') || 'book/noorani-qaida-hardoi.pdf';
        if (window.AndroidBridge && typeof window.AndroidBridge.saveAndOpenBookPdf === 'function') {
          try { window.AndroidBridge.saveAndOpenBookPdf(); return true; } catch (_) {}
        }
        window.open(pdf, '_blank', 'noopener');
        return true;
      }
      case 'toggle-mastered': {
        const tid = parseInt(actionEl.getAttribute('data-takhti'), 10);
        toggleTakhtiComplete(tid);
        renderTakhtiView(tid, { preserveSubState: true, keepScroll: true });
        return true;
      }
      case 'start-takhti-quiz': {
        const tid = parseInt(actionEl.getAttribute('data-takhti'), 10) || runtime.activeTakhti || 1;
        stopVideo(true);
        stopAudio(true);
        if (runtime.tab === 'learn' && runtime.learnView === 'takhti' && runtime.activeTakhti === tid) {
          const beforeSnap = captureNavSnapshot();
          renderTakhtiView(tid, { preserveSubState: true, step: 'quiz', _beforeSnap: beforeSnap });
          return true;
        }
        const practiceMod = window.QAIDA_PRACTICE || window.NooraniPractice;
        if (practiceMod && typeof practiceMod.startTakhtiQuiz === 'function') {
          practiceMod.startTakhtiQuiz(tid);
        } else {
          switchTab('practice', 'hub');
        }
        return true;
      }
      case 'open-takhti-videos': {
        closeLessonSheet(true);
        const tid = parseInt(actionEl.getAttribute('data-takhti'), 10) || runtime.activeTakhti || 1;
        const tkVids = getVideosForTakhti(tid);
        if (tkVids.length) {
          openShortTheater(tkVids[0].id, tid, tkVids);
        } else {
          openVideoModal({ takhtiId: tid, mode: 'takhti' });
        }
        return true;
      }
      case 'play-lesson-short': {
        const vidId = actionEl.getAttribute('data-vid-id') || '';
        const tid = parseInt(actionEl.getAttribute('data-takhti'), 10) || runtime.activeTakhti || 0;
        if (!vidId) return true;
        const tkVids = tid ? getVideosForTakhti(tid) : [];
        openShortTheater(vidId, tid, tkVids);
        return true;
      }
      case 'open-videos-gallery': {
        openVideoModal({ mode: 'gallery', category: 'all' });
        return true;
      }
      case 'vid-filter-cat': {
        const cat = actionEl.getAttribute('data-cat') || 'all';
        activeVideoState.category = cat;
        if (cat !== 'all' && cat !== 'takhti' && cat !== 'shorts') activeVideoState.selectedTakhti = 0;
        const galHost = actionEl.closest('[data-vid-gallery]') ? actionEl.closest('[data-vid-gallery]').parentElement : document.getElementById('nq-video-modal-body');
        if (galHost) renderVideoGallery(galHost, {});
        return true;
      }
      case 'play-video':
      case 'retry-video': {
        const vidId = actionEl.getAttribute('data-vid-id') || '';
        if (!vidId) return true;
        const vObj = getVideoById(vidId);
        if (runtime.activeModal === 'video' && activeVideoState.mode === 'theater') {
          openShortTheater(vidId, activeVideoState.takhtiId || 0, activeVideoState.playlist);
          return true;
        }
        const tid = (vObj && Array.isArray(vObj.takhtis) && vObj.takhtis.length) ? vObj.takhtis[0] : 0;
        const pl = tid ? getVideosForTakhti(tid) : (vObj ? [vObj] : []);
        openShortTheater(vidId, tid, pl);
        return true;
      }
      case 'stop-video-stage': {
        stopVideo(false);
        return true;
      }
      case 'play-kalima': {
        const fullAr = actionEl.getAttribute('data-kalima-ar') || '';
        const label = actionEl.getAttribute('data-kalima-label') || '';
        if (resolveAudioUrl(fullAr)) {
          speak(fullAr, { label: label, repeat: 1 });
        } else {
          let rows = [];
          try { rows = JSON.parse(actionEl.getAttribute('data-kalima-rows') || '[]'); } catch (_) {}
          if (Array.isArray(rows) && rows.length) {
            speakSequence(rows, { label: label });
          } else if (fullAr) {
            speak(fullAr, { label: label, repeat: 1 });
          }
        }
        return true;
      }
      case 'play-azan': {
        try {
          speakSequence(JSON.parse(actionEl.getAttribute('data-azan-phrases') || '[]'), { label: tr('اذان', 'Azan', 'Azan') });
        } catch (_) {}
        return true;
      }
      case 'zoom-cell': {
        if (e) e.stopPropagation();
        const host = actionEl.closest('[data-speak]');
        if (host) openSpotlight(extractItemFromEl(host));
        return true;
      }
      case 'sp-play': {
        if (!runtime.currentSpotlightItem) return true;
        speak(runtime.currentSpotlightItem.ar, {
          speed: Number(actionEl.getAttribute('data-speed') || state.audioSpeed || 1.0),
          repeat: parseInt(actionEl.getAttribute('data-repeat') || 1, 10),
          spotlightItem: runtime.currentSpotlightItem
        });
        return true;
      }
      case 'sp-mirror':
        handleVoiceMirror();
        return true;
      case 'fill-search': {
        const q = actionEl.getAttribute('data-q') || '';
        const inp = document.getElementById('nq-global-search-input');
        const clr = document.getElementById('nq-search-clear-btn');
        if (clr) clr.hidden = !q;
        if (inp) { inp.value = q; inp.focus(); renderSearchResults(q); }
        return true;
      }
      case 'set-lang': {
        const lg = actionEl.getAttribute('data-lang');
        if (lg === 'ur' || lg === 'ro' || lg === 'en') {
          setLang(lg);
        }
        return true;
      }
      case 'set-theme': {
        const th = actionEl.getAttribute('data-theme');
        if (THEME_MAP[th]) {
          state.theme = th;
          saveState();
          applyAppearance();
          document.querySelectorAll('.nq-theme-swatch').forEach(function (sw) {
            const on = sw.getAttribute('data-theme') === th;
            sw.classList.toggle('is-active', on);
            sw.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        }
        return true;
      }
      case 'set-speed': {
        const sp = Number(actionEl.getAttribute('data-speed'));
        if ([0.75, 1.0, 1.25].includes(sp)) {
          state.audioSpeed = sp;
          saveState();
          syncInPlaceSpeedUI();
        }
        return true;
      }
      case 'set-repeat': {
        const rawRp = actionEl.getAttribute('data-repeat');
        const rp = rawRp === 'loop' ? 'loop' : parseInt(rawRp, 10);
        if (rp === 1 || rp === 3 || rp === 'loop') {
          state.audioRepeat = rp;
          saveState();
          syncInPlaceRepeatUI();
        }
        return true;
      }
      case 'set-toggle-tajweed':
        state.tajweed = !state.tajweed;
        saveState();
        applyAppearance();
        syncSettingsSwitch('nq-sw-tajweed', state.tajweed);
        rerenderActiveView({ keepVideoModal: true });
        return true;
      case 'set-toggle-cb':
        state.tajweedCb = !state.tajweedCb;
        saveState();
        applyAppearance();
        syncSettingsSwitch('nq-sw-cb', state.tajweedCb);
        return true;
      case 'set-toggle-phonetic':
        state.showPhonetic = !state.showPhonetic;
        saveState();
        syncSettingsSwitch('nq-sw-phon', state.showPhonetic);
        rerenderActiveView({ keepVideoModal: true });
        return true;
      case 'set-toggle-pause':
        state.pauseForRepeat = !state.pauseForRepeat;
        saveState();
        syncSettingsSwitch('nq-sw-pause', state.pauseForRepeat);
        return true;
      case 'set-toggle-sfx':
        state.sfx = !state.sfx;
        saveState();
        syncSettingsSwitch('nq-sw-sfx', state.sfx);
        return true;
      case 'export-backup':
        exportBackupJson();
        return true;
      case 'copy-support-email':
        copyTextToClipboard(NQ_SUPPORT_EMAIL).then(function (ok) {
          showToast(ok
            ? tr('سپورٹ ای میل کاپی ہو گیا', 'Support email copy ho gaya', 'Support email copied')
            : tr('کاپی نہیں ہو سکا', 'Copy nahi ho saka', 'Copy failed'));
        });
        return true;
      case 'copy-debug-report':
        copyTextToClipboard(buildSupportDebugReport()).then(function (ok) {
          showToast(ok
            ? tr('ڈیبگ رپورٹ کاپی ہو گئی', 'Debug report copy ho gayi', 'Debug report copied')
            : tr('کاپی نہیں ہو سکا', 'Copy nahi ho saka', 'Copy failed'));
        });
        return true;
      case 'open-error-flag':
        openErrorReporter();
        return true;
      case 'reset-progress': {
        if (!runtime.resetConfirmPending) {
          runtime.resetConfirmPending = true;
          actionEl.innerHTML = '<span class="msr" aria-hidden="true">warning</span><span>' +
            trHtml('یقینی طور پر تمام پیشرفت حذف کریں؟ دوبارہ دبائیں', 'Confirm: Dobara Dabayein', 'Tap again to confirm reset') + '</span>';
          return true;
        }
        const keepTheme = state.theme;
        const keepLang = state.lang;
        state = sanitizeState({ theme: keepTheme, lang: keepLang });
        runtime.activeTakhti = state.lastTakhti;
        runtime.activePage = state.lastPage;
        if (window.QAIDA_PRACTICE && typeof window.QAIDA_PRACTICE.resetSrsCache === 'function') {
          window.QAIDA_PRACTICE.resetSrsCache();
        }
        saveState();
        applyAppearance();
        closeAllModals(true);
        switchTab('learn');
        showToast(tr('تمام پیشرفت صاف کر دی گئی', 'Tamam progress saaf kar di gayi', 'Progress has been reset'));
        return true;
      }
      case 'close-modal':
        closeAllModals();
        return true;
      default:
        return false;
    }
  }

  function bindGlobalEvents() {
    const brandBtn = document.getElementById('nq-brand-btn');
    if (brandBtn) brandBtn.addEventListener('click', function () { switchTab('learn'); });

    const backBtn = document.getElementById('nq-back-btn');
    if (backBtn) backBtn.addEventListener('click', function () { window.handleAndroidBack(); });

    const themeBtn = document.getElementById('nq-theme-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        const idx = THEMES.findIndex(function (th) { return th.id === state.theme; });
        const next = THEMES[(idx + 1) % THEMES.length];
        state.theme = next.id;
        saveState();
        applyAppearance();
        showToast(tr('تھیم: ' + next.nameUr, 'Theme: ' + next.nameRo, 'Theme: ' + next.nameEn));
      });
    }

    const searchBtn = document.getElementById('nq-search-btn');
    if (searchBtn) searchBtn.addEventListener('click', function () { openSearchModal(''); });

    const reportBtn = document.getElementById('nq-report-btn');
    if (reportBtn) reportBtn.addEventListener('click', openErrorReporter);

    const settingsBtn = document.getElementById('nq-settings-btn');
    if (settingsBtn) settingsBtn.addEventListener('click', openSettingsModal);

    document.querySelectorAll('#nq-nav .nq-nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const tab = btn.getAttribute('data-tab');
        if (tab) switchTab(tab);
      });
    });

    const abDetail = document.getElementById('nq-ab-detail');
    if (abDetail) {
      abDetail.addEventListener('click', function () {
        if (runtime.currentSpotlightItem) {
          openSpotlight(runtime.currentSpotlightItem);
        } else if (runtime.currentAudioText) {
          openSpotlight({ ar: runtime.currentAudioText, takhtiId: runtime.activeTakhti });
        }
      });
    }
    const abSpeed = document.getElementById('nq-ab-speed');
    if (abSpeed) {
      abSpeed.addEventListener('click', function () {
        const speeds = [0.75, 1.0, 1.25];
        const curIdx = speeds.indexOf(state.audioSpeed);
        state.audioSpeed = speeds[(curIdx + 1) % speeds.length];
        saveState();
        syncInPlaceSpeedUI();
      });
    }
    const abRep = document.getElementById('nq-ab-repeat');
    if (abRep) {
      abRep.addEventListener('click', function () {
        const reps = [1, 3, 'loop'];
        const curIdx = reps.indexOf(state.audioRepeat);
        state.audioRepeat = reps[(curIdx + 1) % reps.length];
        saveState();
        syncInPlaceRepeatUI();
      });
    }
    const abPlay = document.getElementById('nq-ab-play');
    if (abPlay) {
      abPlay.addEventListener('click', function () {
        if (autoRecite.active) {
          if (autoRecite.paused) {
            autoRecite.paused = false;
            audioPaused = false;
            updateAudioBar({});
            if (audioHasActiveClip && audioEl.src && !audioEl.ended && audioEl.currentTime > 0) {
              const pr = audioEl.play();
              if (pr && typeof pr.catch === 'function') {
                pr.catch(function () { stepAutoRecite(); });
              }
            } else {
              stepAutoRecite();
            }
          } else {
            autoRecite.paused = true;
            audioPaused = true;
            if (audioTimer) { clearTimeout(audioTimer); audioTimer = null; }
            try { audioEl.pause(); } catch (_) {}
            updateAudioBar({ meta: tr('روکا گیا', 'Roka Gaya', 'Paused') });
          }
          return;
        }

        if (audioPaused) {
          if (audioHasActiveClip && audioEl.src && !audioEl.ended && audioEl.currentTime > 0) {
            audioPaused = false;
            updateAudioBar({ meta: runtime.currentAudioMeta || tr('چل رہا ہے', 'Chal raha hai', 'Playing') });
            try {
              audioEl.playbackRate = state.audioSpeed || 1.0;
              const pr = audioEl.play();
              if (pr && typeof pr.catch === 'function') {
                pr.catch(function () {
                  if (runtime.currentAudioText) {
                    speak(runtime.currentAudioText, { repeat: state.audioRepeat || 1, spotlightItem: runtime.currentSpotlightItem });
                  }
                });
              }
            } catch (_) {
              if (runtime.currentAudioText) {
                speak(runtime.currentAudioText, { repeat: state.audioRepeat || 1, spotlightItem: runtime.currentSpotlightItem });
              }
            }
          } else if (runtime.currentAudioText) {
            speak(runtime.currentAudioText, { repeat: state.audioRepeat || 1, spotlightItem: runtime.currentSpotlightItem });
          }
        } else {
          audioPaused = true;
          if (audioTimer) { clearTimeout(audioTimer); audioTimer = null; }
          if (!audioHasActiveClip) {
            audioGen++;
            try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
          }
          try { audioEl.pause(); } catch (_) {}
          updateAudioBar({ meta: tr('روکا گیا', 'Roka Gaya', 'Paused') });
        }
      });
    }
    const abStop = document.getElementById('nq-ab-stop');
    if (abStop) abStop.addEventListener('click', function () { stopAudio(true); });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        document.body.classList.add('nq-doc-hidden');
        flushSaveState();
        suspendSfxCtx();
        stopAudio(false);
        stopVideo(false);
      } else {
        document.body.classList.remove('nq-doc-hidden');
      }
    });
    window.addEventListener('pagehide', function () {
      flushSaveState();
      suspendSfxCtx();
      stopAudio(false);
      stopVideo(false);
      teardownPractice();
    });
    window.addEventListener('popstate', function (e) {
      NqHistory.onPopState(e, function (opts) {
        window.handleAndroidBack(opts);
      });
    });
    window.addEventListener('hashchange', function () {
      if (syncingHash || NqHistory.isInPopState() || NqHistory.wasRecentPop()) return;
      if (window.location.hash === getCurrentRouteHash()) return;
      applyRouteFromHash(window.location.hash);
    });

    // Long-press (450ms touch) & Right-click Qari Loop Menu on Arabic cells/phrases
    document.addEventListener('contextmenu', function (e) {
      const target = e.target;
      if (!target || !(target instanceof Element)) return;
      const cell = target.closest('.nq-cell[data-speak], .nq-phrase[data-speak]');
      if (!cell || !cell.closest('#nq-main')) return;
      e.preventDefault();
      openCellMenu(cell, e.clientX, e.clientY);
    });

    document.addEventListener('touchstart', function (e) {
      longPressTriggered = false;
      if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
      if (!e.touches || e.touches.length !== 1) return;
      const target = e.target;
      if (!target || !(target instanceof Element)) return;
      if (target.closest('[data-action="zoom-cell"]')) return;
      const cell = target.closest('.nq-cell[data-speak], .nq-phrase[data-speak]');
      if (!cell || !cell.closest('#nq-main')) return;
      longPressStartX = e.touches[0].clientX;
      longPressStartY = e.touches[0].clientY;
      longPressTimer = setTimeout(function () {
        longPressTimer = null;
        longPressTriggered = true;
        openCellMenu(cell, longPressStartX, longPressStartY);
      }, 450);
    }, { passive: true });

    document.addEventListener('touchmove', function (e) {
      if (!longPressTimer || !e.touches || !e.touches.length) return;
      const dx = Math.abs(e.touches[0].clientX - longPressStartX);
      const dy = Math.abs(e.touches[0].clientY - longPressStartY);
      if (dx > 10 || dy > 10) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    }, { passive: true });

    document.addEventListener('touchend', function () {
      if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
    }, { passive: true });
    document.addEventListener('touchcancel', function () {
      if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
    }, { passive: true });

    document.addEventListener('click', function (e) {
      const target = e.target;
      if (!target || !(target instanceof Element)) return;

      if (longPressTriggered) {
        longPressTriggered = false;
        return;
      }

      const menuEl = document.getElementById('nq-cell-menu');
      if (menuEl && !menuEl.hidden && !target.closest('#nq-cell-menu')) {
        closeCellMenu();
      }

      if (target.id === 'nq-drawer-backdrop') {
        closeDrawer();
        return;
      }
      if (target.id === 'nq-lesson-sheet-backdrop') {
        closeLessonSheet();
        return;
      }
      if (target.classList.contains('nq-modal-backdrop')) {
        closeAllModals();
        return;
      }

      const sr = target.closest('.nq-search-item');
      if (sr) {
        const kind = sr.getAttribute('data-sr-kind');
        const id = sr.getAttribute('data-sr-id');
        const ar = sr.getAttribute('data-sr-ar');
        closeAllModals(true);
        if (kind === 'takhti') switchTab('learn', { takhti: parseInt(id, 10) });
        else if (kind === 'page') switchTab('book', parseInt(id, 10));
        else if (kind === 'lab') switchTab('lab', id || 'makharij');
        else if (kind === 'handbook') switchTab('learn', 'handbook');
        else if (kind === 'videos') openVideoModal({ mode: 'gallery', category: 'all' });
        else if (kind === 'letter' && ar) {
          openSpotlight({ ar: ar, kind: 'letter', takhtiId: 1 });
          speak(ar);
        } else if (kind === 'drill' && ar) {
          const tid = parseInt(id, 10) || 0;
          openSpotlight({ ar: ar, kind: 'drill', takhtiId: tid });
          speak(ar);
        }
        return;
      }

      const actEl = target.closest('[data-action]');
      if (actEl && handleActionClick(actEl, e)) return;

      const spEl = target.closest('[data-speak]');
      if (spEl) {
        const text = spEl.getAttribute('data-speak') || '';
        if (!text) return;
        const now = Date.now();
        const isCell = spEl.classList.contains('nq-cell') || spEl.classList.contains('nq-phrase');
        if (isCell && runtime.lastTapKey === text && (now - runtime.lastTapAt) < 360) {
          runtime.lastTapKey = '';
          runtime.lastTapAt = 0;
          openSpotlight(extractItemFromEl(spEl));
          return;
        }
        runtime.lastTapKey = text;
        runtime.lastTapAt = now;
        bridgeHaptic('tick');
        speak(text, { el: spEl, repeat: 1, spotlightItem: extractItemFromEl(spEl) });
      }
    });

    document.addEventListener('input', function (e) {
      const target = e.target;
      if (!target || !(target instanceof Element)) return;

      if (target.id === 'nq-home-filter') {
        runtime.homeQuery = target.value || '';
        const host = document.getElementById('nq-takhti-sections');
        if (host) {
          host.innerHTML = renderHomeSectionsHtml();
        } else {
          renderHome();
        }
        return;
      }

      const profKey = target.getAttribute('data-profile-key');
      if (profKey && ['student', 'teacher', 'madrasa'].includes(profKey)) {
        state.profile[profKey] = (target.value || '').slice(0, 100);
        debouncedSaveState();
        return;
      }

      if (target.id === 'nq-page-slider') {
        const lbl = document.querySelector('.nq-pager-count');
        const val = clampInt(target.value, 1, 56, runtime.activePage);
        if (lbl) {
          lbl.innerHTML = escHtml(tr('صفحہ', 'Safha', 'Page')) + ' ' + ratioHtml(val, 56, true);
        }
      }
    });

    document.addEventListener('change', function (e) {
      const target = e.target;
      if (!target || !(target instanceof Element)) return;
      if (target.id === 'nq-page-select' || target.id === 'nq-page-slider') {
        const pg = clampInt(target.value, 1, 56, runtime.activePage);
        playSfx('flip');
        renderBookTab(pg);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Tab' && (runtime.activeModal || runtime.drawerOpen || runtime.lessonSheetOpen)) {
        const modal = runtime.activeModal
          ? getActiveModalEl()
          : (runtime.drawerOpen ? document.getElementById('nq-drawer-panel') : document.getElementById('nq-lesson-sheet'));
        if (modal) {
          const focusables = getModalFocusables(modal);
          if (!focusables.length) {
            e.preventDefault();
            if (!modal.hasAttribute('tabindex')) modal.setAttribute('tabindex', '-1');
            try { modal.focus({ preventScroll: true }); } catch (_) { try { modal.focus(); } catch (__) {} }
            return;
          }
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          const cur = document.activeElement;
          if (!modal.contains(cur)) {
            e.preventDefault();
            (e.shiftKey ? last : first).focus();
            return;
          }
          if (e.shiftKey && (cur === first || cur === modal)) {
            e.preventDefault();
            last.focus();
            return;
          }
          if (!e.shiftKey && cur === last) {
            e.preventDefault();
            first.focus();
            return;
          }
        }
      }

      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';

      if (e.key === 'Escape') {
        if (window.NQ_REPORTER && typeof window.NQ_REPORTER.isOpen === 'function' && window.NQ_REPORTER.isOpen()) {
          if (typeof window.NQ_REPORTER.isExpanded === 'function' && window.NQ_REPORTER.isExpanded() &&
              typeof window.NQ_REPORTER.collapse === 'function') {
            window.NQ_REPORTER.collapse();
          } else {
            window.NQ_REPORTER.close();
          }
          e.preventDefault();
          return;
        }
        if (window.QAIDA_PRACTICE && typeof window.QAIDA_PRACTICE.isModalOpen === 'function' && window.QAIDA_PRACTICE.isModalOpen()) {
          window.QAIDA_PRACTICE.closeModal();
          e.preventDefault();
          return;
        }
        const cellMenu = document.getElementById('nq-cell-menu');
        if (cellMenu && !cellMenu.hidden) { closeCellMenu(); e.preventDefault(); }
        else if (runtime.drawerOpen) { closeDrawer(); e.preventDefault(); }
        else if (runtime.lessonSheetOpen) { closeLessonSheet(); e.preventDefault(); }
        else if (runtime.tab === 'book' && runtime.bookOptionsOpen) {
          closeBookOptions();
          renderBookTab(runtime.activePage, { keepScroll: true });
          e.preventDefault();
        }
        else if (activeVideoState.playingId && !(runtime.activeModal === 'video' && activeVideoState.mode === 'theater')) {
          stopVideo(false);
          e.preventDefault();
        }
        else if (runtime.activeModal === 'video' && activeVideoState.mode === 'theater' && activeVideoState.returnToVideoGallery) {
          const savedGal = activeVideoState.gallerySnapshot || { mode: 'gallery', category: activeVideoState.category || 'all' };
          activeVideoState.returnToVideoGallery = false;
          activeVideoState.gallerySnapshot = null;
          stopVideo(false);
          NqHistory.popSilent(1);
          openVideoModal(savedGal, { skipHistory: true });
          e.preventDefault();
        }
        else if (runtime.activeModal) { closeAllModals(); e.preventDefault(); }
        else if (runtime.desktopFocus) { setDesktopFocus(false); e.preventDefault(); }
        return;
      }

      if (!isInput && (e.key === 'Enter' || e.key === ' ')) {
        const focused = document.activeElement;
        if (focused && focused.hasAttribute('data-speak') && focused.tagName !== 'BUTTON') {
          e.preventDefault();
          focused.click();
          return;
        }
      }

      if (!isInput && !e.ctrlKey && !e.metaKey && !e.altKey && !runtime.activeModal && !runtime.drawerOpen && !runtime.lessonSheetOpen) {
        if (e.key === ' ' || e.code === 'Space') {
          const focused = document.activeElement;
          const isInteractiveFocus = focused && focused !== document.body && focused !== document.documentElement && (
            focused.tagName === 'BUTTON' ||
            focused.tagName === 'A' ||
            focused.getAttribute('role') === 'button' ||
            focused.getAttribute('role') === 'tab'
          );
          const audioBarEl = document.getElementById('nq-audio-bar');
          if (!isInteractiveFocus && (autoRecite.active || (audioBarEl && !audioBarEl.hidden))) {
            e.preventDefault();
            const playBtn = document.getElementById('nq-ab-play');
            if (playBtn) playBtn.click();
            return;
          }
        }

        if ((e.key === 'f' || e.key === 'F') && mqDesktop && mqDesktop.matches) {
          if ((runtime.tab === 'learn' && runtime.learnView === 'takhti') || runtime.tab === 'book') {
            e.preventDefault();
            setDesktopFocus(!runtime.desktopFocus);
            return;
          }
        }

        if (runtime.tab === 'learn' && runtime.learnView === 'takhti') {
          if (e.key === '[' && runtime.activeTakhti > 1) {
            e.preventDefault();
            stopVideo(true);
            stopAudio(true);
            runtime.hidayatOpen = false;
            renderTakhtiView(runtime.activeTakhti - 1);
            return;
          }
          if (e.key === ']' && runtime.activeTakhti < getTotalTakhtis()) {
            e.preventDefault();
            stopVideo(true);
            stopAudio(true);
            runtime.hidayatOpen = false;
            renderTakhtiView(runtime.activeTakhti + 1);
            return;
          }
        }
      }

      if (!isInput && !runtime.activeModal && !runtime.drawerOpen && !runtime.lessonSheetOpen && runtime.tab === 'book') {
        const isRtl = document.documentElement.dir === 'rtl';
        let delta = 0;
        if (e.key === 'PageUp') delta = -1;
        else if (e.key === 'PageDown') delta = 1;
        else if (e.key === 'ArrowRight') delta = isRtl ? -1 : 1;
        else if (e.key === 'ArrowLeft') delta = isRtl ? 1 : -1;
        if (delta !== 0) {
          const targetPg = runtime.activePage + delta;
          if (targetPg >= 1 && targetPg <= 56) {
            e.preventDefault();
            playSfx('flip');
            renderBookTab(targetPg);
          }
        }
      }
    });
  }

  window.handleAndroidBack = function (opts) {
    const fromPopState = !!(opts && opts.fromPopState) || NqHistory.isInPopState();

    // 1. NQ_REPORTER (direct check - immune to script load order; un-expand first if expanded)
    if (window.NQ_REPORTER && typeof window.NQ_REPORTER.isOpen === 'function' && window.NQ_REPORTER.isOpen()) {
      if (typeof window.NQ_REPORTER.isExpanded === 'function' && window.NQ_REPORTER.isExpanded() &&
          typeof window.NQ_REPORTER.collapse === 'function') {
        window.NQ_REPORTER.collapse();
        return true;
      }
      window.NQ_REPORTER.close();
      return true;
    }

    // 2. QAIDA_PRACTICE modal (direct check - immune to script load order)
    if (window.QAIDA_PRACTICE && typeof window.QAIDA_PRACTICE.isModalOpen === 'function' && window.QAIDA_PRACTICE.isModalOpen()) {
      window.QAIDA_PRACTICE.closeModal();
      return true;
    }

    // 3. Cell context menu
    const cellMenu = document.getElementById('nq-cell-menu');
    if (cellMenu && !cellMenu.hidden) { closeCellMenu(); return true; }

    // 4. Slide-out drawer
    if (runtime.drawerOpen) { closeDrawer(); return true; }

    // 5. Takhti lesson bottom sheet
    if (runtime.lessonSheetOpen) { closeLessonSheet(); return true; }

    // 6. Book options popover
    if (runtime.tab === 'book' && runtime.bookOptionsOpen) {
      closeBookOptions();
      renderBookTab(runtime.activePage, { keepScroll: true });
      return true;
    }

    // 7. Inline video BEFORE closing #nq-video-modal (stop playing video first!)
    if (activeVideoState.playingId && !(runtime.activeModal === 'video' && activeVideoState.mode === 'theater')) {
      stopVideo(false);
      return true;
    }

    // 8. Short Theater opened from Video Gallery -> return to Video Gallery
    if (runtime.activeModal === 'video' && activeVideoState.mode === 'theater' && activeVideoState.returnToVideoGallery) {
      const savedGal = activeVideoState.gallerySnapshot || { mode: 'gallery', category: activeVideoState.category || 'all' };
      activeVideoState.returnToVideoGallery = false;
      activeVideoState.gallerySnapshot = null;
      stopVideo(false);
      if (!fromPopState) NqHistory.popSilent(1);
      openVideoModal(savedGal, { skipHistory: true });
      return true;
    }

    // 9. Active modal (spotlight, search, settings, video gallery/theater)
    if (runtime.activeModal) { closeAllModals(); return true; }

    // 10. Any other registered external modal closers
    for (let i = externalModalClosers.length - 1; i >= 0; i--) {
      try {
        if (externalModalClosers[i]() === true) return true;
      } catch (_) {}
    }

    // 11. Desktop Focus / Zen mode
    if (runtime.desktopFocus) {
      setDesktopFocus(false);
      return true;
    }

    // 12. Active auto-recite playback (only intercept on non-popstate so Web/PWA history stays synced)
    if (!fromPopState && autoRecite.active) {
      stopAudio(true);
      return true;
    }

    // 13. Pop runtime.navStack for exact 1-by-1 step-back across screens/tabs/takhtis/steps/pages/sub-views
    if (runtime.navStack.length > 0) {
      const prevSnap = runtime.navStack.pop();
      restoreNavSnapshot(prevSnap);
      if (!fromPopState) {
        NqHistory.popSilent(1);
      }
      return true;
    }

    // 14. Fallback hierarchy (when navStack is empty, e.g., deep-link entry)
    if (runtime.tab === 'book' && runtime.returnToTakhti) {
      const backTid = runtime.returnToTakhti;
      runtime.returnToTakhti = null;
      runNavSuppressed(function () {
        switchTab('learn', { takhti: backTid }, { preserveSubState: true });
      });
      if (!fromPopState) NqHistory.popSilent(1);
      return true;
    }
    if (runtime.tab === 'practice') {
      if (window.QAIDA_PRACTICE && typeof window.QAIDA_PRACTICE.goBack === 'function') {
        try {
          let handled = false;
          runNavSuppressed(function () {
            handled = window.QAIDA_PRACTICE.goBack() === true;
          });
          if (handled) {
            syncFocusBodyClasses();
            syncRouteHash();
            if (!fromPopState) NqHistory.popSilent(1);
            return true;
          }
        } catch (_) {}
      }
      if (runtime.practiceSub && runtime.practiceSub !== 'hub') {
        runNavSuppressed(function () { renderPracticeTab('hub'); });
        if (!fromPopState) NqHistory.popSilent(1);
        return true;
      }
    }
    if (runtime.tab === 'lab') {
      if (window.QAIDA_LAB && typeof window.QAIDA_LAB.goBack === 'function') {
        try {
          let handled = false;
          runNavSuppressed(function () {
            handled = window.QAIDA_LAB.goBack() === true;
          });
          if (handled) {
            syncRouteHash();
            if (!fromPopState) NqHistory.popSilent(1);
            return true;
          }
        } catch (_) {}
      }
    }
    if (runtime.tab === 'learn' && runtime.learnView === 'takhti' && (runtime.takhtiStep === 'guide' || runtime.takhtiStep === 'quiz')) {
      if (runtime.takhtiStep === 'quiz') teardownPractice();
      runNavSuppressed(function () {
        renderTakhtiView(runtime.activeTakhti, { preserveSubState: true, step: 'board' });
      });
      if (!fromPopState) NqHistory.popSilent(1);
      return true;
    }
    if (runtime.tab === 'learn' && runtime.learnView !== 'home') {
      stopVideo(true);
      stopAudio(true);
      teardownPractice();
      runNavSuppressed(function () {
        runtime.learnView = 'home';
        renderHome();
      });
      if (!fromPopState) NqHistory.popSilent(1);
      return true;
    }
    if (runtime.tab !== 'learn') {
      runNavSuppressed(function () {
        switchTab('learn');
      });
      if (!fromPopState) NqHistory.popSilent(1);
      return true;
    }
    return false;
  };

  // --------------------------------------------------------------------------
  // 16. Public API (window.NQ) & Boot
  // --------------------------------------------------------------------------
  window.NQ = {
    get state() { return state; },
    THEMES: THEMES,
    saveState: saveState,
    applyAppearance: applyAppearance,
    setLang: setLang,
    lang: function () { return state.lang; },
    esc: escHtml,
    escHtml: escHtml,
    toUrDigits: toUrDigits,
    numLabel: numLabel,
    tr: tr,
    trHtml: trHtml,
    tx: tx,
    txHtml: txHtml,
    t: tr,
    tHtml: trHtml,
    tPlain: tr,
    fmtUr: fmtUr,
    fmtAr: renderArabicText,
    renderArabicText: renderArabicText,
    renderBlocks: renderBlocks,
    normAudioKey: normAudioKey,
    resolveAudioUrl: resolveAudioUrl,
    getTakhti: getTakhti,
    getPageObj: getPageObj,
    getLetterInfo: getLetterInfo,
    detectTajweedRules: detectTajweedRules,
    getPhonetic: getPhonetic,
    speak: speak,
    speakSequence: speakSequence,
    stopAudio: stopAudio,
    startAutoRecite: startAutoRecite,
    toggleAutoRecite: toggleAutoRecite,
    sfx: playSfx,
    playSfx: playSfx,
    haptic: bridgeHaptic,
    toast: showToast,
    showToast: showToast,
    addXp: addXp,
    getActiveStreak: getActiveStreak,
    recordMistake: recordMistake,
    clearMistake: clearMistake,
    saveQuizBest: saveQuizBest,
    markTakhtiDone: markTakhtiDone,
    markTakhtiCompleted: markTakhtiDone,
    toggleTakhtiComplete: toggleTakhtiComplete,
    isTakhtiCompleted: isTakhtiCompleted,
    toggleBookmark: toggleBookmark,
    isBookmarked: isBookmarked,
    pushHistoryStep: function (tag, hash) { return NqHistory.push(tag, hash); },
    popHistoryStep: function (steps) { return NqHistory.popSilent(steps); },
    replaceHistoryStep: function (tag, hash) { return NqHistory.replace(tag, hash); },
    setPracticeSub: function (sv, opts) {
      if (!sv) return;
      const o = opts || {};
      const nextSub = String(sv);
      if (!o.skipHistory && !isNavSuppressed() && runtime.tab === 'practice') {
        if (o.fromPracticeBack && nextSub === 'hub') {
          runtime.practiceSub = 'hub';
          const top = runtime.navStack.length ? runtime.navStack[runtime.navStack.length - 1] : null;
          if (top && top.tab === 'practice' && top.practiceSub === 'hub') {
            runtime.navStack.pop();
            NqHistory.popSilent(1);
          } else {
            NqHistory.replace('practice:hub', '#practice/hub');
          }
        } else if (o.beforeSub && o.beforeSub !== nextSub) {
          const beforeSnap = captureNavSnapshot();
          beforeSnap.tab = 'practice';
          beforeSnap.practiceSub = String(o.beforeSub);
          runtime.practiceSub = nextSub;
          pushNavSnapshot(beforeSnap, 'practice:' + nextSub, '#practice/' + nextSub);
        } else {
          runtime.practiceSub = nextSub;
        }
      } else {
        runtime.practiceSub = nextSub;
      }
      syncFocusBodyClasses();
      syncRouteHash();
    },
    setLabSub: function (sv, opts) {
      if (!sv) return;
      const o = opts || {};
      const nextSub = String(sv);
      if (!o.skipHistory && !isNavSuppressed() && runtime.tab === 'lab' && o.before) {
        const beforeSnap = captureNavSnapshot();
        beforeSnap.tab = 'lab';
        beforeSnap.labSub = o.before.subView || runtime.labSub || 'makharij';
        beforeSnap.labTajweedTab = o.before.tajweedTab || 'diagrams';
        beforeSnap.labHandbookTab = o.before.handbookTab || 'guide';
        runtime.labSub = nextSub;
        const afterSnap = captureNavSnapshot();
        if (!sameNavSnapshot(beforeSnap, afterSnap)) {
          pushNavSnapshot(beforeSnap, o.tag || ('lab:' + nextSub), '#lab/' + nextSub);
        }
      } else {
        runtime.labSub = nextSub;
      }
      syncRouteHash();
    },
    registerExternalModalCloser: registerExternalModalCloser,
    switchTab: switchTab,
    openTakhti: function (id) { switchTab('learn', { takhti: id }); },
    openBookPage: function (pg, mode) {
      if (mode && ['digital', 'scan', 'split'].includes(mode)) {
        state.bookMode = mode;
        saveState();
      }
      switchTab('book', pg);
    },
    openPage: function (pg, mode) {
      if (mode && ['digital', 'scan', 'split'].includes(mode)) {
        state.bookMode = mode;
        saveState();
      }
      switchTab('book', pg);
    },
    openHandbook: function (pg) { renderHandbookView(pg || 1); },
    openSpotlight: openSpotlight,
    openSearch: openSearchModal,
    openSettings: openSettingsModal,
    openErrorReporter: openErrorReporter,
    getReportContext: buildReportContext,
    openVideos: openVideoModal,
    openVideoModal: openVideoModal,
    stopVideo: stopVideo,
    renderVideoGallery: renderVideoGallery,
    closeAllModals: closeAllModals
  };

  function boot() {
    hydrateCurriculumOnce();
    ensureLookupMaps();
    applyAppearance();
    initDesktopNavDocking();
    bindGlobalEvents();
    runNavSuppressed(function () {
      if (!applyRouteFromHash(window.location.hash)) {
        renderHome();
      }
    });
    NqHistory.init(getCurrentRouteHash());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
