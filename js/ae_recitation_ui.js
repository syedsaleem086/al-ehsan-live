/* ==========================================================================
   Al-Ehsan Unified Recitation, Counter & Display Settings Engine
   Exports: window.AERecitation
   ES5-Compatible | Zero External Dependencies | Android WebView Safe
   ========================================================================== */
(function (global) {
  'use strict';

  var DEFAULT_READING = {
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
  };

  var VALID_PRESETS = ['recite', 'clean', 'study', 'custom'];
  var VALID_NOTES = ['collapsed', 'expanded', 'hidden'];
  var VALID_URDU_SCALES = ['standard', 'comfortable', 'large'];

  var URDU_SCALE_MAP = {
    standard:    { fs: 21, lh: 2.15, seniorFs: 25, seniorLh: 2.20 },
    comfortable: { fs: 24, lh: 2.25, seniorFs: 28, seniorLh: 2.30 },
    large:       { fs: 28, lh: 2.35, seniorFs: 32, seniorLh: 2.40 }
  };

  var PREVIEW_AR = '\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u0670\u0647\u0650 \u0627\u0644\u0631\u0651\u064e\u062d\u0652\u0645\u0670\u0646\u0650 \u0627\u0644\u0631\u0651\u064e\u062d\u0650\u064a\u0652\u0645\u0650';
  var PREVIEW_TR = 'Bismill\u0101hir-Ra\u1e25m\u0101nir-Ra\u1e25\u012bm';
  var PREVIEW_EN = 'In the name of Allah, the Entirely Merciful, the Especially Merciful.';
  var PREVIEW_UR = '\u0634\u0631\u0648\u0639 \u0627\u0644\u0644\u06c1 \u06a9\u06d2 \u0646\u0627\u0645 \u0633\u06d2 \u062c\u0648 \u0628\u0691\u0627 \u0645\u06c1\u0631\u0628\u0627\u0646 \u0646\u06c1\u0627\u06cc\u062a \u0631\u062d\u0645 \u0648\u0627\u0644\u0627 \u06c1\u06d2';
  var PREVIEW_RO_FALLBACK = 'Shuru Allah ke naam se jo bada meharban nihayat reham wala hai.';

  var fallbackReadingState = null;
  var audioCtx = null;
  var rootObserverStarted = false;
  var sheetObserverStarted = false;

  /* ------------------------------------------------------------------------
     Inline SVG Icons (Crisp, Zero Font-Dependency)
     ------------------------------------------------------------------------ */
  var SVG_SETTINGS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  var SVG_EXPAND = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="7 8 12 3 17 8"/><polyline points="7 16 12 21 17 16"/></svg>';
  var SVG_COLLAPSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="7 4 12 9 17 4"/><polyline points="7 20 12 15 17 20"/></svg>';
  var SVG_TRANSLATE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8l6 6"/><path d="M4 14l6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="M22 22l-5-10-5 10"/><path d="M14 18h6"/></svg>';
  var SVG_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><circle cx="12" cy="8" r="0.8" fill="currentColor"/></svg>';
  var SVG_CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  var SVG_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12.5 10 17.5 19 7"/></svg>';
  var SVG_RING = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8" stroke-opacity="0.32"/><path d="M12 4A8 8 0 0 1 20 12"/></svg>';
  var SVG_RESET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/></svg>';
  var SVG_TASBEEH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10.5" r="6.5" stroke-dasharray="1.6 3.1"/><circle cx="12" cy="4" r="1.4" fill="currentColor" stroke="none"/><circle cx="18.4" cy="10.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="5.6" cy="10.5" r="1.2" fill="currentColor" stroke="none"/><path d="M12 17v4.5M10 19.5L12 21.6L14 19.5"/></svg>';

  /* ------------------------------------------------------------------------
     Core Internal Helpers
     ------------------------------------------------------------------------ */
  function getAE() {
    return global.AE || null;
  }

  function getLang() {
    var ae = getAE();
    if (ae && ae.state && ae.state.lang === 'ur') return 'ur';
    if (document.documentElement && document.documentElement.lang === 'ur') return 'ur';
    return 'en';
  }

  function isUr() {
    return getLang() === 'ur';
  }

  function L(en, ur) {
    var ae = getAE();
    if (ae && typeof ae.t === 'function') return ae.t(en, ur);
    return isUr() && ur ? String(ur) : String(en || '');
  }

  function esc(str) {
    var ae = getAE();
    if (ae && typeof ae.esc === 'function') return ae.esc(str);
    if (str === undefined || str === null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function saveState() {
    var ae = getAE();
    if (ae && typeof ae.save === 'function') {
      try { ae.save(); } catch (_) {}
    }
  }

  function isSeniorActive() {
    var root = document.documentElement;
    if (!root) return false;
    return root.classList.contains('senior-mode') || root.getAttribute('data-senior') === 'on';
  }

  function dispatchReadingChange(layers) {
    try {
      var evt;
      if (typeof CustomEvent === 'function') {
        evt = new CustomEvent('ae:reading-change', { detail: layers });
      } else {
        evt = document.createEvent('CustomEvent');
        evt.initCustomEvent('ae:reading-change', false, false, layers);
      }
      document.dispatchEvent(evt);
    } catch (_) {}
  }

  function cloneDefaults() {
    var out = {};
    for (var k in DEFAULT_READING) {
      if (Object.prototype.hasOwnProperty.call(DEFAULT_READING, k)) {
        out[k] = DEFAULT_READING[k];
      }
    }
    return out;
  }

  /* ------------------------------------------------------------------------
     1. PERSISTED READING & DISPLAY SETTINGS (AE.state.reading)
     ------------------------------------------------------------------------ */
  function ensureState() {
    var ae = getAE();
    var r;
    if (ae && ae.state && typeof ae.state === 'object') {
      if (!ae.state.reading || typeof ae.state.reading !== 'object') {
        ae.state.reading = fallbackReadingState ? fallbackReadingState : cloneDefaults();
      }
      r = ae.state.reading;
      fallbackReadingState = r;
    } else {
      if (!fallbackReadingState) fallbackReadingState = cloneDefaults();
      r = fallbackReadingState;
    }

    if (VALID_PRESETS.indexOf(r.preset) === -1) r.preset = DEFAULT_READING.preset;
    if (['clean', 'study', 'custom'].indexOf(r.prevPreset) === -1) r.prevPreset = 'clean';
    if (r.showEn !== null && typeof r.showEn !== 'boolean') r.showEn = null;
    if (r.showUr !== null && typeof r.showUr !== 'boolean') r.showUr = null;
    if (typeof r.showTr !== 'boolean') r.showTr = DEFAULT_READING.showTr;
    if (typeof r.showRomanUr !== 'boolean') r.showRomanUr = DEFAULT_READING.showRomanUr;
    if (VALID_NOTES.indexOf(r.notesMode) === -1) r.notesMode = DEFAULT_READING.notesMode;
    if (VALID_URDU_SCALES.indexOf(r.urduScale) === -1) r.urduScale = DEFAULT_READING.urduScale;
    if (typeof r.haptics !== 'boolean') r.haptics = DEFAULT_READING.haptics;
    if (typeof r.beadSound !== 'boolean') r.beadSound = DEFAULT_READING.beadSound;
    if (typeof r.autoAdvance !== 'boolean') r.autoAdvance = DEFAULT_READING.autoAdvance;

    return r;
  }

  function resolveLayers() {
    var r = ensureState();
    var lang = getLang();
    if (r.preset === 'recite') {
      return {
        preset: 'recite',
        reciteOnly: true,
        showEn: false,
        showUr: false,
        showTr: false,
        showRomanUr: false,
        notesMode: 'hidden',
        urduScale: r.urduScale,
        haptics: !!r.haptics,
        beadSound: !!r.beadSound,
        autoAdvance: !!r.autoAdvance
      };
    }
    return {
      preset: r.preset,
      reciteOnly: false,
      showEn: (r.showEn === null || r.showEn === undefined) ? (lang !== 'ur') : !!r.showEn,
      showUr: (r.showUr === null || r.showUr === undefined) ? (lang === 'ur') : !!r.showUr,
      showTr: !!r.showTr,
      showRomanUr: !!r.showRomanUr,
      notesMode: r.notesMode || 'collapsed',
      urduScale: r.urduScale || 'comfortable',
      haptics: !!r.haptics,
      beadSound: !!r.beadSound,
      autoAdvance: !!r.autoAdvance
    };
  }

  function syncOpenNotesInDom(notesMode) {
    if (!document || !document.querySelectorAll) return;
    if (notesMode !== 'expanded' && notesMode !== 'collapsed') return;
    var nodes = document.querySelectorAll('details.ae-rec-note');
    var shouldOpen = notesMode === 'expanded';
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].open = shouldOpen;
    }
  }

  function applyToRoot() {
    var layers = resolveLayers();
    var root = document.documentElement;
    if (root) {
      root.setAttribute('data-rec-mode', layers.reciteOnly ? 'recite' : 'normal');
      root.setAttribute('data-rec-en', layers.showEn ? 'on' : 'off');
      root.setAttribute('data-rec-ur', layers.showUr ? 'on' : 'off');
      root.setAttribute('data-rec-tr', layers.showTr ? 'on' : 'off');
      root.setAttribute('data-rec-ro', layers.showRomanUr ? 'on' : 'off');
      root.setAttribute('data-rec-notes', layers.notesMode);
      root.setAttribute('data-rec-urdu-scale', layers.urduScale);

      var scale = URDU_SCALE_MAP[layers.urduScale] || URDU_SCALE_MAP.comfortable;
      var senior = isSeniorActive();
      root.style.setProperty('--urdu-fs', (senior ? scale.seniorFs : scale.fs) + 'px');
      root.style.setProperty('--urdu-lh', String(senior ? scale.seniorLh : scale.lh));
    }

    syncOpenNotesInDom(layers.notesMode);
    dispatchReadingChange(layers);
    return layers;
  }

  function applyPreset(preset) {
    var r = ensureState();
    if (preset === 'recite') {
      if (r.preset !== 'recite') {
        r.prevPreset = r.preset || 'clean';
      }
      r.preset = 'recite';
    } else if (preset === 'clean') {
      r.preset = 'clean';
      r.prevPreset = 'clean';
      r.showEn = null;
      r.showUr = null;
      r.showTr = false;
      r.showRomanUr = false;
      r.notesMode = 'collapsed';
    } else if (preset === 'study') {
      r.preset = 'study';
      r.prevPreset = 'study';
      r.showEn = true;
      r.showUr = true;
      r.showTr = true;
      r.showRomanUr = false;
      r.notesMode = 'collapsed';
    } else {
      return resolveLayers();
    }
    saveState();
    return applyToRoot();
  }

  function toggleReciteOnly() {
    var r = ensureState();
    if (r.preset === 'recite') {
      r.preset = (r.prevPreset && r.prevPreset !== 'recite') ? r.prevPreset : 'clean';
    } else {
      r.prevPreset = r.preset || 'clean';
      r.preset = 'recite';
    }
    saveState();
    return applyToRoot();
  }

  function setSetting(key, value) {
    var r = ensureState();
    var isLayerKey = (key === 'showEn' || key === 'showUr' || key === 'showTr' || key === 'showRomanUr');

    if (isLayerKey) {
      var boolVal = !!value;
      if (r.preset === 'recite') {
        if (boolVal) {
          r.preset = 'custom';
          r.prevPreset = 'custom';
          r.showEn = false;
          r.showUr = false;
          r.showTr = false;
          r.showRomanUr = false;
          r.notesMode = 'collapsed';
          r[key] = true;
        }
      } else {
        var cur = resolveLayers();
        r.showEn = cur.showEn;
        r.showUr = cur.showUr;
        r.showTr = cur.showTr;
        r.showRomanUr = cur.showRomanUr;
        r[key] = boolVal;
        r.preset = 'custom';
        r.prevPreset = 'custom';
      }
    } else if (key === 'notesMode') {
      if (VALID_NOTES.indexOf(value) === -1) return resolveLayers();
      if (r.preset === 'recite' && value !== 'hidden') {
        r.preset = 'custom';
        r.prevPreset = 'custom';
        r.showEn = false;
        r.showUr = false;
        r.showTr = false;
        r.showRomanUr = false;
      }
      r.notesMode = value;
    } else if (key === 'urduScale') {
      if (VALID_URDU_SCALES.indexOf(value) === -1) return resolveLayers();
      r.urduScale = value;
    } else if (key === 'haptics' || key === 'beadSound' || key === 'autoAdvance') {
      r[key] = !!value;
    } else {
      return resolveLayers();
    }

    saveState();
    return applyToRoot();
  }

  function getActiveSummaryLabel() {
    var layers = resolveLayers();
    var ur = isUr();
    if (layers.reciteOnly) return ur ? '\u0635\u0631\u0641 \u062a\u0644\u0627\u0648\u062a' : 'Recite Only';
    if (layers.preset === 'study' && layers.showEn && layers.showUr && layers.showTr && !layers.showRomanUr) {
      return ur ? '\u0645\u0637\u0627\u0644\u0639\u06c1' : 'Study';
    }
    var parts = [];
    if (layers.showEn) parts.push('EN');
    if (layers.showUr) parts.push('\u0627\u0631\u062f\u0648');
    if (layers.showTr) parts.push('Tr');
    if (layers.showRomanUr) parts.push('Ro');
    if (parts.length === 0) return ur ? '\u0635\u0631\u0641 \u0639\u0631\u0628\u06cc' : 'Arabic';
    if (parts.length <= 2) return parts.join(' + ');
    return parts[0] + ' + ' + parts[1] + ' +' + (parts.length - 2);
  }

  function getArabicFontSize() {
    var ae = getAE();
    var fs = ae && ae.state && ae.state.quran ? parseInt(ae.state.quran.fontSize, 10) : 32;
    if (isNaN(fs) || fs < 22 || fs > 56) fs = 32;
    return fs;
  }

  function setArabicFontSize(px) {
    var val = Math.max(22, Math.min(56, parseInt(px, 10) || 32));
    var ae = getAE();
    if (ae && ae.state) {
      if (!ae.state.quran || typeof ae.state.quran !== 'object') ae.state.quran = {};
      ae.state.quran.fontSize = val;
      if (typeof ae.applyTypography === 'function') {
        try { ae.applyTypography(); } catch (_) {}
      }
      if (typeof ae.applyQuranVisualVars === 'function') {
        try { ae.applyQuranVisualVars(); } catch (_) {}
      }
      saveState();
    }
    if (document.documentElement) {
      document.documentElement.style.setProperty('--arabic-fs', val + 'px');
    }
    return val;
  }

  function ensureSheetModalCleanupObserver() {
    if (sheetObserverStarted || typeof MutationObserver !== 'function') return;
    var overlay = document.getElementById('ae-sheet-overlay');
    if (!overlay) return;
    sheetObserverStarted = true;
    var obs = new MutationObserver(function () {
      if (overlay.hidden) {
        overlay.classList.remove('ae-rec-sheet-overlay-modal');
      }
    });
    obs.observe(overlay, { attributes: true, attributeFilter: ['hidden'] });
  }

  function openSettingsSheet(opts) {
    var ae = getAE();
    if (!ae || typeof ae.openSheet !== 'function') return;
    var onChange = (opts && typeof opts.onChange === 'function') ? opts.onChange : null;

    var layers = resolveLayers();
    var arFs = getArabicFontSize();
    var previewRo = formatRomanUrdu(PREVIEW_UR) || PREVIEW_RO_FALLBACK;

    var html =
      '<div class="ae-rec-sheet" data-rec-settings-root="1">' +
        '<div class="ae-rec-sheet-kicker">' + esc(L('AL-EHSAN · READ SETTINGS', '\u0627\u0644\u0627\u062d\u0633\u0627\u0646 \u00b7 \u0645\u0637\u0627\u0644\u0639\u06c1 \u062a\u0631\u062a\u06cc\u0628\u0627\u062a')) + '</div>' +

        '<div class="ae-rec-sheet-sec">' + esc(L('Quick Preset', '\u0641\u0648\u0631\u06cc \u0627\u0646\u062a\u062e\u0627\u0628')) + '</div>' +
        '<div class="ae-rec-seg-3" role="group" aria-label="' + esc(L('Quick Reading Preset', '\u0645\u0637\u0627\u0644\u0639\u06c1 \u06a9\u0627 \u0627\u0646\u062f\u0627\u0632')) + '">' +
          '<button type="button" data-rec-preset="recite" aria-pressed="' + (layers.preset === 'recite' ? 'true' : 'false') + '" class="' + (layers.preset === 'recite' ? 'active' : '') + '">' + esc(L('Recite Only', '\u0635\u0631\u0641 \u062a\u0644\u0627\u0648\u062a')) + '</button>' +
          '<button type="button" data-rec-preset="clean" aria-pressed="' + (layers.preset === 'clean' ? 'true' : 'false') + '" class="' + (layers.preset === 'clean' ? 'active' : '') + '">' + esc(L('Clean (Default)', '\u0633\u0627\u062f\u06c1 (\u0688\u06cc\u0641\u0627\u0644\u0679)')) + '</button>' +
          '<button type="button" data-rec-preset="study" aria-pressed="' + (layers.preset === 'study' ? 'true' : 'false') + '" class="' + (layers.preset === 'study' ? 'active' : '') + '">' + esc(L('Study (All)', '\u0645\u06a9\u0645\u0644 \u0645\u0637\u0627\u0644\u0639\u06c1')) + '</button>' +
        '</div>' +

        '<div class="ae-rec-sheet-sec">' + esc(L('Language & Text Layers', '\u0632\u0628\u0627\u0646 \u0627\u0648\u0631 \u062a\u0631\u062c\u0645\u06c1')) + '</div>' +
        '<div class="ae-rec-sheet-row">' +
          '<label class="ae-rec-sheet-lbl" for="ae-rec-sw-en">' + esc(L('English Translation', '\u0627\u0646\u06af\u0631\u06cc\u0632\u06cc \u062a\u0631\u062c\u0645\u06c1')) + '</label>' +
          '<label class="ae-switch"><input id="ae-rec-sw-en" type="checkbox" data-rec-toggle="showEn"' + (layers.showEn ? ' checked' : '') + '><span class="ae-switch-track"></span></label>' +
        '</div>' +
        '<div class="ae-rec-sheet-row">' +
          '<label class="ae-rec-sheet-lbl" for="ae-rec-sw-ur">' +
            (isUr() ? esc('\u0627\u0631\u062f\u0648 \u062a\u0631\u062c\u0645\u06c1') : 'Urdu Translation <span class="ae-rec-sheet-lbl-ur" lang="ur" dir="rtl">(\u0627\u0631\u062f\u0648)</span>') +
          '</label>' +
          '<label class="ae-switch"><input id="ae-rec-sw-ur" type="checkbox" data-rec-toggle="showUr"' + (layers.showUr ? ' checked' : '') + '><span class="ae-switch-track"></span></label>' +
        '</div>' +
        '<div class="ae-rec-sheet-row">' +
          '<label class="ae-rec-sheet-lbl" for="ae-rec-sw-tr">' + esc(L('Transliteration (Pronunciation)', '\u062a\u0644\u0641\u0638 (\u0631\u0648\u0645\u0646 \u0639\u0631\u0628\u06cc)')) + '</label>' +
          '<label class="ae-switch"><input id="ae-rec-sw-tr" type="checkbox" data-rec-toggle="showTr"' + (layers.showTr ? ' checked' : '') + '><span class="ae-switch-track"></span></label>' +
        '</div>' +
        '<div class="ae-rec-sheet-row">' +
          '<label class="ae-rec-sheet-lbl" for="ae-rec-sw-ro">' + esc(L('Roman Urdu', '\u0631\u0648\u0645\u0646 \u0627\u0631\u062f\u0648')) + '</label>' +
          '<label class="ae-switch"><input id="ae-rec-sw-ro" type="checkbox" data-rec-toggle="showRomanUr"' + (layers.showRomanUr ? ' checked' : '') + '><span class="ae-switch-track"></span></label>' +
        '</div>' +
        '<div class="ae-rec-sheet-row is-stacked">' +
          '<span class="ae-rec-sheet-lbl">' + esc(L('Scholarly Notes & Tafseer', '\u0639\u0644\u0645\u06cc \u062d\u0648\u0627\u0634\u06cc \u0648 \u062a\u0641\u0633\u06cc\u0631')) + '</span>' +
          '<div class="ae-rec-seg-inline" role="group" aria-label="' + esc(L('Scholarly Notes Mode', '\u0639\u0644\u0645\u06cc \u062d\u0648\u0627\u0634\u06cc \u06a9\u06cc \u062d\u0627\u0644\u062a')) + '">' +
            '<button type="button" data-rec-notes-btn="collapsed" class="' + (layers.notesMode === 'collapsed' ? 'active' : '') + '">' + esc(L('Collapsed', '\u0628\u0646\u062f')) + '</button>' +
            '<button type="button" data-rec-notes-btn="expanded" class="' + (layers.notesMode === 'expanded' ? 'active' : '') + '">' + esc(L('Expanded', '\u06a9\u06be\u0644\u06d2')) + '</button>' +
            '<button type="button" data-rec-notes-btn="hidden" class="' + (layers.notesMode === 'hidden' ? 'active' : '') + '">' + esc(L('Hidden', '\u0645\u062e\u0641\u06cc')) + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="ae-rec-sheet-sec">' + esc(L('Typography & Live Preview', '\u062e\u0637\u0627\u0637\u06cc \u0627\u0648\u0631 \u0644\u0627\u0626\u06cc\u0648 \u067e\u06cc\u0634 \u0645\u0646\u0638\u0631')) + '</div>' +
        '<div class="ae-rec-sheet-row is-stacked">' +
          '<span class="ae-rec-sheet-lbl">' + esc(L('Arabic Size', '\u0639\u0631\u0628\u06cc \u062e\u0637 \u06a9\u0627 \u0633\u0627\u0626\u0632')) + '</span>' +
          '<div class="ae-rec-slider-wrap">' +
            '<span class="ae-rec-size-badge" data-rec-ar-px="1">' + arFs + 'px</span>' +
            '<button type="button" class="ae-rec-step-btn" data-rec-ar-step="-2" aria-label="' + esc(L('Decrease Arabic size', '\u0639\u0631\u0628\u06cc \u0633\u0627\u0626\u0632 \u06a9\u0645 \u06a9\u0631\u06cc\u06ba')) + '">&minus;</button>' +
            '<input type="range" class="ae-rec-range" data-rec-ar-range="1" min="22" max="56" step="2" value="' + arFs + '" aria-label="' + esc(L('Arabic Font Size', '\u0639\u0631\u0628\u06cc \u062e\u0637 \u06a9\u0627 \u0633\u0627\u0626\u0632')) + '">' +
            '<button type="button" class="ae-rec-step-btn" data-rec-ar-step="2" aria-label="' + esc(L('Increase Arabic size', '\u0639\u0631\u0628\u06cc \u0633\u0627\u0626\u0632 \u0628\u0691\u06be\u0627\u0626\u06cc\u06ba')) + '">+</button>' +
          '</div>' +
        '</div>' +
        '<div class="ae-rec-sheet-row is-stacked">' +
          '<span class="ae-rec-sheet-lbl">' + esc(L('Urdu Size', '\u0627\u0631\u062f\u0648 \u062e\u0637 \u06a9\u0627 \u0633\u0627\u0626\u0632')) + '</span>' +
          '<div class="ae-rec-seg-inline" role="group" aria-label="' + esc(L('Urdu Font Scale', '\u0627\u0631\u062f\u0648 \u062e\u0637 \u06a9\u0627 \u067e\u06cc\u0645\u0627\u0646\u06c1')) + '">' +
            '<button type="button" data-rec-ur-scale="standard" class="' + (layers.urduScale === 'standard' ? 'active' : '') + '">' + esc(L('Standard', '\u0645\u0639\u06cc\u0627\u0631\u06cc')) + '</button>' +
            '<button type="button" data-rec-ur-scale="comfortable" class="' + (layers.urduScale === 'comfortable' ? 'active' : '') + '">' + esc(L('Comfortable', '\u0622\u0631\u0627\u0645 \u062f\u06c1')) + '</button>' +
            '<button type="button" data-rec-ur-scale="large" class="' + (layers.urduScale === 'large' ? 'active' : '') + '">' + esc(L('Large', '\u0628\u0691\u0627')) + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="ae-rec-preview-box" aria-live="polite">' +
          '<div class="ae-rec-preview-tag">' + esc(L('Live Preview', '\u0644\u0627\u0626\u06cc\u0648 \u067e\u06cc\u0634 \u0645\u0646\u0638\u0631')) + '</div>' +
          '<div class="ae-rec-preview-ar" lang="ar" dir="rtl">' + PREVIEW_AR + '</div>' +
          '<div class="ae-rec-preview-tr" data-rec-prev-tr="1"' + (layers.showTr ? '' : ' hidden') + '>' + esc(PREVIEW_TR) + '</div>' +
          '<div class="ae-rec-preview-en" data-rec-prev-en="1"' + (layers.showEn ? '' : ' hidden') + '>' + esc(PREVIEW_EN) + '</div>' +
          '<div class="ae-rec-preview-ur ae-ur" lang="ur" dir="rtl" data-rec-prev-ur="1"' + (layers.showUr ? '' : ' hidden') + '>' + esc(PREVIEW_UR) + '</div>' +
          '<div class="ae-rec-preview-ro" data-rec-prev-ro="1"' + (layers.showRomanUr ? '' : ' hidden') + '>' + esc(previewRo) + '</div>' +
          '<div class="ae-rec-preview-recite-note" data-rec-prev-recite="1"' + (layers.reciteOnly ? '' : ' hidden') + '>' + esc(L('Recite Only mode - sacred Arabic focus', '\u0635\u0631\u0641 \u062a\u0644\u0627\u0648\u062a \u0645\u0648\u0688 - \u062e\u0627\u0644\u0635 \u0639\u0631\u0628\u06cc \u0645\u062a\u0646')) + '</div>' +
        '</div>' +

        '<div class="ae-rec-sheet-sec">' + esc(L('Counter & Recitation', '\u06a9\u0627\u0624\u0646\u0679\u0631 \u0627\u0648\u0631 \u062a\u0644\u0627\u0648\u062a')) + '</div>' +
        '<div class="ae-rec-sheet-row">' +
          '<label class="ae-rec-sheet-lbl" for="ae-rec-sw-hap">' + esc(L('Touch Feedback', '\u06c1\u0644\u06a9\u06cc \u062a\u06be\u0631\u062a\u06be\u0631\u0627\u06c1\u0679 (\u0644\u0645\u0633\u06cc \u0627\u062d\u0633\u0627\u0633)')) + '</label>' +
          '<label class="ae-switch"><input id="ae-rec-sw-hap" type="checkbox" data-rec-toggle="haptics"' + (layers.haptics ? ' checked' : '') + '><span class="ae-switch-track"></span></label>' +
        '</div>' +
        '<div class="ae-rec-sheet-row">' +
          '<label class="ae-rec-sheet-lbl" for="ae-rec-sw-snd">' + esc(L('Soft Bead Sound', '\u062a\u0633\u0628\u06cc\u062d \u06a9\u06d2 \u062f\u0627\u0646\u06d2 \u06a9\u06cc \u06c1\u0644\u06a9\u06cc \u0622\u0648\u0627\u0632')) + '</label>' +
          '<label class="ae-switch"><input id="ae-rec-sw-snd" type="checkbox" data-rec-toggle="beadSound"' + (layers.beadSound ? ' checked' : '') + '><span class="ae-switch-track"></span></label>' +
        '</div>' +
        '<div class="ae-rec-sheet-row">' +
          '<label class="ae-rec-sheet-lbl" for="ae-rec-sw-adv">' + esc(L('Auto-Advance on Complete', '\u0645\u06a9\u0645\u0644 \u06c1\u0648\u0646\u06d2 \u067e\u0631 \u0627\u06af\u0644\u06d2 \u0642\u062f\u0645 \u067e\u0631 \u062c\u0627\u0626\u06cc\u06ba')) + '</label>' +
          '<label class="ae-switch"><input id="ae-rec-sw-adv" type="checkbox" data-rec-toggle="autoAdvance"' + (layers.autoAdvance ? ' checked' : '') + '><span class="ae-switch-track"></span></label>' +
        '</div>' +
      '</div>';

    ae.openSheet(
      L('Reading & Display Settings', '\u0645\u0637\u0627\u0644\u0639\u06c1 \u0627\u0648\u0631 \u0688\u0633\u067e\u0644\u06d2 \u062a\u0631\u062a\u06cc\u0628\u0627\u062a'),
      html,
      function (bodyEl, overlay) {
        if (overlay) {
          overlay.classList.add('ae-rec-sheet-overlay-modal');
          ensureSheetModalCleanupObserver();
        }

        function syncSheetUI(curLayers) {
          var st = curLayers || resolveLayers();
          var i, btn, inp, key, val;

          var pBtns = bodyEl.querySelectorAll('[data-rec-preset]');
          for (i = 0; i < pBtns.length; i++) {
            btn = pBtns[i];
            val = btn.getAttribute('data-rec-preset');
            var active = st.preset === val;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          }

          var toggles = bodyEl.querySelectorAll('[data-rec-toggle]');
          for (i = 0; i < toggles.length; i++) {
            inp = toggles[i];
            key = inp.getAttribute('data-rec-toggle');
            inp.checked = !!st[key];
          }

          var nBtns = bodyEl.querySelectorAll('[data-rec-notes-btn]');
          for (i = 0; i < nBtns.length; i++) {
            btn = nBtns[i];
            val = btn.getAttribute('data-rec-notes-btn');
            btn.classList.toggle('active', st.notesMode === val);
          }

          var uBtns = bodyEl.querySelectorAll('[data-rec-ur-scale]');
          for (i = 0; i < uBtns.length; i++) {
            btn = uBtns[i];
            val = btn.getAttribute('data-rec-ur-scale');
            btn.classList.toggle('active', st.urduScale === val);
          }

          var curFs = getArabicFontSize();
          var pxEl = bodyEl.querySelector('[data-rec-ar-px]');
          if (pxEl) pxEl.textContent = curFs + 'px';
          var rangeEl = bodyEl.querySelector('[data-rec-ar-range]');
          if (rangeEl) rangeEl.value = String(curFs);

          var pTr = bodyEl.querySelector('[data-rec-prev-tr]');
          var pEn = bodyEl.querySelector('[data-rec-prev-en]');
          var pUr = bodyEl.querySelector('[data-rec-prev-ur]');
          var pRo = bodyEl.querySelector('[data-rec-prev-ro]');
          var pRc = bodyEl.querySelector('[data-rec-prev-recite]');
          if (pTr) pTr.hidden = !st.showTr;
          if (pEn) pEn.hidden = !st.showEn;
          if (pUr) pUr.hidden = !st.showUr;
          if (pRo) pRo.hidden = !st.showRomanUr;
          if (pRc) pRc.hidden = !st.reciteOnly;
        }

        var sheetRoot = bodyEl.querySelector('[data-rec-settings-root]') || bodyEl;

        sheetRoot.addEventListener('click', function (e) {
          var target = e.target;
          var btn = target && target.closest ? target.closest('button') : null;
          if (!btn || !sheetRoot.contains(btn)) return;

          var preset = btn.getAttribute('data-rec-preset');
          if (preset) {
            var nextP = applyPreset(preset);
            syncSheetUI(nextP);
            if (onChange) onChange(nextP);
            return;
          }

          var noteMode = btn.getAttribute('data-rec-notes-btn');
          if (noteMode) {
            var nextN = setSetting('notesMode', noteMode);
            syncSheetUI(nextN);
            if (onChange) onChange(nextN);
            return;
          }

          var uScale = btn.getAttribute('data-rec-ur-scale');
          if (uScale) {
            var nextU = setSetting('urduScale', uScale);
            syncSheetUI(nextU);
            if (onChange) onChange(nextU);
            return;
          }

          var step = btn.getAttribute('data-rec-ar-step');
          if (step) {
            var delta = parseInt(step, 10) || 0;
            setArabicFontSize(getArabicFontSize() + delta);
            syncSheetUI();
            if (onChange) onChange(resolveLayers());
          }
        });

        sheetRoot.addEventListener('change', function (e) {
          var target = e.target;
          if (!target) return;
          var toggleKey = target.getAttribute('data-rec-toggle');
          if (toggleKey) {
            var next = setSetting(toggleKey, !!target.checked);
            syncSheetUI(next);
            if (onChange) onChange(next);
          }
        });

        var rangeInput = bodyEl.querySelector('[data-rec-ar-range]');
        if (rangeInput) {
          rangeInput.addEventListener('input', function () {
            setArabicFontSize(rangeInput.value);
            var pxEl = bodyEl.querySelector('[data-rec-ar-px]');
            if (pxEl) pxEl.textContent = getArabicFontSize() + 'px';
            if (onChange) onChange(resolveLayers());
          });
        }
      }
    );
  }

  /* ------------------------------------------------------------------------
     Toolbar Controls HTML, Per-Card Translation Toggle & Auto-Cleaning Binding
     ------------------------------------------------------------------------ */
  function buildCollapseBtnInnerHTML(isCollapsed) {
    return (
      (isCollapsed ? SVG_EXPAND : SVG_COLLAPSE) +
      '<span data-rec-collapse-label="1">' +
        esc(isCollapsed
          ? L('Expand All', '\u0633\u0628 \u06a9\u06be\u0648\u0644\u06cc\u06ba')
          : L('Collapse All', '\u0633\u0628 \u0633\u0645\u06cc\u0679\u06cc\u06ba')) +
      '</span>'
    );
  }

  function buildCardTransInnerHTML(isOpen) {
    return (
      SVG_TRANSLATE +
      '<span data-rec-card-trans-label="1">' +
        esc(isOpen
          ? L('Hide Translation', '\u062a\u0631\u062c\u0645\u06c1 \u0686\u06be\u067e\u0627\u0626\u06cc\u06ba')
          : L('Show Translation', '\u062a\u0631\u062c\u0645\u06c1 \u062f\u06cc\u06a9\u06be\u06cc\u06ba')) +
      '</span>'
    );
  }

  function renderCardTransToggleHTML(isOpen) {
    var open = (isOpen && typeof isOpen === 'object') ? !!isOpen.open : !!isOpen;
    return (
      '<button type="button" class="ae-rec-card-trans-btn' + (open ? ' is-open' : '') + '" data-rec-card-trans="1" aria-expanded="' + (open ? 'true' : 'false') + '">' +
        buildCardTransInnerHTML(open) +
      '</button>'
    );
  }

  function buildToolbarControlsHTML(opts) {
    var o = opts || {};
    var hideCollapse = !!(o.hideReciteToggle || o.hideCollapseToggle);
    var isCollapsed = !!o.defaultCollapsed;
    var settingsAria = L('Reading & Display Settings', '\u0645\u0637\u0627\u0644\u0639\u06c1 \u0627\u0648\u0631 \u0688\u0633\u067e\u0644\u06d2 \u062a\u0631\u062a\u06cc\u0628\u0627\u062a');
    var settingsTitle = L('Display Settings', '\u0688\u0633\u067e\u0644\u06d2 \u062a\u0631\u062a\u06cc\u0628\u0627\u062a');

    var html =
      '<button type="button" class="ae-rec-tb-btn ae-rec-tb-icon-only" data-rec-open-settings="1" aria-label="' + esc(settingsAria) + '" title="' + esc(settingsTitle) + '">' +
        SVG_SETTINGS +
      '</button>';

    if (!hideCollapse) {
      html +=
        '<button type="button" class="ae-rec-tb-btn ae-rec-tb-collapse' + (isCollapsed ? ' is-active is-collapsed' : '') + '" data-rec-toggle-collapse="1" aria-pressed="' + (isCollapsed ? 'true' : 'false') + '">' +
          buildCollapseBtnInnerHTML(isCollapsed) +
        '</button>';
    }

    return html;
  }

  function resolveCollapseTarget(rootEl, triggerBtn) {
    if (triggerBtn && triggerBtn.closest) {
      var fromBtn = triggerBtn.closest('.ae-rec-column');
      if (fromBtn) return fromBtn;
    }
    if (rootEl && rootEl.classList && rootEl.classList.contains('ae-rec-column')) return rootEl;
    if (rootEl && rootEl.closest) {
      var anc = rootEl.closest('.ae-rec-column');
      if (anc) return anc;
    }
    if (rootEl && rootEl.querySelector) {
      var child = rootEl.querySelector('.ae-rec-column');
      if (child) return child;
    }
    return rootEl;
  }

  function dispatchCollapseChange(targetEl, collapsed, columnEl) {
    try {
      var detail = { collapsed: !!collapsed, container: targetEl || null, target: columnEl || targetEl || null };
      var evt;
      if (typeof CustomEvent === 'function') {
        evt = new CustomEvent('ae:rec-collapse-change', { bubbles: true, detail: detail });
      } else {
        evt = document.createEvent('CustomEvent');
        evt.initCustomEvent('ae:rec-collapse-change', true, false, detail);
      }
      if (targetEl && document.contains(targetEl)) {
        targetEl.dispatchEvent(evt);
      } else {
        document.dispatchEvent(evt);
      }
    } catch (_) {}
  }

  function syncCollapseDOM(container, targetCol, isCollapsed) {
    var flag = isCollapsed ? '1' : '0';
    if (targetCol && targetCol.setAttribute) {
      targetCol.setAttribute('data-rec-collapsed', flag);
    }
    if (container && container.setAttribute && container !== targetCol) {
      if (container.id === 'ae-main') {
        container.removeAttribute('data-rec-collapsed');
      } else {
        container.setAttribute('data-rec-collapsed', flag);
      }
    }
    if (!container || !container.querySelectorAll) return;
    var btns = container.querySelectorAll('[data-rec-toggle-collapse]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('is-active', !!isCollapsed);
      btns[i].classList.toggle('is-collapsed', !!isCollapsed);
      btns[i].setAttribute('aria-pressed', isCollapsed ? 'true' : 'false');
      btns[i].innerHTML = buildCollapseBtnInnerHTML(!!isCollapsed);
    }
  }

  function setCollapsedState(container, collapsed, shouldDispatch) {
    if (!container) return false;
    var next = !!collapsed;
    var targetCol = resolveCollapseTarget(container, null);
    syncCollapseDOM(container, targetCol, next);
    if (shouldDispatch !== false) {
      dispatchCollapseChange(container, next, targetCol);
    }
    return next;
  }

  function bindToolbarControls(container, optsOrOnUpdate) {
    if (!container) return function () {};

    var opts = (optsOrOnUpdate && typeof optsOrOnUpdate === 'object') ? optsOrOnUpdate : {};
    var onUpdate = typeof optsOrOnUpdate === 'function'
      ? optsOrOnUpdate
      : (typeof opts.onUpdate === 'function' ? opts.onUpdate : (typeof opts.onChange === 'function' ? opts.onChange : null));
    var onCollapseToggle = typeof opts.onCollapseToggle === 'function' ? opts.onCollapseToggle : null;

    var initialCol = resolveCollapseTarget(container, null);
    var isCollapsed = false;
    if (typeof opts.defaultCollapsed === 'boolean') {
      isCollapsed = opts.defaultCollapsed;
    } else if ((initialCol && initialCol.getAttribute('data-rec-collapsed') === '1') ||
               (container.getAttribute && container.getAttribute('data-rec-collapsed') === '1')) {
      isCollapsed = true;
    } else {
      var initCollapseBtn = container.querySelector('[data-rec-toggle-collapse]');
      if (initCollapseBtn && initCollapseBtn.getAttribute('aria-pressed') === 'true') {
        isCollapsed = true;
      }
    }

    var touchedAncestorCol = (initialCol && initialCol !== container && initialCol.contains && initialCol.contains(container))
      ? initialCol
      : null;

    function syncControls(layers) {
      var st = layers || resolveLayers();
      var summary = getActiveSummaryLabel();
      var i;

      var sumEls = container.querySelectorAll('[data-rec-summary-text]');
      for (i = 0; i < sumEls.length; i++) {
        var compact = sumEls[i].getAttribute('data-rec-compact') === '1';
        sumEls[i].innerHTML = compact
          ? esc(summary)
          : (esc(L('Display', '\u0688\u0633\u067e\u0644\u06d2')) + '<span class="ae-rec-tb-summary-dot">&middot;</span>' + esc(summary));
      }

      var modeBtns = container.querySelectorAll('[data-rec-toggle-mode]');
      for (i = 0; i < modeBtns.length; i++) {
        modeBtns[i].classList.toggle('is-active', !!st.reciteOnly);
        modeBtns[i].setAttribute('aria-pressed', st.reciteOnly ? 'true' : 'false');
      }

      var settingsBtns = container.querySelectorAll('[data-rec-open-settings]');
      var settingsAria = L('Reading & Display Settings', '\u0645\u0637\u0627\u0644\u0639\u06c1 \u0627\u0648\u0631 \u0688\u0633\u067e\u0644\u06d2 \u062a\u0631\u062a\u06cc\u0628\u0627\u062a');
      var settingsTitle = L('Display Settings', '\u0688\u0633\u067e\u0644\u06d2 \u062a\u0631\u062a\u06cc\u0628\u0627\u062a');
      for (i = 0; i < settingsBtns.length; i++) {
        settingsBtns[i].setAttribute('aria-label', settingsAria);
        settingsBtns[i].setAttribute('title', settingsTitle);
      }

      var col = resolveCollapseTarget(container, null);
      syncCollapseDOM(container, col, isCollapsed);

      var transBtns = container.querySelectorAll('[data-rec-card-trans]');
      for (i = 0; i < transBtns.length; i++) {
        var openNow = transBtns[i].getAttribute('aria-expanded') === 'true';
        transBtns[i].innerHTML = buildCardTransInnerHTML(openNow);
      }
    }

    function onClick(e) {
      var target = e.target;
      var btn = target && target.closest
        ? target.closest('[data-rec-open-settings],[data-rec-toggle-collapse],[data-rec-card-trans],[data-rec-toggle-mode],[data-rec-intro-toggle]')
        : null;

      if (btn && container.contains(btn)) {
        if (btn.hasAttribute('data-rec-open-settings')) {
          openSettingsSheet({ onChange: onUpdate });
          return;
        }
        if (btn.hasAttribute('data-rec-toggle-collapse')) {
          isCollapsed = !isCollapsed;
          var targetCol = resolveCollapseTarget(container, btn);
          var expandedCards = container.querySelectorAll('.ae-rec-card.is-card-expanded');
          for (var c = 0; c < expandedCards.length; c++) {
            expandedCards[c].classList.remove('is-card-expanded');
          }
          syncCollapseDOM(container, targetCol, isCollapsed);
          dispatchCollapseChange(container, isCollapsed, targetCol);
          if (onCollapseToggle) onCollapseToggle(isCollapsed, container);
          return;
        }
        if (btn.hasAttribute('data-rec-card-trans')) {
          var card = btn.closest ? btn.closest('.ae-rec-card') : null;
          var wasOpen = btn.getAttribute('aria-expanded') === 'true' ||
            (card && card.classList && card.classList.contains('is-card-trans-open'));
          var nextOpen = !wasOpen;
          if (card && card.classList) {
            card.classList.toggle('is-card-trans-open', nextOpen);
            card.classList.toggle('is-card-trans-hidden', !nextOpen);
          }
          btn.classList.toggle('is-open', nextOpen);
          btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
          btn.innerHTML = buildCardTransInnerHTML(nextOpen);
          return;
        }
        if (btn.hasAttribute('data-rec-toggle-mode')) {
          var next = toggleReciteOnly();
          syncControls(next);
          if (typeof onUpdate === 'function') onUpdate(next);
          return;
        }
        if (btn.hasAttribute('data-rec-intro-toggle')) {
          var panelId = btn.getAttribute('aria-controls');
          var panel = panelId ? container.querySelector('#' + panelId) : null;
          if (!panel) {
            var masthead = btn.closest('.ae-rec-masthead');
            panel = masthead ? masthead.querySelector('.ae-rec-intro-panel') : null;
          }
          if (panel) {
            var nextIntroOpen = panel.hidden;
            panel.hidden = !nextIntroOpen;
            btn.setAttribute('aria-expanded', nextIntroOpen ? 'true' : 'false');
          }
          return;
        }
      }

      /* Allow tapping a generic collapsed card header to peek/expand that single card */
      if (isCollapsed && target && target.closest) {
        if (target.closest('button, a, input, select, textarea, label, summary, [data-rec-cnt-action]')) return;
        var head = target.closest('.ae-rec-card-head');
        if (head && container.contains(head)) {
          var colCheck = resolveCollapseTarget(container, head);
          if (colCheck && colCheck.getAttribute('data-rec-custom-collapse') === '1') return;
          var parentCard = head.closest('.ae-rec-card');
          if (parentCard && !parentCard.classList.contains('is-custom-collapse')) {
            parentCard.classList.toggle('is-card-expanded');
          }
        }
      }
    }

    function onReadingChange(ev) {
      if (!document.contains(container)) {
        document.removeEventListener('ae:reading-change', onReadingChange);
        return;
      }
      var st = (ev && ev.detail) ? ev.detail : resolveLayers();
      syncControls(st);
      if (typeof onUpdate === 'function') onUpdate(st);
    }

    if (container.__aeRecToolbarBound) {
      container.removeEventListener('click', container.__aeRecToolbarBound);
    }
    container.addEventListener('click', onClick);
    container.__aeRecToolbarBound = onClick;

    if (container.__aeRecReadingListener) {
      document.removeEventListener('ae:reading-change', container.__aeRecReadingListener);
    }
    container.__aeRecReadingListener = onReadingChange;
    document.addEventListener('ae:reading-change', onReadingChange);

    syncControls();

    return function cleanup() {
      if (container.__aeRecToolbarBound === onClick) {
        container.removeEventListener('click', onClick);
        container.__aeRecToolbarBound = null;
      }
      if (container.__aeRecReadingListener === onReadingChange) {
        document.removeEventListener('ae:reading-change', onReadingChange);
        container.__aeRecReadingListener = null;
      }
      if (touchedAncestorCol && touchedAncestorCol.removeAttribute) {
        touchedAncestorCol.removeAttribute('data-rec-collapsed');
      }
      if (container && container.id === 'ae-main' && container.removeAttribute) {
        container.removeAttribute('data-rec-collapsed');
      }
    };
  }

  /* ------------------------------------------------------------------------
     2. ZERO-DUPLICATION TEXT & REPEAT HYGIENE ENGINE
     ------------------------------------------------------------------------ */
  var DIGIT_CLS = '[0-9\\u0660-\\u0669\\u06F0-\\u06F9]+';
  var UR_UNIT = '(?:\\u0645\\u0631\\u062a\\u0628\\u06c1|\\u0628\\u0627\\u0631|\\u062f\\u0641\\u0639\\u06c1)';
  var UR_WORD_NUM = '(?:\\u0627\\u06cc\\u06a9|\\u062f\\u0648|\\u062a\\u06cc\\u0646|\\u0686\\u0627\\u0631|\\u067e\\u0627\\u0646\\u0686|\\u0633\\u0627\\u062a|\\u062f\\u0633|\\u062a\\u06cc\\u0646\\u062a\\u06cc\\u0633|\\u0633\\u0648)';

  var RE_PURE_EN_PAREN = new RegExp('\\s*\\(\\s*(?:(?:recite|repeat(?:ed)?)\\s+)?' + DIGIT_CLS + '\\s*(?:[\\u00d7x]|times?)\\s*\\)', 'gi');
  var RE_PURE_UR_PAREN = new RegExp('\\s*\\(\\s*(?:' + DIGIT_CLS + '|' + UR_WORD_NUM + ')\\s*' + UR_UNIT + '\\s*\\)', 'g');
  var RE_QUAL_EN_PAREN = new RegExp('\\(\\s*(?:(?:recite|repeat(?:ed)?)\\s+)?' + DIGIT_CLS + '\\s*(?:[\\u00d7x]|times?)\\s*(?:[,:\\-\\u2013\\u2014\\u2022\\u00b7]\\s*|\\s+)([^)]+?)\\)', 'gi');
  var RE_QUAL_UR_PAREN = new RegExp('\\(\\s*' + DIGIT_CLS + '\\s*' + UR_UNIT + '\\s*(?:[\\u060c,:\\-\\u2013\\u2014\\u2022\\u00b7]\\s*|\\s+)([^)]+?)\\)', 'g');
  var RE_BULLET_COUNT = new RegExp('\\s*[\\u2022\\u00b7|]\\s*(?:(?:recite|repeat(?:ed)?)\\s+)?' + DIGIT_CLS + '\\s*(?:[\\u00d7x]|times?|' + UR_UNIT + ')(?=\\s*(?:\\(|$))', 'gi');
  var RE_DASH_END_COUNT = new RegExp('\\s*[\\-\\u2013\\u2014]\\s*(?:(?:recite|repeat(?:ed)?)\\s+)?' + DIGIT_CLS + '\\s*(?:[\\u00d7x]|times?|' + UR_UNIT + ')\\s*$', 'gi');
  var RE_LEADING_COUNT = new RegExp('^\\s*' + DIGIT_CLS + '\\s*(?:[\\u00d7x]|times?|' + UR_UNIT + ')\\s+(?!(?:per\\b|total\\b|laps?\\b|raka))', 'i');
  var RE_INLINE_NAMED_COUNT = new RegExp('(^|[\\s\\-\\u2013\\u2014:,\\u2022\\u00b7])' + DIGIT_CLS + '\\s*(?:[\\u00d7x]|' + UR_UNIT + ')\\s+(?=(?:istighfar|durood|salawat|tasbih|tahmid|takbir|subhan|alhamdulillah|allahu|surah|qul|kalima|ayat|\\u062f\\u0631\\u0648\\u062f|\\u0627\\u0633\\u062a\\u063a\\u0641\\u0627\\u0631|\\u062a\\u0633\\u0628\\u06cc\\u062d|\\u0633\\u0628\\u062d\\u0627\\u0646|\\u0627\\u0644\\u062d\\u0645\\u062f|\\u0627\\u0644\\u0644\\u06c1|\\u0633\\u0648\\u0631\\u06c3|\\u0633\\u0648\\u0631\\u06c1|\\u06a9\\u0644\\u0645\\u06c1|\\u06a9\\u0644\\u0645\\u06c2|\\u0622\\u06cc\\u062a))', 'gi');

  var RE_BODY_QUAL_EN = new RegExp('\\s*\\(\\s*(?:recite|repeat(?:ed)?)\\s+' + DIGIT_CLS + '\\s*(?:[\\u00d7x]|times?)\\s*[\\-\\u2013\\u2014:,;\\u2022\\u00b7]\\s*([^)]+?)\\s*\\)\\s*([\\.!]?)\\s*$', 'i');
  var RE_BODY_QUAL_UR = new RegExp('\\s*\\(\\s*' + DIGIT_CLS + '\\s*' + UR_UNIT + '\\s*[\\-\\u2013\\u2014:\\u060c,\\u2022\\u00b7]\\s*([^)]+?)\\s*\\)\\s*([\\.\\u06d4]?)\\s*$');
  var RE_BODY_END_EN = new RegExp('\\s*\\(\\s*(?:(?:recite|repeat(?:ed)?)\\s+)?' + DIGIT_CLS + '\\s*(?:[\\u00d7x]|times?)\\s*\\.?\\s*\\)\\s*([\\.!]?)\\s*$', 'i');
  var RE_BODY_END_UR = new RegExp('\\s*\\(\\s*(?:' + DIGIT_CLS + '|' + UR_WORD_NUM + ')\\s*' + UR_UNIT + '(?:\\s+(?:\\u067e\\u0691\\u06be\\u06d2|\\u067e\\u0691\\u06be\\u06cc\\u06ba|\\u062f\\u06c1\\u0631\\u0627\\u0626\\u06cc\\u06ba))?\\s*[\\.\\u06d4]?\\s*\\)\\s*([\\.\\u06d4]?)\\s*$');

  var RE_STEP_PREFIX = new RegExp('^\\s*(?:(?:step|\\u0642\\u062f\\u0645)\\s*)?' + DIGIT_CLS + '\\s*(?:[\\.\\)\\u06d4:]|\\s+[\\-\\u2013\\u2014]\\s+)\\s*', 'i');

  function cleanHeaderText(str) {
    if (str === undefined || str === null) return '';
    var s = String(str).replace(/\u2014/g, ' - ').replace(/\s+/g, ' ').trim();
    if (!s) return '';

    /* Preserve multi-count summary headers (e.g. 75x per Raka'at (300x Total), 33x * 33x * 34x = 100) */
    if (/\bper\s+raka/i.test(s) || /\d+\s*[\u00d7x]\s*[\u2022\u00b7/+]\s*\d+\s*[\u00d7x]/i.test(s)) {
      return s;
    }

    s = s.replace(RE_PURE_EN_PAREN, '');
    s = s.replace(RE_PURE_UR_PAREN, '');

    s = s.replace(RE_QUAL_EN_PAREN, function (full, rest) {
      var trimmed = String(rest || '').trim();
      if (!trimmed) return '';
      if (/^(?:total\b|per\b|\d+\s*[\u00d7x])/i.test(trimmed)) return full;
      if (/^or\s+more\b/i.test(trimmed)) return '';
      if (/[\u00d7x]\s*(?:\)|\b)/.test(trimmed)) return full;
      return '(' + trimmed + ')';
    });

    s = s.replace(RE_QUAL_UR_PAREN, function (full, rest) {
      var trimmed = String(rest || '').trim();
      if (!trimmed) return '';
      return '(' + trimmed + ')';
    });

    s = s.replace(RE_BULLET_COUNT, '');
    s = s.replace(RE_DASH_END_COUNT, '');
    s = s.replace(RE_LEADING_COUNT, '');
    s = s.replace(RE_INLINE_NAMED_COUNT, '$1');

    s = s
      .replace(/\(\s*\)/g, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/\s+([,.;:)])/g, '$1')
      .replace(/^\s*[\u2022\u00b7|\-\u2013:]+\s*/, '')
      .replace(/\s*[\u2022\u00b7|\-\u2013:]+\s*$/, '')
      .trim();

    return s;
  }

  function stripLeadingStepNumber(str) {
    if (str === undefined || str === null) return '';
    return String(str).replace(RE_STEP_PREFIX, '').trim();
  }

  function normalizeForCompare(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[\u2022\u00b7\-_\u2013\u2014.,:;!?()[\]'"`]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanSubtitleText(sub, cleanTitle, stepNum) {
    if (sub === undefined || sub === null) return '';
    var s = cleanHeaderText(sub)
      .replace(/^[\s\u2022\u00b7|\-\u2013:,]+/, '')
      .replace(/[\s\u2022\u00b7|\-\u2013:,]+$/, '')
      .trim();
    if (!s) return '';

    /* Purely numeric subtitle or bare step reference matching stepNum */
    if (/^[0-9\u0660-\u0669\u06F0-\u06F9]+$/.test(s)) return '';
    if (stepNum !== undefined && stepNum !== null && String(stepNum).trim() !== '') {
      var sn = String(parseInt(stepNum, 10) || stepNum).trim();
      var sNoZero = s.replace(/^0+/, '');
      if (sNoZero === sn || new RegExp('^(?:step|#|\\u0642\\u062f\\u0645)\\s*0*' + sn + '$', 'i').test(s)) {
        return '';
      }
    }

    if (cleanTitle) {
      var subNorm = normalizeForCompare(s);
      var titleNorm = normalizeForCompare(cleanTitle);
      if (!subNorm) return '';
      if (subNorm === titleNorm) return '';
      if (subNorm.length >= 2 && titleNorm.indexOf(subNorm) !== -1) return '';
    }

    return s;
  }

  function capFirst(s) {
    if (!s) return '';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function cleanBodyText(str, repeat) {
    if (str === undefined || str === null) return '';
    var s = String(str).trim();
    if (!s) return '';
    var rep = parseInt(repeat, 10) || 1;
    if (rep <= 1) return s;

    /* 1. Qualified trailing instruction parens: (Recite 100 times - prefix Allahumma...) -> (Prefix Allahumma...) */
    if (RE_BODY_QUAL_EN.test(s)) {
      s = s.replace(RE_BODY_QUAL_EN, function (_, rest, punc) {
        return ' (' + capFirst(String(rest || '').trim()) + ')' + (punc || '');
      });
    }
    if (RE_BODY_QUAL_UR.test(s)) {
      s = s.replace(RE_BODY_QUAL_UR, function (_, rest, punc) {
        return ' (' + String(rest || '').trim() + ')' + (punc || '');
      });
    }

    /* 2. Pure trailing whole-card repeat tag ONLY at the end of string (preserves mid-sentence counts) */
    if (RE_BODY_END_EN.test(s)) {
      s = s.replace(RE_BODY_END_EN, function (match, punc, offset, full) {
        var before = full.slice(0, offset).replace(/\s+$/, '');
        if (!punc) return '';
        if (/[.!?\u061f\u06d4]$/.test(before)) return '';
        return punc;
      });
      s = s.replace(/\s+([.!]$)/, '$1');
    }
    if (RE_BODY_END_UR.test(s)) {
      s = s.replace(RE_BODY_END_UR, function (match, punc, offset, full) {
        var before = full.slice(0, offset).replace(/\s+$/, '');
        if (!punc) return '';
        if (/[.!?\u061f\u06d4]$/.test(before)) return '';
        return punc;
      });
      s = s.replace(/\s+([.\u06d4]$)/, '$1');
    }

    return s.replace(/\s{2,}/g, ' ').trim();
  }

  function formatRomanUrdu(urduText) {
    if (!urduText) return '';
    var eng = global.RomanUrduEngine || global.ROMAN_URDU_ENGINE;
    if (!eng || typeof eng.transliterate !== 'function') return '';
    try {
      var res = eng.transliterate(String(urduText));
      return res ? String(res).replace(/\u2014/g, ' - ').trim() : '';
    } catch (_) {
      return '';
    }
  }

  function renderLayersHTML(item) {
    if (!item || typeof item !== 'object') return '';
    var rep = item.repeat !== undefined ? item.repeat : (item.count !== undefined ? item.count : (item.target || 1));
    var skipClean = !!item.skipClean;

    var trRaw = item.tr || item.transliteration || item.translit || '';
    var enRaw = item.en || item.english || item.translation_en || item.enTr || '';
    var urRaw = item.ur || item.urdu || item.translation_ur || item.urTr || '';

    var tr = String(trRaw || '').replace(/\u2014/g, ' - ').trim();
    var en = skipClean ? String(enRaw || '').trim() : cleanBodyText(enRaw, rep);
    var ur = skipClean ? String(urRaw || '').trim() : cleanBodyText(urRaw, rep);
    en = en.replace(/\u2014/g, ' - ');

    var roRaw = item.ro || item.romanUr || item.romanUrdu || '';
    var ro = roRaw ? String(roRaw).replace(/\u2014/g, ' - ').trim() : (ur ? formatRomanUrdu(ur) : '');

    if (!tr && !en && !ur && !ro) return '';

    var parts = ['<div class="ae-rec-layers">'];
    if (tr) {
      parts.push('<div class="ae-rec-layer-tr" dir="ltr" lang="en">' + esc(tr) + '</div>');
    }
    if (en) {
      parts.push('<div class="ae-rec-layer-en" dir="ltr" lang="en">' + esc(en) + '</div>');
    }
    if (ur) {
      parts.push('<div class="ae-rec-layer-ur ae-ur" dir="rtl" lang="ur">' + esc(ur) + '</div>');
    }
    if (ro) {
      parts.push(
        '<div class="ae-rec-layer-ro" dir="ltr">' +
          '<span class="ae-rec-layer-ro-lbl">Roman Urdu</span>' +
          '<span>' + esc(ro) + '</span>' +
        '</div>'
      );
    }
    parts.push('</div>');
    return parts.join('');
  }

  /* Mixed EN/UR Script Classification & Paragraph Splitter */
  function isUrduProseSegment(seg) {
    var clean = String(seg || '').replace(/\u00ab[^\u00bb]*\u00bb/g, '').replace(/"[^"]*"/g, '');
    var urMatches = clean.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g);
    var enMatches = clean.match(/[A-Za-z]/g);
    var urCount = urMatches ? urMatches.length : 0;
    var enCount = enMatches ? enMatches.length : 0;
    if (urCount === 0) return false;
    if (enCount === 0) return true;
    return urCount >= enCount;
  }

  function splitMixedTextIntoSegments(rawText) {
    var result = [];
    if (!rawText) return result;
    var lines = String(rawText).split(/\r?\n+/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line) continue;

      /* Split mixed Urdu + English lines joined by em-dash, bullet, or spaced hyphen */
      var hasUr = /[\u0600-\u06FF]/.test(line);
      var hasEn = /[A-Za-z]{4,}/.test(line);
      if (hasUr && hasEn && /\s(?:\u2014|\u2013|\u2022|\|)\s/.test(line)) {
        var chunks = line.split(/\s(?:\u2014|\u2013|\u2022|\|)\s/);
        for (var j = 0; j < chunks.length; j++) {
          var ch = chunks[j].trim();
          if (ch) result.push(ch);
        }
      } else {
        result.push(line.replace(/\u2014/g, ' - '));
      }
    }
    return result;
  }

  function renderScholarlyDisclosureHTML(opts) {
    if (!opts || typeof opts !== 'object') return '';
    var titleNorm = opts.titleClean ? normalizeForCompare(opts.titleClean) : '';
    var seen = {};
    var segments = [];

    var rawBlocks = [opts.tafseer, opts.virtue, opts.note];
    for (var b = 0; b < rawBlocks.length; b++) {
      var segs = splitMixedTextIntoSegments(rawBlocks[b]);
      for (var s = 0; s < segs.length; s++) {
        var txt = segs[s].trim();
        if (!txt) continue;
        var norm = normalizeForCompare(txt);
        if (!norm || seen[norm]) continue;
        if (titleNorm && norm === titleNorm) continue;
        seen[norm] = true;
        segments.push(txt);
      }
    }

    var src = opts.sourceNote ? String(opts.sourceNote).replace(/\u2014/g, ' - ').trim() : '';
    if (src && seen[normalizeForCompare(src)]) src = '';

    if (segments.length === 0 && !src) return '';

    var layers = resolveLayers();
    var isOpen = opts.open === true || (opts.open !== false && layers.notesMode === 'expanded');
    var label = L(
      opts.labelEn || 'Scholarly Note & Method',
      opts.labelUr || '\u0639\u0644\u0645\u06cc \u0646\u0648\u0679 \u0627\u0648\u0631 \u0637\u0631\u06cc\u0642\u06c1'
    );

    var out = [
      '<details class="ae-rec-note"' + (isOpen ? ' open' : '') + '>',
        '<summary class="ae-rec-note-sum">',
          SVG_INFO,
          '<span>' + esc(label) + '</span>',
          '<span class="ae-rec-note-chev">' + SVG_CHEV + '</span>',
        '</summary>',
        '<div class="ae-rec-note-body">'
    ];

    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      if (isUrduProseSegment(seg)) {
        out.push('<p class="ae-rec-note-ur ae-ur" dir="rtl" lang="ur">' + esc(seg) + '</p>');
      } else {
        out.push('<p class="ae-rec-note-en" dir="ltr" lang="en">' + esc(seg) + '</p>');
      }
    }

    if (src) {
      var srcUr = isUrduProseSegment(src);
      out.push(
        '<div class="ae-rec-note-src' + (srcUr ? ' ae-ur' : '') + '"' + (srcUr ? ' dir="rtl" lang="ur"' : ' dir="ltr"') + '>' +
          esc(src) +
        '</div>'
      );
    }

    out.push('</div></details>');
    return out.join('');
  }

  /* ------------------------------------------------------------------------
     3. UNIFIED 4-STATE TACTILE COUNTER ENGINE
     ------------------------------------------------------------------------ */
  function buildCounterStatusHTML(cur, max) {
    if (cur >= max) {
      return SVG_CHECK + '<span>' + esc(L('Completed', '\u0645\u06a9\u0645\u0644')) + '</span>';
    }
    return SVG_RING + '<span>' + esc(L('Tap to Count', '\u06af\u0646\u062a\u06cc \u06a9\u06d2 \u0644\u06cc\u06d2 \u0679\u06cc\u067e \u06a9\u0631\u06cc\u06ba')) + '</span>';
  }

  function renderCounterDockHTML(opts) {
    var o = opts || {};
    var key = o.key !== undefined && o.key !== null ? String(o.key) : '';
    var max = Math.max(0, parseInt(o.max, 10) || 0);
    var cur = Math.max(0, parseInt(o.cur, 10) || 0);
    if (max > 0 && cur > max) cur = max;

    var audioHTML = o.audioBtnHTML ? ('<span class="ae-rec-cnt-audio">' + o.audioBtnHTML + '</span>') : '';
    var extraAttrs = o.extraAttrs ? (' ' + String(o.extraAttrs).trim()) : '';

    /* State 0: max <= 1 and NOT checklist -> ZERO counter, secondary action only */
    if (max <= 1 && !o.checklist) {
      if (!audioHTML) return '';
      return '<div class="ae-rec-action-dock" data-rec-dock-key="' + esc(key) + '"' + extraAttrs + '>' + audioHTML + '</div>';
    }

    /* Checklist State: max <= 1 and checklist -> Clean single 1-tap toggle */
    if (max <= 1 && o.checklist) {
      var checked = cur >= 1;
      var chkLbl = checked
        ? L(o.doneLabelEn || 'Step Done', o.doneLabelUr || '\u0642\u062f\u0645 \u0645\u06a9\u0645\u0644')
        : L(o.checkLabelEn || 'Mark Step Done', o.checkLabelUr || '\u0642\u062f\u0645 \u0645\u06a9\u0645\u0644 \u06a9\u0631\u06cc\u06ba');
      return (
        '<div class="ae-rec-counter-dock' + (o.compact ? ' is-compact' : '') + (checked ? ' is-done' : '') + '" data-rec-dock-key="' + esc(key) + '" data-rec-cur="' + (checked ? 1 : 0) + '" data-rec-max="1" data-rec-checklist="1"' + extraAttrs + '>' +
          '<button type="button" class="ae-rec-cnt-check' + (checked ? ' is-done' : '') + '" data-rec-cnt-action="toggle" data-rec-cnt-key="' + esc(key) + '" aria-pressed="' + (checked ? 'true' : 'false') + '">' +
            '<span class="ae-rec-cnt-status">' + (checked ? SVG_CHECK : SVG_RING) + '<span>' + esc(chkLbl) + '</span></span>' +
          '</button>' +
          audioHTML +
        '</div>'
      );
    }

    /* Multi-Count 4-State Tactile Dock (Idle -> Counting -> High-Count -> Completed) */
    var isDone = cur >= max;
    var pct = Math.max(0, Math.min(100, Math.round((cur / max) * 100)));
    var showPlus10 = max >= 33;
    var showTasbeeh = !!(o.showTasbeeh && max >= 33);
    var tasbeehExtra = o.tasbeehAttrs ? (' ' + String(o.tasbeehAttrs).trim()) : '';

    var parts = [
      '<div class="ae-rec-counter-dock' + (o.compact ? ' is-compact' : '') + (isDone ? ' is-done' : '') + '" data-rec-dock-key="' + esc(key) + '" data-rec-cur="' + cur + '" data-rec-max="' + max + '"' + extraAttrs + '>',
        '<button type="button" class="ae-rec-cnt-dec" data-rec-cnt-action="dec" data-rec-cnt-key="' + esc(key) + '"' + (cur <= 0 ? ' disabled' : '') + ' aria-label="' + esc(L('Decrease count', '\u06af\u0646\u062a\u06cc \u06a9\u0645 \u06a9\u0631\u06cc\u06ba')) + '">-1</button>',
        '<button type="button" class="ae-rec-cnt-main' + (isDone ? ' is-done' : '') + '" data-rec-cnt-action="inc" data-rec-cnt-key="' + esc(key) + '" style="--rec-pct:' + pct + '%;" aria-label="' + esc(L('Count recitation: ' + cur + ' of ' + max, '\u062a\u0644\u0627\u0648\u062a \u06af\u0646\u062a\u06cc: ' + cur + ' / ' + max)) + '">',
          '<span class="ae-rec-cnt-status">' + buildCounterStatusHTML(cur, max) + '</span>',
          '<span class="ae-rec-cnt-num" dir="ltr">' + cur + ' / ' + max + '</span>',
        '</button>'
    ];

    if (showPlus10) {
      parts.push(
        '<button type="button" class="ae-rec-cnt-plus10" data-rec-cnt-action="plus10" data-rec-cnt-key="' + esc(key) + '"' + (isDone ? ' hidden' : '') + ' aria-label="' + esc(L('Add 10 counts', '10 \u06a9\u0627 \u0627\u0636\u0627\u0641\u06c1 \u06a9\u0631\u06cc\u06ba')) + '">+10</button>'
      );
    }

    if (showTasbeeh) {
      parts.push(
        '<button type="button" class="ae-rec-cnt-tasbeeh" data-rec-cnt-action="tasbeeh" data-rec-cnt-key="' + esc(key) + '"' + tasbeehExtra + ' aria-label="' + esc(L('Open in Tasbeeh Counter', '\u062a\u0633\u0628\u06cc\u062d \u06a9\u0627\u0624\u0646\u0679\u0631 \u0645\u06cc\u06ba \u06a9\u06be\u0648\u0644\u06cc\u06ba')) + '" title="' + esc(L('Open in Tasbeeh Counter', '\u062a\u0633\u0628\u06cc\u062d \u06a9\u0627\u0624\u0646\u0679\u0631 \u0645\u06cc\u06ba \u06a9\u06be\u0648\u0644\u06cc\u06ba')) + '">' + SVG_TASBEEH + '</button>'
      );
    }

    parts.push(
      '<button type="button" class="ae-rec-cnt-reset" data-rec-cnt-action="reset" data-rec-cnt-key="' + esc(key) + '"' + (cur <= 0 ? ' hidden' : '') + ' aria-label="' + esc(L('Reset count', '\u06af\u0646\u062a\u06cc \u062f\u0648\u0628\u0627\u0631\u06c1 \u0634\u0631\u0648\u0639 \u06a9\u0631\u06cc\u06ba')) + '" title="' + esc(L('Reset count', '\u06af\u0646\u062a\u06cc \u062f\u0648\u0628\u0627\u0631\u06c1 \u0634\u0631\u0648\u0639 \u06a9\u0631\u06cc\u06ba')) + '">' + SVG_RESET + '</button>'
    );

    if (audioHTML) parts.push(audioHTML);
    parts.push('</div>');
    return parts.join('');
  }

  function pulseElement(el) {
    if (!el) return;
    el.classList.remove('is-pulse');
    void el.offsetWidth;
    el.classList.add('is-pulse');
    if (el.__aePulseTimer) clearTimeout(el.__aePulseTimer);
    el.__aePulseTimer = setTimeout(function () {
      el.classList.remove('is-pulse');
    }, 220);
  }

  function patchCounterDock(cardEl, cur, max) {
    if (!cardEl) return;
    var dock = cardEl.classList && cardEl.classList.contains('ae-rec-counter-dock')
      ? cardEl
      : cardEl.querySelector('.ae-rec-counter-dock');
    var card = cardEl.classList && cardEl.classList.contains('ae-rec-card')
      ? cardEl
      : (cardEl.closest ? cardEl.closest('.ae-rec-card') : null);

    var safeMax = Math.max(1, parseInt(max, 10) || (dock ? parseInt(dock.getAttribute('data-rec-max'), 10) : 1) || 1);
    var safeCur = Math.max(0, Math.min(safeMax, parseInt(cur, 10) || 0));
    var isDone = safeCur >= safeMax;
    var pct = Math.max(0, Math.min(100, Math.round((safeCur / safeMax) * 100)));

    if (dock) {
      var prevCur = parseInt(dock.getAttribute('data-rec-cur'), 10);
      dock.setAttribute('data-rec-cur', String(safeCur));
      dock.setAttribute('data-rec-max', String(safeMax));
      dock.classList.toggle('is-done', isDone);

      var chkBtn = dock.querySelector('.ae-rec-cnt-check');
      if (chkBtn) {
        chkBtn.classList.toggle('is-done', isDone);
        chkBtn.setAttribute('aria-pressed', isDone ? 'true' : 'false');
        var chkStatus = chkBtn.querySelector('.ae-rec-cnt-status');
        if (chkStatus) {
          var chkTxt = isDone
            ? L('Step Done', '\u0642\u062f\u0645 \u0645\u06a9\u0645\u0644')
            : L('Mark Step Done', '\u0642\u062f\u0645 \u0645\u06a9\u0645\u0644 \u06a9\u0631\u06cc\u06ba');
          chkStatus.innerHTML = (isDone ? SVG_CHECK : SVG_RING) + '<span>' + esc(chkTxt) + '</span>';
        }
        pulseElement(chkBtn);
      }

      var mainBtn = dock.querySelector('.ae-rec-cnt-main');
      if (mainBtn) {
        mainBtn.style.setProperty('--rec-pct', pct + '%');
        mainBtn.classList.toggle('is-done', isDone);
        mainBtn.setAttribute('aria-label', L('Count recitation: ' + safeCur + ' of ' + safeMax, '\u062a\u0644\u0627\u0648\u062a \u06af\u0646\u062a\u06cc: ' + safeCur + ' / ' + safeMax));
        var stEl = mainBtn.querySelector('.ae-rec-cnt-status');
        if (stEl) stEl.innerHTML = buildCounterStatusHTML(safeCur, safeMax);
        var numEl = mainBtn.querySelector('.ae-rec-cnt-num');
        if (numEl) numEl.textContent = safeCur + ' / ' + safeMax;
        if (isNaN(prevCur) || safeCur > prevCur) {
          pulseElement(mainBtn);
        }
      }

      var decBtn = dock.querySelector('.ae-rec-cnt-dec');
      if (decBtn) decBtn.disabled = safeCur <= 0;

      var plus10Btn = dock.querySelector('.ae-rec-cnt-plus10');
      if (plus10Btn) plus10Btn.hidden = isDone || safeMax < 33;

      var resetBtn = dock.querySelector('.ae-rec-cnt-reset');
      if (resetBtn) resetBtn.hidden = safeCur <= 0;
    }

    if (card) {
      card.classList.toggle('is-done', isDone);
      var med = card.querySelector('.ae-rec-medallion');
      if (med) {
        if (!med.hasAttribute('data-rec-step-label')) {
          med.setAttribute('data-rec-step-label', med.textContent || '');
        }
        med.classList.toggle('is-done', isDone);
        if (isDone) {
          med.innerHTML = SVG_CHECK;
        } else {
          med.textContent = med.getAttribute('data-rec-step-label') || '';
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     Tactile Feedback: Haptics + Soft Wooden Bead Web Audio
     ------------------------------------------------------------------------ */
  function getAudioContext() {
    if (audioCtx) return audioCtx;
    var Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function playBeadTone(kind) {
    var ctx = getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume();
      }
      var now = ctx.currentTime;

      if (kind === 'complete') {
        var freqs = [523.25, 659.25];
        for (var i = 0; i < freqs.length; i++) {
          var osc = ctx.createOscillator();
          var gain = ctx.createGain();
          var start = now + i * 0.085;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freqs[i], start);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(0.06, start + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.36);
        }
        return;
      }

      /* Soft wooden tasbeeh bead click */
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      var isSoft = (kind === 'undo' || kind === 'reset');
      o.type = 'triangle';
      o.frequency.setValueAtTime(isSoft ? 185 : 270, now);
      o.frequency.exponentialRampToValueAtTime(isSoft ? 115 : 140, now + 0.028);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(isSoft ? 0.042 : 0.072, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.038);
    } catch (_) {}
  }

  function triggerHaptic(kind) {
    try {
      var bridge = global.AndroidBridge;
      var hasPat = bridge && typeof bridge.hapticPattern === 'function';
      var hasTick = bridge && typeof bridge.hapticTick === 'function';
      var canVib = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

      if (kind === 'complete') {
        if (hasPat) { bridge.hapticPattern('complete'); return; }
        if (hasTick) { bridge.hapticTick(45); return; }
        if (canVib) { navigator.vibrate([0, 20, 45, 25]); return; }
      } else {
        if (hasPat) { bridge.hapticPattern('tick'); return; }
        if (hasTick) { bridge.hapticTick(12); return; }
        if (canVib) { navigator.vibrate(12); return; }
      }

      var ae = getAE();
      if (ae && typeof ae.haptic === 'function') {
        ae.haptic(kind === 'complete' ? 'medium' : 'light');
      }
    } catch (_) {}
  }

  function playFeedback(kind) {
    var k = kind || 'tap';
    var layers = resolveLayers();
    if (layers.haptics) {
      triggerHaptic(k);
    }
    if (layers.beadSound) {
      playBeadTone(k);
    }
  }

  /* ------------------------------------------------------------------------
     4. EDITORIAL COLLECTION MASTHEAD RENDERER & PROGRESS PATCHER
     ------------------------------------------------------------------------ */
  var introPanelSeq = 0;

  function renderMastheadHTML(opts) {
    var o = opts || {};
    var done = Math.max(0, parseInt(o.done, 10) || 0);
    var total = Math.max(0, parseInt(o.total, 10) || 0);
    if (total > 0 && done > total) done = total;
    var pct = total > 0 ? Math.round((done / total) * 100) : 0;

    var introSegments = o.intro ? splitMixedTextIntoSegments(o.intro) : [];
    var panelId = introSegments.length ? ('ae-rec-intro-' + (++introPanelSeq)) : '';

    var parts = ['<header class="ae-rec-masthead' + (o.darkHero ? ' is-hero' : '') + '">'];

    if (o.kicker) {
      parts.push('<div class="ae-rec-masthead-kicker">' + esc(o.kicker) + '</div>');
    }

    if (o.title) {
      var titleUr = isUr() || isUrduProseSegment(o.title);
      parts.push('<h1 class="ae-rec-masthead-title' + (titleUr ? ' ae-ur' : '') + '"' + (titleUr ? ' dir="rtl" lang="ur"' : '') + '>' + esc(String(o.title).replace(/\u2014/g, ' - ')) + '</h1>');
    }

    if (o.subtitle || introSegments.length) {
      parts.push('<div class="ae-rec-masthead-sub-row">');
      if (o.subtitle) {
        var subUr = isUr() || isUrduProseSegment(o.subtitle);
        parts.push('<p class="ae-rec-masthead-sub' + (subUr ? ' ae-ur' : '') + '"' + (subUr ? ' dir="rtl" lang="ur"' : '') + '>' + esc(String(o.subtitle).replace(/\u2014/g, ' - ')) + '</p>');
      }
      if (introSegments.length) {
        var introBtnLbl = L(o.introLabelEn || 'Instructions', o.introLabelUr || '\u06c1\u062f\u0627\u06cc\u0627\u062a');
        parts.push(
          '<button type="button" class="ae-rec-intro-btn" data-rec-intro-toggle="1" aria-expanded="false" aria-controls="' + panelId + '">' +
            '<span>' + esc(introBtnLbl) + '</span>' +
            '<span class="ae-rec-intro-chev">' + SVG_CHEV + '</span>' +
          '</button>'
        );
      }
      parts.push('</div>');
    }

    if (introSegments.length) {
      parts.push('<div class="ae-rec-intro-panel" id="' + panelId + '" hidden>');
      for (var i = 0; i < introSegments.length; i++) {
        var seg = introSegments[i];
        if (isUrduProseSegment(seg)) {
          parts.push('<p class="ae-rec-note-ur ae-ur" dir="rtl" lang="ur">' + esc(seg) + '</p>');
        } else {
          parts.push('<p class="ae-rec-note-en" dir="ltr" lang="en">' + esc(seg) + '</p>');
        }
      }
      parts.push('</div>');
    }

    if (total > 0) {
      var unitLbl = L(o.totalLabelEn || 'steps completed', o.totalLabelUr || '\u0645\u0631\u0627\u062d\u0644 \u0645\u06a9\u0645\u0644');
      parts.push(
        '<div class="ae-rec-progress" data-rec-progress="1">' +
          '<div class="ae-rec-progress-track"><div class="ae-rec-progress-fill" style="width:' + pct + '%;"></div></div>' +
          '<div class="ae-rec-progress-label"><bdi dir="ltr">' + done + ' / ' + total + '</bdi> ' + esc(unitLbl) + '</div>' +
        '</div>'
      );
    }

    parts.push('</header>');

    if (!o.hideToolbar) {
      parts.push('<div class="ae-rec-sticky-bar" data-rec-sticky-bar="1">');
      parts.push('<div class="ae-rec-toolbar">');
      if (o.playAllHTML) parts.push(o.playAllHTML);
      parts.push(buildToolbarControlsHTML({
        compact: o.compactToolbar,
        hideReciteToggle: o.hideReciteToggle,
        hideCollapseToggle: o.hideCollapseToggle,
        defaultCollapsed: o.defaultCollapsed
      }));
      if (o.extraToolbarHTML) parts.push(o.extraToolbarHTML);
      if (o.resetHTML) parts.push(o.resetHTML);
      parts.push('</div>');
      parts.push('</div>');
    }

    return parts.join('');
  }

  function patchMastheadProgress(container, done, total, labelEn, labelUr) {
    if (!container) return;
    var wrap = container.querySelector('[data-rec-progress]');
    if (!wrap) return;
    var safeTotal = Math.max(1, parseInt(total, 10) || 1);
    var safeDone = Math.max(0, Math.min(safeTotal, parseInt(done, 10) || 0));
    var pct = Math.round((safeDone / safeTotal) * 100);
    var fill = wrap.querySelector('.ae-rec-progress-fill');
    if (fill) fill.style.width = pct + '%';
    var lbl = wrap.querySelector('.ae-rec-progress-label');
    if (lbl) {
      var unit = L(labelEn || 'steps completed', labelUr || '\u0645\u0631\u0627\u062d\u0644 \u0645\u06a9\u0645\u0644');
      lbl.innerHTML = '<bdi dir="ltr">' + safeDone + ' / ' + safeTotal + '</bdi> ' + esc(unit);
    }
  }

  /* ------------------------------------------------------------------------
     Auto-Sync Root Attributes on Language / Senior Mode Changes
     ------------------------------------------------------------------------ */
  function startRootObserver() {
    if (rootObserverStarted || typeof MutationObserver !== 'function' || !document.documentElement) return;
    rootObserverStarted = true;
    var lastLang = document.documentElement.lang;
    var lastSenior = isSeniorActive();
    var obs = new MutationObserver(function () {
      var curLang = document.documentElement.lang;
      var curSenior = isSeniorActive();
      if (curLang !== lastLang || curSenior !== lastSenior) {
        lastLang = curLang;
        lastSenior = curSenior;
        applyToRoot();
      }
    });
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang', 'class', 'data-senior']
    });
  }

  function boot() {
    ensureState();
    applyToRoot();
    startRootObserver();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  global.AERecitation = {
    ensureState: ensureState,
    resolveLayers: resolveLayers,
    applyToRoot: applyToRoot,
    applyPreset: applyPreset,
    toggleReciteOnly: toggleReciteOnly,
    setSetting: setSetting,
    getActiveSummaryLabel: getActiveSummaryLabel,
    openSettingsSheet: openSettingsSheet,
    buildToolbarControlsHTML: buildToolbarControlsHTML,
    bindToolbarControls: bindToolbarControls,
    renderCardTransToggleHTML: renderCardTransToggleHTML,
    setCollapsedState: setCollapsedState,
    cleanHeaderText: cleanHeaderText,
    stripLeadingStepNumber: stripLeadingStepNumber,
    cleanSubtitleText: cleanSubtitleText,
    cleanBodyText: cleanBodyText,
    formatRomanUrdu: formatRomanUrdu,
    renderLayersHTML: renderLayersHTML,
    renderScholarlyDisclosureHTML: renderScholarlyDisclosureHTML,
    renderCounterDockHTML: renderCounterDockHTML,
    patchCounterDock: patchCounterDock,
    playFeedback: playFeedback,
    renderMastheadHTML: renderMastheadHTML,
    patchMastheadProgress: patchMastheadProgress
  };
})(window);
