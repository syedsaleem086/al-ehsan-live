/* ==========================================================================
   NOORANI QAIDA (HARDOI EDITION) - TAB 3: MAKHARIJ, TAJWEED, WAQF & HANDBOOK
   window.QAIDA_LAB = { render(container, subView), setSubView(sv), goBack(), stopSequence() }
   Offline-first Vanilla ES6+ IIFE | Zero external dependencies
   Fonts: AlQuran Neo v5x1 (Arabic) + Jameel Noori Nastaleeq (Urdu) + MSR
   Strict 3-language single-language engine: 'ur' | 'ro' | 'en' (NO 'both')
   ========================================================================== */
(function (root) {
  'use strict';

  var SUBVIEWS = ['makharij', 'contrasts', 'tajweed', 'waqf', 'handbook', 'videos'];
  var svgUid = 0;

  var ZONE_META = {
    jawf: {
      color: '#d97706',
      colorDark: '#fbbf24',
      softLight: 'rgba(217, 119, 6, 0.14)',
      softDark: 'rgba(251, 191, 36, 0.18)',
      shortUr: 'جوفِ دہن',
      shortRo: 'Jawf-e-Dahan',
      shortEn: 'Oral Cavity',
      icon: 'air'
    },
    halq: {
      color: '#0284c7',
      colorDark: '#38bdf8',
      softLight: 'rgba(2, 132, 199, 0.14)',
      softDark: 'rgba(56, 189, 248, 0.18)',
      shortUr: 'حلق (گلا)',
      shortRo: 'Halq (Gala)',
      shortEn: 'Throat',
      icon: 'graphic_eq'
    },
    lisan: {
      color: '#059669',
      colorDark: '#34d399',
      softLight: 'rgba(5, 150, 105, 0.14)',
      softDark: 'rgba(52, 211, 153, 0.18)',
      shortUr: 'لسان (زبان)',
      shortRo: 'Lisan (Zaban)',
      shortEn: 'Tongue',
      icon: 'record_voice_over'
    },
    shafatan: {
      color: '#db2777',
      colorDark: '#f472b6',
      softLight: 'rgba(219, 39, 119, 0.14)',
      softDark: 'rgba(244, 114, 182, 0.18)',
      shortUr: 'دونوں ہونٹ',
      shortRo: 'Dono Honth',
      shortEn: 'Both Lips',
      icon: 'mood'
    },
    khayshum: {
      color: '#7c3aed',
      colorDark: '#c084fc',
      softLight: 'rgba(124, 58, 237, 0.14)',
      softDark: 'rgba(192, 132, 252, 0.18)',
      shortUr: 'خیشوم (ناک)',
      shortRo: 'Khayshoom (Naak)',
      shortEn: 'Nasal Cavity',
      icon: 'waves'
    }
  };

  /* Exact 17-Point Classical Makharij Coordinates on Vocal Tract SVG (580x420) */
  var POINT_COORDS = {
    1:  { x: 218, y: 186, zone: 'jawf',     letters: 'ا و ی' },
    2:  { x: 292, y: 344, zone: 'halq',     letters: 'ء ه' },
    3:  { x: 292, y: 301, zone: 'halq',     letters: 'ع ح' },
    4:  { x: 291, y: 258, zone: 'halq',     letters: 'غ خ' },
    5:  { x: 263, y: 213, zone: 'lisan',    letters: 'ق' },
    6:  { x: 244, y: 204, zone: 'lisan',    letters: 'ك' },
    7:  { x: 213, y: 199, zone: 'lisan',    letters: 'ج ش ی' },
    8:  { x: 189, y: 208, zone: 'lisan',    letters: 'ض' },
    9:  { x: 169, y: 201, zone: 'lisan',    letters: 'ل' },
    10: { x: 156, y: 198, zone: 'lisan',    letters: 'ن' },
    11: { x: 162, y: 193, zone: 'lisan',    letters: 'ر' },
    12: { x: 145, y: 198, zone: 'lisan',    letters: 'ط د ت' },
    13: { x: 143, y: 224, zone: 'lisan',    letters: 'ص ز س' },
    14: { x: 136, y: 209, zone: 'lisan',    letters: 'ظ ذ ث' },
    15: { x: 129, y: 220, zone: 'shafatan', letters: 'ف' },
    16: { x: 117, y: 214, zone: 'shafatan', letters: 'ب م و' },
    17: { x: 228, y: 140, zone: 'khayshum', letters: 'نّ مّ' }
  };

  /* Dynamic Tongue Silhouette Paths: Flat (Istifal) vs Raised Root (Isti'la) */
  var TONGUE_PATH_FLAT = 'M 142 222 C 156 205, 198 198, 244 209 C 271 216, 285 241, 277 270 C 259 279, 224 277, 190 265 C 162 255, 144 238, 142 222 Z';
  var TONGUE_PATH_HEAVY = 'M 142 224 C 158 214, 186 218, 214 209 C 244 198, 266 184, 279 206 C 287 224, 284 252, 275 272 C 254 280, 218 277, 188 265 C 160 254, 144 239, 142 224 Z';

  var HEAVY_SET = { 'خ': 1, 'ص': 1, 'ض': 1, 'غ': 1, 'ط': 1, 'ق': 1, 'ظ': 1 };

  var TRAIT_LABELS = {
    madd: { ur: 'حرفِ مدّہ', ro: 'Harf-e-Maddah', en: 'Madd Letter' },
    qamari: { ur: 'قمری', ro: 'Qamari', en: 'Moon Letter' },
    shamsi: { ur: 'شمسی', ro: 'Shamsi', en: 'Sun Letter' },
    qalqalah: { ur: 'قلقلہ', ro: 'Qalqalah', en: 'Qalqalah' },
    iqlab_trigger: { ur: 'اقلاب', ro: 'Iqlab', en: 'Iqlab Trigger' },
    ikhfa: { ur: 'اخفاء', ro: 'Ikhfa', en: 'Ikhfa Letter' },
    halqi: { ur: 'حلقی (اظہار)', ro: 'Halqi (Izhar)', en: 'Throat (Izhar)' },
    mustaliyah: { ur: 'مستعلیہ (پُر)', ro: 'Mustaliyah (Pur)', en: 'Heavy (Mustaliyah)' },
    idgham_no_ghunnah: { ur: 'ادغام بلا غنہ', ro: 'Idgham Bila Ghunnah', en: 'Idgham (No Ghunnah)' },
    idgham_ghunnah: { ur: 'ادغام مع الغنہ', ro: 'Idgham Ma\'al-Ghunnah', en: 'Idgham (With Ghunnah)' },
    safeer: { ur: 'صفیر (سیٹی)', ro: 'Safeer (Seeti)', en: 'Whistling (Safeer)' },
    ghunnah: { ur: 'حرفِ غنہ', ro: 'Harf-e-Ghunnah', en: 'Ghunnah Letter' },
    leen: { ur: 'حرفِ لین', ro: 'Harf-e-Leen', en: 'Soft (Leen)' }
  };

  var TAJWEED_RULE_TAKHTI = {
    'ghunnah': 13,
    'idgham-ghunnah': 24,
    'ikhfa': 10,
    'iqlab': 23,
    'qalqalah': 11,
    'madd-oblig': 19,
    'madd-jaiz': 19,
    'silent': 25
  };

  var TAJWEED_SWATCH_VAR = {
    'ghunnah': 'var(--tj-ghunnah, #d97706)',
    'idgham-ghunnah': 'var(--tj-idgham-ghunnah, #7c3aed)',
    'ikhfa': 'var(--tj-ikhfa, #db2777)',
    'iqlab': 'var(--tj-iqlab, #059669)',
    'qalqalah': 'var(--tj-qalqalah, #0284c7)',
    'madd-oblig': 'var(--tj-madd-oblig, #dc2626)',
    'madd-jaiz': 'var(--tj-madd-jaiz, #ea580c)',
    'silent': 'var(--tj-silent, #64748b)'
  };

  var HEAVY_LETTERS = ['خ', 'ص', 'ض', 'غ', 'ط', 'ق', 'ظ'];
  var LIGHT_COUNTERPARTS = ['ح', 'س', 'د', 'ع', 'ت', 'ك', 'ذ'];

  var WAQF_LAZIM_META = {
    cat: 'stop',
    nameUr: 'وقفِ لازم',
    nameRo: 'Waqf-e-Lazim (Zaroori Thehrao)',
    nameEn: 'Waqf Lazim (Obligatory Stop)',
    ro: 'Yeh Waqf-e-Lazim ki alamat hai, is par theharna zaroori hai.',
    en: 'Obligatory stop; continuing without pausing may change the meaning.'
  };

  var WAQF_META = {
    '○': {
      cat: 'stop',
      nameUr: 'علامتِ آیت',
      nameRo: 'Alamat-e-Aayat (Waqf)',
      nameEn: 'Ayat (Verse End)',
      ro: 'Is alamat ko Aayat kehte hain, yahan theharna chahiye.',
      en: 'Marks the end of a Quranic verse; you should stop here.'
    },
    '۵': {
      cat: 'stop',
      nameUr: 'علامتِ آیت (ہندو پاک)',
      nameRo: 'Alamat-e-Aayat (Indo-Pak)',
      nameEn: 'Indo-Pak Verse Sign',
      ro: 'Yeh ○ ke hukm ki tarah hai; yahan theharna chahiye.',
      en: 'Teardrop verse ending sign with the same ruling as the verse circle; stop here.'
    },
    'م': WAQF_LAZIM_META,
    'مـ': WAQF_LAZIM_META,
    'ط': {
      cat: 'stop',
      nameUr: 'وقفِ مطلق',
      nameRo: 'Waqf-e-Mutlaq (Mukammal Thehrao)',
      nameEn: 'Waqf Mutlaq (Complete Stop)',
      ro: 'Waqf-e-Mutlaq ki alamat hai, is par theharna chahiye.',
      en: 'Absolute stop marking a complete thought; you should stop here.'
    },
    'ج': {
      cat: 'stop',
      nameUr: 'وقفِ جائز',
      nameRo: 'Waqf-e-Jaiz (Theharna Behtar)',
      nameEn: 'Waqf Jaiz (Permissible Stop)',
      ro: 'Waqf-e-Jaiz ki alamat hai, yahan theharna behtar hai.',
      en: 'Stopping or continuing is allowed, and stopping here is better.'
    },
    'ز': {
      cat: 'continue',
      nameUr: 'وقفِ مجوّز',
      nameRo: 'Waqf-e-Mujawwaz (Theharne ki Ijazat)',
      nameEn: 'Waqf Mujawwaz (Allowed Pause)',
      ro: 'Yahan theharne ki ijazat hai, magar mila kar padhna behtar hai.',
      en: 'Stopping is permitted, though continuing is generally preferred.'
    },
    'ص': {
      cat: 'continue',
      nameUr: 'وقفِ مرخّص',
      nameRo: 'Waqf-e-Murakhkhas (Rukhsat)',
      nameEn: 'Waqf Murakhkhas (Concession)',
      ro: 'Zaroorat ke waqt theharne ki rukhsat hai, warna mila kar padhein.',
      en: 'Concession to pause when out of breath; otherwise continue smoothly.'
    },
    'ق': {
      cat: 'continue',
      nameUr: 'قیل علیہ الوقف',
      nameRo: 'Qeela Alayhil-Waqf',
      nameEn: 'Qila Alayhil-Waqf',
      ro: 'Yahan theharne mein koi harj nahi, magar milana afzal hai.',
      en: 'No harm in stopping here, though most reciters prefer continuing.'
    },
    'ك': {
      cat: 'special',
      nameUr: 'کذٰلک (مثلِ سابق)',
      nameRo: 'Kadhalik (Pichhli Alamat Jaisa)',
      nameEn: 'Kadhalik (Same as Previous)',
      ro: 'Pichhli aayat mein jo alamat aa chuki hai wahi hukm yahan bhi hai.',
      en: 'Follows the exact same stop ruling as the sign immediately preceding it.'
    },
    'مع / ۛ ۛ': {
      cat: 'special',
      nameUr: 'معانقہ',
      nameRo: 'Muanaqah (Do Jagah Teen Nuqte)',
      nameEn: 'Muanaqah (Paired Pause)',
      ro: 'Do jagah teen-teen nuqte likhe hote hain: ek jagah thehrein aur ek jagah mila kar padhein.',
      en: 'Two paired sets of three dots: pause at one of them and join through the other.'
    },
    'قَفْ': {
      cat: 'stop',
      nameUr: 'قَفْ (ٹھہرنے کی اجازت)',
      nameRo: 'Qaf (Theharne ki Ijazat)',
      nameEn: 'Qaf (Pause Permitted)',
      ro: 'Yahan thehar jaye to koi harj nahi.',
      en: 'You may pause here without any harm.'
    },
    'صَلْ': {
      cat: 'continue',
      nameUr: 'صَلْ (نہ ٹھہرنا بہتر)',
      nameRo: 'Sal (Na Theharna Behtar)',
      nameEn: 'Sal (Better Not to Stop)',
      ro: 'Yahan bhi thehar sakte hain magar na theharna behtar hai.',
      en: 'Stopping is allowed if needed, but continuing without pausing is better.'
    },
    'صَلٰے': {
      cat: 'continue',
      nameUr: 'الوصل اولیٰ (ملانا بہتر)',
      nameRo: 'Al-Wasl Awla (Milana Behtar)',
      nameEn: 'Al-Wasl Awla (Join Preferred)',
      ro: 'Yahan mila kar padhna behtar hai.',
      en: 'Continuing and joining smoothly is preferred here.'
    },
    'لا': {
      cat: 'continue',
      nameUr: 'لا (نہ ٹھہریں)',
      nameRo: 'La (Na Thehrein)',
      nameEn: 'La (Do Not Stop)',
      ro: 'Aayat par ho to theharna jaiz hai, magar ibarat ke darmiyan na thehrein.',
      en: 'Permissible to stop if printed above a verse circle, but do not stop mid-verse.'
    },
    'س یا سکتہ': {
      cat: 'special',
      nameUr: 'سکتہ (بغیر سانس توڑے)',
      nameRo: 'Saktah (Bina Saans Tode)',
      nameEn: 'Saktah (Brief Breathless Pause)',
      ro: 'Thodi der aawaz band karein magar saans na tootne paye.',
      en: 'Briefly halt the voice without breaking or renewing your breath.'
    },
    'وقفہ': {
      cat: 'special',
      nameUr: 'وقفہ (طویل سکتہ)',
      nameRo: 'Waqfah (Taveel Saktah)',
      nameEn: 'Waqfah (Longer Breathless Pause)',
      ro: 'Saktah se kuch zyada der aawaz band karein aur saans na tootne paye.',
      en: 'Hold the voice slightly longer than Saktah without breaking your breath.'
    }
  };

  var URDU_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  var INLINE_AR_RE = /([\u0621-\u064A\u0640\u064B-\u065F\u0670-\u06ED\u0750-\u077F][\u0600-\u06FF\u0750-\u077F\u200C\u200D\uFB50-\uFDFF\uFE70-\uFEFF]*(?:\s+[\u0621-\u064A\u0640\u064B-\u065F\u0670-\u06ED\u0750-\u077F][\u0600-\u06FF\u0750-\u077F\u200C\u200D\uFB50-\uFDFF\uFE70-\uFEFF]*)*)/g;

  var state = {
    container: null,
    subView: 'makharij',
    tajweedTab: 'diagrams',   /* 'diagrams' | 'rasm' | 'waqf' */
    handbookTab: 'guide',     /* 'guide' | 'videos' */
    activeZone: 'jawf',
    activePointId: 1,
    activeLetterAr: 'ا',
    activeIstilaPair: 'sad',
    renderedZoneId: null,
    renderedInsetKey: null,
    seqTimers: [],
    seqGen: 0,
    beaconTimer: null,
    playingSeqId: null,
    playingSeqIdx: -1,
    rasmQuery: '',
    rasmMarkFilter: 'all',
    waqfFilter: 'all',
    handbookSection: 'all',
    openHidayatIds: { 'hidayat-1': true },
    hidayatCache: null,
    stylesInjected: false
  };

  /* ------------------------------------------------------------------------
     HELPERS & NQ BRIDGE
     ------------------------------------------------------------------------ */
  function getNQ() {
    return root.NQ || null;
  }

  function getVisuals() {
    return root.QAIDA_VISUALS || null;
  }

  function getCurriculum() {
    return root.QAIDA_CURRICULUM || {};
  }

  function getPages() {
    var qp = root.QAIDA_PAGES;
    if (!qp) return [];
    return Array.isArray(qp.pages) ? qp.pages : (Array.isArray(qp) ? qp : []);
  }

  function normalizeLang(l) {
    if (l === 'ur' || l === 'ro' || l === 'en') return l;
    if (l === 'both') return 'en';
    return 'ur';
  }

  function getLang() {
    var nq = getNQ();
    if (nq) {
      if (typeof nq.lang === 'function') {
        var l = nq.lang();
        if (l) return normalizeLang(l);
      }
      if (nq.state && nq.state.lang) {
        return normalizeLang(nq.state.lang);
      }
    }
    var attr = (typeof document !== 'undefined' && document.documentElement)
      ? document.documentElement.getAttribute('data-lang')
      : 'ur';
    return normalizeLang(attr);
  }

  function isDarkScheme() {
    return typeof document !== 'undefined' &&
      document.documentElement &&
      document.documentElement.getAttribute('data-scheme') === 'dark';
  }

  function getZoneSoft(zm) {
    if (!zm) return 'rgba(217, 119, 6, 0.14)';
    return isDarkScheme() ? zm.softDark : zm.softLight;
  }

  function getZoneColor(zm) {
    if (!zm) return '#d97706';
    return isDarkScheme() ? zm.colorDark : zm.color;
  }

  function cleanStr(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/\u2014/g, '-').replace(/\u2013/g, '-');
  }

  function esc(s) {
    var str = cleanStr(s);
    var nq = getNQ();
    if (nq && typeof nq.esc === 'function') return nq.esc(str);
    if (nq && typeof nq.escHtml === 'function') return nq.escHtml(str);
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtUr(s) {
    var str = cleanStr(s);
    var nq = getNQ();
    if (nq && typeof nq.fmtUr === 'function') return nq.fmtUr(str);
    return esc(str);
  }

  function fmtLatin(s) {
    var escaped = esc(s);
    if (!escaped) return '';
    return escaped.replace(INLINE_AR_RE, function (m) {
      return '<bdi class="ql-ar-inline" lang="ar" dir="rtl">' + m + '</bdi>';
    });
  }

  function svgLatinText(s, arSize) {
    var escaped = esc(s);
    if (getLang() === 'ur' || !escaped) return escaped;
    var sz = arSize || 12.5;
    return escaped.replace(INLINE_AR_RE, function (m) {
      return '\u2068<tspan font-family="\'AlQuran Neo v5x1\', serif" font-weight="normal" font-size="' + sz + '" lang="ar" direction="rtl" unicode-bidi="isolate">' + m + '</tspan>\u2069';
    });
  }

  function fmtAr(s, allowTajweed) {
    var str = cleanStr(s);
    var nq = getNQ();
    if (nq && typeof nq.fmtAr === 'function') return nq.fmtAr(str, !!allowTajweed);
    if (nq && typeof nq.renderArabicText === 'function') return nq.renderArabicText(str, !!allowTajweed);
    if (allowTajweed && root.TajweedEngine && typeof root.TajweedEngine.renderText === 'function') {
      return root.TajweedEngine.renderText(str, { enabled: true });
    }
    return esc(str);
  }

  function plainT(ur, ro, en) {
    var u = cleanStr(ur);
    var r = cleanStr(ro);
    var e = cleanStr(en);
    var nq = getNQ();
    if (nq && typeof nq.tr === 'function') return cleanStr(nq.tr(u, r || e || u, e || r || u));
    var l = getLang();
    if (l === 'en') return e || r || u;
    if (l === 'ro') return r || e || u;
    return u || r || e;
  }

  function biInline(ur, ro, en, extraCls) {
    var lang = getLang();
    var cls = extraCls ? ' ' + extraCls : '';
    if (lang === 'en') {
      return '<span class="ql-en' + cls + '" lang="en" dir="ltr">' + fmtLatin(en || ro || ur) + '</span>';
    }
    if (lang === 'ro') {
      return '<span class="ql-ro' + cls + '" lang="ur-Latn" dir="ltr">' + fmtLatin(ro || en || ur) + '</span>';
    }
    return '<span class="ql-ur' + cls + '" lang="ur" dir="rtl">' + fmtUr(ur) + '</span>';
  }

  function biStack(ur, ro, en, tagUr, tagLatin) {
    var lang = getLang();
    var tU = tagUr || 'div';
    var tL = tagLatin || tU;
    if (lang === 'en') {
      return '<' + tL + ' class="ql-en" lang="en" dir="ltr">' + fmtLatin(en || ro || ur) + '</' + tL + '>';
    }
    if (lang === 'ro') {
      return '<' + tL + ' class="ql-ro" lang="ur-Latn" dir="ltr">' + fmtLatin(ro || en || ur) + '</' + tL + '>';
    }
    return '<' + tU + ' class="ql-ur" lang="ur" dir="rtl">' + fmtUr(ur) + '</' + tU + '>';
  }

  function lookupI18nEntry(urSource) {
    var cg = root.QAIDA_CHAPTER_GUIDES;
    var i18n = cg && cg.i18n;
    if (!i18n || !urSource) return null;
    var raw = String(urSource);
    return i18n[raw] || i18n[raw.trim()] || null;
  }

  function sanitizeLatinNote(s) {
    return cleanStr(s).replace(/\u060E\s*/g, '❖ ');
  }

  function tx(urSource, fallbackRo, fallbackEn) {
    var src = cleanStr(urSource);
    var lang = getLang();
    if (lang === 'ur') return src;
    var nq = getNQ();
    if (src && nq && typeof nq.tx === 'function') {
      var res = sanitizeLatinNote(nq.tx(src));
      if (res && res !== src) return res;
    }
    var hit = lookupI18nEntry(urSource);
    if (hit) {
      return sanitizeLatinNote(lang === 'ro' ? (hit.ro || hit.en || src) : (hit.en || hit.ro || src));
    }
    if (lang === 'ro' && fallbackRo) return sanitizeLatinNote(fallbackRo);
    if (lang === 'en' && fallbackEn) return sanitizeLatinNote(fallbackEn);
    return sanitizeLatinNote(src);
  }

  function txHtml(urSource, fallbackRo, fallbackEn) {
    var src = cleanStr(urSource);
    var lang = getLang();
    if (lang === 'ur') return fmtUr(src);
    var nq = getNQ();
    if (src && nq && typeof nq.txHtml === 'function') {
      var res = sanitizeLatinNote(nq.txHtml(src));
      if (res && res !== esc(src) && res !== src) return res;
    }
    return fmtLatin(tx(urSource, fallbackRo, fallbackEn));
  }

  function txWrap(urSource, tag, extraCls, fallbackRo, fallbackEn) {
    var lang = getLang();
    var t = tag || 'div';
    var cls = extraCls ? ' ' + extraCls : '';
    if (lang === 'en') {
      return '<' + t + ' class="ql-en' + cls + '" lang="en" dir="ltr">' + txHtml(urSource, fallbackRo, fallbackEn) + '</' + t + '>';
    }
    if (lang === 'ro') {
      return '<' + t + ' class="ql-ro' + cls + '" lang="ur-Latn" dir="ltr">' + txHtml(urSource, fallbackRo, fallbackEn) + '</' + t + '>';
    }
    return '<' + t + ' class="ql-ur' + cls + '" lang="ur" dir="rtl">' + fmtUr(urSource) + '</' + t + '>';
  }

  function joinTranslatedParts(parts) {
    if (!parts || !parts.length) return '';
    var lang = getLang();
    if (lang === 'ur') return fmtUr(parts.join(' '));
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var chunk = txHtml(parts[i]);
      if (!chunk) continue;
      if (out.length > 0) {
        out[out.length - 1] = out[out.length - 1].replace(/\.{3}(\s*(?:<\/[^>]+>)*)$/, '$1');
        chunk = chunk.replace(/^((?:<[^>]+>\s*)*)\.{3}\s*/, '$1');
      }
      out.push(chunk);
    }
    return out.join(' ');
  }

  function toUrduNum(n) {
    return String(n).replace(/[0-9]/g, function (d) {
      return URDU_DIGITS[parseInt(d, 10)] || d;
    });
  }

  function urduDigitsToAscii(s) {
    return String(s).replace(/[۰-۹]/g, function (d) {
      var idx = URDU_DIGITS.indexOf(d);
      return idx >= 0 ? String(idx) : d;
    });
  }

  function numLabel(n) {
    var nq = getNQ();
    if (nq && typeof nq.num === 'function') return String(nq.num(n));
    return getLang() === 'ur' ? toUrduNum(n) : String(n);
  }

  function formatPointMarker(pt) {
    if (!pt || pt.unnumbered) return '';
    var lang = getLang();
    if (pt.marker) {
      var raw = String(pt.marker);
      if (lang === 'ur') return raw;
      var ascii = urduDigitsToAscii(raw);
      if (ascii.indexOf('؎') !== -1) {
        var digits = ascii.replace(/؎/g, '').trim();
        return digits ? ('[' + digits + ']') : '[*]';
      }
      return ascii;
    }
    if (pt.markerUr) {
      return lang === 'ur'
        ? ('(' + pt.markerUr + ')')
        : ('(' + urduDigitsToAscii(pt.markerUr) + ')');
    }
    if (pt.num !== undefined && pt.num !== null) {
      if (String(pt.num).trim() === '●') return '●';
      return '(' + numLabel(pt.num) + ')';
    }
    return '';
  }

  function hasStudioAudio(text) {
    if (!text) return false;
    var nq = getNQ();
    if (nq && typeof nq.resolveAudioUrl === 'function') {
      return !!nq.resolveAudioUrl(text);
    }
    var am = root.QAIDA_AUDIO_MAP;
    return !!(am && am[text]);
  }

  function resolveSpeakAr(ar) {
    if (!ar) return '';
    if (ar === 'نّ') {
      if (hasStudioAudio('اِنَّ اللّٰهَ')) return 'اِنَّ اللّٰهَ';
      if (hasStudioAudio('اِنَّ')) return 'اِنَّ';
      if (hasStudioAudio('ن')) return 'ن';
      return 'اِنَّ اللّٰهَ';
    }
    if (ar === 'مّ') {
      if (hasStudioAudio('ثُمَّ')) return 'ثُمَّ';
      if (hasStudioAudio('م')) return 'م';
      return 'ثُمَّ';
    }
    return ar;
  }

  function speakAr(ar, opts) {
    var target = resolveSpeakAr(ar);
    if (!target) return;
    var nq = getNQ();
    if (nq && typeof nq.speak === 'function') {
      nq.speak(target, opts);
    }
  }

  function stopActiveVideo() {
    var nq = getNQ();
    if (nq && typeof nq.stopVideo === 'function') {
      nq.stopVideo(true);
    }
  }

  function openTakhti(id) {
    var nq = getNQ();
    if (nq && typeof nq.openTakhti === 'function') {
      nq.openTakhti(Number(id));
    }
  }

  function openBookPage(pg) {
    var nq = getNQ();
    if (nq && typeof nq.openBookPage === 'function') {
      nq.openBookPage(Number(pg));
    } else if (nq && typeof nq.openPage === 'function') {
      nq.openPage(Number(pg));
    }
  }

  function openSpotlight(payload) {
    var nq = getNQ();
    if (nq && typeof nq.openSpotlight === 'function') {
      nq.openSpotlight(payload);
    }
  }

  function findLetter(ar) {
    var letters = getCurriculum().letters || [];
    for (var i = 0; i < letters.length; i++) {
      if (letters[i].ar === ar) return letters[i];
    }
    if (ar === 'نّ') {
      return {
        ar: 'نّ',
        nameAr: 'نُوْنٌ مُشَدَّدَةٌ',
        nameUr: 'نونِ مشدد (غنہ)',
        nameRo: 'Noon Mushaddadah (Ghunnah)',
        tr: 'Noon Mushaddadah (Ghunnah)',
        zone: 'khayshum',
        makhraj: 17,
        heavy: false,
        dots: 1,
        dotPos: 'above',
        forms: ['نّ', 'نّـ', 'ـنّـ', 'ـنّ'],
        traits: ['ghunnah'],
        makhrajUr: 'نونِ مشدد پر خیشوم (ناک کے بانسے) سے ۲ حرکات کے برابر واضح غنہ ہوتا ہے۔',
        makhrajRo: 'Noon mushaddad par Khayshoom (naak ke baanse) se 2 harakat ke barabar waazeh ghunnah hota hai.',
        makhrajEn: 'Noon with Shaddah produces a clear 2-count nasal Ghunnah from Al-Khayshum.'
      };
    }
    if (ar === 'مّ') {
      return {
        ar: 'مّ',
        nameAr: 'مِیْمٌ مُشَدَّدَةٌ',
        nameUr: 'میمِ مشدد (غنہ)',
        nameRo: 'Meem Mushaddadah (Ghunnah)',
        tr: 'Meem Mushaddadah (Ghunnah)',
        zone: 'khayshum',
        makhraj: 17,
        heavy: false,
        dots: 0,
        dotPos: 'none',
        forms: ['مّ', 'مّـ', 'ـمّـ', 'ـمّ'],
        traits: ['ghunnah'],
        makhrajUr: 'میمِ مشدد پر خیشوم (ناک کے بانسے) سے ۲ حرکات کے برابر واضح غنہ ہوتا ہے۔',
        makhrajRo: 'Meem mushaddad par Khayshoom (naak ke baanse) se 2 harakat ke barabar waazeh ghunnah hota hai.',
        makhrajEn: 'Meem with Shaddah produces a clear 2-count nasal Ghunnah from Al-Khayshum.'
      };
    }
    return null;
  }

  function findZone(zoneId) {
    var zones = getCurriculum().makharij || [];
    for (var i = 0; i < zones.length; i++) {
      if (zones[i].id === zoneId) return zones[i];
    }
    return zones[0] || null;
  }

  function findPointInZone(zoneId, ar) {
    var z = findZone(zoneId);
    if (!z || !Array.isArray(z.points)) return null;
    for (var i = 0; i < z.points.length; i++) {
      var ptsL = z.points[i].letters || [];
      if (ptsL.indexOf(ar) !== -1) return z.points[i].id;
    }
    return null;
  }

  function findTakhti(id) {
    var list = getCurriculum().takhtis || [];
    for (var i = 0; i < list.length; i++) {
      if (Number(list[i].id) === Number(id)) return list[i];
    }
    return null;
  }

  function getWaqfMeta(symbol) {
    if (!symbol) return null;
    if (WAQF_META[symbol]) return WAQF_META[symbol];
    var trimmed = String(symbol).trim();
    if (WAQF_META[trimmed]) return WAQF_META[trimmed];
    if (trimmed === 'م' || trimmed === 'مـ') return WAQF_LAZIM_META;
    return null;
  }

  function buildSpotlightPayload(letter, fallbackAr) {
    if (letter) {
      return {
        ar: letter.ar,
        kind: 'letter',
        takhtiId: 1,
        nameAr: letter.nameAr || letter.ar,
        nameUr: letter.nameUr || '',
        nameRo: letter.nameRo || letter.tr || '',
        tr: letter.tr || '',
        titleUr: letter.nameUr || '',
        titleRo: letter.nameRo || letter.tr || '',
        titleEn: letter.tr || '',
        makhrajUr: letter.makhrajUr || '',
        makhrajRo: letter.makhrajRo || '',
        makhrajEn: letter.makhrajEn || '',
        noteUr: letter.makhrajUr || '',
        noteRo: letter.makhrajRo || '',
        noteEn: letter.makhrajEn || '',
        zone: letter.zone || '',
        makhraj: letter.makhraj || null,
        heavy: !!letter.heavy,
        forms: letter.forms || null,
        traits: letter.traits || [],
        dots: letter.dots,
        dotPos: letter.dotPos
      };
    }
    return { ar: fallbackAr || '' };
  }

  function normalizeSearch(s) {
    return cleanStr(s)
      .toLowerCase()
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u06DF]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[يیىئ]/g, 'ی')
      .replace(/[ةهہ]/g, 'ه')
      .replace(/[كک]/g, 'ك')
      .replace(/[۰-۹]/g, function (d) {
        return String(URDU_DIGITS.indexOf(d));
      })
      .replace(/\s+/g, ' ')
      .trim();
  }

  function foldPhonetic(s) {
    return cleanStr(s)
      .toLowerCase()
      .replace(/['`\u2018\u2019\-]/g, '')
      .replace(/oo/g, 'u')
      .replace(/ee/g, 'i')
      .replace(/aa/g, 'a')
      .replace(/([a-z])\1+/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stopSequence(keepAudio) {
    state.seqGen = (state.seqGen || 0) + 1;
    for (var i = 0; i < state.seqTimers.length; i++) {
      clearTimeout(state.seqTimers[i]);
    }
    state.seqTimers = [];
    var wasPlaying = !!state.playingSeqId;
    state.playingSeqId = null;
    state.playingSeqIdx = -1;
    if (wasPlaying && !keepAudio) {
      var nq = getNQ();
      if (nq && typeof nq.stopAudio === 'function') {
        nq.stopAudio(false);
      }
    }
    updateSeqHighlights();
  }

  function updateSeqHighlights() {
    if (!state.container) return;
    var activeCards = state.container.querySelectorAll('.ql-contrast-letter.is-playing');
    for (var i = 0; i < activeCards.length; i++) {
      activeCards[i].classList.remove('is-playing');
    }
    var seqBtns = state.container.querySelectorAll('[data-ql-action="play-seq"]');
    for (var j = 0; j < seqBtns.length; j++) {
      var btn = seqBtns[j];
      var sid = btn.getAttribute('data-seq-id');
      var isThis = !!(state.playingSeqId && sid === state.playingSeqId);
      btn.classList.toggle('is-playing', isThis);
      btn.setAttribute('aria-pressed', isThis ? 'true' : 'false');
      var ico = btn.querySelector('.msr');
      if (ico) ico.textContent = isThis ? 'stop' : 'play_arrow';
      var lbl = btn.querySelector('.ql-seq-lbl');
      if (lbl) {
        if (isThis) {
          lbl.innerHTML = biInline('روکیں', 'Rokein', 'Stop');
        } else {
          lbl.innerHTML = biInline(
            btn.getAttribute('data-play-ur') || 'پے در پے سنیں',
            btn.getAttribute('data-play-ro') || 'Tarteeb se Sunein',
            btn.getAttribute('data-play-en') || 'Play Sequence'
          );
        }
      }
    }
    if (state.playingSeqId && state.playingSeqIdx >= 0) {
      var sel = '[data-seq-group="' + state.playingSeqId + '"][data-seq-idx="' + state.playingSeqIdx + '"]';
      var el = state.container.querySelector(sel);
      if (el) el.classList.add('is-playing');
    }
  }

  function playLetterSequence(seqId, letters) {
    if (state.playingSeqId === seqId) {
      stopSequence(false);
      return;
    }
    stopSequence(false);
    if (!letters || !letters.length) return;
    var nq = getNQ();
    var gen = ++state.seqGen;
    state.playingSeqId = seqId;
    state.playingSeqIdx = 0;
    updateSeqHighlights();

    if (nq && typeof nq.speak === 'function') {
      var idx = 0;
      var playNext = function () {
        if (state.seqGen !== gen || state.playingSeqId !== seqId) return;
        if (idx >= letters.length) {
          stopSequence(true);
          return;
        }
        state.playingSeqIdx = idx;
        updateSeqHighlights();
        var ch = letters[idx++];
        nq.speak(resolveSpeakAr(ch), {
          _fromAuto: true,
          repeat: 1,
          onEnd: function () {
            if (state.seqGen !== gen || state.playingSeqId !== seqId) return;
            var tid = setTimeout(playNext, 260);
            state.seqTimers.push(tid);
          }
        });
      };
      playNext();
      return;
    }

    if (nq && typeof nq.speakSequence === 'function') {
      nq.speakSequence(letters.map(resolveSpeakAr), {
        onEnd: function () {
          if (state.seqGen === gen) stopSequence(true);
        }
      });
    }
  }

  function flashElement(el) {
    if (!el) return;
    el.classList.remove('is-pulse');
    void el.offsetWidth;
    el.classList.add('is-pulse');
    setTimeout(function () {
      el.classList.remove('is-pulse');
    }, 520);
  }

  function clearBeaconTimer() {
    if (state.beaconTimer) {
      clearTimeout(state.beaconTimer);
      state.beaconTimer = null;
    }
  }

  function pulseBeaconRing(ring) {
    if (!ring) return;
    clearBeaconTimer();
    ring.classList.remove('is-pulsing');
    if (typeof ring.getBoundingClientRect === 'function') {
      void ring.getBoundingClientRect();
    }
    ring.classList.add('is-pulsing');
    state.beaconTimer = setTimeout(function () {
      state.beaconTimer = null;
      ring.classList.remove('is-pulsing');
    }, 1750);
  }

  function getActivePillar() {
    if (state.subView === 'waqf') return 'tajweed';
    if (state.subView === 'videos') return 'handbook';
    if (state.subView === 'contrasts' || state.subView === 'tajweed' || state.subView === 'handbook') {
      return state.subView;
    }
    return 'makharij';
  }

  function isActiveHeavy() {
    return !!HEAVY_SET[state.activeLetterAr];
  }

  function getCurrentInsetKey() {
    var pt = state.activePointId;
    var ar = state.activeLetterAr;
    if (pt === 8 || ar === 'ض') return 'p8';
    if (pt === 9 || ar === 'ل') return 'p9';
    if (pt === 15 || ar === 'ف') return 'p15';
    if (pt === 16) {
      if (ar === 'ب' || ar === 'م' || ar === 'و') return 'p16-' + ar;
      return 'p16-ب';
    }
    return '';
  }

  /* ------------------------------------------------------------------------
     SCOPED THEME-AWARE CSS INJECTION (MATCHES qaida_app.css --ur-scale: 1.08)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (state.stylesInjected || typeof document === 'undefined') return;
    if (document.getElementById('qaida-lab-styles')) {
      state.stylesInjected = true;
      return;
    }
    var style = document.createElement('style');
    style.id = 'qaida-lab-styles';
    style.textContent = [
      '.ql-root {',
      '  --ql-bg: var(--surface, var(--card, #fffdf8));',
      '  --ql-card: var(--card, var(--surface-solid, #ffffff));',
      '  --ql-card-2: var(--surface-2, var(--stage, #f5efe2));',
      '  --ql-text: var(--text, var(--ink, #1f1916));',
      '  --ql-muted: var(--muted, #62564a);',
      '  --ql-ar-ink: var(--arabic, var(--text, #14110f));',
      '  --ql-ur-ink: var(--urdu, var(--text, #221c18));',
      '  --ql-border: var(--border, rgba(133, 98, 28, 0.22));',
      '  --ql-border-sub: var(--border-subtle, rgba(44, 34, 26, 0.10));',
      '  --ql-accent: var(--accent, #0b5545);',
      '  --ql-accent-2: var(--accent-2, #127862);',
      '  --ql-accent-text: var(--accent-text, #ffffff);',
      '  --ql-shadow: var(--shadow, 0 6px 20px rgba(34, 26, 14, 0.08));',
      '  --ql-jawf: #d97706;',
      '  --ql-halq: #0284c7;',
      '  --ql-lisan: #059669;',
      '  --ql-shafatan: #db2777;',
      '  --ql-khayshum: #7c3aed;',
      '  --ql-jawf-soft: rgba(217, 119, 6, 0.14);',
      '  --ql-halq-soft: rgba(2, 132, 199, 0.14);',
      '  --ql-lisan-soft: rgba(5, 150, 105, 0.14);',
      '  --ql-shafatan-soft: rgba(219, 39, 119, 0.14);',
      '  --ql-khayshum-soft: rgba(124, 58, 237, 0.14);',
      '  --ql-svg-bg: rgba(133, 98, 28, 0.05);',
      '  --ql-svg-head: rgba(180, 140, 88, 0.14);',
      '  --ql-svg-stroke: rgba(84, 66, 44, 0.45);',
      '  --ql-svg-tooth: #fffef9;',
      '  --ql-svg-badge: #ffffff;',
      '  --ql-svg-badge-text: #1c1713;',
      '  --ql-svg-band-hot-text: #ffffff;',
      '  max-width: var(--container-max, 1160px);',
      '  margin: 0 auto;',
      '  padding: 10px 12px 28px;',
      '  box-sizing: border-box;',
      '  color: var(--ql-text);',
      '}',
      'html[data-scheme="dark"] .ql-root {',
      '  --ql-bg: var(--surface, rgba(10, 29, 27, 0.88));',
      '  --ql-card: var(--card, #0e2422);',
      '  --ql-card-2: var(--surface-2, #122d2a);',
      '  --ql-text: var(--text, #f3f7f5);',
      '  --ql-muted: var(--muted, #9ab7b0);',
      '  --ql-ar-ink: var(--arabic, #fffcf0);',
      '  --ql-ur-ink: var(--urdu, #f0ebe0);',
      '  --ql-border: var(--border, rgba(228, 184, 91, 0.22));',
      '  --ql-border-sub: var(--border-subtle, rgba(255, 255, 255, 0.09));',
      '  --ql-accent: var(--accent, #e4b85b);',
      '  --ql-accent-2: var(--accent-2, #2dd4bf);',
      '  --ql-accent-text: var(--accent-text, #061413);',
      '  --ql-shadow: var(--shadow, 0 10px 28px rgba(0, 0, 0, 0.36));',
      '  --ql-jawf: #fbbf24;',
      '  --ql-halq: #38bdf8;',
      '  --ql-lisan: #34d399;',
      '  --ql-shafatan: #f472b6;',
      '  --ql-khayshum: #c084fc;',
      '  --ql-jawf-soft: rgba(251, 191, 36, 0.18);',
      '  --ql-halq-soft: rgba(56, 189, 248, 0.18);',
      '  --ql-lisan-soft: rgba(52, 211, 153, 0.18);',
      '  --ql-shafatan-soft: rgba(244, 114, 182, 0.18);',
      '  --ql-khayshum-soft: rgba(192, 132, 252, 0.18);',
      '  --ql-svg-bg: rgba(255, 255, 255, 0.03);',
      '  --ql-svg-head: rgba(148, 184, 176, 0.12);',
      '  --ql-svg-stroke: rgba(226, 236, 232, 0.42);',
      '  --ql-svg-tooth: #eef3f0;',
      '  --ql-svg-badge: #102523;',
      '  --ql-svg-badge-text: #f3f7f5;',
      '  --ql-svg-band-hot-text: #04131c;',
      '}',
      '.ql-root *, .ql-root *::before, .ql-root *::after { box-sizing: border-box; }',
      '.ql-ar {',
      '  font-family: "AlQuran Neo v5x1", serif !important;',
      '  font-weight: normal !important;',
      '  direction: rtl;',
      '  unicode-bidi: isolate;',
      '  letter-spacing: 0 !important;',
      '  font-feature-settings: "kern" 1, "liga" 1, "mark" 1, "mkmk" 1;',
      '  color: var(--ql-ar-ink);',
      '  line-height: 1.85;',
      '}',
      '.ql-ar-inline {',
      '  font-family: "AlQuran Neo v5x1", serif !important;',
      '  font-weight: normal !important;',
      '  direction: rtl;',
      '  unicode-bidi: isolate;',
      '  letter-spacing: 0 !important;',
      '  font-feature-settings: "kern" 1, "liga" 1, "mark" 1, "mkmk" 1;',
      '  font-size: 1.24em;',
      '  line-height: 1.45;',
      '  color: var(--ql-ar-ink);',
      '}',
      '.ql-ur {',
      '  font-family: "Jameel Noori Nastaleeq", serif !important;',
      '  font-weight: normal !important;',
      '  direction: rtl;',
      '  unicode-bidi: isolate;',
      '  line-height: var(--ur-lh, 1.85);',
      '  font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08));',
      '  color: var(--ql-ur-ink);',
      '}',
      '.ql-ur strong, .ql-ur b, strong.ql-ur, h3.ql-ur, h4.ql-ur { font-weight: normal !important; }',
      '.ql-en, .ql-ro {',
      '  direction: ltr;',
      '  unicode-bidi: isolate;',
      '  line-height: 1.56;',
      '  font-size: calc(var(--en-fs, 15px) * 0.96);',
      '}',
      '.ql-badge .ql-ro, .ql-badge .ql-en { font-size: 12px; line-height: 1.28; }',
      '.ql-btn .ql-ro, .ql-btn .ql-en, .ql-chip .ql-ro, .ql-chip .ql-en, .ql-subnav-btn .ql-ro, .ql-subnav-btn .ql-en, .ql-inner-pill .ql-ro, .ql-inner-pill .ql-en, .ql-zone-pill .ql-ro, .ql-zone-pill .ql-en { font-size: 13.5px; line-height: 1.3; }',
      '.ql-muted-txt { color: var(--ql-muted); }',

      /* 4-Pillar Sub-Navigation Strip */
      '.ql-subnav {',
      '  display: flex;',
      '  flex-wrap: nowrap;',
      '  gap: 8px;',
      '  overflow-x: auto;',
      '  padding: 4px 2px 12px;',
      '  margin-bottom: 10px;',
      '  scrollbar-width: none;',
      '  -webkit-overflow-scrolling: touch;',
      '}',
      '.ql-subnav::-webkit-scrollbar { display: none; }',
      '@media (min-width: 720px) { .ql-subnav { flex-wrap: wrap; justify-content: center; } }',
      '.ql-subnav-btn {',
      '  flex: 0 0 auto;',
      '  min-height: 44px;',
      '  padding: 6px 15px;',
      '  border-radius: 999px;',
      '  border: 1px solid var(--ql-border);',
      '  background: var(--ql-card);',
      '  color: var(--ql-text);',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 7px;',
      '  cursor: pointer;',
      '  transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;',
      '  box-shadow: 0 2px 8px rgba(0,0,0,0.04);',
      '}',
      '.ql-subnav-btn:hover { border-color: var(--ql-accent); }',
      '.ql-subnav-btn.is-active {',
      '  background: var(--ql-accent);',
      '  color: var(--ql-accent-text);',
      '  border-color: var(--ql-accent);',
      '  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);',
      '}',
      '.ql-subnav-btn.is-active .ql-ur,',
      '.ql-subnav-btn.is-active .ql-ro,',
      '.ql-subnav-btn.is-active .ql-en { color: var(--ql-accent-text); }',
      '.ql-subnav-btn .msr { font-size: 19px; }',
      '.ql-subnav-btn .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.90); line-height: 1.7; }',

      /* Inner Pillar Segmented Switcher */
      '.ql-inner-pills {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 8px;',
      '  padding: 6px;',
      '  margin-bottom: 14px;',
      '  border-radius: 16px;',
      '  background: var(--ql-card-2);',
      '  border: 1px solid var(--ql-border);',
      '}',
      '.ql-inner-pill {',
      '  flex: 1 1 auto;',
      '  min-height: 42px;',
      '  padding: 6px 14px;',
      '  border-radius: 12px;',
      '  border: 1px solid transparent;',
      '  background: transparent;',
      '  color: var(--ql-text);',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 7px;',
      '  cursor: pointer;',
      '  transition: background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;',
      '}',
      '.ql-inner-pill:hover { background: var(--ql-card); }',
      '.ql-inner-pill.is-active {',
      '  background: var(--ql-card);',
      '  border-color: var(--ql-accent);',
      '  box-shadow: 0 3px 10px rgba(0,0,0,0.08);',
      '  color: var(--ql-accent);',
      '}',
      '.ql-inner-pill.is-active .ql-ur, .ql-inner-pill.is-active .ql-ro, .ql-inner-pill.is-active .ql-en { color: var(--ql-accent); }',
      '.ql-inner-pill .msr { font-size: 18px; }',
      '.ql-inner-pill .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.88); line-height: 1.7; }',

      /* Shared Card & Section Primitives */
      '.ql-card {',
      '  background: var(--ql-card);',
      '  border: 1px solid var(--ql-border);',
      '  border-radius: var(--radius-lg, 18px);',
      '  padding: 16px;',
      '  box-shadow: var(--ql-shadow);',
      '  margin-bottom: 16px;',
      '}',
      '.ql-hero-head {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: flex-start;',
      '  justify-content: space-between;',
      '  gap: 12px;',
      '  margin-bottom: 12px;',
      '}',
      '.ql-sec-title { margin: 0; }',
      '.ql-sec-title .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 1.12); font-weight: normal !important; }',
      '.ql-sec-title .ql-en, .ql-sec-title .ql-ro { font-size: calc(var(--en-fs, 15px) * 1.2); font-weight: 700; }',
      '.ql-actions-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }',
      '.ql-btn {',
      '  min-height: 44px;',
      '  padding: 6px 14px;',
      '  border-radius: 12px;',
      '  border: 1px solid var(--ql-border);',
      '  background: var(--ql-card-2);',
      '  color: var(--ql-text);',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 7px;',
      '  cursor: pointer;',
      '  transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;',
      '}',
      '.ql-btn:hover { border-color: var(--ql-accent); }',
      '.ql-btn:active { transform: scale(0.97); }',
      '.ql-btn-primary {',
      '  background: var(--ql-accent);',
      '  border-color: var(--ql-accent);',
      '  color: var(--ql-accent-text);',
      '}',
      '.ql-btn-primary .ql-ur, .ql-btn-primary .ql-ro, .ql-btn-primary .ql-en { color: var(--ql-accent-text); }',
      '.ql-btn .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.88); line-height: 1.7; }',
      '.ql-btn .msr { font-size: 19px; }',
      '.ql-chip-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }',
      '.ql-chip {',
      '  min-height: 42px;',
      '  padding: 5px 13px;',
      '  border-radius: 999px;',
      '  border: 1px solid var(--ql-border);',
      '  background: var(--ql-card);',
      '  color: var(--ql-text);',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 7px;',
      '  cursor: pointer;',
      '  transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;',
      '}',
      '.ql-chip .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.86); line-height: 1.7; }',
      '.ql-chip.is-active {',
      '  background: var(--ql-accent);',
      '  border-color: var(--ql-accent);',
      '  color: var(--ql-accent-text);',
      '}',
      '.ql-chip.is-active .ql-ur, .ql-chip.is-active .ql-ro, .ql-chip.is-active .ql-en { color: var(--ql-accent-text); }',
      '.ql-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; display: inline-block; }',
      '.ql-badge {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 5px;',
      '  padding: 2px 10px;',
      '  border-radius: 999px;',
      '  border: 1px solid var(--ql-border);',
      '  background: var(--ql-card-2);',
      '  font-size: 0.84rem;',
      '}',
      '.ql-badge .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.78); line-height: 1.65; }',
      '.ql-badge-accent {',
      '  background: var(--ql-accent);',
      '  color: var(--ql-accent-text);',
      '  border-color: var(--ql-accent);',
      '}',
      '.ql-badge-accent .ql-ur, .ql-badge-accent .ql-ro, .ql-badge-accent .ql-en { color: var(--ql-accent-text); }',
      '.ql-badge-heavy {',
      '  border-color: rgba(217, 119, 6, 0.48);',
      '  background: rgba(217, 119, 6, 0.14);',
      '}',
      '.ql-badge-light {',
      '  border-color: rgba(5, 150, 105, 0.36);',
      '  background: rgba(5, 150, 105, 0.11);',
      '}',
      '.is-pulse { animation: qlPulse 0.45s ease; }',
      '@keyframes qlPulse {',
      '  0% { transform: scale(1); }',
      '  40% { transform: scale(1.045); box-shadow: 0 0 0 4px rgba(228, 184, 91, 0.35); }',
      '  100% { transform: scale(1); }',
      '}',

      /* -------- PILLAR 1: 17-POINT MAKHARIJ SVG + UNIFIED 29-LETTER EXPLORER -------- */
      '.ql-zone-pills { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 10px; }',
      '.ql-zone-pill {',
      '  min-height: 42px;',
      '  padding: 5px 12px;',
      '  border-radius: 13px;',
      '  border: 1.5px solid var(--ql-border);',
      '  background: var(--ql-card);',
      '  color: var(--ql-text);',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 7px;',
      '  cursor: pointer;',
      '  transition: border-color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;',
      '}',
      '.ql-zone-pill .ql-ar { font-size: 19px; line-height: 1.4; }',
      '.ql-zone-pill .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.86); line-height: 1.65; }',
      '.ql-zone-pill.is-active {',
      '  border-color: var(--zone-clr, var(--ql-accent));',
      '  background: var(--zone-soft, var(--ql-card-2));',
      '  box-shadow: 0 0 0 2px var(--zone-soft, transparent);',
      '}',
      '.ql-29-grid {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));',
      '  gap: 6px;',
      '  padding-top: 8px;',
      '  border-top: 1px solid var(--ql-border-sub);',
      '}',
      '.ql-29-tile {',
      '  min-height: 46px;',
      '  padding: 3px 2px;',
      '  border-radius: 11px;',
      '  border: 1px solid var(--ql-border);',
      '  background: var(--ql-card-2);',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: center;',
      '  justify-content: center;',
      '  cursor: pointer;',
      '  position: relative;',
      '  transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;',
      '}',
      '.ql-29-tile .ql-ar { font-size: 24px; line-height: 1.4; }',
      '.ql-29-tile-dot { width: 6px; height: 6px; border-radius: 50%; margin-top: -2px; }',
      '.ql-29-tile.is-heavy { border-color: rgba(217, 119, 6, 0.48); }',
      '.ql-29-tile.is-heavy::after {',
      '  content: ""; position: absolute; top: 4px; inset-inline-start: 4px;',
      '  width: 5px; height: 5px; border-radius: 50%; background: var(--warn, #d97706);',
      '}',
      '.ql-29-tile.is-selected {',
      '  background: var(--ql-accent);',
      '  border-color: var(--ql-accent);',
      '  transform: translateY(-2px);',
      '  box-shadow: 0 4px 10px rgba(0,0,0,0.16);',
      '}',
      '.ql-29-tile.is-selected .ql-ar { color: var(--ql-accent-text); }',

      '.ql-mk-layout {',
      '  display: grid;',
      '  grid-template-columns: 1fr;',
      '  gap: 16px;',
      '  align-items: start;',
      '}',
      '@media (min-width: 880px) {',
      '  .ql-mk-layout { grid-template-columns: minmax(350px, 1.08fr) minmax(330px, 1fr); }',
      '  .ql-mk-left {',
      '    position: sticky;',
      '    top: calc(var(--header-h, 64px) + 14px);',
      '    align-self: start;',
      '    max-height: calc(100dvh - var(--header-h, 64px) - 24px);',
      '    overflow-y: auto;',
      '    scrollbar-width: thin;',
      '  }',
      '}',
      '.ql-mk-left { display: flex; flex-direction: column; gap: 14px; }',
      '.ql-svg-stage {',
      '  background: var(--ql-card);',
      '  border: 1px solid var(--ql-border);',
      '  border-radius: var(--radius-lg, 18px);',
      '  padding: 12px;',
      '  box-shadow: var(--ql-shadow);',
      '}',
      '.ql-vt-svg {',
      '  display: block;',
      '  width: 100%;',
      '  max-width: 580px;',
      '  height: auto;',
      '  margin: 0 auto;',
      '  border-radius: 14px;',
      '  background: var(--ql-svg-bg);',
      '}',
      '.ql-svg-zone { cursor: pointer; outline: none; transition: opacity 0.2s ease; }',
      '.ql-svg-zone .ql-zone-fill { opacity: 0.24; transition: opacity 0.2s ease, stroke-width 0.2s ease; }',
      '.ql-svg-zone:hover .ql-zone-fill, .ql-svg-zone:focus-visible .ql-zone-fill { opacity: 0.42; }',
      '.ql-svg-zone.is-active .ql-zone-fill { opacity: 0.50; stroke-width: 2.5; }',
      '.ql-svg-zone .ql-badge-rect { transition: stroke-width 0.2s ease, filter 0.2s ease; }',
      '.ql-svg-zone.is-active .ql-badge-rect { stroke-width: 2.4; filter: drop-shadow(0 3px 8px rgba(0,0,0,0.18)); }',
      '.ql-svg-zone .ql-zone-leader { stroke-width: 1.3; transition: stroke-width 0.2s ease; }',
      '.ql-svg-zone.is-active .ql-zone-leader { stroke-width: 2.2; }',
      '.ql-svg-zone .ql-zone-air { opacity: 0.42; transition: opacity 0.2s ease; }',
      '.ql-svg-zone.is-active .ql-zone-air { opacity: 0.95; }',
      '.ql-throat-band { cursor: pointer; outline: none; }',
      '.ql-throat-band:hover .ql-zone-fill, .ql-throat-band:focus-visible .ql-zone-fill { opacity: 0.62; }',
      '.ql-throat-band.is-hot .ql-zone-fill { opacity: 0.85 !important; stroke-width: 2.8; }',
      '.ql-throat-band-lbl { pointer-events: none; }',
      '.ql-svg-pt-hit { cursor: pointer; outline: none; }',
      '.ql-svg-pt-dot { transition: r 0.18s ease, opacity 0.18s ease; opacity: 0.72; }',
      '.ql-svg-pt-hit:hover .ql-svg-pt-dot, .ql-svg-pt-hit:focus-visible .ql-svg-pt-dot { opacity: 1; }',
      '.ql-svg-pt-hit.is-hot .ql-svg-pt-dot { opacity: 1; }',
      '.ql-tongue-shape { transition: d 0.28s ease, opacity 0.2s ease; }',
      '.ql-istila-echo { transition: opacity 0.24s ease; pointer-events: none; }',
      '.ql-contact-beacon { pointer-events: none; transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1); }',
      '.ql-beacon-ring {',
      '  transform-box: fill-box;',
      '  transform-origin: center center;',
      '  opacity: 0.38;',
      '}',
      '.ql-beacon-ring.is-pulsing {',
      '  animation: qlBeaconPulse 0.85s ease-out 2;',
      '}',
      '@keyframes qlBeaconPulse {',
      '  0% { transform: scale(0.72); opacity: 0.92; }',
      '  100% { transform: scale(2.15); opacity: 0; }',
      '}',
      '.ql-svg-hint { text-align: center; margin-top: 8px; color: var(--ql-muted); }',
      '.ql-svg-hint .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.84); color: var(--ql-muted); }',
      '.ql-svg-hint .ql-ro, .ql-svg-hint .ql-en { font-size: calc(var(--en-fs, 15px) * 0.88); color: var(--ql-muted); }',

      /* Active zone detail panel */
      '.ql-zone-panel {',
      '  background: var(--ql-card);',
      '  border: 1.5px solid var(--zone-clr, var(--ql-border));',
      '  border-radius: var(--radius-lg, 18px);',
      '  padding: 15px;',
      '  box-shadow: var(--ql-shadow);',
      '}',
      '.ql-zone-panel-head {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px 10px;',
      '  padding-bottom: 10px;',
      '  border-bottom: 1px solid var(--ql-border-sub);',
      '  margin-bottom: 10px;',
      '}',
      '.ql-zone-ar-big { font-size: clamp(26px, 4.6vw, 34px); line-height: 1.45; color: var(--zone-clr, var(--ql-ar-ink)); }',

      /* Active point callout (pinned at top of multi-point zone panel) */
      '.ql-active-pt-callout {',
      '  margin-top: 10px;',
      '  padding: 11px 13px;',
      '  border-radius: 14px;',
      '  border: 2px solid var(--zone-clr, var(--ql-accent));',
      '  border-inline-start: 4px solid var(--zone-clr, var(--ql-accent));',
      '  background: var(--zone-soft, var(--ql-card-2));',
      '  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.08);',
      '}',
      '.ql-active-pt-head {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  margin-bottom: 5px;',
      '}',
      '.ql-active-pt-title {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 7px;',
      '  flex: 1;',
      '  min-width: 0;',
      '}',
      '.ql-active-pt-tag {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  padding: 2px 9px;',
      '  border-radius: 999px;',
      '  background: var(--zone-clr, var(--ql-accent));',
      '  color: #ffffff;',
      '  font-size: 0.78rem;',
      '  font-weight: 700;',
      '  flex-shrink: 0;',
      '}',
      '.ql-active-pt-tag .ql-ur { color: #ffffff; font-weight: normal !important; font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.74); line-height: 1.5; }',

      /* Classical points list */
      '.ql-points-list { display: flex; flex-direction: column; gap: 9px; margin-top: 12px; }',
      '.ql-point-card {',
      '  padding: 10px 12px;',
      '  border-radius: 14px;',
      '  border: 1px solid var(--ql-border-sub);',
      '  background: var(--ql-card-2);',
      '  cursor: pointer;',
      '  transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;',
      '}',
      '.ql-point-card:focus-visible { outline: 2px solid var(--zone-clr, var(--ql-accent)); outline-offset: 2px; }',
      '.ql-point-card.is-active {',
      '  border: 2px solid var(--zone-clr, var(--ql-accent));',
      '  border-inline-start: 4px solid var(--zone-clr, var(--ql-accent));',
      '  background: var(--zone-soft, var(--ql-card-2));',
      '  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.08);',
      '}',
      '.ql-point-top {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  margin-bottom: 4px;',
      '}',
      '.ql-point-letters { display: inline-flex; flex-wrap: wrap; gap: 5px; }',
      '.ql-mini-ar-btn {',
      '  min-width: 38px;',
      '  min-height: 38px;',
      '  padding: 2px 9px;',
      '  border-radius: 10px;',
      '  border: 1px solid var(--ql-border);',
      '  background: var(--ql-card);',
      '  cursor: pointer;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  transition: border-color 0.15s ease, background 0.15s ease;',
      '}',
      '.ql-mini-ar-btn .ql-ar { font-size: 20px; line-height: 1.15; }',
      '.ql-mini-ar-btn:hover { border-color: var(--ql-accent); }',
      '.ql-mini-ar-btn.is-selected { background: var(--zone-clr, var(--ql-accent)); border-color: var(--zone-clr, var(--ql-accent)); }',
      '.ql-mini-ar-btn.is-selected .ql-ar { color: #ffffff; }',

      /* Unified Letter Inspector */
      '.ql-inspector {',
      '  padding: 14px;',
      '  border-radius: var(--radius-lg, 18px);',
      '  border: 1px solid var(--ql-border);',
      '  background: var(--ql-card);',
      '  box-shadow: var(--ql-shadow);',
      '  display: grid;',
      '  grid-template-columns: 1fr;',
      '  gap: 12px;',
      '}',
      '@media (min-width: 560px) {',
      '  .ql-inspector { grid-template-columns: auto 1fr; align-items: start; }',
      '}',
      '.ql-insp-side { display: flex; flex-direction: column; align-items: center; gap: 8px; }',
      '.ql-insp-glyph {',
      '  min-width: 96px;',
      '  min-height: 92px;',
      '  border-radius: 16px;',
      '  border: 1.5px solid var(--zone-clr, var(--ql-accent));',
      '  background: var(--ql-card-2);',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: 6px 14px;',
      '  cursor: pointer;',
      '}',
      '.ql-insp-glyph .ql-ar { font-size: 44px; line-height: 1.4; }',
      '.ql-forms-grid {',
      '  display: grid;',
      '  grid-template-columns: repeat(4, minmax(0, 1fr));',
      '  gap: 7px;',
      '  margin: 10px 0;',
      '}',
      '.ql-form-box {',
      '  background: var(--ql-card-2);',
      '  border: 1px solid var(--ql-border-sub);',
      '  border-radius: 11px;',
      '  padding: 5px 4px;',
      '  text-align: center;',
      '}',
      '.ql-form-box .ql-ar { font-size: 26px; line-height: 1.5; display: block; }',
      '.ql-form-box-lbl .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.72); color: var(--ql-muted); line-height: 1.5; }',
      '.ql-form-box-lbl .ql-en, .ql-form-box-lbl .ql-ro { font-size: 11px; color: var(--ql-muted); }',

      /* -------- PILLAR 2: CONTRASTS SOUND LAB -------- */
      '.ql-hl-strip { display: grid; grid-template-columns: 1fr; gap: 12px; }',
      '@media (min-width: 740px) { .ql-hl-strip { grid-template-columns: 1fr 1fr; } }',
      '.ql-hl-box {',
      '  padding: 14px;',
      '  border-radius: 16px;',
      '  border: 1px solid var(--ql-border);',
      '  background: var(--ql-card-2);',
      '}',
      '.ql-hl-box.is-heavy { border-color: rgba(217, 119, 6, 0.45); background: rgba(217, 119, 6, 0.09); }',
      '.ql-hl-box.is-light { border-color: rgba(5, 150, 105, 0.35); background: rgba(5, 150, 105, 0.08); }',
      '.ql-hl-letters { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }',
      '.ql-contrast-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }',
      '@media (min-width: 720px) { .ql-contrast-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
      '.ql-contrast-card {',
      '  background: var(--ql-card);',
      '  border: 1px solid var(--ql-border);',
      '  border-radius: var(--radius-lg, 18px);',
      '  padding: 15px;',
      '  box-shadow: var(--ql-shadow);',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 12px;',
      '}',
      '.ql-contrast-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }',
      '.ql-contrast-letters { display: grid; grid-template-columns: repeat(auto-fit, minmax(76px, 1fr)); gap: 8px; }',
      '.ql-contrast-letter {',
      '  min-height: 90px;',
      '  padding: 10px 8px;',
      '  border-radius: 16px;',
      '  border: 1.5px solid var(--ql-border);',
      '  background: var(--ql-card-2);',
      '  color: var(--ql-text);',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 3px;',
      '  cursor: pointer;',
      '  transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;',
      '}',
      '.ql-contrast-letter:hover { border-color: var(--ql-accent); }',
      '.ql-contrast-letter.is-heavy { border-color: rgba(217, 119, 6, 0.45); }',
      '.ql-contrast-letter.is-playing {',
      '  border-color: var(--ql-accent);',
      '  background: var(--ql-accent);',
      '  color: var(--ql-accent-text);',
      '  transform: scale(1.03);',
      '  box-shadow: 0 6px 18px rgba(0,0,0,0.2);',
      '}',
      '.ql-contrast-letter.is-playing .ql-ar,',
      '.ql-contrast-letter.is-playing .ql-ur,',
      '.ql-contrast-letter.is-playing .ql-ro,',
      '.ql-contrast-letter.is-playing .ql-en { color: var(--ql-accent-text); }',
      '.ql-contrast-letter .ql-ar { font-size: 38px; line-height: 1.4; }',

      /* -------- PILLAR 3: TAJWEED DIAGRAMS + RASM + WAQF -------- */
      '.ql-diagrams-stack { display: flex; flex-direction: column; gap: 14px; margin-bottom: 16px; }',
      '.ql-diagram-block {',
      '  background: var(--ql-card);',
      '  border: 1px solid var(--ql-border);',
      '  border-radius: var(--radius-lg, 18px);',
      '  padding: 14px;',
      '  box-shadow: var(--ql-shadow);',
      '}',
      '.ql-diagram-head {',
      '  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px;',
      '}',
      '.ql-tj-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }',
      '@media (min-width: 720px) { .ql-tj-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
      '.ql-tj-card {',
      '  background: var(--ql-card);',
      '  border: 1px solid var(--ql-border);',
      '  border-top: 4px solid var(--tj-clr, var(--ql-accent));',
      '  border-radius: var(--radius-lg, 16px);',
      '  padding: 14px;',
      '  box-shadow: var(--ql-shadow);',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 8px;',
      '}',
      '.ql-tj-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px 10px; }',
      '.ql-tj-swatch { width: 14px; height: 14px; border-radius: 50%; flex-shrink: 0; margin-top: 6px; }',
      '.ql-tj-samples {',
      '  display: flex; flex-wrap: wrap; gap: 8px; direction: rtl; align-items: center;',
      '  padding: 8px 10px; border-radius: 14px; border: 1px solid var(--ql-border-sub); background: var(--ql-card-2);',
      '}',
      '.ql-tj-word-chip {',
      '  min-height: 46px; padding: 4px 12px; border-radius: 12px; border: 1px solid var(--ql-border);',
      '  background: var(--ql-card); color: var(--ql-text); display: inline-flex; align-items: center; gap: 6px;',
      '  cursor: pointer; transition: border-color 0.15s ease, transform 0.15s ease;',
      '}',
      '.ql-tj-word-chip:hover { border-color: var(--tj-clr, var(--ql-accent)); transform: translateY(-1px); }',
      '.ql-tj-word-chip .ql-tj-sample { font-size: clamp(22px, 4.2vw, 28px); line-height: 1.7; }',
      '.ql-tj-word-chip .ql-tj-chip-ico { font-size: 18px; color: var(--tj-clr, var(--ql-accent)); }',
      '.ql-tj-sample .tj-ghunnah { color: var(--tj-ghunnah, #b45309); }',
      '.ql-tj-sample .tj-idgham-ghunnah { color: var(--tj-idgham-ghunnah, #6d28d9); }',
      '.ql-tj-sample .tj-ikhfa { color: var(--tj-ikhfa, #be185d); }',
      '.ql-tj-sample .tj-iqlab { color: var(--tj-iqlab, #047857); }',
      '.ql-tj-sample .tj-qalqalah { color: var(--tj-qalqalah, #0369a1); }',
      '.ql-tj-sample .tj-madd-oblig { color: var(--tj-madd-oblig, #b91c1c); }',
      '.ql-tj-sample .tj-madd-jaiz { color: var(--tj-madd-jaiz, #d97706); }',
      '.ql-tj-sample .tj-silent { color: var(--tj-silent, #64748b); opacity: 0.72; }',

      /* Rasm-ul-Khat explorer */
      '.ql-search-wrap { position: relative; margin-bottom: 12px; }',
      '.ql-search-input {',
      '  width: 100%; min-height: 46px; padding-block: 8px; padding-inline-start: 42px; padding-inline-end: 16px;',
      '  border-radius: 14px; border: 1.5px solid var(--ql-border); background: var(--ql-card-2);',
      '  color: var(--ql-text); font-size: 16px; outline: none;',
      '}',
      '.ql-search-input:focus { border-color: var(--ql-accent); }',
      '.ql-search-ico { position: absolute; top: 50%; left: 13px; transform: translateY(-50%); color: var(--ql-muted); pointer-events: none; }',
      'html[dir="rtl"] .ql-search-ico { left: auto; right: 13px; }',
      '.ql-rasm-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }',
      '@media (min-width: 640px) { .ql-rasm-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
      '@media (min-width: 980px) { .ql-rasm-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }',
      '.ql-rasm-card {',
      '  background: var(--ql-card); border: 1px solid var(--ql-border); border-radius: 16px; padding: 13px;',
      '  display: flex; flex-direction: column; gap: 10px; cursor: pointer;',
      '  transition: border-color 0.16s ease, transform 0.16s ease;',
      '}',
      '.ql-rasm-card:hover { border-color: var(--ql-accent); transform: translateY(-1px); }',
      '.ql-rasm-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }',
      '.ql-rasm-pair { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 8px; }',
      '.ql-rasm-box { background: var(--ql-card-2); border: 1px solid var(--ql-border-sub); border-radius: 12px; padding: 8px 6px; text-align: center; }',
      '.ql-rasm-box.is-read { border-color: rgba(5, 150, 105, 0.38); }',
      '.ql-rasm-box .ql-ar { font-size: clamp(22px, 4.2vw, 27px); line-height: 1.7; display: block; }',
      '.ql-rasm-lbl .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.72); color: var(--ql-muted); line-height: 1.5; }',
      '.ql-rasm-lbl .ql-en, .ql-rasm-lbl .ql-ro { font-size: 11px; color: var(--ql-muted); }',
      '.ql-rasm-arrow { color: var(--ql-accent); font-size: 20px; }',
      '.ql-rasm-ref { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding-top: 4px; border-top: 1px solid var(--ql-border-sub); }',
      '.ql-rasm-ref-txt { color: var(--ql-muted); font-size: calc(var(--en-fs, 15px) * 0.86); }',
      '.ql-rasm-ref-txt.ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.82); color: var(--ql-muted); }',

      /* Waqf 16 signs with Stop-Light Signal Icons */
      '.ql-waqf-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }',
      '@media (min-width: 580px) { .ql-waqf-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
      '@media (min-width: 960px) { .ql-waqf-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }',
      '.ql-waqf-card {',
      '  background: var(--ql-card); border: 1px solid var(--ql-border); border-radius: 16px; padding: 14px;',
      '  box-shadow: var(--ql-shadow); display: flex; gap: 12px; align-items: flex-start;',
      '}',
      '.ql-waqf-sign-col { display: flex; flex-direction: column; align-items: center; gap: 6px; flex-shrink: 0; }',
      '.ql-waqf-sign {',
      '  min-width: 66px; min-height: 62px; border-radius: 15px;',
      '  border: 1.5px solid var(--waqf-clr, var(--ql-border));',
      '  background: var(--waqf-soft, var(--ql-card-2));',
      '  display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4px 6px;',
      '}',
      '.ql-waqf-sign .ql-ar { font-size: 28px; line-height: 1.35; }',
      '.ql-waqf-sign-stack { display: flex; flex-direction: column; align-items: center; line-height: 1.1; }',
      '.ql-waqf-sign-stack .ql-ar { font-size: 22px; line-height: 1.25; }',
      '.ql-waqf-cat-stop { --waqf-clr: var(--ok, #059669); --waqf-soft: rgba(5, 150, 105, 0.12); }',
      '.ql-waqf-cat-continue { --waqf-clr: var(--warn, #d97706); --waqf-soft: rgba(217, 119, 6, 0.12); }',
      '.ql-waqf-cat-special { --waqf-clr: var(--tj-idgham-ghunnah, #7c3aed); --waqf-soft: rgba(124, 58, 237, 0.12); }',
      '.ql-stacked-svg-wrap { flex-shrink: 0; }',

      /* -------- PILLAR 4: HARDOI HANDBOOK & VIDEOS -------- */
      '.ql-dua-banner {',
      '  text-align: center; padding: 12px 16px; border-radius: 14px; border: 1px solid var(--ql-border);',
      '  background: var(--ql-card-2); margin-bottom: 14px; cursor: pointer;',
      '}',
      '.ql-dua-banner .ql-ar { font-size: clamp(23px, 4.6vw, 30px); line-height: 1.85; }',
      '.ql-prose-list { display: flex; flex-direction: column; gap: 10px; }',
      '.ql-prose-p { margin: 0; padding: 10px 14px; border-radius: 12px; background: var(--ql-card-2); border-inline-start: 3px solid var(--ql-accent); }',
      '.ql-sig-box { margin-top: 12px; padding: 12px 14px; border-radius: 14px; border: 1px dashed var(--ql-border); background: var(--ql-card-2); text-align: center; }',
      '.ql-hb-list { display: flex; flex-direction: column; gap: 10px; margin: 10px 0; padding: 0; list-style: none; }',
      '.ql-hb-list li { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border-radius: 12px; background: var(--ql-card-2); }',
      '.ql-hb-num {',
      '  min-width: 30px; height: 30px; border-radius: 999px; background: var(--ql-accent); color: var(--ql-accent-text);',
      '  display: inline-flex; align-items: center; justify-content: center; font-weight: 600; flex-shrink: 0; margin-top: 5px;',
      '}',
      'html[data-lang="ur"] .ql-hb-num { font-weight: normal; }',
      '.ql-acc-list { display: flex; flex-direction: column; gap: 10px; }',
      '.ql-acc-item { background: var(--ql-card); border: 1px solid var(--ql-border); border-radius: 16px; overflow: hidden; box-shadow: var(--ql-shadow); }',
      '.ql-acc-head {',
      '  width: 100%; min-height: 54px; padding: 12px 15px; border: 0; background: transparent; color: var(--ql-text);',
      '  display: flex; align-items: center; justify-content: space-between; gap: 10px; cursor: pointer; text-align: start;',
      '}',
      '.ql-acc-head:hover { background: var(--ql-card-2); }',
      '.ql-acc-body { padding: 0 15px 15px; border-top: 1px solid var(--ql-border-sub); }',
      '.ql-acc-body[hidden] { display: none; }',
      '.ql-acc-point { padding: 10px 0; border-bottom: 1px solid var(--ql-border-sub); }',
      '.ql-acc-point:last-of-type { border-bottom: 0; }',
      '.ql-mk-note-row { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 10px; padding: 9px 12px; border-radius: 12px; background: var(--ql-card-2); margin-top: 8px; }',
      '.ql-ex-chips { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; }',
      '.ql-ex-chip { min-height: 40px; padding: 4px 12px; border-radius: 11px; border: 1px solid var(--ql-border); background: var(--ql-card-2); cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }',
      '.ql-ex-chip:hover { border-color: var(--ql-accent); }',
      '.ql-ex-chip .ql-ar { font-size: 21px; line-height: 1.5; }',
      '.ql-rule-callout { margin-top: 10px; padding: 12px 14px; border-radius: 14px; border: 1px solid rgba(217, 119, 6, 0.45); background: rgba(217, 119, 6, 0.10); }',
      '.ql-footnote-box { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 16px; border: 1.5px solid var(--ql-border); background: var(--ql-card); margin-top: 14px; }',
      '.ql-video-host { margin-top: 12px; }',

      '@media (max-width: 480px) {',
      '  .ql-subnav { gap: 5px; padding: 4px 0 10px; }',
      '  .ql-subnav-btn { flex: 1 1 0; min-width: 0; justify-content: center; padding: 5px 6px; gap: 4px; white-space: nowrap; }',
      '  .ql-subnav-btn .msr { font-size: 16px; }',
      '  .ql-subnav-btn .ql-ro, .ql-subnav-btn .ql-en { font-size: 12px; }',
      '  .ql-subnav-btn .ql-ur { font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.80); line-height: 1.55; }',
      '}',
      '@media (max-width: 430px) {',
      '  .ql-root { padding: 8px 6px 24px; }',
      '  .ql-card { padding: 12px; }',
      '  .ql-btn { max-width: 100%; white-space: normal; text-align: center; }',
      '  .ql-zone-pill { max-width: 100%; padding: 6px 10px; }',
      '  .ql-rasm-pair { grid-template-columns: 1fr; gap: 6px; }',
      '  .ql-rasm-arrow { transform: rotate(90deg); justify-self: center; }',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  .ql-beacon-ring, .is-pulse { animation: none !important; }',
      '  .ql-contact-beacon, .ql-tongue-shape, .ql-svg-zone, .ql-subnav-btn, .ql-inner-pill { transition: none !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
    state.stylesInjected = true;
  }

  /* ------------------------------------------------------------------------
     4-PILLAR SUB-NAVIGATION BAR
     ------------------------------------------------------------------------ */
  function renderSubNav() {
    var activePillar = getActivePillar();
    var items = [
      {
        id: 'makharij', icon: 'record_voice_over',
        ur: 'مخارج', ro: 'Makharij', en: 'Makharij',
        fullUr: 'مخارج الحروف (۱۷ مخارج)', fullRo: 'Makharij-ul-Huroof (17 Points)', fullEn: 'Makharij (17 Articulation Points)'
      },
      {
        id: 'contrasts', icon: 'compare_arrows',
        ur: 'مشابہ', ro: 'Awaaz', en: 'Sounds',
        fullUr: 'مشابہ حروف کی آوازوں کا فرق', fullRo: 'Mushabih Huroof (Sound Lab)', fullEn: 'Similar Letters Sound Lab'
      },
      {
        id: 'tajweed', icon: 'palette',
        ur: 'تجوید', ro: 'Tajweed', en: 'Tajweed',
        fullUr: 'تجوید، رسم الخط اور وقف', fullRo: 'Tajweed, Rasm-ul-Khat o Waqf', fullEn: 'Tajweed, Orthography & Waqf'
      },
      {
        id: 'handbook', icon: 'menu_book',
        ur: 'ہدایت', ro: 'Hidayat', en: 'Guides',
        fullUr: 'رہنمائے معلم، ہدایات اور ویڈیوز', fullRo: 'Hardoi Handbook, Hidayat o Videos', fullEn: 'Hardoi Handbook, Guides & Videos'
      }
    ];
    var navLabel = plainT('مخارج و تجوید کے حصے', 'Makharij o Tajweed ke Hisse', 'Makharij and Tajweed sections');
    var html = '<nav class="ql-subnav" role="tablist" aria-label="' + esc(navLabel) + '">';
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var active = activePillar === it.id;
      var fullTitle = plainT(it.fullUr, it.fullRo, it.fullEn);
      html += (
        '<button type="button" class="ql-subnav-btn' + (active ? ' is-active' : '') + '"' +
        ' role="tab" aria-selected="' + (active ? 'true' : 'false') + '"' +
        ' aria-label="' + esc(fullTitle) + '" title="' + esc(fullTitle) + '"' +
        ' data-ql-action="set-subview" data-subview="' + it.id + '">' +
        '<span class="msr" aria-hidden="true">' + it.icon + '</span>' +
        biInline(it.ur, it.ro, it.en) +
        '</button>'
      );
    }
    html += '</nav>';
    return html;
  }

  /* ------------------------------------------------------------------------
     PILLAR 1: EXACT 17-POINT VOCAL TRACT SVG + INSETS + UNIFIED 29-LETTER EXPLORER
     ------------------------------------------------------------------------ */
  function renderCornerInsetSvg(insetKey) {
    if (!insetKey) return '';
    var lang = getLang();
    var fontSub = lang === 'ur'
      ? 'font-family="\'Jameel Noori Nastaleeq\', serif" font-weight="normal" font-size="11.5" direction="rtl" unicode-bidi="isolate"'
      : 'font-family="\'Inter\', system-ui, sans-serif" font-weight="600" font-size="9.2" direction="ltr"';

    /* P8 (ض) or P9 (ل): 126x126 Top-Down Upper Dental Arch & Tongue Edge Inset */
    if (insetKey === 'p8' || insetKey === 'p9') {
      var isDad = insetKey === 'p8';
      var titleTxt = isDad
        ? plainT('ض: زبان کی کروٹ + داڑھیں', 'ض: Karwat + Daarhein', 'ض: Side + Upper Molars')
        : plainT('ل: اگلے کنارے + مسوڑھے', 'ل: Agle Kinare + Gums', 'ل: Front Edges + Gums');
      return (
        '<g transform="translate(10,10)">' +
        '<rect x="0" y="0" width="126" height="126" rx="14" fill="var(--ql-svg-badge)" stroke="var(--ql-lisan)" stroke-width="1.8"/>' +
        '<text x="63" y="17" text-anchor="middle" ' + fontSub + ' fill="var(--ql-lisan)">' + svgLatinText(titleTxt, 12.5) + '</text>' +
        /* Top-down Upper Dental Arch U-shape */
        '<path d="M 28 96 C 26 52, 38 30, 63 30 C 88 30, 100 52, 98 96" fill="none" stroke="var(--ql-svg-stroke)" stroke-width="11" stroke-linecap="round" opacity="0.22"/>' +
        /* Individual Teeth Markers along U-arch */
        '<g fill="var(--ql-svg-tooth)" stroke="var(--ql-svg-stroke)" stroke-width="1">' +
        /* 4 Front Incisors */
        '<rect x="52" y="25" width="9" height="8" rx="3"/>' +
        '<rect x="64" y="25" width="9" height="8" rx="3"/>' +
        '<rect x="42" y="29" width="8" height="8" rx="3"/>' +
        '<rect x="75" y="29" width="8" height="8" rx="3"/>' +
        /* Canines & Premolars */
        '<rect x="33" y="38" width="8" height="9" rx="3"/>' +
        '<rect x="84" y="38" width="8" height="9" rx="3"/>' +
        '<rect x="27" y="50" width="9" height="10" rx="3"/>' +
        '<rect x="89" y="50" width="9" height="10" rx="3"/>' +
        /* Upper Molars (Adras Ulya) */
        '<rect x="23" y="64" width="10" height="13" rx="3.5"/>' +
        '<rect x="92" y="64" width="10" height="13" rx="3.5"/>' +
        '<rect x="23" y="80" width="10" height="14" rx="3.5"/>' +
        '<rect x="92" y="80" width="10" height="14" rx="3.5"/>' +
        '</g>' +
        /* Stylized Top-Down Tongue */
        '<path d="M 41 102 C 39 68, 46 44, 63 42 C 80 44, 87 68, 85 102 Z" fill="var(--ql-lisan)" fill-opacity="0.24" stroke="var(--ql-lisan)" stroke-width="1.3"/>' +
        /* Contact Highlight: Molars (P8) vs Front Premolar Horseshoe (P9) */
        (isDad
          ? (
            '<path d="M 35 64 C 34 75, 34 86, 36 94" fill="none" stroke="var(--ql-lisan)" stroke-width="4.5" stroke-linecap="round"/>' +
            '<path d="M 91 64 C 92 75, 92 86, 90 94" fill="none" stroke="var(--ql-lisan)" stroke-width="4.5" stroke-linecap="round"/>' +
            '<path d="M 48 78 L 38 78 M 78 78 L 88 78" stroke="var(--warn, #d97706)" stroke-width="1.8" stroke-linecap="round"/>'
          )
          : (
            '<path d="M 36 58 C 36 39, 47 34, 63 34 C 79 34, 90 39, 90 58" fill="none" stroke="var(--ql-lisan)" stroke-width="4.5" stroke-linecap="round"/>'
          )) +
        '<text x="63" y="82" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="23" fill="var(--ql-lisan)">' + (isDad ? 'ض' : 'ل') + '</text>' +
        '<text x="63" y="118" text-anchor="middle" ' + fontSub + ' fill="var(--ql-muted)">' + esc(plainT('اوپری دانتوں کا نقشہ', 'Oopri Daant (Top View)', 'Upper Arch (Top View)')) + '</text>' +
        '</g>'
      );
    }

    /* P15 (ف): Upper Front Incisors on Inner Lower Lip */
    if (insetKey === 'p15') {
      return (
        '<g transform="translate(10,10)">' +
        '<rect x="0" y="0" width="126" height="112" rx="14" fill="var(--ql-svg-badge)" stroke="var(--ql-shafatan)" stroke-width="1.8"/>' +
        '<text x="63" y="17" text-anchor="middle" ' + fontSub + ' fill="var(--ql-shafatan)">' + svgLatinText(plainT('ف: دانت + نچلا ہونٹ', 'ف: Daant + Nichla Honth', 'ف: Teeth + Lower Lip'), 12.5) + '</text>' +
        /* Upper lip & incisors */
        '<path d="M 24 44 Q 63 30 102 44" fill="none" stroke="var(--ql-shafatan)" stroke-width="3" stroke-linecap="round" opacity="0.55"/>' +
        '<rect x="52" y="42" width="10" height="18" rx="3" fill="var(--ql-svg-tooth)" stroke="var(--ql-svg-stroke)" stroke-width="1.3"/>' +
        '<rect x="64" y="42" width="10" height="18" rx="3" fill="var(--ql-svg-tooth)" stroke="var(--ql-svg-stroke)" stroke-width="1.3"/>' +
        /* Lower lip pressed under upper incisors */
        '<path d="M 24 66 Q 63 54 102 66 Q 63 82 24 66 Z" fill="var(--ql-shafatan)" fill-opacity="0.32" stroke="var(--ql-shafatan)" stroke-width="1.8"/>' +
        /* Contact glowing dot & airflow */
        '<circle cx="63" cy="60" r="4.5" fill="var(--ql-shafatan)"/>' +
        '<path d="M 80 62 L 96 62 M 92 58 L 97 62 L 92 66" fill="none" stroke="var(--ql-shafatan)" stroke-width="1.6" stroke-linecap="round"/>' +
        '<text x="63" y="100" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="22" fill="var(--ql-shafatan)">ف</text>' +
        '</g>'
      );
    }

    /* P16 (ب / م / و): Dynamic Lip-Shape Micro-Inset */
    var ch = insetKey.split('-')[1] || 'ب';
    var lipTitle = ch === 'ب'
      ? plainT('ب: ہونٹوں کا تر حصہ', 'ب: Tar Hissa (Pressed)', 'ب: Wet Lips Pressed')
      : (ch === 'م'
        ? plainT('م: ہونٹ بند + ناک کی گونج', 'م: Band + Nasal Dot', 'م: Closed + Nasal Hum')
        : plainT('و: دونوں ہونٹ گول (O)', 'و: Honth Gol (Rounded)', 'و: Rounded O Lips'));

    var lipGraphic = '';
    if (ch === 'ب') {
      lipGraphic = (
        '<path d="M 24 58 Q 44 42 63 48 Q 82 42 102 58 Q 82 74 63 72 Q 44 74 24 58 Z" fill="var(--ql-shafatan)" fill-opacity="0.30" stroke="var(--ql-shafatan)" stroke-width="1.8"/>' +
        '<line x1="28" y1="58" x2="98" y2="58" stroke="var(--ql-shafatan)" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M 48 40 Q 63 32 78 40 M 48 77 Q 63 85 78 77" fill="none" stroke="var(--ql-shafatan)" stroke-width="1.4" stroke-dasharray="3 2"/>'
      );
    } else if (ch === 'م') {
      lipGraphic = (
        '<path d="M 26 60 Q 44 47 63 52 Q 82 47 100 60 Q 82 73 63 71 Q 44 73 26 60 Z" fill="var(--ql-shafatan)" fill-opacity="0.26" stroke="var(--ql-shafatan)" stroke-width="1.7"/>' +
        '<line x1="30" y1="60" x2="96" y2="60" stroke="var(--ql-shafatan)" stroke-width="2.2" stroke-linecap="round"/>' +
        '<circle cx="63" cy="36" r="5" fill="var(--ql-khayshum)"/>' +
        '<path d="M 50 36 Q 63 26 76 36" fill="none" stroke="var(--ql-khayshum)" stroke-width="1.6" stroke-linecap="round"/>'
      );
    } else {
      lipGraphic = (
        '<ellipse cx="63" cy="58" rx="22" ry="20" fill="var(--ql-shafatan)" fill-opacity="0.26" stroke="var(--ql-shafatan)" stroke-width="2.2"/>' +
        '<ellipse cx="63" cy="58" rx="10" ry="9" fill="var(--ql-svg-badge)" stroke="var(--ql-shafatan)" stroke-width="1.6"/>' +
        '<circle cx="63" cy="58" r="3" fill="var(--ql-shafatan)" opacity="0.6"/>'
      );
    }

    return (
      '<g transform="translate(10,10)">' +
      '<rect x="0" y="0" width="126" height="112" rx="14" fill="var(--ql-svg-badge)" stroke="var(--ql-shafatan)" stroke-width="1.8"/>' +
      '<text x="63" y="17" text-anchor="middle" ' + fontSub + ' fill="var(--ql-shafatan)">' + svgLatinText(lipTitle, 12.5) + '</text>' +
      lipGraphic +
      '<text x="63" y="102" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="22" fill="var(--ql-shafatan)">' + ch + '</text>' +
      '</g>'
    );
  }

  function renderVocalTractSvg() {
    var lang = getLang();
    var az = state.activeZone;
    var ap = state.activePointId || 1;
    var heavy = isActiveHeavy();
    var insetKey = getCurrentInsetKey();
    state.renderedInsetKey = insetKey;

    svgUid += 1;
    var defPrefix = 'qlvt_' + svgUid;

    function badgeLabel(zoneId, arText) {
      var zm = ZONE_META[zoneId];
      if (lang === 'ur') {
        return {
          ar: arText,
          sub: zm.shortUr,
          font: "'Jameel Noori Nastaleeq', serif",
          size: 14,
          dirAttrs: ' font-weight="normal" direction="rtl" unicode-bidi="isolate"'
        };
      }
      if (lang === 'ro') {
        return {
          ar: arText,
          sub: zm.shortRo,
          font: 'system-ui, -apple-system, sans-serif',
          size: 11.2,
          dirAttrs: ' font-weight="600" direction="ltr"'
        };
      }
      return {
        ar: arText,
        sub: zm.shortEn,
        font: 'system-ui, -apple-system, sans-serif',
        size: 11.2,
        dirAttrs: ' font-weight="600" direction="ltr"'
      };
    }

    var khLbl = badgeLabel('khayshum', 'الْخَیْشُوْمُ');
    var jwLbl = badgeLabel('jawf', 'الْجَوْفُ');
    var lsLbl = badgeLabel('lisan', 'اللِّسَانُ');
    var hqLbl = badgeLabel('halq', 'الْحَلْقُ');
    var shLbl = badgeLabel('shafatan', 'الشَّفَتَانِ');

    var halqAdnaHot = (az === 'halq' && ap === 4);
    var halqWasatHot = (az === 'halq' && ap === 3);
    var halqAqsaHot = (az === 'halq' && ap === 2);

    var svgTitle = plainT(
      'انسانی آواز کے ۱۷ مخارج کا تفصیلی نقشہ',
      'Insaani Aawaz ke 17 Makharij ka Tafseeli Naqsha',
      'Interactive 17-Point Human Vocal Tract Diagram'
    );

    var bandStroke = ' stroke="var(--ql-svg-badge)" stroke-width="2.4" paint-order="stroke"';
    var adnaFill = halqAdnaHot ? 'var(--ql-svg-band-hot-text)' : 'var(--ql-svg-badge-text)';
    var wasatFill = halqWasatHot ? 'var(--ql-svg-band-hot-text)' : 'var(--ql-svg-badge-text)';
    var aqsaFill = halqAqsaHot ? 'var(--ql-svg-band-hot-text)' : 'var(--ql-svg-badge-text)';

    /* Render exact clickable P5..P14 tongue points */
    var tonguePtsHtml = '';
    for (var pid = 5; pid <= 14; pid++) {
      var pc = POINT_COORDS[pid];
      var isHot = ap === pid;
      tonguePtsHtml += (
        '<g class="ql-svg-pt-hit' + (isHot ? ' is-hot' : '') + '" data-ql-action="select-point" data-zone="lisan" data-point="' + pid + '" tabindex="0" role="button" aria-pressed="' + (isHot ? 'true' : 'false') + '" aria-label="' + esc('P' + pid + ' (' + pc.letters + ')') + '">' +
        '<circle cx="' + pc.x + '" cy="' + pc.y + '" r="9" fill="transparent"/>' +
        '<circle class="ql-svg-pt-dot" cx="' + pc.x + '" cy="' + pc.y + '" r="' + (isHot ? '6.2' : '3.8') + '" fill="var(--ql-lisan)" stroke="#ffffff" stroke-width="1.4"/>' +
        '</g>'
      );
    }

    var activeCoord = POINT_COORDS[ap] || POINT_COORDS[1];
    var beaconClr = 'var(--ql-' + activeCoord.zone + ')';
    var beaconText = lang === 'ur' ? numLabel(ap) : ('P' + ap);

    return (
      '<div class="ql-svg-stage">' +
      '<svg class="ql-vt-svg" viewBox="0 0 580 420" role="img" aria-label="' + esc(svgTitle) + '">' +
      '<defs>' +
      '<radialGradient id="' + defPrefix + '_jawf" cx="46%" cy="48%" r="55%">' +
      '<stop offset="0%" stop-color="var(--ql-jawf)" stop-opacity="0.86"/>' +
      '<stop offset="100%" stop-color="var(--ql-jawf)" stop-opacity="0.14"/>' +
      '</radialGradient>' +
      '<radialGradient id="' + defPrefix + '_echo" cx="50%" cy="45%" r="55%">' +
      '<stop offset="0%" stop-color="var(--warn, #d97706)" stop-opacity="0.34"/>' +
      '<stop offset="100%" stop-color="var(--warn, #d97706)" stop-opacity="0"/>' +
      '</radialGradient>' +
      '</defs>' +

      /* Faceless Educational Anatomical Profile Silhouette */
      '<path d="M 244 26 C 176 28, 138 66, 128 112 C 122 132, 108 145, 98 156 C 94 162, 102 172, 120 173 L 122 186 C 110 191, 108 202, 118 209 C 110 216, 110 230, 122 238 C 122 252, 124 268, 136 278 C 154 292, 188 294, 214 296 C 222 326, 222 362, 216 398 L 368 398 C 360 356, 356 320, 360 296 C 392 268, 412 222, 412 162 C 412 86, 344 24, 244 26 Z"' +
      ' fill="var(--ql-svg-head)" stroke="var(--ql-svg-stroke)" stroke-width="2" stroke-linejoin="round"/>' +

      /* ANATOMICAL MICRO-LANDMARKS */
      /* Hard Palate Bone Arch + Alveolar Ridge Bump */
      '<path d="M 136 187 Q 146 181 154 185 C 174 165, 220 158, 250 168" fill="none" stroke="var(--ql-svg-stroke)" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M 148 179 C 174 159, 218 152, 248 162" fill="none" stroke="var(--ql-svg-stroke)" stroke-width="1" stroke-dasharray="3 3" opacity="0.65"/>' +
      /* Soft Palate & Uvula */
      '<path d="M 250 168 C 272 172, 286 184, 290 202 C 292 210, 284 214, 279 206 C 276 198, 270 190, 258 184" fill="var(--ql-svg-head)" stroke="var(--ql-svg-stroke)" stroke-width="1.8" stroke-linecap="round"/>' +
      /* Pharynx Rear Wall & Trachea */
      '<path d="M 314 146 C 322 198, 322 292, 318 396" fill="none" stroke="var(--ql-svg-stroke)" stroke-width="1.6"/>' +
      '<path d="M 268 274 C 266 312, 266 352, 264 396" fill="none" stroke="var(--ql-svg-stroke)" stroke-width="1.6"/>' +
      /* Epiglottis (Middle Throat Landmark - P3) */
      '<path d="M 273 306 C 278 294, 282 287, 279 282" fill="none" stroke="var(--ql-svg-stroke)" stroke-width="2.2" stroke-linecap="round"/>' +
      /* Vocal Cords / Glottis (Deepest Throat Landmark - P2) */
      '<path d="M 271 344 Q 285 340 296 344 M 271 349 Q 285 352 296 349" fill="none" stroke="var(--ql-svg-stroke)" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>' +
      /* Upper & Lower Front Incisors + Gum Root Accent + Upper Molar Hint */
      '<path d="M 131 188 L 140 188 L 139 207 C 136 210, 132 210, 130 207 Z" fill="var(--ql-svg-tooth)" stroke="var(--ql-svg-stroke)" stroke-width="1.2"/>' +
      '<path d="M 132 223 C 135 220, 139 220, 141 223 L 141 239 L 132 239 Z" fill="var(--ql-svg-tooth)" stroke="var(--ql-svg-stroke)" stroke-width="1.2"/>' +
      '<path d="M 180 189 C 194 185, 214 185, 228 190" fill="none" stroke="var(--ql-svg-stroke)" stroke-width="1.3" stroke-dasharray="3 2.5" opacity="0.6"/>' +

      /* ZONE 1: AL-JAWF (P1) */
      '<g class="ql-svg-zone' + (az === 'jawf' ? ' is-active' : '') + '" data-ql-action="select-zone" data-zone="jawf" tabindex="0" role="button" aria-pressed="' + (az === 'jawf' ? 'true' : 'false') + '" aria-label="' + esc(jwLbl.sub) + '">' +
      '<path class="ql-zone-fill" d="M 138 206 C 168 168, 240 162, 282 186 C 304 200, 314 236, 310 286 C 296 292, 282 288, 276 266 C 270 228, 248 204, 206 200 C 174 198, 152 208, 138 214 Z" fill="url(#' + defPrefix + '_jawf)" stroke="var(--ql-jawf)" stroke-width="1.6"/>' +
      '<path class="ql-zone-air" d="M 294 268 C 294 218, 264 184, 212 184 C 176 184, 152 198, 126 210" fill="none" stroke="var(--ql-jawf)" stroke-width="1.9" stroke-dasharray="5 5"/>' +
      '<g class="ql-svg-pt-hit' + (ap === 1 ? ' is-hot' : '') + '" data-ql-action="select-point" data-zone="jawf" data-point="1" tabindex="0" role="button" aria-pressed="' + (ap === 1 ? 'true' : 'false') + '" aria-label="P1 (ا و ی)">' +
      '<circle cx="218" cy="186" r="10" fill="transparent"/>' +
      '<circle class="ql-svg-pt-dot" cx="218" cy="186" r="' + (ap === 1 ? '6' : '3.8') + '" fill="var(--ql-jawf)" stroke="#ffffff" stroke-width="1.4"/>' +
      '</g>' +
      '<polyline class="ql-zone-leader" points="244,182 372,138 412,138" fill="none" stroke="var(--ql-jawf)"/>' +
      '<circle cx="244" cy="182" r="3.6" fill="var(--ql-jawf)"/>' +
      '<rect class="ql-badge-rect" x="412" y="112" width="158" height="52" rx="12" fill="var(--ql-svg-badge)" stroke="var(--ql-jawf)" stroke-width="1.6"/>' +
      '<text x="491" y="135" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="18" fill="var(--ql-jawf)">' + jwLbl.ar + '</text>' +
      '<text x="491" y="154" text-anchor="middle"' + jwLbl.dirAttrs + ' font-family="' + jwLbl.font + '" font-size="' + jwLbl.size + '" fill="var(--ql-svg-badge-text)">' + esc(jwLbl.sub) + '</text>' +
      '</g>' +

      /* ZONE 2: AL-KHAYSHUM (P17) */
      '<g class="ql-svg-zone' + (az === 'khayshum' ? ' is-active' : '') + '" data-ql-action="select-zone" data-zone="khayshum" tabindex="0" role="button" aria-pressed="' + (az === 'khayshum' ? 'true' : 'false') + '" aria-label="' + esc(khLbl.sub) + '">' +
      '<path class="ql-zone-fill" d="M 118 162 C 138 128, 204 110, 272 126 C 300 134, 314 152, 310 176 C 294 166, 270 156, 236 152 C 190 148, 152 158, 122 170 Z" fill="var(--ql-khayshum)" stroke="var(--ql-khayshum)" stroke-width="1.6"/>' +
      '<path class="ql-zone-air" d="M 294 158 C 258 134, 198 132, 134 158" fill="none" stroke="var(--ql-khayshum)" stroke-width="1.9" stroke-dasharray="4 4"/>' +
      '<g class="ql-svg-pt-hit' + (ap === 17 ? ' is-hot' : '') + '" data-ql-action="select-point" data-zone="khayshum" data-point="17" tabindex="0" role="button" aria-pressed="' + (ap === 17 ? 'true' : 'false') + '" aria-label="P17 (نّ مّ)">' +
      '<circle cx="228" cy="140" r="10" fill="transparent"/>' +
      '<circle class="ql-svg-pt-dot" cx="228" cy="140" r="' + (ap === 17 ? '6' : '3.8') + '" fill="var(--ql-khayshum)" stroke="#ffffff" stroke-width="1.4"/>' +
      '</g>' +
      '<polyline class="ql-zone-leader" points="266,136 372,62 412,62" fill="none" stroke="var(--ql-khayshum)"/>' +
      '<circle cx="266" cy="136" r="3.6" fill="var(--ql-khayshum)"/>' +
      '<rect class="ql-badge-rect" x="412" y="36" width="158" height="52" rx="12" fill="var(--ql-svg-badge)" stroke="var(--ql-khayshum)" stroke-width="1.6"/>' +
      '<text x="491" y="59" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="18" fill="var(--ql-khayshum)">' + khLbl.ar + '</text>' +
      '<text x="491" y="78" text-anchor="middle"' + khLbl.dirAttrs + ' font-family="' + khLbl.font + '" font-size="' + khLbl.size + '" fill="var(--ql-svg-badge-text)">' + esc(khLbl.sub) + '</text>' +
      '</g>' +

      /* ZONE 3: AL-HALQ (P2, P3, P4) */
      '<g class="ql-svg-zone' + (az === 'halq' ? ' is-active' : '') + '" data-ql-action="select-zone" data-zone="halq" tabindex="0" role="button" aria-pressed="' + (az === 'halq' ? 'true' : 'false') + '" aria-label="' + esc(hqLbl.sub) + '">' +
      '<g class="ql-throat-band' + (halqAdnaHot ? ' is-hot' : '') + '" data-ql-action="select-point" data-zone="halq" data-point="4" tabindex="0" role="button" aria-pressed="' + (halqAdnaHot ? 'true' : 'false') + '" aria-label="P4 (غ خ)">' +
      '<rect class="ql-zone-fill" x="270" y="241" width="46" height="35" rx="10" fill="var(--ql-halq)" stroke="var(--ql-halq)" stroke-width="' + (halqAdnaHot ? '2.8' : '1.4') + '"/>' +
      '<text class="ql-throat-band-lbl" x="293" y="264" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="15" fill="' + adnaFill + '"' + (halqAdnaHot ? '' : bandStroke) + '>غ خ</text>' +
      '</g>' +
      '<g class="ql-throat-band' + (halqWasatHot ? ' is-hot' : '') + '" data-ql-action="select-point" data-zone="halq" data-point="3" tabindex="0" role="button" aria-pressed="' + (halqWasatHot ? 'true' : 'false') + '" aria-label="P3 (ع ح)">' +
      '<rect class="ql-zone-fill" x="269" y="282" width="47" height="36" rx="10" fill="var(--ql-halq)" stroke="var(--ql-halq)" stroke-width="' + (halqWasatHot ? '2.8' : '1.4') + '"/>' +
      '<text class="ql-throat-band-lbl" x="293" y="306" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="15" fill="' + wasatFill + '"' + (halqWasatHot ? '' : bandStroke) + '>ع ح</text>' +
      '</g>' +
      '<g class="ql-throat-band' + (halqAqsaHot ? ' is-hot' : '') + '" data-ql-action="select-point" data-zone="halq" data-point="2" tabindex="0" role="button" aria-pressed="' + (halqAqsaHot ? 'true' : 'false') + '" aria-label="P2 (ء ه)">' +
      '<rect class="ql-zone-fill" x="268" y="324" width="48" height="37" rx="10" fill="var(--ql-halq)" stroke="var(--ql-halq)" stroke-width="' + (halqAqsaHot ? '2.8' : '1.4') + '"/>' +
      '<text class="ql-throat-band-lbl" x="292" y="348" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="15" fill="' + aqsaFill + '"' + (halqAqsaHot ? '' : bandStroke) + '>ء ه</text>' +
      '</g>' +
      '<polyline class="ql-zone-leader" points="316,301 374,308 412,308" fill="none" stroke="var(--ql-halq)"/>' +
      '<circle cx="316" cy="301" r="3.6" fill="var(--ql-halq)"/>' +
      '<rect class="ql-badge-rect" x="412" y="282" width="158" height="52" rx="12" fill="var(--ql-svg-badge)" stroke="var(--ql-halq)" stroke-width="1.6"/>' +
      '<text x="491" y="305" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="18" fill="var(--ql-halq)">' + hqLbl.ar + '</text>' +
      '<text x="491" y="324" text-anchor="middle"' + hqLbl.dirAttrs + ' font-family="' + hqLbl.font + '" font-size="' + hqLbl.size + '" fill="var(--ql-svg-badge-text)">' + esc(hqLbl.sub) + '</text>' +
      '</g>' +

      /* ZONE 4: AL-LISAN (Dynamic Isti'la Morph Tongue + Exact P5..P14 Points) */
      '<g class="ql-svg-zone' + (az === 'lisan' ? ' is-active' : '') + '" data-ql-action="select-zone" data-zone="lisan" tabindex="0" role="button" aria-pressed="' + (az === 'lisan' ? 'true' : 'false') + '" aria-label="' + esc(lsLbl.sub) + '">' +
      /* Warm Tafkheem Resonance Arc when Heavy Letter Active */
      '<g class="ql-istila-echo" opacity="' + (heavy ? '1' : '0') + '">' +
      '<ellipse cx="215" cy="186" rx="46" ry="20" fill="url(#' + defPrefix + '_echo)"/>' +
      '<path d="M 184 182 Q 214 166 244 182" fill="none" stroke="var(--warn, #d97706)" stroke-width="1.8" stroke-dasharray="4 3"/>' +
      '</g>' +
      '<path class="ql-zone-fill ql-tongue-shape" d="' + (heavy ? TONGUE_PATH_HEAVY : TONGUE_PATH_FLAT) + '" fill="var(--ql-lisan)" stroke="var(--ql-lisan)" stroke-width="1.8"/>' +
      tonguePtsHtml +
      '<polyline class="ql-zone-leader" points="240,242 368,218 412,218" fill="none" stroke="var(--ql-lisan)"/>' +
      '<circle cx="240" cy="242" r="3.6" fill="var(--ql-lisan)"/>' +
      '<rect class="ql-badge-rect" x="412" y="192" width="158" height="52" rx="12" fill="var(--ql-svg-badge)" stroke="var(--ql-lisan)" stroke-width="1.6"/>' +
      '<text x="491" y="215" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="18" fill="var(--ql-lisan)">' + lsLbl.ar + '</text>' +
      '<text x="491" y="234" text-anchor="middle"' + lsLbl.dirAttrs + ' font-family="' + lsLbl.font + '" font-size="' + lsLbl.size + '" fill="var(--ql-svg-badge-text)">' + esc(lsLbl.sub) + '</text>' +
      '</g>' +

      /* ZONE 5: ASH-SHAFATAN (Distinct P15 ف + P16 ب م و) */
      '<g class="ql-svg-zone' + (az === 'shafatan' ? ' is-active' : '') + '" data-ql-action="select-zone" data-zone="shafatan" tabindex="0" role="button" aria-pressed="' + (az === 'shafatan' ? 'true' : 'false') + '" aria-label="' + esc(shLbl.sub) + '">' +
      '<ellipse class="ql-zone-fill" cx="122" cy="215" rx="22" ry="30" fill="var(--ql-shafatan)" stroke="var(--ql-shafatan)" stroke-width="1.6"/>' +
      '<path d="M 109 197 C 118 187, 134 191, 137 203 C 127 209, 115 208, 109 197 Z" fill="var(--ql-shafatan)" opacity="0.54"/>' +
      '<path d="M 110 227 C 118 219, 134 221, 138 232 C 128 240, 116 238, 110 227 Z" fill="var(--ql-shafatan)" opacity="0.54"/>' +
      /* P15 (ف) Upper Incisor on Inner Lower Lip Pin */
      '<g class="ql-svg-pt-hit' + (ap === 15 ? ' is-hot' : '') + '" data-ql-action="select-point" data-zone="shafatan" data-point="15" tabindex="0" role="button" aria-pressed="' + (ap === 15 ? 'true' : 'false') + '" aria-label="P15 (ف)">' +
      '<circle cx="129" cy="220" r="9" fill="transparent"/>' +
      '<circle class="ql-svg-pt-dot" cx="129" cy="220" r="' + (ap === 15 ? '6' : '3.8') + '" fill="var(--ql-shafatan)" stroke="#ffffff" stroke-width="1.4"/>' +
      '</g>' +
      /* P16 (ب م و) Both Lips Pin */
      '<g class="ql-svg-pt-hit' + (ap === 16 ? ' is-hot' : '') + '" data-ql-action="select-point" data-zone="shafatan" data-point="16" tabindex="0" role="button" aria-pressed="' + (ap === 16 ? 'true' : 'false') + '" aria-label="P16 (ب م و)">' +
      '<circle cx="117" cy="214" r="9" fill="transparent"/>' +
      '<circle class="ql-svg-pt-dot" cx="117" cy="214" r="' + (ap === 16 ? '6' : '3.8') + '" fill="var(--ql-shafatan)" stroke="#ffffff" stroke-width="1.4"/>' +
      '</g>' +
      '<polyline class="ql-zone-leader" points="106,216 56,260 56,336" fill="none" stroke="var(--ql-shafatan)"/>' +
      '<circle cx="106" cy="216" r="3.6" fill="var(--ql-shafatan)"/>' +
      '<rect class="ql-badge-rect" x="10" y="336" width="158" height="52" rx="12" fill="var(--ql-svg-badge)" stroke="var(--ql-shafatan)" stroke-width="1.6"/>' +
      '<text x="89" y="359" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="18" fill="var(--ql-shafatan)">' + shLbl.ar + '</text>' +
      '<text x="89" y="378" text-anchor="middle"' + shLbl.dirAttrs + ' font-family="' + shLbl.font + '" font-size="' + shLbl.size + '" fill="var(--ql-svg-badge-text)">' + esc(shLbl.sub) + '</text>' +
      '</g>' +

      /* AUTOMATIC CORNER INSET SLOT (P8 ض / P9 ل Upper Dental Arch OR P15 ف / P16 ب م و Lip Inset) */
      '<g class="ql-svg-inset-slot">' + renderCornerInsetSvg(insetKey) + '</g>' +

      /* PULSING ACTIVE CONTACT RING AT EXACT (cx, cy) */
      '<g class="ql-contact-beacon" transform="translate(' + activeCoord.x + ',' + activeCoord.y + ')">' +
      '<circle class="ql-beacon-ring" cx="0" cy="0" r="11" fill="none" stroke="' + beaconClr + '" stroke-width="2.2"/>' +
      '<circle class="ql-beacon-core" cx="0" cy="0" r="5.5" fill="' + beaconClr + '" stroke="#ffffff" stroke-width="2"/>' +
      '<rect class="ql-beacon-pill" x="-16" y="-27" width="32" height="17" rx="8.5" fill="' + beaconClr + '"/>' +
      '<text class="ql-beacon-lbl" x="0" y="-15" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="10" fill="#ffffff">' + esc(beaconText) + '</text>' +
      '</g>' +

      '</svg>' +
      '<div class="ql-svg-hint">' +
      biStack(
        'اوپر کسی بھی حرف یا نقشے کے ۱۷ مخارج پر ٹیپ کریں: پُر حروف پر زبان کی جڑ خود اوپر اٹھتی ہے اور ض/ل/ف/ب/م/و پر قریبی نقشہ کھلتا ہے۔',
        'Oopar kisi bhi harf ya naqshe ke 17 makharij par tap karein: pur huroof par zaban ki jar uthti hai aur ض/ل/ف/ب/م/و par qareebi inset khulta hai.',
        'Tap any of the 29 letters or 17 articulation points: heavy letters elevate the tongue root automatically, and ض / ل / ف / ب / م / و reveal anatomical insets.'
      ) +
      '</div>' +
      '</div>'
    );
  }

  function renderActivePointCallout(zone) {
    if (!zone || !Array.isArray(zone.points) || zone.points.length <= 1) return '';
    var activePt = null;
    for (var i = 0; i < zone.points.length; i++) {
      if (zone.points[i].id === state.activePointId) {
        activePt = zone.points[i];
        break;
      }
    }
    if (!activePt) activePt = zone.points[0];
    if (!activePt) return '';

    var ptLetters = activePt.letters || [];
    var ltrsHtml = '';
    for (var k = 0; k < ptLetters.length; k++) {
      var pch = ptLetters[k];
      var isLtrSel = state.activeLetterAr === pch;
      ltrsHtml += (
        '<button type="button" class="ql-mini-ar-btn' + (isLtrSel ? ' is-selected' : '') + '" data-ql-action="speak-letter" data-ar="' + esc(pch) + '" data-point="' + activePt.id + '" data-zone="' + esc(zone.id) + '" aria-pressed="' + (isLtrSel ? 'true' : 'false') + '">' +
        '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(pch, false) + '</span>' +
        '</button>'
      );
    }

    var ptTag = biInline('مخرج ' + numLabel(activePt.id), 'Point ' + numLabel(activePt.id), 'Point ' + numLabel(activePt.id));

    return (
      '<div class="ql-active-pt-callout" data-active-point="' + activePt.id + '">' +
      '<div class="ql-active-pt-head">' +
      '<div class="ql-active-pt-title">' +
      '<span class="ql-active-pt-tag">' + ptTag + '</span>' +
      biStack(activePt.nameUr, activePt.nameRo || activePt.nameEn, activePt.nameEn, 'strong', 'strong') +
      '</div>' +
      '<div class="ql-point-letters">' + ltrsHtml + '</div>' +
      '</div>' +
      '<div>' + biStack(activePt.detailUr, activePt.detailRo || activePt.detailEn, activePt.detailEn) + '</div>' +
      '</div>'
    );
  }

  function renderActiveZonePanel() {
    var zone = findZone(state.activeZone);
    if (!zone) return '';
    state.renderedZoneId = zone.id;
    var zm = ZONE_META[zone.id] || ZONE_META.jawf;
    var cssVars = '--zone-clr:var(--ql-' + zone.id + ', ' + getZoneColor(zm) + ');--zone-soft:var(--ql-' + zone.id + '-soft, ' + getZoneSoft(zm) + ');';
    var points = zone.points || [];

    var pointsHtml = '';
    for (var p = 0; p < points.length; p++) {
      var pt = points[p];
      var isPtActive = state.activePointId === pt.id;
      var ptLetters = pt.letters || [];
      var ptLettersHtml = '';
      for (var k = 0; k < ptLetters.length; k++) {
        var pch = ptLetters[k];
        var isLtrSel = state.activeLetterAr === pch;
        ptLettersHtml += (
          '<button type="button" class="ql-mini-ar-btn' + (isLtrSel ? ' is-selected' : '') + '" data-ql-action="speak-letter" data-ar="' + esc(pch) + '" data-point="' + pt.id + '" data-zone="' + esc(zone.id) + '" aria-pressed="' + (isLtrSel ? 'true' : 'false') + '">' +
          '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(pch, false) + '</span>' +
          '</button>'
        );
      }
      pointsHtml += (
        '<div class="ql-point-card' + (isPtActive ? ' is-active' : '') + '" tabindex="0" role="button" aria-pressed="' + (isPtActive ? 'true' : 'false') + '" data-ql-action="select-point" data-point="' + pt.id + '" data-zone="' + esc(zone.id) + '">' +
        '<div class="ql-point-top">' +
        '<div>' + biStack(pt.nameUr, pt.nameRo || pt.nameEn, pt.nameEn, 'strong', 'strong') + '</div>' +
        '<div class="ql-point-letters">' + ptLettersHtml + '</div>' +
        '</div>' +
        '<div>' + biStack(pt.detailUr, pt.detailRo || pt.detailEn, pt.detailEn) + '</div>' +
        '</div>'
      );
    }

    return (
      '<section class="ql-zone-panel" style="' + cssVars + '" data-rendered-zone="' + esc(zone.id) + '">' +
      '<div class="ql-zone-panel-head">' +
      '<div>' +
      biStack(zone.nameUr, zone.nameRo || zone.nameEn, zone.nameEn, 'h3', 'h3') +
      '</div>' +
      '<div class="ql-ar ql-zone-ar-big" lang="ar" dir="rtl">' + fmtAr(zone.nameAr, false) + '</div>' +
      '</div>' +
      '<div>' + biStack(zone.descUr, zone.descRo || zone.descEn, zone.descEn) + '</div>' +
      '<div class="ql-active-pt-callout-slot">' + renderActivePointCallout(zone) + '</div>' +
      '<div class="ql-points-list">' + pointsHtml + '</div>' +
      '</section>'
    );
  }

  function renderLetterInspector(letter) {
    if (!letter) return '';
    var zm = ZONE_META[letter.zone] || ZONE_META.jawf;
    var cssVars = '--zone-clr:var(--ql-' + letter.zone + ', ' + getZoneColor(zm) + ');';
    var formLabels = [
      { ur: 'تنہا', ro: 'Tanha', en: 'Isolated' },
      { ur: 'شروع', ro: 'Shuru', en: 'Initial' },
      { ur: 'درمیان', ro: 'Darmiyan', en: 'Medial' },
      { ur: 'آخر', ro: 'Aakhir', en: 'Final' }
    ];
    var forms = letter.forms || [letter.ar, letter.ar, letter.ar, letter.ar];
    var formsHtml = '';
    for (var i = 0; i < 4; i++) {
      formsHtml += (
        '<div class="ql-form-box">' +
        '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(forms[i] || letter.ar, false) + '</span>' +
        '<div class="ql-form-box-lbl">' + biInline(formLabels[i].ur, formLabels[i].ro, formLabels[i].en) + '</div>' +
        '</div>'
      );
    }

    var traitsHtml = '';
    var traits = letter.traits || [];
    for (var t = 0; t < traits.length; t++) {
      var tl = TRAIT_LABELS[traits[t]];
      if (tl) {
        traitsHtml += '<span class="ql-badge">' + biInline(tl.ur, tl.ro, tl.en) + '</span>';
      }
    }

    var heavyBadge = letter.heavy
      ? '<span class="ql-badge ql-badge-heavy">' + biInline('پُر (موٹا / مستعلیہ)', 'Pur (Mota / Mustaliyah)', 'Heavy (Tafkheem)') + '</span>'
      : '<span class="ql-badge ql-badge-light">' + biInline('باریک (مستفلہ)', 'Bareek (Mustafilah)', 'Light (Tarqeeq)') + '</span>';

    var zoneBadge = '<span class="ql-badge"><span class="ql-dot" style="background:var(--ql-' + letter.zone + ',' + getZoneColor(zm) + ')"></span>' + biInline(zm.shortUr, zm.shortRo, zm.shortEn) + '</span>';
    var V = getVisuals();
    var dotSvg = (V && typeof V.renderDotAnatomySvg === 'function')
      ? V.renderDotAnatomySvg(letter, getLang())
      : '';

    return (
      '<div class="ql-inspector" style="' + cssVars + '">' +
      '<div class="ql-insp-side">' +
      '<button type="button" class="ql-insp-glyph" data-ql-action="speak" data-ar="' + esc(letter.ar) + '" aria-label="' + esc(plainT('آواز سنیں', 'Aawaz Sunein', 'Play sound')) + '">' +
      '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(letter.ar, false) + '</span>' +
      '<span class="ql-ar" style="font-size:17px;opacity:0.8;" lang="ar" dir="rtl">' + fmtAr(letter.nameAr || letter.ar, false) + '</span>' +
      '</button>' +
      dotSvg +
      '</div>' +
      '<div>' +
      '<div class="ql-actions-row" style="margin-bottom:6px;">' +
      biInline(letter.nameUr, letter.nameRo || letter.tr, letter.tr) +
      heavyBadge +
      zoneBadge +
      traitsHtml +
      '</div>' +
      '<div>' + biStack(letter.makhrajUr, letter.makhrajRo || letter.makhrajEn, letter.makhrajEn) + '</div>' +
      '<div class="ql-forms-grid">' + formsHtml + '</div>' +
      '<div class="ql-actions-row">' +
      '<button type="button" class="ql-btn ql-btn-primary" data-ql-action="speak" data-ar="' + esc(letter.ar) + '">' +
      '<span class="msr" aria-hidden="true">volume_up</span>' +
      biInline('آواز سنیں', 'Aawaz Sunein', 'Play Sound') +
      '</button>' +
      '<button type="button" class="ql-btn" data-ql-action="open-spotlight" data-ar="' + esc(letter.ar) + '">' +
      '<span class="msr" aria-hidden="true">open_in_full</span>' +
      biInline('تفصیلی کارڈ', 'Tafseeli Card', 'Open Spotlight') +
      '</button>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  function renderMakharijView() {
    var zones = getCurriculum().makharij || [];
    var letters = getCurriculum().letters || [];

    var pillsHtml = '<div class="ql-zone-pills" role="tablist">';
    for (var i = 0; i < zones.length; i++) {
      var z = zones[i];
      var zm = ZONE_META[z.id] || ZONE_META.jawf;
      var active = state.activeZone === z.id;
      var cssVars = '--zone-clr:var(--ql-' + z.id + ', ' + getZoneColor(zm) + ');--zone-soft:var(--ql-' + z.id + '-soft, ' + getZoneSoft(zm) + ');';
      pillsHtml += (
        '<button type="button" class="ql-zone-pill' + (active ? ' is-active' : '') + '" style="' + cssVars + '"' +
        ' role="tab" aria-selected="' + (active ? 'true' : 'false') + '"' +
        ' data-ql-action="select-zone" data-zone="' + esc(z.id) + '">' +
        '<span class="ql-dot" style="background:var(--ql-' + z.id + ',' + getZoneColor(zm) + ')"></span>' +
        '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(z.nameAr, false) + '</span>' +
        biInline(zm.shortUr, zm.shortRo, zm.shortEn) +
        '<span class="ql-badge">' + numLabel((z.letters || []).length) + '</span>' +
        '</button>'
      );
    }
    pillsHtml += '</div>';

    /* Unified 29-letter interactive ribbon (eliminates separate duplicate grid) */
    var tilesHtml = '<div class="ql-29-grid" role="group" aria-label="' + esc(plainT('۲۹ حروفِ تہجی', '29 Huroof-e-Tahajji', '29 Arabic Letters')) + '">';
    for (var j = 0; j < letters.length; j++) {
      var l = letters[j];
      var lzm = ZONE_META[l.zone] || ZONE_META.lisan;
      var isSel = state.activeLetterAr === l.ar;
      tilesHtml += (
        '<button type="button" class="ql-29-tile' + (isSel ? ' is-selected' : '') + (l.heavy ? ' is-heavy' : '') + '"' +
        ' data-ql-action="explorer-letter" data-ar="' + esc(l.ar) + '"' +
        ' aria-pressed="' + (isSel ? 'true' : 'false') + '"' +
        ' title="' + esc(plainT(l.nameUr, l.nameRo || l.tr, l.tr)) + '">' +
        '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(l.ar, false) + '</span>' +
        '<span class="ql-29-tile-dot" style="background:var(--ql-' + l.zone + ', ' + getZoneColor(lzm) + ')"></span>' +
        '</button>'
      );
    }
    tilesHtml += '</div>';

    var selectedLetter = findLetter(state.activeLetterAr) || letters[0] || null;

    return (
      '<div class="ql-view-makharij">' +
      '<div class="ql-card" style="padding:14px 16px;">' +
      '<div class="ql-hero-head" style="margin-bottom:8px;">' +
      '<div class="ql-sec-title">' + biStack(
        'مخارج الحروف (' + numLabel(5) + ' حصے، ' + numLabel(17) + ' مخارج اور ' + numLabel(29) + ' حروف)',
        'Makharij-ul-Huroof (' + numLabel(5) + ' Hisse, ' + numLabel(17) + ' Makharij aur ' + numLabel(29) + ' Huroof)',
        '17-Point Makharij Lab & ' + numLabel(29) + '-Letter Explorer'
      ) + '</div>' +
      '<div class="ql-actions-row">' +
      '<span class="ql-badge ql-badge-heavy">' + biInline(numLabel(7) + ' پُر (مستعلیہ)', numLabel(7) + ' Pur', numLabel(7) + ' Heavy') + '</span>' +
      '<button type="button" class="ql-btn" style="min-height:38px;padding:4px 11px;" data-ql-action="open-page" data-page="6">' +
      '<span class="msr" aria-hidden="true">auto_stories</span>' +
      biInline('صفحہ ' + numLabel(6) + '-' + numLabel(7), 'Safha ' + numLabel(6) + '-' + numLabel(7), 'Book pp. ' + numLabel(6) + '-' + numLabel(7)) +
      '</button>' +
      '</div>' +
      '</div>' +
      pillsHtml +
      tilesHtml +
      '</div>' +
      '<div class="ql-mk-layout">' +
      '<div class="ql-mk-left">' +
      renderVocalTractSvg() +
      '<div class="ql-inspector-slot">' + renderLetterInspector(selectedLetter) + '</div>' +
      '</div>' +
      '<div class="ql-zone-panel-slot">' + renderActiveZonePanel() + '</div>' +
      '</div>' +
      '</div>'
    );
  }

  /* INCREMENTAL DOM UPDATER FOR MAKHARIJ (ZERO FULL-DOM TEARDOWN!) */
  function updateMakharijInPlace() {
    if (!state.container) return;
    var rootEl = state.container.querySelector('.ql-view-makharij');
    if (!rootEl) {
      renderBody();
      return;
    }

    var az = state.activeZone;
    var ap = state.activePointId || 1;
    var ar = state.activeLetterAr;
    var heavy = isActiveHeavy();
    var lang = getLang();

    /* 1. Update Zone Pills */
    var pills = rootEl.querySelectorAll('.ql-zone-pill');
    for (var i = 0; i < pills.length; i++) {
      var zId = pills[i].getAttribute('data-zone');
      var on = zId === az;
      pills[i].classList.toggle('is-active', on);
      pills[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }

    /* 2. Update 29-Letter Ribbon Tiles */
    var tiles = rootEl.querySelectorAll('.ql-29-tile');
    for (var j = 0; j < tiles.length; j++) {
      var tAr = tiles[j].getAttribute('data-ar');
      var sel = tAr === ar;
      tiles[j].classList.toggle('is-selected', sel);
      tiles[j].setAttribute('aria-pressed', sel ? 'true' : 'false');
    }

    /* 3. Update SVG Zones, Throat Bands, 17-Point Dots, Tongue Morph, Contact Beacon & Inset */
    var svg = rootEl.querySelector('.ql-vt-svg');
    if (svg) {
      var zones = svg.querySelectorAll('.ql-svg-zone');
      for (var z = 0; z < zones.length; z++) {
        var sz = zones[z].getAttribute('data-zone');
        var zOn = sz === az;
        zones[z].classList.toggle('is-active', zOn);
        zones[z].setAttribute('aria-pressed', zOn ? 'true' : 'false');
      }

      var bands = svg.querySelectorAll('.ql-throat-band');
      for (var b = 0; b < bands.length; b++) {
        var bPt = parseInt(bands[b].getAttribute('data-point'), 10);
        var bHot = (az === 'halq' && ap === bPt);
        bands[b].classList.toggle('is-hot', bHot);
        bands[b].setAttribute('aria-pressed', bHot ? 'true' : 'false');
        var bLbl = bands[b].querySelector('.ql-throat-band-lbl');
        if (bLbl) {
          bLbl.setAttribute('fill', bHot ? 'var(--ql-svg-band-hot-text)' : 'var(--ql-svg-badge-text)');
          if (bHot) bLbl.removeAttribute('stroke');
          else bLbl.setAttribute('stroke', 'var(--ql-svg-badge)');
        }
      }

      var ptHits = svg.querySelectorAll('.ql-svg-pt-hit');
      for (var p = 0; p < ptHits.length; p++) {
        var pNum = parseInt(ptHits[p].getAttribute('data-point'), 10);
        var pHot = pNum === ap;
        ptHits[p].classList.toggle('is-hot', pHot);
        ptHits[p].setAttribute('aria-pressed', pHot ? 'true' : 'false');
        var dot = ptHits[p].querySelector('.ql-svg-pt-dot');
        if (dot) dot.setAttribute('r', pHot ? '6.2' : '3.8');
      }

      /* Dynamic Isti'la Tongue-Root Elevation Morph */
      var tonguePath = svg.querySelector('.ql-tongue-shape');
      if (tonguePath) {
        tonguePath.setAttribute('d', heavy ? TONGUE_PATH_HEAVY : TONGUE_PATH_FLAT);
      }
      var echoEl = svg.querySelector('.ql-istila-echo');
      if (echoEl) {
        echoEl.setAttribute('opacity', heavy ? '1' : '0');
      }

      /* Move Contact Beacon & pulse briefly on user selection */
      var coord = POINT_COORDS[ap] || POINT_COORDS[1];
      var beaconClr = 'var(--ql-' + coord.zone + ')';
      var beacon = svg.querySelector('.ql-contact-beacon');
      if (beacon) {
        beacon.setAttribute('transform', 'translate(' + coord.x + ',' + coord.y + ')');
        var ring = beacon.querySelector('.ql-beacon-ring');
        var core = beacon.querySelector('.ql-beacon-core');
        var pill = beacon.querySelector('.ql-beacon-pill');
        var lbl = beacon.querySelector('.ql-beacon-lbl');
        if (ring) {
          ring.setAttribute('stroke', beaconClr);
          pulseBeaconRing(ring);
        }
        if (core) core.setAttribute('fill', beaconClr);
        if (pill) pill.setAttribute('fill', beaconClr);
        if (lbl) lbl.textContent = lang === 'ur' ? numLabel(ap) : ('P' + ap);
      }

      /* Update Corner Inset ONLY if Inset Changed */
      var nextInsetKey = getCurrentInsetKey();
      if (nextInsetKey !== state.renderedInsetKey) {
        var insetSlot = svg.querySelector('.ql-svg-inset-slot');
        if (insetSlot) {
          insetSlot.innerHTML = renderCornerInsetSvg(nextInsetKey);
        }
        state.renderedInsetKey = nextInsetKey;
      }
    }

    /* 4. Update Zone Panel Incrementally */
    var panelSlot = rootEl.querySelector('.ql-zone-panel-slot');
    if (panelSlot) {
      if (state.renderedZoneId !== az) {
        panelSlot.innerHTML = renderActiveZonePanel();
      } else {
        var calloutSlot = panelSlot.querySelector('.ql-active-pt-callout-slot');
        if (calloutSlot) {
          calloutSlot.innerHTML = renderActivePointCallout(findZone(az));
          var calloutBox = calloutSlot.querySelector('.ql-active-pt-callout');
          if (calloutBox) flashElement(calloutBox);
        }
        var ptCards = panelSlot.querySelectorAll('.ql-point-card');
        for (var c = 0; c < ptCards.length; c++) {
          var cid = parseInt(ptCards[c].getAttribute('data-point'), 10);
          var cAct = cid === ap;
          ptCards[c].classList.toggle('is-active', cAct);
          ptCards[c].setAttribute('aria-pressed', cAct ? 'true' : 'false');
        }
        var miniBtns = panelSlot.querySelectorAll('.ql-mini-ar-btn');
        for (var m = 0; m < miniBtns.length; m++) {
          var mSel = miniBtns[m].getAttribute('data-ar') === ar;
          miniBtns[m].classList.toggle('is-selected', mSel);
          miniBtns[m].setAttribute('aria-pressed', mSel ? 'true' : 'false');
        }
      }
    }

    /* 5. Update Letter Inspector Slot */
    var inspSlot = rootEl.querySelector('.ql-inspector-slot');
    if (inspSlot) {
      var lObj = findLetter(ar);
      if (lObj) inspSlot.innerHTML = renderLetterInspector(lObj);
    }
  }

  /* ------------------------------------------------------------------------
     PILLAR 2: HARDOI SIMILAR-LETTERS SOUND LAB + ISTI'LA VISUAL LAB
     ------------------------------------------------------------------------ */
  function renderContrastsView() {
    var pairs = getCurriculum().contrastPairs || [];
    var V = getVisuals();
    var istilaHtml = (V && typeof V.renderIstilaComparisonSvg === 'function')
      ? V.renderIstilaComparisonSvg(getLang(), state.activeIstilaPair)
      : '';

    var heavyTiles = '';
    for (var h = 0; h < HEAVY_LETTERS.length; h++) {
      var hch = HEAVY_LETTERS[h];
      var hInfo = findLetter(hch);
      heavyTiles += (
        '<button type="button" class="ql-contrast-letter is-heavy" style="min-height:74px;min-width:60px;flex:1;"' +
        ' data-ql-action="speak-letter-card" data-ar="' + esc(hch) + '" data-seq-group="heavy7" data-seq-idx="' + h + '">' +
        '<span class="ql-ar" style="font-size:32px;" lang="ar" dir="rtl">' + fmtAr(hch, false) + '</span>' +
        '<span style="font-size:12px;">' + biInline(hInfo ? hInfo.nameUr : hch, hInfo ? (hInfo.nameRo || hInfo.tr) : hch, hInfo ? hInfo.tr : hch) + '</span>' +
        '</button>'
      );
    }

    var lightTiles = '';
    for (var l = 0; l < LIGHT_COUNTERPARTS.length; l++) {
      var lch = LIGHT_COUNTERPARTS[l];
      var lInfo = findLetter(lch);
      lightTiles += (
        '<button type="button" class="ql-contrast-letter" style="min-height:74px;min-width:60px;flex:1;"' +
        ' data-ql-action="speak-letter-card" data-ar="' + esc(lch) + '" data-seq-group="light7" data-seq-idx="' + l + '">' +
        '<span class="ql-ar" style="font-size:32px;" lang="ar" dir="rtl">' + fmtAr(lch, false) + '</span>' +
        '<span style="font-size:12px;">' + biInline(lInfo ? lInfo.nameUr : lch, lInfo ? (lInfo.nameRo || lInfo.tr) : lch, lInfo ? lInfo.tr : lch) + '</span>' +
        '</button>'
      );
    }

    var heavyPlayUr = numLabel(7) + ' پُر حروف سنیں';
    var heavyPlayRo = numLabel(7) + ' Pur Huroof Sunein';
    var heavyPlayEn = 'Play ' + numLabel(7) + ' Heavy';

    var heavyStrip = (
      '<section class="ql-card">' +
      '<div class="ql-hero-head">' +
      '<div>' +
      '<div class="ql-sec-title">' + biStack(
        'حروفِ مستعلیہ (پُر / موٹے) بمقابلہ باریک حروف',
        'Huroof-e-Mustaliyah (Pur / Mote) bamukaabla Bareek Huroof',
        'Heavy Letters (Mustaliyah) vs Light Counterparts'
      ) + '</div>' +
      biStack(
        'یہ ۷ حروف (مجموعہ: خُصَّ ضَغْطٍ قِظْ) ہمیشہ منہ بھر کر پُر اور موٹے پڑھے جاتے ہیں۔ ہر حرف پر ٹیپ کر کے باریک ہم آواز حرف سے فرق سنیں۔',
        'Yeh 7 huroof (majmua: خُصَّ ضَغْطٍ قِظْ) hamesha munh bhar kar pur aur mote padhe jaate hain. Har harf par tap kar ke bareek ham-aawaz harf se farq sunein.',
        'These 7 elevated letters (Khussa Zaghtin Qiz) are always pronounced full-mouthed and heavy. Tap across both rows to hear the heavy vs light contrast.'
      ) +
      '</div>' +
      '<div class="ql-actions-row">' +
      '<button type="button" class="ql-btn ql-btn-primary" data-ql-action="play-seq" data-seq-id="heavy7" data-seq-letters="' + esc(HEAVY_LETTERS.join(',')) + '"' +
      ' data-play-ur="' + esc(heavyPlayUr) + '" data-play-ro="' + esc(heavyPlayRo) + '" data-play-en="' + esc(heavyPlayEn) + '" aria-pressed="false">' +
      '<span class="msr" aria-hidden="true">play_arrow</span>' +
      '<span class="ql-seq-lbl">' + biInline(heavyPlayUr, heavyPlayRo, heavyPlayEn) + '</span>' +
      '</button>' +
      '<button type="button" class="ql-btn" data-ql-action="open-page" data-page="7">' +
      '<span class="msr" aria-hidden="true">auto_stories</span>' +
      biInline('صفحہ ' + numLabel(7) + ' دیکھیں', 'Safha ' + numLabel(7) + ' Dekhein', 'Book p. ' + numLabel(7)) +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div class="ql-hl-strip">' +
      '<div class="ql-hl-box is-heavy">' +
      '<div class="ql-actions-row" style="justify-content:space-between;">' +
      biInline('حروفِ مستعلیہ (' + numLabel(7) + ' پُر حروف)', 'Huroof-e-Mustaliyah (' + numLabel(7) + ' Pur Huroof)', numLabel(7) + ' Heavy Letters (Mustaliyah)') +
      '<span class="ql-ar" style="font-size:22px;" lang="ar" dir="rtl">' + fmtAr('خُصَّ ضَغْطٍ قِظْ', false) + '</span>' +
      '</div>' +
      '<div class="ql-hl-letters">' + heavyTiles + '</div>' +
      '</div>' +
      '<div class="ql-hl-box is-light">' +
      '<div class="ql-actions-row" style="justify-content:space-between;">' +
      biInline('مقابل باریک حروف (مستفلہ)', 'Muqabil Bareek Huroof (Mustafilah)', 'Paired Light Counterparts') +
      '<button type="button" class="ql-btn" style="min-height:36px;padding:3px 10px;" data-ql-action="play-seq" data-seq-id="light7" data-seq-letters="' + esc(LIGHT_COUNTERPARTS.join(',')) + '"' +
      ' data-play-ur="سنیں" data-play-ro="Sunein" data-play-en="Play" aria-pressed="false">' +
      '<span class="msr" aria-hidden="true">play_arrow</span>' +
      '<span class="ql-seq-lbl">' + biInline('سنیں', 'Sunein', 'Play') + '</span>' +
      '</button>' +
      '</div>' +
      '<div class="ql-hl-letters">' + lightTiles + '</div>' +
      '</div>' +
      '</div>' +
      '</section>'
    );

    var cardsHtml = '<div class="ql-contrast-grid">';
    for (var i = 0; i < pairs.length; i++) {
      var cp = pairs[i];
      var lts = cp.letters || [];
      var seqId = 'cp-' + cp.id;
      var btnsHtml = '';
      for (var j = 0; j < lts.length; j++) {
        var ch = lts[j];
        var info = findLetter(ch);
        var heavyTag = (info && info.heavy)
          ? '<span class="ql-badge ql-badge-heavy" style="padding:1px 7px;">' + biInline('پُر', 'Pur', 'Heavy') + '</span>'
          : '<span class="ql-badge ql-badge-light" style="padding:1px 7px;">' + biInline('باریک', 'Bareek', 'Light') + '</span>';
        btnsHtml += (
          '<button type="button" class="ql-contrast-letter' + (info && info.heavy ? ' is-heavy' : '') + '"' +
          ' data-ql-action="speak-letter-card" data-ar="' + esc(ch) + '" data-seq-group="' + esc(seqId) + '" data-seq-idx="' + j + '">' +
          '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(ch, false) + '</span>' +
          '<span>' + biInline(info ? info.nameUr : ch, info ? (info.nameRo || info.tr) : ch, info ? info.tr : ch) + '</span>' +
          heavyTag +
          '</button>'
        );
      }

      var firstInfo = findLetter(lts[0]);
      cardsHtml += (
        '<article class="ql-contrast-card">' +
        '<div class="ql-contrast-head">' +
        '<div>' + biStack(cp.titleUr, cp.titleRo || cp.titleEn, cp.titleEn, 'h3', 'h3') + '</div>' +
        '<button type="button" class="ql-btn ql-btn-primary" data-ql-action="play-seq" data-seq-id="' + esc(seqId) + '" data-seq-letters="' + esc(lts.join(',')) + '"' +
        ' data-play-ur="پے در پے سنیں" data-play-ro="Tarteeb se Sunein" data-play-en="Play Sequence" aria-pressed="false">' +
        '<span class="msr" aria-hidden="true">play_arrow</span>' +
        '<span class="ql-seq-lbl">' + biInline('پے در پے سنیں', 'Tarteeb se Sunein', 'Play Sequence') + '</span>' +
        '</button>' +
        '</div>' +
        '<div class="ql-contrast-letters">' + btnsHtml + '</div>' +
        '<div>' + biStack(cp.noteUr, cp.noteRo || cp.noteEn, cp.noteEn) + '</div>' +
        '<div class="ql-actions-row">' +
        '<button type="button" class="ql-btn" data-ql-action="jump-makhraj" data-ar="' + esc(lts[0] || '') + '" data-zone="' + esc(firstInfo ? firstInfo.zone : 'lisan') + '">' +
        '<span class="msr" aria-hidden="true">record_voice_over</span>' +
        biInline('نقشے پر مخرج دیکھیں', 'Naqshe par Makhraj Dekhein', 'View on Vocal Tract') +
        '</button>' +
        '</div>' +
        '</article>'
      );
    }
    cardsHtml += '</div>';

    return (
      '<div class="ql-view-contrasts">' +
      '<div class="ql-card" style="padding:14px 16px;">' +
      '<div class="ql-hero-head" style="margin-bottom:4px;">' +
      '<div>' +
      '<div class="ql-sec-title">' + biStack(
        'مشابہ حروف کی آوازوں کا فرق (ہردوئی صفحہ ' + numLabel(6) + ' تا ' + numLabel(7) + ')',
        'Mushabih Huroof ki Aawazon ka Farq (Hardoi Safha ' + numLabel(6) + '-' + numLabel(7) + ')',
        'Hardoi Similar-Letters Sound Lab (Pages ' + numLabel(6) + '-' + numLabel(7) + ')'
      ) + '</div>' +
      biStack(
        'ایک دوسرے سے ملتی جلتی آواز والے حروف پر آگے پیچھے ٹیپ کریں یا پے در پے چلا کر ان کا باریک صوتی فرق پہچانیں۔',
        'Ek doosre se milti-julti aawaz wale huroof par baari-baari tap karein ya tarteeb se chala kar un ka bareek farq pehchanein.',
        'Tap each letter back and forth or play the sequence to hear the exact acoustic difference between commonly confused letters.'
      ) +
      '</div>' +
      '<button type="button" class="ql-btn" data-ql-action="open-page" data-page="6">' +
      '<span class="msr" aria-hidden="true">auto_stories</span>' +
      biInline('صفحہ ' + numLabel(6) + ' دیکھیں', 'Safha ' + numLabel(6) + ' Dekhein', 'Book p. ' + numLabel(6)) +
      '</button>' +
      '</div>' +
      '</div>' +
      istilaHtml +
      heavyStrip +
      cardsHtml +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     PILLAR 3: UNIFIED TAJWEED DIAGRAMS + RASM-UL-KHAT (28) + WAQF (16)
     ------------------------------------------------------------------------ */
  function getFilteredRasm() {
    var all = getCurriculum().rasmulKhat || [];
    var q = normalizeSearch(state.rasmQuery);
    var qFold = foldPhonetic(state.rasmQuery);
    var mf = state.rasmMarkFilter;
    var ph = root.QaidaPhonetic;
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var item = all[i];
      if (mf === 'o' && item.silentMark !== 'o') continue;
      if (mf === 'x' && item.silentMark !== '×') continue;
      if (q) {
        var refTx = tx(item.referenceUr || '');
        var refI18n = lookupI18nEntry(item.referenceUr);
        var phPronEn = (ph && typeof ph.toPhonetic === 'function') ? ph.toPhonetic(item.pronounced || '', 25, 'en') : '';
        var phWritEn = (ph && typeof ph.toPhonetic === 'function') ? ph.toPhonetic(item.written || '', 25, 'en') : '';
        var combined = [
          item.written || '',
          item.pronounced || '',
          item.referenceUr || '',
          refTx || '',
          (refI18n && refI18n.ro) || '',
          (refI18n && refI18n.en) || '',
          phPronEn || '',
          phWritEn || '',
          item.silentLetter || '',
          String(item.page || '')
        ].join(' ');
        var hay = normalizeSearch(combined);
        var matched = hay.indexOf(q) !== -1;
        if (!matched && qFold) {
          var hayFold = foldPhonetic(combined);
          matched = hayFold.indexOf(qFold) !== -1;
        }
        if (!matched) continue;
      }
      out.push({ idx: i + 1, item: item });
    }
    return out;
  }

  function renderRasmCardsHtml() {
    var filtered = getFilteredRasm();
    if (!filtered.length) {
      return (
        '<div class="ql-card" style="text-align:center;grid-column:1/-1;">' +
        biStack(
          'تلاش کے مطابق کوئی لفظ نہیں ملا۔',
          'Talash ke mutabiq koi lafz nahi mila.',
          'No matching Rasm-ul-Khat entries found.'
        ) +
        '</div>'
      );
    }
    var arrowIcon = getLang() === 'ur' ? 'arrow_back' : 'arrow_forward';
    var playAria = plainT('تلاوت سنیں', 'Tilawat Sunein', 'Play pronunciation');
    var html = '';
    for (var i = 0; i < filtered.length; i++) {
      var entry = filtered[i];
      var r = entry.item;
      var markLabel = r.silentMark === '×'
        ? ('× ' + (r.silentLetter || ''))
        : 'o';
      var markBadgeCls = r.silentMark === '×' ? 'ql-badge ql-badge-heavy' : 'ql-badge ql-badge-light';
      var pgNum = r.page || 47;
      html += (
        '<article class="ql-rasm-card" data-ql-action="speak" data-ar="' + esc(r.pronounced) + '" tabindex="0" role="button"' +
        ' aria-label="' + esc(playAria) + '">' +
        '<div class="ql-rasm-top">' +
        '<span class="ql-badge">' + numLabel(entry.idx) + '</span>' +
        '<div class="ql-actions-row" style="gap:5px;">' +
        '<span class="' + markBadgeCls + '"><span class="ql-ar" lang="ar" dir="rtl" style="font-size:16px;line-height:1.2;">' + esc(markLabel) + '</span></span>' +
        '<span class="ql-badge">' + biInline('ص ' + numLabel(pgNum), 'Safha ' + numLabel(pgNum), 'p. ' + numLabel(pgNum)) + '</span>' +
        '</div>' +
        '</div>' +
        '<div class="ql-rasm-pair">' +
        '<div class="ql-rasm-box">' +
        '<div class="ql-rasm-lbl">' + biInline('تحریر (لکھا ہوا)', 'Tehreer (Likha Hua)', 'Written') + '</div>' +
        '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(r.written, false) + '</span>' +
        '</div>' +
        '<span class="msr ql-rasm-arrow" aria-hidden="true">' + arrowIcon + '</span>' +
        '<div class="ql-rasm-box is-read">' +
        '<div class="ql-rasm-lbl">' + biInline('تلاوت (پڑھا جائے گا)', 'Tilawat (Padha Jayega)', 'Pronounced') + '</div>' +
        '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(r.pronounced, true) + '</span>' +
        '</div>' +
        '</div>' +
        '<div class="ql-rasm-ref">' +
        txWrap(r.referenceUr || '', 'span', 'ql-rasm-ref-txt') +
        '<span class="msr" style="font-size:19px;color:var(--ql-accent);" aria-hidden="true">volume_up</span>' +
        '</div>' +
        '</article>'
      );
    }
    return html;
  }

  function renderTajweedDiagramsPane() {
    var lang = getLang();
    var V = getVisuals();
    var te = root.TajweedEngine;
    var rules = (te && Array.isArray(te.RULES)) ? te.RULES : [];
    var listenPrefix = plainT('تجوید کی مثال سنیں: ', 'Tajweed ki misaal sunein: ', 'Play Tajweed example: ');

    var diagramsHtml = '';
    if (V) {
      var blocks = [
        {
          ur: 'نون ساکن اور تنوین کے ۴ قواعد کا بصری نقشہ',
          ro: 'Noon Sakinah o Tanween (4 Qawaid Flowchart)',
          en: 'Noon Sakinah & Tanween 4-Rule Flowchart',
          takhti: 8,
          svg: V.renderNoonMapSvg ? V.renderNoonMapSvg(lang, null) : ''
        },
        {
          ur: 'میم ساکن کے ۳ قواعد (ہونٹوں کی حالت)',
          ro: 'Meem Sakinah (3 Qawaid aur Lip States)',
          en: 'Meem Sakinah 3-Rule Flowchart',
          takhti: 22,
          svg: V.renderMeemMapSvg ? V.renderMeemMapSvg(lang) : ''
        },
        {
          ur: 'مد کی مقدار: ۲، ۴، ۵ اور ۶ حرکات کا تعاملی پیمانہ',
          ro: 'Madd Duration Beat Ruler (2 / 4 / 5 / 6 Harakat)',
          en: 'Interactive Madd Duration Beat Ruler (2-6 Beats)',
          takhti: 19,
          svg: V.renderMaddMeterSvg ? V.renderMaddMeterSvg(lang, null) : ''
        },
        {
          ur: 'قلقلہ (قُطْبُ جَدٍّ): بندش، جھٹکا اور صغریٰ بمقابلہ کبریٰ',
          ro: 'Qalqalah Biomechanics & Acoustic Bounce',
          en: 'Qalqalah Biomechanics & Bounce Wave',
          takhti: 11,
          svg: V.renderQalqalahWaveSvg ? V.renderQalqalahWaveSvg(lang) : ''
        },
        {
          ur: 'غُنّہ: خیشوم (ناک کے بانسے) سے ۲ حرکات کی گونج',
          ro: 'Ghunnah Nasal Resonance Chamber (Al-Khayshum)',
          en: 'Ghunnah Nasal Resonance Chamber (2 Beats)',
          takhti: 13,
          svg: V.renderGhunnahSvg ? V.renderGhunnahSvg(lang) : ''
        },
        {
          ur: 'لفظِ اللّٰہ اور را (ر) کے پُر و باریک ہونے کے قواعد',
          ro: 'Lafz-e-Allah aur Raa (ر) Heavy vs Light Matrix',
          en: 'Sacred Name Allah & Rules of Raa (Heavy vs Light)',
          takhti: 14,
          svg: (V.renderLaamRaaSvg ? V.renderLaamRaaSvg(lang, 'allah') : '') +
            '<div style="height:10px;"></div>' +
            (V.renderLaamRaaSvg ? V.renderLaamRaaSvg(lang, 'raa') : '')
        }
      ];

      diagramsHtml = '<div class="ql-diagrams-stack">';
      for (var d = 0; d < blocks.length; d++) {
        var bk = blocks[d];
        if (!bk.svg) continue;
        diagramsHtml += (
          '<section class="ql-diagram-block">' +
          '<div class="ql-diagram-head">' +
          '<div class="ql-sec-title">' + biStack(bk.ur, bk.ro, bk.en) + '</div>' +
          '<button type="button" class="ql-btn" style="min-height:36px;padding:3px 11px;" data-ql-action="open-takhti" data-takhti="' + bk.takhti + '">' +
          '<span class="msr" aria-hidden="true">menu_book</span>' +
          biInline('تختی ' + numLabel(bk.takhti), 'Takhti ' + numLabel(bk.takhti), 'Takhti ' + numLabel(bk.takhti)) +
          '</button>' +
          '</div>' +
          bk.svg +
          '</section>'
        );
      }
      diagramsHtml += '</div>';
    }

    var rulesHtml = '<div class="ql-tj-grid">';
    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      var swClr = TAJWEED_SWATCH_VAR[rule.id] || 'var(--ql-accent)';
      var words = Array.isArray(rule.sampleWords) ? rule.sampleWords : [];
      var linkedTakhti = TAJWEED_RULE_TAKHTI[rule.id];

      var chipsHtml = '<div class="ql-tj-samples tajweed-legend-sample" data-tajweed="on" dir="rtl">';
      for (var wi = 0; wi < words.length; wi++) {
        var word = words[wi];
        var renderedHtml = (te && typeof te.renderText === 'function')
          ? te.renderText(word, { enabled: true, onlyRule: rule.id })
          : esc(word);
        chipsHtml += (
          '<button type="button" class="ql-tj-word-chip" data-ql-action="speak" data-ar="' + esc(word) + '"' +
          ' aria-label="' + esc(listenPrefix + word) + '">' +
          '<span class="ql-ar ql-tj-sample" lang="ar" dir="rtl">' + (renderedHtml || esc(word)) + '</span>' +
          '<span class="msr ql-tj-chip-ico" aria-hidden="true">volume_up</span>' +
          '</button>'
        );
      }
      chipsHtml += '</div>';

      rulesHtml += (
        '<article class="ql-tj-card" style="--tj-clr:' + swClr + ';">' +
        '<div class="ql-tj-head">' +
        '<div style="display:flex;align-items:flex-start;gap:9px;">' +
        '<span class="ql-tj-swatch" style="background:' + swClr + ';"></span>' +
        '<div>' + biStack(rule.nameUr, rule.nameRo || rule.nameEn, rule.nameEn, 'strong', 'strong') + '</div>' +
        '</div>' +
        '<span class="ql-ar" style="font-size:21px;line-height:1.4;color:' + swClr + ';" lang="ar" dir="rtl">' + fmtAr(rule.nameAr, false) + '</span>' +
        '</div>' +
        '<div>' + biStack(rule.descUr, rule.descRo || rule.descEn || rule.desc, rule.descEn || rule.desc) + '</div>' +
        chipsHtml +
        (linkedTakhti
          ? '<div class="ql-actions-row"><button type="button" class="ql-btn" style="min-height:38px;padding:4px 11px;" data-ql-action="open-takhti" data-takhti="' + linkedTakhti + '">' +
            '<span class="msr" aria-hidden="true">menu_book</span>' +
            biInline('تختی ' + numLabel(linkedTakhti) + ' کی مشق', 'Takhti ' + numLabel(linkedTakhti) + ' ki Mashq', 'Practice Takhti ' + numLabel(linkedTakhti)) +
            '</button></div>'
          : '') +
        '</article>'
      );
    }
    rulesHtml += '</div>';

    return (
      diagramsHtml +
      '<section class="ql-card">' +
      '<div class="ql-hero-head">' +
      '<div>' +
      '<div class="ql-sec-title">' + biStack(
        'رنگین تجوید رہنما (' + numLabel(rules.length || 8) + ' بنیادی قواعد)',
        'Rangeen Tajweed Rehnuma (' + numLabel(rules.length || 8) + ' Buniyadi Qawaid)',
        'Offline Color-Coded Tajweed Guide (' + numLabel(rules.length || 8) + ' Core Rules)'
      ) + '</div>' +
      biStack(
        'ہر قاعدے کے کسی بھی رنگین قرآنی لفظ پر ٹیپ کر کے صحیح تلفظ سنیں۔',
        'Har qaaide ke kisi bhi rangeen Qurani lafz par tap kar ke sahih talaffuz sunein.',
        'Tap any color-coded Arabic word below to hear its accurate recitation.'
      ) +
      '</div>' +
      '</div>' +
      rulesHtml +
      '</section>'
    );
  }

  function renderRasmPane() {
    var pages = getPages();
    var p47 = null;
    var p48 = null;
    for (var p = 0; p < pages.length; p++) {
      if (pages[p].page === 47) p47 = pages[p];
      if (pages[p].page === 48) p48 = pages[p];
    }
    var p47Rule = '';
    if (p47 && p47.blocks) {
      for (var b = 0; b < p47.blocks.length; b++) {
        if (p47.blocks[b].type === 'rule_box' && p47.blocks[b].textUr) {
          p47Rule = p47.blocks[b].textUr;
          break;
        }
      }
    }
    var p48Footnotes = [];
    if (p48 && p48.blocks) {
      for (var b2 = 0; b2 < p48.blocks.length; b2++) {
        if (p48.blocks[b2].type === 'footnote' && Array.isArray(p48.blocks[b2].items)) {
          p48Footnotes = p48.blocks[b2].items;
        }
      }
    }

    var filteredCount = getFilteredRasm().length;
    var totalCount = (getCurriculum().rasmulKhat || []).length;

    var footnoteHtml = '';
    if (p48Footnotes.length) {
      footnoteHtml = '<div class="ql-footnote-box" style="flex-direction:column;align-items:stretch;gap:8px;">';
      for (var f = 0; f < p48Footnotes.length; f++) {
        footnoteHtml += txWrap(p48Footnotes[f].textUr || '', 'div');
      }
      footnoteHtml += '</div>';
    }

    var p47IntroHtml = p47Rule
      ? txWrap(
          p47Rule,
          'div',
          '',
          'Quran mein bohat jagah ا, و, ی likhe hue hain magar padhe nahi jaate; un par (o ×) ka nishaan hota hai. Sunne ke liye kisi bhi card par tap karein.',
          'In Quranic orthography, certain written Alif, Waw, or Ya letters carry a silent marker (o or x) and are not pronounced in continuous recitation. Tap any card to listen.'
        )
      : '';

    return (
      '<section class="ql-card ql-rasm-pane">' +
      '<div class="ql-hero-head">' +
      '<div>' +
      '<div class="ql-sec-title">' + biStack(
        'رسم الخط: ' + numLabel(totalCount) + ' اہم قرآنی الفاظ (صفحہ ' + numLabel(47) + ' تا ' + numLabel(48) + ')',
        'Rasm-ul-Khat: ' + numLabel(totalCount) + ' Aham Qurani Alfaaz (Safha ' + numLabel(47) + '-' + numLabel(48) + ')',
        'Rasm-ul-Khat: ' + numLabel(totalCount) + ' Quranic Orthography Words (pp. ' + numLabel(47) + '-' + numLabel(48) + ')'
      ) + '</div>' +
      p47IntroHtml +
      '</div>' +
      '<div class="ql-actions-row">' +
      '<button type="button" class="ql-btn ql-btn-primary" data-ql-action="open-takhti" data-takhti="25">' +
      '<span class="msr" aria-hidden="true">menu_book</span>' +
      biInline('تختی ' + numLabel(25) + ' کھولیں', 'Takhti ' + numLabel(25) + ' Kholein', 'Open Takhti ' + numLabel(25)) +
      '</button>' +
      '<button type="button" class="ql-btn" data-ql-action="open-page" data-page="47">' +
      '<span class="msr" aria-hidden="true">auto_stories</span>' +
      biInline('صفحہ ' + numLabel(47) + ' دیکھیں', 'Safha ' + numLabel(47) + ' Dekhein', 'Book p. ' + numLabel(47)) +
      '</button>' +
      '</div>' +
      '</div>' +

      '<div class="ql-search-wrap">' +
      '<span class="msr ql-search-ico" aria-hidden="true">search</span>' +
      '<input type="search" class="ql-search-input" data-ql-action="rasm-search" value="' + esc(state.rasmQuery) + '"' +
      ' placeholder="' + esc(plainT(
        'لفظ یا پارہ نمبر تلاش کریں (مثلاً انا، موسیٰ، پ ۲۹)...',
        'Lafz ya Para number talash karein (masalan Musa, Ana, Zakat, Para 29)...',
        'Search word or Para reference (e.g. Musa, Ana, Zakat, 29, Para)...'
      )) + '"' +
      ' aria-label="' + esc(plainT('رسم الخط تلاش کریں', 'Rasm-ul-Khat Talash Karein', 'Search Rasm-ul-Khat words')) + '">' +
      '</div>' +

      '<div class="ql-chip-row" style="align-items:center;justify-content:space-between;">' +
      '<div class="ql-actions-row">' +
      '<button type="button" class="ql-chip' + (state.rasmMarkFilter === 'all' ? ' is-active' : '') + '" data-ql-action="rasm-mark" data-mark="all">' + biInline('سب (' + numLabel(totalCount) + ')', 'Sab (' + numLabel(totalCount) + ')', 'All (' + numLabel(totalCount) + ')') + '</button>' +
      '<button type="button" class="ql-chip' + (state.rasmMarkFilter === 'o' ? ' is-active' : '') + '" data-ql-action="rasm-mark" data-mark="o">' + biInline('نشان (o) الفِ صامت', 'Nishaan (o) Alif-e-Samit', 'Silent Alif (o)') + '</button>' +
      '<button type="button" class="ql-chip' + (state.rasmMarkFilter === 'x' ? ' is-active' : '') + '" data-ql-action="rasm-mark" data-mark="x">' + biInline('نشان (×) و / ی', 'Nishaan (×) Waw / Ya', 'Silent Waw/Ya (x)') + '</button>' +
      '</div>' +
      '<span class="ql-badge ql-rasm-count">' + biInline(numLabel(filteredCount) + ' / ' + numLabel(totalCount) + ' الفاظ', numLabel(filteredCount) + ' / ' + numLabel(totalCount) + ' alfaaz', numLabel(filteredCount) + ' / ' + numLabel(totalCount) + ' words') + '</span>' +
      '</div>' +

      '<div class="ql-rasm-grid">' + renderRasmCardsHtml() + '</div>' +
      footnoteHtml +
      '</section>'
    );
  }

  function normWaqfArGlyph(s) {
    if (s === 'سکتہ') return 'سَكْتَة';
    if (s === 'وقفہ') return 'وَقْفَة';
    return s;
  }

  function renderWaqfSignGlyph(sign) {
    var sym = sign.symbol || '';
    if (sym === '○') {
      return (
        '<svg width="38" height="38" viewBox="0 0 42 42" aria-hidden="true">' +
        '<circle cx="21" cy="21" r="15" fill="none" stroke="currentColor" stroke-width="2.2"/>' +
        '<circle cx="21" cy="21" r="10.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 2.5"/>' +
        '<circle cx="21" cy="21" r="3" fill="currentColor"/>' +
        '</svg>'
      );
    }
    if (Array.isArray(sign.altSymbols) && sign.altSymbols.length >= 2) {
      return (
        '<div class="ql-waqf-sign-stack">' +
        '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(normWaqfArGlyph(sign.altSymbols[0]), false) + '</span>' +
        '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(normWaqfArGlyph(sign.altSymbols[1]), false) + '</span>' +
        '</div>'
      );
    }
    return '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(normWaqfArGlyph(sym), false) + '</span>';
  }

  function renderWaqfCardsHtml() {
    var signs = getCurriculum().waqfSigns || [];
    var V = getVisuals();
    var catMeta = {
      stop: { ur: 'ٹھہرنا بہتر', ro: 'Theharna Behtar', en: 'Stop' },
      continue: { ur: 'ملانا بہتر', ro: 'Milana Behtar', en: 'Continue' },
      special: { ur: 'خاص وقف', ro: 'Khas Waqf', en: 'Special' }
    };

    var cardsHtml = '';
    for (var i = 0; i < signs.length; i++) {
      var s = signs[i];
      var wm = getWaqfMeta(s.symbol) || {
        cat: 'special',
        nameUr: s.symbol,
        nameRo: s.symbol,
        nameEn: s.symbol,
        ro: tx(s.explanationUr),
        en: tx(s.explanationUr)
      };
      if (state.waqfFilter !== 'all' && wm.cat !== state.waqfFilter) continue;
      var cm = catMeta[wm.cat] || catMeta.special;
      var signalIco = (V && typeof V.renderWaqfSignalIcon === 'function')
        ? V.renderWaqfSignalIcon(wm.cat, s.symbol)
        : '';

      cardsHtml += (
        '<article class="ql-waqf-card ql-waqf-cat-' + wm.cat + '">' +
        '<div class="ql-waqf-sign-col">' +
        '<div class="ql-waqf-sign">' + renderWaqfSignGlyph(s) + '</div>' +
        signalIco +
        '</div>' +
        '<div style="flex:1;min-width:0;">' +
        '<div class="ql-actions-row" style="justify-content:space-between;margin-bottom:4px;">' +
        biInline(wm.nameUr, wm.nameRo || wm.nameEn, wm.nameEn) +
        '<span class="ql-badge" style="border-color:var(--waqf-clr);background:var(--waqf-soft);">' + biInline(cm.ur, cm.ro, cm.en) + '</span>' +
        '</div>' +
        txWrap(s.explanationUr, 'div', '', wm.ro, wm.en) +
        '</div>' +
        '</article>'
      );
    }
    return cardsHtml;
  }

  function renderStackedPrioritySvg(stackedSymbols) {
    var lang = getLang();
    var syms = Array.isArray(stackedSymbols) && stackedSymbols.length >= 2 ? stackedSymbols : ['صلے', 'ز', 'ق'];
    var topLbl = plainT('اوپر والی پر عمل', 'Oopar wali afzal', 'Top sign wins');
    var fontAttr = lang === 'ur'
      ? 'font-family="\'Jameel Noori Nastaleeq\', serif" font-weight="normal" font-size="12" direction="rtl" unicode-bidi="isolate"'
      : 'font-family="\'Inter\', system-ui, sans-serif" font-weight="600" font-size="9.5" direction="ltr"';

    return (
      '<div class="ql-stacked-svg-wrap">' +
      '<svg width="116" height="106" viewBox="0 0 116 106" role="img" aria-label="' + esc(topLbl) + '">' +
      '<rect x="1.5" y="1.5" width="113" height="103" rx="14" fill="var(--ql-card-2)" stroke="var(--ql-accent)" stroke-width="1.5" stroke-dasharray="4 3"/>' +
      /* Priority Arrow pointing upward to top sign */
      '<path d="M 22 80 L 22 24 M 16 31 L 22 23 L 28 31" fill="none" stroke="var(--ql-accent)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      /* Top Winner Pill */
      '<rect x="38" y="12" width="66" height="27" rx="8" fill="var(--ql-accent)" fill-opacity="0.16" stroke="var(--ql-accent)" stroke-width="1.6"/>' +
      '<text x="71" y="31" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="18" fill="var(--ql-accent)">' + esc(syms[0]) + '</text>' +
      /* Lower Stacked Signs (Dimmed) */
      '<text x="71" y="57" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="16" fill="var(--ql-muted)" opacity="0.65">' + esc(syms[1] || 'ز') + '</text>' +
      '<text x="71" y="77" text-anchor="middle" lang="ar" direction="rtl" unicode-bidi="isolate" font-family="\'AlQuran Neo v5x1\', serif" font-size="16" fill="var(--ql-muted)" opacity="0.45">' + esc(syms[2] || 'ق') + '</text>' +
      '<text x="58" y="96" text-anchor="middle" ' + fontAttr + ' fill="var(--ql-accent)">' + esc(topLbl) + '</text>' +
      '</svg>' +
      '</div>'
    );
  }

  function renderWaqfPane() {
    var signs = getCurriculum().waqfSigns || [];
    var counts = { all: signs.length, stop: 0, continue: 0, special: 0 };
    for (var i = 0; i < signs.length; i++) {
      var wm = getWaqfMeta(signs[i].symbol);
      var cat = wm ? wm.cat : 'special';
      counts[cat] = (counts[cat] || 0) + 1;
    }

    var pages = getPages();
    var p49 = null;
    for (var p = 0; p < pages.length; p++) {
      if (pages[p].page === 49) {
        p49 = pages[p];
        break;
      }
    }
    var p49Intro = '';
    var p49Note = null;
    if (p49 && p49.blocks) {
      for (var b = 0; b < p49.blocks.length; b++) {
        if (p49.blocks[b].type === 'rule_box' && p49.blocks[b].textUr) {
          p49Intro = p49.blocks[b].textUr;
        }
        if (p49.blocks[b].type === 'footnote' && p49.blocks[b].items && p49.blocks[b].items[0]) {
          p49Note = p49.blocks[b].items[0];
        }
      }
    }

    var stackedSymbols = (p49Note && p49Note.stackedExampleSymbols) ? p49Note.stackedExampleSymbols : ['صلے', 'ز', 'ق'];
    var introHtml = p49Intro
      ? txWrap(
          p49Intro,
          'div',
          '',
          'Quran-e-Pak padhte hue kahan theharna hai aur kahan mila kar padhna hai, is ke liye yeh 16 alamaat yaad rakhein.',
          'Essential Quranic pause and continuation signs printed in the Indo-Pak Mushaf.'
        )
      : biStack(
          'قرآن پاک پڑھتے ہوئے کہاں ٹھہرنا ہے اور کہاں ملا کر پڑھنا ہے، اس کے لیے یہ ۱۶ علامات یاد رکھیں۔',
          'Quran-e-Pak padhte hue kahan theharna hai aur kahan mila kar padhna hai, is ke liye yeh 16 alamaat yaad rakhein.',
          'Essential Quranic pause and continuation signs printed in the Indo-Pak Mushaf.'
        );

    var fallbackFootUr = '؎ ہدایت : (۱) جہاں کئی علامات (صلے / ز / ق) ہوں تو اوپر والی پر عمل بہتر ہے۔ (۲) آیت کے بیچ میں اگر سانس ٹوٹے تو تختی نمبر ۱۷ کے موافق سانس توڑے پھر کچھ پیچھے سے لوٹا کر پڑھے۔';
    var fallbackFootRo = 'Hidayat: (1) Jahan kai alamaat (صلے / ز / ق) oopar neeche hon to oopar wali par amal behtar hai. (2) Aayat ke beech mein agar saans toote to Takhti number 17 ke muwafiq saans tode phir kuch peechhe se lauta kar padhe.';
    var fallbackFootEn = '(1) When multiple Waqf signs appear stacked vertically (such as Sila over Za over Qaf), follow the topmost sign. (2) If your breath breaks mid-verse, stop according to Takhti 17 and resume from a few words earlier.';
    var footnoteBodyHtml = (p49Note && p49Note.textUr)
      ? txWrap(p49Note.textUr, 'div', '', fallbackFootRo, fallbackFootEn)
      : biStack(fallbackFootUr, fallbackFootRo, fallbackFootEn);

    return (
      '<section class="ql-card ql-waqf-pane">' +
      '<div class="ql-hero-head">' +
      '<div>' +
      '<div class="ql-sec-title">' + biStack(
        'علاماتِ وقف (صفحہ ' + numLabel(49) + ' کی تمام ' + numLabel(counts.all) + ' مستند علامات)',
        'Alamaat-e-Waqf (Safha ' + numLabel(49) + ' ki Tamaam ' + numLabel(counts.all) + ' Mustanad Alamaat)',
        numLabel(counts.all) + ' Authentic Indo-Pak Waqf Signs (Page ' + numLabel(49) + ')'
      ) + '</div>' +
      introHtml +
      '</div>' +
      '<div class="ql-actions-row">' +
      '<button type="button" class="ql-btn ql-btn-primary" data-ql-action="open-takhti" data-takhti="26">' +
      '<span class="msr" aria-hidden="true">menu_book</span>' +
      biInline('تختی ' + numLabel(26) + ' کھولیں', 'Takhti ' + numLabel(26) + ' Kholein', 'Open Takhti ' + numLabel(26)) +
      '</button>' +
      '<button type="button" class="ql-btn" data-ql-action="open-page" data-page="49">' +
      '<span class="msr" aria-hidden="true">auto_stories</span>' +
      biInline('صفحہ ' + numLabel(49) + ' دیکھیں', 'Safha ' + numLabel(49) + ' Dekhein', 'Book p. ' + numLabel(49)) +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div class="ql-chip-row">' +
      '<button type="button" class="ql-chip' + (state.waqfFilter === 'all' ? ' is-active' : '') + '" data-ql-action="waqf-filter" data-filter="all">' + biInline('سب (' + numLabel(counts.all) + ')', 'Sab (' + numLabel(counts.all) + ')', 'All (' + numLabel(counts.all) + ')') + '</button>' +
      '<button type="button" class="ql-chip' + (state.waqfFilter === 'stop' ? ' is-active' : '') + '" data-ql-action="waqf-filter" data-filter="stop">' + biInline('ٹھہرنا بہتر (' + numLabel(counts.stop) + ')', 'Theharna Behtar (' + numLabel(counts.stop) + ')', 'Stop (' + numLabel(counts.stop) + ')') + '</button>' +
      '<button type="button" class="ql-chip' + (state.waqfFilter === 'continue' ? ' is-active' : '') + '" data-ql-action="waqf-filter" data-filter="continue">' + biInline('ملانا بہتر (' + numLabel(counts.continue) + ')', 'Milana Behtar (' + numLabel(counts.continue) + ')', 'Continue (' + numLabel(counts.continue) + ')') + '</button>' +
      '<button type="button" class="ql-chip' + (state.waqfFilter === 'special' ? ' is-active' : '') + '" data-ql-action="waqf-filter" data-filter="special">' + biInline('خاص وقف (' + numLabel(counts.special) + ')', 'Khas Waqf (' + numLabel(counts.special) + ')', 'Special (' + numLabel(counts.special) + ')') + '</button>' +
      '</div>' +
      '<div class="ql-waqf-grid">' + renderWaqfCardsHtml() + '</div>' +
      '<div class="ql-footnote-box">' +
      renderStackedPrioritySvg(stackedSymbols) +
      '<div style="flex:1 1 180px;min-width:0;">' +
      '<div style="margin-bottom:6px;">' + biInline('ہردوئی ایڈیشن کی اہم ہدایت (متعدد علامات)', 'Hardoi Edition ki Aham Hidayat (Mutaaddid Alamaat)', 'Hardoi Edition Key Note (Stacked Signs)') + '</div>' +
      footnoteBodyHtml +
      '<div class="ql-actions-row" style="margin-top:10px;">' +
      '<button type="button" class="ql-btn" data-ql-action="open-takhti" data-takhti="17">' +
      '<span class="msr" aria-hidden="true">menu_book</span>' +
      biInline('تختی ' + numLabel(17) + ' (وقف کے قاعدے) کھولیں', 'Takhti ' + numLabel(17) + ' (Waqf ke Qaaide) Kholein', 'Open Takhti ' + numLabel(17) + ' (Rules of Waqf)') +
      '</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</section>'
    );
  }

  function renderTajweedHubView() {
    var tab = state.tajweedTab || 'diagrams';
    var rasmTotal = (getCurriculum().rasmulKhat || []).length || 28;
    var waqfTotal = (getCurriculum().waqfSigns || []).length || 16;

    var pills = (
      '<div class="ql-inner-pills" role="tablist">' +
      '<button type="button" class="ql-inner-pill' + (tab === 'diagrams' ? ' is-active' : '') + '" role="tab" aria-selected="' + (tab === 'diagrams' ? 'true' : 'false') + '" data-ql-action="tajweed-tab" data-tab="diagrams">' +
      '<span class="msr" aria-hidden="true">account_tree</span>' +
      biInline('تجویدی نقشے', 'Tajweed Diagrams', 'Tajweed Diagrams') +
      '</button>' +
      '<button type="button" class="ql-inner-pill' + (tab === 'rasm' ? ' is-active' : '') + '" role="tab" aria-selected="' + (tab === 'rasm' ? 'true' : 'false') + '" data-ql-action="tajweed-tab" data-tab="rasm">' +
      '<span class="msr" aria-hidden="true">spellcheck</span>' +
      biInline('رسم الخط (' + numLabel(rasmTotal) + ')', 'Rasm-ul-Khat (' + numLabel(rasmTotal) + ')', 'Rasm-ul-Khat (' + numLabel(rasmTotal) + ')') +
      '</button>' +
      '<button type="button" class="ql-inner-pill' + (tab === 'waqf' ? ' is-active' : '') + '" role="tab" aria-selected="' + (tab === 'waqf' ? 'true' : 'false') + '" data-ql-action="tajweed-tab" data-tab="waqf">' +
      '<span class="msr" aria-hidden="true">pause_circle</span>' +
      biInline('علاماتِ وقف (' + numLabel(waqfTotal) + ')', 'Waqf Signs (' + numLabel(waqfTotal) + ')', 'Waqf Signs (' + numLabel(waqfTotal) + ')') +
      '</button>' +
      '</div>'
    );

    var pane = tab === 'rasm'
      ? renderRasmPane()
      : (tab === 'waqf' ? renderWaqfPane() : renderTajweedDiagramsPane());

    return '<div class="ql-view-tajweed">' + pills + '<div class="ql-tajweed-pane-slot">' + pane + '</div></div>';
  }

  /* ------------------------------------------------------------------------
     PILLAR 4: HARDOI TEACHER & PARENT HANDBOOK + QARI MASHQ VIDEOS (94)
     ------------------------------------------------------------------------ */
  function getPageByNum(num) {
    var pages = getPages();
    for (var i = 0; i < pages.length; i++) {
      if (pages[i].page === num) return pages[i];
    }
    return null;
  }

  function renderHandbookForeword() {
    var p1 = getPageByNum(1);
    var p2 = getPageByNum(2);
    if (!p2) return '';

    var p1Block = (p1 && p1.blocks && p1.blocks[0]) ? p1.blocks[0] : null;
    var hadithHtml = '';
    if (p1Block && p1Block.hadithAr) {
      hadithHtml = (
        '<div class="ql-dua-banner" data-ql-action="speak" data-ar="' + esc(p1Block.hadithAr) + '" role="button" tabindex="0">' +
        '<div class="ql-ar" lang="ar" dir="rtl">' + fmtAr(p1Block.hadithAr, true) + '</div>' +
        txWrap(
          p1Block.hadithUr || '',
          'div',
          '',
          'Tum mein sab se behtar woh hai jo Quran seekhe aur sikhaye.',
          'The best among you are those who learn the Quran and teach it.'
        ) +
        '</div>'
      );
    }

    var blocks = p2.blocks || [];
    var bodyHtml = '';
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (b.type === 'dua_banner') {
        var line = (b.lines && b.lines[0]) ? b.lines[0] : (b.textUr || '');
        bodyHtml += (
          '<div class="ql-dua-banner" data-ql-action="speak" data-ar="' + esc(line) + '" role="button" tabindex="0">' +
          '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(line, false) + '</span>' +
          '</div>'
        );
      } else if (b.type === 'heading') {
        bodyHtml += '<div style="margin:6px 0 10px;text-align:center;">' + txWrap(b.textUr, 'h4') + '</div>';
      } else if (b.type === 'prose' && b.role === 'signature') {
        var dates = (b.datesUr || []).map(function (d) {
          return '<span class="ql-badge">' + txWrap(d, 'span') + '</span>';
        }).join(' ');
        bodyHtml += (
          '<div class="ql-sig-box">' +
          '<div>' + txWrap(b.textUr, 'div') + '</div>' +
          (dates ? '<div class="ql-actions-row" style="justify-content:center;margin-top:8px;">' + dates + '</div>' : '') +
          '</div>'
        );
      } else if (b.type === 'prose') {
        bodyHtml += '<div style="margin-bottom:10px;">' + txWrap(b.textUr, 'p', 'ql-prose-p') + '</div>';
      }
    }

    return (
      '<section class="ql-card ql-hb-sec" data-hb-sec="foreword"' + (state.handbookSection !== 'all' && state.handbookSection !== 'foreword' ? ' hidden' : '') + '>' +
      '<div class="ql-hero-head">' +
      '<div>' +
      '<div class="ql-sec-title">' + biStack(
        'پیش لفظ: محی السنۃ حضرت مولانا شاہ محمد ابرار الحق ہردوئی رحمۃ اللہ علیہ',
        'Pesh-e-Lafz: Muhyi-us-Sunnah Hazrat Maulana Shah Muhammad Abrar-ul-Haq Hardoi (RH)',
        'Foreword by Muhyi-us-Sunnah Maulana Shah Muhammad Abrar-ul-Haq Hardoi (RH)'
      ) + '</div>' +
      biStack(
        'اصل ہردوئی ایڈیشن صفحہ ' + numLabel(1) + ' تا ' + numLabel(2),
        'Asl Hardoi Edition Safha ' + numLabel(1) + ' ta ' + numLabel(2),
        'Authentic Hardoi Edition Front Matter (Pages ' + numLabel(1) + '-' + numLabel(2) + ')'
      ) +
      '</div>' +
      '<button type="button" class="ql-btn" data-ql-action="open-page" data-page="2">' +
      '<span class="msr" aria-hidden="true">auto_stories</span>' +
      biInline('صفحہ ' + numLabel(2) + ' دیکھیں', 'Safha ' + numLabel(2) + ' Dekhein', 'Book p. ' + numLabel(2)) +
      '</button>' +
      '</div>' +
      hadithHtml +
      bodyHtml +
      '</section>'
    );
  }

  function renderHandbookGuidance() {
    var p3 = getPageByNum(3);
    var p4 = getPageByNum(4);
    var html = '';
    var isHidden = state.handbookSection !== 'all' && state.handbookSection !== 'guidance';

    if (p3) {
      var p3Items = [];
      for (var i = 0; i < (p3.blocks || []).length; i++) {
        if (p3.blocks[i].type === 'prose' && p3.blocks[i].textUr) {
          p3Items.push(p3.blocks[i].textUr);
        }
      }
      if (p4 && p4.blocks && p4.blocks[0] && p4.blocks[0].type === 'prose') {
        p3Items.push(p4.blocks[0].textUr);
      }
      var p3Html = '<div class="ql-prose-list">';
      for (var j = 0; j < p3Items.length; j++) {
        p3Html += txWrap(p3Items[j], 'p', 'ql-prose-p');
      }
      p3Html += '</div>';

      html += (
        '<section class="ql-card ql-hb-sec" data-hb-sec="guidance"' + (isHidden ? ' hidden' : '') + '>' +
        '<div class="ql-hero-head">' +
        '<div>' +
        '<div class="ql-sec-title">' + biStack(
          'ضروری گزارش: اہم ہدایات و طریقہ تعلیم (صفحہ ' + numLabel(3) + ' تا ' + numLabel(4) + ')',
          'Zaroori Guzarish: Aham Hidayat o Tareeqa-e-Taleem (Safha ' + numLabel(3) + '-' + numLabel(4) + ')',
          'Essential Guidelines & Teaching Methodology (Pages ' + numLabel(3) + '-' + numLabel(4) + ')'
        ) + '</div>' +
        biStack(
          'بچوں کو نرمی، محبت اور پختہ مشق کے ساتھ پڑھانے کے بنیادی ہردوئی اصول۔',
          'Bachchon ko narmi, mohabbat aur pukhta mashq ke saath parhane ke buniyadi Hardoi usool.',
          'Core Hardoi pedagogical principles for parents and teachers guiding beginners gently and thoroughly.'
        ) +
        '</div>' +
        '<button type="button" class="ql-btn" data-ql-action="open-page" data-page="3">' +
        '<span class="msr" aria-hidden="true">auto_stories</span>' +
        biInline('صفحہ ' + numLabel(3) + ' دیکھیں', 'Safha ' + numLabel(3) + ' Dekhein', 'Book p. ' + numLabel(3)) +
        '</button>' +
        '</div>' +
        p3Html +
        '</section>'
      );
    }

    if (p4) {
      var blocks = p4.blocks || [];
      var secHtml = '';
      for (var k = 1; k < blocks.length; k++) {
        var bk = blocks[k];
        if (bk.type === 'heading') {
          secHtml += '<div style="margin:14px 0 8px;">' + txWrap(bk.textUr, 'h4') + '</div>';
        } else if (bk.type === 'list') {
          secHtml += '<ol class="ql-hb-list">';
          var items = bk.items || [];
          for (var m = 0; m < items.length; m++) {
            var it = items[m];
            secHtml += (
              '<li>' +
              '<span class="ql-hb-num">' + esc(numLabel(it.num || (m + 1))) + '</span>' +
              '<div style="flex:1;">' +
              txWrap(it.textUr || '', 'div') +
              (it.citationUr ? '<span class="ql-badge" style="margin-top:4px;">' + txWrap(it.citationUr, 'span') + '</span>' : '') +
              '</div>' +
              '</li>'
            );
          }
          secHtml += '</ol>';
        } else if (bk.type === 'prose') {
          secHtml += '<div style="margin:8px 0;">' + txWrap(bk.textUr, 'p', 'ql-prose-p') + '</div>';
        }
      }

      html += (
        '<section class="ql-card ql-hb-sec" data-hb-sec="guidance"' + (isHidden ? ' hidden' : '') + '>' +
        '<div class="ql-hero-head">' +
        '<div>' +
        '<div class="ql-sec-title">' + biStack(
          'ہدایات برائے معلمین، تلاوت کے ' + numLabel(3) + ' فائدے اور ' + numLabel(2) + ' آداب (صفحہ ' + numLabel(4) + ')',
          'Hidayat Baraaye Muallimeen, Tilawat ke ' + numLabel(3) + ' Faaide aur ' + numLabel(2) + ' Aadaab (Safha ' + numLabel(4) + ')',
          'Teacher Guidelines, ' + numLabel(3) + ' Benefits & ' + numLabel(2) + ' Adab of Tilawat (Page ' + numLabel(4) + ')'
        ) + '</div>' +
        '</div>' +
        '<button type="button" class="ql-btn" data-ql-action="open-page" data-page="4">' +
        '<span class="msr" aria-hidden="true">auto_stories</span>' +
        biInline('صفحہ ' + numLabel(4) + ' دیکھیں', 'Safha ' + numLabel(4) + ' Dekhein', 'Book p. ' + numLabel(4)) +
        '</button>' +
        '</div>' +
        secHtml +
        '</section>'
      );
    }

    return html;
  }

  function collectMergedHidayatGroups() {
    if (state.hidayatCache) return state.hidayatCache;
    var hidayatPages = [5, 6, 7, 8, 9, 25, 26, 27];
    var groups = [];
    var byKey = {};

    for (var i = 0; i < hidayatPages.length; i++) {
      var pgNum = hidayatPages[i];
      var pg = getPageByNum(pgNum);
      if (!pg || !Array.isArray(pg.blocks)) continue;

      for (var b = 0; b < pg.blocks.length; b++) {
        var blk = pg.blocks[b];
        if (blk.type !== 'hidayat') continue;
        var forT = Array.isArray(blk.forTakhtis) ? blk.forTakhtis : [];
        var key = 'hidayat-' + forT.join('-');
        var grp = byKey[key];
        if (!grp) {
          grp = {
            id: key,
            forTakhtis: forT.slice(),
            titleUr: blk.titleUr || ('ہدایت تختی ' + forT.map(numLabel).join('، ')),
            pages: [pgNum],
            points: [],
            proseParts: [],
            examplesAr: []
          };
          byKey[key] = grp;
          groups.push(grp);
        } else {
          if (grp.pages.indexOf(pgNum) === -1) grp.pages.push(pgNum);
          if (!grp.titleUr && blk.titleUr) grp.titleUr = blk.titleUr;
        }

        if (Array.isArray(blk.examplesAr)) {
          for (var e = 0; e < blk.examplesAr.length; e++) {
            if (grp.examplesAr.indexOf(blk.examplesAr[e]) === -1) {
              grp.examplesAr.push(blk.examplesAr[e]);
            }
          }
        }

        var pts = Array.isArray(blk.points) ? blk.points : [];
        if (pts.length > 0) {
          for (var pi = 0; pi < pts.length; pi++) {
            var pt = pts[pi];
            var lastPt = grp.points.length ? grp.points[grp.points.length - 1] : null;
            if (pt.continuedFromPreviousPage && lastPt && lastPt.num === pt.num) {
              if (pt.textUr) lastPt.textParts.push(pt.textUr);
              if (Array.isArray(pt.makharijItems)) lastPt.makharijItems = (lastPt.makharijItems || []).concat(pt.makharijItems);
              if (pt.ruleBox) lastPt.ruleBox = pt.ruleBox;
              if (Array.isArray(pt.closingMakharijItems)) lastPt.closingMakharijItems = (lastPt.closingMakharijItems || []).concat(pt.closingMakharijItems);
              if (Array.isArray(pt.arabicExamples)) lastPt.arabicExamples = (lastPt.arabicExamples || []).concat(pt.arabicExamples);
            } else {
              grp.points.push({
                num: pt.num,
                marker: pt.marker || null,
                markerUr: pt.markerUr || null,
                unnumbered: !!pt.unnumbered,
                continuesOnNextPage: !!pt.continuesOnNextPage,
                textParts: pt.textUr ? [pt.textUr] : [],
                letterNamesAr: Array.isArray(pt.letterNamesAr) ? pt.letterNamesAr.slice() : null,
                makharijItems: Array.isArray(pt.makharijItems) ? pt.makharijItems.slice() : null,
                ruleBox: pt.ruleBox || null,
                closingMakharijItems: Array.isArray(pt.closingMakharijItems) ? pt.closingMakharijItems.slice() : null,
                arabicExamples: Array.isArray(pt.arabicExamples) ? pt.arabicExamples.slice() : null
              });
            }
          }
        } else if (blk.textUr) {
          var tailPt = grp.points.length ? grp.points[grp.points.length - 1] : null;
          if (blk.isContinuation && tailPt && tailPt.continuesOnNextPage) {
            tailPt.textParts.push(blk.textUr);
            tailPt.continuesOnNextPage = false;
          } else {
            grp.proseParts.push(blk.textUr);
          }
        }
      }
    }
    state.hidayatCache = groups;
    return groups;
  }

  function renderHidayatPoint(pt) {
    var lang = getLang();
    var markerTxt = formatPointMarker(pt);
    var markerHtml = markerTxt
      ? '<span class="ql-badge" style="margin-inline-end:6px;">' + esc(markerTxt) + '</span>'
      : '';

    var out = '<div class="ql-acc-point">';
    if (pt.textParts && pt.textParts.length) {
      var textCls = lang === 'ur' ? 'ql-ur' : (lang === 'ro' ? 'ql-ro' : 'ql-en');
      var textLang = lang === 'ur' ? 'ur' : (lang === 'ro' ? 'ur-Latn' : 'en');
      var textDir = lang === 'ur' ? 'rtl' : 'ltr';
      out += '<div class="' + textCls + '" lang="' + textLang + '" dir="' + textDir + '">' + markerHtml + joinTranslatedParts(pt.textParts) + '</div>';
    }

    if (pt.letterNamesAr && pt.letterNamesAr.length) {
      out += '<div class="ql-ex-chips">';
      for (var i = 0; i < pt.letterNamesAr.length; i++) {
        var ln = pt.letterNamesAr[i];
        out += (
          '<button type="button" class="ql-ex-chip" data-ql-action="speak" data-ar="' + esc(ln) + '">' +
          '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(ln, false) + '</span>' +
          '</button>'
        );
      }
      out += '</div>';
    }

    if (pt.makharijItems && pt.makharijItems.length) {
      for (var m = 0; m < pt.makharijItems.length; m++) {
        var mi = pt.makharijItems[m];
        out += (
          '<div class="ql-mk-note-row">' +
          '<button type="button" class="ql-ex-chip" style="background:var(--ql-card);" data-ql-action="speak" data-ar="' + esc(mi.lettersAr) + '">' +
          '<span class="ql-ar" style="font-size:24px;" lang="ar" dir="rtl">' + fmtAr(mi.lettersAr, false) + '</span>' +
          '</button>' +
          '<div style="flex:1 1 160px;min-width:0;">' + txWrap(mi.textUr, 'div') + '</div>' +
          '</div>'
        );
      }
    }

    if (pt.ruleBox) {
      var rb = pt.ruleBox;
      var rbChips = '';
      if (Array.isArray(rb.lettersAr)) {
        rbChips = '<div class="ql-ex-chips">';
        for (var r = 0; r < rb.lettersAr.length; r++) {
          rbChips += (
            '<button type="button" class="ql-ex-chip" style="background:var(--ql-card);" data-ql-action="speak" data-ar="' + esc(rb.lettersAr[r]) + '">' +
            '<span class="ql-ar" style="font-size:25px;" lang="ar" dir="rtl">' + fmtAr(rb.lettersAr[r], false) + '</span>' +
            '</button>'
          );
        }
        rbChips += '</div>';
      }
      out += (
        '<div class="ql-rule-callout">' +
        (rb.titleUr ? '<div>' + txWrap(rb.titleUr, 'strong') + '</div>' : '') +
        txWrap(rb.textUr || '', 'div') +
        rbChips +
        '</div>'
      );
    }

    if (pt.closingMakharijItems && pt.closingMakharijItems.length) {
      for (var c = 0; c < pt.closingMakharijItems.length; c++) {
        var ci = pt.closingMakharijItems[c];
        out += (
          '<div class="ql-mk-note-row">' +
          '<button type="button" class="ql-ex-chip" style="background:var(--ql-card);" data-ql-action="speak" data-ar="' + esc(ci.lettersAr) + '">' +
          '<span class="ql-ar" style="font-size:24px;" lang="ar" dir="rtl">' + fmtAr(ci.lettersAr, false) + '</span>' +
          '</button>' +
          '<div style="flex:1 1 160px;min-width:0;">' + txWrap(ci.textUr, 'div') + '</div>' +
          '</div>'
        );
      }
    }

    if (pt.arabicExamples && pt.arabicExamples.length) {
      out += '<div class="ql-ex-chips">';
      for (var ae = 0; ae < pt.arabicExamples.length; ae++) {
        out += (
          '<button type="button" class="ql-ex-chip" data-ql-action="speak" data-ar="' + esc(pt.arabicExamples[ae]) + '">' +
          '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(pt.arabicExamples[ae], true) + '</span>' +
          '<span class="msr" style="font-size:16px;color:var(--ql-accent);" aria-hidden="true">volume_up</span>' +
          '</button>'
        );
      }
      out += '</div>';
    }

    out += '</div>';
    return out;
  }

  function renderHidayatBodyInner(g) {
    var pgRangeUr = g.pages.length > 1
      ? ('صفحہ ' + numLabel(g.pages[0]) + ' تا ' + numLabel(g.pages[g.pages.length - 1]))
      : ('صفحہ ' + numLabel(g.pages[0]));
    var pgRangeRo = g.pages.length > 1
      ? ('Safha ' + numLabel(g.pages[0]) + '-' + numLabel(g.pages[g.pages.length - 1]))
      : ('Safha ' + numLabel(g.pages[0]));
    var pgRangeEn = g.pages.length > 1
      ? ('pp. ' + numLabel(g.pages[0]) + '-' + numLabel(g.pages[g.pages.length - 1]))
      : ('p. ' + numLabel(g.pages[0]));

    var bodyInner = '';
    for (var p = 0; p < g.points.length; p++) {
      bodyInner += renderHidayatPoint(g.points[p]);
    }
    for (var pr = 0; pr < g.proseParts.length; pr++) {
      bodyInner += '<div style="margin:10px 0;">' + txWrap(g.proseParts[pr], 'p', 'ql-prose-p') + '</div>';
    }
    if (g.examplesAr.length) {
      bodyInner += '<div class="ql-ex-chips">';
      for (var ex = 0; ex < g.examplesAr.length; ex++) {
        var exWord = g.examplesAr[ex];
        bodyInner += (
          '<button type="button" class="ql-ex-chip" data-ql-action="speak" data-ar="' + esc(exWord) + '">' +
          '<span class="ql-ar" lang="ar" dir="rtl">' + fmtAr(exWord, true) + '</span>' +
          '<span class="msr" style="font-size:16px;color:var(--ql-accent);" aria-hidden="true">volume_up</span>' +
          '</button>'
        );
      }
      bodyInner += '</div>';
    }
    bodyInner += '<div class="ql-actions-row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--ql-border-sub);">';
    for (var tIdx = 0; tIdx < g.forTakhtis.length; tIdx++) {
      var tid = g.forTakhtis[tIdx];
      bodyInner += (
        '<button type="button" class="ql-btn ql-btn-primary" data-ql-action="open-takhti" data-takhti="' + tid + '">' +
        '<span class="msr" aria-hidden="true">menu_book</span>' +
        biInline('تختی ' + numLabel(tid) + ' کھولیں', 'Takhti ' + numLabel(tid) + ' Kholein', 'Open Takhti ' + numLabel(tid)) +
        '</button>'
      );
    }
    bodyInner += (
      '<button type="button" class="ql-btn" data-ql-action="open-page" data-page="' + g.pages[0] + '">' +
      '<span class="msr" aria-hidden="true">auto_stories</span>' +
      biInline(pgRangeUr + ' دیکھیں', pgRangeRo + ' Dekhein', 'View ' + pgRangeEn) +
      '</button>' +
      '</div>'
    );
    return bodyInner;
  }

  function renderHandbookHidayat() {
    var groups = collectMergedHidayatGroups();
    var allOpen = true;
    for (var chk = 0; chk < groups.length; chk++) {
      if (!state.openHidayatIds[groups[chk].id]) {
        allOpen = false;
        break;
      }
    }

    var accHtml = '<div class="ql-acc-list">';
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      var isOpen = !!state.openHidayatIds[g.id];
      var firstT = findTakhti(g.forTakhtis[0]);
      var takhtiNumsJoinedUr = g.forTakhtis.map(numLabel).join('، ');
      var takhtiNumsJoinedLat = g.forTakhtis.map(numLabel).join(', ');
      var roTitle = firstT && firstT.titleRo
        ? ('Hidayat Takhti ' + takhtiNumsJoinedLat + ' - ' + firstT.titleRo)
        : tx(g.titleUr, 'Hidayat Takhti ' + takhtiNumsJoinedLat, 'Guidance Takhti ' + takhtiNumsJoinedLat);
      var enTitle = firstT && firstT.titleEn
        ? ('Takhti ' + takhtiNumsJoinedLat + ' - ' + firstT.titleEn)
        : tx(g.titleUr, 'Hidayat Takhti ' + takhtiNumsJoinedLat, 'Takhti ' + takhtiNumsJoinedLat);

      var pgRangeUr = g.pages.length > 1
        ? ('صفحہ ' + numLabel(g.pages[0]) + ' تا ' + numLabel(g.pages[g.pages.length - 1]))
        : ('صفحہ ' + numLabel(g.pages[0]));
      var pgRangeRo = g.pages.length > 1
        ? ('Safha ' + numLabel(g.pages[0]) + '-' + numLabel(g.pages[g.pages.length - 1]))
        : ('Safha ' + numLabel(g.pages[0]));
      var pgRangeEn = g.pages.length > 1
        ? ('pp. ' + numLabel(g.pages[0]) + '-' + numLabel(g.pages[g.pages.length - 1]))
        : ('p. ' + numLabel(g.pages[0]));

      accHtml += (
        '<article class="ql-acc-item" data-acc-id="' + esc(g.id) + '">' +
        '<button type="button" class="ql-acc-head" data-ql-action="toggle-hidayat" data-hid="' + esc(g.id) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;flex:1;">' +
        '<span class="ql-badge ql-badge-accent">' +
        biInline('تختی ' + takhtiNumsJoinedUr, 'Takhti ' + takhtiNumsJoinedLat, 'Takhti ' + takhtiNumsJoinedLat) +
        '</span>' +
        '<div style="flex:1;min-width:180px;">' + biStack(g.titleUr, roTitle, enTitle, 'strong', 'strong') + '</div>' +
        '<span class="ql-badge">' + biInline(pgRangeUr, pgRangeRo, pgRangeEn) + '</span>' +
        '</div>' +
        '<span class="msr ql-acc-chev" aria-hidden="true">' + (isOpen ? 'expand_less' : 'expand_more') + '</span>' +
        '</button>' +
        '<div class="ql-acc-body" data-rendered="' + (isOpen ? '1' : '0') + '"' + (isOpen ? '' : ' hidden') + '>' +
        (isOpen ? renderHidayatBodyInner(g) : '') +
        '</div>' +
        '</article>'
      );
    }
    accHtml += '</div>';

    var isHidden = state.handbookSection !== 'all' && state.handbookSection !== 'hidayat';

    return (
      '<section class="ql-card ql-hb-sec" data-hb-sec="hidayat"' + (isHidden ? ' hidden' : '') + '>' +
      '<div class="ql-hero-head">' +
      '<div>' +
      '<div class="ql-sec-title">' + biStack(
        'تختی وار ہردوئی ہدایات برائے معلمین (صفحہ ' + numLabel(5) + ' تا ' + numLabel(9) + ' اور ' + numLabel(25) + ' تا ' + numLabel(27) + ')',
        'Takhti-war Hardoi Hidayat Baraaye Muallimeen (Safha ' + numLabel(5) + '-' + numLabel(9) + ' aur ' + numLabel(25) + '-' + numLabel(27) + ')',
        'Per-Takhti Hardoi Teacher Hidayat Index (Pages ' + numLabel(5) + '-' + numLabel(9) + ' & ' + numLabel(25) + '-' + numLabel(27) + ')'
      ) + '</div>' +
      biStack(
        'ہر تختی کے پڑھانے کا مستند طریقہ، ہجے کی ترتیب اور عملی مثالیں۔ کسی بھی تختی پر براہِ راست جانے کے لیے بٹن دبائیں۔',
        'Har Takhti ke parhane ka mustanad tareeqa, hijjay ki tarteeb aur amali misaalein. Kisi bhi Takhti par seedha jaane ke liye button dabayein.',
        'Complete lesson-by-lesson Hardoi teaching instructions, Hijje breakdowns, and tap-to-hear examples with 1-tap Takhti links.'
      ) +
      '</div>' +
      '<button type="button" class="ql-btn ql-toggle-all-hb" data-ql-action="toggle-all-hidayat" data-open="' + (allOpen ? '0' : '1') + '">' +
      '<span class="msr" aria-hidden="true">' + (allOpen ? 'unfold_less' : 'unfold_more') + '</span>' +
      '<span class="ql-toggle-all-lbl">' +
      (allOpen
        ? biInline('سب بند کریں', 'Sab Band Karein', 'Collapse All')
        : biInline('سب کھولیں', 'Sab Kholein', 'Expand All')) +
      '</span>' +
      '</button>' +
      '</div>' +
      accHtml +
      '</section>'
    );
  }

  function renderHandbookGuidePane() {
    var sec = state.handbookSection;
    var navHtml = (
      '<div class="ql-chip-row">' +
      '<button type="button" class="ql-chip' + (sec === 'all' ? ' is-active' : '') + '" data-ql-action="hb-section" data-section="all">' + biInline('مکمل رہنما', 'Mukammal Rehnuma', 'Complete Handbook') + '</button>' +
      '<button type="button" class="ql-chip' + (sec === 'foreword' ? ' is-active' : '') + '" data-ql-action="hb-section" data-section="foreword">' + biInline('پیش لفظ (ص ' + numLabel(2) + ')', 'Pesh-e-Lafz (Safha ' + numLabel(2) + ')', 'Foreword (p. ' + numLabel(2) + ')') + '</button>' +
      '<button type="button" class="ql-chip' + (sec === 'guidance' ? ' is-active' : '') + '" data-ql-action="hb-section" data-section="guidance">' + biInline('معلمین و آداب (ص ' + numLabel(3) + '-' + numLabel(4) + ')', 'Muallimeen o Aadaab (Safha ' + numLabel(3) + '-' + numLabel(4) + ')', 'Teachers & Adab (pp. ' + numLabel(3) + '-' + numLabel(4) + ')') + '</button>' +
      '<button type="button" class="ql-chip' + (sec === 'hidayat' ? ' is-active' : '') + '" data-ql-action="hb-section" data-section="hidayat">' + biInline('تختی وار ہدایات', 'Takhti-war Hidayat', 'Takhti Hidayat') + '</button>' +
      '</div>'
    );

    return (
      '<div class="ql-hb-guide-pane">' +
      navHtml +
      renderHandbookForeword() +
      renderHandbookGuidance() +
      renderHandbookHidayat() +
      '</div>'
    );
  }

  function renderVideosPane() {
    return (
      '<section class="ql-card ql-videos-pane">' +
      '<div class="ql-hero-head" style="margin-bottom:8px;">' +
      '<div>' +
      '<div class="ql-sec-title">' + biStack(
        'حرمین و قراء کرام کی مخارج و تجوید مشق ویڈیوز',
        'Haramain aur Qari Mashq Videos (Makharij o Tajweed)',
        'Haramain & Qari Mashq Videos (Makharij & Tajweed)'
      ) + '</div>' +
      biStack(
        'مستند قراء کرام سے مخارج الحروف، صفات اور تجوید کی عملی مشق دیکھیں اور سنیں۔',
        'Mustanad qurra-e-kiraam se makharij-ul-huroof, sifaat aur tajweed ki amali mashq dekhein aur sunein.',
        'Watch and practice authentic Makharij, Sifaat, and Tajweed drills taught by qualified Qaris.'
      ) +
      '</div>' +
      '</div>' +
      '<div id="ql-video-gallery-host" class="ql-video-host"></div>' +
      '</section>'
    );
  }

  function mountVideosIfPresent() {
    if (!state.container) return;
    var hostEl = state.container.querySelector('#ql-video-gallery-host');
    if (!hostEl) return;
    var nq = getNQ();
    if (nq && typeof nq.renderVideoGallery === 'function') {
      nq.renderVideoGallery(hostEl, { category: 'makharij', showFilters: true });
    } else {
      hostEl.innerHTML = '<div class="ql-card" style="text-align:center;">' +
        biStack(
          'مشق ویڈیوز گیلری لوڈ ہو رہی ہے۔',
          'Mashq videos gallery load ho rahi hai.',
          'Mashq videos gallery is loading.'
        ) +
        '</div>';
    }
  }

  function renderHandbookHubView() {
    var tab = state.handbookTab || 'guide';
    var vidCount = (root.QAIDA_VIDEOS && Array.isArray(root.QAIDA_VIDEOS.videos))
      ? root.QAIDA_VIDEOS.videos.length
      : (Array.isArray(root.QAIDA_VIDEOS) ? root.QAIDA_VIDEOS.length : 98);

    var pills = (
      '<div class="ql-inner-pills" role="tablist">' +
      '<button type="button" class="ql-inner-pill' + (tab === 'guide' ? ' is-active' : '') + '" role="tab" aria-selected="' + (tab === 'guide' ? 'true' : 'false') + '" data-ql-action="handbook-tab" data-tab="guide">' +
      '<span class="msr" aria-hidden="true">menu_book</span>' +
      biInline('ہردوئی رہنمائے معلمین', 'Hardoi Handbook', 'Hardoi Handbook') +
      '</button>' +
      '<button type="button" class="ql-inner-pill' + (tab === 'videos' ? ' is-active' : '') + '" role="tab" aria-selected="' + (tab === 'videos' ? 'true' : 'false') + '" data-ql-action="handbook-tab" data-tab="videos">' +
      '<span class="msr" aria-hidden="true">smart_display</span>' +
      biInline('قراء مشق ویڈیوز (' + numLabel(vidCount) + ')', 'Qari Mashq Videos (' + numLabel(vidCount) + ')', 'Qari Mashq Videos (' + numLabel(vidCount) + ')') +
      '</button>' +
      '</div>'
    );

    var pane = tab === 'videos' ? renderVideosPane() : renderHandbookGuidePane();
    return '<div class="ql-view-handbook">' + pills + '<div class="ql-handbook-pane-slot">' + pane + '</div></div>';
  }

  /* ------------------------------------------------------------------------
     INCREMENTAL UPDATERS FOR RASM, WAQF & HANDBOOK (ZERO FULL TEARDOWN!)
     ------------------------------------------------------------------------ */
  function updateRasmInPlace() {
    if (!state.container) return;
    var chips = state.container.querySelectorAll('[data-ql-action="rasm-mark"]');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('is-active', chips[i].getAttribute('data-mark') === state.rasmMarkFilter);
    }
    var grid = state.container.querySelector('.ql-rasm-grid');
    if (grid) grid.innerHTML = renderRasmCardsHtml();
    var cnt = state.container.querySelector('.ql-rasm-count');
    if (cnt) {
      var filteredCount = getFilteredRasm().length;
      var totalCount = (getCurriculum().rasmulKhat || []).length;
      cnt.innerHTML = biInline(
        numLabel(filteredCount) + ' / ' + numLabel(totalCount) + ' الفاظ',
        numLabel(filteredCount) + ' / ' + numLabel(totalCount) + ' alfaaz',
        numLabel(filteredCount) + ' / ' + numLabel(totalCount) + ' words'
      );
    }
  }

  function updateWaqfInPlace() {
    if (!state.container) return;
    var chips = state.container.querySelectorAll('[data-ql-action="waqf-filter"]');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('is-active', chips[i].getAttribute('data-filter') === state.waqfFilter);
    }
    var grid = state.container.querySelector('.ql-waqf-grid');
    if (grid) grid.innerHTML = renderWaqfCardsHtml();
  }

  function updateHandbookSectionInPlace() {
    if (!state.container) return;
    var sec = state.handbookSection;
    var chips = state.container.querySelectorAll('[data-ql-action="hb-section"]');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('is-active', chips[i].getAttribute('data-section') === sec);
    }
    var sections = state.container.querySelectorAll('.ql-hb-sec[data-hb-sec]');
    for (var j = 0; j < sections.length; j++) {
      var sKey = sections[j].getAttribute('data-hb-sec');
      sections[j].hidden = (sec !== 'all' && sKey !== sec);
    }
  }

  function syncToggleAllHidayatBtn() {
    if (!state.container) return;
    var btn = state.container.querySelector('.ql-toggle-all-hb');
    if (!btn) return;
    var groups = collectMergedHidayatGroups();
    var allOpen = true;
    for (var i = 0; i < groups.length; i++) {
      if (!state.openHidayatIds[groups[i].id]) {
        allOpen = false;
        break;
      }
    }
    btn.setAttribute('data-open', allOpen ? '0' : '1');
    var ico = btn.querySelector('.msr');
    if (ico) ico.textContent = allOpen ? 'unfold_less' : 'unfold_more';
    var lbl = btn.querySelector('.ql-toggle-all-lbl');
    if (lbl) {
      lbl.innerHTML = allOpen
        ? biInline('سب بند کریں', 'Sab Band Karein', 'Collapse All')
        : biInline('سب کھولیں', 'Sab Kholein', 'Expand All');
    }
  }

  function updateHidayatAccordionInPlace(hid) {
    if (!state.container || !hid) return;
    var item = state.container.querySelector('.ql-acc-item[data-acc-id="' + hid + '"]');
    if (!item) return;
    var isOpen = !!state.openHidayatIds[hid];
    var head = item.querySelector('.ql-acc-head');
    var chev = item.querySelector('.ql-acc-chev');
    var body = item.querySelector('.ql-acc-body');
    if (head) head.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (chev) chev.textContent = isOpen ? 'expand_less' : 'expand_more';
    if (body) {
      if (isOpen && body.getAttribute('data-rendered') !== '1') {
        var groups = collectMergedHidayatGroups();
        for (var i = 0; i < groups.length; i++) {
          if (groups[i].id === hid) {
            body.innerHTML = renderHidayatBodyInner(groups[i]);
            body.setAttribute('data-rendered', '1');
            break;
          }
        }
      }
      body.hidden = !isOpen;
    }
    syncToggleAllHidayatBtn();
  }

  function updateTajweedInnerTabInPlace(tabId, opts) {
    if (!state.container) return;
    var o = opts || {};
    var prevSub = state.subView;
    var prevTajweedTab = state.tajweedTab;
    var prevHandbookTab = state.handbookTab;
    var nextSub = tabId === 'waqf' ? 'waqf' : 'tajweed';
    var changed = (prevTajweedTab !== tabId || prevSub !== nextSub);
    state.tajweedTab = tabId;
    state.subView = nextSub;
    var nq = getNQ();
    if (nq && typeof nq.setLabSub === 'function') {
      nq.setLabSub(state.subView, {
        before: (!o.skipHistory && changed) ? { subView: prevSub, tajweedTab: prevTajweedTab, handbookTab: prevHandbookTab } : null,
        tag: 'lab:tajweed:' + tabId,
        skipHistory: !!o.skipHistory
      });
    }
    var pills = state.container.querySelectorAll('[data-ql-action="tajweed-tab"]');
    for (var i = 0; i < pills.length; i++) {
      var on = pills[i].getAttribute('data-tab') === tabId;
      pills[i].classList.toggle('is-active', on);
      pills[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var slot = state.container.querySelector('.ql-tajweed-pane-slot');
    if (slot) {
      slot.innerHTML = tabId === 'rasm'
        ? renderRasmPane()
        : (tabId === 'waqf' ? renderWaqfPane() : renderTajweedDiagramsPane());
    }
  }

  function updateHandbookInnerTabInPlace(tabId, opts) {
    if (!state.container) return;
    var o = opts || {};
    stopActiveVideo();
    var prevSub = state.subView;
    var prevTajweedTab = state.tajweedTab;
    var prevHandbookTab = state.handbookTab;
    var nextSub = tabId === 'videos' ? 'videos' : 'handbook';
    var changed = (prevHandbookTab !== tabId || prevSub !== nextSub);
    state.handbookTab = tabId;
    state.subView = nextSub;
    var nq = getNQ();
    if (nq && typeof nq.setLabSub === 'function') {
      nq.setLabSub(state.subView, {
        before: (!o.skipHistory && changed) ? { subView: prevSub, tajweedTab: prevTajweedTab, handbookTab: prevHandbookTab } : null,
        tag: 'lab:handbook:' + tabId,
        skipHistory: !!o.skipHistory
      });
    }
    var pills = state.container.querySelectorAll('[data-ql-action="handbook-tab"]');
    for (var i = 0; i < pills.length; i++) {
      var on = pills[i].getAttribute('data-tab') === tabId;
      pills[i].classList.toggle('is-active', on);
      pills[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var slot = state.container.querySelector('.ql-handbook-pane-slot');
    if (slot) {
      slot.innerHTML = tabId === 'videos' ? renderVideosPane() : renderHandbookGuidePane();
      if (tabId === 'videos') mountVideosIfPresent();
    }
  }

  /* ------------------------------------------------------------------------
     MAIN RENDER & SCOPED EVENT DELEGATION
     ------------------------------------------------------------------------ */
  function renderBody() {
    if (!state.container) return;
    injectStyles();
    state.renderedZoneId = null;
    state.renderedInsetKey = null;

    var pillar = getActivePillar();
    var contentHtml = '';
    switch (pillar) {
      case 'contrasts':
        contentHtml = renderContrastsView();
        break;
      case 'tajweed':
        contentHtml = renderTajweedHubView();
        break;
      case 'handbook':
        contentHtml = renderHandbookHubView();
        break;
      case 'makharij':
      default:
        state.subView = 'makharij';
        contentHtml = renderMakharijView();
        break;
    }

    state.container.innerHTML = '<div class="ql-root">' + renderSubNav() + contentHtml + '</div>';

    if (pillar === 'handbook' && state.handbookTab === 'videos') {
      mountVideosIfPresent();
    }
  }

  function handleActionTarget(target) {
    if (!target) return;
    var action = target.getAttribute('data-ql-action');
    if (!action) return;

    if (action === 'set-subview') {
      var sv = target.getAttribute('data-subview');
      setSubView(sv);
      return;
    }

    if (action === 'tajweed-tab') {
      var tjTab = target.getAttribute('data-tab') || 'diagrams';
      updateTajweedInnerTabInPlace(tjTab);
      return;
    }

    if (action === 'handbook-tab') {
      var hbTab = target.getAttribute('data-tab') || 'guide';
      updateHandbookInnerTabInPlace(hbTab);
      return;
    }

    if (action === 'select-zone') {
      var zid = target.getAttribute('data-zone');
      if (zid && ZONE_META[zid]) {
        state.activeZone = zid;
        var zObj = findZone(zid);
        state.activePointId = (zObj && zObj.points && zObj.points[0]) ? zObj.points[0].id : 1;
        if (zObj && zObj.letters && zObj.letters[0]) {
          state.activeLetterAr = zObj.letters[0];
        }
        updateMakharijInPlace();
      }
      return;
    }

    if (action === 'select-point') {
      var pid = parseInt(target.getAttribute('data-point'), 10);
      var pz = target.getAttribute('data-zone');
      if (pz && ZONE_META[pz]) state.activeZone = pz;
      if (!isNaN(pid)) {
        state.activePointId = pid;
        var zForPt = findZone(state.activeZone);
        if (zForPt && Array.isArray(zForPt.points)) {
          for (var pi = 0; pi < zForPt.points.length; pi++) {
            if (zForPt.points[pi].id === pid) {
              var ptLtrs = zForPt.points[pi].letters || [];
              if (ptLtrs.length && ptLtrs.indexOf(state.activeLetterAr) === -1) {
                state.activeLetterAr = ptLtrs[0];
              }
              break;
            }
          }
        }
      }
      updateMakharijInPlace();
      return;
    }

    if (action === 'speak-letter') {
      var slAr = target.getAttribute('data-ar');
      var slPid = parseInt(target.getAttribute('data-point'), 10);
      var slZ = target.getAttribute('data-zone');
      stopSequence(true);
      if (slZ && ZONE_META[slZ]) state.activeZone = slZ;
      if (!isNaN(slPid)) state.activePointId = slPid;
      if (slAr) {
        state.activeLetterAr = slAr;
        speakAr(slAr);
      }
      updateMakharijInPlace();
      return;
    }

    if (action === 'zone-letter') {
      var zlAr = target.getAttribute('data-ar');
      var zlZone = target.getAttribute('data-zone') || state.activeZone;
      if (!zlAr) return;
      stopSequence(true);
      var lObj = findLetter(zlAr);
      state.activeLetterAr = zlAr;
      if (zlZone && ZONE_META[zlZone]) state.activeZone = zlZone;
      var inZonePt = findPointInZone(state.activeZone, zlAr);
      if (inZonePt !== null) {
        state.activePointId = inZonePt;
      } else if (lObj && lObj.makhraj) {
        state.activePointId = lObj.makhraj;
      }
      speakAr(zlAr);
      updateMakharijInPlace();
      return;
    }

    if (action === 'explorer-letter') {
      var exAr = target.getAttribute('data-ar');
      if (!exAr) return;
      stopSequence(true);
      var exObj = findLetter(exAr);
      state.activeLetterAr = exAr;
      if (exObj) {
        if (exObj.zone && ZONE_META[exObj.zone]) state.activeZone = exObj.zone;
        if (exObj.makhraj) state.activePointId = exObj.makhraj;
      }
      speakAr(exAr);
      updateMakharijInPlace();
      return;
    }

    if (action === 'open-spotlight') {
      var spAr = target.getAttribute('data-ar');
      var spObj = findLetter(spAr);
      openSpotlight(buildSpotlightPayload(spObj, spAr));
      return;
    }

    if (action === 'speak' || action === 'speak-letter-card') {
      var arText = target.getAttribute('data-ar');
      stopSequence(true);
      if (arText) {
        flashElement(target);
        speakAr(arText);
      }
      return;
    }

    if (action === 'play-seq') {
      var sid = target.getAttribute('data-seq-id');
      var rawLetters = target.getAttribute('data-seq-letters') || '';
      var arr = rawLetters ? rawLetters.split(',').filter(Boolean) : [];
      playLetterSequence(sid, arr);
      return;
    }

    if (action === 'jump-makhraj') {
      var jmAr = target.getAttribute('data-ar');
      var jmZone = target.getAttribute('data-zone');
      var jmObj = findLetter(jmAr);
      stopSequence(false);
      stopActiveVideo();
      var prevJumpSub = state.subView;
      var prevJumpTj = state.tajweedTab;
      var prevJumpHb = state.handbookTab;
      state.subView = 'makharij';
      state.activeZone = (jmObj && jmObj.zone) ? jmObj.zone : (ZONE_META[jmZone] ? jmZone : 'lisan');
      state.activePointId = (jmObj && jmObj.makhraj) ? jmObj.makhraj : 1;
      if (jmAr) state.activeLetterAr = jmAr;
      var nqJump = getNQ();
      if (nqJump && typeof nqJump.setLabSub === 'function') {
        nqJump.setLabSub('makharij', {
          before: prevJumpSub !== 'makharij' ? { subView: prevJumpSub, tajweedTab: prevJumpTj, handbookTab: prevJumpHb } : null,
          tag: 'lab:makharij'
        });
      }
      renderBody();
      return;
    }

    if (action === 'rasm-mark') {
      state.rasmMarkFilter = target.getAttribute('data-mark') || 'all';
      updateRasmInPlace();
      return;
    }

    if (action === 'waqf-filter') {
      state.waqfFilter = target.getAttribute('data-filter') || 'all';
      updateWaqfInPlace();
      return;
    }

    if (action === 'hb-section') {
      state.handbookSection = target.getAttribute('data-section') || 'all';
      updateHandbookSectionInPlace();
      return;
    }

    if (action === 'toggle-hidayat') {
      var hid = target.getAttribute('data-hid');
      if (hid) {
        state.openHidayatIds[hid] = !state.openHidayatIds[hid];
        updateHidayatAccordionInPlace(hid);
      }
      return;
    }

    if (action === 'toggle-all-hidayat') {
      var wantOpen = target.getAttribute('data-open') === '1';
      var groups = collectMergedHidayatGroups();
      state.openHidayatIds = {};
      for (var i = 0; i < groups.length; i++) {
        if (wantOpen) state.openHidayatIds[groups[i].id] = true;
        updateHidayatAccordionInPlace(groups[i].id);
      }
      return;
    }

    if (action === 'open-takhti') {
      stopSequence(false);
      stopActiveVideo();
      openTakhti(target.getAttribute('data-takhti'));
      return;
    }

    if (action === 'open-page') {
      stopSequence(false);
      stopActiveVideo();
      openBookPage(target.getAttribute('data-page'));
    }
  }

  function bindContainerEvents(container) {
    if (!container || container.__qaidaLabBound) return;
    container.__qaidaLabBound = true;

    container.addEventListener('click', function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest('[data-ql-action]') : null;
      if (!target || !container.contains(target)) return;
      if (target.getAttribute('data-ql-action') === 'rasm-search') return;
      ev.stopPropagation();
      handleActionTarget(target);
    });

    container.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var target = ev.target && ev.target.closest ? ev.target.closest('[data-ql-action]') : null;
      if (!target || !container.contains(target)) return;
      var tag = (target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'button' || tag === 'a') return;
      ev.preventDefault();
      ev.stopPropagation();
      handleActionTarget(target);
    });

    container.addEventListener('input', function (ev) {
      var target = ev.target;
      if (!target || target.getAttribute('data-ql-action') !== 'rasm-search') return;
      state.rasmQuery = target.value || '';
      updateRasmInPlace();
    });
  }

  /* ------------------------------------------------------------------------
     PUBLIC API: window.QAIDA_LAB (+ window.QAIDA_MAKHARIJ alias)
     ------------------------------------------------------------------------ */
  function syncSubViewState(sv) {
    if (!sv || SUBVIEWS.indexOf(sv) === -1) return;
    state.subView = sv;
    if (sv === 'waqf') {
      state.tajweedTab = 'waqf';
    } else if (sv === 'tajweed') {
      if (state.tajweedTab !== 'rasm' && state.tajweedTab !== 'waqf') {
        state.tajweedTab = 'diagrams';
      } else if (state.tajweedTab === 'waqf') {
        state.tajweedTab = 'diagrams';
      }
    } else if (sv === 'videos') {
      state.handbookTab = 'videos';
    } else if (sv === 'handbook') {
      state.handbookTab = 'guide';
    }
  }

  function render(container, subView, opts) {
    if (!container) return;
    stopSequence(false);
    clearBeaconTimer();
    stopActiveVideo();
    state.container = container;
    state.hidayatCache = null;
    bindContainerEvents(container);
    if (subView && SUBVIEWS.indexOf(subView) !== -1) {
      syncSubViewState(subView);
    }
    if (opts && opts.tajweedTab) state.tajweedTab = opts.tajweedTab;
    if (opts && opts.handbookTab) state.handbookTab = opts.handbookTab;
    renderBody();
  }

  function setSubView(sv, opts) {
    if (!sv || SUBVIEWS.indexOf(sv) === -1) return;
    var o = opts || {};
    var prevSub = state.subView;
    var prevTj = state.tajweedTab;
    var prevHb = state.handbookTab;
    stopSequence(false);
    clearBeaconTimer();
    stopActiveVideo();
    syncSubViewState(sv);
    var changed = (prevSub !== state.subView || prevTj !== state.tajweedTab || prevHb !== state.handbookTab);
    var nq = getNQ();
    if (nq && typeof nq.setLabSub === 'function') {
      nq.setLabSub(state.subView, {
        before: (!o.skipHistory && changed) ? { subView: prevSub, tajweedTab: prevTj, handbookTab: prevHb } : null,
        tag: 'lab:' + state.subView,
        skipHistory: !!o.skipHistory
      });
    }
    renderBody();
  }

  function getSubState() {
    return {
      subView: state.subView || 'makharij',
      tajweedTab: state.tajweedTab || 'diagrams',
      handbookTab: state.handbookTab || 'guide'
    };
  }

  function setSubState(sv, tajweedTab, handbookTab) {
    if (sv && SUBVIEWS.indexOf(sv) !== -1) {
      state.subView = sv;
    }
    if (tajweedTab === 'diagrams' || tajweedTab === 'rasm' || tajweedTab === 'waqf') {
      state.tajweedTab = tajweedTab;
    }
    if (handbookTab === 'guide' || handbookTab === 'videos') {
      state.handbookTab = handbookTab;
    }
  }

  function goBack() {
    var pillar = getActivePillar();
    if (pillar === 'tajweed' && state.tajweedTab && state.tajweedTab !== 'diagrams') {
      updateTajweedInnerTabInPlace('diagrams', { skipHistory: true });
      return true;
    }
    if (pillar === 'handbook' && state.handbookTab && state.handbookTab !== 'guide') {
      updateHandbookInnerTabInPlace('guide', { skipHistory: true });
      return true;
    }
    if (state.subView && state.subView !== 'makharij') {
      setSubView('makharij', { skipHistory: true });
      return true;
    }
    return false;
  }

  var api = {
    render: render,
    renderLab: render,
    setSubView: setSubView,
    getSubState: getSubState,
    setSubState: setSubState,
    goBack: goBack,
    stopSequence: function () { stopSequence(false); }
  };

  root.QAIDA_LAB = api;
  root.QAIDA_MAKHARIJ = api;
})(typeof window !== 'undefined' ? window : globalThis);
