/* ==========================================================================
   Al-Ehsan Islamic Sanctuary - Products 4, 5 & 6 Module
   Product 4: Masnoon Duas ('duas', 'duas-cat')
   Product 5: Salat ('salat', 'salat-timings', 'salat-inflight', 'salat-qibla',
                     'salat-masjid', 'salat-hijri', 'salat-qaza')
   Product 6: Masaail ('masaail', 'masaail-cat')
   100% Offline | Zero External Dependencies | Strict Hanafi Dual-Madd
   ========================================================================== */
(function (global) {
  'use strict';

  var AE = global.AE || {};
  var Astro = global.MQSalahAstro || null;
  var Cities = global.MQCities || null;
  var Airports = global.MQAirports || null;

  // =========================================================================
  // 1. DEFENSIVE HELPERS & STATE INITIALIZATION
  // =========================================================================

  var _activeCleanups = [];
  var _activeDsmRoute = '';
  var _qazaSessionUnlocked = false;
  var _fallbackAudio = null;
  var _audioPlayingId = null;
  var _loadedTopicCache = {};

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
      if (titleEl) titleEl.textContent = cleanDash(title);
      bodyEl.innerHTML = html;
      overlay.hidden = false;
      wrappedMount(bodyEl);
    }
  }

  function closeSheet() {
    if (AE && typeof AE.closeSheet === 'function') {
      try { AE.closeSheet(); return; } catch (_) {}
    }
    var overlay = document.getElementById('ae-sheet-overlay');
    if (overlay) overlay.hidden = true;
  }

  function resolveRenderArgs(arg1, arg2) {
    if (arg1 && arg1.nodeType === 1) return { el: arg1, params: arg2 || {} };
    if (arg2 && arg2.nodeType === 1) return { el: arg2, params: arg1 || {} };
    var el = document.getElementById('ae-main') || document.querySelector('main');
    return { el: el, params: arg1 || {} };
  }

  function loadTopic(slug) {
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
      s.onload = function () {
        var d = (global.TOPIC_DATA && global.TOPIC_DATA[slug]) || null;
        if (d) _loadedTopicCache[slug] = d;
        resolve(d);
      };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
  }

  function stopAnyAudio(forceShell) {
    var hadDsmAudio = _audioPlayingId !== null;
    _audioPlayingId = null;
    if ((hadDsmAudio || forceShell) && AE && typeof AE.stopAudio === 'function') {
      try { AE.stopAudio(); } catch (_) {}
    }
    if (_fallbackAudio) {
      try { _fallbackAudio.pause(); _fallbackAudio.currentTime = 0; } catch (_) {}
    }
    if (global.speechSynthesis && typeof global.speechSynthesis.cancel === 'function') {
      try { global.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  function playDuaAudio(dua, onDone) {
    if (_audioPlayingId === dua.id) {
      stopAnyAudio(true);
      if (onDone) onDone(false);
      return;
    }
    stopAnyAudio(true);
    _audioPlayingId = dua.id;
    var src = dua.audio || '';
    if (src) {
      if (AE && typeof AE.playAudio === 'function') {
        try {
          AE.playAudio(src, cleanDash(dua.titleEn || 'Masnoon Dua'));
          if (onDone) onDone(true);
          return;
        } catch (_) {}
      }
      try {
        if (!_fallbackAudio) _fallbackAudio = new Audio();
        _fallbackAudio.src = src;
        _fallbackAudio.onended = function () {
          _audioPlayingId = null;
          if (onDone) onDone(false);
        };
        _fallbackAudio.onerror = function () {
          _audioPlayingId = null;
          if (onDone) onDone(false);
          toast(tr('Audio unavailable offline', 'آڈیو دستیاب نہیں'));
        };
        var p = _fallbackAudio.play();
        if (p && p.catch) p.catch(function () {});
        if (onDone) onDone(true);
        return;
      } catch (_) {}
    }
    // Graceful offline Web Speech API fallback for Arabic / English recitation
    if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance === 'function') {
      try {
        var utt = new global.SpeechSynthesisUtterance(stripPua(dua.ar || dua.titleEn));
        utt.lang = 'ar-SA';
        utt.rate = 0.85;
        utt.onend = function () {
          _audioPlayingId = null;
          if (onDone) onDone(false);
        };
        utt.onerror = function () {
          _audioPlayingId = null;
          if (onDone) onDone(false);
        };
        global.speechSynthesis.speak(utt);
        if (onDone) onDone(true);
        return;
      } catch (_) {}
    }
    // Final bundled audio gentle fallback
    try {
      if (!_fallbackAudio) _fallbackAudio = new Audio();
      _fallbackAudio.src = 'audio/audio_duwa_guidance.mp3';
      _fallbackAudio.onended = function () { _audioPlayingId = null; if (onDone) onDone(false); };
      var p2 = _fallbackAudio.play();
      if (p2 && p2.catch) p2.catch(function () {});
      if (onDone) onDone(true);
    } catch (_) {
      _audioPlayingId = null;
      toast(tr('Recitation voice unavailable on this device', 'اس ڈیوائس پر صوتی تلاوت دستیاب نہیں'));
      if (onDone) onDone(false);
    }
  }

  function ensureState() {
    if (!AE.state || typeof AE.state !== 'object') AE.state = {};
    var st = AE.state;

    // Unified Salat settings (100% synced with al_ehsan_app.js top-level keys)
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
    if (!st.prayerOffsets || typeof st.prayerOffsets !== 'object') {
      st.prayerOffsets = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
    }
    if (!st.inflight || typeof st.inflight !== 'object') {
      st.inflight = { from: 'LHR', to: 'DXB', altFt: 37000, delayMin: 0 };
    }
    if (typeof st.hijriOffset !== 'number') st.hijriOffset = 0;

    // Unified Duas state (AE.state.duas.bookmarks & AE.state.duas.counts)
    if (!st.duas || typeof st.duas !== 'object') st.duas = { bookmarks: [], counts: {} };
    if (!Array.isArray(st.duas.bookmarks)) st.duas.bookmarks = [];
    if (!st.duas.counts || typeof st.duas.counts !== 'object') st.duas.counts = {};

    // Unified Masaail state (AE.state.masaail.bookmarks)
    if (!st.masaail || typeof st.masaail !== 'object') st.masaail = { bookmarks: [] };
    if (!Array.isArray(st.masaail.bookmarks)) st.masaail.bookmarks = [];

    // Masjids
    if (!Array.isArray(st.masjids)) st.masjids = [];

    // Hijri fastedDays (array in al_ehsan_app.js; migrate map if present)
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
      st.qaza = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0, totalInitial: 0, loggedDays: 0, femaleExemptionDays: 0, pin: '' };
    } else {
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr', 'totalInitial', 'loggedDays', 'femaleExemptionDays'].forEach(function (k) {
        if (typeof st.qaza[k] !== 'number' || !isFinite(st.qaza[k]) || st.qaza[k] < 0) st.qaza[k] = 0;
      });
      if (typeof st.qaza.pin !== 'string') st.qaza.pin = '';
    }

    if (!st.sunnahsDone || typeof st.sunnahsDone !== 'object') st.sunnahsDone = {};
    return st;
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
      hijriOffset: st.hijriOffset || 0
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
      '  --dsm-gold-soft: var(--accent-soft, rgba(15, 82, 73, 0.10));',
      '  --dsm-emerald: var(--accent-emerald, #0f5249);',
      '  --dsm-emerald-soft: var(--emerald-soft, rgba(15, 82, 73, 0.11));',
      '  --dsm-border: var(--border, #c5d1cd);',
      '}',
      '.dsm-wrap, .dsm-wrap * { box-sizing: border-box; }',
      '.dsm-wrap { width: 100%; max-width: 760px; margin: 0 auto; padding: 0 0 28px; color: var(--dsm-text); overflow-x: clip; }',
      '.dsm-wrap .ae-ar { font-family: "AlQuran Neo v5x1", serif !important; direction: rtl; unicode-bidi: isolate; line-height: 2.15; font-weight: 400 !important; }',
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
      '.dsm-chip { min-height: 44px; padding: 8px 14px; border-radius: 999px; border: 1px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); font-size: 0.88rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: background 0.15s, border-color 0.15s, color 0.15s; max-width: 100%; }',
      '.dsm-chip.is-active { background: var(--dsm-emerald); border-color: var(--dsm-emerald); color: #ffffff; }',
      /* Signature 6-Tile Sanctuary Grid (2x3 centered, unified with Home) */
      '.dsm-grid-6, .dsm-tile-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }',
      '.dsm-tile { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 6px; padding: 14px 10px; min-height: 114px; background: var(--dsm-surface); border: 1px solid var(--dsm-border); border-radius: 16px; box-shadow: var(--dsm-shadow); cursor: pointer; color: var(--dsm-text); transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease; width: 100%; min-width: 0; overflow: hidden; }',
      '.dsm-tile:active { transform: scale(0.98); }',
      '.dsm-tile:hover { border-color: var(--dsm-gold); box-shadow: var(--shadow-md, 0 8px 24px rgba(48, 32, 6, 0.10)); transform: translateY(-1px); }',
      '.dsm-tile-icon { width: 44px; height: 44px; border-radius: 13px; background: var(--dsm-gold-soft); color: var(--dsm-gold); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }',
      '.dsm-tile-title { font-size: 0.96rem; font-weight: 700; line-height: 1.25; color: var(--dsm-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; width: 100%; }',
      '.dsm-tile-sub { font-size: 0.78rem; color: var(--dsm-muted); line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; width: 100%; }',
      '.dsm-tile-badge { position: absolute; top: 8px; inset-inline-end: 8px; font-size: 0.68rem; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: var(--dsm-emerald-soft); color: var(--dsm-emerald); }',
      '[data-theme="dark-luxury"] .dsm-tile-badge { color: var(--dsm-gold); }',
      /* Cards & Banners */
      '.dsm-card { background: var(--dsm-surface); border: 1.25px solid var(--dsm-border); border-radius: var(--dsm-radius); padding: 16px; box-shadow: var(--dsm-shadow); margin-bottom: 12px; max-width: 100%; min-width: 0; }',
      '.dsm-banner-emerald { background: linear-gradient(135deg, #0b5c47 0%, #073d30 100%); color: #f6f3ea; border-radius: var(--dsm-radius); padding: 14px 16px; margin-bottom: 14px; border: 1px solid rgba(217, 181, 97, 0.35); box-shadow: var(--dsm-shadow); }',
      '.dsm-banner-emerald .dsm-banner-sub { color: rgba(246, 243, 234, 0.82); font-size: 0.84rem; }',
      '.dsm-banner-emerald .dsm-banner-gold { color: #f0cf7d; font-weight: 700; }',
      /* Buttons */
      '.dsm-btn { min-height: 48px; padding: 10px 16px; border-radius: 14px; border: 1.25px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); font-size: 0.92rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px; text-decoration: none; max-width: 100%; }',
      '.dsm-btn-primary { background: var(--dsm-emerald); border-color: var(--dsm-emerald); color: #ffffff; }',
      '.dsm-btn-gold { background: var(--dsm-gold); border-color: var(--dsm-gold); color: #16140d; }',
      '.dsm-btn-sm { min-height: 44px; padding: 8px 12px; font-size: 0.84rem; border-radius: 12px; }',
      '.dsm-icon-btn { min-width: 48px; min-height: 48px; border-radius: 14px; border: 1px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }',
      '.dsm-icon-btn.is-active { background: var(--dsm-gold-soft); border-color: var(--dsm-gold); color: var(--dsm-gold); }',
      /* Dua Reader */
      '.dsm-dua-card { background: var(--dsm-surface); border: 1.5px solid var(--dsm-border); border-radius: 22px; padding: 20px 18px; box-shadow: var(--dsm-shadow); margin-bottom: 14px; touch-action: pan-y; transition: transform 0.18s ease, opacity 0.18s ease; }',
      '.dsm-dua-ar { font-size: clamp(1.55rem, 5vw, 2.05rem); text-align: center; color: var(--dsm-text); padding: 16px 8px; margin: 10px 0 12px; background: var(--dsm-surface-2); border-radius: 16px; border: 1px solid var(--dsm-border); overflow-wrap: break-word; }',
      '.dsm-dua-tr { font-style: italic; color: var(--dsm-muted); font-size: 0.94rem; line-height: 1.55; margin: 0 0 12px; }',
      '.dsm-dua-en { font-size: 0.98rem; line-height: 1.65; color: var(--dsm-text); margin: 0 0 12px; }',
      '.dsm-dua-ur { font-size: 1.32rem; color: var(--dsm-text); margin: 0 0 12px; text-align: right; }',
      '.dsm-source-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; background: var(--dsm-gold-soft); color: var(--dsm-gold); font-size: 0.78rem; font-weight: 700; max-width: 100%; }',
      '.dsm-dua-bar { display: grid; grid-template-columns: auto 1fr auto auto; gap: 8px; margin-top: 14px; align-items: center; }',
      '.dsm-dua-bar .dsm-btn { white-space: nowrap; padding: 8px 10px; font-size: 0.84rem; min-height: 48px; min-width: 0; gap: 5px; }',
      '@media (max-width: 375px) { .dsm-dua-bar { gap: 5px; } .dsm-dua-bar .dsm-btn { padding: 8px 8px; font-size: 0.8rem; } }',
      '.dsm-count-pill { background: var(--dsm-emerald-soft); border-color: var(--dsm-emerald); color: var(--dsm-emerald); font-weight: 700; }',
      '[data-theme="dark-luxury"] .dsm-count-pill { color: #7ee3be; border-color: #29c79b; }',
      '.dsm-count-pill.is-done { background: var(--dsm-emerald); color: #ffffff; }',
      '.dsm-lang-toggle-pill { min-height: 36px; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--dsm-border); background: var(--dsm-surface-2); color: var(--dsm-text); font-size: 0.76rem; font-weight: 700; cursor: pointer; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; }',
      '.dsm-lang-toggle-pill.is-active { background: var(--dsm-gold-soft); border-color: var(--dsm-gold); color: var(--dsm-gold); }',
      /* Search Result List */
      '.dsm-result-item { width: 100%; text-align: start; display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border-radius: 14px; border: 1px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); cursor: pointer; margin-bottom: 8px; }',
      '.dsm-result-item:hover { border-color: var(--dsm-gold); }',
      /* Salat Solar Arc Hero */
      '.dsm-solar-hero { background: linear-gradient(155deg, #102b36 0%, #164446 48%, #2c3e42 100%); color: #f8f5ec; border-radius: 22px; padding: 18px 16px; margin-bottom: 14px; border: 1px solid rgba(217, 181, 97, 0.34); position: relative; overflow: hidden; }',
      '.dsm-solar-countdown { font-size: 1.75rem; font-weight: 800; letter-spacing: 0.02em; color: #f2d282; font-variant-numeric: tabular-nums; }',
      '.dsm-prayer-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; min-height: 58px; border-radius: 15px; background: var(--dsm-surface); border: 1.25px solid var(--dsm-border); margin-bottom: 8px; transition: border-color 0.15s; }',
      '.dsm-prayer-row.is-past { opacity: 0.56; }',
      '.dsm-prayer-row.is-current { border: 2px solid var(--dsm-gold); background: var(--dsm-gold-soft); opacity: 1; }',
      '.dsm-prayer-time { font-size: 1.05rem; font-weight: 700; font-variant-numeric: tabular-nums; }',
      '.dsm-now-tag { font-size: 0.7rem; font-weight: 800; padding: 2px 7px; border-radius: 999px; background: var(--dsm-gold); color: #16140d; text-transform: uppercase; }',
      /* In-Flight */
      '.dsm-route-hero { background: linear-gradient(150deg, #0b1c26 0%, #10323f 100%); color: #f5f2e8; border-radius: 20px; padding: 16px; margin-bottom: 12px; border: 1px solid rgba(217, 181, 97, 0.3); }',
      '.dsm-triple-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: 8px; }',
      '.dsm-triple-cell { background: var(--dsm-surface-2); border-radius: 10px; padding: 7px 6px; text-align: center; min-width: 0; }',
      '.dsm-triple-lbl { font-size: 0.68rem; color: var(--dsm-muted); text-transform: uppercase; letter-spacing: 0.03em; }',
      '.dsm-triple-val { font-size: 0.9rem; font-weight: 700; font-variant-numeric: tabular-nums; }',
      /* Qibla Dial */
      '.dsm-qibla-stage { background: radial-gradient(circle at center, #112a2e 0%, #071316 100%); color: #f6f3ea; border-radius: 24px; padding: 18px 14px; text-align: center; border: 1.5px solid rgba(217, 181, 97, 0.35); margin-bottom: 12px; }',
      '.dsm-qibla-aligned { background: rgba(29, 154, 121, 0.22); border: 1.5px solid #29c79b; color: #9cf5da; padding: 8px 14px; border-radius: 999px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; margin-bottom: 10px; }',
      '.dsm-qibla-svg { width: min(270px, 78vw); height: min(270px, 78vw); display: block; margin: 4px auto; }',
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
      '.dsm-qaza-card { background: var(--dsm-surface); border: 1.25px solid var(--dsm-border); border-radius: 16px; padding: 12px; display: flex; flex-direction: column; align-items: center; gap: 8px; }',
      '.dsm-qaza-num { font-size: 1.5rem; font-weight: 800; font-variant-numeric: tabular-nums; color: var(--dsm-text); }',
      '.dsm-qz-mini-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: 10px; }',
      '.dsm-qz-mini-btn { min-height: 44px; padding: 6px 8px; border-radius: 12px; border: 1px solid var(--dsm-border); background: var(--dsm-surface-2); color: var(--dsm-text); font-size: 0.8rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px; white-space: nowrap; }',
      /* Masaail Hukm Badges */
      '.dsm-hukm { font-size: 0.7rem; font-weight: 800; padding: 3px 9px; border-radius: 999px; letter-spacing: 0.04em; text-transform: uppercase; display: inline-flex; align-items: center; }',
      '.dsm-hukm-fard { background: var(--dsm-emerald-soft); color: var(--dsm-emerald); border: 1px solid var(--dsm-border); }',
      '[data-theme="dark-luxury"] .dsm-hukm-fard { color: #7ee3be; border-color: rgba(41, 199, 155, 0.4); }',
      '.dsm-hukm-wajib { background: rgba(180, 109, 30, 0.16); color: var(--dsm-amber); border: 1px solid rgba(180, 109, 30, 0.35); }',
      '[data-theme="dark-luxury"] .dsm-hukm-wajib { color: #f5b942; }',
      '.dsm-hukm-sunnah { background: var(--dsm-gold-soft); color: var(--dsm-gold); border: 1px solid var(--dsm-border); }',
      '.dsm-hukm-ruling { background: var(--dsm-surface-2); color: var(--dsm-muted); border: 1px solid var(--dsm-border); }',
      /* Inputs & Selects */
      '.dsm-input, .dsm-select { width: 100%; min-height: 48px; padding: 10px 12px; border-radius: 13px; border: 1.25px solid var(--dsm-border); background: var(--dsm-surface); color: var(--dsm-text); font-size: 0.94rem; }',
      '.dsm-seg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; padding: 4px; background: var(--dsm-surface-2); border-radius: 14px; border: 1px solid var(--dsm-border); }',
      '.dsm-seg button { min-height: 44px; border: 0; border-radius: 10px; background: transparent; color: var(--dsm-muted); font-weight: 700; cursor: pointer; }',
      '.dsm-seg button.is-active { background: var(--dsm-emerald); color: #ffffff; }',
      /* Senior mode safe adjustments */
      'html.senior-mode .dsm-tile { min-height: 136px; padding: 16px 10px; }',
      'html.senior-mode .dsm-tile-title, html.senior-mode .dsm-tile-sub { white-space: normal; overflow-wrap: break-word; }',
      'html.senior-mode .dsm-dua-bar { grid-template-columns: repeat(2, minmax(0, 1fr)); }'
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
    mosque: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16v-7a8 8 0 0 0-16 0v7Z"/><path d="M12 2v3"/><path d="M9 20v-4a3 3 0 0 1 6 0v4"/><path d="M2 20h20"/></svg>',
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
    play: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    stop: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>'
  };

  function aeIcon(aeKey, fallbackKey) {
    if (AE && AE.icons && AE.icons[aeKey]) return AE.icons[aeKey];
    return ICONS[fallbackKey] || ICONS[aeKey] || '';
  }

  // =========================================================================
  // 4. PRODUCT 4: MASNOON DUAS DATA & VIEWS ('duas', 'duas-cat')
  // =========================================================================

  var DUA_CATEGORIES = [
    { id: 'daily', en: 'Daily Routines', ur: 'روزمرہ کی دعائیں', subEn: 'Waking, Eating, Sleep', subUr: 'جاگنا، کھانا، سونا', icon: 'sun', aeKey: 'daily', topics: ['masnoon-daily-duas'] },
    { id: 'worship', en: 'Worship & Masjid', ur: 'عبادت اور مسجد', subEn: 'Wudu, Adhan, Prayer', subUr: 'وضو، اذان، نماز، حج', icon: 'mosque', aeKey: 'worship', topics: ['wudu-adhan-and-masjid-duas', 'complete-salah-namaz-duas', 'hajj-guide', 'umrah-guide'] },
    { id: 'travel', en: 'Travel & Safar', ur: 'سفر اور سواری', subEn: 'Journey & Returning', subUr: 'سفر، سواری، واپسی', icon: 'travel', aeKey: 'travel', topics: ['masnoon-daily-duas', 'umrah-guide'] },
    { id: 'social', en: 'Social & Home', ur: 'سماجی و مواقع', subEn: 'Sick, Nikah, Greetings', subUr: 'عیادت، نکاح، ملاقات', icon: 'social', aeKey: 'social', topics: ['namaz-e-janazah-and-funeral'] },
    { id: 'protection', en: 'Protection', ur: 'حفاظت و پریشانی', subEn: 'Anxiety, Rain, Relief', subUr: 'پریشانی، بارش، حفاظت', icon: 'shield', aeKey: 'protection', topics: ['hisn-and-protection-duas'] },
    { id: 'misc', en: 'Misc. Duas', ur: 'متفرق دعائیں', subEn: 'Rabbana, Kalimas', subUr: 'ربنا، کلمات، محفوظ', icon: 'spark', aeKey: 'misc', topics: ['forty-rabbana-duas', 'six-kalimas-and-iman'] }
  ];

  var DUA_NEED_CHIPS = [
    { key: 'peace', en: 'Peace', ur: 'سکون', terms: ['peace', 'anxiety', 'calm', 'distress', 'worry', 'grief', 'karimah', 'sakina', 'istighfar', 'hidayat'] },
    { key: 'travel', en: 'Travel', ur: 'سفر', terms: ['travel', 'safar', 'vehicle', 'journey', 'returning', 'riding', 'town', 'home'] },
    { key: 'sleep', en: 'Sleep', ur: 'نیند', terms: ['sleep', 'waking', 'wake', 'night', 'bed', 'morning'] },
    { key: 'healing', en: 'Healing', ur: 'شفا', terms: ['sick', 'heal', 'shifa', 'pain', 'ill', 'health', 'ruqyah', 'cure'] },
    { key: 'protection', en: 'Protection', ur: 'حفاظت', terms: ['protect', 'shield', 'refuge', 'evil', 'harm', 'rain', 'hardship', 'karimah', 'hasbiy'] }
  ];

  // Curated verified Duas with strict Hanafi dual-Madd (U+0653 Muttasil/Lazim, U+06E4 Munfasil, U+0670 Khari Zabar)
  var CURATED_DUAS = [
    // PROTECTION & DISTRESS (Ayat-e-Karimah featured prominently first!)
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
      source: "Sunan Abi Dawud 5088 · Jami' at-Tirmidhi 3388 (3x)",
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
      id: 'cur_dua_hidayat',
      cat: 'protection',
      tags: 'peace guidance hidayat piety purity protection audio',
      titleEn: 'Dua-e-Hidayat (Guidance, Piety & Contentment)',
      titleUr: 'دعائے ہدایت، تقویٰ، پاکدامنی اور استغناء',
      ar: 'اَللّٰهُمَّ إِنِّيْۤ أَسْأَلُكَ الْهُدٰى وَالتُّقٰى وَالْعَفَافَ وَالْغِنٰى',
      tr: "Allahumma inni as'alukal-huda wat-tuqa wal-'afafa wal-ghina.",
      en: 'O Allah, I ask You for guidance, piety, chastity, and self-sufficiency.',
      ur: 'اے اللہ! میں تجھ سے ہدایت، تقویٰ، پاکدامنی اور بے نیازی (قناعت) مانگتا ہوں۔',
      source: 'Sahih Muslim 2721 (Bundled Audio)',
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
      repeat: 1,
      audio: 'audio/tasmiyah.mp3'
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

    // TRAVEL & MOVEMENT
    {
      id: 'cur_travel_safar',
      cat: 'travel',
      tags: 'travel safar journey vehicle riding flight car plane',
      titleEn: 'Dua for Travel & Riding a Vehicle (Safar)',
      titleUr: 'سفر اور سواری پر بیٹھنے کی مسنون دعا',
      ar: 'سُبْحَانَ الَّذِيْ سَخَّرَ لَنَا هٰذَا وَمَا كُنَّا لَهٗ مُقْرِنِيْنَ، وَإِنَّاۤ إِلٰى رَبِّنَا لَمُنْقَلِبُوْنَ ۝ اَللّٰهُمَّ إِنَّا نَسْأَلُكَ فِيْ سَفَرِنَا هٰذَا الْبِرَّ وَالتَّقْوٰى، وَمِنَ الْعَمَلِ مَا تَرْضٰى، اَللّٰهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هٰذَا وَاطْوِ عَنَّا بُعْدَهٗ',
      tr: "Subhanalladhi sakhkhara lana hadha wa ma kunna lahu muqrinin, wa inna ila Rabbina lamunqalibun. Allahumma inna nas'aluka fi safarina hadhal-birra wat-taqwa wa minal-'amali ma tarda, Allahumma hawwin 'alayna safarana hadha watwi 'anna bu'dah.",
      en: 'Glory be to Him Who subjected this to us, and we could never have subdued it ourselves; and indeed to our Lord we shall return. O Allah, we ask You in this journey for righteousness, piety, and deeds that please You. O Allah, make this journey easy for us and fold up its distance for us.',
      ur: 'پاک ہے وہ ذات جس نے اس سواری کو ہمارے قابو میں کر دیا ورنہ ہم اسے قابو کرنے والے نہ تھے، اور بے شک ہم اپنے رب کی طرف لوٹنے والے ہیں۔ اے اللہ! ہم تجھ سے اس سفر میں نیکی، تقویٰ اور تیرے پسندیدہ عمل کا سوال کرتے ہیں، اے اللہ یہ سفر ہم پر آسان فرما اور اس کی مسافت سمیٹ دے۔',
      source: 'Sahih Muslim 1342 · Surah Az-Zukhruf 43:13-14',
      repeat: 1
    },
    {
      id: 'cur_travel_return',
      cat: 'travel',
      tags: 'travel returning journey home safar',
      titleEn: 'Returning From a Journey',
      titleUr: 'سفر سے واپسی کی دعا',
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
      tags: 'travel stop hotel destination protection safar',
      titleEn: 'Arriving at a New Place or Stopover',
      titleUr: 'سفر میں کسی منزل یا نئی جگہ اترنے کی دعا',
      ar: 'أَعُوْذُ بِكَلِمَاتِ اللّٰهِ التَّآمَّاتِ مِنْ شَرِّ مَا خَلَقَ',
      tr: "A'udhu bi-kalimatillahit-tammati min sharri ma khalaq.",
      en: 'I seek refuge in the Perfect Words of Allah from the evil of what He has created.',
      ur: 'میں اللہ کے کامل کلمات کی پناہ مانگتا ہوں ہر اس چیز کے شر سے جو اس نے پیدا کی۔',
      source: 'Sahih Muslim 2708 (Nothing will harm until departing)',
      repeat: 3
    },
    {
      id: 'cur_travel_farewell',
      cat: 'travel',
      tags: 'travel farewell goodbye family protection safar',
      titleEn: 'Bidding Farewell to a Traveler',
      titleUr: 'مسافر کو رخصت کرتے وقت کی دعا',
      ar: 'أَسْتَوْدِعُ اللّٰهَ دِيْنَكَ وَأَمَانَتَكَ وَخَوَاتِيْمَ عَمَلِكَ',
      tr: "Astawdi'ullaha dinaka wa amanataka wa khawatima 'amalik.",
      en: 'I entrust your faith, your trusts, and the final outcomes of your deeds to Allah.',
      ur: 'میں تمہارے دین، تمہاری امانت اور تمہارے اعمال کے انجام کو اللہ کے سپرد کرتا ہوں۔',
      source: "Sunan Abi Dawud 2600 · Jami' at-Tirmidhi 3443",
      repeat: 1
    },

    // SOCIAL & MILESTONES
    {
      id: 'cur_visit_sick',
      cat: 'social',
      tags: 'sick healing shifa visit illness health',
      titleEn: 'Visiting the Sick (7x for Healing)',
      titleUr: 'مریض کی عیادت اور شفا کی دعا (۷ مرتبہ)',
      ar: 'أَسْأَلُ اللّٰهَ الْعَظِيْمَ رَبَّ الْعَرْشِ الْعَظِيْمِ أَنْ يَّشْفِيَكَ',
      tr: "As'alullahal-'Azim Rabbal-'Arshil-'Azim an yashfiyak.",
      en: 'I ask Allah the Almighty, Lord of the Mighty Throne, to heal you.',
      ur: 'میں عظمت والے اللہ، عرشِ عظیم کے رب سے سوال کرتا ہوں کہ وہ تجھے شفا عطا فرمائے۔',
      source: "Sunan Abi Dawud 3106 · Jami' at-Tirmidhi 2083 (7x)",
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

  function inferAudioForDua(d) {
    if (d.audio) return d.audio;
    var t = ((d.titleEn || '') + ' ' + (d.id || '')).toLowerCase();
    if (t.indexOf('hidayat') !== -1 || t.indexOf('guidance') !== -1) return 'audio/audio_duwa_guidance.mp3';
    if (t.indexOf('durood') !== -1) return 'audio/durood_ibrahimi.mp3';
    if (t.indexOf("ta'awwudh") !== -1 || t.indexOf("ta'awwuz") !== -1) return 'audio/taawwuz.mp3';
    if (t.indexOf('tasmiyah') !== -1 || t.indexOf('bismillah') !== -1) return 'audio/tasmiyah.mp3';
    if (t.indexOf('tasbih (33') !== -1) return 'audio/subhanallah.mp3';
    if (t.indexOf('tahmid (33') !== -1) return 'audio/alhamdulillah.mp3';
    if (t.indexOf('takbir') !== -1 && t.indexOf('tashriq') === -1) return 'audio/allahu_akbar.mp3';
    return '';
  }

  function buildAllDuas() {
    if (_allDuasCache) return _allDuasCache;
    var list = [];
    var seenAr = {};

    function normAr(a) {
      return String(a || '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s۝•،۔]/g, '').slice(0, 32);
    }

    CURATED_DUAS.forEach(function (d) {
      var item = Object.assign({}, d);
      item.audio = inferAudioForDua(item);
      list.push(item);
      var k = normAr(item.ar);
      if (k) seenAr[k] = true;
    });

    var td = Array.isArray(global.TALEEM_DUAS) ? global.TALEEM_DUAS : [];
    for (var i = 0; i < td.length; i++) {
      var raw = td[i];
      if (!raw || !raw.ar) continue;
      var k2 = normAr(raw.ar);
      if (k2 && seenAr[k2]) continue;
      if (k2) seenAr[k2] = true;
      var cat = classifyTaleemDua(raw);
      var item2 = {
        id: raw.id || ('td_' + i),
        cat: cat,
        tags: ((raw.titleEn || '') + ' ' + (raw.catEn || '') + ' ' + (raw.enTr || '')).toLowerCase(),
        titleEn: cleanDash(raw.titleEn || 'Masnoon Dua'),
        titleUr: cleanDash(raw.titleUr || raw.titleEn || ''),
        ar: cleanDash(raw.ar),
        tr: cleanDash(raw.transliteration || ''),
        en: cleanDash(raw.enTr || ''),
        ur: cleanDash(raw.urTr || ''),
        source: 'Taleem-ul-Islam · Part ' + (raw.part || 1) + (raw.bookPage ? (' (p. ' + raw.bookPage + ')') : ''),
        repeat: /33/.test(raw.titleEn || '') ? 33 : 1
      };
      item2.audio = inferAudioForDua(item2);
      list.push(item2);
    }

    _allDuasCache = list;
    return list;
  }

  function mergeTopicIntoDuas(topicData, targetCat) {
    if (!topicData || !Array.isArray(topicData.verses)) return 0;
    var list = buildAllDuas();
    var seenIds = {};
    var seenAr = {};
    list.forEach(function (d) {
      seenIds[d.id] = true;
      var k = String(d.ar || '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s۝•،۔]/g, '').slice(0, 32);
      if (k) seenAr[k] = true;
    });
    var added = 0;
    topicData.verses.forEach(function (v, idx) {
      if (!v || !v.arabic) return;
      var id = 'top_' + topicData.slug + '_' + (v.index || idx);
      var k = String(v.arabic || '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s۝•،۔]/g, '').slice(0, 32);
      if (seenIds[id] || (k && seenAr[k])) return;
      seenIds[id] = true;
      if (k) seenAr[k] = true;
      var cat = targetCat;
      var tl = (v.title || '').toLowerCase();
      if (topicData.slug === 'masnoon-daily-duas') {
        if (/travel|safar|vehicle/.test(tl)) cat = 'travel';
        else if (/masjid/.test(tl)) cat = 'worship';
        else if (/sick|market|moon|gathering/.test(tl)) cat = 'social';
        else if (/rain/.test(tl)) cat = 'protection';
        else cat = 'daily';
      }
      var obj = {
        id: id,
        cat: cat,
        tags: ((v.title || '') + ' ' + (topicData.category || '') + ' ' + (v.translation_en || '')).toLowerCase(),
        titleEn: cleanDash(v.title || topicData.title),
        titleUr: cleanDash(v.title_ur || v.title || ''),
        ar: cleanDash(v.arabic),
        tr: cleanDash(v.transliteration || ''),
        en: cleanDash(v.translation_en || ''),
        ur: cleanDash(v.translation_ur || ''),
        source: cleanDash(v.surah_name || topicData.title || 'Verified Sunnah Source'),
        repeat: typeof v.repeat === 'number' && v.repeat > 0 ? v.repeat : 1,
        audio: v.audio_url || ''
      };
      obj.audio = inferAudioForDua(obj);
      list.push(obj);
      added++;
    });
    return added;
  }

  function getDuasForCat(catId) {
    var all = buildAllDuas();
    if (catId === 'saved') {
      var bm = ensureState().duas.bookmarks;
      return all.filter(function (d) { return bm.indexOf(d.id) !== -1; });
    }
    return all.filter(function (d) { return d.cat === catId; });
  }

  function filterDuas(query, chipKey) {
    var all = buildAllDuas();
    var q = (query || '').trim().toLowerCase();
    var chipObj = null;
    if (chipKey) {
      for (var i = 0; i < DUA_NEED_CHIPS.length; i++) {
        if (DUA_NEED_CHIPS[i].key === chipKey) { chipObj = DUA_NEED_CHIPS[i]; break; }
      }
    }
    return all.filter(function (d) {
      var hay = (d.titleEn + ' ' + d.titleUr + ' ' + d.tags + ' ' + d.en + ' ' + d.ur + ' ' + d.tr + ' ' + d.source).toLowerCase();
      var okQ = !q || hay.indexOf(q) !== -1;
      var okC = true;
      if (chipObj) {
        okC = false;
        for (var j = 0; j < chipObj.terms.length; j++) {
          if (hay.indexOf(chipObj.terms[j]) !== -1) { okC = true; break; }
        }
      }
      return okQ && okC;
    });
  }

  // --- View: 'duas' (Product 4 Hub) ---
  function renderDuasHub(arg1, arg2) {
    runCleanups();
    injectStyles();
    ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Masnoon Duas', 'مسنون دعائیں'), { back: 'home', product: 'duas', showSearch: true });

    var activeChip = '';
    var query = '';
    var savedCount = ensureState().duas.bookmarks.length;
    var allDuas = buildAllDuas();
    var counts = {};
    DUA_CATEGORIES.forEach(function (c) { counts[c.id] = 0; });
    allDuas.forEach(function (d) { if (counts[d.cat] !== undefined) counts[d.cat]++; });

    // Mount static shell once so #dsm-dua-q NEVER loses focus on Android WebView IME
    var shellHtml = '<div class="dsm-wrap">';
    shellHtml += '<div class="dsm-search-box">';
    shellHtml += '<span style="color:var(--dsm-muted);display:inline-flex">' + ICONS.search + '</span>';
    shellHtml += '<input id="dsm-dua-q" class="dsm-search-input" type="search" value="" placeholder="' + esc(tr('Need a dua? (Travel, Anxiety...)', 'دعا تلاش کریں (سفر، پریشانی، نیند...)')) + '" aria-label="' + esc(tr('Search Masnoon Duas', 'مسنون دعائیں تلاش کریں')) + '">';
    shellHtml += '<button type="button" id="dsm-dua-clear" class="dsm-clear-btn" aria-label="' + esc(tr('Clear search', 'تلاش صاف کریں')) + '" hidden>✕</button>';
    shellHtml += '</div>';
    shellHtml += '<div id="dsm-dua-chips" class="dsm-chips" role="group" aria-label="' + esc(tr('Filter by need', 'ضرورت کے مطابق')) + '"></div>';
    shellHtml += '<div id="dsm-dua-results"></div>';

    // Signature 6-Tile Sanctuary Grid (2x3 centered)
    shellHtml += '<div class="dsm-grid-6 dsm-tile-grid">';
    DUA_CATEGORIES.forEach(function (c) {
      var extraBadge = c.id === 'misc' && savedCount > 0 ? (counts[c.id] + ' · ★' + savedCount) : counts[c.id];
      shellHtml += '<button type="button" class="dsm-tile" data-dua-cat="' + c.id + '">';
      shellHtml += '<span class="dsm-tile-badge">' + esc(extraBadge) + '</span>';
      shellHtml += '<span class="dsm-tile-icon">' + aeIcon(c.aeKey, c.icon) + '</span>';
      shellHtml += '<span class="dsm-tile-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(tr(c.en, c.ur)) + '</span>';
      shellHtml += '<span class="dsm-tile-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(tr(c.subEn, c.subUr)) + '</span>';
      shellHtml += '</button>';
    });
    shellHtml += '</div>';

    // Quick Ayat-e-Karimah spotlight banner
    shellHtml += '<div class="dsm-card" style="cursor:pointer;" id="dsm-karimah-spotlight" role="button" tabindex="0">';
    shellHtml += '<div class="dsm-row-between" style="margin-bottom:6px;"><span class="dsm-source-pill">' + esc(tr("Protection & Distress · Qur'an 21:87", 'حفاظت و پریشانی · قرآن ۲۱:۸۷')) + '</span><span class="dsm-muted">' + esc(tr('Open →', 'کھولیں ←')) + '</span></div>';
    shellHtml += '<div class="ae-ar" dir="rtl" lang="ar" style="font-size:1.45rem;text-align:center;margin:6px 0;">لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ سُبْحَانَكَ إِنِّيْ كُنْتُ مِنَ الظَّالِمِيْنَ</div>';
    shellHtml += '<div class="dsm-muted" style="text-align:center;">' + esc(tr('Ayat-e-Karimah - Relief from hardship & anxiety', 'آیتِ کریمہ - پریشانی اور مصیبت سے نجات')) + '</div>';
    shellHtml += '</div>';
    shellHtml += '</div>';

    root.innerHTML = shellHtml;

    var qInput = root.querySelector('#dsm-dua-q');
    var clrBtn = root.querySelector('#dsm-dua-clear');
    var chipsBox = root.querySelector('#dsm-dua-chips');
    var resBox = root.querySelector('#dsm-dua-results');

    function updateChips() {
      if (!chipsBox) return;
      var chHtml = '';
      DUA_NEED_CHIPS.forEach(function (ch) {
        chHtml += '<button type="button" class="dsm-chip' + (activeChip === ch.key ? ' is-active' : '') + '" data-chip="' + ch.key + '">' + esc(tr(ch.en, ch.ur)) + '</button>';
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
        matches.slice(0, 14).forEach(function (d) {
          rHtml += '<button type="button" class="dsm-result-item" data-jump-cat="' + esc(d.cat) + '" data-jump-id="' + esc(d.id) + '">';
          rHtml += '<div class="dsm-row-between"><strong style="font-size:0.93rem;">' + esc(tr(d.titleEn, d.titleUr)) + '</strong><span class="dsm-source-pill">' + esc(d.cat) + '</span></div>';
          rHtml += '<div class="ae-ar" dir="rtl" lang="ar" style="font-size:1.15rem;color:var(--dsm-text);text-align:right;width:100%;">' + esc(d.ar.slice(0, 72) + (d.ar.length > 72 ? '...' : '')) + '</div>';
          rHtml += '<div class="dsm-muted" style="font-size:0.8rem;">' + esc(tr(d.en, d.ur).slice(0, 96)) + '</div>';
          rHtml += '</button>';
        });
      }
      rHtml += '</div>';
      resBox.innerHTML = rHtml;
    }

    updateChips();
    updateResults();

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

  // --- View: 'duas-cat' (Product 4 Masnoon Dua Reader) ---
  function renderDuasCat(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;

    var rawCat = (ctx.params && ctx.params.cat) || 'protection';
    var jumpId = (ctx.params && (ctx.params.id || ctx.params.duaId)) || '';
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
    setTopbar(tr(catMeta.en, catMeta.ur), { back: 'duas', product: 'duas', showSearch: false });

    var listOpen = false;
    var savedOnly = (catId === 'saved');
    var showBothLangs = false;
    var activeIndex = 0;

    function getCurrentList() {
      var items = getDuasForCat(savedOnly ? 'saved' : catId);
      if (catId === 'misc' && savedOnly) {
        items = getDuasForCat('saved');
      }
      return items;
    }

    // Jump to requested dua id if provided
    if (jumpId) {
      var initList = getCurrentList();
      for (var i = 0; i < initList.length; i++) {
        if (initList[i].id === jumpId) { activeIndex = i; break; }
      }
    }

    // Enrich asynchronously with bundled offline topic collections
    if (catMeta.topics && catMeta.topics.length) {
      Promise.all(catMeta.topics.map(function (slug) {
        return loadTopic(slug).then(function (data) {
          return mergeTopicIntoDuas(data, catId);
        });
      })).then(function (counts) {
        var added = counts.reduce(function (a, b) { return a + (b || 0); }, 0);
        if (added > 0 && document.body.contains(root)) {
          draw();
        }
      });
    }

    addCleanup(function () { stopAnyAudio(); });

    function draw() {
      var items = getCurrentList();
      if (activeIndex >= items.length) activeIndex = Math.max(0, items.length - 1);
      var dua = items[activeIndex] || null;
      var bmList = st.duas.bookmarks;
      var isBookmarked = dua ? bmList.indexOf(dua.id) !== -1 : false;
      var curCount = dua ? (st.duas.counts[dua.id] || 0) : 0;
      var targetCount = dua ? (dua.repeat || 3) : 3;
      var isPlaying = dua && _audioPlayingId === dua.id;

      var html = '<div class="dsm-wrap">';

      // Top Reader Meta Bar
      html += '<div class="dsm-row-between" style="margin-bottom:12px;">';
      html += '<div class="dsm-row" style="flex-wrap:wrap;">';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-dua-back">← ' + esc(tr('Categories', 'تمام زمرے')) + '</button>';
      html += '<span class="dsm-source-pill">' + (items.length ? (activeIndex + 1) + ' ' + esc(tr('of', 'از')) + ' ' + items.length : '0') + '</span>';
      html += '</div>';
      html += '<div class="dsm-row">';
      if (catId === 'misc' && bmList.length > 0) {
        html += '<button type="button" class="dsm-chip' + (savedOnly ? ' is-active' : '') + '" id="dsm-dua-saved-toggle" style="min-height:42px;padding:6px 12px;">★ ' + esc(tr('Saved', 'محفوظ')) + ' (' + bmList.length + ')</button>';
      }
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-dua-list-toggle" aria-expanded="' + (listOpen ? 'true' : 'false') + '">' + esc(tr('List', 'فہرست')) + (listOpen ? ' ▴' : ' ▾') + '</button>';
      html += '</div>';
      html += '</div>';

      // Quick Jump List Drawer
      if (listOpen && items.length) {
        html += '<div class="dsm-card" style="max-height:260px;overflow-y:auto;padding:10px;margin-bottom:12px;">';
        items.forEach(function (it, idx) {
          var activeCls = idx === activeIndex ? ' style="border-color:var(--dsm-gold);background:var(--dsm-gold-soft);"' : '';
          html += '<button type="button" class="dsm-result-item" data-pick-idx="' + idx + '"' + activeCls + '>';
          html += '<div class="dsm-row-between"><span style="font-weight:700;font-size:0.88rem;">' + (idx + 1) + '. ' + esc(tr(it.titleEn, it.titleUr)) + '</span>';
          if (bmList.indexOf(it.id) !== -1) html += '<span style="color:var(--dsm-gold);">★</span>';
          html += '</div></button>';
        });
        html += '</div>';
      }

      if (!dua) {
        html += '<div class="dsm-card" style="text-align:center;padding:28px 16px;">';
        html += '<p class="dsm-muted">' + esc(tr('No saved Duas yet. Tap the bookmark icon on any Dua to save it here.', 'ابھی کوئی دعا محفوظ نہیں ہے۔ کسی بھی دعا پر بک مارک دبائیں۔')) + '</p>';
        html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-dua-go-hub">' + esc(tr('Browse Masnoon Duas', 'مسنون دعائیں دیکھیں')) + '</button>';
        html += '</div>';
      } else {
        // Spacious WCAG AAA Dua Card
        html += '<article class="dsm-dua-card">';
        html += '<div class="dsm-row-between" style="margin-bottom:10px;">';
        html += '<div class="dsm-row" style="gap:6px;flex-wrap:wrap;">';
        html += '<span class="dsm-source-pill">' + esc(tr(catMeta.en, catMeta.ur)) + '</span>';
        if (dua.en && dua.ur) {
          html += '<button type="button" class="dsm-lang-toggle-pill' + (showBothLangs ? ' is-active' : '') + '" id="dsm-dua-both-lang" aria-pressed="' + (showBothLangs ? 'true' : 'false') + '">EN+اردو</button>';
        }
        html += '</div>';
        html += '<div class="dsm-row">';
        html += '<button type="button" class="dsm-icon-btn' + (isBookmarked ? ' is-active' : '') + '" id="dsm-dua-bm" aria-label="' + esc(tr('Bookmark Dua', 'دعا محفوظ کریں')) + '">' + (isBookmarked ? ICONS.bookmarkFill : ICONS.bookmark) + '</button>';
        html += '<button type="button" class="dsm-icon-btn" id="dsm-dua-copy" aria-label="' + esc(tr('Copy Dua', 'دعا کاپی کریں')) + '">' + ICONS.copy + '</button>';
        html += '</div>';
        html += '</div>';

        if (isUr() && !showBothLangs) {
          html += '<h2 class="dsm-title ae-ur" dir="rtl" lang="ur" style="margin-bottom:6px;font-size:1.3rem;">' + esc(dua.titleUr || dua.titleEn) + '</h2>';
        } else {
          html += '<h2 class="dsm-title" style="margin-bottom:4px;">' + esc(dua.titleEn) + '</h2>';
          if (showBothLangs && dua.titleUr && dua.titleUr !== dua.titleEn) {
            html += '<div class="ae-ur" dir="rtl" lang="ur" style="font-size:1.2rem;color:var(--dsm-muted);margin-bottom:6px;">' + esc(dua.titleUr) + '</div>';
          }
        }

        // Strict Mandatory Arabic Font
        html += '<div class="dsm-dua-ar ae-ar" dir="rtl" lang="ar">' + esc(dua.ar) + '</div>';

        if (dua.tr && (!isUr() || showBothLangs)) {
          html += '<p class="dsm-dua-tr">' + esc(dua.tr) + '</p>';
        }
        if (dua.en && (!isUr() || showBothLangs)) {
          html += '<p class="dsm-dua-en">' + esc(dua.en) + '</p>';
        }
        if (dua.ur && (isUr() || showBothLangs)) {
          html += '<p class="dsm-dua-ur ae-ur" dir="rtl" lang="ur">' + esc(dua.ur) + '</p>';
        }

        html += '<div class="dsm-row-between" style="margin-top:8px;">';
        html += '<span class="dsm-source-pill">' + esc(dua.source || 'Verified Sunnah') + '</span>';
        if (curCount > 0) {
          html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-dua-reset-cnt" style="min-height:38px;padding:4px 10px;">' + esc(tr('Reset Count', 'گنتی ری سیٹ')) + '</button>';
        }
        html += '</div>';

        // Single-Row Bottom Action Bar: Prev | Listen | Repetition Counter | Next
        var doneCls = curCount >= targetCount ? ' is-done' : '';
        html += '<div class="dsm-dua-bar">';
        html += '<button type="button" class="dsm-btn" id="dsm-dua-prev"' + (activeIndex <= 0 ? ' disabled style="opacity:0.45;"' : '') + '>← ' + esc(tr('Prev', 'پچھلی')) + '</button>';
        html += '<button type="button" class="dsm-btn' + (isPlaying ? ' dsm-btn-gold' : '') + '" id="dsm-dua-play">' + (isPlaying ? ICONS.stop + ' ' + esc(tr('Stop', 'روکیں')) : ICONS.play + ' ' + esc(tr('Listen', 'سنیں'))) + '</button>';
        html += '<button type="button" class="dsm-btn dsm-count-pill' + doneCls + '" id="dsm-dua-count" aria-label="' + esc(tr('Tap to count repetition', 'تکرار گنیں')) + '">' + curCount + '/' + targetCount + (curCount >= targetCount ? ' ✓' : '') + '</button>';
        html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-dua-next"' + (activeIndex >= items.length - 1 ? ' disabled style="opacity:0.45;"' : '') + '>' + esc(tr('Next', 'اگلی')) + ' →</button>';
        html += '</div>';

        html += '</article>';
      }

      html += '</div>';
      root.innerHTML = html;

      var backBtn = root.querySelector('#dsm-dua-back');
      if (backBtn) backBtn.addEventListener('click', function () { stopAnyAudio(); navigate('duas'); });
      var goHub = root.querySelector('#dsm-dua-go-hub');
      if (goHub) goHub.addEventListener('click', function () { navigate('duas'); });
      var listTgl = root.querySelector('#dsm-dua-list-toggle');
      if (listTgl) listTgl.addEventListener('click', function () { listOpen = !listOpen; draw(); });
      var savedTgl = root.querySelector('#dsm-dua-saved-toggle');
      if (savedTgl) savedTgl.addEventListener('click', function () { savedOnly = !savedOnly; activeIndex = 0; draw(); });
      var bothLangBtn = root.querySelector('#dsm-dua-both-lang');
      if (bothLangBtn) bothLangBtn.addEventListener('click', function () { haptic(8); showBothLangs = !showBothLangs; draw(); });

      root.querySelectorAll('[data-pick-idx]').forEach(function (b) {
        b.addEventListener('click', function () {
          stopAnyAudio();
          activeIndex = parseInt(b.getAttribute('data-pick-idx'), 10) || 0;
          listOpen = false;
          draw();
        });
      });

      if (dua) {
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
        var cpBtn = root.querySelector('#dsm-dua-copy');
        if (cpBtn) cpBtn.addEventListener('click', function () {
          haptic(10);
          var out = [dua.titleEn, dua.ar, dua.tr, dua.en, dua.ur, dua.source].filter(Boolean).join('\n\n');
          copyPlain(out, tr('Dua copied (PUA-free)', 'دعا کاپی ہو گئی'));
        });
        var prevBtn = root.querySelector('#dsm-dua-prev');
        if (prevBtn) prevBtn.addEventListener('click', function () {
          if (activeIndex > 0) { stopAnyAudio(); activeIndex--; draw(); }
        });
        var nextBtn = root.querySelector('#dsm-dua-next');
        if (nextBtn) nextBtn.addEventListener('click', function () {
          if (activeIndex < items.length - 1) { stopAnyAudio(); activeIndex++; draw(); }
        });
        var playBtn = root.querySelector('#dsm-dua-play');
        if (playBtn) playBtn.addEventListener('click', function () {
          haptic(10);
          playDuaAudio(dua, function () { if (document.body.contains(root)) draw(); });
        });
        var cntBtn = root.querySelector('#dsm-dua-count');
        if (cntBtn) cntBtn.addEventListener('click', function () {
          haptic(15);
          st.duas.counts[dua.id] = (st.duas.counts[dua.id] || 0) + 1;
          saveState();
          if (st.duas.counts[dua.id] === targetCount) {
            toast(tr('Sunnah repetition complete!', 'مسنون تکرار مکمل ہو گئی!'));
          }
          draw();
        });
        var rstBtn = root.querySelector('#dsm-dua-reset-cnt');
        if (rstBtn) rstBtn.addEventListener('click', function () {
          haptic(10);
          st.duas.counts[dua.id] = 0;
          saveState();
          draw();
        });

        // Smooth touch swipe left/right on .dsm-dua-card for Prev/Next Dua
        var duaCardEl = root.querySelector('.dsm-dua-card');
        if (duaCardEl && items.length > 1) {
          var swStartX = 0, swStartY = 0, swDx = 0, swTracking = false, swHorizontal = false;
          duaCardEl.addEventListener('touchstart', function (ev) {
            if (!ev.touches || ev.touches.length !== 1) return;
            var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
            if (tag === 'button' || tag === 'input' || tag === 'select' || tag === 'textarea') return;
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
              if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                swHorizontal = true;
              }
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
                haptic(8);
                stopAnyAudio();
                activeIndex++;
                draw();
                return;
              }
              if (!goNext && activeIndex > 0) {
                haptic(8);
                stopAnyAudio();
                activeIndex--;
                draw();
                return;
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

  function gregorianToHijri(year, month, day, offsetDays) {
    var jdn = gregorianToJdn(year, month, day) + (offsetDays || 0);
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
    return Math.floor((11 * hYear + 3) / 30) + 354 * hYear + 30 * hMonth - Math.floor((hMonth - 1) / 2) + hDay + 1948440 - 385;
  }

  function formatHijriStr(dateObj, offsetDays) {
    var d = dateObj || new Date();
    var h = gregorianToHijri(d.getFullYear(), d.getMonth() + 1, d.getDate(), offsetDays || 0);
    var mName = isUr() ? (HIJRI_MONTHS_UR[h.month] || '') : (HIJRI_MONTHS_EN[h.month] || '');
    return h.day + ' ' + mName + ' ' + h.year + (isUr() ? ' ہجری' : ' AH');
  }

  function getIslamicOccasion(hMonth, hDay) {
    if (hMonth === 1 && hDay === 1) return { en: 'Islamic New Year', ur: 'اسلامی نیا سال' };
    if (hMonth === 1 && hDay === 9) return { en: "Tasu'a (Sunnah Fast)", ur: 'تاسوعاء (مسنون روزہ)' };
    if (hMonth === 1 && hDay === 10) return { en: 'Day of Ashura (Sunnah Fast)', ur: 'یومِ عاشوراء (مسنون روزہ)' };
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
      var suf = h >= 12 ? 'PM' : 'AM';
      var h12 = h % 12 || 12;
      return h12 + ':' + pad2(m) + ' ' + suf;
    } catch (_) {
      var dt = new Date(ms);
      var hh = dt.getHours();
      var mm = dt.getMinutes();
      if (use24) return pad2(hh) + ':' + pad2(mm);
      return ((hh % 12) || 12) + ':' + pad2(mm) + ' ' + (hh >= 12 ? 'PM' : 'AM');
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
    return h > 0 ? (h + 'h ' + m + 'm') : (m + 'm');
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

  // =========================================================================
  // 6. PRODUCT 5: SALAT CONTEXTUAL SHEET & HUB ('salat')
  // =========================================================================

  function renderSalatSettingsSheet(bodyEl) {
    var st = ensureState();
    var cityQ = '';

    function drawSheet(target) {
      if (!target) return;
      var sl = getSalatCfg();
      var methodsObj = (Astro && Astro.METHODS) ? Astro.METHODS : {};
      var methodKeys = Object.keys(methodsObj);
      var curMethodLow = String(sl.method || '').toLowerCase();

      var html = '<div class="dsm-col" style="padding:4px 0 18px;">';

      // Madhab toggle
      html += '<div><div class="dsm-muted" style="margin-bottom:6px;font-weight:700;">' + esc(tr('Asr Juristic School (Madhab)', 'عصر کا فقہی مسلک')) + '</div>';
      html += '<div class="dsm-seg">';
      html += '<button type="button" data-set-madhab="hanafi" class="' + (sl.madhab === 'hanafi' ? 'is-active' : '') + '">' + esc(tr('Hanafi (Standard)', 'حنفی')) + '</button>';
      html += '<button type="button" data-set-madhab="shafi" class="' + (sl.madhab === 'shafi' ? 'is-active' : '') + '">' + esc(tr("Shafi'i / Standard", 'شافعی / جمہور')) + '</button>';
      html += '</div></div>';

      // Time format toggle
      html += '<div><div class="dsm-muted" style="margin-bottom:6px;font-weight:700;">' + esc(tr('Time Format', 'وقت کا انداز')) + '</div>';
      html += '<div class="dsm-seg">';
      html += '<button type="button" data-set-fmt="12h" class="' + (!sl.format24 ? 'is-active' : '') + '">12h (AM / PM)</button>';
      html += '<button type="button" data-set-fmt="24h" class="' + (sl.format24 ? 'is-active' : '') + '">24h (00:00)</button>';
      html += '</div></div>';

      // Calculation Method (14 authorities)
      html += '<div><label for="dsm-sl-method" class="dsm-muted" style="display:block;margin-bottom:6px;font-weight:700;">' + esc(tr('Calculation Authority (14 Global)', 'حساب کا ادارہ')) + '</label>';
      html += '<select id="dsm-sl-method" class="dsm-select">';
      methodKeys.forEach(function (k) {
        var m = methodsObj[k];
        var isSel = k.toLowerCase() === curMethodLow;
        html += '<option value="' + esc(k) + '"' + (isSel ? ' selected' : '') + '>' + esc(m.name + ' (' + m.shortName + ')') + '</option>';
      });
      html += '</select></div>';

      // City Picker (static input + dedicated #dsm-sl-city-results so mobile IME never loses focus)
      var isAndroidApk = !!(global.AndroidBridge);
      html += '<div><div class="dsm-row-between" style="margin-bottom:6px;gap:8px;flex-wrap:wrap;"><span class="dsm-muted" style="font-weight:700;">' + esc(tr('City', 'شہر')) + ': ' + esc(sl.city.name) + '</span>';
      if (isAndroidApk) {
        html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-sl-offline-hint" style="font-size:0.76rem;min-height:38px;padding:4px 10px;">' + ICONS.pin + ' ' + esc(tr('385+ Offline Cities', '۳۸۵+ آف لائن شہر')) + '</button>';
      } else {
        html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-sl-gps">' + ICONS.pin + ' ' + esc(tr('Use GPS', 'جی پی ایس')) + '</button>';
      }
      html += '</div>';
      html += '<input type="search" id="dsm-sl-city-q" class="dsm-input" value="' + esc(cityQ) + '" placeholder="' + esc(tr('Search 385+ offline cities (London, Makkah, Karachi...)', 'شہر تلاش کریں (لندن، مکہ، کراچی...)')) + '">';
      if (isAndroidApk) {
        html += '<div class="dsm-muted" style="font-size:0.76rem;margin-top:4px;">' + esc(tr('Instant offline city picker (no GPS permission required).', 'فوری آف لائن شہر منتخب کریں (جی پی ایس کی ضرورت نہیں)۔')) + '</div>';
      }
      html += '<div id="dsm-sl-city-results" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;"></div>';
      html += '</div>';

      // Per-Prayer Bells
      html += '<div><div class="dsm-muted" style="margin-bottom:6px;font-weight:700;">' + esc(tr('Prayer Alerts (Bells)', 'نماز کی یاددہانی')) + '</div>';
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
        drawSheet(target);
        if (AE && typeof AE.rerender === 'function') {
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
        b.addEventListener('click', function () {
          haptic(10);
          st.madhab = b.getAttribute('data-set-madhab');
          refreshView();
        });
      });
      target.querySelectorAll('[data-set-fmt]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          st.timeFormat = b.getAttribute('data-set-fmt');
          refreshView();
        });
      });
      var mSel = target.querySelector('#dsm-sl-method');
      if (mSel) {
        mSel.addEventListener('change', function () {
          st.calcMethod = mSel.value;
          refreshView();
        });
      }
      var cInp = target.querySelector('#dsm-sl-city-q');
      if (cInp) {
        cInp.addEventListener('input', function () {
          cityQ = cInp.value;
          renderCityResults();
        });
      }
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
      var offlineHintBtn = target.querySelector('#dsm-sl-offline-hint');
      if (offlineHintBtn) {
        offlineHintBtn.addEventListener('click', function () {
          haptic(8);
          if (cInp) { cInp.focus(); }
          toast(tr('Type any city name for instant offline lookup (385+ cities)', 'فوری آف لائن تلاش کے لیے کسی بھی شہر کا نام لکھیں'));
        });
      }
      var gpsBtn = target.querySelector('#dsm-sl-gps');
      if (gpsBtn) {
        gpsBtn.addEventListener('click', function () {
          if (global.AndroidBridge || !navigator.geolocation) {
            if (cInp) cInp.focus();
            toast(tr('Use the instant 385+ offline city search below (no GPS needed)', 'نیچے ۳۸۵+ شہروں کی فوری آف لائن تلاش استعمال کریں'));
            return;
          }
          toast(tr('Locating via GPS...', 'مقام تلاش کیا جا رہا ہے...'));
          navigator.geolocation.getCurrentPosition(function (pos) {
            var lat = pos.coords.latitude, lon = pos.coords.longitude;
            var near = (Cities && Cities.nearest) ? Cities.nearest(lat, lon) : null;
            var tz = (near && near.city && near.city.tz) || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
            st.cityName = near && near.city ? near.city.name : (lat.toFixed(2) + ', ' + lon.toFixed(2));
            st.cityKey = (near && near.city && near.city.key) || 'gps';
            st.cityLat = lat;
            st.cityLon = lon;
            st.cityTz = tz;
            toast(tr('GPS updated: ', 'جی پی ایس مقام: ') + st.cityName);
            refreshView();
          }, function () {
            if (cInp) cInp.focus();
            toast(tr('GPS off - pick your city instantly from 385+ offline cities below', 'جی پی ایس دستیاب نہیں - نیچے آف لائن شہر منتخب کریں'));
          }, { timeout: 8000 });
        });
      }
      target.querySelectorAll('[data-toggle-bell]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          var pk = b.getAttribute('data-toggle-bell');
          st.prayerBells[pk] = !st.prayerBells[pk];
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
    { view: 'salat-inflight', en: 'In-Flight Namaz', ur: 'دورانِ پرواز', subEn: 'Offline Cabin Times', subUr: 'ہوائی سفر کے اوقات', icon: 'travel', aeKey: 'inflight' },
    { view: 'salat-qibla', en: 'Qibla Compass', ur: 'قبلہ کمپاس', subEn: 'Live Celestial Dial', subUr: 'لائیو قبلہ رخ', icon: 'compass', aeKey: 'qibla' },
    { view: 'salat-masjid', en: 'Masjid Near Me', ur: 'قریبی مساجد', subEn: "Nearby & Jumu'ah", subUr: 'مساجد اور جمعہ', icon: 'mosque', aeKey: 'masjid' },
    { view: 'salat-hijri', en: 'Hijri Calendar', ur: 'ہجری کیلنڈر', subEn: 'Fasting & Dates', subUr: 'مسنون روزے اور تاریخ', icon: 'calendar', aeKey: 'hijri' },
    { view: 'salat-qaza', en: 'Qaza-e-Umri', ur: 'قضائے عمری', subEn: 'Private Tracker', subUr: 'قضا نمازوں کا حساب', icon: 'qaza', aeKey: 'qaza' }
  ];

  // --- View: 'salat' (Product 5 Hub) ---
  function renderSalatHub(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Salat', 'نماز و اوقات'), { back: 'home', product: 'salat', showSearch: true });

    function draw() {
      var info = computeTodayLive();
      var sl = getSalatCfg();
      var nextName = info && info.live ? prayerLabel(info.live.nextPrayer) : 'Fajr';
      var nextTime = info && info.live ? formatMsInTz(info.live.nextMs, sl.city.tz, sl.format24) : '--:--';
      var remStr = info && info.live ? formatDurationHM(info.live.remainingMs) : '--';
      var madhabLbl = sl.madhab === 'hanafi' ? tr('Hanafi', 'حنفی') : tr('Shafi', 'شافعی');
      var hijriStr = formatHijriStr(new Date(), sl.hijriOffset);

      var html = '<div class="dsm-wrap">';

      // Compact Emerald Live Countdown Banner
      html += '<div class="dsm-banner-emerald">';
      html += '<div class="dsm-row-between">';
      html += '<div style="min-width:0;flex:1;">';
      html += '<div style="font-size:1.02rem;font-weight:700;">' + esc(tr('Next', 'اگلی نماز')) + ': <span class="dsm-banner-gold">' + esc(nextName) + '</span> · ' + esc(nextTime) + ' (' + esc(tr('in ', '')) + esc(remStr) + (isUr() ? ' باقی' : '') + ')</div>';
      html += '<div class="dsm-banner-sub" style="margin-top:4px;">' + esc(sl.city.name) + ' · ' + esc(madhabLbl) + ' · ' + esc(hijriStr) + '</div>';
      html += '</div>';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-salat-gear" style="background:rgba(255,255,255,0.12);border-color:rgba(240,207,125,0.42);color:#f6f3ea;border-radius:999px;padding:6px 12px;min-height:44px;white-space:nowrap;" aria-label="' + esc(tr('Salat Settings', 'اوقاتِ نماز کی ترتیبات')) + '">' + ICONS.gear + ' <span>' + esc(tr('City', 'شہر')) + '</span></button>';
      html += '</div></div>';

      // Signature 6-Tile Sanctuary Grid (2x3 centered)
      html += '<div class="dsm-grid-6 dsm-tile-grid">';
      SALAT_TILES.forEach(function (t) {
        html += '<button type="button" class="dsm-tile" data-salat-view="' + t.view + '">';
        html += '<span class="dsm-tile-icon">' + aeIcon(t.aeKey, t.icon) + '</span>';
        html += '<span class="dsm-tile-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(tr(t.en, t.ur)) + '</span>';
        html += '<span class="dsm-tile-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(tr(t.subEn, t.subUr)) + '</span>';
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
    var timer = setInterval(function () {
      if (!root || !document.body.contains(root) || root.dataset.route !== 'salat') {
        clearInterval(timer);
        return;
      }
      draw();
    }, 30000);
    addCleanup(function () { clearInterval(timer); });
    return function () { runCleanups(); };
  }

  // --- View: 'salat-timings' (Plate 10 Right - Pillars-Inspired) ---
  function exportMonthlyIcs() {
    if (!Astro) { toast(tr('Astronomical engine unavailable', 'انجن دستیاب نہیں')); return; }
    var sl = getSalatCfg();
    var c = sl.city;
    var sched = Astro.computePrayerSchedule(new Date(), 30, c.lat, c.lon, {
      timeZone: c.tz, method: sl.method, madhab: sl.madhab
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
        lines.push('DESCRIPTION:Calculated offline by Al-Ehsan (' + sl.method + ', ' + sl.madhab + ')');
        lines.push('END:VEVENT');
      });
    });
    lines.push('END:VCALENDAR');
    var icsText = lines.join('\r\n');
    var filename = 'al-ehsan-salat-' + c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-30days.ics';
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.exportCalendarIcs === 'function') {
        global.AndroidBridge.exportCalendarIcs(icsText, filename);
        toast(tr('Monthly 30-day .ics calendar exported!', '۳۰ دن کا کیلنڈر ایکسپورٹ ہو گیا!'));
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
      toast(tr('Monthly 30-day .ics calendar exported!', '۳۰ دن کا کیلنڈر ڈاؤن لوڈ ہو گیا!'));
    } catch (_) {
      copyPlain(icsText, tr('ICS copied to clipboard', 'کیلنڈر کاپی ہو گیا'));
    }
  }

  function renderSalatTimings(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Prayer Timings', 'اوقاتِ نماز'), { back: 'salat', product: 'salat', showSearch: false });

    var showExtra = false;

    function buildSolarArcSvg(progress) {
      var p = Math.max(0, Math.min(1, progress || 0));
      var angle = Math.PI * (1 - p);
      var cx = 140, cy = 76, r = 60;
      var sx = (cx + r * Math.cos(angle)).toFixed(1);
      var sy = (cy - r * Math.sin(angle)).toFixed(1);
      return '<svg viewBox="0 0 280 90" style="width:100%;max-width:280px;height:auto;display:block;margin:2px auto 6px;" aria-hidden="true">' +
        '<path d="M 80 76 A 60 60 0 0 1 200 76" fill="none" stroke="rgba(242,210,130,0.28)" stroke-width="2.5" stroke-dasharray="4 4"/>' +
        '<line x1="56" y1="76" x2="224" y2="76" stroke="rgba(246,243,234,0.25)" stroke-width="1.2"/>' +
        '<circle cx="' + sx + '" cy="' + sy + '" r="8" fill="#f2d282"/>' +
        '<circle cx="' + sx + '" cy="' + sy + '" r="14" fill="rgba(242,210,130,0.22)"/>' +
        '</svg>';
    }

    function draw() {
      var info = computeTodayLive();
      var sl = getSalatCfg();
      if (!info) {
        root.innerHTML = '<div class="dsm-wrap"><div class="dsm-card">' + esc(tr('Prayer calculation engine loading...', 'اوقات لوڈ ہو رہے ہیں...')) + '</div></div>';
        return;
      }
      var today = info.today;
      var live = info.live;
      var nowMs = Date.now();
      var fmt = function (ms) { return formatMsInTz(ms, sl.city.tz, sl.format24); };
      var hijriStr = formatHijriStr(new Date(), sl.hijriOffset);

      var html = '<div class="dsm-wrap">';

      // Dusk Solar-Arc Hero
      html += '<div class="dsm-solar-hero">';
      html += '<div class="dsm-row-between" style="margin-bottom:4px;">';
      html += '<span style="font-size:0.84rem;opacity:0.86;">' + esc(sl.city.name) + ' · ' + esc(hijriStr) + '</span>';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-go-qibla" style="background:rgba(242,210,130,0.16);border-color:rgba(242,210,130,0.45);color:#f8f5ec;min-height:40px;">' + ICONS.compass + ' ' + esc(tr('Qibla', 'قبلہ')) + '</button>';
      html += '</div>';

      html += buildSolarArcSvg(live ? live.progress : 0.45);

      html += '<div style="text-align:center;">';
      html += '<div style="font-size:0.86rem;opacity:0.9;">' + esc(prayerLabel(live.currentPrayer)) + ' · ' + esc(tr('until', 'تا')) + ' ' + esc(prayerLabel(live.nextPrayer)) + '</div>';
      html += '<div class="dsm-solar-countdown" id="dsm-live-cd">' + esc(formatDurationHMS(live.remainingMs)) + '</div>';
      html += '<div style="font-size:0.78rem;opacity:0.8;margin-top:2px;">' + esc(today.meta.methodName) + ' · ' + esc(sl.madhab === 'hanafi' ? tr('Hanafi', 'حنفی') : tr('Shafi', 'شافعی')) + '</div>';
      if (live.activeMakruh) {
        html += '<div style="margin-top:8px;display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(180,60,60,0.28);border:1px solid rgba(255,150,150,0.5);font-size:0.78rem;font-weight:700;">' + esc(tr('Makruh Time Active: ', 'مکروہ وقت: ')) + esc(live.activeMakruh.label) + '</div>';
      }
      html += '</div></div>';

      // Clean 6-row Timetable
      var rows = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
      rows.forEach(function (pk) {
        var ms = today[pk];
        var isCur = live.currentPrayer === pk;
        var isPast = !isCur && ms < nowMs;
        var bellOn = !!sl.bells[pk];
        html += '<div class="dsm-prayer-row' + (isCur ? ' is-current' : (isPast ? ' is-past' : '')) + '">';
        html += '<div class="dsm-row">';
        html += '<strong style="font-size:1.02rem;">' + esc(prayerLabel(pk)) + '</strong>';
        if (isCur) html += '<span class="dsm-now-tag">' + esc(tr('Now', 'جاری')) + '</span>';
        html += '</div>';
        html += '<div class="dsm-row">';
        html += '<span class="dsm-prayer-time">' + esc(fmt(ms)) + '</span>';
        html += '<button type="button" class="dsm-icon-btn' + (bellOn ? ' is-active' : '') + '" data-bell="' + pk + '" aria-label="' + esc(tr('Toggle alert for ', 'الرٹ تبدیل کریں ') + prayerLabel(pk)) + '">' + (bellOn ? ICONS.bellOn : ICONS.bellOff) + '</button>';
        html += '</div></div>';
      });

      // Progressive Disclosure: Tahajjud & Makruh Times
      html += '<button type="button" class="dsm-btn" id="dsm-toggle-makruh" style="width:100%;margin:8px 0 10px;" aria-expanded="' + (showExtra ? 'true' : 'false') + '">' +
        esc(tr('Show Tahajjud & Makruh Times', 'تہجد اور مکروہ اوقات دیکھیں')) + (showExtra ? ' ▴' : ' ▾') + '</button>';

      if (showExtra) {
        html += '<div class="dsm-card">';
        var extras = [
          [tr('Imsak (Suhoor Caution)', 'امساک (احتیاطِ سحری)'), fmt(today.imsak)],
          [tr('Sunrise Makruh (Prohibited)', 'طلوع مکروہ (ممنوع)'), fmt(today.makruh.sunrise[0]) + ' - ' + fmt(today.makruh.sunrise[1])],
          [tr('Ishraq / Duha Window', 'اشراق و چاشت'), fmt(today.ishraq) + ' - ' + fmt(today.duhaEnd)],
          [tr('Zawal / Istiwa (Makruh)', 'زوال / استواء (مکروہ)'), fmt(today.makruh.istiwa[0]) + ' - ' + fmt(today.makruh.istiwa[1])],
          [tr('Sunset Makruh (Prohibited)', 'غروب مکروہ (ممنوع)'), fmt(today.makruh.sunset[0]) + ' - ' + fmt(today.makruh.sunset[1])],
          [tr('Islamic Midnight', 'نصف شب شرعی'), fmt(today.islamicMidnight)],
          [tr('Last Third / Tahajjud', 'آخری تہائی / تہجد'), fmt(today.tahajjudLastThird)]
        ];
        extras.forEach(function (pair, i) {
          html += '<div class="dsm-row-between" style="padding:8px 0;' + (i > 0 ? 'border-top:1px solid var(--dsm-border);' : '') + '">';
          html += '<span class="dsm-muted" style="font-weight:600;">' + esc(pair[0]) + '</span>';
          html += '<strong style="font-variant-numeric:tabular-nums;">' + esc(pair[1]) + '</strong>';
          html += '</div>';
        });
        html += '</div>';
      }

      // Bottom Row: City Quick Change + Export Monthly .ics
      html += '<div class="dsm-row" style="flex-wrap:wrap;margin-top:8px;">';
      html += '<button type="button" class="dsm-btn" id="dsm-city-change" style="flex:1;min-width:140px;">' + ICONS.pin + ' ' + esc(tr('City Quick Change', 'شہر تبدیل کریں')) + '</button>';
      html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-export-ics" style="flex:1;min-width:160px;">' + esc(tr('Export Monthly .ics', 'ماہانہ .ics کیلنڈر')) + '</button>';
      html += '</div>';

      html += '</div>';
      root.innerHTML = html;

      var qBtn = root.querySelector('#dsm-go-qibla');
      if (qBtn) qBtn.addEventListener('click', function () { haptic(10); navigate('salat-qibla'); });
      root.querySelectorAll('[data-bell]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          var pk = b.getAttribute('data-bell');
          st.prayerBells[pk] = !st.prayerBells[pk];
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
    var secTimer = setInterval(function () {
      if (!root || !document.body.contains(root) || root.dataset.route !== 'salat-timings') {
        clearInterval(secTimer);
        return;
      }
      var cdEl = root.querySelector('#dsm-live-cd');
      var info = computeTodayLive();
      if (cdEl && info && info.live) {
        cdEl.textContent = formatDurationHMS(info.live.remainingMs);
      }
    }, 1000);
    addCleanup(function () { clearInterval(secTimer); });
    return function () { runCleanups(); };
  }

  // --- View: 'salat-inflight' (Plate 11 Left - Offline Cabin Mode) ---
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

    var baseDepMs = Date.now();
    var pickingField = null; // 'from' | 'to' | null
    var apQuery = '';
    var progressFrac = 0.5;
    var showFiqh = false;

    function cabinSvg(relDeg) {
      var r = (typeof relDeg === 'number' && isFinite(relDeg)) ? relDeg : 0;
      return '<svg viewBox="0 0 120 120" style="width:92px;height:92px;flex-shrink:0;" aria-hidden="true">' +
        '<circle cx="60" cy="60" r="54" fill="rgba(217,181,97,0.08)" stroke="rgba(217,181,97,0.35)" stroke-width="1.5"/>' +
        '<text x="60" y="16" text-anchor="middle" fill="rgba(245,242,232,0.7)" font-size="9" font-weight="700">NOSE</text>' +
        /* Aircraft silhouette pointing UP (0 deg) */
        '<path d="M60 28 L64 46 L86 58 L86 64 L64 58 L64 78 L73 86 L73 91 L60 87 L47 91 L47 86 L56 78 L56 58 L34 64 L34 58 L56 46 Z" fill="rgba(245,242,232,0.82)"/>' +
        /* Golden Qibla arrow rotated to relDeg */
        '<g transform="rotate(' + r.toFixed(1) + ' 60 60)">' +
        '<line x1="60" y1="60" x2="60" y2="12" stroke="#f2d282" stroke-width="3" stroke-linecap="round"/>' +
        '<polygon points="60,6 54,18 66,18" fill="#f2d282"/>' +
        '</g>' +
        '</svg>';
    }

    function draw() {
      var orig = (Airports && Airports.get) ? (Airports.get(inf.from) || Airports.get('LHR')) : { iata: 'LHR', name: 'London Heathrow', lat: 51.47, lon: -0.45, tz: 'Europe/London' };
      var dest = (Airports && Airports.get) ? (Airports.get(inf.to) || Airports.get('DXB')) : { iata: 'DXB', name: 'Dubai', lat: 25.25, lon: 55.36, tz: 'Asia/Dubai' };
      if (orig.iata === dest.iata && Airports) dest = Airports.get(orig.iata === 'DXB' ? 'LHR' : 'DXB') || dest;

      var durMin = (Airports && Airports.estimateDurationMin) ? Math.max(45, Airports.estimateDurationMin(orig, dest) || 410) : 410;
      var tStart = baseDepMs + (inf.delayMin || 0) * 60000;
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

      // Compute cabin Qibla at chosen progress slider point
      var snapIdx = solved && solved.snapshots && solved.snapshots.length
        ? Math.min(solved.snapshots.length - 1, Math.max(0, Math.round(progressFrac * (solved.snapshots.length - 1))))
        : 0;
      var snap = solved && solved.snapshots ? solved.snapshots[snapIdx] : null;
      var callout = (snap && Astro && Astro.getCabinQiblaCallout)
        ? Astro.getCabinQiblaCallout(snap.qiblaDeg, snap.trackDeg)
        : { relDeg: 0, clockLabel: "12 o'clock", sectorEn: 'Straight Ahead', sectorUr: 'بالکل سامنے' };
      var signedRel = callout.relDeg > 180 ? Math.round(360 - callout.relDeg) : Math.round(callout.relDeg);
      var relDirStr = callout.relDeg === 0 ? tr('Straight Ahead', 'بالکل سامنے') :
        (callout.relDeg <= 180 ? (signedRel + '° ' + tr('Right of Nose', 'جہاز کی ناک کے دائیں')) : (signedRel + '° ' + tr('Left of Nose', 'جہاز کی ناک کے بائیں')));

      var html = '<div class="dsm-wrap">';

      // Header Offline Ready Badge & Route Selector
      html += '<div class="dsm-row-between" style="margin-bottom:10px;">';
      html += '<span class="dsm-source-pill" style="background:var(--dsm-emerald-soft);color:var(--dsm-emerald);">' + esc(tr('Offline Ready ✓', 'آف لائن تیار ✓')) + '</span>';
      html += '<span class="dsm-muted">' + esc(Math.round(inf.altFt).toLocaleString()) + ' ft · ' + esc(sl.madhab === 'hanafi' ? tr('Hanafi', 'حنفی') : tr('Shafi', 'شافعی')) + '</span>';
      html += '</div>';

      // Origin / Destination Airport Buttons
      html += '<div class="dsm-row" style="margin-bottom:10px;">';
      html += '<button type="button" class="dsm-btn" data-pick-ap="from" style="flex:1;flex-direction:column;gap:2px;padding:8px;">' +
        '<span style="font-size:1.15rem;font-weight:800;">' + esc(orig.iata) + '</span>' +
        '<span class="dsm-muted" style="font-size:0.74rem;">' + esc(orig.name) + '</span></button>';
      html += '<button type="button" class="dsm-icon-btn" id="dsm-swap-ap" aria-label="' + esc(tr('Swap airports', 'ایئرپورٹ بدلیں')) + '">⇄</button>';
      html += '<button type="button" class="dsm-btn" data-pick-ap="to" style="flex:1;flex-direction:column;gap:2px;padding:8px;">' +
        '<span style="font-size:1.15rem;font-weight:800;">' + esc(dest.iata) + '</span>' +
        '<span class="dsm-muted" style="font-size:0.74rem;">' + esc(dest.name) + '</span></button>';
      html += '</div>';

      // Searchable 246-Airport Picker Panel (updates ONLY #dsm-ap-results on input)
      if (pickingField) {
        html += '<div class="dsm-card">';
        html += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(pickingField === 'from' ? tr('Select Origin Airport (246 IATA Hubs)', 'روانگی کا ایئرپورٹ منتخب کریں') : tr('Select Destination Airport', 'منزل کا ایئرپورٹ منتخب کریں')) + '</strong>';
        html += '<button type="button" class="dsm-clear-btn" id="dsm-ap-close" aria-label="Close">✕</button></div>';
        html += '<input type="search" id="dsm-ap-q" class="dsm-input" value="' + esc(apQuery) + '" placeholder="' + esc(tr('Type IATA or city (LHR, DXB, JED, JFK, KHI...)', 'کوڈ یا شہر لکھیں (LHR, DXB, JED, KHI...)')) + '">';
        html += '<div id="dsm-ap-results" class="dsm-chips" style="margin-top:8px;margin-bottom:0;"></div></div>';
      }

      // SVG Curved Flight Route Hero
      var distKm = solved ? Math.round(solved.distKm) : 5497;
      var durH = Math.floor(durMin / 60), durM = durMin % 60;
      var px = 30 + progressFrac * 220;
      var py = 62 - Math.sin(progressFrac * Math.PI) * 38;
      html += '<div class="dsm-route-hero">';
      html += '<div class="dsm-row-between" style="font-weight:800;font-size:1.1rem;"><span>' + esc(orig.iata) + '</span><span style="color:#f2d282;">✈ ' + durH + 'h ' + durM + 'm · ' + distKm.toLocaleString() + ' km</span><span>' + esc(dest.iata) + '</span></div>';
      html += '<svg viewBox="0 0 280 78" style="width:100%;height:auto;display:block;margin:6px 0;" aria-hidden="true">' +
        '<path d="M 30 62 Q 140 -10 250 62" fill="none" stroke="rgba(242,210,130,0.45)" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<circle cx="30" cy="62" r="4.5" fill="#f2d282"/>' +
        '<circle cx="250" cy="62" r="4.5" fill="#29c79b"/>' +
        '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="7" fill="#f2d282"/>' +
        '</svg>';
      html += '<div class="dsm-row-between" style="font-size:0.8rem;opacity:0.86;"><span>' + esc(tr('Dep: ', 'روانگی: ')) + esc(formatMsInTz(tStart, orig.tz, sl.format24)) + ' (' + esc(orig.iata) + ')</span>' +
        '<span>' + esc(tr('Arr: ', 'آمد: ')) + esc(formatMsInTz(tEnd, dest.tz, sl.format24)) + ' (' + esc(dest.iata) + ')</span></div>';
      html += '</div>';

      // Interactive Flight Delayed? Shift Time Stepper
      html += '<div class="dsm-card" style="padding:12px;">';
      html += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong style="font-size:0.9rem;">' + esc(tr('Flight Delayed? Shift Time', 'پرواز میں تاخیر؟ وقت تبدیل کریں')) + '</strong>';
      html += '<span class="dsm-source-pill">' + (inf.delayMin === 0 ? tr('On Time', 'بر وقت') : ((inf.delayMin > 0 ? '+' : '') + inf.delayMin + 'm')) + '</span></div>';
      html += '<div class="dsm-chips" style="margin-bottom:0;">';
      [[-30, '-30m'], [15, '+15m'], [30, '+30m'], [60, '+1h'], [0, tr('Reset', 'ری سیٹ')]].forEach(function (step) {
        html += '<button type="button" class="dsm-chip" data-delay="' + step[0] + '" style="min-height:42px;flex:1;justify-content:center;">' + esc(step[1]) + '</button>';
      });
      html += '</div></div>';

      // Relative Aircraft-Nose Qibla Card
      html += '<div class="dsm-route-hero" style="background:linear-gradient(145deg,#0d2e29 0%,#081f1c 100%);">';
      html += '<div class="dsm-row">';
      html += cabinSvg(callout.relDeg);
      html += '<div style="min-width:0;flex:1;">';
      html += '<div style="font-size:0.78rem;color:#9cf5da;font-weight:700;text-transform:uppercase;">' + esc(tr('Cabin Qibla Direction', 'کابینہ میں قبلہ رخ')) + '</div>';
      html += '<div style="font-size:1.15rem;font-weight:800;color:#f2d282;margin:3px 0;">' + esc(tr('Qibla: ', 'قبلہ: ')) + esc(callout.clockLabel) + '</div>';
      html += '<div style="font-size:0.86rem;opacity:0.92;">' + esc(relDirStr) + '</div>';
      html += '<div style="font-size:0.82rem;opacity:0.82;margin-top:2px;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(tr(callout.sectorEn, callout.sectorUr)) + '</div>';
      html += '</div></div>';
      html += '<div style="margin-top:10px;"><label for="dsm-flt-prog" style="display:flex;justify-content:space-between;font-size:0.76rem;opacity:0.82;"><span>' + esc(tr('Takeoff', 'اڑان')) + '</span><span>' + esc(tr('Flight Progress: ', 'پرواز: ')) + Math.round(progressFrac * 100) + '%</span><span>' + esc(tr('Landing', 'آمد')) + '</span></label>';
      html += '<input id="dsm-flt-prog" type="range" min="0" max="100" value="' + Math.round(progressFrac * 100) + '" style="width:100%;accent-color:#f2d282;margin-top:4px;"></div>';
      html += '</div>';

      // Miqat Crossing Alert if detected
      if (solved && solved.miqat) {
        html += '<div class="dsm-card" style="border-color:var(--dsm-gold);background:var(--dsm-gold-soft);">';
        html += '<strong>' + esc(tr('Miqat Crossing Detected: ', 'میقات کا مقام: ')) + esc(tr(solved.miqat.name, solved.miqat.nameUr)) + '</strong>';
        html += '<div class="dsm-muted" style="margin-top:4px;">' + esc(tr('Wear Ihram by ', 'احرام باندھنے کا وقت ')) + esc(formatMsInTz(solved.miqat.ihramByMs, orig.tz, sl.format24)) + ' (' + esc(orig.iata) + ') · ' + esc(tr('Crossing at ', 'عبور ')) + esc(formatMsInTz(solved.miqat.crossingMs, orig.tz, sl.format24)) + '</div>';
        html += '</div>';
      }

      // Triple-Clock Prayer Timeline
      html += '<div class="dsm-card">';
      html += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(tr('In-Flight Prayer Timeline', 'دورانِ پرواز اوقاتِ نماز')) + '</strong>';
      html += '<span class="dsm-muted">' + esc(orig.iata + ' · ' + dest.iata + ' · ' + tr('Elapsed', 'دورانیہ')) + '</span></div>';

      if (solved && solved.startState) {
        html += '<div class="dsm-muted" style="font-size:0.82rem;margin-bottom:10px;">' + esc(tr('Active at Takeoff: ', 'اڑان کے وقت جاری نماز: ')) + '<strong>' + esc(prayerLabel(solved.startState.currentPrayer)) + '</strong></div>';
      }

      var evs = (solved && solved.events) ? solved.events : [];
      if (!evs.length) {
        html += '<p class="dsm-muted">' + esc(tr('No prayer time boundary crossed during this flight window. Pray the active prayer before boarding or upon landing.', 'اس پرواز کے دوران کسی نئی نماز کا وقت داخل نہیں ہوتا۔')) + '</p>';
      } else {
        evs.forEach(function (ev) {
          var elapsedMs = Math.max(0, ev.timeMs - tStart);
          var elapStr = '+' + formatDurationHM(elapsedMs);
          var evCallout = ev.cabinQibla ? ev.cabinQibla.clockLabel : '';
          html += '<div style="padding:10px 0;border-top:1px solid var(--dsm-border);">';
          html += '<div class="dsm-row-between"><strong>' + esc(prayerLabel(ev.prayer)) + '</strong><span class="dsm-source-pill">' + esc(tr('Qibla: ', 'قبلہ: ')) + esc(evCallout) + '</span></div>';
          html += '<div class="dsm-triple-grid">';
          html += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(orig.iata) + '</div><div class="dsm-triple-val">' + esc(formatMsInTz(ev.timeMs, orig.tz, sl.format24)) + '</div></div>';
          html += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(dest.iata) + '</div><div class="dsm-triple-val">' + esc(formatMsInTz(ev.timeMs, dest.tz, sl.format24)) + '</div></div>';
          html += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Elapsed', 'پرواز')) + '</div><div class="dsm-triple-val">' + esc(elapStr) + '</div></div>';
          html += '</div></div>';
        });
      }
      html += '</div>';

      // Expandable Travel Fiqh · Qasr & Seated Salah Guide
      html += '<button type="button" class="dsm-btn" id="dsm-toggle-fiqh" style="width:100%;" aria-expanded="' + (showFiqh ? 'true' : 'false') + '">' +
        esc(tr('Travel Fiqh · Qasr & Seated Salah Guide', 'مسافر کے مسائل · قصر اور سیٹ پر نماز')) + (showFiqh ? ' ▴' : ' ▾') + '</button>';

      if (showFiqh) {
        html += '<div class="dsm-card" style="margin-top:8px;">';
        html += '<ul style="margin:0;padding-inline-start:18px;line-height:1.65;font-size:0.9rem;">';
        html += '<li><strong>' + esc(tr('Hanafi Safar Distance:', 'شرعی سفر کی مسافت:')) + '</strong> ' + esc(tr('77.25 km (48 miles) from city boundary with intent to stay less than 15 days.', 'شہر کی آبادی سے ۷۷.۲۵ کلومیٹر (۴۸ میل) اور ۱۵ دن سے کم قیام کی نیت۔')) + '</li>';
        html += '<li><strong>' + esc(tr('Qasr Shortening:', 'قصر نماز:')) + '</strong> ' + esc(tr('4-rak\'ah Fard prayers (Dhuhr, Asr, Isha) are shortened to 2 rak\'ahs. Fajr (2), Maghrib (3), and Witr (3) remain unchanged.', 'چار رکعت والی فرض نمازیں (ظہر، عصر، عشاء) دو رکعت قصر پڑھی جائیں گی۔ فجر، مغرب اور وتر پورے ہوں گے۔')) + '</li>';
        html += '<li><strong>' + esc(tr('In-Flight Standing vs. Seated:', 'جہاز میں کھڑے یا بیٹھ کر نماز:')) + '</strong> ' + esc(tr('If the cabin crew permits praying standing in a safe open galley facing Qibla, pray standing. If seatbelt signs or space prevent standing, perform Fard prayer seated with gestures (Ishaarah) before the prayer time expires, facing Qibla as best as possible.', 'اگر کھڑے ہو کر قبلہ رخ نماز کی گنجائش ہو تو کھڑے ہو کر پڑھیں؛ اگر سیٹ بیلٹ یا جگہ کی مجبوری ہو تو وقت نکلنے سے پہلے سیٹ پر اشارے سے نماز ادا کر لیں۔')) + '</li>';
        html += '</ul></div>';
      }

      html += '</div>';
      root.innerHTML = html;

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
      if (apInp) apInp.addEventListener('input', function () {
        apQuery = apInp.value;
        renderApResults();
      });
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
        draw();
      });
      var fiqhBtn = root.querySelector('#dsm-toggle-fiqh');
      if (fiqhBtn) fiqhBtn.addEventListener('click', function () { haptic(10); showFiqh = !showFiqh; draw(); });
    }

    draw();
    return function () { runCleanups(); };
  }

  // --- View: 'salat-qibla' (Plate 03 Right - Live Qibla Compass) ---
  function renderSalatQibla(arg1, arg2) {
    runCleanups();
    injectStyles();
    var sl = getSalatCfg();
    var c = sl.city;
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Qibla Compass', 'قبلہ کمپاس'), { back: 'salat', product: 'salat', showSearch: false });

    var qibla = Astro ? Astro.computeQibla(c.lat, c.lon) : { bearing: 118.9, distKm: 4795, distMi: 2979, cardinal16: 'ESE' };
    var wmm = Astro ? Astro.wmm2025(c.lat, c.lon, new Date()) : { declination: 0, compassReliability: 'good' };
    var sun = Astro ? Astro.sunPosition(new Date(), c.lat, c.lon) : { az: 180, alt: 10 };
    var shadow = Astro ? Astro.qiblaShadowTimes(new Date(), c.lat, c.lon, qibla.bearing, c.tz) : { events: [] };

    var heading = 0; // Device true heading in degrees (0 = North)
    var sensorLive = false;
    var alignedNotified = false;
    var simHoldUntil = 0;

    function diffAngle(a, b) {
      var d = ((a - b + 540) % 360) - 180;
      return d;
    }

    function onOrientation(ev) {
      if (Date.now() < simHoldUntil) return;
      var h = null;
      if (typeof ev.webkitCompassHeading === 'number' && isFinite(ev.webkitCompassHeading)) {
        h = ev.webkitCompassHeading;
      } else if (typeof ev.alpha === 'number' && isFinite(ev.alpha)) {
        h = (360 - ev.alpha + (wmm.declination || 0)) % 360;
      }
      if (h !== null) {
        sensorLive = true;
        heading = (h + 360) % 360;
        updateDialDom();
      }
    }

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('deviceorientationabsolute', onOrientation, true);
      global.addEventListener('deviceorientation', onOrientation, true);
      addCleanup(function () {
        global.removeEventListener('deviceorientationabsolute', onOrientation, true);
        global.removeEventListener('deviceorientation', onOrientation, true);
      });
    }

    function buildDialSvg() {
      var ticks = '';
      for (var deg = 0; deg < 360; deg += 5) {
        var major = deg % 30 === 0;
        var med = deg % 15 === 0;
        var y1 = major ? 16 : (med ? 20 : 23);
        ticks += '<line x1="130" y1="' + y1 + '" x2="130" y2="28" stroke="' + (major ? '#f2d282' : 'rgba(246,243,234,0.32)') + '" stroke-width="' + (major ? '2' : '1') + '" transform="rotate(' + deg + ' 130 130)"/>';
      }
      var sunDot = '<g transform="rotate(' + sun.az.toFixed(1) + ' 130 130)" opacity="' + (sun.alt > -2 ? '0.95' : '0.35') + '">' +
        '<circle cx="130" cy="40" r="6" fill="#ffcf5c"/><circle cx="130" cy="40" r="10" fill="rgba(255,207,92,0.22)"/></g>';

      var kaabaRim = '<g transform="rotate(' + qibla.bearing.toFixed(1) + ' 130 130)">' +
        '<rect x="122" y="4" width="16" height="16" rx="2" fill="#141414" stroke="#f2d282" stroke-width="2"/>' +
        '<line x1="122" y1="9" x2="138" y2="9" stroke="#f2d282" stroke-width="1.6"/>' +
        '</g>';

      var needle = '<g transform="rotate(' + qibla.bearing.toFixed(1) + ' 130 130)">' +
        '<polygon points="130,36 123,130 137,130" fill="#f2d282"/>' +
        '<polygon points="130,192 125,130 135,130" fill="rgba(246,243,234,0.28)"/>' +
        '<circle cx="130" cy="130" r="7" fill="#0d6650" stroke="#f2d282" stroke-width="2.5"/>' +
        '</g>';

      return '<svg viewBox="0 0 260 260" class="dsm-qibla-svg" role="img" aria-label="' + esc(tr('Qibla Compass Dial', 'قبلہ کمپاس ڈائل')) + '">' +
        '<circle cx="130" cy="130" r="120" fill="rgba(255,255,255,0.03)" stroke="rgba(217,181,97,0.38)" stroke-width="2"/>' +
        /* Fixed top lubber line */
        '<polygon points="130,2 125,10 135,10" fill="#29c79b"/>' +
        '<g id="dsm-qibla-rotor" transform="rotate(' + (-heading).toFixed(1) + ' 130 130)">' +
        ticks +
        '<text x="130" y="46" text-anchor="middle" fill="#ff7d7d" font-size="13" font-weight="800">N</text>' +
        '<text x="214" y="135" text-anchor="middle" fill="#f6f3ea" font-size="12" font-weight="700">E</text>' +
        '<text x="130" y="224" text-anchor="middle" fill="#f6f3ea" font-size="12" font-weight="700">S</text>' +
        '<text x="46" y="135" text-anchor="middle" fill="#f6f3ea" font-size="12" font-weight="700">W</text>' +
        sunDot + kaabaRim + needle +
        '</g></svg>';
    }

    function updateDialDom() {
      var rotor = root.querySelector('#dsm-qibla-rotor');
      if (rotor) rotor.setAttribute('transform', 'rotate(' + (-heading).toFixed(1) + ' 130 130)');
      var delta = Math.abs(diffAngle(heading, qibla.bearing));
      var aligned = delta <= 5;
      var badge = root.querySelector('#dsm-qibla-status');
      if (badge) {
        if (aligned) {
          badge.className = 'dsm-qibla-aligned';
          badge.textContent = tr('You are facing the Qibla ✓', 'آپ قبلہ رخ ہیں ✓');
          if (!alignedNotified) { alignedNotified = true; haptic(20); }
        } else {
          alignedNotified = false;
          badge.className = 'dsm-source-pill';
          badge.textContent = tr('Turn ', 'گھومیں ') + Math.round(delta) + '° ' +
            (diffAngle(qibla.bearing, heading) > 0 ? tr('right', 'دائیں') : tr('left', 'بائیں'));
        }
      }
      var hRead = root.querySelector('#dsm-hdg-readout');
      if (hRead) hRead.textContent = Math.round(heading) + '°';
    }

    function openCalibrationSheet() {
      var sHtml = '<div class="dsm-col" style="padding:4px 0 18px;">' +
        '<p class="dsm-muted" style="margin:0;">' + esc(tr('Move your phone in a figure-8 motion to calibrate the magnetometer, or drag the Heading Simulator below to preview alignment.', 'کمپاس کیلیبریٹ کرنے کے لیے فون کو 8 کی شکل میں گھمائیں، یا نیچے ہیڈنگ سمیلیٹر استعمال کریں۔')) + '</p>' +
        '<div><label for="dsm-sim-hdg" class="dsm-row-between" style="font-weight:700;margin-bottom:6px;"><span>' + esc(tr('Heading Simulator', 'سمت سمیلیٹر')) + '</span><span id="dsm-sim-val">' + Math.round(heading) + '°</span></label>' +
        '<input id="dsm-sim-hdg" type="range" min="0" max="359" value="' + Math.round(heading) + '" style="width:100%;accent-color:var(--dsm-emerald);"></div>' +
        '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-sim-align">' + esc(tr('Align Directly to Qibla', 'براہ راست قبلہ رخ کریں')) + ' (' + qibla.bearing.toFixed(1) + '°)</button>' +
        '</div>';
      openSheet(tr('Calibration & Heading Simulator', 'کیلیبریشن اور سمیلیٹر'), sHtml, function (bEl) {
        var rng = bEl.querySelector('#dsm-sim-hdg');
        var val = bEl.querySelector('#dsm-sim-val');
        if (rng) rng.addEventListener('input', function () {
          simHoldUntil = Date.now() + 8000;
          heading = parseInt(rng.value, 10) || 0;
          if (val) val.textContent = Math.round(heading) + '°';
          updateDialDom();
        });
        var al = bEl.querySelector('#dsm-sim-align');
        if (al) al.addEventListener('click', function () {
          haptic(15);
          simHoldUntil = Date.now() + 8000;
          heading = Math.round(qibla.bearing) % 360;
          if (rng) rng.value = heading;
          if (val) val.textContent = heading + '°';
          updateDialDom();
        });
      });
    }

    var shadowStr = (shadow && shadow.events && shadow.events.length)
      ? formatMsInTz(shadow.events[0].timeMs, c.tz, sl.format24)
      : tr('No direct shadow crossing today', 'آج براہ راست سایہ کراسنگ نہیں');

    var html = '<div class="dsm-wrap">';
    html += '<div class="dsm-qibla-stage">';
    html += '<div id="dsm-qibla-status" class="dsm-source-pill" style="margin-bottom:10px;">' + esc(tr('Align Kaaba marker to top', 'کعبہ نشان کو اوپر لائیں')) + '</div>';
    html += buildDialSvg();
    html += '<div style="font-size:1.55rem;font-weight:800;color:#f2d282;margin-top:6px;">' + qibla.bearing.toFixed(1) + '° ' + esc(qibla.cardinal16) + '</div>';
    html += '<div style="font-size:0.86rem;opacity:0.86;margin-top:2px;">' + esc(c.name) + ' · ' + Math.round(qibla.distKm).toLocaleString() + ' km (' + Math.round(qibla.distMi).toLocaleString() + ' mi) ' + esc(tr('to Makkah', 'مکہ مکرمہ تک')) + '</div>';
    html += '</div>';

    // Telemetry & Quick Heading Simulator Card
    html += '<div class="dsm-card">';
    html += '<div class="dsm-triple-grid" style="margin-top:0;">';
    html += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Heading', 'سمت')) + '</div><div class="dsm-triple-val" id="dsm-hdg-readout">' + Math.round(heading) + '°</div></div>';
    html += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('WMM Decl.', 'مقناطیسی فرق')) + '</div><div class="dsm-triple-val">' + (wmm.declination >= 0 ? '+' : '') + wmm.declination.toFixed(1) + '°</div></div>';
    html += '<div class="dsm-triple-cell"><div class="dsm-triple-lbl">' + esc(tr('Sun Azimuth', 'سورج کی سمت')) + '</div><div class="dsm-triple-val">' + Math.round(sun.az) + '°</div></div>';
    html += '</div>';
    html += '<div class="dsm-row-between" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--dsm-border);">';
    html += '<span class="dsm-muted">' + esc(tr('Qibla Shadow Time:', 'قبلہ سایہ وقت:')) + '</span><strong>' + esc(shadowStr) + '</strong>';
    html += '</div></div>';

    html += '<div class="dsm-row" style="flex-wrap:wrap;">';
    html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-qibla-calib" style="flex:1;min-width:160px;">' + esc(tr('Calibrate / Test Dial', 'کیلیبریشن / سمیلیٹر')) + '</button>';
    if (typeof global.DeviceOrientationEvent !== 'undefined' && typeof global.DeviceOrientationEvent.requestPermission === 'function') {
      html += '<button type="button" class="dsm-btn" id="dsm-qibla-perm" style="flex:1;min-width:140px;">' + esc(tr('Enable Compass Sensor', 'سینسر آن کریں')) + '</button>';
    }
    html += '</div>';

    html += '</div>';
    root.innerHTML = html;
    updateDialDom();

    var calBtn = root.querySelector('#dsm-qibla-calib');
    if (calBtn) calBtn.addEventListener('click', function () { haptic(10); openCalibrationSheet(); });
    var permBtn = root.querySelector('#dsm-qibla-perm');
    if (permBtn) permBtn.addEventListener('click', function () {
      global.DeviceOrientationEvent.requestPermission().then(function (r) {
        toast(r === 'granted' ? tr('Compass sensor enabled', 'کمپاس سینسر فعال ہو گیا') : tr('Sensor permission denied', 'اجازت مسترد'));
      }).catch(function () {});
    });

    return function () { runCleanups(); };
  }

  // --- View: 'salat-masjid' (Masjid Near Me + Saved Local Masjids) ---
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

    function draw() {
      var c = getSalatCfg().city;
      var mapsUrl = 'https://www.google.com/maps/search/masjid+near+me/@' + c.lat + ',' + c.lon + ',14z';
      var list = st.masjids.filter(function (m) {
        if (filterTag === 'jumuah') return !!(m.jumuah && m.jumuah.trim());
        if (filterTag === 'wudu') return !!m.wudu;
        if (filterTag === 'women') return !!m.women;
        return true;
      });

      var html = '<div class="dsm-wrap">';
      html += '<div class="dsm-banner-emerald">';
      html += '<div style="font-weight:700;font-size:1.05rem;margin-bottom:4px;">' + esc(tr('Find Nearby Masjids', 'قریبی مساجد تلاش کریں')) + '</div>';
      html += '<div class="dsm-banner-sub" style="margin-bottom:12px;">' + esc(c.name) + ' · ' + esc(tr('Opens Maps app with nearby Masjids', 'قریبی مساجد نقشے میں کھولیں')) + '</div>';
      html += '<a class="dsm-btn dsm-btn-gold" href="' + esc(mapsUrl) + '" target="_blank" rel="noopener noreferrer" style="width:100%;">' + ICONS.pin + ' ' + esc(tr('Open Nearby Masjids in Maps', 'قریبی مساجد نقشے میں کھولیں')) + '</a>';
      html += '</div>';

      // Filter Tags
      html += '<div class="dsm-chips">';
      [['all', tr('All', 'سب')], ['jumuah', tr("Jumu'ah", 'جمعہ')], ['wudu', tr('Wudu Facility', 'وضو خانہ')], ['women', tr("Women's Section", 'خواتین کا حصہ')]].forEach(function (f) {
        html += '<button type="button" class="dsm-chip' + (filterTag === f[0] ? ' is-active' : '') + '" data-mf="' + f[0] + '">' + esc(f[1]) + '</button>';
      });
      html += '</div>';

      // Saved Local Masjids Header
      html += '<div class="dsm-row-between" style="margin-bottom:10px;"><h2 class="dsm-title">' + esc(tr('My Saved Local Masjids', 'میری محفوظ مساجد')) + ' (' + st.masjids.length + ')</h2>';
      html += '<button type="button" class="dsm-btn dsm-btn-primary dsm-btn-sm" id="dsm-add-masjid-toggle">' + (showForm ? tr('Cancel', 'بند کریں') : tr('+ Add Masjid', '+ مسجد شامل کریں')) + '</button></div>';

      if (showForm) {
        html += '<form id="dsm-masjid-form" class="dsm-card dsm-col">';
        html += '<input type="text" id="dsm-m-name" class="dsm-input" required placeholder="' + esc(tr('Masjid Name (e.g. East London Mosque)', 'مسجد کا نام')) + '">';
        html += '<input type="text" id="dsm-m-area" class="dsm-input" placeholder="' + esc(tr('Area / Street (optional)', 'علاقہ / پتہ')) + '">';
        html += '<input type="text" id="dsm-m-jumuah" class="dsm-input" placeholder="' + esc(tr("Jumu'ah Khutbah Time (e.g. 1:15 PM)", 'جمعہ کا وقت (مثلاً 1:15 PM)')) + '">';
        html += '<div class="dsm-row" style="flex-wrap:wrap;">';
        html += '<label class="dsm-chip" style="cursor:pointer;"><input type="checkbox" id="dsm-m-wudu" checked> ' + esc(tr('Wudu Facility', 'وضو خانہ')) + '</label>';
        html += '<label class="dsm-chip" style="cursor:pointer;"><input type="checkbox" id="dsm-m-women"> ' + esc(tr("Women's Section", 'خواتین کا حصہ')) + '</label>';
        html += '</div>';
        html += '<button type="submit" class="dsm-btn dsm-btn-primary">' + esc(tr('Save Masjid Offline', 'مسجد محفوظ کریں')) + '</button>';
        html += '</form>';
      }

      if (!list.length) {
        html += '<div class="dsm-card" style="text-align:center;padding:24px 14px;">';
        html += '<p class="dsm-muted" style="margin:0;">' + esc(tr('No saved local Masjids match this filter yet. Tap "+ Add Masjid" to store your neighbourhood Masjid & Jumu\'ah times offline.', 'ابھی کوئی مقامی مسجد محفوظ نہیں۔ اپنی قریبی مسجد اور جمعہ کا وقت محفوظ کرنے کے لیے "+ مسجد شامل کریں" دبائیں۔')) + '</p>';
        html += '</div>';
      } else {
        list.forEach(function (m) {
          var qMap = 'https://www.google.com/maps/search/' + encodeURIComponent(m.name + ' ' + (m.area || c.name));
          html += '<div class="dsm-card">';
          html += '<div class="dsm-row-between"><strong style="font-size:1.02rem;">' + esc(m.name) + '</strong>';
          html += '<button type="button" class="dsm-clear-btn" data-del-masjid="' + esc(m.id) + '" aria-label="' + esc(tr('Delete Masjid', 'حذف کریں')) + '">✕</button></div>';
          if (m.area) html += '<div class="dsm-muted" style="margin:2px 0 8px;">' + esc(m.area) + '</div>';
          html += '<div class="dsm-chips" style="margin-bottom:10px;">';
          if (m.jumuah) html += '<span class="dsm-source-pill">' + esc(tr("Jumu'ah: ", 'جمعہ: ')) + esc(m.jumuah) + '</span>';
          if (m.wudu) html += '<span class="dsm-hukm dsm-hukm-fard">' + esc(tr('Wudu ✓', 'وضو ✓')) + '</span>';
          if (m.women) html += '<span class="dsm-hukm dsm-hukm-sunnah">' + esc(tr("Women's Section ✓", 'خواتین ✓')) + '</span>';
          html += '</div>';
          html += '<a class="dsm-btn dsm-btn-sm" href="' + esc(qMap) + '" target="_blank" rel="noopener noreferrer">' + ICONS.pin + ' ' + esc(tr('Directions in Maps', 'راستہ دیکھیں')) + '</a>';
          html += '</div>';
        });
      }

      html += '</div>';
      root.innerHTML = html;

      root.querySelectorAll('[data-mf]').forEach(function (b) {
        b.addEventListener('click', function () { haptic(10); filterTag = b.getAttribute('data-mf'); draw(); });
      });
      var addTgl = root.querySelector('#dsm-add-masjid-toggle');
      if (addTgl) addTgl.addEventListener('click', function () { haptic(10); showForm = !showForm; draw(); });
      var form = root.querySelector('#dsm-masjid-form');
      if (form) form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = (root.querySelector('#dsm-m-name').value || '').trim();
        if (!name) return;
        st.masjids.unshift({
          id: 'msj_' + Date.now(),
          name: name,
          area: (root.querySelector('#dsm-m-area').value || '').trim(),
          jumuah: (root.querySelector('#dsm-m-jumuah').value || '').trim(),
          wudu: !!root.querySelector('#dsm-m-wudu').checked,
          women: !!root.querySelector('#dsm-m-women').checked
        });
        saveState();
        showForm = false;
        haptic(15);
        toast(tr('Masjid saved offline', 'مسجد محفوظ ہو گئی'));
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

  // --- View: 'salat-hijri' (Hijri Calendar & Sunnah Fasting) ---
  function renderSalatHijri(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Hijri Calendar', 'ہجری کیلنڈر'), { back: 'salat', product: 'salat', showSearch: false });

    var today = new Date();
    var todayKey = today.getFullYear() + '-' + pad2(today.getMonth() + 1) + '-' + pad2(today.getDate());
    var todayH = gregorianToHijri(today.getFullYear(), today.getMonth() + 1, today.getDate(), st.hijriOffset || 0);
    var viewYear = todayH.year;
    var viewMonth = todayH.month;
    var selectedKey = todayKey;

    function draw() {
      var off = st.hijriOffset || 0;
      var startJdn = hijriToJdn(viewYear, viewMonth, 1) - off;
      var nextM = viewMonth === 12 ? 1 : viewMonth + 1;
      var nextY = viewMonth === 12 ? viewYear + 1 : viewYear;
      var nextStartJdn = hijriToJdn(nextY, nextM, 1) - off;
      var daysInMonth = Math.max(29, Math.min(30, nextStartJdn - startJdn));
      var firstDow = (startJdn + 1) % 7; // 0 = Sunday

      var mTitle = (isUr() ? HIJRI_MONTHS_UR[viewMonth] : HIJRI_MONTHS_EN[viewMonth]) + ' ' + viewYear + (isUr() ? ' ہجری' : ' AH');
      var fastedTotal = st.hijri.fastedDays.length;

      var html = '<div class="dsm-wrap">';

      // Current Date Hero Card
      html += '<div class="dsm-banner-emerald">';
      html += '<div class="dsm-row-between">';
      html += '<div><div style="font-size:1.12rem;font-weight:800;color:#f2d282;">' + esc(formatHijriStr(today, off)) + '</div>';
      html += '<div class="dsm-banner-sub">' + esc(today.toLocaleDateString(isUr() ? 'ur-PK' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</div></div>';
      html += '<span class="dsm-source-pill" style="background:rgba(255,255,255,0.14);color:#f6f3ea;">' + esc(tr('Fasted: ', 'روزے: ')) + fastedTotal + '</span>';
      html += '</div>';
      html += '<div class="dsm-row" style="margin-top:10px;flex-wrap:wrap;">';
      html += '<span class="dsm-banner-sub">' + esc(tr('Moon Sighting Adj:', 'چاند کی تاریخ:')) + '</span>';
      [-1, 0, 1].forEach(function (d) {
        html += '<button type="button" class="dsm-btn dsm-btn-sm' + (off === d ? ' dsm-btn-gold' : '') + '" data-hoff="' + d + '" style="min-height:36px;padding:4px 10px;">' + (d > 0 ? '+' + d : d) + 'd</button>';
      });
      html += '</div></div>';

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

      var selectedInfo = null;
      for (var hd = 1; hd <= daysInMonth; hd++) {
        var j = startJdn + (hd - 1);
        var g = jdnToGregorian(j);
        var gKey = g.year + '-' + pad2(g.month) + '-' + pad2(g.day);
        var dow = (j + 1) % 7;
        var isMonThu = (dow === 1 || dow === 4);
        var isBeed = (hd === 13 || hd === 14 || hd === 15);
        var occ = getIslamicOccasion(viewMonth, hd);
        var isFasted = isDayFasted(st, gKey);
        var cls = 'dsm-cal-cell' +
          (gKey === todayKey ? ' is-today' : '') +
          (gKey === selectedKey ? ' is-selected' : '') +
          (isFasted ? ' is-fasted' : '') +
          (isBeed ? ' is-beed' : '');
        if (gKey === selectedKey) {
          selectedInfo = { hd: hd, g: g, gKey: gKey, dow: dow, isMonThu: isMonThu, isBeed: isBeed, occ: occ, isFasted: isFasted };
        }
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
      html += '<span style="padding:2px 8px;border-radius:8px;background:var(--dsm-emerald);color:#fff;">' + esc(tr('Fasted ✓', 'روزہ رکھا ✓')) + '</span>';
      html += '</div></div>';

      // Selected Day & Hijri <-> Gregorian Date Inspector
      var selParts = selectedKey.split('-');
      var sg = { year: +selParts[0], month: +selParts[1], day: +selParts[2] };
      var sh = gregorianToHijri(sg.year, sg.month, sg.day, off);
      var sFasted = isDayFasted(st, selectedKey);
      var sOcc = getIslamicOccasion(sh.month, sh.day);
      var sDow = (gregorianToJdn(sg.year, sg.month, sg.day) + 1) % 7;
      var sSunnah = [];
      if (sDow === 1) sSunnah.push(tr('Monday Sunnah Fast', 'پیر کا مسنون روزہ'));
      if (sDow === 4) sSunnah.push(tr('Thursday Sunnah Fast', 'جمعرات کا مسنون روزہ'));
      if (sh.day >= 13 && sh.day <= 15) sSunnah.push(tr('Ayyam al-Beed (White Days)', 'ایامِ بیض (۱۳-۱۵)'));
      if (sOcc) sSunnah.push(tr(sOcc.en, sOcc.ur));

      html += '<div class="dsm-card">';
      html += '<div class="dsm-row-between" style="margin-bottom:8px;">';
      html += '<div><strong>' + sh.day + ' ' + esc(isUr() ? HIJRI_MONTHS_UR[sh.month] : HIJRI_MONTHS_EN[sh.month]) + ' ' + sh.year + (isUr() ? ' ہجری' : ' AH') + '</strong>';
      html += '<div class="dsm-muted">' + esc(selectedKey) + '</div></div>';
      html += '<button type="button" class="dsm-btn ' + (sFasted ? 'dsm-btn-primary' : '') + ' dsm-btn-sm" id="dsm-toggle-fast">' + (sFasted ? esc(tr('Fasted ✓', 'روزہ رکھا ✓')) : esc(tr('Mark Fasted', 'روزہ درج کریں'))) + '</button>';
      html += '</div>';
      if (sSunnah.length) {
        html += '<div class="dsm-chips" style="margin-bottom:10px;">';
        sSunnah.forEach(function (s) { html += '<span class="dsm-source-pill">' + esc(s) + '</span>'; });
        html += '</div>';
      }
      html += '<div style="padding-top:10px;border-top:1px solid var(--dsm-border);">';
      html += '<label for="dsm-date-inspect" class="dsm-muted" style="display:block;margin-bottom:6px;font-weight:700;">' + esc(tr('Gregorian ↔ Hijri Date Inspector', 'عیسوی ↔ ہجری تاریخ تبدیل کریں')) + '</label>';
      html += '<input type="date" id="dsm-date-inspect" class="dsm-input" value="' + esc(selectedKey) + '">';
      html += '</div></div>';

      html += '</div>';
      root.innerHTML = html;

      root.querySelectorAll('[data-hoff]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          st.hijriOffset = parseInt(b.getAttribute('data-hoff'), 10) || 0;
          saveState(); draw();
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
          if (selectedKey === gk) {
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
        var nh = gregorianToHijri(+p[0], +p[1], +p[2], st.hijriOffset || 0);
        viewYear = nh.year; viewMonth = nh.month;
        draw();
      });
    }

    draw();
    return function () { runCleanups(); };
  }

  // --- View: 'salat-qaza' (Plate 11 Right - Compassionate Qaza-e-Umri Tracker) ---
  function renderSalatQaza(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var qz = st.qaza;
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Qaza-e-Umri', 'قضائے عمری'), { back: 'salat', product: 'salat', showSearch: false });

    var showSetup = (qz.totalInitial === 0 && (qz.fajr + qz.dhuhr + qz.asr + qz.maghrib + qz.isha + qz.witr) === 0);
    var showPinBox = false;
    var PRAYERS_6 = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr'];

    function draw() {
      // Respect optional Private PIN Lock (Qaza PIN or shared Mamulat Private PIN)
      var activePin = qz.pin || (st.mamulat && st.mamulat.privatePin) || '';
      if (activePin && !_qazaSessionUnlocked) {
        var lockHtml = '<div class="dsm-wrap"><div class="dsm-card" style="text-align:center;padding:28px 18px;">' +
          '<h2 class="dsm-title" style="margin-bottom:6px;">' + esc(tr('Private Qaza Tracker Locked', 'قضائے عمری لاک ہے')) + '</h2>' +
          '<p class="dsm-muted" style="margin-bottom:14px;">' + esc(tr('Enter your 4-digit private device PIN to view your Qaza progress.', 'اپنا ۴ ہندسوں کا ذاتی پن درج کریں۔')) + '</p>' +
          '<input type="password" inputmode="numeric" maxlength="6" id="dsm-pin-unlock" class="dsm-input" style="max-width:200px;margin:0 auto 12px;text-align:center;font-size:1.3rem;letter-spacing:0.3em;" placeholder="••••">' +
          '<div><button type="button" class="dsm-btn dsm-btn-primary" id="dsm-pin-go">' + esc(tr('Unlock Tracker', 'کھولیں')) + '</button></div>' +
          '</div></div>';
        root.innerHTML = lockHtml;
        var goBtn = root.querySelector('#dsm-pin-go');
        var pInp = root.querySelector('#dsm-pin-unlock');
        var tryUnlock = function () {
          if (pInp && pInp.value === activePin) {
            _qazaSessionUnlocked = true;
            haptic(15);
            draw();
          } else {
            toast(tr('Incorrect PIN', 'غلط پن'));
          }
        };
        if (goBtn) goBtn.addEventListener('click', tryUnlock);
        if (pInp) pInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') tryUnlock(); });
        return;
      }

      var remaining = PRAYERS_6.reduce(function (sum, k) { return sum + (qz[k] || 0); }, 0);
      var baseTotal = Math.max(qz.totalInitial || 0, remaining);
      var completed = Math.max(0, baseTotal - remaining);
      var pct = baseTotal > 0 ? Math.min(100, Math.round((completed / baseTotal) * 100)) : 0;

      // Est. Finish date at 1 full Qaza day (6 prayers) per day
      var daysLeft = Math.ceil(remaining / 6);
      var finishDt = new Date(Date.now() + daysLeft * 86400000);
      var estFinishStr = remaining === 0
        ? tr('All Set / Complete', 'مکمل')
        : finishDt.toLocaleDateString(isUr() ? 'ur-PK' : 'en-US', { month: 'short', year: 'numeric' });

      var circ = 2 * Math.PI * 52;
      var dashOffset = circ * (1 - pct / 100);

      var html = '<div class="dsm-wrap">';

      // Top Header Badges
      html += '<div class="dsm-row-between" style="margin-bottom:10px;">';
      html += '<span class="dsm-source-pill">' + esc(tr('Hanafi (incl. Witr)', 'حنفی (مع وتر)')) + '</span>';
      html += '<div class="dsm-row">';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-qaza-setup-btn">' + esc(tr('Calculator', 'کیلکولیٹر')) + '</button>';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-qaza-pin-btn">' + (qz.pin ? esc(tr('PIN On 🔒', 'پن آن 🔒')) : esc(tr('Set PIN', 'پن لگائیں'))) + '</button>';
      html += '</div></div>';

      // Optional PIN Settings Panel
      if (showPinBox) {
        html += '<div class="dsm-card">';
        html += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(tr('Private Device PIN Lock', 'ذاتی پن لاک')) + '</strong>';
        html += '<button type="button" class="dsm-clear-btn" id="dsm-pin-close" aria-label="Close">✕</button></div>';
        html += '<div class="dsm-row">';
        html += '<input type="password" inputmode="numeric" maxlength="6" id="dsm-pin-new" class="dsm-input" placeholder="' + esc(tr('4-digit PIN (blank to remove)', '۴ ہندسوں کا پن')) + '" value="' + esc(qz.pin) + '">';
        html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-pin-save">' + esc(tr('Save', 'محفوظ')) + '</button>';
        html += '</div>';
        if (qz.pin) {
          html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-pin-locknow" style="margin-top:8px;">' + esc(tr('Lock Now', 'ابھی لاک کریں')) + '</button>';
        }
        html += '</div>';
      }

      var isFreshEmpty = (remaining === 0 && (qz.totalInitial || 0) === 0);

      if (isFreshEmpty) {
        // Serene Welcoming Setup Card (no misleading 0% ring or 6 bulky zeroed cards)
        html += '<div class="dsm-card">';
        html += '<div style="text-align:center;margin-bottom:14px;">';
        html += '<span class="dsm-tile-icon" style="margin:0 auto 8px;">' + aeIcon('qaza', 'qaza') + '</span>';
        html += '<h2 class="dsm-title" style="margin-bottom:4px;">' + esc(tr('Begin Your Qaza-e-Umri Plan', 'قضائے عمری کا پُرسکون آغاز')) + '</h2>';
        html += '<p class="dsm-muted" style="margin:0;">' + esc(tr('Estimate missed prayers with compassion and track them privately on your device.', 'چھوٹی ہوئی نمازوں کا نرمی سے حساب لگائیں اور صرف اپنے فون پر نجی طور پر درج کریں۔')) + '</p>';
        html += '</div>';
        html += '<div class="dsm-row" style="flex-wrap:wrap;margin-bottom:10px;">';
        html += '<label style="flex:1;min-width:105px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Years Missed', 'چھوٹے سال')) + '</span><input type="number" min="0" max="80" id="dsm-qz-yrs" class="dsm-input" value="1"></label>';
        html += '<label style="flex:1;min-width:105px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Months Missed', 'چھوٹے مہینے')) + '</span><input type="number" min="0" max="11" id="dsm-qz-mos" class="dsm-input" value="0"></label>';
        html += '<label style="flex:1;min-width:140px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Female Exemption Days/Mo', 'خواتین کے عذر کے دن/ماہ')) + '</span><input type="number" min="0" max="10" id="dsm-qz-ex" class="dsm-input" value="' + (qz.femaleExemptionDays || 0) + '"></label>';
        html += '</div>';
        html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-qz-apply" style="width:100%;min-height:52px;">' + esc(tr('Calculate & Start Tracking', 'حساب لگائیں اور شروع کریں')) + '</button>';
        html += '</div>';

        // Compact Quick Manual Controls (keeps #dsm-qz-log-day & [data-qz-done] accessible without bulky zeroed cards)
        html += '<div class="dsm-card" style="padding:12px 14px;">';
        html += '<div class="dsm-row-between" style="margin-bottom:8px;"><span class="dsm-muted" style="font-size:0.82rem;font-weight:700;">' + esc(tr('Quick Manual Log', 'فوری دستی اندراج')) + '</span>';
        html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-qz-log-day">' + esc(tr('+ Log 1 Full Qaza Day', '+ ۱ مکمل قضا دن')) + '</button></div>';
        html += '<div class="dsm-qz-mini-grid">';
        PRAYERS_6.forEach(function (pk) {
          html += '<button type="button" class="dsm-qz-mini-btn" data-qz-done="' + pk + '" aria-label="' + esc(tr('Log 1 prayed ', 'ادا درج کریں ') + prayerLabel(pk)) + '">' + esc(prayerLabel(pk)) + ' · ' + (qz[pk] || 0) + '</button>';
        });
        html += '</div></div>';
      } else {
        // Calm SVG Progress Ring Hero
        html += '<div class="dsm-card" style="text-align:center;">';
        html += '<svg viewBox="0 0 130 130" style="width:136px;height:136px;display:block;margin:0 auto 8px;" aria-label="' + pct + '% Complete">' +
          '<circle cx="65" cy="65" r="52" fill="none" stroke="var(--dsm-surface-2)" stroke-width="10"/>' +
          '<circle cx="65" cy="65" r="52" fill="none" stroke="var(--dsm-emerald)" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dashOffset.toFixed(1) + '" transform="rotate(-90 65 65)"/>' +
          '<text x="65" y="62" text-anchor="middle" fill="var(--dsm-text)" font-size="22" font-weight="800">' + pct + '%</text>' +
          '<text x="65" y="80" text-anchor="middle" fill="var(--dsm-muted)" font-size="10" font-weight="600">' + esc(tr('Complete', 'مکمل')) + '</text>' +
          '</svg>';
        html += '<div style="font-weight:700;font-size:0.96rem;">' + esc(tr('Remaining: ', 'باقی نمازیں: ')) + remaining.toLocaleString() + ' · ' + esc(tr('Logged Days: ', 'ادا شدہ دن: ')) + (qz.loggedDays || 0) + '</div>';
        html += '<div class="dsm-muted" style="margin-top:4px;">' + esc(tr('At 1 full Qaza day/day · Est. Finish: ', 'روزانہ ۱ مکمل قضا دن کے حساب سے · متوقع تکمیل: ')) + '<strong>' + esc(estFinishStr) + '</strong></div>';
        html += '</div>';

        // Collapsible Setup / Calculator Card (with Female Exemption Days/Month)
        if (showSetup) {
          html += '<div class="dsm-card">';
          html += '<strong style="display:block;margin-bottom:8px;">' + esc(tr('Qaza-e-Umri Calculator', 'قضائے عمری کیلکولیٹر')) + '</strong>';
          html += '<div class="dsm-row" style="flex-wrap:wrap;margin-bottom:8px;">';
          html += '<label style="flex:1;min-width:110px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Years Missed', 'چھوٹے سال')) + '</span><input type="number" min="0" max="80" id="dsm-qz-yrs" class="dsm-input" value="1"></label>';
          html += '<label style="flex:1;min-width:110px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Months Missed', 'چھوٹے مہینے')) + '</span><input type="number" min="0" max="11" id="dsm-qz-mos" class="dsm-input" value="0"></label>';
          html += '<label style="flex:1;min-width:140px;"><span class="dsm-muted" style="font-size:0.78rem;">' + esc(tr('Female Exemption Days/Mo', 'خواتین کے عذر کے دن/ماہ')) + '</span><input type="number" min="0" max="10" id="dsm-qz-ex" class="dsm-input" value="' + (qz.femaleExemptionDays || 0) + '"></label>';
          html += '</div>';
          html += '<button type="button" class="dsm-btn dsm-btn-gold" id="dsm-qz-apply" style="width:100%;">' + esc(tr('Calculate & Populate Counts', 'حساب لگائیں اور درج کریں')) + '</button>';
          html += '</div>';
        }

        // Primary 1-Tap CTA: + Log 1 Full Qaza Day (6 Prayers)
        html += '<button type="button" class="dsm-btn dsm-btn-primary" id="dsm-qz-log-day" style="width:100%;font-size:1rem;min-height:54px;">' +
          esc(tr('+ Log 1 Full Qaza Day (6 Prayers)', '+ ۱ مکمل قضا دن درج کریں (۶ نمازیں)')) + '</button>';

        // 2x3 Per-Prayer Cards
        html += '<div class="dsm-qaza-grid">';
        PRAYERS_6.forEach(function (pk) {
          var val = qz[pk] || 0;
          html += '<div class="dsm-qaza-card">';
          html += '<strong style="font-size:0.95rem;">' + esc(prayerLabel(pk)) + '</strong>';
          html += '<div class="dsm-qaza-num">' + val.toLocaleString() + '</div>';
          html += '<div class="dsm-row" style="width:100%;">';
          html += '<button type="button" class="dsm-btn dsm-btn-sm" data-qz-undo="' + pk + '" style="flex:1;" aria-label="' + esc(tr('Undo 1 ', 'واپس کریں ') + prayerLabel(pk)) + '">-1</button>';
          html += '<button type="button" class="dsm-btn dsm-btn-primary dsm-btn-sm" data-qz-done="' + pk + '" style="flex:1;" aria-label="' + esc(tr('Log 1 prayed ', 'ادا درج کریں ') + prayerLabel(pk)) + '">+1</button>';
          html += '</div></div>';
        });
        html += '</div>';
      }

      // Bottom Makruh Guard Note
      html += '<div class="dsm-card" style="padding:12px;text-align:center;background:var(--dsm-surface-2);">';
      html += '<span class="dsm-muted" style="font-size:0.82rem;">' + esc(tr('Private on device · Avoid Makruh times (Sunrise, Zawal, Sunset)', 'صرف آپ کے فون پر محفوظ · مکروہ اوقات (طلوع، زوال، غروب) میں قضا نہ پڑھیں')) + '</span>';
      html += '</div>';

      html += '</div>';
      root.innerHTML = html;

      var setupBtn = root.querySelector('#dsm-qaza-setup-btn');
      if (setupBtn) setupBtn.addEventListener('click', function () { showSetup = !showSetup; draw(); });
      var pinBtn = root.querySelector('#dsm-qaza-pin-btn');
      if (pinBtn) pinBtn.addEventListener('click', function () { showPinBox = !showPinBox; draw(); });
      var pinClose = root.querySelector('#dsm-pin-close');
      if (pinClose) pinClose.addEventListener('click', function () { showPinBox = false; draw(); });
      var pinSave = root.querySelector('#dsm-pin-save');
      if (pinSave) pinSave.addEventListener('click', function () {
        var v = (root.querySelector('#dsm-pin-new').value || '').trim();
        qz.pin = v;
        _qazaSessionUnlocked = true;
        saveState();
        showPinBox = false;
        toast(v ? tr('Private PIN saved', 'ذاتی پن محفوظ ہو گیا') : tr('PIN lock removed', 'پن لاک ہٹا دیا گیا'));
        draw();
      });
      var pinLockNow = root.querySelector('#dsm-pin-locknow');
      if (pinLockNow) pinLockNow.addEventListener('click', function () { _qazaSessionUnlocked = false; draw(); });

      var applyBtn = root.querySelector('#dsm-qz-apply');
      if (applyBtn) applyBtn.addEventListener('click', function () {
        var yrs = Math.max(0, parseInt(root.querySelector('#dsm-qz-yrs').value, 10) || 0);
        var mos = Math.max(0, parseInt(root.querySelector('#dsm-qz-mos').value, 10) || 0);
        var ex = Math.min(10, Math.max(0, parseInt(root.querySelector('#dsm-qz-ex').value, 10) || 0));
        var totalMonths = yrs * 12 + mos;
        var rawDays = Math.round(yrs * 365.25 + mos * 30.4375);
        var exemptDays = Math.round(totalMonths * ex);
        var netDays = Math.max(0, rawDays - exemptDays);
        PRAYERS_6.forEach(function (pk) { qz[pk] = netDays; });
        qz.totalInitial = netDays * 6;
        qz.loggedDays = 0;
        qz.femaleExemptionDays = ex;
        saveState();
        showSetup = false;
        haptic(16);
        toast(tr('Calculated: ', 'حساب مکمل: ') + netDays + ' ' + tr('days', 'دن'));
        draw();
      });

      var logDayBtn = root.querySelector('#dsm-qz-log-day');
      if (logDayBtn) logDayBtn.addEventListener('click', function () {
        var any = false;
        PRAYERS_6.forEach(function (pk) {
          if (qz[pk] > 0) { qz[pk]--; any = true; }
        });
        if (any) {
          qz.loggedDays = (qz.loggedDays || 0) + 1;
          saveState();
          haptic(18);
          toast(tr('MashaAllah! 1 full Qaza day logged.', 'ماشاء اللہ! ۱ مکمل قضا دن درج ہو گیا۔'));
          draw();
        } else {
          toast(tr('Set initial missed counts in Calculator first.', 'پہلے کیلکولیٹر میں قضا کی تعداد درج کریں۔'));
        }
      });

      root.querySelectorAll('[data-qz-done]').forEach(function (b) {
        b.addEventListener('click', function () {
          var pk = b.getAttribute('data-qz-done');
          if (qz[pk] > 0) {
            qz[pk]--;
            saveState();
            haptic(12);
            draw();
          }
        });
      });
      root.querySelectorAll('[data-qz-undo]').forEach(function (b) {
        b.addEventListener('click', function () {
          var pk = b.getAttribute('data-qz-undo');
          qz[pk] = (qz[pk] || 0) + 1;
          if (qz.totalInitial < qz[pk] * 6) qz.totalInitial = Math.max(qz.totalInitial, PRAYERS_6.reduce(function (s, k) { return s + qz[k]; }, 0));
          saveState();
          haptic(10);
          draw();
        });
      });
    }

    draw();
    return function () { runCleanups(); };
  }

  // =========================================================================
  // 7. PRODUCT 6: MASAAIL DATA & VIEWS ('masaail', 'masaail-cat')
  // =========================================================================

  var MASAAIL_CATEGORIES = [
    { id: 'aqaaid', en: 'Aqaaid', ur: 'عقائد و ایمان', subEn: 'Beliefs & Foundations', subUr: 'توحید، رسالت و ایمان', icon: 'book', aeKey: 'aqaaid' },
    { id: 'taharat', en: 'Taharat', ur: 'طہارت و پاکی', subEn: 'Wudu, Ghusl & Purity', subUr: 'وضو، غسل اور تیمم', icon: 'drop', aeKey: 'taharat', hasVisual: true },
    { id: 'salat', en: 'Salat', ur: 'مسائلِ نماز', subEn: '51 Sunnahs & Rulings', subUr: '۵۱ سنتیں اور احکام', icon: 'mosque', aeKey: 'salat', hasVisual: true },
    { id: 'tijarat', en: 'Tijarat & Mulazimat', ur: 'تجارت و ملازمت', subEn: 'Halal Trade & Work', subUr: 'حلال روزی و معاملات', icon: 'scale', aeKey: 'tijarat' },
    { id: 'fasting', en: 'Fasting', ur: 'روزہ و اعتکاف', subEn: "Ramadan & I'tikaf", subUr: 'رمضان، قضا اور اعتکاف', icon: 'crescent', aeKey: 'fasting' },
    { id: 'misc', en: 'Misc. Masaail', ur: 'متفرق مسائل', subEn: 'Zakat, Hajj & Nikah', subUr: 'زکوٰۃ، حج اور نکاح', icon: 'layers', aeKey: 'misc' }
  ];

  // Supplemental curated Tijarat items to enrich Tijarat & Mulazimat alongside AE_EXTRA_MASAAIL
  var EXTRA_TIJARAT_CURATED = [
    {
      id: 'tij_06',
      hukm: 'Fard',
      source: 'Sahih al-Bukhari · Kitab al-Buyu',
      qEn: 'Is giving full weight and measure obligatory in trade?',
      qUr: 'کیا تجارت میں ناپ تول پورا کرنا فرض ہے؟',
      aEn: "Yes. Fulfilling weights and measures honestly is strictly obligatory (Qur'an 83:1-3). Short-changing customers or altering product quantities without disclosure is a major sin and invalidates barakah in earnings.",
      aUr: 'جی ہاں، ناپ تول پورا کرنا فرض ہے (سورۃ المطففین ۱-۳)۔ ناپ تول میں کمی کرنا یا مقدار چھپا کر کم دینا کبیرہ گناہ اور رزق کی بے برکتی کا سبب ہے۔'
    },
    {
      id: 'tij_07',
      hukm: 'Wajib',
      source: 'Al-Hidayah · Kitab al-Qard',
      qEn: 'What is the Hanafi ruling on delaying repayment of debt when able to pay?',
      qUr: 'استطاعت کے باوجود قرض کی واپسی میں ٹال مٹول کرنے کا کیا حکم ہے؟',
      aEn: 'Delaying debt repayment despite having the financial ability is Zulm (oppression) and sinful. Paying debts promptly on or before the agreed date is Wajib, and showing leniency to a genuinely struggling debtor is highly rewarded.',
      aUr: 'وسعت اور استطاعت کے باوجود قرض واپس کرنے میں ٹال مٹول کرنا ظلم اور گناہ ہے۔ مقررہ وقت پر قرض ادا کرنا واجب ہے، اور تنگدست مقروض کو مہلت دینا بڑے اجر کا کام ہے۔'
    },
    {
      id: 'tij_08',
      hukm: 'Sunnah',
      source: 'Radd al-Muhtar · Kitab al-Sharikah',
      qEn: 'How should Islamic business partnerships (Sharikah / Mudarabah) be structured?',
      qUr: 'اسلامی شراکت داری (مضاربت و شرکت) میں نفع و نقصان کا اصول کیا ہے؟',
      aEn: 'Profit shares must be agreed upon as a clear percentage ratio (e.g. 50/50 or 60/40) rather than a fixed guaranteed monetary sum. Financial loss is borne strictly in proportion to each partner\'s invested capital.',
      aUr: 'نفع کی تقسیم طے شدہ فیصد (مثلاً ۵۰/۵۰ یا ۶۰/۴۰) پر ہونی چاہیے، نہ کہ متعین ماہانہ رقم پر۔ اور مالی نقصان ہر شریک کے سرمائے کے تناسب سے برداشت کیا جائے گا۔'
    }
  ];

  // Interactive Visual Steps data for Taharat
  var TAHARAT_VISUAL_SECTIONS = [
    {
      titleEn: 'Wudu (Ablution) - 4 Fard & Complete Sunnah Sequence',
      titleUr: 'وضو کا مسنون طریقہ - ۴ فرائض اور مکمل سنتیں',
      steps: [
        { num: 1, hukm: 'Sunnah', en: 'Make Niyyah (intention) and recite Bismillah', ur: 'نیت کریں اور بسم اللہ پڑھیں', ar: 'بِسْمِ اللّٰهِ الْعَظِيْمِ وَالْحَمْدُ لِلّٰهِ عَلٰى دِيْنِ الْإِسْلَامِ' },
        { num: 2, hukm: 'Sunnah', en: 'Wash both hands up to the wrists 3 times (interlacing fingers)', ur: 'دونوں ہاتھ گٹوں تک ۳ مرتبہ دھوئیں اور انگلیوں کا خلال کریں' },
        { num: 3, hukm: 'Sunnah', en: 'Rinse the mouth 3 times thoroughly (use Miswak if available)', ur: '۳ مرتبہ کلی کریں اور مسواک کریں' },
        { num: 4, hukm: 'Sunnah', en: 'Sniff water into nostrils 3 times and clean with left hand', ur: 'ناک میں ۳ مرتبہ پانی چڑھائیں اور بائیں ہاتھ سے صاف کریں' },
        { num: 5, hukm: 'Fard', en: 'FARD 1: Wash entire face from hairline to chin and ear to ear (3x)', ur: 'فرض ۱: پورا چہرہ پیشانی کے بالوں سے ٹھوڑی کے نیچے تک اور ایک کان کی لو سے دوسرے کان تک ۳ بار دھوئیں' },
        { num: 6, hukm: 'Fard', en: 'FARD 2: Wash both arms including elbows thoroughly (right then left, 3x)', ur: 'فرض ۲: دونوں ہاتھ کہنیوں سمیت ۳ بار دھوئیں (پہلے دایاں پھر بایاں)' },
        { num: 7, hukm: 'Fard', en: 'FARD 3: Masah (wipe) over at least one-fourth of the head (Sunnah: full head + ears + nape once)', ur: 'فرض ۳: کم از کم چوتھائی سر کا مسح (سنت: پورے سر، کانوں اور گردن کا مسح)' },
        { num: 8, hukm: 'Fard', en: 'FARD 4: Wash both feet including ankles thoroughly (right then left, 3x, interlacing toes)', ur: 'فرض ۴: دونوں پاؤں ٹخنوں سمیت ۳ بار دھوئیں اور انگلیوں کا خلال کریں' },
        { num: 9, hukm: 'Sunnah', en: 'Recite the Masnoon Dua after Wudu', ur: 'وضو کے بعد کی مسنون دعا پڑھیں', ar: 'أَشْهَدُ أَنْ لَّاۤ إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِيْكَ لَهٗ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهٗ وَرَسُوْلُهٗ ۝ اَللّٰهُمَّ اجْعَلْنِيْ مِنَ التَّوَّابِيْنَ وَاجْعَلْنِيْ مِنَ الْمُتَطَهِّرِيْنَ' }
      ]
    },
    {
      titleEn: 'Ghusl (Ritual Bath) - 3 Fard Essentials (Hanafi)',
      titleUr: 'غسل کے ۳ فرائض (فقہ حنفی)',
      steps: [
        { num: 1, hukm: 'Fard', en: 'FARD 1 (Madmadah): Rinse the mouth thoroughly so water reaches every part', ur: 'فرض ۱: کلی کرنا کہ پورے منہ میں پانی پہنچ جائے' },
        { num: 2, hukm: 'Fard', en: 'FARD 2 (Istinshaq): Draw water into the nostrils up to the soft bone', ur: 'فرض ۲: ناک کی نرم ہڈی تک پانی پہنچانا' },
        { num: 3, hukm: 'Fard', en: 'FARD 3: Pour water over the entire body so not even a hair-breadth remains dry', ur: 'فرض ۳: پورے جسم پر اس طرح پانی بہانا کہ بال برابر جگہ بھی خشک نہ رہے' }
      ]
    },
    {
      titleEn: 'Tayammum (Dry Ablution When Water Is Unavailable)',
      titleUr: 'تیمم کا طریقہ (پانی نہ ملنے یا عذر کی صورت میں)',
      steps: [
        { num: 1, hukm: 'Fard', en: 'FARD 1: Make Niyyah (intention) of Tayammum for purity/Salah', ur: 'فرض ۱: پاکی یا نماز کے لیے تیمم کی نیت کرنا' },
        { num: 2, hukm: 'Fard', en: 'FARD 2: Strike both palms on pure earth/stone, shake off excess, and wipe the entire face', ur: 'فرض ۲: پاک مٹی یا پتھر پر دونوں ہاتھ مار کر جھاڑیں اور پورے چہرے کا مسح کریں' },
        { num: 3, hukm: 'Fard', en: 'FARD 3: Strike palms a second time and wipe both arms completely including the elbows', ur: 'فرض ۳: دوسری بار ہاتھ مار کر دونوں بازوؤں کا کہنیوں سمیت مسح کریں' }
      ]
    }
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
    // ibadat chapters
    if (/fasting|roza|ramadan|moon sighting|i'tikaf|kaffarah|missed fasts|niyyah.*fast/.test(t)) return 'fasting';
    if (/zakah|nisab|sadaqah|vow|nadhr|hajj|nikah/.test(t)) return 'misc';
    if (/wudu|ghusl|masah|impurity|najasat|istinja|water|wells|tayammum|first condition|purity of clothes|purity of the place/.test(t)) return 'taharat';
    return 'salat';
  }

  function detectHukm(chTitle, qEn, aEn) {
    var s = ((chTitle || '') + ' ' + (qEn || '') + ' ' + (aEn || '')).toLowerCase();
    if (/\bfard\b|\bfara['’]?id\b|\bobligatory\b|\bpillar\b|\barkan\b|\bcondition\b/.test(s)) return 'Fard';
    if (/\bwajib\b|\bwajibat\b|\bnecessary\b|\bwitr\b|\bkaffarah\b|\bsadaqah al-fitr\b|\bsajdah sahw\b/.test(s)) return 'Wajib';
    if (/\bsunnah\b|\bmustahabb\b|\brecommended\b|\bdesirable\b|\bnafl\b|\btarawih\b/.test(s)) return 'Sunnah';
    return 'Ruling';
  }

  function buildAllMasaail() {
    if (_masaailCache) return _masaailCache;
    var out = [];

    // 1. All 684 Taleem-ul-Islam Q&As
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
          out.push({
            id: it.id || ('qa_' + out.length),
            cat: cat,
            hukm: detectHukm(ch.titleEn, it.qEn, it.aEn),
            chapterEn: cleanDash(ch.titleEn || ''),
            chapterUr: cleanDash(ch.titleUr || ''),
            qEn: cleanDash(it.qEn || ''),
            qUr: cleanDash(it.qUr || ''),
            aEn: fullAEn.trim(),
            aUr: fullAUr.trim(),
            arBlocks: arList,
            source: 'Taleem-ul-Islam · Part ' + (it.part || ch.part || 1) + (it.bookPage ? (' (p. ' + it.bookPage + ')') : '')
          });
        });
      });
    }

    // 2. Merge 51 Hanafi Sunnahs of Salah into 'salat'
    var s51 = Array.isArray(global.AE_SUNNAHS_51) ? global.AE_SUNNAHS_51 : [];
    s51.forEach(function (s) {
      out.push({
        id: 'sunnah51_' + s.num,
        cat: 'salat',
        hukm: s.hukm || 'Sunnah',
        chapterEn: '51 Sunnahs of Salah · ' + cleanDash(s.stage || ''),
        chapterUr: 'نماز کی ۵۱ سنتیں',
        qEn: 'Salah Sunnah #' + s.num + ' (' + cleanDash(s.stage || '') + ')',
        qUr: 'نماز کی سنت #' + s.num,
        aEn: cleanDash(s.en || ''),
        aUr: cleanDash(s.ur || ''),
        arBlocks: [],
        source: '51 Verified Hanafi Sunnahs of Salah · Classical Fiqh'
      });
    });

    // 3. Merge AE_EXTRA_MASAAIL (tijarat, fasting, misc) + curated Tijarat
    var ext = global.AE_EXTRA_MASAAIL || {};
    ['tijarat', 'fasting', 'misc'].forEach(function (k) {
      var arr = Array.isArray(ext[k]) ? ext[k] : [];
      arr.forEach(function (it) {
        out.push({
          id: it.id,
          cat: k,
          hukm: it.hukm || 'Ruling',
          chapterEn: k.charAt(0).toUpperCase() + k.slice(1),
          chapterUr: '',
          qEn: cleanDash(it.qEn || ''),
          qUr: cleanDash(it.qUr || ''),
          aEn: cleanDash(it.aEn || ''),
          aUr: cleanDash(it.aUr || ''),
          arBlocks: [],
          source: cleanDash(it.source || 'Classical Hanafi Fiqh')
        });
      });
    });
    EXTRA_TIJARAT_CURATED.forEach(function (it) {
      out.push({
        id: it.id,
        cat: 'tijarat',
        hukm: it.hukm,
        chapterEn: 'Tijarat & Mulazimat',
        chapterUr: 'تجارت اور ملازمت',
        qEn: cleanDash(it.qEn),
        qUr: cleanDash(it.qUr),
        aEn: cleanDash(it.aEn),
        aUr: cleanDash(it.aUr),
        arBlocks: [],
        source: cleanDash(it.source)
      });
    });

    _masaailCache = out;
    return out;
  }

  function hukmBadgeHtml(hukm) {
    var h = (hukm || 'Ruling').toLowerCase();
    var cls = h === 'fard' ? 'dsm-hukm-fard' : (h === 'wajib' ? 'dsm-hukm-wajib' : (h === 'sunnah' ? 'dsm-hukm-sunnah' : 'dsm-hukm-ruling'));
    var lbl = h === 'fard' ? tr('FARD', 'فرض') : (h === 'wajib' ? tr('WAJIB', 'واجب') : (h === 'sunnah' ? tr('SUNNAH', 'سنت') : tr('RULING', 'مسئلہ')));
    return '<span class="dsm-hukm ' + cls + '">' + esc(lbl) + '</span>';
  }

  // --- View: 'masaail' (Product 6 Hub) ---
  function renderMasaailHub(arg1, arg2) {
    runCleanups();
    injectStyles();
    ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;
    setTopbar(tr('Masaail', 'مسائلِ شریعت'), { back: 'home', product: 'masaail', showSearch: true, showLang: true });

    var allItems = buildAllMasaail();
    var query = '';
    var expandedId = '';
    var counts = {};
    MASAAIL_CATEGORIES.forEach(function (c) { counts[c.id] = 0; });
    allItems.forEach(function (it) { if (counts[it.cat] !== undefined) counts[it.cat]++; });

    // Mount static shell once so #dsm-ms-q NEVER loses focus on Android WebView IME
    var shellHtml = '<div class="dsm-wrap">';
    shellHtml += '<div class="dsm-search-box">';
    shellHtml += '<span style="color:var(--dsm-muted);display:inline-flex">' + ICONS.search + '</span>';
    shellHtml += '<input id="dsm-ms-q" class="dsm-search-input" type="search" value="" placeholder="' + esc(tr('Search rulings, Wudu, Salah, Fasting...', 'مسائل تلاش کریں (وضو، نماز، روزہ، زکوٰۃ...)')) + '" aria-label="' + esc(tr('Search Hanafi Masaail', 'مسائل تلاش کریں')) + '">';
    shellHtml += '<button type="button" id="dsm-ms-clear" class="dsm-clear-btn" aria-label="Clear" hidden>✕</button>';
    shellHtml += '</div>';
    shellHtml += '<div id="dsm-ms-results"></div>';

    // Signature 6-Tile Sanctuary Grid (2x3 centered)
    shellHtml += '<div class="dsm-grid-6 dsm-tile-grid">';
    MASAAIL_CATEGORIES.forEach(function (c) {
      shellHtml += '<button type="button" class="dsm-tile" data-ms-cat="' + c.id + '">';
      shellHtml += '<span class="dsm-tile-badge">' + counts[c.id] + '</span>';
      shellHtml += '<span class="dsm-tile-icon">' + aeIcon(c.aeKey, c.icon) + '</span>';
      shellHtml += '<span class="dsm-tile-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(tr(c.en, c.ur)) + '</span>';
      shellHtml += '<span class="dsm-tile-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(tr(c.subEn, c.subUr)) + '</span>';
      shellHtml += '</button>';
    });
    shellHtml += '</div>';

    // Footer Attribution
    shellHtml += '<div class="dsm-card" style="text-align:center;padding:12px;background:var(--dsm-surface-2);">';
    shellHtml += '<span class="dsm-muted" style="font-size:0.82rem;font-weight:600;">' + esc(tr('Verified Hanafi Fiqh · Taleem-ul-Islam & Classical Sources', 'مستند فقہ حنفی · تعلیم الاسلام اور کلاسیکی مصادر')) + '</span>';
    shellHtml += '</div>';
    shellHtml += '</div>';

    root.innerHTML = shellHtml;

    var qInp = root.querySelector('#dsm-ms-q');
    var clr = root.querySelector('#dsm-ms-clear');
    var resBox = root.querySelector('#dsm-ms-results');

    function updateMsResults() {
      if (clr) clr.hidden = !query;
      if (!resBox) return;
      var q = query.trim().toLowerCase();
      if (!q) { resBox.innerHTML = ''; return; }
      var matches = allItems.filter(function (it) {
        return (it.qEn + ' ' + it.qUr + ' ' + it.aEn + ' ' + it.aUr + ' ' + it.chapterEn + ' ' + it.source).toLowerCase().indexOf(q) !== -1;
      });
      var rHtml = '<div class="dsm-card" style="padding:12px;">';
      rHtml += '<div class="dsm-row-between" style="margin-bottom:8px;"><strong>' + esc(tr('Matching Rulings', 'متعلقہ مسائل')) + ' (' + matches.length + ')</strong></div>';
      if (!matches.length) {
        rHtml += '<p class="dsm-muted" style="margin:4px 0;">' + esc(tr('No rulings matched your search. Try Wudu, Riba, Qasr, Zakat, or Sunnah.', 'کوئی مسئلہ نہیں ملا۔ وضو، نماز، سود، قصر یا زکوٰۃ تلاش کریں۔')) + '</p>';
      } else {
        matches.slice(0, 15).forEach(function (it) {
          var isOpen = expandedId === it.id;
          rHtml += '<div style="border:1px solid var(--dsm-border);border-radius:14px;padding:12px;margin-bottom:8px;background:var(--dsm-surface-2);">';
          rHtml += '<button type="button" data-ms-exp="' + esc(it.id) + '" style="width:100%;border:0;background:transparent;text-align:start;color:var(--dsm-text);cursor:pointer;padding:0;">';
          rHtml += '<div class="dsm-row-between" style="margin-bottom:4px;">' + hukmBadgeHtml(it.hukm) + '<span class="dsm-muted" style="font-size:0.75rem;">' + esc(it.source) + '</span></div>';
          rHtml += '<strong class="' + (isUr() ? 'ae-ur' : '') + '" style="display:block;font-size:' + (isUr() ? '1.18rem' : '0.95rem') + ';">' + esc(tr(it.qEn, it.qUr)) + '</strong>';
          rHtml += '</button>';
          if (isOpen) {
            rHtml += '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--dsm-border);">';
            rHtml += '<div class="' + (isUr() ? 'ae-ur' : '') + '" style="white-space:pre-line;line-height:1.7;font-size:' + (isUr() ? '1.22rem' : '0.92rem') + ';">' + esc(tr(it.aEn, it.aUr)) + '</div>';
            rHtml += '<button type="button" class="dsm-btn dsm-btn-sm" data-ms-open-cat="' + esc(it.cat) + '" style="margin-top:8px;">' + esc(tr('Open in Category →', 'زمرے میں دیکھیں')) + '</button>';
            rHtml += '</div>';
          }
          rHtml += '</div>';
        });
      }
      rHtml += '</div>';
      resBox.innerHTML = rHtml;
    }

    if (qInp) qInp.addEventListener('input', function () {
      query = qInp.value;
      updateMsResults();
    });
    if (clr) clr.addEventListener('click', function () {
      query = ''; expandedId = '';
      if (qInp) { qInp.value = ''; qInp.focus(); }
      updateMsResults();
    });
    if (resBox) {
      resBox.addEventListener('click', function (ev) {
        var openCat = ev.target.closest('[data-ms-open-cat]');
        if (openCat) {
          navigate('masaail-cat', { cat: openCat.getAttribute('data-ms-open-cat') });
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

  // --- View: 'masaail-cat' (Plate 12 Right - Scholarly Hanafi Q&A Reader) ---
  function renderMasaailCat(arg1, arg2) {
    runCleanups();
    injectStyles();
    var st = ensureState();
    var ctx = resolveRenderArgs(arg1, arg2);
    var root = ctx.el;
    if (!root) return;

    var rawCat = (ctx.params && ctx.params.cat) || 'salat';
    var jumpQaId = (ctx.params && ctx.params.qaId) || '';
    var openVisualInit = (rawCat === 'sunnahs');
    var catId = openVisualInit ? 'salat' : rawCat;
    var validMasaailCats = ['aqaaid', 'taharat', 'salat', 'tijarat', 'fasting', 'misc'];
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
    var catMeta = MASAAIL_CATEGORIES.filter(function (c) { return c.id === catId; })[0] || MASAAIL_CATEGORIES[0];
    setTopbar(tr(catMeta.en, catMeta.ur), { back: 'masaail', product: 'masaail', showSearch: false, showLang: true });

    var allCatItems = allMasaailList.filter(function (it) { return it.cat === catId; });
    var activeFilter = openVisualInit ? 'visual' : 'all'; // 'all' | 'Fard' | 'Wajib' | 'Sunnah' | 'visual'
    var innerQ = (ctx.params && ctx.params.q && !openVisualInit) ? String(ctx.params.q) : '';
    var pageLimit = 30;
    var openCards = {};
    if (jumpQaId) openCards[jumpQaId] = true;
    var langOverride = {}; // cardId -> 'en' | 'ur'
    var sunnahStage = 'all';

    function drawVisualSteps() {
      var h = '';
      if (catId === 'taharat') {
        TAHARAT_VISUAL_SECTIONS.forEach(function (sec) {
          h += '<div class="dsm-card">';
          h += '<h3 class="dsm-title" style="margin-bottom:10px;font-size:1.02rem;">' + esc(tr(sec.titleEn, sec.titleUr)) + '</h3>';
          sec.steps.forEach(function (step) {
            h += '<div style="padding:10px 0;border-top:1px solid var(--dsm-border);">';
            h += '<div class="dsm-row" style="align-items:flex-start;">';
            h += '<span class="dsm-source-pill" style="min-width:30px;justify-content:center;">' + step.num + '</span>';
            h += '<div style="flex:1;min-width:0;">';
            h += '<div style="margin-bottom:4px;">' + hukmBadgeHtml(step.hukm) + '</div>';
            h += '<div style="font-weight:600;line-height:1.5;">' + esc(step.en) + '</div>';
            h += '<div class="ae-ur" dir="rtl" lang="ur" style="font-size:1.18rem;color:var(--dsm-muted);margin-top:2px;">' + esc(step.ur) + '</div>';
            if (step.ar) {
              h += '<div class="ae-ar" dir="rtl" lang="ar" style="font-size:1.35rem;margin-top:8px;padding:10px;background:var(--dsm-surface-2);border-radius:12px;text-align:center;">' + esc(step.ar) + '</div>';
            }
            h += '</div></div></div>';
          });
          h += '</div>';
        });
      } else if (catId === 'salat') {
        var s51 = Array.isArray(global.AE_SUNNAHS_51) ? global.AE_SUNNAHS_51 : [];
        var stages = ['all'];
        s51.forEach(function (s) { if (stages.indexOf(s.stage) === -1) stages.push(s.stage); });
        var doneCount = Object.keys(st.sunnahsDone).filter(function (k) { return st.sunnahsDone[k]; }).length;

        h += '<div class="dsm-banner-emerald" style="margin-bottom:12px;">';
        h += '<div class="dsm-row-between"><strong>' + esc(tr('51 Hanafi Sunnahs of Salah', 'نماز کی ۵۱ حنفی سنتیں')) + '</strong>';
        h += '<span class="dsm-banner-gold">' + doneCount + ' / ' + s51.length + ' ' + esc(tr('Practiced', 'معمول')) + '</span></div>';
        h += '<div class="dsm-banner-sub" style="margin-top:4px;">' + esc(tr('Grouped by posture from Takbir-e-Tahrimah to Salam. Tap any Sunnah to check it off.', 'تکبیر تحریمہ سے سلام تک ترتیب وار۔ عمل میں لانے پر چیک لگائیں۔')) + '</div>';
        h += '</div>';

        h += '<div class="dsm-chips">';
        stages.forEach(function (sg) {
          h += '<button type="button" class="dsm-chip' + (sunnahStage === sg ? ' is-active' : '') + '" data-sg="' + esc(sg) + '" style="min-height:40px;padding:6px 12px;">' + esc(sg === 'all' ? tr('All Stages (51)', 'تمام مراحل (۵۱)') : sg) + '</button>';
        });
        h += '</div>';

        var shown = s51.filter(function (s) { return sunnahStage === 'all' || s.stage === sunnahStage; });
        shown.forEach(function (s) {
          var isDone = !!st.sunnahsDone[s.num];
          h += '<button type="button" class="dsm-result-item" data-toggle-s51="' + s.num + '" style="' + (isDone ? 'border-color:var(--dsm-emerald);background:var(--dsm-emerald-soft);' : '') + '">';
          h += '<div class="dsm-row-between" style="width:100%;">';
          h += '<div class="dsm-row"><span class="dsm-source-pill">#' + pad2(s.num) + '</span><span class="dsm-muted" style="font-size:0.78rem;font-weight:700;">' + esc(s.stage) + '</span></div>';
          h += '<span style="font-weight:800;color:' + (isDone ? 'var(--dsm-emerald)' : 'var(--dsm-muted)') + ';">' + (isDone ? '✓' : '○') + '</span>';
          h += '</div>';
          h += '<div style="font-weight:600;line-height:1.5;margin-top:4px;">' + esc(s.en) + '</div>';
          h += '<div class="ae-ur" dir="rtl" lang="ur" style="font-size:1.18rem;color:var(--dsm-muted);width:100%;text-align:right;">' + esc(s.ur) + '</div>';
          h += '</button>';
        });
      }
      return h;
    }

    function renderCatResultsHtml() {
      var bmList = st.masaail.bookmarks;
      var q = innerQ.trim().toLowerCase();
      var filtered = allCatItems.filter(function (it) {
        var okF = activeFilter === 'all' || it.hukm === activeFilter;
        var okQ = !q || (it.qEn + ' ' + it.qUr + ' ' + it.aEn + ' ' + it.aUr + ' ' + it.chapterEn).toLowerCase().indexOf(q) !== -1;
        return okF && okQ;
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
        var isBm = bmList.indexOf(it.id) !== -1;

        rHtml += '<article class="dsm-card" style="padding:14px;">';
        rHtml += '<div class="dsm-row-between" style="margin-bottom:6px;">';
        rHtml += '<div class="dsm-row" style="flex-wrap:wrap;">' + hukmBadgeHtml(it.hukm) + '<span class="dsm-muted" style="font-size:0.76rem;">' + esc(it.source) + '</span></div>';
        rHtml += '<span class="dsm-muted" style="font-weight:700;">' + (isOpen ? '▴' : '▾') + '</span>';
        rHtml += '</div>';

        rHtml += '<button type="button" data-toggle-qa="' + esc(it.id) + '" style="width:100%;border:0;background:transparent;text-align:' + (useUr ? 'right' : 'start') + ';color:var(--dsm-text);cursor:pointer;padding:4px 0;">';
        rHtml += '<strong class="' + (useUr ? 'ae-ur' : '') + '" style="display:block;font-size:' + (useUr ? '1.25rem' : '0.98rem') + ';line-height:' + (useUr ? '2' : '1.45') + ';">' + esc(useUr ? (it.qUr || it.qEn) : (it.qEn || it.qUr)) + '</strong>';
        rHtml += '</button>';

        if (isOpen) {
          rHtml += '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--dsm-border);">';
          rHtml += '<div class="' + (useUr ? 'ae-ur' : '') + '" dir="' + (useUr ? 'rtl' : 'ltr') + '" style="white-space:pre-line;font-size:' + (useUr ? '1.24rem' : '0.94rem') + ';line-height:' + (useUr ? '2.05' : '1.65') + ';margin-bottom:10px;">' + esc(useUr ? (it.aUr || it.aEn) : (it.aEn || it.aUr)) + '</div>';

          if (it.arBlocks && it.arBlocks.length) {
            it.arBlocks.forEach(function (ab) {
              rHtml += '<div class="ae-ar" dir="rtl" lang="ar" style="font-size:1.35rem;padding:10px;background:var(--dsm-surface-2);border-radius:12px;margin-bottom:8px;text-align:center;">' + esc(ab) + '</div>';
            });
          }

          rHtml += '<div class="dsm-row-between" style="margin-top:8px;">';
          rHtml += '<button type="button" class="dsm-btn dsm-btn-sm" data-qa-lang="' + esc(it.id) + '">' + (useUr ? 'Switch to EN' : 'اردو میں پڑھیں') + '</button>';
          rHtml += '<div class="dsm-row">';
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
      var html = '<div class="dsm-wrap">';

      // Top back + count row
      html += '<div class="dsm-row-between" style="margin-bottom:10px;">';
      html += '<button type="button" class="dsm-btn dsm-btn-sm" id="dsm-ms-back">← ' + esc(tr('All Masaail', 'تمام مسائل')) + '</button>';
      html += '<span class="dsm-source-pill">' + allCatItems.length + ' ' + esc(tr('Rulings', 'مسائل')) + '</span>';
      html += '</div>';

      // Filter Chips: All | Fard | Wajib | Sunnah | Visual Steps (Taharat & Salat)
      var filters = [
        ['all', tr('All', 'سب')],
        ['Fard', tr('Fard', 'فرض')],
        ['Wajib', tr('Wajib', 'واجب')],
        ['Sunnah', tr('Sunnah', 'سنت')]
      ];
      if (catMeta.hasVisual) filters.push(['visual', tr('Visual Steps', 'تصویری و ترتیب وار')]);

      html += '<div class="dsm-chips">';
      filters.forEach(function (f) {
        html += '<button type="button" class="dsm-chip' + (activeFilter === f[0] ? ' is-active' : '') + '" data-mf="' + f[0] + '">' + esc(f[1]) + '</button>';
      });
      html += '</div>';

      if (activeFilter === 'visual') {
        html += drawVisualSteps();
      } else {
        // In-category search (mounted once; updates ONLY #dsm-cat-results on input!)
        html += '<div class="dsm-search-box">';
        html += '<span style="color:var(--dsm-muted);display:inline-flex">' + ICONS.search + '</span>';
        html += '<input id="dsm-cat-q" class="dsm-search-input" type="search" value="' + esc(innerQ) + '" placeholder="' + esc(tr('Filter in ' + catMeta.en + '...', catMeta.ur + ' میں تلاش کریں...')) + '">';
        html += '<button type="button" id="dsm-cat-clr" class="dsm-clear-btn" aria-label="Clear"' + (innerQ ? '' : ' hidden') + '>✕</button>';
        html += '</div>';
        html += '<div id="dsm-cat-results">' + renderCatResultsHtml() + '</div>';
      }

      html += '</div>';
      root.innerHTML = html;

      var backBtn = root.querySelector('#dsm-ms-back');
      if (backBtn) backBtn.addEventListener('click', function () { navigate('masaail'); });
      root.querySelectorAll('[data-mf]').forEach(function (b) {
        b.addEventListener('click', function () {
          haptic(10);
          activeFilter = b.getAttribute('data-mf');
          pageLimit = 30;
          draw();
        });
      });

      var catResEl = root.querySelector('#dsm-cat-results');
      var cClr = root.querySelector('#dsm-cat-clr');
      var cq = root.querySelector('#dsm-cat-q');
      function updateCatResults() {
        if (cClr) cClr.hidden = !innerQ;
        if (catResEl) catResEl.innerHTML = renderCatResultsHtml();
      }
      if (cq) cq.addEventListener('input', function () {
        innerQ = cq.value;
        updateCatResults();
      });
      if (cClr) cClr.addEventListener('click', function () {
        innerQ = '';
        if (cq) { cq.value = ''; cq.focus(); }
        updateCatResults();
      });

      if (catResEl) {
        catResEl.addEventListener('click', function (ev) {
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
          var bm = ev.target.closest('[data-qa-bm]');
          if (bm) {
            haptic(12);
            var bid = bm.getAttribute('data-qa-bm');
            var idx = st.masaail.bookmarks.indexOf(bid);
            if (idx === -1) { st.masaail.bookmarks.push(bid); toast(tr('Ruling saved', 'مسئلہ محفوظ ہو گیا')); }
            else { st.masaail.bookmarks.splice(idx, 1); toast(tr('Bookmark removed', 'بک مارک ہٹا دیا گیا')); }
            saveState();
            updateCatResults();
            return;
          }
          var cp = ev.target.closest('[data-qa-copy]');
          if (cp) {
            haptic(10);
            var cid = cp.getAttribute('data-qa-copy');
            var found = allCatItems.filter(function (x) { return x.id === cid; })[0];
            if (found) {
              var useUr = (langOverride[cid] || (isUr() ? 'ur' : 'en')) === 'ur';
              var txt = [useUr ? found.qUr : found.qEn, useUr ? found.aUr : found.aEn, found.source].filter(Boolean).join('\n\n');
              copyPlain(txt, tr('Ruling copied', 'مسئلہ کاپی ہو گیا'));
            }
          }
        });
      }

      // Visual Steps 51 Sunnahs handlers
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

    // Contextual Product Sheet for Salat
    if (typeof AE.registerProductSheet === 'function') {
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
