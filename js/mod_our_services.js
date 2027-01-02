/*!
 * Al-Ehsan - Our Services Module
 * Registers view: 'our-services'
 * Fetches GET /api/services (cached in memory & localStorage) with rich
 * offline fallback cards, strict URL safety validation, and full EN/UR RTL
 * & 3-theme support.
 * Exposes: window.AEOurServices
 */
(function (global) {
  'use strict';

  var CACHE_KEY = 'ae_our_services_cache_v1';
  var CACHE_TTL_MS = 15 * 60 * 1000;

  var memCache = null;
  var memFetchedAt = 0;

  var FALLBACK_SERVICES = [
    {
      id: 'jamia-abi-hurairah',
      category: 'education',
      icon: 'school',
      titleEn: 'Jamia Abi Hurairah',
      titleUr: 'جامعہ ابی ہریرہ',
      descEn: 'Official Islamic seminary offering Dars-e-Nizami, Hifz-ul-Qur\'an, Tajweed, and authentic Hanafi scholarship.',
      descUr: 'مستند دینی درسگاہ جہاں درسِ نظامی، حفظِ قرآن، تجوید اور حنفی فقہ کی تعلیم دی جاتی ہے۔',
      url: 'https://www.jamiaabihurairah.com/',
      ctaEn: 'Open Website',
      ctaUr: 'ویب سائٹ کھولیں',
      badgeEn: 'Official Seminary',
      badgeUr: 'مستند جامعہ',
      sortOrder: 1
    },
    {
      id: 'khanqah-darul-ehsan',
      category: 'spiritual',
      icon: 'mosque',
      titleEn: 'Khanqah Darul Ehsan',
      titleUr: 'خانقاہ دارالاحسان',
      descEn: 'Naqshbandi Mujaddidi spiritual sanctuary for Tazkiyah, weekly Majalis, Sulooq guidance, and Rabt-e-Shaikh.',
      descUr: 'سلسلہ عالیہ نقشبندیہ مجددیہ کا روحانی مرکز برائے تزکیۂ نفس، ہفتہ وار مجالس اور سلوک کی رہنمائی۔',
      url: 'https://www.jamiaabihurairah.com/',
      ctaEn: 'Open Khanqah',
      ctaUr: 'خانقاہ دیکھیں',
      badgeEn: 'Spiritual Sanctuary',
      badgeUr: 'روحانی مرکز',
      sortOrder: 2
    },
    {
      id: 'official-bayanaat-youtube',
      category: 'media',
      icon: 'youtube',
      titleEn: 'Official Bayanaat YouTube Channel',
      titleUr: 'آفیشل بیانات یوٹیوب چینل',
      descEn: 'Watch and listen to official Bayanaat, Tafsir lessons, and Islahi discourses of Hazrat Maulana Syed Talha Qasmi (DB).',
      descUr: 'حضرت مولانا سید طلحہ قاسمی دامت برکاتہم کے مستند بیانات، دروسِ تفسیر اور اصلاحی مجالس سنیں۔',
      url: 'https://www.youtube.com/@hmstalhaqasmi',
      ctaEn: 'Open Channel',
      ctaUr: 'چینل کھولیں',
      badgeEn: 'Official Channel',
      badgeUr: 'آفیشل چینل',
      sortOrder: 3
    },
    {
      id: 'islamic-courses-maktab',
      category: 'education',
      icon: 'book',
      titleEn: 'Islamic Courses & Maktab',
      titleUr: 'اسلامی کورسز اور مکتب',
      descEn: 'Structured Qur\'an recitation, Noorani Qaida, foundational Fiqh, and Maktab learning programs for children and adults.',
      descUr: 'بچوں اور بڑوں کے لیے ناظرہ قرآن، نورانی قاعدہ، بنیادی فقہ اور منظم مکتب تعلیم کے پروگرام۔',
      url: 'https://www.jamiaabihurairah.com/',
      ctaEn: 'Open Programs',
      ctaUr: 'کورسز دیکھیں',
      badgeEn: 'Education',
      badgeUr: 'تعلیمی سلسلہ',
      sortOrder: 4
    },
    {
      id: 'official-support-guidance',
      category: 'support',
      icon: 'support',
      titleEn: 'Official Support & Guidance',
      titleUr: 'آفیشل تعاون اور رہنمائی',
      descEn: 'Reach the Khanqah and Jamia administration directly for admissions, service inquiries, and official guidance.',
      descUr: 'داخلہ، دینی خدمات اور باضابطہ رہنمائی کے لیے خانقاہ اور جامعہ کی انتظامیہ سے براہِ راست رابطہ کریں۔',
      url: 'mailto:info@jamiaabihurairah.com',
      ctaEn: 'Open Email',
      ctaUr: 'ای میل کھولیں',
      badgeEn: 'Direct Contact',
      badgeUr: 'براہِ راست رابطہ',
      sortOrder: 5
    }
  ];

  var CATEGORY_META = {
    all:       { en: 'All Services', ur: 'تمام خدمات' },
    spiritual: { en: 'Khanqah & Sulooq', ur: 'خانقاہ و سلوک' },
    education: { en: 'Education & Maktab', ur: 'تعلیم و مکتب' },
    media:     { en: 'Bayanaat & Media', ur: 'بیانات و میڈیا' },
    support:   { en: 'Support & Contact', ur: 'رابطہ و رہنمائی' }
  };

  var ICONS = {
    school: '<path d="M12 3L2 8l10 5 10-5-10-5z"/><path d="M6 10.5V16c0 1.8 2.7 3.2 6 3.2s6-1.4 6-3.2v-5.5"/><path d="M22 8v6"/>',
    mosque: '<path d="M4 20h16"/><path d="M6 20v-7a6 6 0 0 1 12 0v7"/><path d="M12 7V4"/><circle cx="12" cy="3.2" r="1"/><path d="M10 20v-4a2 2 0 0 1 4 0v4"/>',
    youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><polygon points="10 9.2 15.8 12 10 14.8" fill="currentColor" stroke="none"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5z"/><path d="M8 7.5h8M8 11.5h6"/>',
    support: '<path d="M4 12a8 8 0 0 1 16 0"/><rect x="2.5" y="12" width="3.5" height="6" rx="1.5"/><rect x="18" y="12" width="3.5" height="6" rx="1.5"/><path d="M18 18a4 4 0 0 1-4 4h-2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/>',
    external: '<path d="M14 4h6v6"/><path d="M10 14L20 4"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>'
  };

  function getAE() {
    return global.AE || null;
  }

  function isUr() {
    var AE = getAE();
    return Boolean(AE && typeof AE.isUr === 'function' && AE.isUr());
  }

  function t(en, ur) {
    return isUr() && ur ? ur : en;
  }

  function esc(s) {
    var AE = getAE();
    if (AE && typeof AE.esc === 'function') return AE.esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function urCls() {
    return isUr() ? ' ae-ur' : '';
  }

  function iconSvg(name, size) {
    var body = ICONS[name] || ICONS.globe;
    var sz = size || 20;
    return '<svg class="ae-svc-svg" viewBox="0 0 24 24" width="' + sz + '" height="' + sz +
      '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      body + '</svg>';
  }

  /**
   * Strict URL sanitizer: allows ONLY https://, http://, and mailto: URLs.
   * Rejects javascript:, data:, vbscript:, blob:, file:, protocol-relative, and control characters.
   */
  function isSafeUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return '';
    var trimmed = rawUrl.trim();
    if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return '';
    if (trimmed.indexOf('//') === 0) return '';

    if (/^mailto:/i.test(trimmed)) {
      var addrPart = trimmed.slice(7).split('?')[0].trim();
      if (!addrPart || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(addrPart)) return '';
      return trimmed;
    }

    if (!/^https?:\/\//i.test(trimmed)) return '';
    try {
      var parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
      if (!parsed.hostname) return '';
      return parsed.href;
    } catch (_) {
      return '';
    }
  }

  function extractDisplayHost(safeUrl) {
    if (!safeUrl) return '';
    if (/^mailto:/i.test(safeUrl)) {
      return safeUrl.slice(7).split('?')[0];
    }
    try {
      var u = new URL(safeUrl);
      return u.hostname.replace(/^www\./i, '') + (u.pathname && u.pathname !== '/' ? u.pathname : '');
    } catch (_) {
      return safeUrl;
    }
  }

  function normalizeServiceItem(raw, idx) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (raw.enabled === false || raw.active === false || raw.isActive === false) return null;

    var rawUrl = raw.url || raw.href || raw.link || '';
    var safeHref = isSafeUrl(String(rawUrl));
    if (!safeHref) return null;

    var titleEn = String(raw.titleEn || raw.title_en || raw.title || raw.name || '').trim();
    var titleUr = String(raw.titleUr || raw.title_ur || titleEn).trim();
    if (!titleEn && !titleUr) return null;

    var descEn = String(raw.descEn || raw.desc_en || raw.descriptionEn || raw.description_en || raw.description || raw.desc || '').trim();
    var descUr = String(raw.descUr || raw.desc_ur || raw.descriptionUr || raw.description_ur || descEn).trim();

    var rawCat = String(raw.category || 'spiritual').toLowerCase().trim();
    var cat = CATEGORY_META[rawCat] ? rawCat : 'spiritual';

    var rawIcon = String(raw.icon || '').toLowerCase().trim();
    if (!ICONS[rawIcon]) {
      if (safeHref.indexOf('youtube.com') !== -1 || safeHref.indexOf('youtu.be') !== -1) rawIcon = 'youtube';
      else if (/^mailto:/i.test(safeHref)) rawIcon = 'support';
      else if (cat === 'education') rawIcon = 'school';
      else if (cat === 'spiritual') rawIcon = 'mosque';
      else rawIcon = 'globe';
    }

    return {
      id: String(raw.id || ('svc_' + idx)),
      category: cat,
      icon: rawIcon,
      titleEn: titleEn || titleUr,
      titleUr: titleUr || titleEn,
      descEn: descEn,
      descUr: descUr,
      url: safeHref,
      ctaEn: String(raw.ctaEn || raw.cta_en || raw.ctaLabel || 'Open').trim(),
      ctaUr: String(raw.ctaUr || raw.cta_ur || 'کھولیں').trim(),
      badgeEn: String(raw.badgeEn || raw.badge_en || raw.badge || '').trim(),
      badgeUr: String(raw.badgeUr || raw.badge_ur || raw.badgeEn || raw.badge || '').trim(),
      sortOrder: Number.isFinite(Number(raw.sortOrder != null ? raw.sortOrder : raw.sort_order))
        ? Number(raw.sortOrder != null ? raw.sortOrder : raw.sort_order)
        : (idx + 1)
    };
  }

  function normalizeServiceList(rawList) {
    if (!Array.isArray(rawList)) return [];
    var seen = Object.create(null);
    var out = [];
    for (var i = 0; i < rawList.length; i++) {
      var item = normalizeServiceItem(rawList[i], i);
      if (!item || seen[item.id]) continue;
      seen[item.id] = true;
      out.push(item);
    }
    out.sort(function (a, b) { return a.sortOrder - b.sortOrder; });
    return out;
  }

  function readLocalCache() {
    try {
      if (!global.localStorage) return null;
      var raw = global.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items) && parsed.items.length) {
        var clean = normalizeServiceList(parsed.items);
        if (clean.length) {
          return { items: clean, fetchedAt: Number(parsed.fetchedAt) || 0 };
        }
      }
    } catch (_) {}
    return null;
  }

  function writeLocalCache(items) {
    try {
      if (!global.localStorage) return;
      global.localStorage.setItem(CACHE_KEY, JSON.stringify({
        items: items,
        fetchedAt: Date.now()
      }));
    } catch (_) {}
  }

  function getCachedOrFallback() {
    if (memCache && memCache.length) {
      return { items: memCache.slice(), source: 'memory', fetchedAt: memFetchedAt };
    }
    var local = readLocalCache();
    if (local && local.items.length) {
      memCache = local.items.slice();
      memFetchedAt = local.fetchedAt;
      return { items: local.items.slice(), source: 'cache', fetchedAt: local.fetchedAt };
    }
    return { items: normalizeServiceList(FALLBACK_SERVICES), source: 'fallback', fetchedAt: 0 };
  }

  function fetchServicesFromApi() {
    var apiPromise;
    if (global.AEAuth && typeof global.AEAuth.apiFetch === 'function') {
      apiPromise = global.AEAuth.apiFetch('/api/services', {
        method: 'GET',
        skipLockout: true,
        timeoutMs: 5000
      }).then(function (res) {
        if (!res || !res.ok || !res.data) return null;
        return res.data;
      });
    } else if (typeof global.fetch === 'function' && (!global.location || global.location.protocol !== 'file:')) {
      apiPromise = global.fetch('/api/services', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'same-origin'
      }).then(function (res) {
        if (!res || !res.ok) return null;
        return res.json().catch(function () { return null; });
      });
    } else {
      return Promise.resolve(null);
    }

    return apiPromise.then(function (payload) {
      if (!payload) return null;
      var rawArr = Array.isArray(payload)
        ? payload
        : (Array.isArray(payload.services) ? payload.services : (Array.isArray(payload.items) ? payload.items : null));
      if (!rawArr || !rawArr.length) return null;
      var normalized = normalizeServiceList(rawArr);
      if (!normalized.length) return null;
      memCache = normalized.slice();
      memFetchedAt = Date.now();
      writeLocalCache(normalized);
      return normalized;
    }).catch(function () {
      return null;
    });
  }

  function getServices(opts) {
    var force = Boolean(opts && opts.force);
    var current = getCachedOrFallback();
    if (!force && memCache && (Date.now() - memFetchedAt) < CACHE_TTL_MS) {
      return Promise.resolve({ items: memCache.slice(), source: 'memory' });
    }
    return fetchServicesFromApi().then(function (live) {
      if (live && live.length) {
        return { items: live, source: 'live' };
      }
      return { items: current.items, source: current.source };
    });
  }

  function injectServicesStyles() {
    if (!global.document || global.document.getElementById('ae-services-styles')) return;
    var css = [
      '@media (min-width:1024px){#ae-main[data-route="our-services"] > *{max-width:920px;}}',
      '.ae-svc-wrap{width:100%;max-width:920px;margin:0 auto;padding:2px 0 36px;display:flex;flex-direction:column;gap:14px;box-sizing:border-box;}',
      '.ae-svc-hero{position:relative;overflow:hidden;border-radius:var(--radius-lg,18px);background-color:var(--accent-emerald,#0c4a38);background-image:var(--hero-grad,linear-gradient(135deg,#0c4a38 0%,#155c47 62%,#704904 100%));color:#fffdf6;border:1px solid rgba(229,184,99,0.36);box-shadow:var(--shadow-md,0 8px 24px rgba(48,32,6,0.12));padding:18px 18px 16px;display:flex;flex-direction:column;gap:10px;}',
      '.ae-svc-hero::after{content:"";position:absolute;inset-inline-end:-36px;top:-36px;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,rgba(243,215,150,0.22) 0%,transparent 70%);pointer-events:none;}',
      '.ae-svc-hero-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;position:relative;z-index:1;}',
      '.ae-svc-hero-copy{flex:1 1 240px;min-width:0;display:flex;flex-direction:column;gap:4px;}',
      '.ae-svc-kicker{font-size:0.74rem;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#f3d796;}',
      '.ae-svc-kicker.ae-ur{font-size:0.95rem;letter-spacing:0;text-transform:none;font-weight:400;line-height:1.85;}',
      '.ae-svc-hero h1{margin:0;font-size:1.3rem;font-weight:800;line-height:1.25;color:#ffffff;}',
      '.ae-svc-hero h1.ae-ur{font-size:1.62rem;font-weight:400;line-height:1.9;}',
      '.ae-svc-hero p{margin:0;font-size:0.86rem;line-height:1.5;color:rgba(255,253,246,0.9);}',
      '.ae-svc-hero p.ae-ur{font-size:1.05rem;font-weight:400;line-height:2.05;}',
      '.ae-svc-refresh-btn{min-height:44px;min-width:44px;padding:0 14px;border-radius:999px;background:rgba(255,253,246,0.14);border:1px solid rgba(255,253,246,0.3);color:#fffdf6;font-size:0.82rem;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;position:relative;z-index:1;transition:background-color 0.16s ease;}',
      '.ae-svc-refresh-btn:hover{background:rgba(255,253,246,0.24);}',
      '.ae-svc-refresh-btn.ae-ur{font-weight:400;font-size:0.96rem;line-height:1.9;}',
      '.ae-svc-chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.ae-svc-chip{min-height:44px;padding:6px 14px;border-radius:999px;border:1px solid var(--border);background:var(--surface-alt,#f3ecdc);color:var(--text);font-size:0.82rem;font-weight:700;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color 0.15s ease,border-color 0.15s ease;}',
      '.ae-svc-chip.ae-ur{font-weight:400;font-size:0.98rem;line-height:1.9;padding:4px 14px;}',
      '.ae-svc-chip.is-active{background:var(--accent-emerald,#0c4a38);color:#ffffff;border-color:var(--accent-emerald,#0c4a38);}',
      '[data-theme="dark-luxury"] .ae-svc-chip.is-active{background:#e5b863;color:#071012;border-color:#e5b863;}',
      '.ae-svc-grid{display:grid;grid-template-columns:1fr;gap:12px;}',
      '@media (min-width:680px){.ae-svc-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;}}',
      '.ae-svc-card{background:var(--card-grad,var(--surface,#fffdf8));border:1px solid var(--border);border-radius:var(--radius-lg,18px);padding:16px;box-shadow:var(--shadow-card,var(--shadow-sm));display:flex;flex-direction:column;gap:12px;transition:transform 0.15s ease,box-shadow 0.15s ease,border-color 0.15s ease;}',
      '.ae-svc-card:hover{border-color:var(--border-hover,var(--accent));box-shadow:var(--shadow-card-hover,var(--shadow-md));transform:translateY(-1px);}',
      '.ae-svc-card-top{display:flex;align-items:flex-start;gap:12px;}',
      '.ae-svc-ico{width:46px;height:46px;border-radius:14px;flex:0 0 46px;background:var(--tile-icon-bg,rgba(112,73,4,0.09));border:1px solid var(--tile-icon-border,rgba(112,73,4,0.22));color:var(--accent,#704904);display:inline-flex;align-items:center;justify-content:center;}',
      '.ae-svc-head{min-width:0;flex:1 1 auto;display:flex;flex-direction:column;gap:4px;}',
      '.ae-svc-badge{align-self:flex-start;padding:2px 9px;border-radius:999px;background:var(--emerald-soft,rgba(12,74,56,0.11));color:var(--accent-emerald,#0c4a38);font-size:0.72rem;font-weight:700;line-height:1.35;}',
      '[data-theme="dark-luxury"] .ae-svc-badge{color:#9ae6c9;}',
      '.ae-svc-badge.ae-ur{font-weight:400;font-size:0.88rem;line-height:1.85;padding:1px 10px;}',
      '.ae-svc-title{margin:0;font-size:1.03rem;font-weight:800;color:var(--text);line-height:1.3;}',
      '.ae-svc-title.ae-ur{font-size:1.28rem;font-weight:400;line-height:1.95;}',
      '.ae-svc-desc{margin:0;font-size:0.87rem;line-height:1.56;color:var(--text-muted);flex:1 1 auto;}',
      '.ae-svc-desc.ae-ur{font-size:1.08rem;font-weight:400;line-height:2.05;}',
      '.ae-svc-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:10px;border-top:1px solid var(--border);flex-wrap:wrap;}',
      '.ae-svc-host{display:inline-flex;align-items:center;gap:5px;font-size:0.76rem;color:var(--text-muted);min-width:0;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr;}',
      '.ae-svc-cta{min-height:44px;padding:0 16px;border-radius:12px;background:var(--accent-emerald,#0c4a38);color:#ffffff;font-size:0.84rem;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid transparent;transition:opacity 0.15s ease,transform 0.12s ease;}',
      '.ae-svc-cta:hover{opacity:0.93;}',
      '.ae-svc-cta:active{transform:scale(0.98);}',
      '[data-theme="dark-luxury"] .ae-svc-cta{background:#e5b863;color:#071012;}',
      '.ae-svc-cta.ae-ur{font-weight:400;font-size:1rem;line-height:1.9;}',
      '.ae-svc-status{font-size:0.76rem;color:var(--text-muted);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.ae-svc-status.ae-ur{font-size:0.92rem;font-weight:400;line-height:1.9;}',
      '.ae-svc-svg{display:inline-block;flex-shrink:0;vertical-align:middle;}',
      'html.senior-mode .ae-svc-title,html[data-senior="on"] .ae-svc-title{font-size:1.18rem;}',
      'html.senior-mode .ae-svc-desc,html[data-senior="on"] .ae-svc-desc{font-size:1rem;}',
      'html.senior-mode .ae-svc-cta,html[data-senior="on"] .ae-svc-cta{min-height:50px;font-size:0.96rem;padding:0 20px;}',
      'html.senior-mode .ae-svc-chip,html[data-senior="on"] .ae-svc-chip{min-height:50px;font-size:0.94rem;}'
    ].join('\n');
    var st = global.document.createElement('style');
    st.id = 'ae-services-styles';
    st.textContent = css;
    global.document.head.appendChild(st);
  }

  function renderOurServices(root) {
    var AE = getAE();
    injectServicesStyles();
    if (AE && typeof AE.setTopbar === 'function') {
      AE.setTopbar({
        title: t('Our Services', 'ہماری خدمات'),
        productKey: 'services',
        showSearch: false
      });
    }

    var state = getCachedOrFallback();
    var activeCat = 'all';
    var loading = false;
    var destroyed = false;

    function buildCategories(items) {
      var present = Object.create(null);
      for (var i = 0; i < items.length; i++) {
        present[items[i].category] = true;
      }
      var cats = ['all'];
      var order = ['spiritual', 'education', 'media', 'support'];
      for (var j = 0; j < order.length; j++) {
        if (present[order[j]]) cats.push(order[j]);
      }
      return cats;
    }

    function paint() {
      if (destroyed || !root) return;
      var items = state.items || [];
      var cats = buildCategories(items);
      if (cats.indexOf(activeCat) === -1) activeCat = 'all';

      var filtered = activeCat === 'all'
        ? items
        : items.filter(function (s) { return s.category === activeCat; });

      var sourceLabel = state.source === 'live'
        ? t('Synced with Khanqah directory', 'خانقاہ ڈائریکٹری سے تازہ ترین')
        : t('Available offline', 'آف لائن دستیاب');

      root.innerHTML =
        '<div class="ae-svc-wrap">' +
          '<section class="ae-svc-hero">' +
            '<div class="ae-svc-hero-row">' +
              '<div class="ae-svc-hero-copy">' +
                '<div class="ae-svc-kicker' + urCls() + '">' + esc(t('Jamia Abi Hurairah & Khanqah Darul Ehsan', 'جامعہ ابی ہریرہ اور خانقاہ دارالاحسان')) + '</div>' +
                '<h1 class="' + urCls().trim() + '">' + esc(t('Our Services', 'ہماری خدمات')) + '</h1>' +
                '<p class="' + urCls().trim() + '">' + esc(t(
                  'Verified official portals, seminary programs, Bayanaat channels, and direct guidance links.',
                  'مستند دینی ویب سائٹس، تعلیمی پروگرام، آفیشل بیانات چینل اور براہِ راست رہنمائی کے لنکس۔'
                )) + '</p>' +
              '</div>' +
              '<button type="button" class="ae-svc-refresh-btn' + urCls() + '" id="ae-svc-refresh"' + (loading ? ' disabled' : '') + ' aria-label="' + esc(t('Refresh services', 'خدمات تازہ کریں')) + '">' +
                iconSvg('refresh', 16) +
                '<span>' + esc(loading ? t('Updating...', 'تازہ ہو رہا ہے...') : t('Refresh', 'تازہ کریں')) + '</span>' +
              '</button>' +
            '</div>' +
          '</section>' +

          (cats.length > 2
            ? '<div class="ae-svc-chips" role="group" aria-label="' + esc(t('Service categories', 'خدمات کے زمرے')) + '">' +
                cats.map(function (c) {
                  var meta = CATEGORY_META[c] || { en: c, ur: c };
                  var isAct = c === activeCat;
                  return '<button type="button" class="ae-svc-chip' + (isAct ? ' is-active' : '') + urCls() + '" data-svc-cat="' + esc(c) + '" aria-pressed="' + (isAct ? 'true' : 'false') + '">' +
                    esc(t(meta.en, meta.ur)) +
                  '</button>';
                }).join('') +
              '</div>'
            : '') +

          '<div class="ae-svc-status' + urCls() + '" role="status" aria-live="polite">' +
            '<span>' + esc(t(filtered.length + ' official service' + (filtered.length === 1 ? '' : 's'), filtered.length + ' مستند خدمات')) + '</span>' +
            '<span>' + esc(sourceLabel) + '</span>' +
          '</div>' +

          '<div class="ae-svc-grid">' +
            filtered.map(function (svc) {
              var isMail = /^mailto:/i.test(svc.url);
              var hostLabel = extractDisplayHost(svc.url);
              var targetAttrs = isMail ? 'rel="noopener noreferrer"' : 'target="_blank" rel="noopener noreferrer"';
              var badgeText = t(svc.badgeEn, svc.badgeUr);
              return (
                '<article class="ae-svc-card">' +
                  '<div class="ae-svc-card-top">' +
                    '<div class="ae-svc-ico" aria-hidden="true">' + iconSvg(svc.icon, 22) + '</div>' +
                    '<div class="ae-svc-head">' +
                      (badgeText ? '<span class="ae-svc-badge' + urCls() + '">' + esc(badgeText) + '</span>' : '') +
                      '<h2 class="ae-svc-title' + urCls() + '">' + esc(t(svc.titleEn, svc.titleUr)) + '</h2>' +
                    '</div>' +
                  '</div>' +
                  (svc.descEn || svc.descUr
                    ? '<p class="ae-svc-desc' + urCls() + '">' + esc(t(svc.descEn, svc.descUr)) + '</p>'
                    : '') +
                  '<div class="ae-svc-foot">' +
                    '<span class="ae-svc-host" title="' + esc(svc.url) + '">' +
                      iconSvg('external', 13) +
                      '<span>' + esc(hostLabel) + '</span>' +
                    '</span>' +
                    '<a class="ae-svc-cta' + urCls() + '" href="' + esc(svc.url) + '" ' + targetAttrs + '>' +
                      '<span>' + esc(t(svc.ctaEn || 'Open', svc.ctaUr || 'کھولیں')) + '</span>' +
                      iconSvg('external', 15) +
                    '</a>' +
                  '</div>' +
                '</article>'
              );
            }).join('') +
          '</div>' +
        '</div>';

      root.querySelectorAll('[data-svc-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeCat = btn.getAttribute('data-svc-cat') || 'all';
          paint();
        });
      });

      var refBtn = root.querySelector('#ae-svc-refresh');
      if (refBtn) {
        refBtn.addEventListener('click', function () {
          if (loading) return;
          loading = true;
          paint();
          getServices({ force: true }).then(function (res) {
            loading = false;
            if (res && Array.isArray(res.items) && res.items.length) {
              state = res;
            }
            paint();
            if (AE && typeof AE.toast === 'function') {
              AE.toast(res && res.source === 'live'
                ? t('Services directory updated.', 'خدمات کی فہرست تازہ ہو گئی۔')
                : t('Showing saved offline directory.', 'محفوظ شدہ آف لائن فہرست دکھائی جا رہی ہے۔'));
            }
          });
        });
      }
    }

    paint();

    // Background hydrate from /api/services without blocking initial paint
    getServices({ force: false }).then(function (res) {
      if (destroyed) return;
      if (res && Array.isArray(res.items) && res.items.length && res.source === 'live') {
        state = res;
        paint();
      }
    });

    return function cleanupOurServices() {
      destroyed = true;
    };
  }

  var AE = getAE();
  if (AE && typeof AE.registerView === 'function') {
    AE.registerView('our-services', renderOurServices);
  }

  global.AEOurServices = {
    FALLBACK_SERVICES: FALLBACK_SERVICES.slice(),
    isSafeUrl: isSafeUrl,
    getServices: getServices,
    refresh: function () { return getServices({ force: true }); }
  };
})(window);
