/*!
 * Al-Ehsan - Admin Books Manager Module
 * Mounts inside Admin Console (?route=admin, tab: 'books')
 * Enables Admins & Super Admins to:
 * - Control which books are Most Popular and set exact Most Popular rank order (#1, #2, #3...)
 * - Launch / unpublish books (Published, Coming Soon, Hidden) - launches with 4 active + 3 staged
 * - Add new Hazrath Peer Zulfiqar books, edit bilingual details, PDF/official URLs, and chapters
 * - Save directly to D1 via PUT /api/admin/books and sync live into window.AEBooks
 * Exposes: window.AEAdminBooks
 */
(function (global) {
  'use strict';

  var st = {
    container: null,
    loaded: false,
    loading: false,
    saving: false,
    error: '',
    success: '',
    filter: 'all',
    search: '',
    serverBooks: [],
    draftBooks: [],
    dirty: false,
    updatedAt: null,
    updatedBy: ''
  };

  var COVER_OPTIONS = [
    { id: 'emerald-gold', labelEn: 'Emerald & Gold', labelUr: 'زمرد اور سنہری', hex: '#0b4a36' },
    { id: 'royal-navy', labelEn: 'Royal Navy & Gold', labelUr: 'شاہی نیلا اور سنہری', hex: '#102b5c' },
    { id: 'burgundy-gold', labelEn: 'Burgundy & Gold', labelUr: 'عنابی اور سنہری', hex: '#681728' },
    { id: 'teal-bronze', labelEn: 'Teal & Bronze', labelUr: 'فیروزی اور کانسی', hex: '#0e4e5a' },
    { id: 'indigo-gold', labelEn: 'Indigo & Gold', labelUr: 'نیلگوں اور سنہری', hex: '#2b2366' },
    { id: 'amber-ink', labelEn: 'Amber & Gold', labelUr: 'عنبر اور سنہری', hex: '#6d4309' },
    { id: 'forest-sage', labelEn: 'Forest Sage', labelUr: 'گہرا سبز', hex: '#224d33' }
  ];

  var CATEGORY_OPTIONS = [
    { id: 'tasawwuf', en: 'Tasawwuf & Love', ur: 'تصوف و محبت' },
    { id: 'seerah', en: 'Ishq-e-Rasool', ur: 'عشقِ رسول ﷺ' },
    { id: 'sulook', en: 'Sulook & Ma\'mulat', ur: 'سلوک و معمولات' },
    { id: 'islah', en: 'Islah & Haya', ur: 'اصلاح و حیا' },
    { id: 'adaab', en: 'Adaab & Character', ur: 'آداب و اخلاق' },
    { id: 'general', en: 'General Islamic', ur: 'عمومی اسلامی' }
  ];

  function getAE() { return global.AE || null; }
  function isUr() { var AE = getAE(); return Boolean(AE && typeof AE.isUr === 'function' && AE.isUr()); }
  function t(en, ur) { return isUr() && ur ? ur : en; }
  function urCls() { return isUr() ? ' ae-ur' : ''; }
  function esc(s) {
    var AE = getAE();
    if (AE && typeof AE.esc === 'function') return AE.esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function cloneBooks(list) {
    try { return JSON.parse(JSON.stringify(Array.isArray(list) ? list : [])); } catch (_) { return []; }
  }

  function apiCall(path, opts) {
    if (global.AEAuth && typeof global.AEAuth.apiFetch === 'function') {
      return global.AEAuth.apiFetch(path, opts || {});
    }
    var reqOpts = Object.assign({ credentials: 'same-origin', headers: {} }, opts || {});
    reqOpts.headers = Object.assign({ Accept: 'application/json' }, reqOpts.headers || {});
    if (reqOpts.method && reqOpts.method !== 'GET') {
      reqOpts.headers['X-AE-CSRF'] = '1';
      if (reqOpts.body && typeof reqOpts.body === 'object') {
        reqOpts.headers['Content-Type'] = 'application/json';
        reqOpts.body = JSON.stringify(reqOpts.body);
      }
    }
    return global.fetch(path, reqOpts).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (data) {
        return { ok: r.ok, status: r.status, data: data };
      });
    }).catch(function (err) {
      return { ok: false, status: 0, data: { error: String(err && err.message || err) } };
    });
  }

  function coverHex(styleKey) {
    for (var i = 0; i < COVER_OPTIONS.length; i++) {
      if (COVER_OPTIONS[i].id === styleKey) return COVER_OPTIONS[i].hex;
    }
    return '#0b4a36';
  }

  function catLabel(catKey) {
    for (var i = 0; i < CATEGORY_OPTIONS.length; i++) {
      if (CATEGORY_OPTIONS[i].id === catKey) return t(CATEGORY_OPTIONS[i].en, CATEGORY_OPTIONS[i].ur);
    }
    return catKey || 'tasawwuf';
  }

  function normalizeOrders(books) {
    books.forEach(function (b, idx) {
      b.sortOrder = idx + 1;
    });
    var pops = books
      .filter(function (b) { return b.isPopular; })
      .sort(function (a, b) { return (Number(a.popularOrder) || 999) - (Number(b.popularOrder) || 999); });
    pops.forEach(function (b, idx) {
      b.popularOrder = idx + 1;
    });
    var nonPopRank = pops.length + 1;
    books.forEach(function (b) {
      if (!b.isPopular) b.popularOrder = nonPopRank++;
    });
  }

  function getPopularList(books) {
    return (books || [])
      .filter(function (b) { return b && b.isPopular; })
      .sort(function (a, b) {
        var ap = Number(a.popularOrder) || 9999;
        var bp = Number(b.popularOrder) || 9999;
        if (ap !== bp) return ap - bp;
        return (Number(a.sortOrder) || 9999) - (Number(b.sortOrder) || 9999);
      });
  }

  function markDirty() {
    normalizeOrders(st.draftBooks);
    st.dirty = JSON.stringify(st.draftBooks) !== JSON.stringify(st.serverBooks);
    st.success = '';
  }

  function injectAdminBooksCss() {
    if (!global.document || global.document.getElementById('ae-admin-books-css')) return;
    var css = [
      '.ae-abk-wrap{display:flex;flex-direction:column;gap:14px;}',
      '.ae-abk-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
      '@media (min-width:680px){.ae-abk-kpis{grid-template-columns:repeat(4,minmax(0,1fr));}}',
      '.ae-abk-kpi{padding:12px 14px;border-radius:14px;background:var(--surface,#fffdf8);border:1px solid var(--border);display:flex;flex-direction:column;gap:3px;}',
      '.ae-abk-kpi-val{font-size:1.35rem;font-weight:800;color:var(--text);line-height:1.2;}',
      '.ae-abk-kpi-lbl{font-size:0.75rem;font-weight:700;color:var(--text-muted);}',
      '.ae-abk-panel{padding:16px;border-radius:16px;background:var(--surface,#fffdf8);border:1px solid var(--border);display:flex;flex-direction:column;gap:12px;}',
      '.ae-abk-panel.is-popular{background:linear-gradient(145deg,rgba(182,137,52,0.10) 0%,var(--surface,#fffdf8) 65%);border-color:rgba(182,137,52,0.38);}',
      '.ae-abk-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.ae-abk-head h3{margin:0;font-size:1rem;font-weight:800;color:var(--text);}',
      '.ae-abk-sub{margin:2px 0 0;font-size:0.8rem;color:var(--text-muted);}',
      '.ae-abk-pop-list{display:flex;flex-direction:column;gap:8px;}',
      '.ae-abk-pop-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:12px;background:var(--surface,#fffdf8);border:1px solid var(--border);}',
      '.ae-abk-pop-left{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 200px;}',
      '.ae-abk-rank{width:28px;height:28px;border-radius:999px;background:linear-gradient(135deg,#8c5a08,#b68934);color:#fff;font-size:0.78rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.ae-abk-swatch{width:14px;height:24px;border-radius:3px;flex-shrink:0;border:1px solid rgba(255,255,255,0.35);}',
      '.ae-abk-list{display:flex;flex-direction:column;gap:10px;}',
      '.ae-abk-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:13px 14px;border-radius:14px;background:var(--surface,#fffdf8);border:1px solid var(--border);}',
      '.ae-abk-row-main{display:flex;align-items:flex-start;gap:11px;min-width:0;flex:1 1 260px;}',
      '.ae-abk-row-title{font-weight:800;font-size:0.94rem;color:var(--text);line-height:1.3;}',
      '.ae-abk-row-meta{font-size:0.78rem;color:var(--text-muted);display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;align-items:center;}',
      '.ae-abk-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:0.71rem;font-weight:700;background:var(--surface-alt,#f3ecdc);color:var(--text-muted);}',
      '.ae-abk-pill.is-pub{background:rgba(12,74,56,0.12);color:#0c4a38;}',
      '[data-theme="dark-luxury"] .ae-abk-pill.is-pub{color:#6ee7b7;}',
      '.ae-abk-pill.is-soon{background:rgba(182,137,52,0.16);color:#8c5a08;}',
      '[data-theme="dark-luxury"] .ae-abk-pill.is-soon{color:#f3d796;}',
      '.ae-abk-pill.is-hid{background:rgba(180,35,24,0.12);color:#b42318;}',
      '.ae-abk-pill.is-pop{background:linear-gradient(135deg,#8c5a08,#b68934);color:#fff;}',
      '.ae-abk-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex-shrink:0;}',
      '.ae-abk-btn{min-height:38px;padding:0 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt,#f3ecdc);color:var(--text);font-size:0.8rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;}',
      '.ae-abk-btn:hover{border-color:var(--accent);}',
      '.ae-abk-btn.is-primary{background:var(--accent-emerald,#0c4a38);color:#fff;border-color:var(--accent-emerald,#0c4a38);}',
      '[data-theme="dark-luxury"] .ae-abk-btn.is-primary{background:#e5b863;color:#071012;border-color:#e5b863;}',
      '.ae-abk-btn.is-danger{color:#b42318;border-color:rgba(180,35,24,0.35);}',
      '.ae-abk-select{width:auto!important;min-width:130px;max-width:240px;min-height:38px;padding:0 10px;border-radius:10px;border:1px solid var(--border);background:var(--surface,#fffdf8);color:var(--text);font-size:0.8rem;font-weight:700;}',
      '.ae-abk-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.ae-abk-chips{display:flex;gap:6px;flex-wrap:wrap;}',
      '.ae-abk-chip{min-height:38px;padding:0 12px;border-radius:999px;border:1px solid var(--border);background:var(--surface-alt,#f3ecdc);color:var(--text);font-size:0.78rem;font-weight:700;cursor:pointer;}',
      '.ae-abk-chip.is-active{background:var(--accent-emerald,#0c4a38);color:#fff;border-color:var(--accent-emerald,#0c4a38);}',
      '[data-theme="dark-luxury"] .ae-abk-chip.is-active{background:#e5b863;color:#071012;border-color:#e5b863;}',
      '.ae-abk-savebar{position:sticky;bottom:10px;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 16px;border-radius:14px;background:var(--accent-emerald,#0c4a38);color:#fff;box-shadow:0 8px 24px rgba(0,0,0,0.22);}',
      '.ae-abk-field{display:flex;flex-direction:column;gap:4px;}',
      '.ae-abk-field label{font-size:0.78rem;font-weight:700;color:var(--text-muted);}',
      '.ae-abk-field input,.ae-abk-field select,.ae-abk-field textarea{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:1px solid var(--border);background:var(--surface,#fffdf8);color:var(--text);font-size:0.88rem;}',
      '.ae-abk-grid2{display:grid;grid-template-columns:1fr;gap:10px;}',
      '@media (min-width:600px){.ae-abk-grid2{grid-template-columns:repeat(2,minmax(0,1fr));}}'
    ].join('\n');
    var el = global.document.createElement('style');
    el.id = 'ae-admin-books-css';
    el.textContent = css;
    global.document.head.appendChild(el);
  }

  function loadBooks(force) {
    if (st.loading && !force) return Promise.resolve();
    st.loading = true;
    st.error = '';
    paint();
    return apiCall('/api/admin/books', { method: 'GET' }).then(function (res) {
      st.loading = false;
      if (!res || !res.ok || !res.data || res.data.ok === false) {
        st.error = (res && res.data && (res.data.message || res.data.error)) || t('Could not load books catalog.', 'کتب فہرست لوڈ نہیں ہو سکی۔');
        // Fallback to local seed so UI remains inspectable even offline
        if (!st.draftBooks.length && global.AE_BOOKS_CATALOG && Array.isArray(global.AE_BOOKS_CATALOG.books)) {
          st.serverBooks = cloneBooks(global.AE_BOOKS_CATALOG.books);
          st.draftBooks = cloneBooks(global.AE_BOOKS_CATALOG.books);
          st.dirty = false;
        }
      } else {
        var arr = Array.isArray(res.data.books) ? res.data.books : [];
        normalizeOrders(arr);
        st.serverBooks = cloneBooks(arr);
        st.draftBooks = cloneBooks(arr);
        st.dirty = false;
        st.loaded = true;
        st.updatedAt = res.data.updatedAt || null;
        st.updatedBy = res.data.updatedBy || '';
      }
      paint();
    });
  }

  function saveBooks() {
    if (st.saving) return Promise.resolve();
    st.saving = true;
    st.error = '';
    st.success = '';
    normalizeOrders(st.draftBooks);
    paint();

    return apiCall('/api/admin/books', {
      method: 'PUT',
      body: { books: st.draftBooks }
    }).then(function (res) {
      st.saving = false;
      if (!res || !res.ok || !res.data || res.data.ok === false) {
        st.error = (res && res.data && (res.data.message || res.data.error)) || t('Failed to save books catalog.', 'کتب محفوظ کرنے میں ناکامی۔');
      } else {
        var saved = Array.isArray(res.data.books) ? res.data.books : st.draftBooks;
        normalizeOrders(saved);
        st.serverBooks = cloneBooks(saved);
        st.draftBooks = cloneBooks(saved);
        st.dirty = false;
        st.updatedAt = res.data.updatedAt || new Date().toISOString();
        st.updatedBy = res.data.updatedBy || '';
        st.success = t('Books catalog & Most Popular settings saved live.', 'کتب فہرست اور مقبول ترین ترتیبات محفوظ ہو گئیں۔');
        if (global.AEBooks && typeof global.AEBooks.applyAdminUpdate === 'function') {
          global.AEBooks.applyAdminUpdate(saved, st.updatedAt);
        }
        var AE = getAE();
        if (AE && typeof AE.toast === 'function') AE.toast(st.success);
      }
      paint();
    });
  }

  function resetDefaults() {
    if (st.saving) return;
    if (!global.confirm(t('Restore the default 4 launched + 3 coming soon Hazrath Peer Zulfiqar books catalog?', 'کیا آپ ۴ شائع شدہ + ۳ جلد آنے والی بنیادی کتب کی فہرست بحال کرنا چاہتے ہیں؟'))) {
      return;
    }
    st.saving = true;
    st.error = '';
    st.success = '';
    paint();
    apiCall('/api/admin/books', {
      method: 'POST',
      body: { action: 'reset_defaults' }
    }).then(function (res) {
      st.saving = false;
      if (!res || !res.ok || !res.data || res.data.ok === false) {
        st.error = (res && res.data && (res.data.message || res.data.error)) || t('Could not restore defaults.', 'بنیادی فہرست بحال نہیں ہو سکی۔');
      } else {
        var saved = Array.isArray(res.data.books) ? res.data.books : [];
        normalizeOrders(saved);
        st.serverBooks = cloneBooks(saved);
        st.draftBooks = cloneBooks(saved);
        st.dirty = false;
        st.updatedAt = res.data.updatedAt || null;
        st.success = t('Default catalog restored.', 'بنیادی فہرست بحال ہو گئی۔');
        if (global.AEBooks && typeof global.AEBooks.applyAdminUpdate === 'function') {
          global.AEBooks.applyAdminUpdate(saved, st.updatedAt);
        }
      }
      paint();
    });
  }

  function openBookEditorSheet(bookIndex) {
    var AE = getAE();
    if (!AE || typeof AE.openSheet !== 'function') return;
    var isNew = bookIndex < 0;
    var existing = isNew ? null : st.draftBooks[bookIndex];
    var b = existing ? JSON.parse(JSON.stringify(existing)) : {
      id: '',
      titleEn: '',
      titleUr: '',
      subtitleEn: '',
      subtitleUr: '',
      authorEn: 'Hazrath Maulana Peer Zulfiqar Ahmad Naqshbandi (DB)',
      authorUr: 'حضرت مولانا پیر ذوالفقار احمد نقشبندی دامت برکاتہم',
      category: 'tasawwuf',
      status: 'published',
      isPopular: false,
      popularOrder: getPopularList(st.draftBooks).length + 1,
      popularTagEn: 'Most Popular',
      popularTagUr: 'مقبول ترین',
      sortOrder: st.draftBooks.length + 1,
      pagesApprox: 200,
      readMins: 30,
      coverStyle: 'emerald-gold',
      summaryEn: '',
      summaryUr: '',
      pdfUrlEn: '',
      pdfUrlUr: '',
      externalUrl: 'https://www.tasawwuf.co/',
      chapters: []
    };

    var uCls = urCls();
    var sheetHtml =
      '<form id="ae-abk-form" style="display:flex;flex-direction:column;gap:12px;padding:4px 2px 14px;">' +
        '<div class="ae-abk-grid2">' +
          '<div class="ae-abk-field"><label>' + esc(t('Title (English) *', 'عنوان (انگریزی) *')) + '</label><input name="titleEn" required maxlength="160" value="' + esc(b.titleEn) + '" placeholder="e.g. Khutbaat-e-Faqeer"></div>' +
          '<div class="ae-abk-field"><label>' + esc(t('Title (Urdu)', 'عنوان (اردو)')) + '</label><input name="titleUr" class="ae-ur" dir="rtl" maxlength="180" value="' + esc(b.titleUr) + '" placeholder="مثلاً خطباتِ فقیر"></div>' +
        '</div>' +
        '<div class="ae-abk-grid2">' +
          '<div class="ae-abk-field"><label>' + esc(t('Subtitle (English)', 'ذیلی عنوان (انگریزی)')) + '</label><input name="subtitleEn" maxlength="220" value="' + esc(b.subtitleEn || '') + '"></div>' +
          '<div class="ae-abk-field"><label>' + esc(t('Subtitle (Urdu)', 'ذیلی عنوان (اردو)')) + '</label><input name="subtitleUr" class="ae-ur" dir="rtl" maxlength="260" value="' + esc(b.subtitleUr || '') + '"></div>' +
        '</div>' +
        '<div class="ae-abk-grid2">' +
          '<div class="ae-abk-field"><label>' + esc(t('Launch Status', 'اشاعت کی حیثیت')) + '</label>' +
            '<select name="status">' +
              '<option value="published"' + (b.status === 'published' ? ' selected' : '') + '>' + esc(t('Published (Live Now)', 'شائع شدہ (دستیاب)')) + '</option>' +
              '<option value="coming_soon"' + (b.status === 'coming_soon' ? ' selected' : '') + '>' + esc(t('Coming Soon (Preview)', 'جلد دستیاب (تعارف)')) + '</option>' +
              '<option value="hidden"' + (b.status === 'hidden' ? ' selected' : '') + '>' + esc(t('Hidden Draft', 'پوشیدہ مسودہ')) + '</option>' +
            '</select>' +
          '</div>' +
          '<div class="ae-abk-field"><label>' + esc(t('Category', 'زمرہ')) + '</label>' +
            '<select name="category">' +
              CATEGORY_OPTIONS.map(function (c) {
                return '<option value="' + esc(c.id) + '"' + (b.category === c.id ? ' selected' : '') + '>' + esc(t(c.en, c.ur)) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="ae-abk-grid2">' +
          '<div class="ae-abk-field"><label>' + esc(t('Cover Palette', 'جلد کا رنگ')) + '</label>' +
            '<select name="coverStyle">' +
              COVER_OPTIONS.map(function (c) {
                return '<option value="' + esc(c.id) + '"' + (b.coverStyle === c.id ? ' selected' : '') + '>' + esc(t(c.labelEn, c.labelUr)) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="ae-abk-field" style="justify-content:center;">' +
            '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:16px;">' +
              '<input type="checkbox" name="isPopular"' + (b.isPopular ? ' checked' : '') + ' style="width:18px;height:18px;">' +
              '<span style="font-weight:800;color:var(--text);">' + esc(t('Mark as Most Popular Book', 'مقبول ترین کتاب منتخب کریں')) + '</span>' +
            '</label>' +
          '</div>' +
        '</div>' +
        '<div class="ae-abk-grid2">' +
          '<div class="ae-abk-field"><label>' + esc(t('Popular Badge (EN)', 'مقبول بیج (انگریزی)')) + '</label><input name="popularTagEn" maxlength="40" value="' + esc(b.popularTagEn || 'Most Popular') + '"></div>' +
          '<div class="ae-abk-field"><label>' + esc(t('Popular Badge (UR)', 'مقبول بیج (اردو)')) + '</label><input name="popularTagUr" class="ae-ur" dir="rtl" maxlength="48" value="' + esc(b.popularTagUr || 'مقبول ترین') + '"></div>' +
        '</div>' +
        '<div class="ae-abk-grid2">' +
          '<div class="ae-abk-field"><label>' + esc(t('Approx. Pages', 'صفحات')) + '</label><input type="number" name="pagesApprox" min="0" max="5000" value="' + esc(String(b.pagesApprox || 0)) + '"></div>' +
          '<div class="ae-abk-field"><label>' + esc(t('Guide Read Mins', 'مطالعہ منٹ')) + '</label><input type="number" name="readMins" min="0" max="1000" value="' + esc(String(b.readMins || 0)) + '"></div>' +
        '</div>' +
        '<div class="ae-abk-field"><label>' + esc(t('Summary (English)', 'تعارف (انگریزی)')) + '</label><textarea name="summaryEn" rows="3" maxlength="800">' + esc(b.summaryEn || '') + '</textarea></div>' +
        '<div class="ae-abk-field"><label>' + esc(t('Summary (Urdu)', 'تعارف (اردو)')) + '</label><textarea name="summaryUr" class="ae-ur" dir="rtl" rows="3" maxlength="900">' + esc(b.summaryUr || '') + '</textarea></div>' +
        '<div class="ae-abk-grid2">' +
          '<div class="ae-abk-field"><label>' + esc(t('PDF URL (English, optional)', 'پی ڈی ایف لنک (انگریزی)')) + '</label><input name="pdfUrlEn" dir="ltr" maxlength="512" value="' + esc(b.pdfUrlEn || '') + '" placeholder="https://... or docs/book.pdf"></div>' +
          '<div class="ae-abk-field"><label>' + esc(t('PDF URL (Urdu, optional)', 'پی ڈی ایف لنک (اردو)')) + '</label><input name="pdfUrlUr" dir="ltr" maxlength="512" value="' + esc(b.pdfUrlUr || '') + '" placeholder="https://... or docs/book-ur.pdf"></div>' +
        '</div>' +
        '<div class="ae-abk-field"><label>' + esc(t('Official External Link (optional)', 'آفیشل ویب لنک')) + '</label><input name="externalUrl" dir="ltr" maxlength="512" value="' + esc(b.externalUrl || '') + '" placeholder="https://www.tasawwuf.co/..."></div>' +
        (isNew
          ? '<div class="ae-abk-field"><label>' + esc(t('First Chapter Text (English, optional)', 'پہلے باب کا متن (انگریزی)')) + '</label><textarea name="ch1En" rows="3" placeholder="Optional opening chapter content for the in-app reader..."></textarea></div>' +
            '<div class="ae-abk-field"><label>' + esc(t('First Chapter Text (Urdu, optional)', 'پہلے باب کا متن (اردو)')) + '</label><textarea name="ch1Ur" class="ae-ur" dir="rtl" rows="3" placeholder="ریڈر کے لیے پہلے باب کا متن..."></textarea></div>'
          : '') +
        '<div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;">' +
          '<button type="button" class="ae-abk-btn' + uCls + '" id="ae-abk-cancel">' + esc(t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="submit" class="ae-abk-btn is-primary' + uCls + '">' + esc(isNew ? t('Add Book to Draft', 'کتاب شامل کریں') : t('Apply Changes', 'تبدیلی لاگو کریں')) + '</button>' +
        '</div>' +
      '</form>';

    AE.openSheet(
      isNew ? t('Add New Hazrath DB Book', 'نئی کتاب شامل کریں') : t('Edit Book Details', 'کتاب میں ترمیم'),
      sheetHtml,
      function (sheetBody) {
        var form = sheetBody.querySelector('#ae-abk-form');
        var cancelBtn = sheetBody.querySelector('#ae-abk-cancel');
        if (cancelBtn) {
          cancelBtn.addEventListener('click', function () {
            if (AE && typeof AE.closeSheet === 'function') AE.closeSheet();
          });
        }
        if (!form) return;
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var fd = new FormData(form);
          var titleEn = String(fd.get('titleEn') || '').trim();
          if (!titleEn) return;
          var slug = b.id || titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || ('book-' + Date.now());
          if (isNew) {
            var exists = st.draftBooks.some(function (x) { return x.id === slug; });
            if (exists) slug = slug + '-' + String(Date.now()).slice(-4);
          }
          var updated = Object.assign({}, b, {
            id: slug,
            titleEn: titleEn,
            titleUr: String(fd.get('titleUr') || '').trim() || titleEn,
            subtitleEn: String(fd.get('subtitleEn') || '').trim(),
            subtitleUr: String(fd.get('subtitleUr') || '').trim(),
            status: String(fd.get('status') || 'published'),
            category: String(fd.get('category') || 'tasawwuf'),
            coverStyle: String(fd.get('coverStyle') || 'emerald-gold'),
            isPopular: Boolean(fd.get('isPopular')),
            popularTagEn: String(fd.get('popularTagEn') || 'Most Popular').trim() || 'Most Popular',
            popularTagUr: String(fd.get('popularTagUr') || 'مقبول ترین').trim() || 'مقبول ترین',
            pagesApprox: parseInt(String(fd.get('pagesApprox') || '0'), 10) || 0,
            readMins: parseInt(String(fd.get('readMins') || '0'), 10) || 0,
            summaryEn: String(fd.get('summaryEn') || '').trim(),
            summaryUr: String(fd.get('summaryUr') || '').trim(),
            pdfUrlEn: String(fd.get('pdfUrlEn') || '').trim(),
            pdfUrlUr: String(fd.get('pdfUrlUr') || '').trim(),
            externalUrl: String(fd.get('externalUrl') || '').trim()
          });
          if (isNew) {
            var ch1En = String(fd.get('ch1En') || '').trim();
            var ch1Ur = String(fd.get('ch1Ur') || '').trim();
            if (ch1En || ch1Ur) {
              updated.chapters = [{
                id: 'ch-1',
                num: 1,
                titleEn: 'Introduction & Key Teachings',
                titleUr: 'تعارف اور بنیادی تعلیمات',
                bodyEn: ch1En ? ch1En.split(/\n{2,}/) : [],
                bodyUr: ch1Ur ? ch1Ur.split(/\n{2,}/) : []
              }];
            }
            st.draftBooks.push(updated);
          } else {
            st.draftBooks[bookIndex] = updated;
          }
          markDirty();
          if (AE && typeof AE.closeSheet === 'function') AE.closeSheet();
          paint();
        });
      }
    );
  }

  function paint() {
    if (!st.container || !global.document.contains(st.container)) return;
    injectAdminBooksCss();
    var uCls = urCls();
    var books = st.draftBooks || [];
    var pubCount = books.filter(function (b) { return b.status === 'published'; }).length;
    var soonCount = books.filter(function (b) { return b.status === 'coming_soon'; }).length;
    var popularAll = getPopularList(books);
    var popularPublished = popularAll.filter(function (b) { return b.status === 'published'; });
    var nonPopularPublished = books.filter(function (b) { return b.status === 'published' && !b.isPopular; });

    var q = String(st.search || '').trim().toLowerCase();
    var filtered = books.filter(function (b) {
      if (st.filter === 'published' && b.status !== 'published') return false;
      if (st.filter === 'popular' && !b.isPopular) return false;
      if (st.filter === 'coming_soon' && b.status !== 'coming_soon') return false;
      if (st.filter === 'hidden' && b.status !== 'hidden') return false;
      if (q) {
        var hay = (b.titleEn + ' ' + b.titleUr + ' ' + b.subtitleEn + ' ' + b.category + ' ' + b.id).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    st.container.innerHTML =
      '<div class="ae-abk-wrap">' +
        (st.error ? '<div class="ae-admin-alert is-error" role="alert">' + esc(st.error) + '</div>' : '') +
        (st.success ? '<div class="ae-admin-alert is-success" role="status">' + esc(st.success) + '</div>' : '') +

        '<div class="ae-abk-kpis">' +
          '<div class="ae-abk-kpi"><span class="ae-abk-kpi-val">' + books.length + '</span><span class="ae-abk-kpi-lbl' + uCls + '">' + esc(t('Total Catalog Books', 'کل کتب')) + '</span></div>' +
          '<div class="ae-abk-kpi"><span class="ae-abk-kpi-val">' + pubCount + '</span><span class="ae-abk-kpi-lbl' + uCls + '">' + esc(t('Published Live', 'شائع شدہ')) + '</span></div>' +
          '<div class="ae-abk-kpi"><span class="ae-abk-kpi-val">' + popularPublished.length + '</span><span class="ae-abk-kpi-lbl' + uCls + '">' + esc(t('Most Popular (Live)', 'مقبول ترین (لائیو)')) + '</span></div>' +
          '<div class="ae-abk-kpi"><span class="ae-abk-kpi-val">' + soonCount + '</span><span class="ae-abk-kpi-lbl' + uCls + '">' + esc(t('Coming Soon (Staged)', 'جلد دستیاب')) + '</span></div>' +
        '</div>' +

        // MOST POPULAR CONTROL PANEL
        '<section class="ae-abk-panel is-popular" data-admin-books-popular="1">' +
          '<div class="ae-abk-head">' +
            '<div>' +
              '<h3 class="' + uCls.trim() + '">' + esc(t('Most Popular Books Control', 'مقبول ترین کتب کا کنٹرول')) + '</h3>' +
              '<p class="ae-abk-sub' + uCls + '">' + esc(t('Choose which books appear in the Most Popular spotlight shelf and control their exact #1, #2, #3 ranking.', 'منتخب کریں کہ کون سی کتب مقبول ترین حصے میں نظر آئیں اور ان کی ترتیب (#1, #2, #3) متعین کریں۔')) + '</p>' +
            '</div>' +
            (nonPopularPublished.length
              ? '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
                  '<select id="ae-abk-add-pop-sel" class="ae-abk-select" aria-label="' + esc(t('Promote book to Most Popular', 'کتاب مقبول بنائیں')) + '">' +
                    '<option value="">' + esc(t('+ Pin Published Book to Popular...', '+ شائع شدہ کتاب مقبول بنائیں...')) + '</option>' +
                    nonPopularPublished.map(function (b) {
                      return '<option value="' + esc(b.id) + '">' + esc(t(b.titleEn, b.titleUr)) + '</option>';
                    }).join('') +
                  '</select>' +
                '</div>'
              : '') +
          '</div>' +

          (popularAll.length
            ? '<div class="ae-abk-pop-list">' +
                popularAll.map(function (b, pIdx) {
                  var isDraftWarn = b.status !== 'published';
                  return (
                    '<div class="ae-abk-pop-row" data-pop-row="' + esc(b.id) + '">' +
                      '<div class="ae-abk-pop-left">' +
                        '<span class="ae-abk-rank" dir="ltr">#' + (pIdx + 1) + '</span>' +
                        '<span class="ae-abk-swatch" style="background:' + esc(coverHex(b.coverStyle)) + ';"></span>' +
                        '<div style="min-width:0;">' +
                          '<div class="ae-abk-row-title' + uCls + '">' + esc(t(b.titleEn, b.titleUr)) + '</div>' +
                          '<div class="ae-abk-row-meta">' +
                            '<span class="ae-abk-pill is-pop">' + esc(t(b.popularTagEn || 'Most Popular', b.popularTagUr || 'مقبول ترین')) + '</span>' +
                            (isDraftWarn ? '<span class="ae-abk-pill is-soon">' + esc(t('Not Published Yet', 'ابھی شائع نہیں')) + '</span>' : '') +
                          '</div>' +
                        '</div>' +
                      '</div>' +
                      '<div class="ae-abk-actions">' +
                        '<button type="button" class="ae-abk-btn" data-pop-move="up" data-book-id="' + esc(b.id) + '"' + (pIdx === 0 ? ' disabled' : '') + ' aria-label="Move up">↑</button>' +
                        '<button type="button" class="ae-abk-btn" data-pop-move="down" data-book-id="' + esc(b.id) + '"' + (pIdx === popularAll.length - 1 ? ' disabled' : '') + ' aria-label="Move down">↓</button>' +
                        '<button type="button" class="ae-abk-btn is-danger' + uCls + '" data-pop-remove="' + esc(b.id) + '">' + esc(t('Remove', 'ہٹائیں')) + '</button>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>'
            : '<div style="font-size:0.84rem;color:var(--text-muted);">' + esc(t('No books are currently marked Most Popular. Toggle "Popular" on any published book below to feature it.', 'ابھی کوئی کتاب مقبول ترین منتخب نہیں ہے۔ نیچے کسی بھی کتاب پر مقبول سوئچ آن کریں۔')) + '</div>') +
        '</section>' +

        // FULL BOOKS LIBRARY CATALOG PANEL
        '<section class="ae-abk-panel">' +
          '<div class="ae-abk-head">' +
            '<div>' +
              '<h3 class="' + uCls.trim() + '">' + esc(t('Hazrath Peer Zulfiqar Books Catalog', 'کتبِ حضرت پیر ذوالفقار فہرست')) + '</h3>' +
              '<p class="ae-abk-sub' + uCls + '">' + esc(t('Launch 4 books now and publish staged books or add new volumes anytime.', 'ابھی ۴ کتب لائیو ہیں، کسی بھی وقت مزید کتب شائع یا شامل کریں۔')) + '</p>' +
            '</div>' +
            '<div class="ae-abk-actions">' +
              '<button type="button" class="ae-abk-btn is-primary' + uCls + '" id="ae-abk-add">' + esc(t('+ Add New Book', '+ نئی کتاب شامل کریں')) + '</button>' +
              '<button type="button" class="ae-abk-btn' + uCls + '" id="ae-abk-reset">' + esc(t('Restore Defaults', 'بنیادی بحال کریں')) + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="ae-abk-toolbar">' +
            '<div class="ae-abk-chips">' +
              [
                ['all', t('All (' + books.length + ')', 'تمام (' + books.length + ')')],
                ['published', t('Published (' + pubCount + ')', 'شائع شدہ (' + pubCount + ')')],
                ['popular', t('Most Popular (' + popularAll.length + ')', 'مقبول ترین (' + popularAll.length + ')')],
                ['coming_soon', t('Coming Soon (' + soonCount + ')', 'جلد دستیاب (' + soonCount + ')')],
                ['hidden', t('Hidden', 'پوشیدہ')]
              ].map(function (pair) {
                return '<button type="button" class="ae-abk-chip' + (st.filter === pair[0] ? ' is-active' : '') + uCls + '" data-abk-filter="' + pair[0] + '">' + esc(pair[1]) + '</button>';
              }).join('') +
            '</div>' +
            '<input type="search" id="ae-abk-search" value="' + esc(st.search) + '" placeholder="' + esc(t('Filter books...', 'کتب تلاش کریں...')) + '" style="min-height:38px;padding:0 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt,#f3ecdc);color:var(--text);font-size:0.84rem;min-width:190px;">' +
          '</div>' +

          (st.loading && !books.length
            ? '<div style="padding:20px;text-align:center;color:var(--text-muted);">' + esc(t('Loading books catalog...', 'کتب لوڈ ہو رہی ہیں...')) + '</div>'
            : '<div class="ae-abk-list">' +
                filtered.map(function (b) {
                  var realIdx = books.indexOf(b);
                  var statusCls = b.status === 'published' ? 'is-pub' : (b.status === 'coming_soon' ? 'is-soon' : 'is-hid');
                  var statusTxt = b.status === 'published' ? t('Published', 'شائع شدہ') : (b.status === 'coming_soon' ? t('Coming Soon', 'جلد دستیاب') : t('Hidden', 'پوشیدہ'));
                  return (
                    '<div class="ae-abk-row" data-abk-id="' + esc(b.id) + '">' +
                      '<div class="ae-abk-row-main">' +
                        '<span class="ae-abk-swatch" style="background:' + esc(coverHex(b.coverStyle)) + ';height:42px;width:16px;"></span>' +
                        '<div style="min-width:0;">' +
                          '<div class="ae-abk-row-title' + uCls + '">' + esc(t(b.titleEn, b.titleUr)) + '</div>' +
                          '<div class="ae-abk-row-meta">' +
                            '<span class="ae-abk-pill ' + statusCls + '">' + esc(statusTxt) + '</span>' +
                            '<span class="ae-abk-pill">' + esc(catLabel(b.category)) + '</span>' +
                            (b.isPopular ? '<span class="ae-abk-pill is-pop">★ #' + esc(String(b.popularOrder || 1)) + ' ' + esc(t('Popular', 'مقبول')) + '</span>' : '') +
                            (b.pdfUrlEn || b.pdfUrlUr ? '<span class="ae-abk-pill">PDF</span>' : '') +
                          '</div>' +
                        '</div>' +
                      '</div>' +
                      '<div class="ae-abk-actions">' +
                        '<label style="display:inline-flex;align-items:center;gap:6px;font-size:0.78rem;font-weight:700;cursor:pointer;">' +
                          '<input type="checkbox" data-abk-pop-toggle="' + esc(b.id) + '"' + (b.isPopular ? ' checked' : '') + ' style="width:17px;height:17px;">' +
                          '<span>' + esc(t('Popular', 'مقبول')) + '</span>' +
                        '</label>' +
                        '<select class="ae-abk-select" data-abk-status="' + esc(b.id) + '" aria-label="' + esc(t('Status for ' + b.titleEn, 'حیثیت')) + '">' +
                          '<option value="published"' + (b.status === 'published' ? ' selected' : '') + '>' + esc(t('Published', 'شائع شدہ')) + '</option>' +
                          '<option value="coming_soon"' + (b.status === 'coming_soon' ? ' selected' : '') + '>' + esc(t('Coming Soon', 'جلد دستیاب')) + '</option>' +
                          '<option value="hidden"' + (b.status === 'hidden' ? ' selected' : '') + '>' + esc(t('Hidden', 'پوشیدہ')) + '</option>' +
                        '</select>' +
                        '<button type="button" class="ae-abk-btn" data-abk-sort="up" data-idx="' + realIdx + '"' + (realIdx === 0 ? ' disabled' : '') + ' aria-label="Move up">↑</button>' +
                        '<button type="button" class="ae-abk-btn" data-abk-sort="down" data-idx="' + realIdx + '"' + (realIdx === books.length - 1 ? ' disabled' : '') + ' aria-label="Move down">↓</button>' +
                        '<button type="button" class="ae-abk-btn' + uCls + '" data-abk-edit="' + realIdx + '">' + esc(t('Edit', 'ترمیم')) + '</button>' +
                        (!b.isBuiltIn
                          ? '<button type="button" class="ae-abk-btn is-danger" data-abk-del="' + realIdx + '" aria-label="Delete">✕</button>'
                          : '') +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>') +
        '</section>' +

        (st.dirty
          ? '<div class="ae-abk-savebar" id="ae-abk-savebar">' +
              '<span style="font-weight:700;font-size:0.88rem;" class="' + uCls.trim() + '">' + esc(t('Unsaved changes to Books & Most Popular settings', 'کتب اور مقبول ترین ترتیبات میں غیر محفوظ تبدیلیاں')) + '</span>' +
              '<div class="ae-abk-actions">' +
                '<button type="button" class="ae-abk-btn" id="ae-abk-discard" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.35);">' + esc(t('Discard', 'منسوخ')) + '</button>' +
                '<button type="button" class="ae-abk-btn" id="ae-abk-save" style="background:#f3d796;color:#1b1406;border-color:#f3d796;"' + (st.saving ? ' disabled' : '') + '>' + esc(st.saving ? t('Saving...', 'محفوظ ہو رہا ہے...') : t('Save Live Changes', 'تبدیلیاں محفوظ کریں')) + '</button>' +
              '</div>' +
            '</div>'
          : '') +
      '</div>';

    bindEvents(st.container);
  }

  function findBookById(id) {
    for (var i = 0; i < st.draftBooks.length; i++) {
      if (st.draftBooks[i].id === id) return st.draftBooks[i];
    }
    return null;
  }

  function bindEvents(root) {
    var addBtn = root.querySelector('#ae-abk-add');
    if (addBtn) addBtn.addEventListener('click', function () { openBookEditorSheet(-1); });

    var resetBtn = root.querySelector('#ae-abk-reset');
    if (resetBtn) resetBtn.addEventListener('click', resetDefaults);

    var addPopSel = root.querySelector('#ae-abk-add-pop-sel');
    if (addPopSel) {
      addPopSel.addEventListener('change', function () {
        var id = addPopSel.value;
        if (!id) return;
        var bk = findBookById(id);
        if (bk) {
          bk.isPopular = true;
          bk.popularOrder = getPopularList(st.draftBooks).length + 1;
          markDirty();
          paint();
        }
      });
    }

    root.querySelectorAll('[data-pop-move]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dir = btn.getAttribute('data-pop-move');
        var id = btn.getAttribute('data-book-id');
        var pops = getPopularList(st.draftBooks);
        var idx = -1;
        for (var i = 0; i < pops.length; i++) { if (pops[i].id === id) { idx = i; break; } }
        var swapIdx = dir === 'up' ? idx - 1 : idx + 1;
        if (idx < 0 || swapIdx < 0 || swapIdx >= pops.length) return;
        var tmp = pops[idx].popularOrder;
        pops[idx].popularOrder = pops[swapIdx].popularOrder;
        pops[swapIdx].popularOrder = tmp;
        markDirty();
        paint();
      });
    });

    root.querySelectorAll('[data-pop-remove]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var bk = findBookById(btn.getAttribute('data-pop-remove'));
        if (!bk) return;
        bk.isPopular = false;
        markDirty();
        paint();
      });
    });

    root.querySelectorAll('[data-abk-pop-toggle]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var bk = findBookById(chk.getAttribute('data-abk-pop-toggle'));
        if (!bk) return;
        bk.isPopular = Boolean(chk.checked);
        if (bk.isPopular) bk.popularOrder = getPopularList(st.draftBooks).length + 1;
        markDirty();
        paint();
      });
    });

    root.querySelectorAll('[data-abk-status]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var bk = findBookById(sel.getAttribute('data-abk-status'));
        if (!bk) return;
        bk.status = sel.value;
        markDirty();
        paint();
      });
    });

    root.querySelectorAll('[data-abk-sort]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dir = btn.getAttribute('data-abk-sort');
        var idx = parseInt(btn.getAttribute('data-idx') || '-1', 10);
        var swap = dir === 'up' ? idx - 1 : idx + 1;
        if (idx < 0 || swap < 0 || swap >= st.draftBooks.length) return;
        var tmp = st.draftBooks[idx];
        st.draftBooks[idx] = st.draftBooks[swap];
        st.draftBooks[swap] = tmp;
        markDirty();
        paint();
      });
    });

    root.querySelectorAll('[data-abk-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openBookEditorSheet(parseInt(btn.getAttribute('data-abk-edit') || '-1', 10));
      });
    });

    root.querySelectorAll('[data-abk-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-abk-del') || '-1', 10);
        if (idx < 0 || idx >= st.draftBooks.length) return;
        st.draftBooks.splice(idx, 1);
        markDirty();
        paint();
      });
    });

    root.querySelectorAll('[data-abk-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        st.filter = btn.getAttribute('data-abk-filter') || 'all';
        paint();
      });
    });

    var searchEl = root.querySelector('#ae-abk-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        st.search = searchEl.value || '';
        var pos = searchEl.selectionStart || st.search.length;
        paint();
        var next = root.querySelector('#ae-abk-search');
        if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_) {} }
      });
    }

    var discardBtn = root.querySelector('#ae-abk-discard');
    if (discardBtn) {
      discardBtn.addEventListener('click', function () {
        st.draftBooks = cloneBooks(st.serverBooks);
        st.dirty = false;
        st.error = '';
        st.success = '';
        paint();
      });
    }

    var saveBtn = root.querySelector('#ae-abk-save');
    if (saveBtn) saveBtn.addEventListener('click', saveBooks);
  }

  global.AEAdminBooks = {
    mount: function (el) {
      st.container = el;
      paint();
      if (!st.loaded && !st.loading) loadBooks(false);
    },
    refresh: function () {
      return loadBooks(true);
    },
    reset: function () {
      st.loaded = false;
      st.loading = false;
      st.saving = false;
      st.dirty = false;
      st.serverBooks = [];
      st.draftBooks = [];
      st.error = '';
      st.success = '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
