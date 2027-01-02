/*!
 * Al-Ehsan Mandatory Gmail Authentication Gate, Onboarding & RBAC Client
 * Zero-build Vanilla JS IIFE, 3-Theme RTL/Senior-Mode Ready, 14-Day Offline Lease
 * Exposes window.AEAuth and window.handleAndroidAuthCallback
 */
(function (global) {
  'use strict';

  var CACHE_KEY = 'ae_auth_cache_v1';
  var ANDROID_TOKEN_KEY = 'ae_auth_token_v1';
  var LEASE_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
  var ACL_ROOT_ID = 'AlEhsan::all';
  var ANDROID_API_ORIGIN = 'https://al-ehsan-live.pages.dev';

  var DEFAULT_ACL_TREE = [
    { id: 'AlEhsan::dashboard', label: 'Admin Dashboard & Overview', labelUr: 'ایڈمن ڈیش بورڈ', children: [] },
    {
      id: 'AlEhsan::users', label: 'Users & Profiles', labelUr: 'صارفین و پروفائلز',
      children: [
        { id: 'AlEhsan::users_view', label: 'View Users & Profiles', labelUr: 'صارفین و پروفائلز دیکھیں', children: [] },
        { id: 'AlEhsan::users_edit', label: 'Edit User Profiles', labelUr: 'صارف پروفائلز ترمیم کریں', children: [] },
        { id: 'AlEhsan::users_gov_id_view', label: 'View & Review Government IDs', labelUr: 'حکومتی شناختی کارڈ دیکھیں و تصدیق کریں', children: [] },
        { id: 'AlEhsan::users_suspend', label: 'Suspend / Unsuspend Users', labelUr: 'صارفین معطل / بحال کریں', children: [] },
        { id: 'AlEhsan::users_delete', label: 'Delete Users', labelUr: 'صارفین حذف کریں', children: [] }
      ]
    },
    {
      id: 'AlEhsan::announcements', label: 'Announcements', labelUr: 'اعلانات',
      children: [
        { id: 'AlEhsan::announcements_view', label: 'View Announcements', labelUr: 'اعلانات دیکھیں', children: [] },
        { id: 'AlEhsan::announcements_create', label: 'Create & Edit Announcements', labelUr: 'اعلانات شائع کریں', children: [] },
        { id: 'AlEhsan::announcements_delete', label: 'Delete Announcements', labelUr: 'اعلانات حذف کریں', children: [] }
      ]
    },
    {
      id: 'AlEhsan::hundi', label: 'Digital Hundi & Receipts', labelUr: 'ڈیجیٹل ہنڈی و رسیدیں',
      children: [
        { id: 'AlEhsan::hundi_view', label: 'View Hundi Ledger & Receipts', labelUr: 'ہنڈی کھاتہ و رسیدیں دیکھیں', children: [] },
        { id: 'AlEhsan::hundi_verify', label: 'Verify Payments & Resend Receipts', labelUr: 'ادائیگی تصدیق و رسید ارسال', children: [] },
        { id: 'AlEhsan::hundi_export', label: 'Export Financial Reports', labelUr: 'مالیاتی رپورٹس برآمد کریں', children: [] }
      ]
    },
    {
      id: 'AlEhsan::bayanaat', label: 'Bayanaat & Media', labelUr: 'بیانات و میڈیا',
      children: [
        { id: 'AlEhsan::bayanaat_manage', label: 'Manage Bayanaat & Media', labelUr: 'بیانات و میڈیا منتظم', children: [] }
      ]
    },
    {
      id: 'AlEhsan::sulooq', label: 'Mashaikh & Sulooq Guidance', labelUr: 'مشائخ و سلوک',
      children: [
        { id: 'AlEhsan::sulooq_mashaikh', label: 'Mashaikh Restricted Litanies', labelUr: 'مشائخ کے مخصوص اوراد', children: [] },
        { id: 'AlEhsan::sulooq_qa', label: 'Sulooq Q&A & Guidance', labelUr: 'سلوک سوالات و رہنمائی', children: [] }
      ]
    },
    {
      id: 'AlEhsan::rbac', label: 'System > Permissions (Roles)', labelUr: 'سسٹم > اجازتیں (رولز)',
      children: [
        { id: 'AlEhsan::rbac_roles_view', label: 'View Roles & Permissions', labelUr: 'رولز و اجازتیں دیکھیں', children: [] },
        { id: 'AlEhsan::rbac_roles_manage', label: 'Create, Edit & Delete Roles', labelUr: 'رولز بنائیں، ترمیم و حذف کریں', children: [] },
        { id: 'AlEhsan::rbac_users_assign', label: 'Assign Roles to Users', labelUr: 'صارفین کو رولز تفویض کریں', children: [] },
        { id: 'AlEhsan::rbac_audit_view', label: 'View Security Audit Logs', labelUr: 'سیکیورٹی آڈٹ لاگز دیکھیں', children: [] }
      ]
    },
    { id: 'AlEhsan::settings', label: 'System Configuration', labelUr: 'سسٹم ترتیبات', children: [] }
  ];

  var AUTH_ERROR_MESSAGES = {
    access_denied: {
      en: 'Google sign-in was cancelled. Please try again with your Gmail account.',
      ur: 'گوگل سائن ان منسوخ کر دیا گیا۔ براہِ کرم اپنے جی میل اکاؤنٹ سے دوبارہ کوشش کریں۔'
    },
    gmail_only: {
      en: 'Only Gmail accounts (@gmail.com or @googlemail.com) are allowed to sign in.',
      ur: 'سائن ان کے لیے صرف جی میل اکاؤنٹ (@gmail.com) کی اجازت ہے۔'
    },
    gmail_only_required: {
      en: 'Only Gmail accounts (@gmail.com or @googlemail.com) are allowed to sign in.',
      ur: 'سائن ان کے لیے صرف جی میل اکاؤنٹ (@gmail.com) کی اجازت ہے۔'
    },
    non_gmail_not_allowed: {
      en: 'Only Gmail accounts (@gmail.com or @googlemail.com) are allowed to sign in.',
      ur: 'سائن ان کے لیے صرف جی میل اکاؤنٹ (@gmail.com) کی اجازت ہے۔'
    },
    email_not_verified: {
      en: 'Your Google email address is not verified. Verify your Gmail first and retry.',
      ur: 'آپ کا جی میل ایڈریس تصدیق شدہ نہیں ہے۔ پہلے تصدیق کریں پھر دوبارہ کوشش کریں۔'
    },
    invalid_state: {
      en: 'Sign-in session expired or did not match. Please tap Continue with Google again.',
      ur: 'سائن ان کی میعاد ختم ہو گئی۔ براہِ کرم دوبارہ گوگل سے سائن ان کریں۔'
    },
    invalid_or_replayed_state: {
      en: 'Sign-in session expired or was already used. Please tap Continue with Google again.',
      ur: 'سائن ان کی میعاد ختم ہو گئی۔ براہِ کرم دوبارہ گوگل سے سائن ان کریں۔'
    },
    state_expired: {
      en: 'Sign-in took too long and expired. Please tap Continue with Google again.',
      ur: 'سائن ان کا وقت ختم ہو گیا۔ براہِ کرم دوبارہ گوگل سے سائن ان کریں۔'
    },
    oauth_bind_missing: {
      en: 'Browser cookies are required for secure sign-in. Enable cookies and try again.',
      ur: 'محفوظ سائن ان کے لیے براؤزر کوکیز درکار ہیں۔ کوکیز فعال کر کے دوبارہ کوشش کریں۔'
    },
    oauth_bind_mismatch: {
      en: 'Sign-in verification mismatch. Please start sign-in again from this tab.',
      ur: 'سائن ان کی تصدیق میل نہیں کھاتی۔ براہِ کرم اسی ٹیب سے دوبارہ کوشش کریں۔'
    },
    missing_code_or_state: {
      en: 'Incomplete Google sign-in response. Please try again.',
      ur: 'گوگل سائن ان کا جواب نامکمل تھا۔ دوبارہ کوشش کریں۔'
    },
    token_exchange_failed: {
      en: 'Could not verify sign-in with Google. Please try again.',
      ur: 'گوگل سے تصدیق مکمل نہ ہو سکی۔ دوبارہ کوشش کریں۔'
    },
    account_suspended: {
      en: 'Your Al-Ehsan account is currently suspended. Contact the administration for assistance.',
      ur: 'آپ کا الاحسان اکاؤنٹ فی الحال معطل ہے۔ رہنمائی کے لیے انتظامیہ سے رابطہ کریں۔'
    },
    google_not_configured: {
      en: 'Google sign-in is being configured by the administrator. Please check back shortly.',
      ur: 'گوگل سائن ان کی ترتیب جاری ہے۔ براہِ کرم کچھ دیر بعد دوبارہ کوشش کریں۔'
    },
    google_oauth_not_configured: {
      en: 'Google sign-in is being configured by the administrator. Please check back shortly.',
      ur: 'گوگل سائن ان کی ترتیب جاری ہے۔ براہِ کرم کچھ دیر بعد دوبارہ کوشش کریں۔'
    },
    oauth_failed: {
      en: 'Could not complete Google sign-in. Please check your connection and try again.',
      ur: 'گوگل سائن ان مکمل نہ ہو سکا۔ اپنا انٹرنیٹ چیک کریں اور دوبارہ کوشش کریں۔'
    },
    rate_limited: {
      en: 'Too many sign-in attempts. Please wait a minute before trying again.',
      ur: 'بہت زیادہ کوششیں ہو چکی ہیں۔ براہِ کرم ایک منٹ بعد دوبارہ کوشش کریں۔'
    },
    account_deleted: {
      en: 'Your Al-Ehsan account has been permanently deleted.',
      ur: 'آپ کا الاحسان اکاؤنٹ مستقل طور پر حذف کر دیا گیا ہے۔'
    },
    invalid_gender: {
      en: 'Please select Male Saalik or Female Saalik.',
      ur: 'براہِ کرم مرد سالک یا خاتون سالکہ منتخب کریں۔'
    },
    not_required_for_female_saalik: {
      en: 'Live selfie and Government ID are not required for Female Saalik accounts.',
      ur: 'خاتون سالکہ کے اکاؤنٹ کے لیے لائیو سیلفی اور سرکاری شناختی کارڈ درکار نہیں۔'
    }
  };

  var THEME_DOTS = [
    { id: 'golden-glint', en: 'Golden Glint', ur: 'سنہری جھلک', bg: '#f8f4ea', ring: '#b68934' },
    { id: 'dark-luxury',  en: 'Dark Luxury',  ur: 'شاہی تاریک', bg: '#0c1a1d', ring: '#e5b863' },
    { id: 'classic-light',en: 'Classic Light',ur: 'کلاسک روشن', bg: '#f5f5f0', ring: '#1b5e46' }
  ];

  // Runtime auth state
  var initialized = false;
  var currentUser = null;
  var currentRoles = [];
  var currentPermissions = [];
  var currentPermMap = Object.create(null);
  var currentAclTree = DEFAULT_ACL_TREE;
  var authConfig = { googleConfigured: true, recoveryEnabled: false };
  var onboardingPolicy = { requireSelfie: true, requireGovId: true };
  var recoveryPanelOpen = false;
  var superAdminDeferredOnboarding = false;
  var offlineLeaseActive = false;
  var onlineListenerBound = false;
  var loginGateState = {
    mode: 'loading', // loading | login | suspended | offline
    alertKind: '',   // '' | danger | warn | success | info
    alertEn: '',
    alertUr: '',
    suspendedReason: '',
    apiUnavailable: false
  };
  var onboardDraft = null;
  var onboardGovIdAutofilled = false;
  var ONBOARD_DRAFT_KEY = 'ae_onboard_draft_v1';
  var localSelfiePreviewUrl = '';
  var androidAvatarBlobUrl = '';
  var updateGateActive = false;
  var activeAppRelease = null;
  var updateCheckInFlight = null;
  var updateInProgress = false;
  var lastUpdateCheckAt = 0;
  var UPDATE_VIS_COOLDOWN_MS = 15 * 60 * 1000;
  var visibilityListenerBound = false;
  var swUpdateListenerBound = false;
  var sessionEpoch = 0;
  var updateGateTrapHandler = null;
  var updateGateOpenerEl = null;

  function isFileProtocol() {
    try {
      return Boolean(global.location && global.location.protocol === 'file:');
    } catch (_) {
      return false;
    }
  }

  function safeLocalGet(key) {
    try {
      var ls = global.localStorage;
      return ls ? ls.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function safeLocalSet(key, val) {
    try {
      var ls = global.localStorage;
      if (!ls) return false;
      ls.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeLocalRemove(key) {
    try {
      var ls = global.localStorage;
      if (ls) ls.removeItem(key);
    } catch (_) {}
  }

  function safeSessionGet(key) {
    try {
      var ss = global.sessionStorage;
      return ss ? ss.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function safeSessionSet(key, val) {
    try {
      var ss = global.sessionStorage;
      if (!ss) return false;
      ss.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeSessionRemove(key) {
    try {
      var ss = global.sessionStorage;
      if (ss) ss.removeItem(key);
    } catch (_) {}
  }

  function persistOnboardDraft() {
    if (!onboardDraft) {
      safeSessionRemove(ONBOARD_DRAFT_KEY);
      return;
    }
    try {
      safeSessionSet(ONBOARD_DRAFT_KEY, JSON.stringify({
        draft: onboardDraft,
        autofilled: Boolean(onboardGovIdAutofilled)
      }));
    } catch (_) {}
  }

  function restoreOnboardDraft() {
    if (onboardDraft) return;
    try {
      var raw = safeSessionGet(ONBOARD_DRAFT_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.draft && typeof parsed.draft === 'object') {
        onboardDraft = parsed.draft;
        onboardGovIdAutofilled = Boolean(parsed.autofilled);
      }
    } catch (_) {}
  }

  function clearOnboardDraft() {
    onboardDraft = null;
    onboardGovIdAutofilled = false;
    safeSessionRemove(ONBOARD_DRAFT_KEY);
  }

  function closeAuthChildModals() {
    try {
      if (global.AESelfie && typeof global.AESelfie.closeSelfieModal === 'function') {
        global.AESelfie.closeSelfieModal();
      }
    } catch (_) {}
    try {
      if (global.AEGovId && typeof global.AEGovId.closeGovIdModal === 'function') {
        global.AEGovId.closeGovIdModal();
      }
    } catch (_) {}
    var sm = document.getElementById('ae-selfie-modal');
    if (sm) sm.hidden = true;
    var gm = document.getElementById('ae-govid-modal');
    if (gm) gm.hidden = true;
    if (document.documentElement) {
      document.documentElement.classList.remove('ae-selfie-open', 'ae-govid-open');
    }
  }

  function isAndroidWebView() {
    try {
      return Boolean(global.AndroidBridge) ||
        (global.location && global.location.hostname === 'appassets.androidplatform.net');
    } catch (_) {
      return false;
    }
  }

  function getApiBase() {
    return isAndroidWebView() ? ANDROID_API_ORIGIN : '';
  }

  function resolveApiUrl(path) {
    if (!path) return getApiBase() || '/';
    if (/^https?:\/\//i.test(path)) return path;
    var base = getApiBase();
    if (!base) return path;
    return path.charAt(0) === '/' ? (base + path) : (base + '/' + path);
  }

  function t(en, ur) {
    if (global.AE && typeof global.AE.t === 'function') {
      return global.AE.t(en, ur);
    }
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    return lang === 'ur' ? (ur || en) : en;
  }

  function esc(str) {
    if (global.AE && typeof global.AE.esc === 'function') {
      return global.AE.esc(str);
    }
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isUr() {
    if (global.AE && typeof global.AE.isUr === 'function') {
      return global.AE.isUr();
    }
    return Boolean(document.documentElement && document.documentElement.lang === 'ur');
  }

  function urCls() {
    return isUr() ? ' ae-ur' : '';
  }

  function toast(msg) {
    if (global.AE && typeof global.AE.toast === 'function') {
      global.AE.toast(msg);
    }
  }

  function getCurrentTheme() {
    if (global.AE && global.AE.state && global.AE.state.theme) {
      return global.AE.state.theme;
    }
    return (document.documentElement && document.documentElement.getAttribute('data-theme')) || 'golden-glint';
  }

  function setThemeSafe(themeId) {
    if (global.AE && typeof global.AE.setTheme === 'function') {
      global.AE.setTheme(themeId);
    } else if (document.documentElement) {
      document.documentElement.setAttribute('data-theme', themeId);
      document.documentElement.setAttribute('data-scheme', themeId === 'dark-luxury' ? 'dark' : 'light');
    }
  }

  function toggleLangSafe() {
    var next = isUr() ? 'en' : 'ur';
    if (global.AE && typeof global.AE.setLang === 'function') {
      global.AE.setLang(next);
    } else if (document.documentElement) {
      document.documentElement.lang = next;
      document.documentElement.dir = next === 'ur' ? 'rtl' : 'ltr';
      document.documentElement.setAttribute('data-lang', next);
    }
  }

  // Native Android bearer token storage (NEVER used on web)
  function getNativeBearerToken() {
    if (!isAndroidWebView()) return '';
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.loadAuthToken === 'function') {
        var av = global.AndroidBridge.loadAuthToken();
        if (av && typeof av === 'string' && av.trim()) return av.trim();
      }
    } catch (_) {}
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.loadNativeKv === 'function') {
        var nv = global.AndroidBridge.loadNativeKv(ANDROID_TOKEN_KEY);
        if (nv && typeof nv === 'string' && nv.trim()) return nv.trim();
      }
    } catch (_) {}
    var lv = safeLocalGet(ANDROID_TOKEN_KEY);
    if (lv && lv.trim()) {
      var trimmed = lv.trim();
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.saveAuthToken === 'function') {
          if (global.AndroidBridge.saveAuthToken(trimmed)) {
            safeLocalRemove(ANDROID_TOKEN_KEY);
          }
        }
      } catch (_) {}
      return trimmed;
    }
    return '';
  }

  function setNativeBearerToken(token) {
    if (!isAndroidWebView()) return;
    var val = String(token || '').trim();
    var savedSecurely = false;
    try {
      if (global.AndroidBridge) {
        if (val && typeof global.AndroidBridge.saveAuthToken === 'function') {
          savedSecurely = Boolean(global.AndroidBridge.saveAuthToken(val));
        } else if (!val && typeof global.AndroidBridge.clearAuthToken === 'function') {
          global.AndroidBridge.clearAuthToken();
          savedSecurely = true;
        }
      }
    } catch (_) {}
    if (savedSecurely) {
      safeLocalRemove(ANDROID_TOKEN_KEY);
      return;
    }
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.saveNativeKv === 'function') {
        global.AndroidBridge.saveNativeKv(ANDROID_TOKEN_KEY, val || null);
      }
    } catch (_) {}
    if (val) safeLocalSet(ANDROID_TOKEN_KEY, val);
    else safeLocalRemove(ANDROID_TOKEN_KEY);
  }

  function clearNativeBearerToken() {
    if (!isAndroidWebView()) return;
    try {
      if (global.AndroidBridge) {
        if (typeof global.AndroidBridge.clearAuthToken === 'function') {
          global.AndroidBridge.clearAuthToken();
        }
        if (typeof global.AndroidBridge.removeNativeKv === 'function') {
          global.AndroidBridge.removeNativeKv(ANDROID_TOKEN_KEY);
        } else if (typeof global.AndroidBridge.saveNativeKv === 'function') {
          global.AndroidBridge.saveNativeKv(ANDROID_TOKEN_KEY, null);
        }
      }
    } catch (_) {}
    safeLocalRemove(ANDROID_TOKEN_KEY);
  }

  var VALID_SABAQ_LEVELS = {
    '': true,
    'sabaq_1': true,
    'sabaq_2_to_9': true,
    'sabaq_10_to_16': true,
    'sabaq_17_plus': true
  };
  var VALID_RABTA_RECENCY = {
    '': true,
    'last_month': true,
    'within_3_months': true,
    'within_6_months': true,
    'within_1_year': true,
    'never': true
  };

  function normalizeSabaqLevel(raw) {
    if (raw === undefined || raw === null) return '';
    var s = String(raw).trim().toLowerCase();
    if (!s) return '';
    if (s === 'sabaq_9_to_16') return 'sabaq_10_to_16';
    if (s === 'sabaq_16_plus') return 'sabaq_17_plus';
    return VALID_SABAQ_LEVELS[s] ? s : '';
  }

  function normalizeRabtaRecency(raw) {
    if (raw === undefined || raw === null) return '';
    var s = String(raw).trim().toLowerCase();
    return VALID_RABTA_RECENCY[s] ? s : '';
  }

  function normalizeUser(rawUser, rootPayload) {
    if (!rawUser || typeof rawUser !== 'object') return null;
    var root = (rootPayload && typeof rootPayload === 'object') ? rootPayload : {};
    var roles = Array.isArray(rawUser.roles)
      ? rawUser.roles
      : (Array.isArray(root.roles) ? root.roles : []);
    var permissions = Array.isArray(rawUser.permissions)
      ? rawUser.permissions
      : (Array.isArray(root.permissions) ? root.permissions : []);

    var displayName = String(
      rawUser.displayName || rawUser.display_name || rawUser.fullName || rawUser.full_name || rawUser.name || ''
    ).trim();
    var fatherHusbandName = String(
      rawUser.fatherHusbandName || rawUser.father_husband_name || ''
    ).trim();
    var gender = normalizeGender(rawUser.gender);
    var isFemale = gender === 'female';
    var countryCode = String(rawUser.countryCode || rawUser.country_code || '').trim().toUpperCase();
    var countryName = String(rawUser.countryName || rawUser.country_name || rawUser.country || '').trim();
    if (!countryName && countryCode && global.MQCities && global.MQCities.CC && global.MQCities.CC[countryCode]) {
      countryName = global.MQCities.CC[countryCode][0] || '';
    }

    var avatarVerified = !isFemale && Boolean(rawUser.avatarVerified || rawUser.avatar_verified);
    var avatarUrl = isFemale ? null : (rawUser.avatarUrl || rawUser.avatar_url || null);
    var photoUploaded = !isFemale && Boolean(rawUser.photoUploaded || rawUser.photo_uploaded);
    var photoUrl = isFemale ? null : (rawUser.photoUrl || rawUser.photo_url || null);
    var photoUpdatedAt = isFemale ? null : (rawUser.photoUpdatedAt || rawUser.photo_updated_at || null);
    var govIdStatusRaw = isFemale ? 'missing' : String(rawUser.govIdStatus || rawUser.gov_id_status || '').trim().toLowerCase();
    var govIdUploaded = !isFemale && Boolean(
      rawUser.govIdUploaded || rawUser.gov_id_uploaded ||
      (govIdStatusRaw && govIdStatusRaw !== 'none' && govIdStatusRaw !== 'missing' && govIdStatusRaw !== 'not_uploaded')
    );
    var govIdStatus = isFemale ? 'missing' : (govIdStatusRaw || (govIdUploaded ? 'pending_review' : 'missing'));
    var govIdType = isFemale ? '' : String(rawUser.govIdType || rawUser.gov_id_type || '').trim();
    var govIdLast4 = isFemale ? '' : String(rawUser.govIdLast4 || rawUser.gov_id_last4 || '').trim();
    var govIdUpdatedAt = isFemale ? null : (rawUser.govIdUpdatedAt || rawUser.gov_id_updated_at || null);
    var govIdImageUrl = isFemale ? null : (rawUser.govIdImageUrl || rawUser.gov_id_image_url || null);
    var govIdBackImageUrl = isFemale ? null : (rawUser.govIdBackImageUrl || rawUser.gov_id_back_image_url || null);
    var govIdRejectReason = isFemale ? '' : String(
      rawUser.govIdRejectReason || rawUser.gov_id_reject_reason || rawUser.govIdReviewNotes || rawUser.gov_id_review_notes || ''
    ).trim();
    var profileCompleted = Boolean(rawUser.profileCompleted || rawUser.profile_completed);

    var rawItk = Number(rawUser.itekaafCount !== undefined ? rawUser.itekaafCount : rawUser.itekaaf_count);
    var itekaafCount = (isFinite(rawItk) && rawItk >= 0) ? Math.min(99, Math.floor(rawItk)) : 0;
    var sabaqLevel = normalizeSabaqLevel(rawUser.sabaqLevel !== undefined ? rawUser.sabaqLevel : rawUser.sabaq_level);
    var rabtaMessageRecency = normalizeRabtaRecency(
      rawUser.rabtaMessageRecency !== undefined ? rawUser.rabtaMessageRecency : rawUser.rabta_message_recency
    );
    var rabtaMulaakhatRecency = normalizeRabtaRecency(
      rawUser.rabtaMulaakhatRecency !== undefined ? rawUser.rabtaMulaakhatRecency : rawUser.rabta_mulaakhat_recency
    );
    var adminVerificationRequested = Boolean(
      rawUser.adminVerificationRequested || rawUser.admin_verification_requested
    );
    var hasPrivacyPin = Boolean(rawUser.hasPrivacyPin || rawUser.has_privacy_pin);
    var privacyPinMustChange = Boolean(rawUser.privacyPinMustChange || rawUser.privacy_pin_must_change);
    var rawEligible = (rawUser.adminEligible && typeof rawUser.adminEligible === 'object') ? rawUser.adminEligible : null;
    var govIdVerified = !isFemale && (govIdStatus === 'verified' || govIdStatus === 'approved');
    var adminEligible = {
      hasSelfie: rawEligible ? Boolean(rawEligible.hasSelfie) : avatarVerified,
      hasGovId: rawEligible ? Boolean(rawEligible.hasGovId) : govIdUploaded,
      govIdVerified: rawEligible ? Boolean(rawEligible.govIdVerified) : govIdVerified,
      eligible: rawEligible ? Boolean(rawEligible.eligible) : Boolean(avatarVerified && govIdVerified)
    };

    var isSuper = Boolean(
      rawUser.isSuperAdmin || rawUser.is_super_admin || root.isSuperAdmin ||
      permissions.indexOf(ACL_ROOT_ID) !== -1 || permissions.indexOf('*') !== -1
    );
    var hasAdmin = Boolean(
      isSuper || rawUser.hasAdminAccess || rawUser.has_admin_access || root.hasAdminAccess ||
      permissions.indexOf('AlEhsan::dashboard') !== -1
    );
    if (!hasAdmin && permissions.length) {
      for (var i = 0; i < permissions.length; i++) {
        if (permissions[i] && permissions[i] !== 'AlEhsan::sulooq_mashaikh') {
          hasAdmin = true;
          break;
        }
      }
    }
    var hasMashaikh = Boolean(
      isSuper || rawUser.hasMashaikhAccess || rawUser.has_mashaikh_access || root.hasMashaikhAccess ||
      permissions.indexOf('AlEhsan::sulooq_mashaikh') !== -1
    );

    return {
      id: String(rawUser.id || ''),
      email: String(rawUser.email || '').trim().toLowerCase(),
      displayName: displayName,
      fullName: displayName,
      fatherHusbandName: fatherHusbandName,
      gender: gender,
      dob: isFemale ? '' : String(rawUser.dob || '').trim(),
      addressLine1: isFemale ? '' : String(rawUser.addressLine1 || rawUser.address_line1 || '').trim(),
      addressLine2: String(rawUser.addressLine2 || rawUser.address_line2 || '').trim(),
      city: String(rawUser.city || '').trim(),
      state: String(rawUser.state || '').trim(),
      postalCode: String(rawUser.postalCode || rawUser.postal_code || '').trim(),
      countryCode: countryCode,
      countryName: countryName,
      country: countryName,
      phone: isFemale ? '' : String(rawUser.phone || '').trim(),
      whatsappNumber: isFemale ? '' : String(rawUser.whatsappNumber || rawUser.whatsapp_number || '').trim(),
      contactEmail: isFemale ? '' : String(rawUser.contactEmail || rawUser.contact_email || '').trim().toLowerCase(),
      profession: String(rawUser.profession || '').trim(),
      deeniAcademics: String(rawUser.deeniAcademics || rawUser.deeni_academics || '').trim(),
      baithWhen: String(rawUser.baithWhen || rawUser.baith_when || '').trim(),
      shaikName: String(rawUser.shaikName || rawUser.shaik_name || '').trim(),
      itekaafCount: itekaafCount,
      sabaqLevel: sabaqLevel,
      rabtaMessageRecency: rabtaMessageRecency,
      rabtaMulaakhatRecency: rabtaMulaakhatRecency,
      adminVerificationRequested: adminVerificationRequested,
      photoUploaded: photoUploaded,
      photoUrl: photoUrl,
      photoUpdatedAt: photoUpdatedAt,
      avatarVerified: avatarVerified,
      avatarUrl: avatarUrl,
      avatarUpdatedAt: isFemale ? null : (rawUser.avatarUpdatedAt || rawUser.avatar_updated_at || null),
      hasPrivacyPin: hasPrivacyPin,
      privacyPinMustChange: privacyPinMustChange,
      adminEligible: adminEligible,
      govIdUploaded: govIdUploaded,
      govIdStatus: govIdStatus,
      govIdType: govIdType,
      govIdLast4: govIdLast4,
      govIdUpdatedAt: govIdUpdatedAt,
      govIdImageUrl: govIdImageUrl,
      govIdBackImageUrl: govIdBackImageUrl,
      govIdRejectReason: govIdRejectReason,
      profileCompleted: profileCompleted,
      status: String(rawUser.status || 'active'),
      suspendedReason: String(rawUser.suspendedReason || rawUser.suspended_reason || ''),
      lastLoginAt: rawUser.lastLoginAt || rawUser.last_login_at || null,
      createdAt: rawUser.createdAt || rawUser.created_at || null,
      roles: roles,
      permissions: permissions,
      isSuperAdmin: isSuper,
      hasAdminAccess: hasAdmin,
      hasMashaikhAccess: hasMashaikh
    };
  }

  function setRuntimeSession(user, aclTree) {
    currentUser = user;
    currentRoles = (user && Array.isArray(user.roles)) ? user.roles.slice() : [];
    currentPermissions = (user && Array.isArray(user.permissions)) ? user.permissions.slice() : [];
    currentPermMap = Object.create(null);
    for (var i = 0; i < currentPermissions.length; i++) {
      if (currentPermissions[i]) currentPermMap[currentPermissions[i]] = true;
    }
    if (Array.isArray(aclTree) && aclTree.length) {
      currentAclTree = aclTree;
    }
  }

  function clearRuntimeSession() {
    currentUser = null;
    currentRoles = [];
    currentPermissions = [];
    currentPermMap = Object.create(null);
    offlineLeaseActive = false;
    localSelfiePreviewUrl = '';
    if (androidAvatarBlobUrl) {
      try { URL.revokeObjectURL(androidAvatarBlobUrl); } catch (_) {}
      androidAvatarBlobUrl = '';
    }
  }

  function normalizeOnboardingPolicy(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    if (src.onboardingPolicy && typeof src.onboardingPolicy === 'object') {
      src = src.onboardingPolicy;
    } else if (src.policy && typeof src.policy === 'object') {
      src = src.policy;
    } else if (src.settings && typeof src.settings === 'object') {
      src = src.settings;
    }
    function toBool(v1, v2) {
      var v = v1 !== undefined ? v1 : v2;
      if (v === undefined || v === null) return true;
      if (typeof v === 'boolean') return v;
      if (typeof v === 'number') return v !== 0;
      var s = String(v).trim().toLowerCase();
      if (s === '0' || s === 'false' || s === 'no' || s === 'off') return false;
      return true;
    }
    return {
      requireSelfie: toBool(src.requireSelfie, src.require_selfie),
      requireGovId: toBool(src.requireGovId, src.require_gov_id)
    };
  }

  function getOnboardingPolicy() {
    return {
      requireSelfie: Boolean(onboardingPolicy.requireSelfie),
      requireGovId: Boolean(onboardingPolicy.requireGovId)
    };
  }

  function setOnboardingPolicy(raw) {
    onboardingPolicy = normalizeOnboardingPolicy(raw);
    if (currentUser) {
      writeCachedLease(currentUser, currentAclTree);
    }
    if (initialized) {
      applyAuthViewState({ reason: 'onboarding_policy' });
    }
    return getOnboardingPolicy();
  }

  function normalizeGender(raw) {
    if (raw === undefined || raw === null) return '';
    var s = String(raw).trim().toLowerCase();
    if (s === 'male' || s === 'm' || s === 'man' || s === 'men') return 'male';
    if (s === 'female' || s === 'f' || s === 'woman' || s === 'women') return 'female';
    return '';
  }

  function isFemaleSaalik(user) {
    var u = user !== undefined ? user : currentUser;
    return normalizeGender(u && u.gender) === 'female';
  }

  function isSelfieEnabled() {
    return onboardingPolicy.requireSelfie !== false;
  }

  function isGovIdEnabled() {
    return onboardingPolicy.requireGovId !== false;
  }

  function isSelfieAvailableForUser(user) {
    return isSelfieEnabled() && !isFemaleSaalik(user);
  }

  function isGovIdAvailableForUser(user) {
    return isGovIdEnabled() && !isFemaleSaalik(user);
  }

  function isSelfieRequiredForUser() {
    // Not required for Female Saalik; optional for Male Saalik (required only for I'tikaf registration)
    return false;
  }

  function isGovIdRequiredForUser() {
    // Not required for Female Saalik; optional for Male Saalik (required only for I'tikaf registration)
    return false;
  }

  function readCachedLease() {
    try {
      var raw = safeLocalGet(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.user || !parsed.cachedAt) return null;
      var age = Date.now() - Number(parsed.cachedAt);
      if (!isFinite(age) || age < -86400000 || age > LEASE_MS) {
        safeLocalRemove(CACHE_KEY);
        return null;
      }
      parsed.onboardingPolicy = normalizeOnboardingPolicy(parsed.onboardingPolicy);
      onboardingPolicy = parsed.onboardingPolicy;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function writeCachedLease(user, aclTree) {
    if (!user) return;
    try {
      // Non-secret summary only (never stores raw session cookies or tokens)
      var payload = {
        v: 1,
        cachedAt: Date.now(),
        onboardingPolicy: getOnboardingPolicy(),
        user: {
          id: user.id,
          displayName: user.displayName,
          gender: normalizeGender(user.gender),
          city: user.city,
          state: user.state,
          countryCode: user.countryCode,
          countryName: user.countryName,
          profession: user.profession || '',
          sabaqLevel: user.sabaqLevel || '',
          adminVerificationRequested: Boolean(user.adminVerificationRequested),
          photoUploaded: Boolean(user.photoUploaded),
          photoUrl: user.photoUrl || null,
          hasPrivacyPin: Boolean(user.hasPrivacyPin),
          privacyPinMustChange: Boolean(user.privacyPinMustChange),
          adminEligible: user.adminEligible || null,
          avatarVerified: Boolean(user.avatarVerified),
          avatarUrl: user.avatarUrl || null,
          avatarUpdatedAt: user.avatarUpdatedAt || null,
          govIdUploaded: Boolean(user.govIdUploaded),
          govIdStatus: user.govIdStatus || 'none',
          govIdType: user.govIdType || '',
          govIdUpdatedAt: user.govIdUpdatedAt || null,
          govIdImageUrl: user.govIdImageUrl || null,
          govIdBackImageUrl: user.govIdBackImageUrl || null,
          govIdRejectReason: user.govIdRejectReason || '',
          profileCompleted: Boolean(user.profileCompleted),
          status: user.status || 'active',
          roles: user.roles || [],
          permissions: user.permissions || [],
          isSuperAdmin: Boolean(user.isSuperAdmin),
          hasAdminAccess: Boolean(user.hasAdminAccess),
          hasMashaikhAccess: Boolean(user.hasMashaikhAccess)
        },
        aclTree: Array.isArray(aclTree) && aclTree.length ? aclTree : undefined
      };
      safeLocalSet(CACHE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function clearCachedLease() {
    safeLocalRemove(CACHE_KEY);
  }

  function notifyAuthChanged(extra) {
    try {
      var detail = {
        authenticated: Boolean(currentUser),
        user: currentUser,
        offlineLease: offlineLeaseActive,
        onboardingPolicy: getOnboardingPolicy()
      };
      if (extra && typeof extra === 'object') {
        if (extra.reason) detail.reason = extra.reason;
      }
      global.dispatchEvent(new CustomEvent('ae-auth-changed', {
        detail: detail
      }));
    } catch (_) {}
  }

  function syncAppStateWithUser(user) {
    if (!global.AE || !global.AE.state) return;
    var st = global.AE.state;
    if (user) {
      var nameToSync = user.displayName || (user.email ? user.email.split('@')[0] : '');
      if (!st.profile || typeof st.profile !== 'object') st.profile = {};
      if (nameToSync) st.profile.name = nameToSync;

      if (!st.hundi || typeof st.hundi !== 'object') st.hundi = {};
      if (!st.hundi.donor || typeof st.hundi.donor !== 'object') st.hundi.donor = { name: '', email: '' };
      if (nameToSync) st.hundi.donor.name = nameToSync;
      // Never persist raw email PII in localStorage (hydrated in memory via AEAuth.getUser())
      st.hundi.donor.email = '';

      if (typeof global.AE.setMashaikhAccess === 'function') {
        try { global.AE.setMashaikhAccess(Boolean(user.hasMashaikhAccess)); } catch (_) {}
      }
      if (typeof global.AE.save === 'function') {
        try { global.AE.save(); } catch (_) {}
      }
    } else {
      if (st.profile && typeof st.profile === 'object') {
        st.profile.name = '';
      }
      if (st.hundi && st.hundi.donor && typeof st.hundi.donor === 'object') {
        st.hundi.donor.name = '';
        st.hundi.donor.email = '';
      }
      if (typeof global.AE.setMashaikhAccess === 'function') {
        try { global.AE.setMashaikhAccess(false); } catch (_) {}
      }
      if (typeof global.AE.save === 'function') {
        try { global.AE.save(); } catch (_) {}
      }
    }
  }

  function lockAppShell(locked) {
    var ids = ['ae-main', 'ae-topbar', 'ae-desktop-rail'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      if (locked) {
        el.hidden = true;
        el.removeAttribute('aria-hidden');
        try { el.inert = true; } catch (_) {}
      } else {
        el.hidden = false;
        el.removeAttribute('aria-hidden');
        try { el.inert = false; } catch (_) {}
      }
    }
    if (locked) {
      var drawerOv = document.getElementById('ae-drawer-overlay');
      if (drawerOv && !drawerOv.hidden && global.AE && typeof global.AE.closeDrawer === 'function') {
        try { global.AE.closeDrawer(); } catch (_) {}
      }
      var phH1 = document.getElementById('ae-home-heading');
      if (phH1 && phH1.parentNode && phH1.parentNode.id === 'ae-main') {
        phH1.parentNode.removeChild(phH1);
      }
    }
    if (document.documentElement) {
      document.documentElement.classList.toggle('ae-auth-locked', Boolean(locked));
    }
  }

  function ensureGateElement(id, cls, label) {
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = cls;
      el.setAttribute('role', 'region');
      el.setAttribute('aria-label', label);
      el.hidden = true;
      document.body.appendChild(el);
    }
    return el;
  }

  function updateOfflineBadge() {
    var pill = document.getElementById('ae-offline-lease-pill');
    if (!offlineLeaseActive || !currentUser) {
      if (pill) pill.hidden = true;
      return;
    }
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'ae-offline-lease-pill';
      pill.className = 'ae-offline-lease-pill';
      pill.setAttribute('role', 'status');
      document.body.appendChild(pill);
    }
    pill.innerHTML =
      '' + iconSvg('cloud_off', 16) + '' +
      '<span class="' + urCls().trim() + '">' + esc(t('Offline Sanctuary Mode', 'آف لائن موڈ')) + '</span>';
    pill.hidden = false;
  }

  function handleAutomaticLockout(status, data) {
    sessionEpoch++;
    closeAuthChildModals();
    clearCachedLease();
    clearNativeBearerToken();
    clearRuntimeSession();
    clearOnboardDraft();
    superAdminDeferredOnboarding = false;
    recoveryPanelOpen = false;
    syncAppStateWithUser(null);
    updateOfflineBadge();
    lockAppShell(true);

    var onboardEl = document.getElementById('ae-onboarding-gate');
    if (onboardEl) onboardEl.hidden = true;

    var isSuspended = (
      status === 403 &&
      data &&
      (data.error === 'account_suspended' || data.code === 'account_suspended' || data.status === 'suspended')
    );

    if (isSuspended) {
      var reason = String((data && (data.suspendedReason || data.reason || data.message)) || '').trim();
      loginGateState = {
        mode: 'suspended',
        alertKind: 'danger',
        alertEn: AUTH_ERROR_MESSAGES.account_suspended.en,
        alertUr: AUTH_ERROR_MESSAGES.account_suspended.ur,
        suspendedReason: reason,
        apiUnavailable: false
      };
    } else {
      loginGateState = {
        mode: 'login',
        alertKind: 'warn',
        alertEn: 'Your session ended. Please sign in with Gmail again.',
        alertUr: 'آپ کا سیشن ختم ہو گیا ہے۔ براہِ کرم جی میل سے دوبارہ سائن ان کریں۔',
        suspendedReason: '',
        apiUnavailable: false
      };
    }

    if (updateGateActive && activeAppRelease) {
      renderUpdateGate(activeAppRelease);
    } else {
      renderLoginGate();
    }
    updateShellAccountUi();
    notifyAuthChanged();
  }

  function isTrustedApiTarget(rawPath, resolvedUrl) {
    if (!rawPath) return false;
    if (String(rawPath).charAt(0) === '/' && String(rawPath).charAt(1) !== '/') return true;
    try {
      var u = new URL(resolvedUrl, (global.location && global.location.href) || ANDROID_API_ORIGIN);
      if (u.origin === ANDROID_API_ORIGIN) return true;
      if (global.location && global.location.origin && u.origin === global.location.origin) return true;
    } catch (_) {}
    return false;
  }

  function apiFetch(path, opts) {
    var options = opts && typeof opts === 'object' ? opts : {};
    if (isFileProtocol() && !isAndroidWebView() && !/^https?:\/\//i.test(String(path || ''))) {
      return Promise.resolve({ ok: false, status: 0, data: null, error: 'file_protocol' });
    }
    var method = String(options.method || 'GET').toUpperCase();
    var headers = {};
    if (options.headers && typeof options.headers === 'object') {
      var hKeys = Object.keys(options.headers);
      for (var i = 0; i < hKeys.length; i++) {
        headers[hKeys[i]] = options.headers[hKeys[i]];
      }
    }
    if (!headers.Accept && !headers.accept) {
      headers.Accept = 'application/json';
    }

    var isMutating = (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE');
    if (isMutating && !headers['X-AE-CSRF']) {
      headers['X-AE-CSRF'] = '1';
    }

    var targetUrl = resolveApiUrl(path);
    var nativeToken = getNativeBearerToken();
    if (nativeToken && !headers.Authorization && isTrustedApiTarget(path, targetUrl)) {
      headers.Authorization = 'Bearer ' + nativeToken;
    }

    var body = options.body;
    if (body !== undefined && body !== null && typeof body === 'object' &&
        !(typeof FormData !== 'undefined' && body instanceof FormData) &&
        !(typeof Blob !== 'undefined' && body instanceof Blob)) {
      if (!headers['Content-Type'] && !headers['content-type']) {
        headers['Content-Type'] = 'application/json';
      }
      body = JSON.stringify(body);
    }

    var fetchOpts = {
      method: method,
      headers: headers,
      credentials: isAndroidWebView() ? 'omit' : 'same-origin'
    };
    if (body !== undefined && method !== 'GET' && method !== 'HEAD') {
      fetchOpts.body = body;
    }
    var timeoutId = null;
    if (options.signal) {
      fetchOpts.signal = options.signal;
    } else if (options.timeoutMs && typeof AbortController === 'function') {
      var ctrl = new AbortController();
      fetchOpts.signal = ctrl.signal;
      timeoutId = setTimeout(function () {
        try { ctrl.abort(); } catch (_) {}
      }, options.timeoutMs);
    }
    if (options.cache) {
      fetchOpts.cache = options.cache;
    }

    return global.fetch(targetUrl, fetchOpts).then(function (res) {
      if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
      var ct = (res.headers && res.headers.get('content-type')) || '';
      var parseProm = (ct.indexOf('json') !== -1)
        ? res.json().catch(function () { return null; })
        : res.text().then(function (txt) {
            if (!txt) return null;
            try { return JSON.parse(txt); } catch (_) { return { raw: txt }; }
          }).catch(function () { return null; });

      return parseProm.then(function (data) {
        var errCode = (data && (data.error || data.message)) || (res.ok ? null : ('http_' + res.status));
        var isSuspended = (
          res.status === 403 &&
          data &&
          (data.error === 'account_suspended' || data.code === 'account_suspended' || data.status === 'suspended')
        );
        if (!options.skipLockout && (res.status === 401 || isSuspended)) {
          handleAutomaticLockout(res.status, data);
        }
        return {
          ok: res.ok,
          status: res.status,
          data: data,
          error: res.ok ? null : errCode
        };
      });
    }, function (err) {
      if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
      throw err;
    });
  }

  function isSafeAvatarUrlValue(url) {
    if (typeof url !== 'string') return false;
    var s = url.trim();
    if (!s) return false;
    if (/^(\/[^/]|https?:\/\/|blob:|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i.test(s)) return true;
    return false;
  }

  function resolveAvatarUrl(url, opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var raw = typeof url === 'string' ? url.trim() : '';
    var isCurrentUserTarget = o.forCurrentUser !== false && (
      !raw ||
      (currentUser && currentUser.avatarUrl && raw === String(currentUser.avatarUrl).trim())
    );
    if (isCurrentUserTarget) {
      if (localSelfiePreviewUrl && currentUser && currentUser.avatarVerified) {
        return localSelfiePreviewUrl;
      }
      if (androidAvatarBlobUrl && isAndroidWebView()) {
        return androidAvatarBlobUrl;
      }
    }
    if (!raw) return '';
    var resolved = /^(data:|blob:|https?:\/\/)/i.test(raw) ? raw : resolveApiUrl(raw);
    return isSafeAvatarUrlValue(resolved) ? resolved : '';
  }

  function hydrateAndroidAvatarIfNeeded(user) {
    if (!isAndroidWebView() || !user || isFemaleSaalik(user) || !user.avatarVerified || !user.avatarUrl) return;
    if (localSelfiePreviewUrl) return;
    var token = getNativeBearerToken();
    if (!token) return;
    global.fetch(resolveApiUrl(user.avatarUrl), {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + token },
      credentials: 'omit'
    }).then(function (res) {
      if (!res.ok) return null;
      return res.blob();
    }).then(function (blob) {
      if (!blob) return;
      if (androidAvatarBlobUrl) {
        try { URL.revokeObjectURL(androidAvatarBlobUrl); } catch (_) {}
      }
      androidAvatarBlobUrl = URL.createObjectURL(blob);
      updateShellAccountUi();
    }).catch(function () {});
  }

  function renderGateToolbarHtml(prefix) {
    var activeTheme = getCurrentTheme();
    var dotsHtml = THEME_DOTS.map(function (th) {
      var active = activeTheme === th.id;
      return (
        '<button type="button" class="ae-auth-theme-dot" data-auth-theme="' + th.id + '" aria-pressed="' + (active ? 'true' : 'false') + '" aria-label="' + esc(t(th.en, th.ur)) + '" title="' + esc(t(th.en, th.ur)) + '">' +
          '<span class="ae-auth-theme-dot-fill" aria-hidden="true" style="background:' + th.bg + ';border-color:' + th.ring + ';"></span>' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="ae-auth-toolbar">' +
        '<div class="ae-auth-theme-dots" role="group" aria-label="' + esc(t('Theme', 'تھیم')) + '">' + dotsHtml + '</div>' +
        '<button type="button" class="ae-auth-lang-btn" id="' + esc(prefix) + '-lang-toggle" aria-label="' + esc(isUr() ? 'EN / اردو - Switch to English' : 'EN / اردو - اردو میں تبدیل کریں') + '">' +
          '<span>EN / <span lang="ur" dir="rtl">اردو</span></span>' +
        '</button>' +
      '</div>'
    );
  }

  var isSyncingFromToolbar = false;

  function syncGateTheme(themeId) {
    var th = themeId || getCurrentTheme();
    var nextLogo = th === 'dark-luxury' ? 'icons/jamia_logo_full_white.png' : 'icons/jamia_logo_full_dark.png';
    var gateIds = ['ae-auth-gate', 'ae-onboarding-gate', 'ae-update-gate'];
    for (var g = 0; g < gateIds.length; g++) {
      var gateEl = document.getElementById(gateIds[g]);
      if (!gateEl) continue;
      var dots = gateEl.querySelectorAll('[data-auth-theme]');
      for (var j = 0; j < dots.length; j++) {
        dots[j].setAttribute('aria-pressed', dots[j].getAttribute('data-auth-theme') === th ? 'true' : 'false');
      }
      var logos = gateEl.querySelectorAll('.ae-jamia-full-logo');
      for (var k = 0; k < logos.length; k++) {
        logos[k].setAttribute('src', nextLogo);
      }
    }
  }

  function syncGateLang() {
    if (isSyncingFromToolbar) return;
    var updateEl = document.getElementById('ae-update-gate');
    if (updateEl && !updateEl.hidden && activeAppRelease) {
      renderUpdateGate(activeAppRelease);
      return;
    }
    var onboardEl = document.getElementById('ae-onboarding-gate');
    if (onboardEl && !onboardEl.hidden && currentUser) {
      onboardDraft = readAddressFormValues('onboard');
      persistOnboardDraft();
      renderOnboardingGate();
      return;
    }
    var authEl = document.getElementById('ae-auth-gate');
    if (authEl && !authEl.hidden) {
      renderLoginGate();
    }
  }

  function syncGateAppearance(themeId) {
    syncGateTheme(themeId);
    syncGateLang();
  }

  function bindGateToolbarEvents(rootEl, prefix, rerenderFn) {
    if (!rootEl) return;
    var dots = rootEl.querySelectorAll('[data-auth-theme]');
    for (var i = 0; i < dots.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var th = btn.getAttribute('data-auth-theme');
          if (!th) return;
          isSyncingFromToolbar = true;
          try {
            setThemeSafe(th);
          } finally {
            isSyncingFromToolbar = false;
          }
          syncGateTheme(th);
        });
      })(dots[i]);
    }
    var langBtn = document.getElementById(prefix + '-lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        isSyncingFromToolbar = true;
        try {
          toggleLangSafe();
        } finally {
          isSyncingFromToolbar = false;
        }
        if (typeof rerenderFn === 'function') rerenderFn();
        var nextBtn = document.getElementById(prefix + '-lang-toggle');
        if (nextBtn && typeof nextBtn.focus === 'function') {
          try { nextBtn.focus({ preventScroll: true }); } catch (_) { try { nextBtn.focus(); } catch (__) {} }
        }
      });
    }
  }


  var INLINE_SVG_ICONS = {
    admin_panel_settings: '<path d="M12 2L4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3z"/><path d="M9 12l2 2 4-4"/>',
    verified_user: '<path d="M12 2L4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3z"/><path d="M9 12l2 2 4-4"/>',
    verified: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.3 2.3 4.7-4.8"/>',
    check_circle: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.3 2.3 4.7-4.8"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5"/><circle cx="12" cy="16" r="0.9" fill="currentColor"/>',
    cloud_off: '<path d="M2 2l20 20"/><path d="M17.5 19H7a4 4 0 0 1-.8-7.9"/><path d="M11.6 6.2A5 5 0 0 1 19 10.5a3.5 3.5 0 0 1 2 6.2"/>',
    face: '<circle cx="12" cy="9" r="3.5"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/>',
    pagadi: '<path d="M5.8 9.1C5.4 5.4 8.2 2.9 12 2.9c3.8 0 6.6 2.5 6.2 6.2"/><path d="M5.8 9.1q6.2 1.6 12.4 0"/><path d="M6.4 8.5Q9.8 5.2 15 4.2"/><path d="M17.6 8.5Q14.2 5.2 9 4.2"/><path d="M8.5 9.8v1.6c0 2.3 1.5 4.1 3.5 4.1s3.5-1.8 3.5-4.1V9.8"/><path d="M4.8 20.6c.4-3.2 3.3-4.5 7.2-4.5s6.8 1.3 7.2 4.5"/><path d="M10.4 16.3L12 18.5l1.6-2.2"/>',
    hijab: '<path d="M7.2 13.8C6.6 11.7 6.5 9.5 6.9 7.8 7.7 4.7 9.6 3.1 12 3.1s4.3 1.6 5.1 4.7c.4 1.7.3 3.9-.3 6"/><path d="M9.1 9.4c0-2 1.3-3.3 2.9-3.3s2.9 1.3 2.9 3.3c0 2.2-1.3 4-2.9 4s-2.9-1.8-2.9-4z"/><path d="M7.2 13.8c1.5 1.7 3.2 2.5 4.8 2.5 1.8 0 3.5-.8 4.8-2.5"/><path d="M4.5 20.6c.4-3.3 2.3-5.2 5.2-5.9"/><path d="M19.5 20.6c-.4-3.3-2.3-5.2-5.2-5.9"/><path d="M7.4 16.8c2.4 1.4 5.5 1.5 8.8-.3"/>',
    photo_camera: '<path d="M4 7h3l1.5-2h7L17 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><circle cx="12" cy="13.5" r="3.5"/>',
    photo_camera_front: '<path d="M4 7h3l1.5-2h7L17 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><circle cx="12" cy="12" r="2.2"/><path d="M8.5 17.5a3.8 3.8 0 0 1 7 0"/>',
    videocam_off: '<path d="M2 2l20 20"/><path d="M16 10.5V7a1.5 1.5 0 0 0-1.5-1.5H9.5"/><path d="M4 6.5A1.5 1.5 0 0 0 3 8v8a1.5 1.5 0 0 0 1.5 1.5h10A1.5 1.5 0 0 0 16 16v-1"/><path d="M16 11l5-3v8l-3-1.8"/>',
    badge: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M6 16a3 3 0 0 1 5 0"/><path d="M14 10h4.5M14 14h4.5"/>',
    document_scanner: '<path d="M4 7V5a2 2 0 0 1 2-2h2M20 7V5a2 2 0 0 0-2-2h-2M4 17v2a2 2 0 0 0 2 2h2M20 17v2a2 2 0 0 1-2 2h-2"/><rect x="7" y="6" width="10" height="12" rx="1.5"/><path d="M9.5 10h5M9.5 13h5"/>',
    upload_file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5"/><path d="M12 17v-5"/><path d="M9.5 14.5L12 12l2.5 2.5"/>',
    qr_code_2: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM18 18h3v3h-3z"/>',
    home_pin: '<path d="M12 21s-6-5.3-6-10.2A6 6 0 0 1 18 10.8C18 15.7 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>',
    auto_awesome: '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z"/><path d="M18.5 14l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    delete_forever: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14"/><path d="M10 11v6M14 11v6"/>',
    system_update: '<rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M12 7v7"/><path d="M9 11.5L12 14.5l3-3"/><line x1="10" y1="18" x2="14" y2="18"/>',
    download: '<path d="M12 3v12"/><path d="M7 10.5L12 15.5l5-5"/><path d="M4 19h16"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>',
    warning: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><circle cx="12" cy="17" r="0.9" fill="currentColor"/>'
  };

  function iconSvg(name, size) {
    var s = size || 20;
    var body = INLINE_SVG_ICONS[name] || INLINE_SVG_ICONS.verified;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;flex:0 0 auto;" aria-hidden="true">' + body + '</svg>';
  }

  function googleLogoSvg() {
    return (
      '<svg class="ae-google-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' +
        '<path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.27-2.09 3.56-5.17 3.56-8.65z"/>' +
        '<path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"/>' +
        '<path fill="#FBBC05" d="M5.29 14.29A7.18 7.18 0 0 1 4.91 12c0-.79.14-1.56.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1z"/>' +
        '<path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"/>' +
      '</svg>'
    );
  }

  function renderJamiaCopyrightHtml() {
    var isDark = getCurrentTheme() === 'dark-luxury';
    var logoSrc = isDark ? 'icons/jamia_logo_full_white.png' : 'icons/jamia_logo_full_dark.png';
    return (
      '<div class="ae-jamia-copyright">' +
        '<img class="ae-jamia-full-logo" src="' + logoSrc + '" alt="Jamia Abi Hurairah" width="180" height="36">' +
        '<div class="ae-jamia-copy-text' + urCls() + '">&copy; ' + esc(t('Copyright Jamia Abi Hurairah', 'جملہ حقوق محفوظ: جامعہ ابی ہریرہ')) + '</div>' +
      '</div>'
    );
  }

  function renderLoginGate() {
    var gate = ensureGateElement('ae-auth-gate', 'ae-auth-gate', t('Sign in to Al-Ehsan', 'الاحسان میں سائن ان کریں'));
    var onboard = document.getElementById('ae-onboarding-gate');
    if (onboard) onboard.hidden = true;

    var uCls = urCls();
    var mode = loginGateState.mode;
    var googleReady = authConfig.googleConfigured !== false && !loginGateState.apiUnavailable;

    var alertHtml = '';
    if (loginGateState.alertEn || loginGateState.alertUr) {
      var kindCls = loginGateState.alertKind ? (' is-' + loginGateState.alertKind) : '';
      var alertIconName = loginGateState.alertKind === 'danger'
        ? 'error'
        : (loginGateState.alertKind === 'success' ? 'check_circle' : 'warning');
      alertHtml =
        '<div class="ae-auth-alert' + kindCls + uCls + '" role="' + (loginGateState.alertKind === 'info' ? 'status' : 'alert') + '">' +
          '<span class="ae-auth-alert-ico" aria-hidden="true">' + iconSvg(alertIconName, 18) + '</span>' +
          '<div class="ae-auth-alert-body">' +
            '<div>' + esc(t(loginGateState.alertEn, loginGateState.alertUr)) + '</div>' +
            (loginGateState.suspendedReason
              ? '<div style="margin-top:6px;font-size:0.84rem;"><strong>' + esc(t('Reason:', 'وجہ:')) + '</strong> ' + esc(loginGateState.suspendedReason) + '</div>'
              : '') +
          '</div>' +
        '</div>';
    } else if (mode === 'login' && authConfig.googleConfigured === false) {
      alertHtml =
        '<div class="ae-auth-alert is-warn' + uCls + '" role="status">' +
          '<span class="ae-auth-alert-ico" aria-hidden="true">' + iconSvg('warning', 18) + '</span>' +
          '<div class="ae-auth-alert-body">' +
            esc(t(
              'Google sign-in is not set up yet on this site. Please ask the administrator to finish setup.',
              'اس سرور پر گوگل سائن ان کی ترتیب ابھی مکمل نہیں ہوئی۔ براہِ کرم منتظم سے رابطہ کریں۔'
            )) +
          '</div>' +
        '</div>';
    }

    var bodyHtml = '';
    if (mode === 'loading') {
      bodyHtml =
        '<div class="ae-auth-shimmer" aria-busy="true">' +
          '<div class="ae-selfie-spinner" aria-hidden="true"></div>' +
          '<div class="ae-auth-subtitle' + uCls + '">' + esc(t('Verifying your Al-Ehsan account...', 'آپ کے الاحسان اکاؤنٹ کی تصدیق ہو رہی ہے...')) + '</div>' +
          '<div class="ae-auth-shimmer-bar" style="max-width:260px;"></div>' +
        '</div>';
    } else if (mode === 'offline') {
      bodyHtml =
        alertHtml +
        '<p class="ae-auth-subtitle' + uCls + '">' +
          esc(t(
            'Internet connection required for first Gmail sign-in. Once verified, Al-Ehsan works offline for 14 days.',
            'پہلی مرتبہ جی میل سائن ان کے لیے انٹرنیٹ کنکشن درکار ہے۔ تصدیق کے بعد الاحسان 14 دن تک آف لائن کام کرتا ہے۔'
          )) +
        '</p>' +
        '<button type="button" id="ae-auth-retry-btn" class="ae-btn ae-btn-emerald ae-onboard-submit-btn' + uCls + '">' +
          esc(t('Check Connection & Retry', 'کنکشن چیک کریں اور دوبارہ کوشش کریں')) +
        '</button>';
    } else if (mode === 'suspended') {
      bodyHtml =
        alertHtml +
        '<button type="button" id="ae-google-login-btn" class="ae-google-btn' + (!googleReady ? ' is-unavailable' : '') + uCls + '"' + (!googleReady ? ' disabled aria-disabled="true"' : '') + '>' +
          googleLogoSvg() +
          '<span>' + esc(t('Sign in with a Different Gmail', 'کسی دوسرے جی میل سے سائن ان کریں')) + '</span>' +
        '</button>';
    } else {
      var subtitleHtml = isUr()
        ? esc('الاحسان تک رسائی کے لیے اپنے جی میل اکاؤنٹ سے سائن ان کریں۔')
        : 'Sign in with your Gmail account to access <span style="white-space:nowrap;">Al&#8209;Ehsan.</span>';
      bodyHtml =
        '<p class="ae-auth-subtitle' + uCls + '">' +
          subtitleHtml +
        '</p>' +
        alertHtml +
        '<button type="button" id="ae-google-login-btn" class="ae-google-btn' + (!googleReady ? ' is-unavailable' : '') + uCls + '"' + (!googleReady ? ' disabled aria-disabled="true"' : '') + '>' +
          googleLogoSvg() +
          '<span>' + esc(t('Continue with Google (Gmail)', 'گوگل (جی میل) سے سائن ان کریں')) + '</span>' +
        '</button>' +
        (authConfig.recoveryEnabled
          ? ('<div class="ae-recovery-wrap" style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--border);">' +
              '<button type="button" id="ae-recovery-toggle" class="ae-auth-link' + uCls + '" aria-expanded="' + (recoveryPanelOpen ? 'true' : 'false') + '" style="width:100%;justify-content:center;display:inline-flex;align-items:center;gap:6px;min-height:44px;">' +
                '' + iconSvg('admin_panel_settings', 18) + '' +
                '<span>' + esc(t('Owner / Super Admin Recovery Sign-In', 'اونر / سپر ایڈمن ریکوری سائن ان')) + '</span>' +
              '</button>' +
              '<form id="ae-recovery-form" style="margin-top:10px;text-align:start;"' + (recoveryPanelOpen ? '' : ' hidden') + ' novalidate>' +
                '<div class="ae-form-field" style="margin-bottom:10px;">' +
                  '<label class="ae-form-label' + uCls + '" for="ae-recovery-email">' + esc(t('Super Admin Gmail', 'سپر ایڈمن جی میل')) + '</label>' +
                  '<input id="ae-recovery-email" type="email" autocomplete="username" required dir="ltr" placeholder="owner@gmail.com">' +
                '</div>' +
                '<div class="ae-form-field" style="margin-bottom:10px;">' +
                  '<label class="ae-form-label' + uCls + '" for="ae-recovery-pass">' + esc(t('Recovery Secret Password', 'ریکوری خفیہ پاس ورڈ')) + '</label>' +
                  '<input id="ae-recovery-pass" type="password" autocomplete="current-password" required dir="ltr" placeholder="••••••••••••">' +
                '</div>' +
                '<div id="ae-recovery-err" class="ae-auth-alert is-danger' + uCls + '" style="margin-bottom:10px;" hidden></div>' +
                '<button type="submit" id="ae-recovery-submit" class="ae-btn ae-btn-emerald' + uCls + '" style="width:100%;min-height:48px;">' +
                  esc(t('Sign In as Super Admin', 'بطور سپر ایڈمن سائن ان کریں')) +
                '</button>' +
              '</form>' +
            '</div>')
          : '') +
        '<p class="ae-auth-note' + uCls + '">' +
          esc(t(
            'Mandatory Gmail verification protects community integrity and enables seamless access across your devices.',
            'لازمی جی میل تصدیق کمیونٹی کے تحفظ اور آپ کے تمام آلات پر محفوظ رسائی کو یقینی بناتی ہے۔'
          )) +
        '</p>';
    }

    gate.innerHTML =
      '<div class="ae-auth-shell">' +
        renderGateToolbarHtml('ae-auth') +
        '<div class="ae-auth-card">' +
          '<div class="ae-auth-brand">' +
            '<div class="ae-auth-logo-wrap">' +
              '<img class="ae-auth-logo" src="icons/icon-192.png" alt="Al-Ehsan" width="62" height="62">' +
            '</div>' +
            (isUr()
              ? '<h1 class="ae-auth-title ae-ar" lang="ar" dir="rtl">الْإِحْسَانُ</h1>'
              : '<h1 class="ae-auth-title">Al-Ehsan</h1>') +
          '</div>' +
          bodyHtml +
          '<div class="ae-auth-footer-links">' +
            '<a class="ae-auth-link' + uCls + '" href="privacy.html" target="_blank" rel="noopener noreferrer">' +
              esc(t('Privacy Policy', 'پرائیویسی پالیسی')) +
            '</a>' +
          '</div>' +
          renderJamiaCopyrightHtml() +
        '</div>' +
      '</div>';

    gate.hidden = false;
    bindGateToolbarEvents(gate, 'ae-auth', renderLoginGate);

    var gBtn = document.getElementById('ae-google-login-btn');
    if (gBtn) {
      gBtn.addEventListener('click', function () {
        startGoogleLogin();
      });
    }
    var recToggle = document.getElementById('ae-recovery-toggle');
    var recForm = document.getElementById('ae-recovery-form');
    if (recToggle && recForm) {
      recToggle.addEventListener('click', function () {
        recoveryPanelOpen = !recoveryPanelOpen;
        recForm.hidden = !recoveryPanelOpen;
        recToggle.setAttribute('aria-expanded', recoveryPanelOpen ? 'true' : 'false');
        if (recoveryPanelOpen) {
          var emIn = document.getElementById('ae-recovery-email');
          if (emIn && typeof emIn.focus === 'function') {
            try { emIn.focus(); } catch (_) {}
          }
        }
      });
    }
    if (recForm) {
      recForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var emEl = document.getElementById('ae-recovery-email');
        var pwEl = document.getElementById('ae-recovery-pass');
        var errEl = document.getElementById('ae-recovery-err');
        var subBtn = document.getElementById('ae-recovery-submit');
        var email = emEl ? String(emEl.value || '').trim().toLowerCase() : '';
        var password = pwEl ? String(pwEl.value || '') : '';
        if (!email || !password) {
          if (errEl) {
            errEl.textContent = t('Enter both your Super Admin Gmail and recovery password.', 'سپر ایڈمن جی میل اور ریکوری پاس ورڈ دونوں درج کریں۔');
            errEl.hidden = false;
          }
          return;
        }
        if (errEl) errEl.hidden = true;
        if (subBtn) {
          subBtn.disabled = true;
          subBtn.textContent = t('Verifying...', 'تصدیق ہو رہی ہے...');
        }
        apiFetch('/api/auth/admin-recovery', {
          method: 'POST',
          skipLockout: true,
          body: {
            email: email,
            password: password,
            platform: isAndroidWebView() ? 'android' : 'web'
          }
        }).then(function (res) {
          if (res && res.ok && res.data && res.data.ok) {
            sessionEpoch++;
            if (res.data.token && isAndroidWebView()) {
              setNativeBearerToken(res.data.token);
            }
            recoveryPanelOpen = false;
            return refreshMe();
          }
          if (subBtn) {
            subBtn.disabled = false;
            subBtn.textContent = t('Sign In as Super Admin', 'بطور سپر ایڈمن سائن ان کریں');
          }
          var errCode = res && res.data && res.data.error ? res.data.error : 'invalid_credentials';
          var msg = errCode === 'rate_limited'
            ? t('Too many failed attempts. Please wait 15 minutes.', 'بہت زیادہ ناکام کوششیں۔ 15 منٹ بعد کوشش کریں۔')
            : errCode === 'account_suspended'
              ? t('This account is suspended.', 'یہ اکاؤنٹ معطل ہے۔')
              : t('Invalid Super Admin email or recovery password.', 'سپر ایڈمن ای میل یا ریکوری پاس ورڈ غلط ہے۔');
          if (errEl) {
            errEl.textContent = msg;
            errEl.hidden = false;
          }
        }).catch(function () {
          if (subBtn) {
            subBtn.disabled = false;
            subBtn.textContent = t('Sign In as Super Admin', 'بطور سپر ایڈمن سائن ان کریں');
          }
          if (errEl) {
            errEl.textContent = t('Network error. Check connection and try again.', 'نیٹ ورک کی خرابی۔ دوبارہ کوشش کریں۔');
            errEl.hidden = false;
          }
        });
      });
    }
    var retryBtn = document.getElementById('ae-auth-retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        loginGateState.mode = 'loading';
        loginGateState.alertEn = '';
        loginGateState.alertUr = '';
        renderLoginGate();
        refreshMe();
      });
    }
  }

  function getCountryList() {
    var ccMap = (global.MQCities && global.MQCities.CC) || {};
    var codes = Object.keys(ccMap);
    if (!codes.length) {
      return [
        { code: 'IN', name: 'India' },
        { code: 'PK', name: 'Pakistan' },
        { code: 'SA', name: 'Saudi Arabia' },
        { code: 'AE', name: 'United Arab Emirates' },
        { code: 'GB', name: 'United Kingdom' },
        { code: 'US', name: 'United States' },
        { code: 'CA', name: 'Canada' },
        { code: 'AU', name: 'Australia' },
        { code: 'ZA', name: 'South Africa' },
        { code: 'BD', name: 'Bangladesh' }
      ];
    }
    var list = [];
    for (var i = 0; i < codes.length; i++) {
      var c = codes[i];
      var entry = ccMap[c];
      var name = Array.isArray(entry) ? entry[0] : String(entry || c);
      list.push({ code: c, name: name });
    }
    list.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
    return list;
  }

  function resolveDefaultCountryCode(user) {
    if (user && user.countryCode && global.MQCities && global.MQCities.CC && global.MQCities.CC[user.countryCode]) {
      return user.countryCode;
    }
    if (user && user.countryCode) return user.countryCode;
    try {
      if (global.AE && global.AE.state && global.AE.state.cityKey && global.MQCities && typeof global.MQCities.byKey === 'function') {
        var cityObj = global.MQCities.byKey(global.AE.state.cityKey);
        if (cityObj && cityObj.cc) return cityObj.cc;
      }
    } catch (_) {}
    return 'IN';
  }

  function renderAddressFormFields(prefix, user) {
    var p = String(prefix || 'ae-addr').replace(/[^a-zA-Z0-9_-]/g, '');
    var u = (user && typeof user === 'object') ? user : (currentUser || {});
    var uCls = urCls();
    var selectedGender = normalizeGender(u.gender);
    var isFemale = selectedGender === 'female';
    var selectedCC = resolveDefaultCountryCode(u);
    var countries = getCountryList();

    var countryOptions = countries.map(function (c) {
      var sel = (c.code === selectedCC) ? ' selected' : '';
      return '<option value="' + esc(c.code) + '"' + sel + '>' + esc(c.name) + '</option>';
    }).join('');

    var defaultName = u.displayName || u.fullName || '';
    var defaultCity = u.city || '';
    if (!defaultCity && !u.profileCompleted && global.AE && global.AE.state && global.AE.state.cityName) {
      defaultCity = global.AE.state.cityName;
    }

    var lockCls = isFemale ? ' is-female-locked' : '';
    var lockAttr = isFemale ? ' disabled aria-disabled="true"' : '';
    var lockHintHidden = isFemale ? '' : ' hidden';
    var lockHintHtml =
      '<span class="ae-female-lock-hint' + uCls + '" data-ae-female-lock-hint="1"' + lockHintHidden + '>' +
        esc(t('Disabled for Female Saalik privacy', 'خاتون سالکہ کی رازداری کے لیے غیر فعال')) +
      '</span>';

    var baithWhenVal = String(u.baithWhen || '').trim();
    var isNotBaithYet = baithWhenVal.toLowerCase() === 'not baith yet';
    var itekaafVal = (u.itekaafCount !== undefined && u.itekaafCount !== null && u.itekaafCount !== '')
      ? String(Math.max(0, Math.min(99, parseInt(u.itekaafCount, 10) || 0)))
      : '0';
    var sabaqVal = normalizeSabaqLevel(u.sabaqLevel);
    var rabtaMsgVal = normalizeRabtaRecency(u.rabtaMessageRecency);
    var rabtaMulVal = normalizeRabtaRecency(u.rabtaMulaakhatRecency);

    var SABAQ_OPTIONS = [
      { v: '', en: 'Not set', ur: 'منتخب نہیں' },
      { v: 'sabaq_1', en: 'Sabaq 1', ur: 'سبق 1' },
      { v: 'sabaq_2_to_9', en: 'Sabaq 2 to 9', ur: 'سبق 2 تا 9' },
      { v: 'sabaq_10_to_16', en: 'Sabaq 10 to 16', ur: 'سبق 10 تا 16' },
      { v: 'sabaq_17_plus', en: 'Sabaq 17+', ur: 'سبق 17 یا زائد' }
    ];
    var RABTA_OPTIONS = [
      { v: '', en: 'Select recency...', ur: 'مدت منتخب کریں...' },
      { v: 'last_month', en: 'Last Month', ur: 'گزشتہ ماہ' },
      { v: 'within_3_months', en: 'Within 3 Months', ur: '3 ماہ کے اندر' },
      { v: 'within_6_months', en: 'Within 6 Months', ur: '6 ماہ کے اندر' },
      { v: 'within_1_year', en: 'Within 1 Year', ur: '1 سال کے اندر' },
      { v: 'never', en: 'Never', ur: 'کبھی نہیں' }
    ];

    function buildSelectOptions(opts, curVal) {
      return opts.map(function (o) {
        return '<option value="' + esc(o.v) + '"' + (o.v === curVal ? ' selected' : '') + '>' + esc(t(o.en, o.ur)) + '</option>';
      }).join('');
    }

    return (
      '<div class="ae-profile-form-sections" data-ae-addr-prefix="' + esc(p) + '">' +

        // Sub-section 1: Basic Info
        '<fieldset class="ae-form-section">' +
          '<legend class="ae-form-section-title' + uCls + '">' + esc(t('1. Basic Info', '1. بنیادی معلومات')) + '</legend>' +
          '<div class="ae-form-grid">' +
            '<div class="ae-form-field is-full">' +
              '<span class="ae-form-label' + uCls + '" id="' + esc(p) + '-gender-label">' +
                esc(t('Saalik Category', 'سالک کی قسم')) +
              '</span>' +
              '<input type="hidden" id="' + esc(p) + '-gender" name="gender" value="' + esc(selectedGender) + '">' +
              '<div class="ae-gender-toggle" role="group" aria-labelledby="' + esc(p) + '-gender-label">' +
                '<button type="button" id="' + esc(p) + '-gender-male" class="ae-gender-btn' + (selectedGender === 'male' ? ' is-active' : '') + uCls + '" data-ae-gender="male" aria-pressed="' + (selectedGender === 'male' ? 'true' : 'false') + '">' +
                  iconSvg('pagadi', 24) +
                  '<span>' + esc(t('Male Saalik', 'مرد سالک')) + '</span>' +
                '</button>' +
                '<button type="button" id="' + esc(p) + '-gender-female" class="ae-gender-btn' + (selectedGender === 'female' ? ' is-active' : '') + uCls + '" data-ae-gender="female" aria-pressed="' + (selectedGender === 'female' ? 'true' : 'false') + '">' +
                  iconSvg('hijab', 24) +
                  '<span>' + esc(t('Female Saalik', 'خاتون سالکہ')) + '</span>' +
                '</button>' +
              '</div>' +
            '</div>' +

            '<div class="ae-form-field is-full" data-ae-female-note="1"' + (isFemale ? '' : ' hidden') + '>' +
              '<div class="ae-female-privacy-note' + uCls + '" role="note">' +
                esc(t(
                  'Privacy protection active for Female Saalik: Date of Birth, Street Address (Address 1), Contact Number, WhatsApp Number, Contact Email ID, and Photo are greyed out and disabled. Zilla/District/Town, City, State, Country, Profession, Baith Info, and Sabaq & Rabta Info remain available.',
                  'خاتون سالکہ کے لیے رازداری فعال ہے: تاریخِ پیدائش، گلی کا پتہ (پتہ 1)، فون نمبر، واٹس ایپ نمبر، رابطہ ای میل اور تصویر غیر فعال ہیں۔ ضلع/قصبہ، شہر، ریاست، ملک، پیشہ، بیعت اور سبق و رابطہ کی معلومات فعال ہیں۔'
                )) +
              '</div>' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-fullName">' +
                esc(t('Name', 'نام')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="' + esc(p) + '-fullName" name="displayName" type="text" autocomplete="name" maxlength="80" required value="' + esc(defaultName) + '" placeholder="' + esc(t('Enter your full name', 'اپنا مکمل نام درج کریں')) + '">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-fatherHusbandName">' +
                esc(t('Father / Husband Name', 'والد / شوہر کا نام')) +
              '</label>' +
              '<input id="' + esc(p) + '-fatherHusbandName" name="fatherHusbandName" type="text" maxlength="100" value="' + esc(u.fatherHusbandName || '') + '" placeholder="' + esc(t('Father or Husband name', 'والد یا شوہر کا نام')) + '">' +
            '</div>' +

            '<div class="ae-form-field' + lockCls + '" data-ae-female-lock="1">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-dob">' +
                esc(t('Date of Birth (DoB)', 'تاریخِ پیدائش')) +
              '</label>' +
              '<input id="' + esc(p) + '-dob" name="dob" type="date" dir="ltr" value="' + esc(isFemale ? '' : (u.dob || '')) + '"' + lockAttr + '>' +
              lockHintHtml +
            '</div>' +

            '<div class="ae-form-field' + lockCls + '" data-ae-female-lock="1">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-addressLine1">' +
                esc(t('Address 1 (Street & Door no.)', 'پتہ 1 (گلی اور مکان نمبر)')) +
              '</label>' +
              '<input id="' + esc(p) + '-addressLine1" name="addressLine1" type="text" autocomplete="address-line1" maxlength="160" value="' + esc(isFemale ? '' : (u.addressLine1 || '')) + '" placeholder="' + esc(t('Street & Door no.', 'گلی اور مکان نمبر')) + '"' + lockAttr + '>' +
              lockHintHtml +
            '</div>' +

            '<div class="ae-form-field is-full">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-addressLine2">' +
                esc(t('Address 2 (Zilla / District / Town)', 'پتہ 2 (ضلع / تحصیل / قصبہ)')) +
              '</label>' +
              '<input id="' + esc(p) + '-addressLine2" name="addressLine2" type="text" autocomplete="address-line2" maxlength="160" value="' + esc(u.addressLine2 || '') + '" placeholder="' + esc(t('Zilla, District, Locality, or Town', 'ضلع، محلہ یا قصبہ')) + '">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-city">' +
                esc(t('City', 'شہر')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<div class="ae-city-suggest-wrap">' +
                '<input id="' + esc(p) + '-city" name="city" type="text" role="combobox" aria-expanded="false" aria-haspopup="listbox" autocomplete="address-level2" maxlength="80" required value="' + esc(defaultCity) + '" placeholder="' + esc(t('Start typing your city...', 'اپنے شہر کا نام لکھیں...')) + '" aria-autocomplete="list" aria-controls="' + esc(p) + '-city-list">' +
                '<div id="' + esc(p) + '-city-list" class="ae-city-suggest-list" role="listbox" hidden></div>' +
              '</div>' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-state">' +
                esc(t('State / Province', 'ریاست / صوبہ')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="' + esc(p) + '-state" name="state" type="text" autocomplete="address-level1" maxlength="80" required value="' + esc(u.state || '') + '" placeholder="' + esc(t('State or Province', 'ریاست یا صوبہ')) + '">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-countryCode">' +
                esc(t('Country', 'ملک')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<select id="' + esc(p) + '-countryCode" name="countryCode" autocomplete="country" required>' +
                countryOptions +
              '</select>' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-postalCode">' +
                esc(t('Postal / ZIP Code (Optional)', 'پوسٹل / پِن کوڈ (اختیاری)')) +
              '</label>' +
              '<input id="' + esc(p) + '-postalCode" name="postalCode" type="text" dir="ltr" autocomplete="postal-code" maxlength="16" value="' + esc(u.postalCode || '') + '" placeholder="' + esc(t('e.g. 560001', 'مثلاً 560001')) + '">' +
            '</div>' +

            '<div class="ae-form-field' + lockCls + '" data-ae-female-lock="1">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-phone">' +
                esc(t('Contact Number', 'رابطہ نمبر')) +
              '</label>' +
              '<input id="' + esc(p) + '-phone" name="phone" type="tel" dir="ltr" autocomplete="tel" maxlength="20" value="' + esc(isFemale ? '' : (u.phone || '')) + '" placeholder="' + esc(t('e.g. +91 98765 43210', 'مثلاً +91 98765 43210')) + '"' + lockAttr + '>' +
              lockHintHtml +
            '</div>' +

            '<div class="ae-form-field' + lockCls + '" data-ae-female-lock="1">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-whatsappNumber">' +
                esc(t('WhatsApp Number', 'واٹس ایپ نمبر')) +
              '</label>' +
              '<input id="' + esc(p) + '-whatsappNumber" name="whatsappNumber" type="tel" dir="ltr" autocomplete="tel" maxlength="20" value="' + esc(isFemale ? '' : (u.whatsappNumber || '')) + '" placeholder="' + esc(t('e.g. +91 98765 43210', 'مثلاً +91 98765 43210')) + '"' + lockAttr + '>' +
              lockHintHtml +
            '</div>' +

            '<div class="ae-form-field is-full' + lockCls + '" data-ae-female-lock="1">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-contactEmail">' +
                esc(t('Contact Email ID', 'رابطہ ای میل')) +
              '</label>' +
              '<input id="' + esc(p) + '-contactEmail" name="contactEmail" type="email" dir="ltr" autocomplete="email" maxlength="160" value="' + esc(isFemale ? '' : (u.contactEmail || '')) + '" placeholder="' + esc(t('Alternate or contact email (optional)', 'متبادل یا رابطہ ای میل (اختیاری)')) + '"' + lockAttr + '>' +
              lockHintHtml +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-profession">' +
                esc(t('Profession', 'پیشہ / مصروفیت')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="' + esc(p) + '-profession" name="profession" type="text" maxlength="120" required value="' + esc(u.profession || '') + '" placeholder="' + esc(t('e.g. Business, Engineer, Homemaker, Student', 'مثلاً تجارت، استاد، گھریلو خاتون، طالب علم')) + '">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-deeniAcademics">' +
                esc(t('Deeni Academics', 'دینی تعلیم')) +
              '</label>' +
              '<input id="' + esc(p) + '-deeniAcademics" name="deeniAcademics" type="text" maxlength="240" value="' + esc(u.deeniAcademics || '') + '" placeholder="' + esc(t('e.g. Hafiz, Alim, Mufti, Maktab, Nazirah', 'مثلاً حافظ، عالم، مفتی، مکتب، ناظرہ')) + '">' +
            '</div>' +
          '</div>' +
        '</fieldset>' +

        // Sub-section 2: Baith Info
        '<fieldset class="ae-form-section">' +
          '<legend class="ae-form-section-title' + uCls + '">' + esc(t('2. Baith Info', '2. بیعت کی معلومات')) + '</legend>' +
          '<div class="ae-form-grid">' +
            '<div class="ae-form-field is-full">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-baithWhen">' +
                esc(t('When Baith was done', 'بیعت کب کی گئی')) +
              '</label>' +
              '<div class="ae-baith-row">' +
                '<input id="' + esc(p) + '-baithWhen" name="baithWhen" type="text" maxlength="80" value="' + esc(isNotBaithYet ? 'Not Baith yet' : baithWhenVal) + '" placeholder="' + esc(t('Year or Date (e.g. 2021 or Ramadan 1444)', 'سال یا تاریخ (مثلاً 2021 یا رمضان 1444)')) + '"' + (isNotBaithYet ? ' disabled aria-disabled="true"' : '') + '>' +
                '<label class="ae-baith-toggle-pill' + (isNotBaithYet ? ' is-active' : '') + uCls + '" for="' + esc(p) + '-notBaithYet">' +
                  '<input id="' + esc(p) + '-notBaithYet" type="checkbox"' + (isNotBaithYet ? ' checked' : '') + '>' +
                  '<span>' + esc(t('Not Baith yet', 'ابھی بیعت نہیں کی')) + '</span>' +
                '</label>' +
              '</div>' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-shaikName">' +
                esc(t('Shaik Name', 'شیخ کا نام')) +
              '</label>' +
              '<input id="' + esc(p) + '-shaikName" name="shaikName" type="text" maxlength="120" value="' + esc(u.shaikName || '') + '" placeholder="' + esc(t('Name of your Shaikh', 'اپنے شیخ کا نام درج کریں')) + '">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-itekaafCount">' +
                esc(t('Number of Itekaaf done', 'اعتکاف کی تعداد')) +
              '</label>' +
              '<input id="' + esc(p) + '-itekaafCount" name="itekaafCount" type="number" inputmode="numeric" dir="ltr" min="0" max="99" step="1" value="' + esc(itekaafVal) + '">' +
            '</div>' +
          '</div>' +
        '</fieldset>' +

        // Sub-section 3: Sabaq & Rabta Info
        '<fieldset class="ae-form-section">' +
          '<legend class="ae-form-section-title' + uCls + '">' + esc(t('3. Sabaq & Rabta Info', '3. سبق اور رابطہ کی معلومات')) + '</legend>' +
          '<div class="ae-form-grid">' +
            '<div class="ae-form-field is-full">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-sabaqLevel">' +
                esc(t('Sabaq Level', 'سبق کا درجہ')) +
              '</label>' +
              '<select id="' + esc(p) + '-sabaqLevel" name="sabaqLevel">' +
                buildSelectOptions(SABAQ_OPTIONS, sabaqVal) +
              '</select>' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-rabtaMessageRecency">' +
                esc(t('Rabta Info (Message)', 'رابطہ (پیغام)')) +
              '</label>' +
              '<select id="' + esc(p) + '-rabtaMessageRecency" name="rabtaMessageRecency">' +
                buildSelectOptions(RABTA_OPTIONS, rabtaMsgVal) +
              '</select>' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + uCls + '" for="' + esc(p) + '-rabtaMulaakhatRecency">' +
                esc(t('Rabta Info (Mulaakhat)', 'رابطہ (ملاقات)')) +
              '</label>' +
              '<select id="' + esc(p) + '-rabtaMulaakhatRecency" name="rabtaMulaakhatRecency">' +
                buildSelectOptions(RABTA_OPTIONS, rabtaMulVal) +
              '</select>' +
            '</div>' +
          '</div>' +
        '</fieldset>' +

      '</div>'
    );
  }

  function bindAddressFormEnhancements(rootEl, prefix) {
    var p = String(prefix || 'ae-addr').replace(/[^a-zA-Z0-9_-]/g, '');
    var scope = rootEl || document;
    var gridEl = scope.querySelector('[data-ae-addr-prefix="' + p + '"]') || scope;
    var genderInput = scope.querySelector('#' + p + '-gender');
    var genderBtns = gridEl ? gridEl.querySelectorAll('[data-ae-gender]') : [];

    function syncGenderVisibility(nextGender) {
      var g = normalizeGender(nextGender);
      var isFemale = g === 'female';
      if (genderInput) genderInput.value = g;
      for (var gi = 0; gi < genderBtns.length; gi++) {
        var b = genderBtns[gi];
        var isAct = b.getAttribute('data-ae-gender') === g;
        b.classList.toggle('is-active', isAct);
        b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      }
      var noteEl = gridEl ? gridEl.querySelector('[data-ae-female-note="1"]') : null;
      if (noteEl) noteEl.hidden = !isFemale;
      var lockWraps = gridEl ? gridEl.querySelectorAll('[data-ae-female-lock="1"]') : [];
      for (var li = 0; li < lockWraps.length; li++) {
        var wrap = lockWraps[li];
        wrap.classList.toggle('is-female-locked', isFemale);
        var controls = wrap.querySelectorAll('input, select, textarea');
        for (var ci = 0; ci < controls.length; ci++) {
          var ctrl = controls[ci];
          if (isFemale) {
            ctrl.value = '';
            ctrl.disabled = true;
            ctrl.setAttribute('aria-disabled', 'true');
            ctrl.removeAttribute('required');
          } else {
            ctrl.disabled = false;
            ctrl.removeAttribute('aria-disabled');
          }
        }
        var hint = wrap.querySelector('[data-ae-female-lock-hint="1"]');
        if (hint) hint.hidden = !isFemale;
      }
    }

    if (genderBtns && genderBtns.length) {
      for (var bi = 0; bi < genderBtns.length; bi++) {
        genderBtns[bi].addEventListener('click', function () {
          var chosen = this.getAttribute('data-ae-gender') || '';
          syncGenderVisibility(chosen);
          if (genderInput) {
            try {
              genderInput.dispatchEvent(new Event('change', { bubbles: true }));
            } catch (_) {}
          }
        });
      }
    }

    var notBaithCb = scope.querySelector('#' + p + '-notBaithYet');
    var baithInp = scope.querySelector('#' + p + '-baithWhen');
    if (notBaithCb && baithInp) {
      var syncNotBaith = function (userInitiated) {
        var on = Boolean(notBaithCb.checked);
        var pill = notBaithCb.closest ? notBaithCb.closest('.ae-baith-toggle-pill') : null;
        if (pill) pill.classList.toggle('is-active', on);
        if (on) {
          baithInp.value = 'Not Baith yet';
          baithInp.disabled = true;
          baithInp.setAttribute('aria-disabled', 'true');
        } else {
          if (String(baithInp.value || '').trim().toLowerCase() === 'not baith yet') {
            baithInp.value = '';
          }
          baithInp.disabled = false;
          baithInp.removeAttribute('aria-disabled');
          if (userInitiated) {
            try { baithInp.focus(); } catch (_) {}
          }
        }
      };
      notBaithCb.addEventListener('change', function () { syncNotBaith(true); });
      syncNotBaith(false);
    }

    var cityInput = scope.querySelector('#' + p + '-city');
    var listEl = scope.querySelector('#' + p + '-city-list');
    var countrySel = scope.querySelector('#' + p + '-countryCode');
    if (!cityInput || !listEl || !global.MQCities || typeof global.MQCities.search !== 'function') return;

    var activeIdx = -1;

    function hideList() {
      activeIdx = -1;
      listEl.hidden = true;
      listEl.innerHTML = '';
      cityInput.setAttribute('aria-expanded', 'false');
      cityInput.removeAttribute('aria-activedescendant');
    }

    function setActiveOption(idx) {
      var opts = listEl.querySelectorAll('[role="option"]');
      if (!opts.length) { activeIdx = -1; return; }
      activeIdx = ((idx % opts.length) + opts.length) % opts.length;
      for (var i = 0; i < opts.length; i++) {
        var sel = i === activeIdx;
        opts[i].setAttribute('aria-selected', sel ? 'true' : 'false');
        opts[i].classList.toggle('is-active', sel);
      }
      var act = opts[activeIdx];
      if (act && act.id) {
        cityInput.setAttribute('aria-activedescendant', act.id);
        try { act.scrollIntoView({ block: 'nearest' }); } catch (_) {}
      }
    }

    function selectOptionEl(btn) {
      if (!btn) return;
      cityInput.value = btn.getAttribute('data-city-name') || '';
      var cc = btn.getAttribute('data-city-cc');
      if (cc && countrySel && countrySel.querySelector('option[value="' + cc + '"]')) {
        countrySel.value = cc;
      }
      hideList();
    }

    function updateSuggestions() {
      var q = String(cityInput.value || '').trim();
      var cc = countrySel ? String(countrySel.value || '').toUpperCase() : '';
      var matches = [];
      try {
        matches = global.MQCities.search(q, cc ? { cc: cc, limit: 8 } : { limit: 8 }) || [];
        if (!matches.length && q.length >= 2 && cc) {
          matches = global.MQCities.search(q, { limit: 8 }) || [];
        }
      } catch (_) {
        matches = [];
      }
      if (!matches.length) {
        hideList();
        return;
      }
      activeIdx = -1;
      listEl.innerHTML = matches.map(function (c, i) {
        return (
          '<button type="button" id="' + esc(p) + '-city-opt-' + i + '" class="ae-city-suggest-item" role="option" aria-selected="false" data-city-name="' + esc(c.name) + '" data-city-cc="' + esc(c.cc || '') + '">' +
            '<span>' + esc(c.name) + '</span>' +
            '<span class="ae-city-suggest-country">' + esc(c.country || c.cc || '') + '</span>' +
          '</button>'
        );
      }).join('');
      listEl.hidden = false;
      cityInput.setAttribute('aria-expanded', 'true');
    }

    cityInput.addEventListener('input', updateSuggestions);
    cityInput.addEventListener('focus', function () {
      if (String(cityInput.value || '').trim().length >= 1) {
        updateSuggestions();
      }
    });
    cityInput.addEventListener('keydown', function (e) {
      if (listEl.hidden) return;
      var opts = listEl.querySelectorAll('[role="option"]');
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideList();
      } else if (e.key === 'ArrowDown' && opts.length) {
        e.preventDefault();
        setActiveOption(activeIdx + 1);
      } else if (e.key === 'ArrowUp' && opts.length) {
        e.preventDefault();
        setActiveOption(activeIdx <= 0 ? opts.length - 1 : activeIdx - 1);
      } else if (e.key === 'Enter' && activeIdx >= 0 && opts[activeIdx]) {
        e.preventDefault();
        selectOptionEl(opts[activeIdx]);
      }
    });
    cityInput.addEventListener('blur', function () {
      setTimeout(function () {
        if (!listEl.contains(document.activeElement)) hideList();
      }, 180);
    });
    listEl.addEventListener('mousedown', function (e) {
      e.preventDefault();
    });
    listEl.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-city-name]') : null;
      selectOptionEl(btn);
    });
  }

  function readAddressFormValues(prefix) {
    var p = String(prefix || 'ae-addr').replace(/[^a-zA-Z0-9_-]/g, '');
    function val(suffix) {
      var el = document.getElementById(p + '-' + suffix);
      return el ? String(el.value || '').trim() : '';
    }
    var gender = normalizeGender(val('gender'));
    var isFemale = gender === 'female';
    var fullName = val('fullName');
    var countryCode = val('countryCode').toUpperCase();
    var countryName = '';
    var sel = document.getElementById(p + '-countryCode');
    if (sel && sel.selectedIndex >= 0 && sel.options[sel.selectedIndex]) {
      countryName = String(sel.options[sel.selectedIndex].textContent || '').trim();
    }
    if (!countryName && countryCode && global.MQCities && global.MQCities.CC && global.MQCities.CC[countryCode]) {
      countryName = global.MQCities.CC[countryCode][0] || '';
    }

    var notBaithEl = document.getElementById(p + '-notBaithYet');
    var baithWhen = (notBaithEl && notBaithEl.checked) ? 'Not Baith yet' : val('baithWhen');
    var rawItk = parseInt(val('itekaafCount'), 10);
    var itekaafCount = (isFinite(rawItk) && rawItk >= 0) ? Math.min(99, rawItk) : 0;

    return {
      gender: gender,
      displayName: fullName,
      fullName: fullName,
      fatherHusbandName: val('fatherHusbandName'),
      dob: isFemale ? '' : val('dob'),
      addressLine1: isFemale ? '' : val('addressLine1'),
      addressLine2: val('addressLine2'),
      city: val('city'),
      state: val('state'),
      countryCode: countryCode,
      countryName: countryName,
      country: countryName,
      postalCode: val('postalCode'),
      phone: isFemale ? '' : val('phone'),
      whatsappNumber: isFemale ? '' : val('whatsappNumber'),
      contactEmail: isFemale ? '' : val('contactEmail').toLowerCase(),
      profession: val('profession'),
      deeniAcademics: val('deeniAcademics'),
      baithWhen: baithWhen,
      shaikName: val('shaikName'),
      itekaafCount: itekaafCount,
      sabaqLevel: normalizeSabaqLevel(val('sabaqLevel')),
      rabtaMessageRecency: normalizeRabtaRecency(val('rabtaMessageRecency')),
      rabtaMulaakhatRecency: normalizeRabtaRecency(val('rabtaMulaakhatRecency'))
    };
  }

  function validateAddressValues(vals) {
    var v = vals && typeof vals === 'object' ? vals : {};
    var name = String(v.displayName || v.fullName || '').trim();
    if (name.length < 2) {
      return {
        ok: false,
        field: 'fullName',
        messageEn: 'Please enter your full name (at least 2 characters).',
        messageUr: 'براہِ کرم اپنا مکمل نام درج کریں (کم از کم 2 حروف)۔'
      };
    }
    if (String(v.city || '').trim().length < 2) {
      return {
        ok: false,
        field: 'city',
        messageEn: 'Please enter your city.',
        messageUr: 'براہِ کرم اپنے شہر کا نام درج کریں۔'
      };
    }
    if (String(v.state || '').trim().length < 2) {
      return {
        ok: false,
        field: 'state',
        messageEn: 'Please enter your state or province.',
        messageUr: 'براہِ کرم اپنی ریاست یا صوبہ درج کریں۔'
      };
    }
    if (!/^[A-Z]{2}$/.test(String(v.countryCode || '').trim().toUpperCase())) {
      return {
        ok: false,
        field: 'countryCode',
        messageEn: 'Please select your country.',
        messageUr: 'براہِ کرم اپنا ملک منتخب کریں۔'
      };
    }
    if (String(v.profession || '').trim().length < 2) {
      return {
        ok: false,
        field: 'profession',
        messageEn: 'Please enter your profession (at least 2 characters).',
        messageUr: 'براہِ کرم اپنا پیشہ یا مصروفیت درج کریں۔'
      };
    }
    var postal = String(v.postalCode || '').trim();
    if (postal && (postal.length < 3 || postal.length > 16 || !/^[A-Za-z0-9][A-Za-z0-9\s\-]{1,14}[A-Za-z0-9]$/.test(postal))) {
      return {
        ok: false,
        field: 'postalCode',
        messageEn: 'Please enter a valid postal or ZIP code (3 to 16 alphanumeric characters) or leave it blank.',
        messageUr: 'براہِ کرم درست پوسٹل یا پِن کوڈ درج کریں یا خالی چھوڑ دیں۔'
      };
    }
    var rawItk = v.itekaafCount;
    if (rawItk !== undefined && rawItk !== null && rawItk !== '') {
      var nItk = Number(rawItk);
      if (!isFinite(nItk) || Math.floor(nItk) !== nItk || nItk < 0 || nItk > 99) {
        return {
          ok: false,
          field: 'itekaafCount',
          messageEn: 'Number of Itekaaf done must be between 0 and 99.',
          messageUr: 'اعتکاف کی تعداد 0 سے 99 کے درمیان ہونی چاہیے۔'
        };
      }
    }

    var isFemale = normalizeGender(v.gender) === 'female';
    if (!isFemale) {
      var addr1 = String(v.addressLine1 || '').trim();
      if (addr1 && addr1.length < 3) {
        return {
          ok: false,
          field: 'addressLine1',
          messageEn: 'Address 1 must be at least 3 characters or left blank.',
          messageUr: 'پتہ 1 کم از کم 3 حروف کا ہونا چاہیے یا خالی چھوڑ دیں۔'
        };
      }
      var dob = String(v.dob || '').trim();
      if (dob) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
          return {
            ok: false,
            field: 'dob',
            messageEn: 'Please enter a valid Date of Birth.',
            messageUr: 'براہِ کرم درست تاریخِ پیدائش درج کریں۔'
          };
        }
        var dobMs = Date.parse(dob + 'T00:00:00Z');
        if (!isFinite(dobMs) || dobMs > Date.now()) {
          return {
            ok: false,
            field: 'dob',
            messageEn: 'Date of Birth cannot be in the future.',
            messageUr: 'تاریخِ پیدائش مستقبل کی نہیں ہو سکتی۔'
          };
        }
      }
      var phone = String(v.phone || '').trim();
      if (phone && (phone.length > 20 || !/^\+?[0-9\s\-()]{7,20}$/.test(phone))) {
        return {
          ok: false,
          field: 'phone',
          messageEn: 'Please enter a valid contact number or leave it blank.',
          messageUr: 'براہِ کرم درست رابطہ نمبر درج کریں یا خالی چھوڑ دیں۔'
        };
      }
      var wa = String(v.whatsappNumber || '').trim();
      if (wa && (wa.length > 20 || !/^\+?[0-9\s\-()]{7,20}$/.test(wa))) {
        return {
          ok: false,
          field: 'whatsappNumber',
          messageEn: 'Please enter a valid WhatsApp number or leave it blank.',
          messageUr: 'براہِ کرم درست واٹس ایپ نمبر درج کریں یا خالی چھوڑ دیں۔'
        };
      }
      var cEmail = String(v.contactEmail || '').trim();
      if (cEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cEmail)) {
        return {
          ok: false,
          field: 'contactEmail',
          messageEn: 'Please enter a valid contact email address or leave it blank.',
          messageUr: 'براہِ کرم درست رابطہ ای میل درج کریں یا خالی چھوڑ دیں۔'
        };
      }
    }
    return { ok: true, field: '', messageEn: '', messageUr: '' };
  }

  function isOnboardingComplete(user) {
    if (!user) return false;
    var needSelfie = isSelfieRequiredForUser(user);
    var needGovId = isGovIdRequiredForUser(user);
    var selfieOk = !needSelfie || Boolean(user.avatarVerified);
    var govIdOk = !needGovId || (Boolean(user.govIdUploaded) && user.govIdStatus !== 'rejected');
    return Boolean(selfieOk && govIdOk && user.profileCompleted);
  }

  function formatGovIdTypeLabel(typeId) {
    if (global.AEGovId && typeof global.AEGovId.getIdTypeLabel === 'function') {
      return global.AEGovId.getIdTypeLabel(typeId);
    }
    var map = {
      aadhaar: t('Aadhaar Card', 'آدھار کارڈ'),
      passport: t('Passport', 'پاسپورٹ'),
      driving_license: t('Driving License', 'ڈرائیونگ لائسنس'),
      voter_id: t('Voter ID', 'ووٹر آئی ڈی'),
      national_id: t('National ID / Emirates ID / CNIC', 'قومی شناختی کارڈ / ایمریٹس آئی ڈی / CNIC'),
      other: t('Other Government ID', 'دیگر حکومتی شناختی کارڈ')
    };
    var key = String(typeId || '').trim().toLowerCase();
    return map[key] || t('Government ID', 'حکومتی شناختی کارڈ');
  }

  function mergeExtractedIntoDraft(baseDraft, extracted) {
    var merged = Object.assign({}, baseDraft || {});
    if (!extracted || typeof extracted !== 'object') return merged;

    var extName = String(extracted.fullName || extracted.displayName || '').trim();
    if (extName) {
      merged.displayName = extName;
      merged.fullName = extName;
    }
    if (typeof extracted.addressLine1 === 'string' && extracted.addressLine1.trim()) {
      merged.addressLine1 = extracted.addressLine1.trim();
    }
    if (typeof extracted.addressLine2 === 'string' && extracted.addressLine2.trim()) {
      merged.addressLine2 = extracted.addressLine2.trim();
    }
    if (typeof extracted.city === 'string' && extracted.city.trim()) {
      merged.city = extracted.city.trim();
    }
    if (typeof extracted.state === 'string' && extracted.state.trim()) {
      merged.state = extracted.state.trim();
    }
    if (typeof extracted.postalCode === 'string' && extracted.postalCode.trim()) {
      merged.postalCode = extracted.postalCode.trim();
    }
    var cc = String(extracted.countryCode || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(cc)) {
      merged.countryCode = cc;
      if (extracted.countryName && String(extracted.countryName).trim()) {
        merged.countryName = String(extracted.countryName).trim();
        merged.country = merged.countryName;
      } else if (global.MQCities && global.MQCities.CC && global.MQCities.CC[cc]) {
        merged.countryName = global.MQCities.CC[cc][0] || '';
        merged.country = merged.countryName;
      }
    }
    return merged;
  }

  function renderOnboardingGate(inlineError) {
    var gate = ensureGateElement('ae-onboarding-gate', 'ae-onboarding-gate', t('Complete Your Al-Ehsan Profile', 'اپنا الاحسان پروفائل مکمل کریں'));
    var loginGate = document.getElementById('ae-auth-gate');
    if (loginGate) loginGate.hidden = true;

    restoreOnboardDraft();
    var user = currentUser || {};
    var formModel = onboardDraft ? Object.assign({}, user, onboardDraft) : user;
    var uCls = urCls();
    var selfieEnabled = isSelfieEnabled();
    var govIdEnabled = isGovIdEnabled();
    var needSelfie = isSelfieRequiredForUser(user);
    var needGovId = isGovIdRequiredForUser(user);
    var isSuper = Boolean(user.isSuperAdmin);
    var hasSelfie = Boolean(user.avatarVerified);
    var govStatus = String(user.govIdStatus || (user.govIdUploaded ? 'pending' : 'none')).toLowerCase();
    var isGovRejected = govStatus === 'rejected';
    var isGovVerified = govStatus === 'verified' || govStatus === 'approved';
    var hasValidGovId = Boolean(user.govIdUploaded) && !isGovRejected;
    var hasAddr = Boolean(user.profileCompleted);
    var avatarSrc = hasSelfie ? resolveAvatarUrl(user.avatarUrl) : '';

    var stepNum = 0;
    var selfieStepNum = selfieEnabled ? (++stepNum) : 0;
    var govIdStepNum = govIdEnabled ? (++stepNum) : 0;
    var addrStepNum = ++stepNum;

    var headerSubEn = '';
    var headerSubUr = '';
    if (!selfieEnabled && !govIdEnabled) {
      headerSubEn = 'Before entering Al-Ehsan, please confirm your name and address details.';
      headerSubUr = 'الاحسان میں داخل ہونے سے پہلے براہِ کرم اپنا نام اور پتے کی تفصیلات کی تصدیق کریں۔';
    } else if (isSuper && (selfieEnabled || govIdEnabled)) {
      headerSubEn = 'Confirm your details to enter Al-Ehsan. Live Selfie and Government ID are optional for Super Admin accounts.';
      headerSubUr = 'الاحسان میں داخل ہونے کے لیے اپنی تفصیلات کی تصدیق کریں۔ سپر ایڈمن اکاؤنٹس کے لیے لائیو سیلفی اور سرکاری شناختی کارڈ اختیاری ہیں۔';
    } else if (selfieEnabled && !govIdEnabled) {
      headerSubEn = 'Before entering Al-Ehsan, please complete both required steps: a live selfie and confirming your name and address details.';
      headerSubUr = 'الاحسان میں داخل ہونے سے پہلے دونوں لازمی مراحل مکمل کریں: لائیو سیلفی اور اپنے نام و پتے کی تفصیلات کی تصدیق۔';
    } else if (!selfieEnabled && govIdEnabled) {
      headerSubEn = 'Before entering Al-Ehsan, please complete both required steps: a clear Government ID (auto-reads your address) and confirming your details.';
      headerSubUr = 'الاحسان میں داخل ہونے سے پہلے دونوں لازمی مراحل مکمل کریں: واضح حکومتی شناختی کارڈ (جو پتہ خودکار پڑھے گا) اور اپنی تفصیلات کی تصدیق۔';
    } else {
      headerSubEn = 'Before entering Al-Ehsan, please complete all 3 required steps: a live selfie, a clear Government ID (auto-reads your address), and confirming your details.';
      headerSubUr = 'الاحسان میں داخل ہونے سے پہلے تینوں لازمی مراحل مکمل کریں: لائیو سیلفی، واضح حکومتی شناختی کارڈ (جو پتہ خودکار پڑھے گا)، اور تفصیلات کی تصدیق۔';
    }

    var avatarHtml = avatarSrc
      ? '<img class="ae-selfie-avatar-img" src="' + esc(avatarSrc) + '" alt="' + esc(t('Verified selfie', 'تصدیق شدہ سیلفی')) + '" width="88" height="88">'
      : '' + iconSvg('face', 40) + '';

    var govBadgeClass = isGovVerified
      ? 'is-verified'
      : (isGovRejected ? 'is-rejected' : (hasValidGovId ? 'is-pending' : (!needGovId ? 'is-optional' : 'is-required')));
    var govBadgeText = isGovVerified
      ? t('Verified', 'تصدیق شدہ')
      : (isGovRejected
          ? t('Rejected', 'مسترد شدہ')
          : (hasValidGovId
              ? t('Uploaded - Pending Review', 'اپ لوڈ شدہ - جائزہ زیرِ التوا')
              : (!needGovId
                  ? t('Optional (Super Admin)', 'اختیاری (سپر ایڈمن)')
                  : t('Required', 'لازمی'))));

    var govStepCls = hasValidGovId ? ' is-done' : (isGovRejected ? ' is-error' : '');
    var govStepIcon = hasValidGovId ? 'check_circle' : (isGovRejected ? 'error' : 'badge');
    var govStepText = isGovVerified
      ? t(govIdStepNum + '. Gov ID Verified', govIdStepNum + '. شناختی کارڈ تصدیق شدہ')
      : (hasValidGovId
          ? t(govIdStepNum + '. Gov ID Uploaded', govIdStepNum + '. شناختی کارڈ اپ لوڈ ہے')
          : (isGovRejected
              ? t(govIdStepNum + '. Gov ID Rejected', govIdStepNum + '. شناختی کارڈ مسترد')
              : (!needGovId
                  ? t(govIdStepNum + '. Gov ID (Optional)', govIdStepNum + '. شناختی کارڈ (اختیاری)')
                  : t(govIdStepNum + '. Clear Gov ID (Required)', govIdStepNum + '. حکومتی شناختی کارڈ (لازمی)'))));

    var selfiePillText = hasSelfie
      ? t(selfieStepNum + '. Live Selfie Verified', selfieStepNum + '. لائیو سیلفی تصدیق شدہ')
      : (!needSelfie
          ? t(selfieStepNum + '. Live Selfie (Optional)', selfieStepNum + '. لائیو سیلفی (اختیاری)')
          : t(selfieStepNum + '. Live Selfie (Required)', selfieStepNum + '. لائیو سیلفی (لازمی)'));

    var stepPillsHtml = '';
    if (selfieEnabled) {
      stepPillsHtml +=
        '<div class="ae-onboard-step-pill' + (hasSelfie ? ' is-done' : '') + uCls + '">' +
          iconSvg(hasSelfie ? 'check_circle' : 'photo_camera_front', 20) +
          '<span>' + esc(selfiePillText) + '</span>' +
        '</div>';
    }
    if (govIdEnabled) {
      stepPillsHtml +=
        '<div class="ae-onboard-step-pill' + govStepCls + uCls + '">' +
          iconSvg(govStepIcon, 20) +
          '<span>' + esc(govStepText) + '</span>' +
        '</div>';
    }
    stepPillsHtml +=
      '<div class="ae-onboard-step-pill' + (hasAddr ? ' is-done' : '') + uCls + '">' +
        iconSvg(hasAddr ? 'check_circle' : 'home_pin', 20) +
        '<span>' + esc(t(
          hasAddr ? (addrStepNum + '. Address Saved') : (addrStepNum + '. Address (Required)'),
          hasAddr ? (addrStepNum + '. پتہ محفوظ ہے') : (addrStepNum + '. مکمل پتہ (لازمی)')
        )) + '</span>' +
      '</div>';

    var selfieBadgeHtml = hasSelfie
      ? '<span class="ae-badge ae-badge-sunnah' + uCls + '">' + esc(t('Verified', 'تصدیق شدہ')) + '</span>'
      : (!needSelfie
          ? '<span class="ae-badge ae-badge-gold' + uCls + '">' + esc(t('Optional (Super Admin)', 'اختیاری (سپر ایڈمن)')) + '</span>'
          : '<span class="ae-badge ae-badge-wajib' + uCls + '">' + esc(t('Required', 'لازمی')) + '</span>');

    var selfieSectionHtml = selfieEnabled
      ? '<section class="ae-onboard-section" id="ae-onboard-selfie-card">' +
          '<div class="ae-onboard-section-head">' +
            '<h2 class="ae-onboard-section-title' + uCls + '">' + esc(t('Step ' + selfieStepNum + ': Live Selfie (Camera Only + Face Verification)', 'مرحلہ ' + selfieStepNum + ': لائیو سیلفی (صرف کیمرہ + چہرے کی تصدیق)')) + '</h2>' +
            selfieBadgeHtml +
          '</div>' +
          '<div class="ae-selfie-card-row">' +
            '<div class="ae-selfie-avatar-frame' + (hasSelfie ? ' is-verified' : '') + '">' + avatarHtml + '</div>' +
            '<div class="ae-selfie-card-copy">' +
              '<p class="ae-selfie-policy-note' + uCls + '">' +
                esc(t(
                  'Live front camera selfie only (no gallery upload) with face verification.',
                  'صرف فرنٹ کیمرے سے لائیو سیلفی (گیلری اپ لوڈ کی اجازت نہیں) چہرے کی تصدیق کے ساتھ۔'
                )) +
              '</p>' +
              '<div>' +
                '<button type="button" id="ae-onboard-selfie-btn" class="ae-btn ' + ((hasSelfie || !needSelfie) ? 'ae-btn-outline' : 'ae-btn-emerald') + uCls + '">' +
                  '' + iconSvg('photo_camera_front', 20) + '' +
                  '<span>' + esc(t(hasSelfie ? 'Retake Live Selfie' : 'Take Live Selfie', hasSelfie ? 'لائیو سیلفی دوبارہ لیں' : 'لائیو سیلفی لیں')) + '</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>'
      : '';

    var govSummaryHtml = '';
    if (user.govIdUploaded && !isGovRejected) {
      var typeLbl = formatGovIdTypeLabel(user.govIdType);
      var maskedHtml = user.govIdLast4
        ? ' <span class="ae-govid-last4" dir="ltr">&#8226;&#8226;&#8226;&#8226; ' + esc(user.govIdLast4) + '</span>'
        : '';
      govSummaryHtml =
        '<div class="ae-govid-uploaded-summary' + uCls + '">' +
          '' + iconSvg('verified_user', 18) + '' +
          '<span>' + esc(typeLbl) + maskedHtml + '</span>' +
        '</div>';
    } else if (isGovRejected) {
      govSummaryHtml =
        '<div class="ae-auth-alert is-danger' + uCls + '" role="alert" style="margin:0;">' +
          '<strong>' + esc(t('Previous Government ID was rejected.', 'پچھلا حکومتی شناختی کارڈ مسترد کر دیا گیا تھا۔')) + '</strong>' +
          (user.govIdRejectReason
            ? ('<div style="margin-top:4px;">' + esc(t('Reason:', 'وجہ:')) + ' ' + esc(user.govIdRejectReason) + '</div>')
            : '') +
        '</div>';
    }

    var govBtnLabel = isGovRejected
      ? t('Re-upload Clear Government ID', 'واضح حکومتی شناختی کارڈ دوبارہ اپ لوڈ کریں')
      : (hasValidGovId
          ? t('Replace / Re-scan Government ID', 'حکومتی شناختی کارڈ تبدیل / دوبارہ اسکین کریں')
          : t('Scan / Upload Clear Government ID', 'واضح حکومتی شناختی کارڈ اسکین / اپ لوڈ کریں'));

    var govSectionHtml = govIdEnabled
      ? '<section class="ae-onboard-section" id="ae-onboard-govid-card">' +
          '<div class="ae-onboard-section-head">' +
            '<h2 class="ae-onboard-section-title' + uCls + '">' + esc(t('Step ' + govIdStepNum + ': Clear Government ID (Auto-Reads Address)', 'مرحلہ ' + govIdStepNum + ': واضح حکومتی شناختی کارڈ (پتہ خودکار پڑھے گا)')) + '</h2>' +
            '<span class="ae-govid-status-pill ' + govBadgeClass + uCls + '">' + esc(govBadgeText) + '</span>' +
          '</div>' +
          '<div class="ae-govid-card-row">' +
            '<div class="ae-govid-icon-frame' + (hasValidGovId ? ' is-verified' : (isGovRejected ? ' is-rejected' : '')) + '">' +
              '' + iconSvg('badge', 36) + '' +
            '</div>' +
            '<div class="ae-selfie-card-copy">' +
              '<p class="ae-selfie-policy-note' + uCls + '">' +
                esc(t(
                  'Capture or select a clear photo of your Aadhaar, Passport, Driving License, Voter ID, or National ID. Optical clarity is verified and your address below fills automatically.',
                  'اپنے آدھار، پاسپورٹ، ڈرائیونگ لائسنس، ووٹر آئی ڈی یا قومی شناختی کارڈ کی واضح تصویر لیں یا منتخب کریں۔ وضاحت کی تصدیق کے بعد نیچے پتہ خودکار بھر جائے گا۔'
                )) +
              '</p>' +
              govSummaryHtml +
              '<div>' +
                '<button type="button" id="ae-onboard-govid-btn" class="ae-btn ' + ((hasValidGovId || !needGovId) ? 'ae-btn-outline' : 'ae-btn-emerald') + uCls + '">' +
                  '' + iconSvg('document_scanner', 20) + '' +
                  '<span>' + esc(govBtnLabel) + '</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>'
      : '';

    var autofillBannerHtml = onboardGovIdAutofilled
      ? '<div id="ae-onboard-autofill-banner" class="ae-govid-autofill-banner' + uCls + '" role="status">' +
          '' + iconSvg('auto_awesome', 22) + '' +
          '<span>' + esc(t(
            'Address fetched from your Government ID! Please review and confirm below.',
            'آپ کے حکومتی شناختی کارڈ سے پتہ حاصل کر لیا گیا ہے! براہِ کرم نیچے چیک کر کے تصدیق کریں۔'
          )) + '</span>' +
        '</div>'
      : '';

    var offlineWarnHtml = offlineLeaseActive
      ? '<div class="ae-auth-alert is-warn' + uCls + '">' +
          esc((!selfieEnabled && !govIdEnabled)
            ? t('You are offline. Connect to the internet to save your name and address details.', 'آپ آف لائن ہیں۔ اپنا نام اور پتہ محفوظ کرنے کے لیے انٹرنیٹ سے جڑیں۔')
            : t('You are offline. Connect to the internet to save your verification details and address.', 'آپ آف لائن ہیں۔ اپنی تصدیقی تفصیلات اور پتہ محفوظ کرنے کے لیے انٹرنیٹ سے جڑیں۔')) +
        '</div>'
      : '';

    var errHtml = inlineError
      ? '<div id="ae-onboard-error" class="ae-auth-alert is-danger' + uCls + '" role="alert">' + esc(inlineError) + '</div>'
      : '<div id="ae-onboard-error" class="ae-auth-alert is-danger' + uCls + '" hidden></div>';

    gate.innerHTML =
      '<div class="ae-onboarding-shell">' +
        renderGateToolbarHtml('ae-onboard') +
        '<div class="ae-onboard-header">' +
          '<div class="ae-onboard-header-top">' +
            '<h1 class="ae-onboard-title' + uCls + '">' + esc(t('Complete Your Profile', 'اپنا پروفائل مکمل کریں')) + '</h1>' +
            '<span class="ae-onboard-email-chip">' + iconSvg('verified', 16) + '<bdi dir="ltr">' + esc(user.email || '') + '</bdi></span>' +
          '</div>' +
          '<p class="ae-onboard-sub' + uCls + '">' +
            esc(t(headerSubEn, headerSubUr)) +
          '</p>' +
        '</div>' +

        offlineWarnHtml +

        '<div class="ae-onboard-steps" aria-label="' + esc(t('Onboarding checklist', 'پروفائل تکمیل کے مراحل')) + '">' +
          stepPillsHtml +
        '</div>' +

        selfieSectionHtml +

        govSectionHtml +

        '<form class="ae-onboard-section" id="ae-onboard-form" novalidate>' +
          '<div class="ae-onboard-section-head">' +
            '<h2 class="ae-onboard-section-title' + uCls + '">' + esc(t('Step ' + addrStepNum + ': Review Address & Complete Registration', 'مرحلہ ' + addrStepNum + ': پتہ چیک کریں اور رجسٹریشن مکمل کریں')) + '</h2>' +
            '<span class="ae-badge ae-badge-gold' + uCls + '">' + esc(t('Private & Secure', 'نجی اور محفوظ')) + '</span>' +
          '</div>' +
          autofillBannerHtml +
          renderAddressFormFields('onboard', formModel) +
          errHtml +
          '<button type="submit" id="ae-onboard-submit" class="ae-btn ae-btn-emerald ae-onboard-submit-btn' + uCls + '">' +
            esc(t('Save & Enter Al-Ehsan', 'محفوظ کریں اور الاحسان میں داخل ہوں')) +
          '</button>' +
        '</form>' +

        '<div class="ae-onboard-foot">' +
          (user.isSuperAdmin
            ? '<button type="button" id="ae-onboard-super-skip" class="ae-btn ae-btn-outline ae-btn-sm' + uCls + '" style="min-height:44px;">' +
                esc(t('Continue as Super Admin (Complete Later)', 'بطور سپر ایڈمن آگے بڑھیں (بعد میں مکمل کریں)')) +
              '</button>'
            : '') +
          '<button type="button" id="ae-onboard-logout-btn" class="ae-auth-link' + uCls + '">' +
            esc(t('Sign out / Switch Gmail account', 'سائن آؤٹ کریں / دوسرا جی میل منتخب کریں')) +
          '</button>' +
          '<a class="ae-auth-link' + uCls + '" href="privacy.html" target="_blank" rel="noopener noreferrer">' +
            esc(t('Privacy Policy', 'پرائیویسی پالیسی')) +
          '</a>' +
        '</div>' +
        renderJamiaCopyrightHtml() +
      '</div>';

    gate.hidden = false;
    if (!global.MQCities && global.AE && typeof global.AE.loadScriptTag === 'function') {
      global.AE.loadScriptTag('data/salah_geo_data.js').then(function () {
        if (!gate.hidden && currentUser && !isOnboardingComplete(currentUser)) {
          onboardDraft = readAddressFormValues('onboard');
          persistOnboardDraft();
          renderOnboardingGate();
        }
      }).catch(function () {});
    }

    bindGateToolbarEvents(gate, 'ae-onboard', function () {
      onboardDraft = readAddressFormValues('onboard');
      persistOnboardDraft();
      renderOnboardingGate();
    });
    bindAddressFormEnhancements(gate, 'onboard');

    var selfieBtn = document.getElementById('ae-onboard-selfie-btn');
    if (selfieBtn) {
      selfieBtn.addEventListener('click', function () {
        onboardDraft = readAddressFormValues('onboard');
        persistOnboardDraft();
        openSelfieCapture(function () {
          if (!isOnboardingComplete(currentUser)) {
            renderOnboardingGate();
          }
        });
      });
    }

    var govIdBtn = document.getElementById('ae-onboard-govid-btn');
    if (govIdBtn) {
      govIdBtn.addEventListener('click', function () {
        onboardDraft = readAddressFormValues('onboard');
        persistOnboardDraft();
        openGovIdUpload(function (result) {
          var extracted = result && result.extracted;
          if (extracted && (extracted.fullName || extracted.addressLine1 || extracted.city || extracted.state || extracted.postalCode)) {
            onboardDraft = mergeExtractedIntoDraft(onboardDraft, extracted);
            onboardGovIdAutofilled = true;
            persistOnboardDraft();
          }
          if (!isOnboardingComplete(currentUser)) {
            renderOnboardingGate();
            if (onboardGovIdAutofilled) {
              var bannerEl = document.getElementById('ae-onboard-autofill-banner');
              if (bannerEl && typeof bannerEl.scrollIntoView === 'function') {
                try { bannerEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
              }
            }
          }
        });
      });
    }

    var formEl = document.getElementById('ae-onboard-form');
    if (formEl) {
      formEl.addEventListener('input', function () {
        onboardDraft = readAddressFormValues('onboard');
        persistOnboardDraft();
      });
      formEl.addEventListener('change', function () {
        onboardDraft = readAddressFormValues('onboard');
        persistOnboardDraft();
      });
      formEl.addEventListener('submit', function (e) {
        e.preventDefault();
        var errBox = document.getElementById('ae-onboard-error');
        var submitBtn = document.getElementById('ae-onboard-submit');
        var vals = readAddressFormValues('onboard');
        onboardDraft = vals;
        persistOnboardDraft();

        if (!currentUser) {
          return;
        }

        if (isSelfieRequiredForUser(currentUser) && !currentUser.avatarVerified) {
          var selfieMsg = t(
            'Please capture your verified live selfie in Step ' + selfieStepNum + ' first.',
            'براہِ کرم پہلے مرحلہ ' + selfieStepNum + ' میں اپنی تصدیق شدہ لائیو سیلفی لیں۔'
          );
          if (errBox) {
            errBox.textContent = selfieMsg;
            errBox.hidden = false;
          }
          var sCard = document.getElementById('ae-onboard-selfie-card');
          if (sCard && typeof sCard.scrollIntoView === 'function') {
            sCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          return;
        }

        if (isGovIdRequiredForUser(currentUser) && (!currentUser.govIdUploaded || currentUser.govIdStatus === 'rejected')) {
          var govMsg = currentUser.govIdStatus === 'rejected'
            ? t(
                'Your previous Government ID was rejected. Please upload a clear Government ID in Step ' + govIdStepNum + ' first.',
                'آپ کا پچھلا حکومتی شناختی کارڈ مسترد ہو گیا تھا۔ براہِ کرم پہلے مرحلہ ' + govIdStepNum + ' میں واضح شناختی کارڈ اپ لوڈ کریں۔'
              )
            : t(
                'Please scan or upload a clear Government ID in Step ' + govIdStepNum + ' first.',
                'براہِ کرم پہلے مرحلہ ' + govIdStepNum + ' میں واضح حکومتی شناختی کارڈ اسکین یا اپ لوڈ کریں۔'
              );
          if (errBox) {
            errBox.textContent = govMsg;
            errBox.hidden = false;
          }
          var gCard = document.getElementById('ae-onboard-govid-card');
          if (gCard && typeof gCard.scrollIntoView === 'function') {
            gCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          return;
        }

        var check = validateAddressValues(vals);
        if (!check.ok) {
          if (errBox) {
            errBox.textContent = t(check.messageEn, check.messageUr);
            errBox.hidden = false;
          }
          var badInput = document.getElementById('onboard-' + check.field);
          if (badInput && typeof badInput.focus === 'function') {
            try { badInput.focus(); } catch (_) {}
          }
          return;
        }

        if (errBox) errBox.hidden = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = t('Saving Profile...', 'پروفائل محفوظ ہو رہا ہے...');
        }

        saveProfileAddress(vals).then(function (res) {
          if (res && res.ok) {
            clearOnboardDraft();
            toast(t('Welcome to Al-Ehsan! Profile completed.', 'الاحسان میں خوش آمدید! پروفائل مکمل ہو گیا۔'));
          } else {
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = t('Save & Enter Al-Ehsan', 'محفوظ کریں اور الاحسان میں داخل ہوں');
            }
            if (errBox) {
              errBox.textContent = (res && res.message) || t('Could not save address. Please try again.', 'پتہ محفوظ نہ ہو سکا۔ دوبارہ کوشش کریں۔');
              errBox.hidden = false;
            }
          }
        }).catch(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = t('Save & Enter Al-Ehsan', 'محفوظ کریں اور الاحسان میں داخل ہوں');
          }
          if (errBox) {
            errBox.textContent = t('Network error while saving profile. Check your connection.', 'نیٹ ورک کی خرابی۔ اپنا انٹرنیٹ چیک کریں۔');
            errBox.hidden = false;
          }
        });
      });
    }

    var logoutBtn = document.getElementById('ae-onboard-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        logout(false);
      });
    }
    var superSkipBtn = document.getElementById('ae-onboard-super-skip');
    if (superSkipBtn) {
      superSkipBtn.addEventListener('click', function () {
        superAdminDeferredOnboarding = true;
        applyAuthViewState();
      });
    }
  }

  function compareSemver(a, b) {
    function parseParts(v) {
      var clean = String(v == null ? '0.0.0' : v).trim().replace(/^[vV]/, '').split(/[-+]/)[0];
      var segs = clean.split('.');
      return [
        parseInt(segs[0], 10) || 0,
        parseInt(segs[1], 10) || 0,
        parseInt(segs[2], 10) || 0
      ];
    }
    var pa = parseParts(a);
    var pb = parseParts(b);
    for (var i = 0; i < 3; i++) {
      if (pa[i] < pb[i]) return -1;
      if (pa[i] > pb[i]) return 1;
    }
    return 0;
  }

  function normalizeAppRelease(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var src = (raw.release && typeof raw.release === 'object')
      ? raw.release
      : ((raw.appRelease && typeof raw.appRelease === 'object')
          ? raw.appRelease
          : ((raw.policy && typeof raw.policy === 'object') ? raw.policy : raw));
    if (!src || typeof src !== 'object') return null;
    var hasAnyKey = (
      src.latestWebVersion != null || src.latest_web_version != null ||
      src.minWebVersion != null || src.min_web_version != null ||
      src.latestWebBuild != null || src.latest_web_build != null ||
      src.minWebBuild != null || src.min_web_build != null ||
      src.latestAndroidVersion != null || src.latest_android_version != null ||
      src.latestAndroidCode != null || src.latest_android_code != null ||
      src.minAndroidCode != null || src.min_android_code != null ||
      src.forceUpdate != null || src.force_update != null
    );
    if (!hasAnyKey) return null;

    function posInt(v, fallback) {
      var n = Number(v);
      return (isFinite(n) && n >= 1) ? Math.floor(n) : fallback;
    }
    var latestWebVer = String(src.latestWebVersion || src.latest_web_version || '1.0.0').trim() || '1.0.0';
    var minWebVer = String(src.minWebVersion || src.min_web_version || '1.0.0').trim() || '1.0.0';
    var latestAndroidVer = String(src.latestAndroidVersion || src.latest_android_version || latestWebVer).trim() || latestWebVer;

    return {
      latestWebVersion: latestWebVer,
      minWebVersion: minWebVer,
      latestWebBuild: posInt(src.latestWebBuild != null ? src.latestWebBuild : src.latest_web_build, 1),
      minWebBuild: posInt(src.minWebBuild != null ? src.minWebBuild : src.min_web_build, 1),
      latestAndroidVersion: latestAndroidVer,
      latestAndroidCode: posInt(src.latestAndroidCode != null ? src.latestAndroidCode : src.latest_android_code, 1),
      minAndroidCode: posInt(src.minAndroidCode != null ? src.minAndroidCode : src.min_android_code, 1),
      androidDownloadUrl: String(src.androidDownloadUrl || src.android_download_url || '').trim(),
      releaseNotesEn: String(src.releaseNotesEn || src.release_notes_en || src.releaseNotes || src.release_notes || '').trim(),
      releaseNotesUr: String(src.releaseNotesUr || src.release_notes_ur || '').trim(),
      forceUpdate: Boolean(src.forceUpdate === true || src.forceUpdate === 1 || src.force_update === true || src.force_update === 1),
      updatedAt: src.updatedAt || src.updated_at || null
    };
  }

  function getCurrentAndroidCode() {
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.getAppVersionCode === 'function') {
        var c = Number(global.AndroidBridge.getAppVersionCode());
        if (isFinite(c) && c > 0) return c;
      }
    } catch (_) {}
    return (global.AE && Number(global.AE.BUILD)) || 2;
  }

  function getCurrentAndroidVersionName() {
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.getAppVersionName === 'function') {
        var vn = String(global.AndroidBridge.getAppVersionName() || '').trim();
        if (vn) return vn;
      }
    } catch (_) {}
    return (global.AE && global.AE.VERSION) || '1.1.0';
  }

  function isUpdateRequired(release) {
    var rel = normalizeAppRelease(release);
    if (!rel) return false;
    if (isAndroidWebView()) {
      var curCode = getCurrentAndroidCode();
      if (curCode < Number(rel.minAndroidCode || 1)) return true;
      if (rel.forceUpdate && curCode < Number(rel.latestAndroidCode || 1)) return true;
      return false;
    }
    var curVer = (global.AE && global.AE.VERSION) || '1.1.0';
    var curBuild = (global.AE && Number(global.AE.BUILD)) || 2;
    if (compareSemver(curVer, rel.minWebVersion || '1.0.0') < 0) return true;
    if (curBuild < Number(rel.minWebBuild || 1)) return true;
    if (rel.forceUpdate && (
      compareSemver(curVer, rel.latestWebVersion || '1.0.0') < 0 ||
      curBuild < Number(rel.latestWebBuild || 1)
    )) {
      return true;
    }
    return false;
  }

  function buildCacheBustedReloadUrl() {
    var ts = String(Date.now());
    try {
      var u = new URL(global.location.href);
      u.searchParams.set('_ae_upd', ts);
      return u.toString();
    } catch (_) {
      var base = String((global.location && global.location.pathname) || '/');
      return base + '?_ae_upd=' + ts + ((global.location && global.location.hash) || '');
    }
  }

  function performWebPwaUpdate() {
    var swTask = Promise.resolve();
    if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
      swTask = new Promise(function (resolve) {
        var settled = false;
        function done() {
          if (!settled) { settled = true; resolve(); }
        }
        try {
          navigator.serviceWorker.addEventListener('controllerchange', done, { once: true });
        } catch (_) {}
        if (typeof navigator.serviceWorker.getRegistration === 'function') {
          navigator.serviceWorker.getRegistration().then(function (reg) {
            if (!reg) { done(); return; }
            var nudge = function () {
              try {
                if (reg.waiting && typeof reg.waiting.postMessage === 'function') {
                  reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                }
              } catch (_) {}
            };
            nudge();
            if (typeof reg.update === 'function') {
              return reg.update().then(function () {
                nudge();
                if (!reg.waiting && !reg.installing) done();
              }).catch(done);
            }
            done();
          }).catch(done);
        } else {
          done();
        }
      });
    }

    var timeout = new Promise(function (resolve) { setTimeout(resolve, 2500); });
    return Promise.race([swTask, timeout]).then(function () {
      global.location.replace(buildCacheBustedReloadUrl());
    });
  }

  function isTrustedUpdateDownloadUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      var u = new URL(url.trim());
      if (u.protocol !== 'https:') return false;
      var host = u.hostname.toLowerCase();
      if (host === 'al-ehsan-live.pages.dev' || host === 'play.google.com' || host === 'github.com' || host === 'objects.githubusercontent.com') {
        return true;
      }
      if (global.location && global.location.hostname && host === global.location.hostname.toLowerCase()) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function detachUpdateGateTrap() {
    if (updateGateTrapHandler) {
      document.removeEventListener('keydown', updateGateTrapHandler, true);
      updateGateTrapHandler = null;
    }
    if (updateGateOpenerEl && document.contains(updateGateOpenerEl) && typeof updateGateOpenerEl.focus === 'function') {
      try { updateGateOpenerEl.focus({ preventScroll: true }); } catch (_) {}
    }
    updateGateOpenerEl = null;
  }

  function renderUpdateGate(release) {
    var rel = normalizeAppRelease(release);
    if (!rel) return;
    updateGateActive = true;
    activeAppRelease = rel;

    lockAppShell(true);
    var loginGate = document.getElementById('ae-auth-gate');
    if (loginGate) loginGate.hidden = true;
    var onboardGate = document.getElementById('ae-onboarding-gate');
    if (onboardGate) onboardGate.hidden = true;
    if (global.AE && typeof global.AE.closeSplash === 'function') {
      try { global.AE.closeSplash(); } catch (_) {}
    }

    var gate = ensureGateElement(
      'ae-update-gate',
      'ae-auth-gate',
      t('Mandatory App Update Required', 'لازمی ایپ اپ ڈیٹ درکار ہے')
    );
    gate.style.zIndex = '10050';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');

    var uCls = urCls();
    var isAndroid = isAndroidWebView();
    var curVerLabel = '';
    var latestVerLabel = '';
    if (isAndroid) {
      var curAndName = getCurrentAndroidVersionName();
      var curAndCode = getCurrentAndroidCode();
      var latAndName = rel.latestAndroidVersion || rel.latestWebVersion || curAndName;
      var latAndCode = rel.latestAndroidCode || curAndCode;
      curVerLabel = (curAndName === latAndName)
        ? ('v' + curAndName + ' (Build ' + curAndCode + ')')
        : ('v' + curAndName);
      latestVerLabel = (curAndName === latAndName)
        ? ('v' + latAndName + ' (Build ' + latAndCode + ')')
        : ('v' + latAndName);
    } else {
      var curWebVer = (global.AE && global.AE.VERSION) || '1.1.0';
      var curWebBuild = (global.AE && Number(global.AE.BUILD)) || 2;
      var latWebVer = rel.latestWebVersion || curWebVer;
      var latWebBuild = rel.latestWebBuild || curWebBuild;
      curVerLabel = (curWebVer === latWebVer)
        ? ('v' + curWebVer + ' (Build ' + curWebBuild + ')')
        : ('v' + curWebVer);
      latestVerLabel = (curWebVer === latWebVer)
        ? ('v' + latWebVer + ' (Build ' + latWebBuild + ')')
        : ('v' + latWebVer);
    }

    var notesText = isUr()
      ? (rel.releaseNotesUr || rel.releaseNotesEn)
      : (rel.releaseNotesEn || rel.releaseNotesUr);
    var notesHtml = notesText
      ? ('<div style="background:var(--surface-alt);border:1px solid var(--border);border-radius:14px;padding:14px 16px;text-align:start;">' +
          '<div class="' + uCls.trim() + '" style="font-size:0.84rem;font-weight:700;color:var(--accent);margin-bottom:6px;">' +
            esc(t("What's New in This Update", 'اس اپ ڈیٹ میں نیا کیا ہے')) +
          '</div>' +
          '<div class="' + uCls.trim() + '" style="font-size:0.9rem;line-height:1.6;color:var(--text);white-space:pre-line;overflow-wrap:anywhere;">' +
            esc(notesText) +
          '</div>' +
        '</div>')
      : '';

    var ctaIcon = isAndroid ? iconSvg('download', 20) : iconSvg('refresh', 20);
    var ctaLabel = isAndroid
      ? t('Download & Install Update', 'اپ ڈیٹ ڈاؤن لوڈ اور انسٹال کریں')
      : (updateInProgress
          ? t('Updating Al-Ehsan...', 'الاحسان اپ ڈیٹ ہو رہا ہے...')
          : t('Update Now', 'ابھی اپ ڈیٹ کریں'));

    gate.innerHTML =
      '<div class="ae-auth-shell">' +
        renderGateToolbarHtml('ae-update') +
        '<div class="ae-auth-card">' +
          '<div class="ae-auth-brand">' +
            '<div class="ae-auth-logo-wrap">' +
              '<img class="ae-auth-logo" src="icons/icon-192.png" alt="Al-Ehsan" width="62" height="62">' +
            '</div>' +
            '<h1 class="ae-auth-title' + uCls + '">' +
              esc(t('Mandatory App Update Required', 'لازمی ایپ اپ ڈیٹ درکار ہے')) +
            '</h1>' +
            '<div style="display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:var(--accent-soft);border:1.5px solid var(--accent);color:var(--text);font-size:0.88rem;font-weight:700;">' +
              iconSvg('system_update', 18) +
              '<bdi dir="ltr">' + esc(curVerLabel) + ' &rarr; ' + esc(latestVerLabel) + '</bdi>' +
            '</div>' +
          '</div>' +
          '<p class="ae-auth-subtitle' + uCls + '">' +
            esc(t(
              'A critical new version of Al-Ehsan is available. Please update now to continue using the app safely.',
              'الاحسان کا اہم نیا ورژن دستیاب ہے۔ ایپ کو محفوظ طریقے سے جاری رکھنے کے لیے براہِ کرم ابھی اپ ڈیٹ کریں۔'
            )) +
          '</p>' +
          notesHtml +
          '<div id="ae-update-status" class="ae-auth-alert is-info' + uCls + '"' + (updateInProgress ? ' role="status"' : ' hidden') + '>' +
            (updateInProgress ? esc(t('Updating Al-Ehsan...', 'الاحسان اپ ڈیٹ ہو رہا ہے...')) : '') +
          '</div>' +
          '<button type="button" id="ae-update-now-btn" class="ae-btn ae-btn-emerald ae-onboard-submit-btn' + uCls + '"' + (updateInProgress ? ' disabled' : '') + '>' +
            ctaIcon +
            '<span>' + esc(ctaLabel) + '</span>' +
          '</button>' +
          renderJamiaCopyrightHtml() +
        '</div>' +
      '</div>';

    gate.hidden = false;
    if (!updateGateOpenerEl && typeof HTMLElement !== 'undefined' && document.activeElement instanceof HTMLElement && !gate.contains(document.activeElement)) {
      updateGateOpenerEl = document.activeElement;
    }
    if (!updateGateTrapHandler) {
      updateGateTrapHandler = function (e) {
        if (!updateGateActive || gate.hidden || e.key !== 'Tab') return;
        var focusables = Array.prototype.slice.call(
          gate.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
        ).filter(function (el) { return !el.hidden && el.offsetParent !== null; });
        if (!focusables.length) { e.preventDefault(); return; }
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !gate.contains(document.activeElement)) {
            e.preventDefault();
            try { last.focus(); } catch (_) {}
          }
        } else if (document.activeElement === last || !gate.contains(document.activeElement)) {
          e.preventDefault();
          try { first.focus(); } catch (_) {}
        }
      };
      document.addEventListener('keydown', updateGateTrapHandler, true);
    }
    bindGateToolbarEvents(gate, 'ae-update', function () {
      if (activeAppRelease) renderUpdateGate(activeAppRelease);
    });

    var ctaBtn = document.getElementById('ae-update-now-btn');
    var statusEl = document.getElementById('ae-update-status');
    if (ctaBtn) {
      if (!gate.contains(document.activeElement)) {
        try { ctaBtn.focus({ preventScroll: true }); } catch (_) {}
      }
      ctaBtn.addEventListener('click', function () {
        if (isAndroid) {
          var rawUrl = rel.androidDownloadUrl;
          var targetUrl = rawUrl ? (/^https?:\/\//i.test(rawUrl) ? rawUrl : resolveApiUrl(rawUrl)) : '';
          if (!targetUrl || !isTrustedUpdateDownloadUrl(targetUrl)) {
            if (statusEl) {
              statusEl.className = 'ae-auth-alert is-warn' + uCls;
              statusEl.textContent = t(
                'Update download link is not configured yet. Please contact the administrator.',
                'اپ ڈیٹ ڈاؤن لوڈ لنک ابھی ترتیب نہیں دیا گیا۔ براہِ کرم منتظم سے رابطہ کریں۔'
              );
              statusEl.hidden = false;
            }
            return;
          }
          if (statusEl) {
            statusEl.className = 'ae-auth-alert is-info' + uCls;
            statusEl.textContent = t(
              'Opening update download...',
              'اپ ڈیٹ ڈاؤن لوڈ کھولا جا رہا ہے...'
            );
            statusEl.hidden = false;
          }
          try {
            if (global.AndroidBridge && typeof global.AndroidBridge.openUpdateUrl === 'function') {
              global.AndroidBridge.openUpdateUrl(targetUrl);
              return;
            }
          } catch (_) {}
          try {
            var opened = global.open(targetUrl, '_blank', 'noopener,noreferrer');
            if (!opened) global.location.assign(targetUrl);
          } catch (_) {
            try { global.location.assign(targetUrl); } catch (__) {}
          }
          return;
        }

        if (updateInProgress) return;
        updateInProgress = true;
        ctaBtn.disabled = true;
        ctaBtn.innerHTML =
          '<span class="ae-selfie-spinner" style="width:20px;height:20px;border-width:2.5px;" aria-hidden="true"></span>' +
          '<span>' + esc(t('Updating Al-Ehsan...', 'الاحسان اپ ڈیٹ ہو رہا ہے...')) + '</span>';
        if (statusEl) {
          statusEl.className = 'ae-auth-alert is-info' + uCls;
          statusEl.textContent = t(
            'Clearing old cache and loading the latest version of Al-Ehsan...',
            'پرانا کیش صاف کر کے الاحسان کا نیا ورژن لوڈ کیا جا رہا ہے...'
          );
          statusEl.hidden = false;
        }
        performWebPwaUpdate();
      });
    }
  }

  function evaluateAppRelease(rawRelease) {
    var rel = normalizeAppRelease(rawRelease);
    if (!rel) {
      return { ok: false, updateRequired: false, release: null };
    }
    if (isUpdateRequired(rel)) {
      renderUpdateGate(rel);
      return { ok: true, updateRequired: true, release: rel };
    }
    if (updateGateActive) {
      updateGateActive = false;
      activeAppRelease = null;
      var updGate = document.getElementById('ae-update-gate');
      if (updGate) updGate.hidden = true;
      detachUpdateGateTrap();
      applyAuthViewState();
    }
    return { ok: true, updateRequired: false, release: rel };
  }

  function checkAppUpdate(releaseOverride) {
    if (releaseOverride && typeof releaseOverride === 'object') {
      return Promise.resolve(evaluateAppRelease(releaseOverride));
    }
    if (isFileProtocol() && !isAndroidWebView()) {
      return Promise.resolve({ ok: false, updateRequired: false, fileProtocol: true });
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return Promise.resolve({ ok: false, updateRequired: false, offline: true });
    }
    if (updateCheckInFlight) {
      return updateCheckInFlight;
    }
    lastUpdateCheckAt = Date.now();
    updateCheckInFlight = apiFetch('/api/app/version', {
      method: 'GET',
      skipLockout: true,
      cache: 'no-store',
      timeoutMs: 5000
    }).then(function (res) {
      updateCheckInFlight = null;
      if (!res || !res.ok || !res.data || res.data.ok === false || typeof res.data.raw === 'string') {
        return { ok: false, updateRequired: false, status: res ? res.status : 0 };
      }
      return evaluateAppRelease(res.data);
    }).catch(function () {
      updateCheckInFlight = null;
      return { ok: false, updateRequired: false, offline: true };
    });
    return updateCheckInFlight;
  }

  function bindSwUpdateDetection() {
    if (swUpdateListenerBound || isAndroidWebView()) return;
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) return;
    swUpdateListenerBound = true;
    try {
      if (typeof navigator.serviceWorker.getRegistration === 'function') {
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (!reg) return;
          if (reg.waiting) {
            checkAppUpdate();
          }
          reg.addEventListener('updatefound', function () {
            var nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', function () {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                checkAppUpdate();
              }
            });
          });
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function applyAuthViewState(notifyExtra) {
    var loginGate = document.getElementById('ae-auth-gate');
    var onboardGate = document.getElementById('ae-onboarding-gate');

    if (updateGateActive && activeAppRelease) {
      if (currentUser) {
        syncAppStateWithUser(currentUser);
        hydrateAndroidAvatarIfNeeded(currentUser);
      }
      lockAppShell(true);
      if (loginGate) { loginGate.hidden = true; loginGate.innerHTML = ''; }
      if (onboardGate) { onboardGate.hidden = true; onboardGate.innerHTML = ''; }
      renderUpdateGate(activeAppRelease);
      updateOfflineBadge();
      updateShellAccountUi();
      notifyAuthChanged(notifyExtra);
      return;
    }

    if (!currentUser) {
      lockAppShell(true);
      if (onboardGate) { onboardGate.hidden = true; onboardGate.innerHTML = ''; }
      renderLoginGate();
      updateOfflineBadge();
      updateShellAccountUi();
      notifyAuthChanged(notifyExtra);
      return;
    }

    syncAppStateWithUser(currentUser);
    hydrateAndroidAvatarIfNeeded(currentUser);

    // Take authenticated users directly into the app without an onboarding wall;
    // Selfie & Government ID remain optional in Profile (required for I'tikaf registration for Male Saalik).
    if (loginGate) { loginGate.hidden = true; loginGate.innerHTML = ''; }
    if (onboardGate) { onboardGate.hidden = true; onboardGate.innerHTML = ''; }
    lockAppShell(false);
    updateOfflineBadge();
    updateShellAccountUi();
    notifyAuthChanged(notifyExtra);
  }

  function fetchAuthConfig() {
    if (isFileProtocol() && !isAndroidWebView()) {
      return Promise.resolve(authConfig);
    }
    return apiFetch('/api/auth/config', { method: 'GET', skipLockout: true, timeoutMs: 5000 })
      .then(function (res) {
        if (res && res.ok && res.data) {
          var cfg = (res.data.config && typeof res.data.config === 'object') ? res.data.config : res.data;
          if (typeof cfg.googleConfigured === 'boolean') {
            authConfig.googleConfigured = cfg.googleConfigured;
          }
          if (typeof cfg.recoveryEnabled === 'boolean') {
            authConfig.recoveryEnabled = cfg.recoveryEnabled;
          }
          var cfgPolicy = (cfg && cfg.onboardingPolicy && typeof cfg.onboardingPolicy === 'object')
            ? cfg.onboardingPolicy
            : ((res.data && res.data.onboardingPolicy && typeof res.data.onboardingPolicy === 'object') ? res.data.onboardingPolicy : null);
          if (cfgPolicy) {
            onboardingPolicy = normalizeOnboardingPolicy(cfgPolicy);
            if (currentUser) writeCachedLease(currentUser, currentAclTree);
          }
          var cfgFeat = (cfg && cfg.featureConfig && typeof cfg.featureConfig === 'object')
            ? cfg.featureConfig
            : ((res.data && res.data.featureConfig && typeof res.data.featureConfig === 'object') ? res.data.featureConfig : null);
          if (cfgFeat && global.AEFeatures && typeof global.AEFeatures.setConfig === 'function') {
            global.AEFeatures.setConfig(cfgFeat, { reason: 'auth_config' });
          }
          var appRel = (cfg && cfg.appRelease && typeof cfg.appRelease === 'object')
            ? cfg.appRelease
            : ((res.data && res.data.appRelease && typeof res.data.appRelease === 'object') ? res.data.appRelease : null);
          if (appRel) {
            checkAppUpdate(appRel);
          }
        }
        return authConfig;
      })
      .catch(function () {
        return authConfig;
      });
  }

  function readAndCleanAuthErrorParam() {
    try {
      if (!global.location || !global.location.search) return '';
      var sp = new URLSearchParams(global.location.search);
      var err = sp.get('auth_error');
      var hadUpd = sp.has('_ae_upd');
      if (!err && !hadUpd) return '';
      if (err) sp.delete('auth_error');
      if (hadUpd) sp.delete('_ae_upd');
      var remaining = sp.toString();
      var cleanUrl = global.location.pathname + (remaining ? ('?' + remaining) : '') + (global.location.hash || '');
      if (global.history && typeof global.history.replaceState === 'function') {
        global.history.replaceState(null, '', cleanUrl);
      }
      return err ? String(err).trim() : '';
    } catch (_) {
      return '';
    }
  }

  function refreshMe() {
    var myEpoch = ++sessionEpoch;

    if (isFileProtocol() && !isAndroidWebView()) {
      var cachedFile = readCachedLease();
      if (cachedFile && cachedFile.user) {
        offlineLeaseActive = true;
        setRuntimeSession(normalizeUser(cachedFile.user, cachedFile), cachedFile.aclTree || null);
        applyAuthViewState();
        return Promise.resolve({ authenticated: true, offlineLease: true, user: currentUser });
      }
      clearRuntimeSession();
      loginGateState = {
        mode: 'login',
        alertKind: 'info',
        alertEn: 'Sign-in is not available when opening a local file directly. Please open Al-Ehsan from its web address.',
        alertUr: 'مقامی فائل پیش نظارہ میں سائن ان API دستیاب نہیں۔ سائن ان کے لیے Cloudflare Pages یا لوکل ڈیو سرور کھولیں۔',
        suspendedReason: '',
        apiUnavailable: true
      };
      applyAuthViewState();
      return Promise.resolve({ authenticated: false, fileProtocol: true });
    }

    return apiFetch('/api/auth/me', { method: 'GET', skipLockout: true, timeoutMs: 5000 }).then(function (res) {
      if (myEpoch !== sessionEpoch) {
        return { authenticated: Boolean(currentUser), stale: true, user: currentUser };
      }
      if (res.ok && res.data && res.data.authenticated !== false && res.data.user) {
        if (res.data.onboardingPolicy && typeof res.data.onboardingPolicy === 'object') {
          onboardingPolicy = normalizeOnboardingPolicy(res.data.onboardingPolicy);
        }
        if (res.data.featureConfig && typeof res.data.featureConfig === 'object' && global.AEFeatures && typeof global.AEFeatures.setConfig === 'function') {
          global.AEFeatures.setConfig(res.data.featureConfig, { reason: 'auth_me' });
        }
        var user = normalizeUser(res.data.user, res.data);
        var aclTree = Array.isArray(res.data.aclTree) ? res.data.aclTree : null;
        offlineLeaseActive = false;
        loginGateState.apiUnavailable = false;
        setRuntimeSession(user, aclTree);
        writeCachedLease(user, aclTree);
        applyAuthViewState();
        return { authenticated: true, user: user };
      }

      if (res.status === 401 || res.status === 403) {
        clearCachedLease();
        clearNativeBearerToken();
        clearRuntimeSession();
        syncAppStateWithUser(null);

        var isSuspended = (
          res.status === 403 &&
          res.data &&
          (res.data.error === 'account_suspended' || res.data.code === 'account_suspended' || res.data.status === 'suspended')
        );

        if (isSuspended) {
          loginGateState = {
            mode: 'suspended',
            alertKind: 'danger',
            alertEn: AUTH_ERROR_MESSAGES.account_suspended.en,
            alertUr: AUTH_ERROR_MESSAGES.account_suspended.ur,
            suspendedReason: String((res.data && (res.data.suspendedReason || res.data.reason)) || '').trim(),
            apiUnavailable: false
          };
        } else {
          loginGateState.mode = 'login';
          loginGateState.suspendedReason = '';
          loginGateState.apiUnavailable = false;
        }

        return fetchAuthConfig().then(function () {
          if (myEpoch !== sessionEpoch) {
            return { authenticated: Boolean(currentUser), stale: true, user: currentUser };
          }
          applyAuthViewState();
          return { authenticated: false, suspended: isSuspended };
        });
      }

      var isBrowserOffline = (typeof navigator !== 'undefined' && navigator.onLine === false);
      var isStaticMissingApi = (
        res.status === 404 ||
        res.status === 405 ||
        (res.ok && res.data && typeof res.data.raw === 'string') ||
        (res.status === 0 && !isBrowserOffline)
      );

      if (isStaticMissingApi) {
        var cachedStatic = (res.status === 0) ? readCachedLease() : null;
        if (cachedStatic && cachedStatic.user) {
          offlineLeaseActive = true;
          setRuntimeSession(normalizeUser(cachedStatic.user, cachedStatic), cachedStatic.aclTree || null);
          applyAuthViewState();
          return { authenticated: true, offlineLease: true, user: currentUser };
        }
        clearRuntimeSession();
        loginGateState = {
          mode: 'login',
          alertKind: 'info',
          alertEn: 'Sign-in is not available on this preview page. Please open Al-Ehsan from its web address.',
          alertUr: 'اس جامد پیش نظارہ لنک پر سائن ان API دستیاب نہیں۔ سائن ان کے لیے Cloudflare Pages یا لوکل ڈیو سرور کھولیں۔',
          suspendedReason: '',
          apiUnavailable: true
        };
        applyAuthViewState();
        return { authenticated: false, staticPreview: true };
      }

      if (res.status === 0 && isBrowserOffline) {
        var cachedOff = readCachedLease();
        if (cachedOff && cachedOff.user) {
          offlineLeaseActive = true;
          setRuntimeSession(normalizeUser(cachedOff.user, cachedOff), cachedOff.aclTree || null);
          applyAuthViewState();
          return { authenticated: true, offlineLease: true, user: currentUser };
        }
        clearRuntimeSession();
        loginGateState = {
          mode: 'offline',
          alertKind: 'warn',
          alertEn: 'No internet connection detected.',
          alertUr: 'انٹرنیٹ کنکشن دستیاب نہیں ہے۔',
          suspendedReason: '',
          apiUnavailable: false
        };
        applyAuthViewState();
        return { authenticated: false, offline: true };
      }

      // Unexpected 5xx: fall back to valid cached lease if available
      var cached5xx = readCachedLease();
      if (cached5xx && cached5xx.user) {
        offlineLeaseActive = true;
        setRuntimeSession(normalizeUser(cached5xx.user, cached5xx), cached5xx.aclTree || null);
        applyAuthViewState();
        return { authenticated: true, offlineLease: true, user: currentUser };
      }

      loginGateState = {
        mode: 'login',
        alertKind: 'warn',
        alertEn: 'Service temporarily unavailable. Please try again in a moment.',
        alertUr: 'سروس عارضی طور پر دستیاب نہیں۔ براہِ کرم تھوڑی دیر بعد کوشش کریں۔',
        suspendedReason: '',
        apiUnavailable: false
      };
      clearRuntimeSession();
      applyAuthViewState();
      return { authenticated: false };
    }).catch(function () {
      if (myEpoch !== sessionEpoch) {
        return { authenticated: Boolean(currentUser), stale: true, user: currentUser };
      }
      // Network error / offline vs static server without API
      var cached = readCachedLease();
      if (cached && cached.user) {
        offlineLeaseActive = true;
        setRuntimeSession(normalizeUser(cached.user, cached), cached.aclTree || null);
        applyAuthViewState();
        return { authenticated: true, offlineLease: true, user: currentUser };
      }
      clearRuntimeSession();
      var trulyOffline = (typeof navigator !== 'undefined' && navigator.onLine === false);
      if (trulyOffline) {
        loginGateState = {
          mode: 'offline',
          alertKind: 'warn',
          alertEn: 'No internet connection detected.',
          alertUr: 'انٹرنیٹ کنکشن دستیاب نہیں ہے۔',
          suspendedReason: '',
          apiUnavailable: false
        };
        applyAuthViewState();
        return { authenticated: false, offline: true };
      }
      loginGateState = {
        mode: 'login',
        alertKind: 'info',
        alertEn: 'Sign-in API is unavailable on this static preview. Open the Cloudflare Pages URL or local dev server.',
        alertUr: 'اس جامد پیش نظارہ لنک پر سائن ان API دستیاب نہیں۔ سائن ان کے لیے Cloudflare Pages یا لوکل ڈیو سرور کھولیں۔',
        suspendedReason: '',
        apiUnavailable: true
      };
      applyAuthViewState();
      return { authenticated: false, staticPreview: true };
    });
  }

  function init() {
    if (initialized) {
      return refreshMe();
    }
    initialized = true;

    // Ensure AlQuran Neo Arabic font loads cleanly even on the English login gate
    try {
      if (document.fonts && typeof document.fonts.load === 'function') {
        document.fonts.load('400 24px "AlQuran Neo v5x1"', 'ا').catch(function () {});
      }
    } catch (_) {}

    // Lock app shell immediately on boot so unauthenticated users never see views
    lockAppShell(true);

    var urlErr = readAndCleanAuthErrorParam();
    if (urlErr) {
      var mapped = AUTH_ERROR_MESSAGES[urlErr] || {
        en: 'Sign-in could not be completed (' + urlErr + '). Please try again.',
        ur: 'سائن ان مکمل نہ ہو سکا۔ براہِ کرم دوبارہ کوشش کریں۔'
      };
      loginGateState.alertKind = (urlErr === 'account_deleted') ? 'success' : 'danger';
      loginGateState.alertEn = mapped.en;
      loginGateState.alertUr = mapped.ur;
    }

    var cachedBoot = readCachedLease();
    loginGateState.mode = cachedBoot ? 'loading' : 'login';
    renderLoginGate();

    if (!onlineListenerBound) {
      onlineListenerBound = true;
      global.addEventListener('online', function () {
        checkAppUpdate();
        if (offlineLeaseActive || !currentUser) {
          refreshMe();
        }
      });
    }

    if (!visibilityListenerBound && typeof document !== 'undefined') {
      visibilityListenerBound = true;
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') {
          if (Date.now() - lastUpdateCheckAt >= UPDATE_VIS_COOLDOWN_MS) {
            checkAppUpdate();
          }
        }
      });
    }

    bindSwUpdateDetection();
    checkAppUpdate();

    return refreshMe();
  }

  function startGoogleLogin() {
    if (isAndroidWebView() && global.AndroidBridge && typeof global.AndroidBridge.openExternalAuthUrl === 'function') {
      var androidUrl = resolveApiUrl('/api/auth/google/start?platform=android');
      try {
        global.AndroidBridge.openExternalAuthUrl(androidUrl);
        return;
      } catch (_) {}
    }
    var returnTo = '/';
    try {
      if (global.location && global.location.pathname && global.location.pathname.charAt(0) === '/') {
        returnTo = global.location.pathname;
      }
    } catch (_) {}
    var webUrl = resolveApiUrl('/api/auth/google/start?platform=web&return_to=' + encodeURIComponent(returnTo));
    global.location.assign(webUrl);
  }

  function logout(allDevices) {
    sessionEpoch++;
    closeAuthChildModals();
    return apiFetch('/api/auth/logout', {
      method: 'POST',
      body: { allDevices: Boolean(allDevices) },
      skipLockout: true
    }).catch(function () {
      return { ok: false };
    }).then(function () {
      clearCachedLease();
      clearNativeBearerToken();
      clearRuntimeSession();
      clearOnboardDraft();
      syncAppStateWithUser(null);
      loginGateState = {
        mode: 'login',
        alertKind: 'success',
        alertEn: allDevices
          ? 'Signed out from all devices successfully.'
          : 'You have been signed out.',
        alertUr: allDevices
          ? 'تمام آلات سے کامیابی سے سائن آؤٹ کر دیا گیا۔'
          : 'آپ سائن آؤٹ ہو چکے ہیں۔',
        suspendedReason: '',
        apiUnavailable: false
      };
      return fetchAuthConfig().then(function () {
        applyAuthViewState();
        return { ok: true };
      });
    });
  }

  var DELETE_ACCOUNT_LS_KEYS = [
    'ae_state_v1',
    'ae_muraqaba_active_timer_v1',
    'ae_wazifa_studio_v1',
    'ae_wazifa_draft_v1',
    'ae_wazifa_checkpoints_v1',
    'ae_wazifa_settings_v1',
    'ae_recent_searches_v1',
    'ae_features_cache_v1',
    'ae_features_cache_v2',
    'ae_admin_fm_guide_collapsed_v1',
    'ae_error_reports_v1',
    'ae_hizbul_bahr_state_v1',
    'ae_our_services_cache_v1',
    'nq_state_v1',
    'ae_diary_fallback_entries_v1',
    'ae_diary_fallback_meta_v1',
    'ae_pin_lock_hash_v1'
  ];

  function wipeAllLocalAccountData() {
    for (var i = 0; i < DELETE_ACCOUNT_LS_KEYS.length; i++) {
      safeLocalRemove(DELETE_ACCOUNT_LS_KEYS[i]);
    }
    try {
      if (global.sessionStorage && typeof global.sessionStorage.clear === 'function') {
        global.sessionStorage.clear();
      }
    } catch (_) {}
    try {
      if (global.AEDiary && typeof global.AEDiary.wipeAll === 'function') {
        Promise.resolve(global.AEDiary.wipeAll()).catch(function () {});
      } else if (global.indexedDB && typeof global.indexedDB.deleteDatabase === 'function') {
        global.indexedDB.deleteDatabase('al_ehsan_diary_db');
      }
    } catch (_) {}
    try {
      if (global.AE && typeof global.AE.resetLocalState === 'function') {
        global.AE.resetLocalState();
      }
    } catch (_) {}
    try {
      if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
        if (navigator.serviceWorker.controller && typeof navigator.serviceWorker.controller.postMessage === 'function') {
          navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_CACHES' });
        }
        if (typeof navigator.serviceWorker.getRegistration === 'function') {
          navigator.serviceWorker.getRegistration().then(function (reg) {
            if (!reg) return;
            var sw = reg.active || reg.waiting;
            if (sw && typeof sw.postMessage === 'function') {
              sw.postMessage({ type: 'CLEAR_CACHES' });
            }
          }).catch(function () {});
        }
      }
    } catch (_) {}
  }

  function deleteAccount(confirmEmail) {
    var typed = String(confirmEmail || '').trim().toLowerCase();
    var expected = currentUser ? String(currentUser.email || '').trim().toLowerCase() : '';
    if (!expected || typed !== expected) {
      return Promise.resolve({
        ok: false,
        error: 'email_mismatch',
        message: t('Please type your exact Gmail address to confirm deletion.', 'حذف کرنے کی تصدیق کے لیے اپنا درست جی میل ایڈریس لکھیں۔')
      });
    }
    return apiFetch('/api/profile', {
      method: 'DELETE',
      body: { confirmEmail: typed },
      skipLockout: true
    }).then(function (res) {
      if (!res.ok) {
        var delErrMsg = (res.error === 'last_super_admin_protected')
          ? t('Cannot delete the last active Super Admin account. Assign another Super Admin first.', 'آخری فعال سپر ایڈمن اکاؤنٹ حذف نہیں کیا جا سکتا۔ پہلے کسی اور کو سپر ایڈمن مقرر کریں۔')
          : ((res.data && res.data.message) || t('Could not delete account. Please try again.', 'اکاؤنٹ حذف نہ ہو سکا۔ دوبارہ کوشش کریں۔'));
        return {
          ok: false,
          error: res.error || 'delete_failed',
          message: delErrMsg
        };
      }
      sessionEpoch++;
      closeAuthChildModals();
      clearCachedLease();
      clearNativeBearerToken();
      clearRuntimeSession();
      clearOnboardDraft();
      syncAppStateWithUser(null);
      wipeAllLocalAccountData();
      loginGateState = {
        mode: 'login',
        alertKind: 'success',
        alertEn: AUTH_ERROR_MESSAGES.account_deleted.en,
        alertUr: AUTH_ERROR_MESSAGES.account_deleted.ur,
        suspendedReason: '',
        apiUnavailable: false
      };
      return fetchAuthConfig().then(function () {
        applyAuthViewState();
        return { ok: true };
      });
    });
  }

  function openSelfieCapture(onDone) {
    if (isFemaleSaalik(currentUser)) {
      toast(t(
        'Live selfie is not required for Female Saalik accounts.',
        'خاتون سالکہ کے اکاؤنٹ کے لیے لائیو سیلفی درکار نہیں۔'
      ));
      return;
    }
    if (!global.AESelfie || typeof global.AESelfie.openSelfieModal !== 'function') {
      if (global.AE && typeof global.AE.loadScriptTag === 'function') {
        global.AE.loadScriptTag('js/al_ehsan_selfie.js').then(function () {
          if (global.AESelfie && typeof global.AESelfie.openSelfieModal === 'function') {
            openSelfieCapture(onDone);
          } else {
            toast(t('Live selfie camera module is not loaded.', 'لائیو سیلفی کیمرہ ماڈیول دستیاب نہیں۔'));
          }
        }).catch(function () {
          toast(t('Live selfie camera module is not loaded.', 'لائیو سیلفی کیمرہ ماڈیول دستیاب نہیں۔'));
        });
        return;
      }
      toast(t('Live selfie camera module is not loaded.', 'لائیو سیلفی کیمرہ ماڈیول دستیاب نہیں۔'));
      return;
    }
    global.AESelfie.openSelfieModal({
      onCaptured: function (capture) {
        var meta = (capture && capture.meta) || {};
        return apiFetch('/api/profile/selfie', {
          method: 'POST',
          body: {
            captureMode: 'live_selfie',
            imageDataUrl: capture.dataUrl,
            faceVerification: {
              faceCount: meta.faceCount || 1,
              score: typeof meta.score === 'number' ? meta.score : 0.9,
              landmarksValid: meta.landmarksValid !== false,
              anatomyValid: meta.anatomyValid !== false,
              livenessFrames: typeof meta.livenessFrames === 'number' ? meta.livenessFrames : 4,
              capturedAt: meta.capturedAt || Date.now(),
              width: capture.width || 256,
              height: capture.height || 256
            }
          }
        }).then(function (res) {
          if (!res.ok) {
            var msg = (res.data && (res.data.message || res.data.error)) ||
              t('Could not upload verified selfie. Please try again.', 'تصدیق شدہ سیلفی اپ لوڈ نہ ہو سکی۔ دوبارہ کوشش کریں۔');
            throw new Error(msg);
          }
          localSelfiePreviewUrl = capture.dataUrl;
          if (res.data && res.data.user) {
            var updated = normalizeUser(res.data.user, res.data);
            setRuntimeSession(updated, null);
            writeCachedLease(updated, currentAclTree);
          } else if (currentUser) {
            currentUser.avatarVerified = true;
            if (res.data && res.data.avatarUrl) {
              currentUser.avatarUrl = res.data.avatarUrl;
            }
            writeCachedLease(currentUser, currentAclTree);
          }
          var onboardEl = document.getElementById('ae-onboarding-gate');
          var wasOnboarding = Boolean(onboardEl && !onboardEl.hidden);
          if (wasOnboarding && isOnboardingComplete(currentUser)) {
            applyAuthViewState();
          } else {
            updateShellAccountUi();
            notifyAuthChanged();
          }
          toast(t('Verified live selfie saved!', 'تصدیق شدہ لائیو سیلفی محفوظ ہو گئی!'));
          if (typeof onDone === 'function') {
            try { onDone(currentUser); } catch (_) {}
          }
        });
      }
    });
  }

  function openGovIdUpload(onDone) {
    if (isFemaleSaalik(currentUser)) {
      toast(t(
        'Government ID is not required for Female Saalik accounts.',
        'خاتون سالکہ کے اکاؤنٹ کے لیے سرکاری شناختی کارڈ درکار نہیں۔'
      ));
      return;
    }
    if (!global.AEGovId || typeof global.AEGovId.openGovIdModal !== 'function') {
      if (global.AE && typeof global.AE.loadScriptTag === 'function') {
        global.AE.loadScriptTag('js/al_ehsan_govid.js').then(function () {
          if (global.AEGovId && typeof global.AEGovId.openGovIdModal === 'function') {
            openGovIdUpload(onDone);
          } else {
            toast(t('Government ID capture module is not loaded.', 'حکومتی شناختی کارڈ ماڈیول دستیاب نہیں۔'));
          }
        }).catch(function () {
          toast(t('Government ID capture module is not loaded.', 'حکومتی شناختی کارڈ ماڈیول دستیاب نہیں۔'));
        });
        return;
      }
      toast(t('Government ID capture module is not loaded.', 'حکومتی شناختی کارڈ ماڈیول دستیاب نہیں۔'));
      return;
    }
    global.AEGovId.openGovIdModal({
      initialIdType: (currentUser && currentUser.govIdType) || 'aadhaar',
      onCompleted: function (result) {
        var res = result && typeof result === 'object' ? result : {};
        if (res.user) {
          var updated = normalizeUser(res.user, res);
          setRuntimeSession(updated, null);
          writeCachedLease(updated, currentAclTree);
        } else if (currentUser) {
          currentUser.govIdUploaded = true;
          currentUser.govIdStatus = (res.govId && res.govId.status) || 'pending';
          if (res.govId && res.govId.idType) currentUser.govIdType = res.govId.idType;
          if (res.govId && res.govId.last4) currentUser.govIdLast4 = res.govId.last4;
          currentUser.govIdRejectReason = '';
          writeCachedLease(currentUser, currentAclTree);
        }
        var onboardEl = document.getElementById('ae-onboarding-gate');
        var wasOnboarding = Boolean(onboardEl && !onboardEl.hidden);
        if (wasOnboarding && isOnboardingComplete(currentUser)) {
          applyAuthViewState();
        } else {
          updateShellAccountUi();
          notifyAuthChanged();
        }
        toast(t('Clear Government ID uploaded!', 'واضح حکومتی شناختی کارڈ اپ لوڈ ہو گیا!'));
        if (typeof onDone === 'function') {
          try {
            onDone({
              user: currentUser,
              govId: res.govId || null,
              extracted: res.extracted || null
            });
          } catch (_) {}
        }
      }
    });
  }

  function saveProfileAddress(payload) {
    var vals = payload && typeof payload === 'object' ? payload : {};
    var check = validateAddressValues(vals);
    if (!check.ok) {
      return Promise.resolve({
        ok: false,
        error: 'validation_error',
        field: check.field,
        message: t(check.messageEn, check.messageUr)
      });
    }
    var displayName = String(vals.displayName || vals.fullName || '').trim();
    var gender = normalizeGender(vals.gender);
    var isFemale = gender === 'female';
    var countryCode = String(vals.countryCode || '').trim().toUpperCase();
    var countryName = String(vals.countryName || vals.country || '').trim();
    if (!countryName && countryCode && global.MQCities && global.MQCities.CC && global.MQCities.CC[countryCode]) {
      countryName = global.MQCities.CC[countryCode][0] || '';
    }
    var rawItk = parseInt(vals.itekaafCount, 10);
    var itekaafCount = (isFinite(rawItk) && rawItk >= 0) ? Math.min(99, rawItk) : 0;

    var reqBody = {
      gender: gender,
      displayName: displayName,
      fullName: displayName,
      fatherHusbandName: String(vals.fatherHusbandName || '').trim(),
      dob: isFemale ? '' : String(vals.dob || '').trim(),
      addressLine1: isFemale ? '' : String(vals.addressLine1 || '').trim(),
      addressLine2: String(vals.addressLine2 || '').trim(),
      city: String(vals.city || '').trim(),
      state: String(vals.state || '').trim(),
      postalCode: String(vals.postalCode || '').trim(),
      countryCode: countryCode,
      countryName: countryName,
      country: countryName,
      phone: isFemale ? '' : String(vals.phone || '').trim(),
      whatsappNumber: isFemale ? '' : String(vals.whatsappNumber || '').trim(),
      contactEmail: isFemale ? '' : String(vals.contactEmail || '').trim().toLowerCase(),
      profession: String(vals.profession || '').trim(),
      deeniAcademics: String(vals.deeniAcademics || '').trim(),
      baithWhen: String(vals.baithWhen || '').trim(),
      shaikName: String(vals.shaikName || '').trim(),
      itekaafCount: itekaafCount,
      sabaqLevel: normalizeSabaqLevel(vals.sabaqLevel),
      rabtaMessageRecency: normalizeRabtaRecency(vals.rabtaMessageRecency),
      rabtaMulaakhatRecency: normalizeRabtaRecency(vals.rabtaMulaakhatRecency)
    };

    return apiFetch('/api/profile', {
      method: 'PUT',
      body: reqBody
    }).then(function (res) {
      if (res.data && res.data.onboardingPolicy && typeof res.data.onboardingPolicy === 'object') {
        onboardingPolicy = normalizeOnboardingPolicy(res.data.onboardingPolicy);
      }
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          error: res.error || 'save_failed',
          message: (res.data && (res.data.message || res.data.error)) || t('Could not save profile.', 'پروفائل محفوظ نہ ہو سکا۔')
        };
      }
      if (res.data && res.data.user) {
        var updated = normalizeUser(res.data.user, res.data);
        setRuntimeSession(updated, null);
        writeCachedLease(updated, currentAclTree);
      } else if (currentUser) {
        Object.assign(currentUser, reqBody, { profileCompleted: true });
        writeCachedLease(currentUser, currentAclTree);
      }
      applyAuthViewState();
      return { ok: true, user: currentUser };
    });
  }

  function getUserInitials(user) {
    var src = (user && (user.displayName || user.email)) || 'AE';
    var parts = String(src).trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return String(src).slice(0, 2).toUpperCase();
  }

  function updateShellAccountUi() {
    var actions = document.querySelector('#ae-topbar .ae-topbar-actions');
    if (actions) {
      var btn = document.getElementById('ae-btn-account');
      if (!currentUser) {
        if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
      } else {
        if (!btn) {
          btn = document.createElement('button');
          btn.id = 'ae-btn-account';
          btn.type = 'button';
          btn.className = 'ae-topbar-avatar-btn';
          btn.addEventListener('click', function () {
            if (global.AE && typeof global.AE.navigate === 'function') {
              global.AE.navigate('profile');
            }
          });
          actions.appendChild(btn);
        }
        var label = t('Account Profile', 'اکاؤنٹ پروفائل') + (currentUser.displayName ? (' - ' + currentUser.displayName) : '');
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);

        function initialsSvg(txt) {
          var safeTxt = String(txt || 'AE').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'AE';
          var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><text x="18" y="23" text-anchor="middle" fill="#704904" font-size="14" font-weight="700" font-family="system-ui,sans-serif">' + safeTxt + '</text></svg>';
          return '<img class="ae-topbar-avatar-img" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '" alt="" width="34" height="34" aria-hidden="true">';
        }
        var curGender = normalizeGender(currentUser.gender);
        var rawAvatar = (!isFemaleSaalik(currentUser))
          ? ((currentUser.photoUploaded && currentUser.photoUrl) ? currentUser.photoUrl : (currentUser.avatarVerified ? currentUser.avatarUrl : ''))
          : '';
        var avatarSrc = rawAvatar ? resolveAvatarUrl(rawAvatar) : '';
        var fallbackRing = curGender === 'female'
          ? iconSvg('hijab', 22)
          : (curGender === 'male' ? iconSvg('pagadi', 22) : initialsSvg(getUserInitials(currentUser)));
        var innerRing = avatarSrc
          ? '<img class="ae-topbar-avatar-img" src="' + esc(avatarSrc) + '" alt="" width="36" height="36" aria-hidden="true">'
          : fallbackRing;

        var adminDot = hasAdminAccess()
          ? '<span class="ae-topbar-admin-dot" title="' + esc(t('Admin Access', 'ایڈمن رسائی')) + '" aria-hidden="true"><svg viewBox="0 0 16 16" width="9" height="9" fill="currentColor" aria-hidden="true" style="display:block;"><path d="M8 1.2l2.1 4.2 4.7.7-3.4 3.3.8 4.6L8 11.8 3.8 14l.8-4.6-3.4-3.3 4.7-.7L8 1.2z"/></svg></span>'
          : '';

        btn.innerHTML =
          '<span class="ae-topbar-avatar-ring">' + innerRing + '</span>' +
          adminDot;

        var imgEl = btn.querySelector('.ae-topbar-avatar-img');
        if (imgEl) {
          imgEl.addEventListener('error', function () {
            var ring = btn.querySelector('.ae-topbar-avatar-ring');
            if (ring) ring.innerHTML = initialsSvg(getUserInitials(currentUser));
          }, { once: true });
        }
      }
    }

    if (global.AE && typeof global.AE.renderDesktopRail === 'function') {
      try { global.AE.renderDesktopRail(); } catch (_) {}
    }
  }

  function isAuthenticated() {
    return Boolean(currentUser && currentUser.status !== 'suspended');
  }

  function isSuperAdmin() {
    return Boolean(currentUser && (currentUser.isSuperAdmin || currentPermMap[ACL_ROOT_ID] || currentPermMap['*']));
  }

  function hasAdminAccess() {
    if (!isAuthenticated()) return false;
    return Boolean(isSuperAdmin() || currentUser.hasAdminAccess || currentPermMap['AlEhsan::dashboard']);
  }

  function hasPermission(resourceId) {
    if (!isAuthenticated() || !resourceId) return false;
    if (isSuperAdmin()) return true;
    return Boolean(currentPermMap[String(resourceId)]);
  }

  function getUser() {
    return currentUser;
  }

  function getAclTree() {
    return currentAclTree;
  }

  // Android Custom Tab / Deep Link callback: exchanges one-time auth code for native bearer token
  global.handleAndroidAuthCallback = function (code) {
    var cleanCode = String(code || '').trim();
    if (!cleanCode) return Promise.resolve({ ok: false, error: 'missing_code' });
    var myEpoch = ++sessionEpoch;
    loginGateState.mode = 'loading';
    loginGateState.alertEn = '';
    loginGateState.alertUr = '';
    loginGateState.apiUnavailable = false;
    renderLoginGate();

    return apiFetch('/api/auth/exchange', {
      method: 'POST',
      body: { code: cleanCode },
      skipLockout: true
    }).then(function (res) {
      if (myEpoch !== sessionEpoch) return { ok: false, stale: true };
      if (!res.ok || !res.data) {
        loginGateState = {
          mode: 'login',
          alertKind: 'danger',
          alertEn: AUTH_ERROR_MESSAGES.oauth_failed.en,
          alertUr: AUTH_ERROR_MESSAGES.oauth_failed.ur,
          suspendedReason: '',
          apiUnavailable: false
        };
        applyAuthViewState();
        return { ok: false, error: res.error || 'exchange_failed' };
      }
      if (res.data.onboardingPolicy && typeof res.data.onboardingPolicy === 'object') {
        onboardingPolicy = normalizeOnboardingPolicy(res.data.onboardingPolicy);
      }
      var token = res.data.token || res.data.sessionToken || '';
      if (token) {
        setNativeBearerToken(token);
      }
      if (res.data.user) {
        var user = normalizeUser(res.data.user, res.data);
        var aclTree = Array.isArray(res.data.aclTree) ? res.data.aclTree : null;
        offlineLeaseActive = false;
        setRuntimeSession(user, aclTree);
        writeCachedLease(user, aclTree);
        applyAuthViewState();
        return { ok: true, user: user };
      }
      return refreshMe();
    }).catch(function () {
      if (myEpoch !== sessionEpoch) return { ok: false, stale: true };
      loginGateState = {
        mode: 'login',
        alertKind: 'danger',
        alertEn: AUTH_ERROR_MESSAGES.oauth_failed.en,
        alertUr: AUTH_ERROR_MESSAGES.oauth_failed.ur,
        suspendedReason: '',
        apiUnavailable: false
      };
      applyAuthViewState();
      return { ok: false, error: 'network_error' };
    });
  };

  global.AEAuth = {
    init: init,
    refreshMe: refreshMe,
    getUser: getUser,
    isAuthenticated: isAuthenticated,
    isSuperAdmin: isSuperAdmin,
    hasAdminAccess: hasAdminAccess,
    hasPermission: hasPermission,
    getAclTree: getAclTree,
    getOnboardingPolicy: getOnboardingPolicy,
    setOnboardingPolicy: setOnboardingPolicy,
    normalizeGender: normalizeGender,
    isFemaleSaalik: isFemaleSaalik,
    isSelfieEnabled: isSelfieEnabled,
    isGovIdEnabled: isGovIdEnabled,
    isSelfieAvailableForUser: isSelfieAvailableForUser,
    isGovIdAvailableForUser: isGovIdAvailableForUser,
    isSelfieRequiredForUser: isSelfieRequiredForUser,
    isGovIdRequiredForUser: isGovIdRequiredForUser,
    startGoogleLogin: startGoogleLogin,
    logout: logout,
    deleteAccount: deleteAccount,
    openSelfieCapture: openSelfieCapture,
    openGovIdUpload: openGovIdUpload,
    icon: iconSvg,
    saveProfileAddress: saveProfileAddress,
    renderAddressFormFields: renderAddressFormFields,
    bindAddressFormEnhancements: bindAddressFormEnhancements,
    readAddressFormValues: readAddressFormValues,
    validateAddressValues: validateAddressValues,
    updateShellAccountUi: updateShellAccountUi,
    syncGateTheme: syncGateTheme,
    syncGateLang: syncGateLang,
    syncGateAppearance: syncGateAppearance,
    apiFetch: apiFetch,
    resolveAvatarUrl: resolveAvatarUrl,
    getApiBase: getApiBase,
    checkAppUpdate: checkAppUpdate,
    isUpdateRequired: isUpdateRequired,
    compareSemver: compareSemver,
    isOfflineLease: function () { return offlineLeaseActive; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
