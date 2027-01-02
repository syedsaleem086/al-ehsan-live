/* ==========================================================================
   Al-Ehsan Interactive Hizb-ul-Bahr Recitation Guide
   Ported from MyQuran Hizb-ul-Bahr Guide | Daily localStorage Persistence
   Exports: window.AEHizbulBahrGuide
   ES5-Compatible | Zero External Dependencies | Android WebView Safe
   ========================================================================== */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'ae_hizbul_bahr_state_v1';

  /* ------------------------------------------------------------------------
     Crisp Inline SVG Icons
     ------------------------------------------------------------------------ */
  function svgIcon(body, size) {
    var s = size || 18;
    return '<svg class="ae-hb-svg-ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  var ICONS = {
    right: svgIcon('<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>', 20),
    left: svgIcon('<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>', 20),
    front: svgIcon('<path d="M7 17L17 7"/><path d="M9 7h8v8"/>', 20),
    back: svgIcon('<path d="M17 7L7 17"/><path d="M15 17H7V9"/>', 20),
    up: svgIcon('<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>', 20),
    down: svgIcon('<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>', 20),
    palms: svgIcon(
      '<path d="M4.5 11.5V7a1 1 0 0 1 2 0v4"/><path d="M6.5 10.5V5.5a1 1 0 0 1 2 0v5"/><path d="M8.5 10.5V6.5a1 1 0 0 1 2 0v7c0 3-1.4 5-3.8 5H6c-1.8 0-3-1.4-3-3.5v-2.2a1 1 0 0 1 1.5-.87z"/>' +
      '<path d="M19.5 11.5V7a1 1 0 0 0-2 0v4"/><path d="M17.5 10.5V5.5a1 1 0 0 0-2 0v5"/><path d="M15.5 10.5V6.5a1 1 0 0 0-2 0v7c0 3 1.4 5 3.8 5H18c1.8 0 3-1.4 3-3.5v-2.2a1 1 0 0 0-1.5-.87z"/>',
      22
    ),
    pointUp: svgIcon('<path d="M10.5 12V4.5a1.5 1.5 0 0 1 3 0V12"/><path d="M13.5 10.5a1.5 1.5 0 0 1 3 0V13"/><path d="M16.5 11.5a1.5 1.5 0 0 1 3 0V15c0 3.5-2.5 6-6 6h-2.2c-2.4 0-4.3-1.6-5-4l-1-3.3a1.3 1.3 0 0 1 2.2-1.2L10.5 15"/>', 19),
    heart: svgIcon('<path d="M12 20.5s-7-4.4-9-8.5C1.5 8.8 3.7 5.5 7 5.5c2 0 3.5 1.1 5 2.8 1.5-1.7 3-2.8 5-2.8 3.3 0 5.5 3.3 4 6.5-2 4.1-9 8.5-9 8.5z"/>', 18),
    fistDown: svgIcon('<rect x="6" y="4" width="12" height="8" rx="3.5"/><path d="M9 4v4 M12 4v4 M15 4v4 M12 14v6 M9 17l3 3 3-3"/>', 19),
    closeFist: svgIcon('<path d="M6 12V8.5a1.5 1.5 0 0 1 3 0V11"/><path d="M9 11V7.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 11V7.5a1.5 1.5 0 0 1 3 0V11"/><path d="M15 11V8.5a1.5 1.5 0 0 1 3 0V15a5.5 5.5 0 0 1-5.5 5.5H10A4.5 4.5 0 0 1 5.5 16v-3.5A1.5 1.5 0 0 1 7 11h7.5a1.5 1.5 0 0 1 0 3H10"/>', 19),
    hand: svgIcon('<path d="M7.5 11.5V6.8a1.2 1.2 0 0 1 2.4 0v4.7"/><path d="M9.9 10.5V4.8a1.2 1.2 0 0 1 2.4 0v5.7"/><path d="M12.3 10.5V5.5a1.2 1.2 0 0 1 2.4 0v5.7"/><path d="M14.7 11.5V7.5a1.2 1.2 0 0 1 2.4 0v7.4c0 3.5-2.5 6.1-6.1 6.1h-.8c-2.4 0-4.3-1.5-5.2-3.8l-1.3-3.2a1.2 1.2 0 0 1 2.1-1.1l1.7 1.6"/>', 19),
    reset: svgIcon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', 15),
    check: svgIcon('<path d="M5 12.5l4.5 4.5L19 7"/>', 14)
  };

  /* ------------------------------------------------------------------------
     Canonical Hizb-ul-Bahr Ritual Data (Hanafi Dual-Madd + 100% Tashkeel)
     ------------------------------------------------------------------------ */
  var FINGERS = [
    { num: 1, en: 'Pinky', ur: '\u0686\u06be\u0646\u06af\u0644\u06cc\u0627' },
    { num: 2, en: 'Ring', ur: '\u062f\u0648\u0633\u0631\u06cc' },
    { num: 3, en: 'Middle', ur: '\u0628\u06cc\u0686 \u06a9\u06cc' },
    { num: 4, en: 'Index', ur: '\u0634\u06c1\u0627\u062f\u062a' },
    { num: 5, en: 'Thumb', ur: '\u0627\u0646\u06af\u0648\u0679\u06be\u0627' }
  ];

  var PART4_LETTERS = ['\u0643\u0653', '\u0647\u0670', '\u064a\u0670', '\u0639\u0653', '\u0635\u0653'];
  var PART11_OPEN_LETTERS = ['\u062d\u0670', '\u0645\u0653', '\u0639\u0653', '\u0633\u0653', '\u0642\u0653'];

  var PART4_STEPS = [
    {
      num: 1,
      icon: ICONS.closeFist,
      en: '1st time: Close fingers',
      ur: '\u067e\u06c1\u0644\u06cc \u0628\u0627\u0631: \u0686\u06be\u0646\u06af\u0644\u06cc\u0627 \u0633\u06d2 \u0627\u0646\u06af\u0648\u0679\u06be\u06d2 \u062a\u06a9 \u0628\u0646\u062f \u06a9\u0631\u06cc\u06ba'
    },
    {
      num: 2,
      icon: ICONS.hand,
      en: '2nd time: Open fingers',
      ur: '\u062f\u0648\u0633\u0631\u06cc \u0628\u0627\u0631: \u0627\u0633\u06cc \u062a\u0631\u062a\u06cc\u0628 \u0633\u06d2 \u06a9\u06be\u0648\u0644\u06cc\u06ba'
    },
    {
      num: 3,
      icon: ICONS.closeFist,
      en: '3rd time: Close & keep closed',
      ur: '\u062a\u06cc\u0633\u0631\u06cc \u0628\u0627\u0631: \u062f\u0648\u0628\u0627\u0631\u06c1 \u0628\u0646\u062f \u06a9\u0631\u06cc\u06ba \u0627\u0648\u0631 \u0628\u0646\u062f \u0631\u06a9\u06be\u06cc\u06ba'
    }
  ];

  var PART5_STEPS = [
    {
      num: 1,
      en: 'Open Pinky',
      ur: '\u067e\u06c1\u0644\u06cc \u0627\u0646\u06af\u0644\u06cc (\u0686\u06be\u0646\u06af\u0644\u06cc\u0627) \u06a9\u06be\u0648\u0644\u06cc\u06ba',
      ar: '\u0627\u064f\u0646\u0652\u0635\u064f\u0631\u0652\u0646\u064e\u0627 \u0641\u064e\u0625\u0650\u0646\u0651\u064e\u0643\u064e \u062e\u064e\u064a\u0652\u0631\u064f \u0627\u0644\u0646\u0651\u064e\u0627\u0635\u0650\u0631\u0650\u064a\u0652\u0646\u064e'
    },
    {
      num: 2,
      en: 'Open Ring Finger',
      ur: '\u062f\u0648\u0633\u0631\u06cc \u0627\u0646\u06af\u0644\u06cc \u06a9\u06be\u0648\u0644\u06cc\u06ba',
      ar: '\u0648\u064e\u0627\u0641\u0652\u062a\u064e\u062d\u0652 \u0644\u064e\u0646\u064e\u0627 \u0641\u064e\u0625\u0650\u0646\u0651\u064e\u0643\u064e \u062e\u064e\u064a\u0652\u0631\u064f \u0627\u0644\u0652\u0641\u064e\u0627\u062a\u0650\u062d\u0650\u064a\u0652\u0646\u064e'
    },
    {
      num: 3,
      en: 'Open Middle Finger',
      ur: '\u062a\u06cc\u0633\u0631\u06cc (\u0628\u06cc\u0686 \u06a9\u06cc) \u0627\u0646\u06af\u0644\u06cc \u06a9\u06be\u0648\u0644\u06cc\u06ba',
      ar: '\u0648\u064e\u0627\u063a\u0652\u0641\u0650\u0631\u0652 \u0644\u064e\u0646\u064e\u0627 \u0641\u064e\u0625\u0650\u0646\u0651\u064e\u0643\u064e \u062e\u064e\u064a\u0652\u0631\u064f \u0627\u0644\u0652\u063a\u064e\u0627\u0641\u0650\u0631\u0650\u064a\u0652\u0646\u064e'
    },
    {
      num: 4,
      en: 'Open Index Finger',
      ur: '\u0686\u0648\u062a\u06be\u06cc (\u0634\u06c1\u0627\u062f\u062a \u06a9\u06cc) \u0627\u0646\u06af\u0644\u06cc \u06a9\u06be\u0648\u0644\u06cc\u06ba',
      ar: '\u0648\u064e\u0627\u0631\u0652\u062d\u064e\u0645\u0652\u0646\u064e\u0627 \u0641\u064e\u0625\u0650\u0646\u0651\u064e\u0643\u064e \u062e\u064e\u064a\u0652\u0631\u064f \u0627\u0644\u0631\u0651\u064e\u0627\u062d\u0650\u0645\u0650\u064a\u0652\u0646\u064e'
    },
    {
      num: 5,
      en: 'Open Thumb',
      ur: '\u067e\u0627\u0646\u0686\u0648\u06cc\u06ba \u0627\u0646\u06af\u0644\u06cc (\u0627\u0646\u06af\u0648\u0679\u06be\u0627) \u06a9\u06be\u0648\u0644\u06cc\u06ba',
      ar: '\u0648\u064e\u0627\u0631\u0652\u0632\u064f\u0642\u0652\u0646\u064e\u0627 \u0641\u064e\u0625\u0650\u0646\u0651\u064e\u0643\u064e \u062e\u064e\u064a\u0652\u0631\u064f \u0627\u0644\u0631\u0651\u064e\u0627\u0632\u0650\u0642\u0650\u064a\u0652\u0646\u064e'
    }
  ];

  var PART5_REST_ARABIC = '\u0648\u064e\u0627\u062d\u0652\u0641\u064e\u0638\u0652\u0646\u064e\u0627 \u0641\u064e\u0625\u0650\u0646\u0651\u064e\u0643\u064e \u062e\u064e\u064a\u0652\u0631\u064f \u0627\u0644\u0652\u062d\u064e\u0627\u0641\u0650\u0638\u0650\u064a\u0652\u0646\u064e\u060c \u0648\u064e\u0627\u0647\u0652\u062f\u0650\u0646\u064e\u0627 \u0648\u064e\u0646\u064e\u062c\u0651\u0650\u0646\u064e\u0627 \u0645\u0650\u0646\u064e \u0627\u0644\u0652\u0642\u064e\u0648\u0652\u0645\u0650 \u0627\u0644\u0638\u0651\u064e\u0627\u0644\u0650\u0645\u0650\u064a\u0652\u0646\u064e\u060c \u0648\u064e\u0647\u064e\u0628\u0652 \u0644\u064e\u0646\u064e\u0627 \u0631\u0650\u064a\u0652\u062d\u064b\u0627 \u0637\u064e\u064a\u0651\u0650\u0628\u064e\u0629\u064b \u0643\u064e\u0645\u064e\u0627 \u0647\u0650\u064a\u064e \u0641\u0650\u064a\u0652 \u0639\u0650\u0644\u0652\u0645\u0650\u0643\u064e\u060c \u0648\u064e\u0627\u0646\u0652\u0634\u064f\u0631\u0652\u0647\u064e\u0627 \u0639\u064e\u0644\u064e\u064a\u0652\u0646\u064e\u0627 \u0645\u0650\u0646\u0652 \u062e\u064e\u0632\u064e\u0627\u0653\u0626\u0650\u0646\u0650 \u0631\u064e\u062d\u0652\u0645\u064e\u062a\u0650\u0643\u064e\u060c \u0648\u064e\u0627\u062d\u0652\u0645\u0650\u0644\u0652\u0646\u064e\u0627 \u0628\u0650\u0647\u064e\u0627 \u062d\u064e\u0645\u0652\u0644\u064e \u0627\u0644\u0652\u0643\u064e\u0631\u064e\u0627\u0645\u064e\u0629\u0650 \u0645\u064e\u0639\u064e \u0627\u0644\u0633\u0651\u064e\u0644\u064e\u0627\u0645\u064e\u0629\u0650 \u0648\u064e\u0627\u0644\u0652\u0639\u064e\u0627\u0641\u0650\u064a\u064e\u0629\u0650 \u0641\u0650\u064a \u0627\u0644\u062f\u0651\u0650\u064a\u0652\u0646\u0650 \u0648\u064e\u0627\u0644\u062f\u0651\u064f\u0646\u0652\u064a\u064e\u0627 \u0648\u064e\u0627\u0644\u0652\u0627\u0670\u062e\u0650\u0631\u064e\u0629\u0650\u060c \u0625\u0650\u0646\u0651\u064e\u0643\u064e \u0639\u064e\u0644\u0670\u0649 \u0643\u064f\u0644\u0651\u0650 \u0634\u064e\u064a\u0652\u0621\u064d \u0642\u064e\u062f\u0650\u064a\u0652\u0631\u064c';

  var PART8_REST_ARABIC = '\u0648\u064e\u0639\u064e\u0646\u064e\u062a\u0650 \u0627\u0644\u0652\u0648\u064f\u062c\u064f\u0648\u0652\u0647\u064f \u0644\u0650\u0644\u0652\u062d\u064e\u064a\u0651\u0650 \u0627\u0644\u0652\u0642\u064e\u064a\u0651\u064f\u0648\u0652\u0645\u0650 \u0648\u064e\u0642\u064e\u062f\u0652 \u062e\u064e\u0627\u0628\u064e \u0645\u064e\u0646\u0652 \u062d\u064e\u0645\u064e\u0644\u064e \u0638\u064f\u0644\u0652\u0645\u064b\u0627';

  var PART10_DIRS = [
    { num: 1, icon: ICONS.right, en: 'Right', ur: '\u062f\u0627\u06c1\u0646\u06cc \u0637\u0631\u0641 \u067e\u06be\u0648\u0646\u06a9' },
    { num: 2, icon: ICONS.left, en: 'Left', ur: '\u0628\u0627\u0626\u06cc\u06ba \u0637\u0631\u0641 \u067e\u06be\u0648\u0646\u06a9' },
    { num: 3, icon: ICONS.front, en: 'Front', ur: '\u0633\u0627\u0645\u0646\u06d2 \u067e\u06be\u0648\u0646\u06a9' },
    { num: 4, icon: ICONS.back, en: 'Back', ur: '\u067e\u06cc\u0686\u06be\u06d2 \u067e\u06be\u0648\u0646\u06a9' },
    { num: 5, icon: ICONS.up, en: 'Up', ur: '\u0627\u0648\u067e\u0631 \u067e\u06be\u0648\u0646\u06a9' },
    { num: 6, icon: ICONS.down, en: 'Down', ur: '\u0646\u06cc\u0686\u06d2 \u067e\u06be\u0648\u0646\u06a9' },
    { num: 7, icon: ICONS.palms, en: 'Palms & Wipe Body', ur: '\u062f\u0648\u0646\u0648\u06ba \u06c1\u0627\u062a\u06be\u0648\u06ba \u067e\u0631 \u062f\u0645 \u06a9\u0631 \u06a9\u06d2 \u062a\u0645\u0627\u0645 \u0628\u062f\u0646 \u067e\u0631 \u0645\u0644\u06cc\u06ba', isPalms: true }
  ];

  var PART10_REST_ARABIC = '\u062d\u064f\u0645\u0651\u064e \u0627\u0644\u0652\u0623\u064e\u0645\u0652\u0631\u064f \u0648\u064e\u062c\u064e\u0627\u0653\u0621\u064e \u0627\u0644\u0646\u0651\u064e\u0635\u0652\u0631\u064f \u0641\u064e\u0639\u064e\u0644\u064e\u064a\u0652\u0646\u064e\u0627 \u0644\u064e\u0627 \u064a\u064f\u0646\u0652\u0635\u064e\u0631\u064f\u0648\u0652\u0646\u064e';

  /* 0-based verse indices for Parts 12, 14, 15, 16, 17, 18 */
  var REPEAT_GUIDES = {
    11: { target: 7, en: 'Recite 7 times for complete protection', ur: '\u06cc\u06c1 \u062f\u0639\u0627 \u06f7 \u0645\u0631\u062a\u0628\u06c1 \u067e\u0691\u06be\u06cc\u06ba' },
    13: { target: 3, en: 'Recite 3 times', ur: '\u06f3 \u0645\u0631\u062a\u0628\u06c1 \u067e\u0691\u06be\u06cc\u06ba' },
    14: { target: 3, en: 'Recite 3 times', ur: '\u06f3 \u0645\u0631\u062a\u0628\u06c1 \u067e\u0691\u06be\u06cc\u06ba' },
    15: { target: 7, en: 'Recite 7 times', ur: '\u06f7 \u0645\u0631\u062a\u0628\u06c1 \u067e\u0691\u06be\u06cc\u06ba' },
    16: { target: 3, en: 'Recite 3 times', ur: '\u06f3 \u0645\u0631\u062a\u0628\u06c1 \u067e\u0691\u06be\u06cc\u06ba' },
    17: { target: 3, en: 'Recite 3 times', ur: '\u06f3 \u0645\u0631\u062a\u0628\u06c1 \u067e\u0691\u06be\u06cc\u06ba' }
  };

  var ALL_WIDGET_KEYS = ['part4', 'part5', 'part8', 'part10', 'part11', 'rep-11', 'rep-13', 'rep-14', 'rep-15', 'rep-16', 'rep-17'];

  /* ------------------------------------------------------------------------
     Daily Persisted State (Auto-Resets Each Local Calendar Day)
     ------------------------------------------------------------------------ */
  function getTodayKey() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function createFreshState() {
    return {
      dayKey: getTodayKey(),
      part4Step: 0,
      part5Step: 0,
      part8Step: 0,
      part10Step: 0,
      part11Step: 0,
      reps: {},
      updatedAt: Date.now()
    };
  }

  function readStorageRaw() {
    try {
      if (global.localStorage) {
        var v = global.localStorage.getItem(STORAGE_KEY);
        if (v) return v;
      }
    } catch (_) {}
    try {
      if (global.sessionStorage) {
        return global.sessionStorage.getItem(STORAGE_KEY);
      }
    } catch (_) {}
    return null;
  }

  function writeStorageObj(obj) {
    var serialized;
    try {
      serialized = JSON.stringify(obj);
    } catch (_) {
      return;
    }
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, serialized);
        return;
      }
    } catch (_) {}
    try {
      if (global.sessionStorage) {
        global.sessionStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch (_) {}
  }

  function loadState() {
    var today = getTodayKey();
    try {
      var raw = readStorageRaw();
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.dayKey === today) {
          var fresh = createFreshState();
          fresh.part4Step = Math.max(0, Math.min(3, parseInt(parsed.part4Step, 10) || 0));
          fresh.part5Step = Math.max(0, Math.min(5, parseInt(parsed.part5Step, 10) || 0));
          fresh.part8Step = Math.max(0, Math.min(3, parseInt(parsed.part8Step, 10) || 0));
          fresh.part10Step = Math.max(0, Math.min(7, parseInt(parsed.part10Step, 10) || 0));
          fresh.part11Step = Math.max(0, Math.min(2, parseInt(parsed.part11Step, 10) || 0));
          fresh.reps = (parsed.reps && typeof parsed.reps === 'object') ? parsed.reps : {};
          fresh.updatedAt = Number(parsed.updatedAt) || Date.now();
          return fresh;
        }
      }
    } catch (_) {}
    var init = createFreshState();
    writeStorageObj(init);
    return init;
  }

  var state = loadState();

  function ensureFreshDay() {
    var today = getTodayKey();
    if (!state || state.dayKey !== today) {
      state = loadState();
    }
    return state;
  }

  function saveState() {
    state.dayKey = getTodayKey();
    state.updatedAt = Date.now();
    writeStorageObj(state);
  }

  function playFeedback(kind) {
    if (global.AERecitation && typeof global.AERecitation.playFeedback === 'function') {
      try {
        global.AERecitation.playFeedback(kind || 'tap');
        return;
      } catch (_) {}
    }
    try {
      if (navigator && typeof navigator.vibrate === 'function') {
        navigator.vibrate(kind === 'complete' ? [0, 18, 40, 22] : 10);
      }
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Language, Escaping & Tajweed Helpers
     ------------------------------------------------------------------------ */
  function resolveLang(lang) {
    if (lang === 'ur' || lang === 'en') return lang;
    if (global.AE && global.AE.state && global.AE.state.lang === 'ur') return 'ur';
    if (document.documentElement && document.documentElement.lang === 'ur') return 'ur';
    return 'en';
  }

  function esc(str) {
    if (str === undefined || str === null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function arSpan(text, extraCls) {
    var cls = extraCls ? ('ae-hb-ar ' + extraCls) : 'ae-hb-ar';
    return '<bdi class="' + cls + '" dir="rtl" lang="ar">' + esc(text) + '</bdi>';
  }

  function stripArabic(str) {
    return String(str || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u06E4\uF400-\uF8FF]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064a')
      .replace(/\u06cc/g, '\u064a')
      .replace(/\u06a9/g, '\u0643')
      .replace(/[^\u0621-\u064A]/g, '');
  }

  function renderTajweedText(text) {
    var raw = String(text || '');
    if (!raw) return '';
    var tjEnabled = document.documentElement && document.documentElement.getAttribute('data-tajweed') === 'on';
    if (tjEnabled && global.TajweedEngine && typeof global.TajweedEngine.renderText === 'function') {
      try {
        return global.TajweedEngine.renderText(raw, { enabled: true });
      } catch (_) {}
    }
    return esc(raw);
  }

  function splitTrailingPunct(token) {
    var m = String(token || '').match(/^([\s\S]*?)([\u060c\u061b\u061f.,!:\u2022\u00b7]+)$/);
    if (m && m[1]) {
      return { core: m[1], trail: m[2] };
    }
    return { core: String(token || ''), trail: '' };
  }

  /* Tokenize plain Arabic text to inject inline trigger pins on Parts 2, 6, 11
     while keeping non-trigger spans contiguous so cross-word Tajweed rules remain intact. */
  function renderArabicWithTriggers(arabicText, idx) {
    var raw = String(arabicText || '');
    if (!raw) return '';
    if (idx !== 1 && idx !== 5 && idx !== 10) {
      return renderTajweedText(raw);
    }

    var tokens = raw.split(/(\s+)/);
    var out = [];
    var buf = '';
    var p1 = false;
    var p2 = false;

    function flushBuf() {
      if (buf) {
        out.push(renderTajweedText(buf));
        buf = '';
      }
    }

    function pushPinned(coreText, pinNum, trailText) {
      flushBuf();
      out.push(
        '<span class="ae-hb-trigger" data-ae-hb-pin="' + pinNum + '">' +
          renderTajweedText(coreText) +
          '<sup class="ae-hb-pin" aria-hidden="true">' + pinNum + '</sup>' +
        '</span>' +
        esc(trailText || '')
      );
    }

    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i];
      if (!tok) continue;
      if (/^\s+$/.test(tok)) {
        buf += tok;
        continue;
      }

      var norm = stripArabic(tok);
      var sp;

      if (idx === 1) {
        if (!p1 && norm === '\u0634\u062f\u064a\u062f\u0627') {
          sp = splitTrailingPunct(tok);
          pushPinned(sp.core, 1, sp.trail);
          p1 = true;
          continue;
        }
        if (!p2 && (norm === '\u0648\u0627\u0646\u0635\u0631\u0646\u0627' || norm === '\u0627\u0646\u0635\u0631\u0646\u0627')) {
          sp = splitTrailingPunct(tok);
          pushPinned(sp.core, 2, sp.trail);
          p2 = true;
          continue;
        }
      } else if (idx === 5) {
        if (!p1 && norm === '\u0627\u0645\u0648\u0631\u0646\u0627') {
          sp = splitTrailingPunct(tok);
          pushPinned(sp.core, 1, sp.trail);
          p1 = true;
          continue;
        }
        if (!p2 && norm === '\u0648\u062c\u0648\u0647') {
          sp = splitTrailingPunct(tok);
          pushPinned(sp.core, 2, sp.trail);
          p2 = true;
          continue;
        }
      } else if (idx === 10) {
        if (!p1 && norm === '\u0643\u0647\u064a\u0639\u0635') {
          sp = splitTrailingPunct(tok);
          pushPinned(sp.core, 1, sp.trail);
          p1 = true;
          continue;
        }
        if (!p2 && norm === '\u062d\u0645' && i + 2 < tokens.length && stripArabic(tokens[i + 2]) === '\u0639\u0633\u0642') {
          var nextSp = splitTrailingPunct(tokens[i + 2]);
          flushBuf();
          out.push(
            '<span class="ae-hb-trigger" data-ae-hb-pin="2">' +
              renderTajweedText(tok + tokens[i + 1] + nextSp.core) +
              '<sup class="ae-hb-pin" aria-hidden="true">2</sup>' +
            '</span>' +
            esc(nextSp.trail || '')
          );
          p2 = true;
          i += 2;
          continue;
        }
      }

      buf += tok;
    }

    flushBuf();
    return out.join('');
  }

  /* ------------------------------------------------------------------------
     Progress Stats Across All 11 Interactive Actions
     ------------------------------------------------------------------------ */
  function getProgressStats() {
    ensureFreshDay();
    var done = 0;
    var total = ALL_WIDGET_KEYS.length;
    if (state.part4Step >= 3) done++;
    if (state.part5Step >= 5) done++;
    if (state.part8Step >= 3) done++;
    if (state.part10Step >= 7) done++;
    if (state.part11Step >= 2) done++;
    var repKeys = [11, 13, 14, 15, 16, 17];
    for (var i = 0; i < repKeys.length; i++) {
      var k = repKeys[i];
      var cfg = REPEAT_GUIDES[k];
      if ((Number(state.reps[k]) || 0) >= cfg.target) done++;
    }
    return { done: done, total: total };
  }

  function hasRepeatBar(idx) {
    return !!REPEAT_GUIDES[Number(idx)];
  }

  function hasInteractiveWidget(idx) {
    var n = Number(idx);
    return n === 1 || n === 3 || n === 4 || n === 5 || n === 7 || n === 9 || n === 10 || !!REPEAT_GUIDES[n];
  }

  function hasBuiltInCounter(idx) {
    var n = Number(idx);
    return n === 3 || n === 4 || n === 7 || n === 9 || n === 10 || !!REPEAT_GUIDES[n];
  }

  /* ------------------------------------------------------------------------
     Widget Renderers
     ------------------------------------------------------------------------ */
  function buildFingerKeyHtml(letters, isInline) {
    var html = [];
    for (var i = 0; i < letters.length; i++) {
      var fg = FINGERS[i];
      html.push(
        '<div class="ae-hb-key-item">' +
          '<div class="ae-hb-key-top">' +
            '<span class="ae-hb-key-num">' + fg.num + '</span>' +
            '<span class="ae-hb-key-ar" dir="rtl" lang="ar">' + esc(letters[i]) + '</span>' +
          '</div>' +
          '<div class="ae-hb-key-en">' + esc(fg.en) + '</div>' +
          '<div class="ae-hb-key-ur" dir="rtl" lang="ur">' + esc(fg.ur) + '</div>' +
        '</div>'
      );
    }
    return '<div class="ae-hb-finger-key' + (isInline ? ' is-inline' : '') + '" dir="rtl" aria-label="Right hand finger order from Pinky 1 to Thumb 5">' + html.join('') + '</div>';
  }

  function renderTopStrip(lang) {
    ensureFreshDay();
    var ur = resolveLang(lang) === 'ur';
    var stats = getProgressStats();
    var allDone = stats.done >= stats.total;
    var titleText = ur
      ? '\u062d\u0632\u0628 \u0627\u0644\u0628\u062d\u0631 \u06a9\u06d2 \u0639\u0645\u0644\u06cc \u0627\u0634\u0627\u0631\u0627\u062a'
      : 'Recitation Actions';
    var resetText = ur ? '\u062f\u0648\u0628\u0627\u0631\u06c1' : 'Reset';
    var ariaText = ur
      ? '\u062d\u0632\u0628 \u0627\u0644\u0628\u062d\u0631 \u0639\u0645\u0644\u06cc \u0631\u06c1\u0646\u0645\u0627'
      : 'Hizb-ul-Bahr Recitation Guide';

    return (
      '<div class="ae-hb-top-strip" data-ae-hb-top-strip="1" role="region" aria-label="' + esc(ariaText) + '">' +
        '<div class="ae-hb-top-legend">' +
          '<span class="ae-hb-top-ico">' + ICONS.hand + '</span>' +
          '<span class="' + (ur ? 'ae-ur' : '') + '">' + esc(titleText) + '</span>' +
        '</div>' +
        '<div class="ae-hb-top-right">' +
          '<span class="ae-hb-top-badge' + (allDone ? ' done' : '') + '" data-ae-hb-top-badge="1" dir="ltr">' + stats.done + ' / ' + stats.total + '</span>' +
          '<button type="button" class="ae-hb-reset-all-btn" data-ae-hb-act="reset-all" title="' + esc(ur ? '\u062a\u0645\u0627\u0645 \u0627\u0634\u0627\u0631\u0627\u062a \u0631\u06cc \u0633\u06cc\u0679 \u06a9\u0631\u06cc\u06ba' : 'Reset all interactive taps') + '">' +
            ICONS.reset +
            '<span>' + esc(resetText) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPart4WidgetHtml() {
    ensureFreshDay();
    var s = Math.max(0, Math.min(3, Number(state.part4Step) || 0));
    var done = s >= 3;
    var rows = [];
    for (var idx = 0; idx < PART4_STEPS.length; idx++) {
      var st = PART4_STEPS[idx];
      var isDone = idx < s;
      var isActive = !done && idx === s;
      rows.push(
        '<button type="button" class="ae-hb-step-row' + (isActive ? ' active' : '') + (isDone ? ' done' : '') + '" data-ae-hb-act="p4-step" data-ae-hb-val="' + idx + '">' +
          '<span class="ae-hb-step-left">' +
            '<span class="ae-hb-step-circle">' + (isDone ? ICONS.check : st.num) + '</span>' +
            '<span class="ae-hb-step-ico">' + st.icon + '</span>' +
            '<span class="ae-hb-step-cue">' +
              '<span class="ae-hb-step-en">' + esc(st.en) + '</span>' +
              '<span class="ae-hb-step-ur" dir="rtl" lang="ur">' + esc(st.ur) + '</span>' +
            '</span>' +
          '</span>' +
          '<span class="ae-hb-step-ar" dir="rtl" lang="ar">' + renderTajweedText('\u0643\u0653\u0647\u0670\u064a\u0670\u0639\u0653\u0635\u0653') + '</span>' +
        '</button>'
      );
    }

    return (
      '<div class="ae-hb-widget" data-ae-hb-widget="part4">' +
        '<div class="ae-hb-w-head">' +
          '<div class="ae-hb-w-title">' + ICONS.closeFist + '<span>3x Right Hand</span></div>' +
          '<div class="ae-hb-w-actions">' +
            '<span class="ae-hb-w-status' + (done ? ' done' : '') + '">' + (done ? '3 / 3 Done' : (s + ' / 3')) + '</span>' +
            '<button type="button" class="ae-hb-mini-reset" data-ae-hb-act="p4-reset" title="Reset" aria-label="Reset">' + ICONS.reset + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="ae-hb-stepper-rows">' + rows.join('') + '</div>' +
        buildFingerKeyHtml(PART4_LETTERS, false) +
      '</div>'
    );
  }

  function renderPart5WidgetHtml() {
    ensureFreshDay();
    var s = Math.max(0, Math.min(5, Number(state.part5Step) || 0));
    var done = s >= 5;
    var rows = [];
    for (var idx = 0; idx < PART5_STEPS.length; idx++) {
      var st = PART5_STEPS[idx];
      var isDone = idx < s;
      var isActive = !done && idx === s;
      rows.push(
        '<button type="button" class="ae-hb-step-row' + (isActive ? ' active' : '') + (isDone ? ' done' : '') + '" data-ae-hb-act="p5-step" data-ae-hb-val="' + idx + '">' +
          '<span class="ae-hb-step-left">' +
            '<span class="ae-hb-step-circle">' + (isDone ? ICONS.check : st.num) + '</span>' +
            '<span class="ae-hb-step-cue">' +
              '<span class="ae-hb-step-en">' + esc(st.en) + ' (' + st.num + ')</span>' +
              '<span class="ae-hb-step-ur" dir="rtl" lang="ur">' + esc(st.ur) + '</span>' +
            '</span>' +
          '</span>' +
          '<span class="ae-hb-step-ar" dir="rtl" lang="ar">' + renderTajweedText(st.ar) + '</span>' +
        '</button>'
      );
    }

    return (
      '<div class="ae-hb-widget" data-ae-hb-widget="part5">' +
        '<div class="ae-hb-w-head">' +
          '<div class="ae-hb-w-title">' + ICONS.hand + '<span>5-Finger Opening</span></div>' +
          '<div class="ae-hb-w-actions">' +
            '<span class="ae-hb-w-status' + (done ? ' done' : '') + '">' + (done ? '5 / 5 Open' : (s + ' / 5 Open')) + '</span>' +
            '<button type="button" class="ae-hb-mini-reset" data-ae-hb-act="p5-reset" title="Reset" aria-label="Reset">' + ICONS.reset + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="ae-hb-stepper-rows">' + rows.join('') + '</div>' +
      '</div>'
    );
  }

  function renderPart8WidgetHtml() {
    ensureFreshDay();
    var s = Math.max(0, Math.min(3, Number(state.part8Step) || 0));
    var done = s >= 3;
    var phrase = '\u0634\u064e\u0627\u0647\u064e\u062a\u0650 \u0627\u0644\u0652\u0648\u064f\u062c\u064f\u0648\u0652\u0647\u064f';
    var tiles = [];
    for (var i = 0; i < 3; i++) {
      var isDone = i < s;
      var isActive = !done && i === s;
      tiles.push(
        '<button type="button" class="ae-hb-strike-tile' + (isActive ? ' active' : '') + (isDone ? ' done' : '') + '" data-ae-hb-act="p8-step" data-ae-hb-val="' + i + '">' +
          '<span class="ae-hb-strike-idx">' + (isDone ? (ICONS.check + ' Done') : ('#' + (i + 1))) + '</span>' +
          '<span class="ae-hb-strike-ar" dir="rtl" lang="ar">' + renderTajweedText(phrase) + '</span>' +
        '</button>'
      );
    }

    return (
      '<div class="ae-hb-widget" data-ae-hb-widget="part8">' +
        '<div class="ae-hb-w-head">' +
          '<div class="ae-hb-w-title">' + arSpan(phrase) + '<span>3x Left Hand Action</span></div>' +
          '<div class="ae-hb-w-actions">' +
            '<span class="ae-hb-w-status' + (done ? ' done' : '') + '">' + (done ? '3 / 3 Done' : (s + ' / 3')) + '</span>' +
            '<button type="button" class="ae-hb-mini-reset" data-ae-hb-act="p8-reset" title="Reset" aria-label="Reset">' + ICONS.reset + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="ae-hb-strike-grid">' + tiles.join('') + '</div>' +
        '<div class="ae-hb-live-cue">' +
          '<strong>Each time (1 to 3):</strong> Tap the ground with your <strong>left hand</strong> while intending the defeat of adversaries\' evil.' +
          '<span class="ae-hb-live-cue-ur" dir="rtl" lang="ur">\u06c1\u0631 \u0645\u0631\u062a\u0628\u06c1 \u067e\u0691\u06be\u062a\u06d2 \u0648\u0642\u062a \u062f\u0644 \u0645\u06cc\u06ba \u062f\u0634\u0645\u0646\u0648\u06ba \u06a9\u06d2 \u0634\u0631 \u06a9\u06d2 \u062f\u0641\u0639 \u06c1\u0648\u0646\u06d2 \u06a9\u0627 \u062a\u0635\u0648\u0631 \u0631\u06a9\u06be\u06cc\u06ba \u0627\u0648\u0631 \u0627\u0644\u0679\u0627 \u06c1\u0627\u062a\u06be \u0632\u0645\u06cc\u0646 \u067e\u0631 \u0645\u0627\u0631\u06cc\u06ba\u06d4</span>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPart10WidgetHtml() {
    ensureFreshDay();
    var s = Math.max(0, Math.min(7, Number(state.part10Step) || 0));
    var done = s >= 7;
    var haMim = '\u062d\u0670\u0645\u0653';
    var tiles = [];
    for (var i = 0; i < PART10_DIRS.length; i++) {
      var d = PART10_DIRS[i];
      var isDone = i < s;
      var isActive = !done && i === s;
      tiles.push(
        '<button type="button" class="ae-hb-dir-tile' + (d.isPalms ? ' is-palms' : '') + (isActive ? ' active' : '') + (isDone ? ' done' : '') + '" data-ae-hb-act="p10-step" data-ae-hb-val="' + i + '">' +
          '<span class="ae-hb-dir-ico-wrap">' + (isDone ? ICONS.check : d.icon) + '</span>' +
          '<span class="ae-hb-dir-ar" dir="rtl" lang="ar">' + haMim + '</span>' +
          '<span class="ae-hb-dir-en">' + d.num + '. ' + esc(d.en) + '</span>' +
          '<span class="ae-hb-dir-ur" dir="rtl" lang="ur">' + esc(d.ur) + '</span>' +
        '</button>'
      );
    }

    var curDir = !done ? PART10_DIRS[s] : null;
    return (
      '<div class="ae-hb-widget" data-ae-hb-widget="part10">' +
        '<div class="ae-hb-w-head">' +
          '<div class="ae-hb-w-title">' + arSpan(haMim) + '<span>7x Blow in 7 Directions</span></div>' +
          '<div class="ae-hb-w-actions">' +
            '<span class="ae-hb-w-status' + (done ? ' done' : '') + '">' + (done ? '7 / 7 Done' : ((s + 1) + '/7: ' + esc(curDir.en))) + '</span>' +
            '<button type="button" class="ae-hb-mini-reset" data-ae-hb-act="p10-reset" title="Reset" aria-label="Reset">' + ICONS.reset + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="ae-hb-dir-grid">' + tiles.join('') + '</div>' +
      '</div>'
    );
  }

  function renderPart11WidgetHtml() {
    ensureFreshDay();
    var s = Math.max(0, Math.min(2, Number(state.part11Step) || 0));
    var done = s >= 2;
    var rowsCfg = [
      {
        num: 1,
        icon: ICONS.closeFist,
        en: 'Close right fingers',
        ur: '\u0686\u06be\u0646\u06af\u0644\u06cc\u0627 \u0633\u06d2 \u0627\u0646\u06af\u0648\u0679\u06be\u06d2 \u062a\u06a9 \u0628\u0646\u062f \u06a9\u0631\u06cc\u06ba',
        ar: '\u0643\u0653\u0647\u0670\u064a\u0670\u0639\u0653\u0635\u0653',
        letters: PART4_LETTERS
      },
      {
        num: 2,
        icon: ICONS.hand,
        en: 'Open right fingers',
        ur: '\u0627\u0633\u06cc \u062a\u0631\u062a\u06cc\u0628 \u0633\u06d2 \u06a9\u06be\u0648\u0644\u06cc\u06ba',
        ar: '\u062d\u0670\u0645\u0653 \u0639\u0653\u0633\u0653\u0642\u0653',
        letters: PART11_OPEN_LETTERS
      }
    ];

    var rowsHtml = [];
    for (var idx = 0; idx < rowsCfg.length; idx++) {
      var st = rowsCfg[idx];
      var isDone = idx < s;
      var isActive = !done && idx === s;
      rowsHtml.push(
        '<button type="button" class="ae-hb-step-row' + (isActive ? ' active' : '') + (isDone ? ' done' : '') + '" data-ae-hb-act="p11-step" data-ae-hb-val="' + idx + '">' +
          '<span class="ae-hb-step-left">' +
            '<span class="ae-hb-step-circle">' + (isDone ? ICONS.check : st.num) + '</span>' +
            '<span class="ae-hb-step-ico">' + st.icon + '</span>' +
            '<span class="ae-hb-step-cue">' +
              '<span class="ae-hb-step-en">' + esc(st.en) + ' (1 to 5)</span>' +
              '<span class="ae-hb-step-ur" dir="rtl" lang="ur">' + esc(st.ur) + '</span>' +
            '</span>' +
          '</span>' +
          '<span class="ae-hb-step-ar" dir="rtl" lang="ar">' + renderTajweedText(st.ar) + '</span>' +
        '</button>' +
        buildFingerKeyHtml(st.letters, true)
      );
    }

    return (
      '<div class="ae-hb-widget" data-ae-hb-widget="part11">' +
        '<div class="ae-hb-w-head">' +
          '<div class="ae-hb-w-title">' + ICONS.hand + '<span>Right Hand (Pinky to Thumb)</span></div>' +
          '<div class="ae-hb-w-actions">' +
            '<span class="ae-hb-w-status' + (done ? ' done' : '') + '">' + (done ? '2 / 2 Done' : (s + ' / 2')) + '</span>' +
            '<button type="button" class="ae-hb-mini-reset" data-ae-hb-act="p11-reset" title="Reset" aria-label="Reset">' + ICONS.reset + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="ae-hb-stepper-rows">' + rowsHtml.join('') + '</div>' +
      '</div>'
    );
  }

  function renderCueListHtml(cues) {
    var items = [];
    for (var i = 0; i < cues.length; i++) {
      var c = cues[i];
      items.push(
        '<div class="ae-hb-cue-pill">' +
          '<span class="ae-hb-cue-num">' + c.num + '</span>' +
          '<span class="ae-hb-cue-ico-wrap">' + c.icon + '</span>' +
          '<div class="ae-hb-cue-body">' +
            '<div class="ae-hb-cue-top">' +
              '<span style="white-space:nowrap;">At <bdi class="ae-hb-cue-ar ae-hb-ar" dir="rtl" lang="ar">' + esc(c.ar) + '</bdi>:</span> ' +
              '<span>' + esc(c.en) + '</span>' +
            '</div>' +
            '<div class="ae-hb-cue-ur" dir="rtl" lang="ur">' + c.urHtml + '</div>' +
          '</div>' +
        '</div>'
      );
    }
    return '<div class="ae-hb-cue-list" role="note" aria-label="Recitation action instructions">' + items.join('') + '</div>';
  }

  function renderRepeatBarHtml(verseIndex) {
    ensureFreshDay();
    var cfg = REPEAT_GUIDES[verseIndex];
    if (!cfg) return '';
    var count = Math.max(0, Math.min(cfg.target, Number(state.reps[verseIndex]) || 0));
    var done = count >= cfg.target;
    var dots = [];
    for (var i = 0; i < cfg.target; i++) {
      dots.push('<span class="ae-hb-rep-dot' + (i < count ? ' filled' : '') + '"></span>');
    }

    return (
      '<div class="ae-hb-rep-bar' + (done ? ' is-done' : '') + '" data-ae-hb-widget="rep-' + verseIndex + '">' +
        '<div class="ae-hb-rep-info">' +
          '<div class="ae-hb-rep-en">' + cfg.target + 'x · ' + esc(cfg.en) + '</div>' +
          '<div class="ae-hb-rep-ur" dir="rtl" lang="ur">' + esc(cfg.ur) + '</div>' +
        '</div>' +
        '<div class="ae-hb-rep-controls">' +
          '<div class="ae-hb-rep-dots" aria-hidden="true">' + dots.join('') + '</div>' +
          '<button type="button" class="ae-hb-rep-btn' + (done ? ' done' : '') + '" data-ae-hb-act="rep-tap" data-ae-hb-idx="' + verseIndex + '" data-ae-hb-target="' + cfg.target + '">' +
            (done ? ICONS.check : '') +
            '<span>' + (done ? (count + ' / ' + cfg.target + ' Done') : ('Tap ' + count + ' / ' + cfg.target)) + '</span>' +
          '</button>' +
          '<button type="button" class="ae-hb-mini-reset" data-ae-hb-act="rep-reset" data-ae-hb-idx="' + verseIndex + '" title="Reset counter" aria-label="Reset counter">' +
            ICONS.reset +
          '</button>' +
        '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     Main Part Body Renderer (Returns Arabic Well + Interactive Action Guide)
     ------------------------------------------------------------------------ */
  function renderPartBody(verseObj, idx, lang) {
    ensureFreshDay();
    var partIdx = (typeof idx === 'number' && !isNaN(idx))
      ? idx
      : (verseObj && verseObj.index !== undefined && verseObj.index !== null ? Number(verseObj.index) : -1);
    var arabicRaw = (verseObj && verseObj.arabic) ? String(verseObj.arabic) : '';

    if (partIdx === 3) {
      return renderPart4WidgetHtml();
    }

    if (partIdx === 4) {
      return (
        renderPart5WidgetHtml() +
        '<div class="ae-rec-ar-well ae-ar ae-hb-rest-arabic" dir="rtl" lang="ar">' +
          renderTajweedText(PART5_REST_ARABIC) +
        '</div>'
      );
    }

    if (partIdx === 7) {
      return (
        renderPart8WidgetHtml() +
        '<div class="ae-rec-ar-well ae-ar ae-hb-rest-arabic" dir="rtl" lang="ar">' +
          renderTajweedText(PART8_REST_ARABIC) +
        '</div>'
      );
    }

    if (partIdx === 9) {
      return (
        renderPart10WidgetHtml() +
        '<div class="ae-rec-ar-well ae-ar ae-hb-rest-arabic" dir="rtl" lang="ar">' +
          renderTajweedText(PART10_REST_ARABIC) +
        '</div>'
      );
    }

    var out = [];
    if (arabicRaw) {
      out.push(
        '<div class="ae-rec-ar-well ae-ar" dir="rtl" lang="ar">' +
          renderArabicWithTriggers(arabicRaw, partIdx) +
        '</div>'
      );
    }

    if (partIdx === 1) {
      var wShadidan = '\u0634\u064e\u062f\u0650\u064a\u0652\u062f\u064b\u0627';
      var wWansurna = '\u0648\u064e\u0627\u0646\u0652\u0635\u064f\u0631\u0652\u0646\u064e\u0627';
      out.push(renderCueListHtml([
        {
          num: 1,
          icon: ICONS.pointUp,
          ar: wShadidan,
          en: 'Point your right index finger toward the sky.',
          urHtml: arSpan(wShadidan) + ' \u067e\u0691\u06be\u062a\u06d2 \u0648\u0642\u062a \u062f\u0627\u06c1\u0646\u06cc \u0627\u0646\u06af\u0634\u062a\u0650 \u0634\u06c1\u0627\u062f\u062a \u0633\u06d2 \u0622\u0633\u0645\u0627\u0646 \u06a9\u06cc \u0637\u0631\u0641 \u0627\u0634\u0627\u0631\u06c1 \u06a9\u0631\u06cc\u06ba\u06d4'
        },
        {
          num: 2,
          icon: ICONS.heart,
          ar: wWansurna,
          en: 'Hold your lawful need or intention in your heart.',
          urHtml: arSpan(wWansurna) + ' \u067e\u0691\u06be\u062a\u06d2 \u0648\u0642\u062a \u0627\u067e\u0646\u06d2 \u062c\u0627\u0626\u0632 \u0645\u0642\u0635\u062f \u06a9\u0627 \u062f\u0644 \u0645\u06cc\u06ba \u062e\u06cc\u0627\u0644 \u0631\u06a9\u06be\u06cc\u06ba\u06d4'
        }
      ]));
    } else if (partIdx === 5) {
      var wUmurana = '\u0623\u064f\u0645\u064f\u0648\u0652\u0631\u064e\u0646\u064e\u0627';
      var wWujuhi = '\u0648\u064f\u062c\u064f\u0648\u0652\u0647\u0650';
      out.push(renderCueListHtml([
        {
          num: 1,
          icon: ICONS.heart,
          ar: wUmurana,
          en: 'Hold your lawful need or intention in your heart.',
          urHtml: arSpan(wUmurana) + ' \u067e\u0691\u06be\u062a\u06d2 \u0648\u0642\u062a \u0627\u067e\u0646\u06d2 \u062c\u0627\u0626\u0632 \u0645\u0642\u0635\u062f \u06a9\u0627 \u062f\u0644 \u0645\u06cc\u06ba \u062e\u06cc\u0627\u0644 \u0631\u06a9\u06be\u06cc\u06ba\u06d4'
        },
        {
          num: 2,
          icon: ICONS.fistDown,
          ar: wWujuhi,
          en: 'Clench your right fist (visualising adversaries), point downward, then open.',
          urHtml: arSpan(wWujuhi) + ' \u067e\u0691\u06be\u062a\u06d2 \u0648\u0642\u062a \u062f\u0634\u0645\u0646\u0648\u06ba \u06a9\u0627 \u062a\u0635\u0648\u0631 \u06a9\u0631 \u06a9\u06d2 \u062f\u0627\u06c1\u0646\u06d2 \u06c1\u0627\u062a\u06be \u06a9\u06cc \u0645\u0679\u06be\u06cc \u0628\u0627\u0646\u062f\u06be\u06cc\u06ba\u060c \u0646\u06cc\u0686\u06d2 \u06a9\u0648 \u0627\u0634\u0627\u0631\u06c1 \u06a9\u0631 \u06a9\u06d2 \u06a9\u06be\u0648\u0644 \u062f\u06cc\u06ba\u06d4'
        }
      ]));
    } else if (partIdx === 10) {
      out.push(renderPart11WidgetHtml());
    } else if (REPEAT_GUIDES[partIdx]) {
      out.push(renderRepeatBarHtml(partIdx));
    }

    return out.join('');
  }

  /* ------------------------------------------------------------------------
     DOM Patching & Delegated Event Binding
     ------------------------------------------------------------------------ */
  function buildWidgetHtmlByKey(widgetKey) {
    if (widgetKey === 'part4') return renderPart4WidgetHtml();
    if (widgetKey === 'part5') return renderPart5WidgetHtml();
    if (widgetKey === 'part8') return renderPart8WidgetHtml();
    if (widgetKey === 'part10') return renderPart10WidgetHtml();
    if (widgetKey === 'part11') return renderPart11WidgetHtml();
    if (widgetKey && widgetKey.indexOf('rep-') === 0) {
      return renderRepeatBarHtml(parseInt(widgetKey.slice(4), 10));
    }
    return '';
  }

  function refreshWidget(containerEl, widgetKey) {
    var html = buildWidgetHtmlByKey(widgetKey);
    if (!html) return;
    var sel = '[data-ae-hb-widget="' + widgetKey + '"]';
    var target = (containerEl && containerEl.querySelector) ? containerEl.querySelector(sel) : null;
    if (!target) target = document.querySelector(sel);
    if (!target || !target.parentNode) return;

    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    var nextEl = tmp.querySelector(sel);
    if (nextEl) {
      target.parentNode.replaceChild(nextEl, target);
    }
  }

  function syncTopStripBadge(containerEl) {
    var stats = getProgressStats();
    var allDone = stats.done >= stats.total;
    var scope = (containerEl && containerEl.querySelectorAll) ? containerEl : document;
    var badges = scope.querySelectorAll('[data-ae-hb-top-badge]');
    if (!badges.length && scope !== document) {
      badges = document.querySelectorAll('[data-ae-hb-top-badge]');
    }
    for (var i = 0; i < badges.length; i++) {
      badges[i].textContent = stats.done + ' / ' + stats.total;
      badges[i].classList.toggle('done', allDone);
    }
  }

  function dispatchChangeEvent(containerEl) {
    var stats = getProgressStats();
    try {
      var evt;
      var detail = { stats: stats, state: getState() };
      if (typeof CustomEvent === 'function') {
        evt = new CustomEvent('ae:hb-change', { bubbles: true, detail: detail });
      } else {
        evt = document.createEvent('CustomEvent');
        evt.initCustomEvent('ae:hb-change', true, false, detail);
      }
      if (containerEl && document.contains(containerEl)) {
        containerEl.dispatchEvent(evt);
      } else {
        document.dispatchEvent(evt);
      }
    } catch (_) {}
    return stats;
  }

  function resetAll(containerEl) {
    state = createFreshState();
    saveState();
    for (var i = 0; i < ALL_WIDGET_KEYS.length; i++) {
      refreshWidget(containerEl, ALL_WIDGET_KEYS[i]);
    }
    syncTopStripBadge(containerEl);
    playFeedback('reset');
    return dispatchChangeEvent(containerEl);
  }

  function getState() {
    ensureFreshDay();
    var repsCopy = {};
    for (var k in state.reps) {
      if (Object.prototype.hasOwnProperty.call(state.reps, k)) {
        repsCopy[k] = state.reps[k];
      }
    }
    return {
      dayKey: state.dayKey,
      part4Step: state.part4Step,
      part5Step: state.part5Step,
      part8Step: state.part8Step,
      part10Step: state.part10Step,
      part11Step: state.part11Step,
      reps: repsCopy,
      updatedAt: state.updatedAt
    };
  }

  function bind(containerEl, opts) {
    if (!containerEl) return function () {};
    ensureFreshDay();
    var o = (opts && typeof opts === 'object') ? opts : {};
    var onChange = typeof opts === 'function' ? opts : (typeof o.onChange === 'function' ? o.onChange : null);

    function onClick(e) {
      var target = e.target;
      var btn = target && target.closest ? target.closest('[data-ae-hb-act]') : null;
      if (!btn || !containerEl.contains(btn)) return;

      ensureFreshDay();
      var act = btn.getAttribute('data-ae-hb-act');
      var val = parseInt(btn.getAttribute('data-ae-hb-val') || '0', 10) || 0;
      var changedKey = null;
      var fbKind = 'tap';

      if (act === 'reset-all') {
        var resetStats = resetAll(containerEl);
        if (onChange) onChange(resetStats, getState());
        return;
      }

      if (act === 'p4-step') {
        var t4 = val + 1;
        state.part4Step = (state.part4Step === t4) ? val : t4;
        changedKey = 'part4';
        fbKind = state.part4Step >= 3 ? 'complete' : 'tap';
      } else if (act === 'p4-reset') {
        state.part4Step = 0;
        changedKey = 'part4';
        fbKind = 'reset';
      } else if (act === 'p5-step') {
        var t5 = val + 1;
        state.part5Step = (state.part5Step === t5) ? val : t5;
        changedKey = 'part5';
        fbKind = state.part5Step >= 5 ? 'complete' : 'tap';
      } else if (act === 'p5-reset') {
        state.part5Step = 0;
        changedKey = 'part5';
        fbKind = 'reset';
      } else if (act === 'p8-step') {
        var t8 = val + 1;
        state.part8Step = (state.part8Step === t8) ? val : t8;
        changedKey = 'part8';
        fbKind = state.part8Step >= 3 ? 'complete' : 'tap';
      } else if (act === 'p8-reset') {
        state.part8Step = 0;
        changedKey = 'part8';
        fbKind = 'reset';
      } else if (act === 'p10-step') {
        var t10 = val + 1;
        state.part10Step = (state.part10Step === t10) ? val : t10;
        changedKey = 'part10';
        fbKind = state.part10Step >= 7 ? 'complete' : 'tap';
      } else if (act === 'p10-reset') {
        state.part10Step = 0;
        changedKey = 'part10';
        fbKind = 'reset';
      } else if (act === 'p11-step') {
        var t11 = val + 1;
        state.part11Step = (state.part11Step === t11) ? val : t11;
        changedKey = 'part11';
        fbKind = state.part11Step >= 2 ? 'complete' : 'tap';
      } else if (act === 'p11-reset') {
        state.part11Step = 0;
        changedKey = 'part11';
        fbKind = 'reset';
      } else if (act === 'rep-tap') {
        var repIdx = parseInt(btn.getAttribute('data-ae-hb-idx') || '-1', 10);
        var repTarget = parseInt(btn.getAttribute('data-ae-hb-target') || '1', 10) || 1;
        if (repIdx >= 0) {
          var cur = Number(state.reps[repIdx]) || 0;
          if (cur < repTarget) {
            state.reps[repIdx] = cur + 1;
            changedKey = 'rep-' + repIdx;
            fbKind = state.reps[repIdx] >= repTarget ? 'complete' : 'tap';
          }
        }
      } else if (act === 'rep-reset') {
        var rIdx = parseInt(btn.getAttribute('data-ae-hb-idx') || '-1', 10);
        if (rIdx >= 0) {
          state.reps[rIdx] = 0;
          changedKey = 'rep-' + rIdx;
          fbKind = 'reset';
        }
      }

      if (changedKey) {
        saveState();
        refreshWidget(containerEl, changedKey);
        syncTopStripBadge(containerEl);
        playFeedback(fbKind);
        var stats = dispatchChangeEvent(containerEl);
        if (onChange) onChange(stats, getState());
      }
    }

    if (containerEl.__aeHbClickHandler) {
      containerEl.removeEventListener('click', containerEl.__aeHbClickHandler);
    }
    containerEl.addEventListener('click', onClick);
    containerEl.__aeHbClickHandler = onClick;
    syncTopStripBadge(containerEl);

    return function cleanup() {
      if (containerEl.__aeHbClickHandler === onClick) {
        containerEl.removeEventListener('click', onClick);
        containerEl.__aeHbClickHandler = null;
      }
    };
  }

  global.AEHizbulBahrGuide = {
    renderTopStrip: renderTopStrip,
    renderPartBody: renderPartBody,
    bind: bind,
    resetAll: resetAll,
    getState: getState,
    getProgressStats: getProgressStats,
    hasRepeatBar: hasRepeatBar,
    hasBuiltInCounter: hasBuiltInCounter,
    hasInteractiveWidget: hasInteractiveWidget
  };
})(window);
