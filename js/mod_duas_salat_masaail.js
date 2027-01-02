/* ==========================================================================
   Al-Ehsan Islamic Sanctuary - Products 4, 5 & 6 Module (Flagship Edition)
   Product 4: Masnoon Duas ('duas', 'duas-cat')
   Product 5: Salat ('salat', 'salat-timings', 'salat-inflight', 'salat-qibla',
                     'salat-masjid', 'salat-hijri', 'salat-qaza')
   Product 6: Illustrated Masaail ('masaail', 'masaail-cat')
   100% Offline | Zero External Dependencies | Strict Hanafi Dual-Madd
   ========================================================================== */
(function (global) {
  'use strict';

  var AE = global.AE || {};
  var Astro = global.MQSalahAstro || null;
  var Cities = global.MQCities || null;
  var Airports = global.MQAirports || null;

  // =========================================================================
  // 1. DEFENSIVE HELPERS, DYNAMIC DATA LOADERS & AUDIO ENGINE
  // =========================================================================

  var _activeCleanups = [];
  var _activeDsmRoute = '';
  var _qazaSessionUnlocked = false;
  var _fallbackAudio = null;
  var _audioPlayingId = null;
  var _audioGen = 0;
  var _activeChimeCtx = null;
  var _loadedTopicCache = {};
  var _scriptPromises = {};
  var _audioMapIndex = null;
  var _audioMapKeyCount = 0;
  var _duaTopicsPreloaded = false;
  var _duaTopicsPreloadPromise = null;
  var _lastPrayerAlertKey = '';

  function runCleanups() {
    while (_activeCleanups.length) {
      var fn = _activeCleanups.pop();
      try { fn(); } catch (_) {}
    }
  }

  function addCleanup(fn) {
    if (typeof fn === 'function') _activeCleanups.push(fn);
  }

  function cleanDash(s) {
    if (s == null) return '';
    return String(s).replace(/\u2014/g, '-');
  }

  function stripPua(s) {
    if (s == null) return '';
    return String(s).replace(/[\uE000-\uF8FF]/g, '').replace(/\u2014/g, '-');
  }

  function esc(s) {
    var txt = cleanDash(s);
    if (AE && typeof AE.esc === 'function') return AE.esc(txt);
    return txt
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isUr() {
    if (AE && typeof AE.isUr === 'function') return !!AE.isUr();
    return !!(AE && AE.state && AE.state.lang === 'ur');
  }

  function tr(en, ur) {
    return isUr() ? cleanDash(ur || en) : cleanDash(en);
  }

  function dsmVis(id) {
    var F = global.AEFeatures;
    return !F || typeof F.isVisible !== 'function' || F.isVisible(id);
  }

  function dsmTitle(id, en, ur) {
    var F = global.AEFeatures;
    return (F && typeof F.getTitle === 'function')
      ? cleanDash(F.getTitle(id, en, ur, { lang: isUr() ? 'ur' : 'en' }))
      : tr(en, ur);
  }

  function dsmOrder(list, idKey) {
    var F = global.AEFeatures;
    return (F && typeof F.applyList === 'function')
      ? F.applyList(list, idKey || 'fid')
      : list;
  }

  function saveState() {
    if (AE && typeof AE.save === 'function') {
      try { AE.save(); } catch (_) {}
    }
  }

  function toast(msg) {
    var m = cleanDash(msg);
    if (AE && typeof AE.toast === 'function') {
      try { AE.toast(m); return; } catch (_) {}
    }
    var el = document.getElementById('ae-toast');
    if (el) {
      if (!el.getAttribute('role')) el.setAttribute('role', 'status');
      if (!el.getAttribute('aria-live')) el.setAttribute('aria-live', 'polite');
      el.textContent = m;
      el.hidden = false;
      clearTimeout(el._aeT);
      el._aeT = setTimeout(function () { el.hidden = true; }, 2600);
    }
  }

  function haptic(ms) {
    if (AE && typeof AE.haptic === 'function') {
      try { AE.haptic(ms || 12); return; } catch (_) {}
    }
    if (navigator && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(ms || 12); } catch (_) {}
    }
  }

  function copyPlain(text, label) {
    var clean = stripPua(text).trim();
    if (AE && typeof AE.copyText === 'function') {
      try {
        AE.copyText(clean);
        if (label) toast(label);
        return;
      } catch (_) {}
    }
    if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(clean).then(function () {
        toast(label || tr('Copied to clipboard', 'کاپی ہو گیا'));
      }).catch(function () {
        toast(tr('Copy unavailable', 'کاپی ممکن نہیں'));
      });
    } else {
      try {
        var ta = document.createElement('textarea');
        ta.value = clean;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        toast(label || tr('Copied to clipboard', 'کاپی ہو گیا'));
      } catch (_) {
        toast(tr('Copy unavailable', 'کاپی ممکن نہیں'));
      }
    }
  }

  function sharePlain(title, text) {
    var cleanTitle = stripPua(title || 'Al-Ehsan').trim();
    var cleanText = stripPua(text || '').trim();
    if (navigator && typeof navigator.share === 'function') {
      navigator.share({ title: cleanTitle, text: cleanText }).catch(function () {});
      return;
    }
    copyPlain(cleanText, tr('Copied for sharing', 'شیئر کرنے کے لیے کاپی ہو گیا'));
  }

  function navigate(view, params) {
    if (AE && typeof AE.navigate === 'function') {
      AE.navigate(view, params || {});
    }
  }

  function setTopbar(title, opts) {
    if (!AE || typeof AE.setTopbar !== 'function') return;
    var src = opts || {};
    var cfg = {
      title: cleanDash(title),
      productKey: src.productKey || src.product || null,
      showSearch: src.showSearch !== false
    };
    if (typeof src.showLang === 'boolean') cfg.showLang = src.showLang;
    try {
      AE.setTopbar(cfg);
    } catch (_) {
      try { AE.setTopbar(cleanDash(title)); } catch (_2) {}
    }
  }

  function openSheet(title, html, onMount) {
    var mounted = false;
    var wrappedMount = function (bodyEl) {
      if (mounted) return;
      mounted = true;
      var target = bodyEl || document.getElementById('ae-sheet-body');
      if (target && typeof onMount === 'function') onMount(target);
    };
    if (AE && typeof AE.openSheet === 'function') {
      try {
        if (AE.openSheet.length === 1) {
          AE.openSheet({ title: cleanDash(title), html: html, onMount: wrappedMount });
        } else {
          AE.openSheet(cleanDash(title), html, wrappedMount);
        }
        setTimeout(function () {
          if (!mounted) {
            var b = document.getElementById('ae-sheet-body');
            if (b && b.innerHTML) wrappedMount(b);
          }
        }, 0);
        return;
      } catch (_) {}
    }
    var overlay = document.getElementById('ae-sheet-overlay');
    var titleEl = document.getElementById('ae-sheet-title');
    var bodyEl = document.getElementById('ae-sheet-body');
    if (overlay && bodyEl) {
      var prevFocus = document.activeElement;
      if (titleEl) titleEl.textContent = cleanDash(title);
      bodyEl.innerHTML = html;
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      if (titleEl) overlay.setAttribute('aria-labelledby', 'ae-sheet-title');
      if (!overlay.hasAttribute('tabindex')) overlay.setAttribute('tabindex', '-1');
      overlay.hidden = false;
      wrappedMount(bodyEl);
      var focusSel = 'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
      var focusables = overlay.querySelectorAll(focusSel);
      if (focusables.length && focusables[0].focus) {
        try { focusables[0].focus(); } catch (_) {}
      } else {
        try { overlay.focus(); } catch (_) {}
      }
      var onKey = function (ev) {
        if (overlay.hidden) {
          document.removeEventListener('keydown', onKey);
          return;
        }
        if (ev.key === 'Escape') {
          ev.preventDefault();
          overlay.hidden = true;
          document.removeEventListener('keydown', onKey);
          if (prevFocus && typeof prevFocus.focus === 'function') {
            try { prevFocus.focus(); } catch (_) {}
          }
          return;
        }
        if (ev.key === 'Tab') {
          var list = overlay.querySelectorAll(focusSel);
          if (!list.length) return;
          var first = list[0];
          var last = list[list.length - 1];
          if (ev.shiftKey && document.activeElement === first) {
            ev.preventDefault();
            last.focus();
          } else if (!ev.shiftKey && document.activeElement === last) {
            ev.preventDefault();
            first.focus();
          }
        }
      };
      document.addEventListener('keydown', onKey);
    }
  }

  function resolveRenderArgs(arg1, arg2) {
    if (arg1 && arg1.nodeType === 1) return { el: arg1, params: arg2 || {} };
    if (arg2 && arg2.nodeType === 1) return { el: arg2, params: arg1 || {} };
    var el = document.getElementById('ae-main') || document.querySelector('main');
    return { el: el, params: arg1 || {} };
  }

  function ensureDataScript(src, getter) {
    try {
      var cur = getter();
      if (cur) return Promise.resolve(cur);
    } catch (_) {}
    if (_scriptPromises[src]) return _scriptPromises[src];
    if (AE && typeof AE.loadScript === 'function') {
      _scriptPromises[src] = AE.loadScript(src).then(function () {
        try { return getter() || null; } catch (_) { return null; }
      }).catch(function () {
        delete _scriptPromises[src];
        return null;
      });
      return _scriptPromises[src];
    }
    _scriptPromises[src] = new Promise(function (resolve) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) {
        var check = function () { try { resolve(getter() || null); } catch (_) { resolve(null); } };
        setTimeout(check, 50);
        return;
      }
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { try { resolve(getter() || null); } catch (_) { resolve(null); } };
      s.onerror = function () { delete _scriptPromises[src]; resolve(null); };
      document.head.appendChild(s);
    });
    return _scriptPromises[src];
  }

  function ensureTaleemAudioMap() {
    return ensureDataScript('data/taleem_audio_map.js', function () { return global.TALEEM_AUDIO_MAP; });
  }

  function ensureTaleemGuides() {
    return ensureDataScript('data/taleem_guides.js', function () { return global.TALEEM_GUIDES; });
  }

  function ensureFlightMap() {
    return ensureDataScript('data/salah_flight_map.js', function () { return global.MyQuranFlightMap; });
  }

  var STATIC_TOPIC_ALLOWLIST = {
    'ayat-e-hifazat': 1, 'ayat-e-sakina': 1, 'ayat-e-shifa': 1,
    'complete-salah-namaz-duas': 1, 'dua-e-saifi': 1, 'dua-ganjul-arsh': 1,
    'durood-sharif-collection': 1, 'five-verses-protection': 1, 'forty-rabbana-duas': 1,
    'hajj-guide': 1, 'hisn-and-protection-duas': 1, 'hizbul-bahr': 1,
    'jawami-azkar-and-istighfar': 1, 'jumuah-friday-sunnahs-and-virtues': 1,
    'khatm-khwajagan': 1, 'khatmat-sharifah': 1, 'manzil-sharif': 1,
    'masnoon-daily-duas': 1, 'morning-evening-masnoon-duas': 1,
    'namaz-e-janazah-and-funeral': 1, 'ramadan-fasting-and-laylatul-qadr': 1,
    'ruqyah-shariah': 1, 'salat-ul-hajat-and-isme-azam': 1, 'salat-ul-tasbih': 1,
    'seven-munjiyat': 1, 'shajrah-tayyibah': 1, 'six-kalimas-and-iman': 1,
    'umrah-guide': 1, 'wudu-adhan-and-masjid-duas': 1
  };

  function isAllowedTopicSlug(slug) {
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) return false;
    if (Object.prototype.hasOwnProperty.call(STATIC_TOPIC_ALLOWLIST, slug)) return true;
    if (typeof ALL_DUA_TOPIC_MAP !== 'undefined' && Array.isArray(ALL_DUA_TOPIC_MAP)) {
      for (var i = 0; i < ALL_DUA_TOPIC_MAP.length; i++) {
        if (ALL_DUA_TOPIC_MAP[i] && ALL_DUA_TOPIC_MAP[i].slug === slug) return true;
      }
    }
    var cur = AE && Array.isArray(AE.CURATED_TOPICS) ? AE.CURATED_TOPICS : [];
    for (var j = 0; j < cur.length; j++) {
      if (cur[j] && cur[j].slug === slug) return true;
    }
    return false;
  }

  function loadTopic(slug) {
    var cleanSlug = String(slug || '').trim();
    if (!isAllowedTopicSlug(cleanSlug)) return Promise.resolve(null);
    slug = cleanSlug;
    if (_loadedTopicCache[slug]) return Promise.resolve(_loadedTopicCache[slug]);
    if (global.TOPIC_DATA && global.TOPIC_DATA[slug]) {
      _loadedTopicCache[slug] = global.TOPIC_DATA[slug];
      return Promise.resolve(_loadedTopicCache[slug]);
    }
    if (AE && typeof AE.loadTopic === 'function') {
      try {
        var res = AE.loadTopic(slug);
        if (res && typeof res.then === 'function') {
          return res.then(function (data) {
            var d = data || (global.TOPIC_DATA && global.TOPIC_DATA[slug]) || null;
            if (d) _loadedTopicCache[slug] = d;
            return d;
          }).catch(function () { return null; });
        }
        if (res) {
          _loadedTopicCache[slug] = res;
          return Promise.resolve(res);
        }
      } catch (_) {}
    }
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'data/topics/' + slug + '.js';
      s.async = true;
      s.onload = function () {
        var d = (global.TOPIC_DATA && global.TOPIC_DATA[slug]) || null;
        if (d) _loadedTopicCache[slug] = d;
        resolve(d);
      };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
  }

  // Roman Urdu helper (using window.RomanUrduEngine / window.ROMAN_URDU_ENGINE)
  function getRomanUrdu(urText) {
    if (!urText) return '';
    var eng = global.RomanUrduEngine || global.ROMAN_URDU_ENGINE;
    if (eng && typeof eng.transliterate === 'function') {
      try { return cleanDash(eng.transliterate(String(urText))); } catch (_) {}
    }
    return '';
  }

  // Deterministic lightweight Arabic transliteration fallback when TALEEM_DUAS lacks `tr`
  function transliterateArabic(ar) {
    if (!ar) return '';
    var s = stripPua(ar)
      .replace(/۝/g, '. ')
      .replace(/[،؛]/g, ', ')
      .replace(/اللّٰهِ/g, 'Allahi')
      .replace(/اللّٰهُ/g, 'Allahu')
      .replace(/اللّٰهَ/g, 'Allaha')
      .replace(/اَللّٰهُمَّ/g, 'Allahumma')
      .replace(/اللّٰهُمَّ/g, 'Allahumma')
      .replace(/لِلّٰهِ/g, 'lillahi')
      .replace(/بِاللّٰهِ/g, 'billahi')
      .replace(/إِلٰهَ/g, 'ilaha')
      .replace(/الرَّحْمٰنِ/g, 'ar-Rahmani')
      .replace(/الرَّحِيْمِ/g, 'ar-Rahimi')
      .replace(/بِسْمِ/g, 'Bismi')
      .replace(/رَبَّنَا/g, 'Rabbana')
      .replace(/سُبْحَانَ/g, 'Subhana')
      .replace(/الْحَمْدُ/g, 'Al-hamdu')
      .replace(/مُحَمَّدٍ/g, 'Muhammadin')
      .replace(/مُحَمَّدًا/g, 'Muhammadan')
      .replace(/صَلِّ/g, 'salli')
      .replace(/بَارِكْ/g, 'barik');
    var map = {
      'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'aa', 'ٱ': 'a', 'ى': 'a', 'ٰ': 'a',
      'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh',
      'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh',
      'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': "'", 'غ': 'gh',
      'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
      'ه': 'h', 'ة': 'h', 'و': 'w', 'ؤ': "'", 'ي': 'y', 'ئ': "'", 'ء': "'",
      'َ': 'a', 'ِ': 'i', 'ُ': 'u', 'ً': 'an', 'ٍ': 'in', 'ٌ': 'un',
      'ْ': '', 'ّ': '', 'ٓ': '', 'ۤ': '', 'ٗ': 'u', 'ٖ': 'i', 'ـ': ''
    };
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (map[ch] !== undefined) out += map[ch];
      else if (/[a-zA-Z0-9\s.,'()-]/.test(ch)) out += ch;
    }
    return out.replace(/\s+/g, ' ').replace(/aa+/g, 'a').replace(/ii+/g, 'i').replace(/uu+/g, 'u').trim();
  }

  // Strict normalized Arabic key for exact TALEEM_AUDIO_MAP matching (NEVER loose substring!)
  function normAudioKey(ar) {
    return String(ar || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\s۝•،۔؛:,.\-?!'"()[\]]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه');
  }

  function getAudioMapIndex() {
    var raw = global.TALEEM_AUDIO_MAP;
    if (!raw || typeof raw !== 'object') return null;
    var keys = Object.keys(raw);
    if (_audioMapIndex && _audioMapKeyCount === keys.length) return _audioMapIndex;
    var idx = { exact: {}, norm: {} };
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var h = raw[k];
      if (!h) continue;
      idx.exact[k.trim()] = h;
      var nk = normAudioKey(k);
      if (nk && !idx.norm[nk]) idx.norm[nk] = h;
    }
    _audioMapIndex = idx;
    _audioMapKeyCount = keys.length;
    return idx;
  }

  // Exact short dhikr MP3s ONLY (never loose substring matching)
  var EXACT_SHORT_DHIKR_AUDIO = {};
  (function initExactShortDhikr() {
    var pairs = [
      ['سُبْحَانَ اللّٰهِ', 'audio/subhanallah.mp3'],
      ['الْحَمْدُ لِلّٰهِ', 'audio/alhamdulillah.mp3'],
      ['اَلْحَمْدُ لِلّٰهِ', 'audio/alhamdulillah.mp3'],
      ['اَللّٰهُ أَكْبَرُ', 'audio/allahu_akbar.mp3'],
      ['أَعُوْذُ بِاللّٰهِ مِنَ الشَّيْطَانِ الرَّجِيْمِ', 'audio/taawwuz.mp3'],
      ['بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', 'audio/tasmiyah.mp3'],
      ['صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ', 'audio/durood_short.mp3'],
      ['اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَّعَلٰۤى اٰلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلٰۤى إِبْرَاهِيْمَ وَعَلٰۤى اٰلِ إِبْرَاهِيْمَ إِنَّكَ حَمِيْدٌ مَّجِيْدٌ اَللّٰهُمَّ بَارِكْ عَلٰى مُحَمَّدٍ وَّعَلٰۤى اٰلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلٰۤى إِبْرَاهِيْمَ وَعَلٰۤى اٰلِ إِبْرَاهِيْمَ إِنَّكَ حَمِيْدٌ مَّجِيْدٌ', 'audio/durood_ibrahimi.mp3']
    ];
    for (var i = 0; i < pairs.length; i++) {
      EXACT_SHORT_DHIKR_AUDIO[normAudioKey(pairs[i][0])] = pairs[i][1];
    }
  })();

  function resolveAuthenticAudioByAr(ar, explicitUrl, itemId) {
    var trimmed = String(ar || '').trim();
    var nk = normAudioKey(trimmed);

    // 1. First priority: 163 authentic Qari MP3s in audio/taleem/<hash>.mp3 via TALEEM_AUDIO_MAP
    var idx = getAudioMapIndex();
    if (idx && trimmed) {
      var hash = idx.exact[trimmed] || (nk ? idx.norm[nk] : '');
      if (hash) return 'audio/taleem/' + hash + '.mp3';
    }

    // 2. Second priority: explicit d.audio / d.audio_url (block bogus audio_duwa_guidance except cur_dua_hidayat)
    if (explicitUrl && typeof explicitUrl === 'string') {
      var cleanUrl = explicitUrl.trim();
      if (cleanUrl && (cleanUrl.indexOf('audio_duwa_guidance') === -1 || itemId === 'cur_dua_hidayat')) {
        return cleanUrl;
      }
    }

    // 3. Third priority: ONLY exact normalized match against the 7 short dhikr MP3s
    if (nk && EXACT_SHORT_DHIKR_AUDIO[nk]) {
      return EXACT_SHORT_DHIKR_AUDIO[nk];
    }
    return '';
  }

  function acquireScreenWakeLock() {
    var sentinel = null;
    var released = false;
    function requestNow() {
      if (released || (typeof document !== 'undefined' && document.hidden)) return;
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.setKeepScreenOn === 'function') {
          global.AndroidBridge.setKeepScreenOn(true);
        }
      } catch (_) {}
      if (navigator && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
        navigator.wakeLock.request('screen').then(function (s) {
          if (released) {
            try { s.release(); } catch (_) {}
            return;
          }
          sentinel = s;
          if (sentinel && sentinel.addEventListener) {
            sentinel.addEventListener('release', function () {
              if (sentinel === s) sentinel = null;
            });
          }
        }).catch(function () {});
      }
    }
    function onVis() {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        requestNow();
      }
    }
    requestNow();
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
    addCleanup(function () {
      released = true;
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      if (sentinel) {
        try { sentinel.release(); } catch (_) {}
        sentinel = null;
      }
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.setKeepScreenOn === 'function') {
          global.AndroidBridge.setKeepScreenOn(false);
        }
      } catch (_) {}
    });
  }

  function stopAnyAudio(forceShell) {
    var hadDsmAudio = _audioPlayingId !== null;
    _audioGen++;
    _audioPlayingId = null;
    if ((hadDsmAudio || forceShell) && AE && typeof AE.stopAudio === 'function') {
      try { AE.stopAudio(); } catch (_) {}
    }
    if (_fallbackAudio) {
      try {
        _fallbackAudio.onended = null;
        _fallbackAudio.onerror = null;
        _fallbackAudio.pause();
        _fallbackAudio.currentTime = 0;
      } catch (_) {}
    }
    if (_activeChimeCtx) {
      try { _activeChimeCtx.close(); } catch (_) {}
      _activeChimeCtx = null;
    }
    if (global.speechSynthesis && typeof global.speechSynthesis.cancel === 'function') {
      try { global.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  function speakArabicFallback(id, myGen, ar, onDone) {
    if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance === 'function' && ar) {
      try {
        var utt = new global.SpeechSynthesisUtterance(stripPua(ar));
        utt.lang = 'ar-SA';
        utt.rate = 0.84;
        utt.onend = function () {
          if (myGen !== _audioGen) return;
          if (_audioPlayingId === id) {
            _audioPlayingId = null;
            if (onDone) onDone(false);
          }
        };
        utt.onerror = function () {
          if (myGen !== _audioGen) return;
          if (_audioPlayingId === id) {
            _audioPlayingId = null;
            if (onDone) onDone(false);
          }
        };
        global.speechSynthesis.speak(utt);
        if (onDone) onDone(true);
        return true;
      } catch (_) {}
    }
    return false;
  }

  function playArabicSnippet(id, ar, label, explicitUrl, onDone) {
    if (_audioPlayingId === id) {
      stopAnyAudio(true);
      if (onDone) onDone(false);
      return;
    }
    stopAnyAudio(true);
    var myGen = ++_audioGen;
    _audioPlayingId = id;
    var src = resolveAuthenticAudioByAr(ar, explicitUrl, id);
    if (src) {
      if (AE && typeof AE.playAudio === 'function') {
        try {
          AE.playAudio(src, cleanDash(label || 'Recitation'));
          if (onDone) onDone(true);
          return;
        } catch (_) {}
      }
      try {
        if (!_fallbackAudio) _fallbackAudio = new Audio();
        _fallbackAudio.src = src;
        _fallbackAudio.onended = function () {
          if (myGen !== _audioGen) return;
          _audioPlayingId = null;
          if (onDone) onDone(false);
        };
        _fallbackAudio.onerror = function () {
          if (myGen !== _audioGen) return;
          if (speakArabicFallback(id, myGen, ar, onDone)) return;
          _audioPlayingId = null;
          if (onDone) onDone(false);
          toast(tr('Audio not available for this dua', 'اس دعا کی آڈیو دستیاب نہیں'));
        };
        var p = _fallbackAudio.play();
        if (p && p.catch) p.catch(function () {
          if (myGen !== _audioGen) return;
          if (speakArabicFallback(id, myGen, ar, onDone)) return;
          _audioPlayingId = null;
          if (onDone) onDone(false);
        });
        if (onDone) onDone(true);
        return;
      } catch (_) {}
    }

    // Graceful offline Web Speech API fallback (NEVER play wrong bogus MP3!)
    if (speakArabicFallback(id, myGen, ar, onDone)) return;

    _audioPlayingId = null;
    toast(tr('Audio not available for this dua', 'اس دعا کی آڈیو دستیاب نہیں'));
    if (onDone) onDone(false);
  }

  function playDuaAudio(dua, onDone) {
    if (!dua) return;
    playArabicSnippet(dua.id, dua.ar, tr(dua.titleEn, dua.titleUr), dua.audio || dua.audio_url || '', onDone);
  }

  // Gentle Web Audio Adhan-cadence harmonic chime (100% offline, zero external files)
  function playHarmonicAdhanChime() {
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      if (_activeChimeCtx) {
        try { _activeChimeCtx.close(); } catch (_) {}
        _activeChimeCtx = null;
      }
      var ctx = new AudioCtx();
      _activeChimeCtx = ctx;
      var notes = [392.0, 440.0, 493.88, 587.33, 493.88, 440.0]; // Gentle Hijaz/pentatonic cadence
      var t0 = ctx.currentTime + 0.03;
      notes.forEach(function (freq, i) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0 + i * 0.22);
        gain.gain.setValueAtTime(0.0001, t0 + i * 0.22);
        gain.gain.exponentialRampToValueAtTime(0.14, t0 + i * 0.22 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.22 + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0 + i * 0.22);
        osc.stop(t0 + i * 0.22 + 0.42);
      });
      setTimeout(function () {
        if (_activeChimeCtx === ctx) _activeChimeCtx = null;
        try { ctx.close(); } catch (_) {}
      }, 2200);
      return true;
    } catch (_) {
      return false;
    }
  }

  function playPrayerAlertSound(prayerName, preferFullAdhan) {
    stopAnyAudio(true);
    var idx = getAudioMapIndex();
    var src = '';
    if (idx) {
      var keyTakbir = normAudioKey('اَللّٰهُ أَكْبَرُ');
      var keyAdhan = normAudioKey('اَللّٰهُ أَكْبَرُ ۝ اَللّٰهُ أَكْبَرُ ۝ اَللّٰهُ أَكْبَرُ ۝ اَللّٰهُ أَكْبَرُ ۝ أَشْهَدُ أَنْ لَّاۤ إِلٰهَ إِلَّا اللّٰهُ ۝ أَشْهَدُ أَنْ لَّاۤ إِلٰهَ إِلَّا اللّٰهُ ۝ أَشْهَدُ أَنَّ مُحَمَّدًا رَّسُوْلُ اللّٰهِ ۝ أَشْهَدُ أَنَّ مُحَمَّدًا رَّسُوْلُ اللّٰهِ ۝ حَيَّ عَلَى الصَّلَاةِ ۝ حَيَّ عَلَى الصَّلَاةِ ۝ حَيَّ عَلَى الْفَلَاحِ ۝ حَيَّ عَلَى الْفَلَاحِ ۝ اَللّٰهُ أَكْبَرُ ۝ اَللّٰهُ أَكْبَرُ ۝ لَاۤ إِلٰهَ إِلَّا اللّٰهُ');
      var hash = (preferFullAdhan && idx.norm[keyAdhan]) || idx.norm[keyTakbir] || '';
      if (hash) src = 'audio/taleem/' + hash + '.mp3';
    }
    if (src) {
      if (AE && typeof AE.playAudio === 'function') {
        try {
          AE.playAudio(src, cleanDash(prayerName || tr('Prayer Alert', 'نماز الرٹ')));
          return;
        } catch (_) {}
      }
      try {
        if (!_fallbackAudio) _fallbackAudio = new Audio();
        _fallbackAudio.onended = null;
        _fallbackAudio.onerror = function () { playHarmonicAdhanChime(); };
        _fallbackAudio.src = src;
        var p = _fallbackAudio.play();
        if (p && p.catch) p.catch(function () { playHarmonicAdhanChime(); });
        return;
      } catch (_) {}
    }
    if (!playHarmonicAdhanChime()) {
      toast(tr('Prayer alert chime played', 'نماز الرٹ آواز چلائی گئی'));
    } else {
      toast(tr('Playing gentle prayer alert chime', 'نماز کی یاددہانی کی آواز چل رہی ہے'));
    }
  }

  function requestPrayerNotificationPermission() {
    if (typeof global.Notification === 'undefined') return;
    if (global.Notification.permission === 'default' && typeof global.Notification.requestPermission === 'function') {
      try {
        global.Notification.requestPermission().then(function (perm) {
          if (perm === 'granted') {
            toast(tr('Prayer alerts enabled', 'نماز کی یاددہانی فعال ہو گئی'));
          }
        }).catch(function () {});
      } catch (_) {}
    }
  }

  function ensureState() {
    if (!AE.state || typeof AE.state !== 'object') AE.state = {};
    var st = AE.state;

    // Unified Salat settings
    if (typeof st.cityLat !== 'number' || !isFinite(st.cityLat) || typeof st.cityLon !== 'number' || !isFinite(st.cityLon)) {
      var autoCity = null;
      try { if (Cities && Cities.fromDeviceTimezone) autoCity = Cities.fromDeviceTimezone(); } catch (_) {}
      if (autoCity) {
        st.cityName = autoCity.name;
        st.cityKey = autoCity.key || autoCity.name.toLowerCase();
        st.cityLat = autoCity.lat;
        st.cityLon = autoCity.lon;
        st.cityTz = autoCity.tz;
      } else {
        st.cityName = st.cityName || 'Melbourne';
        st.cityKey = st.cityKey || 'melbourne';
        st.cityLat = -37.8136;
        st.cityLon = 144.9631;
        st.cityTz = 'Australia/Melbourne';
      }
    }
    if (!st.cityName) st.cityName = 'Melbourne';
    if (!st.cityTz) st.cityTz = 'Australia/Melbourne';
    if (!st.calcMethod) {
      try {
        st.calcMethod = (Astro && Astro.recommendMethod) ? Astro.recommendMethod(st.cityLat, st.cityLon) : 'Karachi';
      } catch (_) { st.calcMethod = 'Karachi'; }
    }
    if (!st.madhab) st.madhab = 'hanafi';
    if (!st.timeFormat) st.timeFormat = '12h';
    if (!st.prayerBells || typeof st.prayerBells !== 'object') {
      st.prayerBells = { fajr: true, sunrise: false, dhuhr: true, asr: true, maghrib: true, isha: true };
    } else if (typeof st.prayerBells.sunrise !== 'boolean') {
      st.prayerBells.sunrise = false;
    }
    var HANAFI_IHTIYAT = { fajr: 0, dhuhr: 0, asr: 1, maghrib: 4, isha: 1 };
    var ZERO_OFFSETS = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
    if (!st.prayerOffsets || typeof st.prayerOffsets !== 'object') {
      st.prayerOffsets = Object.assign({}, st.madhab === 'shafi' ? ZERO_OFFSETS : HANAFI_IHTIYAT);
    } else {
      var allZero = true;
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (k) {
        var v = st.prayerOffsets[k];
        if (typeof v !== 'number' || !isFinite(v)) v = 0;
        v = Math.max(-15, Math.min(15, Math.round(v)));
        st.prayerOffsets[k] = v;
        if (v !== 0) allZero = false;
      });
      if (allZero && !st.prayerOffsetsCustom && st.madhab !== 'shafi') {
        st.prayerOffsets = Object.assign({}, HANAFI_IHTIYAT);
      }
    }
    if (!st.inflight || typeof st.inflight !== 'object') {
      st.inflight = { from: 'LHR', to: 'DXB', altFt: 37000, delayMin: 0, depDate: '', depTime: '' };
    }
    if (typeof st.hijriOffset !== 'number') st.hijriOffset = (AE && typeof AE.getEffectiveHijriOffset === 'function') ? AE.getEffectiveHijriOffset() : -1;
    if (st.hijriUserOffsetSet !== true && st.hijriOffset === 0) st.hijriOffset = -1;

    // Unified Duas state
    if (!st.duas || typeof st.duas !== 'object') st.duas = { bookmarks: [], counts: {}, countsDate: '' };
    if (!Array.isArray(st.duas.bookmarks)) st.duas.bookmarks = [];
    if (!st.duas.counts || typeof st.duas.counts !== 'object') st.duas.counts = {};
    if (typeof st.duas.countsDate !== 'string') st.duas.countsDate = '';

    // Unified Masaail state
    if (!st.masaail || typeof st.masaail !== 'object') st.masaail = { bookmarks: [] };
    if (!Array.isArray(st.masaail.bookmarks)) st.masaail.bookmarks = [];

    // Masjids
    if (!Array.isArray(st.masjids)) st.masjids = [];

    // Hijri fastedDays
    if (!st.hijri || typeof st.hijri !== 'object') st.hijri = { fastedDays: [] };
    if (!Array.isArray(st.hijri.fastedDays)) {
      if (st.hijri.fastedDays && typeof st.hijri.fastedDays === 'object') {
        st.hijri.fastedDays = Object.keys(st.hijri.fastedDays).filter(function (k) { return st.hijri.fastedDays[k]; });
      } else {
        st.hijri.fastedDays = [];
      }
    }

    // Qaza-e-Umri state
    if (!st.qaza || typeof st.qaza !== 'object') {
      st.qaza = {
        fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0,
        totalInitial: 0, loggedDays: 0, femaleExemptionDays: 0, pin: '',
        paceDaysPerDay: 1,
        manualCompleted: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 },
        history: [],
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
      };
    } else {
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr', 'totalInitial', 'loggedDays', 'femaleExemptionDays'].forEach(function (k) {
        if (typeof st.qaza[k] !== 'number' || !isFinite(st.qaza[k]) || st.qaza[k] < 0) st.qaza[k] = 0;
      });
      if (typeof st.qaza.pin !== 'string') st.qaza.pin = '';
      if (typeof st.qaza.paceDaysPerDay !== 'number' || st.qaza.paceDaysPerDay < 1) st.qaza.paceDaysPerDay = 1;
      if (!st.qaza.manualCompleted || typeof st.qaza.manualCompleted !== 'object') {
        st.qaza.manualCompleted = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 };
      }
      if (!Array.isArray(st.qaza.history)) st.qaza.history = [];
      if (!st.qaza.fasts || typeof st.qaza.fasts !== 'object' || Array.isArray(st.qaza.fasts)) {
        st.qaza.fasts = {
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
        };
      } else {
        ['remaining', 'totalInitial', 'completed', 'manualCompleted', 'missedYears', 'extraDays', 'femaleExemptYears', 'femaleExemptDaysPerYr'].forEach(function (fk) {
          if (typeof st.qaza.fasts[fk] !== 'number' || !isFinite(st.qaza.fasts[fk]) || st.qaza.fasts[fk] < 0) st.qaza.fasts[fk] = 0;
        });
        if (typeof st.qaza.fasts.daysPerRamadan !== 'number' || !isFinite(st.qaza.fasts.daysPerRamadan) || st.qaza.fasts.daysPerRamadan < 29 || st.qaza.fasts.daysPerRamadan > 30) {
          st.qaza.fasts.daysPerRamadan = 30;
        }
        if (!Array.isArray(st.qaza.fasts.history)) st.qaza.fasts.history = [];
      }
    }

    if (!st.sunnahsDone || typeof st.sunnahsDone !== 'object') st.sunnahsDone = {};
    return st;
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function checkDuaCountsRollover() {
    var st = ensureState();
    var tk = todayKey();
    if (st.duas.countsDate !== tk) {
      st.duas.counts = {};
      st.duas.countsDate = tk;
      saveState();
    }
    return st.duas;
  }

  function cleanHeader(str) {
    if (global.AERecitation && typeof global.AERecitation.cleanHeaderText === 'function') {
      return global.AERecitation.cleanHeaderText(str);
    }
    return cleanDash(str || '').trim();
  }

  function getSalatCfg() {
    var st = ensureState();
    return {
      city: {
        name: st.cityName,
        key: st.cityKey || '',
        lat: Number(st.cityLat),
        lon: Number(st.cityLon),
        tz: st.cityTz || 'UTC'
      },
      method: st.calcMethod || 'Karachi',
      madhab: st.madhab || 'hanafi',
      format24: st.timeFormat === '24h',
      bells: st.prayerBells,
      offsets: st.prayerOffsets || {},
      inflight: st.inflight,
      hijriOffset: (AE && typeof AE.getEffectiveHijriOffset === 'function')
        ? AE.getEffectiveHijriOffset()
        : (typeof st.hijriOffset === 'number' ? st.hijriOffset : -1)
    };
  }

  function isDayFasted(st, key) {
    return st.hijri.fastedDays.indexOf(key) !== -1;
  }

  function toggleDayFasted(st, key) {
    var idx = st.hijri.fastedDays.indexOf(key);
    if (idx === -1) { st.hijri.fastedDays.push(key); return true; }
    st.hijri.fastedDays.splice(idx, 1);
    return false;
  }

  // =========================================================================
  // 2. SCOPED THEME-AWARE CSS (ANDROID 10 SAFE, 3 THEMES, LTR/RTL, SENIOR)
  // =========================================================================

  function injectStyles() {
    if (document.getElementById('ae-dsm-styles')) return;
    var css = [
      /* Tokens synced 100% with Al-Ehsan's 3 themes (al_ehsan.css) */
      ':root, [data-theme="golden-glint"] {',
      '  --dsm-bg: var(--bg, #f8f4ea);',
      '  --dsm-surface: var(--surface, #fffdf8);',
      '  --dsm-surface-2: var(--surface-alt, #f3ecdc);',
      '  --dsm-text: var(--text, #1c1914);',
      '  --dsm-muted: var(--text-muted, #575148);',
      '  --dsm-gold: var(--accent, #704904);',
      '  --dsm-gold-ink: #ffffff;',
      '  --dsm-gold-soft: var(--accent-soft, rgba(112, 73, 4, 0.10));',
      '  --dsm-emerald: var(--accent-emerald, #0c4a38);',
      '  --dsm-emerald-deep: #084436;',
      '  --dsm-emerald-soft: var(--emerald-soft, rgba(12, 74, 56, 0.11));',
      '  --dsm-border: var(--border, rgba(112, 73, 4, 0.22));',
      '  --dsm-danger: var(--danger, #9f1239);',
      '  --dsm-amber: var(--warn, #8a4b00);',
      '  --dsm-radius: 18px;',
      '  --dsm-shadow: var(--shadow-sm, 0 2px 8px rgba(48, 32, 6, 0.06));',
      '}',
      '[data-theme="dark-luxury"] {',
      '  --dsm-bg: var(--bg, #071012);',
      '  --dsm-surface: var(--surface, #0f1d20);',
      '  --dsm-surface-2: var(--surface-alt, #14272b);',
      '  --dsm-text: var(--text, #fffdf6);',
      '  --dsm-muted: var(--text-muted, #a6b4b0);',
      '  --dsm-gold: var(--accent, #e5b863);',
      '  --dsm-gold-ink: #16140d;',
      '  --dsm-gold-soft: var(--accent-soft, rgba(229, 184, 99, 0.14));',
      '  --dsm-emerald: var(--accent-emerald, #135443);',
      '  --dsm-emerald-deep: #0b3a2e;',
      '  --dsm-emerald-soft: var(--emerald-soft, rgba(19, 84, 67, 0.34));',
      '  --dsm-border: var(--border, rgba(229, 184, 99, 0.24));',
      '  --dsm-shadow: var(--shadow-sm, 0 2px 10px rgba(0, 0, 0, 0.28));',
      '}',
      '[data-theme="classic-light"] {',
      '  --dsm-bg: var(--bg, #f5f5f0);',
      '  --dsm-surface: var(--surface, #ffffff);',
      '  --dsm-surface-2: var(--surface-alt, #edf2f0);',
      '  --dsm-text: var(--text, #0f1b19);',
      '  --dsm-muted: var(--text-muted, #455652);',
      '  --dsm-gold: var(--accent, #0f5249);',
      '  --dsm-gold-ink: #ffffff;',
      '  --dsm-gold-soft: var(--accent-soft, rgba(15, 82, 73, 0.10));',
      '  --dsm-emerald: var(--accent-emerald, #0f5249);',
      '  --dsm-emerald-soft: var(--emerald-soft, rgba(15, 82, 73, 0.11));',
      '  --dsm-border: var(--border, #c5d1cd);',
      '}',
      '.dsm-wrap, .dsm-wrap * { box-sizing: border-box; }',
      '.dsm-wrap { width: 100%; max-width: var(--ae-content-max, 760px); margin: 0 auto; padding: 0 0 28px; color: var(--dsm-text); overflow-x: hidden; overflow-x: clip; }',
      '.dsm-wrap.dsm-read-wrap { max-width: var(--ae-read-max, 820px); }',
      '.dsm-wrap .ae-ar { font-family: "AlQuran Neo v5x1", serif !important; direction: rtl; unicode-bidi: isolate; line-height: 2.15; font-weight: var(--arabic-fw, 400) !important; -webkit-text-stroke: var(--arabic-stroke, 0em) currentColor; paint-order: stroke fill; }',
      '.dsm-wrap .ae-ur { font-family: "Jameel Noori Nastaleeq", serif !important; font-weight: 400 !important; direction: rtl; unicode-bidi: isolate; line-height: 2.05; }',
      /* Typography & Utility */
      '.dsm-row { display: flex; align-items: center; gap: 10px; min-width: 0; }',
      '.dsm-row-between { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-width: 0; flex-wrap: wrap; }',
      '.dsm-col { display: flex; flex-direction: column; gap: 10px; min-width: 0; }',
      '.dsm-muted { color: var(--dsm-muted); font-size: 0.88rem; }',
      '.dsm-title { margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--dsm-text); }',
      /* Search Input */
      '.dsm-search-box { position: relative; display: flex; align-items: center; background: var(--dsm-surface); border: 1.5px solid var(--dsm-border); border-radius: 16px; padding: 4px 12px; min-height: 50px; box-shadow: var(--dsm-shadow); margin-bottom: 12px; }',
      '.dsm-search-box:focus-within { border-color: var(--dsm-gold); }',
      '.dsm-search-input { flex: 1; min-width: 0; border: 0; background: transparent; color: var(--dsm-text); font-size: 0.96rem; padding: 8px 6px; outline: none; }',
      '.dsm-search-input::placeholder { color: var(--dsm-muted); }',
      '.dsm-clear-btn { min-width: 44px; min-height: 44px; border: 0; background: transparent; color: var(--dsm-muted); font-size: 1.1rem; cursor: pointer; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; }',
      /* Chips */
      '.dsm-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }',
      '.dsm-chips-scroll { display: flex; flex-wrap: nowrap; gap: 8px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 12px; -webkit-overflow-scrolling: touch; scrollbar-width: none; }',
      '.dsm-chips-scroll::-webkit-scrollbar { display: none; }',
      '#dsm-dua-chips { gap: 6px; margin-bottom: 12px; }',
      '#dsm-dua-chips .dsm-chip { min-height: 40px; padding: 6px 11px; font-size: 0.81rem; }',
      '.dsm-chip { min-height: 44px; padding: 8px 14px; border-radius: 999px; border: 1px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); font-size: 0.86rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: background 0.15s, border-color 0.15s, color 0.15s; max-width: 100%; flex-shrink: 0; }',
      '.dsm-chip.is-active { background: var(--dsm-emerald); border-color: var(--dsm-emerald); color: #ffffff; }',
      /* Signature 6-Tile Sanctuary Grid */
      '.dsm-grid-6, .dsm-tile-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }',
      '@media (min-width: 840px) { .dsm-grid-6, .dsm-tile-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; } }',
      '.dsm-tile { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 6px; padding: 14px 10px; min-height: 114px; background: var(--dsm-surface); border: 1px solid var(--dsm-border); border-radius: 16px; box-shadow: var(--dsm-shadow); cursor: pointer; color: var(--dsm-text); transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease; width: 100%; min-width: 0; overflow: hidden; }',
      '.dsm-tile:active { transform: scale(0.98); }',
      '.dsm-tile:hover { border-color: var(--dsm-gold); box-shadow: var(--shadow-md, 0 8px 24px rgba(48, 32, 6, 0.10)); transform: translateY(-1px); }',
      '.dsm-tile-icon { width: 44px; height: 44px; border-radius: 13px; background: var(--dsm-gold-soft); color: var(--dsm-gold); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }',
      '.dsm-tile-title { font-size: 0.96rem; font-weight: 700; line-height: 1.25; color: var(--dsm-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; width: 100%; }',
      '.dsm-tile-sub { font-size: 0.78rem; color: var(--dsm-muted); line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; width: 100%; }',
      '.dsm-tile-title.ae-ur { white-space: normal; overflow: visible; text-overflow: clip; font-size: 1.18rem; line-height: 1.9; overflow-wrap: break-word; padding: 2px 0; padding-block: 2px; }',
      '.dsm-tile-sub.ae-ur { white-space: normal; overflow: visible; text-overflow: clip; font-size: 0.98rem; line-height: 1.9; overflow-wrap: break-word; }',
      '.dsm-tile-badge { position: absolute; top: 8px; right: 8px; inset-inline-end: 8px; font-size: 0.68rem; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: var(--dsm-emerald-soft); color: var(--dsm-emerald); }',
      'html[dir="rtl"] .dsm-tile-badge { right: auto; left: 8px; }',
      '[data-theme="dark-luxury"] .dsm-tile-badge { color: var(--dsm-gold); }',
      /* Cards & Banners */
      '.dsm-card { background: var(--dsm-surface); border: 1.25px solid var(--dsm-border); border-radius: var(--dsm-radius); padding: 16px; box-shadow: var(--dsm-shadow); margin-bottom: 12px; max-width: 100%; min-width: 0; }',
      '.dsm-banner-emerald { background-color: #073d30; background-image: linear-gradient(135deg, #0b5c47 0%, #073d30 100%); color: #f6f3ea; border-radius: var(--dsm-radius); padding: 14px 16px; margin-bottom: 14px; border: 1px solid rgba(217, 181, 97, 0.35); box-shadow: var(--dsm-shadow); }',
      '.dsm-banner-emerald .dsm-banner-sub { color: rgba(246, 243, 234, 0.92); font-size: 0.84rem; }',
      '.dsm-banner-emerald .dsm-banner-gold { color: #f5d887; font-weight: 700; }',
      '.dsm-banner-emerald .dsm-source-pill { background-color: rgba(255, 255, 255, 0.16); color: #fff8e6; }',
      /* Buttons */
      '.dsm-btn { min-height: 48px; padding: 10px 14px; border-radius: 14px; border: 1.25px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); font-size: 0.9rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px; text-decoration: none; max-width: 100%; }',
      '.dsm-btn-primary { background: var(--dsm-emerald); border-color: var(--dsm-emerald); color: #ffffff; }',
      '.dsm-btn-gold { background: var(--dsm-gold); border-color: var(--dsm-gold); color: var(--dsm-gold-ink, #ffffff); }',
      '.dsm-btn-sm { min-height: 44px; padding: 7px 11px; font-size: 0.83rem; border-radius: 12px; }',
      '.dsm-icon-btn { min-width: 48px; min-height: 48px; border-radius: 14px; border: 1px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }',
      '.dsm-icon-btn.is-active { background: var(--dsm-gold-soft); border-color: var(--dsm-gold); color: var(--dsm-gold); }',
      /* Dua Reader (Unified AERecitation Card + Clean Bottom Nav Bar) */
      '.dsm-dua-ctrl-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }',
      '.dsm-dua-ctrl-left, .dsm-dua-ctrl-right { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; min-width: 0; }',
      '.dsm-topic-banner { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 14px; margin-bottom: 12px; border-radius: 14px; background: var(--rec-chip-bg, var(--dsm-gold-soft)); border: 1px solid var(--rec-chip-border, var(--dsm-border)); }',
      '.dsm-dua-card { touch-action: pan-y; transition: transform 0.18s ease, opacity 0.18s ease, border-color 0.2s ease, box-shadow 0.2s ease; }',
      '.dsm-dua-ar { font-size: clamp(24px, calc(var(--arabic-fs, 32px) * 0.96), 54px); line-height: 2.18; -webkit-text-stroke: var(--arabic-stroke, 0em) currentColor; paint-order: stroke fill; text-align: center; color: var(--dsm-text); padding: 18px 14px; margin: 12px 0; background: var(--rec-well-bg, var(--dsm-surface-2)); border-radius: 14px; border: 1px solid var(--rec-well-border, var(--dsm-border)); overflow-wrap: break-word; }',
      '.dsm-dua-tr { font-style: italic; color: var(--dsm-muted); font-size: 0.9rem; line-height: 1.55; margin: 0 0 10px; }',
      '.dsm-dua-en { font-size: var(--english-fs, 15.5px); line-height: 1.65; color: var(--dsm-text); margin: 0 0 10px; }',
      '.dsm-dua-ur { font-size: var(--urdu-fs, 24px); line-height: var(--urdu-lh, 2.25); color: var(--dsm-text); margin: 0 0 10px; text-align: right; }',
      '.dsm-source-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 999px; background: var(--dsm-gold-soft); color: var(--dsm-gold); font-size: 0.76rem; font-weight: 700; max-width: 100%; overflow-wrap: break-word; }',
      '.dsm-dua-bar { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr) minmax(0, 1fr); gap: 8px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border, var(--dsm-border)); align-items: center; }',
      '.dsm-dua-bar .dsm-btn { white-space: nowrap; padding: 8px 10px; font-size: 0.86rem; min-height: 48px; min-width: 0; gap: 6px; overflow: hidden; text-overflow: ellipsis; border-radius: 14px; }',
      '@media (max-width: 375px) { .dsm-dua-bar { gap: 6px; } .dsm-dua-bar .dsm-btn { padding: 8px 6px; font-size: 0.8rem; } }',
      /* Search Result List */
      '.dsm-result-item { width: 100%; text-align: start; display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border-radius: 14px; border: 1px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); cursor: pointer; margin-bottom: 8px; }',
      '.dsm-result-item:hover { border-color: var(--dsm-gold); }',
      /* Salat Solar Arc Hero */
      '.dsm-solar-hero { background: linear-gradient(160deg, #0b1f2a 0%, #123c42 46%, #2a3444 100%); color: #f8f5ec; border-radius: 22px; padding: 16px; margin-bottom: 14px; border: 1px solid rgba(217, 181, 97, 0.36); position: relative; overflow: hidden; }',
      '.dsm-solar-countdown { font-size: 1.75rem; font-weight: 800; letter-spacing: 0.02em; color: #f2d282; font-variant-numeric: tabular-nums; }',
      '.dsm-prayer-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; min-height: 58px; border-radius: 15px; background: var(--dsm-surface); border: 1.25px solid var(--dsm-border); margin-bottom: 8px; transition: border-color 0.15s; }',
      '.dsm-prayer-row.is-past { background: var(--dsm-surface-2); border-color: var(--dsm-border); }',
      '.dsm-prayer-row.is-past .dsm-prayer-time, .dsm-prayer-row.is-past strong { color: var(--dsm-muted); }',
      '.dsm-prayer-row.is-current { border: 2px solid var(--dsm-gold); background: var(--dsm-gold-soft); opacity: 1; }',
      '.dsm-prayer-time { font-size: 1.05rem; font-weight: 700; font-variant-numeric: tabular-nums; }',
      '.dsm-now-tag { font-size: 0.7rem; font-weight: 800; padding: 2px 7px; border-radius: 999px; background: var(--dsm-gold); color: var(--dsm-gold-ink, #ffffff); text-transform: uppercase; }',
      /* Scrollable Tables (Timetable & Rakaat Matrix) */
      '.dsm-table-wrap { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; border-radius: 14px; border: 1px solid var(--dsm-border); background: var(--dsm-surface); }',
      '.dsm-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; min-width: 460px; font-variant-numeric: tabular-nums; }',
      '.dsm-table th, .dsm-table td { padding: 8px 6px; text-align: center; border-bottom: 1px solid var(--dsm-border); white-space: nowrap; }',
      '.dsm-table th { background: var(--dsm-surface-2); color: var(--dsm-muted); font-weight: 700; font-size: 0.74rem; }',
      '.dsm-table tr.is-today td { background: var(--dsm-gold-soft); font-weight: 700; }',
      '.dsm-table tr.is-ramadan td:first-child { color: var(--dsm-emerald); font-weight: 700; }',
      /* In-Flight & Interactive World Map (.mq-fmap-*) */
      '.dsm-route-hero { background: linear-gradient(150deg, #091822 0%, #0e2c39 100%); color: #f5f2e8; border-radius: 20px; padding: 14px; margin-bottom: 12px; border: 1px solid rgba(217, 181, 97, 0.34); }',
      '.dsm-fmap-host { width: 100%; aspect-ratio: 16 / 9; min-height: 176px; max-height: 270px; border-radius: 14px; overflow: hidden; border: 1px solid rgba(242, 210, 130, 0.25); background: #071520; margin: 10px 0; --theme-bg: #071520; --mq-map-ocean: #071824; --mq-map-land: #163640; --mq-map-grid: rgba(242, 210, 130, 0.11); --mq-map-night1: rgba(3, 9, 16, 0.42); --mq-map-night2: rgba(2, 6, 12, 0.52); --mq-map-horizon: rgba(242, 210, 130, 0.45); --mq-map-route: #f2d282; --mq-map-qibla: #29c79b; --mq-p-F: #5b8def; --mq-p-D: #e5a93c; --mq-p-A: #d97736; --mq-p-M: #cf4a5f; --mq-p-I: #7c67d6; }',
      '.dsm-fmap-host .mq-fmap-svg { width: 100%; height: 100%; display: block; }',
      '.dsm-fmap-host .mq-fmap-land { fill: var(--mq-map-land); stroke: rgba(242, 210, 130, 0.24); stroke-width: 0.45; }',
      '.dsm-fmap-host .mq-fmap-grid { fill: none; stroke: var(--mq-map-grid); stroke-width: 0.4; }',
      '.dsm-fmap-host .mq-fmap-grid-eq { stroke-dasharray: 2 2; stroke: rgba(242, 210, 130, 0.22); }',
      '.dsm-fmap-host .mq-fmap-night1 { fill: var(--mq-map-night1); }',
      '.dsm-fmap-host .mq-fmap-night2 { fill: var(--mq-map-night2); }',
      '.dsm-fmap-host .mq-fmap-horizon { fill: none; stroke: var(--mq-map-horizon); stroke-width: 0.8; stroke-dasharray: 2.5 2; }',
      '.dsm-fmap-host .mq-fmap-rem { fill: none; stroke: rgba(242, 210, 130, 0.46); stroke-width: 1.5; stroke-dasharray: 3.5 3; }',
      '.dsm-fmap-host .mq-fmap-el-glow { fill: none; stroke: rgba(242, 210, 130, 0.28); stroke-width: 4.5; stroke-linecap: round; }',
      '.dsm-fmap-host .mq-fmap-el { fill: none; stroke: var(--mq-map-route); stroke-width: 2.1; stroke-linecap: round; }',
      '.dsm-fmap-host .mq-fmap-q-glow { fill: none; stroke: rgba(41, 199, 155, 0.26); stroke-width: 4; }',
      '.dsm-fmap-host .mq-fmap-q { fill: none; stroke: var(--mq-map-qibla); stroke-width: 1.4; stroke-dasharray: 3 2.5; }',
      '.dsm-fmap-host .mq-fmap-lbl { fill: #f8f5ec; font-weight: 700; font-family: system-ui, -apple-system, sans-serif; paint-order: stroke; stroke: #071520; stroke-width: 2.5px; }',
      '.dsm-fmap-host .mq-fmap-pin { cursor: pointer; }',
      '.dsm-triple-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: 8px; }',
      '.dsm-triple-cell { background: var(--dsm-surface-2); border-radius: 10px; padding: 7px 6px; text-align: center; min-width: 0; }',
      '.dsm-triple-lbl { font-size: 0.68rem; color: var(--dsm-muted); text-transform: uppercase; letter-spacing: 0.03em; }',
      '.dsm-triple-val { font-size: 0.9rem; font-weight: 700; font-variant-numeric: tabular-nums; }',
      /* Qibla Multi-Style Neon & Luxury Dial + High-Contrast Glass Pill */
      '.dsm-qibla-stage { background: radial-gradient(circle at 50% 34%, #0b2625 0%, #051314 58%, #02080a 100%); color: #f6f3ea; border-radius: 26px; padding: 16px 14px 16px; text-align: center; border: 1.5px solid rgba(52, 211, 153, 0.36); box-shadow: 0 14px 36px rgba(2, 10, 12, 0.38), inset 0 1px 0 rgba(110, 231, 183, 0.14); margin-bottom: 12px; overflow: hidden; transition: border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease; }',
      '.dsm-qibla-stage[data-qstyle="gold-cyber-neon"] { background: radial-gradient(circle at 50% 34%, #0d1730 0%, #060b18 60%, #02040a 100%); border-color: rgba(255, 207, 92, 0.42); }',
      '.dsm-qibla-stage[data-qstyle="royal-astrolabe"] { background: radial-gradient(circle at 50% 34%, #143635 0%, #091d1f 58%, #040d10 100%); border-color: rgba(223, 180, 88, 0.46); }',
      '.dsm-qibla-stage[data-qstyle="luminous-halo"] { background: radial-gradient(circle at 50% 38%, #091f1d 0%, #040e0f 62%, #010506 100%); border-color: rgba(0, 255, 170, 0.32); }',
      '.dsm-qibla-stage.is-locked { border-color: rgba(0, 255, 170, 0.88); box-shadow: 0 14px 40px rgba(0, 230, 153, 0.28), inset 0 0 32px rgba(0, 255, 170, 0.15); }',
      '.dsm-qibla-styles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; margin-bottom: 12px; padding: 4px; border-radius: 14px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12); }',
      '.dsm-qibla-style-btn { min-height: 36px; padding: 5px 4px; border-radius: 10px; border: 1px solid transparent; background: transparent; color: rgba(246, 243, 234, 0.78); font-size: 0.71rem; font-weight: 700; cursor: pointer; transition: all 0.18s ease; line-height: 1.15; }',
      '.dsm-qibla-style-btn.is-active { background: rgba(0, 255, 170, 0.16); border-color: rgba(0, 255, 170, 0.65); color: #d1fae5; box-shadow: 0 0 12px rgba(0, 255, 170, 0.22); }',
      '.dsm-qibla-stage[data-qstyle="gold-cyber-neon"] .dsm-qibla-style-btn.is-active { background: rgba(255, 207, 92, 0.18); border-color: rgba(255, 207, 92, 0.75); color: #fff4cc; box-shadow: 0 0 12px rgba(255, 207, 92, 0.25); }',
      '.dsm-qibla-stage[data-qstyle="royal-astrolabe"] .dsm-qibla-style-btn.is-active { background: rgba(223, 180, 88, 0.22); border-color: rgba(242, 210, 130, 0.75); color: #fff6da; }',
      '.dsm-qibla-aligned { background: linear-gradient(135deg, rgba(0, 214, 143, 0.34), rgba(11, 114, 88, 0.45)); border: 1.5px solid #00ffaa; color: #d8ffef; padding: 8px 16px; border-radius: 999px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px; margin-bottom: 10px; font-size: 0.9rem; box-shadow: 0 0 22px rgba(0, 255, 170, 0.32); }',
      '.dsm-qibla-turn-pill { background: rgba(242, 210, 130, 0.15); border: 1.25px solid rgba(242, 210, 130, 0.65); color: #fff6da; padding: 8px 16px; border-radius: 999px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; margin-bottom: 10px; font-size: 0.88rem; }',
      '.dsm-qibla-sensor-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.18); color: rgba(246, 243, 234, 0.92); font-size: 0.74rem; font-weight: 600; margin-top: 8px; max-width: 100%; }',
      '.dsm-qibla-legend { display: inline-flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 10px; margin-top: 8px; font-size: 0.73rem; color: rgba(246, 243, 234, 0.82); }',
      '.dsm-qibla-legend span { display: inline-flex; align-items: center; gap: 4px; }',
      '.dsm-qibla-svg { width: 100%; max-width: 308px; height: auto; aspect-ratio: 1 / 1; display: block; margin: 2px auto 6px; filter: drop-shadow(0 12px 24px rgba(0, 0, 0, 0.5)); }',
      '.dsm-qibla-zone-wedge { fill: url(#dsm-ast-zone-idle); transition: opacity 0.22s ease; }',
      '.dsm-qibla-stage.is-locked .dsm-qibla-zone-wedge { fill: url(#dsm-ast-zone-locked); }',
      '.dsm-qibla-kaaba-halo { opacity: 0.56; transition: opacity 0.22s ease; }',
      '.dsm-qibla-stage.is-locked .dsm-qibla-kaaba-halo { opacity: 1; }',
      '.dsm-qibla-stage.is-locked .dsm-neon-outer-ring { stroke: #00ffaa; stroke-opacity: 1; }',
      '.dsm-qibla-stage.is-locked .dsm-qibla-top-caret { fill: #00ffaa; }',
      /* Hijri Calendar Grid */
      '.dsm-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; margin-top: 10px; }',
      '.dsm-cal-dow { text-align: center; font-size: 0.72rem; font-weight: 700; color: var(--dsm-muted); padding: 4px 0; }',
      '.dsm-cal-cell { min-height: 48px; border-radius: 12px; border: 1px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4px 2px; cursor: pointer; position: relative; font-size: 0.88rem; font-weight: 700; }',
      '.dsm-cal-cell.is-empty { visibility: hidden; pointer-events: none; }',
      '.dsm-cal-cell.is-today { border: 2px solid var(--dsm-gold); }',
      '.dsm-cal-cell.is-selected { outline: 2px solid var(--dsm-emerald); outline-offset: 1px; }',
      '.dsm-cal-cell.is-fasted { background: var(--dsm-emerald); border-color: var(--dsm-emerald); color: #ffffff; }',
      '.dsm-cal-cell.is-beed:not(.is-fasted) { background: var(--dsm-gold-soft); }',
      '.dsm-cal-sub { font-size: 0.62rem; font-weight: 500; opacity: 0.75; }',
      '.dsm-cal-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--dsm-emerald); margin-top: 2px; }',
      '.dsm-cal-cell.is-fasted .dsm-cal-dot { background: #f2d282; }',
      /* Qaza Tracker */
      '.dsm-qaza-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 12px 0; }',
      '@media (min-width: 620px) { .dsm-qaza-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }',
      '.dsm-qaza-card { background: var(--dsm-surface); border: 1.25px solid var(--dsm-border); border-radius: 16px; padding: 12px; display: flex; flex-direction: column; align-items: center; gap: 6px; }',
      '.dsm-qaza-num { font-size: 1.45rem; font-weight: 800; font-variant-numeric: tabular-nums; color: var(--dsm-text); }',
      '.dsm-qz-mini-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-top: 10px; }',
      '@media (min-width: 460px) { .dsm-qz-mini-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }',
      '.dsm-qz-mini-btn { min-height: 44px; padding: 6px 8px; border-radius: 12px; border: 1px solid var(--dsm-border); background: var(--dsm-surface-2); color: var(--dsm-text); font-size: 0.8rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px; white-space: nowrap; }',
      '.dsm-qf-section { margin-top: 18px; padding-top: 16px; border-top: 1.5px dashed var(--dsm-border); }',
      '.dsm-qf-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }',
      '.dsm-qf-title-wrap { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }',
      '.dsm-qf-ico { width: 36px; height: 36px; border-radius: 11px; background: var(--dsm-emerald-soft); color: var(--dsm-emerald); display: inline-flex; align-items: center; justify-content: center; flex: 0 0 36px; }',
      '[data-theme="dark-luxury"] .dsm-qf-ico { color: #7ee3be; }',
      '.dsm-qf-bar-track { width: 100%; height: 11px; border-radius: 999px; background: var(--dsm-surface-2); overflow: hidden; border: 1px solid var(--dsm-border); margin: 8px 0 10px; }',
      '.dsm-qf-bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--dsm-emerald) 0%, var(--dsm-gold) 100%); transition: width 0.25s ease; }',
      '.dsm-qf-callout { padding: 10px 12px; border-radius: 12px; background: rgba(180, 109, 30, 0.11); border: 1px solid rgba(180, 109, 30, 0.36); border-inline-start: 4px solid var(--dsm-gold); font-size: 0.81rem; line-height: 1.52; color: var(--dsm-text); margin: 10px 0; }',
      '[data-theme="dark-luxury"] .dsm-qf-callout { background: rgba(245, 185, 66, 0.13); border-color: rgba(245, 185, 66, 0.38); }',
      '.dsm-qf-guidance { list-style: none; padding: 0; margin: 6px 0 0; display: flex; flex-direction: column; gap: 6px; }',
      '.dsm-qf-guidance li { font-size: 0.81rem; line-height: 1.52; color: var(--dsm-muted); padding-inline-start: 14px; position: relative; }',
      '.dsm-qf-guidance li::before { content: "\\2022"; position: absolute; inset-inline-start: 2px; color: var(--dsm-gold); font-weight: 800; }',
      'html[lang="ur"] .dsm-qf-callout, html[lang="ur"] .dsm-qf-guidance li { font-size: 0.98rem; line-height: 1.98; font-weight: 400; }',
      /* Masaail Hukm Badges, Editorial Plates & Footnotes */
      '.dsm-hukm { font-size: 0.7rem; font-weight: 800; padding: 3px 9px; border-radius: 999px; letter-spacing: 0.04em; text-transform: uppercase; display: inline-flex; align-items: center; }',
      '.dsm-hukm-fard { background: var(--dsm-emerald-soft); color: var(--dsm-emerald); border: 1px solid var(--dsm-border); }',
      '[data-theme="dark-luxury"] .dsm-hukm-fard { color: #7ee3be; border-color: rgba(41, 199, 155, 0.4); }',
      '.dsm-hukm-wajib { background: rgba(180, 109, 30, 0.16); color: var(--dsm-amber); border: 1px solid rgba(180, 109, 30, 0.35); }',
      '[data-theme="dark-luxury"] .dsm-hukm-wajib { color: #f5b942; }',
      '.dsm-hukm-sunnah { background: var(--dsm-gold-soft); color: var(--dsm-gold); border: 1px solid var(--dsm-border); }',
      '.dsm-hukm-aqidah { background: rgba(52, 92, 148, 0.14); color: #2b548f; border: 1px solid rgba(52, 92, 148, 0.3); }',
      '[data-theme="dark-luxury"] .dsm-hukm-aqidah { color: #9bc4ff; border-color: rgba(155, 196, 255, 0.35); }',
      '.dsm-hukm-ruling { background: var(--dsm-surface-2); color: var(--dsm-muted); border: 1px solid var(--dsm-border); }',
      '.dsm-cat-banner { position: relative; border-radius: 14px; overflow: hidden; border: 1px solid var(--dsm-border); margin-bottom: 10px; min-height: 0; display: flex; align-items: center; background: linear-gradient(135deg, #0b4a3a 0%, #072d24 100%); }',
      '.dsm-cat-banner img { position: absolute; top: 0; right: 0; bottom: 0; left: 0; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.36; }',
      '.dsm-cat-banner-inner { position: relative; z-index: 1; padding: 9px 14px; width: 100%; background: linear-gradient(90deg, rgba(6,24,20,0.78) 0%, rgba(6,24,20,0.42) 100%); color: #f8f5ec; }',
      '.dsm-plate-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }',
      '.dsm-plate-card { border-radius: 16px; overflow: hidden; border: 1px solid var(--dsm-border); background: var(--dsm-surface); box-shadow: var(--dsm-shadow); }',
      '.dsm-plate-card img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; background: var(--dsm-surface-2); }',
      '.dsm-salah-plate { border-radius: 18px; overflow: hidden; border: 1.25px solid var(--dsm-border); background: var(--dsm-surface); box-shadow: var(--dsm-shadow); margin-bottom: 12px; }',
      '.dsm-salah-plate-img { width: 100%; max-height: 230px; object-fit: cover; display: block; background: var(--dsm-surface-2); }',
      '.dsm-qa-preview { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; color: var(--dsm-muted); font-size: 0.84rem; line-height: 1.5; margin-top: 5px; }',
      '.dsm-qa-preview.ae-ur { font-size: clamp(18px, 4.4vw, 20px); line-height: 2.05; -webkit-line-clamp: 2; padding: 4px 0 6px; }',
      '.dsm-ms-prose .ae-rec-layers { margin-top: 4px; gap: 8px; }',
      '.dsm-step-title-en { font-weight: 700; font-size: 0.98rem; line-height: 1.42; color: var(--dsm-text); }',
      '.dsm-step-desc-en { font-size: var(--english-fs, 15px); line-height: 1.62; color: var(--dsm-muted); margin-top: 3px; }',
      '.dsm-step-title-ur { color: var(--dsm-text); }',
      '.dsm-step-desc-ur { color: var(--dsm-muted); font-size: clamp(19px, calc(var(--urdu-fs, 24px) * 0.92), 28px); line-height: var(--urdu-lh, 2.25); margin-top: 2px; }',
      /* Masaail prose NEVER goes blank when Recite Only or both EN/UR toggles are off */
      'html[data-rec-mode="recite"] .dsm-ms-prose .ae-rec-layers, html[data-rec-en="off"][data-rec-ur="off"] .dsm-ms-prose .ae-rec-layers { display: flex !important; }',
      'html[data-rec-mode="recite"]:not([lang="ur"]) .dsm-ms-prose .ae-rec-layer-en, html[data-rec-en="off"][data-rec-ur="off"]:not([lang="ur"]) .dsm-ms-prose .ae-rec-layer-en { display: block !important; }',
      'html[data-rec-mode="recite"][lang="ur"] .dsm-ms-prose .ae-rec-layer-ur, html[data-rec-en="off"][data-rec-ur="off"][lang="ur"] .dsm-ms-prose .ae-rec-layer-ur { display: block !important; }',
      '.dsm-footnote-box { margin-top: 10px; padding: 10px 12px; border-radius: 12px; background: var(--dsm-surface-2); border-left: 3px solid var(--dsm-gold); border-inline-start: 3px solid var(--dsm-gold); font-size: 0.82rem; color: var(--dsm-muted); }',
      'html[dir="rtl"] .dsm-footnote-box { border-left: 0; border-right: 3px solid var(--dsm-gold); border-inline-start: 3px solid var(--dsm-gold); }',
      /* Inputs & Selects */
      '.dsm-input, .dsm-select { width: 100%; min-width: 0; min-height: 48px; padding: 10px 12px; border-radius: 13px; border: 1.25px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); font-size: 0.94rem; }',
      '.dsm-seg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; padding: 4px; background: var(--dsm-surface-2); border-radius: 14px; border: 1px solid var(--dsm-border); }',
      '.dsm-seg-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }',
      '.dsm-seg button { min-height: 44px; border: 0; border-radius: 10px; background: transparent; color: var(--dsm-muted); font-weight: 700; cursor: pointer; font-size: 0.85rem; }',
      '.dsm-seg-3 button { white-space: normal; line-height: 1.22; font-size: 0.8rem; padding: 6px 6px; }',
      '.dsm-seg button.is-active { background: var(--dsm-emerald); color: #ffffff; }',
      '.dsm-iqamah-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin: 8px 0 10px; }',
      /* Senior mode safe adjustments */
      'html.senior-mode .dsm-tile { min-height: 136px; padding: 16px 10px; }',
      'html.senior-mode .dsm-tile-title, html.senior-mode .dsm-tile-sub { white-space: normal; overflow-wrap: break-word; }',
      'html.senior-mode .dsm-dua-bar { grid-template-columns: repeat(2, minmax(0, 1fr)); }',
      'html.senior-mode .dsm-dua-bar #dsm-dua-play { grid-column: 1 / -1; order: -1; }',
      'html.senior-mode .dsm-dua-bar .dsm-btn { min-height: 52px; }',
      'html.senior-mode .dsm-plate-grid { grid-template-columns: 1fr; }',
      /* Desktop Split Studios (Timings, In-Flight Command Deck, Qibla, Masaail Plates) */
      '.dsm-timings-wrap { display: flex; flex-direction: column; }',
      '.dsm-timings-deck { display: contents; }',
      '.dsm-timings-hero-col { order: 1; min-width: 0; }',
      '.dsm-timings-tabs { order: 2; }',
      '.dsm-timings-today-col { order: 3; min-width: 0; }',
      '.dsm-timings-schedule { order: 4; min-width: 0; }',
      '.dsm-timings-footer { order: 5; }',
      '.dsm-inflight-deck, .dsm-qibla-deck { display: flex; flex-direction: column; gap: 0; }',
      '.dsm-if-map-col, .dsm-if-side-col, .dsm-qibla-dial-col, .dsm-qibla-info-col { min-width: 0; }',
      '.dsm-timings-today-col.is-tab-hidden { display: none; }',
      '.dsm-qibla-sim-desktop { display: none; }',
      '@media (min-width: 960px) {',
      '  .dsm-timings-wrap { display: block; }',
      '  .dsm-timings-deck { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 18px; align-items: start; margin-bottom: 14px; }',
      '  .dsm-timings-hero-col { position: sticky; top: calc(var(--topbar-h, 56px) + env(safe-area-inset-top, 0px) + 18px); order: 0; max-height: calc(100vh - var(--topbar-h, 56px) - env(safe-area-inset-top, 0px) - 32px); max-height: calc(100dvh - var(--topbar-h, 56px) - env(safe-area-inset-top, 0px) - 32px); overflow-y: auto; overscroll-behavior: contain; }',
      '  .dsm-timings-hero-col .dsm-solar-hero { margin-bottom: 0; }',
      '  .dsm-timings-today-col { order: 0; }',
      '  .dsm-timings-today-col.is-tab-hidden { display: block; }',
      '  .dsm-timings-tabs, .dsm-timings-schedule, .dsm-timings-footer { order: 0; }',
      '  .dsm-inflight-deck { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(320px, 1fr); gap: 18px; align-items: start; }',
      '  .dsm-if-map-col { position: sticky; top: calc(var(--topbar-h, 56px) + env(safe-area-inset-top, 0px) + 18px); max-height: calc(100vh - var(--topbar-h, 56px) - env(safe-area-inset-top, 0px) - 32px); max-height: calc(100dvh - var(--topbar-h, 56px) - env(safe-area-inset-top, 0px) - 32px); overflow-y: auto; overscroll-behavior: contain; }',
      '  .dsm-fmap-host { max-height: 460px; }',
      '  .dsm-qibla-deck { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 18px; align-items: start; }',
      '  .dsm-qibla-dial-col { position: sticky; top: calc(var(--topbar-h, 56px) + env(safe-area-inset-top, 0px) + 18px); max-height: calc(100vh - var(--topbar-h, 56px) - env(safe-area-inset-top, 0px) - 32px); max-height: calc(100dvh - var(--topbar-h, 56px) - env(safe-area-inset-top, 0px) - 32px); overflow-y: auto; overscroll-behavior: contain; }',
      '  .dsm-qibla-dial-col .dsm-qibla-stage { margin-bottom: 0; }',
      '  .dsm-qibla-svg { width: 344px; height: 344px; }',
      '  .dsm-qibla-sim-desktop { display: block; }',
      '}',
      '@media (min-width: 1024px) {',
      '  .dsm-plate-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }',
      '  html.senior-mode .dsm-plate-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }',
      '}'
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'ae-dsm-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  // =========================================================================
  // 3. INLINE SVG ICONS (100% OFFLINE, CRISP AT ALL DPI)
  // =========================================================================

  var ICONS = {
    sun: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    mosque: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c-1.1.9-1.1 2.1 0 3 1.1-.9 1.1-2.1 0-3Z"/><path d="M6.5 13.5C6.5 9.8 9.2 7.5 12 6.5c2.8 1 5.5 3.3 5.5 7"/><path d="M3 20v-7.5l1-1.5 1 1.5V20"/><path d="M19 20v-7.5l1-1.5 1 1.5V20"/><path d="M5 13.5h14V20H5z"/><path d="M10 20v-3.2a2 2 0 0 1 4 0V20"/><path d="M2 20h20"/></svg>',
    travel: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2Z"/></svg>',
    social: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    shield: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>',
    spark: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z"/></svg>',
    clock: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    compass: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    calendar: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    qaza: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M12 7v5l3 2"/></svg>',
    book: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>',
    drop: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
    scale: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M5 7h14M6 7l-3 7h6l-3-7ZM18 7l-3 7h6l-3-7Z"/></svg>',
    crescent: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    layers: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    bellOn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    bellOff: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M18.63 13A17.89 17.89 0 0 1 18 8"/><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/><path d="M18 8a6 6 0 0 0-9.33-5"/><line x1="2" y1="2" x2="22" y2="22"/></svg>',
    pin: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    search: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    gear: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
    bookmark: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    bookmarkFill: '<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.9"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    copy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
    play: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    stop: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>',
    volume: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>'
  };

  function aeIcon(aeKey, fallbackKey) {
    if (AE && AE.icons && AE.icons[aeKey]) return AE.icons[aeKey];
    return ICONS[fallbackKey] || ICONS[aeKey] || '';
  }

  // =========================================================================
  // 4. PRODUCT 4: MASNOON DUAS DATA & VIEWS ('duas', 'duas-cat')
  // =========================================================================

  var DUA_CATEGORIES = [
    { id: 'daily', en: 'Daily Routines', ur: 'روزمرہ کی دعائیں', subEn: 'Waking, Eating, Sleep', subUr: 'جاگنا، کھانا، سونا', icon: 'sun', aeKey: 'daily', topics: ['masnoon-daily-duas', 'morning-evening-masnoon-duas'] },
    { id: 'worship', en: 'Worship & Masjid', ur: 'عبادت اور مسجد', subEn: 'Wudu, Adhan, Prayer', subUr: 'وضو، اذان، نماز، حج', icon: 'mosque', aeKey: 'worship', topics: ['wudu-adhan-and-masjid-duas', 'complete-salah-namaz-duas', 'hajj-guide', 'umrah-guide', 'salat-ul-hajat-and-isme-azam'] },
    { id: 'travel', en: 'Travel & Safar', ur: 'سفر اور سواری', subEn: 'Journey, Flight & Return', subUr: 'سفر، پرواز اور واپسی', icon: 'travel', aeKey: 'travel', topics: ['masnoon-daily-duas', 'umrah-guide'] },
    { id: 'social', en: 'Social & Home', ur: 'سماجی و مواقع', subEn: 'Sick, Nikah, Greetings', subUr: 'عیادت، نکاح، ملاقات', icon: 'social', aeKey: 'social', topics: ['namaz-e-janazah-and-funeral'] },
    { id: 'protection', en: 'Protection', ur: 'حفاظت و پریشانی', subEn: 'Anxiety, Rain, Relief', subUr: 'پریشانی، بارش، حفاظت', icon: 'shield', aeKey: 'protection', topics: ['hisn-and-protection-duas', 'morning-evening-masnoon-duas'] },
    { id: 'misc', en: 'Extra Duas', ur: 'اضافی دعائیں', subEn: 'Rabbana, Kalimas, Hajat', subUr: 'ربنا، کلمات، حاجات', icon: 'spark', aeKey: 'misc', topics: ['forty-rabbana-duas', 'six-kalimas-and-iman', 'salat-ul-hajat-and-isme-azam'] }
  ];

  var ALL_DUA_TOPIC_MAP = [
    { slug: 'masnoon-daily-duas', cat: 'daily' },
    { slug: 'morning-evening-masnoon-duas', cat: 'protection' },
    { slug: 'wudu-adhan-and-masjid-duas', cat: 'worship' },
    { slug: 'complete-salah-namaz-duas', cat: 'worship' },
    { slug: 'hajj-guide', cat: 'worship' },
    { slug: 'umrah-guide', cat: 'worship' },
    { slug: 'namaz-e-janazah-and-funeral', cat: 'social' },
    { slug: 'hisn-and-protection-duas', cat: 'protection' },
    { slug: 'forty-rabbana-duas', cat: 'misc' },
    { slug: 'six-kalimas-and-iman', cat: 'misc' },
    { slug: 'salat-ul-hajat-and-isme-azam', cat: 'misc' }
  ];

  function getDuaCatLabel(catId) {
    if (catId === 'saved') return tr('Saved', 'محفوظ');
    for (var i = 0; i < DUA_CATEGORIES.length; i++) {
      if (DUA_CATEGORIES[i].id === catId) return tr(DUA_CATEGORIES[i].en, DUA_CATEGORIES[i].ur);
    }
    return catId;
  }

  function localizeSource(src) {
    var s = cleanDash(src || '');
    if (!isUr()) return s;
    return s
      .replace(/Taleem-ul-Islam\s*·\s*Part\s*(\d+)\s*\(p\.\s*(\d+)\)/gi, 'تعلیم الاسلام · حصہ $1 (صفحہ $2)')
      .replace(/Taleem-ul-Islam\s*·\s*Part\s*(\d+)/gi, 'تعلیم الاسلام · حصہ $1')
      .replace(/Verified Sunnah Source/gi, 'مستند مسنون حوالہ')
      .replace(/Verified Sunnah/gi, 'مستند سنت')
      .replace(/Qur'an/gi, 'قرآن کریم')
      .replace(/Sahih al-Bukhari/gi, 'صحیح بخاری')
      .replace(/Sahih Muslim/gi, 'صحیح مسلم')
      .replace(/Sunan Abi Dawud/gi, 'سنن ابی داؤد')
      .replace(/Jami' at-Tirmidhi/gi, 'جامع ترمذی')
      .replace(/Sunan Ibn Majah/gi, 'سنن ابن ماجہ')
      .replace(/Sunan an-Nasa'i/gi, 'سنن نسائی')
      .replace(/Musnad Ahmad/gi, 'مسند احمد')
      .replace(/Hisn al-Muslim/gi, 'حصن المسلم')
      .replace(/Bundled Audio/gi, 'آڈیو دستیاب')
      .replace(/Morning & Evening/gi, 'صبح و شام');
  }

  var DUA_NEED_CHIPS = [
    { key: 'peace', fid: 'dua_need_peace', en: 'Peace', ur: 'سکون', terms: ['peace', 'anxiety', 'calm', 'distress', 'worry', 'grief', 'karimah', 'sakina', 'istighfar', 'hidayat'] },
    { key: 'travel', fid: 'dua_need_travel', en: 'Travel', ur: 'سفر', terms: ['travel', 'safar', 'vehicle', 'journey', 'returning', 'riding', 'town', 'flight', 'turbulence', 'hotel', 'qasr'] },
    { key: 'sleep', fid: 'dua_need_sleep', en: 'Sleep', ur: 'نیند', terms: ['sleep', 'waking', 'wake', 'night', 'bed', 'morning'] },
    { key: 'healing', fid: 'dua_need_healing', en: 'Healing', ur: 'شفا', terms: ['sick', 'heal', 'shifa', 'pain', 'ill', 'health', 'ruqyah', 'cure'] },
    { key: 'protection', fid: 'dua_need_protection', en: 'Protection', ur: 'حفاظت', terms: ['protect', 'shield', 'refuge', 'evil', 'harm', 'rain', 'hardship', 'karimah', 'hasbiy', 'wind'] }
  ];

  // Curated verified Duas with strict Hanafi dual-Madd (U+0653 Muttasil/Lazim, U+06E4 Munfasil, U+0670 Khari Zabar)
  var CURATED_DUAS = [
    // PROTECTION & DISTRESS (Ayat-e-Karimah exact Hanafi dual-Madd)
    {
      id: 'cur_ayat_karimah',
      cat: 'protection',
      tags: 'peace anxiety distress hardship protection relief yunus karimah',
      titleEn: 'Ayat-e-Karimah (Relief from Distress & Hardship)',
      titleUr: 'آیتِ کریمہ (پریشانی اور مصیبت سے نجات)',
      ar: 'لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ سُبْحَانَكَ إِنِّيْ كُنْتُ مِنَ الظَّالِمِيْنَ',
      tr: "La ilaha illa Anta Subhanaka inni kuntu minaz-zalimin.",
      en: 'There is no deity worthy of worship except You; glory be to You! Indeed, I have been of the wrongdoers.',
      ur: 'تیرے سوا کوئی معبود نہیں، تو پاک ہے، بے شک میں ہی قصورواروں میں سے ہوں۔',
      source: "Qur'an 21:87 · Jami' at-Tirmidhi 3505 (Sahih)",
      repeat: 3
    },
    {
      id: 'cur_distress_anxiety',
      cat: 'protection',
      tags: 'peace anxiety worry grief debt hardship calm distress',
      titleEn: 'Prophetic Dua Against Anxiety, Grief & Debt',
      titleUr: 'غم، پریشانی اور قرض سے پناہ کی مسنون دعا',
      ar: 'اَللّٰهُمَّ إِنِّيْۤ أَعُوْذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَأَعُوْذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ، وَأَعُوْذُ بِكَ مِنَ الْجُبْنِ وَالْبُخْلِ، وَأَعُوْذُ بِكَ مِنْ غَلَبَةِ الدَّيْنِ وَقَهْرِ الرِّجَالِ',
      tr: "Allahumma inni a'udhu bika minal-hammi wal-hazan, wa a'udhu bika minal-'ajzi wal-kasal, wa a'udhu bika minal-jubni wal-bukhl, wa a'udhu bika min ghalabatid-dayni wa qahrir-rijal.",
      en: 'O Allah, I seek refuge in You from worry and grief, from incapacity and laziness, from cowardice and miserliness, and from being overwhelmed by debt and overpowered by people.',
      ur: 'اے اللہ! میں غم اور فکر، عاجزی اور سستی، بزدلی اور بخل، اور قرض کے بوجھ و لوگوں کے غلبے سے تیری پناہ مانگتا ہوں۔',
      source: 'Sahih al-Bukhari 6369 · Sunan Abi Dawud 1555',
      repeat: 3
    },
    {
      id: 'cur_sayyid_istighfar',
      cat: 'protection',
      tags: 'peace forgiveness istighfar protection morning evening paradise',
      titleEn: 'Sayyid-ul-Istighfar (Chief Prayer of Forgiveness)',
      titleUr: 'سیدُ الاستغفار (مغفرت کی سب سے افضل دعا)',
      ar: 'اَللّٰهُمَّ أَنْتَ رَبِّيْ لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ خَلَقْتَنِيْ وَأَنَا عَبْدُكَ وَأَنَا عَلٰى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوْذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوْٓءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوْٓءُ بِذَنْبِيْ فَاغْفِرْ لِيْ فَإِنَّهٗ لَا يَغْفِرُ الذُّنُوْبَ إِلَّاۤ أَنْتَ',
      tr: "Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana 'abduka wa ana 'ala 'ahdika wa wa'dika mastata't. A'udhu bika min sharri ma sana't, abu'u laka bi-ni'matika 'alayya wa abu'u bi-dhanbi faghfir li fa-innahu la yaghfirudh-dhunuba illa Anta.",
      en: 'O Allah, You are my Lord; there is no deity except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil I have done. I acknowledge Your favour upon me and I confess my sin, so forgive me, for none forgives sins except You.',
      ur: 'اے اللہ! تو میرا رب ہے، تیرے سوا کوئی معبود نہیں، تو نے مجھے پیدا کیا اور میں تیرا بندہ ہوں، میں اپنی طاقت کے مطابق تیرے عہد اور وعدے پر قائم ہوں۔ اپنے کیے کے شر سے تیری پناہ مانگتا ہوں، تجھ پر تیری نعمتوں اور اپنے گناہوں کا اقرار کرتا ہوں، پس مجھے بخش دے کہ تیرے سوا کوئی گناہ معاف نہیں کرتا۔',
      source: 'Sahih al-Bukhari 6306 (Morning & Evening)',
      repeat: 1
    },
    {
      id: 'cur_bismillah_shield',
      cat: 'protection',
      tags: 'protection shield harm morning evening safety',
      titleEn: 'Shield From All Sudden Harm (Morning & Evening)',
      titleUr: 'ہر ناگہانی آفت و نقصان سے حفاظت کی دعا',
      ar: 'بِسْمِ اللّٰهِ الَّذِيْ لَا يَضُرُّ مَعَ اسْمِهٖ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَآءِ وَهُوَ السَّمِيْعُ الْعَلِيْمُ',
      tr: "Bismillahilladhi la yadurru ma'asmihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul-'Alim.",
      en: 'In the Name of Allah, with Whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing.',
      ur: 'اللہ کے نام سے جس کے نام کے ساتھ زمین و آسمان کی کوئی چیز نقصان نہیں پہنچا سکتی اور وہ سب کچھ سننے والا، جاننے والا ہے۔',
      source: "Sunan Abi Dawud 5088 · Jami' at-Tirmidhi 3388",
      repeat: 3
    },
    {
      id: 'cur_rain',
      cat: 'protection',
      tags: 'rain weather protection mercy blessing',
      titleEn: 'When It Rains (Beneficial Downpour)',
      titleUr: 'بارش کے وقت کی مسنون دعا',
      ar: 'اَللّٰهُمَّ صَيِّبًا نَّافِعًا',
      tr: "Allahumma sayyiban nafi'a.",
      en: 'O Allah, make it a beneficial and nourishing rain.',
      ur: 'اے اللہ! اسے نفع بخش بارش بنا دے۔',
      source: 'Sahih al-Bukhari 1032',
      repeat: 1
    },
    {
      id: 'cur_thunder',
      cat: 'protection',
      tags: 'thunder storm protection weather fear',
      titleEn: 'Upon Hearing Thunder',
      titleUr: 'بادل کی گرج سننے کی دعا',
      ar: 'سُبْحَانَ الَّذِيْ يُسَبِّحُ الرَّعْدُ بِحَمْدِهٖ وَالْمَلَآئِكَةُ مِنْ خِيْفَتِهٖ',
      tr: "Subhanalladhi yusabbihur-ra'du bi-hamdihi wal-mala'ikatu min khifatih.",
      en: 'Glory be to Him Whom thunder glorifies with His praise, and the angels out of awe of Him.',
      ur: 'پاک ہے وہ ذات جس کی حمد کے ساتھ بادل کی گرج اور فرشتے اس کے خوف سے تسبیح بیان کرتے ہیں۔',
      source: 'Al-Muwatta 1802 · Al-Adab al-Mufrad 723',
      repeat: 1
    },
    {
      id: 'cur_anger',
      cat: 'protection',
      tags: 'anger calm peace protection shaytan',
      titleEn: 'When Overcoming Anger',
      titleUr: 'غصہ آنے پر پڑھنے کی دعا',
      ar: 'أَعُوْذُ بِاللّٰهِ مِنَ الشَّيْطَانِ الرَّجِيْمِ',
      tr: "A'udhu billahi minash-Shaytanir-rajim.",
      en: 'I seek refuge in Allah from the accursed Shaytan.',
      ur: 'میں اللہ کی پناہ مانگتا ہوں شیطانِ مردود سے۔',
      source: 'Sahih al-Bukhari 3282 · Sahih Muslim 2610',
      repeat: 3
    },
    {
      id: 'cur_dua_hidayat',
      cat: 'protection',
      tags: 'peace guidance hidayat piety purity protection audio',
      titleEn: 'Dua-e-Hidayat (Guidance, Piety & Contentment)',
      titleUr: 'دعائے ہدایت، تقویٰ، پاکدامنی اور استغناء',
      ar: 'اَللّٰهُمَّ إِنِّيْۤ أَسْأَلُكَ الْهُدٰى وَالتُّقٰى وَالْعَفَافَ وَالْغِنٰى',
      tr: "Allahumma inni as'alukal-huda wat-tuqa wal-'afafa wal-ghina.",
      en: 'O Allah, I ask You for guidance, piety, chastity, and self-sufficiency.',
      ur: 'اے اللہ! میں تجھ سے ہدایت، تقویٰ، پاکدامنی اور بے نیازی (قناعت) مانگتا ہوں۔',
      source: 'Sahih Muslim 2721',
      repeat: 3,
      audio: 'audio/audio_duwa_guidance.mp3'
    },

    // DAILY ROUTINES
    {
      id: 'cur_waking',
      cat: 'daily',
      tags: 'waking wake sleep morning routine daily',
      titleEn: 'Upon Waking Up',
      titleUr: 'نیند سے بیدار ہونے کی دعا',
      ar: 'اَلْحَمْدُ لِلّٰهِ الَّذِيْۤ أَحْيَانَا بَعْدَ مَاۤ أَمَاتَنَا وَإِلَيْهِ النُّشُوْرُ',
      tr: "Alhamdulillahilladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
      en: 'All praise is due to Allah Who gave us life after causing us to sleep, and unto Him is the resurrection.',
      ur: 'تمام تعریفیں اللہ کے لیے ہیں جس نے ہمیں نیند (موت) کے بعد زندگی عطا فرمائی اور اسی کی طرف لوٹ کر جانا ہے۔',
      source: 'Sahih al-Bukhari 6312',
      repeat: 1
    },
    {
      id: 'cur_sleep',
      cat: 'daily',
      tags: 'sleep bed night peace routine daily',
      titleEn: 'Before Going to Sleep',
      titleUr: 'سوتے وقت کی مسنون دعا',
      ar: 'اَللّٰهُمَّ بِاسْمِكَ أَمُوْتُ وَأَحْيَا',
      tr: 'Allahumma bismika amutu wa ahya.',
      en: 'O Allah, in Your Name I die (sleep) and I live (wake).',
      ur: 'اے اللہ! تیرے نام کے ساتھ میں سوتا (مرتا) ہوں اور جاگتا (زندہ ہوتا) ہوں۔',
      source: 'Sahih al-Bukhari 6324',
      repeat: 1
    },
    {
      id: 'cur_eat_before',
      cat: 'daily',
      tags: 'eating food meal bismillah daily routine',
      titleEn: 'Before Eating a Meal',
      titleUr: 'کھانا کھانے سے پہلے کی دعا',
      ar: 'بِسْمِ اللّٰهِ وَعَلٰى بَرَكَةِ اللّٰهِ',
      tr: "Bismillahi wa 'ala barakatillah.",
      en: 'In the Name of Allah and with the blessing of Allah. (If forgotten: Bismillahi fi awwalihi wa aakhirih.)',
      ur: 'اللہ کے نام سے اور اللہ کی برکت پر۔ (اگر شروع میں بھول جائیں تو: بِسْمِ اللّٰهِ فِيْۤ أَوَّلِهٖ وَاٰخِرِهٖ)',
      source: "Sunan Abi Dawud 3767 · Jami' at-Tirmidhi 1858",
      repeat: 1
    },
    {
      id: 'cur_eat_after',
      cat: 'daily',
      tags: 'eating food meal after daily routine gratitude',
      titleEn: 'After Finishing a Meal',
      titleUr: 'کھانا کھانے کے بعد کی دعا',
      ar: 'اَلْحَمْدُ لِلّٰهِ الَّذِيْۤ أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مِنَ الْمُسْلِمِيْنَ',
      tr: "Alhamdulillahilladhi at'amana wa saqana wa ja'alana minal-Muslimin.",
      en: 'All praise is due to Allah Who fed us, gave us drink, and made us among the Muslims.',
      ur: 'تمام تعریفیں اللہ کے لیے ہیں جس نے ہمیں کھلایا، پلایا اور ہمیں مسلمانوں میں سے بنایا۔',
      source: "Jami' at-Tirmidhi 3458 · Sunan Abi Dawud 4023",
      repeat: 1
    },
    {
      id: 'cur_leave_home',
      cat: 'daily',
      tags: 'home leaving protection travel daily trust',
      titleEn: 'Leaving the Home (Guaranteed Protection)',
      titleUr: 'گھر سے نکلتے وقت کی دعا',
      ar: 'بِسْمِ اللّٰهِ تَوَكَّلْتُ عَلَى اللّٰهِ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ',
      tr: "Bismillahi tawakkaltu 'alAllahi, la hawla wa la quwwata illa billah.",
      en: 'In the Name of Allah, I place my trust in Allah; there is no power and no strength except through Allah.',
      ur: 'اللہ کے نام سے، میں نے اللہ پر بھروسہ کیا، اور گناہوں سے بچنے و نیکی کرنے کی قوت صرف اللہ ہی کی طرف سے ہے۔',
      source: "Sunan Abi Dawud 5095 · Jami' at-Tirmidhi 3426",
      repeat: 1
    },
    {
      id: 'cur_enter_home',
      cat: 'daily',
      tags: 'home entering peace daily routine',
      titleEn: 'Entering the Home',
      titleUr: 'گھر میں داخل ہوتے وقت کی دعا',
      ar: 'اَللّٰهُمَّ إِنِّيْۤ أَسْأَلُكَ خَيْرَ الْمَوْلِجِ وَخَيْرَ الْمَخْرَجِ، بِسْمِ اللّٰهِ وَلَجْنَا، وَبِسْمِ اللّٰهِ خَرَجْنَا، وَعَلَى اللّٰهِ رَبِّنَا تَوَكَّلْنَا',
      tr: "Allahumma inni as'aluka khayral-mawliji wa khayral-makhraji, bismillahi walajna wa bismillahi kharajna wa 'alAllahi Rabbina tawakkalna.",
      en: 'O Allah, I ask You for the goodness of entering and the goodness of leaving. In the Name of Allah we enter, in the Name of Allah we leave, and upon Allah our Lord we rely.',
      ur: 'اے اللہ! میں تجھ سے اندر آنے اور باہر جانے کی بھلائی مانگتا ہوں۔ اللہ کے نام سے ہم داخل ہوئے، اللہ کے نام سے نکلے، اور ہم نے اپنے رب اللہ پر بھروسہ کیا۔',
      source: 'Sunan Abi Dawud 5096 · Sahih Muslim 2018',
      repeat: 1
    },
    {
      id: 'cur_new_garment',
      cat: 'daily',
      tags: 'clothes garment dress daily routine gratitude',
      titleEn: 'Wearing a New Garment',
      titleUr: 'نیا کپڑا پہننے کی دعا',
      ar: 'اَللّٰهُمَّ لَكَ الْحَمْدُ أَنْتَ كَسَوْتَنِيْهِ، أَسْأَلُكَ مِنْ خَيْرِهٖ وَخَيْرِ مَا صُنِعَ لَهٗ، وَأَعُوْذُ بِكَ مِنْ شَرِّهٖ وَشَرِّ مَا صُنِعَ لَهٗ',
      tr: "Allahumma lakal-hamdu Anta kasawtanihi, as'aluka min khayrihi wa khayri ma suni'a lahu, wa a'udhu bika min sharrihi wa sharri ma suni'a lah.",
      en: 'O Allah, all praise is for You; You have clothed me with it. I ask You for its good and the good for which it was made, and I seek refuge in You from its evil and the evil for which it was made.',
      ur: 'اے اللہ! تمام تعریفیں تیرے ہی لیے ہیں، تو نے ہی مجھے یہ لباس پہنایا؛ میں تجھ سے اس کی بھلائی اور جس مقصد کے لیے یہ بنا ہے اس کی بھلائی مانگتا ہوں، اور اس کے شر سے تیری پناہ مانگتا ہوں۔',
      source: "Sunan Abi Dawud 4020 · Jami' at-Tirmidhi 1767",
      repeat: 1
    },
    {
      id: 'cur_mirror',
      cat: 'daily',
      tags: 'mirror face character akhlaq daily routine',
      titleEn: 'Looking in the Mirror',
      titleUr: 'آئینہ دیکھتے وقت کی دعا',
      ar: 'اَللّٰهُمَّ أَنْتَ حَسَّنْتَ خَلْقِيْ فَحَسِّنْ خُلُقِيْ',
      tr: 'Allahumma Anta hassanta khalqi fa-hassin khuluqi.',
      en: 'O Allah, just as You have made my outward form beautiful, make my character beautiful as well.',
      ur: 'اے اللہ! جس طرح تو نے میری صورت اچھی بنائی ہے، اسی طرح میرے اخلاق بھی اچھے فرما دے۔',
      source: 'Musnad Ahmad 24392 · Sahih Ibn Hibban 959',
      repeat: 1
    },
    {
      id: 'cur_iftar',
      cat: 'daily',
      tags: 'fasting iftar ramadan meal daily routine',
      titleEn: 'Breaking the Fast (Iftar)',
      titleUr: 'افطار کے وقت کی مسنون دعا',
      ar: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوْقُ وَثَبَتَ الْأَجْرُ إِنْ شَآءَ اللّٰهُ',
      tr: "Dhahabaz-zama'u wabtallatil-'uruqu wa thabatal-ajru in sha'Allah.",
      en: 'Thirst has gone, the veins are moistened, and the reward is assured, if Allah wills.',
      ur: 'پیاس بجھ گئی، رگیں تر ہو گئیں اور ان شاء اللہ اجر ثابت ہو گیا۔',
      source: 'Sunan Abi Dawud 2357',
      repeat: 1
    },

    // WORSHIP & MASJID
    {
      id: 'cur_enter_masjid',
      cat: 'worship',
      tags: 'masjid mosque entering worship prayer mercy',
      titleEn: 'Entering the Masjid',
      titleUr: 'مسجد میں داخل ہونے کی دعا',
      ar: 'بِسْمِ اللّٰهِ وَالصَّلَاةُ وَالسَّلَامُ عَلٰى رَسُوْلِ اللّٰهِ، اَللّٰهُمَّ افْتَحْ لِيْۤ أَبْوَابَ رَحْمَتِكَ',
      tr: "Bismillahi was-salatu was-salamu 'ala Rasulillah, Allahummaftah li abwaba rahmatik.",
      en: 'In the Name of Allah, and blessings and peace be upon the Messenger of Allah. O Allah, open for me the gates of Your mercy.',
      ur: 'اللہ کے نام سے اور رسول اللہ ﷺ پر درود و سلام ہو، اے اللہ! میرے لیے اپنی رحمت کے دروازے کھول دے۔',
      source: 'Sahih Muslim 713',
      repeat: 1
    },
    {
      id: 'cur_leave_masjid',
      cat: 'worship',
      tags: 'masjid mosque leaving worship prayer bounty',
      titleEn: 'Leaving the Masjid',
      titleUr: 'مسجد سے نکلنے کی دعا',
      ar: 'بِسْمِ اللّٰهِ وَالصَّلَاةُ وَالسَّلَامُ عَلٰى رَسُوْلِ اللّٰهِ، اَللّٰهُمَّ إِنِّيْۤ أَسْأَلُكَ مِنْ فَضْلِكَ',
      tr: "Bismillahi was-salatu was-salamu 'ala Rasulillah, Allahumma inni as'aluka min fadlik.",
      en: 'In the Name of Allah, and blessings and peace be upon the Messenger of Allah. O Allah, I ask You of Your bounty.',
      ur: 'اللہ کے نام سے اور رسول اللہ ﷺ پر درود و سلام ہو، اے اللہ! میں تجھ سے تیرا فضل مانگتا ہوں۔',
      source: 'Sahih Muslim 713',
      repeat: 1
    },
    {
      id: 'cur_talbiyah',
      cat: 'worship',
      tags: 'hajj umrah talbiyah ihram worship makkah',
      titleEn: 'Talbiyah (Hajj & Umrah Sacred Call)',
      titleUr: 'تلبیہ (حج و عمرہ)',
      ar: 'لَبَّيْكَ اللّٰهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيْكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيْكَ لَكَ',
      tr: "LabbaykAllahumma labbayk, labbayka la sharika laka labbayk, innal-hamda wan-ni'mata laka wal-mulk, la sharika lak.",
      en: 'Here I am at Your service, O Allah, here I am! Here I am, You have no partner, here I am! Truly all praise, grace, and sovereignty belong to You; You have no partner.',
      ur: 'حاضر ہوں اے اللہ، میں حاضر ہوں! حاضر ہوں تیرا کوئی شریک نہیں، میں حاضر ہوں! بے شک تمام تعریفیں، تمام نعمتیں اور بادشاہت تیرے ہی لیے ہیں، تیرا کوئی شریک نہیں۔',
      source: 'Sahih al-Bukhari 1549 · Sahih Muslim 1184',
      repeat: 3
    },

    // TRAVEL & SAFAR (18+ Comprehensive Authentic Travel Duas!)
    {
      id: 'cur_travel_safar',
      cat: 'travel',
      tags: 'travel safar journey vehicle riding flight car plane boarding',
      titleEn: 'Boarding a Vehicle or Plane (Complete Safar Dua)',
      titleUr: 'سفر اور سواری یا جہاز پر بیٹھنے کی مسنون دعا',
      ar: 'سُبْحَانَ الَّذِيْ سَخَّرَ لَنَا هٰذَا وَمَا كُنَّا لَهٗ مُقْرِنِيْنَ، وَإِنَّاۤ إِلٰى رَبِّنَا لَمُنْقَلِبُوْنَ ۝ اَللّٰهُمَّ إِنَّا نَسْأَلُكَ فِيْ سَفَرِنَا هٰذَا الْبِرَّ وَالتَّقْوٰى، وَمِنَ الْعَمَلِ مَا تَرْضٰى، اَللّٰهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هٰذَا وَاطْوِ عَنَّا بُعْدَهٗ',
      tr: "Subhanalladhi sakhkhara lana hadha wa ma kunna lahu muqrinin, wa inna ila Rabbina lamunqalibun. Allahumma inna nas'aluka fi safarina hadhal-birra wat-taqwa wa minal-'amali ma tarda, Allahumma hawwin 'alayna safarana hadha watwi 'anna bu'dah.",
      en: 'Glory be to Him Who subjected this to us, and we could never have subdued it ourselves; and indeed to our Lord we shall return. O Allah, we ask You in this journey for righteousness, piety, and deeds that please You. O Allah, make this journey easy for us and fold up its distance for us.',
      ur: 'پاک ہے وہ ذات جس نے اس سواری کو ہمارے قابو میں کر دیا ورنہ ہم اسے قابو کرنے والے نہ تھے، اور بے شک ہم اپنے رب کی طرف لوٹنے والے ہیں۔ اے اللہ! ہم تجھ سے اس سفر میں نیکی، تقویٰ اور تیرے پسندیدہ عمل کا سوال کرتے ہیں، اے اللہ یہ سفر ہم پر آسان فرما اور اس کی مسافت سمیٹ دے۔',
      source: 'Sahih Muslim 1342 · Surah Az-Zukhruf 43:13-14',
      repeat: 1
    },
    {
      id: 'cur_travel_companion_family',
      cat: 'travel',
      tags: 'travel safar family companion protection hardship departure',
      titleEn: 'Seeking Protection for Family & Journey Ease',
      titleUr: 'سفر میں ہمراہی، اہلِ خانہ اور مشقت سے پناہ کی دعا',
      ar: 'اَللّٰهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ وَالْخَلِيْفَةُ فِي الْأَهْلِ، اَللّٰهُمَّ إِنِّيْۤ أَعُوْذُ بِكَ مِنْ وَّعْثَآءِ السَّفَرِ وَكَاٰبَةِ الْمَنْظَرِ وَسُوْٓءِ الْمُنْقَلَبِ فِي الْمَالِ وَالْأَهْلِ',
      tr: "Allahumma Antas-sahibu fis-safari wal-khalifatu fil-ahl. Allahumma inni a'udhu bika min wa'tha'is-safari wa ka'abatil-manzari wa su'il-munqalabi fil-mali wal-ahl.",
      en: 'O Allah, You are the Companion on the journey and the Guardian over the family. O Allah, I seek refuge in You from the hardships of travel, gloomy sights, and finding an evil change in wealth or family upon return.',
      ur: 'اے اللہ! تو ہی سفر میں رفیق اور گھر والوں کا نگہبان ہے۔ اے اللہ! میں سفر کی مشقت، تکلیف دہ منظر اور مال و اہلِ خانہ میں بری حالت پر لوٹنے سے تیری پناہ مانگتا ہوں۔',
      source: 'Sahih Muslim 1342',
      repeat: 1
    },
    {
      id: 'cur_travel_return',
      cat: 'travel',
      tags: 'travel returning journey home safar',
      titleEn: 'Returning Safely From a Journey',
      titleUr: 'سفر سے واپسی کی مسنون دعا',
      ar: 'اٰيِبُوْنَ تَآئِبُوْنَ عَابِدُوْنَ لِرَبِّنَا حَامِدُوْنَ',
      tr: "Ayibuna ta'ibuna 'abiduna li-Rabbina hamidun.",
      en: 'We return safely, repentant, worshipping, and praising our Lord.',
      ur: 'ہم خیر و عافیت سے لوٹنے والے، توبہ کرنے والے، عبادت کرنے والے اور اپنے رب کی حمد بیان کرنے والے ہیں۔',
      source: 'Sahih Muslim 1342',
      repeat: 3
    },
    {
      id: 'cur_travel_stop',
      cat: 'travel',
      tags: 'travel stop hotel destination protection safar accommodation',
      titleEn: 'Arriving at a Hotel, Stopover or New Lodging',
      titleUr: 'سفر میں کسی منزل، ہوٹل یا نئی جگہ اترنے کی دعا',
      ar: 'أَعُوْذُ بِكَلِمَاتِ اللّٰهِ التَّآمَّاتِ مِنْ شَرِّ مَا خَلَقَ',
      tr: "A'udhu bi-kalimatillahit-tammati min sharri ma khalaq.",
      en: 'I seek refuge in the Perfect Words of Allah from the evil of what He has created.',
      ur: 'میں اللہ کے کامل کلمات کی پناہ مانگتا ہوں ہر اس چیز کے شر سے جو اس نے پیدا کی۔',
      source: 'Sahih Muslim 2708 (Nothing harms until departing)',
      repeat: 3
    },
    {
      id: 'cur_travel_farewell',
      cat: 'travel',
      tags: 'travel farewell goodbye family protection safar departure',
      titleEn: 'Bidding Farewell to a Traveler',
      titleUr: 'مسافر کو رخصت کرتے وقت کی دعا',
      ar: 'أَسْتَوْدِعُ اللّٰهَ دِيْنَكَ وَأَمَانَتَكَ وَخَوَاتِيْمَ عَمَلِكَ',
      tr: "Astawdi'ullaha dinaka wa amanataka wa khawatima 'amalik.",
      en: 'I entrust your faith, your trusts, and the final outcomes of your deeds to Allah.',
      ur: 'میں تمہارے دین، تمہاری امانت اور تمہارے اعمال کے انجام کو اللہ کے سپرد کرتا ہوں۔',
      source: "Sunan Abi Dawud 2600 · Jami' at-Tirmidhi 3443",
      repeat: 1
    },
    {
      id: 'cur_travel_farewell_reply',
      cat: 'travel',
      tags: 'travel farewell traveler reply family safar departure',
      titleEn: "Traveler's Farewell Dua for Those Left Behind",
      titleUr: 'مسافر کی طرف سے رخصت کرنے والوں کے لیے دعا',
      ar: 'أَسْتَوْدِعُكُمُ اللّٰهَ الَّذِيْ لَا تَضِيْعُ وَدَآئِعُهٗ',
      tr: "Astawdi'ukumullahalladhi la tadi'u wada'i'uh.",
      en: 'I entrust you to Allah, Whose trusts are never lost.',
      ur: 'میں تمہیں اس اللہ کے سپرد کرتا ہوں جس کی امانتیں کبھی ضائع نہیں ہوتیں۔',
      source: 'Sunan Ibn Majah 2825 · Musnad Ahmad 9219',
      repeat: 1
    },
    {
      id: 'cur_travel_taqwa_blessing',
      cat: 'travel',
      tags: 'travel blessing piety forgiveness farewell safar',
      titleEn: 'Blessing a Departing Traveler With Taqwa & Ease',
      titleUr: 'مسافر کے لیے تقویٰ، مغفرت اور آسانی کی دعا',
      ar: 'زَوَّدَكَ اللّٰهُ التَّقْوٰى، وَغَفَرَ ذَنْبَكَ، وَيَسَّرَ لَكَ الْخَيْرَ حَيْثُ مَا كُنْتَ',
      tr: 'ZawwadakAllahut-taqwa, wa ghafara dhanbaka, wa yassara lakal-khayra haythu ma kunt.',
      en: 'May Allah provision you with piety, forgive your sins, and make goodness easy for you wherever you may be.',
      ur: 'اللہ تمہیں تقویٰ کا زادِ راہ عطا فرمائے، تمہارے گناہ معاف فرمائے اور تم جہاں بھی رہو تمہارے لیے بھلائی آسان فرما دے۔',
      source: "Jami' at-Tirmidhi 3444 (Hasan Sahih)",
      repeat: 1
    },
    {
      id: 'cur_travel_enter_city',
      cat: 'travel',
      tags: 'travel city town entering destination safar arrival',
      titleEn: 'Entering a New City, Town or Country',
      titleUr: 'کسی نئے شہر یا بستی میں داخل ہونے کی دعا',
      ar: 'اَللّٰهُمَّ رَبَّ السَّمٰوَاتِ السَّبْعِ وَمَاۤ أَظْلَلْنَ، وَرَبَّ الْأَرَضِيْنَ السَّبْعِ وَمَاۤ أَقْلَلْنَ، أَسْأَلُكَ خَيْرَ هٰذِهِ الْقَرْيَةِ وَخَيْرَ أَهْلِهَا وَخَيْرَ مَا فِيْهَا، وَأَعُوْذُ بِكَ مِنْ شَرِّهَا وَشَرِّ أَهْلِهَا وَشَرِّ مَا فِيْهَا',
      tr: "Allahumma Rabbas-samawatis-sab'i wa ma azlalna, wa Rabbal-aradinas-sab'i wa ma aqlalna, as'aluka khayra hadhihil-qaryati wa khayra ahliha wa khayra ma fiha, wa a'udhu bika min sharriha wa sharri ahliha wa sharri ma fiha.",
      en: 'O Allah, Lord of the seven heavens and all they shade, Lord of the seven earths and all they carry, I ask You for the goodness of this city, its people, and all within it, and I seek refuge in You from its evil, the evil of its people, and all within it.',
      ur: 'اے اللہ، ساتوں آسمانوں اور ساتوں زمینوں کے رب! میں تجھ سے اس شہر، اس کے رہنے والوں اور اس کی ہر چیز کی بھلائی مانگتا ہوں، اور اس کے شر، اس کے رہنے والوں کے شر اور اس کی ہر چیز کے شر سے تیری پناہ مانگتا ہوں۔',
      source: "Sunan an-Nasa'i al-Kubra 8775 · Mustadrak al-Hakim",
      repeat: 1
    },
    {
      id: 'cur_travel_ascent',
      cat: 'travel',
      tags: 'travel ascent mountain climb takeoff flight takbir safar',
      titleEn: 'Ascending High Ground, Mountains or Aircraft Takeoff',
      titleUr: 'بلندی پر چڑھتے یا جہاز کے اڑان بھرتے وقت تکبیر',
      ar: 'اَللّٰهُ أَكْبَرُ، اَللّٰهُ أَكْبَرُ، اَللّٰهُ أَكْبَرُ',
      tr: 'Allahu Akbar, Allahu Akbar, Allahu Akbar.',
      en: 'Allah is the Greatest! (Jabir RA reported: Whenever we ascended high ground we proclaimed Takbir: Allahu Akbar.)',
      ur: 'اللہ سب سے بڑا ہے۔ (جب ہم بلندی پر چڑھتے تو اللہ اکبر کہتے۔)',
      source: 'Sahih al-Bukhari 2993',
      repeat: 3
    },
    {
      id: 'cur_travel_descent',
      cat: 'travel',
      tags: 'travel descent valley landing flight tasbih safar',
      titleEn: 'Descending Into a Valley or Aircraft Landing',
      titleUr: 'نشيب میں اترتے یا جہاز کے اترتے وقت تسبیح',
      ar: 'سُبْحَانَ اللّٰهِ، سُبْحَانَ اللّٰهِ، سُبْحَانَ اللّٰهِ',
      tr: 'SubhanAllah, SubhanAllah, SubhanAllah.',
      en: 'Glory be to Allah! (Jabir RA reported: Whenever we descended we glorified Allah with Tasbih: SubhanAllah.)',
      ur: 'اللہ پاک ہے۔ (جب ہم نیچے اترتے تو سبحان اللہ کہتے۔)',
      source: 'Sahih al-Bukhari 2993',
      repeat: 3
    },
    {
      id: 'cur_travel_turbulence',
      cat: 'travel',
      tags: 'travel turbulence wind storm fear flight protection safar',
      titleEn: 'During Flight Turbulence or Strong Winds',
      titleUr: 'پرواز میں جھٹکوں (ٹربولنس) یا تیز ہوا کے وقت کی دعا',
      ar: 'اَللّٰهُمَّ إِنِّيْۤ أَسْأَلُكَ خَيْرَهَا وَخَيْرَ مَا فِيْهَا وَخَيْرَ مَاۤ أُرْسِلَتْ بِهٖ، وَأَعُوْذُ بِكَ مِنْ شَرِّهَا وَشَرِّ مَا فِيْهَا وَشَرِّ مَاۤ أُرْسِلَتْ بِهٖ',
      tr: "Allahumma inni as'aluka khayraha wa khayra ma fiha wa khayra ma ursilat bih, wa a'udhu bika min sharriha wa sharri ma fiha wa sharri ma ursilat bih.",
      en: 'O Allah, I ask You for the goodness of this wind, the good within it, and the good with which it was sent; and I seek refuge in You from its evil, the evil within it, and the evil with which it was sent.',
      ur: 'اے اللہ! میں تجھ سے اس ہوا کی بھلائی، جو اس میں ہے اس کی بھلائی اور جس مقصد کے لیے یہ بھیجی گئی ہے اس کی بھلائی مانگتا ہوں، اور اس کے شر سے تیری پناہ مانگتا ہوں۔',
      source: 'Sahih Muslim 899',
      repeat: 1
    },
    {
      id: 'cur_travel_fear',
      cat: 'travel',
      tags: 'travel fear danger emergency flight anxiety protection safar',
      titleEn: 'When Feeling Fear or Danger During Travel',
      titleUr: 'سفر میں خوف یا خطرے کے وقت پڑھنے کی دعا',
      ar: 'حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيْلُ ۝ لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ الْعَلِيِّ الْعَظِيْمِ',
      tr: "HasbunAllahu wa ni'mal-Wakil. La hawla wa la quwwata illa billahil-'Aliyyil-'Azim.",
      en: 'Allah is sufficient for us, and He is the best Disposer of affairs. There is no power nor strength except through Allah, the Most High, the Supreme.',
      ur: 'ہمارے لیے اللہ ہی کافی ہے اور وہ بہترین کارساز ہے۔ گناہوں سے بچنے اور نیکی کرنے کی قوت صرف بلند و عظیم اللہ کی مدد سے ہے۔',
      source: "Qur'an 3:173 · Sahih al-Bukhari 4563",
      repeat: 3
    },
    {
      id: 'cur_travel_sea_ship',
      cat: 'travel',
      tags: 'travel ship boat sea ferry cruise boarding safar',
      titleEn: 'Boarding a Ship, Boat or Crossing Water',
      titleUr: 'بحری جہاز یا کشتی پر سوار ہوتے وقت کی قرآنی دعا',
      ar: 'بِسْمِ اللّٰهِ مَجْرٖهَا وَمُرْسٰهَا، إِنَّ رَبِّيْ لَغَفُوْرٌ رَّحِيْمٌ',
      tr: 'Bismillahi majreha wa mursaha, inna Rabbi la-Ghafurur-Rahim.',
      en: 'In the Name of Allah is its course and its anchorage; indeed my Lord is All-Forgiving, Most Merciful.',
      ur: 'اللہ ہی کے نام سے اس کا چلنا اور اس کا ٹھہرنا ہے، بے شک میرا رب بڑا بخشنے والا، نہایت مہربان ہے۔',
      source: "Qur'an 11:41 (Dua of Prophet Nuh AS)",
      repeat: 1
    },
    {
      id: 'cur_travel_stumble',
      cat: 'travel',
      tags: 'travel vehicle fault stumble breakdown car safar',
      titleEn: 'When a Vehicle Stumbles, Delays or Faults',
      titleUr: 'سواری پھسلنے یا سفر میں رکاوٹ پیش آنے پر',
      ar: 'بِسْمِ اللّٰهِ',
      tr: 'Bismillah.',
      en: 'In the Name of Allah. (The Prophet PBUH taught: Do not curse Shaytan when your mount stumbles; say Bismillah so Shaytan shrinks away.)',
      ur: 'اللہ کے نام سے۔ (نبی کریم ﷺ نے سکھایا کہ سواری پھسلے تو شیطان کو برا کہنے کے بجائے بسم اللہ کہو۔)',
      source: 'Sunan Abi Dawud 4982 (Sahih)',
      repeat: 1
    },
    {
      id: 'cur_travel_market_airport',
      cat: 'travel',
      tags: 'travel airport terminal market shopping safar',
      titleEn: 'Entering a Busy Airport, Station or Market',
      titleUr: 'بازار، ایئرپورٹ یا بھیڑ بھاڑ والی جگہ داخل ہونے کی دعا',
      ar: 'لَاۤ إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِيْكَ لَهٗ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، يُحْيِيْ وَيُمِيْتُ، وَهُوَ حَيٌّ لَّا يَمُوْتُ، بِيَدِهِ الْخَيْرُ، وَهُوَ عَلٰى كُلِّ شَيْءٍ قَدِيْرٌ',
      tr: "La ilaha illAllahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu, yuhyi wa yumitu, wa Huwa Hayyun la yamutu, bi-yadihil-khayru, wa Huwa 'ala kulli shay'in Qadir.",
      en: 'None has the right to be worshipped except Allah alone, without partner. To Him belongs all sovereignty and praise; He gives life and causes death; He is Ever-Living and never dies. In His Hand is all goodness, and He is over all things Omnipotent.',
      ur: 'اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں، اسی کی بادشاہت اور حمد ہے، وہی زندہ کرتا اور موت دیتا ہے، وہ ہمیشہ زندہ ہے، تمام بھلائی اس کے ہاتھ میں ہے اور وہ ہر چیز پر قادر ہے۔',
      source: "Jami' at-Tirmidhi 3428 · Sunan Ibn Majah 2235",
      repeat: 1
    },
    {
      id: 'cur_travel_nightfall',
      cat: 'travel',
      tags: 'travel night evening safar journey earth protection',
      titleEn: 'When Night Falls During a Journey',
      titleUr: 'سفر کے دوران رات ہو جانے پر پڑھنے کی دعا',
      ar: 'يَاۤ أَرْضُ رَبِّيْ وَرَبُّكِ اللّٰهُ، أَعُوْذُ بِاللّٰهِ مِنْ شَرِّكِ وَشَرِّ مَا فِيْكِ، وَشَرِّ مَا خُلِقَ فِيْكِ، وَشَرِّ مَا يَدِبُّ عَلَيْكِ',
      tr: "Ya ardu Rabbi wa Rabbukillah, a'udhu billahi min sharriki wa sharri ma fiki, wa sharri ma khuliqa fiki, wa sharri ma yadibbu 'alayk.",
      en: 'O earth, my Lord and your Lord is Allah! I seek refuge in Allah from your evil, the evil within you, the evil created in you, and the evil that crawls upon you.',
      ur: 'اے زمین! میرا اور تیرا رب اللہ ہے؛ میں تیرے شر سے، جو تجھ میں ہے اس کے شر سے، جو تجھ میں پیدا کیا گیا اور جو تجھ پر چلتا ہے اس کے شر سے اللہ کی پناہ مانگتا ہوں۔',
      source: 'Sunan Abi Dawud 2603',
      repeat: 1
    },
    {
      id: 'cur_travel_qasr_ease',
      cat: 'travel',
      tags: 'travel qasr prayer salah journey safar ease',
      titleEn: 'Dua for Accepted Qasr Salah & Journey Barakah',
      titleUr: 'سفر میں نماز اور برکتِ سفر کی دعا',
      ar: 'اَللّٰهُمَّ إِنِّيْۤ أَسْأَلُكَ السَّلَامَةَ فِيْ سَفَرِيْ، وَالْبَرَكَةَ فِيْ وَقْتِيْ، وَالْقَبُوْلَ فِيْ صَلَاتِيْ وَعَمَلِيْ',
      tr: "Allahumma inni as'alukas-salamata fi safari, wal-barakata fi waqti, wal-qabula fi salati wa 'amali.",
      en: 'O Allah, I ask You for safety in my travel, blessing in my time, and acceptance of my Qasr prayers and righteous deeds.',
      ur: 'اے اللہ! میں تجھ سے اپنے سفر میں سلامتی، اپنے وقت میں برکت اور اپنی نماز و اعمال کی قبولیت کا سوال کرتا ہوں۔',
      source: 'Traveler Supplication (Accepted Dua of Musafir · Tirmidhi 1905)',
      repeat: 1
    },
    {
      id: 'cur_travel_return_home',
      cat: 'travel',
      tags: 'travel return home sin forgiven safar arrival',
      titleEn: 'Upon Reaching Home After Travel',
      titleUr: 'سفر سے گھر واپس پہنچنے کی مسنون دعا',
      ar: 'تَوْبًا تَوْبًا، لِرَبِّنَاۤ أَوْبًا، لَا يُغَادِرُ حَوْبًا',
      tr: 'Tawban tawban, li-Rabbina awban, la yughadiru hawba.',
      en: 'Returning in sincere repentance to our Lord, a repentance that leaves no sin unforgiven.',
      ur: 'ہم بار بار توبہ کرتے ہوئے اپنے رب کی طرف لوٹتے ہیں، ایسی توبہ جو کوئی گناہ باقی نہ چھوڑے۔',
      source: 'Musnad Ahmad 2147 · Sahih Ibn Hibban',
      repeat: 1
    },

    // SOCIAL & MILESTONES
    {
      id: 'cur_visit_sick',
      cat: 'social',
      tags: 'sick healing shifa visit illness health',
      titleEn: 'Visiting the Sick (for Healing)',
      titleUr: 'مریض کی عیادت اور شفا کی دعا',
      ar: 'أَسْأَلُ اللّٰهَ الْعَظِيْمَ رَبَّ الْعَرْشِ الْعَظِيْمِ أَنْ يَّشْفِيَكَ',
      tr: "As'alullahal-'Azim Rabbal-'Arshil-'Azim an yashfiyak.",
      en: 'I ask Allah the Almighty, Lord of the Mighty Throne, to heal you.',
      ur: 'میں عظمت والے اللہ، عرشِ عظیم کے رب سے سوال کرتا ہوں کہ وہ تجھے شفا عطا فرمائے۔',
      source: "Sunan Abi Dawud 3106 · Jami' at-Tirmidhi 2083",
      repeat: 7
    },
    {
      id: 'cur_healing_shifa',
      cat: 'social',
      tags: 'healing shifa sick pain cure health',
      titleEn: 'Prophetic Dua for Complete Healing (Shifa)',
      titleUr: 'کامل شفا کی مسنون دعا',
      ar: 'اَللّٰهُمَّ رَبَّ النَّاسِ، أَذْهِبِ الْبَأْسَ، وَاشْفِ أَنْتَ الشَّافِيْ، لَا شِفَآءَ إِلَّا شِفَآؤُكَ، شِفَآءً لَّا يُغَادِرُ سَقَمًا',
      tr: "Allahumma Rabban-nas, adhhibil-ba's, washfi Antash-Shafi, la shifa'a illa shifa'uka, shifa'an la yughadiru saqama.",
      en: 'O Allah, Lord of mankind, remove the affliction and grant healing, for You are the Healer. There is no healing except Your healing, a healing that leaves behind no ailment.',
      ur: 'اے اللہ، لوگوں کے رب! تکلیف دور فرما اور شفا عطا فرما، تو ہی شفا دینے والا ہے، تیری شفا کے سوا کوئی شفا نہیں، ایسی شفا جو کوئی بیماری باقی نہ چھوڑے۔',
      source: 'Sahih al-Bukhari 5675 · Sahih Muslim 2191',
      repeat: 3
    },
    {
      id: 'cur_marriage',
      cat: 'social',
      tags: 'marriage nikah wedding congratulation milestone social',
      titleEn: 'Congratulating Newlyweds (Marriage Blessing)',
      titleUr: 'نکاح اور شادی کی مبارکباد کی مسنون دعا',
      ar: 'بَارَكَ اللّٰهُ لَكَ، وَبَارَكَ عَلَيْكَ، وَجَمَعَ بَيْنَكُمَا فِيْ خَيْرٍ',
      tr: "BarakAllahu laka, wa baraka 'alayka, wa jama'a baynakuma fi khayr.",
      en: 'May Allah bless you, and shower His blessings upon you, and join you both together in goodness.',
      ur: 'اللہ تمہیں برکت دے، تم پر برکت نازل فرمائے اور تم دونوں کو خیر و بھلائی پر جمع رکھے۔',
      source: "Sunan Abi Dawud 2130 · Jami' at-Tirmidhi 1091",
      repeat: 1
    },
    {
      id: 'cur_majlis',
      cat: 'social',
      tags: 'gathering meeting social forgiveness kaffarah',
      titleEn: 'Leaving a Gathering (Kaffarat-ul-Majlis)',
      titleUr: 'مجلس کے اختتام کی دعا (کفارۂ مجلس)',
      ar: 'سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَّاۤ إِلٰهَ إِلَّاۤ أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوْبُ إِلَيْكَ',
      tr: "SubhanakAllahumma wa bihamdika, ashhadu an la ilaha illa Anta, astaghfiruka wa atubu ilayk.",
      en: 'Glory be to You, O Allah, and praise be to You. I bear witness that none has the right to be worshipped except You. I seek Your forgiveness and repent unto You.',
      ur: 'اے اللہ! تو اپنی حمد کے ساتھ پاک ہے، میں گواہی دیتا ہوں کہ تیرے سوا کوئی معبود نہیں، میں تجھ سے بخشش مانگتا ہوں اور تیری طرف توبہ کرتا ہوں۔',
      source: "Jami' at-Tirmidhi 3433 · Sunan Abi Dawud 4859",
      repeat: 1
    },
    {
      id: 'cur_sneeze',
      cat: 'social',
      tags: 'sneeze greeting social mercy yarhamukallah',
      titleEn: 'Upon Sneezing & Responding',
      titleUr: 'چھینک آنے اور اس کے جواب کی مسنون دعا',
      ar: 'اَلْحَمْدُ لِلّٰهِ ۝ يَرْحَمُكَ اللّٰهُ ۝ يَهْدِيْكُمُ اللّٰهُ وَيُصْلِحُ بَالَكُمْ',
      tr: 'Alhamdulillah. / YarhamukAllah. / Yahdikumullahu wa yuslihu balakum.',
      en: 'All praise is for Allah. (Reply: May Allah have mercy on you. Rejoinder: May Allah guide you and rectify your condition.)',
      ur: 'تمام تعریفیں اللہ کے لیے ہیں۔ (جواب: اللہ تم پر رحم فرمائے۔ پلٹ کر دعا: اللہ تمہیں ہدایت دے اور تمہارا حال درست فرمائے۔)',
      source: 'Sahih al-Bukhari 6224',
      repeat: 1
    },
    {
      id: 'cur_host_meal',
      cat: 'social',
      tags: 'host dinner guest food blessing social',
      titleEn: 'Dua for the Host Who Serves You a Meal',
      titleUr: 'میزبان اور کھانا کھلانے والے کے لیے دعا',
      ar: 'اَللّٰهُمَّ بَارِكْ لَهُمْ فِيْمَا رَزَقْتَهُمْ، وَاغْفِرْ لَهُمْ وَارْحَمْهُمْ',
      tr: 'Allahumma barik lahum fima razaqtahum, waghfir lahum warhamhum.',
      en: 'O Allah, bless them in what You have provided them, forgive them, and have mercy upon them.',
      ur: 'اے اللہ! جو رزق تو نے انہیں عطا فرمایا اس میں برکت عطا فرما، ان کی مغفرت فرما اور ان پر رحم فرما۔',
      source: 'Sahih Muslim 2042',
      repeat: 1
    },
    {
      id: 'cur_graves',
      cat: 'social',
      tags: 'graves cemetery visiting deceased social',
      titleEn: 'Visiting the Graveyard (Salam to Believers)',
      titleUr: 'قبرستان میں داخل ہونے کی مسنون دعا',
      ar: 'اَلسَّلَامُ عَلَيْكُمْ أَهْلَ الدِّيَارِ مِنَ الْمُؤْمِنِيْنَ وَالْمُسْلِمِيْنَ، وَإِنَّاۤ إِنْ شَآءَ اللّٰهُ بِكُمْ لَاحِقُوْنَ، نَسْأَلُ اللّٰهَ لَنَا وَلَكُمُ الْعَافِيَةَ',
      tr: "As-salamu 'alaykum ahlad-diyari minal-mu'minina wal-muslimin, wa inna in sha'Allahu bikum lahiqun, nas'alullaha lana wa lakumul-'afiyah.",
      en: 'Peace be upon you, O people of these abodes among the believers and Muslims. Indeed, if Allah wills, we shall join you; we ask Allah for well-being for us and for you.',
      ur: 'اے ان گھروں کے رہنے والے مؤمنو اور مسلمانو! تم پر سلامتی ہو، اور ہم بھی ان شاء اللہ تم سے آ ملنے والے ہیں؛ ہم اللہ سے اپنے اور تمہارے لیے عافیت کا سوال کرتے ہیں۔',
      source: 'Sahih Muslim 975',
      repeat: 1
    },

    // MISC. DUAS (Rabbana, Kalimas, Guidance)
    {
      id: 'cur_rabbana_hasanah',
      cat: 'misc',
      tags: 'rabbana quranic comprehensive peace dunya akhirah',
      titleEn: 'Rabbana Atina fid-Dunya Hasanah (Comprehensive Dua)',
      titleUr: 'ربنا آتنا فی الدنیا حسنہ (جامع قرآنی دعا)',
      ar: 'رَبَّنَاۤ اٰتِنَا فِي الدُّنْيَا حَسَنَةً وَّفِي الْاٰخِرَةِ حَسَنَةً وَّقِنَا عَذَابَ النَّارِ',
      tr: "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
      en: 'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
      ur: 'اے ہمارے رب! ہمیں دنیا میں بھی بھلائی عطا فرما اور آخرت میں بھی بھلائی عطا فرما، اور ہمیں دوزخ کے عذاب سے بچا۔',
      source: "Qur'an 2:201 · Most frequent Dua of the Prophet (PBUH)",
      repeat: 3
    },
    {
      id: 'cur_rabbana_heart',
      cat: 'misc',
      tags: 'rabbana guidance peace heart steadfastness',
      titleEn: 'Rabbana La Tuzigh Qulubana (Steadfastness of Heart)',
      titleUr: 'ہدایت اور دل کی استقامت کی قرآنی دعا',
      ar: 'رَبَّنَا لَا تُزِغْ قُلُوْبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَّدُنْكَ رَحْمَةً، إِنَّكَ أَنْتَ الْوَهَّابُ',
      tr: "Rabbana la tuzigh qulubana ba'da idh hadaytana wa hab lana min ladunka rahmah, innaka Antal-Wahhab.",
      en: 'Our Lord, let not our hearts deviate after You have guided us, and grant us from Yourself mercy. Indeed, You are the Bestower.',
      ur: 'اے ہمارے رب! ہمیں ہدایت دینے کے بعد ہمارے دلوں کو ٹیڑھا نہ کر، اور ہمیں اپنے پاس سے رحمت عطا فرما، بے شک تو ہی بڑا عطا فرمانے والا ہے۔',
      source: "Qur'an 3:8",
      repeat: 3
    },
    {
      id: 'cur_rabbana_family',
      cat: 'misc',
      tags: 'rabbana family spouse children peace social',
      titleEn: 'Rabbana Hab Lana (Righteous Family & Coolness of Eyes)',
      titleUr: 'اہل و عیال اور آنکھوں کی ٹھنڈک کی قرآنی دعا',
      ar: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَّاجْعَلْنَا لِلْمُتَّقِيْنَ إِمَامًا',
      tr: "Rabbana hab lana min azwajina wa dhurriyyatina qurrata a'yunin waj'alna lil-muttaqina imama.",
      en: 'Our Lord, grant us from among our spouses and offspring comfort to our eyes, and make us leaders for the righteous.',
      ur: 'اے ہمارے رب! ہمیں ہماری بیویوں اور اولاد کی طرف سے آنکھوں کی ٹھنڈک عطا فرما، اور ہمیں پرہیزگاروں کا امام بنا۔',
      source: "Qur'an 25:74",
      repeat: 3
    }
  ];

  var _allDuasCache = null;

  function classifyTaleemDua(d) {
    var txt = ((d.titleEn || '') + ' ' + (d.catId || '') + ' ' + (d.enTr || '')).toLowerCase();
    if (d.catId === 'adhan_wudu' || d.catId === 'salah') return 'worship';
    if (d.catId === 'special' || /funeral|janazah|sneeze|istirja/.test(txt)) return 'social';
    if (/travel|safar|vehicle|journey/.test(txt)) return 'travel';
    if (/refuge|protect|sharr|distress|rain|hardship/.test(txt)) return 'protection';
    if (d.catId === 'kalimahs' || d.catId === 'surahs') return 'misc';
    if (/sleep|wake|eat|meal|home|opening praise|thana/.test(txt)) return 'daily';
    return 'misc';
  }

  function buildAllDuas() {
    if (_allDuasCache) return _allDuasCache;
    var list = [];
    var seenAr = {};

    CURATED_DUAS.forEach(function (d) {
      var item = Object.assign({}, d);
      item.audio = resolveAuthenticAudioByAr(item.ar, item.audio || '', item.id);
      list.push(item);
      var k = normAudioKey(item.ar);
      if (k) seenAr[k] = true;
    });

    var td = Array.isArray(global.TALEEM_DUAS) ? global.TALEEM_DUAS : [];
    for (var i = 0; i < td.length; i++) {
      var raw = td[i];
      if (!raw || !raw.ar) continue;
      var k2 = normAudioKey(raw.ar);
      if (k2 && seenAr[k2]) continue;
      if (k2) seenAr[k2] = true;
      var cat = classifyTaleemDua(raw);
      var trText = cleanDash(raw.transliteration || '');
      if (!trText) trText = transliterateArabic(raw.ar);
      var rawRep = Number(raw.repeat);
      var item2 = {
        id: raw.id || ('td_' + i),
        cat: cat,
        tags: ((raw.titleEn || '') + ' ' + (raw.catEn || '') + ' ' + (raw.enTr || '')).toLowerCase(),
        titleEn: cleanDash(raw.titleEn || 'Masnoon Dua'),
        titleUr: cleanDash(raw.titleUr || raw.titleEn || ''),
        ar: cleanDash(raw.ar),
        tr: trText,
        en: cleanDash(raw.enTr || ''),
        ur: cleanDash(raw.urTr || ''),
        note: cleanDash(raw.note || ''),
        tafseer: cleanDash(raw.tafseer || ''),
        virtue: cleanDash(raw.virtue || ''),
        source: 'Taleem-ul-Islam · Part ' + (raw.part || 1) + (raw.bookPage ? (' (p. ' + raw.bookPage + ')') : ''),
        repeat: (rawRep && isFinite(rawRep) && rawRep > 0) ? Math.round(rawRep) : (/33/.test(raw.titleEn || '') ? 33 : 1)
      };
      item2.audio = resolveAuthenticAudioByAr(item2.ar, '', item2.id);
      list.push(item2);
    }

    _allDuasCache = list;
    return list;
  }

  function mergeTopicIntoDuas(topicData, targetCat) {
    if (!topicData || !Array.isArray(topicData.verses)) return 0;
    var list = buildAllDuas();
    var slug = String(topicData.slug || '').trim();
    var seenIds = {};
    var seenAr = {};
    list.forEach(function (d) {
      seenIds[d.id] = d;
      var k = normAudioKey(d.ar);
      if (k) seenAr[k] = d;
    });
    var added = 0;
    topicData.verses.forEach(function (v, idx) {
      if (!v || !v.arabic) return;
      var id = 'top_' + slug + '_' + (v.index || idx);
      var k = normAudioKey(v.arabic);
      var existing = seenIds[id] || (k ? seenAr[k] : null);
      if (existing) {
        if (slug) {
          if (!existing.topicSlug) existing.topicSlug = slug;
          if (!Array.isArray(existing.topicSlugs)) existing.topicSlugs = existing.topicSlug ? [existing.topicSlug] : [];
          if (existing.topicSlugs.indexOf(slug) === -1) existing.topicSlugs.push(slug);
          if (!existing.topicOrder) existing.topicOrder = {};
          if (existing.topicOrder[slug] === undefined) existing.topicOrder[slug] = idx;
          if (!existing.topicTitleEn && topicData.title) existing.topicTitleEn = cleanDash(topicData.title);
          if (!existing.topicTitleUr && (topicData.title_ur || topicData.title)) existing.topicTitleUr = cleanDash(topicData.title_ur || topicData.title);
        }
        if (!existing.note && v.note) existing.note = cleanDash(v.note);
        if (!existing.tafseer && v.tafseer) existing.tafseer = cleanDash(v.tafseer);
        if (!existing.virtue && v.virtue) existing.virtue = cleanDash(v.virtue);
        return;
      }
      var cat = targetCat;
      var tl = (v.title || '').toLowerCase();
      if (slug === 'masnoon-daily-duas') {
        if (/travel|safar|vehicle/.test(tl)) cat = 'travel';
        else if (/masjid/.test(tl)) cat = 'worship';
        else if (/sick|market|moon|gathering/.test(tl)) cat = 'social';
        else if (/rain/.test(tl)) cat = 'protection';
        else cat = 'daily';
      } else if (slug === 'morning-evening-masnoon-duas') {
        cat = /morning|evening|sleep|wake/.test(tl) ? 'daily' : 'protection';
      } else if (slug === 'salat-ul-hajat-and-isme-azam') {
        cat = /salat|hajat/.test(tl) ? 'worship' : 'misc';
      }
      var trVal = cleanDash(v.transliteration || '') || transliterateArabic(v.arabic);
      var vRep = Number(v.repeat);
      var topicOrd = {};
      if (slug) topicOrd[slug] = idx;
      var obj = {
        id: id,
        cat: cat,
        topicSlug: slug,
        topicSlugs: slug ? [slug] : [],
        topicOrder: topicOrd,
        topicTitleEn: cleanDash(topicData.title || ''),
        topicTitleUr: cleanDash(topicData.title_ur || topicData.title || ''),
        tags: ((v.title || '') + ' ' + (topicData.category || '') + ' ' + (v.translation_en || '') + ' ' + slug).toLowerCase(),
        titleEn: cleanDash(v.title || topicData.title),
        titleUr: cleanDash(v.title_ur || v.title || ''),
        ar: cleanDash(v.arabic),
        tr: trVal,
        en: cleanDash(v.translation_en || ''),
        ur: cleanDash(v.translation_ur || ''),
        note: cleanDash(v.note || ''),
        tafseer: cleanDash(v.tafseer || ''),
        virtue: cleanDash(v.virtue || ''),
        source: cleanDash(v.surah_name || topicData.title || 'Verified Sunnah Source'),
        repeat: (vRep && isFinite(vRep) && vRep > 0) ? Math.round(vRep) : 1,
        audio: v.audio_url || ''
      };
      obj.audio = resolveAuthenticAudioByAr(obj.ar, obj.audio, obj.id);
      seenIds[id] = obj;
      if (k) seenAr[k] = obj;
      list.push(obj);
      added++;
    });
    return added;
  }

  function preloadAllDuaTopics() {
    if (_duaTopicsPreloaded) return Promise.resolve(0);
    if (_duaTopicsPreloadPromise) return _duaTopicsPreloadPromise;
    _duaTopicsPreloadPromise = Promise.all([
      ensureTaleemAudioMap(),
      Promise.all(ALL_DUA_TOPIC_MAP.map(function (entry) {
        return loadTopic(entry.slug).then(function (data) {
          return { ok: Boolean(data), added: mergeTopicIntoDuas(data, entry.cat) };
        });
      }))
    ]).then(function (res) {
      var results = res[1] || [];
      var allOk = results.length === ALL_DUA_TOPIC_MAP.length && results.every(function (r) { return r && r.ok; });
      if (allOk) _duaTopicsPreloaded = true;
      else _duaTopicsPreloadPromise = null;
      // Re-resolve authentic Qari audio for all cached Duas now that TALEEM_AUDIO_MAP is guaranteed loaded
      var all = buildAllDuas();
      all.forEach(function (d) {
        var resolved = resolveAuthenticAudioByAr(d.ar, d.audio || '', d.id);
        if (resolved) d.audio = resolved;
      });
      return results.reduce(function (a, b) { return a + ((b && b.added) || 0); }, 0);
    }).catch(function () {
      _duaTopicsPreloadPromise = null;
      return 0;
    });
    return _duaTopicsPreloadPromise;
  }

  function getDuasForCat(catId) {
    var all = buildAllDuas();
    if (catId === 'saved') {
      var bm = ensureState().duas.bookmarks;
      return all.filter(function (d) { return bm.indexOf(d.id) !== -1; });
    }
    return all.filter(function (d) { return d.cat === catId; });
  }

  function smartScore(hay, q) {
    var qq = String(q || '').trim().slice(0, 200);
    if (!qq) return 1;
    var h = String(hay || '');
    if (!h) return 0;
    var eng = global.AESearchEngine;
    if (eng && typeof eng.scoreSmartOffline === 'function') {
      return eng.scoreSmartOffline(h, qq);
    }
    if (h.toLowerCase().indexOf(qq.toLowerCase()) !== -1) return 100;
    if (eng && typeof eng.matchesSmartOffline === 'function') {
      return eng.matchesSmartOffline(h, qq) ? 60 : 0;
    }
    return 0;
  }

  function smartMatch(hay, q) {
    var qq = String(q || '').trim().slice(0, 200);
    if (!qq) return true;
    var h = String(hay || '');
    if (!h) return false;
    var eng = global.AESearchEngine;
    if (eng && typeof eng.matchesSmartOffline === 'function') {
      return !!eng.matchesSmartOffline(h, qq);
    }
    return h.toLowerCase().indexOf(qq.toLowerCase()) !== -1;
  }

  function filterDuas(query, chipKey) {
    var all = buildAllDuas();
    var qRaw = String(query || '').trim().slice(0, 200);
    var chipObj = null;
    if (chipKey) {
      for (var i = 0; i < DUA_NEED_CHIPS.length; i++) {
        if (DUA_NEED_CHIPS[i].key === chipKey) { chipObj = DUA_NEED_CHIPS[i]; break; }
      }
    }
    if (!qRaw) {
      if (!chipObj) return all;
      return all.filter(function (d) {
        var hayLow = (d.titleEn + ' ' + d.titleUr + ' ' + d.tags + ' ' + d.en + ' ' + d.ur + ' ' + d.tr + ' ' + (d.ar || '') + ' ' + d.source).toLowerCase();
        for (var j = 0; j < chipObj.terms.length; j++) {
          if (hayLow.indexOf(chipObj.terms[j]) !== -1) return true;
        }
        return false;
      });
    }
    var scored = [];
    for (var k = 0; k < all.length; k++) {
      var d = all[k];
      var hay = d.titleEn + ' ' + d.titleUr + ' ' + d.tags + ' ' + d.en + ' ' + d.ur + ' ' + d.tr + ' ' + (d.ar || '') + ' ' + d.source;
      if (chipObj) {
        var hayLow2 = hay.toLowerCase();
        var okC = false;
        for (var j2 = 0; j2 < chipObj.terms.length; j2++) {
          if (hayLow2.indexOf(chipObj.terms[j2]) !== -1) { okC = true; break; }
        }
        if (!okC) continue;
      }
      var sc = smartScore(hay, qRaw);
      if (sc > 0) scored.push({ d: d, s: sc });
    }
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored.map(function (x) { return x.d; });
  }

  // --- View: 'duas' (Product 4 Hub) ---
  function renderDuasHub(arg1, arg2) {
    runCleanups();
    injectStyles();
    ensureState();
    checkDuaCountsRollover();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    var Fd = global.AEFeatures || null;
    setTopbar(Fd ? Fd.getTitle('duas', 'Masnoon Duas', 'مسنون دعائیں') : tr('Masnoon Duas', 'مسنون دعائیں'), { back: 'home', productKey: 'duas', product: 'duas', showSearch: true });

    var activeChip = '';
    var query = '';
    var savedCount = ensureState().duas.bookmarks.length;

    function computeCounts() {
      var allDuas = buildAllDuas();
      var counts = {};
      DUA_CATEGORIES.forEach(function (c) { counts[c.id] = 0; });
      allDuas.forEach(function (d) { if (counts[d.cat] !== undefined) counts[d.cat]++; });
      return counts;
    }

    var counts = computeCounts();

    var showDuasTools = dsmVis('duas_hub_tools');
    var showDuaSearch = showDuasTools && dsmVis('duas_search');
    var showNeedChips = showDuasTools && dsmVis('duas_need_chips');
    var visibleNeedChips = showNeedChips ? dsmOrder(DUA_NEED_CHIPS, 'fid') : [];
    var showKarimahSpot = showDuasTools && dsmVis('duas_karimah_spotlight');

    // Mount static shell once so #dsm-dua-q NEVER loses focus on Android WebView IME
    var shellHtml = '<div class="dsm-wrap">';
    if (showDuaSearch) {
      shellHtml += '<div class="dsm-search-box">';
      shellHtml += '<span style="color:var(--dsm-muted);display:inline-flex">' + ICONS.search + '</span>';
      shellHtml += '<input id="dsm-dua-q" data-dua-search="1" class="dsm-search-input" type="search" value="" placeholder="' + esc(tr('Need a dua? (Travel, Anxiety, Sleep...)', 'دعا تلاش کریں (سفر، پریشانی، نیند...)')) + '" aria-label="' + esc(dsmTitle('duas_search', 'Search Masnoon Duas', 'مسنون دعائیں تلاش کریں')) + '">';
      shellHtml += '<button type="button" id="dsm-dua-clear" class="dsm-clear-btn" aria-label="' + esc(tr('Clear search', 'تلاش صاف کریں')) + '" hidden>✕</button>';
      shellHtml += '</div>';
    }
    if (showNeedChips && (visibleNeedChips.length || savedCount > 0)) {
      shellHtml += '<div id="dsm-dua-chips" class="dsm-chips dsm-chips-scroll" role="group" aria-label="' + esc(dsmTitle('duas_need_chips', 'Filter by need', 'ضرورت کے مطابق')) + '"></div>';
    }
    if (showDuaSearch || (showNeedChips && visibleNeedChips.length)) {
      shellHtml += '<div id="dsm-dua-results"></div>';
    }

    // Signature 6-Tile Grid (Feature-managed order, visibility, custom titles)
    var visibleDuaCats = Fd ? Fd.applyList(DUA_CATEGORIES, function (c) { return 'duas_' + c.id; }) : DUA_CATEGORIES;
    shellHtml += '<div class="dsm-grid-6 dsm-tile-grid">';
    visibleDuaCats.forEach(function (c) {
      var fid = 'duas_' + c.id;
      var extraBadge = c.id === 'misc' && savedCount > 0 ? (counts[c.id] + ' · ★' + savedCount) : counts[c.id];
      shellHtml += '<button type="button" class="dsm-tile" data-dua-cat="' + c.id + '">';
      shellHtml += '<span class="dsm-tile-badge" data-dua-badge="' + c.id + '">' + esc(extraBadge) + '</span>';
      shellHtml += '<span class="dsm-tile-icon">' + aeIcon(c.aeKey, c.icon) + '</span>';
      shellHtml += '<span class="dsm-tile-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fd ? Fd.getTitle(fid, c.en, c.ur) : tr(c.en, c.ur)) + '</span>';
      shellHtml += '<span class="dsm-tile-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fd ? Fd.getSubtitle(fid, c.subEn, c.subUr) : tr(c.subEn, c.subUr)) + '</span>';
      shellHtml += '</button>';
    });
    shellHtml += '</div>';

    // Quick Ayat-e-Karimah spotlight banner (Unified Sacred Arabic Sanctuary Well)
    if (showKarimahSpot) {
      shellHtml += '<div class="dsm-card" style="cursor:pointer;" id="dsm-karimah-spotlight" role="button" tabindex="0">';
      shellHtml += '<div class="dsm-row-between" style="margin-bottom:8px;"><span class="dsm-source-pill">' + esc(tr("Protection & Distress · Qur'an 21:87", 'حفاظت و پریشانی · قرآن ۲۱:۸۷')) + '</span><span class="dsm-muted">' + esc(tr('Open →', 'کھولیں ←')) + '</span></div>';
      shellHtml += '<div class="ae-rec-ar-well is-centered ae-ar" dir="rtl" lang="ar" style="margin:8px 0;">لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ سُبْحَانَكَ إِنِّيْ كُنْتُ مِنَ الظَّالِمِيْنَ</div>';
      shellHtml += '<div class="dsm-muted' + (isUr() ? ' ae-ur' : '') + '" style="text-align:center;' + (isUr() ? 'font-size:1.08rem;line-height:1.95;' : '') + '">' + esc(dsmTitle('duas_karimah_spotlight', 'Ayat-e-Karimah - Relief from hardship & anxiety', 'آیتِ کریمہ - پریشانی اور مصیبت سے نجات')) + '</div>';
      shellHtml += '</div>';
    }
    shellHtml += '</div>';

    root.innerHTML = shellHtml;

    var qInput = root.querySelector('#dsm-dua-q');
    var clrBtn = root.querySelector('#dsm-dua-clear');
    var chipsBox = root.querySelector('#dsm-dua-chips');
    var resBox = root.querySelector('#dsm-dua-results');

    function updateBadges() {
      var fresh = computeCounts();
      DUA_CATEGORIES.forEach(function (c) {
        var b = root.querySelector('[data-dua-badge="' + c.id + '"]');
        if (b) {
          b.textContent = (c.id === 'misc' && savedCount > 0) ? (fresh[c.id] + ' · ★' + savedCount) : String(fresh[c.id]);
        }
      });
    }

    function updateChips() {
      if (!chipsBox) return;
      var visChips = showNeedChips ? dsmOrder(DUA_NEED_CHIPS, 'fid') : [];
      if (activeChip && !visChips.some(function (c) { return c.key === activeChip; })) {
        activeChip = '';
      }
      var chHtml = '';
      visChips.forEach(function (ch) {
        chHtml += '<button type="button" class="dsm-chip' + (activeChip === ch.key ? ' is-active' : '') + '" data-chip="' + ch.key + '" data-need-chip="' + ch.key + '">' + esc(dsmTitle(ch.fid, ch.en, ch.ur)) + '</button>';
      });
      if (savedCount > 0) {
        chHtml += '<button type="button" class="dsm-chip" data-open-saved="1">' + ICONS.bookmarkFill + ' ' + esc(tr('Saved', 'محفوظ')) + ' (' + savedCount + ')</button>';
      }
      chipsBox.innerHTML = chHtml;
    }

    function updateResults() {
      if (clrBtn) clrBtn.hidden = !(query || activeChip);
      if (!resBox) return;
      if (!query.trim() && !activeChip) {
        resBox.innerHTML = '';
        return;
      }
      var matches = filterDuas(query, activeChip);
      var rHtml = '<div class="dsm-card" style="padding:12px;">';
      rHtml += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(tr('Matching Duas', 'متعلقہ دعائیں')) + ' (' + matches.length + ')</strong><span class="dsm-muted">' + esc(tr('Tap to open', 'کھولنے کے لیے ٹیپ کریں')) + '</span></div>';
      if (!matches.length) {
        rHtml += '<p class="dsm-muted" style="margin:6px 0;">' + esc(tr('No matching Duas found. Try Travel, Sleep, Peace, or Healing.', 'کوئی دعا نہیں ملی۔ سفر، نیند، سکون یا شفا تلاش کریں۔')) + '</p>';
      } else {
        matches.slice(0, 18).forEach(function (d) {
          var previewTitle = cleanHeader(tr(d.titleEn, d.titleUr));
          rHtml += '<button type="button" class="dsm-result-item" data-jump-cat="' + esc(d.cat) + '" data-jump-id="' + esc(d.id) + '">';
          rHtml += '<div class="dsm-row-between"><strong class="' + (isUr() ? 'ae-ur' : '') + '" style="font-size:' + (isUr() ? '1.16rem;line-height:1.9' : '0.93rem') + ';">' + esc(previewTitle) + '</strong><span class="dsm-source-pill">' + esc(getDuaCatLabel(d.cat)) + '</span></div>';
          rHtml += '<div class="ae-ar" dir="rtl" lang="ar" style="font-size:clamp(19px, calc(var(--arabic-fs, 32px) * 0.65), 26px);color:var(--dsm-text);text-align:right;width:100%;">' + esc(d.ar.slice(0, 72) + (d.ar.length > 72 ? '...' : '')) + '</div>';
          rHtml += '<div class="dsm-muted' + (isUr() ? ' ae-ur' : '') + '" style="font-size:' + (isUr() ? '1.05rem;line-height:1.95' : '0.8rem') + ';">' + esc(tr(d.en, d.ur).slice(0, 100)) + '</div>';
          rHtml += '</button>';
        });
      }
      rHtml += '</div>';
      resBox.innerHTML = rHtml;
    }

    updateChips();
    updateResults();

    var disposed = false;
    addCleanup(function () { disposed = true; });

    // Preload all 11 bundled offline Dua topics immediately so Hub badges & search cover 243+ Duas
    preloadAllDuaTopics().then(function () {
      if (!disposed && document.body.contains(root)) {
        updateBadges();
        if (query || activeChip) updateResults();
      }
    });

    if (qInput) {
      qInput.addEventListener('input', function () {
        query = qInput.value;
        updateResults();
      });
    }
    if (clrBtn) {
      clrBtn.addEventListener('click', function () {
        query = ''; activeChip = '';
        if (qInput) { qInput.value = ''; qInput.focus(); }
        updateChips();
        updateResults();
      });
    }
    if (chipsBox) {
      chipsBox.addEventListener('click', function (ev) {
        var savedBtn = ev.target.closest('[data-open-saved]');
        if (savedBtn) {
          haptic(10);
          navigate('duas-cat', { cat: 'saved' });
          return;
        }
        var btn = ev.target.closest('[data-chip]');
        if (!btn) return;
        haptic(10);
        var k = btn.getAttribute('data-chip');
        activeChip = activeChip === k ? '' : k;
        updateChips();
        updateResults();
      });
    }
    if (resBox) {
      resBox.addEventListener('click', function (ev) {
        var item = ev.target.closest('[data-jump-cat]');
        if (!item) return;
        haptic(10);
        navigate('duas-cat', { cat: item.getAttribute('data-jump-cat'), id: item.getAttribute('data-jump-id') });
      });
    }
    root.querySelectorAll('[data-dua-cat]').forEach(function (tile) {
      tile.addEventListener('click', function () {
        haptic(12);
        navigate('duas-cat', { cat: tile.getAttribute('data-dua-cat') });
      });
    });
    var spot = root.querySelector('#dsm-karimah-spotlight');
    if (spot) {
      var goKarimah = function () { haptic(10); navigate('duas-cat', { cat: 'protection', id: 'cur_ayat_karimah' }); };
      spot.addEventListener('click', goKarimah);
      spot.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goKarimah(); } });
    }

    return function () { runCleanups(); };
  }

  // --- View: 'duas-cat' (Product 4 Masnoon Dua Reader - Unified AERecitation System) ---
  function renderDuasCat(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    checkDuaCountsRollover();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;

    var Rec = global.AERecitation || null;
    if (Rec && typeof Rec.applyToRoot === 'function') Rec.applyToRoot();

    var rawCat = (ctx.params && ctx.params.cat) || 'protection';
    var jumpId = (ctx.params && (ctx.params.id || ctx.params.duaId)) || '';
    var rawTopicSlug = (ctx.params && ctx.params.slug) ? String(ctx.params.slug).trim() : '';
    var activeTopicSlug = isAllowedTopicSlug(rawTopicSlug) ? rawTopicSlug : '';
    var catId = rawCat;
    var validDuaCats = ['daily', 'worship', 'travel', 'social', 'protection', 'misc', 'saved'];
    if (jumpId) {
      var foundJump = buildAllDuas().filter(function (d) { return d.id === jumpId; })[0];
      if (foundJump) catId = foundJump.cat;
    }
    if (validDuaCats.indexOf(catId) === -1) {
      var mapRaw = { masnoon: 'daily', adhan_wudu: 'worship', salah: 'worship', kalimahs: 'misc', surahs: 'misc', special: 'social' };
      catId = mapRaw[catId] || 'daily';
    }
    var catMeta = DUA_CATEGORIES.filter(function (c) { return c.id === catId; })[0] || {
      id: catId,
      en: catId === 'saved' ? 'Saved Duas' : 'Masnoon Duas',
      ur: catId === 'saved' ? 'محفوظ دعائیں' : 'مسنون دعائیں',
      topics: []
    };
    setTopbar(tr(catMeta.en, catMeta.ur), { back: 'duas', productKey: 'duas', product: 'duas', showSearch: false });

    var listOpen = false;
    var listHistPushed = false;
    var savedOnly = (catId === 'saved');
    var activeIndex = 0;
    var topicsReady = _duaTopicsPreloaded;
    var autoAdvTimer = null;

    function cancelAutoAdvance() {
      if (autoAdvTimer) {
        clearTimeout(autoAdvTimer);
        autoAdvTimer = null;
      }
    }

    function setListOpen(next, opts) {
      var target = Boolean(next);
      var silent = Boolean(opts && opts.silentHistory);
      if (listOpen === target) return;
      listOpen = target;
      if (target) {
        if (!listHistPushed) {
          listHistPushed = true;
          if (AE && typeof AE.pushHistoryStep === 'function') AE.pushHistoryStep('duas-list');
        }
      } else if (listHistPushed) {
        listHistPushed = false;
        if (!silent && AE && typeof AE.popHistoryStep === 'function') AE.popHistoryStep(1);
      }
    }

    function goBackToDuasHub() {
      cancelAutoAdvance();
      stopAnyAudio();
      if (listOpen || listHistPushed) setListOpen(false);
      var stack = AE && Array.isArray(AE.navStack) ? AE.navStack : [];
      var prev = stack.length >= 2 ? stack[stack.length - 2] : null;
      if (prev && prev.route === 'duas' && AE && typeof AE.back === 'function') {
        AE.back();
      } else {
        navigate('duas');
      }
    }

    if (AE && typeof AE.registerBackHandler === 'function') {
      AE.registerBackHandler(function (fromPopState) {
        if (listOpen) {
          if (fromPopState && !listHistPushed) return false;
          setListOpen(false, { silentHistory: Boolean(fromPopState) });
          draw();
          return true;
        }
        return false;
      });
    }

    function matchesTopicSlug(d, slug) {
      if (!d || !slug) return false;
      if (d.topicSlug === slug) return true;
      if (Array.isArray(d.topicSlugs) && d.topicSlugs.indexOf(slug) !== -1) return true;
      return false;
    }

    function getCurrentList() {
      if (savedOnly) return getDuasForCat('saved');
      if (activeTopicSlug) {
        var all = buildAllDuas();
        var topicMatches = all.filter(function (d) { return matchesTopicSlug(d, activeTopicSlug); });
        if (topicMatches.length) {
          topicMatches.sort(function (a, b) {
            var oa = (a.topicOrder && typeof a.topicOrder[activeTopicSlug] === 'number') ? a.topicOrder[activeTopicSlug] : 9999;
            var ob = (b.topicOrder && typeof b.topicOrder[activeTopicSlug] === 'number') ? b.topicOrder[activeTopicSlug] : 9999;
            return oa - ob;
          });
          return topicMatches;
        }
        if (!topicsReady) return [];
      }
      return getDuasForCat(catId);
    }

    function getTopicBannerTitle(items) {
      if (!activeTopicSlug) return '';
      var cached = _loadedTopicCache[activeTopicSlug] || (global.TOPIC_DATA && global.TOPIC_DATA[activeTopicSlug]);
      if (cached) {
        return cleanHeader(tr(cached.title || activeTopicSlug, cached.title_ur || cached.title || activeTopicSlug));
      }
      var first = items && items[0];
      if (first && (first.topicTitleEn || first.topicTitleUr)) {
        return cleanHeader(tr(first.topicTitleEn || first.topicTitleUr, first.topicTitleUr || first.topicTitleEn));
      }
      return activeTopicSlug.replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    }

    function syncJumpIndex() {
      if (!jumpId) return;
      var list = getCurrentList();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === jumpId) { activeIndex = i; jumpId = ''; return; }
      }
      // Fallback: search across ALL duas if jumpId belonged to a freshly merged topic
      var all = buildAllDuas();
      var found = all.filter(function (d) { return d.id === jumpId; })[0];
      if (found) {
        catId = found.cat;
        catMeta = DUA_CATEGORIES.filter(function (c) { return c.id === catId; })[0] || catMeta;
        setTopbar(tr(catMeta.en, catMeta.ur), { back: 'duas', productKey: 'duas', product: 'duas', showSearch: false });
        var freshList = getCurrentList();
        for (var j = 0; j < freshList.length; j++) {
          if (freshList[j].id === jumpId) { activeIndex = j; jumpId = ''; break; }
        }
      }
    }
    syncJumpIndex();

    var disposed = false;
    // Subscribe to ae:audio-change so Play/Stop ALWAYS resets cleanly when audio finishes or errors
    var onAudioChange = function (ev) {
      var detail = ev && ev.detail ? ev.detail : (AE && AE.audioState ? AE.audioState : null);
      if (detail && !detail.playing && _audioPlayingId !== null) {
        _audioPlayingId = null;
        if (!disposed && document.body.contains(root)) draw();
      }
    };
    acquireScreenWakeLock();
    var onVisAudioStop = function () {
      if (document.hidden && _audioPlayingId !== null) {
        stopAnyAudio(true);
        if (!disposed && document.body.contains(root)) draw();
      }
    };
    document.addEventListener('visibilitychange', onVisAudioStop);
    global.addEventListener('pagehide', onVisAudioStop);
    document.addEventListener('ae:audio-change', onAudioChange);
    addCleanup(function () {
      disposed = true;
      cancelAutoAdvance();
      document.removeEventListener('visibilitychange', onVisAudioStop);
      global.removeEventListener('pagehide', onVisAudioStop);
      document.removeEventListener('ae:audio-change', onAudioChange);
      stopAnyAudio();
    });

    if (Rec && typeof Rec.bindToolbarControls === 'function') {
      addCleanup(Rec.bindToolbarControls(root));
    }

    // Ensure Qari audio map + topic Duas (plus any explicit deep-linked topic slug) are loaded
    var preloadTasks = [preloadAllDuaTopics()];
    if (activeTopicSlug) {
      preloadTasks.push(loadTopic(activeTopicSlug).then(function (data) {
        if (data) mergeTopicIntoDuas(data, catId);
      }));
    }
    Promise.all(preloadTasks).then(function () {
      topicsReady = true;
      if (!disposed && document.body.contains(root)) {
        if (activeTopicSlug) {
          var allLoaded = buildAllDuas();
          var hasTopic = allLoaded.some(function (d) { return matchesTopicSlug(d, activeTopicSlug); });
          if (!hasTopic) activeTopicSlug = '';
        }
        syncJumpIndex();
        draw();
      }
    });

    function handoffToTasbeeh(dua, curVal, maxVal) {
      var state = ensureState();
      if (!state.zikr || typeof state.zikr !== 'object') state.zikr = {};
      state.zikr.presetId = 'custom';
      state.zikr.customTitle = cleanHeader(dua.titleEn || dua.titleUr || 'Masnoon Dua');
      state.zikr.customArabic = dua.ar || '';
      state.zikr.customTarget = maxVal;
      state.zikr.target = maxVal;
      state.zikr.count = Math.max(0, Math.min(maxVal, curVal || 0));
      saveState();
      cancelAutoAdvance();
      stopAnyAudio();
      if (listOpen || listHistPushed) setListOpen(false);
      navigate('zikr-tasbeeh');
    }

    function draw() {
      checkDuaCountsRollover();
      var items = getCurrentList();
      if (activeIndex >= items.length) activeIndex = Math.max(0, items.length - 1);
      var dua = items[activeIndex] || null;
      var bmList = st.duas.bookmarks;
      var isBookmarked = dua ? bmList.indexOf(dua.id) !== -1 : false;
      var maxRep = dua ? Math.max(1, parseInt(dua.repeat, 10) || 1) : 1;
      var curCount = dua ? Math.max(0, Math.min(maxRep, parseInt(st.duas.counts[dua.id], 10) || 0)) : 0;
      var isDone = maxRep > 1 && curCount >= maxRep;
      var isPlaying = !!(dua && _audioPlayingId === dua.id);

      var html = '<div class="dsm-wrap dsm-read-wrap ae-rec-column">';

      // Clean Top Control Bar: Back/Progress + All(N) + Display Settings & Recite Only
      html += '<div class="dsm-dua-ctrl-bar">';
      html += '<div class="dsm-dua-ctrl-left">';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-dua-back">' + esc(tr('← Categories', '→ زمرے')) + '</button>';
      html += '<span class="dsm-source-pill" dir="ltr">' + (items.length ? (activeIndex + 1) + ' / ' + items.length : '0 / 0') + '</span>';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-dua-list-toggle" aria-expanded="' + (listOpen ? 'true' : 'false') + '">' + esc(tr('All', 'فہرست')) + ' (' + items.length + ')' + (listOpen ? ' ▴' : ' ▾') + '</button>';
      if (catId === 'misc' && !activeTopicSlug && bmList.length > 0) {
        html += '<button type="button" class="dsm-chip' + (savedOnly ? ' is-active' : '') + '" id="dsm-dua-saved-toggle" style="min-height:42px;padding:6px 12px;">★ ' + esc(tr('Saved', 'محفوظ')) + ' (' + bmList.length + ')</button>';
      }
      html += '</div>';
      html += '<div class="dsm-dua-ctrl-right">';
      if (Rec && typeof Rec.buildToolbarControlsHTML === 'function') {
        html += Rec.buildToolbarControlsHTML({ compact: false });
      }
      html += '</div>';
      html += '</div>';

      // Clear Topic Filter Banner when opened via curated topic deep-link (params.slug)
      if (activeTopicSlug && items.length) {
        var topicLbl = getTopicBannerTitle(items);
        html += '<div class="dsm-topic-banner">';
        html += '<div style="min-width:0;flex:1;">';
        html += '<div style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--dsm-gold);">' + items.length + ' ' + esc(tr('Duas', 'دعائیں')) + '</div>';
        html += '<div class="' + (isUr() ? 'ae-ur' : '') + '" style="font-weight:700;font-size:' + (isUr() ? '1.15rem;line-height:1.85' : '0.94rem') + ';color:var(--dsm-text);">' + esc(topicLbl) + '</div>';
        html += '</div>';
        html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-dua-clear-topic">' + esc(tr('Show All in ' + catMeta.en, catMeta.ur + ' کی تمام دعائیں')) + '</button>';
        html += '</div>';
      }

      // Fast Scannable Category List Drawer
      if (listOpen && items.length) {
        html += '<div class="dsm-card" style="max-height:280px;overflow-y:auto;padding:10px;margin-bottom:12px;">';
        items.forEach(function (it, idx) {
          var activeCls = idx === activeIndex ? ' style="border-color:var(--dsm-gold);background:var(--dsm-gold-soft);"' : '';
          var itTitle = cleanHeader(tr(it.titleEn, it.titleUr));
          var itRep = Math.max(1, parseInt(it.repeat, 10) || 1);
          var itDone = itRep > 1 && (parseInt(st.duas.counts[it.id], 10) || 0) >= itRep;
          html += '<button type="button" class="dsm-result-item" data-pick-idx="' + idx + '"' + activeCls + '>';
          html += '<div class="dsm-row-between"><span class="' + (isUr() ? 'ae-ur' : '') + '" style="font-weight:' + (isUr() ? '400;font-size:1.15rem;line-height:1.85' : '700;font-size:0.88rem') + ';">' + (idx + 1) + '. ' + esc(itTitle) + '</span>';
          html += '<span class="dsm-row" style="gap:6px;flex-shrink:0;">';
          if (itDone) html += '<span style="color:var(--dsm-emerald);font-weight:800;" aria-label="' + esc(tr('Completed', 'مکمل')) + '">✓</span>';
          if (bmList.indexOf(it.id) !== -1) html += '<span style="color:var(--dsm-gold);">★</span>';
          html += '</span></div></button>';
        });
        html += '</div>';
      }

      if (!dua) {
        html += '<div class="dsm-card" style="text-align:center;padding:28px 16px;">';
        if (activeTopicSlug && !topicsReady) {
          html += '<p class="dsm-muted" style="margin:0;">' + esc(tr('Loading...', 'لوڈ ہو رہا ہے...')) + '</p>';
        } else {
          html += '<p class="dsm-muted">' + esc(tr('No saved Duas yet. Tap the bookmark icon on any Dua to save it here.', 'ابھی کوئی دعا محفوظ نہیں ہے۔ کسی بھی دعا پر بک مارک دبائیں۔')) + '</p>';
          html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-dua-go-hub">' + esc(tr('Browse Masnoon Duas', 'مسنون دعائیں دیکھیں')) + '</button>';
        }
        html += '</div>';
      } else {
        var primaryTitleRaw = isUr() ? (dua.titleUr || dua.titleEn) : (dua.titleEn || dua.titleUr);
        var cleanTitle = cleanHeader(primaryTitleRaw);
        var cleanSrc = cleanHeader(localizeSource(dua.source || 'Verified Sunnah'));
        var trText = dua.tr || transliterateArabic(dua.ar);

        // Unified Editorial Recitation Card (Nano Banana Design 2)
        html += '<article class="ae-rec-card dsm-dua-card' + (isDone ? ' is-done' : '') + (isPlaying ? ' is-playing' : '') + '">';

        var showReaderTools = dsmVis('duas_hub_tools') && dsmVis('duas_reader_tools');
        var showDuaAudio = showReaderTools && dsmVis('dua_act_audio');
        var showDuaBm = showReaderTools && dsmVis('dua_act_bookmark');
        var showDuaCopy = showReaderTools && dsmVis('dua_act_copy');
        var showDuaShare = showReaderTools && dsmVis('dua_act_share');
        var headerActs = showReaderTools ? dsmOrder([
          { fid: 'dua_act_bookmark', kind: 'bm' },
          { fid: 'dua_act_copy', kind: 'copy' },
          { fid: 'dua_act_share', kind: 'share' }
        ], 'fid').filter(function (a) {
          return (a.kind === 'bm' && showDuaBm) || (a.kind === 'copy' && showDuaCopy) || (a.kind === 'share' && showDuaShare);
        }) : [];

        // Clean Header: Title + Source Pill + Quiet 44x44 Icon Actions
        html += '<div class="ae-rec-card-head">';
        html += '<div class="ae-rec-card-titles">';
        if (isUr()) {
          html += '<h2 class="ae-rec-card-title ae-ur" dir="rtl" lang="ur">' + esc(cleanTitle) + '</h2>';
        } else {
          html += '<h2 class="ae-rec-card-title">' + esc(cleanTitle) + '</h2>';
        }
        html += '<div style="margin-top:6px;"><span class="dsm-source-pill">' + esc(cleanSrc) + '</span></div>';
        html += '</div>';
        if (headerActs.length) {
          html += '<div class="ae-rec-card-actions">';
          headerActs.forEach(function (act) {
            if (act.kind === 'bm') {
              var bmLbl = dsmTitle('dua_act_bookmark', 'Bookmark Dua', 'دعا محفوظ کریں');
              html += '<button type="button" class="ae-rec-icon-btn' + (isBookmarked ? ' is-active' : '') + '" id="dsm-dua-bm" aria-pressed="' + (isBookmarked ? 'true' : 'false') + '" aria-label="' + esc(bmLbl) + '" title="' + esc(bmLbl) + '">' + (isBookmarked ? ICONS.bookmarkFill : ICONS.bookmark) + '</button>';
            } else if (act.kind === 'copy') {
              var cpLbl = dsmTitle('dua_act_copy', 'Copy Dua', 'دعا کاپی کریں');
              html += '<button type="button" class="ae-rec-icon-btn" id="dsm-dua-copy" aria-label="' + esc(cpLbl) + '" title="' + esc(cpLbl) + '">' + ICONS.copy + '</button>';
            } else if (act.kind === 'share') {
              var shLbl = dsmTitle('dua_act_share', 'Share Dua', 'دعا شیئر کریں');
              html += '<button type="button" class="ae-rec-icon-btn" id="dsm-dua-share" aria-label="' + esc(shLbl) + '" title="' + esc(shLbl) + '">' + ICONS.share + '</button>';
            }
          });
          html += '</div>';
        }
        html += '</div>';

        // Framed Sacred Arabic Sanctuary Well
        html += '<div class="ae-rec-ar-well is-centered ae-ar" dir="rtl" lang="ar">' + esc(dua.ar) + '</div>';

        // Unified Language Layers (Obeys English, Urdu, Transliteration, Roman Urdu, Recite Only LIVE)
        if (Rec && typeof Rec.renderLayersHTML === 'function') {
          html += Rec.renderLayersHTML({
            tr: trText,
            en: dua.en || '',
            ur: dua.ur || '',
            repeat: maxRep
          });
        } else {
          if (dua.en) html += '<p class="dsm-dua-en">' + esc(dua.en) + '</p>';
          if (dua.ur) html += '<p class="dsm-dua-ur ae-ur" dir="rtl" lang="ur">' + esc(dua.ur) + '</p>';
        }

        // Whisper-Quiet Scholarly Disclosure (Surfaces all 109 restored notes cleanly!)
        if (Rec && typeof Rec.renderScholarlyDisclosureHTML === 'function') {
          html += Rec.renderScholarlyDisclosureHTML({
            note: dua.note || '',
            tafseer: dua.tafseer || '',
            virtue: dua.virtue || '',
            labelEn: 'Virtue & Note',
            labelUr: 'فضیلت و ہدایات',
            titleClean: cleanTitle
          });
        }

        // Dedicated Tactile Counter Zone ABOVE Bottom Nav Bar (ONLY when repeat > 1; ZERO 0/1 noise!)
        if (maxRep > 1 && Rec && typeof Rec.renderCounterDockHTML === 'function') {
          html += Rec.renderCounterDockHTML({
            key: dua.id,
            cur: curCount,
            max: maxRep,
            checklist: false,
            showTasbeeh: maxRep >= 33
          });
        }

        // Clean Balanced Bottom Navigation Dock (#dsm-dua-bar)
        html += '<div id="dsm-dua-bar" class="dsm-dua-bar"' + (showDuaAudio ? '' : ' style="grid-template-columns:repeat(2,minmax(0,1fr));"') + '>';
        html += '<button type="button" class="dsm-btn" id="dsm-dua-prev"' + (activeIndex <= 0 ? ' disabled style="opacity:0.45;"' : '') + '>' + esc(tr('← Prev', '→ پچھلی')) + '</button>';
        if (showDuaAudio) {
          html += '<button type="button" class="dsm-btn' + (isPlaying ? ' dsm-btn-gold' : '') + '" id="dsm-dua-play">' + (isPlaying ? ICONS.stop + ' ' + esc(tr('Stop', 'روکیں')) : ICONS.play + ' ' + esc(dsmTitle('dua_act_audio', 'Listen', 'سنیں'))) + '</button>';
        }
        html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-dua-next"' + (activeIndex >= items.length - 1 ? ' disabled style="opacity:0.45;"' : '') + '>' + esc(tr('Next →', 'اگلی ←')) + '</button>';
        html += '</div>';

        html += '</article>';
      }

      html += '</div>';
      root.innerHTML = html;

      var backBtn = root.querySelector('#dsm-dua-back');
      if (backBtn) backBtn.addEventListener('click', goBackToDuasHub);
      var goHub = root.querySelector('#dsm-dua-go-hub');
      if (goHub) goHub.addEventListener('click', goBackToDuasHub);
      var listTgl = root.querySelector('#dsm-dua-list-toggle');
      if (listTgl) listTgl.addEventListener('click', function () { setListOpen(!listOpen); draw(); });
      var savedTgl = root.querySelector('#dsm-dua-saved-toggle');
      if (savedTgl) savedTgl.addEventListener('click', function () { cancelAutoAdvance(); savedOnly = !savedOnly; activeIndex = 0; draw(); });
      var clrTopicBtn = root.querySelector('#dsm-dua-clear-topic');
      if (clrTopicBtn) clrTopicBtn.addEventListener('click', function () {
        haptic(8);
        cancelAutoAdvance();
        stopAnyAudio();
        activeTopicSlug = '';
        activeIndex = 0;
        draw();
      });

      root.querySelectorAll('[data-pick-idx]').forEach(function (b) {
        b.addEventListener('click', function () {
          cancelAutoAdvance();
          stopAnyAudio();
          activeIndex = parseInt(b.getAttribute('data-pick-idx'), 10) || 0;
          setListOpen(false);
          draw();
        });
      });

      if (dua) {
        var duaCardEl = root.querySelector('.dsm-dua-card');
        var cleanCopyTitle = cleanHeader(tr(dua.titleEn, dua.titleUr));
        var cleanCopySrc = cleanHeader(localizeSource(dua.source));

        var bmBtn = root.querySelector('#dsm-dua-bm');
        if (bmBtn) bmBtn.addEventListener('click', function () {
          haptic(12);
          var idx = st.duas.bookmarks.indexOf(dua.id);
          if (idx === -1) {
            st.duas.bookmarks.push(dua.id);
            toast(tr('Dua saved to bookmarks', 'دعا محفوظ کر لی گئی'));
          } else {
            st.duas.bookmarks.splice(idx, 1);
            toast(tr('Removed from bookmarks', 'بک مارک ہٹا دیا گیا'));
          }
          saveState();
          draw();
        });
        var shBtn = root.querySelector('#dsm-dua-share');
        if (shBtn) shBtn.addEventListener('click', function () {
          haptic(10);
          var out = [cleanCopyTitle, dua.ar, dua.tr || '', dua.en || '', dua.ur || '', cleanCopySrc].filter(Boolean).join('\n\n');
          sharePlain(cleanCopyTitle, out);
        });
        var cpBtn = root.querySelector('#dsm-dua-copy');
        if (cpBtn) cpBtn.addEventListener('click', function () {
          haptic(10);
          var out = [cleanCopyTitle, dua.ar, dua.tr || '', dua.en || '', dua.ur || '', cleanCopySrc].filter(Boolean).join('\n\n');
          copyPlain(out, tr('Dua copied', 'دعا کاپی ہو گئی'));
        });
        var prevBtn = root.querySelector('#dsm-dua-prev');
        if (prevBtn) prevBtn.addEventListener('click', function () {
          if (activeIndex > 0) { cancelAutoAdvance(); stopAnyAudio(); activeIndex--; draw(); }
        });
        var nextBtn = root.querySelector('#dsm-dua-next');
        if (nextBtn) nextBtn.addEventListener('click', function () {
          if (activeIndex < items.length - 1) { cancelAutoAdvance(); stopAnyAudio(); activeIndex++; draw(); }
        });
        var playBtn = root.querySelector('#dsm-dua-play');
        if (playBtn) playBtn.addEventListener('click', function () {
          haptic(10);
          playDuaAudio(dua, function () { if (!disposed && document.body.contains(root)) draw(); });
        });

        // In-Place Tactile Counter Dock Wiring (Zero Full Redraw on Tap, Strictly Bounded at maxRep!)
        var counterDock = root.querySelector('.ae-rec-counter-dock');
        if (counterDock && maxRep > 1) {
          counterDock.addEventListener('click', function (ev) {
            var btn = ev.target && ev.target.closest ? ev.target.closest('[data-rec-cnt-action]') : null;
            if (!btn || !counterDock.contains(btn)) return;
            var act = btn.getAttribute('data-rec-cnt-action');
            checkDuaCountsRollover();
            var prevVal = Math.max(0, Math.min(maxRep, parseInt(st.duas.counts[dua.id], 10) || 0));

            if (act === 'tasbeeh') {
              if (Rec && typeof Rec.playFeedback === 'function') Rec.playFeedback('tap');
              handoffToTasbeeh(dua, prevVal, maxRep);
              return;
            }

            var nextVal = prevVal;
            var fbKind = 'tap';
            if (act === 'inc') {
              if (prevVal >= maxRep) return;
              nextVal = prevVal + 1;
              fbKind = nextVal >= maxRep ? 'complete' : 'tap';
            } else if (act === 'dec') {
              if (prevVal <= 0) return;
              cancelAutoAdvance();
              nextVal = prevVal - 1;
              fbKind = 'undo';
            } else if (act === 'plus10') {
              if (prevVal >= maxRep) return;
              nextVal = Math.min(maxRep, prevVal + 10);
              fbKind = nextVal >= maxRep ? 'complete' : 'tap';
            } else if (act === 'reset') {
              cancelAutoAdvance();
              nextVal = 0;
              fbKind = 'reset';
            } else {
              return;
            }

            st.duas.counts[dua.id] = nextVal;
            saveState();

            if (Rec && typeof Rec.patchCounterDock === 'function') {
              Rec.patchCounterDock(duaCardEl || counterDock, nextVal, maxRep);
            }
            if (Rec && typeof Rec.playFeedback === 'function') {
              Rec.playFeedback(fbKind);
            } else {
              haptic(fbKind === 'complete' ? 24 : 12);
            }

            if (prevVal < maxRep && nextVal === maxRep) {
              toast(tr('Sunnah repetition complete!', 'مسنون تکرار مکمل ہو گئی!'));
              var recCfg = Rec && typeof Rec.resolveLayers === 'function' ? Rec.resolveLayers() : null;
              if (recCfg && recCfg.autoAdvance && activeIndex < items.length - 1) {
                cancelAutoAdvance();
                autoAdvTimer = setTimeout(function () {
                  autoAdvTimer = null;
                  if (!disposed && document.body.contains(root) && activeIndex < items.length - 1) {
                    stopAnyAudio();
                    activeIndex++;
                    draw();
                  }
                }, 650);
              }
            }
          });
        }

        // Smooth touch swipe left/right on .dsm-dua-card for Prev/Next Dua
        if (duaCardEl && items.length > 1) {
          var swStartX = 0, swStartY = 0, swDx = 0, swTracking = false, swHorizontal = false;
          duaCardEl.addEventListener('touchstart', function (ev) {
            if (!ev.touches || ev.touches.length !== 1) return;
            var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
            if (tag === 'button' || tag === 'input' || tag === 'select' || tag === 'textarea' || tag === 'summary') return;
            swStartX = ev.touches[0].clientX;
            swStartY = ev.touches[0].clientY;
            swDx = 0;
            swTracking = true;
            swHorizontal = false;
            duaCardEl.style.transition = 'none';
          }, { passive: true });
          duaCardEl.addEventListener('touchmove', function (ev) {
            if (!swTracking || !ev.touches || ev.touches.length !== 1) return;
            var dx = ev.touches[0].clientX - swStartX;
            var dy = ev.touches[0].clientY - swStartY;
            if (!swHorizontal) {
              if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
                swTracking = false;
                duaCardEl.style.transition = '';
                duaCardEl.style.transform = '';
                return;
              }
              if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.25) swHorizontal = true;
            }
            if (swHorizontal) {
              swDx = dx;
              var clamped = Math.max(-72, Math.min(72, dx * 0.6));
              duaCardEl.style.transform = 'translateX(' + clamped.toFixed(1) + 'px)';
            }
          }, { passive: true });
          var endSwipe = function () {
            if (!swTracking) return;
            swTracking = false;
            duaCardEl.style.transition = '';
            if (swHorizontal && Math.abs(swDx) >= 56) {
              var isRtlDir = document.documentElement.dir === 'rtl';
              var goNext = isRtlDir ? (swDx > 0) : (swDx < 0);
              if (goNext && activeIndex < items.length - 1) {
                haptic(8); cancelAutoAdvance(); stopAnyAudio(); activeIndex++; draw(); return;
              }
              if (!goNext && activeIndex > 0) {
                haptic(8); cancelAutoAdvance(); stopAnyAudio(); activeIndex--; draw(); return;
              }
            }
            duaCardEl.style.transform = '';
          };
          duaCardEl.addEventListener('touchend', endSwipe, { passive: true });
          duaCardEl.addEventListener('touchcancel', endSwipe, { passive: true });
        }
      }
    }

    draw();
    return function () { runCleanups(); };
  }

  // =========================================================================
  // 5. HIJRI CALENDAR MATH & PRAYER TIME HELPERS
  // =========================================================================

  var HIJRI_MONTHS_EN = [
    '', 'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani",
    'Jumada al-Ula', 'Jumada al-Thaniyah', 'Rajab', "Sha'ban",
    'Ramadan', 'Shawwal', "Dhul-Qa'dah", 'Dhul-Hijjah'
  ];
  var HIJRI_MONTHS_UR = [
    '', 'محرم الحرام', 'صفر المظفر', 'ربیع الاول', 'ربیع الثانی',
    'جمادی الاولیٰ', 'جمادی الثانیہ', 'رجب المرجب', 'شعبان المعظم',
    'رمضان المبارک', 'شوال المکرم', 'ذوالقعدہ', 'ذوالحجہ'
  ];

  function gregorianToJdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  function jdnToGregorian(jdn) {
    var a = jdn + 32044;
    var b = Math.floor((4 * a + 3) / 146097);
    var c = a - Math.floor((146097 * b) / 4);
    var d = Math.floor((4 * c + 3) / 1461);
    var e = c - Math.floor((1461 * d) / 4);
    var m = Math.floor((5 * e + 2) / 153);
    var day = e - Math.floor((153 * m + 2) / 5) + 1;
    var month = m + 3 - 12 * Math.floor(m / 10);
    var year = 100 * b + d - 4800 + Math.floor(m / 10);
    return { year: year, month: month, day: day };
  }

  var _hijriUmmAlQuraFmt = null;
  function getHijriUmmAlQuraFmt() {
    if (_hijriUmmAlQuraFmt !== null) return _hijriUmmAlQuraFmt;
    try {
      var fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
        timeZone: 'UTC'
      });
      var res = fmt.resolvedOptions && fmt.resolvedOptions();
      if (res && res.calendar && res.calendar.indexOf('islamic') !== -1) {
        _hijriUmmAlQuraFmt = fmt;
        return _hijriUmmAlQuraFmt;
      }
    } catch (_) {}
    _hijriUmmAlQuraFmt = false;
    return false;
  }

  function gregorianToHijri(year, month, day, offsetDays) {
    var off = offsetDays || 0;
    // Prefer Umm al-Qura ICU first so grid/timings match AE.getHijriDate & top subheader (no +1 day mismatch)
    var uqFmt = getHijriUmmAlQuraFmt();
    if (uqFmt) {
      try {
        var dt = new Date(Date.UTC(year, month - 1, day + off, 12, 0, 0));
        var parts = uqFmt.formatToParts(dt);
        var hD = 0, hM = 0, hY = 0;
        for (var i = 0; i < parts.length; i++) {
          if (parts[i].type === 'day') hD = parseInt(parts[i].value, 10) || 0;
          else if (parts[i].type === 'month') hM = parseInt(parts[i].value, 10) || 0;
          else if (parts[i].type === 'year') hY = parseInt(parts[i].value, 10) || 0;
        }
        if (hY > 1300 && hY < 1600 && hM >= 1 && hM <= 12 && hD >= 1 && hD <= 30) {
          return { year: hY, month: hM, day: hD };
        }
      } catch (_) {}
    }
    if (Astro && typeof Astro.gregorianToHijri === 'function') {
      try {
        var ah = Astro.gregorianToHijri(year, month, day, off);
        if (ah && ah.year > 1300 && ah.month >= 1 && ah.month <= 12 && ah.day >= 1 && ah.day <= 30) {
          return { year: ah.year, month: ah.month, day: ah.day };
        }
      } catch (_) {}
    }
    var jdn = gregorianToJdn(year, month, day) + off;
    var l = jdn - 1948440 + 10632;
    var n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    var hMonth = Math.floor((24 * l) / 709);
    var hDay = l - Math.floor((709 * hMonth) / 24);
    var hYear = 30 * n + j - 30;
    return { year: hYear, month: hMonth, day: hDay };
  }

  function hijriToJdn(hYear, hMonth, hDay) {
    var approx = Math.floor((11 * hYear + 3) / 30) + 354 * hYear + 30 * hMonth - Math.floor((hMonth - 1) / 2) + hDay + 1948440 - 385;
    if (getHijriUmmAlQuraFmt() || (Astro && typeof Astro.gregorianToHijri === 'function')) {
      for (var d = -3; d <= 3; d++) {
        var g = jdnToGregorian(approx + d);
        var h = gregorianToHijri(g.year, g.month, g.day, 0);
        if (h.year === hYear && h.month === hMonth && h.day === hDay) return approx + d;
      }
    }
    return approx;
  }

  function getBangaloreTodayDate() {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: (AE && AE.BANGALORE_TZ) || 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(new Date());
      var y = 0, m = 0, d = 0;
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'year') y = parseInt(parts[i].value, 10) || 0;
        else if (parts[i].type === 'month') m = parseInt(parts[i].value, 10) || 0;
        else if (parts[i].type === 'day') d = parseInt(parts[i].value, 10) || 0;
      }
      if (y > 0 && m >= 1 && m <= 12 && d >= 1 && d <= 31) return new Date(y, m - 1, d, 12, 0, 0);
    } catch (_) {}
    return new Date();
  }

  function formatHijriStr(dateObj, offsetDays, tzOverride) {
    var off = (typeof offsetDays === 'number' && Number.isFinite(offsetDays))
      ? offsetDays
      : ((AE && typeof AE.getEffectiveHijriOffset === 'function') ? AE.getEffectiveHijriOffset() : -1);
    var tz = tzOverride || (AE && AE.BANGALORE_TZ) || 'Asia/Kolkata';
    var refDate = dateObj || new Date();
    var sharedH = null;
    if (AE && typeof AE.getHijriDate === 'function') {
      try { sharedH = AE.getHijriDate(refDate, { timeZone: tz, offsetDays: off }); } catch (_) {}
    } else if (!dateObj && AE && typeof AE.getCurrentHijriDate === 'function') {
      try { sharedH = AE.getCurrentHijriDate('obj'); } catch (_) {}
    }
    if (sharedH && sharedH.year > 1300 && sharedH.month >= 1 && sharedH.month <= 12 && sharedH.day >= 1) {
      if (isUr()) return sharedH.ur || (sharedH.day + ' ' + (HIJRI_MONTHS_UR[sharedH.month] || '') + ' ' + sharedH.year);
      return sharedH.en || (sharedH.day + ' ' + (HIJRI_MONTHS_EN[sharedH.month] || '') + ' ' + sharedH.year);
    }
    var cd = getCivilDateInTz(refDate, tz);
    var h = gregorianToHijri(cd.year, cd.month, cd.day, off);
    var mName = isUr() ? (HIJRI_MONTHS_UR[h.month] || '') : (HIJRI_MONTHS_EN[h.month] || '');
    return h.day + ' ' + mName + ' ' + h.year;
  }

  function getIslamicOccasion(hMonth, hDay) {
    if (hMonth === 1 && hDay === 1) return { en: 'Islamic New Year', ur: 'اسلامی نیا سال' };
    if (hMonth === 1 && hDay === 9) return { en: "Tasu'a (Sunnah Fast)", ur: 'تاسوعاء (مسنون روزہ)' };
    if (hMonth === 1 && hDay === 10) return { en: 'Day of Ashura (Sunnah Fast)', ur: 'یومِ عاشوراء (مسنون روزہ)' };
    if (hMonth === 3 && hDay === 12) return { en: "12th Rabi' al-Awwal (Seerah Day)", ur: '۱۲ ربیع الاول (سیرت النبی ﷺ)' };
    if (hMonth === 8 && hDay === 15) return { en: "15th Sha'ban (Shab-e-Bara'at)", ur: 'پندرہویں شعبان (شبِ براءت)' };
    if (hMonth === 9 && hDay === 1) return { en: '1st Ramadan (Fasting Begins)', ur: 'یکم رمضان المبارک' };
    if (hMonth === 9 && (hDay === 21 || hDay === 23 || hDay === 25 || hDay === 27 || hDay === 29)) {
      return { en: 'Odd Night · Seek Laylatul Qadr', ur: 'طاق رات · لیلۃ القدر کی تلاش' };
    }
    if (hMonth === 10 && hDay === 1) return { en: 'Eid-ul-Fitr (Fasting Prohibited)', ur: 'عید الفطر (روزہ حرام ہے)' };
    if (hMonth === 12 && hDay === 9) return { en: 'Day of Arafah (Sunnah Fast)', ur: 'یومِ عرفہ (مسنون روزہ)' };
    if (hMonth === 12 && hDay === 10) return { en: 'Eid-ul-Adha (Fasting Prohibited)', ur: 'عید الاضحیٰ (روزہ حرام ہے)' };
    if (hMonth === 12 && (hDay === 11 || hDay === 12 || hDay === 13)) return { en: 'Ayyam at-Tashriq (No Fast)', ur: 'ایامِ تشریق (روزہ منع)' };
    return null;
  }

  function getUpcomingIslamicEvents(todayDate, offsetDays) {
    var d = todayDate || new Date();
    var off = offsetDays || 0;
    var todayJdn = gregorianToJdn(d.getFullYear(), d.getMonth() + 1, d.getDate());
    var th = gregorianToHijri(d.getFullYear(), d.getMonth() + 1, d.getDate(), off);
    var specs = [
      { m: 9, d: 1, en: '1st Ramadan', ur: 'یکم رمضان المبارک' },
      { m: 9, d: 27, en: '27th Ramadan (Laylatul Qadr)', ur: '۲۷ رمضان (لیلۃ القدر)' },
      { m: 10, d: 1, en: 'Eid-ul-Fitr', ur: 'عید الفطر' },
      { m: 12, d: 9, en: 'Day of Arafah', ur: 'یومِ عرفہ' },
      { m: 12, d: 10, en: 'Eid-ul-Adha', ur: 'عید الاضحیٰ' },
      { m: 1, d: 10, en: 'Day of Ashura', ur: 'یومِ عاشوراء' },
      { m: 3, d: 12, en: "12th Rabi' al-Awwal", ur: '۱۲ ربیع الاول' },
      { m: 8, d: 15, en: "15th Sha'ban (Shab-e-Bara'at)", ur: 'شبِ براءت (۱۵ شعبان)' }
    ];
    var out = specs.map(function (sp) {
      var targetY = th.year;
      var j = hijriToJdn(targetY, sp.m, sp.d) - off;
      if (j < todayJdn) {
        targetY += 1;
        j = hijriToJdn(targetY, sp.m, sp.d) - off;
      }
      var g = jdnToGregorian(j);
      var days = j - todayJdn;
      return {
        en: sp.en,
        ur: sp.ur,
        days: days,
        hYear: targetY,
        hMonth: sp.m,
        hDay: sp.d,
        gDate: g.year + '-' + pad2(g.month) + '-' + pad2(g.day)
      };
    });
    out.sort(function (a, b) { return a.days - b.days; });
    return out;
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function formatMsInTz(ms, tzName, use24) {
    if (typeof ms !== 'number' || !isFinite(ms)) return '--:--';
    try {
      var dtf = new Intl.DateTimeFormat('en-US', {
        timeZone: tzName || undefined,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      });
      var parts = dtf.formatToParts(new Date(ms));
      var map = {};
      parts.forEach(function (p) { map[p.type] = p.value; });
      var h = parseInt(map.hour, 10) % 24;
      var m = parseInt(map.minute, 10);
      if (use24) return pad2(h) + ':' + pad2(m);
      var suf = isUr() ? (h >= 12 ? 'شام' : 'صبح') : (h >= 12 ? 'PM' : 'AM');
      var h12 = h % 12 || 12;
      return h12 + ':' + pad2(m) + ' ' + suf;
    } catch (_) {
      var dt = new Date(ms);
      var hh = dt.getHours();
      var mm = dt.getMinutes();
      if (use24) return pad2(hh) + ':' + pad2(mm);
      var suf2 = isUr() ? (hh >= 12 ? 'شام' : 'صبح') : (hh >= 12 ? 'PM' : 'AM');
      return ((hh % 12) || 12) + ':' + pad2(mm) + ' ' + suf2;
    }
  }

  function formatDurationHMS(ms) {
    var sec = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    return pad2(h) + ':' + pad2(m) + ':' + pad2(s);
  }

  function formatDurationHM(ms) {
    var min = Math.max(0, Math.round(ms / 60000));
    var h = Math.floor(min / 60);
    var m = min % 60;
    if (isUr()) {
      return h > 0 ? (h + ' گھنٹے ' + m + ' منٹ') : (m + ' منٹ');
    }
    return h > 0 ? (h + 'h ' + m + 'm') : (m + 'm');
  }

  function localizeClockLabel(lbl) {
    if (!isUr()) return cleanDash(lbl || '');
    return String(lbl || '').replace(/(\d+)\s*o'clock/gi, '$1 بجے');
  }

  function localizeCardinal(c) {
    if (!isUr()) return c || '';
    var map = {
      N: 'شمال', NNE: 'شمال مشرق', NE: 'شمال مشرق', ENE: 'مشرق شمال',
      E: 'مشرق', ESE: 'مشرق جنوب', SE: 'جنوب مشرق', SSE: 'جنوب مشرق',
      S: 'جنوب', SSW: 'جنوب مغرب', SW: 'جنوب مغرب', WSW: 'مغرب جنوب',
      W: 'مغرب', WNW: 'مغرب شمال', NW: 'شمال مغرب', NNW: 'شمال مغرب'
    };
    return map[c] || c || '';
  }

  var PRAYER_LABELS = {
    fajr: { en: 'Fajr', ur: 'فجر' },
    sunrise: { en: 'Sunrise', ur: 'طلوعِ آفتاب' },
    dhuhr: { en: 'Dhuhr', ur: 'ظہر' },
    asr: { en: 'Asr', ur: 'عصر' },
    maghrib: { en: 'Maghrib', ur: 'مغرب' },
    isha: { en: 'Isha', ur: 'عشاء' },
    witr: { en: 'Witr', ur: 'وتر' }
  };

  function prayerLabel(key) {
    var p = PRAYER_LABELS[key];
    return p ? tr(p.en, p.ur) : key;
  }

  function getCivilDateInTz(dateObj, tzName) {
    try {
      var dtf = new Intl.DateTimeFormat('en-US', {
        timeZone: tzName || undefined,
        year: 'numeric', month: '2-digit', day: '2-digit'
      });
      var parts = dtf.formatToParts(dateObj);
      var m = {};
      parts.forEach(function (p) { m[p.type] = p.value; });
      return { year: parseInt(m.year, 10), month: parseInt(m.month, 10), day: parseInt(m.day, 10) };
    } catch (_) {
      return { year: dateObj.getFullYear(), month: dateObj.getMonth() + 1, day: dateObj.getDate() };
    }
  }

  function shiftCivil(y, m, d, delta) {
    var dt = new Date(Date.UTC(y, m - 1, d + delta, 12, 0, 0));
    return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate() };
  }

  function computeTodayLive() {
    if (!Astro) return null;
    var sl = getSalatCfg();
    var c = sl.city;
    var now = new Date();
    var cd = getCivilDateInTz(now, c.tz);
    var yD = shiftCivil(cd.year, cd.month, cd.day, -1);
    var tD = shiftCivil(cd.year, cd.month, cd.day, 1);
    var baseOpts = { lat: c.lat, lon: c.lon, timeZone: c.tz, method: sl.method, madhab: sl.madhab, userOffsets: sl.offsets };
    var yDay = Astro.computePrayerDay(Object.assign({ year: yD.year, month: yD.month, day: yD.day }, baseOpts));
    var today = Astro.computePrayerDay(Object.assign({ year: cd.year, month: cd.month, day: cd.day }, baseOpts));
    var tmrw = Astro.computePrayerDay(Object.assign({ year: tD.year, month: tD.month, day: tD.day }, baseOpts));
    var live = Astro.getLivePrayerState(now.getTime(), yDay, today, tmrw);
    return { today: today, live: live, city: c, sl: sl };
  }

  function checkForegroundPrayerAlert(info) {
    if (!info || !info.today || !info.sl) return;
    var nowMs = Date.now();
    var dateKey = (info.today.meta && info.today.meta.dateKey) || new Date().toISOString().slice(0, 10);
    var bells = info.sl.bells || {};
    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (pk) {
      if (!bells[pk]) return;
      var tMs = info.today[pk];
      if (!tMs) return;
      var diff = nowMs - tMs;
      var alertKey = dateKey + ':' + pk;
      if (diff >= 0 && diff <= 5000 && _lastPrayerAlertKey !== alertKey) {
        _lastPrayerAlertKey = alertKey;
        var title = tr('Time for ' + PRAYER_LABELS[pk].en + ' Salah', PRAYER_LABELS[pk].ur + ' کی نماز کا وقت ہو گیا');
        playPrayerAlertSound(title, false);
        toast(title);
        if (typeof global.Notification !== 'undefined' && global.Notification.permission === 'granted') {
          try {
            new global.Notification(title, { body: info.city.name + ' · Al-Ehsan' });
          } catch (_) {}
        }
      }
    });
  }

  // =========================================================================
  // 6. PRODUCT 5: SALAT CONTEXTUAL SHEET & HUB ('salat')
  // =========================================================================

  function renderSalatSettingsSheet(bodyEl, onUpdated) {
    var st = ensureState();
    ensureTaleemAudioMap();
    var cityQ = '';

    function drawSheet(target) {
      if (!target) return;
      var sl = getSalatCfg();
      var methodsObj = (Astro && Astro.METHODS) ? Astro.METHODS : {};
      var methodKeys = Object.keys(methodsObj);
      var curMethodLow = String(sl.method || '').toLowerCase();

      var html = '<div class="dsm-col" style="padding:4px 0 18px;">';

      // Madhab toggle
      html += '<div><div class="dsm-muted" style="margin-bottom:6px;font-weight:700;">' + esc(tr('Asr School', 'عصر کا مسلک')) + '</div>';
      html += '<div class="dsm-seg">';
      html += '<button type="button" data-set-madhab="hanafi" class="' + (sl.madhab === 'hanafi' ? 'is-active' : '') + '">' + esc(tr('Hanafi', 'حنفی')) + '</button>';
      html += '<button type="button" data-set-madhab="shafi" class="' + (sl.madhab === 'shafi' ? 'is-active' : '') + '">' + esc(tr("Shafi'i / Standard", 'شافعی / جمہور')) + '</button>';
      html += '</div></div>';

      // Time format toggle
      html += '<div><div class="dsm-muted" style="margin-bottom:6px;font-weight:700;">' + esc(tr('Time Format', 'وقت کا انداز')) + '</div>';
      html += '<div class="dsm-seg">';
      html += '<button type="button" data-set-fmt="12h" class="' + (!sl.format24 ? 'is-active' : '') + '">' + esc(tr('12h (AM / PM)', '۱۲ گھنٹے (صبح/شام)')) + '</button>';
      html += '<button type="button" data-set-fmt="24h" class="' + (sl.format24 ? 'is-active' : '') + '">' + esc(tr('24h (00:00)', '۲۴ گھنٹے (00:00)')) + '</button>';
      html += '</div></div>';

      // Calculation Method
      html += '<div><label for="dsm-sl-method" class="dsm-muted" style="display:block;margin-bottom:6px;font-weight:700;">' + esc(tr('Calculation Method', 'حساب کا طریقہ')) + '</label>';
      html += '<select id="dsm-sl-method" class="dsm-select">';
      methodKeys.forEach(function (k) {
        var m = methodsObj[k];
        var isSel = k.toLowerCase() === curMethodLow;
        html += '<option value="' + esc(k) + '"' + (isSel ? ' selected' : '') + '>' + esc(m.name + ' (' + m.shortName + ')') + '</option>';
      });
      html += '</select></div>';

      // City Picker + Current Location
      html += '<div><div class="dsm-row-between" style="margin-bottom:6px;gap:8px;flex-wrap:wrap;"><span class="dsm-muted" style="font-weight:700;">' + esc(tr('City', 'شہر')) + ': ' + esc(sl.city.name) + '</span>';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-sl-gps">' + ICONS.pin + ' ' + esc(tr('Current Location', 'موجودہ مقام')) + '</button>';
      html += '</div>';
      html += '<input type="search" id="dsm-sl-city-q" class="dsm-input" value="' + esc(cityQ) + '" placeholder="' + esc(tr('Search city (London, Makkah, Karachi...)', 'شہر تلاش کریں (لندن، مکہ، کراچی...)')) + '">';
      html += '<div id="dsm-sl-city-results" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;"></div>';
      html += '</div>';

      // Adjust Times (-15..+15 min)
      html += '<div><div class="dsm-muted" style="margin-bottom:6px;font-weight:700;">' + esc(tr('Adjust Times (Minutes)', 'اوقات میں ترمیم (منٹ)')) + '</div>';
      html += '<div class="dsm-col" style="gap:6px;">';
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (pk) {
        var curOff = st.prayerOffsets[pk] || 0;
        html += '<div class="dsm-row-between" style="padding:6px 10px;border-radius:12px;border:1px solid var(--dsm-border);background:var(--dsm-surface-2);">';
        html += '<strong style="font-size:0.86rem;">' + esc(prayerLabel(pk)) + '</strong>';
        html += '<div class="dsm-row" style="gap:6px;">';
        html += '<button type="button" class="dsm-btn dsm-btn-sm" data-off-pk="' + pk + '" data-off-d="-1" style="min-width:40px;min-height:38px;padding:4px 8px;" aria-label="' + esc(tr('Decrease minutes for ', 'منٹ کم کریں ') + prayerLabel(pk)) + '">-</button>';
        html += '<span style="min-width:46px;text-align:center;font-weight:700;font-variant-numeric:tabular-nums;">' + (curOff > 0 ? '+' : '') + curOff + esc(tr('m', ' منٹ')) + '</span>';
        html += '<button type="button" class="dsm-btn dsm-btn-sm" data-off-pk="' + pk + '" data-off-d="1" style="min-width:40px;min-height:38px;padding:4px 8px;" aria-label="' + esc(tr('Increase minutes for ', 'منٹ بڑھائیں ') + prayerLabel(pk)) + '">+</button>';
        html += '</div></div>';
      });
      html += '</div></div>';

      // Per-Prayer Bells + Test Alert Sound
      html += '<div><div class="dsm-row-between" style="margin-bottom:6px;"><span class="dsm-muted" style="font-weight:700;">' + esc(tr('Prayer Alerts', 'نماز کی یاددہانی')) + '</span>';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-test-alert-sound">' + ICONS.volume + ' ' + esc(tr('Test Alert Sound', 'آواز ٹیسٹ کریں')) + '</button></div>';
      html += '<div class="dsm-chips">';
      ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (pk) {
        var on = !!st.prayerBells[pk];
        html += '<button type="button" class="dsm-chip' + (on ? ' is-active' : '') + '" data-toggle-bell="' + pk + '">' + (on ? ICONS.bellOn : ICONS.bellOff) + ' ' + esc(prayerLabel(pk)) + '</button>';
      });
      html += '</div></div>';

      html += '</div>';
      target.innerHTML = html;

      function refreshView() {
        saveState();
        if (!document.body.contains(target)) return;
        drawSheet(target);
        if (typeof onUpdated === 'function') {
          try { onUpdated(); } catch (_) {}
        } else if (AE && typeof AE.rerender === 'function') {
          try { AE.rerender(true); } catch (_) {}
        }
      }

      var cityResEl = target.querySelector('#dsm-sl-city-results');
      function renderCityResults() {
        if (!cityResEl) return;
        var list = (Cities && Cities.search) ? Cities.search(cityQ, 8) : [];
        if (!list.length) {
          cityResEl.innerHTML = '<span class="dsm-muted" style="font-size:0.8rem;">' + esc(tr('No matching cities found.', 'کوئی شہر نہیں ملا۔')) + '</span>';
          return;
        }
        cityResEl.innerHTML = list.map(function (ct) {
          var isCur = ct.name === sl.city.name;
          return '<button type="button" class="dsm-chip' + (isCur ? ' is-active' : '') + '" data-pick-city="' + esc(ct.key || (ct.name + '|' + ct.cc)) + '" style="min-height:40px;padding:6px 11px;">' + esc(ct.name + ', ' + ct.cc) + '</button>';
        }).join('');
      }
      renderCityResults();

      target.querySelectorAll('[data-set-madhab]').forEach(function (b) {
        b.addEventListener('click', function () { haptic(10); st.madhab = b.getAttribute('data-set-madhab'); refreshView(); });
      });
      target.querySelectorAll('[data-set-fmt]').forEach(function (b) {
        b.addEventListener('click', function () { haptic(10); st.timeFormat = b.getAttribute('data-set-fmt'); refreshView(); });
      });
      var mSel = target.querySelector('#dsm-sl-method');
      if (mSel) mSel.addEventListener('change', function () { st.calcMethod = mSel.value; refreshView(); });

      var cInp = target.querySelector('#dsm-sl-city-q');
      if (cInp) cInp.addEventListener('input', function () { cityQ = cInp.value; renderCityResults(); });

      if (cityResEl) {
        cityResEl.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-pick-city]');
          if (!b) return;
          haptic(12);
          var key = b.getAttribute('data-pick-city');
          var found = Cities && Cities.byKey ? Cities.byKey(key) : null;
          if (found) {
            st.cityKey = found.key || found.name.toLowerCase();
            st.cityName = found.name;
            st.cityLat = found.lat;
            st.cityLon = found.lon;
            st.cityTz = found.tz;
            if (found.method) st.calcMethod = found.method;
            toast(tr('City updated: ', 'شہر منتخب: ') + found.name);
            refreshView();
          }
        });
      }

      var gpsBtn = target.querySelector('#dsm-sl-gps');
      if (gpsBtn) {
        gpsBtn.addEventListener('click', function () {
          if (!navigator.geolocation) {
            if (cInp) cInp.focus();
            toast(tr('Could not detect location. Select a city below.', 'مقام معلوم نہیں ہو سکا۔ نیچے شہر منتخب کریں۔'));
            return;
          }
          gpsBtn.disabled = true;
          toast(tr('Finding your location...', 'مقام تلاش کیا جا رہا ہے...'));

          function handleGpsFix(pos) {
            if (!document.body.contains(target)) return;
            gpsBtn.disabled = false;
            var lat = pos && pos.coords ? Number(pos.coords.latitude) : NaN;
            var lon = pos && pos.coords ? Number(pos.coords.longitude) : NaN;
            var invalid = !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || (Math.abs(lat) < 0.001 && Math.abs(lon) < 0.001);
            if (invalid) {
              if (cInp) cInp.focus();
              toast(tr('Could not detect location. Select a city below.', 'مقام معلوم نہیں ہو سکا۔ نیچے شہر منتخب کریں۔'));
              return;
            }
            var near = (Cities && Cities.nearest) ? Cities.nearest(lat, lon) : null;
            var ocean = (Cities && typeof Cities.classifyOcean === 'function') ? Cities.classifyOcean(lat, lon) : null;
            if (ocean && near && near.distanceKm > 1500) {
              if (cInp) cInp.focus();
              toast(tr('Could not detect location. Select a city below.', 'مقام معلوم نہیں ہو سکا۔ نیچے شہر منتخب کریں۔'));
              return;
            }
            var tz = (near && near.city && near.city.tz) || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
            st.cityName = (near && near.label) || (near && near.city ? near.city.name : (lat.toFixed(2) + ', ' + lon.toFixed(2)));
            st.cityKey = (near && near.city && near.city.key) || 'gps';
            st.cityLat = lat;
            st.cityLon = lon;
            st.cityTz = tz;
            if (near && near.city && near.city.method) st.calcMethod = near.city.method;
            toast(tr('Location updated: ', 'مقام اپڈیٹ ہو گیا: ') + st.cityName);
            refreshView();
          }

          function handleGpsErr(err, canRetryCoarse) {
            if (!document.body.contains(target)) return;
            var code = err && typeof err.code === 'number' ? err.code : 0;
            if (canRetryCoarse && code !== 1) {
              navigator.geolocation.getCurrentPosition(
                handleGpsFix,
                function (err2) { handleGpsErr(err2, false); },
                { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
              );
              return;
            }
            gpsBtn.disabled = false;
            if (cInp) cInp.focus();
            if (code === 1) {
              toast(tr('Location permission denied. Select a city below.', 'مقام کی اجازت نہیں ملی۔ نیچے شہر منتخب کریں۔'));
            } else {
              toast(tr('Could not detect location. Select a city below.', 'مقام معلوم نہیں ہو سکا۔ نیچے شہر منتخب کریں۔'));
            }
          }

          navigator.geolocation.getCurrentPosition(
            handleGpsFix,
            function (err) { handleGpsErr(err, true); },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
          );
        });
      }

      target.querySelectorAll('[data-off-pk]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(8);
          var pk = b.getAttribute('data-off-pk');
          var d = parseInt(b.getAttribute('data-off-d'), 10) || 0;
          var next = Math.max(-15, Math.min(15, (st.prayerOffsets[pk] || 0) + d));
          st.prayerOffsets[pk] = next;
          st.prayerOffsetsCustom = true;
          refreshView();
        });
      });

      var testSndBtn = target.querySelector('#dsm-test-alert-sound');
      if (testSndBtn) {
        testSndBtn.addEventListener('click', function () {
          haptic(12);
          playPrayerAlertSound(tr('Prayer Alert', 'نماز الرٹ'), false);
        });
      }

      target.querySelectorAll('[data-toggle-bell]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          var pk = b.getAttribute('data-toggle-bell');
          st.prayerBells[pk] = !st.prayerBells[pk];
          if (st.prayerBells[pk]) requestPrayerNotificationPermission();
          refreshView();
        });
      });
    }

    if (bodyEl && bodyEl.nodeType === 1) {
      drawSheet(bodyEl);
      return;
    }
    openSheet(tr('Salat Settings', 'اوقاتِ نماز کی ترتیبات'), '<div id="dsm-salat-sheet-root"></div>', function (el) {
      drawSheet((el && el.querySelector && el.querySelector('#dsm-salat-sheet-root')) || el);
    });
  }

  var SALAT_TILES = [
    { view: 'salat-timings', en: 'Prayer Timings', ur: 'اوقاتِ نماز', subEn: 'Timetable & Alerts', subUr: 'جدول اور اوقات', icon: 'clock', aeKey: 'timings' },
    { view: 'salat-inflight', en: 'In-Flight Namaz', ur: 'دورانِ پرواز', subEn: 'World Map & Cabin', subUr: 'عالمی نقشہ و پرواز', icon: 'travel', aeKey: 'inflight' },
    { view: 'salat-qibla', en: 'Qibla Compass', ur: 'قبلہ کمپاس', subEn: 'Direction to Makkah', subUr: 'مکہ مکرمہ کی سمت', icon: 'compass', aeKey: 'qibla' },
    { view: 'salat-masjid', en: 'Masjid Near Me', ur: 'قریبی مساجد', subEn: "Nearby & Iqamah", subUr: 'مساجد اور جماعت', icon: 'mosque', aeKey: 'masjid' },
    { view: 'salat-hijri', en: 'Islamic Calendar', ur: 'اسلامی کیلنڈر', subEn: 'Fasting & Events', subUr: 'روزے اور اسلامی دن', icon: 'calendar', aeKey: 'hijri' },
    { view: 'salat-qaza', en: 'Qaza-e-Umri', ur: 'قضائے عمری', subEn: 'Private Tracker', subUr: 'قضا نمازوں کا حساب', icon: 'qaza', aeKey: 'qaza' }
  ];

  // --- View: 'salat' (Product 5 Hub) ---
  function renderSalatHub(arg1, arg2) {
    runCleanups();
    injectStyles();
    ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    var Fs = global.AEFeatures || null;
    setTopbar(Fs ? Fs.getTitle('salat', 'Salat', 'نماز و اوقات') : tr('Salat', 'نماز و اوقات'), { back: 'home', product: 'salat', showSearch: true });

    function draw() {
      var info = computeTodayLive();
      var sl = getSalatCfg();
      var nextName = info && info.live ? prayerLabel(info.live.nextPrayer) : prayerLabel('fajr');
      var nextTime = info && info.live ? formatMsInTz(info.live.nextMs, sl.city.tz, sl.format24) : '--:--';
      var remStr = info && info.live ? formatDurationHM(info.live.remainingMs) : '--';
      var madhabLbl = sl.madhab === 'hanafi' ? tr('Hanafi', 'حنفی') : tr('Shafi', 'شافعی');
      var hijriStr = formatHijriStr(new Date(), (AE && typeof AE.getEffectiveHijriOffset === 'function') ? AE.getEffectiveHijriOffset() : sl.hijriOffset);

      var html = '<div class="dsm-wrap">';

      // Compact Emerald Live Countdown Banner
      html += '<div class="dsm-banner-emerald">';
      html += '<div class="dsm-row-between">';
      html += '<div style="min-width:0;flex:1;">';
      html += '<div style="font-size:1.02rem;font-weight:700;">' + esc(tr('Next', 'اگلی نماز')) + ': <span class="dsm-banner-gold">' + esc(nextName) + '</span> · ' + esc(nextTime) + ' (' + (isUr() ? '' : 'in ') + esc(remStr) + (isUr() ? ' باقی' : '') + ')</div>';
      html += '<div class="dsm-banner-sub" style="margin-top:4px;">' + esc(sl.city.name) + ' · ' + esc(madhabLbl) + ' · ' + esc(hijriStr) + '</div>';
      html += '</div>';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-salat-gear" style="background:rgba(255,255,255,0.12);border-color:rgba(240,207,125,0.42);color:#f6f3ea;border-radius:999px;padding:6px 12px;min-height:44px;white-space:nowrap;" aria-label="' + esc(tr('Salat Settings', 'اوقاتِ نماز کی ترتیبات')) + '">' + ICONS.gear + ' <span>' + esc(tr('City', 'شہر')) + '</span></button>';
      html += '</div></div>';

      // Signature 6-Tile Grid (Feature-managed)
      var visibleSalatTiles = Fs ? Fs.applyList(SALAT_TILES, function (t) { return t.view.replace('-', '_'); }) : SALAT_TILES;
      html += '<div class="dsm-grid-6 dsm-tile-grid">';
      visibleSalatTiles.forEach(function (t) {
        var fid = t.view.replace('-', '_');
        html += '<button type="button" class="dsm-tile" data-salat-view="' + t.view + '">';
        html += '<span class="dsm-tile-icon">' + aeIcon(t.aeKey, t.icon) + '</span>';
        html += '<span class="dsm-tile-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fs ? Fs.getTitle(fid, t.en, t.ur) : tr(t.en, t.ur)) + '</span>';
        html += '<span class="dsm-tile-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fs ? Fs.getSubtitle(fid, t.subEn, t.subUr) : tr(t.subEn, t.subUr)) + '</span>';
        html += '</button>';
      });
      html += '</div>';

      html += '</div>';
      root.innerHTML = html;

      var gearBtn = root.querySelector('#dsm-salat-gear');
      if (gearBtn) gearBtn.addEventListener('click', function () { haptic(10); renderSalatSettingsSheet(); });
      root.querySelectorAll('[data-salat-view]').forEach(function (b) {
        b.addEventListener('click', function () { haptic(12); navigate(b.getAttribute('data-salat-view')); });
      });
    }

    draw();
    var timer = null;
    function startHubTimer() {
      if (timer !== null || document.hidden) return;
      timer = setInterval(function () {
        if (document.hidden) return;
        if (!root || !document.body.contains(root) || root.dataset.route !== 'salat') {
          clearInterval(timer);
          timer = null;
          return;
        }
        draw();
      }, 30000);
    }
    function stopHubTimer() {
      if (timer !== null) { clearInterval(timer); timer = null; }
    }
    function onHubVis() {
      if (document.hidden) stopHubTimer();
      else if (root && document.body.contains(root) && root.dataset.route === 'salat') { draw(); startHubTimer(); }
    }
    document.addEventListener('visibilitychange', onHubVis);
    startHubTimer();
    addCleanup(function () {
      document.removeEventListener('visibilitychange', onHubVis);
      stopHubTimer();
    });
    return function () { runCleanups(); };
  }

  // --- View: 'salat-timings' (Atmospheric Dusk Hero + 7d/30d Ramadan Timetable + Alerts) ---
  function exportMonthlyIcs() {
    if (!Astro) { toast(tr('Unable to save schedule', 'جدول محفوظ نہیں ہو سکا')); return; }
    var sl = getSalatCfg();
    var c = sl.city;
    var sched = Astro.computePrayerSchedule(new Date(), 30, c.lat, c.lon, {
      timeZone: c.tz, method: sl.method, madhab: sl.madhab, userOffsets: sl.offsets
    });
    function toIcsUtc(ms) {
      var d = new Date(ms);
      return d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) + 'T' +
        pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + '00Z';
    }
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Al-Ehsan Islamic Sanctuary//Prayer Timings//EN',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:Al-Ehsan Salat - ' + c.name
    ];
    var stamp = toIcsUtc(Date.now());
    sched.forEach(function (day) {
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (pk) {
        var ms = day[pk];
        if (!ms) return;
        lines.push('BEGIN:VEVENT');
        lines.push('UID:ae-' + day.meta.dateKey + '-' + pk + '@al-ehsan.local');
        lines.push('DTSTAMP:' + stamp);
        lines.push('DTSTART:' + toIcsUtc(ms));
        lines.push('DTEND:' + toIcsUtc(ms + 15 * 60000));
        lines.push('SUMMARY:' + PRAYER_LABELS[pk].en + ' Salah (' + c.name + ')');
        lines.push('DESCRIPTION:Al-Ehsan Prayer Schedule (' + sl.method + ', ' + sl.madhab + ')');
        lines.push('END:VEVENT');
      });
    });
    lines.push('END:VCALENDAR');
    var icsText = lines.join('\r\n');
    var filename = 'al-ehsan-salat-' + c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-30days.ics';
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.exportCalendarIcs === 'function') {
        global.AndroidBridge.exportCalendarIcs(icsText, filename);
        toast(tr('30-day schedule saved', '۳۰ دن کا جدول محفوظ ہو گیا'));
        return;
      }
      var blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      toast(tr('30-day schedule saved', '۳۰ دن کا جدول محفوظ ہو گیا'));
    } catch (_) {
      copyPlain(icsText, tr('Schedule copied', 'جدول کاپی ہو گیا'));
    }
  }

  function renderSalatTimings(arg1, arg2) {
    runCleanups();
    injectStyles();
    ensureTaleemAudioMap();
    var st = ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Prayer Timings', 'اوقاتِ نماز'), { back: 'salat', product: 'salat', showSearch: false });

    var TIMINGS_TABS = [
      { id: 'today', fid: 'timings_tab_today', en: "Today's Timetable", ur: 'آج کے اوقات' },
      { id: '7d', fid: 'timings_tab_7d', en: '7-Day Timetable', ur: '۷ دن کا جدول' },
      { id: '30d', fid: 'timings_tab_30d', en: '30-Day Monthly Timetable', ur: '۳۰ دن کا جدول' }
    ];
    var showExtra = false;
    var initTabs = dsmOrder(TIMINGS_TABS, 'fid');
    var activeTab = initTabs.length ? initTabs[0].id : ''; // 'today' | '7d' | '30d' | ''

    function buildAtmosphericSolarSvg(today, nowMs) {
      var isDay = today && today.sunrise && today.maghrib && nowMs >= today.sunrise && nowMs <= today.maghrib;
      var p = 0.5;
      if (isDay) {
        p = Math.max(0, Math.min(1, (nowMs - today.sunrise) / Math.max(1, today.maghrib - today.sunrise)));
      } else if (today && today.maghrib) {
        var nightLen = 12 * 3600000;
        var elap = nowMs > today.maghrib ? (nowMs - today.maghrib) : Math.max(0, nightLen - (today.sunrise - nowMs));
        p = Math.max(0.05, Math.min(0.95, elap / nightLen));
      }
      var cx = 160, cy = 88, r = 74;
      var angle = Math.PI * (1 - p);
      var sx = (cx + r * Math.cos(angle)).toFixed(1);
      var sy = (cy - r * Math.sin(angle)).toFixed(1);
      var arcX0 = (cx - r).toFixed(1), arcX1 = (cx + r).toFixed(1);
      var progressPath = 'M ' + arcX0 + ' ' + cy + ' A ' + r + ' ' + r + ' 0 0 1 ' + sx + ' ' + sy;

      return '<svg viewBox="0 0 320 104" style="width:100%;max-width:320px;height:auto;display:block;margin:2px auto 6px;" aria-hidden="true">' +
        '<defs>' +
        '<linearGradient id="dsmSkyGlow" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#f2d282" stop-opacity="0.22"/><stop offset="100%" stop-color="#f2d282" stop-opacity="0"/>' +
        '</linearGradient>' +
        '<radialGradient id="dsmOrbHalo"><stop offset="0%" stop-color="#fff4c4" stop-opacity="0.95"/><stop offset="55%" stop-color="#f2d282" stop-opacity="0.38"/><stop offset="100%" stop-color="#f2d282" stop-opacity="0"/></radialGradient>' +
        '</defs>' +
        /* Twinkling dusk stars */
        '<circle cx="48" cy="24" r="1.2" fill="#f8f5ec" opacity="0.65"/><circle cx="76" cy="14" r="1" fill="#f2d282" opacity="0.55"/>' +
        '<circle cx="262" cy="20" r="1.4" fill="#f8f5ec" opacity="0.7"/><circle cx="286" cy="34" r="1" fill="#f2d282" opacity="0.5"/>' +
        /* Horizon glow & mosque silhouette */
        '<ellipse cx="160" cy="88" rx="135" ry="24" fill="url(#dsmSkyGlow)"/>' +
        '<path d="M 16 96 L 16 88 L 46 88 Q 54 78 62 88 L 96 88 L 98 76 L 100 88 L 132 88 Q 148 72 164 88 L 218 88 L 220 75 L 222 88 L 258 88 Q 266 80 274 88 L 304 88 L 304 96 Z" fill="rgba(5,18,22,0.48)"/>' +
        /* Full dashed trajectory arc */
        '<path d="M ' + arcX0 + ' ' + cy + ' A ' + r + ' ' + r + ' 0 0 1 ' + arcX1 + ' ' + cy + '" fill="none" stroke="rgba(242,210,130,0.26)" stroke-width="2.2" stroke-dasharray="4 4"/>' +
        /* Luminous elapsed progress arc */
        '<path d="' + progressPath + '" fill="none" stroke="' + (isDay ? '#f2d282' : '#7ee3be') + '" stroke-width="3" stroke-linecap="round"/>' +
        '<line x1="28" y1="88" x2="292" y2="88" stroke="rgba(246,243,234,0.24)" stroke-width="1"/>' +
        /* Sun or Crescent Orb with halo */
        '<circle cx="' + sx + '" cy="' + sy + '" r="18" fill="url(#dsmOrbHalo)"/>' +
        (isDay
          ? '<circle cx="' + sx + '" cy="' + sy + '" r="7.5" fill="#fff3c4" stroke="#f2d282" stroke-width="1.5"/>'
          : '<circle cx="' + sx + '" cy="' + sy + '" r="7" fill="#d9f7ec"/><circle cx="' + (parseFloat(sx) + 3).toFixed(1) + '" cy="' + (parseFloat(sy) - 2).toFixed(1) + '" r="5.5" fill="#123c42"/>') +
        '</svg>';
    }

    function renderScheduleTable(daysCount) {
      var sl = getSalatCfg();
      var c = sl.city;
      var sched = Astro.computePrayerSchedule(new Date(), daysCount, c.lat, c.lon, {
        timeZone: c.tz, method: sl.method, madhab: sl.madhab, userOffsets: sl.offsets
      });
      var fmtShort = function (ms) { return formatMsInTz(ms, c.tz, sl.format24); };
      var off = sl.hijriOffset || 0;
      var h = '<div class="dsm-card" style="padding:12px;">';
      var tblTitle = daysCount === 7
        ? dsmTitle('timings_tab_7d', '7-Day Prayer Timetable', '۷ دن کا جدولِ نماز')
        : dsmTitle('timings_tab_30d', '30-Day & Ramadan Timetable', '۳۰ دن اور رمضان جدولِ نماز');
      h += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(tblTitle) + '</strong>';
      h += '<span class="dsm-muted">' + esc(c.name) + '</span></div>';
      h += '<div class="dsm-table-wrap"><table class="dsm-table"><thead><tr>';
      h += '<th>' + esc(tr('Date', 'تاریخ')) + '</th>';
      ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (pk) {
        h += '<th>' + esc(prayerLabel(pk)) + '</th>';
      });
      h += '</tr></thead><tbody>';
      sched.forEach(function (day, idx) {
        var dk = (day.meta && day.meta.dateKey) || '';
        var p = dk.split('-');
        var hi = p.length === 3 ? gregorianToHijri(+p[0], +p[1], +p[2], off) : null;
        var isRam = hi && hi.month === 9;
        var rowCls = (idx === 0 ? 'is-today ' : '') + (isRam ? 'is-ramadan' : '');
        var dateLbl = p.length === 3 ? (p[2] + '/' + p[1]) : ('D' + (idx + 1));
        var hLbl = hi ? (hi.day + ' ' + (isUr() ? HIJRI_MONTHS_UR[hi.month] : HIJRI_MONTHS_EN[hi.month]).slice(0, 5)) : '';
        h += '<tr class="' + rowCls.trim() + '">';
        h += '<td><div>' + esc(dateLbl) + '</div><div style="font-size:0.68rem;opacity:0.78;">' + esc(hLbl) + (isRam ? ' ☾' : '') + '</div></td>';
        h += '<td>' + esc(fmtShort(day.fajr)) + '</td>';
        h += '<td>' + esc(fmtShort(day.sunrise)) + '</td>';
        h += '<td>' + esc(fmtShort(day.dhuhr)) + '</td>';
        h += '<td>' + esc(fmtShort(day.asr)) + '</td>';
        h += '<td>' + esc(fmtShort(day.maghrib)) + '</td>';
        h += '<td>' + esc(fmtShort(day.isha)) + '</td>';
        h += '</tr>';
      });
      h += '</tbody></table></div>';
      h += '<div class="dsm-muted" style="font-size:0.76rem;margin-top:8px;">' + esc(tr('Suhoor ends at Fajr · Iftar begins at Maghrib · Ramadan days marked with ☾', 'سحری فجر پر ختم · افطار مغرب پر شروع · رمضان کے دن ☾ سے نمایاں ہیں')) + '</div>';
      h += '</div>';
      return h;
    }

    function draw() {
      var info = computeTodayLive();
      var sl = getSalatCfg();
      if (!info) {
        root.innerHTML = '<div class="dsm-wrap"><div class="dsm-card">' + esc(tr('Loading prayer times...', 'اوقاتِ نماز لوڈ ہو رہے ہیں...')) + '</div></div>';
        return;
      }
      var today = info.today;
      var live = info.live;
      var nowMs = Date.now();
      var fmt = function (ms) { return formatMsInTz(ms, sl.city.tz, sl.format24); };
      var hijriStr = formatHijriStr(new Date(), (AE && typeof AE.getEffectiveHijriOffset === 'function') ? AE.getEffectiveHijriOffset() : sl.hijriOffset);

      var visibleTabs = dsmOrder(TIMINGS_TABS, 'fid');
      if (visibleTabs.length && !visibleTabs.some(function (t) { return t.id === activeTab; })) {
        activeTab = visibleTabs[0].id;
      } else if (!visibleTabs.length) {
        activeTab = '';
      }
      var hasTodayTab = visibleTabs.some(function (t) { return t.id === 'today'; });
      var makruhDefs = [
        { fid: 'makruh_imsak', en: 'Imsak (Suhoor Caution)', ur: 'امساک (احتیاطِ سحری)', val: fmt(today.imsak) },
        { fid: 'makruh_sunrise', en: 'Sunrise Makruh (Prohibited)', ur: 'طلوع مکروہ (ممنوع)', val: fmt(today.makruh.sunrise[0]) + ' - ' + fmt(today.makruh.sunrise[1]) },
        { fid: 'makruh_ishraq', en: 'Ishraq / Duha Window', ur: 'اشراق و چاشت', val: fmt(today.ishraq) + ' - ' + fmt(today.duhaEnd) },
        { fid: 'makruh_zawal', en: 'Zawal / Istiwa (Makruh)', ur: 'زوال / استواء (مکروہ)', val: fmt(today.makruh.istiwa[0]) + ' - ' + fmt(today.makruh.istiwa[1]) },
        { fid: 'makruh_sunset', en: 'Sunset Makruh (Prohibited)', ur: 'غروب مکروہ (ممنوع)', val: fmt(today.makruh.sunset[0]) + ' - ' + fmt(today.makruh.sunset[1]) },
        { fid: 'makruh_midnight', en: 'Islamic Midnight', ur: 'نصف شب شرعی', val: fmt(today.islamicMidnight) },
        { fid: 'makruh_tahajjud', en: 'Last Third / Tahajjud', ur: 'آخری تہائی / تہجد', val: fmt(today.tahajjudLastThird) }
      ];
      var visibleMakruhExtras = dsmVis('timings_makruh') ? dsmOrder(makruhDefs, 'fid') : [];
      var showMakruh = visibleMakruhExtras.length > 0;
      var showIcs = dsmVis('timings_ics_export');
      var showTodayCol = hasTodayTab || showMakruh;

      var html = '<div class="dsm-wrap dsm-timings-wrap">';

      // 2-Col Desktop Deck: Atmospheric Dusk Hero + Today's Prayers (above full-width 7d/30d timetable)
      html += '<div class="dsm-timings-deck"' + (showTodayCol ? '' : ' style="grid-template-columns:1fr;"') + '>';

      // Col 1: Atmospheric Dusk Sky Solar-Arc Hero
      html += '<div class="dsm-timings-hero-col">';
      html += '<div class="dsm-solar-hero">';
      html += '<div class="dsm-row-between" style="margin-bottom:4px;">';
      html += '<span style="font-size:0.84rem;opacity:0.9;">' + esc(sl.city.name) + ' · ' + esc(hijriStr) + '</span>';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-go-qibla" style="background:rgba(242,210,130,0.18);border-color:rgba(242,210,130,0.52);color:#fff8e6;min-height:40px;">' + ICONS.compass + ' ' + esc(tr('Qibla', 'قبلہ')) + '</button>';
      html += '</div>';

      html += buildAtmosphericSolarSvg(today, nowMs);

      html += '<div style="text-align:center;">';
      html += '<div style="font-size:0.86rem;opacity:0.92;">' + esc(prayerLabel(live.currentPrayer)) + ' · ' + esc(tr('until', 'تا')) + ' ' + esc(prayerLabel(live.nextPrayer)) + '</div>';
      html += '<div class="dsm-solar-countdown" id="dsm-live-cd">' + esc(formatDurationHMS(live.remainingMs)) + '</div>';
      html += '<div style="font-size:0.78rem;opacity:0.84;margin-top:2px;">' + esc(today.meta.methodName) + ' · ' + esc(sl.madhab === 'hanafi' ? tr('Hanafi', 'حنفی') : tr('Shafi', 'شافعی')) + '</div>';
      if (live.activeMakruh) {
        html += '<div style="margin-top:8px;display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(180,60,60,0.34);border:1px solid rgba(255,150,150,0.55);font-size:0.78rem;font-weight:700;">' + esc(tr('Makruh Time Active: ', 'مکروہ وقت: ')) + esc(live.activeMakruh.label) + '</div>';
      }
      html += '</div></div>';
      html += '</div>'; // end .dsm-timings-hero-col

      // Col 2: Today's 6-row Timetable + Tahajjud/Makruh (always visible beside Hero on desktop >= 960px, tab-gated on mobile)
      if (showTodayCol) {
        var hideTodayColOnMobile = hasTodayTab && activeTab !== 'today';
        html += '<div class="dsm-timings-today-col' + (hideTodayColOnMobile ? ' is-tab-hidden' : '') + '">';
        if (hasTodayTab) {
          var rows = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
          rows.forEach(function (pk) {
            var ms = today[pk];
            var isCur = live.currentPrayer === pk && typeof ms === 'number' && ms <= nowMs;
            var isPast = !isCur && ms < nowMs;
            var bellOn = !!sl.bells[pk];
            var offVal = (sl.offsets && sl.offsets[pk]) || 0;
            html += '<div class="dsm-prayer-row' + (isCur ? ' is-current' : (isPast ? ' is-past' : '')) + '">';
            html += '<div class="dsm-row">';
            html += '<strong style="font-size:1.02rem;">' + esc(prayerLabel(pk)) + '</strong>';
            if (isCur) html += '<span class="dsm-now-tag">' + esc(tr('Now', 'جاری')) + '</span>';
            if (offVal) html += '<span class="dsm-muted" style="font-size:0.74rem;">(' + (offVal > 0 ? '+' : '') + offVal + esc(tr('m', 'م')) + ')</span>';
            html += '</div>';
            html += '<div class="dsm-row">';
            html += '<span class="dsm-prayer-time">' + esc(fmt(ms)) + '</span>';
            html += '<button type="button" class="dsm-icon-btn' + (bellOn ? ' is-active' : '') + '" data-bell="' + pk + '" aria-label="' + esc(tr('Toggle alert for ', 'الرٹ تبدیل کریں ') + prayerLabel(pk)) + '">' + (bellOn ? ICONS.bellOn : ICONS.bellOff) + '</button>';
            html += '</div></div>';
          });
        }

        // Progressive Disclosure: Tahajjud & Makruh Times
        if (showMakruh) {
          html += '<button type="button" class="dsm-btn" id="dsm-toggle-makruh" style="width:100%;margin:8px 0 10px;" aria-expanded="' + (showExtra ? 'true' : 'false') + '">' +
            esc(dsmTitle('timings_makruh', 'Tahajjud & Makruh Times', 'تہجد اور مکروہ اوقات')) + (showExtra ? ' ▴' : ' ▾') + '</button>';

          if (showExtra) {
            html += '<div class="dsm-card">';
            visibleMakruhExtras.forEach(function (item, i) {
              html += '<div class="dsm-row-between" style="padding:8px 0;' + (i > 0 ? 'border-top:1px solid var(--dsm-border);' : '') + '">';
              html += '<span class="dsm-muted" style="font-weight:600;">' + esc(dsmTitle(item.fid, item.en, item.ur)) + '</span>';
              html += '<strong style="font-variant-numeric:tabular-nums;">' + esc(item.val) + '</strong>';
              html += '</div>';
            });
            html += '</div>';
          }
        }
        html += '</div>'; // end .dsm-timings-today-col
      }
      html += '</div>'; // end .dsm-timings-deck

      // Full-Width View Switcher & 7d/30d Ramadan Timetable
      if (visibleTabs.length) {
        html += '<div class="dsm-seg dsm-seg-3 dsm-timings-tabs" style="margin-bottom:12px;grid-template-columns:repeat(' + visibleTabs.length + ',minmax(0,1fr));">';
        visibleTabs.forEach(function (tab) {
          html += '<button type="button" data-sl-tab="' + esc(tab.id) + '" class="' + (activeTab === tab.id ? 'is-active' : '') + '">' + esc(dsmTitle(tab.fid, tab.en, tab.ur)) + '</button>';
        });
        html += '</div>';
      }

      if (activeTab === '7d' || activeTab === '30d') {
        html += '<div class="dsm-timings-schedule">' + renderScheduleTable(activeTab === '7d' ? 7 : 30) + '</div>';
      }

      // Bottom Row: City & Settings + Save to Calendar
      html += '<div class="dsm-row dsm-timings-footer" style="flex-wrap:wrap;margin-top:8px;">';
      html += '<button type="button" class="dsm-btn" id="dsm-city-change" style="flex:1;min-width:140px;">' + ICONS.pin + ' ' + esc(tr('City & Settings', 'شہر اور ترتیبات')) + '</button>';
      if (showIcs) {
        html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-export-ics" style="flex:1;min-width:160px;">' + esc(dsmTitle('timings_ics_export', 'Save to Calendar (.ICS)', 'کیلنڈر میں محفوظ کریں')) + '</button>';
      }
      html += '</div>';

      html += '</div>';
      root.innerHTML = html;

      var qBtn = root.querySelector('#dsm-go-qibla');
      if (qBtn) qBtn.addEventListener('click', function () { haptic(10); navigate('salat-qibla'); });
      root.querySelectorAll('[data-sl-tab]').forEach(function (b) {
        b.addEventListener('click', function () { haptic(8); activeTab = b.getAttribute('data-sl-tab'); draw(); });
      });
      root.querySelectorAll('[data-bell]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          var pk = b.getAttribute('data-bell');
          st.prayerBells[pk] = !st.prayerBells[pk];
          if (st.prayerBells[pk]) requestPrayerNotificationPermission();
          saveState();
          toast(prayerLabel(pk) + ': ' + (st.prayerBells[pk] ? tr('Alert On', 'الرٹ آن') : tr('Alert Off', 'الرٹ آف')));
          draw();
        });
      });
      var mBtn = root.querySelector('#dsm-toggle-makruh');
      if (mBtn) mBtn.addEventListener('click', function () { haptic(10); showExtra = !showExtra; draw(); });
      var cBtn = root.querySelector('#dsm-city-change');
      if (cBtn) cBtn.addEventListener('click', function () { haptic(10); renderSalatSettingsSheet(); });
      var icsBtn = root.querySelector('#dsm-export-ics');
      if (icsBtn) icsBtn.addEventListener('click', function () { haptic(12); exportMonthlyIcs(); });
    }

    draw();
    var secTimer = null;
    function tickSalatTimings() {
      if (document.hidden) return;
      if (!root || !document.body.contains(root) || root.dataset.route !== 'salat-timings') {
        stopSecTimer();
        return;
      }
      var info = computeTodayLive();
      if (info && info.live) {
        var cdEl = root.querySelector('#dsm-live-cd');
        if (cdEl) cdEl.textContent = formatDurationHMS(info.live.remainingMs);
        checkForegroundPrayerAlert(info);
      }
    }
    function startSecTimer() {
      if (secTimer !== null || document.hidden) return;
      secTimer = setInterval(tickSalatTimings, 1000);
    }
    function stopSecTimer() {
      if (secTimer !== null) { clearInterval(secTimer); secTimer = null; }
    }
    function onTimingsVis() {
      if (document.hidden) stopSecTimer();
      else if (root && document.body.contains(root) && root.dataset.route === 'salat-timings') {
        tickSalatTimings();
        startSecTimer();
      }
    }
    document.addEventListener('visibilitychange', onTimingsVis);
    startSecTimer();
    addCleanup(function () {
      document.removeEventListener('visibilitychange', onTimingsVis);
      stopSecTimer();
    });
    return function () { runCleanups(); };
  }

  // --- View: 'salat-inflight' (Interactive World Map + Date/Time Picker + 15 Presets) ---
  function renderSalatInflight(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var sl = getSalatCfg();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('In-Flight Namaz', 'دورانِ پرواز نماز'), { back: 'salat', product: 'salat', showSearch: false });

    var inf = st.inflight;
    if (!inf.from) inf.from = 'LHR';
    if (!inf.to) inf.to = 'DXB';
    if (!inf.altFt) inf.altFt = 37000;
    if (typeof inf.delayMin !== 'number') inf.delayMin = 0;

    function getDefaultDateStr() {
      var d = new Date();
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }
    function getDefaultTimeStr() {
      var d = new Date();
      return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }

    var todayISO = getDefaultDateStr();
    if (!inf.depDate || inf.depDate < todayISO) inf.depDate = todayISO;
    if (!inf.depTime) inf.depTime = getDefaultTimeStr();

    var pickingField = null; // 'from' | 'to' | null
    var apQuery = '';
    var progressFrac = 0.5;
    var showFiqh = false;
    var flightMapInst = null;
    var disposed = false;

    addCleanup(function () {
      disposed = true;
      if (flightMapInst && typeof flightMapInst.destroy === 'function') {
        try { flightMapInst.destroy(); } catch (_) {}
      }
      flightMapInst = null;
    });

    function wallClockInTzToUtcMs(y, m, d, hh, mm, tz) {
      var guessUtc = Date.UTC(y, m - 1, d, hh, mm, 0);
      if (!tz || typeof Intl === 'undefined' || !Intl.DateTimeFormat) {
        var localDt = new Date(y, m - 1, d, hh, mm, 0);
        return isFinite(localDt.getTime()) ? localDt.getTime() : Date.now();
      }
      try {
        var fmt = new Intl.DateTimeFormat('en-US', {
          timeZone: tz,
          year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', second: '2-digit',
          hour12: false
        });
        function partsToUtcMs(ms) {
          var pts = fmt.formatToParts(new Date(ms));
          var map = {};
          for (var i = 0; i < pts.length; i++) map[pts[i].type] = parseInt(pts[i].value, 10);
          var h24 = map.hour === 24 ? 0 : (map.hour || 0);
          return Date.UTC(map.year, (map.month || 1) - 1, map.day || 1, h24, map.minute || 0, map.second || 0);
        }
        var off1 = partsToUtcMs(guessUtc) - guessUtc;
        var refined = guessUtc - off1;
        var off2 = partsToUtcMs(refined) - refined;
        return guessUtc - off2;
      } catch (_) {
        var fb = new Date(y, m - 1, d, hh, mm, 0);
        return isFinite(fb.getTime()) ? fb.getTime() : Date.now();
      }
    }

    function computeDepartureMs(origTz) {
      if (inf.depDate && inf.depTime) {
        var dp = inf.depDate.split('-');
        var tp = inf.depTime.split(':');
        if (dp.length === 3 && tp.length >= 2) {
          var ms = wallClockInTzToUtcMs(+dp[0], +dp[1], +dp[2], +tp[0], +tp[1], origTz);
          if (isFinite(ms)) return ms;
        }
      }
      return Date.now();
    }

    function cabinSvg(relDeg) {
      var r = (typeof relDeg === 'number' && isFinite(relDeg)) ? relDeg : 0;
      return '<svg viewBox="0 0 120 120" style="width:92px;height:92px;flex-shrink:0;" aria-hidden="true">' +
        '<circle cx="60" cy="60" r="54" fill="rgba(217,181,97,0.08)" stroke="rgba(217,181,97,0.35)" stroke-width="1.5"/>' +
        '<text x="60" y="16" text-anchor="middle" fill="rgba(245,242,232,0.78)" font-size="8.5" font-weight="700">' + esc(tr('NOSE', 'آگے')) + '</text>' +
        '<path d="M60 28 L64 46 L86 58 L86 64 L64 58 L64 78 L73 86 L73 91 L60 87 L47 91 L47 86 L56 78 L56 58 L34 64 L34 58 L56 46 Z" fill="rgba(245,242,232,0.84)"/>' +
        '<g id="dsm-cabin-arrow" transform="rotate(' + r.toFixed(1) + ' 60 60)">' +
        '<line x1="60" y1="60" x2="60" y2="12" stroke="#f2d282" stroke-width="3" stroke-linecap="round"/>' +
        '<polygon points="60,6 54,18 66,18" fill="#f2d282"/>' +
        '</g>' +
        '</svg>';
    }

    // Ensure MyQuranFlightMap script is loaded when map option is visible
    if (dsmVis('inflight_map')) {
      ensureFlightMap().then(function (lib) {
        if (!disposed && lib && document.body.contains(root) && !flightMapInst && dsmVis('inflight_map')) draw();
      });
    }

    function draw() {
      if (flightMapInst && typeof flightMapInst.destroy === 'function') {
        try { flightMapInst.destroy(); } catch (_) {}
      }
      flightMapInst = null;

      var orig = (Airports && Airports.get) ? (Airports.get(inf.from) || Airports.get('LHR')) : { iata: 'LHR', name: 'London Heathrow', lat: 51.47, lon: -0.45, tz: 'Europe/London' };
      var dest = (Airports && Airports.get) ? (Airports.get(inf.to) || Airports.get('DXB')) : { iata: 'DXB', name: 'Dubai', lat: 25.25, lon: 55.36, tz: 'Asia/Dubai' };
      if (orig.iata === dest.iata && Airports) dest = Airports.get(orig.iata === 'DXB' ? 'LHR' : 'DXB') || dest;

      var durMin = (Airports && Airports.estimateDurationMin) ? Math.max(45, Airports.estimateDurationMin(orig, dest) || 410) : 410;
      var tStart = computeDepartureMs(orig && orig.tz) + (inf.delayMin || 0) * 60000;
      var tEnd = tStart + durMin * 60000;
      var altM = (inf.altFt || 37000) * 0.3048;

      var solved = null;
      try {
        if (Astro && Astro.solveInFlightPrayers) {
          var route = Astro.buildRoute(orig.lat, orig.lon, dest.lat, dest.lon);
          solved = Astro.solveInFlightPrayers({
            trajectory: route,
            origin: orig,
            dest: dest,
            tStart: tStart,
            tEnd: tEnd,
            methodId: sl.method || 'MWL',
            madhab: sl.madhab || 'hanafi',
            cruiseAltM: altM,
            destIata: dest.iata
          });
        }
      } catch (_) {}

      function computeCalloutForFrac(fracVal) {
        var snapIdx = solved && solved.snapshots && solved.snapshots.length
          ? Math.min(solved.snapshots.length - 1, Math.max(0, Math.round(fracVal * (solved.snapshots.length - 1))))
          : 0;
        var snap = solved && solved.snapshots ? solved.snapshots[snapIdx] : null;
        var co = (snap && Astro && Astro.getCabinQiblaCallout)
          ? Astro.getCabinQiblaCallout(snap.qiblaDeg, snap.trackDeg)
          : { relDeg: 0, clockLabel: "12 o'clock", sectorEn: 'Straight Ahead', sectorUr: 'بالکل سامنے' };
        var signedRel = co.relDeg > 180 ? Math.round(360 - co.relDeg) : Math.round(co.relDeg);
        var relStr = co.relDeg === 0 ? tr('Straight Ahead', 'بالکل سامنے') :
          (co.relDeg <= 180 ? (signedRel + '° ' + tr('Right of Nose', 'جہاز کی ناک کے دائیں')) : (signedRel + '° ' + tr('Left of Nose', 'جہاز کی ناک کے بائیں')));
        return { callout: co, relDirStr: relStr };
      }

      var curCo = computeCalloutForFrac(progressFrac);
      var presets = (Airports && typeof Airports.presets === 'function') ? Airports.presets() : [];

      var showPresets = dsmVis('inflight_presets');
      var showMap = dsmVis('inflight_map');

      var html = '<div class="dsm-wrap">';

      // Header Altitude & School
      html += '<div class="dsm-row" style="justify-content:flex-end;margin-bottom:10px;">';
      html += '<span class="dsm-muted">' + esc(Math.round(inf.altFt).toLocaleString()) + ' ' + esc(tr('ft', 'فٹ')) + ' · ' + esc(sl.madhab === 'hanafi' ? tr('Hanafi', 'حنفی') : tr('Shafi', 'شافعی')) + '</span>';
      html += '</div>';

      // 15 Quick Route Presets (Horizontal scrollable chip strip)
      if (showPresets && presets.length) {
        var presetsTitle = dsmTitle('inflight_presets', 'Quick Flight Presets', 'مقبول بین الاقوامی پروازیں');
        html += '<div class="dsm-muted" style="font-size:0.78rem;font-weight:700;margin-bottom:4px;">' + esc(presetsTitle) + '</div>';
        html += '<div class="dsm-chips-scroll" role="group" aria-label="' + esc(presetsTitle) + '">';
        presets.forEach(function (pr) {
          var isAct = pr.from.iata === orig.iata && pr.to.iata === dest.iata;
          html += '<button type="button" class="dsm-chip' + (isAct ? ' is-active' : '') + '" data-preset-from="' + esc(pr.from.iata) + '" data-preset-to="' + esc(pr.to.iata) + '" style="min-height:40px;padding:6px 12px;">' + esc(pr.from.iata + ' → ' + pr.to.iata) + '</button>';
        });
        html += '</div>';
      }

      // 2-Column Desktop Flight Command Deck
      html += '<div class="dsm-inflight-deck">';
      html += '<div class="dsm-if-map-col">';

      // Origin / Destination Airport Buttons (preserving #dsm-if-from & #dsm-if-to + [data-pick-ap])
      html += '<div class="dsm-row" style="margin-bottom:10px;">';
      html += '<button type="button" id="dsm-if-from" class="dsm-btn" data-pick-ap="from" style="flex:1;flex-direction:column;gap:2px;padding:8px;">' +
        '<span style="font-size:1.15rem;font-weight:800;">' + esc(orig.iata) + '</span>' +
        '<span class="dsm-muted" style="font-size:0.74rem;">' + esc(orig.name) + '</span></button>';
      html += '<button type="button" class="dsm-icon-btn" id="dsm-swap-ap" aria-label="' + esc(tr('Swap airports', 'ایئرپورٹ بدلیں')) + '">⇄</button>';
      html += '<button type="button" id="dsm-if-to" class="dsm-btn" data-pick-ap="to" style="flex:1;flex-direction:column;gap:2px;padding:8px;">' +
        '<span style="font-size:1.15rem;font-weight:800;">' + esc(dest.iata) + '</span>' +
        '<span class="dsm-muted" style="font-size:0.74rem;">' + esc(dest.name) + '</span></button>';
      html += '</div>';

      // Searchable Airport Picker Panel
      if (pickingField) {
        html += '<div class="dsm-card">';
        html += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(pickingField === 'from' ? tr('Departure Airport', 'روانگی کا ایئرپورٹ') : tr('Arrival Airport', 'منزل کا ایئرپورٹ')) + '</strong>';
        html += '<button type="button" class="dsm-clear-btn" id="dsm-ap-close" aria-label="' + esc(tr('Close', 'بند کریں')) + '">✕</button></div>';
        html += '<input type="search" id="dsm-ap-q" class="dsm-input" value="' + esc(apQuery) + '" placeholder="' + esc(tr('Search airport or city (London, Dubai, Jeddah...)', 'ایئرپورٹ یا شہر تلاش کریں (لندن، دبئی، جدہ...)')) + '">';
        html += '<div id="dsm-ap-results" class="dsm-chips" style="margin-top:8px;margin-bottom:0;"></div></div>';
      }

      // Flight Date & Departure Time Picker
      html += '<div class="dsm-card" style="padding:12px;">';
      html += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong style="font-size:0.88rem;">' + esc(tr('Flight Date & Departure Time', 'پرواز کی تاریخ اور وقتِ روانگی')) + '</strong>';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-if-now" style="min-height:36px;padding:4px 10px;">' + esc(tr('Now', 'ابھی')) + '</button></div>';
      html += '<div class="dsm-row" style="flex-wrap:wrap;">';
      html += '<input type="date" id="dsm-if-date" class="dsm-input" value="' + esc(inf.depDate) + '" style="flex:1;min-width:130px;" aria-label="' + esc(tr('Departure Date', 'روانگی کی تاریخ')) + '">';
      html += '<input type="time" id="dsm-if-time" class="dsm-input" value="' + esc(inf.depTime) + '" style="flex:1;min-width:110px;" aria-label="' + esc(tr('Departure Time', 'روانگی کا وقت')) + '">';
      html += '</div></div>';

      // Dark Cabin Hero with REAL Interactive MyQuranFlightMap Great-Circle World Trajectory Map!
      if (showMap) {
        var distKm = solved ? Math.round(solved.distKm) : 5497;
        var durStr = formatDurationHM(durMin * 60000);
        var mapTitle = dsmTitle('inflight_map', 'Interactive World Route Map', 'پرواز کا عالمی نقشہ');
        html += '<div class="dsm-route-hero">';
        html += '<div style="font-size:0.74rem;opacity:0.82;margin-bottom:4px;">' + esc(mapTitle) + '</div>';
        html += '<div class="dsm-row-between" style="font-weight:800;font-size:1.06rem;"><span>' + esc(orig.iata) + '</span><span style="color:#f2d282;">✈ ' + esc(durStr) + ' · ' + distKm.toLocaleString() + ' ' + esc(tr('km', 'کلومیٹر')) + '</span><span>' + esc(dest.iata) + '</span></div>';
        html += '<div id="dsm-if-map-wrap" class="dsm-fmap-host" aria-label="' + esc(mapTitle) + '"></div>';
        html += '<div class="dsm-row-between" style="font-size:0.78rem;opacity:0.88;"><span>' + esc(tr('Dep: ', 'روانگی: ')) + esc(formatMsInTz(tStart, orig.tz, sl.format24)) + ' (' + esc(orig.iata) + ')</span>' +
          '<span>' + esc(tr('Arr: ', 'آمد: ')) + esc(formatMsInTz(tEnd, dest.tz, sl.format24)) + ' (' + esc(dest.iata) + ')</span></div>';
        html += '</div>';
      }

      // Interactive Flight Delayed? Shift Time Stepper
      var delayLbl = inf.delayMin === 0 ? tr('On Time', 'بر وقت') : ((inf.delayMin > 0 ? '+' : '') + inf.delayMin + tr('m', ' منٹ'));
      html += '<div class="dsm-card" style="padding:12px;">';
      html += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong style="font-size:0.9rem;">' + esc(tr('Flight Delayed? Shift Time', 'پرواز میں تاخیر؟ وقت تبدیل کریں')) + '</strong>';
      html += '<span class="dsm-source-pill">' + esc(delayLbl) + '</span></div>';
      html += '<div class="dsm-chips" style="margin-bottom:0;">';
      [[-30, tr('-30m', '-۳۰م')], [15, tr('+15m', '+۱۵م')], [30, tr('+30m', '+۳۰م')], [60, tr('+1h', '+۱گھنٹہ')], [0, tr('Reset', 'ری سیٹ')]].forEach(function (step) {
        html += '<button type="button" class="dsm-chip" data-delay="' + step[0] + '" style="min-height:42px;flex:1;justify-content:center;">' + esc(step[1]) + '</button>';
      });
      html += '</div></div>';
      html += '</div>'; // end .dsm-if-map-col

      var evs = (solved && solved.events) ? solved.events : [];

      function buildCabinQiblaHtml() {
        var ch = '<div class="dsm-route-hero" style="background:linear-gradient(145deg,#0d2e29 0%,#081f1c 100%);">';
        ch += '<div class="dsm-row">';
        ch += cabinSvg(curCo.callout.relDeg);
        ch += '<div style="min-width:0;flex:1;">';
        ch += '<div style="font-size:0.78rem;color:#9cf5da;font-weight:700;text-transform:uppercase;">' + esc(dsmTitle('inflight_cabin_qibla', 'Cabin Qibla & Slider', 'کابینہ میں قبلہ رخ')) + '</div>';
        ch += '<div id="dsm-cabin-clock" style="font-size:1.15rem;font-weight:800;color:#f2d282;margin:3px 0;">' + esc(tr('Qibla: ', 'قبلہ: ')) + esc(localizeClockLabel(curCo.callout.clockLabel)) + '</div>';
        ch += '<div id="dsm-cabin-rel" style="font-size:0.86rem;opacity:0.92;">' + esc(curCo.relDirStr) + '</div>';
        ch += '<div id="dsm-cabin-sec" style="font-size:0.82rem;opacity:0.84;margin-top:2px;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(tr(curCo.callout.sectorEn, curCo.callout.sectorUr)) + '</div>';
        ch += '</div></div>';
        ch += '<div style="margin-top:10px;"><label for="dsm-flt-prog" style="display:flex;justify-content:space-between;font-size:0.76rem;opacity:0.84;"><span>' + esc(tr('Takeoff', 'اڑان')) + '</span><span id="dsm-prog-lbl">' + esc(tr('Flight Progress: ', 'پرواز: ')) + Math.round(progressFrac * 100) + '%</span><span>' + esc(tr('Landing', 'آمد')) + '</span></label>';
        ch += '<input id="dsm-flt-prog" type="range" min="0" max="100" value="' + Math.round(progressFrac * 100) + '" style="width:100%;accent-color:#f2d282;margin-top:4px;"></div>';
        ch += '</div>';
        return ch;
      }

      function buildFiqhGuideHtml() {
        var fh = '<div style="margin-bottom:12px;">';
        fh += '<button type="button" class="dsm-btn" id="dsm-toggle-fiqh" style="width:100%;" aria-expanded="' + (showFiqh ? 'true' : 'false') + '">' +
          esc(dsmTitle('inflight_fiqh', 'Travel Fiqh & Seated Salah', 'مسافر کے مسائل و قصر')) + (showFiqh ? ' ▴' : ' ▾') + '</button>';
        if (showFiqh) {
          fh += '<div class="dsm-card" style="margin-top:8px;margin-bottom:0;">';
          fh += '<ul style="margin:0;padding-inline-start:18px;line-height:1.7;font-size:0.9rem;">';
          fh += '<li><strong>' + esc(tr('Hanafi Safar Distance:', 'شرعی سفر کی مسافت:')) + '</strong> ' + esc(tr('77.25 km (48 miles) from city boundary with intent to stay less than 15 days.', 'شہر کی آبادی سے ۷۷.۲۵ کلومیٹر (۴۸ میل) اور ۱۵ دن سے کم قیام کی نیت۔')) + '</li>';
          fh += '<li><strong>' + esc(tr('Qasr Shortening:', 'قصر نماز:')) + '</strong> ' + esc(tr("4-rak'ah Fard prayers (Dhuhr, Asr, Isha) are shortened to 2 rak'ahs. Fajr (2), Maghrib (3), and Witr (3) remain unchanged.", 'چار رکعت والی فرض نمازیں (ظہر، عصر، عشاء) دو رکعت قصر پڑھی جائیں گی۔ فجر، مغرب اور وتر پورے ہوں گے۔')) + '</li>';
          fh += '<li><strong>' + esc(tr('In-Flight Standing vs. Seated:', 'جہاز میں کھڑے یا بیٹھ کر نماز:')) + '</strong> ' + esc(tr('If the cabin crew permits praying standing in a safe open galley facing Qibla, pray standing. If seatbelt signs or space prevent standing, perform Fard prayer seated with gestures (Ishaarah) before the prayer time expires, facing Qibla as best as possible.', 'اگر کھڑے ہو کر قبلہ رخ نماز کی گنجائش ہو تو کھڑے ہو کر پڑھیں؛ اگر سیٹ بیلٹ یا جگہ کی مجبوری ہو تو وقت نکلنے سے پہلے سیٹ پر اشارے سے نماز ادا کر لیں۔')) + '</li>';
          fh += '</ul></div>';
        }
        fh += '</div>';
        return fh;
      }

      var miqatAndTimelineHtml = '';
      if (solved && solved.miqat) {
        miqatAndTimelineHtml += '<div class="dsm-card" style="border-color:var(--dsm-gold);background:var(--dsm-gold-soft);">';
        miqatAndTimelineHtml += '<strong>' + esc(tr('Miqat Crossing Detected: ', 'میقات کا مقام: ')) + esc(tr(solved.miqat.name, solved.miqat.nameUr)) + '</strong>';
        miqatAndTimelineHtml += '<div class="dsm-muted" style="margin-top:4px;">' + esc(tr('Wear Ihram by ', 'احرام باندھنے کا وقت ')) + esc(formatMsInTz(solved.miqat.ihramByMs, orig.tz, sl.format24)) + ' (' + esc(orig.iata) + ') · ' + esc(tr('Crossing at ', 'عبور ')) + esc(formatMsInTz(solved.miqat.crossingMs, orig.tz, sl.format24)) + '</div>';
        miqatAndTimelineHtml += '</div>';
      }

      miqatAndTimelineHtml += '<div class="dsm-card">';
      miqatAndTimelineHtml += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(tr('In-Flight Prayer Timeline', 'دورانِ پرواز اوقاتِ نماز')) + '</strong>';
      miqatAndTimelineHtml += '<span class="dsm-muted">' + esc(orig.iata + ' · ' + dest.iata + ' · ' + tr('Elapsed', 'دورانیہ')) + '</span></div>';

      if (solved && solved.startState) {
        miqatAndTimelineHtml += '<div class="dsm-muted" style="font-size:0.82rem;margin-bottom:10px;">' + esc(tr('Active at Takeoff: ', 'اڑان کے وقت جاری نماز: ')) + '<strong>' + esc(prayerLabel(solved.startState.currentPrayer)) + '</strong></div>';
      }

      if (!evs.length) {
        miqatAndTimelineHtml += '<p class="dsm-muted">' + esc(tr('No new prayer starts during this flight. Pray before boarding or after landing.', 'اس پرواز کے دوران کوئی نئی نماز شروع نہیں ہوتی۔ سوار ہونے سے پہلے یا اترنے کے بعد نماز ادا کریں۔')) + '</p>';
      } else {
        evs.forEach(function (ev) {
          var elapsedMs = Math.max(0, ev.timeMs - tStart);
          var elapStr = '+' + formatDurationHM(elapsedMs);
          var evCallout = ev.cabinQibla ? localizeClockLabel(ev.cabinQibla.clockLabel) : '';
          miqatAndTimelineHtml += '<div style="padding:10px 0;border-top:1px solid var(--dsm-border);">';
          miqatAndTimelineHtml += '<div class="dsm-row-between"><strong>' + esc(prayerLabel(ev.prayer)) + '</strong><span class="dsm-source-pill">' + esc(tr('Qibla: ', 'قبلہ: ')) + esc(evCallout) + '</span></div>';
          miqatAndTimelineHtml += '<div class="dsm-triple-grid">';
          miqatAndTimelineHtml += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(orig.iata) + '</div><div class="dsm-triple-val">' + esc(formatMsInTz(ev.timeMs, orig.tz, sl.format24)) + '</div></div>';
          miqatAndTimelineHtml += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(dest.iata) + '</div><div class="dsm-triple-val">' + esc(formatMsInTz(ev.timeMs, dest.tz, sl.format24)) + '</div></div>';
          miqatAndTimelineHtml += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Elapsed', 'دورانیہ')) + '</div><div class="dsm-triple-val">' + esc(elapStr) + '</div></div>';
          miqatAndTimelineHtml += '</div></div>';
        });
      }
      miqatAndTimelineHtml += '</div>';

      var ifSideBlocks = dsmOrder([
        { fid: 'inflight_cabin_qibla', kind: 'cabin', render: buildCabinQiblaHtml },
        { fid: 'inflight_fiqh', kind: 'fiqh', render: buildFiqhGuideHtml }
      ], 'fid');

      html += '<div class="dsm-if-side-col">';
      if (ifSideBlocks.length === 2) {
        html += ifSideBlocks[0].render();
        html += miqatAndTimelineHtml;
        html += ifSideBlocks[1].render();
      } else if (ifSideBlocks.length === 1) {
        if (ifSideBlocks[0].kind === 'cabin') {
          html += ifSideBlocks[0].render();
          html += miqatAndTimelineHtml;
        } else {
          html += miqatAndTimelineHtml;
          html += ifSideBlocks[0].render();
        }
      } else {
        html += miqatAndTimelineHtml;
      }
      html += '</div>'; // end .dsm-if-side-col
      html += '</div>'; // end .dsm-inflight-deck
      html += '</div>';
      root.innerHTML = html;

      // Mount real interactive MyQuranFlightMap inside #dsm-if-map-wrap
      var mapWrap = root.querySelector('#dsm-if-map-wrap');
      var mapPrayers = evs.map(function (ev, i) {
        var frac = (tEnd > tStart) ? Math.max(0, Math.min(1, (ev.timeMs - tStart) / (tEnd - tStart))) : 0.5;
        return {
          id: ev.prayer + '_' + i,
          key: ev.prayer,
          name: prayerLabel(ev.prayer),
          lat: ev.lat,
          lon: ev.lon,
          frac: frac,
          timeStr: formatMsInTz(ev.timeMs, orig.tz, sl.format24)
        };
      });

      function updateMapForFrac(f) {
        if (!flightMapInst) return;
        var curMs = tStart + f * (tEnd - tStart);
        flightMapInst.render({
          origin: orig,
          dest: dest,
          progress: f,
          timeUtc: new Date(curMs),
          miqat: solved && solved.miqat ? { lat: solved.miqat.lat, lon: solved.miqat.lon, name: tr(solved.miqat.name, solved.miqat.nameUr) } : null,
          prayers: mapPrayers,
          includeMakkah: true
        });
      }

      if (mapWrap && global.MyQuranFlightMap && typeof global.MyQuranFlightMap.createFlightMap === 'function') {
        flightMapInst = global.MyQuranFlightMap.createFlightMap(mapWrap, {
          onSelectPrayer: function (pr) {
            if (!pr) return;
            haptic(8);
            if (typeof pr.frac === 'number' && isFinite(pr.frac)) {
              progressFrac = pr.frac;
              var slider = root.querySelector('#dsm-flt-prog');
              if (slider) slider.value = Math.round(progressFrac * 100);
              syncSliderDom(progressFrac);
            }
            toast((pr.name || '') + (pr.timeStr ? (' · ' + pr.timeStr) : ''));
          }
        });
        updateMapForFrac(progressFrac);
      } else if (mapWrap) {
        mapWrap.innerHTML = '<div style="height:100%;display:flex;align-items:center;justify-content:center;color:#f2d282;font-size:0.84rem;">' + esc(tr('Loading flight map...', 'پرواز کا نقشہ لوڈ ہو رہا ہے...')) + '</div>';
      }

      function syncSliderDom(f) {
        var cObj = computeCalloutForFrac(f);
        var arr = root.querySelector('#dsm-cabin-arrow');
        if (arr) arr.setAttribute('transform', 'rotate(' + ((cObj.callout.relDeg || 0).toFixed(1)) + ' 60 60)');
        var clk = root.querySelector('#dsm-cabin-clock');
        if (clk) clk.textContent = tr('Qibla: ', 'قبلہ: ') + localizeClockLabel(cObj.callout.clockLabel);
        var rel = root.querySelector('#dsm-cabin-rel');
        if (rel) rel.textContent = cObj.relDirStr;
        var sec = root.querySelector('#dsm-cabin-sec');
        if (sec) sec.textContent = tr(cObj.callout.sectorEn, cObj.callout.sectorUr);
        var pl = root.querySelector('#dsm-prog-lbl');
        if (pl) pl.textContent = tr('Flight Progress: ', 'پرواز: ') + Math.round(f * 100) + '%';
        updateMapForFrac(f);
      }

      // Bindings
      root.querySelectorAll('[data-preset-from]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          inf.from = b.getAttribute('data-preset-from');
          inf.to = b.getAttribute('data-preset-to');
          pickingField = null;
          saveState();
          draw();
        });
      });
      root.querySelectorAll('[data-pick-ap]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          pickingField = b.getAttribute('data-pick-ap');
          apQuery = '';
          draw();
          var inp = root.querySelector('#dsm-ap-q');
          if (inp) inp.focus();
        });
      });
      var swapBtn = root.querySelector('#dsm-swap-ap');
      if (swapBtn) swapBtn.addEventListener('click', function () {
        haptic(12);
        var tmp = inf.from; inf.from = inf.to; inf.to = tmp;
        saveState(); draw();
      });
      var apClose = root.querySelector('#dsm-ap-close');
      if (apClose) apClose.addEventListener('click', function () { pickingField = null; draw(); });
      var apResEl = root.querySelector('#dsm-ap-results');
      function renderApResults() {
        if (!apResEl) return;
        var list = (Airports && Airports.search) ? Airports.search(apQuery, 10) : [];
        if (!list.length) {
          apResEl.innerHTML = '<span class="dsm-muted" style="font-size:0.8rem;">' + esc(tr('No airports matched.', 'کوئی ایئرپورٹ نہیں ملا۔')) + '</span>';
          return;
        }
        apResEl.innerHTML = list.map(function (ap) {
          return '<button type="button" class="dsm-chip" data-choose-ap="' + esc(ap.iata) + '"><strong>' + esc(ap.iata) + '</strong> ' + esc(ap.name) + '</button>';
        }).join('');
      }
      renderApResults();
      var apInp = root.querySelector('#dsm-ap-q');
      if (apInp) apInp.addEventListener('input', function () { apQuery = apInp.value; renderApResults(); });
      if (apResEl) {
        apResEl.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-choose-ap]');
          if (!b) return;
          haptic(12);
          inf[pickingField] = b.getAttribute('data-choose-ap');
          pickingField = null;
          saveState();
          draw();
        });
      }
      var dateInp = root.querySelector('#dsm-if-date');
      if (dateInp) dateInp.addEventListener('change', function () {
        if (dateInp.value) { inf.depDate = dateInp.value; saveState(); draw(); }
      });
      var timeInp = root.querySelector('#dsm-if-time');
      if (timeInp) timeInp.addEventListener('change', function () {
        if (timeInp.value) { inf.depTime = timeInp.value; saveState(); draw(); }
      });
      var nowBtn = root.querySelector('#dsm-if-now');
      if (nowBtn) nowBtn.addEventListener('click', function () {
        haptic(8);
        inf.depDate = getDefaultDateStr();
        inf.depTime = getDefaultTimeStr();
        inf.delayMin = 0;
        saveState();
        draw();
      });
      root.querySelectorAll('[data-delay]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          var d = parseInt(b.getAttribute('data-delay'), 10);
          inf.delayMin = d === 0 ? 0 : (inf.delayMin + d);
          saveState();
          draw();
        });
      });
      var progSlider = root.querySelector('#dsm-flt-prog');
      if (progSlider) progSlider.addEventListener('input', function () {
        progressFrac = parseInt(progSlider.value, 10) / 100;
        syncSliderDom(progressFrac);
      });
      var fiqhBtn = root.querySelector('#dsm-toggle-fiqh');
      if (fiqhBtn) fiqhBtn.addEventListener('click', function () { haptic(10); showFiqh = !showFiqh; draw(); });
    }

    draw();
    return function () { runCleanups(); };
  }

  // --- View: 'salat-qibla' (3D SO(3) Tilt-Compensated Compass + Strict Source Lock + Edge Guards + City/GPS) ---
  function renderSalatQibla(arg1, arg2) {
    runCleanups();
    injectStyles();
    var sl = getSalatCfg();
    var c = sl.city;
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Qibla Compass', 'قبلہ کمپاس'), { back: 'salat', product: 'salat', showSearch: false });

    var DEG = Math.PI / 180;
    var RAD = 180 / Math.PI;
    var nowDt = new Date();
    var validCoords = typeof c.lat === 'number' && isFinite(c.lat) && Math.abs(c.lat) <= 90 &&
      typeof c.lon === 'number' && isFinite(c.lon) && Math.abs(c.lon) <= 180;

    var qibla = (Astro && validCoords)
      ? Astro.computeQibla(c.lat, c.lon)
      : { bearing: null, distKm: null, distMi: null, cardinal16: null, status: 'invalid_coords', isAtKaaba: false, isAntipode: false };
    var hasValidQibla = Boolean(qibla && typeof qibla.bearing === 'number' && isFinite(qibla.bearing));
    var qiblaBearing = hasValidQibla ? qibla.bearing : 0;
    var isAtKaaba = Boolean(qibla && qibla.isAtKaaba);
    var isAntipode = Boolean(qibla && qibla.isAntipode);

    var wmm = (Astro && validCoords) ? Astro.wmm2025(c.lat, c.lon, nowDt) : { declination: 0, compassReliability: 'good' };
    var declDeg = (wmm && typeof wmm.declination === 'number' && isFinite(wmm.declination)) ? wmm.declination : 0;
    var isPolarWarn = Boolean(wmm && (wmm.compassReliability === 'blackout' || wmm.compassReliability === 'caution'));
    var sun = (Astro && validCoords) ? Astro.sunPosition(nowDt, c.lat, c.lon) : { az: 180, alt: 10 };
    var moon = (Astro && validCoords && typeof Astro.moonPosition === 'function') ? Astro.moonPosition(nowDt, c.lat, c.lon) : null;
    var rasd = (Astro && typeof Astro.getNextRasdAlQibla === 'function') ? Astro.getNextRasdAlQibla(nowDt) : null;
    var nextRasd = (rasd && rasd.nextDirect) || (rasd && rasd.next) || (Array.isArray(rasd) ? rasd[0] : (rasd && rasd.timeMs ? rasd : null));
    var shadow = (Astro && validCoords && hasValidQibla)
      ? Astro.qiblaShadowTimes(nowDt, c.lat, c.lon, qiblaBearing, c.tz)
      : { events: [] };

    function norm360(d) {
      return ((d % 360) + 360) % 360;
    }

    function diffAngle(a, b) {
      return (((a - b) % 360) + 540) % 360 - 180;
    }

    function getScreenAngleNorm() {
      // Check window.orientation first to avoid iOS WebKit screen.orientation.angle bug (#254863)
      if (typeof global.orientation === 'number' && isFinite(global.orientation)) {
        return norm360(Math.round(global.orientation / 90) * 90);
      }
      if (global.screen && global.screen.orientation && isFinite(global.screen.orientation.angle)) {
        return norm360(Math.round(global.screen.orientation.angle / 90) * 90);
      }
      return 0;
    }

    function headingFromW3CEuler(alpha, beta, gamma, prevUpright) {
      var a = alpha * DEG, b = beta * DEG, g = gamma * DEG;
      var cA = Math.cos(a), sA = Math.sin(a);
      var cB = Math.cos(b), sB = Math.sin(b);
      var cG = Math.cos(g), sG = Math.sin(g);

      var r00 = cA * cG - sA * sB * sG;
      var r10 = sA * cG + cA * sB * sG;
      var r01 = -sA * cB;
      var r11 = cA * cB;
      var r02 = cA * sG + sA * sB * cG;
      var r12 = sA * sG - cA * sB * cG;
      var r22 = cB * cG;

      var psi = getScreenAngleNorm() * DEG;
      var cP = Math.cos(psi), sP = Math.sin(psi);
      var sy0 = sP * r00 + cP * r01;
      var sy1 = sP * r10 + cP * r11;
      var sz0 = -r02;
      var sz1 = -r12;

      var upright = typeof prevUpright === 'boolean'
        ? (prevUpright ? (r22 < 0.38) : (r22 <= 0.30))
        : (r22 <= 0.34);

      var hE = upright ? sz0 : sy0;
      var hN = upright ? sz1 : sy1;
      if (Math.hypot(hE, hN) < 0.08) {
        hE = upright ? sy0 : sz0;
        hN = upright ? sy1 : sz1;
      }
      var hdg = norm360(Math.atan2(hE, hN) * RAD);
      var tiltDeg = Math.acos(Math.max(-1, Math.min(1, r22))) * RAD;
      return { heading: hdg, tiltDeg: tiltDeg, upright: upright, faceDown: r22 < -0.5 };
    }

    function circularMedian3(a, b, cVal) {
      var dAB = Math.abs(diffAngle(a, b));
      var dBC = Math.abs(diffAngle(b, cVal));
      var dCA = Math.abs(diffAngle(cVal, a));
      var sA = dAB + dCA, sB = dAB + dBC, sC = dBC + dCA;
      if (sA <= sB && sA <= sC) return a;
      if (sB <= sA && sB <= sC) return b;
      return cVal;
    }

    var heading = 0;
    var displayUnwrapped = 0;
    var targetUnwrapped = 0;
    var filteredHeading = null;
    var rawRing = [];
    var recentSamples = [];
    var lastRawHeading = null;
    var lastSampleMs = 0;
    var sensorLive = false;
    var sensorWarning = '';
    var lockedSource = null; // 'abs' | 'webkit' | 'rel_abs' | 'native'
    var uprightMode = false;
    var faceDown = false;
    var simMode = false;
    var isAligned = false;
    var alignEnterMs = 0;
    var lastHapticMs = 0;
    var rafId = 0;
    var watchdogId = 0;
    var sensorPaused = false;
    var disposed = false;
    var reducedMotion = Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

    function clearWatchdog() {
      if (watchdogId) {
        clearTimeout(watchdogId);
        watchdogId = 0;
      }
    }

    function stopDialRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function applyRotorAngle(degUnwrapped) {
      var rotor = root.querySelector('#dsm-qibla-rotor');
      if (rotor) rotor.setAttribute('transform', 'rotate(' + (-degUnwrapped).toFixed(1) + ' 160 160)');
      root.querySelectorAll('[data-qibla-upright]').forEach(function (el) {
        var cx = el.getAttribute('data-cx') || '160';
        var cy = el.getAttribute('data-cy') || '160';
        var baseRot = parseFloat(el.getAttribute('data-base-rot') || '0') || 0;
        var counter = degUnwrapped - baseRot;
        el.setAttribute('transform', 'rotate(' + counter.toFixed(1) + ' ' + cx + ' ' + cy + ')');
      });
    }

    function stepDialRaf() {
      rafId = 0;
      if (!root || !document.body.contains(root)) return;
      var err = targetUnwrapped - displayUnwrapped;
      if (reducedMotion || Math.abs(err) < 0.2) {
        displayUnwrapped = targetUnwrapped;
        applyRotorAngle(displayUnwrapped);
        return;
      }
      displayUnwrapped += err * 0.34;
      applyRotorAngle(displayUnwrapped);
      rafId = requestAnimationFrame(stepDialRaf);
    }

    function setHeadingImmediate(hDeg) {
      heading = norm360(hDeg);
      var step = diffAngle(heading, norm360(displayUnwrapped));
      targetUnwrapped = displayUnwrapped + step;
      displayUnwrapped = targetUnwrapped;
      stopDialRaf();
      applyRotorAngle(displayUnwrapped);
      updateDialDom(true);
    }

    function ingestCompassSample(rawHdg, isTrueNorth, meta) {
      if (simMode || sensorPaused) return;
      var trueHdg = isTrueNorth ? norm360(rawHdg) : norm360(rawHdg + declDeg);
      var now = Date.now();
      clearWatchdog();

      // Interference checks (accuracy, magnetic spike, oscillatory reversals)
      var warnMsg = '';
      if (meta && typeof meta.accuracy === 'number' && meta.accuracy > 25) {
        warnMsg = tr('Magnetic interference detected · Move phone in a figure-8', 'مقناطیسی مداخلت · فون کو 8 کی شکل میں گھمائیں');
      }
      if (lastRawHeading !== null && lastSampleMs > 0) {
        var dtMs = now - lastSampleMs;
        if (dtMs > 0 && dtMs < 120 && Math.abs(diffAngle(trueHdg, lastRawHeading)) > 45) {
          warnMsg = tr('Sudden magnetic interference · Keep away from metal', 'اچانک مقناطیسی مداخلت · دھات سے دور رکھیں');
        }
      }
      recentSamples.push({ t: now, h: trueHdg });
      while (recentSamples.length > 14 || (recentSamples.length > 0 && now - recentSamples[0].t > 2200)) {
        recentSamples.shift();
      }
      if (!warnMsg && recentSamples.length >= 8) {
        var sSin = 0, sCos = 0, revs = 0, prevSign = 0;
        for (var i = 0; i < recentSamples.length; i++) {
          sSin += Math.sin(recentSamples[i].h * DEG);
          sCos += Math.cos(recentSamples[i].h * DEG);
          if (i > 0) {
            var stp = diffAngle(recentSamples[i].h, recentSamples[i - 1].h);
            if (Math.abs(stp) >= 4) {
              var sg = stp > 0 ? 1 : -1;
              if (prevSign && sg !== prevSign) revs++;
              prevSign = sg;
            }
          }
        }
        var R = Math.hypot(sSin, sCos) / recentSamples.length;
        var circStd = Math.sqrt(Math.max(0, -2 * Math.log(Math.max(0.001, R)))) * RAD;
        if (circStd > 14 && revs >= 3) {
          warnMsg = tr('Move phone in a figure-8 to steady compass', 'کمپاس درست کرنے کے لیے فون کو 8 کی شکل میں گھمائیں');
        }
      }
      if (faceDown) {
        warnMsg = tr('Hold phone screen-up to read Qibla accurately', 'درست قبلہ کے لیے فون کی اسکرین اوپر رکھیں');
      }
      sensorWarning = warnMsg;
      lastRawHeading = trueHdg;
      lastSampleMs = now;

      // 3-sample circular median + adaptive circular EMA
      rawRing.push(trueHdg);
      if (rawRing.length > 3) rawRing.shift();
      var med = rawRing.length === 3 ? circularMedian3(rawRing[0], rawRing[1], rawRing[2]) : trueHdg;

      if (filteredHeading === null) {
        filteredHeading = med;
        displayUnwrapped = med;
        targetUnwrapped = med;
      } else {
        var delta = diffAngle(med, filteredHeading);
        var gain = Math.abs(delta) > 20 ? 0.55 : 0.35;
        filteredHeading = norm360(filteredHeading + delta * gain);
        targetUnwrapped = targetUnwrapped + diffAngle(filteredHeading, norm360(targetUnwrapped));
      }

      sensorLive = true;
      heading = filteredHeading;
      if (reducedMotion) {
        displayUnwrapped = targetUnwrapped;
        applyRotorAngle(displayUnwrapped);
      } else if (!rafId) {
        rafId = requestAnimationFrame(stepDialRaf);
      }
      updateDialDom(false);
    }

    function lockToSource(src) {
      if (lockedSource) return;
      lockedSource = src;
      if (src === 'abs') {
        try { global.removeEventListener('deviceorientation', onRelativeOrient, true); } catch (_) {}
      } else if (src === 'webkit' || src === 'rel_abs') {
        try { global.removeEventListener('deviceorientationabsolute', onAbsOrient, true); } catch (_) {}
      }
    }

    function onAbsOrient(ev) {
      if (disposed || simMode || sensorPaused || (root && root.dataset && root.dataset.route && root.dataset.route !== 'salat-qibla')) return;
      if (lockedSource && lockedSource !== 'abs') return;
      if (!ev || ev.absolute === false || typeof ev.alpha !== 'number' || !isFinite(ev.alpha)) return;
      lockToSource('abs');
      var beta = (typeof ev.beta === 'number' && isFinite(ev.beta)) ? ev.beta : 0;
      var gamma = (typeof ev.gamma === 'number' && isFinite(ev.gamma)) ? ev.gamma : 0;
      var r = headingFromW3CEuler(ev.alpha, beta, gamma, uprightMode);
      uprightMode = r.upright;
      faceDown = r.faceDown;
      ingestCompassSample(r.heading, false, { tiltDeg: r.tiltDeg });
    }

    function onRelativeOrient(ev) {
      if (disposed || simMode || sensorPaused || !ev || (root && root.dataset && root.dataset.route && root.dataset.route !== 'salat-qibla')) return;
      // iOS WebKit compass path
      if (typeof ev.webkitCompassHeading === 'number' && isFinite(ev.webkitCompassHeading)) {
        // Reject iOS invalid sentinel (< 0, e.g. -1)
        if (ev.webkitCompassHeading < 0) return;
        if (lockedSource && lockedSource !== 'webkit') return;
        var wkAcc = (typeof ev.webkitCompassAccuracy === 'number' && isFinite(ev.webkitCompassAccuracy))
          ? ev.webkitCompassAccuracy : null;
        // Reject uncalibrated negative accuracy (WebKit emits fake 0° North)
        if (wkAcc !== null && wkAcc < 0) {
          clearWatchdog();
          sensorLive = false;
          sensorWarning = tr('Move phone in a figure-8 to steady compass', 'کمپاس درست کرنے کے لیے فون کو 8 کی شکل میں گھمائیں');
          updateDialDom(false);
          return;
        }
        lockToSource('webkit');
        var rawWk = norm360(ev.webkitCompassHeading + getScreenAngleNorm());
        if ((typeof ev.beta === 'number' && isFinite(ev.beta)) || (typeof ev.gamma === 'number' && isFinite(ev.gamma))) {
          var rWk = headingFromW3CEuler(0, isFinite(ev.beta) ? ev.beta : 0, isFinite(ev.gamma) ? ev.gamma : 0, uprightMode);
          uprightMode = rWk.upright;
          faceDown = rWk.faceDown;
        }
        ingestCompassSample(rawWk, false, { accuracy: wkAcc });
        return;
      }
      // Standard W3C deviceorientation ONLY when explicitly Earth-referenced (ev.absolute === true)
      if (lockedSource !== 'abs' && ev.absolute === true && typeof ev.alpha === 'number' && isFinite(ev.alpha)) {
        if (lockedSource && lockedSource !== 'rel_abs') return;
        lockToSource('rel_abs');
        var beta2 = (typeof ev.beta === 'number' && isFinite(ev.beta)) ? ev.beta : 0;
        var gamma2 = (typeof ev.gamma === 'number' && isFinite(ev.gamma)) ? ev.gamma : 0;
        var r2 = headingFromW3CEuler(ev.alpha, beta2, gamma2, uprightMode);
        uprightMode = r2.upright;
        faceDown = r2.faceDown;
        ingestCompassSample(r2.heading, false, { tiltDeg: r2.tiltDeg });
      }
      // Note: relative-only events (ev.absolute === false or omitted without webkitCompassHeading) are strictly ignored!
    }

    function detachSensors() {
      clearWatchdog();
      stopDialRaf();
      if (typeof global.removeEventListener === 'function') {
        global.removeEventListener('deviceorientationabsolute', onAbsOrient, true);
        global.removeEventListener('deviceorientation', onRelativeOrient, true);
      }
    }

    function attachSensors() {
      detachSensors();
      if (disposed) return;
      if (root && root.dataset && root.dataset.route && root.dataset.route !== 'salat-qibla') return;
      if (global.isSecureContext === false) {
        sensorWarning = tr('Open on phone for live compass', 'لائیو کمپاس کے لیے فون پر کھولیں');
        updateDialDom(false);
        return;
      }
      if (typeof global.addEventListener === 'function') {
        global.addEventListener('deviceorientationabsolute', onAbsOrient, true);
        global.addEventListener('deviceorientation', onRelativeOrient, true);
      }
      watchdogId = setTimeout(function () {
        watchdogId = 0;
        if (disposed) return;
        if (!sensorLive && !simMode && !sensorWarning) {
          sensorWarning = tr('Open on phone for live compass', 'لائیو کمپاس کے لیے فون پر کھولیں');
          updateDialDom(false);
        }
      }, 4500);
    }

    var hasIosPermApi = typeof global.DeviceOrientationEvent !== 'undefined' &&
      typeof global.DeviceOrientationEvent.requestPermission === 'function';
    var iosPermRequested = false;

    function tryIosAutoPermission() {
      if (disposed || !hasIosPermApi || sensorLive || iosPermRequested) return;
      iosPermRequested = true;
      try {
        var res = global.DeviceOrientationEvent.requestPermission();
        if (res && typeof res.then === 'function') {
          res.then(function (r) {
            if (disposed) return;
            if (r === 'granted') {
              hasIosPermApi = false;
              sensorWarning = '';
              attachSensors();
              updateDialDom(false);
            } else {
              iosPermRequested = false;
              sensorWarning = tr('Compass permission denied - tap dial or check Safari settings', 'کمپاس کی اجازت مسترد کر دی گئی');
              updateDialDom(false);
            }
          }).catch(function () {
            if (disposed) return;
            iosPermRequested = false;
            sensorWarning = tr('Tap the compass dial to enable live orientation', 'لائیو کمپاس چلانے کے لیے ڈائل پر ٹیپ کریں');
            updateDialDom(false);
          });
        }
      } catch (_) {
        iosPermRequested = false;
        sensorWarning = tr('Tap the compass dial to enable live orientation', 'لائیو کمپاس چلانے کے لیے ڈائل پر ٹیپ کریں');
      }
    }

    // Start compass sensors immediately; on iOS 13+, attempt auto-permission and keep gesture retry on rejection
    acquireScreenWakeLock();
    if (hasIosPermApi) {
      tryIosAutoPermission();
    }
    attachSensors();

    function onVisibilityChange() {
      if (disposed) return;
      if (document.hidden) {
        sensorPaused = true;
        detachSensors();
      } else {
        sensorPaused = false;
        if (!simMode) attachSensors();
      }
    }
    function onRouteChange(ev) {
      var rName = ev && ev.detail ? ev.detail.route : '';
      if (rName && rName !== 'salat-qibla') {
        disposed = true;
        detachSensors();
      }
    }
    function onFirstGesturePerm() {
      if (disposed || !hasIosPermApi || sensorLive || simMode) return;
      tryIosAutoPermission();
    }
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('ae:route', onRouteChange);
    root.addEventListener('pointerdown', onFirstGesturePerm, { passive: true });
    root.addEventListener('touchstart', onFirstGesturePerm, { passive: true });
    addCleanup(function () {
      disposed = true;
      detachSensors();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('ae:route', onRouteChange);
      root.removeEventListener('pointerdown', onFirstGesturePerm);
      root.removeEventListener('touchstart', onFirstGesturePerm);
    });

    var QIBLA_TOLERANCE_DEG = 15;
    var QIBLA_RELEASE_DEG = 17.5;
    var QIBLA_STYLES = [
      { id: 'emerald-neon', fid: 'qibla_style_emerald', en: 'Emerald', ur: 'زمرد' },
      { id: 'gold-cyber-neon', fid: 'qibla_style_gold', en: 'Gold', ur: 'سنہری' },
      { id: 'royal-astrolabe', fid: 'qibla_style_classic', en: 'Classic', ur: 'کلاسک' },
      { id: 'luminous-halo', fid: 'qibla_style_minimal', en: 'Minimal', ur: 'سادہ' }
    ];
    var visibleQiblaStyles = dsmVis('qibla_styles') ? dsmOrder(QIBLA_STYLES, 'fid') : [];
    var validStyleIds = visibleQiblaStyles.map(function (s) { return s.id; });
    var activeStyle = (AE.state && validStyleIds.indexOf(AE.state.qiblaStyle) !== -1)
      ? AE.state.qiblaStyle
      : (visibleQiblaStyles.length ? visibleQiblaStyles[0].id : 'emerald-neon');

    function buildDialSvg(styleId) {
      var stId = styleId || activeStyle;
      var cx = 160, cy = 160;
      function pt(r, deg) {
        var rad = (deg - 90) * DEG;
        return (cx + r * Math.cos(rad)).toFixed(1) + ' ' + (cy + r * Math.sin(rad)).toFixed(1);
      }

      var nLbl = isUr() ? 'ش' : 'N';
      var eLbl = isUr() ? 'م' : 'E';
      var sLbl = isUr() ? 'ج' : 'S';
      var wLbl = isUr() ? 'غ' : 'W';

      // Common SVG defs: real multi-stage neon bloom filters, metallic gold gradients, clip paths for Al-Ehsan Logo & Holy Kaaba
      var commonDefs =
        '<defs>' +
          '<filter id="dsm-neon-glow" x="-35%" y="-35%" width="170%" height="170%">' +
            '<feGaussianBlur stdDeviation="3.4" result="b1"/>' +
            '<feGaussianBlur stdDeviation="7.5" result="b2"/>' +
            '<feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge>' +
          '</filter>' +
          '<filter id="dsm-neon-soft" x="-25%" y="-25%" width="150%" height="150%">' +
            '<feGaussianBlur stdDeviation="2.2" result="b"/>' +
            '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
          '</filter>' +
          '<linearGradient id="dsm-ast-gold-outer" x1="12%" y1="8%" x2="88%" y2="92%">' +
            '<stop offset="0%" stop-color="#faecc0"/><stop offset="28%" stop-color="#dfb458"/>' +
            '<stop offset="55%" stop-color="#8b631d"/><stop offset="80%" stop-color="#f2d586"/><stop offset="100%" stop-color="#9c7023"/>' +
          '</linearGradient>' +
          '<linearGradient id="dsm-ast-gold-bevel" x1="85%" y1="12%" x2="15%" y2="88%">' +
            '<stop offset="0%" stop-color="#f4da8e"/><stop offset="48%" stop-color="#8f6722"/><stop offset="82%" stop-color="#fae9b7"/><stop offset="100%" stop-color="#7c5616"/>' +
          '</linearGradient>' +
          '<linearGradient id="dsm-neon-emerald-grad" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#00ffaa"/><stop offset="50%" stop-color="#10b981"/><stop offset="100%" stop-color="#ffd56b"/>' +
          '</linearGradient>' +
          '<linearGradient id="dsm-cyber-gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fff0a8"/><stop offset="50%" stop-color="#ffb830"/><stop offset="100%" stop-color="#22f5c8"/>' +
          '</linearGradient>' +
          '<radialGradient id="dsm-ast-dial-face" cx="50%" cy="44%" r="56%">' +
            '<stop offset="0%" stop-color="' + (stId === 'gold-cyber-neon' ? '#0d1b38' : (stId === 'royal-astrolabe' ? '#133531' : '#092422')) + '"/>' +
            '<stop offset="64%" stop-color="' + (stId === 'gold-cyber-neon' ? '#050b19' : '#051415') + '"/>' +
            '<stop offset="100%" stop-color="#02080a"/>' +
          '</radialGradient>' +
          '<radialGradient id="dsm-ast-zone-idle" gradientUnits="userSpaceOnUse" cx="160" cy="160" r="138">' +
            '<stop offset="0%" stop-color="#00ffaa" stop-opacity="0.04"/>' +
            '<stop offset="60%" stop-color="#00e699" stop-opacity="0.16"/>' +
            '<stop offset="100%" stop-color="#00ffaa" stop-opacity="0.34"/>' +
          '</radialGradient>' +
          '<radialGradient id="dsm-ast-zone-locked" gradientUnits="userSpaceOnUse" cx="160" cy="160" r="138">' +
            '<stop offset="0%" stop-color="#a7f3d0" stop-opacity="0.24"/>' +
            '<stop offset="55%" stop-color="#00e699" stop-opacity="0.38"/>' +
            '<stop offset="100%" stop-color="#00ffaa" stop-opacity="0.62"/>' +
          '</radialGradient>' +
          '<linearGradient id="dsm-ast-needle-light" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fff6d4"/><stop offset="55%" stop-color="#ffd257"/><stop offset="100%" stop-color="#c9983c"/>' +
          '</linearGradient>' +
          '<linearGradient id="dsm-ast-needle-dark" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#d4a447"/><stop offset="55%" stop-color="#9d7023"/><stop offset="100%" stop-color="#6b4911"/>' +
          '</linearGradient>' +
          '<radialGradient id="dsm-ast-emerald-jewel" cx="35%" cy="30%" r="68%">' +
            '<stop offset="0%" stop-color="#a7f3d0"/><stop offset="32%" stop-color="#00e699"/><stop offset="72%" stop-color="#047857"/><stop offset="100%" stop-color="#022c22"/>' +
          '</radialGradient>' +
          '<radialGradient id="dsm-ast-kaaba-glow" cx="50%" cy="50%" r="50%">' +
            '<stop offset="38%" stop-color="#00ffaa" stop-opacity="0.62"/><stop offset="72%" stop-color="#ffd257" stop-opacity="0.32"/><stop offset="100%" stop-color="#00ffaa" stop-opacity="0"/>' +
          '</radialGradient>' +
          '<linearGradient id="dsm-ast-nose-gold" x1="50%" y1="0%" x2="50%" y2="100%">' +
            '<stop offset="0%" stop-color="#fff5cc"/><stop offset="55%" stop-color="#ffd257"/><stop offset="100%" stop-color="#b58122"/>' +
          '</linearGradient>' +
          '<clipPath id="dsm-ast-logo-clip"><circle cx="160" cy="160" r="' + (stId === 'luminous-halo' ? '56' : '58') + '"/></clipPath>' +
          '<radialGradient id="dsm-ast-logo-vignette" cx="50%" cy="50%" r="50%">' +
            '<stop offset="54%" stop-color="#041312" stop-opacity="0"/>' +
            '<stop offset="85%" stop-color="#041312" stop-opacity="0.52"/>' +
            '<stop offset="100%" stop-color="#041312" stop-opacity="0.95"/>' +
          '</radialGradient>' +
          '<clipPath id="dsm-kaaba-photo-clip"><circle cx="160" cy="0" r="' + (stId === 'luminous-halo' ? '20.5' : '19') + '"/></clipPath>' +
        '</defs>';

      // Upright Al-Ehsan Sanctuary Logo inside center of every compass design
      var logoR = stId === 'luminous-halo' ? 57 : 59;
      var logoRingColor = stId === 'gold-cyber-neon' ? '#ffcf5c' : (stId === 'royal-astrolabe' ? 'rgba(229,184,99,0.52)' : '#00ffaa');
      var logoFilter = (stId === 'emerald-neon' || stId === 'gold-cyber-neon' || stId === 'luminous-halo') ? ' filter="url(#dsm-neon-soft)"' : '';
      var logoEmblem =
        '<g id="dsm-qibla-logo" aria-hidden="true">' +
        '<circle cx="160" cy="160" r="' + logoR + '" fill="#051715"/>' +
        '<image href="icons/icon-192.png" x="' + (160 - logoR + 3) + '" y="' + (160 - logoR + 3) + '" width="' + ((logoR - 3) * 2) + '" height="' + ((logoR - 3) * 2) + '" clip-path="url(#dsm-ast-logo-clip)" preserveAspectRatio="xMidYMid slice" opacity="' + (stId === 'luminous-halo' ? '0.66' : '0.6') + '"/>' +
        '<circle cx="160" cy="160" r="' + logoR + '" fill="url(#dsm-ast-logo-vignette)"/>' +
        '<circle cx="160" cy="160" r="' + (logoR + 1.5) + '" fill="none" stroke="' + logoRingColor + '" stroke-width="' + (stId === 'royal-astrolabe' ? '1.1' : '1.4') + '" opacity="' + (stId === 'royal-astrolabe' ? '0.6' : '0.68') + '"' + logoFilter + '/>' +
        (stId === 'gold-cyber-neon'
          ? '<circle cx="160" cy="160" r="' + (logoR + 6) + '" fill="none" stroke="#22f5c8" stroke-width="1" stroke-dasharray="14 8 4 8" opacity="0.55"/>'
          : '') +
        '</g>';

      // Outer Frame per Style
      var outerFrameSvg = '';
      var wedgeR = 135;
      if (stId === 'royal-astrolabe') {
        var knurlSegs = [];
        for (var k = 0; k < 144; k++) {
          var kr = (k * 2.5 - 90) * DEG;
          var kc = Math.cos(kr), ks = Math.sin(kr);
          knurlSegs.push('M' + (cx + 156.2 * kc).toFixed(1) + ' ' + (cy + 156.2 * ks).toFixed(1) +
            'L' + (cx + 159.2 * kc).toFixed(1) + ' ' + (cy + 159.2 * ks).toFixed(1));
        }
        var bezelOrnaments = '';
        for (var bd = 90; bd < 360; bd += 90) {
          var br = (bd - 90) * DEG;
          var bx = (cx + 146.5 * Math.cos(br)).toFixed(1);
          var by = (cy + 146.5 * Math.sin(br)).toFixed(1);
          bezelOrnaments += '<g transform="translate(' + bx + ' ' + by + ')" stroke="#6a4811" stroke-width="0.9" fill="none">' +
            '<rect x="-2.9" y="-2.9" width="5.8" height="5.8"/><rect x="-2.9" y="-2.9" width="5.8" height="5.8" transform="rotate(45)"/>' +
            '<circle cx="0" cy="0" r="1.1" fill="#6a4811" stroke="none"/></g>';
        }
        for (var rd = 45; rd < 360; rd += 90) {
          var rr = (rd - 90) * DEG;
          var rx = (cx + 146.5 * Math.cos(rr)).toFixed(1);
          var ry = (cy + 146.5 * Math.sin(rr)).toFixed(1);
          bezelOrnaments += '<g transform="translate(' + rx + ' ' + ry + ') rotate(' + rd + ')">' +
            '<polygon points="0,-2.9 2.9,0 0,2.9 -2.9,0" fill="#faecc0" stroke="#7c5616" stroke-width="0.8"/>' +
            '<circle cx="0" cy="0" r="0.9" fill="#7c5616"/></g>';
        }
        outerFrameSvg =
          '<circle cx="160" cy="160" r="158.5" fill="url(#dsm-ast-gold-outer)"/>' +
          '<path d="' + knurlSegs.join('') + '" stroke="rgba(74,47,8,0.45)" stroke-width="0.9" fill="none"/>' +
          '<circle cx="160" cy="160" r="153.5" fill="none" stroke="rgba(255,246,210,0.48)" stroke-width="0.8"/>' +
          bezelOrnaments +
          '<circle cx="160" cy="160" r="139.5" fill="url(#dsm-ast-gold-bevel)"/>' +
          '<circle cx="160" cy="160" r="134.5" fill="url(#dsm-ast-dial-face)" stroke="#4c350d" stroke-width="1.2"/>';
      } else if (stId === 'emerald-neon') {
        wedgeR = 140;
        outerFrameSvg =
          '<circle cx="160" cy="160" r="152" fill="url(#dsm-ast-dial-face)"/>' +
          '<circle class="dsm-neon-outer-ring" cx="160" cy="160" r="151" fill="none" stroke="url(#dsm-neon-emerald-grad)" stroke-width="3.2" filter="url(#dsm-neon-glow)" stroke-opacity="0.92"/>' +
          '<circle cx="160" cy="160" r="144.5" fill="none" stroke="#ffd56b" stroke-width="1" stroke-dasharray="3 5" opacity="0.55"/>' +
          '<circle cx="160" cy="160" r="138" fill="none" stroke="rgba(0,255,170,0.28)" stroke-width="1"/>';
      } else if (stId === 'gold-cyber-neon') {
        wedgeR = 139;
        outerFrameSvg =
          '<circle cx="160" cy="160" r="153" fill="url(#dsm-ast-dial-face)"/>' +
          '<circle class="dsm-neon-outer-ring" cx="160" cy="160" r="151" fill="none" stroke="#ffcf5c" stroke-width="2.6" filter="url(#dsm-neon-glow)" stroke-opacity="0.88"/>' +
          '<circle cx="160" cy="160" r="145" fill="none" stroke="#22f5c8" stroke-width="1.4" stroke-dasharray="24 8 6 8" opacity="0.72" filter="url(#dsm-neon-soft)"/>' +
          '<circle cx="160" cy="160" r="137" fill="none" stroke="rgba(255,207,92,0.32)" stroke-width="1"/>';
      } else {
        // luminous-halo (Ultra-minimal sleek neon halo + prominent large Kaaba)
        wedgeR = 144;
        outerFrameSvg =
          '<circle cx="160" cy="160" r="150" fill="url(#dsm-ast-dial-face)"/>' +
          '<circle class="dsm-neon-outer-ring" cx="160" cy="160" r="146" fill="none" stroke="url(#dsm-neon-emerald-grad)" stroke-width="2.4" filter="url(#dsm-neon-glow)" stroke-opacity="0.85"/>' +
          '<circle cx="160" cy="160" r="116" fill="none" stroke="rgba(255,213,107,0.18)" stroke-width="0.9"/>';
      }

      // Precision Compass Ticks & Degree Numerals
      var tCard = [], tMaj = [], tMid = [], tMin = [];
      var tickOuterR = stId === 'royal-astrolabe' ? 131 : (stId === 'luminous-halo' ? 140 : 135);
      for (var deg = 0; deg < 360; deg += 5) {
        var isCard = deg % 90 === 0;
        var isMaj = !isCard && deg % 30 === 0;
        var isMid = !isCard && !isMaj && deg % 15 === 0;
        if (stId === 'luminous-halo' && !isCard && !isMaj && !isMid) continue;
        var len = isCard ? 15 : (isMaj ? 11.5 : (isMid ? 8 : 5));
        var r1 = tickOuterR - len, r2 = tickOuterR;
        var rad = (deg - 90) * DEG;
        var cs = Math.cos(rad), sn = Math.sin(rad);
        var seg = 'M' + (cx + r1 * cs).toFixed(1) + ' ' + (cy + r1 * sn).toFixed(1) +
          'L' + (cx + r2 * cs).toFixed(1) + ' ' + (cy + r2 * sn).toFixed(1);
        if (isCard) tCard.push(seg);
        else if (isMaj) tMaj.push(seg);
        else if (isMid) tMid.push(seg);
        else tMin.push(seg);
      }
      var cardColor = stId === 'emerald-neon' ? '#00ffaa' : (stId === 'gold-cyber-neon' ? '#ffcf5c' : '#faecc0');
      var majColor = stId === 'emerald-neon' ? '#ffd56b' : (stId === 'gold-cyber-neon' ? '#22f5c8' : '#dfb458');
      var ticksSvg =
        '<path d="' + tCard.join('') + '" stroke="' + cardColor + '" stroke-width="2.5" stroke-linecap="round" fill="none"' + (stId !== 'royal-astrolabe' ? ' filter="url(#dsm-neon-soft)"' : '') + '/>' +
        '<path d="' + tMaj.join('') + '" stroke="' + majColor + '" stroke-width="1.7" stroke-linecap="round" fill="none"/>' +
        '<path d="' + tMid.join('') + '" stroke="rgba(242,210,130,0.58)" stroke-width="1.1" fill="none"/>' +
        (tMin.length ? '<path d="' + tMin.join('') + '" stroke="rgba(246,243,234,0.24)" stroke-width="0.85" fill="none"/>' : '');

      var numR = stId === 'luminous-halo' ? 118 : 107;
      var degNums = (stId === 'luminous-halo' ? [] : [30, 60, 120, 150, 210, 240, 300, 330]).map(function (d) {
        var r = (d - 90) * DEG;
        var x = (cx + numR * Math.cos(r)).toFixed(1);
        var y = (cy + numR * Math.sin(r)).toFixed(1);
        var fillC = stId === 'gold-cyber-neon' ? 'rgba(130,255,224,0.82)' : 'rgba(242,210,130,0.78)';
        return '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central" fill="' + fillC + '" font-size="9.4" font-weight="700" transform="rotate(' + d + ' ' + x + ' ' + y + ')">' + d + '</text>';
      }).join('');

      // Qibla ±15° Acceptance Zone sits AT the actual Place of Qibla (rotated to qiblaBearing inside rotor)
      // so there is zero confusion with 12 o'clock when the user is not yet facing Qibla.
      var zLOuter = pt(wedgeR, -QIBLA_TOLERANCE_DEG);
      var zROuter = pt(wedgeR, QIBLA_TOLERANCE_DEG);
      var zLInner = pt(wedgeR - 26, -QIBLA_TOLERANCE_DEG);
      var zRInner = pt(wedgeR - 26, QIBLA_TOLERANCE_DEG);
      var zoneColor = stId === 'gold-cyber-neon' ? '#22f5c8' : '#00ffaa';
      var zoneWedgeSvg = hasValidQibla ? (
        '<g id="dsm-qibla-zone" transform="rotate(' + qiblaBearing.toFixed(1) + ' 160 160)" aria-hidden="true">' +
        '<path class="dsm-qibla-zone-wedge" d="M 160 160 L ' + zLOuter + ' A ' + wedgeR + ' ' + wedgeR + ' 0 0 1 ' + zROuter + ' Z"/>' +
        '<path d="M ' + zLOuter + ' A ' + wedgeR + ' ' + wedgeR + ' 0 0 1 ' + zROuter + '" fill="none" stroke="' + zoneColor + '" stroke-width="3.4" stroke-linecap="round" filter="url(#dsm-neon-glow)"/>' +
        '<line x1="' + zLInner.split(' ')[0] + '" y1="' + zLInner.split(' ')[1] + '" x2="' + zLOuter.split(' ')[0] + '" y2="' + zLOuter.split(' ')[1] + '" stroke="' + zoneColor + '" stroke-width="1.5" stroke-dasharray="2.5 2.2" opacity="0.92"/>' +
        '<line x1="' + zRInner.split(' ')[0] + '" y1="' + zRInner.split(' ')[1] + '" x2="' + zROuter.split(' ')[0] + '" y2="' + zROuter.split(' ')[1] + '" stroke="' + zoneColor + '" stroke-width="1.5" stroke-dasharray="2.5 2.2" opacity="0.92"/>' +
        '</g>'
      ) : '';

      // Fixed 12 o'clock Phone Front Reference Index (clean downward caret just inside the top rim; zero overlap when Kaaba aligns at y=0)
      var topPhoneIndexSvg =
        '<g id="dsm-qibla-phone-top" aria-hidden="true">' +
        '<polygon class="dsm-qibla-top-caret" points="160,34 152.5,21.5 160,24.5 167.5,21.5" fill="url(#dsm-ast-nose-gold)" stroke="#041513" stroke-width="1.1" stroke-linejoin="round" filter="url(#dsm-neon-soft)"/>' +
        '</g>';

      // Sun & Moon celestial indicators
      var sunDot = '<g transform="rotate(' + (sun.az || 0).toFixed(1) + ' 160 160)" opacity="' + (sun.alt > -2 ? '0.98' : '0.35') + '">' +
        '<circle cx="160" cy="96" r="9.5" fill="rgba(255,210,87,0.22)"/>' +
        '<circle cx="160" cy="96" r="5" fill="#ffd257" stroke="#fff6d2" stroke-width="1.1"/></g>';
      var moonDot = moon ? ('<g transform="rotate(' + (moon.az || 0).toFixed(1) + ' 160 160)" opacity="' + (moon.alt > -2 ? '0.94' : '0.34') + '">' +
        '<circle cx="160" cy="109" r="4.8" fill="#d2ecff"/>' +
        '<circle cx="162.2" cy="107.6" r="4" fill="#071a1a"/></g>') : '';

      // Holy Kaaba Medallion seated ON THE OUTER BEZEL RIM (r = 160, y = 0) at the exact Place of Qibla,
      // cleanly separated from the center needle tip so it marks Makkah's location (not the tip of the needle!).
      var kCy = 0;
      var kR = stId === 'luminous-halo' ? 21.5 : 20;
      var kImgHalf = kR - 1;
      var kStroke = stId === 'emerald-neon' ? '#00ffaa' : (stId === 'gold-cyber-neon' ? '#ffcf5c' : 'url(#dsm-ast-gold-outer)');
      var kaabaRim = hasValidQibla ? ('<g id="dsm-qibla-kaaba" transform="rotate(' + qiblaBearing.toFixed(1) + ' 160 160)">' +
        '<polygon points="160,26 154,18 166,18" fill="' + zoneColor + '" opacity="0.92"/>' +
        '<g data-qibla-upright="1" data-cx="160" data-cy="' + kCy + '" data-base-rot="' + qiblaBearing.toFixed(1) + '">' +
        '<circle class="dsm-qibla-kaaba-halo" cx="160" cy="' + kCy + '" r="' + (kR + 7) + '" fill="url(#dsm-ast-kaaba-glow)"/>' +
        '<circle cx="160" cy="' + kCy + '" r="' + kR + '" fill="#071b18" stroke="' + kStroke + '" stroke-width="2.2" filter="url(#dsm-neon-soft)"/>' +
        '<image href="art/qibla_kaaba.webp" x="' + (160 - kImgHalf) + '" y="' + (kCy - kImgHalf) + '" width="' + (kImgHalf * 2) + '" height="' + (kImgHalf * 2) + '" clip-path="url(#dsm-kaaba-photo-clip)" preserveAspectRatio="xMidYMid meet"/>' +
        '<circle cx="160" cy="' + kCy + '" r="' + kR + '" fill="none" stroke="#faecc0" stroke-width="0.95" opacity="0.78"/>' +
        '</g></g>') : '';

      // Style-specific Center Compass Needle (stops cleanly at y = 84, leaving a wide open gap to the Kaaba on the outer rim)
      var needle = '';
      if (hasValidQibla) {
        if (stId === 'emerald-neon') {
          needle = '<g transform="rotate(' + qiblaBearing.toFixed(1) + ' 160 160)">' +
            '<line x1="160" y1="160" x2="160" y2="85" stroke="#00ffaa" stroke-width="3.6" stroke-linecap="round" filter="url(#dsm-neon-glow)" opacity="0.65"/>' +
            '<polygon points="160,84 154.5,160 160,160" fill="url(#dsm-ast-needle-light)"/>' +
            '<polygon points="160,84 165.5,160 160,160" fill="url(#dsm-ast-needle-dark)"/>' +
            '<line x1="160" y1="160" x2="160" y2="206" stroke="rgba(0,255,170,0.34)" stroke-width="2.4" stroke-linecap="round"/>' +
            '<circle cx="160" cy="160" r="10.5" fill="#041917" stroke="#00ffaa" stroke-width="2" filter="url(#dsm-neon-soft)"/>' +
            '<circle cx="160" cy="160" r="5" fill="#ffd56b"/>' +
            '</g>';
        } else if (stId === 'gold-cyber-neon') {
          needle = '<g transform="rotate(' + qiblaBearing.toFixed(1) + ' 160 160)">' +
            '<polygon points="160,84 153,152 160,145 167,152" fill="rgba(255,207,92,0.22)" stroke="#ffcf5c" stroke-width="2" stroke-linejoin="round" filter="url(#dsm-neon-glow)"/>' +
            '<line x1="160" y1="88" x2="160" y2="146" stroke="#22f5c8" stroke-width="1.6" filter="url(#dsm-neon-soft)"/>' +
            '<line x1="160" y1="170" x2="160" y2="206" stroke="rgba(255,207,92,0.4)" stroke-width="2" stroke-dasharray="4 3"/>' +
            '<circle cx="160" cy="160" r="10" fill="#050c1d" stroke="#ffcf5c" stroke-width="2" filter="url(#dsm-neon-soft)"/>' +
            '<circle cx="160" cy="160" r="4.5" fill="#22f5c8"/>' +
            '</g>';
        } else if (stId === 'luminous-halo') {
          needle = '<g transform="rotate(' + qiblaBearing.toFixed(1) + ' 160 160)">' +
            '<line x1="160" y1="146" x2="160" y2="86" stroke="url(#dsm-neon-emerald-grad)" stroke-width="3" stroke-linecap="round" filter="url(#dsm-neon-glow)"/>' +
            '<polygon points="160,82 155,93 165,93" fill="#ffd56b" filter="url(#dsm-neon-soft)"/>' +
            '<circle cx="160" cy="160" r="9.5" fill="#041816" stroke="#ffd56b" stroke-width="2" filter="url(#dsm-neon-soft)"/>' +
            '<circle cx="160" cy="160" r="4" fill="#00ffaa"/>' +
            '</g>';
        } else {
          needle = '<g transform="rotate(' + qiblaBearing.toFixed(1) + ' 160 160)">' +
            '<polygon points="160,84 154,160 160,160" fill="url(#dsm-ast-needle-light)"/>' +
            '<polygon points="160,84 166,160 160,160" fill="url(#dsm-ast-needle-dark)"/>' +
            '<polygon points="160,210 155.8,160 160,160" fill="rgba(246,243,234,0.34)"/>' +
            '<polygon points="160,210 164.2,160 160,160" fill="rgba(160,174,170,0.22)"/>' +
            '<circle cx="160" cy="160" r="11" fill="url(#dsm-ast-gold-outer)" stroke="#5b3e0d" stroke-width="1"/>' +
            '<circle cx="160" cy="160" r="7" fill="url(#dsm-ast-emerald-jewel)" stroke="#faecc0" stroke-width="1"/>' +
            '<circle cx="157.8" cy="157.8" r="2" fill="rgba(255,255,255,0.55)"/>' +
            '</g>';
        }
      }

      var cardR = stId === 'luminous-halo' ? 88 : 80;
      return '<svg viewBox="-30 -30 380 380" class="dsm-qibla-svg" dir="ltr" role="img" aria-label="' + esc(tr('Qibla compass dial showing direction to Makkah', 'مکہ مکرمہ کی سمت دکھانے والا قبلہ کمپاس')) + '">' +
        commonDefs +
        outerFrameSvg +
        logoEmblem +
        '<g id="dsm-qibla-rotor" transform="rotate(' + (-displayUnwrapped).toFixed(1) + ' 160 160)">' +
        zoneWedgeSvg +
        ticksSvg +
        degNums +
        '<g data-qibla-upright="1" data-cx="160" data-cy="' + (160 - cardR) + '" data-base-rot="0"><text x="160" y="' + (160 - cardR) + '" text-anchor="middle" dominant-baseline="central" fill="#ff7d7d" font-size="14.5" font-weight="900">' + nLbl + '</text></g>' +
        '<g data-qibla-upright="1" data-cx="' + (160 + cardR) + '" data-cy="160" data-base-rot="0"><text x="' + (160 + cardR) + '" y="160" text-anchor="middle" dominant-baseline="central" fill="#f6f3ea" font-size="13.5" font-weight="800">' + eLbl + '</text></g>' +
        '<g data-qibla-upright="1" data-cx="160" data-cy="' + (160 + cardR) + '" data-base-rot="0"><text x="160" y="' + (160 + cardR) + '" text-anchor="middle" dominant-baseline="central" fill="#f6f3ea" font-size="13.5" font-weight="800">' + sLbl + '</text></g>' +
        '<g data-qibla-upright="1" data-cx="' + (160 - cardR) + '" data-cy="160" data-base-rot="0"><text x="' + (160 - cardR) + '" y="160" text-anchor="middle" dominant-baseline="central" fill="#f6f3ea" font-size="13.5" font-weight="800">' + wLbl + '</text></g>' +
        sunDot + moonDot + needle + kaabaRim +
        '</g>' +
        topPhoneIndexSvg +
        '</svg>';
    }

    function updateDialDom(immediateSim) {
      var stageEl = root.querySelector('.dsm-qibla-stage');
      var badge = root.querySelector('#dsm-qibla-status');
      var lockedNow = false;
      if (badge) {
        if (!hasValidQibla) {
          badge.className = 'dsm-qibla-turn-pill';
          badge.textContent = tr('Select a city or use current location', 'شہر منتخب کریں یا موجودہ مقام استعمال کریں');
        } else if (isAtKaaba) {
          lockedNow = true;
          badge.className = 'dsm-qibla-aligned';
          badge.textContent = tr('You are at Masjid al-Haram, Makkah ✓', 'آپ مسجد الحرام، مکہ مکرمہ میں ہیں ✓');
        } else if (isAntipode) {
          lockedNow = true;
          badge.className = 'dsm-qibla-aligned';
          badge.textContent = tr('Opposite Makkah · Any direction faces Qibla ✓', 'مکہ مکرمہ کے عین مخالف · ہر سمت قبلہ رخ ہے ✓');
        } else {
          var delta = Math.abs(diffAngle(heading, qiblaBearing));
          var now = Date.now();
          if (immediateSim) {
            isAligned = delta <= QIBLA_TOLERANCE_DEG;
          } else if (isAligned) {
            if (delta > QIBLA_RELEASE_DEG) {
              isAligned = false;
              alignEnterMs = 0;
            }
          } else {
            if (delta <= QIBLA_TOLERANCE_DEG) {
              if (!alignEnterMs) alignEnterMs = now;
              if (now - alignEnterMs >= 140) {
                isAligned = true;
                if (now - lastHapticMs >= 1800) {
                  lastHapticMs = now;
                  haptic(20);
                }
              }
            } else {
              alignEnterMs = 0;
            }
          }
          lockedNow = isAligned;
          if (isAligned) {
            badge.className = 'dsm-qibla-aligned';
            badge.textContent = delta <= 3
              ? tr('You are facing the Qibla · Exact ✓', 'آپ عین قبلہ رخ ہیں ✓')
              : tr('You are facing the Qibla (±15° Zone) ✓', 'آپ قبلہ رخ ہیں (±15° حدود) ✓');
          } else {
            badge.className = 'dsm-qibla-turn-pill';
            var turnRight = diffAngle(qiblaBearing, heading) > 0;
            var dRound = Math.round(delta);
            badge.textContent = isUr()
              ? ((turnRight ? 'دائیں طرف ' : 'بائیں طرف ') + dRound + '° گھومیں')
              : ('Turn ' + dRound + '° ' + (turnRight ? 'right' : 'left'));
          }
        }
      }
      if (stageEl) stageEl.classList.toggle('is-locked', lockedNow);
      var sensorEl = root.querySelector('#dsm-qibla-sensor-status');
      if (sensorEl) {
        if (simMode) {
          sensorEl.textContent = tr('Preview Active', 'پیش نظارہ فعال');
        } else if (sensorWarning) {
          sensorEl.textContent = sensorWarning;
        } else if (sensorLive) {
          sensorEl.textContent = tr('Compass Ready', 'کمپاس تیار ہے');
        } else {
          sensorEl.textContent = tr('Open on phone for live compass', 'لائیو کمپاس کے لیے فون پر کھولیں');
        }
      }
      var hRead = root.querySelector('#dsm-hdg-readout');
      if (hRead) hRead.innerHTML = '<bdi dir="ltr">' + Math.round(heading) + '°</bdi>';
      var inlineVal = root.querySelector('#dsm-sim-val-inline');
      if (inlineVal) inlineVal.textContent = Math.round(heading) + '°';
      var inlineRng = root.querySelector('#dsm-sim-hdg-inline');
      if (inlineRng && document.activeElement !== inlineRng) inlineRng.value = Math.round(heading);
    }

    function openCalibrationSheet() {
      var sHtml = '<div class="dsm-col" style="padding:4px 0 18px;">' +
        '<p class="dsm-muted" style="margin:0;">' + esc(tr('Move phone in a figure-8 to steady compass, or drag the preview slider below.', 'کمپاس درست کرنے کے لیے فون کو 8 کی شکل میں گھمائیں، یا نیچے پیش نظارہ سلائیڈر استعمال کریں۔')) + '</p>' +
        '<div><label for="dsm-sim-hdg" class="dsm-row-between" style="font-weight:700;margin-bottom:6px;"><span>' + esc(tr('Preview', 'پیش نظارہ')) + '</span><span id="dsm-sim-val"><bdi dir="ltr">' + Math.round(heading) + '°</bdi></span></label>' +
        '<input id="dsm-sim-hdg" type="range" min="0" max="359" value="' + Math.round(heading) + '" style="width:100%;accent-color:var(--dsm-emerald);"></div>' +
        '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-sim-align">' + esc(tr('Align Directly to Qibla', 'براہ راست قبلہ رخ کریں')) + (hasValidQibla ? ' (<bdi dir="ltr">' + qiblaBearing.toFixed(1) + '°</bdi>)' : '') + '</button>' +
        '<button type="button" class="dsm-btn" id="dsm-sim-resume">' + esc(tr('Resume Live Compass', 'لائیو کمپاس دوبارہ چلائیں')) + '</button>' +
        '</div>';
      openSheet(dsmTitle('qibla_preview', 'Calibration & Preview Tool', 'کمپاس مدد اور پیش نظارہ'), sHtml, function (bEl) {
        var rng = bEl.querySelector('#dsm-sim-hdg');
        var val = bEl.querySelector('#dsm-sim-val');
        if (rng) rng.addEventListener('input', function () {
          simMode = true;
          var v = parseInt(rng.value, 10) || 0;
          if (val) val.innerHTML = '<bdi dir="ltr">' + Math.round(v) + '°</bdi>';
          setHeadingImmediate(v);
        });
        var al = bEl.querySelector('#dsm-sim-align');
        if (al) al.addEventListener('click', function () {
          haptic(15);
          simMode = true;
          var targetH = Math.round(qiblaBearing) % 360;
          if (rng) rng.value = targetH;
          if (val) val.innerHTML = '<bdi dir="ltr">' + targetH + '°</bdi>';
          setHeadingImmediate(targetH);
        });
        var resBtn = bEl.querySelector('#dsm-sim-resume');
        if (resBtn) resBtn.addEventListener('click', function () {
          simMode = false;
          attachSensors();
          updateDialDom(false);
          if (AE && typeof AE.closeSheet === 'function') AE.closeSheet();
        });
      });
    }

    function runQiblaGpsDetect(btnEl) {
      if (!navigator || !navigator.geolocation) {
        toast(tr('Could not detect location. Select a city below.', 'مقام معلوم نہیں ہو سکا۔ نیچے شہر منتخب کریں۔'));
        renderSalatSettingsSheet(null, function () { renderSalatQibla(root); });
        return;
      }
      if (btnEl) btnEl.disabled = true;
      navigator.geolocation.getCurrentPosition(function (pos) {
        if (disposed || !document.body.contains(root) || root.dataset.route !== 'salat-qibla') return;
        var lat = pos.coords.latitude;
        var lon = pos.coords.longitude;
        if (!isFinite(lat) || !isFinite(lon) || (Math.abs(lat) < 0.01 && Math.abs(lon) < 0.01)) {
          if (btnEl) btnEl.disabled = false;
          toast(tr('Could not detect location. Select a city below.', 'مقام معلوم نہیں ہو سکا۔ نیچے شہر منتخب کریں۔'));
          return;
        }
        var nearest = (Cities && typeof Cities.nearest === 'function') ? Cities.nearest(lat, lon) : null;
        var cityObj = (nearest && nearest.city) ? nearest.city : nearest;
        // Round stored coordinates to 2 decimals (~1.1 km) for privacy while keeping Qibla accurate to <0.02°
        AE.state.cityLat = Math.round(lat * 100) / 100;
        AE.state.cityLon = Math.round(lon * 100) / 100;
        if (cityObj && cityObj.name) {
          AE.state.cityKey = cityObj.key || String(cityObj.name).toLowerCase().replace(/\s+/g, '-');
          AE.state.cityName = cityObj.name;
          AE.state.cityTz = cityObj.tz || Intl.DateTimeFormat().resolvedOptions().timeZone || AE.state.cityTz;
        } else {
          AE.state.cityName = tr('Current Location', 'موجودہ مقام');
          AE.state.cityTz = Intl.DateTimeFormat().resolvedOptions().timeZone || AE.state.cityTz;
        }
        saveState();
        toast(tr('Qibla updated for ' + AE.state.cityName, 'قبلہ اپڈیٹ ہو گیا: ' + AE.state.cityName));
        if (!disposed && document.body.contains(root) && root.dataset.route === 'salat-qibla') {
          renderSalatQibla(root);
        }
      }, function () {
        if (disposed || !document.body.contains(root) || root.dataset.route !== 'salat-qibla') return;
        if (btnEl) btnEl.disabled = false;
        toast(tr('Could not detect location. Select a city below.', 'مقام معلوم نہیں ہو سکا۔ نیچے شہر منتخب کریں۔'));
      }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
    }

    // Format Shadow Time with explicit 180° direction mode (Face the Sun vs Shadow points to Qibla)
    var shadowStr = tr('No direct shadow crossing today', 'آج براہ راست سایہ کراسنگ نہیں');
    if (shadow && Array.isArray(shadow.events) && shadow.events.length) {
      shadowStr = shadow.events.slice(0, 2).map(function (ev) {
        var tStr = formatMsInTz(ev.timeMs, c.tz, sl.format24);
        var modeLbl = ev.mode === 'face_sun'
          ? tr('Face Sun', 'سورج کی طرف رخ')
          : tr('Shadow points to Qibla', 'سایہ قبلہ کی طرف');
        return tStr + ' (' + modeLbl + ')';
      }).join(' · ');
    }

    // Format next Sun Over Kaaba date/time
    var rasdStr = tr('May 28 / Jul 15', '۲۸ مئی / ۱۵ جولائی');
    if (nextRasd && nextRasd.timeMs) {
      var rDt = new Date(nextRasd.timeMs);
      var rDateFmt = rDt.toLocaleDateString(isUr() ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      var rDays = Math.max(0, Math.round(nextRasd.daysUntil || 0));
      rasdStr = rDateFmt + ' · ' + formatMsInTz(nextRasd.timeMs, c.tz, sl.format24) + ' (' + rDays + ' ' + tr('days', 'دن') + ')';
    }

    var html = '<div class="dsm-wrap">';
    // Interactive On-Screen Location Bar
    html += '<div class="dsm-card" style="padding:10px 12px;margin-bottom:12px;">';
    html += '<div class="dsm-row-between" style="gap:8px;flex-wrap:wrap;">';
    html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-qibla-city-btn" style="flex:1;min-width:150px;justify-content:flex-start;">' + ICONS.pin + ' <span>' + esc(c.name) + ' · ' + esc(tr('Change City', 'شہر بدلیں')) + '</span></button>';
    html += '<button type="button" class="dsm-btn dsm-btn-sm dsm-btn-primary" id="dsm-qibla-gps-btn" style="flex:0 0 auto;">' + ICONS.compass + ' <span>' + esc(tr('Current Location', 'موجودہ مقام')) + '</span></button>';
    html += '</div></div>';

    if (isPolarWarn) {
      html += '<div class="dsm-card" style="border-color:rgba(242,210,130,0.65);background:rgba(217,155,48,0.12);margin-bottom:12px;font-size:0.86rem;">';
      html += '<strong>' + esc(tr('Compass Notice:', 'کمپاس نوٹ:')) + '</strong> ' +
        esc(tr('Compass accuracy can be lower near the poles. Check Qibla using the Sun/Shadow time below.', 'قطبی علاقوں کے قریب کمپاس کی درستگی کم ہو سکتی ہے۔ نیچے سورج/سایہ کے وقت سے تصدیق کریں۔'));
      html += '</div>';
    }

    var showQiblaStyles = visibleQiblaStyles.length > 0;
    var qiblaPreviewTitle = dsmTitle('qibla_preview', 'Calibration & Preview Tool', 'کمپاس مدد اور پیش نظارہ');
    var qiblaInfoBlocks = dsmOrder([
      {
        fid: 'qibla_sun_shadow',
        render: function () {
          var ch = '<div class="dsm-card">';
          ch += '<strong style="display:block;margin-bottom:8px;font-size:0.94rem;">' + esc(dsmTitle('qibla_sun_shadow', 'Sun Direction & Shadow', 'سورج کی سمت اور سایہ')) + '</strong>';
          ch += '<div class="dsm-triple-grid" style="margin-top:0;grid-template-columns:repeat(2,minmax(0,1fr));">';
          ch += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Facing', 'آپ کا رخ')) + '</div><div class="dsm-triple-val" id="dsm-hdg-readout"><bdi dir="ltr">' + Math.round(heading) + '°</bdi></div></div>';
          ch += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Sun Direction', 'سورج کی سمت')) + '</div><div class="dsm-triple-val"><bdi dir="ltr">' + Math.round(sun.az || 0) + '°</bdi></div></div>';
          ch += '</div>';
          ch += '<div class="dsm-row-between" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--dsm-border);gap:8px;">';
          ch += '<span class="dsm-muted">' + esc(tr('Qibla Shadow Time:', 'قبلہ سایہ وقت:')) + '</span><strong style="text-align:end;font-size:0.86rem;">' + esc(shadowStr) + '</strong>';
          ch += '</div></div>';
          return ch;
        }
      },
      {
        fid: 'qibla_rasd',
        render: function () {
          var ch = '<div class="dsm-card">';
          ch += '<div class="dsm-row-between" style="gap:8px;">';
          ch += '<span class="dsm-muted" style="font-weight:700;">' + esc(dsmTitle('qibla_rasd', 'Sun Over Kaaba (Rasd)', 'کعبہ پر سورج (رصد القبلہ)')) + '</span>';
          ch += '<strong style="text-align:end;font-size:0.86rem;">' + esc(rasdStr) + '</strong>';
          ch += '</div></div>';
          return ch;
        }
      },
      {
        fid: 'qibla_preview',
        render: function () {
          var ch = '<div class="dsm-card dsm-qibla-sim-desktop">';
          ch += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(qiblaPreviewTitle) + '</strong><span class="dsm-source-pill" id="dsm-sim-val-inline">' + Math.round(heading) + '°</span></div>';
          ch += '<input id="dsm-sim-hdg-inline" type="range" min="0" max="359" value="' + Math.round(heading) + '" aria-label="' + esc(qiblaPreviewTitle) + '" style="width:100%;accent-color:var(--dsm-emerald);margin-bottom:10px;">';
          ch += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-sim-align-inline" style="width:100%;">' + esc(tr('Align Directly to Qibla', 'براہ راست قبلہ رخ کریں')) + (hasValidQibla ? ' (<bdi dir="ltr">' + qiblaBearing.toFixed(1) + '°</bdi>)' : '') + '</button>';
          ch += '</div>';
          ch += '<div class="dsm-row" style="flex-wrap:wrap;margin-bottom:12px;">';
          ch += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-qibla-calib" style="flex:1;min-width:160px;">' + esc(qiblaPreviewTitle) + '</button>';
          ch += '</div>';
          return ch;
        }
      }
    ], 'fid');

    html += '<div class="dsm-qibla-deck"' + (qiblaInfoBlocks.length ? '' : ' style="grid-template-columns:1fr;"') + '>';
    html += '<div class="dsm-qibla-dial-col">';
    html += '<div class="dsm-qibla-stage" data-qstyle="' + esc(activeStyle) + '" dir="ltr">';
    if (showQiblaStyles) {
      html += '<div class="dsm-qibla-styles" role="group" aria-label="' + esc(dsmTitle('qibla_styles', 'Compass Dial Styles (4)', 'کمپاس ڈیزائن (۴ انداز)')) + '">';
      visibleQiblaStyles.forEach(function (stOpt) {
        html += '<button type="button" class="dsm-qibla-style-btn' + (activeStyle === stOpt.id ? ' is-active' : '') + '" data-qibla-style="' + stOpt.id + '" aria-pressed="' + (activeStyle === stOpt.id ? 'true' : 'false') + '">' + esc(dsmTitle(stOpt.fid, stOpt.en, stOpt.ur)) + '</button>';
      });
      html += '</div>';
    }
    html += '<div id="dsm-qibla-status" class="dsm-qibla-turn-pill">' + esc(tr('Align Kaaba marker to top', 'کعبہ نشان کو اوپر لائیں')) + '</div>';
    html += '<div id="dsm-qibla-dial-slot">' + buildDialSvg(activeStyle) + '</div>';
    if (hasValidQibla) {
      html += '<div style="font-size:1.55rem;font-weight:800;color:#f2d282;margin-top:6px;"><bdi dir="ltr">' + qiblaBearing.toFixed(1) + '°</bdi> ' + esc(localizeCardinal(qibla.cardinal16 || '')) + '</div>';
      html += '<div style="font-size:0.86rem;opacity:0.9;margin-top:2px;">' + esc(c.name) + ' · <bdi dir="ltr">' + Math.round(qibla.distKm || 0).toLocaleString() + '</bdi> ' + esc(tr('km', 'کلومیٹر')) + ' (<bdi dir="ltr">' + Math.round(qibla.distMi || 0).toLocaleString() + '</bdi> ' + esc(tr('mi', 'میل')) + ') ' + esc(tr('to Makkah', 'مکہ مکرمہ تک')) + '</div>';
    } else {
      html += '<div style="font-size:1.1rem;font-weight:700;color:#f2d282;margin-top:6px;">' + esc(tr('Coordinates unavailable', 'مقام کے اعداد دستیاب نہیں')) + '</div>';
    }
    html += '<div><span id="dsm-qibla-sensor-status" class="dsm-qibla-sensor-pill"></span></div>';
    html += '<div class="dsm-qibla-legend">' +
      '<span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#34d399;"></i>' + esc(tr('±15° Qibla Zone', '±15° قبلہ حدود')) + '</span>' +
      '<span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#ffd257;"></i>' + esc(tr('Sun', 'سورج')) + '</span>' +
      '<span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#d2ecff;"></i>' + esc(tr('Moon', 'چاند')) + '</span>' +
      '</div>';
    html += '</div>';
    html += '</div>'; // end .dsm-qibla-dial-col

    if (qiblaInfoBlocks.length) {
      html += '<div class="dsm-qibla-info-col">';
      qiblaInfoBlocks.forEach(function (blk) { html += blk.render(); });
      html += '</div>'; // end .dsm-qibla-info-col
    }
    html += '</div>'; // end .dsm-qibla-deck

    html += '</div>';
    root.innerHTML = html;
    applyRotorAngle(displayUnwrapped);
    updateDialDom(false);

    var qCityBtn = root.querySelector('#dsm-qibla-city-btn');
    if (qCityBtn) qCityBtn.addEventListener('click', function () {
      haptic(10);
      if (typeof AE.openCitySchoolSheet === 'function') {
        AE.openCitySchoolSheet(function () { renderSalatQibla(root); });
      } else {
        renderSalatSettingsSheet();
      }
    });
    var qGpsBtn = root.querySelector('#dsm-qibla-gps-btn');
    if (qGpsBtn) qGpsBtn.addEventListener('click', function () {
      haptic(10);
      runQiblaGpsDetect(qGpsBtn);
    });

    root.querySelectorAll('[data-qibla-style]').forEach(function (sBtn) {
      sBtn.addEventListener('click', function () {
        var nextStyle = sBtn.getAttribute('data-qibla-style');
        if (!nextStyle || validStyleIds.indexOf(nextStyle) === -1 || nextStyle === activeStyle) return;
        haptic(8);
        activeStyle = nextStyle;
        AE.state.qiblaStyle = activeStyle;
        saveState();
        var stg = root.querySelector('.dsm-qibla-stage');
        if (stg) stg.setAttribute('data-qstyle', activeStyle);
        root.querySelectorAll('[data-qibla-style]').forEach(function (b) {
          var on = b.getAttribute('data-qibla-style') === activeStyle;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var slot = root.querySelector('#dsm-qibla-dial-slot');
        if (slot) slot.innerHTML = buildDialSvg(activeStyle);
        applyRotorAngle(displayUnwrapped);
        updateDialDom(simMode);
      });
    });

    var inlineRngEl = root.querySelector('#dsm-sim-hdg-inline');
    if (inlineRngEl) {
      inlineRngEl.addEventListener('input', function () {
        simMode = true;
        setHeadingImmediate(parseInt(inlineRngEl.value, 10) || 0);
      });
    }
    var inlineAlignEl = root.querySelector('#dsm-sim-align-inline');
    if (inlineAlignEl) {
      inlineAlignEl.addEventListener('click', function () {
        haptic(15);
        simMode = true;
        setHeadingImmediate(Math.round(qiblaBearing) % 360);
      });
    }

    var calBtn = root.querySelector('#dsm-qibla-calib');
    if (calBtn) calBtn.addEventListener('click', function () { haptic(10); openCalibrationSheet(); });

    return function () { runCleanups(); };
  }

  // --- View: 'salat-masjid' (Online OSM Live Search + Full 5 Jama'at Times Offline) ---
  function renderSalatMasjid(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Masjid Near Me', 'قریبی مساجد'), { back: 'salat', product: 'salat', showSearch: false });

    var filterTag = 'all';
    var showForm = false;
    var osmLoading = false;
    var osmError = '';
    var osmResults = [];
    var disposed = false;
    var activeCtrl = null;
    addCleanup(function () {
      disposed = true;
      if (activeCtrl) { try { activeCtrl.abort(); } catch (_) {} activeCtrl = null; }
    });

    function haversineKm(lat1, lon1, lat2, lon2) {
      var R = 6371, rad = Math.PI / 180;
      var dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
      var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function queryOverpassMasjids(lat, lon) {
      if (osmLoading) return;
      osmLoading = true;
      osmError = '';
      draw();
      var q = '[out:json][timeout:10];(node["amenity"="place_of_worship"]["religion"="muslim"](around:6000,' + lat + ',' + lon + ');way["amenity"="place_of_worship"]["religion"="muslim"](around:6000,' + lat + ',' + lon + '););out center 20;';
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      activeCtrl = ctrl;
      var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 8500) : null;
      fetch('https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(q), ctrl ? { signal: ctrl.signal } : {})
        .then(function (r) {
          if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
          var ct = (r.headers && r.headers.get('content-type')) || '';
          if (/text\/html|application\/xhtml/i.test(ct)) throw new Error('Unexpected HTML response');
          return r.json();
        })
        .then(function (json) {
          if (timer) clearTimeout(timer);
          if (activeCtrl === ctrl) activeCtrl = null;
          if (disposed) return;
          var els = (json && Array.isArray(json.elements)) ? json.elements : [];
          var seen = {};
          osmResults = els.map(function (el) {
            var eLat = typeof el.lat === 'number' ? el.lat : (el.center && el.center.lat);
            var eLon = typeof el.lon === 'number' ? el.lon : (el.center && el.center.lon);
            var tags = el.tags || {};
            var name = tags.name || tags['name:en'] || tags['name:ur'] || tr('Local Masjid', 'مقامی مسجد');
            var area = [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean).join(', ');
            var dist = (typeof eLat === 'number' && typeof eLon === 'number') ? haversineKm(lat, lon, eLat, eLon) : 99;
            return { id: 'osm_' + el.id, name: name, area: area, lat: eLat, lon: eLon, distKm: dist };
          }).filter(function (x) {
            if (!x.name || seen[x.name]) return false;
            seen[x.name] = true;
            return true;
          }).sort(function (a, b) { return a.distKm - b.distKm; }).slice(0, 12);
          osmLoading = false;
          if (!osmResults.length) {
            osmError = tr('No Masjids found within 6 km. Open Maps or add your local Masjid below.', '۶ کلومیٹر میں کوئی مسجد نہیں ملی۔ نقشہ کھولیں یا نیچے اپنی مسجد شامل کریں۔');
          }
          if (!disposed && document.body.contains(root)) draw();
        })
        .catch(function () {
          if (timer) clearTimeout(timer);
          if (activeCtrl === ctrl) activeCtrl = null;
          if (disposed) return;
          osmLoading = false;
          osmError = tr('Could not load nearby Masjids right now. Open Maps above or view your saved Masjids below.', 'قریبی مساجد ابھی لوڈ نہیں ہو سکیں۔ اوپر نقشہ کھولیں یا نیچے محفوظ مساجد دیکھیں۔');
          if (!disposed && document.body.contains(root)) draw();
        });
    }

    function draw() {
      var c = getSalatCfg().city;
      var mapsUrl = 'https://www.google.com/maps/search/masjid+near+me/@' + c.lat + ',' + c.lon + ',14z';
      var showOsm = dsmVis('masjid_osm_search');
      var masjidFilterDefs = [
        { key: 'jumuah', fid: 'masjid_flt_jumuah', en: "Jumu'ah", ur: 'جمعہ' },
        { key: 'wudu', fid: 'masjid_flt_wudu', en: 'Wudu Facility', ur: 'وضو خانہ' },
        { key: 'women', fid: 'masjid_flt_women', en: "Women's Section", ur: 'خواتین کا حصہ' }
      ];
      var visibleMasjidFilters = dsmVis('masjid_filters') ? dsmOrder(masjidFilterDefs, 'fid') : [];
      var showFilters = visibleMasjidFilters.length > 0;
      var showAddForm = dsmVis('masjid_add_form');
      if (!showFilters || (filterTag !== 'all' && !visibleMasjidFilters.some(function (f) { return f.key === filterTag; }))) {
        filterTag = 'all';
      }

      var bannerActions = dsmOrder([
        { fid: 'masjid_osm_search', kind: 'osm' },
        { fid: 'masjid_maps_link', kind: 'maps' }
      ], 'fid');

      var list = st.masjids.filter(function (m) {
        if (filterTag === 'jumuah') return !!(m.jumuah && m.jumuah.trim());
        if (filterTag === 'wudu') return !!m.wudu;
        if (filterTag === 'women') return !!m.women;
        return true;
      });

      var html = '<div class="dsm-wrap">';
      html += '<div class="dsm-banner-emerald">';
      html += '<div style="font-weight:700;font-size:1.05rem;margin-bottom:4px;">' + esc(tr('Find Nearby Masjids', 'قریبی مساجد تلاش کریں')) + '</div>';
      html += '<div class="dsm-banner-sub"' + (bannerActions.length ? ' style="margin-bottom:12px;"' : '') + '>' + esc(c.name) + '</div>';
      if (bannerActions.length) {
        html += '<div class="dsm-row" style="flex-wrap:wrap;">';
        bannerActions.forEach(function (act) {
          if (act.kind === 'osm') {
            html += '<button type="button" class="dsm-btn dsm-btn-gold" id="dsm-osm-masjids" style="flex:1;min-width:170px;"' + (osmLoading ? ' disabled' : '') + '>' + ICONS.search + ' ' + esc(osmLoading ? tr('Searching...', 'تلاش جاری ہے...') : dsmTitle('masjid_osm_search', 'Live Nearby Masjid Search', 'قریبی مساجد تلاش کریں')) + '</button>';
          } else if (act.kind === 'maps') {
            html += '<a class="dsm-btn" href="' + esc(mapsUrl) + '" target="_blank" rel="noopener noreferrer" style="flex:1;min-width:140px;background:rgba(255,255,255,0.12);border-color:rgba(240,207,125,0.45);color:#f6f3ea;">' + ICONS.pin + ' ' + esc(dsmTitle('masjid_maps_link', 'Open in Google Maps', 'نقشے میں کھولیں')) + '</a>';
          }
        });
        html += '</div>';
      }
      html += '</div>';

      // Nearby Masjids Results Panel
      if (showOsm && osmError) {
        html += '<div class="dsm-card" style="padding:12px;"><div class="dsm-muted">' + esc(osmError) + '</div></div>';
      }
      if (showOsm && osmResults.length) {
        html += '<div class="dsm-card" style="padding:12px;">';
        html += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(tr('Nearby Masjids', 'قریبی مساجد')) + ' (' + osmResults.length + ')</strong>';
        html += '<button type="button" class="dsm-clear-btn" id="dsm-osm-clear" aria-label="' + esc(tr('Close', 'بند کریں')) + '">✕</button></div>';
        osmResults.forEach(function (r, idx) {
          var dirUrl = (typeof r.lat === 'number' && typeof r.lon === 'number')
            ? ('https://www.google.com/maps/search/?api=1&query=' + r.lat + ',' + r.lon)
            : ('https://www.google.com/maps/search/' + encodeURIComponent(r.name + ' ' + c.name));
          html += '<div style="padding:10px 0;' + (idx > 0 ? 'border-top:1px solid var(--dsm-border);' : '') + '">';
          html += '<div class="dsm-row-between"><strong style="font-size:0.94rem;">' + esc(r.name) + '</strong><span class="dsm-source-pill">' + r.distKm.toFixed(1) + ' ' + esc(tr('km', 'کلومیٹر')) + '</span></div>';
          if (r.area) html += '<div class="dsm-muted" style="font-size:0.8rem;margin:2px 0 6px;">' + esc(r.area) + '</div>';
          html += '<div class="dsm-row" style="margin-top:6px;">';
          html += '<button type="button" class="dsm-btn dsm-btn-primary dsm-btn-sm" data-save-osm="' + idx + '">' + esc(tr('+ Save', '+ محفوظ کریں')) + '</button>';
          html += '<a class="dsm-btn dsm-btn-sm" href="' + esc(dirUrl) + '" target="_blank" rel="noopener noreferrer">' + ICONS.pin + ' ' + esc(tr('Directions', 'راستہ')) + '</a>';
          html += '</div></div>';
        });
        html += '</div>';
      }

      // Filter Tags
      if (showFilters) {
        var filtersTitle = dsmTitle('masjid_filters', 'Masjid Facility Filters', 'مساجد فلٹرز');
        html += '<div class="dsm-muted" style="font-size:0.78rem;font-weight:700;margin-bottom:4px;">' + esc(filtersTitle) + '</div>';
        html += '<div class="dsm-chips" role="group" aria-label="' + esc(filtersTitle) + '">';
        html += '<button type="button" class="dsm-chip' + (filterTag === 'all' ? ' is-active' : '') + '" data-mf="all">' + esc(tr('All', 'سب')) + '</button>';
        visibleMasjidFilters.forEach(function (f) {
          html += '<button type="button" class="dsm-chip' + (filterTag === f.key ? ' is-active' : '') + '" data-mf="' + f.key + '">' + esc(dsmTitle(f.fid, f.en, f.ur)) + '</button>';
        });
        html += '</div>';
      }

      // Saved Local Masjids Header
      var addFormTitle = dsmTitle('masjid_add_form', 'Add Local Masjid Form', 'مسجد شامل کریں فارم');
      html += '<div class="dsm-row-between" style="margin-bottom:10px;"><h2 class="dsm-title">' + esc(tr('My Saved Local Masjids', 'میری محفوظ مساجد')) + ' (' + st.masjids.length + ')</h2>';
      if (showAddForm) {
        html += '<button type="button" class="dsm-btn dsm-btn-primary dsm-btn-sm" id="dsm-add-masjid-toggle">' + (showForm ? esc(tr('Cancel', 'بند کریں')) : esc(addFormTitle)) + '</button>';
      }
      html += '</div>';

      if (showAddForm && showForm) {
        html += '<form id="dsm-masjid-form" class="dsm-card dsm-col">';
        html += '<strong style="font-size:0.94rem;">' + esc(addFormTitle) + '</strong>';
        html += '<input type="text" id="dsm-m-name" class="dsm-input" required placeholder="' + esc(tr('Masjid Name (e.g. East London Mosque)', 'مسجد کا نام')) + '">';
        html += '<input type="text" id="dsm-m-area" class="dsm-input" placeholder="' + esc(tr('Area / Street (optional)', 'علاقہ / پتہ')) + '">';
        html += '<div class="dsm-muted" style="font-size:0.8rem;font-weight:700;margin-top:2px;">' + esc(tr("Jama'at / Iqamah Times (Optional)", 'جماعت کے اوقات (اختیاری)')) + '</div>';
        html += '<div class="dsm-iqamah-grid">';
        html += '<input type="text" id="dsm-m-fajr" class="dsm-input" style="min-height:42px;padding:6px 8px;font-size:0.84rem;" placeholder="' + esc(tr('Fajr', 'فجر')) + '">';
        html += '<input type="text" id="dsm-m-dhuhr" class="dsm-input" style="min-height:42px;padding:6px 8px;font-size:0.84rem;" placeholder="' + esc(tr('Dhuhr', 'ظہر')) + '">';
        html += '<input type="text" id="dsm-m-asr" class="dsm-input" style="min-height:42px;padding:6px 8px;font-size:0.84rem;" placeholder="' + esc(tr('Asr', 'عصر')) + '">';
        html += '<input type="text" id="dsm-m-maghrib" class="dsm-input" style="min-height:42px;padding:6px 8px;font-size:0.84rem;" placeholder="' + esc(tr('Maghrib', 'مغرب')) + '">';
        html += '<input type="text" id="dsm-m-isha" class="dsm-input" style="min-height:42px;padding:6px 8px;font-size:0.84rem;" placeholder="' + esc(tr('Isha', 'عشاء')) + '">';
        html += '<input type="text" id="dsm-m-jumuah" class="dsm-input" style="min-height:42px;padding:6px 8px;font-size:0.84rem;" placeholder="' + esc(tr("Jumu'ah", 'جمعہ')) + '">';
        html += '</div>';
        html += '<div class="dsm-row" style="flex-wrap:wrap;">';
        html += '<label class="dsm-chip" style="cursor:pointer;"><input type="checkbox" id="dsm-m-wudu" checked> ' + esc(tr('Wudu Facility', 'وضو خانہ')) + '</label>';
        html += '<label class="dsm-chip" style="cursor:pointer;"><input type="checkbox" id="dsm-m-women"> ' + esc(tr("Women's Section", 'خواتین کا حصہ')) + '</label>';
        html += '</div>';
        html += '<button type="submit" class="dsm-btn dsm-btn-primary">' + esc(tr('Save Masjid', 'مسجد محفوظ کریں')) + '</button>';
        html += '</form>';
      }

      if (!list.length) {
        html += '<div class="dsm-card" style="text-align:center;padding:24px 14px;">';
        html += '<p class="dsm-muted" style="margin:0;">' + esc(tr('No saved Masjids yet. Tap "Find Nearby Masjids" above or "+ Add Masjid" to save your Masjid\'s Jama\'at & Jumu\'ah times.', 'ابھی کوئی مسجد محفوظ نہیں۔ اوپر "قریبی مساجد تلاش کریں" یا "+ مسجد شامل کریں" سے جماعت اور جمعہ کے اوقات محفوظ کریں۔')) + '</p>';
        html += '</div>';
      } else {
        list.forEach(function (m) {
          var qMap = 'https://www.google.com/maps/search/' + encodeURIComponent(m.name + ' ' + (m.area || c.name));
          var iq = m.iqamah || {};
          var hasIq = iq.fajr || iq.dhuhr || iq.asr || iq.maghrib || iq.isha || m.jumuah;
          html += '<div class="dsm-card">';
          html += '<div class="dsm-row-between"><strong style="font-size:1.02rem;">' + esc(m.name) + '</strong>';
          html += '<button type="button" class="dsm-clear-btn" data-del-masjid="' + esc(m.id) + '" aria-label="' + esc(tr('Delete Masjid', 'حذف کریں')) + '">✕</button></div>';
          if (m.area) html += '<div class="dsm-muted" style="margin:2px 0 8px;">' + esc(m.area) + '</div>';
          if (hasIq) {
            html += '<div class="dsm-iqamah-grid">';
            [['fajr', iq.fajr], ['dhuhr', iq.dhuhr], ['asr', iq.asr], ['maghrib', iq.maghrib], ['isha', iq.isha], ['jumuah', m.jumuah]].forEach(function (pair) {
              if (!pair[1]) return;
              var lbl = pair[0] === 'jumuah' ? tr("Jumu'ah", 'جمعہ') : prayerLabel(pair[0]);
              html += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(lbl) + '</div><div class="dsm-triple-val" style="font-size:0.84rem;">' + esc(pair[1]) + '</div></div>';
            });
            html += '</div>';
          }
          html += '<div class="dsm-chips" style="margin-bottom:10px;">';
          if (m.wudu) html += '<span class="dsm-hukm dsm-hukm-fard">' + esc(tr('Wudu ✓', 'وضو ✓')) + '</span>';
          if (m.women) html += '<span class="dsm-hukm dsm-hukm-sunnah">' + esc(tr("Women's Section ✓", 'خواتین ✓')) + '</span>';
          html += '</div>';
          html += '<a class="dsm-btn dsm-btn-sm" href="' + esc(qMap) + '" target="_blank" rel="noopener noreferrer">' + ICONS.pin + ' ' + esc(tr('Directions in Maps', 'راستہ دیکھیں')) + '</a>';
          html += '</div>';
        });
      }

      html += '</div>';
      root.innerHTML = html;

      var osmBtn = root.querySelector('#dsm-osm-masjids');
      if (osmBtn) osmBtn.addEventListener('click', function () { haptic(10); queryOverpassMasjids(c.lat, c.lon); });
      var osmClr = root.querySelector('#dsm-osm-clear');
      if (osmClr) osmClr.addEventListener('click', function () { osmResults = []; osmError = ''; draw(); });
      root.querySelectorAll('[data-save-osm]').forEach(function (b) {
        b.addEventListener('click', function () {
          var item = osmResults[parseInt(b.getAttribute('data-save-osm'), 10)];
          if (!item) return;
          st.masjids.unshift({
            id: 'msj_' + Date.now(),
            name: item.name,
            area: item.area || c.name,
            jumuah: '',
            iqamah: {},
            wudu: true,
            women: false
          });
          saveState();
          haptic(14);
          toast(tr('Saved: ', 'محفوظ ہو گئی: ') + item.name);
          draw();
        });
      });
      root.querySelectorAll('[data-mf]').forEach(function (b) {
        b.addEventListener('click', function () { haptic(10); filterTag = b.getAttribute('data-mf'); draw(); });
      });
      var addTgl = root.querySelector('#dsm-add-masjid-toggle');
      if (addTgl) addTgl.addEventListener('click', function () { haptic(10); showForm = !showForm; draw(); });
      var form = root.querySelector('#dsm-masjid-form');
      if (form) form.addEventListener('submit', function (e) {
        e.preventDefault();
        var getVal = function (sel) { var el = root.querySelector(sel); return el ? (el.value || '').trim() : ''; };
        var getChk = function (sel) { var el = root.querySelector(sel); return !!(el && el.checked); };
        var name = getVal('#dsm-m-name');
        if (!name) return;
        st.masjids.unshift({
          id: 'msj_' + Date.now(),
          name: name,
          area: getVal('#dsm-m-area'),
          jumuah: getVal('#dsm-m-jumuah'),
          iqamah: {
            fajr: getVal('#dsm-m-fajr'),
            dhuhr: getVal('#dsm-m-dhuhr'),
            asr: getVal('#dsm-m-asr'),
            maghrib: getVal('#dsm-m-maghrib'),
            isha: getVal('#dsm-m-isha')
          },
          wudu: getChk('#dsm-m-wudu'),
          women: getChk('#dsm-m-women')
        });
        saveState();
        showForm = false;
        haptic(15);
        toast(tr('Masjid saved', 'مسجد محفوظ ہو گئی'));
        draw();
      });
      root.querySelectorAll('[data-del-masjid]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-del-masjid');
          st.masjids = st.masjids.filter(function (m) { return m.id !== id; });
          saveState();
          toast(tr('Masjid removed', 'مسجد ہٹا دی گئی'));
          draw();
        });
      });
    }

    draw();
    return function () { runCleanups(); };
  }

  // --- View: 'salat-hijri' (Hijri Calendar + Upcoming Countdowns + Selected Day Suhoor/Iftar) ---
  function renderSalatHijri(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Islamic Calendar', 'اسلامی کیلنڈر'), { back: 'salat', product: 'salat', showSearch: false });

    var slInit = getSalatCfg();
    var cityCivilToday = getCivilDateInTz(new Date(), slInit.city.tz);
    var today = new Date(cityCivilToday.year, cityCivilToday.month - 1, cityCivilToday.day, 12, 0, 0);
    var todayKey = today.getFullYear() + '-' + pad2(today.getMonth() + 1) + '-' + pad2(today.getDate());
    var effOff0 = (AE && typeof AE.getEffectiveHijriOffset === 'function') ? AE.getEffectiveHijriOffset() : (typeof st.hijriOffset === 'number' ? st.hijriOffset : -1);
    var todayH = gregorianToHijri(today.getFullYear(), today.getMonth() + 1, today.getDate(), effOff0);
    var viewYear = todayH.year;
    var viewMonth = todayH.month;
    var selectedKey = todayKey;

    function draw() {
      var sl = getSalatCfg();
      var c = sl.city;
      var off = (AE && typeof AE.getEffectiveHijriOffset === 'function') ? AE.getEffectiveHijriOffset() : (typeof st.hijriOffset === 'number' ? st.hijriOffset : -1);
      var startJdn = hijriToJdn(viewYear, viewMonth, 1) - off;
      var nextM = viewMonth === 12 ? 1 : viewMonth + 1;
      var nextY = viewMonth === 12 ? viewYear + 1 : viewYear;
      var nextStartJdn = hijriToJdn(nextY, nextM, 1) - off;
      var daysInMonth = Math.max(29, Math.min(30, nextStartJdn - startJdn));
      var firstDow = (startJdn + 1) % 7;

      var mTitle = (isUr() ? HIJRI_MONTHS_UR[viewMonth] : HIJRI_MONTHS_EN[viewMonth]) + ' ' + viewYear;
      var fastedTotal = st.hijri.fastedDays.length;

      var showHijriOffset = dsmVis('hijri_offset');
      var showHijriFasting = dsmVis('hijri_fasting');

      var html = '<div class="dsm-wrap">';

      // Current Date Hero Card
      html += '<div class="dsm-banner-emerald">';
      html += '<div class="dsm-row-between">';
      html += '<div><div style="font-size:1.12rem;font-weight:800;color:#f2d282;">' + esc(formatHijriStr(today, off, c.tz)) + '</div>';
      html += '<div class="dsm-banner-sub">' + esc(today.toLocaleDateString(isUr() ? 'ur-PK' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</div></div>';
      if (showHijriFasting) {
        html += '<span class="dsm-source-pill" style="background:rgba(255,255,255,0.14);color:#f6f3ea;">' + esc(tr('Fasted: ', 'روزے: ')) + fastedTotal + '</span>';
      }
      html += '</div>';
      if (showHijriOffset) {
        html += '<div class="dsm-row" style="margin-top:10px;flex-wrap:wrap;">';
        html += '<span class="dsm-banner-sub">' + esc(dsmTitle('hijri_offset', 'Moon Sighting Offset', 'چاند کی رویت ترمیم')) + ':</span>';
        [-1, 0, 1].forEach(function (d) {
          var dLbl = isUr() ? ((d > 0 ? '+' : '') + d + ' دن') : ((d > 0 ? '+' + d : d) + 'd');
          html += '<button type="button" class="dsm-btn dsm-btn-sm' + (off === d ? ' dsm-btn-gold' : '') + '" data-hoff="' + d + '" style="min-height:36px;padding:4px 10px;">' + esc(dLbl) + '</button>';
        });
        html += '</div>';
      }
      html += '</div>';

      // Monthly Hijri Grid Card
      html += '<div class="dsm-card">';
      html += '<div class="dsm-row-between">';
      html += '<button type="button" class="dsm-icon-btn" id="dsm-cal-prev" aria-label="' + esc(tr('Previous month', 'پچھلا مہینہ')) + '">‹</button>';
      html += '<strong style="font-size:1.05rem;">' + esc(mTitle) + '</strong>';
      html += '<button type="button" class="dsm-icon-btn" id="dsm-cal-next" aria-label="' + esc(tr('Next month', 'اگلا مہینہ')) + '">›</button>';
      html += '</div>';

      html += '<div class="dsm-cal-grid">';
      var dows = isUr() ? ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      dows.forEach(function (w) { html += '<div class="dsm-cal-dow">' + esc(w) + '</div>'; });
      for (var e = 0; e < firstDow; e++) html += '<div class="dsm-cal-cell is-empty"></div>';

      for (var hd = 1; hd <= daysInMonth; hd++) {
        var j = startJdn + (hd - 1);
        var g = jdnToGregorian(j);
        var gKey = g.year + '-' + pad2(g.month) + '-' + pad2(g.day);
        var dow = (j + 1) % 7;
        var isMonThu = (dow === 1 || dow === 4);
        var isBeed = (hd === 13 || hd === 14 || hd === 15);
        var occ = getIslamicOccasion(viewMonth, hd);
        var isFasted = showHijriFasting && isDayFasted(st, gKey);
        var cls = 'dsm-cal-cell' +
          (gKey === todayKey ? ' is-today' : '') +
          (gKey === selectedKey ? ' is-selected' : '') +
          (isFasted ? ' is-fasted' : '') +
          (isBeed ? ' is-beed' : '');
        html += '<button type="button" class="' + cls + '" data-cal-day="' + gKey + '">';
        html += '<span>' + hd + '</span>';
        html += '<span class="dsm-cal-sub">' + g.day + '/' + g.month + '</span>';
        if (isMonThu || isBeed || occ) html += '<span class="dsm-cal-dot"></span>';
        html += '</button>';
      }
      html += '</div>';

      // Legend
      html += '<div class="dsm-row" style="flex-wrap:wrap;margin-top:12px;font-size:0.78rem;color:var(--dsm-muted);">';
      html += '<span>● ' + esc(tr('Mon/Thu & Sunnah Fast', 'پیر/جمعرات مسنون روزہ')) + '</span>';
      html += '<span style="padding:2px 8px;border-radius:8px;background:var(--dsm-gold-soft);">13-15 ' + esc(tr('Ayyam al-Beed', 'ایامِ بیض')) + '</span>';
      if (showHijriFasting) {
        html += '<span style="padding:2px 8px;border-radius:8px;background:var(--dsm-emerald);color:#fff;">' + esc(tr('Fasted ✓', 'روزہ رکھا ✓')) + '</span>';
      }
      html += '</div></div>';

      // Selected Day data for Fasting Tracker & Date Converter cards
      var selParts = selectedKey.split('-');
      var sg = { year: +selParts[0], month: +selParts[1], day: +selParts[2] };
      var sh = gregorianToHijri(sg.year, sg.month, sg.day, off);
      var shDateStr = sh.day + ' ' + (isUr() ? HIJRI_MONTHS_UR[sh.month] : HIJRI_MONTHS_EN[sh.month]) + ' ' + sh.year;
      var sFasted = isDayFasted(st, selectedKey);
      var sOcc = getIslamicOccasion(sh.month, sh.day);
      var sDow = (gregorianToJdn(sg.year, sg.month, sg.day) + 1) % 7;
      var sSunnah = [];
      if (sDow === 1) sSunnah.push(tr('Monday Sunnah Fast', 'پیر کا مسنون روزہ'));
      if (sDow === 4) sSunnah.push(tr('Thursday Sunnah Fast', 'جمعرات کا مسنون روزہ'));
      if (sh.day >= 13 && sh.day <= 15) sSunnah.push(tr('Ayyam al-Beed (White Days)', 'ایامِ بیض (۱۳-۱۵)'));
      if (sOcc) sSunnah.push(tr(sOcc.en, sOcc.ur));

      var selPrayerDay = null;
      if (showHijriFasting) {
        try {
          if (Astro && typeof Astro.computePrayerDay === 'function') {
            selPrayerDay = Astro.computePrayerDay({
              year: sg.year, month: sg.month, day: sg.day,
              lat: c.lat, lon: c.lon, timeZone: c.tz,
              method: sl.method, madhab: sl.madhab, userOffsets: sl.offsets
            });
          }
        } catch (_) {}
      }

      var hijriCards = dsmOrder([
        {
          fid: 'hijri_fasting',
          render: function () {
            var ch = '<div class="dsm-card">';
            ch += '<strong style="display:block;margin-bottom:8px;font-size:0.92rem;">' + esc(dsmTitle('hijri_fasting', 'Fasting Tracker & Suhoor/Iftar', 'روزہ ٹریکر اور سحر و افطار')) + '</strong>';
            ch += '<div class="dsm-row-between" style="margin-bottom:8px;">';
            ch += '<div><strong>' + esc(shDateStr) + '</strong>';
            ch += '<div class="dsm-muted">' + esc(selectedKey) + '</div></div>';
            ch += '<button type="button" class="dsm-btn ' + (sFasted ? 'dsm-btn-primary' : '') + ' dsm-btn-sm" id="dsm-toggle-fast">' + (sFasted ? esc(tr('Fasted ✓', 'روزہ رکھا ✓')) : esc(tr('Mark Fasted', 'روزہ درج کریں'))) + '</button>';
            ch += '</div>';
            if (selPrayerDay) {
              ch += '<div class="dsm-seg" style="margin-bottom:10px;padding:8px;text-align:center;">';
              ch += '<div><div class="dsm-triple-lbl">' + esc(tr('Suhoor Ends (Fajr)', 'سحری ختم (فجر)')) + '</div><div class="dsm-triple-val">' + esc(formatMsInTz(selPrayerDay.fajr, c.tz, sl.format24)) + '</div></div>';
              ch += '<div><div class="dsm-triple-lbl">' + esc(tr('Iftar Time (Maghrib)', 'افطار (مغرب)')) + '</div><div class="dsm-triple-val">' + esc(formatMsInTz(selPrayerDay.maghrib, c.tz, sl.format24)) + '</div></div>';
              ch += '</div>';
            }
            if (sSunnah.length) {
              ch += '<div class="dsm-chips" style="margin-bottom:0;">';
              sSunnah.forEach(function (s) { ch += '<span class="dsm-source-pill">' + esc(s) + '</span>'; });
              ch += '</div>';
            }
            ch += '</div>';
            return ch;
          }
        },
        {
          fid: 'hijri_date_converter',
          render: function () {
            var ch = '<div class="dsm-card">';
            ch += '<div class="dsm-row-between" style="margin-bottom:8px;">';
            ch += '<label for="dsm-date-inspect" style="font-weight:700;font-size:0.92rem;">' + esc(dsmTitle('hijri_date_converter', 'Check Any Date Converter', 'تاریخ کی تبدیلی')) + '</label>';
            ch += '<span class="dsm-source-pill">' + esc(shDateStr) + '</span>';
            ch += '</div>';
            ch += '<input type="date" id="dsm-date-inspect" class="dsm-input" value="' + esc(selectedKey) + '">';
            ch += '</div>';
            return ch;
          }
        },
        {
          fid: 'hijri_events',
          render: function () {
            var upcoming = getUpcomingIslamicEvents(today, off);
            var ch = '<div class="dsm-card">';
            ch += '<strong style="display:block;margin-bottom:8px;">' + esc(dsmTitle('hijri_events', 'Upcoming Islamic Events', 'آنے والے اسلامی ایام')) + '</strong>';
            upcoming.forEach(function (ev, i) {
              var cdTxt = ev.days === 0 ? tr('Today', 'آج') : (ev.days === 1 ? tr('Tomorrow', 'کل') : (ev.days + ' ' + tr('days', 'دن')));
              ch += '<div class="dsm-row-between" style="padding:8px 0;' + (i > 0 ? 'border-top:1px solid var(--dsm-border);' : '') + '">';
              ch += '<div><strong class="' + (isUr() ? 'ae-ur' : '') + '" style="font-size:' + (isUr() ? '1.08rem' : '0.9rem') + ';">' + esc(tr(ev.en, ev.ur)) + '</strong>';
              ch += '<div class="dsm-muted" style="font-size:0.76rem;">' + esc(ev.gDate) + '</div></div>';
              ch += '<span class="dsm-source-pill">' + esc(cdTxt) + '</span>';
              ch += '</div>';
            });
            ch += '</div>';
            return ch;
          }
        }
      ], 'fid');

      hijriCards.forEach(function (card) { html += card.render(); });

      html += '</div>';
      root.innerHTML = html;

      root.querySelectorAll('[data-hoff]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          st.hijriOffset = parseInt(b.getAttribute('data-hoff'), 10) || 0;
          st.hijriUserOffsetSet = true;
          saveState();
          if (AE && typeof AE.updateTopbarDateTime === 'function') AE.updateTopbarDateTime();
          if (global.AENamazWidget && typeof global.AENamazWidget.refresh === 'function') global.AENamazWidget.refresh();
          draw();
        });
      });
      var prevM = root.querySelector('#dsm-cal-prev');
      if (prevM) prevM.addEventListener('click', function () {
        if (viewMonth === 1) { viewMonth = 12; viewYear--; } else viewMonth--;
        draw();
      });
      var nextMBtn = root.querySelector('#dsm-cal-next');
      if (nextMBtn) nextMBtn.addEventListener('click', function () {
        if (viewMonth === 12) { viewMonth = 1; viewYear++; } else viewMonth++;
        draw();
      });
      root.querySelectorAll('[data-cal-day]').forEach(function (cell) {
        cell.addEventListener('click', function () {
          haptic(10);
          var gk = cell.getAttribute('data-cal-day');
          if (selectedKey === gk && dsmVis('hijri_fasting')) {
            var nowOn = toggleDayFasted(st, gk);
            saveState();
            toast(nowOn ? tr('Marked Fasted ✓', 'روزہ درج ہو گیا ✓') : tr('Unmarked fast', 'روزہ ہٹا دیا گیا'));
          } else {
            selectedKey = gk;
          }
          draw();
        });
      });
      var tfBtn = root.querySelector('#dsm-toggle-fast');
      if (tfBtn) tfBtn.addEventListener('click', function () {
        haptic(12);
        var nowOn = toggleDayFasted(st, selectedKey);
        saveState();
        toast(nowOn ? tr('Marked Fasted ✓', 'روزہ درج ہو گیا ✓') : tr('Unmarked fast', 'روزہ ہٹا دیا گیا'));
        draw();
      });
      var dInp = root.querySelector('#dsm-date-inspect');
      if (dInp) dInp.addEventListener('change', function () {
        if (!dInp.value) return;
        selectedKey = dInp.value;
        var p = dInp.value.split('-');
        var curOff = (AE && typeof AE.getEffectiveHijriOffset === 'function') ? AE.getEffectiveHijriOffset() : (st.hijriOffset || 0);
        var nh = gregorianToHijri(+p[0], +p[1], +p[2], curOff);
        viewYear = nh.year; viewMonth = nh.month;
        draw();
      });
    }

    draw();
    return function () { runCleanups(); };
  }

  // --- View: 'salat-qaza' (Compassionate Qaza-e-Umri Tracker: Clear Prayed/Undo + Pace + History) ---
  function renderSalatQaza(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var qz = st.qaza;
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Qaza-e-Umri', 'قضائے عمری'), { back: 'salat', product: 'salat', showSearch: false });

    var PRAYERS_6 = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr'];
    var showSetup = (qz.totalInitial === 0 && PRAYERS_6.reduce(function (s, k) { return s + (qz[k] || 0); }, 0) === 0);
    var showPinBox = false;
    var qf = qz.fasts;
    var showFastCalc = (qf.totalInitial === 0 && qf.remaining === 0);

    function recordFastHistory(labelEn, labelUr, count, fromPlan, fromManual) {
      if (!Array.isArray(qf.history)) qf.history = [];
      qf.history.unshift({
        ts: Date.now(),
        en: labelEn,
        ur: labelUr,
        count: count || 1,
        fromPlan: fromPlan || 0,
        fromManual: fromManual || 0
      });
      if (qf.history.length > 25) qf.history.length = 25;
    }

    function syncFastCompleted() {
      var base = Math.max(qf.totalInitial || 0, qf.remaining || 0);
      var planKept = Math.max(0, base - (qf.remaining || 0));
      qf.completed = planKept + (qf.manualCompleted || 0);
      return { base: base, planKept: planKept, totalKept: qf.completed };
    }

    function recordQazaHistory(labelEn, labelUr, count) {
      if (!Array.isArray(qz.history)) qz.history = [];
      qz.history.unshift({
        ts: Date.now(),
        en: labelEn,
        ur: labelUr,
        count: count || 1
      });
      if (qz.history.length > 25) qz.history.length = 25;
    }

    function totalManualCompleted() {
      var mc = qz.manualCompleted || {};
      return PRAYERS_6.reduce(function (s, k) { return s + (mc[k] || 0); }, 0);
    }

    function draw() {
      var showQazaCalc = dsmVis('qaza_calculator');
      var showQazaPin = dsmVis('qaza_pin');
      var activePin = qz.pin || (st.mamulat && st.mamulat.privatePin) || '';
      if (showQazaPin && activePin && !_qazaSessionUnlocked) {
        var lockHtml = '<div class="dsm-wrap"><div class="dsm-card" style="text-align:center;padding:28px 18px;">' +
          '<h2 class="dsm-title" style="margin-bottom:6px;">' + esc(tr('Qaza Tracker Locked', 'قضائے عمری لاک ہے')) + '</h2>' +
          '<p class="dsm-muted" style="margin-bottom:14px;">' + esc(tr('Enter your 4-digit PIN to view your Qaza progress.', 'اپنا ۴ ہندسوں کا پن درج کریں۔')) + '</p>' +
          '<input type="password" inputmode="numeric" maxlength="6" id="dsm-pin-unlock" class="dsm-input" style="max-width:200px;margin:0 auto 12px;text-align:center;font-size:1.3rem;letter-spacing:0.3em;" placeholder="••••">' +
          '<div><button type="button" class="dsm-btn dsm-btn-primary" id="dsm-pin-go">' + esc(tr('Unlock Tracker', 'کھولیں')) + '</button></div>' +
          '</div></div>';
        root.innerHTML = lockHtml;
        var goBtn = root.querySelector('#dsm-pin-go');
        var pInp = root.querySelector('#dsm-pin-unlock');
        var tryUnlock = function () {
          if (pInp && pInp.value === activePin) {
            _qazaSessionUnlocked = true; haptic(15); draw();
          } else {
            toast(tr('Incorrect PIN', 'غلط پن'));
          }
        };
        if (goBtn) goBtn.addEventListener('click', tryUnlock);
        if (pInp) pInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') tryUnlock(); });
        return;
      }

      var remaining = PRAYERS_6.reduce(function (sum, k) { return sum + (qz[k] || 0); }, 0);
      var manualDone = totalManualCompleted();
      var baseTotal = Math.max(qz.totalInitial || 0, remaining);
      var planDone = Math.max(0, baseTotal - remaining);
      var totalCompleted = planDone + manualDone;
      var pct = baseTotal > 0 ? Math.min(100, Math.round((planDone / baseTotal) * 100)) : (manualDone > 0 ? 100 : 0);

      var paceDefs = [
        { n: 1, fid: 'qaza_pace_1', en: '1d/day', ur: '1 دن' },
        { n: 2, fid: 'qaza_pace_2', en: '2d/day', ur: '2 دن' },
        { n: 3, fid: 'qaza_pace_3', en: '3d/day', ur: '3 دن' },
        { n: 5, fid: 'qaza_pace_5', en: '5d/day', ur: '5 دن' }
      ];
      var visiblePaces = dsmVis('qaza_progress_pace') ? dsmOrder(paceDefs, 'fid') : [];
      var rawPace = Math.max(1, qz.paceDaysPerDay || 1);
      var pace = (visiblePaces.length && !visiblePaces.some(function (p) { return p.n === rawPace; }))
        ? visiblePaces[0].n
        : rawPace;
      var daysLeft = Math.ceil(remaining / (6 * pace));
      var finishDt = new Date(Date.now() + daysLeft * 86400000);
      var estFinishStr = remaining === 0
        ? tr('All Set / Complete', 'مکمل')
        : finishDt.toLocaleDateString(isUr() ? 'ur-PK' : 'en-US', { month: 'short', year: 'numeric' });

      var circ = 2 * Math.PI * 52;
      var dashOffset = circ * (1 - pct / 100);
      var isFreshEmpty = (remaining === 0 && (qz.totalInitial || 0) === 0);

      var calcTitle = dsmTitle('qaza_calculator', 'Qaza-e-Umri Calculator', 'قضائے عمری کیلکولیٹر');
      var pinTitle = dsmTitle('qaza_pin', '4-Digit Privacy PIN Lock', 'نجی پن لاک');

      var html = '<div class="dsm-wrap">';

      // Top Header Badges
      html += '<div class="dsm-row-between" style="margin-bottom:10px;">';
      html += '<span class="dsm-source-pill">' + esc(tr('Hanafi (incl. Witr)', 'حنفی (مع وتر)')) + '</span>';
      if (showQazaCalc || showQazaPin) {
        html += '<div class="dsm-row" style="flex-wrap:wrap;">';
        if (showQazaCalc) {
          html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-qaza-setup-btn">' + esc(calcTitle) + '</button>';
        }
        if (showQazaPin) {
          html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-qaza-pin-btn">' + (qz.pin ? esc(tr('PIN On 🔒', 'پن آن 🔒')) : esc(pinTitle)) + '</button>';
        }
        html += '</div>';
      }
      html += '</div>';

      function buildQazaCalcHtml() {
        var ch = '';
        if (isFreshEmpty) {
          ch += '<div class="dsm-card">';
          ch += '<div style="text-align:center;margin-bottom:14px;">';
          ch += '<span class="dsm-tile-icon" style="margin:0 auto 8px;">' + aeIcon('qaza', 'qaza') + '</span>';
          ch += '<h2 class="dsm-title" style="margin-bottom:4px;">' + esc(calcTitle) + '</h2>';
          ch += '<p class="dsm-muted" style="margin:0;">' + esc(tr('Estimate missed prayers with compassion and track them privately on your device.', 'چھوٹی ہوئی نمازوں کا نرمی سے حساب لگائیں اور صرف اپنے فون پر نجی طور پر درج کریں۔')) + '</p>';
          ch += '</div>';
          ch += '<div class="dsm-row" style="flex-wrap:wrap;margin-bottom:10px;">';
          ch += '<label style="flex:1;min-width:105px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Years Missed', 'چھوٹے سال')) + '</span><input type="number" min="0" max="80" id="dsm-qz-yrs" class="dsm-input" value="1"></label>';
          ch += '<label style="flex:1;min-width:105px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Months Missed', 'چھوٹے مہینے')) + '</span><input type="number" min="0" max="11" id="dsm-qz-mos" class="dsm-input" value="0"></label>';
          ch += '<label style="flex:1;min-width:140px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Female Exemption Days/Mo', 'خواتین کے عذر کے دن/ماہ')) + '</span><input type="number" min="0" max="10" id="dsm-qz-ex" class="dsm-input" value="' + (qz.femaleExemptionDays || 0) + '"></label>';
          ch += '</div>';
          ch += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-qz-apply" style="width:100%;min-height:52px;">' + esc(tr('Calculate & Start Tracking', 'حساب لگائیں اور شروع کریں')) + '</button>';
          ch += '</div>';
        } else if (showSetup) {
          ch += '<div class="dsm-card">';
          ch += '<strong style="display:block;margin-bottom:8px;">' + esc(calcTitle) + '</strong>';
          ch += '<div class="dsm-row" style="flex-wrap:wrap;margin-bottom:8px;">';
          ch += '<label style="flex:1;min-width:110px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Years Missed', 'چھوٹے سال')) + '</span><input type="number" min="0" max="80" id="dsm-qz-yrs" class="dsm-input" value="1"></label>';
          ch += '<label style="flex:1;min-width:110px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Months Missed', 'چھوٹے مہینے')) + '</span><input type="number" min="0" max="11" id="dsm-qz-mos" class="dsm-input" value="0"></label>';
          ch += '<label style="flex:1;min-width:140px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Female Exemption Days/Mo', 'خواتین کے عذر کے دن/ماہ')) + '</span><input type="number" min="0" max="10" id="dsm-qz-ex" class="dsm-input" value="' + (qz.femaleExemptionDays || 0) + '"></label>';
          ch += '</div>';
          ch += '<button type="button" class="dsm-btn dsm-btn-gold" id="dsm-qz-apply" style="width:100%;">' + esc(tr('Save Count', 'تعداد محفوظ کریں')) + '</button>';
          ch += '</div>';
        }
        return ch;
      }

      function buildQazaProgressHtml() {
        if (isFreshEmpty) return '';
        var ch = '<div class="dsm-card" style="text-align:center;">';
        ch += '<strong style="display:block;margin-bottom:8px;font-size:0.92rem;">' + esc(dsmTitle('qaza_progress_pace', 'Progress Ring & Daily Pace', 'تکمیل دائرہ اور روزانہ ہدف')) + '</strong>';
        ch += '<svg viewBox="0 0 130 130" style="width:136px;height:136px;display:block;margin:0 auto 8px;" aria-label="' + pct + '% ' + esc(tr('Complete', 'مکمل')) + '">' +
          '<circle cx="65" cy="65" r="52" fill="none" stroke="var(--dsm-surface-2)" stroke-width="10"/>' +
          '<circle cx="65" cy="65" r="52" fill="none" stroke="var(--dsm-emerald)" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dashOffset.toFixed(1) + '" transform="rotate(-90 65 65)"/>' +
          '<text x="65" y="62" text-anchor="middle" fill="var(--dsm-text)" font-size="22" font-weight="800">' + pct + '%</text>' +
          '<text x="65" y="80" text-anchor="middle" fill="var(--dsm-muted)" font-size="10" font-weight="600">' + esc(tr('Complete', 'مکمل')) + '</text>' +
          '</svg>';
        ch += '<div class="dsm-triple-grid" style="margin:8px 0;">';
        ch += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Remaining', 'باقی')) + '</div><div class="dsm-triple-val">' + remaining.toLocaleString() + '</div></div>';
        ch += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Completed', 'ادا شدہ')) + '</div><div class="dsm-triple-val" style="color:var(--dsm-emerald);">' + totalCompleted.toLocaleString() + '</div></div>';
        ch += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Est. Finish', 'متوقع تکمیل')) + '</div><div class="dsm-triple-val">' + esc(estFinishStr) + '</div></div>';
        ch += '</div>';
        if (visiblePaces.length) {
          ch += '<div class="dsm-row-between" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--dsm-border);">';
          ch += '<span class="dsm-muted" style="font-size:0.8rem;font-weight:700;">' + esc(tr('Daily Goal:', 'روزانہ ہدف:')) + '</span>';
          ch += '<div class="dsm-row" style="gap:5px;">';
          visiblePaces.forEach(function (p) {
            ch += '<button type="button" class="dsm-chip' + (pace === p.n ? ' is-active' : '') + '" data-qz-pace="' + p.n + '" style="min-height:34px;padding:3px 10px;font-size:0.76rem;">' + esc(dsmTitle(p.fid, p.en, p.ur)) + '</button>';
          });
          ch += '</div></div>';
        }
        ch += '</div>';
        return ch;
      }

      function buildQazaCoreTrackerHtml() {
        var ch = '';
        if (isFreshEmpty) {
          // Quick Manual Log (works cleanly even from 0!)
          ch += '<div class="dsm-card" style="padding:12px 14px;">';
          ch += '<div class="dsm-row-between" style="margin-bottom:8px;"><div><span style="font-size:0.88rem;font-weight:700;">' + esc(tr('Quick Log', 'فوری اندراج')) + '</span>';
          if (manualDone > 0) ch += '<div class="dsm-muted" style="font-size:0.76rem;">' + esc(tr('Completed: ', 'ادا شدہ: ')) + manualDone.toLocaleString() + '</div>';
          ch += '</div>';
          ch += '<button type="button" class="dsm-btn dsm-btn-primary dsm-btn-sm" id="dsm-qz-log-day">' + esc(tr('+ Log 1 Full Qaza Day', '+ ۱ مکمل قضا دن')) + '</button></div>';
          ch += '<div class="dsm-qz-mini-grid">';
          PRAYERS_6.forEach(function (pk) {
            var mcVal = (qz.manualCompleted && qz.manualCompleted[pk]) || 0;
            ch += '<button type="button" class="dsm-qz-mini-btn" data-qz-done="' + pk + '" aria-label="' + esc(tr('Log 1 prayed ', 'ادا درج کریں ') + prayerLabel(pk)) + '">' + esc(prayerLabel(pk)) + ' ✓ ' + mcVal + '</button>';
          });
          ch += '</div></div>';
        } else {
          // Primary 1-Tap CTA: + Log 1 Full Qaza Day (6 Prayers)
          ch += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-qz-log-day" style="width:100%;font-size:1rem;min-height:54px;">' +
            esc(tr('+ Log 1 Full Qaza Day (6 Prayers)', '+ ۱ مکمل قضا دن درج کریں (۶ نمازیں)')) + '</button>';

          // 2x3 Per-Prayer Cards with CLEAR Prayed ✓ & Undo Labels!
          var initPerPrayer = Math.round((qz.totalInitial || 0) / 6);
          ch += '<div class="dsm-qaza-grid">';
          PRAYERS_6.forEach(function (pk) {
            var remVal = qz[pk] || 0;
            var doneVal = Math.max(0, initPerPrayer - remVal) + ((qz.manualCompleted && qz.manualCompleted[pk]) || 0);
            ch += '<div class="dsm-qaza-card">';
            ch += '<strong style="font-size:0.95rem;">' + esc(prayerLabel(pk)) + '</strong>';
            ch += '<div class="dsm-qaza-num">' + remVal.toLocaleString() + '</div>';
            ch += '<div class="dsm-muted" style="font-size:0.72rem;">' + esc(tr('Remaining', 'باقی')) + ' · ' + esc(tr('Done: ', 'ادا: ')) + doneVal.toLocaleString() + '</div>';
            ch += '<div class="dsm-row" style="width:100%;gap:6px;">';
            ch += '<button type="button" class="dsm-btn dsm-btn-primary dsm-btn-sm" data-qz-done="' + pk + '" style="flex:1.25;padding:6px 8px;font-size:0.78rem;" aria-label="' + esc(tr('Mark 1 prayed ', 'ادا درج کریں ') + prayerLabel(pk)) + '">' + esc(tr('Prayed ✓', 'ادا ✓')) + '</button>';
            ch += '<button type="button" class="dsm-btn dsm-btn-sm" data-qz-undo="' + pk + '" style="flex:0.85;padding:6px 8px;font-size:0.78rem;" aria-label="' + esc(tr('Undo 1 ', 'واپس کریں ') + prayerLabel(pk)) + '">' + esc(tr('Undo', 'واپس')) + '</button>';
            ch += '</div></div>';
          });
          ch += '</div>';
        }
        return ch;
      }

      function buildQazaHistoryHtml() {
        var ch = '';
        if (qz.history && qz.history.length) {
          ch += '<div class="dsm-card" style="padding:12px 14px;">';
          ch += '<strong style="display:block;margin-bottom:6px;font-size:0.9rem;">' + esc(dsmTitle('qaza_history', 'Recent Qaza Log', 'حالیہ قضا اندراجات')) + '</strong>';
          qz.history.slice(0, 6).forEach(function (entry, i) {
            var dt = new Date(entry.ts);
            var tm = dt.toLocaleDateString(isUr() ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short' }) + ' · ' + formatMsInTz(entry.ts, getSalatCfg().city.tz, getSalatCfg().format24);
            ch += '<div class="dsm-row-between" style="padding:6px 0;' + (i > 0 ? 'border-top:1px solid var(--dsm-border);' : '') + 'font-size:0.82rem;">';
            ch += '<span>' + esc(tr(entry.en, entry.ur)) + '</span><span class="dsm-muted" style="font-size:0.74rem;">' + esc(tm) + '</span>';
            ch += '</div>';
          });
          ch += '</div>';
        }
        ch += '<div class="dsm-card" style="padding:12px;text-align:center;background:var(--dsm-surface-2);">';
        ch += '<span class="dsm-muted" style="font-size:0.82rem;">' + esc(tr('Avoid Makruh times (Sunrise, Zawal, Sunset)', 'مکروہ اوقات (طلوع، زوال، غروب) میں قضا نہ پڑھیں')) + '</span>';
        ch += '</div>';
        return ch;
      }

      function buildQazaPinHtml() {
        if (!showPinBox) return '';
        var ch = '<div class="dsm-card">';
        ch += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(pinTitle) + '</strong>';
        ch += '<button type="button" class="dsm-clear-btn" id="dsm-pin-close" aria-label="' + esc(tr('Close', 'بند کریں')) + '">✕</button></div>';
        ch += '<div class="dsm-row" style="flex-wrap:wrap;">';
        ch += '<input type="password" inputmode="numeric" maxlength="6" id="dsm-pin-new" class="dsm-input" style="flex:1 1 160px;min-width:0;" placeholder="' + esc(tr('4-digit PIN (blank to remove)', '۴ ہندسوں کا پن')) + '" value="' + esc(qz.pin) + '">';
        ch += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-pin-save">' + esc(tr('Save', 'محفوظ')) + '</button>';
        ch += '</div>';
        if (qz.pin) {
          ch += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-pin-locknow" style="margin-top:8px;">' + esc(tr('Lock Now', 'ابھی لاک کریں')) + '</button>';
        }
        ch += '</div>';
        return ch;
      }

      var qazaOrdered = dsmOrder([
        { fid: 'qaza_calculator', kind: 'calc', render: buildQazaCalcHtml },
        { fid: 'qaza_progress_pace', kind: 'progress', render: buildQazaProgressHtml },
        { fid: 'qaza_history', kind: 'history', render: buildQazaHistoryHtml },
        { fid: 'qaza_pin', kind: 'pin', render: buildQazaPinHtml }
      ], 'fid');

      var coreInserted = false;
      var histIdx = qazaOrdered.findIndex(function (s) { return s.kind === 'history'; });
      qazaOrdered.forEach(function (sec, idx) {
        if (!coreInserted && histIdx > 0 && idx === histIdx) {
          html += buildQazaCoreTrackerHtml();
          coreInserted = true;
        }
        html += sec.render();
      });
      if (!coreInserted) {
        html += buildQazaCoreTrackerHtml();
      }

      // --- 2nd Half of Qaza-e-Umri: Hanafi Qaza Fast (Roza) Tracker ---
      var showQazaFast = dsmVis('salat_qaza_fast');
      if (showQazaFast) {
        var fastTitle = dsmTitle('salat_qaza_fast', 'Qaza Fast (Roza) Tracker', 'قضا روزوں کا حساب');
        var fStats = syncFastCompleted();
        var fastRem = qf.remaining || 0;
        var fastKept = fStats.totalKept;
        var fastBase = fStats.base;
        var fastPct = fastBase > 0 ? Math.min(100, Math.round((fStats.planKept / fastBase) * 100)) : (fastKept > 0 ? 100 : 0);
        var isFastFreshEmpty = (fastRem === 0 && (qf.totalInitial || 0) === 0);
        var estCalcPreview = ((qf.missedYears || 0) * (qf.daysPerRamadan || 30)) + (qf.extraDays || 0) + ((qf.femaleExemptYears || 0) * (qf.femaleExemptDaysPerYr || 0));

        html += '<section class="dsm-qf-section" id="dsm-qaza-fast-section" aria-label="' + esc(fastTitle) + '">';
        html += '<div class="dsm-qf-head">';
        html += '<div class="dsm-qf-title-wrap">';
        html += '<span class="dsm-qf-ico" aria-hidden="true">' + ICONS.crescent + '</span>';
        html += '<div>';
        html += '<h2 class="dsm-title" style="margin:0;font-size:1.05rem;">' + esc(fastTitle) + '</h2>';
        html += '<div class="dsm-muted" style="font-size:0.75rem;">' + esc(tr('Private Hanafi Ramadan Qaza Fast Tracker', 'رمضان کے قضا روزوں کا نجی حنفی حساب')) + '</div>';
        html += '</div></div>';
        html += '<span class="dsm-source-pill">' + esc(tr('Hanafi Fiqh', 'حنفی فقہ')) + '</span>';
        html += '</div>';

        // Active Tracking Card (always visible once calculated or after quick logging)
        if (!isFastFreshEmpty || fastKept > 0) {
          html += '<div class="dsm-card">';
          html += '<div class="dsm-row-between" style="margin-bottom:4px;">';
          html += '<strong style="font-size:0.92rem;">' + esc(tr('Qaza Fast Progress', 'قضا روزوں کی پیش رفت')) + '</strong>';
          html += '<span class="dsm-muted" style="font-size:0.8rem;font-weight:700;">' + fastPct + '%</span>';
          html += '</div>';
          html += '<div class="dsm-qf-bar-track" role="progressbar" aria-valuenow="' + fastPct + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(tr('Qaza Fast completion', 'قضا روزوں کی تکمیل')) + '">';
          html += '<div class="dsm-qf-bar-fill" style="width:' + fastPct + '%;"></div>';
          html += '</div>';
          html += '<div class="dsm-triple-grid" style="margin:8px 0 12px;">';
          html += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Remaining', 'باقی')) + '</div><div class="dsm-triple-val">' + fastRem.toLocaleString() + '</div></div>';
          html += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Kept', 'ادا شدہ')) + '</div><div class="dsm-triple-val" style="color:var(--dsm-emerald);">' + fastKept.toLocaleString() + '</div></div>';
          html += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Progress', 'تکمیل')) + '</div><div class="dsm-triple-val">' + fastPct + '%</div></div>';
          html += '</div>';
          html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-qf-add-1" style="width:100%;min-height:52px;font-size:0.98rem;margin-bottom:8px;">' +
            esc(tr('+1 Qaza Fast Kept', '+ ۱ قضا روزہ ادا کیا')) + '</button>';
          html += '<div class="dsm-row" style="gap:8px;flex-wrap:wrap;">';
          html += '<button type="button" class="dsm-btn dsm-btn-gold dsm-btn-sm" id="dsm-qf-add-5" style="flex:1 1 88px;">' + esc(tr('+5 Fasts', '+ ۵ روزے')) + '</button>';
          html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-qf-undo" style="flex:1 1 88px;">' + esc(tr('Undo', 'واپس')) + '</button>';
          html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-qf-toggle-calc" style="flex:1 1 116px;">' + esc(showFastCalc ? tr('Hide Calculator', 'کیلکولیٹر بند') : tr('Recalculate', 'دوبارہ حساب')) + '</button>';
          html += '</div>';
          html += '</div>';
        }

        // Calculator Card (shown when fresh empty or when Recalculate is opened)
        if (isFastFreshEmpty || showFastCalc) {
          html += '<div class="dsm-card">';
          html += '<div class="dsm-row-between" style="margin-bottom:8px;">';
          html += '<strong style="font-size:0.94rem;">' + esc(tr('Hanafi Qaza Fast Calculator', 'حنفی قضا روزہ کیلکولیٹر')) + '</strong>';
          if (!isFastFreshEmpty) {
            html += '<button type="button" class="dsm-clear-btn" id="dsm-qf-calc-close" aria-label="' + esc(tr('Close', 'بند کریں')) + '">✕</button>';
          }
          html += '</div>';

          html += '<div class="dsm-row" style="flex-wrap:wrap;gap:8px;margin-bottom:8px;">';
          html += '<label style="flex:1 1 140px;min-width:130px;"><span class="dsm-muted" style="font-size:0.78rem;display:block;margin-bottom:3px;">' + esc(tr('Full Ramadans Missed (x30 days)', 'مکمل چھوٹے رمضان (۳۰ دن فی سال)')) + '</span><input type="number" min="0" max="80" id="dsm-qf-yrs" class="dsm-input" value="' + (qf.missedYears || 0) + '"></label>';
          html += '<label style="flex:1 1 140px;min-width:130px;"><span class="dsm-muted" style="font-size:0.78rem;display:block;margin-bottom:3px;">' + esc(tr('Additional Missed Fasts (Travel/Illness)', 'اضافی قضا روزے (سفر / بیماری)')) + '</span><input type="number" min="0" max="2000" id="dsm-qf-extra" class="dsm-input" value="' + (qf.extraDays || 0) + '"></label>';
          html += '</div>';

          html += '<div class="dsm-qf-callout" role="note">';
          html += '<strong style="display:block;margin-bottom:2px;">' + esc(tr('Female Hayd / Nifas Ramadan Days (ADDS to Qaza)', 'خواتین کے حیض / نفاس کے رمضان روزے (قضا میں جمع ہوں گے)')) + '</strong>';
          html += esc(tr(
            'Unlike Salah, Ramadan fasts missed due to Hayd/Nifas require Qaza in Hanafi Fiqh. Enter years and average days per Ramadan below to ADD them to your total.',
            'نماز کے برعکس حنفی فقہ میں حیض یا نفاس کی وجہ سے چھوٹے ہوئے رمضان کے روزوں کی قضا لازم ہے۔ نیچے سال اور اوسط دن درج کریں تاکہ وہ کل قضا روزوں میں جمع ہو جائیں۔'
          ));
          html += '</div>';

          html += '<div class="dsm-row" style="flex-wrap:wrap;gap:8px;margin-bottom:10px;">';
          html += '<label style="flex:1 1 130px;min-width:120px;"><span class="dsm-muted" style="font-size:0.78rem;display:block;margin-bottom:3px;">' + esc(tr('Hayd/Nifas Years', 'حیض/نفاس کے سال')) + '</span><input type="number" min="0" max="60" id="dsm-qf-fyrs" class="dsm-input" value="' + (qf.femaleExemptYears || 0) + '"></label>';
          html += '<label style="flex:1 1 130px;min-width:120px;"><span class="dsm-muted" style="font-size:0.78rem;display:block;margin-bottom:3px;">' + esc(tr('Days / Ramadan', 'دن فی رمضان')) + '</span><input type="number" min="0" max="30" id="dsm-qf-fdays" class="dsm-input" value="' + (qf.femaleExemptDaysPerYr || 0) + '"></label>';
          html += '</div>';

          html += '<div class="dsm-muted" id="dsm-qf-preview" style="font-size:0.8rem;margin-bottom:10px;">' +
            esc(tr('Cautious Hanafi estimate (30 days/Ramadan): ', 'احتیاطی حنفی تخمینہ (۳۰ دن فی رمضان): ')) +
            '<strong>' + estCalcPreview.toLocaleString() + ' ' + esc(tr('fasts', 'روزے')) + '</strong></div>';

          html += '<button type="button" class="dsm-btn ' + (isFastFreshEmpty ? 'dsm-btn-primary' : 'dsm-btn-gold') + '" id="dsm-qf-apply" style="width:100%;min-height:48px;">' +
            esc(isFastFreshEmpty ? tr('Calculate & Start Tracking Fasts', 'حساب لگائیں اور روزے درج کریں') : tr('Save Updated Fast Count', 'نئی تعداد محفوظ کریں')) + '</button>';

          if (isFastFreshEmpty && fastKept === 0) {
            html += '<div class="dsm-row" style="gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--dsm-border);flex-wrap:wrap;">';
            html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-qf-add-1" style="flex:1 1 160px;">' + esc(tr('+1 Qaza Fast Kept', '+ ۱ قضا روزہ ادا کیا')) + '</button>';
            html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-qf-add-5" style="flex:0 1 92px;">' + esc(tr('+5', '+ ۵')) + '</button>';
            html += '</div>';
          }
          html += '</div>';
        }

        // Recent Qaza Fast Log
        if (qf.history && qf.history.length) {
          html += '<div class="dsm-card" style="padding:12px 14px;">';
          html += '<strong style="display:block;margin-bottom:6px;font-size:0.9rem;">' + esc(tr('Recent Qaza Fast Log', 'حالیہ قضا روزوں کا اندراج')) + '</strong>';
          qf.history.slice(0, 6).forEach(function (entry, i) {
            var dt = new Date(entry.ts);
            var tm = dt.toLocaleDateString(isUr() ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short' }) + ' · ' + formatMsInTz(entry.ts, getSalatCfg().city.tz, getSalatCfg().format24);
            html += '<div class="dsm-row-between" style="padding:6px 0;' + (i > 0 ? 'border-top:1px solid var(--dsm-border);' : '') + 'font-size:0.82rem;">';
            html += '<span>' + esc(tr(entry.en, entry.ur)) + '</span><span class="dsm-muted" style="font-size:0.74rem;">' + esc(tm) + '</span>';
            html += '</div>';
          });
          html += '</div>';
        }

        // Concise Hanafi Guidance Footer
        html += '<div class="dsm-card" style="padding:12px 14px;background:var(--dsm-surface-2);">';
        html += '<strong style="display:block;font-size:0.84rem;margin-bottom:4px;">' + esc(tr('Hanafi Qaza Fast Guidance', 'قضا روزوں کے اہم حنفی مسائل')) + '</strong>';
        html += '<ul class="dsm-qf-guidance">';
        html += '<li>' + esc(tr('Niyyah for a Qaza fast must be made before Subh Sadiq (Fajr begins).', 'قضا روزے کی نیت صبحِ صادق (فجر شروع ہونے) سے پہلے کرنا ضروری ہے۔')) + '</li>';
        html += '<li>' + esc(tr('Fasting is forbidden on 5 days of the year: Eid-ul-Fitr, Eid-ul-Adha, and 11-13 Dhul-Hijjah.', 'سال کے ۵ دنوں میں روزہ رکھنا منع ہے: عید الفطر، عید الاضحی اور ایامِ تشریق (۱۱ تا ۱۳ ذو الحجہ)۔')) + '</li>';
        html += '<li>' + esc(tr('Fidyah applies ONLY to a Shaykh-e-Fani (chronically unable with no expectation of recovery); anyone able to fast must keep Qaza.', 'فدیہ صرف شیخِ فانی (ایسا بزرگ یا دائمی مریض جسے صحت یابی کی امید نہ ہو) کے لیے ہے؛ استطاعت ہونے پر قضا روزے رکھنا ہی واجب ہے۔')) + '</li>';
        html += '</ul>';
        html += '</div>';
        html += '</section>';
      }

      html += '</div>';
      root.innerHTML = html;

      var setupBtn = root.querySelector('#dsm-qaza-setup-btn');
      if (setupBtn) setupBtn.addEventListener('click', function () {
        showSetup = !showSetup;
        draw();
        if (showSetup) {
          var yrsEl = root.querySelector('#dsm-qz-yrs');
          if (yrsEl) yrsEl.focus();
        }
      });
      var pinBtn = root.querySelector('#dsm-qaza-pin-btn');
      if (pinBtn) pinBtn.addEventListener('click', function () {
        showPinBox = !showPinBox;
        draw();
        if (showPinBox) {
          var pinEl = root.querySelector('#dsm-pin-new');
          if (pinEl) pinEl.focus();
        }
      });
      var pinClose = root.querySelector('#dsm-pin-close');
      if (pinClose) pinClose.addEventListener('click', function () { showPinBox = false; draw(); });
      var pinSave = root.querySelector('#dsm-pin-save');
      if (pinSave) pinSave.addEventListener('click', function () {
        var pnEl = root.querySelector('#dsm-pin-new');
        var v = (pnEl && pnEl.value || '').trim();
        qz.pin = v;
        _qazaSessionUnlocked = true;
        saveState();
        showPinBox = false;
        toast(v ? tr('PIN saved', 'پن محفوظ ہو گیا') : tr('PIN lock removed', 'پن لاک ہٹا دیا گیا'));
        draw();
      });
      var pinLockNow = root.querySelector('#dsm-pin-locknow');
      if (pinLockNow) pinLockNow.addEventListener('click', function () { showPinBox = false; _qazaSessionUnlocked = false; draw(); });

      root.querySelectorAll('[data-qz-pace]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(8);
          qz.paceDaysPerDay = parseInt(b.getAttribute('data-qz-pace'), 10) || 1;
          saveState(); draw();
        });
      });

      var applyBtn = root.querySelector('#dsm-qz-apply');
      if (applyBtn) applyBtn.addEventListener('click', function () {
        var yrsEl = root.querySelector('#dsm-qz-yrs');
        var mosEl = root.querySelector('#dsm-qz-mos');
        var exEl = root.querySelector('#dsm-qz-ex');
        var yrs = Math.max(0, parseInt((yrsEl && yrsEl.value) || '0', 10) || 0);
        var mos = Math.max(0, parseInt((mosEl && mosEl.value) || '0', 10) || 0);
        var ex = Math.min(10, Math.max(0, parseInt((exEl && exEl.value) || '0', 10) || 0));
        var totalMonths = yrs * 12 + mos;
        var rawDays = Math.round(yrs * 365.25 + mos * 30.4375);
        var exemptDays = Math.round(totalMonths * ex);
        var netDays = Math.max(0, rawDays - exemptDays);
        PRAYERS_6.forEach(function (pk) { qz[pk] = netDays; });
        qz.totalInitial = netDays * 6;
        qz.loggedDays = 0;
        qz.manualCompleted = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 };
        qz.history = [];
        qz.femaleExemptionDays = ex;
        saveState();
        showSetup = false;
        haptic(16);
        toast(tr('Calculated: ', 'حساب مکمل: ') + netDays + ' ' + tr('days', 'دن'));
        draw();
      });

      var logDayBtn = root.querySelector('#dsm-qz-log-day');
      if (logDayBtn) logDayBtn.addEventListener('click', function () {
        var decremented = false;
        PRAYERS_6.forEach(function (pk) {
          if (qz[pk] > 0) { qz[pk]--; decremented = true; }
          else { qz.manualCompleted[pk] = (qz.manualCompleted[pk] || 0) + 1; }
        });
        qz.loggedDays = (qz.loggedDays || 0) + 1;
        recordQazaHistory('1 Full Qaza Day (6 Prayers)', '۱ مکمل قضا دن (۶ نمازیں)', 6);
        saveState();
        haptic(18);
        toast(decremented
          ? tr('1 full Qaza day logged.', '۱ مکمل قضا دن درج ہو گیا۔')
          : tr('1 Qaza day recorded.', '۱ قضا دن درج ہو گیا۔'));
        draw();
      });

      root.querySelectorAll('[data-qz-done]').forEach(function (b) {
        b.addEventListener('click', function () {
          var pk = b.getAttribute('data-qz-done');
          if (qz[pk] > 0) {
            qz[pk]--;
          } else {
            qz.manualCompleted[pk] = (qz.manualCompleted[pk] || 0) + 1;
          }
          recordQazaHistory('Prayed 1 Qaza ' + PRAYER_LABELS[pk].en, '۱ قضا ' + PRAYER_LABELS[pk].ur + ' ادا کی', 1);
          saveState();
          haptic(12);
          toast(prayerLabel(pk) + ' ' + tr('logged ✓', 'درج ہو گئی ✓'));
          draw();
        });
      });
      root.querySelectorAll('[data-qz-undo]').forEach(function (b) {
        b.addEventListener('click', function () {
          var pk = b.getAttribute('data-qz-undo');
          var sumRem = PRAYERS_6.reduce(function (s, k) { return s + (qz[k] || 0); }, 0);
          var maxPerPrayer = qz.totalInitial > 0 ? Math.ceil(qz.totalInitial / 6) : 0;
          var undone = false;
          if (qz.manualCompleted && qz.manualCompleted[pk] > 0) {
            qz.manualCompleted[pk]--;
            undone = true;
          } else if (qz.totalInitial > 0 && sumRem < qz.totalInitial && (qz[pk] || 0) < maxPerPrayer) {
            qz[pk] = (qz[pk] || 0) + 1;
            undone = true;
          }
          if (!undone) {
            toast(tr('Nothing to undo for ' + prayerLabel(pk), prayerLabel(pk) + ' کے لیے واپس کرنے کا اندراج نہیں'));
            return;
          }
          if (Array.isArray(qz.history) && qz.history.length) {
            var lblEn = 'Prayed 1 Qaza ' + PRAYER_LABELS[pk].en;
            var hIdx = qz.history.findIndex(function (e) { return e && e.en === lblEn; });
            if (hIdx !== -1) qz.history.splice(hIdx, 1);
          }
          saveState();
          haptic(10);
          draw();
        });
      });

      // --- Qaza Fast (Roza) Tracker Event Bindings ---
      function logQazaFasts(count) {
        var n = Math.max(1, parseInt(count, 10) || 1);
        var fromPlan = Math.min(qf.remaining || 0, n);
        var fromManual = n - fromPlan;
        qf.remaining = Math.max(0, (qf.remaining || 0) - fromPlan);
        qf.manualCompleted = (qf.manualCompleted || 0) + fromManual;
        syncFastCompleted();
        var lblEn = n === 1 ? 'Kept 1 Qaza Fast' : ('Kept ' + n + ' Qaza Fasts');
        var lblUr = n === 1 ? '۱ قضا روزہ ادا کیا' : (n + ' قضا روزے ادا کیے');
        recordFastHistory(lblEn, lblUr, n, fromPlan, fromManual);
        saveState();
        haptic(n >= 5 ? 18 : 12);
        toast(n === 1 ? tr('+1 Qaza fast logged ✓', '+ ۱ قضا روزہ درج ہو گیا ✓') : tr('+' + n + ' Qaza fasts logged ✓', '+ ' + n + ' قضا روزے درج ہو گئے ✓'));
        draw();
      }

      var qfAdd1 = root.querySelector('#dsm-qf-add-1');
      if (qfAdd1) qfAdd1.addEventListener('click', function () { logQazaFasts(1); });
      var qfAdd5 = root.querySelector('#dsm-qf-add-5');
      if (qfAdd5) qfAdd5.addEventListener('click', function () { logQazaFasts(5); });

      var qfUndo = root.querySelector('#dsm-qf-undo');
      if (qfUndo) qfUndo.addEventListener('click', function () {
        var undone = false;
        if (Array.isArray(qf.history) && qf.history.length) {
          var last = qf.history.shift();
          if (last) {
            var fp = Math.max(0, parseInt(last.fromPlan, 10) || 0);
            var fm = Math.max(0, parseInt(last.fromManual, 10) || 0);
            if (fp > 0) qf.remaining = Math.min(qf.totalInitial || (qf.remaining + fp), (qf.remaining || 0) + fp);
            if (fm > 0) qf.manualCompleted = Math.max(0, (qf.manualCompleted || 0) - fm);
            if (fp === 0 && fm === 0) {
              var c = Math.max(1, parseInt(last.count, 10) || 1);
              if ((qf.manualCompleted || 0) >= c) qf.manualCompleted -= c;
              else if (qf.totalInitial > 0) qf.remaining = Math.min(qf.totalInitial, (qf.remaining || 0) + c);
            }
            undone = true;
          }
        } else if ((qf.manualCompleted || 0) > 0) {
          qf.manualCompleted--;
          undone = true;
        } else if ((qf.totalInitial || 0) > 0 && (qf.remaining || 0) < qf.totalInitial) {
          qf.remaining++;
          undone = true;
        }
        if (!undone) {
          toast(tr('Nothing to undo for Qaza fasts', 'قضا روزوں میں واپس کرنے کا اندراج نہیں'));
          return;
        }
        syncFastCompleted();
        saveState();
        haptic(10);
        toast(tr('Last Qaza fast entry undone', 'آخری قضا روزے کا اندراج واپس کر دیا گیا'));
        draw();
      });

      var qfToggleCalc = root.querySelector('#dsm-qf-toggle-calc');
      if (qfToggleCalc) qfToggleCalc.addEventListener('click', function () {
        showFastCalc = !showFastCalc;
        draw();
        if (showFastCalc) {
          var yEl = root.querySelector('#dsm-qf-yrs');
          if (yEl) yEl.focus();
        }
      });
      var qfCalcClose = root.querySelector('#dsm-qf-calc-close');
      if (qfCalcClose) qfCalcClose.addEventListener('click', function () {
        showFastCalc = false;
        draw();
      });

      function updateFastCalcPreview() {
        var prevEl = root.querySelector('#dsm-qf-preview');
        if (!prevEl) return;
        var yVal = Math.max(0, parseInt((root.querySelector('#dsm-qf-yrs') || {}).value || '0', 10) || 0);
        var eVal = Math.max(0, parseInt((root.querySelector('#dsm-qf-extra') || {}).value || '0', 10) || 0);
        var fyVal = Math.max(0, parseInt((root.querySelector('#dsm-qf-fyrs') || {}).value || '0', 10) || 0);
        var fdVal = Math.min(30, Math.max(0, parseInt((root.querySelector('#dsm-qf-fdays') || {}).value || '0', 10) || 0));
        var sum = (yVal * 30) + eVal + (fyVal * fdVal);
        prevEl.innerHTML = esc(tr('Cautious Hanafi estimate (30 days/Ramadan): ', 'احتیاطی حنفی تخمینہ (۳۰ دن فی رمضان): ')) +
          '<strong>' + sum.toLocaleString() + ' ' + esc(tr('fasts', 'روزے')) + '</strong>';
      }
      ['#dsm-qf-yrs', '#dsm-qf-extra', '#dsm-qf-fyrs', '#dsm-qf-fdays'].forEach(function (sel) {
        var el = root.querySelector(sel);
        if (el) el.addEventListener('input', updateFastCalcPreview);
      });

      var qfApply = root.querySelector('#dsm-qf-apply');
      if (qfApply) qfApply.addEventListener('click', function () {
        var yVal = Math.min(80, Math.max(0, parseInt((root.querySelector('#dsm-qf-yrs') || {}).value || '0', 10) || 0));
        var eVal = Math.min(2000, Math.max(0, parseInt((root.querySelector('#dsm-qf-extra') || {}).value || '0', 10) || 0));
        var fyVal = Math.min(60, Math.max(0, parseInt((root.querySelector('#dsm-qf-fyrs') || {}).value || '0', 10) || 0));
        var fdVal = Math.min(30, Math.max(0, parseInt((root.querySelector('#dsm-qf-fdays') || {}).value || '0', 10) || 0));
        var totalFasts = (yVal * 30) + eVal + (fyVal * fdVal);
        qf.missedYears = yVal;
        qf.daysPerRamadan = 30;
        qf.extraDays = eVal;
        qf.femaleExemptYears = fyVal;
        qf.femaleExemptDaysPerYr = fdVal;
        qf.totalInitial = totalFasts;
        qf.remaining = totalFasts;
        qf.completed = 0;
        qf.manualCompleted = 0;
        qf.history = [];
        saveState();
        showFastCalc = (totalFasts === 0);
        haptic(16);
        toast(totalFasts > 0
          ? (tr('Calculated: ', 'حساب مکمل: ') + totalFasts.toLocaleString() + ' ' + tr('Qaza fasts', 'قضا روزے'))
          : tr('Qaza fast count reset to 0', 'قضا روزوں کا حساب صفر کر دیا گیا'));
        draw();
      });
    }

    draw();
    return function () { runCleanups(); };
  }

  // =========================================================================
  // 7. PRODUCT 6: ILLUSTRATED MASAAIL & EXPANDED HANAFI FIQH ('masaail', 'masaail-cat')
  // =========================================================================

  var MASAAIL_CATEGORIES = [
    { id: 'aqaaid', en: 'Aqaaid', ur: 'عقائد و ایمان', subEn: 'Beliefs & Foundations', subUr: 'توحید، رسالت و ایمان', icon: 'book', aeKey: 'aqaaid', art: 'art/taleem/world_iman.webp' },
    { id: 'taharat', en: 'Taharat', ur: 'طہارت و پاکی', subEn: 'Wudu, Ghusl & Purity', subUr: 'وضو، غسل اور تیمم', icon: 'drop', aeKey: 'taharat', hasVisual: true, art: 'art/taleem/world_wudu.webp' },
    { id: 'salat', en: 'Salat', ur: 'مسائلِ نماز', subEn: 'How to Pray & 51 Sunnahs', subUr: 'طریقۂ نماز اور ۵۱ سنتیں', icon: 'mosque', aeKey: 'salat', hasVisual: true, art: 'art/taleem/world_prayers5.webp' },
    { id: 'tijarat', en: 'Tijarat & Mulazimat', ur: 'تجارت و ملازمت', subEn: 'Halal Trade & Work', subUr: 'حلال روزی و معاملات', icon: 'scale', aeKey: 'tijarat', art: 'art/taleem/world_zakah.webp' },
    { id: 'fasting', en: 'Fasting', ur: 'روزہ و اعتکاف', subEn: "Ramadan & I'tikaf", subUr: 'رمضان، قضا اور اعتکاف', icon: 'crescent', aeKey: 'fasting', art: 'art/taleem/world_ramadan.webp' },
    { id: 'misc', en: 'Other Masaail', ur: 'دیگر مسائل', subEn: 'Zakat, Hajj & Nikah', subUr: 'زکوٰۃ، حج اور نکاح', icon: 'layers', aeKey: 'misc', art: 'art/taleem/world_duas.webp' }
  ];

  // 8-Step Illustrated "How to Pray Salah" using ALL 8 Editorial WebP Plates in art/taleem/
  var SALAH_8_STEPS = [
    {
      num: 1,
      img: 'art/taleem/salah_01_takbir.webp',
      hukm: 'Fard',
      titleEn: '1. Takbir-e-Tahrimah (Opening Takbir)',
      titleUr: '۱۔ تکبیرِ تحریمہ',
      descEn: 'Stand facing Qiblah with feet ~4 fingers apart. Raise hands to earlobes (men) or shoulders (women), palms facing Qiblah, and say Allahu Akbar without bowing the head.',
      descUr: 'قبلہ رخ سیدھے کھڑے ہوں، دونوں پاؤں میں تقریباً چار انگل کا فاصلہ ہو۔ مرد کانوں کی لو تک اور عورتیں کندھوں تک ہاتھ اٹھا کر اللہ اکبر کہیں۔',
      ar: 'اَللّٰهُ أَكْبَرُ'
    },
    {
      num: 2,
      img: 'art/taleem/salah_02_qiyam.webp',
      hukm: 'Fard',
      titleEn: '2. Qiyam (Standing & Recitation)',
      titleUr: '۲۔ قیام اور قراءت',
      descEn: 'Fold right hand over left below the navel (men) or on the chest (women), gaze at the place of Sajdah, recite Sana, Ta\'awwuz, Tasmiyah, Surah Al-Fatihah, and another Surah.',
      descUr: 'مرد ناف کے نیچے اور عورتیں سینے پر ہاتھ باندھ کر سجدے کی جگہ نگاہ رکھیں؛ ثناء، تعوذ، تسمیہ، سورۃ الفاتحہ اور کوئی سورت تلاوت کریں۔',
      ar: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ'
    },
    {
      num: 3,
      img: 'art/taleem/salah_03_ruku.webp',
      hukm: 'Fard',
      titleEn: '3. Ruku (Bowing)',
      titleUr: '۳۔ رکوع',
      descEn: 'Say Allahu Akbar and bow down, grasping knees firmly with fingers spread (men) and back level with head. Gaze at the tops of your feet and recite the Ruku tasbih 3 times.',
      descUr: 'اللہ اکبر کہتے ہوئے رکوع میں جھکیں، گھٹنوں کو مضبوطی سے پکڑیں، پیٹھ اور سر سیدھے رکھیں، پاؤں کی پشت پر نظر رکھیں اور کم از کم تین بار تسبیح پڑھیں۔',
      ar: 'سُبْحَانَ رَبِّيَ الْعَظِيْمِ'
    },
    {
      num: 4,
      img: 'art/taleem/salah_04_qawmah.webp',
      hukm: 'Wajib',
      titleEn: '4. Qawmah (Rising Upright)',
      titleUr: '۴۔ قومہ (رکوع سے سیدھا کھڑا ہونا)',
      descEn: 'Rise completely upright saying Sami\'Allahu liman hamidah (Imam/individual) and then Rabbana lakal hamd calmly before moving into Sajdah.',
      descUr: 'سمع اللہ لمن حمدہ کہتے ہوئے بالکل سیدھے کھڑے ہو جائیں اور اطمینان سے ربنا لک الحمد کہیں۔',
      ar: 'سَمِعَ اللّٰهُ لِمَنْ حَمِدَهُ'
    },
    {
      num: 5,
      img: 'art/taleem/salah_05_sujood.webp',
      hukm: 'Fard',
      titleEn: '5. Sujood (Prostration)',
      titleUr: '۵۔ سجدہ',
      descEn: 'Descend saying Allahu Akbar: knees first, then palms, then nose and forehead between the hands. Keep toes pointed to Qiblah, elbows raised off the floor (men), and recite 3 times.',
      descUr: 'اللہ اکبر کہتے ہوئے پہلے گھٹنے، پھر ہاتھ، پھر ناک اور پیشانی زمین پر رکھیں، پاؤں کی انگلیاں قبلہ رو رکھیں اور کم از کم تین بار تسبیح پڑھیں۔',
      ar: 'سُبْحَانَ رَبِّيَ الْأَعْلٰى'
    },
    {
      num: 6,
      img: 'art/taleem/salah_06_jalsah.webp',
      hukm: 'Wajib',
      titleEn: '6. Jalsah (Sitting Between Two Sujood)',
      titleUr: '۶۔ جلسہ (دونوں سجدوں کے درمیان بیٹھنا)',
      descEn: 'Sit calmly upright between the two prostrations with hands resting on thighs, recite the Jalsah supplication softly, then perform the second Sajdah.',
      descUr: 'پہلے سجدے سے اٹھ کر دونوں سجدوں کے درمیان اطمینان سے بیٹھیں، ہاتھ رانوں پر رکھیں، مغفرت کی دعا پڑھیں اور پھر دوسرا سجدہ کریں۔',
      ar: 'رَبِّ اغْفِرْ لِيْ وَارْحَمْنِيْ وَاهْدِنِيْ وَارْزُقْنِيْ'
    },
    {
      num: 7,
      img: 'art/taleem/salah_07_qadah.webp',
      hukm: 'Fard',
      titleEn: "7. Qa'dah (Tashahhud, Durood & Dua)",
      titleUr: '۷۔ قعدہ (تشہد، درود اور دعا)',
      descEn: 'Sit on the spread left foot with right foot upright (men) or both feet to the right (women). Recite At-Tahiyyat raising the right index finger at La ilaha; in final Qa\'dah recite Durood Ibrahimi & Masnoon Dua.',
      descUr: 'بایاں پاؤں بچھا کر اس پر بیٹھیں اور دایاں کھڑا رکھیں (عورتیں دونوں پاؤں دائیں نکالیں)۔ تشہد میں لا الہ پر شہادت کی انگلی اٹھائیں اور قعدہ اخیرہ میں درود ابراہیمی و دعا پڑھیں۔',
      ar: 'اَلتَّحِيَّاتُ لِلّٰهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، اَلسَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ، اَلسَّلَامُ عَلَيْنَا وَعَلٰى عِبَادِ اللّٰهِ الصَّالِحِيْنَ؛ أَشْهَدُ أَنْ لَّاۤ إِلٰهَ إِلَّا اللّٰهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُوْلُهُ'
    },
    {
      num: 8,
      img: 'art/taleem/salah_08_salaam.webp',
      hukm: 'Wajib',
      titleEn: '8. Salaam (Concluding Prayer)',
      titleUr: '۸۔ سلام پھیرنا',
      descEn: 'Turn your face first over the right shoulder saying Assalamu Alaikum wa Rahmatullah, then over the left shoulder slightly softer, intending peace upon angels and believers.',
      descUr: 'پہلے دائیں کندھے اور پھر بائیں کندھے کی طرف چہرہ پھیر کر السلام علیکم ورحمۃ اللہ کہیں، اور فرشتوں و نمازیوں پر سلامتی کی نیت کریں۔',
      ar: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ'
    }
  ];

  // Fallback Taharat Visual Steps if TALEEM_GUIDES hasn't loaded yet
  var FALLBACK_TAHARAT_WUDU = [
    { num: 1, ruling: 'Sunnah', titleEn: 'Intention (Niyyah) & Bismillah', titleUr: 'نیت اور بسم اللہ پڑھنا', descEn: 'Make sincere intention for Wudu and begin with Bismillah.', descUr: 'وضو کی نیت کر کے بسم اللہ پڑھیں۔', ar: 'بِسْمِ اللّٰهِ الْعَظِيْمِ وَالْحَمْدُ لِلّٰهِ عَلٰى دِيْنِ الْإِسْلَامِ' },
    { num: 5, ruling: 'Fard', titleEn: 'Wash Entire Face (3x) - Fard #1', titleUr: 'پورا چہرہ دھونا (فرض ۱)', descEn: 'Wash from hairline to below chin and earlobe to earlobe.', descUr: 'پیشانی کے بالوں سے ٹھوڑی تک اور ایک کان سے دوسرے کان تک پورا چہرہ دھوئیں۔' },
    { num: 6, ruling: 'Fard', titleEn: 'Wash Both Arms Including Elbows - Fard #2', titleUr: 'دونوں بازو کہنیوں سمیت دھونا (فرض ۲)', descEn: 'Wash right arm then left arm thoroughly including elbows.', descUr: 'پہلے دایاں اور پھر بایاں ہاتھ کہنیوں سمیت دھوئیں۔' },
    { num: 7, ruling: 'Fard', titleEn: 'Masah of Head & Ears - Fard #3', titleUr: 'سر کا مسح (فرض ۳)', descEn: 'Wiping 1/4 of head is Fard; entire head and ears once is Sunnah.', descUr: 'چوتھائی سر کا مسح فرض اور پورے سر و کانوں کا مسح سنت ہے۔' },
    { num: 8, ruling: 'Fard', titleEn: 'Wash Both Feet Including Ankles - Fard #4', titleUr: 'دونوں پاؤں ٹخنوں سمیت دھونا (فرض ۴)', descEn: 'Wash right then left foot including ankles and between toes.', descUr: 'پہلے دایاں پھر بایاں پاؤں ٹخنوں سمیت دھوئیں اور خلال کریں۔' }
  ];

  var _masaailCache = null;

  function mapChapterToMasaailCat(ch) {
    var b = ch.branchId || '';
    var t = (ch.titleEn || '').toLowerCase();
    if (b === 'aqaaid') return 'aqaaid';
    if (b === 'core') {
      if (/wudu|ablution|purity/.test(t)) return 'taharat';
      if (/salah|prayer|qiblah|adhan|iqamah|congregation|ruku|sajdah|wazifah/.test(t)) return 'salat';
      return 'aqaaid';
    }
    if (/fasting|roza|ramadan|moon sighting|i'tikaf|kaffarah|missed fasts|niyyah.*fast/.test(t)) return 'fasting';
    if (/zakah|nisab|sadaqah|vow|nadhr|hajj|nikah/.test(t)) return 'misc';
    if (/wudu|ghusl|masah|impurity|najasat|istinja|water|wells|tayammum|first condition|purity of clothes|purity of the place/.test(t)) return 'taharat';
    return 'salat';
  }

  // Fixed detectHukm(): never misclassifies "not obligatory" or Aqaaid entries as FARD!
  function detectHukm(cat, chTitle, qEn, aEn) {
    if (cat === 'aqaaid') return 'Aqidah';
    var raw = ((chTitle || '') + ' ' + (qEn || '') + ' ' + (aEn || '')).toLowerCase();
    // Remove negated obligations before keyword detection
    var s = raw
      .replace(/\bnot\s+(be\s+)?(fard|obligatory|wajib|necessary|compulsory|required|a\s+condition|a\s+pillar)\b/g, ' ')
      .replace(/\bneither\s+fard\s+nor\s+wajib\b/g, ' ')
      .replace(/\bno\s+obligation\b/g, ' ')
      .replace(/\bwithout\s+being\s+(fard|obligatory|wajib)\b/g, ' ');
    var chLow = (chTitle || '').toLowerCase();
    if (/\bfard\b|\bfara['’]?id\b|\barkan\b|\bconditions?\s+of\b/.test(chLow)) return 'Fard';
    if (/\bwajib\b|\bwajibat\b|\bsajdah\s+sahw\b|\bwitr\b|\bkaffarah\b|\bsadaqah\s+al-fitr\b/.test(chLow)) return 'Wajib';
    if (/\bsunnah\b|\bmustahabb\b|\bnafl\b|\btarawih\b/.test(chLow)) return 'Sunnah';
    if (/\b(is|are)\s+(fard|obligatory)\b|\bfara['’]?id\b/.test(s)) return 'Fard';
    if (/\b(is|are)\s+(wajib|necessary)\b|\bwajibat\b|\bsajdah\s+sahw\b/.test(s)) return 'Wajib';
    if (/\b(is|are)\s+(sunnah|mustahabb|recommended|desirable)\b|\bsunnah\b/.test(s)) return 'Sunnah';
    return 'Ruling';
  }

  function buildAllMasaail() {
    if (_masaailCache) return _masaailCache;
    var out = [];

    // 1. All 684 Taleem-ul-Islam Q&As (preserving Part, Chapter ID & Book Page for Footnotes!)
    var tc = global.TALEEM_CURRICULUM;
    if (tc && Array.isArray(tc.chapters)) {
      tc.chapters.forEach(function (ch) {
        var cat = mapChapterToMasaailCat(ch);
        var items = Array.isArray(ch.items) ? ch.items : [];
        items.forEach(function (it) {
          if (!it || it.type !== 'qa') return;
          var arList = Array.isArray(it.arBlocks) ? it.arBlocks.map(function (b) { return typeof b === 'string' ? b : (b.ar || ''); }).filter(Boolean) : [];
          var ptsEn = Array.isArray(it.pointsEn) ? it.pointsEn : [];
          var ptsUr = Array.isArray(it.pointsUr) ? it.pointsUr : [];
          var fullAEn = cleanDash(it.aEn || '') + (ptsEn.length ? ('\n' + ptsEn.map(function (p, i) { return (i + 1) + '. ' + cleanDash(p); }).join('\n')) : '');
          var fullAUr = cleanDash(it.aUr || '') + (ptsUr.length ? ('\n' + ptsUr.map(function (p, i) { return (i + 1) + '. ' + cleanDash(p); }).join('\n')) : '');
          var partNum = it.part || ch.part || 1;
          var pageNum = it.bookPage || ch.pageStart || 0;
          out.push({
            id: it.id || ('qa_' + out.length),
            cat: cat,
            hukm: detectHukm(cat, ch.titleEn, it.qEn, it.aEn),
            part: partNum,
            chapterId: ch.id || '',
            bookPage: pageNum,
            chapterEn: cleanDash(ch.titleEn || ''),
            chapterUr: cleanDash(ch.titleUr || ''),
            qEn: cleanDash(it.qEn || ''),
            qUr: cleanDash(it.qUr || ''),
            aEn: fullAEn.trim(),
            aUr: fullAUr.trim(),
            arBlocks: arList,
            source: 'Taleem-ul-Islam · Part ' + partNum + (pageNum ? (' (p. ' + pageNum + ')') : ''),
            sourceUr: 'تعلیم الاسلام · حصہ ' + partNum + (pageNum ? (' (صفحہ ' + pageNum + ')') : '')
          });
        });
      });
    }

    // 2. Merge AE_EXTRA_MASAAIL (30 Tijarat, 7 Fasting, 33 Misc incl. Hajj & Nikah)
    // NOTE: 51 Sunnahs are kept cleanly in Salat Visual Steps (no synthetic "Salah Sunnah #1" fake Q&As!)
    var ext = global.AE_EXTRA_MASAAIL || {};
    ['tijarat', 'fasting', 'misc'].forEach(function (k) {
      var arr = Array.isArray(ext[k]) ? ext[k] : [];
      arr.forEach(function (it) {
        out.push({
          id: it.id,
          cat: k,
          hukm: it.hukm || 'Ruling',
          part: 0,
          chapterId: '',
          bookPage: 0,
          chapterEn: cleanDash(it.chapterEn || (k.charAt(0).toUpperCase() + k.slice(1))),
          chapterUr: cleanDash(it.chapterUr || ''),
          qEn: cleanDash(it.qEn || ''),
          qUr: cleanDash(it.qUr || ''),
          aEn: cleanDash(it.aEn || ''),
          aUr: cleanDash(it.aUr || ''),
          arBlocks: [],
          source: cleanDash(it.source || 'Classical Hanafi Fiqh'),
          sourceUr: cleanDash(it.sourceUr || localizeSource(it.source || 'کلاسیکی فقہ حنفی'))
        });
      });
    });

    _masaailCache = out;
    return out;
  }

  function findFootnotesForItem(it) {
    var guides = global.TALEEM_GUIDES;
    if (!guides || !Array.isArray(guides.footnotes) || !it || !it.chapterId) return [];
    var exact = guides.footnotes.filter(function (fn) {
      return fn.chapterId === it.chapterId && (!it.bookPage || !fn.bookPage || fn.bookPage === it.bookPage);
    });
    if (exact.length) return exact;
    return guides.footnotes.filter(function (fn) { return fn.chapterId === it.chapterId; }).slice(0, 2);
  }

  function hukmBadgeHtml(hukm) {
    var h = (hukm || 'Ruling').toLowerCase();
    var cls = h === 'fard' ? 'dsm-hukm-fard'
      : (h === 'wajib' ? 'dsm-hukm-wajib'
      : (h === 'sunnah' || h === 'mustahab' ? 'dsm-hukm-sunnah'
      : (h === 'aqidah' ? 'dsm-hukm-aqidah' : 'dsm-hukm-ruling')));
    var lbl = h === 'fard' ? tr('FARD', 'فرض')
      : (h === 'wajib' ? tr('WAJIB', 'واجب')
      : (h === 'sunnah' ? tr('SUNNAH', 'سنت')
      : (h === 'mustahab' ? tr('MUSTAHAB', 'مستحب')
      : (h === 'aqidah' ? tr('AQIDAH', 'عقیدہ') : tr('RULING', 'مسئلہ')))));
    return '<span class="dsm-hukm ' + cls + '">' + esc(lbl) + '</span>';
  }

  function localizeSunnahStage(stageEn) {
    if (!isUr()) return cleanDash(stageEn || '');
    var map = {
      'Qiyam & Takbir': 'قیام و تکبیر',
      'Ruku': 'رکوع',
      'Qawmah': 'قومہ',
      'Sajdah': 'سجدہ',
      'Jalsah': 'جلسہ',
      "Qa'dah & Tashahhud": 'قعدہ و تشہد',
      'Salam': 'سلام'
    };
    return map[stageEn] || stageEn;
  }

  // --- View: 'masaail' (Product 6 Hub + 8-Tier Rulings Ladder & 24-Term Fiqh Glossary) ---
  function renderMasaailHub(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    var Fms = global.AEFeatures || null;
    setTopbar(Fms ? Fms.getTitle('masaail', 'Masaail', 'مسائلِ شریعت') : tr('Masaail', 'مسائلِ شریعت'), { back: 'home', productKey: 'masaail', product: 'masaail', showSearch: true, showLang: true });

    var Rec = global.AERecitation || null;
    if (Rec && typeof Rec.applyToRoot === 'function') Rec.applyToRoot();

    var allItems = buildAllMasaail();
    var savedMsCount = st.masaail.bookmarks.length;
    var query = '';
    var expandedId = '';
    var refTab = ''; // '' | 'ladder' | 'glossary'
    var glossQ = '';
    var counts = {};
    MASAAIL_CATEGORIES.forEach(function (c) { counts[c.id] = 0; });
    allItems.forEach(function (it) { if (counts[it.cat] !== undefined) counts[it.cat]++; });

    var disposed = false;
    addCleanup(function () { disposed = true; });

    ensureTaleemGuides().then(function () {
      if (!disposed && document.body.contains(root) && refTab) updateRefPanel();
    });

    var showMsRefParent = dsmVis('masaail_reference');
    var showMsHubSearch = showMsRefParent && dsmVis('masaail_hub_search');
    var visibleRefTabs = showMsRefParent ? dsmOrder([
      { key: 'ladder', id: 'dsm-ref-ladder', fid: 'masaail_ref_ladder', en: 'Types of Rulings', ur: 'احکام کی اقسام' },
      { key: 'glossary', id: 'dsm-ref-glossary', fid: 'masaail_ref_glossary', en: 'Fiqh Terms', ur: 'فقہی اصطلاحات' }
    ], 'fid') : [];
    var showRefCard = visibleRefTabs.length > 0;

    // Mount static shell once so #dsm-ms-q NEVER loses focus on Android WebView IME
    var shellHtml = '<div class="dsm-wrap">';
    if (showMsHubSearch) {
      shellHtml += '<div class="dsm-search-box">';
      shellHtml += '<span style="color:var(--dsm-muted);display:inline-flex">' + ICONS.search + '</span>';
      shellHtml += '<input id="dsm-ms-q" data-ms-search="1" class="dsm-search-input" type="search" value="" placeholder="' + esc(tr('Search rulings, Wudu, Salah, Hajj...', 'مسائل تلاش کریں (وضو، نماز، حج، نکاح...)')) + '" aria-label="' + esc(dsmTitle('masaail_hub_search', 'Search Hanafi Masaail', 'مسائل تلاش کریں')) + '">';
      shellHtml += '<button type="button" id="dsm-ms-clear" class="dsm-clear-btn" aria-label="' + esc(tr('Clear', 'صاف کریں')) + '" hidden>✕</button>';
      shellHtml += '</div>';
    }
    if (savedMsCount > 0) {
      shellHtml += '<div class="dsm-chips">';
      shellHtml += '<button type="button" class="dsm-chip" id="dsm-ms-saved-chip">' + ICONS.bookmarkFill + ' ' + esc(tr('Saved Rulings', 'محفوظ مسائل')) + ' (' + savedMsCount + ')</button>';
      shellHtml += '</div>';
    }
    if (showMsHubSearch) {
      shellHtml += '<div id="dsm-ms-results"></div>';
    }

    // Signature 6-Tile Grid (Feature-managed)
    var visibleMasaailCats = Fms ? Fms.applyList(MASAAIL_CATEGORIES, function (c) { return 'masaail_' + c.id; }) : MASAAIL_CATEGORIES;
    shellHtml += '<div class="dsm-grid-6 dsm-tile-grid">';
    visibleMasaailCats.forEach(function (c) {
      var fid = 'masaail_' + c.id;
      shellHtml += '<button type="button" class="dsm-tile" data-ms-cat="' + c.id + '">';
      shellHtml += '<span class="dsm-tile-badge">' + counts[c.id] + '</span>';
      shellHtml += '<span class="dsm-tile-icon">' + aeIcon(c.aeKey, c.icon) + '</span>';
      shellHtml += '<span class="dsm-tile-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fms ? Fms.getTitle(fid, c.en, c.ur) : tr(c.en, c.ur)) + '</span>';
      shellHtml += '<span class="dsm-tile-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fms ? Fms.getSubtitle(fid, c.subEn, c.subUr) : tr(c.subEn, c.subUr)) + '</span>';
      shellHtml += '</button>';
    });
    shellHtml += '</div>';

    // Fiqh Reference Hub: Types of Rulings & Fiqh Terms
    if (showRefCard) {
      shellHtml += '<div class="dsm-card" style="padding:14px;">';
      shellHtml += '<div class="dsm-row-between" style="margin-bottom:10px;"><strong style="font-size:0.96rem;">' + esc(dsmTitle('masaail_reference', 'Fiqh Reference', 'فقہی حوالہ جات')) + '</strong>';
      if (Rec && typeof Rec.buildToolbarControlsHTML === 'function') {
        shellHtml += Rec.buildToolbarControlsHTML({ compact: true, hideReciteToggle: true });
      } else {
        shellHtml += '<span class="dsm-muted" style="font-size:0.76rem;">' + esc(tr('Rulings & Terms', 'احکام اور اصطلاحات')) + '</span>';
      }
      shellHtml += '</div>';
      shellHtml += '<div class="dsm-row" style="flex-wrap:wrap;">';
      visibleRefTabs.forEach(function (t) {
        shellHtml += '<button type="button" class="dsm-btn dsm-btn-sm" id="' + t.id + '" style="flex:1;min-width:140px;">' + esc(dsmTitle(t.fid, t.en, t.ur)) + '</button>';
      });
      shellHtml += '</div>';
      shellHtml += '<div id="dsm-ref-panel" style="margin-top:10px;"></div>';
      shellHtml += '</div>';
    }
    shellHtml += '</div>';

    root.innerHTML = shellHtml;

    if (Rec && typeof Rec.bindToolbarControls === 'function') {
      addCleanup(Rec.bindToolbarControls(root));
    }

    var savedChip = root.querySelector('#dsm-ms-saved-chip');
    if (savedChip) {
      savedChip.addEventListener('click', function () {
        haptic(10);
        navigate('masaail-cat', { cat: 'saved' });
      });
    }

    var qInp = root.querySelector('#dsm-ms-q');
    var clr = root.querySelector('#dsm-ms-clear');
    var resBox = root.querySelector('#dsm-ms-results');
    var refPanel = root.querySelector('#dsm-ref-panel');
    var ladderBtn = root.querySelector('#dsm-ref-ladder');
    var glossBtn = root.querySelector('#dsm-ref-glossary');

    function updateRefPanel() {
      var canLadder = showMsRefParent && dsmVis('masaail_ref_ladder');
      var canGlossary = showMsRefParent && dsmVis('masaail_ref_glossary');
      if (refTab === 'ladder' && !canLadder) {
        refTab = canGlossary ? 'glossary' : '';
      } else if (refTab === 'glossary' && !canGlossary) {
        refTab = canLadder ? 'ladder' : '';
      }
      if (ladderBtn) ladderBtn.className = 'dsm-btn dsm-btn-sm' + (refTab === 'ladder' ? ' dsm-btn-primary' : '');
      if (glossBtn) glossBtn.className = 'dsm-btn dsm-btn-sm' + (refTab === 'glossary' ? ' dsm-btn-primary' : '');
      if (!refPanel) return;
      if (!refTab) { refPanel.innerHTML = ''; return; }
      var guides = global.TALEEM_GUIDES;
      if (!guides) {
        refPanel.innerHTML = '<div class="dsm-muted">' + esc(tr('Loading Fiqh reference...', 'حوالہ جات لوڈ ہو رہے ہیں...')) + '</div>';
        return;
      }
      if (refTab === 'ladder') {
        var rows = Array.isArray(guides.rulingsLadder) ? guides.rulingsLadder : [];
        refPanel.innerHTML = rows.map(function (r, idx) {
          var badgeTone = r.tone === 'fard' ? 'Fard' : (r.tone === 'wajib' ? 'Wajib' : 'Sunnah');
          return '<div style="padding:10px 0;' + (idx > 0 ? 'border-top:1px solid var(--dsm-border);' : '') + '">' +
            '<div class="dsm-row-between" style="margin-bottom:4px;"><strong>' + esc(cleanDash(r.term)) + '</strong>' + hukmBadgeHtml(badgeTone) + '</div>' +
            '<div class="dsm-ms-prose"><div class="ae-rec-layers">' +
              (r.en ? '<div class="ae-rec-layer-en" dir="ltr" lang="en">' + esc(cleanDash(r.en)) + '</div>' : '') +
              (r.ur ? '<div class="ae-rec-layer-ur ae-ur" dir="rtl" lang="ur">' + esc(cleanDash(r.ur)) + '</div>' : '') +
            '</div></div>' +
            '</div>';
        }).join('');
      } else if (refTab === 'glossary') {
        var gl = Array.isArray(guides.glossary) ? guides.glossary : [];
        var shown = gl.filter(function (g) {
          return smartMatch(g.term + ' ' + g.ur + ' ' + g.en, glossQ);
        });
        var gHtml = '<input type="search" id="dsm-gloss-q" class="dsm-input" style="min-height:42px;margin-bottom:8px;" value="' + esc(glossQ) + '" placeholder="' + esc(tr('Search Fiqh terms...', 'اصطلاح تلاش کریں...')) + '">';
        gHtml += '<div id="dsm-gloss-list">' + shown.map(function (g, idx) {
          return '<div style="padding:8px 0;' + (idx > 0 ? 'border-top:1px solid var(--dsm-border);' : '') + '">' +
            '<div class="dsm-row-between"><strong>' + esc(cleanDash(g.term)) + '</strong><span class="ae-ur" dir="rtl" lang="ur" style="font-size:1.14rem;line-height:1.95;color:var(--dsm-gold);">' + esc(cleanDash(g.ur)) + '</span></div>' +
            '<div class="dsm-muted" style="font-size:0.84rem;line-height:1.5;margin-top:2px;">' + esc(cleanDash(g.en)) + '</div></div>';
        }).join('') + '</div>';
        refPanel.innerHTML = gHtml;
        var gInp = refPanel.querySelector('#dsm-gloss-q');
        if (gInp) {
          gInp.addEventListener('input', function () {
            glossQ = gInp.value;
            var listEl = refPanel.querySelector('#dsm-gloss-list');
            var flt = gl.filter(function (g) { return smartMatch(g.term + ' ' + g.ur + ' ' + g.en, glossQ); });
            if (listEl) {
              listEl.innerHTML = flt.map(function (g, idx) {
                return '<div style="padding:8px 0;' + (idx > 0 ? 'border-top:1px solid var(--dsm-border);' : '') + '">' +
                  '<div class="dsm-row-between"><strong>' + esc(cleanDash(g.term)) + '</strong><span class="ae-ur" dir="rtl" lang="ur" style="font-size:1.14rem;line-height:1.95;color:var(--dsm-gold);">' + esc(cleanDash(g.ur)) + '</span></div>' +
                  '<div class="dsm-muted" style="font-size:0.84rem;line-height:1.5;margin-top:2px;">' + esc(cleanDash(g.en)) + '</div></div>';
              }).join('') || '<div class="dsm-muted">' + esc(tr('No terms matched.', 'کوئی اصطلاح نہیں ملی۔')) + '</div>';
            }
          });
        }
      }
    }

    if (ladderBtn) ladderBtn.addEventListener('click', function () {
      haptic(8);
      refTab = refTab === 'ladder' ? '' : 'ladder';
      ensureTaleemGuides().then(function () { if (!disposed && document.body.contains(root)) updateRefPanel(); });
      updateRefPanel();
    });
    if (glossBtn) glossBtn.addEventListener('click', function () {
      haptic(8);
      refTab = refTab === 'glossary' ? '' : 'glossary';
      ensureTaleemGuides().then(function () { if (!disposed && document.body.contains(root)) updateRefPanel(); });
      updateRefPanel();
    });

    function updateMsResults() {
      if (clr) clr.hidden = !query;
      if (!resBox) return;
      var qRaw = String(query || '').trim().slice(0, 200);
      if (!qRaw) { resBox.innerHTML = ''; return; }
      var scoredMs = [];
      for (var mi = 0; mi < allItems.length; mi++) {
        var mit = allItems[mi];
        var mHay = mit.qEn + ' ' + mit.qUr + ' ' + mit.aEn + ' ' + mit.aUr + ' ' + (Array.isArray(mit.arBlocks) ? mit.arBlocks.join(' ') : '') + ' ' + mit.chapterEn + ' ' + mit.chapterUr + ' ' + mit.source;
        var mSc = smartScore(mHay, qRaw);
        if (mSc > 0) scoredMs.push({ it: mit, s: mSc });
      }
      scoredMs.sort(function (a, b) { return b.s - a.s; });
      var matches = scoredMs.map(function (x) { return x.it; });
      var rHtml = '<div class="dsm-card" style="padding:12px;">';
      rHtml += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong role="status" aria-live="polite">' + esc(tr('Matching Rulings', 'متعلقہ مسائل')) + ' (' + matches.length + ')</strong></div>';
      if (!matches.length) {
        rHtml += '<p class="dsm-muted" style="margin:4px 0;">' + esc(tr('No rulings matched your search. Try Wudu, Riba, Qasr, Hajj, Nikah, or Zakat.', 'کوئی مسئلہ نہیں ملا۔ وضو، نماز، سود، حج، نکاح یا زکوٰۃ تلاش کریں۔')) + '</p>';
      } else {
        matches.slice(0, 16).forEach(function (it) {
          var isOpen = expandedId === it.id;
          rHtml += '<div style="border:1px solid var(--dsm-border);border-radius:14px;padding:12px;margin-bottom:8px;background:var(--dsm-surface-2);">';
          rHtml += '<button type="button" data-ms-exp="' + esc(it.id) + '" style="width:100%;border:0;background:transparent;text-align:start;color:var(--dsm-text);cursor:pointer;padding:0;">';
          rHtml += '<div class="dsm-row-between" style="margin-bottom:4px;">' + hukmBadgeHtml(it.hukm) + '<span class="dsm-muted" style="font-size:0.75rem;">' + esc(isUr() ? (it.sourceUr || localizeSource(it.source)) : it.source) + '</span></div>';
          rHtml += '<strong class="' + (isUr() ? 'ae-ur' : '') + '" style="display:block;font-size:' + (isUr() ? '1.18rem' : '0.95rem') + ';">' + esc(tr(it.qEn, it.qUr)) + '</strong>';
          if (!isOpen) {
            rHtml += '<div class="dsm-qa-preview' + (isUr() ? ' ae-ur' : '') + '">' + esc(tr(it.aEn, it.aUr)) + '</div>';
          }
          rHtml += '</button>';
          if (isOpen) {
            rHtml += '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--dsm-border);">';
            rHtml += '<div class="' + (isUr() ? 'ae-ur' : '') + '" style="white-space:pre-line;line-height:' + (isUr() ? '2.05' : '1.7') + ';font-size:' + (isUr() ? '1.22rem' : '0.92rem') + ';">' + esc(tr(it.aEn, it.aUr)) + '</div>';
            rHtml += '<button type="button" class="dsm-btn dsm-btn-sm" data-ms-open-cat="' + esc(it.cat) + '" data-ms-open-id="' + esc(it.id) + '" style="margin-top:8px;">' + esc(tr('Open in Category →', 'زمرے میں دیکھیں')) + '</button>';
            rHtml += '</div>';
          }
          rHtml += '</div>';
        });
      }
      rHtml += '</div>';
      resBox.innerHTML = rHtml;
    }

    if (qInp) qInp.addEventListener('input', function () { query = qInp.value; updateMsResults(); });
    if (clr) clr.addEventListener('click', function () {
      query = ''; expandedId = '';
      if (qInp) { qInp.value = ''; qInp.focus(); }
      updateMsResults();
    });
    if (resBox) {
      resBox.addEventListener('click', function (ev) {
        var openCat = ev.target.closest('[data-ms-open-cat]');
        if (openCat) {
          navigate('masaail-cat', { cat: openCat.getAttribute('data-ms-open-cat'), qaId: openCat.getAttribute('data-ms-open-id') || '' });
          return;
        }
        var exp = ev.target.closest('[data-ms-exp]');
        if (exp) {
          var id = exp.getAttribute('data-ms-exp');
          expandedId = expandedId === id ? '' : id;
          updateMsResults();
        }
      });
    }
    root.querySelectorAll('[data-ms-cat]').forEach(function (t) {
      t.addEventListener('click', function () {
        haptic(12);
        navigate('masaail-cat', { cat: t.getAttribute('data-ms-cat') });
      });
    });

    return function () { runCleanups(); };
  }

  // --- View: 'masaail-cat' (Illustrated Visual Steps + Chapter/Part Filter + Roman Urdu + Footnotes + Saved) ---
  function renderMasaailCat(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;

    var Rec = global.AERecitation || null;
    if (Rec && typeof Rec.applyToRoot === 'function') Rec.applyToRoot();

    var rawCat = (ctx.params && ctx.params.cat) || 'salat';
    var jumpQaId = (ctx.params && ctx.params.qaId) || '';
    var openVisualInit = (rawCat === 'sunnahs') || !!(ctx.params && (ctx.params.filter === 'visual' || ctx.params.tab === 'visual'));
    var catId = (rawCat === 'sunnahs') ? 'salat' : rawCat;
    var validMasaailCats = ['aqaaid', 'taharat', 'salat', 'tijarat', 'fasting', 'misc', 'saved'];
    var allMasaailList = buildAllMasaail();
    if (jumpQaId) {
      var foundQa = allMasaailList.filter(function (x) { return x.id === jumpQaId; })[0];
      if (foundQa) catId = foundQa.cat;
    }
    if (validMasaailCats.indexOf(catId) === -1) {
      if (ctx.params && ctx.params.chapterId && global.TALEEM_CURRICULUM && Array.isArray(global.TALEEM_CURRICULUM.chapters)) {
        var foundCh = global.TALEEM_CURRICULUM.chapters.filter(function (c) { return c.id === ctx.params.chapterId; })[0];
        if (foundCh) catId = mapChapterToMasaailCat(foundCh);
      }
      if (validMasaailCats.indexOf(catId) === -1) catId = 'salat';
    }
    var catMeta = catId === 'saved'
      ? { id: 'saved', en: 'Saved Rulings', ur: 'محفوظ مسائل', subEn: 'Your bookmarked Hanafi rulings', subUr: 'آپ کے محفوظ کردہ حنفی مسائل', art: 'art/taleem/world_duas.webp' }
      : (MASAAIL_CATEGORIES.filter(function (c) { return c.id === catId; })[0] || MASAAIL_CATEGORIES[0]);
    setTopbar(tr(catMeta.en, catMeta.ur), { back: 'masaail', productKey: 'masaail', product: 'masaail', showSearch: false, showLang: true });

    function getCatItems() {
      if (catId === 'saved') {
        var bms = st.masaail.bookmarks;
        return allMasaailList.filter(function (it) { return bms.indexOf(it.id) !== -1; });
      }
      return allMasaailList.filter(function (it) { return it.cat === catId; });
    }

    var allCatItems = getCatItems();
    var activeFilter = openVisualInit ? 'visual' : 'all';
    var partFilter = 0; // 0 = all parts, 1..4 = Taleem part
    var chapterFilter = '';
    var innerQ = (ctx.params && ctx.params.q && !openVisualInit) ? String(ctx.params.q) : '';
    var pageLimit = 30;
    var openCards = {};
    if (jumpQaId) openCards[jumpQaId] = true;
    var langOverride = {}; // cardId -> 'en' | 'ur'
    var romanOpen = {};    // cardId -> bool
    var sunnahStage = 'all';

    var disposed = false;

    // Load TALEEM_GUIDES + TALEEM_AUDIO_MAP for Illustrated Visual Steps, Footnotes & Qari Audio
    Promise.all([ensureTaleemGuides(), ensureTaleemAudioMap()]).then(function () {
      if (!disposed && document.body.contains(root)) draw();
    });

    var onAudioChange = function (ev) {
      var detail = ev && ev.detail ? ev.detail : (AE && AE.audioState ? AE.audioState : null);
      if (detail && !detail.playing && _audioPlayingId !== null) {
        _audioPlayingId = null;
        if (!disposed && document.body.contains(root)) draw();
      }
    };
    acquireScreenWakeLock();
    var onMsVisStop = function () {
      if (document.hidden && _audioPlayingId !== null) {
        stopAnyAudio(true);
        if (!disposed && document.body.contains(root)) draw();
      }
    };
    document.addEventListener('visibilitychange', onMsVisStop);
    global.addEventListener('pagehide', onMsVisStop);
    document.addEventListener('ae:audio-change', onAudioChange);
    addCleanup(function () {
      disposed = true;
      document.removeEventListener('visibilitychange', onMsVisStop);
      global.removeEventListener('pagehide', onMsVisStop);
      document.removeEventListener('ae:audio-change', onAudioChange);
      stopAnyAudio();
    });

    if (Rec && typeof Rec.bindToolbarControls === 'function') {
      addCleanup(Rec.bindToolbarControls(root));
    }

    // Collect distinct parts & chapters in this category
    var availParts = [];
    var availChapters = [];
    var seenCh = {};
    allCatItems.forEach(function (it) {
      if (it.part && availParts.indexOf(it.part) === -1) availParts.push(it.part);
      var chKey = it.chapterEn || '';
      if (chKey && !seenCh[chKey]) {
        seenCh[chKey] = true;
        availChapters.push({ en: it.chapterEn, ur: it.chapterUr || it.chapterEn });
      }
    });
    availParts.sort(function (a, b) { return a - b; });

    function renderStepDualText(enTitle, urTitle, enDesc, urDesc) {
      var enBlock =
        '<div class="ae-rec-layer-en" dir="ltr" lang="en">' +
          '<div class="dsm-step-title-en">' + esc(cleanDash(enTitle)) + '</div>' +
          (enDesc ? '<div class="dsm-step-desc-en">' + esc(cleanDash(enDesc)) + '</div>' : '') +
        '</div>';
      var urBlock = (urTitle || urDesc)
        ? ('<div class="ae-rec-layer-ur ae-ur" dir="rtl" lang="ur">' +
            '<div class="dsm-step-title-ur">' + esc(cleanDash(urTitle || enTitle)) + '</div>' +
            (urDesc ? '<div class="dsm-step-desc-ur">' + esc(cleanDash(urDesc)) + '</div>' : '') +
          '</div>')
        : '';
      return '<div class="dsm-ms-prose"><div class="ae-rec-layers">' + enBlock + urBlock + '</div></div>';
    }

    function hasVisibleVisualGuides() {
      if (catId === 'taharat') {
        return dsmVis('taharat_wudu_steps') || dsmVis('taharat_ghusl_faraid') || dsmVis('taharat_tayammum_faraid');
      }
      if (catId === 'salat') {
        var hasSunnahStage = dsmVis('msalat_51_sunnahs') && (
          dsmVis('sunnah_stg_qiyam') || dsmVis('sunnah_stg_ruku') || dsmVis('sunnah_stg_qawmah') ||
          dsmVis('sunnah_stg_sajdah') || dsmVis('sunnah_stg_jalsah') || dsmVis('sunnah_stg_qadah') || dsmVis('sunnah_stg_salam')
        );
        return dsmVis('msalat_8steps') || dsmVis('msalat_rakaat_matrix') || hasSunnahStage;
      }
      return false;
    }

    function drawVisualSteps() {
      var h = '';
      var guides = global.TALEEM_GUIDES || null;

      if (catId === 'taharat') {
        var showWuduPlate = dsmVis('taharat_wudu_steps');
        var showTayPlate = dsmVis('taharat_tayammum_faraid');
        if (showWuduPlate || showTayPlate) {
          h += '<div class="dsm-plate-grid">';
          if (showWuduPlate) {
            h += '<div class="dsm-plate-card"><img src="art/taleem/world_wudu.webp" alt="' + esc(tr('Wudu Ablution Guide', 'وضو کا تصویری طریقہ')) + '" loading="lazy" onerror="this.style.display=\'none\'"><div style="padding:8px 10px;font-weight:700;font-size:0.84rem;">' + esc(tr('Wudu (Ablution)', 'وضو کا مسنون طریقہ')) + '</div></div>';
          }
          if (showTayPlate) {
            h += '<div class="dsm-plate-card"><img src="art/taleem/world_tayammum.webp" alt="' + esc(tr('Tayammum Dry Ablution', 'تیمم کا طریقہ')) + '" loading="lazy" onerror="this.style.display=\'none\'"><div style="padding:8px 10px;font-weight:700;font-size:0.84rem;">' + esc(tr('Tayammum (Dry Ablution)', 'تیمم کا طریقہ')) + '</div></div>';
          }
          h += '</div>';
        }

        var wuduSteps = (guides && Array.isArray(guides.wuduSteps)) ? guides.wuduSteps : FALLBACK_TAHARAT_WUDU;
        var ghuslFaraid = (guides && Array.isArray(guides.ghuslFaraid)) ? guides.ghuslFaraid : [];
        var tayammumFaraid = (guides && Array.isArray(guides.tayammumFaraid)) ? guides.tayammumFaraid : [];

        var taharatBlocks = dsmOrder([
          {
            fid: 'taharat_wudu_steps',
            render: function () {
              var ch = '<div class="dsm-card">';
              ch += '<h3 class="dsm-title" style="margin-bottom:10px;font-size:1.02rem;">' + esc(dsmTitle('taharat_wudu_steps', 'How to Perform Wudu Steps', 'وضو کا ترتیب وار طریقہ')) + '</h3>';
              wuduSteps.forEach(function (step) {
                var stepAudioId = 'wudu_step_' + step.num;
                var isPlay = _audioPlayingId === stepAudioId;
                ch += '<div style="padding:10px 0;border-top:1px solid var(--dsm-border);">';
                ch += '<div class="dsm-row" style="align-items:flex-start;">';
                ch += '<span class="dsm-source-pill" style="min-width:30px;justify-content:center;">' + step.num + '</span>';
                ch += '<div style="flex:1;min-width:0;">';
                ch += '<div style="margin-bottom:4px;">' + hukmBadgeHtml(step.ruling || 'Sunnah') + '</div>';
                ch += renderStepDualText(step.titleEn, step.titleUr, step.descEn, step.descUr);
                if (step.ar) {
                  ch += '<div class="ae-rec-ar-well is-centered ae-ar" dir="rtl" lang="ar" style="margin-top:8px;">' + esc(cleanDash(step.ar)) + '</div>';
                  ch += '<button type="button" class="dsm-btn dsm-btn-sm' + (isPlay ? ' dsm-btn-gold' : '') + '" data-vis-play="' + esc(stepAudioId) + '" data-vis-ar="' + esc(step.ar) + '" data-vis-lbl="' + esc(tr(step.titleEn, step.titleUr)) + '" style="margin-top:6px;">' + (isPlay ? ICONS.stop + ' ' + esc(tr('Stop', 'روکیں')) : ICONS.play + ' ' + esc(tr('Listen', 'سنیں'))) + '</button>';
                }
                ch += '</div></div></div>';
              });
              ch += '</div>';
              return ch;
            }
          },
          {
            fid: 'taharat_ghusl_faraid',
            render: function () {
              if (!ghuslFaraid.length) return '';
              var ch = '<div class="dsm-card">';
              ch += '<h3 class="dsm-title" style="margin-bottom:10px;font-size:1.02rem;">' + esc(dsmTitle('taharat_ghusl_faraid', 'Ghusl (3 Fard) Guide', 'غسل (۳ فرائض)')) + '</h3>';
              ghuslFaraid.forEach(function (step) {
                ch += '<div style="padding:10px 0;border-top:1px solid var(--dsm-border);">';
                ch += '<div class="dsm-row" style="align-items:flex-start;">';
                ch += '<span class="dsm-source-pill" style="min-width:30px;justify-content:center;">' + step.num + '</span>';
                ch += '<div style="flex:1;min-width:0;"><div style="margin-bottom:4px;">' + hukmBadgeHtml('Fard') + '</div>';
                ch += renderStepDualText(step.titleEn, step.titleUr, step.descEn, step.descUr);
                ch += '</div></div></div>';
              });
              ch += '</div>';
              return ch;
            }
          },
          {
            fid: 'taharat_tayammum_faraid',
            render: function () {
              if (!tayammumFaraid.length) return '';
              var ch = '<div class="dsm-card">';
              ch += '<h3 class="dsm-title" style="margin-bottom:10px;font-size:1.02rem;">' + esc(dsmTitle('taharat_tayammum_faraid', 'Tayammum (3 Fard) Guide', 'تیمم (۳ فرائض)')) + '</h3>';
              tayammumFaraid.forEach(function (step) {
                ch += '<div style="padding:10px 0;border-top:1px solid var(--dsm-border);">';
                ch += '<div class="dsm-row" style="align-items:flex-start;">';
                ch += '<span class="dsm-source-pill" style="min-width:30px;justify-content:center;">' + step.num + '</span>';
                ch += '<div style="flex:1;min-width:0;"><div style="margin-bottom:4px;">' + hukmBadgeHtml('Fard') + '</div>';
                ch += renderStepDualText(step.titleEn, step.titleUr, step.descEn, step.descUr);
                ch += '</div></div></div>';
              });
              ch += '</div>';
              return ch;
            }
          }
        ], 'fid');

        taharatBlocks.forEach(function (blk) { h += blk.render(); });
      } else if (catId === 'salat') {
        var salatVisBlocks = dsmOrder([
          {
            fid: 'msalat_8steps',
            render: function () {
              var ch = '<div class="dsm-banner-emerald" style="margin-bottom:12px;">';
              ch += '<div class="dsm-row-between"><strong>' + esc(dsmTitle('msalat_8steps', '8-Step Illustrated How to Pray', 'نماز کا ۸ مراحل تصویری طریقہ')) + '</strong>';
              ch += '<span class="dsm-banner-gold">' + esc(tr('Hanafi Method', 'حنفی طریقہ')) + '</span></div>';
              ch += '<div class="dsm-banner-sub" style="margin-top:4px;">' + esc(tr('Step-by-step from opening Takbir to Salaam with Arabic audio.', 'تکبیر تحریمہ سے سلام تک عربی تلاوت کے ساتھ۔')) + '</div>';
              ch += '</div>';
              SALAH_8_STEPS.forEach(function (step) {
                var audId = 'salah_plate_' + step.num;
                var isPlay = _audioPlayingId === audId;
                ch += '<article class="dsm-salah-plate">';
                ch += '<img src="' + esc(step.img) + '" alt="' + esc(tr(step.titleEn, step.titleUr)) + '" class="dsm-salah-plate-img" loading="lazy" onerror="this.style.display=\'none\'">';
                ch += '<div style="padding:14px;">';
                ch += '<div class="dsm-row-between" style="margin-bottom:6px;">' + hukmBadgeHtml(step.hukm) + '<span class="dsm-source-pill">' + esc(tr('Step ', 'مرحلہ ')) + '<bdi dir="ltr">' + step.num + ' / 8</bdi></span></div>';
                ch += renderStepDualText(step.titleEn, step.titleUr, step.descEn, step.descUr);
                ch += '<div class="ae-rec-ar-well is-centered ae-ar" dir="rtl" lang="ar" style="margin-top:10px;">' + esc(step.ar) + '</div>';
                ch += '<button type="button" class="dsm-btn dsm-btn-sm' + (isPlay ? ' dsm-btn-gold' : '') + '" data-vis-play="' + esc(audId) + '" data-vis-ar="' + esc(step.ar) + '" data-vis-lbl="' + esc(tr(step.titleEn, step.titleUr)) + '" style="margin-top:8px;">' + (isPlay ? ICONS.stop + ' ' + esc(tr('Stop', 'روکیں')) : ICONS.play + ' ' + esc(tr('Listen', 'سنیں'))) + '</button>';
                ch += '</div></article>';
              });
              return ch;
            }
          },
          {
            fid: 'msalat_rakaat_matrix',
            render: function () {
              var matrix = (guides && Array.isArray(guides.rakaatMatrix)) ? guides.rakaatMatrix : [];
              if (!matrix.length) return '';
              var ch = '<div class="dsm-card" style="padding:12px;">';
              ch += '<strong style="display:block;margin-bottom:8px;">' + esc(dsmTitle('msalat_rakaat_matrix', "Daily Raka'at Table", 'روزانہ کی رکعتیں')) + '</strong>';
              ch += '<div class="dsm-table-wrap"><table class="dsm-table"><thead><tr>';
              ch += '<th>' + esc(tr('Prayer', 'نماز')) + '</th><th>' + esc(tr('Sunnah Pre', 'سنت پہلے')) + '</th><th>' + esc(tr('Fard', 'فرض')) + '</th><th>' + esc(tr('Sunnah Post', 'سنت بعد')) + '</th><th>' + esc(tr('Wajib', 'واجب')) + '</th><th>' + esc(tr('Nafl', 'نفل')) + '</th><th>' + esc(tr('Total', 'کل')) + '</th>';
              ch += '</tr></thead><tbody>';
              matrix.forEach(function (r) {
                ch += '<tr><td><strong>' + esc(isUr() ? r.ur : r.prayer) + '</strong></td>' +
                  '<td>' + esc(cleanDash(r.sunnahPre)) + '</td>' +
                  '<td><strong>' + esc(cleanDash(r.fard)) + '</strong></td>' +
                  '<td>' + esc(cleanDash(r.sunnahPost)) + '</td>' +
                  '<td>' + esc(cleanDash(r.wajib)) + '</td>' +
                  '<td>' + esc(cleanDash(r.nafl)) + '</td>' +
                  '<td><strong>' + esc(r.total) + '</strong></td></tr>';
              });
              ch += '</tbody></table></div>';
              ch += '<div class="dsm-muted" style="font-size:0.74rem;margin-top:6px;">' + esc(tr("M = Sunnah Mu'akkadah · GM = Ghayr Mu'akkadah · W = Witr Wajib", 'M = سنتِ مؤکدہ · GM = غیر مؤکدہ · W = وتر واجب')) + '</div>';
              ch += '</div>';
              return ch;
            }
          },
          {
            fid: 'msalat_51_sunnahs',
            render: function () {
              var s51 = Array.isArray(global.AE_SUNNAHS_51) ? global.AE_SUNNAHS_51 : [];
              var stageDefs = [
                { key: 'Qiyam & Takbir', fid: 'sunnah_stg_qiyam', en: 'Qiyam & Takbir', ur: 'قیام و تکبیر' },
                { key: 'Ruku', fid: 'sunnah_stg_ruku', en: 'Ruku', ur: 'رکوع' },
                { key: 'Qawmah', fid: 'sunnah_stg_qawmah', en: 'Qawmah', ur: 'قومہ' },
                { key: 'Sajdah', fid: 'sunnah_stg_sajdah', en: 'Sajdah', ur: 'سجدہ' },
                { key: 'Jalsah', fid: 'sunnah_stg_jalsah', en: 'Jalsah', ur: 'جلسہ' },
                { key: "Qa'dah & Tashahhud", fid: 'sunnah_stg_qadah', en: "Qa'dah & Tashahhud", ur: 'قعدہ و تشہد' },
                { key: 'Salam', fid: 'sunnah_stg_salam', en: 'Salam', ur: 'سلام' }
              ];
              var visibleStages = dsmOrder(stageDefs, 'fid');
              if (!visibleStages.length) return '';
              var visStageMap = {};
              visibleStages.forEach(function (sg) { visStageMap[sg.key] = sg; });
              if (sunnahStage !== 'all' && !visStageMap[sunnahStage]) {
                sunnahStage = 'all';
              }
              var visibleS51 = s51.filter(function (s) { return !!visStageMap[s.stage]; });
              var doneCount = visibleS51.filter(function (s) { return !!st.sunnahsDone[s.num]; }).length;
              var allStagesLbl = visibleS51.length === 51
                ? tr('All Stages (51)', 'تمام مراحل (۵۱)')
                : tr('All Stages (' + visibleS51.length + ')', 'تمام مراحل (' + visibleS51.length + ')');
              var ch = '<div class="dsm-banner-emerald" style="margin-bottom:12px;">';
              ch += '<div class="dsm-row-between"><strong>' + esc(dsmTitle('msalat_51_sunnahs', '51 Sunnahs of Salah Checklist', 'نماز کی ۵۱ سنتیں')) + '</strong>';
              ch += '<span class="dsm-banner-gold"><bdi dir="ltr">' + doneCount + ' / ' + visibleS51.length + '</bdi> ' + esc(tr('Practiced', 'معمول')) + '</span></div>';
              ch += '<div class="dsm-banner-sub" style="margin-top:4px;">' + esc(tr('Grouped by posture from Takbir-e-Tahrimah to Salam. Tap any Sunnah to check it off.', 'تکبیر تحریمہ سے سلام تک ترتیب وار۔ عمل میں لانے پر چیک لگائیں۔')) + '</div>';
              ch += '</div>';
              ch += '<div class="dsm-chips">';
              ch += '<button type="button" class="dsm-chip' + (sunnahStage === 'all' ? ' is-active' : '') + '" data-sg="all" style="min-height:40px;padding:6px 12px;">' + esc(allStagesLbl) + '</button>';
              visibleStages.forEach(function (sg) {
                ch += '<button type="button" class="dsm-chip' + (sunnahStage === sg.key ? ' is-active' : '') + '" data-sg="' + esc(sg.key) + '" style="min-height:40px;padding:6px 12px;">' + esc(dsmTitle(sg.fid, sg.en, sg.ur)) + '</button>';
              });
              ch += '</div>';
              var shown = visibleS51.filter(function (s) { return sunnahStage === 'all' || s.stage === sunnahStage; });
              shown.forEach(function (s) {
                var isDone = !!st.sunnahsDone[s.num];
                var stgMeta = visStageMap[s.stage];
                var stgLbl = stgMeta ? dsmTitle(stgMeta.fid, stgMeta.en, stgMeta.ur) : localizeSunnahStage(s.stage);
                ch += '<button type="button" class="dsm-result-item" data-toggle-s51="' + s.num + '" style="' + (isDone ? 'border-color:var(--dsm-emerald);background:var(--dsm-emerald-soft);' : '') + '">';
                ch += '<div class="dsm-row-between" style="width:100%;">';
                ch += '<div class="dsm-row"><span class="dsm-source-pill">#' + pad2(s.num) + '</span><span class="dsm-muted" style="font-size:0.78rem;font-weight:700;">' + esc(stgLbl) + '</span></div>';
                ch += '<span style="font-weight:800;color:' + (isDone ? 'var(--dsm-emerald)' : 'var(--dsm-muted)') + ';">' + (isDone ? '✓' : '○') + '</span>';
                ch += '</div>';
                ch += '<div class="dsm-ms-prose" style="width:100%;"><div class="ae-rec-layers" style="margin-top:6px;">';
                ch += '<div class="ae-rec-layer-en" dir="ltr" lang="en" style="font-weight:600;">' + esc(s.en) + '</div>';
                ch += '<div class="ae-rec-layer-ur ae-ur" dir="rtl" lang="ur">' + esc(s.ur) + '</div>';
                ch += '</div></div>';
                ch += '</button>';
              });
              return ch;
            }
          }
        ], 'fid');

        salatVisBlocks.forEach(function (blk) { h += blk.render(); });
      }
      return h;
    }

    function renderCatResultsHtml() {
      allCatItems = getCatItems();
      var bmList = st.masaail.bookmarks;
      if (catId === 'saved' && !allCatItems.length) {
        return '<div class="dsm-card" style="text-align:center;padding:28px 16px;">' +
          '<p class="dsm-muted" style="margin:0 0 12px;">' + esc(tr('No saved rulings yet. Tap the bookmark icon on any ruling to save it here.', 'ابھی کوئی مسئلہ محفوظ نہیں ہے۔ کسی بھی مسئلے پر بک مارک دبائیں۔')) + '</p>' +
          '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-ms-go-hub">' + esc(tr('Browse Hanafi Masaail', 'مسائلِ شریعت دیکھیں')) + '</button>' +
          '</div>';
      }
      var filtered = allCatItems.filter(function (it) {
        var okF = activeFilter === 'all' || it.hukm === activeFilter;
        var okP = !partFilter || it.part === partFilter;
        var okCh = !chapterFilter || it.chapterEn === chapterFilter;
        var okQ = smartMatch(it.qEn + ' ' + it.qUr + ' ' + it.aEn + ' ' + it.aUr + ' ' + (Array.isArray(it.arBlocks) ? it.arBlocks.join(' ') : '') + ' ' + it.chapterEn + ' ' + it.chapterUr, innerQ);
        return okF && okP && okCh && okQ;
      });
      if (!filtered.length) {
        return '<div class="dsm-card" style="text-align:center;padding:24px;"><p class="dsm-muted" style="margin:0;">' + esc(tr('No rulings match this filter.', 'اس فلٹر میں کوئی مسئلہ نہیں ملا۔')) + '</p></div>';
      }
      var rHtml = '';
      var slice = filtered.slice(0, pageLimit);
      slice.forEach(function (it) {
        var isOpen = !!openCards[it.id];
        var cardLang = langOverride[it.id] || (isUr() ? 'ur' : 'en');
        var useUr = cardLang === 'ur';
        var showRoman = !!romanOpen[it.id];
        var isBm = bmList.indexOf(it.id) !== -1;
        var chLbl = useUr ? (it.chapterUr || it.chapterEn) : (it.chapterEn || it.chapterUr);
        var srcLbl = useUr ? (it.sourceUr || localizeSource(it.source)) : it.source;

        rHtml += '<article class="dsm-card" style="padding:0;overflow:hidden;">';
        rHtml += '<button type="button" data-toggle-qa="' + esc(it.id) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '" style="display:block;width:100%;border:0;background:transparent;text-align:' + (useUr ? 'right' : 'start') + ';color:var(--dsm-text);cursor:pointer;padding:14px;font:inherit;">';
        rHtml += '<div class="dsm-row-between" style="width:100%;margin-bottom:6px;">';
        rHtml += '<div class="dsm-row" style="flex-wrap:wrap;gap:6px;">' + hukmBadgeHtml(it.hukm);
        if (chLbl) rHtml += '<span class="dsm-source-pill' + (useUr ? ' ae-ur' : '') + '" style="font-size:' + (useUr ? '0.96rem;line-height:1.8' : '0.72rem') + ';">' + esc(chLbl) + '</span>';
        rHtml += '</div>';
        rHtml += '<span class="dsm-muted" style="font-weight:700;">' + (isOpen ? '▴' : '▾') + '</span>';
        rHtml += '</div>';

        rHtml += '<strong class="' + (useUr ? 'ae-ur' : '') + '" style="display:block;font-size:' + (useUr ? 'clamp(21px, calc(var(--urdu-fs, 24px) * 1.02), 32px)' : '0.98rem') + ';line-height:' + (useUr ? '2.05' : '1.45') + ';">' + esc(useUr ? (it.qUr || it.qEn) : (it.qEn || it.qUr)) + '</strong>';
        if (!isOpen) {
          rHtml += '<div class="dsm-qa-preview' + (useUr ? ' ae-ur' : '') + '" dir="' + (useUr ? 'rtl' : 'ltr') + '">' + esc(useUr ? (it.aUr || it.aEn) : (it.aEn || it.aUr)) + '</div>';
        }
        rHtml += '</button>';

        if (isOpen) {
          rHtml += '<div style="margin:0 14px 14px;padding-top:10px;border-top:1px solid var(--dsm-border);">';
          rHtml += '<div class="' + (useUr ? 'ae-ur' : '') + '" dir="' + (useUr ? 'rtl' : 'ltr') + '" style="white-space:pre-line;font-size:' + (useUr ? 'var(--urdu-fs, 24px)' : 'var(--english-fs, 15.5px)') + ';line-height:' + (useUr ? 'var(--urdu-lh, 2.25)' : '1.65') + ';margin-bottom:10px;">' + esc(useUr ? (it.aUr || it.aEn) : (it.aEn || it.aUr)) + '</div>';

          if (showRoman && it.aUr) {
            var romTxt = getRomanUrdu(it.aUr);
            if (romTxt) {
              rHtml += '<div style="padding:10px 12px;border-radius:12px;background:var(--dsm-surface-2);font-size:0.86rem;line-height:1.58;color:var(--dsm-muted);margin-bottom:10px;"><strong style="color:var(--dsm-gold);display:block;margin-bottom:3px;">' + esc(tr('Roman Urdu', 'رومن اردو')) + '</strong>' + esc(romTxt) + '</div>';
            }
          }

          if (it.arBlocks && it.arBlocks.length) {
            it.arBlocks.forEach(function (ab, bi) {
              var abId = 'qa_ar_' + it.id + '_' + bi;
              var abPlay = _audioPlayingId === abId;
              rHtml += '<div class="ae-rec-ar-well is-centered ae-ar" dir="rtl" lang="ar" style="margin-bottom:6px;">' + esc(ab) + '</div>';
              if (resolveAuthenticAudioByAr(ab, '', abId)) {
                rHtml += '<button type="button" class="dsm-btn dsm-btn-sm' + (abPlay ? ' dsm-btn-gold' : '') + '" data-vis-play="' + esc(abId) + '" data-vis-ar="' + esc(ab) + '" data-vis-lbl="' + esc(tr(it.qEn, it.qUr)) + '" style="margin-bottom:8px;">' + (abPlay ? ICONS.stop + ' ' + esc(tr('Stop', 'روکیں')) : ICONS.play + ' ' + esc(tr('Listen', 'سنیں'))) + '</button>';
              }
            });
          }

          // Scholarly Footnotes from TALEEM_GUIDES.footnotes
          var fns = findFootnotesForItem(it);
          if (fns.length) {
            rHtml += '<div class="dsm-footnote-box">';
            rHtml += '<strong style="display:block;color:var(--dsm-gold);margin-bottom:4px;">' + esc(tr('Note', 'وضاحت')) + '</strong>';
            fns.forEach(function (fn) {
              rHtml += '<div class="' + (useUr ? 'ae-ur' : '') + '" dir="' + (useUr ? 'rtl' : 'ltr') + '" style="margin-top:4px;line-height:' + (useUr ? '2.05;font-size:clamp(19px, calc(var(--urdu-fs, 24px) * 0.9), 26px)' : '1.55') + ';">' + esc(cleanDash(useUr ? (fn.ur || fn.en) : (fn.en || fn.ur))) + '</div>';
            });
            rHtml += '</div>';
          }

          rHtml += '<div class="dsm-muted" style="font-size:0.76rem;margin-top:8px;">' + esc(srcLbl) + '</div>';

          rHtml += '<div class="dsm-row-between" style="margin-top:8px;">';
          rHtml += '<div class="dsm-row" style="gap:6px;flex-wrap:wrap;">';
          rHtml += '<button type="button" class="dsm-btn dsm-btn-sm" data-qa-lang="' + esc(it.id) + '">' + (useUr ? 'English' : 'اردو میں پڑھیں') + '</button>';
          if (it.aUr && (global.RomanUrduEngine || global.ROMAN_URDU_ENGINE)) {
            rHtml += '<button type="button" class="dsm-btn dsm-btn-sm' + (showRoman ? ' dsm-btn-primary' : '') + '" data-qa-roman="' + esc(it.id) + '">' + esc(tr('Roman Urdu', 'رومن اردو')) + '</button>';
          }
          rHtml += '</div>';
          rHtml += '<div class="dsm-row" style="gap:6px;">';
          rHtml += '<button type="button" class="dsm-icon-btn' + (isBm ? ' is-active' : '') + '" data-qa-bm="' + esc(it.id) + '" aria-label="' + esc(tr('Bookmark ruling', 'مسئلہ محفوظ کریں')) + '">' + (isBm ? ICONS.bookmarkFill : ICONS.bookmark) + '</button>';
          rHtml += '<button type="button" class="dsm-icon-btn" data-qa-copy="' + esc(it.id) + '" aria-label="' + esc(tr('Copy ruling', 'مسئلہ کاپی کریں')) + '">' + ICONS.copy + '</button>';
          rHtml += '</div></div>';
          rHtml += '</div>';
        }
        rHtml += '</article>';
      });

      if (filtered.length > pageLimit) {
        rHtml += '<button type="button" class="dsm-btn" id="dsm-ms-more" style="width:100%;">' +
          esc(tr('Show More Rulings', 'مزید مسائل دیکھیں')) + ' (' + (filtered.length - pageLimit) + ' ' + esc(tr('remaining', 'باقی')) + ')</button>';
      }
      return rHtml;
    }

    function draw() {
      allCatItems = getCatItems();
      var html = '<div class="dsm-wrap">';

      // Compact Editorial World Banner Header
      html += '<div class="dsm-cat-banner">';
      if (catMeta.art) {
        html += '<img src="' + esc(catMeta.art) + '" alt="" aria-hidden="true" loading="lazy" onerror="this.style.display=\'none\'">';
      }
      html += '<div class="dsm-cat-banner-inner">';
      html += '<div class="dsm-row-between" style="gap:10px;">';
      html += '<div style="min-width:0;flex:1;"><strong class="' + (isUr() ? 'ae-ur' : '') + '" style="display:block;font-size:' + (isUr() ? '1.25rem' : '1.02rem') + ';line-height:' + (isUr() ? '1.85' : '1.25') + ';">' + esc(tr(catMeta.en, catMeta.ur)) + '</strong>';
      html += '<div class="' + (isUr() ? 'ae-ur' : '') + '" style="font-size:' + (isUr() ? '0.96rem;line-height:1.85' : '0.78rem;line-height:1.3') + ';opacity:0.88;">' + esc(tr(catMeta.subEn, catMeta.subUr)) + '</div></div>';
      html += '<span id="dsm-ms-count-badge" class="dsm-source-pill" style="background:rgba(242,210,130,0.22);color:#fff4d2;flex-shrink:0;">' + allCatItems.length + ' ' + esc(tr('Rulings', 'مسائل')) + '</span>';
      html += '</div>';
      html += '</div></div>';

      // Filter Chips: All | Fard | Wajib | Sunnah | Visual Steps (Taharat & Salat) + Compact Display Control
      var canShowVisual = !!(catMeta.hasVisual && hasVisibleVisualGuides());
      if (activeFilter === 'visual' && !canShowVisual) {
        activeFilter = 'all';
      }
      var filters = [['all', tr('All', 'سب')]];
      if (catId !== 'aqaaid') {
        filters.push(['Fard', tr('Fard', 'فرض')]);
        filters.push(['Wajib', tr('Wajib', 'واجب')]);
        filters.push(['Sunnah', tr('Sunnah', 'سنت')]);
      }
      if (canShowVisual) filters.push(['visual', tr('Visual Steps', 'تصویری و ترتیب وار')]);

      html += '<div class="dsm-row-between" style="margin-bottom:12px;gap:8px;">';
      html += '<div class="dsm-chips" style="margin-bottom:0;">';
      filters.forEach(function (f) {
        html += '<button type="button" class="dsm-chip' + (activeFilter === f[0] ? ' is-active' : '') + '" data-mf="' + f[0] + '">' + esc(f[1]) + '</button>';
      });
      html += '</div>';
      if (Rec && typeof Rec.buildToolbarControlsHTML === 'function') {
        html += Rec.buildToolbarControlsHTML({ compact: true, hideReciteToggle: true });
      }
      html += '</div>';

      if (activeFilter === 'visual') {
        html += drawVisualSteps();
      } else {
        // Part 1-4 Filter Pills & Chapter Dropdown (when Taleem chapters/parts exist)
        if (availParts.length > 1) {
          html += '<div class="dsm-chips-scroll" style="margin-bottom:8px;">';
          html += '<button type="button" class="dsm-chip' + (partFilter === 0 ? ' is-active' : '') + '" data-part="0" style="min-height:38px;padding:5px 12px;">' + esc(tr('All Parts', 'تمام حصے')) + '</button>';
          availParts.forEach(function (p) {
            html += '<button type="button" class="dsm-chip' + (partFilter === p ? ' is-active' : '') + '" data-part="' + p + '" style="min-height:38px;padding:5px 12px;">' + esc(tr('Part ' + p, 'حصہ ' + p)) + '</button>';
          });
          html += '</div>';
        }
        var scopedChapters = partFilter > 0
          ? (function () {
              var out = [], scSeen = {};
              allCatItems.forEach(function (it) {
                if (it.part !== partFilter) return;
                var ck = it.chapterEn || '';
                if (ck && !scSeen[ck]) {
                  scSeen[ck] = true;
                  out.push({ en: it.chapterEn, ur: it.chapterUr || it.chapterEn });
                }
              });
              return out;
            })()
          : availChapters;
        if (scopedChapters.length > 1) {
          html += '<select id="dsm-ch-select" class="dsm-select" style="margin-bottom:10px;min-height:44px;" aria-label="' + esc(tr('Filter by Chapter', 'باب منتخب کریں')) + '">';
          html += '<option value="">' + esc(tr('All Chapters (' + scopedChapters.length + ')', 'تمام ابواب (' + scopedChapters.length + ')')) + '</option>';
          scopedChapters.forEach(function (ch) {
            html += '<option value="' + esc(ch.en) + '"' + (chapterFilter === ch.en ? ' selected' : '') + '>' + esc(tr(ch.en, ch.ur)) + '</option>';
          });
          html += '</select>';
        }

        // In-category search
        html += '<div class="dsm-search-box">';
        html += '<span style="color:var(--dsm-muted);display:inline-flex">' + ICONS.search + '</span>';
        html += '<input id="dsm-cat-q" class="dsm-search-input" type="search" value="' + esc(innerQ) + '" placeholder="' + esc(tr('Filter in ' + catMeta.en + '...', catMeta.ur + ' میں تلاش کریں...')) + '">';
        html += '<button type="button" id="dsm-cat-clr" class="dsm-clear-btn" aria-label="' + esc(tr('Clear', 'صاف کریں')) + '"' + (innerQ ? '' : ' hidden') + '>✕</button>';
        html += '</div>';
        html += '<div id="dsm-cat-results">' + renderCatResultsHtml() + '</div>';
      }

      html += '</div>';
      root.innerHTML = html;

      root.querySelectorAll('[data-mf]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          activeFilter = b.getAttribute('data-mf');
          pageLimit = 30;
          draw();
        });
      });
      root.querySelectorAll('[data-part]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(8);
          partFilter = parseInt(b.getAttribute('data-part'), 10) || 0;
          chapterFilter = '';
          pageLimit = 30;
          draw();
        });
      });
      var chSel = root.querySelector('#dsm-ch-select');
      if (chSel) chSel.addEventListener('change', function () {
        chapterFilter = chSel.value;
        pageLimit = 30;
        updateCatResults();
      });

      var catResEl = root.querySelector('#dsm-cat-results');
      var cClr = root.querySelector('#dsm-cat-clr');
      var cq = root.querySelector('#dsm-cat-q');
      function updateCatResults() {
        if (cClr) cClr.hidden = !innerQ;
        if (catResEl) catResEl.innerHTML = renderCatResultsHtml();
      }
      if (cq) cq.addEventListener('input', function () { innerQ = cq.value; updateCatResults(); });
      if (cClr) cClr.addEventListener('click', function () {
        innerQ = '';
        if (cq) { cq.value = ''; cq.focus(); }
        updateCatResults();
      });

      if (catResEl) {
        catResEl.addEventListener('click', function (ev) {
          var visPlay = ev.target.closest('[data-vis-play]');
          if (visPlay) {
            haptic(10);
            playArabicSnippet(
              visPlay.getAttribute('data-vis-play'),
              visPlay.getAttribute('data-vis-ar'),
              visPlay.getAttribute('data-vis-lbl'),
              '',
              function () { if (!disposed && document.body.contains(root)) updateCatResults(); }
            );
            return;
          }
          var goHubBtn = ev.target.closest('#dsm-ms-go-hub');
          if (goHubBtn) {
            haptic(8);
            navigate('masaail');
            return;
          }
          var moreBtn = ev.target.closest('#dsm-ms-more');
          if (moreBtn) { pageLimit += 30; updateCatResults(); return; }
          var tgl = ev.target.closest('[data-toggle-qa]');
          if (tgl) {
            var id = tgl.getAttribute('data-toggle-qa');
            openCards[id] = !openCards[id];
            updateCatResults();
            return;
          }
          var lng = ev.target.closest('[data-qa-lang]');
          if (lng) {
            haptic(8);
            var lid = lng.getAttribute('data-qa-lang');
            var cur = langOverride[lid] || (isUr() ? 'ur' : 'en');
            langOverride[lid] = cur === 'ur' ? 'en' : 'ur';
            updateCatResults();
            return;
          }
          var rom = ev.target.closest('[data-qa-roman]');
          if (rom) {
            haptic(8);
            var rid = rom.getAttribute('data-qa-roman');
            romanOpen[rid] = !romanOpen[rid];
            updateCatResults();
            return;
          }
          var bm = ev.target.closest('[data-qa-bm]');
          if (bm) {
            haptic(12);
            var bid = bm.getAttribute('data-qa-bm');
            var idx = st.masaail.bookmarks.indexOf(bid);
            if (idx === -1) { st.masaail.bookmarks.push(bid); toast(tr('Ruling saved', 'مسئلہ محفوظ ہو گیا')); }
            else { st.masaail.bookmarks.splice(idx, 1); toast(tr('Bookmark removed', 'بک مارک ہٹا دیا گیا')); }
            saveState();
            updateCatResults();
            if (catId === 'saved') {
              var badgeEl = root.querySelector('#dsm-ms-count-badge');
              if (badgeEl) badgeEl.textContent = allCatItems.length + ' ' + tr('Rulings', 'مسائل');
            }
            return;
          }
          var cp = ev.target.closest('[data-qa-copy]');
          if (cp) {
            haptic(10);
            var cid = cp.getAttribute('data-qa-copy');
            var found = allCatItems.filter(function (x) { return x.id === cid; })[0];
            if (found) {
              var useUr = (langOverride[cid] || (isUr() ? 'ur' : 'en')) === 'ur';
              var txt = [useUr ? found.qUr : found.qEn, useUr ? found.aUr : found.aEn, useUr ? (found.sourceUr || found.source) : found.source].filter(Boolean).join('\n\n');
              copyPlain(txt, tr('Ruling copied', 'مسئلہ کاپی ہو گیا'));
            }
          }
        });
      }

      // Visual Steps Qari Audio & 51 Sunnahs handlers
      root.querySelectorAll('[data-vis-play]').forEach(function (b) {
        if (catResEl && catResEl.contains(b)) return;
        b.addEventListener('click', function () {
          haptic(10);
          playArabicSnippet(
            b.getAttribute('data-vis-play'),
            b.getAttribute('data-vis-ar'),
            b.getAttribute('data-vis-lbl'),
            '',
            function () { if (!disposed && document.body.contains(root)) draw(); }
          );
        });
      });
      root.querySelectorAll('[data-sg]').forEach(function (b) {
        b.addEventListener('click', function () { haptic(8); sunnahStage = b.getAttribute('data-sg'); draw(); });
      });
      root.querySelectorAll('[data-toggle-s51]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(12);
          var n = b.getAttribute('data-toggle-s51');
          st.sunnahsDone[n] = !st.sunnahsDone[n];
          saveState();
          draw();
        });
      });
    }

    draw();
    return function () { runCleanups(); };
  }

  // =========================================================================
  // 8. REGISTER ALL VIEWS & PRODUCT SHEETS WITH window.AE
  // =========================================================================

  function registerAll() {
    AE = global.AE || AE;
    if (!AE || typeof AE.registerView !== 'function') return;

    function regView(route, fn) {
      AE.registerView(route, function (a, b) {
        _activeDsmRoute = route;
        return fn(a, b);
      });
    }

    if (!global.__aeDsmRouteBound) {
      global.__aeDsmRouteBound = true;
      document.addEventListener('ae:route', function (ev) {
        var r = ev && ev.detail ? ev.detail.route : '';
        if (_activeDsmRoute && r !== _activeDsmRoute) {
          runCleanups();
          stopAnyAudio();
          _activeDsmRoute = '';
        }
      });
    }

    // Product 4: Masnoon Duas
    regView('duas', renderDuasHub);
    regView('duas-cat', renderDuasCat);

    // Product 5: Salat
    regView('salat', renderSalatHub);
    regView('salat-timings', renderSalatTimings);
    regView('salat-inflight', renderSalatInflight);
    regView('salat-qibla', renderSalatQibla);
    regView('salat-masjid', renderSalatMasjid);
    regView('salat-hijri', renderSalatHijri);
    regView('salat-qaza', renderSalatQaza);

    // Product 6: Masaail
    regView('masaail', renderMasaailHub);
    regView('masaail-cat', renderMasaailCat);

    // Contextual Product Sheets (Duas, Masaail & Salat)
    if (typeof AE.registerProductSheet === 'function') {
      AE.registerProductSheet('duas', function () {
        if (global.AERecitation && typeof global.AERecitation.openSettingsSheet === 'function') {
          global.AERecitation.openSettingsSheet();
        }
      });
      AE.registerProductSheet('masaail', function () {
        if (global.AERecitation && typeof global.AERecitation.openSettingsSheet === 'function') {
          global.AERecitation.openSettingsSheet();
        }
      });
      AE.registerProductSheet('salat', function (bodyEl) {
        renderSalatSettingsSheet(bodyEl);
      });
    }

    // Provide fallback getNextPrayerSummary if shell hasn't defined one
    if (typeof AE.getNextPrayerSummary !== 'function') {
      AE.getNextPrayerSummary = function () {
        var info = computeTodayLive();
        if (!info || !info.live) return null;
        return {
          current: info.live.currentPrayer,
          next: info.live.nextPrayer,
          nextTime: formatMsInTz(info.live.nextMs, info.city.tz, info.sl.format24),
          remainingStr: formatDurationHM(info.live.remainingMs),
          city: info.city.name,
          madhab: info.sl.madhab,
          hijri: formatHijriStr(new Date(), info.sl.hijriOffset)
        };
      };
    }
  }

  registerAll();
})(typeof window !== 'undefined' ? window : globalThis);
