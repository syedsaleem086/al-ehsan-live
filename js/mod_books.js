/*!
 * Al-Ehsan - Hazrath Maulana Peer Zulfiqar Ahmad Naqshbandi (DB) Books Module
 * Registers views: 'books', 'books-reader'
 * Features:
 * - Launches 4 published books + staged "More Coming Soon" books
 * - Admin-controlled Most Popular spotlight shelf & ranked badges (live D1 sync via GET /api/books)
 * - In-app Digital Book Reader following DEEN rules: White & Sepia paper modes only,
 *   3-way script isolation, EN/UR/Bilingual stacked reading, zoom, lossless search highlight,
 *   chapter TOC, reading progress, bookmarks & optional PDF/official link bar.
 * Exposes: window.AEBooks
 */
(function (global) {
  'use strict';

  var CACHE_KEY = 'ae_books_cache_v1';
  var CACHE_TTL_MS = 10 * 60 * 1000;

  var memBooks = null;
  var memUpdatedAt = null;
  var memFetchedAt = 0;

  var CATEGORY_META = {
    all:      { en: 'All Books', ur: 'تمام کتب' },
    popular:  { en: 'Most Popular', ur: 'مقبول ترین' },
    tasawwuf: { en: 'Tasawwuf & Love', ur: 'تصوف و محبت' },
    seerah:   { en: 'Ishq-e-Rasool', ur: 'عشقِ رسول ﷺ' },
    sulook:   { en: 'Sulook & Ma\'mulat', ur: 'سلوک و معمولات' },
    islah:    { en: 'Islah & Haya', ur: 'اصلاح و حیا' },
    adaab:    { en: 'Adaab & Character', ur: 'آداب و اخلاق' },
    saved:    { en: 'Saved', ur: 'محفوظ' }
  };

  var ICONS = {
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5z"/><path d="M8 7.5h8M8 11.5h6"/>',
    star: '<polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.7 12 17.6 6.2 20.7 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/>',
    bookmark: '<path d="M6.5 4.5h11A1.5 1.5 0 0 1 19 6v15l-7-4.4L5 21V6a1.5 1.5 0 0 1 1.5-1.5z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>',
    external: '<path d="M14 4h6v6"/><path d="M10 14L20 4"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
    download: '<path d="M12 4v11"/><polyline points="7.5 11.5 12 16 16.5 11.5"/><path d="M4 19.5h16"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    chevL: '<polyline points="15 18 9 12 15 6"/>',
    chevR: '<polyline points="9 18 15 12 9 6"/>',
    crest: '<rect x="6" y="6" width="12" height="12" rx="1.2"/><rect x="6" y="6" width="12" height="12" rx="1.2" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="2"/>',
    sliders: '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
  };

  function getAE() { return global.AE || null; }
  function getFM() { return global.AEFeatures || null; }
  function isUr() {
    var AE = getAE();
    return Boolean(AE && typeof AE.isUr === 'function' && AE.isUr());
  }
  function t(en, ur) { return isUr() && ur ? ur : en; }
  function urCls() { return isUr() ? ' ae-ur' : ''; }
  function esc(s) {
    var AE = getAE();
    if (AE && typeof AE.esc === 'function') return AE.esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmVis(id) {
    var F = getFM();
    return !F || typeof F.isVisible !== 'function' ? true : F.isVisible(id);
  }
  function fmTitle(id, en, ur) {
    var F = getFM();
    return F && typeof F.getTitle === 'function' ? F.getTitle(id, en, ur) : t(en, ur);
  }
  function svgIco(name, size, filled) {
    var body = ICONS[name] || ICONS.book;
    var sz = size || 18;
    return '<svg viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" fill="' + (filled ? 'currentColor' : 'none') +
      '" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function isSafeBookUrl(raw) {
    if (typeof raw !== 'string') return '';
    var s = raw.trim();
    if (!s || /[\u0000-\u001F\u007F]/.test(s) || s.indexOf('//') === 0) return '';
    if (/^docs\/[a-zA-Z0-9._/-]+\.pdf$/i.test(s) && s.indexOf('..') === -1) return s;
    if (!/^https?:\/\//i.test(s)) return '';
    try {
      var u = new URL(s);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
      return u.href;
    } catch (_) {
      return '';
    }
  }

  function ensureBooksState() {
    var AE = getAE();
    if (!AE || !AE.state) {
      return {
        bookmarks: {},
        completedChapters: {},
        lastBookId: '',
        lastChapterIdx: 0,
        paper: 'white',
        mode: 'single',
        langMode: 'auto',
        zoom: 100
      };
    }
    if (!AE.state.books || typeof AE.state.books !== 'object') {
      AE.state.books = {};
    }
    var st = AE.state.books;
    if (!st.bookmarks || typeof st.bookmarks !== 'object') st.bookmarks = {};
    if (!st.completedChapters || typeof st.completedChapters !== 'object') st.completedChapters = {};
    if (st.paper !== 'white' && st.paper !== 'sepia') st.paper = 'white';
    if (st.mode !== 'single' && st.mode !== 'scroll') st.mode = 'single';
    if (st.langMode !== 'auto' && st.langMode !== 'en' && st.langMode !== 'ur' && st.langMode !== 'both') {
      st.langMode = 'auto';
    }
    var z = parseInt(st.zoom, 10);
    st.zoom = isNaN(z) ? 100 : Math.max(85, Math.min(150, z));
    return st;
  }

  function saveState() {
    var AE = getAE();
    if (AE && typeof AE.save === 'function') {
      try { AE.save(); } catch (_) {}
    }
  }

  function getSeedBooksMap() {
    var map = Object.create(null);
    var seed = (global.AE_BOOKS_CATALOG && Array.isArray(global.AE_BOOKS_CATALOG.books))
      ? global.AE_BOOKS_CATALOG.books
      : [];
    for (var i = 0; i < seed.length; i++) {
      if (seed[i] && seed[i].id) map[seed[i].id] = seed[i];
    }
    return { list: seed, byId: map };
  }

  function mergeWithSeed(remoteList) {
    var seedInfo = getSeedBooksMap();
    var source = Array.isArray(remoteList) && remoteList.length ? remoteList : seedInfo.list;
    var out = [];
    var seen = Object.create(null);
    for (var i = 0; i < source.length; i++) {
      var raw = source[i];
      if (!raw || typeof raw !== 'object' || !raw.id || seen[raw.id]) continue;
      seen[raw.id] = true;
      var base = seedInfo.byId[raw.id] || {};
      var merged = Object.assign({}, base, raw);
      if (!Array.isArray(merged.chapters) || !merged.chapters.length) {
        merged.chapters = Array.isArray(base.chapters) ? base.chapters.slice() : [];
      }
      if (!Array.isArray(merged.keyTakeawaysEn) || !merged.keyTakeawaysEn.length) {
        merged.keyTakeawaysEn = Array.isArray(base.keyTakeawaysEn) ? base.keyTakeawaysEn.slice() : [];
      }
      if (!Array.isArray(merged.keyTakeawaysUr) || !merged.keyTakeawaysUr.length) {
        merged.keyTakeawaysUr = Array.isArray(base.keyTakeawaysUr) ? base.keyTakeawaysUr.slice() : [];
      }
      merged.pdfUrlEn = isSafeBookUrl(merged.pdfUrlEn || '');
      merged.pdfUrlUr = isSafeBookUrl(merged.pdfUrlUr || '');
      merged.externalUrl = isSafeBookUrl(merged.externalUrl || '');
      merged.sortOrder = Number.isFinite(Number(merged.sortOrder)) ? Number(merged.sortOrder) : (i + 1);
      merged.popularOrder = Number.isFinite(Number(merged.popularOrder)) ? Number(merged.popularOrder) : (i + 1);
      merged.isPopular = Boolean(merged.isPopular);
      merged.status = (merged.status === 'coming_soon' || merged.status === 'hidden') ? merged.status : 'published';
      out.push(merged);
    }
    out.sort(function (a, b) {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return String(a.titleEn || '').localeCompare(String(b.titleEn || ''));
    });
    return out;
  }

  function readLocalCache() {
    try {
      if (!global.localStorage) return null;
      var raw = global.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.books) && parsed.books.length) {
        return {
          books: mergeWithSeed(parsed.books),
          updatedAt: parsed.updatedAt || null,
          fetchedAt: Number(parsed.fetchedAt) || 0
        };
      }
    } catch (_) {}
    return null;
  }

  function writeLocalCache(books, updatedAt) {
    try {
      if (!global.localStorage) return;
      global.localStorage.setItem(CACHE_KEY, JSON.stringify({
        books: books,
        updatedAt: updatedAt || null,
        fetchedAt: Date.now()
      }));
    } catch (_) {}
  }

  function getCachedOrSeedBooks() {
    if (memBooks && memBooks.length) {
      return { books: memBooks.slice(), source: 'memory', updatedAt: memUpdatedAt };
    }
    var cached = readLocalCache();
    if (cached && cached.books.length) {
      memBooks = cached.books.slice();
      memUpdatedAt = cached.updatedAt;
      memFetchedAt = cached.fetchedAt;
      return { books: cached.books.slice(), source: 'cache', updatedAt: cached.updatedAt };
    }
    var seeded = mergeWithSeed(null);
    return { books: seeded, source: 'seed', updatedAt: null };
  }

  function fetchBooksFromApi() {
    var apiPromise;
    if (global.AEAuth && typeof global.AEAuth.apiFetch === 'function') {
      apiPromise = global.AEAuth.apiFetch('/api/books', {
        method: 'GET',
        skipLockout: true,
        timeoutMs: 5000
      }).then(function (res) {
        return res && res.ok && res.data ? res.data : null;
      });
    } else if (typeof global.fetch === 'function' && (!global.location || global.location.protocol !== 'file:')) {
      apiPromise = global.fetch('/api/books', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'same-origin'
      }).then(function (res) {
        return res && res.ok ? res.json().catch(function () { return null; }) : null;
      });
    } else {
      return Promise.resolve(null);
    }

    return apiPromise.then(function (payload) {
      if (!payload || !Array.isArray(payload.books) || !payload.books.length) return null;
      var merged = mergeWithSeed(payload.books);
      memBooks = merged.slice();
      memUpdatedAt = payload.updatedAt || null;
      memFetchedAt = Date.now();
      writeLocalCache(payload.books, memUpdatedAt);
      return { books: merged, updatedAt: memUpdatedAt };
    }).catch(function () {
      return null;
    });
  }

  function getBooks(opts) {
    var force = Boolean(opts && opts.force);
    var current = getCachedOrSeedBooks();
    if (!force && memBooks && (Date.now() - memFetchedAt) < CACHE_TTL_MS) {
      return Promise.resolve({ books: memBooks.slice(), source: 'memory', updatedAt: memUpdatedAt });
    }
    return fetchBooksFromApi().then(function (live) {
      if (live && live.books && live.books.length) {
        return { books: live.books, source: 'live', updatedAt: live.updatedAt };
      }
      return current;
    });
  }

  function getPublishedBooks(list) {
    return (list || []).filter(function (b) { return b && b.status === 'published'; });
  }

  function getPopularBooks(list) {
    return getPublishedBooks(list)
      .filter(function (b) { return b.isPopular; })
      .sort(function (a, b) {
        if (a.popularOrder !== b.popularOrder) return a.popularOrder - b.popularOrder;
        return a.sortOrder - b.sortOrder;
      });
  }

  function getComingSoonBooks(list) {
    return (list || []).filter(function (b) { return b && b.status === 'coming_soon'; });
  }

  function getBookProgress(book) {
    var st = ensureBooksState();
    var chs = Array.isArray(book && book.chapters) ? book.chapters : [];
    var total = chs.length;
    if (!total) return { done: 0, total: 0, pct: 0 };
    var map = st.completedChapters[book.id] || {};
    var done = 0;
    for (var i = 0; i < chs.length; i++) {
      if (map[chs[i].id]) done++;
    }
    return { done: done, total: total, pct: Math.round((done / total) * 100) };
  }

  function isBookSaved(bookId) {
    var st = ensureBooksState();
    return Boolean(st.bookmarks[bookId]);
  }

  function toggleBookSaved(bookId) {
    var st = ensureBooksState();
    if (st.bookmarks[bookId]) {
      delete st.bookmarks[bookId];
      saveState();
      return false;
    }
    st.bookmarks[bookId] = { savedAt: Date.now() };
    saveState();
    return true;
  }

  function canManageBooksClient() {
    var auth = global.AEAuth;
    if (!auth) return false;
    if (typeof auth.isSuperAdmin === 'function' && auth.isSuperAdmin()) return true;
    if (typeof auth.hasPermission === 'function') {
      return Boolean(
        auth.hasPermission('AlEhsan::books_manage') ||
        auth.hasPermission('AlEhsan::services_manage') ||
        auth.hasPermission('AlEhsan::bayanaat_manage')
      );
    }
    return false;
  }

  function normSearchText(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ىي]/g, 'ی')
      .replace(/ك/g, 'ک')
      .toLowerCase()
      .trim();
  }

  function bookMatchesQuery(book, qNorm) {
    if (!qNorm) return true;
    var parts = [
      book.titleEn, book.titleUr, book.subtitleEn, book.subtitleUr,
      book.summaryEn, book.summaryUr, book.authorEn, book.authorUr, book.category
    ];
    if (Array.isArray(book.chapters)) {
      for (var i = 0; i < book.chapters.length; i++) {
        parts.push(book.chapters[i].titleEn, book.chapters[i].titleUr, book.chapters[i].summaryEn, book.chapters[i].summaryUr);
      }
    }
    return normSearchText(parts.join(' ')).indexOf(qNorm) !== -1;
  }

  function renderCoverHtml(book, isLarge) {
    var coverKey = book.coverStyle || 'emerald-gold';
    var urTitle = book.titleUr || book.titleEn || '';
    return (
      '<div class="ae-bk-cover' + (isLarge ? ' is-lg' : '') + '" data-cover="' + esc(coverKey) + '" aria-hidden="true">' +
        '<span class="ae-bk-cover-crest">' + svgIco('crest', 18) + '</span>' +
        '<span class="ae-bk-cover-ur" lang="ur" dir="rtl">' + esc(urTitle) + '</span>' +
        '<span class="ae-bk-cover-author">Peer Zulfiqar</span>' +
      '</div>'
    );
  }

  function openComingSoonSheet(book) {
    var AE = getAE();
    if (!AE || typeof AE.openSheet !== 'function') return;
    var uCls = urCls();
    var chs = Array.isArray(book.chapters) ? book.chapters : [];
    var html =
      '<div style="display:flex;flex-direction:column;gap:14px;padding:4px 2px;">' +
        '<div style="display:flex;gap:14px;align-items:flex-start;">' +
          renderCoverHtml(book, false) +
          '<div style="min-width:0;flex:1;">' +
            '<span class="ae-bk-soon-pill' + uCls + '">' + esc(t('Coming Soon', 'جلد دستیاب')) + '</span>' +
            '<h3 style="margin:6px 0 4px;font-size:1.08rem;" class="' + uCls.trim() + '">' + esc(t(book.titleEn, book.titleUr)) + '</h3>' +
            '<p style="margin:0;font-size:0.84rem;color:var(--text-muted);line-height:1.55;" class="' + uCls.trim() + '">' + esc(t(book.summaryEn, book.summaryUr)) + '</p>' +
          '</div>' +
        '</div>' +
        (chs.length
          ? '<div style="padding:12px 14px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);">' +
              '<div style="font-weight:700;font-size:0.84rem;margin-bottom:8px;color:var(--accent);" class="' + uCls.trim() + '">' + esc(t('Prepared Chapters (' + chs.length + ')', 'تیار شدہ ابواب (' + chs.length + ')')) + '</div>' +
              '<ol style="margin:0;padding-inline-start:20px;display:flex;flex-direction:column;gap:5px;">' +
                chs.map(function (c) {
                  return '<li style="font-size:0.86rem;line-height:1.55;" class="' + uCls.trim() + '">' + esc(t(c.titleEn, c.titleUr)) + '</li>';
                }).join('') +
              '</ol>' +
            '</div>'
          : '') +
        '<p style="margin:0;font-size:0.82rem;color:var(--text-muted);line-height:1.55;" class="' + uCls.trim() + '">' +
          esc(t(
            'This volume is prepared in the Al-Ehsan library and can be published anytime by Khanqah administration.',
            'یہ کتاب الاحسان لائبریری میں تیار ہے اور خانقاہ انتظامیہ کی جانب سے کسی بھی وقت شائع کی جا سکتی ہے۔'
          )) +
        '</p>' +
        (book.externalUrl
          ? '<a class="ae-bk-btn is-primary' + uCls + '" href="' + esc(book.externalUrl) + '" target="_blank" rel="noopener noreferrer">' +
              svgIco('external', 15) + '<span>' + esc(t('Visit Official Portal', 'آفیشل ویب سائٹ دیکھیں')) + '</span>' +
            '</a>'
          : '') +
      '</div>';
    AE.openSheet(t(book.titleEn, book.titleUr), html);
  }

  /* ========================================================================
     VIEW 1: BOOKS HUB ('books')
     ======================================================================== */
  function renderBooksHub(root, params) {
    var AE = getAE();
    if (AE && typeof AE.setTopbar === 'function') {
      AE.setTopbar({
        title: fmTitle('books', 'Books', 'کتبِ حضرت'),
        productKey: 'books',
        showSearch: true
      });
    }

    var state = getCachedOrSeedBooks();
    var activeFilter = (params && params.filter && CATEGORY_META[params.filter]) ? params.filter : 'all';
    var searchQuery = '';
    var loading = false;
    var destroyed = false;

    function paint() {
      if (destroyed || !root) return;
      var uCls = urCls();
      var allBooks = state.books || [];
      var published = getPublishedBooks(allBooks);
      var popular = getPopularBooks(allBooks);
      var comingSoon = getComingSoonBooks(allBooks);
      var st = ensureBooksState();

      // Resume banner target
      var resumeBook = null;
      if (st.lastBookId) {
        for (var r = 0; r < published.length; r++) {
          if (published[r].id === st.lastBookId) {
            resumeBook = published[r];
            break;
          }
        }
      }

      // Build available category chips dynamically
      var catsPresent = Object.create(null);
      for (var ci = 0; ci < published.length; ci++) {
        catsPresent[published[ci].category] = true;
      }
      var chipKeys = ['all'];
      if (popular.length) chipKeys.push('popular');
      ['tasawwuf', 'seerah', 'sulook', 'islah', 'adaab'].forEach(function (ck) {
        if (catsPresent[ck]) chipKeys.push(ck);
      });
      if (fmVis('books_bookmarks')) chipKeys.push('saved');
      if (chipKeys.indexOf(activeFilter) === -1) activeFilter = 'all';

      var qNorm = normSearchText(searchQuery);
      var filteredPublished = published.filter(function (b) {
        if (activeFilter === 'popular' && !b.isPopular) return false;
        if (activeFilter === 'saved' && !isBookSaved(b.id)) return false;
        if (activeFilter !== 'all' && activeFilter !== 'popular' && activeFilter !== 'saved' && b.category !== activeFilter) {
          return false;
        }
        return bookMatchesQuery(b, qNorm);
      });

      if (activeFilter === 'popular') {
        filteredPublished.sort(function (a, b) {
          if (a.popularOrder !== b.popularOrder) return a.popularOrder - b.popularOrder;
          return a.sortOrder - b.sortOrder;
        });
      }

      var showPopularShelf = fmVis('books_popular') && popular.length > 0 && activeFilter === 'all' && !qNorm;
      var showLibraryGrid = fmVis('books_library');
      var showComingSoon = fmVis('books_coming_soon') && comingSoon.length > 0 && activeFilter === 'all';
      var filteredSoon = qNorm ? comingSoon.filter(function (b) { return bookMatchesQuery(b, qNorm); }) : comingSoon;
      var isAdmin = canManageBooksClient();

      var popularRankMap = Object.create(null);
      for (var pi = 0; pi < popular.length; pi++) {
        popularRankMap[popular[pi].id] = pi + 1;
      }

      var resumeChapterNum = (Number(st.lastChapterIdx) || 0) + 1;

      root.innerHTML =
        '<div class="ae-bk-wrap">' +
          '<section class="ae-bk-hero">' +
            '<div class="ae-bk-hero-row">' +
              '<div class="ae-bk-hero-copy">' +
                '<div class="ae-bk-kicker' + uCls + '">' + esc(t('Hazrath Maulana Peer Zulfiqar Ahmad Naqshbandi (DB)', 'حضرت مولانا پیر ذوالفقار احمد نقشبندی دامت برکاتہم')) + '</div>' +
                '<h1 class="' + uCls.trim() + '">' + esc(fmTitle('books', 'Books', 'کتبِ حضرت')) + '</h1>' +
                '<p class="' + uCls.trim() + '">' + esc(t(
                  'Read authentic books of Hazrath Peer Zulfiqar Ahmad Naqshbandi (DB) in White or Sepia digital reader, with bilingual chapters and more volumes launching regularly.',
                  'حضرت پیر ذوالفقار احمد نقشبندی دامت برکاتہم کی مستند کتب سفید اور سیپیا ڈیجیٹل ریڈر میں دو لسانی ابواب کے ساتھ مطالعہ کریں۔ مزید کتب بتدریج شامل کی جا رہی ہیں۔'
                )) + '</p>' +
              '</div>' +
              '<div class="ae-bk-hero-actions">' +
                (isAdmin
                  ? '<button type="button" class="ae-bk-hero-btn is-gold' + uCls + '" id="ae-bk-open-admin">' +
                      svgIco('sliders', 15) + '<span>' + esc(t('Manage Popular', 'مقبول کتب کنٹرول')) + '</span>' +
                    '</button>'
                  : '') +
                '<button type="button" class="ae-bk-hero-btn' + uCls + '" id="ae-bk-refresh"' + (loading ? ' disabled' : '') + '>' +
                  svgIco('refresh', 15) + '<span>' + esc(loading ? t('Updating...', 'تازہ ہو رہا ہے...') : t('Refresh', 'تازہ کریں')) + '</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="ae-bk-hero-stats">' +
              '<span class="ae-bk-stat-pill' + uCls + '">' + svgIco('book', 14) + '<span>' + esc(t(published.length + ' Launched Now', published.length + ' کتب دستیاب')) + '</span></span>' +
              (popular.length
                ? '<span class="ae-bk-stat-pill' + uCls + '">' + svgIco('star', 14, true) + '<span>' + esc(t(popular.length + ' Most Popular', popular.length + ' مقبول ترین')) + '</span></span>'
                : '') +
              (comingSoon.length
                ? '<span class="ae-bk-stat-pill' + uCls + '">' + svgIco('clock', 14) + '<span>' + esc(t(comingSoon.length + '+ More Coming Soon', comingSoon.length + '+ مزید جلد دستیاب')) + '</span></span>'
                : '') +
            '</div>' +
          '</section>' +

          (resumeBook && fmVis('books_bookmarks')
            ? '<section class="ae-bk-resume" aria-label="' + esc(t('Continue Reading', 'مطالعہ جاری رکھیں')) + '">' +
                '<div class="ae-bk-resume-info">' +
                  '<span class="ae-bk-resume-ico" aria-hidden="true">' + svgIco('book', 20) + '</span>' +
                  '<div class="ae-bk-resume-copy">' +
                    '<span class="ae-bk-resume-lbl' + uCls + '">' + esc(t('Continue Reading', 'مطالعہ جاری رکھیں')) + '</span>' +
                    '<span class="ae-bk-resume-title' + uCls + '">' + esc(t(resumeBook.titleEn, resumeBook.titleUr)) + '</span>' +
                    '<span class="ae-bk-resume-sub' + uCls + '">' + esc(t('Chapter ' + resumeChapterNum, 'باب ' + resumeChapterNum)) + '</span>' +
                  '</div>' +
                '</div>' +
                '<button type="button" class="ae-bk-btn is-primary' + uCls + '" data-bk-open="' + esc(resumeBook.id) + '" data-bk-ch="' + esc(String(st.lastChapterIdx || 0)) + '">' +
                  esc(t('Resume Book', 'مطالعہ جاری رکھیں')) +
                '</button>' +
              '</section>'
            : '') +

          (showPopularShelf
            ? '<section class="ae-bk-popular-sec" data-books-popular="1" aria-label="' + esc(fmTitle('books_popular', 'Most Popular Books', 'مقبول ترین کتب')) + '">' +
                '<div class="ae-bk-sec-head">' +
                  '<div>' +
                    '<div class="ae-bk-sec-title-wrap">' +
                      '<span class="ae-bk-sec-ico" aria-hidden="true">' + svgIco('star', 19, true) + '</span>' +
                      '<h2 class="ae-bk-sec-title' + uCls + '">' + esc(fmTitle('books_popular', 'Most Popular Books', 'مقبول ترین کتب')) + '</h2>' +
                    '</div>' +
                    '<p class="ae-bk-sec-sub' + uCls + '">' + esc(t('Recommended & featured books curated by Khanqah administration', 'خانقاہ انتظامیہ کی منتخب اور مقبول ترین کتب')) + '</p>' +
                  '</div>' +
                '</div>' +
                '<div class="ae-bk-popular-grid">' +
                  popular.map(function (b, idx) {
                    var prog = getBookProgress(b);
                    var tagText = t(b.popularTagEn || 'Most Popular', b.popularTagUr || 'مقبول ترین');
                    return (
                      '<article class="ae-bk-pop-card" data-pop-book-id="' + esc(b.id) + '">' +
                        '<div class="ae-bk-pop-top">' +
                          renderCoverHtml(b, false) +
                          '<div class="ae-bk-card-meta">' +
                            '<span class="ae-bk-rank-badge' + uCls + '">' +
                              svgIco('star', 12, true) +
                              '<span>#' + (idx + 1) + ' ' + esc(tagText) + '</span>' +
                            '</span>' +
                            '<h3 class="ae-bk-card-title' + uCls + '">' + esc(t(b.titleEn, b.titleUr)) + '</h3>' +
                            '<p class="ae-bk-card-sub' + uCls + '">' + esc(t(b.subtitleEn, b.subtitleUr)) + '</p>' +
                          '</div>' +
                        '</div>' +
                        '<div class="ae-bk-card-foot" style="padding-top:8px;">' +
                          '<span class="ae-bk-specs' + uCls + '">' +
                            esc(t((b.chapters ? b.chapters.length : 0) + ' Chapters', (b.chapters ? b.chapters.length : 0) + ' ابواب')) +
                            (prog.done > 0 ? ' · ' + prog.pct + '%' : '') +
                          '</span>' +
                          '<button type="button" class="ae-bk-btn is-primary' + uCls + '" data-bk-open="' + esc(b.id) + '">' +
                            esc(t('Read Now', 'مطالعہ کریں')) +
                          '</button>' +
                        '</div>' +
                      '</article>'
                    );
                  }).join('') +
                '</div>' +
              '</section>'
            : '') +

          (showLibraryGrid
            ? '<section style="display:flex;flex-direction:column;gap:12px;" aria-label="' + esc(fmTitle('books_library', 'Launched Books', 'شائع شدہ کتب')) + '">' +
                '<div class="ae-bk-sec-head">' +
                  '<div>' +
                    '<div class="ae-bk-sec-title-wrap">' +
                      '<span class="ae-bk-sec-ico" aria-hidden="true">' + svgIco('book', 19) + '</span>' +
                      '<h2 class="ae-bk-sec-title' + uCls + '">' + esc(fmTitle('books_library', 'Library Collection', 'کتبِ حضرت لائبریری')) + '</h2>' +
                    '</div>' +
                    '<p class="ae-bk-sec-sub' + uCls + '">' + esc(t(
                      filteredPublished.length + ' of ' + published.length + ' launched books shown',
                      published.length + ' میں سے ' + filteredPublished.length + ' شائع شدہ کتب'
                    )) + '</p>' +
                  '</div>' +
                '</div>' +

                '<div class="ae-bk-controls">' +
                  '<div class="ae-bk-search-box">' +
                    '<span style="color:var(--text-muted);display:inline-flex;" aria-hidden="true">' + svgIco('search', 18) + '</span>' +
                    '<input type="search" id="ae-bk-search" class="ae-bk-search-input' + uCls + '" value="' + esc(searchQuery) + '" placeholder="' + esc(t('Search books, topics, or chapters...', 'کتب، موضوعات یا ابواب تلاش کریں...')) + '" aria-label="' + esc(t('Search books', 'کتب تلاش کریں')) + '">' +
                  '</div>' +
                  '<div class="ae-bk-chips" role="group" aria-label="' + esc(t('Filter books', 'کتب فلٹر')) + '">' +
                    chipKeys.map(function (ck) {
                      var meta = CATEGORY_META[ck] || { en: ck, ur: ck };
                      var isAct = ck === activeFilter;
                      return (
                        '<button type="button" class="ae-bk-chip' + (isAct ? ' is-active' : '') + uCls + '" data-bk-filter="' + esc(ck) + '" aria-pressed="' + (isAct ? 'true' : 'false') + '">' +
                          esc(t(meta.en, meta.ur)) +
                        '</button>'
                      );
                    }).join('') +
                  '</div>' +
                '</div>' +

                (filteredPublished.length
                  ? '<div class="ae-bk-grid">' +
                      filteredPublished.map(function (b) {
                        var prog = getBookProgress(b);
                        var saved = isBookSaved(b.id);
                        var popRank = popularRankMap[b.id] || 0;
                        var catMeta = CATEGORY_META[b.category] || { en: b.category, ur: b.category };
                        var pdfHref = isUr() ? (b.pdfUrlUr || b.pdfUrlEn) : (b.pdfUrlEn || b.pdfUrlUr);
                        var linkHref = pdfHref || b.externalUrl;
                        var linkLabel = pdfHref ? t('PDF', 'پی ڈی ایف') : t('Official Site', 'آفیشل لنک');
                        return (
                          '<article class="ae-bk-card" data-book-id="' + esc(b.id) + '">' +
                            '<div class="ae-bk-card-top">' +
                              renderCoverHtml(b, true) +
                              '<div class="ae-bk-card-meta">' +
                                '<div class="ae-bk-badges">' +
                                  (popRank
                                    ? '<span class="ae-bk-rank-badge' + uCls + '">' + svgIco('star', 11, true) + '<span>#' + popRank + ' ' + esc(t(b.popularTagEn || 'Most Popular', b.popularTagUr || 'مقبول ترین')) + '</span></span>'
                                    : '') +
                                  '<span class="ae-bk-cat-pill' + uCls + '">' + esc(t(catMeta.en, catMeta.ur)) + '</span>' +
                                '</div>' +
                                '<h3 class="ae-bk-card-title' + uCls + '">' + esc(t(b.titleEn, b.titleUr)) + '</h3>' +
                                '<p class="ae-bk-card-sub' + uCls + '">' + esc(t(b.subtitleEn, b.subtitleUr)) + '</p>' +
                                '<div class="ae-bk-specs' + uCls + '">' +
                                  '<span>' + esc(t((b.chapters ? b.chapters.length : 0) + ' Chapters', (b.chapters ? b.chapters.length : 0) + ' ابواب')) + '</span>' +
                                  (b.pagesApprox ? '<span>' + esc(t('~' + b.pagesApprox + ' pages', 'تقریباً ' + b.pagesApprox + ' صفحات')) + '</span>' : '') +
                                  (b.readMins ? '<span>' + esc(t(b.readMins + ' min guide', b.readMins + ' منٹ مطالعہ')) + '</span>' : '') +
                                '</div>' +
                              '</div>' +
                            '</div>' +
                            '<p class="ae-bk-card-desc' + uCls + '">' + esc(t(b.summaryEn, b.summaryUr)) + '</p>' +
                            (prog.total > 0 && prog.done > 0
                              ? '<div style="display:flex;flex-direction:column;gap:4px;">' +
                                  '<div class="ae-bk-specs' + uCls + '"><span>' + esc(t('Progress: ' + prog.done + '/' + prog.total + ' chapters (' + prog.pct + '%)', 'پیشرفت: ' + prog.done + '/' + prog.total + ' ابواب (' + prog.pct + '%)')) + '</span></div>' +
                                  '<div class="ae-bk-prog-track"><div class="ae-bk-prog-fill" style="width:' + prog.pct + '%;"></div></div>' +
                                '</div>'
                              : '') +
                            '<div class="ae-bk-card-foot">' +
                              '<div class="ae-bk-btn-row">' +
                                '<button type="button" class="ae-bk-btn is-primary' + uCls + '" data-bk-open="' + esc(b.id) + '">' +
                                  svgIco('book', 15) + '<span>' + esc(t('Read Book', 'کتاب پڑھیں')) + '</span>' +
                                '</button>' +
                                (linkHref
                                  ? '<a class="ae-bk-btn' + uCls + '" href="' + esc(linkHref) + '" target="_blank" rel="noopener noreferrer">' +
                                      svgIco(pdfHref ? 'download' : 'external', 15) + '<span>' + esc(linkLabel) + '</span>' +
                                    '</a>'
                                  : '') +
                              '</div>' +
                              (fmVis('books_bookmarks')
                                ? '<button type="button" class="ae-bk-btn is-icon' + (saved ? ' is-bookmarked' : '') + '" data-bk-save="' + esc(b.id) + '" aria-pressed="' + (saved ? 'true' : 'false') + '" aria-label="' + esc(saved ? t('Remove bookmark', 'نشانی ہٹائیں') : t('Save book', 'کتاب محفوظ کریں')) + '">' +
                                    svgIco('bookmark', 17, saved) +
                                  '</button>'
                                : '') +
                            '</div>' +
                          '</article>'
                        );
                      }).join('') +
                    '</div>'
                  : '<div class="ae-bk-empty' + uCls + '">' +
                      esc(activeFilter === 'saved'
                        ? t('No saved books yet. Tap the bookmark icon on any book to save it here.', 'ابھی کوئی کتاب محفوظ نہیں کی گئی۔ کسی بھی کتاب پر بک مارک آئیکن دبائیں۔')
                        : t('No matching books found. Try clearing your filter or search.', 'کوئی کتاب نہیں ملی۔ فلٹر یا تلاش تبدیل کر کے دوبارہ دیکھیں۔')) +
                    '</div>') +
              '</section>'
            : '') +

          (showComingSoon && filteredSoon.length
            ? '<section class="ae-bk-soon-sec" data-books-coming-soon="1" aria-label="' + esc(fmTitle('books_coming_soon', 'More Books Coming Soon', 'مزید آنے والی کتب')) + '">' +
                '<div class="ae-bk-sec-head">' +
                  '<div>' +
                    '<div class="ae-bk-sec-title-wrap">' +
                      '<span class="ae-bk-sec-ico" aria-hidden="true">' + svgIco('clock', 19) + '</span>' +
                      '<h2 class="ae-bk-sec-title' + uCls + '">' + esc(fmTitle('books_coming_soon', 'More Books Available Soon', 'مزید کتب جلد دستیاب ہوں گی')) + '</h2>' +
                    '</div>' +
                    '<p class="ae-bk-sec-sub' + uCls + '">' + esc(t(
                      'Launching with 4 essential books now. Many more works of Hazrath Peer Zulfiqar DB are staged and ready to launch.',
                      'ابھی ۴ بنیادی کتب شائع کی گئی ہیں۔ حضرت پیر ذوالفقار دامت برکاتہم کی مزید کتب تیار ہیں اور جلد شائع کی جائیں گی۔'
                    )) + '</p>' +
                  '</div>' +
                '</div>' +
                '<div class="ae-bk-soon-grid">' +
                  filteredSoon.map(function (b) {
                    return (
                      '<article class="ae-bk-card is-coming-soon" data-soon-book-id="' + esc(b.id) + '">' +
                        '<div class="ae-bk-card-top">' +
                          renderCoverHtml(b, false) +
                          '<div class="ae-bk-card-meta">' +
                            '<span class="ae-bk-soon-pill' + uCls + '">' + esc(t('Coming Soon', 'جلد دستیاب')) + '</span>' +
                            '<h3 class="ae-bk-card-title' + uCls + '">' + esc(t(b.titleEn, b.titleUr)) + '</h3>' +
                            '<p class="ae-bk-card-sub' + uCls + '">' + esc(t(b.subtitleEn, b.subtitleUr)) + '</p>' +
                          '</div>' +
                        '</div>' +
                        '<div class="ae-bk-card-foot" style="padding-top:8px;">' +
                          '<span class="ae-bk-specs' + uCls + '">' + esc(t((b.chapters ? b.chapters.length : 0) + ' chapters prepared', (b.chapters ? b.chapters.length : 0) + ' ابواب تیار')) + '</span>' +
                          '<button type="button" class="ae-bk-btn' + uCls + '" data-bk-preview="' + esc(b.id) + '">' +
                            esc(t('Preview', 'تعارف دیکھیں')) +
                          '</button>' +
                        '</div>' +
                      '</article>'
                    );
                  }).join('') +
                '</div>' +
              '</section>'
            : '') +
        '</div>';

      // Bind hub events scoped to root
      var searchEl = root.querySelector('#ae-bk-search');
      if (searchEl) {
        searchEl.addEventListener('input', function () {
          searchQuery = searchEl.value || '';
          var pos = searchEl.selectionStart || searchQuery.length;
          paint();
          var nextInp = root.querySelector('#ae-bk-search');
          if (nextInp) {
            nextInp.focus();
            try { nextInp.setSelectionRange(pos, pos); } catch (_) {}
          }
        });
      }

      root.querySelectorAll('[data-bk-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeFilter = btn.getAttribute('data-bk-filter') || 'all';
          paint();
        });
      });

      root.querySelectorAll('[data-bk-open]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var bid = btn.getAttribute('data-bk-open');
          var ch = parseInt(btn.getAttribute('data-bk-ch') || '0', 10) || 0;
          if (AE && typeof AE.navigate === 'function') {
            AE.navigate('books-reader', { bookId: bid, chapterIdx: ch });
          }
        });
      });

      root.querySelectorAll('[data-bk-save]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var bid = btn.getAttribute('data-bk-save');
          var nowSaved = toggleBookSaved(bid);
          paint();
          if (AE && typeof AE.toast === 'function') {
            AE.toast(nowSaved ? t('Book saved to bookmarks.', 'کتاب محفوظ کر لی گئی۔') : t('Removed from bookmarks.', 'نشانی ہٹا دی گئی۔'));
          }
        });
      });

      root.querySelectorAll('[data-bk-preview]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var bid = btn.getAttribute('data-bk-preview');
          for (var i = 0; i < comingSoon.length; i++) {
            if (comingSoon[i].id === bid) {
              openComingSoonSheet(comingSoon[i]);
              break;
            }
          }
        });
      });

      var adminBtn = root.querySelector('#ae-bk-open-admin');
      if (adminBtn) {
        adminBtn.addEventListener('click', function () {
          if (AE && typeof AE.navigate === 'function') {
            AE.navigate('admin', { tab: 'books' });
          }
        });
      }

      var refBtn = root.querySelector('#ae-bk-refresh');
      if (refBtn) {
        refBtn.addEventListener('click', function () {
          if (loading) return;
          loading = true;
          paint();
          getBooks({ force: true }).then(function (res) {
            loading = false;
            if (res && Array.isArray(res.books) && res.books.length) {
              state = res;
            }
            paint();
            if (AE && typeof AE.toast === 'function') {
              AE.toast(res && res.source === 'live'
                ? t('Books library synced.', 'کتب لائبریری تازہ ہو گئی۔')
                : t('Showing saved offline library.', 'آف لائن محفوظ کتب دکھائی جا رہی ہیں۔'));
            }
          });
        });
      }
    }

    paint();

    // Non-blocking background sync from /api/books
    getBooks({ force: false }).then(function (res) {
      if (destroyed) return;
      if (res && Array.isArray(res.books) && res.books.length && res.source === 'live') {
        state = res;
        paint();
      }
    });

    return function cleanupBooksHub() {
      destroyed = true;
    };
  }

  /* ========================================================================
     LOSSLESS IN-BOOK SEARCH HIGHLIGHT (DEEN Digital Book Reader Standard)
     ======================================================================== */
  function clearDomHighlights(container) {
    if (!container) return;
    container.querySelectorAll('mark.ae-bk-hl').forEach(function (m) {
      var p = m.parentNode;
      if (!p) return;
      p.replaceChild(document.createTextNode(m.textContent || ''), m);
      p.normalize();
    });
  }

  function applyDomHighlights(container, rawQuery) {
    clearDomHighlights(container);
    var q = String(rawQuery || '').trim();
    if (!container || q.length < 2 || !document.createTreeWalker) return 0;
    var qNorm = normSearchText(q);
    if (!qNorm) return 0;

    var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node || !node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = node.parentElement;
        if (!p || p.closest('script, style, button, input, mark.ae-bk-hl')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    var n;
    while ((n = walker.nextNode())) nodes.push(n);

    var hits = 0;
    var escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var directRx = new RegExp(escaped, 'gi');

    for (var ni = 0; ni < nodes.length; ni++) {
      var textNode = nodes[ni];
      var val = textNode.nodeValue || '';
      if (normSearchText(val).indexOf(qNorm) === -1) continue;

      var ranges = [];
      directRx.lastIndex = 0;
      var m;
      while ((m = directRx.exec(val)) !== null) {
        if (!m[0].length) break;
        ranges.push({ start: m.index, end: m.index + m[0].length });
      }
      if (!ranges.length) {
        var cleanChars = [];
        var idxMap = [];
        for (var i = 0; i < val.length; i++) {
          var ch = val[i];
          if (/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/.test(ch)) continue;
          cleanChars.push(normSearchText(ch));
          idxMap.push(i);
        }
        var joined = cleanChars.join('');
        var pos = 0;
        while ((pos = joined.indexOf(qNorm, pos)) !== -1) {
          var sOrig = idxMap[pos];
          var eClean = Math.min(idxMap.length - 1, pos + qNorm.length - 1);
          var eOrig = idxMap[eClean] + 1;
          while (eOrig < val.length && /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/.test(val[eOrig])) eOrig++;
          ranges.push({ start: sOrig, end: eOrig });
          pos += qNorm.length;
        }
      }
      if (!ranges.length) continue;
      var frag = document.createDocumentFragment();
      var cursor = 0;
      for (var ri = 0; ri < ranges.length; ri++) {
        if (ranges[ri].start > cursor) {
          frag.appendChild(document.createTextNode(val.slice(cursor, ranges[ri].start)));
        }
        var mark = document.createElement('mark');
        mark.className = 'ae-bk-hl';
        mark.textContent = val.slice(ranges[ri].start, ranges[ri].end);
        frag.appendChild(mark);
        cursor = ranges[ri].end;
        hits++;
      }
      if (cursor < val.length) {
        frag.appendChild(document.createTextNode(val.slice(cursor)));
      }
      if (textNode.parentNode) textNode.parentNode.replaceChild(frag, textNode);
    }
    return hits;
  }

  /* ========================================================================
     VIEW 2: IN-APP DIGITAL BOOK READER ('books-reader')
     ======================================================================== */
  function renderBooksReader(root, params) {
    var AE = getAE();
    var allBooks = getCachedOrSeedBooks().books;
    var published = getPublishedBooks(allBooks);
    var requestedId = (params && params.bookId) || '';
    var book = null;
    for (var i = 0; i < published.length; i++) {
      if (published[i].id === requestedId) { book = published[i]; break; }
    }
    if (!book) book = published[0] || allBooks[0] || null;
    if (!book) {
      root.innerHTML = '<div class="ae-bk-wrap"><div class="ae-bk-empty">' + esc(t('Book not found.', 'کتاب نہیں ملی۔')) + '</div></div>';
      return;
    }

    var st = ensureBooksState();
    var chs = Array.isArray(book.chapters) ? book.chapters : [];
    var chapterIdx = parseInt(params && params.chapterIdx != null ? params.chapterIdx : (st.lastBookId === book.id ? st.lastChapterIdx : 0), 10);
    if (isNaN(chapterIdx) || chapterIdx < 0) chapterIdx = 0;
    if (chs.length && chapterIdx >= chs.length) chapterIdx = chs.length - 1;

    var inBookQuery = '';
    var destroyed = false;

    st.lastBookId = book.id;
    st.lastChapterIdx = chapterIdx;
    saveState();

    if (AE && typeof AE.setTopbar === 'function') {
      AE.setTopbar({
        title: t(book.titleEn, book.titleUr),
        productKey: 'books',
        showSearch: false
      });
    }

    function effectiveLangMode() {
      if (st.langMode === 'auto') return isUr() ? 'ur' : 'en';
      return st.langMode;
    }

    function renderChapterCard(ch) {
      var lMode = effectiveLangMode();
      var uCls = urCls();
      var showUr = lMode === 'ur' || lMode === 'both';
      var showEn = lMode === 'en' || lMode === 'both';
      var doneMap = st.completedChapters[book.id] || {};
      var isDone = Boolean(doneMap[ch.id]);
      var bodyUr = Array.isArray(ch.bodyUr) ? ch.bodyUr : [];
      var bodyEn = Array.isArray(ch.bodyEn) ? ch.bodyEn : [];
      var maxLen = Math.max(bodyUr.length, bodyEn.length);
      var parasHtml = '';
      for (var p = 0; p < maxLen; p++) {
        parasHtml += '<div class="ae-bk-para-stack">';
        if (showUr && bodyUr[p]) {
          parasHtml += '<p class="ae-bk-p-ur" lang="ur" dir="rtl">' + esc(bodyUr[p]) + '</p>';
        }
        if (showEn && bodyEn[p]) {
          parasHtml += '<p class="ae-bk-p-en" lang="en" dir="ltr">' + esc(bodyEn[p]) + '</p>';
        }
        parasHtml += '</div>';
      }

      return (
        '<article class="ae-bk-chapter" data-chapter-id="' + esc(ch.id) + '">' +
          '<div class="ae-bk-ch-head">' +
            '<div>' +
              '<span class="ae-bk-ch-num' + uCls + '">' + esc(t('Chapter ' + ch.num, 'باب ' + ch.num)) + '</span>' +
              (showUr && ch.titleUr ? '<h2 class="ae-bk-ch-title-ur" lang="ur" dir="rtl">' + esc(ch.titleUr) + '</h2>' : '') +
              (showEn && ch.titleEn ? '<h2 class="ae-bk-ch-title-en" lang="en" dir="ltr">' + esc(ch.titleEn) + '</h2>' : '') +
            '</div>' +
            '<button type="button" class="ae-bk-btn' + (isDone ? ' is-primary' : '') + uCls + '" data-bk-done="' + esc(ch.id) + '">' +
              svgIco('check', 15) + '<span>' + esc(isDone ? t('Completed', 'مکمل') : t('Mark Read', 'مکمل درج کریں')) + '</span>' +
            '</button>' +
          '</div>' +
          (ch.quoteAr
            ? '<div class="ae-bk-quote-box">' +
                '<div class="ae-bk-quote-ar ae-ar" lang="ar" dir="rtl">' + esc(ch.quoteAr) + '</div>' +
                (showUr && ch.quoteRefUr ? '<div class="ae-bk-quote-ref ae-ur" lang="ur" dir="rtl">' + esc(ch.quoteRefUr) + '</div>' : '') +
                (showEn && ch.quoteRefEn ? '<div class="ae-bk-quote-ref" lang="en" dir="ltr">' + esc(ch.quoteRefEn) + '</div>' : '') +
              '</div>'
            : '') +
          parasHtml +
        '</article>'
      );
    }

    function paint() {
      if (destroyed || !root) return;
      var uCls = urCls();
      var lMode = effectiveLangMode();
      var saved = isBookSaved(book.id);
      var prog = getBookProgress(book);
      var doneMap = st.completedChapters[book.id] || {};
      var visibleChapters = st.mode === 'scroll' ? chs : (chs[chapterIdx] ? [chs[chapterIdx]] : []);
      var pdfHref = isUr() ? (book.pdfUrlUr || book.pdfUrlEn) : (book.pdfUrlEn || book.pdfUrlUr);
      var extHref = book.externalUrl || '';

      root.innerHTML =
        '<div class="ae-bk-wrap">' +
          // Reader Sticky Toolbar (White / Sepia Paper ONLY - never Night!)
          '<div class="ae-bk-reader-bar" role="toolbar" aria-label="' + esc(t('Book Reader Controls', 'ریڈر کنٹرولز')) + '">' +
            '<div class="ae-bk-reader-group">' +
              '<div class="ae-bk-seg" role="group" aria-label="' + esc(t('Paper mode', 'صفحہ رنگ')) + '">' +
                '<button type="button" class="ae-bk-seg-btn' + (st.paper === 'white' ? ' is-active' : '') + uCls + '" data-bk-paper="white" aria-pressed="' + (st.paper === 'white' ? 'true' : 'false') + '">' + esc(t('White', 'سفید')) + '</button>' +
                '<button type="button" class="ae-bk-seg-btn' + (st.paper === 'sepia' ? ' is-active' : '') + uCls + '" data-bk-paper="sepia" aria-pressed="' + (st.paper === 'sepia' ? 'true' : 'false') + '">' + esc(t('Sepia', 'سیپیا')) + '</button>' +
              '</div>' +
              '<div class="ae-bk-seg" role="group" aria-label="' + esc(t('Reading language', 'مطالعہ زبان')) + '">' +
                '<button type="button" class="ae-bk-seg-btn' + (lMode === 'en' ? ' is-active' : '') + '" data-bk-lang="en">EN</button>' +
                '<button type="button" class="ae-bk-seg-btn' + (lMode === 'ur' ? ' is-active' : '') + ' ae-ur" data-bk-lang="ur">اردو</button>' +
                '<button type="button" class="ae-bk-seg-btn' + (lMode === 'both' ? ' is-active' : '') + uCls + '" data-bk-lang="both">' + esc(t('Both', 'دونوں')) + '</button>' +
              '</div>' +
              '<div class="ae-bk-seg" role="group" aria-label="' + esc(t('Reading view', 'مطالعہ انداز')) + '">' +
                '<button type="button" class="ae-bk-seg-btn' + (st.mode === 'single' ? ' is-active' : '') + uCls + '" data-bk-mode="single">' + esc(t('Chapter', 'باب')) + '</button>' +
                '<button type="button" class="ae-bk-seg-btn' + (st.mode === 'scroll' ? ' is-active' : '') + uCls + '" data-bk-mode="scroll">' + esc(t('Full Book', 'مکمل کتاب')) + '</button>' +
              '</div>' +
            '</div>' +

            '<div class="ae-bk-reader-group">' +
              '<div class="ae-bk-seg" role="group" aria-label="' + esc(t('Text zoom', 'خط سائز')) + '">' +
                '<button type="button" class="ae-bk-seg-btn" data-bk-zoom="-10" aria-label="' + esc(t('Smaller text', 'چھوٹا خط')) + '">A-</button>' +
                '<span class="ae-bk-seg-btn" dir="ltr" style="cursor:default;">' + st.zoom + '%</span>' +
                '<button type="button" class="ae-bk-seg-btn" data-bk-zoom="10" aria-label="' + esc(t('Larger text', 'بڑا خط')) + '">A+</button>' +
              '</div>' +
              '<div class="ae-bk-reader-search">' +
                '<span style="color:var(--text-muted);display:inline-flex;" aria-hidden="true">' + svgIco('search', 15) + '</span>' +
                '<input type="search" id="ae-bk-insearch" value="' + esc(inBookQuery) + '" placeholder="' + esc(t('Find in book...', 'کتاب میں تلاش...')) + '" aria-label="' + esc(t('Find in book', 'کتاب میں تلاش')) + '">' +
              '</div>' +
              '<button type="button" class="ae-bk-btn is-icon' + (saved ? ' is-bookmarked' : '') + '" id="ae-bk-reader-save" aria-pressed="' + (saved ? 'true' : 'false') + '" aria-label="' + esc(saved ? t('Remove bookmark', 'نشانی ہٹائیں') : t('Save book', 'کتاب محفوظ کریں')) + '">' +
                svgIco('bookmark', 17, saved) +
              '</button>' +
            '</div>' +
          '</div>' +

          // Chapter TOC Strip
          (chs.length > 1
            ? '<div class="ae-bk-toc-strip" role="tablist" aria-label="' + esc(t('Chapters', 'ابواب')) + '">' +
                chs.map(function (c, idx) {
                  var isAct = st.mode === 'single' && idx === chapterIdx;
                  var isDone = Boolean(doneMap[c.id]);
                  return (
                    '<button type="button" role="tab" class="ae-bk-toc-pill' + (isAct ? ' is-active' : '') + uCls + '" data-bk-toc="' + idx + '" aria-selected="' + (isAct ? 'true' : 'false') + '">' +
                      (isDone ? svgIco('check', 13) : '') +
                      '<span>' + esc(t('Ch ' + c.num + ': ' + c.titleEn, 'باب ' + c.num + ': ' + c.titleUr)) + '</span>' +
                    '</button>'
                  );
                }).join('') +
              '</div>'
            : '') +

          // Paper Surface (White or Sepia ONLY)
          '<div class="ae-bk-paper" id="ae-bk-paper-surface" data-paper="' + esc(st.paper) + '" style="--bk-zoom:' + (st.zoom / 100) + ';">' +
            // Book Header & Colophon (Page 2 standard)
            '<div class="ae-bk-colophon">' +
              '<div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;">' +
                renderCoverHtml(book, false) +
                '<div style="flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:4px;">' +
                  '<h2 class="ae-bk-colophon-title' + uCls + '">' + esc(t('About This Book & Reading Guide', 'تعارفِ کتاب اور مطالعہ کا آسان طریقہ')) + '</h2>' +
                  '<div style="font-weight:800;font-size:1.05rem;" class="' + uCls.trim() + '">' + esc(t(book.titleEn, book.titleUr)) + '</div>' +
                  '<div style="font-size:0.84rem;color:var(--text-muted);" class="' + uCls.trim() + '">' + esc(t(book.authorEn, book.authorUr)) + '</div>' +
                  '<p style="margin:4px 0 0;font-size:0.86rem;line-height:1.6;color:var(--text-muted);" class="' + uCls.trim() + '">' +
                    esc(t(book.colophonEn || book.summaryEn, book.colophonUr || book.summaryUr)) +
                  '</p>' +
                  '<div class="ae-bk-btn-row" style="margin-top:8px;">' +
                    (pdfHref
                      ? '<a class="ae-bk-btn is-primary' + uCls + '" href="' + esc(pdfHref) + '" target="_blank" rel="noopener noreferrer">' +
                          svgIco('download', 15) + '<span>' + esc(t('Open / Download PDF', 'پی ڈی ایف کھولیں / ڈاؤن لوڈ')) + '</span>' +
                        '</a>'
                      : '') +
                    (extHref
                      ? '<a class="ae-bk-btn' + uCls + '" href="' + esc(extHref) + '" target="_blank" rel="noopener noreferrer">' +
                          svgIco('external', 15) + '<span>' + esc(t('Official Tasawwuf Portal', 'آفیشل ویب سائٹ')) + '</span>' +
                        '</a>'
                      : '') +
                  '</div>' +
                '</div>' +
              '</div>' +
              (prog.total > 0
                ? '<div style="display:flex;align-items:center;gap:10px;">' +
                    '<div class="ae-bk-prog-track" style="flex:1;"><div class="ae-bk-prog-fill" style="width:' + prog.pct + '%;"></div></div>' +
                    '<span style="font-size:0.78rem;font-weight:700;color:var(--text-muted);" dir="ltr">' + prog.done + '/' + prog.total + ' (' + prog.pct + '%)</span>' +
                  '</div>'
                : '') +
            '</div>' +

            (visibleChapters.length
              ? visibleChapters.map(renderChapterCard).join('')
              : '<div class="ae-bk-empty' + uCls + '">' + esc(t('No chapters have been added to this book yet. Use the PDF or official link above.', 'اس کتاب کے ابواب ابھی شامل نہیں کیے گئے۔ اوپر موجود پی ڈی ایف یا آفیشل لنک استعمال کریں۔')) + '</div>') +

            // Key Takeaways Card
            ((book.keyTakeawaysEn && book.keyTakeawaysEn.length) || (book.keyTakeawaysUr && book.keyTakeawaysUr.length)
              ? '<div class="ae-bk-takeaways">' +
                  '<h3 class="' + uCls.trim() + '">' + esc(t('Key Spiritual Takeaways', 'کتاب کے اہم روحانی نکات')) + '</h3>' +
                  '<ul>' +
                    (lMode === 'ur'
                      ? (book.keyTakeawaysUr || book.keyTakeawaysEn || []).map(function (k) {
                          return '<li class="ae-ur" lang="ur" dir="rtl">' + esc(k) + '</li>';
                        }).join('')
                      : (book.keyTakeawaysEn || book.keyTakeawaysUr || []).map(function (k) {
                          return '<li lang="en" dir="ltr">' + esc(k) + '</li>';
                        }).join('')) +
                  '</ul>' +
                '</div>'
              : '') +
          '</div>' +

          // Chapter Pager
          (st.mode === 'single' && chs.length > 1
            ? '<div class="ae-bk-pager">' +
                '<button type="button" class="ae-bk-btn' + uCls + '" id="ae-bk-prev"' + (chapterIdx <= 0 ? ' disabled' : '') + '>' +
                  svgIco('chevL', 16) + '<span>' + esc(t('Previous Chapter', 'پچھلا باب')) + '</span>' +
                '</button>' +
                '<span class="ae-bk-specs' + uCls + '">' + esc(t('Chapter ' + (chapterIdx + 1) + ' of ' + chs.length, 'باب ' + (chapterIdx + 1) + ' از ' + chs.length)) + '</span>' +
                '<button type="button" class="ae-bk-btn is-primary' + uCls + '" id="ae-bk-next"' + (chapterIdx >= chs.length - 1 ? ' disabled' : '') + '>' +
                  '<span>' + esc(t('Next Chapter', 'اگلا باب')) + '</span>' + svgIco('chevR', 16) +
                '</button>' +
              '</div>'
            : '') +
        '</div>';

      var paperEl = root.querySelector('#ae-bk-paper-surface');
      if (paperEl && inBookQuery.trim().length >= 2) {
        applyDomHighlights(paperEl, inBookQuery);
      }

      root.querySelectorAll('[data-bk-paper]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = btn.getAttribute('data-bk-paper');
          st.paper = p === 'sepia' ? 'sepia' : 'white';
          saveState();
          paint();
        });
      });

      root.querySelectorAll('[data-bk-lang]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var lm = btn.getAttribute('data-bk-lang');
          if (lm === 'en' || lm === 'ur' || lm === 'both') {
            st.langMode = lm;
            saveState();
            paint();
          }
        });
      });

      root.querySelectorAll('[data-bk-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var md = btn.getAttribute('data-bk-mode');
          st.mode = md === 'scroll' ? 'scroll' : 'single';
          saveState();
          paint();
        });
      });

      root.querySelectorAll('[data-bk-zoom]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var delta = parseInt(btn.getAttribute('data-bk-zoom') || '0', 10);
          st.zoom = Math.max(85, Math.min(150, st.zoom + delta));
          saveState();
          paint();
        });
      });

      root.querySelectorAll('[data-bk-toc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-bk-toc') || '0', 10) || 0;
          chapterIdx = Math.max(0, Math.min(chs.length - 1, idx));
          st.lastBookId = book.id;
          st.lastChapterIdx = chapterIdx;
          if (st.mode === 'scroll') {
            var target = root.querySelector('[data-chapter-id="' + chs[chapterIdx].id + '"]');
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            saveState();
            paint();
          }
        });
      });

      root.querySelectorAll('[data-bk-done]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var cid = btn.getAttribute('data-bk-done');
          if (!st.completedChapters[book.id]) st.completedChapters[book.id] = {};
          if (st.completedChapters[book.id][cid]) {
            delete st.completedChapters[book.id][cid];
          } else {
            st.completedChapters[book.id][cid] = Date.now();
          }
          saveState();
          paint();
        });
      });

      var saveBtn = root.querySelector('#ae-bk-reader-save');
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          var nowSaved = toggleBookSaved(book.id);
          paint();
          if (AE && typeof AE.toast === 'function') {
            AE.toast(nowSaved ? t('Book saved to bookmarks.', 'کتاب محفوظ کر لی گئی۔') : t('Removed from bookmarks.', 'نشانی ہٹا دی گئی۔'));
          }
        });
      }

      var inSearch = root.querySelector('#ae-bk-insearch');
      if (inSearch) {
        inSearch.addEventListener('input', function () {
          inBookQuery = inSearch.value || '';
          var pEl = root.querySelector('#ae-bk-paper-surface');
          if (pEl) applyDomHighlights(pEl, inBookQuery);
        });
      }

      var prevBtn = root.querySelector('#ae-bk-prev');
      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          if (chapterIdx > 0) {
            chapterIdx--;
            st.lastChapterIdx = chapterIdx;
            saveState();
            paint();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
      }

      var nextBtn = root.querySelector('#ae-bk-next');
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          if (chapterIdx < chs.length - 1) {
            chapterIdx++;
            st.lastChapterIdx = chapterIdx;
            saveState();
            paint();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
      }
    }

    paint();
    return function cleanupReader() {
      destroyed = true;
    };
  }

  /* ========================================================================
     PUBLIC API + VIEW REGISTRATION
     ======================================================================== */
  var AE = getAE();
  if (AE && typeof AE.registerView === 'function') {
    AE.registerView('books', renderBooksHub);
    AE.registerView('books-reader', renderBooksReader);
  }

  global.AEBooks = {
    getBooks: getBooks,
    getCachedBooks: function () { return getCachedOrSeedBooks().books; },
    getPublishedCount: function () { return getPublishedBooks(getCachedOrSeedBooks().books).length; },
    getPopularBooks: function () { return getPopularBooks(getCachedOrSeedBooks().books); },
    refresh: function () { return getBooks({ force: true }); },
    applyAdminUpdate: function (books, updatedAt) {
      if (!Array.isArray(books)) return;
      var publicOnly = books.filter(function (b) { return b && b.status !== 'hidden'; });
      memBooks = mergeWithSeed(publicOnly);
      memUpdatedAt = updatedAt || new Date().toISOString();
      memFetchedAt = Date.now();
      writeLocalCache(publicOnly, memUpdatedAt);
    },
    searchCatalog: function (rawQuery) {
      var qNorm = normSearchText(rawQuery);
      if (!qNorm) return [];
      var list = getPublishedBooks(getCachedOrSeedBooks().books);
      var out = [];
      for (var i = 0; i < list.length; i++) {
        var b = list[i];
        if (!bookMatchesQuery(b, qNorm)) continue;
        out.push({
          id: b.id,
          titleEn: b.titleEn,
          titleUr: b.titleUr,
          subEn: b.subtitleEn || b.summaryEn,
          subUr: b.subtitleUr || b.summaryUr,
          isPopular: Boolean(b.isPopular),
          route: 'books-reader',
          params: { bookId: b.id, chapterIdx: 0 }
        });
      }
      return out;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
