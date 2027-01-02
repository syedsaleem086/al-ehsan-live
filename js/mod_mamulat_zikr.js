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
  var pinUnlockedMemberId = null;
  var pinFailedAttempts = 0;
  var pinLockoutUntil = 0;
  var sheetPinPromptOpen = false;
  var sheetPinErr = '';
  var currentTasbeehPainter = null;
  var currentTasbeehPatcher = null;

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

  function isMashaikh() {
    return !!(global.AE && typeof global.AE.isMashaikhAccess === 'function' && global.AE.isMashaikhAccess());
  }

  function mzFm() { return global.AEFeatures || null; }
  function mzVis(id, opts) { var F = mzFm(); return !F || F.isVisible(id, opts); }
  function mzTitle(id, en, ur) { var F = mzFm(); return F ? F.getTitle(id, en, ur) : L(en, ur); }
  function mzSub(id, en, ur) { var F = mzFm(); return F ? F.getSubtitle(id, en, ur) : L(en, ur); }
  function mzOrder(list, idKey, opts) { var F = mzFm(); return F ? F.applyList(list, idKey || 'fid', opts) : list; }
  function mzEmptyTabsHTML(enMsg, urMsg) {
    return '<section class="ae-mz-card" style="text-align:center;padding:24px 16px;">' +
      '<p class="' + (isUr() ? 'ae-ur' : '') + '" style="margin:0;color:var(--mz-muted);font-size:0.92rem;">' +
        esc(L(enMsg || 'This section has no active tabs right now.', urMsg || 'اس حصے میں اس وقت کوئی فعال ٹیب موجود نہیں ہے۔')) +
      '</p>' +
    '</section>';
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

  function dateKeyFromTs(ts) {
    var d = new Date(Number(ts) || Date.now());
    if (isNaN(d.getTime())) return todayKey();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    return d.getFullYear() + '-' + (m.length < 2 ? '0' + m : m) + '-' + (day.length < 2 ? '0' + day : day);
  }

  function getActiveMemberId() {
    try {
      if (AE && AE.Family && typeof AE.Family.getActiveMember === 'function') {
        var am = AE.Family.getActiveMember();
        if (am && am.id) return String(am.id);
      }
    } catch (_) {}
    return 'self';
  }

  function isPinUnlockedForCurrentMember() {
    return Boolean(pinSessionUnlocked && pinUnlockedMemberId === getActiveMemberId());
  }

  function setPinUnlockedForCurrentMember(flag) {
    pinSessionUnlocked = Boolean(flag);
    pinUnlockedMemberId = flag ? getActiveMemberId() : null;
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

  /* Screen Wake Lock & Dedicated Authentic Hazrat DB Muraqaba Voice Alarm State */
  var wakeLockWanted = false;
  var wakeLockSentinel = null;
  var wakeLockListenerBound = false;
  var MURAQABA_START_GUIDANCE_URL = 'audio/muraqaba_start_guidance.mp3';
  var MURAQABA_START_SHORT_URL = 'audio/muraqaba_allah_3x.mp3';
  var MURAQABA_END_KALIMA_URL = 'audio/muraqaba_end_kalima.mp3';
  var muraqabaAudioPool = { guidance: null, short: null, end: null };
  var muraqabaAudioSlot = '';
  var muraqabaVoicePlaying = false;
  var muraqabaVoiceEndCb = null;
  var muraqabaVoiceGen = 0;
  var muraqabaVoiceFallbackTid = null;
  var muraqabaActiveTimerRunning = false;
  var muraqabaSessionActive = false;
  var KNOWN_LATAIF_IDS = ['qalb', 'ruh', 'sirr', 'khafi', 'akhfa', 'nafs', 'qalbia'];
  var MURAQABA_TIMER_PERSIST_KEY = 'ae_muraqaba_active_timer_v1';

  function acquireWebWakeLock() {
    try {
      if (!wakeLockWanted) return;
      if (typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
        navigator.wakeLock.request('screen').then(function (sentinel) {
          if (!wakeLockWanted) {
            try { sentinel.release(); } catch (_) {}
            return;
          }
          if (wakeLockSentinel && wakeLockSentinel !== sentinel) {
            try { wakeLockSentinel.release(); } catch (_) {}
          }
          wakeLockSentinel = sentinel;
          sentinel.addEventListener('release', function () {
            if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
          });
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function keepScreenOn(flag) {
    wakeLockWanted = !!flag;
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.setKeepScreenOn === 'function') {
        global.AndroidBridge.setKeepScreenOn(wakeLockWanted);
      }
    } catch (_) {}
    if (!wakeLockListenerBound && typeof document !== 'undefined') {
      wakeLockListenerBound = true;
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && wakeLockWanted && !wakeLockSentinel) {
          acquireWebWakeLock();
        }
      });
    }
    if (wakeLockWanted) {
      acquireWebWakeLock();
    } else if (wakeLockSentinel) {
      try { wakeLockSentinel.release(); } catch (_) {}
      wakeLockSentinel = null;
    }
  }

  function clearMuraqabaVoiceFallback() {
    if (muraqabaVoiceFallbackTid) {
      clearTimeout(muraqabaVoiceFallbackTid);
      muraqabaVoiceFallbackTid = null;
    }
  }

  function settleMuraqabaVoiceEnd(gen) {
    if (gen !== muraqabaVoiceGen) return;
    clearMuraqabaVoiceFallback();
    muraqabaVoicePlaying = false;
    muraqabaAudioSlot = '';
    var cb = muraqabaVoiceEndCb;
    muraqabaVoiceEndCb = null;
    if (typeof cb === 'function') {
      try { cb(); } catch (_) {}
    }
  }

  function getMuraqabaSlotUrl(slot) {
    if (slot === 'short') return MURAQABA_START_SHORT_URL;
    if (slot === 'end') return MURAQABA_END_KALIMA_URL;
    return MURAQABA_START_GUIDANCE_URL;
  }

  function ensureMuraqabaAudioEl(slot) {
    var key = (slot === 'short' || slot === 'end') ? slot : 'guidance';
    if (muraqabaAudioPool[key]) return muraqabaAudioPool[key];
    try {
      var el = new Audio(getMuraqabaSlotUrl(key));
      el.preload = 'auto';
      el.loop = false;
      el.playbackRate = 1.0;
      el.volume = 0.94;
      el._priming = false;
      el.addEventListener('ended', function () {
        if (el._priming) return;
        if (muraqabaAudioSlot === key) {
          settleMuraqabaVoiceEnd(muraqabaVoiceGen);
        }
      });
      el.addEventListener('error', function () {
        if (el._priming) {
          el._priming = false;
          return;
        }
        if (muraqabaVoicePlaying && muraqabaAudioSlot === key) {
          var errGen = muraqabaVoiceGen;
          muraqabaVoicePlaying = false;
          playWarmChime(key === 'end' ? 'complete' : 'start');
          clearMuraqabaVoiceFallback();
          muraqabaVoiceFallbackTid = setTimeout(function () {
            settleMuraqabaVoiceEnd(errGen);
          }, 1800);
        }
      });
      muraqabaAudioPool[key] = el;
      return el;
    } catch (_) {
      return null;
    }
  }

  function stopMuraqabaVoice3x() {
    muraqabaVoiceGen += 1;
    clearMuraqabaVoiceFallback();
    muraqabaVoiceEndCb = null;
    muraqabaVoicePlaying = false;
    muraqabaAudioSlot = '';
    ['guidance', 'short', 'end'].forEach(function (k) {
      var el = muraqabaAudioPool[k];
      if (el) {
        el._priming = false;
        try {
          el.pause();
          el.currentTime = 0;
        } catch (_) {}
      }
    });
  }

  function isMuraqabaVoicePlaying(slot) {
    if (!muraqabaVoicePlaying || !muraqabaAudioSlot) return false;
    if (slot && muraqabaAudioSlot !== slot) return false;
    var el = muraqabaAudioPool[muraqabaAudioSlot];
    return !!(el && !el.paused && !el.ended);
  }

  function getMuraqabaPlayingSlot() {
    return isMuraqabaVoicePlaying() ? muraqabaAudioSlot : '';
  }

  function playMuraqabaAudio(slot, opts) {
    var key = (slot === 'short' || slot === 'end') ? slot : 'guidance';
    var o = opts || {};
    stopAudioSafe();
    /* Stop any other clip first without dropping our new generation */
    ['guidance', 'short', 'end'].forEach(function (k) {
      var other = muraqabaAudioPool[k];
      if (other && k !== key) {
        other._priming = false;
        try {
          other.pause();
          other.currentTime = 0;
        } catch (_) {}
      }
    });
    var gen = ++muraqabaVoiceGen;
    clearMuraqabaVoiceFallback();
    var el = ensureMuraqabaAudioEl(key);
    if (!el) {
      muraqabaVoicePlaying = false;
      muraqabaAudioSlot = '';
      playWarmChime(key === 'end' ? 'complete' : 'start');
      if (typeof o.onEnd === 'function') {
        muraqabaVoiceFallbackTid = setTimeout(function () {
          if (gen === muraqabaVoiceGen) {
            muraqabaVoiceFallbackTid = null;
            try { o.onEnd(); } catch (_) {}
          }
        }, 1800);
      }
      return;
    }
    try {
      el._priming = false;
      muraqabaVoiceEndCb = typeof o.onEnd === 'function' ? o.onEnd : null;
      el.pause();
      el.currentTime = 0;
      el.playbackRate = 1.0;
      el.loop = false;
      el.volume = typeof o.volume === 'number' ? o.volume : (key === 'end' ? 0.96 : 0.92);
      muraqabaAudioSlot = key;
      muraqabaVoicePlaying = true;
      if (typeof o.onStart === 'function') {
        try { o.onStart(); } catch (_) {}
      }
      var pr = el.play();
      if (pr && typeof pr.catch === 'function') {
        pr.catch(function (err) {
          if (gen !== muraqabaVoiceGen) return;
          muraqabaVoicePlaying = false;
          muraqabaAudioSlot = '';
          if (err && err.name === 'AbortError') {
            clearMuraqabaVoiceFallback();
            if (muraqabaVoiceEndCb) {
              settleMuraqabaVoiceEnd(gen);
            }
            return;
          }
          playWarmChime(key === 'end' ? 'complete' : 'start');
          clearMuraqabaVoiceFallback();
          muraqabaVoiceFallbackTid = setTimeout(function () {
            settleMuraqabaVoiceEnd(gen);
          }, 1800);
        });
      }
    } catch (_) {
      if (gen !== muraqabaVoiceGen) return;
      muraqabaVoicePlaying = false;
      muraqabaAudioSlot = '';
      playWarmChime(key === 'end' ? 'complete' : 'start');
      muraqabaVoiceFallbackTid = setTimeout(function () {
        settleMuraqabaVoiceEnd(gen);
      }, 1800);
    }
  }

  function primeMuraqabaAudioSlot(slot) {
    var key = (slot === 'short' || slot === 'end') ? slot : 'guidance';
    if (isMuraqabaVoicePlaying(key)) return;
    var el = ensureMuraqabaAudioEl(key);
    if (!el || el._priming) return;
    try {
      var targetVol = key === 'end' ? 0.96 : 0.92;
      el._priming = true;
      el.volume = 0.001;
      var pr = el.play();
      if (pr && typeof pr.then === 'function') {
        pr.then(function () {
          if (!el._priming) return;
          el.pause();
          el.currentTime = 0;
          el.volume = targetVol;
          el._priming = false;
        }).catch(function () {
          if (el._priming) {
            el.volume = targetVol;
            el._priming = false;
          }
        });
      } else if (el._priming) {
        el.pause();
        el.currentTime = 0;
        el.volume = targetVol;
        el._priming = false;
      }
    } catch (_) {
      el._priming = false;
    }
  }

  function primeMuraqabaVoice3x(startMode, skipSlot) {
    var startSlot = startMode === 'short' ? 'short' : 'guidance';
    if (skipSlot !== startSlot) primeMuraqabaAudioSlot(startSlot);
    if (skipSlot !== 'end') primeMuraqabaAudioSlot('end');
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
      if (AE && typeof AE.save === 'function') {
        var res = AE.save();
        if (res === false) {
          toast('Device storage is full - changes may not be saved.', 'اسٹوریج بھر گیا ہے - تبدیلی محفوظ نہیں ہو سکی۔');
          return false;
        }
      }
    } catch (err) {
      if (err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014)) {
        toast('Device storage is full - changes could not be saved.', 'اسٹوریج بھر گیا ہے - تبدیلی محفوظ نہیں ہو سکی۔');
        return false;
      }
      return false;
    }
    return true;
  }

  function getMuraqabaPersistKey(memberId) {
    var mid = String(memberId || getActiveMemberId()).replace(/[^a-zA-Z0-9_-]/g, '_');
    return MURAQABA_TIMER_PERSIST_KEY + '_' + mid;
  }

  function persistMuraqabaTimerSnapshot(snap, memberId) {
    try {
      if (!global.localStorage) return false;
      var key = getMuraqabaPersistKey(memberId);
      if (!snap) {
        global.localStorage.removeItem(key);
        if (key !== MURAQABA_TIMER_PERSIST_KEY) {
          try { global.localStorage.removeItem(MURAQABA_TIMER_PERSIST_KEY); } catch (_) {}
        }
        return true;
      }
      var payload = Object.assign({}, snap, { memberId: memberId || getActiveMemberId() });
      global.localStorage.setItem(key, JSON.stringify(payload));
      return true;
    } catch (err) {
      if (err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014)) {
        return false;
      }
      return false;
    }
  }

  function clearPersistedMuraqabaTimer(memberId) {
    return persistMuraqabaTimerSnapshot(null, memberId);
  }

  function readPersistedMuraqabaTimer() {
    try {
      if (!global.localStorage) return null;
      var activeMid = getActiveMemberId();
      var key = getMuraqabaPersistKey(activeMid);
      var raw = global.localStorage.getItem(key);
      if (!raw && activeMid === 'self') {
        raw = global.localStorage.getItem(MURAQABA_TIMER_PERSIST_KEY);
      }
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object') {
        clearPersistedMuraqabaTimer(activeMid);
        return null;
      }
      if (data.memberId && data.memberId !== activeMid) {
        return null;
      }
      var age = Date.now() - (Number(data.savedAt) || 0);
      if (KNOWN_LATAIF_IDS.indexOf(data.sabaqId) === -1 || !(Number(data.totalSec) > 0) || age < 0 || age > 86400000) {
        clearPersistedMuraqabaTimer(activeMid);
        return null;
      }
      return data;
    } catch (_) {
      return null;
    }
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
    var strayZoom = typeof document !== 'undefined' ? document.getElementById('ae-mz-torso-zoom-modal') : null;
    if (strayZoom && strayZoom.parentNode) {
      strayZoom.parentNode.removeChild(strayZoom);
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
    stopMuraqabaVoice3x();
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
    stopMuraqabaVoice3x();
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
      if (detail.playing && detail.source !== 'muraqaba') {
        stopMuraqabaVoice3x();
      }
      if (seqState.active && !detail.playing) {
        if (detail.reason === 'stopped' || detail.reason === 'paused' || detail.reason === 'error') {
          stopSequence(true);
          return;
        }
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
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (seqState.active) stopSequence(false);
        if (!muraqabaActiveTimerRunning && isMuraqabaVoicePlaying()) {
          stopMuraqabaVoice3x();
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
    prev: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    warn: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    more: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    layers: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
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

    var m = AE.state.mamulat = (AE.state.mamulat && typeof AE.state.mamulat === 'object' && !Array.isArray(AE.state.mamulat)) ? AE.state.mamulat : {};
    if (!m.todayDone || typeof m.todayDone !== 'object' || Array.isArray(m.todayDone)) {
      m.todayDone = { muraqaba: false, tasbiyat: false, tilawat: false, wuquf: false, rabt: false, report: false };
    }
    if (!m.history || typeof m.history !== 'object' || Array.isArray(m.history)) m.history = {};
    if (m.todayDate && m.todayDate !== today) {
      m.history[m.todayDate] = Object.assign({}, m.todayDone);
      m.todayDone = { muraqaba: false, tasbiyat: false, tilawat: false, wuquf: false, rabt: false, report: false };
      m.awradChecks = { istighfar: false, durood: false, kalima: false, ikhlas: false };
      m.awradCounts = {};
      m.tilawatSurahs = {};
    }
    m.todayDate = today;
    if (typeof m.restPause !== 'boolean') m.restPause = false;
    var parsedDefaultMin = Math.round(Number(m.muraqabaMin));
    if (!parsedDefaultMin || isNaN(parsedDefaultMin) || parsedDefaultMin < 1 || parsedDefaultMin > 240) {
      m.muraqabaMin = 15;
    } else {
      m.muraqabaMin = parsedDefaultMin;
    }
    if (!m.muraqabaLatifa || KNOWN_LATAIF_IDS.indexOf(m.muraqabaLatifa) === -1) {
      m.muraqabaLatifa = 'qalb';
    }
    if (!m.muraqabaSabaqMins || typeof m.muraqabaSabaqMins !== 'object') {
      m.muraqabaSabaqMins = {};
    }
    KNOWN_LATAIF_IDS.forEach(function (lid) {
      var sv = Math.round(Number(m.muraqabaSabaqMins[lid]));
      if (!sv || isNaN(sv) || sv < 1 || sv > 240) {
        m.muraqabaSabaqMins[lid] = m.muraqabaMin || 15;
      } else {
        m.muraqabaSabaqMins[lid] = sv;
      }
    });
    if (typeof m.muraqabaVoiceAlarm !== 'boolean') m.muraqabaVoiceAlarm = true;
    if (m.muraqabaStartMode !== 'guidance' && m.muraqabaStartMode !== 'short') m.muraqabaStartMode = 'guidance';
    if (typeof m.lastCustomSabaqNo !== 'string') m.lastCustomSabaqNo = '';
    m.muraqabaChime = false;
    if (!Array.isArray(m.muraqabaLog)) {
      m.muraqabaLog = [];
    } else {
      m.muraqabaLog = m.muraqabaLog.filter(function (rec) {
        return rec && typeof rec === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String(rec.date || ''));
      });
    }
    if (!Array.isArray(m.muraqabaPlan)) {
      m.muraqabaPlan = [m.muraqabaLatifa];
    } else {
      m.muraqabaPlan = m.muraqabaPlan.filter(function (id) { return KNOWN_LATAIF_IDS.indexOf(id) !== -1; });
    }
    if (typeof m.muraqabaSessions !== 'number' || isNaN(m.muraqabaSessions) || m.muraqabaSessions < 0) {
      m.muraqabaSessions = 0;
    }
    if (m.muraqabaSessions < m.muraqabaLog.length) {
      m.muraqabaSessions = m.muraqabaLog.length;
    }
    if (typeof m.wuqufIntervalMin !== 'number') m.wuqufIntervalMin = 60;
    if (typeof m.wuqufCheckins !== 'number') m.wuqufCheckins = 0;
    if (typeof m.wuqufNextDue !== 'number') {
      m.wuqufNextDue = m.wuqufIntervalMin > 0 ? (Date.now() + m.wuqufIntervalMin * 60000) : 0;
    }
    if (typeof m.privatePin !== 'string') m.privatePin = '';
    if (!m.awradChecks || typeof m.awradChecks !== 'object' || Array.isArray(m.awradChecks)) {
      m.awradChecks = { istighfar: false, durood: false, kalima: false, ikhlas: false };
    }
    if (!m.awradCounts || typeof m.awradCounts !== 'object' || Array.isArray(m.awradCounts)) m.awradCounts = {};
    if (!m.tilawatSurahs || typeof m.tilawatSurahs !== 'object' || Array.isArray(m.tilawatSurahs)) m.tilawatSurahs = {};
    if (typeof m.dailyJuz !== 'number' || m.dailyJuz < 1 || m.dailyJuz > 30) m.dailyJuz = 1;
    if (!m.khatmChecks || typeof m.khatmChecks !== 'object' || Array.isArray(m.khatmChecks)) m.khatmChecks = {};
    if (!m.khatmCounts || typeof m.khatmCounts !== 'object' || Array.isArray(m.khatmCounts)) m.khatmCounts = {};
    if (!Array.isArray(m.reflections)) {
      m.reflections = [];
    } else {
      m.reflections = m.reflections.filter(function (r) {
        return r && typeof r === 'object' && !Array.isArray(r) && typeof r.text === 'string' && r.text.trim();
      }).map(function (r, idx) {
        return {
          id: typeof r.id === 'string' && r.id ? r.id : ('ref_' + idx),
          date: typeof r.date === 'string' && r.date ? r.date : today,
          time: typeof r.time === 'string' ? r.time : '',
          mood: typeof r.mood === 'string' && r.mood ? r.mood : 'Peaceful',
          text: String(r.text)
        };
      }).slice(0, 500);
    }

    var z = AE.state.zikr = (AE.state.zikr && typeof AE.state.zikr === 'object' && !Array.isArray(AE.state.zikr)) ? AE.state.zikr : {};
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
    if (!z.azkarDone || typeof z.azkarDone !== 'object' || Array.isArray(z.azkarDone) || (z.azkarDate && z.azkarDate !== today)) {
      z.azkarDone = {};
      z.azkarDate = today;
      z.totalToday = 0;
    }
    if (!z.azkarDate) z.azkarDate = today;
    if (z.returnSync && (typeof z.returnSync !== 'object' || Array.isArray(z.returnSync))) z.returnSync = null;
    if (!z.asmaCounts || typeof z.asmaCounts !== 'object' || Array.isArray(z.asmaCounts)) z.asmaCounts = {};
    if (!Array.isArray(z.customWazifas)) {
      z.customWazifas = [];
    } else {
      z.customWazifas = z.customWazifas.filter(function (w) {
        return w && typeof w === 'object' && !Array.isArray(w) && typeof w.title === 'string' && w.title.trim();
      }).map(function (w, idx) {
        return {
          id: typeof w.id === 'string' && w.id ? w.id : ('cw_' + idx),
          title: String(w.title),
          arabic: typeof w.arabic === 'string' ? w.arabic : '',
          target: Math.max(1, parseInt(w.target, 10) || 100),
          count: Math.max(0, parseInt(w.count, 10) || 0),
          note: typeof w.note === 'string' ? w.note : ''
        };
      });
    }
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
      if (typeof document !== 'undefined' && document.hidden) return;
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
          isMuraqabaVoicePlaying() ||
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
      fid: 'latifa_qalb',
      num: 1, numUr: '۱', id: 'qalb', shortEn: 'Qalb', shortUr: 'قلب', stripUr: 'قلب',
      en: 'Latifa-e-Qalb', ur: 'لطیفۂ قلب', ar: 'قَلْب',
      x: 65.5, y: 74.5,
      color: '#FACC15', textColor: '#1A1405',
      glow: 'rgba(250,204,21,0.72)', ring: 'rgba(234,179,8,0.92)', ringActive: '#FACC15',
      locEn: 'Two fingers below the left breast (left chest)',
      locUr: 'بائیں پستان سے دو انگل نیچے (بائیں سینے میں)',
      spotEn: 'Two fingers below left breast',
      spotUr: 'بائیں پستان سے دو انگل نیچے',
      noorEn: 'Golden Yellow (Zard)',
      noorUr: 'زرد سنہری نور',
      dhikrAr: 'اَللّٰهُ',
      simpleEn: 'Close your eyes gently and let the heart softly repeat "Allah, Allah" with love.',
      simpleUr: 'آنکھیں نرمی سے بند کر کے دل میں محبت سے "اللّٰه، اللّٰه" کا خاموش دھیان رکھیں۔',
      hintEn: 'Rest silent awareness softly on the heart while intending Allah\'s mercy entering Qalb as it gently repeats "Allah, Allah".',
      hintUr: 'زبان کو تالو سے لگا کر خاموش دھیان بائیں سینے (لطیفۂ قلب) پر جمائیں اور نیت کریں کہ اللہ کی رحمت دل میں اتر رہی ہے اور دل "اللّٰه، اللّٰه" کہہ رہا ہے۔'
    },
    {
      fid: 'latifa_ruh',
      num: 2, numUr: '۲', id: 'ruh', shortEn: 'Rooh', shortUr: 'روح', stripUr: 'روح',
      en: 'Latifa-e-Rooh', ur: 'لطیفۂ روح', ar: 'رُوْح',
      x: 34.5, y: 74.5,
      color: '#EF4444', textColor: '#FFF5F5',
      glow: 'rgba(239,68,68,0.72)', ring: 'rgba(220,38,38,0.88)', ringActive: '#EF4444',
      locEn: 'Two fingers below the right breast (right chest)',
      locUr: 'دائیں پستان سے دو انگل نیچے (دائیں سینے میں)',
      spotEn: 'Two fingers below right breast',
      spotUr: 'دائیں پستان سے دو انگل نیچے',
      noorEn: 'Crimson Red (Surkh)',
      noorUr: 'سرخ نور',
      dhikrAr: 'اَللّٰهُ',
      simpleEn: 'Rest calm silent remembrance on the right chest, awakening love and longing for Allah.',
      simpleUr: 'دائیں سینے پر سکون سے دھیان جمائیں تاکہ دل میں اللہ کی محبت اور بیداری پیدا ہو۔',
      hintEn: 'Direct serene remembrance to Latifa-e-Rooh on the right chest, awakening spiritual vitality, love, and steadfast longing for Allah.',
      hintUr: 'دھیان دائیں سینے میں لطیفۂ روح کی طرف متوجہ کریں تاکہ روح میں اللہ کی محبت، بیداری اور روحانی تازگی پیدا ہو۔'
    },
    {
      fid: 'latifa_sirr',
      num: 3, numUr: '۳', id: 'sirr', shortEn: 'Sirr', shortUr: 'سرّ', stripUr: 'سر',
      en: 'Latifa-e-Sirr', ur: 'لطیفۂ سرّ', ar: 'سِرّ',
      x: 59.5, y: 68.5,
      color: '#F8FAFC', textColor: '#0F172A',
      glow: 'rgba(248,250,252,0.85)', ring: 'rgba(148,163,184,0.92)', ringActive: '#F8FAFC',
      locEn: 'Two fingers above the left breast (above Qalb)',
      locUr: 'بائیں پستان سے دو انگل اوپر (لطیفۂ قلب کے اوپر)',
      spotEn: 'Two fingers above left breast',
      spotUr: 'بائیں پستان سے دو انگل اوپر',
      noorEn: 'Pure White (Safaid)',
      noorUr: 'سفید نور',
      dhikrAr: 'اَللّٰهُ',
      simpleEn: 'Hold quiet, sincere remembrance just above the heart in deep inner stillness.',
      simpleUr: 'قلب سے ذرا اوپر خاموش اور مخلص دھیان رکھیں تاکہ باطن میں گہرا سکون اترے۔',
      hintEn: 'Hold tranquil silent dhikr in Latifa-e-Sirr above Qalb, cultivating pure sincerity (Ikhlas) and inner stillness.',
      hintUr: 'قلب کے اوپر لطیفۂ سرّ میں خاموش ذکرِ الٰہی جاری رکھیں تاکہ خلوصِ نیت اور باطنی سکون نصیب ہو۔'
    },
    {
      fid: 'latifa_khafi',
      num: 4, numUr: '۴', id: 'khafi', shortEn: 'Khafi', shortUr: 'خفی', stripUr: 'خفی',
      en: 'Latifa-e-Khafi', ur: 'لطیفۂ خفی', ar: 'خَفِيّ',
      x: 40.5, y: 68.5,
      color: '#111827', textColor: '#F8FAFC',
      glow: 'rgba(203,213,225,0.58)', ring: '#94A3B8', ringActive: '#CBD5E1',
      locEn: 'Two fingers above the right breast (above Rooh)',
      locUr: 'دائیں پستان سے دو انگل اوپر (لطیفۂ روح کے اوپر)',
      spotEn: 'Two fingers above right breast',
      spotUr: 'دائیں پستان سے دو انگل اوپر',
      noorEn: 'Deep Black (Siyah)',
      noorUr: 'سیاہ (نورِ خفی)',
      dhikrAr: 'اَللّٰهُ',
      simpleEn: 'Rest quietly above the right chest, letting go of worldly thoughts and distraction.',
      simpleUr: 'دائیں سینے کے اوپر خاموشی سے دھیان رکھیں اور دنیاوی خیالات کو چھوڑ دیں۔',
      hintEn: 'Rest in hidden, subtle remembrance at Latifa-e-Khafi above Rooh, letting go of ego and worldly distraction.',
      hintUr: 'روح کے اوپر لطیفۂ خفی پر نہایت لطیف اور پوشیدہ ذکرِ الٰہی پر دھیان جمائیں تاکہ غیر اللہ کا خیال مٹ جائے۔'
    },
    {
      fid: 'latifa_akhfa',
      num: 5, numUr: '۵', id: 'akhfa', shortEn: 'Akhfa', shortUr: 'اخفیٰ', stripUr: 'اخفیٰ',
      en: 'Latifa-e-Akhfa', ur: 'لطیفۂ اخفیٰ', ar: 'أَخْفٰى',
      x: 50.0, y: 65.5,
      color: '#22C55E', textColor: '#052E16',
      glow: 'rgba(34,197,94,0.72)', ring: 'rgba(22,163,74,0.9)', ringActive: '#22C55E',
      locEn: 'Exact center of the chest',
      locUr: 'سینے کے عین وسط میں',
      spotEn: 'Exact center of the chest',
      spotUr: 'سینے کے عین درمیان میں',
      noorEn: 'Emerald Green (Sabz)',
      noorUr: 'سبز نور',
      dhikrAr: 'اَللّٰهُ',
      simpleEn: 'Turn softly to the center of the chest in humble, quiet presence before Allah.',
      simpleUr: 'سینے کے عین وسط میں عاجزی اور کامل سکون کے ساتھ اللہ کی طرف متوجہ رہیں۔',
      hintEn: 'Turn gently to the exact center of the chest for the subtlest, deepest stillness and humble presence before Allah.',
      hintUr: 'سینے کے عین وسط میں لطیفۂ اخفیٰ پر دھیان جما کر کامل سکون اور عاجزی کے ساتھ اللہ کے حضور متوجہ رہیں۔'
    },
    {
      fid: 'latifa_nafs',
      num: 6, numUr: '۶', id: 'nafs', shortEn: 'Nafs', shortUr: 'نفس', stripUr: 'نفس',
      en: 'Latifa-e-Nafs', ur: 'لطیفۂ نفس', ar: 'نَفْس',
      x: 50.0, y: 35.5,
      color: '#A67C52', textColor: '#FFFBEB',
      glow: 'rgba(166,124,82,0.72)', ring: 'rgba(180,134,88,0.88)', ringActive: '#C99B6B',
      locEn: 'Center of the forehead (between the brows)',
      locUr: 'پیشانی کے عین درمیان (دونوں بھوؤں کے وسط میں)',
      spotEn: 'Center of the forehead',
      spotUr: 'پیشانی کے عین درمیان میں',
      noorEn: 'Earth / Dusty Amber (Khaki)',
      noorUr: 'خاکی نور',
      dhikrAr: 'اَللّٰهُ',
      simpleEn: 'Focus calmly between the brows to quiet restless desires and bring inner peace.',
      simpleUr: 'پیشانی کے درمیان سکون سے دھیان رکھیں تاکہ نفس مطمئن اور پرسکون ہو جائے۔',
      hintEn: 'Focus calmly on the center of the forehead to purify base desires and bring the nafs to peace and obedience (Nafs-e-Mutma\'innah).',
      hintUr: 'پیشانی کے وسط میں لطیفۂ نفس پر دھیان رکھیں تاکہ نفس کا تزکیہ ہو اور نفسِ مطمئنہ کی کیفیت پیدا ہو۔'
    },
    {
      fid: 'latifa_qalbia',
      num: 7, numUr: '۷', id: 'qalbia', shortEn: 'Qalbia', shortUr: 'قالبیہ', stripUr: 'قالبیہ',
      en: 'Latifa-e-Qalbia', ur: 'لطیفۂ قالبیہ', ar: 'قَالَبِيَّة',
      x: 50.0, y: 25.5,
      color: '#C69765', textColor: '#FFFBEB',
      glow: 'rgba(198,151,101,0.78)', ring: 'rgba(217,168,108,0.92)', ringActive: '#E5B863',
      locEn: 'Crown of the head (radiating through the whole body)',
      locUr: 'سر کے وسط (چوٹی) پر، پورے بدن میں پھیلتا ہوا',
      spotEn: 'Crown of the head (whole body)',
      spotUr: 'سر کی چوٹی اور پورا بدن',
      noorEn: 'All-Encompassing Golden Radiance',
      noorUr: 'ہمہ گیر نورانی کیفیت (ذکرِ سلطانی)',
      dhikrAr: 'اَللّٰهُ',
      simpleEn: 'Feel silent remembrance flowing calmly from the crown through the whole body.',
      simpleUr: 'تصور کریں کہ خاموش ذکرِ الٰہی سر سے پورے جسم کے ہر ذرے میں پھیل رہا ہے۔',
      hintEn: 'Perceive remembrance radiating from the crown of the head through every cell of the body in Sultan-ul-Azkar.',
      hintUr: 'سر کی چوٹی (لطیفۂ قالبیہ) سے پورے جسم کے ہر ذرے میں خاموش ذکرِ الٰہی (سلطان الاذکار) کے سرایت کرنے کا تصور کریں۔'
    }
  ];

  /* Authentic Naqshbandi Mujaddidi Ashghaal Visual Guide */
  var ASHGHAAL_GUIDE = [
    {
      fid: 'ashghaal_zikr_qalbi',
      id: 'zikr-qalbi',
      shortEn: 'Zikr-e-Qalbi', shortUr: 'ذکرِ قلبی',
      titleEn: 'Zikr-e-Qalbi (Ism-e-Zaat)', titleUr: 'ذکرِ قلبی (اسمِ ذات)',
      points: ['qalb'],
      color: '#FACC15',
      locEn: 'Latifah-e-Qalb (two fingers below left breast)',
      locUr: 'لطیفۂ قلب (بائیں پستان سے دو انگل نیچے)',
      spotEn: 'Two fingers below left breast',
      spotUr: 'بائیں پستان سے دو انگل نیچے',
      noorEn: 'Golden Yellow (Noor-e-Qalb)',
      noorUr: 'زرد سنہری نور',
      dhikrAr: 'اَللّٰهُ  •  اَللّٰهُ',
      simpleEn: 'Close your eyes, rest the tongue quietly, and feel the heart gently repeating "Allah, Allah" as His mercy enters.',
      simpleUr: 'آنکھیں بند اور زبان خاموش رکھ کر دل میں نرمی سے "اللّٰه، اللّٰه" کا دھیان رکھیں اور اللہ کی رحمت کا تصور کریں۔',
      methodEn: 'Close the eyes gently, keep the tongue resting silently against the palate, and turn heart-awareness softly to Latifah-e-Qalb. Perceive Allah\'s mercy entering the heart while the heart repeats "Allah, Allah" with love.',
      methodUr: 'آنکھیں نرمی سے بند اور زبان تالو سے لگا کر خاموش دھیان بائیں سینے میں لطیفۂ قلب پر جمائیں۔ تصور کریں کہ اللہ تعالیٰ کی رحمت دل میں آ رہی ہے اور دل محبت سے "اللّٰه، اللّٰه" کہہ رہا ہے۔'
    },
    {
      fid: 'ashghaal_pas_anfas',
      id: 'pas-e-anfas',
      shortEn: 'Pas-e-Anfas', shortUr: 'پاسِ انفاس',
      titleEn: 'Pas-e-Anfas (Guarding the Breath · Ashghaal)', titleUr: 'پاسِ انفاس (سانس کی حفاظت · شغل)',
      points: ['qalb'],
      color: '#34D399',
      locEn: 'Breath awareness entering Latifah-e-Qalb (Separate Naqshbandi Ashghaal practice, not a Muraqaba Sabaq)',
      locUr: 'سانس کی آمدورفت کے ساتھ لطیفۂ قلب پر دھیان (یہ نقشبندی شغل ہے، مراقبہ کے سات اسباق سے الگ)',
      spotEn: 'Guarding every breath with remembrance of Allah (Hosh dar Dam)',
      spotUr: 'ہر سانس کی حفاظت اللہ کی یاد کے ساتھ (ہوش در دم)',
      noorEn: 'Luminous Serenity (Noor-e-Huzoor)',
      noorUr: 'نورِ حضور و سکینت',
      dhikrAr: 'اَللّٰهُ  •  اَللّٰهُ',
      simpleEn: 'Pas-e-Anfas (Hosh dar Dam) is a Naqshbandi Ashghaal discipline of guarding each breath with remembrance of Allah so no breath passes in heedlessness. Practice according to your Shaykh\'s instruction.',
      simpleUr: 'پاسِ انفاس (ہوش در دم) سلسلہ نقشبندیہ کا ایک علیحدہ شغل ہے جس میں ہر سانس کے ساتھ اللہ کی یاد رکھی جاتی ہے تاکہ کوئی سانس غفلت میں نہ گزرے۔ اسے حضرت شیخ کی ہدایت کے مطابق ادا کریں۔',
      methodEn: 'Guard every breath from heedlessness (ghaflah). As you inhale calmly, feel the remembrance of "Allah" descending into Qalb; as you exhale gently, let the heart remain awake in serene awareness of Allah. Note: This is an Ashghaal practice kept strictly separate from the 7 Lataif Muraqaba Sabaqs.',
      methodUr: 'ہر سانس کو غفلت سے محفوظ رکھیں: سانس اندر لیتے وقت دھیان سے "اللّٰه" کا ذکر دل میں اتاریں اور سانس باہر نکالتے وقت بھی دل کو یادِ الٰہی میں بیدار رکھیں۔ نوٹ: یہ مراقبہ کے سات اسباق سے الگ نقشبندی شغل ہے۔'
    },
    {
      fid: 'ashghaal_nafi_isbat',
      id: 'nafi-isbat',
      shortEn: 'Nafi-o-Isbat', shortUr: 'نفی و اثبات',
      titleEn: 'Nafi-o-Isbat (La Ilaha Illallah)', titleUr: 'نفی و اثبات (لا الہ الا اللہ)',
      points: ['qalb', 'qalbia'],
      color: '#E5B863',
      locEn: 'Below Navel -> Crown -> Right Shoulder -> Strike on Latifah-e-Qalb',
      locUr: 'زیرِ ناف تا سر (دماغ) -> دایاں کندھا -> لطیفۂ قلب پر ضرب',
      spotEn: 'Navel -> Crown -> Right shoulder -> Heart',
      spotUr: 'زیرِ ناف ← سر ← دایاں کندھا ← دل',
      noorEn: 'Purifying Tawhid Radiance',
      noorUr: 'نورِ توحید و طہارت',
      dhikrAr: 'لَاۤ إِلٰهَ إِلَّا اللّٰهُ',
      simpleEn: 'Hold the breath gently: draw "La" up to the crown, move "Ilaha" to the right shoulder, and strike "Illallah" onto the heart.',
      simpleUr: 'سانس نرمی سے روک کر "لَاۤ" اوپر سر تک لائیں، "إِلٰهَ" دائیں کندھے کی طرف اور "إِلَّا اللّٰهُ" کی ضرب دل پر لگائیں۔',
      methodEn: 'Hold the breath gently below the navel: draw "La" upward to the crown/brain negating all besides Allah, move "Ilaha" across to the right shoulder, and strike "Illallah" with love firmly down onto Latifah-e-Qalb.',
      methodUr: 'زیرِ ناف سانس روک کر "لَاۤ" کو اوپر سر (دماغ) کی طرف کھینچتے ہوئے غیر اللہ کی نفی کریں، پھر "إِلٰهَ" کو دائیں کندھے کی جانب لائیں اور "إِلَّا اللّٰهُ" کی محبت بھری ضرب بائیں سینے میں لطیفۂ قلب پر لگائیں۔'
    },
    {
      fid: 'ashghaal_wuquf_sultan',
      id: 'wuquf-sultan',
      shortEn: 'Sultan-ul-Azkar', shortUr: 'سلطان الاذکار',
      titleEn: 'Wuquf-e-Qalbi & Sultan-ul-Azkar', titleUr: 'وقوفِ قلبی و سلطان الاذکار',
      points: ['qalb', 'ruh', 'sirr', 'khafi', 'akhfa', 'nafs', 'qalbia'],
      color: '#F59E0B',
      locEn: 'Latifah-e-Qalbia & All 7 Lataif Illuminated Together',
      locUr: 'لطیفۂ قالبیہ اور ساتوں لطائف مع کل بدن',
      spotEn: 'All 7 points and entire body',
      spotUr: 'ساتوں مقامات اور پورا بدن',
      noorEn: 'All-Encompassing Light (Noor-e-Kul)',
      noorUr: 'ہمہ گیر نورانی تجلی',
      dhikrAr: 'اَللّٰهُ  •  اَللّٰهُ',
      simpleEn: 'Feel all seven centers and every atom of your body quietly illuminated together in remembrance of Allah.',
      simpleUr: 'تصور کریں کہ ساتوں لطائف اور پورے جسم کا ہر ذرہ ایک ساتھ خاموش ذکرِ الٰہی میں منور ہے۔',
      methodEn: 'Maintain constant Wuquf-e-Qalbi (keeping the heart turned toward Allah in every state). In Sultan-ul-Azkar, perceive all seven Lataif and every atom of the body illuminated together in silent remembrance of Allah.',
      methodUr: 'ہر وقت وقوفِ قلبی (دل کا اللہ کی طرف متوجہ رہنا) قائم رکھیں۔ سلطان الاذکار میں تصور کریں کہ لطیفۂ قالبیہ اور ساتوں لطائف سمیت پورے بدن کا ہر ذرہ ایک ساتھ خاموش ذکرِ الٰہی میں منور ہے۔'
    },
    {
      fid: 'ashghaal_muraqabah',
      id: 'muraqabah-posture',
      shortEn: 'Muraqabah', shortUr: 'مراقبہ',
      titleEn: 'Muraqabah (Ahadiyyat / Ma\'iyyat / Aqrabiyyat)', titleUr: 'مراقبہ (احدیت / معیت / اقربیت)',
      points: ['qalb', 'akhfa'],
      color: '#38BDF8',
      locEn: 'Silent Seated Posture · Heart Turned Exclusively to Allah',
      locUr: 'باادب نشست · دل خالصتاً ذاتِ باری تعالیٰ کی طرف متوجہ',
      spotEn: 'Quiet sitting facing Qiblah',
      spotUr: 'قبلہ رخ پُرسکون نشست',
      noorEn: 'Deep Tranquil Presence (Sakinah)',
      noorUr: 'نورِ سکینت و حضوری',
      dhikrAr: 'وَهُوَ مَعَكُمْ أَيْنَ مَا كُنْتُمْ',
      simpleEn: 'Sit calmly facing Qiblah with eyes closed, quiet your thoughts, and turn your heart solely toward Allah.',
      simpleUr: 'قبلہ رخ سکون سے بیٹھ کر آنکھیں بند کریں، دنیاوی خیالات چھوڑ کر دل کو خالصتاً اللہ کی طرف متوجہ رکھیں۔',
      methodEn: 'Sit calmly facing the Qiblah with eyes gently closed and head slightly lowered. Quiet worldly thoughts and wait attentively with the heart turned exclusively to Allah\'s Oneness (Ahadiyyat), Companionship (Ma\'iyyat), and Nearness (Aqrabiyyat).',
      methodUr: 'قبلہ رخ ادب سے بیٹھیں، آنکھیں نرمی سے بند اور سر ہلکا جھکا لیں۔ دنیاوی خیالات چھوڑ کر دل کو خالصتاً اللہ کی احدیت، معیت اور اقربیت کی طرف متوجہ کر کے فیضِ الٰہی کے منتظر رہیں۔'
    }
  ];

  function getAshghaalById(id) {
    for (var i = 0; i < ASHGHAAL_GUIDE.length; i++) {
      if (ASHGHAAL_GUIDE[i].id === id) return ASHGHAAL_GUIDE[i];
    }
    return ASHGHAAL_GUIDE[0];
  }

  /* ------------------------------------------------------------------------
     Muraqaba Per-Sabaq Time, Session Logging & Analytics Engine
     ------------------------------------------------------------------------ */
  function getLatifaById(id) {
    for (var i = 0; i < LATAIF.length; i++) {
      if (LATAIF[i].id === id) return LATAIF[i];
    }
    return LATAIF[0];
  }

  function getSabaqMin(m, latId) {
    var id = latId || (m && m.muraqabaLatifa) || 'qalb';
    var raw = m && m.muraqabaSabaqMins ? Number(m.muraqabaSabaqMins[id]) : NaN;
    if (!isNaN(raw) && raw >= 1 && raw <= 240) return Math.round(raw);
    var fallback = Number(m && m.muraqabaMin);
    if (!isNaN(fallback) && fallback >= 1 && fallback <= 240) return Math.round(fallback);
    return 15;
  }

  function setSabaqMin(m, latId, mins) {
    var clean = Math.max(1, Math.min(240, Math.round(Number(mins) || 15)));
    if (!m.muraqabaSabaqMins || typeof m.muraqabaSabaqMins !== 'object') {
      m.muraqabaSabaqMins = {};
    }
    var id = latId || m.muraqabaLatifa || 'qalb';
    m.muraqabaSabaqMins[id] = clean;
    m.muraqabaMin = clean;
    return clean;
  }

  function formatMinPill(mins) {
    var n = Math.max(1, Math.round(Number(mins) || 15));
    if (isUr()) {
      if (n >= 60 && n % 60 === 0) {
        var hU = n / 60;
        return hU + (hU === 1 ? ' گھنٹہ' : ' گھنٹے');
      }
      if (n > 60) {
        return Math.floor(n / 60) + ' گھنٹہ ' + (n % 60) + ' منٹ';
      }
      return n + ' منٹ';
    }
    if (n >= 60 && n % 60 === 0) return (n / 60) + 'h';
    if (n > 60) return Math.floor(n / 60) + 'h ' + (n % 60) + 'm';
    return n + 'm';
  }

  function formatTotalDuration(totalSec) {
    var s = Math.max(0, Math.round(Number(totalSec) || 0));
    if (s === 0) return L('0m', '0 منٹ');
    if (s < 60) return isUr() ? (s + ' سیکنڈ') : (s + 's');
    var mins = Math.floor(s / 60);
    var remSec = s % 60;
    var hrs = Math.floor(mins / 60);
    var remMin = mins % 60;
    if (isUr()) {
      if (hrs > 0) return remMin > 0 ? (hrs + ' گھنٹہ ' + remMin + ' منٹ') : (hrs + (hrs === 1 ? ' گھنٹہ' : ' گھنٹے'));
      return remSec >= 30 && mins < 10 ? (mins + ' منٹ ' + remSec + ' سیکنڈ') : (mins + ' منٹ');
    }
    if (hrs > 0) return remMin > 0 ? (hrs + 'h ' + remMin + 'm') : (hrs + 'h');
    if (mins < 5 && remSec > 0) return mins + 'm ' + remSec + 's';
    return mins + 'm';
  }

  function formatSessionDuration(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    if (s < 60) return isUr() ? (s + ' سیکنڈ') : (s + 's');
    var hrs = Math.floor(s / 3600);
    var mins = Math.floor((s % 3600) / 60);
    var rem = s % 60;
    if (isUr()) {
      if (hrs > 0) return hrs + ' گھنٹہ ' + mins + ' منٹ';
      return rem > 0 ? (mins + ' منٹ ' + rem + ' سیکنڈ') : (mins + ' منٹ');
    }
    if (hrs > 0) return rem > 0 ? (hrs + 'h ' + mins + 'm ' + rem + 's') : (hrs + 'h ' + mins + 'm');
    return rem > 0 ? (mins + 'm ' + rem + 's') : (mins + 'm');
  }

  function formatClockLabel(ts) {
    var d = ts ? new Date(ts) : new Date();
    var h = d.getHours();
    var mm = d.getMinutes();
    var mStr = mm < 10 ? ('0' + mm) : String(mm);
    var use24 = AE && AE.state && AE.state.timeFormat === '24h';
    if (use24) {
      return (h < 10 ? '0' + h : String(h)) + ':' + mStr;
    }
    var ampm = h >= 12 ? 'PM' : 'AM';
    var h12 = h % 12;
    if (h12 === 0) h12 = 12;
    return h12 + ':' + mStr + ' ' + ampm;
  }

  function formatShortDateLabel(isoDate) {
    if (!isoDate) return '';
    if (isoDate === todayKey()) return L('Today', 'آج');
    if (isoDate === dateKeyOffset(1)) return L('Yesterday', 'کل');
    var parts = String(isoDate).split('-');
    if (parts.length !== 3) return isoDate;
    var monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var mNum = parseInt(parts[1], 10);
    var dayNum = parseInt(parts[2], 10);
    if (isNaN(mNum) || isNaN(dayNum) || mNum < 1 || mNum > 12) return isoDate;
    return monthsEn[mNum - 1] + ' ' + dayNum;
  }

  function formatDurShort(totalSec) {
    var s = Math.max(0, Math.round(Number(totalSec) || 0));
    if (s === 0) return L('0m', '0 منٹ');
    return formatSessionDuration(s);
  }

  function formatSessionStatusLabel(status) {
    if (status === 'quit-saved') return L('Saved Early', 'قبل از وقت محفوظ');
    if (status === 'manual') return L('Manual', 'دستی درج');
    return L('Completed', 'مکمل');
  }

  function recordMuraqabaSession(entry) {
    var m = ensureState().mamulat;
    var now = Date.now();
    var today = todayKey();
    var lat = getLatifaById(entry.sabaqId || m.muraqabaLatifa);
    var plannedSec = Math.max(60, Math.round(Number(entry.plannedSec) || (getSabaqMin(m, lat.id) * 60)));
    var actualSec = Math.max(1, Math.round(Number(entry.actualSec) || plannedSec));
    var recDate = (entry.date && /^\d{4}-\d{2}-\d{2}$/.test(entry.date) && entry.date <= today) ? entry.date : today;
    var isBackdated = recDate < today;
    var endedAt = entry.endedAt || (isBackdated ? Date.parse(recDate + 'T12:00:00') : now);
    var startedAt = entry.startedAt || Math.max(0, endedAt - actualSec * 1000);
    var rawSabaqNo = (entry.customSabaqNo != null) ? entry.customSabaqNo : (m.lastCustomSabaqNo || '');
    var customSabaqNo = cleanText(rawSabaqNo).trim().slice(0, 60);
    var stCode = entry.status === 'manual' ? 'manual' : (entry.status === 'quit-saved' ? 'quit-saved' : 'completed');
    var rec = {
      id: 'mq_' + now + '_' + Math.floor(Math.random() * 10000),
      date: recDate,
      startedAt: startedAt,
      endedAt: endedAt,
      startTime: (isBackdated && !entry.startedAt) ? '' : formatClockLabel(startedAt),
      endTime: (isBackdated && !entry.endedAt) ? '' : formatClockLabel(endedAt),
      sabaqId: lat.id,
      sabaqNum: lat.num,
      customSabaqNo: customSabaqNo,
      plannedSec: plannedSec,
      actualSec: actualSec,
      status: stCode,
      note: cleanText(entry.note || '').trim().slice(0, 240)
    };
    m.muraqabaLog.unshift(rec);
    m.muraqabaLog.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (Number(b.endedAt) || 0) - (Number(a.endedAt) || 0);
    });
    if (m.muraqabaLog.length > 1500) m.muraqabaLog.length = 1500;
    m.muraqabaSessions = Math.max((Number(m.muraqabaSessions) || 0) + 1, m.muraqabaLog.length);
    if (recDate === today) {
      m.todayDone.muraqaba = true;
      syncTodayHistory();
    } else {
      saveState();
    }
    return rec;
  }

  function deleteMuraqabaSession(id) {
    var m = ensureState().mamulat;
    var before = m.muraqabaLog.length;
    m.muraqabaLog = m.muraqabaLog.filter(function (x) { return x && x.id !== id; });
    if (m.muraqabaLog.length < before) {
      m.muraqabaSessions = Math.max(m.muraqabaLog.length, (Number(m.muraqabaSessions) || 1) - 1);
      saveState();
      return true;
    }
    return false;
  }

  function computeMuraqabaStats(m, rangeKey) {
    var rk = rangeKey || '30d';
    var log = Array.isArray(m && m.muraqabaLog) ? m.muraqabaLog : [];
    var today = todayKey();
    var cutoff = '';
    if (rk === 'today') cutoff = today;
    else if (rk === '7d') cutoff = dateKeyOffset(6);
    else if (rk === '30d') cutoff = dateKeyOffset(29);

    var filtered = log.filter(function (s) {
      if (!s || !s.date || s.date > today) return false;
      if (rk === 'today') return s.date === today;
      if (cutoff) return s.date >= cutoff;
      return true;
    });

    var totalSec = 0;
    var longestSec = 0;
    var todaySessions = 0;
    var todaySec = 0;
    var allTotalSec = 0;
    var dayTotals = {};
    var dayCounts = {};
    var sabaqMap = {};
    LATAIF.forEach(function (lf) {
      sabaqMap[lf.id] = { lat: lf, count: 0, totalSec: 0, longestSec: 0 };
    });

    log.forEach(function (s) {
      if (!s) return;
      var sec = Math.max(0, Number(s.actualSec) || Number(s.plannedSec) || 0);
      allTotalSec += sec;
      if (s.date === today) {
        todaySessions += 1;
        todaySec += sec;
      }
      if (s.date) {
        dayTotals[s.date] = (dayTotals[s.date] || 0) + sec;
        dayCounts[s.date] = (dayCounts[s.date] || 0) + 1;
      }
    });

    filtered.forEach(function (s) {
      var sec = Math.max(0, Number(s.actualSec) || Number(s.plannedSec) || 0);
      totalSec += sec;
      if (sec > longestSec) longestSec = sec;
      var sid = s.sabaqId && sabaqMap[s.sabaqId] ? s.sabaqId : 'qalb';
      sabaqMap[sid].count += 1;
      sabaqMap[sid].totalSec += sec;
      if (sec > sabaqMap[sid].longestSec) sabaqMap[sid].longestSec = sec;
    });

    var bySabaq = LATAIF.map(function (lf) {
      var bucket = sabaqMap[lf.id];
      return {
        lat: lf,
        count: bucket.count,
        totalSec: bucket.totalSec,
        avgSec: bucket.count > 0 ? Math.round(bucket.totalSec / bucket.count) : 0,
        longestSec: bucket.longestSec,
        pct: totalSec > 0 ? Math.round((bucket.totalSec / totalSec) * 100) : 0
      };
    });

    var dayLabelsEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var dayLabelsUrShort = ['ات', 'پی', 'من', 'بد', 'جم', 'جع', 'ہف'];
    var dayLabelsUr = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];
    var daily14 = [];
    for (var i = 13; i >= 0; i--) {
      var dt = new Date();
      dt.setDate(dt.getDate() - i);
      var dk = dateKeyOffset(i);
      var dSec = dayTotals[dk] || 0;
      daily14.push({
        key: dk,
        dayNum: dt.getDate(),
        shortDay: isUr() ? dayLabelsUrShort[dt.getDay()] : dayLabelsEn[dt.getDay()].slice(0, 2),
        fullDay: isUr() ? dayLabelsUr[dt.getDay()] : dayLabelsEn[dt.getDay()],
        totalSec: dSec,
        mins: Math.round(dSec / 60),
        sessions: dayCounts[dk] || 0,
        isToday: i === 0
      });
    }

    var daily30 = [];
    var activeDays30 = 0;
    for (var j = 29; j >= 0; j--) {
      var dt3 = new Date();
      dt3.setDate(dt3.getDate() - j);
      var dk3 = dateKeyOffset(j);
      var dSec3 = dayTotals[dk3] || 0;
      var dCnt3 = dayCounts[dk3] || 0;
      if (dCnt3 > 0) activeDays30++;
      daily30.push({
        key: dk3,
        dayNum: dt3.getDate(),
        totalSec: dSec3,
        mins: Math.round(dSec3 / 60),
        sessions: dCnt3,
        isToday: j === 0
      });
    }

    /* Gentle consecutive active-day count (starts today or yesterday) */
    var gentleStreak = 0;
    var startOffset = (dayCounts[today] || 0) > 0 ? 0 : 1;
    for (var k = startOffset; k < 365; k++) {
      if ((dayCounts[dateKeyOffset(k)] || 0) > 0) gentleStreak++;
      else break;
    }

    var lifetimeSessions = Math.max(Number(m && m.muraqabaSessions) || 0, log.length);
    var legacySessions = Math.max(0, lifetimeSessions - log.length);

    return {
      rangeKey: rk,
      filtered: filtered,
      sessionCount: rk === 'all' ? lifetimeSessions : filtered.length,
      loggedCount: filtered.length,
      lifetimeSessions: lifetimeSessions,
      legacySessions: legacySessions,
      totalSec: totalSec,
      allTotalSec: allTotalSec,
      avgSec: filtered.length > 0 ? Math.round(totalSec / filtered.length) : 0,
      longestSec: longestSec,
      todaySessions: todaySessions,
      todaySec: todaySec,
      activeDays30: activeDays30,
      gentleStreak: gentleStreak,
      bySabaq: bySabaq,
      daily14: daily14,
      daily30: daily30
    };
  }

  function buildMuraqabaDailyBarsSVG(daily14, selectedKey) {
    var maxMins = 15;
    var sumMins = 0;
    var activeCnt = 0;
    for (var i = 0; i < daily14.length; i++) {
      if (daily14[i].mins > maxMins) maxMins = daily14[i].mins;
      if (daily14[i].mins > 0) {
        sumMins += daily14[i].mins;
        activeCnt++;
      }
    }
    var ceilMax = Math.ceil(maxMins / 15) * 15;
    var avgMins = activeCnt > 0 ? Math.round(sumMins / activeCnt) : 0;
    var W = 560;
    var H = 178;
    var padL = 12;
    var padR = 12;
    var padT = 24;
    var padB = 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var colW = plotW / daily14.length;
    var barW = Math.min(22, colW * 0.56);

    var avgY = avgMins > 0 ? (padT + plotH - (avgMins / ceilMax) * plotH) : -1;

    var bars = daily14.map(function (d, idx) {
      var cx = padL + colW * idx + colW / 2;
      var x = cx - barW / 2;
      var h = d.mins > 0 ? Math.max(6, (d.mins / ceilMax) * plotH) : 4;
      var y = padT + plotH - h;
      var isSel = selectedKey === d.key;
      var fill = d.mins > 0 ? (isSel || d.isToday ? 'url(#mqBarGold)' : 'url(#mqBarEm)') : 'rgba(130,130,120,0.22)';
      return '<g class="ae-mz-bar-col" data-mq-day="' + esc(d.key) + '" style="cursor:pointer;" role="button" tabindex="0" aria-label="' + esc(d.key + ': ' + d.mins + 'm, ' + d.sessions + ' sessions') + '">' +
        '<rect x="' + (padL + colW * idx).toFixed(1) + '" y="' + padT + '" width="' + colW.toFixed(1) + '" height="' + (plotH + padB) + '" fill="transparent"/>' +
        (isSel ? '<rect x="' + (x - 3).toFixed(1) + '" y="' + (y - 3).toFixed(1) + '" width="' + (barW + 6).toFixed(1) + '" height="' + (h + 6).toFixed(1) + '" rx="8" fill="none" stroke="#E5B863" stroke-width="1.5" opacity="0.85"/>' : '') +
        '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="6" fill="' + fill + '"/>' +
        (d.mins > 0 ? '<text x="' + cx.toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--mz-text)">' + d.mins + '</text>' : '') +
        '<text x="' + cx.toFixed(1) + '" y="' + (H - 16) + '" text-anchor="middle" font-size="9.5" font-weight="' + (d.isToday ? '800' : '600') + '" fill="' + (d.isToday ? 'var(--mz-gold)' : 'var(--mz-muted)') + '">' + d.dayNum + '</text>' +
        '<text x="' + cx.toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="8.5" fill="var(--mz-muted)">' + esc(d.shortDay) + '</text>' +
      '</g>';
    }).join('');

    return '<svg class="ae-mz-chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(L('14-day Muraqaba minutes bar chart', '14 دن کے مراقبہ منٹس کا گراف')) + '">' +
      '<defs>' +
        '<linearGradient id="mqBarEm" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#1E8A67"/>' +
          '<stop offset="100%" stop-color="#0C4A38"/>' +
        '</linearGradient>' +
        '<linearGradient id="mqBarGold" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#FCE3A0"/>' +
          '<stop offset="100%" stop-color="#C89328"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="var(--mz-border)" stroke-width="1"/>' +
      (avgY > 0
        ? '<line x1="' + padL + '" y1="' + avgY.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + avgY.toFixed(1) + '" stroke="#E5B863" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.72"/>'
        : '') +
      bars +
    '</svg>';
  }

  function buildMuraqabaDonutSVG(bySabaq, totalSec) {
    var r = 64;
    var cx = 84;
    var cy = 84;
    var circ = 2 * Math.PI * r;
    var offset = 0;
    var segs = '';
    if (totalSec > 0) {
      bySabaq.forEach(function (row) {
        if (row.totalSec <= 0) return;
        var frac = row.totalSec / totalSec;
        var segLen = Math.max(3, frac * circ);
        var strokeCol = row.lat.id === 'khafi' ? '#475569' : (row.lat.id === 'sirr' ? '#CBD5E1' : row.lat.color);
        segs += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + strokeCol + '" stroke-width="15" stroke-dasharray="' + segLen.toFixed(2) + ' ' + (circ - segLen).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '"/>';
        offset += segLen;
      });
    }
    return '<div class="ae-mz-donut-box">' +
      '<svg width="168" height="168" viewBox="0 0 168 168" style="transform:rotate(-90deg)">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--mz-card-2)" stroke-width="15"/>' +
        segs +
      '</svg>' +
      '<div class="ae-mz-donut-center">' +
        '<div class="ae-mz-donut-val">' + esc(formatTotalDuration(totalSec)) + '</div>' +
        '<div class="ae-mz-donut-lbl' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Total Time', 'کل وقت')) + '</div>' +
      '</div>' +
    '</div>';
  }

  function buildMuraqabaExportText(m, rangeKey) {
    var st = computeMuraqabaStats(m, rangeKey || 'all');
    var rangeNames = {
      today: L('Today', 'آج'),
      '7d': L('Last 7 Days', 'گزشتہ 7 دن'),
      '30d': L('Last 30 Days', 'گزشتہ 30 دن'),
      all: L('All Time', 'مکمل ریکارڈ')
    };
    var lines = [
      L('AL-EHSAN - MURAQABA PRACTICE REPORT', 'الاحسان - مراقبہ رپورٹ'),
      L('Date: ', 'تاریخ: ') + todayKey() + ' (' + (rangeNames[st.rangeKey] || st.rangeKey) + ')',
      L('Sessions: ', 'کل نشستیں: ') + st.sessionCount,
      L('Total Time Spent: ', 'کل صرف کردہ وقت: ') + formatTotalDuration(st.totalSec),
      L('Average Session: ', 'اوسط نشست: ') + formatSessionDuration(st.avgSec),
      L('Longest Session: ', 'طویل ترین نشست: ') + formatSessionDuration(st.longestSec),
      '',
      L('Breakdown by Sabaq:', 'سبق کے لحاظ سے تفصیل:')
    ];
    st.bySabaq.forEach(function (row) {
      if (row.count > 0) {
        lines.push('  ' + row.lat.num + '. ' + L(row.lat.en, row.lat.ur) + ': ' + row.count + ' ' + L('sessions', 'نشستیں') + ' · ' + formatTotalDuration(row.totalSec) + ' (' + row.pct + '%)');
      }
    });
    if (st.filtered.length) {
      lines.push('', L('Session Log (Each Session Time):', 'ہر نشست کا وقت اور تفصیل:'));
      st.filtered.slice(0, 40).forEach(function (s) {
        var lf = getLatifaById(s.sabaqId);
        var sabaqTag = s.customSabaqNo ? (' [' + cleanText(s.customSabaqNo) + ']') : '';
        lines.push('  [' + s.date + ' ' + (s.startTime || '') + (s.endTime ? ' - ' + s.endTime : '') + '] ' + lf.num + '. ' + L(lf.en, lf.ur) + sabaqTag + ' · ' + formatSessionDuration(s.actualSec) + ' (' + formatSessionStatusLabel(s.status) + ')' + (s.note ? ' - ' + cleanText(s.note) : ''));
      });
    }
    return lines.join('\n');
  }

  function buildMuraqabaCsv(sessions) {
    function csvEsc(v) {
      var s = String(v == null ? '' : v).replace(/"/g, '""');
      return '"' + s + '"';
    }
    var rows = [['Date', 'Start Time', 'End Time', 'Sabaq #', 'Sabaq', 'Custom Sabaq #', 'Planned (min)', 'Actual (min)', 'Actual (sec)', 'Status', 'Note'].map(csvEsc).join(',')];
    (sessions || []).forEach(function (s) {
      var lf = getLatifaById(s.sabaqId);
      rows.push([
        s.date || '',
        s.startTime || '',
        s.endTime || '',
        lf.num,
        lf.en,
        cleanText(s.customSabaqNo || ''),
        ((Number(s.plannedSec) || 0) / 60).toFixed(1),
        ((Number(s.actualSec) || 0) / 60).toFixed(1),
        Number(s.actualSec) || 0,
        s.status || 'completed',
        cleanText(s.note || '')
      ].map(csvEsc).join(','));
    });
    return rows.join('\n');
  }

  function buildMuraqabaReportPdfHtml(m, rangeKey) {
    var st = computeMuraqabaStats(m, rangeKey || 'all');
    var rtl = isUr();
    var baseHref = '';
    try { baseHref = new URL('./', global.location.href).href; } catch (_) {}
    var arFontUrl = baseHref + 'fonts/AlQuranNeo5x3.woff2';
    var urFontUrl = baseHref + 'fonts/JameelNooriNastaleeq.woff2';

    var sabaqRows = st.bySabaq.map(function (r) {
      return '<tr>' +
        '<td><strong>' + r.lat.num + '. ' + esc(rtl ? r.lat.ur : r.lat.en) + '</strong></td>' +
        '<td class="num-ltr">' + r.count + '</td>' +
        '<td class="num-ltr">' + esc(formatTotalDuration(r.totalSec)) + '</td>' +
        '<td class="num-ltr">' + esc(r.count ? formatSessionDuration(r.avgSec) : '-') + '</td>' +
        '<td class="num-ltr">' + r.pct + '%</td>' +
      '</tr>';
    }).join('');

    var logRows = st.filtered.slice(0, 60).map(function (s) {
      var lf = getLatifaById(s.sabaqId);
      var sabaqExtra = s.customSabaqNo ? (' (' + escClean(s.customSabaqNo) + ')') : '';
      var detailTxt = s.note ? (escClean(s.note) + ' · ' + esc(formatSessionStatusLabel(s.status))) : esc(formatSessionStatusLabel(s.status));
      return '<tr>' +
        '<td class="num-ltr">' + esc(s.date) + '</td>' +
        '<td class="num-ltr">' + esc((s.startTime || '') + (s.endTime ? ' - ' + s.endTime : '')) + '</td>' +
        '<td>' + lf.num + '. ' + esc(rtl ? lf.ur : lf.en) + sabaqExtra + '</td>' +
        '<td class="num-ltr"><strong>' + esc(formatSessionDuration(s.actualSec)) + '</strong></td>' +
        '<td>' + detailTxt + '</td>' +
      '</tr>';
    }).join('');

    return '<!DOCTYPE html><html lang="' + (rtl ? 'ur' : 'en') + '" dir="' + (rtl ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8">' +
      '<title>' + esc(L('Muraqaba Report', 'مراقبہ رپورٹ')) + ' - ' + esc(todayKey()) + '</title>' +
      '<style>' +
        '@font-face{font-family:"AlQuran Neo v5x1";src:url("' + arFontUrl + '") format("woff2");font-weight:400;}' +
        '@font-face{font-family:"Jameel Noori Nastaleeq";src:url("' + urFontUrl + '") format("woff2");font-weight:400;}' +
        '@page{size:A4 portrait;margin:13mm 14mm;}' +
        '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
        '.num-ltr{direction:ltr;unicode-bidi:isolate;font-family:system-ui,-apple-system,sans-serif;}' +
        'body{margin:0;background:#fff;color:#17221e;font-family:' + (rtl ? '"Jameel Noori Nastaleeq",serif' : 'system-ui,-apple-system,sans-serif') + ';font-size:' + (rtl ? '13.5px' : '11.5px') + ';line-height:' + (rtl ? '1.95' : '1.5') + ';}' +
        '.head{border:1.5px solid #0c4a38;border-radius:12px;padding:14px 18px;background:linear-gradient(180deg,#fbf8f0 0%,#fff 100%);text-align:center;margin-bottom:14px;}' +
        '.bism{font-family:"AlQuran Neo v5x1",serif;font-size:19px;color:#0c4a38;direction:rtl;}' +
        'h1{margin:2px 0;font-size:19px;font-weight:' + (rtl ? '400' : '800') + ';color:#0b3b2d;}' +
        '.sub{color:#6b5730;font-size:11px;}' +
        '.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;}' +
        '.kpi{border:1px solid rgba(154,110,31,0.34);border-radius:10px;background:#fcfaf4;padding:10px 8px;text-align:center;}' +
        '.kv{font-family:system-ui,sans-serif;font-size:16px;font-weight:800;color:#0c4a38;}' +
        '.kl{font-size:10px;color:#4d5c56;margin-top:2px;}' +
        'h2{font-size:13px;font-weight:' + (rtl ? '400' : '800') + ';color:#0c4a38;border-bottom:1.25px solid #d9cfb8;padding-bottom:3px;margin:14px 0 8px;}' +
        'table{width:100%;border-collapse:collapse;font-size:10.5px;}' +
        'th,td{border:1px solid #e4dccb;padding:6px 8px;text-align:start;}' +
        'th{background:#f3faf7;color:#0c4a38;font-weight:' + (rtl ? '400' : '700') + ';}' +
        (rtl ? 'strong{font-weight:400;}' : '') +
        'tr:nth-child(even) td{background:#fcfbf7;}' +
        '.foot{margin-top:14px;text-align:center;font-size:9.5px;color:#6a6254;border-top:1px solid rgba(154,110,31,0.3);padding-top:6px;}' +
      '</style></head><body>' +
      '<div class="head">' +
        '<div class="bism">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ</div>' +
        '<h1>' + esc(L('Al-Ehsan · Muraqaba Session Report', 'الاحسان · مراقبہ تفصیلی رپورٹ')) + '</h1>' +
        '<div class="sub">' + esc(todayKey()) + '</div>' +
      '</div>' +
      '<div class="kpis">' +
        '<div class="kpi"><div class="kv num-ltr">' + st.sessionCount + '</div><div class="kl">' + esc(L('Total Sessions', 'کل نشستیں')) + '</div></div>' +
        '<div class="kpi"><div class="kv num-ltr">' + esc(formatTotalDuration(st.totalSec)) + '</div><div class="kl">' + esc(L('Total Time Spent', 'کل وقت')) + '</div></div>' +
        '<div class="kpi"><div class="kv num-ltr">' + esc(formatSessionDuration(st.avgSec)) + '</div><div class="kl">' + esc(L('Average Session', 'اوسط نشست')) + '</div></div>' +
        '<div class="kpi"><div class="kv num-ltr">' + esc(formatSessionDuration(st.longestSec)) + '</div><div class="kl">' + esc(L('Longest Session', 'طویل ترین نشست')) + '</div></div>' +
      '</div>' +
      '<h2>' + esc(L('Time & Sessions by Sabaq', 'ہر سبق کا وقت اور نشستیں')) + '</h2>' +
      '<table><thead><tr><th>' + esc(L('Sabaq', 'سبق')) + '</th><th>' + esc(L('Sessions', 'نشستیں')) + '</th><th>' + esc(L('Total Time', 'کل وقت')) + '</th><th>' + esc(L('Average', 'اوسط')) + '</th><th>' + esc(L('Share', 'تناسب')) + '</th></tr></thead><tbody>' + sabaqRows + '</tbody></table>' +
      '<h2>' + esc(L('Session History', 'نشستوں کا ریکارڈ')) + '</h2>' +
      (logRows
        ? '<table><thead><tr><th>' + esc(L('Date', 'تاریخ')) + '</th><th>' + esc(L('Time', 'وقت')) + '</th><th>' + esc(L('Sabaq', 'سبق')) + '</th><th>' + esc(L('Duration', 'دورانیہ')) + '</th><th>' + esc(L('Details', 'تفصیل')) + '</th></tr></thead><tbody>' + logRows + '</tbody></table>'
        : '<p>' + esc(L('No sessions logged in this period yet.', 'اس مدت میں کوئی نشست درج نہیں ہوئی۔')) + '</p>') +
      '<div class="foot">' + esc(L('Al-Ehsan · Muraqaba Report', 'الاحسان · مراقبہ رپورٹ')) + '</div>' +
      '</body></html>';
  }

  function printOrShareHtmlPdf(htmlDoc, fname) {
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.shareWazifaPdf === 'function') {
        global.AndroidBridge.shareWazifaPdf(htmlDoc, fname);
        toast('Preparing PDF report...', 'پی ڈی ایف رپورٹ تیار ہو رہی ہے...');
        return;
      }
    } catch (_) {}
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
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } catch (_) {
          toast('Unable to open PDF print dialog.', 'پی ڈی ایف ڈائیلاگ کھل نہیں سکا۔');
        }
      };
      iframe.addEventListener('load', function () {
        var iDoc = iframe.contentWindow && iframe.contentWindow.document;
        if (iDoc && iDoc.fonts && iDoc.fonts.ready) {
          Promise.race([iDoc.fonts.ready, new Promise(function (res) { setTimeout(res, 900); })]).then(function () {
            setTimeout(runPrint, 120);
          });
        } else {
          setTimeout(runPrint, 250);
        }
      }, { once: true });
      iframe.srcdoc = htmlDoc;
      document.body.appendChild(iframe);
      toast('Choose Save as PDF in the print dialog.', 'پرنٹ ونڈو میں Save as PDF منتخب کریں۔');
    } catch (_) {
      toast('Unable to open PDF print dialog.', 'پی ڈی ایف ڈائیلاگ کھل نہیں سکا۔');
    }
  }

  function downloadPlainFile(filename, content, mime) {
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.shareText === 'function') {
        global.AndroidBridge.shareText(filename, content);
        return;
      }
      var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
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
      toast('Downloaded: ' + filename, 'ڈاؤن لوڈ مکمل ہو گیا۔');
    } catch (_) {
      copyStr(content, 'Copied to clipboard', 'کاپی ہو گیا');
    }
  }

  var DAILY_AWRAD = [
    {
      fid: 'awrad_istighfar',
      id: 'istighfar',
      titleEn: 'Istighfar',
      titleUr: 'استغفار',
      target: 100,
      preset: 'istighfar',
      audio: 'audio/taleem/a7554d82.mp3',
      arabic: 'أَسْتَغْفِرُ اللّٰهَ رَبِّيْ مِنْ كُلِّ ذَنْبٍ وَّأَتُوْبُ إِلَيْهِ',
      tr: 'Astaghfirullaha Rabbi min kulli dhanbin wa atubu ilayh',
      en: 'I seek forgiveness from Allah, my Lord, for every sin, and I turn to Him in repentance.',
      ur: 'میں اللہ اپنے رب سے ہر گناہ کی بخشش مانگتا ہوں اور اسی کی طرف توبہ کرتا ہوں۔'
    },
    {
      fid: 'awrad_durood',
      id: 'durood',
      titleEn: 'Durood Sharif',
      titleUr: 'درود شریف',
      target: 100,
      preset: 'durood',
      audio: 'audio/durood_short.mp3',
      arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى سَيِّدِنَا مُحَمَّدٍ وَّعَلٰۤى اٰلِ سَيِّدِنَا مُحَمَّدٍ وَّبَارِكْ وَسَلِّمْ',
      tr: 'Allahumma salli \'ala Sayyidina Muhammadin wa \'ala aali Sayyidina Muhammadin wa barik wa sallim',
      en: 'O Allah, send blessings, grace, and peace upon our Master Muhammad and upon his family.',
      ur: 'اے اللہ! ہمارے سردار حضرت محمد ﷺ اور آپ کی آل پر رحمت، برکت اور سلامتی نازل فرما۔'
    },
    {
      fid: 'awrad_kalima',
      id: 'kalima',
      titleEn: 'Kalima Tayyibah / Ism-e-Zat',
      titleUr: 'کلمۂ طیبہ / اسمِ ذات',
      target: 100,
      preset: 'tahlil',
      audio: 'audio/taleem/6e357142.mp3',
      arabic: 'لَاۤ إِلٰهَ إِلَّا اللّٰهُ مُحَمَّدٌ رَّسُوْلُ اللّٰهِ',
      tr: 'La ilaha illAllahu Muhammadur-Rasulullah (or silent Allah, Allah in Qalb)',
      en: 'There is no deity worthy of worship except Allah; Muhammad is the Messenger of Allah.',
      ur: 'اللہ کے سوا کوئی معبود نہیں، حضرت محمد ﷺ اللہ کے رسول ہیں۔ (یا قلب میں خاموش ذکرِ اسمِ ذات)'
    },
    {
      fid: 'awrad_ikhlas',
      id: 'ikhlas',
      titleEn: 'Surah Al-Ikhlas',
      titleUr: 'سورۃ الاخلاص',
      target: 3,
      preset: 'custom',
      audio: 'audio/taleem/b5385122.mp3',
      arabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ ۝ قُلْ هُوَ اللّٰهُ أَحَدٌ ۝ اَللّٰهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُوْلَدْ ۝ وَلَمْ يَكُنْ لَّهٗ كُفُوًا أَحَدٌ ۝',
      tr: 'Qul Huwallahu Ahad. Allahus-Samad. Lam yalid wa lam yulad. Wa lam yakun lahu kufuwan ahad.',
      en: 'Say: He is Allah, the One; Allah, the Eternal Refuge; He neither begets nor is born; nor is there any equivalent to Him.',
      ur: 'کہہ دیجیے وہ اللہ ایک ہے، اللہ بے نیاز ہے، نہ اس نے کسی کو جنا اور نہ وہ جنا گیا، اور کوئی اس کا ہمسر نہیں۔'
    }
  ];

  var KHATMAT_SHARIFAH_FIDS = [
    'khatmat_opening',
    'khatmat_jilani',
    'khatmat_naqshband',
    'khatmat_baqibillah',
    'khatmat_mujaddid',
    'khatmat_masoom',
    'khatmat_mazhar',
    'khatmat_fazalali',
    'khatmat_abdulmalik',
    'khatmat_ghulamhabib',
    'khatmat_zulfiqar',
    'khatmat_talha'
  ];

  var TILAWAT_SURAHS = [
    { fid: 'tilawat_surah_36', id: 36, nameEn: 'Surah Yaseen', nameUr: 'سورۃ یٰسٓ', ar: 'يٰسٓ', timeEn: 'After Fajr · Heart of the Qur\'an', timeUr: 'بعد فجر · قرآن کا دل', verses: 83 },
    { fid: 'tilawat_surah_67', id: 67, nameEn: 'Surah Al-Mulk', nameUr: 'سورۃ الملک', ar: 'الْمُلْكُ', timeEn: 'Before Sleep · Shield in the Grave', timeUr: 'سونے سے پہلے · عذابِ قبر سے نجات', verses: 30 },
    { fid: 'tilawat_surah_56', id: 56, nameEn: 'Surah Al-Waqi\'ah', nameUr: 'سورۃ الواقعہ', ar: 'الْوَاقِعَةُ', timeEn: 'After Maghrib · Barakah in Provision', timeUr: 'بعد مغرب · رزق میں برکت', verses: 96 },
    { fid: 'tilawat_surah_18', id: 18, nameEn: 'Surah Al-Kahf', nameUr: 'سورۃ الکہف', ar: 'الْكَهْفُ', timeEn: 'Jumu\'ah · Illumination Between Fridays', timeUr: 'جمعہ کے دن · دونوں جمعوں کے درمیان نور', verses: 110 },
    { fid: 'tilawat_surah_55', id: 55, nameEn: 'Surah Ar-Rahman', nameUr: 'سورۃ الرحمن', ar: 'الرَّحْمٰنُ', timeEn: 'Daily Adornment · Gratitude & Mercy', timeUr: 'قرآن کی زینت · شکر و رحمت', verses: 78 },
    { fid: 'tilawat_surah_73', id: 73, nameEn: 'Surah Al-Muzzammil', nameUr: 'سورۃ المزمل', ar: 'الْمُزَّمِّلُ', timeEn: 'Tahajjud & Night Devotion', timeUr: 'تہجد اور شب کی عبادت', verses: 20 }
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
    fatimah: { fid: 'tb_preset_fatimah', nameEn: 'Tasbeeh-e-Fatimah (33/33/34)', nameUr: 'تسبیحِ فاطمہ (33/33/34)', isFatimah: true },
    istighfar: {
      fid: 'tb_preset_istighfar',
      nameEn: 'Istighfar (100)', nameUr: 'استغفار (100)', target: 100,
      arabic: 'أَسْتَغْفِرُ اللّٰهَ الْعَظِيْمَ وَأَتُوْبُ إِلَيْهِ',
      tr: 'Astaghfirullahal-\'Azim wa atubu ilayh',
      en: 'I seek forgiveness from Allah the Almighty and turn to Him in repentance.',
      ur: 'میں عظمت والے اللہ سے مغفرت طلب کرتا ہوں اور اسی کی طرف توبہ کرتا ہوں۔',
      audio: 'audio/taleem/a7554d82.mp3'
    },
    durood: {
      fid: 'tb_preset_durood',
      nameEn: 'Durood Sharif (100)', nameUr: 'درود شریف (100)', target: 100,
      arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَّعَلٰۤى اٰلِهٖ وَبَارِكْ وَسَلِّمْ',
      tr: 'Allahumma salli \'ala Muhammadin wa \'ala aalihi wa barik wa sallim',
      en: 'O Allah, send blessings, grace, and peace upon Muhammad and his family.',
      ur: 'اے اللہ! حضرت محمد ﷺ اور آپ کی آل پر رحمت، برکت اور سلامتی نازل فرما۔',
      audio: 'audio/durood_short.mp3'
    },
    subhanallah: {
      fid: 'tb_preset_subhanallah',
      nameEn: 'SubhanAllahi wa biHamdihi (100)', nameUr: 'سبحان اللہ وبحمدہ (100)', target: 100,
      arabic: 'سُبْحَانَ اللّٰهِ وَبِحَمْدِهٖ',
      tr: 'SubhanAllahi wa bi-Hamdihi',
      en: 'Glory be to Allah and all praise is due to Him.',
      ur: 'اللہ پاک ہے اور تمام تعریفیں اسی کے لیے ہیں۔',
      audio: 'audio/subhanallah.mp3'
    },
    tahlil: {
      fid: 'tb_preset_tahlil',
      nameEn: 'La ilaha illAllah (100)', nameUr: 'لا الہ الا اللہ (100)', target: 100,
      arabic: 'لَاۤ إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِيْكَ لَهٗ',
      tr: 'La ilaha illAllahu wahdahu la sharika lah',
      en: 'There is no deity worthy of worship except Allah alone, without partner.',
      ur: 'اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں۔',
      audio: 'audio/taleem/3a082a91.mp3'
    },
    custom: { nameEn: 'Custom Target', nameUr: 'اپنی مرضی کی تعداد', isCustom: true }
  };

  var TASBEEH_BUILTIN_LIST = [
    { key: 'fatimah', fid: 'tb_preset_fatimah' },
    { key: 'istighfar', fid: 'tb_preset_istighfar' },
    { key: 'durood', fid: 'tb_preset_durood' },
    { key: 'subhanallah', fid: 'tb_preset_subhanallah' },
    { key: 'tahlil', fid: 'tb_preset_tahlil' }
  ];

  var QURANIC_WAZAIF_LIST = [
    { fid: 'qw_manzil', slug: 'manzil-sharif', titleEn: 'Manzil Sharif', titleUr: 'منزل شریف', descEn: '33 Qur\'anic passages for protection & spiritual shield', descUr: 'حفاظت، سکون اور روحانی حصار کی 33 قرآنی آیات' },
    { fid: 'qw_munjiyat', slug: 'seven-munjiyat', titleEn: 'Seven Munjiyat', titleUr: 'آیاتِ منجیات (7 آیات)', descEn: '7 verses of deliverance, relief & deep tawakkul', descUr: 'مصائب سے نجات اور کامل توکل کی سات مبارک آیات' },
    { fid: 'qw_rabbana', slug: 'forty-rabbana-duas', titleEn: '40 Rabbana Duas', titleUr: 'چالیس ربّنا دعائیں', descEn: 'Complete 40 Qur\'anic supplications beginning with Rabbana', descUr: 'قرآنِ مجید کی مکمل 40 جامع ربّنا دعائیں' },
    { fid: 'qw_shifa', slug: 'ayat-e-shifa', titleEn: 'Ayat-e-Shifa', titleUr: 'آیاتِ شفا (6 آیات)', descEn: '6 Qur\'anic verses of physical and spiritual healing', descUr: 'جسمانی و روحانی بیماریوں سے شفا کی چھ قرآنی آیات' },
    { fid: 'qw_sakina', slug: 'ayat-e-sakina', titleEn: 'Ayat-e-Sakina', titleUr: 'آیاتِ سکینہ', descEn: 'Verses of divine tranquility and serenity of heart', descUr: 'قلب و ذہن کے اطمینان اور سکینت کی قرآنی آیات' },
    { fid: 'qw_hifazat', slug: 'ayat-e-hifazat', titleEn: 'Ayat-e-Hifazat', titleUr: 'آیاتِ حفاظت', descEn: 'Verses invoking Allah\'s constant guardianship', descUr: 'اللہ تعالیٰ کی حفاظت و نگہبانی کی آیاتِ مبارکہ' },
    { fid: 'qw_five_protection', slug: 'five-verses-protection', titleEn: 'Protection from Envy, Enemies & Fitnah (5 Verses)', titleUr: 'حاسدین، دشمنوں کے شر اور فتنہ سے حفاظت کی 5 آیات', descEn: 'Recite after Fajr & Maghrib for protection from envy, the evil of enemies & fitnah', descUr: 'ان آیات کو فجر اور مغرب کے بعد پڑھنا چاہئے، ان کی برکت سے حاسدین کے حسد، دشمنوں کے شر اور فتنہ سے حفاظت ہوتی ہے۔' },
    { fid: 'qw_ruqyah', slug: 'ruqyah-shariah', titleEn: 'Ruqyah Shariah', titleUr: 'رقیہ شرعیہ', descEn: 'Authentic Qur\'anic & Prophetic healing litany', descUr: 'مسنون قرآنی و نبوی دم اور روحانی علاج' }
  ];

  var MISC_TOPICS = [
    { fid: 'misc_hizbul_bahr', slug: 'hizbul-bahr', titleEn: 'Hizb-ul-Bahr', titleUr: 'حزب البحر الشریف', descEn: 'Litany of the Sea by Imam Abul Hasan ash-Shadhili (RH)', descUr: 'امام ابوالحسن شاذلیؒ کا عظیم حفاظتی وظیفہ' },
    { fid: 'misc_dua_saifi', slug: 'dua-e-saifi', titleEn: 'Dua-e-Saifi', titleUr: 'دعائے سیفی', descEn: 'Classical litany of spiritual strength & refuge', descUr: 'عظیم الشان ماثور دعا و وظیفہ' },
    { fid: 'misc_ganjul_arsh', slug: 'dua-ganjul-arsh', titleEn: 'Dua Ganjul Arsh', titleUr: 'دعائے گنج العرش', descEn: 'Devotional invocation of Divine Names & Tawhid', descUr: 'اسمائے الٰہیہ اور توحید پر مشتمل بابرکت دعا' },
    { fid: 'misc_durood_col', slug: 'durood-sharif-collection', titleEn: 'Durood Collection', titleUr: 'مجموعہ درود شریف', descEn: '20 authentic & classical Salawat upon Prophet ﷺ', descUr: '20 مستند و مشہور درود شریف کا جامع مجموعہ' },
    { fid: 'misc_jawami', slug: 'jawami-azkar-and-istighfar', titleEn: 'Jawami\' al-Zikr & Istighfar', titleUr: 'جوامع الاذکار و استغفار', descEn: 'Multiplied prophetic praise & repentance formulas', descUr: 'مضاعف تسبیحات اور جامع استغفار' },
    { fid: 'misc_jumuah', slug: 'jumuah-friday-sunnahs-and-virtues', titleEn: 'Jumu\'ah Sunnahs & Virtues', titleUr: 'جمعہ کی سنتیں اور فضائل', descEn: 'Surah Al-Kahf, Ghusl, Friday Durood & blessed etiquettes', descUr: 'سورۃ الکہف، غسل، درودِ جمعہ اور مسنون آداب' },
    { fid: 'misc_salat_tasbih', slug: 'salat-ul-tasbih', titleEn: 'Salat-ul-Tasbih', titleUr: 'صلوٰۃ التسبیح کا طریقہ', descEn: 'Complete 4-rak\'ah step-by-step guide with 300 tasbihat', descUr: 'چار رکعت نفل نماز اور 300 تسبیحات کا مکمل طریقہ' },
    { fid: 'misc_ramadan', slug: 'ramadan-fasting-and-laylatul-qadr', titleEn: 'Ramadan, Fasting & Laylatul Qadr', titleUr: 'رمضان، روزہ اور شبِ قدر', descEn: 'Crescent, Sehri, Iftar, Taraweeh & Laylatul Qadr duas', descUr: 'چاند، سحری، افطار، تراویح اور شبِ قدر کی مسنون دعائیں' }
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
    'five-verses-protection': 'ان آیات کو فجر اور مغرب کے بعد پڑھنا چاہئے، ان کی برکت سے حاسدین کے حسد، دشمنوں کے شر اور فتنہ سے حفاظت ہوتی ہے۔ (اللہ سے مانگو)',
    'ramadan-fasting-and-laylatul-qadr': 'رمضان المبارک، چاند دیکھنے، سحری، افطار، تراویح اور شبِ قدر کی مستند و مسنون دعاؤں کا جامع مجموعہ۔'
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
    { fid: 'azkar_tab_morning', key: 'morning', en: 'Morning', ur: 'صبح' },
    { fid: 'azkar_tab_evening', key: 'evening', en: 'Evening', ur: 'شام' },
    { fid: 'azkar_tab_salah', key: 'salah', en: 'After Salah', ur: 'بعد نماز' },
    { fid: 'azkar_tab_jumuah', key: 'jumuah', en: "Jumu'ah", ur: 'جمعہ' },
    { fid: 'azkar_tab_night', key: 'night', en: 'Night', ur: 'رات / نیند' }
  ];

  var AZKAR_ITEM_FID = {
    m_ayatul_kursi: 'azkar_m_ayatul_kursi',
    m_3quls: 'azkar_m_3quls',
    m_sayyidul_istighfar: 'azkar_m_sayyidul_istighfar',
    m_asbahna: 'azkar_m_asbahna',
    m_bismillah_ladhi: 'azkar_m_bismillah_ladhi',
    m_hasbiyallah: 'azkar_m_hasbiyallah',
    m_raditu: 'azkar_m_raditu',
    m_subhanallah_100: 'azkar_m_subhanallah_100',
    m_tahlil_100: 'azkar_m_tahlil_100',
    e_ayatul_kursi: 'azkar_e_ayatul_kursi',
    e_baqarah_last2: 'azkar_e_baqarah_last2',
    e_amsayna: 'azkar_e_amsayna',
    e_kalimat_tammat: 'azkar_e_kalimat_tammat',
    e_bismillah_ladhi: 'azkar_e_bismillah_ladhi',
    e_sayyidul_istighfar: 'azkar_e_sayyidul_istighfar',
    e_3quls: 'azkar_e_3quls',
    s_istighfar_3: 'azkar_s_istighfar_3',
    s_subhanallah_33: 'azkar_s_subhanallah_33',
    s_alhamdulillah_33: 'azkar_s_alhamdulillah_33',
    s_allahuakbar_34: 'azkar_s_allahuakbar_34',
    s_a_inni: 'azkar_s_a_inni',
    j_durood_ibrahim: 'azkar_j_durood_ibrahim',
    j_durood_short_80: 'azkar_j_durood_short_80',
    j_ayat_karimah: 'azkar_j_ayat_karimah',
    n_ayatul_kursi: 'azkar_n_ayatul_kursi',
    n_baqarah_last2: 'azkar_n_baqarah_last2',
    n_3quls: 'azkar_n_3quls',
    n_bismika: 'azkar_n_bismika',
    n_kafirun: 'azkar_n_kafirun',
    n_qini_adhabak: 'azkar_n_qini_adhabak',
    n_tasbih_sleep: 'azkar_n_tasbih_sleep'
  };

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
      fid: 'adaab_virtue_13_28',
      badgeEn: 'Qur\'an 13:28', badgeUr: 'القرآن 13:28',
      titleEn: 'Tranquility of the Heart', titleUr: 'دلوں کا اطمینان',
      arabic: 'أَلَا بِذِكْرِ اللّٰهِ تَطْمَئِنُّ الْقُلُوْبُ',
      tr: 'Ala bi-dhikrillahi tatma\'innul-qulub',
      en: 'Unquestionably, by the remembrance of Allah do hearts find true tranquility.',
      ur: 'خبردار! اللہ ہی کے ذکر سے دلوں کو حقیقی اطمینان نصیب ہوتا ہے۔'
    },
    {
      fid: 'adaab_virtue_2_152',
      badgeEn: 'Qur\'an 2:152', badgeUr: 'القرآن 2:152',
      titleEn: 'Allah Remembers Those Who Remember Him', titleUr: 'اللہ کی یاد کا عظیم صلہ',
      arabic: 'فَاذْكُرُوْنِيْۤ أَذْكُرْكُمْ وَاشْكُرُوْا لِيْ وَلَا تَكْفُرُوْنِ',
      tr: 'Fadhkuruni adhkurkum washkuru li wa la takfurun',
      en: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
      ur: 'پس تم مجھے یاد کرو میں تمہیں یاد رکھوں گا، اور میرا شکر ادا کرو اور ناشکری نہ کرو۔'
    }
  ];

  var ADAAB_ETIQUETTE = [
    { fid: 'adaab_etq_wudu', en: 'Purification (Wudu) & Cleanliness', ur: 'باوضو اور پاک صاف حالت میں بیٹھنا', bodyEn: 'Begin with fresh Wudu when possible, clean garments, and a quiet, fragrant space.', bodyUr: 'ممکن ہو تو تازہ وضو، پاک لباس اور پرسکون جگہ کا اہتمام کریں۔' },
    { fid: 'adaab_etq_qiblah', en: 'Facing the Qiblah with Humility', ur: 'قبلہ رخ اور عاجزی کے ساتھ بیٹھنا', bodyEn: 'Sit with adab facing the Qiblah, lowering the gaze and letting go of worldly haste.', bodyUr: 'قبلہ رخ، نگاہیں جھکا کر، ادب اور عاجزی کے ساتھ بیٹھیں۔' },
    { fid: 'adaab_etq_hudur', en: 'Presence of Heart (Hudur-e-Qalb)', ur: 'حضورِ قلب اور دھیان', bodyEn: 'Reflect upon the meaning of each phrase so the tongue and heart move together.', bodyUr: 'ہر کلمے کے مفہوم پر دھیان رکھیں تاکہ زبان کے ساتھ دل بھی ذاکر ہو۔' },
    { fid: 'adaab_etq_voice', en: 'Soft, Measured Voice & Steadiness', ur: 'پست آواز، وقار اور استقامت', bodyEn: 'Recite calmly without straining. Small consistent daily remembrance is most beloved to Allah.', bodyUr: 'نرمی اور ٹھہراؤ سے ذکر کریں۔ قلیل مگر دائمی عمل اللہ کے ہاں سب سے زیادہ محبوب ہے۔' }
  ];

  var ADAAB_DUAS = [
    {
      fid: 'adaab_dua_taawwuz',
      titleEn: 'Seeking Refuge (Ta\'awwuz)', titleUr: 'تعوذ (تلاوت و ذکر سے پہلے)',
      arabic: 'أَعُوْذُ بِاللّٰهِ مِنَ الشَّيْطٰنِ الرَّجِيْمِ',
      tr: 'A\'udhu billahi minash-Shaytanir-Rajim',
      en: 'I seek refuge in Allah from the accursed Satan.',
      ur: 'میں اللہ کی پناہ مانگتا ہوں شیطان مردود کے شر سے۔',
      audio: 'audio/taawwuz.mp3'
    },
    {
      fid: 'adaab_dua_tasmiyah',
      titleEn: 'Opening with Bismillah (Tasmiyah)', titleUr: 'تسمیہ (ہر نیک عمل کا آغاز)',
      arabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      tr: 'Bismillahir-Rahmanir-Rahim',
      en: 'In the Name of Allah, the Most Gracious, the Most Merciful.',
      ur: 'اللہ کے نام سے شروع جو نہایت مہربان، ہمیشہ رحم فرمانے والا ہے۔',
      audio: 'audio/tasmiyah.mp3'
    },
    {
      fid: 'adaab_dua_before_tilawah',
      titleEn: 'Dua Before Tilawah & Sacred Study', titleUr: 'تلاوت اور ذکر سے پہلے کی دعا',
      arabic: 'اَللّٰهُمَّ افْتَحْ عَلَيْنَا حِكْمَتَكَ وَانْشُرْ عَلَيْنَا رَحْمَتَكَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
      tr: 'Allahummaftah \'alayna hikmataka wanshur \'alayna rahmataka ya Dhal-Jalali wal-Ikram',
      en: 'O Allah, open upon us Your wisdom and spread over us Your mercy, O Possessor of Majesty and Honor.',
      ur: 'اے اللہ! ہم پر اپنی حکمت کے دروازے کھول دے اور ہم پر اپنی رحمت پھیلا دے، اے جلال و اکرام والے!'
    },
    {
      fid: 'adaab_dua_after_tilawah',
      titleEn: 'Dua After Tilawah of the Qur\'an', titleUr: 'تلاوتِ قرآن کے بعد کی دعا',
      arabic: 'اَللّٰهُمَّ ارْحَمْنِيْ بِالْقُرْاٰنِ وَاجْعَلْهُ لِيْۤ إِمَامًا وَّنُوْرًا وَّهُدًى وَّرَحْمَةً',
      tr: 'Allahummarhamni bil-Qur\'ani waj\'alhu li imaman wa nuran wa hudan wa rahmah',
      en: 'O Allah, have mercy upon me through the Qur\'an, and make it for me a leader, a light, a guidance, and a mercy.',
      ur: 'اے اللہ! قرآن کے ذریعے مجھ پر رحم فرما اور اسے میرے لیے پیشوا، نور، ہدایت اور رحمت بنا دے۔'
    },
    {
      fid: 'adaab_dua_kaffarah',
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
      '.ae-mz-wrap{width:100%;max-width:var(--ae-content-max,780px);margin:0 auto;padding:2px 0 24px;box-sizing:border-box;overflow-x:hidden;overflow-x:clip;}',
      '.ae-mz-wrap.ae-rec-column{max-width:780px;}',
      '.ae-mz-wrap *,.ae-mz-sheet *{box-sizing:border-box;max-width:100%;}',
      '.ae-mz-wrap,.ae-mz-sheet{--mz-card:var(--surface,#fffdf8);--mz-card-2:var(--surface-alt,#f3ecdc);--mz-text:var(--text,#1c1914);--mz-muted:var(--text-muted,#575148);--mz-gold:var(--accent,#704904);--mz-emerald:var(--accent-emerald,#0c4a38);--mz-border:var(--border,rgba(112,73,4,0.22));--mz-shadow:var(--shadow-sm,0 2px 8px rgba(48,32,6,0.06));}',
      '.ae-mz-wrap .ae-ur,.ae-mz-sheet .ae-ur{font-family:"Jameel Noori Nastaleeq",serif;font-weight:400 !important;line-height:1.85;}',
      '.ae-mz-wrap .ae-ar,.ae-mz-sheet .ae-ar{font-family:"AlQuran Neo v5x1",serif;font-weight:var(--arabic-fw,400) !important;-webkit-text-stroke:var(--arabic-stroke,0em) currentColor;paint-order:stroke fill;}',

      /* Luxury Editorial Art Banner Surfaces */
      '.ae-mz-art-hero{position:relative;overflow:hidden;border-radius:20px;padding:16px;margin-bottom:14px;border:1px solid rgba(229,184,99,0.34);color:#FBF7EE;background-size:cover;background-position:center;box-shadow:var(--shadow-md,0 8px 22px rgba(10,32,24,0.22));}',
      '.ae-mz-art-hero::before{content:"";position:absolute;top:0;right:0;bottom:0;left:0;inset:0;background:linear-gradient(135deg,rgba(8,34,26,0.90) 0%,rgba(14,54,42,0.82) 58%,rgba(86,56,10,0.78) 100%);pointer-events:none;}',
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
      '.ae-mz-ring-num{position:absolute;font-size:0.94rem;font-weight:700;color:var(--mz-text);direction:ltr;unicode-bidi:isolate;}',
      '.ae-mz-banner-body{flex:1 1 0;min-width:0;}',
      '.ae-mz-banner-title{font-size:1.02rem;font-weight:700;color:var(--mz-text);margin:0 0 3px;line-height:1.3;overflow-wrap:break-word;}',
      '.ae-mz-banner-sub{font-size:0.82rem;color:var(--mz-muted);margin:0;line-height:1.38;}',
      '.ae-mz-pause-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:var(--emerald-soft,rgba(12,74,56,0.12));color:var(--mz-emerald);font-size:0.76rem;font-weight:600;border:1px solid var(--mz-border);}',
      '[data-theme="dark-luxury"] .ae-mz-pause-badge{color:#8CE5C4;}',
      '.ae-mz-pause-btn{min-height:44px;padding:6px 14px;border-radius:999px;border:1px solid var(--mz-border);background:var(--mz-card-2);color:var(--mz-text);font-size:0.82rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;flex:0 0 auto;}',
      '.ae-mz-pause-btn.active{background:var(--mz-emerald);color:#fff;border-color:var(--mz-emerald);}',

      '.ae-mz-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;}',
      '.ae-mz-rightnow{position:relative;overflow:hidden;width:100%;min-height:62px;border:1px solid rgba(229,184,99,0.34);border-radius:18px;padding:14px 16px;margin-bottom:14px;background-color:#0c4a38;background-size:cover;background-position:center;color:#ffffff;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;text-align:start;box-shadow:var(--shadow-md,0 8px 20px rgba(12,74,56,0.2));}',
      '.ae-mz-rightnow::before{content:"";position:absolute;top:0;right:0;bottom:0;left:0;inset:0;background-image:linear-gradient(135deg,rgba(10,56,42,0.92) 0%,rgba(19,82,63,0.86) 62%,rgba(112,73,4,0.84) 100%);pointer-events:none;}',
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

      /* Muraqaba Khanqah Calm Architecture + Serene Sanctuary Timer + Light Companion Cards */
      '.ae-mz-oled{position:relative;overflow:hidden;background:radial-gradient(circle at 50% 26%,#144033 0%,#0b2820 58%,#061813 100%);color:#F5EFE2;border-radius:24px;padding:18px 16px 18px;margin-bottom:14px;border:1px solid rgba(229,184,99,0.32);text-align:center;box-shadow:0 16px 38px rgba(8,28,22,0.32);}',
      '.ae-mz-oled.mz-oled-sanctuary{background-image:radial-gradient(circle at 50% 34%,rgba(19,68,53,0.52) 0%,rgba(10,40,31,0.86) 56%,rgba(6,24,19,0.95) 100%),url("art/muraqaba_sanctuary_bg.webp");background-size:cover;background-position:center;}',
      '.ae-mz-mq-modebar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:4px;border-radius:14px;background:var(--mz-card);border:1px solid var(--mz-border);box-shadow:var(--mz-shadow);max-width:560px;margin:0 auto 12px;scroll-margin-top:calc(var(--topbar-h,56px) + env(safe-area-inset-top,0px) + 16px);}',
      '.ae-mz-mq-wrap{padding-top:8px;}',
      'html[lang="ur"] .ae-mz-mq-wrap{padding-top:12px;}',
      '@media (max-width:520px){.ae-mz-mq-modebar{max-width:100%;}}',
      '.ae-mz-mq-modebtn{min-width:0;min-height:40px;padding:6px 12px;border-radius:10px;border:none;background:transparent;color:var(--mz-muted);font-size:0.84rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:background 0.16s ease,color 0.16s ease,box-shadow 0.16s ease;}',
      '.ae-mz-mq-modebtn svg{width:17px;height:17px;flex-shrink:0;}',
      '.ae-mz-mq-modebtn.active{background:var(--mz-emerald);color:#FFFFFF;box-shadow:0 3px 10px rgba(12,74,56,0.22);}',
      '.ae-mz-mq-modebadge{font-size:0.7rem;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--accent-soft,rgba(184,138,54,0.16));color:var(--mz-gold);font-variant-numeric:tabular-nums;flex-shrink:0;}',
      '.ae-mz-mq-modebtn.active .ae-mz-mq-modebadge{background:rgba(255,255,255,0.18);color:#FCE3A0;}',
      '.ae-mz-mq-modebtn.ae-ur,.ae-mz-dash-range.ae-ur,.ae-mz-sabaq-bname .ae-ur,.ae-mz-sheet .ae-ur{font-size:0.98rem;line-height:1.9;}',
      'html[lang="ur"] .ae-mz-wrap button,html[lang="ur"] .ae-mz-wrap .ae-mz-kpi-lbl,html[lang="ur"] .ae-mz-wrap h3{font-weight:400 !important;}',
      '[dir="rtl"] .ae-mz-chev-rtl{transform:rotate(180deg);}',

      /* Step 1: Full-Width Effortless Subject / Sabaq Selector Bar */
      '.ae-mz-sabaq-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 10px;margin-bottom:16px;border-radius:16px;background:var(--mz-card);border:1px solid var(--mz-border);box-shadow:var(--shadow-card,var(--mz-shadow));scroll-margin-top:calc(var(--topbar-h,56px) + env(safe-area-inset-top,0px) + 16px);}',
      '.ae-mz-sabaq-pills{display:flex;align-items:center;flex-wrap:wrap;gap:6px;flex:1 1 auto;min-width:0;}',
      '.ae-mz-sabaq-pill{min-height:36px;padding:5px 11px;border-radius:999px;border:1px solid transparent;background:var(--mz-card-2);color:var(--mz-text);font-size:0.81rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:background 0.15s ease,border-color 0.15s ease,color 0.15s ease,box-shadow 0.15s ease;white-space:nowrap;}',
      '.ae-mz-sabaq-pill:hover{border-color:var(--border-strong,var(--mz-border));}',
      '.ae-mz-sabaq-pill.active{background:var(--mz-emerald);color:#FFFFFF;border-color:var(--mz-emerald);box-shadow:0 3px 10px rgba(12,74,56,0.22);}',
      '[data-theme="dark-luxury"] .ae-mz-sabaq-pill.active{background:#135443;border-color:rgba(229,184,99,0.52);color:#FFFDF6;}',
      '.ae-mz-sabaq-pill .ae-ur{font-size:1rem;line-height:1.9;}',
      '.ae-mz-sabaq-min{font-size:0.71rem;font-weight:700;opacity:0.72;font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;}',
      '.ae-mz-sabaq-pill.active .ae-mz-sabaq-min{color:#FCE3A0;opacity:0.96;}',
      '.ae-mz-multi-btn{min-height:36px;padding:5px 12px;border-radius:999px;border:1px dashed var(--border-strong,var(--mz-border));background:transparent;color:var(--mz-muted);font-size:0.79rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;margin-inline-start:auto;flex-shrink:0;white-space:nowrap;transition:all 0.15s ease;}',
      '.ae-mz-multi-btn:hover{border-style:solid;border-color:var(--mz-gold);color:var(--mz-text);background:var(--accent-soft,rgba(184,138,54,0.1));}',
      '.ae-mz-multi-btn.active{border-style:solid;background:var(--accent-soft,rgba(184,138,54,0.16));border-color:var(--mz-gold);color:var(--mz-gold);}',
      '[data-theme="dark-luxury"] .ae-mz-multi-btn.active{color:#FCE3A0;border-color:#E5B863;background:rgba(229,184,99,0.16);}',
      '.ae-mz-multi-btn.ae-ur{font-size:0.96rem;line-height:1.9;}',
      'html.senior-mode .ae-mz-sabaq-pill,html.senior-mode .ae-mz-multi-btn{min-height:44px;padding:7px 13px;}',

      /* Balanced 2-Column Calm Workspace */
      '.ae-mz-mq-grid{display:flex;flex-direction:column;gap:14px;}',
      '.ae-mz-mq-col-timer,.ae-mz-mq-col-side{min-width:0;}',
      '.ae-mz-mq-col-side{display:flex;flex-direction:column;gap:14px;}',
      '@media (min-width:900px){' +
        '.ae-mz-mq-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,0.9fr);gap:18px;align-items:start;}' +
        '.ae-mz-mq-col-timer{position:sticky;top:calc(var(--topbar-h,56px) + env(safe-area-inset-top,0px) + 16px);max-height:calc(100vh - var(--topbar-h,56px) - 32px);max-height:calc(100dvh - var(--topbar-h,56px) - env(safe-area-inset-top,0px) - 32px);overflow-y:auto;overscroll-behavior:contain;}' +
      '}',

      /* Left Column: Serene Timer Focal Card (The ONLY deep sanctuary hero on screen) */
      '.ae-mz-timer-hero{position:relative;overflow:hidden;border-radius:24px;padding:20px 20px 16px;color:#F8F3E8;text-align:center;border:1px solid rgba(229,184,99,0.3);scroll-margin-top:calc(var(--topbar-h,56px) + env(safe-area-inset-top,0px) + 16px);background:radial-gradient(circle at 50% 22%,rgba(26,96,74,0.48) 0%,rgba(12,52,40,0.91) 56%,rgba(8,34,27,0.97) 100%),url("art/muraqaba_sanctuary_bg.webp");background-size:cover;background-position:center;box-shadow:0 14px 36px rgba(10,40,31,0.22),inset 0 1px 0 rgba(252,227,160,0.14);}',
      '[data-theme="classic-light"] .ae-mz-timer-hero{background:radial-gradient(circle at 50% 22%,rgba(24,104,94,0.46) 0%,rgba(13,64,57,0.92) 56%,rgba(9,43,39,0.98) 100%),url("art/muraqaba_sanctuary_bg.webp");background-size:cover;background-position:center;border-color:rgba(197,224,218,0.3);box-shadow:0 14px 34px rgba(15,62,56,0.18),inset 0 1px 0 rgba(255,255,255,0.14);}',
      '[data-theme="dark-luxury"] .ae-mz-timer-hero{background:radial-gradient(circle at 50% 22%,rgba(22,82,66,0.52) 0%,rgba(10,30,29,0.94) 58%,rgba(7,19,20,0.98) 100%),url("art/muraqaba_sanctuary_bg.webp");background-size:cover;background-position:center;border-color:rgba(229,184,99,0.36);box-shadow:0 16px 40px rgba(0,0,0,0.48),inset 0 1px 0 rgba(229,184,99,0.16);}',
      '@media (max-width:480px){.ae-mz-timer-hero{padding:16px 14px 14px;border-radius:20px;}}',
      '.ae-mz-timer-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:36px;margin-bottom:4px;}',
      '.ae-mz-timer-subj{display:inline-flex;align-items:center;gap:8px;min-width:0;font-size:0.98rem;font-weight:700;color:#FCF8EE;letter-spacing:0.01em;}',
      '.ae-mz-timer-subj .ae-ur{font-size:1.18rem;line-height:1.9;}',
      '.ae-mz-timer-subj-dot{width:10px;height:10px;border-radius:50%;flex:0 0 10px;}',
      '.ae-mz-timer-step-tag{font-size:0.71rem;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(229,184,99,0.2);color:#FCE3A0;border:1px solid rgba(229,184,99,0.34);font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;}',
      '.ae-mz-mq-voice-grp{display:inline-flex;align-items:center;gap:6px;flex-shrink:0;}',
      '.ae-mz-chime-btn{min-height:34px;padding:4px 11px;border-radius:999px;border:1px solid rgba(229,184,99,0.28);background:rgba(255,255,255,0.08);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#F3E6C8;font-size:0.76rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:background 0.16s ease,border-color 0.16s ease;}',
      '.ae-mz-chime-btn svg{width:15px;height:15px;}',
      '.ae-mz-chime-btn.on{background:rgba(229,184,99,0.18);color:#FDE7AD;border-color:rgba(229,184,99,0.52);}',
      '.ae-mz-chime-btn.playing{box-shadow:0 0 0 3px rgba(229,184,99,0.32);background:rgba(229,184,99,0.32);color:#FFF8E2;border-color:#FCE3A0;}',
      '.ae-mz-audio-more-btn{width:34px;height:34px;min-width:34px;padding:0;border-radius:999px;border:1px solid rgba(229,184,99,0.26);background:rgba(255,255,255,0.08);color:#F0DFB8;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:background 0.15s ease,border-color 0.15s ease,color 0.15s ease;}',
      '.ae-mz-audio-more-btn:hover,.ae-mz-audio-more-btn.open{background:rgba(229,184,99,0.24);border-color:#E5B863;color:#FFF8E2;}',
      '.ae-mz-audio-drawer{margin:8px 0 6px;padding:12px;border-radius:16px;background:rgba(5,22,17,0.78);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(229,184,99,0.28);text-align:start;}',
      '.ae-mz-audio-drawer[hidden]{display:none !important;}',
      '.ae-mz-audio-mode-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-bottom:9px;}',
      '.ae-mz-audio-mode-btn{min-height:38px;padding:6px 8px;border-radius:10px;border:1px solid rgba(229,184,99,0.24);background:rgba(255,255,255,0.07);color:#E8DEC8;font-size:0.76rem;font-weight:600;cursor:pointer;text-align:center;line-height:1.3;transition:all 0.15s ease;}',
      '.ae-mz-audio-mode-btn.active{background:#E5B863;color:#0A1712;border-color:#E5B863;font-weight:700;}',
      '.ae-mz-audio-mode-btn.ae-ur{font-size:0.94rem;line-height:1.45;}',
      '.ae-mz-audio-prev-row{display:flex;flex-wrap:wrap;gap:6px;}',
      '.ae-mz-audio-prev-btn{flex:1 1 135px;min-height:38px;padding:6px 10px;border-radius:10px;border:1px solid rgba(229,184,99,0.26);background:rgba(255,255,255,0.08);color:#FAF4E6;font-size:0.76rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;}',
      '.ae-mz-audio-prev-btn.ae-mz-btn-gold{background:#E5B863;color:#0A1712;border-color:#E5B863;font-weight:700;}',
      '.ae-mz-audio-attrib{margin:9px 0 0;padding-top:8px;border-top:1px solid rgba(229,184,99,0.18);font-size:0.72rem;color:rgba(232,222,200,0.74);line-height:1.45;}',
      '.ae-mz-audio-attrib.ae-ur{font-size:0.92rem;line-height:1.65;}',

      '.ae-mz-timer-hero .ae-mz-btn-gold{background:#E5B863;color:#0A1712;border-color:#E5B863;font-weight:700;}',
      '.ae-mz-sabaq-pill:focus-visible,.ae-mz-multi-btn:focus-visible,.ae-mz-dur-pill:focus-visible,.ae-mz-btn-start:focus-visible,.ae-mz-btn-quit-pill:focus-visible,.ae-mz-mini-seg-btn:focus-visible,.ae-mz-ash-pill:focus-visible,.ae-mz-audio-more-btn:focus-visible,.ae-mz-chime-btn:focus-visible{outline:2px solid #E5B863;outline-offset:2px;}',
      '.ae-mz-dur-pill.ae-ur{font-size:0.96rem;line-height:1.45;padding:4px 12px;}',
      /* Calm Breathing Circular Countdown Ring */
      '.ae-mz-halo-wrap{position:relative;width:min(234px,64vw);height:min(234px,64vw);margin:14px auto 16px;display:flex;align-items:center;justify-content:center;}',
      '@media (min-width:900px){.ae-mz-halo-wrap{width:244px;height:244px;margin:16px auto 18px;}}',
      '.ae-mz-halo-wrap::after{content:"";position:absolute;inset:14px;border-radius:50%;box-shadow:0 0 38px rgba(229,184,99,0.18),inset 0 0 26px rgba(229,184,99,0.1);pointer-events:none;}',
      '.ae-mz-halo-wrap.running::before{content:"";position:absolute;inset:-10px;border-radius:50%;background:radial-gradient(circle,rgba(229,184,99,0.26) 0%,rgba(22,126,94,0.18) 54%,transparent 76%);animation:aeMzBreathe 4.8s ease-in-out infinite;pointer-events:none;}',
      '@keyframes aeMzBreathe{0%,100%{transform:scale(0.95);opacity:0.52;}50%{transform:scale(1.06);opacity:1;}}',
      '.ae-mz-halo-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;gap:5px;}',
      '.ae-mz-timer-digits{font-size:clamp(2.05rem,6.8vw,2.75rem);font-weight:700;letter-spacing:0.03em;color:#FFFDF7;line-height:1.05;font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;text-shadow:0 2px 16px rgba(0,0,0,0.34);}',
      'html.senior-mode .ae-mz-timer-digits{font-size:2.05rem;}',
      '.ae-mz-timer-status{font-size:0.71rem;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;padding:3px 10px;border-radius:999px;background:rgba(229,184,99,0.18);color:#FCE3A0;border:1px solid rgba(229,184,99,0.34);}',
      '.ae-mz-timer-sub{font-size:0.78rem;color:#E5B863;margin-top:5px;line-height:1.3;}',

      /* Clean Duration Pills & Compact Custom Stepper inside Timer Hero */
      '.ae-mz-dur-row{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:2px 0 16px;}',
      '.ae-mz-dur-pill{min-height:36px;min-width:48px;padding:5px 13px;border-radius:999px;border:1px solid rgba(229,184,99,0.22);background:rgba(255,255,255,0.07);color:#EDE4D2;font-size:0.81rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:all 0.15s ease;}',
      '.ae-mz-dur-pill:hover{border-color:rgba(229,184,99,0.52);background:rgba(255,255,255,0.12);}',
      '.ae-mz-dur-pill.active{background:#E5B863;color:#0A1712;border-color:#E5B863;font-weight:700;}',
      'html.senior-mode .ae-mz-dur-pill{min-height:44px;padding:7px 14px;}',
      '.ae-mz-mq-custom-box{margin:0 auto 14px;padding:12px;border-radius:16px;background:rgba(5,20,16,0.78);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(229,184,99,0.32);text-align:center;}',
      '.ae-mz-mq-stepper{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;}',
      '.ae-mz-mq-stepbtn{min-height:38px;min-width:40px;padding:0 10px;border-radius:10px;border:1px solid rgba(229,184,99,0.28);background:rgba(255,255,255,0.08);color:#FAF4E6;font-size:0.82rem;font-weight:700;cursor:pointer;}',
      '.ae-mz-mq-mininput{width:72px;min-height:38px;padding:4px 8px;border-radius:10px;border:1.5px solid #E5B863;background:rgba(255,255,255,0.12);color:#FAF4E6;font-size:1.02rem;font-weight:800;text-align:center;font-variant-numeric:tabular-nums;}',
      '.ae-mz-mq-quickchips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:9px;}',
      '.ae-mz-mq-qchip{min-height:30px;padding:4px 10px;border-radius:999px;border:1px solid rgba(229,184,99,0.26);background:rgba(255,255,255,0.07);color:#E8DEC8;font-size:0.74rem;font-weight:600;cursor:pointer;}',
      '.ae-mz-mq-qchip.active{background:#E5B863;color:#0A120F;border-color:#E5B863;font-weight:700;}',

      /* Primary Rounded Emerald Pill CTA & Running Controls */
      '.ae-mz-action-row{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin:4px 0 2px;}',
      '.ae-mz-btn-start{min-height:52px;min-width:196px;padding:12px 32px;border-radius:999px;border:1px solid rgba(110,231,183,0.34);background:linear-gradient(135deg,#178562 0%,#0F654A 100%);color:#FFFFFF;font-size:1rem;font-weight:700;letter-spacing:0.01em;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 8px 24px rgba(6,44,32,0.42),inset 0 1px 0 rgba(255,255,255,0.2);transition:transform 0.14s ease,filter 0.14s ease;}',
      '.ae-mz-btn-start:hover{filter:brightness(1.06);}',
      '.ae-mz-btn-start:active{transform:scale(0.98);}',
      '.ae-mz-btn-start:disabled{opacity:0.45;cursor:not-allowed;}',
      '.ae-mz-btn-start.ae-ur{font-size:1.18rem;line-height:1.4;}',
      '.ae-mz-btn-start.ae-mz-btn-act{min-width:0;flex:1 1 130px;max-width:190px;min-height:48px;padding:10px 18px;font-size:0.92rem;}',
      '.ae-mz-btn-quit-pill{flex:1 1 136px;max-width:196px;min-height:48px;padding:10px 16px;border-radius:999px;border:1px solid rgba(251,191,36,0.58);background:rgba(217,119,6,0.28);color:#FDE68A;font-size:0.9rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;transition:background 0.15s ease,color 0.15s ease;}',
      '.ae-mz-btn-quit-pill:hover{background:rgba(217,119,6,0.42);color:#FFFBEB;}',
      '.ae-mz-btn-quit-pill.ae-ur{font-size:1.06rem;line-height:1.4;}',

      /* Quiet Bottom Footer inside Timer Hero (Optional Sabaq # + Log Past / Reset) */
      '.ae-mz-timer-foot{margin-top:18px;padding-top:12px;border-top:1px solid rgba(229,184,99,0.16);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.ae-mz-sabaq-mini-wrap{display:inline-flex;align-items:center;gap:4px;flex:1 1 155px;max-width:236px;padding-inline:11px 5px;border-radius:999px;background:rgba(255,255,255,0.07);border:1px solid rgba(229,184,99,0.2);transition:border-color 0.15s ease,background 0.15s ease;}',
      '.ae-mz-sabaq-mini-wrap:focus-within{border-color:rgba(229,184,99,0.68);background:rgba(5,18,14,0.56);}',
      '.ae-mz-sabaq-pill-inp{flex:1 1 0;min-width:0;min-height:32px;padding:3px 2px;border:none;background:transparent;color:#FAF4E6;font-size:0.79rem;font-family:inherit;}',
      '.ae-mz-sabaq-pill-inp::placeholder{color:rgba(232,222,200,0.58);}',
      '.ae-mz-sabaq-pill-inp:focus{outline:none;}',
      '.ae-mz-sabaq-pill-clr{width:22px;height:22px;min-width:22px;border-radius:50%;border:none;background:rgba(255,255,255,0.14);color:#FCE3A0;font-size:0.88rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;}',
      '.ae-mz-foot-action{border:none;background:transparent;color:rgba(245,228,184,0.84);font-size:0.79rem;font-weight:600;padding:5px 8px;border-radius:8px;cursor:pointer;min-height:32px;transition:color 0.15s ease,background 0.15s ease;}',
      '.ae-mz-foot-action:hover{color:#FFF7DD;background:rgba(255,255,255,0.08);}',
      '.ae-mz-foot-action.ae-ur{font-size:0.96rem;line-height:1.45;}',

      /* Multi-Sabaq Sequence Planner inside Timer Hero */
      '.ae-mz-seq-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 10px;text-align:start;}',
      '.ae-mz-seq-sub{font-size:0.77rem;color:rgba(235,226,206,0.78);margin:0;}',
      '.ae-mz-seq-back{border:1px solid rgba(229,184,99,0.3);background:rgba(255,255,255,0.07);color:#FCE3A0;padding:4px 10px;border-radius:999px;font-size:0.74rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:4px;min-height:30px;}',
      '.ae-mz-seq-list{display:flex;flex-direction:column;gap:6px;margin:0 0 14px;text-align:start;}',
      '.ae-mz-seq-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:12px;background:rgba(5,18,14,0.52);border:1px solid rgba(229,184,99,0.18);transition:border-color 0.15s ease,background 0.15s ease;}',
      '.ae-mz-seq-row.in-plan{background:rgba(23,120,88,0.28);border-color:rgba(229,184,99,0.52);}',
      '.ae-mz-seq-pick{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 0;border:none;background:transparent;padding:4px 0;color:#FAF4E6;cursor:pointer;text-align:start;min-height:34px;}',
      '.ae-mz-seq-chk{width:20px;height:20px;min-width:20px;border-radius:6px;border:1.5px solid rgba(229,184,99,0.55);background:rgba(255,255,255,0.06);color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;flex:0 0 20px;}',
      '.ae-mz-seq-chk.checked{background:#167A59;border-color:#34D399;}',
      '.ae-mz-seq-name{font-size:0.84rem;font-weight:600;color:#FAF4E6;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.ae-mz-seq-name.ae-ur{font-size:1rem;line-height:1.5;}',
      '.ae-mz-seq-ctrl{display:inline-flex;align-items:center;gap:4px;flex-shrink:0;}',
      '.ae-mz-seq-step{width:30px;height:30px;border-radius:8px;border:1px solid rgba(229,184,99,0.28);background:rgba(255,255,255,0.08);color:#FAF4E6;font-size:0.92rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}',
      'html.senior-mode .ae-mz-seq-step{width:36px;height:36px;}',
      '.ae-mz-seq-val{width:46px;height:30px;padding:0 4px;border-radius:8px;border:1px solid rgba(229,184,99,0.38);background:rgba(255,255,255,0.11);color:#FCE3A0;font-size:0.82rem;font-weight:800;text-align:center;font-variant-numeric:tabular-nums;}',
      'html.senior-mode .ae-mz-seq-val{width:54px;height:36px;}',
      '.ae-mz-seq-unit{font-size:0.71rem;color:#B8C9C0;min-width:13px;}',
      '.ae-mz-seq-live{display:flex;align-items:center;justify-content:center;gap:5px;flex-wrap:wrap;margin:0 0 12px;}',
      '.ae-mz-seq-chip{font-size:0.71rem;font-weight:700;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,0.08);color:#C8D7CF;border:1px solid rgba(229,184,99,0.2);}',
      '.ae-mz-seq-chip.done{background:rgba(22,120,88,0.36);color:#8CE5C4;border-color:rgba(52,211,153,0.42);}',
      '.ae-mz-seq-chip.now{background:#E5B863;color:#0A120F;border-color:#E5B863;}',
      '.ae-mz-mq-complete-banner{margin:12px 0 0;padding:9px 12px;border-radius:14px;background:linear-gradient(135deg,rgba(22,120,88,0.42),rgba(229,184,99,0.22));border:1px solid rgba(229,184,99,0.44);color:#FFFDF6;text-align:start;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.ae-mz-banner-x{border:none;background:transparent;color:rgba(255,248,226,0.75);font-size:1rem;cursor:pointer;padding:2px 6px;line-height:1;}',

      /* Right Column Card 1: Light Airy Visual Location & Simple Method Guide */
      '.ae-mz-guide-card{background:var(--mz-card);border:1px solid var(--mz-border);border-radius:20px;padding:15px 16px;box-shadow:var(--shadow-card,var(--mz-shadow));scroll-margin-top:calc(var(--topbar-h,56px) + env(safe-area-inset-top,0px) + 16px);}',
      '.ae-mz-guide-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;}',
      '.ae-mz-guide-head [data-open-zoom]{min-height:44px;padding:6px 14px;}',
      '.ae-mz-guide-kicker{font-size:0.82rem;font-weight:700;color:var(--mz-muted);letter-spacing:0.01em;}',
      '.ae-mz-guide-kicker.ae-ur{font-size:1rem;line-height:1.45;}',
      '.ae-mz-mini-seg{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;background:var(--mz-card-2);border:1px solid var(--mz-border);}',
      '.ae-mz-mini-seg-btn{min-height:30px;padding:3px 11px;border-radius:999px;border:none;background:transparent;color:var(--mz-muted);font-size:0.75rem;font-weight:700;cursor:pointer;transition:background 0.15s ease,color 0.15s ease;}',
      '.ae-mz-mini-seg-btn.active{background:var(--mz-emerald);color:#FFFFFF;}',
      '[data-theme="dark-luxury"] .ae-mz-mini-seg-btn.active{background:#E5B863;color:#071012;}',
      '.ae-mz-mini-seg-btn.ae-ur{font-size:0.93rem;line-height:1.4;padding:2px 11px;}',
      '.ae-mz-guide-body{display:flex;flex-direction:column;align-items:center;gap:14px;}',
      '.ae-mz-torso-frame{position:relative;width:clamp(250px,78vw,330px);max-width:100%;flex:0 0 auto;aspect-ratio:3/4;border-radius:18px;overflow:hidden;background:#0b1e18;border:2px solid rgba(229,184,99,0.48);box-shadow:0 12px 30px rgba(10,28,22,0.22);direction:ltr;margin:0 auto;cursor:zoom-in;}',
      '@media (min-width:900px){.ae-mz-torso-frame{width:336px;}}',
      'html.senior-mode .ae-mz-torso-frame{width:clamp(280px,86vw,360px);}',
      '.ae-mz-sabaq-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;margin-top:4px;}',
      '.ae-mz-zoom-overlay{position:fixed;inset:0;z-index:9990;background:rgba(5,16,12,0.92);backdrop-filter:blur(6px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:calc(16px + env(safe-area-inset-top,0px)) 16px calc(16px + env(safe-area-inset-bottom,0px));gap:12px;overflow-y:auto;}',
      '.ae-mz-zoom-stage{width:min(92vw,470px);max-width:470px;}',
      '.ae-mz-zoom-stage .ae-mz-torso-frame{width:100%;cursor:default;}',
      '.ae-mz-zoom-nav{width:min(92vw,470px);display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.ae-mz-zoom-nav .ae-mz-btn{min-height:44px;padding:6px 14px;background:rgba(255,253,248,0.12);border:1px solid rgba(229,184,99,0.45);color:#FFFDF7;border-radius:999px;font-weight:700;}',
      '.ae-mz-zoom-nav .ae-mz-btn:hover{background:rgba(229,184,99,0.22);border-color:#E5B863;}',
      '.ae-mz-zoom-step{font-size:0.86rem;font-weight:800;color:#FCE3A0;font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;white-space:nowrap;}',
      '#ae-mz-zoom-close{min-height:44px;padding:6px 16px;border-radius:999px;background:rgba(229,184,99,0.22);border:1.5px solid #E5B863;color:#FCE3A0;font-weight:700;cursor:pointer;}',
      '.ae-mz-guide-copy{width:100%;min-width:0;display:flex;flex-direction:column;gap:8px;text-align:start;}',
      '.ae-mz-guide-title-row{display:flex;align-items:center;gap:7px;flex-wrap:wrap;}',
      '.ae-mz-guide-name{font-size:1.02rem;font-weight:700;color:var(--mz-text);line-height:1.25;}',
      '.ae-mz-guide-name.ae-ur{font-size:1.24rem;line-height:1.5;}',
      '.ae-mz-guide-min-chip{font-size:0.71rem;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--accent-soft,rgba(184,138,54,0.14));color:var(--mz-gold);font-variant-numeric:tabular-nums;}',
      '.ae-mz-guide-ar{padding:7px 12px;border-radius:12px;background:var(--mz-card-2);border:1px solid var(--mz-border);color:var(--mz-emerald);text-align:center;font-size:1.36rem !important;line-height:1.6 !important;}',
      '[data-theme="dark-luxury"] .ae-mz-guide-ar{color:#FCE3A0;}',
      '.ae-mz-guide-spot{font-size:0.81rem;font-weight:600;color:var(--mz-gold);margin:0;line-height:1.38;}',
      '.ae-mz-guide-spot.ae-ur{font-size:1rem;line-height:1.65;}',
      '.ae-mz-guide-desc{font-size:0.83rem;color:var(--mz-muted);margin:0;line-height:1.52;}',
      '.ae-mz-guide-desc.ae-ur{font-size:1.02rem;line-height:1.8;}',
      '.ae-mz-ash-pills{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;padding-top:11px;border-top:1px solid var(--mz-border);}',
      '.ae-mz-ash-pill{min-height:34px;padding:4px 11px;border-radius:999px;border:1px solid var(--mz-border);background:var(--mz-card-2);color:var(--mz-text);font-size:0.77rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:all 0.15s ease;}',
      '.ae-mz-ash-pill.active{background:var(--mz-emerald);color:#FFFFFF;border-color:var(--mz-emerald);}',
      '[data-theme="dark-luxury"] .ae-mz-ash-pill.active{background:#E5B863;color:#071012;border-color:#E5B863;}',
      '.ae-mz-ash-pill.ae-ur{font-size:0.95rem;line-height:1.45;}',

      /* Muraqaba Reporting & Analytics Dashboard */
      '.ae-mz-dash-hero{position:relative;overflow:hidden;border-radius:22px;padding:18px 18px 16px;margin:2px 0 14px;scroll-margin-top:calc(var(--topbar-h,56px) + env(safe-area-inset-top,0px) + 20px);border:1px solid rgba(229,184,99,0.38);color:#FFFDF7;background-image:linear-gradient(120deg,rgba(6,24,18,0.86) 0%,rgba(10,36,27,0.68) 58%,rgba(6,20,15,0.45) 100%),url("art/muraqaba_dashboard_banner.webp");background-size:cover;background-position:center;box-shadow:0 14px 34px rgba(8,26,20,0.28);}',
      'html[lang="ur"] .ae-mz-dash-hero{padding-top:20px;}',
      '.ae-mz-dash-hero-top{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;}',
      '.ae-mz-dash-big{font-size:clamp(1.75rem,6vw,2.4rem);font-weight:800;color:#FCE3A0;line-height:1.1;font-variant-numeric:tabular-nums;}',
      '.ae-mz-dash-sub{font-size:0.84rem;color:rgba(247,240,224,0.88);margin-top:4px;}',
      '.ae-mz-dash-ranges{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px;padding-top:12px;border-top:1px solid rgba(229,184,99,0.26);}',
      '.ae-mz-dash-range{min-height:36px;padding:5px 13px;border-radius:999px;border:1px solid rgba(229,184,99,0.34);background:rgba(255,255,255,0.1);color:#F7F0E0;font-size:0.8rem;font-weight:700;cursor:pointer;}',
      '.ae-mz-dash-range.active{background:#E5B863;color:#0A120F;border-color:#E5B863;}',
      '.ae-mz-kpi-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:14px;}',
      '@media (min-width:720px){.ae-mz-kpi-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;}}',
      '.ae-mz-kpi-card{background:var(--mz-card);border:1px solid var(--mz-border);border-radius:16px;padding:13px 14px;box-shadow:var(--mz-shadow);display:flex;flex-direction:column;gap:3px;}',
      '.ae-mz-kpi-lbl{font-size:0.74rem;font-weight:700;color:var(--mz-muted);text-transform:uppercase;letter-spacing:0.04em;}',
      '.ae-mz-kpi-lbl.ae-ur{text-transform:none;letter-spacing:0;font-size:0.96rem;}',
      '.ae-mz-kpi-val{font-size:clamp(1.25rem,4vw,1.55rem);font-weight:800;color:var(--mz-emerald);line-height:1.2;font-variant-numeric:tabular-nums;}',
      '[data-theme="dark-luxury"] .ae-mz-kpi-val{color:#FCE3A0;}',
      '.ae-mz-kpi-hint{font-size:0.74rem;color:var(--mz-muted);line-height:1.3;}',
      '.ae-mz-dash-grid{display:grid;grid-template-columns:1fr;gap:12px;margin-bottom:12px;}',
      '@media (min-width:920px){.ae-mz-dash-grid{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:14px;align-items:start;}}',
      '.ae-mz-chart-svg{width:100%;height:auto;display:block;overflow:visible;}',
      '.ae-mz-day-callout{margin-top:8px;padding:8px 12px;border-radius:11px;background:var(--mz-card-2);border:1px solid var(--mz-border);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.82rem;color:var(--mz-text);flex-wrap:wrap;}',
      '.ae-mz-donut-layout{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:8px;}',
      '.ae-mz-donut-box{position:relative;width:168px;height:168px;flex:0 0 168px;margin:0 auto;display:flex;align-items:center;justify-content:center;}',
      '.ae-mz-donut-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:18px;}',
      '.ae-mz-donut-val{font-size:1.12rem;font-weight:800;color:var(--mz-text);line-height:1.15;font-variant-numeric:tabular-nums;}',
      '.ae-mz-donut-lbl{font-size:0.72rem;color:var(--mz-muted);margin-top:2px;}',
      '.ae-mz-sabaq-bars{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:8px;}',
      '.ae-mz-sabaq-brow{display:flex;flex-direction:column;gap:3px;}',
      '.ae-mz-sabaq-btop{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.8rem;}',
      '.ae-mz-sabaq-bname{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--mz-text);min-width:0;}',
      '.ae-mz-sabaq-bmeta{font-weight:700;color:var(--mz-muted);font-variant-numeric:tabular-nums;white-space:nowrap;font-size:0.76rem;}',
      '.ae-mz-mheatmap{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:5px;margin:10px 0 6px;}',
      'html.senior-mode .ae-mz-mheatmap{grid-template-columns:repeat(5,minmax(0,1fr));}',
      '.ae-mz-mhcell{min-height:38px;padding:6px 2px;border-radius:8px;border:1px solid var(--mz-border);background:var(--mz-card-2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:0.7rem;font-weight:700;color:var(--mz-muted);line-height:1.15;overflow:hidden;}',
      '.ae-mz-mhcell.m1{background:rgba(229,184,99,0.22);border-color:rgba(229,184,99,0.48);color:var(--mz-text);}',
      '.ae-mz-mhcell.m2{background:rgba(22,114,85,0.34);border-color:rgba(22,114,85,0.55);color:var(--mz-text);}',
      '.ae-mz-mhcell.m3{background:rgba(12,74,56,0.78);border-color:#0C4A38;color:#FFFFFF;}',
      '.ae-mz-mhcell.m4{background:linear-gradient(135deg,#0C4A38,#7A5308);border-color:#E5B863;color:#FFFFFF;}',
      '.ae-mz-mhcell.today{box-shadow:0 0 0 2px var(--mz-gold);}',
      '.ae-mz-session-item{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:12px;border-radius:14px;background:var(--mz-card-2);border:1px solid var(--mz-border);margin-bottom:8px;}',
      '.ae-mz-session-left{display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;}',
      '.ae-mz-session-badge{width:34px;height:34px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:0.84rem;flex:0 0 34px;box-shadow:0 2px 8px rgba(0,0,0,0.18);}',
      '.ae-mz-session-right{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0;}',
      '.ae-mz-session-dur{font-size:0.98rem;font-weight:800;color:var(--mz-emerald);font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '[data-theme="dark-luxury"] .ae-mz-session-dur{color:#FCE3A0;}',
      '.ae-mz-session-tag{font-size:0.68rem;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--emerald-soft,rgba(12,74,56,0.12));color:var(--mz-emerald);white-space:nowrap;}',
      '[data-theme="dark-luxury"] .ae-mz-session-tag{color:#8CE5C4;}',
      '.ae-mz-manual-form{padding:12px;border-radius:14px;background:var(--mz-card-2);border:1px solid var(--mz-gold);margin:10px 0 12px;display:flex;flex-direction:column;gap:9px;}',
      '.ae-mz-lataif-img{width:100%;height:100%;object-fit:cover;display:block;user-select:none;pointer-events:none;}',
      '.ae-mz-lataif-pt{position:absolute;transform:translate(-50%,-50%);width:10px;height:10px;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,0.45);background:var(--lf-c);color:var(--lf-tc);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;opacity:0.18;transition:transform 0.22s cubic-bezier(0.22,1,0.36,1),box-shadow 0.22s ease,opacity 0.2s ease;-webkit-tap-highlight-color:transparent;}',
      '.ae-mz-lataif-pt::before{content:"";position:absolute;inset:-10px;border-radius:50%;}',
      '.ae-mz-lataif-pt:hover{transform:translate(-50%,-50%) scale(1.35);opacity:0.75;z-index:5;}',
      '.ae-mz-lataif-pt:focus-visible{outline:2px solid #E5B863;outline-offset:3px;z-index:7;}',
      '.ae-mz-lataif-pt.active{width:30px;height:30px;opacity:1;transform:translate(-50%,-50%) scale(1.1);z-index:6;border:2.2px solid #FFFFFF;box-shadow:0 0 0 4px rgba(229,184,99,0.55),0 0 22px 6px var(--lf-glow),0 4px 12px rgba(0,0,0,0.6);}',
      '.ae-mz-lataif-pt.active::after{content:"";position:absolute;inset:-7px;border-radius:50%;border:2.2px solid var(--lf-ring-active,var(--lf-c));box-shadow:0 0 14px var(--lf-glow);animation:aeMzLatifaPulse 2.2s ease-out infinite;pointer-events:none;}',
      '@keyframes aeMzLatifaPulse{0%{transform:scale(0.86);opacity:0.95;}70%{transform:scale(1.34);opacity:0.18;}100%{transform:scale(1.46);opacity:0;}}',
      '.ae-mz-lataif-pt-ar{font-family:"AlQuran Neo v5x1",serif !important;font-weight:400 !important;font-size:0 !important;opacity:0;line-height:1 !important;direction:rtl;unicode-bidi:isolate;color:var(--lf-tc);display:block;pointer-events:none;white-space:nowrap;}',
      '.ae-mz-lataif-pt.active .ae-mz-lataif-pt-ar{font-size:12px !important;opacity:1;transform:translateY(-0.5px);}',
      '.ae-mz-lataif-badge{position:absolute;top:-7px;right:-7px;width:16px;height:16px;border-radius:50%;background:#0b1e18;color:#FCE3A0;border:1.5px solid #E5B863;font-family:system-ui,-apple-system,sans-serif;font-size:9px;font-weight:800;line-height:1;display:none;align-items:center;justify-content:center;pointer-events:none;box-shadow:0 1px 5px rgba(0,0,0,0.7);}',
      '.ae-mz-lataif-pt.active .ae-mz-lataif-badge{display:flex;}',
      '.ae-mz-pill-dot{width:9px;height:9px;border-radius:50%;flex:0 0 9px;display:inline-block;box-shadow:0 0 0 1px rgba(0,0,0,0.1);}',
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
      '.ae-mz-details-body.ae-ur{font-size:clamp(19px,calc(var(--urdu-fs,24px) * 0.9),28px);line-height:var(--urdu-lh,2.2);direction:rtl;text-align:right;}',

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

      '.ae-mz-ar-box{font-size:clamp(24px,calc(var(--arabic-fs,32px) * 0.96),54px);line-height:2.15;text-align:right;color:var(--mz-text);padding:10px 0 8px;overflow-wrap:break-word;word-break:break-word;}',
      '.ae-mz-ur-verse{font-size:clamp(22px,calc(var(--urdu-fs,24px) * 1.08),34px);line-height:var(--urdu-lh,2.25);text-align:right;color:var(--mz-text);padding:8px 0;white-space:pre-line;direction:rtl;}',
      '.ae-mz-tr{font-size:0.88rem;color:var(--mz-gold);font-style:italic;margin:4px 0 6px;line-height:1.55;}',
      '.ae-mz-en{font-size:var(--english-fs,15.5px);color:var(--mz-text);margin:4px 0;line-height:1.6;}',
      '.ae-mz-ur-text{font-size:var(--urdu-fs,24px);line-height:var(--urdu-lh,2.25);color:var(--mz-text);text-align:right;margin:6px 0;direction:rtl;}',
      '.ae-mz-ref{font-size:0.78rem;color:var(--mz-muted);margin-top:6px;line-height:1.4;}',

      /* Unified Recitation View Extensions (Hub Grids, Urdu Couplet Well, Audio Pill, Badges) */
      '.ae-rec-ar-well.ae-rec-ur-well{font-family:"Jameel Noori Nastaleeq",serif !important;font-size:clamp(22px,calc(var(--urdu-fs,24px) * 1.1),36px) !important;line-height:var(--urdu-lh,2.25) !important;white-space:pre-line;letter-spacing:0 !important;}',
      '.ae-rec-masthead.is-hero .ae-rec-tb-btn.is-ghost{color:rgba(255,253,246,0.92);border-color:rgba(229,184,99,0.36);background:rgba(255,255,255,0.1);}',
      '.ae-rec-masthead.is-hero .ae-rec-tb-btn.is-ghost:hover{background:rgba(229,184,99,0.22);color:#FFFDF7;border-color:#E5B863;}',
      '.ae-rec-masthead.is-hero .ae-rec-intro-btn{background:rgba(255,255,255,0.14);border-color:rgba(229,184,99,0.42);color:#FFFDF7;}',
      '.ae-rec-masthead.is-hero .ae-rec-intro-btn:hover{background:rgba(229,184,99,0.24);border-color:#E5B863;}',
      '.ae-rec-masthead.is-hero .ae-rec-progress-track{background:rgba(255,255,255,0.22);}',
      '.ae-rec-masthead.is-hero .ae-rec-progress-fill{background:linear-gradient(90deg,#34d399 0%,#e5b863 100%);}',
      '.ae-rec-audio-pill{min-height:44px;padding:0 13px;border-radius:999px;border:1.5px solid var(--border-strong,var(--mz-border));background:var(--surface,var(--mz-card));color:var(--text,var(--mz-text));font-size:0.81rem;font-weight:600;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;white-space:nowrap;touch-action:manipulation;transition:background-color 0.15s ease,border-color 0.15s ease,color 0.15s ease;}',
      '.ae-rec-audio-pill:hover{border-color:var(--accent,var(--mz-gold));color:var(--accent,var(--mz-gold));}',
      '.ae-rec-audio-pill.is-playing{background:var(--mz-gold);border-color:var(--mz-gold);color:var(--accent-text,#fff);}',
      '.ae-rec-grade-pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:var(--emerald-soft,rgba(12,74,56,0.12));color:var(--mz-emerald);font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.03em;white-space:nowrap;line-height:1.35;}',
      '[data-theme="dark-luxury"] .ae-rec-grade-pill{color:#8CE5C4;}',
      '.ae-rec-grade-pill.ae-ur{text-transform:none;letter-spacing:0;font-size:0.96rem;line-height:1.7;padding:1px 10px;}',
      '.ae-rec-target-pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:var(--accent-soft,rgba(184,138,54,0.16));color:var(--mz-gold);font-size:0.76rem;font-weight:700;white-space:nowrap;}',
      '.ae-rec-back-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;}',
      '.ae-rec-count-pill{display:inline-flex;align-items:center;padding:4px 11px;border-radius:999px;background:var(--accent-soft,rgba(184,138,54,0.14));color:var(--mz-gold);font-size:0.78rem;font-weight:700;white-space:nowrap;}',
      '.ae-mz-hub-grid{display:grid;grid-template-columns:1fr;gap:12px;margin-top:4px;}',
      '@media (min-width:640px){.ae-mz-hub-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;}}',
      '.ae-mz-hub-card{width:100%;padding:15px 14px;border-radius:18px;border:1px solid var(--mz-border);background:var(--mz-card);color:var(--mz-text);display:flex;align-items:flex-start;gap:12px;text-align:start;cursor:pointer;box-shadow:var(--shadow-card,var(--mz-shadow));transition:transform 0.14s ease,border-color 0.16s ease,box-shadow 0.16s ease;}',
      '.ae-mz-hub-card:hover{border-color:var(--mz-gold);transform:translateY(-1px);box-shadow:var(--shadow-md,0 8px 22px rgba(48,32,6,0.1));}',
      '.ae-mz-hub-card:active{transform:scale(0.99);}',
      '.ae-mz-hub-copy{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:4px;}',
      '.ae-mz-hub-title{font-weight:700;font-size:0.98rem;color:var(--mz-text);line-height:1.34;overflow-wrap:break-word;}',
      '.ae-mz-hub-title.ae-ur{font-size:1.22rem;line-height:1.9;}',
      '.ae-mz-hub-desc{font-size:0.82rem;color:var(--mz-muted);line-height:1.48;overflow-wrap:break-word;}',
      '.ae-mz-hub-desc.ae-ur{font-size:1.05rem;line-height:1.9;color:var(--mz-muted);}',
      '.ae-mz-hub-chev{flex:0 0 auto;color:var(--mz-muted);align-self:center;display:inline-flex;}',
      '[dir="rtl"] .ae-mz-hub-chev{transform:rotate(180deg);}',
      '.ae-mz-name-meaning{font-size:0.8rem;color:var(--mz-muted);line-height:1.38;overflow-wrap:break-word;}',
      '.ae-mz-name-meaning.ae-ur{font-family:"Jameel Noori Nastaleeq",serif !important;font-size:1.15rem !important;line-height:1.9 !important;font-weight:400 !important;color:var(--mz-text);padding:2px 0;}',
      '.ae-mz-sheet-cta{width:100%;min-height:48px;padding:10px 14px;border-radius:14px;border:1.5px solid var(--mz-emerald);background:var(--emerald-soft,rgba(12,74,56,0.1));color:var(--mz-emerald);font-weight:700;font-size:0.9rem;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;text-align:start;margin-bottom:6px;}',
      '[data-theme="dark-luxury"] .ae-mz-sheet-cta{color:#8CE5C4;border-color:rgba(140,229,196,0.42);background:rgba(16,185,129,0.14);}',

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
      '.ae-mz-name-card{min-height:126px;padding:14px 10px;border-radius:16px;border:1px solid var(--mz-border);background:var(--mz-card);color:var(--mz-text);text-align:center;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;}',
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

      /* Desktop Split Studio: Smart Tasbeeh */
      '.ae-mz-tb-deck{width:100%;display:flex;flex-direction:column;gap:10px;}',
      '.ae-mz-tb-ring-col,.ae-mz-tb-info-col{display:contents;}',
      '.ae-mz-tb-kbd-hint{display:none;}',
      '@media (min-width:960px){' +
        '.ae-mz-tb-deck{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:18px;align-items:start;}' +
        '.ae-mz-tb-ring-col{display:flex;flex-direction:column;gap:12px;min-width:0;position:sticky;top:calc(var(--topbar-h,56px) + 18px);max-height:calc(100dvh - var(--topbar-h,56px) - 32px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;order:1;}' +
        '.ae-mz-tb-info-col{display:flex;flex-direction:column;gap:12px;min-width:0;order:2;}' +
        '.ae-mz-bead-btn{width:300px;height:300px;}' +
        '.ae-mz-tb-kbd-hint{display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:0.76rem;color:var(--mz-muted);}' +
        '.ae-mz-tb-kbd-hint kbd{padding:2px 7px;border-radius:6px;border:1px solid var(--mz-border);background:var(--mz-card-2);font-family:ui-monospace,monospace;font-size:0.72rem;color:var(--mz-text);}' +
      '}',
      /* Mashaikh Access Gating, Gold Badges & Warm Amber Ijazat Advisory */
      '.ae-mz-mashaikh-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(184,138,54,0.16);color:#9A6B19;border:1px solid rgba(229,184,99,0.52);font-size:0.68rem;font-weight:700;letter-spacing:0.02em;white-space:nowrap;vertical-align:middle;}',
      '[data-theme="dark-luxury"] .ae-mz-mashaikh-badge{background:rgba(229,184,99,0.18);color:#FCE3A0;border-color:rgba(229,184,99,0.48);}',
      '.ae-mz-mashaikh-badge.ae-ur{font-size:0.86rem;line-height:1.9;padding:1px 9px;}',
      '.ae-mz-tab .ae-mz-mashaikh-badge{margin-inline-start:6px;}',
      '.ae-mz-tab.active .ae-mz-mashaikh-badge{background:rgba(255,255,255,0.18);color:#FCE3A0;border-color:rgba(252,227,160,0.45);}',
      '.ae-mz-mashaikh-gate{background:var(--mz-card);border:1.5px solid rgba(229,184,99,0.55);border-radius:20px;padding:26px 18px;text-align:center;box-shadow:var(--mz-shadow);margin-bottom:14px;}',
      '.ae-mz-mashaikh-gate-ico{width:56px;height:56px;border-radius:18px;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(229,184,99,0.22),rgba(12,74,56,0.14));color:var(--mz-gold);border:1px solid rgba(229,184,99,0.48);}',
      '.ae-mz-warning-card{display:flex;align-items:flex-start;gap:12px;padding:14px 15px;border-radius:16px;margin-bottom:14px;background:linear-gradient(135deg,rgba(245,158,11,0.13),rgba(217,119,6,0.06));border:1.5px solid rgba(217,119,6,0.46);border-inline-start:4px solid #D97706;color:var(--mz-text);box-shadow:0 4px 14px rgba(180,83,9,0.08);}',
      '[data-theme="dark-luxury"] .ae-mz-warning-card{background:linear-gradient(135deg,rgba(245,158,11,0.18),rgba(180,83,9,0.10));border-color:rgba(251,191,36,0.42);border-inline-start-color:#F59E0B;}',
      '.ae-mz-warning-ico{flex:0 0 36px;width:36px;height:36px;border-radius:11px;background:rgba(217,119,6,0.16);color:#B45309;display:flex;align-items:center;justify-content:center;margin-top:1px;}',
      '[data-theme="dark-luxury"] .ae-mz-warning-ico{background:rgba(251,191,36,0.2);color:#FCD34D;}',
      '.ae-mz-warning-title{font-size:0.84rem;font-weight:800;color:#92400E;margin:0 0 4px;letter-spacing:0.01em;}',
      '[data-theme="dark-luxury"] .ae-mz-warning-title{color:#FDE68A;}',
      '.ae-mz-warning-title.ae-ur{font-size:1.08rem;line-height:1.9;}',
      '.ae-mz-warning-body{font-size:0.86rem;line-height:1.58;margin:0;color:var(--mz-text);}',
      '.ae-mz-warning-body.ae-ur{font-size:1.12rem;line-height:2.05;direction:rtl;text-align:right;}',

      /* Right Column Card 2: Today's Muraqabah Card & Animated Torso Overlay */
      '.ae-mz-sabaq-pill-tag{display:inline-flex;align-items:center;padding:1px 8px;border-radius:999px;background:var(--accent-soft,rgba(184,138,54,0.16));color:var(--mz-gold);border:1px solid rgba(229,184,99,0.34);font-size:0.7rem;font-weight:700;max-width:100%;overflow-wrap:anywhere;}',
      '.ae-mz-session-tag.is-early{background:rgba(217,119,6,0.14);color:#B45309;}',
      '[data-theme="dark-luxury"] .ae-mz-session-tag.is-early{background:rgba(251,191,36,0.18);color:#FCD34D;}',
      '.ae-mz-today-card{background:var(--mz-card);border:1px solid var(--mz-border);border-radius:20px;padding:15px 16px;margin-bottom:0;box-shadow:var(--shadow-card,var(--mz-shadow));}',
      '.ae-mz-today-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;}',
      '.ae-mz-today-head-left{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;}',
      '.ae-mz-today-title{margin:0;font-size:0.94rem;font-weight:700;color:var(--mz-text);}',
      '.ae-mz-today-title.ae-ur{font-size:1.14rem;line-height:1.9;}',
      '.ae-mz-today-total-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;background:var(--emerald-soft,rgba(12,74,56,0.12));color:var(--mz-emerald);font-size:0.77rem;font-weight:800;font-variant-numeric:tabular-nums;}',
      '[data-theme="dark-luxury"] .ae-mz-today-total-pill{color:#FCE3A0;background:rgba(229,184,99,0.16);}',
      '.ae-mz-report-open-link{border:none;background:transparent;padding:4px 4px;color:var(--mz-emerald);font-size:0.79rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:2px;min-height:32px;white-space:nowrap;flex-shrink:0;border-radius:8px;}',
      '.ae-mz-report-open-link:hover{background:var(--emerald-soft,rgba(12,74,56,0.08));}',
      '[data-theme="dark-luxury"] .ae-mz-report-open-link{color:#8CE5C4;}',
      '.ae-mz-report-open-link.ae-ur{font-size:0.98rem;line-height:1.9;}',
      '.ae-mz-today-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:13px;background:var(--mz-card-2);border:1px solid var(--mz-border);margin-bottom:7px;}',
      '.ae-mz-today-row:last-child{margin-bottom:0;}',
      '.ae-mz-today-dot{width:10px;height:10px;border-radius:50%;flex:0 0 10px;margin-top:4px;}',
      '.ae-mz-today-empty{margin:0;padding:12px 10px;border-radius:12px;background:var(--mz-card-2);color:var(--mz-muted);font-size:0.82rem;line-height:1.5;text-align:center;}',
      '.ae-mz-today-empty.ae-ur{font-size:1rem;line-height:1.9;}',
      '.ae-mz-del-icon-btn{min-width:44px;min-height:44px;padding:4px;border-radius:8px;border:none;background:transparent;color:var(--mz-muted);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:color 0.15s ease,background 0.15s ease;}',
      '.ae-mz-del-icon-btn:hover{color:var(--danger,#9f1239);background:rgba(159,18,57,0.08);}',
      '.ae-mz-lataif-svg-overlay{position:absolute;top:0;right:0;bottom:0;left:0;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;}',
      '@keyframes aeMzNafiFlow{0%{stroke-dashoffset:48;}100%{stroke-dashoffset:0;}}',
      '.ae-mz-nafi-flow{stroke-dasharray:7 5;animation:aeMzNafiFlow 2.1s linear infinite;}',
      '.ae-mz-dhikr-sep{display:inline-block;margin:0 0.45em;color:var(--mz-gold);opacity:0.85;font-family:system-ui,sans-serif;font-size:0.65em;vertical-align:middle;}',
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
      '.ae-mz-card-pill.ae-ur{font-size:0.96rem;line-height:1.9;}',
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

      '@media print{body.aemz-printing *{visibility:hidden !important;}body.aemz-printing #ae-mz-print-area,body.aemz-printing #ae-mz-print-area *{visibility:visible !important;}body.aemz-printing #ae-mz-print-area{position:fixed;inset:0;width:100%;padding:18mm;background:#fff !important;color:#000 !important;z-index:99999;}}'
    ].join('\n');

    var st = document.createElement('style');
    st.id = 'ae-mz-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ------------------------------------------------------------------------
     Shared UI Builders (Week Strip, Mashaikh Gate, Ijazat Advisory, Topic Cards)
     ------------------------------------------------------------------------ */
  function buildMashaikhBadgeHTML() {
    return '<span class="ae-mz-mashaikh-badge' + (isUr() ? ' ae-ur' : '') + '">' +
      esc(L('Mashaikh Advanced', 'مشائخ خصوصی')) +
    '</span>';
  }

  function buildMashaikhGateHTML(opts) {
    var o = opts || {};
    var itemNameEn = o.itemEn || "Dua-e-Saifi & Khatm-e-Jami' Khwajagan";
    var itemNameUr = o.itemUr || 'دعائے سیفی اور ختمِ جمیع خواجگان';
    return '<section class="ae-mz-mashaikh-gate" role="region" aria-label="' + esc(L('Advanced Wazaaif (Mashaikh Access)', 'خصوصی وظائف (مشائخ رسائی)')) + '">' +
      '<div class="ae-mz-mashaikh-gate-ico" aria-hidden="true">' + SVG.lock + '</div>' +
      '<div style="margin-bottom:8px;">' + buildMashaikhBadgeHTML() + '</div>' +
      '<h3 style="margin:0 0 8px;font-size:1.12rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
        esc(L('Advanced Wazaaif (Mashaikh Access)', 'خصوصی وظائف (مشائخ رسائی)')) +
      '</h3>' +
      '<p style="margin:0 auto 14px;max-width:490px;font-size:0.88rem;line-height:1.6;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
        esc(L(
          itemNameEn + " are specialized classical wazaaif reserved for Mashaikh and authorised access (Ijazat). If you have authorised access, unlock Mashaikh Access in Advanced Settings.",
          itemNameUr + ' مخصوص روحانی اور جلالی وظائف ہیں جو مشائخ اور مجاز حضرات (اجازتِ شیخ) کے لیے مختص ہیں۔ اگر آپ کے پاس مجاز رسائی ہے تو ایڈوانسڈ ترتیبات میں مشائخ رسائی فعال کریں۔'
        )) +
      '</p>' +
      '<div class="ae-mz-btn-row" style="justify-content:center;">' +
        '<button type="button" class="ae-mz-btn ae-mz-btn-gold" data-open-mashaikh-settings="1">' +
          SVG.lock + ' <span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Open Mashaikh Access Settings', 'مشائخ رسائی کی ترتیبات کھولیں')) + '</span>' +
        '</button>' +
      '</div>' +
    '</section>';
  }

  function bindMashaikhGateActions(scopeEl) {
    if (!scopeEl) return;
    scopeEl.querySelectorAll('[data-open-mashaikh-settings]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        haptic('light');
        if (AE && typeof AE.navigate === 'function') {
          AE.navigate('settings-advanced', { focus: 'mashaikh' });
        }
      });
    });
  }

  function buildTopicWarningHTML(topic) {
    if (!topic) return '';
    var wEn = cleanText(topic.warning_en || '').trim();
    var wUr = cleanText(topic.warning_ur || '').trim();
    if (!wEn && !wUr) return '';
    var bodyText = isUr() ? (wUr || wEn) : (wEn || wUr);
    var bodyIsUr = isUr() ? !!wUr : (!wEn && !!wUr);
    return '<aside class="ae-mz-warning-card" role="note" aria-label="' + esc(L('Ijazat Spiritual Advisory', 'اجازتِ شیخ تنبیہ')) + '">' +
      '<div class="ae-mz-warning-ico" aria-hidden="true">' + SVG.warn + '</div>' +
      '<div style="min-width:0;flex:1;">' +
        '<div class="ae-mz-warning-title' + (isUr() ? ' ae-ur' : '') + '">' +
          esc(L('Ijazat Advisory', 'تنبیہِ ضروری (اجازتِ شیخ)')) +
        '</div>' +
        '<p class="ae-mz-warning-body' + (bodyIsUr ? ' ae-ur' : '') + '">' +
          esc(bodyText) +
        '</p>' +
      '</div>' +
    '</aside>';
  }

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

  function padStep(n) {
    var num = parseInt(n, 10) || 1;
    return num < 10 ? ('0' + num) : String(num);
  }

  function maybeAutoAdvanceCard(cardEl) {
    var rec = global.AERecitation;
    if (!cardEl || !rec || typeof rec.resolveLayers !== 'function') return;
    if (!rec.resolveLayers().autoAdvance) return;
    var next = cardEl.nextElementSibling;
    while (next && (!next.classList || !next.classList.contains('ae-rec-card'))) {
      next = next.nextElementSibling;
    }
    if (next && typeof next.scrollIntoView === 'function') {
      setTimeout(function () {
        try { next.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
      }, 280);
    }
  }

  function syncTasbeehReturnTarget() {
    var st = ensureState();
    var z = st.zikr;
    var m = st.mamulat;
    if (z.presetId !== 'custom' || !z.returnSync || !z.returnSync.key) return;
    var rs = z.returnSync;
    var target = Math.max(1, Number(rs.target) || Number(z.customTarget) || 1);
    var val = Math.max(0, Math.min(target, Number(z.count) || 0));
    if (rs.kind === 'khatm') {
      m.khatmCounts[rs.key] = val;
      m.khatmChecks[rs.key] = val >= target;
    } else if (rs.kind === 'awrad') {
      m.awradCounts[rs.key] = val;
      m.awradChecks[rs.key] = val >= target;
      var visAwradSync = mzOrder(DAILY_AWRAD, 'fid');
      if (visAwradSync.length && visAwradSync.every(function (x) { return !!m.awradChecks[x.id]; })) {
        m.todayDone.tasbiyat = true;
        m.history[todayKey()] = Object.assign({}, m.todayDone);
      }
    } else if (rs.kind === 'azkar' || rs.kind === 'topic') {
      z.azkarDone[rs.key] = val;
    }
  }

  function resolveTopicCardHeader(v, stepNum) {
    var rec = global.AERecitation;
    var rawTitle = cleanText((v && v.title) || '');
    var rawSurah = cleanText((v && v.surah_name) || '');
    var rawAyah = cleanText((v && v.ayah_display) || '');

    var isCitation = /\b(?:Sahih|Sunan|Tirmidhi|Bukhari|Muslim|Dawud|Majah|Nasa['\u2019]?i|Musnad|Mishkat|Hisn|Tabarani|Bayhaqi|Hakim|Hibban|Adab|Hanafi|Classical|Niyyat|Sharh|Mufrad)\b/i.test(rawSurah);
    var isGenericTag = /^(?:Khatm(?:\s*\d+)?|Opening|Manzil|Shajrah|Munjiyat|Hizb-ul-Bahr|Dua Ganjul Arsh|Part\s*\d+)\s*[\u2022\u00b7\-]/i.test(rawTitle) && !/:\s*\S/.test(rawTitle);

    var useTitlePrimary = false;
    if (rawTitle && !rawSurah) {
      useTitlePrimary = true;
    } else if (rawTitle && rawSurah) {
      if (isCitation) {
        useTitlePrimary = true;
      } else if (!isGenericTag && rawTitle.length > rawSurah.length) {
        useTitlePrimary = true;
      }
    }

    var primaryRaw = useTitlePrimary ? rawTitle : (rawSurah || rawTitle || ('#' + stepNum));
    var subCandidates = [];
    if (useTitlePrimary) {
      if (rawSurah) subCandidates.push(rawSurah);
      if (rawAyah && !(rawSurah && /^(?:Dua|Step|Line|Part)\s*\d+$/i.test(rawAyah))) {
        subCandidates.push(rawAyah);
      }
    } else {
      if (rawAyah) subCandidates.push(rawAyah);
    }

    var primary = primaryRaw;
    if (rec && typeof rec.stripLeadingStepNumber === 'function') {
      primary = rec.stripLeadingStepNumber(primary);
    }
    if (rec && typeof rec.cleanHeaderText === 'function') {
      primary = rec.cleanHeaderText(primary);
    }
    if (!primary) primary = cleanText(primaryRaw) || ('#' + stepNum);

    var subParts = [];
    for (var i = 0; i < subCandidates.length; i++) {
      var cand = subCandidates[i];
      if (!cand) continue;
      if (rec && typeof rec.cleanSubtitleText === 'function') {
        cand = rec.cleanSubtitleText(cand, primary, stepNum);
      } else {
        cand = cleanText(cand);
      }
      if (cand && subParts.indexOf(cand) === -1) subParts.push(cand);
    }

    var extraMeta = cleanText((v && (v.posture || v.stage)) || '');
    if (extraMeta) {
      if (rec && typeof rec.cleanSubtitleText === 'function') {
        extraMeta = rec.cleanSubtitleText(extraMeta, primary, stepNum);
      }
      if (extraMeta && subParts.indexOf(extraMeta) === -1) subParts.push(extraMeta);
    }

    return {
      title: primary,
      subtitle: subParts.join(' · ')
    };
  }

  function buildTopicPlayAllButtonHTML(topic, slug) {
    var playable = getPlayableTopicEntries(topic, slug);
    if (!playable.length) return '';
    var isSeqHere = seqState.active && seqState.items.length && seqState.items[0].key.indexOf(slug + '_') === 0;
    return '<button type="button" class="ae-rec-tb-btn ' + (isSeqHere ? 'is-active' : 'is-primary') + '" data-topic-playall="' + esc(slug) + '">' +
      (isSeqHere ? SVG.stop : SVG.play) +
      '<span>' + esc(isSeqHere
        ? L('Stop (' + (seqState.index + 1) + '/' + seqState.items.length + ')', 'روکیں (' + (seqState.index + 1) + '/' + seqState.items.length + ')')
        : L('Play All (' + playable.length + ')', 'سب سنیں (' + playable.length + ')')) +
      '</span>' +
    '</button>';
  }

  function buildTopicControlsHTML(topic, slug) {
    var rec = global.AERecitation;
    return '<div class="ae-rec-toolbar">' +
      buildTopicPlayAllButtonHTML(topic, slug) +
      (rec && typeof rec.buildToolbarControlsHTML === 'function' ? rec.buildToolbarControlsHTML() : '') +
    '</div>';
  }

  function getKhatmStepTarget(v, slug, idx) {
    if (v && v.repeat && Number(v.repeat) > 0) return Number(v.repeat);
    if (slug === 'khatmat-sharifah') {
      var origI = (v && v.index != null) ? Number(v.index) : idx;
      return origI === 0 ? 11 : 100;
    }
    return 1;
  }

  function getTopicCounterStats(topic, slug, isKhatm) {
    var verses = (topic && Array.isArray(topic.verses)) ? topic.verses : [];
    var st = ensureState();
    var m = st.mamulat;
    var z = st.zikr;
    var done = 0;
    var total = 0;
    for (var i = 0; i < verses.length; i++) {
      var v = verses[i];
      var origIdx = (v.index != null ? v.index : i);
      if (isKhatm) {
        total += 1;
        var vKey = slug + '_' + origIdx;
        var rep = getKhatmStepTarget(v, slug, i);
        var cur = (typeof m.khatmCounts[vKey] === 'number')
          ? m.khatmCounts[vKey]
          : (m.khatmChecks[vKey] ? rep : 0);
        if (cur >= rep || m.khatmChecks[vKey]) done += 1;
      } else if (v && Number(v.repeat) > 1) {
        total += 1;
        var tRep = Number(v.repeat);
        var storeKey = 'topic_' + slug + '_' + origIdx;
        if ((Number(z.azkarDone[storeKey]) || 0) >= tRep) done += 1;
      }
    }
    return { done: done, total: total };
  }

  function syncTopicAudioDOM(scopeEl, topic, slug) {
    if (!scopeEl) return;
    var activeSeqKey = (seqState.active && seqState.items[seqState.index]) ? seqState.items[seqState.index].key : '';
    var cards = scopeEl.querySelectorAll('[data-topic-item]');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var key = card.getAttribute('data-topic-item') || '';
      var pBtn = card.querySelector('[data-play-verse]');
      var url = pBtn ? (pBtn.getAttribute('data-play-url') || '') : '';
      var playing = (activeSeqKey && activeSeqKey === key) || (url && isAudioPlayingUrl(url));
      card.classList.toggle('is-playing', !!playing);
      if (pBtn) {
        pBtn.classList.toggle('is-playing', !!playing);
        pBtn.setAttribute('aria-label', playing ? L('Stop audio', 'آواز بند کریں') : L('Listen', 'سنیں'));
        pBtn.innerHTML = (playing ? SVG.stop : SVG.play) + '<span>' + esc(playing ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span>';
      }
    }
    var playAllBtn = scopeEl.querySelector('[data-topic-playall="' + slug + '"]');
    if (playAllBtn && topic) {
      var playable = getPlayableTopicEntries(topic, slug);
      var isSeqHere = seqState.active && seqState.items.length && seqState.items[0].key.indexOf(slug + '_') === 0;
      playAllBtn.classList.toggle('is-active', !!isSeqHere);
      playAllBtn.classList.toggle('is-primary', !isSeqHere);
      playAllBtn.innerHTML = (isSeqHere ? SVG.stop : SVG.play) +
        '<span>' + esc(isSeqHere
          ? L('Stop (' + (seqState.index + 1) + '/' + seqState.items.length + ')', 'روکیں (' + (seqState.index + 1) + '/' + seqState.items.length + ')')
          : L('Play All (' + playable.length + ')', 'سب سنیں (' + playable.length + ')')) +
        '</span>';
    }
  }

  function buildTopicCardsHTML(topic, slug, options) {
    var opts = options || {};
    var rec = global.AERecitation;
    var verses = (topic && Array.isArray(topic.verses)) ? topic.verses : [];
    var st = ensureState();
    var m = st.mamulat;
    var z = st.zikr;
    var checks = m.khatmChecks || {};
    var khatmCounts = m.khatmCounts || {};
    var rawFilter = String(opts.filter || '').trim().slice(0, 200);
    var filter = rawFilter.toLowerCase();
    var eng = global.AESearchEngine;
    var hasSmart = !!(eng && typeof eng.matchesSmartOffline === 'function');
    var activeSeqKey = (seqState.active && seqState.items[seqState.index]) ? seqState.items[seqState.index].key : '';
    var isKhatm = !!opts.inlineCounter;

    var indexed = [];
    for (var i = 0; i < verses.length; i++) {
      var item = verses[i];
      if (rawFilter) {
        var hayRaw = [item.title, item.surah_name, item.arabic, item.translation_en, item.english, item.translation_ur, item.urdu, item.transliteration, item.note, item.tafseer, item.virtue].join(' ');
        var okMatch = hasSmart ? eng.matchesSmartOffline(hayRaw, rawFilter) : (hayRaw.toLowerCase().indexOf(filter) !== -1);
        if (!okMatch) continue;
      }
      indexed.push({ v: item, arrIdx: i });
    }

    if (!indexed.length) {
      return '<div class="ae-rec-card"><p class="ae-mz-en" style="margin:0;text-align:center;color:var(--mz-muted);">' + esc(L('No matching entries found.', 'کوئی مطابق نتیجہ نہیں ملا۔')) + '</p></div>';
    }

    return indexed.map(function (entry) {
      var v = entry.v;
      var arrIdx = entry.arrIdx;
      var stepNum = arrIdx + 1;
      var stepLbl = padStep(stepNum);
      var origIdx = (v.index != null ? v.index : arrIdx);
      var vKey = slug + '_' + origIdx;
      var storeKey = isKhatm ? vKey : ('topic_' + slug + '_' + origIdx);
      var storeKind = isKhatm ? 'khatm' : 'topic';

      var rep = isKhatm
        ? getKhatmStepTarget(v, slug, arrIdx)
        : (v.repeat && Number(v.repeat) > 1 ? Number(v.repeat) : 0);

      var enableCounter = !opts.readOnly && (isKhatm || rep > 1);
      var isChecklist = isKhatm && rep <= 1;

      var cur = 0;
      if (isKhatm) {
        if (typeof khatmCounts[vKey] === 'number') {
          cur = Math.max(0, Math.min(rep, khatmCounts[vKey]));
        } else if (checks[vKey]) {
          cur = rep;
        }
      } else if (enableCounter) {
        cur = Math.max(0, Math.min(rep, Number(z.azkarDone[storeKey]) || 0));
      }
      var isDone = enableCounter && (cur >= rep);

      var hdr = resolveTopicCardHeader(v, stepNum);
      var isUrduVerse = v.lang === 'ur';
      var enTxt = cleanText(v.translation_en || v.english || '');
      var urTxt = cleanText(v.translation_ur || v.urdu || '');
      var trTxt = cleanText(v.transliteration || '');

      var audioUrl = resolveLocalAudio(v.arabic, v.audio_url, v.audio_fallback);
      var playingThis = (activeSeqKey === vKey) || isAudioPlayingUrl(audioUrl);

      var audioBtnHTML = audioUrl
        ? '<button type="button" class="ae-rec-audio-pill' + (playingThis ? ' is-playing' : '') + '" data-play-verse="' + esc(vKey) + '" data-play-url="' + esc(audioUrl) + '" aria-label="' + esc(playingThis ? L('Stop audio', 'آواز بند کریں') : L('Listen', 'سنیں')) + '">' +
            (playingThis ? SVG.stop : SVG.play) +
            '<span>' + esc(playingThis ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span>' +
          '</button>'
        : '';

      var medallionHTML = opts.showCheckbox
        ? '<button type="button" class="ae-rec-medallion is-interactive' + (isDone ? ' is-done' : '') + '" data-khatm-check="' + esc(vKey) + '" data-rec-step-label="' + stepLbl + '" aria-pressed="' + (isDone ? 'true' : 'false') + '" aria-label="' + esc(L('Toggle step ' + stepNum + ' complete', 'مرحلہ ' + stepNum + ' مکمل کریں')) + '">' +
            (isDone ? SVG.check : stepLbl) +
          '</button>'
        : '<span class="ae-rec-medallion' + (isDone ? ' is-done' : '') + '" data-rec-step-label="' + stepLbl + '">' +
            (isDone ? SVG.check : stepLbl) +
          '</span>';

      var layersHTML = (rec && typeof rec.renderLayersHTML === 'function')
        ? rec.renderLayersHTML({ tr: trTxt, en: enTxt, ur: urTxt, repeat: rep || 1 })
        : '';

      var disclosureHTML = (rec && typeof rec.renderScholarlyDisclosureHTML === 'function')
        ? rec.renderScholarlyDisclosureHTML({
            tafseer: cleanText(v.tafseer || ''),
            virtue: cleanText(v.virtue || ''),
            note: cleanText(v.note || ''),
            titleClean: hdr.title
          })
        : '';

      var dockHTML = (rec && typeof rec.renderCounterDockHTML === 'function')
        ? rec.renderCounterDockHTML({
            key: vKey,
            cur: cur,
            max: enableCounter ? rep : 0,
            checklist: isChecklist,
            showTasbeeh: enableCounter && rep >= 33,
            tasbeehAttrs: 'data-open-tasbeeh-custom="' + esc(vKey) + '" data-tasbeeh-max="' + rep + '" data-tasbeeh-kind="' + storeKind + '"',
            audioBtnHTML: audioBtnHTML,
            extraAttrs: 'data-store-kind="' + storeKind + '" data-store-key="' + esc(storeKey) + '"'
          })
        : '';

      var titleIsUr = /[\u0600-\u06FF]/.test(hdr.title) && !/[A-Za-z]{3,}/.test(hdr.title);
      var subIsUr = hdr.subtitle && /[\u0600-\u06FF]/.test(hdr.subtitle) && !/[A-Za-z]{3,}/.test(hdr.subtitle);

      return '<article class="ae-rec-card' + (isDone ? ' is-done' : '') + (playingThis ? ' is-playing' : '') + '" data-topic-item="' + esc(vKey) + '" data-rec-key="' + esc(vKey) + '">' +
        '<div class="ae-rec-card-head">' +
          medallionHTML +
          '<div class="ae-rec-card-titles">' +
            '<h3 class="ae-rec-card-title' + (titleIsUr ? ' ae-ur' : '') + '">' + formatHonorificBdi(hdr.title) + '</h3>' +
            (hdr.subtitle ? '<p class="ae-rec-card-sub' + (subIsUr ? ' ae-ur' : '') + '">' + formatHonorificBdi(hdr.subtitle) + '</p>' : '') +
          '</div>' +
          '<div class="ae-rec-card-actions">' +
            (rep > 1 && !enableCounter ? '<span class="ae-rec-target-pill">' + rep + 'x</span>' : '') +
            '<button type="button" class="ae-rec-icon-btn" data-copy-verse="' + esc(vKey) + '" aria-label="' + esc(L('Copy text', 'کاپی کریں')) + '" title="' + esc(L('Copy text', 'کاپی کریں')) + '">' + SVG.copy + '</button>' +
          '</div>' +
        '</div>' +

        (v.arabic
          ? (isUrduVerse
              ? '<div class="ae-rec-ar-well ae-rec-ur-well ae-ur" dir="rtl" lang="ur">' + esc(v.arabic) + '</div>'
              : '<div class="ae-rec-ar-well ae-ar" dir="rtl" lang="ar">' + esc(v.arabic) + '</div>')
          : '') +

        layersHTML +
        disclosureHTML +
        dockHTML +
      '</article>';
    }).join('');
  }

  function bindTopicCardActions(container, topic, slug, onCheckChange, onAudioUIUpdate, options) {
    if (!container) return;
    var opts = options || {};
    var isKhatm = !!opts.inlineCounter;
    var verses = (topic && Array.isArray(topic.verses)) ? topic.verses : [];
    var byKey = {};
    var metaByKey = {};
    verses.forEach(function (v, idx) {
      var origIdx = (v.index != null ? v.index : idx);
      var vKey = slug + '_' + origIdx;
      var rep = isKhatm ? getKhatmStepTarget(v, slug, idx) : (v.repeat && Number(v.repeat) > 1 ? Number(v.repeat) : 1);
      byKey[vKey] = v;
      metaByKey[vKey] = {
        v: v,
        arrIdx: idx,
        origIdx: origIdx,
        rep: rep,
        storeKey: isKhatm ? vKey : ('topic_' + slug + '_' + origIdx),
        storeKind: isKhatm ? 'khatm' : 'topic',
        hdr: resolveTopicCardHeader(v, idx + 1)
      };
    });

    if (container.__aeTopicClickHandler) {
      container.removeEventListener('click', container.__aeTopicClickHandler);
    }

    function applyStepValue(cardEl, info, nextCur, feedbackKind, autoAdv) {
      var rec = global.AERecitation;
      var st = ensureState();
      var clamped = Math.max(0, Math.min(info.rep, nextCur));
      var nowDone = clamped >= info.rep;

      if (info.storeKind === 'khatm') {
        st.mamulat.khatmCounts[info.storeKey] = clamped;
        st.mamulat.khatmChecks[info.storeKey] = nowDone;
      } else {
        st.zikr.azkarDone[info.storeKey] = clamped;
      }
      saveState();

      if (rec && typeof rec.patchCounterDock === 'function') {
        rec.patchCounterDock(cardEl, clamped, info.rep);
      }
      if (cardEl) {
        var medBtn = cardEl.querySelector('button.ae-rec-medallion');
        if (medBtn) medBtn.setAttribute('aria-pressed', nowDone ? 'true' : 'false');
      }
      if (rec && typeof rec.playFeedback === 'function') {
        rec.playFeedback(feedbackKind || (nowDone ? 'complete' : 'tap'));
      } else {
        haptic(nowDone ? 'success' : 'light');
      }
      if (autoAdv && nowDone) {
        maybeAutoAdvanceCard(cardEl);
      }
      if (onCheckChange) onCheckChange(false);
    }

    function onClick(ev) {
      var recBtn = ev.target.closest('[data-rec-cnt-action]');
      if (recBtn) {
        var act = recBtn.getAttribute('data-rec-cnt-action');
        var vKey = recBtn.getAttribute('data-rec-cnt-key');
        var info = metaByKey[vKey];
        if (!info) return;
        var cardEl = recBtn.closest('.ae-rec-card');
        var st = ensureState();
        var cur = 0;
        if (info.storeKind === 'khatm') {
          cur = (typeof st.mamulat.khatmCounts[info.storeKey] === 'number')
            ? st.mamulat.khatmCounts[info.storeKey]
            : (st.mamulat.khatmChecks[info.storeKey] ? info.rep : 0);
        } else {
          cur = Number(st.zikr.azkarDone[info.storeKey]) || 0;
        }

        if (act === 'tasbeeh') {
          var z = st.zikr;
          z.presetId = 'custom';
          z.customTitle = info.hdr.title || 'Wazifa';
          z.customArabic = info.v.arabic || '';
          z.customTarget = info.rep;
          z.target = info.rep;
          z.count = Math.max(0, Math.min(info.rep, cur));
          z.returnSync = {
            kind: info.storeKind,
            key: info.storeKey,
            target: info.rep,
            slug: slug
          };
          saveState();
          AE.navigate('zikr-tasbeeh');
          return;
        }
        if (act === 'inc') {
          if (cur >= info.rep) return; /* Completed bar never wipes progress on tap */
          var incNext = Math.min(info.rep, cur + 1);
          applyStepValue(cardEl, info, incNext, incNext >= info.rep ? 'complete' : 'tap', true);
          return;
        }
        if (act === 'plus10') {
          if (cur >= info.rep) return;
          var p10Next = Math.min(info.rep, cur + 10);
          applyStepValue(cardEl, info, p10Next, p10Next >= info.rep ? 'complete' : 'tap', true);
          return;
        }
        if (act === 'dec') {
          if (cur <= 0) return;
          applyStepValue(cardEl, info, Math.max(0, cur - 1), 'undo', false);
          return;
        }
        if (act === 'reset') {
          if (cur <= 0) return;
          applyStepValue(cardEl, info, 0, 'reset', false);
          return;
        }
        if (act === 'toggle') {
          var wasDone = cur >= info.rep;
          applyStepValue(cardEl, info, wasDone ? 0 : info.rep, wasDone ? 'undo' : 'complete', !wasDone);
          return;
        }
        return;
      }

      var chk = ev.target.closest('[data-khatm-check]');
      if (chk) {
        var key = chk.getAttribute('data-khatm-check');
        var kInfo = metaByKey[key];
        if (!kInfo) return;
        var kCard = chk.closest('.ae-rec-card');
        var st2 = ensureState();
        var kCur = (typeof st2.mamulat.khatmCounts[kInfo.storeKey] === 'number')
          ? st2.mamulat.khatmCounts[kInfo.storeKey]
          : (st2.mamulat.khatmChecks[kInfo.storeKey] ? kInfo.rep : 0);
        var kDone = kCur >= kInfo.rep || !!st2.mamulat.khatmChecks[kInfo.storeKey];
        applyStepValue(kCard, kInfo, kDone ? 0 : kInfo.rep, kDone ? 'undo' : 'complete', !kDone);
        return;
      }

      var playBtn = ev.target.closest('[data-play-verse]');
      if (playBtn) {
        var pKey = playBtn.getAttribute('data-play-verse');
        var pUrl = playBtn.getAttribute('data-play-url');
        var pInfo = metaByKey[pKey];
        var lbl = pInfo ? pInfo.hdr.title : slug;
        toggleAudio(pUrl, lbl);
        if (onAudioUIUpdate) setTimeout(onAudioUIUpdate, 50);
        return;
      }

      var cp = ev.target.closest('[data-copy-verse]');
      if (cp) {
        var cKey = cp.getAttribute('data-copy-verse');
        var cInfo = metaByKey[cKey];
        var v = byKey[cKey];
        if (v) {
          var txt = [cInfo ? cInfo.hdr.title : (v.surah_name || v.title), v.arabic, v.translation_en || v.english, v.translation_ur || v.urdu].filter(Boolean).join('\n\n');
          copyStr(txt, 'Copied to clipboard', 'کاپی ہو گیا');
        }
        return;
      }

      var tb = ev.target.closest('[data-open-tasbeeh-custom]');
      if (tb) {
        var tKey = tb.getAttribute('data-open-tasbeeh-custom');
        var tInfo = metaByKey[tKey];
        if (tInfo) {
          var st3 = ensureState();
          var curT = tInfo.storeKind === 'khatm'
            ? (Number(st3.mamulat.khatmCounts[tInfo.storeKey]) || 0)
            : (Number(st3.zikr.azkarDone[tInfo.storeKey]) || 0);
          var z3 = st3.zikr;
          z3.presetId = 'custom';
          z3.customTitle = tInfo.hdr.title || 'Wazifa';
          z3.customArabic = tInfo.v.arabic || '';
          z3.customTarget = Number(tb.getAttribute('data-tasbeeh-max')) || tInfo.rep || 100;
          z3.target = z3.customTarget;
          z3.count = Math.max(0, Math.min(z3.customTarget, curT));
          z3.returnSync = {
            kind: tInfo.storeKind,
            key: tInfo.storeKey,
            target: z3.customTarget,
            slug: slug
          };
          saveState();
          AE.navigate('zikr-tasbeeh');
        }
      }
    }

    container.__aeTopicClickHandler = onClick;
    container.addEventListener('click', onClick);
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

    var Fm = global.AEFeatures || null;
    var tiles = [
      { fid: 'mamulat_muraqaba', key: 'muraqaba', view: 'mamulat-muraqaba', icon: icon('muraqaba'), tEn: 'Muraqaba', tUr: 'مراقبہ', sEn: 'Silent Contemplation', sUr: 'خاموش حضوری و ذکرِ قلب' },
      { fid: 'mamulat_tasbiyat', key: 'tasbiyat', view: 'mamulat-tasbiyat', icon: icon('tasbiyat'), tEn: 'Tasbiyat', tUr: 'تسبیحات', sEn: 'Awrad & Khatmat', sUr: isMashaikh() ? 'اوراد اور ختمِ خواجگان' : 'اوراد اور ختماتِ شریفہ' },
      { fid: 'mamulat_tilawat', key: 'tilawat', view: 'mamulat-tilawat', icon: icon('tilawat'), tEn: 'Tilawat', tUr: 'تلاوتِ قرآن', sEn: "Daily Qur'an Portion", sUr: 'مسنون و معمول سورتیں' },
      { fid: 'mamulat_wuquf', key: 'wuquf', view: 'mamulat-wuquf', icon: icon('wuquf'), tEn: 'Wuquf-e-Qalbi', tUr: 'وقوفِ قلبی', sEn: 'Heart Awareness', sUr: 'ہر لمحہ دل کی بیداری' },
      { fid: 'mamulat_rabt', key: 'rabt', view: 'mamulat-rabt', icon: icon('rabt'), tEn: 'Rabt-e-Shaikh', tUr: 'ربطِ شیخ', sEn: 'Silsilah & Shajrah', sUr: 'سلسلۂ عالیہ و شجرۂ طیبہ' },
      { fid: 'mamulat_report', key: 'report', view: 'mamulat-report', icon: icon('report'), tEn: 'My Report', tUr: 'میری رپورٹ', sEn: 'Private Report & Log', sUr: 'میری رپورٹ اور روزنامچہ' }
    ];
    if (Fm) {
      tiles = Fm.applyList(tiles, 'fid').map(function (t) {
        return Object.assign({}, t, {
          tEn: Fm.getTitle(t.fid, t.tEn, t.tUr, { lang: 'en' }),
          tUr: Fm.getTitle(t.fid, t.tEn, t.tUr, { lang: 'ur' }),
          sEn: Fm.getSubtitle(t.fid, t.sEn, t.sUr, { lang: 'en' }),
          sUr: Fm.getSubtitle(t.fid, t.sEn, t.sUr, { lang: 'ur' })
        });
      });
    }
    var showMamulatCard = !Fm || Fm.isVisible('mamulat_card');
    var showSulooqAsk = !Fm || Fm.isVisible('sulooq_ask');
    var showSulooqFaqs = !Fm || Fm.isVisible('sulooq_faqs');

    var famBarHtml = (AE.Sulooq && typeof AE.Sulooq.renderMemberSwitcherBar === 'function')
      ? AE.Sulooq.renderMemberSwitcherBar()
      : '';

    root.innerHTML =
      '<div class="ae-mz-wrap">' +
        famBarHtml +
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
              '<h1 class="ae-mz-banner-title' + (isUr() ? ' ae-ur' : '') + '">' +
                esc(L(doneCount + ' of 6 Today · Steady Istiqamah', 'آج ' + doneCount + ' از 6 مکمل · پُرسکون استقامت')) +
              '</h1>' +
              '<p class="ae-mz-banner-sub' + (isUr() ? ' ae-ur' : '') + '">' +
                esc(L('Gentle daily devotion without pressure.', 'بغیر کسی دباؤ کے نرم اور مستقل روحانی معمول۔')) +
              '</p>' +
            '</div>' +
          '</div>' +
          '<div class="ae-mz-banner-foot" style="justify-content:flex-end;">' +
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

        (showMamulatCard
          ? '<button type="button" class="ae-mz-feature-tile" data-nav="mamulat-card"' + (isUr() ? ' dir="rtl"' : '') + '>' +
              '<span class="ae-mz-tile-icon" aria-hidden="true">' + SVG.doc + '</span>' +
              '<div class="ae-mz-feature-copy">' +
                '<div class="ae-mz-feature-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fm ? Fm.getTitle('mamulat_card', "Ma'mulat Card (PDF)", 'معمولات کارڈ (PDF)') : L("Ma'mulat Card (PDF)", 'معمولات کارڈ (PDF)')) + '</div>' +
                '<div class="ae-mz-feature-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fm ? Fm.getSubtitle('mamulat_card', 'Wazaif, Khatmaat & Shajra Tayyiba', 'وظائف، ختمات اور شجرۂ طیبہ') : L('Wazaif, Khatmaat & Shajra Tayyiba', 'وظائف، ختمات اور شجرۂ طیبہ')) + '</div>' +
              '</div>' +
              '<span class="ae-mz-feature-badge">EN · UR</span>' +
              '<span class="ae-mz-feature-chev" aria-hidden="true" style="color:var(--mz-muted);display:inline-flex;">' + SVG.chev + '</span>' +
            '</button>'
          : '') +

        ((showSulooqAsk || showSulooqFaqs)
          ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:14px;">' +
              (showSulooqAsk
                ? '<button type="button" class="ae-mz-feature-tile" style="margin-bottom:0;border-color:var(--mz-emerald);" data-nav="sulooq-ask"' + (isUr() ? ' dir="rtl"' : '') + '>' +
                    '<span class="ae-mz-tile-icon" style="background:var(--emerald-soft);color:var(--mz-emerald);" aria-hidden="true">' + SVG.rabt + '</span>' +
                    '<div class="ae-mz-feature-copy">' +
                      '<div class="ae-mz-feature-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fm ? Fm.getTitle('sulooq_ask', 'Ask a Question (Sulooq Only)', 'سوال پوچھیں (صرف سلوک)') : L('Ask a Question (Sulooq Only)', 'سوال پوچھیں (صرف سلوک)')) + '</div>' +
                      '<div class="ae-mz-feature-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fm ? Fm.getSubtitle('sulooq_ask', 'Muraqaba, Sabaq & Sulooq doubts', 'مراقبہ، سبق اور سلوک کے سوالات') : L('Muraqaba, Sabaq & Sulooq doubts', 'مراقبہ، سبق اور سلوک کے سوالات')) + '</div>' +
                    '</div>' +
                    '<span class="ae-mz-feature-chev" aria-hidden="true" style="color:var(--mz-muted);display:inline-flex;">' + SVG.chev + '</span>' +
                  '</button>'
                : '') +
              (showSulooqFaqs
                ? '<button type="button" class="ae-mz-feature-tile" style="margin-bottom:0;" data-nav="sulooq-faqs"' + (isUr() ? ' dir="rtl"' : '') + '>' +
                    '<span class="ae-mz-tile-icon" aria-hidden="true">' + SVG.doc + '</span>' +
                    '<div class="ae-mz-feature-copy">' +
                      '<div class="ae-mz-feature-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fm ? Fm.getTitle('sulooq_faqs', 'Saalik FAQs', 'سالکین کے عام سوالات') : L('Saalik FAQs', 'سالکین کے عام سوالات')) + '</div>' +
                      '<div class="ae-mz-feature-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(Fm ? Fm.getSubtitle('sulooq_faqs', 'Standard Q&A Saaliks ask Hazrat DB', 'حضرت سے پوچھے جانے والے عام سوالات') : L('Standard Q&A Saaliks ask Hazrat DB', 'حضرت سے پوچھے جانے والے عام سوالات')) + '</div>' +
                    '</div>' +
                    '<span class="ae-mz-feature-chev" aria-hidden="true" style="color:var(--mz-muted);display:inline-flex;">' + SVG.chev + '</span>' +
                  '</button>'
                : '') +
            '</div>'
          : '') +

        '<section class="ae-mz-card">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<div style="font-weight:700;font-size:0.94rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Last 7 Days', 'گزشتہ 7 دن')) + '</div>' +
          '</div>' +
          buildWeekStripHTML() +
        '</section>' +
      '</div>';

    if (AE.Sulooq && typeof AE.Sulooq.bindMemberSwitcherBar === 'function') {
      AE.Sulooq.bindMemberSwitcherBar(root, function () { renderMamulatHub(root); });
    }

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

  /* 2. Muraqaba Practice & Reporting Dashboard: 'mamulat-muraqaba' */
  function buildAshghaalOverlaySVG(ashId) {
    if (ashId === 'nafi-isbat') {
      /* Authentic Naqshbandi Nafi-o-Isbat path on 300x400 torso coordinates:
         1. Below Navel (150,368) -> Crown/Brain (150,92): La (لَاۤ)
         2. Crown (150,92) -> Right Shoulder (76,214): Ilaha (إِلٰهَ)
         3. Right Shoulder (76,214) -> Latifah-e-Qalb (196.5,298): Illallah (إِلَّا اللّٰهُ) */
      return '<svg class="ae-mz-lataif-svg-overlay" viewBox="0 0 300 400" aria-hidden="true">' +
        '<defs>' +
          '<marker id="mzNafiArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
            '<path d="M 1 1 L 9 5 L 1 9 z" fill="#FCE3A0"/>' +
          '</marker>' +
          '<filter id="mzNafiGlow" x="-30%" y="-30%" width="160%" height="160%">' +
            '<feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
          '</filter>' +
        '</defs>' +
        '<circle cx="150" cy="368" r="6" fill="#E5B863" stroke="#FFFBEB" stroke-width="1.5" filter="url(#mzNafiGlow)"/>' +
        '<path d="M 150 362 L 150 106" fill="none" stroke="rgba(229,184,99,0.34)" stroke-width="5" stroke-linecap="round"/>' +
        '<path class="ae-mz-nafi-flow" d="M 150 362 L 150 106" fill="none" stroke="#FCE3A0" stroke-width="2.4" stroke-linecap="round" marker-end="url(#mzNafiArrow)" filter="url(#mzNafiGlow)"/>' +
        '<path d="M 146 98 Q 98 134 80 206" fill="none" stroke="rgba(229,184,99,0.32)" stroke-width="5" stroke-linecap="round"/>' +
        '<path class="ae-mz-nafi-flow" d="M 146 98 Q 98 134 80 206" fill="none" stroke="#FDE68A" stroke-width="2.4" stroke-linecap="round" marker-end="url(#mzNafiArrow)" filter="url(#mzNafiGlow)"/>' +
        '<path d="M 84 218 Q 134 252 188 291" fill="none" stroke="rgba(250,204,21,0.38)" stroke-width="6" stroke-linecap="round"/>' +
        '<path class="ae-mz-nafi-flow" d="M 84 218 Q 134 252 188 291" fill="none" stroke="#FACC15" stroke-width="2.8" stroke-linecap="round" marker-end="url(#mzNafiArrow)" filter="url(#mzNafiGlow)"/>' +
        '<circle cx="196.5" cy="298" r="18" fill="none" stroke="#FACC15" stroke-width="1.6" stroke-dasharray="3 3" opacity="0.9"/>' +
        '<g font-family="AlQuran Neo v5x1, serif" font-weight="400" text-anchor="middle">' +
          '<rect x="155" y="213" width="48" height="29" rx="9" fill="rgba(6,22,16,0.9)" stroke="rgba(229,184,99,0.72)" stroke-width="1.2"/>' +
          '<text x="179" y="233" fill="#FCE3A0" font-size="16">لَاۤ</text>' +
          '<rect x="46" y="133" width="56" height="29" rx="9" fill="rgba(6,22,16,0.9)" stroke="rgba(229,184,99,0.72)" stroke-width="1.2"/>' +
          '<text x="74" y="153" fill="#FDE68A" font-size="16">إِلٰهَ</text>' +
          '<rect x="108" y="264" width="80" height="31" rx="10" fill="rgba(6,22,16,0.94)" stroke="#FACC15" stroke-width="1.4"/>' +
          '<text x="148" y="285" fill="#FFFBEB" font-size="15.5">إِلَّا اللّٰهُ</text>' +
        '</g>' +
        '<g font-family="system-ui, sans-serif" font-size="9.5" font-weight="800" text-anchor="middle">' +
          '<circle cx="150" cy="346" r="8" fill="#0B1E18" stroke="#E5B863" stroke-width="1.2"/><text x="150" y="349.5" fill="#FCE3A0">1</text>' +
          '<circle cx="76" cy="212" r="8" fill="#0B1E18" stroke="#E5B863" stroke-width="1.2"/><text x="76" y="215.5" fill="#FCE3A0">2</text>' +
          '<circle cx="218" cy="285" r="8" fill="#FACC15" stroke="#0B1E18" stroke-width="1.2"/><text x="218" y="288.5" fill="#0B1E18">3</text>' +
        '</g>' +
      '</svg>';
    }
    if (ashId === 'pas-e-anfas') {
      return '<svg class="ae-mz-lataif-svg-overlay" viewBox="0 0 300 400" aria-hidden="true">' +
        '<path d="M 150 185 Q 150 232 192 292" fill="none" stroke="rgba(52,211,153,0.45)" stroke-width="5" stroke-linecap="round"/>' +
        '<path class="ae-mz-nafi-flow" d="M 150 185 Q 150 232 192 292" fill="none" stroke="#6EE7B7" stroke-width="2.2" stroke-linecap="round"/>' +
        '<circle cx="150" cy="262" r="32" fill="none" stroke="rgba(52,211,153,0.42)" stroke-width="1.5" stroke-dasharray="4 4"/>' +
      '</svg>';
    }
    if (ashId === 'wuquf-sultan') {
      return '<svg class="ae-mz-lataif-svg-overlay" viewBox="0 0 300 400" aria-hidden="true">' +
        '<ellipse cx="150" cy="220" rx="92" ry="145" fill="none" stroke="rgba(229,184,99,0.5)" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<path d="M 150 102 L 150 142 L 150 262 M 150 262 L 196.5 298 M 150 262 L 103.5 298 M 150 262 L 178.5 274 M 150 262 L 121.5 274" fill="none" stroke="rgba(252,227,160,0.42)" stroke-width="1.6"/>' +
      '</svg>';
    }
    if (ashId === 'muraqabah-posture') {
      return '<svg class="ae-mz-lataif-svg-overlay" viewBox="0 0 300 400" aria-hidden="true">' +
        '<circle cx="150" cy="122" r="56" fill="none" stroke="rgba(56,189,248,0.34)" stroke-width="1.6" stroke-dasharray="4 5"/>' +
        '<path d="M 150 56 Q 150 175 194 294" fill="none" stroke="rgba(229,184,99,0.46)" stroke-width="2" stroke-dasharray="4 4"/>' +
      '</svg>';
    }
    return '';
  }

  function buildLataifDiagramSVG(activeId, guideMode, activeAshghaalId) {
    var isAsh = guideMode === 'ashghaal';
    var ash = isAsh ? getAshghaalById(activeAshghaalId) : null;
    var activePts = ash && Array.isArray(ash.points) ? ash.points : [activeId];
    var diagramLataif = isAsh
      ? LATAIF
      : (function () {
          var vis = mzOrder(LATAIF, 'fid');
          return vis.length ? vis : [LATAIF[0]];
        })();

    var pts = diagramLataif.map(function (lf) {
      var act = activePts.indexOf(lf.id) !== -1;
      var style = 'left:' + lf.x + '%;top:' + lf.y + '%;' +
        '--lf-c:' + lf.color + ';' +
        '--lf-tc:' + lf.textColor + ';' +
        '--lf-glow:' + lf.glow + ';' +
        '--lf-ring:' + lf.ring + ';' +
        '--lf-ring-active:' + lf.ringActive + ';';
      var lbl = (isUr() ? (lf.num + '۔ ') : (lf.num + '. ')) + mzTitle(lf.fid, lf.en, lf.ur);
      return '<button type="button" class="ae-mz-lataif-pt' + (act ? ' active' : '') + '" data-latifa="' + lf.id + '" style="' + style + '" aria-label="' + esc(lbl) + '" aria-pressed="' + (act ? 'true' : 'false') + '" title="' + esc(lbl) + '">' +
        '<span class="ae-mz-lataif-pt-ar" lang="ar" dir="rtl">اللّٰه</span>' +
        '<span class="ae-mz-lataif-badge" aria-hidden="true">' + lf.num + '</span>' +
      '</button>';
    }).join('');

    return '<div class="ae-mz-torso-frame" data-torso-zoom="1" role="group" aria-label="' + esc(isAsh ? L('Naqshbandi Ashghaal visual diagram', 'نقشبندی اشغال کا تصویری نقشہ') : L('Sabaq Location visual diagram', 'سبق کے مقام کا تصویری نقشہ')) + '">' +
      '<img class="ae-mz-lataif-img" src="art/lataif_torso.webp" alt="' + esc(L('Alabaster torso illustrating the highlighted Sabaq location', 'سبق کے روشن مقام کا تصویری نقشہ')) + '" width="640" height="853" loading="eager" decoding="async" draggable="false">' +
      (isAsh ? buildAshghaalOverlaySVG(ash.id) : '') +
      pts +
    '</div>';
  }

  function formatDhikrArHTML(text) {
    return esc(text || '').replace(/\s*[•·،]\s*/g, '<span class="ae-mz-dhikr-sep" aria-hidden="true">•</span>');
  }

  function buildLatifaInfoHTML(lat, sabaqMin) {
    var dotStyle = 'background:' + lat.color + ';border:1.5px solid ' + lat.ring + ';';
    return '<div class="ae-mz-guide-title-row">' +
        '<span class="ae-mz-pill-dot" style="' + dotStyle + '" aria-hidden="true"></span>' +
        '<span class="ae-mz-guide-name' + (isUr() ? ' ae-ur' : '') + '">' + esc(mzTitle(lat.fid, lat.shortEn, lat.stripUr || lat.shortUr)) + '</span>' +
        (sabaqMin ? '<span class="ae-mz-guide-min-chip' + (isUr() ? ' ae-ur' : '') + '">' + esc(formatMinPill(sabaqMin)) + '</span>' : '') +
      '</div>' +
      '<div class="ae-ar ae-mz-guide-ar" lang="ar" dir="rtl">' + formatDhikrArHTML(lat.dhikrAr) + '</div>' +
      '<p class="ae-mz-guide-spot' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(lat.spotEn || lat.locEn, lat.spotUr || lat.locUr)) + '</p>' +
      '<p class="ae-mz-guide-desc' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(lat.simpleEn || lat.hintEn, lat.simpleUr || lat.hintUr)) + '</p>';
  }

  function buildAshghaalInfoHTML(ash) {
    var dotStyle = 'background:' + ash.color + ';border:1.5px solid rgba(148,163,184,0.65);';
    return '<div class="ae-mz-guide-title-row">' +
        '<span class="ae-mz-pill-dot" style="' + dotStyle + '" aria-hidden="true"></span>' +
        '<span class="ae-mz-guide-name' + (isUr() ? ' ae-ur' : '') + '">' + esc(mzTitle(ash.fid, ash.shortEn, ash.shortUr)) + '</span>' +
      '</div>' +
      '<div class="ae-ar ae-mz-guide-ar" lang="ar" dir="rtl">' + formatDhikrArHTML(ash.dhikrAr) + '</div>' +
      '<p class="ae-mz-guide-spot' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(ash.spotEn || ash.locEn, ash.spotUr || ash.locUr)) + '</p>' +
      '<p class="ae-mz-guide-desc' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(ash.simpleEn || ash.methodEn, ash.simpleUr || ash.methodUr)) + '</p>';
  }

  function renderMuraqaba(root, params) {
    runCleanups();
    var m = ensureState().mamulat;
    setBar('Muraqaba', 'مراقبہ', 'mamulat', { showSearch: false });

    var MURAQABA_PRESETS = [
      { min: 15, en: '15m', ur: '15 منٹ' },
      { min: 30, en: '30m', ur: '30 منٹ' },
      { min: 45, en: '45m', ur: '45 منٹ' },
      { min: 60, en: '60m', ur: '60 منٹ' }
    ];
    var CUSTOM_QUICK_MINS = [5, 10, 20, 40, 90, 120];
    var PRESET_VALS = [15, 30, 45, 60];

    var activeView = (params && params.tab === 'dashboard') ? 'dashboard' : ((params && params.tab === 'ashghaal') ? 'ashghaal' : 'practice');
    var dashRange = '30d';
    var dashSabaqFilter = 'all';
    var dashSelectedDay = todayKey();
    var dashShowAllLogs = false;
    var dashManualOpen = false;

    var guideMode = 'lataif'; /* 'lataif' | 'ashghaal' */
    var activeAshghaalId = 'nafi-isbat';
    var timerMode = 'simple'; /* 'simple' | 'sequence' */

    var customOpen = false;
    var audioOptsOpen = false;
    var voicePreviewSlot = ''; /* '' | 'start' | 'end' */
    var lastCompletedBanner = null;

    function formatMinCompact(mins) {
      var n = Math.max(1, Math.round(Number(mins) || 15));
      if (n >= 60 && n % 60 === 0) return (n / 60) + (isUr() ? ' گھنٹہ' : 'h');
      if (n > 60) return Math.floor(n / 60) + (isUr() ? ' گھنٹے ' : 'h ') + (n % 60) + (isUr() ? ' منٹ' : 'm');
      return n + (isUr() ? ' منٹ' : 'm');
    }

    var activeMin = getSabaqMin(m, m.muraqabaLatifa);
    var totalSec = activeMin * 60;
    var remaining = totalSec;
    var endAt = 0;
    var sessionStartedAt = 0;
    var running = false;
    var hasStartedThisCycle = false;
    var timerId = null;
    var transitionTimeoutId = null;
    var transitionPendingNext = null;
    var disposed = false;

    /* Optional Multi-Sabaq Guided Sequence Queue */
    var multiQueue = [];
    var multiIdx = -1;

    /* Active Fullscreen Torso Zoom Modal State */
    var activeZoomOverlay = null;
    var activeZoomKeyHandler = null;
    var activeZoomBackHandler = null;
    var activeZoomOpener = null;
    var zoomHistPushed = false;

    function isMuraqabaCycleActive() {
      return Boolean(running || hasStartedThisCycle || transitionPendingNext);
    }

    function syncMuraqabaSessionFlag() {
      muraqabaActiveTimerRunning = Boolean(running);
      muraqabaSessionActive = isMuraqabaCycleActive();
    }

    function saveTimerSnapshot() {
      if (!isMuraqabaCycleActive()) return;
      var liveRem = (running && endAt > 0) ? Math.max(0, Math.ceil((endAt - Date.now()) / 1000)) : remaining;
      persistMuraqabaTimerSnapshot({
        sabaqId: m.muraqabaLatifa,
        totalSec: totalSec,
        startedAt: sessionStartedAt || Date.now(),
        pausedRemaining: Math.max(0, Math.min(totalSec, liveRem)),
        endAt: running ? endAt : 0,
        running: Boolean(running),
        hasStartedThisCycle: true,
        multiQueue: multiQueue.slice(),
        multiIdx: multiIdx,
        customSabaqNo: getActiveCustomSabaqNo(),
        savedAt: Date.now()
      });
    }

    function closeActiveZoom(skipHistoryPop, skipFocusRestore) {
      if (activeZoomKeyHandler && typeof document !== 'undefined') {
        document.removeEventListener('keydown', activeZoomKeyHandler);
        activeZoomKeyHandler = null;
      }
      if (activeZoomBackHandler && AE && typeof AE.clearBackHandler === 'function') {
        AE.clearBackHandler(activeZoomBackHandler);
        activeZoomBackHandler = null;
      }
      if (activeZoomOverlay && activeZoomOverlay.parentNode) {
        activeZoomOverlay.parentNode.removeChild(activeZoomOverlay);
      }
      activeZoomOverlay = null;
      var stray = document.getElementById('ae-mz-torso-zoom-modal');
      if (stray && stray.parentNode) stray.parentNode.removeChild(stray);
      if (zoomHistPushed) {
        zoomHistPushed = false;
        if (!skipHistoryPop && AE && typeof AE.popHistoryStep === 'function') {
          AE.popHistoryStep(1);
        }
      }
      var opener = activeZoomOpener;
      activeZoomOpener = null;
      if (!skipFocusRestore && opener && opener.isConnected && typeof opener.focus === 'function') {
        try { opener.focus(); } catch (_) {}
      }
    }

    function clearTransitionTimeout() {
      transitionPendingNext = null;
      if (transitionTimeoutId) {
        clearTimeout(transitionTimeoutId);
        transitionTimeoutId = null;
      }
    }

    function stopTimer(keepProgress, opts) {
      var o = opts || {};
      clearTransitionTimeout();
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      if (running && endAt > 0) {
        remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      }
      endAt = 0;
      running = false;
      if (!keepProgress) {
        hasStartedThisCycle = false;
        sessionStartedAt = 0;
        multiQueue = [];
        multiIdx = -1;
        if (!o.keepPersisted) clearPersistedMuraqabaTimer();
      } else {
        saveTimerSnapshot();
      }
      syncMuraqabaSessionFlag();
      keepScreenOn(false);
    }

    var onVisibilityPersist = function () {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        saveTimerSnapshot();
      }
    };
    var onPageHidePersist = function () {
      saveTimerSnapshot();
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityPersist);
    }
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('pagehide', onPageHidePersist);
    }

    activeCleanups.push(function () {
      disposed = true;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityPersist);
      }
      if (typeof global.removeEventListener === 'function') {
        global.removeEventListener('pagehide', onPageHidePersist);
      }
      closeActiveZoom(true, true);
      if (isMuraqabaCycleActive()) saveTimerSnapshot();
      stopTimer(false, { keepPersisted: true });
      stopMuraqabaVoice3x();
    });

    /* Restore active/paused Muraqaba session after OS process kill or reload */
    var savedTimer = readPersistedMuraqabaTimer();
    if (savedTimer) {
      var restoredLat = getLatifaById(savedTimer.sabaqId);
      var restoredTotal = Math.max(60, Math.round(Number(savedTimer.totalSec) || (getSabaqMin(m, restoredLat.id) * 60)));
      var restoredQueue = Array.isArray(savedTimer.multiQueue)
        ? savedTimer.multiQueue.filter(function (id) { return KNOWN_LATAIF_IDS.indexOf(id) !== -1; })
        : [];
      var restoredIdx = typeof savedTimer.multiIdx === 'number' ? savedTimer.multiIdx : -1;
      var restoredStarted = Number(savedTimer.startedAt) || Date.now();
      var liveRemAfterKill = (savedTimer.running && Number(savedTimer.endAt) > 0)
        ? Math.ceil((Number(savedTimer.endAt) - Date.now()) / 1000)
        : Math.round(Number(savedTimer.pausedRemaining));
      if (isNaN(liveRemAfterKill)) liveRemAfterKill = restoredTotal;

      if (savedTimer.running && Number(savedTimer.endAt) > 0 && liveRemAfterKill <= 0) {
        var doneRec = recordMuraqabaSession({
          sabaqId: restoredLat.id,
          customSabaqNo: cleanText(savedTimer.customSabaqNo || '').trim().slice(0, 60),
          plannedSec: restoredTotal,
          actualSec: restoredTotal,
          date: dateKeyFromTs(savedTimer.endAt),
          startedAt: restoredStarted,
          endedAt: Number(savedTimer.endAt),
          status: 'completed'
        });
        clearPersistedMuraqabaTimer();
        lastCompletedBanner = {
          sabaqEn: restoredLat.shortEn,
          sabaqUr: restoredLat.stripUr || restoredLat.shortUr,
          durText: formatSessionDuration(doneRec.actualSec),
          nextEn: '',
          nextUr: ''
        };
        toast(
          'Completed Muraqaba session saved (' + restoredLat.shortEn + ' · ' + formatSessionDuration(doneRec.actualSec) + ').',
          'مکمل شدہ مراقبہ نشست محفوظ ہو گئی (' + restoredLat.shortUr + ' · ' + formatSessionDuration(doneRec.actualSec) + ')۔'
        );
      } else {
        m.muraqabaLatifa = restoredLat.id;
        activeMin = Math.max(1, Math.round(restoredTotal / 60));
        totalSec = restoredTotal;
        remaining = Math.max(0, Math.min(restoredTotal, liveRemAfterKill));
        sessionStartedAt = restoredStarted;
        hasStartedThisCycle = true;
        running = false;
        endAt = 0;
        multiQueue = restoredQueue;
        multiIdx = (restoredQueue.length > 0 && restoredIdx >= 0 && restoredIdx < restoredQueue.length) ? restoredIdx : -1;
        if (savedTimer.customSabaqNo && !m.lastCustomSabaqNo) {
          m.lastCustomSabaqNo = cleanText(savedTimer.customSabaqNo).slice(0, 60);
        }
        syncMuraqabaSessionFlag();
        toast(
          'In-progress Muraqaba session restored (' + restoredLat.shortEn + ' · ' + formatMMSS(remaining) + ').',
          'جاری مراقبہ نشست بحال کر دی گئی (' + restoredLat.shortUr + ' · ' + formatMMSS(remaining) + ')۔'
        );
      }
    }

    function currentLatifa() {
      return getLatifaById(m.muraqabaLatifa);
    }

    function getActiveStartSlot() {
      return m.muraqabaStartMode === 'short' ? 'short' : 'guidance';
    }

    function getActiveCustomSabaqNo() {
      var inp = root.querySelector('#mz-mq-sabaq-num');
      var raw = inp ? inp.value : (m.lastCustomSabaqNo || '');
      return cleanText(raw).trim().slice(0, 60);
    }

    function loadActiveSabaqTime() {
      activeMin = getSabaqMin(m, m.muraqabaLatifa);
      totalSec = activeMin * 60;
      remaining = totalSec;
    }

    function notifyCompletion(lat, secSpent) {
      try {
        if (typeof global.Notification !== 'undefined' && global.Notification.permission === 'granted') {
          new global.Notification(L('Al-Ehsan · Muraqaba Complete', 'الاحسان · مراقبہ مکمل'), {
            body: L(lat.en + ' (' + formatSessionDuration(secSpent) + ') completed.', lat.ur + ' (' + formatSessionDuration(secSpent) + ') مکمل ہو گیا۔'),
            icon: 'icons/icon-192.png'
          });
        }
      } catch (_) {}
    }

    function startTickLoop() {
      clearTransitionTimeout();
      if (timerId) clearInterval(timerId);
      endAt = Date.now() + remaining * 1000;
      running = true;
      syncMuraqabaSessionFlag();
      saveTimerSnapshot();
      keepScreenOn(true);

      timerId = setInterval(function () {
        remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        if (remaining <= 0) {
          remaining = 0;
          if (timerId) {
            clearInterval(timerId);
            timerId = null;
          }
          running = false;
          endAt = 0;
          syncMuraqabaSessionFlag();

          var doneLat = currentLatifa();
          var finishedAt = Date.now();
          var logged = recordMuraqabaSession({
            sabaqId: doneLat.id,
            customSabaqNo: getActiveCustomSabaqNo(),
            plannedSec: totalSec,
            actualSec: totalSec,
            startedAt: sessionStartedAt || (finishedAt - totalSec * 1000),
            endedAt: finishedAt,
            status: 'completed'
          });

          haptic('success', true);
          notifyCompletion(doneLat, logged.actualSec);

          /* Check if running a Multi-Sabaq guided sitting and more Sabaqs remain */
          if (multiQueue.length > 0 && multiIdx + 1 < multiQueue.length) {
            multiIdx += 1;
            var nextLatId = multiQueue[multiIdx];
            var nextLat = getLatifaById(nextLatId);
            m.muraqabaLatifa = nextLat.id;
            loadActiveSabaqTime();
            hasStartedThisCycle = true;
            sessionStartedAt = Date.now();
            syncMuraqabaSessionFlag();
            saveState();
            saveTimerSnapshot();

            lastCompletedBanner = {
              sabaqEn: doneLat.shortEn,
              sabaqUr: doneLat.stripUr || doneLat.shortUr,
              durText: formatSessionDuration(logged.actualSec),
              nextEn: nextLat.shortEn,
              nextUr: nextLat.stripUr || nextLat.shortUr
            };
            toast(
              doneLat.shortEn + ' complete. Moving to ' + nextLat.shortEn + ' (' + formatMinPill(activeMin) + ').',
              doneLat.shortUr + ' مکمل۔ اگلا سبق: ' + nextLat.shortUr + ' (' + formatMinPill(activeMin) + ')۔'
            );

            var beginNext = function () {
              transitionTimeoutId = null;
              transitionPendingNext = null;
              if (disposed) return;
              sessionStartedAt = Date.now();
              startTickLoop();
              paint();
            };

            if (m.muraqabaVoiceAlarm !== false) {
              voicePreviewSlot = 'end';
              transitionPendingNext = beginNext;
              syncMuraqabaSessionFlag();
              paint();
              playMuraqabaAudio('end', {
                onEnd: function () {
                  voicePreviewSlot = '';
                  if (disposed || !transitionPendingNext) return;
                  var fn = transitionPendingNext;
                  transitionTimeoutId = setTimeout(fn, 450);
                }
              });
            } else {
              transitionPendingNext = beginNext;
              syncMuraqabaSessionFlag();
              paint();
              transitionTimeoutId = setTimeout(beginNext, 900);
            }
            return;
          }

          /* Single-Sabaq or final Multi-Sabaq completion */
          stopTimer(false);
          lastCompletedBanner = {
            sabaqEn: doneLat.shortEn,
            sabaqUr: doneLat.stripUr || doneLat.shortUr,
            durText: formatSessionDuration(logged.actualSec),
            nextEn: '',
            nextUr: ''
          };
          if (m.muraqabaVoiceAlarm !== false) {
            voicePreviewSlot = 'end';
            playMuraqabaAudio('end', {
              onEnd: function () {
                voicePreviewSlot = '';
                if (!disposed) syncVoiceButtonDOM();
              }
            });
          }
          toast(
            'Muraqaba complete (' + doneLat.shortEn + ' · ' + formatSessionDuration(logged.actualSec) + '). May Allah grant serenity.',
            'مراقبہ مکمل ہو گیا (' + doneLat.shortUr + ' · ' + formatSessionDuration(logged.actualSec) + ')۔ اللہ تعالیٰ سکون عطا فرمائے۔'
          );
          paint();
          return;
        }

        /* Live lightweight DOM update without full repaint (skip while hidden to save battery) */
        if (typeof document !== 'undefined' && document.hidden) return;
        var dEl = root.querySelector('#mz-mq-digits');
        if (dEl) {
          dEl.textContent = formatMMSS(remaining);
          var p = totalSec > 0 ? ((totalSec - remaining) / totalSec) : 0;
          var ring = root.querySelector('#mz-mq-ring');
          if (ring) ring.setAttribute('stroke-dashoffset', (2 * Math.PI * 92 * (1 - p)).toFixed(1));
          var tip = root.querySelector('#mz-mq-tip');
          if (tip) {
            var ang = (p * Math.PI * 2) - Math.PI / 2;
            tip.setAttribute('cx', (110 + Math.cos(ang) * 92).toFixed(1));
            tip.setAttribute('cy', (110 + Math.sin(ang) * 92).toFixed(1));
          }
        }
        var miniDigits = root.querySelector('#mz-mq-dash-live-digits');
        if (miniDigits) miniDigits.textContent = formatMMSS(remaining);
      }, 500);
    }

    function getVisibleLataif() {
      var list = mzOrder(LATAIF, 'fid');
      return list.length ? list : [LATAIF[0]];
    }

    function getVisibleAshghaal() {
      return mzOrder(ASHGHAAL_GUIDE, 'fid');
    }

    function latifaStripLabel(lf) {
      return mzTitle(lf.fid, lf.shortEn, lf.stripUr || lf.shortUr);
    }

    function latifaFullLabel(lf) {
      return mzTitle(lf.fid, lf.en, lf.ur);
    }

    function syncVoiceButtonDOM() {
      var playingSlot = getMuraqabaPlayingSlot() || voicePreviewSlot;
      var startActive = playingSlot === 'guidance' || playingSlot === 'short' || playingSlot === 'start';
      var endActive = playingSlot === 'end';
      var anyPlaying = startActive || endActive;

      var voiceToggle = root.querySelector('#mz-mq-voice-toggle');
      if (voiceToggle) {
        voiceToggle.classList.toggle('playing', anyPlaying);
      }
      var prevStartBtn = root.querySelector('#mz-mq-preview-start');
      if (prevStartBtn) {
        prevStartBtn.classList.toggle('ae-mz-btn-gold', startActive);
        prevStartBtn.innerHTML = (startActive ? SVG.stop : SVG.play) + ' <span class="' + (isUr() ? 'ae-ur' : '') + '">' +
          esc(startActive ? L('Stop', 'بند کریں') : mzTitle('muraqaba_voice_prev_start', 'Preview Start', 'ابتدائی آواز')) + '</span>';
      }
      var prevEndBtn = root.querySelector('#mz-mq-preview-end');
      if (prevEndBtn) {
        prevEndBtn.classList.toggle('ae-mz-btn-gold', endActive);
        prevEndBtn.innerHTML = (endActive ? SVG.stop : SVG.play) + ' <span class="' + (isUr() ? 'ae-ur' : '') + '">' +
          esc(endActive ? L('Stop', 'بند کریں') : mzTitle('muraqaba_voice_prev_end', 'Preview End (La Ilaha Illallah)', 'اختتامی الارم (لا الہ الا اللہ)')) + '</span>';
      }
    }

    function beginFreshStart(isMultiSequence) {
      clearTransitionTimeout();
      stopMuraqabaVoice3x();
      voicePreviewSlot = '';
      stopAudioSafe();
      lastCompletedBanner = null;
      if (remaining <= 0) remaining = totalSec;
      var isBrandNewStart = !hasStartedThisCycle;
      if (isBrandNewStart) {
        sessionStartedAt = Date.now();
        hasStartedThisCycle = true;
      }
      if (!isMultiSequence) {
        multiQueue = [];
        multiIdx = -1;
      }
      if (m.muraqabaVoiceAlarm !== false) {
        var startSlot = getActiveStartSlot();
        /* Always prime ending Kalima alarm on the Start gesture so mobile browsers never block it */
        primeMuraqabaAudioSlot('end');
        if (isBrandNewStart) {
          voicePreviewSlot = 'start';
          playMuraqabaAudio(startSlot, {
            onEnd: function () {
              voicePreviewSlot = '';
              if (!disposed) syncVoiceButtonDOM();
            }
          });
        } else {
          primeMuraqabaAudioSlot(startSlot);
        }
      }
      haptic('light');
      startTickLoop();
      paint();
    }

    function getVisibleMuraqabaTabs() {
      var defs = [
        { fid: 'muraqaba_tab_practice', key: 'practice', icon: SVG.muraqaba, en: 'Sabaq & Timer', ur: 'سبق و مراقبہ' },
        { fid: 'muraqaba_tab_ashghaal', key: 'ashghaal', icon: SVG.layers, en: 'Ashghaal', ur: 'اشغال' },
        { fid: 'muraqaba_tab_history', key: 'dashboard', icon: SVG.report, en: 'History', ur: 'تاریخچہ', showBadge: true }
      ];
      return mzOrder(defs, 'fid');
    }

    function buildModeBarHTML(lifetimeSessions, visTabs) {
      var tabs = visTabs || getVisibleMuraqabaTabs();
      if (!tabs.length) return '';
      return '<div class="ae-mz-mq-modebar" style="grid-template-columns:repeat(' + tabs.length + ',minmax(0,1fr));" role="tablist" aria-label="' + esc(L('Muraqaba sections', 'مراقبہ کے حصے')) + '">' +
        tabs.map(function (t) {
          var isAct = activeView === t.key;
          return '<button type="button" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '" class="ae-mz-mq-modebtn' + (isAct ? ' active' : '') + (isUr() ? ' ae-ur' : '') + '" data-mq-tab="' + t.key + '">' +
            t.icon +
            '<span>' + esc(mzTitle(t.fid, t.en, t.ur)) + '</span>' +
            (t.showBadge ? '<span class="ae-mz-mq-modebadge">' + lifetimeSessions + '</span>' : '') +
          '</button>';
        }).join('') +
      '</div>';
    }

    function openTorsoZoomModal(forMode, openerEl) {
      closeActiveZoom(true, true);
      var zoomMode = forMode === 'ashghaal' ? 'ashghaal' : 'lataif';
      var zoomLatifaId = m.muraqabaLatifa;
      var zoomAshghaalId = activeAshghaalId;

      var ov = document.createElement('div');
      ov.id = 'ae-mz-torso-zoom-modal';
      ov.className = 'ae-mz-zoom-overlay';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.setAttribute('aria-labelledby', 'ae-mz-zoom-title');

      function paintZoomModal() {
        var isAshModal = zoomMode === 'ashghaal';
        var visLataif = getVisibleLataif();
        var visAsh = getVisibleAshghaal();
        var ashPool = visAsh.length ? visAsh : [ASHGHAAL_GUIDE[0]];
        var latIdx = 0;
        for (var li = 0; li < visLataif.length; li++) {
          if (visLataif[li].id === zoomLatifaId) { latIdx = li; break; }
        }
        var lat = visLataif[latIdx] || visLataif[0];
        var ashIdx = 0;
        for (var ai = 0; ai < ashPool.length; ai++) {
          if (ashPool[ai].id === zoomAshghaalId) { ashIdx = ai; break; }
        }
        var ash = ashPool[ashIdx] || ashPool[0];
        var stepText = isAshModal
          ? ((ashIdx + 1) + ' / ' + ashPool.length)
          : ((latIdx + 1) + ' / ' + visLataif.length);
        var prevLabel = isAshModal ? L('← Prev', '→ پچھلا') : L('← Prev Sabaq', '→ پچھلا سبق');
        var nextLabel = isAshModal ? L('Next →', 'اگلا ←') : L('Next Sabaq →', 'اگلا سبق ←');

        ov.innerHTML =
          '<div style="width:min(92vw,470px);display:flex;align-items:center;justify-content:space-between;gap:8px;color:#FFFDF7;">' +
            '<strong id="ae-mz-zoom-title" class="' + (isUr() ? 'ae-ur' : '') + '" style="font-size:1.05rem;">' +
              esc(isAshModal ? mzTitle(ash.fid, ash.titleEn, ash.titleUr) : (L('Sabaq ' + lat.num + ' · ', 'سبق ' + lat.num + ' · ') + latifaFullLabel(lat))) +
            '</strong>' +
            '<button type="button" id="ae-mz-zoom-close" class="ae-mz-btn ae-mz-btn-sm ae-mz-btn-gold">' + esc(L('Close', 'بند کریں')) + '</button>' +
          '</div>' +
          '<div class="ae-mz-zoom-stage">' + buildLataifDiagramSVG(lat.id, isAshModal ? 'ashghaal' : 'lataif', ash.id) + '</div>' +
          '<div class="ae-mz-zoom-nav" role="group" aria-label="' + esc(isAshModal ? L('Ashghaal navigation', 'اشغال کی تبدیلی') : L('Sabaq navigation', 'اسباق کی تبدیلی')) + '">' +
            '<button type="button" id="ae-mz-zoom-prev" class="ae-mz-btn ae-mz-btn-sm' + (isUr() ? ' ae-ur' : '') + '" aria-label="' + esc(isAshModal ? L('Previous Ashghaal', 'پچھلا شغل') : L('Previous Sabaq', 'پچھلا سبق')) + '">' + esc(prevLabel) + '</button>' +
            '<span id="ae-mz-zoom-step" class="ae-mz-zoom-step" role="status" aria-live="polite" aria-atomic="true"><bdi dir="ltr">' + esc(stepText) + '</bdi></span>' +
            '<button type="button" id="ae-mz-zoom-next" class="ae-mz-btn ae-mz-btn-sm' + (isUr() ? ' ae-ur' : '') + '" aria-label="' + esc(isAshModal ? L('Next Ashghaal', 'اگلا شغل') : L('Next Sabaq', 'اگلا سبق')) + '">' + esc(nextLabel) + '</button>' +
          '</div>' +
          '<div style="width:min(92vw,470px);padding:12px 14px;border-radius:14px;background:rgba(255,253,248,0.1);border:1px solid rgba(229,184,99,0.4);color:#FFFDF7;text-align:center;">' +
            '<div style="font-weight:700;color:#FCE3A0;margin-bottom:4px;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(isAshModal ? L(ash.locEn, ash.locUr) : L(lat.locEn, lat.locUr)) + '</div>' +
            '<div style="font-size:0.86rem;opacity:0.92;line-height:' + (isUr() ? '1.95' : '1.55') + ';" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(isAshModal ? L(ash.simpleEn, ash.simpleUr) : L(lat.simpleEn, lat.simpleUr)) + '</div>' +
          '</div>';

        var cb = ov.querySelector('#ae-mz-zoom-close');
        if (cb) cb.addEventListener('click', function () { closeActiveZoom(false); });

        var stepZoom = function (delta, focusBtnId) {
          haptic('light');
          if (isAshModal) {
            var nextAshIdx = (ashIdx + delta + ashPool.length) % ashPool.length;
            zoomAshghaalId = ashPool[nextAshIdx].id;
            activeAshghaalId = zoomAshghaalId;
            paintZoomModal();
            if (activeView === 'ashghaal') paint();
          } else {
            var nextLatIdx = (latIdx + delta + visLataif.length) % visLataif.length;
            zoomLatifaId = visLataif[nextLatIdx].id;
            if (!isMuraqabaCycleActive()) {
              m.muraqabaLatifa = zoomLatifaId;
              m.muraqabaMin = getSabaqMin(m, m.muraqabaLatifa);
              loadActiveSabaqTime();
              saveState();
              paint();
            }
            paintZoomModal();
          }
          if (focusBtnId) {
            var refocus = ov.querySelector('#' + focusBtnId);
            if (refocus && typeof refocus.focus === 'function') { try { refocus.focus(); } catch (_) {} }
          }
        };

        var zp = ov.querySelector('#ae-mz-zoom-prev');
        var zn = ov.querySelector('#ae-mz-zoom-next');
        if (zp) zp.addEventListener('click', function () { stepZoom(-1, 'ae-mz-zoom-prev'); });
        if (zn) zn.addEventListener('click', function () { stepZoom(1, 'ae-mz-zoom-next'); });

        ov.querySelectorAll('[data-latifa]').forEach(function (dot) {
          dot.addEventListener('click', function () {
            var lid = dot.getAttribute('data-latifa');
            if (!lid) return;
            zoomMode = 'lataif';
            zoomLatifaId = lid;
            if (!isMuraqabaCycleActive()) {
              m.muraqabaLatifa = lid;
              m.muraqabaMin = getSabaqMin(m, lid);
              loadActiveSabaqTime();
              saveState();
              paint();
            }
            haptic('light');
            paintZoomModal();
          });
        });
      }

      paintZoomModal();
      ov.addEventListener('click', function (ev) {
        if (ev.target === ov) closeActiveZoom(false);
      });

      activeZoomOpener = openerEl || document.activeElement || null;
      activeZoomOverlay = ov;
      document.body.appendChild(ov);

      if (AE && typeof AE.pushHistoryStep === 'function') {
        AE.pushHistoryStep('mz-torso-zoom');
        zoomHistPushed = true;
      }

      activeZoomKeyHandler = function (ev) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          closeActiveZoom(false);
          return;
        }
        if (ev.key === 'Tab' && activeZoomOverlay) {
          var focusables = Array.prototype.slice.call(
            activeZoomOverlay.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
          ).filter(function (el) { return el.offsetParent !== null; });
          if (!focusables.length) return;
          var first = focusables[0];
          var last = focusables[focusables.length - 1];
          if (ev.shiftKey && document.activeElement === first) {
            ev.preventDefault();
            last.focus();
          } else if (!ev.shiftKey && document.activeElement === last) {
            ev.preventDefault();
            first.focus();
          }
        }
      };
      if (typeof document !== 'undefined') {
        document.addEventListener('keydown', activeZoomKeyHandler);
      }

      activeZoomBackHandler = function (fromPopState) {
        if (!activeZoomOverlay) return false;
        closeActiveZoom(Boolean(fromPopState));
        return true;
      };
      if (AE && typeof AE.registerBackHandler === 'function') {
        AE.registerBackHandler(activeZoomBackHandler);
      }

      var closeFocusBtn = ov.querySelector('#ae-mz-zoom-close');
      if (closeFocusBtn && typeof closeFocusBtn.focus === 'function') {
        try { closeFocusBtn.focus(); } catch (_) {}
      }
    }

    function buildAshghaalTabHTML() {
      var visAsh = getVisibleAshghaal();
      if (!visAsh.length) {
        return mzEmptyTabsHTML('No Ashghaal guides are active right now.', 'اس وقت کوئی شغل رہنمائی فعال نہیں ہے۔');
      }
      if (!visAsh.some(function (a) { return a.id === activeAshghaalId; })) {
        activeAshghaalId = visAsh[0].id;
      }
      var curAsh = getAshghaalById(activeAshghaalId);
      return '<section class="ae-mz-guide-card" aria-label="' + esc(L('Separate Naqshbandi Ashghaal Guide', 'نقشبندی اشغال کی علیحدہ رہنمائی')) + '">' +
        '<div class="ae-mz-guide-head" style="flex-wrap:wrap;">' +
          '<span class="ae-mz-guide-kicker' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Naqshbandi Ashghaal (Separated from 7 Sabaqs)', 'نقشبندی اشغال (سات اسباق سے علیحدہ)')) + '</span>' +
          '<button type="button" class="ae-mz-btn ae-mz-btn-sm" data-open-zoom="ashghaal">' + esc(L('Enlarge Image', 'تصویر بڑی کریں')) + '</button>' +
        '</div>' +
        '<div class="ae-mz-ash-pills" style="margin-top:0;margin-bottom:14px;padding-top:0;border-top:none;" role="group" aria-label="' + esc(L('Ashghaal selector', 'اشغال کا انتخاب')) + '">' +
          visAsh.map(function (ash) {
            var actA = ash.id === activeAshghaalId;
            var aDot = 'background:' + ash.color + ';border:1.5px solid rgba(148,163,184,0.65);';
            return '<button type="button" class="ae-mz-ash-pill' + (actA ? ' active' : '') + (isUr() ? ' ae-ur' : '') + '" data-ashghaal="' + ash.id + '" aria-pressed="' + (actA ? 'true' : 'false') + '">' +
              '<span class="ae-mz-pill-dot" style="' + aDot + '" aria-hidden="true"></span>' +
              '<span>' + esc(mzTitle(ash.fid, ash.shortEn, ash.shortUr)) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<div class="ae-mz-guide-body">' +
          buildLataifDiagramSVG(m.muraqabaLatifa, 'ashghaal', activeAshghaalId) +
          '<div class="ae-mz-guide-copy">' +
            buildAshghaalInfoHTML(curAsh) +
            '<p style="margin:6px 0 0;padding:10px 12px;border-radius:12px;background:var(--mz-card-2);border:1px solid var(--mz-border);font-size:0.82rem;color:var(--mz-muted);line-height:1.55;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L(
                'Note: Ashghaal (such as Pas-e-Anfas / guarding the breath, Nafi-o-Isbat, and Wuquf-e-Qalbi) are kept separate here so they are never confused with your individual Muraqaba Sabaq points. Practice strictly according to Hazrat DB\'s guidance.',
                'نوٹ: اشغال (مثلاً پاسِ انفاس یعنی سانس کی حفاظت، نفی و اثبات، اور وقوفِ قلبی) یہاں علیحدہ رکھے گئے ہیں تاکہ مراقبہ کے انفرادی اسباق کے ساتھ خلط ملط نہ ہوں۔ اپنے شیخ حضرت دامت برکاتہم کی ہدایت کے مطابق عمل فرمائیں۔'
              )) +
            '</p>' +
          '</div>' +
        '</div>' +
      '</section>';
    }

    function buildTodaySessionsCardHTML() {
      var today = todayKey();
      var todayLogs = (Array.isArray(m.muraqabaLog) ? m.muraqabaLog : []).filter(function (s) {
        return s && s.date === today;
      });
      var todayTotalSec = 0;
      todayLogs.forEach(function (s) {
        todayTotalSec += Math.max(0, Number(s.actualSec) || Number(s.plannedSec) || 0);
      });

      return '<section class="ae-mz-today-card" aria-label="' + esc(L("Today's Muraqabah", 'آج کا مراقبہ')) + '">' +
        '<div class="ae-mz-today-head">' +
          '<div class="ae-mz-today-head-left">' +
            '<h3 class="ae-mz-today-title' + (isUr() ? ' ae-ur' : '') + '">' +
              esc(mzTitle('muraqaba_today_card', 'Today', 'آج کا مراقبہ')) +
            '</h3>' +
            '<span class="ae-mz-today-total-pill' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Total: ', 'کل: ') + formatDurShort(todayTotalSec)) + '</span>' +
          '</div>' +
          (mzVis('mamulat_report')
            ? '<button type="button" class="ae-mz-report-open-link' + (isUr() ? ' ae-ur' : '') + '" id="mz-goto-report">' +
                '<span>' + esc(L('My Report', 'میری رپورٹ')) + '</span>' +
                '<span class="ae-mz-chev-rtl" style="display:inline-flex;">' + SVG.chev + '</span>' +
              '</button>'
            : '') +
        '</div>' +
        (todayLogs.length
          ? todayLogs.map(function (s) {
              var lf = getLatifaById(s.sabaqId);
              var dotSt = 'background:' + lf.color + ';border:1.5px solid ' + lf.ring + ';';
              var tWin = (s.startTime || '') + (s.endTime ? (' - ' + s.endTime) : '');
              var earlyCls = s.status === 'quit-saved' ? ' is-early' : '';
              return '<div class="ae-mz-today-row">' +
                '<div class="ae-mz-session-left">' +
                  '<span class="ae-mz-today-dot" style="' + dotSt + '" aria-hidden="true"></span>' +
                  '<div style="min-width:0;flex:1;">' +
                    '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                      '<span style="font-weight:700;font-size:0.86rem;color:var(--mz-text);line-height:1.25;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                        esc(L(lf.shortEn, lf.stripUr || lf.shortUr)) +
                      '</span>' +
                      (s.customSabaqNo ? '<span class="ae-mz-sabaq-pill-tag">' + escClean(s.customSabaqNo) + '</span>' : '') +
                    '</div>' +
                    '<div style="font-size:0.73rem;color:var(--mz-muted);margin-top:2px;direction:ltr;unicode-bidi:isolate;text-align:start;">' +
                      esc(tWin || formatShortDateLabel(s.date)) +
                    '</div>' +
                  '</div>' +
                '</div>' +
                '<div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">' +
                  '<div class="ae-mz-session-right">' +
                    '<div class="ae-mz-session-dur" style="font-size:0.88rem;">' + esc(formatSessionDuration(s.actualSec)) + '</div>' +
                    '<span class="ae-mz-session-tag' + earlyCls + '">' + esc(formatSessionStatusLabel(s.status)) + '</span>' +
                  '</div>' +
                  '<button type="button" class="ae-mz-del-icon-btn" data-del-today-mq="' + esc(s.id) + '" aria-label="' + esc(L('Delete session', 'نشست حذف کریں')) + '" title="' + esc(L('Delete session', 'نشست حذف کریں')) + '">' + SVG.trash + '</button>' +
                '</div>' +
              '</div>';
            }).join('')
          : '<p class="ae-mz-today-empty' + (isUr() ? ' ae-ur' : '') + '">' +
              esc(L(
                'Your completed sessions today will appear here.',
                'آج کی مکمل نشستیں یہاں نظر آئیں گی۔'
              )) +
            '</p>') +
      '</section>';
    }

    function buildPracticeHTML() {
      var showSabaqStrip = mzVis('muraqaba_sabaq_strip');
      var showMultiSabaq = mzVis('muraqaba_multi_sabaq');
      var showVoiceAudio = mzVis('muraqaba_voice_audio');
      var showLocationGuide = mzVis('muraqaba_location_guide');
      var showTodayCard = mzVis('muraqaba_today_card');
      if (!showMultiSabaq && timerMode === 'sequence') {
        timerMode = 'simple';
      }

      var visibleLataif = getVisibleLataif();
      if (!isMuraqabaCycleActive() && !visibleLataif.some(function (lf) { return lf.id === m.muraqabaLatifa; })) {
        m.muraqabaLatifa = visibleLataif[0].id;
        m.muraqabaMin = getSabaqMin(m, m.muraqabaLatifa);
        loadActiveSabaqTime();
      }

      var lat = currentLatifa();
      var visLatIdx = 0;
      for (var vi = 0; vi < visibleLataif.length; vi++) {
        if (visibleLataif[vi].id === lat.id) { visLatIdx = vi; break; }
      }
      var curMin = getSabaqMin(m, lat.id);
      var isCustomVal = PRESET_VALS.indexOf(curMin) === -1;
      var voiceOn = m.muraqabaVoiceAlarm !== false;
      var showVoiceMaster = showVoiceAudio && mzVis('muraqaba_voice_master');
      var voiceStartModes = showVoiceAudio ? mzOrder([
        { fid: 'muraqaba_voice_guidance', mode: 'guidance', en: 'Full Guidance + Allah 3x', ur: 'مکمل رہنمائی + اللہ ×3' },
        { fid: 'muraqaba_voice_short', mode: 'short', en: 'Allah 3x Only', ur: 'صرف اللہ ×3' }
      ], 'fid') : [];
      if (voiceStartModes.length && !voiceStartModes.some(function (sm) { return sm.mode === m.muraqabaStartMode; })) {
        m.muraqabaStartMode = voiceStartModes[0].mode;
      }
      var startMode = m.muraqabaStartMode === 'short' ? 'short' : 'guidance';
      var playingSlot = getMuraqabaPlayingSlot() || voicePreviewSlot;
      var startPrevOn = playingSlot === 'guidance' || playingSlot === 'short' || playingSlot === 'start';
      var endPrevOn = playingSlot === 'end';
      var anyAudioPlaying = startPrevOn || endPrevOn;
      var voicePrevBtns = showVoiceAudio ? mzOrder([
        { fid: 'muraqaba_voice_prev_start', id: 'mz-mq-preview-start', active: startPrevOn, en: 'Preview Start', ur: 'ابتدائی آواز' },
        { fid: 'muraqaba_voice_prev_end', id: 'mz-mq-preview-end', active: endPrevOn, en: 'Preview End (La Ilaha Illallah)', ur: 'اختتامی الارم (لا الہ الا اللہ)' }
      ], 'fid') : [];
      var hasVoiceDrawer = showVoiceAudio && (voiceStartModes.length > 0 || voicePrevBtns.length > 0);
      if (!hasVoiceDrawer) audioOptsOpen = false;
      var isSessionActive = running || hasStartedThisCycle || !!transitionPendingNext;
      var showSequencePicker = showMultiSabaq && timerMode === 'sequence' && !isSessionActive;
      var savedSabaqNo = cleanText(m.lastCustomSabaqNo || '');

      var radius = 92;
      var circ = 2 * Math.PI * radius;
      var progress = totalSec > 0 ? ((totalSec - remaining) / totalSec) : 0;
      var dash = circ * (1 - progress);
      var tipAngle = (progress * Math.PI * 2) - Math.PI / 2;
      var tipX = 110 + Math.cos(tipAngle) * radius;
      var tipY = 110 + Math.sin(tipAngle) * radius;

      var dotStyle = 'background:' + lat.color + ';border:1.5px solid ' + lat.ring + ';box-shadow:0 0 8px ' + lat.glow + ';';
      var visLatIds = visibleLataif.map(function (x) { return x.id; });
      var planList = (Array.isArray(m.muraqabaPlan) ? m.muraqabaPlan : [lat.id]).filter(function (pid) {
        return visLatIds.indexOf(pid) !== -1;
      });
      var planTotalMins = 0;
      planList.forEach(function (pid) { planTotalMins += getSabaqMin(m, pid); });

      var haloStatus = '';
      if (multiQueue.length > 1 && multiIdx >= 0) {
        haloStatus = '<div class="ae-mz-timer-status" role="status" aria-live="polite" aria-atomic="true">' + esc((multiIdx + 1) + ' / ' + multiQueue.length) + '</div>';
      } else if (!running && hasStartedThisCycle) {
        haloStatus = '<div class="ae-mz-timer-status" role="status" aria-live="polite" aria-atomic="true">' + esc(L('Paused', 'وقفہ')) + '</div>';
      }

      var activeSeqStripHTML = (isSessionActive && multiQueue.length > 1)
        ? '<div class="ae-mz-seq-live" aria-label="' + esc(L('Sequence progress', 'مسلسل نشست کی پیش رفت')) + '">' +
            multiQueue.map(function (qid, qIdx) {
              var ql = getLatifaById(qid);
              var qCls = qIdx < multiIdx ? ' done' : (qIdx === multiIdx ? ' now' : '');
              return '<span class="ae-mz-seq-chip' + qCls + (isUr() ? ' ae-ur' : '') + '">' +
                esc((isUr() ? ((ql.numUr || ql.num) + ' ') : (ql.num + '. ')) + latifaStripLabel(ql)) +
              '</span>';
            }).join('') +
          '</div>'
        : '';

      /* Step 1: Effortless Subject / Sabaq Selector Bar */
      var subjectStripHTML = (showSabaqStrip || showMultiSabaq)
        ? '<nav class="ae-mz-sabaq-strip" aria-label="' + esc(L('Choose Sabaq', 'سبق منتخب کریں')) + '">' +
            (showSabaqStrip
              ? '<div class="ae-mz-sabaq-pills" role="group">' +
                  visibleLataif.map(function (lf) {
                    var act = !showSequencePicker && lf.id === m.muraqabaLatifa;
                    var lfDot = 'background:' + lf.color + ';border:1.5px solid ' + lf.ring + ';';
                    var lfMin = getSabaqMin(m, lf.id);
                    return '<button type="button" class="ae-mz-sabaq-pill' + (act ? ' active' : '') + '" data-latifa="' + lf.id + '" data-strip-latifa="1" aria-pressed="' + (act ? 'true' : 'false') + '">' +
                      '<span class="ae-mz-pill-dot" style="' + lfDot + '" aria-hidden="true"></span>' +
                      '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc((isUr() ? ((lf.numUr || lf.num) + ' ') : (lf.num + '. ')) + latifaStripLabel(lf)) + '</span>' +
                      '<span class="ae-mz-sabaq-min" data-latifa-min="' + lf.id + '">' + esc(formatMinCompact(lfMin)) + '</span>' +
                    '</button>';
                  }).join('') +
                '</div>'
              : '') +
            (showMultiSabaq
              ? '<button type="button" class="ae-mz-multi-btn' + (timerMode === 'sequence' ? ' active' : '') + (isUr() ? ' ae-ur' : '') + '" data-timer-mode="' + (timerMode === 'sequence' ? 'simple' : 'sequence') + '" aria-pressed="' + (timerMode === 'sequence' ? 'true' : 'false') + '" title="' + esc(L('Run multiple Sabaqs in one sitting', 'ایک نشست میں متعدد اسباق کا مسلسل ٹائمر')) + '">' +
                  SVG.layers +
                  '<span>' + esc(mzTitle('muraqaba_multi_sabaq', 'Multi-Sabaq', 'متعدد اسباق')) + '</span>' +
                '</button>'
              : '') +
          '</nav>'
        : '';

      /* Lightweight Inline Audio Options Popover / Drawer (Hidden until ... is tapped) */
      var audioDrawerHTML = hasVoiceDrawer
        ? '<div class="ae-mz-audio-drawer" id="mz-mq-audio-drawer"' + (audioOptsOpen ? '' : ' hidden') + '>' +
            (voiceStartModes.length
              ? '<div class="ae-mz-audio-mode-row" role="group" aria-label="' + esc(L('Start Audio Mode', 'ابتدائی آواز کا انداز')) + '">' +
                  voiceStartModes.map(function (sm) {
                    return '<button type="button" class="ae-mz-audio-mode-btn' + (startMode === sm.mode ? ' active' : '') + (isUr() ? ' ae-ur' : '') + '" data-start-mode="' + sm.mode + '">' +
                      esc(mzTitle(sm.fid, sm.en, sm.ur)) +
                    '</button>';
                  }).join('') +
                '</div>'
              : '') +
            (voicePrevBtns.length
              ? '<div class="ae-mz-audio-prev-row">' +
                  voicePrevBtns.map(function (pb) {
                    return '<button type="button" class="ae-mz-audio-prev-btn' + (pb.active ? ' ae-mz-btn-gold' : '') + '" id="' + pb.id + '">' +
                      (pb.active ? SVG.stop : SVG.play) +
                      ' <span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(pb.active ? L('Stop', 'بند کریں') : mzTitle(pb.fid, pb.en, pb.ur)) + '</span>' +
                    '</button>';
                  }).join('') +
                '</div>'
              : '') +
            '<p class="ae-mz-audio-attrib' + (isUr() ? ' ae-ur' : '') + '">' +
              esc(L(
                'Voice: Hazrat Shaykh Sayyed Muhammad Talha Qasmi (DB) · @hmstalhaqasmi',
                'آواز: حضرت شیخ سید محمد طلحہ قاسمی نقشبندی دامت برکاتہم · @hmstalhaqasmi'
              )) +
            '</p>' +
          '</div>'
        : '';

      /* Timer Body: Clean Simple Timer OR Compact Multi-Sabaq Planner */
      var durUrCls = isUr() ? ' ae-ur' : '';
      var timerBodyHTML = showSequencePicker
        ? '<div class="ae-mz-seq-head">' +
            '<p class="ae-mz-seq-sub' + (isUr() ? ' ae-ur' : '') + '">' +
              esc(L('Pick subjects & minutes for one sitting', 'مسلسل نشست کے لیے اسباق اور وقت منتخب کریں')) +
            '</p>' +
            '<button type="button" class="ae-mz-seq-back' + (isUr() ? ' ae-ur' : '') + '" data-timer-mode="simple">' +
              esc(L('Single Timer', 'سادہ ٹائمر')) +
            '</button>' +
          '</div>' +
          '<div class="ae-mz-seq-list">' +
            visibleLataif.map(function (lf) {
              var inPlan = planList.indexOf(lf.id) !== -1;
              var sMin = getSabaqMin(m, lf.id);
              var lfDot = 'background:' + lf.color + ';border:1.5px solid ' + lf.ring + ';';
              return '<div class="ae-mz-seq-row' + (inPlan ? ' in-plan' : '') + '">' +
                '<button type="button" class="ae-mz-seq-pick" data-plan-toggle="' + lf.id + '" aria-pressed="' + (inPlan ? 'true' : 'false') + '">' +
                  '<span class="ae-mz-seq-chk' + (inPlan ? ' checked' : '') + '" aria-hidden="true">' + (inPlan ? SVG.check : '') + '</span>' +
                  '<span class="ae-mz-pill-dot" style="' + lfDot + '" aria-hidden="true"></span>' +
                  '<span class="ae-mz-seq-name' + (isUr() ? ' ae-ur' : '') + '">' + esc((isUr() ? ((lf.numUr || lf.num) + ' ') : (lf.num + '. ')) + latifaStripLabel(lf)) + '</span>' +
                '</button>' +
                '<div class="ae-mz-seq-ctrl">' +
                  '<button type="button" class="ae-mz-seq-step" data-plan-step="-5" data-plan-id="' + lf.id + '" aria-label="-5m">−</button>' +
                  '<input type="number" class="ae-mz-seq-val" min="1" max="240" value="' + sMin + '" data-plan-input="' + lf.id + '" aria-label="' + esc(latifaFullLabel(lf) + ' minutes') + '"/>' +
                  '<button type="button" class="ae-mz-seq-step" data-plan-step="5" data-plan-id="' + lf.id + '" aria-label="+5m">+</button>' +
                  '<span class="ae-mz-seq-unit">' + esc(L('m', 'م')) + '</span>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
          '<div class="ae-mz-action-row">' +
            '<button type="button" class="ae-mz-btn-start' + (isUr() ? ' ae-ur' : '') + '" id="mz-mq-start-plan"' + (planList.length === 0 ? ' disabled' : '') + '>' +
              SVG.play + ' <span>' + esc(L('Start Sequence', 'مسلسل شروع کریں')) + (planList.length > 0 ? (' · ' + esc(formatMinPill(planTotalMins))) : '') + '</span>' +
            '</button>' +
          '</div>'
        : '<div class="ae-mz-halo-wrap' + (running ? ' running' : '') + '">' +
            '<svg width="100%" height="100%" viewBox="0 0 220 220">' +
              '<defs>' +
                '<linearGradient id="mzEclipseGold" x1="0%" y1="0%" x2="100%" y2="100%">' +
                  '<stop offset="0%" stop-color="#FCE3A0"/>' +
                  '<stop offset="50%" stop-color="#E5B863"/>' +
                  '<stop offset="100%" stop-color="#B58225"/>' +
                '</linearGradient>' +
              '</defs>' +
              '<circle cx="110" cy="110" r="103" fill="none" stroke="rgba(229,184,99,0.16)" stroke-width="1" stroke-dasharray="2 6"/>' +
              '<g transform="rotate(-90 110 110)">' +
                '<circle cx="110" cy="110" r="' + radius + '" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="6.5"/>' +
                '<circle id="mz-mq-ring" cx="110" cy="110" r="' + radius + '" fill="none" stroke="url(#mzEclipseGold)" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dash.toFixed(1) + '"/>' +
              '</g>' +
              '<circle id="mz-mq-tip" cx="' + tipX.toFixed(1) + '" cy="' + tipY.toFixed(1) + '" r="4.5" fill="#FFF4CF"/>' +
            '</svg>' +
            '<div class="ae-mz-halo-center">' +
              '<div class="ae-mz-timer-digits" id="mz-mq-digits" role="timer" aria-live="polite" aria-atomic="true">' + formatMMSS(remaining) + '</div>' +
              haloStatus +
            '</div>' +
          '</div>' +
          activeSeqStripHTML +
          (!isSessionActive
            ? '<div class="ae-mz-dur-row" role="group" aria-label="' + esc(L('Duration', 'دورانیہ')) + '">' +
                MURAQABA_PRESETS.map(function (pr) {
                  var act = !customOpen && curMin === pr.min;
                  return '<button type="button" class="ae-mz-dur-pill' + (act ? ' active' : '') + durUrCls + '" data-mins="' + pr.min + '">' + esc(L(pr.en, pr.ur)) + '</button>';
                }).join('') +
                '<button type="button" class="ae-mz-dur-pill' + (customOpen || isCustomVal ? ' active' : '') + durUrCls + '" id="mz-mq-custom-toggle" aria-expanded="' + (customOpen ? 'true' : 'false') + '">' +
                  esc(isCustomVal ? formatMinPill(curMin) : L('Custom', 'اپنا وقت')) +
                '</button>' +
              '</div>' +
              (customOpen
                ? '<div class="ae-mz-mq-custom-box">' +
                    '<div class="ae-mz-mq-stepper">' +
                      '<button type="button" class="ae-mz-mq-stepbtn" data-custom-step="-5">-5</button>' +
                      '<button type="button" class="ae-mz-mq-stepbtn" data-custom-step="-1">-1</button>' +
                      '<input type="number" id="mz-mq-custom-input" class="ae-mz-mq-mininput" min="1" max="240" step="1" value="' + curMin + '" aria-label="' + esc(L('Minutes', 'منٹ')) + '"/>' +
                      '<button type="button" class="ae-mz-mq-stepbtn" data-custom-step="1">+1</button>' +
                      '<button type="button" class="ae-mz-mq-stepbtn" data-custom-step="5">+5</button>' +
                      '<button type="button" class="ae-mz-btn ae-mz-btn-gold ae-mz-btn-sm' + durUrCls + '" id="mz-mq-custom-apply">' + esc(L('Set', 'محفوظ')) + '</button>' +
                    '</div>' +
                    '<div class="ae-mz-mq-quickchips">' +
                      CUSTOM_QUICK_MINS.map(function (qm) {
                        return '<button type="button" class="ae-mz-mq-qchip' + (curMin === qm ? ' active' : '') + durUrCls + '" data-mins="' + qm + '">' + esc(formatMinPill(qm)) + '</button>';
                      }).join('') +
                      '<button type="button" class="ae-mz-mq-qchip' + durUrCls + '" id="mz-mq-apply-all" style="border-color:rgba(229,184,99,0.45);color:#FCE3A0;">' +
                        esc(L('All 7', 'تمام 7')) +
                      '</button>' +
                    '</div>' +
                  '</div>'
                : '') +
              '<div class="ae-mz-action-row">' +
                '<button type="button" class="ae-mz-btn-start' + (isUr() ? ' ae-ur' : '') + '" id="mz-mq-toggle">' +
                  SVG.play + ' <span>' + esc(L('Start', 'شروع کریں')) + '</span>' +
                '</button>' +
              '</div>'
            : '<div class="ae-mz-action-row">' +
                '<button type="button" class="ae-mz-btn-start ae-mz-btn-act' + (isUr() ? ' ae-ur' : '') + '" id="mz-mq-toggle">' +
                  (running ? SVG.pause : SVG.play) + ' <span>' + esc(running ? L('Pause', 'روکیں') : L('Resume', 'جاری رکھیں')) + '</span>' +
                '</button>' +
                '<button type="button" class="ae-mz-btn-quit-pill' + (isUr() ? ' ae-ur' : '') + '" id="mz-mq-quit">' +
                  SVG.stop + ' <span>' + esc(L('End & Save', 'ختم اور محفوظ')) + '</span>' +
                '</button>' +
              '</div>');

      var curAsh = getAshghaalById(activeAshghaalId);

      /* Quiet Bottom Footer inside Timer Hero */
      var timerFootRightHTML = '';
      if (!isSessionActive && !showSequencePicker) {
        timerFootRightHTML = '<button type="button" class="ae-mz-foot-action' + (isUr() ? ' ae-ur' : '') + '" id="mz-mq-complete">' +
          esc(L('Log Past', 'پچھلی نشست')) +
        '</button>';
      } else if (isSessionActive && !running) {
        timerFootRightHTML = '<button type="button" class="ae-mz-foot-action' + (isUr() ? ' ae-ur' : '') + '" id="mz-mq-reset">' +
          esc(L('Reset', 'دوبارہ')) +
        '</button>';
      }

      var timerFootHTML =
        '<div class="ae-mz-timer-foot">' +
          '<div class="ae-mz-sabaq-mini-wrap">' +
            '<input type="text" id="mz-mq-sabaq-num" class="ae-mz-sabaq-pill-inp' + (isUr() ? ' ae-ur' : '') + '" maxlength="60" value="' + esc(savedSabaqNo) + '" placeholder="' + esc(L('Sabaq # (optional)', 'سبق نمبر (اختیاری)')) + '" aria-label="' + esc(L('Sabaq # (optional)', 'سبق نمبر (اختیاری)')) + '"/>' +
            '<button type="button" class="ae-mz-sabaq-pill-clr" id="mz-mq-sabaq-num-clr" style="' + (savedSabaqNo ? '' : 'display:none;') + '" aria-label="' + esc(L('Clear Sabaq number', 'سبق نمبر صاف کریں')) + '">&times;</button>' +
          '</div>' +
          timerFootRightHTML +
        '</div>';

      var sideCards = mzOrder([
        {
          fid: 'muraqaba_location_guide',
          render: function () {
            return '<section class="ae-mz-guide-card" aria-label="' + esc(L('Sabaq Location Focus', 'سبق کا روشن مقام')) + '">' +
              '<div class="ae-mz-guide-head">' +
                '<span class="ae-mz-guide-kicker' + (isUr() ? ' ae-ur' : '') + '">' + esc(mzTitle('muraqaba_location_guide', 'Sabaq ' + (visLatIdx + 1) + ' of ' + visibleLataif.length + ' · Highlighted Point Only', 'سبق ' + (visLatIdx + 1) + ' از ' + visibleLataif.length + ' · صرف موجودہ مقام')) + '</span>' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-sm" data-open-zoom="lataif">' + esc(L('Enlarge', 'بڑا دیکھیں')) + '</button>' +
              '</div>' +
              '<div class="ae-mz-guide-body">' +
                buildLataifDiagramSVG(m.muraqabaLatifa, 'lataif', activeAshghaalId) +
                '<div class="ae-mz-sabaq-nav">' +
                  '<button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-prev-sabaq">' + esc(L('← Prev Sabaq', '→ پچھلا سبق')) + '</button>' +
                  '<span style="font-size:0.78rem;font-weight:700;color:var(--mz-gold);">' + esc(L('Sabaq ' + (visLatIdx + 1) + ' / ' + visibleLataif.length, 'سبق ' + (visLatIdx + 1) + ' از ' + visibleLataif.length)) + '</span>' +
                  '<button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-next-sabaq">' + esc(L('Next Sabaq →', 'اگلا سبق ←')) + '</button>' +
                '</div>' +
                '<div class="ae-mz-guide-copy" id="mz-lataif-info">' +
                  buildLatifaInfoHTML(lat, curMin) +
                '</div>' +
              '</div>' +
            '</section>';
          }
        },
        {
          fid: 'muraqaba_today_card',
          render: function () {
            return buildTodaySessionsCardHTML();
          }
        }
      ], 'fid');
      var hasSideCol = (showLocationGuide || showTodayCard) && sideCards.length > 0;

      return subjectStripHTML +
        '<div class="ae-mz-mq-grid"' + (hasSideCol ? '' : ' style="grid-template-columns:1fr;max-width:520px;margin:0 auto;"') + '>' +
          '<div class="ae-mz-mq-col-timer">' +
            '<section class="ae-mz-timer-hero" aria-label="' + esc(L('Muraqabah Timer', 'مراقبہ ٹائمر')) + '">' +
              '<div class="ae-mz-timer-head">' +
                '<div class="ae-mz-timer-subj" id="mz-mq-active-chip">' +
                  (showSequencePicker
                    ? '<span class="ae-mz-timer-subj-dot" style="background:#E5B863;border:1.5px solid #FCE3A0;" aria-hidden="true"></span>' +
                      '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Multi-Sabaq · ' + formatMinPill(planTotalMins), 'متعدد اسباق · ' + formatMinPill(planTotalMins))) + '</span>'
                    : '<span class="ae-mz-timer-subj-dot" style="' + dotStyle + '" aria-hidden="true"></span>' +
                      '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(latifaStripLabel(lat)) + '</span>' +
                      (multiQueue.length > 1 && multiIdx >= 0 ? '<span class="ae-mz-timer-step-tag">' + (multiIdx + 1) + '/' + multiQueue.length + '</span>' : '')) +
                '</div>' +
                ((showVoiceMaster || hasVoiceDrawer)
                  ? '<div class="ae-mz-mq-voice-grp">' +
                      (showVoiceMaster
                        ? '<button type="button" class="ae-mz-chime-btn' + (voiceOn ? ' on' : '') + (anyAudioPlaying ? ' playing' : '') + '" id="mz-mq-voice-toggle" aria-pressed="' + (voiceOn ? 'true' : 'false') + '" title="' + esc(mzTitle('muraqaba_voice_master', 'Toggle voice guidance & ending alarm', 'آواز آن یا خاموش کریں')) + '">' +
                            (voiceOn ? SVG.audio : SVG.mute) +
                            '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(voiceOn ? L('Voice', 'آواز') : L('Muted', 'خاموش')) + '</span>' +
                          '</button>'
                        : '') +
                      (hasVoiceDrawer
                        ? '<button type="button" class="ae-mz-audio-more-btn' + (audioOptsOpen ? ' open' : '') + '" id="mz-mq-audio-opts-btn" aria-expanded="' + (audioOptsOpen ? 'true' : 'false') + '" aria-controls="mz-mq-audio-drawer" aria-label="' + esc(L('Audio options & preview', 'آواز کی ترتیبات اور سنیں')) + '" title="' + esc(L('Audio options & preview', 'آواز کی ترتیبات اور سنیں')) + '">' +
                            SVG.more +
                          '</button>'
                        : '') +
                    '</div>'
                  : '') +
              '</div>' +

              audioDrawerHTML +
              timerBodyHTML +

              (lastCompletedBanner
                ? '<div class="ae-mz-mq-complete-banner" role="status" aria-live="polite" aria-atomic="true">' +
                    '<div style="min-width:0;flex:1;font-size:0.8rem;line-height:1.35;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                      '<strong style="color:#FCE3A0;">' + esc(L('Saved', 'محفوظ')) + '</strong> · ' +
                      esc(L(lastCompletedBanner.sabaqEn, lastCompletedBanner.sabaqUr)) + ' · ' + esc(lastCompletedBanner.durText) +
                      (lastCompletedBanner.nextEn ? (' · ' + esc(L('Next: ' + lastCompletedBanner.nextEn, 'اگلا: ' + lastCompletedBanner.nextUr))) : '') +
                    '</div>' +
                    '<div style="display:inline-flex;align-items:center;gap:4px;">' +
                      (mzVis('muraqaba_tab_history')
                        ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm ae-mz-btn-gold' + durUrCls + '" style="min-height:30px;padding:3px 10px;font-size:0.74rem;" data-mq-tab="dashboard">' + esc(L('Report', 'رپورٹ')) + '</button>'
                        : '') +
                      '<button type="button" class="ae-mz-banner-x" id="mz-mq-banner-close" aria-label="' + esc(L('Dismiss', 'بند کریں')) + '">&times;</button>' +
                    '</div>' +
                  '</div>'
                : '') +

              timerFootHTML +
            '</section>' +
          '</div>' +

          (hasSideCol
            ? '<div class="ae-mz-mq-col-side">' +
                sideCards.map(function (c) { return c.render(); }).join('') +
              '</div>'
            : '') +
        '</div>';
    }

    function buildDashboardHTML(stats) {
      var ranges = [
        { k: 'today', en: 'Today', ur: 'آج' },
        { k: '7d', en: '7 Days', ur: '7 دن' },
        { k: '30d', en: '30 Days', ur: '30 دن' },
        { k: 'all', en: 'All Time', ur: 'مکمل' }
      ];

      var selectedDayObj = stats.daily14.filter(function (d) { return d.key === dashSelectedDay; })[0] || stats.daily14[stats.daily14.length - 1];
      var filteredLogs = dashSabaqFilter === 'all'
        ? stats.filtered
        : stats.filtered.filter(function (s) { return s.sabaqId === dashSabaqFilter; });
      var visibleLogs = dashShowAllLogs ? filteredLogs : filteredLogs.slice(0, 12);

      var rankedSabaq = stats.bySabaq.slice().sort(function (a, b) {
        if (b.totalSec !== a.totalSec) return b.totalSec - a.totalSec;
        return a.lat.num - b.lat.num;
      });

      var liveRunningStrip = running
        ? '<div class="ae-mz-mq-complete-banner" style="margin:0 0 12px;background:linear-gradient(135deg,#0C4A38,#14382C);">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<span class="ae-mz-rightnow-dot" aria-hidden="true"></span>' +
              '<div>' +
                '<div style="font-weight:700;font-size:0.86rem;color:#FCE3A0;">' + esc(L('Muraqaba Running · ' + currentLatifa().en, 'مراقبہ جاری ہے · ' + currentLatifa().ur)) + '</div>' +
                '<div id="mz-mq-dash-live-digits" role="timer" aria-live="polite" aria-atomic="true" style="font-size:1.15rem;font-weight:800;font-variant-numeric:tabular-nums;">' + formatMMSS(remaining) + '</div>' +
              '</div>' +
            '</div>' +
            (mzVis('muraqaba_tab_practice')
              ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm ae-mz-btn-gold" data-mq-tab="practice">' + esc(L('Return to Timer', 'ٹائمر پر واپس جائیں')) + '</button>'
              : '') +
          '</div>'
        : '';

      var histBlocks = mzOrder([
        {
          fid: 'muraqaba_hist_summary',
          render: function () {
            return '<section class="ae-mz-dash-hero">' +
              '<div class="ae-mz-dash-hero-top">' +
                '<div>' +
                  '<div style="font-size:0.74rem;font-weight:700;' + (isUr() ? '' : 'letter-spacing:0.06em;text-transform:uppercase;') + 'color:#E5B863;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(mzTitle('muraqaba_hist_summary', 'Muraqaba Summary', 'مراقبہ خلاصہ')) +
                  '</div>' +
                  '<div class="ae-mz-dash-big">' + esc(formatTotalDuration(stats.totalSec)) + '</div>' +
                  '<div class="ae-mz-dash-sub' + (isUr() ? ' ae-ur' : '') + '">' +
                    esc(L(
                      stats.sessionCount + ' sessions · ' + stats.activeDays30 + ' active days in last 30d' + (stats.gentleStreak > 1 ? ' · ' + stats.gentleStreak + 'd steady rhythm' : ''),
                      stats.sessionCount + ' نشستیں · گزشتہ 30 دن میں ' + stats.activeDays30 + ' فعال دن' + (stats.gentleStreak > 1 ? ' · ' + stats.gentleStreak + ' دن کا تسلسل' : '')
                    )) +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="ae-mz-dash-ranges" role="group" aria-label="' + esc(L('Timeframe filter', 'مدت کا انتخاب')) + '">' +
                ranges.map(function (rg) {
                  return '<button type="button" class="ae-mz-dash-range' + (dashRange === rg.k ? ' active' : '') + (isUr() ? ' ae-ur' : '') + '" data-dash-range="' + rg.k + '">' + esc(L(rg.en, rg.ur)) + '</button>';
                }).join('') +
              '</div>' +
            '</section>';
          }
        },
        {
          fid: 'muraqaba_hist_kpis',
          render: function () {
            return '<div class="ae-mz-kpi-grid">' +
              '<div class="ae-mz-kpi-card">' +
                '<div class="ae-mz-kpi-lbl' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Sessions', 'کل نشستیں')) + '</div>' +
                '<div class="ae-mz-kpi-val">' + stats.sessionCount + '</div>' +
                '<div class="ae-mz-kpi-hint' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Today: ' + stats.todaySessions + ' · Lifetime: ' + stats.lifetimeSessions, 'آج: ' + stats.todaySessions + ' · کل: ' + stats.lifetimeSessions)) + '</div>' +
              '</div>' +
              '<div class="ae-mz-kpi-card">' +
                '<div class="ae-mz-kpi-lbl' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Total Time Spent', 'کل وقت')) + '</div>' +
                '<div class="ae-mz-kpi-val">' + esc(formatTotalDuration(stats.totalSec)) + '</div>' +
                '<div class="ae-mz-kpi-hint' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Today: ' + formatTotalDuration(stats.todaySec), 'آج: ' + formatTotalDuration(stats.todaySec))) + '</div>' +
              '</div>' +
              '<div class="ae-mz-kpi-card">' +
                '<div class="ae-mz-kpi-lbl' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Avg Session Time', 'اوسط دورانیہ')) + '</div>' +
                '<div class="ae-mz-kpi-val">' + esc(stats.loggedCount ? formatSessionDuration(stats.avgSec) : L('0m', '0 منٹ')) + '</div>' +
              '</div>' +
              '<div class="ae-mz-kpi-card">' +
                '<div class="ae-mz-kpi-lbl' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Longest Sitting', 'طویل ترین نشست')) + '</div>' +
                '<div class="ae-mz-kpi-val">' + esc(stats.longestSec ? formatSessionDuration(stats.longestSec) : L('0m', '0 منٹ')) + '</div>' +
                '<div class="ae-mz-kpi-hint' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('30d active: ' + stats.activeDays30 + '/30 days', '30 دن میں ' + stats.activeDays30 + ' فعال دن')) + '</div>' +
              '</div>' +
            '</div>' +
            (stats.legacySessions > 0 && dashRange === 'all'
              ? '<div style="font-size:0.78rem;color:var(--mz-muted);margin:-4px 0 12px;padding:8px 12px;border-radius:11px;background:var(--mz-card);border:1px dashed var(--mz-border);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(L(
                    'Includes ' + stats.legacySessions + ' earlier sessions.',
                    'اس میں ' + stats.legacySessions + ' سابقہ نشستیں شامل ہیں۔'
                  )) +
                '</div>'
              : '');
          }
        },
        {
          fid: 'muraqaba_hist_14d',
          isChartPair: true,
          render: function (inGrid) {
            return '<section class="ae-mz-card"' + (inGrid ? ' style="margin-bottom:0;"' : '') + '>' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">' +
                '<h3 style="margin:0;font-size:0.96rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(mzTitle('muraqaba_hist_14d', '14-Day Daily Muraqaba Time (min)', 'گزشتہ 14 دن کا روزانہ مراقبہ (منٹ)')) +
                '</h3>' +
                (function () {
                  var actDays = stats.daily14.filter(function (d) { return d.mins > 0; });
                  var sumM = actDays.reduce(function (acc, d) { return acc + d.mins; }, 0);
                  var avgM = actDays.length ? Math.round(sumM / actDays.length) : 0;
                  return '<span style="font-size:0.74rem;color:var(--mz-muted);display:inline-flex;align-items:center;gap:8px;">' +
                    (avgM > 0 ? '<span style="padding:2px 8px;border-radius:999px;background:var(--accent-soft,rgba(229,184,99,0.16));color:var(--mz-gold);font-weight:700;">' + esc(L('Avg ' + avgM + 'm/day', 'اوسط ' + avgM + ' منٹ')) + '</span>' : '') +
                    '<span>' + esc(L('Tap any bar', 'بار پر ٹیپ کریں')) + '</span>' +
                  '</span>';
                })() +
              '</div>' +
              buildMuraqabaDailyBarsSVG(stats.daily14, dashSelectedDay) +
              (selectedDayObj
                ? '<div class="ae-mz-day-callout">' +
                    '<span><strong>' + esc(formatShortDateLabel(selectedDayObj.key)) + '</strong> (' + esc(selectedDayObj.key) + ')</span>' +
                    '<span style="font-weight:700;color:var(--mz-gold);">' + esc(selectedDayObj.sessions + ' ' + L('sessions', 'نشستیں') + ' · ' + formatTotalDuration(selectedDayObj.totalSec)) + '</span>' +
                  '</div>'
                : '') +
            '</section>';
          }
        },
        {
          fid: 'muraqaba_hist_bysabaq',
          isChartPair: true,
          render: function (inGrid) {
            return '<section class="ae-mz-card"' + (inGrid ? ' style="margin-bottom:0;"' : '') + '>' +
              '<h3 style="margin:0 0 6px;font-size:0.96rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(mzTitle('muraqaba_hist_bysabaq', 'Time & Sessions by Sabaq', 'ہر سبق کا وقت اور نشستیں')) +
              '</h3>' +
              '<div class="ae-mz-donut-layout">' +
                buildMuraqabaDonutSVG(stats.bySabaq, stats.totalSec) +
                '<div class="ae-mz-sabaq-bars">' +
                  rankedSabaq.map(function (row) {
                    var dot = 'background:' + row.lat.color + ';border:1px solid ' + row.lat.ring + ';';
                    var fillCol = row.lat.id === 'khafi' ? '#475569' : (row.lat.id === 'sirr' ? '#94A3B8' : row.lat.color);
                    return '<div class="ae-mz-sabaq-brow">' +
                      '<div class="ae-mz-sabaq-btop">' +
                        '<span class="ae-mz-sabaq-bname">' +
                          '<span class="ae-mz-pill-dot" style="' + dot + '"></span>' +
                          '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(row.lat.num + '. ' + L(row.lat.shortEn, row.lat.shortUr)) + '</span>' +
                        '</span>' +
                        '<span class="ae-mz-sabaq-bmeta">' + esc(row.count + 'x · ' + formatTotalDuration(row.totalSec) + (row.pct > 0 ? ' (' + row.pct + '%)' : '')) + '</span>' +
                      '</div>' +
                      '<div class="ae-mz-bar-track" style="height:6px;margin-top:2px;"><div class="ae-mz-bar-fill" style="width:' + row.pct + '%;background:' + fillCol + ';"></div></div>' +
                    '</div>';
                  }).join('') +
                '</div>' +
              '</div>' +
            '</section>';
          }
        },
        {
          fid: 'muraqaba_hist_heatmap',
          render: function () {
            return '<section class="ae-mz-card">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
                '<h3 style="margin:0;font-size:0.96rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(mzTitle('muraqaba_hist_heatmap', 'Last 30 Days', 'گزشتہ 30 دن')) +
                '</h3>' +
                '<span style="font-size:0.74rem;color:var(--mz-muted);">' + esc(L('0m · 1-15m · 16-30m · 31-60m · 60m+', '0 · 1-15 · 16-30 · 31-60 · 60+ منٹ')) + '</span>' +
              '</div>' +
              '<div class="ae-mz-mheatmap">' +
                stats.daily30.map(function (d) {
                  var cls = d.mins >= 60 ? ' m4' : (d.mins >= 31 ? ' m3' : (d.mins >= 16 ? ' m2' : (d.mins > 0 ? ' m1' : '')));
                  return '<div class="ae-mz-mhcell' + cls + (d.isToday ? ' today' : '') + '" title="' + esc(d.key + ': ' + d.sessions + ' sessions, ' + formatTotalDuration(d.totalSec)) + '">' +
                    '<span>' + d.dayNum + '</span>' +
                    (d.mins > 0 ? '<span style="font-size:0.56rem;opacity:0.9;">' + d.mins + 'm</span>' : '') +
                  '</div>';
                }).join('') +
              '</div>' +
            '</section>';
          }
        },
        {
          fid: 'muraqaba_hist_log',
          render: function () {
            return '<section class="ae-mz-card">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
                '<h3 style="margin:0;font-size:0.98rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(mzTitle('muraqaba_hist_log', 'Session History', 'نشستوں کا ریکارڈ') + ' (' + filteredLogs.length + ')') +
                '</h3>' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-sm ae-mz-btn-primary" id="mz-dash-manual-toggle">' +
                  esc(dashManualOpen ? L('Close Form', 'فارم بند کریں') : L('+ Log Past Session', '+ پچھلی نشست درج کریں')) +
                '</button>' +
              '</div>' +

              (dashManualOpen
                ? '<div class="ae-mz-manual-form">' +
                    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;">' +
                      '<div>' +
                        '<label for="mz-man-sabaq" style="display:block;font-size:0.76rem;font-weight:700;color:var(--mz-muted);margin-bottom:4px;">' + esc(L('Sabaq', 'سبق')) + '</label>' +
                        '<select id="mz-man-sabaq" class="ae-mz-select" style="min-height:42px;padding:6px 10px;font-size:0.86rem;">' +
                          LATAIF.map(function (lf) {
                            return '<option value="' + lf.id + '"' + (lf.id === m.muraqabaLatifa ? ' selected' : '') + '>' + esc(lf.num + '. ' + L(lf.en, lf.ur)) + '</option>';
                          }).join('') +
                        '</select>' +
                      '</div>' +
                      '<div>' +
                        '<label for="mz-man-mins" style="display:block;font-size:0.76rem;font-weight:700;color:var(--mz-muted);margin-bottom:4px;">' + esc(L('Duration (minutes)', 'دورانیہ (منٹ)')) + '</label>' +
                        '<input type="number" id="mz-man-mins" class="ae-mz-input" style="min-height:42px;" min="1" max="240" value="' + getSabaqMin(m, m.muraqabaLatifa) + '"/>' +
                      '</div>' +
                      '<div>' +
                        '<label for="mz-man-date" style="display:block;font-size:0.76rem;font-weight:700;color:var(--mz-muted);margin-bottom:4px;">' + esc(L('Date', 'تاریخ')) + '</label>' +
                        '<input type="date" id="mz-man-date" class="ae-mz-input" style="min-height:42px;" max="' + todayKey() + '" value="' + todayKey() + '"/>' +
                      '</div>' +
                    '</div>' +
                    '<input type="text" id="mz-man-sabaq-num" class="ae-mz-input" style="min-height:42px;" maxlength="60" value="' + esc(cleanText(m.lastCustomSabaqNo || '')) + '" placeholder="' + esc(L('Sabaq Number (Optional) e.g. Sabaq 3 or Nafi-o-Isbat', 'سبق نمبر (اختیاری) مثلاً سبق 3 یا نفی و اثبات')) + '"/>' +
                    '<input type="text" id="mz-man-note" class="ae-mz-input" style="min-height:42px;" maxlength="200" placeholder="' + esc(L('Optional note (e.g., After Fajr, deep peace)...', 'اختیاری نوٹ (مثلاً فجر کے بعد، قلبی سکون)...')) + '"/>' +
                    '<div class="ae-mz-btn-row">' +
                      '<button type="button" class="ae-mz-btn ae-mz-btn-sm ae-mz-btn-gold" id="mz-man-save">' + SVG.check + ' <span>' + esc(L('Save Session', 'نشست محفوظ کریں')) + '</span></button>' +
                    '</div>' +
                  '</div>'
                : '') +

              '<div class="ae-mz-pill-row" style="margin:4px 0 12px;gap:6px;" role="group" aria-label="' + esc(L('Filter sessions by Sabaq', 'سبق کے لحاظ سے فلٹر')) + '">' +
                '<button type="button" class="ae-mz-pill' + (dashSabaqFilter === 'all' ? ' active' : '') + '" data-dash-sabaq="all" style="min-height:36px;padding:4px 11px;font-size:0.78rem;">' + esc(L('All Sabaqs', 'تمام اسباق')) + '</button>' +
                LATAIF.map(function (lf) {
                  var act = dashSabaqFilter === lf.id;
                  return '<button type="button" class="ae-mz-pill' + (act ? ' active' : '') + '" data-dash-sabaq="' + lf.id + '" style="min-height:36px;padding:4px 10px;font-size:0.78rem;">' +
                    '<span class="ae-mz-pill-dot" style="background:' + lf.color + ';border:1px solid ' + lf.ring + ';"></span>' +
                    '<span>' + esc(lf.num + '. ' + L(lf.shortEn, lf.shortUr)) + '</span>' +
                  '</button>';
                }).join('') +
              '</div>' +

              (visibleLogs.length
                ? visibleLogs.map(function (s) {
                    var lf = getLatifaById(s.sabaqId);
                    var badgeStyle = 'background:' + lf.color + ';color:' + lf.textColor + ';border:1px solid ' + lf.ring + ';';
                    var timeWindow = (s.startTime || '') + (s.endTime ? (' - ' + s.endTime) : '');
                    var targetDiff = s.plannedSec && Math.abs((s.actualSec || 0) - s.plannedSec) >= 60;
                    var earlyCls = s.status === 'quit-saved' ? ' is-early' : '';
                    return '<div class="ae-mz-session-item">' +
                      '<div class="ae-mz-session-left">' +
                        '<span class="ae-mz-session-badge" style="' + badgeStyle + '">' + lf.num + '</span>' +
                        '<div style="min-width:0;flex:1;">' +
                          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                            '<span style="font-weight:700;font-size:0.9rem;color:var(--mz-text);line-height:1.3;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                              esc(L('Sabaq ' + lf.num + ' · ' + lf.en, 'سبق ' + lf.num + ' · ' + lf.ur)) +
                            '</span>' +
                            (s.customSabaqNo ? '<span class="ae-mz-sabaq-pill-tag">' + escClean(s.customSabaqNo) + '</span>' : '') +
                          '</div>' +
                          '<div style="font-size:0.76rem;color:var(--mz-muted);margin-top:2px;">' +
                            esc(formatShortDateLabel(s.date) + ' · ' + s.date + (timeWindow ? (' · ' + timeWindow) : '')) +
                          '</div>' +
                          (s.note ? '<div style="font-size:0.8rem;color:var(--mz-text);margin-top:5px;line-height:1.4;">' + escClean(s.note) + '</div>' : '') +
                        '</div>' +
                      '</div>' +
                      '<div class="ae-mz-session-right">' +
                        '<div class="ae-mz-session-dur">' + esc(formatSessionDuration(s.actualSec)) + '</div>' +
                        (targetDiff ? '<div style="font-size:0.7rem;color:var(--mz-muted);">' + esc(L('Target ' + formatMinPill(Math.round(s.plannedSec / 60)), 'ہدف ' + formatMinPill(Math.round(s.plannedSec / 60)))) + '</div>' : '') +
                        '<span class="ae-mz-session-tag' + earlyCls + '">' + esc(formatSessionStatusLabel(s.status)) + '</span>' +
                        '<button type="button" data-del-mq="' + esc(s.id) + '" style="border:none;background:transparent;color:var(--danger,#9f1239);font-size:0.74rem;font-weight:700;cursor:pointer;padding:4px 2px;margin-top:2px;">' + esc(L('Delete', 'حذف')) + '</button>' +
                      '</div>' +
                    '</div>';
                  }).join('') +
                  (filteredLogs.length > 12
                    ? '<button type="button" class="ae-mz-btn" id="mz-dash-toggle-all" style="width:100%;margin-top:6px;">' +
                        esc(dashShowAllLogs
                          ? L('Show Recent 12 Sessions', 'حالیہ 12 نشستیں دکھائیں')
                          : L('View All ' + filteredLogs.length + ' Sessions', 'تمام ' + filteredLogs.length + ' نشستیں دیکھیں')) +
                      '</button>'
                    : '')
                : '<div style="text-align:center;padding:24px 12px;color:var(--mz-muted);font-size:0.86rem;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(L('No Muraqaba sessions logged in this view yet. Complete a sitting or tap "+ Log Past Session" above.', 'ابھی تک اس حصے میں کوئی نشست درج نہیں ہوئی۔ مراقبہ مکمل کریں یا اوپر سے نشست درج کریں۔')) +
                  '</div>') +
            '</section>';
          }
        },
        {
          fid: 'muraqaba_hist_export',
          render: function () {
            return '<section class="ae-mz-card">' +
              '<h3 style="margin:0 0 6px;font-size:0.96rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(mzTitle('muraqaba_hist_export', 'Export Muraqaba Report', 'مراقبہ رپورٹ ایکسپورٹ کریں')) +
              '</h3>' +
              '<p style="margin:0 0 10px;font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(L('Share your session counts, per-Sabaq times, and full session log with your Shaykh or save in My Report.', 'اپنی نشستوں کی تعداد، ہر سبق کا وقت اور کل دورانیہ پی ڈی ایف یا سی ایس وی میں محفوظ کریں۔')) +
              '</p>' +
              '<div class="ae-mz-btn-row">' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-dash-pdf">' + SVG.print + ' <span>' + esc(L('Download PDF', 'پی ڈی ایف ڈاؤن لوڈ')) + '</span></button>' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-gold" id="mz-dash-copy">' + SVG.copy + ' <span>' + esc(L('Copy Summary', 'خلاصہ کاپی')) + '</span></button>' +
                '<button type="button" class="ae-mz-btn" id="mz-dash-csv">' + SVG.download + ' <span>' + esc(L('Export CSV', 'CSV ڈاؤن لوڈ')) + '</span></button>' +
              '</div>' +
            '</section>';
          }
        }
      ], 'fid');

      if (!histBlocks.length) {
        return liveRunningStrip + mzEmptyTabsHTML('No history sections are active right now.', 'اس وقت تاریخچہ کے کوئی حصے فعال نہیں ہیں۔');
      }

      var histOut = '';
      for (var hi = 0; hi < histBlocks.length; hi++) {
        if (histBlocks[hi].isChartPair && hi + 1 < histBlocks.length && histBlocks[hi + 1].isChartPair) {
          histOut += '<div class="ae-mz-dash-grid">' + histBlocks[hi].render(true) + histBlocks[hi + 1].render(true) + '</div>';
          hi += 1;
        } else {
          histOut += histBlocks[hi].render(false);
        }
      }
      return liveRunningStrip + histOut;
    }

    function paint() {
      var visTabs = getVisibleMuraqabaTabs();
      var allStats = computeMuraqabaStats(m, 'all');
      var famBarHtml = (AE.Sulooq && typeof AE.Sulooq.renderMemberSwitcherBar === 'function')
        ? AE.Sulooq.renderMemberSwitcherBar()
        : '';

      if (!visTabs.length) {
        root.innerHTML =
          '<div class="ae-mz-wrap ae-mz-mq-wrap">' +
            famBarHtml +
            mzEmptyTabsHTML() +
          '</div>';
        if (AE.Sulooq && typeof AE.Sulooq.bindMemberSwitcherBar === 'function') {
          AE.Sulooq.bindMemberSwitcherBar(root, function () {
            m = ensureState().mamulat;
            loadActiveSabaqTime();
            paint();
          });
        }
        return;
      }

      if (!visTabs.some(function (t) { return t.key === activeView; })) {
        activeView = visTabs[0].key;
      }
      var viewStats = activeView === 'dashboard' ? computeMuraqabaStats(m, dashRange) : allStats;

      root.innerHTML =
        '<div class="ae-mz-wrap ae-mz-mq-wrap">' +
          famBarHtml +
          buildModeBarHTML(allStats.lifetimeSessions, visTabs) +
          (activeView === 'practice'
            ? buildPracticeHTML(allStats)
            : (activeView === 'ashghaal' ? buildAshghaalTabHTML() : buildDashboardHTML(viewStats))) +
        '</div>';

      if (AE.Sulooq && typeof AE.Sulooq.bindMemberSwitcherBar === 'function') {
        var outgoingMemberId = getActiveMemberId();
        AE.Sulooq.bindMemberSwitcherBar(root, function () {
          if (isMuraqabaCycleActive()) {
            var liveRemOut = (running && endAt > 0) ? Math.max(0, Math.ceil((endAt - Date.now()) / 1000)) : remaining;
            persistMuraqabaTimerSnapshot({
              sabaqId: m.muraqabaLatifa,
              totalSec: totalSec,
              startedAt: sessionStartedAt || Date.now(),
              pausedRemaining: Math.max(0, Math.min(totalSec, liveRemOut)),
              endAt: running ? endAt : 0,
              running: Boolean(running),
              hasStartedThisCycle: true,
              multiQueue: multiQueue.slice(),
              multiIdx: multiIdx,
              customSabaqNo: getActiveCustomSabaqNo(),
              savedAt: Date.now()
            }, outgoingMemberId);
          }
          stopTimer(false, { keepPersisted: true });
          stopMuraqabaVoice3x();
          voicePreviewSlot = '';
          lastCompletedBanner = null;
          m = ensureState().mamulat;
          loadActiveSabaqTime();
          paint();
        });
      }

      /* Top Mode Switcher + Quick Dashboard Jump Buttons */
      root.querySelectorAll('[data-mq-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextTab = btn.getAttribute('data-mq-tab');
          if (visTabs.some(function (t) { return t.key === nextTab; })) {
            activeView = nextTab;
            haptic('light');
            paint();
          }
        });
      });

      root.querySelectorAll('[data-open-zoom]').forEach(function (zb) {
        zb.addEventListener('click', function () {
          openTorsoZoomModal(zb.getAttribute('data-open-zoom') || 'lataif', zb);
        });
      });
      root.querySelectorAll('[data-torso-zoom]').forEach(function (tf) {
        tf.addEventListener('click', function (ev) {
          if (ev.target && ev.target.closest('[data-latifa]')) return;
          openTorsoZoomModal(activeView === 'ashghaal' ? 'ashghaal' : 'lataif', tf);
        });
      });

      if (activeView === 'practice') {
        bindPracticeEvents();
      } else if (activeView === 'ashghaal') {
        root.querySelectorAll('[data-ashghaal]').forEach(function (ab) {
          ab.addEventListener('click', function () {
            var aid = ab.getAttribute('data-ashghaal');
            if (!aid || aid === activeAshghaalId) return;
            activeAshghaalId = aid;
            haptic('light');
            paint();
          });
        });
      } else {
        bindDashboardEvents(viewStats);
      }
    }

    function bindPracticeEvents() {
      /* Audio Options Inline Popover Toggle */
      var audioOptsBtn = root.querySelector('#mz-mq-audio-opts-btn');
      var audioDrawer = root.querySelector('#mz-mq-audio-drawer');
      if (audioOptsBtn && audioDrawer) {
        audioOptsBtn.addEventListener('click', function () {
          audioOptsOpen = !audioOptsOpen;
          audioDrawer.hidden = !audioOptsOpen;
          audioOptsBtn.classList.toggle('open', audioOptsOpen);
          audioOptsBtn.setAttribute('aria-expanded', audioOptsOpen ? 'true' : 'false');
          haptic('light');
        });
      }

      var bannerClose = root.querySelector('#mz-mq-banner-close');
      if (bannerClose) {
        bannerClose.addEventListener('click', function () {
          lastCompletedBanner = null;
          paint();
        });
      }

      /* Voice Alarm Toggle, Start Mode Selector & Individual Previews */
      var vTog = root.querySelector('#mz-mq-voice-toggle');
      if (vTog) {
        vTog.addEventListener('click', function () {
          m.muraqabaVoiceAlarm = m.muraqabaVoiceAlarm === false;
          saveState();
          if (m.muraqabaVoiceAlarm) {
            primeMuraqabaVoice3x(m.muraqabaStartMode);
            toast('Authentic Hazrat DB voice guidance & ending alarm enabled.', 'حضرت کی مستند آواز (آغاز و اختتام) فعال ہو گئی۔');
          } else {
            var pendingFn = transitionPendingNext;
            stopMuraqabaVoice3x();
            voicePreviewSlot = '';
            if (pendingFn) {
              transitionPendingNext = null;
              transitionTimeoutId = setTimeout(pendingFn, 400);
            }
            toast('Voice alarm muted.', 'آواز کا الارم بند کر دیا گیا۔');
          }
          haptic('light');
          paint();
        });
      }

      root.querySelectorAll('[data-start-mode]').forEach(function (mb) {
        mb.addEventListener('click', function () {
          var nextMode = mb.getAttribute('data-start-mode') === 'short' ? 'short' : 'guidance';
          if (m.muraqabaStartMode === nextMode) return;
          m.muraqabaStartMode = nextMode;
          saveState();
          haptic('light');
          toast(
            nextMode === 'guidance'
              ? 'Start audio set to Full Guidance + Allah 3x.'
              : 'Start audio set to Allah 3x Only.',
            nextMode === 'guidance'
              ? 'ابتدائی آواز مکمل طریقہ اور اللہ ×3 پر سیٹ ہو گئی۔'
              : 'ابتدائی آواز صرف اللہ ×3 پر سیٹ ہو گئی۔'
          );
          paint();
        });
      });

      var prevStartBtn = root.querySelector('#mz-mq-preview-start');
      if (prevStartBtn) {
        prevStartBtn.addEventListener('click', function () {
          haptic('light');
          var curPlay = getMuraqabaPlayingSlot() || voicePreviewSlot;
          if (curPlay === 'guidance' || curPlay === 'short' || curPlay === 'start') {
            stopMuraqabaVoice3x();
            voicePreviewSlot = '';
            syncVoiceButtonDOM();
          } else {
            stopAudioSafe();
            var startSlot = getActiveStartSlot();
            voicePreviewSlot = 'start';
            syncVoiceButtonDOM();
            playMuraqabaAudio(startSlot, {
              onEnd: function () {
                voicePreviewSlot = '';
                if (!disposed) syncVoiceButtonDOM();
              }
            });
          }
        });
      }

      var prevEndBtn = root.querySelector('#mz-mq-preview-end');
      if (prevEndBtn) {
        prevEndBtn.addEventListener('click', function () {
          haptic('light');
          var curPlay = getMuraqabaPlayingSlot() || voicePreviewSlot;
          if (curPlay === 'end') {
            var pendingFn = transitionPendingNext;
            stopMuraqabaVoice3x();
            voicePreviewSlot = '';
            syncVoiceButtonDOM();
            if (pendingFn) {
              transitionPendingNext = null;
              transitionTimeoutId = setTimeout(pendingFn, 350);
            }
          } else {
            stopAudioSafe();
            voicePreviewSlot = 'end';
            syncVoiceButtonDOM();
            playMuraqabaAudio('end', {
              onEnd: function () {
                voicePreviewSlot = '';
                if (!disposed) syncVoiceButtonDOM();
              }
            });
          }
        });
      }

      /* Optional Sabaq Number Field */
      var sabaqNumInp = root.querySelector('#mz-mq-sabaq-num');
      var sabaqNumClr = root.querySelector('#mz-mq-sabaq-num-clr');
      if (sabaqNumInp) {
        sabaqNumInp.addEventListener('input', function () {
          m.lastCustomSabaqNo = cleanText(sabaqNumInp.value).slice(0, 60);
          if (sabaqNumClr) sabaqNumClr.style.display = sabaqNumInp.value ? '' : 'none';
          saveState();
        });
      }
      if (sabaqNumClr) {
        sabaqNumClr.addEventListener('click', function () {
          m.lastCustomSabaqNo = '';
          if (sabaqNumInp) sabaqNumInp.value = '';
          sabaqNumClr.style.display = 'none';
          saveState();
          haptic('light');
        });
      }

      /* Delete Today's Session directly from Practice Tab */
      root.querySelectorAll('[data-del-today-mq]').forEach(function (db) {
        db.addEventListener('click', function () {
          var delId = db.getAttribute('data-del-today-mq');
          if (deleteMuraqabaSession(delId)) {
            haptic('light');
            toast('Session removed from today\'s log.', 'نشست آج کی فہرست سے حذف کر دی گئی۔');
            paint();
          }
        });
      });

      /* Visual Guide Mode Switcher (7 Sabaqs vs Ashghaal Guide) */
      root.querySelectorAll('[data-guide-mode]').forEach(function (gb) {
        gb.addEventListener('click', function () {
          var nextGm = gb.getAttribute('data-guide-mode') === 'ashghaal' ? 'ashghaal' : 'lataif';
          if (guideMode === nextGm) return;
          guideMode = nextGm;
          haptic('light');
          paint();
        });
      });

      /* Ashghaal Guide Selector */
      root.querySelectorAll('[data-ashghaal]').forEach(function (ab) {
        ab.addEventListener('click', function () {
          var aid = ab.getAttribute('data-ashghaal');
          if (!aid || aid === activeAshghaalId) return;
          activeAshghaalId = aid;
          haptic('light');
          paint();
        });
      });

      /* Prev / Next Dedicated Sabaq Navigation */
      function stepSabaq(delta) {
        if (running || hasStartedThisCycle || transitionPendingNext) {
          toast('End & Save or complete the active sitting before switching Sabaq.', 'سبق تبدیل کرنے سے پہلے جاری نشست ختم اور محفوظ یا مکمل کریں۔');
          return;
        }
        var visLataif = getVisibleLataif();
        var curIdx = 0;
        for (var si = 0; si < visLataif.length; si++) {
          if (visLataif[si].id === m.muraqabaLatifa) { curIdx = si; break; }
        }
        var nextIdx = (curIdx + delta + visLataif.length) % visLataif.length;
        m.muraqabaLatifa = visLataif[nextIdx].id;
        m.muraqabaMin = getSabaqMin(m, m.muraqabaLatifa);
        loadActiveSabaqTime();
        saveState();
        haptic('light');
        paint();
      }
      var prevSb = root.querySelector('#mz-prev-sabaq');
      var nextSb = root.querySelector('#mz-next-sabaq');
      if (prevSb) prevSb.addEventListener('click', function () { stepSabaq(-1); });
      if (nextSb) nextSb.addEventListener('click', function () { stepSabaq(1); });

      /* 7 Lataif / Sabaq Selection (loads that Sabaq's saved duration!) */
      root.querySelectorAll('[data-latifa]').forEach(function (b) {
        b.addEventListener('click', function () {
          var latId = b.getAttribute('data-latifa');
          if (!latId) return;
          var fromStrip = b.getAttribute('data-strip-latifa') === '1';
          if (guideMode === 'ashghaal') {
            guideMode = 'lataif';
          }
          if (running || hasStartedThisCycle || transitionPendingNext) {
            if (latId !== m.muraqabaLatifa) {
              toast('End & Save or complete the active sitting before switching Sabaq.', 'سبق تبدیل کرنے سے پہلے جاری نشست ختم اور محفوظ یا مکمل کریں۔');
            }
            return;
          }
          haptic('light');
          if (fromStrip && timerMode === 'sequence') {
            timerMode = 'simple';
          }
          m.muraqabaLatifa = latId;
          var sMin = getSabaqMin(m, latId);
          m.muraqabaMin = sMin;
          loadActiveSabaqTime();
          customOpen = false;
          lastCompletedBanner = null;
          saveState();
          paint();
        });
      });

      /* Duration Presets (saves specifically for the active Sabaq!) */
      root.querySelectorAll('[data-mins]').forEach(function (b) {
        b.addEventListener('click', function () {
          var picked = Number(b.getAttribute('data-mins')) || 15;
          stopTimer(false);
          stopMuraqabaVoice3x();
          voicePreviewSlot = '';
          setSabaqMin(m, m.muraqabaLatifa, picked);
          loadActiveSabaqTime();
          customOpen = false;
          saveState();
          haptic('light');
          paint();
        });
      });

      /* Custom Time Picker Controls */
      var custTog = root.querySelector('#mz-mq-custom-toggle');
      if (custTog) {
        custTog.addEventListener('click', function () {
          customOpen = !customOpen;
          haptic('light');
          paint();
        });
      }

      var custInp = root.querySelector('#mz-mq-custom-input');
      root.querySelectorAll('[data-custom-step]').forEach(function (sb) {
        sb.addEventListener('click', function () {
          if (!custInp) return;
          var delta = Number(sb.getAttribute('data-custom-step')) || 0;
          var nextV = Math.max(1, Math.min(240, (parseInt(custInp.value, 10) || 15) + delta));
          custInp.value = String(nextV);
          haptic('light');
        });
      });

      var custApply = root.querySelector('#mz-mq-custom-apply');
      if (custApply && custInp) {
        var applyCustomVal = function () {
          var val = Math.max(1, Math.min(240, Math.round(Number(custInp.value) || 15)));
          stopTimer(false);
          stopMuraqabaVoice3x();
          voicePreviewSlot = '';
          setSabaqMin(m, m.muraqabaLatifa, val);
          loadActiveSabaqTime();
          customOpen = false;
          saveState();
          haptic('success');
          toast(
            currentLatifa().shortEn + ' time set to ' + formatMinPill(val) + '.',
            currentLatifa().shortUr + ' کا وقت ' + formatMinPill(val) + ' مقرر ہو گیا۔'
          );
          paint();
        };
        custApply.addEventListener('click', applyCustomVal);
        custInp.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            applyCustomVal();
          }
        });
      }

      var applyAllBtn = root.querySelector('#mz-mq-apply-all');
      if (applyAllBtn) {
        applyAllBtn.addEventListener('click', function () {
          var val = custInp ? Math.max(1, Math.min(240, Math.round(Number(custInp.value) || activeMin))) : activeMin;
          stopTimer(false);
          stopMuraqabaVoice3x();
          voicePreviewSlot = '';
          LATAIF.forEach(function (lf) { setSabaqMin(m, lf.id, val); });
          loadActiveSabaqTime();
          customOpen = false;
          saveState();
          haptic('success');
          toast('Set ' + formatMinPill(val) + ' for all 7 Sabaqs.', 'تمام 7 اسباق کا وقت ' + formatMinPill(val) + ' مقرر ہو گیا۔');
          paint();
        });
      }

      /* 2-Mode Timer Switcher (Simple Timer vs Multi-Sabaq Sequence) */
      root.querySelectorAll('[data-timer-mode]').forEach(function (tb) {
        tb.addEventListener('click', function () {
          var nextTm = tb.getAttribute('data-timer-mode') === 'sequence' ? 'sequence' : 'simple';
          if (timerMode === nextTm) return;
          if (running || hasStartedThisCycle || transitionPendingNext) {
            toast('End & Save or finish the active sitting before switching timer mode.', 'ٹائمر موڈ بدلنے سے پہلے جاری نشست ختم اور محفوظ یا مکمل کریں۔');
            return;
          }
          timerMode = nextTm;
          customOpen = false;
          haptic('light');
          paint();
        });
      });

      /* Multi-Sabaq Sitting Planner Controls */
      root.querySelectorAll('[data-plan-toggle]').forEach(function (cb) {
        cb.addEventListener('click', function () {
          var lid = cb.getAttribute('data-plan-toggle');
          var list = Array.isArray(m.muraqabaPlan) ? m.muraqabaPlan.slice() : [];
          var idx = list.indexOf(lid);
          if (idx === -1) list.push(lid);
          else list.splice(idx, 1);
          var visLataif = getVisibleLataif();
          m.muraqabaPlan = visLataif.map(function (x) { return x.id; }).filter(function (id) { return list.indexOf(id) !== -1; });
          saveState();
          haptic('light');
          paint();
        });
      });

      root.querySelectorAll('[data-plan-step]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var lid = btn.getAttribute('data-plan-id');
          var step = Number(btn.getAttribute('data-plan-step')) || 0;
          var nextM = Math.max(1, Math.min(240, getSabaqMin(m, lid) + step));
          setSabaqMin(m, lid, nextM);
          if (lid === m.muraqabaLatifa && !running && !hasStartedThisCycle) {
            loadActiveSabaqTime();
          }
          saveState();
          haptic('light');
          paint();
        });
      });

      root.querySelectorAll('[data-plan-input]').forEach(function (inp) {
        inp.addEventListener('change', function () {
          var lid = inp.getAttribute('data-plan-input');
          var nextM = Math.max(1, Math.min(240, Math.round(Number(inp.value) || 15)));
          setSabaqMin(m, lid, nextM);
          if (lid === m.muraqabaLatifa && !running && !hasStartedThisCycle) {
            loadActiveSabaqTime();
          }
          saveState();
          paint();
        });
      });

      var startPlanBtn = root.querySelector('#mz-mq-start-plan');
      if (startPlanBtn) {
        startPlanBtn.addEventListener('click', function () {
          var visIds = getVisibleLataif().map(function (x) { return x.id; });
          var list = (Array.isArray(m.muraqabaPlan) ? m.muraqabaPlan.slice() : []).filter(function (id) {
            return visIds.indexOf(id) !== -1;
          });
          if (!list.length) return;
          stopTimer(false);
          multiQueue = list;
          multiIdx = 0;
          m.muraqabaLatifa = multiQueue[0];
          loadActiveSabaqTime();
          saveState();
          beginFreshStart(true);
        });
      }

      /* Main Timer Action Buttons */
      var tog = root.querySelector('#mz-mq-toggle');
      if (tog) {
        tog.addEventListener('click', function () {
          if (running) {
            stopTimer(true);
            haptic('light');
            paint();
          } else {
            beginFreshStart(multiQueue.length > 0);
          }
        });
      }

      /* Quit Session (Save Elapsed Time - NEVER Discards; skips phantom log if mid-transition) */
      var quitBtn = root.querySelector('#mz-mq-quit');
      if (quitBtn) {
        quitBtn.addEventListener('click', function () {
          var wasMidTransition = Boolean(transitionPendingNext);
          var liveRem = (running && endAt > 0) ? Math.max(0, Math.ceil((endAt - Date.now()) / 1000)) : remaining;
          var rawElapsed = Math.round(totalSec - liveRem);
          var startedTs = sessionStartedAt || (Date.now() - Math.max(1, rawElapsed) * 1000);
          var lat = currentLatifa();
          var sabaqNoVal = getActiveCustomSabaqNo();
          stopTimer(false);
          stopMuraqabaVoice3x();
          voicePreviewSlot = '';
          loadActiveSabaqTime();
          if (wasMidTransition) {
            haptic('light');
            toast(
              'Multi-Sabaq sequence ended. Completed Sabaqs are saved.',
              'مسلسل نشست ختم کر دی گئی۔ مکمل شدہ اسباق محفوظ ہیں۔'
            );
            paint();
            return;
          }
          var elapsedSec = Math.max(1, rawElapsed);
          var rec = recordMuraqabaSession({
            sabaqId: lat.id,
            customSabaqNo: sabaqNoVal,
            plannedSec: totalSec,
            actualSec: elapsedSec,
            startedAt: startedTs,
            endedAt: Date.now(),
            status: 'quit-saved'
          });
          lastCompletedBanner = {
            sabaqEn: lat.shortEn,
            sabaqUr: lat.stripUr || lat.shortUr,
            durText: formatSessionDuration(rec.actualSec) + ' · ' + L('Saved Early', 'قبل از وقت محفوظ'),
            nextEn: '',
            nextUr: ''
          };
          haptic('success', true);
          toast(
            'Session saved: ' + formatSessionDuration(rec.actualSec) + ' added to today\'s Muraqabah total.',
            'نشست محفوظ ہو گئی: ' + formatSessionDuration(rec.actualSec) + ' آج کے کل وقت میں شامل کر دیے گئے۔'
          );
          paint();
        });
      }

      var rst = root.querySelector('#mz-mq-reset');
      if (rst) {
        rst.addEventListener('click', function () {
          var hasElapsed = running || (hasStartedThisCycle && remaining < totalSec);
          if (hasElapsed && typeof global.confirm === 'function') {
            var okDiscard = global.confirm(L(
              'Reset timer without saving this session?',
              'کیا یہ نشست محفوظ کیے بغیر ٹائمر ری سیٹ کرنا ہے؟'
            ));
            if (!okDiscard) return;
          }
          stopTimer(false);
          stopMuraqabaVoice3x();
          voicePreviewSlot = '';
          loadActiveSabaqTime();
          lastCompletedBanner = null;
          haptic('light');
          paint();
        });
      }

      var comp = root.querySelector('#mz-mq-complete');
      if (comp) {
        comp.addEventListener('click', function () {
          var wasStarted = hasStartedThisCycle;
          var liveRem = (running && endAt > 0) ? Math.max(0, Math.ceil((endAt - Date.now()) / 1000)) : remaining;
          var elapsedSec = wasStarted ? Math.max(0, totalSec - liveRem) : 0;
          var actualToLog = (wasStarted && elapsedSec >= 10) ? elapsedSec : totalSec;
          var startedTs = wasStarted && sessionStartedAt ? sessionStartedAt : (Date.now() - actualToLog * 1000);
          var lat = currentLatifa();
          var sabaqNoVal = getActiveCustomSabaqNo();
          stopTimer(false);
          stopMuraqabaVoice3x();
          voicePreviewSlot = '';
          loadActiveSabaqTime();
          var rec = recordMuraqabaSession({
            sabaqId: lat.id,
            customSabaqNo: sabaqNoVal,
            plannedSec: totalSec,
            actualSec: actualToLog,
            startedAt: startedTs,
            endedAt: Date.now(),
            status: 'manual'
          });
          lastCompletedBanner = {
            sabaqEn: lat.shortEn,
            sabaqUr: lat.stripUr || lat.shortUr,
            durText: formatSessionDuration(rec.actualSec),
            nextEn: '',
            nextUr: ''
          };
          haptic('success', true);
          toast(
            'Muraqaba logged (' + lat.shortEn + ' · ' + formatSessionDuration(rec.actualSec) + ').',
            'آج کا مراقبہ درج ہو گیا (' + lat.shortUr + ' · ' + formatSessionDuration(rec.actualSec) + ')۔'
          );
          paint();
        });
      }

      var repBtn = root.querySelector('#mz-goto-report');
      if (repBtn) {
        repBtn.addEventListener('click', function () {
          stopTimer(false);
          AE.navigate('mamulat-report');
        });
      }
    }

    function bindDashboardEvents(viewStats) {
      root.querySelectorAll('[data-dash-range]').forEach(function (b) {
        b.addEventListener('click', function () {
          dashRange = b.getAttribute('data-dash-range') || '30d';
          dashShowAllLogs = false;
          haptic('light');
          paint();
        });
      });

      root.querySelectorAll('[data-mq-day]').forEach(function (col) {
        var selectDay = function () {
          dashSelectedDay = col.getAttribute('data-mq-day') || todayKey();
          haptic('light');
          paint();
        };
        col.addEventListener('click', selectDay);
        col.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            selectDay();
          }
        });
      });

      root.querySelectorAll('[data-dash-sabaq]').forEach(function (b) {
        b.addEventListener('click', function () {
          dashSabaqFilter = b.getAttribute('data-dash-sabaq') || 'all';
          dashShowAllLogs = false;
          haptic('light');
          paint();
        });
      });

      var manTog = root.querySelector('#mz-dash-manual-toggle');
      if (manTog) {
        manTog.addEventListener('click', function () {
          dashManualOpen = !dashManualOpen;
          haptic('light');
          paint();
        });
      }

      var manSave = root.querySelector('#mz-man-save');
      if (manSave) {
        manSave.addEventListener('click', function () {
          var sSel = root.querySelector('#mz-man-sabaq');
          var mInp = root.querySelector('#mz-man-mins');
          var dInp = root.querySelector('#mz-man-date');
          var snInp = root.querySelector('#mz-man-sabaq-num');
          var nInp = root.querySelector('#mz-man-note');
          var sid = sSel ? sSel.value : 'qalb';
          var mins = Math.max(1, Math.min(240, Math.round(Number(mInp && mInp.value) || 15)));
          var dt = (dInp && dInp.value && /^\d{4}-\d{2}-\d{2}$/.test(dInp.value)) ? dInp.value : todayKey();
          var customSabaqNo = snInp ? cleanText(snInp.value).trim().slice(0, 60) : '';
          var note = nInp ? nInp.value.trim() : '';
          var sec = mins * 60;
          recordMuraqabaSession({
            sabaqId: sid,
            customSabaqNo: customSabaqNo,
            date: dt,
            plannedSec: sec,
            actualSec: sec,
            status: 'manual',
            note: note
          });
          dashManualOpen = false;
          haptic('success', true);
          toast('Past Muraqaba session logged.', 'پچھلی نشست محفوظ ہو گئی۔');
          paint();
        });
      }

      root.querySelectorAll('[data-del-mq]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-del-mq');
          if (deleteMuraqabaSession(id)) {
            haptic('light');
            toast('Session entry deleted.', 'نشست کا ریکارڈ حذف کر دیا گیا۔');
            paint();
          }
        });
      });

      var togAll = root.querySelector('#mz-dash-toggle-all');
      if (togAll) {
        togAll.addEventListener('click', function () {
          dashShowAllLogs = !dashShowAllLogs;
          paint();
        });
      }

      var pdfBtn = root.querySelector('#mz-dash-pdf');
      if (pdfBtn) {
        pdfBtn.addEventListener('click', function () {
          haptic('light');
          printOrShareHtmlPdf(buildMuraqabaReportPdfHtml(m, dashRange), 'al-ehsan-muraqaba-report-' + todayKey() + '.pdf');
        });
      }

      var copyBtn = root.querySelector('#mz-dash-copy');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          copyStr(buildMuraqabaExportText(m, dashRange), 'Muraqaba report copied.', 'مراقبہ رپورٹ کاپی ہو گئی۔');
        });
      }

      var csvBtn = root.querySelector('#mz-dash-csv');
      if (csvBtn) {
        csvBtn.addEventListener('click', function () {
          downloadPlainFile('al-ehsan-muraqaba-' + todayKey() + '.csv', buildMuraqabaCsv(viewStats.filtered), 'text/csv;charset=utf-8');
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
    var rec = global.AERecitation;
    setBar('Tasbiyat', 'تسبیحات و ختمات', 'mamulat', { showSearch: false });

    var activeTab = resolveTasbiyatTab(params);
    var loadedTopics = {};
    var activeKhatmViewTopic = null;
    var disposed = false;
    var activeToolbarCleanup = null;
    var onTasbiyatAudioChange = function () {
      var bodyEl = root.querySelector('#mz-tasbiyat-body');
      if (!bodyEl) return;
      if (activeTab === 'awrad') {
        syncAwradAudioDOM(bodyEl);
      } else if (activeKhatmViewTopic || loadedTopics[activeTab]) {
        syncTopicAudioDOM(bodyEl, activeKhatmViewTopic || loadedTopics[activeTab], activeTab);
      }
    };
    document.addEventListener('ae:audio-change', onTasbiyatAudioChange);
    activeCleanups.push(function () {
      disposed = true;
      if (activeToolbarCleanup) { activeToolbarCleanup(); activeToolbarCleanup = null; }
      document.removeEventListener('ae:audio-change', onTasbiyatAudioChange);
    });

    function getVisibleAwrad() {
      return mzOrder(DAILY_AWRAD, 'fid');
    }

    function getAwradCount(item) {
      if (m.awradCounts && typeof m.awradCounts[item.id] === 'number') {
        return Math.max(0, Math.min(item.target, m.awradCounts[item.id]));
      }
      return m.awradChecks[item.id] ? item.target : 0;
    }

    function countAwradDone(list) {
      var arr = list || getVisibleAwrad();
      var c = 0;
      for (var i = 0; i < arr.length; i++) {
        if (getAwradCount(arr[i]) >= arr[i].target) c++;
      }
      return c;
    }

    function syncAwradAudioDOM(bodyEl) {
      var btns = bodyEl.querySelectorAll('[data-awrad-audio]');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        var url = b.getAttribute('data-awrad-audio') || '';
        var playing = url && isAudioPlayingUrl(url);
        b.classList.toggle('is-playing', !!playing);
        b.innerHTML = (playing ? SVG.stop : SVG.play) + '<span>' + esc(playing ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span>';
        var card = b.closest('.ae-rec-card');
        if (card) card.classList.toggle('is-playing', !!playing);
      }
    }

    function getVisibleTasbiyatTabs(mashaikhOn) {
      var defs = [
        { fid: 'tasbiyat_tab_awrad', key: 'awrad', en: 'Daily Awrad', ur: 'روزانہ اوراد' }
      ];
      if (mashaikhOn) {
        defs.push({ fid: 'tasbiyat_tab_khwajagan', key: 'khatm-khwajagan', en: "Khatm-e-Jami' Khwajagan", ur: 'ختمِ جمیع خواجگان', isMashaikhBadge: true });
      }
      defs.push({ fid: 'tasbiyat_tab_khatmat', key: 'khatmat-sharifah', en: 'Khatmat-e-Sharifah', ur: 'ختماتِ شریفہ' });
      return mzOrder(defs, 'fid');
    }

    function paint() {
      if (activeToolbarCleanup) { activeToolbarCleanup(); activeToolbarCleanup = null; }
      var mashaikhOn = isMashaikh();
      var visTabs = getVisibleTasbiyatTabs(mashaikhOn);
      var keepMashaikhGateView = (activeTab === 'khatm-khwajagan' && !mashaikhOn && mzVis('tasbiyat_tab_khwajagan'));

      if (!visTabs.length && !keepMashaikhGateView) {
        root.innerHTML =
          '<div class="ae-mz-wrap ae-rec-column">' +
            mzEmptyTabsHTML() +
          '</div>';
        return;
      }

      if (!keepMashaikhGateView && !visTabs.some(function (t) { return t.key === activeTab; })) {
        activeTab = visTabs[0].key;
      }

      root.innerHTML =
        '<div class="ae-mz-wrap ae-rec-column">' +
          '<div class="ae-mz-tabs" role="tablist">' +
            visTabs.map(function (t) {
              var isAct = activeTab === t.key;
              return '<button type="button" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '" class="ae-mz-tab' + (isAct ? ' active' : '') + '" data-tab="' + t.key + '">' +
                (t.isMashaikhBadge
                  ? '<span>' + esc(mzTitle(t.fid, t.en, t.ur)) + '</span>' + buildMashaikhBadgeHTML()
                  : esc(mzTitle(t.fid, t.en, t.ur))) +
              '</button>';
            }).join('') +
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
      if (activeToolbarCleanup) { activeToolbarCleanup(); activeToolbarCleanup = null; }
      activeKhatmViewTopic = null;
      var showDisplayBar = mzVis('tasbiyat_display_bar');
      var visAwrad = getVisibleAwrad();
      var doneCnt = countAwradDone(visAwrad);
      var doneAll = !!m.todayDone.tasbiyat;
      var byId = {};
      visAwrad.forEach(function (it) { byId[it.id] = it; });

      var mastheadHTML = (rec && typeof rec.renderMastheadHTML === 'function')
        ? rec.renderMastheadHTML({
            kicker: L("Daily Ma'mulat", 'روزانہ معمولات'),
            title: mzTitle('tasbiyat_tab_awrad', 'Daily Awrad', 'روزانہ اوراد'),
            subtitle: L('Essential daily remembrance of the Naqshbandi Silsilah', 'سلسلہ عالیہ نقشبندیہ کے مسنون روزانہ اوراد'),
            done: doneCnt,
            total: visAwrad.length,
            totalLabelEn: 'completed',
            totalLabelUr: 'مکمل',
            resetHTML: (showDisplayBar && visAwrad.length) ? '<button type="button" class="ae-rec-tb-btn is-ghost" id="mz-awrad-reset">' + esc(L('Reset', 'دوبارہ')) + '</button>' : ''
          })
        : '';

      body.innerHTML =
        mastheadHTML +
        '<div id="mz-awrad-list">' +
          (visAwrad.length
            ? visAwrad.map(function (item, idx) {
                var cur = getAwradCount(item);
                var isDone = cur >= item.target;
                var stepLbl = padStep(idx + 1);
                var dispTitle = mzTitle(item.fid, item.titleEn, item.titleUr);
                var audioUrl = resolveLocalAudio(item.arabic, item.audio, '');
                var playingThis = isAudioPlayingUrl(audioUrl);
                var audioBtnHTML = audioUrl
                  ? '<button type="button" class="ae-rec-audio-pill' + (playingThis ? ' is-playing' : '') + '" data-awrad-audio="' + esc(audioUrl) + '" data-awrad-lbl="' + esc(dispTitle) + '">' +
                      (playingThis ? SVG.stop : SVG.play) + '<span>' + esc(playingThis ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span>' +
                    '</button>'
                  : '';
                var layersHTML = (rec && typeof rec.renderLayersHTML === 'function')
                  ? rec.renderLayersHTML({ tr: item.tr, en: item.en, ur: item.ur, repeat: item.target })
                  : '';
                var dockHTML = (rec && typeof rec.renderCounterDockHTML === 'function')
                  ? rec.renderCounterDockHTML({
                      key: item.id,
                      cur: cur,
                      max: item.target,
                      showTasbeeh: item.target >= 33,
                      tasbeehAttrs: 'data-awrad-tasbeeh="' + esc(item.id) + '" data-open-tasbeeh-custom="' + esc(item.id) + '"',
                      audioBtnHTML: audioBtnHTML
                    })
                  : '';

                return '<article class="ae-rec-card' + (isDone ? ' is-done' : '') + (playingThis ? ' is-playing' : '') + '" data-rec-key="awrad_' + esc(item.id) + '" data-awrad-card="' + esc(item.id) + '">' +
                  '<div class="ae-rec-card-head">' +
                    '<button type="button" class="ae-rec-medallion is-interactive' + (isDone ? ' is-done' : '') + '" data-awrad-chk="' + esc(item.id) + '" data-rec-step-label="' + stepLbl + '" aria-pressed="' + (isDone ? 'true' : 'false') + '" aria-label="' + esc(L('Toggle ', 'مکمل کریں ') + dispTitle) + '">' +
                      (isDone ? SVG.check : stepLbl) +
                    '</button>' +
                    '<div class="ae-rec-card-titles">' +
                      '<h3 class="ae-rec-card-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(dispTitle) + '</h3>' +
                    '</div>' +
                    '<div class="ae-rec-card-actions">' +
                      '<button type="button" class="ae-rec-icon-btn" data-awrad-copy="' + esc(item.id) + '" aria-label="' + esc(L('Copy dhikr', 'ذکر کاپی کریں')) + '" title="' + esc(L('Copy dhikr', 'ذکر کاپی کریں')) + '">' + SVG.copy + '</button>' +
                    '</div>' +
                  '</div>' +
                  '<div class="ae-rec-ar-well ae-ar" lang="ar" dir="rtl">' + esc(item.arabic) + '</div>' +
                  layersHTML +
                  dockHTML +
                '</article>';
              }).join('')
            : mzEmptyTabsHTML('No Daily Awrad items are active right now.', 'اس وقت کوئی روزانہ ورد فعال نہیں ہے۔')) +
        '</div>' +
        '<div class="ae-rec-card" style="padding:14px 16px;">' +
          '<button type="button" class="ae-mz-btn ' + (doneAll ? 'ae-mz-btn-gold' : 'ae-mz-btn-primary') + '" id="mz-mark-tasbiyat" style="width:100%;">' +
            SVG.check + ' <span>' + esc(doneAll ? L('Daily Tasbiyat Completed Today', 'آج کی تسبیحات مکمل ہو چکیں') : L('Mark Daily Tasbiyat Complete', 'آج کی تسبیحات مکمل درج کریں')) + '</span>' +
          '</button>' +
        '</div>';

      if (!showDisplayBar) {
        var awradTb = body.querySelector('.ae-rec-toolbar');
        if (awradTb && awradTb.parentNode) awradTb.parentNode.removeChild(awradTb);
      }

      if (rec && typeof rec.bindToolbarControls === 'function') {
        activeToolbarCleanup = rec.bindToolbarControls(body);
      }

      function syncMarkTasbiyatBtn() {
        var btn = body.querySelector('#mz-mark-tasbiyat');
        if (!btn) return;
        var done = !!m.todayDone.tasbiyat;
        btn.classList.toggle('ae-mz-btn-gold', done);
        btn.classList.toggle('ae-mz-btn-primary', !done);
        btn.innerHTML = SVG.check + ' <span>' + esc(done ? L('Daily Tasbiyat Completed Today', 'آج کی تسبیحات مکمل ہو چکیں') : L('Mark Daily Tasbiyat Complete', 'آج کی تسبیحات مکمل درج کریں')) + '</span>';
      }

      function setAwradValue(cardEl, item, nextVal, fbKind, autoAdv) {
        var clamped = Math.max(0, Math.min(item.target, nextVal));
        var nowDone = clamped >= item.target;
        m.awradCounts[item.id] = clamped;
        m.awradChecks[item.id] = nowDone;
        if (visAwrad.length && visAwrad.every(function (x) { return !!m.awradChecks[x.id]; })) {
          m.todayDone.tasbiyat = true;
        }
        syncTodayHistory();
        if (rec && typeof rec.patchCounterDock === 'function') {
          rec.patchCounterDock(cardEl, clamped, item.target);
        }
        if (cardEl) {
          var med = cardEl.querySelector('button.ae-rec-medallion');
          if (med) med.setAttribute('aria-pressed', nowDone ? 'true' : 'false');
        }
        if (rec && typeof rec.patchMastheadProgress === 'function') {
          rec.patchMastheadProgress(body, countAwradDone(visAwrad), visAwrad.length, 'completed', 'مکمل');
        }
        syncMarkTasbiyatBtn();
        if (rec && typeof rec.playFeedback === 'function') {
          rec.playFeedback(fbKind || (nowDone ? 'complete' : 'tap'));
        } else {
          haptic(nowDone ? 'success' : 'light');
        }
        if (autoAdv && nowDone) maybeAutoAdvanceCard(cardEl);
      }

      var listEl = body.querySelector('#mz-awrad-list');
      if (listEl) {
        listEl.addEventListener('click', function (ev) {
          var cntBtn = ev.target.closest('[data-rec-cnt-action]');
          if (cntBtn) {
            var act = cntBtn.getAttribute('data-rec-cnt-action');
            var id = cntBtn.getAttribute('data-rec-cnt-key');
            var found = byId[id];
            if (!found) return;
            var cardEl = cntBtn.closest('.ae-rec-card');
            var cur = getAwradCount(found);

            if (act === 'tasbeeh') {
              var z = ensureState().zikr;
              z.presetId = 'custom';
              z.customTitle = mzTitle(found.fid, found.titleEn, found.titleUr);
              z.customArabic = found.arabic;
              z.customTarget = found.target;
              z.target = found.target;
              z.count = cur;
              z.returnSync = { kind: 'awrad', key: found.id, target: found.target, slug: 'awrad' };
              saveState();
              AE.navigate('zikr-tasbeeh');
              return;
            }
            if (act === 'inc') {
              if (cur >= found.target) return;
              var incV = Math.min(found.target, cur + 1);
              setAwradValue(cardEl, found, incV, incV >= found.target ? 'complete' : 'tap', true);
              return;
            }
            if (act === 'plus10') {
              if (cur >= found.target) return;
              var p10V = Math.min(found.target, cur + 10);
              setAwradValue(cardEl, found, p10V, p10V >= found.target ? 'complete' : 'tap', true);
              return;
            }
            if (act === 'dec') {
              if (cur <= 0) return;
              setAwradValue(cardEl, found, Math.max(0, cur - 1), 'undo', false);
              return;
            }
            if (act === 'reset') {
              if (cur <= 0) return;
              setAwradValue(cardEl, found, 0, 'reset', false);
              return;
            }
            return;
          }

          var chkBtn = ev.target.closest('[data-awrad-chk]');
          if (chkBtn) {
            var cid = chkBtn.getAttribute('data-awrad-chk');
            var cItem = byId[cid];
            if (!cItem) return;
            var cCard = chkBtn.closest('.ae-rec-card');
            var isC = getAwradCount(cItem) >= cItem.target;
            setAwradValue(cCard, cItem, isC ? 0 : cItem.target, isC ? 'undo' : 'complete', !isC);
            return;
          }

          var cpBtn = ev.target.closest('[data-awrad-copy]');
          if (cpBtn) {
            var cFound = byId[cpBtn.getAttribute('data-awrad-copy')];
            if (cFound) {
              copyStr([mzTitle(cFound.fid, cFound.titleEn, cFound.titleUr), cFound.arabic, cFound.en, cFound.ur].filter(Boolean).join('\n\n'), 'Copied to clipboard', 'کاپی ہو گیا');
            }
            return;
          }

          var audBtn = ev.target.closest('[data-awrad-audio]');
          if (audBtn) {
            toggleAudio(audBtn.getAttribute('data-awrad-audio'), audBtn.getAttribute('data-awrad-lbl'));
            setTimeout(function () { syncAwradAudioDOM(body); }, 60);
          }
        });
      }

      var rstAwrad = body.querySelector('#mz-awrad-reset');
      if (rstAwrad) {
        rstAwrad.addEventListener('click', function () {
          visAwrad.forEach(function (x) {
            m.awradCounts[x.id] = 0;
            m.awradChecks[x.id] = false;
          });
          saveState();
          if (rec && typeof rec.playFeedback === 'function') rec.playFeedback('reset');
          else haptic('light');
          renderAwradTab(body);
        });
      }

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
          syncMarkTasbiyatBtn();
        });
      }
    }

    function renderKhatmTab(body, slug) {
      if (activeToolbarCleanup) { activeToolbarCleanup(); activeToolbarCleanup = null; }
      if (slug === 'khatm-khwajagan' && !isMashaikh()) {
        body.innerHTML = buildMashaikhGateHTML({
          itemEn: "Khatm-e-Jami' Khwajagan & Dua-e-Saifi",
          itemUr: 'ختمِ جمیع خواجگان اور دعائے سیفی'
        });
        bindMashaikhGateActions(body);
        return;
      }
      body.innerHTML = '<div class="ae-rec-card"><p class="ae-mz-en" style="margin:0;">' + esc(L('Loading...', 'لوڈ ہو رہا ہے...')) + '</p></div>';
      var promise = loadedTopics[slug] ? Promise.resolve(loadedTopics[slug]) : AE.loadTopic(slug);
      promise.then(function (topic) {
        if (disposed || !document.body.contains(root) || activeTab !== slug) return;
        if (!topic) {
          body.innerHTML = '<div class="ae-rec-card"><p class="ae-mz-en" style="margin:0;">' + esc(L('Unable to load right now.', 'ابھی لوڈ نہیں ہو سکا۔')) + '</p></div>';
          return;
        }
        loadedTopics[slug] = topic;
        var shortSub = slug === 'khatm-khwajagan'
          ? L('Sacred Naqshbandi litany for fulfillment of needs & spiritual serenity', 'قضائے حاجات، برکت اور روحانی سکون کا مستند نقشبندی ورد')
          : L('Blessed litanies of the Noble Mashayikh of the Silsilah', 'مشائخِ کرام سلسلہ عالیہ کے مستند روحانی ختمات');

        function paintKhatmInner() {
          if (activeToolbarCleanup) { activeToolbarCleanup(); activeToolbarCleanup = null; }
          var showDisplayBar = mzVis('tasbiyat_display_bar');
          var viewTopic = topic;
          if (slug === 'khatmat-sharifah') {
            var mappedVerses = (topic.verses || []).map(function (v, idx) {
              var origIdx = (v && v.index != null) ? Number(v.index) : idx;
              var fid = KHATMAT_SHARIFAH_FIDS[origIdx] || '';
              var clone = Object.assign({}, v);
              if (clone.index == null) clone.index = origIdx;
              if (fid) {
                clone._fid = fid;
                clone.surah_name = mzTitle(fid, v.surah_name || v.title || '', v.surah_name_ur || '');
              }
              return clone;
            });
            viewTopic = Object.assign({}, topic, { verses: mzOrder(mappedVerses, '_fid') });
          }
          activeKhatmViewTopic = viewTopic;
          var verses = viewTopic.verses || [];
          var stats = getTopicCounterStats(viewTopic, slug, true);
          var introTxt = getTopicIntro(viewTopic, slug);
          var mashaikhStrip = (slug === 'khatm-khwajagan' && isMashaikh())
            ? '<div style="display:flex;justify-content:flex-end;margin-bottom:8px;">' + buildMashaikhBadgeHTML() + '</div>'
            : '';

          var mastheadHTML = (rec && typeof rec.renderMastheadHTML === 'function')
            ? rec.renderMastheadHTML({
                kicker: L('Naqshbandi Khatm', 'نقشبندی ختم شریف'),
                title: getTopicTitle(viewTopic, slug),
                subtitle: shortSub,
                intro: introTxt,
                introLabelEn: 'Instructions',
                introLabelUr: 'ہدایات و طریقہ',
                done: stats.done,
                total: verses.length,
                totalLabelEn: 'steps completed',
                totalLabelUr: 'مراحل مکمل',
                playAllHTML: showDisplayBar ? buildTopicPlayAllButtonHTML(viewTopic, slug) : '',
                resetHTML: (showDisplayBar && verses.length) ? '<button type="button" class="ae-rec-tb-btn is-ghost" id="mz-khatm-reset">' + esc(L('Reset Steps', 'مراحل صاف کریں')) + '</button>' : ''
              })
            : '';

          body.innerHTML =
            mashaikhStrip +
            mastheadHTML +
            buildTopicWarningHTML(viewTopic) +
            '<div id="mz-khatm-list">' +
              (verses.length
                ? buildTopicCardsHTML(viewTopic, slug, { showCheckbox: true, inlineCounter: true })
                : mzEmptyTabsHTML('No Khatmat items are active right now.', 'اس وقت کوئی ختم فعال نہیں ہے۔')) +
            '</div>';

          if (!showDisplayBar) {
            var khatmTb = body.querySelector('.ae-rec-toolbar');
            if (khatmTb && khatmTb.parentNode) khatmTb.parentNode.removeChild(khatmTb);
          }

          if (rec && typeof rec.bindToolbarControls === 'function') {
            activeToolbarCleanup = rec.bindToolbarControls(body);
          }

          var listEl = body.querySelector('#mz-khatm-list');
          bindTopicCardActions(listEl, viewTopic, slug, function () {
            var updated = getTopicCounterStats(viewTopic, slug, true);
            if (rec && typeof rec.patchMastheadProgress === 'function') {
              rec.patchMastheadProgress(body, updated.done, verses.length, 'steps completed', 'مراحل مکمل');
            }
            if (updated.done === verses.length && verses.length > 0 && !m.todayDone.tasbiyat) {
              m.todayDone.tasbiyat = true;
              syncTodayHistory();
              toast('Khatm completed. May Allah accept it.', 'ختم شریف مکمل ہو گیا۔ اللہ قبول فرمائے۔');
            }
          }, function () {
            syncTopicAudioDOM(body, viewTopic, slug);
          }, { inlineCounter: true });

          var playAllBtn = body.querySelector('[data-topic-playall]');
          if (playAllBtn) {
            playAllBtn.addEventListener('click', function () {
              if (seqState.active) {
                stopSequence(false);
                syncTopicAudioDOM(body, viewTopic, slug);
              } else {
                startAudioSequence(getPlayableTopicEntries(viewTopic, slug), function () {
                  syncTopicAudioDOM(body, viewTopic, slug);
                });
              }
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
              if (rec && typeof rec.playFeedback === 'function') rec.playFeedback('reset');
              else haptic('light');
              paintKhatmInner();
            });
          }
        }

        paintKhatmInner();
      }).catch(function () {
        if (disposed || !document.body.contains(root) || activeTab !== slug) return;
        body.innerHTML = '<div class="ae-rec-card"><p class="ae-mz-en" style="margin:0;">' + esc(L('Unable to load right now.', 'ابھی لوڈ نہیں ہو سکا۔')) + '</p></div>';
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
      var visSurahs = mzOrder(TILAWAT_SURAHS, 'fid');
      var checkedCount = visSurahs.filter(function (s) { return !!m.tilawatSurahs[s.id]; }).length;
      var juzNum = Math.max(1, Math.min(30, Number(m.dailyJuz) || 1));
      var juzStart = JUZ_START_MAP[juzNum - 1] || [1, 1];

      var tilawatBlocks = mzOrder([
        {
          fid: 'tilawat_daily_juz',
          render: function () {
            return '<section class="ae-mz-card">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">' +
                '<div>' +
                  '<div style="font-weight:700;font-size:0.96rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(mzTitle('tilawat_daily_juz', 'Daily Para / Juz', 'روزانہ پارہ')) +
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
            '</section>';
          }
        },
        {
          fid: 'tilawat_surahs',
          render: function () {
            return visSurahs.map(function (s) {
              var sDone = !!m.tilawatSurahs[s.id];
              var sLabel = mzTitle(s.fid, s.nameEn, s.nameUr);
              return '<article class="ae-mz-card" style="display:flex;flex-direction:column;gap:10px;">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
                  '<button type="button" class="ae-mz-checkbox' + (sDone ? ' checked' : '') + '" data-surah-chk="' + s.id + '" aria-label="' + esc(L('Mark ' + sLabel + ' read today', sLabel + ' مکمل نشان')) + '">' + (sDone ? SVG.check : '') + '</button>' +
                  '<div style="min-width:0;flex:1;">' +
                    '<div style="font-weight:700;font-size:1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                      esc(s.id + '. ' + sLabel) +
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
            }).join('');
          }
        },
        {
          fid: 'tilawat_complete_btn',
          render: function () {
            return '<div class="ae-mz-card">' +
              '<button type="button" class="ae-mz-btn ' + (isDone ? 'ae-mz-btn-gold' : 'ae-mz-btn-primary') + '" id="mz-mark-tilawat" style="width:100%;">' +
                SVG.check + ' <span>' + esc(isDone ? L("Today's Tilawat Completed", 'آج کی تلاوت مکمل ہو چکی') : mzTitle('tilawat_complete_btn', "Mark Today's Tilawat Complete", 'آج کی تلاوت مکمل درج کریں')) + '</span>' +
              '</button>' +
            '</div>';
          }
        }
      ], 'fid');

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          '<div class="ae-mz-art-hero" style="background-image:url(\'art/nafi/card_manuscript.webp\');">' +
            '<h3 style="margin:0 0 4px;font-size:1.05rem;color:#FFFDF7;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Sunnah & Naqshbandi Daily Portions', 'مسنون اور نقشبندی روزانہ سورتیں')) +
            '</h3>' +
            '<p style="font-size:0.84rem;color:rgba(247,240,224,0.88);margin:0;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L(
                checkedCount + ' of ' + visSurahs.length + ' read today',
                'آج ' + checkedCount + ' از ' + visSurahs.length + ' مکمل'
              )) +
            '</p>' +
          '</div>' +
          (tilawatBlocks.length
            ? tilawatBlocks.map(function (b) { return b.render(); }).join('')
            : mzEmptyTabsHTML('No Tilawat sections are active right now.', 'اس وقت تلاوت کے کوئی حصے فعال نہیں ہیں۔')) +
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
      return L('Next check-in: ' + formatDurationCountdown(diff), 'اگلی یاد دہانی ' + formatDurationCountdown(diff) + ' میں');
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

      var wuqufBlocks = mzOrder([
        {
          fid: 'wuquf_intro',
          render: function () {
            return '<section class="ae-mz-card">' +
              '<h3 style="margin:0 0 6px;font-size:1.04rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(mzTitle('wuquf_intro', 'Wuquf-e-Qalbi (Vigilant Heart Awareness)', 'وقوفِ قلبی (دل کی دائمی بیداری)')) +
              '</h3>' +
              '<p class="' + (isUr() ? 'ae-mz-ur-text ae-ur' : 'ae-mz-en') + '" style="margin:0;">' +
                esc(L(
                  'Wuquf-e-Qalbi is one of the foundational Naqshbandi principles: turning the heart gently and continuously toward Allah Almighty, whether in solitude or amidst daily responsibilities, guarding the heart from heedlessness.',
                  'وقوفِ قلبی سلسلہ نقشبندیہ کے بنیادی اصولوں میں سے ہے: خلوت ہو یا جلوت، اپنے دل کو ہر لمحہ اللہ تعالیٰ کی طرف متوجہ رکھنا اور دل کو غفلت سے بچانا۔'
                )) +
              '</p>' +
            '</section>';
          }
        },
        {
          fid: 'wuquf_60s_timer',
          render: function () {
            return '<section class="ae-mz-oled mz-oled-sanctuary">' +
              '<div style="font-size:0.84rem;color:#E5B863;margin-bottom:6px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(mzTitle('wuquf_60s_timer', '60-Second Heart Pause', '60 سیکنڈ قلبی توجہ')) +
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
            '</section>';
          }
        },
        {
          fid: 'wuquf_reminders',
          render: function () {
            var showRemIntervals = mzVis('wuquf_rem_intervals');
            var showRemNotif = mzVis('wuquf_rem_notif');
            var showRemCheckin = mzVis('wuquf_rem_checkin');
            if (!showRemIntervals && !showRemNotif && !showRemCheckin) return '';
            return '<section class="ae-mz-card">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
                '<div style="font-weight:700;font-size:0.95rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(mzTitle('wuquf_reminders', 'Gentle Reminder', 'یاد دہانی ٹائمر')) +
                '</div>' +
                (showRemIntervals
                  ? '<span id="mz-wq-nextdue" class="ae-mz-pause-badge' + (isUr() ? ' ae-ur' : '') + '">' + esc(getNextCheckinLabel()) + '</span>'
                  : '') +
              '</div>' +
              (showRemIntervals
                ? '<p style="font-size:0.82rem;color:var(--mz-muted);margin:0 0 8px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                    esc(L(
                      'Soft chime while the app is open' + (notifGranted ? ' (notifications on).' : '.'),
                      'ایپ کھلی ہونے پر ہلکی گھنٹی بجتی ہے' + (notifGranted ? ' (نوٹیفکیشن آن)۔' : '۔')
                    )) +
                  '</p>' +
                  '<div class="ae-mz-pill-row">' +
                    intervals.map(function (iv) {
                      var act = Number(m.wuqufIntervalMin) === iv.min;
                      return '<button type="button" class="ae-mz-pill' + (act ? ' active' : '') + '" data-wuquf-min="' + iv.min + '">' + esc(L(iv.en, iv.ur)) + '</button>';
                    }).join('') +
                  '</div>'
                : '') +
              (showRemNotif && canRequestNotif && Number(m.wuqufIntervalMin) > 0
                ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-wq-notif" style="margin-bottom:8px;">' +
                    SVG.bell + ' <span>' + esc(mzTitle('wuquf_rem_notif', 'Enable Notifications', 'نوٹیفکیشن آن کریں')) + '</span>' +
                  '</button>'
                : '') +
              (showRemCheckin
                ? '<button type="button" class="ae-mz-btn ' + (isDone ? 'ae-mz-btn-gold' : 'ae-mz-btn-primary') + '" id="mz-wq-checkin" style="width:100%;margin-top:4px;">' +
                    SVG.wuquf + ' <span>' + esc(mzTitle('wuquf_rem_checkin', 'Log Check-In', 'حاضری درج کریں')) + ' (' + (m.wuqufCheckins || 0) + ')</span>' +
                  '</button>'
                : '') +
            '</section>';
          }
        }
      ], 'fid');

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          (wuqufBlocks.length
            ? wuqufBlocks.map(function (b) { return b.render(); }).join('')
            : mzEmptyTabsHTML('No Wuquf-e-Qalbi sections are active right now.', 'اس وقت وقوفِ قلبی کے کوئی حصے فعال نہیں ہیں۔')) +
        '</div>';

      if (mzVis('wuquf_reminders') && mzVis('wuquf_rem_intervals')) {
        startCountdownDisplayTicker();
      } else {
        stopCdTicker();
      }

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

  /* 6. Rabt-e-Shaikh & Shajrah: 'mamulat-rabt' (Vertical Golden Chain Timeline + Unified Shajrah Reader) */
  function renderRabt(root) {
    runCleanups();
    var m = ensureState().mamulat;
    var rec = global.AERecitation;
    setBar('Rabt-e-Shaikh', 'ربطِ شیخ و شجرہ', 'mamulat', { showSearch: false });

    var showSilsilah = false;
    var topicCache = null;
    var disposed = false;
    var toolbarCleanup = null;

    var onRabtAudioChange = function () {
      var shEl = root.querySelector('#mz-shajrah-body');
      if (shEl && topicCache) syncTopicAudioDOM(shEl, topicCache, 'shajrah-tayyibah');
    };
    document.addEventListener('ae:audio-change', onRabtAudioChange);
    activeCleanups.push(function () {
      disposed = true;
      if (toolbarCleanup) { toolbarCleanup(); toolbarCleanup = null; }
      document.removeEventListener('ae:audio-change', onRabtAudioChange);
    });

    function paint(topic) {
      if (toolbarCleanup) { toolbarCleanup(); toolbarCleanup = null; }
      var isDone = !!m.todayDone.rabt;
      var chain = (topic && Array.isArray(topic.silsilah_names)) ? topic.silsilah_names : [];

      var shajrahHTML = '';
      if (topic) {
        var shMasthead = (rec && typeof rec.renderMastheadHTML === 'function')
          ? rec.renderMastheadHTML({
              darkHero: true,
              kicker: L('Silsilah Naqshbandiya', 'سلسلۂ عالیہ نقشبندیہ'),
              title: getTopicTitle(topic, 'shajrah-tayyibah'),
              subtitle: L('Poetic lineage & prayers of the Noble Mashayikh', 'مشائخِ عظام کا بابرکت منظوم تذکرہ و دعا'),
              intro: getTopicIntro(topic, 'shajrah-tayyibah'),
              introLabelEn: 'About & Guidance',
              introLabelUr: 'تعارف و ہدایات',
              playAllHTML: buildTopicPlayAllButtonHTML(topic, 'shajrah-tayyibah')
            })
          : '';
        shajrahHTML = shMasthead + buildTopicCardsHTML(topic, 'shajrah-tayyibah', { showCheckbox: false });
      } else {
        shajrahHTML = '<div class="ae-rec-card"><p class="ae-mz-en" style="margin:0;">' + esc(L('Loading...', 'لوڈ ہو رہا ہے...')) + '</p></div>';
      }

      var showRabtHero = mzVis('rabt_hero');
      var showRabtSilsilah = mzVis('rabt_silsilah');
      var rabtBlocks = mzOrder([
        {
          fid: 'rabt_hero',
          render: function () {
            return '<section class="ae-mz-art-hero" style="background-image:url(\'art/nafi/card_geometry.webp\');">' +
              '<h3 style="margin:0 0 6px;font-size:1.06rem;color:#FFFDF7;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(mzTitle('rabt_hero', 'Etiquette of Rabt-e-Shaikh & Silsilah', 'آدابِ ربطِ شیخ و سلسلۂ عالیہ')) +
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
                (showRabtSilsilah && chain.length
                  ? '<button type="button" class="ae-mz-btn" id="mz-toggle-chain" style="background:rgba(255,255,255,0.14);color:#FFFDF7;border-color:rgba(229,184,99,0.4);">' +
                      esc(showSilsilah ? L('Hide 41 Golden Links', 'سلسلہ چھپائیں') : L('View 41 Golden Links', '41 مشائخِ سلسلہ')) +
                    '</button>'
                  : '') +
                (mzVis('mamulat_card')
                  ? '<button type="button" class="ae-mz-btn" id="mz-open-card-shajra" style="background:rgba(229,184,99,0.18);color:#FFFDF7;border-color:rgba(229,184,99,0.48);">' +
                      SVG.doc + ' <span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L("Ma'mulat Card & Shajra", 'معمولات کارڈ اور شجرۂ طیبہ')) + '</span>' +
                    '</button>'
                  : '') +
              '</div>' +
            '</section>';
          }
        },
        {
          fid: 'rabt_silsilah',
          render: function () {
            if (!chain.length || (showRabtHero && !showSilsilah)) return '';
            return '<section class="ae-rec-card">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
                '<h4 style="margin:0;font-size:0.96rem;color:var(--mz-gold);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(mzTitle('rabt_silsilah', 'Silsila-e-Aaliya Naqshbandiya Mujaddidiya (41 Links)', 'سلسلۂ عالیہ نقشبندیہ مجددیہ (41 مشائخِ عظام)')) +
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
            '</section>';
          }
        },
        {
          fid: 'rabt_shajrah',
          render: function () {
            return '<div id="mz-shajrah-body">' + shajrahHTML + '</div>';
          }
        }
      ], 'fid');

      root.innerHTML =
        '<div class="ae-mz-wrap ae-rec-column">' +
          (rabtBlocks.length
            ? rabtBlocks.map(function (b) { return b.render(); }).join('')
            : mzEmptyTabsHTML('No Rabt-e-Shaikh sections are active right now.', 'اس وقت ربطِ شیخ کے کوئی حصے فعال نہیں ہیں۔')) +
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

      var shBody = root.querySelector('#mz-shajrah-body');
      if (shBody && rec && typeof rec.bindToolbarControls === 'function') {
        toolbarCleanup = rec.bindToolbarControls(shBody);
      }

      var playAllBtn = root.querySelector('[data-topic-playall]');
      if (playAllBtn && topic && shBody) {
        playAllBtn.addEventListener('click', function () {
          if (seqState.active) {
            stopSequence(false);
            syncTopicAudioDOM(shBody, topic, 'shajrah-tayyibah');
          } else {
            startAudioSequence(getPlayableTopicEntries(topic, 'shajrah-tayyibah'), function () {
              syncTopicAudioDOM(shBody, topic, 'shajrah-tayyibah');
            });
          }
        });
      }

      if (topic && shBody) {
        bindTopicCardActions(shBody, topic, 'shajrah-tayyibah', null, function () {
          syncTopicAudioDOM(shBody, topic, 'shajrah-tayyibah');
        });
      }
    }

    paint(null);
    AE.loadTopic('shajrah-tayyibah').then(function (t) {
      if (disposed || !document.body.contains(root)) return;
      topicCache = t;
      paint(t);
    }).catch(function () {
      if (disposed || !document.body.contains(root)) return;
      var b = root.querySelector('#mz-shajrah-body');
      if (b) b.innerHTML = '<div class="ae-rec-card"><p class="ae-mz-en" style="margin:0;">' + esc(L('Unable to load right now.', 'ابھی لوڈ نہیں ہو سکا۔')) + '</p></div>';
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
        fid: 'card_pg_en_wazaif',
        id: 'en_wazaif',
        src: 'art/mamulat_card/en_wazaif.webp',
        pill: 'EN · Wazaif & Khatmaat',
        urPill: false,
        titleEn: 'English · Wazaif & Khatmaat Khwajgaan',
        titleUr: 'انگریزی · وظائف و ختماتِ خواجگان'
      },
      {
        fid: 'card_pg_en_shajra',
        id: 'en_shajra',
        src: 'art/mamulat_card/en_shajra.webp',
        pill: 'EN · Shajra Tayyiba',
        urPill: false,
        titleEn: 'English · Shajra Tayyiba (The Chain)',
        titleUr: 'انگریزی · شجرۂ طیبہ (سلسلۂ عالیہ)'
      },
      {
        fid: 'card_pg_ur_wazaif',
        id: 'ur_wazaif',
        src: 'art/mamulat_card/ur_wazaif.webp',
        pill: 'اردو · وظائف و ختمات',
        urPill: true,
        titleEn: 'Urdu · Wazaif & Khatmaat Khwajgaan',
        titleUr: 'اردو · سلسلہ عالیہ نقشبندیہ مجددیہ کے وظائف و ختماتِ خواجگان'
      },
      {
        fid: 'card_pg_ur_shajra',
        id: 'ur_shajra',
        src: 'art/mamulat_card/ur_shajra.webp',
        pill: 'اردو · شجرۂ طیبہ',
        urPill: true,
        titleEn: 'Urdu · Shajra Tayyiba',
        titleUr: 'اردو · شجرۂ طیبہ (سلسلۂ عالیہ نقشبندیہ مجددیہ)'
      }
    ];

    function resolveInitialPageId() {
      var req = params && params.page ? String(params.page) : '';
      if (req === 'shajra') return isUr() ? 'ur_shajra' : 'en_shajra';
      if (req === 'wazaif') return isUr() ? 'ur_wazaif' : 'en_wazaif';
      for (var i = 0; i < PAGES.length; i++) {
        if (PAGES[i].id === req) return PAGES[i].id;
      }
      return isUr() ? 'ur_wazaif' : 'en_wazaif';
    }

    var activePageId = resolveInitialPageId();
    var zoomPct = 100;

    function paint() {
      var showPdfActions = mzVis('card_pdf_actions');
      var showPageTabs = mzVis('card_page_tabs');
      var showViewerZoom = mzVis('card_viewer_zoom');
      if (!showViewerZoom) zoomPct = 100;

      var visPages = mzOrder(PAGES, 'fid', showPageTabs ? undefined : { skipParent: true });
      if (!visPages.length) visPages = [PAGES[0]];
      var pageIdx = -1;
      for (var pi = 0; pi < visPages.length; pi++) {
        if (visPages[pi].id === activePageId) { pageIdx = pi; break; }
      }
      if (pageIdx < 0) {
        pageIdx = 0;
        activePageId = visPages[0].id;
      }

      var cur = visPages[pageIdx];
      var curTitle = mzTitle(cur.fid, cur.titleEn, cur.titleUr);
      var isZoomed = showViewerZoom && zoomPct > 100;

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          (showPdfActions
            ? '<div class="ae-mz-card-actions">' +
                '<a class="ae-mz-btn ae-mz-btn-primary" href="' + PDF_URL + '" download="' + PDF_NAME + '">' +
                  SVG.download +
                  '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Download PDF', 'پی ڈی ایف ڈاؤن لوڈ')) + '</span>' +
                '</a>' +
                '<a class="ae-mz-btn" href="' + PDF_URL + '" target="_blank" rel="noopener">' +
                  SVG.external +
                  '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Open PDF', 'پی ڈی ایف کھولیں')) + '</span>' +
                '</a>' +
              '</div>'
            : '') +

          (showPageTabs
            ? '<div class="ae-mz-card-pills" role="tablist" aria-label="' + esc(L("Ma'mulat Card Pages", 'معمولات کارڈ کے صفحات')) + '">' +
                visPages.map(function (pg) {
                  var act = pg.id === activePageId;
                  return '<button type="button" role="tab" aria-selected="' + (act ? 'true' : 'false') + '" class="ae-mz-card-pill' + (pg.urPill ? ' ae-ur' : '') + (act ? ' active' : '') + '" data-card-page="' + esc(pg.id) + '"' + (pg.urPill ? ' lang="ur" dir="rtl"' : ' lang="en" dir="ltr"') + '>' +
                    esc(mzTitle(pg.fid, pg.pill, pg.pill)) +
                  '</button>';
                }).join('') +
              '</div>'
            : '') +

          '<section class="ae-mz-card">' +
            '<div class="ae-mz-card-toolbar">' +
              '<div style="min-width:0;flex:1 1 180px;">' +
                '<div style="font-weight:700;font-size:0.92rem;color:var(--mz-text);line-height:1.35;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(curTitle) +
                '</div>' +
                '<div style="font-size:0.78rem;color:var(--mz-muted);margin-top:2px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(L('Page ' + (pageIdx + 1) + ' of ' + visPages.length, 'صفحہ ' + (pageIdx + 1) + ' از ' + visPages.length)) +
                '</div>' +
              '</div>' +
              (showViewerZoom
                ? '<div class="ae-mz-card-zoom" role="group" aria-label="' + esc(L('Zoom controls', 'زوم کنٹرول')) + '">' +
                    [100, 150, 200].map(function (zVal) {
                      var lbl = zVal === 100 ? L('Fit', 'فٹ') : (zVal + '%');
                      return '<button type="button" class="ae-mz-pill' + (zoomPct === zVal ? ' active' : '') + (zVal === 100 && isUr() ? ' ae-ur' : '') + '" data-card-zoom="' + zVal + '" aria-pressed="' + (zoomPct === zVal ? 'true' : 'false') + '">' +
                        esc(lbl) +
                      '</button>';
                    }).join('') +
                  '</div>'
                : '') +
            '</div>' +

            '<div class="ae-mz-card-viewport' + (isZoomed ? ' is-zoomed' : '') + '" id="mz-card-viewport">' +
              '<img id="mz-card-img" class="ae-mz-card-img' + (isZoomed ? ' is-zoomed' : '') + '" src="' + cur.src + '" alt="' + esc(curTitle) + '" width="1800" height="1268" loading="eager" decoding="async" draggable="false"' + (isZoomed ? ' style="width:' + zoomPct + '%;"' : '') + '>' +
            '</div>' +

            (showViewerZoom
              ? '<div class="ae-mz-card-pager"' + (isUr() ? ' dir="rtl"' : '') + '>' +
                  '<button type="button" class="ae-mz-btn" id="mz-card-prev"' + (pageIdx <= 0 ? ' disabled' : '') + '>' +
                    (isUr() ? SVG.chev : SVG.prev) +
                    '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Prev Page', 'پچھلا صفحہ')) + '</span>' +
                  '</button>' +
                  '<span dir="ltr" style="font-size:0.82rem;font-weight:700;color:var(--mz-muted);">' + (pageIdx + 1) + ' / ' + visPages.length + '</span>' +
                  '<button type="button" class="ae-mz-btn" id="mz-card-next"' + (pageIdx >= visPages.length - 1 ? ' disabled' : '') + '>' +
                    '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Next Page', 'اگلا صفحہ')) + '</span>' +
                    (isUr() ? SVG.prev : SVG.chev) +
                  '</button>' +
                '</div>'
              : '') +
          '</section>' +
        '</div>';

      root.querySelectorAll('[data-card-page]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextId = btn.getAttribute('data-card-page');
          if (nextId && nextId !== activePageId && visPages.some(function (pg) { return pg.id === nextId; })) {
            activePageId = nextId;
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
            activePageId = visPages[pageIdx - 1].id;
            haptic('light');
            paint();
          }
        });
      }

      var nextBtn = root.querySelector('#mz-card-next');
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          if (pageIdx < visPages.length - 1) {
            activePageId = visPages[pageIdx + 1].id;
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

  /* 7. My Report: 'mamulat-report' (30-Day Heatmap + Breakdown + PIN Confirm + View All) */
  function renderReport(root) {
    runCleanups();
    var m = ensureState().mamulat;
    setBar('My Report', 'میری رپورٹ', 'mamulat', { showSearch: false });

    var pinEntry = '';
    var pinErr = '';
    var selectedMood = 'Peaceful';
    var draftReflection = '';
    var showAllReflections = false;

    function getReportProfileMeta() {
      var activeMem = (AE.Family && typeof AE.Family.getActiveMember === 'function')
        ? AE.Family.getActiveMember()
        : { id: 'self', name: (AE.state.profile && AE.state.profile.name) || L('Primary Saaliq', 'بنیادی سالک'), relation: 'self' };
      var primaryMem = (AE.Family && typeof AE.Family.getPrimaryMember === 'function')
        ? AE.Family.getPrimaryMember()
        : activeMem;
      var relLbl = (AE.Family && typeof AE.Family.getRelationLabel === 'function')
        ? AE.Family.getRelationLabel(activeMem.relation)
        : L('Self', 'خود');
      var lat = getLatifaById(m.muraqabaLatifa);
      return {
        memberName: activeMem.name || L('Primary Saaliq', 'بنیادی سالک'),
        relation: relLbl,
        isSubProfile: activeMem.id !== 'self',
        primaryName: primaryMem.name || L('Primary Saaliq', 'بنیادی سالک'),
        sabaqEn: 'Sabaq ' + lat.num + ' (' + lat.en + ')',
        sabaqUr: 'سبق ' + lat.num + ' (' + lat.ur + ')'
      };
    }

    function buildExportText() {
      var days = getLast7Days();
      var mqSt = computeMuraqabaStats(m, 'all');
      var pm = getReportProfileMeta();
      if (isUr()) {
        var urLines = [
          'الاحسان - نجی نقشبندی معمولات و ربط رپورٹ برائے حضرت دامت برکاتہم',
          'نام / پروفائل: ' + pm.memberName + ' (' + pm.relation + ')' + (pm.isSubProfile ? (' | بذریعہ: ' + pm.primaryName) : ''),
          'موجودہ سبق: ' + pm.sabaqUr,
          'تاریخ: ' + todayKey(),
          'سفر / آرام کا وقفہ: ' + (m.restPause ? 'فعال' : 'بند'),
          'آج کے مکمل معمولات: ' + countTodayDone() + ' از 6',
          '',
          'آج کی فہرست:',
          '- مراقبہ: ' + (m.todayDone.muraqaba ? 'مکمل' : 'باقی') + ' (کل نشستیں: ' + mqSt.lifetimeSessions + ' · کل وقت: ' + formatTotalDuration(mqSt.allTotalSec) + ')',
          '- تسبیحات: ' + (m.todayDone.tasbiyat ? 'مکمل' : 'باقی'),
          '- تلاوتِ قرآن: ' + (m.todayDone.tilawat ? 'مکمل' : 'باقی'),
          '- وقوفِ قلبی: ' + (m.todayDone.wuquf ? 'مکمل' : 'باقی') + ' (حاضری: ' + (m.wuqufCheckins || 0) + ')',
          '- ربطِ شیخ و شجرہ: ' + (m.todayDone.rabt ? 'مکمل' : 'باقی'),
          '- روزانہ تاثرات (میری رپورٹ): ' + (m.todayDone.report ? 'مکمل' : 'باقی'),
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
        'AL-EHSAN - PRIVATE NAQSHBANDI MAMULAT & RABTA REPORT FOR HAZRAT DB',
        'Profile: ' + pm.memberName + ' (' + pm.relation + ')' + (pm.isSubProfile ? (' | Via Primary Saaliq: ' + pm.primaryName) : ''),
        'Current Sabaq: ' + pm.sabaqEn,
        'Date: ' + todayKey(),
        'Rest / Travel Pause: ' + (m.restPause ? 'Active' : 'Off'),
        'Today Completed: ' + countTodayDone() + ' of 6',
        '',
        'Today Checklist:',
        '- Muraqaba: ' + (m.todayDone.muraqaba ? 'Done' : 'Pending') + ' (Sessions: ' + mqSt.lifetimeSessions + ' · Total Time: ' + formatTotalDuration(mqSt.allTotalSec) + ')',
        '- Tasbiyat: ' + (m.todayDone.tasbiyat ? 'Done' : 'Pending'),
        '- Tilawat: ' + (m.todayDone.tilawat ? 'Done' : 'Pending'),
        '- Wuquf-e-Qalbi: ' + (m.todayDone.wuquf ? 'Done' : 'Pending') + ' (Check-ins: ' + (m.wuqufCheckins || 0) + ')',
        '- Rabt-e-Shaikh & Shajrah: ' + (m.todayDone.rabt ? 'Done' : 'Pending'),
        '- Daily Reflection (My Report): ' + (m.todayDone.report ? 'Done' : 'Pending'),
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
      var mqStatsPdf = computeMuraqabaStats(m, 'all');
      var mqTimeSub = formatTotalDuration(mqStatsPdf.allTotalSec);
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
          footer: 'Al-Ehsan · My Report · For Spiritual Guidance',
          items: [
            { k: 'muraqaba', lbl: 'Muraqaba (Silent Contemplation)' },
            { k: 'tasbiyat', lbl: 'Daily Tasbiyat & Awrad' },
            { k: 'tilawat', lbl: "Daily Qur'an Tilawat" },
            { k: 'wuquf', lbl: 'Wuquf-e-Qalbi (Heart Awareness)' },
            { k: 'rabt', lbl: 'Rabt-e-Shaykh & Shajrah' },
            { k: 'report', lbl: 'Daily Reflection (My Report)' }
          ],
          moods: {
            'Peaceful': 'Peaceful',
            'Striving': 'Striving',
            'Grateful': 'Grateful',
            'Seeking Steadiness': 'Seeking Steadiness'
          }
        },
        ur: {
          docTitle: 'میری رپورٹ برائے شیخ',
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
          secRef: 'حالیہ روزانہ تاثرات (میری رپورٹ)',
          done: 'مکمل',
          pending: 'باقی',
          daysUnit: 'دن',
          noRef: 'ابھی تک کوئی تحریر درج نہیں کی گئی۔',
          legNone: 'خالی',
          legLow: '1-2',
          legMid: '3-4',
          legFull: '5-6',
          footer: 'الاحسان · میری رپورٹ · صرف اصلاح و روحانی رہنمائی کے لیے',
          items: [
            { k: 'muraqaba', lbl: 'مراقبہ (خاموش حضوری)' },
            { k: 'tasbiyat', lbl: 'تسبیحات اور روزانہ اوراد' },
            { k: 'tilawat', lbl: 'روزانہ تلاوتِ قرآن' },
            { k: 'wuquf', lbl: 'وقوفِ قلبی' },
            { k: 'rabt', lbl: 'ربطِ شیخ و شجرۂ طیبہ' },
            { k: 'report', lbl: 'روزانہ تاثرات (میری رپورٹ)' }
          ],
          moods: {
            'Peaceful': 'پُرسکون',
            'Striving': 'کوشاں',
            'Grateful': 'شکر گزار',
            'Seeking Steadiness': 'طالبِ استقامت'
          }
        },
        roman: {
          docTitle: "My Report - Niji Ma'mulat (Shaykh ke liye)",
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
          secRef: 'Haaliya Rozana Taassurat (My Report)',
          done: 'Mukammal',
          pending: 'Baqi',
          daysUnit: 'din',
          noRef: 'Abhi tak koi tahrir darj nahi ki gayi.',
          legNone: 'Khaali',
          legLow: '1-2',
          legMid: '3-4',
          legFull: '5-6',
          footer: 'Al-Ehsan · My Report · Sirf Islah aur Roohani Rahnumai ke liye',
          items: [
            { k: 'muraqaba', lbl: 'Muraqaba (Khamosh Huzoori)' },
            { k: 'tasbiyat', lbl: 'Rozana Tasbiyat aur Awrad' },
            { k: 'tilawat', lbl: "Rozana Tilawat-e-Qur'an" },
            { k: 'wuquf', lbl: 'Wuquf-e-Qalbi (Dil ki Haazri)' },
            { k: 'rabt', lbl: 'Rabt-e-Shaykh aur Shajrah' },
            { k: 'report', lbl: 'Rozana Taassurat (My Report)' }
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
          'body{margin:0;padding:0;background:#ffffff;color:#17221e;font-family:' + (rtl ? '"Jameel Noori Nastaleeq",serif' : 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif') + ';font-size:' + (rtl ? '13.5px' : '11.5px') + ';line-height:' + (rtl ? '1.95' : '1.48') + ';}' +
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
            '<div class="kpi"><div class="kpi-val num-ltr">' + mqStatsPdf.lifetimeSessions + '</div><div class="kpi-sub num-ltr">' + esc(mqTimeSub) + '</div><div class="kpi-lbl">' + esc(tx.kpiMuraqaba) + '</div></div>' +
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
            '<input type="text" id="mz-pdf-name" class="ae-mz-input" maxlength="60" value="' + esc(getReportProfileMeta().memberName + ' (' + getReportProfileMeta().relation + ')') + '" placeholder="' + esc(L('Leave blank to keep anonymous', 'خالی چھوڑیں اگر نام نہ لکھنا ہو')) + '"/>' +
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
              esc(L('My Report Locked', 'میری رپورٹ مقفل ہے')) +
            '</h3>' +
            '<p style="font-size:0.86rem;color:var(--mz-muted);margin:0;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Enter your 4-digit PIN.', 'اپنا 4 ہندسوں کا پن درج کریں۔')) +
            '</p>' +
            '<div class="ae-mz-pin-dots" aria-label="PIN digits">' +
              [0, 1, 2, 3].map(function (i) {
                return '<span class="ae-mz-pin-dot' + (i < pinEntry.length ? ' filled' : '') + '"></span>';
              }).join('') +
            '</div>' +
            (pinErr ? '<div role="alert" aria-live="assertive" style="color:var(--danger,#9f1239);font-size:0.84rem;font-weight:600;margin-bottom:10px;">' + esc(pinErr) + '</div>' : '') +
            '<div class="ae-mz-keypad">' +
              ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '←'].map(function (k) {
                return '<button type="button" class="ae-mz-key" data-pin-key="' + k + '">' + k + '</button>';
              }).join('') +
            '</div>' +
          '</section>' +
        '</div>';

      root.querySelectorAll('[data-pin-key]').forEach(function (b) {
        b.addEventListener('click', function () {
          var nowMs = Date.now();
          if (pinLockoutUntil > nowMs) {
            var waitSec = Math.ceil((pinLockoutUntil - nowMs) / 1000);
            pinErr = L('Too many attempts. Wait ' + waitSec + 's.', 'کئی غلط کوششیں۔ براہ کرم ' + waitSec + ' سیکنڈ انتظار کریں۔');
            paintPinGate();
            return;
          }
          var k = b.getAttribute('data-pin-key');
          pinErr = '';
          if (k === 'C') pinEntry = '';
          else if (k === '←') pinEntry = pinEntry.slice(0, -1);
          else if (pinEntry.length < 4) pinEntry += k;
          haptic('light');
          if (pinEntry.length === 4) {
            if (pinEntry === m.privatePin) {
              setPinUnlockedForCurrentMember(true);
              pinFailedAttempts = 0;
              pinLockoutUntil = 0;
              pinEntry = '';
              haptic('success', true);
              paintUnlocked();
              return;
            }
            pinFailedAttempts += 1;
            if (pinFailedAttempts >= 5) {
              var backoffMs = Math.min(300000, 15000 * Math.pow(2, pinFailedAttempts - 5));
              pinLockoutUntil = Date.now() + backoffMs;
              pinErr = L('Too many incorrect PINs. Locked for ' + Math.ceil(backoffMs / 1000) + 's.', 'کئی غلط کوششیں۔ ' + Math.ceil(backoffMs / 1000) + ' سیکنڈ کے لیے لاک۔');
            } else {
              pinErr = L('Incorrect PIN. Please try again.', 'غلط پن۔ دوبارہ کوشش کریں۔');
            }
            pinEntry = '';
          }
          paintPinGate();
        });
      });
    }

    function paintUnlocked() {
      var checklist = [
        { fid: 'rep_chk_muraqaba', k: 'muraqaba', en: 'Muraqaba (Silent Contemplation)', ur: 'مراقبہ (خاموش حضوری)' },
        { fid: 'rep_chk_tasbiyat', k: 'tasbiyat', en: 'Tasbiyat & Daily Awrad', ur: 'تسبیحات اور روزانہ اوراد' },
        { fid: 'rep_chk_tilawat', k: 'tilawat', en: "Daily Qur'an Tilawat", ur: 'روزانہ تلاوتِ قرآن' },
        { fid: 'rep_chk_wuquf', k: 'wuquf', en: 'Wuquf-e-Qalbi (Heart Awareness)', ur: 'وقوفِ قلبی' },
        { fid: 'rep_chk_rabt', k: 'rabt', en: 'Rabt-e-Shaikh & Shajrah', ur: 'ربطِ شیخ و شجرۂ طیبہ' },
        { fid: 'rep_chk_report', k: 'report', en: 'Daily Reflection', ur: 'روزانہ تاثرات' }
      ];
      var visChecklist = mzOrder(checklist, 'fid');
      var visChkDone = visChecklist.filter(function (c) { return !!m.todayDone[c.k]; }).length;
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
      var mqSummary = computeMuraqabaStats(m, 'all');
      var famBarHtml = (AE.Sulooq && typeof AE.Sulooq.renderMemberSwitcherBar === 'function')
        ? AE.Sulooq.renderMemberSwitcherBar()
        : '';

      var reportBlocks = mzOrder([
        {
          fid: 'report_muraqaba_kpi',
          render: function () {
            return '<section class="ae-mz-card">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
                '<h3 style="margin:0;font-size:0.98rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(mzTitle('report_muraqaba_kpi', 'Muraqaba Time & Sessions', 'مراقبہ کا وقت اور نشستیں')) +
                '</h3>' +
                (mzVis('mamulat_muraqaba')
                  ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm ae-mz-btn-primary" id="mz-rep-open-mq-dash">' +
                      '<span>' + esc(L('Muraqaba Summary', 'مراقبہ خلاصہ')) + '</span><span class="ae-mz-chev-rtl" style="display:inline-flex;">' + SVG.chev + '</span>' +
                    '</button>'
                  : '') +
              '</div>' +
              '<div class="ae-mz-kpi-grid" style="margin-bottom:0;">' +
                '<div class="ae-mz-kpi-card" style="background:var(--mz-card-2);">' +
                  '<div class="ae-mz-kpi-lbl' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Total Sessions', 'کل نشستیں')) + '</div>' +
                  '<div class="ae-mz-kpi-val">' + mqSummary.lifetimeSessions + '</div>' +
                '</div>' +
                '<div class="ae-mz-kpi-card" style="background:var(--mz-card-2);">' +
                  '<div class="ae-mz-kpi-lbl' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Total Time', 'کل وقت')) + '</div>' +
                  '<div class="ae-mz-kpi-val">' + esc(formatTotalDuration(mqSummary.allTotalSec)) + '</div>' +
                '</div>' +
                '<div class="ae-mz-kpi-card" style="background:var(--mz-card-2);">' +
                  '<div class="ae-mz-kpi-lbl' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Today', 'آج')) + '</div>' +
                  '<div class="ae-mz-kpi-val">' + esc(formatTotalDuration(mqSummary.todaySec)) + '</div>' +
                '</div>' +
                '<div class="ae-mz-kpi-card" style="background:var(--mz-card-2);">' +
                  '<div class="ae-mz-kpi-lbl' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Avg Session', 'اوسط نشست')) + '</div>' +
                  '<div class="ae-mz-kpi-val">' + esc(mqSummary.loggedCount ? formatSessionDuration(mqSummary.avgSec) : L('0m', '0 منٹ')) + '</div>' +
                '</div>' +
              '</div>' +
            '</section>';
          }
        },
        {
          fid: 'report_checklist',
          render: function () {
            var chkTotal = visChecklist.length;
            return '<section class="ae-mz-card">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                '<h3 style="margin:0;font-size:1.02rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(mzTitle('report_checklist', "Today's " + chkTotal + "-Item Ma'mulat (" + visChkDone + '/' + chkTotal + ')', 'آج کے معمولات (' + visChkDone + '/' + chkTotal + ')')) +
                '</h3>' +
                '<span style="font-size:0.78rem;color:var(--mz-muted);display:inline-flex;align-items:center;gap:4px;">' + SVG.lock + ' ' + esc(L('Private', 'نجی')) + '</span>' +
              '</div>' +
              (m.restPause
                ? '<div class="ae-mz-pause-badge" style="margin-bottom:10px;">' + esc(L('Rest / Travel Pause Active', 'سفر / آرام کا وقفہ فعال')) + '</div>'
                : '') +
              buildWeekStripHTML() +
              '<div>' +
                visChecklist.map(function (c) {
                  var on = !!m.todayDone[c.k];
                  var lbl = mzTitle(c.fid, c.en, c.ur);
                  return '<div class="ae-mz-check-row">' +
                    '<button type="button" class="ae-mz-checkbox' + (on ? ' checked' : '') + '" data-rep-chk="' + c.k + '" aria-label="' + esc(lbl) + '">' + (on ? SVG.check : '') + '</button>' +
                    '<div style="flex:1;font-size:0.94rem;font-weight:600;color:var(--mz-text);padding-top:3px;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(lbl) + '</div>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</section>';
          }
        },
        {
          fid: 'report_30d_heatmap',
          render: function () {
            return '<section class="ae-mz-card">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
                '<h3 style="margin:0;font-size:0.98rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                  esc(mzTitle('report_30d_heatmap', 'Last 30 Days', 'گزشتہ 30 دن')) +
                '</h3>' +
                '<span style="font-size:0.8rem;font-weight:700;color:var(--mz-emerald);">' +
                  esc(L(active30 + ' / 30 active days', active30 + ' / 30 فعال ایام')) +
                '</span>' +
              '</div>' +
              '<div class="ae-mz-heatmap" aria-label="' + esc(L('Last 30 days', 'گزشتہ 30 دن')) + '">' +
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
            '</section>';
          }
        },
        {
          fid: 'report_reflections',
          render: function () {
            return '<section class="ae-mz-card">' +
              '<h3 style="margin:0 0 6px;font-size:1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(mzTitle('report_reflections', 'Daily Reflection', 'روزانہ تاثرات')) +
              '</h3>' +
              '<p style="font-size:0.82rem;color:var(--mz-muted);margin:0 0 8px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(L('What brought your heart closest to Allah today?', 'آج کون سا عمل دل کو اللہ کے قریب لایا؟')) +
              '</p>' +
              '<div class="ae-mz-pill-row">' +
                moods.map(function (md) {
                  return '<button type="button" class="ae-mz-pill' + (selectedMood === md.id ? ' active' : '') + '" data-mood="' + esc(md.id) + '">' + esc(L(md.id, md.ur)) + '</button>';
                }).join('') +
              '</div>' +
              '<textarea id="mz-ref-text" class="ae-mz-textarea" placeholder="' + esc(L('Write a brief reflection...', 'مختصر تاثرات تحریر کریں...')) + '">' + esc(draftReflection) + '</textarea>' +
              '<div class="ae-mz-btn-row" style="margin-top:10px;">' +
                '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-save-ref" style="flex:1 1 180px;">' +
                  SVG.check + ' <span>' + esc(L('Save Reflection', 'تاثرات محفوظ کریں')) + '</span>' +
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
            '</section>';
          }
        },
        {
          fid: 'report_share_shaykh',
          render: function () {
            var shareBtns = mzOrder([
              { fid: 'rep_share_wa', id: 'mz-exp-wa', cls: 'ae-mz-btn ae-mz-btn-primary', ico: SVG.rabt, en: 'Send via WhatsApp', ur: 'واٹس ایپ پر بھیجیں' },
              { fid: 'rep_share_pdf', id: 'mz-exp-pdf', cls: 'ae-mz-btn ae-mz-btn-gold', ico: SVG.print, en: 'Download PDF', ur: 'پی ڈی ایف ڈاؤن لوڈ' },
              { fid: 'rep_share_copy', id: 'mz-exp-copy', cls: 'ae-mz-btn', ico: SVG.copy, en: 'Copy Summary', ur: 'خلاصہ کاپی' },
              { fid: 'rep_share_txt', id: 'mz-exp-txt', cls: 'ae-mz-btn', ico: '', en: 'Save Text', ur: 'ٹیکسٹ محفوظ کریں' }
            ], 'fid');
            if (!shareBtns.length) return '';
            return '<section class="ae-mz-card">' +
              '<h3 style="margin:0 0 6px;font-size:1rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(mzTitle('report_share_shaykh', 'Send Report to Hazrat DB', 'حضرت دامت برکاتہم کو رپورٹ بھیجیں')) +
              '</h3>' +
              '<p style="font-size:0.82rem;color:var(--mz-muted);margin:0 0 10px;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
                esc(L('Report will clearly include the active profile name (' + getReportProfileMeta().memberName + ' · ' + getReportProfileMeta().relation + ') and current Sabaq.', 'رپورٹ میں موجودہ فرد کا نام (' + getReportProfileMeta().memberName + ' · ' + getReportProfileMeta().relation + ') اور موجودہ سبق واضح طور پر درج ہوگا۔')) +
              '</p>' +
              '<div class="ae-mz-btn-row">' +
                shareBtns.map(function (b) {
                  return '<button type="button" class="' + b.cls + '" id="' + b.id + '">' + (b.ico ? (b.ico + ' ') : '') + '<span>' + esc(mzTitle(b.fid, b.en, b.ur)) + '</span></button>';
                }).join('') +
              '</div>' +
            '</section>';
          }
        },
        {
          fid: 'report_pin_setup',
          render: function () {
            return '<section class="ae-mz-card">' +
              '<div style="display:flex;flex-direction:column;gap:10px;">' +
                '<div>' +
                  '<div style="font-weight:700;font-size:0.94rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(mzTitle('report_pin_setup', 'PIN Lock', 'پن لاک')) + '</div>' +
                  '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(m.privatePin ? L('PIN lock active', 'پن لاک فعال ہے') : L('Optional lock for My Report', 'میری رپورٹ کے لیے اختیاری تالا')) + '</div>' +
                '</div>' +
                '<div class="ae-mz-btn-row">' +
                  '<input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" id="mz-pin-input" class="ae-mz-input" style="width:112px;text-align:center;" placeholder="' + esc(L('4 digits', '4 ہندسے')) + '" aria-label="' + esc(L('New 4-digit PIN', 'نیا 4 ہندسوں کا پن')) + '"/>' +
                  '<input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" id="mz-pin-confirm" class="ae-mz-input" style="width:124px;text-align:center;" placeholder="' + esc(L('Confirm PIN', 'پن کی تصدیق')) + '" aria-label="' + esc(L('Confirm 4-digit PIN', 'پن کی تصدیق کریں')) + '"/>' +
                  '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-pin-save">' + esc(L(m.privatePin ? 'Update PIN' : 'Set PIN', 'پن محفوظ')) + '</button>' +
                  (m.privatePin ? '<button type="button" class="ae-mz-btn" id="mz-pin-clear">' + esc(L('Remove', 'ہٹائیں')) + '</button>' : '') +
                '</div>' +
              '</div>' +
            '</section>';
          }
        }
      ], 'fid');

      root.innerHTML =
        '<div class="ae-mz-wrap">' +
          famBarHtml +
          (reportBlocks.length
            ? reportBlocks.map(function (b) { return b.render(); }).join('')
            : mzEmptyTabsHTML('No report sections are active right now.', 'اس وقت رپورٹ کے کوئی حصے فعال نہیں ہیں۔')) +
        '</div>';

      if (AE.Sulooq && typeof AE.Sulooq.bindMemberSwitcherBar === 'function') {
        AE.Sulooq.bindMemberSwitcherBar(root, function () {
          m = ensureState().mamulat;
          setPinUnlockedForCurrentMember(false);
          draftReflection = '';
          pinEntry = '';
          pinErr = '';
          showAllReflections = false;
          if (m.privatePin && !isPinUnlockedForCurrentMember()) paintPinGate();
          else paintUnlocked();
        });
      }

      var openMqDash = root.querySelector('#mz-rep-open-mq-dash');
      if (openMqDash) {
        openMqDash.addEventListener('click', function () {
          haptic('light');
          AE.navigate('mamulat-muraqaba', { tab: 'dashboard' });
        });
      }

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
          m = ensureState().mamulat;
          m.reflections.unshift({
            id: 'ref_' + Date.now(),
            date: todayKey(),
            time: (hh.length < 2 ? '0' + hh : hh) + ':' + (mm.length < 2 ? '0' + mm : mm),
            mood: selectedMood,
            text: val
          });
          m.todayDone.report = true;
          m.history[todayKey()] = Object.assign({}, m.todayDone);
          if (saveState()) {
            draftReflection = '';
            haptic('success', true);
            toast('Reflection saved.', 'تاثرات محفوظ ہو گئے۔');
          } else {
            m.reflections.shift();
          }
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

      var expWa = root.querySelector('#mz-exp-wa');
      if (expWa) expWa.addEventListener('click', function () {
        haptic('light');
        var pm = getReportProfileMeta();
        var confirmMsg = L(
          'Sending Rabta Report to Hazrat DB for:\n' + pm.memberName + ' (' + pm.relation + ')' + (pm.isSubProfile ? '\nVia: ' + pm.primaryName : '') + '\n\nContinue to WhatsApp?',
          'حضرت دامت برکاتہم کو ربط رپورٹ بھیجی جا رہی ہے:\n' + pm.memberName + ' (' + pm.relation + ')' + (pm.isSubProfile ? '\nبذریعہ: ' + pm.primaryName : '') + '\n\nکیا واٹس ایپ پر بھیجیں؟'
        );
        if (typeof global.confirm === 'function' && !global.confirm(confirmMsg)) return;
        var summaryTxt = buildExportText();
        var waUrl = 'https://wa.me/?text=' + encodeURIComponent(summaryTxt);
        try {
          global.open(waUrl, '_blank', 'noopener');
        } catch (_) {
          copyStr(summaryTxt, 'Report copied for WhatsApp.', 'رپورٹ کاپی ہو گئی۔');
        }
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
          setPinUnlockedForCurrentMember(true);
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
          setPinUnlockedForCurrentMember(false);
          saveState();
          toast('Private PIN lock removed.', 'نجی پن ختم کر دیا گیا۔');
          paintUnlocked();
        });
      }
    }

    if (m.privatePin && !isPinUnlockedForCurrentMember()) paintPinGate();
    else paintUnlocked();
  }

  /* ========================================================================
     PRODUCT 3: ZIKR & WAZAIF (PLATE 08)
     ======================================================================== */
  function getVisibleAzkarItems(listKey) {
    var data = (global.MASNOON_AZKAR && Array.isArray(global.MASNOON_AZKAR[listKey])) ? global.MASNOON_AZKAR[listKey] : [];
    var F = mzFm();
    var skipP = Boolean(listKey !== 'morning' && F && !F.isVisible('zikr_morning') && F.isVisible('zikr_evening'));
    return mzOrder(data, function (it) {
      return (it && AZKAR_ITEM_FID[it.id]) || (it ? ('azkar_' + it.id) : '');
    }, skipP ? { skipParent: true } : undefined);
  }

  function getAzkarProgress(listKey) {
    var data = getVisibleAzkarItems(listKey);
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
    var Fz = global.AEFeatures || null;
    setBar(Fz ? Fz.getTitle('zikr', 'Zikr & Wazaif', 'ذکر و وظائف', { lang: 'en' }) : 'Zikr & Wazaif', Fz ? Fz.getTitle('zikr', 'Zikr & Wazaif', 'ذکر و وظائف', { lang: 'ur' }) : 'ذکر و وظائف', 'zikr', { showSearch: true });

    var isMorning = new Date().getHours() < 12;
    var activePeriod = isMorning ? 'morning' : 'evening';
    var prog = getAzkarProgress(activePeriod);
    var rightNowView = isMorning ? 'zikr-morning' : 'zikr-evening';
    var rightNowLabelEn = 'Right Now · ' + (isMorning ? 'Morning Azkar' : 'Evening Azkar') + ' (' + prog.done + '/' + prog.total + ' Done)';
    var rightNowLabelUr = 'اس وقت · ' + (isMorning ? 'صبح کے اذکار' : 'شام کے اذکار') + ' (' + prog.done + '/' + prog.total + ' مکمل)';

    var tiles = [
      { fid: 'zikr_tasbeeh', view: 'zikr-tasbeeh', icon: icon('tasbeeh'), tEn: 'Smart Tasbeeh', tUr: 'سمارٹ تسبیح', sEn: 'Digital Counter', sUr: 'ڈیجیٹل تسبیح کاؤنٹر' },
      { fid: 'zikr_adaab', view: 'zikr-adaab', icon: icon('adaab'), tEn: 'Adaab-e-Zikr', tUr: 'آدابِ ذکر', sEn: 'Etiquette & Virtues', sUr: 'ذکر کے آداب و فضائل' },
      { fid: 'zikr_morning', view: 'zikr-morning', icon: icon('morning'), tEn: 'Morning Azkar', tUr: 'صبح کے اذکار', sEn: 'After Fajr', sUr: 'بعد از فجر' },
      { fid: 'zikr_evening', view: 'zikr-evening', icon: icon('evening'), tEn: 'Evening Azkar', tUr: 'شام کے اذکار', sEn: 'Night Shield & Duas', sUr: 'شام و رات کا حصار' },
      { fid: 'zikr_quranic', view: 'zikr-quranic', icon: icon('wazaif'), tEn: 'Quranic Wazaif', tUr: 'قرآنی وظائف', sEn: 'Manzil · Shifa · 40', sUr: 'منزل · شفا · 40 ربّنا' },
      { fid: 'zikr_misc', view: 'zikr-misc', icon: icon('misc'), tEn: 'Misc. Zikr', tUr: 'متفرق اذکار', sEn: 'Litanies · 99 Names', sUr: 'حزب البحر · 99 اسماء' }
    ];
    if (Fz) {
      tiles = Fz.applyList(tiles, 'fid').map(function (t) {
        return Object.assign({}, t, {
          tEn: Fz.getTitle(t.fid, t.tEn, t.tUr, { lang: 'en' }),
          tUr: Fz.getTitle(t.fid, t.tEn, t.tUr, { lang: 'ur' }),
          sEn: Fz.getSubtitle(t.fid, t.sEn, t.sUr, { lang: 'en' }),
          sUr: Fz.getSubtitle(t.fid, t.sEn, t.sUr, { lang: 'ur' })
        });
      });
    }

    var zikrHubHeading = Fz ? Fz.getTitle('zikr', 'Zikr & Wazaif', 'ذکر و وظائف') : L('Zikr & Wazaif', 'ذکر و وظائف');
    root.innerHTML =
      '<div class="ae-mz-wrap">' +
        '<h1 class="ae-mz-sr-only">' + esc(zikrHubHeading) + '</h1>' +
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
  function getVisibleTasbeehPresetKeys(includeCustom) {
    var z = ensureState().zikr;
    var visBuiltins = mzOrder(TASBEEH_BUILTIN_LIST, 'fid', mzVis('tasbeeh_presets') ? undefined : { skipParent: true });
    var keys = visBuiltins.map(function (x) { return x.key; });
    if (includeCustom && (mzVis('tasbeeh_custom_form') || z.presetId === 'custom')) {
      keys.push('custom');
    }
    if (!keys.length) keys.push('fatimah');
    return keys;
  }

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
      stepLabel: preset.fid ? mzTitle(preset.fid, preset.nameEn, preset.nameUr) : L(preset.nameEn, preset.nameUr),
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
    var visBuiltins = mzOrder(TASBEEH_BUILTIN_LIST, 'fid', mzVis('tasbeeh_presets') ? undefined : { skipParent: true });
    var fatimahVisible = visBuiltins.some(function (x) { return x.key === 'fatimah'; }) || !visBuiltins.length;
    if (z.presetId === 'fatimah' && fatimahVisible) {
      z.stepIdx = ((z.stepIdx || 0) + 1) % 3;
      z.count = 0;
    } else {
      var order = visBuiltins.map(function (x) { return x.key; });
      if (mzVis('tasbeeh_custom_form')) order.push('custom');
      if (!order.length) order.push('fatimah');
      var idx = order.indexOf(z.presetId);
      z.presetId = order[(idx + 1) % order.length];
      z.stepIdx = 0;
      z.count = 0;
      z.returnSync = null;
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
    syncTasbeehReturnTarget();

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
    if (hitTarget && meta.isFatimah && z.autoAdvance && currentTasbeehPainter) {
      currentTasbeehPainter(true);
    } else if (currentTasbeehPatcher) {
      currentTasbeehPatcher(true, milestone || hitTarget);
    } else if (currentTasbeehPainter) {
      currentTasbeehPainter(true);
    }
    return true;
  }

  function renderTasbeeh(root) {
    runCleanups();
    var z = ensureState().zikr;
    setBar('Smart Tasbeeh', 'سمارٹ تسبیح', 'zikr', { showSearch: false });
    setVolumeTasbeehBridge(Boolean(z.volKey));

    function paint(didPulse) {
      var showPresets = mzVis('tasbeeh_presets');
      var showCustomForm = mzVis('tasbeeh_custom_form');
      var showDisplayAudio = mzVis('tasbeeh_display_audio');
      var showControls = mzVis('tasbeeh_controls');
      var presetKeys = getVisibleTasbeehPresetKeys(true);
      if (presetKeys.indexOf(z.presetId) === -1) {
        z.presetId = presetKeys[0];
        z.stepIdx = 0;
        z.count = 0;
        z.returnSync = null;
        z.target = getActiveTasbeehMeta().target;
      }

      var meta = getActiveTasbeehMeta();
      var countNow = z.count || 0;
      var pct = Math.min(1, countNow / meta.target);
      var r = 109;
      var circ = 2 * Math.PI * r;
      var dash = circ * (1 - pct);
      var playingThis = isAudioPlayingUrl(meta.audio);
      var roundNum = Math.floor(Math.max(0, countNow - 1) / 33) + 1;
      var beadInRound = countNow === 0 ? 0 : (((countNow - 1) % 33) + 1);

      var visCtrlBtns = showControls ? mzOrder([
        {
          fid: 'tb_ctrl_undo',
          html: '<button type="button" class="ae-mz-btn" id="mz-tb-undo" aria-label="' + esc(L('Undo 1 count', '1 کم کریں')) + '"' + (countNow <= 0 ? ' disabled style="opacity:0.48;"' : '') + '>' + esc(mzTitle('tb_ctrl_undo', '-1', '-1')) + '</button>'
        },
        {
          fid: 'tb_ctrl_reset',
          html: '<button type="button" class="ae-mz-btn" id="mz-tb-reset">' + esc(mzTitle('tb_ctrl_reset', 'Reset', 'صفر')) + '</button>'
        },
        {
          fid: 'tb_ctrl_haptic',
          html: '<button type="button" class="ae-mz-btn" id="mz-tb-haptic">' + esc(mzTitle('tb_ctrl_haptic', 'Vibrate', 'وائبریشن') + ': ' + L(z.haptics ? 'On' : 'Off', z.haptics ? 'آن' : 'بند')) + '</button>'
        },
        {
          fid: 'tb_ctrl_next',
          html: '<button type="button" class="ae-mz-btn ae-mz-btn-primary" id="mz-tb-next"><span>' + esc(mzTitle('tb_ctrl_next', 'Next Dhikr ›', 'اگلا ذکر ›')) + '</span></button>'
        }
      ], 'fid') : [];
      var showTotals = showControls && mzVis('tb_ctrl_totals');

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
              (showPresets
                ? '<div style="width:100%;display:flex;align-items:center;gap:8px;">' +
                    '<select id="mz-tb-preset" class="ae-mz-select" style="flex:1 1 auto;" aria-label="' + esc(mzTitle('tasbeeh_presets', 'Select Dhikr Preset', 'ذکر منتخب کریں')) + '">' +
                      presetKeys.map(function (k) {
                        var p = TASBEEH_PRESETS[k];
                        var pLbl = p.fid ? mzTitle(p.fid, p.nameEn, p.nameUr) : L(p.nameEn, p.nameUr);
                        return '<option value="' + k + '"' + (z.presetId === k ? ' selected' : '') + '>' + esc(pLbl) + '</option>';
                      }).join('') +
                    '</select>' +
                  '</div>'
                : '') +

              (meta.isCustom && showCustomForm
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
                  (showDisplayAudio
                    ? '<div class="ae-mz-btn-row" style="gap:6px;">' +
                        '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (z.soundClick ? ' ae-mz-btn-gold' : '') + '" id="mz-tb-sound" aria-pressed="' + (z.soundClick ? 'true' : 'false') + '" aria-label="' + esc(L('Toggle bead sound', 'تسبیح کی آواز')) + '">' +
                          (z.soundClick ? SVG.audio : SVG.mute) + ' <span>' + esc(L(z.soundClick ? 'Sound: On' : 'Sound: Off', z.soundClick ? 'آواز: آن' : 'آواز: بند')) + '</span>' +
                        '</button>' +
                        (meta.audio
                          ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (playingThis ? ' ae-mz-btn-gold' : '') + '" id="mz-tb-audio">' +
                              (playingThis ? SVG.stop : SVG.play) + ' <span>' + esc(playingThis ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span>' +
                            '</button>'
                          : '') +
                      '</div>'
                    : '') +
                '</div>' +
                '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:clamp(1.55rem,5.8vw,2.05rem);color:var(--mz-text);margin:4px 0;">' + esc(meta.arabic) + '</div>' +
                (meta.tr ? '<div class="ae-mz-tr" style="margin:2px 0;">' + esc(meta.tr) + '</div>' : '') +
                (meta.en || meta.ur
                  ? '<div style="font-size:0.84rem;color:var(--mz-muted);margin-top:2px;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(meta.en, meta.ur)) + '</div>'
                  : '') +
              '</section>' +
            '</div>' +

            '<div class="ae-mz-tb-ring-col">' +
              '<div class="ae-mz-tasbeeh-zone" id="mz-tasbeeh-zone" role="region" aria-label="' + esc(L('Tasbeeh tap counter', 'تسبیح گننے کا حلقہ')) + '">' +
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
                    '<g id="mz-tb-beads-g">' + beadElements + '</g>' +
                    '<circle cx="135" cy="135" r="' + r + '" fill="none" stroke="var(--mz-border)" stroke-width="5"/>' +
                    '<circle id="mz-tb-ring-prog" cx="135" cy="135" r="' + r + '" fill="none" stroke="var(--mz-emerald)" stroke-width="6.5" stroke-linecap="round" transform="rotate(-90 135 135)" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dash.toFixed(1) + '"/>' +
                  '</svg>' +
                  '<span id="mz-tb-round" class="ae-mz-bead-round">' + esc(L('Round ' + roundNum, 'دور ' + roundNum)) + '</span>' +
                  '<span id="mz-tb-count" class="ae-mz-bead-count">' + countNow + '</span>' +
                  '<span id="mz-tb-target" class="ae-mz-bead-target">/ ' + meta.target + '</span>' +
                  '<span class="ae-mz-bead-hint' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Tap or Volume Down', 'ٹیپ کریں یا والیوم ڈاؤن دبائیں')) + '</span>' +
                '</button>' +
                '<span id="mz-tb-live" role="status" aria-live="polite" aria-atomic="true" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;"></span>' +
                '<div class="ae-mz-tb-kbd-hint"><kbd>Space</kbd><span>' + esc(L('to count dhikr', 'تسبیح گننے کے لیے')) + '</span></div>' +
              '</div>' +

              (visCtrlBtns.length
                ? '<div class="ae-mz-tb-actions"' + (visCtrlBtns.length < 4 ? ' style="grid-template-columns:repeat(' + visCtrlBtns.length + ',minmax(0,1fr));"' : '') + '>' +
                    visCtrlBtns.map(function (cb) { return cb.html; }).join('') +
                  '</div>'
                : '') +

              (showTotals
                ? '<div id="mz-tb-totals" style="font-size:0.78rem;color:var(--mz-muted);text-align:center;">' +
                    esc(L('Today: ' + (z.totalToday || 0) + ' · Lifetime: ' + (z.totalLifetime || 0), 'آج: ' + (z.totalToday || 0) + ' · کل: ' + (z.totalLifetime || 0))) +
                  '</div>'
                : '') +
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
          z.returnSync = null;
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
          syncTasbeehReturnTarget();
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
          syncTasbeehReturnTarget();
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

    function patchTasbeehInPlace(didPulse, announce) {
      var meta = getActiveTasbeehMeta();
      var countNow = z.count || 0;
      var pct = Math.min(1, countNow / meta.target);
      var r = 109;
      var circ = 2 * Math.PI * r;
      var dash = circ * (1 - pct);
      var roundNum = Math.floor(Math.max(0, countNow - 1) / 33) + 1;
      var beadInRound = countNow === 0 ? 0 : (((countNow - 1) % 33) + 1);

      var cntEl = root.querySelector('#mz-tb-count');
      if (!cntEl) { paint(didPulse); return; }
      cntEl.textContent = String(countNow);
      var tgtEl = root.querySelector('#mz-tb-target');
      if (tgtEl) tgtEl.textContent = '/ ' + meta.target;
      var rndEl = root.querySelector('#mz-tb-round');
      if (rndEl) rndEl.textContent = L('Round ' + roundNum, 'دور ' + roundNum);
      var progEl = root.querySelector('#mz-tb-ring-prog');
      if (progEl) progEl.setAttribute('stroke-dashoffset', dash.toFixed(1));

      var beadsG = root.querySelector('#mz-tb-beads-g');
      if (beadsG) {
        var bHtml = '';
        for (var bi = 0; bi < 33; bi++) {
          var ang = (bi / 33) * Math.PI * 2 - Math.PI / 2;
          var bx = 135 + Math.cos(ang) * 124;
          var by = 135 + Math.sin(ang) * 124;
          var isLit = bi < beadInRound;
          var isActive = (beadInRound > 0 && bi === beadInRound - 1);
          if (isActive) {
            bHtml += '<circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="8.2" fill="rgba(229,184,99,0.34)"/>';
          }
          bHtml += '<circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="' + (isActive ? '5.4' : (isLit ? '4.4' : '3.6')) + '" fill="url(#' + (isLit ? 'mzGoldBead' : 'mzMatteBead') + ')" stroke="' + (isActive ? '#FFF5D1' : (isLit ? 'rgba(112,73,4,0.45)' : 'rgba(120,110,95,0.35)')) + '" stroke-width="' + (isActive ? '1.3' : '0.6') + '"/>';
        }
        beadsG.innerHTML = bHtml;
      }

      var tapBtn = root.querySelector('#mz-bead-tap');
      if (tapBtn) {
        tapBtn.setAttribute('aria-label', L('Tap to count dhikr: ' + countNow + ' of ' + meta.target, 'ذکر گننے کے لیے ٹیپ کریں: ' + countNow + ' از ' + meta.target));
        if (didPulse) {
          tapBtn.classList.remove('pulse');
          void tapBtn.offsetWidth;
          tapBtn.classList.add('pulse');
          setTimeout(function () { try { tapBtn.classList.remove('pulse'); } catch (_) {} }, 110);
        }
      }

      var undoEl = root.querySelector('#mz-tb-undo');
      if (undoEl) {
        undoEl.disabled = countNow <= 0;
        undoEl.style.opacity = countNow <= 0 ? '0.48' : '';
      }

      var totEl = root.querySelector('#mz-tb-totals');
      if (totEl) {
        totEl.textContent = L('Today: ' + (z.totalToday || 0) + ' · Lifetime: ' + (z.totalLifetime || 0), 'آج: ' + (z.totalToday || 0) + ' · کل: ' + (z.totalLifetime || 0));
      }

      var liveEl = root.querySelector('#mz-tb-live');
      if (liveEl && (announce || countNow % 10 === 0 || countNow === meta.target)) {
        liveEl.textContent = L(countNow + ' of ' + meta.target, countNow + ' از ' + meta.target);
      }
    }

    var onSpaceKeyDown = function (ev) {
      if (ev.code !== 'Space' && ev.key !== ' ') return;
      if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var t = ev.target;
      if (t && t.tagName && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (t && t.isContentEditable) return;
      if (t && t.closest && t.closest('button:not(#mz-bead-tap), a, [role="dialog"]')) return;
      ev.preventDefault();
      tasbeehIncrement(false);
    };
    document.addEventListener('keydown', onSpaceKeyDown);

    var onAudioChange = function () { if (currentTasbeehPainter) paint(false); };
    document.addEventListener('ae:audio-change', onAudioChange);

    currentTasbeehPainter = paint;
    currentTasbeehPatcher = patchTasbeehInPlace;
    activeCleanups.push(function () {
      currentTasbeehPainter = null;
      currentTasbeehPatcher = null;
      setVolumeTasbeehBridge(false);
      document.removeEventListener('keydown', onSpaceKeyDown);
      document.removeEventListener('ae:audio-change', onAudioChange);
      stopAudioSafe();
    });

    paint(false);
    return function () { runCleanups(); };
  }

  /* 3. Adaab-e-Zikr: 'zikr-adaab' */
  function renderAdaab(root) {
    runCleanups();
    var rec = global.AERecitation;
    setBar('Adaab-e-Zikr', 'آدابِ ذکر', 'zikr', { showSearch: false });

    function syncAdaabAudioDOM() {
      var btns = root.querySelectorAll('[data-adaab-audio]');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        var url = b.getAttribute('data-adaab-audio') || '';
        var playing = url && isAudioPlayingUrl(url);
        b.classList.toggle('is-playing', !!playing);
        b.innerHTML = (playing ? SVG.stop : SVG.play) + '<span>' + esc(playing ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span>';
        var card = b.closest('.ae-rec-card');
        if (card) card.classList.toggle('is-playing', !!playing);
      }
    }

    var mastheadHTML = (rec && typeof rec.renderMastheadHTML === 'function')
      ? rec.renderMastheadHTML({
          darkHero: true,
          kicker: L('Sacred Etiquette', 'آدابِ ذکر'),
          title: L('Adaab-e-Zikr', 'آدابِ ذکر'),
          subtitle: L('Cultivate presence of heart, humility, and steady consistency.', 'حضورِ قلب، عاجزی اور استقامت کے ساتھ ذکرِ الٰہی کا اہتمام کریں۔')
        })
      : '';

    var adaabBlocks = mzOrder([
      {
        fid: 'adaab_virtues',
        render: function () {
          var visVirtues = mzOrder(ADAAB_CARDS, 'fid');
          if (!visVirtues.length) return '';
          return visVirtues.map(function (c, idx) {
            var stepLbl = padStep(idx + 1);
            var layersHTML = (rec && typeof rec.renderLayersHTML === 'function')
              ? rec.renderLayersHTML({ tr: c.tr, en: c.en, ur: c.ur })
              : '';
            return '<article class="ae-rec-card">' +
              '<div class="ae-rec-card-head">' +
                '<span class="ae-rec-medallion">' + stepLbl + '</span>' +
                '<div class="ae-rec-card-titles">' +
                  '<h3 class="ae-rec-card-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(mzTitle(c.fid, c.titleEn, c.titleUr)) + '</h3>' +
                  '<p class="ae-rec-card-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(c.badgeEn, c.badgeUr)) + '</p>' +
                '</div>' +
              '</div>' +
              '<div class="ae-rec-ar-well ae-ar" lang="ar" dir="rtl">' + esc(c.arabic) + '</div>' +
              layersHTML +
            '</article>';
          }).join('');
        }
      },
      {
        fid: 'adaab_etiquettes',
        render: function () {
          var visEtq = mzOrder(ADAAB_ETIQUETTE, 'fid');
          if (!visEtq.length) return '';
          return '<section class="ae-rec-card">' +
            '<h3 class="ae-rec-card-title' + (isUr() ? ' ae-ur' : '') + '" style="margin-bottom:10px;">' +
              esc(mzTitle('adaab_etiquettes', 'Core Etiquettes', 'بنیادی آداب')) +
            '</h3>' +
            visEtq.map(function (e, i) {
              var etLayers = (rec && typeof rec.renderLayersHTML === 'function')
                ? rec.renderLayersHTML({ en: e.bodyEn, ur: e.bodyUr })
                : ('<div class="ae-mz-en">' + esc(e.bodyEn) + '</div><div class="ae-mz-ur-text ae-ur">' + esc(e.bodyUr) + '</div>');
              return '<div style="padding:10px 0;border-bottom:1px solid var(--mz-border);">' +
                '<div style="font-weight:700;font-size:0.95rem;color:var(--mz-gold);" class="' + (isUr() ? 'ae-ur' : '') + '">' + (i + 1) + '. ' + esc(mzTitle(e.fid, e.en, e.ur)) + '</div>' +
                etLayers +
              '</div>';
            }).join('') +
          '</section>';
        }
      },
      {
        fid: 'adaab_duas',
        render: function () {
          var visDuas = mzOrder(ADAAB_DUAS, 'fid');
          if (!visDuas.length) return '';
          return '<h3 style="margin:16px 4px 10px;font-size:1.05rem;color:var(--mz-text);" class="' + (isUr() ? 'ae-ur' : '') + '">' +
            esc(mzTitle('adaab_duas', 'Duas Before & After Tilawah and Zikr', 'تلاوت اور ذکر سے پہلے و بعد کی دعائیں')) +
          '</h3>' +
          visDuas.map(function (d, idx) {
            var stepLbl = padStep(idx + 1);
            var duaTitle = mzTitle(d.fid, d.titleEn, d.titleUr);
            var aUrl = resolveLocalAudio(d.arabic, d.audio, '');
            var playingThis = isAudioPlayingUrl(aUrl);
            var layersHTML = (rec && typeof rec.renderLayersHTML === 'function')
              ? rec.renderLayersHTML({ tr: d.tr, en: d.en, ur: d.ur })
              : '';
            return '<article class="ae-rec-card' + (playingThis ? ' is-playing' : '') + '">' +
              '<div class="ae-rec-card-head">' +
                '<span class="ae-rec-medallion">' + stepLbl + '</span>' +
                '<div class="ae-rec-card-titles">' +
                  '<h3 class="ae-rec-card-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(duaTitle) + '</h3>' +
                '</div>' +
                '<div class="ae-rec-card-actions">' +
                  '<button type="button" class="ae-rec-icon-btn" data-adaab-copy="' + esc(d.fid) + '" aria-label="' + esc(L('Copy dua', 'دعا کاپی کریں')) + '" title="' + esc(L('Copy dua', 'دعا کاپی کریں')) + '">' + SVG.copy + '</button>' +
                '</div>' +
              '</div>' +
              '<div class="ae-rec-ar-well ae-ar" lang="ar" dir="rtl">' + esc(d.arabic) + '</div>' +
              layersHTML +
              (aUrl
                ? '<div class="ae-rec-action-dock">' +
                    '<button type="button" class="ae-rec-audio-pill' + (playingThis ? ' is-playing' : '') + '" data-adaab-audio="' + esc(aUrl) + '" data-adaab-lbl="' + esc(duaTitle) + '">' +
                      (playingThis ? SVG.stop : SVG.play) + '<span>' + esc(playingThis ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span>' +
                    '</button>' +
                  '</div>'
                : '') +
            '</article>';
          }).join('');
        }
      }
    ], 'fid');

    var adaabRenderedHTML = adaabBlocks.map(function (b) { return b.render(); }).join('');
    root.innerHTML =
      '<div class="ae-mz-wrap ae-rec-column">' +
        mastheadHTML +
        (adaabRenderedHTML || mzEmptyTabsHTML('No Adaab-e-Zikr sections are active right now.', 'اس وقت آدابِ ذکر کے کوئی حصے فعال نہیں ہیں۔')) +
      '</div>';

    var tbCleanup = (rec && typeof rec.bindToolbarControls === 'function') ? rec.bindToolbarControls(root) : null;
    var onAdaabAudioChange = function () { syncAdaabAudioDOM(); };
    document.addEventListener('ae:audio-change', onAdaabAudioChange);
    activeCleanups.push(function () {
      if (tbCleanup) tbCleanup();
      document.removeEventListener('ae:audio-change', onAdaabAudioChange);
    });

    root.querySelectorAll('[data-adaab-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var fid = b.getAttribute('data-adaab-copy');
        var d = ADAAB_DUAS.filter(function (x) { return x.fid === fid; })[0];
        if (d) copyStr([mzTitle(d.fid, d.titleEn, d.titleUr), d.arabic, d.en, d.ur].filter(Boolean).join('\n\n'), 'Dua copied', 'دعا کاپی ہو گئی');
      });
    });
    root.querySelectorAll('[data-adaab-audio]').forEach(function (b) {
      b.addEventListener('click', function () {
        toggleAudio(b.getAttribute('data-adaab-audio'), b.getAttribute('data-adaab-lbl'));
        setTimeout(syncAdaabAudioDOM, 60);
      });
    });
    return function () { runCleanups(); };
  }

  /* 4. Morning / Evening / After Salah / Jumu'ah / Night Azkar (All 31 Masnoon Entries Accessible) */
  function renderAzkarView(root, params, defaultCat) {
    runCleanups();
    var z = ensureState().zikr;
    var rec = global.AERecitation;
    var validCats = ['morning', 'evening', 'salah', 'jumuah', 'night'];
    var reqCat = (params && params.cat && validCats.indexOf(String(params.cat).toLowerCase()) !== -1)
      ? String(params.cat).toLowerCase()
      : (validCats.indexOf(defaultCat) !== -1 ? defaultCat : 'morning');
    var activeSub = reqCat;
    var highlightId = (params && params.id) ? String(params.id) : '';
    var toolbarCleanup = null;

    function getVisibleAzkarCats() {
      var F = mzFm();
      if (F && !F.isVisible('zikr_morning') && F.isVisible('zikr_evening')) {
        return mzOrder(AZKAR_CATS, 'fid', { skipParent: true }).filter(function (c) {
          return c.key !== 'morning';
        });
      }
      return mzOrder(AZKAR_CATS, 'fid');
    }

    function getCatHeading(cat) {
      if (cat === 'morning') return mzTitle('azkar_tab_morning', 'Morning Azkar', 'صبح کے اذکار');
      if (cat === 'evening') return mzTitle('azkar_tab_evening', 'Evening Azkar', 'شام کے اذکار');
      if (cat === 'salah') return mzTitle('azkar_tab_salah', 'After Salah Azkar', 'نماز کے بعد کے اذکار');
      if (cat === 'jumuah') return mzTitle('azkar_tab_jumuah', "Jumu'ah Azkar", 'جمعہ کے اذکار');
      return mzTitle('azkar_tab_night', 'Night Shield & Azkar', 'رات اور سونے کے اذکار');
    }

    function updateTopbarForCat(cat) {
      if (cat === 'morning') setBar('Morning Azkar', 'صبح کے اذکار', 'zikr', { showSearch: false });
      else if (cat === 'evening') setBar('Evening Azkar', 'شام کے اذکار', 'zikr', { showSearch: false });
      else if (cat === 'salah') setBar('After Salah Azkar', 'نماز کے بعد کے اذکار', 'zikr', { showSearch: false });
      else if (cat === 'jumuah') setBar("Jumu'ah Azkar", 'جمعہ کے اذکار', 'zikr', { showSearch: false });
      else setBar('Night Shield & Azkar', 'رات اور سونے کے اذکار', 'zikr', { showSearch: false });
    }

    function syncAzkarAudioDOM() {
      var btns = root.querySelectorAll('[data-azk-audio]');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        var url = b.getAttribute('data-azk-audio') || '';
        var playing = url && isAudioPlayingUrl(url);
        b.classList.toggle('is-playing', !!playing);
        b.innerHTML = (playing ? SVG.stop : SVG.play) + '<span>' + esc(playing ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span>';
        var card = b.closest('.ae-rec-card');
        if (card) card.classList.toggle('is-playing', !!playing);
      }
    }

    function paint() {
      if (toolbarCleanup) { toolbarCleanup(); toolbarCleanup = null; }
      var visCats = getVisibleAzkarCats();
      if (!visCats.length) {
        updateTopbarForCat(activeSub);
        root.innerHTML = '<div class="ae-mz-wrap ae-rec-column">' + mzEmptyTabsHTML() + '</div>';
        return;
      }
      if (!visCats.some(function (c) { return c.key === activeSub; })) {
        activeSub = visCats[0].key;
      }
      updateTopbarForCat(activeSub);

      var list = getVisibleAzkarItems(activeSub);
      var byId = {};
      list.forEach(function (it) { byId[it.id] = it; });
      var prog = getAzkarProgress(activeSub);

      var mastheadHTML = (rec && typeof rec.renderMastheadHTML === 'function')
        ? rec.renderMastheadHTML({
            darkHero: true,
            kicker: L('Masnoon Adhkar', 'مسنون اذکار'),
            title: getCatHeading(activeSub),
            subtitle: L('Authentic Prophetic remembrances', 'مستند مسنون اذکار'),
            done: prog.done,
            total: prog.total,
            totalLabelEn: 'completed today',
            totalLabelUr: 'آج مکمل',
            resetHTML: list.length ? '<button type="button" class="ae-rec-tb-btn is-ghost" id="mz-azk-reset">' + esc(L('Reset', 'دوبارہ')) + '</button>' : ''
          })
        : '';

      root.innerHTML =
        '<div class="ae-mz-wrap ae-rec-column">' +
          '<div class="ae-mz-tabs" role="tablist" aria-label="' + esc(L('Azkar Categories', 'اذکار کے اوقات')) + '">' +
            visCats.map(function (c) {
              var p = getAzkarProgress(c.key);
              return '<button type="button" role="tab" aria-selected="' + (activeSub === c.key ? 'true' : 'false') + '" class="ae-mz-tab' + (activeSub === c.key ? ' active' : '') + '" data-azk-tab="' + c.key + '">' +
                esc(mzTitle(c.fid, c.en, c.ur)) + ' (' + p.total + ')' +
              '</button>';
            }).join('') +
          '</div>' +

          mastheadHTML +

          '<div id="mz-azk-list">' +
            (list.length
              ? list.map(function (item, idx) {
                  var target = Math.max(1, Number(item.count) || 1);
                  var cur = Math.max(0, Math.min(target, Number(z.azkarDone[item.id]) || 0));
                  var done = cur >= target;
                  var stepLbl = padStep(idx + 1);
                  var itemFid = AZKAR_ITEM_FID[item.id] || ('azkar_' + item.id);
                  var rawTitle = cleanText(mzTitle(itemFid, item.title_en, item.title_ur || item.title_en));
                  var cleanTitle = (rec && typeof rec.cleanHeaderText === 'function') ? rec.cleanHeaderText(rawTitle) : rawTitle;
                  var cleanRef = (rec && typeof rec.cleanSubtitleText === 'function') ? rec.cleanSubtitleText(cleanText(item.ref || ''), cleanTitle, idx + 1) : cleanText(item.ref || '');
                  var audioUrl = resolveLocalAudio(item.arabic, item.audio_url || '', '');
                  var playingThis = isAudioPlayingUrl(audioUrl);
                  var isTargetCard = highlightId && highlightId === item.id;

                  var audioBtnHTML = audioUrl
                    ? '<button type="button" class="ae-rec-audio-pill' + (playingThis ? ' is-playing' : '') + '" data-azk-audio="' + esc(audioUrl) + '" data-azk-lbl="' + esc(cleanTitle) + '" aria-label="' + esc(playingThis ? L('Stop audio', 'آواز بند کریں') : L('Listen', 'سنیں')) + '">' +
                        (playingThis ? SVG.stop : SVG.play) + '<span>' + esc(playingThis ? L('Stop', 'روکیں') : L('Listen', 'سنیں')) + '</span>' +
                      '</button>'
                    : '';

                  var layersHTML = (rec && typeof rec.renderLayersHTML === 'function')
                    ? rec.renderLayersHTML({
                        tr: cleanText(item.transliteration || ''),
                        en: cleanText(item.english || ''),
                        ur: cleanText(item.urdu || ''),
                        repeat: target
                      })
                    : '';

                  var disclosureHTML = (rec && typeof rec.renderScholarlyDisclosureHTML === 'function')
                    ? rec.renderScholarlyDisclosureHTML({
                        sourceNote: cleanText(item.sourceNote || ''),
                        titleClean: cleanTitle,
                        labelEn: 'Source & Virtue',
                        labelUr: 'حوالہ و فضیلت'
                      })
                    : '';

                  var dockHTML = (rec && typeof rec.renderCounterDockHTML === 'function')
                    ? rec.renderCounterDockHTML({
                        key: item.id,
                        cur: cur,
                        max: target,
                        checklist: target <= 1,
                        showTasbeeh: target >= 33,
                        tasbeehAttrs: 'data-azk-tasbeeh="' + esc(item.id) + '" data-open-tasbeeh-custom="' + esc(item.id) + '"',
                        audioBtnHTML: audioBtnHTML
                      })
                    : '';

                  return '<article class="ae-rec-card' + (done ? ' is-done' : '') + (playingThis ? ' is-playing' : '') + (isTargetCard ? ' is-highlighted' : '') + '" data-azk-card="' + esc(item.id) + '" data-rec-key="' + esc(item.id) + '">' +
                    '<div class="ae-rec-card-head">' +
                      '<span class="ae-rec-medallion' + (done ? ' is-done' : '') + '" data-rec-step-label="' + stepLbl + '">' + (done ? SVG.check : stepLbl) + '</span>' +
                      '<div class="ae-rec-card-titles">' +
                        '<h3 class="ae-rec-card-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(cleanTitle) + '</h3>' +
                        (cleanRef ? '<p class="ae-rec-card-sub">' + esc(cleanRef) + '</p>' : '') +
                      '</div>' +
                      '<div class="ae-rec-card-actions">' +
                        (item.grade ? '<span class="ae-rec-grade-pill' + (isUr() ? ' ae-ur' : '') + '">' + esc(localizeGrade(item.grade)) + '</span>' : '') +
                        '<button type="button" class="ae-rec-icon-btn" data-azk-copy="' + esc(item.id) + '" aria-label="' + esc(L('Copy dua', 'دعا کاپی کریں')) + '" title="' + esc(L('Copy dua', 'دعا کاپی کریں')) + '">' + SVG.copy + '</button>' +
                      '</div>' +
                    '</div>' +
                    '<div class="ae-rec-ar-well ae-ar" lang="ar" dir="rtl">' + esc(item.arabic) + '</div>' +
                    layersHTML +
                    disclosureHTML +
                    dockHTML +
                  '</article>';
                }).join('')
              : mzEmptyTabsHTML('No Azkar items are active in this tab right now.', 'اس ٹیب میں اس وقت کوئی ذکر فعال نہیں ہے۔')) +
          '</div>' +
        '</div>';

      if (rec && typeof rec.bindToolbarControls === 'function') {
        toolbarCleanup = rec.bindToolbarControls(root);
      }

      root.querySelectorAll('[data-azk-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeSub = b.getAttribute('data-azk-tab');
          highlightId = '';
          updateTopbarForCat(activeSub);
          paint();
        });
      });

      var rst = root.querySelector('#mz-azk-reset');
      if (rst) {
        rst.addEventListener('click', function () {
          list.forEach(function (item) { delete z.azkarDone[item.id]; });
          saveState();
          if (rec && typeof rec.playFeedback === 'function') rec.playFeedback('reset');
          else haptic('light');
          paint();
        });
      }

      function applyAzkarCount(cardEl, item, nextVal, fbKind, autoAdv) {
        var target = Math.max(1, Number(item.count) || 1);
        var clamped = Math.max(0, Math.min(target, nextVal));
        var nowDone = clamped >= target;
        z.azkarDone[item.id] = clamped;
        saveState();
        if (rec && typeof rec.patchCounterDock === 'function') {
          rec.patchCounterDock(cardEl, clamped, target);
        }
        var updatedProg = getAzkarProgress(activeSub);
        if (rec && typeof rec.patchMastheadProgress === 'function') {
          rec.patchMastheadProgress(root, updatedProg.done, updatedProg.total, 'completed today', 'آج مکمل');
        }
        if (rec && typeof rec.playFeedback === 'function') {
          rec.playFeedback(fbKind || (nowDone ? 'complete' : 'tap'));
        } else {
          haptic(nowDone ? 'success' : 'light');
        }
        if (autoAdv && nowDone) maybeAutoAdvanceCard(cardEl);
      }

      var listEl = root.querySelector('#mz-azk-list');
      if (listEl) {
        listEl.addEventListener('click', function (ev) {
          var cntBtn = ev.target.closest('[data-rec-cnt-action]');
          if (cntBtn) {
            var act = cntBtn.getAttribute('data-rec-cnt-action');
            var id = cntBtn.getAttribute('data-rec-cnt-key');
            var item = byId[id];
            if (!item) return;
            var cardEl = cntBtn.closest('.ae-rec-card');
            var target = Math.max(1, Number(item.count) || 1);
            var cur = Math.max(0, Math.min(target, Number(z.azkarDone[id]) || 0));

            if (act === 'tasbeeh') {
              var tbFid = AZKAR_ITEM_FID[item.id] || ('azkar_' + item.id);
              var rawT = cleanText(mzTitle(tbFid, item.title_en, item.title_ur || item.title_en));
              z.presetId = 'custom';
              z.customTitle = (rec && typeof rec.cleanHeaderText === 'function') ? rec.cleanHeaderText(rawT) : rawT;
              z.customArabic = item.arabic;
              z.customTarget = target;
              z.target = target;
              z.count = cur;
              z.returnSync = { kind: 'azkar', key: item.id, target: target, slug: activeSub };
              saveState();
              AE.navigate('zikr-tasbeeh');
              return;
            }
            if (act === 'inc') {
              if (cur >= target) return;
              var incNext = Math.min(target, cur + 1);
              applyAzkarCount(cardEl, item, incNext, incNext >= target ? 'complete' : 'tap', true);
              return;
            }
            if (act === 'plus10') {
              if (cur >= target) return;
              var p10Next = Math.min(target, cur + 10);
              applyAzkarCount(cardEl, item, p10Next, p10Next >= target ? 'complete' : 'tap', true);
              return;
            }
            if (act === 'dec') {
              if (cur <= 0) return;
              applyAzkarCount(cardEl, item, Math.max(0, cur - 1), 'undo', false);
              return;
            }
            if (act === 'reset') {
              if (cur <= 0) return;
              applyAzkarCount(cardEl, item, 0, 'reset', false);
              return;
            }
            if (act === 'toggle') {
              var wasDone = cur >= target;
              applyAzkarCount(cardEl, item, wasDone ? 0 : target, wasDone ? 'undo' : 'complete', !wasDone);
              return;
            }
            return;
          }

          var audBtn = ev.target.closest('[data-azk-audio]');
          if (audBtn) {
            toggleAudio(audBtn.getAttribute('data-azk-audio'), audBtn.getAttribute('data-azk-lbl'));
            setTimeout(syncAzkarAudioDOM, 60);
            return;
          }

          var cpBtn = ev.target.closest('[data-azk-copy]');
          if (cpBtn) {
            var cItem = byId[cpBtn.getAttribute('data-azk-copy')];
            if (cItem) {
              var cpFid = AZKAR_ITEM_FID[cItem.id] || ('azkar_' + cItem.id);
              copyStr([mzTitle(cpFid, cItem.title_en, cItem.title_ur || cItem.title_en), cItem.arabic, cItem.english, cItem.urdu, cItem.ref].filter(Boolean).join('\n\n'), 'Azkar copied', 'ذکر کاپی ہو گیا');
            }
          }
        });
      }

      if (highlightId) {
        var targetCard = root.querySelector('[data-azk-card="' + highlightId + '"]');
        if (targetCard && typeof targetCard.scrollIntoView === 'function') {
          setTimeout(function () {
            try { targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
          }, 120);
        }
      }
    }

    var onAzkarAudioChange = function () { syncAzkarAudioDOM(); };
    document.addEventListener('ae:audio-change', onAzkarAudioChange);
    activeCleanups.push(function () {
      if (toolbarCleanup) { toolbarCleanup(); toolbarCleanup = null; }
      document.removeEventListener('ae:audio-change', onAzkarAudioChange);
    });

    paint();
    return function () { runCleanups(); };
  }

  /* 5. Quranic Wazaif: 'zikr-quranic' (Deep-Link params.slug + Unified Reader + Play All + Display Settings) */
  function renderQuranicWazaif(root, params) {
    runCleanups();
    var rec = global.AERecitation;
    setBar('Quranic Wazaif', 'قرآنی وظائف', 'zikr', { showSearch: false });

    var activeSlug = null;
    var activeTopic = null;
    var searchQ = '';
    var readerHistPushed = false;
    var disposed = false;
    var toolbarCleanup = null;
    activeCleanups.push(function () {
      disposed = true;
      if (toolbarCleanup) { toolbarCleanup(); toolbarCleanup = null; }
    });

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

    function getVisibleQwList() {
      return mzOrder(QURANIC_WAZAIF_LIST, 'fid');
    }

    function paintList() {
      stopSequence(false);
      if (toolbarCleanup) { toolbarCleanup(); toolbarCleanup = null; }
      var visibleQw = getVisibleQwList();
      root.innerHTML =
        '<div class="ae-mz-wrap ae-rec-column">' +
          '<div class="ae-mz-art-hero" style="background-image:url(\'art/nafi/card_manuscript.webp\');">' +
            '<h3 style="margin:0 0 4px;font-size:1.05rem;color:#FFFDF7;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Quranic Wazaif', 'قرآنی وظائف')) +
            '</h3>' +
            '<p style="font-size:0.84rem;color:rgba(247,240,224,0.88);margin:0;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
              esc(L('Choose a collection to read or listen.', 'پڑھنے یا سننے کے لیے کوئی بھی وظیفہ منتخب کریں۔')) +
            '</p>' +
          '</div>' +
          (visibleQw.length
            ? '<div class="ae-mz-hub-grid">' +
                visibleQw.map(function (w, idx) {
                  return '<button type="button" class="ae-mz-hub-card" data-qw-slug="' + w.slug + '">' +
                    '<span class="ae-rec-medallion">' + padStep(idx + 1) + '</span>' +
                    '<div class="ae-mz-hub-copy">' +
                      '<div class="ae-mz-hub-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(mzTitle(w.fid, w.titleEn, w.titleUr)) + '</div>' +
                      '<div class="ae-mz-hub-desc' + (isUr() ? ' ae-ur' : '') + '">' + esc(mzSub(w.fid, w.descEn, w.descUr)) + '</div>' +
                    '</div>' +
                    '<span class="ae-mz-hub-chev" aria-hidden="true">' + SVG.chev + '</span>' +
                  '</button>';
                }).join('') +
              '</div>'
            : mzEmptyTabsHTML('No Quranic Wazaif are active right now.', 'اس وقت کوئی قرآنی وظیفہ فعال نہیں ہے۔')) +
        '</div>';

      root.querySelectorAll('[data-qw-slug]').forEach(function (b) {
        b.addEventListener('click', function () {
          openSlug(b.getAttribute('data-qw-slug'));
        });
      });
    }

    function openSlug(slug, isInitialParam) {
      stopSequence(false);
      var metaCheck = QURANIC_WAZAIF_LIST.filter(function (w) { return w.slug === slug; })[0];
      if (!metaCheck || !mzVis(metaCheck.fid)) {
        activeSlug = null;
        activeTopic = null;
        paintList();
        return;
      }
      activeSlug = slug;
      searchQ = '';
      if (!isInitialParam && !readerHistPushed) {
        readerHistPushed = true;
        if (AE && typeof AE.pushHistoryStep === 'function') AE.pushHistoryStep('qw-reader');
      }
      root.innerHTML = '<div class="ae-mz-wrap ae-rec-column"><div class="ae-rec-card"><p class="ae-mz-en" style="margin:0;">' + esc(L('Loading...', 'لوڈ ہو رہا ہے...')) + '</p></div></div>';
      AE.loadTopic(slug).then(function (topic) {
        if (disposed || !document.body.contains(root) || activeSlug !== slug) return;
        activeTopic = topic;
        paintReader();
      }).catch(function () {
        if (disposed || !document.body.contains(root) || activeSlug !== slug) return;
        root.innerHTML = '<div class="ae-mz-wrap ae-rec-column"><div class="ae-rec-card"><p class="ae-mz-en">' + esc(L('Unable to load right now.', 'ابھی لوڈ نہیں ہو سکا۔')) + '</p><button type="button" class="ae-mz-btn" id="mz-qw-back">' + esc(L('Back', 'واپس')) + '</button></div></div>';
        var bk = root.querySelector('#mz-qw-back');
        if (bk) bk.addEventListener('click', exitReader);
      });
    }

    function paintReader() {
      if (!activeTopic) { paintList(); return; }
      var metaItem = QURANIC_WAZAIF_LIST.filter(function (w) { return w.slug === activeSlug; })[0];
      if (metaItem && !mzVis(metaItem.fid)) {
        activeSlug = null;
        activeTopic = null;
        paintList();
        return;
      }
      if (toolbarCleanup) { toolbarCleanup(); toolbarCleanup = null; }
      var intro = getTopicIntro(activeTopic, activeSlug);
      var subLine = metaItem ? mzSub(metaItem.fid, metaItem.descEn, metaItem.descUr) : '';
      var verseCount = activeTopic.verses ? activeTopic.verses.length : 0;
      var stats = getTopicCounterStats(activeTopic, activeSlug, false);

      var mastheadHTML = (rec && typeof rec.renderMastheadHTML === 'function')
        ? rec.renderMastheadHTML({
            darkHero: true,
            kicker: L('Quranic Wazaif', 'قرآنی وظائف'),
            title: getTopicTitle(activeTopic, activeSlug),
            subtitle: subLine,
            intro: intro,
            introLabelEn: 'About & Guidance',
            introLabelUr: 'تعارف و ہدایات',
            done: stats.total > 0 ? stats.done : 0,
            total: stats.total > 0 ? stats.total : 0,
            totalLabelEn: 'recitations completed',
            totalLabelUr: 'اذکار مکمل',
            playAllHTML: buildTopicPlayAllButtonHTML(activeTopic, activeSlug)
          })
        : '';

      root.innerHTML =
        '<div class="ae-mz-wrap ae-rec-column">' +
          '<div class="ae-rec-back-bar">' +
            '<button type="button" class="ae-rec-tb-btn" id="mz-qw-back">&larr; ' + esc(L('All Quranic Wazaif', 'تمام قرآنی وظائف')) + '</button>' +
            '<span class="ae-rec-count-pill">' + verseCount + ' ' + esc(L('Entries', 'آیات')) + '</span>' +
          '</div>' +
          mastheadHTML +
          buildTopicWarningHTML(activeTopic) +
          '<div style="margin-bottom:12px;">' +
            '<input type="search" id="mz-qw-search" class="ae-mz-input" value="' + esc(searchQ) + '" placeholder="' + esc(L('Filter verses or keywords...', 'تلاش کریں...')) + '" aria-label="Search collection"/>' +
          '</div>' +
          '<div id="mz-qw-items">' + buildTopicCardsHTML(activeTopic, activeSlug, { filter: searchQ }) + '</div>' +
        '</div>';

      if (rec && typeof rec.bindToolbarControls === 'function') {
        toolbarCleanup = rec.bindToolbarControls(root);
      }

      var bk = root.querySelector('#mz-qw-back');
      if (bk) bk.addEventListener('click', exitReader);

      var playAllBtn = root.querySelector('[data-topic-playall]');
      if (playAllBtn) {
        playAllBtn.addEventListener('click', function () {
          if (seqState.active) {
            stopSequence(false);
            syncTopicAudioDOM(root, activeTopic, activeSlug);
          } else {
            startAudioSequence(getPlayableTopicEntries(activeTopic, activeSlug), function () {
              syncTopicAudioDOM(root, activeTopic, activeSlug);
            });
          }
        });
      }

      var itemsBox = root.querySelector('#mz-qw-items');
      function bindItems() {
        bindTopicCardActions(itemsBox, activeTopic, activeSlug, function () {
          if (stats.total > 0 && rec && typeof rec.patchMastheadProgress === 'function') {
            var upd = getTopicCounterStats(activeTopic, activeSlug, false);
            rec.patchMastheadProgress(root, upd.done, upd.total, 'recitations completed', 'اذکار مکمل');
          }
        }, function () {
          syncTopicAudioDOM(root, activeTopic, activeSlug);
        });
      }
      bindItems();

      var srch = root.querySelector('#mz-qw-search');
      if (srch) {
        srch.addEventListener('input', function () {
          searchQ = srch.value;
          if (itemsBox) {
            itemsBox.innerHTML = buildTopicCardsHTML(activeTopic, activeSlug, { filter: searchQ });
            bindItems();
          }
        });
      }
    }

    var onQwAudioChange = function () {
      if (activeTopic) syncTopicAudioDOM(root, activeTopic, activeSlug);
    };
    document.addEventListener('ae:audio-change', onQwAudioChange);
    activeCleanups.push(function () {
      document.removeEventListener('ae:audio-change', onQwAudioChange);
    });

    if (params && params.slug) {
      var targetSlug = String(params.slug).toLowerCase().trim();
      var targetQw = QURANIC_WAZAIF_LIST.filter(function (w) { return w.slug === targetSlug; })[0];
      if (targetQw && mzVis(targetQw.fid)) {
        openSlug(targetSlug, true);
        return function () { runCleanups(); };
      }
    }
    paintList();
    return function () { runCleanups(); };
  }

  /* 6. Misc. Zikr: 'zikr-misc' (Deep Links + All 8 Classical Litanies + 99 Names Audio & Quiz + Custom Builder) */
  function renderMiscZikr(root, params) {
    /* Seamless handoff when Universal Search routes night/salah/jumuah Azkar via zikr-misc */
    if (params && params.cat && ['morning', 'evening', 'night', 'salah', 'jumuah'].indexOf(String(params.cat).toLowerCase()) !== -1) {
      return renderAzkarView(root, params, String(params.cat).toLowerCase());
    }

    runCleanups();
    var z = ensureState().zikr;
    var rec = global.AERecitation;
    setBar('Misc. Zikr', 'متفرق اذکار', 'zikr', { showSearch: false });

    var activeSection = 'litanies';
    var openLitanySlug = null;
    var openLitanyTopic = null;
    var litanyHistPushed = false;
    var litanyToolbarCleanup = null;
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
        if (activeSection === 'names' && namesMode === 'quiz' && mzVis('names_mode_browse')) {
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

    function getVisibleMiscTabs() {
      var defs = [
        { fid: 'misc_tab_litanies', key: 'litanies', en: 'Litanies', ur: 'وظائف و درود' },
        { fid: 'misc_tab_names', key: 'names', en: '99 Names', ur: '99 اسماء' },
        { fid: 'misc_tab_studio', key: 'builder', en: 'Wazifa Studio', ur: 'وظیفہ اسٹوڈیو' }
      ];
      return mzOrder(defs, 'fid');
    }

    function openLitanyBySlug(slug, bodyEl, isInitialParam) {
      stopSequence(false);
      var targetBody = bodyEl || root.querySelector('#mz-misc-body');
      var metaCheck = MISC_TOPICS.filter(function (t) { return t.slug === slug; })[0];
      if (!metaCheck || !mzVis(metaCheck.fid)) {
        openLitanySlug = null;
        openLitanyTopic = null;
        paintLitanies(targetBody);
        return;
      }
      openLitanySlug = slug;
      openLitanyTopic = null;
      if (!isInitialParam && !litanyHistPushed) {
        litanyHistPushed = true;
        if (AE && typeof AE.pushHistoryStep === 'function') AE.pushHistoryStep('litany-reader');
      }
      if (slug === 'dua-e-saifi' && !isMashaikh()) {
        openLitanyTopic = { __mashaikhBlocked: true };
        paintLitanies(targetBody);
        return;
      }
      if (targetBody) {
        targetBody.innerHTML = '<div class="ae-rec-card"><p class="ae-mz-en" style="margin:0;">' + esc(L('Loading...', 'لوڈ ہو رہا ہے...')) + '</p></div>';
      }
      AE.loadTopic(slug).then(function (topic) {
        if (disposed || !document.body.contains(root) || openLitanySlug !== slug) return;
        openLitanyTopic = topic;
        paintLitanies(root.querySelector('#mz-misc-body'));
      }).catch(function () {
        if (disposed || !document.body.contains(root) || openLitanySlug !== slug) return;
        var b = root.querySelector('#mz-misc-body');
        if (b) b.innerHTML = '<div class="ae-rec-card"><p class="ae-mz-en" style="margin:0;">' + esc(L('Unable to load right now.', 'ابھی لوڈ نہیں ہو سکا۔')) + '</p></div>';
      });
    }

    function paint() {
      if (litanyToolbarCleanup) { litanyToolbarCleanup(); litanyToolbarCleanup = null; }
      var visTabs = getVisibleMiscTabs();
      if (!visTabs.length) {
        root.innerHTML = '<div class="ae-mz-wrap">' + mzEmptyTabsHTML() + '</div>';
        return;
      }
      if (!visTabs.some(function (t) { return t.key === activeSection; })) {
        activeSection = visTabs[0].key;
        if (activeSection !== 'litanies') {
          initialLitanySlug = '';
          openLitanySlug = null;
          openLitanyTopic = null;
        }
      }
      var colClass = (activeSection === 'litanies') ? ' ae-rec-column' : '';
      root.innerHTML =
        '<div class="ae-mz-wrap' + colClass + '">' +
          '<div class="ae-mz-tabs ae-mz-tabs-3" style="grid-template-columns:repeat(' + visTabs.length + ',minmax(0,1fr));" role="tablist">' +
            visTabs.map(function (t) {
              var isAct = activeSection === t.key;
              return '<button type="button" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '" class="ae-mz-tab' + (isAct ? ' active' : '') + '" data-misc-tab="' + t.key + '" data-section="' + t.key + '">' +
                esc(mzTitle(t.fid, t.en, t.ur)) +
              '</button>';
            }).join('') +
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
      if (litanyToolbarCleanup) { litanyToolbarCleanup(); litanyToolbarCleanup = null; }
      var mashaikhOn = isMashaikh();

      if (openLitanySlug) {
        var openMeta = MISC_TOPICS.filter(function (t) { return t.slug === openLitanySlug; })[0];
        if (!openMeta || !mzVis(openMeta.fid)) {
          openLitanySlug = null;
          openLitanyTopic = null;
        }
      }

      if (openLitanySlug === 'dua-e-saifi' && !mashaikhOn) {
        body.innerHTML =
          '<div class="ae-rec-back-bar">' +
            '<button type="button" class="ae-rec-tb-btn" id="mz-lit-back">&larr; ' + esc(L('All Litanies', 'تمام وظائف')) + '</button>' +
          '</div>' +
          buildMashaikhGateHTML({
            itemEn: "Dua-e-Saifi & Khatm-e-Jami' Khwajagan",
            itemUr: 'دعائے سیفی اور ختمِ جمیع خواجگان'
          });
        var bkBlocked = body.querySelector('#mz-lit-back');
        if (bkBlocked) bkBlocked.addEventListener('click', function () { exitLitanyReader(true); });
        bindMashaikhGateActions(body);
        return;
      }

      if (openLitanySlug && openLitanyTopic && !openLitanyTopic.__mashaikhBlocked) {
        var intro = getTopicIntro(openLitanyTopic, openLitanySlug);
        var metaItem = MISC_TOPICS.filter(function (t) { return t.slug === openLitanySlug; })[0];
        var subLine = metaItem ? mzSub(metaItem.fid, metaItem.descEn, metaItem.descUr) : '';
        var verseCount = openLitanyTopic.verses ? openLitanyTopic.verses.length : 0;
        var stats = getTopicCounterStats(openLitanyTopic, openLitanySlug, false);

        var mastheadHTML = (rec && typeof rec.renderMastheadHTML === 'function')
          ? rec.renderMastheadHTML({
              darkHero: true,
              kicker: L('Classical Litanies & Guides', 'مستند وظائف و درود'),
              title: getTopicTitle(openLitanyTopic, openLitanySlug),
              subtitle: subLine,
              intro: intro,
              introLabelEn: 'About & Guidance',
              introLabelUr: 'تعارف و ہدایات',
              done: stats.total > 0 ? stats.done : 0,
              total: stats.total > 0 ? stats.total : 0,
              totalLabelEn: 'recitations completed',
              totalLabelUr: 'اذکار مکمل',
              playAllHTML: buildTopicPlayAllButtonHTML(openLitanyTopic, openLitanySlug)
            })
          : '';

        body.innerHTML =
          '<div class="ae-rec-back-bar">' +
            '<button type="button" class="ae-rec-tb-btn" id="mz-lit-back">&larr; ' + esc(L('All Litanies', 'تمام وظائف')) + '</button>' +
            '<div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
              (openLitanySlug === 'dua-e-saifi' && mashaikhOn ? buildMashaikhBadgeHTML() : '') +
              '<span class="ae-rec-count-pill">' + verseCount + ' ' + esc(L('Entries', 'اجزاء')) + '</span>' +
            '</div>' +
          '</div>' +
          mastheadHTML +
          buildTopicWarningHTML(openLitanyTopic) +
          '<div id="mz-lit-items">' + buildTopicCardsHTML(openLitanyTopic, openLitanySlug, {}) + '</div>';

        if (rec && typeof rec.bindToolbarControls === 'function') {
          litanyToolbarCleanup = rec.bindToolbarControls(body);
        }

        var bk = body.querySelector('#mz-lit-back');
        if (bk) bk.addEventListener('click', function () { exitLitanyReader(true); });

        var playAllBtn = body.querySelector('[data-topic-playall]');
        if (playAllBtn) {
          playAllBtn.addEventListener('click', function () {
            if (seqState.active) {
              stopSequence(false);
              syncTopicAudioDOM(body, openLitanyTopic, openLitanySlug);
            } else {
              startAudioSequence(getPlayableTopicEntries(openLitanyTopic, openLitanySlug), function () {
                syncTopicAudioDOM(body, openLitanyTopic, openLitanySlug);
              });
            }
          });
        }

        bindTopicCardActions(body.querySelector('#mz-lit-items'), openLitanyTopic, openLitanySlug, function () {
          if (stats.total > 0 && rec && typeof rec.patchMastheadProgress === 'function') {
            var upd = getTopicCounterStats(openLitanyTopic, openLitanySlug, false);
            rec.patchMastheadProgress(body, upd.done, upd.total, 'recitations completed', 'اذکار مکمل');
          }
        }, function () {
          syncTopicAudioDOM(body, openLitanyTopic, openLitanySlug);
        });
        return;
      }

      var visibleTopics = mzOrder(MISC_TOPICS, 'fid').filter(function (t) {
        return t.slug !== 'dua-e-saifi' || mashaikhOn;
      });

      body.innerHTML = visibleTopics.length
        ? '<div class="ae-mz-hub-grid">' +
            visibleTopics.map(function (t, idx) {
              var isAdv = t.slug === 'dua-e-saifi';
              return '<button type="button" class="ae-mz-hub-card" data-lit-slug="' + t.slug + '">' +
                '<span class="ae-rec-medallion">' + padStep(idx + 1) + '</span>' +
                '<div class="ae-mz-hub-copy">' +
                  '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                    '<div class="ae-mz-hub-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(mzTitle(t.fid, t.titleEn, t.titleUr)) + '</div>' +
                    (isAdv ? buildMashaikhBadgeHTML() : '') +
                  '</div>' +
                  '<div class="ae-mz-hub-desc' + (isUr() ? ' ae-ur' : '') + '">' + esc(mzSub(t.fid, t.descEn, t.descUr)) + '</div>' +
                '</div>' +
                '<span class="ae-mz-hub-chev" aria-hidden="true">' + SVG.chev + '</span>' +
              '</button>';
            }).join('') +
          '</div>'
        : mzEmptyTabsHTML('No litanies are active right now.', 'اس وقت کوئی وظیفہ فعال نہیں ہے۔');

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
      if (!body) return;
      var names = Array.isArray(global.ASMA_UL_HUSNA_99) ? global.ASMA_UL_HUSNA_99 : [];
      var headerAudio = 'audio/taleem/e5f4435b.mp3';
      var playingHdr = isAudioPlayingUrl(headerAudio);

      var visModes = mzOrder([
        { fid: 'names_mode_browse', mode: 'browse', id: 'mz-asma-mode-browse', en: 'Browse 99 Names', ur: '99 اسماء دیکھیں' },
        { fid: 'names_mode_quiz', mode: 'quiz', id: 'mz-asma-mode-quiz', en: 'Flashcard Quiz', ur: 'حفظ کوئز' }
      ], 'fid');
      if (!visModes.length) {
        body.innerHTML = mzEmptyTabsHTML('No 99 Names modes are active right now.', 'اس وقت اسمائے حسنیٰ کا کوئی حصہ فعال نہیں ہے۔');
        return;
      }
      if (!visModes.some(function (md) { return md.mode === namesMode; })) {
        namesMode = visModes[0].mode;
        if (namesMode !== 'quiz') quizHistPushed = false;
      }

      var showAyahAudio = mzVis('names_ayah_audio');
      var showNamesSearch = mzVis('names_search');
      if (!showNamesSearch) namesQuery = '';

      body.innerHTML =
        '<div class="ae-mz-card">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;' + ((namesMode === 'browse' && !showNamesSearch) ? 'margin-bottom:0;' : 'margin-bottom:10px;') + '">' +
            '<div class="ae-mz-btn-row" style="gap:6px;">' +
              visModes.map(function (md) {
                var isBrowse = md.mode === 'browse';
                var actCls = namesMode === md.mode ? (isBrowse ? ' ae-mz-btn-primary' : ' ae-mz-btn-gold') : '';
                return '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + actCls + '" id="' + md.id + '">' +
                  (isBrowse ? esc(mzTitle(md.fid, md.en, md.ur)) : (SVG.quiz + ' <span>' + esc(mzTitle(md.fid, md.en, md.ur)) + '</span>')) +
                '</button>';
              }).join('') +
            '</div>' +
            (showAyahAudio
              ? '<button type="button" class="ae-mz-btn ae-mz-btn-sm' + (playingHdr ? ' ae-mz-btn-gold' : '') + '" id="mz-asma-verse-audio" aria-label="' + esc(L('Listen Quranic Ayah on Asma-ul-Husna', 'اسمائے حسنیٰ کی قرآنی آیت سنیں')) + '">' +
                  (playingHdr ? SVG.stop : SVG.audio) + ' <span>' + esc(mzTitle('names_ayah_audio', 'Ayah 7:180', 'آیت 7:180')) + '</span>' +
                '</button>'
              : '') +
          '</div>' +
          (namesMode === 'browse'
            ? (showNamesSearch
                ? '<input type="search" id="mz-asma-search" class="ae-mz-input" value="' + esc(namesQuery) + '" placeholder="' + esc(L('Search 99 Names (English, Urdu, or #)...', 'اسمائے حسنیٰ تلاش کریں...')) + '" aria-label="Search 99 Names"/>'
                : '')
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
        if (!qEntry || !resultsEl) return;
        var qAudio = resolveAsmaAudio(qEntry);
        var answered = quizState.picked !== -1;

        resultsEl.innerHTML =
          '<section class="ae-mz-card" style="text-align:center;">' +
            '<div style="font-size:0.78rem;font-weight:700;color:var(--mz-gold);">#' + qEntry[0] + ' · ' + esc(qEntry[5] || '') + '</div>' +
            '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:clamp(2rem,8vw,2.6rem);margin:10px 0 6px;color:var(--mz-text);">' + esc(qEntry[1]) + '</div>' +
            '<div style="font-size:1.02rem;font-weight:700;color:var(--mz-emerald);margin-bottom:10px;">' + esc(qEntry[2]) + '</div>' +
            (qAudio
              ? '<div style="margin-bottom:10px;"><button type="button" class="ae-mz-btn ae-mz-btn-sm" id="mz-quiz-audio">' + SVG.play + ' <span>' + esc(L('Listen', 'سنیں')) + '</span></button></div>'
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
        var rawQ = String(namesQuery || '').trim().slice(0, 200);
        var q = rawQ.toLowerCase();
        var eng = global.AESearchEngine;
        var hasSmart = !!(eng && typeof eng.matchesSmartOffline === 'function');
        var filtered = names.filter(function (n) {
          if (!rawQ) return true;
          var hayRaw = String(n[0]) + ' ' + n[1] + ' ' + n[2] + ' ' + n[3] + ' ' + n[4] + ' ' + n[5];
          return hasSmart ? eng.matchesSmartOffline(hayRaw, rawQ) : (hayRaw.toLowerCase().indexOf(q) !== -1);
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
            '<span class="ae-mz-name-meaning' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(n[3], n[4])) + '</span>' +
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
      var layersHTML = (rec && typeof rec.renderLayersHTML === 'function')
        ? rec.renderLayersHTML({ tr: entry[2], en: entry[3], ur: entry[4], skipClean: true })
        : ('<div class="ae-mz-en" style="margin-top:6px;">' + esc(entry[3]) + '</div><div class="ae-mz-ur-text ae-ur" style="text-align:center;">' + esc(entry[4]) + '</div>');
      var dispLbl = (rec && typeof rec.getActiveSummaryLabel === 'function') ? rec.getActiveSummaryLabel() : '';
      var html =
        '<div class="ae-mz-sheet" style="padding:6px 4px;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
            '<div style="font-size:0.8rem;color:var(--mz-gold);font-weight:700;">#' + num + (entry[5] ? ' · ' + esc(entry[5]) : '') + '</div>' +
            '<button type="button" class="ae-rec-tb-btn" style="min-height:36px;padding:0 11px;font-size:0.76rem;" data-mz-sheet-act="open-rec-settings">' +
              esc(L('Display', 'ڈسپلے') + (dispLbl ? ' · ' + dispLbl : '')) +
            '</button>' +
          '</div>' +
          '<div class="ae-rec-ar-well is-centered ae-ar" lang="ar" dir="rtl">' + esc(entry[1]) + '</div>' +
          '<div style="font-size:1.05rem;font-weight:700;color:var(--mz-emerald);text-align:center;margin-bottom:4px;">' + esc(entry[2]) + '</div>' +
          layersHTML +
          '<div class="ae-mz-btn-row" style="justify-content:center;margin-top:14px;">' +
            (audioUrl
              ? '<button type="button" class="ae-mz-btn" data-mz-sheet-act="asma-audio" data-audio-url="' + esc(audioUrl) + '" data-audio-lbl="' + esc(entry[2]) + '">' +
                  SVG.play + ' <span>' + esc(L('Listen', 'سنیں')) + '</span>' +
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
          z.returnSync = null;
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
          var rtl = isUr();
          var baseHref = (typeof location !== 'undefined' && location.href) ? location.href.replace(/[^/]*$/, '') : '';
          var arFontUrl = baseHref + 'fonts/AlQuranNeo-v5x1.woff2';
          var urFontUrl = baseHref + 'fonts/JameelNooriNastaleeq.woff2';
          var itemsHtml = (z.customWazifas || []).map(function (w, i) {
            return '<div class="item">' +
              '<div class="it-title">' + (i + 1) + '. ' + escClean(w.title) + ' (<span class="num-ltr">' + w.target + 'x</span>)</div>' +
              (w.arabic ? '<div class="it-ar" lang="ar" dir="rtl">' + esc(w.arabic) + '</div>' : '') +
              (w.note ? '<div class="it-note">' + escClean(w.note) + '</div>' : '') +
            '</div>';
          }).join('');
          var htmlDoc = '<!DOCTYPE html><html lang="' + (rtl ? 'ur' : 'en') + '" dir="' + (rtl ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8">' +
            '<title>' + esc(L('Al-Ehsan - Personal Wazifa Sheet', 'الاحسان - ذاتی وظائف شیٹ')) + '</title>' +
            '<style>' +
              '@font-face{font-family:"AlQuran Neo v5x1";src:url("' + arFontUrl + '") format("woff2");font-weight:400;}' +
              '@font-face{font-family:"Jameel Noori Nastaleeq";src:url("' + urFontUrl + '") format("woff2");font-weight:400;}' +
              '@page{size:A4 portrait;margin:14mm;}' +
              '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
              '.num-ltr{direction:ltr;unicode-bidi:isolate;font-family:system-ui,-apple-system,sans-serif;}' +
              'body{margin:0;background:#fff;color:#17221e;font-family:' + (rtl ? '"Jameel Noori Nastaleeq",serif' : 'system-ui,-apple-system,sans-serif') + ';font-size:' + (rtl ? '14px' : '12px') + ';line-height:' + (rtl ? '1.95' : '1.5') + ';}' +
              'h1{margin:0 0 6px;font-size:20px;font-weight:' + (rtl ? '400' : '800') + ';color:#0c4a38;border-bottom:2px solid #0c4a38;padding-bottom:6px;}' +
              '.date{font-size:11.5px;color:#555;margin-bottom:14px;}' +
              '.item{border:1px solid #d7cebc;border-radius:8px;padding:12px;margin-bottom:10px;page-break-inside:avoid;break-inside:avoid;}' +
              '.it-title{font-weight:' + (rtl ? '400' : '700') + ';font-size:15px;color:#0b3b2d;}' +
              '.it-ar{font-family:"AlQuran Neo v5x1",serif;font-weight:400;font-size:22px;line-height:2;margin:8px 0;text-align:right;direction:rtl;}' +
              '.it-note{font-size:12px;color:#444;}' +
            '</style></head><body>' +
            '<h1>' + esc(L('Al-Ehsan - Personal Wazifa Sheet', 'الاحسان - ذاتی وظائف شیٹ')) + '</h1>' +
            '<div class="date">' + esc(L('Printed: ', 'تاریخ: ') + todayKey()) + '</div>' +
            itemsHtml +
            '</body></html>';
          printOrShareHtmlPdf(htmlDoc, 'al-ehsan-personal-wazaif-' + todayKey() + '.pdf');
        });
      }
    }

    var onMiscAudioChange = function () {
      if (!disposed && activeSection === 'litanies' && openLitanyTopic) {
        syncTopicAudioDOM(root.querySelector('#mz-misc-body'), openLitanyTopic, openLitanySlug);
      }
    };
    document.addEventListener('ae:audio-change', onMiscAudioChange);
    activeCleanups.push(function () {
      disposed = true;
      if (litanyToolbarCleanup) { litanyToolbarCleanup(); litanyToolbarCleanup = null; }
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

    if (initialLitanySlug && activeSection === 'litanies') {
      var initMeta = MISC_TOPICS.filter(function (t) { return t.slug === initialLitanySlug; })[0];
      if (initMeta && mzVis(initMeta.fid)) {
        openLitanyBySlug(initialLitanySlug, root.querySelector('#mz-misc-body'), true);
      }
    }

    return function () { runCleanups(); };
  }

  /* ========================================================================
     CONTEXTUAL PRODUCT SHEETS (Ma'mulat & Zikr)
     ======================================================================== */
  function buildMamulatSheetHTML() {
    var m = ensureState().mamulat;
    var rec = global.AERecitation;
    var dispSummary = (rec && typeof rec.getActiveSummaryLabel === 'function') ? rec.getActiveSummaryLabel() : '';
    var wuqufOpts = [
      { min: 30, en: '30m', ur: '30 منٹ' },
      { min: 60, en: '60m', ur: '60 منٹ' },
      { min: 120, en: '2h', ur: '2 گھنٹے' },
      { min: 0, en: 'Off', ur: 'بند' }
    ];
    return '<div class="ae-mz-sheet">' +
      '<button type="button" class="ae-mz-sheet-cta" data-mz-sheet-act="open-rec-settings">' +
        '<div>' +
          '<div class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Reading & Display Settings', 'مطالعہ اور ڈسپلے ترتیبات')) + '</div>' +
          '<div style="font-size:0.78rem;font-weight:500;opacity:0.86;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
            esc(L('Languages, Arabic/Urdu sizes & counter options', 'زبانیں، عربی و اردو سائز اور کاؤنٹر ترتیبات') + (dispSummary ? ' · ' + dispSummary : '')) +
          '</div>' +
        '</div>' +
        SVG.chev +
      '</button>' +

      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Rest / Travel Pause', 'سفر / آرام کا وقفہ')) + '</div>' +
          '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Pause daily tracking while resting or travelling', 'سفر یا آرام کے دوران روزانہ ریکارڈ روکیں')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-mz-toggle' + (m.restPause ? ' on' : '') + '" data-mz-sheet-act="m-rest">' + esc(m.restPause ? L('On', 'آن') : L('Off', 'بند')) + '</button>' +
      '</div>' +

      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Muraqaba Voice Guidance', 'مراقبہ صوتی رہنمائی')) + '</div>' +
          '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Hazrat DB guidance + Allah 3x on start, La Ilaha Illallah alarm on end', 'شروع میں حضرت کی رہنمائی و اللہ ×3 اور اختتام پر لا الہ الا اللہ الارم')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-mz-toggle' + (m.muraqabaVoiceAlarm !== false ? ' on' : '') + '" data-mz-sheet-act="m-voice">' + esc(m.muraqabaVoiceAlarm !== false ? L('On', 'آن') : L('Off', 'بند')) + '</button>' +
      '</div>' +

      '<div class="ae-mz-sheet-row" style="flex-direction:column;align-items:stretch;">' +
        '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Sabaq Duration', 'سبق کا دورانیہ')) + '</div>' +
        '<div class="ae-mz-pill-row">' +
          [{ min: 15, en: '15m', ur: '15 منٹ' }, { min: 30, en: '30m', ur: '30 منٹ' }, { min: 45, en: '45m', ur: '45 منٹ' }, { min: 60, en: '60m', ur: '60 منٹ' }].map(function (pr) {
            return '<button type="button" class="ae-mz-pill' + (getSabaqMin(m, m.muraqabaLatifa) === pr.min ? ' active' : '') + '" data-mz-sheet-act="m-mins" data-val="' + pr.min + '">' + esc(L(pr.en, pr.ur)) + '</button>';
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
            '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('PIN Lock', 'پن لاک')) + '</div>' +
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
    var rec = global.AERecitation;
    var dispSummary = (rec && typeof rec.getActiveSummaryLabel === 'function') ? rec.getActiveSummaryLabel() : '';
    return '<div class="ae-mz-sheet">' +
      '<button type="button" class="ae-mz-sheet-cta" data-mz-sheet-act="open-rec-settings">' +
        '<div>' +
          '<div class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Reading & Display Settings', 'مطالعہ اور ڈسپلے ترتیبات')) + '</div>' +
          '<div style="font-size:0.78rem;font-weight:500;opacity:0.86;" class="' + (isUr() ? 'ae-ur' : '') + '">' +
            esc(L('Languages, Arabic/Urdu sizes & counter options', 'زبانیں، عربی و اردو سائز اور کاؤنٹر ترتیبات') + (dispSummary ? ' · ' + dispSummary : '')) +
          '</div>' +
        '</div>' +
        SVG.chev +
      '</button>' +

      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Vibration', 'وائبریشن')) + '</div>' +
          '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Gentle pulse on each tap & milestones', 'ہر ٹیپ اور 33/66/99/100 پر احساس')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-mz-toggle' + (z.haptics ? ' on' : '') + '" data-mz-sheet-act="z-haptics">' + esc(z.haptics ? L('On', 'آن') : L('Off', 'بند')) + '</button>' +
      '</div>' +

      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Bead Sound', 'تسبیح کی آواز')) + '</div>' +
          '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Soft click on each count', 'ہر گنتی پر ہلکی آواز')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-mz-toggle' + (z.soundClick ? ' on' : '') + '" data-mz-sheet-act="z-sound">' + esc(z.soundClick ? L('On', 'آن') : L('Off', 'بند')) + '</button>' +
      '</div>' +

      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Volume Button Counting', 'والیوم بٹن سے گنتی')) + '</div>' +
          '<div style="font-size:0.8rem;color:var(--mz-muted);" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Count using the phone Volume Down button', 'فون کے والیوم ڈاؤن بٹن سے تسبیح گنیں')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-mz-toggle' + (z.volKey ? ' on' : '') + '" data-mz-sheet-act="z-vol">' + esc(z.volKey ? L('On', 'آن') : L('Off', 'بند')) + '</button>' +
      '</div>' +

      '<div class="ae-mz-sheet-row">' +
        '<div>' +
          '<div style="font-weight:700;" class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L('Auto-Next in Tasbeeh-e-Fatimah', 'تسبیحِ فاطمہ میں خودکار اگلا ذکر')) + '</div>' +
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

      if (act === 'open-rec-settings') {
        if (global.AERecitation && typeof global.AERecitation.openSettingsSheet === 'function') {
          global.AERecitation.openSettingsSheet();
        }
        return;
      }

      if (act === 'm-rest') {
        m.restPause = !m.restPause;
        saveState();
        haptic('light');
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
        if (!muraqabaSessionActive && !muraqabaActiveTimerRunning && AE && typeof AE.rerender === 'function') AE.rerender(true);
        return;
      }
      if (act === 'm-voice') {
        m.muraqabaVoiceAlarm = m.muraqabaVoiceAlarm === false;
        if (!m.muraqabaVoiceAlarm) stopMuraqabaVoice3x();
        saveState();
        haptic('light');
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
        if (!muraqabaSessionActive && !muraqabaActiveTimerRunning && AE && typeof AE.rerender === 'function') AE.rerender(true);
        return;
      }
      if (act === 'm-mins') {
        setSabaqMin(m, m.muraqabaLatifa, Number(btn.getAttribute('data-val')) || 15);
        saveState();
        haptic('light');
        if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
        if (!muraqabaSessionActive && !muraqabaActiveTimerRunning && AE && typeof AE.rerender === 'function') AE.rerender(true);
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
          setPinUnlockedForCurrentMember(true);
          sheetPinPromptOpen = false;
          sheetPinErr = '';
          saveState();
          haptic('success', true);
          toast('Private 4-digit PIN updated.', 'نجی پن تبدیل کر دیا گیا۔');
          if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.innerHTML = buildMamulatSheetHTML();
          return;
        }
        m.privatePin = '';
        setPinUnlockedForCurrentMember(false);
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
          z.returnSync = null;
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

    ensureState();
    bindGlobalSheetActions();
    bindGlobalAudioSequenceListener();
    startWuqufGlobalMonitor();
    setTimeout(injectStyles, 50);

    function withMzStyles(fn) {
      return function () {
        injectStyles();
        ensureTaleemAudioMapLoaded();
        return fn.apply(this, arguments);
      };
    }

    /* Cleanup volume-tasbeeh bridge whenever route changes away */
    if (!global.__aeMzRouteBound) {
      global.__aeMzRouteBound = true;
      document.addEventListener('ae:route', function (ev) {
        var r = ev && ev.detail ? ev.detail.route : '';
        if (r !== 'zikr-tasbeeh') {
          setVolumeTasbeehBridge(false);
        }
        if (r !== 'mamulat-report') {
          setPinUnlockedForCurrentMember(false);
        }
        if (r !== 'mamulat-muraqaba') {
          var stray = document.getElementById('ae-mz-torso-zoom-modal');
          if (stray && stray.parentNode) stray.parentNode.removeChild(stray);
        }
      });
    }

    /* Expose Hardware Volume Down Tasbeeh hook */
    AE.tasbeehIncrement = function () {
      return tasbeehIncrement(true);
    };

    /* Product 2: Naqshbandi Ma'mulat Views */
    AE.registerView('mamulat', withMzStyles(renderMamulatHub));
    AE.registerView('mamulat-muraqaba', withMzStyles(renderMuraqaba));
    AE.registerView('mamulat-tasbiyat', withMzStyles(renderTasbiyat));
    AE.registerView('mamulat-tilawat', withMzStyles(renderTilawat));
    AE.registerView('mamulat-wuquf', withMzStyles(renderWuquf));
    AE.registerView('mamulat-rabt', withMzStyles(renderRabt));
    AE.registerView('mamulat-card', withMzStyles(renderMamulatCard));
    AE.registerView('mamulat-report', withMzStyles(renderReport));

    /* Product 3: Zikr & Wazaif Views */
    AE.registerView('zikr', withMzStyles(renderZikrHub));
    AE.registerView('zikr-tasbeeh', withMzStyles(renderTasbeeh));
    AE.registerView('zikr-adaab', withMzStyles(renderAdaab));
    AE.registerView('zikr-morning', withMzStyles(function (root, params) { return renderAzkarView(root, params, 'morning'); }));
    AE.registerView('zikr-evening', withMzStyles(function (root, params) { return renderAzkarView(root, params, 'evening'); }));
    AE.registerView('zikr-quranic', withMzStyles(renderQuranicWazaif));
    AE.registerView('zikr-misc', withMzStyles(renderMiscZikr));

    /* Contextual Product Sheets */
    if (typeof AE.registerProductSheet === 'function') {
      AE.registerProductSheet('mamulat', withMzStyles(function (container) {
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
      }));

      AE.registerProductSheet('zikr', withMzStyles(function (container) {
        var html = buildZikrSheetHTML();
        if (container && container.nodeType === 1) {
          container.innerHTML = html;
          return;
        }
        if (typeof AE.openSheet === 'function') {
          AE.openSheet(L('Zikr & Tasbeeh Settings', 'ذکر اور تسبیح کی ترتیبات'), html);
        }
      }));
    }

    return true;
  }

  if (!initModule()) {
    document.addEventListener('DOMContentLoaded', initModule);
  }
})(window);
