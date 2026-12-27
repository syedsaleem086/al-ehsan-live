/**
 * Noorani Qaida (Hardoi Edition) - Practice Suite, Games, Chalkboard, Voice Mirror, Videos & Certificate
 * Exposes window.QAIDA_PRACTICE = {
 *   render(container, subView),
 *   startTakhtiQuiz(takhtiId, containerEl),
 *   renderEnrollmentAndCert(containerEl),
 *   openVoiceMirror(arabicText),
 *   isInSubview(),
 *   goBack(),
 *   teardown()
 * }
 * Zero dependencies, 100% offline, strict single-language (ur | ro | en),
 * strict AlQuran Neo v5x1 Arabic + Jameel Noori Nastaleeq Urdu typography.
 */
(function () {
  'use strict';

  /* ========================================================================
     1. STATE & HOST CONTRACT HELPERS
     ======================================================================== */
  var _rootContainer = null;
  var _currentView = 'hub';
  var _hubTab = 'drills'; // 'drills' | 'studios'
  var _scopeMode = 'studied'; // 'studied' | 'all' | 'takhti'
  var _scopeTakhtiId = 1;
  var _activeCleanups = [];
  var _activeSuspenders = [];
  var _lifecycleBound = false;
  var _modalEl = null;
  var _modalCleanup = null;
  var _srsCorrectMap = {}; // key -> consecutive correct ratings

  var _fallbackState = {
    xp: 0,
    streak: 0,
    lastStudyDate: null,
    completedTakhtis: [],
    mistakes: [],
    quizBest: {},
    profile: { student: '', teacher: '', madrasa: '', date: '' },
    tajweedColors: true
  };

  function nq() {
    return window.NQ || {};
  }

  function getState() {
    var api = nq();
    if (!api.state) api.state = _fallbackState;
    return api.state;
  }

  function saveState() {
    var api = nq();
    if (typeof api.saveState === 'function') {
      try { api.saveState(); } catch (e) {}
    }
  }

  function esc(s) {
    var api = nq();
    if (typeof api.esc === 'function') return api.esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Strict single-language resolver: ONLY 'ur' | 'ro' | 'en' (never 'both')
  function lang() {
    var api = nq();
    var raw = 'ur';
    if (typeof api.lang === 'function') {
      try { raw = api.lang() || 'ur'; } catch (e) { raw = 'ur'; }
    } else if (api.state && api.state.lang) {
      raw = api.state.lang;
    }
    if (raw === 'ur' || raw === 'ro' || raw === 'en') return raw;
    if (raw === 'both') return 'en';
    return 'en';
  }

  var UR_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  function num(n) {
    var str = String(n == null ? 0 : n);
    if (lang() !== 'ur') return str;
    return str.replace(/\d/g, function (d) { return UR_DIGITS[Number(d)]; });
  }

  // Fallback dictionary for common curriculum Urdu labels when NQ.tx is unavailable
  var LABEL_I18N_FALLBACK = {
    'تنوین': { ro: 'Tanween', en: 'Tanween' },
    'نون ساکن': { ro: 'Noon Sakin', en: 'Noon Sakinah' },
    'اذان': { ro: 'Azan', en: 'Azan' },
    'کلماتِ اسلام': { ro: 'Kalimaat-e-Islam', en: 'Kalimaat of Islam' },
    'کلماتِ اذان': { ro: 'Kalimaat-e-Azan', en: 'Words of Azan' }
  };

  function toAsciiDigits(s) {
    return String(s || '').replace(/[\u06F0-\u06F9\u0660-\u0669]/g, function (d) {
      var code = d.charCodeAt(0);
      return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
    });
  }

  function translateRefFallback(urText, l) {
    if (!urText) return '';
    var s = toAsciiDigits(urText);
    if (l === 'ro') {
      return s
        .replace(/پ\s*(\d+)\s*ع\s*(\d+)/g, 'Para $1, Ruku $2')
        .replace(/پ\s*(\d+)/g, 'Para $1')
        .replace(/اور پانچ جگہ ہے/g, 'aur 5 jagah hai')
        .replace(/سورہ کافرون/g, 'Surah Al-Kafiroon')
        .replace(/متعدد جگہ ہیں/g, 'kai jagah aata hai')
        .replace(/،/g, ', ');
    }
    return s
      .replace(/پ\s*(\d+)\s*ع\s*(\d+)/g, 'Juz $1, Ruku $2')
      .replace(/پ\s*(\d+)/g, 'Juz $1')
      .replace(/اور پانچ جگہ ہے/g, 'and 5 other places')
      .replace(/سورہ کافرون/g, 'Surah Al-Kafiroon')
      .replace(/متعدد جگہ ہیں/g, 'multiple places')
      .replace(/،/g, ', ');
  }

  function tx(urSource, targetLang) {
    var src = String(urSource == null ? '' : urSource).trim();
    if (!src) return '';
    var l = targetLang || lang();
    if (l === 'ur') return src;

    var api = nq();
    if (!targetLang && typeof api.tx === 'function') {
      try {
        var res = api.tx(src);
        if (res && res !== src) return res;
      } catch (e) {}
    }

    var guides = window.QAIDA_CHAPTER_GUIDES;
    if (guides && guides.i18n && guides.i18n[src]) {
      var rec = guides.i18n[src];
      if (l === 'ro' && rec.ro) return rec.ro;
      if (l === 'en' && rec.en) return rec.en;
      if (rec.en || rec.ro) return rec.en || rec.ro;
    }

    if (LABEL_I18N_FALLBACK[src]) {
      return LABEL_I18N_FALLBACK[src][l] || LABEL_I18N_FALLBACK[src].en;
    }

    if (/[پع]|متعدد|سورہ/.test(src)) {
      return translateRefFallback(src, l);
    }

    return src;
  }

  // Plain-text strict single-language helper for attributes, <option>, placeholders, toasts
  function T(ur, en, ro) {
    var l = lang();
    if (l === 'ur') return String(ur == null ? '' : ur);
    if (l === 'ro') {
      if (ro != null && ro !== '') return String(ro);
      var looked = tx(ur, 'ro');
      if (looked && looked !== String(ur || '')) return looked;
      return String(en != null && en !== '' ? en : (ur || ''));
    }
    if (en != null && en !== '') return String(en);
    var lookedEn = tx(ur, 'en');
    if (lookedEn && lookedEn !== String(ur || '')) return lookedEn;
    return String(ur || '');
  }

  // Wrap inline Quranic Arabic runs inside Latin (ro/en) strings in strict AlQuran Neo v5x1
  var INLINE_AR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF][\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u200C\u200D\u0640\s]*[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]|[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g;
  function fmtInlineArInLatin(text) {
    var s = String(text == null ? '' : text);
    if (!/[\u0600-\u06FF]/.test(s)) return esc(s);
    var out = '';
    var lastIdx = 0;
    INLINE_AR_RE.lastIndex = 0;
    var m;
    while ((m = INLINE_AR_RE.exec(s)) !== null) {
      if (m.index > lastIdx) out += esc(s.slice(lastIdx, m.index));
      var seg = m[0];
      var lead = seg.match(/^\s*/)[0];
      var trail = seg.match(/\s*$/)[0];
      var core = seg.trim();
      out += esc(lead) + '<bdi class="nqp-ar-inline" dir="rtl" lang="ar">' + esc(core) + '</bdi>' + esc(trail);
      lastIdx = m.index + seg.length;
    }
    if (lastIdx < s.length) out += esc(s.slice(lastIdx));
    return out;
  }

  // Strict single-language HTML helper: supports BOTH L(ur, en, ro, opts) and L(ur, en, opts)
  function L(ur, en, roOrOpts, maybeOpts) {
    var ro = null;
    var o = {};
    if (typeof roOrOpts === 'string') {
      ro = roOrOpts;
      o = maybeOpts || {};
    } else if (roOrOpts && typeof roOrOpts === 'object') {
      o = roOrOpts;
    }
    var l = lang();
    var clsExtra = o.cls ? (' ' + o.cls) : '';
    if (l === 'ur') {
      return '<span class="nqp-ur' + clsExtra + '" dir="rtl" lang="ur">' + esc(ur) + '</span>';
    }
    if (l === 'ro') {
      var roTxt = (ro != null && ro !== '') ? ro : T(ur, en, '');
      return '<span class="nqp-ro' + clsExtra + '" dir="ltr" lang="ur-Latn">' + fmtInlineArInLatin(roTxt) + '</span>';
    }
    var enTxt = (en != null && en !== '') ? en : T(ur, '', '');
    return '<span class="nqp-en' + clsExtra + '" dir="ltr" lang="en">' + fmtInlineArInLatin(enTxt) + '</span>';
  }

  function backArrowIcon() {
    return lang() === 'ur' ? 'arrow_forward' : 'arrow_back';
  }

  function nextArrowIcon() {
    return lang() === 'ur' ? 'arrow_back' : 'arrow_forward';
  }

  function prevChevronIcon() {
    return lang() === 'ur' ? 'chevron_right' : 'chevron_left';
  }

  function nextChevronIcon() {
    return lang() === 'ur' ? 'chevron_left' : 'chevron_right';
  }

  function fmtAr(ar, allowTajweed) {
    var api = nq();
    if (typeof api.fmtAr === 'function') {
      return api.fmtAr(ar, allowTajweed !== false);
    }
    var txt = String(ar == null ? '' : ar);
    if (allowTajweed && window.TajweedEngine && typeof window.TajweedEngine.renderText === 'function') {
      return window.TajweedEngine.renderText(txt, { enabled: true });
    }
    return esc(txt);
  }

  // Always force Tajweed highlights (for Tajweed Detective post-answer reveal regardless of global toggle)
  function fmtArForcedTajweed(ar) {
    var txt = String(ar == null ? '' : ar);
    if (window.TajweedEngine && typeof window.TajweedEngine.renderText === 'function') {
      try {
        return window.TajweedEngine.renderText(txt, { enabled: true });
      } catch (e) {}
    }
    return fmtAr(txt, true);
  }

  function speak(ar, opts) {
    var api = nq();
    if (typeof api.speak === 'function') {
      try { return api.speak(ar, opts || {}); } catch (e) {}
    }
    return null;
  }

  function stopAudio() {
    var api = nq();
    if (typeof api.stopAudio === 'function') {
      try { api.stopAudio(); } catch (e) {}
    }
  }

  function stopVideo(unmount) {
    var api = nq();
    if (typeof api.stopVideo === 'function') {
      try { api.stopVideo(unmount !== false); } catch (e) {}
    }
  }

  function setPracticeSub(sv, opts) {
    var api = nq();
    if (typeof api.setPracticeSub === 'function') {
      try { api.setPracticeSub(sv, opts); } catch (e) {}
    }
  }

  function pushHistoryStep(tag, hash) {
    var api = nq();
    if (typeof api.pushHistoryStep === 'function') {
      try { return api.pushHistoryStep(tag, hash); } catch (e) {}
    }
    return false;
  }

  function popHistoryStep(steps) {
    var api = nq();
    if (typeof api.popHistoryStep === 'function') {
      try { return api.popHistoryStep(steps); } catch (e) {}
    }
    return false;
  }

  function registerExternalModalCloser(fn) {
    var api = nq();
    if (typeof api.registerExternalModalCloser === 'function') {
      try { api.registerExternalModalCloser(fn); } catch (e) {}
    }
  }

  function addXp(pts) {
    var api = nq();
    if (typeof api.addXp === 'function') {
      try { api.addXp(pts); return; } catch (e) {}
    }
    var st = getState();
    var amount = Number(pts) || 0;
    if (amount > 0) {
      st.xp = (Number(st.xp) || 0) + amount;
      var today = getTodayIso();
      if (st.lastStudyDate !== today) {
        if (st.lastStudyDate) {
          var prev = new Date(st.lastStudyDate + 'T00:00:00');
          var cur = new Date(today + 'T00:00:00');
          var diff = Math.round((cur - prev) / 86400000);
          if (diff < 0) {
            st.streak = Math.max(1, Number(st.streak) || 0);
            saveState();
            return;
          }
          st.streak = diff === 1 ? ((Number(st.streak) || 0) + 1) : 1;
        } else {
          st.streak = 1;
        }
        st.lastStudyDate = today;
      }
      saveState();
    }
  }

  function sfx(kind) {
    var api = nq();
    if (typeof api.playSfx === 'function') {
      try { api.playSfx(kind); return; } catch (e) {}
    }
    if (typeof api.sfx === 'function') {
      try { api.sfx(kind); } catch (e) {}
    }
  }

  function toast(ur, en, ro) {
    var api = nq();
    var msg = T(ur, en, ro);
    if (typeof api.toast === 'function') {
      try { api.toast(msg); return; } catch (e) {}
    }
    if (typeof api.showToast === 'function') {
      try { api.showToast(msg); } catch (e) {}
    }
  }

  function saveQuizBest(key, score, total) {
    if (!key || !total) return;
    var api = nq();
    if (typeof api.saveQuizBest === 'function') {
      try { api.saveQuizBest(key, score, total); return; } catch (e) {}
    }
    var st = getState();
    if (!st.quizBest || typeof st.quizBest !== 'object') st.quizBest = {};
    var prev = st.quizBest[key];
    var pct = Math.round((score / total) * 100);
    if (!prev || pct >= (prev.pct || 0)) {
      st.quizBest[key] = { score: score, total: total, pct: pct, ts: Date.now() };
      saveState();
    }
  }

  function openTakhti(id) {
    var api = nq();
    closeModal();
    stopVideo(true);
    if (typeof api.openTakhti === 'function') {
      try { api.openTakhti(id); } catch (e) {}
    }
  }

  function getTodayIso() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function getCompletedIds() {
    var st = getState();
    var raw = st.completedTakhtis || st.completed || [];
    var out = [];
    if (Array.isArray(raw)) {
      for (var i = 0; i < raw.length; i++) {
        var n = Number(raw[i]);
        if (n >= 1 && n <= 29 && out.indexOf(n) === -1) out.push(n);
      }
    } else if (raw && typeof raw === 'object') {
      var keys = Object.keys(raw);
      for (var k = 0; k < keys.length; k++) {
        if (raw[keys[k]]) {
          var kn = Number(keys[k]);
          if (kn >= 1 && kn <= 29 && out.indexOf(kn) === -1) out.push(kn);
        }
      }
    }
    out.sort(function (a, b) { return a - b; });
    return out;
  }

  // Returns true ONLY if newly mastered (awards +25 XP once via host or fallback)
  function markTakhtiMastered(takhtiId) {
    var id = Number(takhtiId);
    if (!id || id < 1 || id > 29) return false;
    var wasDone = getCompletedIds().indexOf(id) !== -1;
    var api = nq();
    if (typeof api.markTakhtiDone === 'function') {
      try {
        var res = api.markTakhtiDone(id);
        return typeof res === 'boolean' ? res : !wasDone;
      } catch (e) {}
    }
    if (typeof api.markTakhtiCompleted === 'function') {
      try {
        var res2 = api.markTakhtiCompleted(id);
        return typeof res2 === 'boolean' ? res2 : !wasDone;
      } catch (e) {}
    }
    if (wasDone) return false;
    var st = getState();
    if (Array.isArray(st.completedTakhtis)) {
      st.completedTakhtis.push(id);
      st.completedTakhtis.sort(function (a, b) { return a - b; });
    } else if (st.completedTakhtis && typeof st.completedTakhtis === 'object') {
      st.completedTakhtis[id] = true;
    } else {
      st.completedTakhtis = [id];
    }
    addXp(25);
    saveState();
    return true;
  }

  function getStreakCount() {
    var api = nq();
    if (typeof api.getActiveStreak === 'function') {
      try { return Number(api.getActiveStreak()) || 0; } catch (e) {}
    }
    var st = getState();
    var raw = 0;
    if (typeof st.streak === 'number') raw = st.streak;
    else if (st.streak && typeof st.streak === 'object') raw = Number(st.streak.count || st.streak.days || 0);
    if (!raw || raw < 0) return 0;
    if (st.lastStudyDate) {
      var prev = new Date(String(st.lastStudyDate) + 'T00:00:00');
      var cur = new Date(getTodayIso() + 'T00:00:00');
      if (!isNaN(prev.getTime())) {
        var diffDays = Math.round((cur - prev) / 86400000);
        if (diffDays > 1) return 0;
      }
    } else if (!st.xp && (!st.completedTakhtis || !st.completedTakhtis.length)) {
      return 0;
    }
    return raw;
  }

  function resetSrsCache() {
    _srsCorrectMap = {};
  }

  function cleanAr(s) {
    return String(s || '')
      .replace(/[○❖•]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normKey(ar) {
    var api = nq();
    if (typeof api.normAudioKey === 'function') {
      try {
        var k = api.normAudioKey(ar);
        if (k) return k;
      } catch (e) {}
    }
    var cleaned = cleanAr(ar).replace(/[۔،؟!]+/g, '').replace(/\s+/g, ' ').trim();
    return cleaned || String(ar || '').trim();
  }

  function hasPlayableAudio(ar) {
    var k = normKey(ar);
    if (!k) return false;
    var api = nq();
    if (typeof api.resolveAudioUrl === 'function') {
      try {
        var url = api.resolveAudioUrl(ar);
        if (url) return true;
      } catch (e) {}
    }
    var map = window.QAIDA_AUDIO_MAP;
    return !!(map && (map[k] || map[cleanAr(ar)]));
  }

  function getAudioUrlForSig(ar) {
    var api = nq();
    if (typeof api.resolveAudioUrl === 'function') {
      try {
        var u = api.resolveAudioUrl(ar);
        if (u) return String(u);
      } catch (e) {}
    }
    var map = window.QAIDA_AUDIO_MAP;
    var k = normKey(ar);
    if (map && map[k]) return String(map[k]);
    return '';
  }

  function getMistakesList() {
    var st = getState();
    var raw = st.mistakes;
    var out = [];
    if (!raw) return out;
    if (Array.isArray(raw)) {
      for (var i = 0; i < raw.length; i++) {
        var m = raw[i];
        if (!m) continue;
        var rawAr = typeof m === 'string' ? m : (m.text || m.ar || '');
        var arTxt = cleanAr(rawAr) || String(rawAr || '').trim();
        if (!arTxt) continue;
        var typ = (typeof m === 'object' && (m.type || m.kind)) || 'drill';
        var k = (typeof m === 'object' && m.key) || (typ + ':' + normKey(arTxt));
        var srs = _srsCorrectMap[k] != null ? Number(_srsCorrectMap[k]) : Number((typeof m === 'object' && m.srsOk) || 0);
        out.push({
          key: k,
          ar: arTxt,
          takhtiId: Number((typeof m === 'object' && (m.takhtiId || m.takhti)) || 1),
          type: typ,
          hintUr: (typeof m === 'object' && (m.hintUr || m.noteUr)) || '',
          hintRo: (typeof m === 'object' && (m.hintRo || m.noteRo)) || '',
          hintEn: (typeof m === 'object' && (m.hintEn || m.noteEn)) || '',
          count: Number((typeof m === 'object' && m.count) || 1),
          srsOk: srs
        });
      }
    } else if (typeof raw === 'object') {
      var keys = Object.keys(raw);
      for (var j = 0; j < keys.length; j++) {
        var mk = keys[j];
        var mv = raw[mk];
        if (!mv) continue;
        if (typeof mv === 'string') {
          var arS = cleanAr(mv) || String(mv || '').trim();
          if (!arS) continue;
          var dk = mk || ('drill:' + normKey(arS));
          out.push({
            key: dk,
            ar: arS,
            takhtiId: 1,
            type: 'drill',
            hintUr: '',
            hintRo: '',
            hintEn: '',
            count: 1,
            srsOk: Number(_srsCorrectMap[dk] || 0)
          });
        } else {
          var rawMvAr = mv.text || mv.ar || '';
          var arV = cleanAr(rawMvAr) || String(rawMvAr || '').trim();
          if (!arV) continue;
          var typV = mv.type || mv.kind || 'drill';
          var keyV = mv.key || mk || (typV + ':' + normKey(arV));
          var srsV = _srsCorrectMap[keyV] != null ? Number(_srsCorrectMap[keyV]) : Number(mv.srsOk || 0);
          out.push({
            key: keyV,
            ar: arV,
            takhtiId: Number(mv.takhtiId || mv.takhti || 1),
            type: typV,
            hintUr: mv.hintUr || mv.noteUr || '',
            hintRo: mv.hintRo || mv.noteRo || '',
            hintEn: mv.hintEn || mv.noteEn || '',
            count: Number(mv.count || 1),
            srsOk: srsV
          });
        }
      }
    }
    return out;
  }

  function recordMistake(obj) {
    if (!obj) return;
    var rawObjAr = obj.ar || obj.text || '';
    var arClean = (obj.type === 'waqf' || obj.kind === 'waqf') ? String(rawObjAr).trim() : (cleanAr(rawObjAr) || String(rawObjAr).trim());
    if (!arClean) return;
    var typ = obj.type || obj.kind || 'drill';
    var key = obj.key || (typ + ':' + normKey(arClean));
    _srsCorrectMap[key] = 0;
    var payload = {
      key: key,
      text: arClean,
      ar: arClean,
      takhtiId: Number(obj.takhtiId || 1),
      kind: typ,
      type: typ,
      hintUr: obj.hintUr || '',
      hintRo: obj.hintRo || '',
      hintEn: obj.hintEn || '',
      srsOk: 0
    };
    var api = nq();
    if (typeof api.recordMistake === 'function') {
      try { api.recordMistake(payload); return; } catch (e) {}
    }
    var st = getState();
    if (!st.mistakes) st.mistakes = [];
    if (Array.isArray(st.mistakes)) {
      var nk = normKey(arClean);
      var found = st.mistakes.find(function (x) {
        return x && (x.key === key || normKey(x.text || x.ar) === nk);
      });
      if (found) {
        found.key = key;
        found.text = arClean;
        found.ar = arClean;
        found.count = (Number(found.count) || 1) + 1;
        found.srsOk = 0;
        if (payload.hintUr) found.hintUr = payload.hintUr;
        if (payload.hintRo) found.hintRo = payload.hintRo;
        if (payload.hintEn) found.hintEn = payload.hintEn;
      } else {
        payload.count = 1;
        st.mistakes.unshift(payload);
      }
    } else if (typeof st.mistakes === 'object') {
      var prev = st.mistakes[key];
      payload.count = prev ? (Number(prev.count || 1) + 1) : 1;
      st.mistakes[key] = payload;
    }
    saveState();
  }

  function updateMistakeSrs(key, arOpt, val) {
    if (!key) return;
    _srsCorrectMap[key] = val;
    var st = getState();
    if (!st.mistakes) return;
    var nk = arOpt ? normKey(arOpt) : '';
    if (Array.isArray(st.mistakes)) {
      for (var i = 0; i < st.mistakes.length; i++) {
        var x = st.mistakes[i];
        if (x && (x.key === key || x.text === key || x.ar === key || (nk && normKey(x.text || x.ar) === nk))) {
          x.srsOk = val;
        }
      }
    } else if (typeof st.mistakes === 'object' && st.mistakes[key] && typeof st.mistakes[key] === 'object') {
      st.mistakes[key].srsOk = val;
    }
    saveState();
  }

  function clearMistake(key, arOpt) {
    if (!key && !arOpt) return;
    if (key) delete _srsCorrectMap[key];
    var arClean = arOpt ? (cleanAr(arOpt) || String(arOpt).trim()) : '';
    var nk = arClean ? normKey(arClean) : '';
    var api = nq();
    if (typeof api.clearMistake === 'function') {
      try {
        if (key) api.clearMistake(key);
        if (arClean && arClean !== key) api.clearMistake(arClean);
      } catch (e) {}
    }
    var st = getState();
    if (!st.mistakes) return;
    if (Array.isArray(st.mistakes)) {
      st.mistakes = st.mistakes.filter(function (x) {
        if (!x) return false;
        if (typeof x === 'string') {
          return x !== key && (!arClean || cleanAr(x) !== arClean);
        }
        if (key && (x.key === key || x.text === key || x.ar === key)) return false;
        if (arClean && (cleanAr(x.text || x.ar) === arClean || normKey(x.text || x.ar) === nk)) return false;
        return true;
      });
    } else if (typeof st.mistakes === 'object') {
      if (key) delete st.mistakes[key];
      if (arClean) delete st.mistakes[arClean];
      Object.keys(st.mistakes).forEach(function (mk) {
        var mv = st.mistakes[mk];
        if (!mv) return;
        var mar = typeof mv === 'string' ? cleanAr(mv) : cleanAr(mv.text || mv.ar);
        if ((key && (mk === key || mar === key)) || (arClean && (mar === arClean || normKey(mar) === nk))) {
          delete st.mistakes[mk];
        }
      });
    }
    saveState();
  }

  function getProfile() {
    var st = getState();
    var p = st.profile || {};
    var today = formatTodayStr();
    return {
      student: p.student || p.studentName || p.name || '',
      teacher: p.teacher || p.teacherName || '',
      madrasa: p.madrasa || p.madrasaName || p.school || '',
      date: p.date || today
    };
  }

  function saveProfile(vals) {
    var st = getState();
    if (!st.profile || typeof st.profile !== 'object') st.profile = {};
    st.profile.student = vals.student || '';
    st.profile.teacher = vals.teacher || '';
    st.profile.madrasa = vals.madrasa || '';
    st.profile.date = vals.date || formatTodayStr();
    if ('studentName' in st.profile) st.profile.studentName = st.profile.student;
    if ('teacherName' in st.profile) st.profile.teacherName = st.profile.teacher;
    if ('madrasaName' in st.profile) st.profile.madrasaName = st.profile.madrasa;
    saveState();
  }

  function formatTodayStr() {
    try {
      var d = new Date();
      var y = d.getFullYear();
      var m = String(d.getMonth() + 1).padStart(2, '0');
      var day = String(d.getDate()).padStart(2, '0');
      return day + '-' + m + '-' + y;
    } catch (e) {
      return '';
    }
  }

  function registerCleanup(fn) {
    if (typeof fn === 'function') _activeCleanups.push(fn);
  }

  function registerSuspender(fn) {
    if (typeof fn === 'function' && _activeSuspenders.indexOf(fn) === -1) {
      _activeSuspenders.push(fn);
    }
  }

  function unregisterSuspender(fn) {
    var idx = _activeSuspenders.indexOf(fn);
    if (idx !== -1) _activeSuspenders.splice(idx, 1);
  }

  function setChalkboardFocus(on) {
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('nq-focus-chalkboard', !!on);
    }
  }

  function suspendActiveMedia() {
    clearEqActive();
    stopAudio();
    stopVideo(true);
    var list = _activeSuspenders.slice();
    for (var i = 0; i < list.length; i++) {
      try { list[i](); } catch (e) {}
    }
  }

  function runCleanups() {
    clearEqActive();
    stopAudio();
    while (_activeCleanups.length) {
      var fn = _activeCleanups.pop();
      try { fn(); } catch (e) {}
    }
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function icon(name, cls) {
    return '<span class="msr nqp-ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + name + '</span>';
  }

  /* ========================================================================
     2. CURRICULUM DATA EXTRACTION & PEDAGOGICAL BANKS (TRILINGUAL ur/ro/en)
     ======================================================================== */
  var _cache = {
    lettersByAr: null,
    takhtiItems: {},
    murakkabat: null,
    imtihanWords: null,
    tajweedPool: null
  };

  function getCurriculum() {
    return window.QAIDA_CURRICULUM || {
      stages: [],
      takhtis: [],
      letters: [],
      makharij: [],
      contrastPairs: [],
      rasmulKhat: [],
      waqfSigns: []
    };
  }

  function getTakhti(id) {
    var list = getCurriculum().takhtis || [];
    for (var i = 0; i < list.length; i++) {
      if (Number(list[i].id) === Number(id)) return list[i];
    }
    return null;
  }

  function getLetterMeta(ch) {
    if (!_cache.lettersByAr) {
      _cache.lettersByAr = {};
      var letters = getCurriculum().letters || [];
      for (var i = 0; i < letters.length; i++) {
        _cache.lettersByAr[letters[i].ar] = letters[i];
      }
      _cache.lettersByAr['ة'] = {
        ar: 'ة',
        nameUr: 'گول تا',
        nameRo: 'Gol Taa (Taa Marbutah)',
        nameAr: 'تَا',
        tr: 'Ta Marbutah',
        dots: 2,
        dotPos: 'above',
        forms: ['ة', 'تـ', 'ـتـ', 'ـة'],
        makhrajUr: 'وقف میں ہا اور ملا کر پڑھنے میں تا کی آواز دیتی ہے۔',
        makhrajRo: 'Waqf mein Haa aur mila kar parhne mein Taa ki aawaz deti hai.',
        makhrajEn: 'Pronounced as Taa when connected, and soft Haa when stopping.'
      };
      _cache.lettersByAr['ے'] = {
        ar: 'ے',
        nameUr: 'یا',
        nameRo: 'Yaa',
        nameAr: 'یَا',
        tr: 'Yaa',
        dots: 0,
        dotPos: 'none',
        forms: ['ے', 'یـ', 'ـیـ', 'ـی'],
        makhrajUr: 'زبان کے درمیانی حصے اور اوپر کے تالو سے۔',
        makhrajRo: 'Zaban ke darmiyani hisse aur oopar ke taalu se.',
        makhrajEn: 'Middle of the tongue against the upper palate.'
      };
    }
    return _cache.lettersByAr[ch] || null;
  }

  /* Trilingual mappings for all 16 authentic Hardoi Alamat-e-Waqf (supports both 'م' and 'مـ') */
  var WAQF_META = {
    '○': {
      ro: 'Is alamat ko Aayat kehte hain; yahan theharna chahiye.',
      en: 'End of Ayah sign: you should pause/stop here.'
    },
    '۵': {
      ro: 'Yeh misl-e-Aayat (○) ke hukm ke hai; yahan theharna chahiye.',
      en: 'Indo-Pak verse stop mark: same ruling as end of Ayah (pause here).'
    },
    'م': {
      ro: 'Waqf-e-Lazim ki alamat hai; yahan theharna zaroori (aham) hai taake maani na badle.',
      en: 'Waqf Lazim (Mandatory Stop): stopping here is essential to preserve meaning.'
    },
    'مـ': {
      ro: 'Waqf-e-Lazim ki alamat hai; yahan theharna zaroori (aham) hai taake maani na badle.',
      en: 'Waqf Lazim (Mandatory Stop): stopping here is essential to preserve meaning.'
    },
    'ط': {
      ro: 'Waqf-e-Mutlaq ki alamat hai; yahan theharna chahiye.',
      en: 'Waqf Mutlaq (Complete Stop): you should stop here.'
    },
    'ج': {
      ro: 'Waqf-e-Jaiz ki alamat hai; yahan theharna behtar hai, mila kar parhna bhi jaiz hai.',
      en: 'Waqf Jaiz (Permissible Stop): stopping here is better, continuing is allowed.'
    },
    'ز': {
      ro: 'Waqf-e-Mujawwaz: yahan theharne ki ijazat hai (mila kar parhna behtar hai).',
      en: 'Waqf Mujawwaz: stopping here is permitted (continuing is preferable).'
    },
    'ص': {
      ro: 'Waqf-e-Murakhkhas: zaroorat (saans tootne) ke waqt thehar jaayein to rukhsat hai.',
      en: 'Waqf Murakhkhas: concession to stop if needed for breath.'
    },
    'ق': {
      ro: 'Qeela Alayhil-Waqf: yahan theharne mein koi harj nahi.',
      en: 'Qeela Alayhil-Waqf: no harm in stopping here.'
    },
    'ك': {
      ro: 'Kazalik (Usi tarah): pichhli aayat mein jo alamat aa chuki hai wahi hukm yahan bhi hai.',
      en: 'Kadhalik (Likewise): carries the same stop ruling as the previous sign.'
    },
    'مع / ۛ ۛ': {
      ro: 'Mu\'anaqah ki alamat hai: do jagah teen-teen nuqte hote hain, ek jagah thehrein aur doosri jagah mila kar parhein.',
      en: 'Mu\'anaqah (Embracing Dots): stop at one of the two pairs of three dots, not both.'
    },
    'قَفْ': {
      ro: 'Qif (Thehrein): yahan thehar jaayein to behtar aur koi harj nahi.',
      en: 'Qif (Stop): permissible and good to stop here.'
    },
    'صَلْ': {
      ro: 'Al-Waslu Awla: yahan bhi thehar sakte hain magar na theharna behtar hai.',
      en: 'Al-Waslu Awla: you may stop, though continuing is better.'
    },
    'صَلٰے': {
      ro: 'Al-Waslu Awla: yahan mila kar parhna chahiye.',
      en: 'Al-Waslu Awla (Preferred Continuation): you should continue without stopping.'
    },
    'لا': {
      ro: 'Laa (Na rukein): ibarat ke darmiyan theharna jaiz nahi; aayat ke aakhir par ho to theharna jaiz hai.',
      en: 'Laa (Do Not Stop): stopping mid-phrase is not permitted (allowed if placed on an Ayah end).'
    },
    'س یا سکتہ': {
      ro: 'Saktah: yahan thodi der aawaz band karein magar saans na tootne paaye.',
      en: 'Saktah (Brief Pause): pause the voice briefly WITHOUT breaking breath.'
    },
    'وقفہ': {
      ro: 'Waqfah: yahan Saktah se zyada der aawaz band karein aur saans na tootne paaye.',
      en: 'Waqfah (Longer Breathless Pause): pause slightly longer than Saktah WITHOUT breaking breath.'
    }
  };

  function getWaqfText(sign) {
    var sym = sign && sign.symbol ? sign.symbol : '';
    var meta = WAQF_META[sym];
    return {
      ur: (sign && sign.explanationUr) || '',
      ro: (meta && meta.ro) || tx(sign && sign.explanationUr, 'ro') || 'Quranic waqf alamat jo theharne ya milane ka hukm batati hai.',
      en: (meta && meta.en) || tx(sign && sign.explanationUr, 'en') || 'Quranic punctuation sign governing stopping or continuing.'
    };
  }

  function extractTakhtiItems(takhtiId) {
    var id = Number(takhtiId);
    if (_cache.takhtiItems[id]) return _cache.takhtiItems[id];
    var t = getTakhti(id);
    if (!t) return [];
    var out = [];
    var seen = {};

    function add(ar, meta) {
      var c = (meta && meta.isWaqf) ? String(ar || '').trim() : cleanAr(ar);
      if (!c || seen[c]) return;
      seen[c] = true;
      var item = { ar: c, takhtiId: id };
      if (meta) {
        var keys = Object.keys(meta);
        for (var i = 0; i < keys.length; i++) item[keys[i]] = meta[keys[i]];
      }
      out.push(item);
    }

    var blocks = t.blocks || [];
    var currentHeading = '';
    for (var bi = 0; bi < blocks.length; bi++) {
      var b = blocks[bi];
      if (!b) continue;
      if (b.type === 'heading' && b.textUr) {
        currentHeading = b.textUr;
      } else if (b.type === 'mufradat_grid') {
        var mrows = b.rows || [];
        for (var r = 0; r < mrows.length; r++) {
          for (var c = 0; c < mrows[r].length; c++) {
            var cell = mrows[r][c];
            if (cell && cell.ar && cell.ar !== 'ے') {
              var lm = getLetterMeta(cell.ar);
              add(cell.ar, {
                nameUr: cell.nameUr || (lm ? lm.nameUr : ''),
                nameRo: lm ? (lm.nameRo || lm.tr || '') : '',
                nameAr: lm ? lm.nameAr : '',
                tr: lm ? lm.tr : '',
                hintUr: lm ? lm.makhrajUr : '',
                hintRo: lm ? (lm.makhrajRo || '') : '',
                hintEn: lm ? lm.makhrajEn : ''
              });
            }
          }
        }
      } else if (b.type === 'murakkabat_group') {
        var grows = b.rows || [];
        for (var gr = 0; gr < grows.length; gr++) {
          for (var gc = 0; gc < grows[gr].length; gc++) {
            var mc = grows[gr][gc];
            if (mc && mc.ar) {
              var joined = mc.parts ? mc.parts.join(' + ') : '';
              add(mc.ar, {
                parts: mc.parts || [],
                striped: mc.striped || [],
                hintUr: joined,
                hintRo: joined,
                hintEn: joined
              });
            }
          }
        }
      } else if (b.type === 'drill_grid') {
        var drows = b.rows || [];
        for (var dr = 0; dr < drows.length; dr++) {
          for (var dc = 0; dc < drows[dr].length; dc++) {
            var cell2 = drows[dr][dc];
            if (cell2 && cell2.ar) {
              var lbl = b.labelUr || currentHeading;
              add(cell2.ar, {
                parts: cell2.parts || null,
                role: b.role || '',
                labelUr: lbl,
                labelRo: lbl ? tx(lbl, 'ro') : '',
                labelEn: lbl ? tx(lbl, 'en') : ''
              });
            }
          }
        }
      } else if (b.type === 'drill_rows') {
        var sec = b.sectionUr || currentHeading;
        var secMeta = {
          sectionUr: sec,
          sectionRo: sec ? tx(sec, 'ro') : '',
          sectionEn: sec ? tx(sec, 'en') : ''
        };
        var verses = b.completeVerses || [];
        for (var vi = 0; vi < verses.length; vi++) {
          add(verses[vi], secMeta);
        }
        var rrows = b.rows || [];
        for (var rr = 0; rr < rrows.length; rr++) {
          var items = (rrows[rr] && rrows[rr].items) || [];
          for (var ri = 0; ri < items.length; ri++) {
            var it = items[ri];
            if (typeof it === 'string') add(it, secMeta);
            else if (it && it.ar) add(it.ar, secMeta);
          }
        }
      } else if (b.type === 'labeled_drills') {
        var groups = b.groups || [];
        for (var gi = 0; gi < groups.length; gi++) {
          var g = groups[gi];
          var glbl = g.labelUr || '';
          var lrows = g.rows || [];
          for (var lr = 0; lr < lrows.length; lr++) {
            for (var lc = 0; lc < lrows[lr].length; lc++) {
              var w = lrows[lr][lc];
              var war = typeof w === 'string' ? w : (w && w.ar);
              if (war) {
                add(war, {
                  labelUr: glbl,
                  labelRo: glbl ? tx(glbl, 'ro') : '',
                  labelEn: glbl ? tx(glbl, 'en') : '',
                  maddType: g.maddType || ''
                });
              }
            }
          }
        }
      } else if (b.type === 'comparison_table') {
        var crows = b.rows || [];
        for (var cr = 0; cr < crows.length; cr++) {
          for (var cc = 0; cc < crows[cr].length; cc++) {
            var ccell = crows[cr][cc];
            if (ccell && ccell.tanween) {
              add(ccell.tanween, { labelUr: 'تنوین', labelRo: 'Tanween', labelEn: 'Tanween' });
            }
            if (ccell && ccell.nunSakin) {
              add(ccell.nunSakin, { labelUr: 'نون ساکن', labelRo: 'Noon Sakin', labelEn: 'Noon Sakinah' });
            }
          }
        }
      } else if (b.type === 'rasmul_khat') {
        var rkrows = b.rows || [];
        for (var rkr = 0; rkr < rkrows.length; rkr++) {
          for (var rkc = 0; rkc < rkrows[rkr].length; rkc++) {
            var rkit = rkrows[rkr][rkc];
            if (rkit && rkit.pronounced) {
              add(rkit.pronounced, {
                written: rkit.written,
                pronounced: rkit.pronounced,
                referenceUr: rkit.referenceUr || '',
                hintUr: 'لکھا ہوا: ' + rkit.written,
                hintRo: 'Likha hua: ' + rkit.written,
                hintEn: 'Written: ' + rkit.written
              });
            }
          }
        }
      } else if (b.type === 'waqf_signs') {
        var wList = (b.rightColumn || []).concat(b.leftColumn || []);
        for (var wi = 0; wi < wList.length; wi++) {
          var ws = wList[wi];
          if (ws && ws.symbol) {
            var wt = getWaqfText(ws);
            add(ws.symbol, {
              isWaqf: true,
              hintUr: wt.ur,
              hintRo: wt.ro,
              hintEn: wt.en
            });
          }
        }
      } else if (b.type === 'kalima') {
        if (b.fullArabic) {
          var kb = b.badgeUr || '';
          add(b.fullArabic, {
            badgeUr: kb,
            badgeRo: kb ? tx(kb, 'ro') : 'Kalimaat-e-Islam',
            badgeEn: kb ? tx(kb, 'en') : 'Kalimaat of Islam',
            hintUr: kb || 'کلماتِ اسلام',
            hintRo: kb ? tx(kb, 'ro') : 'Kalimaat-e-Islam',
            hintEn: kb ? tx(kb, 'en') : 'Kalimaat of Islam'
          });
        }
      } else if (b.type === 'azan') {
        var phrases = b.phrases || [];
        for (var pi = 0; pi < phrases.length; pi++) {
          if (phrases[pi] && phrases[pi].arabic) {
            add(phrases[pi].arabic, {
              badgeUr: 'اذان',
              badgeRo: 'Azan',
              badgeEn: 'Azan',
              hintUr: 'کلماتِ اذان',
              hintRo: 'Kalimaat-e-Azan',
              hintEn: 'Words of Azan'
            });
          }
        }
      }
    }

    _cache.takhtiItems[id] = out;
    return out;
  }

  function getScopeTakhtiIds() {
    if (_scopeMode === 'takhti') return [_scopeTakhtiId];
    if (_scopeMode === 'all') {
      var all = [];
      for (var i = 1; i <= 29; i++) all.push(i);
      return all;
    }
    var done = getCompletedIds();
    return done.length > 0 ? done : [1, 2, 3];
  }

  function getScopeItems() {
    var ids = getScopeTakhtiIds();
    var all = [];
    var seen = {};
    for (var i = 0; i < ids.length; i++) {
      var list = extractTakhtiItems(ids[i]);
      for (var j = 0; j < list.length; j++) {
        if (!seen[list[j].ar]) {
          seen[list[j].ar] = true;
          all.push(list[j]);
        }
      }
    }
    return all;
  }

  function getMurakkabatPool(includeImtihan) {
    if (!_cache.murakkabat) {
      var t2 = getTakhti(2);
      var comp = [];
      var imt = [];
      var seenC = {};
      var seenI = {};
      if (t2 && t2.blocks) {
        for (var i = 0; i < t2.blocks.length; i++) {
          var b = t2.blocks[i];
          if (b.type === 'murakkabat_group') {
            var rows = b.rows || [];
            for (var r = 0; r < rows.length; r++) {
              for (var c = 0; c < rows[r].length; c++) {
                var cell = rows[r][c];
                if (cell && cell.ar && cell.parts && cell.parts.length >= 2) {
                  var key = cell.ar + '|' + cell.parts.join(',');
                  if (!seenC[key]) {
                    seenC[key] = true;
                    comp.push({
                      ar: cell.ar,
                      parts: cell.parts.slice(),
                      striped: cell.striped ? cell.striped.slice() : [],
                      shapeNote: cell.shapeNote || '',
                      groupIndex: b.groupIndex || 1,
                      isImtihan: false
                    });
                  }
                }
              }
            }
          } else if (b.type === 'drill_grid' && b.role === 'imtihan_words') {
            var irows = b.rows || [];
            for (var ir = 0; ir < irows.length; ir++) {
              for (var ic = 0; ic < irows[ir].length; ic++) {
                var icell = irows[ir][ic];
                if (icell && icell.ar && icell.parts && icell.parts.length >= 2 && icell.parts.length <= 7) {
                  var normParts = icell.parts.map(function (p) {
                    if (p === 'أ' || p === 'إ' || p === 'ئ' || p === 'ؤ') return 'ء';
                    return p;
                  });
                  if (!seenI[icell.ar]) {
                    seenI[icell.ar] = true;
                    imt.push({
                      ar: icell.ar,
                      parts: normParts,
                      striped: [],
                      shapeNote: '',
                      groupIndex: 10,
                      isImtihan: true
                    });
                  }
                }
              }
            }
          }
        }
      }
      _cache.murakkabat = comp;
      _cache.imtihanWords = imt;
    }
    return includeImtihan ? _cache.murakkabat.concat(_cache.imtihanWords) : _cache.murakkabat.slice();
  }

  /* Hardoi Page 5 & Page 7 Dot Transformation Bank (Trilingual ur/ro/en) */
  var DOT_TRANSFORMS = [
    { from: 'ث', to: 'ت', family: ['ب', 'ت', 'ث', 'ن', 'ی'], qUr: 'اگر ث کا ایک نقطہ مٹا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ث ka 1 nuqta mita dein to kaun sa harf banega?', qEn: 'If you erase 1 dot from Thaa (ث), which letter do you get?' },
    { from: 'ت', to: 'ث', family: ['ب', 'ت', 'ث', 'ن', 'ی'], qUr: 'اگر ت کے اوپر ایک نقطہ اور بڑھا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ت ke oopar 1 nuqta aur barha dein to kaun sa harf banega?', qEn: 'If you add 1 more dot above Taa (ت), which letter do you get?' },
    { from: 'ت', to: 'ن', family: ['ب', 'ت', 'ث', 'ن', 'ی'], qUr: 'اگر ت کا ایک نقطہ مٹا دیں (اوپر ایک نقطہ رہ جائے) تو کون سا حرف بنے گا؟', qRo: 'Agar ت ka 1 nuqta mita dein (oopar 1 nuqta reh jaaye) to kaun sa harf banega?', qEn: 'If you erase 1 dot from Taa (ت) leaving 1 dot above, which letter forms?' },
    { from: 'ب', to: 'ن', family: ['ب', 'ت', 'ث', 'ن', 'ی'], qUr: 'اگر ب کا نقطہ نیچے سے اٹھا کر اوپر رکھ دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ب ka nuqta neeche se utha kar oopar rakh dein to kaun sa harf banega?', qEn: 'If you move the dot of Baa (ب) from below to above, which letter forms?' },
    { from: 'ن', to: 'ب', family: ['ب', 'ت', 'ث', 'ن', 'ی'], qUr: 'اگر ن کا نقطہ اوپر سے ہٹا کر نیچے رکھ دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ن ka nuqta oopar se hata kar neeche rakh dein to kaun sa harf banega?', qEn: 'If you move the dot of Noon (ن) from above to below, which letter forms?' },
    { from: 'ت', to: 'ی', family: ['ب', 'ت', 'ث', 'ن', 'ی'], qUr: 'اگر مرکب میں ت کے دونوں نقطے نیچے رکھ دیں تو کون سا حرف بنے گا؟', qRo: 'Agar murakkab mein ت ke dono nuqte neeche rakh dein to kaun sa harf banega?', qEn: 'In joined form, if you move both dots of Taa (ت) below, which letter forms?' },
    { from: 'ی', to: 'ت', family: ['ب', 'ت', 'ث', 'ن', 'ی'], qUr: 'اگر مرکب میں ی کے دونوں نقطے اوپر رکھ دیں تو کون سا حرف بنے گا؟', qRo: 'Agar murakkab mein ی ke dono nuqte oopar rakh dein to kaun sa harf banega?', qEn: 'In joined form, if you move both dots of Yaa (ی) above, which letter forms?' },
    { from: 'ن', to: 'ت', family: ['ب', 'ت', 'ث', 'ن', 'ی'], qUr: 'اگر مرکب میں ن کے اوپر ایک نقطہ اور لگا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar murakkab mein ن ke oopar 1 nuqta aur laga dein to kaun sa harf banega?', qEn: 'If you add 1 more dot above Noon (ن) in joined form, which letter forms?' },
    { from: 'ن', to: 'ث', family: ['ب', 'ت', 'ث', 'ن', 'ی'], qUr: 'اگر ن کے اوپر دو نقطے اور بڑھا کر کل تین کر دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ن ke oopar 2 nuqte aur barha kar kul 3 kar dein to kaun sa harf banega?', qEn: 'If you add 2 dots to Noon (ن) to make 3 dots above, which letter forms?' },
    { from: 'ب', to: 'ی', family: ['ب', 'ت', 'ث', 'ن', 'ی'], qUr: 'اگر مرکب میں ب کے نیچے ایک اور نقطہ بڑھا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar murakkab mein ب ke neeche 1 aur nuqta barha dein to kaun sa harf banega?', qEn: 'In joined form, if you add 1 more dot below Baa (ب), which letter forms?' },
    { from: 'ج', to: 'ح', family: ['ج', 'ح', 'خ', 'ع'], qUr: 'اگر ج کا نقطہ مٹا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ج ka nuqta mita dein to kaun sa harf banega?', qEn: 'If you erase the dot of Jeem (ج), which letter do you get?' },
    { from: 'ج', to: 'خ', family: ['ج', 'ح', 'خ', 'غ'], qUr: 'اگر ج کا نقطہ اٹھا کر اوپر رکھ دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ج ka nuqta utha kar oopar rakh dein to kaun sa harf banega?', qEn: 'If you move the dot of Jeem (ج) to the top, which letter do you get?' },
    { from: 'خ', to: 'ح', family: ['ج', 'ح', 'خ', 'ع'], qUr: 'اگر خ کا نقطہ مٹا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar خ ka nuqta mita dein to kaun sa harf banega?', qEn: 'If you erase the dot of Khaa (خ), which letter do you get?' },
    { from: 'خ', to: 'ج', family: ['ج', 'ح', 'خ', 'غ'], qUr: 'اگر خ کا نقطہ اوپر سے ہٹا کر اندر (نیچے) رکھ دیں تو کون سا حرف بنے گا؟', qRo: 'Agar خ ka nuqta oopar se hata kar andar (neeche) rakh dein to kaun sa harf banega?', qEn: 'If you move the dot of Khaa (خ) inside/below, which letter do you get?' },
    { from: 'ح', to: 'ج', family: ['ج', 'ح', 'خ', 'ع'], qUr: 'اگر ح کے پیٹ میں (اندر) ایک نقطہ لگا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ح ke pet mein (andar) 1 nuqta laga dein to kaun sa harf banega?', qEn: 'If you put 1 dot inside Haa (ح), which letter do you get?' },
    { from: 'ح', to: 'خ', family: ['ج', 'ح', 'خ', 'غ'], qUr: 'اگر ح کے اوپر ایک نقطہ لگا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ح ke oopar 1 nuqta laga dein to kaun sa harf banega?', qEn: 'If you put 1 dot on top of Haa (ح), which letter do you get?' },
    { from: 'د', to: 'ذ', family: ['د', 'ذ', 'ر', 'ز'], qUr: 'اگر د کے اوپر ایک نقطہ لگا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar د ke oopar 1 nuqta laga dein to kaun sa harf banega?', qEn: 'If you add 1 dot above Daal (د), which letter do you get?' },
    { from: 'ذ', to: 'د', family: ['د', 'ذ', 'ر', 'ز'], qUr: 'اگر ذ کا نقطہ مٹا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ذ ka nuqta mita dein to kaun sa harf banega?', qEn: 'If you erase the dot of Dhaal (ذ), which letter do you get?' },
    { from: 'ر', to: 'ز', family: ['د', 'ذ', 'ر', 'ز'], qUr: 'اگر ر کے اوپر ایک نقطہ لگا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ر ke oopar 1 nuqta laga dein to kaun sa harf banega?', qEn: 'If you add 1 dot above Raa (ر), which letter do you get?' },
    { from: 'ز', to: 'ر', family: ['د', 'ذ', 'ر', 'ز'], qUr: 'اگر ز کا نقطہ مٹا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ز ka nuqta mita dein to kaun sa harf banega?', qEn: 'If you erase the dot of Zaa (ز), which letter do you get?' },
    { from: 'س', to: 'ش', family: ['س', 'ش', 'ص', 'ض'], qUr: 'اگر س کے اوپر تین نقطے لگا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar س ke oopar 3 nuqte laga dein to kaun sa harf banega?', qEn: 'If you add 3 dots above Seen (س), which letter do you get?' },
    { from: 'ش', to: 'س', family: ['س', 'ش', 'ص', 'ض'], qUr: 'اگر ش کے تینوں نقطے مٹا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ش ke teeno nuqte mita dein to kaun sa harf banega?', qEn: 'If you erase all 3 dots from Sheen (ش), which letter do you get?' },
    { from: 'ص', to: 'ض', family: ['س', 'ش', 'ص', 'ض'], qUr: 'اگر ص کے اوپر ایک نقطہ لگا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ص ke oopar 1 nuqta laga dein to kaun sa harf banega?', qEn: 'If you add 1 dot above Saad (ص), which letter do you get?' },
    { from: 'ض', to: 'ص', family: ['س', 'ش', 'ص', 'ض'], qUr: 'اگر ض کا نقطہ مٹا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ض ka nuqta mita dein to kaun sa harf banega?', qEn: 'If you erase the dot of Zaad (ض), which letter do you get?' },
    { from: 'ط', to: 'ظ', family: ['ط', 'ظ', 'ص', 'ض'], qUr: 'اگر ط کے اوپر ایک نقطہ لگا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ط ke oopar 1 nuqta laga dein to kaun sa harf banega?', qEn: 'If you add 1 dot above Taa-heavy (ط), which letter do you get?' },
    { from: 'ظ', to: 'ط', family: ['ط', 'ظ', 'ص', 'ض'], qUr: 'اگر ظ کا نقطہ مٹا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ظ ka nuqta mita dein to kaun sa harf banega?', qEn: 'If you erase the dot of Zaa-heavy (ظ), which letter do you get?' },
    { from: 'ع', to: 'غ', family: ['ع', 'غ', 'ح', 'خ'], qUr: 'اگر ع کے اوپر ایک نقطہ لگا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ع ke oopar 1 nuqta laga dein to kaun sa harf banega?', qEn: 'If you add 1 dot above Ayn (ع), which letter do you get?' },
    { from: 'غ', to: 'ع', family: ['ع', 'غ', 'ح', 'خ'], qUr: 'اگر غ کا نقطہ مٹا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar غ ka nuqta mita dein to kaun sa harf banega?', qEn: 'If you erase the dot of Ghayn (غ), which letter do you get?' },
    { from: 'ف', to: 'ق', family: ['ف', 'ق', 'و', 'ت'], qUr: 'اگر ف کے اوپر ایک اور نقطہ بڑھا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ف ke oopar 1 aur nuqta barha dein to kaun sa harf banega?', qEn: 'If you add 1 more dot above Faa (ف), which letter do you get?' },
    { from: 'ق', to: 'ف', family: ['ف', 'ق', 'و', 'ت'], qUr: 'اگر ق کا ایک نقطہ مٹا دیں تو کون سا حرف بنے گا؟', qRo: 'Agar ق ka 1 nuqta mita dein to kaun sa harf banega?', qEn: 'If you erase 1 dot from Qaaf (ق), which letter do you get?' }
  ];

  var DOT_COUNT_CLUES = [
    { ans: 'ب', opts: ['ب', 'ت', 'ث', 'ن'], qUr: 'کشتی کی شکل جس کے نیچے صرف ۱ نقطہ ہو:', qRo: 'Kashti ki shakl jis ke neeche sirf 1 nuqta ho:', qEn: 'Boat-shaped letter with 1 dot BELOW:' },
    { ans: 'ت', opts: ['ب', 'ت', 'ث', 'ق'], qUr: 'کشتی (تختی) کی شکل جس کے اوپر ۲ نقطے ہوں:', qRo: 'Kashti (takhti) ki shakl jis ke oopar 2 nuqte hon:', qEn: 'Boat-shaped letter with 2 dots ABOVE:' },
    { ans: 'ث', opts: ['ت', 'ث', 'ش', 'ن'], qUr: 'کشتی کی شکل جس کے اوپر ۳ نقطے ہوں:', qRo: 'Kashti ki shakl jis ke oopar 3 nuqte hon:', qEn: 'Boat-shaped letter with 3 dots ABOVE:' },
    { ans: 'ن', opts: ['ب', 'ت', 'ن', 'ف'], qUr: 'گہرے پیالے جیسی شکل جس کے اوپر ۱ نقطہ ہو:', qRo: 'Gehre pyaale jaisi shakl jis ke oopar 1 nuqta ho:', qEn: 'Deep bowl shape with 1 dot ABOVE:' },
    { ans: 'ی', opts: ['ب', 'ت', 'ن', 'ی'], qUr: 'وہ حرف جس کے نیچے ۲ نقطے ہوتے ہیں:', qRo: 'Woh harf jis ke neeche 2 nuqte hote hain:', qEn: 'Letter that carries 2 dots BELOW:' },
    { ans: 'ج', opts: ['ج', 'ح', 'خ', 'ع'], qUr: 'جس کے پیٹ (اندر) میں ۱ نقطہ ہوتا ہے:', qRo: 'Jis ke pet (andar) mein 1 nuqta hota hai:', qEn: 'Has 1 dot INSIDE its belly:' },
    { ans: 'ح', opts: ['ج', 'ح', 'خ', 'غ'], qUr: 'ج اور خ کا ہم شکل مگر بالکل بے نقطہ حرف:', qRo: 'ج aur خ ka ham-shakl magar bilkul be-nuqta harf:', qEn: 'Same shape as Jeem & Khaa, with ZERO dots:' },
    { ans: 'خ', opts: ['ج', 'ح', 'خ', 'غ'], qUr: 'ج اور ح کا ہم شکل جس کے اوپر ۱ نقطہ ہو:', qRo: 'ج aur ح ka ham-shakl jis ke oopar 1 nuqta ho:', qEn: 'Same shape as Jeem & Haa, with 1 dot ABOVE:' },
    { ans: 'ش', opts: ['س', 'ش', 'ث', 'ص'], qUr: 'تین دندانوں والا حرف جس کے اوپر ۳ نقطے ہوں:', qRo: 'Teen dandaanon wala harf jis ke oopar 3 nuqte hon:', qEn: 'Three-toothed letter with 3 dots ABOVE:' },
    { ans: 'ف', opts: ['ف', 'ق', 'و', 'ن'], qUr: 'گول سر اور لمبی کشتی والا حرف، اوپر ۱ نقطہ:', qRo: 'Gol sar aur lambi kashti wala harf, oopar 1 nuqta:', qEn: 'Round head with flat tail and 1 dot ABOVE:' },
    { ans: 'ق', opts: ['ف', 'ق', 'ت', 'ك'], qUr: 'گول سر اور گہرے پیالے والا حرف، اوپر ۲ نقطے:', qRo: 'Gol sar aur gehre pyaale wala harf, oopar 2 nuqte:', qEn: 'Round head with deep bowl and 2 dots ABOVE:' },
    { ans: 'ض', opts: ['ص', 'ض', 'ط', 'ظ'], qUr: 'ص کی طرح شکل مگر اوپر ۱ نقطہ:', qRo: 'ص ki tarah shakl magar oopar 1 nuqta:', qEn: 'Same shape as Saad (ص) with 1 dot ABOVE:' },
    { ans: 'ظ', opts: ['ط', 'ظ', 'ص', 'ض'], qUr: 'اوپر سیدھے ڈنڈے والا حرف، ۱ نقطے کے ساتھ:', qRo: 'Oopar seedhe dande wala harf, 1 nuqte ke saath:', qEn: 'Upright vertical stem letter with 1 dot ABOVE:' },
    { ans: 'غ', opts: ['ع', 'غ', 'خ', 'ف'], qUr: 'ع کا ہم شکل جس کے اوپر ۱ نقطہ ہو:', qRo: 'ع ka ham-shakl jis ke oopar 1 nuqta ho:', qEn: 'Twin of Ayn (ع) with 1 dot ABOVE:' },
    { ans: 'ذ', opts: ['د', 'ذ', 'ر', 'ز'], qUr: 'د کی طرح مڑی ہوئی شکل، اوپر ۱ نقطہ:', qRo: 'د ki tarah muri hui shakl, oopar 1 nuqta:', qEn: 'Bent shape like Daal (د) with 1 dot ABOVE:' },
    { ans: 'ز', opts: ['د', 'ذ', 'ر', 'ز'], qUr: 'ر کی طرح پھسلتی ہوئی شکل، اوپر ۱ نقطہ:', qRo: 'ر ki tarah phisalti hui shakl, oopar 1 nuqta:', qEn: 'Curved downward shape like Raa (ر) with 1 dot ABOVE:' }
  ];

  function classifyJoinedGlyph(g) {
    if (g === 'ة') {
      return {
        posUr: 'الگ گول تا (تاء مربوطہ)',
        posRo: 'Alag Gol Taa (Taa Marbutah)',
        posEn: 'Isolated round Taa (Taa Marbutah)'
      };
    }
    if (g === 'ـة') {
      return {
        posUr: 'آخر کی ملی ہوئی گول تا',
        posRo: 'Aakhir ki mili hui Gol Taa',
        posEn: 'Final joined round Taa'
      };
    }
    var startsTatweel = g.indexOf('ـ') === 0;
    var endsTatweel = g.lastIndexOf('ـ') === g.length - 1 && g.length > 1;
    var startsZwj = g.indexOf('\u200D') === 0;
    if ((startsTatweel && endsTatweel) || startsZwj) {
      return {
        posUr: 'درمیان کی ملی ہوئی شکل',
        posRo: 'Darmiyan ki mili hui shakl',
        posEn: 'Medial joined form'
      };
    }
    if (startsTatweel) {
      return {
        posUr: 'آخر کی ملی ہوئی شکل',
        posRo: 'Aakhir ki mili hui shakl',
        posEn: 'Final joined form'
      };
    }
    return {
      posUr: 'شروع کی ملی ہوئی شکل',
      posRo: 'Shuru ki mili hui shakl',
      posEn: 'Initial joined form'
    };
  }

  function getJoinedFormBank() {
    var bank = [];
    var t1 = getTakhti(1);
    var jfBlock = t1 && (t1.blocks || []).find(function (b) { return b.type === 'joined_forms'; });
    var seen = {};
    if (jfBlock && jfBlock.rows) {
      for (var r = 0; r < jfBlock.rows.length; r++) {
        for (var c = 0; c < jfBlock.rows[r].length; c++) {
          var item = jfBlock.rows[r][c];
          if (!item || !item.base || !item.forms) continue;
          for (var f = 0; f < item.forms.length; f++) {
            var g = item.forms[f].glyph;
            if (!g || g === item.base) continue;
            var key = item.base + '|' + g;
            if (seen[key]) continue;
            seen[key] = true;
            var cls = classifyJoinedGlyph(g);
            bank.push({
              glyph: g,
              base: item.base,
              posUr: cls.posUr,
              posRo: cls.posRo,
              posEn: cls.posEn
            });
          }
        }
      }
    }
    var letters = getCurriculum().letters || [];
    var extraTargets = ['س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'غ', 'ق', 'خ', 'ح', 'ث'];
    for (var i = 0; i < letters.length; i++) {
      var l = letters[i];
      if (extraTargets.indexOf(l.ar) === -1 || !l.forms || l.forms.length < 4) continue;
      var initG = l.forms[1];
      var medG = l.forms[2];
      if (initG && !seen[l.ar + '|' + initG]) {
        seen[l.ar + '|' + initG] = true;
        bank.push({
          glyph: initG,
          base: l.ar,
          posUr: 'شروع کی ملی ہوئی شکل',
          posRo: 'Shuru ki mili hui shakl',
          posEn: 'Initial joined form'
        });
      }
      if (medG && !seen[l.ar + '|' + medG]) {
        seen[l.ar + '|' + medG] = true;
        bank.push({
          glyph: medG,
          base: l.ar,
          posUr: 'درمیان کی ملی ہوئی شکل',
          posRo: 'Darmiyan ki mili hui shakl',
          posEn: 'Medial joined form'
        });
      }
    }
    return bank;
  }

  /* Tajweed Rule Metadata & Authentic Hardoi Extraction (Trilingual ur/ro/en) */
  var TAJWEED_RULES = {
    izhar: {
      id: 'izhar', takhtiId: 9, group: 'noon',
      nameUr: 'اِظہارِ حلقی',
      nameRo: 'Izhar-e-Halqi (Saaf Parhna)',
      nameEn: 'Izhar-e-Halqi (Clear)',
      descUr: 'تنوین یا نون ساکن کے بعد حروفِ حلقی (ء، ہ، ع، ح، غ، خ) آئیں تو بغیر غنہ کے صاف اور واضح پڑھیں۔',
      descRo: 'Tanween ya Noon Sakin ke baad Huroof-e-Halqi (ء ه ع ح غ خ) aayein to baghair ghunnah ke saaf aur waazeh parhein.',
      descEn: 'Pronounce Noon Sakinah or Tanween clearly without Ghunnah before the 6 throat letters (ء ه ع ح غ خ).'
    },
    ikhfa: {
      id: 'ikhfa', takhtiId: 10, group: 'noon',
      nameUr: 'اِخفاء (ناک میں چھپا کر)',
      nameRo: 'Ikhfa (Naak mein Chhupa Kar)',
      nameEn: 'Ikhfa (Nasal Concealment)',
      descUr: 'تنوین یا نون ساکن کے بعد حروفِ اخفاء (۱۵ حروف) آئیں تو ناک میں غنہ کے ساتھ آواز چھپا کر پڑھیں۔',
      descRo: 'Tanween ya Noon Sakin ke baad Huroof-e-Ikhfa (15 huroof) aayein to naak mein ghunnah ke saath aawaz chhupa kar parhein.',
      descEn: 'Softly conceal Noon Sakinah or Tanween with 2-count Ghunnah before the 15 Ikhfa letters.'
    },
    iqlab: {
      id: 'iqlab', takhtiId: 23, group: 'noon',
      nameUr: 'اِقلاب (میم سے بدلنا)',
      nameRo: 'Iqlab (Meem se Badalna)',
      nameEn: 'Iqlab (Convert to Meem)',
      descUr: 'تنوین یا نون ساکن کے بعد (ب) آئے تو نون کو میم سے بدل کر غنہ کے ساتھ پڑھتے ہیں۔',
      descRo: 'Tanween ya Noon Sakin ke baad ب aaye to Noon ko Meem se badal kar ghunnah ke saath parhte hain.',
      descEn: 'When Baa (ب) follows Noon Sakinah or Tanween, convert the Noon into a soft nasal Meem.'
    },
    idgham_ghunnah: {
      id: 'idgham_ghunnah', takhtiId: 24, group: 'noon',
      nameUr: 'ادغام مع الغنہ (ی، و، م، ن)',
      nameRo: 'Idgham Ma\'al-Ghunnah (ی و م ن)',
      nameEn: 'Idgham with Ghunnah',
      descUr: 'نون ساکن یا تنوین کے بعد (ی، و، م، ن) آئے تو غنہ کے ساتھ اگلے حرف میں ملا کر پڑھیں۔',
      descRo: 'Noon Sakin ya Tanween ke baad ی و م ن aaye to ghunnah ke saath agle harf mein mila kar parhein.',
      descEn: 'Merge Noon Sakinah or Tanween into ی و م ن with 2 counts of nasal Ghunnah.'
    },
    idgham_bila: {
      id: 'idgham_bila', takhtiId: 24, group: 'noon',
      nameUr: 'ادغام بلا غنہ (ل، ر)',
      nameRo: 'Idgham Bila Ghunnah (ل ر)',
      nameEn: 'Idgham without Ghunnah',
      descUr: 'نون ساکن یا تنوین کے بعد (ل) یا (ر) آئے تو بغیر غنہ کے مکمل ملا کر پڑھیں۔',
      descRo: 'Noon Sakin ya Tanween ke baad ل ya ر aaye to baghair ghunnah ke mukammal mila kar parhein.',
      descEn: 'Fully merge Noon Sakinah or Tanween into Laam (ل) or Raa (ر) with NO Ghunnah.'
    },
    qalqalah: {
      id: 'qalqalah', takhtiId: 11, group: 'articulation',
      nameUr: 'قلقلہ (ق ط ب ج د)',
      nameRo: 'Qalqalah (Goonjti Aawaz: ق ط ب ج د)',
      nameEn: 'Qalqalah (Echoing Bounce)',
      descUr: 'حروفِ قلقلہ (ق، ط، ب، ج، د) پر جزم (سکون) ہو تو مخرج سے لوٹتی ہوئی واضح گونج کے ساتھ پڑھیں۔',
      descRo: 'Huroof-e-Qalqalah (ق ط ب ج د) par Jazm (Sukoon) ho to makhraj se laut-ti hui waazeh goonj ke saath parhein.',
      descEn: 'Produce a crisp echoing bounce when ق ط ب ج د carries Sukoon (ْ).'
    },
    tashdeed_ghunnah: {
      id: 'tashdeed_ghunnah', takhtiId: 13, group: 'articulation',
      nameUr: 'تشدید و غنہ (نّ / مّ)',
      nameRo: 'Tashdeed o Ghunnah (نّ / مّ)',
      nameEn: 'Tashdeed & Mandatory Ghunnah',
      descUr: 'مشدد حرف کو مضبوطی سے دو بار ادا کیا جاتا ہے، اور نّ یا مّ مشدد پر ایک الف کے برابر غنہ واجب ہے۔',
      descRo: 'Mushaddad harf ko mazbooti se do baar ada kiya jaata hai, aur نّ ya مّ mushaddad par 1 Alif ke barabar ghunnah wajib hai.',
      descEn: 'Double a Shaddah letter firmly, and hold a full 2-count nasal Ghunnah on نّ or مّ.'
    },
    ra_heavy: {
      id: 'ra_heavy', takhtiId: 14, group: 'ra',
      nameUr: 'را پُر (موٹی)',
      nameRo: 'Raa Pur (Moti)',
      nameEn: 'Heavy Raa (Tafkheem)',
      descUr: 'را پر زبر یا پیش ہو، یا را ساکن سے پہلے زبر یا پیش ہو (یا عارضی کسرہ / حرفِ مستعلیہ بعد میں ہو) تو را پُر پڑھی جاتی ہے۔',
      descRo: 'Raa par zabar ya pesh ho, ya Raa sakin se pehle zabar ya pesh ho (ya aarizi zer / harf-e-musta\'liyah baad mein ho) to Raa pur (moti) parhi jaati hai.',
      descEn: 'Raa is pronounced heavy (full-mouthed) with Fatha/Zamma or when preceded by Fatha/Zamma (or followed by an elevated letter).'
    },
    ra_light: {
      id: 'ra_light', takhtiId: 14, group: 'ra',
      nameUr: 'را باریک (پتلی)',
      nameRo: 'Raa Bareek (Patli)',
      nameEn: 'Light Raa (Tarqeeq)',
      descUr: 'را کے نیچے زیر ہو یا را ساکن سے پہلے اصلی زیر ہو (اور بعد میں مستعلیہ حرف نہ ہو) تو را باریک پڑھی جاتی ہے۔',
      descRo: 'Raa ke neeche zer ho ya Raa sakin se pehle asli zer ho (aur baad mein musta\'liyah harf na ho) to Raa bareek parhi jaati hai.',
      descEn: 'Raa is pronounced light/thin when carrying Kasra or when Sakin after a genuine Kasra.'
    },
    qamari: {
      id: 'qamari', takhtiId: 15, group: 'lam',
      nameUr: 'حروفِ قمری (لام ظاہر)',
      nameRo: 'Huroof-e-Qamari (Laam Zaahir)',
      nameEn: 'Moon Letters (Al-Qamariyyah)',
      descUr: 'ال کے بعد حرفِ قمری آئے تو لامِ تعریف پر جزم پڑھ کر واضح ادا کیا جاتا ہے (جیسے وَالْقَمَرِ)۔',
      descRo: 'ال ke baad harf-e-qamari aaye to Laam-e-Ta\'reef par jazm parh kar waazeh ada kiya jaata hai (jaise وَالْقَمَرِ).',
      descEn: 'The Laam of Al- is pronounced clearly before Moon letters (e.g., وَالْقَمَرِ).'
    },
    shamsi: {
      id: 'shamsi', takhtiId: 15, group: 'lam',
      nameUr: 'حروفِ شمسی (لام مدغم)',
      nameRo: 'Huroof-e-Shamsi (Laam Mudgham)',
      nameEn: 'Sun Letters (Al-Shamsiyyah)',
      descUr: 'ال کے بعد حرفِ شمسی آئے تو لام نہیں پڑھا جاتا بلکہ اگلے مشدد حرف سے ملا کر پڑھتے ہیں (جیسے الشَّمْسُ)۔',
      descRo: 'ال ke baad harf-e-shamsi aaye to Laam nahi parha jaata balke agle mushaddad harf se mila kar parhte hain (jaise الشَّمْسُ).',
      descEn: 'The Laam of Al- merges silently into the doubled Sun letter (e.g., الشَّمْسُ).'
    },
    allah_heavy: {
      id: 'allah_heavy', takhtiId: 16, group: 'lam',
      nameUr: 'لفظ اللّٰہ پُر (موٹا)',
      nameRo: 'Lafz-e-Allah Pur (Mota)',
      nameEn: 'Heavy Name of Allah',
      descUr: 'لفظ اللّٰہ کے لام سے پہلے زبر یا پیش ہو تو لام کو پُر (موٹا) کر کے پڑھتے ہیں۔',
      descRo: 'Lafz اللّٰہ ke Laam se pehle zabar ya pesh ho to Laam ko pur (mota) kar ke parhte hain.',
      descEn: 'The Laam of Allah is pronounced heavy when preceded by Fatha or Zamma.'
    },
    allah_light: {
      id: 'allah_light', takhtiId: 16, group: 'lam',
      nameUr: 'لفظ اللّٰہ باریک',
      nameRo: 'Lafz-e-Allah Bareek',
      nameEn: 'Light Name of Allah',
      descUr: 'لفظ اللّٰہ کے لام سے پہلے زیر ہو تو لام کو باریک پڑھتے ہیں۔',
      descRo: 'Lafz اللّٰہ ke Laam se pehle zer ho to Laam ko bareek parhte hain.',
      descEn: 'The Laam of Allah is pronounced light when preceded by Kasra.'
    },
    madd_muttasil: {
      id: 'madd_muttasil', takhtiId: 19, group: 'madd',
      nameUr: 'مدِّ متّصل (واجب)',
      nameRo: 'Madd-e-Muttasil (Wajib)',
      nameEn: 'Madd Muttasil (Connected)',
      descUr: 'حرفِ مدّہ کے بعد ہمزہ اسی کلمہ میں آئے تو مدِّ متصل ہوتا ہے (۴ تا ۵ حرکات کھینچیں)۔',
      descRo: 'Harf-e-Maddah ke baad Hamzah usi kalime mein aaye to Madd-e-Muttasil hota hai (4 se 5 harakat kheenchein).',
      descEn: 'Hamzah follows a Madd letter within the same word (stretch 4 to 5 counts).'
    },
    madd_munfasil: {
      id: 'madd_munfasil', takhtiId: 19, group: 'madd',
      nameUr: 'مدِّ منفصل (جائز)',
      nameRo: 'Madd-e-Munfasil (Jaiz)',
      nameEn: 'Madd Munfasil (Separated)',
      descUr: 'حرفِ مدّہ کے بعد ہمزہ دوسرے کلمہ کے شروع میں ہو تو مدِّ منفصل ہوتا ہے۔',
      descRo: 'Harf-e-Maddah ke baad Hamzah doosre kalime ke shuru mein ho to Madd-e-Munfasil hota hai.',
      descEn: 'Madd letter at the end of a word followed by Hamzah at the start of the next word.'
    },
    madd_lazim: {
      id: 'madd_lazim', takhtiId: 19, group: 'madd',
      nameUr: 'مدِّ لازم (۶ حرکات)',
      nameRo: 'Madd-e-Lazim (6 Harakat)',
      nameEn: 'Madd Lazim (Obligatory)',
      descUr: 'حرفِ مدّہ کے بعد والے حرف پر اصلی جزم یا تشدید ہو تو مدِّ لازم ہوتا ہے (سب سے زیادہ کھینچیں)۔',
      descRo: 'Harf-e-Maddah ke baad wale harf par asli jazm ya tashdeed ho to Madd-e-Lazim hota hai (sab se zyada 6 harakat kheenchein).',
      descEn: 'Madd letter followed by a permanent Sukoon or Shaddah (full 6-count elongation).'
    },
    idgham_shafawi: {
      id: 'idgham_shafawi', takhtiId: 22, group: 'meem',
      nameUr: 'اِدغامِ شفوی (مْ + م)',
      nameRo: 'Idgham-e-Shafawi (مْ + م)',
      nameEn: 'Idgham Shafawi (Meem + Meem)',
      descUr: 'میم ساکن کے بعد (م) آئے تو دونوں میموں کو غنہ کے ساتھ ملا کر پڑھیں۔',
      descRo: 'Meem Sakin ke baad م aaye to dono Meemon ko ghunnah ke saath mila kar parhein.',
      descEn: 'Meem Sakinah followed by Meem merges with 2 counts of nasal Ghunnah.'
    },
    ikhfa_shafawi: {
      id: 'ikhfa_shafawi', takhtiId: 22, group: 'meem',
      nameUr: 'اِخفاءِ شفوی (مْ + ب)',
      nameRo: 'Ikhfa-e-Shafawi (مْ + ب)',
      nameEn: 'Ikhfa Shafawi (Meem + Baa)',
      descUr: 'میم ساکن کے بعد (ب) آئے تو غنہ کے ساتھ میم کو ہونٹوں میں ہلکا چھپا کر پڑھیں۔',
      descRo: 'Meem Sakin ke baad ب aaye to ghunnah ke saath Meem ko honthon mein halka chhupa kar parhein.',
      descEn: 'Meem Sakinah followed by Baa is softly concealed on the lips with Ghunnah.'
    },
    izhar_shafawi: {
      id: 'izhar_shafawi', takhtiId: 22, group: 'meem',
      nameUr: 'اِظہارِ شفوی (میم ظاہر)',
      nameRo: 'Izhar-e-Shafawi (Meem Zaahir)',
      nameEn: 'Izhar Shafawi (Clear Meem)',
      descUr: 'میم ساکن کے بعد (ب) اور (م) کے علاوہ کوئی حرف (خصوصاً و یا ف) آئے تو میم کو بغیر غنہ کے صاف پڑھیں۔',
      descRo: 'Meem Sakin ke baad ب aur م ke ilawa koi harf (khas kar و ya ف) aaye to Meem ko baghair ghunnah ke saaf parhein.',
      descEn: 'Meem Sakinah before any letter other than Baa or Meem is pronounced clearly without Ghunnah.'
    }
  };

  function getTajweedPool() {
    if (_cache.tajweedPool) return _cache.tajweedPool;
    var pool = [];
    var seen = {};
    function push(ar, ruleId, takhtiId) {
      var c = cleanAr(ar);
      if (!c || seen[c + '|' + ruleId]) return;
      seen[c + '|' + ruleId] = true;
      pool.push({ ar: c, ruleId: ruleId, takhtiId: takhtiId });
    }

    // T9 Izhar
    extractTakhtiItems(9).forEach(function (it) { push(it.ar, 'izhar', 9); });
    // T10 Ikhfa
    extractTakhtiItems(10).forEach(function (it) { push(it.ar, 'ikhfa', 10); });
    // T11 Qalqalah
    var t11 = getTakhti(11);
    if (t11 && t11.blocks) {
      t11.blocks.forEach(function (b) {
        if (b.type === 'drill_rows') {
          (b.rows || []).forEach(function (r) {
            (r.items || []).forEach(function (it) {
              var w = typeof it === 'string' ? it : (it && it.ar);
              if (w && /[قطبجد]ْ/.test(w)) push(w, 'qalqalah', 11);
            });
          });
        } else if (b.type === 'drill_grid') {
          (b.rows || []).forEach(function (r) {
            r.forEach(function (c) {
              if (c && c.ar && /[قطبجد]ْ/.test(c.ar) && c.ar.length >= 3) push(c.ar, 'qalqalah', 11);
            });
          });
        }
      });
    }
    // T13 Tashdeed & Mandatory Ghunnah: ONLY genuine نّ/مّ words (from T13 + clean Qaida audio pool)
    extractTakhtiItems(13).forEach(function (it) {
      if (/[نم]ّ/.test(it.ar)) push(it.ar, 'tashdeed_ghunnah', 13);
    });
    ['یَظُنُّ', 'ثُمَّ', 'مُزَّمِّلُ', 'لٰكِنَّ', 'لَاَذْبَحَنَّهُ'].forEach(function (w) {
      if (/[نم]ّ/.test(w)) push(w, 'tashdeed_ghunnah', 13);
    });
    // T14 Heavy vs Light Ra
    var t14 = getTakhti(14);
    if (t14 && t14.blocks) {
      var raMode = 'ra_heavy';
      t14.blocks.forEach(function (b) {
        if (b.type === 'heading' && b.textUr) {
          if (b.textUr.indexOf('باریک') !== -1) raMode = 'ra_light';
          else if (b.textUr.indexOf('پُر') !== -1) raMode = 'ra_heavy';
        } else if (b.type === 'drill_rows') {
          (b.rows || []).forEach(function (r) {
            (r.items || []).forEach(function (it) {
              var w = typeof it === 'string' ? it : (it && it.ar);
              if (w) push(w, raMode, 14);
            });
          });
        }
      });
    }
    // T15 Qamari vs Shamsi
    var t15 = getTakhti(15);
    if (t15 && t15.blocks) {
      t15.blocks.forEach(function (b) {
        if (b.type === 'labeled_drills') {
          (b.groups || []).forEach(function (g) {
            var rid = (g.labelUr || '').indexOf('شمسی') !== -1 ? 'shamsi' : 'qamari';
            (g.rows || []).forEach(function (r) {
              r.forEach(function (w) { push(typeof w === 'string' ? w : w.ar, rid, 15); });
            });
          });
        }
      });
    }
    // T16 Lafz Allah Heavy vs Light
    var t16 = getTakhti(16);
    if (t16 && t16.blocks) {
      t16.blocks.forEach(function (b) {
        if (b.type === 'labeled_drills') {
          (b.groups || []).forEach(function (g) {
            var rid = (g.labelUr || '').indexOf('زیر') !== -1 ? 'allah_light' : 'allah_heavy';
            (g.rows || []).forEach(function (r) {
              r.forEach(function (w) { push(typeof w === 'string' ? w : w.ar, rid, 16); });
            });
          });
        }
      });
    }
    // T19 Madd Muttasil / Munfasil / Lazim
    var t19 = getTakhti(19);
    if (t19 && t19.blocks) {
      t19.blocks.forEach(function (b) {
        if (b.type === 'labeled_drills') {
          (b.groups || []).forEach(function (g) {
            var rid = g.maddType === 'munfasil' ? 'madd_munfasil' : (g.maddType === 'lazim' ? 'madd_lazim' : 'madd_muttasil');
            (g.rows || []).forEach(function (r) {
              r.forEach(function (w) { push(typeof w === 'string' ? w : w.ar, rid, 19); });
            });
          });
        }
      });
    }
    // T22 Meem Sakinah
    var t22 = getTakhti(22);
    if (t22 && t22.blocks) {
      t22.blocks.forEach(function (b) {
        if (b.type === 'drill_rows') {
          var sec = b.sectionUr || '';
          var rid = sec.indexOf('فَآء') !== -1 || sec.indexOf('فَاء') !== -1 || sec.indexOf('خفاء') !== -1 ? 'ikhfa_shafawi'
            : (sec.indexOf('ظْهَار') !== -1 || sec.indexOf('ظہار') !== -1 ? 'izhar_shafawi' : 'idgham_shafawi');
          (b.rows || []).forEach(function (r) {
            (r.items || []).forEach(function (it) {
              push(typeof it === 'string' ? it : it.ar, rid, 22);
            });
          });
        }
      });
    }
    // T23 Iqlab
    extractTakhtiItems(23).forEach(function (it) { push(it.ar, 'iqlab', 23); });
    // T24 Idgham bila Ghunnah (ل ر) & Idgham ma'al Ghunnah (ی و م ن)
    var t24 = getTakhti(24);
    if (t24 && t24.blocks) {
      t24.blocks.forEach(function (b) {
        if (b.type === 'drill_rows') {
          (b.rows || []).forEach(function (r) {
            (r.items || []).forEach(function (it) {
              push(typeof it === 'string' ? it : it.ar, 'idgham_bila', 24);
            });
          });
        } else if (b.type === 'drill_grid') {
          (b.rows || []).forEach(function (r) {
            r.forEach(function (c) {
              if (c && c.ar) push(c.ar, 'idgham_ghunnah', 24);
            });
          });
        }
      });
    }

    _cache.tajweedPool = pool;
    return pool;
  }

  // Detect all Tajweed rule IDs that legitimately apply to a phrase so distractors NEVER collide!
  function detectApplicableTajweedRuleIds(ar) {
    var set = {};
    var s = cleanAr(ar);
    if (!s) return set;

    // 1. TajweedEngine rendered classes
    if (window.TajweedEngine && typeof window.TajweedEngine.renderText === 'function') {
      try {
        var html = window.TajweedEngine.renderText(s, { enabled: true });
        if (html.indexOf('tj-qalqalah') !== -1) set.qalqalah = true;
        if (html.indexOf('tj-ghunnah') !== -1) set.tashdeed_ghunnah = true;
        if (html.indexOf('tj-ikhfa-shafawi') !== -1) set.ikhfa_shafawi = true;
        if (html.indexOf('tj-idgham-shafawi') !== -1) set.idgham_shafawi = true;
        if (html.indexOf('tj-ikhfa') !== -1) set.ikhfa = true;
        if (html.indexOf('tj-iqlab') !== -1) set.iqlab = true;
        if (html.indexOf('tj-idgham-ghunnah') !== -1) set.idgham_ghunnah = true;
        if (html.indexOf('tj-idgham-bila') !== -1) set.idgham_bila = true;
        if (html.indexOf('tj-madd-lazim') !== -1) set.madd_lazim = true;
        if (html.indexOf('tj-madd-wajib') !== -1) set.madd_muttasil = true;
        if (html.indexOf('tj-madd-jaiz') !== -1) set.madd_munfasil = true;
      } catch (e) {}
    }

    // 2. Direct structural detectors for rules not tagged with distinct CSS classes
    if (/[قطبجد]ْ/.test(s)) set.qalqalah = true;
    if (/[نم]ّ/.test(s)) set.tashdeed_ghunnah = true;
    if (/اللّٰه/.test(s)) {
      set.allah_heavy = true;
      set.allah_light = true;
    }
    if (/ر[َُْ]/.test(s)) set.ra_heavy = true;
    if (/رِ|ِ[^\s]*رْ/.test(s)) set.ra_light = true;
    if (/الْ/.test(s)) set.qamari = true;
    if (/ال[تثدذرزسشصضطظلن]ّ/.test(s)) set.shamsi = true;
    if (/مْ\s*م/.test(s)) set.idgham_shafawi = true;
    if (/مْ\s*ب/.test(s)) set.ikhfa_shafawi = true;
    if (/مْ\s*[^بم\s]/.test(s)) set.izhar_shafawi = true;
    if (/(?:نْ|[ًٌٍ]ا?)\s*[ءأإهعحغخ]/.test(s)) set.izhar = true;
    if (/(?:نْ|[ًٌٍ]ا?)\s*[تثجدذزسشصضطظفقك]/.test(s)) set.ikhfa = true;
    if (/(?:نْ|نۢ|[ًٌٍ]ۢ?ا?)\s*ب/.test(s)) set.iqlab = true;
    if (/(?:نْ|[ًٌٍ]ا?)\s*[یيومن]/.test(s)) set.idgham_ghunnah = true;
    if (/(?:نْ|[ًٌٍ]ا?)\s*[لر]/.test(s)) set.idgham_bila = true;
    if (/\u0653/.test(s)) { set.madd_muttasil = true; set.madd_lazim = true; }
    if (/\u06E4/.test(s)) set.madd_munfasil = true;

    return set;
  }

  function isValidArabicSpelling(s) {
    if (!s || !s.trim()) return false;
    // Reject any adjacent stacked harakat/tanween/sukun/khari-zabar (Shaddah + vowel is allowed)
    return !/[\u064B-\u0650\u0652\u0670][\u064B-\u0650\u0652\u0670]/.test(s);
  }

  function buildRasmDistractors(item, allRasm) {
    var distractors = [];
    var seen = {};
    seen[item.pronounced] = true;

    function tryAdd(cand) {
      var c = cleanAr(cand);
      if (!c || seen[c] || !isValidArabicSpelling(c)) return;
      seen[c] = true;
      distractors.push(c);
    }

    // 1. Literal written form with only the silent high-zero circle stripped (classic learner mistake)
    tryAdd(item.written.replace(/\u06DF/g, ''));

    // 2. Authentic orthography-specific distractors (never stacking diacritics!)
    if (/ٰوة/.test(item.written)) {
      // e.g., زَكٰوةَ -> زَكُوْةَ and زَكَوْةَ (misreading the silent Waw!)
      tryAdd(item.written.replace(/ٰو/, 'ُوْ'));
      tryAdd(item.written.replace(/ٰو/, 'َوْ'));
    } else if (/ٰی$/.test(item.written)) {
      // e.g., مُوْسٰی -> مُوْسِیْ and مُوْسَیْ (misreading Alif Maqsurah as Yaa!)
      tryAdd(item.written.replace(/ٰی$/, 'ِیْ'));
      tryAdd(item.written.replace(/ٰی$/, 'َیْ'));
    } else if (/ا[\u06DF\u06E0\u06E1]$/.test(item.written)) {
      // Word ending with silent Alif (e.g., ثَمُوْدَاۡ -> ثَمُوْدْ or ثَمُوْدًا)
      var noFinalVowel = item.pronounced.replace(/َ$/, 'ْ');
      tryAdd(noFinalVowel);
      var tanweenTrap = item.pronounced.replace(/َ$/, 'ًا');
      tryAdd(tanweenTrap);
    } else if (/لَا[\u06DF\u06E0\u06E1]\s+/.test(item.written)) {
      // e.g., لَاۡ اِلَی -> لَا اِلَی (already trap #1) and لِاِلَی
      tryAdd(item.written.replace(/لَا[\u06DF\u06E0\u06E1]\s+/, 'لِ'));
    } else if (/ا[\u06DF\u06E0\u06E1]ئ/.test(item.written)) {
      // e.g., مَلَاۡئِهٖ -> مَلَائِهٖ (trap #1) and مَلَآئِهٖ
      tryAdd(item.written.replace(/ا[\u06DF\u06E0\u06E1]ئ/, 'آئ'));
    }

    // 3. Similar-length pronounced items from other Rasm-ul-Khat entries
    var others = shuffle(allRasm).sort(function (a, b) {
      return Math.abs(a.pronounced.length - item.pronounced.length) - Math.abs(b.pronounced.length - item.pronounced.length);
    });
    for (var i = 0; i < others.length && distractors.length < 3; i++) {
      tryAdd(others[i].pronounced);
    }
    return distractors.slice(0, 3);
  }

  /* ========================================================================
     2.5. VISUAL GRAPHICS ADAPTERS (window.QAIDA_VISUALS + SAFE FALLBACKS)
          & SHARED DUOLINGO / HELLO ENGLISH UI HELPERS
     ======================================================================== */
  var RIGHT_ONLY_CONNECTORS = { 'ا': true, 'د': true, 'ذ': true, 'ر': true, 'ز': true, 'و': true, 'ء': true };

  // Base dotless skeletal forms (Rasm) for Dot Anatomy fallback aid
  var DOTLESS_RASM_MAP = {
    'ب': 'ٮ', 'ت': 'ٮ', 'ث': 'ٮ', 'ن': 'ں', 'ی': 'ى',
    'ج': 'ح', 'ح': 'ح', 'خ': 'ح',
    'د': 'د', 'ذ': 'د', 'ر': 'ر', 'ز': 'ر',
    'س': 'س', 'ش': 'س', 'ص': 'ص', 'ض': 'ص',
    'ط': 'ط', 'ظ': 'ط', 'ع': 'ع', 'غ': 'ع',
    'ف': 'ڡ', 'ق': 'ٯ', 'ة': 'ه'
  };

  function isSafeHtml(html) {
    return typeof html === 'string' && html.trim().length > 0 &&
      html.indexOf('NaN') === -1 && html.indexOf('undefined') === -1;
  }

  function visualProgressRingSvg(pct, opts) {
    var o = opts || {};
    var clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    var size = Number(o.size) || 72;
    var stroke = Number(o.stroke) || (size >= 110 ? 9 : 6);
    var label = o.label != null ? String(o.label) : (num(clamped) + '%');
    var sublabel = o.sublabel != null ? String(o.sublabel) : '';
    var color = o.color || (clamped >= 80 ? 'var(--gold,#e4b85b)' : (clamped >= 70 ? 'var(--ok,#22c55e)' : 'var(--accent,#e4b85b)'));

    var v = window.QAIDA_VISUALS;
    if (v && typeof v.renderProgressRingSvg === 'function') {
      try {
        var r1 = v.renderProgressRingSvg(clamped, { size: size, stroke: stroke, label: label, sublabel: sublabel, color: color });
        if (isSafeHtml(r1) && r1.indexOf('<svg') !== -1) return r1;
      } catch (e) {}
      try {
        var r2 = v.renderProgressRingSvg({ pct: clamped, percent: clamped, size: size, stroke: stroke, label: label, sublabel: sublabel, color: color });
        if (isSafeHtml(r2) && r2.indexOf('<svg') !== -1) return r2;
      } catch (e2) {}
    }

    var half = size / 2;
    var r = half - stroke;
    var circ = +(2 * Math.PI * r).toFixed(2);
    var offset = +(circ * (1 - clamped / 100)).toFixed(2);
    var lblFs = size >= 110 ? 24 : 15;
    var subFs = size >= 110 ? 13 : 10;

    return '<div class="nqp-ring-box" style="width:' + size + 'px;height:' + size + 'px;">' +
      '<svg class="nqp-ring-svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + esc(label + (sublabel ? ' (' + sublabel + ')' : '')) + '">' +
        '<circle class="nqp-ring-track" cx="' + half + '" cy="' + half + '" r="' + r + '" stroke-width="' + stroke + '" fill="none" />' +
        '<circle class="nqp-ring-arc" cx="' + half + '" cy="' + half + '" r="' + r + '" stroke-width="' + stroke + '" fill="none" stroke="' + esc(color) + '" stroke-linecap="round" stroke-dasharray="' + circ + '" stroke-dashoffset="' + offset + '" style="--ring-circ:' + circ + ';--ring-off:' + offset + ';" transform="rotate(-90 ' + half + ' ' + half + ')" />' +
      '</svg>' +
      '<div class="nqp-ring-center">' +
        '<span class="nqp-ring-lbl" style="font-size:' + lblFs + 'px;">' + esc(label) + '</span>' +
        (sublabel ? '<span class="nqp-ring-sub" style="font-size:' + subFs + 'px;">' + esc(sublabel) + '</span>' : '') +
      '</div>' +
    '</div>';
  }

  function visualMilestoneBadges(stateObj, currentLang) {
    var l = currentLang || lang();
    var v = window.QAIDA_VISUALS;
    if (v && typeof v.renderMilestoneBadges === 'function') {
      try {
        var ext = v.renderMilestoneBadges(stateObj, l);
        if (isSafeHtml(ext)) return ext;
      } catch (e) {}
    }

    var done = getCompletedIds();
    var xp = Number((stateObj && stateObj.xp) || 0);
    var has12 = done.indexOf(1) !== -1 && done.indexOf(2) !== -1;
    var hasStage1 = [1, 2, 3, 4, 5, 6].every(function (id) { return done.indexOf(id) !== -1; });

    var badges = [
      {
        unlocked: done.length >= 1 || xp >= 10,
        ic: 'footprint',
        ur: 'پہلا قدم', ro: 'Pehla Qadam', en: 'First Step'
      },
      {
        unlocked: has12,
        ic: 'abc',
        ur: 'حروف شناس', ro: 'Huroof Shinas', en: 'Letter Master'
      },
      {
        unlocked: hasStage1,
        ic: 'menu_book',
        ur: 'روانیِ حرکات', ro: 'Rawani-e-Harakat', en: 'Vowel Fluent'
      },
      {
        unlocked: done.length >= 15,
        ic: 'auto_awesome',
        ur: 'محافظِ تجوید', ro: 'Muhafiz-e-Tajweed', en: 'Tajweed Guardian'
      },
      {
        unlocked: done.length >= 29,
        ic: 'workspace_premium',
        ur: 'سندِ تکمیل', ro: 'Sanad-e-Takmeel', en: 'Qaida Graduate'
      }
    ];

    return '<div class="nqp-milestone-ribbon" role="list" aria-label="' + esc(T('اعزازی تمغے', 'Heritage Milestones', 'Aizazi Tamghe')) + '">' +
      badges.map(function (b) {
        var fill = b.unlocked ? 'var(--gold,#e4b85b)' : 'none';
        var stroke = b.unlocked ? 'var(--gold,#c9a14a)' : 'var(--border,rgba(138,93,11,0.38))';
        var innerFill = b.unlocked ? 'var(--accent,#0b5545)' : 'var(--surface-2,rgba(255,255,255,0.06))';
        return '<div class="nqp-ms-badge' + (b.unlocked ? ' unlocked' : '') + '" role="listitem">' +
          '<svg class="nqp-ms-seal" width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">' +
            '<polygon points="16,2 20,7 26,6 25,12 30,16 25,20 26,26 20,25 16,30 12,25 6,26 7,20 2,16 7,12 6,6 12,7" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.6" />' +
            '<circle cx="16" cy="16" r="8" fill="' + innerFill + '" />' +
            (b.unlocked
              ? '<path d="M12.5 16.2 L15 18.7 L19.8 13.6" fill="none" stroke="#fff8e1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />'
              : '<circle cx="16" cy="16" r="2.2" fill="' + stroke + '" />') +
          '</svg>' +
          '<span class="nqp-ms-lbl">' + L(b.ur, b.en, b.ro) + '</span>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function visualAudioEqSvg(isPlaying) {
    var v = window.QAIDA_VISUALS;
    if (v && typeof v.renderAudioEqSvg === 'function') {
      try {
        var ext = v.renderAudioEqSvg(!!isPlaying);
        if (isSafeHtml(ext) && ext.indexOf('<svg') !== -1) return ext;
      } catch (e) {}
    }
    return '<svg class="nqp-eq-svg' + (isPlaying ? ' is-playing' : '') + '" width="20" height="16" viewBox="0 0 20 16" aria-hidden="true">' +
      '<rect class="nqp-eq-bar nqp-eq-b1" x="1" y="2" width="2.4" height="12" rx="1.2" fill="currentColor" />' +
      '<rect class="nqp-eq-bar nqp-eq-b2" x="5" y="2" width="2.4" height="12" rx="1.2" fill="currentColor" />' +
      '<rect class="nqp-eq-bar nqp-eq-b3" x="9" y="2" width="2.4" height="12" rx="1.2" fill="currentColor" />' +
      '<rect class="nqp-eq-bar nqp-eq-b4" x="13" y="2" width="2.4" height="12" rx="1.2" fill="currentColor" />' +
      '<rect class="nqp-eq-bar nqp-eq-b5" x="17" y="2" width="2.4" height="12" rx="1.2" fill="currentColor" />' +
    '</svg>';
  }

  function visualDotAnatomySvg(letter) {
    var ch = String(letter || '').trim();
    if (!ch) return '';
    var v = window.QAIDA_VISUALS;
    if (v && typeof v.renderDotAnatomySvg === 'function') {
      try {
        var ext = v.renderDotAnatomySvg(ch, lang());
        if (isSafeHtml(ext)) return ext;
      } catch (e) {}
    }

    var lm = getLetterMeta(ch);
    var dots = lm && typeof lm.dots === 'number' ? lm.dots : 0;
    var dotPos = (lm && lm.dotPos) || 'none';
    var rightOnly = !!RIGHT_ONLY_CONNECTORS[ch];
    var rasm = DOTLESS_RASM_MAP[ch] || ch;

    var dotUr = dots === 0 ? 'بے نقطہ' : (num(dots) + ' ' + (dotPos === 'below' ? 'نیچے' : (dotPos === 'inside' ? 'اندر' : 'اوپر')));
    var dotRo = dots === 0 ? 'Be-nuqta (0)' : (dots + ' ' + (dotPos === 'below' ? 'neeche' : (dotPos === 'inside' ? 'andar' : 'oopar')));
    var dotEn = dots === 0 ? '0 dots' : (dots + (dots === 1 ? ' dot ' : ' dots ') + (dotPos === 'below' ? 'below' : (dotPos === 'inside' ? 'inside' : 'above')));

    var connUr = rightOnly ? 'صرف دائیں ملتا ہے' : 'دونوں طرف ملتا ہے';
    var connRo = rightOnly ? 'Sirf daayein milta hai' : 'Dono taraf milta hai';
    var connEn = rightOnly ? 'Connects right only' : 'Dual connector';

    // Schematic SVG: connector arms + dot cluster indicator
    var dotCy = dotPos === 'below' ? 38 : (dotPos === 'inside' ? 24 : 10);
    var dotsSvg = '';
    if (dots === 1) {
      dotsSvg = '<circle cx="48" cy="' + dotCy + '" r="3.4" fill="var(--gold,#e4b85b)" />';
    } else if (dots === 2) {
      dotsSvg = '<circle cx="43" cy="' + dotCy + '" r="3.2" fill="var(--gold,#e4b85b)" /><circle cx="53" cy="' + dotCy + '" r="3.2" fill="var(--gold,#e4b85b)" />';
    } else if (dots === 3) {
      dotsSvg = '<circle cx="43" cy="' + (dotCy + 2) + '" r="3" fill="var(--gold,#e4b85b)" /><circle cx="53" cy="' + (dotCy + 2) + '" r="3" fill="var(--gold,#e4b85b)" /><circle cx="48" cy="' + (dotCy - 3.5) + '" r="3" fill="var(--gold,#e4b85b)" />';
    }

    var leftArm = rightOnly
      ? '<line x1="10" y1="24" x2="26" y2="24" stroke="var(--muted,#93b3ac)" stroke-width="2" stroke-dasharray="3 3" opacity="0.55" /><circle cx="10" cy="24" r="3" fill="var(--err,#f43f5e)" />'
      : '<line x1="8" y1="24" x2="28" y2="24" stroke="var(--ok,#22c55e)" stroke-width="3" stroke-linecap="round" /><polygon points="8,24 14,20 14,28" fill="var(--ok,#22c55e)" />';
    var rightArm = '<line x1="68" y1="24" x2="88" y2="24" stroke="var(--ok,#22c55e)" stroke-width="3" stroke-linecap="round" /><circle cx="88" cy="24" r="3" fill="var(--ok,#22c55e)" />';

    return '<div class="nqp-dot-anatomy">' +
      '<div class="nqp-da-glyph">' +
        '<span class="nqp-ar" lang="ar" dir="rtl">' + esc(ch) + '</span>' +
      '</div>' +
      '<div class="nqp-da-schematic">' +
        '<svg width="96" height="48" viewBox="0 0 96 48" aria-hidden="true">' +
          leftArm + rightArm +
          '<rect x="30" y="14" width="36" height="20" rx="8" fill="var(--surface-2,rgba(255,255,255,0.08))" stroke="var(--accent,#e4b85b)" stroke-width="1.6" />' +
          dotsSvg +
        '</svg>' +
        '<div class="nqp-da-meta">' +
          '<span class="nqp-da-tag">' + L('اصل شکل:', 'Base:', 'Asl:') + ' <bdi class="nqp-ar" lang="ar" dir="rtl" style="font-size:20px;line-height:1.2;">' + esc(rasm) + '</bdi></span>' +
          '<span class="nqp-da-tag">' + L(dotUr, dotEn, dotRo) + '</span>' +
          '<span class="nqp-da-tag ' + (rightOnly ? 'is-stop' : 'is-dual') + '">' + L(connUr, connEn, connRo) + '</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function visualVoiceWaveformSvg(barCount) {
    var count = Number(barCount) || 24;
    var v = window.QAIDA_VISUALS;
    if (v && typeof v.renderVoiceWaveformSvg === 'function') {
      try {
        var ext = v.renderVoiceWaveformSvg(count);
        if (isSafeHtml(ext) && ext.indexOf('<svg') !== -1 && ext.indexOf('<rect') !== -1) return ext;
      } catch (e) {}
    }

    var w = 264;
    var h = 52;
    var barW = 5;
    var gap = 5;
    var totalW = count * barW + (count - 1) * gap;
    var startX = Math.round((w - totalW) / 2);
    var rects = '';
    for (var i = 0; i < count; i++) {
      var x = startX + i * (barW + gap);
      var distCenter = Math.abs(i - (count - 1) / 2) / ((count - 1) / 2);
      var restScale = (0.14 + (1 - distCenter) * 0.14).toFixed(3);
      rects += '<rect data-bar="1" class="nqp-wf-bar" x="' + x + '" y="6" width="' + barW + '" height="40" rx="2.5" style="transform:scaleY(' + restScale + ');" />';
    }
    return '<svg class="nqp-voice-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true">' +
      '<rect data-bg="1" class="nqp-voice-capsule" x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" rx="25" />' +
      rects +
    '</svg>';
  }

  function renderComboPill(streak) {
    if (!streak || streak < 2) return '';
    var tier = streak >= 8 ? 'tier-max' : (streak >= 5 ? 'tier-hot' : (streak >= 3 ? 'tier-warm' : 'tier-start'));
    var mult = num(streak) + (lang() === 'ur' ? '×' : 'x');
    return '<span class="nqp-combo-pill ' + tier + '" aria-live="polite">' +
      icon('local_fire_department', 'nqp-ic-sm nqp-combo-flame') +
      '<span class="nqp-combo-num">' + esc(mult) + '</span>' +
    '</span>';
  }

  function renderFeedbackIcon(isOk) {
    if (isOk) {
      return '<svg class="nqp-fb-svg ok" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
        '<circle cx="14" cy="14" r="12" fill="var(--ok-bg,rgba(34,197,94,0.18))" stroke="var(--ok,#22c55e)" stroke-width="2" />' +
        '<path class="nqp-check-path" d="M8.5 14.5 L12.3 18.2 L19.8 10.4" fill="none" stroke="var(--ok,#22c55e)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />' +
      '</svg>';
    }
    return '<svg class="nqp-fb-svg err" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
      '<circle cx="14" cy="14" r="12" fill="var(--err-bg,rgba(244,63,94,0.18))" stroke="var(--err,#f43f5e)" stroke-width="2" />' +
      '<path d="M10 10 L18 18 M18 10 L10 18" fill="none" stroke="var(--err,#f43f5e)" stroke-width="2.5" stroke-linecap="round" />' +
    '</svg>';
  }

  var _eqTimer = null;
  var _eqActiveBtn = null;
  function clearEqActive() {
    if (_eqTimer) { clearTimeout(_eqTimer); _eqTimer = null; }
    if (_eqActiveBtn) {
      _eqActiveBtn.classList.remove('is-playing');
      var svg = _eqActiveBtn.querySelector('.qv-eq-svg, .nqp-eq-svg');
      if (svg) svg.classList.remove('is-playing');
      _eqActiveBtn = null;
    }
  }

  function playWithEq(btnEl, ar, opts) {
    clearEqActive();
    if (btnEl) {
      _eqActiveBtn = btnEl;
      btnEl.classList.add('is-playing');
      var svg = btnEl.querySelector('.qv-eq-svg, .nqp-eq-svg');
      if (svg) svg.classList.add('is-playing');
    }
    var merged = Object.assign({}, opts || {});
    var origEnd = merged.onEnd;
    merged.onEnd = function () {
      clearEqActive();
      if (typeof origEnd === 'function') {
        try { origEnd(); } catch (e) {}
      }
    };
    _eqTimer = setTimeout(clearEqActive, 2600);
    return speak(ar, merged);
  }

  function getCurrentActiveTakhtiId() {
    var st = getState();
    var cand = Number(st.activeTakhti || st.lastTakhti || st.currentTakhti || 0);
    if (cand >= 1 && cand <= 29) return cand;
    var done = getCompletedIds();
    for (var i = 1; i <= 29; i++) {
      if (done.indexOf(i) === -1) return i;
    }
    return 29;
  }

  function getBestPctForPrefixes(prefixes) {
    var st = getState();
    var qb = st.quizBest;
    if (!qb || typeof qb !== 'object') return null;
    var best = null;
    var keys = Object.keys(qb);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      for (var p = 0; p < prefixes.length; p++) {
        if (k === prefixes[p] || k.indexOf(prefixes[p] + '_') === 0) {
          var rec = qb[k];
          var val = rec && typeof rec.pct === 'number' ? rec.pct : null;
          if (val != null && (best === null || val > best)) best = val;
        }
      }
    }
    return best;
  }

  /* ========================================================================
     3. THEME-AWARE STYLESHEET (STRICT SINGLE LANGUAGE, ALQURAN NEO + NASTALEEQ)
     ======================================================================== */
  function injectStyles() {
    if (document.getElementById('nq-practice-styles')) return;
    var css = [
      '.nqp-root{max-width:980px;margin:0 auto;padding:12px 14px 36px;color:var(--text,#f3f7f5);overflow-x:hidden;box-sizing:border-box;}',
      '.nqp-root *,.nqp-modal *,.nqp-root *::before,.nqp-root *::after{box-sizing:border-box;}',
      '.nqp-ar{font-family:"AlQuran Neo v5x1",serif !important;direction:rtl;unicode-bidi:isolate;letter-spacing:0 !important;font-feature-settings:"kern" 1,"liga" 1,"mark" 1,"mkmk" 1;line-height:1.85;color:var(--arabic,var(--text,#fffcf0));font-weight:400;}',
      '.nqp-ar-inline{font-family:"AlQuran Neo v5x1",serif !important;direction:rtl;unicode-bidi:isolate;letter-spacing:0 !important;font-feature-settings:"kern" 1,"liga" 1,"mark" 1,"mkmk" 1;font-size:1.22em;line-height:1.5;font-weight:400;}',
      '.nqp-ur{font-family:"Jameel Noori Nastaleeq",serif !important;font-weight:normal !important;direction:rtl;unicode-bidi:isolate;font-size:calc(var(--ur-fs,18px) * var(--ur-scale,1.08));line-height:2.08;color:var(--urdu,var(--text,#f0ebe0));}',
      '.nqp-ro,.nqp-en{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;direction:ltr;unicode-bidi:isolate;font-size:var(--en-fs,15.5px);line-height:1.52;color:var(--english,var(--text,#d4e4df));}',
      '.nqp-muted .nqp-ur{font-size:calc(var(--ur-fs,16px) * var(--ur-scale,1.08));line-height:1.96;color:var(--muted,#93b3ac);}',
      '.nqp-muted .nqp-ro,.nqp-muted .nqp-en{font-size:13.5px;line-height:1.45;color:var(--muted,#93b3ac);}',
      '.nqp-ic{font-family:"Material Symbols Rounded",sans-serif;font-size:22px;line-height:1;display:inline-flex;align-items:center;justify-content:center;direction:ltr;user-select:none;flex-shrink:0;}',
      '.nqp-ic-lg{font-size:28px;}.nqp-ic-sm{font-size:18px;}',

      /* Animated SVG Progress Ring */
      '.nqp-ring-box{position:relative;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.nqp-ring-svg{display:block;}',
      '.nqp-ring-track{stroke:var(--surface-2,rgba(255,255,255,0.12));}',
      '.nqp-ring-arc{animation:nqp-ring-fill .75s cubic-bezier(.22,1,.36,1) both;}',
      '.nqp-ring-center{position:absolute;top:0;right:0;bottom:0;left:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.1;pointer-events:none;}',
      '.nqp-ring-lbl{font-weight:800;color:var(--text,#f3f7f5);}',
      '.nqp-ring-sub{font-weight:700;color:var(--muted,#93b3ac);margin-top:2px;}',

      /* Guided Hub Mastery Header */
      '.nqp-hub-top{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;background:var(--card,rgba(14,36,34,0.92));border:1px solid var(--border,rgba(228,184,91,0.22));border-radius:var(--radius-lg,18px);padding:12px 14px;margin-bottom:14px;box-shadow:var(--shadow,0 4px 16px rgba(0,0,0,0.14));}',
      '.nqp-hub-mastery{display:flex;align-items:center;gap:12px;min-width:0;}',
      '.nqp-hub-mastery-meta{display:flex;flex-direction:column;gap:2px;min-width:0;}',
      '.nqp-hub-mastery-title .nqp-ur{font-size:calc(var(--ur-fs,18px) * 1.18);font-weight:normal;line-height:1.95;color:var(--text,#f3f7f5);}',
      '.nqp-hub-mastery-title .nqp-ro,.nqp-hub-mastery-title .nqp-en{font-size:15px;font-weight:700;color:var(--text,#f3f7f5);}',
      '.nqp-hub-pills{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.nqp-hub-pill{display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:6px 12px;border-radius:999px;background:var(--surface-2,rgba(255,255,255,0.06));border:1px solid var(--border,rgba(228,184,91,0.22));color:var(--text,#f3f7f5);font-weight:700;font-size:13.5px;}',
      '.nqp-hub-pill-val{font-weight:800;color:var(--accent,#e4b85b);}',
      '.nqp-hub-pill-btn{cursor:pointer;transition:transform .16s ease,border-color .16s ease;touch-action:manipulation;}',
      '.nqp-hub-pill-btn:hover,.nqp-hub-pill-btn:focus-visible{transform:translateY(-1px);border-color:var(--accent,#e4b85b);outline:none;}',
      '.nqp-hub-pill.is-warn{background:var(--warn-bg,rgba(245,158,11,0.14));border-color:rgba(245,158,11,0.38);color:var(--warn,#f59e0b);}',
      '.nqp-hub-pill.is-warn .nqp-hub-pill-val{color:var(--warn,#f59e0b);}',
      '.nqp-hub-pill.is-ok{background:var(--ok-bg,rgba(34,197,94,0.14));border-color:var(--ok-border,rgba(34,197,94,0.38));color:var(--ok,#22c55e);}',
      '.nqp-hub-pill.is-ok .nqp-hub-pill-val{color:var(--ok,#22c55e);}',

      /* Hero 5-Min Smart Daily Drill Card */
      '.nqp-daily-hero{position:relative;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;background:var(--hero-bg,linear-gradient(135deg,#0d3229 0%,#12463a 60%,#1c4c3f 100%));border:1.5px solid var(--hero-border,rgba(228,184,91,0.36));border-radius:var(--radius-xl,22px);padding:16px 18px;margin-bottom:14px;box-shadow:var(--shadow,0 10px 26px rgba(0,0,0,0.18));color:var(--hero-text,#f6f9f7);overflow:hidden;}',
      '.nqp-daily-left{display:flex;align-items:flex-start;gap:13px;flex:1 1 260px;min-width:0;}',
      '.nqp-daily-ic{width:48px;height:48px;border-radius:16px;display:inline-flex;align-items:center;justify-content:center;background:var(--hero-kicker-bg,rgba(228,184,91,0.16));border:1px solid var(--hero-kicker-border,rgba(228,184,91,0.34));color:var(--hero-accent,var(--accent,#e4b85b));flex-shrink:0;}',
      '.nqp-daily-body{display:flex;flex-direction:column;gap:4px;min-width:0;}',
      '.nqp-daily-kicker{display:inline-flex;align-items:center;gap:5px;width:fit-content;padding:2px 10px;border-radius:999px;background:var(--hero-kicker-bg,rgba(228,184,91,0.16));border:1px solid var(--hero-kicker-border,rgba(228,184,91,0.32));color:var(--hero-kicker-text,var(--accent,#e4b85b));font-size:12px;font-weight:700;}',
      '.nqp-daily-kicker .nqp-ur{font-size:calc(var(--ur-fs,15px) * 1.02);line-height:1.7;color:inherit;}',
      '.nqp-daily-kicker .nqp-ro,.nqp-daily-kicker .nqp-en{font-size:12px;font-weight:700;color:inherit;}',
      '.nqp-daily-title .nqp-ur{font-size:calc(var(--ur-fs,18px) * 1.28);font-weight:normal;line-height:1.95;color:var(--hero-text,#fffcf0);}',
      '.nqp-daily-title .nqp-ro,.nqp-daily-title .nqp-en{font-size:17px;font-weight:800;color:var(--hero-text,#fffcf0);line-height:1.35;}',
      '.nqp-daily-sub .nqp-ur{font-size:calc(var(--ur-fs,16px) * 1.04);line-height:1.95;color:var(--hero-sub,var(--muted,#c5d8d2));}',
      '.nqp-daily-sub .nqp-ro,.nqp-daily-sub .nqp-en{font-size:13.5px;color:var(--hero-sub,var(--muted,#c5d8d2));line-height:1.45;}',
      '.nqp-daily-cta{min-height:48px;padding:10px 18px;border-radius:14px;border:1px solid transparent;border-bottom:4px solid rgba(0,0,0,0.24);background:var(--hero-cta-bg,var(--accent,#e4b85b));color:var(--hero-cta-text,var(--accent-text,#061413));font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;flex-shrink:0;transition:transform .12s ease,border-bottom-width .12s ease;touch-action:manipulation;}',
      '.nqp-daily-cta .nqp-ur,.nqp-daily-cta .nqp-ro,.nqp-daily-cta .nqp-en{color:var(--hero-cta-text,var(--accent-text,#061413)) !important;}',
      '.nqp-daily-cta:active{transform:translateY(2px);border-bottom-width:2px;}',

      /* Heritage Milestone Badges Ribbon */
      '.nqp-milestones-wrap{margin-bottom:14px;}',
      '.nqp-milestone-ribbon{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 6px;scrollbar-width:thin;}',
      '.nqp-ms-badge{display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border-radius:999px;background:var(--card,rgba(14,36,34,0.88));border:1px dashed var(--border,rgba(228,184,91,0.28));opacity:0.68;flex-shrink:0;transition:border-color .2s ease,opacity .2s ease;}',
      '.nqp-ms-badge.unlocked{border-style:solid;border-color:var(--gold,#c9a14a);background:rgba(var(--gold-rgb,201,161,74),0.12);opacity:1;}',
      '.nqp-ms-seal{flex-shrink:0;}',
      '.nqp-ms-lbl .nqp-ur{font-size:calc(var(--ur-fs,15px) * 1.02);line-height:1.75;color:var(--text,#f3f7f5);}',
      '.nqp-ms-lbl .nqp-ro,.nqp-ms-lbl .nqp-en{font-size:12.5px;font-weight:700;color:var(--text,#f3f7f5);}',

      /* Clean 2-Pill Hub Switcher */
      '.nqp-hub-switcher{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:5px;border-radius:16px;background:var(--surface-2,rgba(255,255,255,0.06));border:1px solid var(--border,rgba(228,184,91,0.22));margin-bottom:14px;}',
      '.nqp-hub-tab{min-width:0;min-height:46px;padding:8px 10px;border-radius:12px;border:1px solid transparent;background:transparent;color:var(--text,#f3f7f5);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;font-weight:700;overflow:hidden;text-align:center;transition:background-color .18s ease,color .18s ease,border-color .18s ease;touch-action:manipulation;}',
      '.nqp-hub-tab .nqp-ro,.nqp-hub-tab .nqp-en{font-size:13.5px;line-height:1.25;}',
      '.nqp-hub-tab.active{background:var(--accent,#e4b85b);color:var(--accent-text,#061413);box-shadow:0 3px 10px rgba(0,0,0,0.14);}',
      '.nqp-hub-tab.active .nqp-ur,.nqp-hub-tab.active .nqp-ro,.nqp-hub-tab.active .nqp-en{color:var(--accent-text,#061413) !important;}',
      '.nqp-hub-count{font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;background:rgba(0,0,0,0.14);color:inherit;flex-shrink:0;}',

      /* Scope Bar & Inputs (Latin default; Nastaleeq ONLY in html[data-lang="ur"]) */
      '.nqp-scope-bar{background:var(--card,rgba(14,36,34,0.92));border:1px solid var(--border,rgba(228,184,91,0.2));border-radius:var(--radius-lg,18px);padding:10px 14px;margin-bottom:14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;min-width:0;max-width:100%;overflow:hidden;}',
      '.nqp-pills{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0;max-width:100%;}',
      '.nqp-pill{min-height:44px;padding:6px 14px;border-radius:999px;border:1px solid var(--border,rgba(228,184,91,0.22));background:var(--surface-2,rgba(255,255,255,0.04));color:var(--text,#f3f7f5);cursor:pointer;display:inline-flex;align-items:center;gap:7px;max-width:100%;transition:all .18s ease;touch-action:manipulation;}',
      '.nqp-pill .nqp-ro,.nqp-pill .nqp-en,.nqp-btn .nqp-ro,.nqp-btn .nqp-en,.nqp-hub-pill .nqp-ro,.nqp-hub-pill .nqp-en{font-size:inherit;line-height:1.3;}',
      '.nqp-pill:hover{border-color:var(--accent,#e4b85b);}',
      '.nqp-pill.active{background:var(--accent,#e4b85b);color:var(--accent-text,#061413);border-color:var(--accent,#e4b85b);font-weight:700;}',
      '.nqp-pill.active .nqp-ur,.nqp-pill.active .nqp-ro,.nqp-pill.active .nqp-en{color:var(--accent-text,#061413) !important;}',
      '.nqp-select{min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid var(--border,rgba(228,184,91,0.25));background:var(--surface-solid,var(--card,#0e2422));color:var(--text,#f3f7f5);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.4;direction:ltr;min-width:0;width:100%;max-width:100%;flex:1 1 200px;cursor:pointer;}',
      'html[data-lang="ur"] .nqp-select{font-family:"Jameel Noori Nastaleeq",serif;font-size:18px;line-height:1.7;direction:rtl;}',
      '.nqp-select:focus-visible{outline:2px solid var(--accent,#e4b85b);outline-offset:2px;}',

      /* Section Headings & Hub Cards (Jameel Noori Nastaleeq strictly font-weight: normal) */
      '.nqp-sec-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:18px 0 10px;}',
      '.nqp-sec-title{display:flex;align-items:center;gap:8px;margin:0;}',
      '.nqp-sec-title .nqp-ur{font-size:calc(var(--ur-fs,18px) * 1.32);font-weight:normal;color:var(--accent,#e4b85b);}',
      '.nqp-sec-title .nqp-ro,.nqp-sec-title .nqp-en{font-size:18px;font-weight:700;color:var(--accent,#e4b85b);}',
      '.nqp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,275px),1fr));gap:14px;}',
      '.nqp-card{position:relative;background:var(--card,rgba(14,36,34,0.92));border:1px solid var(--border,rgba(228,184,91,0.22));border-bottom-width:3px;border-radius:var(--radius-lg,18px);padding:16px;text-align:start;cursor:pointer;display:flex;flex-direction:column;gap:10px;color:inherit;box-shadow:var(--shadow,0 6px 20px rgba(0,0,0,0.16));transition:transform .16s ease,border-color .18s ease,box-shadow .18s ease;touch-action:manipulation;min-height:140px;}',
      '.nqp-card:hover,.nqp-card:focus-visible{transform:translateY(-2px);border-color:var(--accent,#e4b85b);box-shadow:0 12px 26px rgba(0,0,0,0.22);outline:none;}',
      '.nqp-card:active{transform:translateY(1px);}',
      '.nqp-card-top{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.nqp-card-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;}',
      '.nqp-badge-ic{width:46px;height:46px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;background:rgba(var(--accent-rgb,228,184,91),0.14);color:var(--accent,#e4b85b);border:1px solid rgba(var(--accent-rgb,228,184,91),0.28);flex-shrink:0;}',
      '.nqp-badge-ic.teal{background:rgba(45,212,191,0.14);color:#2dd4bf;border-color:rgba(45,212,191,0.3);}',
      '.nqp-badge-ic.emerald{background:rgba(16,185,129,0.14);color:#10b981;border-color:rgba(16,185,129,0.3);}',
      '.nqp-badge-ic.amber{background:rgba(245,158,11,0.15);color:#f59e0b;border-color:rgba(245,158,11,0.32);}',
      '.nqp-badge-ic.rose{background:rgba(244,63,94,0.14);color:#fb7185;border-color:rgba(244,63,94,0.3);}',
      '.nqp-badge-ic.indigo{background:rgba(129,140,248,0.16);color:#818cf8;border-color:rgba(129,140,248,0.32);}',
      '.nqp-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;font-size:12.5px;font-weight:700;background:rgba(var(--accent-rgb,228,184,91),0.14);color:var(--accent,#e4b85b);border:1px solid rgba(var(--accent-rgb,228,184,91),0.28);}',
      '.nqp-chip .nqp-ur{font-size:calc(var(--ur-fs,15px) * 1.04);line-height:1.8;color:inherit;}',
      '.nqp-chip .nqp-ro,.nqp-chip .nqp-en{font-size:12.5px;line-height:1.3;color:inherit;font-weight:700;}',
      '.nqp-chip.warn{background:var(--warn-bg,rgba(245,158,11,0.16));color:var(--warn,#f59e0b);border-color:rgba(245,158,11,0.36);}',
      '.nqp-chip.ok{background:var(--ok-bg,rgba(34,197,94,0.15));color:var(--ok,#22c55e);border-color:var(--ok-border,rgba(34,197,94,0.36));}',
      '.nqp-card-title .nqp-ur{font-size:calc(var(--ur-fs,18px) * 1.24);font-weight:normal;line-height:2.0;}',
      '.nqp-card-title .nqp-ro,.nqp-card-title .nqp-en{font-size:16px;font-weight:700;}',
      '.nqp-card-desc .nqp-ur{font-size:calc(var(--ur-fs,16px) * 1.04);line-height:1.98;color:var(--muted,#93b3ac);}',
      '.nqp-card-desc .nqp-ro,.nqp-card-desc .nqp-en{font-size:13.5px;color:var(--muted,#93b3ac);}',

      /* Subview Header, Combo Flame Pill & Progress Bar with Sheen */
      '.nqp-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;}',
      '.nqp-combo-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 11px;border-radius:999px;font-size:13px;font-weight:800;border:1.5px solid transparent;animation:nqp-combo-pop .32s cubic-bezier(.34,1.5,.64,1);}',
      '.nqp-combo-pill.tier-start{background:var(--ok-bg,rgba(34,197,94,0.15));color:var(--ok,#22c55e);border-color:var(--ok-border,rgba(34,197,94,0.4));}',
      '.nqp-combo-pill.tier-warm{background:rgba(245,158,11,0.16);color:#d97706;border-color:rgba(245,158,11,0.45);}',
      '.nqp-combo-pill.tier-hot{background:linear-gradient(135deg,rgba(249,115,22,0.22),rgba(234,88,12,0.18));color:#ea580c;border-color:rgba(249,115,22,0.55);}',
      '.nqp-combo-pill.tier-max{background:linear-gradient(135deg,#f59e0b,#eab308);color:#1c1404;border-color:#fde047;box-shadow:0 3px 12px rgba(245,158,11,0.34);}',
      '.nqp-combo-flame{color:inherit;}',

      '.nqp-btn{min-height:46px;padding:8px 16px;border-radius:12px;border:1px solid var(--border,rgba(228,184,91,0.26));border-bottom-width:3px;background:var(--card,rgba(14,36,34,0.92));color:var(--text,#f3f7f5);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;font-size:14.5px;font-weight:600;max-width:100%;text-align:center;transition:transform .12s ease,border-color .16s ease,border-bottom-width .12s ease;touch-action:manipulation;}',
      '.nqp-btn:hover:not(:disabled),.nqp-btn:focus-visible:not(:disabled){border-color:var(--accent,#e4b85b);outline:none;}',
      '.nqp-btn:active:not(:disabled){transform:translateY(2px);border-bottom-width:1px;}',
      '.nqp-btn:disabled{opacity:.45;cursor:not-allowed;}',
      '.nqp-btn-primary{background:var(--accent,#e4b85b);color:var(--accent-text,#061413);border-color:var(--accent,#e4b85b);border-bottom-color:rgba(0,0,0,0.24);font-weight:700;}',
      '.nqp-btn-primary .nqp-ur,.nqp-btn-primary .nqp-ro,.nqp-btn-primary .nqp-en{color:var(--accent-text,#061413) !important;}',
      '.nqp-btn-ok{background:var(--ok-bg,rgba(34,197,94,0.15));border-color:var(--ok-border,rgba(34,197,94,0.45));color:var(--ok,#22c55e);}',
      '.nqp-btn-ok .nqp-ur,.nqp-btn-ok .nqp-ro,.nqp-btn-ok .nqp-en{color:var(--ok,#22c55e) !important;}',
      '.nqp-btn-err{background:var(--err-bg,rgba(244,63,94,0.14));border-color:var(--err-border,rgba(244,63,94,0.45));color:var(--err,#f43f5e);}',
      '.nqp-btn-err .nqp-ur,.nqp-btn-err .nqp-ro,.nqp-btn-err .nqp-en{color:var(--err,#f43f5e) !important;}',
      '.nqp-btn-sm{min-height:44px;padding:6px 12px;font-size:14px;}',

      '.nqp-prog-wrap{position:relative;height:10px;border-radius:999px;background:var(--surface-2,rgba(255,255,255,0.1));overflow:hidden;margin-bottom:16px;}',
      '.nqp-prog-fill{position:relative;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--accent-2,#2dd4bf),var(--accent,#e4b85b));transition:width .32s cubic-bezier(.22,1,.36,1);overflow:hidden;}',
      '.nqp-prog-fill::after{content:"";position:absolute;top:0;right:0;bottom:0;left:0;background:linear-gradient(110deg,transparent 15%,rgba(255,255,255,0.42) 50%,transparent 85%);transform:translateX(-100%);animation:nqp-sheen 2.4s ease-in-out infinite;}',

      /* Compact 5-Bar Audio Equalizer */
      '.nqp-eq-svg{display:inline-block;flex-shrink:0;vertical-align:middle;}',
      '.nqp-eq-bar{transform-box:fill-box;transform-origin:center;opacity:0.88;}',
      '.nqp-eq-b1{transform:scaleY(0.35);}.nqp-eq-b2{transform:scaleY(0.68);}.nqp-eq-b3{transform:scaleY(0.95);}.nqp-eq-b4{transform:scaleY(0.62);}.nqp-eq-b5{transform:scaleY(0.38);}',
      '.is-playing .nqp-eq-b1{animation:nqp-eq-bounce .68s ease-in-out infinite alternate;}',
      '.is-playing .nqp-eq-b2{animation:nqp-eq-bounce .54s ease-in-out .12s infinite alternate;}',
      '.is-playing .nqp-eq-b3{animation:nqp-eq-bounce .62s ease-in-out .05s infinite alternate;}',
      '.is-playing .nqp-eq-b4{animation:nqp-eq-bounce .50s ease-in-out .18s infinite alternate;}',
      '.is-playing .nqp-eq-b5{animation:nqp-eq-bounce .64s ease-in-out .09s infinite alternate;}',

      /* Stage Panel */
      '.nqp-stage{background:var(--card,rgba(14,36,34,0.94));border:1px solid var(--border,rgba(228,184,91,0.22));border-radius:var(--radius-xl,22px);padding:20px 18px;box-shadow:var(--shadow,0 10px 30px rgba(0,0,0,0.22));}',
      '.nqp-prompt-box{text-align:center;padding:10px 8px 16px;display:flex;flex-direction:column;align-items:center;gap:12px;}',
      '.nqp-hero-ar{font-family:"AlQuran Neo v5x1",serif !important;direction:rtl;unicode-bidi:isolate;letter-spacing:0 !important;font-feature-settings:"kern" 1,"liga" 1,"mark" 1,"mkmk" 1;font-weight:400;color:var(--arabic,var(--text,#fffcf0));font-size:clamp(42px,9vw,68px);line-height:1.7;padding:10px 22px;border-radius:18px;background:var(--surface-2,rgba(255,255,255,0.04));border:1px solid var(--border,rgba(228,184,91,0.2));min-width:140px;display:inline-flex;align-items:center;justify-content:center;text-align:center;max-width:100%;word-break:break-word;}',
      '.nqp-hero-ar.long{font-size:clamp(28px,5.8vw,44px);}',
      '.nqp-audio-bar{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;}',

      /* Quiz Options Grid (Duolingo Tactile 3D Pressed-Lip Cards) */
      '.nqp-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:8px;}',
      '.nqp-opts-1{grid-template-columns:1fr;}',
      '.nqp-opt{min-height:84px;padding:14px 16px;border-radius:16px;border:2px solid var(--border,rgba(228,184,91,0.26));border-bottom-width:4px;background:var(--surface-2,rgba(255,255,255,0.05));color:var(--text,#f3f7f5);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:4px;transition:transform .12s ease,border-color .16s ease,border-bottom-width .12s ease,background-color .16s ease;touch-action:manipulation;}',
      '.nqp-opt:hover:not(:disabled){border-color:var(--accent,#e4b85b);}',
      '.nqp-opt:active:not(:disabled){transform:translateY(2px);border-bottom-width:2px;}',
      '.nqp-opt:disabled{cursor:default;}',
      '.nqp-opt .nqp-ar{font-size:clamp(32px,6.5vw,48px);line-height:1.65;}',
      '.nqp-opt.ar-long .nqp-ar{font-size:clamp(22px,4.5vw,32px);}',
      '.nqp-opt.is-correct{border-color:var(--ok,#22c55e) !important;background:var(--ok-bg,rgba(34,197,94,0.16)) !important;animation:nqp-pop .32s ease;}',
      '.nqp-opt.is-wrong{border-color:var(--err,#f43f5e) !important;background:var(--err-bg,rgba(244,63,94,0.16)) !important;animation:nqp-shake .35s ease;}',

      /* Feedback Banner with Animated Checkmark & Shake-X SVG */
      '.nqp-fb{margin-top:16px;padding:14px 16px;border-radius:16px;border:1.5px solid var(--border,rgba(228,184,91,0.22));background:var(--surface-2,rgba(255,255,255,0.04));display:flex;flex-direction:column;gap:10px;animation:nqp-fade .24s ease;}',
      '.nqp-fb.ok{border-color:var(--ok-border,rgba(34,197,94,0.48));background:var(--ok-bg,rgba(34,197,94,0.12));}',
      '.nqp-fb.err{border-color:var(--err-border,rgba(244,63,94,0.48));background:var(--err-bg,rgba(244,63,94,0.12));}',
      '.nqp-fb-head{display:flex;align-items:center;gap:10px;}',
      '.nqp-fb-svg{flex-shrink:0;}',
      '.nqp-fb-svg.err{animation:nqp-shake .38s ease;}',
      '.nqp-check-path{stroke-dasharray:26;stroke-dashoffset:26;animation:nqp-check-draw .36s cubic-bezier(.22,1,.36,1) .06s forwards;}',
      '.nqp-fb-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;margin-top:4px;}',

      /* Visual Dot Anatomy Aid */
      '.nqp-dot-anatomy{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;background:var(--card,rgba(14,36,34,0.85));border:1px solid var(--border,rgba(228,184,91,0.22));flex-wrap:wrap;}',
      '.nqp-da-glyph{width:54px;height:54px;border-radius:12px;background:var(--surface-2,rgba(255,255,255,0.06));border:1px solid var(--border,rgba(228,184,91,0.25));display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.nqp-da-glyph .nqp-ar{font-size:36px;line-height:1.2;}',
      '.nqp-da-schematic{display:flex;align-items:center;gap:10px;flex:1 1 180px;flex-wrap:wrap;min-width:0;}',
      '.nqp-da-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
      '.nqp-da-tag{display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;background:var(--surface-2,rgba(255,255,255,0.08));color:var(--text,#f3f7f5);border:1px solid var(--border,rgba(228,184,91,0.2));}',
      '.nqp-da-tag .nqp-ur{font-size:calc(var(--ur-fs,14px) * 1.02);line-height:1.7;color:inherit;}',
      '.nqp-da-tag .nqp-ro,.nqp-da-tag .nqp-en{font-size:12px;font-weight:700;color:inherit;}',
      '.nqp-da-tag.is-dual{border-color:var(--ok-border,rgba(34,197,94,0.4));color:var(--ok,#22c55e);}',
      '.nqp-da-tag.is-stop{border-color:var(--warn-bg,rgba(245,158,11,0.4));color:var(--warn,#f59e0b);}',
      '.nqp-anatomy-strip{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;}',
      '.nqp-anatomy-wrap{display:flex;align-items:center;justify-content:center;padding:2px 0;}',

      /* Murakkabat Compound Splitter */
      '.nqp-slots{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;direction:rtl;margin:14px 0;}',
      '.nqp-slot{width:64px;height:72px;border-radius:14px;border:2px dashed var(--border,rgba(228,184,91,0.38));background:var(--surface-2,rgba(255,255,255,0.03));display:inline-flex;align-items:center;justify-content:center;transition:all .2s ease;}',
      '.nqp-slot.current{border-color:var(--accent,#e4b85b);box-shadow:0 0 0 3px rgba(var(--accent-rgb,228,184,91),0.18);}',
      '.nqp-slot.filled{border-style:solid;border-color:var(--ok,#22c55e);background:var(--ok-bg,rgba(34,197,94,0.14));animation:nqp-pop .26s ease;}',
      '.nqp-slot .nqp-ar{font-size:38px;line-height:1.4;}',
      '.nqp-tile-bank{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;direction:rtl;margin-top:16px;}',
      '.nqp-tile{min-width:60px;min-height:64px;padding:6px 14px;border-radius:14px;border:2px solid var(--border,rgba(228,184,91,0.28));border-bottom-width:4px;background:var(--surface-solid,var(--card,#122d2a));color:var(--text,#f3f7f5);cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;transition:transform .12s ease,border-color .16s ease,border-bottom-width .12s ease;touch-action:manipulation;}',
      '.nqp-tile:hover{border-color:var(--accent,#e4b85b);}',
      '.nqp-tile:active{transform:translateY(2px);border-bottom-width:2px;}',
      '.nqp-tile.hint-glow{border-color:var(--accent,#e4b85b);box-shadow:0 0 0 4px rgba(var(--accent-rgb,228,184,91),0.38);}',
      '.nqp-tile.shake{animation:nqp-shake .35s ease;border-color:var(--err,#f43f5e);}',
      '.nqp-tile .nqp-ar{font-size:34px;line-height:1.25;}',
      '.nqp-clue-strip{display:flex;gap:6px;direction:rtl;align-items:center;justify-content:center;}',
      '.nqp-clue-dot{width:14px;height:14px;border-radius:4px;border:1.5px solid var(--accent,#e4b85b);}',
      '.nqp-clue-dot.striped{background:repeating-linear-gradient(45deg,var(--accent,#e4b85b),var(--accent,#e4b85b) 3px,transparent 3px,transparent 6px);}',
      '.nqp-clue-dot.solid{background:var(--accent-2,#2dd4bf);border-color:var(--accent-2,#2dd4bf);}',

      /* 3D Flashcards */
      '.nqp-fc-scene{perspective:1100px;width:100%;max-width:540px;margin:0 auto;}',
      '.nqp-fc-card{position:relative;width:100%;min-height:330px;transition:transform .55s cubic-bezier(.22,1,.36,1);transform-style:preserve-3d;cursor:pointer;}',
      '.nqp-fc-card.flipped{transform:rotateY(180deg);}',
      '.nqp-fc-face{position:absolute;top:0;right:0;bottom:0;left:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:22px;border:1.5px solid var(--border,rgba(228,184,91,0.28));background:var(--card,rgba(14,36,34,0.96));padding:20px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;overflow-y:auto;box-shadow:var(--shadow,0 12px 32px rgba(0,0,0,0.26));}',
      '.nqp-fc-back{transform:rotateY(180deg);justify-content:space-between;overflow-y:auto;}',
      '.nqp-fc-actions{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:540px;margin:16px auto 0;}',

      /* Chalkboard Slate */
      '.nqp-slate-strip{display:flex;gap:8px;overflow-x:auto;padding:6px 2px 10px;direction:rtl;scrollbar-width:thin;}',
      '.nqp-slate-chip{min-width:50px;min-height:50px;padding:4px 10px;border-radius:12px;border:1.5px solid var(--border,rgba(228,184,91,0.22));background:var(--surface-2,rgba(255,255,255,0.04));color:var(--text,#f3f7f5);cursor:pointer;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;touch-action:manipulation;}',
      '.nqp-slate-chip.active{background:var(--accent,#e4b85b);color:var(--accent-text,#061413);border-color:var(--accent,#e4b85b);}',
      '.nqp-slate-chip.active .nqp-ar{color:var(--accent-text,#061413) !important;}',
      '.nqp-slate-chip .nqp-ar{font-size:26px;line-height:1.25;}',
      '.nqp-slate-meta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;padding:10px 12px;border-radius:12px;background:var(--surface-2,rgba(255,255,255,0.04));border:1px solid var(--border,rgba(228,184,91,0.18));}',
      '.nqp-canvas-frame{position:relative;border-radius:20px;overflow:hidden;border:6px solid #5c3d22;box-shadow:inset 0 0 24px rgba(0,0,0,0.42),0 10px 28px rgba(0,0,0,0.28);margin:10px 0 14px;}',
      '.nqp-canvas-frame.parchment{border-color:#c9a14a;box-shadow:inset 0 0 18px rgba(154,116,42,0.16),0 8px 24px rgba(0,0,0,0.18);}',
      '.nqp-slate-canvas{display:block;width:100%;height:320px;touch-action:none;cursor:crosshair;}',
      '.nqp-slate-tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;}',
      '.nqp-ink-swatch{width:38px;height:38px;border-radius:50%;border:3px solid transparent;cursor:pointer;transition:transform .15s ease;min-width:38px;min-height:38px;}',
      '.nqp-ink-swatch.active{border-color:var(--accent,#e4b85b);transform:scale(1.14);box-shadow:0 0 0 2px var(--bg,#061413);}',

      /* Voice Mirror Symmetric 24-Bar SVG Waveform (GPU-Composited scaleY only) */
      '.nqp-voice-meter{display:flex;align-items:center;justify-content:center;width:100%;max-width:340px;min-height:56px;margin:8px 0;}',
      '.nqp-voice-svg{width:100%;max-width:340px;height:auto;display:block;overflow:visible;}',
      '.nqp-voice-capsule{fill:var(--surface-2,rgba(255,255,255,0.06));stroke:var(--border,rgba(228,184,91,0.26));stroke-width:1.4;}',
      '.nqp-voice-meter .nqp-wf-bar,.nqp-voice-meter .qv-wf-bar{transform-box:fill-box;transform-origin:center center;will-change:transform;}',
      '.nqp-voice-meter .nqp-wf-bar{fill:var(--accent-2,#2dd4bf);}',
      '.nqp-voice-meter.is-recording .nqp-wf-bar,.nqp-voice-meter.is-recording .qv-wf-bar{fill:#fb7185;}',
      '.nqp-rec-btn{position:relative;min-width:min(190px,100%);max-width:100%;min-height:54px;border-radius:999px;font-size:15px;}',
      '.nqp-rec-btn.recording{background:#e11d48;border-color:#fb7185;color:#ffffff;}',
      '.nqp-rec-btn.recording::after{content:"";position:absolute;top:-5px;right:-5px;bottom:-5px;left:-5px;border-radius:999px;border:2.5px solid rgba(251,113,133,0.85);pointer-events:none;animation:nqp-pulse 1.25s cubic-bezier(.22,1,.36,1) infinite;}',
      '.nqp-rec-btn.recording .nqp-ur,.nqp-rec-btn.recording .nqp-ro,.nqp-rec-btn.recording .nqp-en{color:#ffffff !important;}',

      /* Certificate & Enrollment */
      '.nqp-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:16px;}',
      '.nqp-field{display:flex;flex-direction:column;gap:5px;}',
      '.nqp-input{min-height:46px;padding:10px 14px;border-radius:12px;border:1.5px solid var(--border,rgba(228,184,91,0.26));background:var(--surface-2,rgba(255,255,255,0.04));color:var(--text,#f3f7f5);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:15.5px;line-height:1.45;direction:ltr;width:100%;}',
      'html[data-lang="ur"] .nqp-input{font-family:"Jameel Noori Nastaleeq",serif;font-size:20px;line-height:1.7;direction:rtl;}',
      'html[data-lang="ur"] .nqp-input[data-pf="date"]{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:15.5px;direction:ltr;}',
      '.nqp-input:focus{outline:none;border-color:var(--accent,#e4b85b);box-shadow:0 0 0 3px rgba(var(--accent-rgb,228,184,91),0.18);}',
      '.nqp-cert-preview{width:100%;height:auto;display:block;border-radius:14px;border:1px solid var(--border,rgba(228,184,91,0.32));box-shadow:0 12px 32px rgba(0,0,0,0.32);background:#07251f;}',

      /* Video Gallery Host */
      '.nqp-video-host{min-height:160px;}',

      /* Waqf Medallion */
      '.nqp-waqf-medallion{width:132px;height:132px;border-radius:50%;border:3px solid var(--accent,#e4b85b);background:radial-gradient(circle,rgba(var(--accent-rgb,228,184,91),0.18),rgba(var(--accent-rgb,228,184,91),0.04));display:inline-flex;align-items:center;justify-content:center;padding:12px;box-shadow:0 6px 22px rgba(0,0,0,0.22);}',
      '.nqp-waqf-medallion .nqp-ar{font-size:44px;line-height:1.3;}',

      /* Summary & 8-Point Gold Starburst Celebration */
      '.nqp-summary{text-align:center;display:flex;flex-direction:column;align-items:center;gap:14px;padding:14px 6px;}',
      '.nqp-summary-ring-wrap{position:relative;width:156px;height:156px;display:flex;align-items:center;justify-content:center;}',
      '.nqp-starburst{position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none;display:flex;align-items:center;justify-content:center;}',
      '.nqp-starburst-a,.nqp-starburst-b{position:absolute;width:118px;height:118px;border-radius:14px;border:2px solid rgba(228,184,91,0.55);background:radial-gradient(circle,rgba(228,184,91,0.18),transparent 72%);}',
      '.nqp-starburst-a{animation:nqp-starburst-spin 16s linear infinite;}',
      '.nqp-starburst-b{transform:rotate(45deg);animation:nqp-starburst-spin-rev 16s linear infinite;}',
      '.nqp-miss-list{width:100%;max-width:560px;display:flex;flex-direction:column;gap:8px;margin-top:6px;}',
      '.nqp-miss-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 10px;padding:10px 14px;border-radius:12px;background:var(--surface-2,rgba(255,255,255,0.04));border:1px solid var(--border,rgba(228,184,91,0.18));}',

      /* Modal Overlay */
      '.nqp-modal-backdrop{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9990;background:rgba(4,12,11,0.76);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;animation:nqp-fade .2s ease;}',
      '.nqp-modal{width:100%;max-width:660px;max-height:92vh;overflow-y:auto;background:var(--surface-solid,var(--card,#0b201e));color:var(--text,#f3f7f5);border:1.5px solid var(--border,rgba(228,184,91,0.3));border-radius:22px;padding:18px;box-shadow:0 24px 64px rgba(0,0,0,0.52);}',
      '.nqp-modal-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--border,rgba(228,184,91,0.16));}',

      /* Animations (GPU-Composited Only) */
      '@keyframes nqp-pop{0%{transform:scale(.94)}55%{transform:scale(1.03)}100%{transform:scale(1)}}',
      '@keyframes nqp-combo-pop{0%{transform:scale(.82)}60%{transform:scale(1.1)}100%{transform:scale(1)}}',
      '@keyframes nqp-shake{0%,100%{transform:translateX(0)}22%{transform:translateX(-6px)}48%{transform:translateX(6px)}74%{transform:translateX(-4px)}}',
      '@keyframes nqp-pulse{0%{transform:scale(1);opacity:.85}75%{transform:scale(1.07,1.22);opacity:0}100%{transform:scale(1.07,1.22);opacity:0}}',
      '@keyframes nqp-fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
      '@keyframes nqp-sheen{0%{transform:translateX(-110%)}65%,100%{transform:translateX(140%)}}',
      '@keyframes nqp-check-draw{from{stroke-dashoffset:26}to{stroke-dashoffset:0}}',
      '@keyframes nqp-ring-fill{from{stroke-dashoffset:var(--ring-circ,200)}to{stroke-dashoffset:var(--ring-off,0)}}',
      '@keyframes nqp-eq-bounce{0%{transform:scaleY(0.24)}100%{transform:scaleY(1)}}',
      '@keyframes nqp-starburst-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}',
      '@keyframes nqp-starburst-spin-rev{from{transform:rotate(45deg)}to{transform:rotate(405deg)}}',

      /* Reduced Motion Respect */
      '@media (prefers-reduced-motion:reduce){',
      '  .nqp-fc-card,.nqp-prog-fill,.nqp-opt,.nqp-tile,.nqp-btn,.nqp-card,.nqp-daily-cta{transition:none !important;}',
      '  .nqp-prog-fill::after,.nqp-ring-arc,.nqp-check-path,.nqp-fb-svg.err,.nqp-combo-pill,.nqp-starburst-a,.nqp-starburst-b,.nqp-rec-btn.recording::after,.is-playing .nqp-eq-bar,.nqp-opt.is-correct,.nqp-opt.is-wrong,.nqp-slot.filled,.nqp-tile.shake{animation:none !important;}',
      '  .nqp-check-path{stroke-dashoffset:0 !important;}',
      '}',

      /* Responsive Mobile */
      '@media (max-width:640px){',
      '  .nqp-hub-top{padding:10px 12px;}',
      '  .nqp-hub-pills{width:100%;justify-content:space-between;}',
      '  .nqp-hub-pill{flex:1 1 auto;justify-content:center;padding:5px 8px;font-size:12.5px;}',
      '  .nqp-daily-hero{padding:14px;}',
      '  .nqp-daily-cta{width:100%;}',
      '  .nqp-opts{grid-template-columns:1fr;}',
      '  .nqp-opts.nqp-opts-2m{grid-template-columns:repeat(2,minmax(0,1fr));}',
      '  .nqp-form-grid{grid-template-columns:1fr;}',
      '  .nqp-fc-actions{grid-template-columns:1fr;}',
      '  .nqp-slate-canvas{height:270px;}',
      '}',
      '@media (max-width:430px){',
      '  .nqp-root{padding:10px 8px 32px;}',
      '  .nqp-stage{padding:14px 12px;}',
      '  .nqp-modal{padding:14px 12px;}',
      '  .nqp-hub-tab{padding:7px 8px;gap:5px;}',
      '  .nqp-hub-tab .nqp-ro,.nqp-hub-tab .nqp-en{font-size:12.5px;}',
      '  .nqp-pill{padding:6px 11px;font-size:13px;}',
      '  .nqp-btn{padding:8px 12px;font-size:13.5px;}',
      '}',
      '@media (min-width:900px){',
      '  .nqp-root{max-width:1160px;}',
      '  .nqp-slate-canvas{height:420px;}',
      '}',
      '@media (min-width:960px){',
      '  .nqp-hub-desktop-top{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:14px;align-items:stretch;margin-bottom:14px;}',
      '  .nqp-hub-desktop-top .nqp-daily-hero,.nqp-hub-desktop-top .nqp-hub-top{margin-bottom:0;height:100%;}',
      '  .nqp-hub-desktop-top .nqp-hub-top{flex-direction:column;align-items:stretch;justify-content:space-between;gap:12px;}',
      '  .nqp-hub-desktop-top .nqp-hub-pills{justify-content:flex-start;}',
      '}'
    ].join('\n');

    var st = document.createElement('style');
    st.id = 'nq-practice-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ========================================================================
     4. MODAL MANAGER (FOR VOICE MIRROR & TAKHTI QUICK CHECK)
     ======================================================================== */
  function openModal(titleHtml, onMount, onClose) {
    closeModal();
    injectStyles();
    registerExternalModalCloser(closeModal);

    var backdrop = document.createElement('div');
    backdrop.className = 'nqp-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.innerHTML =
      '<div class="nqp-modal">' +
        '<div class="nqp-modal-head">' +
          '<div class="nqp-modal-title">' + titleHtml + '</div>' +
          '<button type="button" class="nqp-btn nqp-btn-sm" data-nqp-close aria-label="' + esc(T('بند کریں', 'Close', 'Band karein')) + '">' + icon('close', 'nqp-ic-sm') + '</button>' +
        '</div>' +
        '<div class="nqp-modal-body"></div>' +
      '</div>';

    var body = backdrop.querySelector('.nqp-modal-body');
    var closeBtn = backdrop.querySelector('[data-nqp-close]');

    function onKey(e) {
      if (e.key === 'Escape') closeModal();
    }
    document.addEventListener('keydown', onKey);
    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeModal();
    });

    document.body.appendChild(backdrop);
    _modalEl = backdrop;
    pushHistoryStep('overlay:practice-modal');
    _modalCleanup = function () {
      document.removeEventListener('keydown', onKey);
      stopAudio();
      if (typeof onClose === 'function') {
        try { onClose(); } catch (e) {}
      }
    };

    if (typeof onMount === 'function') onMount(body);
    return body;
  }

  function closeModal() {
    var had = !!(_modalEl || _modalCleanup);
    if (_modalCleanup) {
      var fn = _modalCleanup;
      _modalCleanup = null;
      try { fn(); } catch (e) {}
    }
    if (_modalEl && _modalEl.parentNode) {
      _modalEl.parentNode.removeChild(_modalEl);
    }
    _modalEl = null;
    if (had) {
      popHistoryStep(1);
    }
    return had;
  }

  function isModalOpen() {
    return !!_modalEl;
  }

  /* ========================================================================
     5. GUIDED PRACTICE HUB (VIEW 0 - HELLO ENGLISH + DUOLINGO POLISH)
     ======================================================================== */
  function renderHub(container) {
    var st = getState();
    var completed = getCompletedIds();
    var mistakes = getMistakesList();
    var streak = getStreakCount();
    var xp = Number(st.xp || 0);
    var scopeItems = getScopeItems();
    var takhtis = getCurriculum().takhtis || [];
    var completedPct = Math.round((Math.min(29, completed.length) / 29) * 100);
    var activeTid = getCurrentActiveTakhtiId();
    var activeTakhti = getTakhti(activeTid);
    var hasWeak = mistakes.length > 0;

    var takhtiOptions = takhtis.map(function (t) {
      var label = T(
        'تختی ' + t.numUr + ': ' + t.titleUr,
        'Takhti ' + t.id + ': ' + t.titleEn,
        'Takhti ' + t.id + ': ' + (t.titleRo || t.titleEn)
      );
      return '<option value="' + t.id + '"' + (_scopeMode === 'takhti' && _scopeTakhtiId === t.id ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('');

    var drills = [
      {
        id: 'listen', ic: 'hearing', tone: 'emerald', bestKeys: ['listen'],
        tUr: 'سن کر پہچانیں',
        tRo: 'Sun Kar Pehchanein',
        tEn: 'Audio Listening Quiz',
        dUr: 'آف لائن قاری آواز سن کر ۴ عربی کارڈز میں سے درست لفظ منتخب کریں۔',
        dRo: 'Offline Qari aawaz sun kar 4 Arabi cards mein se durust lafz muntakhab karein.',
        dEn: 'Listen to offline Qari audio and pick the matching Arabic card from 4 options.',
        chipUr: '۱۰ سوالات', chipRo: '10 Sawalat', chipEn: '10 Questions'
      },
      {
        id: 'compound', ic: 'extension', tone: 'teal', bestKeys: ['compound'],
        tUr: 'مرکبات توڑیں',
        tRo: 'Murakkabat Todein',
        tEn: 'Murakkabat Compound Splitter',
        dUr: 'تختی ۲ کے ۱۰۶ ہردوئی مرکبات کو دائیں سے بائیں الگ الگ حروف میں توڑیں۔',
        dRo: 'Takhti 2 ke 106 Hardoi murakkabat ko daayein se baayein alag alag huroof mein todein.',
        dEn: 'Decompose the 106 Hardoi joined compounds into individual letters in RTL order.',
        chipUr: '۱۰۶ مرکبات', chipRo: '106 Murakkabat', chipEn: '106 Compounds'
      },
      {
        id: 'dots', ic: 'grain', tone: 'amber', bestKeys: ['dots'],
        tUr: 'نقطے اور شکلیں',
        tRo: 'Nuqte aur Shaklein',
        tEn: 'Dots & Shapes Trainer',
        dUr: 'ہردوئی صفحہ ۵ و ۱۱ کے مطابق نقطوں کی تبدیلی، گنتی اور ملی ہوئی شکلیں پہچانیں۔',
        dRo: 'Hardoi safha 5 aur 11 ke mutabiq nuqton ki tabdeeli, ginti aur mili hui shaklein pehchanein.',
        dEn: 'Hardoi dot-transformations, dot counts, and joined contextual forms.',
        chipUr: '۳ اقسام', chipRo: '3 Aqsam', chipEn: '3 Modes'
      },
      {
        id: 'tajweed', ic: 'auto_awesome', tone: 'indigo', bestKeys: ['tajweed'],
        tUr: 'تجوید پہچانیں',
        tRo: 'Tajweed Pehchanein',
        tEn: 'Tajweed Rule Detective',
        dUr: 'اظہار، اخفاء، قلقلہ، را، قمری/شمسی، لفظ اللّٰہ، مدّات، میم ساکن، اقلاب و ادغام کی شناخت۔',
        dRo: 'Izhar, Ikhfa, Qalqalah, Raa, Qamari/Shamsi, Lafz-e-Allah, Maddat, Meem Sakin, Iqlab o Idgham ki shanakht.',
        dEn: 'Identify exact Tajweed rules on authentic phrases from Takhtis 9 to 24.',
        chipUr: '۱۱ تختیاں', chipRo: '11 Takhtiyan', chipEn: '11 Takhtis'
      },
      {
        id: 'rasm_waqf', ic: 'menu_book', tone: 'rose', bestKeys: ['rasm_waqf'],
        tUr: 'رسم الخط اور وقف چیلنج',
        tRo: 'Rasm-ul-Khat aur Waqf Challenge',
        tEn: 'Orthography & Waqf Master',
        dUr: '۲۸ قرآنی رسم الخط الفاظ اور ۱۶ علاماتِ وقف کے احکام کی بھرپور مشق۔',
        dRo: '28 Qurani Rasm-ul-Khat alfaz aur 16 Alamat-e-Waqf ke ahkam ki bharpoor mashq.',
        dEn: 'Master all 28 Rasm-ul-Khat orthography forms and 16 Alamat-e-Waqf stop signs.',
        chipUr: '۴۴ قواعد', chipRo: '44 Qawaid', chipEn: '44 Rules'
      },
      {
        id: 'flashcards', ic: 'style', tone: 'amber', bestKeys: [],
        tUr: 'فلیش کارڈز و کمزور مقامات',
        tRo: 'Flashcards o Kamzor Maqamaat',
        tEn: 'Smart SRS Flashcards & Vault',
        dUr: 'پلٹنے والے کارڈز، مخارج اور کمزور مقامات کی خودکار دہرائی (۲ بار درست پر ختم)۔',
        dRo: 'Palatne wale cards, makharij aur kamzor maqamaat ki khudkar dohraai (2 baar durust par khatam).',
        dEn: '3D flip cards with Makhraj & audio; auto-clears weak spots after 2 straight wins.',
        chipUr: mistakes.length > 0 ? (num(mistakes.length) + ' کمزور') : 'ذہین دہرائی',
        chipRo: mistakes.length > 0 ? (mistakes.length + ' Kamzor') : 'Zaheen Dohraai',
        chipEn: mistakes.length > 0 ? (mistakes.length + ' Weak') : 'Smart SRS',
        chipWarn: mistakes.length > 0
      }
    ];

    // Studios & Certificate tab: 3 dedicated studios (duplicate Video Gallery removed from Hub; mode === 'videos' remains routable!)
    var studios = [
      {
        id: 'slate', ic: 'draw', tone: 'emerald', bestKeys: [],
        tUr: 'تختی مشق (سیاہ تختہ)',
        tRo: 'Takhti Mashq (Siyah Takhta)',
        tEn: 'Arabic Tracing Chalkboard',
        dUr: 'ہردوئی صفحہ ۳ کی ہدایت کے مطابق ۲۹ حروف و حرکات کی خوشخطی اور درستگی کے ساتھ مشقِ کتابت۔',
        dRo: 'Hardoi safha 3 ki hidayat ke mutabiq 29 huroof o harakat ki khush-khati aur durustagi ke saath mashq.',
        dEn: 'Trace all 29 letters & Harakat over a translucent Arabic script guide with stroke hints.',
        chipUr: 'تختی و قلم', chipRo: 'Takhti o Qalam', chipEn: 'Calligraphy'
      },
      {
        id: 'voice', ic: 'mic', tone: 'teal', bestKeys: [],
        tUr: 'اپنی آواز کا موازنہ',
        tRo: 'Apni Aawaz ka Muwaznah',
        tEn: 'Local Voice Mirror Studio',
        dUr: 'اپنی تلاوت مقامی طور پر ریکارڈ کریں اور استاذ کی آواز سے باری باری موازنہ کریں۔',
        dRo: 'Apni tilawat maqami taur par record karein aur Ustaad ki aawaz se baari baari muwaznah karein.',
        dEn: 'Record locally in RAM (zero upload) and compare side-by-side with Qari audio.',
        chipUr: 'مقامی ریکارڈنگ', chipRo: '100% Maqami', chipEn: '100% Local'
      },
      {
        id: 'certificate', ic: 'workspace_premium', tone: '', bestKeys: [],
        tUr: 'صفحہ ۱ کارڈ و سندِ تکمیل',
        tRo: 'Safha 1 Card o Sanad-e-Takmeel',
        tEn: 'Enrollment Card & Certificate',
        dUr: 'متعلم، استاذ اور مدرسہ کے نام درج کریں اور خوبصورت سنہری سند (PNG) ڈاؤن لوڈ کریں۔',
        dRo: 'Taalib-e-ilm, Ustaad aur Madrasah ke naam darj karein aur khoobsurat sunehri sanad (PNG) download karein.',
        dEn: 'Fill your Hardoi Page 1 enrollment card and download an illuminated PNG certificate.',
        chipUr: 'PNG سند', chipRo: 'PNG Sanad', chipEn: 'PNG Export'
      }
    ];

    function renderCards(list) {
      return list.map(function (c) {
        var bestPct = c.bestKeys && c.bestKeys.length ? getBestPctForPrefixes(c.bestKeys) : null;
        return '<button type="button" class="nqp-card" data-nqp-open="' + c.id + '">' +
          '<div class="nqp-card-top">' +
            '<span class="nqp-badge-ic' + (c.tone ? ' ' + c.tone : '') + '">' + icon(c.ic, 'nqp-ic-lg') + '</span>' +
            '<div class="nqp-card-chips">' +
              (bestPct != null ? '<span class="nqp-chip ok">' + esc(num(bestPct) + '%') + '</span>' : '') +
              '<span class="nqp-chip' + (c.chipWarn ? ' warn' : '') + '">' + L(c.chipUr, c.chipEn, c.chipRo) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="nqp-card-title">' + L(c.tUr, c.tEn, c.tRo) + '</div>' +
          '<div class="nqp-card-desc">' + L(c.dUr, c.dEn, c.dRo) + '</div>' +
        '</button>';
      }).join('');
    }

    var dailyKickerUr = hasWeak ? 'ترجیحی دہرائی' : '۵ منٹ ذہین روزانہ مشق';
    var dailyKickerRo = hasWeak ? 'Tarjeehi Dohraai' : '5-Min Smart Daily Drill';
    var dailyKickerEn = hasWeak ? 'Priority Recovery' : '5-Min Smart Daily Drill';

    var dailyTitleUr = hasWeak
      ? ('کمزور مقامات پختہ کریں (' + num(mistakes.length) + ' باقی)')
      : ('تختی ' + (activeTakhti ? activeTakhti.numUr : num(activeTid)) + ': ' + (activeTakhti ? activeTakhti.titleUr : ''));
    var dailyTitleRo = hasWeak
      ? ('Kamzor Maqamaat Pukhta Karein (' + mistakes.length + ' baqi)')
      : ('Takhti ' + activeTid + ': ' + (activeTakhti ? (activeTakhti.titleRo || activeTakhti.titleEn) : ''));
    var dailyTitleEn = hasWeak
      ? ('Clear Your Weak Spots (' + mistakes.length + ' queued)')
      : ('Takhti ' + activeTid + ': ' + (activeTakhti ? activeTakhti.titleEn : ''));

    var dailySubUr = hasWeak
      ? 'آپ کے کمزور مقامات کے خزانے سے خودکار دہرائی، ۲ بار درست جواب پر ہر لفظ پختہ ہو جائے گا۔'
      : 'اپنی موجودہ تختی کی تیز رفتار مخلوط مشق اور فوری جائزہ مکمل کریں۔';
    var dailySubRo = hasWeak
      ? 'Aap ke Kamzor Maqamaat vault se khudkar dohraai, 2 baar durust jawab par har lafz pukhta ho jaayega.'
      : 'Apni maujooda Takhti ki tez-raftar makhloot mashq aur fauri jaiza mukammal karein.';
    var dailySubEn = hasWeak
      ? 'Smart review from your Mistake Vault: clear each item permanently with 2 straight correct recalls.'
      : 'Run a focused mixed drill and mastery check tailored to your current active Takhti.';

    var activeList = _hubTab === 'studios' ? studios : drills;

    container.innerHTML =
      '<div class="nqp-root">' +
        '<div class="nqp-hub-desktop-top">' +
        /* Hero 5-Min Smart Daily Drill Card */
        '<section class="nqp-daily-hero" aria-label="' + esc(T('۵ منٹ ذہین روزانہ مشق', '5-Min Smart Daily Drill', '5-Min Smart Daily Drill')) + '">' +
          '<div class="nqp-daily-left">' +
            '<span class="nqp-daily-ic">' + icon(hasWeak ? 'psychology_alt' : 'bolt', 'nqp-ic-lg') + '</span>' +
            '<div class="nqp-daily-body">' +
              '<span class="nqp-daily-kicker">' + icon('schedule', 'nqp-ic-sm') + L(dailyKickerUr, dailyKickerEn, dailyKickerRo) + '</span>' +
              '<div class="nqp-daily-title">' + L(dailyTitleUr, dailyTitleEn, dailyTitleRo) + '</div>' +
              '<div class="nqp-daily-sub">' + L(dailySubUr, dailySubEn, dailySubRo) + '</div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="nqp-daily-cta" data-nqp-smart-drill>' +
            icon('play_arrow', 'nqp-ic-sm') +
            L(hasWeak ? 'دہرائی شروع کریں' : 'روزانہ مشق شروع کریں', hasWeak ? 'Review Vault Now' : 'Start 5-Min Drill', hasWeak ? 'Dohraai Shuru Karein' : '5-Min Mashq Shuru Karein') +
          '</button>' +
        '</section>' +

        /* Guided Mastery Ring + Streak / XP / Weak Spots Pills */
        '<div class="nqp-hub-top">' +
          '<div class="nqp-hub-mastery">' +
            visualProgressRingSvg(completedPct, {
              size: 64,
              stroke: 6,
              label: num(Math.min(29, completed.length)) + '/' + num(29),
              color: completedPct >= 80 ? 'var(--gold,#e4b85b)' : 'var(--accent,#0b5545)'
            }) +
            '<div class="nqp-hub-mastery-meta">' +
              '<div class="nqp-hub-mastery-title">' + L('مکمل تختیاں', 'Completed Takhtis', 'Mukammal Takhtiyan') + '</div>' +
              '<div class="nqp-muted">' + L(num(completedPct) + '% نصاب مکمل', completedPct + '% curriculum mastered', completedPct + '% nisaab mukammal') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="nqp-hub-pills">' +
            '<span class="nqp-hub-pill">' +
              icon('local_fire_department', 'nqp-ic-sm') +
              '<span class="nqp-hub-pill-val">' + esc(num(streak)) + '</span>' +
              '<span class="nqp-muted">' + L('تسلسل', 'Streak', 'Tasalsul') + '</span>' +
            '</span>' +
            '<span class="nqp-hub-pill">' +
              icon('stars', 'nqp-ic-sm') +
              '<span class="nqp-hub-pill-val">' + esc(num(xp)) + '</span>' +
              '<span class="nqp-muted">' + L('پوائنٹس', 'XP', 'XP') + '</span>' +
            '</span>' +
            '<button type="button" class="nqp-hub-pill nqp-hub-pill-btn ' + (hasWeak ? 'is-warn' : 'is-ok') + '" data-nqp-open="flashcards" aria-label="' + esc(T('کمزور مقامات کھولیں', 'Open Weak Spots', 'Kamzor maqamaat kholein')) + '">' +
              icon('psychology_alt', 'nqp-ic-sm') +
              '<span class="nqp-hub-pill-val">' + esc(num(mistakes.length)) + '</span>' +
              '<span>' + L('کمزور مقامات', 'Weak Spots', 'Kamzor') + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '</div>' +

        /* Heritage Milestone Badges Ribbon */
        '<div class="nqp-milestones-wrap">' + visualMilestoneBadges(st, lang()) + '</div>' +

        /* Clean 2-Pill Switcher */
        '<div class="nqp-hub-switcher" role="tablist" aria-label="' + esc(T('مشق کے حصے', 'Practice Sections', 'Mashq ke Hisse')) + '">' +
          '<button type="button" role="tab" aria-selected="' + (_hubTab === 'drills' ? 'true' : 'false') + '" class="nqp-hub-tab' + (_hubTab === 'drills' ? ' active' : '') + '" data-hub-tab="drills">' +
            icon('sports_esports', 'nqp-ic-sm') +
            L('مشقیں اور امتحانات', 'Drills & Quizzes', 'Mashqein') +
            '<span class="nqp-hub-count">' + esc(num(drills.length)) + '</span>' +
          '</button>' +
          '<button type="button" role="tab" aria-selected="' + (_hubTab === 'studios' ? 'true' : 'false') + '" class="nqp-hub-tab' + (_hubTab === 'studios' ? ' active' : '') + '" data-hub-tab="studios">' +
            icon('palette', 'nqp-ic-sm') +
            L('اسٹوڈیوز اور سند', 'Studios & Sanad', 'Studios o Sanad') +
            '<span class="nqp-hub-count">' + esc(num(studios.length)) + '</span>' +
          '</button>' +
        '</div>' +

        /* Practice Scope Bar (shown on Drills tab) */
        (_hubTab === 'drills'
          ? '<div class="nqp-scope-bar">' +
              '<div class="nqp-pills" role="group" aria-label="' + esc(T('مشق کا دائرہ', 'Practice Scope', 'Mashq ka Dairah')) + '">' +
                '<button type="button" class="nqp-pill' + (_scopeMode === 'studied' ? ' active' : '') + '" data-scope="studied">' +
                  icon('school', 'nqp-ic-sm') + L('پڑھی ہوئی تختیاں', 'Studied', 'Parhi Hui Takhtiyan') +
                '</button>' +
                '<button type="button" class="nqp-pill' + (_scopeMode === 'all' ? ' active' : '') + '" data-scope="all">' +
                  icon('all_inclusive', 'nqp-ic-sm') + L('تمام تختیاں', 'All Takhtis', 'Tamaam Takhtiyan') +
                '</button>' +
              '</div>' +
              '<div class="nqp-pills">' +
                '<select class="nqp-select" data-scope-select aria-label="' + esc(T('تختی منتخب کریں', 'Select Individual Takhti', 'Takhti muntakhab karein')) + '">' +
                  '<option value=""' + (_scopeMode !== 'takhti' ? ' selected' : '') + '>' + esc(T('مخصوص تختی منتخب کریں...', 'Pick any Takhti (1-29)...', 'Khaas Takhti chunein (1-29)...')) + '</option>' +
                  takhtiOptions +
                '</select>' +
                '<span class="nqp-chip">' + L(num(scopeItems.length) + ' الفاظ', scopeItems.length + ' items', scopeItems.length + ' alfaz') + '</span>' +
              '</div>' +
            '</div>'
          : '') +

        '<div class="nqp-grid">' + renderCards(activeList) + '</div>' +
      '</div>';

    var rootEl = container.firstElementChild;
    if (rootEl) {
      rootEl.addEventListener('click', function (e) {
        var smartBtn = e.target.closest('[data-nqp-smart-drill]');
        if (smartBtn) {
          sfx('tap');
          if (getMistakesList().length > 0) navigate('flashcards');
          else navigate('daily');
          return;
        }
        var tabBtn = e.target.closest('[data-hub-tab]');
        if (tabBtn) {
          var nextTab = tabBtn.getAttribute('data-hub-tab');
          if (nextTab && nextTab !== _hubTab) {
            _hubTab = nextTab;
            sfx('tap');
            renderHub(container);
          }
          return;
        }
        var openBtn = e.target.closest('[data-nqp-open]');
        if (openBtn) {
          navigate(openBtn.getAttribute('data-nqp-open'));
          return;
        }
        var scopeBtn = e.target.closest('[data-scope]');
        if (scopeBtn) {
          _scopeMode = scopeBtn.getAttribute('data-scope');
          sfx('tap');
          renderHub(container);
        }
      });

      rootEl.addEventListener('change', function (e) {
        var sel = e.target.closest('[data-scope-select]');
        if (!sel) return;
        var v = Number(sel.value);
        if (v >= 1 && v <= 29) {
          _scopeMode = 'takhti';
          _scopeTakhtiId = v;
        } else {
          _scopeMode = 'studied';
        }
        sfx('tap');
        renderHub(container);
      });
    }
  }

  /* ========================================================================
     6. SHARED QUIZ TOPBAR & SUMMARY RENDERER
     ======================================================================== */
  function renderTopBar(titleUr, titleEn, titleRo, rightHtml, showBack) {
    return '<div class="nqp-topbar">' +
      (showBack !== false
        ? '<button type="button" class="nqp-btn nqp-btn-sm" data-nqp-back>' + icon(backArrowIcon(), 'nqp-ic-sm') + L('مرکزِ مشق', 'Practice Hub', 'Markaz-e-Mashq') + '</button>'
        : '<span></span>') +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<span class="nqp-chip">' + L(titleUr, titleEn, titleRo) + '</span>' +
        (rightHtml || '') +
      '</div>' +
    '</div>';
  }

  function renderQuizSummary(targetEl, cfg) {
    var pct = cfg.total > 0 ? Math.round((cfg.score / cfg.total) * 100) : 0;
    var passed = pct >= 70;
    var highMastery = pct >= 80;
    sfx(passed ? 'celebrate' : 'correct');

    var headingUr = pct === 100 ? 'ما شاء اللہ! سو فیصد درست!' : (passed ? 'بہت عمدہ! شاباش!' : 'اچھی کوشش! مزید مشق جاری رکھیں');
    var headingRo = pct === 100 ? 'MashaAllah! 100% Durust!' : (passed ? 'Bohat Umdah! Shaabaash!' : 'Achhi Koshish! Mazeed Mashq Jaari Rakhein');
    var headingEn = pct === 100 ? 'MashaAllah! Perfect Score!' : (passed ? 'Well Done! Great Mastery!' : 'Good Effort! Keep Practicing');

    var missHtml = '';
    if (cfg.missed && cfg.missed.length) {
      missHtml =
        '<div class="nqp-sec-head" style="width:100%;max-width:560px;margin-bottom:4px;">' +
          '<h3 class="nqp-sec-title">' + icon('bookmark_added', 'nqp-ic-sm') + L('کمزور مقامات (دہرانے کے لئے محفوظ)', 'Saved to Weak Spots Vault', 'Kamzor Maqamaat (Dohraai ke liye Mahfooz)') + '</h3>' +
        '</div>' +
        '<div class="nqp-miss-list">' +
          cfg.missed.map(function (m, idx) {
            return '<div class="nqp-miss-row">' +
              '<span class="nqp-ar" style="font-size:28px;">' + fmtAr(m.ar, true) + '</span>' +
              '<div style="display:flex;align-items:center;gap:8px;">' +
                (m.labelUr ? '<span class="nqp-chip">' + L(m.labelUr, m.labelEn || tx(m.labelUr, 'en'), m.labelRo || tx(m.labelUr, 'ro')) + '</span>' : '') +
                '<button type="button" class="nqp-btn nqp-btn-sm" data-play-miss="' + idx + '" aria-label="' + esc(T('سنیں', 'Listen', 'Sunein')) + '">' + icon('volume_up', 'nqp-ic-sm') + '</button>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>';
    }

    var starburstHtml = highMastery
      ? '<div class="nqp-starburst" aria-hidden="true"><span class="nqp-starburst-a"></span><span class="nqp-starburst-b"></span></div>'
      : '';

    targetEl.innerHTML =
      '<div class="nqp-stage">' +
        '<div class="nqp-summary">' +
          '<div class="nqp-summary-ring-wrap' + (highMastery ? ' is-celebrate' : '') + '">' +
            starburstHtml +
            visualProgressRingSvg(pct, {
              size: 132,
              stroke: 10,
              label: num(cfg.score) + ' / ' + num(cfg.total),
              sublabel: num(pct) + '%',
              color: highMastery ? 'var(--gold,#e4b85b)' : (passed ? 'var(--ok,#22c55e)' : 'var(--accent,#e4b85b)')
            }) +
          '</div>' +
          '<div>' + L(headingUr, headingEn, headingRo) + '</div>' +
          '<div class="nqp-pills" style="justify-content:center;">' +
            '<span class="nqp-chip ok">' + icon('stars', 'nqp-ic-sm') + L('+' + num(cfg.xpEarned || 0) + ' پوائنٹس', '+' + (cfg.xpEarned || 0) + ' XP', '+' + (cfg.xpEarned || 0) + ' XP') + '</span>' +
            (cfg.bestStreak ? '<span class="nqp-chip">' + icon('local_fire_department', 'nqp-ic-sm') + L('بہترین تسلسل: ' + num(cfg.bestStreak), 'Best Streak: ' + cfg.bestStreak, 'Behtareen Tasalsul: ' + cfg.bestStreak) + '</span>' : '') +
            (cfg.masteredTakhti ? '<span class="nqp-chip ok">' + icon('verified', 'nqp-ic-sm') + L('تختی مکمل قرار پائی!', 'Takhti Marked Mastered!', 'Takhti Mukammal Ho Gayi!') + '</span>' : '') +
          '</div>' +
          missHtml +
          '<div class="nqp-pills" style="justify-content:center;margin-top:8px;">' +
            '<button type="button" class="nqp-btn nqp-btn-primary" data-sum-retry>' + icon('replay', 'nqp-ic-sm') + L('دوبارہ مشق کریں', 'Play Another Round', 'Dobara Mashq Karein') + '</button>' +
            (cfg.nextTakhtiId && cfg.nextTakhtiId <= 29
              ? '<button type="button" class="nqp-btn nqp-btn-ok" data-sum-next-takhti>' + icon(nextArrowIcon(), 'nqp-ic-sm') + L('اگلی تختی کھولیں', 'Open Next Takhti', 'Agli Takhti Kholein') + '</button>'
              : '') +
            (cfg.missed && cfg.missed.length && !cfg.isModal && (!cfg.isInlineExternal || typeof nq().switchTab === 'function')
              ? '<button type="button" class="nqp-btn" data-sum-srs>' + icon('style', 'nqp-ic-sm') + L('کمزور مقامات دہرائیں', 'Review Weak Spots', 'Kamzor Maqamaat Dohrayein') + '</button>'
              : '') +
            (!cfg.isModal && !cfg.isInlineExternal
              ? '<button type="button" class="nqp-btn" data-sum-hub>' + icon('home', 'nqp-ic-sm') + L('مرکزِ مشق', 'Practice Hub', 'Markaz-e-Mashq') + '</button>'
              : (cfg.isModal
                ? '<button type="button" class="nqp-btn" data-sum-close>' + icon('check', 'nqp-ic-sm') + L('بند کریں', 'Done', 'Band Karein') + '</button>'
                : '')) +
          '</div>' +
        '</div>' +
      '</div>';

    var stageEl = targetEl.firstElementChild;
    if (stageEl) {
      stageEl.addEventListener('click', function (e) {
        var playBtn = e.target.closest('[data-play-miss]');
        if (playBtn) {
          var it = cfg.missed[Number(playBtn.getAttribute('data-play-miss'))];
          if (it) speak(it.ar);
          return;
        }
        if (e.target.closest('[data-sum-retry]')) {
          if (cfg.onRetry) cfg.onRetry();
          return;
        }
        if (e.target.closest('[data-sum-srs]')) {
          if (cfg.isInlineExternal && typeof nq().switchTab === 'function') {
            nq().switchTab('practice', 'flashcards');
          } else {
            navigate('flashcards');
          }
          return;
        }
        if (e.target.closest('[data-sum-hub]')) { navigate('hub'); return; }
        if (e.target.closest('[data-sum-close]')) { closeModal(); return; }
        if (e.target.closest('[data-sum-next-takhti]')) { openTakhti(cfg.nextTakhtiId); }
      });
    }
  }

  /* ========================================================================
     7. DRILL 1: AUDIO LISTENING QUIZ (listen)
     ======================================================================== */
  // Exclude Bari Ye standalone/vowelized variants (ے, ےَ, ےِ, ےُ, ےٰ, ےٖ, ےٗ, ےٍ, ےٌ)
  function isExcludedListenItem(ar) {
    var s = cleanAr(ar);
    if (!s) return true;
    return /^ے[\u064B-\u065F\u0670\u0656\u0657]*$/.test(s);
  }

  // Phonetic signature to guarantee ZERO homophone collisions inside the same Listen question
  function phoneticSig(ar) {
    var s = normKey(ar);
    if (!s) return '';
    // Keep bare isolated Alif ('ا') distinct from bare isolated Hamzah ('ء') in Takhti 1
    if (s === 'ا' || s === 'ء') return 'ISO:' + s;
    var out = s
      .replace(/[\u0640\u200C\u200D]/g, '')
      // Vowelized Alif or any Hamza carrier sounds identical to Hamzah with the same vowel
      .replace(/[أإئؤ]/g, 'ء')
      .replace(/ا(?=[\u064B-\u065F\u0670\u0656\u0657])/g, 'ء')
      // Normalize Yaa / Bari Ye / Alif Maqsurah forms
      .replace(/[يےى]/g, 'ی')
      // Normalize Kaaf and Haa variants
      .replace(/ک/g, 'ك')
      .replace(/[ہھ]/g, 'ه')
      // Vowelized Taa Marbutah sounds identical to Taa with same vowel
      .replace(/ة(?=[\u064B-\u065F\u0670])/g, 'ت')
      // Normalize tanween + alif ordering
      .replace(/\u0627\u064B/g, '\u064B\u0627');
    return out;
  }

  function buildListenQuestions(pool, count) {
    if (!pool || pool.length < 2) return [];
    // Filter out excluded Bari Ye items
    var filtered = pool.filter(function (it) { return it && it.ar && !isExcludedListenItem(it.ar); });
    // If Waqf items are present, prefer those with actual playable audio
    var playable = filtered.filter(function (it) { return !it.isWaqf || hasPlayableAudio(it.ar); });
    if (playable.length >= 4) filtered = playable;
    if (filtered.length < 2) return [];

    // Deduplicate target candidates by phoneticSig so questions stay varied
    var picked = shuffle(filtered).slice(0, Math.min(count, filtered.length));
    var result = [];

    for (var pi = 0; pi < picked.length; pi++) {
      var item = picked[pi];
      var usedAr = {};
      var usedSig = {};
      var usedUrl = {};
      usedAr[item.ar] = true;
      usedSig[phoneticSig(item.ar)] = true;
      var itemUrl = getAudioUrlForSig(item.ar);
      if (itemUrl) usedUrl[itemUrl] = true;

      var candidates = filtered.filter(function (x) { return x.ar !== item.ar; });
      candidates.sort(function (a, b) {
        var scoreA = (a.takhtiId === item.takhtiId ? 0 : 12) + Math.abs(a.ar.length - item.ar.length) + Math.random() * 6;
        var scoreB = (b.takhtiId === item.takhtiId ? 0 : 12) + Math.abs(b.ar.length - item.ar.length) + Math.random() * 6;
        return scoreA - scoreB;
      });

      var distractors = [];
      for (var ci = 0; ci < candidates.length && distractors.length < 3; ci++) {
        var cand = candidates[ci];
        var sig = phoneticSig(cand.ar);
        var url = getAudioUrlForSig(cand.ar);
        if (usedAr[cand.ar] || (sig && usedSig[sig]) || (url && usedUrl[url])) continue;
        usedAr[cand.ar] = true;
        if (sig) usedSig[sig] = true;
        if (url) usedUrl[url] = true;
        distractors.push(cand);
      }

      if (distractors.length >= 1) {
        result.push({
          target: item,
          options: shuffle([item].concat(distractors))
        });
      }
    }
    return result;
  }

  function renderListenQuiz(container) {
    var pool = getScopeItems();
    var playablePool = pool.filter(function (it) { return !isExcludedListenItem(it.ar) && (!it.isWaqf || hasPlayableAudio(it.ar)); });
    if (playablePool.length < 4) pool = extractTakhtiItems(1).concat(extractTakhtiItems(3));
    else pool = playablePool;

    var questions = buildListenQuestions(pool, 10);
    var qIdx = 0;
    var score = 0;
    var streak = 0;
    var bestStreak = 0;
    var xpEarned = 0;
    var missed = [];
    var answered = false;
    var timerId = null;

    registerCleanup(function () {
      if (timerId) { clearTimeout(timerId); timerId = null; }
    });

    function draw() {
      if (timerId) { clearTimeout(timerId); timerId = null; }
      if (qIdx >= questions.length) {
        saveQuizBest('listen_' + _scopeMode, score, questions.length);
        container.innerHTML = '<div class="nqp-root">' +
          renderTopBar('سن کر پہچانیں', 'Audio Listening Quiz', 'Sun Kar Pehchanein', '', true) +
          '<div data-sum-slot></div></div>';
        bindBack(container);
        renderQuizSummary(container.querySelector('[data-sum-slot]'), {
          score: score,
          total: questions.length,
          bestStreak: bestStreak,
          xpEarned: xpEarned,
          missed: missed,
          onRetry: function () { renderListenQuiz(container); }
        });
        return;
      }

      answered = false;
      var q = questions[qIdx];
      var tMeta = getTakhti(q.target.takhtiId);
      var pct = Math.round((qIdx / questions.length) * 100);
      var isLong = q.options.some(function (o) { return o.ar.length > 10; });

      container.innerHTML =
        '<div class="nqp-root">' +
          renderTopBar(
            'سن کر پہچانیں',
            'Audio Listening Quiz',
            'Sun Kar Pehchanein',
            '<span class="nqp-chip">' + esc(num(qIdx + 1) + ' / ' + num(questions.length)) + '</span>' +
            renderComboPill(streak),
            true
          ) +
          '<div class="nqp-prog-wrap"><div class="nqp-prog-fill" style="width:' + pct + '%"></div></div>' +
          '<div class="nqp-stage">' +
            '<div class="nqp-prompt-box">' +
              '<span class="nqp-chip">' + L(
                'تختی ' + (tMeta ? tMeta.numUr : num(q.target.takhtiId)) + ': ' + (tMeta ? tMeta.titleUr : ''),
                'Takhti ' + q.target.takhtiId + ': ' + (tMeta ? tMeta.titleEn : ''),
                'Takhti ' + q.target.takhtiId + ': ' + (tMeta ? (tMeta.titleRo || tMeta.titleEn) : '')
              ) + '</span>' +
              '<div>' + L(
                'آواز غور سے سنیں اور درست عربی کارڈ منتخب کریں:',
                'Listen carefully and choose the matching Arabic card:',
                'Aawaz ghaur se sunein aur durust Arabi card muntakhab karein:'
              ) + '</div>' +
              '<div class="nqp-audio-bar">' +
                '<button type="button" class="nqp-btn nqp-btn-primary" data-play-normal>' + visualAudioEqSvg(false) + L('آواز سنیں', 'Play Audio', 'Aawaz Sunein') + '</button>' +
                '<button type="button" class="nqp-btn" data-play-slow>' + icon('slow_motion_video') + L('آہستہ سنیں', 'Slow (0.75x)', 'Aahista Sunein') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="nqp-opts' + (isLong ? '' : ' nqp-opts-2m') + '">' +
              q.options.map(function (opt, idx) {
                return '<button type="button" class="nqp-opt' + (opt.ar.length > 12 ? ' ar-long' : '') + '" data-opt="' + idx + '">' +
                  '<span class="nqp-ar">' + fmtAr(opt.ar, false) + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
            '<div data-fb-slot></div>' +
          '</div>' +
        '</div>';

      var rootEl = container.firstElementChild;
      var playNormalBtn = rootEl ? rootEl.querySelector('[data-play-normal]') : null;
      var optBtns = rootEl ? rootEl.querySelectorAll('[data-opt]') : [];

      timerId = setTimeout(function () {
        playWithEq(playNormalBtn, q.target.ar, { rate: 1, silentBar: true });
      }, 200);

      if (rootEl) {
        rootEl.addEventListener('click', function (e) {
          if (e.target.closest('[data-nqp-back]')) { navigate('hub'); return; }
          var pNorm = e.target.closest('[data-play-normal]');
          if (pNorm) { playWithEq(pNorm, q.target.ar, { rate: 1, silentBar: true }); return; }
          if (e.target.closest('[data-play-slow]')) {
            playWithEq(playNormalBtn, q.target.ar, { rate: 0.72, silentBar: true });
            return;
          }
          if (e.target.closest('[data-next-q]')) { qIdx++; draw(); return; }

          var btn = e.target.closest('[data-opt]');
          if (!btn || answered) return;
          answered = true;
          var idx = Number(btn.getAttribute('data-opt'));
          var chosen = q.options[idx];
          var isOk = chosen.ar === q.target.ar;

          optBtns.forEach(function (b) {
            b.disabled = true;
            var bi = Number(b.getAttribute('data-opt'));
            if (q.options[bi].ar === q.target.ar) b.classList.add('is-correct');
          });

          if (isOk) {
            score++;
            streak++;
            if (streak > bestStreak) bestStreak = streak;
            xpEarned += 10;
            addXp(10);
            sfx('correct');
          } else {
            btn.classList.add('is-wrong');
            streak = 0;
            sfx('wrong');
            missed.push({
              ar: q.target.ar,
              labelUr: tMeta ? ('تختی ' + tMeta.numUr) : '',
              labelRo: 'Takhti ' + q.target.takhtiId,
              labelEn: 'Takhti ' + q.target.takhtiId
            });
            recordMistake({
              key: 'listen:' + normKey(q.target.ar),
              ar: q.target.ar,
              takhtiId: q.target.takhtiId,
              type: 'listen',
              hintUr: q.target.nameUr ? ('نام: ' + q.target.nameUr) : (tMeta ? tMeta.titleUr : ''),
              hintRo: q.target.nameRo ? ('Naam: ' + q.target.nameRo) : (tMeta ? (tMeta.titleRo || tMeta.titleEn) : ''),
              hintEn: q.target.tr ? ('Name: ' + q.target.tr) : (tMeta ? tMeta.titleEn : '')
            });
            playWithEq(playNormalBtn, q.target.ar, { rate: 0.85, silentBar: true });
          }

          var lm = getLetterMeta(q.target.ar);
          var detailHtml = lm
            ? '<div>' + L(
                'حرف: ' + lm.nameUr + ' - ' + lm.makhrajUr,
                'Letter: ' + lm.tr + ' - ' + lm.makhrajEn,
                'Harf: ' + (lm.nameRo || lm.tr) + ' - ' + (lm.makhrajRo || lm.makhrajEn)
              ) + '</div>'
            : (q.target.hintUr
                ? '<div>' + L(
                    q.target.hintUr,
                    q.target.hintEn || tx(q.target.hintUr, 'en'),
                    q.target.hintRo || tx(q.target.hintUr, 'ro')
                  ) + '</div>'
                : '');

          var fbSlot = rootEl.querySelector('[data-fb-slot]');
          fbSlot.innerHTML =
            '<div class="nqp-fb ' + (isOk ? 'ok' : 'err') + '">' +
              '<div class="nqp-fb-head">' +
                renderFeedbackIcon(isOk) +
                '<div>' + (isOk
                  ? L('ما شاء اللہ! بالکل درست جواب۔', 'Correct! Well recognized.', 'MashaAllah! Bilkul durust jawab.')
                  : L('درست لفظ اوپر سبز رنگ میں دکھایا گیا ہے، ایک بار پھر سن لیں۔', 'The correct Arabic card is highlighted in green.', 'Durust lafz oopar sabz rang mein dikhaya gaya hai, ek baar phir sun lein.')) +
                '</div>' +
              '</div>' +
              detailHtml +
              '<div class="nqp-fb-actions">' +
                '<button type="button" class="nqp-btn nqp-btn-primary" data-next-q>' +
                  L(
                    qIdx + 1 < questions.length ? 'اگلا سوال' : 'نتیجہ دیکھیں',
                    qIdx + 1 < questions.length ? 'Next Question' : 'View Summary',
                    qIdx + 1 < questions.length ? 'Agla Sawal' : 'Nateejah Dekhein'
                  ) +
                  icon(nextArrowIcon(), 'nqp-ic-sm') +
                '</button>' +
              '</div>' +
            '</div>';
        });
      }
    }

    draw();
  }

  /* ========================================================================
     8. DRILL 2: MURAKKABAT COMPOUND SPLITTER GAME (compound)
     ======================================================================== */
  var LETTER_SIBLINGS = {
    'ب': ['ت', 'ث', 'ن', 'ی'],
    'ت': ['ب', 'ث', 'ن', 'ی', 'ق'],
    'ث': ['ب', 'ت', 'ن', 'ش'],
    'ن': ['ب', 'ت', 'ث', 'ی', 'ز'],
    'ی': ['ب', 'ت', 'ث', 'ن'],
    'ج': ['ح', 'خ', 'ع'],
    'ح': ['ج', 'خ', 'ع', 'ه'],
    'خ': ['ج', 'ح', 'غ'],
    'د': ['ذ', 'ر', 'ز'],
    'ذ': ['د', 'ر', 'ز'],
    'ر': ['د', 'ذ', 'ز', 'و'],
    'ز': ['د', 'ذ', 'ر', 'ن'],
    'س': ['ش', 'ص', 'ث'],
    'ش': ['س', 'ص', 'ث'],
    'ص': ['ض', 'س', 'ط'],
    'ض': ['ص', 'ط', 'ظ'],
    'ط': ['ظ', 'ص', 'ت'],
    'ظ': ['ط', 'ض', 'ذ'],
    'ع': ['غ', 'ح', 'ء'],
    'غ': ['ع', 'خ', 'ف'],
    'ف': ['ق', 'و', 'غ'],
    'ق': ['ف', 'ك', 'ت'],
    'ك': ['ل', 'ق', 'د'],
    'ل': ['ا', 'ك', 'ن'],
    'م': ['ه', 'و', 'ف'],
    'ه': ['ة', 'م', 'ح'],
    'ة': ['ت', 'ه'],
    'ا': ['ل', 'ء'],
    'و': ['ر', 'ف', 'د'],
    'ء': ['ا', 'ع', 'و']
  };

  function buildCompoundTileBank(parts) {
    var bank = [];
    var seen = {};
    parts.forEach(function (p) {
      if (!seen[p]) { seen[p] = true; bank.push(p); }
    });
    parts.forEach(function (p) {
      var sibs = LETTER_SIBLINGS[p] || [];
      for (var i = 0; i < sibs.length && bank.length < 9; i++) {
        if (!seen[sibs[i]]) { seen[sibs[i]] = true; bank.push(sibs[i]); }
      }
    });
    var fallback = ['ا', 'ب', 'ت', 'ل', 'م', 'ن', 'ی', 'ك', 'ه', 'س'];
    for (var j = 0; j < fallback.length && bank.length < 9; j++) {
      if (!seen[fallback[j]]) { seen[fallback[j]] = true; bank.push(fallback[j]); }
    }
    return shuffle(bank.slice(0, Math.max(8, parts.length + 3)));
  }

  function renderCompoundSplitter(container) {
    var includeImtihan = false;
    var colorClues = true;
    var round = [];
    var qIdx = 0;
    var score = 0;
    var streak = 0;
    var bestStreak = 0;
    var xpEarned = 0;
    var missed = [];
    var speakTimer = null;

    function clearSpeakTimer() {
      if (speakTimer) { clearTimeout(speakTimer); speakTimer = null; }
    }

    registerCleanup(clearSpeakTimer);

    function startRound() {
      clearSpeakTimer();
      var pool = getMurakkabatPool(includeImtihan);
      round = shuffle(pool).slice(0, 10);
      qIdx = 0;
      score = 0;
      streak = 0;
      bestStreak = 0;
      xpEarned = 0;
      missed = [];
      draw();
    }

    function draw() {
      if (qIdx >= round.length) {
        saveQuizBest('compound', score, round.length);
        container.innerHTML = '<div class="nqp-root">' +
          renderTopBar('مرکبات توڑیں', 'Murakkabat Compound Splitter', 'Murakkabat Todein', '', true) +
          '<div data-sum-slot></div></div>';
        bindBack(container);
        renderQuizSummary(container.querySelector('[data-sum-slot]'), {
          score: score,
          total: round.length,
          bestStreak: bestStreak,
          xpEarned: xpEarned,
          missed: missed,
          onRetry: startRound
        });
        return;
      }

      var item = round[qIdx];
      var tiles = buildCompoundTileBank(item.parts);
      var filled = [];
      var hadMistake = false;
      var completedItem = false;
      var pct = Math.round((qIdx / round.length) * 100);

      function paint() {
        var clueHtml = '';
        if (colorClues && item.striped && item.striped.length === item.parts.length) {
          clueHtml = '<div class="nqp-clue-strip" title="' + esc(T('ہردوئی رنگین/سادہ حروف کا اشارہ', 'Hardoi alternating letter clue', 'Hardoi rangeen/saada huroof ka isharah')) + '">' +
            item.striped.map(function (isStr) {
              return '<span class="nqp-clue-dot ' + (isStr ? 'striped' : 'solid') + '"></span>';
            }).join('') +
          '</div>';
        }

        var uniqueParts = [];
        if (completedItem) {
          item.parts.forEach(function (p) {
            if (uniqueParts.indexOf(p) === -1 && uniqueParts.length < 4) uniqueParts.push(p);
          });
        }

        container.innerHTML =
          '<div class="nqp-root">' +
            renderTopBar(
              'مرکبات توڑیں',
              'Murakkabat Splitter',
              'Murakkabat Todein',
              '<span class="nqp-chip">' + esc(num(qIdx + 1) + ' / ' + num(round.length)) + '</span>' +
              renderComboPill(streak),
              true
            ) +
            '<div class="nqp-prog-wrap"><div class="nqp-prog-fill" style="width:' + pct + '%"></div></div>' +
            '<div class="nqp-pills" style="margin-bottom:12px;">' +
              '<button type="button" class="nqp-pill' + (!includeImtihan ? ' active' : '') + '" data-mode="core">' + L('۱۰۶ مرکبات (صفحہ ۱۲-۱۵)', '106 Compounds (p.12-15)', '106 Murakkabat (Safha 12-15)') + '</button>' +
              '<button type="button" class="nqp-pill' + (includeImtihan ? ' active' : '') + '" data-mode="plus">' + L('+ قرآنی امتحان الفاظ', '+ Page 15 Quranic Words', '+ Safha 15 Qurani Alfaz') + '</button>' +
              '<button type="button" class="nqp-pill' + (colorClues ? ' active' : '') + '" data-toggle-clues>' + icon('palette', 'nqp-ic-sm') + L('رنگین اشارہ', 'Color Clues', 'Rangeen Isharah') + '</button>' +
            '</div>' +
            '<div class="nqp-stage">' +
              '<div class="nqp-prompt-box">' +
                '<div>' + L(
                  'اس مرکب لفظ میں ملے ہوئے حروف کو دائیں سے بائیں ترتیب سے منتخب کریں:',
                  'Tap the individual letters in exact right-to-left reading order:',
                  'Is murakkab lafz mein mile hue huroof ko daayein se baayein tarteeb se muntakhab karein:'
                ) + '</div>' +
                '<div class="nqp-hero-ar" data-play-compound style="cursor:pointer;" title="' + esc(T('سننے کے لئے دبائیں', 'Tap to hear', 'Sunne ke liye dabayein')) + '">' +
                  fmtAr(item.ar, false) +
                '</div>' +
                clueHtml +
                '<div class="nqp-audio-bar">' +
                  '<button type="button" class="nqp-btn nqp-btn-sm" data-play-compound>' + visualAudioEqSvg(false) + L('لفظ سنیں', 'Listen', 'Lafz Sunein') + '</button>' +
                  '<button type="button" class="nqp-btn nqp-btn-sm" data-hint-tile' + (completedItem ? ' disabled' : '') + '>' + icon('lightbulb', 'nqp-ic-sm') + L('اشارہ', 'Hint', 'Isharah') + '</button>' +
                  '<button type="button" class="nqp-btn nqp-btn-sm" data-undo-slot' + (filled.length === 0 || completedItem ? ' disabled' : '') + '>' + icon('undo', 'nqp-ic-sm') + L('واپس', 'Undo', 'Wapas') + '</button>' +
                '</div>' +
              '</div>' +

              '<div class="nqp-slots" aria-label="' + esc(T('منتخب حروف', 'Selected letters', 'Muntakhab huroof')) + '">' +
                item.parts.map(function (_, idx) {
                  var isFilled = idx < filled.length;
                  var isCur = idx === filled.length && !completedItem;
                  return '<div class="nqp-slot' + (isFilled ? ' filled' : '') + (isCur ? ' current' : '') + '">' +
                    (isFilled ? '<span class="nqp-ar">' + esc(filled[idx]) + '</span>' : '<span class="nqp-muted">' + esc(num(idx + 1)) + '</span>') +
                  '</div>';
                }).join('') +
              '</div>' +

              (!completedItem
                ? '<div class="nqp-tile-bank">' +
                    tiles.map(function (ch) {
                      var lm = getLetterMeta(ch);
                      return '<button type="button" class="nqp-tile" data-tile="' + esc(ch) + '" aria-label="' + esc(lm ? T(lm.nameUr, lm.tr, lm.nameRo || lm.tr) : ch) + '">' +
                        '<span class="nqp-ar">' + esc(ch) + '</span>' +
                      '</button>';
                    }).join('') +
                  '</div>'
                : '<div class="nqp-fb ok">' +
                    '<div class="nqp-fb-head" style="justify-content:space-between;flex-wrap:wrap;">' +
                      '<div class="nqp-fb-head">' +
                        renderFeedbackIcon(true) +
                        '<div>' + L('شاباش! مکمل تجزیہ:', 'Well done! Complete breakdown:', 'Shaabaash! Mukammal tajziyah:') + '</div>' +
                      '</div>' +
                      '<div class="nqp-ar" style="font-size:32px;">' + esc(item.parts.join(' + ') + ' = ' + item.ar) + '</div>' +
                    '</div>' +
                    '<div class="nqp-anatomy-strip">' +
                      uniqueParts.map(function (partCh) { return visualDotAnatomySvg(partCh); }).join('') +
                    '</div>' +
                    '<div class="nqp-fb-actions">' +
                      '<button type="button" class="nqp-btn nqp-btn-primary" data-next-comp>' +
                        L(
                          qIdx + 1 < round.length ? 'اگلا مرکب' : 'نتیجہ دیکھیں',
                          qIdx + 1 < round.length ? 'Next Compound' : 'View Summary',
                          qIdx + 1 < round.length ? 'Agla Murakkab' : 'Nateejah Dekhein'
                        ) +
                        icon(nextArrowIcon(), 'nqp-ic-sm') +
                      '</button>' +
                    '</div>' +
                  '</div>') +
            '</div>' +
          '</div>';

        var rootEl = container.firstElementChild;
        if (rootEl) {
          rootEl.addEventListener('click', function (e) {
            if (e.target.closest('[data-nqp-back]')) { navigate('hub'); return; }
            var modeBtn = e.target.closest('[data-mode]');
            if (modeBtn) {
              includeImtihan = modeBtn.getAttribute('data-mode') === 'plus';
              sfx('tap');
              startRound();
              return;
            }
            if (e.target.closest('[data-toggle-clues]')) {
              colorClues = !colorClues;
              paint();
              return;
            }
            var playEl = e.target.closest('[data-play-compound]');
            if (playEl) {
              playWithEq(rootEl.querySelector('button[data-play-compound]'), item.ar);
              return;
            }
            if (e.target.closest('[data-undo-slot]')) {
              if (filled.length && !completedItem) {
                filled.pop();
                paint();
              }
              return;
            }
            if (e.target.closest('[data-hint-tile]')) {
              if (completedItem) return;
              hadMistake = true;
              var expectedH = item.parts[filled.length];
              var matchBtn = rootEl.querySelector('[data-tile="' + expectedH + '"]');
              if (matchBtn) {
                matchBtn.classList.add('hint-glow');
                speak(expectedH);
                setTimeout(function () { matchBtn.classList.remove('hint-glow'); }, 1400);
              }
              return;
            }
            if (e.target.closest('[data-next-comp]')) {
              qIdx++;
              draw();
              return;
            }
            var btn = e.target.closest('[data-tile]');
            if (!btn || completedItem) return;
            var ch = btn.getAttribute('data-tile');
            var expected = item.parts[filled.length];
            var match = (ch === expected) || (expected === 'ة' && ch === 'ت');
            if (match) {
              filled.push(expected);
              speak(expected === 'ة' ? 'ت' : expected);
              if (filled.length === item.parts.length) {
                completedItem = true;
                if (!hadMistake) {
                  score++;
                  streak++;
                  if (streak > bestStreak) bestStreak = streak;
                  xpEarned += 12;
                  addXp(12);
                } else {
                  streak = 0;
                  xpEarned += 6;
                  addXp(6);
                  var partsJoined = item.parts.join(' + ');
                  missed.push({ ar: item.ar, labelUr: partsJoined, labelRo: partsJoined, labelEn: partsJoined });
                  recordMistake({
                    key: 'compound:' + normKey(item.ar),
                    ar: item.ar,
                    takhtiId: 2,
                    type: 'compound',
                    hintUr: 'حروف: ' + partsJoined,
                    hintRo: 'Huroof: ' + partsJoined,
                    hintEn: 'Letters: ' + partsJoined
                  });
                }
                sfx('correct');
                clearSpeakTimer();
                speakTimer = setTimeout(function () { speakTimer = null; speak(item.ar); }, 420);
              } else {
                sfx('tap');
              }
              paint();
            } else {
              hadMistake = true;
              sfx('wrong');
              btn.classList.remove('shake');
              void btn.offsetWidth;
              btn.classList.add('shake');
              toast(
                'نقطے اور حرف کا سِرا غور سے دیکھیں',
                'Check the dots and letter shape carefully',
                'Nuqte aur harf ka sira ghaur se dekhein'
              );
            }
          });
        }
      }

      paint();
    }

    startRound();
  }

  /* ========================================================================
     9. DRILL 3: DOTS & SHAPES TRAINER (dots)
     ======================================================================== */
  function buildDotsQuestions(mode, count) {
    var allLetters = (getCurriculum().letters || []).map(function (l) { return l.ar; });
    var joinedBank = getJoinedFormBank();
    var qList = [];

    function makeTransformQ(tr) {
      var opts = [tr.to];
      var fam = shuffle(tr.family.filter(function (x) { return x !== tr.to; }));
      for (var i = 0; i < fam.length && opts.length < 4; i++) opts.push(fam[i]);
      var extra = shuffle(allLetters);
      for (var j = 0; j < extra.length && opts.length < 4; j++) {
        if (opts.indexOf(extra[j]) === -1) opts.push(extra[j]);
      }
      return {
        kind: 'transform',
        heroAr: tr.from,
        qUr: tr.qUr,
        qRo: tr.qRo,
        qEn: tr.qEn,
        answer: tr.to,
        options: shuffle(opts),
        badgeUr: 'نقطوں کی تبدیلی (صفحہ ۵)',
        badgeRo: 'Nuqton ki Tabdeeli (Hardoi Safha 5)',
        badgeEn: 'Dot Transformation (Hardoi p.5)'
      };
    }

    function makeDotCountQ(dc) {
      return {
        kind: 'count',
        heroAr: '',
        qUr: dc.qUr,
        qRo: dc.qRo,
        qEn: dc.qEn,
        answer: dc.ans,
        options: shuffle(dc.opts.slice()),
        badgeUr: 'نقطوں کی پہچان',
        badgeRo: 'Nuqton ki Pehchan',
        badgeEn: 'Dot Count & Position'
      };
    }

    function makeJoinedQ(jf) {
      var opts = [jf.base];
      var sibs = shuffle(LETTER_SIBLINGS[jf.base] || []);
      for (var i = 0; i < sibs.length && opts.length < 4; i++) {
        if (opts.indexOf(sibs[i]) === -1 && sibs[i] !== 'ة') opts.push(sibs[i]);
      }
      var extra = shuffle(allLetters);
      for (var j = 0; j < extra.length && opts.length < 4; j++) {
        if (opts.indexOf(extra[j]) === -1) opts.push(extra[j]);
      }
      return {
        kind: 'joined',
        heroAr: jf.glyph,
        qUr: 'یہ شکل (' + jf.posUr + ') کس مفرد حرف کی ہے؟',
        qRo: 'Yeh shakl (' + jf.posRo + ') kis mufrad harf ki hai?',
        qEn: 'Which isolated letter does this ' + jf.posEn.toLowerCase() + ' belong to?',
        answer: jf.base,
        options: shuffle(opts),
        badgeUr: 'ملی ہوئی شکل (صفحہ ۱۱)',
        badgeRo: 'Mili Hui Shakl (Hardoi Safha 11)',
        badgeEn: 'Joined Letter Form (Hardoi p.11)'
      };
    }

    var tPool = shuffle(DOT_TRANSFORMS);
    var cPool = shuffle(DOT_COUNT_CLUES);
    var jPool = shuffle(joinedBank);

    if (mode === 'transform') {
      qList = tPool.slice(0, count).map(makeTransformQ);
    } else if (mode === 'count') {
      qList = cPool.slice(0, count).map(makeDotCountQ);
    } else if (mode === 'joined') {
      qList = jPool.slice(0, count).map(makeJoinedQ);
    } else {
      var tTake = tPool.slice(0, 4).map(makeTransformQ);
      var cTake = cPool.slice(0, 3).map(makeDotCountQ);
      var jTake = jPool.slice(0, 3).map(makeJoinedQ);
      qList = shuffle(tTake.concat(cTake, jTake)).slice(0, count);
    }
    return qList;
  }

  function renderDotsShapes(container) {
    var mode = 'mix';
    var questions = [];
    var qIdx = 0;
    var score = 0;
    var streak = 0;
    var bestStreak = 0;
    var xpEarned = 0;
    var missed = [];

    function start() {
      questions = buildDotsQuestions(mode, 10);
      qIdx = 0;
      score = 0;
      streak = 0;
      bestStreak = 0;
      xpEarned = 0;
      missed = [];
      draw();
    }

    function draw() {
      if (qIdx >= questions.length) {
        saveQuizBest('dots_' + mode, score, questions.length);
        container.innerHTML = '<div class="nqp-root">' +
          renderTopBar('نقطے اور شکلیں', 'Dots & Shapes Trainer', 'Nuqte aur Shaklein', '', true) +
          '<div data-sum-slot></div></div>';
        bindBack(container);
        renderQuizSummary(container.querySelector('[data-sum-slot]'), {
          score: score,
          total: questions.length,
          bestStreak: bestStreak,
          xpEarned: xpEarned,
          missed: missed,
          onRetry: start
        });
        return;
      }

      var q = questions[qIdx];
      var answered = false;
      var pct = Math.round((qIdx / questions.length) * 100);

      container.innerHTML =
        '<div class="nqp-root">' +
          renderTopBar(
            'نقطے اور شکلیں',
            'Dots & Shapes',
            'Nuqte aur Shaklein',
            '<span class="nqp-chip">' + esc(num(qIdx + 1) + ' / ' + num(questions.length)) + '</span>' +
            renderComboPill(streak),
            true
          ) +
          '<div class="nqp-prog-wrap"><div class="nqp-prog-fill" style="width:' + pct + '%"></div></div>' +
          '<div class="nqp-pills" style="margin-bottom:12px;">' +
            '<button type="button" class="nqp-pill' + (mode === 'mix' ? ' active' : '') + '" data-dmode="mix">' + L('مخلوط', 'Mix', 'Makhloot') + '</button>' +
            '<button type="button" class="nqp-pill' + (mode === 'transform' ? ' active' : '') + '" data-dmode="transform">' + L('نقطوں کی تبدیلی', 'Dot Transform', 'Nuqton ki Tabdeeli') + '</button>' +
            '<button type="button" class="nqp-pill' + (mode === 'count' ? ' active' : '') + '" data-dmode="count">' + L('نقطوں کی گنتی', 'Dot Count', 'Nuqton ki Ginti') + '</button>' +
            '<button type="button" class="nqp-pill' + (mode === 'joined' ? ' active' : '') + '" data-dmode="joined">' + L('ملی ہوئی شکلیں', 'Joined Forms', 'Mili Hui Shaklein') + '</button>' +
          '</div>' +
          '<div class="nqp-stage">' +
            '<div class="nqp-prompt-box">' +
              '<span class="nqp-chip">' + L(q.badgeUr, q.badgeEn, q.badgeRo) + '</span>' +
              (q.heroAr ? '<div class="nqp-hero-ar">' + esc(q.heroAr) + '</div>' : '') +
              '<div style="max-width:600px;">' + L(q.qUr, q.qEn, q.qRo) + '</div>' +
            '</div>' +
            '<div class="nqp-opts nqp-opts-2m">' +
              q.options.map(function (ch) {
                return '<button type="button" class="nqp-opt" data-dopt="' + esc(ch) + '">' +
                  '<span class="nqp-ar">' + esc(ch) + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
            '<div data-fb-slot></div>' +
          '</div>' +
        '</div>';

      var rootEl = container.firstElementChild;
      var btns = rootEl ? rootEl.querySelectorAll('[data-dopt]') : [];

      if (rootEl) {
        rootEl.addEventListener('click', function (e) {
          if (e.target.closest('[data-nqp-back]')) { navigate('hub'); return; }
          var dm = e.target.closest('[data-dmode]');
          if (dm) {
            mode = dm.getAttribute('data-dmode');
            sfx('tap');
            start();
            return;
          }
          var playAns = e.target.closest('[data-play-ans]');
          if (playAns) { playWithEq(playAns, q.answer); return; }
          if (e.target.closest('[data-next-q]')) { qIdx++; draw(); return; }

          var btn = e.target.closest('[data-dopt]');
          if (!btn || answered) return;
          answered = true;
          var chosen = btn.getAttribute('data-dopt');
          var isOk = chosen === q.answer;
          var lm = getLetterMeta(q.answer);

          btns.forEach(function (b) {
            b.disabled = true;
            if (b.getAttribute('data-dopt') === q.answer) b.classList.add('is-correct');
          });

          speak(q.answer);

          if (isOk) {
            score++;
            streak++;
            if (streak > bestStreak) bestStreak = streak;
            xpEarned += 10;
            addXp(10);
            sfx('correct');
          } else {
            btn.classList.add('is-wrong');
            streak = 0;
            sfx('wrong');
            missed.push({
              ar: q.answer,
              labelUr: lm ? lm.nameUr : q.answer,
              labelRo: lm ? (lm.nameRo || lm.tr) : q.answer,
              labelEn: lm ? lm.tr : q.answer
            });
            recordMistake({
              key: 'dots:' + normKey(q.answer),
              ar: q.answer,
              takhtiId: 1,
              type: 'dots',
              hintUr: q.qUr + ' -> ' + (lm ? lm.nameUr : q.answer),
              hintRo: q.qRo + ' -> ' + (lm ? (lm.nameRo || lm.tr) : q.answer),
              hintEn: q.qEn + ' -> ' + (lm ? lm.tr : q.answer)
            });
          }

          var fb = rootEl.querySelector('[data-fb-slot]');
          fb.innerHTML =
            '<div class="nqp-fb ' + (isOk ? 'ok' : 'err') + '">' +
              '<div class="nqp-fb-head">' +
                renderFeedbackIcon(isOk) +
                '<div>' + (isOk
                  ? L('درست جواب! شاباش!', 'Correct! Spot on!', 'Durust jawab! Shaabaash!')
                  : L(
                      'درست حرف ' + (lm ? lm.nameUr : q.answer) + ' ہے:',
                      'The correct letter is ' + (lm ? lm.tr : q.answer) + ':',
                      'Durust harf ' + (lm ? (lm.nameRo || lm.tr) : q.answer) + ' hai:'
                    )) + '</div>' +
              '</div>' +
              '<div class="nqp-anatomy-wrap">' + visualDotAnatomySvg(q.answer) + '</div>' +
              (lm ? '<div>' + L('مخرج: ' + lm.makhrajUr, 'Makhraj: ' + lm.makhrajEn, 'Makhraj: ' + (lm.makhrajRo || lm.makhrajEn)) + '</div>' : '') +
              '<div class="nqp-fb-actions">' +
                '<button type="button" class="nqp-btn nqp-btn-sm" data-play-ans>' + visualAudioEqSvg(false) + L('سنیں', 'Listen', 'Sunein') + '</button>' +
                '<button type="button" class="nqp-btn nqp-btn-primary" data-next-q>' +
                  L(
                    qIdx + 1 < questions.length ? 'اگلا سوال' : 'نتیجہ دیکھیں',
                    qIdx + 1 < questions.length ? 'Next' : 'Summary',
                    qIdx + 1 < questions.length ? 'Agla Sawal' : 'Nateejah Dekhein'
                  ) +
                  icon(nextArrowIcon(), 'nqp-ic-sm') +
                '</button>' +
              '</div>' +
            '</div>';
        });
      }
    }

    start();
  }

  /* ========================================================================
     10. DRILL 4: TAJWEED RULE DETECTIVE (tajweed)
     ======================================================================== */
  var TAJWEED_PACKS = {
    all: { ur: 'تمام قواعد', ro: 'Tamaam Qawaid', en: 'All Rules', rules: null },
    noon: { ur: 'نون ساکن و تنوین', ro: 'Noon Sakin o Tanween', en: 'Noon Sakinah', rules: ['izhar', 'ikhfa', 'iqlab', 'idgham_ghunnah', 'idgham_bila'] },
    madd_ra: { ur: 'را، مدّات و قلقلہ', ro: 'Raa, Maddat o Qalqalah', en: 'Raa, Madd & Qalqalah', rules: ['ra_heavy', 'ra_light', 'madd_muttasil', 'madd_munfasil', 'madd_lazim', 'qalqalah', 'tashdeed_ghunnah'] },
    lam_meem: { ur: 'لام، اللّٰہ و میم ساکن', ro: 'Laam, Allah o Meem Sakin', en: 'Laam, Allah & Meem', rules: ['qamari', 'shamsi', 'allah_heavy', 'allah_light', 'idgham_shafawi', 'ikhfa_shafawi', 'izhar_shafawi'] }
  };

  function pickContrastingRules(ruleId, phraseAr) {
    var rule = TAJWEED_RULES[ruleId];
    var presentRules = phraseAr ? detectApplicableTajweedRuleIds(phraseAr) : {};
    var allIds = Object.keys(TAJWEED_RULES).filter(function (k) {
      return k !== ruleId && !presentRules[k];
    });
    // Safety fallback if a very long phrase triggered nearly everything
    if (allIds.length < 3) {
      allIds = Object.keys(TAJWEED_RULES).filter(function (k) { return k !== ruleId; });
    }
    var sameGroup = shuffle(allIds.filter(function (k) { return TAJWEED_RULES[k].group === rule.group; }));
    var others = shuffle(allIds.filter(function (k) { return TAJWEED_RULES[k].group !== rule.group; }));
    var distractors = sameGroup.slice(0, 2);
    while (distractors.length < 3 && others.length) distractors.push(others.shift());
    while (distractors.length < 3 && sameGroup.length > distractors.length) {
      var cand = sameGroup[distractors.length];
      if (distractors.indexOf(cand) === -1) distractors.push(cand);
    }
    return shuffle([ruleId].concat(distractors.slice(0, 3)));
  }

  function renderTajweedDetective(container) {
    var packKey = 'all';
    var questions = [];
    var qIdx = 0;
    var score = 0;
    var streak = 0;
    var bestStreak = 0;
    var xpEarned = 0;
    var missed = [];
    var scopeFallbackNote = false;

    function start() {
      var fullPool = getTajweedPool();
      var scopedIds = getScopeTakhtiIds();
      var pool = fullPool;

      if (packKey !== 'all' && TAJWEED_PACKS[packKey].rules) {
        var allowed = TAJWEED_PACKS[packKey].rules;
        pool = fullPool.filter(function (x) { return allowed.indexOf(x.ruleId) !== -1; });
        scopeFallbackNote = false;
      } else if (_scopeMode === 'takhti' || _scopeMode === 'studied') {
        var filtered = fullPool.filter(function (x) { return scopedIds.indexOf(x.takhtiId) !== -1; });
        if (filtered.length >= 4) {
          pool = filtered;
          scopeFallbackNote = false;
        } else {
          pool = fullPool;
          scopeFallbackNote = true;
        }
      } else {
        scopeFallbackNote = false;
      }

      var picked = shuffle(pool).slice(0, 10);
      questions = picked.map(function (item) {
        return {
          ar: item.ar,
          ruleId: item.ruleId,
          takhtiId: item.takhtiId,
          optionIds: pickContrastingRules(item.ruleId, item.ar)
        };
      });
      qIdx = 0;
      score = 0;
      streak = 0;
      bestStreak = 0;
      xpEarned = 0;
      missed = [];
      draw();
    }

    function draw() {
      if (qIdx >= questions.length) {
        saveQuizBest('tajweed_' + packKey, score, questions.length);
        container.innerHTML = '<div class="nqp-root">' +
          renderTopBar('تجوید پہچانیں', 'Tajweed Rule Detective', 'Tajweed Pehchanein', '', true) +
          '<div data-sum-slot></div></div>';
        bindBack(container);
        renderQuizSummary(container.querySelector('[data-sum-slot]'), {
          score: score,
          total: questions.length,
          bestStreak: bestStreak,
          xpEarned: xpEarned,
          missed: missed,
          onRetry: start
        });
        return;
      }

      var q = questions[qIdx];
      var rule = TAJWEED_RULES[q.ruleId];
      var answered = false;
      var pct = Math.round((qIdx / questions.length) * 100);

      container.innerHTML =
        '<div class="nqp-root">' +
          renderTopBar(
            'تجوید پہچانیں',
            'Tajweed Detective',
            'Tajweed Pehchanein',
            '<span class="nqp-chip">' + esc(num(qIdx + 1) + ' / ' + num(questions.length)) + '</span>' +
            renderComboPill(streak),
            true
          ) +
          '<div class="nqp-prog-wrap"><div class="nqp-prog-fill" style="width:' + pct + '%"></div></div>' +
          '<div class="nqp-pills" style="margin-bottom:12px;">' +
            Object.keys(TAJWEED_PACKS).map(function (pk) {
              var pObj = TAJWEED_PACKS[pk];
              return '<button type="button" class="nqp-pill' + (packKey === pk ? ' active' : '') + '" data-tpack="' + pk + '">' +
                L(pObj.ur, pObj.en, pObj.ro) +
              '</button>';
            }).join('') +
          '</div>' +
          (scopeFallbackNote
            ? '<div class="nqp-muted" style="margin-bottom:10px;">' + L(
                'نوٹ: تمام تجوید تختیوں (۹ تا ۲۴) سے سوالات شامل کئے گئے ہیں۔',
                'Note: Including verified Tajweed phrases across Takhtis 9 to 24.',
                'Note: Tamaam Tajweed takhtiyon (9 se 24) se sawalat shamil kiye gaye hain.'
              ) + '</div>'
            : '') +
          '<div class="nqp-stage">' +
            '<div class="nqp-prompt-box">' +
              '<div>' + L(
                'اس قرآنی مثال کو سنیں اور پہچانیں کہ اس میں کون سا تجویدی قاعدہ لاگو ہو رہا ہے:',
                'Listen to this verified Qaida phrase and identify the Tajweed rule:',
                'Is Qurani misaal ko sunein aur pehchanein ke is mein kaun sa Tajweed qaidah laagu ho raha hai:'
              ) + '</div>' +
              '<div class="nqp-hero-ar' + (q.ar.length > 14 ? ' long' : '') + '" data-tj-phrase style="cursor:pointer;">' + fmtAr(q.ar, false) + '</div>' +
              '<div class="nqp-audio-bar">' +
                '<button type="button" class="nqp-btn nqp-btn-sm" data-play-tj>' + visualAudioEqSvg(false) + L('مثال سنیں', 'Listen', 'Misaal Sunein') + '</button>' +
                '<button type="button" class="nqp-btn nqp-btn-sm" data-play-tj-slow>' + icon('slow_motion_video', 'nqp-ic-sm') + L('آہستہ سنیں', 'Slow', 'Aahista Sunein') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="nqp-opts">' +
              q.optionIds.map(function (oid) {
                var rObj = TAJWEED_RULES[oid];
                return '<button type="button" class="nqp-opt" data-tjopt="' + oid + '">' +
                  L(rObj.nameUr, rObj.nameEn, rObj.nameRo) +
                '</button>';
              }).join('') +
            '</div>' +
            '<div data-fb-slot></div>' +
          '</div>' +
        '</div>';

      var rootEl = container.firstElementChild;
      var phraseEl = rootEl ? rootEl.querySelector('[data-tj-phrase]') : null;
      var playTjBtn = rootEl ? rootEl.querySelector('[data-play-tj]') : null;
      var btns = rootEl ? rootEl.querySelectorAll('[data-tjopt]') : [];

      if (rootEl) {
        rootEl.addEventListener('click', function (e) {
          if (e.target.closest('[data-nqp-back]')) { navigate('hub'); return; }
          var tp = e.target.closest('[data-tpack]');
          if (tp) {
            packKey = tp.getAttribute('data-tpack');
            sfx('tap');
            start();
            return;
          }
          if (e.target.closest('[data-tj-phrase]') || e.target.closest('[data-play-tj]')) {
            playWithEq(playTjBtn, q.ar, { silentBar: true });
            return;
          }
          if (e.target.closest('[data-play-tj-slow]')) {
            playWithEq(playTjBtn, q.ar, { rate: 0.72, silentBar: true });
            return;
          }
          var openT = e.target.closest('[data-open-takhti]');
          if (openT) { openTakhti(Number(openT.getAttribute('data-open-takhti')) || q.takhtiId); return; }
          if (e.target.closest('[data-next-q]')) { qIdx++; draw(); return; }

          var btn = e.target.closest('[data-tjopt]');
          if (!btn || answered) return;
          answered = true;
          var chosen = btn.getAttribute('data-tjopt');
          var isOk = chosen === q.ruleId;

          // Always force Tajweed colors on reveal even if global state.tajweed is false!
          if (phraseEl) phraseEl.innerHTML = fmtArForcedTajweed(q.ar);

          btns.forEach(function (b) {
            b.disabled = true;
            if (b.getAttribute('data-tjopt') === q.ruleId) b.classList.add('is-correct');
          });

          if (isOk) {
            score++;
            streak++;
            if (streak > bestStreak) bestStreak = streak;
            xpEarned += 12;
            addXp(12);
            sfx('correct');
          } else {
            btn.classList.add('is-wrong');
            streak = 0;
            sfx('wrong');
            missed.push({ ar: q.ar, labelUr: rule.nameUr, labelRo: rule.nameRo, labelEn: rule.nameEn });
            recordMistake({
              key: 'tajweed:' + normKey(q.ar),
              ar: q.ar,
              takhtiId: q.takhtiId,
              type: 'tajweed',
              hintUr: rule.nameUr + ': ' + rule.descUr,
              hintRo: rule.nameRo + ': ' + rule.descRo,
              hintEn: rule.nameEn + ': ' + rule.descEn
            });
          }

          playWithEq(playTjBtn, q.ar, { silentBar: true });

          var fb = rootEl.querySelector('[data-fb-slot]');
          fb.innerHTML =
            '<div class="nqp-fb ' + (isOk ? 'ok' : 'err') + '">' +
              '<div class="nqp-fb-head">' +
                renderFeedbackIcon(isOk) +
                '<div><strong>' + L(rule.nameUr, rule.nameEn, rule.nameRo) + '</strong></div>' +
              '</div>' +
              '<div>' + L(rule.descUr, rule.descEn, rule.descRo) + '</div>' +
              '<div class="nqp-fb-actions">' +
                '<button type="button" class="nqp-btn nqp-btn-sm" data-open-takhti="' + q.takhtiId + '">' +
                  icon('menu_book', 'nqp-ic-sm') + L('تختی ' + num(q.takhtiId) + ' کھولیں', 'Open Takhti ' + q.takhtiId, 'Takhti ' + q.takhtiId + ' Kholein') +
                '</button>' +
                '<button type="button" class="nqp-btn nqp-btn-primary" data-next-q>' +
                  L(
                    qIdx + 1 < questions.length ? 'اگلا سوال' : 'نتیجہ دیکھیں',
                    qIdx + 1 < questions.length ? 'Next' : 'Summary',
                    qIdx + 1 < questions.length ? 'Agla Sawal' : 'Nateejah Dekhein'
                  ) +
                  icon(nextArrowIcon(), 'nqp-ic-sm') +
                '</button>' +
              '</div>' +
            '</div>';
        });
      }
    }

    start();
  }

  /* ========================================================================
     11. DRILL 5: RASM-UL-KHAT & WAQF MASTER (rasm_waqf)
     ======================================================================== */
  function buildRasmWaqfQuestions(mode, count) {
    var rasm = getCurriculum().rasmulKhat || [];
    var waqf = getCurriculum().waqfSigns || [];
    var out = [];

    function makeRasmQ(it) {
      var dists = buildRasmDistractors(it, rasm);
      return {
        kind: 'rasm',
        written: it.written,
        pronounced: it.pronounced,
        refUr: it.referenceUr || '',
        options: shuffle([it.pronounced].concat(dists))
      };
    }

    function makeWaqfQ(it) {
      var wt = getWaqfText(it);
      var others = shuffle(waqf.filter(function (w) { return w.symbol !== it.symbol && w.explanationUr !== it.explanationUr; })).slice(0, 3);
      return {
        kind: 'waqf',
        symbol: it.symbol,
        answerUr: wt.ur,
        answerRo: wt.ro,
        answerEn: wt.en,
        options: shuffle([it].concat(others)).map(function (w) {
          var wTxt = getWaqfText(w);
          return { symbol: w.symbol, ur: wTxt.ur, ro: wTxt.ro, en: wTxt.en };
        })
      };
    }

    if (mode === 'rasm') {
      out = shuffle(rasm).slice(0, count).map(makeRasmQ);
    } else if (mode === 'waqf') {
      out = shuffle(waqf).slice(0, count).map(makeWaqfQ);
    } else {
      var rPart = shuffle(rasm).slice(0, Math.ceil(count / 2)).map(makeRasmQ);
      var wPart = shuffle(waqf).slice(0, Math.floor(count / 2)).map(makeWaqfQ);
      for (var i = 0; i < Math.max(rPart.length, wPart.length); i++) {
        if (rPart[i]) out.push(rPart[i]);
        if (wPart[i]) out.push(wPart[i]);
      }
      out = out.slice(0, count);
    }
    return out;
  }

  function renderRasmWaqf(container) {
    var mode = 'mix';
    var questions = [];
    var qIdx = 0;
    var score = 0;
    var streak = 0;
    var bestStreak = 0;
    var xpEarned = 0;
    var missed = [];

    function start() {
      questions = buildRasmWaqfQuestions(mode, 10);
      qIdx = 0;
      score = 0;
      streak = 0;
      bestStreak = 0;
      xpEarned = 0;
      missed = [];
      draw();
    }

    function draw() {
      if (qIdx >= questions.length) {
        saveQuizBest('rasm_waqf_' + mode, score, questions.length);
        container.innerHTML = '<div class="nqp-root">' +
          renderTopBar('رسم الخط اور وقف', 'Orthography & Waqf', 'Rasm-ul-Khat aur Waqf', '', true) +
          '<div data-sum-slot></div></div>';
        bindBack(container);
        renderQuizSummary(container.querySelector('[data-sum-slot]'), {
          score: score,
          total: questions.length,
          bestStreak: bestStreak,
          xpEarned: xpEarned,
          missed: missed,
          onRetry: start
        });
        return;
      }

      var q = questions[qIdx];
      var answered = false;
      var pct = Math.round((qIdx / questions.length) * 100);

      var promptHtml = '';
      var optsHtml = '';

      if (q.kind === 'rasm') {
        var refRo = q.refUr ? tx(q.refUr, 'ro') : '';
        var refEn = q.refUr ? tx(q.refUr, 'en') : '';
        promptHtml =
          '<span class="nqp-chip">' + L('رسم الخط (تختی ۲۵)', 'Rasm-ul-Khat (Takhti 25)', 'Rasm-ul-Khat (Takhti 25)') + '</span>' +
          '<div>' + L(
            'قرآن مجید میں اس طرح لکھا ہوا لفظ کس طرح پڑھا جائے گا؟',
            'How is this Quranic written form pronounced?',
            'Quran-e-Majeed mein is tarah likha hua lafz kis tarah parha jaayega?'
          ) + '</div>' +
          '<div class="nqp-hero-ar long">' + fmtAr(q.written, false) + '</div>' +
          (q.refUr ? '<span class="nqp-muted">' + L('حوالہ: ' + q.refUr, 'Ref: ' + refEn, 'Hawalah: ' + refRo) + '</span>' : '');

        optsHtml = '<div class="nqp-opts">' +
          q.options.map(function (opt, idx) {
            return '<button type="button" class="nqp-opt ar-long" data-rwopt="' + idx + '">' +
              '<span class="nqp-ar">' + fmtAr(opt, false) + '</span>' +
            '</button>';
          }).join('') +
        '</div>';
      } else {
        promptHtml =
          '<span class="nqp-chip">' + L('علاماتِ وقف (تختی ۲۶)', 'Alamat-e-Waqf (Takhti 26)', 'Alamat-e-Waqf (Takhti 26)') + '</span>' +
          '<div>' + L(
            'قرآن مجید میں اس علامتِ وقف کا درست حکم کیا ہے؟',
            'What is the exact stopping ruling for this Quranic Waqf sign?',
            'Quran-e-Majeed mein is Alamat-e-Waqf ka durust hukm kya hai?'
          ) + '</div>' +
          '<div class="nqp-waqf-medallion"><span class="nqp-ar">' + esc(q.symbol) + '</span></div>';

        optsHtml = '<div class="nqp-opts nqp-opts-1">' +
          q.options.map(function (opt, idx) {
            return '<button type="button" class="nqp-opt" data-rwopt="' + idx + '" style="min-height:66px;align-items:flex-start;text-align:start;">' +
              L(opt.ur, opt.en, opt.ro) +
            '</button>';
          }).join('') +
        '</div>';
      }

      container.innerHTML =
        '<div class="nqp-root">' +
          renderTopBar(
            'رسم الخط اور وقف',
            'Orthography & Waqf',
            'Rasm-ul-Khat aur Waqf',
            '<span class="nqp-chip">' + esc(num(qIdx + 1) + ' / ' + num(questions.length)) + '</span>' +
            renderComboPill(streak),
            true
          ) +
          '<div class="nqp-prog-wrap"><div class="nqp-prog-fill" style="width:' + pct + '%"></div></div>' +
          '<div class="nqp-pills" style="margin-bottom:12px;">' +
            '<button type="button" class="nqp-pill' + (mode === 'mix' ? ' active' : '') + '" data-rwmode="mix">' + L('مخلوط چیلنج', 'Mix', 'Makhloot Challenge') + '</button>' +
            '<button type="button" class="nqp-pill' + (mode === 'rasm' ? ' active' : '') + '" data-rwmode="rasm">' + L('رسم الخط (۲۸)', 'Rasm-ul-Khat (28)', 'Rasm-ul-Khat (28)') + '</button>' +
            '<button type="button" class="nqp-pill' + (mode === 'waqf' ? ' active' : '') + '" data-rwmode="waqf">' + L('علاماتِ وقف (۱۶)', 'Waqf Signs (16)', 'Alamat-e-Waqf (16)') + '</button>' +
          '</div>' +
          '<div class="nqp-stage">' +
            '<div class="nqp-prompt-box">' + promptHtml + '</div>' +
            optsHtml +
            '<div data-fb-slot></div>' +
          '</div>' +
        '</div>';

      var rootEl = container.firstElementChild;
      var btns = rootEl ? rootEl.querySelectorAll('[data-rwopt]') : [];

      if (rootEl) {
        rootEl.addEventListener('click', function (e) {
          if (e.target.closest('[data-nqp-back]')) { navigate('hub'); return; }
          var rwm = e.target.closest('[data-rwmode]');
          if (rwm) {
            mode = rwm.getAttribute('data-rwmode');
            sfx('tap');
            start();
            return;
          }
          var pBtn = e.target.closest('[data-play-rw]');
          if (pBtn && q.kind === 'rasm') { playWithEq(pBtn, q.pronounced); return; }
          if (e.target.closest('[data-next-q]')) { qIdx++; draw(); return; }

          var btn = e.target.closest('[data-rwopt]');
          if (!btn || answered) return;
          answered = true;
          var idx = Number(btn.getAttribute('data-rwopt'));
          var isOk = q.kind === 'rasm'
            ? (q.options[idx] === q.pronounced)
            : (q.options[idx].symbol === q.symbol);

          btns.forEach(function (b) {
            b.disabled = true;
            var bi = Number(b.getAttribute('data-rwopt'));
            var match = q.kind === 'rasm' ? (q.options[bi] === q.pronounced) : (q.options[bi].symbol === q.symbol);
            if (match) b.classList.add('is-correct');
          });

          if (q.kind === 'rasm') speak(q.pronounced);

          if (isOk) {
            score++;
            streak++;
            if (streak > bestStreak) bestStreak = streak;
            xpEarned += 12;
            addXp(12);
            sfx('correct');
          } else {
            btn.classList.add('is-wrong');
            streak = 0;
            sfx('wrong');
            if (q.kind === 'rasm') {
              missed.push({
                ar: q.pronounced,
                labelUr: 'لکھا ہوا: ' + q.written,
                labelRo: 'Likha hua: ' + q.written,
                labelEn: 'Written: ' + q.written
              });
              recordMistake({
                key: 'rasm:' + normKey(q.written),
                ar: q.written,
                takhtiId: 25,
                type: 'rasm',
                hintUr: 'پڑھا جائے گا: ' + q.pronounced,
                hintRo: 'Parha jaayega: ' + q.pronounced,
                hintEn: 'Pronounced: ' + q.pronounced
              });
            } else {
              missed.push({ ar: q.symbol, labelUr: q.answerUr, labelRo: q.answerRo, labelEn: q.answerEn });
              recordMistake({
                key: 'waqf:' + normKey(q.symbol),
                ar: q.symbol,
                takhtiId: 26,
                type: 'waqf',
                hintUr: q.answerUr,
                hintRo: q.answerRo,
                hintEn: q.answerEn
              });
            }
          }

          var fb = rootEl.querySelector('[data-fb-slot]');
          var detailHtml = q.kind === 'rasm'
            ? '<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;">' +
                '<span>' + L('لکھا ہوا:', 'Written:', 'Likha hua:') + ' <span class="nqp-ar" style="font-size:28px;">' + fmtAr(q.written, false) + '</span></span>' +
                '<span>' + L('پڑھا ہوا:', 'Pronounced:', 'Parha hua:') + ' <span class="nqp-ar" style="font-size:28px;">' + fmtAr(q.pronounced, true) + '</span></span>' +
              '</div>'
            : '<div>' + L(q.answerUr, q.answerEn, q.answerRo) + '</div>';

          fb.innerHTML =
            '<div class="nqp-fb ' + (isOk ? 'ok' : 'err') + '">' +
              '<div class="nqp-fb-head">' +
                renderFeedbackIcon(isOk) +
                '<div>' + (isOk
                  ? L('ما شاء اللہ! بالکل درست۔', 'Correct!', 'MashaAllah! Bilkul durust.')
                  : L('غور سے دیکھیں اور یاد رکھیں:', 'Review the exact Hardoi ruling:', 'Ghaur se dekhein aur yaad rakhein:')) + '</div>' +
              '</div>' +
              detailHtml +
              '<div class="nqp-fb-actions">' +
                (q.kind === 'rasm' ? '<button type="button" class="nqp-btn nqp-btn-sm" data-play-rw>' + visualAudioEqSvg(false) + L('تلفظ سنیں', 'Listen', 'Talaffuz Sunein') + '</button>' : '') +
                '<button type="button" class="nqp-btn nqp-btn-primary" data-next-q>' +
                  L(
                    qIdx + 1 < questions.length ? 'اگلا سوال' : 'نتیجہ دیکھیں',
                    qIdx + 1 < questions.length ? 'Next' : 'Summary',
                    qIdx + 1 < questions.length ? 'Agla Sawal' : 'Nateejah Dekhein'
                  ) +
                  icon(nextArrowIcon(), 'nqp-ic-sm') +
                '</button>' +
              '</div>' +
            '</div>';
        });
      }
    }

    start();
  }

  /* ========================================================================
     12. DRILL 6: SMART SRS FLASHCARDS & MISTAKE VAULT (flashcards)
     ======================================================================== */
  function enrichCard(raw) {
    var lm = getLetterMeta(raw.ar);
    var t = getTakhti(raw.takhtiId || 1);
    var detailUr = raw.hintUr || '';
    var detailRo = raw.hintRo || (raw.hintUr ? tx(raw.hintUr, 'ro') : '');
    var detailEn = raw.hintEn || (raw.hintUr ? tx(raw.hintUr, 'en') : '');
    var titleUr = lm ? lm.nameUr : (raw.badgeUr || (t ? t.titleUr : ''));
    var titleRo = lm ? (lm.nameRo || lm.tr) : (raw.badgeRo || (t ? (t.titleRo || t.titleEn) : ''));
    var titleEn = lm ? lm.tr : (raw.badgeEn || (t ? t.titleEn : ''));

    if (lm) {
      detailUr = lm.makhrajUr + (lm.heavy ? ' (حروفِ مستعلیہ: پُر/موٹا)' : '');
      detailRo = (lm.makhrajRo || lm.makhrajEn) + (lm.heavy ? ' (Huroof-e-Musta\'liyah: Pur/Mota)' : '');
      detailEn = lm.makhrajEn + (lm.heavy ? ' (Heavy / Musta\'liyah letter)' : '');
    } else if (raw.parts && raw.parts.length >= 2) {
      var joined = raw.parts.join(' + ');
      detailUr = 'الگ الگ حروف: ' + joined;
      detailRo = 'Alag alag huroof: ' + joined;
      detailEn = 'Component letters: ' + joined;
    } else if (!detailUr && t) {
      detailUr = t.goalUr || t.titleUr;
      detailRo = t.goalRo || t.titleRo || t.titleEn;
      detailEn = t.goalEn || t.titleEn;
    }

    return {
      key: raw.key || ('scope:' + (raw.takhtiId || 1) + ':' + normKey(raw.ar)),
      ar: raw.ar,
      takhtiId: Number(raw.takhtiId || 1),
      isMistake: !!raw.isMistake,
      srsOk: Number(raw.srsOk || 0),
      titleUr: titleUr,
      titleRo: titleRo,
      titleEn: titleEn,
      detailUr: detailUr,
      detailRo: detailRo,
      detailEn: detailEn
    };
  }

  function renderFlashcards(container) {
    var mistakes = getMistakesList();
    var deckMode = mistakes.length > 0 ? 'mistakes' : 'scope';
    var deck = [];
    var flipped = false;
    var masteredCount = 0;

    function buildDeck() {
      flipped = false;
      masteredCount = 0;
      var curMistakes = getMistakesList();
      if (deckMode === 'mistakes') {
        deck = curMistakes.map(function (m) {
          m.isMistake = true;
          return enrichCard(m);
        });
      } else {
        var mCards = curMistakes.map(function (m) {
          m.isMistake = true;
          return enrichCard(m);
        });
        var seenAr = {};
        mCards.forEach(function (c) { seenAr[c.ar] = true; });
        var scopePool = shuffle(getScopeItems()).filter(function (x) { return !seenAr[x.ar]; }).slice(0, 18);
        var sCards = scopePool.map(function (x) {
          x.isMistake = false;
          return enrichCard(x);
        });
        deck = mCards.concat(sCards);
      }
      draw();
    }

    function draw() {
      var curMistakes = getMistakesList();
      var card = deck[0];

      var bodyHtml = '';
      if (!card) {
        bodyHtml =
          '<div class="nqp-stage">' +
            '<div class="nqp-summary">' +
              '<span class="nqp-badge-ic emerald" style="width:64px;height:64px;">' + icon('verified', 'nqp-ic-lg') + '</span>' +
              '<div>' + (deckMode === 'mistakes'
                ? L('الحمد للہ! آپ کا کمزور مقامات کا خانہ بالکل صاف ہے!', 'Alhamdulillah! Your Weak Spots Vault is completely clear!', 'Alhamdulillah! Aap ka Kamzor Maqamaat ka khana bilkul saaf hai!')
                : L('ما شاء اللہ! تمام کارڈز کی مشق مکمل ہو گئی!', 'MashaAllah! You reviewed the entire deck!', 'MashaAllah! Tamaam cards ki mashq mukammal ho gayi!')) +
              '</div>' +
              '<div class="nqp-pills" style="justify-content:center;">' +
                '<button type="button" class="nqp-btn nqp-btn-primary" data-fc-scope>' + icon('style', 'nqp-ic-sm') + L('اسباق کے کارڈز پڑھیں', 'Study Scope Deck', 'Asbaaq ke Cards Parhein') + '</button>' +
                '<button type="button" class="nqp-btn" data-nqp-back>' + icon('home', 'nqp-ic-sm') + L('مرکزِ مشق', 'Practice Hub', 'Markaz-e-Mashq') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>';
      } else {
        var t = getTakhti(card.takhtiId);
        bodyHtml =
          '<div class="nqp-fc-scene">' +
            '<div class="nqp-fc-card' + (flipped ? ' flipped' : '') + '" data-fc-flip role="button" tabindex="0" aria-label="' + esc(T('کارڈ پلٹنے کے لئے دبائیں', 'Tap to flip flashcard', 'Card palatne ke liye dabayein')) + '">' +
              /* FRONT */
              '<div class="nqp-fc-face">' +
                '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">' +
                  (card.isMistake
                    ? '<span class="nqp-chip warn">' + icon('psychology_alt', 'nqp-ic-sm') + L('کمزور مقام (' + num(card.srsOk) + '/۲ درست)', 'Weak Spot (' + card.srsOk + '/2)', 'Kamzor Maqam (' + card.srsOk + '/2 durust)') + '</span>'
                    : '<span class="nqp-chip">' + L('تختی ' + (t ? t.numUr : num(card.takhtiId)), 'Takhti ' + card.takhtiId, 'Takhti ' + card.takhtiId) + '</span>') +
                  '<span class="nqp-chip">' + L('باقی: ' + num(deck.length), 'Left: ' + deck.length, 'Baqi: ' + deck.length) + '</span>' +
                '</div>' +
                '<div class="nqp-ar" style="font-size:' + (card.ar.length > 14 ? 'clamp(28px,6vw,42px)' : 'clamp(48px,11vw,72px)') + ';line-height:1.65;">' + fmtAr(card.ar, true) + '</div>' +
                '<div class="nqp-audio-bar">' +
                  '<button type="button" class="nqp-btn nqp-btn-primary nqp-btn-sm" data-fc-play>' + icon('volume_up', 'nqp-ic-sm') + L('سنیں', 'Listen', 'Sunein') + '</button>' +
                  '<button type="button" class="nqp-btn nqp-btn-sm" data-fc-slow>' + icon('slow_motion_video', 'nqp-ic-sm') + L('آہستہ', 'Slow', 'Aahista') + '</button>' +
                '</div>' +
                '<div class="nqp-muted" style="margin-top:6px;">' + L('تفصیل دیکھنے کے لئے کارڈ پر دبائیں', 'Tap card to flip for Makhraj & details', 'Tafseel dekhne ke liye card par dabayein') + '</div>' +
              '</div>' +
              /* BACK */
              '<div class="nqp-fc-face nqp-fc-back">' +
                '<div style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                  '<span class="nqp-chip">' + L(
                    card.titleUr || ('تختی ' + num(card.takhtiId)),
                    card.titleEn || ('Takhti ' + card.takhtiId),
                    card.titleRo || ('Takhti ' + card.takhtiId)
                  ) + '</span>' +
                  '<button type="button" class="nqp-btn nqp-btn-sm" data-fc-play aria-label="' + esc(T('سنیں', 'Listen', 'Sunein')) + '">' + icon('volume_up', 'nqp-ic-sm') + '</button>' +
                '</div>' +
                '<div class="nqp-ar" style="font-size:' + (card.ar.length > 14 ? '30px' : '46px') + ';">' + fmtAr(card.ar, true) + '</div>' +
                '<div style="padding:8px 4px;">' + L(card.detailUr, card.detailEn, card.detailRo) + '</div>' +
                '<div class="nqp-pills" style="justify-content:center;width:100%;">' +
                  '<button type="button" class="nqp-btn nqp-btn-sm" data-fc-voice>' + icon('mic', 'nqp-ic-sm') + L('آواز کا موازنہ', 'Voice Mirror', 'Aawaz ka Muwaznah') + '</button>' +
                  '<button type="button" class="nqp-btn nqp-btn-sm" data-fc-takhti>' + icon('menu_book', 'nqp-ic-sm') + L('تختی کھولیں', 'Open Takhti', 'Takhti Kholein') + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="nqp-fc-actions">' +
            '<button type="button" class="nqp-btn nqp-btn-err" data-fc-again>' + icon('replay', 'nqp-ic-sm') + L('مزید مشق کریں', 'Practice Again', 'Mazeed Mashq Karein') + '</button>' +
            '<button type="button" class="nqp-btn nqp-btn-ok" data-fc-know>' + icon('check_circle', 'nqp-ic-sm') + L('آتا ہے (پختہ)', 'Mastered', 'Aata Hai (Pukhta)') + '</button>' +
          '</div>';
      }

      var vaultHtml = '';
      if (curMistakes.length > 0) {
        vaultHtml =
          '<div class="nqp-sec-head">' +
            '<h3 class="nqp-sec-title">' + icon('inventory_2', 'nqp-ic-sm') + L('کمزور مقامات کی فہرست (' + num(curMistakes.length) + ')', 'Mistake Vault (' + curMistakes.length + ')', 'Kamzor Maqamaat ki Fehrist (' + curMistakes.length + ')') + '</h3>' +
          '</div>' +
          '<div class="nqp-miss-list" style="max-width:100%;">' +
            curMistakes.slice(0, 12).map(function (m, idx) {
              var mHintRo = m.hintRo || (m.hintUr ? tx(m.hintUr, 'ro') : '');
              var mHintEn = m.hintEn || (m.hintUr ? tx(m.hintUr, 'en') : '');
              return '<div class="nqp-miss-row">' +
                '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">' +
                  '<span class="nqp-ar" style="font-size:28px;">' + fmtAr(m.ar, true) + '</span>' +
                  (m.hintUr ? '<span class="nqp-muted">' + L(m.hintUr, mHintEn, mHintRo) + '</span>' : '') +
                '</div>' +
                '<div style="display:flex;align-items:center;gap:6px;">' +
                  '<button type="button" class="nqp-btn nqp-btn-sm" data-v-play="' + idx + '" aria-label="' + esc(T('سنیں', 'Listen', 'Sunein')) + '">' + icon('volume_up', 'nqp-ic-sm') + '</button>' +
                  '<button type="button" class="nqp-btn nqp-btn-sm" data-v-clear="' + idx + '" aria-label="' + esc(T('حذف کریں', 'Clear', 'Hatayein')) + '">' + icon('delete_outline', 'nqp-ic-sm') + '</button>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>';
      }

      container.innerHTML =
        '<div class="nqp-root">' +
          renderTopBar('فلیش کارڈز و کمزور مقامات', 'Smart SRS Flashcards', 'Flashcards o Kamzor Maqamaat', '<span class="nqp-chip ok">' + L('پختہ: ' + num(masteredCount), 'Mastered: ' + masteredCount, 'Pukhta: ' + masteredCount) + '</span>', true) +
          '<div class="nqp-pills" style="margin-bottom:14px;">' +
            '<button type="button" class="nqp-pill' + (deckMode === 'mistakes' ? ' active' : '') + '" data-fcmode="mistakes">' +
              icon('psychology_alt', 'nqp-ic-sm') + L('کمزور مقامات (' + num(curMistakes.length) + ')', 'Weak Spots (' + curMistakes.length + ')', 'Kamzor Maqamaat (' + curMistakes.length + ')') +
            '</button>' +
            '<button type="button" class="nqp-pill' + (deckMode === 'scope' ? ' active' : '') + '" data-fcmode="scope">' +
              icon('style', 'nqp-ic-sm') + L('اسباق کے کارڈز', 'Scope Deck', 'Asbaaq ke Cards') +
            '</button>' +
          '</div>' +
          bodyHtml +
          vaultHtml +
        '</div>';

      var rootEl = container.firstElementChild;
      var fcCard = rootEl ? rootEl.querySelector('[data-fc-flip]') : null;

      if (fcCard) {
        fcCard.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            flipped = !flipped;
            fcCard.classList.toggle('flipped', flipped);
            sfx('flip');
          }
        });
      }

      if (rootEl) {
        rootEl.addEventListener('click', function (e) {
          if (e.target.closest('[data-nqp-back]')) { navigate('hub'); return; }
          var fm = e.target.closest('[data-fcmode]');
          if (fm) {
            deckMode = fm.getAttribute('data-fcmode');
            sfx('tap');
            buildDeck();
            return;
          }
          if (e.target.closest('[data-fc-scope]')) {
            deckMode = 'scope';
            buildDeck();
            return;
          }
          var vp = e.target.closest('[data-v-play]');
          if (vp) {
            var mp = curMistakes[Number(vp.getAttribute('data-v-play'))];
            if (mp) speak(mp.ar);
            return;
          }
          var vc = e.target.closest('[data-v-clear]');
          if (vc) {
            var mc = curMistakes[Number(vc.getAttribute('data-v-clear'))];
            if (mc) {
              clearMistake(mc.key, mc.ar);
              deck = deck.filter(function (c) { return c.key !== mc.key && c.ar !== mc.ar; });
              sfx('tap');
              draw();
            }
            return;
          }
          if (!card) return;
          var fcPlay = e.target.closest('[data-fc-play]');
          if (fcPlay) { playWithEq(fcPlay, card.ar); return; }
          if (e.target.closest('[data-fc-slow]')) { speak(card.ar, { rate: 0.72 }); return; }
          if (e.target.closest('[data-fc-voice]')) { openVoiceMirror(card.ar); return; }
          if (e.target.closest('[data-fc-takhti]')) { openTakhti(card.takhtiId); return; }
          if (e.target.closest('[data-fc-again]')) {
            sfx('tap');
            var curA = deck.shift();
            curA.srsOk = 0;
            curA.isMistake = true;
            recordMistake({
              key: curA.key,
              ar: curA.ar,
              takhtiId: curA.takhtiId,
              type: 'srs',
              hintUr: curA.detailUr,
              hintRo: curA.detailRo,
              hintEn: curA.detailEn
            });
            var pos = Math.min(3, deck.length);
            deck.splice(pos, 0, curA);
            flipped = false;
            draw();
            return;
          }
          if (e.target.closest('[data-fc-know]')) {
            sfx('correct');
            addXp(8);
            masteredCount++;
            var curK = deck.shift();
            if (curK.isMistake) {
              var nextOk = (Number(_srsCorrectMap[curK.key] != null ? _srsCorrectMap[curK.key] : (curK.srsOk || 0))) + 1;
              curK.srsOk = nextOk;
              if (nextOk >= 2) {
                clearMistake(curK.key, curK.ar);
                toast(
                  'ما شاء اللہ! کمزور مقام پختہ ہو کر فہرست سے نکل گیا۔',
                  'Weak spot mastered and cleared!',
                  'MashaAllah! Kamzor maqam pukhta ho kar fehrist se nikal gaya.'
                );
              } else {
                updateMistakeSrs(curK.key, curK.ar, nextOk);
                var insertAt = Math.min(4, deck.length);
                deck.splice(insertAt, 0, curK);
                toast(
                  'عمدہ! ایک بار اور درست کرنے پر یہ کمزور مقام مکمل پختہ ہو جائے گا۔',
                  '1/2 correct! One more pass to clear this weak spot.',
                  'Umdah! Ek baar aur durust karne par yeh kamzor maqam mukammal pukhta ho jaayega.'
                );
              }
            }
            flipped = false;
            draw();
            return;
          }
          if (fcCard && e.target.closest('[data-fc-flip]') && !e.target.closest('button')) {
            flipped = !flipped;
            fcCard.classList.toggle('flipped', flipped);
            sfx('flip');
          }
        });
      }
    }

    buildDeck();
  }

  /* ========================================================================
     13. STUDIO 7: INTERACTIVE ARABIC TRACING CHALKBOARD (slate)
     ======================================================================== */
  var HARAKAT_SLATE_ITEMS = [
    { ar: 'اَ', nameUr: 'ہمزہ زبر اَ', nameRo: 'Hamzah Zabar A', tr: 'A', makhrajUr: 'زبر کی آواز اوپر کی جانب کھلے منہ سے مختصر ادا کریں۔', makhrajRo: 'Zabar ki aawaz oopar ki jaanib khule munh se mukhtasar ada karein.', makhrajEn: 'Short open vowel (Fatha) from the lowest throat without stretching.' },
    { ar: 'اِ', nameUr: 'ہمزہ زیر اِ', nameRo: 'Hamzah Zer I', tr: 'I', makhrajUr: 'زیر میں نچلے جبڑے کو ہلکا سا نیچے رکھ کر صاف آواز نکالیں۔', makhrajRo: 'Zer mein nichle jabre ko halka sa neeche rakh kar saaf aawaz nikalein.', makhrajEn: 'Short Kasra with a clean crisp lowering of the jaw.' },
    { ar: 'اُ', nameUr: 'ہمزہ پیش اُ', nameRo: 'Hamzah Pesh U', tr: 'U', makhrajUr: 'پیش میں دونوں ہونٹ گول کر کے مختصر آواز ادا کریں۔', makhrajRo: 'Pesh mein dono honth gol kar ke mukhtasar aawaz ada karein.', makhrajEn: 'Short Zamma by rounding both lips cleanly.' },
    { ar: 'بَ', nameUr: 'با زبر بَ', nameRo: 'Baa Zabar Ba', tr: 'Ba', makhrajUr: 'دونوں ہونٹوں کے تر حصے سے با زبر بَ بغیر کھینچے پڑھیں۔', makhrajRo: 'Dono honthon ke tar hisse se Baa zabar Ba baghair kheenche parhein.', makhrajEn: 'Inner moist lips together with a crisp short Fatha.' },
    { ar: 'بِ', nameUr: 'با زیر بِ', nameRo: 'Baa Zer Bi', tr: 'Bi', makhrajUr: 'با کے نیچے زیر صاف اور معروف پڑھیں۔', makhrajRo: 'Baa ke neeche zer saaf aur ma\'roof parhein.', makhrajEn: 'Inner moist lips with a crisp short Kasra.' },
    { ar: 'بُ', nameUr: 'با پیش بُ', nameRo: 'Baa Pesh Bu', tr: 'Bu', makhrajUr: 'دونوں ہونٹ گول کر کے با پیش بُ ادا کریں۔', makhrajRo: 'Dono honth gol kar ke Baa pesh Bu ada karein.', makhrajEn: 'Inner moist lips releasing into rounded short Zamma.' },
    { ar: 'بَا', nameUr: 'با الف زبر بَا', nameRo: 'Baa Alif Zabar Baa', tr: 'Baa', makhrajUr: 'الف مدّہ کو ایک الف (۲ حرکات) کے برابر کھینچیں۔', makhrajRo: 'Alif Maddah ko 1 Alif (2 harakat) ke barabar kheenchein.', makhrajEn: 'Alif Maddah: stretch evenly for 2 full counts from Al-Jawf.' },
    { ar: 'بِیْ', nameUr: 'با یا زیر بِیْ', nameRo: 'Baa Yaa Zer Bee', tr: 'Bee', makhrajUr: 'یائے مدّہ کو ایک الف (۲ حرکات) کے برابر صاف کھینچیں۔', makhrajRo: 'Yaa-e-Maddah ko 1 Alif (2 harakat) ke barabar saaf kheenchein.', makhrajEn: 'Yaa Maddah: stretch cleanly for 2 full counts without nasalization.' },
    { ar: 'بُوْ', nameUr: 'با واؤ پیش بُوْ', nameRo: 'Baa Waaw Pesh Boo', tr: 'Boo', makhrajUr: 'واؤ مدّہ میں ہونٹ گول رکھ کر ۲ حرکات کھینچیں۔', makhrajRo: 'Waaw Maddah mein honth gol rakh kar 2 harakat kheenchein.', makhrajEn: 'Waaw Maddah: keep lips rounded and stretch for 2 counts.' },
    { ar: 'لَا', nameUr: 'لام الف زبر لَا', nameRo: 'Laam Alif Zabar Laa', tr: 'Laa', makhrajUr: 'زبان کے اگلے کنارے کو اوپر کے مسوڑھوں سے لگا کر لَا ادا کریں۔', makhrajRo: 'Zaban ke agle kinare ko oopar ke masoorhon se laga kar Laa ada karein.', makhrajEn: 'Front tongue rim on upper gums followed by 2-count Alif Maddah.' },
    { ar: 'بلب', nameUr: 'مرکب: ب ل ب', nameRo: 'Murakkab: Ba-Lam-Ba', tr: 'Ba-Lam-Ba', makhrajUr: 'تین ملے ہوئے حروف کو دائیں سے بائیں ملا کر لکھنے کی مشق کریں۔', makhrajRo: 'Teen mile hue huroof ko daayein se baayein mila kar likhne ki mashq karein.', makhrajEn: 'Practice connecting three joined letters smoothly from right to left.' },
    { ar: 'دَرَسَ', nameUr: 'مشق: دَرَسَ', nameRo: 'Mashq: Darasa', tr: 'Darasa', makhrajUr: 'تینوں حرکات برابر اور جلدی ادا کریں؛ را پر زبر ہے لہٰذا پُر ہوگی۔', makhrajRo: 'Teeno harakat barabar aur jaldi ada karein; Raa par zabar hai lihaza pur hogi.', makhrajEn: 'Keep all 3 short vowels crisp; Raa with Fatha is heavy.' },
    { ar: 'عَبَدَ', nameUr: 'مشق: عَبَدَ', nameRo: 'Mashq: Abada', tr: 'Abada', makhrajUr: 'عین درمیانی حلق سے واضح ادا کریں۔', makhrajRo: 'Ayn darmiyani halq se waazeh ada karein.', makhrajEn: 'Articulate Ayn clearly from the middle of the throat.' },
    { ar: 'رَبِّ', nameUr: 'تشدید: رَبِّ', nameRo: 'Tashdeed: Rabbi', tr: 'Rabbi', makhrajUr: 'با پر تشدید ہے؛ دو مرتبہ مضبوطی سے ملا کر پڑھیں۔', makhrajRo: 'Baa par Tashdeed hai; do martabah mazbooti se mila kar parhein.', makhrajEn: 'Firmly double the Shaddah on Baa without rushing.' },
    { ar: 'بِسْمِ اللّٰهِ', nameUr: 'بسم اللہ', nameRo: 'Bismillah', tr: 'Bismillah', makhrajUr: 'لفظ اللّٰہ سے پہلے زیر ہے لہٰذا لام باریک پڑھا جائے گا۔', makhrajRo: 'Lafz-e-Allah se pehle zer hai lihaza Laam bareek parha jaayega.', makhrajEn: 'Kasra precedes the Name of Allah, so its Laam is pronounced light.' }
  ];

  var SLATE_INKS = [
    { id: 'gold', color: '#e8c266', ur: 'سنہری', ro: 'Sunehri', en: 'Gold' },
    { id: 'chalk', color: '#f8fafc', ur: 'سفید چاک', ro: 'Safed Chalk', en: 'Chalk White' },
    { id: 'emerald', color: '#10b981', ur: 'زمرد', ro: 'Zumurrud', en: 'Emerald' },
    { id: 'crimson', color: '#e11d48', ur: 'سرخ', ro: 'Surkh', en: 'Crimson' },
    { id: 'ink', color: '#1e293b', ur: 'سیاہی', ro: 'Siyahi', en: 'Dark Ink' }
  ];

  // Classical calligraphy Start-Dot normalized glyph-box coordinates & initial stroke direction for all 29 Takhti 1 letters
  var SLATE_START_DOTS = {
    'ا': { gx: 0.50, gy: 0.12, dx: 0.00, dy: 1.00 },
    'ب': { gx: 0.88, gy: 0.42, dx: -0.65, dy: 0.76 },
    'ت': { gx: 0.88, gy: 0.58, dx: -0.65, dy: 0.76 },
    'ث': { gx: 0.88, gy: 0.64, dx: -0.65, dy: 0.76 },
    'ج': { gx: 0.28, gy: 0.20, dx: 0.96, dy: 0.28 },
    'ح': { gx: 0.28, gy: 0.20, dx: 0.96, dy: 0.28 },
    'خ': { gx: 0.28, gy: 0.34, dx: 0.96, dy: 0.28 },
    'د': { gx: 0.48, gy: 0.18, dx: 0.68, dy: 0.73 },
    'ذ': { gx: 0.48, gy: 0.36, dx: 0.68, dy: 0.73 },
    'ر': { gx: 0.78, gy: 0.20, dx: -0.34, dy: 0.94 },
    'ز': { gx: 0.78, gy: 0.38, dx: -0.34, dy: 0.94 },
    'س': { gx: 0.88, gy: 0.34, dx: -0.42, dy: 0.91 },
    'ش': { gx: 0.88, gy: 0.54, dx: -0.42, dy: 0.91 },
    'ص': { gx: 0.54, gy: 0.52, dx: 0.85, dy: -0.52 },
    'ض': { gx: 0.54, gy: 0.60, dx: 0.85, dy: -0.52 },
    'ط': { gx: 0.28, gy: 0.72, dx: 0.85, dy: -0.52 },
    'ظ': { gx: 0.28, gy: 0.74, dx: 0.85, dy: -0.52 },
    'ع': { gx: 0.68, gy: 0.18, dx: -0.90, dy: 0.44 },
    'غ': { gx: 0.68, gy: 0.34, dx: -0.90, dy: 0.44 },
    'ف': { gx: 0.78, gy: 0.42, dx: -0.50, dy: -0.86 },
    'ق': { gx: 0.76, gy: 0.48, dx: -0.50, dy: -0.86 },
    'ك': { gx: 0.78, gy: 0.14, dx: -0.10, dy: 0.99 },
    'ل': { gx: 0.76, gy: 0.12, dx: 0.00, dy: 1.00 },
    'م': { gx: 0.64, gy: 0.24, dx: 0.60, dy: 0.80 },
    'ن': { gx: 0.82, gy: 0.40, dx: -0.25, dy: 0.97 },
    'و': { gx: 0.74, gy: 0.24, dx: -0.70, dy: -0.71 },
    'ه': { gx: 0.56, gy: 0.20, dx: 0.74, dy: 0.67 },
    'ء': { gx: 0.72, gy: 0.24, dx: -0.90, dy: 0.44 },
    'ی': { gx: 0.74, gy: 0.22, dx: -0.86, dy: 0.51 }
  };

  function renderSlate(container) {
    var letters = (getCurriculum().letters || []).map(function (l) {
      return {
        ar: l.ar,
        nameUr: l.nameUr,
        nameRo: l.nameRo || l.tr,
        tr: l.tr,
        makhrajUr: l.makhrajUr,
        makhrajRo: l.makhrajRo || l.makhrajEn,
        makhrajEn: l.makhrajEn
      };
    });
    var category = 'letters'; // 'letters' | 'harakat'
    var itemIdx = 0;
    var boardStyle = 'slate'; // 'slate' | 'parchment'
    var inkColor = '#f8fafc';
    var nibSize = 10;
    var showGuide = true;
    var strokes = []; // [{ color, size, pts: [{x, y, p}] }]
    var activeStroke = null;
    var canvas = null;
    var ctx = null;
    var dpr = window.devicePixelRatio || 1;
    var ro = null;
    var xpAwardedSet = {}; // Award +3 XP at most ONCE per item per session!
    var lastAccuracy = null;

    // P2 Performance: cached bounding rect + offscreen static board cache + single RAF incremental draw
    var boardRect = { left: 0, top: 0, width: 0, height: 0 };
    var boardCacheCanvas = document.createElement('canvas');
    var boardCacheCtx = boardCacheCanvas.getContext('2d');
    var boardCacheKey = '';
    var drawRafId = null;
    var drawnPtsCount = 0;
    var slateDisposed = false;
    var detachCanvas = null;

    setChalkboardFocus(true);

    function suspendSlate() {
      if (drawRafId) { cancelAnimationFrame(drawRafId); drawRafId = null; }
      activeStroke = null;
      drawnPtsCount = 0;
    }

    registerSuspender(suspendSlate);

    registerCleanup(function () {
      slateDisposed = true;
      unregisterSuspender(suspendSlate);
      suspendSlate();
      if (ro) { try { ro.disconnect(); } catch (e) {} ro = null; }
      if (detachCanvas) { try { detachCanvas(); } catch (e) {} detachCanvas = null; }
      canvas = null;
      ctx = null;
      setChalkboardFocus(false);
    });

    function currentList() {
      return category === 'letters' ? letters : HARAKAT_SLATE_ITEMS;
    }

    function currentItem() {
      var list = currentList();
      return list[itemIdx % list.length] || { ar: 'ا', nameUr: 'الف', nameRo: 'Alif', tr: 'Alif', makhrajUr: '', makhrajRo: '', makhrajEn: '' };
    }

    function refreshBoardRect() {
      if (!canvas) return false;
      var r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      boardRect.left = r.left;
      boardRect.top = r.top;
      boardRect.width = r.width;
      boardRect.height = r.height;
      return true;
    }

    function computeGuideLayout(targetCtx, text, w, h) {
      var maxW = w * 0.78;
      var maxH = h * 0.72;
      var fs = text.length <= 2 ? Math.min(w * 0.42, h * 0.62) : Math.min(w * 0.26, h * 0.44);
      targetCtx.save();
      targetCtx.font = 'normal ' + Math.round(fs) + 'px "AlQuran Neo v5x1", serif';
      targetCtx.direction = 'rtl';
      var m = targetCtx.measureText(text);
      var mW = Math.max(1, m.width || fs);
      var asc = typeof m.actualBoundingBoxAscent === 'number' && m.actualBoundingBoxAscent > 0 ? m.actualBoundingBoxAscent : fs * 0.58;
      var desc = typeof m.actualBoundingBoxDescent === 'number' && m.actualBoundingBoxDescent >= 0 ? m.actualBoundingBoxDescent : fs * 0.34;
      var mH = Math.max(1, asc + desc);

      var scale = Math.min(1, maxW / mW, maxH / mH);
      fs = Math.max(28, Math.round(fs * scale));

      targetCtx.font = 'normal ' + fs + 'px "AlQuran Neo v5x1", serif';
      var m2 = targetCtx.measureText(text);
      var glyphW = Math.max(20, m2.width || fs * 0.6);
      var asc2 = typeof m2.actualBoundingBoxAscent === 'number' && m2.actualBoundingBoxAscent > 0 ? m2.actualBoundingBoxAscent : fs * 0.58;
      var desc2 = typeof m2.actualBoundingBoxDescent === 'number' && m2.actualBoundingBoxDescent >= 0 ? m2.actualBoundingBoxDescent : fs * 0.34;
      // Compute baseline Y so visual bounding box is centered vertically without clipping
      var drawY = (h * 0.50) + (asc2 - desc2) * 0.36;
      targetCtx.restore();
      return { fontSize: fs, drawY: drawY, glyphW: glyphW, asc: asc2, desc: desc2 };
    }

    function drawStartDotHint(targetCtx, ar, w, h, layout) {
      var sd = SLATE_START_DOTS[ar];
      if (!sd) return;
      var boxLeft = (w * 0.5) - (layout.glyphW * 0.5);
      var boxTop = layout.drawY - layout.asc;
      var boxH = Math.max(20, layout.asc + layout.desc);
      var sx = Math.max(22, Math.min(w - 22, boxLeft + sd.gx * layout.glyphW));
      var sy = Math.max(22, Math.min(h - 22, boxTop + sd.gy * boxH));

      var arrowLen = Math.max(20, Math.min(34, layout.fontSize * 0.20));
      var ex = sx + sd.dx * arrowLen;
      var ey = sy + sd.dy * arrowLen;
      var angle = Math.atan2(sd.dy, sd.dx);
      var accentCol = boardStyle === 'slate' ? '#34d399' : '#0b6e56';
      var haloCol = boardStyle === 'slate' ? 'rgba(52,211,153,0.28)' : 'rgba(11,110,86,0.22)';

      targetCtx.save();
      // Dashed directional stroke arrow
      targetCtx.strokeStyle = accentCol;
      targetCtx.lineWidth = 2.4;
      targetCtx.setLineDash([4, 3]);
      targetCtx.beginPath();
      targetCtx.moveTo(sx, sy);
      targetCtx.lineTo(ex, ey);
      targetCtx.stroke();
      targetCtx.setLineDash([]);

      // Arrowhead
      var headLen = 7.5;
      targetCtx.fillStyle = accentCol;
      targetCtx.beginPath();
      targetCtx.moveTo(ex, ey);
      targetCtx.lineTo(ex - headLen * Math.cos(angle - Math.PI / 6), ey - headLen * Math.sin(angle - Math.PI / 6));
      targetCtx.lineTo(ex - headLen * Math.cos(angle + Math.PI / 6), ey - headLen * Math.sin(angle + Math.PI / 6));
      targetCtx.closePath();
      targetCtx.fill();

      // Concentric glowing Start-Dot
      targetCtx.beginPath();
      targetCtx.arc(sx, sy, 11.5, 0, Math.PI * 2);
      targetCtx.fillStyle = haloCol;
      targetCtx.fill();

      targetCtx.beginPath();
      targetCtx.arc(sx, sy, 6.5, 0, Math.PI * 2);
      targetCtx.fillStyle = '#e8c266';
      targetCtx.fill();
      targetCtx.strokeStyle = boardStyle === 'slate' ? '#0d261d' : '#ffffff';
      targetCtx.lineWidth = 1.8;
      targetCtx.stroke();
      targetCtx.restore();
    }

    function ensureBoardCache(w, h, targetW, targetH) {
      var item = currentItem();
      var key = targetW + '|' + targetH + '|' + boardStyle + '|' + (showGuide ? '1' : '0') + '|' + item.ar + '|' + dpr;
      if (boardCacheKey === key) return;
      boardCacheKey = key;
      boardCacheCanvas.width = targetW;
      boardCacheCanvas.height = targetH;

      boardCacheCtx.save();
      boardCacheCtx.scale(dpr, dpr);

      // Board background
      if (boardStyle === 'slate') {
        var grad = boardCacheCtx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        grad.addColorStop(0, '#163c2f');
        grad.addColorStop(1, '#0d261d');
        boardCacheCtx.fillStyle = grad;
        boardCacheCtx.fillRect(0, 0, w, h);
      } else {
        var pGrad = boardCacheCtx.createLinearGradient(0, 0, 0, h);
        pGrad.addColorStop(0, '#fdf8ec');
        pGrad.addColorStop(1, '#f4ebd4');
        boardCacheCtx.fillStyle = pGrad;
        boardCacheCtx.fillRect(0, 0, w, h);
      }

      // Subtle calligraphy ruling lines
      boardCacheCtx.strokeStyle = boardStyle === 'slate' ? 'rgba(232,194,102,0.16)' : 'rgba(139,98,38,0.18)';
      boardCacheCtx.lineWidth = 1;
      boardCacheCtx.setLineDash([6, 6]);
      [h * 0.25, h * 0.66, h * 0.84].forEach(function (yy) {
        boardCacheCtx.beginPath();
        boardCacheCtx.moveTo(16, yy);
        boardCacheCtx.lineTo(w - 16, yy);
        boardCacheCtx.stroke();
      });
      boardCacheCtx.setLineDash([]);

      // Translucent ghost watermark in AlQuran Neo v5x1 + Start-Dot hint
      if (showGuide) {
        var layout = computeGuideLayout(boardCacheCtx, item.ar, w, h);
        boardCacheCtx.save();
        boardCacheCtx.font = 'normal ' + layout.fontSize + 'px "AlQuran Neo v5x1", serif';
        boardCacheCtx.textAlign = 'center';
        boardCacheCtx.textBaseline = 'alphabetic';
        boardCacheCtx.direction = 'rtl';
        boardCacheCtx.fillStyle = boardStyle === 'slate' ? 'rgba(255,252,240,0.22)' : 'rgba(15,44,36,0.16)';
        boardCacheCtx.fillText(item.ar, w / 2, layout.drawY);
        boardCacheCtx.restore();
        drawStartDotHint(boardCacheCtx, item.ar, w, h, layout);
      }

      boardCacheCtx.restore();
    }

    function drawStrokeSegment(targetCtx, st, i, w, h, overrideColor, sizeScale) {
      var pts = st.pts;
      var sScale = sizeScale || 1;
      var p0 = pts[i - 1];
      var p1 = pts[i];
      var mx = ((p0.x + p1.x) * 0.5) * w;
      var my = ((p0.y + p1.y) * 0.5) * h;
      var prevX = i === 1 ? p0.x * w : ((pts[i - 2].x + p0.x) * 0.5) * w;
      var prevY = i === 1 ? p0.y * h : ((pts[i - 2].y + p0.y) * 0.5) * h;
      var pressure = p1.p > 0 ? (0.65 + p1.p * 0.7) : 1;
      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';
      targetCtx.strokeStyle = overrideColor || st.color;
      targetCtx.lineWidth = Math.max(2, st.size * sScale * pressure);
      targetCtx.beginPath();
      targetCtx.moveTo(prevX, prevY);
      targetCtx.quadraticCurveTo(p0.x * w, p0.y * h, mx, my);
      targetCtx.stroke();
    }

    function drawStrokeTail(targetCtx, st, w, h, overrideColor, sizeScale) {
      var pts = st.pts;
      if (!pts || pts.length < 2) return;
      var sScale = sizeScale || 1;
      var lastP = pts[pts.length - 1];
      var prevP = pts[pts.length - 2];
      var lastMidX = ((prevP.x + lastP.x) * 0.5) * w;
      var lastMidY = ((prevP.y + lastP.y) * 0.5) * h;
      var lastPressure = lastP.p > 0 ? (0.65 + lastP.p * 0.7) : 1;
      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';
      targetCtx.strokeStyle = overrideColor || st.color;
      targetCtx.lineWidth = Math.max(2, st.size * sScale * lastPressure);
      targetCtx.beginPath();
      targetCtx.moveTo(lastMidX, lastMidY);
      targetCtx.lineTo(lastP.x * w, lastP.y * h);
      targetCtx.stroke();
    }

    function drawStrokeOn(targetCtx, st, w, h, overrideColor, sizeScale) {
      var pts = st.pts;
      if (!pts || !pts.length) return;
      var sScale = sizeScale || 1;
      var col = overrideColor || st.color;
      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';
      targetCtx.strokeStyle = col;
      targetCtx.fillStyle = col;

      if (pts.length === 1) {
        targetCtx.beginPath();
        targetCtx.arc(pts[0].x * w, pts[0].y * h, (st.size * sScale * 0.5), 0, Math.PI * 2);
        targetCtx.fill();
        return;
      }

      for (var i = 1; i < pts.length; i++) {
        drawStrokeSegment(targetCtx, st, i, w, h, col, sScale);
      }
      drawStrokeTail(targetCtx, st, w, h, col, sScale);
    }

    function renderCanvas(forceCacheRefresh) {
      if (!canvas || !ctx) return;
      if (!boardRect.width || !boardRect.height) {
        if (!refreshBoardRect()) return;
      }
      var w = boardRect.width;
      var h = boardRect.height;
      var targetW = Math.round(w * dpr);
      var targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      if (forceCacheRefresh) boardCacheKey = '';
      ensureBoardCache(w, h, targetW, targetH);

      // Blit offscreen static board cache in one call
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(boardCacheCanvas, 0, 0);
      ctx.restore();

      ctx.save();
      ctx.scale(dpr, dpr);
      for (var s = 0; s < strokes.length; s++) {
        drawStrokeOn(ctx, strokes[s], w, h);
      }
      if (activeStroke) {
        drawStrokeOn(ctx, activeStroke, w, h);
        drawnPtsCount = activeStroke.pts.length;
      }
      ctx.restore();
    }

    // Incremental single-RAF stroke renderer (ZERO getBoundingClientRect, ZERO board redraw!)
    function flushIncrementalStroke() {
      drawRafId = null;
      if (!activeStroke || !ctx || !boardRect.width || !boardRect.height) return;
      var pts = activeStroke.pts;
      if (drawnPtsCount >= pts.length) return;
      var w = boardRect.width;
      var h = boardRect.height;

      ctx.save();
      ctx.scale(dpr, dpr);
      if (drawnPtsCount === 0 && pts.length === 1) {
        ctx.fillStyle = activeStroke.color;
        ctx.beginPath();
        ctx.arc(pts[0].x * w, pts[0].y * h, activeStroke.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
        drawnPtsCount = 1;
      } else {
        var startIdx = Math.max(1, drawnPtsCount);
        for (var i = startIdx; i < pts.length; i++) {
          drawStrokeSegment(ctx, activeStroke, i, w, h);
        }
        drawnPtsCount = pts.length;
      }
      ctx.restore();
    }

    function evaluateTraceAccuracy() {
      if (!canvas || !strokes.length) {
        lastAccuracy = null;
        updateAccuracyBadge();
        return;
      }
      var cw = boardRect.width || (canvas.width / dpr);
      var ch = boardRect.height || (canvas.height / dpr);
      if (!cw || !ch) return;

      var evalW = 240;
      var evalH = Math.max(96, Math.round(evalW * (ch / Math.max(1, cw))));
      var scaleRatio = evalW / Math.max(1, cw);
      var item = currentItem();

      var gCanvas = document.createElement('canvas');
      gCanvas.width = evalW;
      gCanvas.height = evalH;
      var gCtx = gCanvas.getContext('2d');

      var tCanvas = document.createElement('canvas');
      tCanvas.width = evalW;
      tCanvas.height = evalH;
      var tCtx = tCanvas.getContext('2d');

      var uCanvas = document.createElement('canvas');
      uCanvas.width = evalW;
      uCanvas.height = evalH;
      var uCtx = uCanvas.getContext('2d');

      var layout = computeGuideLayout(gCtx, item.ar, evalW, evalH);

      // 1. Exact guide mask
      gCtx.font = 'normal ' + layout.fontSize + 'px "AlQuran Neo v5x1", serif';
      gCtx.textAlign = 'center';
      gCtx.textBaseline = 'alphabetic';
      gCtx.direction = 'rtl';
      gCtx.fillStyle = '#ffffff';
      gCtx.fillText(item.ar, evalW / 2, layout.drawY);

      // 2. Tolerance corridor around guide (for precision evaluation)
      tCtx.font = gCtx.font;
      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'alphabetic';
      tCtx.direction = 'rtl';
      tCtx.fillStyle = '#ffffff';
      tCtx.strokeStyle = '#ffffff';
      tCtx.lineJoin = 'round';
      tCtx.lineWidth = Math.max(18, evalW * 0.085);
      tCtx.strokeText(item.ar, evalW / 2, layout.drawY);
      tCtx.fillText(item.ar, evalW / 2, layout.drawY);

      // 3. User strokes scaled to eval canvas
      for (var i = 0; i < strokes.length; i++) {
        drawStrokeOn(uCtx, strokes[i], evalW, evalH, '#ffffff', Math.max(scaleRatio * 1.45, 0.55));
      }

      try {
        var gData = gCtx.getImageData(0, 0, evalW, evalH).data;
        var tData = tCtx.getImageData(0, 0, evalW, evalH).data;
        var uData = uCtx.getImageData(0, 0, evalW, evalH).data;

        var guidePx = 0;
        var coveredGuidePx = 0;
        var userPx = 0;
        var onTrackUserPx = 0;

        for (var p = 3; p < gData.length; p += 4) {
          var isGuide = gData[p] > 40;
          var isTol = tData[p] > 40;
          var isUser = uData[p] > 40;
          if (isGuide) {
            guidePx++;
            if (isUser) coveredGuidePx++;
          }
          if (isUser) {
            userPx++;
            if (isTol) onTrackUserPx++;
          }
        }

        if (guidePx < 10 || userPx < 10) {
          lastAccuracy = 0;
        } else {
          var coverage = coveredGuidePx / guidePx;
          var precision = onTrackUserPx / userPx;
          var normCov = Math.min(1, coverage / 0.70);
          var score = Math.round((0.60 * normCov + 0.40 * precision) * 100);
          lastAccuracy = Math.max(0, Math.min(100, score));

          var itemKey = category + ':' + item.ar;
          if (coverage >= 0.40 && precision >= 0.35 && lastAccuracy >= 55 && !xpAwardedSet[itemKey]) {
            xpAwardedSet[itemKey] = true;
            addXp(3);
            sfx('correct');
            toast(
              'ما شاء اللہ! عمدہ خوشخطی (+۳ پوائنٹس)',
              'Great tracing accuracy! (+3 XP)',
              'MashaAllah! Umdah khush-khati (+3 XP)'
            );
          }
        }
      } catch (e) {
        lastAccuracy = null;
      }
      updateAccuracyBadge();
    }

    function updateAccuracyBadge() {
      var badge = container.querySelector('[data-slate-acc]');
      if (!badge) return;
      var itemKey = category + ':' + currentItem().ar;
      var earned = !!xpAwardedSet[itemKey];
      if (lastAccuracy == null) {
        badge.className = 'nqp-chip';
        badge.innerHTML = icon('draw', 'nqp-ic-sm') + L('درستگی: --%', 'Accuracy: --%', 'Durustagi: --%');
      } else {
        badge.className = 'nqp-chip' + (lastAccuracy >= 55 ? ' ok' : ' warn');
        badge.innerHTML = icon(earned ? 'verified' : 'analytics', 'nqp-ic-sm') +
          L(
            'درستگی: ' + num(lastAccuracy) + '%' + (earned ? ' (+۳ XP)' : ''),
            'Accuracy: ' + lastAccuracy + '%' + (earned ? ' (+3 XP)' : ''),
            'Durustagi: ' + lastAccuracy + '%' + (earned ? ' (+3 XP)' : '')
          );
      }
    }

    function mountBoard() {
      if (slateDisposed) return;
      if (drawRafId) { cancelAnimationFrame(drawRafId); drawRafId = null; }
      if (detachCanvas) { try { detachCanvas(); } catch (e) {} detachCanvas = null; }
      var list = currentList();
      var item = currentItem();
      var makhrajUr = item.makhrajUr || '';
      var makhrajRo = item.makhrajRo || '';
      var makhrajEn = item.makhrajEn || '';

      container.innerHTML =
        '<div class="nqp-root">' +
          renderTopBar('تختی مشق (سیاہ تختہ)', 'Arabic Tracing Chalkboard', 'Takhti Mashq (Siyah Takhta)', '<span class="nqp-chip">' + L(item.nameUr, item.tr, item.nameRo || item.tr) + '</span>', true) +
          '<div class="nqp-pills" style="margin-bottom:10px;justify-content:space-between;">' +
            '<div class="nqp-pills">' +
              '<button type="button" class="nqp-pill' + (category === 'letters' ? ' active' : '') + '" data-scat="letters">' + L('۲۹ مفردات', '29 Letters', '29 Mufradat') + '</button>' +
              '<button type="button" class="nqp-pill' + (category === 'harakat' ? ' active' : '') + '" data-scat="harakat">' + L('حرکات و مشق', 'Harakat Drills', 'Harakat Mashq') + '</button>' +
            '</div>' +
            '<div class="nqp-pills">' +
              '<button type="button" class="nqp-btn nqp-btn-sm" data-sprev>' + icon(prevChevronIcon(), 'nqp-ic-sm') + L('پچھلا', 'Prev', 'Pichhla') + '</button>' +
              '<button type="button" class="nqp-btn nqp-btn-sm nqp-btn-primary" data-splay>' + visualAudioEqSvg(false) + L('آواز سنیں', 'Play', 'Sunein') + '</button>' +
              '<button type="button" class="nqp-btn nqp-btn-sm" data-snext>' + L('اگلا', 'Next', 'Agla') + icon(nextChevronIcon(), 'nqp-ic-sm') + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="nqp-slate-strip" role="listbox" aria-label="' + esc(T('حرف منتخب کریں', 'Select letter', 'Harf muntakhab karein')) + '">' +
            list.map(function (it, idx) {
              return '<button type="button" class="nqp-slate-chip' + (idx === itemIdx ? ' active' : '') + '" data-sidx="' + idx + '">' +
                '<span class="nqp-ar">' + esc(it.ar) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +

          '<div class="nqp-stage" style="padding:14px;">' +
            '<div class="nqp-slate-meta">' +
              '<div style="flex:1;min-width:200px;">' +
                (makhrajUr
                  ? L('مخرج و رہنمائی: ' + makhrajUr, 'Makhraj & Guide: ' + makhrajEn, 'Makhraj o Rehnumai: ' + makhrajRo)
                  : L('ہردوئی صفحہ ۳: سنہری نقطے سے تیر کی سمت میں دھندلے خاکے پر لکھیں۔', 'Hardoi Page 3: Start from the gold dot and follow the arrow over the Arabic script guide.', 'Hardoi safha 3: Sunehri nuqte se teer ki simt mein dhundle khake par likhein.')) +
              '</div>' +
              '<span class="nqp-chip" data-slate-acc>' + icon('draw', 'nqp-ic-sm') + L('درستگی: --%', 'Accuracy: --%', 'Durustagi: --%') + '</span>' +
            '</div>' +
            '<div class="nqp-canvas-frame' + (boardStyle === 'parchment' ? ' parchment' : '') + '">' +
              '<canvas class="nqp-slate-canvas" data-slate-canvas></canvas>' +
            '</div>' +

            '<div class="nqp-slate-tools">' +
              '<div class="nqp-pills">' +
                '<button type="button" class="nqp-pill' + (boardStyle === 'slate' ? ' active' : '') + '" data-bstyle="slate">' + L('سیاہ تختہ', 'Madrasah Slate', 'Siyah Takhta') + '</button>' +
                '<button type="button" class="nqp-pill' + (boardStyle === 'parchment' ? ' active' : '') + '" data-bstyle="parchment">' + L('کاغذ', 'Parchment', 'Kaghaz') + '</button>' +
                '<button type="button" class="nqp-pill' + (showGuide ? ' active' : '') + '" data-sguide>' + icon(showGuide ? 'visibility' : 'visibility_off', 'nqp-ic-sm') + L('خاکہ', 'Guide', 'Khaka') + '</button>' +
              '</div>' +

              '<div class="nqp-pills">' +
                SLATE_INKS.map(function (ink) {
                  var lbl = T(ink.ur, ink.en, ink.ro);
                  return '<button type="button" class="nqp-ink-swatch' + (inkColor === ink.color ? ' active' : '') + '" data-sink="' + ink.color + '" style="background:' + ink.color + ';" title="' + esc(lbl) + '" aria-label="' + esc(lbl) + '"></button>';
                }).join('') +
              '</div>' +

              '<div class="nqp-pills">' +
                '<button type="button" class="nqp-btn nqp-btn-sm' + (nibSize === 6 ? ' nqp-btn-primary' : '') + '" data-snib="6">' + L('باریک', 'Fine', 'Bareek') + '</button>' +
                '<button type="button" class="nqp-btn nqp-btn-sm' + (nibSize === 10 ? ' nqp-btn-primary' : '') + '" data-snib="10">' + L('درمیانہ', 'Med', 'Darmiyana') + '</button>' +
                '<button type="button" class="nqp-btn nqp-btn-sm' + (nibSize === 16 ? ' nqp-btn-primary' : '') + '" data-snib="16">' + L('جلی قلم', 'Broad', 'Jali Qalam') + '</button>' +
                '<button type="button" class="nqp-btn nqp-btn-sm" data-sundo>' + icon('undo', 'nqp-ic-sm') + L('واپس', 'Undo', 'Wapas') + '</button>' +
                '<button type="button" class="nqp-btn nqp-btn-sm nqp-btn-err" data-sclear>' + icon('delete_sweep', 'nqp-ic-sm') + L('صاف کریں', 'Clear', 'Saaf Karein') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      var rootEl = container.firstElementChild;
      canvas = container.querySelector('[data-slate-canvas]');
      ctx = canvas.getContext('2d');

      function getNormPoint(e) {
        var w = Math.max(1, boardRect.width);
        var h = Math.max(1, boardRect.height);
        var x = Math.max(0, Math.min(1, (e.clientX - boardRect.left) / w));
        var y = Math.max(0, Math.min(1, (e.clientY - boardRect.top) / h));
        var p = typeof e.pressure === 'number' && e.pressure > 0 ? e.pressure : 0.55;
        return { x: x, y: y, p: p };
      }

      function onPointerDown(e) {
        e.preventDefault();
        // Refresh cached rect ONCE on pointerdown (NEVER inside pointermove!)
        refreshBoardRect();
        var tw = Math.round(boardRect.width * dpr);
        var th = Math.round(boardRect.height * dpr);
        if (canvas.width !== tw || canvas.height !== th) renderCanvas(false);
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        }
        activeStroke = { color: inkColor, size: nibSize, pts: [getNormPoint(e)] };
        drawnPtsCount = 0;
        flushIncrementalStroke();
      }

      function onPointerMove(e) {
        if (!activeStroke) return;
        e.preventDefault();
        var w = Math.max(1, boardRect.width);
        var h = Math.max(1, boardRect.height);
        var pt = getNormPoint(e);
        var last = activeStroke.pts[activeStroke.pts.length - 1];
        // Pixel-normalized distance using cached boardRect (ZERO layout thrash!)
        var pxDist = Math.hypot((pt.x - last.x) * w, (pt.y - last.y) * h);
        if (pxDist > 2.2) {
          var velFactor = Math.max(0.38, Math.min(0.95, 0.92 - pxDist * 0.015));
          pt.p = (pt.p + velFactor) * 0.5;
          activeStroke.pts.push(pt);
          if (!drawRafId) {
            drawRafId = requestAnimationFrame(flushIncrementalStroke);
          }
        }
      }

      function endStroke() {
        if (!activeStroke) return;
        if (drawRafId) { cancelAnimationFrame(drawRafId); drawRafId = null; }
        flushIncrementalStroke();
        if (activeStroke.pts.length >= 2 && ctx && boardRect.width && boardRect.height) {
          ctx.save();
          ctx.scale(dpr, dpr);
          drawStrokeTail(ctx, activeStroke, boardRect.width, boardRect.height);
          ctx.restore();
        }
        strokes.push(activeStroke);
        activeStroke = null;
        drawnPtsCount = 0;
        evaluateTraceAccuracy();
      }

      var boundCanvas = canvas;
      boundCanvas.addEventListener('pointerdown', onPointerDown);
      boundCanvas.addEventListener('pointermove', onPointerMove);
      boundCanvas.addEventListener('pointerup', endStroke);
      boundCanvas.addEventListener('pointercancel', endStroke);
      detachCanvas = function () {
        boundCanvas.removeEventListener('pointerdown', onPointerDown);
        boundCanvas.removeEventListener('pointermove', onPointerMove);
        boundCanvas.removeEventListener('pointerup', endStroke);
        boundCanvas.removeEventListener('pointercancel', endStroke);
      };

      if (ro) { try { ro.disconnect(); } catch (e) {} ro = null; }
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(function () {
          if (slateDisposed || !canvas || !document.body.contains(canvas)) return;
          refreshBoardRect();
          renderCanvas(false);
        });
        ro.observe(canvas);
      }

      refreshBoardRect();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
          if (slateDisposed || !canvas || !document.body.contains(canvas)) return;
          refreshBoardRect();
          renderCanvas(true);
        });
      }
      renderCanvas(false);
      updateAccuracyBadge();

      var activeChip = container.querySelector('.nqp-slate-chip.active');
      if (activeChip && activeChip.scrollIntoView) {
        try { activeChip.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
      }

      if (rootEl) {
        rootEl.addEventListener('click', function (e) {
          if (e.target.closest('[data-nqp-back]')) { navigate('hub'); return; }
          var scatBtn = e.target.closest('[data-scat]');
          if (scatBtn) {
            category = scatBtn.getAttribute('data-scat');
            itemIdx = 0;
            strokes = [];
            lastAccuracy = null;
            mountBoard();
            return;
          }
          var sidxBtn = e.target.closest('[data-sidx]');
          if (sidxBtn) {
            itemIdx = Number(sidxBtn.getAttribute('data-sidx'));
            strokes = [];
            lastAccuracy = null;
            speak(currentItem().ar);
            mountBoard();
            return;
          }
          if (e.target.closest('[data-sprev]')) {
            var len = currentList().length;
            itemIdx = (itemIdx - 1 + len) % len;
            strokes = [];
            lastAccuracy = null;
            speak(currentItem().ar);
            mountBoard();
            return;
          }
          if (e.target.closest('[data-snext]')) {
            itemIdx = (itemIdx + 1) % currentList().length;
            strokes = [];
            lastAccuracy = null;
            speak(currentItem().ar);
            mountBoard();
            return;
          }
          var splayBtn = e.target.closest('[data-splay]');
          if (splayBtn) {
            playWithEq(splayBtn, currentItem().ar);
            return;
          }
          var bstyleBtn = e.target.closest('[data-bstyle]');
          if (bstyleBtn) {
            boardStyle = bstyleBtn.getAttribute('data-bstyle');
            if (boardStyle === 'parchment' && inkColor === '#f8fafc') inkColor = '#1e293b';
            if (boardStyle === 'slate' && inkColor === '#1e293b') inkColor = '#f8fafc';
            mountBoard();
            return;
          }
          if (e.target.closest('[data-sguide]')) {
            showGuide = !showGuide;
            mountBoard();
            return;
          }
          var sinkBtn = e.target.closest('[data-sink]');
          if (sinkBtn) {
            inkColor = sinkBtn.getAttribute('data-sink');
            rootEl.querySelectorAll('[data-sink]').forEach(function (s) {
              s.classList.toggle('active', s.getAttribute('data-sink') === inkColor);
            });
            return;
          }
          var snibBtn = e.target.closest('[data-snib]');
          if (snibBtn) {
            nibSize = Number(snibBtn.getAttribute('data-snib'));
            rootEl.querySelectorAll('[data-snib]').forEach(function (s) {
              s.classList.toggle('nqp-btn-primary', Number(s.getAttribute('data-snib')) === nibSize);
            });
            return;
          }
          if (e.target.closest('[data-sundo]')) {
            if (strokes.length) {
              strokes.pop();
              renderCanvas(false);
              evaluateTraceAccuracy();
            }
            return;
          }
          if (e.target.closest('[data-sclear]')) {
            strokes = [];
            lastAccuracy = null;
            renderCanvas(false);
            updateAccuracyBadge();
          }
        });
      }
    }

    mountBoard();
  }

  /* ========================================================================
     14. STUDIO 8: LOCAL VOICE MIRROR STUDIO (voice & openVoiceMirror)
     ======================================================================== */
  var VOICE_PRESETS = [
    { id: 'letters', ur: '۲۹ حروف', ro: '29 Huroof', en: '29 Letters', get: function () { return (getCurriculum().letters || []).map(function (l) { return l.ar; }); } },
    { id: 'harakat', ur: 'حرکات و مشق', ro: 'Harakat o Mashq', en: 'Harakat & Mashq', get: function () { return ['بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ', 'دَرَسَ', 'عَبَدَ', 'شَهِدَ', 'رُسُلُ', 'زَادَ', 'دِیْنِیْ', 'قُوْلُوْا']; } },
    { id: 'tajweed', ur: 'تجوید و قلقلہ', ro: 'Tajweed o Qalqalah', en: 'Tajweed Phrases', get: function () { return ['طَیْرًا اَبَابِیْلَ', 'كُنْتُ تُرَابًا', 'یَجْعَلْ', 'اَرْسَلْنَا', 'جَآءَ', 'الٓمّٓ', 'مِنْ رَّبِّكَ', 'مَنْۢ بَخِلَ']; } },
    { id: 'kalima', ur: 'کلمات و اذان', ro: 'Kalimaat o Azan', en: 'Kalimaat & Azan', get: function () { return extractTakhtiItems(28).slice(0, 6).concat(extractTakhtiItems(29).slice(0, 3)).map(function (x) { return x.ar; }); } }
  ];

  function mountVoiceMirror(targetEl, initialArabic, isModal) {
    var presetId = 'harakat';
    var currentAr = cleanAr(initialArabic || 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ');
    var isRecording = false;
    var disposed = false;
    var recGen = 0;
    var mediaRecorder = null;
    var mediaStream = null;
    var audioCtx = null;
    var analyser = null;
    var freqData = null; // Allocated ONCE on recording start (zero 60fps allocations!)
    var cachedBars = []; // Cached SVG <rect> bar nodes ONCE on paint!
    var rafId = null;
    var tickTimer = null;
    var autoStopTimer = null;
    var compareTimer = null;
    var recordStart = 0;
    var elapsedSec = 0;
    var recordedUrl = null;
    var playbackAudio = null;
    var errorUr = '';
    var errorRo = '';
    var errorEn = '';

    function clearCompareTimer() {
      if (compareTimer) { clearTimeout(compareTimer); compareTimer = null; }
    }

    function cacheWaveformBars() {
      var meterEl = targetEl.querySelector('.nqp-voice-meter');
      if (!meterEl) { cachedBars = []; return; }
      var tagged = meterEl.querySelectorAll('.qv-wf-bar, .nqp-wf-bar');
      if (tagged && tagged.length) {
        cachedBars = Array.prototype.slice.call(tagged);
        return;
      }
      var allRects = meterEl.querySelectorAll('svg rect');
      var bars = [];
      for (var i = 0; i < allRects.length; i++) {
        var r = allRects[i];
        if (r.hasAttribute('data-bg')) continue;
        var rw = Number(r.getAttribute('width') || 0);
        if (rw > 24) continue;
        bars.push(r);
      }
      cachedBars = bars;
    }

    function stopStream() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
      if (autoStopTimer) { clearTimeout(autoStopTimer); autoStopTimer = null; }
      freqData = null;
      if (mediaStream) {
        mediaStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
        mediaStream = null;
      }
      if (audioCtx) {
        try {
          if (audioCtx.state !== 'closed' && typeof audioCtx.close === 'function') {
            audioCtx.close().catch(function () {});
          }
        } catch (e) {}
        audioCtx = null;
        analyser = null;
      }
    }

    function abortActive(shouldRepaint) {
      recGen++;
      clearCompareTimer();
      var wasRecording = isRecording;
      isRecording = false;
      if (mediaRecorder) {
        try {
          mediaRecorder.ondataavailable = null;
          mediaRecorder.onstop = null;
          if (mediaRecorder.state === 'recording') mediaRecorder.stop();
        } catch (e) {}
        mediaRecorder = null;
      }
      stopStream();
      if (playbackAudio) {
        try { playbackAudio.pause(); } catch (e) {}
        playbackAudio = null;
      }
      if (shouldRepaint && !disposed && wasRecording) {
        paint();
      }
    }

    function suspendVoice() {
      abortActive(true);
    }

    function teardownVoice() {
      if (disposed) return;
      disposed = true;
      unregisterSuspender(suspendVoice);
      abortActive(false);
      if (recordedUrl) {
        try { URL.revokeObjectURL(recordedUrl); } catch (e) {}
        recordedUrl = null;
      }
    }

    registerSuspender(suspendVoice);
    if (!isModal) registerCleanup(teardownVoice);

    function startRecording() {
      if (disposed) return;
      errorUr = '';
      errorRo = '';
      errorEn = '';
      clearCompareTimer();
      stopVideo(true);
      stopAudio();
      if (playbackAudio) { try { playbackAudio.pause(); } catch (e) {} }

      var supported = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined');
      if (!supported) {
        errorUr = 'آپ کے براؤزر میں مائیکروفون ریکارڈنگ دستیاب نہیں ہے (یا صفحہ HTTPS پر نہیں کھلا)۔';
        errorRo = 'Aap ke browser mein microphone recording dastiyab nahi hai (ya safha HTTPS par nahi khula).';
        errorEn = 'Microphone recording is not supported in this browser context (HTTPS or localhost is required).';
        paint();
        return;
      }

      var myGen = ++recGen;
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (disposed || myGen !== recGen || (typeof document !== 'undefined' && document.hidden)) {
          stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
          return;
        }
        mediaStream = stream;
        var chunks = [];
        var options = {};
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          options.mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/mp4')) {
          options.mimeType = 'audio/mp4';
        }

        try {
          mediaRecorder = new MediaRecorder(stream, options);
        } catch (e) {
          mediaRecorder = new MediaRecorder(stream);
        }

        mediaRecorder.ondataavailable = function (ev) {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        mediaRecorder.onstop = function () {
          isRecording = false;
          var durationSec = (Date.now() - recordStart) / 1000;
          stopStream();
          if (disposed || myGen !== recGen) return;

          if (chunks.length && durationSec >= 0.6) {
            if (recordedUrl) { try { URL.revokeObjectURL(recordedUrl); } catch (e) {} }
            var blob = new Blob(chunks, { type: (mediaRecorder && mediaRecorder.mimeType) || 'audio/webm' });
            recordedUrl = URL.createObjectURL(blob);
            addXp(5);
            sfx('correct');
          } else {
            errorUr = 'ریکارڈنگ بہت مختصر تھی؛ برائے مہربانی کم از کم ۱ سیکنڈ واضح آواز میں پڑھیں۔';
            errorRo = 'Recording bohat mukhtasar thi; baraye meharbani kam az kam 1 second waazeh aawaz mein parhein.';
            errorEn = 'Recording was too short; please recite clearly for at least 0.6 seconds.';
          }
          paint();
        };

        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (AC) {
            audioCtx = new AC();
            var src = audioCtx.createMediaStreamSource(stream);
            analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64;
            src.connect(analyser);
            // Allocate Uint8Array ONCE when recording starts!
            freqData = new Uint8Array(analyser.frequencyBinCount);
          }
        } catch (e) {}

        isRecording = true;
        elapsedSec = 0;
        recordStart = Date.now();
        mediaRecorder.start();
        paint();

        tickTimer = setInterval(function () {
          if (disposed || !isRecording) return;
          elapsedSec = Math.min(10, (Date.now() - recordStart) / 1000);
          var tEl = targetEl.querySelector('[data-rec-timer]');
          if (tEl) {
            tEl.textContent = T(
              num(elapsedSec.toFixed(1)) + ' / ۱۰ سیکنڈ',
              elapsedSec.toFixed(1) + 's / 10.0s',
              elapsedSec.toFixed(1) + 's / 10.0s'
            );
          }
        }, 100);

        autoStopTimer = setTimeout(function () {
          stopRecording();
        }, 10000);

        if (analyser) animateMeter();
      }).catch(function (err) {
        stopStream();
        if (disposed || myGen !== recGen) return;
        var name = (err && err.name) || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          errorUr = 'مائیکروفون کی اجازت مسترد کر دی گئی۔ براؤزر سیٹنگز سے مائیکروفون کی اجازت دیں۔';
          errorRo = 'Microphone ki ijazat mustarad kar di gayi. Browser settings se microphone ki ijazat dein.';
          errorEn = 'Microphone permission was denied. Please allow microphone access in your browser settings.';
        } else if (name === 'NotFoundError') {
          errorUr = 'کوئی مائیکروفون نہیں ملا۔ برائے مہربانی ہیڈسیٹ یا مائیک جوڑیں۔';
          errorRo = 'Koi microphone nahi mila. Baraye meharbani headset ya mic jodein.';
          errorEn = 'No microphone detected on this device.';
        } else {
          errorUr = 'مائیکروفون شروع کرنے میں دشواری پیش آئی (محفوظ HTTPS رابطہ درکار ہو سکتا ہے)۔';
          errorRo = 'Microphone shuru karne mein dushwari pesh aayi (mahfooz HTTPS raabta darkar ho sakta hai).';
          errorEn = 'Could not access microphone. A secure HTTPS connection may be required.';
        }
        paint();
      });
    }

    function stopRecording() {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        try { mediaRecorder.stop(); } catch (e) {}
      } else {
        isRecording = false;
        stopStream();
        if (!disposed) paint();
      }
    }

    // P2 60fps GPU-composited audio waveform loop: ZERO allocations, ZERO DOM queries, ZERO reflow!
    function animateMeter() {
      if (disposed || !isRecording || !analyser || !freqData) return;
      analyser.getByteFrequencyData(freqData);
      var barLen = cachedBars.length;
      if (barLen > 0) {
        var half = (barLen - 1) * 0.5;
        var binCount = freqData.length;
        for (var i = 0; i < barLen; i++) {
          var dist = Math.abs(i - half);
          var binIdx = Math.min(binCount - 1, Math.floor(dist * 1.4));
          var val = freqData[binIdx] || 0;
          var scale = 0.14 + (val / 255) * 0.86;
          cachedBars[i].style.transform = 'scaleY(' + scale.toFixed(3) + ')';
        }
      }
      rafId = requestAnimationFrame(animateMeter);
    }

    function playMine() {
      if (disposed || !recordedUrl) return;
      stopAudio();
      if (playbackAudio) { try { playbackAudio.pause(); } catch (e) {} }
      playbackAudio = new Audio(recordedUrl);
      playbackAudio.play().catch(function () {});
    }

    function compareSideBySide() {
      if (disposed || !recordedUrl) return;
      clearCompareTimer();
      if (playbackAudio) { try { playbackAudio.pause(); } catch (e) {} }
      speak(currentAr, {
        onEnd: function () {
          if (disposed || !recordedUrl) return;
          compareTimer = setTimeout(function () {
            if (!disposed && recordedUrl) playMine();
          }, 320);
        }
      });
    }

    function paint() {
      if (disposed) return;
      var activePreset = VOICE_PRESETS.find(function (p) { return p.id === presetId; }) || VOICE_PRESETS[0];
      var chips = activePreset.get();

      targetEl.innerHTML =
        '<div class="' + (isModal ? '' : 'nqp-root') + '">' +
          (!isModal ? renderTopBar('اپنی آواز کا موازنہ', 'Local Voice Mirror Studio', 'Apni Aawaz ka Muwaznah', '<span class="nqp-chip ok">' + icon('lock', 'nqp-ic-sm') + L('مقامی و محفوظ', '100% Private Local', '100% Maqami o Mahfooz') + '</span>', true) : '') +
          '<div class="nqp-stage">' +
            '<div class="nqp-prompt-box">' +
              '<div class="nqp-muted">' + L(
                'آپ کی آواز صرف اسی ڈیوائس پر عارضی طور پر رہتی ہے اور کہیں اپلوڈ نہیں ہوتی۔',
                'Your voice stays strictly in local RAM and is never uploaded anywhere.',
                'Aap ki aawaz sirf isi device par aarizi taur par rehti hai aur kahin upload nahi hoti.'
              ) + '</div>' +
              '<div class="nqp-hero-ar' + (currentAr.length > 16 ? ' long' : '') + '">' + fmtAr(currentAr, true) + '</div>' +
              '<div class="nqp-audio-bar">' +
                '<button type="button" class="nqp-btn nqp-btn-primary" data-vm-qari>' + visualAudioEqSvg(false) + L('استاذ کی آواز سنیں', 'Play Qari Audio', 'Ustaad ki Aawaz Sunein') + '</button>' +
                '<button type="button" class="nqp-btn" data-vm-slow>' + icon('slow_motion_video') + L('آہستہ سنیں', 'Slow', 'Aahista Sunein') + '</button>' +
              '</div>' +

              '<div class="nqp-voice-meter' + (isRecording ? ' is-recording' : '') + '" aria-hidden="true">' + visualVoiceWaveformSvg(24) + '</div>' +

              '<div class="nqp-audio-bar">' +
                '<button type="button" class="nqp-btn nqp-rec-btn' + (isRecording ? ' recording' : '') + '" data-vm-rec>' +
                  icon(isRecording ? 'stop_circle' : 'mic') +
                  (isRecording
                    ? L('ریکارڈنگ روکیں', 'Stop Recording', 'Recording Rokein')
                    : L('اپنی آواز ریکارڈ کریں', 'Record Your Voice', 'Apni Aawaz Record Karein')) +
                '</button>' +
              '</div>' +
              '<div class="nqp-muted" data-rec-timer style="font-weight:700;">' +
                (isRecording
                  ? esc(T(num(elapsedSec.toFixed(1)) + ' / ۱۰ سیکنڈ', elapsedSec.toFixed(1) + 's / 10.0s', elapsedSec.toFixed(1) + 's / 10.0s'))
                  : (recordedUrl
                      ? L('ریکارڈنگ تیار ہے! نیچے سنیں یا موازنہ کریں۔', 'Recording ready! Listen or compare below.', 'Recording tayyar hai! Neeche sunein ya muwaznah karein.')
                      : L('زیادہ سے زیادہ ۱۰ سیکنڈ ریکارڈنگ', 'Up to 10 seconds per clip', 'Zyada se zyada 10 second recording'))) +
              '</div>' +

              (recordedUrl
                ? '<div class="nqp-audio-bar">' +
                    '<button type="button" class="nqp-btn nqp-btn-ok" data-vm-mine>' + icon('play_circle') + L('اپنی آواز سنیں', 'Play My Recording', 'Apni Aawaz Sunein') + '</button>' +
                    '<button type="button" class="nqp-btn" data-vm-compare>' + icon('compare_arrows') + L('باری باری موازنہ', 'Compare (Qari then Me)', 'Baari Baari Muwaznah') + '</button>' +
                  '</div>'
                : '') +

              (errorUr
                ? '<div class="nqp-fb err" style="width:100%;max-width:520px;text-align:start;">' + L(errorUr, errorEn, errorRo) + '</div>'
                : '') +
            '</div>' +

            '<div style="border-top:1px solid var(--border,rgba(228,184,91,0.16));padding-top:14px;margin-top:8px;">' +
              '<div class="nqp-pills" style="margin-bottom:8px;">' +
                VOICE_PRESETS.map(function (p) {
                  return '<button type="button" class="nqp-pill' + (presetId === p.id ? ' active' : '') + '" data-vm-preset="' + p.id + '">' + L(p.ur, p.en, p.ro) + '</button>';
                }).join('') +
              '</div>' +
              '<div class="nqp-slate-strip">' +
                chips.map(function (arTxt) {
                  return '<button type="button" class="nqp-slate-chip' + (arTxt === currentAr ? ' active' : '') + '" data-vm-pick="' + esc(arTxt) + '" style="padding:4px 12px;">' +
                    '<span class="nqp-ar" style="font-size:24px;">' + esc(arTxt) + '</span>' +
                  '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      cacheWaveformBars();

      var rootEl = targetEl.firstElementChild;
      if (rootEl) {
        rootEl.addEventListener('click', function (e) {
          if (!isModal && e.target.closest('[data-nqp-back]')) { navigate('hub'); return; }
          var qBtn = e.target.closest('[data-vm-qari]');
          if (qBtn) { clearCompareTimer(); playWithEq(qBtn, currentAr); return; }
          if (e.target.closest('[data-vm-slow]')) {
            clearCompareTimer();
            playWithEq(rootEl.querySelector('[data-vm-qari]'), currentAr, { rate: 0.72 });
            return;
          }
          if (e.target.closest('[data-vm-rec]')) {
            if (isRecording) stopRecording();
            else startRecording();
            return;
          }
          if (e.target.closest('[data-vm-mine]')) { clearCompareTimer(); playMine(); return; }
          if (e.target.closest('[data-vm-compare]')) { compareSideBySide(); return; }
          var preBtn = e.target.closest('[data-vm-preset]');
          if (preBtn) {
            presetId = preBtn.getAttribute('data-vm-preset');
            paint();
            return;
          }
          var pickBtn = e.target.closest('[data-vm-pick]');
          if (pickBtn) {
            clearCompareTimer();
            currentAr = pickBtn.getAttribute('data-vm-pick');
            speak(currentAr);
            paint();
          }
        });
      }
    }

    paint();
    return teardownVoice;
  }

  /* ========================================================================
     15. STUDIO 9: HARDOI PAGE 1 ENROLLMENT CARD & ILLUMINATED PNG CERTIFICATE
     ======================================================================== */
  function drawStarOrnament(ctx, cx, cy, outerR, innerR, points, strokeColor, fillColor) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var r = (i % 2 === 0) ? outerR : innerR;
      var angle = (Math.PI / points) * i - Math.PI / 2;
      var x = cx + Math.cos(angle) * r;
      var y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    if (fillColor) { ctx.fillStyle = fillColor; ctx.fill(); }
    if (strokeColor) { ctx.strokeStyle = strokeColor; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  }

  function renderCertificateCanvas(canvas, profile, completedCount) {
    var W = 1600;
    var H = 1120;
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var l = lang();
    var isUr = (l === 'ur');
    var isRo = (l === 'ro');
    var isFull = completedCount >= 29;
    var clamped29 = Math.min(29, completedCount);
    var LATIN_SERIF = 'Georgia, "Times New Roman", serif';
    var LATIN_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    var NASTALEEQ = '"Jameel Noori Nastaleeq", serif';
    var QURAN_AR = '"AlQuran Neo v5x1", serif';

    // 1. Royal Emerald Sanctuary Outer Frame
    var bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#072720');
    bgGrad.addColorStop(0.5, '#0c3a2f');
    bgGrad.addColorStop(1, '#061f19');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric lattice in outer frame
    ctx.save();
    ctx.strokeStyle = 'rgba(228,184,91,0.08)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx < W; gx += 64) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (var gy = 0; gy < H; gy += 64) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }
    ctx.restore();

    // 2. Warm Illuminated Ivory Manuscript Panel
    var pad = 62;
    ctx.save();
    ctx.fillStyle = '#fbf6e9';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 30;
    ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);
    ctx.restore();

    var vig = ctx.createRadialGradient(W / 2, H / 2, 180, W / 2, H / 2, W * 0.62);
    vig.addColorStop(0, 'rgba(255,252,240,0)');
    vig.addColorStop(1, 'rgba(201,161,74,0.16)');
    ctx.fillStyle = vig;
    ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);

    // 3. Double Gilded Ornamental Gold Borders
    ctx.strokeStyle = '#c59638';
    ctx.lineWidth = 6;
    ctx.strokeRect(pad + 14, pad + 14, W - (pad + 14) * 2, H - (pad + 14) * 2);

    ctx.strokeStyle = '#0e4437';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(pad + 26, pad + 26, W - (pad + 26) * 2, H - (pad + 26) * 2);

    ctx.strokeStyle = '#d9b158';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad + 34, pad + 34, W - (pad + 34) * 2, H - (pad + 34) * 2);

    var corners = [
      [pad + 54, pad + 54],
      [W - pad - 54, pad + 54],
      [pad + 54, H - pad - 54],
      [W - pad - 54, H - pad - 54]
    ];
    corners.forEach(function (pt) {
      drawStarOrnament(ctx, pt[0], pt[1], 24, 11, 8, '#9a7022', '#e4b85b');
      drawStarOrnament(ctx, pt[0], pt[1], 10, 5, 8, '#0c3a2f', '#0c3a2f');
    });

    // 4. Illuminated Emerald Header Banner + Arabic Bismillah (Always AlQuran Neo v5x1)
    ctx.save();
    ctx.fillStyle = '#0b362c';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(W / 2 - 420, 116, 840, 88, 44) : ctx.rect(W / 2 - 420, 116, 840, 88);
    ctx.fill();
    ctx.strokeStyle = '#d9b158';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8e6b4';
    ctx.font = 'normal 42px ' + QURAN_AR;
    ctx.fillText('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ', W / 2, 160);
    ctx.restore();

    // 5. Certificate Main Title & Subtitle (STRICT SINGLE LANGUAGE)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isUr) {
      ctx.direction = 'rtl';
      ctx.fillStyle = '#0b362c';
      ctx.font = 'normal 64px ' + NASTALEEQ;
      ctx.fillText(isFull ? 'سندِ تکمیلِ مکمل نورانی قاعدہ' : 'سندِ پیش رفت و امتیازی کارکردگی', W / 2, 266);
      ctx.fillStyle = '#9a7022';
      ctx.font = 'normal 32px ' + NASTALEEQ;
      ctx.fillText('مکمل نورانی قاعدہ (اشرف المدارس، ہردوئی ایڈیشن)', W / 2, 324);
    } else if (isRo) {
      ctx.direction = 'ltr';
      ctx.fillStyle = '#0b362c';
      ctx.font = 'bold 46px ' + LATIN_SERIF;
      ctx.fillText(isFull ? 'Sanad-e-Takmeel: Mukammal Noorani Qaida' : 'Sanad-e-Peshraft o Imtiyazi Karkardagi', W / 2, 266);
      ctx.fillStyle = '#9a7022';
      ctx.font = 'bold 20px ' + LATIN_SANS;
      ctx.fillText('MUKAMMAL NOORANI QAIDA (ASHRAF-UL-MADARIS, HARDOI EDITION)', W / 2, 322);
    } else {
      ctx.direction = 'ltr';
      ctx.fillStyle = '#0b362c';
      ctx.font = 'bold 48px ' + LATIN_SERIF;
      ctx.fillText(isFull ? 'Certificate of Completion' : 'Certificate of Progress & Excellence', W / 2, 266);
      ctx.fillStyle = '#9a7022';
      ctx.font = 'bold 20px ' + LATIN_SANS;
      ctx.fillText('MUKAMMAL NOORANI QAIDA (ASHRAF-UL-MADARIS, HARDOI EDITION)', W / 2, 322);
    }
    ctx.restore();

    // 6. Prophetic Hadith Cartouche (Arabic Hadith in AlQuran Neo v5x1 + Translation in Active Single Language)
    ctx.save();
    ctx.fillStyle = 'rgba(11,54,44,0.06)';
    ctx.strokeStyle = 'rgba(197,150,56,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(210, 358, W - 420, 134, 18) : ctx.rect(210, 358, W - 420, 134);
    ctx.fill();
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0c3a2f';
    ctx.font = 'normal 42px ' + QURAN_AR;
    ctx.fillText('خَیْرُكُمْ مَنْ تَعَلَّمَ الْقُرْاٰنَ وَعَلَّمَهُ', W / 2, 405);

    ctx.fillStyle = '#4a3d28';
    if (isUr) {
      ctx.direction = 'rtl';
      ctx.font = 'normal 30px ' + NASTALEEQ;
      ctx.fillText('تم میں سب سے بہتر وہ لوگ ہیں جو قرآن کا علم حاصل کریں اور (دوسروں کو) اس کی تعلیم دیں', W / 2, 462);
    } else if (isRo) {
      ctx.direction = 'ltr';
      ctx.font = 'italic 22px ' + LATIN_SERIF;
      ctx.fillText('"Tum mein sab se behtar woh log hain jo Quran ka ilm haasil karein aur doosron ko is ki taleem dein."', W / 2, 462);
    } else {
      ctx.direction = 'ltr';
      ctx.font = 'italic 23px ' + LATIN_SERIF;
      ctx.fillText('"The best among you are those who learn the Quran and teach it to others."', W / 2, 462);
    }
    ctx.restore();

    // 7. Student Name Centerpiece (Single-Language Placeholders & Presentation Line)
    var blankLg = isUr ? '۔۔۔۔۔۔۔۔۔۔۔۔۔۔۔۔۔۔۔۔' : '________________________';
    var blankSm = isUr ? '۔۔۔۔۔۔۔۔۔۔۔۔۔۔' : '__________________';
    var studentText = (profile.student || '').trim() || blankLg;
    var teacherText = (profile.teacher || '').trim() || blankSm;
    var madrasaText = (profile.madrasa || '').trim() || blankSm;
    var dateText = (profile.date || '').trim() || formatTodayStr();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#6b5a3e';
    if (isUr) {
      ctx.direction = 'rtl';
      ctx.font = 'normal 34px ' + NASTALEEQ;
      ctx.fillText('یہ سندِ اعزاز پیش کی جاتی ہے بخدمتِ', W / 2, 540);
    } else if (isRo) {
      ctx.direction = 'ltr';
      ctx.font = 'italic 26px ' + LATIN_SERIF;
      ctx.fillText('Yeh Sanad-e-Aizaz pesh ki jaati hai bakhidmat-e-', W / 2, 540);
    } else {
      ctx.direction = 'ltr';
      ctx.font = 'italic 26px ' + LATIN_SERIF;
      ctx.fillText('This Certificate of Recognition is Proudly Presented to', W / 2, 540);
    }

    var studentHasArabicScript = /[\u0600-\u06FF]/.test(studentText);
    ctx.fillStyle = '#072720';
    if (studentHasArabicScript) {
      ctx.direction = 'rtl';
      ctx.font = 'normal 62px ' + NASTALEEQ;
    } else {
      ctx.direction = 'ltr';
      ctx.font = 'bold 52px ' + LATIN_SERIF;
    }
    ctx.fillText(studentText, W / 2, 622);

    // Gold flourish underline under student name
    var ulGrad = ctx.createLinearGradient(420, 0, W - 420, 0);
    ulGrad.addColorStop(0, 'rgba(197,150,56,0)');
    ulGrad.addColorStop(0.5, '#c59638');
    ulGrad.addColorStop(1, 'rgba(197,150,56,0)');
    ctx.strokeStyle = ulGrad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(420, 672);
    ctx.lineTo(W - 420, 672);
    ctx.stroke();

    // 8. Enrollment Details Row (Madrasa & Teacher - Strict Single Language)
    ctx.fillStyle = '#2d3b36';
    if (isUr) {
      ctx.direction = 'rtl';
      ctx.font = 'normal 36px ' + NASTALEEQ;
      ctx.fillText('مدرسہ / مکتب :  ' + madrasaText + '        |        اسمِ استاذ :  ' + teacherText, W / 2, 738);
    } else if (isRo) {
      ctx.direction = 'ltr';
      ctx.font = '600 24px ' + LATIN_SANS;
      ctx.fillText('Madrasah / Maktab: ' + madrasaText + '     |     Ustaad: ' + teacherText, W / 2, 738);
    } else {
      ctx.direction = 'ltr';
      ctx.font = '600 24px ' + LATIN_SANS;
      ctx.fillText('Madrasah / Maktab: ' + madrasaText + '     |     Teacher: ' + teacherText, W / 2, 738);
    }
    ctx.restore();

    // 9. Illuminated Gold Progress Seal Medallion (Bottom Center - 29 Denominator)
    var sealX = W / 2;
    var sealY = 890;
    drawStarOrnament(ctx, sealX, sealY, 86, 72, 16, '#9a7022', '#e4b85b');
    ctx.save();
    ctx.beginPath();
    ctx.arc(sealX, sealY, 64, 0, Math.PI * 2);
    ctx.fillStyle = '#0b362c';
    ctx.fill();
    ctx.strokeStyle = '#f8e6b4';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8e6b4';
    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.font = 'bold 28px ' + LATIN_SANS;
    ctx.fillText(num(clamped29) + ' / ' + num(29), sealX, sealY - 14);
    if (isUr) {
      ctx.font = 'normal 26px ' + NASTALEEQ;
      ctx.fillText('تختیاں مکمل', sealX, sealY + 24);
    } else if (isRo) {
      ctx.font = 'bold 13px ' + LATIN_SANS;
      ctx.fillText('TAKHTIYAN', sealX, sealY + 14);
      ctx.fillText('MUKAMMAL', sealX, sealY + 30);
    } else {
      ctx.font = 'bold 13px ' + LATIN_SANS;
      ctx.fillText('LESSONS', sealX, sealY + 14);
      ctx.fillText('COMPLETED', sealX, sealY + 30);
    }
    ctx.restore();

    // 10. Signature Line, Date & Heritage Footer (Strict Single Language)
    ctx.save();
    ctx.strokeStyle = '#9a7022';
    ctx.lineWidth = 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Left: Date
    ctx.beginPath(); ctx.moveTo(220, 916); ctx.lineTo(540, 916); ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.direction = 'ltr';
    ctx.font = 'bold 24px ' + LATIN_SANS;
    ctx.fillText(isUr ? num(dateText) : dateText, 380, 892);
    ctx.fillStyle = '#5a4a2e';
    if (isUr) {
      ctx.direction = 'rtl';
      ctx.font = 'normal 30px ' + NASTALEEQ;
      ctx.fillText('تاریخِ اجرا', 380, 952);
    } else if (isRo) {
      ctx.direction = 'ltr';
      ctx.font = '600 20px ' + LATIN_SANS;
      ctx.fillText('Tareekh-e-Ijra', 380, 952);
    } else {
      ctx.direction = 'ltr';
      ctx.font = '600 20px ' + LATIN_SANS;
      ctx.fillText('Date Issued', 380, 952);
    }

    // Right: Teacher Signature
    ctx.beginPath(); ctx.moveTo(W - 540, 916); ctx.lineTo(W - 220, 916); ctx.stroke();
    ctx.fillStyle = '#5a4a2e';
    if (isUr) {
      ctx.direction = 'rtl';
      ctx.font = 'normal 30px ' + NASTALEEQ;
      ctx.fillText('دستخط معلم', W - 380, 952);
    } else if (isRo) {
      ctx.direction = 'ltr';
      ctx.font = '600 20px ' + LATIN_SANS;
      ctx.fillText('Dastakhat-e-Muallim', W - 380, 952);
    } else {
      ctx.direction = 'ltr';
      ctx.font = '600 20px ' + LATIN_SANS;
      ctx.fillText('Teacher Signature', W - 380, 952);
    }

    // Heritage Footer
    ctx.fillStyle = '#7a6845';
    if (isUr) {
      ctx.direction = 'rtl';
      ctx.font = 'normal 26px ' + NASTALEEQ;
      ctx.fillText('مکمل نورانی قاعدہ (اشرف المدارس، مجلس دعوۃ الحق ہردوئی ایڈیشن)', W / 2, 1018);
    } else if (isRo) {
      ctx.direction = 'ltr';
      ctx.font = '600 18px ' + LATIN_SANS;
      ctx.fillText('Mukammal Noorani Qaida (Ashraf-ul-Madaris, Majlis-e-Dawat-ul-Haq, Hardoi Edition)', W / 2, 1018);
    } else {
      ctx.direction = 'ltr';
      ctx.font = '600 18px ' + LATIN_SANS;
      ctx.fillText('Mukammal Noorani Qaida (Ashraf-ul-Madaris, Majlis-e-Dawat-ul-Haq, Hardoi Edition)', W / 2, 1018);
    }
    ctx.restore();
  }

  function renderEnrollmentAndCertImpl(targetEl, showBack) {
    injectStyles();
    var prof = getProfile();
    var completed = getCompletedIds();

    targetEl.innerHTML =
      '<div class="' + (showBack ? 'nqp-root' : '') + '">' +
        (showBack ? renderTopBar('صفحہ ۱ کارڈ و سندِ تکمیل', 'Enrollment Card & Certificate', 'Safha 1 Card o Sanad-e-Takmeel', '<span class="nqp-chip ok">' + esc(num(Math.min(29, completed.length)) + ' / ' + num(29)) + '</span>', true) : '') +
        '<div class="nqp-stage">' +
          '<div style="margin-bottom:14px;">' +
            '<h3 class="nqp-sec-title" style="margin-bottom:4px;">' + icon('badge', 'nqp-ic-sm') + L('صفحہ ۱ اندراج کارڈ (ہردوئی نسخہ)', 'Hardoi Page 1 Enrollment Card', 'Safha 1 Indiraj Card (Hardoi Nuskha)') + '</h3>' +
            '<div class="nqp-muted">' + L(
              'اپنا نام، استاذ اور مدرسہ درج کریں تاکہ سند پر خودکار طریقے سے شائع ہو۔',
              'Enter your student, teacher, and madrasa details to personalize your certificate.',
              'Apna naam, Ustaad aur Madrasah darj karein taake sanad par khudkar tareeqe se shaaya ho.'
            ) + '</div>' +
          '</div>' +

          '<div class="nqp-form-grid">' +
            '<label class="nqp-field">' +
              '<span>' + L('اسم گرامی متعلم :', 'Student Name:', 'Taalib-e-Ilm ka Naam:') + '</span>' +
              '<input type="text" class="nqp-input" data-pf="student" value="' + esc(prof.student) + '" placeholder="' + esc(T('متعلم کا نام لکھیں...', 'Enter student name...', 'Taalib-e-ilm ka naam likhein...')) + '" />' +
            '</label>' +
            '<label class="nqp-field">' +
              '<span>' + L('اسم گرامی متعلقہ استاذ :', 'Teacher Name:', 'Ustaad ka Naam:') + '</span>' +
              '<input type="text" class="nqp-input" data-pf="teacher" value="' + esc(prof.teacher) + '" placeholder="' + esc(T('استاذ کا نام لکھیں...', 'Enter teacher name...', 'Ustaad ka naam likhein...')) + '" />' +
            '</label>' +
            '<label class="nqp-field">' +
              '<span>' + L('مدرسہ / مکتب :', 'Madrasa / Maktab:', 'Madrasah / Maktab:') + '</span>' +
              '<input type="text" class="nqp-input" data-pf="madrasa" value="' + esc(prof.madrasa) + '" placeholder="' + esc(T('مدرسہ یا مکتب کا نام...', 'Enter madrasa or maktab...', 'Madrasah ya Maktab ka naam...')) + '" />' +
            '</label>' +
            '<label class="nqp-field">' +
              '<span>' + L('تاریخ :', 'Date:', 'Tareekh:') + '</span>' +
              '<input type="text" class="nqp-input" data-pf="date" value="' + esc(prof.date) + '" dir="ltr" />' +
            '</label>' +
          '</div>' +

          '<div class="nqp-pills" style="margin-bottom:16px;justify-content:space-between;">' +
            '<button type="button" class="nqp-btn nqp-btn-primary" data-cert-download>' +
              icon('download', 'nqp-ic-sm') + L('سند ڈاؤن لوڈ کریں (PNG)', 'Download Certificate (PNG)', 'Sanad Download Karein (PNG)') +
            '</button>' +
            '<button type="button" class="nqp-btn" data-cert-save>' +
              icon('save', 'nqp-ic-sm') + L('تفصیلات محفوظ کریں', 'Save Enrollment', 'Tafseelat Mahfooz Karein') +
            '</button>' +
          '</div>' +

          '<canvas class="nqp-cert-preview" data-cert-canvas></canvas>' +
        '</div>' +
      '</div>';

    if (showBack) bindBack(targetEl);

    var canvas = targetEl.querySelector('[data-cert-canvas]');
    var inputs = targetEl.querySelectorAll('[data-pf]');

    function collectProfile() {
      var p = {};
      inputs.forEach(function (inp) {
        p[inp.getAttribute('data-pf')] = inp.value;
      });
      return p;
    }

    function updatePreview() {
      var curP = collectProfile();
      var cnt = getCompletedIds().length;
      renderCertificateCanvas(canvas, curP, cnt);
    }

    inputs.forEach(function (inp) {
      inp.addEventListener('input', function () {
        saveProfile(collectProfile());
        updatePreview();
      });
    });

    targetEl.querySelector('[data-cert-save]').addEventListener('click', function () {
      saveProfile(collectProfile());
      updatePreview();
      sfx('correct');
      toast('اندراج کارڈ کی تفصیلات محفوظ ہو گئیں!', 'Enrollment details saved!', 'Indiraj card ki tafseelat mahfooz ho gayein!');
    });

    targetEl.querySelector('[data-cert-download]').addEventListener('click', function () {
      var curP = collectProfile();
      saveProfile(curP);
      var cnt = getCompletedIds().length;

      function doExport() {
        renderCertificateCanvas(canvas, curP, cnt);
        var filename = 'noorani-qaida-certificate.png';
        if (window.AndroidBridge && typeof window.AndroidBridge.saveCertificatePng === 'function') {
          try {
            var ok = window.AndroidBridge.saveCertificatePng(filename, canvas.toDataURL('image/png'));
            if (ok !== false) {
              sfx('celebrate');
              toast('سند کامیابی سے محفوظ ہو گئی!', 'Certificate PNG saved!', 'Sanad kamyabi se mahfooz ho gayi!');
              return;
            }
          } catch (_) {}
        }
        try {
          if (canvas.toBlob) {
            canvas.toBlob(function (blob) {
              if (!blob) { fallbackDataUrl(); return; }
              var url = URL.createObjectURL(blob);
              var a = document.createElement('a');
              a.href = url;
              a.download = filename;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
              sfx('celebrate');
              toast('سند کامیابی سے ڈاؤن لوڈ ہو گئی!', 'Certificate PNG downloaded!', 'Sanad kamyabi se download ho gayi!');
            }, 'image/png');
          } else {
            fallbackDataUrl();
          }
        } catch (e) {
          fallbackDataUrl();
        }

        function fallbackDataUrl() {
          var a = document.createElement('a');
          a.href = canvas.toDataURL('image/png');
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          sfx('celebrate');
          toast('سند کامیابی سے ڈاؤن لوڈ ہو گئی!', 'Certificate PNG downloaded!', 'Sanad kamyabi se download ho gayi!');
        }
      }

      if (document.fonts && document.fonts.ready) {
        Promise.all([
          document.fonts.load('42px "AlQuran Neo v5x1"').catch(function () {}),
          document.fonts.load('48px "Jameel Noori Nastaleeq"').catch(function () {}),
          document.fonts.ready
        ]).then(doExport);
      } else {
        doExport();
      }
    });

    if (document.fonts && document.fonts.ready) {
      Promise.all([
        document.fonts.load('42px "AlQuran Neo v5x1"').catch(function () {}),
        document.fonts.load('48px "Jameel Noori Nastaleeq"').catch(function () {}),
        document.fonts.ready
      ]).then(updatePreview);
    }
    updatePreview();
  }

  /* ========================================================================
     16. FOCUSED 5-QUESTION TAKHTI QUICK CHECK (startTakhtiQuiz)
         3 curated chapter guide questions + 2 dynamic audio-listen questions
     ======================================================================== */
  function buildTakhtiQuickQuestions(takhtiId) {
    var tid = Number(takhtiId);
    var out = [];

    // 1. Pull the 3 curated chapter-specific trilingual questions from QAIDA_CHAPTER_GUIDES
    var guides = window.QAIDA_CHAPTER_GUIDES;
    var ch = guides && guides.chapters && guides.chapters[String(tid)];
    if (ch && Array.isArray(ch.quickQuiz) && ch.quickQuiz.length) {
      var curated = ch.quickQuiz.slice(0, 3);
      for (var i = 0; i < curated.length; i++) {
        var gq = curated[i];
        var optsUr = Array.isArray(gq.optionsUr) ? gq.optionsUr : [];
        var optsRo = Array.isArray(gq.optionsRo) ? gq.optionsRo : optsUr;
        var optsEn = Array.isArray(gq.optionsEn) ? gq.optionsEn : optsUr;
        var mappedOpts = optsUr.map(function (uVal, oIdx) {
          return {
            key: oIdx,
            ur: uVal,
            ro: optsRo[oIdx] != null ? optsRo[oIdx] : uVal,
            en: optsEn[oIdx] != null ? optsEn[oIdx] : uVal
          };
        });
        var heroAr = gq.ar || '';
        var playableAr = (heroAr && hasPlayableAudio(heroAr)) ? heroAr : '';
        out.push({
          kind: 'mcq_text',
          promptUr: gq.promptUr || '',
          promptRo: gq.promptRo || gq.promptEn || '',
          promptEn: gq.promptEn || '',
          heroAr: heroAr,
          isWaqf: tid === 26 && heroAr.length <= 12,
          audioAr: playableAr,
          autoPlay: false,
          answerKey: Number(gq.correctIndex || 0),
          options: shuffle(mappedOpts),
          explainUr: gq.explainUr || '',
          explainRo: gq.explainRo || gq.explainEn || '',
          explainEn: gq.explainEn || ''
        });
      }
    }

    // 2. Add 2 dynamic audio-listen questions strictly from this Takhti (total 5 questions)
    var need = Math.max(2, 5 - out.length);
    var items = extractTakhtiItems(tid);
    var listenQs = buildListenQuestions(items, need);
    for (var li = 0; li < listenQs.length; li++) {
      var lq = listenQs[li];
      out.push({
        kind: 'listen',
        promptUr: 'آواز سنیں اور درست عربی لفظ منتخب کریں:',
        promptRo: 'Aawaz sunein aur durust Arabi lafz muntakhab karein:',
        promptEn: 'Listen and tap the matching Arabic card:',
        heroAr: '',
        audioAr: lq.target.ar,
        autoPlay: true,
        answer: lq.target.ar,
        options: lq.options.map(function (o) { return o.ar; }),
        explainUr: lq.target.hintUr || '',
        explainRo: lq.target.hintRo || (lq.target.hintUr ? tx(lq.target.hintUr, 'ro') : ''),
        explainEn: lq.target.hintEn || (lq.target.hintUr ? tx(lq.target.hintUr, 'en') : '')
      });
    }

    // 3. Fallback if chapter guides weren't loaded and Takhti 25/26 need more items
    if (out.length < 5 && tid === 25) {
      buildRasmWaqfQuestions('rasm', 5 - out.length).forEach(function (q) {
        out.push({
          kind: 'mcq_ar',
          promptUr: 'قرآن مجید میں اس رسم الخط کا درست تلفظ منتخب کریں:',
          promptRo: 'Quran-e-Majeed mein is Rasm-ul-Khat ka durust talaffuz muntakhab karein:',
          promptEn: 'Choose the exact Quranic pronunciation of this written form:',
          heroAr: q.written,
          audioAr: q.pronounced,
          autoPlay: false,
          answer: q.pronounced,
          options: q.options,
          explainUr: 'لکھا ہوا: ' + q.written + ' | پڑھا ہوا: ' + q.pronounced,
          explainRo: 'Likha hua: ' + q.written + ' | Parha hua: ' + q.pronounced,
          explainEn: 'Written: ' + q.written + ' | Pronounced: ' + q.pronounced
        });
      });
    } else if (out.length < 5 && tid === 26) {
      buildRasmWaqfQuestions('waqf', 5 - out.length).forEach(function (q) {
        out.push({
          kind: 'mcq_text',
          promptUr: 'اس علامتِ وقف کا درست حکم منتخب کریں:',
          promptRo: 'Is Alamat-e-Waqf ka durust hukm muntakhab karein:',
          promptEn: 'Choose the correct ruling for this Waqf stop sign:',
          heroAr: q.symbol,
          isWaqf: true,
          audioAr: '',
          autoPlay: false,
          answerKey: q.symbol,
          options: q.options.map(function (o) { return { key: o.symbol, ur: o.ur, ro: o.ro, en: o.en }; }),
          explainUr: q.answerUr,
          explainRo: q.answerRo,
          explainEn: q.answerEn
        });
      });
    }

    return out.slice(0, 5);
  }

  function startTakhtiQuiz(takhtiId, containerEl) {
    injectStyles();
    var tid = Number(takhtiId || 1);
    var tMeta = getTakhti(tid);
    var isModal = !containerEl;
    var isInlineExternal = !isModal && (!_rootContainer || !_rootContainer.contains(containerEl));
    var titleUr = 'فوری جائزہ: تختی ' + (tMeta ? tMeta.numUr : num(tid));
    var titleRo = 'Fauri Jaiza: Takhti ' + tid;
    var titleEn = 'Quick Check: Takhti ' + tid;
    var activeTimerStop = null;

    if (!isModal && typeof containerEl.__nqpQuizCleanup === 'function') {
      try { containerEl.__nqpQuizCleanup(); } catch (e) {}
      containerEl.__nqpQuizCleanup = null;
    }

    function stopCurrentTimer() {
      if (typeof activeTimerStop === 'function') {
        try { activeTimerStop(); } catch (e) {}
        activeTimerStop = null;
      }
    }

    function mountQuiz(hostEl) {
      stopCurrentTimer();
      var questions = buildTakhtiQuickQuestions(tid);
      if (!questions.length) {
        hostEl.innerHTML = '<div class="nqp-stage">' + L(
          'اس تختی کے سوالات تیار نہیں مل سکے۔',
          'No quiz items found for this Takhti.',
          'Is Takhti ke sawalat tayyar nahi mil sake.'
        ) + '</div>';
        return;
      }

      var qIdx = 0;
      var score = 0;
      var bestStreak = 0;
      var streak = 0;
      var xpEarned = 0;
      var missed = [];
      var playTimer = null;

      function clearPlayTimer() {
        if (playTimer) { clearTimeout(playTimer); playTimer = null; }
      }
      activeTimerStop = clearPlayTimer;

      function draw() {
        clearPlayTimer();
        if (qIdx >= questions.length) {
          saveQuizBest('takhti_' + tid, score, questions.length);
          var pct = Math.round((score / questions.length) * 100);
          var passedNow = pct >= 70;
          var masteredNow = false;
          if (passedNow) {
            var newlyMastered = markTakhtiMastered(tid);
            masteredNow = true;
            if (newlyMastered) {
              // markTakhtiMastered already awarded +25 XP (no double +30 bonus!)
              xpEarned += 25;
              toast(
                'مبارک ہو! تختی ' + (tMeta ? tMeta.numUr : num(tid)) + ' مکمل ہو گئی (+۲۵ پوائنٹس)!',
                'Congratulations! Takhti ' + tid + ' mastered (+25 XP)!',
                'Mubarak ho! Takhti ' + tid + ' mukammal ho gayi (+25 XP)!'
              );
            } else {
              toast(
                'ما شاء اللہ! تختی ' + (tMeta ? tMeta.numUr : num(tid)) + ' کی عمدہ دہرائی مکمل!',
                'Well done! Takhti ' + tid + ' review passed!',
                'MashaAllah! Takhti ' + tid + ' ki umdah dohraai mukammal!'
              );
            }
          }
          renderQuizSummary(hostEl, {
            score: score,
            total: questions.length,
            bestStreak: bestStreak,
            xpEarned: xpEarned,
            missed: missed,
            masteredTakhti: masteredNow,
            nextTakhtiId: masteredNow && tid < 29 ? (tid + 1) : null,
            isModal: isModal,
            isInlineExternal: isInlineExternal,
            onRetry: function () { mountQuiz(hostEl); }
          });
          return;
        }

        var q = questions[qIdx];
        var answered = false;
        var pctBar = Math.round((qIdx / questions.length) * 100);
        var isLongAr = q.kind !== 'mcq_text' && q.options.some(function (o) { return String(o).length > 10; });

        var heroHtml = '';
        if (q.isWaqf && q.heroAr) {
          heroHtml = '<div class="nqp-waqf-medallion"><span class="nqp-ar">' + esc(q.heroAr) + '</span></div>';
        } else if (q.heroAr) {
          heroHtml = '<div class="nqp-hero-ar' + (q.heroAr.length > 14 ? ' long' : '') + '">' + fmtAr(q.heroAr, false) + '</div>';
        }

        var optsHtml = '';
        if (q.kind === 'mcq_text') {
          optsHtml = '<div class="nqp-opts nqp-opts-1">' +
            q.options.map(function (o, idx) {
              var curLang = lang();
              var rawOpt = String(curLang === 'ur' ? (o.ur || '') : (curLang === 'ro' ? (o.ro || o.en || o.ur || '') : (o.en || o.ur || '')));
              var isPureArOpt = /[\u0621-\u064A\u06CC]/.test(rawOpt) &&
                /^[\u0621-\u065F\u0670\u06CC\u06D6-\u06ED\s\-،,؛()\[\]0-9\u0660-\u0669/+]+$/.test(rawOpt) &&
                !/[ٹپچڈڑژکگںھہے]/.test(rawOpt);
              return '<button type="button" class="nqp-opt" data-qqopt="' + idx + '" style="min-height:60px;align-items:' + (isPureArOpt ? 'flex-end' : 'flex-start') + ';text-align:' + (isPureArOpt ? 'right' : 'start') + ';">' +
                (isPureArOpt
                  ? '<span class="nqp-ar" dir="rtl" lang="ar" style="font-size:26px;line-height:1.55;display:block;width:100%;text-align:right;">' + esc(rawOpt) + '</span>'
                  : L(o.ur, o.en, o.ro)) +
              '</button>';
            }).join('') +
          '</div>';
        } else {
          optsHtml = '<div class="nqp-opts' + (isLongAr ? '' : ' nqp-opts-2m') + '">' +
            q.options.map(function (o, idx) {
              return '<button type="button" class="nqp-opt' + (String(o).length > 12 ? ' ar-long' : '') + '" data-qqopt="' + idx + '">' +
                '<span class="nqp-ar">' + fmtAr(o, false) + '</span>' +
              '</button>';
            }).join('') +
          '</div>';
        }

        hostEl.innerHTML =
          '<div class="nqp-qq-wrap">' +
            '<div class="nqp-topbar">' +
              '<span class="nqp-chip">' + L(titleUr, titleEn, titleRo) + '</span>' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<span class="nqp-chip">' + esc(num(qIdx + 1) + ' / ' + num(questions.length)) + '</span>' +
                renderComboPill(streak) +
              '</div>' +
            '</div>' +
            '<div class="nqp-prog-wrap"><div class="nqp-prog-fill" style="width:' + pctBar + '%"></div></div>' +
            '<div class="nqp-stage">' +
              '<div class="nqp-prompt-box">' +
                '<div>' + L(q.promptUr, q.promptEn, q.promptRo) + '</div>' +
                heroHtml +
                (q.audioAr
                  ? '<div class="nqp-audio-bar">' +
                      '<button type="button" class="nqp-btn nqp-btn-primary nqp-btn-sm" data-qq-play>' + visualAudioEqSvg(false) + L('سنیں', 'Play Audio', 'Aawaz Sunein') + '</button>' +
                      '<button type="button" class="nqp-btn nqp-btn-sm" data-qq-slow>' + icon('slow_motion_video', 'nqp-ic-sm') + L('آہستہ', 'Slow', 'Aahista') + '</button>' +
                    '</div>'
                  : '') +
              '</div>' +
              optsHtml +
              '<div data-qq-fb></div>' +
            '</div>' +
          '</div>';

        var wrapEl = hostEl.firstElementChild;
        var playBtn = wrapEl ? wrapEl.querySelector('[data-qq-play]') : null;
        var optBtns = wrapEl ? wrapEl.querySelectorAll('[data-qqopt]') : [];

        if (q.autoPlay && q.audioAr) {
          playTimer = setTimeout(function () { playWithEq(playBtn, q.audioAr, { rate: 1, silentBar: true }); }, 220);
        }

        if (wrapEl) {
          wrapEl.addEventListener('click', function (e) {
            var pBtn = e.target.closest('[data-qq-play]');
            if (pBtn && q.audioAr) { playWithEq(pBtn, q.audioAr, { rate: 1, silentBar: true }); return; }
            if (e.target.closest('[data-qq-slow]') && q.audioAr) {
              playWithEq(playBtn, q.audioAr, { rate: 0.72, silentBar: true });
              return;
            }
            if (e.target.closest('[data-qq-next]')) { qIdx++; draw(); return; }

            var btn = e.target.closest('[data-qqopt]');
            if (!btn || answered) return;
            answered = true;
            var idx = Number(btn.getAttribute('data-qqopt'));
            var isOk = q.kind === 'mcq_text'
              ? (q.options[idx].key === q.answerKey)
              : (q.options[idx] === q.answer);

            optBtns.forEach(function (b) {
              b.disabled = true;
              var bi = Number(b.getAttribute('data-qqopt'));
              var match = q.kind === 'mcq_text' ? (q.options[bi].key === q.answerKey) : (q.options[bi] === q.answer);
              if (match) b.classList.add('is-correct');
            });

            if (isOk) {
              score++;
              streak++;
              if (streak > bestStreak) bestStreak = streak;
              xpEarned += 8;
              addXp(8);
              sfx('correct');
            } else {
              btn.classList.add('is-wrong');
              streak = 0;
              sfx('wrong');
              var missAr = q.audioAr || q.heroAr || (typeof q.answer === 'string' ? q.answer : '');
              if (missAr) {
                missed.push({
                  ar: missAr,
                  labelUr: tMeta ? ('تختی ' + tMeta.numUr) : '',
                  labelRo: 'Takhti ' + tid,
                  labelEn: 'Takhti ' + tid
                });
                recordMistake({
                  key: 'tquiz:' + tid + ':' + normKey(missAr),
                  ar: missAr,
                  takhtiId: tid,
                  type: 'takhti_quiz',
                  hintUr: q.explainUr || (tMeta ? tMeta.titleUr : ''),
                  hintRo: q.explainRo || (tMeta ? (tMeta.titleRo || tMeta.titleEn) : ''),
                  hintEn: q.explainEn || (tMeta ? tMeta.titleEn : '')
                });
              }
              if (q.audioAr) playWithEq(playBtn, q.audioAr, { rate: 0.85, silentBar: true });
            }

            var fb = wrapEl.querySelector('[data-qq-fb]');
            fb.innerHTML =
              '<div class="nqp-fb ' + (isOk ? 'ok' : 'err') + '">' +
                '<div class="nqp-fb-head">' +
                  renderFeedbackIcon(isOk) +
                  '<div>' + (isOk
                    ? L('درست جواب! شاباش!', 'Correct!', 'Durust jawab! Shaabaash!')
                    : L('درست جواب سبز رنگ میں نشان زد ہے:', 'Correct answer highlighted in green:', 'Durust jawab sabz rang mein nishaan-zad hai:')) + '</div>' +
                '</div>' +
                (q.explainUr ? '<div>' + L(q.explainUr, q.explainEn || q.explainUr, q.explainRo || q.explainEn) + '</div>' : '') +
                '<div class="nqp-fb-actions">' +
                  '<button type="button" class="nqp-btn nqp-btn-primary" data-qq-next>' +
                    L(
                      qIdx + 1 < questions.length ? 'اگلا سوال' : 'نتیجہ دیکھیں',
                      qIdx + 1 < questions.length ? 'Next' : 'Finish',
                      qIdx + 1 < questions.length ? 'Agla Sawal' : 'Nateejah Dekhein'
                    ) +
                    icon(nextArrowIcon(), 'nqp-ic-sm') +
                  '</button>' +
                '</div>' +
              '</div>';
          });
        }
      }

      draw();
      return clearPlayTimer;
    }

    if (isModal) {
      openModal(
        L(titleUr, titleEn, titleRo),
        function (bodyEl) { mountQuiz(bodyEl); },
        function () { stopCurrentTimer(); }
      );
    } else {
      mountQuiz(containerEl);
      var stopInline = function () {
        stopCurrentTimer();
        if (containerEl && containerEl.__nqpQuizCleanup === stopInline) {
          containerEl.__nqpQuizCleanup = null;
        }
      };
      containerEl.__nqpQuizCleanup = stopInline;
      registerCleanup(stopInline);
      return stopInline;
    }
  }

  /* ========================================================================
     16.5. SMART DAILY DRILL SUBVIEW (daily)
     ======================================================================== */
  function renderDailyDrill(container) {
    if (getMistakesList().length > 0) {
      renderFlashcards(container);
      return;
    }
    var activeTid = getCurrentActiveTakhtiId();
    container.innerHTML =
      '<div class="nqp-root">' +
        renderTopBar('۵ منٹ ذہین مشق', '5-Min Smart Daily Drill', '5-Min Smart Daily Drill', '', true) +
        '<div data-daily-host></div>' +
      '</div>';
    bindBack(container);
    var host = container.querySelector('[data-daily-host]');
    if (host) startTakhtiQuiz(activeTid, host);
  }

  /* ========================================================================
     17. HARAM & QARI MASHQ VIDEOS SUBVIEW + ROUTER & PUBLIC API
     ======================================================================== */
  function renderVideos(container) {
    var vidCount = (window.QAIDA_VIDEOS && Array.isArray(window.QAIDA_VIDEOS.videos)) ? window.QAIDA_VIDEOS.videos.length : 0;
    container.innerHTML =
      '<div class="nqp-root">' +
        renderTopBar(
          'حرم و قاری مشق ویڈیوز',
          'Haram & Qari Mashq Videos',
          'Haram o Qari Mashq Videos',
          vidCount > 0 ? '<span class="nqp-chip">' + L(num(vidCount) + ' ویڈیوز', vidCount + ' Videos', vidCount + ' Videos') + '</span>' : '',
          true
        ) +
        '<div class="nqp-video-host" data-nqp-videos-host></div>' +
      '</div>';

    bindBack(container);
    registerCleanup(function () {
      stopVideo(true);
    });

    var host = container.querySelector('[data-nqp-videos-host]');
    var api = nq();
    if (host && typeof api.renderVideoGallery === 'function') {
      try {
        api.renderVideoGallery(host, { showFilters: true });
      } catch (e) {
        host.innerHTML = '<div class="nqp-stage">' + L(
          'ویڈیو گیلری لوڈ کرنے میں دشواری پیش آئی۔',
          'Could not load the video gallery.',
          'Video gallery load karne mein dushwari pesh aayi.'
        ) + '</div>';
      }
    } else if (host) {
      host.innerHTML = '<div class="nqp-stage">' + L(
        'ویڈیو گیلری دستیاب نہیں ہے۔',
        'Video gallery is currently unavailable.',
        'Video gallery is waqt dastiyab nahi hai.'
      ) + '</div>';
    }
  }

  function bindBack(container) {
    container.querySelectorAll('[data-nqp-back]').forEach(function (b) {
      b.addEventListener('click', function () {
        navigate('hub');
      });
    });
  }

  function navigate(subView, opts) {
    var o = opts || {};
    var prevView = _currentView || 'hub';
    var nextView = subView || 'hub';
    if (_currentView === 'videos' && nextView !== 'videos') {
      stopVideo(true);
    }
    if (!o.skipHistory && prevView !== nextView) {
      if (nextView === 'hub') {
        setPracticeSub('hub', { fromPracticeBack: true, prevSub: prevView });
      } else {
        setPracticeSub(nextView, { beforeSub: prevView });
      }
    } else {
      setPracticeSub(nextView, { skipHistory: true });
    }
    if (!_rootContainer || (typeof document !== 'undefined' && document.body && !document.body.contains(_rootContainer))) {
      var api = nq();
      if (typeof api.switchTab === 'function') {
        try { api.switchTab('practice', nextView); } catch (e) {}
      }
      return;
    }
    render(_rootContainer, nextView, { skipHistory: true });
  }

  function render(container, subView, opts) {
    if (!container) return;
    injectStyles();
    var targetView = subView || 'hub';
    if (_currentView === 'videos' && targetView !== 'videos') {
      stopVideo(true);
    }
    runCleanups();
    if (targetView !== 'videos') {
      stopVideo(true);
    }
    _rootContainer = container;
    _currentView = targetView;
    setPracticeSub(_currentView, { skipHistory: true });

    switch (_currentView) {
      case 'daily':
        renderDailyDrill(container);
        break;
      case 'listen':
        renderListenQuiz(container);
        break;
      case 'compound':
        renderCompoundSplitter(container);
        break;
      case 'dots':
        renderDotsShapes(container);
        break;
      case 'tajweed':
        renderTajweedDetective(container);
        break;
      case 'rasm_waqf':
        renderRasmWaqf(container);
        break;
      case 'flashcards':
        renderFlashcards(container);
        break;
      case 'slate':
        renderSlate(container);
        break;
      case 'voice':
        mountVoiceMirror(container, null, false);
        break;
      case 'certificate':
        renderEnrollmentAndCertImpl(container, true);
        break;
      case 'videos':
        renderVideos(container);
        break;
      case 'hub':
      default:
        _currentView = 'hub';
        setPracticeSub('hub', { skipHistory: true });
        renderHub(container);
        break;
    }
  }

  function isInSubview() {
    return !!(_modalEl || (_currentView && _currentView !== 'hub'));
  }

  function goBack() {
    if (closeModal()) return true;
    if (_currentView && _currentView !== 'hub') {
      navigate('hub', { skipHistory: true });
      return true;
    }
    return false;
  }

  function renderEnrollmentAndCert(containerEl) {
    if (!containerEl) return;
    renderEnrollmentAndCertImpl(containerEl, false);
  }

  function openVoiceMirror(arabicText) {
    var teardownFn = null;
    openModal(
      L('اپنی آواز کا موازنہ', 'Voice Mirror Studio', 'Apni Aawaz ka Muwaznah'),
      function (bodyEl) {
        teardownFn = mountVoiceMirror(bodyEl, arabicText || 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ', true);
      },
      function () {
        if (typeof teardownFn === 'function') teardownFn();
      }
    );
  }

  function teardown() {
    closeModal();
    runCleanups();
    var remaining = _activeSuspenders.slice();
    _activeSuspenders = [];
    for (var i = 0; i < remaining.length; i++) {
      try { remaining[i](); } catch (e) {}
    }
    stopVideo(true);
    setChalkboardFocus(false);
    _currentView = 'hub';
  }

  // Auto-bind lifecycle listeners once so backgrounding immediately stops mic/rAF/AudioContext
  if (!_lifecycleBound) {
    _lifecycleBound = true;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) suspendActiveMedia();
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', function () {
        teardown();
      });
    }
  }

  // Register Practice modal closer immediately if host NQ is already ready
  registerExternalModalCloser(closeModal);

  window.QAIDA_PRACTICE = {
    render: render,
    startTakhtiQuiz: startTakhtiQuiz,
    renderEnrollmentAndCert: renderEnrollmentAndCert,
    openVoiceMirror: openVoiceMirror,
    resetSrsCache: resetSrsCache,
    isModalOpen: isModalOpen,
    closeModal: closeModal,
    isInSubview: isInSubview,
    goBack: goBack,
    teardown: teardown
  };
})();
