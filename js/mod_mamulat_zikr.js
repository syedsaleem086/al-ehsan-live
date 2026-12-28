/* ==========================================================================
   Al-Ehsan Islamic Sanctuary - Products 2 & 3 Module (Flagship Edition)
   Product 2: Naqshbandi Ma'mulat (Plate 07)
   Product 3: Zikr & Wazaif (Plate 08)
   100% Offline | AlQuran Neo v5x1 | Jameel Noori Nastaleeq (400) | 3 Themes
   ========================================================================== */
(function (global) {
  'use strict';

  var AE = null;
  var activeCleanups = [];
  var pinSessionUnlocked = false;
  var sheetPinPromptOpen = false;
  var sheetPinErr = '';
  var currentTasbeehPainter = null;

  /* Audio & Acoustic Engine State */
  var audioCtx = null;
  var taleemNormCache = null;
  var seqState = {
    active: false,
    items: [],
    index: -1,
    timerId: null,
    onUpdate: null
  };

  /* Global Wuquf-e-Qalbi Session Reminder Ticker */
  var wuqufGlobalTickerId = null;

  /* ------------------------------------------------------------------------
     Bilingual & Utility Helpers
     ------------------------------------------------------------------------ */
  function isUr() {
    if (AE && typeof AE.isUr === 'function') return !!AE.isUr();
    return !!(AE && AE.state && AE.state.lang === 'ur');
  }

  function L(en, ur) {
    if (AE && typeof AE.t === 'function') return AE.t(en, ur);
    return isUr() ? (ur || en) : en;
  }

  function esc(s) {
    if (AE && typeof AE.esc === 'function') return AE.esc(s == null ? '' : String(s));
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cleanText(s) {
    return String(s == null ? '' : s).replace(/\u2014/g, ' - ');
  }

  function escClean(s) {
    return esc(cleanText(s));
  }

  function formatHonorificBdi(s) {
    return escClean(s).replace(/\(([^()]*[\u0600-\u06FF][^()]*)\)/g, '<bdi dir="ltr" style="white-space:nowrap;">(<span dir="rtl">$1</span>)</bdi>');
  }

  function todayKey() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    return d.getFullYear() + '-' + (m.length < 2 ? '0' + m : m) + '-' + (day.length < 2 ? '0' + day : day);
  }

  function dateKeyOffset(daysBack) {
    var d = new Date();
    d.setDate(d.getDate() - daysBack);
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    return d.getFullYear() + '-' + (m.length < 2 ? '0' + m : m) + '-' + (day.length < 2 ? '0' + day : day);
  }

  function formatMMSS(totalSec) {
    var s = Math.max(0, Math.floor(totalSec));
    if (s >= 3600) {
      var hh = Math.floor(s / 3600);
      var rm = Math.floor((s % 3600) / 60);
      var rs = s % 60;
      return hh + ':' + (rm < 10 ? '0' + rm : String(rm)) + ':' + (rs < 10 ? '0' + rs : String(rs));
    }
    var mm = Math.floor(s / 60);
    var ss = s % 60;
    return (mm < 10 ? '0' + mm : String(mm)) + ':' + (ss < 10 ? '0' + ss : String(ss));
  }

  function formatDurationCountdown(ms) {
    var totalSec = Math.max(0, Math.ceil(ms / 1000));
    var hrs = Math.floor(totalSec / 3600);
    var mins = Math.floor((totalSec % 3600) / 60);
    var secs = totalSec % 60;
    if (isUr()) {
      if (hrs > 0) return hrs + ' گھنٹہ ' + mins + ' منٹ ' + secs + ' سیکنڈ';
      return mins + ' منٹ ' + secs + ' سیکنڈ';
    }
    if (hrs > 0) return hrs + 'h ' + mins + 'm ' + secs + 's';
    return mins + 'm ' + secs + 's';
  }

  function keepScreenOn(flag) {
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.setKeepScreenOn === 'function') {
        global.AndroidBridge.setKeepScreenOn(!!flag);
      }
    } catch (_) {}
  }

  function setVolumeTasbeehBridge(active) {
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.setVolumeTasbeehActive === 'function') {
        global.AndroidBridge.setVolumeTasbeehActive(Boolean(active));
      }
    } catch (_) {}
  }

  function haptic(type, force) {
    try {
      if (!force && AE && AE.state && AE.state.zikr && AE.state.zikr.haptics === false) return;
      if (AE && typeof AE.haptic === 'function') AE.haptic(type || 'light');
    } catch (_) {}
  }

  function toast(en, ur) {
    try {
      if (AE && typeof AE.toast === 'function') AE.toast(L(en, ur));
    } catch (_) {}
  }

  function copyStr(text, msgEn, msgUr) {
    try {
      if (AE && typeof AE.copyText === 'function') {
        AE.copyText(cleanText(text));
        if (msgEn) toast(msgEn, msgUr || msgEn);
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cleanText(text));
        toast(msgEn || 'Copied', msgUr || 'کاپی ہو گیا');
      }
    } catch (_) {}
  }

  function saveState() {
    try {
      if (AE && typeof AE.save === 'function') AE.save();
    } catch (_) {}
  }

  function setBar(en, ur, productKey, opts) {
    if (!AE || typeof AE.setTopbar !== 'function') return;
    var o = opts || {};
    AE.setTopbar({
      title: L(en, ur),
      productKey: productKey || null,
      showSearch: typeof o.showSearch === 'boolean' ? o.showSearch : true
    });
  }

  function stopSequence(silent) {
    if (seqState.timerId) {
      clearTimeout(seqState.timerId);
      seqState.timerId = null;
    }
    var wasActive = seqState.active;
    seqState.active = false;
    seqState.items = [];
    seqState.index = -1;
    var cb = seqState.onUpdate;
    seqState.onUpdate = null;
    if (!silent && wasActive) stopAudioSafe();
    if (typeof cb === 'function') {
      try { cb(); } catch (_) {}
    }
  }

  function runCleanups() {
    stopSequence(false);
    while (activeCleanups.length) {
      var fn = activeCleanups.pop();
      try { fn(); } catch (_) {}
    }
    keepScreenOn(false);
  }

  /* ------------------------------------------------------------------------
     Web Audio API Acoustic Synthesizer (Tibetan Bowl Chime & Wooden Bead Tap)
     ------------------------------------------------------------------------ */
  function getAudioContext() {
    try {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function playWarmChime(kind) {
    var ctx = getAudioContext();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      if (kind === 'bead') {
        /* Soft filtered wooden-bead click transient */
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        var filt = ctx.createBiquadFilter();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(145, now + 0.032);
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(920, now);
        filt.Q.setValueAtTime(2.2, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
        osc.connect(filt);
        filt.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.045);
        return;
      }

      if (kind === 'milestone') {
        /* Gentle double wooden chime on 33/66/99/100 */
        [392, 523.25].forEach(function (freq, idx) {
          var t = now + idx * 0.11;
          var o = ctx.createOscillator();
          var g = ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.08, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
          o.connect(g);
          g.connect(ctx.destination);
          o.start(t);
          o.stop(t + 0.6);
        });
        return;
      }

      /* Warm harmonic Tibetan-bowl chord for Muraqaba & Wuquf-e-Qalbi */
      var freqs = kind === 'complete' ? [220, 329.63, 440, 659.25] : [220, 329.63, 440];
      var dur = kind === 'complete' ? 2.8 : 2.1;
      freqs.forEach(function (f, i) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now);
        var amp = i === 0 ? 0.095 : (i === 1 ? 0.055 : (i === 2 ? 0.035 : 0.02));
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(amp, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + dur + 0.05);
      });
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Offline Audio Map & Playback Resolution (163 Qari MP3s + Local Clips)
     ------------------------------------------------------------------------ */
  function normalizeArabicForAudio(s) {
    return String(s || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u06DD\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064A]/g, '');
  }

  function ensureTaleemAudioMapLoaded() {
    if (global.TALEEM_AUDIO_MAP) return;
    if (AE && typeof AE.loadScript === 'function') {
      AE.loadScript('data/taleem_audio_map.js').then(function () {
        taleemNormCache = null;
      }).catch(function () {});
    }
  }

  function getTaleemNormMap() {
    if (!global.TALEEM_AUDIO_MAP) return null;
    if (taleemNormCache) return taleemNormCache;
    var out = {};
    var raw = global.TALEEM_AUDIO_MAP;
    var keys = Object.keys(raw);
    for (var i = 0; i < keys.length; i++) {
      var norm = normalizeArabicForAudio(keys[i]);
      if (norm && !out[norm]) {
        out[norm] = 'audio/taleem/' + raw[keys[i]] + '.mp3';
      }
    }
    taleemNormCache = out;
    return out;
  }

  var CURATED_AUDIO_PREFIXES = [
    { match: 'اعوذباللهمنالشيطانالرجيم', url: 'audio/taawwuz.mp3' },
    { match: 'بسماللهالرحمنالرحيم', url: 'audio/tasmiyah.mp3' },
    { match: 'سبحاناللهوبحمده', url: 'audio/subhanallah.mp3' },
    { match: 'سبحانالله', url: 'audio/subhanallah.mp3' },
    { match: 'الحمدلله', url: 'audio/alhamdulillah.mp3' },
    { match: 'اللهأكبر', url: 'audio/allahu_akbar.mp3' },
    { match: 'اللهاكبر', url: 'audio/allahu_akbar.mp3' },
    { match: 'اللهمصلعلىمحمدوعلىالمحمدكماصليت', url: 'audio/durood_ibrahimi.mp3' },
    { match: 'اللهمصلعلىسيدنامحمد', url: 'audio/durood_short.mp3' },
    { match: 'اللهمصلعلىمحمد', url: 'audio/durood_short.mp3' },
    { match: 'لاالهالااللهوحدهلاشريكله', url: 'audio/taleem/3a082a91.mp3' },
    { match: 'لاالهالااللهمحمدرسولالله', url: 'audio/taleem/6e357142.mp3' },
    { match: 'لاالهالاالله', url: 'audio/taleem/c96699c8.mp3' },
    { match: 'استغفرالله', url: 'audio/taleem/a7554d82.mp3' },
    { match: 'اللهمانتالسلامومنكالسلام', url: 'audio/taleem/c0d01cf5.mp3' },
    { match: 'لاحولولاقوهالابالله', url: 'audio/taleem/f6e4625d.mp3' },
    { match: 'ربنااتنافيالدنياحسنه', url: 'audio/taleem/bb809e52.mp3' },
    { match: 'قلقلهواللهاحد', url: 'audio/taleem/b5385122.mp3' },
    { match: 'قلهواللهاحد', url: 'audio/taleem/b5385122.mp3' },
    { match: 'قلاعوذبربالفلق', url: 'audio/taleem/993dbee9.mp3' },
    { match: 'قلاعوذبربالناس', url: 'audio/taleem/da4ee1ab.mp3' }
  ];

  function resolveLocalAudio(arabic, explicitUrl, fallbackUrl) {
    if (arabic) {
      var rawMap = global.TALEEM_AUDIO_MAP;
      if (rawMap && rawMap[arabic]) {
        return 'audio/taleem/' + rawMap[arabic] + '.mp3';
      }
      var norm = normalizeArabicForAudio(arabic);
      var normMap = getTaleemNormMap();
      if (norm && normMap && normMap[norm]) {
        return normMap[norm];
      }
      if (norm) {
        /* Exact match on short phrases or curated dhikr openings */
        for (var i = 0; i < CURATED_AUDIO_PREFIXES.length; i++) {
          var cp = CURATED_AUDIO_PREFIXES[i];
          if (norm === cp.match) return cp.url;
        }
      }
    }
    if (explicitUrl) return explicitUrl;
    if (fallbackUrl) return fallbackUrl;
    if (arabic) {
      var norm2 = normalizeArabicForAudio(arabic);
      if (norm2 && norm2.length <= 80) {
        for (var j = 0; j < CURATED_AUDIO_PREFIXES.length; j++) {
          var cp2 = CURATED_AUDIO_PREFIXES[j];
          if (norm2.indexOf(cp2.match) === 0) return cp2.url;
        }
      }
    }
    return '';
  }

  function resolveAsmaAudio(entry) {
    if (!entry) return '';
    var num = entry[0];
    var ar = entry[1] || '';
    var direct = resolveLocalAudio(ar, '', '');
    if (direct) return direct;
    /* Specific authentic Qari clips containing exact Divine Names in TALEEM_AUDIO_MAP */
    if (num === 1 || num === 2) return 'audio/taleem/2fdccdf5.mp3';
    if (num === 5) return 'audio/taleem/4f005caa.mp3';
    if (num === 62) return 'audio/taleem/5e279de5.mp3';
    if (num === 68) return 'audio/taleem/9f86432d.mp3';
    return '';
  }

  function isAudioPlayingUrl(url) {
    return !!(url && AE && AE.audioState && AE.audioState.playing && AE.audioState.url === url);
  }

  function stopAudioSafe() {
    try {
      if (AE && typeof AE.stopAudio === 'function') AE.stopAudio();
    } catch (_) {}
  }

  function toggleAudio(url, label) {
    if (!url) return;
    if (seqState.active) stopSequence(true);
    if (isAudioPlayingUrl(url)) {
      stopAudioSafe();
      return;
    }
    try {
      if (AE && typeof AE.playAudio === 'function') {
        AE.playAudio(url, label || L('Dhikr Audio', 'ذکر کی تلاوت'));
      }
    } catch (_) {}
  }

  function startAudioSequence(items, onUpdate) {
    if (!items || !items.length) {
      toast('No playable audio entries in this view.', 'اس فہرست میں آڈیو دستیاب نہیں ہے۔');
      return;
    }
    stopSequence(true);
    seqState.active = true;
    seqState.items = items;
    seqState.index = 0;
    seqState.onUpdate = onUpdate;
    playSequenceCurrent();
  }

  function playSequenceCurrent() {
    if (!seqState.active || seqState.index < 0 || seqState.index >= seqState.items.length) {
      stopSequence(false);
      return;
    }
    var cur = seqState.items[seqState.index];
    if (typeof seqState.onUpdate === 'function') {
      try { seqState.onUpdate(); } catch (_) {}
    }
    try {
      var card = document.querySelector('[data-topic-item="' + cur.key + '"]');
      if (card && typeof card.scrollIntoView === 'function') {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch (_) {}
    try {
      if (AE && typeof AE.playAudio === 'function') {
        AE.playAudio(cur.url, cur.label);
      }
    } catch (_) {
      stopSequence(false);
    }
  }

  function bindGlobalAudioSequenceListener() {
    if (global.__aeMzSeqBound) return;
    global.__aeMzSeqBound = true;
    document.addEventListener('ae:audio-change', function (ev) {
      var detail = (ev && ev.detail) || (AE && AE.audioState) || {};
      if (seqState.active && !detail.playing) {
        var cur = seqState.items[seqState.index];
        if (cur && detail.url === cur.url) {
          if (seqState.index + 1 < seqState.items.length) {
            seqState.index += 1;
            seqState.timerId = setTimeout(function () {
              if (seqState.active) playSequenceCurrent();
            }, 450);
          } else {
            stopSequence(true);
            toast('Recitation sequence finished.', 'تسلسلِ تلاوت مکمل ہو گیا۔');
          }
        }
      }
    });
  }

  function openQuranSurah(surahNum, mushafMode, ayahNum) {
    if (!AE) return;
    var ay = ayahNum || 1;
    if (AE.state) {
      AE.state.quran = AE.state.quran || {};
      AE.state.quran.lastSurah = surahNum;
      AE.state.quran.lastAyah = ay;
      AE.state.quran.mode = mushafMode ? 'mushaf15' : 'normal';
      saveState();
    }
    if (mushafMode && typeof AE.navigate === 'function') {
      AE.navigate('quran-mushaf', { surah: surahNum, ayah: ay });
    } else if (typeof AE.navigate === 'function') {
      AE.navigate('quran-reader', { surah: surahNum, ayah: ay, mode: 'normal' });
    }
  }

  /* Crisp Minimal Inline SVG Icons (100% Offline) */
  var SVG = {
    muraqaba: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/></svg>',
    tasbiyat: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="11" r="7"/><circle cx="12" cy="4" r="1.2" fill="currentColor"/><circle cx="18" cy="8" r="1.2" fill="currentColor"/><circle cx="6" cy="8" r="1.2" fill="currentColor"/><path d="M12 18v4M9.5 21h5"/></svg>',
    tilawat: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v18H4.5A2.5 2.5 0 0 0 2 23V5.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v18h6.5a2.5 2.5 0 0 1 2.5 2V5.5z"/></svg>',
    wuquf: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-4.35-9.33-8.5C.9 9.25 2.75 5 6.5 5c2.1 0 3.7 1.15 5.5 3.1C13.8 6.15 15.4 5 17.5 5c3.75 0 5.6 4.25 3.83 7.5C19 16.65 12 21 12 21z"/></svg>',
    rabt: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="4.5"/><circle cx="15" cy="12" r="4.5"/></svg>',
    report: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    adaab: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.2 1 5.9L12 16.5l-5.2 2.8 1-5.9-4.3-4.2 5.9-.9L12 3z"/></svg>',
    morning: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"/></svg>',
    evening: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    wazaif: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l7 4v6c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-4z"/></svg>',
    misc: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    audio: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    mute: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    bell: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    print: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    eye: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    quiz: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    doc: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    external: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>'
  };

  function icon(name) {
    if (AE && AE.icons && AE.icons[name]) return AE.icons[name];
    return SVG[name] || '';
  }

  /* ------------------------------------------------------------------------
     State Initialization (100% Aligned with al_ehsan_app.js Default State)
     ------------------------------------------------------------------------ */
  function ensureState() {
    if (!AE) return { mamulat: {}, zikr: {} };
    AE.state = AE.state || {};
    var today = todayKey();

    var m = AE.state.mamulat = AE.state.mamulat || {};
    if (!m.todayDone || typeof m.todayDone !== 'object') {
      m.todayDone = { muraqaba: false, tasbiyat: false, tilawat: false, wuquf: false, rabt: false, report: false };
    }
    if (!m.history || typeof m.history !== 'object') m.history = {};
    if (m.todayDate && m.todayDate !== today) {
      m.history[m.todayDate] = Object.assign({}, m.todayDone);
      m.todayDone = { muraqaba: false, tasbiyat: false, tilawat: false, wuquf: false, rabt: false, report: false };
      m.awradChecks = { istighfar: false, durood: false, kalima: false, ikhlas: false };
      m.tilawatSurahs = {};
    }
    m.todayDate = today;
    if (typeof m.restPause !== 'boolean') m.restPause = false;
    var MURAQABA_VALID_MINS = [20, 40, 60, 90, 120];
    if (!m.muraqabaMin || MURAQABA_VALID_MINS.indexOf(Number(m.muraqabaMin)) === -1) m.muraqabaMin = 20;
    if (!m.muraqabaLatifa) m.muraqabaLatifa = 'qalb';
    m.muraqabaChime = false;
    if (typeof m.muraqabaSessions !== 'number') m.muraqabaSessions = 0;
    if (typeof m.wuqufIntervalMin !== 'number') m.wuqufIntervalMin = 60;
    if (typeof m.wuqufCheckins !== 'number') m.wuqufCheckins = 0;
    if (typeof m.wuqufNextDue !== 'number') {
      m.wuqufNextDue = m.wuqufIntervalMin > 0 ? (Date.now() + m.wuqufIntervalMin * 60000) : 0;
    }
    if (typeof m.privatePin !== 'string') m.privatePin = '';
    if (!m.awradChecks || typeof m.awradChecks !== 'object') {
      m.awradChecks = { istighfar: false, durood: false, kalima: false, ikhlas: false };
    }
    if (!m.tilawatSurahs || typeof m.tilawatSurahs !== 'object') m.tilawatSurahs = {};
    if (typeof m.dailyJuz !== 'number' || m.dailyJuz < 1 || m.dailyJuz > 30) m.dailyJuz = 1;
    if (!m.khatmChecks || typeof m.khatmChecks !== 'object') m.khatmChecks = {};
    if (!m.khatmCounts || typeof m.khatmCounts !== 'object') m.khatmCounts = {};
    if (!Array.isArray(m.reflections)) m.reflections = [];

    var z = AE.state.zikr = AE.state.zikr || {};
    if (!z.presetId) z.presetId = 'fatimah';
    if (typeof z.stepIdx !== 'number') z.stepIdx = 0;
    if (typeof z.count !== 'number') z.count = 0;
    if (typeof z.totalToday !== 'number') z.totalToday = 0;
    if (typeof z.totalLifetime !== 'number') z.totalLifetime = z.totalToday || 0;
    if (typeof z.customTarget !== 'number' || z.customTarget < 1) z.customTarget = 100;
    if (!z.customTitle) z.customTitle = 'Custom Dhikr';
    if (!z.customArabic) z.customArabic = 'سُبْحَانَ اللّٰهِ وَبِحَمْدِهٖ';
    if (typeof z.haptics !== 'boolean') z.haptics = true;
    if (typeof z.soundClick !== 'boolean') z.soundClick = false;
    if (typeof z.volKey !== 'boolean') z.volKey = true;
    if (typeof z.autoAdvance !== 'boolean') z.autoAdvance = true;
    if (!z.azkarDone || typeof z.azkarDone !== 'object' || (z.azkarDate && z.azkarDate !== today)) {
      z.azkarDone = {};
      z.azkarDate = today;
      z.totalToday = 0;
    }
    if (!z.azkarDate) z.azkarDate = today;
    if (!z.asmaCounts || typeof z.asmaCounts !== 'object') z.asmaCounts = {};
    if (!Array.isArray(z.customWazifas)) z.customWazifas = [];
    if (z.customWazifas.length === 0 && !z._seededCustom) {
      z._seededCustom = true;
      z.customWazifas.push({
        id: 'cw_default_1',
        title: 'Daily Durood Sharif',
        arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَّعَلٰۤى اٰلِهٖ وَبَارِكْ وَسَلِّمْ',
        target: 100,
        count: 0,
        note: 'Recite after Fajr or Maghrib with quiet presence'
      });
    }

    return AE.state;
  }

  function syncTodayHistory() {
    var m = ensureState().mamulat;
    m.history[todayKey()] = Object.assign({}, m.todayDone);
    saveState();
  }

  function countTodayDone() {
    var d = ensureState().mamulat.todayDone;
    var keys = ['muraqaba', 'tasbiyat', 'tilawat', 'wuquf', 'rabt', 'report'];
    var c = 0;
    for (var i = 0; i < keys.length; i++) if (d[keys[i]]) c++;
    return c;
  }

  function getLastNDays(n) {
    var m = ensureState().mamulat;
    var labelsEn = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    var labelsUr = ['ات', 'پی', 'من', 'بد', 'جم', 'جع', 'ہف'];
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var dt = new Date();
      dt.setDate(dt.getDate() - i);
      var k = dateKeyOffset(i);
      var rec = (i === 0) ? m.todayDone : (m.history[k] || null);
      var done = 0;
      var map = null;
      if (rec) {
        if (typeof rec === 'number') {
          done = rec;
        } else {
          map = rec;
          ['muraqaba', 'tasbiyat', 'tilawat', 'wuquf', 'rabt', 'report'].forEach(function (f) {
            if (rec[f]) done++;
          });
        }
      }
      out.push({
        key: k,
        dayNum: dt.getDate(),
        label: isUr() ? labelsUr[dt.getDay()] : labelsEn[dt.getDay()],
        done: done,
        map: map,
        isToday: i === 0
      });
    }
    return out;
  }

  function getLast7Days() {
    return getLastNDays(7);
  }

  /* ------------------------------------------------------------------------
     Wuquf-e-Qalbi Active Background Session Reminder Engine
     ------------------------------------------------------------------------ */
  function startWuqufGlobalMonitor() {
    if (wuqufGlobalTickerId) return;
    wuqufGlobalTickerId = setInterval(function () {
      var m = ensureState().mamulat;
      if (m.restPause) return;
      var mins = Number(m.wuqufIntervalMin) || 0;
      if (mins <= 0 || !m.wuqufNextDue) return;
      var now = Date.now();
      if (now >= m.wuqufNextDue) {
        m.wuqufNextDue = now + mins * 60000;
        saveState();
        var audioBusy = Boolean(
          (AE && AE.audioState && AE.audioState.playing) ||
          (global.AEWazifaStudio && typeof global.AEWazifaStudio.isPlaying === 'function' && global.AEWazifaStudio.isPlaying())
        );
        if (!audioBusy) playWarmChime('start');
        haptic('medium', true);
        toast(
          'Wuquf-e-Qalbi check-in: Pause gently and turn your heart toward Allah.',
          'وقوفِ قلبی یاد دہانی: ایک لمحہ ٹھہریں اور دل کو اللہ کی طرف متوجہ کریں۔'
        );
        try {
          if (typeof global.Notification !== 'undefined' && global.Notification.permission === 'granted') {
            new global.Notification(L('Al-Ehsan · Wuquf-e-Qalbi', 'الاحسان · وقوفِ قلبی'), {
              body: L('Gentle heart check-in: Allah is with me, Allah sees me.', 'دل کی بیداری: اللہ میرے ساتھ ہے، اللہ مجھے دیکھ رہا ہے۔')
            });
          }
        } catch (_) {}
      }
    }, 5000);
  }

  /* ------------------------------------------------------------------------
     Curated Authentic Static Constants (100% Hanafi Dual-Madd & Tashkeel)
     ------------------------------------------------------------------------ */
  var LATAIF = [
    {
      num: 1, id: 'qalb', shortEn: 'Qalb', shortUr: 'قلب',
      en: 'Latifa-e-Qalb', ur: 'لطیفۂ قلب', ar: 'قَلْب',
      x: 65.5, y: 74.5,
      color: '#FACC15', textColor: '#1A1405',
      glow: 'rgba(250,204,21,0.72)', ring: 'rgba(254,240,138,0.92)', ringActive: '#FACC15',
      hintEn: 'Left chest (two fingers below left side) · Dhikr-e-Qalb',
      hintUr: 'بائیں سینے میں (دو انگل نیچے) · ذکرِ قلب'
    },
    {
      num: 2, id: 'ruh', shortEn: 'Rooh', shortUr: 'روح',
      en: 'Latifa-e-Rooh', ur: 'لطیفۂ روح', ar: 'رُوْح',
      x: 34.5, y: 74.5,
      color: '#EF4444', textColor: '#FFF5F5',
      glow: 'rgba(239,68,68,0.72)', ring: 'rgba(254,202,202,0.88)', ringActive: '#EF4444',
      hintEn: 'Right chest (two fingers below right side) · Illumination of spirit',
      hintUr: 'دائیں سینے میں (دو انگل نیچے) · لطیفۂ روح'
    },
    {
      num: 3, id: 'sirr', shortEn: 'Sirr', shortUr: 'سرّ',
      en: 'Latifa-e-Sirr', ur: 'لطیفۂ سرّ', ar: 'سِرّ',
      x: 59.5, y: 68.5,
      color: '#F8FAFC', textColor: '#0F172A',
      glow: 'rgba(248,250,252,0.85)', ring: 'rgba(148,163,184,0.88)', ringActive: '#F8FAFC',
      hintEn: 'Upper left chest (above Qalb) · Inner serenity & sincerity',
      hintUr: 'قلب کے اوپر بائیں جانب · لطیفۂ سرّ (خلوص و سکون)'
    },
    {
      num: 4, id: 'khafi', shortEn: 'Khafi', shortUr: 'خفی',
      en: 'Latifa-e-Khafi', ur: 'لطیفۂ خفی', ar: 'خَفِيّ',
      x: 40.5, y: 68.5,
      color: '#111827', textColor: '#F8FAFC',
      glow: 'rgba(203,213,225,0.58)', ring: '#CBD5E1', ringActive: '#CBD5E1',
      hintEn: 'Upper right chest (above Rooh) · Subtle hidden remembrance',
      hintUr: 'روح کے اوپر دائیں جانب · لطیفۂ خفی (پوشیدہ یاد)'
    },
    {
      num: 5, id: 'akhfa', shortEn: 'Akhfa', shortUr: 'اخفیٰ',
      en: 'Latifa-e-Akhfa', ur: 'لطیفۂ اخفیٰ', ar: 'أَخْفٰى',
      x: 50.0, y: 65.5,
      color: '#22C55E', textColor: '#052E16',
      glow: 'rgba(34,197,94,0.72)', ring: 'rgba(187,247,208,0.9)', ringActive: '#22C55E',
      hintEn: 'Center of chest · Deepest stillness & presence in Allah',
      hintUr: 'سینے کے عین وسط میں · لطیفۂ اخفیٰ (کامل حضور)'
    },
    {
      num: 6, id: 'nafs', shortEn: 'Nafs', shortUr: 'نفس',
      en: 'Latifa-e-Nafs', ur: 'لطیفۂ نفس', ar: 'نَفْس',
      x: 50.0, y: 35.5,
      color: '#A67C52', textColor: '#FFFBEB',
      glow: 'rgba(166,124,82,0.72)', ring: 'rgba(238,214,185,0.88)', ringActive: '#C99B6B',
      hintEn: 'Center of forehead · Purification & stillness of the nafs',
      hintUr: 'پیشانی کے درمیان · لطیفۂ نفس (تزکیۂ نفس)'
    },
    {
      num: 7, id: 'qalbia', shortEn: 'Qalbia', shortUr: 'قالبیہ',
      en: 'Latifa-e-Qalbia', ur: 'لطیفۂ قالبیہ', ar: 'قَالَبِيَّة',
      x: 50.0, y: 25.5,
      color: '#C69765', textColor: '#FFFBEB',
      glow: 'rgba(198,151,101,0.78)', ring: 'rgba(253,230,185,0.92)', ringActive: '#E5B863',
      hintEn: 'Crown of the head · Sultani Dhikr permeating the entire being',
      hintUr: 'سر کے وسط (چوٹی) پر · لطیفۂ قالبیہ (ذکرِ سلطانی)'
    }
  ];

  var DAILY_AWRAD = [
    {
      id: 'istighfar',
      titleEn: 'Istighfar (100x)',
      titleUr: 'استغفار (100 مرتبہ)',
      target: 100,
      preset: 'istighfar',
      audio: 'audio/taleem/a7554d82.mp3',
      arabic: 'أَسْتَغْفِرُ اللّٰهَ رَبِّيْ مِنْ كُلِّ ذَنْبٍ وَّأَتُوْبُ إِلَيْهِ',
      tr: 'Astaghfirullaha Rabbi min kulli dhanbin wa atubu ilayh',
      en: 'I seek forgiveness from Allah, my Lord, for every sin, and I turn to Him in repentance.',
      ur: 'میں اللہ اپنے رب سے ہر گناہ کی بخشش مانگتا ہوں اور اسی کی طرف توبہ کرتا ہوں۔'
    },
    {
      id: 'durood',
      titleEn: 'Durood Sharif (100x)',
      titleUr: 'درود شریف (100 مرتبہ)',
      target: 100,
      preset: 'durood',
      audio: 'audio/durood_short.mp3',
      arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى سَيِّدِنَا مُحَمَّدٍ وَّعَلٰۤى اٰلِ سَيِّدِنَا مُحَمَّدٍ وَّبَارِكْ وَسَلِّمْ',
      tr: 'Allahumma salli \'ala Sayyidina Muhammadin wa \'ala aali Sayyidina Muhammadin wa barik wa sallim',
      en: 'O Allah, send blessings, grace, and peace upon our Master Muhammad and upon his family.',
      ur: 'اے اللہ! ہمارے سردار حضرت محمد ﷺ اور آپ کی آل پر رحمت، برکت اور سلامتی نازل فرما۔'
    },
    {
      id: 'kalima',
      titleEn: 'Kalima Tayyibah / Ism-e-Zat (100x)',
      titleUr: 'کلمۂ طیبہ / اسمِ ذات (100 مرتبہ)',
      target: 100,
      preset: 'tahlil',
      audio: 'audio/taleem/6e357142.mp3',
      arabic: 'لَاۤ إِلٰهَ إِلَّا اللّٰهُ مُحَمَّدٌ رَّسُوْلُ اللّٰهِ',
      tr: 'La ilaha illAllahu Muhammadur-Rasulullah (or silent Allah, Allah in Qalb)',
      en: 'There is no deity worthy of worship except Allah; Muhammad is the Messenger of Allah.',
      ur: 'اللہ کے سوا کوئی معبود نہیں، حضرت محمد ﷺ اللہ کے رسول ہیں۔ (یا قلب میں خاموش ذکرِ اسمِ ذات)'
    },
    {
      id: 'ikhlas',
      titleEn: 'Surah Al-Ikhlas (3x)',
      titleUr: 'سورۃ الاخلاص (3 مرتبہ)',
      target: 3,
      preset: 'custom',
      audio: 'audio/taleem/b5385122.mp3',
      arabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ ۝ قُلْ هُوَ اللّٰهُ أَحَدٌ ۝ اَللّٰهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُوْلَدْ ۝ وَلَمْ يَكُنْ لَّهٗ كُفُوًا أَحَدٌ ۝',
      tr: 'Qul Huwallahu Ahad. Allahus-Samad. Lam yalid wa lam yulad. Wa lam yakun lahu kufuwan ahad.',
      en: 'Say: He is Allah, the One; Allah, the Eternal Refuge; He neither begets nor is born; nor is there any equivalent to Him.',
      ur: 'کہہ دیجیے وہ اللہ ایک ہے، اللہ بے نیاز ہے، نہ اس نے کسی کو جنا اور نہ وہ جنا گیا، اور کوئی اس کا ہمسر نہیں۔'
    }
  ];

  var TILAWAT_SURAHS = [
    { id: 36, nameEn: 'Surah Yaseen', nameUr: 'سورۃ یٰسٓ', ar: 'يٰسٓ', timeEn: 'After Fajr · Heart of the Qur\'an', timeUr: 'بعد فجر · قرآن کا دل', verses: 83 },
    { id: 67, nameEn: 'Surah Al-Mulk', nameUr: 'سورۃ الملک', ar: 'الْمُلْكُ', timeEn: 'Before Sleep · Shield in the Grave', timeUr: 'سونے سے پہلے · عذابِ قبر سے نجات', verses: 30 },
    { id: 56, nameEn: 'Surah Al-Waqi\'ah', nameUr: 'سورۃ الواقعہ', ar: 'الْوَاقِعَةُ', timeEn: 'After Maghrib · Barakah in Provision', timeUr: 'بعد مغرب · رزق میں برکت', verses: 96 },
    { id: 18, nameEn: 'Surah Al-Kahf', nameUr: 'سورۃ الکہف', ar: 'الْكَهْفُ', timeEn: 'Jumu\'ah · Illumination Between Fridays', timeUr: 'جمعہ کے دن · دونوں جمعوں کے درمیان نور', verses: 110 },
    { id: 55, nameEn: 'Surah Ar-Rahman', nameUr: 'سورۃ الرحمن', ar: 'الرَّحْمٰنُ', timeEn: 'Daily Adornment · Gratitude & Mercy', timeUr: 'قرآن کی زینت · شکر و رحمت', verses: 78 },
    { id: 73, nameEn: 'Surah Al-Muzzammil', nameUr: 'سورۃ المزمل', ar: 'الْمُزَّمِّلُ', timeEn: 'Tahajjud & Night Devotion', timeUr: 'تہجد اور شب کی عبادت', verses: 20 }
  ];

  var JUZ_START_MAP = [
    [1, 1], [2, 142], [2, 253], [3, 92], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41],
    [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
    [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]
  ];

  var FATIMAH_STEPS = [
    { labelEn: 'SubhanAllah', labelUr: 'سبحان اللہ', target: 33, arabic: 'سُبْحَانَ اللّٰهِ', tr: 'SubhanAllah', en: 'Glory be to Allah', ur: 'اللہ پاک ہے', audio: 'audio/subhanallah.mp3' },
    { labelEn: 'Alhamdulillah', labelUr: 'الحمد للہ', target: 33, arabic: 'اَلْحَمْدُ لِلّٰهِ', tr: 'Alhamdulillah', en: 'All praise belongs to Allah', ur: 'تمام تعریفیں اللہ کے لیے ہیں', audio: 'audio/alhamdulillah.mp3' },
    { labelEn: 'Allahu Akbar', labelUr: 'اللہ اکبر', target: 34, arabic: 'اَللّٰهُ أَكْبَرُ', tr: 'Allahu Akbar', en: 'Allah is the Greatest', ur: 'اللہ سب سے بڑا ہے', audio: 'audio/allahu_akbar.mp3' }
  ];

  var TASBEEH_PRESETS = {
    fatimah: { nameEn: 'Tasbeeh-e-Fatimah (33/33/34)', nameUr: 'تسبیحِ فاطمہ (33/33/34)', isFatimah: true },
    istighfar: {
      nameEn: 'Istighfar (100)', nameUr: 'استغفار (100)', target: 100,
      arabic: 'أَسْتَغْفِرُ اللّٰهَ الْعَظِيْمَ وَأَتُوْبُ إِلَيْهِ',
      tr: 'Astaghfirullahal-\'Azim wa atubu ilayh',
      en: 'I seek forgiveness from Allah the Almighty and turn to Him in repentance.',
      ur: 'میں عظمت والے اللہ سے مغفرت طلب کرتا ہوں اور اسی کی طرف توبہ کرتا ہوں۔',
      audio: 'audio/taleem/a7554d82.mp3'
    },
    durood: {
      nameEn: 'Durood Sharif (100)', nameUr: 'درود شریف (100)', target: 100,
      arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَّعَلٰۤى اٰلِهٖ وَبَارِكْ وَسَلِّمْ',
      tr: 'Allahumma salli \'ala Muhammadin wa \'ala aalihi wa barik wa sallim',
      en: 'O Allah, send blessings, grace, and peace upon Muhammad and his family.',
      ur: 'اے اللہ! حضرت محمد ﷺ اور آپ کی آل پر رحمت، برکت اور سلامتی نازل فرما۔',
      audio: 'audio/durood_short.mp3'
    },
    subhanallah: {
      nameEn: 'SubhanAllahi wa biHamdihi (100)', nameUr: 'سبحان اللہ وبحمدہ (100)', target: 100,
      arabic: 'سُبْحَانَ اللّٰهِ وَبِحَمْدِهٖ',
      tr: 'SubhanAllahi wa bi-Hamdihi',
      en: 'Glory be to Allah and all praise is due to Him.',
      ur: 'اللہ پاک ہے اور تمام تعریفیں اسی کے لیے ہیں۔',
      audio: 'audio/subhanallah.mp3'
    },
    tahlil: {
      nameEn: 'La ilaha illAllah (100)', nameUr: 'لا الہ الا اللہ (100)', target: 100,
      arabic: 'لَاۤ إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِيْكَ لَهٗ',
      tr: 'La ilaha illAllahu wahdahu la sharika lah',
      en: 'There is no deity worthy of worship except Allah alone, without partner.',
      ur: 'اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں۔',
      audio: 'audio/taleem/3a082a91.mp3'
    },
    custom: { nameEn: 'Custom Target', nameUr: 'اپنی مرضی کی تعداد', isCustom: true }
  };

  var QURANIC_WAZAIF_LIST = [
    { slug: 'manzil-sharif', titleEn: 'Manzil Sharif', titleUr: 'منزل شریف', descEn: '33 Qur\'anic passages for protection & spiritual shield', descUr: 'حفاظت، سکون اور روحانی حصار کی 33 قرآنی آیات' },
    { slug: 'seven-munjiyat', titleEn: 'Seven Munjiyat', titleUr: 'آیاتِ منجیات (7 آیات)', descEn: '7 verses of deliverance, relief & deep tawakkul', descUr: 'مصائب سے نجات اور کامل توکل کی سات مبارک آیات' },
    { slug: 'forty-rabbana-duas', titleEn: '40 Rabbana Duas', titleUr: 'چالیس ربّنا دعائیں', descEn: 'Complete 40 Qur\'anic supplications beginning with Rabbana', descUr: 'قرآنِ مجید کی مکمل 40 جامع ربّنا دعائیں' },
    { slug: 'ayat-e-shifa', titleEn: 'Ayat-e-Shifa', titleUr: 'آیاتِ شفا (6 آیات)', descEn: '6 Qur\'anic verses of physical and spiritual healing', descUr: 'جسمانی و روحانی بیماریوں سے شفا کی چھ قرآنی آیات' },
    { slug: 'ayat-e-sakina', titleEn: 'Ayat-e-Sakina', titleUr: 'آیاتِ سکینہ', descEn: 'Verses of divine tranquility and serenity of heart', descUr: 'قلب و ذہن کے اطمینان اور سکینت کی قرآنی آیات' },
    { slug: 'ayat-e-hifazat', titleEn: 'Ayat-e-Hifazat', titleUr: 'آیاتِ حفاظت', descEn: 'Verses invoking Allah\'s constant guardianship', descUr: 'اللہ تعالیٰ کی حفاظت و نگہبانی کی آیاتِ مبارکہ' },
    { slug: 'five-verses-protection', titleEn: 'Protection from Envy, Enemies & Fitnah (5 Verses)', titleUr: 'حاسدین، دشمنوں کے شر اور فتنہ سے حفاظت کی 5 آیات', descEn: 'Recite after Fajr & Maghrib for protection from envy, the evil of enemies & fitnah', descUr: 'ان آیات کو فجر اور مغرب کے بعد پڑھنا چاہئے، ان کی برکت سے حاسدین کے حسد، دشمنوں کے شر اور فتنہ سے حفاظت ہوتی ہے۔' },
    { slug: 'ruqyah-shariah', titleEn: 'Ruqyah Shariah', titleUr: 'رقیہ شرعیہ', descEn: 'Authentic Qur\'anic & Prophetic healing litany', descUr: 'مسنون قرآنی و نبوی دم اور روحانی علاج' }
  ];

  var MISC_TOPICS = [
    { slug: 'hizbul-bahr', titleEn: 'Hizb-ul-Bahr', titleUr: 'حزب البحر الشریف', descEn: 'Litany of the Sea by Imam Abul Hasan ash-Shadhili (RH)', descUr: 'امام ابوالحسن شاذلیؒ کا عظیم حفاظتی وظیفہ' },
    { slug: 'dua-e-saifi', titleEn: 'Dua-e-Saifi', titleUr: 'دعائے سیفی', descEn: 'Classical litany of spiritual strength & refuge', descUr: 'عظیم الشان ماثور دعا و وظیفہ' },
    { slug: 'dua-ganjul-arsh', titleEn: 'Dua Ganjul Arsh', titleUr: 'دعائے گنج العرش', descEn: 'Devotional invocation of Divine Names & Tawhid', descUr: 'اسمائے الٰہیہ اور توحید پر مشتمل بابرکت دعا' },
    { slug: 'durood-sharif-collection', titleEn: 'Durood Collection', titleUr: 'مجموعہ درود شریف', descEn: '20 authentic & classical Salawat upon Prophet ﷺ', descUr: '20 مستند و مشہور درود شریف کا جامع مجموعہ' },
    { slug: 'jawami-azkar-and-istighfar', titleEn: 'Jawami\' al-Zikr & Istighfar', titleUr: 'جوامع الاذکار و استغفار', descEn: 'Multiplied prophetic praise & repentance formulas', descUr: 'مضاعف تسبیحات اور جامع استغفار' },
    { slug: 'jumuah-friday-sunnahs-and-virtues', titleEn: 'Jumu\'ah Sunnahs & Virtues', titleUr: 'جمعہ کی سنتیں اور فضائل', descEn: 'Surah Al-Kahf, Ghusl, Friday Durood & blessed etiquettes', descUr: 'سورۃ الکہف، غسل، درودِ جمعہ اور مسنون آداب' },
    { slug: 'salat-ul-tasbih', titleEn: 'Salat-ul-Tasbih', titleUr: 'صلوٰۃ التسبیح کا طریقہ', descEn: 'Complete 4-rak\'ah step-by-step guide with 300 tasbihat', descUr: 'چار رکعت نفل نماز اور 300 تسبیحات کا مکمل طریقہ' }
  ];

  /* Urdu Localization Maps for Topics, Grades & Moods */
  var TOPIC_INTROS_UR = {
    'manzil-sharif': 'منزل شریف قرآنِ مجید کی 33 منتخب آیات اور سورتوں کا مستند مجموعہ ہے جو حفاظت، سکونِ قلب اور روحانی حصار کے لیے صبح و شام پڑھا جاتا ہے۔',
    'khatm-khwajagan': 'ختمِ جمیع خواجگان سلسلہ عالیہ نقشبندیہ مجددیہ کا بابرکت اجتماعی و انفرادی ورد ہے جو قضائے حاجات، برکت اور روحانی سکون کے لیے پڑھا جاتا ہے۔',
    'khatmat-sharifah': 'ختماتِ شریفہ خواجگان قدس اللہ اسرارہم کے مستند روحانی اوراد کا مجموعہ ہے جو حضورِ قلب اور ادب کے ساتھ پڑھا جاتا ہے۔',
    'shajrah-tayyibah': 'شجرۂ طیبہ (منظوم) سلسلہ عالیہ نقشبندیہ مجددیہ کے مشائخِ عظام کا بابرکت منظوم تذکرہ اور دعائیہ اشعار ہیں۔',
    'hizbul-bahr': 'حزب البحر الشریف امام ابوالحسن شاذلیؒ کا عظیم حفاظتی وظیفہ ہے جو سفر، مشکلات اور روحانی استقامت کے لیے پڑھا جاتا ہے۔',
    'dua-e-saifi': 'دعائے سیفی الشریف (حرز الیمانی) عظیم الشان ماثور دعا ہے جو توحید، عاجزی اور اللہ تعالیٰ کی پناہ طلب کرنے پر مشتمل ہے۔',
    'dua-ganjul-arsh': 'دعائے گنج العرش اسمائے الٰہیہ اور توحید کے پاکیزہ کلمات پر مشتمل مشہور دعائیہ مجموعہ ہے۔',
    'five-verses-protection': 'ان آیات کو فجر اور مغرب کے بعد پڑھنا چاہئے، ان کی برکت سے حاسدین کے حسد، دشمنوں کے شر اور فتنہ سے حفاظت ہوتی ہے۔ (اللہ سے مانگو)'
  };

  var MOOD_UR_MAP = {
    'Peaceful': 'پُرسکون',
    'Striving': 'کوشاں',
    'Grateful': 'شکر گزار',
    'Seeking Steadiness': 'طالبِ استقامت'
  };

  var GRADE_UR_MAP = {
    'sahih': 'صحیح',
    'hasan': 'حسن',
    'muttafaq': 'متفق علیہ',
    'quran': 'قرآنِ مجید'
  };

  var AZKAR_CATS = [
    { key: 'morning', en: 'Morning', ur: 'صبح' },
    { key: 'evening', en: 'Evening', ur: 'شام' },
    { key: 'salah', en: 'After Salah', ur: 'بعد نماز' },
    { key: 'jumuah', en: "Jumu'ah", ur: 'جمعہ' },
    { key: 'night', en: 'Night', ur: 'رات / نیند' }
  ];

  function localizeMood(moodId) {
    if (!moodId) return '';
    return isUr() ? (MOOD_UR_MAP[moodId] || moodId) : moodId;
  }

  function localizeGrade(grade) {
    if (!grade) return '';
    var k = String(grade).toLowerCase().trim();
    return isUr() ? (GRADE_UR_MAP[k] || grade) : grade;
  }

  function getTopicTitle(topic, slug) {
    if (!topic) return slug || '';
    if (isUr()) return cleanText(topic.title_ur || topic.title || slug || '');
    return cleanText(topic.title || topic.title_ur || slug || '');
  }

  function getTopicIntro(topic, slug) {
    if (!topic) return '';
    if (isUr()) {
      return cleanText(topic.summary_ur || topic.intro_ur || TOPIC_INTROS_UR[slug] || topic.intro || '');
    }
    return cleanText(topic.intro || topic.summary_en || '');
  }

  var ADAAB_CARDS = [
    {
      badgeEn: 'Qur\'an 13:28', badgeUr: 'القرآن 13:28',
      titleEn: 'Tranquility of the Heart', titleUr: 'دلوں کا اطمینان',
      arabic: 'أَلَا بِذِكْرِ اللّٰهِ تَطْمَئِنُّ الْقُلُوْبُ',
      tr: 'Ala bi-dhikrillahi tatma\'innul-qulub',
      en: 'Unquestionably, by the remembrance of Allah do hearts find true tranquility.',
      ur: 'خبردار! اللہ ہی کے ذکر سے دلوں کو حقیقی اطمینان نصیب ہوتا ہے۔'
    },
    {
      badgeEn: 'Qur\'an 2:152', badgeUr: 'القرآن 2:152',
      titleEn: 'Allah Remembers Those Who Remember Him', titleUr: 'اللہ کی یاد کا عظیم صلہ',
      arabic: 'فَاذْكُرُوْنِيْۤ أَذْكُرْكُمْ وَاشْكُرُوْا لِيْ وَلَا تَكْفُرُوْنِ',
      tr: 'Fadhkuruni adhkurkum washkuru li wa la takfurun',
      en: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
      ur: 'پس تم مجھے یاد کرو میں تمہیں یاد رکھوں گا، اور میرا شکر ادا کرو اور ناشکری نہ کرو۔'
    }
  ];

  var ADAAB_ETIQUETTE = [
    { en: 'Purification (Wudu) & Cleanliness', ur: 'باوضو اور پاک صاف حالت میں بیٹھنا', bodyEn: 'Begin with fresh Wudu when possible, clean garments, and a quiet, fragrant space.', bodyUr: 'ممکن ہو تو تازہ وضو، پاک لباس اور پرسکون جگہ کا اہتمام کریں۔' },
    { en: 'Facing the Qiblah with Humility', ur: 'قبلہ رخ اور عاجزی کے ساتھ بیٹھنا', bodyEn: 'Sit with adab facing the Qiblah, lowering the gaze and letting go of worldly haste.', bodyUr: 'قبلہ رخ، نگاہیں جھکا کر، ادب اور عاجزی کے ساتھ بیٹھیں۔' },
    { en: 'Presence of Heart (Hudur-e-Qalb)', ur: 'حضورِ قلب اور دھیان', bodyEn: 'Reflect upon the meaning of each phrase so the tongue and heart move together.', bodyUr: 'ہر کلمے کے مفہوم پر دھیان رکھیں تاکہ زبان کے ساتھ دل بھی ذاکر ہو۔' },
    { en: 'Soft, Measured Voice & Steadiness', ur: 'پست آواز، وقار اور استقامت', bodyEn: 'Recite calmly without straining. Small consistent daily remembrance is most beloved to Allah.', bodyUr: 'نرمی اور ٹھہراؤ سے ذکر کریں۔ قلیل مگر دائمی عمل اللہ کے ہاں سب سے زیادہ محبوب ہے۔' }
  ];

  var ADAAB_DUAS = [
    {
      titleEn: 'Seeking Refuge (Ta\'awwuz)', titleUr: 'تعوذ (تلاوت و ذکر سے پہلے)',
      arabic: 'أَعُوْذُ بِاللّٰهِ مِنَ الشَّيْطٰنِ الرَّجِيْمِ',
      tr: 'A\'udhu billahi minash-Shaytanir-Rajim',
      en: 'I seek refuge in Allah from the accursed Satan.',
      ur: 'میں اللہ کی پناہ مانگتا ہوں شیطان مردود کے شر سے۔',
      audio: 'audio/taawwuz.mp3'
    },
    {
      titleEn: 'Opening with Bismillah (Tasmiyah)', titleUr: 'تسمیہ (ہر نیک عمل کا آغاز)',
      arabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      tr: 'Bismillahir-Rahmanir-Rahim',
      en: 'In the Name of Allah, the Most Gracious, the Most Merciful.',
      ur: 'اللہ کے نام سے شروع جو نہایت مہربان، ہمیشہ رحم فرمانے والا ہے۔',
      audio: 'audio/tasmiyah.mp3'
    },
    {
      titleEn: 'Dua Before Tilawah & Sacred Study', titleUr: 'تلاوت اور ذکر سے پہلے کی دعا',
      arabic: 'اَللّٰهُمَّ افْتَحْ عَلَيْنَا حِكْمَتَكَ وَانْشُرْ عَلَيْنَا رَحْمَتَكَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
      tr: 'Allahummaftah \'alayna hikmataka wanshur \'alayna rahmataka ya Dhal-Jalali wal-Ikram',
      en: 'O Allah, open upon us Your wisdom and spread over us Your mercy, O Possessor of Majesty and Honor.',
      ur: 'اے اللہ! ہم پر اپنی حکمت کے دروازے کھول دے اور ہم پر اپنی رحمت پھیلا دے، اے جلال و اکرام والے!'
    },
    {
      titleEn: 'Dua After Tilawah of the Qur\'an', titleUr: 'تلاوتِ قرآن کے بعد کی دعا',
      arabic: 'اَللّٰهُمَّ ارْحَمْنِيْ بِالْقُرْاٰنِ وَاجْعَلْهُ لِيْۤ إِمَامًا وَّنُوْرًا وَّهُدًى وَّرَحْمَةً',
      tr: 'Allahummarhamni bil-Qur\'ani waj\'alhu li imaman wa nuran wa hudan wa rahmah',
      en: 'O Allah, have mercy upon me through the Qur\'an, and make it for me a leader, a light, a guidance, and a mercy.',
      ur: 'اے اللہ! قرآن کے ذریعے مجھ پر رحم فرما اور اسے میرے لیے پیشوا، نور، ہدایت اور رحمت بنا دے۔'
    },
    {
      titleEn: 'Kaffarat-ul-Majlis (Closing Every Sitting)', titleUr: 'کفارۂ مجلس (ذکر و مجلس کے اختتام پر)',
      arabic: 'سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَّاۤ إِلٰهَ إِلَّاۤ أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوْبُ إِلَيْكَ',
      tr: 'SubhanakAllahumma wa bi-Hamdika, ashhadu an la ilaha illa Anta, astaghfiruka wa atubu ilayk',
      en: 'Glory be to You, O Allah, and praise be to You. I bear witness that none has the right to be worshipped except You. I seek Your forgiveness and repent to You.',
      ur: 'اے اللہ! تو پاک ہے اور تیری ہی تعریف ہے، میں گواہی دیتا ہوں کہ تیرے سوا کوئی معبود نہیں، میں تجھ سے بخشش مانگتا ہوں اور تیری طرف توبہ کرتا ہوں۔'
    }
  ];

  /* ------------------------------------------------------------------------
     Module Scoped Styles (Aligned with al_ehsan.css Tokens, Senior Mode Safe)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('ae-mz-styles')) return;
    var css = [
      '.ae-mz-wrap{width:100%;max-width:var(--ae-content-max,780px);margin:0 auto;padding:2px 0 24px;box-sizing:border-box;overflow-x:clip;}',
      '.ae-mz-wrap *,.ae-mz-sheet *{box-sizing:border-box;max-width:100%;}',
      '.ae-mz-wrap,.ae-mz-sheet{--mz-card:var(--surface,#fffdf8);--mz-card-2:var(--surface-alt,#f3ecdc);--mz-text:var(--text,#1c1914);--mz-muted:var(--text-muted,#575148);--mz-gold:var(--accent,#704904);--mz-emerald:var(--accent-emerald,#0c4a38);--mz-border:var(--border,rgba(112,73,4,0.22));--mz-shadow:var(--shadow-sm,0 2px 8px rgba(48,32,6,0.06));}',
      '.ae-mz-wrap .ae-ur,.ae-mz-sheet .ae-ur{font-family:"Jameel Noori Nastaleeq",serif;font-weight:400 !important;line-height:1.85;}',
      '.ae-mz-wrap .ae-ar,.ae-mz-sheet .ae-ar{font-family:"AlQuran Neo v5x1",serif;font-weight:var(--arabic-fw,400) !important;-webkit-text-stroke:var(--arabic-stroke,0em) currentColor;paint-order:stroke fill;}',

      /* Luxury Editorial Art Banner Surfaces */
      '.ae-mz-art-hero{position:relative;overflow:hidden;border-radius:20px;padding:16px;margin-bottom:14px;border:1px solid rgba(229,184,99,0.34);color:#FBF7EE;background-size:cover;background-position:center;box-shadow:var(--shadow-md,0 8px 22px rgba(10,32,24,0.22));}',
      '.ae-mz-art-hero::before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(8,34,26,0.90) 0%,rgba(14,54,42,0.82) 58%,rgba(86,56,10,0.78) 100%);pointer-events:none;}',
      '.ae-mz-art-hero>*{position:relative;z-index:1;}',
      '.ae-mz-art-hero .ae-mz-banner-title{color:#FFFDF7;}',
      '.ae-mz-art-hero .ae-mz-banner-sub{color:rgba(247,240,224,0.86);}',
      '.ae-mz-art-hero .ae-mz-ring-num{color:#FFFDF7;}',
      '.ae-mz-art-hero .ae-mz-banner-foot{border-top-color:rgba(229,184,99,0.26);}',
      '.ae-mz-art-hero .ae-mz-pause-btn{background:rgba(255,255,255,0.12);color:#FFFDF7;border-color:rgba(229,184,99,0.38);}',
      '.ae-mz-art-hero .ae-mz-pause-btn.active{background:#E5B863;color:#0A1712;border-color:#E5B863;}',
      '.ae-mz-art-hero .ae-mz-pause-badge{background:rgba(229,184,99,0.2);color:#FBE3A8;border-color:rgba(229,184,99,0.38);}',

      '.ae-mz-banner{display:flex;flex-direction:column;gap:10px;background:var(--mz-card);border:1px solid var(--mz-border);border-radius:18px;padding:14px;margin-bottom:14px;box-shadow:var(--mz-shadow);}',
      '.ae-mz-banner-top{display:flex;align-items:center;gap:12px;width:100%;}',
      '.ae-mz-banner-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--mz-border);}',
      '.ae-mz-ring-box{position:relative;width:62px;height:62px;flex:0 0 62px;display:flex;align-items:center;justify-content:center;}',
      '.ae-mz-ring-num{position:absolute;font-size:0.94rem;font-weight:700;color:var(--mz-text);}',
      '.ae-mz-banner-body{flex:1 1 0;min-width:0;}',
      '.ae-mz-banner-title{font-size:1.02rem;font-weight:700;color:var(--mz-text);margin:0 0 3px;line-height:1.3;overflow-wrap:break-word;}',
      '.ae-mz-banner-sub{font-size:0.82rem;color:var(--mz-muted);margin:0;line-height:1.38;}',
      '.ae-mz-pause-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:var(--emerald-soft,rgba(12,74,56,0.12));color:var(--mz-emerald);font-size:0.76rem;font-weight:600;border:1px solid var(--mz-border);}',
      '[data-theme="dark-luxury"] .ae-mz-pause-badge{color:#8CE5C4;}',
      '.ae-mz-pause-btn{min-height:44px;padding:6px 14px;border-radius:999px;border:1px solid var(--mz-border);background:var(--mz-card-2);color:var(--mz-text);font-size:0.82rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;flex:0 0 auto;}',
      '.ae-mz-pause-btn.active{background:var(--mz-emerald);color:#fff;border-color:var(--mz-emerald);}',

      '.ae-mz-rightnow{position:relative;overflow:hidden;width:100%;min-height:62px;border:1px solid rgba(229,184,99,0.34);border-radius:18px;padding:14px 16px;margin-bottom:14px;background-size:cover;background-position:center;color:#ffffff;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;text-align:start;box-shadow:var(--shadow-md,0 8px 20px rgba(12,74,56,0.2));}',
      '.ae-mz-rightnow::before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(10,56,42,0.92) 0%,rgba(19,82,63,0.86) 62%,rgba(112,73,4,0.84) 100%);pointer-events:none;}',
      '.ae-mz-rightnow>*{position:relative;z-index:1;}',
      '.ae-mz-rightnow-left{display:flex;align-items:center;gap:10px;min-width:0;flex:1;}',
      '.ae-mz-rightnow-dot{width:10px;height:10px;border-radius:50%;background:#e5b863;flex:0 0 10px;box-shadow:0 0 0 4px rgba(229,184,99,0.28);}',
      '.ae-mz-rightnow-text{font-size:0.95rem;font-weight:600;line-height:1.35;overflow-wrap:break-word;}',

      '.ae-mz-grid6{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:14px;}',
      '@media (min-width:840px){.ae-mz-grid6{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;}}',
      '.ae-mz-tile{position:relative;min-width:0;min-height:114px;padding:14px 10px;border-radius:16px;border:1px solid var(--mz-border);background:var(--mz-card);color:var(--mz-text);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;cursor:pointer;box-shadow:var(--mz-shadow);transition:transform 0.15s ease,border-color 0.15s ease,box-shadow 0.15s ease;overflow:hidden;}',
      '.ae-mz-tile:hover{border-color:var(--mz-gold);box-shadow:var(--shadow-md,0 8px 24px rgba(48,32,6,0.1));transform:translateY(-1px);}',
      '.ae-mz-tile:active{transform:scale(0.98);}',
      '.ae-mz-tile-icon{width:44px;height:44px;border-radius:13px;display:inline-flex;align-items:center;justify-content:center;background:var(--accent-soft,rgba(112,73,4,0.1));color:var(--mz-gold);flex:0 0 auto;}',
      '.ae-mz-tile.done .ae-mz-tile-icon{background:var(--emerald-soft,rgba(12,74,56,0.12));color:var(--mz-emerald);}',
      '[data-theme="dark-luxury"] .ae-mz-tile.done .ae-mz-tile-icon{color:#8CE5C4;}',
      '.ae-mz-tile-badge{position:absolute;top:8px;inset-inline-end:8px;width:22px;height:22px;border-radius:50%;background:var(--mz-emerald);color:#fff;display:flex;align-items:center;justify-content:center;}',
      '.ae-mz-tile-copy{width:100%;min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;}',
      '.ae-mz-tile-title{font-size:0.96rem;font-weight:700;color:var(--mz-text);line-height:1.25;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.ae-mz-tile-sub{font-size:0.78rem;color:var(--mz-muted);line-height:1.3;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',

      /* Smart Tasbeeh Bottom Bar - Strictly Single Row <= 58px at 390px */
      '.ae-mz-tb-actions{display:grid;grid-template-columns:auto auto 1fr auto;gap:6px;width:100%;align-items:center;}',
      '.ae-mz-tb-actions .ae-mz-btn{white-space:nowrap;padding:8px 10px;font-size:0.82rem;min-width:0;gap:4px;min-height:48px;max-height:54px;}',
      '@media (max-width:360px){.ae-mz-tb-actions{gap:4px;}.ae-mz-tb-actions .ae-mz-btn{padding:8px 6px;font-size:0.76rem;}}',

      '.ae-mz-card{background:var(--mz-card);border:1px solid var(--mz-border);border-radius:18px;padding:15px;margin-bottom:12px;box-shadow:var(--mz-shadow);transition:border-color 0.2s ease,box-shadow 0.2s ease;}',
      '.ae-mz-card.is-playing{border-color:var(--mz-gold);box-shadow:0 0 0 2px rgba(212,162,76,0.34),var(--mz-shadow);}',
      '.ae-mz-card.is-highlighted{border-color:var(--mz-emerald);box-shadow:0 0 0 2px rgba(12,74,56,0.3);}',
      '.ae-mz-tabs{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;margin-bottom:12px;-webkit-overflow-scrolling:touch;}',
      '.ae-mz-tabs.ae-mz-tabs-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;overflow:visible;padding-bottom:0;}',
      '.ae-mz-tabs.ae-mz-tabs-3 .ae-mz-tab{padding:8px 6px;font-size:0.82rem;min-width:0;text-align:center;overflow:hidden;text-overflow:ellipsis;}',
      '.ae-mz-tab{min-height:48px;padding:8px 14px;border-radius:12px;border:1px solid var(--mz-border);background:var(--mz-card);color:var(--mz-text);font-size:0.86rem;font-weight:600;cursor:pointer;white-space:nowrap;flex:0 0 auto;}',
      '.ae-mz-tab.active{background:var(--mz-emerald);color:#fff;border-color:var(--mz-emerald);}',
      '.ae-mz-btn{min-height:48px;padding:9px 14px;border-radius:13px;border:1px solid var(--mz-border);background:var(--mz-card-2);color:var(--mz-text);font-size:0.88rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;text-align:center;}',
      '.ae-mz-btn-sm{min-height:40px;padding:6px 11px;font-size:0.8rem;border-radius:11px;}',
      '.ae-mz-btn-primary{background:var(--mz-emerald);color:#fff;border-color:var(--mz-emerald);}',
      '.ae-mz-btn-gold{background:var(--mz-gold);color:var(--accent-text,#fff);border-color:var(--mz-gold);}',
      '.ae-mz-btn-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.ae-mz-pill-row{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;}',
      '.ae-mz-pill{min-height:48px;min-width:52px;padding:8px 13px;border-radius:999px;border:1px solid var(--mz-border);background:var(--mz-card-2);color:var(--mz-text);font-size:0.86rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;}',
      '.ae-mz-pill.active{background:var(--mz-gold);color:var(--accent-text,#fff);border-color:var(--mz-gold);}',

      /* Muraqaba OLED Sanctuary + Eclipse Halo + Lataif Chest SVG */
      '.ae-mz-oled{position:relative;overflow:hidden;background:radial-gradient(circle at 50% 34%,#142c23 0%,#09130f 62%,#040806 100%);color:#F5EFE2;border-radius:24px;padding:18px 14px 20px;margin-bottom:14px;border:1px solid rgba(229,184,99,0.34);text-align:center;box-shadow:0 16px 38px rgba(0,0,0,0.42);}',
      '.ae-mz-oled.mz-oled-sanctuary{background-image:radial-gradient(circle at 50% 30%,rgba(20,52,40,0.78) 0%,rgba(6,14,11,0.94) 68%,rgba(3,7,5,0.98) 100%),url("art/nafi/card_night.webp");background-size:cover;background-position:center;}',
      '.ae-mz-oled-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;}',
      '.ae-mz-chime-btn{min-height:40px;padding:6px 12px;border-radius:999px;border:1px solid rgba(229,184,99,0.34);background:rgba(255,255,255,0.08);color:#F3E6C8;font-size:0.78rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;}',
      '.ae-mz-chime-btn.on{background:rgba(229,184,99,0.22);color:#FDE7AD;border-color:#E5B863;}',
      '.ae-mz-halo-wrap{position:relative;width:min(238px,70vw);height:min(238px,70vw);margin:8px auto 10px;display:flex;align-items:center;justify-content:center;}',
      '.ae-mz-halo-wrap::after{content:"";position:absolute;inset:10px;border-radius:50%;box-shadow:0 0 38px rgba(229,184,99,0.22),inset 0 0 28px rgba(229,184,99,0.14);pointer-events:none;}',
      '.ae-mz-halo-wrap.running::before{content:"";position:absolute;inset:-10px;border-radius:50%;background:radial-gradient(circle,rgba(229,184,99,0.26) 0%,rgba(22,114,85,0.16) 52%,transparent 76%);animation:aeMzBreathe 4.8s ease-in-out infinite;pointer-events:none;}',
      '@keyframes aeMzBreathe{0%,100%{transform:scale(0.94);opacity:0.52;}50%{transform:scale(1.07);opacity:1;}}',
      '.ae-mz-halo-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;}',
      '.ae-mz-timer-digits{font-size:clamp(1.7rem,6.8vw,2.35rem);font-weight:700;letter-spacing:0.03em;color:#FAF4E6;line-height:1.1;font-variant-numeric:tabular-nums;}',
      '.ae-mz-timer-sub{font-size:0.78rem;color:#E5B863;margin-top:5px;line-height:1.3;}',
      '.ae-mz-lataif-box{display:flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap;margin:0 auto 12px;padding:12px;border-radius:18px;background:rgba(255,255,255,0.035);border:1px solid rgba(229,184,99,0.22);}',
      '.ae-mz-lataif-stage{position:relative;width:100%;max-width:240px;aspect-ratio:3/4;border-radius:16px;overflow:hidden;background:#0b1e18;border:1px solid rgba(229,184,99,0.38);box-shadow:0 12px 28px rgba(0,0,0,0.44),inset 0 0 0 1px rgba(229,184,99,0.12);flex:0 0 auto;direction:ltr;}',
      '.ae-mz-lataif-img{width:100%;height:100%;object-fit:cover;display:block;user-select:none;pointer-events:none;}',
      '.ae-mz-lataif-pt{position:absolute;transform:translate(-50%,-50%);width:22px;height:22px;padding:0;border-radius:50%;border:1.5px solid var(--lf-ring,rgba(255,255,255,0.7));background:radial-gradient(circle at 34% 28%,rgba(255,255,255,0.3) 0%,transparent 54%),var(--lf-c);color:var(--lf-tc);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;transition:transform 0.22s cubic-bezier(0.22,1,0.36,1),box-shadow 0.22s ease,border-color 0.22s ease;box-shadow:0 0 10px 2px var(--lf-glow),0 2px 5px rgba(0,0,0,0.42);-webkit-tap-highlight-color:transparent;}',
      '.ae-mz-lataif-pt:hover{transform:translate(-50%,-50%) scale(1.16);z-index:5;}',
      '.ae-mz-lataif-pt:focus-visible{outline:2px solid #E5B863;outline-offset:3px;z-index:7;}',
      '.ae-mz-lataif-pt.active{transform:translate(-50%,-50%) scale(1.28);z-index:6;box-shadow:0 0 0 1.8px rgba(229,184,99,0.92),0 0 16px 5px var(--lf-glow),0 3px 10px rgba(0,0,0,0.55);}',
      '.ae-mz-lataif-pt.active::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:1.8px solid var(--lf-ring-active,var(--lf-c));box-shadow:0 0 10px var(--lf-glow);animation:aeMzLatifaPulse 2.2s ease-out infinite;pointer-events:none;}',
      '@keyframes aeMzLatifaPulse{0%{transform:scale(0.86);opacity:0.95;}70%{transform:scale(1.34);opacity:0.18;}100%{transform:scale(1.46);opacity:0;}}',
      '.ae-mz-lataif-pt-ar{font-family:"AlQuran Neo v5x1",serif !important;font-weight:400 !important;font-size:10px !important;line-height:1 !important;direction:rtl;unicode-bidi:isolate;color:var(--lf-tc);display:block;transform:translateY(-0.5px);pointer-events:none;white-space:nowrap;}',
      '.ae-mz-lataif-badge{position:absolute;top:-5px;right:-5px;width:12px;height:12px;border-radius:50%;background:#0b1e18;color:#FCE3A0;border:1px solid #E5B863;font-family:system-ui,-apple-system,sans-serif;font-size:7.5px;font-weight:800;line-height:1;display:none;align-items:center;justify-content:center;pointer-events:none;box-shadow:0 1px 4px rgba(0,0,0,0.65);}',
      '.ae-mz-lataif-pt.active .ae-mz-lataif-badge{display:flex;}',
      '.ae-mz-lataif-info{flex:1 1 200px;text-align:start;min-width:0;display:flex;flex-direction:column;gap:5px;width:100%;}',
      '.ae-mz-lataif-info-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.ae-mz-lataif-info-head{display:flex;align-items:center;gap:7px;min-width:0;flex:1 1 auto;}',
      '.ae-mz-lataif-num{width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:800;flex:0 0 22px;box-shadow:0 1px 4px rgba(0,0,0,0.35);}',
      '.ae-mz-lataif-swatch{width:10px;height:10px;border-radius:50%;flex:0 0 10px;display:inline-block;}',
      '.ae-mz-lataif-title{font-size:0.78rem;color:#E5B863;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;line-height:1.35;}',
      '.ae-mz-lataif-title.ae-ur{text-transform:none;letter-spacing:0;font-size:1.05rem;line-height:1.65;}',
      '.ae-mz-lataif-info-ar{font-size:1.32rem !important;line-height:1.4 !important;color:#FAF4E6;margin:0;flex:0 0 auto;}',
      '.ae-mz-lataif-hint{font-size:0.84rem;color:#E2DDD0;margin:0;line-height:1.5;}',
      '.ae-mz-lataif-hint.ae-ur{font-size:1.02rem;line-height:1.85;}',
      '.ae-mz-lataif-pills{justify-content:center;gap:6px;margin:0 0 2px;}',
      '.ae-mz-lataif-pills .ae-mz-pill{min-height:40px;min-width:0;padding:6px 11px;font-size:0.8rem;gap:6px;}',
      '.ae-mz-pill-dot{width:9px;height:9px;border-radius:50%;flex:0 0 9px;display:inline-block;box-shadow:0 0 0 1px rgba(255,255,255,0.45);}',
      '.ae-mz-pill.active .ae-mz-pill-dot{box-shadow:0 0 0 1.5px rgba(10,18,15,0.65);}',
      '.ae-mz-pill-num{font-weight:800;opacity:0.84;font-size:0.74rem;}',
      '@media (max-width:640px){.ae-mz-lataif-stage{max-width:210px;}.ae-mz-lataif-pt{width:20px;height:20px;}.ae-mz-lataif-pt-ar{font-size:9.2px !important;}}',
      '.ae-mz-oled .ae-ar{font-size:clamp(1.1rem,4vw,1.35rem) !important;line-height:1.6 !important;}',
      '.ae-mz-oled .ae-mz-pill{background:rgba(255,255,255,0.08);color:#EFE8D8;border-color:rgba(229,184,99,0.28);}',
      '.ae-mz-oled .ae-mz-pill.active{background:#E5B863;color:#0A120F;border-color:#E5B863;}',
      '.ae-mz-oled .ae-mz-btn{background:rgba(255,255,255,0.10);color:#F5EFE2;border-color:rgba(229,184,99,0.28);}',
      '.ae-mz-oled .ae-mz-btn-primary{background:#167255;color:#FFFFFF;border-color:#167255;}',
      '.ae-mz-oled .ae-mz-btn-gold{background:#E5B863;color:#0A120F;border-color:#E5B863;}',

      /* Collapsible Tafseer & Beginner Guide */
      '.ae-mz-details{margin-top:10px;border:1px solid var(--mz-border);border-radius:13px;background:var(--mz-card-2);overflow:hidden;}',
      '.ae-mz-details summary{list-style:none;min-height:44px;padding:10px 13px;font-size:0.84rem;font-weight:700;color:var(--mz-gold);cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.ae-mz-details summary::-webkit-details-marker{display:none;}',
      '.ae-mz-details-body{padding:0 13px 12px;font-size:0.84rem;color:var(--mz-text);line-height:1.58;white-space:pre-line;border-top:1px solid var(--mz-border);padding-top:10px;}',

      /* 7-Day Strip + 30-Day Heatmap + Per-Practice Bars */
      '.ae-mz-week{display:flex;justify-content:space-between;gap:5px;margin:12px 0;}',
      '.ae-mz-day{flex:1 1 0;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;}',
      '.ae-mz-day-dot{width:28px;height:28px;border-radius:50%;border:1.5px solid var(--mz-border);background:var(--mz-card-2);display:flex;align-items:center;justify-content:center;font-size:0.72rem;font-weight:700;color:var(--mz-muted);}',
      '.ae-mz-day-dot.partial{background:var(--accent-soft,rgba(184,138,54,0.22));border-color:var(--mz-gold);color:var(--mz-text);}',
      '.ae-mz-day-dot.full{background:var(--mz-emerald);border-color:var(--mz-emerald);color:#fff;}',
      '.ae-mz-day-dot.today{box-shadow:0 0 0 2px var(--mz-gold);}',
      '.ae-mz-day-lbl{font-size:0.72rem;color:var(--mz-muted);font-weight:600;}',
      '.ae-mz-heatmap{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:5px;margin:10px 0 6px;}',
      '.ae-mz-hcell{aspect-ratio:1/1;border-radius:6px;border:1px solid var(--mz-border);background:var(--mz-card-2);display:flex;align-items:center;justify-content:center;font-size:0.66rem;font-weight:700;color:var(--mz-muted);}',
      '.ae-mz-hcell.lvl1{background:rgba(184,138,54,0.22);border-color:rgba(184,138,54,0.45);color:var(--mz-text);}',
      '.ae-mz-hcell.lvl2{background:rgba(12,74,56,0.34);border-color:rgba(12,74,56,0.5);color:var(--mz-text);}',
      '.ae-mz-hcell.lvl3{background:var(--mz-emerald);border-color:var(--mz-emerald);color:#fff;}',
      '.ae-mz-hcell.today{box-shadow:0 0 0 2px var(--mz-gold);}',
      '.ae-mz-bar-row{margin-bottom:9px;}',
      '.ae-mz-bar-track{height:8px;border-radius:999px;background:var(--mz-card-2);border:1px solid var(--mz-border);overflow:hidden;margin-top:4px;}',
      '.ae-mz-bar-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,var(--mz-emerald),var(--mz-gold));}',

      /* Vertical Golden Chain Timeline (41 Golden Links) */
      '.ae-mz-chain{position:relative;padding-inline-start:26px;margin:8px 0 2px;}',
      '.ae-mz-chain::before{content:"";position:absolute;top:14px;bottom:14px;inset-inline-start:11px;width:2px;background:linear-gradient(180deg,#E5B863,var(--mz-emerald),#E5B863);}',
      '.ae-mz-chain-item{position:relative;padding:8px 10px 10px 12px;margin-bottom:8px;border-radius:12px;background:var(--mz-card-2);border:1px solid var(--mz-border);}',
      '.ae-mz-chain-node{position:absolute;top:10px;inset-inline-start:-26px;width:22px;height:22px;border-radius:50%;background:var(--mz-gold);color:#fff;font-size:0.68rem;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 3px var(--mz-card);}',
      '.ae-mz-chain-item.first{border-color:var(--mz-gold);background:var(--accent-soft,rgba(184,138,54,0.14));}',
      '.ae-mz-chain-item.first .ae-mz-chain-node{background:var(--mz-emerald);}',

      '.ae-mz-ar-box{font-size:clamp(1.45rem,5vw,1.8rem);text-align:right;color:var(--mz-text);padding:10px 0 8px;overflow-wrap:break-word;word-break:break-word;}',
      '.ae-mz-ur-verse{font-size:1.3rem;text-align:right;color:var(--mz-text);padding:8px 0;white-space:pre-line;direction:rtl;}',
      '.ae-mz-tr{font-size:0.86rem;color:var(--mz-gold);font-style:italic;margin:4px 0 6px;line-height:1.5;}',
      '.ae-mz-en{font-size:0.9rem;color:var(--mz-text);margin:4px 0;line-height:1.55;}',
      '.ae-mz-ur-text{font-size:1.06rem;color:var(--mz-muted);text-align:right;margin:6px 0;direction:rtl;}',
      '.ae-mz-ref{font-size:0.78rem;color:var(--mz-muted);margin-top:6px;line-height:1.4;}',

      /* Smart Tasbeeh Eyes-Free Sanctuary Zone */
      '.ae-mz-tasbeeh-stage{display:flex;flex-direction:column;align-items:center;gap:10px;}',
      '.ae-mz-select{width:100%;min-height:48px;padding:10px 12px;border-radius:14px;border:1px solid var(--mz-border);background:var(--mz-card);color:var(--mz-text);font-size:0.92rem;font-weight:600;}',
      '.ae-mz-tasbeeh-zone{width:100%;padding:14px 10px 12px;border-radius:22px;border:1px dashed var(--mz-border);background:radial-gradient(circle at 50% 45%,var(--accent-soft,rgba(184,138,54,0.09)) 0%,transparent 72%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent;}',
      '.ae-mz-bead-btn{position:relative;width:min(270px,74vw);height:min(270px,74vw);min-width:214px;min-height:214px;border-radius:50%;border:2px solid var(--mz-border);background:radial-gradient(circle at 35% 30%,var(--mz-card) 0%,var(--mz-card-2) 72%);box-shadow:0 14px 32px rgba(14,35,26,0.16),inset 0 2px 8px rgba(255,255,255,0.22);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent;transition:transform 0.08s ease;padding:16px;}',
      '.ae-mz-bead-btn:active,.ae-mz-bead-btn.pulse{transform:scale(0.96);}',
      '.ae-mz-bead-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;}',
      '.ae-mz-bead-round{font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;padding:2px 9px;border-radius:999px;background:var(--accent-soft,rgba(184,138,54,0.16));color:var(--mz-gold);margin-bottom:3px;}',
      '.ae-mz-bead-count{font-size:clamp(2.1rem,9vw,2.75rem);font-weight:800;color:var(--mz-text);line-height:1.05;font-variant-numeric:tabular-nums;}',
      '.ae-mz-bead-target{font-size:0.92rem;color:var(--mz-gold);font-weight:700;margin-top:3px;}',
      '.ae-mz-bead-hint{font-size:0.74rem;color:var(--mz-muted);margin-top:6px;text-align:center;max-width:176px;line-height:1.3;}',

      '.ae-mz-rep-pill{min-height:48px;min-width:104px;padding:8px 14px;border-radius:999px;border:1.5px solid var(--mz-gold);background:var(--accent-soft,rgba(184,138,54,0.12));color:var(--mz-text);font-size:0.9rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;}',
      '.ae-mz-rep-pill.done{background:var(--mz-emerald);border-color:var(--mz-emerald);color:#FFFFFF;}',
      '.ae-mz-check-row{display:flex;align-items:flex-start;gap:12px;min-height:48px;padding:10px 0;border-bottom:1px solid var(--mz-border);}',
      '.ae-mz-check-row:last-child{border-bottom:none;}',
      '.ae-mz-checkbox{width:30px;height:30px;min-width:30px;min-height:30px;border-radius:8px;border:2px solid var(--mz-gold);background:transparent;color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;margin-top:2px;padding:0;}',
      '.ae-mz-checkbox.checked{background:var(--mz-emerald);border-color:var(--mz-emerald);}',
      '.ae-mz-pin-dots{display:flex;justify-content:center;gap:14px;margin:18px 0;}',
      '.ae-mz-pin-dot{width:16px;height:16px;border-radius:50%;border:2px solid var(--mz-gold);background:transparent;}',
      '.ae-mz-pin-dot.filled{background:var(--mz-gold);}',
      '.ae-mz-keypad{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;max-width:260px;margin:0 auto;}',
      '.ae-mz-key{min-height:54px;border-radius:14px;border:1px solid var(--mz-border);background:var(--mz-card-2);color:var(--mz-text);font-size:1.25rem;font-weight:700;cursor:pointer;}',
      '.ae-mz-input,.ae-mz-textarea{width:100%;min-height:48px;padding:10px 12px;border-radius:12px;border:1px solid var(--mz-border);background:var(--mz-card-2);color:var(--mz-text);font-size:0.94rem;font-family:inherit;}',
      '.ae-mz-textarea{min-height:100px;resize:vertical;line-height:1.5;}',
      '.ae-mz-names-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:10px;}',
      '.ae-mz-name-card{min-height:112px;padding:12px 8px;border-radius:16px;border:1px solid var(--mz-border);background:var(--mz-card);color:var(--mz-text);text-align:center;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;}',
      '.ae-mz-name-card .ae-ar{font-size:clamp(1.25rem,5vw,1.6rem) !important;line-height:1.7 !important;}',
      '.ae-mz-quiz-opt{width:100%;min-height:50px;padding:10px 14px;border-radius:14px;border:1.5px solid var(--mz-border);background:var(--mz-card-2);color:var(--mz-text);font-size:0.92rem;font-weight:600;cursor:pointer;text-align:start;display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.ae-mz-quiz-opt.correct{background:var(--mz-emerald);border-color:var(--mz-emerald);color:#fff;}',
      '.ae-mz-quiz-opt.wrong{background:rgba(159,18,57,0.14);border-color:var(--danger,#9f1239);color:var(--danger,#9f1239);}',
      '.ae-mz-sheet-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--mz-border);min-height:52px;}',
      '.ae-mz-sheet-row:last-child{border-bottom:none;}',
      '.ae-mz-toggle{min-width:64px;min-height:48px;padding:0 14px;border-radius:999px;border:1px solid var(--mz-border);background:var(--mz-card-2);color:var(--mz-text);font-weight:700;cursor:pointer;}',
      '.ae-mz-toggle.on{background:var(--mz-emerald);color:#fff;border-color:var(--mz-emerald);}',

      'html.senior-mode .ae-mz-tile,html.senior-mode .ae-mz-card{border:2px solid var(--mz-gold);}',
      'html.senior-mode .ae-mz-tile{padding:14px 10px;min-height:130px;}',
      'html.senior-mode .ae-mz-tile-title,html.senior-mode .ae-mz-tile-sub{white-space:normal;overflow-wrap:break-word;}',
      'html.senior-mode .ae-mz-tb-actions{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}',
      'html.senior-mode .ae-mz-tb-actions .ae-mz-btn{padding:8px 6px;font-size:0.76rem;}',

      /* Desktop Split Studios: Muraqaba & Smart Tasbeeh */
      '.ae-mz-muraqaba-deck{display:flex;flex-direction:column;gap:0;}',
      '.ae-mz-muraqaba-main,.ae-mz-muraqaba-side{min-width:0;}',
      '.ae-mz-oled-side{background:radial-gradient(circle at 30% 20%,#142c23 0%,#09130f 75%);color:#F5EFE2;border-radius:20px;padding:14px;margin-bottom:12px;border:1px solid rgba(229,184,99,0.30);box-shadow:var(--mz-shadow);}',
      '.ae-mz-oled-side .ae-mz-pill{background:rgba(255,255,255,0.08);color:#EFE8D8;border-color:rgba(229,184,99,0.28);}',
      '.ae-mz-oled-side .ae-mz-pill.active{background:#E5B863;color:#0A120F;border-color:#E5B863;}',
      '.ae-mz-tb-deck{width:100%;display:flex;flex-direction:column;gap:10px;}',
      '.ae-mz-tb-ring-col,.ae-mz-tb-info-col{display:contents;}',
      '.ae-mz-tb-kbd-hint{display:none;}',
      '@media (min-width:960px){' +
        '.ae-mz-muraqaba-deck{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:18px;align-items:start;}' +
        '.ae-mz-muraqaba-main{position:sticky;top:calc(var(--topbar-h,56px) + 18px);}' +
        '.ae-mz-muraqaba-main .ae-mz-oled{margin-bottom:0;}' +
        '.ae-mz-halo-wrap{width:270px;height:270px;}' +
        '.ae-mz-tb-deck{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:18px;align-items:start;}' +
        '.ae-mz-tb-ring-col{display:flex;flex-direction:column;gap:12px;min-width:0;position:sticky;top:calc(var(--topbar-h,56px) + 18px);order:1;}' +
        '.ae-mz-tb-info-col{display:flex;flex-direction:column;gap:12px;min-width:0;order:2;}' +
        '.ae-mz-bead-btn{width:300px;height:300px;}' +
        '.ae-mz-tb-kbd-hint{display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:0.76rem;color:var(--mz-muted);}' +
        '.ae-mz-tb-kbd-hint kbd{padding:2px 7px;border-radius:6px;border:1px solid var(--mz-border);background:var(--mz-card-2);font-family:ui-monospace,monospace;font-size:0.72rem;color:var(--mz-text);}' +
      '}',
      /* Ma'mulat Card (PDF) Feature Tile & Offline High-Res Viewer */
      '.ae-mz-feature-tile{width:100%;min-height:76px;padding:13px 15px;margin-bottom:14px;border-radius:16px;border:1px solid var(--mz-border);background:var(--mz-card);color:var(--mz-text);display:flex;align-items:center;gap:12px;text-align:start;cursor:pointer;box-shadow:var(--mz-shadow);transition:transform 0.15s ease,border-color 0.15s ease,box-shadow 0.15s ease;}',
      '.ae-mz-feature-tile:hover{border-color:var(--mz-gold);box-shadow:var(--shadow-md,0 8px 24px rgba(48,32,6,0.1));transform:translateY(-1px);}',
      '.ae-mz-feature-tile:active{transform:scale(0.99);}',
      '.ae-mz-feature-copy{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:2px;}',
      '.ae-mz-feature-title{font-size:0.96rem;font-weight:700;color:var(--mz-text);line-height:1.3;overflow-wrap:break-word;}',
      '.ae-mz-feature-sub{font-size:0.8rem;color:var(--mz-muted);line-height:1.35;overflow-wrap:break-word;}',
      '.ae-mz-feature-badge{padding:4px 9px;border-radius:999px;background:var(--emerald-soft,rgba(12,74,56,0.12));color:var(--mz-emerald);border:1px solid var(--mz-border);font-size:0.72rem;font-weight:700;letter-spacing:0.04em;flex:0 0 auto;}',
      '[data-theme="dark-luxury"] .ae-mz-feature-badge{color:#8CE5C4;}',
      '[dir="rtl"] .ae-mz-feature-chev{transform:rotate(180deg);}',
      '.ae-mz-card-actions{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;}',
      '.ae-mz-card-actions a{text-decoration:none;flex:1 1 220px;}',
      '.ae-mz-card-actions a svg,.ae-mz-card-pager .ae-mz-btn svg{flex:0 0 auto;}',
      '.ae-mz-card-pills{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px;}',
      '@media (min-width:720px){.ae-mz-card-pills{grid-template-columns:repeat(4,minmax(0,1fr));}}',
      '.ae-mz-card-pill{min-height:46px;padding:8px 10px;border-radius:13px;border:1px solid var(--mz-border);background:var(--mz-card);color:var(--mz-text);font-size:0.82rem;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.35;transition:border-color 0.15s ease,background 0.15s ease;}',
      '.ae-mz-card-pill.ae-ur{font-size:0.96rem;line-height:1.65;}',
      '.ae-mz-card-pill.active{background:var(--mz-emerald);color:#fff;border-color:var(--mz-emerald);}',
      '.ae-mz-card-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;}',
      '.ae-mz-card-zoom{display:inline-flex;align-items:center;gap:6px;}',
      '.ae-mz-card-zoom .ae-mz-pill{min-height:40px;min-width:48px;padding:5px 11px;font-size:0.8rem;}',
      '.ae-mz-card-viewport{width:100%;border-radius:14px;border:1px solid var(--mz-border);background:#ffffff;overflow:hidden;position:relative;}',
      '.ae-mz-card-viewport.is-zoomed{overflow:auto;-webkit-overflow-scrolling:touch;max-height:74vh;cursor:grab;}',
      '.ae-mz-card-viewport.is-zoomed.is-dragging{cursor:grabbing;user-select:none;}',
      '.ae-mz-card-img{display:block;width:100%;max-width:100%;height:auto;border-radius:12px;user-select:none;-webkit-user-drag:none;}',
      '.ae-mz-card-img.is-zoomed{max-width:none !important;border-radius:0;}',
      '.ae-mz-card-pager{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;}',
      '.ae-mz-card-pager .ae-mz-btn{min-height:44px;padding:7px 13px;font-size:0.84rem;}',
      '.ae-mz-card-pager .ae-mz-btn:disabled{opacity:0.45;cursor:not-allowed;}',

      '@media print{body *{visibility:hidden !important;}#ae-mz-print-area,#ae-mz-print-area *{visibility:visible !important;}#ae-mz-print-area{position:fixed;inset:0;width:100%;padding:18mm;background:#fff !important;color:#000 !important;z-index:99999;}}'
    ].join('\n');

    var st = document.createElement('style');
    st.id = 'ae-mz-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ------------------------------------------------------------------------
     Shared UI Builders (Week Strip, Topic Toolbar, Topic Cards w/ Audio & Tafseer)
     ------------------------------------------------------------------------ */
  function buildWeekStripHTML() {
    var days = getLast7Days();
    return '<div class="ae-mz-week" aria-label="' + esc(L('7-day consistency', 'سات دن کی استقامت')) + '">' +
      days.map(function (d) {
        var cls = 'ae-mz-day-dot' + (d.done >= 5 ? ' full' : (d.done > 0 ? ' partial' : '')) + (d.isToday ? ' today' : '');
        return '<div class="ae-mz-day">' +
          '<div class="' + cls + '" title="' + esc(d.key + ': ' + d.done + '/6') + '">' + (d.done > 0 ? d.done : '') + '</div>' +
          '<span class="ae-mz-day-lbl' + (isUr() ? ' ae-ur' : '') + '">' + esc(d.label) + '</span>' +
          '</div>';
      }).join('') +
      '</div>';
  }

  function getPlayableTopicEntries(topic, slug) {
    var verses = (topic && Array.isArray(topic.verses)) ? topic.verses : [];
    var list = [];
    for (var i = 0; i < verses.length; i++) {
      var v = verses[i];
      var key = slug + '_' + (v.index != null ? v.index : i);
      var url = resolveLocalAudio(v.arabic, v.audio_url, v.audio_fallback);
      if (url) {
        list.push({
          key: key,
          url: url,
          label: cleanText(v.surah_name || v.title || (getTopicTitle(topic, slug) + ' #' + (i + 1)))
        });
      }
    }
    return list;
  }

  function buildTopicControlsHTML(topic, slug, recitationOnly) {
    var playable = getPlayableTopicEntries(topic, slug);
    var isSeqHere = seqState.active && seqState.items.length && seqState.items[0].key.indexOf(slug + '_') === 0;
    return '<div class="ae-mz-btn-row" style="justify-content:space-between;margin-top:10px;">' +
      (playable.length
        ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm ' + (isSeqHere ? 'ae-mz-btn-gold' : 'ae-mz-btn-primary') + '" data-topic-playall="' + esc(slug) + '">' +
            (isSeqHere ? SVG.stop : SVG.play) + ' <span>' +
            esc(isSeqHere
              ? L('Stop Sequence (' + (seqState.index + 1) + '/' + seqState.items.length + ')', 'تلاوت روکیں (' + (seqState.index + 1) + '/' + seqState.items.length + ')')
              : L('Play All (' + playable.length + ')', 'سب سنیں (' + playable.length + ')')) +
            '</span></button>'
        : '') +
      '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (recitationOnly ? ' ae-mz-btn-gold' : '') + '" data-topic-recite-toggle="1" aria-pressed="' + (recitationOnly ? 'true' : 'false') + '">' +
        SVG.eye + ' <span>' + esc(recitationOnly ? L('Show Translations', 'ترجمہ دکھائیں') : L('Recitation Mode', 'صرف تلاوت')) + '</span>' +
      '</button>' +
    '</div>';
  }

  function getKhatmStepTarget(v, slug, idx) {
    if (v && v.repeat && Number(v.repeat) > 0) return Number(v.repeat);
    if (slug === 'khatmat-sharifah') return idx === 0 ? 11 : 100;
    return 1;
  }

  function buildTopicCardsHTML(topic, slug, options) {
    var opts = options || {};
    var verses = (topic && Array.isArray(topic.verses)) ? topic.verses : [];
    var m = ensureState().mamulat;
    var checks = m.khatmChecks;
    var khatmCounts = m.khatmCounts || {};
    var filter = (opts.filter || '').trim().toLowerCase();
    var reciteOnly = !!opts.recitationOnly;
    var activeSeqKey = (seqState.active && seqState.items[seqState.index]) ? seqState.items[seqState.index].key : '';

    var filtered = verses.filter(function (v) {
      if (!filter) return true;
      var hay = [v.title, v.surah_name, v.arabic, v.translation_en, v.english, v.translation_ur, v.urdu, v.transliteration, v.note, v.tafseer, v.virtue].join(' ').toLowerCase();
      return hay.indexOf(filter) !== -1;
    });

    if (!filtered.length) {
      return '<div class="ae-mz-card"><p class="ae-mz-en">' + esc(L('No matching entries found.', 'کوئی مطابق نتیجہ نہیں ملا۔')) + '</p></div>';
    }

    return filtered.map(function (v, idx) {
      var origIdx = (v.index != null ? v.index : idx);
      var vKey = slug + '_' + origIdx;
      var isDone = !!checks[vKey];
      var rep = opts.inlineCounter ? getKhatmStepTarget(v, slug, idx) : (v.repeat && Number(v.repeat) > 1 ? Number(v.repeat) : 0);
      var stepCur = khatmCounts[vKey] || 0;
      var stepComplete = opts.inlineCounter && (stepCur >= rep || isDone);
      var isUrduVerse = v.lang === 'ur';
      var enTxt = cleanText(v.translation_en || v.english || '');
      var urTxt = cleanText(v.translation_ur || v.urdu || '');
      var trTxt = cleanText(v.transliteration || '');
      var titleTxt = cleanText(v.surah_name || v.title || ('#' + (idx + 1)));

      /* Combine scholarly tafseer / virtue / note without duplication */
      var scholarlyParts = [];
      var tafTxt = cleanText(v.tafseer || '');
      var virtTxt = cleanText(v.virtue || '');
      var noteTxt = cleanText(v.note || '');
      if (tafTxt) scholarlyParts.push(tafTxt);
      if (virtTxt && scholarlyParts.indexOf(virtTxt) === -1) scholarlyParts.push(virtTxt);
      if (noteTxt && scholarlyParts.indexOf(noteTxt) === -1) scholarlyParts.push(noteTxt);
      var scholarlyAll = scholarlyParts.join('\n\n');

      var audioUrl = resolveLocalAudio(v.arabic, v.audio_url, v.audio_fallback);
      var playingThis = (activeSeqKey === vKey) || isAudioPlayingUrl(audioUrl);

      return '<article class="ae-mz-card' + (playingThis ? ' is-playing' : '') + '" data-topic-item="' + esc(vKey) + '">' +
        '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:6px;">' +
          '<div style="display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;">' +
            (opts.showCheckbox
              ? '<button type="button" class="ae-mz-checkbox' + (isDone ? ' checked' : '') + '" data-khatm-check="' + esc(vKey) + '" aria-label="' + esc(L('Mark step complete', 'مرحلہ مکمل کریں')) + '">' + (isDone ? SVG.check : '') + '</button>'
              : '') +
            '<div style="min-width:0;flex:1;">' +
              '<div style="font-weight:700;font-size:0.94rem;color:var(--mz-text);overflow-wrap:break-word;" class="' + (/[\u0600-\u06FF]/.test(titleTxt) ? 'ae-ur' : '') + '">' + esc(titleTxt) + '</div>' +
              (v.ayah_display ? '<div style="font-size:0.78rem;color:var(--mz-muted);">' + escClean(v.ayah_display) + '</div>' : '') +
            '</div>' +
          '</div>' +
          (rep ? '<span style="padding:4px 10px;border-radius:999px;background:var(--accent-soft,rgba(184,138,54,0.16));color:var(--mz-gold);font-size:0.8rem;font-weight:700;white-space:nowrap;">' + rep + 'x</span>' : '') +
        '</div>' +

        (v.arabic
          ? (isUrduVerse
              ? '<div class="ae-mz-ur-verse ae-ur">' + esc(v.arabic) + '</div>'
              : '<div class="ae-mz-ar-box ae-ar" lang="ar" dir="rtl">' + esc(v.arabic) + '</div>')
          : '') +

        (!reciteOnly && opts.showTr !== false && trTxt ? '<div class="ae-mz-tr">' + esc(trTxt) + '</div>' : '') +
        (!reciteOnly && opts.showEn !== false && enTxt ? '<div class="ae-mz-en">' + esc(enTxt) + '</div>' : '') +
        (!reciteOnly && opts.showUr !== false && urTxt ? '<div class="ae-mz-ur-text ae-ur">' + esc(urTxt) + '</div>' : '') +

        (!reciteOnly && scholarlyAll
          ? '<details class="ae-mz-details">' +
              '<summary class="' + (isUr() ? 'ae-ur' : '') + '"><span>' + esc(L('Scholarly Note / Tafseer', 'تفسیر و علمی فوائد')) + '</span><span aria-hidden="true">▾</span></summary>' +
              '<div class="ae-mz-details-body' + (/[\u0600-\u06FF]/.test(scholarlyAll) ? ' ae-ur' : '') + '">' + esc(scholarlyAll) + '</div>' +
            '</details>'
          : '') +

        '<div class="ae-mz-btn-row" style="margin-top:10px;justify-content:space-between;">' +
          '<div class="ae-mz-btn-row">' +
            (opts.inlineCounter
              ? '<button type="button" class="ae-mz-rep-pill' + (stepComplete ? ' done' : '') + '" data-khatm-inc="' + esc(vKey) + '" data-khatm-max="' + rep + '" aria-label="' + esc(L('Increment step counter', 'مرحلہ گنیں')) + '">' +
                  (stepComplete ? (SVG.check + ' <span>' + esc(L('Done', 'مکمل')) + ' (' + rep + '/' + rep + ')</span>') : ('<span>+1 · ' + stepCur + ' / ' + rep + '</span>')) +
                '</button>' +
                (rep >= 50 && !stepComplete
                  ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm" data-khatm-inc10="' + esc(vKey) + '" data-khatm-max="' + rep + '">+10</button>'
                  : '')
              : '') +
            (audioUrl
              ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (playingThis ? ' ae-mz-btn-gold' : '') + '" data-play-verse="' + esc(vKey) + '" data-play-url="' + esc(audioUrl) + '" aria-label="' + esc(playingThis ? L('Stop audio', 'آواز بند کریں') : L('Play recitation', 'تلاوت سنیں')) + '">' +
                  (playingThis ? SVG.stop : SVG.play) + ' <span>' + esc(playingThis ? L('Stop', 'روکیں') : L('Play', 'سنیں')) + '</span>' +
                '</button>'
              : '') +
          '</div>' +
          '<div class="ae-mz-btn-row">' +
            '<button type="button" class="ae-mz-btn ae-mz-btn-sm" data-copy-verse="' + esc(vKey) + '" aria-label="' + esc(L('Copy text', 'کاپی کریں')) + '">' + SVG.copy + ' <span>' + esc(L('Copy', 'کاپی')) + '</span></button>' +
            (rep > 1
              ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm" data-open-tasbeeh-custom="' + esc(vKey) + '" data-tasbeeh-max="' + rep + '">' + SVG.tasbiyat + ' <span>' + esc(L('Smart Tasbeeh', 'سمارٹ تسبیح')) + '</span></button>'
              : '') +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function bindTopicCardActions(container, topic, slug, onCheckChange, onAudioUIUpdate) {
    if (!container) return;
    var verses = (topic && Array.isArray(topic.verses)) ? topic.verses : [];
    var byKey = {};
    verses.forEach(function (v, idx) {
      byKey[slug + '_' + (v.index != null ? v.index : idx)] = v;
    });

    container.addEventListener('click', function (ev) {
      var incBtn = ev.target.closest('[data-khatm-inc],[data-khatm-inc10]');
      if (incBtn) {
        var isTen = incBtn.hasAttribute('data-khatm-inc10');
        var kKey = incBtn.getAttribute(isTen ? 'data-khatm-inc10' : 'data-khatm-inc');
        var kMax = Math.max(1, Number(incBtn.getAttribute('data-khatm-max')) || 1);
        var m = ensureState().mamulat;
        var cur = m.khatmCounts[kKey] || 0;
        if (!isTen && cur >= kMax) {
          m.khatmCounts[kKey] = 0;
          m.khatmChecks[kKey] = false;
          haptic('light');
        } else {
          var nextVal = Math.min(kMax, cur + (isTen ? 10 : 1));
          m.khatmCounts[kKey] = nextVal;
          if (nextVal >= kMax) {
            m.khatmChecks[kKey] = true;
            haptic('success', true);
          } else {
            haptic('light');
          }
        }
        saveState();
        if (onCheckChange) onCheckChange(true);
        return;
      }

      var chk = ev.target.closest('[data-khatm-check]');
      if (chk) {
        var key = chk.getAttribute('data-khatm-check');
        var m2 = ensureState().mamulat;
        m2.khatmChecks[key] = !m2.khatmChecks[key];
        saveState();
        haptic('light');
        chk.classList.toggle('checked', !!m2.khatmChecks[key]);
        chk.innerHTML = m2.khatmChecks[key] ? SVG.check : '';
        if (onCheckChange) onCheckChange(false);
        return;
      }

      var playBtn = ev.target.closest('[data-play-verse]');
      if (playBtn) {
        var pKey = playBtn.getAttribute('data-play-verse');
        var pUrl = playBtn.getAttribute('data-play-url');
        var pv = byKey[pKey];
        var lbl = pv ? cleanText(pv.surah_name || pv.title || slug) : slug;
        toggleAudio(pUrl, lbl);
        if (onAudioUIUpdate) setTimeout(onAudioUIUpdate, 50);
        return;
      }

      var cp = ev.target.closest('[data-copy-verse]');
      if (cp) {
        var v = byKey[cp.getAttribute('data-copy-verse')];
        if (v) {
          var txt = [v.surah_name || v.title, v.arabic, v.translation_en || v.english, v.translation_ur || v.urdu].filter(Boolean).join('\n\n');
          copyStr(txt, 'Copied to clipboard', 'کاپی ہو گیا');
        }
        return;
      }

      var tb = ev.target.closest('[data-open-tasbeeh-custom]');
      if (tb) {
        var tKey = tb.getAttribute('data-open-tasbeeh-custom');
        var vt = byKey[tKey];
        if (vt) {
          var z = ensureState().zikr;
          z.presetId = 'custom';
          z.customTitle = cleanText(vt.surah_name || vt.title || 'Wazifa');
          z.customArabic = vt.arabic || '';
          z.customTarget = Number(tb.getAttribute('data-tasbeeh-max')) || Number(vt.repeat) || 100;
          z.target = z.customTarget;
          z.count = ensureState().mamulat.khatmCounts[tKey] || 0;
          saveState();
          AE.navigate('zikr-tasbeeh');
        }
      }
    });
  }

  /* ========================================================================
     PRODUCT 2: NAQSHBANDI MA'MULAT (PLATE 07)
     ======================================================================== */

  /* 1. Product Hub: 'mamulat' */
  function renderMamulatHub(root) {
    runCleanups();
    var m = ensureState().mamulat;
    var customHubTitle = (AE.state && AE.state.mamulatLabel && AE.state.mamulatLabel.trim()) ? AE.state.mamulatLabel.trim() : "Naqshbandi Ma'mulat";
    setBar(customHubTitle, 'معمولاتِ نقشبندیہ', 'mamulat', { showSearch: true });

    var doneCount = countTodayDone();
    var pct = Math.round((doneCount / 6) * 100);
    var r = 24;
    var circ = 2 * Math.PI * r;
    var dash = circ * (1 - pct / 100);

    var tiles = [
      { key: 'muraqaba', view: 'mamulat-muraqaba', icon: icon('muraqaba'), tEn: 'Muraqaba', tUr: 'مراقبہ', sEn: 'Silent Contemplation', sUr: 'خاموش حضوری و ذکرِ قلب' },
      { key: 'tasbiyat', view: 'mamulat-tasbiyat', icon: icon('tasbiyat'), tEn: 'Tasbiyat', tUr: 'تسبیحات', sEn: 'Awrad & Khatmat', sUr: 'اوراد اور ختمِ خواجگان' },
      { key: 'tilawat', view: 'mamulat-tilawat', icon: icon('tilawat'), tEn: 'Tilawat', tUr: 'تلاوتِ قرآن', sEn: "Daily Qur'an Portion", sUr: 'مسنون و معمول سورتیں' },
      { key: 'wuquf', view: 'mamulat-wuquf', icon: icon('wuquf'), tEn: 'Wuquf-e-Qalbi', tUr: 'وقوفِ قلبی', sEn: 'Heart Awareness', sUr: 'ہر لمحہ دل کی بیداری' },
      { key: 'rabt', view: 'mamulat-rabt', icon: icon('rabt'), tEn: 'Rabt-e-Shaikh', tUr: 'ربطِ شیخ', sEn: 'Silsilah & Shajrah', sUr: 'سلسلۂ عالیہ و شجرۂ طیبہ' },
      { key: 'report', view: 'mamulat-report', icon: icon('report'), tEn: 'My Report', tUr: 'میری رپورٹ', sEn: 'Private Muhasabah', sUr: 'نجی محاسبہ اور روزنامچہ' }
    ];

    root.innerHTML =
      '<div class="ae-mz-wrap">' +
        '<section class="ae-mz-banner ae-mz-art-hero" style="background-image:url(\'art/nafi/hero_emerald.webp\');" aria-label="' + esc(L('Daily Istiqamah Progress', 'روزانہ استقامت')) + '">' +
          '<div class="ae-mz-banner-top">' +
            '<div class="ae-mz-ring-box">' +
              '<svg width="62" height="62" viewBox="0 0 60 60" style="transform:rotate(-90deg)">' +
                '<circle cx="30" cy="30" r="' + r + '" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="5.5"/>' +
                '<circle cx="30" cy="30" r="' + r + '" fill="none" stroke="#E5B863" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dash.toFixed(1) + '"/>' +
              '</svg>' +
              '<span class="ae-mz-ring-num">' + doneCount + '/6</span>' +
            '</div>' +
            '<div class="ae-mz-banner-body">' +
              '<h2 class="ae-mz-banner-title' + (isUr() ? ' ae-ur' : '') + '">' +
                esc(L(doneCount + ' of 6 Today · Steady Istiqamah', 'آج ' + doneCount + ' از 6 مکمل · پُرسکون استقامت')) +
              '</h2>' +
              '<p class="ae-mz-banner-sub' + (isUr() ? ' ae-ur' : '') + '">' +
                esc(L('Gentle daily devotion without pressure.', 'بغیر کسی دباؤ کے نرم اور مستقل روحانی معمول۔')) +
              '</p>' +
            '</div>' +
          '</div>' +
          '<div class="ae-mz-banner-foot">' +
            (m.restPause
              ? '<span class="ae-mz-pause-badge' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Pause Active · No Streak Pressure', 'وقفہ فعال · کوئی دباؤ نہیں')) + '</span>'
              : '<span style="font-size:0.78rem;color:rgba(247,240,224,0.84);display:inline-flex;align-items:center;gap:4px;">' + SVG.lock + ' ' + esc(L('Private · On-Device', 'نجی · صرف فون پر')) + '</span>') +
            '<button type="button" class="ae-mz-pause-btn' + (m.restPause ? ' active' : '') + '" id="mz-rest-toggle" aria-pressed="' + (m.restPause ? 'true' : 'false') + '">' +
              '<span>' + esc(L(m.restPause ? 'Pause Active' : 'Rest / Travel Pause', m.restPause ? 'وقفہ فعال' : 'سفر / آرام وقفہ')) + '</span>' +
            '</button>' +
          '</div>' +
        '</section>' +

        '<div class="ae-mz-grid6">' +
          tiles.map(function (t) {
            var isDone = !!m.todayDone[t.key];
            return '<button type="button" class="ae-mz-tile' + (isDone ? ' done' : '') + '" data-nav="' + t.view + '">' +
              (isDone ? '<span class="ae-mz-tile-badge" aria-label="' + esc(L('Completed', 'مکمل')) + '">' + SVG.check + '</span>' : '') +
              '<span class="ae-mz-tile-icon" aria-hidden="true">' + t.icon + '</span>' +
              '<div class="ae-mz-tile-copy">' +
                '<div class="ae-mz-tile-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(t.tEn, t.tUr)) + '</div>' +
                '<div class="ae-mz-tile-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(t.sEn, t.sUr)) + '</div>' +
              '</div>' +
            '</button>';
          }).join('') +
        '</div>' +

        '<button type="button" class="ae-mz-feature-tile" data-nav="mamulat-card"' + (isUr() ? ' dir="rtl"' : '') + '>' +
          '<span class="ae-mz-tile-icon" aria-hidden="true">' + SVG.doc + '</span>' +
          '<div class="ae-mz-feature-copy">' +
            '<div class="ae-mz-feature-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(L("Ma'mulat Card (PDF)", 'معمولات کارڈ (PDF)')) + '</div>' +
            '<div class="ae-mz-feature-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Wazaif, Khatmaat & Shajra Tayyiba', 'وظائف، ختمات اور شجرۂ طیبہ (PDF)')) + '</div>' +
          '</div>' +
          '<span class="ae-mz-feature-badge">EN · UR</span>' +
          '<span class="ae-mz-feature-chev" aria-hidden="true" style="color:var(--mz-muted);display:inline-flex;">' + SVG.chev + '</span>' +
        '</button>' +

        '<section class="ae-mz-card">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<div style="font-weight:700;font-size:0.94rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('7-Day Gentle Istiqamah', '7 دن کی استقامت')) + '</div>' +
            '<span style="font-size:0.78rem;color:var(--mz-muted);display:inline-flex;align-items:center;gap:4px;">' + SVG.lock + ' ' + esc(L('Private · On-Device Only', 'نجی · صرف آپ کے فون پر')) + '</span>' +
          '</div>' +
          buildWeekStripHTML() +
        '</section>' +
      '</div>';

    var restBtn = root.querySelector('#mz-rest-toggle');
    if (restBtn) {
      restBtn.addEventListener('click', function () {
        m.restPause = !m.restPause;
        saveState();
        haptic('light');
        toast(
          m.restPause ? 'Rest / Travel Pause enabled - take gentle care.' : 'Rest / Travel Pause turned off.',
          m.restPause ? 'سفر / آرام کا وقفہ فعال ہو گیا۔' : 'سفر / آرام کا وقفہ بند کر دیا گیا۔'
        );
        renderMamulatHub(root);
      });
    }

    root.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        AE.navigate(btn.getAttribute('data-nav'));
      });
    });
  }

  /* 2. Muraqaba Sanctuary: 'mamulat-muraqaba' (Plate 07 Right) */
  function buildLataifDiagramSVG(activeId) {
    var pts = LATAIF.map(function (lf) {
      var act = lf.id === activeId;
      var style = 'left:' + lf.x + '%;top:' + lf.y + '%;' +
        '--lf-c:' + lf.color + ';' +
        '--lf-tc:' + lf.textColor + ';' +
        '--lf-glow:' + lf.glow + ';' +
        '--lf-ring:' + lf.ring + ';' +
        '--lf-ring-active:' + lf.ringActive + ';';
      var lbl = L(lf.num + '. ' + lf.en, lf.num + '۔ ' + lf.ur);
      return '<button type="button" class="ae-mz-lataif-pt' + (act ? ' active' : '') + '" data-latifa="' + lf.id + '" style="' + style + '" aria-label="' + esc(lbl) + '" aria-pressed="' + (act ? 'true' : 'false') + '" title="' + esc(lbl) + '">' +
        '<span class="ae-mz-lataif-pt-ar" lang="ar" dir="rtl">اللّٰه</span>' +
        '<span class="ae-mz-lataif-badge" aria-hidden="true">' + lf.num + '</span>' +
      '</button>';
    }).join('');

    return '<div class="ae-mz-lataif-stage" role="group" aria-label="' + esc(L('Seven Points of Lataif diagram', 'سات لطائف کا نقشہ')) + '">' +
      '<img class="ae-mz-lataif-img" src="art/lataif_torso.webp" alt="' + esc(L('Alabaster torso illustrating the 7 Lataif', 'سات لطائف کا تصویری نقشہ')) + '" width="640" height="853" loading="eager" decoding="async" draggable="false">' +
      pts +
    '</div>';
  }

  function buildLatifaInfoHTML(lat) {
    var numStyle = 'background:' + lat.color + ';color:' + lat.textColor + ';border:1px solid ' + lat.ring + ';';
    var swatchStyle = 'background:' + lat.color + ';border:1px solid ' + lat.ring + ';box-shadow:0 0 8px ' + lat.glow + ';';
    return '<div class="ae-mz-lataif-info-top">' +
        '<div class="ae-mz-lataif-info-head">' +
          '<span class="ae-mz-lataif-num" style="' + numStyle + '">' + lat.num + '</span>' +
          '<span class="ae-mz-lataif-swatch" style="' + swatchStyle + '" aria-hidden="true"></span>' +
          '<div class="ae-mz-lataif-title' + (isUr() ? ' ae-ur' : '') + '">' +
            esc(L('Active Latifa: ' + lat.num + '. ' + lat.en, 'فعال لطیفہ: ' + lat.num + '۔ ' + lat.ur)) +
          '</div>' +
        '</div>' +
        '<div class="ae-ar ae-mz-lataif-info-ar" lang="ar" dir="rtl">' + esc(lat.ar) + '</div>' +
      '</div>' +
      '<p class="ae-mz-lataif-hint' + (isUr() ? ' ae-ur' : '') + '">' +
        esc(L(lat.hintEn, lat.hintUr)) +
      '</p>';
  }

  function renderMuraqaba(root) {
    runCleanups();
    var m = ensureState().mamulat;
    setBar('Muraqaba', 'مراقبہ', 'mamulat', { showSearch: false });

    var MURAQABA_PRESETS = [
      { min: 20, en: '20m', ur: '20 منٹ' },
      { min: 40, en: '40m', ur: '40 منٹ' },
      { min: 60, en: '60m', ur: '60 منٹ' },
      { min: 90, en: '90m', ur: '90 منٹ' },
      { min: 120, en: '2h', ur: '2 گھنٹے' }
    ];
    var totalSec = (Number(m.muraqabaMin) || 20) * 60;
    var remaining = totalSec;
    var endAt = 0;
    var running = false;
    var timerId = null;

    function stopTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      if (running && endAt > 0) {
        remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      }
      endAt = 0;
      running = false;
      keepScreenOn(false);
    }
    activeCleanups.push(stopTimer);

    function currentLatifa() {
      for (var i = 0; i < LATAIF.length; i++) {
        if (LATAIF[i].id === m.muraqabaLatifa) return LATAIF[i];
      }
      return LATAIF[0];
    }

    function paint() {
      var lat = currentLatifa();
      var radius = 92;
      var circ = 2 * Math.PI * radius;
      var progress = totalSec > 0 ? ((totalSec - remaining) / totalSec) : 0;
      var dash = circ * (1 - progress);
      var tipAngle = (progress * Math.PI * 2) - Math.PI / 2;
      var tipX = 110 + Math.cos(tipAngle) * radius;
      var tipY = 110 + Math.sin(tipAngle) * radius;

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<div class="ae-mz-muraqaba-deck">' +
            '<div class="ae-mz-muraqaba-main">' +
              '<section class="ae-mz-oled mz-oled-sanctuary">' +
                '<div class="ae-mz-oled-top">' +
                  '<div style="font-size:0.78rem;' + (isUr() ? 'letter-spacing:0;font-weight:400;text-transform:none;' : 'letter-spacing:0.08em;text-transform:uppercase;font-weight:700;') + 'color:#E5B863;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(L('Muraqaba Sanctuary', 'مراقبہ و حضوری')) +
                  '</div>' +
                '</div>' +

                '<div class="ae-mz-halo-wrap' + (running ? ' running' : '') + '">' +
                  '<svg width="100%" height="100%" viewBox="0 0 220 220">' +
                    '<defs>' +
                      '<linearGradient id="mzEclipseGold" x1="0%" y1="0%" x2="100%" y2="100%">' +
                        '<stop offset="0%" stop-color="#FCE3A0"/>' +
                        '<stop offset="50%" stop-color="#E5B863"/>' +
                        '<stop offset="100%" stop-color="#9A6B19"/>' +
                      '</linearGradient>' +
                    '</defs>' +
                    /* Outer subtle golden eclipse corona */
                    '<circle cx="110" cy="110" r="104" fill="none" stroke="rgba(229,184,99,0.2)" stroke-width="1.2" stroke-dasharray="2 5"/>' +
                    '<circle cx="110" cy="110" r="99" fill="none" stroke="rgba(229,184,99,0.12)" stroke-width="4"/>' +
                    /* Track & luminous progress ring */
                    '<g transform="rotate(-90 110 110)">' +
                      '<circle cx="110" cy="110" r="' + radius + '" fill="none" stroke="rgba(229,184,99,0.22)" stroke-width="7"/>' +
                      '<circle id="mz-mq-ring" cx="110" cy="110" r="' + radius + '" fill="none" stroke="url(#mzEclipseGold)" stroke-width="7.5" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dash.toFixed(1) + '"/>' +
                    '</g>' +
                    '<circle id="mz-mq-tip" cx="' + tipX.toFixed(1) + '" cy="' + tipY.toFixed(1) + '" r="4.5" fill="#FFF2C6"/>' +
                  '</svg>' +
                  '<div class="ae-mz-halo-center">' +
                    '<div class="ae-mz-timer-digits" id="mz-mq-digits">' + formatMMSS(remaining) + '</div>' +
                    '<div class="ae-mz-timer-sub' + (isUr() ? ' ae-ur' : '') + '">' +
                      esc(L('Dhikr-e-Qalb · Quiet Presence', 'ذکرِ قلب · خاموش حضوری')) +
                    '</div>' +
                    '<div class="ae-ar" id="mz-mq-latifa-ar" lang="ar" dir="rtl" style="color:#FCE3A0;margin-top:4px;">' + esc(lat.ar) + '</div>' +
                  '</div>' +
                '</div>' +

                '<div class="ae-mz-pill-row" style="justify-content:center;" role="group" aria-label="' + esc(L('Duration presets', 'دورانیہ')) + '">' +
                  MURAQABA_PRESETS.map(function (pr) {
                    var act = Number(m.muraqabaMin) === pr.min;
                    return '<button type="button" class="ae-mz-pill' + (act ? ' active' : '') + '" data-mins="' + pr.min + '">' + esc(L(pr.en, pr.ur)) + '</button>';
                  }).join('') +
                '</div>' +

                '<div class="ae-mz-btn-row" style="justify-content:center;margin-top:12px;">' +
                  '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-mq-toggle" style="min-width:120px;">' +
                    esc(running ? L('Pause', 'روکیں') : L('Start', 'شروع کریں')) +
                  '</button>' +
                  '<button type="button" class="ae-mz-btn" id="mz-mq-reset">' + esc(L('Reset', 'دوبارہ')) + '</button>' +
                  '<button type="button" class="ae-mz-btn ae-mz-btn-gold" id="mz-mq-complete">' +
                    SVG.check + ' <span>' + esc(L('Complete Session', 'نشست مکمل')) + '</span>' +
                  '</button>' +
                '</div>' +

                '<div style="margin-top:12px;font-size:0.78rem;color:#B2C0B8;">' +
                  esc(L('Sessions completed: ' + m.muraqabaSessions + (m.todayDone.muraqaba ? ' · Done Today' : ''), 'مکمل نشستیں: ' + m.muraqabaSessions + (m.todayDone.muraqaba ? ' · آج مکمل' : ''))) +
                '</div>' +
              '</section>' +
            '</div>' +

            '<div class="ae-mz-muraqaba-side">' +
              '<section class="ae-mz-oled-side">' +
                '<div class="ae-mz-lataif-box" style="margin-top:0;max-width:100%;">' +
                  buildLataifDiagramSVG(m.muraqabaLatifa) +
                  '<div class="ae-mz-lataif-info" id="mz-lataif-info">' +
                    buildLatifaInfoHTML(lat) +
                  '</div>' +
                '</div>' +
                '<div class="ae-mz-pill-row ae-mz-lataif-pills" role="group" aria-label="' + esc(L('7 Lataif focus selector', 'سات لطائف کا انتخاب')) + '">' +
                  LATAIF.map(function (lf) {
                    var act = lf.id === m.muraqabaLatifa;
                    var dotStyle = 'background:' + lf.color + ';border:1px solid ' + lf.ring + ';';
                    return '<button type="button" class="ae-mz-pill' + (act ? ' active' : '') + '" data-latifa="' + lf.id + '" aria-pressed="' + (act ? 'true' : 'false') + '">' +
                      '<span class="ae-mz-pill-dot" style="' + dotStyle + '" aria-hidden="true"></span>' +
                      '<span class="ae-mz-pill-num">' + lf.num + '</span>' +
                      '<span class="' + (isUr() ? 'ae-ur' : '') + '"' + (isUr() ? ' style="font-size:0.96rem;line-height:1.45;"' : '') + '>' + esc(L(lf.shortEn, lf.shortUr)) + '</span>' +
                    '</button>';
                  }).join('') +
                '</div>' +
              '</section>' +

              '<details class="ae-mz-details" style="margin-top:0;margin-bottom:12px;">' +
                '<summary class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  '<span>' + esc(L('How to Practice Muraqaba (Beginner Guide)', 'مراقبہ کرنے کا آسان طریقہ (رہنمائی)')) + '</span>' +
                  '<span aria-hidden="true">▾</span>' +
                '</summary>' +
                '<div class="ae-mz-details-body' + (isUr() ? ' ae-ur' : '') + '">' +
                  esc(L(
                    '1. Sit calmly with Wudu facing the Qiblah, eyes gently closed, hands resting in your lap.\n2. Begin with 3x Istighfar, 3x Durood Sharif, and a quiet intention for Allah\'s pleasure alone.\n3. Rest your awareness softly upon the selected Latifa (start with Qalb, two fingers below the left chest).\n4. Imagine serene Divine mercy descending upon the heart. Let passing thoughts drift away without struggle, returning gently to: "Allah is with me, Allah sees me."',
                    '1۔ باوضو ہو کر قبلہ رخ ادب اور سکون سے بیٹھ جائیں، آنکھیں نرمی سے بند کر لیں۔\n2۔ تین مرتبہ استغفار، تین مرتبہ درود شریف پڑھ کر خالص اللہ کی رضا کی نیت کریں۔\n3۔ اپنے دھیان کو منتخب لطیفہ (ابتداء میں بائیں سینے میں لطیفۂ قلب) پر نرمی سے جمائیں۔\n4۔ تصور کریں کہ اللہ تعالیٰ کی رحمت اور انوار دل پر نازل ہو رہے ہیں۔ خیالات آئیں تو الجھیں نہیں، نرمی سے واپس قلب کی طرف متوجہ ہو جائیں۔'
                  )) +
                '</div>' +
              '</details>' +

              '<section class="ae-mz-card">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
                  '<h3 style="margin:0;font-size:0.98rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(L("Tonight's Muhasabah Preview", 'آج کی شب کا محاسبہ')) +
                  '</h3>' +
                  '<span style="font-size:0.76rem;color:var(--mz-muted);display:inline-flex;align-items:center;gap:4px;">' + SVG.lock + ' ' + esc(L('Private · On-Device Only', 'نجی · صرف فون میں محفوظ')) + '</span>' +
                '</div>' +
                buildWeekStripHTML() +
                '<button type="button" class="ae-mz-btn" id="mz-goto-report" style="width:100%;justify-content:space-between;margin-top:6px;">' +
                  '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Log Evening Reflection', 'شام کا محاسبہ درج کریں')) + '</span>' +
                  SVG.chev +
                '</button>' +
              '</section>' +
            '</div>' +
          '</div>' +
        '</div>';

      function updateActiveLatifaUI(latId) {
        m.muraqabaLatifa = latId;
        saveState();
        var nextLat = currentLatifa();
        root.querySelectorAll('[data-latifa]').forEach(function (el) {
          var isAct = el.getAttribute('data-latifa') === nextLat.id;
          el.classList.toggle('active', isAct);
          el.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        });
        var infoEl = root.querySelector('#mz-lataif-info');
        if (infoEl) infoEl.innerHTML = buildLatifaInfoHTML(nextLat);
        var arEl = root.querySelector('#mz-mq-latifa-ar');
        if (arEl) arEl.textContent = nextLat.ar;
      }

      root.querySelectorAll('[data-latifa]').forEach(function (b) {
        b.addEventListener('click', function () {
          var latId = b.getAttribute('data-latifa');
          if (!latId) return;
          haptic('light');
          updateActiveLatifaUI(latId);
        });
      });

      root.querySelectorAll('[data-mins]').forEach(function (b) {
        b.addEventListener('click', function () {
          stopTimer();
          m.muraqabaMin = Number(b.getAttribute('data-mins')) || 20;
          totalSec = m.muraqabaMin * 60;
          remaining = totalSec;
          saveState();
          haptic('light');
          paint();
        });
      });

      var tog = root.querySelector('#mz-mq-toggle');
      if (tog) {
        tog.addEventListener('click', function () {
          if (running) {
            stopTimer();
            haptic('light');
            paint();
          } else {
            if (remaining <= 0) remaining = totalSec;
            running = true;
            endAt = Date.now() + remaining * 1000;
            keepScreenOn(true);
            haptic('light');
            timerId = setInterval(function () {
              remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
              if (remaining <= 0) {
                remaining = 0;
                stopTimer();
                m.todayDone.muraqaba = true;
                m.muraqabaSessions = (m.muraqabaSessions || 0) + 1;
                syncTodayHistory();
                haptic('success', true);
                toast('Muraqaba session complete. May Allah grant serenity.', 'مراقبہ مکمل ہو گیا۔ اللہ تعالیٰ سکون عطا فرمائے۔');
                paint();
                return;
              }
              var dEl = root.querySelector('#mz-mq-digits');
              if (dEl) {
                dEl.textContent = formatMMSS(remaining);
                var p = (totalSec - remaining) / totalSec;
                var ring = root.querySelector('#mz-mq-ring');
                if (ring) ring.setAttribute('stroke-dashoffset', (2 * Math.PI * 92 * (1 - p)).toFixed(1));
                var tip = root.querySelector('#mz-mq-tip');
                if (tip) {
                  var ang = (p * Math.PI * 2) - Math.PI / 2;
                  tip.setAttribute('cx', (110 + Math.cos(ang) * 92).toFixed(1));
                  tip.setAttribute('cy', (110 + Math.sin(ang) * 92).toFixed(1));
                }
              }
            }, 500);
            paint();
          }
        });
      }

      var rst = root.querySelector('#mz-mq-reset');
      if (rst) {
        rst.addEventListener('click', function () {
          stopTimer();
          remaining = totalSec;
          haptic('light');
          paint();
        });
      }

      var comp = root.querySelector('#mz-mq-complete');
      if (comp) {
        comp.addEventListener('click', function () {
          stopTimer();
          m.todayDone.muraqaba = true;
          m.muraqabaSessions = (m.muraqabaSessions || 0) + 1;
          syncTodayHistory();
          haptic('success', true);
          toast('Muraqaba logged for today.', 'آج کا مراقبہ درج ہو گیا۔');
          paint();
        });
      }

      var repBtn = root.querySelector('#mz-goto-report');
      if (repBtn) {
        repBtn.addEventListener('click', function () {
          stopTimer();
          AE.navigate('mamulat-report');
        });
      }
    }

    paint();
    return function () { runCleanups(); };
  }

  /* 3. Tasbiyat & Khatmat: 'mamulat-tasbiyat' (Deep-Link Aware + Inline Counters) */
  function resolveTasbiyatTab(params) {
    if (!params) return 'awrad';
    var t = String(params.tab || '').toLowerCase();
    var s = String(params.slug || '').toLowerCase();
    if (t === 'khwajagan' || t === 'khatm-khwajagan' || s === 'khatm-khwajagan' || s === 'khatm-e-jamee-khwajagan') {
      return 'khatm-khwajagan';
    }
    if (t === 'khatmat' || t === 'khatmat-sharifah' || s === 'khatmat-sharifah' || s === 'khatmat-e-sharifah') {
      return 'khatmat-sharifah';
    }
    return 'awrad';
  }

  function renderTasbiyat(root, params) {
    runCleanups();
    var m = ensureState().mamulat;
    setBar('Tasbiyat', 'تسبیحات و ختمات', 'mamulat', { showSearch: false });

    var activeTab = resolveTasbiyatTab(params);
    var loadedTopics = {};
    var recitationOnly = false;
    var disposed = false;
    activeCleanups.push(function () { disposed = true; });

    function paint() {
      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<div class="ae-mz-art-hero" style="background-image:url(\'art/nafi/card_geometry.webp\');padding:14px 16px;">' +
            '<div style="font-weight:700;font-size:1.02rem;color:#FFFDF7;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Naqshbandi Awrad & Blessed Khatmat', 'نقشبندی اوراد اور ختماتِ شریفہ')) +
            '</div>' +
            '<div style="font-size:0.82rem;color:rgba(247,240,224,0.85);margin-top:3px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Tap inline counters directly on every step or open in Smart Tasbeeh.', 'ہر مرحلے پر براہِ راست گنتی کریں یا سمارٹ تسبیح میں کھولیں۔')) +
            '</div>' +
          '</div>' +
          '<div class="ae-mz-tabs" role="tablist">' +
            '<button type="button" role="tab" class="ae-mz-tab' + (activeTab === 'awrad' ? ' active' : '') + '" data-tab="awrad">' + esc(L('Daily Awrad', 'روزانہ اوراد')) + '</button>' +
            '<button type="button" role="tab" class="ae-mz-tab' + (activeTab === 'khatm-khwajagan' ? ' active' : '') + '" data-tab="khatm-khwajagan">' + esc(L("Khatm-e-Jami' Khwajagan", 'ختمِ جمیع خواجگان')) + '</button>' +
            '<button type="button" role="tab" class="ae-mz-tab' + (activeTab === 'khatmat-sharifah' ? ' active' : '') + '" data-tab="khatmat-sharifah">' + esc(L('Khatmat-e-Sharifah', 'ختماتِ شریفہ')) + '</button>' +
          '</div>' +
          '<div id="mz-tasbiyat-body"></div>' +
        '</div>';

      root.querySelectorAll('[data-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          stopSequence(false);
          activeTab = b.getAttribute('data-tab');
          paint();
        });
      });

      var body = root.querySelector('#mz-tasbiyat-body');
      if (activeTab === 'awrad') renderAwradTab(body);
      else renderKhatmTab(body, activeTab);
    }

    function renderAwradTab(body) {
      var doneAll = !!m.todayDone.tasbiyat;
      body.innerHTML =
        DAILY_AWRAD.map(function (item) {
          var checked = !!m.awradChecks[item.id];
          var audioUrl = resolveLocalAudio(item.arabic, item.audio, '');
          var playingThis = isAudioPlayingUrl(audioUrl);
          return '<article class="ae-mz-card' + (playingThis ? ' is-playing' : '') + '">' +
            '<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">' +
              '<button type="button" class="ae-mz-checkbox' + (checked ? ' checked' : '') + '" data-awrad-chk="' + item.id + '" aria-label="' + esc(L('Toggle item', 'مکمل نشان')) + '">' + (checked ? SVG.check : '') + '</button>' +
              '<div style="font-weight:700;font-size:0.96rem;color:var(--mz-text);min-width:0;flex:1;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(item.titleEn, item.titleUr)) + '</div>' +
            '</div>' +
            '<div class="ae-mz-ar-box ae-ar" lang="ar" dir="rtl">' + esc(item.arabic) + '</div>' +
            '<div class="ae-mz-tr">' + esc(item.tr) + '</div>' +
            '<div class="ae-mz-en">' + esc(item.en) + '</div>' +
            '<div class="ae-mz-ur-text ae-ur">' + esc(item.ur) + '</div>' +
            '<div class="ae-mz-btn-row" style="margin-top:10px;">' +
              '<button type="button" class="ae-mz-btn" data-awrad-tasbeeh="' + item.id + '">' + SVG.tasbiyat + ' <span>' + esc(L('Open in Smart Tasbeeh', 'سمارٹ تسبیح میں کھولیں')) + '</span></button>' +
              (audioUrl
                ? '<button type="button" class="ae-mz-btn' + (playingThis ? ' ae-mz-btn-gold' : '') + '" data-awrad-audio="' + esc(audioUrl) + '" data-awrad-lbl="' + esc(L(item.titleEn, item.titleUr)) + '">' + (playingThis ? SVG.stop : SVG.audio) + ' <span>' + esc(playingThis ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span></button>'
                : '') +
            '</div>' +
          '</article>';
        }).join('') +
        '<div class="ae-mz-card">' +
          '<button type="button" class="ae-mz-btn ' + (doneAll ? 'ae-mz-btn-gold' : 'ae-mz-btn-primary') + '" id="mz-mark-tasbiyat" style="width:100%;">' +
            SVG.check + ' <span>' + esc(doneAll ? L('Daily Tasbiyat Completed Today', 'آج کی تسبیحات مکمل ہو چکیں') : L('Mark Daily Tasbiyat Complete', 'آج کی تسبیحات مکمل درج کریں')) + '</span>' +
          '</button>' +
        '</div>';

      body.querySelectorAll('[data-awrad-chk]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-awrad-chk');
          m.awradChecks[id] = !m.awradChecks[id];
          if (DAILY_AWRAD.every(function (x) { return !!m.awradChecks[x.id]; })) m.todayDone.tasbiyat = true;
          syncTodayHistory();
          haptic('light');
          renderAwradTab(body);
        });
      });

      body.querySelectorAll('[data-awrad-tasbeeh]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-awrad-tasbeeh');
          var found = DAILY_AWRAD.filter(function (x) { return x.id === id; })[0];
          if (!found) return;
          var z = ensureState().zikr;
          if (found.preset === 'custom') {
            z.presetId = 'custom';
            z.customTitle = found.titleEn;
            z.customArabic = found.arabic;
            z.customTarget = found.target;
            z.target = found.target;
          } else {
            z.presetId = found.preset;
            z.target = found.target;
          }
          z.count = 0;
          saveState();
          AE.navigate('zikr-tasbeeh');
        });
      });

      body.querySelectorAll('[data-awrad-audio]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          toggleAudio(btn.getAttribute('data-awrad-audio'), btn.getAttribute('data-awrad-lbl'));
          setTimeout(function () { renderAwradTab(body); }, 60);
        });
      });

      var markBtn = body.querySelector('#mz-mark-tasbiyat');
      if (markBtn) {
        markBtn.addEventListener('click', function () {
          m.todayDone.tasbiyat = !m.todayDone.tasbiyat;
          syncTodayHistory();
          haptic('success', true);
          toast(
            m.todayDone.tasbiyat ? 'Daily Tasbiyat marked complete.' : 'Daily Tasbiyat unmarked.',
            m.todayDone.tasbiyat ? 'روزانہ تسبیحات مکمل درج ہو گئیں۔' : 'نشان ہٹا دیا گیا۔'
          );
          renderAwradTab(body);
        });
      }
    }

    function renderKhatmTab(body, slug) {
      body.innerHTML = '<div class="ae-mz-card"><p class="ae-mz-en">' + esc(L('Loading verified offline Khatm...', 'مستند ختم لوڈ ہو رہا ہے...')) + '</p></div>';
      var promise = loadedTopics[slug] ? Promise.resolve(loadedTopics[slug]) : AE.loadTopic(slug);
      promise.then(function (topic) {
        if (disposed || !document.body.contains(root) || activeTab !== slug) return;
        if (!topic) {
          body.innerHTML = '<div class="ae-mz-card"><p class="ae-mz-en">' + esc(L('Could not load topic data offline.', 'ڈیٹا لوڈ نہیں ہو سکا۔')) + '</p></div>';
          return;
        }
        loadedTopics[slug] = topic;
        var verses = topic.verses || [];
        var countDone = function () {
          var c = 0;
          verses.forEach(function (v, i) {
            if (m.khatmChecks[slug + '_' + (v.index != null ? v.index : i)]) c++;
          });
          return c;
        };

        function paintKhatmInner() {
          var doneNow = countDone();
          var pct = verses.length ? Math.round((doneNow / verses.length) * 100) : 0;
          var introTxt = getTopicIntro(topic, slug);

          body.innerHTML =
            '<div class="ae-mz-card">' +
              '<h3 style="margin:0 0 6px;font-size:1.05rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(getTopicTitle(topic, slug)) +
              '</h3>' +
              (introTxt ? '<p class="ae-mz-en' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.86rem;color:var(--mz-muted);margin:0 0 8px;">' + esc(introTxt) + '</p>' : '') +
              '<div class="ae-mz-bar-track" style="margin:6px 0 10px;"><div class="ae-mz-bar-fill" style="width:' + pct + '%;"></div></div>' +
              '<div class="ae-mz-btn-row" style="justify-content:space-between;">' +
                '<span id="mz-khatm-prog" style="font-weight:700;font-size:0.88rem;color:var(--mz-emerald);">' +
                  esc(doneNow + ' / ' + verses.length + ' ' + L('steps completed', 'مراحل مکمل')) +
                '</span>' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-khatm-reset">' + esc(L('Reset Steps', 'مراحل صاف کریں')) + '</button>' +
              '</div>' +
              buildTopicControlsHTML(topic, slug, recitationOnly) +
            '</div>' +
            '<div id="mz-khatm-list">' +
              buildTopicCardsHTML(topic, slug, { showCheckbox: true, inlineCounter: true, recitationOnly: recitationOnly }) +
            '</div>';

          var listEl = body.querySelector('#mz-khatm-list');
          bindTopicCardActions(listEl, topic, slug, function (needsFullRepaint) {
            var updatedDone = countDone();
            if (updatedDone === verses.length && verses.length > 0 && !m.todayDone.tasbiyat) {
              m.todayDone.tasbiyat = true;
              syncTodayHistory();
              toast('Khatm completed. May Allah accept it.', 'ختم شریف مکمل ہو گیا۔ اللہ قبول فرمائے۔');
            }
            if (needsFullRepaint) {
              paintKhatmInner();
            } else {
              var prog = body.querySelector('#mz-khatm-prog');
              if (prog) prog.textContent = updatedDone + ' / ' + verses.length + ' ' + L('steps completed', 'مراحل مکمل');
              var bar = body.querySelector('.ae-mz-bar-fill');
              if (bar && verses.length) bar.style.width = Math.round((updatedDone / verses.length) * 100) + '%';
            }
          }, paintKhatmInner);

          var playAllBtn = body.querySelector('[data-topic-playall]');
          if (playAllBtn) {
            playAllBtn.addEventListener('click', function () {
              if (seqState.active) {
                stopSequence(false);
                paintKhatmInner();
              } else {
                startAudioSequence(getPlayableTopicEntries(topic, slug), paintKhatmInner);
              }
            });
          }

          var recBtn = body.querySelector('[data-topic-recite-toggle]');
          if (recBtn) {
            recBtn.addEventListener('click', function () {
              recitationOnly = !recitationOnly;
              haptic('light');
              paintKhatmInner();
            });
          }

          var rstBtn = body.querySelector('#mz-khatm-reset');
          if (rstBtn) {
            rstBtn.addEventListener('click', function () {
              verses.forEach(function (v, i) {
                var k = slug + '_' + (v.index != null ? v.index : i);
                delete m.khatmChecks[k];
                delete m.khatmCounts[k];
              });
              saveState();
              haptic('light');
              paintKhatmInner();
            });
          }
        }

        paintKhatmInner();
      }).catch(function () {
        if (disposed || !document.body.contains(root) || activeTab !== slug) return;
        body.innerHTML = '<div class="ae-mz-card"><p class="ae-mz-en">' + esc(L('Unable to load offline topic.', 'موضوع لوڈ نہیں ہو سکا۔')) + '</p></div>';
      });
    }

    paint();
    return function () { runCleanups(); };
  }

  /* 4. Daily Tilawat: 'mamulat-tilawat' (Per-Surah Checkmarks + Daily Juz Quick-Launch) */
  function renderTilawat(root) {
    runCleanups();
    var m = ensureState().mamulat;
    setBar('Daily Tilawat', 'روزانہ تلاوت', 'mamulat', { showSearch: false });

    function paint() {
      var isDone = !!m.todayDone.tilawat;
      var checkedCount = TILAWAT_SURAHS.filter(function (s) { return !!m.tilawatSurahs[s.id]; }).length;
      var juzNum = Math.max(1, Math.min(30, Number(m.dailyJuz) || 1));
      var juzStart = JUZ_START_MAP[juzNum - 1] || [1, 1];

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<div class="ae-mz-art-hero" style="background-image:url(\'art/nafi/card_manuscript.webp\');">' +
            '<h3 style="margin:0 0 4px;font-size:1.05rem;color:#FFFDF7;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Sunnah & Naqshbandi Daily Portions', 'مسنون اور نقشبندی روزانہ سورتیں')) +
            '</h3>' +
            '<p style="font-size:0.84rem;color:rgba(247,240,224,0.88);margin:0;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L(
                checkedCount + ' of ' + TILAWAT_SURAHS.length + ' daily Surahs checked · Open in Normal Reading or 15-Line Indo-Pak Mushaf.',
                checkedCount + ' از ' + TILAWAT_SURAHS.length + ' مسنون سورتیں مکمل · عام تلاوت یا 15 سطری مصحف میں کھولیں۔'
              )) +
            '</p>' +
          '</div>' +

          '<section class="ae-mz-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">' +
              '<div>' +
                '<div style="font-weight:700;font-size:0.96rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(L('Daily Juz / Para Quick-Launch', 'روزانہ پارہ / جزء کی تلاوت')) +
                '</div>' +
                '<div style="font-size:0.78rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(L('Para ' + juzNum + ' (Starts Surah ' + juzStart[0] + ':' + juzStart[1] + ')', 'پارہ ' + juzNum + ' (آغاز سورۃ ' + juzStart[0] + ':' + juzStart[1] + ')')) +
                '</div>' +
              '</div>' +
              '<div class="ae-mz-btn-row">' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-juz-prev" aria-label="' + esc(L('Previous Juz', 'پچھلا پارہ')) + '">-</button>' +
                '<span style="font-weight:800;font-size:0.94rem;min-width:68px;text-align:center;color:var(--mz-gold);">' + esc(L('Juz ' + juzNum, 'پارہ ' + juzNum)) + '</span>' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-juz-next" aria-label="' + esc(L('Next Juz', 'اگلا پارہ')) + '">+</button>' +
              '</div>' +
            '</div>' +
            '<div class="ae-mz-btn-row">' +
              '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-juz-normal" style="flex:1 1 130px;">' +
                SVG.tilawat + ' <span>' + esc(L('Read Para ' + juzNum, 'پارہ ' + juzNum + ' پڑھیں')) + '</span>' +
              '</button>' +
              '<button type="button" class="ae-mz-btn" id="mz-juz-mushaf" style="flex:1 1 130px;">' +
                '<span>' + esc(L('15-Line Mushaf', '15 سطری مصحف')) + '</span>' +
              '</button>' +
            '</div>' +
          '</section>' +

          TILAWAT_SURAHS.map(function (s) {
            var sDone = !!m.tilawatSurahs[s.id];
            return '<article class="ae-mz-card" style="display:flex;flex-direction:column;gap:10px;">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
                '<button type="button" class="ae-mz-checkbox' + (sDone ? ' checked' : '') + '" data-surah-chk="' + s.id + '" aria-label="' + esc(L('Mark ' + s.nameEn + ' read today', s.nameUr + ' مکمل نشان')) + '">' + (sDone ? SVG.check : '') + '</button>' +
                '<div style="min-width:0;flex:1;">' +
                  '<div style="font-weight:700;font-size:1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(s.id + '. ' + L(s.nameEn, s.nameUr)) +
                  '</div>' +
                  '<div style="font-size:0.82rem;color:var(--mz-muted);margin-top:2px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(L(s.timeEn, s.timeUr)) + ' · ' + s.verses + ' ' + esc(L('Ayat', 'آیات')) +
                  '</div>' +
                '</div>' +
                '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:clamp(1.3rem,5vw,1.65rem);color:var(--mz-gold);flex:0 0 auto;">' + esc(s.ar) + '</div>' +
              '</div>' +
              '<div class="ae-mz-btn-row">' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-primary" data-open-surah="' + s.id + '" style="flex:1 1 130px;white-space:nowrap;">' +
                  SVG.tilawat + ' <span>' + esc(L('Normal Reading', 'عام تلاوت')) + '</span>' +
                '</button>' +
                '<button type="button" class="ae-mz-btn" data-open-mushaf="' + s.id + '" style="flex:1 1 130px;white-space:nowrap;">' +
                  '<span>' + esc(L('15-Line Mushaf', '15 سطری مصحف')) + '</span>' +
                '</button>' +
              '</div>' +
            '</article>';
          }).join('') +

          '<div class="ae-mz-card">' +
            '<button type="button" class="ae-mz-btn ' + (isDone ? 'ae-mz-btn-gold' : 'ae-mz-btn-primary') + '" id="mz-mark-tilawat" style="width:100%;">' +
              SVG.check + ' <span>' + esc(isDone ? L("Today's Tilawat Completed", 'آج کی تلاوت مکمل ہو چکی') : L("Mark Today's Tilawat Complete", 'آج کی تلاوت مکمل درج کریں')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>';

      var jp = root.querySelector('#mz-juz-prev');
      var jn = root.querySelector('#mz-juz-next');
      if (jp) jp.addEventListener('click', function () { m.dailyJuz = juzNum <= 1 ? 30 : juzNum - 1; saveState(); haptic('light'); paint(); });
      if (jn) jn.addEventListener('click', function () { m.dailyJuz = juzNum >= 30 ? 1 : juzNum + 1; saveState(); haptic('light'); paint(); });

      var jNorm = root.querySelector('#mz-juz-normal');
      var jMush = root.querySelector('#mz-juz-mushaf');
      if (jNorm) jNorm.addEventListener('click', function () { openQuranSurah(juzStart[0], false, juzStart[1]); });
      if (jMush) jMush.addEventListener('click', function () { openQuranSurah(juzStart[0], true, juzStart[1]); });

      root.querySelectorAll('[data-surah-chk]').forEach(function (b) {
        b.addEventListener('click', function () {
          var sid = Number(b.getAttribute('data-surah-chk'));
          m.tilawatSurahs[sid] = !m.tilawatSurahs[sid];
          if (m.tilawatSurahs[sid]) {
            m.todayDone.tilawat = true;
            haptic('success');
            toast('Surah marked read · Today\'s Tilawat logged.', 'سورۃ مکمل درج · آج کی تلاوت مکمل ہو گئی۔');
          } else {
            haptic('light');
          }
          syncTodayHistory();
          paint();
        });
      });

      root.querySelectorAll('[data-open-surah]').forEach(function (b) {
        b.addEventListener('click', function () {
          openQuranSurah(Number(b.getAttribute('data-open-surah')), false, 1);
        });
      });
      root.querySelectorAll('[data-open-mushaf]').forEach(function (b) {
        b.addEventListener('click', function () {
          openQuranSurah(Number(b.getAttribute('data-open-mushaf')), true, 1);
        });
      });
      var mk = root.querySelector('#mz-mark-tilawat');
      if (mk) {
        mk.addEventListener('click', function () {
          m.todayDone.tilawat = !m.todayDone.tilawat;
          syncTodayHistory();
          haptic('success', true);
          toast(
            m.todayDone.tilawat ? "Today's Tilawat marked complete." : "Today's Tilawat unmarked.",
            m.todayDone.tilawat ? 'آج کی تلاوت مکمل درج ہو گئی۔' : 'نشان ہٹا دیا گیا۔'
          );
          paint();
        });
      }
    }

    paint();
  }

  /* 5. Wuquf-e-Qalbi: 'mamulat-wuquf' (Live Active Countdown + Soft Chime + Notifications) */
  function renderWuquf(root) {
    runCleanups();
    var m = ensureState().mamulat;
    setBar('Wuquf-e-Qalbi', 'وقوفِ قلبی', 'mamulat', { showSearch: false });

    var secLeft = 60;
    var wuqufEndAt = 0;
    var running = false;
    var timerId = null;
    var cdTickerId = null;
    var intervals = [
      { min: 30, en: '30m', ur: '30 منٹ' },
      { min: 60, en: '60m', ur: '60 منٹ' },
      { min: 120, en: '2h', ur: '2 گھنٹے' },
      { min: 0, en: 'Off', ur: 'بند' }
    ];

    function stopWuqufTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      if (running && wuqufEndAt > 0) {
        secLeft = Math.max(0, Math.ceil((wuqufEndAt - Date.now()) / 1000));
      }
      wuqufEndAt = 0;
      running = false;
      keepScreenOn(false);
    }

    function stopCdTicker() {
      if (cdTickerId) {
        clearInterval(cdTickerId);
        cdTickerId = null;
      }
    }

    activeCleanups.push(function () {
      stopWuqufTimer();
      stopCdTicker();
    });

    function getNextCheckinLabel() {
      var mins = Number(m.wuqufIntervalMin) || 0;
      if (mins <= 0) return L('Reminders paused', 'یاد دہانی بند ہے');
      if (!m.wuqufNextDue || m.wuqufNextDue < Date.now()) {
        m.wuqufNextDue = Date.now() + mins * 60000;
        saveState();
      }
      var diff = Math.max(0, m.wuqufNextDue - Date.now());
      return L('Next check-in in ' + formatDurationCountdown(diff), 'اگلی یاد دہانی ' + formatDurationCountdown(diff) + ' میں');
    }

    function startCountdownDisplayTicker() {
      stopCdTicker();
      if (Number(m.wuqufIntervalMin) <= 0) return;
      cdTickerId = setInterval(function () {
        var el = root.querySelector('#mz-wq-nextdue');
        if (el) el.textContent = getNextCheckinLabel();
      }, 1000);
    }

    function paint() {
      var r = 64;
      var circ = 2 * Math.PI * r;
      var dash = circ * (secLeft / 60);
      var isDone = !!m.todayDone.wuquf;
      var canRequestNotif = (typeof global.Notification !== 'undefined' && global.Notification.permission === 'default');
      var notifGranted = (typeof global.Notification !== 'undefined' && global.Notification.permission === 'granted');

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<section class="ae-mz-card">' +
            '<h3 style="margin:0 0 6px;font-size:1.04rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Wuquf-e-Qalbi (Vigilant Heart Awareness)', 'وقوفِ قلبی (دل کی دائمی بیداری)')) +
            '</h3>' +
            '<p class="ae-mz-en">' +
              esc('Wuquf-e-Qalbi is one of the foundational Naqshbandi principles: turning the heart gently and continuously toward Allah Almighty, whether in solitude or amidst daily responsibilities, guarding the heart from heedlessness.') +
            '</p>' +
            '<p class="ae-mz-ur-text ae-ur">' +
              esc('وقوفِ قلبی سلسلہ نقشبندیہ کے بنیادی اصولوں میں سے ہے: خلوت ہو یا جلوت، اپنے دل کو ہر لمحہ اللہ تعالیٰ کی طرف متوجہ رکھنا اور دل کو غفلت سے بچانا۔') +
            '</p>' +
          '</section>' +

          '<section class="ae-mz-oled mz-oled-sanctuary">' +
            '<div style="font-size:0.84rem;color:#E5B863;margin-bottom:6px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('60-Second Silent Heart-Pause Exercise', '60 سیکنڈ کی خاموش قلبی توجہ کی مشق')) +
            '</div>' +
            '<div style="position:relative;width:156px;height:156px;margin:10px auto;display:flex;align-items:center;justify-content:center;">' +
              '<svg width="156" height="156" viewBox="0 0 156 156" style="transform:rotate(-90deg)">' +
                '<circle cx="78" cy="78" r="' + r + '" fill="none" stroke="rgba(229,184,99,0.22)" stroke-width="7"/>' +
                '<circle id="mz-wq-ring" cx="78" cy="78" r="' + r + '" fill="none" stroke="#E5B863" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dash.toFixed(1) + '"/>' +
              '</svg>' +
              '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;">' +
                '<div id="mz-wq-sec" style="font-size:1.95rem;font-weight:700;color:#F8F1E1;font-variant-numeric:tabular-nums;">' + formatMMSS(secLeft) + '</div>' +
                '<div class="ae-ar" lang="ar" dir="rtl" style="color:#E5B863;">اَللّٰهُ حَاضِرِيْ</div>' +
              '</div>' +
            '</div>' +
            '<p style="font-size:0.84rem;color:#D6D1C4;margin:6px 0 14px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Rest your awareness gently on the heart: "Allah is with me, Allah sees me."', 'اپنے دل پر نرمی سے توجہ رکھیں: اللہ میرے ساتھ ہے، اللہ مجھے دیکھ رہا ہے۔')) +
            '</p>' +
            '<div class="ae-mz-btn-row" style="justify-content:center;">' +
              '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-wq-toggle">' +
                esc(running ? L('Pause', 'روکیں') : L('Begin 60s Pause', '60 سیکنڈ مشق شروع کریں')) +
              '</button>' +
              '<button type="button" class="ae-mz-btn" id="mz-wq-reset">' + esc(L('Reset', 'دوبارہ')) + '</button>' +
            '</div>' +
          '</section>' +

          '<section class="ae-mz-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
              '<div style="font-weight:700;font-size:0.95rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(L('Active Session Check-In Timer', 'فعال یاد دہانی ٹائمر')) +
              '</div>' +
              '<span id="mz-wq-nextdue" class="ae-mz-pause-badge' + (isUr() ? ' ae-ur' : '') + '">' + esc(getNextCheckinLabel()) + '</span>' +
            '</div>' +
            '<p style="font-size:0.82rem;color:var(--mz-muted);margin:0 0 8px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L(
                'Plays a gentle chime when due while Al-Ehsan is open' + (notifGranted ? ' (alerts enabled).' : '.'),
                'جب ایپ کھلی ہو تو وقت پورا ہونے پر ہلکی گھنٹی بجتی ہے' + (notifGranted ? ' (نوٹیفکیشن فعال)۔' : '۔')
              )) +
            '</p>' +
            '<div class="ae-mz-pill-row">' +
              intervals.map(function (iv) {
                var act = Number(m.wuqufIntervalMin) === iv.min;
                return '<button type="button" class="ae-mz-pill' + (act ? ' active' : '') + '" data-wuquf-min="' + iv.min + '">' + esc(L(iv.en, iv.ur)) + '</button>';
              }).join('') +
            '</div>' +
            (canRequestNotif && Number(m.wuqufIntervalMin) > 0
              ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-wq-notif" style="margin-bottom:8px;">' +
                  SVG.bell + ' <span>' + esc(L('Enable Device Alert Notification', 'نوٹیفکیشن کی اجازت دیں')) + '</span>' +
                '</button>'
              : '') +
            '<button type="button" class="ae-mz-btn ' + (isDone ? 'ae-mz-btn-gold' : 'ae-mz-btn-primary') + '" id="mz-wq-checkin" style="width:100%;margin-top:4px;">' +
              SVG.wuquf + ' <span>' + esc(L('Log Heart-Awareness Check-In', 'وقوفِ قلبی حاضری درج کریں')) + ' (' + (m.wuqufCheckins || 0) + ')</span>' +
            '</button>' +
          '</section>' +
        '</div>';

      startCountdownDisplayTicker();

      var tog = root.querySelector('#mz-wq-toggle');
      if (tog) {
        tog.addEventListener('click', function () {
          if (running) {
            stopWuqufTimer();
            paint();
          } else {
            if (secLeft <= 0) secLeft = 60;
            running = true;
            wuqufEndAt = Date.now() + secLeft * 1000;
            keepScreenOn(true);
            haptic('light');
            playWarmChime('start');
            timerId = setInterval(function () {
              secLeft = Math.max(0, Math.ceil((wuqufEndAt - Date.now()) / 1000));
              if (secLeft <= 0) {
                secLeft = 0;
                stopWuqufTimer();
                m.todayDone.wuquf = true;
                m.wuqufCheckins = (m.wuqufCheckins || 0) + 1;
                if (Number(m.wuqufIntervalMin) > 0) {
                  m.wuqufNextDue = Date.now() + Number(m.wuqufIntervalMin) * 60000;
                }
                syncTodayHistory();
                haptic('success', true);
                playWarmChime('complete');
                toast('60-second Wuquf-e-Qalbi pause completed.', 'وقوفِ قلبی کی مشق مکمل ہو گئی۔');
                paint();
                return;
              }
              var el = root.querySelector('#mz-wq-sec');
              if (el) el.textContent = formatMMSS(secLeft);
              var ring = root.querySelector('#mz-wq-ring');
              if (ring) ring.setAttribute('stroke-dashoffset', (2 * Math.PI * 64 * (secLeft / 60)).toFixed(1));
            }, 500);
            paint();
          }
        });
      }

      var rst = root.querySelector('#mz-wq-reset');
      if (rst) {
        rst.addEventListener('click', function () {
          stopWuqufTimer();
          secLeft = 60;
          paint();
        });
      }

      root.querySelectorAll('[data-wuquf-min]').forEach(function (b) {
        b.addEventListener('click', function () {
          var mins = Number(b.getAttribute('data-wuquf-min')) || 0;
          m.wuqufIntervalMin = mins;
          m.wuqufNextDue = mins > 0 ? (Date.now() + mins * 60000) : 0;
          saveState();
          haptic('light');
          toast(
            mins > 0 ? ('Wuquf-e-Qalbi active timer set for ' + mins + 'm.') : 'Wuquf-e-Qalbi timer paused.',
            mins > 0 ? ('وقوفِ قلبی ٹائمر ' + mins + ' منٹ کے لیے فعال ہو گیا۔') : 'وقوفِ قلبی ٹائمر بند کر دیا گیا۔'
          );
          paint();
        });
      });

      var nBtn = root.querySelector('#mz-wq-notif');
      if (nBtn && typeof global.Notification !== 'undefined') {
        nBtn.addEventListener('click', function () {
          try {
            global.Notification.requestPermission().then(function (perm) {
              toast(
                perm === 'granted' ? 'Gentle alerts enabled.' : 'Alert permission not granted.',
                perm === 'granted' ? 'نوٹیفکیشن فعال ہو گیا۔' : 'نوٹیفکیشن کی اجازت نہیں ملی۔'
              );
              paint();
            });
          } catch (_) {}
        });
      }

      var chk = root.querySelector('#mz-wq-checkin');
      if (chk) {
        chk.addEventListener('click', function () {
          m.todayDone.wuquf = true;
          m.wuqufCheckins = (m.wuqufCheckins || 0) + 1;
          if (Number(m.wuqufIntervalMin) > 0) {
            m.wuqufNextDue = Date.now() + Number(m.wuqufIntervalMin) * 60000;
          }
          syncTodayHistory();
          haptic('success', true);
          playWarmChime('start');
          toast('Heart-awareness check-in logged.', 'وقوفِ قلبی کی حاضری درج ہو گئی۔');
          paint();
        });
      }
    }

    paint();
    return function () { runCleanups(); };
  }

  /* 6. Rabt-e-Shaikh & Shajrah: 'mamulat-rabt' (Vertical Golden Chain Timeline + Recitation Toggle) */
  function renderRabt(root) {
    runCleanups();
    var m = ensureState().mamulat;
    setBar('Rabt-e-Shaikh', 'ربطِ شیخ و شجرہ', 'mamulat', { showSearch: false });

    var showSilsilah = false;
    var recitationOnly = false;
    var topicCache = null;
    var disposed = false;
    activeCleanups.push(function () { disposed = true; });

    function paint(topic) {
      var isDone = !!m.todayDone.rabt;
      var chain = (topic && Array.isArray(topic.silsilah_names)) ? topic.silsilah_names : [];

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<section class="ae-mz-art-hero" style="background-image:url(\'art/nafi/card_geometry.webp\');">' +
            '<h3 style="margin:0 0 6px;font-size:1.06rem;color:#FFFDF7;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Etiquette of Rabt-e-Shaikh & Silsilah', 'آدابِ ربطِ شیخ و سلسلۂ عالیہ')) +
            '</h3>' +
            '<p style="font-size:0.84rem;color:rgba(247,240,224,0.9);margin:0 0 10px;line-height:1.5;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L(
                'Sincere love, respect, and spiritual companionship with righteous scholars and Mashayikh who adhere strictly to Qur\'an and Sunnah, remembering them in dua.',
                'قرآن و سنت کے پابند مشائخِ عظام سے خالص دینی محبت، ادب، اصلاحی تعلق اور ان کے لیے دعا کرنا، تاکہ دل میں اتباعِ سنت کا شوق تازہ رہے۔'
              )) +
            '</p>' +
            '<div class="ae-mz-btn-row">' +
              '<button type="button" class="ae-mz-btn ' + (isDone ? 'ae-mz-btn-gold' : 'ae-mz-btn-primary') + '" id="mz-mark-rabt" style="flex:1 1 160px;">' +
                SVG.check + ' <span>' + esc(isDone ? L('Rabt & Shajrah Completed Today', 'آج کا ربط و شجرہ مکمل') : L('Mark Complete', 'مکمل درج کریں')) + '</span>' +
              '</button>' +
              (chain.length
                ? '<button type="button" class="ae-mz-btn" id="mz-toggle-chain" style="background:rgba(255,255,255,0.14);color:#FFFDF7;border-color:rgba(229,184,99,0.4);">' +
                    esc(showSilsilah ? L('Hide 41 Golden Links', 'سلسلہ چھپائیں') : L('View 41 Golden Links', '41 مشائخِ سلسلہ')) +
                  '</button>'
                : '') +
              '<button type="button" class="ae-mz-btn" id="mz-open-card-shajra" style="background:rgba(229,184,99,0.18);color:#FFFDF7;border-color:rgba(229,184,99,0.48);">' +
                SVG.doc + ' <span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L("Open Official Ma'mulat Card & Shajra PDF", 'معمولات کارڈ اور شجرۂ طیبہ (PDF)')) + '</span>' +
              '</button>' +
            '</div>' +
          '</section>' +

          (showSilsilah && chain.length
            ? '<section class="ae-mz-card">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
                  '<h4 style="margin:0;font-size:0.96rem;color:var(--mz-gold);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(L('Silsila-e-Aaliya Naqshbandiya Mujaddidiya (41 Links)', 'سلسلۂ عالیہ نقشبندیہ مجددیہ (41 مشائخِ عظام)')) +
                  '</h4>' +
                '</div>' +
                '<div class="ae-mz-chain">' +
                  chain.map(function (n, idx) {
                    var cleanName = cleanText(String(n || '').replace(/^\s*\d+[\.\-\)\s]+/, ''));
                    var isArUr = /[\u0600-\u06FF]/.test(cleanName);
                    return '<div class="ae-mz-chain-item' + (idx === 0 ? ' first' : '') + '">' +
                      '<span class="ae-mz-chain-node">' + (idx + 1) + '</span>' +
                      '<div style="font-size:0.88rem;color:var(--mz-text);line-height:1.45;" class="' + (isArUr && !/[a-zA-Z]/.test(cleanName) ? 'ae-ur' : '') + '">' + formatHonorificBdi(cleanName) + '</div>' +
                    '</div>';
                  }).join('') +
                '</div>' +
              '</section>'
            : '') +

          '<div id="mz-shajrah-body">' +
            (topic
              ? '<div class="ae-mz-card">' +
                  '<h3 style="margin:0 0 6px;font-size:1.05rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(getTopicTitle(topic, 'shajrah-tayyibah')) +
                  '</h3>' +
                  (getTopicIntro(topic, 'shajrah-tayyibah')
                    ? '<p class="ae-mz-en' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.85rem;color:var(--mz-muted);margin:0;">' + formatHonorificBdi(getTopicIntro(topic, 'shajrah-tayyibah')) + '</p>'
                    : '') +
                  buildTopicControlsHTML(topic, 'shajrah-tayyibah', recitationOnly) +
                '</div>' + buildTopicCardsHTML(topic, 'shajrah-tayyibah', { showCheckbox: false, recitationOnly: recitationOnly })
              : '<div class="ae-mz-card"><p class="ae-mz-en">' + esc(L('Loading verified Shajrah Tayyibah...', 'شجرۂ طیبہ لوڈ ہو رہا ہے...')) + '</p></div>') +
          '</div>' +
        '</div>';

      var mk = root.querySelector('#mz-mark-rabt');
      if (mk) {
        mk.addEventListener('click', function () {
          m.todayDone.rabt = !m.todayDone.rabt;
          syncTodayHistory();
          haptic('success', true);
          toast(
            m.todayDone.rabt ? 'Rabt-e-Shaikh & Shajrah marked complete.' : 'Unmarked.',
            m.todayDone.rabt ? 'ربطِ شیخ و شجرہ مکمل درج ہو گیا۔' : 'نشان ہٹا دیا گیا۔'
          );
          paint(topicCache);
        });
      }

      var chBtn = root.querySelector('#mz-toggle-chain');
      if (chBtn) {
        chBtn.addEventListener('click', function () {
          showSilsilah = !showSilsilah;
          haptic('light');
          paint(topicCache);
        });
      }

      var cardBtn = root.querySelector('#mz-open-card-shajra');
      if (cardBtn) {
        cardBtn.addEventListener('click', function () {
          haptic('light');
          AE.navigate('mamulat-card', { page: 'shajra' });
        });
      }

      var playAllBtn = root.querySelector('[data-topic-playall]');
      if (playAllBtn && topic) {
        playAllBtn.addEventListener('click', function () {
          if (seqState.active) {
            stopSequence(false);
            paint(topicCache);
          } else {
            startAudioSequence(getPlayableTopicEntries(topic, 'shajrah-tayyibah'), function () { paint(topicCache); });
          }
        });
      }

      var recBtn = root.querySelector('[data-topic-recite-toggle]');
      if (recBtn) {
        recBtn.addEventListener('click', function () {
          recitationOnly = !recitationOnly;
          haptic('light');
          paint(topicCache);
        });
      }

      if (topic) bindTopicCardActions(root.querySelector('#mz-shajrah-body'), topic, 'shajrah-tayyibah', null, function () { paint(topicCache); });
    }

    paint(null);
    AE.loadTopic('shajrah-tayyibah').then(function (t) {
      if (disposed || !document.body.contains(root)) return;
      topicCache = t;
      paint(t);
    }).catch(function () {
      if (disposed || !document.body.contains(root)) return;
      var b = root.querySelector('#mz-shajrah-body');
      if (b) b.innerHTML = '<div class="ae-mz-card"><p class="ae-mz-en">' + esc(L('Unable to load Shajrah offline.', 'شجرہ لوڈ نہیں ہو سکا۔')) + '</p></div>';
    });
    return function () { runCleanups(); };
  }

  /* 6b. Official Ma'mulat Card & Shajra Tayyiba Viewer: 'mamulat-card' */
  function renderMamulatCard(root, params) {
    runCleanups();
    setBar("Ma'mulat Card", 'معمولات کارڈ', 'mamulat', { showSearch: false });

    var PDF_URL = 'docs/Mamulat-Card-Shajra-Tayyiba-EN-UR.pdf';
    var PDF_NAME = 'Mamulat-Card-Shajra-Tayyiba-EN-UR.pdf';
    var PAGES = [
      {
        id: 'en_wazaif',
        src: 'art/mamulat_card/en_wazaif.webp',
        pill: 'EN · Wazaif & Khatmaat',
        urPill: false,
        titleEn: 'English · Wazaif & Khatmaat Khwajgaan',
        titleUr: 'انگریزی · وظائف و ختماتِ خواجگان'
      },
      {
        id: 'en_shajra',
        src: 'art/mamulat_card/en_shajra.webp',
        pill: 'EN · Shajra Tayyiba',
        urPill: false,
        titleEn: 'English · Shajra Tayyiba (The Chain)',
        titleUr: 'انگریزی · شجرۂ طیبہ (سلسلۂ عالیہ)'
      },
      {
        id: 'ur_wazaif',
        src: 'art/mamulat_card/ur_wazaif.webp',
        pill: 'اردو · وظائف و ختمات',
        urPill: true,
        titleEn: 'Urdu · Wazaif & Khatmaat Khwajgaan',
        titleUr: 'اردو · سلسلہ عالیہ نقشبندیہ مجددیہ کے وظائف و ختماتِ خواجگان'
      },
      {
        id: 'ur_shajra',
        src: 'art/mamulat_card/ur_shajra.webp',
        pill: 'اردو · شجرۂ طیبہ',
        urPill: true,
        titleEn: 'Urdu · Shajra Tayyiba',
        titleUr: 'اردو · شجرۂ طیبہ (سلسلۂ عالیہ نقشبندیہ مجددیہ)'
      }
    ];

    function resolveInitialIdx() {
      var req = params && params.page ? String(params.page) : '';
      if (req === 'shajra') return isUr() ? 3 : 1;
      if (req === 'wazaif') return isUr() ? 2 : 0;
      for (var i = 0; i < PAGES.length; i++) {
        if (PAGES[i].id === req) return i;
      }
      return isUr() ? 2 : 0;
    }

    var pageIdx = resolveInitialIdx();
    var zoomPct = 100;

    function paint() {
      var cur = PAGES[pageIdx] || PAGES[0];
      var isZoomed = zoomPct > 100;

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<div class="ae-mz-card-actions">' +
            '<a class="ae-mz-btn ae-mz-btn-primary" href="' + PDF_URL + '" download="' + PDF_NAME + '">' +
              SVG.download +
              '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Download Complete PDF (EN + UR)', 'مکمل پی ڈی ایف ڈاؤن لوڈ کریں (EN + UR)')) + '</span>' +
            '</a>' +
            '<a class="ae-mz-btn" href="' + PDF_URL + '" target="_blank" rel="noopener">' +
              SVG.external +
              '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Open PDF', 'پی ڈی ایف کھولیں')) + '</span>' +
            '</a>' +
          '</div>' +

          '<div class="ae-mz-card-pills" role="tablist" aria-label="' + esc(L("Ma'mulat Card Pages", 'معمولات کارڈ کے صفحات')) + '">' +
            PAGES.map(function (pg, idx) {
              var act = idx === pageIdx;
              return '<button type="button" role="tab" aria-selected="' + (act ? 'true' : 'false') + '" class="ae-mz-card-pill' + (pg.urPill ? ' ae-ur' : '') + (act ? ' active' : '') + '" data-card-idx="' + idx + '"' + (pg.urPill ? ' lang="ur" dir="rtl"' : ' lang="en" dir="ltr"') + '>' +
                esc(pg.pill) +
              '</button>';
            }).join('') +
          '</div>' +

          '<section class="ae-mz-card">' +
            '<div class="ae-mz-card-toolbar">' +
              '<div style="min-width:0;flex:1 1 180px;">' +
                '<div style="font-weight:700;font-size:0.92rem;color:var(--mz-text);line-height:1.35;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(L(cur.titleEn, cur.titleUr)) +
                '</div>' +
                '<div style="font-size:0.78rem;color:var(--mz-muted);margin-top:2px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(L('Page ' + (pageIdx + 1) + ' of ' + PAGES.length + (isZoomed ? ' · Drag or scroll to pan' : ' · Tap zoom to read fine text'), 'صفحہ ' + (pageIdx + 1) + ' از ' + PAGES.length + (isZoomed ? ' · دیکھنے کے لیے اسکرول کریں' : ' · قریب سے پڑھنے کے لیے زوم کریں'))) +
                '</div>' +
              '</div>' +
              '<div class="ae-mz-card-zoom" role="group" aria-label="' + esc(L('Zoom controls', 'زوم کنٹرول')) + '">' +
                [100, 150, 200].map(function (zVal) {
                  var lbl = zVal === 100 ? L('Fit', 'فٹ') : (zVal + '%');
                  return '<button type="button" class="ae-mz-pill' + (zoomPct === zVal ? ' active' : '') + (zVal === 100 && isUr() ? ' ae-ur' : '') + '" data-card-zoom="' + zVal + '" aria-pressed="' + (zoomPct === zVal ? 'true' : 'false') + '">' +
                    esc(lbl) +
                  '</button>';
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="ae-mz-card-viewport' + (isZoomed ? ' is-zoomed' : '') + '" id="mz-card-viewport">' +
              '<img id="mz-card-img" class="ae-mz-card-img' + (isZoomed ? ' is-zoomed' : '') + '" src="' + cur.src + '" alt="' + esc(L(cur.titleEn, cur.titleUr)) + '" width="1800" height="1268" loading="eager" decoding="async" draggable="false"' + (isZoomed ? ' style="width:' + zoomPct + '%;"' : '') + '>' +
            '</div>' +

            '<div class="ae-mz-card-pager"' + (isUr() ? ' dir="rtl"' : '') + '>' +
              '<button type="button" class="ae-mz-btn" id="mz-card-prev"' + (pageIdx <= 0 ? ' disabled' : '') + '>' +
                (isUr() ? SVG.chev : SVG.prev) +
                '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Prev Page', 'پچھلا صفحہ')) + '</span>' +
              '</button>' +
              '<span dir="ltr" style="font-size:0.82rem;font-weight:700;color:var(--mz-muted);">' + (pageIdx + 1) + ' / ' + PAGES.length + '</span>' +
              '<button type="button" class="ae-mz-btn" id="mz-card-next"' + (pageIdx >= PAGES.length - 1 ? ' disabled' : '') + '>' +
                '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Next Page', 'اگلا صفحہ')) + '</span>' +
                (isUr() ? SVG.prev : SVG.chev) +
              '</button>' +
            '</div>' +
          '</section>' +
        '</div>';

      root.querySelectorAll('[data-card-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextIdx = Number(btn.getAttribute('data-card-idx'));
          if (!isNaN(nextIdx) && nextIdx >= 0 && nextIdx < PAGES.length) {
            pageIdx = nextIdx;
            haptic('light');
            paint();
          }
        });
      });

      root.querySelectorAll('[data-card-zoom]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextZoom = Number(btn.getAttribute('data-card-zoom')) || 100;
          if (zoomPct !== nextZoom) {
            zoomPct = nextZoom;
            haptic('light');
            paint();
          }
        });
      });

      var prevBtn = root.querySelector('#mz-card-prev');
      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          if (pageIdx > 0) {
            pageIdx -= 1;
            haptic('light');
            paint();
          }
        });
      }

      var nextBtn = root.querySelector('#mz-card-next');
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          if (pageIdx < PAGES.length - 1) {
            pageIdx += 1;
            haptic('light');
            paint();
          }
        });
      }

      /* Smooth mouse drag-to-pan when zoomed on desktop */
      var vp = root.querySelector('#mz-card-viewport');
      if (vp && isZoomed) {
        var drag = { down: false, sx: 0, sy: 0, sl: 0, st: 0 };
        vp.addEventListener('mousedown', function (e) {
          drag.down = true;
          drag.sx = e.clientX;
          drag.sy = e.clientY;
          drag.sl = vp.scrollLeft;
          drag.st = vp.scrollTop;
          vp.classList.add('is-dragging');
        });
        vp.addEventListener('mousemove', function (e) {
          if (!drag.down) return;
          vp.scrollLeft = drag.sl - (e.clientX - drag.sx);
          vp.scrollTop = drag.st - (e.clientY - drag.sy);
        });
        var stopDrag = function () {
          drag.down = false;
          vp.classList.remove('is-dragging');
        };
        vp.addEventListener('mouseup', stopDrag);
        vp.addEventListener('mouseleave', stopDrag);
      }
    }

    paint();
  }

  /* 7. My Report - Private Muhasabah: 'mamulat-report' (30-Day Heatmap + Breakdown + PIN Confirm + View All) */
  function renderReport(root) {
    runCleanups();
    var m = ensureState().mamulat;
    setBar('My Report', 'میری رپورٹ', 'mamulat', { showSearch: false });

    var pinEntry = '';
    var pinErr = '';
    var selectedMood = 'Peaceful';
    var draftReflection = '';
    var showAllReflections = false;

    function buildExportText() {
      var days = getLast7Days();
      if (isUr()) {
        var urLines = [
          'الاحسان - نجی نقشبندی معمولات رپورٹ',
          'تاریخ: ' + todayKey(),
          'سفر / آرام کا وقفہ: ' + (m.restPause ? 'فعال' : 'بند'),
          'آج کے مکمل معمولات: ' + countTodayDone() + ' از 6',
          '',
          'آج کی فہرست:',
          '- مراقبہ: ' + (m.todayDone.muraqaba ? 'مکمل' : 'باقی') + ' (کل نشستیں: ' + (m.muraqabaSessions || 0) + ')',
          '- تسبیحات: ' + (m.todayDone.tasbiyat ? 'مکمل' : 'باقی'),
          '- تلاوتِ قرآن: ' + (m.todayDone.tilawat ? 'مکمل' : 'باقی'),
          '- وقوفِ قلبی: ' + (m.todayDone.wuquf ? 'مکمل' : 'باقی') + ' (حاضری: ' + (m.wuqufCheckins || 0) + ')',
          '- ربطِ شیخ و شجرہ: ' + (m.todayDone.rabt ? 'مکمل' : 'باقی'),
          '- شام کا محاسبہ: ' + (m.todayDone.report ? 'مکمل' : 'باقی'),
          '',
          'گزشتہ 7 دن کا خلاصہ:'
        ];
        days.forEach(function (d) { urLines.push('  ' + d.key + ': ' + d.done + '/6'); });
        if (m.reflections && m.reflections.length) {
          urLines.push('', 'حالیہ نجی تحریریں:');
          m.reflections.slice(0, 5).forEach(function (r) {
            urLines.push('  [' + r.date + ' ' + (r.time || '') + '] (' + localizeMood(r.mood || 'Peaceful') + ') ' + cleanText(r.text));
          });
        }
        return urLines.join('\n');
      }

      var lines = [
        'AL-EHSAN - PRIVATE NAQSHBANDI MAMULAT REPORT',
        'Date: ' + todayKey(),
        'Rest / Travel Pause: ' + (m.restPause ? 'Active' : 'Off'),
        'Today Completed: ' + countTodayDone() + ' of 6',
        '',
        'Today Checklist:',
        '- Muraqaba: ' + (m.todayDone.muraqaba ? 'Done' : 'Pending') + ' (Total Sessions: ' + (m.muraqabaSessions || 0) + ')',
        '- Tasbiyat: ' + (m.todayDone.tasbiyat ? 'Done' : 'Pending'),
        '- Tilawat: ' + (m.todayDone.tilawat ? 'Done' : 'Pending'),
        '- Wuquf-e-Qalbi: ' + (m.todayDone.wuquf ? 'Done' : 'Pending') + ' (Check-ins: ' + (m.wuqufCheckins || 0) + ')',
        '- Rabt-e-Shaikh & Shajrah: ' + (m.todayDone.rabt ? 'Done' : 'Pending'),
        '- Evening Muhasabah: ' + (m.todayDone.report ? 'Done' : 'Pending'),
        '',
        'Last 7 Days Summary:'
      ];
      days.forEach(function (d) { lines.push('  ' + d.key + ': ' + d.done + '/6'); });
      if (m.reflections && m.reflections.length) {
        lines.push('', 'Recent Reflections (Private):');
        m.reflections.slice(0, 5).forEach(function (r) {
          lines.push('  [' + r.date + ' ' + (r.time || '') + '] (' + (r.mood || 'Reflection') + ') ' + cleanText(r.text));
        });
      }
      return lines.join('\n');
    }

    function buildShaykhPdfHtml(langCode, muridName) {
      var lc = (langCode === 'ur' || langCode === 'roman') ? langCode : 'en';
      var rtl = lc === 'ur';
      var days30 = getLastNDays(30);
      var active30 = days30.filter(function (d) { return d.done > 0; }).length;
      var activePct = Math.round((active30 / 30) * 100);
      var todayDoneCnt = countTodayDone();
      var practiceCounts = { muraqaba: 0, tasbiyat: 0, tilawat: 0, wuquf: 0, rabt: 0, report: 0 };
      days30.forEach(function (d) {
        if (d.map) {
          Object.keys(practiceCounts).forEach(function (pk) {
            if (d.map[pk]) practiceCounts[pk]++;
          });
        }
      });

      var copyMap = {
        en: {
          docTitle: "Private Ma'mulat Report",
          subtitle: '30-Day Spiritual Consistency Summary for Shaykh',
          dateLbl: 'Report Date',
          nameLbl: 'Prepared By',
          statusLbl: 'Mode',
          statusActive: 'Active Routine',
          statusPause: 'Rest / Travel Pause',
          kpiToday: "Today's Ma'mulat",
          kpiActive: '30-Day Active Days',
          kpiMuraqaba: 'Muraqaba Sessions',
          kpiWuquf: 'Wuquf-e-Qalbi Check-ins',
          secToday: "Today's Checklist",
          secBreakdown: '30-Day Practice Consistency',
          secCal: '30-Day Activity Overview',
          secRef: 'Recent Evening Reflections',
          done: 'Done',
          pending: 'Pending',
          daysUnit: 'days',
          noRef: 'No evening reflections recorded yet.',
          legNone: 'None',
          legLow: '1-2',
          legMid: '3-4',
          legFull: '5-6',
          footer: 'Al-Ehsan · Private Ma\'mulat Report · Prepared on Device for Spiritual Guidance',
          items: [
            { k: 'muraqaba', lbl: 'Muraqaba (Silent Contemplation)' },
            { k: 'tasbiyat', lbl: 'Daily Tasbiyat & Awrad' },
            { k: 'tilawat', lbl: "Daily Qur'an Tilawat" },
            { k: 'wuquf', lbl: 'Wuquf-e-Qalbi (Heart Awareness)' },
            { k: 'rabt', lbl: 'Rabt-e-Shaykh & Shajrah' },
            { k: 'report', lbl: 'Evening Muhasabah' }
          ],
          moods: {
            'Peaceful': 'Peaceful',
            'Striving': 'Striving',
            'Grateful': 'Grateful',
            'Seeking Steadiness': 'Seeking Steadiness'
          }
        },
        ur: {
          docTitle: 'نجی معمولات رپورٹ برائے شیخ',
          subtitle: 'گزشتہ 30 دن کی روحانی استقامت کا سادہ خلاصہ',
          dateLbl: 'تاریخِ رپورٹ',
          nameLbl: 'نام',
          statusLbl: 'کیفیت',
          statusActive: 'معمول جاری',
          statusPause: 'سفر / آرام کا وقفہ',
          kpiToday: 'آج کے معمولات',
          kpiActive: '30 دن میں فعال ایام',
          kpiMuraqaba: 'مراقبہ نشستیں',
          kpiWuquf: 'وقوفِ قلبی حاضری',
          secToday: 'آج کے معمولات کی فہرست',
          secBreakdown: 'گزشتہ 30 دن کی کارکردگی',
          secCal: '30 دن کی پابندی کا نقشہ',
          secRef: 'حالیہ شام کا محاسبہ و تاثرات',
          done: 'مکمل',
          pending: 'باقی',
          daysUnit: 'دن',
          noRef: 'ابھی تک کوئی تحریر درج نہیں کی گئی۔',
          legNone: 'خالی',
          legLow: '1-2',
          legMid: '3-4',
          legFull: '5-6',
          footer: 'الاحسان · نجی معمولات رپورٹ · صرف اصلاح و روحانی رہنمائی کے لیے',
          items: [
            { k: 'muraqaba', lbl: 'مراقبہ (خاموش حضوری)' },
            { k: 'tasbiyat', lbl: 'تسبیحات اور روزانہ اوراد' },
            { k: 'tilawat', lbl: 'روزانہ تلاوتِ قرآن' },
            { k: 'wuquf', lbl: 'وقوفِ قلبی' },
            { k: 'rabt', lbl: 'ربطِ شیخ و شجرۂ طیبہ' },
            { k: 'report', lbl: 'شام کا نجی محاسبہ' }
          ],
          moods: {
            'Peaceful': 'پُرسکون',
            'Striving': 'کوشاں',
            'Grateful': 'شکر گزار',
            'Seeking Steadiness': 'طالبِ استقامت'
          }
        },
        roman: {
          docTitle: "Niji Ma'mulat Report (Shaykh ke liye)",
          subtitle: 'Guzishta 30 Din ki Roohani Istiqamat ka Saada Khulasa',
          dateLbl: 'Tareekh',
          nameLbl: 'Naam',
          statusLbl: 'Haalat',
          statusActive: 'Ma\'mul Jaari',
          statusPause: 'Safar / Aaram ka Waqfa',
          kpiToday: "Aaj ke Ma'mulat",
          kpiActive: '30 Din mein Fa\'aal Din',
          kpiMuraqaba: 'Muraqaba Nishistein',
          kpiWuquf: 'Wuquf-e-Qalbi Haazri',
          secToday: "Aaj ke Ma'mulat ki Fehrist",
          secBreakdown: 'Guzishta 30 Din ki Karkardagi',
          secCal: '30 Din ki Pabandi ka Naqsha',
          secRef: 'Haaliya Shaam ka Muhasabah',
          done: 'Mukammal',
          pending: 'Baqi',
          daysUnit: 'din',
          noRef: 'Abhi tak koi tahrir darj nahi ki gayi.',
          legNone: 'Khaali',
          legLow: '1-2',
          legMid: '3-4',
          legFull: '5-6',
          footer: 'Al-Ehsan · Niji Ma\'mulat Report · Sirf Islah aur Roohani Rahnumai ke liye',
          items: [
            { k: 'muraqaba', lbl: 'Muraqaba (Khamosh Huzoori)' },
            { k: 'tasbiyat', lbl: 'Rozana Tasbiyat aur Awrad' },
            { k: 'tilawat', lbl: "Rozana Tilawat-e-Qur'an" },
            { k: 'wuquf', lbl: 'Wuquf-e-Qalbi (Dil ki Haazri)' },
            { k: 'rabt', lbl: 'Rabt-e-Shaykh aur Shajrah' },
            { k: 'report', lbl: 'Shaam ka Niji Muhasabah' }
          ],
          moods: {
            'Peaceful': 'Pursukoon',
            'Striving': 'Koshan',
            'Grateful': 'Shukr Guzar',
            'Seeking Steadiness': 'Talib-e-Istiqamat'
          }
        }
      };

      var tx = copyMap[lc];
      var baseHref = '';
      try { baseHref = new URL('./', global.location.href).href; } catch (_) {}
      var arFontUrl = baseHref + 'fonts/AlQuranNeo5x3.woff2';
      var urFontUrl = baseHref + 'fonts/JameelNooriNastaleeq.woff2';

      function formatRefText(rawTxt) {
        var cleaned = cleanText(rawTxt || '');
        if (lc === 'roman' && /[\u0600-\u06FF]/.test(cleaned)) {
          try {
            var eng = global.RomanUrduEngine || global.ROMAN_URDU_ENGINE;
            if (eng && typeof eng.transliterate === 'function') return eng.transliterate(cleaned);
            if (typeof eng === 'function') return eng(cleaned);
          } catch (_) {}
        }
        return cleaned;
      }

      var refs = (m.reflections || []).slice(0, 10);
      var todayCardsHtml = tx.items.map(function (it) {
        var ok = !!m.todayDone[it.k];
        return '<div class="chk-item ' + (ok ? 'is-done' : 'is-pend') + '">' +
          '<span class="chk-mark">' + (ok ? '✓' : '○') + '</span>' +
          '<span class="chk-lbl">' + esc(it.lbl) + '</span>' +
          '<span class="chk-pill">' + esc(ok ? tx.done : tx.pending) + '</span>' +
        '</div>';
      }).join('');

      var breakdownHtml = tx.items.map(function (it) {
        var cnt = practiceCounts[it.k] || 0;
        var pct = Math.min(100, Math.round((cnt / 30) * 100));
        return '<div class="bar-row">' +
          '<div class="bar-top">' +
            '<span class="bar-name">' + esc(it.lbl) + '</span>' +
            '<span class="bar-val"><span class="num-ltr">' + cnt + ' / 30</span> ' + esc(tx.daysUnit) + ' <span class="num-ltr">(' + pct + '%)</span></span>' +
          '</div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div>' +
        '</div>';
      }).join('');

      var calHtml = days30.map(function (d) {
        var lv = d.done >= 5 ? 'lv3' : (d.done >= 3 ? 'lv2' : (d.done > 0 ? 'lv1' : 'lv0'));
        return '<div class="cal-cell ' + lv + (d.isToday ? ' is-today' : '') + '">' +
          '<span class="cal-num num-ltr">' + d.dayNum + '</span>' +
          '<span class="cal-cnt num-ltr">' + d.done + '/6</span>' +
        '</div>';
      }).join('');

      var refHtml = refs.length
        ? refs.map(function (r) {
            var mLbl = (r.mood && tx.moods[r.mood]) ? tx.moods[r.mood] : (r.mood || '');
            return '<div class="ref-card">' +
              '<div class="ref-meta">' +
                '<span class="ref-date num-ltr">' + esc(r.date + (r.time ? ' · ' + r.time : '')) + '</span>' +
                (mLbl ? '<span class="ref-mood">' + esc(mLbl) + '</span>' : '') +
              '</div>' +
              '<div class="ref-txt">' + esc(formatRefText(r.text)) + '</div>' +
            '</div>';
          }).join('')
        : '<div class="ref-empty">' + esc(tx.noRef) + '</div>';

      var safeName = (muridName || '').trim();

      return '<!DOCTYPE html>' +
        '<html lang="' + (rtl ? 'ur' : 'en') + '" dir="' + (rtl ? 'rtl' : 'ltr') + '">' +
        '<head><meta charset="utf-8">' +
        '<title>' + esc(tx.docTitle) + ' - ' + esc(todayKey()) + '</title>' +
        '<style>' +
          '@font-face{font-family:"AlQuran Neo v5x1";src:url("' + arFontUrl + '") format("woff2");font-weight:400;font-style:normal;}' +
          '@font-face{font-family:"Jameel Noori Nastaleeq";src:url("' + urFontUrl + '") format("woff2");font-weight:400;font-style:normal;}' +
          '@page{size:A4 portrait;margin:' + (rtl ? '10mm 13mm' : '13mm 14mm') + ';}' +
          '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
          '.num-ltr{direction:ltr;unicode-bidi:isolate;}span.num-ltr{display:inline-block;}' +
          'body{margin:0;padding:0;background:#ffffff;color:#17221e;font-family:' + (rtl ? '"Jameel Noori Nastaleeq",serif' : 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif') + ';font-size:' + (rtl ? '13.5px' : '11.5px') + ';line-height:' + (rtl ? '1.62' : '1.48') + ';}' +
          '.page{max-width:760px;margin:0 auto;}' +
          '.header{border:1.5px solid #0c4a38;border-radius:12px;padding:' + (rtl ? '10px 16px 9px' : '14px 18px 12px') + ';background:linear-gradient(180deg,#fbf8f0 0%,#ffffff 100%);margin-bottom:' + (rtl ? '10px' : '14px') + ';position:relative;}' +
          '.header::after{content:"";position:absolute;inset:3px;border:0.75px solid rgba(154,110,31,0.45);border-radius:9px;pointer-events:none;}' +
          '.bismillah{font-family:"AlQuran Neo v5x1",serif;font-weight:400;font-size:' + (rtl ? '18px' : '19px') + ';line-height:1.75;text-align:center;color:#0c4a38;margin-bottom:2px;direction:rtl;}' +
          '.title-row{text-align:center;}' +
          '.title{margin:0;font-size:' + (rtl ? '21px' : '18px') + ';font-weight:' + (rtl ? '400' : '800') + ';color:#0b3b2d;letter-spacing:' + (rtl ? '0' : '0.01em') + ';}' +
          '.subtitle{margin:1px 0 6px;font-size:' + (rtl ? '13.5px' : '11px') + ';color:#6b5730;}' +
          '.meta-strip{display:flex;justify-content:center;gap:16px;flex-wrap:wrap;padding-top:6px;border-top:1px solid rgba(154,110,31,0.28);font-size:' + (rtl ? '12.5px' : '10.5px') + ';color:#3a4a44;}' +
          '.meta-strip strong{color:#0c4a38;font-weight:' + (rtl ? '400' : '700') + ';}' +
          '.kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:' + (rtl ? '10px' : '14px') + ';}' +
          '.kpi{border:1px solid rgba(154,110,31,0.34);border-radius:10px;background:#fcfaf4;padding:' + (rtl ? '7px 6px' : '10px 8px') + ';text-align:center;}' +
          '.kpi-val{font-family:system-ui,-apple-system,sans-serif;font-size:16px;font-weight:800;color:#0c4a38;line-height:1.2;font-variant-numeric:tabular-nums;}' +
          '.kpi-sub{font-family:system-ui,-apple-system,sans-serif;font-size:9.5px;color:#8c6318;font-weight:700;margin-top:1px;}' +
          '.kpi-lbl{font-size:' + (rtl ? '12.5px' : '9.5px') + ';color:#4d5c56;margin-top:2px;}' +
          '.section{margin-bottom:' + (rtl ? '9px' : '13px') + ';page-break-inside:avoid;}' +
          '.sec-head{display:flex;align-items:center;justify-content:space-between;border-bottom:1.25px solid #d9cfb8;padding-bottom:3px;margin-bottom:' + (rtl ? '6px' : '8px') + ';}' +
          '.sec-title{margin:0;font-size:' + (rtl ? '15.5px' : '12.5px') + ';font-weight:' + (rtl ? '400' : '800') + ';color:#0c4a38;}' +
          '.chk-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:' + (rtl ? '5px 8px' : '6px 10px') + ';}' +
          '.chk-item{display:flex;align-items:center;gap:7px;padding:' + (rtl ? '4px 8px' : '6px 9px') + ';border-radius:8px;border:1px solid #e4dccb;background:#fffefb;}' +
          '.chk-item.is-done{border-color:rgba(12,74,56,0.35);background:#f3faf7;}' +
          '.chk-mark{width:17px;height:17px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;font-size:10px;font-weight:800;flex-shrink:0;}' +
          '.chk-item.is-done .chk-mark{background:#0c4a38;color:#ffffff;}' +
          '.chk-item.is-pend .chk-mark{background:#ede7da;color:#7a6f5b;}' +
          '.chk-lbl{flex:1;color:#1b2622;}' +
          '.chk-pill{font-size:' + (rtl ? '11.5px' : '9.5px') + ';font-weight:' + (rtl ? '400' : '700') + ';padding:1px 7px;border-radius:999px;flex-shrink:0;}' +
          '.chk-item.is-done .chk-pill{background:#dff2ea;color:#0b4a38;}' +
          '.chk-item.is-pend .chk-pill{background:#f2ede2;color:#746854;}' +
          '.bar-row{margin-bottom:' + (rtl ? '4px' : '6px') + ';}' +
          '.bar-top{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:2px;}' +
          '.bar-name{color:#1b2622;}' +
          '.bar-val{font-family:' + (rtl ? '"Jameel Noori Nastaleeq",system-ui,sans-serif' : 'system-ui,sans-serif') + ';font-size:' + (rtl ? '11.5px' : '10px') + ';font-weight:' + (rtl ? '400' : '700') + ';color:#855d17;font-variant-numeric:tabular-nums;}' +
          '.bar-val .num-ltr{font-family:system-ui,sans-serif;font-size:10px;font-weight:700;}' +
          '.bar-track{height:6px;background:#efe9dc;border-radius:999px;overflow:hidden;}' +
          '.bar-fill{height:100%;background:linear-gradient(90deg,#0c4a38 0%,#1a7558 100%);border-radius:999px;}' +
          '.cal-grid{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;}' +
          '.cal-cell{border:1px solid #e4dccb;border-radius:6px;padding:3px 2px;text-align:center;font-family:system-ui,sans-serif;}' +
          '.cal-num{display:block;font-size:9px;font-weight:700;color:#2c3b35;}' +
          '.cal-cnt{display:block;font-size:7.5px;color:#62706b;}' +
          '.cal-cell.lv0{background:#faf8f2;}' +
          '.cal-cell.lv1{background:#e4f2ec;border-color:#b8dbcc;}' +
          '.cal-cell.lv2{background:#9ad1bc;border-color:#5ba98d;}' +
          '.cal-cell.lv3{background:#0c4a38;border-color:#0c4a38;}' +
          '.cal-cell.lv3 .cal-num,.cal-cell.lv3 .cal-cnt{color:#ffffff;}' +
          '.cal-cell.is-today{outline:1.5px solid #9a6e1f;outline-offset:1px;}' +
          '.legend{display:flex;align-items:center;gap:10px;font-size:' + (rtl ? '11.5px' : '9.5px') + ';color:#5c6661;}' +
          '.leg-dot{display:inline-block;width:9px;height:9px;border-radius:3px;vertical-align:middle;margin-inline-end:3px;border:1px solid #d5ccb8;}' +
          '.ref-card{border:1px solid #e4dccb;border-inline-start:3px solid #9a6e1f;border-radius:8px;background:#fcfbf7;padding:' + (rtl ? '5px 9px' : '7px 10px') + ';margin-bottom:5px;page-break-inside:avoid;}' +
          '.ref-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:2px;}' +
          '.ref-date{font-family:system-ui,sans-serif;font-size:9.5px;color:#64706b;font-weight:600;}' +
          '.ref-mood{font-size:' + (rtl ? '11.5px' : '9.5px') + ';background:#f3ead7;color:#7a5412;padding:1px 8px;border-radius:999px;font-weight:' + (rtl ? '400' : '700') + ';}' +
          '.ref-txt{white-space:pre-wrap;color:#1b2622;}' +
          '.ref-empty{color:#756d5e;font-style:' + (rtl ? 'normal' : 'italic') + ';padding:6px 0;}' +
          '.footer{margin-top:10px;padding-top:6px;border-top:1px solid rgba(154,110,31,0.35);text-align:center;font-size:' + (rtl ? '12px' : '9.5px') + ';color:#6a6254;}' +
        '</style></head>' +
        '<body><div class="page">' +
          '<header class="header">' +
            '<div class="bismillah">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ</div>' +
            '<div class="title-row">' +
              '<h1 class="title">' + esc(tx.docTitle) + '</h1>' +
              '<div class="subtitle">' + esc(tx.subtitle) + '</div>' +
            '</div>' +
            '<div class="meta-strip">' +
              (safeName ? '<span>' + esc(tx.nameLbl) + ': <strong>' + esc(safeName) + '</strong></span>' : '') +
              '<span>' + esc(tx.dateLbl) + ': <strong class="num-ltr">' + esc(todayKey()) + '</strong></span>' +
              '<span>' + esc(tx.statusLbl) + ': <strong>' + esc(m.restPause ? tx.statusPause : tx.statusActive) + '</strong></span>' +
            '</div>' +
          '</header>' +

          '<section class="kpi-grid">' +
            '<div class="kpi"><div class="kpi-val num-ltr">' + todayDoneCnt + ' / 6</div><div class="kpi-lbl">' + esc(tx.kpiToday) + '</div></div>' +
            '<div class="kpi"><div class="kpi-val num-ltr">' + active30 + ' / 30</div><div class="kpi-sub num-ltr">' + activePct + '%</div><div class="kpi-lbl">' + esc(tx.kpiActive) + '</div></div>' +
            '<div class="kpi"><div class="kpi-val num-ltr">' + (m.muraqabaSessions || 0) + '</div><div class="kpi-lbl">' + esc(tx.kpiMuraqaba) + '</div></div>' +
            '<div class="kpi"><div class="kpi-val num-ltr">' + (m.wuqufCheckins || 0) + '</div><div class="kpi-lbl">' + esc(tx.kpiWuquf) + '</div></div>' +
          '</section>' +

          '<section class="section">' +
            '<div class="sec-head"><h2 class="sec-title">' + esc(tx.secToday) + '</h2></div>' +
            '<div class="chk-grid">' + todayCardsHtml + '</div>' +
          '</section>' +

          '<section class="section">' +
            '<div class="sec-head"><h2 class="sec-title">' + esc(tx.secBreakdown) + '</h2></div>' +
            breakdownHtml +
          '</section>' +

          '<section class="section">' +
            '<div class="sec-head">' +
              '<h2 class="sec-title">' + esc(tx.secCal) + '</h2>' +
              '<div class="legend">' +
                '<span><i class="leg-dot" style="background:#faf8f2;"></i>' + esc(tx.legNone) + '</span>' +
                '<span><i class="leg-dot" style="background:#e4f2ec;"></i>' + esc(tx.legLow) + '</span>' +
                '<span><i class="leg-dot" style="background:#9ad1bc;"></i>' + esc(tx.legMid) + '</span>' +
                '<span><i class="leg-dot" style="background:#0c4a38;border-color:#0c4a38;"></i>' + esc(tx.legFull) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="cal-grid">' + calHtml + '</div>' +
          '</section>' +

          '<section class="section">' +
            '<div class="sec-head"><h2 class="sec-title">' + esc(tx.secRef) + '</h2></div>' +
            refHtml +
          '</section>' +

          '<footer class="footer">' + esc(tx.footer) + '</footer>' +
        '</div></body></html>';
    }

    function exportShaykhPdf(langCode, muridName) {
      var htmlDoc = buildShaykhPdfHtml(langCode, muridName);
      var fname = 'al-ehsan-shaykh-report-' + langCode + '-' + todayKey() + '.pdf';
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.shareWazifaPdf === 'function') {
          global.AndroidBridge.shareWazifaPdf(htmlDoc, fname);
          toast('Preparing PDF report...', 'پی ڈی ایف رپورٹ تیار ہو رہی ہے...');
          return;
        }
      } catch (_) {}

      function openPrintBlobWindow(docHtml) {
        if (typeof Blob !== 'function' || !global.URL || typeof global.URL.createObjectURL !== 'function') {
          return false;
        }
        var blob = new Blob([docHtml], { type: 'text/html;charset=utf-8' });
        var blobUrl = global.URL.createObjectURL(blob);
        var win = global.open(blobUrl, '_blank');
        if (!win) {
          try { global.URL.revokeObjectURL(blobUrl); } catch (_) {}
          return false;
        }
        var printed = false;
        var triggerPrint = function () {
          if (printed) return;
          printed = true;
          try { win.focus(); win.print(); } catch (_) {}
          setTimeout(function () { try { global.URL.revokeObjectURL(blobUrl); } catch (_) {} }, 60000);
        };
        try { win.addEventListener('load', function () { setTimeout(triggerPrint, 200); }, { once: true }); } catch (_) {}
        setTimeout(triggerPrint, 550);
        return true;
      }

      try {
        var oldFrame = document.getElementById('ae-mz-pdf-frame');
        if (oldFrame && oldFrame.parentNode) oldFrame.parentNode.removeChild(oldFrame);
        var iframe = document.createElement('iframe');
        iframe.id = 'ae-mz-pdf-frame';
        iframe.setAttribute('aria-hidden', 'true');
        iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
        var didPrint = false;
        var runPrint = function () {
          if (didPrint) return;
          didPrint = true;
          try {
            if (!iframe.contentWindow) throw new Error('No iframe window');
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
          } catch (_) {
            if (!openPrintBlobWindow(htmlDoc)) {
              toast('Unable to open PDF print dialog.', 'پی ڈی ایف ڈائیلاگ کھل نہیں سکا۔');
            }
          }
        };
        iframe.addEventListener('load', function () {
          var iDoc = iframe.contentWindow && iframe.contentWindow.document;
          if (iDoc && iDoc.fonts && iDoc.fonts.ready) {
            Promise.race([iDoc.fonts.ready, new Promise(function (res) { setTimeout(res, 900); })]).then(function () {
              setTimeout(runPrint, 120);
            });
          } else {
            setTimeout(runPrint, 300);
          }
        }, { once: true });
        iframe.srcdoc = htmlDoc;
        document.body.appendChild(iframe);
        toast('Choose Save as PDF in the print dialog.', 'پرنٹ ونڈو میں Save as PDF منتخب کریں۔');
      } catch (_) {
        if (!openPrintBlobWindow(htmlDoc)) {
          toast('Unable to open PDF print dialog.', 'پی ڈی ایف ڈائیلاگ کھل نہیں سکا۔');
        }
      }
    }

    function openPdfLangPicker() {
      var pickedLang = isUr() ? 'ur' : 'en';
      var sheetHtml =
        '<div class="ae-mz-sheet" id="mz-pdf-picker">' +
          '<p style="margin:0 0 8px;font-size:0.86rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
            esc(L('Select language for the Shaykh PDF report:', 'شیخ کے لیے پی ڈی ایف رپورٹ کی زبان منتخب کریں:')) +
          '</p>' +
          '<div style="display:grid;grid-template-columns:1fr;gap:8px;" role="radiogroup" aria-label="PDF Language">' +
            '<button type="button" class="ae-mz-btn' + (pickedLang === 'en' ? ' ae-mz-btn-primary' : '') + '" data-pdf-lang="en" style="justify-content:space-between;width:100%;">' +
              '<span><strong>English</strong></span><span style="font-size:0.78rem;opacity:0.85;">Clean English Report</span>' +
            '</button>' +
            '<button type="button" class="ae-mz-btn' + (pickedLang === 'ur' ? ' ae-mz-btn-primary' : '') + '" data-pdf-lang="ur" style="justify-content:space-between;width:100%;">' +
              '<span class="ae-ur" style="font-size:1.15rem;">اردو</span><span class="ae-ur" style="font-size:0.95rem;opacity:0.85;">نستعلیق اردو رپورٹ</span>' +
            '</button>' +
            '<button type="button" class="ae-mz-btn' + (pickedLang === 'roman' ? ' ae-mz-btn-primary' : '') + '" data-pdf-lang="roman" style="justify-content:space-between;width:100%;">' +
              '<span><strong>Roman Urdu</strong></span><span style="font-size:0.78rem;opacity:0.85;">Aasaan Roman Urdu Report</span>' +
            '</button>' +
          '</div>' +
          '<div style="margin-top:6px;">' +
            '<label for="mz-pdf-name" style="display:block;font-size:0.8rem;font-weight:700;color:var(--mz-muted);margin-bottom:4px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Name on Report (Optional)', 'رپورٹ پر نام (اختیاری)')) +
            '</label>' +
            '<input type="text" id="mz-pdf-name" class="ae-mz-input" maxlength="60" placeholder="' + esc(L('Leave blank to keep anonymous', 'خالی چھوڑیں اگر نام نہ لکھنا ہو')) + '"/>' +
          '</div>' +
          '<button type="button" class="ae-mz-btn ae-mz-btn-gold" id="mz-pdf-go" style="width:100%;margin-top:8px;">' +
            SVG.print + ' <span>' + esc(L('Download PDF', 'پی ڈی ایف ڈاؤن لوڈ')) + '</span>' +
          '</button>' +
        '</div>';

      if (AE && typeof AE.openSheet === 'function') {
        AE.openSheet(L('Download PDF', 'پی ڈی ایف ڈاؤن لوڈ'), sheetHtml, function (bodyEl) {
          var box = (bodyEl && bodyEl.querySelector('#mz-pdf-picker')) || document.getElementById('mz-pdf-picker');
          if (!box) return;
          box.querySelectorAll('[data-pdf-lang]').forEach(function (b) {
            b.addEventListener('click', function () {
              pickedLang = b.getAttribute('data-pdf-lang') || 'en';
              haptic('light');
              box.querySelectorAll('[data-pdf-lang]').forEach(function (x) {
                x.classList.toggle('ae-mz-btn-primary', x.getAttribute('data-pdf-lang') === pickedLang);
              });
            });
          });
          var goBtn = box.querySelector('#mz-pdf-go');
          if (goBtn) {
            goBtn.addEventListener('click', function () {
              var nmInp = box.querySelector('#mz-pdf-name');
              var nm = nmInp ? nmInp.value.trim() : '';
              if (AE && typeof AE.closeSheet === 'function') AE.closeSheet();
              exportShaykhPdf(pickedLang, nm);
            });
          }
        });
      } else {
        exportShaykhPdf(pickedLang, '');
      }
    }

    function downloadFile(filename, content, mime) {
      try {
        if (global.AndroidBridge) {
          var isJson = /\.json$/i.test(filename) || (mime && mime.indexOf('json') !== -1);
          if (isJson && typeof global.AndroidBridge.exportBackupJson === 'function') {
            global.AndroidBridge.exportBackupJson(content, filename);
            toast('Report exported: ' + filename, 'رپورٹ ایکسپورٹ ہو گئی۔');
            return;
          }
          if (typeof global.AndroidBridge.shareText === 'function') {
            global.AndroidBridge.shareText(L("Al-Ehsan Private Ma'mulat Report", 'الاحسان نجی معمولات رپورٹ'), content);
            toast('Opening share options for report.', 'رپورٹ شیئر کرنے کے اختیارات کھل رہے ہیں۔');
            return;
          }
          if (typeof global.AndroidBridge.exportBackupJson === 'function') {
            global.AndroidBridge.exportBackupJson(content, filename);
            toast('Report exported: ' + filename, 'رپورٹ ایکسپورٹ ہو گئی۔');
            return;
          }
        }
        var blob = new Blob([content], { type: mime });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 300);
        toast('Report exported: ' + filename, 'رپورٹ ڈاؤن لوڈ ہو گئی۔');
      } catch (_) {
        copyStr(content, 'Copied report to clipboard', 'رپورٹ کاپی ہو گئی');
      }
    }

    function paintPinGate() {
      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<section class="ae-mz-card" style="text-align:center;padding:24px 16px;">' +
            '<div style="width:52px;height:52px;border-radius:16px;background:var(--accent-soft,rgba(184,138,54,0.14));color:var(--mz-gold);display:flex;align-items:center;justify-content:center;margin:0 auto 12px;">' + SVG.lock + '</div>' +
            '<h3 style="margin:0 0 6px;font-size:1.1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Private Muhasabah Locked', 'نجی محاسبہ مقفل ہے')) +
            '</h3>' +
            '<p style="font-size:0.86rem;color:var(--mz-muted);margin:0;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Enter your 4-digit on-device PIN to view your private report.', 'اپنی نجی رپورٹ دیکھنے کے لیے 4 ہندسوں کا پن درج کریں۔')) +
            '</p>' +
            '<div class="ae-mz-pin-dots" aria-label="PIN digits">' +
              [0, 1, 2, 3].map(function (i) {
                return '<span class="ae-mz-pin-dot' + (i < pinEntry.length ? ' filled' : '') + '"></span>';
              }).join('') +
            '</div>' +
            (pinErr ? '<div style="color:var(--danger,#9f1239);font-size:0.84rem;font-weight:600;margin-bottom:10px;">' + esc(pinErr) + '</div>' : '') +
            '<div class="ae-mz-keypad">' +
              ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '←'].map(function (k) {
                return '<button type="button" class="ae-mz-key" data-pin-key="' + k + '">' + k + '</button>';
              }).join('') +
            '</div>' +
          '</section>' +
        '</div>';

      root.querySelectorAll('[data-pin-key]').forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-pin-key');
          pinErr = '';
          if (k === 'C') pinEntry = '';
          else if (k === '←') pinEntry = pinEntry.slice(0, -1);
          else if (pinEntry.length < 4) pinEntry += k;
          haptic('light');
          if (pinEntry.length === 4) {
            if (pinEntry === m.privatePin) {
              pinSessionUnlocked = true;
              pinEntry = '';
              haptic('success', true);
              paintUnlocked();
              return;
            }
            pinErr = L('Incorrect PIN. Please try again.', 'غلط پن۔ دوبارہ کوشش کریں۔');
            pinEntry = '';
          }
          paintPinGate();
        });
      });
    }

    function paintUnlocked() {
      var checklist = [
        { k: 'muraqaba', en: 'Muraqaba (Silent Contemplation)', ur: 'مراقبہ (خاموش حضوری)' },
        { k: 'tasbiyat', en: 'Tasbiyat & Daily Awrad', ur: 'تسبیحات اور روزانہ اوراد' },
        { k: 'tilawat', en: "Daily Qur'an Tilawat", ur: 'روزانہ تلاوتِ قرآن' },
        { k: 'wuquf', en: 'Wuquf-e-Qalbi (Heart Awareness)', ur: 'وقوفِ قلبی' },
        { k: 'rabt', en: 'Rabt-e-Shaikh & Shajrah', ur: 'ربطِ شیخ و شجرۂ طیبہ' },
        { k: 'report', en: 'Evening Muhasabah Reflection', ur: 'شام کا نجی محاسبہ' }
      ];
      var moods = [
        { id: 'Peaceful', ur: 'پُرسکون' },
        { id: 'Striving', ur: 'کوشاں' },
        { id: 'Grateful', ur: 'شکر گزار' },
        { id: 'Seeking Steadiness', ur: 'طالبِ استقامت' }
      ];

      var days30 = getLastNDays(30);
      var active30 = days30.filter(function (d) { return d.done > 0; }).length;
      var practiceCounts = { muraqaba: 0, tasbiyat: 0, tilawat: 0, wuquf: 0, rabt: 0, report: 0 };
      days30.forEach(function (d) {
        if (d.map) {
          Object.keys(practiceCounts).forEach(function (pk) {
            if (d.map[pk]) practiceCounts[pk]++;
          });
        }
      });

      var visibleReflections = showAllReflections ? m.reflections : m.reflections.slice(0, 10);

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<section class="ae-mz-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
              '<h3 style="margin:0;font-size:1.02rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(L("Today's 6-Item Ma'mulat (" + countTodayDone() + '/6)', 'آج کے معمولات (' + countTodayDone() + '/6)')) +
              '</h3>' +
              '<span style="font-size:0.78rem;color:var(--mz-muted);display:inline-flex;align-items:center;gap:4px;">' + SVG.lock + ' ' + esc(L('Private · On-Device Only', 'نجی · صرف فون میں')) + '</span>' +
            '</div>' +
            (m.restPause
              ? '<div class="ae-mz-pause-badge" style="margin-bottom:10px;">' + esc(L('Rest / Travel Pause Active - No Streak Pressure', 'سفر / آرام کا وقفہ فعال')) + '</div>'
              : '') +
            buildWeekStripHTML() +
            '<div>' +
              checklist.map(function (c) {
                var on = !!m.todayDone[c.k];
                return '<div class="ae-mz-check-row">' +
                  '<button type="button" class="ae-mz-checkbox' + (on ? ' checked' : '') + '" data-rep-chk="' + c.k + '" aria-label="' + esc(c.en) + '">' + (on ? SVG.check : '') + '</button>' +
                  '<div style="flex:1;font-size:0.94rem;font-weight:600;color:var(--mz-text);padding-top:3px;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(c.en, c.ur)) + '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</section>' +

          '<section class="ae-mz-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
              '<h3 style="margin:0;font-size:0.98rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(L('30-Day Istiqamah Heatmap', '30 دن کی استقامت کا نقشہ')) +
              '</h3>' +
              '<span style="font-size:0.8rem;font-weight:700;color:var(--mz-emerald);">' +
                esc(L(active30 + ' / 30 active days', active30 + ' / 30 فعال ایام')) +
              '</span>' +
            '</div>' +
            '<div class="ae-mz-heatmap" aria-label="' + esc(L('30-day consistency heatmap', '30 دن کی استقامت')) + '">' +
              days30.map(function (d) {
                var lvl = d.done >= 5 ? ' lvl3' : (d.done >= 3 ? ' lvl2' : (d.done > 0 ? ' lvl1' : ''));
                return '<div class="ae-mz-hcell' + lvl + (d.isToday ? ' today' : '') + '" title="' + esc(d.key + ': ' + d.done + '/6') + '">' + d.dayNum + '</div>';
              }).join('') +
            '</div>' +
            '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--mz-border);">' +
              '<div style="font-size:0.84rem;font-weight:700;color:var(--mz-muted);margin-bottom:8px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(L('30-Day Practice Breakdown', 'گزشتہ 30 دن کی کارکردگی')) +
              '</div>' +
              checklist.map(function (c) {
                var cnt = practiceCounts[c.k] || 0;
                var pct = Math.min(100, Math.round((cnt / 30) * 100));
                return '<div class="ae-mz-bar-row">' +
                  '<div style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--mz-text);">' +
                    '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(c.en, c.ur)) + '</span>' +
                    '<span style="font-weight:700;color:var(--mz-gold);">' + cnt + '/30</span>' +
                  '</div>' +
                  '<div class="ae-mz-bar-track"><div class="ae-mz-bar-fill" style="width:' + pct + '%;"></div></div>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</section>' +

          '<section class="ae-mz-card">' +
            '<h3 style="margin:0 0 6px;font-size:1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Evening Reflection Journal', 'شام کا نجی محاسبہ و روزنامچہ')) +
            '</h3>' +
            '<p style="font-size:0.82rem;color:var(--mz-muted);margin:0 0 8px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('What brought your heart closest to Allah today? Stored privately on this device.', 'آج کون سا عمل دل کو اللہ کے قریب لایا؟ یہ تحریر صرف آپ کے فون میں محفوظ رہتی ہے۔')) +
            '</p>' +
            '<div class="ae-mz-pill-row">' +
              moods.map(function (md) {
                return '<button type="button" class="ae-mz-pill' + (selectedMood === md.id ? ' active' : '') + '" data-mood="' + esc(md.id) + '">' + esc(L(md.id, md.ur)) + '</button>';
              }).join('') +
            '</div>' +
            '<textarea id="mz-ref-text" class="ae-mz-textarea" placeholder="' + esc(L('Write a brief private reflection...', 'مختصر نجی محاسبہ تحریر کریں...')) + '">' + esc(draftReflection) + '</textarea>' +
            '<div class="ae-mz-btn-row" style="margin-top:10px;">' +
              '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-save-ref" style="flex:1 1 180px;">' +
                SVG.check + ' <span>' + esc(L('Save Evening Reflection', 'محاسبہ محفوظ کریں')) + '</span>' +
              '</button>' +
            '</div>' +
            (m.reflections.length
              ? '<div style="margin-top:14px;border-top:1px solid var(--mz-border);padding-top:10px;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
                    '<div style="font-size:0.84rem;font-weight:700;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Saved Reflections (' + m.reflections.length + ')', 'محفوظ تحریریں (' + m.reflections.length + ')')) + '</div>' +
                  '</div>' +
                  visibleReflections.map(function (r) {
                    return '<div style="padding:10px 12px;border-radius:12px;background:var(--mz-card-2);margin-bottom:8px;border:1px solid var(--mz-border);">' +
                      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:0.76rem;color:var(--mz-muted);margin-bottom:4px;">' +
                        '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(r.date + (r.time ? ' · ' + r.time : '') + (r.mood ? ' · ' + localizeMood(r.mood) : '')) + '</span>' +
                        '<button type="button" data-del-ref="' + esc(r.id) + '" style="min-height:40px;min-width:48px;border:none;background:transparent;color:var(--danger,#9f1239);font-weight:700;cursor:pointer;">' + esc(L('Delete', 'حذف')) + '</button>' +
                      '</div>' +
                      '<div style="font-size:0.9rem;color:var(--mz-text);white-space:pre-wrap;line-height:1.5;">' + escClean(r.text) + '</div>' +
                    '</div>';
                  }).join('') +
                  (m.reflections.length > 10
                    ? '<button type="button" class="ae-mz-btn" id="mz-toggle-all-refs" style="width:100%;margin-top:4px;">' +
                        esc(showAllReflections
                          ? L('Show Recent 10 Reflections', 'حالیہ 10 تحریریں دکھائیں')
                          : L('View All Reflections (' + m.reflections.length + ')', 'تمام تحریریں دیکھیں (' + m.reflections.length + ')')) +
                      '</button>'
                    : '') +
                '</div>'
              : '') +
          '</section>' +

          '<section class="ae-mz-card">' +
            '<h3 style="margin:0 0 6px;font-size:1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Export Private Report for Shaykh', 'شیخ کے لیے نجی رپورٹ ایکسپورٹ')) +
            '</h3>' +
            '<p style="font-size:0.82rem;color:var(--mz-muted);margin:0 0 10px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Copy a clean summary, download text, or save a PDF report in English, Urdu, or Roman Urdu.', 'مرتب خلاصہ کاپی کریں، ٹیکسٹ محفوظ کریں یا انگریزی، اردو یا رومن اردو میں پی ڈی ایف ڈاؤن لوڈ کریں۔')) +
            '</p>' +
            '<div class="ae-mz-btn-row">' +
              '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-exp-pdf">' + SVG.print + ' <span>' + esc(L('Download PDF', 'پی ڈی ایف ڈاؤن لوڈ')) + '</span></button>' +
              '<button type="button" class="ae-mz-btn ae-mz-btn-gold" id="mz-exp-copy">' + SVG.copy + ' <span>' + esc(L('Copy Summary', 'خلاصہ کاپی')) + '</span></button>' +
              '<button type="button" class="ae-mz-btn" id="mz-exp-txt">' + esc(L('Download .txt', 'ٹیکسٹ ڈاؤن لوڈ')) + '</button>' +
            '</div>' +
          '</section>' +

          '<section class="ae-mz-card">' +
            '<div style="display:flex;flex-direction:column;gap:10px;">' +
              '<div>' +
                '<div style="font-weight:700;font-size:0.94rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('4-Digit Private PIN Lock', '4 ہندسوں کا نجی پن لاک')) + '</div>' +
                '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(m.privatePin ? L('Active on this device', 'اس ڈیوائس پر فعال ہے') : L('Optional privacy lock for My Report', 'نجی رپورٹ کے لیے اختیاری تالا')) + '</div>' +
              '</div>' +
              '<div class="ae-mz-btn-row">' +
                '<input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" id="mz-pin-input" class="ae-mz-input" style="width:112px;text-align:center;" placeholder="' + esc(L('4 digits', '4 ہندسے')) + '" aria-label="' + esc(L('New 4-digit PIN', 'نیا 4 ہندسوں کا پن')) + '"/>' +
                '<input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" id="mz-pin-confirm" class="ae-mz-input" style="width:124px;text-align:center;" placeholder="' + esc(L('Confirm PIN', 'پن کی تصدیق')) + '" aria-label="' + esc(L('Confirm 4-digit PIN', 'پن کی تصدیق کریں')) + '"/>' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-pin-save">' + esc(L(m.privatePin ? 'Update PIN' : 'Set PIN', 'پن محفوظ')) + '</button>' +
                (m.privatePin ? '<button type="button" class="ae-mz-btn" id="mz-pin-clear">' + esc(L('Remove', 'ہٹائیں')) + '</button>' : '') +
              '</div>' +
            '</div>' +
          '</section>' +
        '</div>';

      var refInputEl = root.querySelector('#mz-ref-text');
      if (refInputEl) {
        refInputEl.addEventListener('input', function () {
          draftReflection = refInputEl.value;
        });
      }

      root.querySelectorAll('[data-rep-chk]').forEach(function (b) {
        b.addEventListener('click', function () {
          var taNow = root.querySelector('#mz-ref-text');
          if (taNow) draftReflection = taNow.value;
          var k = b.getAttribute('data-rep-chk');
          m.todayDone[k] = !m.todayDone[k];
          syncTodayHistory();
          haptic('light');
          paintUnlocked();
        });
      });

      root.querySelectorAll('[data-mood]').forEach(function (b) {
        b.addEventListener('click', function () {
          var taNow = root.querySelector('#mz-ref-text');
          if (taNow) draftReflection = taNow.value;
          selectedMood = b.getAttribute('data-mood');
          paintUnlocked();
        });
      });

      var saveRef = root.querySelector('#mz-save-ref');
      if (saveRef) {
        saveRef.addEventListener('click', function () {
          var ta = root.querySelector('#mz-ref-text');
          var val = ta ? ta.value.trim() : '';
          if (!val) {
            toast('Please write a brief reflection first.', 'براہ کرم پہلے مختصر تحریر لکھیں۔');
            return;
          }
          var now = new Date();
          var hh = String(now.getHours());
          var mm = String(now.getMinutes());
          m.reflections.unshift({
            id: 'ref_' + Date.now(),
            date: todayKey(),
            time: (hh.length < 2 ? '0' + hh : hh) + ':' + (mm.length < 2 ? '0' + mm : mm),
            mood: selectedMood,
            text: val
          });
          draftReflection = '';
          m.todayDone.report = true;
          syncTodayHistory();
          haptic('success', true);
          toast('Evening reflection saved privately.', 'شام کا محاسبہ محفوظ ہو گیا۔');
          paintUnlocked();
        });
      }

      var togAll = root.querySelector('#mz-toggle-all-refs');
      if (togAll) {
        togAll.addEventListener('click', function () {
          showAllReflections = !showAllReflections;
          paintUnlocked();
        });
      }

      root.querySelectorAll('[data-del-ref]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-del-ref');
          m.reflections = m.reflections.filter(function (x) { return x.id !== id; });
          saveState();
          paintUnlocked();
        });
      });

      var expPdf = root.querySelector('#mz-exp-pdf');
      if (expPdf) expPdf.addEventListener('click', function () {
        haptic('light');
        openPdfLangPicker();
      });
      var expCopy = root.querySelector('#mz-exp-copy');
      if (expCopy) expCopy.addEventListener('click', function () {
        copyStr(buildExportText(), 'Private report copied for Shaykh.', 'نجی رپورٹ کاپی ہو گئی۔');
      });
      var expTxt = root.querySelector('#mz-exp-txt');
      if (expTxt) expTxt.addEventListener('click', function () {
        downloadFile('al-ehsan-mamulat-' + todayKey() + '.txt', buildExportText(), 'text/plain;charset=utf-8');
      });

      var pinSave = root.querySelector('#mz-pin-save');
      if (pinSave) {
        pinSave.addEventListener('click', function () {
          var inp = root.querySelector('#mz-pin-input');
          var conf = root.querySelector('#mz-pin-confirm');
          var v = inp ? inp.value.replace(/\D/g, '') : '';
          var c = conf ? conf.value.replace(/\D/g, '') : '';
          if (v.length !== 4) {
            toast('Please enter exactly 4 numeric digits.', 'براہ کرم 4 ہندسے درج کریں۔');
            return;
          }
          if (c !== v) {
            toast('PIN confirmation does not match. Please re-enter.', 'دونوں پن مماثل نہیں ہیں۔ دوبارہ درج کریں۔');
            haptic('error', true);
            return;
          }
          m.privatePin = v;
          pinSessionUnlocked = true;
          saveState();
          haptic('success', true);
          toast('Private 4-digit PIN lock saved.', '4 ہندسوں کا نجی پن محفوظ ہو گیا۔');
          paintUnlocked();
        });
      }
      var pinClr = root.querySelector('#mz-pin-clear');
      if (pinClr) {
        pinClr.addEventListener('click', function () {
          m.privatePin = '';
          pinSessionUnlocked = false;
          saveState();
          toast('Private PIN lock removed.', 'نجی پن ختم کر دیا گیا۔');
          paintUnlocked();
        });
      }
    }

    if (m.privatePin && !pinSessionUnlocked) paintPinGate();
    else paintUnlocked();
  }

  /* ========================================================================
     PRODUCT 3: ZIKR & WAZAIF (PLATE 08)
     ======================================================================== */
  function getAzkarProgress(listKey) {
    var data = (global.MASNOON_AZKAR && Array.isArray(global.MASNOON_AZKAR[listKey])) ? global.MASNOON_AZKAR[listKey] : [];
    var counts = ensureState().zikr.azkarDone;
    var done = 0;
    for (var i = 0; i < data.length; i++) {
      var item = data[i];
      if ((counts[item.id] || 0) >= (item.count || 1)) done++;
    }
    return { done: done, total: data.length };
  }

  /* 1. Product Hub: 'zikr' (Plate 08 Left) */
  function renderZikrHub(root) {
    runCleanups();
    ensureState();
    setBar('Zikr & Wazaif', 'ذکر و وظائف', 'zikr', { showSearch: true });

    var isMorning = new Date().getHours() < 12;
    var activePeriod = isMorning ? 'morning' : 'evening';
    var prog = getAzkarProgress(activePeriod);
    var rightNowView = isMorning ? 'zikr-morning' : 'zikr-evening';
    var rightNowLabelEn = 'Right Now · ' + (isMorning ? 'Morning Azkar' : 'Evening Azkar') + ' (' + prog.done + '/' + prog.total + ' Done)';
    var rightNowLabelUr = 'اس وقت · ' + (isMorning ? 'صبح کے اذکار' : 'شام کے اذکار') + ' (' + prog.done + '/' + prog.total + ' مکمل)';

    var tiles = [
      { view: 'zikr-tasbeeh', icon: icon('tasbeeh'), tEn: 'Smart Tasbeeh', tUr: 'سمارٹ تسبیح', sEn: 'Eyes-Free Counter', sUr: 'بغیر دیکھے گنتی اور والیوم' },
      { view: 'zikr-adaab', icon: icon('adaab'), tEn: 'Adaab-e-Zikr', tUr: 'آدابِ ذکر', sEn: 'Etiquette & Virtues', sUr: 'ذکر کے آداب و فضائل' },
      { view: 'zikr-morning', icon: icon('morning'), tEn: 'Morning Azkar', tUr: 'صبح کے اذکار', sEn: 'Authentic Adhkar', sUr: 'مسنون صبح کی دعائیں' },
      { view: 'zikr-evening', icon: icon('evening'), tEn: 'Evening Azkar', tUr: 'شام کے اذکار', sEn: 'Night Shield & Duas', sUr: 'شام و رات کا حصار' },
      { view: 'zikr-quranic', icon: icon('wazaif'), tEn: 'Quranic Wazaif', tUr: 'قرآنی وظائف', sEn: 'Manzil · Shifa · 40', sUr: 'منزل · شفا · 40 ربّنا' },
      { view: 'zikr-misc', icon: icon('misc'), tEn: 'Misc. Zikr', tUr: 'متفرق اذکار', sEn: 'Litanies · 99 Names', sUr: 'حزب البحر · 99 اسماء' }
    ];

    root.innerHTML =
      '<div class="ae-mz-wrap">' +
        '<button type="button" class="ae-mz-rightnow" id="mz-rightnow-btn" style="background-image:url(\'art/nafi/hero_parchment.webp\');">' +
          '<span class="ae-mz-rightnow-left">' +
            '<span class="ae-mz-rightnow-dot" aria-hidden="true"></span>' +
            '<span class="ae-mz-rightnow-text' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(rightNowLabelEn, rightNowLabelUr)) + '</span>' +
          '</span>' +
          SVG.chev +
        '</button>' +

        '<div class="ae-mz-grid6">' +
          tiles.map(function (t) {
            return '<button type="button" class="ae-mz-tile" data-nav="' + t.view + '">' +
              '<span class="ae-mz-tile-icon" aria-hidden="true">' + t.icon + '</span>' +
              '<div class="ae-mz-tile-copy">' +
                '<div class="ae-mz-tile-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(t.tEn, t.tUr)) + '</div>' +
                '<div class="ae-mz-tile-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(t.sEn, t.sUr)) + '</div>' +
              '</div>' +
            '</button>';
          }).join('') +
        '</div>' +
      '</div>';

    var rn = root.querySelector('#mz-rightnow-btn');
    if (rn) rn.addEventListener('click', function () { AE.navigate(rightNowView); });
    root.querySelectorAll('[data-nav]').forEach(function (b) {
      b.addEventListener('click', function () { AE.navigate(b.getAttribute('data-nav')); });
    });
  }

  /* 2. Eyes-Free Smart Tasbeeh: 'zikr-tasbeeh' (Plate 08 Right - 33 Shaded Beads + Full Zone Tap + Sound Click) */
  function getActiveTasbeehMeta() {
    var z = ensureState().zikr;
    var preset = TASBEEH_PRESETS[z.presetId] || TASBEEH_PRESETS.fatimah;
    if (preset.isFatimah) {
      var idx = Math.max(0, Math.min(2, z.stepIdx || 0));
      var step = FATIMAH_STEPS[idx];
      return {
        isFatimah: true,
        stepIndex: idx,
        stepLabel: L('Step ' + (idx + 1) + '/3 · ' + step.labelEn, 'مرحلہ ' + (idx + 1) + '/3 · ' + step.labelUr),
        target: step.target,
        arabic: step.arabic,
        tr: step.tr,
        en: step.en,
        ur: step.ur,
        audio: resolveLocalAudio(step.arabic, step.audio, '')
      };
    }
    if (preset.isCustom) {
      var customAr = z.customArabic || 'سُبْحَانَ اللّٰهِ وَبِحَمْدِهٖ';
      return {
        isCustom: true,
        stepLabel: z.customTitle || L('Custom Target', 'اپنی مرضی کی تسبیح'),
        target: Math.max(1, Number(z.customTarget) || 100),
        arabic: customAr,
        tr: z.customTitle || '',
        en: '',
        ur: '',
        audio: resolveLocalAudio(customAr, '', '')
      };
    }
    return {
      stepLabel: L(preset.nameEn, preset.nameUr),
      target: preset.target,
      arabic: preset.arabic,
      tr: preset.tr,
      en: preset.en,
      ur: preset.ur,
      audio: resolveLocalAudio(preset.arabic, preset.audio, '')
    };
  }

  var TASBEEH_TAP_GUARD_MS = 500;
  var _lastTasbeehTapMs = 0;

  function tasbeehNowMs() {
    try {
      if (global.performance && typeof global.performance.now === 'function') {
        return global.performance.now();
      }
    } catch (_) {}
    return Date.now();
  }

  function advanceNextDhikr() {
    var z = ensureState().zikr;
    if (z.presetId === 'fatimah') {
      z.stepIdx = ((z.stepIdx || 0) + 1) % 3;
      z.count = 0;
    } else {
      var order = ['fatimah', 'istighfar', 'durood', 'subhanallah', 'tahlil', 'custom'];
      var idx = order.indexOf(z.presetId);
      z.presetId = order[(idx + 1) % order.length];
      z.stepIdx = 0;
      z.count = 0;
    }
    _lastTasbeehTapMs = 0;
    z.target = getActiveTasbeehMeta().target;
    saveState();
    haptic('light');
    if (currentTasbeehPainter) currentTasbeehPainter(false);
  }

  function tasbeehIncrement(fromHardwareKey) {
    var z = ensureState().zikr;
    if (fromHardwareKey && !z.volKey) return false;

    // Monotonic >500ms anti-rapid-tap guard (matches MyQuran COUNTER_COOLDOWN_MS)
    var nowMs = tasbeehNowMs();
    if (_lastTasbeehTapMs > 0 && (nowMs - _lastTasbeehTapMs) <= TASBEEH_TAP_GUARD_MS) {
      return false;
    }
    _lastTasbeehTapMs = nowMs;

    var meta = getActiveTasbeehMeta();
    z.count = (z.count || 0) + 1;
    z.totalToday = (z.totalToday || 0) + 1;
    z.totalLifetime = (z.totalLifetime || 0) + 1;
    z.target = meta.target;

    var hitTarget = z.count === meta.target;
    var milestone = (z.count === 33 || z.count === 66 || z.count === 99 || z.count === 100 || hitTarget);

    if (z.soundClick) {
      playWarmChime(milestone ? 'milestone' : 'bead');
    }

    if (hitTarget) {
      haptic('success');
      if (meta.isFatimah && z.autoAdvance) {
        if (meta.stepIndex < 2) {
          z.stepIdx = meta.stepIndex + 1;
          z.count = 0;
          z.target = FATIMAH_STEPS[z.stepIdx].target;
          toast(
            'Completed! Advancing to ' + FATIMAH_STEPS[z.stepIdx].labelEn,
            'مکمل! اگلا ذکر: ' + FATIMAH_STEPS[z.stepIdx].labelUr
          );
        } else {
          toast('Tasbeeh-e-Fatimah (33/33/34) completed!', 'تسبیحِ فاطمہ مکمل ہو گئی!');
        }
      } else {
        toast('Target reached (' + meta.target + ')!', 'مقررہ تعداد (' + meta.target + ') مکمل ہو گئی!');
      }
    } else if (milestone) {
      haptic('medium');
    } else {
      haptic('light');
    }

    saveState();
    if (currentTasbeehPainter) currentTasbeehPainter(true);
    return true;
  }

  function renderTasbeeh(root) {
    runCleanups();
    var z = ensureState().zikr;
    setBar('Smart Tasbeeh', 'سمارٹ تسبیح', 'zikr', { showSearch: false });
    setVolumeTasbeehBridge(Boolean(z.volKey));

    function paint(didPulse) {
      var meta = getActiveTasbeehMeta();
      var countNow = z.count || 0;
      var pct = Math.min(1, countNow / meta.target);
      var r = 109;
      var circ = 2 * Math.PI * r;
      var dash = circ * (1 - pct);
      var playingThis = isAudioPlayingUrl(meta.audio);
      var roundNum = Math.floor(Math.max(0, countNow - 1) / 33) + 1;
      var beadInRound = countNow === 0 ? 0 : (((countNow - 1) % 33) + 1);

      /* 33 Tactile Shaded Golden Misbaha Beads + Active Luminous Bead Highlight */
      var beadElements = '';
      for (var i = 0; i < 33; i++) {
        var ang = (i / 33) * Math.PI * 2 - Math.PI / 2;
        var bx = 135 + Math.cos(ang) * 124;
        var by = 135 + Math.sin(ang) * 124;
        var isLit = i < beadInRound;
        var isActive = (beadInRound > 0 && i === beadInRound - 1);
        if (isActive) {
          beadElements += '<circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="8.2" fill="rgba(229,184,99,0.34)"/>';
        }
        beadElements += '<circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="' + (isActive ? '5.4' : (isLit ? '4.4' : '3.6')) + '" fill="url(#' + (isLit ? 'mzGoldBead' : 'mzMatteBead') + ')" stroke="' + (isActive ? '#FFF5D1' : (isLit ? 'rgba(112,73,4,0.45)' : 'rgba(120,110,95,0.35)')) + '" stroke-width="' + (isActive ? '1.3' : '0.6') + '"/>';
      }

      root.innerHTML =
        '<div class="ae-mz-wrap ae-mz-tasbeeh-stage">' +
          '<div class="ae-mz-tb-deck">' +
            '<div class="ae-mz-tb-info-col">' +
              '<div style="width:100%;display:flex;align-items:center;gap:8px;">' +
                '<select id="mz-tb-preset" class="ae-mz-select" style="flex:1 1 auto;" aria-label="' + esc(L('Select Dhikr Preset', 'ذکر منتخب کریں')) + '">' +
                  Object.keys(TASBEEH_PRESETS).map(function (k) {
                    var p = TASBEEH_PRESETS[k];
                    return '<option value="' + k + '"' + (z.presetId === k ? ' selected' : '') + '>' + esc(L(p.nameEn, p.nameUr)) + '</option>';
                  }).join('') +
                '</select>' +
              '</div>' +

              (meta.isCustom
                ? '<div class="ae-mz-card" style="width:100%;margin-bottom:0;padding:12px;">' +
                    '<div style="display:grid;grid-template-columns:1fr 86px;gap:8px;">' +
                      '<input type="text" id="mz-tb-ctitle" class="ae-mz-input" value="' + esc(z.customTitle) + '" placeholder="' + esc(L('Dhikr Title', 'ذکر کا عنوان')) + '" aria-label="Custom dhikr title"/>' +
                      '<input type="number" id="mz-tb-ctarget" class="ae-mz-input" min="1" max="100000" value="' + esc(z.customTarget) + '" aria-label="Custom target"/>' +
                    '</div>' +
                    '<input type="text" id="mz-tb-carabic" class="ae-mz-input ae-ar" lang="ar" dir="rtl" style="margin-top:8px;font-size:1.15rem;" value="' + esc(z.customArabic) + '" placeholder="' + esc(L('Arabic dhikr text', 'عربی متن')) + '" aria-label="Custom Arabic dhikr"/>' +
                  '</div>'
                : '') +

              '<section class="ae-mz-card" style="width:100%;text-align:center;margin-bottom:0;padding:14px 16px;">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
                  '<span style="font-size:0.78rem;font-weight:700;color:var(--mz-emerald);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(meta.stepLabel) + '</span>' +
                  '<div class="ae-mz-btn-row" style="gap:6px;">' +
                    '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (z.soundClick ? ' ae-mz-btn-gold' : '') + '" id="mz-tb-sound" aria-pressed="' + (z.soundClick ? 'true' : 'false') + '" aria-label="' + esc(L('Toggle wooden bead click sound', 'تسبیح کے دانے کی آواز')) + '">' +
                      (z.soundClick ? SVG.audio : SVG.mute) + ' <span>' + esc(L(z.soundClick ? 'Click: On' : 'Click: Off', z.soundClick ? 'آواز: آن' : 'آواز: بند')) + '</span>' +
                    '</button>' +
                    (meta.audio
                      ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (playingThis ? ' ae-mz-btn-gold' : '') + '" id="mz-tb-audio">' +
                          (playingThis ? SVG.stop : SVG.play) + ' <span>' + esc(playingThis ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span>' +
                        '</button>'
                      : '') +
                  '</div>' +
                '</div>' +
                '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:clamp(1.55rem,5.8vw,2.05rem);color:var(--mz-text);margin:4px 0;">' + esc(meta.arabic) + '</div>' +
                (meta.tr ? '<div class="ae-mz-tr" style="margin:2px 0;">' + esc(meta.tr) + '</div>' : '') +
                (meta.en || meta.ur
                  ? '<div style="font-size:0.84rem;color:var(--mz-muted);margin-top:2px;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(meta.en, meta.ur)) + '</div>'
                  : '') +
              '</section>' +
            '</div>' +

            '<div class="ae-mz-tb-ring-col">' +
              '<div class="ae-mz-tasbeeh-zone" id="mz-tasbeeh-zone" role="region" aria-label="' + esc(L('Eyes-free Tasbeeh sanctuary tap zone', 'تسبیح گننے کا حلقہ')) + '">' +
                '<button type="button" id="mz-bead-tap" class="ae-mz-bead-btn' + (didPulse ? ' pulse' : '') + '" aria-label="' + esc(L('Tap to count dhikr: ' + countNow + ' of ' + meta.target, 'ذکر گننے کے لیے ٹیپ کریں')) + '">' +
                  '<svg class="ae-mz-bead-svg" viewBox="0 0 270 270">' +
                    '<defs>' +
                      '<radialGradient id="mzGoldBead" cx="35%" cy="30%" r="68%">' +
                        '<stop offset="0%" stop-color="#FFF4CC"/>' +
                        '<stop offset="48%" stop-color="#D9A43D"/>' +
                        '<stop offset="100%" stop-color="#6F4908"/>' +
                      '</radialGradient>' +
                      '<radialGradient id="mzMatteBead" cx="35%" cy="30%" r="68%">' +
                        '<stop offset="0%" stop-color="#C8C0B2"/>' +
                        '<stop offset="65%" stop-color="#8B8275"/>' +
                        '<stop offset="100%" stop-color="#4D473F"/>' +
                      '</radialGradient>' +
                    '</defs>' +
                    '<circle cx="135" cy="135" r="124" fill="none" stroke="var(--mz-border)" stroke-width="1" stroke-dasharray="2 4"/>' +
                    beadElements +
                    '<circle cx="135" cy="135" r="' + r + '" fill="none" stroke="var(--mz-border)" stroke-width="5"/>' +
                    '<circle cx="135" cy="135" r="' + r + '" fill="none" stroke="var(--mz-emerald)" stroke-width="6.5" stroke-linecap="round" transform="rotate(-90 135 135)" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dash.toFixed(1) + '"/>' +
                  '</svg>' +
                  '<span class="ae-mz-bead-round">' + esc(L('Round ' + roundNum, 'دور ' + roundNum)) + '</span>' +
                  '<span class="ae-mz-bead-count">' + countNow + '</span>' +
                  '<span class="ae-mz-bead-target">/ ' + meta.target + '</span>' +
                  '<span class="ae-mz-bead-hint' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Tap anywhere here or press Volume Down', 'یہاں کہیں بھی ٹیپ یا والیوم ڈاؤن دبائیں')) + '</span>' +
                '</button>' +
                '<div class="ae-mz-tb-kbd-hint"><kbd>Space</kbd><span>' + esc(L('to count dhikr', 'تسبیح گننے کے لیے')) + '</span></div>' +
              '</div>' +

              '<div class="ae-mz-tb-actions">' +
                '<button type="button" class="ae-mz-btn" id="mz-tb-undo" aria-label="' + esc(L('Undo 1 count', '1 کم کریں')) + '"' + (countNow <= 0 ? ' disabled style="opacity:0.48;"' : '') + '>-1</button>' +
                '<button type="button" class="ae-mz-btn" id="mz-tb-reset">' + esc(L('Reset', 'صفر')) + '</button>' +
                '<button type="button" class="ae-mz-btn" id="mz-tb-haptic">' +
                  esc(L('Haptics: ' + (z.haptics ? 'On' : 'Off'), 'وائبریشن: ' + (z.haptics ? 'آن' : 'بند'))) +
                '</button>' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-tb-next">' +
                  '<span>' + esc(L('Next Dhikr ›', 'اگلا ذکر ›')) + '</span>' +
                '</button>' +
              '</div>' +

              '<div style="font-size:0.78rem;color:var(--mz-muted);text-align:center;">' +
                esc(L('Today: ' + (z.totalToday || 0) + ' · Lifetime: ' + (z.totalLifetime || 0), 'آج: ' + (z.totalToday || 0) + ' · کل: ' + (z.totalLifetime || 0))) +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      var sel = root.querySelector('#mz-tb-preset');
      if (sel) {
        sel.addEventListener('change', function () {
          stopAudioSafe();
          z.presetId = sel.value;
          z.stepIdx = 0;
          z.count = 0;
          z.target = getActiveTasbeehMeta().target;
          saveState();
          paint(false);
        });
      }

      var cTitle = root.querySelector('#mz-tb-ctitle');
      var cTarget = root.querySelector('#mz-tb-ctarget');
      var cArabic = root.querySelector('#mz-tb-carabic');
      if (cTitle) cTitle.addEventListener('change', function () { z.customTitle = cTitle.value.trim() || 'Custom Dhikr'; saveState(); paint(false); });
      if (cTarget) cTarget.addEventListener('change', function () { z.customTarget = Math.max(1, parseInt(cTarget.value, 10) || 100); z.target = z.customTarget; saveState(); paint(false); });
      if (cArabic) cArabic.addEventListener('change', function () { z.customArabic = cArabic.value.trim(); saveState(); paint(false); });

      var snd = root.querySelector('#mz-tb-sound');
      if (snd) {
        snd.addEventListener('click', function () {
          z.soundClick = !z.soundClick;
          saveState();
          if (z.soundClick) playWarmChime('bead');
          paint(false);
        });
      }

      var aud = root.querySelector('#mz-tb-audio');
      if (aud && meta.audio) {
        aud.addEventListener('click', function () {
          toggleAudio(meta.audio, meta.stepLabel);
        });
      }

      var tap = root.querySelector('#mz-bead-tap');
      if (tap) {
        if (didPulse) {
          setTimeout(function () {
            try { tap.classList.remove('pulse'); } catch (_) {}
          }, 110);
        }
        tap.addEventListener('click', function (ev) {
          ev.stopPropagation();
          tasbeehIncrement(false);
        });
      }
      var zone = root.querySelector('#mz-tasbeeh-zone');
      if (zone) {
        zone.addEventListener('click', function (ev) {
          if (ev.target.closest('#mz-bead-tap')) return;
          tasbeehIncrement(false);
        });
      }

      var undoBtn = root.querySelector('#mz-tb-undo');
      if (undoBtn) {
        undoBtn.addEventListener('click', function () {
          if ((z.count || 0) <= 0) return;
          _lastTasbeehTapMs = 0;
          z.count = Math.max(0, (z.count || 0) - 1);
          z.totalToday = Math.max(0, (z.totalToday || 0) - 1);
          z.totalLifetime = Math.max(0, (z.totalLifetime || 0) - 1);
          saveState();
          haptic('light');
          paint(false);
        });
      }

      var rst = root.querySelector('#mz-tb-reset');
      if (rst) {
        rst.addEventListener('click', function () {
          _lastTasbeehTapMs = 0;
          z.count = 0;
          if (z.presetId === 'fatimah') z.stepIdx = 0;
          z.target = getActiveTasbeehMeta().target;
          saveState();
          haptic('light');
          paint(false);
        });
      }

      var hap = root.querySelector('#mz-tb-haptic');
      if (hap) {
        hap.addEventListener('click', function () {
          z.haptics = !z.haptics;
          saveState();
          if (z.haptics) haptic('light', true);
          paint(false);
        });
      }

      var nxt = root.querySelector('#mz-tb-next');
      if (nxt) {
        nxt.addEventListener('click', function () {
          stopAudioSafe();
          advanceNextDhikr();
        });
      }
    }

    var onAudioChange = function () { if (currentTasbeehPainter) paint(false); };
    document.addEventListener('ae:audio-change', onAudioChange);

    currentTasbeehPainter = paint;
    activeCleanups.push(function () {
      currentTasbeehPainter = null;
      setVolumeTasbeehBridge(false);
      document.removeEventListener('ae:audio-change', onAudioChange);
      stopAudioSafe();
    });

    paint(false);
    return function () { runCleanups(); };
  }

  /* 3. Adaab-e-Zikr: 'zikr-adaab' */
  function renderAdaab(root) {
    runCleanups();
    setBar('Adaab-e-Zikr', 'آدابِ ذکر', 'zikr', { showSearch: false });

    root.innerHTML =
      '<div class="ae-mz-wrap">' +
        '<div class="ae-mz-art-hero" style="background-image:url(\'art/nafi/card_lantern.webp\');">' +
          '<h3 style="margin:0 0 4px;font-size:1.06rem;color:#FFFDF7;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
            esc(L('Adaab-e-Zikr · Sacred Etiquette of Remembrance', 'آدابِ ذکر · ذکرِ الٰہی کے آداب و فضائل')) +
          '</h3>' +
          '<p style="font-size:0.84rem;color:rgba(247,240,224,0.88);margin:0;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
            esc(L('Cultivate presence of heart, humility, and steady consistency.', 'حضورِ قلب، عاجزی اور استقامت کے ساتھ ذکرِ الٰہی کا اہتمام کریں۔')) +
          '</p>' +
        '</div>' +

        ADAAB_CARDS.map(function (c) {
          return '<article class="ae-mz-card">' +
            '<span style="display:inline-block;padding:3px 10px;border-radius:999px;background:var(--accent-soft,rgba(184,138,54,0.16));color:var(--mz-gold);font-size:0.76rem;font-weight:700;margin-bottom:6px;">' +
              esc(L(c.badgeEn, c.badgeUr)) +
            '</span>' +
            '<h3 style="margin:0 0 6px;font-size:1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(c.titleEn, c.titleUr)) + '</h3>' +
            '<div class="ae-mz-ar-box ae-ar" lang="ar" dir="rtl">' + esc(c.arabic) + '</div>' +
            '<div class="ae-mz-tr">' + esc(c.tr) + '</div>' +
            '<div class="ae-mz-en">' + esc(c.en) + '</div>' +
            '<div class="ae-mz-ur-text ae-ur">' + esc(c.ur) + '</div>' +
          '</article>';
        }).join('') +

        '<section class="ae-mz-card">' +
          '<h3 style="margin:0 0 10px;font-size:1.02rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
            esc(L('Etiquette of Remembrance (Adaab-e-Zikr)', 'ذکرِ الٰہی کے آداب')) +
          '</h3>' +
          ADAAB_ETIQUETTE.map(function (e, i) {
            return '<div style="padding:10px 0;border-bottom:1px solid var(--mz-border);">' +
              '<div style="font-weight:700;font-size:0.94rem;color:var(--mz-gold);" class="' + (isUr() ? 'ae-ur' : '') + '">' + (i + 1) + '. ' + esc(L(e.en, e.ur)) + '</div>' +
              '<div class="ae-mz-en" style="margin:4px 0 2px;">' + esc(e.bodyEn) + '</div>' +
              '<div class="ae-mz-ur-text ae-ur" style="margin:2px 0;">' + esc(e.bodyUr) + '</div>' +
            '</div>';
          }).join('') +
        '</section>' +

        '<h3 style="margin:14px 4px 8px;font-size:1.02rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
          esc(L('Duas Before & After Tilawah and Zikr', 'تلاوت اور ذکر سے پہلے و بعد کی دعائیں')) +
        '</h3>' +
        ADAAB_DUAS.map(function (d, idx) {
          var aUrl = resolveLocalAudio(d.arabic, d.audio, '');
          return '<article class="ae-mz-card">' +
            '<div style="font-weight:700;font-size:0.96rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(d.titleEn, d.titleUr)) + '</div>' +
            '<div class="ae-mz-ar-box ae-ar" lang="ar" dir="rtl">' + esc(d.arabic) + '</div>' +
            '<div class="ae-mz-tr">' + esc(d.tr) + '</div>' +
            '<div class="ae-mz-en">' + esc(d.en) + '</div>' +
            '<div class="ae-mz-ur-text ae-ur">' + esc(d.ur) + '</div>' +
            '<div class="ae-mz-btn-row" style="margin-top:8px;">' +
              '<button type="button" class="ae-mz-btn" data-adaab-copy="' + idx + '">' + SVG.copy + ' <span>' + esc(L('Copy', 'کاپی')) + '</span></button>' +
              (aUrl ? '<button type="button" class="ae-mz-btn" data-adaab-audio="' + esc(aUrl) + '" data-adaab-lbl="' + esc(L(d.titleEn, d.titleUr)) + '">' + SVG.audio + ' <span>' + esc(L('Listen', 'سنیں')) + '</span></button>' : '') +
            '</div>' +
          '</article>';
        }).join('') +
      '</div>';

    root.querySelectorAll('[data-adaab-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = ADAAB_DUAS[Number(b.getAttribute('data-adaab-copy'))];
        if (d) copyStr(d.arabic + '\n\n' + d.en + '\n\n' + d.ur, 'Dua copied', 'دعا کاپی ہو گئی');
      });
    });
    root.querySelectorAll('[data-adaab-audio]').forEach(function (b) {
      b.addEventListener('click', function () {
        toggleAudio(b.getAttribute('data-adaab-audio'), b.getAttribute('data-adaab-lbl'));
      });
    });
  }

  /* 4. Morning / Evening / After Salah / Jumu'ah / Night Azkar (All 31 Masnoon Entries Accessible) */
  function renderAzkarView(root, params, defaultCat) {
    runCleanups();
    var z = ensureState().zikr;
    var validCats = ['morning', 'evening', 'salah', 'jumuah', 'night'];
    var reqCat = (params && params.cat && validCats.indexOf(String(params.cat).toLowerCase()) !== -1)
      ? String(params.cat).toLowerCase()
      : (validCats.indexOf(defaultCat) !== -1 ? defaultCat : 'morning');
    var activeSub = reqCat;
    var highlightId = (params && params.id) ? String(params.id) : '';
    var recitationOnly = false;

    function updateTopbarForCat(cat) {
      if (cat === 'morning') setBar('Morning Azkar', 'صبح کے اذکار', 'zikr', { showSearch: false });
      else if (cat === 'evening') setBar('Evening Azkar', 'شام کے اذکار', 'zikr', { showSearch: false });
      else if (cat === 'salah') setBar('After Salah Azkar', 'نماز کے بعد کے اذکار', 'zikr', { showSearch: false });
      else if (cat === 'jumuah') setBar("Jumu'ah Azkar", 'جمعہ کے اذکار', 'zikr', { showSearch: false });
      else setBar('Night Shield & Azkar', 'رات اور سونے کے اذکار', 'zikr', { showSearch: false });
    }

    updateTopbarForCat(activeSub);

    function paint() {
      var list = (global.MASNOON_AZKAR && Array.isArray(global.MASNOON_AZKAR[activeSub])) ? global.MASNOON_AZKAR[activeSub] : [];
      var prog = getAzkarProgress(activeSub);
      var heroArt = (activeSub === 'morning' || activeSub === 'jumuah') ? 'art/nafi/card_lantern.webp' : 'art/nafi/card_night.webp';

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<div class="ae-mz-tabs" role="tablist" aria-label="' + esc(L('Azkar Categories', 'اذکار کے اوقات')) + '">' +
            AZKAR_CATS.map(function (c) {
              var p = getAzkarProgress(c.key);
              return '<button type="button" role="tab" class="ae-mz-tab' + (activeSub === c.key ? ' active' : '') + '" data-azk-tab="' + c.key + '">' +
                esc(L(c.en, c.ur)) + ' (' + p.total + ')' +
              '</button>';
            }).join('') +
          '</div>' +

          '<div class="ae-mz-art-hero" style="background-image:url(\'' + heroArt + '\');padding:14px 16px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
              '<div>' +
                '<div style="font-weight:700;font-size:1rem;color:#FFFDF7;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(L(prog.done + ' of ' + prog.total + ' Completed Today', 'آج ' + prog.done + ' از ' + prog.total + ' مکمل')) +
                '</div>' +
                '<div style="font-size:0.8rem;color:rgba(247,240,224,0.84);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(L('Tap the counter pill on each card as you recite.', 'ہر کارڈ پر تعداد کے بٹن کو دبا کر گنتی کریں۔')) +
                '</div>' +
              '</div>' +
              '<div class="ae-mz-btn-row">' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (recitationOnly ? ' ae-mz-btn-gold' : '') + '" id="mz-azk-recite" style="' + (recitationOnly ? '' : 'background:rgba(255,255,255,0.14);color:#FFFDF7;border-color:rgba(229,184,99,0.4);') + '">' +
                  SVG.eye + ' <span>' + esc(recitationOnly ? L('Show Translations', 'ترجمہ دکھائیں') : L('Recitation Mode', 'صرف عربی')) + '</span>' +
                '</button>' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-azk-reset" style="background:rgba(255,255,255,0.14);color:#FFFDF7;border-color:rgba(229,184,99,0.4);">' + esc(L('Reset', 'دوبارہ')) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          list.map(function (item) {
            var cur = z.azkarDone[item.id] || 0;
            var target = item.count || 1;
            var done = cur >= target;
            var audioUrl = resolveLocalAudio(item.arabic, item.audio_url || '', '');
            var playingThis = isAudioPlayingUrl(audioUrl);
            var isTargetCard = highlightId && highlightId === item.id;
            return '<article class="ae-mz-card' + (playingThis ? ' is-playing' : '') + (isTargetCard ? ' is-highlighted' : '') + '" data-azk-card="' + esc(item.id) + '">' +
              '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">' +
                '<div style="min-width:0;flex:1;">' +
                  '<div style="font-weight:700;font-size:0.98rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    escClean(L(item.title_en, item.title_ur || item.title_en)) +
                  '</div>' +
                  (item.ref ? '<div class="ae-mz-ref" style="margin-top:2px;">' + escClean(item.ref) + '</div>' : '') +
                '</div>' +
                (item.grade
                  ? '<span style="padding:3px 9px;border-radius:999px;background:var(--emerald-soft,rgba(12,74,56,0.12));color:var(--mz-emerald);font-size:0.74rem;font-weight:700;text-transform:uppercase;white-space:nowrap;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                      esc(localizeGrade(item.grade)) +
                    '</span>'
                  : '') +
              '</div>' +
              '<div class="ae-mz-ar-box ae-ar" lang="ar" dir="rtl">' + esc(item.arabic) + '</div>' +
              (!recitationOnly && item.transliteration ? '<div class="ae-mz-tr">' + escClean(item.transliteration) + '</div>' : '') +
              (!recitationOnly && item.english ? '<div class="ae-mz-en">' + escClean(item.english) + '</div>' : '') +
              (!recitationOnly && item.urdu ? '<div class="ae-mz-ur-text ae-ur">' + escClean(item.urdu) + '</div>' : '') +
              (!recitationOnly && item.sourceNote
                ? '<div class="ae-mz-ref">' + esc(L('Source: ', 'حوالہ: ')) + escClean(item.sourceNote) + '</div>'
                : '') +
              '<div class="ae-mz-btn-row" style="justify-content:space-between;margin-top:12px;">' +
                '<button type="button" class="ae-mz-rep-pill' + (done ? ' done' : '') + '" data-azk-inc="' + esc(item.id) + '" data-azk-max="' + target + '">' +
                  (done ? (SVG.check + ' <span>' + esc(L('Done', 'مکمل')) + ' (' + target + '/' + target + ')</span>') : ('<span>' + cur + ' / ' + target + '</span>')) +
                '</button>' +
                '<div class="ae-mz-btn-row">' +
                  (audioUrl
                    ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (playingThis ? ' ae-mz-btn-gold' : '') + '" data-azk-audio="' + esc(audioUrl) + '" data-azk-lbl="' + escClean(L(item.title_en, item.title_ur || item.title_en)) + '" aria-label="' + esc(L('Play audio', 'تلاوت سنیں')) + '">' +
                        (playingThis ? SVG.stop : SVG.play) + ' <span>' + esc(playingThis ? L('Stop', 'روکیں') : L('Play', 'سنیں')) + '</span>' +
                      '</button>'
                    : '') +
                  (target >= 33
                    ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm" data-azk-tasbeeh="' + esc(item.id) + '">' + SVG.tasbiyat + ' <span>' + esc(L('Tasbeeh', 'تسبیح')) + '</span></button>'
                    : '') +
                  '<button type="button" class="ae-mz-btn ae-mz-btn-sm" data-azk-copy="' + esc(item.id) + '" aria-label="' + esc(L('Copy dua', 'دعا کاپی کریں')) + '">' + SVG.copy + '</button>' +
                '</div>' +
              '</div>' +
            '</article>';
          }).join('') +
        '</div>';

      root.querySelectorAll('[data-azk-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeSub = b.getAttribute('data-azk-tab');
          highlightId = '';
          updateTopbarForCat(activeSub);
          paint();
        });
      });

      var recBtn = root.querySelector('#mz-azk-recite');
      if (recBtn) {
        recBtn.addEventListener('click', function () {
          recitationOnly = !recitationOnly;
          haptic('light');
          paint();
        });
      }

      var rst = root.querySelector('#mz-azk-reset');
      if (rst) {
        rst.addEventListener('click', function () {
          list.forEach(function (item) { delete z.azkarDone[item.id]; });
          saveState();
          haptic('light');
          paint();
        });
      }

      root.querySelectorAll('[data-azk-inc]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-azk-inc');
          var max = Number(b.getAttribute('data-azk-max')) || 1;
          var cur = z.azkarDone[id] || 0;
          if (cur >= max) {
            z.azkarDone[id] = 0;
            haptic('light');
          } else {
            z.azkarDone[id] = cur + 1;
            haptic(z.azkarDone[id] >= max ? 'success' : 'light');
          }
          saveState();
          paint();
        });
      });

      root.querySelectorAll('[data-azk-audio]').forEach(function (b) {
        b.addEventListener('click', function () {
          toggleAudio(b.getAttribute('data-azk-audio'), b.getAttribute('data-azk-lbl'));
          setTimeout(paint, 60);
        });
      });

      root.querySelectorAll('[data-azk-copy]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-azk-copy');
          var item = list.filter(function (x) { return x.id === id; })[0];
          if (item) copyStr([item.title_en, item.arabic, item.english, item.urdu, item.ref].filter(Boolean).join('\n\n'), 'Azkar copied', 'ذکر کاپی ہو گیا');
        });
      });

      root.querySelectorAll('[data-azk-tasbeeh]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-azk-tasbeeh');
          var item = list.filter(function (x) { return x.id === id; })[0];
          if (!item) return;
          z.presetId = 'custom';
          z.customTitle = cleanText(L(item.title_en, item.title_ur || item.title_en));
          z.customArabic = item.arabic;
          z.customTarget = item.count || 100;
          z.target = z.customTarget;
          z.count = 0;
          saveState();
          AE.navigate('zikr-tasbeeh');
        });
      });

      if (highlightId) {
        var targetCard = root.querySelector('[data-azk-card="' + highlightId + '"]');
        if (targetCard && typeof targetCard.scrollIntoView === 'function') {
          setTimeout(function () {
            try { targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
          }, 120);
        }
      }
    }

    var onAzkarAudioChange = function () { paint(); };
    document.addEventListener('ae:audio-change', onAzkarAudioChange);
    activeCleanups.push(function () {
      document.removeEventListener('ae:audio-change', onAzkarAudioChange);
    });

    paint();
    return function () { runCleanups(); };
  }

  /* 5. Quranic Wazaif: 'zikr-quranic' (Deep-Link params.slug + Play All + Tafseer + Recitation Mode) */
  function renderQuranicWazaif(root, params) {
    runCleanups();
    setBar('Quranic Wazaif', 'قرآنی وظائف', 'zikr', { showSearch: false });

    var activeSlug = null;
    var activeTopic = null;
    var searchQ = '';
    var recitationOnly = false;
    var readerHistPushed = false;
    var disposed = false;
    activeCleanups.push(function () { disposed = true; });

    function exitReader() {
      activeSlug = null;
      activeTopic = null;
      if (readerHistPushed) {
        readerHistPushed = false;
        if (AE && typeof AE.popHistoryStep === 'function') AE.popHistoryStep(1);
      }
      paintList();
    }

    if (AE && typeof AE.registerBackHandler === 'function') {
      AE.registerBackHandler(function (fromPopState) {
        if (activeSlug || activeTopic) {
          if (fromPopState && !readerHistPushed) return false;
          exitReader();
          return true;
        }
        return false;
      });
    }

    function paintList() {
      stopSequence(false);
      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<div class="ae-mz-art-hero" style="background-image:url(\'art/nafi/card_manuscript.webp\');">' +
            '<h3 style="margin:0 0 4px;font-size:1.05rem;color:#FFFDF7;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Verified Offline Quranic Wazaif', 'مستند قرآنی وظائف (آف لائن)')) +
            '</h3>' +
            '<p style="font-size:0.84rem;color:rgba(247,240,224,0.88);margin:0;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Select any blessed collection below to read or listen with sequential recitation.', 'تلاوت اور سماعت کے لیے نیچے کوئی بھی قرآنی وظیفہ منتخب کریں۔')) +
            '</p>' +
          '</div>' +
          QURANIC_WAZAIF_LIST.map(function (w) {
            return '<button type="button" class="ae-mz-card" data-qw-slug="' + w.slug + '" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:start;cursor:pointer;">' +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-weight:700;font-size:1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(w.titleEn, w.titleUr)) + '</div>' +
                '<div style="font-size:0.82rem;color:var(--mz-muted);margin-top:3px;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(w.descEn, w.descUr)) + '</div>' +
              '</div>' +
              SVG.chev +
            '</button>';
          }).join('') +
        '</div>';

      root.querySelectorAll('[data-qw-slug]').forEach(function (b) {
        b.addEventListener('click', function () {
          openSlug(b.getAttribute('data-qw-slug'));
        });
      });
    }

    function openSlug(slug, isInitialParam) {
      stopSequence(false);
      activeSlug = slug;
      searchQ = '';
      if (!isInitialParam && !readerHistPushed) {
        readerHistPushed = true;
        if (AE && typeof AE.pushHistoryStep === 'function') AE.pushHistoryStep('qw-reader');
      }
      root.innerHTML = '<div class="ae-mz-wrap"><div class="ae-mz-card"><p class="ae-mz-en">' + esc(L('Loading verified collection...', 'مجموعہ لوڈ ہو رہا ہے...')) + '</p></div></div>';
      AE.loadTopic(slug).then(function (topic) {
        if (disposed || !document.body.contains(root) || activeSlug !== slug) return;
        activeTopic = topic;
        paintReader();
      }).catch(function () {
        if (disposed || !document.body.contains(root) || activeSlug !== slug) return;
        root.innerHTML = '<div class="ae-mz-wrap"><div class="ae-mz-card"><p class="ae-mz-en">' + esc(L('Could not load collection offline.', 'لوڈ نہیں ہو سکا۔')) + '</p><button type="button" class="ae-mz-btn" id="mz-qw-back">' + esc(L('Back', 'واپس')) + '</button></div></div>';
        var bk = root.querySelector('#mz-qw-back');
        if (bk) bk.addEventListener('click', exitReader);
      });
    }

    function paintReader() {
      if (!activeTopic) { paintList(); return; }
      var intro = getTopicIntro(activeTopic, activeSlug);
      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<div class="ae-mz-card">' +
            '<div class="ae-mz-btn-row" style="justify-content:space-between;margin-bottom:8px;">' +
              '<button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-qw-back">&larr; ' + esc(L('All Quranic Wazaif', 'تمام قرآنی وظائف')) + '</button>' +
              '<span style="font-size:0.8rem;color:var(--mz-gold);font-weight:700;">' + (activeTopic.verses ? activeTopic.verses.length : 0) + ' ' + esc(L('Entries', 'آیات')) + '</span>' +
            '</div>' +
            '<h3 style="margin:4px 0 6px;font-size:1.08rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(getTopicTitle(activeTopic, activeSlug)) +
            '</h3>' +
            (intro ? '<p style="font-size:0.84rem;color:var(--mz-muted);margin:0 0 8px;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(intro) + '</p>' : '') +
            '<input type="search" id="mz-qw-search" class="ae-mz-input" value="' + esc(searchQ) + '" placeholder="' + esc(L('Filter verses or keywords...', 'تلاش کریں...')) + '" aria-label="Search collection"/>' +
            buildTopicControlsHTML(activeTopic, activeSlug, recitationOnly) +
          '</div>' +
          '<div id="mz-qw-items">' + buildTopicCardsHTML(activeTopic, activeSlug, { filter: searchQ, recitationOnly: recitationOnly }) + '</div>' +
        '</div>';

      var bk = root.querySelector('#mz-qw-back');
      if (bk) bk.addEventListener('click', exitReader);

      var playAllBtn = root.querySelector('[data-topic-playall]');
      if (playAllBtn) {
        playAllBtn.addEventListener('click', function () {
          if (seqState.active) {
            stopSequence(false);
            paintReader();
          } else {
            startAudioSequence(getPlayableTopicEntries(activeTopic, activeSlug), paintReader);
          }
        });
      }

      var recBtn = root.querySelector('[data-topic-recite-toggle]');
      if (recBtn) {
        recBtn.addEventListener('click', function () {
          recitationOnly = !recitationOnly;
          haptic('light');
          paintReader();
        });
      }

      var srch = root.querySelector('#mz-qw-search');
      if (srch) {
        srch.addEventListener('input', function () {
          searchQ = srch.value;
          var box = root.querySelector('#mz-qw-items');
          if (box) box.innerHTML = buildTopicCardsHTML(activeTopic, activeSlug, { filter: searchQ, recitationOnly: recitationOnly });
        });
      }

      bindTopicCardActions(root.querySelector('#mz-qw-items'), activeTopic, activeSlug, null, paintReader);
    }

    var onQwAudioChange = function () {
      if (activeTopic && !seqState.active) paintReader();
    };
    document.addEventListener('ae:audio-change', onQwAudioChange);
    activeCleanups.push(function () {
      document.removeEventListener('ae:audio-change', onQwAudioChange);
    });

    if (params && params.slug) {
      var targetSlug = String(params.slug).toLowerCase().trim();
      var valid = QURANIC_WAZAIF_LIST.some(function (w) { return w.slug === targetSlug; });
      if (valid) {
        openSlug(targetSlug, true);
        return function () { runCleanups(); };
      }
    }
    paintList();
    return function () { runCleanups(); };
  }

  /* 6. Misc. Zikr: 'zikr-misc' (Deep Links + Jumu'ah & Salat-ul-Tasbih + 99 Names Audio & Quiz + Custom Builder) */
  function renderMiscZikr(root, params) {
    /* Seamless handoff when Universal Search routes night/salah/jumuah Azkar via zikr-misc */
    if (params && params.cat && ['morning', 'evening', 'night', 'salah', 'jumuah'].indexOf(String(params.cat).toLowerCase()) !== -1) {
      return renderAzkarView(root, params, String(params.cat).toLowerCase());
    }

    runCleanups();
    var z = ensureState().zikr;
    setBar('Misc. Zikr', 'متفرق اذکار', 'zikr', { showSearch: false });

    var activeSection = 'litanies';
    var openLitanySlug = null;
    var openLitanyTopic = null;
    var litanyHistPushed = false;
    var litanyReciteOnly = false;
    var namesQuery = '';
    var namesMode = 'browse'; /* 'browse' | 'quiz' */
    var quizHistPushed = false;
    var quizState = { idx: -1, options: [], picked: -1, score: 0, total: 0, streak: 0 };
    var editingWazifaId = null;
    var initialAsmaNum = (params && params.num) ? Number(params.num) : 0;
    var disposed = false;
    var pTab = (params && params.tab) ? String(params.tab).toLowerCase() : '';
    var reqSlug = (params && params.slug) ? String(params.slug).toLowerCase().trim() : '';
    var initialLitanySlug = (reqSlug && MISC_TOPICS.some(function (t) { return t.slug === reqSlug; })) ? reqSlug : '';

    if (pTab === 'names' || pTab === 'asma') activeSection = 'names';
    else if (pTab === 'custom' || pTab === 'builder') activeSection = 'builder';
    else if (pTab === 'litanies' || initialLitanySlug) activeSection = 'litanies';
    if (activeSection !== 'litanies') initialLitanySlug = '';

    function exitLitanyReader(repaint) {
      stopSequence(false);
      openLitanySlug = null;
      openLitanyTopic = null;
      if (litanyHistPushed) {
        litanyHistPushed = false;
        if (AE && typeof AE.popHistoryStep === 'function') AE.popHistoryStep(1);
      }
      if (repaint !== false) paintLitanies(root.querySelector('#mz-misc-body'));
    }

    function setNamesMode(mode) {
      var next = mode === 'quiz' ? 'quiz' : 'browse';
      if (namesMode === next) return;
      namesMode = next;
      if (next === 'quiz') {
        if (!quizHistPushed) {
          quizHistPushed = true;
          if (AE && typeof AE.pushHistoryStep === 'function') AE.pushHistoryStep('names-quiz');
        }
      } else if (quizHistPushed) {
        quizHistPushed = false;
        if (AE && typeof AE.popHistoryStep === 'function') AE.popHistoryStep(1);
      }
    }

    if (AE && typeof AE.registerBackHandler === 'function') {
      AE.registerBackHandler(function (fromPopState) {
        if (activeSection === 'litanies' && (openLitanySlug || openLitanyTopic)) {
          if (fromPopState && !litanyHistPushed) return false;
          exitLitanyReader(true);
          return true;
        }
        if (activeSection === 'names' && namesMode === 'quiz') {
          if (fromPopState && !quizHistPushed) return false;
          setNamesMode('browse');
          paint99Names(root.querySelector('#mz-misc-body'));
          return true;
        }
        if (activeSection === 'builder' && global.AEWazifaStudio && typeof global.AEWazifaStudio.handleTabBack === 'function') {
          if (global.AEWazifaStudio.handleTabBack(fromPopState)) return true;
        }
        return false;
      });
    }

    function openLitanyBySlug(slug, bodyEl, isInitialParam) {
      stopSequence(false);
      openLitanySlug = slug;
      openLitanyTopic = null;
      if (!isInitialParam && !litanyHistPushed) {
        litanyHistPushed = true;
        if (AE && typeof AE.pushHistoryStep === 'function') AE.pushHistoryStep('litany-reader');
      }
      var targetBody = bodyEl || root.querySelector('#mz-misc-body');
      if (targetBody) {
        targetBody.innerHTML = '<div class="ae-mz-card"><p class="ae-mz-en">' + esc(L('Loading verified litany...', 'وظیفہ لوڈ ہو رہا ہے...')) + '</p></div>';
      }
      AE.loadTopic(slug).then(function (topic) {
        if (disposed || !document.body.contains(root) || openLitanySlug !== slug) return;
        openLitanyTopic = topic;
        paintLitanies(root.querySelector('#mz-misc-body'));
      }).catch(function () {
        if (disposed || !document.body.contains(root) || openLitanySlug !== slug) return;
        var b = root.querySelector('#mz-misc-body');
        if (b) b.innerHTML = '<div class="ae-mz-card"><p class="ae-mz-en">' + esc(L('Could not load litany.', 'لوڈ نہیں ہو سکا۔')) + '</p></div>';
      });
    }

    function paint() {
      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<div class="ae-mz-tabs ae-mz-tabs-3" role="tablist">' +
            '<button type="button" role="tab" class="ae-mz-tab' + (activeSection === 'litanies' ? ' active' : '') + '" data-misc-tab="litanies" data-section="litanies">' + esc(L('Litanies', 'وظائف و درود')) + '</button>' +
            '<button type="button" role="tab" class="ae-mz-tab' + (activeSection === 'names' ? ' active' : '') + '" data-misc-tab="names" data-section="names">' + esc(L('99 Names', '99 اسماء')) + '</button>' +
            '<button type="button" role="tab" class="ae-mz-tab' + (activeSection === 'builder' ? ' active' : '') + '" data-misc-tab="builder" data-section="builder">' + esc(L('Wazifa Studio', 'وظیفہ اسٹوڈیو')) + '</button>' +
          '</div>' +
          '<div id="mz-misc-body"></div>' +
        '</div>';

      root.querySelectorAll('[data-misc-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          stopSequence(false);
          if (litanyHistPushed) exitLitanyReader(false);
          if (quizHistPushed) setNamesMode('browse');
          if (activeSection === 'builder' && global.AEWazifaStudio && typeof global.AEWazifaStudio.resetSubTabHistory === 'function') {
            global.AEWazifaStudio.resetSubTabHistory();
          }
          activeSection = b.getAttribute('data-misc-tab');
          if (params && typeof params === 'object') {
            params.tab = activeSection;
            if (activeSection !== 'litanies' && params.slug) delete params.slug;
          }
          if (AE && Array.isArray(AE.navStack) && AE.navStack.length) {
            var topEntry = AE.navStack[AE.navStack.length - 1];
            if (topEntry && topEntry.route === 'zikr-misc') {
              topEntry.params = topEntry.params || {};
              topEntry.params.tab = activeSection;
              if (activeSection !== 'litanies' && topEntry.params.slug) delete topEntry.params.slug;
            }
          }
          openLitanySlug = null;
          openLitanyTopic = null;
          paint();
        });
      });

      var body = root.querySelector('#mz-misc-body');
      if (activeSection === 'litanies') paintLitanies(body);
      else if (activeSection === 'names') paint99Names(body);
      else paintCustomBuilder(body);
    }

    function paintLitanies(body) {
      if (!body) return;
      if (openLitanySlug && openLitanyTopic) {
        var intro = getTopicIntro(openLitanyTopic, openLitanySlug);
        body.innerHTML =
          '<div class="ae-mz-card">' +
            '<button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-lit-back">&larr; ' + esc(L('All Litanies', 'تمام وظائف')) + '</button>' +
            '<h3 style="margin:10px 0 4px;font-size:1.06rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(getTopicTitle(openLitanyTopic, openLitanySlug)) +
            '</h3>' +
            (intro ? '<p style="font-size:0.84rem;color:var(--mz-muted);margin:0;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(intro) + '</p>' : '') +
            buildTopicControlsHTML(openLitanyTopic, openLitanySlug, litanyReciteOnly) +
          '</div>' +
          '<div id="mz-lit-items">' + buildTopicCardsHTML(openLitanyTopic, openLitanySlug, { recitationOnly: litanyReciteOnly }) + '</div>';

        var bk = body.querySelector('#mz-lit-back');
        if (bk) bk.addEventListener('click', function () { exitLitanyReader(true); });

        var playAllBtn = body.querySelector('[data-topic-playall]');
        if (playAllBtn) {
          playAllBtn.addEventListener('click', function () {
            if (seqState.active) {
              stopSequence(false);
              paintLitanies(body);
            } else {
              startAudioSequence(getPlayableTopicEntries(openLitanyTopic, openLitanySlug), function () { paintLitanies(body); });
            }
          });
        }

        var recBtn = body.querySelector('[data-topic-recite-toggle]');
        if (recBtn) {
          recBtn.addEventListener('click', function () {
            litanyReciteOnly = !litanyReciteOnly;
            haptic('light');
            paintLitanies(body);
          });
        }

        bindTopicCardActions(body.querySelector('#mz-lit-items'), openLitanyTopic, openLitanySlug, null, function () { paintLitanies(body); });
        return;
      }

      body.innerHTML = MISC_TOPICS.map(function (t, idx) {
        var accent = idx % 2 === 0 ? 'var(--accent-emerald, #0f5132)' : 'var(--accent-gold, #b8860b)';
        return '<button type="button" class="ae-mz-card" data-lit-slug="' + t.slug + '" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:start;cursor:pointer;border-inline-start:3.5px solid ' + accent + ';">' +
          '<div style="min-width:0;flex:1;">' +
            '<div style="font-weight:700;font-size:1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(t.titleEn, t.titleUr)) + '</div>' +
            '<div style="font-size:0.82rem;color:var(--mz-muted);margin-top:3px;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(t.descEn, t.descUr)) + '</div>' +
          '</div>' +
          SVG.chev +
        '</button>';
      }).join('');

      body.querySelectorAll('[data-lit-slug]').forEach(function (b) {
        b.addEventListener('click', function () {
          openLitanyBySlug(b.getAttribute('data-lit-slug'), body);
        });
      });
    }

    function nextAsmaQuizQuestion(names) {
      if (!names.length) return;
      var correctIdx = Math.floor(Math.random() * names.length);
      var opts = [correctIdx];
      while (opts.length < 4 && opts.length < names.length) {
        var r = Math.floor(Math.random() * names.length);
        if (opts.indexOf(r) === -1) opts.push(r);
      }
      /* Shuffle options */
      for (var i = opts.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = opts[i];
        opts[i] = opts[j];
        opts[j] = tmp;
      }
      quizState.idx = correctIdx;
      quizState.options = opts;
      quizState.picked = -1;
    }

    function paint99Names(body) {
      var names = Array.isArray(global.ASMA_UL_HUSNA_99) ? global.ASMA_UL_HUSNA_99 : [];
      var headerAudio = 'audio/taleem/e5f4435b.mp3';
      var playingHdr = isAudioPlayingUrl(headerAudio);

      body.innerHTML =
        '<div class="ae-mz-card">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
            '<div class="ae-mz-btn-row" style="gap:6px;">' +
              '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (namesMode === 'browse' ? ' ae-mz-btn-primary' : '') + '" id="mz-asma-mode-browse">' +
                esc(L('Browse 99 Names', '99 اسماء دیکھیں')) +
              '</button>' +
              '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (namesMode === 'quiz' ? ' ae-mz-btn-gold' : '') + '" id="mz-asma-mode-quiz">' +
                SVG.quiz + ' <span>' + esc(L('Flashcard Quiz', 'حفظ کوئز')) + '</span>' +
              '</button>' +
            '</div>' +
            '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (playingHdr ? ' ae-mz-btn-gold' : '') + '" id="mz-asma-verse-audio" aria-label="' + esc(L('Listen Quranic Ayah on Asma-ul-Husna', 'اسمائے حسنیٰ کی قرآنی آیت سنیں')) + '">' +
              (playingHdr ? SVG.stop : SVG.audio) + ' <span>' + esc(L('Ayah 7:180', 'آیت 7:180')) + '</span>' +
            '</button>' +
          '</div>' +
          (namesMode === 'browse'
            ? '<input type="search" id="mz-asma-search" class="ae-mz-input" value="' + esc(namesQuery) + '" placeholder="' + esc(L('Search 99 Names (English, Urdu, or #)...', 'اسمائے حسنیٰ تلاش کریں...')) + '" aria-label="Search 99 Names"/>'
            : '<div style="font-size:0.84rem;color:var(--mz-muted);display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
                '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Match each Blessed Name to its meaning.', 'ہر اسمِ الٰہی کے درست مفہوم کا انتخاب کریں۔')) + '</span>' +
                '<span style="font-weight:700;color:var(--mz-emerald);">' + esc(L('Score: ' + quizState.score + '/' + quizState.total + ' · Streak: ' + quizState.streak, 'اسکور: ' + quizState.score + '/' + quizState.total + ' · تسلسل: ' + quizState.streak)) + '</span>' +
              '</div>') +
        '</div>' +
        '<div id="mz-asma-results"' + (namesMode === 'browse' ? ' class="ae-mz-names-grid"' : '') + '></div>';

      var bBrowse = body.querySelector('#mz-asma-mode-browse');
      var bQuiz = body.querySelector('#mz-asma-mode-quiz');
      if (bBrowse) bBrowse.addEventListener('click', function () { setNamesMode('browse'); paint99Names(body); });
      if (bQuiz) bQuiz.addEventListener('click', function () {
        setNamesMode('quiz');
        if (quizState.idx < 0) nextAsmaQuizQuestion(names);
        paint99Names(body);
      });

      var vAud = body.querySelector('#mz-asma-verse-audio');
      if (vAud) vAud.addEventListener('click', function () {
        toggleAudio(headerAudio, L('Surah Al-A\'raf 7:180 · Asma-ul-Husna', 'سورۃ الاعراف 7:180 · اسمائے حسنیٰ'));
        setTimeout(function () { paint99Names(body); }, 60);
      });

      var resultsEl = body.querySelector('#mz-asma-results');

      if (namesMode === 'quiz') {
        if (quizState.idx < 0 || !names[quizState.idx]) nextAsmaQuizQuestion(names);
        var qEntry = names[quizState.idx];
        var qAudio = resolveAsmaAudio(qEntry);
        var answered = quizState.picked !== -1;

        resultsEl.innerHTML =
          '<section class="ae-mz-card" style="text-align:center;">' +
            '<div style="font-size:0.78rem;font-weight:700;color:var(--mz-gold);">#' + qEntry[0] + ' · ' + esc(qEntry[5] || '') + '</div>' +
            '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:clamp(2rem,8vw,2.6rem);margin:10px 0 6px;color:var(--mz-text);">' + esc(qEntry[1]) + '</div>' +
            '<div style="font-size:1.02rem;font-weight:700;color:var(--mz-emerald);margin-bottom:10px;">' + esc(qEntry[2]) + '</div>' +
            (qAudio
              ? '<div style="margin-bottom:10px;"><button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-quiz-audio">' + SVG.play + ' <span>' + esc(L('Listen Qari', 'تلفظ سنیں')) + '</span></button></div>'
              : '') +
            '<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">' +
              quizState.options.map(function (optIdx) {
                var opt = names[optIdx];
                var cls = 'ae-mz-quiz-opt';
                if (answered) {
                  if (optIdx === quizState.idx) cls += ' correct';
                  else if (optIdx === quizState.picked) cls += ' wrong';
                }
                return '<button type="button" class="' + cls + '" data-quiz-opt="' + optIdx + '"' + (answered ? ' disabled' : '') + '>' +
                  '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(opt[3], opt[4])) + '</span>' +
                  (answered && optIdx === quizState.idx ? SVG.check : '') +
                '</button>';
              }).join('') +
            '</div>' +
            (answered
              ? '<div style="margin-top:12px;">' +
                  '<div style="font-size:0.86rem;color:var(--mz-muted);margin-bottom:8px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(L(qEntry[2] + ': ' + qEntry[3] + ' (' + qEntry[4] + ')', qEntry[2] + ': ' + qEntry[4])) +
                  '</div>' +
                  '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-quiz-next" style="width:100%;">' +
                    esc(L('Next Divine Name ›', 'اگلا اسمِ الٰہی ›')) +
                  '</button>' +
                '</div>'
              : '') +
          '</section>';

        var qAudBtn = resultsEl.querySelector('#mz-quiz-audio');
        if (qAudBtn && qAudio) qAudBtn.addEventListener('click', function () { toggleAudio(qAudio, qEntry[2]); });

        resultsEl.querySelectorAll('[data-quiz-opt]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (quizState.picked !== -1) return;
            var picked = Number(btn.getAttribute('data-quiz-opt'));
            quizState.picked = picked;
            quizState.total += 1;
            if (picked === quizState.idx) {
              quizState.score += 1;
              quizState.streak += 1;
              haptic('success');
            } else {
              quizState.streak = 0;
              haptic('light');
            }
            paint99Names(body);
          });
        });

        var qNext = resultsEl.querySelector('#mz-quiz-next');
        if (qNext) {
          qNext.addEventListener('click', function () {
            nextAsmaQuizQuestion(names);
            paint99Names(body);
          });
        }
        return;
      }

      function renderAsmaResults() {
        if (!resultsEl) return;
        var q = namesQuery.trim().toLowerCase();
        var filtered = names.filter(function (n) {
          if (!q) return true;
          return (String(n[0]) + ' ' + n[1] + ' ' + n[2] + ' ' + n[3] + ' ' + n[4] + ' ' + n[5]).toLowerCase().indexOf(q) !== -1;
        });
        if (!filtered.length) {
          resultsEl.innerHTML = '<div class="ae-mz-card" style="grid-column:1/-1;text-align:center;"><p class="ae-mz-en" style="margin:0;color:var(--mz-muted);">' + esc(L('No matching Names found.', 'کوئی اسمِ الٰہی نہیں ملا۔')) + '</p></div>';
          return;
        }
        resultsEl.innerHTML = filtered.map(function (n) {
          var cnt = z.asmaCounts[n[0]] || 0;
          var hasAud = !!resolveAsmaAudio(n);
          return '<button type="button" class="ae-mz-name-card" data-asma-num="' + n[0] + '">' +
            '<span style="font-size:0.72rem;color:var(--mz-gold);font-weight:700;">#' + n[0] + (cnt ? ' · ' + cnt + 'x' : '') + (hasAud ? ' · ♪' : '') + '</span>' +
            '<span class="ae-ar" lang="ar" dir="rtl" style="color:var(--mz-text);">' + esc(n[1]) + '</span>' +
            '<span style="font-size:0.84rem;font-weight:700;color:var(--mz-emerald);">' + esc(n[2]) + '</span>' +
            '<span style="font-size:0.76rem;color:var(--mz-muted);line-height:1.3;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(n[3], n[4])) + '</span>' +
          '</button>';
        }).join('');
      }

      renderAsmaResults();

      var srch = body.querySelector('#mz-asma-search');
      if (srch) {
        srch.addEventListener('input', function () {
          namesQuery = srch.value;
          renderAsmaResults();
        });
      }

      if (resultsEl) {
        resultsEl.addEventListener('click', function (ev) {
          var btn = ev.target.closest('[data-asma-num]');
          if (!btn) return;
          var num = Number(btn.getAttribute('data-asma-num'));
          var entry = names.filter(function (x) { return x[0] === num; })[0];
          if (!entry) return;
          openAsmaStudySheet(entry, renderAsmaResults);
        });
      }

      if (initialAsmaNum > 0) {
        var matchedEntry = names.filter(function (x) { return x[0] === initialAsmaNum; })[0];
        initialAsmaNum = 0;
        if (matchedEntry) {
          setTimeout(function () { openAsmaStudySheet(matchedEntry, renderAsmaResults); }, 100);
        }
      }
    }

    function openAsmaStudySheet(entry, onUpdated) {
      var num = entry[0];
      var cnt = z.asmaCounts[num] || 0;
      var audioUrl = resolveAsmaAudio(entry);
      var html =
        '<div class="ae-mz-sheet" style="text-align:center;padding:6px 4px;">' +
          '<div style="font-size:0.8rem;color:var(--mz-gold);font-weight:700;">#' + num + ' · ' + esc(entry[5] || '') + ' (' + esc(entry[6] || 'verbatim') + ')</div>' +
          '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:2.3rem;margin:8px 0;color:var(--mz-text);">' + esc(entry[1]) + '</div>' +
          '<div style="font-size:1.05rem;font-weight:700;color:var(--mz-emerald);">' + esc(entry[2]) + '</div>' +
          '<div class="ae-mz-en" style="margin-top:6px;">' + esc(entry[3]) + '</div>' +
          '<div class="ae-mz-ur-text ae-ur" style="text-align:center;">' + esc(entry[4]) + '</div>' +
          '<div class="ae-mz-btn-row" style="justify-content:center;margin-top:14px;">' +
            (audioUrl
              ? '<button type="button" class="ae-mz-btn" data-mz-sheet-act="asma-audio" data-audio-url="' + esc(audioUrl) + '" data-audio-lbl="' + esc(entry[2]) + '">' +
                  SVG.play + ' <span>' + esc(L('Listen Qari', 'تلفظ سنیں')) + '</span>' +
                '</button>'
              : '') +
            '<button type="button" class="ae-mz-btn ae-mz-btn-primary" data-mz-sheet-act="asma-tap" data-asma-id="' + num + '">' +
              esc(L('Tap to Recite', 'پڑھیں')) + ' (<span id="mz-asma-sheet-cnt">' + cnt + '</span>)' +
            '</button>' +
            '<button type="button" class="ae-mz-btn ae-mz-btn-gold" data-mz-sheet-act="asma-tasbeeh" data-asma-id="' + num + '">' +
              SVG.tasbiyat + ' <span>' + esc(L('Smart Tasbeeh (99x)', 'تسبیح (99)')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>';

      global.__aeMzAsmaRefresh = onUpdated;
      if (AE && typeof AE.openSheet === 'function') {
        AE.openSheet(L('Asma-ul-Husna #' + num, 'اسمائے حسنیٰ #' + num), html);
      }
    }

    function paintCustomBuilder(body) {
      if (global.AEWazifaStudio && typeof global.AEWazifaStudio.mount === 'function') {
        global.AEWazifaStudio.mount(body, {
          tab: (params && params.mode === 'builder') ? 'builder' : 'manager',
          editSlug: (params && params.editSlug) || null
        });
        return;
      }
      var list = z.customWazifas || [];
      var editItem = editingWazifaId ? list.filter(function (x) { return x.id === editingWazifaId; })[0] : null;

      body.innerHTML =
        '<section class="ae-mz-card">' +
          '<h3 style="margin:0 0 10px;font-size:1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
            esc(editItem ? L('Edit Personal Wazifa', 'ذاتی وظیفہ ترمیم کریں') : L('Add Personal Wazifa', 'نیا ذاتی وظیفہ شامل کریں')) +
          '</h3>' +
          '<div style="display:flex;flex-direction:column;gap:8px;">' +
            '<input type="text" id="mz-cw-title" class="ae-mz-input" value="' + esc(editItem ? editItem.title : '') + '" placeholder="' + esc(L('Title (e.g., Morning Istighfar)', 'عنوان (مثلاً صبح کا استغفار)')) + '"/>' +
            '<textarea id="mz-cw-arabic" class="ae-mz-textarea ae-ar" lang="ar" dir="rtl" style="min-height:82px;font-size:1.25rem;" placeholder="' + esc(L('Arabic or Wazifa text...', 'عربی یا وظیفہ کا متن...')) + '">' + esc(editItem ? editItem.arabic : '') + '</textarea>' +
            '<div style="display:grid;grid-template-columns:108px 1fr;gap:8px;">' +
              '<input type="number" id="mz-cw-target" class="ae-mz-input" min="1" max="100000" value="' + esc(editItem ? editItem.target : 33) + '" placeholder="33" aria-label="Repeat target"/>' +
              '<input type="text" id="mz-cw-note" class="ae-mz-input" value="' + esc(editItem ? (editItem.note || '') : '') + '" placeholder="' + esc(L('Optional timing or note', 'اختیاری وقت یا نوٹ')) + '"/>' +
            '</div>' +
            '<div class="ae-mz-btn-row">' +
              '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-cw-save" style="flex:1 1 140px;">' +
                SVG.check + ' <span>' + esc(editItem ? L('Update Wazifa', 'تبدیلی محفوظ کریں') : L('Save Wazifa', 'وظیفہ محفوظ کریں')) + '</span>' +
              '</button>' +
              (editItem ? '<button type="button" class="ae-mz-btn" id="mz-cw-cancel">' + esc(L('Cancel', 'منسوخ')) + '</button>' : '') +
            '</div>' +
          '</div>' +
        '</section>' +

        '<div class="ae-mz-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
          '<div style="font-weight:700;font-size:0.95rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('My Saved Wazaif (' + list.length + ')', 'میرے محفوظ وظائف (' + list.length + ')')) + '</div>' +
          '<div class="ae-mz-btn-row">' +
            '<button type="button" class="ae-mz-btn ae-mz-btn-gold" id="mz-cw-print">' + SVG.print + ' <span>' + esc(L('A4 Print / Export', 'A4 پرنٹ / ایکسپورٹ')) + '</span></button>' +
            '<button type="button" class="ae-mz-btn" id="mz-cw-copyall">' + SVG.copy + ' <span>' + esc(L('Copy All', 'سب کاپی')) + '</span></button>' +
          '</div>' +
        '</div>' +

        list.map(function (w) {
          var cur = w.count || 0;
          var tgt = Math.max(1, Number(w.target) || 1);
          var done = cur >= tgt;
          return '<article class="ae-mz-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">' +
              '<div style="font-weight:700;font-size:0.98rem;color:var(--mz-text);">' + escClean(w.title) + '</div>' +
              '<span style="font-size:0.8rem;color:var(--mz-gold);font-weight:700;">' + tgt + 'x</span>' +
            '</div>' +
            (w.arabic ? '<div class="ae-mz-ar-box ae-ar" lang="ar" dir="rtl">' + esc(w.arabic) + '</div>' : '') +
            (w.note ? '<div class="ae-mz-ref">' + escClean(w.note) + '</div>' : '') +
            '<div class="ae-mz-btn-row" style="justify-content:space-between;margin-top:10px;">' +
              '<button type="button" class="ae-mz-rep-pill' + (done ? ' done' : '') + '" data-cw-inc="' + esc(w.id) + '">' +
                (done ? (SVG.check + ' ' + esc(L('Done', 'مکمل')) + ' (' + tgt + '/' + tgt + ')') : (cur + ' / ' + tgt)) +
              '</button>' +
              '<div class="ae-mz-btn-row">' +
                '<button type="button" class="ae-mz-btn" data-cw-tb="' + esc(w.id) + '" aria-label="' + esc(L('Count in Smart Tasbeeh', 'تسبیح میں گنیں')) + '">' + SVG.tasbiyat + '</button>' +
                '<button type="button" class="ae-mz-btn" data-cw-edit="' + esc(w.id) + '">' + esc(L('Edit', 'ترمیم')) + '</button>' +
                '<button type="button" class="ae-mz-btn" data-cw-del="' + esc(w.id) + '" style="color:var(--danger,#9f1239);">' + esc(L('Delete', 'حذف')) + '</button>' +
              '</div>' +
            '</div>' +
          '</article>';
        }).join('') +

        '<div id="ae-mz-print-area" style="display:none;"></div>';

      var saveBtn = body.querySelector('#mz-cw-save');
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          var title = (body.querySelector('#mz-cw-title').value || '').trim();
          var arabic = (body.querySelector('#mz-cw-arabic').value || '').trim();
          var target = Math.max(1, parseInt(body.querySelector('#mz-cw-target').value, 10) || 33);
          var note = (body.querySelector('#mz-cw-note').value || '').trim();
          if (!title && !arabic) {
            toast('Please enter a title or text.', 'براہ کرم عنوان یا متن درج کریں۔');
            return;
          }
          if (editingWazifaId) {
            z.customWazifas = z.customWazifas.map(function (x) {
              return x.id === editingWazifaId ? Object.assign({}, x, { title: title || 'Custom Wazifa', arabic: arabic, target: target, note: note }) : x;
            });
            editingWazifaId = null;
          } else {
            z.customWazifas.unshift({
              id: 'cw_' + Date.now(),
              title: title || 'Custom Wazifa',
              arabic: arabic,
              target: target,
              count: 0,
              note: note
            });
          }
          saveState();
          haptic('success', true);
          toast('Custom Wazifa saved.', 'ذاتی وظیفہ محفوظ ہو گیا۔');
          paintCustomBuilder(body);
        });
      }

      var cancelBtn = body.querySelector('#mz-cw-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { editingWazifaId = null; paintCustomBuilder(body); });

      body.querySelectorAll('[data-cw-inc]').forEach(function (b) {
        b.addEventListener('click', function () {
          var item = z.customWazifas.filter(function (x) { return x.id === b.getAttribute('data-cw-inc'); })[0];
          if (!item) return;
          if ((item.count || 0) >= item.target) {
            item.count = 0;
            haptic('light');
          } else {
            item.count = (item.count || 0) + 1;
            haptic(item.count >= item.target ? 'success' : 'light');
          }
          saveState();
          paintCustomBuilder(body);
        });
      });

      body.querySelectorAll('[data-cw-tb]').forEach(function (b) {
        b.addEventListener('click', function () {
          var item = z.customWazifas.filter(function (x) { return x.id === b.getAttribute('data-cw-tb'); })[0];
          if (!item) return;
          z.presetId = 'custom';
          z.customTitle = item.title;
          z.customArabic = item.arabic;
          z.customTarget = item.target;
          z.target = item.target;
          z.count = item.count || 0;
          saveState();
          AE.navigate('zikr-tasbeeh');
        });
      });

      body.querySelectorAll('[data-cw-edit]').forEach(function (b) {
        b.addEventListener('click', function () {
          editingWazifaId = b.getAttribute('data-cw-edit');
          paintCustomBuilder(body);
        });
      });

      body.querySelectorAll('[data-cw-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-cw-del');
          z.customWazifas = z.customWazifas.filter(function (x) { return x.id !== id; });
          if (editingWazifaId === id) editingWazifaId = null;
          saveState();
          paintCustomBuilder(body);
        });
      });

      var copyAllBtn = body.querySelector('#mz-cw-copyall');
      if (copyAllBtn) {
        copyAllBtn.addEventListener('click', function () {
          var hdr = isUr() ? 'میرے ذاتی وظائف کا جدول\n\n' : 'MY PERSONAL WAZAIF SCHEDULE\n\n';
          var noteLbl = isUr() ? 'نوٹ: ' : 'Note: ';
          var txt = hdr + (z.customWazifas || []).map(function (w, i) {
            return (i + 1) + '. ' + w.title + ' (' + w.target + 'x)\n' + (w.arabic ? w.arabic + '\n' : '') + (w.note ? noteLbl + w.note + '\n' : '');
          }).join('\n');
          copyStr(txt, 'Wazaif schedule copied', 'وظائف کی فہرست کاپی ہو گئی');
        });
      }

      var printBtn = body.querySelector('#mz-cw-print');
      if (printBtn) {
        printBtn.addEventListener('click', function () {
          var area = body.querySelector('#ae-mz-print-area');
          if (area) {
            area.style.display = 'block';
            area.innerHTML =
              '<h1 style="margin:0 0 8px;font-size:20px;border-bottom:2px solid #0c4a38;padding-bottom:6px;">' + esc(L('Al-Ehsan - Personal Wazifa Sheet', 'الاحسان - ذاتی وظائف شیٹ')) + '</h1>' +
              '<div style="font-size:12px;color:#555;margin-bottom:14px;">' + esc(L('Printed: ', 'تاریخ: ') + todayKey()) + '</div>' +
              (z.customWazifas || []).map(function (w, i) {
                return '<div style="border:1px solid #ccc;border-radius:8px;padding:12px;margin-bottom:10px;page-break-inside:avoid;">' +
                  '<div style="font-weight:700;font-size:15px;">' + (i + 1) + '. ' + escClean(w.title) + ' (' + w.target + 'x)</div>' +
                  (w.arabic ? '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:22px;margin:8px 0;text-align:right;">' + esc(w.arabic) + '</div>' : '') +
                  (w.note ? '<div style="font-size:12px;color:#444;">' + escClean(w.note) + '</div>' : '') +
                '</div>';
              }).join('');
          }
          try {
            global.print();
          } catch (_) {
            toast('Print not available on this device - use Copy All.', 'پرنٹ دستیاب نہیں، کاپی استعمال کریں۔');
          }
          setTimeout(function () { if (area) area.style.display = 'none'; }, 500);
        });
      }
    }

    var onMiscAudioChange = function () {
      if (!disposed && activeSection === 'litanies' && openLitanyTopic && !seqState.active) {
        paintLitanies(root.querySelector('#mz-misc-body'));
      }
    };
    document.addEventListener('ae:audio-change', onMiscAudioChange);
    activeCleanups.push(function () {
      disposed = true;
      document.removeEventListener('ae:audio-change', onMiscAudioChange);
      if (global.AEWazifaStudio) {
        if (typeof global.AEWazifaStudio.resetSubTabHistory === 'function') {
          global.AEWazifaStudio.resetSubTabHistory({ silentHistory: true });
        }
        if (typeof global.AEWazifaStudio.closeStepSheet === 'function') {
          global.AEWazifaStudio.closeStepSheet({ silentHistory: true });
        }
      }
      var wzOv = document.getElementById('ae-wz-sheet-overlay');
      if (wzOv && wzOv.classList.contains('open')) {
        wzOv.classList.remove('open');
        wzOv.setAttribute('aria-hidden', 'true');
      }
    });

    paint();

    if (initialLitanySlug) {
      openLitanyBySlug(initialLitanySlug, root.querySelector('#mz-misc-body'), true);
    }

    return function () { runCleanups(); };
  }

  /* ========================================================================
     CONTEXTUAL PRODUCT SHEETS (Ma'mulat & Zikr)
     ======================================================================== */
  function buildMamulatSheetHTML() {
    var m = ensureState().mamulat;
    var wuqufOpts = [
      { min: 30, en: '30m', ur: '30 منٹ' },
      { min: 60, en: '60m', ur: '60 منٹ' },
      { min: 120, en: '2h', ur: '2 گھنٹے' },
      { min: 0, en: 'Off', ur: 'بند' }
    ];
    return '<div class="ae-mz-sheet">' +
      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Rest / Travel Pause', 'سفر / آرام کا وقفہ')) + '</div>' +
          '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Compassionate pause with zero streak pressure', 'بغیر کسی دباؤ کے آرام یا سفر کا وقفہ')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-mz-toggle' + (m.restPause ? ' on' : '') + '" data-mz-sheet-act="m-rest">' + esc(m.restPause ? L('On', 'آن') : L('Off', 'بند')) + '</button>' +
      '</div>' +

      '<div class="ae-mz-sheet-row" style="flex-direction:column;align-items:stretch;">' +
        '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Muraqaba Default Duration', 'مراقبہ کا بنیادی دورانیہ')) + '</div>' +
        '<div class="ae-mz-pill-row">' +
          [{ min: 20, en: '20m', ur: '20 منٹ' }, { min: 40, en: '40m', ur: '40 منٹ' }, { min: 60, en: '60m', ur: '60 منٹ' }, { min: 90, en: '90m', ur: '90 منٹ' }, { min: 120, en: '2h', ur: '2 گھنٹے' }].map(function (pr) {
            return '<button type="button" class="ae-mz-pill' + (Number(m.muraqabaMin) === pr.min ? ' active' : '') + '" data-mz-sheet-act="m-mins" data-val="' + pr.min + '">' + esc(L(pr.en, pr.ur)) + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="ae-mz-sheet-row" style="flex-direction:column;align-items:stretch;">' +
        '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Wuquf-e-Qalbi Interval', 'وقوفِ قلبی وقفہ')) + '</div>' +
        '<div class="ae-mz-pill-row">' +
          wuqufOpts.map(function (iv) {
            return '<button type="button" class="ae-mz-pill' + (Number(m.wuqufIntervalMin) === iv.min ? ' active' : '') + '" data-mz-sheet-act="m-wuquf" data-val="' + iv.min + '">' + esc(L(iv.en, iv.ur)) + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="ae-mz-sheet-row" style="flex-direction:column;align-items:stretch;gap:10px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
          '<div>' +
            '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Private PIN Lock', 'نجی پن لاک')) + '</div>' +
            '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(m.privatePin ? L('4-digit PIN active on My Report', '4 ہندسوں کا پن فعال ہے') : L('Manage PIN in My Report', 'میری رپورٹ میں پن سیٹ کریں')) + '</div>' +
          '</div>' +
          '<button type="button" class="ae-mz-toggle' + (m.privatePin ? ' on' : '') + '" data-mz-sheet-act="m-pin">' + esc(m.privatePin ? L(sheetPinPromptOpen ? 'Cancel' : 'Manage', sheetPinPromptOpen ? 'منسوخ' : 'ترتیب') : L('Setup', 'سیٹ اپ')) + '</button>' +
        '</div>' +
        (m.privatePin && sheetPinPromptOpen
          ? '<div style="padding:10px 12px;border-radius:12px;background:var(--mz-card-2);border:1px solid var(--mz-border);display:flex;flex-direction:column;gap:8px;">' +
              '<div style="font-size:0.8rem;font-weight:700;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Verify current 4-digit PIN to clear or change', 'پن تبدیل یا ختم کرنے کے لیے موجودہ 4 ہندسوں کا پن درج کریں')) + '</div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
                '<input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" id="mz-sheet-cur-pin" class="ae-mz-input" style="text-align:center;" placeholder="' + esc(L('Current PIN', 'موجودہ پن')) + '" aria-label="Current 4-digit PIN"/>' +
                '<input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" id="mz-sheet-new-pin" class="ae-mz-input" style="text-align:center;" placeholder="' + esc(L('New PIN (optional)', 'نیا پن (اختیاری)')) + '" aria-label="New 4-digit PIN"/>' +
              '</div>' +
              (sheetPinErr ? '<div style="font-size:0.78rem;font-weight:700;color:var(--danger,#9f1239);">' + esc(sheetPinErr) + '</div>' : '') +
              '<div class="ae-mz-btn-row">' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-primary" data-mz-sheet-act="m-pin-confirm-change">' + esc(L('Update PIN', 'پن تبدیل کریں')) + '</button>' +
                '<button type="button" class="ae-mz-btn" data-mz-sheet-act="m-pin-confirm-clear">' + esc(L('Clear PIN', 'پن ختم کریں')) + '</button>' +
              '</div>' +
            '</div>'
          : '') +
      '</div>' +
    '</div>';
  }

  function buildZikrSheetHTML() {
    var z = ensureState().zikr;
    return '<div class="ae-mz-sheet">' +
      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Haptic Feedback', 'ہلکی وائبریشن (ہیپٹک)')) + '</div>' +
          '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Gentle pulse on each tap & milestones', 'ہر ٹیپ اور 33/66/99/100 پر احساس')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-mz-toggle' + (z.haptics ? ' on' : '') + '" data-mz-sheet-act="z-haptics">' + esc(z.haptics ? L('On', 'آن') : L('Off', 'بند')) + '</button>' +
      '</div>' +

      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Wooden Bead Click Sound', 'تسبیح کے دانے کی آواز')) + '</div>' +
          '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Soft acoustic wood tap on each count', 'ہر گنتی پر ہلکی لکڑی کی آواز')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-mz-toggle' + (z.soundClick ? ' on' : '') + '" data-mz-sheet-act="z-sound">' + esc(z.soundClick ? L('On', 'آن') : L('Off', 'بند')) + '</button>' +
      '</div>' +

      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Volume-Down Hardware Counting', 'والیوم ڈاؤن بٹن سے گنتی')) + '</div>' +
          '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Eyes-free counting using phone Volume Down key', 'اسکرین دیکھے بغیر والیوم بٹن سے تسبیح')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-mz-toggle' + (z.volKey ? ' on' : '') + '" data-mz-sheet-act="z-vol">' + esc(z.volKey ? L('On', 'آن') : L('Off', 'بند')) + '</button>' +
      '</div>' +

      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Auto-Advance Tasbeeh-e-Fatimah', 'تسبیحِ فاطمہ خودکار تبدیلی')) + '</div>' +
          '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Automatically step from 33 -> 33 -> 34', '33 کے بعد اگلے ذکر پر خودکار منتقلی')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-mz-toggle' + (z.autoAdvance ? ' on' : '') + '" data-mz-sheet-act="z-auto">' + esc(z.autoAdvance ? L('On', 'آن') : L('Off', 'بند')) + '</button>' +
      '</div>' +
    '</div>';
  }

  function bindGlobalSheetActions() {
    if (global.__aeMzSheetBound) return;
    global.__aeMzSheetBound = true;

    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-mz-sheet-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-mz-sheet-act');
      var st = ensureState();
      var m = st.mamulat;
      var z = st.zikr;
      var sheetEl = btn.closest('.ae-mz-sheet');

      if (act === 'm-rest') {
        m.restPause = !m.restPause;
        saveState();
        haptic('light');
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
        if (AE && typeof AE.rerender === 'function') AE.rerender(true);
        return;
      }
      if (act === 'm-mins') {
        m.muraqabaMin = Number(btn.getAttribute('data-val')) || 20;
        saveState();
        haptic('light');
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
        return;
      }
      if (act === 'm-wuquf') {
        var wMins = Number(btn.getAttribute('data-val')) || 0;
        m.wuqufIntervalMin = wMins;
        m.wuqufNextDue = wMins > 0 ? (Date.now() + wMins * 60000) : 0;
        saveState();
        haptic('light');
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
        return;
      }
      if (act === 'm-pin') {
        if (m.privatePin) {
          sheetPinPromptOpen = !sheetPinPromptOpen;
          sheetPinErr = '';
          if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
        } else {
          sheetPinPromptOpen = false;
          sheetPinErr = '';
          if (AE && typeof AE.closeSheet === 'function') AE.closeSheet();
          AE.navigate('mamulat-report');
        }
        return;
      }
      if (act === 'm-pin-confirm-clear' || act === 'm-pin-confirm-change') {
        var curInp = sheetEl ? sheetEl.querySelector('#mz-sheet-cur-pin') : null;
        var newInp = sheetEl ? sheetEl.querySelector('#mz-sheet-new-pin') : null;
        var curVal = curInp ? curInp.value.replace(/\D/g, '') : '';
        var newVal = newInp ? newInp.value.replace(/\D/g, '') : '';
        if (!curVal || curVal !== String(m.privatePin)) {
          sheetPinErr = L('Current PIN is incorrect.', 'موجودہ پن درست نہیں ہے۔');
          haptic('error', true);
          toast('Current PIN is incorrect.', 'موجودہ پن درست نہیں ہے۔');
          if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
          return;
        }
        if (act === 'm-pin-confirm-change') {
          if (newVal.length !== 4) {
            sheetPinErr = L('Enter a valid 4-digit new PIN.', 'براہ کرم نیا 4 ہندسوں کا پن درج کریں۔');
            haptic('error', true);
            if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
            return;
          }
          m.privatePin = newVal;
          pinSessionUnlocked = true;
          sheetPinPromptOpen = false;
          sheetPinErr = '';
          saveState();
          haptic('success', true);
          toast('Private 4-digit PIN updated.', 'نجی پن تبدیل کر دیا گیا۔');
          if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
          return;
        }
        m.privatePin = '';
        pinSessionUnlocked = false;
        sheetPinPromptOpen = false;
        sheetPinErr = '';
        saveState();
        haptic('success', true);
        toast('Private PIN lock cleared.', 'نجی پن ختم کر دیا گیا۔');
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
        if (AE && typeof AE.rerender === 'function') AE.rerender(true);
        return;
      }
      if (act === 'z-haptics') {
        z.haptics = !z.haptics;
        saveState();
        if (z.haptics) haptic('light', true);
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildZikrSheetHTML();
        if (currentTasbeehPainter) currentTasbeehPainter(false);
        return;
      }
      if (act === 'z-sound') {
        z.soundClick = !z.soundClick;
        saveState();
        if (z.soundClick) playWarmChime('bead');
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildZikrSheetHTML();
        if (currentTasbeehPainter) currentTasbeehPainter(false);
        return;
      }
      if (act === 'z-vol') {
        z.volKey = !z.volKey;
        saveState();
        haptic('light');
        var mainEl = document.getElementById('ae-main');
        var onTasbeeh = !!(currentTasbeehPainter || (mainEl && mainEl.dataset && mainEl.dataset.route === 'zikr-tasbeeh'));
        if (onTasbeeh) {
          setVolumeTasbeehBridge(Boolean(z.volKey));
        }
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildZikrSheetHTML();
        return;
      }
      if (act === 'z-auto') {
        z.autoAdvance = !z.autoAdvance;
        saveState();
        haptic('light');
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildZikrSheetHTML();
        return;
      }
      if (act === 'asma-audio') {
        toggleAudio(btn.getAttribute('data-audio-url'), btn.getAttribute('data-audio-lbl'));
        return;
      }
      if (act === 'asma-tap') {
        var id = Number(btn.getAttribute('data-asma-id'));
        z.asmaCounts[id] = (z.asmaCounts[id] || 0) + 1;
        saveState();
        haptic('light');
        var cntEl = document.getElementById('mz-asma-sheet-cnt');
        if (cntEl) cntEl.textContent = String(z.asmaCounts[id]);
        if (typeof global.__aeMzAsmaRefresh === 'function') global.__aeMzAsmaRefresh();
        return;
      }
      if (act === 'asma-tasbeeh') {
        var aid = Number(btn.getAttribute('data-asma-id'));
        var names = Array.isArray(global.ASMA_UL_HUSNA_99) ? global.ASMA_UL_HUSNA_99 : [];
        var entry = names.filter(function (x) { return x[0] === aid; })[0];
        if (entry) {
          z.presetId = 'custom';
          z.customTitle = entry[2] + ' (' + entry[3] + ')';
          z.customArabic = 'يَا ' + String(entry[1] || '').replace(/^(?:اَلْ?|الْ?)/, '').replace(/^([\u0621-\u064A])\u0651/, '$1');
          z.customTarget = 99;
          z.target = 99;
          z.count = 0;
          saveState();
          if (AE && typeof AE.closeSheet === 'function') AE.closeSheet();
          AE.navigate('zikr-tasbeeh');
        }
      }
    });
  }

  /* ========================================================================
     REGISTRATION & BOOTSTRAP
     ======================================================================== */
  function initModule() {
    AE = global.AE;
    if (!AE || typeof AE.registerView !== 'function') return false;

    injectStyles();
    ensureState();
    ensureTaleemAudioMapLoaded();
    bindGlobalSheetActions();
    bindGlobalAudioSequenceListener();
    startWuqufGlobalMonitor();

    /* Cleanup volume-tasbeeh bridge whenever route changes away */
    if (!global.__aeMzRouteBound) {
      global.__aeMzRouteBound = true;
      document.addEventListener('ae:route', function (ev) {
        var r = ev && ev.detail ? ev.detail.route : '';
        if (r !== 'zikr-tasbeeh') {
          setVolumeTasbeehBridge(false);
        }
      });
    }

    /* Expose Hardware Volume Down Tasbeeh hook */
    AE.tasbeehIncrement = function () {
      return tasbeehIncrement(true);
    };

    /* Product 2: Naqshbandi Ma'mulat Views */
    AE.registerView('mamulat', renderMamulatHub);
    AE.registerView('mamulat-muraqaba', renderMuraqaba);
    AE.registerView('mamulat-tasbiyat', renderTasbiyat);
    AE.registerView('mamulat-tilawat', renderTilawat);
    AE.registerView('mamulat-wuquf', renderWuquf);
    AE.registerView('mamulat-rabt', renderRabt);
    AE.registerView('mamulat-card', renderMamulatCard);
    AE.registerView('mamulat-report', renderReport);

    /* Product 3: Zikr & Wazaif Views */
    AE.registerView('zikr', renderZikrHub);
    AE.registerView('zikr-tasbeeh', renderTasbeeh);
    AE.registerView('zikr-adaab', renderAdaab);
    AE.registerView('zikr-morning', function (root, params) { return renderAzkarView(root, params, 'morning'); });
    AE.registerView('zikr-evening', function (root, params) { return renderAzkarView(root, params, 'evening'); });
    AE.registerView('zikr-quranic', renderQuranicWazaif);
    AE.registerView('zikr-misc', renderMiscZikr);

    /* Contextual Product Sheets */
    if (typeof AE.registerProductSheet === 'function') {
      AE.registerProductSheet('mamulat', function (container) {
        sheetPinPromptOpen = false;
        sheetPinErr = '';
        var html = buildMamulatSheetHTML();
        if (container && container.nodeType === 1) {
          container.innerHTML = html;
          return;
        }
        if (typeof AE.openSheet === 'function') {
          AE.openSheet(L("Ma'mulat Settings", 'معمولات کی ترتیبات'), html);
        }
      });

      AE.registerProductSheet('zikr', function (container) {
        var html = buildZikrSheetHTML();
        if (container && container.nodeType === 1) {
          container.innerHTML = html;
          return;
        }
        if (typeof AE.openSheet === 'function') {
          AE.openSheet(L('Zikr & Tasbeeh Settings', 'ذکر اور تسبیح کی ترتیبات'), html);
        }
      });
    }

    return true;
  }

  if (!initModule()) {
    document.addEventListener('DOMContentLoaded', initModule);
  }
})(window);
