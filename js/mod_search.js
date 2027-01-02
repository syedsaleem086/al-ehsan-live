/*!
 * Al-Ehsan Flagship Universal Search Module (js/mod_search.js)
 * Registers AE.registerView('search', ...) with 100% MyQuran Search parity
 * (Web Worker + main-thread fallback, Voice Search, Direct Jump Reader + 15-Line,
 * Surah Spotlight, Juz/Page Quick Nav, Did-You-Mean, Recent & Popular Queries,
 * XSS-safe Nastaleeq/English/Arabic highlighting, inline Play/Bookmark/Copy,
 * 30-per-page zero-jump Load More) + upgraded Al-Ehsan Topics, Duas, Masaail,
 * Zikr/Asma & Noorani Qaida search.
 */
(function (global) {
  'use strict';

  var PAGE_SIZE = 30;
  var MAX_QUERY_LEN = 240;
  var RECENT_KEY = 'ae_recent_searches_v1';

  function fmVis(id) { var F = global.AEFeatures; return !F || F.isVisible(id); }
  function fmTitle(id, en, ur) {
    var F = global.AEFeatures;
    if (F) return F.getTitle(id, en, ur);
    var A = global.AE;
    return (A && typeof A.t === 'function') ? A.t(en, ur) : en;
  }
  function fmOrder(list, idKey) { var F = global.AEFeatures; return F ? F.applyList(list, idKey || 'fid') : list; }

  var SEARCH_TAB_FEATURES = [
    { fid: 'search_tab_surahs', id: 'surahs', en: 'Surahs', ur: 'سورتیں' },
    { fid: 'search_tab_topics', id: 'topics', en: 'Topics', ur: 'موضوعات' },
    { fid: 'search_tab_ayahs', id: 'ayahs', en: 'Ayahs', ur: 'آیات' },
    { fid: 'search_tab_duas', id: 'duas', en: 'Duas', ur: 'دعائیں' },
    { fid: 'search_tab_masaail', id: 'masaail', en: 'Masaail', ur: 'مسائل' },
    { fid: 'search_tab_zikr', id: 'zikr', en: 'Zikr', ur: 'ذکر' },
    { fid: 'search_tab_bayanaat', id: 'bayanaat', en: 'Bayanaat', ur: 'بیانات' },
    { fid: 'search_tab_qaida', id: 'qaida', en: 'Qaida', ur: 'قاعدہ' }
  ];
  var SEARCH_DOMAIN_FID = {
    surahs: 'search_tab_surahs',
    topics: 'search_tab_topics',
    ayahs: 'search_tab_ayahs',
    duas: 'search_tab_duas',
    masaail: 'search_tab_masaail',
    zikr: 'search_tab_zikr',
    bayanaat: 'search_tab_bayanaat',
    qaida: 'search_tab_qaida'
  };
  function isSearchDomainVisible(catId) {
    if (catId === 'qaida' && !fmVis('qaida')) return false;
    var fid = SEARCH_DOMAIN_FID[catId];
    return !fid || fmVis(fid);
  }
  function countVisibleDomainHits(d) {
    if (!d) return 0;
    return (isSearchDomainVisible('topics') && d.topics ? d.topics.length : 0) +
      (isSearchDomainVisible('duas') && d.duas ? d.duas.length : 0) +
      (isSearchDomainVisible('masaail') && d.masaail ? d.masaail.length : 0) +
      (isSearchDomainVisible('zikr') && d.zikr ? d.zikr.length : 0) +
      (isSearchDomainVisible('qaida') && d.qaida ? d.qaida.length : 0) +
      (isSearchDomainVisible('bayanaat') && d.bayanaat ? d.bayanaat.length : 0);
  }
  var DOMAIN_VOCAB = [
    'muraqabah', 'muraqaba', 'hundi', 'bayanaat', 'bayan', 'announcements', 'announcement',
    'books', 'book', 'kutub', 'kitab', 'zulfiqar', 'peer zulfiqar', 'ishq-e-ilahi', 'ishq-e-rasool', 'tasawwuf', 'haya', 'qalb-e-saleem', 'ba-adab',
    'sulooq', 'saalik', 'salik', 'mamulat', 'masaail', 'masail', 'wudu', 'wuzu',
    'ghusl', 'tayammum', 'namaz', 'salah', 'salat', 'qibla', 'qaza', 'istikhara',
    'durood', 'darood', 'tasbeeh', 'tasbih', 'manzil', 'noorani qaida', 'qaida',
    'makharij', 'takhti', 'tajweed', 'wazifa', 'wazaif', 'sadaqah', 'sadaqa',
    'zakaat', 'zakat', 'ahdiya', 'hadiya', 'janazah', 'nikah', 'talaq', 'umrah',
    'hajj', 'ramadan', 'ramzan', 'roza', 'fitrana', 'istighfar', 'tawbah',
    'shifa', 'rizq', 'sabr', 'patience', 'anxiety', 'travel', 'safar', 'sleep',
    'forgiveness', 'asma ul husna', 'inbox', 'receipt', 'report',
    'khanqah', 'majlis', 'majalis', 'shaik', 'shaikh', 'khulafa', 'khidmat',
    'volunteer', 'diary', 'services', 'parchi', 'bookmarks', 'favorites',
    'ayatul kursi', 'fatiha', 'fatihah', 'baqarah', 'yaseen', 'yasin', 'rahman',
    'mulk', 'kahf', 'waqiah', 'ikhlas', 'falaq', 'naas', 'nas'
  ];
  var PURE_ORN_RE = /^[\uE000-\uF8FF\u06DD\u06DE\u06E9\u06D6-\u06DC\u0615•۝۞۩﴿﴾()\[\]]+$/;
  var SEARCH_EN_STOP = new Set([
    'a', 'an', 'the', 'of', 'in', 'on', 'to', 'for', 'with', 'by', 'at', 'from', 'and', 'or',
    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'that', 'this', 'it', 'its', 'as', 'do', 'not'
  ]);

  // --- Off-Main-Thread Web Worker Client ---
  var workerInst = null;
  var workerPromise = null;
  var workerDisabled = false;
  var workerReqId = 0;
  var workerPending = new Map();

  function canUseWorker() {
    if (workerDisabled) return false;
    if (typeof Worker !== 'function') return false;
    if (global.location && global.location.protocol === 'file:') return false;
    return true;
  }

  function getOrCreateWorker() {
    if (!canUseWorker()) return Promise.resolve(null);
    if (workerInst) return Promise.resolve(workerInst);
    if (workerPromise) return workerPromise;
    workerPromise = (async function () {
      try {
        var proto = (global.location && global.location.protocol) || '';
        if ((proto === 'http:' || proto === 'https:') && typeof fetch === 'function') {
          var res = await fetch('data/search_worker.js', { credentials: 'same-origin' });
          var ct = ((res && res.headers && res.headers.get('content-type')) || '').toLowerCase();
          if (!res || !res.ok || ct.indexOf('text/html') !== -1 || ct.indexOf('application/xhtml') !== -1) {
            return null;
          }
          var txt = await res.text();
          if (!txt || /^\s*</.test(txt)) return null;
        }
        var w = new Worker('data/search_worker.js');
        w.onmessage = function (ev) {
          var data = ev && ev.data;
          if (!data || data.id === undefined) return;
          var entry = workerPending.get(data.id);
          if (!entry) return;
          workerPending.delete(data.id);
          clearTimeout(entry.timer);
          entry.resolve(data);
        };
        w.onerror = function (ev) {
          if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
          workerDisabled = true;
          workerInst = null;
          workerPending.forEach(function (entry) {
            clearTimeout(entry.timer);
            entry.reject(new Error('Search worker error'));
          });
          workerPending.clear();
        };
        workerInst = w;
        return w;
      } catch (_) {
        return null;
      }
    })().finally(function () {
      workerPromise = null;
    });
    return workerPromise;
  }

  function runWorkerMsg(payload) {
    return getOrCreateWorker().then(function (w) {
      if (!w) throw new Error('Worker unavailable');
      return new Promise(function (resolve, reject) {
        var id = ++workerReqId;
        var timer = setTimeout(function () {
          if (workerPending.has(id)) {
            workerPending.delete(id);
            reject(new Error('Search worker timeout'));
          }
        }, 20000);
        workerPending.set(id, { resolve: resolve, reject: reject, timer: timer });
        try {
          w.postMessage(Object.assign({}, payload || {}, { id: id }));
        } catch (err) {
          clearTimeout(timer);
          workerPending.delete(id);
          workerDisabled = true;
          reject(err);
        }
      });
    });
  }

  function warmWorkerOrIndex(AE) {
    if (canUseWorker()) {
      runWorkerMsg({ type: 'warmup' }).catch(function () {
        if (AE && typeof AE.loadSearchIndex === 'function') {
          AE.loadSearchIndex().catch(function () {});
        }
      });
    } else if (AE && typeof AE.loadSearchIndex === 'function') {
      AE.loadSearchIndex().catch(function () {});
    }
  }

  // --- 15-Line Mushaf Page Resolver (610-page IndoPak lookup) ---
  var _m15PageByVk = null;
  function lookupMushaf15Page(sId, aNum, fallbackPage) {
    var s = parseInt(sId, 10) || 1;
    var a = parseInt(aNum, 10) || 1;
    if (!_m15PageByVk && global.MUSHAF15_INDOPAK && Array.isArray(global.MUSHAF15_INDOPAK.pages)) {
      _m15PageByVk = Object.create(null);
      var pages = global.MUSHAF15_INDOPAK.pages;
      for (var i = 0; i < pages.length; i++) {
        var pg = pages[i];
        var pNum = i + 1;
        // Compact tuple format: [paraNum, surahIds, slots] where slot = ['A', lineIdx, [[s, a, ...], ...]]
        if (Array.isArray(pg) && Array.isArray(pg[2])) {
          var slots = pg[2];
          for (var li = 0; li < slots.length; li++) {
            var sl = slots[li];
            if (Array.isArray(sl) && sl[0] === 'A' && Array.isArray(sl[2])) {
              for (var si = 0; si < sl[2].length; si++) {
                var seg = sl[2][si];
                if (seg && seg[0] && seg[1]) {
                  var tk = seg[0] + ':' + seg[1];
                  if (!_m15PageByVk[tk]) _m15PageByVk[tk] = pNum;
                }
              }
            }
          }
        } else if (pg && Array.isArray(pg.lines)) {
          pNum = pg.page || pg.p || (i + 1);
          var lines = pg.lines;
          for (var l2 = 0; l2 < lines.length; l2++) {
            var ln = lines[l2];
            var words = (ln && Array.isArray(ln.words)) ? ln.words : [];
            for (var wi = 0; wi < words.length; wi++) {
              var w = words[wi];
              if (w && w.vk && !_m15PageByVk[w.vk]) _m15PageByVk[w.vk] = pNum;
              else if (w && w.s && w.a) {
                var k = w.s + ':' + w.a;
                if (!_m15PageByVk[k]) _m15PageByVk[k] = pNum;
              }
            }
            if (ln && ln.vk && !_m15PageByVk[ln.vk]) _m15PageByVk[ln.vk] = pNum;
          }
        }
      }
    }
    var key = s + ':' + a;
    if (_m15PageByVk && _m15PageByVk[key]) return _m15PageByVk[key];
    return fallbackPage || 1;
  }

  // --- Recent Searches (localStorage + AndroidBridge native KV mirror via index.html) ---
  function getRecentSearches() {
    try {
      var raw = global.localStorage ? global.localStorage.getItem(RECENT_KEY) : null;
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr)
        ? arr.filter(function (x) { return typeof x === 'string' && x.trim().length >= 2; }).slice(0, 6)
        : [];
    } catch (_) {
      return [];
    }
  }

  function saveRecentSearch(q) {
    var clean = String(q || '').trim().slice(0, MAX_QUERY_LEN);
    if (clean.length < 2) return;
    try {
      var list = getRecentSearches().filter(function (x) { return x.toLowerCase() !== clean.toLowerCase(); });
      list.unshift(clean);
      if (global.localStorage) {
        global.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)));
      }
    } catch (_) {}
  }

  function removeRecentSearch(q) {
    try {
      var list = getRecentSearches().filter(function (x) { return x !== q; });
      if (global.localStorage) {
        global.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
      }
    } catch (_) {}
  }

  function clearRecentSearches() {
    try {
      if (global.localStorage) global.localStorage.setItem(RECENT_KEY, '[]');
    } catch (_) {}
  }

  // --- Bookmark Helper (exact parity with mod_quran.js) ---
  function isAyahBookmarked(AE, vk) {
    var bms = (AE.state && AE.state.quran && Array.isArray(AE.state.quran.bookmarks))
      ? AE.state.quran.bookmarks
      : [];
    return bms.some(function (b) {
      return (typeof b === 'string' ? b : (b && b.vk)) === vk;
    });
  }

  function toggleAyahBookmark(AE, sId, aNum, pageNum, snippet) {
    if (!AE.state.quran) AE.state.quran = {};
    if (!Array.isArray(AE.state.quran.bookmarks)) AE.state.quran.bookmarks = [];
    var vk = sId + ':' + aNum;
    var bms = AE.state.quran.bookmarks;
    var idx = bms.findIndex(function (b) {
      return (typeof b === 'string' ? b : (b && b.vk)) === vk;
    });
    if (idx !== -1) {
      bms.splice(idx, 1);
      AE.save();
      AE.haptic('light');
      AE.toast(AE.t('Bookmark removed', 'نشانی ہٹا دی گئی'));
      return false;
    }
    var surahs = (global.QURAN_META && Array.isArray(global.QURAN_META.surahs)) ? global.QURAN_META.surahs : [];
    var sm = surahs.find(function (x) { return Number(x.id) === Number(sId); }) || { name_en: 'Surah ' + sId, name_ur: 'سورۃ ' + sId };
    bms.unshift({
      vk: vk,
      s: Number(sId),
      a: Number(aNum),
      page: Number(pageNum) || lookupMushaf15Page(sId, aNum, 1),
      surahEn: sm.name_en,
      surahUr: sm.name_ur || sm.name_en,
      snippet: String(snippet || '').replace(/[\uE000-\uF8FF]/g, '').trim().slice(0, 90),
      createdAt: Date.now()
    });
    AE.save();
    AE.haptic('medium');
    AE.toast(AE.t('Ayah ' + vk + ' bookmarked', 'آیت ' + vk + ' محفوظ ہو گئی'));
    return true;
  }

  function safeEsc(AE, s) {
    if (AE && typeof AE.esc === 'function') return AE.esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- XSS-Safe Highlighting (Nastaleeq Whole-Word + English Stem/Phrase + Arabic Word Indices) ---
  function highlightSnippet(AE, text, term, opts) {
    var rawStr = String(text || '').replace(/[\u0001\u0002]/g, '').replace(/\u2014/g, ' - ');
    if (!rawStr) return '';
    var isUrduField = !!(opts && opts.lang === 'ur');
    var expanded = (opts && Array.isArray(opts.expandedTerms)) ? opts.expandedTerms : [];
    var rawTerm = String(term || '').trim();
    if (!rawTerm && !expanded.length) return safeEsc(AE, rawStr);
    var eng = global.AESearchEngine;

    try {
      if (isUrduField) {
        var matchType = (opts && opts.matchType) || '';
        var isArabicOnlyHit = matchType === 'ar-exact' || matchType === 'ar-imlaei' || matchType === 'ar-fuzzy' || matchType === 'ref';
        var hasUrduOnlyChars = /[پٹچڈڑژگںےھۃ]/.test(rawTerm);
        if (isArabicOnlyHit && !hasUrduOnlyChars && !expanded.some(function (et) { return /[\u0600-\u06FF]/.test(et); })) {
          return safeEsc(AE, rawStr);
        }
        var qWords = [];
        if (/[\u0600-\u06FF]/.test(rawTerm)) {
          rawTerm.split(/\s+/).forEach(function (w) {
            var nw = (eng && eng.normUrduSearch) ? eng.normUrduSearch(w) : w;
            if (nw && nw.length >= 2 && qWords.indexOf(nw) === -1) qWords.push(nw);
          });
        }
        expanded.forEach(function (et) {
          if (/[\u0600-\u06FF]/.test(et)) {
            var nw = (eng && eng.normUrduSearch) ? eng.normUrduSearch(et) : et;
            if (nw && nw.length >= 2 && qWords.indexOf(nw) === -1) qWords.push(nw);
          }
        });
        if (!qWords.length) return safeEsc(AE, rawStr);

        // Highlight WHOLE matching Urdu word tokens so Nastaleeq ligatures NEVER break
        var urParts = rawStr.split(/([\u0600-\u06FF\u0750-\u077F]+)/);
        return urParts.map(function (seg, idx) {
          if (idx % 2 === 0) return safeEsc(AE, seg);
          var nt = (eng && eng.normUrduSearch) ? eng.normUrduSearch(seg) : seg;
          if (!nt) return safeEsc(AE, seg);
          var hit = qWords.some(function (qw) {
            if (nt === qw || (qw.length >= 3 && nt.indexOf(qw) === 0)) return true;
            if (qw.length >= 4 && /[هے]$/.test(qw)) {
              var st = qw.slice(0, -1);
              return nt === st + 'ے' || nt === st + 'ه' || nt === st + 'وں';
            }
            return false;
          });
          return hit ? '<mark class="ae-search-hl">' + safeEsc(AE, seg) + '</mark>' : safeEsc(AE, seg);
        }).join('');
      }

      // English highlighting (whole-word + stem + phrase)
      var terms = [];
      if (rawTerm && !/[\u0600-\u06FF]/.test(rawTerm)) {
        var cleanEn = rawTerm.toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').trim();
        if (cleanEn.length >= 2) terms.push(cleanEn);
        cleanEn.split(/\s+/).forEach(function (w) {
          if (w.length >= 2 && !SEARCH_EN_STOP.has(w) && terms.indexOf(w) === -1) terms.push(w);
        });
      }
      expanded.forEach(function (et) {
        if (!/[\u0600-\u06FF]/.test(et)) {
          var c = String(et).toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').trim();
          if (c.length >= 2 && terms.indexOf(c) === -1) terms.push(c);
        }
      });
      if (!terms.length) return safeEsc(AE, rawStr);

      var targetStems = new Set();
      var multiWord = [];
      terms.forEach(function (t) {
        if (t.indexOf(' ') !== -1) multiWord.push(t);
        else if (eng && eng.stemEnWord) targetStems.add(eng.stemEnWord(t));
      });

      var working = rawStr;
      var marks = [];
      if (multiWord.length) {
        multiWord.sort(function (a, b) { return b.length - a.length; });
        var pEsc = multiWord.map(function (p) {
          return '\\b' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + '\\b';
        });
        working = working.replace(new RegExp('(' + pEsc.join('|') + ')', 'gi'), function (m) {
          var tok = '\u0001' + marks.length + '\u0002';
          marks.push(m);
          return tok;
        });
      }
      var singleTerms = terms.filter(function (t) { return t.indexOf(' ') === -1; });
      working = working.replace(/[A-Za-z0-9']+/g, function (word) {
        var lw = word.toLowerCase().replace(/^'+|'+$/g, '');
        if (lw.length < 2) return word;
        var ws = (eng && eng.stemEnWord) ? eng.stemEnWord(lw) : lw;
        var hit = singleTerms.some(function (st) {
          return lw === st || (st.length >= 4 && lw.indexOf(st) === 0) || (ws.length >= 3 && targetStems.has(ws));
        });
        if (!hit) return word;
        var tok = '\u0001' + marks.length + '\u0002';
        marks.push(word);
        return tok;
      });
      return safeEsc(AE, working).replace(/\u0001(\d+)\u0002/g, function (_, i) {
        return '<mark class="ae-search-hl">' + safeEsc(AE, marks[Number(i)] || '') + '</mark>';
      });
    } catch (_) {
      return safeEsc(AE, rawStr);
    }
  }

  function renderArabicWithHighlights(AE, rawArabic, hlQuery) {
    var clean = String(rawArabic || '').replace(/[\uE000-\uF8FF]/g, '').trim();
    if (!clean) return '';
    var eng = global.AESearchEngine;
    var tajweedOn = Boolean(AE.state && AE.state.quran && AE.state.quran.tajweed);
    var tj = (tajweedOn && global.TajweedEngine && typeof global.TajweedEngine.renderWords === 'function')
      ? global.TajweedEngine
      : null;

    var rawWords = clean.split(/\s+/).filter(Boolean);
    var hitSet = (eng && /[\u0600-\u06FF]/.test(hlQuery || ''))
      ? eng.getMatchedArabicWordIndices(clean, hlQuery)
      : null;

    var renderedWords = null;
    if (tj) {
      try {
        renderedWords = tj.renderWords(rawWords, { enabled: true });
      } catch (_) {
        renderedWords = null;
      }
    }

    var contentIdx = 0;
    var out = [];
    for (var i = 0; i < rawWords.length; i++) {
      var w = rawWords[i];
      var htmlWord = (renderedWords && renderedWords[i] !== undefined) ? renderedWords[i] : AE.esc(w);
      if (PURE_ORN_RE.test(w)) {
        out.push(htmlWord);
      } else {
        var isHit = !!(hitSet && hitSet.has(contentIdx));
        out.push('<span class="ae-ar-w' + (isHit ? ' ds-search-hit-word' : '') + '">' + htmlWord + '</span>');
        contentIdx++;
      }
    }
    return out.join(' ');
  }

  function renderRomanUrdu(AE, urText, sId, aNum) {
    if (!(AE.state && AE.state.quran && AE.state.quran.romanUrdu)) return '';
    if (!urText) return '';
    try {
      var ro = '';
      if (global.RomanUrduEngine && typeof global.RomanUrduEngine.getAyahRomanUrdu === 'function' && sId && aNum) {
        ro = String(global.RomanUrduEngine.getAyahRomanUrdu(sId, aNum, urText) || '').trim();
      } else if (global.RomanUrduEngine && typeof global.RomanUrduEngine.transliterate === 'function') {
        ro = String(global.RomanUrduEngine.transliterate(urText) || '').trim();
      } else if (global.DeenRomanUrdu && typeof global.DeenRomanUrdu.toRoman === 'function') {
        ro = String(global.DeenRomanUrdu.toRoman(urText) || '').trim();
      } else if (typeof global.urduToRoman === 'function') {
        ro = String(global.urduToRoman(urText) || '').trim();
      }
      if (!ro) return '';
      return '<div class="ae-ayah-ro-line ae-ayah-roman" dir="ltr">' + AE.esc(ro) + '</div>';
    } catch (_) {
      return '';
    }
  }

  function resolveDirectRefOrFamous(rawQ, surahsAll) {
    var eng = global.AESearchEngine;
    var surahs = Array.isArray(surahsAll) ? surahsAll : ((global.QURAN_META && global.QURAN_META.surahs) || []);
    if (!rawQ || !surahs.length) return null;
    var refMatch = (eng && typeof eng.parseQuranReference === 'function')
      ? eng.parseQuranReference(rawQ, surahs)
      : null;
    if (!refMatch) {
      var normQ = (eng && eng.normalizeDigits) ? eng.normalizeDigits(rawQ) : rawQ;
      var m = normQ.match(/^(\d{1,3})\s*[:：;؛,،\/.\-–_\s]+\s*(\d{1,3})$/);
      if (m) {
        var sNum = parseInt(m[1], 10);
        var aNum = parseInt(m[2], 10);
        var sObj = (sNum >= 1 && sNum <= 114) ? surahs.find(function (x) { return Number(x.id) === sNum; }) : null;
        if (sObj && aNum >= 1 && aNum <= sObj.verses) {
          refMatch = { surah: sObj, ayah: aNum, endAyah: aNum, isNamedRef: false };
        }
      }
    }
    if (!refMatch && eng && typeof eng.resolveFamousAyahKeys === 'function') {
      var famous = eng.resolveFamousAyahKeys(rawQ, { directOnly: true });
      if (famous.length >= 1 && famous.length <= 2) {
        var parts = String(famous[0]).split(':').map(Number);
        var fObj = surahs.find(function (x) { return Number(x.id) === parts[0]; });
        if (fObj && parts[1] >= 1 && parts[1] <= fObj.verses) {
          refMatch = { surah: fObj, ayah: parts[1], endAyah: parts[1], isNamedRef: true, isFamousAlias: true };
        }
      }
    }
    return refMatch;
  }

  function getStartJuzForSurah(surahId) {
    var jList = (global.QURAN_META && Array.isArray(global.QURAN_META.juz)) ? global.QURAN_META.juz : [];
    for (var i = 0; i < jList.length; i++) {
      var j = jList[i];
      var fromP = String(j.from || '1:1').split(':').map(Number);
      var toP = String(j.to || '1:7').split(':').map(Number);
      if ((surahId > fromP[0] || (surahId === fromP[0] && 1 >= fromP[1])) &&
          (surahId < toP[0] || (surahId === toP[0] && 1 <= toP[1]))) {
        return j.juz;
      }
    }
    return null;
  }

  // --- Multi-Word Smart Scoring + Synonym & Phonetic Expansion for Al-Ehsan Domains ---
  function collectQuerySynonyms(eng, rawQuery) {
    if (!eng || typeof eng.lookupOfflineSynonyms !== 'function') return [];
    var q = String(rawQuery || '').trim();
    if (!q || /[\u0600-\u06FF]/.test(q)) return [];
    var rawOut = [];
    var addList = function (arr) {
      if (!Array.isArray(arr)) return;
      for (var i = 0; i < arr.length; i++) {
        var v = String(arr[i] || '').trim();
        if (v && rawOut.indexOf(v) === -1) rawOut.push(v);
      }
    };
    addList(eng.lookupOfflineSynonyms(q));
    var toks = q.toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').split(/\s+/).filter(Boolean);
    for (var ti = 0; ti < toks.length; ti++) {
      var tk = toks[ti];
      if (tk.length >= 2 && !SEARCH_EN_STOP.has(tk)) {
        addList(eng.lookupOfflineSynonyms(tk));
      }
    }
    return rawOut;
  }

  function prepDomainSynonyms(eng, rawQuery) {
    var syns = collectQuerySynonyms(eng, rawQuery);
    if (!syns.length) return [];
    var out = [];
    for (var i = 0; i < syns.length; i++) {
      var s = syns[i];
      var isAr = /[\u0600-\u06FF]/.test(s);
      if (isAr) {
        var u = (eng && eng.normUrduSearch) ? eng.normUrduSearch(s) : s;
        if (u && u.length >= 2) {
          out.push({ isAr: true, raw: s, ur: u, urPad: ' ' + u + ' ' });
        }
      } else {
        var lat = (eng && eng.normLatinOffline) ? eng.normLatinOffline(s) : s.toLowerCase().trim();
        if (lat && lat.length >= 2) {
          var singleWord = lat.indexOf(' ') === -1;
          var st = (singleWord && eng && eng.stemEnWord && lat.length >= 4) ? eng.stemEnWord(lat) : '';
          out.push({ isAr: false, raw: s, lat: lat, latPad: ' ' + lat + ' ', stem: st });
        }
      }
    }
    return out;
  }

  function scoreDomainText(title, extra, rawQuery, preppedSyns) {
    var q = String(rawQuery || '').trim().slice(0, MAX_QUERY_LEN);
    if (!q) return 0;
    var eng = global.AESearchEngine;
    var titleStr = String(title || '');
    var fullStr = titleStr + ' ' + String(extra || '');
    var qLow = q.toLowerCase();
    var tLow = titleStr.toLowerCase();
    var fLow = fullStr.toLowerCase();

    if (tLow === qLow) return 100;
    if (tLow.indexOf(qLow) !== -1) return 90;
    if (fLow.indexOf(qLow) !== -1) return 76;

    var smartBest = 0;
    if (eng && typeof eng.scoreSmartOffline === 'function') {
      var tSmart = titleStr ? (Number(eng.scoreSmartOffline(titleStr, q)) || 0) : 0;
      if (tSmart > 0) smartBest = Math.min(99, tSmart + 6);
      if (smartBest < 85 && extra) {
        var extraSlice = String(extra).slice(0, 320);
        var fSmart = Number(eng.scoreSmartOffline(extraSlice, q)) || 0;
        if (fSmart > smartBest) smartBest = fSmart;
      }
      if (smartBest >= 68) return smartBest;
    } else if (eng && typeof eng.matchesSmartOffline === 'function') {
      if (eng.matchesSmartOffline(titleStr, q)) return 86;
      if (eng.matchesSmartOffline(fullStr, q)) return 70;
    }

    // Synonym & Phonetic expansion across BOTH English & Urdu/Arabic domain text
    var syns = Array.isArray(preppedSyns) ? preppedSyns : prepDomainSynonyms(eng, q);
    if (syns.length && eng) {
      var tUrPad = null, fUrPad = null;
      var tLatPad = null, fLatPad = null;
      var tStemsPad = null, fStemsPad = null;
      var buildStemsPad = function (latStr) {
        if (!latStr || !eng.stemEnWord) return '';
        var ws = latStr.split(' ');
        var out = ' ';
        for (var k = 0; k < ws.length; k++) {
          if (ws[k].length >= 3) out += eng.stemEnWord(ws[k]) + ' ';
        }
        return out;
      };

      var bestSyn = 0;
      for (var i = 0; i < syns.length; i++) {
        var syn = syns[i];
        if (syn.isAr) {
          if (tUrPad === null) {
            var tu = eng.normUrduSearch(titleStr);
            tUrPad = tu ? (' ' + tu + ' ') : '';
          }
          if (tUrPad && (tUrPad.indexOf(syn.urPad) !== -1 || (syn.ur.length >= 3 && tUrPad.indexOf(' ' + syn.ur) !== -1))) {
            return 82;
          }
          if (bestSyn < 68) {
            if (fUrPad === null) {
              var fu = eng.normUrduSearch(fullStr);
              fUrPad = fu ? (' ' + fu + ' ') : '';
            }
            if (fUrPad && (fUrPad.indexOf(syn.urPad) !== -1 || (syn.ur.length >= 3 && fUrPad.indexOf(' ' + syn.ur) !== -1))) {
              bestSyn = 68;
            }
          }
        } else {
          if (tLatPad === null) {
            var tl = eng.normLatinOffline(titleStr);
            tLatPad = tl ? (' ' + tl + ' ') : '';
          }
          if (tLatPad) {
            if (tLatPad.indexOf(syn.latPad) !== -1 || (syn.lat.length >= 4 && tLatPad.indexOf(' ' + syn.lat) !== -1)) {
              return 82;
            }
            if (syn.stem && syn.stem.length >= 3) {
              if (tStemsPad === null) tStemsPad = buildStemsPad(tLatPad.trim());
              if (tStemsPad.indexOf(' ' + syn.stem + ' ') !== -1) return 80;
            }
          }
          if (bestSyn < 68) {
            if (fLatPad === null) {
              var fl = eng.normLatinOffline(fullStr);
              fLatPad = fl ? (' ' + fl + ' ') : '';
            }
            if (fLatPad) {
              if (fLatPad.indexOf(syn.latPad) !== -1 || (syn.lat.length >= 4 && fLatPad.indexOf(' ' + syn.lat) !== -1)) {
                bestSyn = 68;
              } else if (syn.stem && syn.stem.length >= 3) {
                if (fStemsPad === null) fStemsPad = buildStemsPad(fLatPad.trim());
                if (fStemsPad.indexOf(' ' + syn.stem + ' ') !== -1) bestSyn = 66;
              }
            }
          }
        }
      }
      if (bestSyn > smartBest) return bestSyn;
    }

    return smartBest;
  }

  var NEED_DUAS = [
    {
      id: 'cur_ayat_karimah', cat: 'protection',
      kw: 'anxiety distress relief hardship worry stress fear grief sorrow karimah yunus peace calm پریشانی غم مشکل',
      badge: 'Protection & Distress', badgeUr: 'حفاظت و پریشانی',
      title: 'Ayat-e-Karimah (Dua for Anxiety, Distress & Relief)',
      titleUr: 'آیتِ کریمہ (پریشانی، غم اور مشکل سے نجات کی دعا)',
      sub: 'Al-Anbiya 21:87 · Sahih Tirmidhi', subUr: 'سورۃ الانبیاء 21:87 · جامع ترمذی',
      ar: 'لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ سُبْحَانَكَ إِنِّيْ كُنْتُ مِنَ الظَّالِمِيْنَ'
    },
    {
      id: 'cur_sayyid_istighfar', cat: 'protection',
      kw: 'forgiveness istighfar repentance mercy peace calm morning evening protection استغفار معافی',
      badge: 'Protection & Distress', badgeUr: 'حفاظت و استغفار',
      title: 'Sayyid-ul-Istighfar (Master Supplication for Forgiveness)',
      titleUr: 'سید الاستغفار',
      sub: 'Sahih al-Bukhari 6306', subUr: 'صحیح بخاری 6306',
      ar: 'اَللّٰهُمَّ أَنْتَ رَبِّيْ لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ خَلَقْتَنِيْ'
    },
    {
      id: 'cur_travel_safar', cat: 'travel',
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
      id: 'cur_healing_shifa', cat: 'social',
      kw: 'healing sick shifa illness health cure pain fever شفا بیماری عیادت',
      badge: 'Social & Milestones', badgeUr: 'معاشرتی دعائیں',
      title: 'Dua for Healing & Visiting the Sick',
      titleUr: 'شفاء اور عیادتِ مریض کی دعا',
      sub: 'Sahih al-Bukhari 5675', subUr: 'صحیح بخاری 5675',
      ar: 'أَذْهِبِ الْبَأْسَ رَبَّ النَّاسِ وَاشْفِ أَنْتَ الشَّافِيْ'
    },
    {
      id: 'cur_dua_hidayat', cat: 'protection',
      kw: 'guidance hidayat peace tawfiq light wisdom piety purity ہدایت توفیق تقوی',
      badge: 'Protection & Distress', badgeUr: 'حفاظت و ہدایت',
      title: 'Dua for Guidance & Righteousness (Hidayat)',
      titleUr: 'ہدایت، تقویٰ اور توفیقِ خیر کی دعا',
      sub: 'Sahih Muslim 2721', subUr: 'صحیح مسلم 2721',
      ar: 'اَللّٰهُمَّ إِنِّيْۤ أَسْأَلُكَ الْهُدٰى وَالتُّقٰى وَالْعَفَافَ وَالْغِنٰى'
    }
  ];

  var TOPIC_SLUG_TO_FID = {
    'durood-sharif-collection': 'misc_durood_col',
    'jawami-azkar-and-istighfar': 'misc_jawami',
    'hizbul-bahr': 'misc_hizbul_bahr',
    'dua-e-saifi': 'misc_dua_saifi',
    'dua-ganjul-arsh': 'misc_ganjul_arsh',
    'salat-ul-tasbih': 'misc_salat_tasbih',
    'jumuah-friday-sunnahs-and-virtues': 'misc_jumuah',
    'ramadan-fasting-and-laylatul-qadr': 'misc_ramadan'
  };

  var TOPIC_DISPLAY_OVERRIDES = {
    'five-verses-protection': {
      title: '5 Protection Ayahs',
      titleUr: 'حفاظت کی ۵ آیات'
    },
    'six-kalimas-and-iman': {
      badge: 'Extra Duas · Iman',
      badgeUr: 'اضافی دعائیں · ایمان'
    },
    'khatm-khwajagan': {
      badge: 'Extra Zikr/Wazaif',
      badgeUr: 'اضافی ذکر و وظائف',
      route: 'zikr-misc',
      params: { tab: 'litanies', slug: 'khatm-khwajagan' }
    },
    'khatmat-sharifah': {
      badge: 'Extra Zikr/Wazaif',
      badgeUr: 'اضافی ذکر و وظائف',
      route: 'zikr-misc',
      params: { tab: 'litanies', slug: 'khatmat-sharifah' }
    },
    'shajrah-tayyibah': {
      badge: 'Extra Zikr/Wazaif',
      badgeUr: 'اضافی ذکر و وظائف',
      route: 'zikr-misc',
      params: { tab: 'litanies', slug: 'shajrah-tayyibah' }
    },
    'hizbul-bahr': {
      badge: 'Extra Zikr/Wazaif',
      badgeUr: 'اضافی ذکر و وظائف'
    },
    'dua-e-saifi': {
      badge: 'Extra Zikr/Wazaif',
      badgeUr: 'اضافی ذکر و وظائف'
    },
    'dua-ganjul-arsh': {
      badge: 'Extra Zikr/Wazaif',
      badgeUr: 'اضافی ذکر و وظائف'
    }
  };

  function isTopicVisibleByFeature(slug) {
    var fid = TOPIC_SLUG_TO_FID[slug];
    return !fid || fmVis(fid);
  }

  var isBlockedAdvancedTopic = function (slug) {
    if (slug && !isTopicVisibleByFeature(slug)) return true;
    var ae = (typeof window !== 'undefined' && window.AE) || global.AE;
    return !!(ae && typeof ae.isAdvancedZikrSlug === 'function' && ae.isAdvancedZikrSlug(slug) && !(typeof ae.isMashaikhAccess === 'function' && ae.isMashaikhAccess()));
  };

  function isBlockedQueryTerm(AE, term) {
    var raw = String(term || '').trim();
    if (!raw) return false;
    var slug = raw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (isBlockedAdvancedTopic(raw) || (slug && isBlockedAdvancedTopic(slug))) return true;
    var topics = (AE && Array.isArray(AE.CURATED_TOPICS)) ? AE.CURATED_TOPICS : [];
    var low = raw.toLowerCase();
    for (var i = 0; i < topics.length; i++) {
      var tp = topics[i];
      if (!tp) continue;
      var blocked = isBlockedAdvancedTopic(tp.slug) || (tp.params && (isBlockedAdvancedTopic(tp.params.slug) || isBlockedAdvancedTopic(tp.params.tab)));
      if (!blocked) continue;
      if ((tp.title && String(tp.title).toLowerCase() === low) ||
          (tp.titleUr && String(tp.titleUr).trim() === raw) ||
          (tp.slug && String(tp.slug).toLowerCase() === slug)) {
        return true;
      }
    }
    return false;
  }

  function getDomainSuggestionVocab(AE, surahsAll) {
    var seen = new Set();
    var out = [];
    var push = function (v) {
      var s = String(v || '').trim();
      if (!s || s.length < 3 || isBlockedQueryTerm(AE, s)) return;
      var k = s.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        out.push(s);
      }
    };
    for (var i = 0; i < DOMAIN_VOCAB.length; i++) push(DOMAIN_VOCAB[i]);
    for (var qri = 0; qri < QUICK_DOMAIN_ROUTES.length; qri++) {
      if (QUICK_DOMAIN_ROUTES[qri].fid && !fmVis(QUICK_DOMAIN_ROUTES[qri].fid)) continue;
      push(QUICK_DOMAIN_ROUTES[qri].title);
    }
    var topics = (AE && Array.isArray(AE.CURATED_TOPICS)) ? AE.CURATED_TOPICS : [];
    for (var ti = 0; ti < topics.length; ti++) {
      var tp = topics[ti];
      if (!tp || isBlockedAdvancedTopic(tp.slug) || (tp.params && (isBlockedAdvancedTopic(tp.params.slug) || isBlockedAdvancedTopic(tp.params.tab)))) {
        continue;
      }
      if (tp.title) push(tp.title);
      if (tp.slug) push(String(tp.slug).replace(/-/g, ' '));
    }
    if (Array.isArray(surahsAll)) {
      for (var si = 0; si < surahsAll.length; si++) {
        if (surahsAll[si] && surahsAll[si].name_en) push(surahsAll[si].name_en);
      }
    }
    return out;
  }

  function countDomainHits(d) {
    if (!d) return 0;
    return (d.topics ? d.topics.length : 0) +
      (d.duas ? d.duas.length : 0) +
      (d.masaail ? d.masaail.length : 0) +
      (d.zikr ? d.zikr.length : 0) +
      (d.qaida ? d.qaida.length : 0) +
      (d.bayanaat ? d.bayanaat.length : 0);
  }

  function mergeDomainHits(primary, extra) {
    var caps = { topics: 100, duas: 40, zikr: 40, masaail: 50, qaida: 18, bayanaat: 18 };
    var merged = { topics: [], duas: [], masaail: [], zikr: [], qaida: [], bayanaat: [] };
    var keys = Object.keys(merged);
    for (var ki = 0; ki < keys.length; ki++) {
      var k = keys[ki];
      var seen = new Set();
      var list = [];
      var addList = function (arr) {
        if (!Array.isArray(arr)) return;
        for (var i = 0; i < arr.length; i++) {
          var it = arr[i];
          if (!it) continue;
          var key = (it.href || '') + '|' + (it.route || '') + '|' + (it.title || '') + '|' + (it.badge || '') + '|' + (it.params ? JSON.stringify(it.params) : '');
          if (seen.has(key)) continue;
          seen.add(key);
          list.push(it);
        }
      };
      addList(primary && primary[k]);
      addList(extra && extra[k]);
      list.sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
      merged[k] = list.slice(0, caps[k] || 40);
    }
    return merged;
  }

  function getMatchBadgeMeta(matchType, isUrdu) {
    var map = {
      ref: { lbl: isUrdu ? 'براہِ راست حوالہ' : 'Direct Ref', cls: 'tone-ref' },
      famous: { lbl: isUrdu ? 'معروف آیت' : 'Featured Ayah', cls: 'tone-famous' },
      'ar-exact': { lbl: isUrdu ? 'عین عربی مطابقت' : 'Exact Arabic', cls: 'tone-ar' },
      'ar-imlaei': { lbl: isUrdu ? 'عربی مطابقت' : 'Arabic Match', cls: 'tone-ar' },
      'ar-fuzzy': { lbl: isUrdu ? 'قریبی عربی' : 'Arabic Phrase', cls: 'tone-ar-soft' },
      'ur-exact': { lbl: isUrdu ? 'اردو ترجمہ' : 'Urdu Match', cls: 'tone-ur' },
      'ur-match': { lbl: isUrdu ? 'اردو ترجمہ' : 'Urdu Match', cls: 'tone-ur' },
      'en-exact': { lbl: isUrdu ? 'عین انگریزی' : 'Exact English', cls: 'tone-en' },
      'en-match': { lbl: isUrdu ? 'انگریزی ترجمہ' : 'English Match', cls: 'tone-en' },
      synonym: { lbl: isUrdu ? 'متعلقہ مفہوم' : 'Related Concept', cls: 'tone-syn' },
      typo: { lbl: isUrdu ? 'قریبی مطابقت' : 'Closest Match', cls: 'tone-typo' },
      preview: { lbl: isUrdu ? 'سورت کی آیت' : 'Surah Verse', cls: 'tone-preview' }
    };
    return map[matchType] || null;
  }

  var QUICK_DOMAIN_ROUTES = [
    {
      fid: 'books',
      route: 'books',
      params: {},
      badge: 'Books',
      badgeUr: 'کتبِ حضرت',
      title: 'Books - Hazrath Peer Zulfiqar DB',
      titleUr: 'کتبِ حضرت پیر ذوالفقار دامت برکاتہم',
      sub: 'Most Popular & Launched Books with White/Sepia Digital Reader',
      subUr: 'مقبول ترین اور شائع شدہ کتب مع سفید و سیپیا ڈیجیٹل ریڈر',
      kw: 'books book kutub kitab library peer zulfiqar hazrath zulfiqar ahmad naqshbandi ishq ilahi love for allah ishq rasool love for prophet tasawwuf sulook haya pakdamni modesty chastity qalb saleem ba adab mamulat popular کتب کتاب حضرت پیر ذوالفقار عشق الہی عشق رسول تصوف حیا قلب سلیم با ادب'
    },
    {
      fid: 'announcements',
      route: 'announcements',
      params: {},
      badge: 'Announcements',
      badgeUr: 'اعلانات',
      title: 'Announcements',
      titleUr: 'اعلانات',
      sub: 'Majalis, Khanqah & Safar updates',
      subUr: 'مجالس، خانقاہ اور اسفار کے اعلانات',
      kw: 'announcement announcements notice news updates alert alerts majlis events khanqah khankah اعلانات اعلان خبریں خانقاہ'
    },
    {
      fid: 'hundi',
      route: 'hundi',
      params: {},
      badge: 'Digital Hundi & Zakaat',
      badgeUr: 'ڈیجیٹل ہنڈی اور زکوٰۃ',
      title: 'Digital Hundi & Zakaat',
      titleUr: 'ڈیجیٹل ہنڈی اور زکوٰۃ',
      sub: 'Daily Sadaqa, Zakaat Calculator & Ahdiya with instant receipt',
      subUr: 'روزانہ صدقہ، زکوٰۃ کیلکولیٹر اور اہدیہ مع فوری رسید',
      kw: 'digital hundi sadaqa sadaqah sadqa zakaat zakat zakaat calculator zakat calculator nisab ahdiya hadiya atiya atiyah charity donation donate welfare khairat fitrana ہنڈی ڈیجیٹل ہنڈی صدقہ زکوٰۃ زکوۃ کیلکولیٹر اہدیہ ہدیہ عطیہ عطیات خیرات'
    },
    {
      fid: 'majlis_near_me',
      route: 'majlis-near-me',
      params: {},
      badge: 'Majlis / Shaik Near Me',
      badgeUr: 'مجلس / قریبی شیخ',
      title: 'Majlis / Shaik Near Me',
      titleUr: 'مجلس / قریبی شیخ',
      sub: 'Shaik Near Me, Majlis Finder, Sulook FAQs & Volunteer for Khidmat',
      subUr: 'قریبی شیخ، مجلس تلاش، سلوک سوالات اور خدمت کے لیے رضاکار',
      kw: 'majlis majalis shaik shaikh sheikh khalifa khulafa near me finder khidmat volunteer khanqah مجلس مجالس قریبی شیخ خلفاء خدمت'
    },
    {
      fid: 'majlis_shaik',
      route: 'majlis-shaik',
      params: {},
      badge: 'Majlis / Shaik Near Me',
      badgeUr: 'مجلس / قریبی شیخ',
      title: 'Shaik Near Me',
      titleUr: 'قریبی شیخ / خلفاء',
      sub: 'Find authorized Khulafa by country, state, city or GPS',
      subUr: 'ملک، ریاست، شہر یا GPS کے مطابق مجاز خلفاء تلاش کریں',
      kw: 'shaik shaikh sheikh khalifa khulafa near me directory gps قریبی شیخ خلفاء'
    },
    {
      fid: 'majlis_finder',
      route: 'majlis-finder',
      params: {},
      badge: 'Majlis / Shaik Near Me',
      badgeUr: 'مجلس / قریبی شیخ',
      title: 'Majlis Finder',
      titleUr: 'مجلس تلاش کریں',
      sub: 'Weekly, monthly, daily & special Majalis schedule',
      subUr: 'ہفتہ وار، ماہانہ، روزانہ اور خصوصی مجالس',
      kw: 'majlis finder weekly monthly daily special gathering masturaat stream مجلس مجالس'
    },
    {
      fid: 'majlis_khidmat',
      route: 'majlis-khidmat',
      params: {},
      badge: 'Majlis / Shaik Near Me',
      badgeUr: 'مجلس / قریبی شیخ',
      title: 'Volunteer for Khidmat',
      titleUr: 'خدمت کے لیے رضاکار بنیں',
      sub: "Offer Khidmat for I'tikaf, Majlis, Langar, Tech & Khanqah",
      subUr: 'اعتکاف، مجلس، لنگر، ٹیکنالوجی اور خانقاہ کی خدمت',
      kw: 'volunteer khidmat itikaf langar hospitality media tech translation spoc khanqah خدمت رضاکار اعتکاف'
    },
    {
      fid: 'personal_diary',
      route: 'personal-diary',
      params: {},
      badge: 'My Personal Diary',
      badgeUr: 'میری ذاتی ڈائری',
      title: 'My Personal Diary',
      titleUr: 'میری ذاتی ڈائری',
      sub: 'Private daily reflections, gratitude & spiritual journal',
      subUr: 'نجی روزانہ تاثرات، شکرگزاری اور روحانی ڈائری',
      kw: 'my personal diary journal notes reflections daily diary muhasaba private ذاتی ڈائری روزنامچہ'
    },
    {
      fid: 'our_services',
      route: 'our-services',
      params: {},
      badge: 'Our Services',
      badgeUr: 'ہماری خدمات',
      title: 'Our Services',
      titleUr: 'ہماری خدمات',
      sub: 'Jamia Abi Hurairah, Khanqah Darul Ehsan, Bayanaat & Maktab',
      subUr: 'جامعہ ابی ہریرہ، خانقاہ دارالاحسان، بیانات اور مکتب',
      kw: 'our services jamia abi hurairah khanqah darul ehsan courses maktab support portals خدمات جامعہ خانقاہ'
    },
    {
      fid: 'quran_bookmarks',
      route: 'quran-bookmarks',
      params: {},
      badge: 'Quran',
      badgeUr: 'قرآنِ کریم',
      title: 'Favorites & Bookmarks',
      titleUr: 'پسندیدہ اور نشانیاں',
      sub: 'Saved Ayahs, Favorite Surahs, Notes & Khatm Planner',
      subUr: 'محفوظ آیات، پسندیدہ سورتیں، نوٹس اور ختمِ قرآن منصوبہ',
      kw: 'favorites favourites bookmarks saved ayahs notes khatm planner پسندیدہ نشانیاں ختم'
    },
    {
      fid: 'salat_qaza',
      route: 'salat-qaza',
      params: {},
      badge: 'Salat & Qaza',
      badgeUr: 'نماز اور قضا',
      title: 'Qaza-e-Umri & Qaza Fast Tracker',
      titleUr: 'قضائے عمری اور قضا روزے',
      sub: 'Private Hanafi Qaza Salah & Qaza Fast (Roza) calculator and log',
      subUr: 'قضا نمازوں اور قضا روزوں کا نجی حنفی حساب',
      kw: 'qaza umri qaza fast roza ramadan missed prayers missed fasts fidyah hayd nifas قضا عمری قضا روزے'
    },
    {
      fid: 'zikr_misc',
      route: 'zikr-misc',
      params: {},
      badge: 'Zikr & Wazaif',
      badgeUr: 'ذکر و وظائف',
      title: 'Extra Zikr/Wazaif',
      titleUr: 'اضافی ذکر و وظائف',
      sub: 'Classical litanies, 99 Names of Allah & Wazifa Studio',
      subUr: 'مستند وظائف، ۹۹ اسماء الحسنیٰ اور وظیفہ اسٹوڈیو',
      kw: 'extra zikr wazaif misc zikr litanies 99 names wazifa studio اضافی ذکر وظائف'
    },
    {
      fid: 'duas_misc',
      route: 'duas-cat',
      params: { cat: 'misc' },
      badge: 'Masnoon Duas',
      badgeUr: 'مسنون دعائیں',
      title: 'Extra Duas',
      titleUr: 'اضافی دعائیں',
      sub: '40 Rabbana, Six Kalimas & Salat-ul-Hajat',
      subUr: 'چالیس ربّنا، چھ کلمے اور صلاۃ الحاجت',
      kw: 'extra duas misc duas rabbana kalimas hajat اضافی دعائیں'
    },
    {
      fid: 'masaail_misc',
      route: 'masaail-cat',
      params: { cat: 'misc' },
      badge: 'Masaail',
      badgeUr: 'مسائل',
      title: 'Other Masaail',
      titleUr: 'دیگر مسائل',
      sub: 'Zakat, Hajj, Nikah & everyday Hanafi rulings',
      subUr: 'زکوٰۃ، حج، نکاح اور روزمرہ حنفی مسائل',
      kw: 'other masaail misc masaail zakat hajj nikah دیگر مسائل'
    },
    {
      fid: 'sulooq_ask',
      route: 'sulooq-ask',
      params: {},
      badge: 'Sulooq',
      badgeUr: 'سلوک',
      title: 'Ask a Question (Sulooq Only)',
      titleUr: 'سوال پوچھیں (صرف سلوک)',
      sub: 'Ask Muraqaba, Sabaq & Sulooq how-to doubts',
      subUr: 'مراقبہ، سبق اور سلوک سے متعلق سوالات پوچھیں',
      kw: 'ask question sulooq sulook doubt how to muraqaba lataif pas-e-anfas hazrat rabta سوال سلوک مراقبہ ربط'
    },
    {
      fid: 'sulooq_faqs',
      route: 'sulooq-faqs',
      params: {},
      badge: 'Sulook FAQs',
      badgeUr: 'سلوک سوالات',
      title: 'Sulook FAQs (Sulooq Guide)',
      titleUr: 'سلوک کے عام سوالات',
      sub: 'Standard answers Saaliks regularly ask Hazrath DB',
      subUr: 'سالکین کے عام سوالات اور جوابات',
      kw: 'faq faqs saalik salik sulooq sulook pas-e-anfas muraqaba digital parchi rabta thoughts waswasa سوالات جوابات سالک سلوک'
    },
    {
      fid: 'mamulat_report',
      route: 'mamulat-report',
      params: {},
      badge: "Ma'mulat",
      badgeUr: 'معمولات',
      title: 'My Report',
      titleUr: 'میری رپورٹ',
      sub: "Daily Ma'mulat progress & Digital Parchi",
      subUr: 'روزانہ معمولات، کارکردگی اور ڈیجیٹل پرچی',
      kw: 'my report mamulat report digital parchi daily progress summary streak spiritual log muhasaba میری رپورٹ معمولات رپورٹ کارکردگی ڈیجیٹل پرچی'
    },
    {
      fid: 'inbox',
      route: 'inbox',
      params: {},
      badge: 'Messages & Receipts',
      badgeUr: 'پیغامات اور رسیدیں',
      title: 'Messages & Receipts',
      titleUr: 'پیغامات اور رسیدیں',
      sub: 'Split-window Khanqah messages, receipts & PDF share',
      subUr: 'خانقاہ پیغامات، ڈیجیٹل رسیدیں اور پی ڈی ایف شیئر',
      kw: 'inbox receipts receipt confirmation hundi receipt messages notifications pdf split window رسید رسیدیں ان باکس پیغامات'
    }
  ];

  function searchAlEhsanDomains(AE, rawQuery) {
    var out = { topics: [], duas: [], masaail: [], zikr: [], qaida: [], bayanaat: [] };
    var q = String(rawQuery || '').trim().slice(0, MAX_QUERY_LEN);
    if (!q || q.length < 2) return out;
    var stripEm = function (s) { return String(s || '').replace(/\u2014/g, ' - '); };
    var preppedSyns = prepDomainSynonyms(global.AESearchEngine, q);

    // 1. Curated Topics (filtered by Mashaikh access & AEFeatures visibility) + Quick Domain Routes
    var topics = Array.isArray(AE.CURATED_TOPICS) ? AE.CURATED_TOPICS : [];
    for (var ti = 0; ti < topics.length; ti++) {
      var tp = topics[ti];
      if (!tp || !isTopicVisibleByFeature(tp.slug) || isBlockedAdvancedTopic(tp.slug) || (tp.params && (isBlockedAdvancedTopic(tp.params.slug) || isBlockedAdvancedTopic(tp.params.tab)))) {
        continue;
      }
      var ov = TOPIC_DISPLAY_OVERRIDES[tp.slug] || null;
      var dispTitle = (ov && ov.title) || tp.title || '';
      var dispTitleUr = (ov && ov.titleUr) || tp.titleUr || '';
      var dispBadge = (ov && ov.badge) || tp.badge || '';
      var dispBadgeUr = (ov && ov.badgeUr) || tp.badgeUr || '';
      var dispRoute = (ov && ov.route) || tp.route;
      var dispParams = (ov && ov.params) ? Object.assign({}, ov.params) : (tp.params || {});
      var sc = scoreDomainText(
        dispTitle + ' ' + dispTitleUr + ' ' + (tp.title || ''),
        (tp.sub || '') + ' ' + (tp.subUr || '') + ' ' + (tp.kw || '') + ' ' + String(tp.slug || '').replace(/-/g, ' '),
        q, preppedSyns
      );
      if (sc > 0) {
        out.topics.push({
          score: sc,
          badge: stripEm(AE.t(dispBadge, dispBadgeUr)),
          title: stripEm(dispTitle),
          titleUr: stripEm(dispTitleUr),
          sub: stripEm(AE.t(tp.sub, tp.subUr)),
          route: dispRoute,
          params: dispParams
        });
      }
    }
    for (var qri = 0; qri < QUICK_DOMAIN_ROUTES.length; qri++) {
      var qr = QUICK_DOMAIN_ROUTES[qri];
      if (qr.fid && !fmVis(qr.fid)) continue;
      var qrSc = scoreDomainText(
        qr.title + ' ' + qr.titleUr,
        qr.sub + ' ' + qr.subUr + ' ' + qr.kw + ' ' + qr.route.replace(/-/g, ' '),
        q, preppedSyns
      );
      if (qrSc > 0) {
        out.topics.push({
          score: qrSc + 6,
          badge: stripEm(AE.t(qr.badge, qr.badgeUr)),
          title: stripEm(qr.title),
          titleUr: stripEm(qr.titleUr),
          sub: stripEm(AE.t(qr.sub, qr.subUr)),
          route: qr.route,
          params: qr.params || {}
        });
      }
    }
    out.topics.sort(function (a, b) { return b.score - a.score; });

    // 2. Duas (Need-Based + 87 TALEEM_DUAS)
    for (var ni = 0; ni < NEED_DUAS.length; ni++) {
      var nd = NEED_DUAS[ni];
      var nSc = scoreDomainText(nd.title + ' ' + nd.titleUr, nd.kw + ' ' + nd.sub + ' ' + nd.ar, q, preppedSyns);
      if (nSc > 0) {
        out.duas.push({
          score: nSc + 5,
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
    var tDuas = Array.isArray(global.TALEEM_DUAS) ? global.TALEEM_DUAS : [];
    for (var di = 0; di < tDuas.length; di++) {
      var d = tDuas[di];
      var dSc = scoreDomainText(
        (d.titleEn || '') + ' ' + (d.titleUr || ''),
        (d.enTr || '') + ' ' + (d.urTr || '') + ' ' + (d.ar || '') + ' ' + (d.catEn || '') + ' ' + (d.catUr || ''),
        q, preppedSyns
      );
      if (dSc > 0) {
        var isExtraDua = d.catId === 'misc' || /^misc\.?\s*duas?$/i.test(String(d.catEn || '').trim());
        out.duas.push({
          score: dSc,
          badge: stripEm(AE.t(isExtraDua ? 'Extra Duas' : (d.catEn || 'Dua'), isExtraDua ? 'اضافی دعائیں' : (d.catUr || 'دعا'))),
          title: stripEm(d.titleEn || d.titleUr),
          titleUr: stripEm(d.titleUr || d.titleEn),
          sub: stripEm(AE.isUr() ? (d.urTr || d.enTr || '') : (d.enTr || d.urTr || '')).slice(0, 140),
          ar: (d.ar || '').slice(0, 76),
          route: 'duas-cat',
          params: { cat: d.catId || 'daily', duaId: d.id, q: q }
        });
      }
    }
    out.duas.sort(function (a, b) { return b.score - a.score; });
    out.duas = out.duas.slice(0, 40);

    // 3. Zikr (MASNOON_AZKAR + ASMA_UL_HUSNA_99)
    var azBadgeUr = { morning: 'صبح کے اذکار', evening: 'شام کے اذکار', night: 'رات کے اذکار', sleep: 'سونے کے اذکار', salah: 'نماز کے اذکار', jumuah: 'جمعہ کے اذکار' };
    var az = global.MASNOON_AZKAR || {};
    var azKeys = Object.keys(az);
    for (var zi = 0; zi < azKeys.length; zi++) {
      var catKey = azKeys[zi];
      var arr = Array.isArray(az[catKey]) ? az[catKey] : [];
      for (var ai = 0; ai < arr.length; ai++) {
        var item = arr[ai];
        var itemEn = item.english || item.en || item.translation_en || '';
        var itemUr = item.urdu || item.ur || item.translation_ur || '';
        var aSc = scoreDomainText(
          (item.title_en || '') + ' ' + (item.title_ur || ''),
          itemEn + ' ' + itemUr + ' ' + (item.arabic || '') + ' ' + (item.ref || '') + ' ' + catKey,
          q, preppedSyns
        );
        if (aSc > 0) {
          var zRoute = (catKey === 'morning' || catKey === 'salah' || catKey === 'jumuah')
            ? 'zikr-morning'
            : (catKey === 'evening' ? 'zikr-evening' : 'zikr-misc');
          out.zikr.push({
            score: aSc,
            badge: stripEm(AE.t(catKey.toUpperCase(), azBadgeUr[catKey] || 'اذکار')),
            title: stripEm(item.title_en || item.title_ur || catKey),
            titleUr: stripEm(item.title_ur || item.title_en || catKey),
            sub: stripEm(item.ref || (AE.isUr() ? (itemUr || itemEn) : (itemEn || itemUr))).slice(0, 120),
            ar: (item.arabic || '').slice(0, 76),
            route: zRoute,
            params: { cat: catKey, id: item.id }
          });
        }
      }
    }
    var asma = Array.isArray(global.ASMA_UL_HUSNA_99) ? global.ASMA_UL_HUSNA_99 : [];
    for (var si = 0; si < asma.length; si++) {
      var row = asma[si];
      var asSc = scoreDomainText(
        (row[1] || '') + ' ' + (row[2] || '') + ' ' + (row[3] || ''),
        (row[0] || '') + ' ' + (row[4] || '') + ' ' + (row[5] || '') + ' asma husna 99 names allah اسماء الحسنی',
        q, preppedSyns
      );
      if (asSc > 0) {
        out.zikr.push({
          score: asSc,
          badge: AE.t('Asma #' + row[0], 'اسم #' + row[0]),
          title: stripEm(row[2] + ' - ' + row[3]),
          titleUr: stripEm(row[2] + ' - ' + row[4]),
          sub: stripEm(row[5] ? (AE.t('Ref: ', 'حوالہ: ') + row[5]) : AE.t('99 Names of Allah', 'اسماء الحسنیٰ')),
          ar: row[1],
          route: 'zikr-misc',
          params: { tab: 'names', num: row[0] }
        });
      }
    }
    out.zikr.sort(function (a, b) { return b.score - a.score; });
    out.zikr = out.zikr.slice(0, 40);

    // 4. Masaail (684 TALEEM_CURRICULUM Q&As + 51 AE_SUNNAHS_51 + AE_EXTRA_MASAAIL)
    var curr = global.TALEEM_CURRICULUM;
    var chapters = curr && Array.isArray(curr.chapters) ? curr.chapters : [];
    var globalQaIdx = 0;
    for (var ci = 0; ci < chapters.length; ci++) {
      var ch = chapters[ci];
      var items = Array.isArray(ch.items) ? ch.items : [];
      for (var qi = 0; qi < items.length; qi++) {
        var qa = items[qi];
        if (!qa || qa.type !== 'qa') continue;
        var canonQaId = qa.id || ('qa_' + globalQaIdx);
        globalQaIdx++;
        var mSc = scoreDomainText(
          (qa.qEn || '') + ' ' + (qa.qUr || ''),
          (qa.aEn || '') + ' ' + (qa.aUr || '') + ' ' + (ch.titleEn || '') + ' ' + (ch.titleUr || '') + ' ' + (ch.branchEn || '') + ' ' + (ch.branchUr || ''),
          q, preppedSyns
        );
        if (mSc > 0) {
          var isOtherMasaail = ch.branchId === 'misc' || /^misc\.?\s*masaail$/i.test(String(ch.branchEn || '').trim());
          out.masaail.push({
            score: mSc,
            badge: stripEm(AE.t(isOtherMasaail ? 'Other Masaail' : (ch.branchEn || ('Part ' + ch.part)), isOtherMasaail ? 'دیگر مسائل' : (ch.branchUr || ('حصہ ' + ch.part)))),
            title: stripEm(qa.qEn || qa.qUr || ch.titleEn),
            titleUr: stripEm(qa.qUr || qa.qEn || ch.titleUr),
            sub: stripEm(AE.isUr() ? (qa.aUr || qa.aEn || '') : (qa.aEn || qa.aUr || '')).slice(0, 140),
            route: 'masaail-cat',
            params: { cat: ch.branchId || 'aqaaid', chapterId: ch.id, qaId: canonQaId, q: q }
          });
        }
      }
    }
    var sunnahs = Array.isArray(global.AE_SUNNAHS_51) ? global.AE_SUNNAHS_51 : [];
    for (var sui = 0; sui < sunnahs.length; sui++) {
      var sn = sunnahs[sui];
      var snSc = scoreDomainText(
        (sn.en || '') + ' ' + (sn.ur || ''),
        (sn.stage || '') + ' ' + (sn.stageUr || '') + ' ' + (sn.hukm || '') + ' sunnah namaz salah 51 sunnahs',
        q, preppedSyns
      );
      if (snSc > 0) {
        out.masaail.push({
          score: snSc,
          badge: AE.t('Sunnah #' + sn.num, 'سنت #' + sn.num),
          title: stripEm(sn.en),
          titleUr: stripEm(sn.ur),
          sub: stripEm(AE.t(sn.stage, sn.stageUr || sn.stage) + ' · ' + AE.t(sn.hukm || 'Sunnah', 'سنت')),
          route: 'masaail-cat',
          params: { cat: 'sunnahs', num: sn.num }
        });
      }
    }
    var extra = global.AE_EXTRA_MASAAIL || {};
    var exCatEn = { aqaaid: 'Aqaaid', taharat: 'Taharat', salat: 'Salat', tijarat: 'Tijarat & Mulazimat', fasting: 'Fasting', misc: 'Other Masaail' };
    var exCatUr = { aqaaid: 'عقائد', taharat: 'طہارت', salat: 'نماز', tijarat: 'معاملات', fasting: 'روزہ و زکوٰۃ', misc: 'دیگر مسائل' };
    var exKeys = Object.keys(extra);
    for (var ek = 0; ek < exKeys.length; ek++) {
      var eCat = exKeys[ek];
      var eArr = Array.isArray(extra[eCat]) ? extra[eCat] : [];
      for (var ei = 0; ei < eArr.length; ei++) {
        var ex = eArr[ei];
        var eSc = scoreDomainText(
          (ex.qEn || '') + ' ' + (ex.qUr || ''),
          (ex.aEn || '') + ' ' + (ex.aUr || '') + ' ' + eCat,
          q, preppedSyns
        );
        if (eSc > 0) {
          out.masaail.push({
            score: eSc,
            badge: stripEm(AE.t(exCatEn[eCat] || eCat.toUpperCase(), exCatUr[eCat] || eCat)),
            title: stripEm(ex.qEn || ex.qUr),
            titleUr: stripEm(ex.qUr || ex.qEn),
            sub: stripEm(AE.isUr() ? (ex.aUr || ex.aEn || '') : (ex.aEn || ex.aUr || '')).slice(0, 140),
            route: 'masaail-cat',
            params: { cat: eCat, q: q }
          });
        }
      }
    }
    out.masaail.sort(function (a, b) { return b.score - a.score; });
    out.masaail = out.masaail.slice(0, 50);

    // 5. Noorani Qaida (Direct App Jump + 29 Takhtis curriculum matches)
    if (isSearchDomainVisible('qaida')) {
      var qaidaBannerSc = scoreDomainText(
        'Noorani Qaida Hardoi Edition مکمل نورانی قاعدہ',
        'qaida qaidah noorani nurani makharij makhraj takhti takhtis tajweed hijje harakat tanween madd qalqalah ghunnah idgham ikhfa iqlab letters alphabet قاعدہ نورانی مخارج تختی تجوید ہجے حرکات',
        q, preppedSyns
      );
      if (qaidaBannerSc > 0) {
        out.qaida.push({
          score: qaidaBannerSc + 20,
          isHero: true,
          badge: '',
          title: 'Noorani Qaida (Hardoi Edition)',
          titleUr: 'مکمل نورانی قاعدہ (ہردوئی ایڈیشن)',
          sub: AE.t('29 Takhtis with audio & quizzes', '29 تختیاں مع آڈیو اور کوئز'),
          href: './noorani-qaida/'
        });
      }
      var qCurr = global.QAIDA_CURRICULUM;
      var takhtis = (qCurr && Array.isArray(qCurr.takhtis)) ? qCurr.takhtis : [];
      for (var qi2 = 0; qi2 < takhtis.length; qi2++) {
        var tk = takhtis[qi2];
        var tkSc = scoreDomainText(
          (tk.titleEn || '') + ' ' + (tk.titleUr || '') + ' Takhti ' + tk.id + ' تختی ' + tk.id,
          (tk.goalEn || '') + ' ' + (tk.goalUr || '') + ' ' + (tk.titleRo || '') + ' ' + (tk.goalRo || ''),
          q, preppedSyns
        );
        if (tkSc > 0) {
          out.qaida.push({
            score: tkSc,
            badge: AE.t('Takhti #' + tk.id, 'تختی #' + tk.id),
            title: stripEm(tk.titleEn || ('Takhti ' + tk.id)),
            titleUr: stripEm(tk.titleUr || tk.titleEn || ('تختی ' + tk.id)),
            sub: stripEm(AE.isUr() ? (tk.goalUr || tk.goalEn || '') : (tk.goalEn || tk.goalUr || '')).slice(0, 140),
            href: './noorani-qaida/#learn/takhti/' + tk.id
          });
        }
      }
      out.qaida.sort(function (a, b) { return b.score - a.score; });
      out.qaida = out.qaida.slice(0, 18);
    }

    // 5b. Books (Hazrath Peer Zulfiqar DB catalog)
    if (fmVis('books') && global.AEBooks && typeof global.AEBooks.searchCatalog === 'function') {
      var bkHits = global.AEBooks.searchCatalog(q);
      for (var bki = 0; bki < bkHits.length && bki < 8; bki++) {
        var bkh = bkHits[bki];
        out.topics.push({
          score: (bkh.isPopular ? 96 : 86) - bki,
          badge: bkh.isPopular ? AE.t('Most Popular Book', 'مقبول ترین کتاب') : AE.t('Book', 'کتاب'),
          title: stripEm(bkh.titleEn),
          titleUr: stripEm(bkh.titleUr),
          sub: stripEm(AE.t(bkh.subEn, bkh.subUr)),
          route: bkh.route,
          params: bkh.params
        });
      }
      out.topics.sort(function (a, b) { return b.score - a.score; });
    }

    // 6. Bayanaat (Peer Talha Qasmi Naqshbandi Official catalog)
    if (global.AEBayanaat && typeof global.AEBayanaat.searchCatalog === 'function') {
      var bayRes = global.AEBayanaat.searchCatalog(q);
      for (var bp = 0; bp < bayRes.playlists.length && out.bayanaat.length < 4; bp++) {
        var pl = bayRes.playlists[bp];
        out.bayanaat.push({
          score: 88,
          badge: AE.t('Playlist · ' + pl.vids.length, 'پلے لسٹ · ' + pl.vids.length),
          title: stripEm(pl.t),
          titleUr: stripEm(pl.t),
          sub: AE.t('Peer Talha Qasmi Naqshbandi Official', 'پیر طلحہ قاسمی نقشبندی آفیشل'),
          route: 'bayanaat',
          params: { tab: 'playlists', playlist: pl.id }
        });
      }
      for (var bi = 0; bi < bayRes.items.length && out.bayanaat.length < 18; bi++) {
        var bit = bayRes.items[bi];
        var kindLbl = bit.k === 's' ? AE.t('Short', 'شارٹ') : (bit.k === 'l' ? AE.t('Live Majlis', 'لائیو مجلس') : AE.t('Bayan', 'بیان'));
        out.bayanaat.push({
          score: 80 - bi,
          badge: kindLbl,
          title: stripEm(bit.t),
          titleUr: stripEm(bit.t),
          sub: stripEm([bit.vs ? bit.vs + AE.t(' views', ' ملاحظات') : '', bit.p].filter(Boolean).join(' · ')),
          route: bit.k === 's' ? 'bayanaat-shorts' : 'bayanaat-watch',
          params: { id: bit.id }
        });
      }
    }

    return out;
  }

  // --- Register Flagship Search View on AE ---
  function registerSearchModule() {
    var AE = global.AE;
    if (!AE || typeof AE.registerView !== 'function') return;

    AE.registerView('search', function (container, params) {
      AE.setTopbar({
        title: fmTitle('search', 'Search', 'تلاش'),
        productKey: null,
        showSearch: false
      });

      var isUr = AE.isUr();
      var urCls = isUr ? ' ae-ur' : '';
      var eng = global.AESearchEngine;
      var voiceLangNow = (eng && typeof eng.getVoiceLang === 'function') ? eng.getVoiceLang() : 'ar-SA';
      var voiceShortMap = { 'ar-SA': 'عربي', 'en-US': 'EN', 'ur-PK': 'اردو' };

      var initialQuery = (params && (params.q || params.query)) ? String(params.q || params.query) : '';
      var initialCat = (params && params.filter) ? String(params.filter) : 'all';
      if (initialCat === 'quran') initialCat = 'ayahs';
      if (initialCat !== 'all' && !isSearchDomainVisible(initialCat)) initialCat = 'all';

      var mounted = true;
      var debounceTimer = null;
      var recentSaveTimer = null;
      var coldLoadTimer = null;
      var searchReqSeq = 0;
      var queryHistPushed = Boolean(params && params._qHist);
      var initialQueryAtMount = queryHistPushed ? '' : initialQuery.trim();
      var activePlayVk = '';

      var state = {
        rawQuery: '',
        highlightQuery: '',
        scope: 'all', // 'all' | 'ar' | 'ur' | 'en'
        sort: 'relevance', // 'relevance' | 'mushaf'
        surahFilter: 'all',
        activeCat: initialCat || 'all',
        expandedTerms: [],
        didYouMean: null,
        allItems: [],
        surahPreviewItems: [],
        filteredItems: [],
        renderedCount: 0,
        singleMatchedSurah: null,
        matchedSurahs: [],
        navPillsCount: 0,
        refMatch: null,
        domains: { topics: [], duas: [], masaail: [], zikr: [], qaida: [], bayanaat: [] }
      };

      var showVoice = fmVis('search_voice');
      var showScope = fmVis('search_scope_filter');
      var showSort = fmVis('search_sort_controls');
      var showRecent = fmVis('search_recent');
      var showPopular = fmVis('search_popular');
      var showAyahAudio = fmVis('search_ayah_audio');
      var showAyahBookmark = fmVis('search_ayah_bookmark');
      var showAyahCopy = fmVis('search_ayah_copy');
      var showAyahMushaf = fmVis('search_ayah_open_mushaf') && fmVis('quran_mushaf');

      var popularQueries = [
        { q: 'Sabr', lbl: isUr ? 'Sabr (صبر)' : 'Sabr', cls: '' },
        { q: 'Rizq', lbl: isUr ? 'Rizq (رزق)' : 'Rizq', cls: '' },
        { q: 'Shifa', lbl: isUr ? 'Shifa (شفاء)' : 'Shifa', cls: '' },
        { q: 'Tabarakallazi', lbl: isUr ? 'تبارک الذی' : 'Tabarakallazi', cls: '' },
        { q: 'Ayatul Kursi', lbl: isUr ? 'آیت الکرسی' : 'Ayatul Kursi', cls: '' },
        { q: 'Faateha', lbl: isUr ? 'فاتحہ (Faateha)' : 'Faateha', cls: '' },
        { q: 'يا أيها الذين آمنوا', lbl: 'يا أيها الذين آمنوا', cls: 'is-ar' },
        { q: '21:87', lbl: isUr ? 'آیتِ کریمہ (21:87)' : 'Ayat-e-Karimah (21:87)', cls: '' },
        { q: 'صبر', lbl: 'صبر', cls: 'is-ur' },
        { q: 'نماز', lbl: 'نماز', cls: 'is-ur' },
        { q: 'Wudu', lbl: isUr ? 'وضو (Wudu)' : 'Wudu', cls: '' },
        { q: 'Noorani Qaida', lbl: isUr ? 'نورانی قاعدہ' : 'Noorani Qaida', cls: '' }
      ].filter(function (pq) {
        return pq.q !== 'Noorani Qaida' || isSearchDomainVisible('qaida');
      });

      container.innerHTML =
        '<section class="ae-search-page">' +
          '<div class="ae-search-shell">' +
            '<div class="ae-search-input-row">' +
              '<div class="ae-search-field' + (showVoice ? ' has-inline-voice' : '') + (initialQuery.trim() ? ' has-query' : '') + '" id="ae-search-field">' +
                '<span class="material-symbols-rounded ae-search-ico" aria-hidden="true">search</span>' +
                '<input id="ae-search-input" class="ae-search-input" type="search" dir="auto" autocomplete="off" maxlength="' + MAX_QUERY_LEN + '" ' +
                  'aria-label="' + AE.esc(AE.t('Search Quran, Surahs, Duas, Masaail, Zikr, or Qaida', 'قرآن، سورتیں، دعائیں، مسائل، ذکر یا قاعدہ تلاش کریں')) + '" ' +
                  'placeholder="' + AE.esc(AE.t('Surah, 2:255, word...', 'سورت، 2:255 یا لفظ...')) + '" ' +
                  'value="' + AE.esc(initialQuery) + '">' +
                '<button type="button" id="ae-search-clear" class="ae-search-clear-btn" aria-label="' + AE.esc(AE.t('Clear search', 'تلاش صاف کریں')) + '"' + (initialQuery.trim() ? '' : ' hidden') + '>' +
                  '<span class="material-symbols-rounded" aria-hidden="true">close</span>' +
                '</button>' +
                (showVoice ? (
                  '<div class="ae-voice-pill-group" role="group" aria-label="' + AE.esc(AE.t('Voice Search', 'صوتی تلاش')) + '">' +
                    '<button type="button" id="ae-search-mic" class="ds-voice-mic-btn" data-ds-voice-search="ae-search-input" ' +
                      'aria-label="' + AE.esc(AE.t('Voice Search', 'صوتی تلاش')) + '" title="' + AE.esc(AE.t('Voice Search', 'صوتی تلاش')) + '">' +
                      '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:19px;">mic</span>' +
                    '</button>' +
                    '<span class="ae-voice-pill-sep" aria-hidden="true"></span>' +
                    '<button type="button" id="ds-voice-lang-cycle" class="ae-voice-lang-pill' + (voiceLangNow === 'ur-PK' ? ' is-ur' : '') + '" ' +
                      'aria-label="' + AE.esc(AE.t('Switch Voice Language (Arabic / English / Urdu)', 'صوتی زبان تبدیل کریں')) + '" ' +
                      'title="' + AE.esc(AE.t('Switch Voice Language', 'صوتی زبان تبدیل کریں')) + '">' +
                      AE.esc(voiceShortMap[voiceLangNow] || 'عربي') +
                    '</button>' +
                  '</div>'
                ) : '') +
              '</div>' +
            '</div>' +

            '<div class="ae-search-toolbar">' +
              (showScope ? (
                '<div class="ae-scope-wrap">' +
                  '<span class="ae-toolbar-lbl' + urCls + '" id="ae-scope-lbl">' + AE.esc(AE.t('In:', 'تلاش:')) + '</span>' +
                  '<div class="ae-scope-seg" id="ae-scope-seg" role="group" aria-labelledby="ae-scope-lbl">' +
                    '<button type="button" class="ae-scope-btn active" data-scope="all" aria-pressed="true">' + AE.esc(AE.t('All', 'سب')) + '</button>' +
                    '<button type="button" class="ae-scope-btn" data-scope="ar" aria-pressed="false">' + AE.esc(AE.t('Arabic', 'عربی')) + '</button>' +
                    '<button type="button" class="ae-scope-btn" data-scope="ur" aria-pressed="false">' + AE.esc(AE.t('Urdu', 'اردو')) + '</button>' +
                    '<button type="button" class="ae-scope-btn" data-scope="en" aria-pressed="false">' + AE.esc(AE.t('English', 'انگریزی')) + '</button>' +
                  '</div>' +
                '</div>'
              ) : '') +
              '<div class="ae-search-controls-right" id="ae-search-controls-right" hidden>' +
                (showSort ? (
                  '<div class="ae-sort-seg" id="ae-sort-seg" role="group" aria-label="' + AE.esc(AE.t('Sort verse results', 'نتائج کی ترتیب')) + '">' +
                    '<button type="button" class="ae-sort-btn active" data-sort="relevance" aria-pressed="true">' + AE.esc(AE.t('Relevance', 'مطابقت')) + '</button>' +
                    '<button type="button" class="ae-sort-btn" data-sort="mushaf" aria-pressed="false">' + AE.esc(AE.t('Mushaf', 'مصحف')) + '</button>' +
                  '</div>'
                ) : '') +
                '<select id="ae-surah-filter" class="ae-surah-filter-sel" aria-label="' + AE.esc(AE.t('Filter by Surah', 'سورت فلٹر')) + '" hidden>' +
                  '<option value="all">' + AE.esc(AE.t('All Surahs', 'تمام سورتیں')) + '</option>' +
                '</select>' +
                '<span id="ae-count-pill" class="ae-count-pill"></span>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div id="ae-search-live-status" role="status" aria-live="polite" aria-atomic="true" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;"></div>' +
          '<div id="ae-search-results" class="ae-search-results-root">' +
          '<div id="ae-quick-jump" class="ae-quick-jump-stack" hidden></div>' +
          '<div id="ae-did-you-mean-top" class="ae-did-you-mean-top" hidden></div>' +
          '<div id="ae-results-tabbar" class="ae-results-tabbar" hidden>' +
            '<div id="ae-cat-tabs" class="ae-cat-tabs" role="group" aria-label="' + AE.esc(AE.t('Filter results by category', 'زمرہ منتخب کریں')) + '"></div>' +
            '<div id="ae-results-summary" class="ae-results-summary"></div>' +
          '</div>' +
          '<div id="ae-synonym-banner" class="ae-synonym-banner" hidden></div>' +
          '<div id="ae-nav-pills" class="ae-nav-pills-row" hidden></div>' +
          '<div id="ae-search-surahs" hidden></div>' +
          '<div id="ae-search-topics" hidden></div>' +
          '<div id="ae-search-qaida" hidden></div>' +
          '<div id="ae-search-duas" hidden></div>' +
          '<div id="ae-search-masaail" hidden></div>' +
          '<div id="ae-search-zikr" hidden></div>' +
          '<div id="ae-search-bayanaat" hidden></div>' +

          '<div id="ae-search-empty" class="ae-search-empty">' +
            '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:44px;color:var(--accent);">manage_search</span>' +
            '<div class="ae-search-empty-title' + urCls + '">' + AE.esc(AE.t("Search Qur'an, Duas & Masaail", 'قرآن، دعائیں اور مسائل تلاش کریں')) + '</div>' +
            '<div class="ae-search-empty-sub' + urCls + '">' +
              AE.esc(AE.t(
                'Try a Surah, Ayah (2:255), word, Dua, or topic.',
                'سورت، آیت (2:255)، لفظ، دعا یا موضوع لکھ کر تلاش کریں۔'
              )) +
            '</div>' +
            (showRecent ? '<div id="ae-recent-box" class="ae-recent-box" hidden></div>' : '') +
            (showPopular ? (
              '<div class="ae-popular-row" id="ae-popular-row">' +
                popularQueries.map(function (pq) {
                  return '<button type="button" class="ae-pop-chip ' + pq.cls + '" data-search-q="' + AE.esc(pq.q) + '">' + AE.esc(pq.lbl) + '</button>';
                }).join('') +
              '</div>'
            ) : '') +
          '</div>' +

          '<div id="ae-ayah-results" class="ae-ayah-results-list"></div>' +
          '<div id="ae-load-more" class="ae-load-more-wrap" hidden></div>' +
          '</div>' +
        '</section>';

      var fieldEl = document.getElementById('ae-search-field');
      var inputEl = document.getElementById('ae-search-input');
      var clearBtn = document.getElementById('ae-search-clear');
      var micBtn = document.getElementById('ae-search-mic');
      var langCycleBtn = document.getElementById('ds-voice-lang-cycle');
      var controlsRightEl = document.getElementById('ae-search-controls-right');
      var surahFilterEl = document.getElementById('ae-surah-filter');
      var countPillEl = document.getElementById('ae-count-pill');
      var liveStatusEl = document.getElementById('ae-search-live-status');
      var quickJumpEl = document.getElementById('ae-quick-jump');
      var didYouMeanTopEl = document.getElementById('ae-did-you-mean-top');
      var tabbarEl = document.getElementById('ae-results-tabbar');
      var catTabsEl = document.getElementById('ae-cat-tabs');
      var summaryEl = document.getElementById('ae-results-summary');
      var synonymBannerEl = document.getElementById('ae-synonym-banner');
      var navPillsEl = document.getElementById('ae-nav-pills');
      var surahsEl = document.getElementById('ae-search-surahs');
      var topicsEl = document.getElementById('ae-search-topics');
      var qaidaEl = document.getElementById('ae-search-qaida');
      var duasEl = document.getElementById('ae-search-duas');
      var masaailEl = document.getElementById('ae-search-masaail');
      var zikrEl = document.getElementById('ae-search-zikr');
      var bayanaatEl = document.getElementById('ae-search-bayanaat');
      var emptyEl = document.getElementById('ae-search-empty');
      var recentBoxEl = document.getElementById('ae-recent-box');
      var ayahResultsEl = document.getElementById('ae-ayah-results');
      var loadMoreEl = document.getElementById('ae-load-more');

      function persistNavQuery(q) {
        var top = (AE.navStack && AE.navStack.length) ? AE.navStack[AE.navStack.length - 1] : null;
        if (!top || top.route !== 'search') return;
        if (!top.params || typeof top.params !== 'object') top.params = {};
        if (q) top.params.q = q;
        else delete top.params.q;
        if (queryHistPushed) top.params._qHist = 1;
        else delete top.params._qHist;
      }

      function releaseQueryHistoryForNav() {
        if (queryHistPushed) {
          queryHistPushed = false;
          persistNavQuery(inputEl ? inputEl.value.trim() : state.rawQuery);
          AE.popHistoryStep(1);
        }
      }

      function syncQueryHistory(q) {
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
        persistNavQuery(q);
      }

      AE.registerBackHandler(function (fromPopState) {
        if (eng && typeof eng.isVoiceListening === 'function' && eng.isVoiceListening()) {
          eng.stopVoiceSearch(false);
          return true;
        }
        var q = inputEl ? inputEl.value.trim() : '';
        if (!q) return false;
        if (fromPopState && !queryHistPushed) return false;
        if (inputEl) inputEl.value = '';
        initialQueryAtMount = '';
        if (queryHistPushed) {
          queryHistPushed = false;
          if (!fromPopState) AE.popHistoryStep(1);
        }
        persistNavQuery('');
        performSearch('');
        return true;
      });

      function renderRecentBox() {
        if (!showRecent || !recentBoxEl) return;
        var list = getRecentSearches();
        if (!list.length) {
          recentBoxEl.hidden = true;
          recentBoxEl.innerHTML = '';
          return;
        }
        recentBoxEl.hidden = false;
        recentBoxEl.innerHTML =
          '<div class="ae-recent-hdr">' +
            '<span class="ae-recent-lbl"><span class="material-symbols-rounded" aria-hidden="true" style="font-size:15px;">history</span> ' + AE.esc(AE.t('Recent Searches', 'حالیہ تلاش')) + '</span>' +
            '<button type="button" class="ae-recent-clear" id="ae-recent-clear-all">' + AE.esc(AE.t('Clear all', 'سب صاف کریں')) + '</button>' +
          '</div>' +
          '<div class="ae-recent-chips">' +
            list.map(function (q) {
              return (
                '<span class="ae-recent-chip-wrap">' +
                  '<button type="button" class="ae-recent-chip" data-search-q="' + AE.esc(q) + '">' + AE.esc(q) + '</button>' +
                  '<button type="button" class="ae-recent-del" data-del-recent="' + AE.esc(q) + '" aria-label="' + AE.esc(AE.t('Remove ' + q, 'ہٹائیں ' + q)) + '">×</button>' +
                '</span>'
              );
            }).join('') +
          '</div>';
      }

      function syncPlayIcons() {
        var playingNow = Boolean(AE.audioState && AE.audioState.playing);
        var activeUrl = (AE.audioState && AE.audioState.url) || '';
        container.querySelectorAll('[data-play-vk]').forEach(function (btn) {
          var vk = btn.getAttribute('data-play-vk');
          var isThis = playingNow && vk === activePlayVk && activeUrl !== '';
          var ico = btn.querySelector('.material-symbols-rounded');
          if (ico) ico.textContent = isThis ? 'pause_circle' : 'play_circle';
          btn.setAttribute('aria-pressed', isThis ? 'true' : 'false');
        });
        if (!playingNow) activePlayVk = '';
      }

      function onAudioChange() {
        if (!mounted) return;
        syncPlayIcons();
      }
      document.addEventListener('ae:audio-change', onAudioChange);

      function buildSurahSpotlightHtml(s) {
        var primary = isUr ? (s.name_ur || s.name_en) : s.name_en;
        var sub = isUr ? s.name_en : (s.translation_en || '');
        var ayahLbl = isUr ? (s.verses + ' آیات') : (s.verses + ' Ayahs');
        var jNum = getStartJuzForSurah(s.id);
        var jLbl = jNum ? (isUr ? ('پارہ ' + jNum) : ('Juz ' + jNum)) : '';
        var revLbl = s.revelation ? (isUr ? (s.revelation === 'Meccan' ? 'مکی' : 'مدنی') : (s.revelation === 'Meccan' ? 'Makki' : 'Madani')) : '';
        return (
          '<button type="button" class="ae-surah-spotlight" data-open-surah="' + s.id + '" data-open-ayah="1">' +
            '<div class="ae-spot-left">' +
              '<span class="ae-spot-num">' + s.id + '</span>' +
              '<div style="min-width:0;">' +
                '<div class="ae-spot-title' + urCls + '">' +
                  '<span>' + AE.esc(primary) + '</span>' +
                  (sub ? '<span aria-hidden="true">·</span><span class="ae-spot-sub">' + AE.esc(sub) + '</span>' : '') +
                '</div>' +
                '<div class="ae-spot-meta">' +
                  '<span>' + AE.esc(ayahLbl) + '</span>' +
                  (jLbl ? '<span aria-hidden="true">·</span><span>' + AE.esc(jLbl) + '</span>' : '') +
                  (revLbl ? '<span aria-hidden="true">·</span><span>' + AE.esc(revLbl) + '</span>' : '') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="ae-spot-right">' +
              '<span class="ae-spot-ar" lang="ar" dir="rtl">' + AE.esc(s.name_ar || '') + '</span>' +
              '<span class="ae-spot-cta">' + AE.esc(AE.t('Open Surah', 'سورت کھولیں')) + ' <span class="material-symbols-rounded" aria-hidden="true" style="font-size:15px;">north_east</span></span>' +
            '</div>' +
          '</button>'
        );
      }

      function buildSurahMiniHtml(s) {
        var primary = isUr ? (s.name_ur || s.name_en) : s.name_en;
        var sub = isUr ? (s.verses + ' آیات') : ((s.translation_en || '') + ' · ' + s.verses + 'v');
        return (
          '<button type="button" class="ae-surah-mini" data-open-surah="' + s.id + '" data-open-ayah="1">' +
            '<span class="ae-surah-mini-l">' +
              '<span class="ae-surah-mini-num">' + s.id + '</span>' +
              '<span style="min-width:0;">' +
                '<span class="ae-surah-mini-name' + urCls + '" style="display:block;">' + AE.esc(primary) + '</span>' +
                '<span class="ae-surah-mini-sub" style="display:block;">' + AE.esc(sub) + '</span>' +
              '</span>' +
            '</span>' +
            '<span class="ae-surah-mini-ar" lang="ar" dir="rtl">' + AE.esc(s.name_ar || '') + '</span>' +
          '</button>'
        );
      }

      function buildAyahCardHtml(item) {
        var v = item.v || item;
        var matchType = item.matchType || '';
        var sNum = Number(v.s) || 1;
        var aNum = Number(v.a) || 1;
        var vk = v.vk || (sNum + ':' + aNum);
        var m15p = Number(v.m15p) || lookupMushaf15Page(sNum, aNum, Number(v.page) || 1);
        var juzNum = Number(v.juz) || getStartJuzForSurah(sNum) || 1;
        var bm = isAyahBookmarked(AE, vk);
        var hlQ = state.highlightQuery || state.rawQuery;
        var expTerms = state.expandedTerms || [];
        var enHtml = highlightSnippet(AE, v.en || '', hlQ, { lang: 'en', expandedTerms: expTerms, matchType: matchType });
        var urHtml = highlightSnippet(AE, v.ur || '', hlQ, { lang: 'ur', expandedTerms: expTerms, matchType: matchType });
        var badge = getMatchBadgeMeta(matchType, isUr);
        var badgeHtml = badge
          ? '<span class="ae-match-badge ' + badge.cls + (isUr ? ' is-ur' : '') + '">' + AE.esc(badge.lbl) + '</span>'
          : '';
        var isPlayingThis = Boolean(AE.audioState && AE.audioState.playing && activePlayVk === vk);

        return (
          '<article class="ae-ayah-card" data-vk="' + AE.esc(vk) + '">' +
            '<div class="ae-ayah-card-hdr">' +
              '<div class="ae-ayah-card-meta">' +
                '<span class="ae-ayah-ref-badge">' + AE.esc(isUr ? ('سورۃ ' + sNum + ' · آیت ' + aNum) : ('Surah ' + sNum + '. ' + (v.sn || '') + ' : ' + aNum)) + '</span>' +
                '<span class="ae-ayah-loc-pill">' + AE.esc(isUr ? ('پارہ ' + juzNum + ' · صفحہ ' + m15p) : ('Juz ' + juzNum + ' · Page ' + m15p)) + '</span>' +
                badgeHtml +
              '</div>' +
              '<div class="ae-ayah-card-actions">' +
                (showAyahAudio ? (
                  '<button type="button" class="ae-s-act-btn is-play" data-play-vk="' + AE.esc(vk) + '" data-play-s="' + sNum + '" data-play-a="' + aNum + '" ' +
                    'aria-label="' + AE.esc(AE.t('Play Ayah ' + vk, 'تلاوت سنیں ' + vk)) + '" aria-pressed="' + (isPlayingThis ? 'true' : 'false') + '" title="' + AE.esc(AE.t('Play Ayah', 'تلاوت')) + '">' +
                    '<span class="material-symbols-rounded" aria-hidden="true">' + (isPlayingThis ? 'pause_circle' : 'play_circle') + '</span>' +
                  '</button>'
                ) : '') +
                (showAyahBookmark ? (
                  '<button type="button" class="ae-s-act-btn' + (bm ? ' is-bookmarked' : '') + '" data-bm-s="' + sNum + '" data-bm-a="' + aNum + '" data-bm-p="' + m15p + '" data-bm-vk="' + AE.esc(vk) + '" ' +
                    'aria-label="' + AE.esc(AE.t('Bookmark Ayah ' + vk, 'نشانی لگائیں ' + vk)) + '" aria-pressed="' + (bm ? 'true' : 'false') + '" title="' + AE.esc(AE.t('Bookmark', 'نشانی')) + '">' +
                    '<span class="material-symbols-rounded" aria-hidden="true">' + (bm ? 'star' : 'star_border') + '</span>' +
                  '</button>'
                ) : '') +
                (showAyahCopy ? (
                  '<button type="button" class="ae-s-act-btn" data-copy-vk="' + AE.esc(vk) + '" ' +
                    'aria-label="' + AE.esc(AE.t('Copy Ayah ' + vk, 'آیت کاپی کریں ' + vk)) + '" title="' + AE.esc(AE.t('Copy', 'کاپی')) + '">' +
                    '<span class="material-symbols-rounded" aria-hidden="true">content_copy</span>' +
                  '</button>'
                ) : '') +
                (fmVis('quran_reader') ? (
                  '<button type="button" class="ae-s-act-btn" data-open-surah="' + sNum + '" data-open-ayah="' + aNum + '" title="' + AE.esc(AE.t('Read', 'پڑھیں')) + '">' +
                    '<span>' + AE.esc(AE.t('Read', 'پڑھیں')) + '</span>' +
                    '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:15px;">north_east</span>' +
                  '</button>'
                ) : '') +
                (showAyahMushaf ? (
                  '<button type="button" class="ae-s-act-btn" data-open-mushaf-s="' + sNum + '" data-open-mushaf-a="' + aNum + '" data-open-mushaf-p="' + m15p + '" title="' + AE.esc(AE.t('Open Mushaf', 'مصحف کھولیں')) + '">' +
                    '<span>' + AE.esc(AE.t('Mushaf', 'مصحف')) + '</span>' +
                  '</button>'
                ) : '') +
              '</div>' +
            '</div>' +
            '<div class="ae-ayah-ar-block" lang="ar" dir="rtl">' + renderArabicWithHighlights(AE, v.ar || '', hlQ) + '</div>' +
            '<div class="ae-ayah-tr-block">' +
              (urHtml ? '<div class="ae-ayah-ur-line" lang="ur" dir="rtl">' + urHtml + '</div>' : '') +
              renderRomanUrdu(AE, v.ur || '', v.s, v.a) +
              (enHtml ? '<div class="ae-ayah-en-line" lang="en" dir="ltr">' + enHtml + '</div>' : '') +
            '</div>' +
          '</article>'
        );
      }

      function renderDomainSection(hostEl, sectionKey, iconName, titleEn, titleUr, list, initialCap) {
        if (!hostEl) return;
        if (!list || !list.length) {
          hostEl.hidden = true;
          hostEl.innerHTML = '';
          return;
        }
        var cap = initialCap || 4;
        var hasMore = list.length > cap;
        var vis = list.slice(0, cap);
        var rest = hasMore ? list.slice(cap) : [];

        function cardHtml(it, idx) {
          var attr = it.href
            ? 'data-open-href="' + AE.esc(it.href) + '"'
            : 'data-domain-sec="' + sectionKey + '" data-domain-idx="' + idx + '"';
          var titleTxt = isUr ? (it.titleUr || it.title) : (it.title || it.titleUr);
          var topHtml = (it.badge || it.ar)
            ? '<div class="ae-domain-card-top">' +
                (it.badge ? '<span class="ae-badge ae-badge-gold">' + AE.esc(it.badge) + '</span>' : '') +
                (it.ar ? '<span class="ae-domain-card-ar" lang="ar" dir="rtl">' + AE.esc(it.ar) + '</span>' : '') +
              '</div>'
            : '';
          return (
            '<button type="button" class="ae-domain-card" ' + attr + '>' +
              topHtml +
              '<div class="ae-domain-card-title' + (isUr ? ' is-ur' : '') + '">' + AE.esc(titleTxt) + '</div>' +
              (it.sub ? '<div class="ae-domain-card-sub' + (isUr ? ' is-ur' : '') + '">' + AE.esc(it.sub) + '</div>' : '') +
            '</button>'
          );
        }

        hostEl.innerHTML =
          '<div class="ae-s-sec-hdr">' +
            '<span class="ae-s-sec-title' + urCls + '"><span class="material-symbols-rounded" aria-hidden="true">' + iconName + '</span><span>' + AE.esc(AE.t(titleEn, titleUr)) + ' (' + list.length + ')</span></span>' +
            (hasMore ? '<button type="button" class="ae-s-more-link" data-expand-sec="' + sectionKey + '" aria-expanded="false">' + AE.esc(AE.t('Show all ' + list.length, 'تمام ' + list.length + ' دکھائیں')) + '</button>' : '') +
          '</div>' +
          '<div class="ae-domain-list">' + vis.map(function (it, i) { return cardHtml(it, i); }).join('') + '</div>' +
          (hasMore ? '<div class="ae-domain-list" id="ae-extra-' + sectionKey + '" style="margin-top:8px;" hidden>' + rest.map(function (it, i) { return cardHtml(it, i + cap); }).join('') + '</div>' : '');
        hostEl.hidden = false;
      }

      function applyCategoryFilter(cat) {
        var c = cat || 'all';
        if (c !== 'all' && !isSearchDomainVisible(c)) {
          var firstVisTab = catTabsEl ? catTabsEl.querySelector('.ae-cat-tab[data-cat]') : null;
          c = firstVisTab ? (firstVisTab.getAttribute('data-cat') || 'all') : 'all';
        }
        state.activeCat = c;
        if (catTabsEl) {
          catTabsEl.querySelectorAll('.ae-cat-tab').forEach(function (b) {
            var act = b.getAttribute('data-cat') === state.activeCat;
            b.classList.toggle('active', act);
            b.setAttribute('aria-pressed', act ? 'true' : 'false');
          });
        }
        if (surahsEl) surahsEl.hidden = !(isSearchDomainVisible('surahs') && surahsEl.innerHTML.trim() && (c === 'all' || c === 'surahs'));
        if (topicsEl) topicsEl.hidden = !(isSearchDomainVisible('topics') && topicsEl.innerHTML.trim() && (c === 'all' || c === 'topics'));
        if (qaidaEl) qaidaEl.hidden = !(isSearchDomainVisible('qaida') && qaidaEl.innerHTML.trim() && (c === 'all' || c === 'qaida'));
        if (duasEl) duasEl.hidden = !(isSearchDomainVisible('duas') && duasEl.innerHTML.trim() && (c === 'all' || c === 'duas'));
        if (masaailEl) masaailEl.hidden = !(isSearchDomainVisible('masaail') && masaailEl.innerHTML.trim() && (c === 'all' || c === 'masaail'));
        if (zikrEl) zikrEl.hidden = !(isSearchDomainVisible('zikr') && zikrEl.innerHTML.trim() && (c === 'all' || c === 'zikr'));
        if (bayanaatEl) bayanaatEl.hidden = !(isSearchDomainVisible('bayanaat') && bayanaatEl.innerHTML.trim() && (c === 'all' || c === 'bayanaat'));
        var hasAyahHits = isSearchDomainVisible('ayahs') && state.filteredItems && state.filteredItems.length > 0;
        var hasEmptyState = Boolean(ayahResultsEl && ayahResultsEl.querySelector('.ae-search-empty'));
        var showAyahs = (hasAyahHits && (c === 'all' || c === 'ayahs')) || hasEmptyState;
        if (ayahResultsEl) ayahResultsEl.hidden = !showAyahs;
        if (loadMoreEl && loadMoreEl.innerHTML.trim()) loadMoreEl.hidden = !(hasAyahHits && (c === 'all' || c === 'ayahs'));
      }

      function refreshSurahFilterDropdown() {
        if (!surahFilterEl) return;
        if (!isSearchDomainVisible('ayahs')) {
          surahFilterEl.hidden = true;
          surahFilterEl.value = 'all';
          state.surahFilter = 'all';
          return;
        }
        var items = state.allItems || [];
        var counts = new Map();
        var names = new Map();
        var surahsMeta = (global.QURAN_META && Array.isArray(global.QURAN_META.surahs)) ? global.QURAN_META.surahs : [];
        for (var i = 0; i < items.length; i++) {
          var v = items[i].v;
          counts.set(v.s, (counts.get(v.s) || 0) + 1);
          if (!names.has(v.s)) {
            var smObj = surahsMeta[Number(v.s) - 1];
            var sName = isUr
              ? ((smObj && (smObj.name_ur || smObj.name_en)) || v.sn || ('سورۃ ' + v.s))
              : (v.sn || (smObj && smObj.name_en) || ('Surah ' + v.s));
            names.set(v.s, sName);
          }
        }
        if (counts.size <= 1) {
          surahFilterEl.hidden = true;
          surahFilterEl.value = 'all';
          state.surahFilter = 'all';
          return;
        }
        var sorted = Array.from(counts.entries()).sort(function (a, b) { return a[0] - b[0]; });
        var prev = String(state.surahFilter || 'all');
        surahFilterEl.innerHTML =
          '<option value="all">' + AE.esc(AE.t('All Surahs (' + counts.size + ')', 'تمام سورتیں (' + counts.size + ')')) + '</option>' +
          sorted.map(function (pair) {
            return '<option value="' + pair[0] + '">' + pair[0] + '. ' + AE.esc(names.get(pair[0])) + ' (' + pair[1] + ')</option>';
          }).join('');
        surahFilterEl.value = (prev !== 'all' && counts.has(Number(prev))) ? prev : 'all';
        state.surahFilter = surahFilterEl.value;
        surahFilterEl.hidden = false;
      }

      function renderAyahList(appendMore) {
        var ayahsAllowed = isSearchDomainVisible('ayahs');
        var rawItems = ayahsAllowed ? (state.allItems || []) : [];
        var previewItems = ayahsAllowed ? (state.surahPreviewItems || []) : [];
        var usePreview = rawItems.length === 0 && previewItems.length > 0;
        var source = usePreview ? previewItems : rawItems;

        if (!appendMore) {
          var filtered = source;
          if (!usePreview && state.surahFilter && state.surahFilter !== 'all') {
            var targetSid = Number(state.surahFilter);
            filtered = source.filter(function (x) { return Number(x.v.s) === targetSid; });
          } else {
            filtered = source.slice();
          }
          if (state.sort === 'mushaf') {
            filtered.sort(function (a, b) { return (a.v.s - b.v.s) || (a.v.a - b.v.a); });
          } else {
            filtered.sort(function (a, b) { return (b.score - a.score) || (a.v.s - b.v.s) || (a.v.a - b.v.a); });
          }
          state.filteredItems = filtered;
          state.renderedCount = 0;
        }

        var total = state.filteredItems.length;
        var prevCount = state.renderedCount;
        var nextCount = Math.min(total, prevCount + PAGE_SIZE);
        var slice = state.filteredItems.slice(prevCount, nextCount);
        state.renderedCount = nextCount;

        if (controlsRightEl) controlsRightEl.hidden = total === 0;
        if (countPillEl) {
          countPillEl.textContent = total > 0
            ? (total > nextCount
              ? AE.t('Showing 1-' + nextCount + ' of ' + total, '1-' + nextCount + ' از ' + total + ' آیات')
              : AE.t(total + ' verse' + (total === 1 ? '' : 's'), total + ' آیات'))
            : '';
        }

        if (total === 0) {
          if (loadMoreEl) { loadMoreEl.hidden = true; loadMoreEl.innerHTML = ''; }
          var d = state.domains;
          var hasOtherHits = (isSearchDomainVisible('surahs') && state.matchedSurahs.length > 0) ||
            state.navPillsCount > 0 || !!state.refMatch || countVisibleDomainHits(d) > 0;
          if (hasOtherHits) {
            ayahResultsEl.innerHTML = '';
          } else {
            var sugs = (isUr
              ? [{ q: 'Ayatul Kursi', lbl: 'آیت الکرسی' }, { q: 'صبر', lbl: 'صبر' }, { q: '2:255', lbl: '2:255' }, { q: 'رزق', lbl: 'رزق' }, { q: 'وضو', lbl: 'وضو' }, { q: 'Noorani Qaida', lbl: 'نورانی قاعدہ' }]
              : [{ q: 'Ayatul Kursi', lbl: 'Ayatul Kursi' }, { q: 'Patience', lbl: 'Patience' }, { q: '2:255', lbl: '2:255' }, { q: 'Rizq', lbl: 'Rizq' }, { q: 'Wudu', lbl: 'Wudu' }, { q: 'Noorani Qaida', lbl: 'Noorani Qaida' }]
            ).filter(function (s) { return s.q !== 'Noorani Qaida' || isSearchDomainVisible('qaida'); });
            var offlineNotice = (typeof navigator !== 'undefined' && navigator.onLine === false && !global.AYAH_SEARCH_INDEX)
              ? '<div class="ae-search-empty-sub" style="margin-top:6px;color:var(--warn,#8a4b00);">' + AE.esc(AE.t('Offline mode: Full Quran search is not saved yet. Connect once or download offline files in Settings.', 'آف لائن موڈ: مکمل قرآن تلاش ابھی محفوظ نہیں ہے۔ ایک بار انٹرنیٹ سے منسلک ہوں یا ترتیبات سے آف لائن مواد ڈاؤن لوڈ کریں۔')) + '</div>'
              : '';
            ayahResultsEl.innerHTML =
              '<div class="ae-search-empty">' +
                '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:40px;color:var(--text-muted);">search_off</span>' +
                '<div class="ae-search-empty-title' + urCls + '">' + AE.esc(AE.t('No matches found for "' + state.rawQuery + '"', '"' + state.rawQuery + '" کے لیے کوئی نتیجہ نہیں ملا')) + '</div>' +
                offlineNotice +
                '<div class="ae-search-empty-sub' + urCls + '">' + AE.esc(AE.t('Try a Surah, Ayah (2:255), Page (p 42), Dua, or topic:', 'سورت، آیت (2:255)، صفحہ (p 42)، دعا یا موضوع آزمائیں:')) + '</div>' +
                (showPopular ? (
                  '<div class="ae-popular-row">' +
                    sugs.map(function (s) { return '<button type="button" class="ae-pop-chip" data-search-q="' + AE.esc(s.q) + '">' + AE.esc(s.lbl) + '</button>'; }).join('') +
                  '</div>'
                ) : '') +
                (showScope && state.scope !== 'all'
                  ? '<div style="margin-top:12px;"><button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-reset-scope-all">' + AE.esc(AE.t('Search everywhere', 'ہر جگہ تلاش کریں')) + '</button></div>'
                  : '') +
              '</div>';
          }
          return;
        }

        if (!appendMore) {
          var html = '';
          var secHdr = usePreview && state.singleMatchedSurah
            ? AE.t('Verses in Surah ' + state.singleMatchedSurah.name_en + ' (1-' + nextCount + ' of ' + state.singleMatchedSurah.verses + ')', 'سورۃ ' + (state.singleMatchedSurah.name_ur || state.singleMatchedSurah.name_en) + ' کی آیات')
            : (state.sort === 'mushaf'
              ? AE.t('Verses in Mushaf Order (' + total + ')', 'ترتیبِ مصحف (' + total + ' آیات)')
              : AE.t('Matching Verses (' + total + ')', 'مطلوبہ آیات (' + total + ')'));
          html += '<div class="ae-s-sec-hdr"><span class="ae-s-sec-title' + urCls + '"><span class="material-symbols-rounded" aria-hidden="true">menu_book</span><span>' + AE.esc(secHdr) + '</span></span></div>';
          for (var i = 0; i < slice.length; i++) html += buildAyahCardHtml(slice[i]);
          ayahResultsEl.innerHTML = html;
        } else {
          // Zero scroll jump: append new cards in-place
          ayahResultsEl.insertAdjacentHTML('beforeend', slice.map(buildAyahCardHtml).join(''));
        }

        if (loadMoreEl) {
          if (nextCount < total) {
            var pct = Math.max(4, Math.min(100, Math.round((nextCount / total) * 100)));
            var batch = Math.min(PAGE_SIZE, total - nextCount);
            loadMoreEl.innerHTML =
              '<button type="button" class="ae-load-more-btn" id="ae-btn-load-more">' +
                '<span>' + AE.esc(isUr ? ('مزید ' + batch + ' آیات دکھائیں (' + nextCount + ' / ' + total + ')') : ('Load More Verses (' + nextCount + ' of ' + total + ')')) + '</span>' +
                '<span class="ae-load-more-track" aria-hidden="true"><span class="ae-load-more-fill" style="width:' + pct + '%;"></span></span>' +
              '</button>';
            loadMoreEl.hidden = !(state.activeCat === 'all' || state.activeCat === 'ayahs');
          } else if (usePreview && state.singleMatchedSurah && state.singleMatchedSurah.verses > nextCount) {
            loadMoreEl.innerHTML =
              '<button type="button" class="ae-load-more-btn" data-open-surah="' + state.singleMatchedSurah.id + '" data-open-ayah="1">' +
                '<span>' + AE.esc(AE.t('Read Full Surah ' + state.singleMatchedSurah.name_en + ' (' + state.singleMatchedSurah.verses + ' Ayahs)', 'مکمل سورۃ ' + (state.singleMatchedSurah.name_ur || state.singleMatchedSurah.name_en) + ' پڑھیں')) + '</span>' +
              '</button>';
            loadMoreEl.hidden = !(state.activeCat === 'all' || state.activeCat === 'ayahs');
          } else {
            loadMoreEl.hidden = true;
            loadMoreEl.innerHTML = '';
          }
        }
      }

      function renderQuickJump(refMatchObj, domObj) {
        if (!quickJumpEl) return;
        var jumpHtml = '';
        if (refMatchObj && refMatchObj.surah) {
          var rS = refMatchObj.surah;
          var rA = refMatchObj.ayah;
          var rEnd = refMatchObj.endAyah && refMatchObj.endAyah > rA ? ('-' + refMatchObj.endAyah) : '';
          var rPage = lookupMushaf15Page(rS.id, rA, 1);
          jumpHtml +=
            '<div class="ae-quick-jump-card">' +
              '<div class="ae-quick-jump-main">' +
                '<span class="ae-quick-jump-ico"><span class="material-symbols-rounded" aria-hidden="true">directions_run</span></span>' +
                '<div style="min-width:0;">' +
                  '<div class="ae-quick-jump-title' + urCls + '">' +
                    AE.esc(isUr
                      ? ('سورۃ ' + (rS.name_ur || rS.name_en) + ' · آیت ' + rA + rEnd)
                      : ('Surah ' + rS.id + '. ' + rS.name_en + ' · ' + rA + rEnd)) +
                  '</div>' +
                  '<div class="ae-quick-jump-sub">' + AE.esc(AE.t('Mushaf Page ' + rPage, 'مصحف صفحہ ' + rPage)) + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="ae-quick-jump-actions">' +
                (fmVis('quran_reader') ? '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" data-open-surah="' + rS.id + '" data-open-ayah="' + rA + '">' + AE.esc(AE.t('Read', 'پڑھیں')) + '</button>' : '') +
                (fmVis('quran_mushaf') ? '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" data-open-mushaf-s="' + rS.id + '" data-open-mushaf-a="' + rA + '" data-open-mushaf-p="' + rPage + '">' + AE.esc(AE.t('Mushaf', 'مصحف')) + '</button>' : '') +
              '</div>' +
            '</div>';
        }
        if (isSearchDomainVisible('qaida') && domObj && domObj.qaida && domObj.qaida.length && domObj.qaida[0].isHero) {
          jumpHtml +=
            '<div class="ae-quick-jump-card">' +
              '<div class="ae-quick-jump-main">' +
                '<span class="ae-quick-jump-ico"><span class="material-symbols-rounded" aria-hidden="true">school</span></span>' +
                '<div style="min-width:0;">' +
                  '<div class="ae-quick-jump-title' + urCls + '">' + AE.esc(AE.t('Noorani Qaida (Hardoi Edition)', 'مکمل نورانی قاعدہ (ہردوئی ایڈیشن)')) + '</div>' +
                  '<div class="ae-quick-jump-sub' + urCls + '">' + AE.esc(AE.t('29 Takhtis with audio & quizzes', '29 تختیاں مع آڈیو اور کوئز')) + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="ae-quick-jump-actions">' +
                '<a class="ae-btn ae-btn-emerald ae-btn-sm" href="./noorani-qaida/" style="text-decoration:none;">' + AE.esc(AE.t('Open Noorani Qaida', 'نورانی قاعدہ کھولیں')) + '</a>' +
              '</div>' +
            '</div>';
        }
        quickJumpEl.innerHTML = jumpHtml;
        quickJumpEl.hidden = !jumpHtml;
      }

      function renderSurahsSection(list) {
        if (!surahsEl) return;
        if (!isSearchDomainVisible('surahs')) {
          surahsEl.hidden = true;
          surahsEl.innerHTML = '';
          return;
        }
        if (list.length === 1) {
          surahsEl.innerHTML =
            '<div class="ae-s-sec-hdr"><span class="ae-s-sec-title' + urCls + '"><span class="material-symbols-rounded" aria-hidden="true">menu_book</span><span>' + AE.esc(AE.t('Matching Surah', 'مطلوبہ سورت')) + '</span></span></div>' +
            buildSurahSpotlightHtml(list[0]);
          surahsEl.hidden = false;
        } else if (list.length > 1) {
          var capS = 4;
          var moreS = list.length > capS;
          surahsEl.innerHTML =
            '<div class="ae-s-sec-hdr">' +
              '<span class="ae-s-sec-title' + urCls + '"><span class="material-symbols-rounded" aria-hidden="true">menu_book</span><span>' + AE.esc(AE.t('Matching Surahs (' + list.length + ')', 'مطلوبہ سورتیں (' + list.length + ')')) + '</span></span>' +
              (moreS ? '<button type="button" class="ae-s-more-link" data-expand-sec="surahs" aria-expanded="false">' + AE.esc(AE.t('Show all ' + list.length, 'تمام ' + list.length + ' دکھائیں')) + '</button>' : '') +
            '</div>' +
            '<div class="ae-surahs-grid">' + list.slice(0, capS).map(buildSurahMiniHtml).join('') + '</div>' +
            (moreS ? '<div class="ae-surahs-grid" id="ae-extra-surahs" style="margin-top:8px;" hidden>' + list.slice(capS).map(buildSurahMiniHtml).join('') + '</div>' : '');
          surahsEl.hidden = false;
        } else {
          surahsEl.hidden = true;
          surahsEl.innerHTML = '';
        }
      }

      function renderAllDomainSections(domObj) {
        renderDomainSection(topicsEl, 'topics', 'auto_awesome', 'Topics & Litanies', 'موضوعات اور وظائف', isSearchDomainVisible('topics') ? domObj.topics : [], 4);
        renderDomainSection(qaidaEl, 'qaida', 'school', 'Noorani Qaida', 'نورانی قاعدہ', isSearchDomainVisible('qaida') ? domObj.qaida : [], 4);
        renderDomainSection(duasEl, 'duas', 'volunteer_activism', 'Masnoon Duas', 'مسنون دعائیں', isSearchDomainVisible('duas') ? domObj.duas : [], 4);
        renderDomainSection(masaailEl, 'masaail', 'balance', 'Hanafi Masaail', 'حنفی مسائل', isSearchDomainVisible('masaail') ? domObj.masaail : [], 4);
        renderDomainSection(zikrEl, 'zikr', 'stars', 'Zikr & 99 Names', 'ذکر اور اسماء الحسنیٰ', isSearchDomainVisible('zikr') ? domObj.zikr : [], 4);
        renderDomainSection(bayanaatEl, 'bayanaat', 'play_circle', 'Bayanaat · Peer Talha Qasmi DB', 'بیانات · پیر طلحہ قاسمی دامت برکاتہم', isSearchDomainVisible('bayanaat') ? (domObj.bayanaat || []) : [], 4);
      }

      async function runQuranAyahLookup(queryStr, candsArr, refM, isExplRef, skipScan, isExplSurah, singleS, scope, reqSeq) {
        var out = {
          allItems: [],
          surahPreviewItems: [],
          winningQuery: '',
          expandedTerms: [],
          didYouMean: null,
          stale: false
        };
        var seenVks = new Set();
        var workerOk = false;

        if (canUseWorker()) {
          try {
            if (isExplRef && refM && refM.surah) {
              var stA = refM.ayah;
              var enA = Math.max(stA, Math.min(refM.surah.verses || stA, refM.endAyah || stA));
              var rRes = await runWorkerMsg({ type: 'getRange', surah: refM.surah.id, startAyah: stA, endAyah: enA, limit: Math.min(100, enA - stA + 1), matchType: 'ref' });
              if (!mounted || reqSeq !== searchReqSeq) { out.stale = true; return out; }
              if (rRes && rRes.ok && Array.isArray(rRes.results)) {
                rRes.results.forEach(function (v, idx) {
                  out.allItems.push({ v: v, score: 130 - idx * 0.01, matchType: 'ref' });
                  seenVks.add(v.vk);
                });
                workerOk = true;
              }
            } else if (!skipScan) {
              var wRes = await runWorkerMsg({ type: 'search', query: queryStr, candidates: candsArr, scope: scope, limit: 250 });
              if (!mounted || reqSeq !== searchReqSeq) { out.stale = true; return out; }
              if (wRes && wRes.ok && Array.isArray(wRes.results)) {
                if (wRes.winningQuery && wRes.winningQuery !== queryStr) out.winningQuery = wRes.winningQuery;
                out.expandedTerms = Array.isArray(wRes.expandedTerms) ? wRes.expandedTerms : [];
                out.didYouMean = wRes.didYouMean || null;
                for (var wi = 0; wi < wRes.results.length; wi++) {
                  var hit = wRes.results[wi];
                  if (!seenVks.has(hit.vk)) {
                    seenVks.add(hit.vk);
                    out.allItems.push({ v: hit, score: hit.score, matchType: hit.matchType || '' });
                  }
                }
                workerOk = true;
              }
            } else if (isExplSurah && singleS) {
              var pRes = await runWorkerMsg({ type: 'getRange', surah: singleS.id, startAyah: 1, endAyah: 20, limit: 20, matchType: 'preview' });
              if (!mounted || reqSeq !== searchReqSeq) { out.stale = true; return out; }
              if (pRes && pRes.ok && Array.isArray(pRes.results)) {
                pRes.results.forEach(function (v) { out.surahPreviewItems.push({ v: v, score: 100 - v.a * 0.01, matchType: 'preview' }); });
                workerOk = true;
              }
            }
            if (workerOk && isExplSurah && singleS && out.allItems.length === 0 && out.surahPreviewItems.length === 0) {
              var pRes2 = await runWorkerMsg({ type: 'getRange', surah: singleS.id, startAyah: 1, endAyah: 20, limit: 20, matchType: 'preview' });
              if (!mounted || reqSeq !== searchReqSeq) { out.stale = true; return out; }
              if (pRes2 && pRes2.ok && Array.isArray(pRes2.results)) {
                pRes2.results.forEach(function (v) { out.surahPreviewItems.push({ v: v, score: 100 - v.a * 0.01, matchType: 'preview' }); });
              }
            }
          } catch (_) {
            workerOk = false;
          }
        }

        if (!workerOk) {
          var index = [];
          try {
            index = await AE.loadSearchIndex();
          } catch (_) {
            index = [];
          }
          if (!mounted || reqSeq !== searchReqSeq) { out.stale = true; return out; }
          if (Array.isArray(index) && index.length) {
            if (isExplRef && refM && refM.surah) {
              var sa = refM.ayah;
              var ea = Math.max(sa, Math.min(refM.surah.verses || sa, refM.endAyah || sa));
              for (var ii = 0; ii < index.length; ii++) {
                var iv = index[ii];
                if (iv.s === refM.surah.id && iv.a >= sa && iv.a <= ea) {
                  out.allItems.push({ v: iv, score: 130 - (iv.a - sa) * 0.01, matchType: 'ref' });
                  seenVks.add(iv.vk);
                  if (iv.a === ea) break;
                }
              }
            }
            if (!skipScan && eng && typeof eng.scoreAyahIndex === 'function') {
              var scored = eng.scoreAyahIndex(index, candsArr, scope);
              if (scored.winningQuery && scored.winningQuery !== queryStr) out.winningQuery = scored.winningQuery;
              out.expandedTerms = scored.expandedTerms || [];
              out.didYouMean = scored.didYouMean || null;
              var src = Array.isArray(scored.allMatches) ? scored.allMatches : [];
              for (var si2 = 0; si2 < src.length; si2++) {
                var it = src[si2];
                if (it && it.v && !seenVks.has(it.v.vk)) {
                  seenVks.add(it.v.vk);
                  out.allItems.push(it);
                }
              }
            }
            if (isExplSurah && singleS && out.allItems.length === 0) {
              for (var pi = 0; pi < index.length; pi++) {
                var pv = index[pi];
                if (pv.s === singleS.id) {
                  out.surahPreviewItems.push({ v: pv, score: 100 - pv.a * 0.01, matchType: 'preview' });
                  if (out.surahPreviewItems.length >= 20) break;
                }
              }
            }
          }
        }
        return out;
      }

      async function performSearch(optionalQuery, optionalCandidates) {
        if (!mounted || !inputEl) return;
        if (typeof optionalQuery === 'string') {
          inputEl.value = optionalQuery.slice(0, MAX_QUERY_LEN);
        }
        if (inputEl.value.length > MAX_QUERY_LEN) {
          inputEl.value = inputEl.value.slice(0, MAX_QUERY_LEN);
        }
        var rawQuery = inputEl.value.trim().slice(0, MAX_QUERY_LEN);
        var voiceCands = (Array.isArray(optionalCandidates) && optionalCandidates.length)
          ? optionalCandidates.map(function (c) { return String(c || '').trim().slice(0, MAX_QUERY_LEN); }).filter(Boolean)
          : [rawQuery];
        if (!voiceCands.length && rawQuery) voiceCands = [rawQuery];
        var reqSeq = ++searchReqSeq;

        if (fieldEl) fieldEl.classList.toggle('has-query', Boolean(rawQuery));
        if (clearBtn) clearBtn.hidden = !rawQuery;
        syncQueryHistory(rawQuery);

        if (!rawQuery) {
          clearTimeout(recentSaveTimer);
          if (state.rawQuery && state.lastGrandTotal > 0) {
            saveRecentSearch(state.rawQuery);
          }
          state.rawQuery = '';
          state.didYouMean = null;
          state.lastGrandTotal = 0;
          state.allItems = [];
          state.surahPreviewItems = [];
          state.filteredItems = [];
          state.renderedCount = 0;
          if (controlsRightEl) controlsRightEl.hidden = true;
          if (surahFilterEl) surahFilterEl.hidden = true;
          if (countPillEl) countPillEl.textContent = '';
          if (quickJumpEl) { quickJumpEl.hidden = true; quickJumpEl.innerHTML = ''; }
          if (didYouMeanTopEl) { didYouMeanTopEl.hidden = true; didYouMeanTopEl.innerHTML = ''; }
          if (tabbarEl) tabbarEl.hidden = true;
          if (synonymBannerEl) { synonymBannerEl.hidden = true; synonymBannerEl.innerHTML = ''; }
          if (navPillsEl) { navPillsEl.hidden = true; navPillsEl.innerHTML = ''; }
          if (surahsEl) { surahsEl.hidden = true; surahsEl.innerHTML = ''; }
          if (topicsEl) { topicsEl.hidden = true; topicsEl.innerHTML = ''; }
          if (qaidaEl) { qaidaEl.hidden = true; qaidaEl.innerHTML = ''; }
          if (duasEl) { duasEl.hidden = true; duasEl.innerHTML = ''; }
          if (masaailEl) { masaailEl.hidden = true; masaailEl.innerHTML = ''; }
          if (zikrEl) { zikrEl.hidden = true; zikrEl.innerHTML = ''; }
          if (bayanaatEl) { bayanaatEl.hidden = true; bayanaatEl.innerHTML = ''; }
          if (ayahResultsEl) { ayahResultsEl.hidden = false; ayahResultsEl.innerHTML = ''; }
          if (loadMoreEl) { loadMoreEl.hidden = true; loadMoreEl.innerHTML = ''; }
          if (emptyEl) emptyEl.hidden = false;
          renderRecentBox();
          return;
        }

        if (emptyEl) emptyEl.hidden = true;
        if (ayahResultsEl) ayahResultsEl.hidden = false;

        var normDigitsQ = (eng && eng.normalizeDigits) ? eng.normalizeDigits(rawQuery) : rawQuery;
        var surahsAll = (global.QURAN_META && Array.isArray(global.QURAN_META.surahs)) ? global.QURAN_META.surahs : [];
        var scope = state.scope || 'all';
        var refMatch = resolveDirectRefOrFamous(rawQuery, surahsAll);
        var isExplicitVerseRef = !!(refMatch && !refMatch.isFamousAlias);
        var partialSurahColon = normDigitsQ.match(/^(\d{1,3})\s*[:：;؛,،\/.\-–]\s*$/);

        // 1. Al-Ehsan Domains (Topics, Duas, Masaail, Zikr, Qaida, Bayanaat) - skip only on explicit Surah:Ayah or narrow non-all scope
        var domains = (!isExplicitVerseRef && !partialSurahColon && scope === 'all')
          ? searchAlEhsanDomains(AE, rawQuery)
          : { topics: [], duas: [], masaail: [], zikr: [], qaida: [], bayanaat: [] };

        // 2. Direct Jump Banner (Reader + 15-Line Mushaf) + Qaida Hero Jump
        renderQuickJump(refMatch, domains);

        // 3. Matching Surahs (Spotlight or Grid)
        var matchedSurahs = [];
        var singleMatchedSurah = null;
        var singleSurahScore = 0;
        if (surahsAll.length && !isExplicitVerseRef && scope === 'all') {
          var surahLookupQ = partialSurahColon ? partialSurahColon[1] : rawQuery;
          if (eng && typeof eng.rankSurahsOffline === 'function') {
            matchedSurahs = eng.rankSurahsOffline(surahsAll, surahLookupQ, { strictNumeric: true, allowBarePrefix: false });
            if (!matchedSurahs.length && voiceCands.length > 1) {
              for (var ci = 1; ci < voiceCands.length; ci++) {
                var altH = eng.rankSurahsOffline(surahsAll, voiceCands[ci], { strictNumeric: true, allowBarePrefix: false });
                if (altH.length) { matchedSurahs = altH; break; }
              }
            }
          }
          if (matchedSurahs.length === 1) {
            singleMatchedSurah = matchedSurahs[0];
            singleSurahScore = (eng && eng.scoreSurahMatch)
              ? eng.scoreSurahMatch(singleMatchedSurah, surahLookupQ, { strictNumeric: true, allowBarePrefix: false })
              : 0;
          }
        }
        renderSurahsSection(matchedSurahs);

        // 4. Juz & 15-Line Mushaf Page Quick Nav Pills
        var navPills = [];
        if (global.QURAN_META && Array.isArray(global.QURAN_META.juz) && !isExplicitVerseRef && scope === 'all') {
          var matchedJuz = (eng && eng.rankJuzOffline) ? eng.rankJuzOffline(global.QURAN_META.juz, rawQuery, []) : [];
          matchedJuz.slice(0, 2).forEach(function (j) {
            var fromP = String(j.from || '1:1').split(':').map(Number);
            navPills.push(
              '<button type="button" class="ae-nav-pill" data-open-surah="' + (fromP[0] || 1) + '" data-open-ayah="' + (fromP[1] || 1) + '">' +
                '<span>' + AE.esc(isUr ? ('پارہ ' + j.juz + ' · ' + (j.name_ur || j.name_en)) : ('Juz ' + j.juz + ' · ' + j.name_en)) + '</span>' +
                '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.05rem;color:var(--accent);">(' + AE.esc(j.name_ar || '') + ')</span>' +
              '</button>'
            );
          });
        }
        var pageNum = (eng && eng.parsePageJump) ? eng.parsePageJump(normDigitsQ) : null;
        if (pageNum && fmVis('quran_mushaf')) {
          navPills.push(
            '<button type="button" class="ae-nav-pill" data-open-mushaf-p="' + pageNum + '">' +
              '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:18px;color:var(--accent);">auto_stories</span>' +
              '<span>' + AE.esc(AE.t('15-Line Mushaf Page ' + pageNum, '15 سطری مصحف صفحہ ' + pageNum)) + '</span>' +
            '</button>'
          );
        }
        if (navPillsEl) {
          navPillsEl.innerHTML = navPills.join('');
          navPillsEl.hidden = navPills.length === 0;
        }

        // 5. Render Al-Ehsan Domain Sections
        renderAllDomainSections(domains);

        // 6. Search All 6,236 Ayahs (Off-Main-Thread Web Worker -> Main-Thread Fallback)
        var allItems = [];
        var surahPreviewItems = [];
        var activeHighlightQuery = rawQuery;
        var expandedTerms = [];
        var didYouMean = null;

        var hadSurahPrefix = !!(eng && eng.stripSurahPrefix && eng.stripSurahPrefix(rawQuery).hadPrefix);
        var isExplicitSurahQuery = !!(singleMatchedSurah && !isExplicitVerseRef && scope === 'all' &&
          (hadSurahPrefix || partialSurahColon || singleSurahScore >= 820) && !(refMatch && refMatch.isFamousAlias));
        var skipTextScan = (hadSurahPrefix && matchedSurahs.length > 0 && !isExplicitVerseRef) || isExplicitVerseRef || !!partialSurahColon;

        clearTimeout(coldLoadTimer);
        if (isSearchDomainVisible('ayahs')) {
          coldLoadTimer = setTimeout(function () {
            if (!mounted || reqSeq !== searchReqSeq) return;
            if (ayahResultsEl && !ayahResultsEl.querySelector('.ae-ayah-card')) {
              ayahResultsEl.innerHTML =
                '<div class="ae-search-loading" role="status" aria-live="polite" style="padding:18px 12px;text-align:center;color:var(--text-muted);font-size:0.86rem;">' +
                  AE.esc(AE.t('Searching...', 'تلاش جاری ہے...')) +
                '</div>';
            }
          }, 150);
        }

        var lookupRes = await runQuranAyahLookup(
          rawQuery, voiceCands, refMatch, isExplicitVerseRef, skipTextScan,
          isExplicitSurahQuery, singleMatchedSurah, scope, reqSeq
        );
        if (lookupRes.stale || !mounted || reqSeq !== searchReqSeq) return;

        allItems = lookupRes.allItems;
        surahPreviewItems = lookupRes.surahPreviewItems;
        expandedTerms = lookupRes.expandedTerms;
        didYouMean = (lookupRes.didYouMean && !isBlockedQueryTerm(AE, lookupRes.didYouMean)) ? lookupRes.didYouMean : null;
        if (lookupRes.winningQuery && voiceCands.length > 1) {
          activeHighlightQuery = lookupRes.winningQuery;
          inputEl.value = lookupRes.winningQuery.slice(0, MAX_QUERY_LEN);
        }

        // Guard against unrelated English typo guesses (e.g. "falak" -> "flock", "kauser" -> "caused", "mluk" -> "milk")
        // when rawQuery directly matches a Surah's NAME (not merely its English meaning like "forgivenss" -> Al-Ghaafir).
        if (didYouMean && matchedSurahs.length > 0 && !isExplicitVerseRef && scope === 'all' && !(refMatch && refMatch.isFamousAlias)) {
          var topSurah = singleMatchedSurah || matchedSurahs[0];
          var topSurahSc = singleMatchedSurah ? singleSurahScore : ((eng && eng.scoreSurahMatch)
            ? eng.scoreSurahMatch(topSurah, rawQuery, { strictNumeric: true, allowBarePrefix: false })
            : 0);
          var rawNameHit = !!(topSurah && eng && typeof eng.scoreSmartOffline === 'function' &&
            eng.scoreSmartOffline(topSurah.name_en || '', rawQuery) >= 68);
          var isMeaningMatch = !!(topSurah && topSurah.translation_en &&
            eng && typeof eng.scoreSmartOffline === 'function' &&
            eng.scoreSmartOffline(topSurah.translation_en, didYouMean) >= 68);
          if (topSurah && (rawNameHit || topSurahSc >= 800) && !isMeaningMatch) {
            allItems = [];
            expandedTerms = [];
            didYouMean = topSurah.name_en || null;
            if (!singleMatchedSurah) singleMatchedSurah = topSurah;
            var surahPrevRes = await runQuranAyahLookup(
              rawQuery, voiceCands, refMatch, false, true, true, topSurah, scope, reqSeq
            );
            if (surahPrevRes.stale || !mounted || reqSeq !== searchReqSeq) return;
            surahPreviewItems = surahPrevRes.surahPreviewItems || [];
          }
        }

        // 7. Cross-Domain Did-You-Mean Auto-Recovery (single guarded retry when still 0 results)
        var initialDomainCount = countDomainHits(domains);
        var initialTotal = (allItems.length || surahPreviewItems.length) + matchedSurahs.length + initialDomainCount;
        var dymRetried = false;

        if (!didYouMean && initialTotal === 0 && !isExplicitVerseRef && !partialSurahColon &&
            eng && typeof eng.suggestCorrection === 'function') {
          var domainVocab = getDomainSuggestionVocab(AE, surahsAll);
          var sug = eng.suggestCorrection(rawQuery, domainVocab);
          if (sug && String(sug).trim().toLowerCase() !== rawQuery.toLowerCase() && !isBlockedQueryTerm(AE, sug)) {
            dymRetried = true;
            didYouMean = String(sug).trim().slice(0, MAX_QUERY_LEN);
            var sugRef = resolveDirectRefOrFamous(didYouMean, surahsAll);
            var sugIsExplRef = !!(sugRef && !sugRef.isFamousAlias);
            if (!refMatch && sugRef) {
              refMatch = sugRef;
            }
            if (scope === 'all' && !sugIsExplRef) {
              domains = mergeDomainHits(domains, searchAlEhsanDomains(AE, didYouMean));
              if (surahsAll.length && eng && typeof eng.rankSurahsOffline === 'function') {
                matchedSurahs = eng.rankSurahsOffline(surahsAll, didYouMean, { strictNumeric: true, allowBarePrefix: false });
                if (matchedSurahs.length === 1) {
                  singleMatchedSurah = matchedSurahs[0];
                  singleSurahScore = (eng && eng.scoreSurahMatch)
                    ? eng.scoreSurahMatch(singleMatchedSurah, didYouMean, { strictNumeric: true, allowBarePrefix: false })
                    : 0;
                }
              }
            }
            var sugHadPrefix = !!(eng && eng.stripSurahPrefix && eng.stripSurahPrefix(didYouMean).hadPrefix);
            var sugExplSurah = !!(singleMatchedSurah && !sugIsExplRef && scope === 'all' &&
              (sugHadPrefix || singleSurahScore >= 820) && !(sugRef && sugRef.isFamousAlias));
            var sugSkipScan = (sugHadPrefix && matchedSurahs.length > 0 && !sugIsExplRef) || sugIsExplRef;
            var retryRes = await runQuranAyahLookup(
              didYouMean, [didYouMean], sugRef || refMatch, sugIsExplRef, sugSkipScan,
              sugExplSurah, singleMatchedSurah, scope, reqSeq
            );
            if (retryRes.stale || !mounted || reqSeq !== searchReqSeq) return;
            allItems = retryRes.allItems;
            surahPreviewItems = retryRes.surahPreviewItems;
            if (retryRes.expandedTerms && retryRes.expandedTerms.length) {
              expandedTerms = retryRes.expandedTerms;
            }
            activeHighlightQuery = didYouMean;
            renderSurahsSection(matchedSurahs);
            renderAllDomainSections(domains);
            renderQuickJump(refMatch, domains);
          }
        }

        if (didYouMean && !dymRetried && didYouMean.toLowerCase() !== rawQuery.toLowerCase()) {
          if (allItems.length > 0 && activeHighlightQuery.toLowerCase() === rawQuery.toLowerCase()) {
            activeHighlightQuery = didYouMean;
          }
          var dymChangedUi = false;
          if (matchedSurahs.length === 0 && !isExplicitVerseRef && !partialSurahColon && scope === 'all' &&
              surahsAll.length && eng && typeof eng.rankSurahsOffline === 'function') {
            var dymSurahs = eng.rankSurahsOffline(surahsAll, didYouMean, { strictNumeric: true, allowBarePrefix: false });
            if (dymSurahs.length) {
              matchedSurahs = dymSurahs;
              if (dymSurahs.length === 1) singleMatchedSurah = dymSurahs[0];
              renderSurahsSection(matchedSurahs);
              dymChangedUi = true;
            }
          }
          if (!refMatch) {
            var dymRef = resolveDirectRefOrFamous(didYouMean, surahsAll);
            if (dymRef) {
              refMatch = dymRef;
              dymChangedUi = true;
            }
          }
          if (scope === 'all' && !isExplicitVerseRef && !partialSurahColon && countDomainHits(domains) < 2) {
            var dymDomains = searchAlEhsanDomains(AE, didYouMean);
            if (countDomainHits(dymDomains) > 0) {
              domains = mergeDomainHits(domains, dymDomains);
              renderAllDomainSections(domains);
              dymChangedUi = true;
            }
          }
          if (dymChangedUi) {
            renderQuickJump(refMatch, domains);
          }
        }

        clearTimeout(coldLoadTimer);
        coldLoadTimer = null;

        var totalVerses = isSearchDomainVisible('ayahs') ? (allItems.length || surahPreviewItems.length) : 0;
        var visMatchedSurahs = isSearchDomainVisible('surahs') ? matchedSurahs : [];
        state.rawQuery = rawQuery;
        state.highlightQuery = activeHighlightQuery;
        state.expandedTerms = expandedTerms;
        state.didYouMean = didYouMean;
        state.allItems = isSearchDomainVisible('ayahs') ? allItems : [];
        state.surahPreviewItems = isSearchDomainVisible('ayahs') ? surahPreviewItems : [];
        state.singleMatchedSurah = isSearchDomainVisible('surahs') ? singleMatchedSurah : null;
        state.matchedSurahs = visMatchedSurahs;
        state.navPillsCount = navPills.length;
        state.refMatch = refMatch;
        state.domains = domains;
        state.surahFilter = 'all';

        // Debounced Recent Search save (and immediate flush on clear/navigation)
        clearTimeout(recentSaveTimer);
        var grandTotal = totalVerses + visMatchedSurahs.length + countVisibleDomainHits(domains);
        state.lastGrandTotal = grandTotal;
        if (grandTotal > 0) {
          recentSaveTimer = setTimeout(function () {
            if (mounted && inputEl && inputEl.value.trim() === rawQuery) {
              saveRecentSearch(rawQuery);
            }
          }, 350);
        }

        // Top-level Did-You-Mean Banner (works for Surahs, Domains, AND Ayahs)
        if (didYouMeanTopEl) {
          if (didYouMean && didYouMean.toLowerCase() !== rawQuery.toLowerCase() && grandTotal > 0) {
            didYouMeanTopEl.innerHTML =
              '<span class="ae-dym-text' + urCls + '">' +
                AE.esc(AE.t('Showing closest match for ', 'قریبی مطابقت: ')) +
                '<strong>' + AE.esc(didYouMean) + '</strong>' +
              '</span>' +
              '<button type="button" class="ae-dym-btn ds-mini-btn' + urCls + '" data-search-q="' + AE.esc(didYouMean) + '">' +
                AE.esc(AE.t('Search "' + didYouMean + '"', '"' + didYouMean + '" تلاش کریں')) +
              '</button>';
            didYouMeanTopEl.hidden = false;
          } else {
            didYouMeanTopEl.hidden = true;
            didYouMeanTopEl.innerHTML = '';
          }
        }

        // Category Tabs (filtered, ordered & renamed via AEFeatures)
        var countsByCat = {
          surahs: visMatchedSurahs.length,
          topics: domains.topics.length,
          ayahs: totalVerses,
          duas: domains.duas.length,
          masaail: domains.masaail.length,
          zikr: domains.zikr.length,
          bayanaat: (domains.bayanaat && domains.bayanaat.length) || 0,
          qaida: isSearchDomainVisible('qaida') && domains.qaida ? domains.qaida.length : 0
        };
        var orderedTabDefs = fmOrder(SEARCH_TAB_FEATURES, 'fid');
        var cats = [];
        for (var ti2 = 0; ti2 < orderedTabDefs.length; ti2++) {
          var tDef = orderedTabDefs[ti2];
          if (!isSearchDomainVisible(tDef.id)) continue;
          var tCnt = countsByCat[tDef.id] || 0;
          if (tCnt > 0) {
            cats.push({
              id: tDef.id,
              fid: tDef.fid,
              lbl: fmTitle(tDef.fid, tDef.en, tDef.ur),
              cnt: tCnt
            });
          }
        }

        var showAllTab = cats.length > 1;
        var desiredCat = 'all';
        if (cats.length === 1) {
          desiredCat = cats[0].id;
        } else if (cats.length > 1) {
          desiredCat = (state.activeCat !== 'all' && cats.some(function (c) { return c.id === state.activeCat; }))
            ? state.activeCat
            : 'all';
        }
        state.activeCat = desiredCat;

        if (tabbarEl && catTabsEl) {
          if (cats.length >= 1) {
            catTabsEl.innerHTML =
              (showAllTab ? (
                '<button type="button" class="ae-cat-tab' + (desiredCat === 'all' ? ' active' : '') + '" data-cat="all" aria-pressed="' + (desiredCat === 'all' ? 'true' : 'false') + '">' +
                  '<span>' + AE.esc(AE.t('All', 'سب')) + '</span><span class="ae-cat-cnt">' + grandTotal + '</span>' +
                '</button>'
              ) : '') +
              cats.map(function (c) {
                var act = desiredCat === c.id;
                return '<button type="button" class="ae-cat-tab' + (act ? ' active' : '') + '" data-cat="' + c.id + '" aria-pressed="' + (act ? 'true' : 'false') + '"><span>' + AE.esc(c.lbl) + '</span><span class="ae-cat-cnt">' + c.cnt + '</span></button>';
              }).join('');
            if (summaryEl) {
              summaryEl.textContent = AE.t(grandTotal + ' result' + (grandTotal === 1 ? '' : 's'), grandTotal + ' نتائج');
            }
            if (liveStatusEl) {
              liveStatusEl.textContent = AE.t(grandTotal + ' result' + (grandTotal === 1 ? '' : 's') + ' found for ' + rawQuery, rawQuery + ' کے لیے ' + grandTotal + ' نتائج ملے');
            }
            tabbarEl.hidden = false;
          } else {
            if (summaryEl) summaryEl.textContent = '';
            if (liveStatusEl) {
              liveStatusEl.textContent = AE.t('No matches found for ' + rawQuery, rawQuery + ' کے لیے کوئی نتیجہ نہیں ملا');
            }
            tabbarEl.hidden = true;
          }
        }

        // Visible Synonym & Phonetic Expansion Banner
        if (synonymBannerEl) {
          var bannerTerms = [];
          var rawLow = rawQuery.toLowerCase();
          var pushTerm = function (t) {
            var clean = String(t || '').trim();
            if (!clean || clean.toLowerCase() === rawLow) return;
            if (!bannerTerms.some(function (x) { return x.toLowerCase() === clean.toLowerCase(); })) {
              bannerTerms.push(clean);
            }
          };
          for (var ei2 = 0; ei2 < expandedTerms.length; ei2++) pushTerm(expandedTerms[ei2]);
          if (!isExplicitVerseRef && scope === 'all') {
            var domSyns = collectQuerySynonyms(eng, rawQuery);
            for (var ds = 0; ds < domSyns.length; ds++) pushTerm(domSyns[ds]);
          }
          if (!bannerTerms.length && matchedSurahs.length && !/[\u0600-\u06FF]/.test(rawQuery) && !/^\d+$/.test(rawQuery)) {
            var topS = matchedSurahs[0];
            if (topS && topS.name_en && topS.name_en.toLowerCase().indexOf(rawLow) === -1) {
              pushTerm(topS.name_en);
              if (topS.name_ar) pushTerm(topS.name_ar);
            }
          }
          if (bannerTerms.length && grandTotal > 0) {
            var pillsHtml = bannerTerms.slice(0, 8).map(function (bt) {
              var isUrBt = /[پٹچڈڑژگںےھۃ]/.test(bt) || (/[\u0600-\u06FF]/.test(bt) && bannerTerms.some(function (x) { return !/[\u0600-\u06FF]/.test(x); }));
              var isArBt = !isUrBt && /[\u0600-\u06FF]/.test(bt);
              var cls = isUrBt ? ' is-ur' : (isArBt ? ' is-ar' : '');
              return '<button type="button" class="ae-syn-pill' + cls + '" data-search-q="' + AE.esc(bt) + '">' + AE.esc(bt) + '</button>';
            }).join('');
            synonymBannerEl.innerHTML =
              '<span class="ae-syn-banner-lbl' + urCls + '">' +
                '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:16px;">auto_awesome</span>' +
                '<span>' + AE.esc(AE.t('Related:', 'متعلقہ:')) + '</span>' +
              '</span>' +
              '<div class="ae-syn-pills">' + pillsHtml + '</div>';
            synonymBannerEl.hidden = false;
          } else {
            synonymBannerEl.hidden = true;
            synonymBannerEl.innerHTML = '';
          }
        }

        refreshSurahFilterDropdown();
        renderAyahList(false);
        applyCategoryFilter(desiredCat);
      }

      // --- Event Wiring ---
      if (inputEl) {
        inputEl.addEventListener('input', function () {
          if (inputEl.value.length > MAX_QUERY_LEN) {
            inputEl.value = inputEl.value.slice(0, MAX_QUERY_LEN);
          }
          var liveQ = inputEl.value.trim().slice(0, MAX_QUERY_LEN);
          if (fieldEl) fieldEl.classList.toggle('has-query', Boolean(liveQ));
          if (clearBtn) clearBtn.hidden = !liveQ;
          persistNavQuery(liveQ);
          clearTimeout(debounceTimer);
          debounceTimer = setTimeout(function () {
            performSearch();
          }, 150);
        });
        inputEl.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            clearTimeout(debounceTimer);
            performSearch();
          }
        });
      }

      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          clearTimeout(debounceTimer);
          state.activeCat = 'all';
          performSearch('');
          if (inputEl) inputEl.focus();
        });
      }

      if (micBtn && eng) {
        micBtn.addEventListener('click', function () {
          eng.startVoiceQuranSearch(micBtn);
        });
      }

      if (langCycleBtn && eng) {
        langCycleBtn.addEventListener('click', function () {
          var order = ['ar-SA', 'en-US', 'ur-PK'];
          var cur = eng.getVoiceLang();
          var next = order[(order.indexOf(cur) + 1) % order.length];
          eng.setVoiceLang(next);
          langCycleBtn.textContent = voiceShortMap[next] || 'عربي';
          langCycleBtn.classList.toggle('is-ur', next === 'ur-PK');
        });
      }

      if (showVoice && eng && typeof eng.setVoiceCallback === 'function') {
        eng.setVoiceCallback(function (bestQ, alts) {
          if (!mounted) return;
          state.activeCat = 'all';
          performSearch(bestQ, alts);
        });
      }

      container.querySelectorAll('#ae-scope-seg .ae-scope-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.scope = btn.getAttribute('data-scope') || 'all';
          container.querySelectorAll('#ae-scope-seg .ae-scope-btn').forEach(function (b) {
            var act = b === btn;
            b.classList.toggle('active', act);
            b.setAttribute('aria-pressed', act ? 'true' : 'false');
          });
          if (inputEl && inputEl.value.trim()) performSearch();
        });
      });

      container.querySelectorAll('#ae-sort-seg .ae-sort-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.sort = btn.getAttribute('data-sort') || 'relevance';
          container.querySelectorAll('#ae-sort-seg .ae-sort-btn').forEach(function (b) {
            var act = b === btn;
            b.classList.toggle('active', act);
            b.setAttribute('aria-pressed', act ? 'true' : 'false');
          });
          renderAyahList(false);
        });
      });

      if (surahFilterEl) {
        surahFilterEl.addEventListener('change', function () {
          state.surahFilter = surahFilterEl.value || 'all';
          renderAyahList(false);
        });
      }

      // Single delegated click handler inside Search container (removed on unmount to prevent duplicate listeners)
      function onContainerClick(e) {
        if (!mounted) return;
        var target = e.target;
        if (!target || !target.closest) return;

        var catBtn = target.closest('.ae-cat-tab[data-cat]');
        if (catBtn) {
          applyCategoryFilter(catBtn.getAttribute('data-cat'));
          return;
        }

        var delRec = target.closest('[data-del-recent]');
        if (delRec) {
          removeRecentSearch(delRec.getAttribute('data-del-recent'));
          renderRecentBox();
          return;
        }

        if (target.closest('#ae-recent-clear-all')) {
          clearRecentSearches();
          renderRecentBox();
          return;
        }

        if (target.closest('#ae-reset-scope-all')) {
          var allScopeBtn = container.querySelector('#ae-scope-seg [data-scope="all"]');
          if (allScopeBtn) allScopeBtn.click();
          return;
        }

        var qBtn = target.closest('[data-search-q]');
        if (qBtn) {
          state.activeCat = 'all';
          performSearch(qBtn.getAttribute('data-search-q') || '');
          return;
        }

        var expBtn = target.closest('[data-expand-sec]');
        if (expBtn) {
          var sec = expBtn.getAttribute('data-expand-sec');
          var extra = document.getElementById('ae-extra-' + sec);
          if (extra) {
            var opening = extra.hidden;
            extra.hidden = !opening;
            expBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
            expBtn.textContent = opening
              ? AE.t('Show less', 'کم دکھائیں')
              : AE.t('Show all', 'سب دکھائیں');
          }
          return;
        }

        if (target.closest('#ae-btn-load-more')) {
          renderAyahList(true);
          return;
        }

        var playBtn = target.closest('[data-play-vk]');
        if (playBtn) {
          var pVk = playBtn.getAttribute('data-play-vk');
          var pS = parseInt(playBtn.getAttribute('data-play-s'), 10);
          var pA = parseInt(playBtn.getAttribute('data-play-a'), 10);
          if (AE.audioState && AE.audioState.playing && activePlayVk === pVk) {
            if (typeof AE.stopQuranAudio === 'function') AE.stopQuranAudio(false);
            AE.stopAudio();
            activePlayVk = '';
          } else {
            activePlayVk = pVk;
            if (typeof AE.playSingleAyah === 'function') {
              AE.playSingleAyah(pS, pA);
              if (AE.audioState && AE.audioState.playing) activePlayVk = pVk;
            } else {
              var rawRec = (AE.state && AE.state.quran && AE.state.quran.reciter) || 'Alafasy_128kbps';
              var rec = /^[A-Za-z0-9_.-]+$/.test(String(rawRec)) ? String(rawRec) : 'Alafasy_128kbps';
              var url = 'https://everyayah.com/data/' + rec + '/' + String(pS).padStart(3, '0') + String(pA).padStart(3, '0') + '.mp3';
              AE.playAudio(url, AE.t('Surah ' + pS + ':' + pA, 'سورۃ ' + pS + ':' + pA));
              activePlayVk = pVk;
            }
          }
          syncPlayIcons();
          return;
        }

        var bmBtn = target.closest('[data-bm-vk]');
        if (bmBtn) {
          var bS = parseInt(bmBtn.getAttribute('data-bm-s'), 10);
          var bA = parseInt(bmBtn.getAttribute('data-bm-a'), 10);
          var bP = parseInt(bmBtn.getAttribute('data-bm-p'), 10) || 1;
          var card = bmBtn.closest('.ae-ayah-card');
          var arEl = card ? card.querySelector('.ae-ayah-ar-block') : null;
          var nowBm = toggleAyahBookmark(AE, bS, bA, bP, arEl ? arEl.textContent : '');
          bmBtn.classList.toggle('is-bookmarked', nowBm);
          bmBtn.setAttribute('aria-pressed', nowBm ? 'true' : 'false');
          var bmIco = bmBtn.querySelector('.material-symbols-rounded');
          if (bmIco) bmIco.textContent = nowBm ? 'star' : 'star_border';
          return;
        }

        var copyBtn = target.closest('[data-copy-vk]');
        if (copyBtn) {
          var cVk = copyBtn.getAttribute('data-copy-vk');
          var hitItem = state.filteredItems.find(function (x) { return x && x.v && x.v.vk === cVk; });
          if (hitItem && hitItem.v) {
            var vv = hitItem.v;
            var txt = [
              String(vv.ar || '').replace(/[\uE000-\uF8FF]/g, '').trim(),
              vv.ur || '',
              vv.en || '',
              '- ' + AE.t('Surah ', 'سورۃ ') + (vv.sn || vv.s) + ' (' + vv.vk + ')'
            ].filter(Boolean).join('\n');
            AE.copyText(txt, AE.t('Ayah ', 'آیت ') + vv.vk);
          }
          return;
        }

        var mushafBtn = target.closest('[data-open-mushaf-p]');
        if (mushafBtn) {
          var mP = parseInt(mushafBtn.getAttribute('data-open-mushaf-p'), 10) || 1;
          var mS = parseInt(mushafBtn.getAttribute('data-open-mushaf-s'), 10) || undefined;
          var mA = parseInt(mushafBtn.getAttribute('data-open-mushaf-a'), 10) || undefined;
          var navP = { page: mP };
          if (mS) navP.surah = mS;
          if (mA) navP.ayah = mA;
          releaseQueryHistoryForNav();
          AE.navigate('quran-mushaf', navP);
          return;
        }

        var openSurahBtn = target.closest('[data-open-surah]');
        if (openSurahBtn) {
          var oS = parseInt(openSurahBtn.getAttribute('data-open-surah'), 10) || 1;
          var oA = parseInt(openSurahBtn.getAttribute('data-open-ayah'), 10) || 1;
          releaseQueryHistoryForNav();
          if (fmVis('quran_reader')) {
            AE.navigate('quran-reader', { surah: oS, ayah: oA });
          } else if (fmVis('quran_mushaf')) {
            AE.navigate('quran-mushaf', { page: lookupMushaf15Page(oS, oA, 1), surah: oS, ayah: oA });
          }
          return;
        }

        var hrefBtn = target.closest('[data-open-href]');
        if (hrefBtn) {
          var href = String(hrefBtn.getAttribute('data-open-href') || '').trim();
          if (href) {
            try {
              var resolved = new URL(href, global.location.href);
              var isSafeScheme = resolved.protocol === 'http:' || resolved.protocol === 'https:';
              var isSameOrigin = resolved.origin === global.location.origin;
              var isSafeRel = /^\.\/noorani-qaida\/(?:#[A-Za-z0-9/_-]*)?$/.test(href);
              if (isSafeRel || (isSafeScheme && isSameOrigin)) {
                global.location.href = resolved.href;
              }
            } catch (_) {}
          }
          return;
        }

        var domBtn = target.closest('[data-domain-sec]');
        if (domBtn) {
          var secName = domBtn.getAttribute('data-domain-sec');
          var idx = parseInt(domBtn.getAttribute('data-domain-idx'), 10);
          var list = state.domains[secName];
          var item = Array.isArray(list) ? list[idx] : null;
          if (item && item.route) {
            releaseQueryHistoryForNav();
            AE.navigate(item.route, item.params || {});
          }
        }
      }
      container.addEventListener('click', onContainerClick);

      // Warm worker/index immediately and render initial state
      warmWorkerOrIndex(AE);
      renderRecentBox();
      if (initialQuery.trim()) {
        performSearch(initialQuery);
      }

      // Single-click auto-focus so user can start typing right away
      if (inputEl && !initialQuery.trim()) {
        setTimeout(function () {
          if (mounted && inputEl) {
            try { inputEl.focus(); } catch (_) {}
          }
        }, 25);
      }

      return function () {
        mounted = false;
        clearTimeout(debounceTimer);
        clearTimeout(recentSaveTimer);
        clearTimeout(coldLoadTimer);
        container.removeEventListener('click', onContainerClick);
        document.removeEventListener('ae:audio-change', onAudioChange);
        if (eng) {
          if (typeof eng.setVoiceCallback === 'function') eng.setVoiceCallback(null);
          if (typeof eng.stopVoiceSearch === 'function') eng.stopVoiceSearch(false);
        }
      };
    });
  }

  registerSearchModule();
})(typeof window !== 'undefined' ? window : globalThis);
