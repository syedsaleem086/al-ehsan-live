/*!
 * Al-Ehsan - Digital Hundi, Rahmat Group Announcements (7-Day Auto-Expiry),
 * Unified RG Online Payment Channel, Digital Receipts & Inbox Module
 * Registers views: 'hundi', 'announcements', 'inbox'
 * Exposes globals: window.AEHundi, window.AEAnnouncements, window.AEInbox
 */
(function (global) {
  'use strict';

  var AE = global.AE;
  if (!AE || typeof AE.registerView !== 'function') return;

  function fmVis(id) { var F = global.AEFeatures; return !F || typeof F.isVisible !== 'function' || F.isVisible(id); }
  function fmTitle(id, en, ur) { var F = global.AEFeatures; return F && typeof F.getTitle === 'function' ? F.getTitle(id, en, ur) : AE.t(en, ur); }
  function fmOrder(list, idKey) { var F = global.AEFeatures; return F && typeof F.applyList === 'function' ? F.applyList(list, idKey || 'fid') : list; }

  var SEVEN_DAYS_MS = (typeof global.AE_ANNOUNCEMENTS_TTL_MS === 'number' && global.AE_ANNOUNCEMENTS_TTL_MS > 0)
    ? global.AE_ANNOUNCEMENTS_TTL_MS
    : (7 * 24 * 60 * 60 * 1000);
  var SEED_ANCHOR_MS = Date.now();
  var MODAL_LOCK_ID = 'hundi-modal';

  var CURRENCIES = [
    { fid: 'hundi_cur_inr', code: 'INR', sym: '₹', en: 'INR ₹', ur: 'INR ₹' },
    { fid: 'hundi_cur_usd', code: 'USD', sym: '$', en: 'USD $', ur: 'USD $' },
    { fid: 'hundi_cur_sar', code: 'SAR', sym: '﷼', en: 'SAR ﷼', ur: 'SAR ﷼' }
  ];

  var CURRENCY_MAP = {};
  for (var ci = 0; ci < CURRENCIES.length; ci++) {
    CURRENCY_MAP[CURRENCIES[ci].code] = CURRENCIES[ci];
  }

  var FUNDS = [
    { fid: 'hundi_fund_sadaqa',  id: 'sadaqa',  en: 'Sadaqa',  ur: 'صدقہ' },
    { fid: 'hundi_fund_ahdiya',  id: 'ahdiya',  en: 'Ahdiya',  ur: 'اہدیہ' },
    { fid: 'hundi_fund_zakaat',  id: 'zakaat',  en: 'Zakaat',  ur: 'زکوٰۃ' },
    { fid: 'hundi_fund_khankah', id: 'khankah', en: 'Khankah', ur: 'خانقاہ' },
    { fid: 'hundi_fund_madrasa', id: 'madrasa', en: 'Madrasa', ur: 'مدرسہ' }
  ];

  var FUND_MAP = {};
  for (var fi = 0; fi < FUNDS.length; fi++) {
    FUND_MAP[FUNDS[fi].id] = FUNDS[fi];
  }
  // Backward-compatible alias for legacy 'atiya' records/receipts
  FUND_MAP.atiya = FUND_MAP.ahdiya;

  var PAYMENT_CHANNELS = [
    { fid: 'pay_channel_upi',  id: 'upi',  icon: 'qr',   en: 'UPI / Instant Pay', ur: 'یو پی آئی' },
    { fid: 'pay_channel_card', id: 'card', icon: 'card', en: 'Online Card',       ur: 'آن لائن کارڈ' },
    { fid: 'pay_channel_bank', id: 'bank', icon: 'bank', en: 'Bank / PayID',      ur: 'بینک / پے آئی ڈی' }
  ];

  // Exact 9 Sadaqa Occasion / Reason Chips from the Digital Hundi Sketch
  var SADAQA_REASONS = [
    { fid: 'hundi_occ_daily',         id: 'daily',         icon: 'sun',       en: 'Daily Sadaqa',                ur: 'روزانہ صدقہ' },
    { fid: 'hundi_occ_grateful',      id: 'grateful',      icon: 'sparkle',   en: 'Feeling Grateful / Niyamat',  ur: 'شکرگزاری / نعمت پر' },
    { fid: 'hundi_occ_happy',         id: 'happy',         icon: 'smile',     en: 'Happy',                       ur: 'خوشی کے موقع پر' },
    { fid: 'hundi_occ_good_news',     id: 'good_news',     icon: 'megaphone', en: 'Good News',                   ur: 'خوشخبری پر' },
    { fid: 'hundi_occ_before_ibadah', id: 'before_ibadah', icon: 'mosque',    en: 'Before Doing Ibadah',         ur: 'عبادت سے پہلے' },
    { fid: 'hundi_occ_travelling',    id: 'travelling',    icon: 'compass',   en: 'Travelling (Before Safar)',   ur: 'سفر سے پہلے' },
    { fid: 'hundi_occ_sickness',      id: 'sickness',      icon: 'heart',     en: 'During Sickness',             ur: 'بیماری و شفا کے لیے' },
    { fid: 'hundi_occ_sad',           id: 'sad',           icon: 'cloud',     en: 'Sad / Sad News',              ur: 'غم / افسوسناک خبر پر' },
    { fid: 'hundi_occ_feeling_low',   id: 'feeling_low',   icon: 'shield',    en: 'Feeling Low / Depressed',     ur: 'دل اداس / پریشانی میں' }
  ];

  var REASON_MAP = {};
  for (var ri = 0; ri < SADAQA_REASONS.length; ri++) {
    REASON_MAP[SADAQA_REASONS[ri].id] = SADAQA_REASONS[ri];
  }

  function getVisibleCurrencies() {
    if (!fmVis('hundi_currencies')) return [];
    return fmOrder(CURRENCIES, 'fid');
  }

  function getVisibleFunds() {
    if (!fmVis('hundi_funds')) return [];
    return fmOrder(FUNDS, 'fid');
  }

  function getVisiblePaymentChannels() {
    if (!fmVis('hundi_payment_channels')) return [];
    return fmOrder(PAYMENT_CHANNELS, 'fid');
  }

  function getVisibleReasons() {
    if (!fmVis('hundi_occasions')) return [];
    return fmOrder(SADAQA_REASONS, 'fid');
  }

  var ANN_CATEGORIES = [
    { fid: '',                          id: 'all',             en: 'All',               ur: 'تمام' },
    { fid: 'announcements_cat_majlis',  id: 'majlis',          en: 'Majlis & Events',   ur: 'مجالس و پروگرام' },
    { fid: 'announcements_cat_khankah', id: 'khankah_madrasa', en: 'Khankah & Madrasa', ur: 'خانقاہ و مدرسہ' },
    { fid: 'announcements_cat_safar',   id: 'safar',           en: 'Safar & Notice',    ur: 'سفر و اطلاع' }
  ];

  var ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    sparkle: '<path d="M12 2l2.3 6.5L21 11l-6.7 2.5L12 20l-2.3-6.5L3 11l6.7-2.5L12 2z"/>',
    smile: '<circle cx="12" cy="12" r="9.5"/><path d="M8.5 14.5c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/>',
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l4 4v-9l-4 1H4a1 1 0 0 0-1 1z"/><path d="M10 10l9-4v12l-9-4"/><path d="M19 9.5a2.5 2.5 0 0 1 0 5"/>',
    mosque: '<path d="M4 20h16"/><path d="M6 20v-7a6 6 0 0 1 12 0v7"/><path d="M12 7V4"/><circle cx="12" cy="3.2" r="1"/><path d="M10 20v-4a2 2 0 0 1 4 0v4"/>',
    compass: '<circle cx="12" cy="12" r="9.5"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/>',
    heart: '<path d="M20.4 4.8a5.2 5.2 0 0 0-7.4 0L12 5.8l-1-1a5.2 5.2 0 0 0-7.4 7.4l1 1L12 20.6l7.4-7.4 1-1a5.2 5.2 0 0 0 0-7.4z"/>',
    cloud: '<path d="M17.5 18H7a4.5 4.5 0 0 1-.5-8.97A6 6 0 0 1 18 10a4 4 0 0 1-.5 8z"/>',
    shield: '<path d="M12 2.5l7.5 3v6.2c0 4.6-3.2 8.4-7.5 9.8-4.3-1.4-7.5-5.2-7.5-9.8V5.5l7.5-3z"/><path d="M9.5 12.2l1.8 1.8 3.6-3.8"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3.2 2"/>',
    verified: '<circle cx="12" cy="12" r="9.5" fill="currentColor" fill-opacity="0.14"/><path d="M8.5 12.2l2.3 2.3 4.8-4.8" stroke-width="2.2"/>',
    whatsapp: '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20l1.2-4.2A8.5 8.5 0 1 1 20.5 11.5z"/><path d="M9.4 8.8c-.2-.5-.4-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.6s1.1 3 1.3 3.2c.2.2 2.2 3.4 5.4 4.6 2.6 1 3.2.8 3.7.7.6-.1 1.8-.7 2.1-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.4l-1.9-.9c-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.2-.4-2.3-1.4-.8-.7-1.4-1.6-1.6-1.9-.2-.3 0-.4.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.8-1.9z" fill="currentColor" stroke="none"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    receipt: '<path d="M5 3v18l2.5-1.6L10 21l2-1.6L14 21l2.5-1.6L19 21V3l-2.5 1.6L14 3l-2 1.6L10 3 7.5 4.6 5 3z"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4.5"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><line x1="2.5" y1="10" x2="21.5" y2="10"/><line x1="6.5" y1="15" x2="11" y2="15"/>',
    bank: '<path d="M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M2 18h20M12 3l9 5H3l9-5z"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 18v3"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    print: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    coins: '<ellipse cx="10" cy="7" rx="6" ry="3"/><path d="M4 7v5c0 1.66 2.69 3 6 3s6-1.34 6-3V7"/><path d="M4 12v5c0 1.66 2.69 3 6 3 1.4 0 2.69-.24 3.71-.64"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.3 13.3l7.4 4.4M15.7 6.3l-7.4 4.4"/>',
    ledger: '<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/>'
  };

  function ico(name, size, extraCls) {
    var sz = size || 18;
    var path = ICONS[name] || ICONS.sparkle;
    return '<svg class="ae-ha-svg' + (extraCls ? ' ' + extraCls : '') + '" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  // Runtime UI state (non-persisted)
  var ui = {
    hundiTab: 'pending',
    annCategory: 'all',
    inboxFilter: 'all',
    liveAnnFetched: false,
    liveAnnInFlight: false,
    liveLedgerRows: [],
    liveLedgerFetched: false,
    activeModalEl: null,
    activeModalEsc: null,
    ledgerExpanded: false,
    lastDropAnimAt: 0
  };

  // =========================================================================
  // 1. STATE INITIALIZATION & HELPERS
  // =========================================================================

  function getPaymentConfig() {
    var cfg = global.AE_RG_PAYMENT_CONFIG;
    if (cfg && typeof cfg === 'object') return cfg;
    return {
      orgNameEn: 'Rahmat Group Official',
      orgNameUr: 'رحمت گروپ آفیشل',
      khankahNameEn: 'Khankah Darul Ehsan & Madrasa Trust',
      khankahNameUr: 'خانقاہ دارالاحسان و مدرسہ ٹرسٹ',
      upiId: 'rahmatgroup@upi',
      upiPayeeName: 'Rahmat Group Khankah',
      upiConfigurableNoteEn: 'Rahmat Group UPI',
      upiConfigurableNoteUr: 'رحمت گروپ یو پی آئی',
      bankName: 'Rahmat Group Welfare & Khankah Treasury',
      accountName: 'Rahmat Group Khankah Darul Ehsan',
      accountNumber: 'RG-TRUST-0048-9210',
      ifscOrBsb: 'RGIF0001086 / PayID: donations@rahmatgroup.org',
      bankConfigurableNoteEn: 'Bank / PayID Details',
      bankConfigurableNoteUr: 'بینک / پے آئی ڈی تفصیلات',
      receiptPrefix: 'RG',
      supportEmail: 'receipts@rahmatgroup.org',
      gatewayLabelEn: 'Secure Online Payment',
      gatewayLabelUr: 'محفوظ آن لائن ادائیگی'
    };
  }

  var receiptTokenMemory = Object.create(null);

  function ensureHundiState() {
    if (!AE.state.hundi || typeof AE.state.hundi !== 'object' || Array.isArray(AE.state.hundi)) {
      AE.state.hundi = {};
    }
    var h = AE.state.hundi;
    if (!CURRENCY_MAP[h.currency]) h.currency = 'INR';
    if (!REASON_MAP[h.selectedReason]) h.selectedReason = 'daily';
    if (h.selectedFund === 'atiya') h.selectedFund = 'ahdiya';
    if (!FUND_MAP[h.selectedFund]) h.selectedFund = 'sadaqa';
    if (!Array.isArray(h.entries)) {
      h.entries = [];
    } else {
      h.entries = h.entries.filter(function (e) {
        return e && typeof e === 'object' && !Array.isArray(e);
      }).map(function (e) {
        var amt = Math.round((Number(e.amount) || 0) * 100) / 100;
        return Object.assign({}, e, {
          amount: isFinite(amt) && amt >= 0 ? amt : 0,
          currency: CURRENCY_MAP[e.currency] ? e.currency : 'INR',
          fund: FUND_MAP[e.fund] ? e.fund : 'sadaqa',
          reason: REASON_MAP[e.reason] ? e.reason : 'daily',
          note: typeof e.note === 'string' ? e.note : ''
        });
      });
    }
    if (!Array.isArray(h.transfers)) {
      h.transfers = [];
    } else {
      h.transfers = h.transfers.filter(function (tr) {
        return tr && typeof tr === 'object' && !Array.isArray(tr);
      }).map(function (tr) {
        var amt = Math.round((Number(tr.amount) || 0) * 100) / 100;
        return Object.assign({}, tr, {
          amount: isFinite(amt) && amt >= 0 ? amt : 0,
          currency: CURRENCY_MAP[tr.currency] ? tr.currency : 'INR',
          channel: typeof tr.channel === 'string' ? tr.channel : 'upi'
        });
      });
    }
    if (!h.reminder || typeof h.reminder !== 'object') {
      h.reminder = { enabled: true, time: '07:30', lastNotifiedDate: '', bannerDismissedDate: '', demoPreview: false };
    }
    if (typeof h.reminder.enabled !== 'boolean') h.reminder.enabled = true;
    if (typeof h.reminder.time !== 'string' || !/^\d{2}:\d{2}$/.test(h.reminder.time)) h.reminder.time = '07:30';
    if (typeof h.reminder.lastNotifiedDate !== 'string') h.reminder.lastNotifiedDate = '';
    if (typeof h.reminder.bannerDismissedDate !== 'string') h.reminder.bannerDismissedDate = '';
    if (typeof h.reminder.demoPreview !== 'boolean') h.reminder.demoPreview = false;

    if (!h.donor || typeof h.donor !== 'object') {
      h.donor = { name: '', email: '' };
    }
    if (!h.donor.name && AE.state.profile && AE.state.profile.name && AE.state.profile.name !== 'Seeker of Ihsan') {
      h.donor.name = AE.state.profile.name;
    }
    return h;
  }

  function ensureAnnState() {
    if (!AE.state.announcements || typeof AE.state.announcements !== 'object') {
      AE.state.announcements = {};
    }
    var a = AE.state.announcements;
    if (!Array.isArray(a.customItems)) a.customItems = [];
    if (!Array.isArray(a.liveItems)) a.liveItems = [];
    if (!Array.isArray(a.readIds)) a.readIds = [];
    if (typeof a.lastFetchedAt !== 'number') a.lastFetchedAt = 0;

    // Auto-prune expired stored custom & live announcements strictly (> 7 days)
    var now = Date.now();
    var beforeC = a.customItems.length;
    var beforeL = a.liveItems.length;
    a.customItems = a.customItems.filter(function (it) { return isAnnouncementActive(it, now); });
    a.liveItems = a.liveItems.filter(function (it) { return isAnnouncementActive(it, now); });
    if (a.customItems.length !== beforeC || a.liveItems.length !== beforeL) {
      saveState();
    }
    return a;
  }

  function ensureInboxState() {
    if (!AE.state.inbox || typeof AE.state.inbox !== 'object' || Array.isArray(AE.state.inbox)) {
      AE.state.inbox = {};
    }
    var ib = AE.state.inbox;
    if (!Array.isArray(ib.messages)) {
      ib.messages = [];
    } else {
      ib.messages = ib.messages.filter(function (m) {
        return m && typeof m === 'object' && !Array.isArray(m);
      }).map(function (m) {
        var amt = Math.round((Number(m.amount) || 0) * 100) / 100;
        var cleanMsg = Object.assign({}, m, {
          amount: isFinite(amt) && amt >= 0 ? amt : 0,
          currency: CURRENCY_MAP[m.currency] ? m.currency : 'INR',
          fundCategory: FUND_MAP[m.fundCategory] ? m.fundCategory : 'sadaqa',
          channel: typeof m.channel === 'string' && m.channel ? m.channel : 'upi',
          receiptId: typeof m.receiptId === 'string' && m.receiptId ? m.receiptId : uid('RG')
        });
        if (cleanMsg.accessToken) {
          receiptTokenMemory[cleanMsg.receiptId] = cleanMsg.accessToken;
          delete cleanMsg.accessToken;
        }
        return cleanMsg;
      });
    }
    return ib;
  }

  function saveState() {
    try {
      var res = AE.save();
      if (res === false) {
        AE.toast(AE.t('Device storage is full - changes could not be saved.', 'اسٹوریج بھر گیا ہے - تبدیلی محفوظ نہیں ہو سکی۔'));
        return false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function localDateKeyFromIso(isoOrMs) {
    if (!isoOrMs) return '';
    var d = new Date(isoOrMs);
    if (isNaN(d.getTime())) return String(isoOrMs).slice(0, 10);
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function todayKey() {
    if (typeof AE.todayIso === 'function') return AE.todayIso();
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function isMashaikhAccess() {
    try {
      if (typeof AE.isMashaikhAccess === 'function' && Boolean(AE.isMashaikhAccess())) return true;
      if (global.AEAuth && typeof global.AEAuth.hasPermission === 'function' && global.AEAuth.hasPermission('AlEhsan::sulooq_mashaikh')) return true;
      if (global.AEAuth && typeof global.AEAuth.isSuperAdmin === 'function' && global.AEAuth.isSuperAdmin()) return true;
      return false;
    } catch (_) {
      return false;
    }
  }

  function canPostAnnouncements() {
    try {
      if (isMashaikhAccess()) return true;
      return Boolean(global.AEAuth && typeof global.AEAuth.hasPermission === 'function' && global.AEAuth.hasPermission('AlEhsan::announcements_create'));
    } catch (_) {
      return false;
    }
  }

  function canViewHundiLedger() {
    try {
      if (isMashaikhAccess()) return true;
      return Boolean(global.AEAuth && typeof global.AEAuth.hasPermission === 'function' && global.AEAuth.hasPermission('AlEhsan::hundi_view'));
    } catch (_) {
      return false;
    }
  }

  function urCls() {
    return AE.isUr() ? ' ae-ur' : '';
  }

  function fmtMoney(amount, currencyCode) {
    var cur = CURRENCY_MAP[currencyCode] || CURRENCY_MAP.INR;
    var num = Math.round((Number(amount) || 0) * 100) / 100;
    var str = num.toLocaleString('en-US', {
      minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
      maximumFractionDigits: 2
    });
    return cur.sym + str;
  }

  function fmtDateTime(isoOrMs) {
    var dt = typeof isoOrMs === 'number' ? new Date(isoOrMs) : new Date(isoOrMs || Date.now());
    if (isNaN(dt.getTime())) return '';
    try {
      return dt.toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (_) {
      return dt.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function fmtShortDate(isoOrMs) {
    var dt = typeof isoOrMs === 'number' ? new Date(isoOrMs) : new Date(isoOrMs || Date.now());
    if (isNaN(dt.getTime())) return '';
    try {
      return dt.toLocaleDateString(AE.isUr() ? 'ur-PK' : 'en-GB', {
        day: 'numeric',
        month: 'short'
      });
    } catch (_) {
      return dt.toISOString().slice(0, 10);
    }
  }

  function getFundLabel(fundId) {
    var f = FUND_MAP[fundId] || FUND_MAP.sadaqa;
    return fmTitle(f.fid, f.en, f.ur);
  }

  function getReasonLabel(reasonId) {
    var r = REASON_MAP[reasonId] || REASON_MAP.daily;
    return fmTitle(r.fid, r.en, r.ur);
  }

  function getChannelLabel(channelId) {
    if (channelId === 'card') return fmTitle('pay_channel_card', 'Online Card', 'آن لائن کارڈ');
    if (channelId === 'bank') return fmTitle('pay_channel_bank', 'Bank Transfer / PayID', 'بینک ٹرانسفر / پے آئی ڈی');
    return fmTitle('pay_channel_upi', 'UPI / Instant Pay', 'یو پی آئی / فوری ادائیگی');
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function generateLocalReceiptId() {
    var d = new Date();
    var y = d.getUTCFullYear();
    var m = String(d.getUTCMonth() + 1).padStart(2, '0');
    var day = String(d.getUTCDate()).padStart(2, '0');
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var suf = '';
    for (var i = 0; i < 4; i++) {
      suf += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return 'RG-' + y + m + day + '-' + suf;
  }

  function generateLocalTxRef(channel) {
    var prefix = channel === 'upi' ? 'UPI' : (channel === 'bank' ? 'BNK' : 'PAY');
    var rand = Math.random().toString(16).slice(2, 10).toUpperCase();
    return prefix + '-' + rand;
  }

  function copyStr(text, label) {
    if (typeof AE.copyText === 'function') {
      AE.copyText(text, label);
      return;
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
        AE.toast(AE.t('Copied: ' + (label || text), 'کاپی ہو گیا'));
      }
    } catch (_) {}
  }

  // =========================================================================
  // 2. MODAL SCROLL LOCK & OVERLAY ENGINE
  // =========================================================================

  function lockModalScroll() {
    if (typeof AE.lockBodyScroll === 'function') {
      try { AE.lockBodyScroll(MODAL_LOCK_ID); return; } catch (_) {}
    }
    document.documentElement.classList.add('ae-scroll-lock');
    if (document.body) document.body.classList.add('ae-scroll-lock');
  }

  function unlockModalScroll() {
    if (typeof AE.unlockBodyScroll === 'function') {
      try { AE.unlockBodyScroll(MODAL_LOCK_ID); return; } catch (_) {}
    }
    document.documentElement.classList.remove('ae-scroll-lock');
    if (document.body) document.body.classList.remove('ae-scroll-lock');
  }

  function closeActiveModal(opts) {
    var o = opts || {};
    if (ui.activeModalAbort) {
      try { ui.activeModalAbort.abort(); } catch (_) {}
      ui.activeModalAbort = null;
    }
    if (ui.activeModalEsc) {
      document.removeEventListener('keydown', ui.activeModalEsc);
      ui.activeModalEsc = null;
    }
    if (ui.activeModalBackHandler && typeof AE.clearBackHandler === 'function') {
      AE.clearBackHandler(ui.activeModalBackHandler);
      ui.activeModalBackHandler = null;
    }
    if (ui.activeModalEl && ui.activeModalEl.parentNode) {
      ui.activeModalEl.parentNode.removeChild(ui.activeModalEl);
    }
    ui.activeModalEl = null;
    unlockModalScroll();
    if (ui.modalHistPushed) {
      ui.modalHistPushed = false;
      if (!o.silentHistory && typeof AE.popHistoryStep === 'function') {
        AE.popHistoryStep(1);
      }
    }
    var prevFocus = ui.activeModalOpener;
    ui.activeModalOpener = null;
    if (prevFocus && document.contains(prevFocus) && typeof prevFocus.focus === 'function') {
      try { prevFocus.focus(); } catch (_) {}
    }
  }

  function openModal(opts) {
    closeActiveModal({ silentHistory: true });
    ui.activeModalOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    var titleId = uid('ae-hundi-modal-title');
    var overlay = document.createElement('div');
    overlay.className = 'ae-hundi-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', titleId);

    overlay.innerHTML =
      '<div class="ae-hundi-modal-card" tabindex="-1">' +
        '<div class="ae-hundi-modal-head">' +
          '<h3 id="' + titleId + '" class="ae-hundi-modal-title' + urCls() + '">' +
            (opts.icon ? ico(opts.icon, 20) : '') +
            '<span>' + AE.esc(opts.title || '') + '</span>' +
          '</h3>' +
          '<button type="button" class="ae-hundi-modal-close" data-modal-close="1" aria-label="' + AE.esc(AE.t('Close', 'بند کریں')) + '">' + ico('close', 18) + '</button>' +
        '</div>' +
        '<div class="ae-hundi-modal-body">' + (opts.bodyHtml || '') + '</div>' +
        (opts.footHtml ? '<div class="ae-hundi-modal-foot">' + opts.footHtml + '</div>' : '') +
      '</div>';

    document.body.appendChild(overlay);
    ui.activeModalEl = overlay;
    lockModalScroll();

    if (typeof AE.pushHistoryStep === 'function') {
      AE.pushHistoryStep('hundi-modal');
      ui.modalHistPushed = true;
    }
    if (typeof AE.registerBackHandler === 'function') {
      ui.activeModalBackHandler = function (fromPopState) {
        if (!ui.activeModalEl) return false;
        closeActiveModal({ silentHistory: Boolean(fromPopState) });
        return true;
      };
      AE.registerBackHandler(ui.activeModalBackHandler);
    }

    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay || ev.target.closest('[data-modal-close]')) {
        closeActiveModal();
      }
    });

    ui.activeModalEsc = function (ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        closeActiveModal();
        return;
      }
      if (ev.key === 'Tab' && ui.activeModalEl) {
        var focusables = Array.prototype.slice.call(
          ui.activeModalEl.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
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
    document.addEventListener('keydown', ui.activeModalEsc);

    if (typeof opts.onMount === 'function') {
      opts.onMount(overlay);
    }
    var initFocus = overlay.querySelector('.ae-hundi-modal-close') || overlay.querySelector('.ae-hundi-modal-card');
    if (initFocus && typeof initFocus.focus === 'function') {
      try { initFocus.focus(); } catch (_) {}
    }
    return overlay;
  }

  // =========================================================================
  // 3. STRICT 7-DAY AUTO-EXPIRY ANNOUNCEMENTS ENGINE
  // =========================================================================

  function normalizeAnnouncement(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var pub = 0;
    if (typeof raw.publishedAt === 'number' && isFinite(raw.publishedAt)) {
      pub = raw.publishedAt;
    } else if (typeof raw.publishedAt === 'string' && raw.publishedAt) {
      pub = Date.parse(raw.publishedAt);
    } else if (typeof raw.daysAgo === 'number' && isFinite(raw.daysAgo)) {
      pub = Math.round(SEED_ANCHOR_MS - raw.daysAgo * 86400000);
    }
    if (!pub || !isFinite(pub)) return null;

    var rawExp = 0;
    if (typeof raw.expiresAt === 'number' && isFinite(raw.expiresAt)) {
      rawExp = raw.expiresAt;
    } else if (typeof raw.expiresAt === 'string' && raw.expiresAt) {
      rawExp = Date.parse(raw.expiresAt);
    }
    var exp = (rawExp && isFinite(rawExp)) ? Math.min(rawExp, pub + SEVEN_DAYS_MS) : (pub + SEVEN_DAYS_MS);

    return {
      id: String(raw.id || uid('rg-ann')),
      category: String(raw.category || 'majlis'),
      pinned: Boolean(raw.pinned),
      arabicOpening: String(raw.arabicOpening || ''),
      titleEn: String(raw.titleEn || raw.titleUr || ''),
      titleUr: String(raw.titleUr || raw.titleEn || ''),
      bodyEn: String(raw.bodyEn || raw.bodyUr || ''),
      bodyUr: String(raw.bodyUr || raw.bodyEn || ''),
      senderEn: String(raw.senderEn || 'Khankah Admin'),
      senderUr: String(raw.senderUr || 'انتظامیہ خانقاہ'),
      sourceLabelEn: String(raw.sourceLabelEn || 'Official Notice · Admin'),
      sourceLabelUr: String(raw.sourceLabelUr || 'دفتری اعلان · انتظامیہ'),
      paymentEnabled: Boolean(raw.paymentEnabled),
      paymentFund: FUND_MAP[raw.paymentFund] ? raw.paymentFund : (raw.category === 'madrasa' ? 'madrasa' : 'khankah'),
      defaultCurrency: CURRENCY_MAP[raw.defaultCurrency] ? raw.defaultCurrency : 'INR',
      suggestedAmounts: Array.isArray(raw.suggestedAmounts) && raw.suggestedAmounts.length
        ? raw.suggestedAmounts.map(Number).filter(function (n) { return isFinite(n) && n > 0; })
        : [100, 500, 1000, 2500],
      publishedAt: pub,
      expiresAt: exp,
      source: String(raw.source || 'seed')
    };
  }

  function isAnnouncementActive(item, nowMs) {
    var norm = (item && typeof item.publishedAt === 'number' && typeof item.expiresAt === 'number')
      ? item
      : normalizeAnnouncement(item);
    if (!norm) return false;
    var now = nowMs || Date.now();
    return norm.expiresAt > now && (now - norm.publishedAt) < SEVEN_DAYS_MS;
  }

  function collectMergedAnnouncements() {
    var annState = ensureAnnState();
    var map = Object.create(null);
    var seeds = Array.isArray(global.AE_ANNOUNCEMENTS_SEED) ? global.AE_ANNOUNCEMENTS_SEED : [];

    for (var i = 0; i < seeds.length; i++) {
      var s = normalizeAnnouncement(seeds[i]);
      if (s) map[s.id] = s;
    }
    for (var j = 0; j < annState.liveItems.length; j++) {
      var l = normalizeAnnouncement(annState.liveItems[j]);
      if (l) map[l.id] = l;
    }
    for (var k = 0; k < annState.customItems.length; k++) {
      var c = normalizeAnnouncement(annState.customItems[k]);
      if (c) map[c.id] = c;
    }

    var now = Date.now();
    var active = [];
    var expiredCount = 0;
    var keys = Object.keys(map);
    for (var m = 0; m < keys.length; m++) {
      var item = map[keys[m]];
      if (isAnnouncementActive(item, now)) {
        active.push(item);
      } else {
        expiredCount++;
      }
    }

    active.sort(function (a, b) {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.publishedAt - a.publishedAt;
    });

    return { active: active, expiredCount: expiredCount };
  }

  function getActiveAnnouncements() {
    return collectMergedAnnouncements().active;
  }

  function getExpiredFilteredCount() {
    return collectMergedAnnouncements().expiredCount;
  }

  function getAnnouncementsUnreadCount() {
    var annState = ensureAnnState();
    var readSet = Object.create(null);
    for (var i = 0; i < annState.readIds.length; i++) readSet[annState.readIds[i]] = true;
    var list = getActiveAnnouncements();
    var unread = 0;
    for (var j = 0; j < list.length; j++) {
      if (!readSet[list[j].id]) unread++;
    }
    return unread;
  }

  function markAnnouncementRead(id, skipRerender) {
    var annState = ensureAnnState();
    if (annState.readIds.indexOf(id) === -1) {
      annState.readIds.push(id);
      if (annState.readIds.length > 200) annState.readIds = annState.readIds.slice(-200);
      saveState();
      updateBadges();
      if (!skipRerender && isCurrentRoute('announcements')) {
        AE.rerender(true);
      }
    }
  }

  function markAllAnnouncementsRead() {
    var annState = ensureAnnState();
    var list = getActiveAnnouncements();
    var changed = false;
    for (var i = 0; i < list.length; i++) {
      if (annState.readIds.indexOf(list[i].id) === -1) {
        annState.readIds.push(list[i].id);
        changed = true;
      }
    }
    if (changed) {
      saveState();
      updateBadges();
    }
  }

  function formatExpiryCountdown(expiresAt) {
    var ms = Math.max(0, expiresAt - Date.now());
    var days = Math.floor(ms / 86400000);
    var hours = Math.floor((ms % 86400000) / 3600000);
    var mins = Math.max(1, Math.floor((ms % 3600000) / 60000));
    if (days > 0) {
      return AE.t(
        'Expires in ' + days + 'd',
        days + ' دن باقی'
      );
    }
    if (hours > 0) {
      return AE.t(
        'Expires in ' + hours + 'h',
        hours + ' گھنٹے باقی'
      );
    }
    return AE.t(
      'Expires in ' + mins + 'm',
      mins + ' منٹ باقی'
    );
  }

  function hasEdgeApi() {
    try {
      var h = (global.location && global.location.hostname) || '';
      var p = (global.location && global.location.protocol) || '';
      if (global.AEAuth) {
        if (typeof global.AEAuth.getApiBase === 'function' && global.AEAuth.getApiBase()) {
          return true;
        }
        if ((p === 'http:' || p === 'https:') && h !== 'appassets.androidplatform.net') {
          return true;
        }
        return false;
      }
      if (p !== 'http:' && p !== 'https:') return false;
      if (h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h === 'appassets.androidplatform.net' || /\.me$/i.test(h)) {
        return false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function edgeApiJson(path, opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var method = String(o.method || 'GET').toUpperCase();
    var isMutating = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
    if (global.AEAuth && typeof global.AEAuth.apiFetch === 'function') {
      return global.AEAuth.apiFetch(path, {
        method: method,
        headers: o.headers,
        body: o.body,
        signal: o.signal,
        skipLockout: true
      }).then(function (res) {
        return (res && res.ok && res.data && typeof res.data === 'object') ? res.data : null;
      });
    }
    var headers = Object.assign({ Accept: 'application/json' }, o.headers || {});
    if (isMutating) headers['X-AE-CSRF'] = '1';
    var fetchOpts = {
      method: method,
      headers: headers,
      credentials: 'same-origin',
      signal: o.signal
    };
    if (o.body !== undefined && method !== 'GET' && method !== 'HEAD') {
      if (typeof o.body === 'object' && o.body !== null) {
        headers['Content-Type'] = 'application/json';
        fetchOpts.body = JSON.stringify(o.body);
      } else {
        fetchOpts.body = o.body;
      }
    }
    return fetch(path, fetchOpts).then(function (res) {
      if (!res || !res.ok) return null;
      var ct = (res.headers && res.headers.get('content-type')) || '';
      if (ct.indexOf('json') === -1) return null;
      return res.json();
    });
  }

  function refreshLiveAnnouncements(force) {
    if (ui.liveAnnInFlight) return Promise.resolve(false);
    var annState = ensureAnnState();
    if (!force && ui.liveAnnFetched && (Date.now() - annState.lastFetchedAt) < 120000) {
      return Promise.resolve(false);
    }
    if (typeof fetch !== 'function' || !hasEdgeApi()) return Promise.resolve(false);

    ui.liveAnnInFlight = true;
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { try { controller.abort(); } catch (_) {} }, 4000) : null;

    return edgeApiJson('/api/announcements', {
      method: 'GET',
      signal: controller ? controller.signal : undefined
    }).then(function (data) {
      if (data && data.ok && Array.isArray(data.items)) {
        var now = Date.now();
        var validLive = [];
        for (var i = 0; i < data.items.length; i++) {
          var norm = normalizeAnnouncement(data.items[i]);
          if (norm && isAnnouncementActive(norm, now)) {
            validLive.push(norm);
          }
        }
        annState.liveItems = validLive;
        annState.lastFetchedAt = now;
        ui.liveAnnFetched = true;
        saveState();
        updateBadges();
        if (isCurrentRoute('announcements') && !ui.activeModalEl) {
          AE.rerender(true);
        }
        return true;
      }
      return false;
    }).catch(function () {
      return false;
    }).finally(function () {
      if (timer) clearTimeout(timer);
      ui.liveAnnInFlight = false;
    });
  }

  // =========================================================================
  // 4. DIGITAL HUNDI CALCULATIONS & MORNING REMINDER ENGINE
  // =========================================================================

  function computeHundiStats(currencyCode) {
    var h = ensureHundiState();
    var cur = CURRENCY_MAP[currencyCode] ? currencyCode : h.currency;
    var today = todayKey();
    var now = new Date();
    var ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');

    var pendingBalance = 0;
    var todayTotal = 0;
    var monthTotal = 0;
    var transferredTotal = 0;
    var pendingCount = 0;
    var fundBreakdown = {};
    var occasionBreakdown = {};
    var otherCurrencies = {};

    for (var i = 0; i < h.entries.length; i++) {
      var e = h.entries[i];
      var eCur = e.currency || 'INR';
      var amt = Number(e.amount) || 0;
      if (eCur !== cur) {
        otherCurrencies[eCur] = Math.round(((otherCurrencies[eCur] || 0) + amt) * 100) / 100;
        continue;
      }
      pendingBalance += amt;
      pendingCount++;
      var fKey = e.fund || 'sadaqa';
      var rKey = e.reason || 'daily';
      fundBreakdown[fKey] = Math.round(((fundBreakdown[fKey] || 0) + amt) * 100) / 100;
      occasionBreakdown[rKey] = Math.round(((occasionBreakdown[rKey] || 0) + amt) * 100) / 100;

      var eDate = String(e.dateKey || localDateKeyFromIso(e.createdAtMs || e.createdAt));
      if (eDate === today) todayTotal += amt;
      if (eDate.slice(0, 7) === ym) monthTotal += amt;
    }

    for (var j = 0; j < h.transfers.length; j++) {
      var tr = h.transfers[j];
      if ((tr.currency || 'INR') !== cur) continue;
      var tAmt = Number(tr.amount) || 0;
      transferredTotal += tAmt;
      var tDate = String(tr.dateKey || localDateKeyFromIso(tr.transferredAt));
      if (tDate === today) todayTotal += tAmt;
      if (tDate.slice(0, 7) === ym) monthTotal += tAmt;
    }

    return {
      currency: cur,
      pendingBalance: Math.round(pendingBalance * 100) / 100,
      pendingCount: pendingCount,
      todayTotal: Math.round(todayTotal * 100) / 100,
      monthTotal: Math.round(monthTotal * 100) / 100,
      transferredTotal: Math.round(transferredTotal * 100) / 100,
      fundBreakdown: fundBreakdown,
      occasionBreakdown: occasionBreakdown,
      otherCurrencies: otherCurrencies
    };
  }

  function hasAddedSadaqaToday() {
    var h = ensureHundiState();
    var today = todayKey();
    for (var i = 0; i < h.entries.length; i++) {
      var eDate = String(h.entries[i].dateKey || localDateKeyFromIso(h.entries[i].createdAtMs || h.entries[i].createdAt));
      if (eDate === today) return true;
    }
    for (var j = 0; j < h.transfers.length; j++) {
      var tDate = String(h.transfers[j].dateKey || localDateKeyFromIso(h.transfers[j].transferredAt));
      if (tDate === today) return true;
    }
    return false;
  }

  function shouldShowMorningBanner() {
    var h = ensureHundiState();
    if (!h.reminder.enabled) return false;
    var today = todayKey();
    if (h.reminder.bannerDismissedDate === today) return false;
    if (hasAddedSadaqaToday()) return false;
    if (h.reminder.demoPreview) return true;
    var hour = new Date().getHours();
    return hour >= 4 && hour < 12;
  }

  function renderMorningBannerHTML() {
    if (!shouldShowMorningBanner()) return '';
    return (
      '<section class="ae-hundi-morning-banner" data-ae-morning-banner="1" aria-label="' + AE.esc(AE.t('Morning Sadaqa Reminder', 'صبح کا صدقہ یاددہانی')) + '">' +
        '<div class="ae-hundi-morning-left">' +
          '<div class="ae-hundi-morning-ico">' + ico('sun', 22) + '</div>' +
          '<div class="ae-hundi-morning-copy">' +
            '<div class="ae-hundi-morning-title' + urCls() + '">' +
              AE.esc(AE.t('Morning Sadaqa Reminder', 'صبح کے صدقے کی یاددہانی')) +
            '</div>' +
            '<div class="ae-ar ae-hundi-morning-ar" lang="ar" dir="rtl">اَللّٰهُمَّ أَعْطِ مُنْفِقًا خَلَفًا</div>' +
            '<div class="ae-hundi-morning-sub' + urCls() + '">' +
              AE.esc(AE.t(
                'Start your morning with the angels\' dua. Drop today\'s Sadaqa into your Digital Hundi.',
                'فرشتوں کی صبح کی دعا حاصل کریں اور آج کا صدقہ اپنی ڈیجیٹل ہنڈی میں ڈالیں۔'
              )) +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ae-hundi-morning-actions">' +
          '<button type="button" class="ae-ha-btn ae-ha-btn-primary ae-ha-btn-sm' + urCls() + '" data-morning-add="1">' +
            ico('coins', 16) +
            '<span>' + AE.esc(AE.t('Add Daily Sadaqa', 'روزانہ صدقہ ڈالیں')) + '</span>' +
          '</button>' +
          '<button type="button" class="ae-hundi-morning-dismiss" data-morning-dismiss="1" aria-label="' + AE.esc(AE.t('Dismiss reminder for today', 'آج کے لیے بند کریں')) + '">' +
            ico('close', 16) +
          '</button>' +
        '</div>' +
      '</section>'
    );
  }

  function bindMorningBanner(root) {
    var scope = root || document;
    var banner = scope.querySelector('[data-ae-morning-banner]');
    if (!banner) return;
    var addBtn = banner.querySelector('[data-morning-add]');
    var dismissBtn = banner.querySelector('[data-morning-dismiss]');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        var h = ensureHundiState();
        var visR = getVisibleReasons();
        h.selectedReason = (visR.length && !visR.some(function (r) { return r.id === 'daily'; })) ? visR[0].id : 'daily';
        h.reminder.demoPreview = false;
        saveState();
        AE.navigate('hundi', { focusInput: true });
      });
    }
    if (dismissBtn) {
      dismissBtn.addEventListener('click', function () {
        var h = ensureHundiState();
        h.reminder.bannerDismissedDate = todayKey();
        h.reminder.demoPreview = false;
        saveState();
        if (banner.parentNode) banner.parentNode.removeChild(banner);
      });
    }
  }

  function fireMorningNotification(isTest) {
    var title = AE.t('Morning Sadaqa Reminder - Al-Ehsan', 'صبح کا صدقہ یاددہانی - الاحسان');
    var body = AE.t(
      'Begin your morning with Sadaqa. Tap to drop today\'s Sadaqa into your Digital Hundi.',
      'اپنی صبح کا آغاز صدقہ سے فرمائیں۔ آج کا صدقہ ڈیجیٹل ہنڈی میں ڈالیں۔'
    );
    AE.toast(body);
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        var n = new Notification(title, { body: body, tag: isTest ? 'ae-hundi-test' : 'ae-hundi-morning' });
        n.onclick = function () {
          try { global.focus(); } catch (_) {}
          AE.navigate('hundi', { focusInput: true });
        };
      }
    } catch (_) {}
  }

  function checkMorningReminderTick() {
    var h = ensureHundiState();
    if (!h.reminder.enabled) return;
    var today = todayKey();
    if (h.reminder.lastNotifiedDate === today) return;
    if (hasAddedSadaqaToday()) return;

    var now = new Date();
    var hour = now.getHours();
    if (hour < 4 || hour >= 12) return;

    var parts = String(h.reminder.time || '07:30').split(':');
    var targetMins = (parseInt(parts[0], 10) || 7) * 60 + (parseInt(parts[1], 10) || 30);
    var curMins = hour * 60 + now.getMinutes();
    if (curMins >= targetMins) {
      h.reminder.lastNotifiedDate = today;
      saveState();
      fireMorningNotification(false);
    }
  }

  function triggerTestMorningReminder() {
    var h = ensureHundiState();
    h.reminder.enabled = true;
    h.reminder.bannerDismissedDate = '';
    h.reminder.demoPreview = true;
    saveState();
    fireMorningNotification(true);
    if (isCurrentRoute('hundi')) AE.rerender(true);
  }

  // =========================================================================
  // 5. INTERACTIVE SVG DIGITAL HUNDI JAR GENERATOR
  // =========================================================================

  function renderHundiJarSVG(stats, isDropping) {
    var bal = stats.pendingBalance || 0;
    var count = stats.pendingCount || 0;
    // Normalize fill ratio cleanly across small & large currencies (0 to 1)
    var fillRatio = 0;
    if (bal > 0) {
      fillRatio = Math.min(1, Math.max(0.14, Math.log10(bal + 10) / 3.8 + Math.min(count * 0.04, 0.28)));
    }
    // Jar inner glass cavity spans y=78 (top) to y=206 (bottom) -> height 128px
    var fillH = Math.round(fillRatio * 116);
    var fillY = 206 - fillH;

    // Build layered gold/copper coins & crisp folded currency notes inside the jar cavity
    var coinsMarkup = '';
    var numCoins = bal > 0 ? Math.min(24, Math.max(4, Math.round(fillRatio * 24))) : 0;
    var coinLayout = [
      { x: 76, y: 196, r: 10, c: '#eab308' }, { x: 96, y: 198, r: 11, c: '#d97706' },
      { x: 116, y: 196, r: 10, c: '#f59e0b' }, { x: 136, y: 198, r: 11, c: '#eab308' },
      { x: 150, y: 194, r: 9,  c: '#d97706' }, { x: 84, y: 185, r: 10, c: '#facc15' },
      { x: 106, y: 186, r: 11, c: '#eab308' }, { x: 128, y: 185, r: 10, c: '#f59e0b' },
      { x: 146, y: 182, r: 9,  c: '#facc15' }, { x: 74, y: 174, r: 9,  c: '#d97706' },
      { x: 95, y: 173, r: 10, c: '#eab308' }, { x: 118, y: 172, r: 11, c: '#facc15' },
      { x: 139, y: 172, r: 10, c: '#d97706' }, { x: 82, y: 161, r: 10, c: '#f59e0b' },
      { x: 105, y: 159, r: 10, c: '#eab308' }, { x: 129, y: 160, r: 10, c: '#facc15' },
      { x: 148, y: 158, r: 9,  c: '#d97706' }, { x: 90, y: 147, r: 10, c: '#eab308' },
      { x: 114, y: 146, r: 10, c: '#f59e0b' }, { x: 136, y: 147, r: 10, c: '#facc15' },
      { x: 80, y: 134, r: 9,  c: '#d97706' }, { x: 103, y: 133, r: 10, c: '#eab308' },
      { x: 126, y: 134, r: 10, c: '#f59e0b' }, { x: 112, y: 120, r: 10, c: '#facc15' }
    ];

    for (var i = 0; i < numCoins; i++) {
      var co = coinLayout[i];
      coinsMarkup +=
        '<g>' +
          '<ellipse cx="' + co.x + '" cy="' + co.y + '" rx="' + co.r + '" ry="' + Math.round(co.r * 0.56) + '" fill="' + co.c + '" stroke="#78350f" stroke-width="1"/>' +
          '<ellipse cx="' + co.x + '" cy="' + (co.y - 1) + '" rx="' + (co.r - 3) + '" ry="' + Math.max(2, Math.round(co.r * 0.34)) + '" fill="none" stroke="#fef3c7" stroke-opacity="0.7" stroke-width="0.9"/>' +
        '</g>';
    }

    // Crisp folded currency notes peeking among the coins (like the user's hand-drawn sketch!)
    var notesMarkup = '';
    var numNotes = bal > 0 ? Math.min(5, Math.max(1, Math.round(fillRatio * 5))) : 0;
    var noteLayout = [
      { x: 76,  y: 162, rot: -18, fill: '#15803d', band: '#dcfce7' },
      { x: 122, y: 150, rot: 14,  fill: '#0f766e', band: '#ccfbf1' },
      { x: 92,  y: 134, rot: -9,  fill: '#166534', band: '#bbf7d0' },
      { x: 116, y: 118, rot: 20,  fill: '#0d9488', band: '#f0fdfa' },
      { x: 84,  y: 104, rot: -14, fill: '#15803d', band: '#fef08a' }
    ];
    for (var n = 0; n < numNotes; n++) {
      var nt = noteLayout[n];
      notesMarkup +=
        '<g transform="translate(' + nt.x + ',' + nt.y + ') rotate(' + nt.rot + ')">' +
          '<rect x="0" y="0" width="38" height="20" rx="3" fill="' + nt.fill + '" stroke="#052e16" stroke-width="1"/>' +
          '<rect x="13" y="0" width="12" height="20" fill="' + nt.band + '" fill-opacity="0.78"/>' +
          '<circle cx="19" cy="10" r="3.5" fill="' + nt.fill + '" fill-opacity="0.55"/>' +
        '</g>';
    }

    var sym = (CURRENCY_MAP[stats.currency] || CURRENCY_MAP.INR).sym;

    return (
      '<div class="ae-hundi-jar-stage' + (isDropping ? ' is-dropping' : '') + '" data-hundi-jar-stage="1">' +
        '<svg class="ae-hundi-jar-svg" viewBox="0 0 224 244" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + AE.esc(AE.t('Digital Hundi Jar', 'ڈیجیٹل ہنڈی')) + '">' +
          '<defs>' +
            '<linearGradient id="aeBrassGrad" x1="0%" y1="0%" x2="100%" y2="0%">' +
              '<stop offset="0%" stop-color="#8a5a08"/>' +
              '<stop offset="30%" stop-color="#e5b863"/>' +
              '<stop offset="55%" stop-color="#fff0c2"/>' +
              '<stop offset="82%" stop-color="#b88424"/>' +
              '<stop offset="100%" stop-color="#6e4604"/>' +
            '</linearGradient>' +
            '<linearGradient id="aeGlassGrad" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.52"/>' +
              '<stop offset="45%" stop-color="#f3e8d0" stop-opacity="0.16"/>' +
              '<stop offset="100%" stop-color="#0c4a38" stop-opacity="0.14"/>' +
            '</linearGradient>' +
            '<linearGradient id="aeGlowFill" x1="0%" y1="0%" x2="0%" y2="100%">' +
              '<stop offset="0%" stop-color="#e5b863" stop-opacity="0.34"/>' +
              '<stop offset="100%" stop-color="#0c4a38" stop-opacity="0.26"/>' +
            '</linearGradient>' +
            '<clipPath id="aeJarCavity">' +
              '<path d="M62 84 C50 96 46 122 46 154 C46 190 58 210 82 212 L142 212 C166 210 178 190 178 154 C178 122 174 96 162 84 Z"/>' +
            '</clipPath>' +
          '</defs>' +

          /* Soft Ground Shadow */
          '<ellipse cx="112" cy="226" rx="68" ry="10" fill="rgba(0,0,0,0.16)"/>' +

          /* Animated Falling Coin & Folded Currency Note entering the Top Slot */
          '<g class="ae-hundi-drop-coin">' +
            '<circle cx="112" cy="40" r="13" fill="#f59e0b" stroke="#78350f" stroke-width="1.6"/>' +
            '<circle cx="112" cy="40" r="9.5" fill="none" stroke="#fef3c7" stroke-width="1.2"/>' +
            '<text x="112" y="44.5" text-anchor="middle" font-size="12" font-weight="800" fill="#78350f">' + AE.esc(sym) + '</text>' +
          '</g>' +
          '<g class="ae-hundi-drop-note">' +
            '<rect x="94" y="28" width="34" height="17" rx="3" fill="#15803d" stroke="#052e16" stroke-width="1.2"/>' +
            '<rect x="106" y="28" width="10" height="17" fill="#dcfce7" fill-opacity="0.82"/>' +
          '</g>' +

          /* Sparkle bursts on drop */
          '<g class="ae-hundi-sparkle" fill="#e5b863">' +
            '<path d="M40 94l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>' +
            '<path d="M184 82l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z"/>' +
          '</g>' +

          /* Glass Hundi Jar Body (Back Shell) */
          '<path d="M62 82 C48 96 44 122 44 155 C44 192 58 213 82 215 L142 215 C166 213 180 192 180 155 C180 122 176 96 162 82 Z" fill="url(#aeGlassGrad)" stroke="url(#aeBrassGrad)" stroke-width="3"/>' +

          /* Dynamic Liquid Glow + Currency Notes + Coins clipped inside glass cavity */
          '<g clip-path="url(#aeJarCavity)">' +
            (bal > 0
              ? '<rect x="44" y="' + fillY + '" width="136" height="' + (fillH + 14) + '" fill="url(#aeGlowFill)"/>'
              : '<text x="112" y="156" text-anchor="middle" font-size="11.5" font-weight="700" fill="currentColor" opacity="0.45">' + AE.esc(AE.t('Drop your Sadaqa', 'اپنا صدقہ ڈالیں')) + '</text>') +
            notesMarkup +
            coinsMarkup +
          '</g>' +

          /* Glass Specular Reflection Arcs */
          '<path d="M60 104 C53 122 52 152 57 182" fill="none" stroke="#ffffff" stroke-opacity="0.52" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M167 112 C171 130 171 152 167 170" fill="none" stroke="#ffffff" stroke-opacity="0.26" stroke-width="2.5" stroke-linecap="round"/>' +

          /* Brass Neck Collar & Islamic Star Medallion */
          '<rect x="64" y="68" width="96" height="16" rx="5" fill="url(#aeBrassGrad)" stroke="#5c3a04" stroke-width="1.4"/>' +

          /* Domed Brass Hundi Lid with Top Coin Slot */
          '<path d="M58 68 C62 46 82 38 112 38 C142 38 162 46 166 68 Z" fill="url(#aeBrassGrad)" stroke="#5c3a04" stroke-width="1.5"/>' +
          '<rect x="86" y="47" width="52" height="7" rx="3.5" fill="#1c1408" stroke="#f3d796" stroke-width="1"/>' +

          /* Engraved Front Brass Medallion Badge */
          '<circle cx="112" cy="112" r="20" fill="#0c4a38" stroke="url(#aeBrassGrad)" stroke-width="2.4" fill-opacity="0.92"/>' +
          '<path d="M112 97 L115.5 106 L125 106 L117.5 111.5 L120.2 121 L112 115.4 L103.8 121 L106.5 111.5 L99 106 L108.5 106 Z" fill="#f3d796" fill-opacity="0.24"/>' +
          '<text x="112" y="116" text-anchor="middle" font-size="13" font-weight="800" fill="#f3d796">RG</text>' +

          /* Brass Base Rim */
          '<rect x="68" y="210" width="88" height="11" rx="5.5" fill="url(#aeBrassGrad)" stroke="#5c3a04" stroke-width="1.4"/>' +
        '</svg>' +
      '</div>'
    );
  }

  // =========================================================================
  // 6. UNIFIED RG ONLINE PAYMENT CHANNEL + DIGITAL RECEIPT PIPELINE
  // =========================================================================

  function buildQrSvg(seedText) {
    // Clean deterministic scannable-style visual QR grid with RG monogram center
    var cells = '';
    var hash = 2166136261;
    var s = String(seedText || 'rahmatgroup@upi');
    for (var i = 0; i < s.length; i++) {
      hash ^= s.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    var n = 15;
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        // Reserve 3 corner finder patterns and center badge
        var inTL = r < 5 && c < 5;
        var inTR = r < 5 && c >= n - 5;
        var inBL = r >= n - 5 && c < 5;
        var inCenter = r >= 5 && r <= 9 && c >= 5 && c <= 9;
        if (inTL || inTR || inBL || inCenter) continue;
        var bit = ((hash >>> ((r * 7 + c * 13) % 24)) ^ (r * 31 + c * 17)) & 1;
        if (bit) {
          cells += '<rect x="' + (c * 6 + 5) + '" y="' + (r * 6 + 5) + '" width="5" height="5" rx="1" fill="#1c1914"/>';
        }
      }
    }
    function finder(x, y) {
      return (
        '<rect x="' + x + '" y="' + y + '" width="26" height="26" rx="4" fill="none" stroke="#0c4a38" stroke-width="4"/>' +
        '<rect x="' + (x + 7) + '" y="' + (y + 7) + '" width="12" height="12" rx="2" fill="#0c4a38"/>'
      );
    }
    return (
      '<svg width="102" height="102" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-label="Rahmat Group UPI QR">' +
        '<rect width="100" height="100" fill="#ffffff"/>' +
        finder(5, 5) +
        finder(69, 5) +
        finder(5, 69) +
        cells +
        '<rect x="36" y="36" width="28" height="28" rx="6" fill="#0c4a38"/>' +
        '<text x="50" y="54" text-anchor="middle" font-size="12" font-weight="800" fill="#f3d796">RG</text>' +
      '</svg>'
    );
  }

  function computeHundiTransferBreakdown(currency, transferAmount) {
    var h = ensureHundiState();
    var matching = [];
    for (var i = 0; i < h.entries.length; i++) {
      if ((h.entries[i].currency || 'INR') === currency) {
        matching.push(h.entries[i]);
      }
    }
    // Sort FIFO (oldest first) for clean accounting deduction
    matching.sort(function (a, b) {
      return (a.createdAtMs || Date.parse(a.createdAt) || 0) - (b.createdAtMs || Date.parse(b.createdAt) || 0);
    });

    var rem = Math.round((Number(transferAmount) || 0) * 100) / 100;
    var fundBreakdown = {};
    var occasionBreakdown = {};
    var entriesCount = 0;

    for (var j = 0; j < matching.length && rem > 0.001; j++) {
      var e = matching[j];
      var eAmt = Math.round((Number(e.amount) || 0) * 100) / 100;
      if (eAmt <= 0) continue;
      var take = Math.min(eAmt, rem);
      var fk = e.fund || 'sadaqa';
      var rk = e.reason || 'daily';
      fundBreakdown[fk] = Math.round(((fundBreakdown[fk] || 0) + take) * 100) / 100;
      occasionBreakdown[rk] = Math.round(((occasionBreakdown[rk] || 0) + take) * 100) / 100;
      entriesCount++;
      rem = Math.round((rem - take) * 100) / 100;
    }

    // If user typed slightly more than pending balance, allocate remainder to selectedFund
    if (rem > 0.001) {
      var defFund = h.selectedFund || 'sadaqa';
      fundBreakdown[defFund] = Math.round(((fundBreakdown[defFund] || 0) + rem) * 100) / 100;
    }

    var primaryFund = 'sadaqa';
    var topAmt = -1;
    var fKeys = Object.keys(fundBreakdown);
    for (var k = 0; k < fKeys.length; k++) {
      if (fundBreakdown[fKeys[k]] > topAmt) {
        topAmt = fundBreakdown[fKeys[k]];
        primaryFund = fKeys[k];
      }
    }

    return {
      primaryFund: primaryFund,
      fundBreakdown: fundBreakdown,
      occasionBreakdown: occasionBreakdown,
      entriesCount: entriesCount
    };
  }

  function deductHundiEntries(currency, transferAmount, receipt) {
    var h = ensureHundiState();
    var rem = Math.round((Number(transferAmount) || 0) * 100) / 100;
    var remainingEntries = [];
    var sameCur = [];

    for (var i = 0; i < h.entries.length; i++) {
      if ((h.entries[i].currency || 'INR') === currency) {
        sameCur.push(h.entries[i]);
      } else {
        remainingEntries.push(h.entries[i]);
      }
    }

    sameCur.sort(function (a, b) {
      return (a.createdAtMs || Date.parse(a.createdAt) || 0) - (b.createdAtMs || Date.parse(b.createdAt) || 0);
    });

    for (var j = 0; j < sameCur.length; j++) {
      var e = sameCur[j];
      var eAmt = Math.round((Number(e.amount) || 0) * 100) / 100;
      if (rem <= 0.001) {
        remainingEntries.push(e);
      } else if (eAmt <= rem + 0.001) {
        rem = Math.max(0, Math.round((rem - eAmt) * 100) / 100);
      } else {
        // Partial deduction from this entry
        var leftAmt = Math.round((eAmt - rem) * 100) / 100;
        rem = 0;
        var cloned = Object.assign({}, e, { amount: leftAmt });
        remainingEntries.push(cloned);
      }
    }

    // Keep newest first in storage
    remainingEntries.sort(function (a, b) {
      return (b.createdAtMs || Date.parse(b.createdAt) || 0) - (a.createdAtMs || Date.parse(a.createdAt) || 0);
    });

    h.entries = remainingEntries;
    h.transfers.unshift({
      id: uid('tr'),
      receiptId: receipt.receiptId,
      amount: receipt.amount,
      currency: receipt.currency,
      fundCategory: receipt.fundCategory,
      fundBreakdown: receipt.fundBreakdown,
      occasionBreakdown: receipt.occasionBreakdown,
      entriesCount: receipt.entriesCount || 0,
      channel: receipt.channel,
      txRef: receipt.txRef,
      transferredAt: receipt.createdAt,
      dateKey: todayKey()
    });
    if (h.transfers.length > 200) h.transfers = h.transfers.slice(0, 200);
  }

  function deliverReceiptToInbox(receipt) {
    var ib = ensureInboxState();
    var msg = Object.assign({}, receipt, {
      id: receipt.receiptId || uid('rcpt'),
      type: 'receipt',
      read: false
    });
    if (msg.accessToken) {
      receiptTokenMemory[msg.receiptId] = msg.accessToken;
      delete msg.accessToken;
    }
    // Avoid duplicate receiptId
    ib.messages = ib.messages.filter(function (m) { return m.receiptId !== msg.receiptId; });
    ib.messages.unshift(msg);
    if (ib.messages.length > 300) ib.messages = ib.messages.slice(0, 300);
    saveState();
    updateBadges();
    return msg;
  }

  function submitPaymentToBackend(payload, externalSignal) {
    var fallback = function () {
      var now = new Date();
      var receiptId = generateLocalReceiptId();
      var txRef = payload.txRef || generateLocalTxRef(payload.channel);
      var fb = payload.fundBreakdown && Object.keys(payload.fundBreakdown).length
        ? payload.fundBreakdown
        : (function () { var o = {}; o[payload.fundCategory || 'sadaqa'] = payload.amount; return o; })();

      return {
        ok: true,
        storage: 'client_local_pending',
        emailStatus: payload.donorEmail ? 'pending_verification' : 'no_email',
        receipt: {
          receiptId: receiptId,
          amount: payload.amount,
          currency: payload.currency,
          fundCategory: payload.fundCategory,
          fundBreakdown: fb,
          occasionBreakdown: payload.occasionBreakdown || {},
          sourceType: payload.sourceType,
          announcementId: payload.announcementId || '',
          sourceTitleEn: payload.sourceTitleEn,
          sourceTitleUr: payload.sourceTitleUr,
          donorName: payload.donorName || 'Well-Wisher',
          donorEmail: payload.donorEmail || '',
          channel: payload.channel,
          txRef: txRef,
          note: payload.note || '',
          entriesCount: payload.entriesCount || 0,
          createdAt: now.toISOString(),
          createdAtMs: now.getTime(),
          emailStatus: payload.donorEmail ? 'pending_verification' : 'no_email',
          verified: false,
          verificationStatus: 'pending_verification'
        }
      };
    };

    if (typeof fetch !== 'function' || !hasEdgeApi()) {
      return Promise.resolve(fallback());
    }

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    if (externalSignal && controller) {
      if (externalSignal.aborted) {
        try { controller.abort(); } catch (_) {}
      } else {
        externalSignal.addEventListener('abort', function () {
          try { controller.abort(); } catch (_) {}
        }, { once: true });
      }
    }
    var timer = controller ? setTimeout(function () { try { controller.abort(); } catch (_) {} }, 5000) : null;

    return edgeApiJson('/api/payments', {
      method: 'POST',
      body: payload,
      signal: controller ? controller.signal : undefined
    }).then(function (data) {
      if (data && data.ok && data.receipt && data.receipt.receiptId) {
        var serverVerified = data.receipt.verified === true;
        data.receipt.verified = serverVerified;
        if (!serverVerified && !data.receipt.verificationStatus) {
          data.receipt.verificationStatus = 'pending_verification';
        }
        if (data.accessToken) {
          receiptTokenMemory[data.receipt.receiptId] = data.accessToken;
        }
        return data;
      }
      return fallback();
    }).catch(function (err) {
      if (err && err.name === 'AbortError' && externalSignal && externalSignal.aborted) {
        throw err;
      }
      return fallback();
    }).finally(function () {
      if (timer) clearTimeout(timer);
    });
  }

  function openRGPaymentModal(opts) {
    opts = opts || {};
    var cfg = getPaymentConfig();
    var h = ensureHundiState();
    var sourceType = opts.sourceType === 'announcement' ? 'announcement' : 'hundi';
    var visibleCurrencies = getVisibleCurrencies();
    var modalCurrencies = visibleCurrencies.length ? visibleCurrencies : [CURRENCY_MAP.INR];
    var currency = CURRENCY_MAP[opts.currency] ? opts.currency : h.currency;
    if (visibleCurrencies.length) {
      if (!visibleCurrencies.some(function (c) { return c.code === currency; })) {
        currency = visibleCurrencies[0].code;
      }
    } else {
      var curMeta = CURRENCY_MAP[currency];
      if (!curMeta || !fmVis(curMeta.fid)) currency = 'INR';
    }
    var initAmount = Math.round((Number(opts.amount) || 0) * 100) / 100;
    if (initAmount <= 0 && sourceType === 'hundi') {
      initAmount = computeHundiStats(currency).pendingBalance;
    }
    var visibleFunds = getVisibleFunds();
    var initFund = FUND_MAP[opts.fundCategory] ? opts.fundCategory : (sourceType === 'hundi' ? 'sadaqa' : 'khankah');
    if (visibleFunds.length) {
      if (!visibleFunds.some(function (f) { return f.id === initFund; })) {
        initFund = visibleFunds[0].id;
      }
    } else {
      var fundMeta = FUND_MAP[initFund];
      if (!fundMeta || !fmVis(fundMeta.fid)) initFund = 'sadaqa';
    }
    var sourceTitleEn = opts.sourceTitleEn || (sourceType === 'hundi'
      ? 'Digital Hundi Transfer to Rahmat Group'
      : 'Rahmat Group Khankah / Madrasa Contribution');
    var sourceTitleUr = opts.sourceTitleUr || (sourceType === 'hundi'
      ? 'ڈیجیٹل ہنڈی سے رحمت گروپ کو منتقلی'
      : 'رحمت گروپ خانقاہ / مدرسہ تعاون');

    var visibleChannels = getVisiblePaymentChannels();
    var hasPaymentChannels = visibleChannels.length > 0;
    var activeChannel = hasPaymentChannels ? visibleChannels[0].id : '';
    var bankUniqueRef = 'RG-REF-' + Math.random().toString(36).slice(2, 8).toUpperCase();

    function renderBreakdownBadges(amt, fundCat) {
      if (sourceType === 'hundi') {
        var br = computeHundiTransferBreakdown(currency, amt);
        var keys = Object.keys(br.fundBreakdown);
        if (!keys.length) return '';
        return keys.map(function (k) {
          return '<span class="ae-ha-pill" style="background:rgba(255,253,246,0.16);color:#fffdf6;border-color:rgba(243,215,150,0.4);">' +
            AE.esc(getFundLabel(k)) + ': ' + AE.esc(fmtMoney(br.fundBreakdown[k], currency)) +
          '</span>';
        }).join('');
      }
      return '<span class="ae-ha-pill" style="background:rgba(255,253,246,0.16);color:#fffdf6;border-color:rgba(243,215,150,0.4);">' +
        AE.esc(getFundLabel(fundCat)) + ' · ' + AE.esc(fmtMoney(amt, currency)) +
      '</span>';
    }

    function renderChannelPanel(channel, amt) {
      var upiDeepLink = 'upi://pay?pa=' + encodeURIComponent(cfg.upiId) +
        '&pn=' + encodeURIComponent(cfg.upiPayeeName) +
        '&am=' + encodeURIComponent(String(amt || '')) +
        '&cu=' + encodeURIComponent(currency) +
        '&tn=' + encodeURIComponent(sourceTitleEn.slice(0, 60));

      if (channel === 'upi') {
        return (
          '<div class="ae-pay-qr-wrap">' +
            '<div class="ae-pay-qr-card">' + buildQrSvg(cfg.upiId + '|' + amt + '|' + currency) + '</div>' +
            '<div style="flex:1 1 200px;display:flex;flex-direction:column;gap:8px;min-width:0;">' +
              '<div class="ae-ha-pill is-gold" style="align-self:flex-start;">' +
                ico('verified', 13) +
                '<span class="' + urCls().trim() + '">' + AE.esc(AE.t(cfg.upiConfigurableNoteEn, cfg.upiConfigurableNoteUr)) + '</span>' +
              '</div>' +
              '<div class="ae-pay-copy-row">' +
                '<span class="ae-pay-copy-code">' + AE.esc(cfg.upiId) + '</span>' +
                '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-soft" data-copy-val="' + AE.esc(cfg.upiId) + '" data-copy-lbl="UPI ID">' +
                  ico('copy', 14) + '<span>' + AE.esc(AE.t('Copy', 'کاپی')) + '</span>' +
                '</button>' +
              '</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                '<a class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-primary' + urCls() + '" href="' + AE.esc(upiDeepLink) + '" rel="noopener">' +
                  ico('send', 14) + '<span>' + AE.esc(AE.t('Open UPI App', 'یو پی آئی ایپ کھولیں')) + '</span>' +
                '</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<label class="ae-ha-field-label' + urCls() + '" for="ae-pay-utr">' + AE.esc(AE.t('Reference (Optional)', 'حوالہ نمبر (اختیاری)')) + '</label>' +
            '<input id="ae-pay-utr" type="text" class="ae-ha-input" data-pay-txref="1" placeholder="' + AE.esc(AE.t('Optional', 'اختیاری')) + '" maxlength="50">' +
          '</div>'
        );
      }

      if (channel === 'card') {
        return (
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<span class="ae-ha-pill is-emerald">' + ico('shield', 13) + '<span>' + AE.esc(AE.t(cfg.gatewayLabelEn, cfg.gatewayLabelUr)) + '</span></span>' +
            '<span style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">Visa · Mastercard · Apple Pay · RuPay</span>' +
          '</div>' +
          '<p style="margin:0;font-size:0.84rem;color:var(--text-muted);line-height:1.5;" class="' + urCls().trim() + '">' +
            AE.esc(AE.t(
              'Your digital receipt will be saved to your Inbox right away.',
              'ادائیگی کے بعد رسید فوراً آپ کے ان باکس میں محفوظ ہو جائے گی۔'
            )) +
          '</p>'
        );
      }

      return (
        '<div class="ae-ha-pill is-gold" style="align-self:flex-start;">' +
          ico('bank', 13) +
          '<span class="' + urCls().trim() + '">' + AE.esc(AE.t(cfg.bankConfigurableNoteEn, cfg.bankConfigurableNoteUr)) + '</span>' +
        '</div>' +
        '<div class="ae-pay-copy-row">' +
          '<div><div style="font-size:0.72rem;color:var(--text-muted);">' + AE.esc(AE.t('Account Title', 'اکاؤنٹ کا نام')) + '</div><strong>' + AE.esc(cfg.accountName) + '</strong></div>' +
          '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-soft" data-copy-val="' + AE.esc(cfg.accountName) + '" data-copy-lbl="Account Name">' + ico('copy', 14) + '</button>' +
        '</div>' +
        '<div class="ae-pay-copy-row">' +
          '<div><div style="font-size:0.72rem;color:var(--text-muted);">' + AE.esc(AE.t('Account / IFSC / PayID', 'اکاؤنٹ / پے آئی ڈی')) + '</div><div class="ae-pay-copy-code">' + AE.esc(cfg.accountNumber + ' · ' + cfg.ifscOrBsb) + '</div></div>' +
          '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-soft" data-copy-val="' + AE.esc(cfg.accountNumber + ' | ' + cfg.ifscOrBsb) + '" data-copy-lbl="Bank Details">' + ico('copy', 14) + '</button>' +
        '</div>' +
        '<div class="ae-pay-copy-row">' +
          '<div><div style="font-size:0.72rem;color:var(--text-muted);">' + AE.esc(AE.t('Unique Payment Reference', 'مخصوص حوالہ نمبر')) + '</div><div class="ae-pay-copy-code">' + AE.esc(bankUniqueRef) + '</div></div>' +
          '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-soft" data-copy-val="' + AE.esc(bankUniqueRef) + '" data-copy-lbl="Reference">' + ico('copy', 14) + '</button>' +
        '</div>'
      );
    }

    var fundSelectHtml = (sourceType === 'announcement' && fmVis('hundi_funds') && visibleFunds.length > 0)
      ? '<div>' +
          '<label class="ae-ha-field-label' + urCls() + '" for="ae-pay-fund">' + AE.esc(fmTitle('hundi_funds', 'Fund Category', 'فنڈ کی نوعیت')) + '</label>' +
          '<select id="ae-pay-fund" class="ae-ha-select" data-pay-fund="1">' +
            visibleFunds.map(function (f) {
              return '<option value="' + f.id + '"' + (f.id === initFund ? ' selected' : '') + '>' + AE.esc(fmTitle(f.fid, f.en, f.ur)) + '</option>';
            }).join('') +
          '</select>' +
        '</div>'
      : '';

    var channelsSectionHtml = hasPaymentChannels
      ? '<div>' +
          '<div class="ae-ha-field-label' + urCls() + '">' + AE.esc(fmTitle('hundi_payment_channels', 'Payment Method', 'ادائیگی کا طریقہ')) + '</div>' +
          '<div class="ae-pay-channel-tabs" role="tablist">' +
            visibleChannels.map(function (ch) {
              var isAct = ch.id === activeChannel;
              return (
                '<button type="button" class="ae-pay-channel-tab' + (isAct ? ' is-active' : '') + urCls() + '" data-pay-channel="' + ch.id + '" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '">' +
                  ico(ch.icon, 18) + '<span>' + AE.esc(fmTitle(ch.fid, ch.en, ch.ur)) + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="ae-pay-channel-panel" data-pay-channel-panel="1">' +
          renderChannelPanel(activeChannel, initAmount) +
        '</div>'
      : '<div class="ae-pay-channel-panel" data-pay-paused="1" role="status" style="text-align:center;padding:18px 14px;">' +
          '<div style="display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:999px;background:var(--surface-alt);color:var(--accent);margin:0 auto 6px;">' +
            ico('clock', 20) +
          '</div>' +
          '<div style="font-weight:700;font-size:0.9rem;line-height:1.5;" class="' + urCls().trim() + '">' +
            AE.esc(AE.t(
              'Online payment channels are currently paused. Please contact the Khankah.',
              'آن لائن ادائیگی کے ذرائع اس وقت عارضی طور پر بند ہیں۔ براہِ کرم خانقاہ سے رابطہ فرمائیں۔'
            )) +
          '</div>' +
        '</div>';

    var bodyHtml =
      '<div class="ae-pay-summary-box">' +
        '<div class="ae-pay-summary-top">' +
          '<div>' +
            '<div style="font-size:0.72rem;letter-spacing:0.06em;text-transform:uppercase;color:#f3d796;font-weight:700;">' + AE.esc(AE.t(cfg.orgNameEn, cfg.orgNameUr)) + '</div>' +
            '<div style="font-size:1rem;font-weight:800;line-height:1.35;" class="' + urCls().trim() + '">' + AE.esc(AE.t(sourceTitleEn, sourceTitleUr)) + '</div>' +
          '</div>' +
          '<span class="ae-ha-pill" data-pay-cur-badge="1" style="background:rgba(255,253,246,0.18);color:#fffdf6;border-color:rgba(255,253,246,0.34);">' + AE.esc(currency) + '</span>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;" data-pay-breakdown="1">' +
          renderBreakdownBadges(initAmount, initFund) +
        '</div>' +
      '</div>' +

      '<div class="ae-pay-form-grid">' +
        '<div>' +
          '<label class="ae-ha-field-label' + urCls() + '" for="ae-pay-amount">' +
            AE.esc(AE.t('Amount', 'رقم')) +
          '</label>' +
          '<div class="ae-hundi-amount-box" style="padding:2px 10px;">' +
            '<span class="ae-hundi-amount-sym" style="font-size:1.1rem;">' + AE.esc((CURRENCY_MAP[currency] || CURRENCY_MAP.INR).sym) + '</span>' +
            '<input id="ae-pay-amount" type="number" inputmode="decimal" min="1" step="any" class="ae-hundi-amount-input" style="font-size:1.25rem;" data-pay-amount="1" value="' + AE.esc(initAmount > 0 ? String(initAmount) : '') + '" placeholder="0">' +
          '</div>' +
        '</div>' +
        (fundSelectHtml || (
          '<div>' +
            '<label class="ae-ha-field-label' + urCls() + '" for="ae-pay-cur">' + AE.esc(fmTitle('hundi_currencies', 'Currency', 'کرنسی')) + '</label>' +
            '<select id="ae-pay-cur" class="ae-ha-select" data-pay-currency="1">' +
              modalCurrencies.map(function (c) {
                return '<option value="' + c.code + '"' + (c.code === currency ? ' selected' : '') + '>' + AE.esc(fmTitle(c.fid, c.en, c.ur)) + '</option>';
              }).join('') +
            '</select>' +
          '</div>'
        )) +
      '</div>' +

      channelsSectionHtml +

      '<div class="ae-pay-form-grid">' +
        '<div>' +
          '<label class="ae-ha-field-label' + urCls() + '" for="ae-pay-name">' + AE.esc(AE.t('Your Name', 'آپ کا نام')) + '</label>' +
          '<input id="ae-pay-name" type="text" class="ae-ha-input" data-pay-name="1" value="' + AE.esc(h.donor.name || '') + '" placeholder="' + AE.esc(AE.t('Your Name or Well-Wisher', 'آپ کا نام')) + '" maxlength="100">' +
        '</div>' +
        '<div>' +
          '<label class="ae-ha-field-label' + urCls() + '" for="ae-pay-email">' + AE.esc(AE.t('Email for Digital Receipt', 'ڈیجیٹل رسید کے لیے ای میل')) + '</label>' +
          '<input id="ae-pay-email" type="email" class="ae-ha-input" data-pay-email="1" value="' + AE.esc(h.donor.email || (global.AEAuth && typeof global.AEAuth.getUser === 'function' && global.AEAuth.getUser() && global.AEAuth.getUser().email) || '') + '" placeholder="name@example.com" maxlength="140">' +
        '</div>' +
      '</div>';

    var footHtml =
      '<button type="button" class="ae-ha-btn' + urCls() + '" data-modal-close="1">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
      '<button type="button" class="ae-ha-btn ae-ha-btn-primary' + urCls() + '" data-pay-submit="1"' + (hasPaymentChannels ? '' : ' disabled aria-disabled="true"') + '>' +
        ico('verified', 17) +
        '<span>' + AE.esc(AE.t('Confirm & Pay', 'ادائیگی کی تصدیق کریں')) + '</span>' +
      '</button>';

    openModal({
      title: AE.t('Send to Rahmat Group', 'رحمت گروپ کو بھیجیں'),
      icon: 'shield',
      bodyHtml: bodyHtml,
      footHtml: footHtml,
      onMount: function (overlay) {
        var amtInput = overlay.querySelector('[data-pay-amount]');
        var curSelect = overlay.querySelector('[data-pay-currency]');
        var fundSelect = overlay.querySelector('[data-pay-fund]');
        var nameInput = overlay.querySelector('[data-pay-name]');
        var emailInput = overlay.querySelector('[data-pay-email]');
        var breakdownEl = overlay.querySelector('[data-pay-breakdown]');
        var panelEl = overlay.querySelector('[data-pay-channel-panel]');
        var submitBtn = overlay.querySelector('[data-pay-submit]');
        var symEl = overlay.querySelector('.ae-hundi-amount-sym');
        var curBadgeEl = overlay.querySelector('[data-pay-cur-badge]');

        function currentAmount() {
          return Math.round((parseFloat(amtInput && amtInput.value) || 0) * 100) / 100;
        }
        function currentFund() {
          return (fundSelect && fundSelect.value) || initFund;
        }
        function refreshDynamic() {
          var amt = currentAmount();
          if (breakdownEl) breakdownEl.innerHTML = renderBreakdownBadges(amt, currentFund());
          if (panelEl && hasPaymentChannels) panelEl.innerHTML = renderChannelPanel(activeChannel, amt);
          if (symEl) symEl.textContent = (CURRENCY_MAP[currency] || CURRENCY_MAP.INR).sym;
          if (curBadgeEl) curBadgeEl.textContent = currency;
        }

        if (amtInput) amtInput.addEventListener('input', refreshDynamic);
        if (fundSelect) fundSelect.addEventListener('change', refreshDynamic);
        if (curSelect) {
          curSelect.addEventListener('change', function () {
            currency = curSelect.value;
            if (sourceType === 'hundi') {
              var st = computeHundiStats(currency);
              if (amtInput && st.pendingBalance > 0) amtInput.value = String(st.pendingBalance);
            }
            refreshDynamic();
          });
        }

        overlay.addEventListener('click', function (ev) {
          var chBtn = ev.target.closest('[data-pay-channel]');
          if (chBtn && hasPaymentChannels) {
            var nextCh = chBtn.getAttribute('data-pay-channel') || '';
            if (!visibleChannels.some(function (c) { return c.id === nextCh; })) return;
            activeChannel = nextCh;
            var allTabs = overlay.querySelectorAll('[data-pay-channel]');
            for (var i = 0; i < allTabs.length; i++) {
              var act = allTabs[i] === chBtn;
              allTabs[i].classList.toggle('is-active', act);
              allTabs[i].setAttribute('aria-selected', act ? 'true' : 'false');
            }
            refreshDynamic();
            return;
          }
          var cpBtn = ev.target.closest('[data-copy-val]');
          if (cpBtn) {
            copyStr(cpBtn.getAttribute('data-copy-val'), cpBtn.getAttribute('data-copy-lbl'));
          }
        });

        if (submitBtn) {
          submitBtn.addEventListener('click', function () {
            if (!hasPaymentChannels || !activeChannel) {
              AE.toast(AE.t(
                'Online payment channels are currently paused. Please contact the Khankah.',
                'آن لائن ادائیگی کے ذرائع اس وقت عارضی طور پر بند ہیں۔ براہِ کرم خانقاہ سے رابطہ فرمائیں۔'
              ));
              return;
            }
            var amt = currentAmount();
            if (!isFinite(amt) || amt <= 0) {
              AE.toast(AE.t('Please enter a valid amount.', 'براہِ کرم درست رقم درج کریں۔'));
              if (amtInput) amtInput.focus();
              return;
            }
            var donorName = String((nameInput && nameInput.value) || '').trim();
            var donorEmail = String((emailInput && emailInput.value) || '').trim().toLowerCase();
            if (donorEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(donorEmail)) {
              AE.toast(AE.t('Please enter a valid email address.', 'براہِ کرم درست ای میل پتہ درج کریں۔'));
              if (emailInput) emailInput.focus();
              return;
            }

            // Persist donor details on device for 1-tap future giving
            h.donor.name = donorName;
            h.donor.email = donorEmail;
            saveState();

            var txRefInput = overlay.querySelector('[data-pay-txref]');
            var txRef = (txRefInput && txRefInput.value.trim()) || (activeChannel === 'bank' ? bankUniqueRef : '');

            var fundCat = currentFund();
            var fundBreakdown = {};
            var occasionBreakdown = {};
            var entriesCount = 0;

            if (sourceType === 'hundi') {
              var br = computeHundiTransferBreakdown(currency, amt);
              fundCat = br.primaryFund;
              fundBreakdown = br.fundBreakdown;
              occasionBreakdown = br.occasionBreakdown;
              entriesCount = br.entriesCount;
            } else {
              fundBreakdown[fundCat] = amt;
            }

            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span>' + AE.esc(AE.t('Submitting...', 'جمع ہو رہا ہے...')) + '</span>';

            var modalAbort = typeof AbortController === 'function' ? new AbortController() : null;
            ui.activeModalAbort = modalAbort;

            submitPaymentToBackend({
              amount: amt,
              currency: currency,
              fundCategory: fundCat,
              fundBreakdown: fundBreakdown,
              occasionBreakdown: occasionBreakdown,
              sourceType: sourceType,
              announcementId: opts.announcementId || '',
              sourceTitleEn: sourceTitleEn,
              sourceTitleUr: sourceTitleUr,
              donorName: donorName || 'Well-Wisher',
              donorEmail: donorEmail,
              channel: activeChannel,
              txRef: txRef,
              entriesCount: entriesCount
            }, modalAbort ? modalAbort.signal : undefined).then(function (result) {
              if (ui.activeModalEl !== overlay) return;
              var receipt = result && result.receipt;
              if (!receipt) return;
              if (result && result.accessToken && receipt.receiptId) {
                receiptTokenMemory[receipt.receiptId] = result.accessToken;
              }
              if (sourceType === 'hundi' && receipt.verified === true) {
                deductHundiEntries(currency, amt, receipt);
              }
              var savedMsg = deliverReceiptToInbox(receipt);
              if (typeof AE.haptic === 'function') AE.haptic('success');
              closeActiveModal();
              if (isCurrentRoute('hundi') || isCurrentRoute('announcements') || isCurrentRoute('inbox')) {
                AE.rerender(true);
              }
              openReceiptModal(savedMsg, { justIssued: true });
            }).catch(function () {
              if (ui.activeModalEl !== overlay) return;
              submitBtn.disabled = false;
              submitBtn.innerHTML = ico('check', 17) + '<span>' + AE.esc(AE.t('Submit Contribution', 'تعاون جمع کریں')) + '</span>';
            });
          });
        }
      }
    });
  }

  // =========================================================================
  // 7. DIGITAL RECEIPT CONFIRMATION MODAL + PRINT / PDF + EMAIL
  // =========================================================================

  function emailStatusLabel(status, donorEmail) {
    if (status === 'sent') {
      return AE.t('Sent to ' + donorEmail, donorEmail + ' پر ای میل بھیج دی گئی');
    }
    return AE.t('Saved in Inbox', 'ان باکس میں محفوظ');
  }

  function renderReceiptCardHTML(rcpt) {
    var cfg = getPaymentConfig();
    var fbKeys = Object.keys(rcpt.fundBreakdown || {}).filter(function (k) { return Number(rcpt.fundBreakdown[k]) > 0; });
    var fbText = fbKeys.length
      ? fbKeys.map(function (k) { return getFundLabel(k) + ' (' + fmtMoney(rcpt.fundBreakdown[k], rcpt.currency) + ')'; }).join(' · ')
      : getFundLabel(rcpt.fundCategory);

    var obKeys = Object.keys(rcpt.occasionBreakdown || {}).filter(function (k) { return Number(rcpt.occasionBreakdown[k]) > 0; });
    var obText = obKeys.length
      ? obKeys.map(function (k) { return getReasonLabel(k) + ' (' + fmtMoney(rcpt.occasionBreakdown[k], rcpt.currency) + ')'; }).join(' · ')
      : '';

    var isVerified = rcpt && rcpt.verified === true;
    var headerSub = isVerified
      ? AE.t(cfg.orgNameEn + ' · Official Digital Receipt', cfg.orgNameUr + ' · مستند ڈیجیٹل رسید')
      : AE.t(cfg.orgNameEn + ' · Pending Verification Record', cfg.orgNameUr + ' · زیرِ تصدیق ریکارڈ');
    var amtLabel = isVerified
      ? AE.t('Contribution Received', 'موصول شدہ رقم')
      : AE.t('Submitted Amount (Pending Verification)', 'جمع شدہ رقم (تصدیق باقی)');

    return (
      '<div class="ae-rcpt-sheet">' +
        '<div class="ae-rcpt-banner">' +
          '<div class="ae-ar ae-rcpt-bismillah" lang="ar" dir="rtl">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</div>' +
          '<div style="font-size:0.75rem;letter-spacing:0.06em;text-transform:uppercase;color:#f3d796;font-weight:700;">' + AE.esc(headerSub) + '</div>' +
          '<div class="ae-rcpt-id-chip">' + ico(isVerified ? 'verified' : 'clock', 15) + '<span>' + AE.esc(rcpt.receiptId) + '</span></div>' +
        '</div>' +
        '<div class="ae-rcpt-amt-box">' +
          '<div style="font-size:0.74rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;">' + AE.esc(amtLabel) + '</div>' +
          '<div class="ae-rcpt-amt-num ae-ha-nums">' + AE.esc(fmtMoney(rcpt.amount, rcpt.currency)) + ' <span style="font-size:0.95rem;font-weight:700;">' + AE.esc(rcpt.currency) + '</span></div>' +
        '</div>' +
        '<div class="ae-rcpt-rows">' +
          '<div class="ae-rcpt-row"><span class="ae-rcpt-row-lbl' + urCls() + '">' + AE.esc(AE.t('Date & Time', 'تاریخ و وقت')) + '</span><span class="ae-rcpt-row-val">' + AE.esc(fmtDateTime(rcpt.createdAt)) + '</span></div>' +
          '<div class="ae-rcpt-row"><span class="ae-rcpt-row-lbl' + urCls() + '">' + AE.esc(AE.t('Donor Name', 'نام')) + '</span><span class="ae-rcpt-row-val' + urCls() + '">' + AE.esc(rcpt.donorName || AE.t('Well-Wisher', 'خیر خواہ')) + '</span></div>' +
          (rcpt.donorEmail ? '<div class="ae-rcpt-row"><span class="ae-rcpt-row-lbl' + urCls() + '">' + AE.esc(AE.t('Donor Email', 'ای میل')) + '</span><span class="ae-rcpt-row-val">' + AE.esc(rcpt.donorEmail) + '</span></div>' : '') +
          '<div class="ae-rcpt-row"><span class="ae-rcpt-row-lbl' + urCls() + '">' + AE.esc(AE.t('Source', 'ذریعہ')) + '</span><span class="ae-rcpt-row-val' + urCls() + '">' + AE.esc(AE.t(rcpt.sourceTitleEn, rcpt.sourceTitleUr)) + '</span></div>' +
          '<div class="ae-rcpt-row"><span class="ae-rcpt-row-lbl' + urCls() + '">' + AE.esc(AE.t('Fund', 'مد / فنڈ')) + '</span><span class="ae-rcpt-row-val' + urCls() + '">' + AE.esc(fbText) + '</span></div>' +
          (obText ? '<div class="ae-rcpt-row"><span class="ae-rcpt-row-lbl' + urCls() + '">' + AE.esc(AE.t('Sadaqa Occasions', 'صدقہ کے مواقع')) + '</span><span class="ae-rcpt-row-val' + urCls() + '">' + AE.esc(obText) + '</span></div>' : '') +
          '<div class="ae-rcpt-row"><span class="ae-rcpt-row-lbl' + urCls() + '">' + AE.esc(AE.t('Method', 'ادائیگی کا طریقہ')) + '</span><span class="ae-rcpt-row-val' + urCls() + '">' + AE.esc(getChannelLabel(rcpt.channel)) + '</span></div>' +
          '<div class="ae-rcpt-row"><span class="ae-rcpt-row-lbl' + urCls() + '">' + AE.esc(AE.t('Reference', 'حوالہ نمبر')) + '</span><span class="ae-rcpt-row-val" style="font-family:ui-monospace,monospace;">' + AE.esc(rcpt.txRef || rcpt.receiptId) + '</span></div>' +
        '</div>' +
        '<div class="ae-rcpt-dua">' +
          '<div class="ae-ar ae-rcpt-dua-ar" lang="ar" dir="rtl">جَزَاكُمُ اللّٰهُ خَيْرًا كَثِيْرًا</div>' +
          '<div class="ae-rcpt-dua-sub' + urCls() + '">' + AE.esc(AE.t('May Allah accept your contribution and grant immense Barakah.', 'اللہ تعالیٰ آپ کا صدقہ و تعاون قبول فرمائے اور بے شمار برکتیں عطا فرمائے۔')) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function printReceipt(rcpt) {
    var rtl = AE.isUr();
    var isVerified = rcpt && rcpt.verified === true;
    var baseHref = (global.location && global.location.href) ? global.location.href.replace(/[^/]*$/, '') : '';
    var titleTxt = isVerified
      ? AE.t('Official Digital Receipt', 'مستند ڈیجیٹل رسید')
      : AE.t('Contribution Submission (Pending Verification)', 'تعاون ریکارڈ (تصدیق باقی)');
    var orgTxt = isVerified
      ? AE.t('Rahmat Group · Al-Ehsan Official', 'رحمت گروپ · الاحسان مستند')
      : AE.t('Rahmat Group · Pending Verification', 'رحمت گروپ · زیرِ تصدیق');
    var html =
      '<!doctype html><html lang="' + (rtl ? 'ur' : 'en') + '" dir="' + (rtl ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><title>' + AE.esc(titleTxt + ' ' + rcpt.receiptId) + '</title>' +
      '<style>' +
        '@page{size:A4 portrait;margin:12mm;}' +
        '@font-face{font-family:"AlQuran Neo v5x1";src:url("' + baseHref + 'fonts/AlQuranNeo-v5x1.woff2") format("woff2");font-weight:400;}' +
        '@font-face{font-family:"Jameel Noori Nastaleeq";src:url("' + baseHref + 'fonts/JameelNooriNastaleeq.woff2") format("woff2");font-weight:400;}' +
        '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
        'body{margin:0;padding:18px;font-family:' + (rtl ? '"Jameel Noori Nastaleeq",serif' : '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif') + ';line-height:' + (rtl ? '1.95' : '1.5') + ';background:#fff;color:#1c1914;}' +
        '.sheet{max-width:560px;margin:0 auto;border:2px solid #704904;border-radius:16px;overflow:hidden;}' +
        '.top{background:#0c4a38;color:#fffdf6;padding:20px;text-align:center;}' +
        '.id{display:inline-block;margin-top:8px;padding:4px 12px;border-radius:999px;border:1px solid #f3d796;font-family:monospace;font-weight:700;direction:ltr;}' +
        '.amt{padding:16px;text-align:center;background:#f8f4ea;border-bottom:1px dashed #b88424;font-size:28px;font-weight:800;color:#0c4a38;direction:ltr;}' +
        'table{width:100%;border-collapse:collapse;}' +
        'td{padding:9px 18px;border-bottom:1px solid #ece3d1;font-size:' + (rtl ? '16px' : '14px') + ';}' +
        'td.val{text-align:end;font-weight:' + (rtl ? '400' : '700') + ';}' +
        '.foot{padding:14px;text-align:center;background:#f8f4ea;font-size:' + (rtl ? '15px' : '13px') + ';color:#575148;}' +
      '</style></head><body>' +
      '<div class="sheet">' +
        '<div class="top">' +
          '<div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#f3d796;font-weight:' + (rtl ? '400' : '700') + ';">' + AE.esc(orgTxt) + '</div>' +
          '<h2 style="margin:6px 0 2px;font-weight:' + (rtl ? '400' : '800') + ';">' + AE.esc(titleTxt) + '</h2>' +
          '<div class="id">' + AE.esc(rcpt.receiptId) + '</div>' +
        '</div>' +
        '<div class="amt">' + AE.esc(fmtMoney(rcpt.amount, rcpt.currency) + ' (' + rcpt.currency + ')') + '</div>' +
        '<table>' +
          '<tr><td>' + AE.esc(AE.t('Status', 'حیثیت')) + '</td><td class="val">' + AE.esc(isVerified ? AE.t('Verified', 'تصدیق شدہ') : AE.t('Pending Verification', 'تصدیق باقی')) + '</td></tr>' +
          '<tr><td>' + AE.esc(AE.t('Date & Time', 'تاریخ و وقت')) + '</td><td class="val">' + AE.esc(fmtDateTime(rcpt.createdAt)) + '</td></tr>' +
          '<tr><td>' + AE.esc(AE.t('Donor Name', 'نام')) + '</td><td class="val">' + AE.esc(rcpt.donorName || AE.t('Well-Wisher', 'خیر خواہ')) + '</td></tr>' +
          (rcpt.donorEmail ? '<tr><td>' + AE.esc(AE.t('Donor Email', 'ای میل')) + '</td><td class="val" dir="ltr">' + AE.esc(rcpt.donorEmail) + '</td></tr>' : '') +
          '<tr><td>' + AE.esc(AE.t('Source', 'ذریعہ')) + '</td><td class="val">' + AE.esc(AE.t(rcpt.sourceTitleEn, rcpt.sourceTitleUr)) + '</td></tr>' +
          '<tr><td>' + AE.esc(AE.t('Fund', 'فنڈ')) + '</td><td class="val">' + AE.esc(getFundLabel(rcpt.fundCategory)) + '</td></tr>' +
          '<tr><td>' + AE.esc(AE.t('Method', 'طریقہ')) + '</td><td class="val">' + AE.esc(getChannelLabel(rcpt.channel)) + '</td></tr>' +
          '<tr><td>' + AE.esc(AE.t('Reference', 'حوالہ نمبر')) + '</td><td class="val" dir="ltr">' + AE.esc(rcpt.txRef || rcpt.receiptId) + '</td></tr>' +
        '</table>' +
        '<div class="foot">' + AE.esc(AE.t('Jazakumullahu Khairan Katheeran · Rahmat Group', 'جزاکم اللہ خیراً کثیراً · رحمت گروپ')) + '</div>' +
      '</div></body></html>';

    var win = null;
    try {
      var receiptBlob = new Blob([html], { type: 'text/html;charset=utf-8' });
      var receiptUrl = URL.createObjectURL(receiptBlob);
      win = global.open(receiptUrl, '_blank', 'width=680,height=820');
      if (win) {
        setTimeout(function () {
          try { win.focus(); win.print(); } catch (_) {}
          try { URL.revokeObjectURL(receiptUrl); } catch (_) {}
        }, 350);
        return;
      }
      try { URL.revokeObjectURL(receiptUrl); } catch (_) {}
    } catch (_) {}

    // Fallback in-page print if popup was blocked
    var pr = document.getElementById('ae-ha-print-root');
    if (!pr) {
      pr = document.createElement('div');
      pr.id = 'ae-ha-print-root';
      pr.style.display = 'none';
      document.body.appendChild(pr);
    }
    pr.innerHTML = renderReceiptCardHTML(rcpt);
    var cleanupPrint = function () {
      document.body.classList.remove('ae-ha-printing');
      if (pr) pr.innerHTML = '';
    };
    document.body.classList.add('ae-ha-printing');
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('afterprint', cleanupPrint, { once: true });
    }
    try { global.print(); } catch (_) { cleanupPrint(); }
    setTimeout(cleanupPrint, 30000);
  }

  function emailReceiptAction(rcpt) {
    var authEmail = (global.AEAuth && typeof global.AEAuth.getUser === 'function' && global.AEAuth.getUser() && global.AEAuth.getUser().email) || '';
    var targetEmail = rcpt.donorEmail || (ensureHundiState().donor.email) || authEmail || '';
    var isVerified = rcpt && rcpt.verified === true;
    var subject = (isVerified ? 'Official Digital Receipt ' : 'Contribution Submission ') + rcpt.receiptId + ' - Rahmat Group';
    var chStr = String(rcpt.channel || 'upi').toUpperCase();
    var lines = [
      'Assalamu Alaikum,',
      '',
      isVerified ? 'Rahmat Group Official Digital Receipt' : 'Rahmat Group Contribution Submission (Pending Verification)',
      'Receipt ID: ' + rcpt.receiptId,
      'Status: ' + (isVerified ? 'Verified' : 'Pending Verification'),
      'Amount: ' + fmtMoney(rcpt.amount, rcpt.currency) + ' (' + rcpt.currency + ')',
      'Date: ' + fmtDateTime(rcpt.createdAt),
      'Donor: ' + (rcpt.donorName || 'Well-Wisher'),
      'Source: ' + rcpt.sourceTitleEn,
      'Fund: ' + rcpt.fundCategory,
      'Method: ' + chStr,
      'Reference: ' + (rcpt.txRef || rcpt.receiptId),
      '',
      'Jazakumullahu Khairan Katheeran.'
    ];

    if (targetEmail && typeof fetch === 'function') {
      if (typeof fetch !== 'function' || !hasEdgeApi()) {
        AE.toast(AE.t('Receipt copy ready for ' + targetEmail, 'رسید کی کاپی ای میل کے لیے تیار ہے'));
        return;
      }
      edgeApiJson('/api/payments', {
        method: 'POST',
        body: {
          action: 'resend_email',
          receiptId: rcpt.receiptId || '',
          receiptToken: receiptTokenMemory[rcpt.receiptId] || rcpt.receiptToken || '',
          receipt: Object.assign({}, rcpt, { donorEmail: targetEmail })
        }
      }).then(function (data) {
        if (data && data.ok && data.emailStatus === 'sent') {
          AE.toast(AE.t('Receipt emailed to ' + targetEmail, targetEmail + ' پر رسید ای میل کر دی گئی۔'));
        } else {
          global.location.href = 'mailto:' + encodeURIComponent(targetEmail) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
        }
      }).catch(function () {
        global.location.href = 'mailto:' + encodeURIComponent(targetEmail) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
      });
      return;
    }

    global.location.href = 'mailto:' + encodeURIComponent(targetEmail) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
  }

  function openReceiptModal(rcpt, opts) {
    if (!rcpt) return;
    var o = opts || {};
    var isVerified = rcpt.verified === true;
    var statusPillHtml = o.justIssued
      ? '<div class="ae-ha-pill ' + (isVerified ? 'is-wa' : 'is-gold') + '" style="align-self:center;">' +
          ico(isVerified ? 'check' : 'clock', 15) +
          '<span class="' + urCls().trim() + '">' + AE.esc(isVerified
            ? AE.t('Payment Confirmed', 'ادائیگی کی تصدیق ہو گئی')
            : AE.t('Submission Recorded - Pending Verification', 'ریکارڈ محفوظ - تصدیق باقی')) + '</span>' +
        '</div>'
      : '';
    var bodyHtml = statusPillHtml + renderReceiptCardHTML(rcpt);

    var footHtml =
      '<button type="button" class="ae-ha-btn ae-ha-btn-sm' + urCls() + '" data-rcpt-print="1">' +
        ico('print', 16) + '<span>' + AE.esc(AE.t('Print / PDF', 'پرنٹ / پی ڈی ایف')) + '</span>' +
      '</button>' +
      '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-soft' + urCls() + '" data-rcpt-email="1">' +
        ico('mail', 16) + '<span>' + AE.esc(AE.t('Email Receipt', 'ای میل رسید')) + '</span>' +
      '</button>' +
      (!isCurrentRoute('inbox')
        ? '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-primary' + urCls() + '" data-rcpt-inbox="1">' +
            ico('inbox', 16) + '<span>' + AE.esc(AE.t('View in Inbox', 'ان باکس میں دیکھیں')) + '</span>' +
          '</button>'
        : '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-primary' + urCls() + '" data-modal-close="1">' +
            AE.esc(AE.t('Done', 'مکمل')) +
          '</button>');

    openModal({
      title: isVerified
        ? AE.t('Official Digital Receipt', 'مستند ڈیجیٹل رسید')
        : AE.t('Contribution Submission (Pending)', 'تعاون ریکارڈ (زیرِ تصدیق)'),
      icon: 'receipt',
      bodyHtml: bodyHtml,
      footHtml: footHtml,
      onMount: function (overlay) {
        var printBtn = overlay.querySelector('[data-rcpt-print]');
        var emailBtn = overlay.querySelector('[data-rcpt-email]');
        var inboxBtn = overlay.querySelector('[data-rcpt-inbox]');
        if (printBtn) printBtn.addEventListener('click', function () { printReceipt(rcpt); });
        if (emailBtn) emailBtn.addEventListener('click', function () { emailReceiptAction(rcpt); });
        if (inboxBtn) {
          inboxBtn.addEventListener('click', function () {
            closeActiveModal();
            AE.navigate('inbox', { highlightId: rcpt.receiptId });
          });
        }
      }
    });
  }

  // =========================================================================
  // 8. MASHAIKH RG FINANCE & RECEIPTS LEDGER (SHARED COMPONENT + CSV EXPORT)
  // =========================================================================

  function getMergedLedgerReceipts() {
    var ib = ensureInboxState();
    var map = Object.create(null);
    for (var i = 0; i < ui.liveLedgerRows.length; i++) {
      var lr = ui.liveLedgerRows[i];
      if (lr && lr.receiptId) map[lr.receiptId] = lr;
    }
    for (var j = 0; j < ib.messages.length; j++) {
      var m = ib.messages[j];
      if (m && m.receiptId) map[m.receiptId] = m;
    }
    var list = Object.keys(map).map(function (k) { return map[k]; });
    list.sort(function (a, b) {
      return (b.createdAtMs || Date.parse(b.createdAt) || 0) - (a.createdAtMs || Date.parse(a.createdAt) || 0);
    });
    return list;
  }

  function fetchLiveLedgerIfMashaikh() {
    if (!canViewHundiLedger() || ui.liveLedgerFetched || typeof fetch !== 'function') return;
    ui.liveLedgerFetched = true;
    if (!hasEdgeApi()) return;
    edgeApiJson('/api/receipts?mode=ledger', { method: 'GET' })
      .then(function (data) {
        if (data && data.ok && Array.isArray(data.receipts) && data.receipts.length) {
          ui.liveLedgerRows = data.receipts;
          if (isCurrentRoute('hundi') || isCurrentRoute('announcements')) AE.rerender(true);
        }
      })
      .catch(function () {});
  }

  function exportLedgerCsv(rows) {
    function csvCell(v) {
      var s = String(v === undefined || v === null ? '' : v);
      if (/^[\s]*[=+\-@\t\r]/.test(s)) {
        s = "'" + s;
      }
      return '"' + s.replace(/"/g, '""') + '"';
    }
    var header = ['Receipt ID', 'Date (UTC)', 'Donor Name', 'Donor Email', 'Source Type', 'Source Title', 'Primary Fund', 'Fund Breakdown', 'Amount', 'Currency', 'Channel', 'Transaction Ref'];
    var lines = [header.map(csvCell).join(',')];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var fbStr = Object.keys(r.fundBreakdown || {}).map(function (k) { return k + ':' + r.fundBreakdown[k]; }).join(' | ');
      lines.push([
        r.receiptId,
        r.createdAt,
        r.donorName,
        r.donorEmail,
        r.sourceType,
        r.sourceTitleEn,
        r.fundCategory,
        fbStr || (r.fundCategory + ':' + r.amount),
        r.amount,
        r.currency,
        r.channel,
        r.txRef
      ].map(csvCell).join(','));
    }

    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'rahmat-group-finance-ledger-' + todayKey() + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    AE.toast(AE.t('Contribution records CSV exported.', 'مالیاتی ریکارڈ CSV ڈاؤن لوڈ ہو گیا۔'));
  }

  function renderMashaikhLedgerHTML() {
    if (!canViewHundiLedger()) return '';
    var rows = getMergedLedgerReceipts();
    var activeCur = ensureHundiState().currency;
    var catTotals = { sadaqa: 0, ahdiya: 0, zakaat: 0, khankah: 0, madrasa: 0 };

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if ((r.currency || 'INR') !== activeCur) continue;
      var fb = r.fundBreakdown && Object.keys(r.fundBreakdown).length
        ? r.fundBreakdown
        : (function () { var o = {}; o[r.fundCategory || 'sadaqa'] = r.amount; return o; })();
      var fk = Object.keys(fb);
      for (var j = 0; j < fk.length; j++) {
        var normKey = fk[j] === 'atiya' ? 'ahdiya' : fk[j];
        if (Object.prototype.hasOwnProperty.call(catTotals, normKey)) {
          catTotals[normKey] = Math.round((catTotals[normKey] + (Number(fb[fk[j]]) || 0)) * 100) / 100;
        }
      }
    }

    return (
      '<section class="ae-ledger-panel" data-rg-ledger="1">' +
        '<div class="ae-ledger-head">' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<span class="ae-ha-pill is-gold">' + ico('ledger', 14) + '<span>' + AE.esc(AE.t('Mashaikh Admin', 'مشائخ ایڈمن')) + '</span></span>' +
            '<strong class="' + urCls().trim() + '">' + AE.esc(AE.t('Contribution Records', 'مالیاتی ریکارڈ')) + ' (' + rows.length + ')</strong>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-soft' + urCls() + '" data-ledger-toggle="1" aria-expanded="' + (ui.ledgerExpanded ? 'true' : 'false') + '">' +
              AE.esc(ui.ledgerExpanded ? AE.t('Collapse', 'سمیٹیں') : AE.t('View All', 'تفصیل دیکھیں')) +
            '</button>' +
            '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-gold' + urCls() + '" data-ledger-csv="1"' + (rows.length ? '' : ' disabled') + '>' +
              ico('download', 15) + '<span>' + AE.esc(AE.t('Export CSV', 'CSV ایکسپورٹ')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="ae-ledger-cats">' +
          FUNDS.map(function (f) {
            return (
              '<div class="ae-ledger-cat-box">' +
                '<span class="ae-ledger-cat-name' + urCls() + '">' + AE.esc(AE.t(f.en, f.ur)) + '</span>' +
                '<span class="ae-ledger-cat-val ae-ha-nums">' + AE.esc(fmtMoney(catTotals[f.id] || 0, activeCur)) + '</span>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
        (ui.ledgerExpanded
          ? (rows.length
              ? '<div class="ae-ledger-table-wrap"><table class="ae-ledger-table">' +
                  '<thead><tr>' +
                    '<th>' + AE.esc(AE.t('Receipt ID', 'رسید نمبر')) + '</th>' +
                    '<th>' + AE.esc(AE.t('Date', 'تاریخ')) + '</th>' +
                    '<th>' + AE.esc(AE.t('Donor', 'معاون')) + '</th>' +
                    '<th>' + AE.esc(AE.t('Fund', 'فنڈ')) + '</th>' +
                    '<th>' + AE.esc(AE.t('Amount', 'رقم')) + '</th>' +
                    '<th>' + AE.esc(AE.t('Method', 'طریقہ')) + '</th>' +
                  '</tr></thead><tbody>' +
                  rows.slice(0, 60).map(function (r) {
                    return (
                      '<tr data-open-rcpt="' + AE.esc(r.receiptId) + '" style="cursor:pointer;">' +
                        '<td><button type="button" data-open-rcpt="' + AE.esc(r.receiptId) + '" style="background:none;border:0;padding:4px 0;font-family:ui-monospace,monospace;font-weight:700;color:var(--accent);cursor:pointer;text-decoration:underline;">' + AE.esc(r.receiptId) + '</button></td>' +
                        '<td>' + AE.esc(fmtShortDate(r.createdAt)) + '</td>' +
                        '<td>' + AE.esc(r.donorName || 'Well-Wisher') + '</td>' +
                        '<td>' + AE.esc(getFundLabel(r.fundCategory)) + '</td>' +
                        '<td class="ae-ha-nums" style="font-weight:800;">' + AE.esc(fmtMoney(r.amount, r.currency)) + '</td>' +
                        '<td style="text-transform:uppercase;">' + AE.esc(r.channel) + '</td>' +
                      '</tr>'
                    );
                  }).join('') +
                '</tbody></table></div>'
              : '<div style="font-size:0.84rem;color:var(--text-muted);text-align:center;padding:8px;">' + AE.esc(AE.t('No receipts recorded yet.', 'ابھی کوئی رسید درج نہیں ہوئی۔')) + '</div>')
          : '') +
      '</section>'
    );
  }

  function bindMashaikhLedger(root) {
    var panel = root.querySelector('[data-rg-ledger]');
    if (!panel) return;
    var toggleBtn = panel.querySelector('[data-ledger-toggle]');
    var csvBtn = panel.querySelector('[data-ledger-csv]');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        ui.ledgerExpanded = !ui.ledgerExpanded;
        AE.rerender(true);
      });
    }
    if (csvBtn) {
      csvBtn.addEventListener('click', function () {
        exportLedgerCsv(getMergedLedgerReceipts());
      });
    }
    panel.addEventListener('click', function (ev) {
      var tr = ev.target.closest('[data-open-rcpt]');
      if (!tr) return;
      var rid = tr.getAttribute('data-open-rcpt');
      var list = getMergedLedgerReceipts();
      for (var i = 0; i < list.length; i++) {
        if (list[i].receiptId === rid) {
          openReceiptModal(list[i]);
          break;
        }
      }
    });
  }

  // =========================================================================
  // 9. POST RG ANNOUNCEMENT MODAL (MASHAIKH / RG ADMIN ONLY)
  // =========================================================================

  function openPostAnnouncementModal() {
    if (!canPostAnnouncements()) {
      AE.toast(AE.t('Mashaikh / RG Admin access required.', 'مشائخ / رحمت گروپ ایڈمن رسائی درکار ہے۔'));
      return;
    }

    var bodyHtml =
      '<div class="ae-ha-pill is-gold" style="align-self:flex-start;">' +
        ico('clock', 14) +
        '<span class="' + urCls().trim() + '">' + AE.esc(AE.t('Visible for 7 days', '7 دن تک ظاہر رہے گا')) + '</span>' +
      '</div>' +
      '<div>' +
        '<label class="ae-ha-field-label' + urCls() + '" for="ae-pa-cat">' + AE.esc(AE.t('Category', 'زمرہ')) + '</label>' +
        '<select id="ae-pa-cat" class="ae-ha-select" data-pa-cat="1">' +
          '<option value="majlis">' + AE.esc(AE.t('Majlis & Events', 'مجالس و پروگرام')) + '</option>' +
          '<option value="khankah">' + AE.esc(AE.t('Khankah Contribution', 'خانقاہ')) + '</option>' +
          '<option value="madrasa">' + AE.esc(AE.t('Madrasa & Talaba', 'مدرسہ و طلبہ')) + '</option>' +
          '<option value="safar">' + AE.esc(AE.t('Safar & Notice', 'سفر و اطلاع')) + '</option>' +
        '</select>' +
      '</div>' +
      '<div>' +
        '<label class="ae-ha-field-label" for="ae-pa-title-en">' + AE.esc(AE.t('Title (English)', 'عنوان (انگریزی)')) + ' *</label>' +
        '<input id="ae-pa-title-en" type="text" class="ae-ha-input" data-pa-title-en="1" placeholder="e.g., Weekly Islahi Majlis & Dua">' +
      '</div>' +
      '<div>' +
        '<label class="ae-ha-field-label ae-ur" for="ae-pa-title-ur">عنوان (اردو - اختیاری)</label>' +
        '<input id="ae-pa-title-ur" type="text" class="ae-ha-input ae-ur" dir="rtl" data-pa-title-ur="1" placeholder="مثلاً: ہفتہ وار اصلاحی مجلس">' +
      '</div>' +
      '<div>' +
        '<label class="ae-ha-field-label" for="ae-pa-body-en">' + AE.esc(AE.t('WhatsApp Announcement Text (English)', 'واٹس ایپ اعلان کا متن (انگریزی)')) + ' *</label>' +
        '<textarea id="ae-pa-body-en" class="ae-ha-textarea" data-pa-body-en="1" placeholder="Paste the Rahmat Group WhatsApp announcement here..."></textarea>' +
      '</div>' +
      '<div>' +
        '<label class="ae-ha-field-label ae-ur" for="ae-pa-body-ur">اعلان کا متن (اردو - اختیاری)</label>' +
        '<textarea id="ae-pa-body-ur" class="ae-ha-textarea ae-ur" dir="rtl" data-pa-body-ur="1" placeholder="اردو ترجمہ یا اصل اردو اعلان یہاں پیسٹ کریں..."></textarea>' +
      '</div>' +
      '<div style="padding:12px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);display:flex;flex-direction:column;gap:10px;">' +
        '<label style="display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;">' +
          '<span style="font-size:0.86rem;font-weight:700;" class="' + urCls().trim() + '">' + AE.esc(AE.t('Enable Direct Khankah / Madrasa Payment Bar', 'براہِ راست خانقاہ / مدرسہ ادائیگی شامل کریں')) + '</span>' +
          '<input type="checkbox" data-pa-pay-toggle="1" style="width:20px;height:20px;accent-color:var(--accent-emerald);">' +
        '</label>' +
        '<div data-pa-pay-opts="1" hidden style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
          '<div>' +
            '<label class="ae-ha-field-label" for="ae-pa-fund">' + AE.esc(AE.t('Default Fund', 'بنیادی فنڈ')) + '</label>' +
            '<select id="ae-pa-fund" class="ae-ha-select" data-pa-fund="1">' +
              FUNDS.map(function (f) {
                return '<option value="' + f.id + '"' + (f.id === 'khankah' ? ' selected' : '') + '>' + AE.esc(AE.t(f.en, f.ur)) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div>' +
            '<label class="ae-ha-field-label" for="ae-pa-cur">' + AE.esc(AE.t('Currency', 'کرنسی')) + '</label>' +
            '<select id="ae-pa-cur" class="ae-ha-select" data-pa-cur="1">' +
              CURRENCIES.map(function (c) {
                return '<option value="' + c.code + '">' + AE.esc(c.en) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div style="grid-column:1 / -1;">' +
            '<label class="ae-ha-field-label" for="ae-pa-amts">' + AE.esc(AE.t('Quick Amounts (comma-separated)', 'فوری رقوم')) + '</label>' +
            '<input id="ae-pa-amts" type="text" class="ae-ha-input" data-pa-amts="1" value="100, 500, 1000, 2500">' +
          '</div>' +
        '</div>' +
      '</div>';

    var footHtml =
      '<button type="button" class="ae-ha-btn' + urCls() + '" data-modal-close="1">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
      '<button type="button" class="ae-ha-btn ae-ha-btn-primary' + urCls() + '" data-pa-submit="1">' +
        ico('send', 16) + '<span>' + AE.esc(AE.t('Publish Announcement (7 Days)', 'اعلان شائع کریں (7 دن)')) + '</span>' +
      '</button>';

    openModal({
      title: AE.t('Post Announcement', 'اعلان شائع کریں'),
      icon: 'megaphone',
      bodyHtml: bodyHtml,
      footHtml: footHtml,
      onMount: function (overlay) {
        var catEl = overlay.querySelector('[data-pa-cat]');
        var payToggle = overlay.querySelector('[data-pa-pay-toggle]');
        var payOpts = overlay.querySelector('[data-pa-pay-opts]');
        var fundEl = overlay.querySelector('[data-pa-fund]');
        var submitBtn = overlay.querySelector('[data-pa-submit]');

        if (catEl && payToggle && payOpts && fundEl) {
          catEl.addEventListener('change', function () {
            if (catEl.value === 'khankah' || catEl.value === 'madrasa') {
              payToggle.checked = true;
              payOpts.hidden = false;
              fundEl.value = catEl.value;
            }
          });
          payToggle.addEventListener('change', function () {
            payOpts.hidden = !payToggle.checked;
          });
        }

        if (submitBtn) {
          submitBtn.addEventListener('click', function () {
            var titleEn = String((overlay.querySelector('[data-pa-title-en]').value || '')).trim();
            var titleUr = String((overlay.querySelector('[data-pa-title-ur]').value || '')).trim();
            var bodyEn = String((overlay.querySelector('[data-pa-body-en]').value || '')).trim();
            var bodyUr = String((overlay.querySelector('[data-pa-body-ur]').value || '')).trim();

            if ((!titleEn && !titleUr) || (!bodyEn && !bodyUr)) {
              AE.toast(AE.t('Please enter a title and announcement message.', 'براہِ کرم عنوان اور اعلان کا متن درج کریں۔'));
              return;
            }

            var payEnabled = Boolean(payToggle && payToggle.checked);
            var rawAmts = String((overlay.querySelector('[data-pa-amts]').value || '')).split(',')
              .map(function (s) { return Number(s.trim()); })
              .filter(function (n) { return isFinite(n) && n > 0; });

            var nowMs = Date.now();
            var payload = {
              category: (catEl && catEl.value) || 'majlis',
              titleEn: titleEn || titleUr,
              titleUr: titleUr || titleEn,
              bodyEn: bodyEn || bodyUr,
              bodyUr: bodyUr || bodyEn,
              arabicOpening: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',
              paymentEnabled: payEnabled,
              paymentFund: payEnabled ? ((fundEl && fundEl.value) || 'khankah') : '',
              defaultCurrency: payEnabled ? (overlay.querySelector('[data-pa-cur]').value || 'INR') : 'INR',
              suggestedAmounts: rawAmts.length ? rawAmts.slice(0, 5) : [100, 500, 1000, 2500],
              pinned: false
            };

            submitBtn.disabled = true;
            var saveLocal = function (serverItem) {
              var annState = ensureAnnState();
              var finalItem = normalizeAnnouncement(serverItem || Object.assign({
                id: uid('rg-ann'),
                publishedAt: nowMs,
                expiresAt: nowMs + SEVEN_DAYS_MS,
                source: 'local'
              }, payload));
              annState.customItems.unshift(finalItem);
              saveState();
              updateBadges();
              closeActiveModal();
              AE.toast(AE.t('Announcement published (visible for 7 days).', 'اعلان شائع ہو گیا (7 دن تک ظاہر رہے گا)۔'));
              if (isCurrentRoute('announcements')) AE.rerender(true);
            };

            if (typeof fetch !== 'function' || !hasEdgeApi()) {
              saveLocal(null);
              return;
            }
            edgeApiJson('/api/announcements', {
              method: 'POST',
              body: payload
            }).then(function (data) {
              saveLocal(data && data.ok && data.item ? data.item : null);
            }).catch(function () {
              saveLocal(null);
            });
          });
        }
      }
    });
  }

  // =========================================================================
  // 10. VIEW 1: RAHMAT GROUP ANNOUNCEMENTS ('announcements')
  // =========================================================================

  function renderAnnouncementsView(main) {
    AE.setTopbar({
      title: AE.t('Announcements', 'اعلانات'),
      productKey: null
    });

    var annState = ensureAnnState();
    var merged = collectMergedAnnouncements();
    var activeAll = merged.active;
    var readSet = Object.create(null);
    for (var ri = 0; ri < annState.readIds.length; ri++) readSet[annState.readIds[ri]] = true;

    var unreadCount = 0;
    for (var uiIdx = 0; uiIdx < activeAll.length; uiIdx++) {
      if (!readSet[activeAll[uiIdx].id]) unreadCount++;
    }

    var catChoices = fmOrder(ANN_CATEGORIES.slice(1), 'fid');
    var visibleAnnCats = [ANN_CATEGORIES[0]].concat(catChoices);
    if (ui.annCategory !== 'all' && !catChoices.some(function (c) { return c.id === ui.annCategory; })) {
      ui.annCategory = 'all';
    }
    var showContributeBar = fmVis('announcements_contribute_bar');
    var showWhatsappShare = fmVis('announcements_whatsapp_share');

    var filtered = activeAll.filter(function (item) {
      if (ui.annCategory === 'all') return true;
      if (ui.annCategory === 'khankah_madrasa') {
        return item.category === 'khankah' || item.category === 'madrasa';
      }
      return item.category === ui.annCategory;
    });

    var inboxUnread = getInboxUnreadCount();

    function categoryBadgeLabel(cat) {
      if (cat === 'khankah') return AE.t('Khankah', 'خانقاہ');
      if (cat === 'madrasa') return AE.t('Madrasa', 'مدرسہ');
      if (cat === 'safar') return AE.t('Safar & Notice', 'سفر و اطلاع');
      return AE.t('Majlis & Events', 'مجالس و پروگرام');
    }

    var cardsHtml = filtered.length
      ? filtered.map(function (item) {
          var isUnread = !readSet[item.id];
          var title = AE.t(item.titleEn, item.titleUr);
          var body = AE.t(item.bodyEn, item.bodyUr);
          var payBarHtml = '';
          if (item.paymentEnabled && showContributeBar) {
            var annVisFunds = getVisibleFunds();
            var annVisCurs = getVisibleCurrencies();
            var annCurs = annVisCurs.length ? annVisCurs : [CURRENCY_MAP.INR];
            var defCur = item.defaultCurrency || ensureHundiState().currency;
            if (!annCurs.some(function (c) { return c.code === defCur; })) {
              defCur = annCurs[0].code;
            }
            var defFund = item.paymentFund || 'khankah';
            if (annVisFunds.length && !annVisFunds.some(function (f) { return f.id === defFund; })) {
              defFund = annVisFunds[0].id;
            }
            var defAmt = (item.suggestedAmounts && item.suggestedAmounts[1]) || (item.suggestedAmounts && item.suggestedAmounts[0]) || 500;
            payBarHtml =
              '<div class="ae-ann-pay-bar" data-ann-pay-bar="' + AE.esc(item.id) + '">' +
                '<div class="ae-ann-pay-head">' +
                  '<span class="ae-ann-pay-title' + urCls() + '">' +
                    ico('coins', 17) +
                    '<span>' + AE.esc(fmTitle('announcements_contribute_bar', 'Contribute', 'تعاون کریں')) + '</span>' +
                  '</span>' +
                '</div>' +
                '<div class="ae-ann-pay-chips">' +
                  item.suggestedAmounts.map(function (amt) {
                    return '<button type="button" class="ae-ann-amt-chip' + (amt === defAmt ? ' is-active' : '') + '" data-ann-chip-amt="' + amt + '">' + AE.esc(fmtMoney(amt, defCur)) + '</button>';
                  }).join('') +
                '</div>' +
                '<div class="ae-ann-pay-inputs">' +
                  '<input type="number" inputmode="decimal" min="1" step="any" class="ae-ha-input ae-ha-nums" data-ann-custom-amt="1" value="' + defAmt + '" placeholder="' + AE.esc(AE.t('Amount', 'رقم')) + '" aria-label="' + AE.esc(AE.t('Contribution amount', 'تعاون کی رقم')) + '">' +
                  (fmVis('hundi_funds') && annVisFunds.length
                    ? '<select class="ae-ha-select" data-ann-fund="1" aria-label="' + AE.esc(fmTitle('hundi_funds', 'Fund category', 'فنڈ')) + '">' +
                        annVisFunds.map(function (f) {
                          return '<option value="' + f.id + '"' + (f.id === defFund ? ' selected' : '') + '>' + AE.esc(fmTitle(f.fid, f.en, f.ur)) + '</option>';
                        }).join('') +
                      '</select>'
                    : '') +
                  '<select class="ae-ha-select" data-ann-cur="1" aria-label="' + AE.esc(fmTitle('hundi_currencies', 'Currency', 'کرنسی')) + '">' +
                    annCurs.map(function (c) {
                      return '<option value="' + c.code + '"' + (c.code === defCur ? ' selected' : '') + '>' + AE.esc(c.code) + '</option>';
                    }).join('') +
                  '</select>' +
                  '<button type="button" class="ae-ha-btn ae-ha-btn-primary ae-ann-pay-go' + urCls() + '" data-ann-pay-now="' + AE.esc(item.id) + '">' +
                    ico('send', 16) + '<span>' + AE.esc(AE.t('Pay Now', 'ابھی ادا کریں')) + '</span>' +
                  '</button>' +
                '</div>' +
              '</div>';
          }

          return (
            '<article class="ae-ann-card' + (isUnread ? ' is-unread' : '') + '" data-ann-card="' + AE.esc(item.id) + '">' +
              '<div class="ae-ann-card-top">' +
                '<div class="ae-ann-badges">' +
                  (isUnread ? '<span class="ae-ann-unread-dot" title="' + AE.esc(AE.t('Unread', 'نیا اعلان')) + '"></span>' : '') +
                  '<span class="ae-ha-pill is-gold' + urCls() + '">' + AE.esc(categoryBadgeLabel(item.category)) + '</span>' +
                '</div>' +
                '<span class="ae-ha-pill is-warn' + urCls() + '" title="' + AE.esc(AE.t('Visible for 7 days after publishing', 'شائع ہونے کے 7 دن تک ظاہر رہے گا')) + '">' +
                  ico('clock', 13) +
                  '<span>' + AE.esc(formatExpiryCountdown(item.expiresAt)) + '</span>' +
                '</span>' +
              '</div>' +
              (item.arabicOpening ? '<div class="ae-ar ae-ann-arabic" lang="ar" dir="rtl">' + AE.esc(item.arabicOpening) + '</div>' : '') +
              '<h2 class="ae-ann-title' + urCls() + '">' + AE.esc(title) + '</h2>' +
              '<p class="ae-ann-body' + urCls() + '">' + AE.esc(body) + '</p>' +
              payBarHtml +
              '<div class="ae-ann-meta-row">' +
                '<span class="' + urCls().trim() + '" style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                  '<span>' + AE.esc(AE.t(item.senderEn, item.senderUr)) + '</span>' +
                  '<span aria-hidden="true">·</span>' +
                  '<bdi dir="ltr" style="font-family:system-ui,-apple-system,sans-serif;font-size:0.78rem;line-height:1.3;">' + AE.esc(fmtDateTime(item.publishedAt)) + '</bdi>' +
                '</span>' +
                '<div class="ae-ann-actions">' +
                  (isUnread
                    ? '<button type="button" class="ae-ha-btn ae-ha-btn-sm' + urCls() + '" data-ann-mark-read="' + AE.esc(item.id) + '">' +
                        ico('check', 14) + '<span>' + AE.esc(AE.t('Mark Read', 'پڑھا گیا')) + '</span>' +
                      '</button>'
                    : '') +
                  (showWhatsappShare
                    ? '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-soft' + urCls() + '" data-ann-wa-share="' + AE.esc(item.id) + '">' +
                        ico('whatsapp', 15) + '<span>' + AE.esc(fmTitle('announcements_whatsapp_share', 'Share on WhatsApp', 'واٹس ایپ شیئر')) + '</span>' +
                      '</button>'
                    : '') +
                '</div>' +
              '</div>' +
            '</article>'
          );
        }).join('')
      : '<div class="ae-ha-empty">' +
          '<div class="ae-ha-empty-ico">' + ico('megaphone', 24) + '</div>' +
          '<strong class="' + urCls().trim() + '">' + AE.esc(AE.t('No active announcements in this category', 'اس زمرے میں کوئی فعال اعلان موجود نہیں')) + '</strong>' +
          '<span style="font-size:0.84rem;color:var(--text-muted);" class="' + urCls().trim() + '">' + AE.esc(AE.t('Notices older than 7 days are automatically removed.', 'سات دن سے پرانے اعلانات خود بخود ہٹا دیے جاتے ہیں۔')) + '</span>' +
        '</div>';

    main.innerHTML =
      '<div class="ae-ha-wrap">' +
        '<section class="ae-ha-hero">' +
          '<div class="ae-ha-hero-top">' +
            '<div class="ae-ha-hero-copy">' +
              '<h1 class="ae-ha-hero-title' + urCls() + '">' + AE.esc(AE.t('Announcements', 'اعلانات')) + '</h1>' +
              '<p class="ae-ha-hero-sub' + urCls() + '">' + AE.esc(AE.t('Majalis, Khankah, Madrasa & Safar updates.', 'مجالس، خانقاہ، مدرسہ اور اسفار کے اعلانات۔')) + '</p>' +
            '</div>' +
            '<div class="ae-ha-hero-actions">' +
              (canPostAnnouncements()
                ? '<button type="button" class="ae-ha-hero-btn is-gold' + urCls() + '" data-ann-post-btn="1">' +
                    ico('plus', 16) + '<span>' + AE.esc(AE.t('Post Announcement', 'اعلان شائع کریں')) + '</span>' +
                  '</button>'
                : '') +
              '<button type="button" class="ae-ha-hero-btn' + urCls() + '" data-nav-route="hundi">' +
                ico('coins', 16) + '<span>' + AE.esc(AE.t('Digital Hundi', 'ڈیجیٹل ہنڈی')) + '</span>' +
              '</button>' +
              '<button type="button" class="ae-ha-hero-btn' + urCls() + '" data-nav-route="inbox">' +
                ico('inbox', 16) + '<span>' + AE.esc(AE.t('Inbox', 'ان باکس')) + '</span>' +
                (inboxUnread > 0 ? '<span class="ae-ha-count-pill">' + inboxUnread + '</span>' : '') +
              '</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
          '<div class="ae-chip-row" style="padding:0;margin:0;flex:1 1 0%;min-width:0;max-width:100%;">' +
            visibleAnnCats.map(function (cat) {
              var act = ui.annCategory === cat.id;
              var lbl = cat.fid ? fmTitle(cat.fid, cat.en, cat.ur) : AE.t(cat.en, cat.ur);
              return '<button type="button" class="ae-chip' + (act ? ' active' : '') + urCls() + '" data-ann-cat="' + cat.id + '">' + AE.esc(lbl) + '</button>';
            }).join('') +
          '</div>' +
          (unreadCount > 0
            ? '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-soft' + urCls() + '" data-ann-read-all="1">' +
                ico('check', 14) + '<span>' + AE.esc(AE.t('Mark All Read (' + unreadCount + ')', 'سب پڑھا ہوا نشان زد کریں (' + unreadCount + ')')) + '</span>' +
              '</button>'
            : '') +
        '</div>' +

        '<div class="ae-ann-list">' + cardsHtml + '</div>' +

        renderMashaikhLedgerHTML() +
      '</div>';

    // Bind events on freshly created wrapper (prevents duplicate listeners on rerender)
    var root = main.querySelector('.ae-ha-wrap') || main;
    root.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav-route]');
      if (navBtn) {
        AE.navigate(navBtn.getAttribute('data-nav-route'));
        return;
      }
      var postBtn = ev.target.closest('[data-ann-post-btn]');
      if (postBtn) {
        openPostAnnouncementModal();
        return;
      }
      var catBtn = ev.target.closest('[data-ann-cat]');
      if (catBtn) {
        ui.annCategory = catBtn.getAttribute('data-ann-cat') || 'all';
        AE.rerender(true);
        return;
      }
      var readAllBtn = ev.target.closest('[data-ann-read-all]');
      if (readAllBtn) {
        markAllAnnouncementsRead();
        AE.rerender(true);
        return;
      }
      var markBtn = ev.target.closest('[data-ann-mark-read]');
      if (markBtn) {
        markAnnouncementRead(markBtn.getAttribute('data-ann-mark-read'));
        return;
      }
      var chipAmtBtn = ev.target.closest('[data-ann-chip-amt]');
      if (chipAmtBtn) {
        var bar = chipAmtBtn.closest('[data-ann-pay-bar]');
        if (bar) {
          var amtVal = chipAmtBtn.getAttribute('data-ann-chip-amt');
          var inp = bar.querySelector('[data-ann-custom-amt]');
          if (inp) inp.value = amtVal;
          var chips = bar.querySelectorAll('[data-ann-chip-amt]');
          for (var c = 0; c < chips.length; c++) chips[c].classList.toggle('is-active', chips[c] === chipAmtBtn);
        }
        return;
      }
      var payNowBtn = ev.target.closest('[data-ann-pay-now]');
      if (payNowBtn) {
        var annId = payNowBtn.getAttribute('data-ann-pay-now');
        var barEl = payNowBtn.closest('[data-ann-pay-bar]');
        var targetItem = null;
        for (var a = 0; a < activeAll.length; a++) {
          if (activeAll[a].id === annId) { targetItem = activeAll[a]; break; }
        }
        if (!targetItem || !barEl) return;
        markAnnouncementRead(annId, true);
        var amtNum = parseFloat((barEl.querySelector('[data-ann-custom-amt]') || {}).value);
        var fundVal = (barEl.querySelector('[data-ann-fund]') || {}).value || targetItem.paymentFund || 'khankah';
        var curVal = (barEl.querySelector('[data-ann-cur]') || {}).value || targetItem.defaultCurrency || 'INR';
        if (!isFinite(amtNum) || amtNum <= 0) {
          AE.toast(AE.t('Please enter a valid contribution amount.', 'براہِ کرم درست رقم درج کریں۔'));
          return;
        }
        openRGPaymentModal({
          sourceType: 'announcement',
          announcementId: targetItem.id,
          sourceTitleEn: targetItem.titleEn,
          sourceTitleUr: targetItem.titleUr,
          amount: amtNum,
          currency: curVal,
          fundCategory: fundVal
        });
        return;
      }
      var waBtn = ev.target.closest('[data-ann-wa-share]');
      if (waBtn) {
        var shareId = waBtn.getAttribute('data-ann-wa-share');
        var shareItem = null;
        for (var s = 0; s < activeAll.length; s++) {
          if (activeAll[s].id === shareId) { shareItem = activeAll[s]; break; }
        }
        if (!shareItem) return;
        markAnnouncementRead(shareId, true);
        var shareText =
          '*' + AE.t(shareItem.titleEn, shareItem.titleUr) + '*\n' +
          AE.t(shareItem.sourceLabelEn, shareItem.sourceLabelUr) + '\n\n' +
          AE.t(shareItem.bodyEn, shareItem.bodyUr) + '\n\n' +
          'Shared via Al-Ehsan Sanctuary';
        var waUrl = 'https://wa.me/?text=' + encodeURIComponent(shareText);
        try { global.open(waUrl, '_blank', 'noopener'); } catch (_) { copyStr(shareText, 'Announcement'); }
      }
    });

    // Update quick chip currency symbols when user changes announcement currency selector
    root.addEventListener('change', function (ev) {
      var curSel = ev.target.closest('[data-ann-cur]');
      if (!curSel) return;
      var bar = curSel.closest('[data-ann-pay-bar]');
      if (!bar) return;
      var nextCur = curSel.value;
      var chips = bar.querySelectorAll('[data-ann-chip-amt]');
      for (var i = 0; i < chips.length; i++) {
        chips[i].textContent = fmtMoney(chips[i].getAttribute('data-ann-chip-amt'), nextCur);
      }
    });

    bindMashaikhLedger(root);
    refreshLiveAnnouncements(false);
    fetchLiveLedgerIfMashaikh();
  }

  // =========================================================================
  // 11. VIEW 2: DIGITAL HUNDI ('hundi')
  // =========================================================================

  function renderHundiView(main, params) {
    AE.setTopbar({
      title: AE.t('Digital Hundi', 'ڈیجیٹل ہنڈی'),
      productKey: null
    });

    var h = ensureHundiState();

    // Auto-fallback active currency, fund, and occasion when hidden via Feature Control
    var visibleCurrencies = getVisibleCurrencies();
    if (visibleCurrencies.length) {
      if (!visibleCurrencies.some(function (c) { return c.code === h.currency; })) {
        h.currency = visibleCurrencies[0].code;
      }
    } else {
      var curMetaH = CURRENCY_MAP[h.currency];
      if (!curMetaH || !fmVis(curMetaH.fid)) h.currency = 'INR';
    }

    var visibleFunds = getVisibleFunds();
    if (visibleFunds.length) {
      if (!visibleFunds.some(function (f) { return f.id === h.selectedFund; })) {
        h.selectedFund = visibleFunds[0].id;
      }
    } else {
      var fundMetaH = FUND_MAP[h.selectedFund];
      if (!fundMetaH || !fmVis(fundMetaH.fid)) h.selectedFund = 'sadaqa';
    }

    var visibleReasons = getVisibleReasons();
    if (visibleReasons.length) {
      if (!visibleReasons.some(function (r) { return r.id === h.selectedReason; })) {
        h.selectedReason = visibleReasons[0].id;
      }
    } else {
      var reasonMetaH = REASON_MAP[h.selectedReason];
      if (!reasonMetaH || !fmVis(reasonMetaH.fid)) h.selectedReason = 'daily';
    }

    var stats = computeHundiStats(h.currency);
    var isDropping = (Date.now() - ui.lastDropAnimAt) < 950;
    var inboxUnread = getInboxUnreadCount();
    var annUnread = getAnnouncementsUnreadCount();

    var breakdownChips = Object.keys(stats.fundBreakdown).map(function (k) {
      return '<span class="ae-ha-pill is-gold' + urCls() + '">' + AE.esc(getFundLabel(k)) + ': ' + AE.esc(fmtMoney(stats.fundBreakdown[k], stats.currency)) + '</span>';
    }).join('');

    var otherCurKeys = Object.keys(stats.otherCurrencies);
    var otherCurNote = otherCurKeys.length
      ? '<div style="font-size:0.76rem;color:var(--text-muted);text-align:center;">' +
          AE.esc(AE.t('Other currencies in Hundi: ', 'دیگر کرنسیوں میں رقم: ')) +
          otherCurKeys.map(function (c) { return fmtMoney(stats.otherCurrencies[c], c); }).join(' · ') +
        '</div>'
      : '';

    var notifPerm = (typeof Notification !== 'undefined' && Notification.permission) ? Notification.permission : 'unsupported';
    var notifBtnText = notifPerm === 'granted'
      ? AE.t('Notifications Enabled', 'نوٹیفکیشن فعال ہے')
      : (notifPerm === 'denied'
          ? AE.t('Notifications Blocked', 'نوٹیفکیشن بلاک ہے')
          : AE.t('Enable Alerts', 'الرٹ آن کریں'));

    // Pending Entries list (filtered to active currency first, or showing all with currency tags!)
    var pendingHtml = h.entries.length
      ? h.entries.map(function (e) {
          var rObj = REASON_MAP[e.reason] || REASON_MAP.daily;
          return (
            '<div class="ae-hundi-entry-row">' +
              '<div class="ae-hundi-entry-main">' +
                '<div class="ae-hundi-entry-ico">' + ico(rObj.icon, 19) + '</div>' +
                '<div class="ae-hundi-entry-meta">' +
                  '<div class="ae-hundi-entry-title' + urCls() + '">' +
                    '<span>' + AE.esc(AE.t(rObj.en, rObj.ur)) + '</span>' +
                    '<span class="ae-ha-pill is-emerald' + urCls() + '">' + AE.esc(getFundLabel(e.fund)) + '</span>' +
                  '</div>' +
                  '<div class="ae-hundi-entry-sub' + urCls() + '">' +
                    AE.esc(fmtDateTime(e.createdAt)) + (e.note ? ' · ' + AE.esc(e.note) : '') +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="ae-hundi-entry-right">' +
                '<span class="ae-hundi-entry-amt ae-ha-nums">' + AE.esc(fmtMoney(e.amount, e.currency)) + '</span>' +
                '<button type="button" class="ae-ha-icon-btn" data-hundi-undo="' + AE.esc(e.id) + '" title="' + AE.esc(AE.t('Undo / Remove entry', 'حذف کریں')) + '" aria-label="' + AE.esc(AE.t('Undo entry', 'حذف کریں')) + '">' +
                  ico('trash', 15) +
                '</button>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<div class="ae-ha-empty">' +
          '<div class="ae-ha-empty-ico">' + ico('coins', 24) + '</div>' +
          '<strong class="' + urCls().trim() + '">' + AE.esc(AE.t('Your Digital Hundi is ready for today\'s Sadaqa', 'آپ کی ڈیجیٹل ہنڈی آج کے صدقے کے لیے تیار ہے')) + '</strong>' +
          '<span style="font-size:0.84rem;color:var(--text-muted);" class="' + urCls().trim() + '">' + AE.esc(AE.t('Pick an occasion above and drop any amount, small or large, with sincerity.', 'اوپر سے موقع منتخب کریں اور اخلاص کے ساتھ جتنی توفیق ہو ہنڈی میں ڈالیں۔')) + '</span>' +
        '</div>';

    var transfersHtml = h.transfers.length
      ? h.transfers.map(function (tr) {
          return (
            '<div class="ae-hundi-entry-row">' +
              '<div class="ae-hundi-entry-main">' +
                '<div class="ae-hundi-entry-ico" style="background:var(--emerald-soft);color:var(--accent-emerald);">' + ico('receipt', 19) + '</div>' +
                '<div class="ae-hundi-entry-meta">' +
                  '<div class="ae-hundi-entry-title">' +
                    '<span style="font-family:ui-monospace,monospace;">' + AE.esc(tr.receiptId) + '</span>' +
                    '<span class="ae-ha-pill is-wa' + urCls() + '">' + AE.esc(AE.t('Transferred to RG', 'رحمت گروپ کو منتقل')) + '</span>' +
                  '</div>' +
                  '<div class="ae-hundi-entry-sub' + urCls() + '">' +
                    AE.esc(fmtDateTime(tr.transferredAt)) + ' · ' + AE.esc(getChannelLabel(tr.channel)) +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="ae-hundi-entry-right">' +
                '<span class="ae-hundi-entry-amt ae-ha-nums">' + AE.esc(fmtMoney(tr.amount, tr.currency)) + '</span>' +
                '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-soft' + urCls() + '" data-view-rcpt-id="' + AE.esc(tr.receiptId) + '">' +
                  AE.esc(AE.t('Receipt', 'رسید')) +
                '</button>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<div class="ae-ha-empty">' +
          '<div class="ae-ha-empty-ico">' + ico('receipt', 24) + '</div>' +
          '<strong class="' + urCls().trim() + '">' + AE.esc(AE.t('No transfers to Rahmat Group yet', 'ابھی رحمت گروپ کو کوئی منتقلی نہیں ہوئی')) + '</strong>' +
          '<span style="font-size:0.84rem;color:var(--text-muted);" class="' + urCls().trim() + '">' + AE.esc(AE.t('Accumulate daily Sadaqa in your Hundi and transfer anytime for an instant digital receipt.', 'روزانہ صدقہ ہنڈی میں جمع کریں اور کسی بھی وقت رحمت گروپ کو بھیج کر فوری ڈیجیٹل رسید حاصل کریں۔')) + '</span>' +
        '</div>';

    var isSendEmpty = (stats.pendingCount === 0 || stats.pendingBalance <= 0);
    var showKpi = fmVis('hundi_kpi_summary');
    var showJar = fmVis('hundi_jar');
    var showReminder = fmVis('hundi_morning_reminder');
    var visibleHistoryTabs = fmVis('hundi_history_tabs')
      ? fmOrder([
          { fid: 'hundi_tab_pending',   id: 'pending',   en: 'In Hundi', ur: 'ہنڈی میں',  cnt: h.entries.length },
          { fid: 'hundi_tab_transfers', id: 'transfers', en: 'Sent',     ur: 'بھیجی گئی', cnt: h.transfers.length }
        ], 'fid')
      : [];
    var showHistory = visibleHistoryTabs.length > 0;
    if (showHistory && !visibleHistoryTabs.some(function (tb) { return tb.id === ui.hundiTab; })) {
      ui.hundiTab = visibleHistoryTabs[0].id;
    }

    var kpiHtml = showKpi
      ? '<section class="ae-hundi-kpi-grid" aria-label="' + AE.esc(fmTitle('hundi_kpi_summary', 'Digital Hundi Summary', 'ڈیجیٹل ہنڈی خلاصہ')) + '">' +
          '<div class="ae-hundi-kpi is-highlight">' +
            '<span class="ae-hundi-kpi-lbl' + urCls() + '">' + AE.esc(AE.t('Current Hundi Balance', 'ہنڈی میں موجود رقم')) + '</span>' +
            '<span class="ae-hundi-kpi-val ae-ha-nums">' + AE.esc(fmtMoney(stats.pendingBalance, stats.currency)) + '</span>' +
            '<span class="ae-hundi-kpi-sub' + urCls() + '">' + AE.esc(stats.pendingCount + ' ' + AE.t(stats.pendingCount === 1 ? 'pending entry' : 'pending entries', 'اندراجات')) + '</span>' +
          '</div>' +
          '<div class="ae-hundi-kpi">' +
            '<span class="ae-hundi-kpi-lbl' + urCls() + '">' + AE.esc(AE.t('Added Today', 'آج کا صدقہ')) + '</span>' +
            '<span class="ae-hundi-kpi-val ae-ha-nums">' + AE.esc(fmtMoney(stats.todayTotal, stats.currency)) + '</span>' +
            '<span class="ae-hundi-kpi-sub' + urCls() + '">' + AE.esc(hasAddedSadaqaToday() ? AE.t('Logged today', 'آج درج ہو گیا') : AE.t('Not yet', 'ابھی نہیں')) + '</span>' +
          '</div>' +
          '<div class="ae-hundi-kpi">' +
            '<span class="ae-hundi-kpi-lbl' + urCls() + '">' + AE.esc(AE.t('This Month Total', 'اس ماہ کا مجموعہ')) + '</span>' +
            '<span class="ae-hundi-kpi-val ae-ha-nums">' + AE.esc(fmtMoney(stats.monthTotal, stats.currency)) + '</span>' +
          '</div>' +
          '<div class="ae-hundi-kpi">' +
            '<span class="ae-hundi-kpi-lbl' + urCls() + '">' + AE.esc(AE.t('Transferred to RG', 'رحمت گروپ کو منتقل')) + '</span>' +
            '<span class="ae-hundi-kpi-val ae-ha-nums">' + AE.esc(fmtMoney(stats.transferredTotal, stats.currency)) + '</span>' +
            '<span class="ae-hundi-kpi-sub' + urCls() + '">' + AE.esc(h.transfers.length + ' ' + AE.t(h.transfers.length === 1 ? 'receipt' : 'receipts', 'رسیدیں')) + '</span>' +
          '</div>' +
        '</section>'
      : '';

    var jarCardHtml = showJar
      ? '<div class="ae-hundi-jar-card" aria-label="' + AE.esc(fmTitle('hundi_jar', 'Digital Hundi Jar', 'ڈیجیٹل ہنڈی مرتبان')) + '">' +
          renderHundiJarSVG(stats, isDropping) +
          '<div class="ae-hundi-jar-balance">' +
            '<span class="ae-hundi-jar-balance-lbl' + urCls() + '">' + AE.esc(AE.t('Ready to Send', 'بھیجنے کے لیے تیار')) + '</span>' +
            '<span class="ae-hundi-jar-balance-val ae-ha-nums" role="status" aria-live="polite" aria-atomic="true">' + AE.esc(fmtMoney(stats.pendingBalance, stats.currency)) + '</span>' +
          '</div>' +
          (breakdownChips ? '<div class="ae-hundi-jar-breakdown">' + breakdownChips + '</div>' : '') +
          otherCurNote +
          '<button type="button" class="ae-ha-btn ae-ha-btn-primary ae-ha-btn-block' + (isSendEmpty ? ' is-empty-muted' : '') + urCls() + '" data-hundi-transfer-btn="1"' + (isSendEmpty ? ' disabled aria-disabled="true"' : ' aria-disabled="false"') + '>' +
            ico('send', 17) +
            '<span>' + AE.esc(AE.t('Send to Rahmat Group', 'رحمت گروپ کو بھیجیں')) + '</span>' +
          '</button>' +
          (isSendEmpty
            ? '<div class="ae-hundi-send-hint' + urCls() + '">' + AE.esc(AE.t('Add Sadaqa to your Digital Hundi to enable transfer to Rahmat Group.', 'رحمت گروپ کو بھیجنے کے لیے پہلے ہنڈی میں صدقہ شامل کریں۔')) + '</div>'
            : '') +
          '<div class="ae-hundi-hadith-strip">' +
            '<div class="ae-ar ae-hundi-hadith-ar" lang="ar" dir="rtl">اَلصَّدَقَةُ تُطْفِئُ الْخَطِيْئَةَ كَمَا يُطْفِئُ الْمَآءُ النَّارَ</div>' +
            '<div class="ae-hundi-hadith-tr' + urCls() + '">' + AE.esc(AE.t('Charity extinguishes sin just as water extinguishes fire. (Tirmidhi)', 'صدقہ گناہ کو اس طرح بجھا دیتا ہے جیسے پانی آگ کو بجھا دیتا ہے۔ (ترمذی)')) + '</div>' +
          '</div>' +
        '</div>'
      : '';

    var currenciesBlockHtml = visibleCurrencies.length
      ? '<div>' +
          '<div class="ae-ha-field-label' + urCls() + '"><span>' + AE.esc(fmTitle('hundi_currencies', 'Currency', 'کرنسی منتخب کریں')) + '</span></div>' +
          '<div class="ae-hundi-currency-row">' +
            visibleCurrencies.map(function (c) {
              return '<button type="button" class="ae-hundi-cur-btn' + (h.currency === c.code ? ' is-active' : '') + '" data-hundi-cur="' + c.code + '">' + AE.esc(fmTitle(c.fid, c.en, c.ur)) + '</button>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    var fundBlockHtml = (fmVis('hundi_funds') && visibleFunds.length)
      ? '<div>' +
          '<div class="ae-ha-field-label' + urCls() + '"><span>' + AE.esc(fmTitle('hundi_funds', 'Fund', 'فنڈ')) + '</span></div>' +
          '<div class="ae-hundi-fund-row">' +
            visibleFunds.map(function (f) {
              var isFundActive = h.selectedFund === f.id;
              return '<button type="button" class="ae-hundi-fund-pill' + (isFundActive ? ' is-active' : '') + urCls() + '" data-hundi-fund="' + f.id + '" aria-pressed="' + (isFundActive ? 'true' : 'false') + '">' + AE.esc(fmTitle(f.fid, f.en, f.ur)) + '</button>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    var occasionsBlockHtml = visibleReasons.length
      ? '<div>' +
          '<div class="ae-ha-field-label' + urCls() + '"><span>' + AE.esc(fmTitle('hundi_occasions', 'Occasion', 'موقع')) + '</span></div>' +
          '<div class="ae-hundi-reason-grid">' +
            visibleReasons.map(function (r) {
              var act = h.selectedReason === r.id;
              return (
                '<button type="button" class="ae-hundi-reason-chip' + (act ? ' is-active' : '') + urCls() + '" data-hundi-reason="' + r.id + '">' +
                  '<span class="ae-hundi-reason-ico">' + ico(r.icon, 15) + '</span>' +
                  '<span>' + AE.esc(fmTitle(r.fid, r.en, r.ur)) + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    var calcOptBlocks = fmOrder([
      { fid: 'hundi_currencies', html: currenciesBlockHtml },
      { fid: 'hundi_occasions',  html: occasionsBlockHtml }
    ], 'fid');
    var calcTopHtml = '';
    if (calcOptBlocks.length === 2) {
      calcTopHtml = calcOptBlocks[0].html + fundBlockHtml + calcOptBlocks[1].html;
    } else if (calcOptBlocks.length === 1) {
      calcTopHtml = calcOptBlocks[0].fid === 'hundi_currencies'
        ? (calcOptBlocks[0].html + fundBlockHtml)
        : (fundBlockHtml + calcOptBlocks[0].html);
    } else {
      calcTopHtml = fundBlockHtml;
    }

    var workbenchHtml =
      '<section class="ae-hundi-workbench"' + (showJar ? '' : ' style="grid-template-columns:1fr;"') + '>' +
        jarCardHtml +
        '<div class="ae-hundi-calc-card">' +
          calcTopHtml +
          '<div>' +
            '<label class="ae-ha-field-label' + urCls() + '" for="ae-hundi-amt-input"><span>' + AE.esc(AE.t('Amount', 'رقم')) + '</span></label>' +
            '<div class="ae-hundi-amount-box">' +
              '<span class="ae-hundi-amount-sym">' + AE.esc((CURRENCY_MAP[h.currency] || CURRENCY_MAP.INR).sym) + '</span>' +
              '<input id="ae-hundi-amt-input" type="number" inputmode="decimal" min="1" step="any" class="ae-hundi-amount-input" data-hundi-amt="1" placeholder="0">' +
            '</div>' +
            '<div class="ae-hundi-quick-row" style="margin-top:8px;">' +
              [10, 20, 50, 100, 500].map(function (n) {
                return '<button type="button" class="ae-hundi-quick-chip" data-hundi-add="' + n + '">+' + n + '</button>';
              }).join('') +
              '<button type="button" class="ae-hundi-quick-chip is-clear' + urCls() + '" data-hundi-clear="1">' + AE.esc(AE.t('Clear', 'صاف')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<label class="ae-ha-field-label' + urCls() + '" for="ae-hundi-note-input"><span>' + AE.esc(AE.t('Note (Optional)', 'نوٹ (اختیاری)')) + '</span></label>' +
            '<input id="ae-hundi-note-input" type="text" class="ae-ha-input' + urCls() + '" data-hundi-note="1" maxlength="160" placeholder="' + AE.esc(AE.t('e.g., Shukrana for good health, Isal-e-Sawab for parents', 'مثلاً: صحت پر شکرانہ، والدین کے ایصالِ ثواب کے لیے')) + '">' +
          '</div>' +
          '<button type="button" class="ae-ha-btn ae-ha-btn-gold ae-ha-btn-block' + urCls() + '" style="min-height:48px;font-size:0.96rem;" data-hundi-drop="1">' +
            ico('coins', 19) +
            '<span>' + AE.esc(AE.t('Add to Hundi', 'ہنڈی میں شامل کریں')) + '</span>' +
          '</button>' +
        '</div>' +
      '</section>';

    var reminderHtml = showReminder
      ? '<section class="ae-hundi-reminder-card">' +
          '<div class="ae-hundi-reminder-head">' +
            '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
              '<div class="ae-hundi-morning-ico">' + ico('sun', 20) + '</div>' +
              '<div style="min-width:0;">' +
                '<div style="font-size:0.96rem;font-weight:800;" class="' + urCls().trim() + '">' + AE.esc(fmTitle('hundi_morning_reminder', 'Morning Sadaqa Reminder', 'صبح کے صدقے کی یاددہانی')) + '</div>' +
                '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:1.08rem;color:var(--accent);line-height:1.7;">اَللّٰهُمَّ أَعْطِ مُنْفِقًا خَلَفًا</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="ae-ha-switch" role="switch" aria-checked="' + (h.reminder.enabled ? 'true' : 'false') + '" data-rem-toggle="1" aria-label="' + AE.esc(AE.t('Toggle morning Sadaqa reminder', 'صبح کی یاددہانی آن یا آف کریں')) + '">' +
              '<span class="ae-ha-switch-thumb"></span>' +
            '</button>' +
          '</div>' +
          '<div class="ae-hundi-reminder-controls">' +
            '<label style="display:inline-flex;align-items:center;gap:8px;font-size:0.84rem;font-weight:700;">' +
              '<span class="' + urCls().trim() + '">' + AE.esc(AE.t('Reminder Time:', 'یاددہانی کا وقت:')) + '</span>' +
              '<input type="time" class="ae-ha-input" style="width:auto;min-height:36px;padding:4px 10px;" data-rem-time="1" value="' + AE.esc(h.reminder.time || '07:30') + '">' +
            '</label>' +
            (notifPerm !== 'unsupported'
              ? '<button type="button" class="ae-ha-btn ae-ha-btn-sm' + (notifPerm === 'granted' ? ' ae-ha-btn-soft' : '') + urCls() + '" data-rem-perm="1">' +
                  ico('bell', 15) + '<span>' + AE.esc(notifBtnText) + '</span>' +
                '</button>'
              : '') +
          '</div>' +
        '</section>'
      : '';

    var historyHtml = showHistory
      ? '<section aria-label="' + AE.esc(fmTitle('hundi_history_tabs', 'In Hundi & Sent History', 'اندراجات اور بھیجی گئی تاریخ')) + '">' +
          '<div class="ae-seg" role="tablist">' +
            visibleHistoryTabs.map(function (tb) {
              var act = ui.hundiTab === tb.id;
              return (
                '<button type="button" class="ae-seg-btn' + (act ? ' active' : '') + urCls() + '" data-hundi-tab="' + tb.id + '" role="tab" aria-selected="' + (act ? 'true' : 'false') + '">' +
                  AE.esc(fmTitle(tb.fid, tb.en, tb.ur) + ' (' + tb.cnt + ')') +
                '</button>'
              );
            }).join('') +
          '</div>' +
          '<div class="ae-hundi-ledger-list">' +
            (ui.hundiTab === 'transfers' ? transfersHtml : pendingHtml) +
          '</div>' +
        '</section>'
      : '';

    var hundiOrderedBlocks = fmOrder([
      { fid: 'hundi_kpi_summary',      html: kpiHtml },
      { fid: 'hundi_jar',              html: workbenchHtml },
      { fid: 'hundi_morning_reminder', html: reminderHtml },
      { fid: 'hundi_history_tabs',     html: historyHtml }
    ], 'fid');
    if (!showJar) {
      var insertIdx = (hundiOrderedBlocks.length && hundiOrderedBlocks[0].fid === 'hundi_kpi_summary') ? 1 : 0;
      hundiOrderedBlocks.splice(insertIdx, 0, { fid: 'hundi_calc_only', html: workbenchHtml });
    }

    main.innerHTML =
      '<div class="ae-ha-wrap">' +
        /* Hero Header */
        '<section class="ae-ha-hero">' +
          '<div class="ae-ha-hero-top">' +
            '<div class="ae-ha-hero-copy">' +
              '<h1 class="ae-ha-hero-title' + urCls() + '">' + AE.esc(AE.t('Digital Hundi', 'ڈیجیٹل ہنڈی')) + '</h1>' +
              '<p class="ae-ha-hero-sub' + urCls() + '">' + AE.esc(AE.t('Set aside daily Sadaqa and send it to Rahmat Group anytime.', 'روزانہ صدقہ جمع کریں اور کسی بھی وقت رحمت گروپ کو بھیجیں۔')) + '</p>' +
            '</div>' +
            '<div class="ae-ha-hero-actions">' +
              '<button type="button" class="ae-ha-hero-btn' + urCls() + '" data-nav-route="announcements">' +
                ico('megaphone', 16) + '<span>' + AE.esc(AE.t('Announcements', 'اعلانات')) + '</span>' +
                (annUnread > 0 ? '<span class="ae-ha-count-pill">' + annUnread + '</span>' : '') +
              '</button>' +
              '<button type="button" class="ae-ha-hero-btn is-gold' + urCls() + '" data-nav-route="inbox">' +
                ico('inbox', 16) + '<span>' + AE.esc(AE.t('Receipts Inbox', 'رسیدوں کا ان باکس')) + '</span>' +
                (inboxUnread > 0 ? '<span class="ae-ha-count-pill">' + inboxUnread + '</span>' : '') +
              '</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        hundiOrderedBlocks.map(function (b) { return b.html; }).join('') +

        renderMashaikhLedgerHTML() +
      '</div>';

    var root = main.querySelector('.ae-ha-wrap') || main;
    var amtInput = root.querySelector('[data-hundi-amt]');
    var noteInput = root.querySelector('[data-hundi-note]');
    if (params && params.focusInput && amtInput) {
      params.focusInput = false;
      setTimeout(function () {
        if (!isCurrentRoute('hundi')) return;
        try { amtInput.focus(); } catch (_) {}
      }, 120);
    }

    root.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && ((amtInput && ev.target === amtInput) || (noteInput && ev.target === noteInput))) {
        ev.preventDefault();
        var db = root.querySelector('[data-hundi-drop]');
        if (db) db.click();
      }
    });

    root.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav-route]');
      if (navBtn) {
        AE.navigate(navBtn.getAttribute('data-nav-route'));
        return;
      }
      var curBtn = ev.target.closest('[data-hundi-cur]');
      if (curBtn) {
        var nextCur = curBtn.getAttribute('data-hundi-cur');
        var curDef = CURRENCY_MAP[nextCur];
        if (!curDef || !fmVis('hundi_currencies') || !fmVis(curDef.fid)) return;
        h.currency = nextCur;
        saveState();
        AE.rerender(true);
        return;
      }
      var fundBtn = ev.target.closest('[data-hundi-fund]');
      if (fundBtn) {
        var nextFund = fundBtn.getAttribute('data-hundi-fund');
        var fundDef = FUND_MAP[nextFund];
        if (!fundDef || !fmVis('hundi_funds') || !fmVis(fundDef.fid)) return;
        h.selectedFund = nextFund;
        saveState();
        var allF = root.querySelectorAll('[data-hundi-fund]');
        for (var f = 0; f < allF.length; f++) {
          var selF = allF[f] === fundBtn;
          allF[f].classList.toggle('is-active', selF);
          allF[f].setAttribute('aria-pressed', selF ? 'true' : 'false');
        }
        return;
      }
      var reasonBtn = ev.target.closest('[data-hundi-reason]');
      if (reasonBtn) {
        var nextReason = reasonBtn.getAttribute('data-hundi-reason');
        var reasonDef = REASON_MAP[nextReason];
        if (!reasonDef || !fmVis('hundi_occasions') || !fmVis(reasonDef.fid)) return;
        h.selectedReason = nextReason;
        saveState();
        var allR = root.querySelectorAll('[data-hundi-reason]');
        for (var r = 0; r < allR.length; r++) allR[r].classList.toggle('is-active', allR[r] === reasonBtn);
        return;
      }
      var addBtn = ev.target.closest('[data-hundi-add]');
      if (addBtn && amtInput) {
        var delta = Number(addBtn.getAttribute('data-hundi-add')) || 0;
        var curVal = parseFloat(amtInput.value) || 0;
        var nextVal = Math.round((curVal + delta) * 100) / 100;
        amtInput.value = String(nextVal);
        if (typeof AE.haptic === 'function') AE.haptic(10);
        return;
      }
      var clearBtn = ev.target.closest('[data-hundi-clear]');
      if (clearBtn && amtInput) {
        amtInput.value = '';
        amtInput.focus();
        return;
      }
      var dropBtn = ev.target.closest('[data-hundi-drop]');
      if (dropBtn) {
        var amount = Math.round((parseFloat(amtInput && amtInput.value) || 0) * 100) / 100;
        if (!isFinite(amount) || amount <= 0) {
          AE.toast(AE.t('Enter an amount or tap +10, +50, +100 first.', 'پہلے کوئی رقم درج کریں یا فوری بٹن دبائیں۔'));
          if (amtInput) amtInput.focus();
          return;
        }
        var note = String((noteInput && noteInput.value) || '').trim().slice(0, 160);
        var now = new Date();
        h.entries.unshift({
          id: uid('he'),
          amount: amount,
          currency: h.currency,
          reason: h.selectedReason,
          fund: h.selectedFund,
          note: note,
          createdAt: now.toISOString(),
          createdAtMs: now.getTime(),
          dateKey: todayKey()
        });
        h.reminder.demoPreview = false;
        saveState();
        updateBadges();
        ui.lastDropAnimAt = Date.now();
        if (typeof AE.haptic === 'function') AE.haptic('success');
        AE.toast(AE.t(
          'Dropped ' + fmtMoney(amount, h.currency) + ' in Digital Hundi (' + getReasonLabel(h.selectedReason) + ')!',
          fmtMoney(amount, h.currency) + ' ڈیجیٹل ہنڈی میں شامل ہو گئے (' + getReasonLabel(h.selectedReason) + ')۔'
        ));
        AE.rerender(true);
        return;
      }
      var transferBtn = ev.target.closest('[data-hundi-transfer-btn]');
      if (transferBtn) {
        var curStats = computeHundiStats(h.currency);
        if (curStats.pendingBalance <= 0) {
          AE.toast(AE.t('Add Sadaqa to your Digital Hundi first before sending.', 'بھیجنے سے پہلے اپنی ڈیجیٹل ہنڈی میں صدقہ شامل کریں۔'));
          if (amtInput) amtInput.focus();
          return;
        }
        openRGPaymentModal({
          sourceType: 'hundi',
          amount: curStats.pendingBalance,
          currency: h.currency,
          fundCategory: h.selectedFund,
          sourceTitleEn: 'Digital Hundi Transfer to Rahmat Group',
          sourceTitleUr: 'ڈیجیٹل ہنڈی سے رحمت گروپ کو منتقلی'
        });
        return;
      }
      var undoBtn = ev.target.closest('[data-hundi-undo]');
      if (undoBtn) {
        var targetId = undoBtn.getAttribute('data-hundi-undo');
        h.entries = h.entries.filter(function (e) { return e.id !== targetId; });
        saveState();
        updateBadges();
        AE.toast(AE.t('Pending Hundi entry removed.', 'ہنڈی کا اندراج ہٹا دیا گیا۔'));
        AE.rerender(true);
        return;
      }
      var tabBtn = ev.target.closest('[data-hundi-tab]');
      if (tabBtn) {
        var nextTab = tabBtn.getAttribute('data-hundi-tab') || 'pending';
        var tabFid = nextTab === 'transfers' ? 'hundi_tab_transfers' : 'hundi_tab_pending';
        if (!fmVis('hundi_history_tabs') || !fmVis(tabFid)) return;
        ui.hundiTab = nextTab;
        AE.rerender(true);
        return;
      }
      var viewRcptBtn = ev.target.closest('[data-view-rcpt-id]');
      if (viewRcptBtn) {
        var rid = viewRcptBtn.getAttribute('data-view-rcpt-id');
        openInboxReceiptById(rid);
        return;
      }
      var remToggle = ev.target.closest('[data-rem-toggle]');
      if (remToggle) {
        h.reminder.enabled = !h.reminder.enabled;
        if (!h.reminder.enabled) h.reminder.demoPreview = false;
        saveState();
        AE.toast(h.reminder.enabled
          ? AE.t('Morning Sadaqa Reminder enabled.', 'صبح کا صدقہ یاددہانی فعال ہو گئی۔')
          : AE.t('Morning Sadaqa Reminder paused.', 'صبح کی یاددہانی بند کر دی گئی۔'));
        AE.rerender(true);
        return;
      }
      var remPerm = ev.target.closest('[data-rem-perm]');
      if (remPerm && typeof Notification !== 'undefined') {
        if (Notification.permission === 'granted') {
          AE.toast(AE.t('Browser notifications are already enabled.', 'براؤزر نوٹیفکیشن پہلے سے فعال ہیں۔'));
        } else if (Notification.permission === 'denied') {
          AE.toast(AE.t('Notifications are blocked in browser settings. In-app reminders remain active.', 'براؤزر میں نوٹیفکیشن بند ہیں، ایپ کے اندر یاددہانی جاری رہے گی۔'));
        } else {
          Notification.requestPermission().then(function (res) {
            AE.toast(res === 'granted'
              ? AE.t('Morning notifications enabled!', 'صبح کی نوٹیفکیشن فعال ہو گئی!')
              : AE.t('In-app morning reminders remain active.', 'ایپ کے اندر یاددہانی فعال رہے گی۔'));
            if (isCurrentRoute('hundi')) AE.rerender(true);
          }).catch(function () {});
        }
        return;
      }
      var remTest = ev.target.closest('[data-rem-test]');
      if (remTest) {
        triggerTestMorningReminder();
      }
    });

    var timeInp = root.querySelector('[data-rem-time]');
    if (timeInp) {
      timeInp.addEventListener('change', function () {
        if (/^\d{2}:\d{2}$/.test(timeInp.value)) {
          h.reminder.time = timeInp.value;
          saveState();
          AE.toast(AE.t('Morning reminder set for ' + h.reminder.time, 'صبح کی یاددہانی ' + h.reminder.time + ' پر مقرر ہو گئی۔'));
        }
      });
    }

    bindMashaikhLedger(root);
    fetchLiveLedgerIfMashaikh();
  }

  // =========================================================================
  // 12. VIEW 3: AL-EHSAN MESSAGE & RECEIPTS INBOX ('inbox')
  // =========================================================================

  function getInboxUnreadCount() {
    var ib = ensureInboxState();
    var count = 0;
    for (var i = 0; i < ib.messages.length; i++) {
      if (!ib.messages[i].read) count++;
    }
    return count;
  }

  function openInboxReceiptById(receiptId) {
    var ib = ensureInboxState();
    for (var i = 0; i < ib.messages.length; i++) {
      if (ib.messages[i].receiptId === receiptId) {
        if (!ib.messages[i].read) {
          ib.messages[i].read = true;
          saveState();
          updateBadges();
        }
        openReceiptModal(ib.messages[i]);
        return true;
      }
    }
    AE.toast(AE.t('Receipt details not found locally.', 'رسید کی تفصیلات دستیاب نہیں ہیں۔'));
    return false;
  }

  function markAllInboxRead() {
    var ib = ensureInboxState();
    var changed = false;
    for (var i = 0; i < ib.messages.length; i++) {
      if (!ib.messages[i].read) {
        ib.messages[i].read = true;
        changed = true;
      }
    }
    if (changed) {
      saveState();
      updateBadges();
    }
  }

  function renderInboxView(main, params) {
    AE.setTopbar({
      title: AE.t('Messages & Receipts', 'پیغامات و رسیدیں'),
      productKey: null
    });

    var ib = ensureInboxState();
    var unread = getInboxUnreadCount();
    var filterChoices = fmOrder([
      { fid: 'inbox_filter_hundi',         id: 'hundi',        en: 'Digital Hundi',           ur: 'ڈیجیٹل ہنڈی' },
      { fid: 'inbox_filter_announcements', id: 'announcement', en: 'Announcements / Khankah', ur: 'اعلانات / خانقاہ' },
      { fid: 'inbox_filter_unread',        id: 'unread',       en: 'Unread',                  ur: 'غیر خواندہ' }
    ], 'fid');
    var filters = [{ fid: '', id: 'all', en: 'All', ur: 'تمام' }].concat(filterChoices);
    if (ui.inboxFilter !== 'all' && !filterChoices.some(function (fl) { return fl.id === ui.inboxFilter; })) {
      ui.inboxFilter = 'all';
    }
    var showMarkAllRead = fmVis('inbox_mark_all_read');

    var list = ib.messages.filter(function (m) {
      if (ui.inboxFilter === 'hundi') return m.sourceType === 'hundi';
      if (ui.inboxFilter === 'announcement') return m.sourceType === 'announcement';
      if (ui.inboxFilter === 'unread') return !m.read;
      return true;
    });

    var listHtml = list.length
      ? list.map(function (m) {
          var isUnread = !m.read;
          return (
            '<button type="button" class="ae-inbox-item' + (isUnread ? ' is-unread' : '') + '" data-inbox-open="' + AE.esc(m.receiptId) + '">' +
              '<div class="ae-inbox-left">' +
                '<div class="ae-inbox-ico">' + ico(m.sourceType === 'hundi' ? 'coins' : 'receipt', 20) + '</div>' +
                '<div class="ae-inbox-body">' +
                  '<div class="ae-inbox-title' + urCls() + '">' +
                    (isUnread ? '<span class="ae-ann-unread-dot"></span>' : '') +
                    '<span>' + AE.esc(AE.t(m.sourceTitleEn, m.sourceTitleUr)) + '</span>' +
                  '</div>' +
                  '<div class="ae-inbox-sub">' +
                    '<strong style="font-family:ui-monospace,monospace;color:var(--accent);">' + AE.esc(m.receiptId) + '</strong> · ' +
                    AE.esc(m.donorName || AE.t('Well-Wisher', 'خیر خواہ')) +
                  '</div>' +
                  '<div class="ae-inbox-tags">' +
                    '<span class="ae-ha-pill is-emerald' + urCls() + '">' + AE.esc(getFundLabel(m.fundCategory)) + '</span>' +
                    '<span class="ae-ha-pill">' + AE.esc(getChannelLabel(m.channel)) + '</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="ae-inbox-right">' +
                '<span class="ae-inbox-amt ae-ha-nums">' + AE.esc(fmtMoney(m.amount, m.currency)) + '</span>' +
                '<span class="ae-inbox-date">' + AE.esc(fmtShortDate(m.createdAt)) + '</span>' +
              '</div>' +
            '</button>'
          );
        }).join('')
      : '<div class="ae-ha-empty">' +
          '<div class="ae-ha-empty-ico">' + ico('inbox', 24) + '</div>' +
          '<strong class="' + urCls().trim() + '">' + AE.esc(AE.t('Your Al-Ehsan Receipts Inbox is empty', 'آپ کا الاحسان رسید ان باکس خالی ہے')) + '</strong>' +
          '<span style="font-size:0.84rem;color:var(--text-muted);max-width:400px;" class="' + urCls().trim() + '">' + AE.esc(AE.t('Every Digital Hundi transfer and Khankah/Madrasa contribution automatically delivers an official printable digital receipt here.', 'ہر ڈیجیٹل ہنڈی منتقلی اور خانقاہ یا مدرسہ تعاون کی مستند ڈیجیٹل رسید خودکار طور پر یہاں محفوظ ہوتی ہے۔')) + '</span>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">' +
            '<button type="button" class="ae-ha-btn ae-ha-btn-primary ae-ha-btn-sm' + urCls() + '" data-nav-route="hundi">' + ico('coins', 15) + '<span>' + AE.esc(AE.t('Open Digital Hundi', 'ڈیجیٹل ہنڈی کھولیں')) + '</span></button>' +
            '<button type="button" class="ae-ha-btn ae-ha-btn-soft ae-ha-btn-sm' + urCls() + '" data-nav-route="announcements">' + ico('megaphone', 15) + '<span>' + AE.esc(AE.t('Announcements', 'اعلانات')) + '</span></button>' +
          '</div>' +
        '</div>';

    main.innerHTML =
      '<div class="ae-ha-wrap">' +
        '<section class="ae-ha-hero">' +
          '<div class="ae-ha-hero-top">' +
            '<div class="ae-ha-hero-copy">' +
              '<h1 class="ae-ha-hero-title' + urCls() + '">' + AE.esc(AE.t('Messages & Receipts', 'پیغامات و رسیدیں')) + '</h1>' +
              '<p class="ae-ha-hero-sub' + urCls() + '">' + AE.esc(AE.t('Tap any receipt to view, print, or email.', 'تفصیلات دیکھنے، پرنٹ کرنے یا ای میل کے لیے کسی بھی رسید پر ٹیپ کریں۔')) + '</p>' +
            '</div>' +
            '<div class="ae-ha-hero-actions">' +
              '<button type="button" class="ae-ha-hero-btn' + urCls() + '" data-nav-route="hundi">' + ico('coins', 16) + '<span>' + AE.esc(AE.t('Digital Hundi', 'ڈیجیٹل ہنڈی')) + '</span></button>' +
              '<button type="button" class="ae-ha-hero-btn' + urCls() + '" data-nav-route="announcements">' + ico('megaphone', 16) + '<span>' + AE.esc(AE.t('Announcements', 'اعلانات')) + '</span></button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
          '<div class="ae-chip-row" style="padding:0;margin:0;flex:1 1 0%;min-width:0;max-width:100%;">' +
            filters.map(function (fl) {
              var act = ui.inboxFilter === fl.id;
              var lbl = fl.fid ? fmTitle(fl.fid, fl.en, fl.ur) : AE.t(fl.en, fl.ur);
              return '<button type="button" class="ae-chip' + (act ? ' active' : '') + urCls() + '" data-inbox-filter="' + fl.id + '">' + AE.esc(lbl) + '</button>';
            }).join('') +
          '</div>' +
          (unread > 0 && showMarkAllRead
            ? '<button type="button" class="ae-ha-btn ae-ha-btn-sm ae-ha-btn-soft' + urCls() + '" data-inbox-read-all="1">' +
                ico('check', 14) + '<span>' + AE.esc(fmTitle('inbox_mark_all_read', 'Mark All Read', 'سب پڑھا ہوا نشان زد کریں').replace(/\s+Button$/i, '') + ' (' + unread + ')') + '</span>' +
              '</button>'
            : '') +
        '</div>' +

        '<div class="ae-inbox-list">' + listHtml + '</div>' +
      '</div>';

    var root = main.querySelector('.ae-ha-wrap') || main;
    root.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav-route]');
      if (navBtn) {
        AE.navigate(navBtn.getAttribute('data-nav-route'));
        return;
      }
      var fBtn = ev.target.closest('[data-inbox-filter]');
      if (fBtn) {
        ui.inboxFilter = fBtn.getAttribute('data-inbox-filter') || 'all';
        AE.rerender(true);
        return;
      }
      var readAll = ev.target.closest('[data-inbox-read-all]');
      if (readAll) {
        markAllInboxRead();
        AE.rerender(true);
        return;
      }
      var openBtn = ev.target.closest('[data-inbox-open]');
      if (openBtn) {
        var rid = openBtn.getAttribute('data-inbox-open');
        var msg = null;
        for (var i = 0; i < ib.messages.length; i++) {
          if (ib.messages[i].receiptId === rid) {
            msg = ib.messages[i];
            if (!msg.read) {
              msg.read = true;
              saveState();
              updateBadges();
            }
            break;
          }
        }
        AE.rerender(true);
        if (msg) openReceiptModal(msg);
      }
    });

    if (params && params.highlightId) {
      var hl = params.highlightId;
      params.highlightId = '';
      setTimeout(function () {
        if (!isCurrentRoute('inbox')) return;
        openInboxReceiptById(hl);
      }, 80);
    }
  }

  // =========================================================================
  // 13. BADGE SYNCHRONIZATION, ROUTE HELPERS & STARTUP
  // =========================================================================

  function isCurrentRoute(routeName) {
    var main = document.getElementById('ae-main');
    return Boolean(main && main.dataset && main.dataset.route === routeName);
  }

  function setBadgeElements(selector, count, textOverride) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (textOverride !== undefined) {
        el.hidden = !textOverride;
        el.textContent = textOverride || '';
      } else {
        el.hidden = count <= 0;
        el.textContent = count > 9 ? '9+' : String(count);
      }
    }
  }

  function updateBadges() {
    var annCnt = getAnnouncementsUnreadCount();
    var inboxCnt = getInboxUnreadCount();
    var h = ensureHundiState();
    var st = computeHundiStats(h.currency);
    var balLabel = st.pendingBalance > 0 ? fmtMoney(st.pendingBalance, st.currency) : '';

    setBadgeElements('[data-ae-ann-badge]', annCnt);
    setBadgeElements('[data-ae-inbox-badge]', inboxCnt);
    setBadgeElements('[data-ae-hundi-badge]', st.pendingCount, balLabel);
  }

  // Register all 3 views with Al-Ehsan router
  AE.registerView('announcements', renderAnnouncementsView);
  AE.registerView('hundi', renderHundiView);
  AE.registerView('inbox', renderInboxView);

  // Close open modals cleanly only when switching to a different route
  var lastActiveRoute = (AE && AE.currentRoute) || '';
  document.addEventListener('ae:route', function (ev) {
    var nextRoute = (ev && ev.detail && ev.detail.route) || '';
    if (lastActiveRoute && nextRoute && nextRoute !== lastActiveRoute) {
      closeActiveModal({ silentHistory: true });
    }
    lastActiveRoute = nextRoute;
    updateBadges();
  });

  global.addEventListener('ae-auth-changed', function () {
    ui.liveLedgerFetched = false;
    ui.liveLedgerRows = [];
    if (isCurrentRoute('hundi') || isCurrentRoute('announcements')) {
      AE.rerender(true);
    }
  });

  // Lightweight background morning reminder check every 60s
  setInterval(function () {
    if (document.visibilityState === 'visible') {
      checkMorningReminderTick();
    }
  }, 60 * 1000);

  setTimeout(function () {
    ensureHundiState();
    ensureAnnState();
    ensureInboxState();
    updateBadges();
    checkMorningReminderTick();
  }, 600);

  // =========================================================================
  // 14. PUBLIC GLOBAL EXPORTS
  // =========================================================================

  global.AEHundi = {
    getPendingBalance: function (currency) {
      var h = ensureHundiState();
      return computeHundiStats(currency || h.currency).pendingBalance;
    },
    getPendingBalanceFormatted: function (currency) {
      var h = ensureHundiState();
      var cur = currency || h.currency;
      return fmtMoney(computeHundiStats(cur).pendingBalance, cur);
    },
    getPendingCount: function () {
      return ensureHundiState().entries.length;
    },
    getTodayTotal: function (currency) {
      var h = ensureHundiState();
      return computeHundiStats(currency || h.currency).todayTotal;
    },
    hasAddedToday: hasAddedSadaqaToday,
    openPaymentModal: openRGPaymentModal,
    renderMorningBannerHTML: renderMorningBannerHTML,
    bindMorningBanner: bindMorningBanner,
    triggerTestMorningReminder: triggerTestMorningReminder,
    updateBadges: updateBadges
  };

  global.AEAnnouncements = {
    getActiveAnnouncements: getActiveAnnouncements,
    getUnreadCount: getAnnouncementsUnreadCount,
    getExpiredFilteredCount: getExpiredFilteredCount,
    refreshLive: refreshLiveAnnouncements,
    openPostModal: openPostAnnouncementModal,
    markAllRead: markAllAnnouncementsRead,
    updateBadges: updateBadges
  };

  global.AEInbox = {
    getUnreadCount: getInboxUnreadCount,
    getMessages: function () { return ensureInboxState().messages.slice(); },
    openReceipt: openInboxReceiptById,
    markAllRead: markAllInboxRead,
    updateBadges: updateBadges
  };
})(window);
