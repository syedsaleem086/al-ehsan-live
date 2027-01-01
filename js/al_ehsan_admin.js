/*!
 * Al-Ehsan Islamic Sanctuary - Role-Based Admin Panel
 * Registers view: 'admin'
 * Exposes global: window.AEAdmin
 * Zero-build Vanilla JS IIFE, zero external dependencies, 3-theme & Senior Mode ready.
 */
(function (global) {
  'use strict';

  var AE = global.AE;
  if (!AE || typeof AE.registerView !== 'function') return;

  // =========================================================================
  // 1. FALLBACK CANONICAL ACL TREE (MIRRORS functions/_lib/acl.js)
  // =========================================================================
  var DEFAULT_ACL_TREE = [
    {
      id: 'AlEhsan::dashboard',
      title: 'Admin Dashboard & Overview',
      titleUr: 'ایڈمن ڈیش بورڈ',
      description: 'Access the Al-Ehsan admin panel and platform overview metrics.',
      descriptionUr: 'ایڈمن پینل اور پلیٹ فارم کے اعداد و شمار دیکھیں۔',
      children: []
    },
    {
      id: 'AlEhsan::users',
      title: 'Users & Profiles',
      titleUr: 'صارفین و پروفائلز',
      description: 'Manage registered members, profiles, verified selfies, and account status.',
      descriptionUr: 'رجسٹرڈ اراکین، پروفائلز، تصدیق شدہ سیلفیز اور اکاؤنٹ اسٹیٹس کا انتظام۔',
      children: [
        {
          id: 'AlEhsan::users_view',
          title: 'View Users & Profiles',
          titleUr: 'صارفین و پروفائلز دیکھیں',
          description: 'View user directory, addresses, and verified profile photos.',
          descriptionUr: 'صارفین کی فہرست، پتے اور تصدیق شدہ تصاویر دیکھیں۔',
          children: []
        },
        {
          id: 'AlEhsan::users_edit',
          title: 'Edit User Profiles',
          titleUr: 'صارف پروفائلز ترمیم کریں',
          description: 'Edit member profile details and verification metadata.',
          descriptionUr: 'رکن کے پروفائل کی تفصیلات اور سیلفی تصدیق میں ترمیم کریں۔',
          children: []
        },
        {
          id: 'AlEhsan::users_gov_id_view',
          title: 'View & Review Government IDs',
          titleUr: 'سرکاری شناختی کارڈ دیکھیں و جائزہ لیں',
          description: 'View member Government ID documents and perform verification reviews.',
          descriptionUr: 'اراکین کے سرکاری شناختی کارڈ دیکھیں اور تصدیق کا جائزہ لیں۔',
          children: []
        },
        {
          id: 'AlEhsan::users_suspend',
          title: 'Suspend / Unsuspend Users',
          titleUr: 'صارفین معطل / بحال کریں',
          description: 'Suspend accounts with a reason or restore suspended users.',
          descriptionUr: 'وجہ کے ساتھ اکاؤنٹس معطل کریں یا معطل صارفین بحال کریں۔',
          children: []
        },
        {
          id: 'AlEhsan::users_delete',
          title: 'Delete Users',
          titleUr: 'صارفین حذف کریں',
          description: 'Permanently delete user accounts and associated records.',
          descriptionUr: 'صارف اکاؤنٹس اور متعلقہ ریکارڈ مستقل طور پر حذف کریں۔',
          children: []
        }
      ]
    },
    {
      id: 'AlEhsan::announcements',
      title: 'Announcements',
      titleUr: 'اعلانات',
      description: 'Manage official Khanqah, Majlis, and Safar announcements.',
      descriptionUr: 'آفیشل خانقاہ، مجلس اور سفر کے اعلانات کا انتظام۔',
      children: [
        {
          id: 'AlEhsan::announcements_view',
          title: 'View Announcements',
          titleUr: 'اعلانات دیکھیں',
          description: 'View active and archived official announcements.',
          descriptionUr: 'فعال اور محفوظ شدہ آفیشل اعلانات دیکھیں۔',
          children: []
        },
        {
          id: 'AlEhsan::announcements_create',
          title: 'Create & Edit Announcements',
          titleUr: 'اعلانات شائع کریں',
          description: 'Publish, pin, and update official announcements.',
          descriptionUr: 'آفیشل اعلانات شائع، پن اور اپڈیٹ کریں۔',
          children: []
        },
        {
          id: 'AlEhsan::announcements_delete',
          title: 'Delete Announcements',
          titleUr: 'اعلانات حذف کریں',
          description: 'Remove or expire published announcements.',
          descriptionUr: 'شائع شدہ اعلانات حذف یا ختم کریں۔',
          children: []
        }
      ]
    },
    {
      id: 'AlEhsan::hundi',
      title: 'Digital Hundi & Receipts',
      titleUr: 'ڈیجیٹل ہنڈی و رسیدیں',
      description: 'Manage digital contributions, payment verification, and receipts.',
      descriptionUr: 'ڈیجیٹل ہنڈی، ادائیگی کی تصدیق اور رسیدوں کا انتظام۔',
      children: [
        {
          id: 'AlEhsan::hundi_view',
          title: 'View Hundi Ledger & Receipts',
          titleUr: 'ہنڈی کھاتہ و رسیدیں دیکھیں',
          description: 'Inspect digital contribution ledger and individual receipts.',
          descriptionUr: 'ڈیجیٹل ہنڈی کھاتہ اور انفرادی رسیدیں دیکھیں۔',
          children: []
        },
        {
          id: 'AlEhsan::hundi_verify',
          title: 'Verify Payments & Resend Receipts',
          titleUr: 'ادائیگی تصدیق و رسید ارسال',
          description: 'Mark contributions as verified and resend receipt emails.',
          descriptionUr: 'ادائیگیوں کی تصدیق کریں اور رسید ای میل دوبارہ بھیجیں۔',
          children: []
        },
        {
          id: 'AlEhsan::hundi_export',
          title: 'Export Financial Reports',
          titleUr: 'مالیاتی رپورٹس برآمد کریں',
          description: 'Export contribution ledgers and financial summaries.',
          descriptionUr: 'ہنڈی کھاتہ اور مالیاتی خلاصے برآمد کریں۔',
          children: []
        }
      ]
    },
    {
      id: 'AlEhsan::bayanaat',
      title: 'Bayanaat & Media',
      titleUr: 'بیانات و میڈیا',
      description: 'Manage Bayanaat feeds, audio/video listings, and media notices.',
      descriptionUr: 'بیانات فیڈز، آڈیو/ویڈیو فہرستوں اور میڈیا کا انتظام۔',
      children: [
        {
          id: 'AlEhsan::bayanaat_manage',
          title: 'Manage Bayanaat & Media',
          titleUr: 'بیانات و میڈیا منتظم',
          description: 'Curate, update, and manage Bayanaat media listings.',
          descriptionUr: 'بیانات میڈیا فہرستوں کی ترتیب اور انتظام کریں۔',
          children: []
        }
      ]
    },
    {
      id: 'AlEhsan::sulooq',
      title: 'Mashaikh & Sulooq Guidance',
      titleUr: 'مشائخ و سلوک',
      description: 'Access Mashaikh restricted litanies and Sulooq guidance tools.',
      descriptionUr: 'مشائخ کے مخصوص اوراد اور سلوک رہنمائی تک رسائی۔',
      children: [
        {
          id: 'AlEhsan::sulooq_mashaikh',
          title: 'Mashaikh Restricted Litanies',
          titleUr: 'مشائخ کے مخصوص اوراد',
          description: 'Access Mashaikh-restricted Awrad, Shajrah, and Sulooq sections.',
          descriptionUr: 'مشائخ کے مخصوص اوراد، شجرہ اور سلوک کے حصوں تک رسائی۔',
          children: []
        },
        {
          id: 'AlEhsan::sulooq_qa',
          title: 'Sulooq Q&A & Guidance',
          titleUr: 'سلوک سوالات و رہنمائی',
          description: 'Manage and respond to seeker Sulooq guidance questions.',
          descriptionUr: 'سالکین کے سلوک سوالات کا انتظام اور جوابات۔',
          children: []
        }
      ]
    },
    {
      id: 'AlEhsan::rbac',
      title: 'System > Permissions (Roles)',
      titleUr: 'سسٹم > اجازتیں (رولز)',
      description: 'Configure hierarchical roles, user assignments, and security audit logs.',
      descriptionUr: 'درجہ بند رولز، صارفین کی تفویض اور سیکیورٹی آڈٹ لاگز کا انتظام۔',
      children: [
        {
          id: 'AlEhsan::rbac_roles_view',
          title: 'View Roles & Permissions',
          titleUr: 'رولز و اجازتیں دیکھیں',
          description: 'Inspect configured roles and their ACL resource trees.',
          descriptionUr: 'موجودہ رولز اور ان کے ACL اختیارات دیکھیں۔',
          children: []
        },
        {
          id: 'AlEhsan::rbac_roles_manage',
          title: 'Create, Edit & Delete Roles',
          titleUr: 'رولز بنائیں، ترمیم و حذف کریں',
          description: 'Create custom roles, edit ACL trees, and delete non-system roles.',
          descriptionUr: 'کسٹم رولز بنائیں، ACL ترمیم کریں اور غیر سسٹم رولز حذف کریں۔',
          children: []
        },
        {
          id: 'AlEhsan::rbac_users_assign',
          title: 'Assign Roles to Users',
          titleUr: 'صارفین کو رولز تفویض کریں',
          description: 'Assign or revoke roles for users below your authority level.',
          descriptionUr: 'اپنے دائرہ اختیار میں صارفین کو رولز تفویض یا منسوخ کریں۔',
          children: []
        },
        {
          id: 'AlEhsan::rbac_audit_view',
          title: 'View Security Audit Logs',
          titleUr: 'سیکیورٹی آڈٹ لاگز دیکھیں',
          description: 'Review immutable authentication, profile, and RBAC audit logs.',
          descriptionUr: 'لاگ ان، پروفائل اور رول تبدیلیوں کے آڈٹ لاگز دیکھیں۔',
          children: []
        }
      ]
    },
    {
      id: 'AlEhsan::settings',
      title: 'System Configuration',
      titleUr: 'سسٹم ترتیبات',
      description: 'Configure global Al-Ehsan platform settings and administrative options.',
      descriptionUr: 'الاحسان پلیٹ فارم کی عمومی اور انتظامی ترتیبات۔',
      children: []
    }
  ];

  var AUDIT_ACTIONS = [
    { value: '',                        en: 'All Actions',             ur: 'تمام کارروائیاں' },
    { value: 'auth.login',              en: 'auth.login (Sign In)',    ur: 'auth.login (لاگ ان)' },
    { value: 'auth.logout',             en: 'auth.logout (Sign Out)',  ur: 'auth.logout (لاگ آؤٹ)' },
    { value: 'profile.update',          en: 'profile.update',          ur: 'profile.update (پروفائل اپڈیٹ)' },
    { value: 'profile.selfie_verified', en: 'profile.selfie_verified', ur: 'profile.selfie_verified (سیلفی تصدیق)' },
    { value: 'profile.gov_id_uploaded', en: 'profile.gov_id_uploaded', ur: 'profile.gov_id_uploaded (سرکاری شناخت اپ لوڈ)' },
    { value: 'gov_id.admin_viewed',     en: 'gov_id.admin_viewed',     ur: 'gov_id.admin_viewed (شناخت ایڈمن معائنہ)' },
    { value: 'gov_id.verified',         en: 'gov_id.verified',         ur: 'gov_id.verified (شناخت تصدیق شدہ)' },
    { value: 'gov_id.rejected',         en: 'gov_id.rejected',         ur: 'gov_id.rejected (شناخت مسترد)' },
    { value: 'rbac.role_create',        en: 'rbac.role_create',        ur: 'rbac.role_create (نیا رول)' },
    { value: 'rbac.role_update',        en: 'rbac.role_update',        ur: 'rbac.role_update (رول ترمیم)' },
    { value: 'rbac.role_delete',        en: 'rbac.role_delete',        ur: 'rbac.role_delete (رول حذف)' },
    { value: 'rbac.user_roles_update',  en: 'rbac.user_roles_update',  ur: 'rbac.user_roles_update (صارف رولز)' },
    { value: 'user.suspend',            en: 'user.suspend',            ur: 'user.suspend (اکاؤنٹ معطلی)' },
    { value: 'user.unsuspend',          en: 'user.unsuspend',          ur: 'user.unsuspend (اکاؤنٹ بحالی)' },
    { value: 'user.admin_edit',         en: 'user.admin_edit',         ur: 'user.admin_edit (ایڈمن ترمیم)' },
    { value: 'user.admin_delete',       en: 'user.admin_delete',       ur: 'user.admin_delete (صارف حذف)' },
    { value: 'announcement.create',     en: 'announcement.create',     ur: 'announcement.create (اعلان اشاعت)' },
    { value: 'settings.app_version_update', en: 'settings.app_version_update', ur: 'settings.app_version_update (ایپ اپ ڈیٹ پالیسی)' },
    { value: 'settings.onboarding_policy_update', en: 'settings.onboarding_policy_update', ur: 'settings.onboarding_policy_update (سیلفی و شناختی کارڈ ترتیبات)' }
  ];

  var ERROR_MESSAGES = {
    forbidden: ['Access denied: insufficient permissions for this action.', 'رسائی مسترد: اس عمل کے لیے مطلوبہ اختیارات موجود نہیں ہیں۔'],
    unauthorized: ['Your session expired. Please sign in again.', 'آپ کا سیشن ختم ہو گیا ہے۔ براہِ کرم دوبارہ لاگ ان کریں۔'],
    csrf_invalid: ['Security verification failed. Please reload and try again.', 'سیکیورٹی تصدیق ناکام ہو گئی۔ براہِ کرم صفحہ تازہ کر کے دوبارہ کوشش کریں۔'],
    database_unavailable: ['Admin database is temporarily unavailable.', 'ایڈمن ڈیٹابیس عارضی طور پر دستیاب نہیں ہے۔'],
    db_not_configured: ['Admin database is not configured yet.', 'ایڈمن ڈیٹابیس ابھی ترتیب نہیں دیا گیا۔'],
    database_error: ['A server database error occurred. Please try again.', 'سرور ڈیٹابیس میں خرابی پیش آئی۔ براہِ کرم دوبارہ کوشش کریں۔'],
    last_super_admin: ['Cannot remove or delete the last active Super Admin.', 'آخری فعال سپر ایڈمن کو ہٹایا یا حذف نہیں کیا جا سکتا۔'],
    last_super_admin_protected: ['Cannot remove, suspend, or delete the last active Super Admin.', 'آخری فعال سپر ایڈمن کو ہٹایا، معطل یا حذف نہیں کیا جا سکتا۔'],
    cannot_delete_self: ['You cannot delete your own account from the admin panel.', 'آپ ایڈمن پینل سے اپنا اکاؤنٹ حذف نہیں کر سکتے۔'],
    use_profile_self_delete: ['Use your Profile screen to delete your own account.', 'اپنا اکاؤنٹ حذف کرنے کے لیے پروفائل اسکرین استعمال کریں۔'],
    cannot_suspend_self: ['You cannot suspend your own account.', 'آپ اپنا اکاؤنٹ معطل نہیں کر سکتے۔'],
    cannot_manage_target_user: ['You cannot modify a user with higher or equal authority.', 'آپ اپنے برابر یا اعلیٰ اختیار والے صارف میں تبدیلی نہیں کر سکتے۔'],
    cannot_edit_higher_or_equal_role: ['You cannot edit a role with higher or equal priority.', 'آپ اپنے برابر یا اعلیٰ ترجیح والے رول میں ترمیم نہیں کر سکتے۔'],
    privilege_escalation: ['Privilege escalation blocked: you cannot grant permissions or roles above your authority.', 'اختیار کی حد سے تجاوز: آپ اپنے درجے سے اوپر رول یا اجازت نہیں دے سکتے۔'],
    privilege_escalation_denied: ['Privilege escalation blocked: you cannot grant permissions or roles above your authority.', 'اختیار کی حد سے تجاوز: آپ اپنے درجے سے اوپر رول یا اجازت نہیں دے سکتے۔'],
    system_role_protected: ['System roles cannot be deleted.', 'سسٹم رولز کو حذف نہیں کیا جا سکتا۔'],
    role_slug_exists: ['A role with this slug already exists.', 'اس سلگ کے ساتھ رول پہلے سے موجود ہے۔'],
    invalid_role_name: ['Role name must be between 2 and 60 characters.', 'رول کا نام 2 سے 60 حروف کے درمیان ہونا چاہیے۔'],
    invalid_role_slug: ['Role slug must be 2 to 40 lowercase letters, digits, or underscores.', 'رول سلگ 2 سے 40 چھوٹے حروف، اعداد یا انڈراسکور پر مشتمل ہونا چاہیے۔'],
    invalid_priority: ['Priority must be an integer between 20 and 999.', 'ترجیح 20 سے 999 کے درمیان ہونی چاہیے۔'],
    invalid_permissions: ['One or more selected ACL permissions are invalid.', 'منتخب کردہ ACL اجازتوں میں سے ایک یا زیادہ درست نہیں ہیں۔'],
    invalid_display_name: ['Display name must be between 2 and 80 characters.', 'نام 2 سے 80 حروف کے درمیان ہونا چاہیے۔'],
    invalid_address_line1: ['Street address must be between 3 and 160 characters.', 'گلی کا پتہ 3 سے 160 حروف کے درمیان ہونا چاہیے۔'],
    invalid_city: ['City must be between 2 and 80 characters.', 'شہر کا نام 2 سے 80 حروف کے درمیان ہونا چاہیے۔'],
    invalid_state: ['State / Province must be between 2 and 80 characters.', 'صوبہ یا ریاست کا نام 2 سے 80 حروف کے درمیان ہونا چاہیے۔'],
    invalid_postal_code: ['Postal code must be 3 to 16 alphanumeric characters.', 'پوسٹل کوڈ 3 سے 16 حروف یا اعداد پر مشتمل ہونا چاہیے۔'],
    invalid_country_code: ['Country code must be a valid 2-letter ISO code.', 'ملک کا کوڈ 2 حروف پر مشتمل درست کوڈ ہونا چاہیے۔'],
    invalid_country_name: ['Country name must be between 2 and 80 characters.', 'ملک کا نام 2 سے 80 حروف کے درمیان ہونا چاہیے۔'],
    invalid_phone: ['Please enter a valid phone number (7 to 20 digits).', 'براہِ کرم درست فون نمبر درج کریں (7 سے 20 ہندسے)۔'],
    gov_id_not_uploaded: ['This member has not uploaded a Government ID yet.', 'اس رکن نے ابھی تک سرکاری شناختی کارڈ اپ لوڈ نہیں کیا۔'],
    invalid_decision: ['Please select a valid verification decision.', 'براہِ کرم درست تصدیقی فیصلہ منتخب کریں۔'],
    invalid_reason: ['Please enter a valid reason (up to 240 characters).', 'براہِ کرم درست وجہ درج کریں (زیادہ سے زیادہ 240 حروف)۔'],
    invalid_version: ['Please enter valid semantic versions (e.g. 1.1.0).', 'براہِ کرم درست ورژن درج کریں (مثلاً 1.1.0)۔'],
    invalid_semver: ['Please enter valid semantic versions (e.g. 1.1.0).', 'براہِ کرم درست ورژن درج کریں (مثلاً 1.1.0)۔'],
    invalid_build: ['Build and version code numbers must be positive integers.', 'بلڈ اور ورژن کوڈ مثبت اعداد ہونے چاہئیں۔'],
    invalid_download_url: ['Android download URL must be a valid HTTPS URL.', 'اینڈرائیڈ ڈاؤن لوڈ لنک درست https:// لنک ہونا چاہیے۔'],
    invalid_android_download_url: ['Android download URL must be a valid HTTPS URL.', 'اینڈرائیڈ ڈاؤن لوڈ لنک درست https:// لنک ہونا چاہیے۔'],
    invalid_setting: ['Invalid verification setting value provided.', 'تصدیقی ترتیب کی غلط قدر درج کی گئی ہے۔'],
    invalid_gender: ['Please select Male Saalik or Female Saalik.', 'براہِ کرم مرد سالک یا خاتون سالکہ منتخب کریں۔'],
    not_required_for_female_saalik: ['Live selfie and Government ID are not required for Female Saalik accounts.', 'خاتون سالکہ کے اکاؤنٹ کے لیے لائیو سیلفی اور سرکاری شناختی کارڈ درکار نہیں۔'],
    selfie_disabled: ['Live selfie verification is currently disabled by the administrator.', 'لائیو سیلفی کی تصدیق فی الحال منتظم کی جانب سے غیر فعال ہے۔'],
    gov_id_disabled: ['Government ID verification is currently disabled by the administrator.', 'سرکاری شناختی کارڈ کی تصدیق فی الحال منتظم کی جانب سے غیر فعال ہے۔']
  };

  // =========================================================================
  // 2. INLINE SVG ICONS (ZERO EXTERNAL ICON DEPENDENCIES)
  // =========================================================================
  var SVG_ICONS = {
    shield: '<path d="M12 2.5l7.5 3v6.2c0 4.6-3.2 8.4-7.5 9.8-4.3-1.4-7.5-5.2-7.5-9.8V5.5l7.5-3z"/><path d="M9.5 12.2l1.8 1.8 3.6-3.8"/>',
    dashboard: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    roles: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9"/><path d="M17 6l3 3"/><path d="M14 9l2 2"/>',
    audit: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    ban: '<circle cx="12" cy="12" r="9.5"/><line x1="5.3" y1="5.3" x2="18.7" y2="18.7"/>',
    chevron: '<polyline points="9 6 15 12 9 18"/>',
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l4 4v-9l-4 1H4a1 1 0 0 0-1 1z"/><path d="M10 10l9-4v12l-9-4"/>',
    ledger: '<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/>',
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/>',
    warn: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6.5 16c.6-1.4 1.5-2 2.5-2s1.9.6 2.5 2"/><line x1="14" y1="10" x2="18.5" y2="10"/><line x1="14" y1="14" x2="18.5" y2="14"/>',
    app_update: '<rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M12 7v7"/><path d="M9 11.5L12 14.5l3-3"/><line x1="10" y1="18" x2="14" y2="18"/>'
  };

  function ico(name, size) {
    var s = size || 18;
    if (name === 'app_update' && auth() && typeof auth().icon === 'function') {
      return auth().icon('system_update', s);
    }
    var p = SVG_ICONS[name] || SVG_ICONS.shield;
    return '<svg class="ae-admin-ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function authIcon(name, size, fallbackIco) {
    var s = size || 18;
    if (auth() && typeof auth().icon === 'function') {
      return auth().icon(name, s);
    }
    return ico(fallbackIco || name, s);
  }

  // =========================================================================
  // 3. COMPLEMENTARY LAYOUT STYLES (HARMONIZED WITH js/al_ehsan_auth.css)
  // =========================================================================
  function injectComplementaryStyles() {
    if (document.getElementById('ae-admin-comp-css')) return;
    var st = document.createElement('style');
    st.id = 'ae-admin-comp-css';
    st.textContent = [
      '.ae-admin-shell{overflow-x:hidden;overflow-x:clip;}',
      '.ae-admin-shell *{min-width:0;box-sizing:border-box;}',
      '.ae-admin-shell .ae-badge,.ae-admin-role-opt .ae-badge{max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:start;}',
      '.ae-admin-shell input[type="checkbox"].ae-acl-cb,.ae-admin-role-opt input[type="checkbox"].ae-acl-cb{width:22px;height:22px;min-width:22px;min-height:22px;padding:0;margin:0;border-radius:6px;flex:0 0 22px;accent-color:var(--accent);cursor:pointer;}',
      '.ae-admin-shell input[type="checkbox"].ae-acl-cb:disabled{cursor:not-allowed;}',
      '.ae-admin-header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding:16px;border-radius:var(--radius-md,14px);background:var(--card-grad,var(--surface));border:1px solid var(--border);box-shadow:var(--shadow-card);}',
      '.ae-admin-actor-info{display:flex;align-items:center;gap:12px;flex:1 1 240px;}',
      '.ae-admin-actor-meta{display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere;}',
      '.ae-admin-actor-name{font-weight:700;font-size:1.05rem;color:var(--text);line-height:1.3;}',
      '.ae-admin-actor-email{font-size:0.86rem;color:var(--text-muted);overflow-wrap:anywhere;}',
      '.ae-admin-badges{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
      '.ae-admin-quick-jumps{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.ae-admin-kpi-val.is-emerald{color:var(--success);}',
      '.ae-admin-kpi-val.is-danger{color:var(--danger);}',
      '.ae-admin-panel{padding:16px;border-radius:var(--radius-md,14px);background:var(--card-grad,var(--surface));border:1px solid var(--border);box-shadow:var(--shadow-card);}',
      '.ae-admin-panel-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;}',
      '.ae-admin-panel-title{margin:0;font-size:1.05rem;font-weight:700;color:var(--text);display:flex;align-items:center;gap:8px;}',
      '.ae-admin-toolbar .ae-input,.ae-admin-toolbar .ae-select{flex:1 1 170px;}',
      '.ae-admin-avatar{width:54px;height:54px;border-radius:50%;flex:0 0 54px;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;background:var(--accent-soft);color:var(--accent);border:2px solid var(--border-strong);font-weight:800;font-size:1.05rem;}',
      '.ae-admin-avatar.is-verified{border-color:var(--success);}',
      '.ae-admin-avatar img{width:100%;height:100%;object-fit:cover;display:block;}',
      '.ae-admin-users-list{display:flex;flex-direction:column;gap:12px;}',
      '.ae-admin-user-card{display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:16px;background:var(--surface);border:1px solid var(--border);box-shadow:var(--shadow-sm);}',
      '.ae-admin-user-top{display:flex;align-items:flex-start;gap:12px;}',
      '.ae-admin-user-main{flex:1 1 auto;display:flex;flex-direction:column;gap:6px;overflow-wrap:anywhere;}',
      '.ae-admin-user-name-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}',
      '.ae-admin-user-name{font-weight:700;font-size:1rem;color:var(--text);}',
      '.ae-admin-user-meta{font-size:0.86rem;color:var(--text-muted);display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere;}',
      '.ae-admin-user-actions{display:flex;flex-wrap:wrap;gap:8px;padding-top:10px;border-top:1px solid var(--border);}',
      '.ae-admin-user-actions .ae-btn{min-height:48px;flex:1 1 130px;}',
      '@media (min-width:960px){.ae-admin-user-card{flex-direction:row;align-items:center;justify-content:space-between;}.ae-admin-user-top{flex:1 1 56%;}.ae-admin-user-actions{flex:0 1 40%;border-top:0;padding-top:0;justify-content:flex-end;}.ae-admin-user-actions .ae-btn{flex:0 1 auto;}}',
      '.ae-admin-pager{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid var(--border);}',
      '.ae-role-card.is-editing{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-soft);}',
      '.ae-role-card-actions .ae-btn{min-height:48px;flex:1 1 110px;}',
      '.ae-admin-role-editor{padding:18px;border-radius:16px;background:var(--surface);border:2px solid var(--accent);box-shadow:var(--shadow-md);margin-bottom:16px;}',
      '.ae-admin-role-split{display:grid;grid-template-columns:1fr;gap:18px;}',
      '@media (min-width:960px){.ae-admin-role-split{grid-template-columns:340px 1fr;align-items:start;}}',
      '.ae-admin-field-hint{font-size:0.8rem;color:var(--text-muted);}',
      '.ae-acl-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0 12px;}',
      '.ae-acl-toolbar .ae-btn{min-height:48px;}',
      '.ae-acl-tree.is-all-access{opacity:0.88;}',
      '.ae-acl-group-head{display:flex;align-items:center;gap:6px;}',
      '.ae-acl-group-head .ae-acl-node-row{flex:1 1 auto;}',
      '.ae-acl-toggle{width:48px;height:48px;flex:0 0 48px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text-muted);display:inline-flex;align-items:center;justify-content:center;border-radius:10px;cursor:pointer;}',
      '.ae-acl-toggle:hover{border-color:var(--accent);color:var(--accent);}',
      '.ae-acl-node.is-open > .ae-acl-group-head .ae-acl-toggle svg{transform:rotate(90deg);}',
      '.ae-acl-toggle svg{transition:transform .16s ease;}',
      '.ae-acl-node-row.is-disabled{cursor:not-allowed;opacity:0.72;}',
      '.ae-acl-node-copy{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;}',
      '.ae-acl-node-title{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}',
      '.ae-acl-node-desc{font-size:0.8rem;color:var(--text-muted);}',
      '.ae-acl-children[hidden]{display:none;}',
      '.ae-admin-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-size:0.78rem;background:var(--surface-alt);border:1px solid var(--border);color:var(--text);max-width:100%;overflow-wrap:anywhere;}',
      '.ae-admin-empty{padding:28px 16px;text-align:center;color:var(--text-muted);border:1px dashed var(--border-strong);border-radius:14px;background:var(--surface-alt);}',
      '.ae-admin-denied{max-width:520px;margin:24px auto;padding:28px 20px;text-align:center;border-radius:var(--radius-lg,18px);background:var(--card-grad,var(--surface));border:1px solid var(--border-strong);box-shadow:var(--shadow-md);}',
      '.ae-admin-role-opt{display:flex;align-items:flex-start;gap:12px;padding:12px;border-radius:12px;border:1px solid var(--border);background:var(--surface);margin-bottom:10px;min-height:54px;cursor:pointer;}',
      '.ae-admin-role-opt.is-disabled{opacity:0.65;cursor:not-allowed;background:var(--surface-alt);}',
      '.ae-admin-sheet-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;}',
      '.ae-admin-sheet-actions .ae-btn{min-height:48px;flex:1 1 130px;}',
      '.ae-govid-review-grid{display:grid;grid-template-columns:1fr;gap:14px;}',
      '@media (min-width:560px){.ae-govid-review-grid{grid-template-columns:1.15fr 1fr;align-items:start;}}',
      '.ae-govid-images-col{display:flex;flex-direction:column;gap:12px;}',
      '.ae-govid-img-card{padding:12px;border-radius:14px;background:var(--surface-alt);border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;}',
      '.ae-govid-img-label{font-size:0.78rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.03em;}',
      '.ae-govid-review-img{width:100%;max-height:360px;object-fit:contain;border-radius:10px;background:var(--surface);border:1px solid var(--border);display:block;}',
      '.ae-govid-detail-list{display:flex;flex-direction:column;gap:8px;font-size:0.88rem;}',
      '.ae-govid-detail-row{display:flex;flex-direction:column;gap:2px;padding-bottom:8px;border-bottom:1px solid var(--border);}',
      '.ae-govid-detail-row:last-child{border-bottom:0;padding-bottom:0;}',
      '.ae-govid-detail-lbl{font-size:0.76rem;font-weight:700;color:var(--text-muted);}',
      '.ae-govid-detail-val{color:var(--text);font-weight:600;overflow-wrap:anywhere;}',
      'html[lang="ur"] .ae-admin-actor-name,html[lang="ur"] .ae-admin-panel-title,html[lang="ur"] .ae-admin-user-name,html[lang="ur"] .ae-govid-img-label,html[lang="ur"] .ae-govid-detail-lbl,html[lang="ur"] .ae-govid-detail-val,html[lang="ur"] .ae-admin-denied,html[lang="ur"] .ae-admin-denied h2,html[lang="ur"] .ae-admin-denied p{font-weight:400 !important;text-transform:none !important;letter-spacing:0 !important;line-height:var(--urdu-lh,1.95) !important;overflow:visible;}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  // =========================================================================
  // 4. MODULE STATE & AUTH BRIDGE HELPERS
  // =========================================================================
  var state = {
    container: null,
    renderSeq: 0,
    activeTab: 'dashboard',
    aclTree: null,
    dashboard: {
      loading: false,
      loaded: false,
      error: '',
      stats: null,
      recentAudit: [],
      actor: null,
      onboardingPolicy: null
    },
    users: {
      loading: false,
      loaded: false,
      error: '',
      q: '',
      role: '',
      status: '',
      page: 1,
      limit: 25,
      total: 0,
      items: []
    },
    roles: {
      loading: false,
      loaded: false,
      error: '',
      items: [],
      editor: null
    },
    audit: {
      loading: false,
      loaded: false,
      error: '',
      action: '',
      limit: 50,
      offset: 0,
      total: 0,
      items: []
    },
    verification: {
      loading: false,
      loaded: false,
      saving: false,
      error: '',
      success: '',
      policy: null
    },
    appUpdate: {
      loading: false,
      loaded: false,
      saving: false,
      error: '',
      success: '',
      policy: null
    }
  };

  var userSearchDebounce = null;

  function auth() {
    return global.AEAuth || null;
  }

  function isAuthenticated() {
    var a = auth();
    return Boolean(a && typeof a.isAuthenticated === 'function' && a.isAuthenticated());
  }

  function hasAdminAccess() {
    var a = auth();
    return Boolean(a && typeof a.hasAdminAccess === 'function' && a.hasAdminAccess());
  }

  function isSuperAdmin() {
    var a = auth();
    return Boolean(a && typeof a.isSuperAdmin === 'function' && a.isSuperAdmin());
  }

  function hasPermission(resourceId) {
    var a = auth();
    if (!a) return false;
    if (typeof a.isSuperAdmin === 'function' && a.isSuperAdmin()) return true;
    if (typeof a.hasPermission === 'function') return Boolean(a.hasPermission(resourceId));
    return false;
  }

  function getActor() {
    var a = auth();
    var u = (a && typeof a.getUser === 'function') ? a.getUser() : null;
    if (u && typeof u === 'object') return u;
    return state.dashboard.actor || {};
  }

  function getActorPriority() {
    if (isSuperAdmin()) return 1000;
    var actor = getActor();
    var p = Number(actor.maxPriority || actor.max_priority || actor.priority || 0);
    if (Array.isArray(actor.roles)) {
      for (var i = 0; i < actor.roles.length; i++) {
        var rp = Number(actor.roles[i] && actor.roles[i].priority || 0);
        if (rp > p) p = rp;
      }
    }
    return p > 0 ? p : 50;
  }

  function getAclTree() {
    if (Array.isArray(state.aclTree) && state.aclTree.length) return state.aclTree;
    var a = auth();
    if (a && typeof a.getAclTree === 'function') {
      var t = a.getAclTree();
      if (Array.isArray(t) && t.length) return normalizeAclTree(t);
      if (t && typeof t === 'object' && Array.isArray(t.children) && t.children.length) {
        return normalizeAclTree(t.children);
      }
    }
    return DEFAULT_ACL_TREE;
  }

  function apiCall(path, opts) {
    var a = auth();
    if (!a || typeof a.apiFetch !== 'function') {
      return Promise.resolve({
        ok: false,
        status: 0,
        data: { error: AE.t('Authentication module is unavailable.', 'تصدیقی ماڈیول دستیاب نہیں ہے۔') }
      });
    }
    var reqOpts = Object.assign({}, opts || {});
    if (reqOpts.body !== undefined && reqOpts.body !== null && typeof reqOpts.body === 'object' && !(global.FormData && reqOpts.body instanceof global.FormData)) {
      reqOpts.body = JSON.stringify(reqOpts.body);
      reqOpts.headers = Object.assign({ 'Content-Type': 'application/json' }, reqOpts.headers || {});
    }
    return Promise.resolve()
      .then(function () { return a.apiFetch(path, reqOpts); })
      .then(function (res) {
        if (!res || typeof res !== 'object') {
          return { ok: false, status: 0, data: { error: AE.t('Unexpected server response.', 'سرور سے غیر متوقع جواب موصول ہوا۔') } };
        }
        return res;
      })
      .catch(function (err) {
        return {
          ok: false,
          status: 0,
          data: { error: (err && err.message) || AE.t('Network request failed. Please try again.', 'نیٹ ورک کی درخواست ناکام ہو گئی۔ براہِ کرم دوبارہ کوشش کریں۔') }
        };
      });
  }

  function extractError(res, fallbackEn, fallbackUr) {
    var raw = '';
    if (res && res.data) {
      if (typeof res.data.message === 'string' && res.data.message.trim()) raw = res.data.message.trim();
      else if (typeof res.data.error === 'string' && res.data.error.trim()) raw = res.data.error.trim();
    }
    if (raw && Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, raw)) {
      return AE.t(ERROR_MESSAGES[raw][0], ERROR_MESSAGES[raw][1]);
    }
    if (raw) return raw;
    if (res && res.status === 401) {
      return AE.t(ERROR_MESSAGES.unauthorized[0], ERROR_MESSAGES.unauthorized[1]);
    }
    if (res && res.status === 403) {
      return AE.t(ERROR_MESSAGES.forbidden[0], ERROR_MESSAGES.forbidden[1]);
    }
    return AE.t(fallbackEn || 'Operation failed.', fallbackUr || 'کارروائی ناکام ہو گئی۔');
  }

  // =========================================================================
  // 5. NORMALIZATION & FORMATTING HELPERS
  // =========================================================================
  function isSafeImageUrl(url) {
    if (typeof url !== 'string') return false;
    var s = url.trim();
    if (!s) return false;
    return /^(\/|https?:\/\/|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i.test(s);
  }

  function resolveGovIdImageUrl(url, fallbackPath) {
    var raw = String(url || fallbackPath || '').trim();
    if (!raw) return '';
    if (raw.charAt(0) === '/' && auth() && typeof auth().getApiBase === 'function') {
      try {
        var base = String(auth().getApiBase() || '').replace(/\/+$/, '');
        if (base) raw = base + raw;
      } catch (_) {}
    }
    return isSafeImageUrl(raw) ? raw : '';
  }

  var GOV_ID_TYPE_LABELS = {
    aadhaar:         ['Aadhaar Card', 'آدھار کارڈ'],
    passport:        ['Passport', 'پاسپورٹ'],
    driving_license: ['Driving License', 'ڈرائیونگ لائسنس'],
    voter_id:        ['Voter ID', 'ووٹر آئی ڈی'],
    national_id:     ['National ID', 'قومی شناختی کارڈ'],
    other_gov_id:    ['Government ID', 'سرکاری شناختی کارڈ']
  };

  function getGovIdTypeLabel(typeCode) {
    var key = String(typeCode || '').trim().toLowerCase();
    if (!key) return '';
    if (Object.prototype.hasOwnProperty.call(GOV_ID_TYPE_LABELS, key)) {
      return AE.t(GOV_ID_TYPE_LABELS[key][0], GOV_ID_TYPE_LABELS[key][1]);
    }
    return key.replace(/_/g, ' ');
  }

  function renderGovIdStatusBadgeHtml(status) {
    var st = String(status || 'missing').toLowerCase();
    if (st === 'verified') {
      return '<span class="ae-badge ae-badge-emerald">' + ico('check', 12) + ' ' + AE.esc(AE.t('Gov ID Verified', 'شناختی کارڈ تصدیق شدہ')) + '</span>';
    }
    if (st === 'pending_review') {
      return '<span class="ae-badge ae-badge-gold">' + ico('idcard', 12) + ' ' + AE.esc(AE.t('Gov ID Pending', 'شناختی کارڈ زیرِ جائزہ')) + '</span>';
    }
    if (st === 'rejected') {
      return '<span class="ae-badge ae-badge-fard">' + ico('warn', 12) + ' ' + AE.esc(AE.t('Gov ID Rejected', 'شناختی کارڈ مسترد')) + '</span>';
    }
    return '<span class="ae-badge" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('No Gov ID', 'شناختی کارڈ نہیں')) + '</span>';
  }

  function normAclNode(node) {
    if (!node || typeof node !== 'object') return null;
    var id = String(node.id || node.resource || node.resourceId || '').trim();
    if (!id) return null;
    var rawChildren = Array.isArray(node.children) ? node.children : [];
    var children = [];
    for (var i = 0; i < rawChildren.length; i++) {
      var c = normAclNode(rawChildren[i]);
      if (c) children.push(c);
    }
    return {
      id: id,
      title: String(node.title || node.label || node.name || id),
      titleUr: String(node.titleUr || node.title_ur || node.labelUr || node.label_ur || node.nameUr || ''),
      description: String(node.description || node.desc || ''),
      descriptionUr: String(node.descriptionUr || node.description_ur || ''),
      children: children
    };
  }

  function normalizeAclTree(tree) {
    var list = [];
    if (Array.isArray(tree)) {
      list = tree;
    } else if (tree && typeof tree === 'object' && Array.isArray(tree.children)) {
      list = tree.children;
    }
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var n = normAclNode(list[i]);
      if (n) out.push(n);
    }
    if (out.length === 1 && out[0].children.length > 0 && /::all$|^all$/i.test(out[0].id)) {
      return out[0].children;
    }
    return out;
  }

  function collectLeafIds(nodes, out) {
    var acc = out || [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.children && n.children.length > 0) {
        collectLeafIds(n.children, acc);
      } else {
        acc.push(n.id);
      }
    }
    return acc;
  }

  function buildAclLookup(nodes, map) {
    var m = map || {};
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      m[n.id] = n;
      if (n.children && n.children.length) buildAclLookup(n.children, m);
    }
    return m;
  }

  function expandRolePermSet(tree, rawPerms) {
    var set = {};
    var arr = Array.isArray(rawPerms) ? rawPerms : [];
    for (var i = 0; i < arr.length; i++) {
      if (typeof arr[i] === 'string' && arr[i].trim()) set[arr[i].trim()] = true;
    }
    function walk(nodes, ancestorSelected) {
      for (var j = 0; j < nodes.length; j++) {
        var n = nodes[j];
        var sel = ancestorSelected || Boolean(set[n.id]);
        if (n.children && n.children.length > 0) {
          walk(n.children, sel);
        } else if (sel) {
          set[n.id] = true;
        }
      }
    }
    walk(tree, Boolean(set['AlEhsan::all'] || set['*']));
    return set;
  }

  function normRole(r) {
    if (!r || typeof r !== 'object') return null;
    var perms = Array.isArray(r.permissions) ? r.permissions : [];
    var access = String(r.resourceAccess || r.resource_access || 'custom').toLowerCase() === 'all' ? 'all' : 'custom';
    var slug = String(r.slug || '').trim();
    if (slug === 'super_admin') access = 'all';
    return {
      id: r.id !== undefined && r.id !== null ? String(r.id) : slug,
      slug: slug,
      name: String(r.name || slug || 'Role'),
      nameUr: String(r.nameUr || r.name_ur || ''),
      description: String(r.description || ''),
      resourceAccess: access,
      isSystem: Boolean(r.isSystem || r.is_system),
      priority: Number(r.priority || 0),
      permissions: perms,
      userCount: Number(r.userCount !== undefined ? r.userCount : (r.user_count || 0))
    };
  }

  function normUser(u) {
    if (!u || typeof u !== 'object') return null;
    var rawRoles = Array.isArray(u.roles) ? u.roles : [];
    var roles = [];
    for (var i = 0; i < rawRoles.length; i++) {
      var nr = normRole(rawRoles[i]);
      if (nr) roles.push(nr);
    }
    var statusStr = String(u.status || (u.suspended || u.isSuspended || u.is_suspended ? 'suspended' : 'active')).toLowerCase();
    var isSusp = statusStr === 'suspended' || Boolean(u.isSuspended || u.is_suspended || u.suspendedAt || u.suspended_at);
    var avatar = String(u.avatarUrl || u.avatar_url || u.selfieUrl || u.selfie_url || '').trim();
    if (avatar && auth() && typeof auth().resolveAvatarUrl === 'function') {
      try { avatar = String(auth().resolveAvatarUrl(avatar, { forCurrentUser: false }) || '').trim(); } catch (_) { avatar = ''; }
    } else if (avatar && avatar.charAt(0) === '/' && auth() && typeof auth().getApiBase === 'function') {
      try {
        var avBase = String(auth().getApiBase() || '').replace(/\/+$/, '');
        if (avBase) avatar = avBase + avatar;
      } catch (_) {}
    }
    var selfieVerified = Boolean(
      u.avatarVerified || u.avatar_verified || u.selfieVerified || u.selfie_verified ||
      u.isSelfieVerified || u.selfieVerifiedAt || u.selfie_verified_at || (avatar && isSafeImageUrl(avatar))
    );
    var rawGovStatus = String(u.govIdStatus || u.gov_id_status || '').trim().toLowerCase();
    var govFrontUrl = resolveGovIdImageUrl(u.govIdImageUrl || u.gov_id_image_url || '', '');
    var govBackUrl = resolveGovIdImageUrl(u.govIdBackImageUrl || u.gov_id_back_image_url || '', '');
    var govUploaded = Boolean(u.govIdUploaded || u.gov_id_uploaded || govFrontUrl);
    var govStatus = (rawGovStatus === 'verified' || rawGovStatus === 'pending_review' || rawGovStatus === 'rejected' || rawGovStatus === 'missing')
      ? rawGovStatus
      : (govUploaded ? 'pending_review' : 'missing');
    var addr = (u.address && typeof u.address === 'object') ? u.address : {};
    return {
      id: String(u.id || u.userId || u.user_id || ''),
      email: String(u.email || ''),
      displayName: String(u.displayName || u.display_name || u.name || ''),
      gender: String(u.gender || '').trim().toLowerCase(),
      avatarUrl: isSafeImageUrl(avatar) ? avatar : '',
      selfieVerified: selfieVerified,
      govIdUploaded: govUploaded,
      govIdStatus: govStatus,
      govIdType: String(u.govIdType || u.gov_id_type || '').trim(),
      govIdLast4: String(u.govIdLast4 || u.gov_id_last4 || '').trim(),
      govIdUpdatedAt: u.govIdUpdatedAt || u.gov_id_updated_at || '',
      govIdRejectReason: String(u.govIdRejectReason || u.gov_id_reject_reason || u.govIdReviewReason || u.gov_id_review_reason || '').trim(),
      govIdImageUrl: govFrontUrl,
      govIdBackImageUrl: govBackUrl,
      profileCompleted: Boolean(u.profileCompleted || u.profile_completed || u.isProfileComplete),
      status: isSusp ? 'suspended' : 'active',
      isSuspended: isSusp,
      suspendedReason: String(u.suspendedReason || u.suspended_reason || u.suspendReason || ''),
      addressLine1: String(u.addressLine1 || u.address_line1 || addr.addressLine1 || addr.line1 || ''),
      addressLine2: String(u.addressLine2 || u.address_line2 || addr.addressLine2 || addr.line2 || ''),
      city: String(u.city || addr.city || ''),
      state: String(u.state || addr.state || ''),
      postalCode: String(u.postalCode || u.postal_code || addr.postalCode || ''),
      countryCode: String(u.countryCode || u.country_code || addr.countryCode || ''),
      countryName: String(u.countryName || u.country_name || addr.countryName || ''),
      phone: String(u.phone || addr.phone || ''),
      lastLoginAt: u.lastLoginAt || u.last_login_at || '',
      createdAt: u.createdAt || u.created_at || '',
      roles: roles
    };
  }

  function normAuditItem(it) {
    if (!it || typeof it !== 'object') return null;
    var details = it.details || it.metadata || it.meta || null;
    if (typeof details === 'string') {
      try { details = JSON.parse(details); } catch (_) {}
    }
    return {
      id: String(it.id || ''),
      action: String(it.action || 'event'),
      actorId: String(it.actorUserId || it.actor_user_id || it.actorId || it.actor_id || ''),
      actorEmail: String(it.actorEmail || it.actor_email || it.email || ''),
      actorName: String(it.actorName || it.actor_name || ''),
      targetType: String(it.targetType || it.target_type || ''),
      targetId: String(it.targetId || it.target_id || ''),
      targetLabel: String(it.targetLabel || it.target_label || it.targetEmail || it.target_email || ''),
      details: details,
      createdAt: it.createdAt || it.created_at || it.timestamp || ''
    };
  }

  function userIsSuperAdmin(user) {
    if (!user || !Array.isArray(user.roles)) return false;
    for (var i = 0; i < user.roles.length; i++) {
      if (user.roles[i].slug === 'super_admin' || user.roles[i].resourceAccess === 'all') return true;
    }
    return false;
  }

  function getInitials(name, email) {
    var src = String(name || '').trim() || String(email || '').trim();
    if (!src) return 'AE';
    var parts = src.split(/[\s@._-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    return src.slice(0, 2).toUpperCase();
  }

  function formatDateTime(val) {
    if (!val) return AE.t('Never', 'کبھی نہیں');
    var d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    try {
      return new Intl.DateTimeFormat(AE.isUr() ? 'ur-PK' : 'en-GB', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(d);
    } catch (_) {
      return d.toISOString().replace('T', ' ').slice(0, 16);
    }
  }

  function slugifyRoleName(name) {
    return String(name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40);
  }

  function renderRoleBadgeHtml(role) {
    var isSuper = role.slug === 'super_admin' || role.resourceAccess === 'all';
    var isMember = role.slug === 'member';
    var cls = isSuper ? 'ae-badge ae-badge-gold' : (isMember ? 'ae-badge' : 'ae-badge ae-badge-emerald');
    var style = isMember ? ' style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);"' : '';
    var label = AE.t(role.name || role.slug, role.nameUr || role.name || role.slug);
    return '<span class="' + cls + '"' + style + '>' + AE.esc(label) + '</span>';
  }

  function renderAvatarHtml(user, sizePx) {
    var sz = sizePx || 54;
    var initials = getInitials(user.displayName || user.name, user.email);
    var g = String((user && user.gender) || '').trim().toLowerCase();
    var isFemale = g === 'female';
    var vCls = (!isFemale && user.selfieVerified) ? ' is-verified' : '';
    var iconSize = Math.round(sz * 0.58);
    var fallbackInner = isFemale
      ? authIcon('hijab', iconSize)
      : (g === 'male' ? authIcon('pagadi', iconSize) : ('<span>' + AE.esc(initials) + '</span>'));
    var inner = (!isFemale && user.avatarUrl)
      ? '<img src="' + AE.esc(user.avatarUrl) + '" alt="' + AE.esc(user.displayName || user.email || 'User') + '" loading="lazy" decoding="async" data-admin-avatar-img="1">' +
        '<span class="ae-admin-avatar-fallback" hidden>' + fallbackInner + '</span>'
      : fallbackInner;
    return '<div class="ae-admin-avatar' + vCls + '" style="width:' + sz + 'px;height:' + sz + 'px;flex:0 0 ' + sz + 'px;">' + inner + '</div>';
  }

  function bindAvatarFallbacks(root) {
    if (!root) return;
    var imgs = root.querySelectorAll('img[data-admin-avatar-img="1"]');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        if (img.dataset.errBound === '1') return;
        img.dataset.errBound = '1';
        img.addEventListener('error', function () {
          img.hidden = true;
          var fb = img.nextElementSibling;
          if (fb && fb.classList.contains('ae-admin-avatar-fallback')) fb.hidden = false;
        });
      })(imgs[i]);
    }
  }

  function formatAddressHtml(u) {
    var parts = [];
    if (u.addressLine1) parts.push(AE.esc(u.addressLine1));
    if (u.addressLine2) parts.push(AE.esc(u.addressLine2));
    var cityState = [];
    if (u.city) cityState.push(AE.esc(u.city));
    if (u.state) cityState.push(AE.esc(u.state));
    if (u.postalCode) cityState.push('<bdi dir="ltr">' + AE.esc(u.postalCode) + '</bdi>');
    if (cityState.length) parts.push(cityState.join(', '));
    var country = u.countryName || u.countryCode;
    if (country) parts.push(AE.esc(country));
    return parts.join(', ');
  }

  function getPermittedTabs() {
    var tabs = [];
    if (hasPermission('AlEhsan::dashboard')) {
      tabs.push({ id: 'dashboard', icon: 'dashboard', en: 'Dashboard', ur: 'ڈیش بورڈ' });
    }
    if (hasPermission('AlEhsan::users_view')) {
      tabs.push({ id: 'users', icon: 'users', en: 'Users & Profiles', ur: 'صارفین و پروفائلز' });
    }
    if (hasPermission('AlEhsan::rbac_roles_view') || hasPermission('AlEhsan::rbac_roles_manage')) {
      tabs.push({ id: 'roles', icon: 'roles', en: 'Roles & ACL', ur: 'رولز اور اختیارات' });
    }
    if (hasPermission('AlEhsan::rbac_audit_view')) {
      tabs.push({ id: 'audit', icon: 'audit', en: 'Audit Logs', ur: 'آڈٹ لاگز' });
    }
    if (hasPermission('AlEhsan::settings')) {
      tabs.push({ id: 'verification', icon: 'shield', en: 'Verification', ur: 'تصدیق و ترتیبات' });
      tabs.push({ id: 'app-update', icon: 'app_update', en: 'App Update', ur: 'ایپ اپ ڈیٹ' });
    }
    return tabs;
  }

  // =========================================================================
  // 6. DATA FETCHERS
  // =========================================================================
  function loadDashboard(force) {
    if (state.dashboard.loading && !force) return Promise.resolve();
    state.dashboard.loading = true;
    state.dashboard.error = '';
    renderActiveTabBody();
    var seq = state.renderSeq;
    return apiCall('/api/admin/dashboard', { method: 'GET' }).then(function (res) {
      state.dashboard.loading = false;
      if (seq !== state.renderSeq) return;
      if (!res.ok || !res.data || res.data.ok === false) {
        state.dashboard.error = extractError(res, 'Could not load admin dashboard.', 'ایڈمن ڈیش بورڈ لوڈ نہیں ہو سکا۔');
      } else {
        state.dashboard.loaded = true;
        state.dashboard.stats = res.data.stats || {};
        var rawAudit = Array.isArray(res.data.recentAudit) ? res.data.recentAudit : [];
        state.dashboard.recentAudit = rawAudit.map(normAuditItem).filter(Boolean);
        if (res.data.actor && typeof res.data.actor === 'object') {
          state.dashboard.actor = res.data.actor;
        }
        if (res.data.onboardingPolicy && typeof res.data.onboardingPolicy === 'object') {
          state.dashboard.onboardingPolicy = normVerificationPolicy(res.data.onboardingPolicy);
        }
        if (res.data.aclTree) {
          var nt = normalizeAclTree(res.data.aclTree);
          if (nt.length) state.aclTree = nt;
        }
      }
      renderActiveTabBody();
    });
  }

  function loadRoles(force, silent) {
    if (state.roles.loading && !force) return Promise.resolve(state.roles.items);
    state.roles.loading = true;
    state.roles.error = '';
    if (!silent) renderActiveTabBody();
    var seq = state.renderSeq;
    return apiCall('/api/admin/roles', { method: 'GET' }).then(function (res) {
      state.roles.loading = false;
      if (!res.ok || !res.data || res.data.ok === false) {
        state.roles.error = extractError(res, 'Could not load roles.', 'رولز لوڈ نہیں ہو سکے۔');
      } else {
        state.roles.loaded = true;
        if (res.data.aclTree) {
          var nt = normalizeAclTree(res.data.aclTree);
          if (nt.length) state.aclTree = nt;
        }
        var raw = Array.isArray(res.data.roles) ? res.data.roles : [];
        state.roles.items = raw.map(normRole).filter(Boolean);
      }
      if (seq === state.renderSeq && !silent) renderActiveTabBody();
      return state.roles.items;
    });
  }

  function loadUsers(force) {
    if (state.users.loading && !force) return Promise.resolve();
    state.users.loading = true;
    state.users.error = '';
    renderActiveTabBody();
    var seq = state.renderSeq;
    var qs = [
      'q=' + encodeURIComponent(state.users.q || ''),
      'role=' + encodeURIComponent(state.users.role || ''),
      'status=' + encodeURIComponent(state.users.status || ''),
      'page=' + encodeURIComponent(String(state.users.page || 1)),
      'limit=' + encodeURIComponent(String(state.users.limit || 25))
    ].join('&');
    if (!state.roles.loaded && !state.roles.loading && (hasPermission('AlEhsan::rbac_roles_view') || hasPermission('AlEhsan::rbac_roles_manage') || hasPermission('AlEhsan::rbac_users_assign'))) {
      loadRoles(false, true).then(function () {
        if (seq === state.renderSeq && state.activeTab === 'users') {
          syncUserRoleFilterOptions();
        }
      });
    }
    return apiCall('/api/admin/users?' + qs, { method: 'GET' }).then(function (res) {
      state.users.loading = false;
      if (seq !== state.renderSeq) return;
      if (!res.ok || !res.data || res.data.ok === false) {
        state.users.error = extractError(res, 'Could not load users.', 'صارفین کی فہرست لوڈ نہیں ہو سکی۔');
      } else {
        state.users.loaded = true;
        var raw = Array.isArray(res.data.users) ? res.data.users : [];
        state.users.items = raw.map(normUser).filter(Boolean);
        state.users.total = Number(res.data.total !== undefined ? res.data.total : state.users.items.length);
        if (res.data.page) state.users.page = Number(res.data.page) || 1;
        if (res.data.limit) state.users.limit = Number(res.data.limit) || 25;
      }
      renderActiveTabBody();
    });
  }

  function loadAudit(force) {
    if (state.audit.loading && !force) return Promise.resolve();
    state.audit.loading = true;
    state.audit.error = '';
    renderActiveTabBody();
    var seq = state.renderSeq;
    var qs = [
      'action=' + encodeURIComponent(state.audit.action || ''),
      'limit=' + encodeURIComponent(String(state.audit.limit || 50)),
      'offset=' + encodeURIComponent(String(state.audit.offset || 0))
    ].join('&');
    return apiCall('/api/admin/audit?' + qs, { method: 'GET' }).then(function (res) {
      state.audit.loading = false;
      if (seq !== state.renderSeq) return;
      if (!res.ok || !res.data || res.data.ok === false) {
        state.audit.error = extractError(res, 'Could not load audit logs.', 'آڈٹ لاگز لوڈ نہیں ہو سکے۔');
      } else {
        state.audit.loaded = true;
        var raw = Array.isArray(res.data.items) ? res.data.items : (Array.isArray(res.data.logs) ? res.data.logs : []);
        state.audit.items = raw.map(normAuditItem).filter(Boolean);
        state.audit.total = Number(res.data.total !== undefined ? res.data.total : state.audit.items.length);
      }
      renderActiveTabBody();
    });
  }

  function normVerificationPolicy(raw) {
    var src = (raw && typeof raw === 'object') ? raw : {};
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
      requireGovId: toBool(src.requireGovId, src.require_gov_id),
      updatedAt: src.updatedAt || src.updated_at || (raw && (raw.updatedAt || raw.updated_at)) || '',
      updatedBy: String(src.updatedBy || src.updated_by || (raw && (raw.updatedBy || raw.updated_by)) || '').trim()
    };
  }

  function loadVerificationSettings(force) {
    if (!hasPermission('AlEhsan::settings')) return Promise.resolve();
    if (state.verification.loading && !force) return Promise.resolve();
    state.verification.loading = true;
    state.verification.error = '';
    if (force) state.verification.success = '';
    renderActiveTabBody();
    var seq = state.renderSeq;
    return apiCall('/api/admin/settings', { method: 'GET', cache: 'no-store' }).then(function (res) {
      state.verification.loading = false;
      if (seq !== state.renderSeq) return;
      if (!res.ok || !res.data || res.data.ok === false || typeof res.data.raw === 'string') {
        state.verification.error = extractError(res, 'Could not load Verification settings.', 'تصدیقی ترتیبات لوڈ نہیں ہو سکیں۔');
      } else {
        state.verification.loaded = true;
        state.verification.policy = normVerificationPolicy(res.data);
      }
      renderActiveTabBody();
    });
  }

  function normAppUpdatePolicy(raw) {
    var src = (raw && typeof raw === 'object')
      ? ((raw.release && typeof raw.release === 'object')
          ? raw.release
          : ((raw.appRelease && typeof raw.appRelease === 'object')
              ? raw.appRelease
              : ((raw.policy && typeof raw.policy === 'object') ? raw.policy : raw)))
      : {};
    var defVer = (AE && AE.VERSION) || '1.1.0';
    var defBuild = (AE && Number(AE.BUILD)) || 2;
    function posInt(v, fb) {
      var n = parseInt(v, 10);
      return (isFinite(n) && n >= 1) ? n : fb;
    }
    return {
      latestWebVersion: String(src.latestWebVersion || src.latest_web_version || defVer).trim() || defVer,
      minWebVersion: String(src.minWebVersion || src.min_web_version || '1.0.0').trim() || '1.0.0',
      latestWebBuild: posInt(src.latestWebBuild != null ? src.latestWebBuild : src.latest_web_build, defBuild),
      minWebBuild: posInt(src.minWebBuild != null ? src.minWebBuild : src.min_web_build, 1),
      latestAndroidVersion: String(src.latestAndroidVersion || src.latest_android_version || defVer).trim() || defVer,
      latestAndroidCode: posInt(src.latestAndroidCode != null ? src.latestAndroidCode : src.latest_android_code, defBuild),
      minAndroidCode: posInt(src.minAndroidCode != null ? src.minAndroidCode : src.min_android_code, 1),
      androidDownloadUrl: String(src.androidDownloadUrl || src.android_download_url || 'https://al-ehsan-live.pages.dev/').trim() || 'https://al-ehsan-live.pages.dev/',
      releaseNotesEn: String(src.releaseNotesEn || src.release_notes_en || src.releaseNotes || src.release_notes || '').trim(),
      releaseNotesUr: String(src.releaseNotesUr || src.release_notes_ur || '').trim(),
      forceUpdate: Boolean(src.forceUpdate === true || src.forceUpdate === 1 || src.force_update === true || src.force_update === 1),
      updatedAt: src.updatedAt || src.updated_at || '',
      updatedBy: String(src.updatedBy || src.updated_by || '').trim()
    };
  }

  function loadAppUpdate(force) {
    if (!hasPermission('AlEhsan::settings')) return Promise.resolve();
    if (state.appUpdate.loading && !force) return Promise.resolve();
    state.appUpdate.loading = true;
    state.appUpdate.error = '';
    if (force) state.appUpdate.success = '';
    renderActiveTabBody();
    var seq = state.renderSeq;
    return apiCall('/api/app/version', { method: 'GET', cache: 'no-store' }).then(function (res) {
      state.appUpdate.loading = false;
      if (seq !== state.renderSeq) return;
      if (!res.ok || !res.data || res.data.ok === false || typeof res.data.raw === 'string') {
        state.appUpdate.error = extractError(res, 'Could not load App Update policy.', 'ایپ اپ ڈیٹ پالیسی لوڈ نہیں ہو سکی۔');
      } else {
        state.appUpdate.loaded = true;
        state.appUpdate.policy = normAppUpdatePolicy(res.data);
      }
      renderActiveTabBody();
    });
  }

  // =========================================================================
  // 7. RENDER: ACCESS DENIED & SHELL HEADER
  // =========================================================================
  function renderAccessDenied(container) {
    var authed = isAuthenticated();
    var titleEn = authed ? 'Admin Access Required' : 'Sign In Required';
    var titleUr = authed ? 'ایڈمن رسائی درکار ہے' : 'لاگ ان درکار ہے';
    var msgEn = authed
      ? 'Your account does not have an administrative role assigned. Contact a Super Admin if you believe this is an error.'
      : 'Please sign in with an authorized administrator account to access Admin & Role Management.';
    var msgUr = authed
      ? 'آپ کے اکاؤنٹ کو کوئی ایڈمن رول تفویض نہیں کیا گیا۔ اگر آپ سمجھتے ہیں کہ یہ غلطی ہے تو سپر ایڈمن سے رابطہ کریں۔'
      : 'ایڈمن اور رول مینجمنٹ تک رسائی کے لیے براہِ کرم مجاز ایڈمن اکاؤنٹ سے لاگ ان کریں۔';

    container.innerHTML =
      '<section class="ae-admin-shell">' +
        '<div class="ae-admin-denied">' +
          '<div style="width:58px;height:58px;border-radius:50%;margin:0 auto 14px;display:flex;align-items:center;justify-content:center;background:var(--danger-soft);color:var(--danger);">' +
            ico('lock', 28) +
          '</div>' +
          '<h2 style="margin:0 0 8px;color:var(--text);">' + AE.esc(AE.t(titleEn, titleUr)) + '</h2>' +
          '<p class="ae-muted" style="margin:0 0 20px;line-height:1.6;">' + AE.esc(AE.t(msgEn, msgUr)) + '</p>' +
          '<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">' +
            (!authed
              ? '<button type="button" class="ae-btn ae-btn-primary" id="ae-admin-denied-login">' + ico('lock', 18) + '<span>' + AE.esc(AE.t('Go to Sign In', 'لاگ ان پر جائیں')) + '</span></button>'
              : '') +
            '<button type="button" class="ae-btn ae-btn-outline" id="ae-admin-denied-home">' + ico('home', 18) + '<span>' + AE.esc(AE.t('Back to Home', 'ہوم پر واپس جائیں')) + '</span></button>' +
          '</div>' +
        '</div>' +
      '</section>';

    var homeBtn = container.querySelector('#ae-admin-denied-home');
    if (homeBtn) {
      homeBtn.addEventListener('click', function () { AE.navigate('home'); });
    }
    var loginBtn = container.querySelector('#ae-admin-denied-login');
    if (loginBtn) {
      loginBtn.addEventListener('click', function () {
        if (auth() && typeof auth().startGoogleLogin === 'function') {
          auth().startGoogleLogin();
        } else {
          AE.navigate('profile');
        }
      });
    }
  }

  function renderShellHeaderHtml() {
    var actor = normUser(getActor()) || { displayName: '', email: '', roles: [], avatarUrl: '', selfieVerified: false };
    var actorName = actor.displayName || AE.t('Administrator', 'ایڈمنسٹریٹر');
    var roleBadges = '';
    if (isSuperAdmin()) {
      roleBadges += '<span class="ae-badge ae-badge-gold">' + ico('shield', 13) + ' ' + AE.esc(AE.t('Super Admin', 'سپر ایڈمن')) + '</span>';
    }
    for (var i = 0; i < actor.roles.length; i++) {
      if (isSuperAdmin() && (actor.roles[i].slug === 'super_admin' || actor.roles[i].resourceAccess === 'all')) continue;
      roleBadges += renderRoleBadgeHtml(actor.roles[i]);
    }
    if (!roleBadges) {
      roleBadges = '<span class="ae-badge ae-badge-emerald">' + AE.esc(AE.t('Admin Staff', 'ایڈمن اسٹاف')) + '</span>';
    }

    var quickBtns = '';
    if (hasPermission('AlEhsan::announcements_create')) {
      quickBtns +=
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-admin-jump="announcements" style="min-height:48px;">' +
          ico('megaphone', 16) + '<span>' + AE.esc(AE.t('Announcements', 'اعلانات')) + '</span>' +
        '</button>';
    }
    if (hasPermission('AlEhsan::hundi_view')) {
      quickBtns +=
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-admin-jump="hundi" style="min-height:48px;">' +
          ico('ledger', 16) + '<span>' + AE.esc(AE.t('Hundi Ledger', 'ہنڈی کھاتہ')) + '</span>' +
        '</button>';
    }

    return (
      '<header class="ae-admin-header">' +
        '<div class="ae-admin-actor-info">' +
          renderAvatarHtml(actor, 50) +
          '<div class="ae-admin-actor-meta">' +
            '<div class="ae-admin-actor-name">' + AE.esc(actorName) + '</div>' +
            (actor.email ? '<div class="ae-admin-actor-email"><bdi dir="ltr">' + AE.esc(actor.email) + '</bdi></div>' : '') +
            '<div class="ae-admin-badges">' + roleBadges + '</div>' +
          '</div>' +
        '</div>' +
        (quickBtns ? '<div class="ae-admin-quick-jumps">' + quickBtns + '</div>' : '') +
      '</header>'
    );
  }

  function renderTabsHtml(tabs) {
    if (!tabs.length) return '';
    var html = '<nav class="ae-admin-tabs" role="tablist" aria-label="' + AE.esc(AE.t('Admin Sections', 'ایڈمن حصے')) + '">';
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      var active = t.id === state.activeTab;
      html +=
        '<button type="button" role="tab" class="ae-admin-tab' + (active ? ' is-active' : '') + '" ' +
          'data-admin-tab="' + AE.esc(t.id) + '" aria-selected="' + (active ? 'true' : 'false') + '">' +
          ico(t.icon, 18) +
          '<span>' + AE.esc(AE.t(t.en, t.ur)) + '</span>' +
        '</button>';
    }
    html += '</nav>';
    return html;
  }

  // =========================================================================
  // 8. TAB 1: DASHBOARD
  // =========================================================================
  function renderActivePermissionsHtml() {
    var tree = getAclTree();
    var lookup = buildAclLookup(tree);
    var leafIds = collectLeafIds(tree);
    var superUser = isSuperAdmin();
    var granted = [];
    for (var i = 0; i < leafIds.length; i++) {
      if (superUser || hasPermission(leafIds[i])) granted.push(leafIds[i]);
    }
    var countBadge = superUser
      ? AE.t('All Resources', 'تمام اختیارات')
      : AE.t(granted.length + ' of ' + leafIds.length + ' Resources', granted.length + ' از ' + leafIds.length + ' اختیارات');

    var chipsHtml = '';
    if (superUser) {
      chipsHtml =
        '<div class="ae-admin-badges" style="margin-bottom:8px;">' +
          '<span class="ae-badge ae-badge-gold">' + ico('shield', 14) + ' ' + AE.esc(AE.t('All Resources (Super Admin Full Access)', 'تمام اختیارات (سپر ایڈمن مکمل رسائی)')) + '</span>' +
        '</div>';
    }
    if (granted.length) {
      chipsHtml += '<div class="ae-admin-badges">';
      for (var j = 0; j < granted.length; j++) {
        var gid = granted[j];
        var node = lookup[gid];
        var lbl = node ? AE.t(node.title, node.titleUr || node.title) : gid;
        chipsHtml +=
          '<span class="ae-admin-chip">' +
            '<span>' + AE.esc(lbl) + '</span>' +
            '<bdi dir="ltr" class="ae-acl-node-code">(' + AE.esc(gid) + ')</bdi>' +
          '</span>';
      }
      chipsHtml += '</div>';
    } else {
      chipsHtml += '<div class="ae-muted">' + AE.esc(AE.t('No explicit admin resources granted.', 'کوئی مخصوص ایڈمن اختیار تفویض نہیں ہے۔')) + '</div>';
    }

    return (
      '<details class="ae-admin-panel" open style="margin-bottom:14px;">' +
        '<summary style="cursor:pointer;list-style:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;min-height:40px;font-weight:700;color:var(--text);">' +
          '<span style="display:inline-flex;align-items:center;gap:8px;">' + ico('shield', 18) + '<span>' + AE.esc(AE.t('Your Active Permissions', 'آپ کے فعال اختیارات')) + '</span></span>' +
          '<span class="ae-badge ' + (superUser ? 'ae-badge-gold' : 'ae-badge-emerald') + '">' + AE.esc(countBadge) + '</span>' +
        '</summary>' +
        '<div style="margin-top:12px;">' + chipsHtml + '</div>' +
      '</details>'
    );
  }

  function renderDashboardTabHtml() {
    var d = state.dashboard;
    if (d.loading && !d.loaded) {
      return '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading dashboard statistics...', 'ڈیش بورڈ کے اعداد و شمار لوڈ ہو رہے ہیں...')) + '</div>';
    }
    var errHtml = d.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(d.error) + '</div>' : '';
    var s = d.stats || {};

    var kpis = [
      { val: s.totalUsers,        en: 'Total Users',        ur: 'کل صارفین',         cls: '' },
      { val: s.verifiedSelfies,   en: 'Verified Selfies',   ur: 'تصدیق شدہ سیلفیز',   cls: 'is-emerald' },
      { val: s.completedProfiles, en: 'Completed Profiles', ur: 'مکمل پروفائلز',      cls: 'is-emerald' },
      { val: s.adminUsersCount,   en: 'Active Admins',      ur: 'فعال ایڈمنز',        cls: '' },
      { val: s.totalRoles,        en: 'Roles Count',        ur: 'کل رولز',            cls: '' },
      { val: s.suspendedUsers,    en: 'Suspended Users',    ur: 'معطل صارفین',        cls: Number(s.suspendedUsers) > 0 ? 'is-danger' : '' }
    ];

    var kpiHtml = '<div class="ae-admin-kpi-grid" style="margin-bottom:14px;">';
    for (var i = 0; i < kpis.length; i++) {
      var k = kpis[i];
      var disp = (k.val === undefined || k.val === null) ? '-' : String(k.val);
      kpiHtml +=
        '<div class="ae-admin-kpi-card">' +
          '<div class="ae-admin-kpi-val ' + k.cls + '">' + AE.esc(disp) + '</div>' +
          '<div class="ae-admin-kpi-label">' + AE.esc(AE.t(k.en, k.ur)) + '</div>' +
        '</div>';
    }
    kpiHtml += '</div>';

    var extraStrip = '';
    if (s.activeUsers !== undefined || s.announcementsCount !== undefined || s.receiptsCount !== undefined || d.onboardingPolicy) {
      var extras = [];
      if (s.activeUsers !== undefined) extras.push(AE.t('Active Users: ', 'فعال صارفین: ') + s.activeUsers);
      if (s.announcementsCount !== undefined) extras.push(AE.t('Announcements: ', 'اعلانات: ') + s.announcementsCount);
      if (s.receiptsCount !== undefined) extras.push(AE.t('Hundi Receipts: ', 'ہنڈی رسیدیں: ') + s.receiptsCount);
      if (d.onboardingPolicy) {
        extras.push(d.onboardingPolicy.requireSelfie
          ? AE.t('Selfie: Enabled', 'سیلفی: فعال')
          : AE.t('Selfie: Disabled', 'سیلفی: غیر فعال'));
        extras.push(d.onboardingPolicy.requireGovId
          ? AE.t('Gov ID: Enabled', 'شناختی کارڈ: فعال')
          : AE.t('Gov ID: Disabled', 'شناختی کارڈ: غیر فعال'));
      }
      extraStrip =
        '<div class="ae-admin-badges" style="margin-bottom:14px;">' +
          extras.map(function (txt) { return '<span class="ae-admin-chip">' + AE.esc(txt) + '</span>'; }).join('') +
        '</div>';
    }

    var auditPreviewHtml = '';
    if (hasPermission('AlEhsan::rbac_audit_view')) {
      var latest = d.recentAudit.slice(0, 8);
      auditPreviewHtml =
        '<div class="ae-admin-panel">' +
          '<div class="ae-admin-panel-head">' +
            '<h3 class="ae-admin-panel-title">' + ico('audit', 18) + '<span>' + AE.esc(AE.t('Latest Security Audit Events', 'تازہ ترین سیکیورٹی آڈٹ واقعات')) + '</span></h3>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-admin-tab="audit" style="min-height:48px;">' +
              AE.esc(AE.t('View All Audit Logs', 'تمام آڈٹ لاگز دیکھیں')) +
            '</button>' +
          '</div>' +
          (latest.length
            ? '<div class="ae-audit-list">' + latest.map(renderAuditRowHtml).join('') + '</div>'
            : '<div class="ae-admin-empty">' + AE.esc(AE.t('No audit events recorded yet.', 'ابھی تک کوئی آڈٹ واقعہ درج نہیں ہوا۔')) + '</div>') +
        '</div>';
    }

    return (
      '<div class="ae-admin-panel-head" style="margin-bottom:10px;">' +
        '<h3 class="ae-admin-panel-title">' + ico('dashboard', 18) + '<span>' + AE.esc(AE.t('Overview & Metrics', 'جائزہ اور اعداد و شمار')) + '</span></h3>' +
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-admin-dash-refresh" style="min-height:48px;"' + (d.loading ? ' disabled' : '') + '>' +
          ico('refresh', 16) + '<span>' + AE.esc(d.loading ? AE.t('Refreshing...', 'تازہ ہو رہا ہے...') : AE.t('Refresh', 'تازہ کریں')) + '</span>' +
        '</button>' +
      '</div>' +
      errHtml +
      kpiHtml +
      extraStrip +
      renderActivePermissionsHtml() +
      auditPreviewHtml
    );
  }

  // =========================================================================
  // 9. TAB 2: USERS & PROFILES
  // =========================================================================
  function buildRoleFilterOptionsHtml() {
    var html = '<option value="">' + AE.esc(AE.t('All Roles', 'تمام رولز')) + '</option>';
    var list = state.roles.items && state.roles.items.length
      ? state.roles.items
      : [
          { slug: 'super_admin', name: 'Super Admin', nameUr: 'سپر ایڈمن' },
          { slug: 'member', name: 'Member', nameUr: 'رکن' }
        ];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      var sel = state.users.role === r.slug ? ' selected' : '';
      html += '<option value="' + AE.esc(r.slug) + '"' + sel + '>' + AE.esc(AE.t(r.name, r.nameUr || r.name)) + '</option>';
    }
    return html;
  }

  function syncUserRoleFilterOptions() {
    if (!state.container) return;
    var sel = state.container.querySelector('#ae-admin-user-role');
    if (sel) sel.innerHTML = buildRoleFilterOptionsHtml();
  }

  function renderUserCardHtml(u) {
    var actor = normUser(getActor()) || { id: '' };
    var isSelf = Boolean(actor.id && u.id && actor.id === u.id);
    var targetSuper = userIsSuperAdmin(u);
    var actorSuper = isSuperAdmin();

    var isFemale = u.gender === 'female';
    var genderBadge = u.gender
      ? '<span class="ae-badge ae-badge-emerald" style="display:inline-flex;align-items:center;gap:4px;">' +
          authIcon(isFemale ? 'hijab' : 'pagadi', 14) +
          '<span>' + AE.esc(isFemale ? AE.t('Female Saalik', 'خاتون سالکہ') : AE.t('Male Saalik', 'مرد سالک')) + '</span>' +
        '</span>'
      : '';
    var nameText = u.displayName || AE.t('Unnamed Member', 'بے نام رکن');
    var statusBadge = u.isSuspended
      ? '<span class="ae-badge ae-badge-fard">' + AE.esc(AE.t('Suspended', 'معطل')) + '</span>'
      : '<span class="ae-badge ae-badge-sunnah">' + AE.esc(AE.t('Active', 'فعال')) + '</span>';
    var selfieBadge = u.selfieVerified
      ? '<span class="ae-badge ae-badge-emerald">' + ico('check', 12) + ' ' + AE.esc(AE.t('Verified Selfie', 'سیلفی تصدیق شدہ')) + '</span>'
      : (isFemale
          ? ''
          : '<span class="ae-badge" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t("Selfie Optional (I'tikaf)", 'سیلفی اختیاری (اعتکاف)')) + '</span>');
    var govIdBadge = (isFemale && !u.govIdUploaded)
      ? ''
      : renderGovIdStatusBadgeHtml(u.govIdStatus);

    var govTypeLabel = getGovIdTypeLabel(u.govIdType);
    var govMetaParts = [];
    if (govTypeLabel) govMetaParts.push(AE.esc(govTypeLabel));
    if (u.govIdLast4) govMetaParts.push('<bdi dir="ltr">&bull;&bull;&bull;&bull; ' + AE.esc(u.govIdLast4) + '</bdi>');
    var govIdMetaLine = govMetaParts.length
      ? '<div><strong>' + AE.esc(AE.t('Gov ID:', 'سرکاری شناخت:')) + '</strong> ' + govMetaParts.join(' &middot; ') + '</div>'
      : '';

    var roleChips = u.roles.length
      ? u.roles.map(renderRoleBadgeHtml).join('')
      : '<span class="ae-badge" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('Member', 'رکن')) + '</span>';

    var addrHtml = formatAddressHtml(u);
    var addrLabel = isFemale ? AE.t('Location:', 'مقام:') : AE.t('Address:', 'پتہ:');
    var addrLine = addrHtml
      ? '<div><strong>' + AE.esc(addrLabel) + '</strong> ' + addrHtml + '</div>'
      : '<div class="ae-muted">' + AE.esc(isFemale ? AE.t('City & State not added yet', 'شہر اور ریاست ابھی درج نہیں کیے گئے') : AE.t('Address not completed yet', 'پتہ ابھی مکمل نہیں ہوا')) + '</div>';

    var phoneLine = u.phone
      ? '<div><strong>' + AE.esc(AE.t('Phone:', 'فون:')) + '</strong> <bdi dir="ltr">' + AE.esc(u.phone) + '</bdi></div>'
      : '';

    var loginLine =
      '<div>' +
        '<strong>' + AE.esc(AE.t('Last Login:', 'آخری لاگ ان:')) + '</strong> ' +
        '<bdi dir="ltr">' + AE.esc(formatDateTime(u.lastLoginAt)) + '</bdi>' +
        ' &middot; <span class="ae-acl-node-code">ID: <bdi dir="ltr">' + AE.esc(u.id) + '</bdi></span>' +
      '</div>';

    var suspReasonLine = (u.isSuspended && u.suspendedReason)
      ? '<div style="color:var(--danger);font-weight:600;">' + AE.esc(AE.t('Suspension Reason:', 'معطلی کی وجہ:')) + ' ' + AE.esc(u.suspendedReason) + '</div>'
      : '';

    var actions = [];
    if (hasPermission('AlEhsan::users_gov_id_view') && u.govIdUploaded) {
      actions.push(
        '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" data-admin-review-govid="' + AE.esc(u.id) + '">' +
          ico('idcard', 16) + '<span>' + AE.esc(AE.t('Review Gov ID', 'شناختی کارڈ جائزہ')) + '</span>' +
        '</button>'
      );
    }
    if (hasPermission('AlEhsan::rbac_users_assign')) {
      actions.push(
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-admin-assign-roles="' + AE.esc(u.id) + '">' +
          ico('roles', 16) + '<span>' + AE.esc(AE.t('Assign Roles', 'رولز تفویض')) + '</span>' +
        '</button>'
      );
    }
    if (hasPermission('AlEhsan::users_edit')) {
      actions.push(
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-admin-edit-user="' + AE.esc(u.id) + '">' +
          ico('edit', 16) + '<span>' + AE.esc(AE.t('Edit / Clear Selfie', 'ترمیم / سیلفی صاف')) + '</span>' +
        '</button>'
      );
    }
    if (hasPermission('AlEhsan::users_suspend') && !isSelf && (!targetSuper || actorSuper)) {
      actions.push(
        '<button type="button" class="ae-btn ' + (u.isSuspended ? 'ae-btn-emerald' : 'ae-btn-outline') + ' ae-btn-sm" data-admin-toggle-suspend="' + AE.esc(u.id) + '">' +
          ico(u.isSuspended ? 'check' : 'ban', 16) + '<span>' + AE.esc(u.isSuspended ? AE.t('Unsuspend', 'بحال کریں') : AE.t('Suspend', 'معطل کریں')) + '</span>' +
        '</button>'
      );
    }
    if (hasPermission('AlEhsan::users_delete') && !isSelf && (!targetSuper || actorSuper)) {
      actions.push(
        '<button type="button" class="ae-btn ae-btn-danger-outline ae-btn-sm" data-admin-delete-user="' + AE.esc(u.id) + '">' +
          ico('trash', 16) + '<span>' + AE.esc(AE.t('Delete', 'حذف کریں')) + '</span>' +
        '</button>'
      );
    }

    return (
      '<article class="ae-admin-user-card" data-admin-user-id="' + AE.esc(u.id) + '">' +
        '<div class="ae-admin-user-top">' +
          renderAvatarHtml(u, 56) +
          '<div class="ae-admin-user-main">' +
            '<div class="ae-admin-user-name-row">' +
              '<span class="ae-admin-user-name">' + AE.esc(nameText) + '</span>' +
              (isSelf ? '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t('You', 'آپ')) + '</span>' : '') +
              genderBadge +
              statusBadge +
              selfieBadge +
              govIdBadge +
            '</div>' +
            '<div class="ae-admin-user-meta">' +
              '<div><bdi dir="ltr">' + AE.esc(u.email) + '</bdi></div>' +
              govIdMetaLine +
              addrLine +
              phoneLine +
              loginLine +
              suspReasonLine +
            '</div>' +
            '<div class="ae-admin-badges" style="margin-top:2px;">' + roleChips + '</div>' +
          '</div>' +
        '</div>' +
        (actions.length ? '<div class="ae-admin-user-actions">' + actions.join('') + '</div>' : '') +
      '</article>'
    );
  }

  function renderUsersTabHtml() {
    var us = state.users;
    var totalPages = Math.max(1, Math.ceil((us.total || 0) / (us.limit || 25)));
    var startIdx = us.total > 0 ? ((us.page - 1) * us.limit + 1) : 0;
    var endIdx = Math.min(us.total, us.page * us.limit);

    var bodyHtml = '';
    if (us.loading && !us.items.length) {
      bodyHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading users...', 'صارفین لوڈ ہو رہے ہیں...')) + '</div>';
    } else if (!us.items.length) {
      bodyHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No users matched the selected filters.', 'منتخب فلٹرز کے مطابق کوئی صارف نہیں ملا۔')) + '</div>';
    } else {
      bodyHtml = '<div class="ae-admin-users-list">' + us.items.map(renderUserCardHtml).join('') + '</div>';
    }

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title">' + ico('users', 18) + '<span>' + AE.esc(AE.t('Users & Profiles Directory', 'صارفین اور پروفائلز کی فہرست')) + '</span></h3>' +
          '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t(us.total + ' Users', us.total + ' صارفین')) + '</span>' +
        '</div>' +
        '<div class="ae-admin-toolbar" style="margin-bottom:14px;">' +
          '<input type="search" id="ae-admin-user-q" class="ae-input" value="' + AE.esc(us.q) + '" ' +
            'placeholder="' + AE.esc(AE.t('Search by name, email, city, or phone...', 'نام، ای میل، شہر یا فون سے تلاش کریں...')) + '" ' +
            'aria-label="' + AE.esc(AE.t('Search Users', 'صارفین تلاش کریں')) + '">' +
          '<select id="ae-admin-user-role" class="ae-select" aria-label="' + AE.esc(AE.t('Filter by Role', 'رول کے مطابق فلٹر')) + '">' +
            buildRoleFilterOptionsHtml() +
          '</select>' +
          '<select id="ae-admin-user-status" class="ae-select" aria-label="' + AE.esc(AE.t('Filter by Status', 'اسٹیٹس کے مطابق فلٹر')) + '">' +
            '<option value=""' + (us.status === '' ? ' selected' : '') + '>' + AE.esc(AE.t('All Statuses', 'تمام اسٹیٹس')) + '</option>' +
            '<option value="active"' + (us.status === 'active' ? ' selected' : '') + '>' + AE.esc(AE.t('Active', 'فعال')) + '</option>' +
            '<option value="suspended"' + (us.status === 'suspended' ? ' selected' : '') + '>' + AE.esc(AE.t('Suspended', 'معطل')) + '</option>' +
          '</select>' +
          '<button type="button" id="ae-admin-user-refresh" class="ae-btn ae-btn-outline" style="min-height:48px;"' + (us.loading ? ' disabled' : '') + '>' +
            ico('refresh', 16) + '<span>' + AE.esc(us.loading ? AE.t('Loading...', 'لوڈ ہو رہا ہے...') : AE.t('Refresh', 'تازہ کریں')) + '</span>' +
          '</button>' +
        '</div>' +
        (us.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(us.error) + '</div>' : '') +
        bodyHtml +
        '<div class="ae-admin-pager">' +
          '<span class="ae-muted" style="font-size:0.86rem;">' +
            (AE.isUr()
              ? (AE.esc('کل ' + us.total + ' میں سے ') + '<bdi dir="ltr">' + AE.esc(startIdx + '-' + endIdx) + '</bdi>')
              : (AE.esc('Showing ') + '<bdi dir="ltr">' + AE.esc(startIdx + '-' + endIdx) + '</bdi>' + AE.esc(' of ' + us.total))) +
          '</span>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-admin-users-prev" style="min-height:48px;"' + (us.page <= 1 || us.loading ? ' disabled' : '') + '>' +
              AE.esc(AE.t('Prev', 'پچھلا')) +
            '</button>' +
            '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t('Page ', 'صفحہ ')) + '<bdi dir="ltr">' + AE.esc(us.page + ' / ' + totalPages) + '</bdi></span>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-admin-users-next" style="min-height:48px;"' + (us.page >= totalPages || us.loading ? ' disabled' : '') + '>' +
              AE.esc(AE.t('Next', 'اگلا')) +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function findLoadedUser(userId) {
    for (var i = 0; i < state.users.items.length; i++) {
      if (state.users.items[i].id === userId) return state.users.items[i];
    }
    return null;
  }

  // --- Sheet: Review Government ID ---
  function openReviewGovIdSheet(user) {
    if (!hasPermission('AlEhsan::users_gov_id_view') || !user || !user.govIdUploaded) return;
    var canDecide = hasPermission('AlEhsan::users_gov_id_view') && hasPermission('AlEhsan::users_edit');
    var frontUrl = resolveGovIdImageUrl(
      user.govIdImageUrl,
      '/api/profile/gov-id/image/' + encodeURIComponent(user.id) + '?side=front'
    );
    var backUrl = resolveGovIdImageUrl(
      user.govIdBackImageUrl,
      '/api/profile/gov-id/image/' + encodeURIComponent(user.id) + '?side=back'
    );

    var typeLbl = getGovIdTypeLabel(user.govIdType) || AE.t('Government ID', 'سرکاری شناختی کارڈ');
    var last4Html = user.govIdLast4
      ? '<bdi dir="ltr">&bull;&bull;&bull;&bull; ' + AE.esc(user.govIdLast4) + '</bdi>'
      : '<span class="ae-muted">' + AE.esc(AE.t('Not recorded', 'درج نہیں')) + '</span>';

    var savedCityState = [];
    if (user.city) savedCityState.push(AE.esc(user.city));
    if (user.state) savedCityState.push(AE.esc(user.state));
    if (user.postalCode) savedCityState.push('<bdi dir="ltr">' + AE.esc(user.postalCode) + '</bdi>');

    var savedAddressFull = formatAddressHtml(user);

    var reviewControlsHtml = canDecide
      ? '<div class="ae-admin-panel" style="margin-top:4px;">' +
          '<div class="ae-form-field">' +
            '<label class="ae-form-label" for="ae-govid-reject-reason">' + AE.esc(AE.t('Rejection Reason (optional, shown to member if rejected)', 'مسترد کرنے کی وجہ (اختیاری، مسترد ہونے پر رکن کو دکھائی جائے گی)')) + '</label>' +
            '<textarea id="ae-govid-reject-reason" rows="2" maxlength="240" placeholder="' + AE.esc(AE.t('e.g. Photo is blurry, glare covers address, or corners are cut off...', 'مثلاً تصویر دھندلی ہے، پتہ واضح نہیں، یا کارڈ کے کونے کٹے ہوئے ہیں...')) + '"></textarea>' +
          '</div>' +
          '<div id="ae-govid-review-err" class="ae-auth-alert is-danger" style="margin-top:10px;" hidden></div>' +
          '<div class="ae-admin-sheet-actions">' +
            '<button type="button" class="ae-btn ae-btn-emerald" id="ae-govid-approve-btn">' +
              ico('check', 16) + '<span>' + AE.esc(AE.t('Approve Government ID', 'سرکاری شناختی کارڈ منظور کریں')) + '</span>' +
            '</button>' +
            '<button type="button" class="ae-btn ae-btn-danger" id="ae-govid-reject-btn">' +
              ico('warn', 16) + '<span>' + AE.esc(AE.t('Reject & Request Clearer ID', 'مسترد کریں اور واضح کارڈ طلب کریں')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>'
      : '<div class="ae-auth-alert is-warn">' +
          AE.esc(AE.t(
            'View-only access: AlEhsan::users_edit permission is required to approve or reject Government IDs.',
            'صرف معائنہ: سرکاری شناختی کارڈ منظور یا مسترد کرنے کے لیے AlEhsan::users_edit اجازت درکار ہے۔'
          )) +
        '</div>' +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-govid-close-btn">' + AE.esc(AE.t('Close', 'بند کریں')) + '</button>' +
        '</div>';

    var sheetHtml =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div class="ae-admin-badges">' +
          renderGovIdStatusBadgeHtml(user.govIdStatus) +
          '<span class="ae-admin-chip">' + AE.esc(typeLbl) + '</span>' +
          (user.govIdLast4 ? '<span class="ae-admin-chip">' + last4Html + '</span>' : '') +
          (user.govIdUpdatedAt ? '<span class="ae-admin-chip">' + AE.esc(AE.t('Updated:', 'اپڈیٹ:')) + ' <bdi dir="ltr">' + AE.esc(formatDateTime(user.govIdUpdatedAt)) + '</bdi></span>' : '') +
        '</div>' +
        (user.govIdStatus === 'rejected' && user.govIdRejectReason
          ? '<div class="ae-auth-alert is-danger"><strong>' + AE.esc(AE.t('Previous Rejection Reason:', 'سابقہ مستردگی کی وجہ:')) + '</strong> ' + AE.esc(user.govIdRejectReason) + '</div>'
          : '') +
        '<div class="ae-govid-review-grid">' +
          '<div class="ae-govid-images-col">' +
            '<div class="ae-govid-img-card">' +
              '<div class="ae-govid-img-label">' + AE.esc(AE.t('Government ID Front', 'سرکاری شناختی کارڈ (سامنے)')) + '</div>' +
              (frontUrl
                ? '<img id="ae-govid-front-img" class="ae-govid-review-img" src="' + AE.esc(frontUrl) + '" alt="' + AE.esc(AE.t('Government ID Front', 'سرکاری شناختی کارڈ (سامنے)')) + '" decoding="async">' +
                  '<div id="ae-govid-front-err" class="ae-auth-alert is-danger" hidden>' + AE.esc(AE.t('Could not load Government ID front image. Verify your session and try again.', 'سرکاری شناختی کارڈ کی سامنے کی تصویر لوڈ نہ ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔')) + '</div>'
                : '<div class="ae-auth-alert is-warn">' + AE.esc(AE.t('Front image URL is unavailable.', 'سامنے کی تصویر دستیاب نہیں ہے۔')) + '</div>') +
            '</div>' +
            (backUrl
              ? '<div id="ae-govid-back-wrap" class="ae-govid-img-card">' +
                  '<div class="ae-govid-img-label">' + AE.esc(AE.t('Government ID Back (Optional)', 'سرکاری شناختی کارڈ (پیچھے، اختیاری)')) + '</div>' +
                  '<img id="ae-govid-back-img" class="ae-govid-review-img" src="' + AE.esc(backUrl) + '" alt="' + AE.esc(AE.t('Government ID Back', 'سرکاری شناختی کارڈ (پیچھے)')) + '" decoding="async">' +
                '</div>'
              : '') +
          '</div>' +
          '<div class="ae-admin-panel">' +
            '<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">' +
              renderAvatarHtml(user, 48) +
              '<div style="min-width:0;">' +
                '<div style="font-weight:700;color:var(--text);">' + AE.esc(AE.t('Saved Profile for Comparison', 'موازنہ کے لیے محفوظ پروفائل')) + '</div>' +
                '<div class="ae-muted" style="font-size:0.8rem;"><bdi dir="ltr">' + AE.esc(user.email) + '</bdi></div>' +
              '</div>' +
            '</div>' +
            '<div class="ae-govid-detail-list">' +
              '<div class="ae-govid-detail-row">' +
                '<span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Full Name', 'مکمل نام')) + '</span>' +
                '<span class="ae-govid-detail-val">' + AE.esc(user.displayName || AE.t('Not provided', 'درج نہیں')) + '</span>' +
              '</div>' +
              '<div class="ae-govid-detail-row">' +
                '<span class="ae-govid-detail-lbl">' + AE.esc(AE.t('ID Type & Last 4', 'شناختی قسم اور آخری 4 ہندسے')) + '</span>' +
                '<span class="ae-govid-detail-val">' + AE.esc(typeLbl) + ' &middot; ' + last4Html + '</span>' +
              '</div>' +
              '<div class="ae-govid-detail-row">' +
                '<span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Saved Address', 'محفوظ شدہ پتہ')) + '</span>' +
                '<span class="ae-govid-detail-val">' +
                  (savedAddressFull
                    ? savedAddressFull
                    : '<span class="ae-muted">' + AE.esc(AE.t('Address not completed yet', 'پتہ ابھی مکمل نہیں ہوا')) + '</span>') +
                '</span>' +
              '</div>' +
              (savedCityState.length
                ? '<div class="ae-govid-detail-row">' +
                    '<span class="ae-govid-detail-lbl">' + AE.esc(AE.t('City / State / Postal', 'شہر / ریاست / پوسٹل کوڈ')) + '</span>' +
                    '<span class="ae-govid-detail-val">' + savedCityState.join(', ') + '</span>' +
                  '</div>'
                : '') +
              (user.countryName || user.countryCode
                ? '<div class="ae-govid-detail-row">' +
                    '<span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Country', 'ملک')) + '</span>' +
                    '<span class="ae-govid-detail-val">' + AE.esc(user.countryName || user.countryCode) + '</span>' +
                  '</div>'
                : '') +
              (user.phone
                ? '<div class="ae-govid-detail-row">' +
                    '<span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Phone', 'فون نمبر')) + '</span>' +
                    '<span class="ae-govid-detail-val"><bdi dir="ltr">' + AE.esc(user.phone) + '</bdi></span>' +
                  '</div>'
                : '') +
              '<div class="ae-govid-detail-row">' +
                '<span class="ae-govid-detail-lbl">' + AE.esc(AE.t('User ID', 'صارف آئی ڈی')) + '</span>' +
                '<span class="ae-govid-detail-val"><bdi dir="ltr">' + AE.esc(user.id) + '</bdi></span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        reviewControlsHtml +
      '</div>';

    AE.openSheet(AE.t('Review Government ID', 'سرکاری شناختی کارڈ کا جائزہ'), sheetHtml, function (bodyEl) {
      bindAvatarFallbacks(bodyEl);

      function loadProtectedGovIdImg(imgEl, url, onFail) {
        if (!imgEl || !url) return;
        var triedBearer = false;
        function tryBearerFetch() {
          if (triedBearer) { if (onFail) onFail(); return; }
          triedBearer = true;
          var isAnd = Boolean(global.AndroidBridge) || (global.location && global.location.hostname === 'appassets.androidplatform.net');
          var tok = '';
          if (isAnd) {
            try {
              if (global.AndroidBridge && typeof global.AndroidBridge.loadAuthToken === 'function') {
                tok = String(global.AndroidBridge.loadAuthToken() || '').trim();
              }
            } catch (_) {}
          }
          var headers = tok ? { Authorization: 'Bearer ' + tok } : {};
          global.fetch(url, { method: 'GET', headers: headers, credentials: isAnd ? 'omit' : 'same-origin' })
            .then(function (r) { return r && r.ok ? r.blob() : null; })
            .then(function (blob) {
              if (!blob || !document.contains(imgEl)) { if (onFail) onFail(); return; }
              var objUrl = URL.createObjectURL(blob);
              imgEl.hidden = false;
              imgEl.src = objUrl;
              imgEl.addEventListener('load', function () {
                setTimeout(function () { try { URL.revokeObjectURL(objUrl); } catch (_) {} }, 15000);
              }, { once: true });
            })
            .catch(function () { if (onFail) onFail(); });
        }
        imgEl.addEventListener('error', tryBearerFetch);
        if (imgEl.complete && imgEl.naturalWidth === 0) {
          tryBearerFetch();
        }
      }

      var frontImg = bodyEl.querySelector('#ae-govid-front-img');
      var frontErr = bodyEl.querySelector('#ae-govid-front-err');
      if (frontImg && frontErr) {
        loadProtectedGovIdImg(frontImg, frontUrl, function () {
          frontImg.hidden = true;
          frontErr.hidden = false;
        });
      }

      var backImg = bodyEl.querySelector('#ae-govid-back-img');
      var backWrap = bodyEl.querySelector('#ae-govid-back-wrap');
      if (backImg && backWrap) {
        loadProtectedGovIdImg(backImg, backUrl, function () {
          backWrap.hidden = true;
        });
      }

      var closeBtn = bodyEl.querySelector('#ae-govid-close-btn');
      if (closeBtn) closeBtn.addEventListener('click', function () { AE.closeSheet(); });

      if (!canDecide) return;

      var errEl = bodyEl.querySelector('#ae-govid-review-err');
      var reasonEl = bodyEl.querySelector('#ae-govid-reject-reason');
      var approveBtn = bodyEl.querySelector('#ae-govid-approve-btn');
      var rejectBtn = bodyEl.querySelector('#ae-govid-reject-btn');

      function submitDecision(decision) {
        if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
        var reasonVal = reasonEl ? String(reasonEl.value || '').trim() : '';
        var body = {
          userId: user.id,
          action: 'review_gov_id',
          decision: decision
        };
        if (decision === 'rejected' && reasonVal) {
          body.reason = reasonVal;
        }
        if (approveBtn) approveBtn.disabled = true;
        if (rejectBtn) rejectBtn.disabled = true;

        apiCall('/api/admin/users', { method: 'PATCH', body: body }).then(function (res) {
          if (approveBtn) approveBtn.disabled = false;
          if (rejectBtn) rejectBtn.disabled = false;
          if (!res.ok || !res.data || res.data.ok === false) {
            if (errEl) {
              errEl.textContent = extractError(res, 'Could not submit Government ID review.', 'سرکاری شناختی کارڈ کا فیصلہ محفوظ نہیں ہو سکا۔');
              errEl.hidden = false;
            }
            return;
          }
          AE.closeSheet();
          AE.toast(decision === 'verified'
            ? AE.t('Government ID approved.', 'سرکاری شناختی کارڈ منظور ہو گیا۔')
            : AE.t('Government ID rejected. Member will be asked to upload a clearer ID.', 'سرکاری شناختی کارڈ مسترد کر دیا گیا۔ رکن سے واضح کارڈ طلب کیا جائے گا۔'));
          loadUsers(true);
          if (state.dashboard.loaded) loadDashboard(true);
          var actor = normUser(getActor());
          if (actor && actor.id === user.id && auth() && typeof auth().refreshMe === 'function') {
            auth().refreshMe();
          }
        });
      }

      if (approveBtn) {
        approveBtn.addEventListener('click', function () { submitDecision('verified'); });
      }
      if (rejectBtn) {
        rejectBtn.addEventListener('click', function () { submitDecision('rejected'); });
      }
    });
  }

  // --- Sheet: Assign Roles ---
  function openAssignRolesSheet(user) {
    var ensure = state.roles.loaded ? Promise.resolve(state.roles.items) : loadRoles(true, true);
    ensure.then(function (rolesList) {
      var list = (rolesList && rolesList.length) ? rolesList : state.roles.items;
      var actorSuper = isSuperAdmin();
      var actorPriority = getActorPriority();
      var currentRoleIds = {};
      var hadSuper = false;
      for (var i = 0; i < user.roles.length; i++) {
        currentRoleIds[user.roles[i].id] = true;
        currentRoleIds[user.roles[i].slug] = true;
        if (user.roles[i].slug === 'super_admin' || user.roles[i].resourceAccess === 'all') hadSuper = true;
      }

      var rowsHtml = '';
      if (!list.length) {
        rowsHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No roles available to assign.', 'تفویض کے لیے کوئی رول دستیاب نہیں ہے۔')) + '</div>';
      } else {
        for (var j = 0; j < list.length; j++) {
          var r = list[j];
          var checked = Boolean(currentRoleIds[r.id] || currentRoleIds[r.slug]);
          var isSuperRole = r.slug === 'super_admin' || r.resourceAccess === 'all';
          var disabled = (!actorSuper && (isSuperRole || r.priority >= actorPriority));
          var accessTxt = r.resourceAccess === 'all'
            ? AE.t('All Resources', 'تمام اختیارات')
            : AE.t('Custom (' + r.permissions.length + ' permissions)', 'کسٹم (' + r.permissions.length + ' اختیارات)');
          rowsHtml +=
            '<label class="ae-admin-role-opt' + (disabled ? ' is-disabled' : '') + '">' +
              '<input type="checkbox" class="ae-acl-cb" data-assign-role-id="' + AE.esc(r.id) + '" data-assign-role-slug="' + AE.esc(r.slug) + '"' +
                (checked ? ' checked' : '') + (disabled ? ' disabled' : '') + '>' +
              '<div class="ae-acl-node-copy">' +
                '<div class="ae-acl-node-title">' +
                  '<span class="ae-acl-node-label" style="flex:0 1 auto;">' + AE.esc(AE.t(r.name, r.nameUr || r.name)) + '</span>' +
                  '<span class="ae-badge ' + (isSuperRole ? 'ae-badge-gold' : 'ae-badge-emerald') + '">' + AE.esc(accessTxt) + '</span>' +
                  '<span class="ae-badge" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('Priority ' + r.priority, 'ترجیح ' + r.priority)) + '</span>' +
                '</div>' +
                '<div class="ae-acl-node-desc">' +
                  '<bdi dir="ltr">' + AE.esc(r.slug) + '</bdi>' +
                  (r.description ? ' - ' + AE.esc(r.description) : '') +
                  (disabled ? ' (' + AE.esc(AE.t('Requires higher privilege', 'اعلیٰ اختیار درکار ہے')) + ')' : '') +
                '</div>' +
              '</div>' +
            '</label>';
        }
      }

      var sheetHtml =
        '<div style="margin-bottom:12px;">' +
          '<div style="font-weight:700;color:var(--text);">' + AE.esc(user.displayName || user.email) + '</div>' +
          '<div class="ae-muted" style="font-size:0.86rem;"><bdi dir="ltr">' + AE.esc(user.email) + '</bdi></div>' +
        '</div>' +
        '<div id="ae-assign-super-warn" class="ae-auth-alert is-warn" style="margin-bottom:12px;" hidden>' +
          AE.esc(AE.t(
            'Warning: Removing Super Admin from this account will be blocked if this is the last Super Admin. Verify another Super Admin exists.',
            'انتباہ: اگر یہ آخری سپر ایڈمن اکاؤنٹ ہے تو سپر ایڈمن رول ہٹانا روک دیا جائے گا۔ براہِ کرم یقینی بنائیں کہ کوئی دوسرا سپر ایڈمن موجود ہے۔'
          )) +
        '</div>' +
        '<div id="ae-assign-err" class="ae-auth-alert is-danger" style="margin-bottom:12px;" hidden></div>' +
        '<div>' + rowsHtml + '</div>' +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-assign-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ae-btn-primary" id="ae-assign-save">' + ico('check', 16) + '<span>' + AE.esc(AE.t('Save Assigned Roles', 'رولز محفوظ کریں')) + '</span></button>' +
        '</div>';

      AE.openSheet(AE.t('Assign Roles', 'رولز تفویض کریں'), sheetHtml, function (bodyEl) {
        var warnEl = bodyEl.querySelector('#ae-assign-super-warn');
        var errEl = bodyEl.querySelector('#ae-assign-err');
        var saveBtn = bodyEl.querySelector('#ae-assign-save');
        var cancelBtn = bodyEl.querySelector('#ae-assign-cancel');

        function updateSuperWarn() {
          if (!warnEl || !hadSuper) return;
          var superCb = bodyEl.querySelector('input[data-assign-role-slug="super_admin"]');
          warnEl.hidden = !(superCb && !superCb.checked);
        }

        bodyEl.addEventListener('change', updateSuperWarn);
        updateSuperWarn();

        if (cancelBtn) cancelBtn.addEventListener('click', function () { AE.closeSheet(); });
        if (saveBtn) {
          saveBtn.addEventListener('click', function () {
            var cbs = bodyEl.querySelectorAll('input[data-assign-role-id]');
            var roleIds = [];
            for (var k = 0; k < cbs.length; k++) {
              if (cbs[k].checked) roleIds.push(cbs[k].getAttribute('data-assign-role-id'));
            }
            if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
            saveBtn.disabled = true;
            apiCall('/api/admin/users', {
              method: 'PATCH',
              body: { userId: user.id, action: 'assign_roles', roleIds: roleIds }
            }).then(function (res) {
              saveBtn.disabled = false;
              if (!res.ok || !res.data || res.data.ok === false) {
                if (errEl) {
                  errEl.textContent = extractError(res, 'Could not update user roles.', 'صارف کے رولز اپڈیٹ نہیں ہو سکے۔');
                  errEl.hidden = false;
                }
                return;
              }
              AE.closeSheet();
              AE.toast(AE.t('User roles updated.', 'صارف کے رولز اپڈیٹ ہو گئے۔'));
              var actor = normUser(getActor());
              if (actor && actor.id === user.id && auth() && typeof auth().refreshMe === 'function') {
                auth().refreshMe().then(function () { rerenderAdminView(); });
              } else {
                loadUsers(true);
                if (state.roles.loaded) loadRoles(true, true);
              }
            });
          });
        }
      });
    });
  }

  // --- Sheet: Edit Profile / Clear Selfie ---
  function renderFallbackAddressFields(prefix, u) {
    var p = AE.esc(prefix);
    return (
      '<div class="ae-form-grid">' +
        '<div class="ae-form-field is-full"><label class="ae-form-label" for="' + p + '-fullName">' + AE.esc(AE.t('Display Name', 'پورا نام')) + '</label>' +
          '<input type="text" id="' + p + '-fullName" class="ae-input" value="' + AE.esc(u.displayName || '') + '"></div>' +
        '<div class="ae-form-field is-full"><label class="ae-form-label" for="' + p + '-line1">' + AE.esc(AE.t('Address Line 1', 'پتہ لائن 1')) + '</label>' +
          '<input type="text" id="' + p + '-line1" class="ae-input" value="' + AE.esc(u.addressLine1 || '') + '"></div>' +
        '<div class="ae-form-field is-full"><label class="ae-form-label" for="' + p + '-line2">' + AE.esc(AE.t('Address Line 2 (Optional)', 'پتہ لائن 2 (اختیاری)')) + '</label>' +
          '<input type="text" id="' + p + '-line2" class="ae-input" value="' + AE.esc(u.addressLine2 || '') + '"></div>' +
        '<div class="ae-form-field"><label class="ae-form-label" for="' + p + '-city">' + AE.esc(AE.t('City', 'شہر')) + '</label>' +
          '<input type="text" id="' + p + '-city" class="ae-input" value="' + AE.esc(u.city || '') + '"></div>' +
        '<div class="ae-form-field"><label class="ae-form-label" for="' + p + '-state">' + AE.esc(AE.t('State / Province', 'صوبہ / ریاست')) + '</label>' +
          '<input type="text" id="' + p + '-state" class="ae-input" value="' + AE.esc(u.state || '') + '"></div>' +
        '<div class="ae-form-field"><label class="ae-form-label" for="' + p + '-postal">' + AE.esc(AE.t('Postal Code', 'پوسٹل کوڈ')) + '</label>' +
          '<input type="text" dir="ltr" id="' + p + '-postal" class="ae-input" value="' + AE.esc(u.postalCode || '') + '"></div>' +
        '<div class="ae-form-field"><label class="ae-form-label" for="' + p + '-country-code">' + AE.esc(AE.t('Country Code', 'ملک کوڈ')) + '</label>' +
          '<input type="text" dir="ltr" id="' + p + '-country-code" class="ae-input" maxlength="2" value="' + AE.esc(u.countryCode || '') + '"></div>' +
        '<div class="ae-form-field"><label class="ae-form-label" for="' + p + '-country-name">' + AE.esc(AE.t('Country Name', 'ملک کا نام')) + '</label>' +
          '<input type="text" id="' + p + '-country-name" class="ae-input" value="' + AE.esc(u.countryName || '') + '"></div>' +
        '<div class="ae-form-field"><label class="ae-form-label" for="' + p + '-phone">' + AE.esc(AE.t('Phone', 'فون نمبر')) + '</label>' +
          '<input type="tel" dir="ltr" id="' + p + '-phone" class="ae-input" value="' + AE.esc(u.phone || '') + '"></div>' +
      '</div>'
    );
  }

  function readFallbackAddressValues(root, prefix) {
    function v(suf) {
      var el = root.querySelector('#' + prefix + '-' + suf);
      return el ? String(el.value || '').trim() : '';
    }
    return {
      displayName: v('fullName'),
      addressLine1: v('line1'),
      addressLine2: v('line2'),
      city: v('city'),
      state: v('state'),
      postalCode: v('postal'),
      countryCode: v('country-code').toUpperCase(),
      countryName: v('country-name'),
      phone: v('phone')
    };
  }

  function openEditUserSheet(user) {
    var prefix = 'ae-adm-edit';
    var a = auth();
    var useAuthAddr = Boolean(a && typeof a.renderAddressFormFields === 'function' && typeof a.readAddressFormValues === 'function');
    var addrFieldsHtml = useAuthAddr ? a.renderAddressFormFields(prefix, user) : renderFallbackAddressFields(prefix, user);

    var sheetHtml =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div style="display:flex;align-items:center;gap:12px;">' +
          renderAvatarHtml(user, 56) +
          '<div>' +
            '<div style="font-weight:700;color:var(--text);">' + AE.esc(user.displayName || AE.t('Unnamed Member', 'بے نام رکن')) + '</div>' +
            '<div class="ae-muted" style="font-size:0.86rem;"><bdi dir="ltr">' + AE.esc(user.email) + '</bdi></div>' +
          '</div>' +
        '</div>' +
        '<div id="ae-edit-u-err" class="ae-auth-alert is-danger" hidden></div>' +
        addrFieldsHtml +
        '<label class="ae-admin-role-opt" style="margin-bottom:0;border-color:var(--warn);"' + (user.gender === 'female' && !user.selfieVerified ? ' hidden' : '') + '>' +
          '<input type="checkbox" id="ae-edit-u-clear-selfie" class="ae-acl-cb">' +
          '<div class="ae-acl-node-copy">' +
            '<div class="ae-acl-node-title" style="color:var(--warn);font-weight:700;">' + AE.esc(AE.t('Clear Stored Live Selfie', 'محفوظ شدہ لائیو سیلفی صاف کریں')) + '</div>' +
            '<div class="ae-acl-node-desc">' + AE.esc(AE.t("Removes the stored selfie image. Male Saalik can retake a live selfie anytime in Profile for I'tikaf registration.", 'محفوظ شدہ سیلفی ہٹا دی جائے گی۔ مرد سالک اعتکاف کی رجسٹریشن کے لیے پروفائل میں دوبارہ لائیو سیلفی لے سکتے ہیں۔')) + '</div>' +
          '</div>' +
        '</label>' +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-edit-u-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ae-btn-primary" id="ae-edit-u-save">' + ico('check', 16) + '<span>' + AE.esc(AE.t('Save Changes', 'تبدیلیاں محفوظ کریں')) + '</span></button>' +
        '</div>' +
      '</div>';

    AE.openSheet(AE.t('Edit User Profile', 'صارف پروفائل میں ترمیم'), sheetHtml, function (bodyEl) {
      bindAvatarFallbacks(bodyEl);
      if (useAuthAddr && typeof a.bindAddressFormEnhancements === 'function') {
        try { a.bindAddressFormEnhancements(bodyEl, prefix); } catch (_) {}
      }
      var errEl = bodyEl.querySelector('#ae-edit-u-err');
      var saveBtn = bodyEl.querySelector('#ae-edit-u-save');
      var cancelBtn = bodyEl.querySelector('#ae-edit-u-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { AE.closeSheet(); });
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
          var clearCb = bodyEl.querySelector('#ae-edit-u-clear-selfie');
          var clearSelfie = Boolean(clearCb && clearCb.checked);
          var addrVals = useAuthAddr ? (a.readAddressFormValues(prefix) || {}) : readFallbackAddressValues(bodyEl, prefix);
          var displayName = String(addrVals.displayName || addrVals.fullName || '').trim();

          var userHadAddress = Boolean(user.addressLine1 || user.city || user.state || user.postalCode);
          var formHasAddressInput = Boolean(
            addrVals.addressLine1 || addrVals.addressLine2 || addrVals.state || addrVals.postalCode || addrVals.phone ||
            (addrVals.city && addrVals.city !== user.city) ||
            (addrVals.gender && addrVals.gender !== user.gender)
          );
          var shouldValidateFullAddress = userHadAddress || formHasAddressInput || !clearSelfie;

          if (shouldValidateFullAddress && a && typeof a.validateAddressValues === 'function') {
            var vRes = a.validateAddressValues(addrVals);
            if (vRes === false || (typeof vRes === 'string' && vRes) || (vRes && typeof vRes === 'object' && vRes.ok === false)) {
              var vMsg = (typeof vRes === 'string')
                ? vRes
                : (vRes && (vRes.messageEn || vRes.messageUr)
                    ? AE.t(vRes.messageEn || vRes.messageUr, vRes.messageUr || vRes.messageEn)
                    : ((vRes && (vRes.error || (Array.isArray(vRes.errors) ? vRes.errors.join(', ') : ''))) || AE.t('Please check the address fields.', 'براہِ کرم پتے کے خانوں کی جانچ کریں۔')));
              if (errEl) { errEl.textContent = vMsg; errEl.hidden = false; }
              if (vRes && vRes.field) {
                var fEl = bodyEl.querySelector('#' + prefix + '-' + vRes.field);
                if (fEl && typeof fEl.focus === 'function') fEl.focus();
              }
              return;
            }
          }

          var isFemaleEdit = String(addrVals.gender || '').trim().toLowerCase() === 'female';
          var payload = {
            userId: user.id,
            action: 'edit_profile',
            clearSelfie: clearSelfie
          };
          if (addrVals.gender !== undefined) payload.gender = addrVals.gender;
          if (displayName) payload.displayName = displayName;
          if (isFemaleEdit) {
            payload.addressLine1 = '';
            payload.addressLine2 = '';
            payload.postalCode = '';
            payload.countryCode = '';
            payload.countryName = '';
            payload.phone = '';
            if (addrVals.city) payload.city = addrVals.city;
            if (addrVals.state) payload.state = addrVals.state;
          } else {
            if (addrVals.addressLine1) payload.addressLine1 = addrVals.addressLine1;
            if (addrVals.addressLine2 || user.addressLine2) payload.addressLine2 = addrVals.addressLine2 || '';
            if (addrVals.city) payload.city = addrVals.city;
            if (addrVals.state) payload.state = addrVals.state;
            if (addrVals.postalCode) payload.postalCode = addrVals.postalCode;
            if (addrVals.countryCode && (addrVals.addressLine1 || userHadAddress)) payload.countryCode = addrVals.countryCode;
            if (addrVals.countryName && (addrVals.addressLine1 || userHadAddress)) payload.countryName = addrVals.countryName;
            if (addrVals.phone || user.phone) payload.phone = addrVals.phone || '';
          }

          saveBtn.disabled = true;
          apiCall('/api/admin/users', { method: 'PATCH', body: payload }).then(function (res) {
            saveBtn.disabled = false;
            if (!res.ok || !res.data || res.data.ok === false) {
              if (errEl) {
                errEl.textContent = extractError(res, 'Could not update user profile.', 'صارف کا پروفائل اپڈیٹ نہیں ہو سکا۔');
                errEl.hidden = false;
              }
              return;
            }
            AE.closeSheet();
            AE.toast(clearSelfie
              ? AE.t('Profile updated and selfie cleared.', 'پروفائل اپڈیٹ ہو گیا اور سیلفی صاف کر دی گئی۔')
              : AE.t('User profile updated.', 'صارف کا پروفائل اپڈیٹ ہو گیا۔'));
            loadUsers(true);
            var actor = normUser(getActor());
            if (actor && actor.id === user.id && auth() && typeof auth().refreshMe === 'function') {
              auth().refreshMe();
            }
          });
        });
      }
    });
  }

  // --- Sheet: Suspend / Unsuspend ---
  function openToggleSuspendSheet(user) {
    var suspending = !user.isSuspended;
    var title = suspending
      ? AE.t('Suspend User Account', 'صارف اکاؤنٹ معطل کریں')
      : AE.t('Unsuspend User Account', 'صارف اکاؤنٹ بحال کریں');

    var sheetHtml =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div>' +
          '<div style="font-weight:700;color:var(--text);">' + AE.esc(user.displayName || user.email) + '</div>' +
          '<div class="ae-muted" style="font-size:0.86rem;"><bdi dir="ltr">' + AE.esc(user.email) + '</bdi></div>' +
        '</div>' +
        '<div id="ae-susp-err" class="ae-auth-alert is-danger" hidden></div>' +
        (suspending
          ? '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-susp-reason">' + AE.esc(AE.t('Reason for Suspension', 'معطلی کی وجہ')) + '</label>' +
              '<textarea id="ae-susp-reason" rows="3" placeholder="' + AE.esc(AE.t('Enter reason visible in audit log and status notice...', 'آڈٹ لاگ اور اطلاع کے لیے وجہ درج کریں...')) + '"></textarea>' +
            '</div>'
          : '<div class="ae-auth-alert is-warn">' +
              AE.esc(AE.t('This will restore active access for this member.', 'اس سے اس رکن کی فعال رسائی بحال ہو جائے گی۔')) +
              (user.suspendedReason ? ' (' + AE.esc(AE.t('Previous reason: ', 'سابقہ وجہ: ') + user.suspendedReason) + ')' : '') +
            '</div>') +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-susp-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ' + (suspending ? 'ae-btn-danger' : 'ae-btn-emerald') + '" id="ae-susp-confirm">' +
            ico(suspending ? 'ban' : 'check', 16) +
            '<span>' + AE.esc(suspending ? AE.t('Confirm Suspension', 'معطلی کی تصدیق کریں') : AE.t('Restore Active Account', 'اکاؤنٹ بحال کریں')) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    AE.openSheet(title, sheetHtml, function (bodyEl) {
      var errEl = bodyEl.querySelector('#ae-susp-err');
      var cancelBtn = bodyEl.querySelector('#ae-susp-cancel');
      var confirmBtn = bodyEl.querySelector('#ae-susp-confirm');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { AE.closeSheet(); });
      if (confirmBtn) {
        confirmBtn.addEventListener('click', function () {
          if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
          var reasonEl = bodyEl.querySelector('#ae-susp-reason');
          var body = suspending
            ? { userId: user.id, action: 'suspend', reason: reasonEl ? String(reasonEl.value || '').trim() : '' }
            : { userId: user.id, action: 'unsuspend' };
          confirmBtn.disabled = true;
          apiCall('/api/admin/users', { method: 'PATCH', body: body }).then(function (res) {
            confirmBtn.disabled = false;
            if (!res.ok || !res.data || res.data.ok === false) {
              if (errEl) {
                errEl.textContent = extractError(res, 'Could not update user status.', 'صارف کا اسٹیٹس تبدیل نہیں ہو سکا۔');
                errEl.hidden = false;
              }
              return;
            }
            AE.closeSheet();
            AE.toast(suspending
              ? AE.t('User account suspended.', 'صارف اکاؤنٹ معطل کر دیا گیا۔')
              : AE.t('User account restored.', 'صارف اکاؤنٹ بحال کر دیا گیا۔'));
            loadUsers(true);
            if (state.dashboard.loaded) loadDashboard(true);
          });
        });
      }
    });
  }

  // --- Sheet: 2-Step Delete User Confirmation ---
  function openDeleteUserSheet(user) {
    var sheetHtml =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div class="ae-danger-confirm-box">' +
          '<div style="font-weight:700;color:var(--danger);">' + AE.esc(AE.t('Irreversible Account Removal', 'ناقابلِ واپسی اکاؤنٹ حذف شدگی')) + '</div>' +
          '<div style="font-size:0.88rem;color:var(--text);">' + AE.esc(AE.t(
            'Permanent deletion cannot be undone. Sessions, role assignments, and profile records for this user will be removed.',
            'مستقل حذف شدگی کو واپس نہیں کیا جا سکتا۔ اس صارف کے سیشنز، رولز اور پروفائل ریکارڈ حذف ہو جائیں گے۔'
          )) + '</div>' +
        '</div>' +
        '<div class="ae-admin-panel">' +
          '<div style="font-weight:700;color:var(--text);">' + AE.esc(user.displayName || AE.t('Unnamed Member', 'بے نام رکن')) + '</div>' +
          '<div class="ae-muted" style="font-size:0.86rem;"><bdi dir="ltr">' + AE.esc(user.email) + '</bdi></div>' +
          '<div class="ae-acl-node-code" style="margin-top:4px;">ID: <bdi dir="ltr">' + AE.esc(user.id) + '</bdi></div>' +
        '</div>' +
        '<div id="ae-del-u-err" class="ae-auth-alert is-danger" hidden></div>' +
        '<div id="ae-del-u-step1">' +
          '<label class="ae-admin-role-opt">' +
            '<input type="checkbox" id="ae-del-u-ack" class="ae-acl-cb">' +
            '<div class="ae-acl-node-copy">' +
              '<div class="ae-acl-node-title">' + AE.esc(AE.t('Step 1: I understand this user deletion is permanent.', 'مرحلہ 1: میں سمجھتا ہوں کہ یہ حذف شدگی مستقل ہے۔')) + '</div>' +
            '</div>' +
          '</label>' +
          '<div class="ae-admin-sheet-actions">' +
            '<button type="button" class="ae-btn ae-btn-outline" data-del-cancel="1">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
            '<button type="button" class="ae-btn ae-btn-danger" id="ae-del-u-next" disabled>' + AE.esc(AE.t('Continue to Final Confirmation', 'آخری تصدیق پر جائیں')) + '</button>' +
          '</div>' +
        '</div>' +
        '<div id="ae-del-u-step2" hidden>' +
          '<p style="margin:0 0 12px;font-weight:700;color:var(--danger);">' +
            AE.esc(AE.t('Step 2: Confirm permanent removal of ', 'مرحلہ 2: مستقل حذف کرنے کی تصدیق کریں: ')) +
            '<bdi dir="ltr">' + AE.esc(user.email) + '</bdi>' +
          '</p>' +
          '<div class="ae-admin-sheet-actions">' +
            '<button type="button" class="ae-btn ae-btn-outline" id="ae-del-u-back">' + AE.esc(AE.t('Back', 'واپس')) + '</button>' +
            '<button type="button" class="ae-btn ae-btn-danger" id="ae-del-u-confirm">' + ico('trash', 16) + '<span>' + AE.esc(AE.t('Permanently Delete User', 'صارف مستقل حذف کریں')) + '</span></button>' +
          '</div>' +
        '</div>' +
      '</div>';

    AE.openSheet(AE.t('Delete User Account', 'صارف اکاؤنٹ حذف کریں'), sheetHtml, function (bodyEl) {
      var ack = bodyEl.querySelector('#ae-del-u-ack');
      var nextBtn = bodyEl.querySelector('#ae-del-u-next');
      var step1 = bodyEl.querySelector('#ae-del-u-step1');
      var step2 = bodyEl.querySelector('#ae-del-u-step2');
      var backBtn = bodyEl.querySelector('#ae-del-u-back');
      var confirmBtn = bodyEl.querySelector('#ae-del-u-confirm');
      var errEl = bodyEl.querySelector('#ae-del-u-err');

      var cancels = bodyEl.querySelectorAll('[data-del-cancel="1"]');
      for (var i = 0; i < cancels.length; i++) {
        cancels[i].addEventListener('click', function () { AE.closeSheet(); });
      }
      if (ack && nextBtn) {
        ack.addEventListener('change', function () { nextBtn.disabled = !ack.checked; });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          if (step1) step1.hidden = true;
          if (step2) step2.hidden = false;
        });
      }
      if (backBtn) {
        backBtn.addEventListener('click', function () {
          if (step2) step2.hidden = true;
          if (step1) step1.hidden = false;
        });
      }
      if (confirmBtn) {
        confirmBtn.addEventListener('click', function () {
          if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
          confirmBtn.disabled = true;
          apiCall('/api/admin/users?id=' + encodeURIComponent(user.id), { method: 'DELETE' }).then(function (res) {
            confirmBtn.disabled = false;
            if (!res.ok || !res.data || res.data.ok === false) {
              if (errEl) {
                errEl.textContent = extractError(res, 'Could not delete user.', 'صارف حذف نہیں ہو سکا۔');
                errEl.hidden = false;
              }
              return;
            }
            AE.closeSheet();
            AE.toast(AE.t('User permanently deleted.', 'صارف مستقل طور پر حذف کر دیا گیا۔'));
            loadUsers(true);
            if (state.dashboard.loaded) loadDashboard(true);
          });
        });
      }
    });
  }

  // =========================================================================
  // 10. TAB 3: ROLES & ACL (SYSTEM > PERMISSIONS > USER ROLES)
  // =========================================================================
  function canManageRole(role) {
    if (!hasPermission('AlEhsan::rbac_roles_manage')) return false;
    if (!role) return true;
    if (isSuperAdmin()) return true;
    if (role.slug === 'super_admin' || role.resourceAccess === 'all') return false;
    if (role.priority >= getActorPriority()) return false;
    return true;
  }

  function openRoleEditor(mode, role) {
    var tree = getAclTree();
    var actorMaxPrio = isSuperAdmin() ? 999 : Math.max(20, getActorPriority() - 1);
    if (mode === 'create') {
      state.roles.editor = {
        mode: 'create',
        roleId: '',
        name: '',
        nameUr: '',
        slug: '',
        slugTouched: false,
        description: '',
        resourceAccess: 'custom',
        priority: Math.min(50, actorMaxPrio),
        isSystem: false,
        selectedSet: {},
        savedCustomPerms: [],
        saving: false,
        error: ''
      };
    } else if (role) {
      var editable = (mode === 'edit' && canManageRole(role));
      var selSet = expandRolePermSet(tree, role.permissions);
      state.roles.editor = {
        mode: editable ? 'edit' : 'view',
        roleId: role.id,
        name: role.name,
        nameUr: role.nameUr || '',
        slug: role.slug,
        slugTouched: true,
        description: role.description || '',
        resourceAccess: role.resourceAccess === 'all' ? 'all' : 'custom',
        priority: Number(role.priority || 20),
        isSystem: Boolean(role.isSystem),
        selectedSet: selSet,
        savedCustomPerms: Object.keys(selSet),
        saving: false,
        error: ''
      };
    }
    renderActiveTabBody();
    setTimeout(function () {
      var ed = state.container && state.container.querySelector('#ae-admin-role-editor');
      if (ed && typeof ed.scrollIntoView === 'function') {
        ed.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 30);
  }

  function renderAclTreeNodesHtml(nodes, ed, depth) {
    var html = '';
    var isAll = ed.resourceAccess === 'all';
    var readOnly = ed.mode === 'view';
    var actorSuper = isSuperAdmin();

    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var hasKids = Array.isArray(n.children) && n.children.length > 0;
      var title = AE.t(n.title, n.titleUr || n.title);
      var desc = AE.t(n.description, n.descriptionUr || n.description);

      if (hasKids) {
        var leafIds = collectLeafIds(n.children);
        var anyPermitted = false;
        for (var k = 0; k < leafIds.length; k++) {
          if (actorSuper || hasPermission(leafIds[k])) { anyPermitted = true; break; }
        }
        var groupDisabled = isAll || readOnly || !anyPermitted;
        html +=
          '<div class="ae-acl-node is-open" data-acl-group="' + AE.esc(n.id) + '">' +
            '<div class="ae-acl-group-head">' +
              '<button type="button" class="ae-acl-toggle" data-acl-toggle="1" aria-expanded="true" aria-label="' + AE.esc(AE.t('Toggle ' + title, title + ' کھولیں یا بند کریں')) + '">' +
                ico('chevron', 18) +
              '</button>' +
              '<label class="ae-acl-node-row' + (groupDisabled ? ' is-disabled' : '') + '">' +
                '<input type="checkbox" class="ae-acl-cb" data-acl-parent="' + AE.esc(n.id) + '"' + (groupDisabled ? ' disabled' : '') + '>' +
                '<div class="ae-acl-node-copy">' +
                  '<div class="ae-acl-node-title">' +
                    '<span class="ae-acl-node-label" style="flex:0 1 auto;">' + AE.esc(title) + '</span>' +
                    '<span class="ae-badge ae-badge-gold" data-acl-group-count="' + AE.esc(n.id) + '">0/' + leafIds.length + '</span>' +
                    (!anyPermitted && !actorSuper ? '<span class="ae-badge ae-badge-wajib">' + ico('lock', 12) + ' ' + AE.esc(AE.t('Requires higher permission', 'اعلیٰ اختیار درکار ہے')) + '</span>' : '') +
                  '</div>' +
                  (desc ? '<div class="ae-acl-node-desc">' + AE.esc(desc) + '</div>' : '') +
                '</div>' +
              '</label>' +
            '</div>' +
            '<div class="ae-acl-children">' +
              renderAclTreeNodesHtml(n.children, ed, (depth || 0) + 1) +
            '</div>' +
          '</div>';
      } else {
        var actorHasLeaf = actorSuper || hasPermission(n.id);
        var leafDisabled = isAll || readOnly || !actorHasLeaf;
        var leafChecked = isAll ? true : Boolean(ed.selectedSet[n.id]);
        html +=
          '<div class="ae-acl-node" data-acl-leaf="' + AE.esc(n.id) + '">' +
            '<label class="ae-acl-node-row' + (leafDisabled ? ' is-disabled' : '') + '">' +
              '<input type="checkbox" class="ae-acl-cb" data-acl-id="' + AE.esc(n.id) + '"' +
                (leafChecked ? ' checked' : '') +
                (leafDisabled ? ' disabled' : '') +
                (!actorHasLeaf ? ' data-acl-locked="1"' : '') + '>' +
              '<div class="ae-acl-node-copy">' +
                '<div class="ae-acl-node-title">' +
                  '<span class="ae-acl-node-label" style="flex:0 1 auto;">' + AE.esc(title) + '</span>' +
                  '<bdi dir="ltr" class="ae-acl-node-code">' + AE.esc(n.id) + '</bdi>' +
                  (!actorHasLeaf ? '<span class="ae-badge ae-badge-wajib">' + ico('lock', 12) + ' ' + AE.esc(AE.t('Requires higher permission', 'اعلیٰ اختیار درکار ہے')) + '</span>' : '') +
                '</div>' +
                (desc ? '<div class="ae-acl-node-desc">' + AE.esc(desc) + '</div>' : '') +
              '</div>' +
            '</label>' +
          '</div>';
      }
    }
    return html;
  }

  function syncAclTreeCheckboxes(editorEl) {
    if (!editorEl) return;
    var treeEl = editorEl.querySelector('.ae-acl-tree');
    if (!treeEl) return;
    var accessSel = editorEl.querySelector('#ae-role-resource-access');
    var isAll = accessSel && accessSel.value === 'all';
    treeEl.classList.toggle('is-all-access', Boolean(isAll));

    var groups = Array.prototype.slice.call(treeEl.querySelectorAll('.ae-acl-node[data-acl-group]')).reverse();
    for (var i = 0; i < groups.length; i++) {
      var grp = groups[i];
      var parentCb = grp.querySelector(':scope > .ae-acl-group-head input[data-acl-parent]');
      var leafCbs = grp.querySelectorAll('input[data-acl-id]');
      var checkedCount = 0;
      for (var j = 0; j < leafCbs.length; j++) {
        if (leafCbs[j].checked) checkedCount++;
      }
      if (parentCb) {
        if (isAll) {
          parentCb.checked = true;
          parentCb.indeterminate = false;
        } else if (leafCbs.length > 0 && checkedCount === leafCbs.length) {
          parentCb.checked = true;
          parentCb.indeterminate = false;
        } else if (checkedCount === 0) {
          parentCb.checked = false;
          parentCb.indeterminate = false;
        } else {
          parentCb.checked = false;
          parentCb.indeterminate = true;
        }
      }
      var countBadge = grp.querySelector(':scope > .ae-acl-group-head [data-acl-group-count]');
      if (countBadge) {
        countBadge.textContent = checkedCount + '/' + leafCbs.length;
      }
    }

    var allLeaves = treeEl.querySelectorAll('input[data-acl-id]');
    var totalChecked = 0;
    for (var k = 0; k < allLeaves.length; k++) {
      if (allLeaves[k].checked) totalChecked++;
    }
    var summaryBadge = editorEl.querySelector('#ae-acl-selected-count');
    if (summaryBadge) {
      summaryBadge.textContent = isAll
        ? AE.t('All Resources Selected', 'تمام اختیارات منتخب')
        : AE.t(totalChecked + ' / ' + allLeaves.length + ' selected', totalChecked + ' / ' + allLeaves.length + ' منتخب');
    }
  }

  function renderRoleEditorHtml() {
    var ed = state.roles.editor;
    if (!ed) return '';
    var tree = getAclTree();
    var readOnly = ed.mode === 'view';
    var isCreate = ed.mode === 'create';
    var actorSuper = isSuperAdmin();
    var maxPrio = actorSuper ? 999 : Math.max(20, getActorPriority() - 1);
    var isSuperRoleEdit = (!isCreate && ed.slug === 'super_admin');
    var titleText = isCreate
      ? AE.t('Create New Role', 'نیا رول بنائیں')
      : (readOnly
          ? AE.t('View Role & ACL: ' + ed.name, 'رول اور اختیارات کا جائزہ: ' + (ed.nameUr || ed.name))
          : AE.t('Edit Role & ACL: ' + ed.name, 'رول اور اختیارات میں ترمیم: ' + (ed.nameUr || ed.name)));

    return (
      '<section id="ae-admin-role-editor" class="ae-admin-role-editor" aria-label="' + AE.esc(titleText) + '">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title">' + ico('roles', 18) + '<span>' + AE.esc(titleText) + '</span></h3>' +
          '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-role-close-top" style="min-height:48px;">' +
            AE.esc(AE.t('Close Editor', 'ایڈیٹر بند کریں')) +
          '</button>' +
        '</div>' +
        (ed.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(ed.error) + '</div>' : '') +
        (readOnly
          ? '<div class="ae-auth-alert is-warn" style="margin-bottom:12px;">' + AE.esc(AE.t('Read-only view: you do not have permission to modify this role.', 'صرف مطالعہ: آپ کو اس رول میں ترمیم کا اختیار حاصل نہیں ہے۔')) + '</div>'
          : '') +
        '<div class="ae-admin-role-split">' +
          '<div style="display:flex;flex-direction:column;gap:12px;">' +
            '<h4 style="margin:0;color:var(--accent);font-size:0.95rem;">' + AE.esc(AE.t('1. Role Information', '1. رول کی معلومات')) + '</h4>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-role-name">' + AE.esc(AE.t('Role Name (English)', 'رول کا نام (انگریزی)')) + ' *</label>' +
              '<input type="text" id="ae-role-name" class="ae-input" value="' + AE.esc(ed.name) + '"' + (readOnly ? ' readonly' : '') + ' placeholder="' + AE.esc(AE.t('e.g. Community Moderator', 'مثلاً کمیونٹی ماڈریٹر')) + '">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-role-name-ur">' + AE.esc(AE.t('Role Name (Urdu)', 'رول کا نام (اردو)')) + '</label>' +
              '<input type="text" id="ae-role-name-ur" class="ae-input ae-ur" dir="rtl" lang="ur" value="' + AE.esc(ed.nameUr) + '"' + (readOnly ? ' readonly' : '') + ' placeholder="' + AE.esc(AE.t('Urdu display name', 'اردو نام درج کریں')) + '">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-role-slug">' + AE.esc(AE.t('Role Slug', 'رول سلگ')) + ' *</label>' +
              '<input type="text" id="ae-role-slug" dir="ltr" class="ae-input" value="' + AE.esc(ed.slug) + '"' + ((!isCreate || readOnly) ? ' readonly' : '') + ' placeholder="community_moderator">' +
              '<span class="ae-admin-field-hint">' + AE.esc(isCreate ? AE.t('Auto-generated from Role Name. Lowercase letters, digits, underscores.', 'نام سے خودکار بنتا ہے۔ چھوٹے حروف، اعداد اور انڈراسکور۔') : AE.t('Slug is permanent after creation.', 'بنانے کے بعد سلگ تبدیل نہیں ہو سکتا۔')) + '</span>' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-role-desc">' + AE.esc(AE.t('Description', 'تفصیل')) + '</label>' +
              '<textarea id="ae-role-desc" rows="3"' + (readOnly ? ' readonly' : '') + ' placeholder="' + AE.esc(AE.t('Describe this role responsibilities...', 'اس رول کی ذمہ داریاں بیان کریں...')) + '">' + AE.esc(ed.description) + '</textarea>' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-role-priority">' + AE.esc(AE.t('Priority Hierarchy (20-' + maxPrio + ')', 'ترجیحی درجہ بندی (20-' + maxPrio + ')')) + '</label>' +
              '<input type="number" id="ae-role-priority" dir="ltr" class="ae-input" min="20" max="' + maxPrio + '" value="' + AE.esc(String(ed.priority)) + '"' + (readOnly || isSuperRoleEdit ? ' readonly' : '') + '>' +
              '<span class="ae-admin-field-hint">' + AE.esc(AE.t('Higher priority roles govern lower priority roles.', 'اعلیٰ ترجیح والے رولز کم ترجیح والے رولز پر فوقیت رکھتے ہیں۔')) + '</span>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<h4 style="margin:0 0 12px;color:var(--accent);font-size:0.95rem;">' + AE.esc(AE.t('2. Role Resources (ACL Tree)', '2. رول کے اختیارات (ACL ٹری)')) + '</h4>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-role-resource-access">' + AE.esc(AE.t('Resource Access', 'وسائل تک رسائی')) + '</label>' +
              '<select id="ae-role-resource-access" class="ae-select"' + (readOnly || isSuperRoleEdit ? ' disabled' : '') + '>' +
                '<option value="custom"' + (ed.resourceAccess !== 'all' ? ' selected' : '') + '>' + AE.esc(AE.t('Custom (Select Specific Resources Below)', 'کسٹم (ذیل میں مخصوص اختیارات منتخب کریں)')) + '</option>' +
                '<option value="all"' + (ed.resourceAccess === 'all' ? ' selected' : '') + (!actorSuper ? ' disabled' : '') + '>' + AE.esc(AE.t('All Resources (Super Admin Full Access)', 'تمام اختیارات (سپر ایڈمن مکمل رسائی)')) + '</option>' +
              '</select>' +
            '</div>' +
            '<div class="ae-acl-toolbar">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-acl-action="expand-all">' + AE.esc(AE.t('Expand All', 'سب کھولیں')) + '</button>' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-acl-action="collapse-all">' + AE.esc(AE.t('Collapse All', 'سب بند کریں')) + '</button>' +
              (!readOnly && !isSuperRoleEdit
                ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-acl-action="select-permitted">' + AE.esc(AE.t('Select All Permitted', 'تمام مجاز منتخب کریں')) + '</button>' +
                  '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-acl-action="clear-all">' + AE.esc(AE.t('Clear All', 'سب صاف کریں')) + '</button>'
                : '') +
              '<span id="ae-acl-selected-count" class="ae-badge ae-badge-emerald" style="margin-inline-start:auto;">0</span>' +
            '</div>' +
            '<div class="ae-acl-tree' + (ed.resourceAccess === 'all' ? ' is-all-access' : '') + '">' +
              renderAclTreeNodesHtml(tree, ed, 0) +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ae-admin-sheet-actions" style="justify-content:flex-end;margin-top:18px;padding-top:14px;border-top:1px solid var(--border);">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-role-cancel-btn" style="flex:0 1 auto;min-width:120px;">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          (!readOnly
            ? '<button type="button" class="ae-btn ae-btn-primary" id="ae-role-save-btn" style="flex:0 1 auto;min-width:180px;"' + (ed.saving ? ' disabled' : '') + '>' +
                ico('check', 16) + '<span>' + AE.esc(ed.saving ? AE.t('Saving Role...', 'محفوظ ہو رہا ہے...') : (isCreate ? AE.t('Create Role', 'رول بنائیں') : AE.t('Save Role Changes', 'رول محفوظ کریں'))) + '</span>' +
              '</button>'
            : '') +
        '</div>' +
      '</section>'
    );
  }

  function renderRolesTabHtml() {
    var rs = state.roles;
    var canCreate = hasPermission('AlEhsan::rbac_roles_manage');
    var cardsHtml = '';

    if (rs.loading && !rs.items.length) {
      cardsHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading roles and ACL definitions...', 'رولز اور اختیارات لوڈ ہو رہے ہیں...')) + '</div>';
    } else if (!rs.items.length) {
      cardsHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No roles found.', 'کوئی رول نہیں ملا۔')) + '</div>';
    } else {
      cardsHtml = '<div class="ae-role-grid">';
      for (var i = 0; i < rs.items.length; i++) {
        var r = rs.items[i];
        var isEditing = Boolean(rs.editor && rs.editor.roleId === r.id);
        var editable = canManageRole(r);
        var canDel = editable && !r.isSystem;
        var accessBadge = r.resourceAccess === 'all'
          ? '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t('All Resources', 'تمام اختیارات')) + '</span>'
          : '<span class="ae-badge ae-badge-emerald">' + AE.esc(AE.t('Custom (' + r.permissions.length + ' permissions)', 'کسٹم (' + r.permissions.length + ' اختیارات)')) + '</span>';

        cardsHtml +=
          '<article class="ae-role-card' + (r.isSystem ? ' is-system' : '') + (isEditing ? ' is-editing' : '') + '">' +
            '<div class="ae-role-card-head">' +
              '<div>' +
                '<h4 class="ae-role-card-title">' + AE.esc(r.name) + '</h4>' +
                (r.nameUr ? '<div class="ae-ur" lang="ur" dir="rtl" style="font-size:0.95rem;color:var(--accent);">' + AE.esc(r.nameUr) + '</div>' : '') +
                '<div class="ae-acl-node-code" style="margin-top:2px;"><bdi dir="ltr">' + AE.esc(r.slug) + '</bdi></div>' +
              '</div>' +
              (r.isSystem ? '<span class="ae-badge ae-badge-wajib">' + ico('lock', 12) + ' ' + AE.esc(AE.t('System', 'سسٹم')) + '</span>' : '') +
            '</div>' +
            '<div class="ae-admin-badges">' +
              accessBadge +
              '<span class="ae-badge" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('Priority ' + r.priority, 'ترجیح ' + r.priority)) + '</span>' +
              '<span class="ae-badge" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t(r.userCount + ' Users', r.userCount + ' صارفین')) + '</span>' +
            '</div>' +
            (r.description ? '<p class="ae-role-card-meta" style="margin:0;line-height:1.5;">' + AE.esc(r.description) + '</p>' : '') +
            '<div class="ae-role-card-actions">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-admin-role-edit="' + AE.esc(r.id) + '">' +
                ico(editable ? 'edit' : 'shield', 16) +
                '<span>' + AE.esc(editable ? AE.t('Edit / ACL', 'ترمیم / اختیارات') : AE.t('View ACL', 'اختیارات دیکھیں')) + '</span>' +
              '</button>' +
              (canDel
                ? '<button type="button" class="ae-btn ae-btn-danger-outline ae-btn-sm" data-admin-role-delete="' + AE.esc(r.id) + '">' +
                    ico('trash', 16) + '<span>' + AE.esc(AE.t('Delete', 'حذف کریں')) + '</span>' +
                  '</button>'
                : '') +
            '</div>' +
          '</article>';
      }
      cardsHtml += '</div>';
    }

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<div>' +
            '<h3 class="ae-admin-panel-title">' + ico('roles', 18) + '<span>' + AE.esc(AE.t('User Roles & Permissions', 'صارف رولز اور اختیارات')) + '</span></h3>' +
            '<div class="ae-muted" style="font-size:0.84rem;margin-top:2px;">' + AE.esc(AE.t('System > Permissions > User Roles (ACL Tree)', 'سسٹم > اجازتیں > صارف رولز (ACL ٹری)')) + '</div>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-admin-roles-refresh" style="min-height:48px;"' + (rs.loading ? ' disabled' : '') + '>' +
              ico('refresh', 16) + '<span>' + AE.esc(AE.t('Refresh', 'تازہ کریں')) + '</span>' +
            '</button>' +
            (canCreate
              ? '<button type="button" class="ae-btn ae-btn-primary" id="ae-admin-new-role-btn">' +
                  ico('plus', 18) + '<span>' + AE.esc(AE.t('Create New Role', 'نیا رول بنائیں')) + '</span>' +
                '</button>'
              : '') +
          '</div>' +
        '</div>' +
        (rs.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(rs.error) + '</div>' : '') +
        renderRoleEditorHtml() +
        cardsHtml +
      '</div>'
    );
  }

  function findLoadedRole(roleId) {
    for (var i = 0; i < state.roles.items.length; i++) {
      if (state.roles.items[i].id === roleId) return state.roles.items[i];
    }
    return null;
  }

  function openDeleteRoleSheet(role) {
    var sheetHtml =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div class="ae-auth-alert is-warn">' +
          AE.esc(AE.t(
            'Deleting this custom role will remove it from all ' + role.userCount + ' assigned user(s).',
            'اس کسٹم رول کو حذف کرنے سے یہ تمام ' + role.userCount + ' تفویض شدہ صارفین سے ہٹ جائے گا۔'
          )) +
        '</div>' +
        '<div class="ae-admin-panel">' +
          '<div style="font-weight:700;">' + AE.esc(AE.t(role.name, role.nameUr || role.name)) + '</div>' +
          '<div class="ae-acl-node-code"><bdi dir="ltr">' + AE.esc(role.slug) + '</bdi></div>' +
        '</div>' +
        '<div id="ae-del-r-err" class="ae-auth-alert is-danger" hidden></div>' +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-del-r-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ae-btn-danger" id="ae-del-r-confirm">' + ico('trash', 16) + '<span>' + AE.esc(AE.t('Confirm Delete Role', 'رول حذف کریں')) + '</span></button>' +
        '</div>' +
      '</div>';

    AE.openSheet(AE.t('Delete Custom Role', 'کسٹم رول حذف کریں'), sheetHtml, function (bodyEl) {
      var cancelBtn = bodyEl.querySelector('#ae-del-r-cancel');
      var confirmBtn = bodyEl.querySelector('#ae-del-r-confirm');
      var errEl = bodyEl.querySelector('#ae-del-r-err');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { AE.closeSheet(); });
      if (confirmBtn) {
        confirmBtn.addEventListener('click', function () {
          if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
          confirmBtn.disabled = true;
          apiCall('/api/admin/roles?id=' + encodeURIComponent(role.id), { method: 'DELETE' }).then(function (res) {
            confirmBtn.disabled = false;
            if (!res.ok || !res.data || res.data.ok === false) {
              if (errEl) {
                errEl.textContent = extractError(res, 'Could not delete role.', 'رول حذف نہیں ہو سکا۔');
                errEl.hidden = false;
              }
              return;
            }
            if (state.roles.editor && state.roles.editor.roleId === role.id) {
              state.roles.editor = null;
            }
            AE.closeSheet();
            AE.toast(AE.t('Role deleted.', 'رول حذف کر دیا گیا۔'));
            loadRoles(true);
            if (state.dashboard.loaded) loadDashboard(true);
          });
        });
      }
    });
  }

  function bindRoleEditorEvents(root) {
    var edEl = root.querySelector('#ae-admin-role-editor');
    var ed = state.roles.editor;
    if (!edEl || !ed) return;

    syncAclTreeCheckboxes(edEl);

    var closeTop = edEl.querySelector('#ae-role-close-top');
    var cancelBtn = edEl.querySelector('#ae-role-cancel-btn');
    function closeEditor() {
      state.roles.editor = null;
      renderActiveTabBody();
    }
    if (closeTop) closeTop.addEventListener('click', closeEditor);
    if (cancelBtn) cancelBtn.addEventListener('click', closeEditor);

    var nameInp = edEl.querySelector('#ae-role-name');
    var nameUrInp = edEl.querySelector('#ae-role-name-ur');
    var slugInp = edEl.querySelector('#ae-role-slug');
    var descInp = edEl.querySelector('#ae-role-desc');
    var prioInp = edEl.querySelector('#ae-role-priority');
    var accessSel = edEl.querySelector('#ae-role-resource-access');

    if (nameInp) {
      nameInp.addEventListener('input', function () {
        ed.name = nameInp.value;
        if (ed.mode === 'create' && !ed.slugTouched && slugInp) {
          ed.slug = slugifyRoleName(ed.name);
          slugInp.value = ed.slug;
        }
      });
    }
    if (nameUrInp) {
      nameUrInp.addEventListener('input', function () { ed.nameUr = nameUrInp.value; });
    }
    if (slugInp && ed.mode === 'create') {
      slugInp.addEventListener('input', function () {
        ed.slugTouched = true;
        ed.slug = slugInp.value;
      });
    }
    if (descInp) {
      descInp.addEventListener('input', function () { ed.description = descInp.value; });
    }
    if (prioInp) {
      prioInp.addEventListener('input', function () { ed.priority = Number(prioInp.value) || 20; });
    }

    function snapshotCustomFromDom() {
      var leaves = edEl.querySelectorAll('input[data-acl-id]');
      var set = {};
      var arr = [];
      for (var i = 0; i < leaves.length; i++) {
        var lid = leaves[i].getAttribute('data-acl-id');
        if (leaves[i].checked) {
          set[lid] = true;
          arr.push(lid);
        }
      }
      ed.selectedSet = set;
      ed.savedCustomPerms = arr;
    }

    if (accessSel) {
      accessSel.addEventListener('change', function () {
        var nextMode = accessSel.value === 'all' ? 'all' : 'custom';
        if (nextMode === 'all' && !isSuperAdmin()) {
          accessSel.value = 'custom';
          return;
        }
        if (ed.resourceAccess === 'custom' && nextMode === 'all') {
          snapshotCustomFromDom();
        }
        ed.resourceAccess = nextMode;
        var leaves = edEl.querySelectorAll('input[data-acl-id]');
        var parents = edEl.querySelectorAll('input[data-acl-parent]');
        var readOnly = ed.mode === 'view';
        if (nextMode === 'all') {
          for (var i = 0; i < leaves.length; i++) {
            leaves[i].checked = true;
            leaves[i].disabled = true;
          }
          for (var p = 0; p < parents.length; p++) {
            parents[p].checked = true;
            parents[p].indeterminate = false;
            parents[p].disabled = true;
          }
        } else {
          for (var j = 0; j < leaves.length; j++) {
            var lid = leaves[j].getAttribute('data-acl-id');
            var locked = leaves[j].getAttribute('data-acl-locked') === '1';
            leaves[j].checked = Boolean(ed.selectedSet[lid]);
            leaves[j].disabled = readOnly || locked;
          }
          var grpEls = edEl.querySelectorAll('.ae-acl-node[data-acl-group]');
          for (var g = 0; g < grpEls.length; g++) {
            var pCb = grpEls[g].querySelector(':scope > .ae-acl-group-head input[data-acl-parent]');
            var enabledChild = grpEls[g].querySelector('input[data-acl-id]:not([data-acl-locked="1"])');
            if (pCb) pCb.disabled = readOnly || !enabledChild;
          }
        }
        syncAclTreeCheckboxes(edEl);
      });
    }

    edEl.addEventListener('click', function (e) {
      var actBtn = e.target && e.target.closest ? e.target.closest('[data-acl-action]') : null;
      if (actBtn) {
        var act = actBtn.getAttribute('data-acl-action');
        var grpEls = edEl.querySelectorAll('.ae-acl-node[data-acl-group]');
        if (act === 'expand-all' || act === 'collapse-all') {
          var open = act === 'expand-all';
          for (var i = 0; i < grpEls.length; i++) {
            grpEls[i].classList.toggle('is-open', open);
            var kids = grpEls[i].querySelector(':scope > .ae-acl-children');
            if (kids) kids.hidden = !open;
            var tgl = grpEls[i].querySelector(':scope > .ae-acl-group-head [data-acl-toggle]');
            if (tgl) tgl.setAttribute('aria-expanded', open ? 'true' : 'false');
          }
          return;
        }
        if (ed.resourceAccess === 'all' || ed.mode === 'view') return;
        var leaves = edEl.querySelectorAll('input[data-acl-id]');
        if (act === 'select-permitted') {
          for (var j = 0; j < leaves.length; j++) {
            if (!leaves[j].disabled) leaves[j].checked = true;
          }
          snapshotCustomFromDom();
          syncAclTreeCheckboxes(edEl);
        } else if (act === 'clear-all') {
          for (var k = 0; k < leaves.length; k++) {
            if (!leaves[k].disabled) leaves[k].checked = false;
          }
          snapshotCustomFromDom();
          syncAclTreeCheckboxes(edEl);
        }
        return;
      }

      var toggleBtn = e.target && e.target.closest ? e.target.closest('[data-acl-toggle]') : null;
      if (toggleBtn) {
        var grp = toggleBtn.closest('.ae-acl-node[data-acl-group]');
        if (grp) {
          var nextOpen = !grp.classList.contains('is-open');
          grp.classList.toggle('is-open', nextOpen);
          var cBox = grp.querySelector(':scope > .ae-acl-children');
          if (cBox) cBox.hidden = !nextOpen;
          toggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        }
      }
    });

    // Parent <-> Child tri-state checkbox sync
    edEl.addEventListener('change', function (e) {
      var target = e.target;
      if (!target || target.tagName !== 'INPUT' || target.type !== 'checkbox') return;
      if (ed.resourceAccess === 'all' || ed.mode === 'view') return;

      if (target.hasAttribute('data-acl-parent')) {
        var grp = target.closest('.ae-acl-node[data-acl-group]');
        if (grp) {
          var childLeaves = grp.querySelectorAll('input[data-acl-id]');
          for (var i = 0; i < childLeaves.length; i++) {
            if (!childLeaves[i].disabled) {
              childLeaves[i].checked = target.checked;
            }
          }
        }
        snapshotCustomFromDom();
        syncAclTreeCheckboxes(edEl);
      } else if (target.hasAttribute('data-acl-id')) {
        snapshotCustomFromDom();
        syncAclTreeCheckboxes(edEl);
      }
    });

    var saveBtn = edEl.querySelector('#ae-role-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var nameVal = nameInp ? String(nameInp.value || '').trim() : '';
        var nameUrVal = nameUrInp ? String(nameUrInp.value || '').trim() : '';
        var slugVal = slugInp ? slugifyRoleName(slugInp.value) : ed.slug;
        var descVal = descInp ? String(descInp.value || '').trim() : '';
        var prioVal = prioInp ? parseInt(prioInp.value, 10) : 20;
        var maxPrio = isSuperAdmin() ? 999 : Math.max(20, getActorPriority() - 1);

        if (nameVal.length < 2 || nameVal.length > 60) {
          ed.error = AE.t('Role Name (English) must be 2 to 60 characters.', 'رول کا انگریزی نام 2 سے 60 حروف کے درمیان ہونا چاہیے۔');
          renderActiveTabBody();
          return;
        }
        if (ed.mode === 'create' && (!slugVal || slugVal.length < 2 || slugVal.length > 40)) {
          ed.error = AE.t('Role Slug must be 2 to 40 lowercase letters, digits, or underscores.', 'رول سلگ 2 سے 40 چھوٹے حروف، اعداد یا انڈراسکور پر مشتمل ہونا چاہیے۔');
          renderActiveTabBody();
          return;
        }
        if (isNaN(prioVal) || prioVal < 20) prioVal = 20;
        if (prioVal > maxPrio && ed.slug !== 'super_admin') prioVal = maxPrio;

        var accessVal = (accessSel && accessSel.value === 'all' && isSuperAdmin()) ? 'all' : 'custom';
        var perms = [];
        if (accessVal === 'custom') {
          var leaves = edEl.querySelectorAll('input[data-acl-id]');
          for (var i = 0; i < leaves.length; i++) {
            if (leaves[i].checked) perms.push(leaves[i].getAttribute('data-acl-id'));
          }
        }

        ed.name = nameVal;
        ed.nameUr = nameUrVal;
        ed.slug = slugVal;
        ed.description = descVal;
        ed.priority = prioVal;
        ed.resourceAccess = accessVal;
        ed.error = '';
        ed.saving = true;
        saveBtn.disabled = true;

        var isCreate = ed.mode === 'create';
        var payload = isCreate
          ? {
              name: nameVal,
              nameUr: nameUrVal,
              slug: slugVal,
              description: descVal,
              resourceAccess: accessVal,
              permissions: perms,
              priority: prioVal
            }
          : {
              id: ed.roleId,
              name: nameVal,
              nameUr: nameUrVal,
              description: descVal,
              resourceAccess: accessVal,
              permissions: perms,
              priority: prioVal
            };

        apiCall('/api/admin/roles', {
          method: isCreate ? 'POST' : 'PUT',
          body: payload
        }).then(function (res) {
          ed.saving = false;
          if (!res.ok || !res.data || res.data.ok === false) {
            ed.error = extractError(res, 'Could not save role.', 'رول محفوظ نہیں ہو سکا۔');
            renderActiveTabBody();
            return;
          }
          state.roles.editor = null;
          AE.toast(isCreate
            ? AE.t('New role created successfully.', 'نیا رول کامیابی سے بن گیا۔')
            : AE.t('Role updated successfully.', 'رول کامیابی سے اپڈیٹ ہو گیا۔'));
          loadRoles(true);
          if (state.dashboard.loaded) loadDashboard(true);
          if (auth() && typeof auth().refreshMe === 'function') auth().refreshMe();
        });
      });
    }
  }

  // =========================================================================
  // 11. TAB 4: AUDIT LOGS
  // =========================================================================
  function getAuditBadgeClass(action) {
    var a = String(action || '').toLowerCase();
    if (a.indexOf('delete') !== -1 || a.indexOf('rejected') !== -1 || (a.indexOf('suspend') !== -1 && a.indexOf('unsuspend') === -1)) {
      return 'ae-badge ae-badge-fard';
    }
    if (a.indexOf('role') !== -1 || a.indexOf('edit') !== -1 || a.indexOf('update') !== -1 || a.indexOf('uploaded') !== -1 || a.indexOf('viewed') !== -1) {
      return 'ae-badge ae-badge-gold';
    }
    if (a.indexOf('login') !== -1 || a.indexOf('verified') !== -1 || a.indexOf('create') !== -1 || a.indexOf('unsuspend') !== -1) {
      return 'ae-badge ae-badge-emerald';
    }
    return 'ae-badge';
  }

  function renderAuditDetailsHtml(details) {
    if (!details) return '';
    if (typeof details === 'string') {
      return '<div class="ae-admin-badges" style="margin-top:4px;"><span class="ae-admin-chip">' + AE.esc(details) + '</span></div>';
    }
    if (typeof details !== 'object') return '';
    var keys = Object.keys(details);
    if (!keys.length) return '';
    var chips = [];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var v = details[k];
      if (v === undefined || v === null || v === '') continue;
      var valStr = Array.isArray(v) ? v.join(', ') : (typeof v === 'object' ? JSON.stringify(v) : String(v));
      if (valStr.length > 140) valStr = valStr.slice(0, 137) + '...';
      chips.push(
        '<span class="ae-admin-chip">' +
          '<strong>' + AE.esc(k) + ':</strong> <bdi dir="ltr">' + AE.esc(valStr) + '</bdi>' +
        '</span>'
      );
    }
    return chips.length ? '<div class="ae-admin-badges" style="margin-top:4px;">' + chips.join('') + '</div>' : '';
  }

  function renderAuditRowHtml(it) {
    var targetParts = [];
    if (it.targetType) targetParts.push(it.targetType);
    if (it.targetLabel) targetParts.push(it.targetLabel);
    else if (it.targetId) targetParts.push(it.targetId);
    var targetStr = targetParts.join(': ');

    return (
      '<article class="ae-audit-row">' +
        '<div class="ae-audit-main">' +
          '<div class="ae-admin-badges">' +
            '<span class="' + getAuditBadgeClass(it.action) + '"><bdi dir="ltr">' + AE.esc(it.action) + '</bdi></span>' +
            (it.actorEmail
              ? '<span class="ae-audit-action"><bdi dir="ltr">' + AE.esc(it.actorEmail) + '</bdi></span>'
              : (it.actorName ? '<span class="ae-audit-action">' + AE.esc(it.actorName) + '</span>' : '')) +
          '</div>' +
          (targetStr
            ? '<div class="ae-audit-detail"><strong>' + AE.esc(AE.t('Target:', 'ہدف:')) + '</strong> <bdi dir="ltr">' + AE.esc(targetStr) + '</bdi></div>'
            : '') +
          renderAuditDetailsHtml(it.details) +
        '</div>' +
        '<div class="ae-audit-time"><bdi dir="ltr">' + AE.esc(formatDateTime(it.createdAt)) + '</bdi></div>' +
      '</article>'
    );
  }

  function renderAuditTabHtml() {
    var au = state.audit;
    var optionsHtml = '';
    for (var i = 0; i < AUDIT_ACTIONS.length; i++) {
      var a = AUDIT_ACTIONS[i];
      var sel = au.action === a.value ? ' selected' : '';
      optionsHtml += '<option value="' + AE.esc(a.value) + '"' + sel + '>' + AE.esc(AE.t(a.en, a.ur)) + '</option>';
    }

    var startIdx = au.total > 0 ? (au.offset + 1) : 0;
    var endIdx = Math.min(au.total, au.offset + au.items.length);
    var hasPrev = au.offset > 0;
    var hasNext = (au.offset + au.limit) < au.total;

    var listHtml = '';
    if (au.loading && !au.items.length) {
      listHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading security audit logs...', 'سیکیورٹی آڈٹ لاگز لوڈ ہو رہے ہیں...')) + '</div>';
    } else if (!au.items.length) {
      listHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No audit log events found for this filter.', 'اس فلٹر کے لیے کوئی آڈٹ لاگ نہیں ملا۔')) + '</div>';
    } else {
      listHtml = '<div class="ae-audit-list">' + au.items.map(renderAuditRowHtml).join('') + '</div>';
    }

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title">' + ico('audit', 18) + '<span>' + AE.esc(AE.t('Security Audit Logs', 'سیکیورٹی آڈٹ لاگز')) + '</span></h3>' +
          '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t(au.total + ' Events', au.total + ' واقعات')) + '</span>' +
        '</div>' +
        '<div class="ae-admin-toolbar" style="margin-bottom:14px;">' +
          '<select id="ae-admin-audit-action" class="ae-select" aria-label="' + AE.esc(AE.t('Filter by Action', 'کارروائی کے مطابق فلٹر')) + '">' +
            optionsHtml +
          '</select>' +
          '<button type="button" id="ae-admin-audit-refresh" class="ae-btn ae-btn-outline" style="min-height:48px;"' + (au.loading ? ' disabled' : '') + '>' +
            ico('refresh', 16) + '<span>' + AE.esc(au.loading ? AE.t('Loading...', 'لوڈ ہو رہا ہے...') : AE.t('Refresh', 'تازہ کریں')) + '</span>' +
          '</button>' +
        '</div>' +
        (au.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(au.error) + '</div>' : '') +
        listHtml +
        '<div class="ae-admin-pager">' +
          '<span class="ae-muted" style="font-size:0.86rem;">' +
            AE.esc(AE.t('Showing ' + startIdx + '-' + endIdx + ' of ' + au.total, 'کل ' + au.total + ' میں سے ' + startIdx + '-' + endIdx)) +
          '</span>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-admin-audit-prev" style="min-height:48px;"' + (!hasPrev || au.loading ? ' disabled' : '') + '>' +
              AE.esc(AE.t('Prev', 'پچھلا')) +
            '</button>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-admin-audit-next" style="min-height:48px;"' + (!hasNext || au.loading ? ' disabled' : '') + '>' +
              AE.esc(AE.t('Next', 'اگلا')) +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // =========================================================================
  // 11A. TAB 5: VERIFICATION & ONBOARDING SETTINGS (AlEhsan::settings)
  // =========================================================================
  function renderVerificationTabHtml() {
    if (!hasPermission('AlEhsan::settings')) {
      return (
        '<div class="ae-admin-panel">' +
          '<div class="ae-auth-alert is-danger">' +
            AE.esc(AE.t(
              'Access denied: AlEhsan::settings permission is required to manage Verification settings.',
              'رسائی مسترد: تصدیقی ترتیبات کے انتظام کے لیے AlEhsan::settings اجازت درکار ہے۔'
            )) +
          '</div>' +
        '</div>'
      );
    }

    var vs = state.verification;
    if (vs.loading && !vs.loaded && !vs.policy) {
      return '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading Verification settings...', 'تصدیقی ترتیبات لوڈ ہو رہی ہیں...')) + '</div>';
    }

    var fallbackPolicy = (auth() && typeof auth().getOnboardingPolicy === 'function')
      ? auth().getOnboardingPolicy()
      : null;
    var p = vs.policy || normVerificationPolicy(fallbackPolicy);
    var urCls = AE.isUr() ? ' ae-ur' : '';

    var selfieChip = p.requireSelfie
      ? '<span class="ae-badge ae-badge-emerald' + urCls + '">' + ico('check', 13) + ' ' + AE.esc(AE.t('Live Selfie: Enabled', 'لائیو سیلفی: فعال')) + '</span>'
      : '<span class="ae-badge' + urCls + '" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('Live Selfie: Disabled', 'لائیو سیلفی: غیر فعال')) + '</span>';

    var govIdChip = p.requireGovId
      ? '<span class="ae-badge ae-badge-emerald' + urCls + '">' + ico('check', 13) + ' ' + AE.esc(AE.t('Government ID: Enabled', 'سرکاری شناختی کارڈ: فعال')) + '</span>'
      : '<span class="ae-badge' + urCls + '" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('Government ID: Disabled', 'سرکاری شناختی کارڈ: غیر فعال')) + '</span>';

    var superChip = '<span class="ae-badge ae-badge-gold' + urCls + '">' + ico('shield', 13) + ' ' + AE.esc(AE.t("Post-Login: Direct App Access | Female: Exempt | Male: Optional (I'tikaf)", 'لاگ ان کے بعد براہِ راست ایپ | خواتین: مستثنیٰ | مرد: اختیاری (اعتکاف)')) + '</span>';

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title' + urCls + '">' +
            ico('shield', 20) +
            '<span>' + AE.esc(AE.t('Verification & Onboarding Settings', 'تصدیق اور آن بورڈنگ ترتیبات')) + '</span>' +
          '</h3>' +
          '<button type="button" id="ae-admin-verif-refresh" class="ae-btn ae-btn-outline ae-btn-sm" style="min-height:48px;"' + (vs.loading || vs.saving ? ' disabled' : '') + '>' +
            ico('refresh', 16) +
            '<span>' + AE.esc(vs.loading ? AE.t('Loading...', 'لوڈ ہو رہا ہے...') : AE.t('Refresh', 'تازہ کریں')) + '</span>' +
          '</button>' +
        '</div>' +

        '<div class="ae-admin-badges" style="margin-bottom:14px;">' +
          selfieChip +
          govIdChip +
          superChip +
          (p.updatedAt
            ? '<span class="ae-admin-chip">' +
                AE.esc(AE.t('Last Updated:', 'آخری اپڈیٹ:')) + ' ' +
                '<bdi dir="ltr">' + AE.esc(formatDateTime(p.updatedAt)) + '</bdi>' +
              '</span>'
            : '') +
        '</div>' +

        (vs.error ? '<div class="ae-auth-alert is-danger' + urCls + '" role="alert" style="margin-bottom:12px;">' + AE.esc(vs.error) + '</div>' : '') +
        (vs.success ? '<div class="ae-auth-alert is-success' + urCls + '" role="status" style="margin-bottom:12px;">' + AE.esc(vs.success) + '</div>' : '') +

        '<form id="ae-admin-verif-form" novalidate>' +
          '<label class="ae-admin-role-opt" for="ae-verif-require-selfie">' +
            '<input id="ae-verif-require-selfie" name="requireSelfie" type="checkbox" class="ae-acl-cb"' + (p.requireSelfie ? ' checked' : '') + '>' +
            '<span class="ae-acl-node-copy">' +
              '<span class="ae-acl-node-title' + urCls + '" style="font-weight:700;color:var(--text);">' +
                AE.esc(AE.t('Enable Live Selfie Verification', 'لائیو سیلفی کی تصدیق فعال کریں')) +
              '</span>' +
              '<span class="ae-acl-node-desc' + urCls + '">' +
                AE.esc(AE.t(
                  "When enabled, Male Saalik can optionally complete a live front-camera selfie in Profile (required for I'tikaf registration). App entry after login is never blocked, and Live Selfie is never required or shown for Female Saalik.",
                  'فعال ہونے پر مرد سالکین پروفائل میں اختیاری طور پر لائیو سیلفی مکمل کر سکتے ہیں (اعتکاف کی رجسٹریشن کے لیے درکار)۔ لاگ ان کے بعد ایپ میں داخلہ کبھی نہیں روکا جاتا اور خواتین سالکات کے لیے سیلفی درکار نہیں۔'
                )) +
              '</span>' +
            '</span>' +
          '</label>' +

          '<label class="ae-admin-role-opt" for="ae-verif-require-govid">' +
            '<input id="ae-verif-require-govid" name="requireGovId" type="checkbox" class="ae-acl-cb"' + (p.requireGovId ? ' checked' : '') + '>' +
            '<span class="ae-acl-node-copy">' +
              '<span class="ae-acl-node-title' + urCls + '" style="font-weight:700;color:var(--text);">' +
                AE.esc(AE.t('Enable Government ID Verification', 'سرکاری شناختی کارڈ کی تصدیق فعال کریں')) +
              '</span>' +
              '<span class="ae-acl-node-desc' + urCls + '">' +
                AE.esc(AE.t(
                  "When enabled, Male Saalik can optionally upload a clear Government ID in Profile (required for I'tikaf registration). App entry after login is never blocked, and Government ID is never required or shown for Female Saalik.",
                  'فعال ہونے پر مرد سالکین پروفائل میں اختیاری طور پر واضح سرکاری شناختی کارڈ اپ لوڈ کر سکتے ہیں (اعتکاف کی رجسٹریشن کے لیے درکار)۔ لاگ ان کے بعد ایپ میں داخلہ کبھی نہیں روکا جاتا اور خواتین سالکات کے لیے شناختی کارڈ درکار نہیں۔'
                )) +
              '</span>' +
            '</span>' +
          '</label>' +

          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:flex-end;margin-top:16px;">' +
            '<button type="submit" id="ae-admin-verif-save" class="ae-btn ae-btn-emerald' + urCls + '" style="min-height:52px;min-width:220px;"' + (vs.saving ? ' disabled' : '') + '>' +
              ico('check', 18) +
              '<span>' + AE.esc(vs.saving ? AE.t('Saving...', 'محفوظ ہو رہا ہے...') : AE.t('Save Verification Settings', 'تصدیقی ترتیبات محفوظ کریں')) + '</span>' +
            '</button>' +
          '</div>' +
        '</form>' +
      '</div>'
    );
  }

  function bindVerificationEvents(body) {
    var refreshBtn = body.querySelector('#ae-admin-verif-refresh');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        loadVerificationSettings(true);
      });
    }

    var form = body.querySelector('#ae-admin-verif-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!hasPermission('AlEhsan::settings') || state.verification.saving) return;

      var selfieCb = body.querySelector('#ae-verif-require-selfie');
      var govIdCb = body.querySelector('#ae-verif-require-govid');
      var payload = {
        requireSelfie: Boolean(selfieCb && selfieCb.checked),
        requireGovId: Boolean(govIdCb && govIdCb.checked)
      };

      state.verification.policy = Object.assign({}, state.verification.policy || {}, payload);
      state.verification.saving = true;
      state.verification.error = '';
      state.verification.success = '';
      renderActiveTabBody();

      var seq = state.renderSeq;
      apiCall('/api/admin/settings', {
        method: 'PUT',
        body: payload
      }).then(function (res) {
        state.verification.saving = false;
        if (seq !== state.renderSeq) return;
        if (!res.ok || !res.data || res.data.ok === false) {
          state.verification.error = extractError(res, 'Could not save Verification settings.', 'تصدیقی ترتیبات محفوظ نہیں ہو سکیں۔');
          renderActiveTabBody();
          return;
        }
        var saved = normVerificationPolicy(res.data);
        state.verification.loaded = true;
        state.verification.policy = saved;
        state.verification.success = AE.t(
          'Verification settings saved successfully.',
          'تصدیقی ترتیبات کامیابی سے محفوظ کر دی گئیں۔'
        );
        if (state.dashboard.loaded) {
          state.dashboard.onboardingPolicy = saved;
        }
        if (auth() && typeof auth().setOnboardingPolicy === 'function') {
          auth().setOnboardingPolicy(saved);
        }
        AE.toast(state.verification.success);
        renderActiveTabBody();
        if (state.audit.loaded) loadAudit(true);
      });
    });
  }

  // =========================================================================
  // 11B. TAB 6: APP UPDATE & MANDATORY RELEASE CONTROL (AlEhsan::settings)
  // =========================================================================
  function renderAppUpdateTabHtml() {
    if (!hasPermission('AlEhsan::settings')) {
      return (
        '<div class="ae-admin-panel">' +
          '<div class="ae-auth-alert is-danger">' +
            AE.esc(AE.t(
              'Access denied: AlEhsan::settings permission is required to manage App Update policy.',
              'رسائی مسترد: ایپ اپ ڈیٹ پالیسی کے انتظام کے لیے AlEhsan::settings اجازت درکار ہے۔'
            )) +
          '</div>' +
        '</div>'
      );
    }

    var au = state.appUpdate;
    if (au.loading && !au.loaded && !au.policy) {
      return '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading App Update policy...', 'ایپ اپ ڈیٹ پالیسی لوڈ ہو رہی ہے...')) + '</div>';
    }

    var p = au.policy || normAppUpdatePolicy(null);
    var curWebVer = (AE && AE.VERSION) || '1.1.0';
    var curWebBuild = (AE && Number(AE.BUILD)) || 2;
    var urCls = AE.isUr() ? ' ae-ur' : '';

    var statusBadge = p.forceUpdate
      ? '<span class="ae-badge ae-badge-fard">' + authIcon('warning', 14, 'warn') + ' ' + AE.esc(AE.t('Mandatory Force Update ON', 'لازمی اپ ڈیٹ فعال ہے')) + '</span>'
      : '<span class="ae-badge ae-badge-emerald">' + authIcon('verified', 14, 'check') + ' ' + AE.esc(AE.t('Minimum Version Policy', 'کم از کم ورژن پالیسی')) + '</span>';

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title' + urCls + '">' +
            authIcon('system_update', 20, 'app_update') +
            '<span>' + AE.esc(AE.t('App Update & Mandatory Policy', 'ایپ اپ ڈیٹ اور لازمی پالیسی')) + '</span>' +
          '</h3>' +
          '<button type="button" id="ae-admin-upd-refresh" class="ae-btn ae-btn-outline ae-btn-sm" style="min-height:48px;"' + (au.loading || au.saving ? ' disabled' : '') + '>' +
            authIcon('refresh', 16, 'refresh') +
            '<span>' + AE.esc(au.loading ? AE.t('Loading...', 'لوڈ ہو رہا ہے...') : AE.t('Refresh', 'تازہ کریں')) + '</span>' +
          '</button>' +
        '</div>' +

        '<div class="ae-admin-badges" style="margin-bottom:14px;">' +
          statusBadge +
          '<span class="ae-admin-chip">' +
            AE.esc(AE.t('Current Bundle:', 'موجودہ ورژن:')) + ' ' +
            '<bdi dir="ltr">v' + AE.esc(curWebVer) + ' (Build ' + AE.esc(String(curWebBuild)) + ')</bdi>' +
          '</span>' +
          (p.updatedAt
            ? '<span class="ae-admin-chip">' +
                AE.esc(AE.t('Last Published:', 'آخری اشاعت:')) + ' ' +
                '<bdi dir="ltr">' + AE.esc(formatDateTime(p.updatedAt)) + '</bdi>' +
              '</span>'
            : '') +
        '</div>' +

        (au.error ? '<div class="ae-auth-alert is-danger' + urCls + '" role="alert" style="margin-bottom:12px;">' + AE.esc(au.error) + '</div>' : '') +
        (au.success ? '<div class="ae-auth-alert is-success' + urCls + '" role="status" style="margin-bottom:12px;">' + AE.esc(au.success) + '</div>' : '') +

        '<form id="ae-admin-upd-form" novalidate>' +
          '<div class="ae-form-grid">' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-latest-web-ver">' +
                AE.esc(AE.t('Latest Web Version', 'تازہ ترین ویب ورژن')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="ae-upd-latest-web-ver" name="latestWebVersion" type="text" dir="ltr" required maxlength="24" value="' + AE.esc(p.latestWebVersion) + '" placeholder="1.1.0">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-min-web-ver">' +
                AE.esc(AE.t('Minimum Required Web Version', 'کم از کم لازمی ویب ورژن')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="ae-upd-min-web-ver" name="minWebVersion" type="text" dir="ltr" required maxlength="24" value="' + AE.esc(p.minWebVersion) + '" placeholder="1.0.0">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-latest-web-build">' +
                AE.esc(AE.t('Latest Web Build', 'تازہ ترین ویب بلڈ')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="ae-upd-latest-web-build" name="latestWebBuild" type="number" dir="ltr" min="1" step="1" required value="' + AE.esc(String(p.latestWebBuild)) + '">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-min-web-build">' +
                AE.esc(AE.t('Min Web Build', 'کم از کم ویب بلڈ')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="ae-upd-min-web-build" name="minWebBuild" type="number" dir="ltr" min="1" step="1" required value="' + AE.esc(String(p.minWebBuild)) + '">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-latest-android-ver">' +
                AE.esc(AE.t('Latest Android Version', 'تازہ ترین اینڈرائیڈ ورژن')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="ae-upd-latest-android-ver" name="latestAndroidVersion" type="text" dir="ltr" required maxlength="24" value="' + AE.esc(p.latestAndroidVersion) + '" placeholder="1.1.0">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-latest-android-code">' +
                AE.esc(AE.t('Latest Android VersionCode', 'تازہ ترین اینڈرائیڈ ورژن کوڈ')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="ae-upd-latest-android-code" name="latestAndroidCode" type="number" dir="ltr" min="1" step="1" required value="' + AE.esc(String(p.latestAndroidCode)) + '">' +
            '</div>' +

            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-min-android-code">' +
                AE.esc(AE.t('Min Android VersionCode', 'کم از کم اینڈرائیڈ ورژن کوڈ')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="ae-upd-min-android-code" name="minAndroidCode" type="number" dir="ltr" min="1" step="1" required value="' + AE.esc(String(p.minAndroidCode)) + '">' +
            '</div>' +

            '<div class="ae-form-field is-full">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-android-url">' +
                AE.esc(AE.t('Android Download URL', 'اینڈرائیڈ ڈاؤن لوڈ لنک')) + '<span class="ae-form-req" aria-hidden="true">*</span>' +
              '</label>' +
              '<input id="ae-upd-android-url" name="androidDownloadUrl" type="url" dir="ltr" required maxlength="512" value="' + AE.esc(p.androidDownloadUrl) + '" placeholder="https://al-ehsan-live.pages.dev/">' +
            '</div>' +

            '<div class="ae-form-field is-full">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-notes-en">' +
                AE.esc(AE.t('Release Notes (English)', 'ریلیز نوٹس (انگریزی)')) +
              '</label>' +
              '<textarea id="ae-upd-notes-en" name="releaseNotesEn" rows="3" dir="ltr" maxlength="500" placeholder="' + AE.esc(AE.t('Summary of improvements and security fixes...', 'نئی خصوصیات اور اہم اصلاحات کا خلاصہ...')) + '">' + AE.esc(p.releaseNotesEn) + '</textarea>' +
            '</div>' +

            '<div class="ae-form-field is-full">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-notes-ur">' +
                AE.esc(AE.t('Release Notes (Urdu)', 'ریلیز نوٹس (اردو)')) +
              '</label>' +
              '<textarea id="ae-upd-notes-ur" name="releaseNotesUr" rows="3" lang="ur" dir="rtl" class="ae-ur" maxlength="600" placeholder="' + AE.esc('اس اپ ڈیٹ میں شامل نئی سہولیات اور اصلاحات...') + '">' + AE.esc(p.releaseNotesUr) + '</textarea>' +
            '</div>' +

            '<div class="ae-form-field is-full">' +
              '<label class="ae-admin-role-opt" for="ae-upd-force" style="margin-bottom:0;">' +
                '<input id="ae-upd-force" name="forceUpdate" type="checkbox" class="ae-acl-cb"' + (p.forceUpdate ? ' checked' : '') + '>' +
                '<span class="ae-acl-node-copy">' +
                  '<span class="ae-acl-node-title' + urCls + '" style="font-weight:700;color:var(--text);">' +
                    AE.esc(AE.t('Enforce Mandatory Update', 'لازمی اپ ڈیٹ نافذ کریں')) +
                  '</span>' +
                  '<span class="ae-acl-node-desc' + urCls + '">' +
                    AE.esc(AE.t(
                      'When checked, every Web PWA or Android app below the Latest Version / Build is immediately locked on the Mandatory Update screen until updated.',
                      'جب یہ منتخب ہو تو تازہ ترین ورژن / بلڈ سے پرانے تمام ویب اور اینڈرائیڈ صارفین کو اپ ڈیٹ ہونے تک لازمی اپ ڈیٹ اسکرین پر روک دیا جائے گا۔'
                    )) +
                  '</span>' +
                '</span>' +
              '</label>' +
            '</div>' +
          '</div>' +

          '<div id="ae-admin-upd-form-err" class="ae-auth-alert is-danger' + urCls + '" role="alert" style="margin-top:12px;" hidden></div>' +

          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:flex-end;margin-top:16px;">' +
            '<button type="submit" id="ae-admin-upd-save" class="ae-btn ae-btn-emerald' + urCls + '" style="min-height:52px;min-width:220px;"' + (au.saving ? ' disabled' : '') + '>' +
              authIcon('system_update', 18, 'app_update') +
              '<span>' + AE.esc(au.saving ? AE.t('Publishing...', 'شائع ہو رہا ہے...') : AE.t('Publish Update Policy', 'اپ ڈیٹ پالیسی شائع کریں')) + '</span>' +
            '</button>' +
          '</div>' +
        '</form>' +
      '</div>'
    );
  }

  function bindAppUpdateEvents(body) {
    var refreshBtn = body.querySelector('#ae-admin-upd-refresh');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        loadAppUpdate(true);
      });
    }

    var form = body.querySelector('#ae-admin-upd-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!hasPermission('AlEhsan::settings') || state.appUpdate.saving) return;

      var errEl = body.querySelector('#ae-admin-upd-form-err');
      function showFormErr(msg) {
        if (errEl) {
          errEl.textContent = msg;
          errEl.hidden = false;
        }
      }
      if (errEl) errEl.hidden = true;

      function val(id) {
        var el = body.querySelector('#' + id);
        return el ? String(el.value || '').trim() : '';
      }
      var semverRe = /^\d+\.\d+\.\d+$/;
      var latestWebVersion = val('ae-upd-latest-web-ver');
      var minWebVersion = val('ae-upd-min-web-ver');
      var latestWebBuild = parseInt(val('ae-upd-latest-web-build'), 10);
      var minWebBuild = parseInt(val('ae-upd-min-web-build'), 10);
      var latestAndroidVersion = val('ae-upd-latest-android-ver');
      var latestAndroidCode = parseInt(val('ae-upd-latest-android-code'), 10);
      var minAndroidCode = parseInt(val('ae-upd-min-android-code'), 10);
      var androidDownloadUrl = val('ae-upd-android-url');
      var releaseNotesEn = val('ae-upd-notes-en');
      var releaseNotesUr = val('ae-upd-notes-ur');
      var forceCb = body.querySelector('#ae-upd-force');
      var forceUpdate = Boolean(forceCb && forceCb.checked);

      if (!semverRe.test(latestWebVersion) || !semverRe.test(minWebVersion) || !semverRe.test(latestAndroidVersion)) {
        showFormErr(AE.t('Versions must use semantic format X.Y.Z (for example 1.1.0).', 'ورژن X.Y.Z فارمیٹ میں ہونا چاہیے (مثلاً 1.1.0)۔'));
        return;
      }
      if (auth() && typeof auth().compareSemver === 'function' && auth().compareSemver(minWebVersion, latestWebVersion) > 0) {
        showFormErr(AE.t('Minimum Web Version cannot be higher than Latest Web Version.', 'کم از کم ویب ورژن تازہ ترین ویب ورژن سے زیادہ نہیں ہو سکتا۔'));
        return;
      }
      if (!isFinite(latestWebBuild) || latestWebBuild < 1 || !isFinite(minWebBuild) || minWebBuild < 1 ||
          !isFinite(latestAndroidCode) || latestAndroidCode < 1 || !isFinite(minAndroidCode) || minAndroidCode < 1) {
        showFormErr(AE.t('Build and Android VersionCode values must be positive integers (1 or higher).', 'بلڈ اور اینڈرائیڈ ورژن کوڈ 1 یا اس سے بڑے مثبت اعداد ہونے چاہئیں۔'));
        return;
      }
      if (minWebBuild > latestWebBuild) {
        showFormErr(AE.t('Min Web Build cannot be higher than Latest Web Build.', 'کم از کم ویب بلڈ تازہ ترین ویب بلڈ سے زیادہ نہیں ہو سکتا۔'));
        return;
      }
      if (minAndroidCode > latestAndroidCode) {
        showFormErr(AE.t('Min Android VersionCode cannot be higher than Latest Android VersionCode.', 'کم از کم اینڈرائیڈ ورژن کوڈ تازہ ترین کوڈ سے زیادہ نہیں ہو سکتا۔'));
        return;
      }
      var validDownloadUrl = false;
      try {
        var dlParsed = new URL(androidDownloadUrl);
        var dlHost = dlParsed.hostname.toLowerCase();
        validDownloadUrl = dlParsed.protocol === 'https:' && Boolean(dlHost) && (
          dlHost === 'al-ehsan-live.pages.dev' ||
          dlHost === 'play.google.com' ||
          dlHost === 'github.com' ||
          (global.location && global.location.hostname && dlHost === global.location.hostname.toLowerCase())
        );
      } catch (_) { validDownloadUrl = false; }
      if (!validDownloadUrl) {
        showFormErr(AE.t('Android Download URL must be an official HTTPS release URL (al-ehsan-live.pages.dev, play.google.com, or github.com).', 'اینڈرائیڈ ڈاؤن لوڈ لنک مستند https:// ریلیز لنک ہونا چاہیے۔'));
        return;
      }

      var payload = {
        latestWebVersion: latestWebVersion,
        minWebVersion: minWebVersion,
        latestWebBuild: latestWebBuild,
        minWebBuild: minWebBuild,
        latestAndroidVersion: latestAndroidVersion,
        latestAndroidCode: latestAndroidCode,
        minAndroidCode: minAndroidCode,
        androidDownloadUrl: androidDownloadUrl,
        releaseNotesEn: releaseNotesEn,
        releaseNotesUr: releaseNotesUr,
        forceUpdate: forceUpdate
      };

      state.appUpdate.policy = Object.assign({}, state.appUpdate.policy || {}, payload);
      state.appUpdate.saving = true;
      state.appUpdate.error = '';
      state.appUpdate.success = '';
      renderActiveTabBody();

      var seq = state.renderSeq;
      apiCall('/api/app/version', {
        method: 'PUT',
        body: payload
      }).then(function (res) {
        state.appUpdate.saving = false;
        if (seq !== state.renderSeq) return;
        if (!res.ok || !res.data || res.data.ok === false) {
          state.appUpdate.error = extractError(res, 'Could not publish App Update policy.', 'ایپ اپ ڈیٹ پالیسی شائع نہیں ہو سکی۔');
          renderActiveTabBody();
          return;
        }
        state.appUpdate.loaded = true;
        state.appUpdate.policy = normAppUpdatePolicy(res.data);
        state.appUpdate.success = AE.t(
          'App Update policy published successfully.',
          'ایپ اپ ڈیٹ پالیسی کامیابی سے شائع کر دی گئی۔'
        );
        AE.toast(state.appUpdate.success);
        renderActiveTabBody();
        if (state.audit.loaded) loadAudit(true);
      });
    });
  }

  // =========================================================================
  // 12. TAB SWITCHING & BODY BINDING
  // =========================================================================
  function triggerActiveTabLoad(force) {
    if (state.activeTab === 'dashboard') {
      if (force || !state.dashboard.loaded) loadDashboard(force);
    } else if (state.activeTab === 'users') {
      if (force || !state.users.loaded) loadUsers(force);
    } else if (state.activeTab === 'roles') {
      if (force || !state.roles.loaded) loadRoles(force);
    } else if (state.activeTab === 'audit') {
      if (force || !state.audit.loaded) loadAudit(force);
    } else if (state.activeTab === 'verification') {
      if (force || !state.verification.loaded) loadVerificationSettings(force);
    } else if (state.activeTab === 'app-update') {
      if (force || !state.appUpdate.loaded) loadAppUpdate(force);
    }
  }

  function renderActiveTabBody() {
    if (!state.container || !document.contains(state.container)) return;
    var body = state.container.querySelector('#ae-admin-tab-body');
    if (!body) return;

    // Preserve search input focus and caret across debounced re-renders
    var restoreSearchFocus = false;
    var selStart = 0;
    var selEnd = 0;
    if (state.activeTab === 'users' && document.activeElement && document.activeElement.id === 'ae-admin-user-q') {
      restoreSearchFocus = true;
      try {
        selStart = document.activeElement.selectionStart || 0;
        selEnd = document.activeElement.selectionEnd || 0;
      } catch (_) {}
    }

    var tabBtns = state.container.querySelectorAll('.ae-admin-tab[data-admin-tab]');
    for (var i = 0; i < tabBtns.length; i++) {
      var isAct = tabBtns[i].getAttribute('data-admin-tab') === state.activeTab;
      tabBtns[i].classList.toggle('is-active', isAct);
      tabBtns[i].setAttribute('aria-selected', isAct ? 'true' : 'false');
    }

    var tabs = getPermittedTabs();
    if (!tabs.length) {
      body.innerHTML =
        renderActivePermissionsHtml() +
        '<div class="ae-admin-empty">' +
          AE.esc(AE.t('Use the quick-action buttons above to access your permitted administrative modules.', 'اپنے مجاز ایڈمن ماڈیولز تک رسائی کے لیے اوپر موجود فوری بٹن استعمال کریں۔')) +
        '</div>';
      return;
    }

    if (state.activeTab === 'dashboard') {
      body.innerHTML = renderDashboardTabHtml();
    } else if (state.activeTab === 'users') {
      body.innerHTML = renderUsersTabHtml();
    } else if (state.activeTab === 'roles') {
      body.innerHTML = renderRolesTabHtml();
    } else if (state.activeTab === 'audit') {
      body.innerHTML = renderAuditTabHtml();
    } else if (state.activeTab === 'verification') {
      body.innerHTML = renderVerificationTabHtml();
    } else if (state.activeTab === 'app-update') {
      body.innerHTML = renderAppUpdateTabHtml();
    }

    bindAvatarFallbacks(body);
    bindTabBodyEvents(body);

    if (restoreSearchFocus) {
      var nextSearch = body.querySelector('#ae-admin-user-q');
      if (nextSearch) {
        try {
          nextSearch.focus();
          nextSearch.setSelectionRange(selStart, selEnd);
        } catch (_) {}
      }
    }
  }

  function bindTabBodyEvents(body) {
    var dashRefresh = body.querySelector('#ae-admin-dash-refresh');
    if (dashRefresh) {
      dashRefresh.addEventListener('click', function () { loadDashboard(true); });
    }

    var uSearch = body.querySelector('#ae-admin-user-q');
    if (uSearch) {
      uSearch.addEventListener('input', function () {
        state.users.q = uSearch.value;
        state.users.page = 1;
        if (userSearchDebounce) clearTimeout(userSearchDebounce);
        userSearchDebounce = setTimeout(function () { loadUsers(true); }, 320);
      });
      uSearch.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (userSearchDebounce) clearTimeout(userSearchDebounce);
          state.users.q = uSearch.value;
          state.users.page = 1;
          loadUsers(true);
        }
      });
    }
    var uRole = body.querySelector('#ae-admin-user-role');
    if (uRole) {
      uRole.addEventListener('change', function () {
        state.users.role = uRole.value;
        state.users.page = 1;
        loadUsers(true);
      });
    }
    var uStatus = body.querySelector('#ae-admin-user-status');
    if (uStatus) {
      uStatus.addEventListener('change', function () {
        state.users.status = uStatus.value;
        state.users.page = 1;
        loadUsers(true);
      });
    }
    var uRefresh = body.querySelector('#ae-admin-user-refresh');
    if (uRefresh) {
      uRefresh.addEventListener('click', function () { loadUsers(true); });
    }
    var uPrev = body.querySelector('#ae-admin-users-prev');
    if (uPrev) {
      uPrev.addEventListener('click', function () {
        if (state.users.page > 1) {
          state.users.page--;
          loadUsers(true);
        }
      });
    }
    var uNext = body.querySelector('#ae-admin-users-next');
    if (uNext) {
      uNext.addEventListener('click', function () {
        var totalPages = Math.max(1, Math.ceil((state.users.total || 0) / (state.users.limit || 25)));
        if (state.users.page < totalPages) {
          state.users.page++;
          loadUsers(true);
        }
      });
    }

    var rRefresh = body.querySelector('#ae-admin-roles-refresh');
    if (rRefresh) {
      rRefresh.addEventListener('click', function () { loadRoles(true); });
    }
    var newRoleBtn = body.querySelector('#ae-admin-new-role-btn');
    if (newRoleBtn) {
      newRoleBtn.addEventListener('click', function () { openRoleEditor('create', null); });
    }
    bindRoleEditorEvents(body);

    var aAction = body.querySelector('#ae-admin-audit-action');
    if (aAction) {
      aAction.addEventListener('change', function () {
        state.audit.action = aAction.value;
        state.audit.offset = 0;
        loadAudit(true);
      });
    }
    var aRefresh = body.querySelector('#ae-admin-audit-refresh');
    if (aRefresh) {
      aRefresh.addEventListener('click', function () { loadAudit(true); });
    }
    var aPrev = body.querySelector('#ae-admin-audit-prev');
    if (aPrev) {
      aPrev.addEventListener('click', function () {
        state.audit.offset = Math.max(0, state.audit.offset - state.audit.limit);
        loadAudit(true);
      });
    }
    var aNext = body.querySelector('#ae-admin-audit-next');
    if (aNext) {
      aNext.addEventListener('click', function () {
        if (state.audit.offset + state.audit.limit < state.audit.total) {
          state.audit.offset += state.audit.limit;
          loadAudit(true);
        }
      });
    }

    if (state.activeTab === 'verification') {
      bindVerificationEvents(body);
    } else if (state.activeTab === 'app-update') {
      bindAppUpdateEvents(body);
    }
  }

  function selectTab(tabId) {
    var tabs = getPermittedTabs();
    var valid = false;
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].id === tabId) { valid = true; break; }
    }
    if (!valid) return;
    state.activeTab = tabId;
    var top = AE.navStack && AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : null;
    if (top && top.route === 'admin') {
      if (!top.params || typeof top.params !== 'object') top.params = {};
      top.params.tab = tabId;
    }
    renderActiveTabBody();
    triggerActiveTabLoad(false);
  }

  function rerenderAdminView(forceLoad) {
    if (state.container && document.contains(state.container)) {
      renderAdminView(state.container, { tab: state.activeTab, forceLoad: Boolean(forceLoad) });
    }
  }

  // =========================================================================
  // 13. REGISTER VIEW 'admin'
  // =========================================================================
  function renderAdminView(container, params) {
    injectComplementaryStyles();
    state.container = container;
    state.renderSeq++;

    AE.setTopbar({
      title: AE.t('Admin & Role Management', 'ایڈمن اور رول مینجمنٹ'),
      showSearch: false,
      showLang: true
    });

    // Strict frontend access gate
    if (!isAuthenticated() || !hasAdminAccess()) {
      renderAccessDenied(container);
      return;
    }

    var tabs = getPermittedTabs();
    function isTabPermitted(tid) {
      if (!tid) return false;
      for (var k = 0; k < tabs.length; k++) {
        if (tabs[k].id === tid) return true;
      }
      return false;
    }
    var paramTab = (params && params.tab) ? String(params.tab) : '';
    if (paramTab && isTabPermitted(paramTab)) {
      state.activeTab = paramTab;
    } else if (!isTabPermitted(state.activeTab) && tabs.length) {
      state.activeTab = tabs[0].id;
    }

    container.innerHTML =
      '<section class="ae-admin-shell">' +
        renderShellHeaderHtml() +
        renderTabsHtml(tabs) +
        '<div id="ae-admin-tab-body" role="tabpanel"></div>' +
      '</section>';

    bindAvatarFallbacks(container);

    // Single delegated click handler on freshly created shell (no duplicate listeners across tab renders)
    var shell = container.querySelector('.ae-admin-shell');
    if (shell) {
      shell.addEventListener('click', function (e) {
        var target = e.target;
        if (!target || !target.closest) return;

        var jump = target.closest('[data-admin-jump]');
        if (jump) {
          var route = jump.getAttribute('data-admin-jump');
          if (route) AE.navigate(route);
          return;
        }

        var tabBtn = target.closest('[data-admin-tab]');
        if (tabBtn) {
          selectTab(tabBtn.getAttribute('data-admin-tab'));
          return;
        }

        var govIdBtn = target.closest('[data-admin-review-govid]');
        if (govIdBtn) {
          var uGov = findLoadedUser(govIdBtn.getAttribute('data-admin-review-govid'));
          if (uGov) openReviewGovIdSheet(uGov);
          return;
        }

        var assignBtn = target.closest('[data-admin-assign-roles]');
        if (assignBtn) {
          var u1 = findLoadedUser(assignBtn.getAttribute('data-admin-assign-roles'));
          if (u1) openAssignRolesSheet(u1);
          return;
        }

        var editBtn = target.closest('[data-admin-edit-user]');
        if (editBtn) {
          var u2 = findLoadedUser(editBtn.getAttribute('data-admin-edit-user'));
          if (u2) openEditUserSheet(u2);
          return;
        }

        var suspBtn = target.closest('[data-admin-toggle-suspend]');
        if (suspBtn) {
          var u3 = findLoadedUser(suspBtn.getAttribute('data-admin-toggle-suspend'));
          if (u3) openToggleSuspendSheet(u3);
          return;
        }

        var delBtn = target.closest('[data-admin-delete-user]');
        if (delBtn) {
          var u4 = findLoadedUser(delBtn.getAttribute('data-admin-delete-user'));
          if (u4) openDeleteUserSheet(u4);
          return;
        }

        var roleEditBtn = target.closest('[data-admin-role-edit]');
        if (roleEditBtn) {
          var r1 = findLoadedRole(roleEditBtn.getAttribute('data-admin-role-edit'));
          if (r1) openRoleEditor('edit', r1);
          return;
        }

        var roleDelBtn = target.closest('[data-admin-role-delete]');
        if (roleDelBtn) {
          var r2 = findLoadedRole(roleDelBtn.getAttribute('data-admin-role-delete'));
          if (r2) openDeleteRoleSheet(r2);
        }
      });
    }

    renderActiveTabBody();
    triggerActiveTabLoad(Boolean(params && params.forceLoad));
  }

  AE.registerView('admin', renderAdminView);

  // React to auth changes cleanly (always clear cached slices & stale timers)
  function onAuthStateChanged(ev) {
    if (ev && ev.detail && ev.detail.reason === 'onboarding_policy') {
      var pol = ev.detail.onboardingPolicy ? normVerificationPolicy(ev.detail.onboardingPolicy) : null;
      if (pol) {
        if (state.dashboard.loaded) state.dashboard.onboardingPolicy = pol;
        if (state.verification.loaded && !state.verification.saving) {
          state.verification.policy = Object.assign({}, state.verification.policy || {}, pol);
        }
      }
      return;
    }
    if (userSearchDebounce) {
      clearTimeout(userSearchDebounce);
      userSearchDebounce = null;
    }
    state.dashboard.loaded = false;
    state.dashboard.loading = false;
    state.dashboard.stats = null;
    state.dashboard.recentAudit = [];
    state.dashboard.actor = null;
    state.dashboard.onboardingPolicy = null;
    state.users.loaded = false;
    state.users.loading = false;
    state.users.items = [];
    state.roles.loaded = false;
    state.roles.loading = false;
    state.roles.items = [];
    state.roles.editor = null;
    state.audit.loaded = false;
    state.audit.loading = false;
    state.audit.items = [];
    state.verification.loaded = false;
    state.verification.loading = false;
    state.verification.saving = false;
    state.verification.error = '';
    state.verification.success = '';
    state.verification.policy = null;
    state.appUpdate.loaded = false;
    state.appUpdate.loading = false;
    state.appUpdate.saving = false;
    state.appUpdate.policy = null;
    if (!state.container || !document.contains(state.container)) return;
    var cur = AE.navStack && AE.navStack.length ? AE.navStack[AE.navStack.length - 1] : null;
    if (cur && cur.route === 'admin') {
      if (!isAuthenticated() || !hasAdminAccess()) {
        if (AE && typeof AE.closeSheet === 'function') { try { AE.closeSheet(); } catch (_) {} }
      }
      rerenderAdminView(true);
    }
  }
  global.addEventListener('ae-auth-changed', onAuthStateChanged);
  document.addEventListener('ae:auth-change', onAuthStateChanged);

  // =========================================================================
  // 14. PUBLIC GLOBAL API: window.AEAdmin
  // =========================================================================
  global.AEAdmin = {
    open: function (tab) {
      AE.navigate('admin', tab ? { tab: tab } : {});
    },
    setTab: function (tab) {
      selectTab(tab);
    },
    refresh: function () {
      if (!isAuthenticated() || !hasAdminAccess()) {
        rerenderAdminView();
        return;
      }
      triggerActiveTabLoad(true);
    },
    getState: function () {
      return {
        activeTab: state.activeTab,
        usersPage: state.users.page,
        usersTotal: state.users.total,
        rolesCount: state.roles.items.length,
        auditTotal: state.audit.total
      };
    },
    DEFAULT_ACL_TREE: DEFAULT_ACL_TREE
  };
})(typeof window !== 'undefined' ? window : globalThis);
