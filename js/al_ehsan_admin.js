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
      id: 'AlEhsan::mulaakhat',
      title: 'Mulaakhat Sessions & Queue',
      titleUr: 'ملاقات سیشن اور قطار',
      description: 'Manage Mulaakhat sessions, live token queues, and SPOC attendee desk.',
      descriptionUr: 'ملاقات سیشنز، لائیو ٹوکن قطار اور ایس پی او سی ڈیسک کا انتظام۔',
      children: [
        {
          id: 'AlEhsan::mulaakhat_session_control',
          title: 'Control Mulaakhat Sessions',
          titleUr: 'ملاقات سیشن کنٹرول',
          description: 'Create, open, pause, close Mulaakhat sessions, and toggle queue requests.',
          descriptionUr: 'ملاقات سیشن بنانا، کھولنا، روکنا، بند کرنا اور درخواستیں آن/آف کرنا۔',
          children: []
        },
        {
          id: 'AlEhsan::mulaakhat_queue_manage',
          title: 'Manage Mulaakhat Queue',
          titleUr: 'ملاقات قطار انتظام',
          description: 'Call tokens, update attendee queue status, and record Rabta logs.',
          descriptionUr: 'ٹوکن بلانا، قطار کی صورتحال بدلنا اور ربط ریکارڈ کرنا۔',
          children: []
        },
        {
          id: 'AlEhsan::mulaakhat_spoc_view',
          title: 'SPOC Queue & Basic Profile View',
          titleUr: 'ایس پی او سی قطار و بنیادی معلومات',
          description: 'Read-only Mulaakhat queue view with safe basic Saalik info (Sabaq levels and Female restricted PII hidden).',
          descriptionUr: 'صرف مطالعہ ایس پی او سی فہرست (سبق لیول اور خواتین کی نجی معلومات پوشیدہ)۔',
          children: []
        }
      ]
    },
    {
      id: 'AlEhsan::directory_manage',
      title: 'Manage Khulafa & Majalis Directory',
      titleUr: 'خلفاء و مجالس ڈائریکٹری انتظام',
      description: 'Create, edit, and maintain official Khulafa and Majalis directories.',
      descriptionUr: 'آفیشل خلفاء اور مجالس کی فہرست بنانا اور ترمیم کرنا۔',
      children: []
    },
    {
      id: 'AlEhsan::khidmat_manage',
      title: 'Manage Khidmat Volunteers',
      titleUr: 'خدمت رضاکار انتظام',
      description: 'Review, approve, and coordinate Khidmat volunteer registrations.',
      descriptionUr: 'خدمت رضاکاروں کی درخواستوں کا جائزہ، منظوری اور رابطہ۔',
      children: []
    },
    {
      id: 'AlEhsan::services_manage',
      title: 'Manage Khanqah Services',
      titleUr: 'خانقاہ خدمات انتظام',
      description: 'Configure and manage Khanqah service links and official resources.',
      descriptionUr: 'خانقاہ کی خدمات کے لنکس اور وسائل کی ترتیب۔',
      children: []
    },
    {
      id: 'AlEhsan::books_manage',
      title: 'Manage Hazrath DB Books & Popular List',
      titleUr: 'کتبِ حضرت اور مقبول کتب انتظام',
      description: 'Publish books of Hazrath Peer Zulfiqar DB, add new titles, and control Most Popular ranking.',
      descriptionUr: 'حضرت پیر ذوالفقار دامت برکاتہم کی کتب شائع کریں اور مقبول ترین فہرست ترتیب دیں۔',
      children: []
    },
    {
      id: 'AlEhsan::messages_send',
      title: 'Send Member Messages & Broadcasts',
      titleUr: 'پیغامات و نشریات ارسال',
      description: 'Send direct or broadcast messages to Al-Ehsan members.',
      descriptionUr: 'اراکین کو براہِ راست یا اجتماعی پیغامات ارسال کرنا۔',
      children: []
    },
    {
      id: 'AlEhsan::rbac',
      title: 'Roles & Team Access',
      titleUr: 'عہدے اور ٹیم اختیارات',
      description: 'Manage team roles, member access, and activity history.',
      descriptionUr: 'ٹیم عہدے، اراکین کی رسائی اور سرگرمیوں کی تاریخ کا انتظام۔',
      children: [
        {
          id: 'AlEhsan::rbac_roles_view',
          title: 'View Roles & Access',
          titleUr: 'عہدے اور اختیارات دیکھیں',
          description: 'View configured roles and what each role can access.',
          descriptionUr: 'موجودہ عہدے اور ان کے اختیارات دیکھیں۔',
          children: []
        },
        {
          id: 'AlEhsan::rbac_roles_manage',
          title: 'Create, Edit & Delete Roles',
          titleUr: 'عہدے بنائیں، ترمیم و حذف کریں',
          description: 'Create custom roles, adjust permissions, and remove custom roles.',
          descriptionUr: 'نئے عہدے بنائیں، اختیارات بدلیں اور غیر بنیادی عہدے حذف کریں۔',
          children: []
        },
        {
          id: 'AlEhsan::rbac_users_assign',
          title: 'Assign Roles to Members',
          titleUr: 'اراکین کو عہدے تفویض کریں',
          description: 'Assign or remove roles for members under your level.',
          descriptionUr: 'اپنے دائرہ اختیار میں اراکین کو عہدے تفویض یا منسوخ کریں۔',
          children: []
        },
        {
          id: 'AlEhsan::rbac_audit_view',
          title: 'View Activity History',
          titleUr: 'سرگرمیوں کی تاریخ دیکھیں',
          description: 'Review sign-in, profile, feature, and admin change history.',
          descriptionUr: 'لاگ ان، پروفائل، سہولیات اور انتظامی تبدیلیوں کا ریکارڈ دیکھیں۔',
          children: []
        }
      ]
    },
    {
      id: 'AlEhsan::settings',
      title: 'App Settings',
      titleUr: 'ایپ ترتیبات',
      description: 'Manage app features, verification options, and app updates.',
      descriptionUr: 'ایپ سہولیات، تصدیقی ترتیبات اور اپ ڈیٹس کا انتظام۔',
      children: []
    }
  ];

  var AUDIT_ACTIONS = [
    { value: '',                                  en: 'All Activity',                  ur: 'تمام سرگرمیاں' },
    { value: 'settings.frontend_features_update', en: 'Updated App Features',          ur: 'ایپ سہولیات اپ ڈیٹ کیں' },
    { value: 'settings.frontend_features_reset',  en: 'Restored Default Features',     ur: 'سہولیات اصل حالت پر بحال کیں' },
    { value: 'settings.frontend_features_restore',en: 'Restored Previous Version',     ur: 'پچھلا ورژن بحال کیا' },
    { value: 'auth.login',                        en: 'Member Signed In',              ur: 'رکن سائن ان ہوا' },
    { value: 'auth.dev_login',                    en: 'Signed In (Local Preview)',     ur: 'سائن ان (مقامی پیش نظارہ)' },
    { value: 'auth.logout',                       en: 'Member Signed Out',             ur: 'رکن سائن آؤٹ ہوا' },
    { value: 'profile.update',                    en: 'Profile Updated',               ur: 'پروفائل اپ ڈیٹ' },
    { value: 'profile.selfie_verified',           en: 'Live Selfie Verified',          ur: 'لائیو سیلفی تصدیق شدہ' },
    { value: 'profile.gov_id_uploaded',           en: 'Government ID Uploaded',        ur: 'سرکاری شناختی کارڈ اپ لوڈ' },
    { value: 'gov_id.admin_viewed',               en: 'Admin Viewed ID',               ur: 'ایڈمن نے شناختی کارڈ دیکھا' },
    { value: 'gov_id.verified',                   en: 'Government ID Approved',        ur: 'شناختی کارڈ منظور' },
    { value: 'gov_id.rejected',                   en: 'Government ID Rejected',        ur: 'شناختی کارڈ مسترد' },
    { value: 'rbac.role_create',                  en: 'Created New Role',              ur: 'نیا عہدہ بنایا گیا' },
    { value: 'rbac.role_update',                  en: 'Updated Role Access',           ur: 'عہدے کے اختیارات بدلے گئے' },
    { value: 'rbac.role_delete',                  en: 'Deleted Custom Role',           ur: 'عہدہ حذف کیا گیا' },
    { value: 'rbac.user_roles_update',            en: 'Changed Member Roles',          ur: 'رکن کے عہدے بدلے گئے' },
    { value: 'user.suspend',                      en: 'Suspended Account',             ur: 'اکاؤنٹ معطل کیا گیا' },
    { value: 'user.unsuspend',                    en: 'Restored Account',              ur: 'اکاؤنٹ بحال کیا گیا' },
    { value: 'user.admin_edit',                   en: 'Admin Edited Member',           ur: 'ایڈمن نے پروفائل ترمیم کی' },
    { value: 'user.admin_delete',                 en: 'Deleted Member Account',        ur: 'رکن کا اکاؤنٹ حذف کیا گیا' },
    { value: 'user.request_admin_verification',   en: 'Requested Admin Verification',  ur: 'ایڈمن تصدیق کی درخواست کی' },
    { value: 'mulaakhat.session_create',          en: 'Created Mulaakhat Session',     ur: 'ملاقات سیشن بنایا گیا' },
    { value: 'mulaakhat.session_update',          en: 'Updated Mulaakhat Session',     ur: 'ملاقات سیشن اپ ڈیٹ کیا' },
    { value: 'mulaakhat.queue_update',            en: 'Updated Mulaakhat Queue',       ur: 'ملاقات قطار اپ ڈیٹ کی' },
    { value: 'directory.shaikh_create',           en: 'Added Shaikh to Directory',     ur: 'ڈائریکٹری میں شیخ شامل کیا' },
    { value: 'directory.shaikh_update',           en: 'Updated Shaikh Entry',          ur: 'شیخ اندراج اپ ڈیٹ کیا' },
    { value: 'directory.shaikh_delete',           en: 'Removed Shaikh Entry',          ur: 'شیخ اندراج حذف کیا' },
    { value: 'directory.majlis_create',           en: 'Added Majlis to Directory',     ur: 'ڈائریکٹری میں مجلس شامل کی' },
    { value: 'directory.majlis_update',           en: 'Updated Majlis Entry',          ur: 'مجلس اندراج اپ ڈیٹ کیا' },
    { value: 'directory.majlis_delete',           en: 'Removed Majlis Entry',          ur: 'مجلس اندراج حذف کیا' },
    { value: 'khidmat.review',                    en: 'Reviewed Khidmat Volunteer',    ur: 'خدمت رضاکار کا جائزہ لیا' },
    { value: 'services.update',                   en: 'Updated Our Services Links',    ur: 'ہماری خدمات لنکس اپ ڈیٹ کیے' },
    { value: 'message.send',                      en: 'Sent Inbox Message',            ur: 'ان باکس پیغام ارسال کیا' },
    { value: 'announcement.create',               en: 'Published Announcement',        ur: 'اعلان شائع کیا گیا' },
    { value: 'settings.app_version_update',       en: 'Updated App Release',           ur: 'ایپ اپ ڈیٹ پالیسی بدلی گئی' },
    { value: 'settings.onboarding_policy_update', en: 'Updated Verification Options',  ur: 'تصدیقی ترتیبات بدلی گئیں' }
  ];

  var AUDIT_ACTION_LABELS = {};
  for (var aai = 0; aai < AUDIT_ACTIONS.length; aai++) {
    if (AUDIT_ACTIONS[aai].value) {
      AUDIT_ACTION_LABELS[AUDIT_ACTIONS[aai].value] = [AUDIT_ACTIONS[aai].en, AUDIT_ACTIONS[aai].ur];
    }
  }

  var ERROR_MESSAGES = {
    forbidden: ['You do not have permission for this action.', 'آپ کو اس عمل کی اجازت حاصل نہیں ہے۔'],
    super_admin_required: ['Only a Super Admin can manage app features.', 'صرف سپر ایڈمن ہی ایپ سہولیات کا انتظام کر سکتا ہے۔'],
    unauthorized: ['Your session has ended. Please sign in again.', 'آپ کا سیشن ختم ہو گیا ہے۔ براہِ کرم دوبارہ سائن ان کریں۔'],
    csrf_invalid: ['Security check expired. Please refresh the page and try again.', 'سیکیورٹی تصدیق کی مدت ختم ہو گئی۔ صفحہ تازہ کر کے دوبارہ کوشش کریں۔'],
    database_unavailable: ['Service is temporarily unavailable. Please try again in a moment.', 'سروس عارضی طور پر دستیاب نہیں ہے۔ کچھ دیر بعد دوبارہ کوشش کریں۔'],
    db_not_configured: ['Admin service is not ready yet.', 'ایڈمن سروس ابھی تیار نہیں ہے۔'],
    database_error: ['Something went wrong while saving. Please try again.', 'محفوظ کرتے وقت مسئلہ پیش آیا۔ براہِ کرم دوبارہ کوشش کریں۔'],
    last_super_admin: ['You cannot remove the last active Super Admin.', 'آخری فعال سپر ایڈمن کو ہٹایا یا حذف نہیں کیا جا سکتا۔'],
    last_super_admin_protected: ['You cannot remove or suspend the last active Super Admin.', 'آخری فعال سپر ایڈمن کو ہٹایا یا معطل نہیں کیا جا سکتا۔'],
    cannot_delete_self: ['You cannot remove your own account here.', 'آپ یہاں سے اپنا اکاؤنٹ حذف نہیں کر سکتے۔'],
    use_profile_self_delete: ['Use your Profile screen to delete your own account.', 'اپنا اکاؤنٹ حذف کرنے کے لیے پروفائل اسکرین استعمال کریں۔'],
    cannot_suspend_self: ['You cannot suspend your own account.', 'آپ اپنا اکاؤنٹ معطل نہیں کر سکتے۔'],
    cannot_manage_target_user: ['You cannot change an account with higher or equal access.', 'آپ اپنے برابر یا اعلیٰ اختیار والے اکاؤنٹ میں تبدیلی نہیں کر سکتے۔'],
    cannot_edit_higher_or_equal_role: ['You cannot edit a role at or above your access level.', 'آپ اپنے برابر یا اعلیٰ درجے کے عہدے میں ترمیم نہیں کر سکتے۔'],
    privilege_escalation: ['You cannot grant access higher than your own role.', 'آپ اپنے درجے سے اوپر اختیار نہیں دے سکتے۔'],
    privilege_escalation_denied: ['You cannot grant access higher than your own role.', 'آپ اپنے درجے سے اوپر اختیار نہیں دے سکتے۔'],
    system_role_protected: ['Built-in roles cannot be deleted.', 'بنیادی عہدے حذف نہیں کیے جا سکتے۔'],
    role_slug_exists: ['A role with this short code already exists.', 'اس نام کا عہدہ پہلے سے موجود ہے۔'],
    invalid_role_name: ['Role name must be between 2 and 60 characters.', 'عہدے کا نام 2 سے 60 حروف کے درمیان ہونا چاہیے۔'],
    invalid_role_slug: ['Short code must use lowercase letters, numbers, or underscores.', 'مختصر کوڈ میں صرف چھوٹے انگریزی حروف، اعداد یا انڈراسکور ہوں۔'],
    invalid_priority: ['Access level must be between 20 and 999.', 'رسائی کا درجہ 20 سے 999 کے درمیان ہونا چاہیے۔'],
    invalid_permissions: ['One or more selected permissions are not valid.', 'منتخب کردہ اجازتوں میں سے ایک یا زیادہ درست نہیں ہیں۔'],
    invalid_display_name: ['Full name must be between 2 and 80 characters.', 'نام 2 سے 80 حروف کے درمیان ہونا چاہیے۔'],
    invalid_address_line1: ['Street address must be between 3 and 160 characters.', 'پتہ 3 سے 160 حروف کے درمیان ہونا چاہیے۔'],
    invalid_city: ['City must be between 2 and 80 characters.', 'شہر کا نام 2 سے 80 حروف کے درمیان ہونا چاہیے۔'],
    invalid_state: ['State or province must be between 2 and 80 characters.', 'صوبہ یا ریاست کا نام 2 سے 80 حروف کے درمیان ہونا چاہیے۔'],
    invalid_postal_code: ['Postal code must be 3 to 16 letters or numbers.', 'پوسٹل کوڈ 3 سے 16 حروف یا اعداد پر مشتمل ہونا چاہیے۔'],
    invalid_country_code: ['Please select a valid country.', 'براہِ کرم درست ملک منتخب کریں۔'],
    invalid_country_name: ['Country name must be between 2 and 80 characters.', 'ملک کا نام 2 سے 80 حروف کے درمیان ہونا چاہیے۔'],
    invalid_phone: ['Please enter a valid phone number (7 to 20 digits).', 'براہِ کرم درست فون نمبر درج کریں (7 سے 20 ہندسے)۔'],
    gov_id_not_uploaded: ['This member has not uploaded a Government ID yet.', 'اس رکن نے ابھی تک سرکاری شناختی کارڈ اپ لوڈ نہیں کیا۔'],
    invalid_decision: ['Please select Approve or Reject.', 'براہِ کرم منظوری یا مسترد کرنے کا انتخاب کریں۔'],
    invalid_reason: ['Please enter a brief reason (up to 240 characters).', 'براہِ کرم مختصر وجہ درج کریں (زیادہ سے زیادہ 240 حروف)۔'],
    invalid_version: ['Please enter a version number like 1.1.0.', 'براہِ کرم درست ورژن نمبر درج کریں (مثلاً 1.1.0)۔'],
    invalid_semver: ['Please enter a version number like 1.1.0.', 'براہِ کرم درست ورژن نمبر درج کریں (مثلاً 1.1.0)۔'],
    invalid_build: ['Version numbers must be 1 or higher.', 'ورژن نمبر 1 یا اس سے زیادہ ہونا چاہیے۔'],
    invalid_download_url: ['Download link must be a secure https:// link.', 'ڈاؤن لوڈ لنک درست https:// لنک ہونا چاہیے۔'],
    invalid_android_download_url: ['Download link must be a secure https:// link.', 'ڈاؤن لوڈ لنک درست https:// لنک ہونا چاہیے۔'],
    invalid_setting: ['Invalid setting value.', 'ترتیب کی قدر درست نہیں ہے۔'],
    invalid_gender: ['Please select Male Saalik or Female Saalik.', 'براہِ کرم مرد سالک یا خاتون سالکہ منتخب کریں۔'],
    not_required_for_female_saalik: ['Live selfie and Government ID are not required for Female Saalik accounts.', 'خاتون سالکہ کے اکاؤنٹ کے لیے لائیو سیلفی اور سرکاری شناختی کارڈ درکار نہیں۔'],
    selfie_disabled: ['Live selfie verification is currently turned off.', 'لائیو سیلفی کی تصدیق فی الحال بند ہے۔'],
    gov_id_disabled: ['Government ID verification is currently turned off.', 'سرکاری شناختی کارڈ کی تصدیق فی الحال بند ہے۔'],
    admin_verification_required: ['Member must complete Live Selfie and have a verified Government ID before Admin promotion.', 'ایڈمن عہدے کے لیے رکن کی لائیو سیلفی اور تصدیق شدہ سرکاری شناختی کارڈ ضروری ہے۔'],
    female_admin_selfie_restricted: ['Female Saalik accounts cannot upload Selfie or Government ID and can only be assigned the read-only SPOC role for console access.', 'خاتون سالکہ کے اکاؤنٹ کے لیے سیلفی یا شناختی کارڈ اپ لوڈ نہیں ہوتا، کنسول کے لیے صرف ریڈ اونلی ایس پی او سی عہدہ تفویض کیا جا سکتا ہے۔'],
    admin_cannot_clear_selfie: ['Cannot clear verified selfie for an account holding Admin Console access.', 'ایڈمن کنسول کی رسائی رکھنے والے اکاؤنٹ کی تصدیق شدہ سیلفی صاف نہیں کی جا سکتی۔'],
    session_not_open: ['Session must be open before turning on Request Mulaakhat.', 'ملاقات کی درخواستیں آن کرنے سے پہلے سیشن کھلا ہونا ضروری ہے۔'],
    session_not_found: ['Mulaakhat session could not be found.', 'ملاقات سیشن نہیں ملا۔'],
    ticket_not_found: ['Queue ticket could not be found.', 'قطار ٹوکن نہیں ملا۔'],
    invalid_service_url: ['Service link must start with https://, http://, or mailto:.', 'سروس لنک https://، http:// یا mailto: سے شروع ہونا چاہیے۔'],
    missing_title_or_body: ['Please enter both a message title and message body.', 'براہِ کرم پیغام کا عنوان اور متن دونوں درج کریں۔'],
    recipient_not_found: ['Recipient account could not be found.', 'مطلوبہ رکن کا اکاؤنٹ نہیں ملا۔'],
    invalid_name_en: ['English name must be between 2 and 140 characters.', 'انگریزی نام 2 سے 140 حروف کے درمیان ہونا چاہیے۔'],
    invalid_title_en: ['English title must be between 2 and 160 characters.', 'انگریزی عنوان 2 سے 160 حروف کے درمیان ہونا چاہیے۔'],
    invalid_map_url: ['Map URL must be a valid http:// or https:// address.', 'نقشے کا لنک درست http:// یا https:// پتہ ہونا چاہیے۔'],
    invalid_stream_url: ['Stream URL must be a valid http:// or https:// address.', 'لائیو اسٹریم لنک درست http:// یا https:// پتہ ہونا چاہیے۔'],
    invalid_whatsapp: ['Please enter a valid WhatsApp number.', 'براہِ کرم درست واٹس ایپ نمبر درج کریں۔'],
    invalid_email: ['Please enter a valid email address.', 'براہِ کرم درست ای میل پتہ درج کریں۔']
  };

  // =========================================================================
  // 2. UNIFIED CRISP INLINE SVG ICONS (ZERO SUBSET FONT MISSING-GLYPH FALLBACKS)
  // =========================================================================
  var ADMIN_SVGS = {
    features: '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2" fill="var(--surface,#fff)"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2" fill="var(--surface,#fff)"/>',
    books: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5z"/><path d="M8 7.5h8M8 11.5h6"/>',
    shield: '<path d="M12 2.5l7.5 3v6.2c0 4.6-3.2 8.4-7.5 9.8-4.3-1.4-7.5-5.2-7.5-9.8V5.5l7.5-3z"/><polyline points="9.2 12.2 11.2 14.2 15.2 10"/>',
    dashboard: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/>',
    users: '<path d="M16 20v-1.8a3.8 3.8 0 0 0-3.8-3.8H6.8A3.8 3.8 0 0 0 3 18.2V20"/><circle cx="9.5" cy="7.5" r="3.5"/><path d="M21 20v-1.5a3.5 3.5 0 0 0-2.6-3.4"/><path d="M15.8 4.4a3.3 3.3 0 0 1 0 6.4"/>',
    roles: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9"/><path d="M17 6l3 3"/><path d="M14.5 8.5l2 2"/>',
    audit: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3.5 2"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    ban: '<circle cx="12" cy="12" r="9.5"/><line x1="5.5" y1="5.5" x2="18.5" y2="18.5"/>',
    chevron: '<polyline points="9 6 15 12 9 18"/>',
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l4.5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M10.5 9l8.5-4v14l-8.5-4"/>',
    ledger: '<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/>',
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/>',
    warn: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13.5"/><circle cx="12" cy="17" r="0.8" fill="currentColor" stroke="none"/>',
    idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6.5 16c.6-1.4 1.5-2 2.5-2s1.9.6 2.5 2"/><line x1="14" y1="10" x2="18.5" y2="10"/><line x1="14" y1="14" x2="18.5" y2="14"/>',
    app_update: '<rect x="5.5" y="2.5" width="13" height="19" rx="2.5"/><path d="M12 7v7"/><polyline points="9 11.5 12 14.5 15 11.5"/><line x1="10" y1="18" x2="14" y2="18"/>',
    queue: '<circle cx="12" cy="12" r="9.5"/><polyline points="12 7 12 12 15.5 14"/>',
    spoc: '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
    directory: '<path d="M12 21s-6.5-5.3-6.5-11a6.5 6.5 0 1 1 13 0c0 5.7-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.2"/>',
    khidmat: '<path d="M12 20.5s-7-4.4-7-9.5a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 11c0 5.1-7 9.5-7 9.5z"/>',
    services: '<circle cx="12" cy="12" r="9.5"/><line x1="2.5" y1="12" x2="21.5" y2="12"/><path d="M12 2.5a15.3 15.3 0 0 1 4 9.5 15.3 15.3 0 0 1-4 9.5 15.3 15.3 0 0 1-4-9.5 15.3 15.3 0 0 1 4-9.5z"/>',
    download: '<path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M4 19h16"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>'
  };

  function ico(name, size) {
    var s = size || 18;
    var p = ADMIN_SVGS[name] || ADMIN_SVGS.shield;
    return '<svg class="ae-adm-svg" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function authIcon(name, size, fallbackIco) {
    if (name === 'hijab' || name === 'pagadi') {
      if (auth() && typeof auth().icon === 'function') return auth().icon(name, size || 16);
    }
    return ico(fallbackIco || name, size || 18);
  }

  function injectComplementaryStyles() {
    // Styles live cleanly in js/al_ehsan_admin.css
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
    },
    queue: {
      loading: false,
      loaded: false,
      busy: false,
      error: '',
      sessions: [],
      selectedSessionId: '',
      activeSession: null,
      queue: [],
      counts: null,
      statusFilter: ''
    },
    spoc: {
      loading: false,
      loaded: false,
      error: '',
      q: '',
      city: '',
      gender: '',
      page: 1,
      limit: 50,
      total: 0,
      session: null,
      queue: [],
      saaliks: []
    },
    directory: {
      subTab: 'shaikhs',
      loading: false,
      loadedShaikhs: false,
      loadedMajalis: false,
      error: '',
      q: '',
      shaikhs: [],
      majalis: []
    },
    khidmat: {
      loading: false,
      loaded: false,
      busyId: '',
      error: '',
      status: '',
      q: '',
      items: [],
      total: 0
    },
    services: {
      subTab: 'links',
      loading: false,
      loaded: false,
      saving: false,
      error: '',
      success: '',
      items: [],
      isDefault: true,
      updatedAt: '',
      msgSending: false,
      msgError: '',
      msgSuccess: '',
      msgTargetMode: 'broadcast',
      msgUserId: '',
      msgCategory: 'admin',
      msgSenderEn: 'Khanqah Admin',
      msgSenderUr: 'انتظامیہ خانقاہ',
      msgTitleEn: '',
      msgTitleUr: '',
      msgBodyEn: '',
      msgBodyUr: '',
      msgTtlDays: '',
      sentHistory: []
    }
  };

  var userSearchDebounce = null;
  var spocSearchDebounce = null;
  var dirSearchDebounce = null;
  var khidmatSearchDebounce = null;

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
    var normGender = String(u.gender || '').trim().toLowerCase();
    var rawElig = (u.adminEligible && typeof u.adminEligible === 'object') ? u.adminEligible : null;
    var adminEligible = rawElig
      ? {
          hasSelfie: Boolean(rawElig.hasSelfie),
          hasGovId: Boolean(rawElig.hasGovId),
          govIdVerified: Boolean(rawElig.govIdVerified),
          eligible: Boolean(rawElig.eligible)
        }
      : {
          hasSelfie: selfieVerified && normGender !== 'female',
          hasGovId: govUploaded && normGender !== 'female',
          govIdVerified: govStatus === 'verified' && normGender !== 'female',
          eligible: Boolean(selfieVerified && govStatus === 'verified' && normGender !== 'female')
        };
    return {
      id: String(u.id || u.userId || u.user_id || ''),
      email: String(u.email || ''),
      displayName: String(u.displayName || u.display_name || u.name || ''),
      gender: normGender,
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
      adminEligible: adminEligible,
      adminVerificationRequested: Boolean(u.adminVerificationRequested || u.admin_verification_requested),
      hasAdminAccess: Boolean(u.hasAdminAccess || u.has_admin_access),
      sabaqLevel: String(u.sabaqLevel || u.sabaq_level || '').trim(),
      rabtaMessageRecency: String(u.rabtaMessageRecency || u.rabta_message_recency || '').trim(),
      rabtaMulaakhatRecency: String(u.rabtaMulaakhatRecency || u.rabta_mulaakhat_recency || '').trim(),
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
    if (isSuperAdmin() && hasPermission('AlEhsan::settings')) {
      tabs.push({ id: 'features', icon: 'features', en: 'App Features', ur: 'ایپ سہولیات' });
    }
    if (hasPermission('AlEhsan::dashboard')) {
      tabs.push({ id: 'dashboard', icon: 'dashboard', en: 'Overview', ur: 'جائزہ' });
    }
    if (hasPermission('AlEhsan::mulaakhat_session_control') || hasPermission('AlEhsan::mulaakhat_queue_manage')) {
      tabs.push({ id: 'queue', icon: 'queue', en: 'Queue Manager', ur: 'ملاقات قطار' });
    }
    if (hasPermission('AlEhsan::mulaakhat_spoc_view')) {
      tabs.push({ id: 'spoc', icon: 'spoc', en: 'SPOC View', ur: 'ایس پی او سی' });
    }
    if (hasPermission('AlEhsan::directory_manage')) {
      tabs.push({ id: 'directory', icon: 'directory', en: 'Directory', ur: 'ڈائریکٹری' });
    }
    if (hasPermission('AlEhsan::khidmat_manage')) {
      tabs.push({ id: 'khidmat', icon: 'khidmat', en: 'Khidmat', ur: 'خدمت' });
    }
    if (hasPermission('AlEhsan::services_manage') || hasPermission('AlEhsan::messages_send')) {
      tabs.push({ id: 'services', icon: 'services', en: 'Services & Inbox', ur: 'خدمات و پیغامات' });
    }
    if (isSuperAdmin() || hasPermission('AlEhsan::books_manage') || hasPermission('AlEhsan::services_manage') || hasPermission('AlEhsan::bayanaat_manage')) {
      tabs.push({ id: 'books', icon: 'books', en: 'Books & Popular', ur: 'کتب و مقبول' });
    }
    if (hasPermission('AlEhsan::users_view')) {
      tabs.push({ id: 'users', icon: 'users', en: 'Members', ur: 'اراکین' });
    }
    if (hasPermission('AlEhsan::rbac_roles_view') || hasPermission('AlEhsan::rbac_roles_manage')) {
      tabs.push({ id: 'roles', icon: 'roles', en: 'Roles', ur: 'عہدے' });
    }
    if (hasPermission('AlEhsan::rbac_audit_view')) {
      tabs.push({ id: 'audit', icon: 'audit', en: 'Activity', ur: 'سرگرمیاں' });
    }
    if (hasPermission('AlEhsan::settings')) {
      tabs.push({ id: 'verification', icon: 'shield', en: 'Verification', ur: 'تصدیق' });
      tabs.push({ id: 'app-update', icon: 'app_update', en: 'App Updates', ur: 'ایپ اپ ڈیٹ' });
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
  // 8. TAB: OVERVIEW (CLEAN, ACTIONABLE, ZERO JARGON)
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
      ? AE.t('Full Control', 'مکمل اختیار')
      : AE.t(granted.length + ' of ' + leafIds.length + ' Areas', granted.length + ' از ' + leafIds.length + ' حصے');

    var chipsHtml = '';
    if (superUser) {
      chipsHtml = '<div class="ae-admin-badges"><span class="ae-badge ae-badge-gold">' + ico('shield', 14) + ' ' + AE.esc(AE.t('Super Admin - Full access to all sections', 'سپر ایڈمن - تمام حصوں کا مکمل اختیار')) + '</span></div>';
    } else if (granted.length) {
      chipsHtml = '<div class="ae-admin-badges">' + granted.map(function (gid) {
        var node = lookup[gid];
        var lbl = node ? AE.t(node.title, node.titleUr || node.title) : gid;
        return '<span class="ae-admin-chip">' + AE.esc(lbl) + '</span>';
      }).join('') + '</div>';
    } else {
      chipsHtml = '<div class="ae-muted">' + AE.esc(AE.t('No admin areas assigned.', 'کوئی ایڈمن اختیار تفویض نہیں ہے۔')) + '</div>';
    }

    return (
      '<details class="ae-admin-panel" style="margin-bottom:14px;">' +
        '<summary style="cursor:pointer;list-style:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;min-height:36px;color:var(--text);">' +
          '<span style="display:inline-flex;align-items:center;gap:8px;">' + ico('shield', 18) + '<span>' + AE.esc(AE.t('Your Access Level', 'آپ کے اختیارات')) + '</span></span>' +
          '<span class="ae-badge ' + (superUser ? 'ae-badge-gold' : 'ae-badge-emerald') + '">' + AE.esc(countBadge) + '</span>' +
        '</summary>' +
        '<div style="margin-top:12px;">' + chipsHtml + '</div>' +
      '</details>'
    );
  }

  function renderDashboardTabHtml() {
    var d = state.dashboard;
    if (d.loading && !d.loaded) {
      return '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading overview...', 'جائزہ لوڈ ہو رہا ہے...')) + '</div>';
    }
    var errHtml = d.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(d.error) + '</div>' : '';
    var s = d.stats || {};
    var totalFeat = Number(s.totalFeatures) || (global.AEFeatures ? global.AEFeatures.CATALOG.length : 63);
    var activeFeat = Math.max(0, totalFeat - (Number(s.hiddenFeaturesCount) || 0));

    var kpis = [
      { val: s.totalUsers,    en: 'Total Members',    ur: 'کل اراکین',       cls: '',           jumpTab: hasPermission('AlEhsan::users_view') ? 'users' : '' },
      { val: activeFeat + '/' + totalFeat, en: 'Features Active', ur: 'فعال سہولیات', cls: 'is-emerald', jumpTab: isSuperAdmin() ? 'features' : '' },
      { val: s.pendingGovIds || 0, en: 'Pending ID Reviews', ur: 'زیرِ جائزہ شناختی کارڈ', cls: Number(s.pendingGovIds) > 0 ? 'is-gold' : 'is-emerald', jumpTab: hasPermission('AlEhsan::users_view') ? 'users' : '' },
      { val: s.suspendedUsers || 0, en: 'Suspended Accounts', ur: 'معطل اکاؤنٹس', cls: Number(s.suspendedUsers) > 0 ? 'is-danger' : '', jumpTab: hasPermission('AlEhsan::users_view') ? 'users' : '' }
    ];

    var kpiHtml = '<div class="ae-admin-kpi-grid" style="margin-bottom:14px;">';
    for (var i = 0; i < kpis.length; i++) {
      var k = kpis[i];
      var disp = (k.val === undefined || k.val === null) ? '-' : String(k.val);
      if (k.jumpTab) {
        kpiHtml +=
          '<button type="button" class="ae-admin-kpi-card is-clickable" data-admin-tab="' + AE.esc(k.jumpTab) + '">' +
            '<div class="ae-admin-kpi-val ' + k.cls + '">' + AE.esc(disp) + '</div>' +
            '<div class="ae-admin-kpi-label">' + AE.esc(AE.t(k.en, k.ur)) + '</div>' +
          '</button>';
      } else {
        kpiHtml +=
          '<div class="ae-admin-kpi-card">' +
            '<div class="ae-admin-kpi-val ' + k.cls + '">' + AE.esc(disp) + '</div>' +
            '<div class="ae-admin-kpi-label">' + AE.esc(AE.t(k.en, k.ur)) + '</div>' +
          '</div>';
      }
    }
    kpiHtml += '</div>';

    var extraStrip = '';
    var extras = [];
    if (s.scheduledFeaturesCount) extras.push(AE.t('Scheduled Features: ', 'مقررہ وقت والی سہولیات: ') + s.scheduledFeaturesCount);
    if (s.hiddenFeaturesCount) extras.push(AE.t('Hidden Features: ', 'پوشیدہ سہولیات: ') + s.hiddenFeaturesCount);
    if (s.announcementsCount !== undefined) extras.push(AE.t('Announcements: ', 'اعلانات: ') + s.announcementsCount);
    if (s.receiptsCount !== undefined) extras.push(AE.t('Hundi Receipts: ', 'ہنڈی رسیدیں: ') + s.receiptsCount);
    if (extras.length) {
      extraStrip =
        '<div class="ae-admin-badges" style="margin-bottom:14px;">' +
          extras.map(function (txt) { return '<span class="ae-admin-chip">' + AE.esc(txt) + '</span>'; }).join('') +
        '</div>';
    }

    var auditPreviewHtml = '';
    if (hasPermission('AlEhsan::rbac_audit_view')) {
      var latest = d.recentAudit.slice(0, 6);
      auditPreviewHtml =
        '<div class="ae-admin-panel">' +
          '<div class="ae-admin-panel-head">' +
            '<h3 class="ae-admin-panel-title">' + ico('audit', 18) + '<span>' + AE.esc(AE.t('Recent Activity', 'حالیہ سرگرمیاں')) + '</span></h3>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-admin-tab="audit">' +
              AE.esc(AE.t('View All Activity', 'تمام سرگرمیاں دیکھیں')) +
            '</button>' +
          '</div>' +
          (latest.length
            ? '<div class="ae-audit-list">' + latest.map(renderAuditRowHtml).join('') + '</div>'
            : '<div class="ae-admin-empty">' + AE.esc(AE.t('No recent activity yet.', 'ابھی تک کوئی سرگرمی درج نہیں ہوئی۔')) + '</div>') +
        '</div>';
    }

    return (
      '<div class="ae-admin-panel-head" style="margin-bottom:10px;">' +
        '<h3 class="ae-admin-panel-title">' + ico('dashboard', 18) + '<span>' + AE.esc(AE.t('Overview', 'جائزہ')) + '</span></h3>' +
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-admin-dash-refresh"' + (d.loading ? ' disabled' : '') + '>' +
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
      : '';
    var govIdBadge = (isFemale && !u.govIdUploaded)
      ? ''
      : (u.govIdUploaded ? renderGovIdStatusBadgeHtml(u.govIdStatus) : '');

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
        '<strong>' + AE.esc(AE.t('Last Sign-In:', 'آخری لاگ ان:')) + '</strong> ' +
        '<bdi dir="ltr">' + AE.esc(formatDateTime(u.lastLoginAt)) + '</bdi>' +
      '</div>';

    var suspReasonLine = (u.isSuspended && u.suspendedReason)
      ? '<div style="color:var(--danger);">' + AE.esc(AE.t('Suspension Reason:', 'معطلی کی وجہ:')) + ' ' + AE.esc(u.suspendedReason) + '</div>'
      : '';

    var actions = [];
    if (hasPermission('AlEhsan::users_gov_id_view') && u.govIdUploaded) {
      actions.push(
        '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" data-admin-review-govid="' + AE.esc(u.id) + '">' +
          ico('idcard', 16) + '<span>' + AE.esc(AE.t('Review ID', 'شناختی کارڈ جائزہ')) + '</span>' +
        '</button>'
      );
    }
    if (hasPermission('AlEhsan::rbac_users_assign')) {
      actions.push(
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-admin-assign-roles="' + AE.esc(u.id) + '">' +
          ico('roles', 16) + '<span>' + AE.esc(AE.t('Roles', 'عہدے')) + '</span>' +
        '</button>'
      );
    }
    if (hasPermission('AlEhsan::users_edit')) {
      actions.push(
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-admin-edit-user="' + AE.esc(u.id) + '">' +
          ico('edit', 16) + '<span>' + AE.esc(AE.t('Edit Profile', 'ترمیم پروفائل')) + '</span>' +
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

  function roleGrantsAdminAccess(role) {
    if (!role) return false;
    if (role.slug === 'super_admin' || role.resourceAccess === 'all') return true;
    if (role.slug === 'member' || role.slug === 'mashaikh') return false;
    var perms = Array.isArray(role.permissions) ? role.permissions : [];
    for (var i = 0; i < perms.length; i++) {
      if (perms[i] && perms[i] !== 'AlEhsan::sulooq_mashaikh') return true;
    }
    return role.slug === 'admin' || role.slug === 'spoc';
  }

  function userAlreadyHasFullAdmin(user) {
    if (!user || !Array.isArray(user.roles)) return false;
    if (userIsSuperAdmin(user)) return true;
    var nonMember = [];
    for (var i = 0; i < user.roles.length; i++) {
      var slug = user.roles[i].slug;
      if (slug && slug !== 'member' && slug !== 'mashaikh') nonMember.push(user.roles[i]);
    }
    if (!nonMember.length) return false;
    for (var j = 0; j < nonMember.length; j++) {
      if (nonMember[j].slug !== 'spoc' && roleGrantsAdminAccess(nonMember[j])) return true;
    }
    return false;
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

      var isFemale = user.gender === 'female';
      var alreadyFullAdmin = userAlreadyHasFullAdmin(user);
      var elig = user.adminEligible || {
        hasSelfie: Boolean(user.selfieVerified && !isFemale),
        hasGovId: Boolean(user.govIdUploaded && !isFemale),
        govIdVerified: Boolean(user.govIdStatus === 'verified' && !isFemale),
        eligible: Boolean(user.selfieVerified && user.govIdStatus === 'verified' && !isFemale)
      };
      var isEligible = Boolean(elig.eligible);

      var rowsHtml = '';
      if (!list.length) {
        rowsHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No roles available to assign.', 'تفویض کے لیے کوئی رول دستیاب نہیں ہے۔')) + '</div>';
      } else {
        for (var j = 0; j < list.length; j++) {
          var r = list[j];
          var checked = Boolean(currentRoleIds[r.id] || currentRoleIds[r.slug]);
          var isSuperRole = r.slug === 'super_admin' || r.resourceAccess === 'all';
          var isSpocRole = r.slug === 'spoc';
          var grantsAdmin = roleGrantsAdminAccess(r);
          var privDisabled = (!actorSuper && (isSuperRole || r.priority >= actorPriority));
          var verifBlocked = false;
          var verifReason = '';

          if (grantsAdmin && !alreadyFullAdmin && !checked) {
            if (isFemale) {
              if (!isSpocRole) {
                verifBlocked = true;
                verifReason = AE.t('Female Saalik: read-only SPOC role only', 'خاتون سالکہ: صرف ریڈ اونلی ایس پی او سی عہدہ');
              }
            } else if (!isEligible) {
              verifBlocked = true;
              verifReason = AE.t('Requires Live Selfie & Verified Gov ID', 'لائیو سیلفی اور تصدیق شدہ شناختی کارڈ درکار ہے');
            }
          }

          var disabled = privDisabled || verifBlocked;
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
                  (isFemale && isSpocRole ? '<span class="ae-badge ae-badge-emerald">' + AE.esc(AE.t('Female SPOC Allowed', 'خاتون ایس پی او سی مجاز')) + '</span>' : '') +
                '</div>' +
                '<div class="ae-acl-node-desc">' +
                  '<bdi dir="ltr">' + AE.esc(r.slug) + '</bdi>' +
                  (r.description ? ' - ' + AE.esc(r.description) : '') +
                  (privDisabled ? ' (' + AE.esc(AE.t('Requires higher privilege', 'اعلیٰ اختیار درکار ہے')) + ')' : '') +
                  (!privDisabled && verifReason ? ' (' + AE.esc(verifReason) + ')' : '') +
                '</div>' +
              '</div>' +
            '</label>';
        }
      }

      var verifNoticeHtml = '';
      if (!alreadyFullAdmin) {
        if (isFemale) {
          verifNoticeHtml =
            '<div class="ae-auth-alert is-warn" style="margin-bottom:12px;">' +
              '<strong>' + AE.esc(AE.t('Female Saalik Purdah Rule:', 'خاتون سالکہ پردہ اصول:')) + '</strong> ' +
              AE.esc(AE.t(
                'Female Saalik accounts never upload Selfie or Government ID. You may assign the read-only SPOC role for console access; other Admin Console roles remain disabled.',
                'خاتون سالکہ کے اکاؤنٹ میں سیلفی یا شناختی کارڈ اپ لوڈ نہیں ہوتا۔ کنسول رسائی کے لیے صرف ریڈ اونلی ایس پی او سی عہدہ تفویض کیا جا سکتا ہے، دیگر ایڈمن عہدے بند رہتے ہیں۔'
              )) +
            '</div>';
        } else if (!isEligible) {
          var missingParts = [];
          if (!elig.hasSelfie) missingParts.push(AE.t('Live Selfie', 'لائیو سیلفی'));
          if (!elig.govIdVerified) {
            missingParts.push(elig.hasGovId
              ? AE.t('Government ID Approval (currently pending/rejected)', 'سرکاری شناختی کارڈ کی منظوری')
              : AE.t('Verified Government ID', 'تصدیق شدہ سرکاری شناختی کارڈ'));
          }
          verifNoticeHtml =
            '<div class="ae-auth-alert is-warn ae-admin-verif-gate" id="ae-assign-verif-notice" style="margin-bottom:12px;">' +
              '<div style="display:flex;flex-direction:column;gap:8px;">' +
                '<div>' +
                  '<strong>' + AE.esc(AE.t('Admin Verification Required:', 'ایڈمن تصدیق درکار ہے:')) + '</strong> ' +
                  AE.esc(AE.t(
                    'Admin Console roles are disabled until this Saalik completes: ' + missingParts.join(' & ') + '.',
                    'ایڈمن کنسول کے عہدے اس وقت تک بند ہیں جب تک رکن یہ مکمل نہ کر لے: ' + missingParts.join(' اور ') + '۔'
                  )) +
                '</div>' +
                '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">' +
                  (user.adminVerificationRequested
                    ? '<span class="ae-badge ae-badge-emerald" id="ae-verif-req-badge">' + ico('check', 12) + ' ' + AE.esc(AE.t('Verification Requested (Profile Upload Unlocked)', 'تصدیق کی درخواست فعال (پروفائل اپ لوڈ کھلا ہے)')) + '</span>'
                    : '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-req-admin-verif-btn">' +
                        ico('shield', 15) + '<span>' + AE.esc(AE.t('Request Admin Verification', 'ایڈمن تصدیق کی درخواست کریں')) + '</span>' +
                      '</button>') +
                '</div>' +
              '</div>' +
            '</div>';
        }
      }

      var sheetHtml =
        '<div style="margin-bottom:12px;">' +
          '<div style="font-weight:700;color:var(--text);">' + AE.esc(user.displayName || user.email) + '</div>' +
          '<div class="ae-muted" style="font-size:0.86rem;"><bdi dir="ltr">' + AE.esc(user.email) + '</bdi></div>' +
        '</div>' +
        verifNoticeHtml +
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
        var reqVerifBtn = bodyEl.querySelector('#ae-req-admin-verif-btn');

        function updateSuperWarn() {
          if (!warnEl || !hadSuper) return;
          var superCb = bodyEl.querySelector('input[data-assign-role-slug="super_admin"]');
          warnEl.hidden = !(superCb && !superCb.checked);
        }

        bodyEl.addEventListener('change', updateSuperWarn);
        updateSuperWarn();

        if (reqVerifBtn) {
          reqVerifBtn.addEventListener('click', function () {
            if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
            reqVerifBtn.disabled = true;
            apiCall('/api/admin/users', {
              method: 'PATCH',
              body: { userId: user.id, action: 'request_admin_verification', requested: true }
            }).then(function (res) {
              reqVerifBtn.disabled = false;
              if (!res.ok || !res.data || res.data.ok === false) {
                if (errEl) {
                  errEl.textContent = extractError(res, 'Could not request admin verification.', 'ایڈمن تصدیق کی درخواست نہیں بھیجی جا سکی۔');
                  errEl.hidden = false;
                }
                return;
              }
              user.adminVerificationRequested = true;
              var wrap = reqVerifBtn.parentNode;
              if (wrap) {
                wrap.innerHTML = '<span class="ae-badge ae-badge-emerald" id="ae-verif-req-badge">' + ico('check', 12) + ' ' + AE.esc(AE.t('Verification Requested (Profile Upload Unlocked)', 'تصدیق کی درخواست فعال (پروفائل اپ لوڈ کھلا ہے)')) + '</span>';
              }
              AE.toast(AE.t(
                'Admin verification requested. Profile Selfie & Gov ID upload cards are now unlocked for this Saalik.',
                'ایڈمن تصدیق کی درخواست فعال کر دی گئی۔ اب اس رکن کے پروفائل میں سیلفی اور شناختی کارڈ اپ لوڈ کھل گیا ہے۔'
              ));
              loadUsers(true);
            });
          });
        }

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
            '<div class="ae-acl-node-desc">' + AE.esc(AE.t('Removes the stored selfie image. Male members can retake a live selfie anytime in Profile for Admin / SPOC verification.', 'محفوظ شدہ سیلفی ہٹا دی جائے گی۔ مرد اراکین منتظم / ایس پی او سی کی تصدیق کے لیے پروفائل میں دوبارہ لائیو سیلفی لے سکتے ہیں۔')) + '</div>' +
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
                  (!actorHasLeaf ? '<span class="ae-badge ae-badge-wajib">' + ico('lock', 12) + ' ' + AE.esc(AE.t('Higher access needed', 'اعلیٰ اختیار درکار ہے')) + '</span>' : '') +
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
      ? AE.t('Create New Role', 'نیا عہدہ بنائیں')
      : (readOnly
          ? AE.t('View Role: ' + ed.name, 'عہدے کا جائزہ: ' + (ed.nameUr || ed.name))
          : AE.t('Edit Role: ' + ed.name, 'عہدے میں ترمیم: ' + (ed.nameUr || ed.name)));

    return (
      '<section id="ae-admin-role-editor" class="ae-admin-role-editor" aria-label="' + AE.esc(titleText) + '">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title">' + ico('roles', 18) + '<span>' + AE.esc(titleText) + '</span></h3>' +
          '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-role-close-top">' +
            AE.esc(AE.t('Close', 'بند کریں')) +
          '</button>' +
        '</div>' +
        (ed.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(ed.error) + '</div>' : '') +
        (readOnly
          ? '<div class="ae-auth-alert is-warn" style="margin-bottom:12px;">' + AE.esc(AE.t('View-only mode: you cannot edit this role.', 'صرف مطالعہ: آپ اس عہدے میں ترمیم نہیں کر سکتے۔')) + '</div>'
          : '') +
        '<div class="ae-admin-role-split">' +
          '<div style="display:flex;flex-direction:column;gap:12px;">' +
            '<h4 style="margin:0;color:var(--accent);font-size:0.95rem;">' + AE.esc(AE.t('1. Role Details', '1. عہدے کی تفصیل')) + '</h4>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-role-name">' + AE.esc(AE.t('Role Name (English)', 'عہدے کا نام (انگریزی)')) + ' *</label>' +
              '<input type="text" id="ae-role-name" class="ae-input" value="' + AE.esc(ed.name) + '"' + (readOnly ? ' readonly' : '') + ' placeholder="' + AE.esc(AE.t('e.g. Community Helper', 'مثلاً کمیونٹی منتظم')) + '">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-role-name-ur">' + AE.esc(AE.t('Role Name (Urdu)', 'عہدے کا نام (اردو)')) + '</label>' +
              '<input type="text" id="ae-role-name-ur" class="ae-input ae-ur" dir="rtl" lang="ur" value="' + AE.esc(ed.nameUr) + '"' + (readOnly ? ' readonly' : '') + ' placeholder="' + AE.esc(AE.t('Urdu display name', 'اردو نام درج کریں')) + '">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-role-desc">' + AE.esc(AE.t('What This Role Does', 'اس عہدے کی ذمہ داری')) + '</label>' +
              '<textarea id="ae-role-desc" rows="3"' + (readOnly ? ' readonly' : '') + ' placeholder="' + AE.esc(AE.t('Short description of responsibilities...', 'ذمہ داریوں کا مختصر تعارف...')) + '">' + AE.esc(ed.description) + '</textarea>' +
            '</div>' +
            '<details class="ae-fm-sheet-sec" style="padding:10px 12px;">' +
              '<summary class="ae-admin-field-hint" style="cursor:pointer;">' + AE.esc(AE.t('Advanced Role Options', 'اضافی ترتیبات')) + '</summary>' +
              '<div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;">' +
                '<div class="ae-form-field">' +
                  '<label class="ae-form-label" for="ae-role-slug">' + AE.esc(AE.t('Short Code', 'مختصر کوڈ')) + '</label>' +
                  '<input type="text" id="ae-role-slug" dir="ltr" class="ae-input" value="' + AE.esc(ed.slug) + '"' + ((!isCreate || readOnly) ? ' readonly' : '') + ' placeholder="community_helper">' +
                '</div>' +
                '<div class="ae-form-field">' +
                  '<label class="ae-form-label" for="ae-role-priority">' + AE.esc(AE.t('Access Level (20-' + maxPrio + ')', 'رسائی درجہ (20-' + maxPrio + ')')) + '</label>' +
                  '<input type="number" id="ae-role-priority" dir="ltr" class="ae-input" min="20" max="' + maxPrio + '" value="' + AE.esc(String(ed.priority)) + '"' + (readOnly || isSuperRoleEdit ? ' readonly' : '') + '>' +
                '</div>' +
              '</div>' +
            '</details>' +
          '</div>' +
          '<div>' +
            '<h4 style="margin:0 0 12px;color:var(--accent);font-size:0.95rem;">' + AE.esc(AE.t('2. Allowed Areas', '2. مجاز حصے')) + '</h4>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-role-resource-access">' + AE.esc(AE.t('Access Type', 'رسائی کی نوعیت')) + '</label>' +
              '<select id="ae-role-resource-access" class="ae-select"' + (readOnly || isSuperRoleEdit ? ' disabled' : '') + '>' +
                '<option value="custom"' + (ed.resourceAccess !== 'all' ? ' selected' : '') + '>' + AE.esc(AE.t('Choose Specific Areas Below', 'نیچے مخصوص حصے منتخب کریں')) + '</option>' +
                '<option value="all"' + (ed.resourceAccess === 'all' ? ' selected' : '') + (!actorSuper ? ' disabled' : '') + '>' + AE.esc(AE.t('Full Access (Super Admin)', 'مکمل رسائی (سپر ایڈمن)')) + '</option>' +
              '</select>' +
            '</div>' +
            '<div class="ae-acl-toolbar">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-acl-action="expand-all">' + AE.esc(AE.t('Expand All', 'سب کھولیں')) + '</button>' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-acl-action="collapse-all">' + AE.esc(AE.t('Collapse All', 'سب بند کریں')) + '</button>' +
              (!readOnly && !isSuperRoleEdit
                ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-acl-action="select-permitted">' + AE.esc(AE.t('Select All Allowed', 'تمام مجاز منتخب کریں')) + '</button>' +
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
            ? '<button type="button" class="ae-btn ae-btn-emerald" id="ae-role-save-btn" style="flex:0 1 auto;min-width:180px;"' + (ed.saving ? ' disabled' : '') + '>' +
                ico('check', 16) + '<span>' + AE.esc(ed.saving ? AE.t('Saving...', 'محفوظ ہو رہا ہے...') : (isCreate ? AE.t('Create Role', 'عہدہ بنائیں') : AE.t('Save Role', 'عہدہ محفوظ کریں'))) + '</span>' +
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
      cardsHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading roles...', 'عہدے لوڈ ہو رہے ہیں...')) + '</div>';
    } else if (!rs.items.length) {
      cardsHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No roles found.', 'کوئی عہدہ نہیں ملا۔')) + '</div>';
    } else {
      cardsHtml = '<div class="ae-role-grid">';
      for (var i = 0; i < rs.items.length; i++) {
        var r = rs.items[i];
        var isEditing = Boolean(rs.editor && rs.editor.roleId === r.id);
        var editable = canManageRole(r);
        var canDel = editable && !r.isSystem;
        var accessBadge = r.resourceAccess === 'all'
          ? '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t('Full Access', 'مکمل رسائی')) + '</span>'
          : '<span class="ae-badge ae-badge-emerald">' + AE.esc(AE.t(r.permissions.length + ' Allowed Areas', r.permissions.length + ' مجاز حصے')) + '</span>';

        cardsHtml +=
          '<article class="ae-role-card' + (r.isSystem ? ' is-system' : '') + (isEditing ? ' is-editing' : '') + '">' +
            '<div class="ae-role-card-head">' +
              '<div>' +
                '<h4 class="ae-role-card-title">' + AE.esc(r.name) + '</h4>' +
                (r.nameUr ? '<div class="ae-ur" lang="ur" dir="rtl" style="font-size:0.95rem;color:var(--accent);">' + AE.esc(r.nameUr) + '</div>' : '') +
              '</div>' +
              (r.isSystem ? '<span class="ae-badge ae-badge-wajib">' + ico('lock', 12) + ' ' + AE.esc(AE.t('Built-in', 'بنیادی')) + '</span>' : '') +
            '</div>' +
            '<div class="ae-admin-badges">' +
              accessBadge +
              '<span class="ae-badge" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t(r.userCount + (r.userCount === 1 ? ' Member' : ' Members'), r.userCount + ' اراکین')) + '</span>' +
            '</div>' +
            (r.description ? '<p class="ae-role-card-meta" style="margin:0;line-height:1.5;">' + AE.esc(r.description) + '</p>' : '') +
            '<div class="ae-role-card-actions">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-admin-role-edit="' + AE.esc(r.id) + '">' +
                ico(editable ? 'edit' : 'shield', 16) +
                '<span>' + AE.esc(editable ? AE.t('Edit Access', 'اختیارات ترمیم') : AE.t('View Access', 'اختیارات دیکھیں')) + '</span>' +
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
            '<h3 class="ae-admin-panel-title">' + ico('roles', 18) + '<span>' + AE.esc(AE.t('Team Roles & Access', 'ٹیم عہدے اور اختیارات')) + '</span></h3>' +
            '<div class="ae-muted" style="font-size:0.84rem;margin-top:2px;">' + AE.esc(AE.t('Decide which team members can view or manage each part of Admin Console.', 'طے کریں کہ کون سا رکن ایڈمن کنسول کے کون سے حصے استعمال کر سکتا ہے۔')) + '</div>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-admin-roles-refresh"' + (rs.loading ? ' disabled' : '') + '>' +
              ico('refresh', 16) + '<span>' + AE.esc(AE.t('Refresh', 'تازہ کریں')) + '</span>' +
            '</button>' +
            (canCreate
              ? '<button type="button" class="ae-btn ae-btn-emerald" id="ae-admin-new-role-btn">' +
                  ico('plus', 18) + '<span>' + AE.esc(AE.t('New Role', 'نیا عہدہ')) + '</span>' +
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

  function humanAuditAction(action) {
    var key = String(action || '').trim();
    if (AUDIT_ACTION_LABELS[key]) {
      return AE.t(AUDIT_ACTION_LABELS[key][0], AUDIT_ACTION_LABELS[key][1]);
    }
    return key.replace(/[._]/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  function renderAuditDetailsHtml(details) {
    if (!details) return '';
    if (typeof details === 'string') {
      return '<div class="ae-admin-badges" style="margin-top:4px;"><span class="ae-admin-chip">' + AE.esc(details) + '</span></div>';
    }
    if (typeof details !== 'object') return '';
    if (typeof details.summary === 'string' && details.summary.trim()) {
      return '<div class="ae-admin-badges" style="margin-top:4px;"><span class="ae-admin-chip">' + AE.esc(details.summary.trim()) + '</span></div>';
    }
    var KEY_LABELS = {
      revision: AE.t('Version', 'ورژن'),
      scope: AE.t('Area', 'حصہ'),
      reason: AE.t('Reason', 'وجہ'),
      decision: AE.t('Decision', 'فیصلہ'),
      roleName: AE.t('Role', 'عہدہ'),
      clearSelfie: AE.t('Cleared Selfie', 'سیلفی صاف کی گئی'),
      requireSelfie: AE.t('Live Selfie', 'لائیو سیلفی'),
      requireGovId: AE.t('Government ID', 'سرکاری شناختی کارڈ')
    };
    var keys = Object.keys(details);
    if (!keys.length) return '';
    var chips = [];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === 'before' || k === 'after' || k === 'changes' || k === 'ipHash') continue;
      var v = details[k];
      if (v === undefined || v === null || v === '') continue;
      var valStr = Array.isArray(v) ? v.join(', ') : (typeof v === 'boolean' ? (v ? AE.t('Yes', 'ہاں') : AE.t('No', 'نہیں')) : (typeof v === 'object' ? '' : String(v)));
      if (!valStr) continue;
      if (valStr.length > 120) valStr = valStr.slice(0, 117) + '...';
      var friendlyKey = KEY_LABELS[k] || k.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ');
      chips.push(
        '<span class="ae-admin-chip">' +
          '<strong>' + AE.esc(friendlyKey) + ':</strong> ' + AE.esc(valStr) +
        '</span>'
      );
    }
    return chips.length ? '<div class="ae-admin-badges" style="margin-top:4px;">' + chips.join('') + '</div>' : '';
  }

  function renderAuditRowHtml(it) {
    return (
      '<article class="ae-audit-row">' +
        '<div class="ae-audit-main">' +
          '<div class="ae-admin-badges">' +
            '<span class="' + getAuditBadgeClass(it.action) + '">' + AE.esc(humanAuditAction(it.action)) + '</span>' +
            (it.actorEmail
              ? '<span class="ae-audit-action"><bdi dir="ltr">' + AE.esc(it.actorEmail) + '</bdi></span>'
              : (it.actorName ? '<span class="ae-audit-action">' + AE.esc(it.actorName) + '</span>' : '')) +
          '</div>' +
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
      listHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading recent activity...', 'حالیہ سرگرمیاں لوڈ ہو رہی ہیں...')) + '</div>';
    } else if (!au.items.length) {
      listHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No activity found for this filter.', 'اس فلٹر کے لیے کوئی سرگرمی نہیں ملی۔')) + '</div>';
    } else {
      listHtml = '<div class="ae-audit-list">' + au.items.map(renderAuditRowHtml).join('') + '</div>';
    }

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title">' + ico('audit', 18) + '<span>' + AE.esc(AE.t('Activity History', 'سرگرمیوں کی تاریخ')) + '</span></h3>' +
          '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t(au.total + ' Entries', au.total + ' اندراجات')) + '</span>' +
        '</div>' +
        '<div class="ae-admin-toolbar" style="margin-bottom:14px;">' +
          '<select id="ae-admin-audit-action" class="ae-select" aria-label="' + AE.esc(AE.t('Filter activity', 'سرگرمی کے مطابق فلٹر')) + '">' +
            optionsHtml +
          '</select>' +
          '<button type="button" id="ae-admin-audit-refresh" class="ae-btn ae-btn-outline"' + (au.loading ? ' disabled' : '') + '>' +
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
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-admin-audit-prev"' + (!hasPrev || au.loading ? ' disabled' : '') + '>' +
              AE.esc(AE.t('Prev', 'پچھلا')) +
            '</button>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-admin-audit-next"' + (!hasNext || au.loading ? ' disabled' : '') + '>' +
              AE.esc(AE.t('Next', 'اگلا')) +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // =========================================================================
  // 11A. TAB: VERIFICATION OPTIONS
  // =========================================================================
  function renderVerificationTabHtml() {
    if (!hasPermission('AlEhsan::settings')) {
      return (
        '<div class="ae-admin-panel">' +
          '<div class="ae-auth-alert is-danger">' +
            AE.esc(AE.t('You do not have permission to change Verification settings.', 'آپ کو تصدیقی ترتیبات بدلنے کی اجازت حاصل نہیں ہے۔')) +
          '</div>' +
        '</div>'
      );
    }

    var vs = state.verification;
    if (vs.loading && !vs.loaded && !vs.policy) {
      return '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading verification options...', 'تصدیقی ترتیبات لوڈ ہو رہی ہیں...')) + '</div>';
    }

    var fallbackPolicy = (auth() && typeof auth().getOnboardingPolicy === 'function')
      ? auth().getOnboardingPolicy()
      : null;
    var p = vs.policy || normVerificationPolicy(fallbackPolicy);
    var urCls = AE.isUr() ? ' ae-ur' : '';

    var selfieChip = p.requireSelfie
      ? '<span class="ae-badge ae-badge-emerald' + urCls + '">' + ico('check', 13) + ' ' + AE.esc(AE.t('Live Selfie: Enabled', 'لائیو سیلفی: فعال')) + '</span>'
      : '<span class="ae-badge' + urCls + '" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('Live Selfie: Off', 'لائیو سیلفی: بند')) + '</span>';

    var govIdChip = p.requireGovId
      ? '<span class="ae-badge ae-badge-emerald' + urCls + '">' + ico('check', 13) + ' ' + AE.esc(AE.t('Government ID: Enabled', 'سرکاری شناختی کارڈ: فعال')) + '</span>'
      : '<span class="ae-badge' + urCls + '" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('Government ID: Off', 'سرکاری شناختی کارڈ: بند')) + '</span>';

    var superChip = '<span class="ae-badge ae-badge-gold' + urCls + '">' + ico('shield', 13) + ' ' + AE.esc(AE.t('Direct App Access · Female: Exempt · Male: Required for Admin / SPOC', 'براہِ راست ایپ رسائی · خواتین: مستثنیٰ · مرد: منتظم / ایس پی او سی کے لیے ضروری')) + '</span>';

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title' + urCls + '">' +
            ico('shield', 20) +
            '<span>' + AE.esc(AE.t('Member Verification', 'اراکین کی تصدیق')) + '</span>' +
          '</h3>' +
          '<button type="button" id="ae-admin-verif-refresh" class="ae-btn ae-btn-outline ae-btn-sm"' + (vs.loading || vs.saving ? ' disabled' : '') + '>' +
            ico('refresh', 16) +
            '<span>' + AE.esc(vs.loading ? AE.t('Loading...', 'لوڈ ہو رہا ہے...') : AE.t('Refresh', 'تازہ کریں')) + '</span>' +
          '</button>' +
        '</div>' +

        '<div class="ae-admin-badges" style="margin-bottom:14px;">' +
          selfieChip +
          govIdChip +
          superChip +
        '</div>' +

        (vs.error ? '<div class="ae-auth-alert is-danger' + urCls + '" role="alert" style="margin-bottom:12px;">' + AE.esc(vs.error) + '</div>' : '') +
        (vs.success ? '<div class="ae-auth-alert is-success' + urCls + '" role="status" style="margin-bottom:12px;">' + AE.esc(vs.success) + '</div>' : '') +

        '<form id="ae-admin-verif-form" novalidate style="display:flex;flex-direction:column;gap:12px;">' +
          '<label class="ae-adm-switch-card" for="ae-verif-require-selfie">' +
            '<span class="ae-adm-switch-copy">' +
              '<span class="ae-adm-switch-title' + urCls + '">' + AE.esc(AE.t('Enable Live Selfie Verification', 'لائیو سیلفی کی تصدیق فعال کریں')) + '</span>' +
              '<span class="ae-adm-switch-desc' + urCls + '">' + AE.esc(AE.t('Allows Male members to verify a live selfie in Profile (required when promoted to Admin / SPOC roles). Female Saalik are always exempt.', 'مرد اراکین کو پروفائل میں لائیو سیلفی کی تصدیق کی سہولت دیتا ہے (منتظم / ایس پی او سی کے کردار کے لیے ضروری)۔ خواتین سالکات ہمیشہ مستثنیٰ ہیں۔')) + '</span>' +
            '</span>' +
            '<span class="ae-switch"><input id="ae-verif-require-selfie" name="requireSelfie" type="checkbox"' + (p.requireSelfie ? ' checked' : '') + '><span class="ae-switch-track"></span></span>' +
          '</label>' +

          '<label class="ae-adm-switch-card" for="ae-verif-require-govid">' +
            '<span class="ae-adm-switch-copy">' +
              '<span class="ae-adm-switch-title' + urCls + '">' + AE.esc(AE.t('Enable Government ID Verification', 'سرکاری شناختی کارڈ کی تصدیق فعال کریں')) + '</span>' +
              '<span class="ae-adm-switch-desc' + urCls + '">' + AE.esc(AE.t('Allows Male members to upload a Government ID in Profile (required when promoted to Admin / SPOC roles). Female Saalik are always exempt.', 'مرد اراکین کو پروفائل میں سرکاری شناختی کارڈ اپ لوڈ کرنے کی سہولت دیتا ہے (منتظم / ایس پی او سی کے کردار کے لیے ضروری)۔ خواتین سالکات ہمیشہ مستثنیٰ ہیں۔')) + '</span>' +
            '</span>' +
            '<span class="ae-switch"><input id="ae-verif-require-govid" name="requireGovId" type="checkbox"' + (p.requireGovId ? ' checked' : '') + '><span class="ae-switch-track"></span></span>' +
          '</label>' +

          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:flex-end;margin-top:4px;">' +
            '<button type="submit" id="ae-admin-verif-save" class="ae-btn ae-btn-emerald' + urCls + '" style="min-height:48px;min-width:200px;"' + (vs.saving ? ' disabled' : '') + '>' +
              ico('check', 18) +
              '<span>' + AE.esc(vs.saving ? AE.t('Saving...', 'محفوظ ہو رہا ہے...') : AE.t('Save Settings', 'ترتیبات محفوظ کریں')) + '</span>' +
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
            AE.esc(AE.t('You do not have permission to change App Update settings.', 'آپ کو ایپ اپ ڈیٹ کی ترتیبات بدلنے کی اجازت حاصل نہیں ہے۔')) +
          '</div>' +
        '</div>'
      );
    }

    var au = state.appUpdate;
    if (au.loading && !au.loaded && !au.policy) {
      return '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading app update settings...', 'ایپ اپ ڈیٹ ترتیبات لوڈ ہو رہی ہیں...')) + '</div>';
    }

    var p = au.policy || normAppUpdatePolicy(null);
    var curWebVer = (AE && AE.VERSION) || '1.1.0';
    var urCls = AE.isUr() ? ' ae-ur' : '';

    var statusBadge = p.forceUpdate
      ? '<span class="ae-badge ae-badge-fard">' + ico('warn', 14) + ' ' + AE.esc(AE.t('Required Update Active', 'لازمی اپ ڈیٹ فعال ہے')) + '</span>'
      : '<span class="ae-badge ae-badge-emerald">' + ico('check', 14) + ' ' + AE.esc(AE.t('Optional Update Mode', 'اختیاری اپ ڈیٹ')) + '</span>';

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title' + urCls + '">' +
            ico('app_update', 20) +
            '<span>' + AE.esc(AE.t('App Updates', 'ایپ اپ ڈیٹس')) + '</span>' +
          '</h3>' +
          '<button type="button" id="ae-admin-upd-refresh" class="ae-btn ae-btn-outline ae-btn-sm"' + (au.loading || au.saving ? ' disabled' : '') + '>' +
            ico('refresh', 16) +
            '<span>' + AE.esc(au.loading ? AE.t('Loading...', 'لوڈ ہو رہا ہے...') : AE.t('Refresh', 'تازہ کریں')) + '</span>' +
          '</button>' +
        '</div>' +

        '<div class="ae-admin-badges" style="margin-bottom:14px;">' +
          statusBadge +
          '<span class="ae-admin-chip">' +
            AE.esc(AE.t('Running Version:', 'موجودہ ورژن:')) + ' <bdi dir="ltr">v' + AE.esc(curWebVer) + '</bdi>' +
          '</span>' +
        '</div>' +

        (au.error ? '<div class="ae-auth-alert is-danger' + urCls + '" role="alert" style="margin-bottom:12px;">' + AE.esc(au.error) + '</div>' : '') +
        (au.success ? '<div class="ae-auth-alert is-success' + urCls + '" role="status" style="margin-bottom:12px;">' + AE.esc(au.success) + '</div>' : '') +

        '<form id="ae-admin-upd-form" novalidate style="display:flex;flex-direction:column;gap:14px;">' +
          '<div class="ae-form-grid">' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-latest-web-ver">' + AE.esc(AE.t('Latest Web Version', 'تازہ ترین ویب ورژن')) + ' *</label>' +
              '<input id="ae-upd-latest-web-ver" name="latestWebVersion" type="text" dir="ltr" required maxlength="24" value="' + AE.esc(p.latestWebVersion) + '" placeholder="1.1.0">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-min-web-ver">' + AE.esc(AE.t('Minimum Web Version', 'کم از کم ویب ورژن')) + ' *</label>' +
              '<input id="ae-upd-min-web-ver" name="minWebVersion" type="text" dir="ltr" required maxlength="24" value="' + AE.esc(p.minWebVersion) + '" placeholder="1.1.0">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-latest-android-ver">' + AE.esc(AE.t('Latest Android Version', 'تازہ ترین اینڈرائیڈ ورژن')) + ' *</label>' +
              '<input id="ae-upd-latest-android-ver" name="latestAndroidVersion" type="text" dir="ltr" required maxlength="24" value="' + AE.esc(p.latestAndroidVersion) + '" placeholder="1.1.0">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-android-url">' + AE.esc(AE.t('Android Download Link', 'اینڈرائیڈ ڈاؤن لوڈ لنک')) + ' *</label>' +
              '<input id="ae-upd-android-url" name="androidDownloadUrl" type="url" dir="ltr" required maxlength="512" value="' + AE.esc(p.androidDownloadUrl) + '" placeholder="https://al-ehsan-live.pages.dev/">' +
            '</div>' +
            '<div class="ae-form-field is-full">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-notes-en">' + AE.esc(AE.t("What's New (English)", 'نئی تبدیلیاں (انگریزی)')) + '</label>' +
              '<textarea id="ae-upd-notes-en" name="releaseNotesEn" rows="2" dir="ltr" maxlength="500" placeholder="' + AE.esc(AE.t('Short note shown to members when updating...', 'اپ ڈیٹ کے وقت اراکین کو دکھایا جانے والا پیغام...')) + '">' + AE.esc(p.releaseNotesEn) + '</textarea>' +
            '</div>' +
            '<div class="ae-form-field is-full">' +
              '<label class="ae-form-label' + urCls + '" for="ae-upd-notes-ur">' + AE.esc(AE.t("What's New (Urdu)", 'نئی تبدیلیاں (اردو)')) + '</label>' +
              '<textarea id="ae-upd-notes-ur" name="releaseNotesUr" rows="2" lang="ur" dir="rtl" class="ae-ur" maxlength="600" placeholder="' + AE.esc('اس اپ ڈیٹ میں شامل نئی سہولیات...') + '">' + AE.esc(p.releaseNotesUr) + '</textarea>' +
            '</div>' +
          '</div>' +

          '<label class="ae-adm-switch-card" for="ae-upd-force">' +
            '<span class="ae-adm-switch-copy">' +
              '<span class="ae-adm-switch-title' + urCls + '">' + AE.esc(AE.t('Require Everyone to Update', 'سب کے لیے اپ ڈیٹ لازمی قرار دیں')) + '</span>' +
              '<span class="ae-adm-switch-desc' + urCls + '">' + AE.esc(AE.t('When turned on, older web and Android apps will show an update screen until refreshed.', 'آن ہونے پر پرانے ورژن استعمال کرنے والوں کو اپ ڈیٹ مکمل کرنے کا پیغام دکھایا جائے گا۔')) + '</span>' +
            '</span>' +
            '<span class="ae-switch"><input id="ae-upd-force" name="forceUpdate" type="checkbox"' + (p.forceUpdate ? ' checked' : '') + '><span class="ae-switch-track"></span></span>' +
          '</label>' +

          '<details class="ae-fm-sheet-sec" style="margin-bottom:0;">' +
            '<summary class="ae-fm-sheet-sec-title' + urCls + '" style="cursor:pointer;"><span>' + AE.esc(AE.t('Advanced Version Numbers', 'اضافی ورژن نمبرز')) + '</span></summary>' +
            '<div class="ae-form-grid" style="margin-top:10px;">' +
              '<div class="ae-form-field"><label class="ae-form-label" for="ae-upd-latest-web-build">' + AE.esc(AE.t('Latest Web Number', 'تازہ ویب نمبر')) + '</label>' +
                '<input id="ae-upd-latest-web-build" name="latestWebBuild" type="number" dir="ltr" min="1" step="1" required value="' + AE.esc(String(p.latestWebBuild)) + '"></div>' +
              '<div class="ae-form-field"><label class="ae-form-label" for="ae-upd-min-web-build">' + AE.esc(AE.t('Minimum Web Number', 'کم از کم ویب نمبر')) + '</label>' +
                '<input id="ae-upd-min-web-build" name="minWebBuild" type="number" dir="ltr" min="1" step="1" required value="' + AE.esc(String(p.minWebBuild)) + '"></div>' +
              '<div class="ae-form-field"><label class="ae-form-label" for="ae-upd-latest-android-code">' + AE.esc(AE.t('Latest Android Number', 'تازہ اینڈرائیڈ نمبر')) + '</label>' +
                '<input id="ae-upd-latest-android-code" name="latestAndroidCode" type="number" dir="ltr" min="1" step="1" required value="' + AE.esc(String(p.latestAndroidCode)) + '"></div>' +
              '<div class="ae-form-field"><label class="ae-form-label" for="ae-upd-min-android-code">' + AE.esc(AE.t('Minimum Android Number', 'کم از کم اینڈرائیڈ نمبر')) + '</label>' +
                '<input id="ae-upd-min-android-code" name="minAndroidCode" type="number" dir="ltr" min="1" step="1" required value="' + AE.esc(String(p.minAndroidCode)) + '"></div>' +
            '</div>' +
          '</details>' +

          '<div id="ae-admin-upd-form-err" class="ae-auth-alert is-danger' + urCls + '" role="alert" hidden></div>' +

          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:flex-end;">' +
            '<button type="submit" id="ae-admin-upd-save" class="ae-btn ae-btn-emerald' + urCls + '" style="min-height:48px;min-width:200px;"' + (au.saving ? ' disabled' : '') + '>' +
              ico('app_update', 18) +
              '<span>' + AE.esc(au.saving ? AE.t('Saving...', 'محفوظ ہو رہا ہے...') : AE.t('Save Update Settings', 'اپ ڈیٹ ترتیبات محفوظ کریں')) + '</span>' +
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
        showFormErr(AE.t('Please enter versions like 1.1.0.', 'براہِ کرم ورژن اس شکل میں درج کریں (مثلاً 1.1.0)۔'));
        return;
      }
      if (auth() && typeof auth().compareSemver === 'function' && auth().compareSemver(minWebVersion, latestWebVersion) > 0) {
        showFormErr(AE.t('Minimum Web Version cannot be higher than Latest Web Version.', 'کم از کم ویب ورژن تازہ ترین ویب ورژن سے زیادہ نہیں ہو سکتا۔'));
        return;
      }
      if (!isFinite(latestWebBuild) || latestWebBuild < 1 || !isFinite(minWebBuild) || minWebBuild < 1 ||
          !isFinite(latestAndroidCode) || latestAndroidCode < 1 || !isFinite(minAndroidCode) || minAndroidCode < 1) {
        showFormErr(AE.t('Version numbers must be 1 or higher.', 'ورژن نمبر 1 یا اس سے بڑا عدد ہونا چاہیے۔'));
        return;
      }
      if (minWebBuild > latestWebBuild) {
        showFormErr(AE.t('Minimum Web Number cannot be higher than Latest Web Number.', 'کم از کم ویب نمبر تازہ ترین ویب نمبر سے زیادہ نہیں ہو سکتا۔'));
        return;
      }
      if (minAndroidCode > latestAndroidCode) {
        showFormErr(AE.t('Minimum Android Number cannot be higher than Latest Android Number.', 'کم از کم اینڈرائیڈ نمبر تازہ ترین نمبر سے زیادہ نہیں ہو سکتا۔'));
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
        showFormErr(AE.t('Download link must be a trusted secure https:// address.', 'ڈاؤن لوڈ لنک درست محفوظ https:// لنک ہونا چاہیے۔'));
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
  // 11C. NEW ADMIN CONSOLE TABS: QUEUE MANAGER, SPOC, DIRECTORY, KHIDMAT, SERVICES & INBOX
  // =========================================================================
  var RABTA_RECENCY_LABELS = {
    last_month: ['Within 1 Month', 'گزشتہ ماہ میں'],
    '1_to_3_months': ['1-3 Months Ago', '1 تا 3 ماہ پہلے'],
    '3_to_6_months': ['3-6 Months Ago', '3 تا 6 ماہ پہلے'],
    '6_to_12_months': ['6-12 Months Ago', '6 تا 12 ماہ پہلے'],
    over_1_year: ['Over 1 Year Ago', 'ایک سال سے زیادہ'],
    never: ['Never', 'کبھی نہیں']
  };

  function formatRabtaRecency(code) {
    var k = String(code || '').trim().toLowerCase();
    if (!k) return AE.t('Not set', 'درج نہیں');
    if (Object.prototype.hasOwnProperty.call(RABTA_RECENCY_LABELS, k)) {
      return AE.t(RABTA_RECENCY_LABELS[k][0], RABTA_RECENCY_LABELS[k][1]);
    }
    return k.replace(/_/g, ' ');
  }

  function formatSabaqLabel(code) {
    var k = String(code || '').trim();
    if (!k) return AE.t('Not set', 'درج نہیں');
    return k.replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  function queueStatusBadgeHtml(status) {
    var s = String(status || 'waiting').toLowerCase();
    if (s === 'in_session') return '<span class="ae-badge ae-badge-emerald">' + AE.esc(AE.t('In Session', 'ملاقات جاری')) + '</span>';
    if (s === 'called') return '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t('Called', 'بلایا گیا')) + '</span>';
    if (s === 'completed') return '<span class="ae-badge ae-badge-sunnah">' + ico('check', 12) + ' ' + AE.esc(AE.t('Completed', 'مکمل')) + '</span>';
    if (s === 'skipped') return '<span class="ae-badge ae-badge-wajib">' + AE.esc(AE.t('Skipped', 'چھوڑا گیا')) + '</span>';
    if (s === 'no_show') return '<span class="ae-badge ae-badge-fard">' + AE.esc(AE.t('No Show', 'غیر حاضر')) + '</span>';
    if (s === 'cancelled') return '<span class="ae-badge" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('Cancelled', 'منسوخ')) + '</span>';
    return '<span class="ae-badge" style="background:var(--accent-soft);color:var(--accent);border:1px solid var(--border-strong);">' + AE.esc(AE.t('Waiting', 'منتظر')) + '</span>';
  }

  function sessionStatusBadgeHtml(status) {
    var s = String(status || 'closed').toLowerCase();
    if (s === 'open') return '<span class="ae-badge ae-badge-emerald">' + AE.esc(AE.t('Open', 'کھلا ہے')) + '</span>';
    if (s === 'paused') return '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t('Paused', 'موقوف')) + '</span>';
    if (s === 'scheduled') return '<span class="ae-badge ae-badge-wajib">' + AE.esc(AE.t('Scheduled', 'طے شدہ')) + '</span>';
    return '<span class="ae-badge ae-badge-fard">' + AE.esc(AE.t('Closed', 'بند')) + '</span>';
  }

  // ---- TAB: QUEUE MANAGER ----
  function loadQueueManager(force) {
    var canSess = hasPermission('AlEhsan::mulaakhat_session_control');
    var canQ = hasPermission('AlEhsan::mulaakhat_queue_manage');
    if (!canSess && !canQ) return Promise.resolve();
    var qs = state.queue;
    if (qs.loading && !force) return Promise.resolve();
    qs.loading = true;
    qs.error = '';
    renderActiveTabBody();
    var seq = state.renderSeq;

    var sessPromise = canSess
      ? apiCall('/api/admin/mulaakhat/session', { method: 'GET', cache: 'no-store' })
      : Promise.resolve({ ok: true, data: { sessions: [], activeSession: null } });

    return sessPromise.then(function (sRes) {
      if (seq !== state.renderSeq) return;
      if (canSess && (!sRes.ok || !sRes.data || sRes.data.ok === false)) {
        qs.loading = false;
        qs.error = extractError(sRes, 'Could not load Mulaakhat sessions.', 'ملاقات سیشنز لوڈ نہیں ہو سکے۔');
        renderActiveTabBody();
        return;
      }
      if (canSess && sRes.data) {
        qs.sessions = Array.isArray(sRes.data.sessions) ? sRes.data.sessions : [];
        if (qs.selectedSessionId) {
          var found = qs.sessions.find(function (s) { return s.id === qs.selectedSessionId; });
          qs.activeSession = found || sRes.data.activeSession || qs.sessions[0] || null;
        } else {
          qs.activeSession = sRes.data.activeSession || qs.sessions[0] || null;
        }
        qs.selectedSessionId = qs.activeSession ? qs.activeSession.id : '';
      }

      if (!canQ) {
        qs.loading = false;
        qs.loaded = true;
        renderActiveTabBody();
        return;
      }

      var qParams = [];
      if (qs.selectedSessionId) qParams.push('sessionId=' + encodeURIComponent(qs.selectedSessionId));
      if (qs.statusFilter) qParams.push('status=' + encodeURIComponent(qs.statusFilter));
      var qUrl = '/api/admin/mulaakhat/queue' + (qParams.length ? ('?' + qParams.join('&')) : '');

      return apiCall(qUrl, { method: 'GET', cache: 'no-store' }).then(function (qRes) {
        qs.loading = false;
        if (seq !== state.renderSeq) return;
        if (!qRes.ok || !qRes.data || qRes.data.ok === false) {
          qs.error = extractError(qRes, 'Could not load Mulaakhat queue.', 'ملاقات قطار لوڈ نہیں ہو سکی۔');
        } else {
          qs.loaded = true;
          if (!canSess && qRes.data.session) {
            qs.activeSession = qRes.data.session;
            qs.selectedSessionId = qRes.data.session.id || '';
          }
          qs.queue = Array.isArray(qRes.data.queue) ? qRes.data.queue : [];
          qs.counts = qRes.data.counts || null;
        }
        renderActiveTabBody();
      });
    });
  }

  function openCreateSessionSheet() {
    if (!hasPermission('AlEhsan::mulaakhat_session_control')) return;
    var todayIso = new Date().toISOString().slice(0, 10);
    var html =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div class="ae-auth-alert is-warn">' +
          AE.esc(AE.t(
            'For safety, Request Mulaakhat starts OFF by default. Turn the big switch ON whenever you are ready to accept live tokens.',
            'احتیاط کے طور پر ملاقات درخواستیں شروع میں بند رہتی ہیں۔ جب آپ لائیو ٹوکن شروع کرنا چاہیں تو بڑا سوئچ آن کر دیں۔'
          )) +
        '</div>' +
        '<div id="ae-mses-err" class="ae-auth-alert is-danger" hidden></div>' +
        '<div class="ae-form-grid">' +
          '<div class="ae-form-field is-full">' +
            '<label class="ae-form-label" for="ae-mses-title-en">' + AE.esc(AE.t('Session Title (English)', 'سیشن کا عنوان (انگریزی)')) + ' *</label>' +
            '<input id="ae-mses-title-en" type="text" class="ae-input" maxlength="160" placeholder="' + AE.esc(AE.t('e.g. Friday Mulaakhat Session', 'مثلاً جمعہ ملاقات سیشن')) + '">' +
          '</div>' +
          '<div class="ae-form-field is-full">' +
            '<label class="ae-form-label" for="ae-mses-title-ur">' + AE.esc(AE.t('Session Title (Urdu)', 'سیشن کا عنوان (اردو)')) + '</label>' +
            '<input id="ae-mses-title-ur" type="text" class="ae-input ae-ur" dir="rtl" maxlength="180" placeholder="مثلاً جمعہ ملاقات سیشن">' +
          '</div>' +
          '<div class="ae-form-field">' +
            '<label class="ae-form-label" for="ae-mses-loc-en">' + AE.esc(AE.t('Location (English)', 'مقام (انگریزی)')) + '</label>' +
            '<input id="ae-mses-loc-en" type="text" class="ae-input" maxlength="200" placeholder="' + AE.esc(AE.t('e.g. Khanqah Darul Ehsan', 'مثلاً خانقاہ دارالاحسان')) + '">' +
          '</div>' +
          '<div class="ae-form-field">' +
            '<label class="ae-form-label" for="ae-mses-date">' + AE.esc(AE.t('Session Date', 'تاریخ')) + '</label>' +
            '<input id="ae-mses-date" type="date" dir="ltr" class="ae-input" value="' + AE.esc(todayIso) + '">' +
          '</div>' +
          '<div class="ae-form-field">' +
            '<label class="ae-form-label" for="ae-mses-status">' + AE.esc(AE.t('Initial Status', 'ابتدائی حالت')) + '</label>' +
            '<select id="ae-mses-status" class="ae-select">' +
              '<option value="open">' + AE.esc(AE.t('Open', 'کھلا')) + '</option>' +
              '<option value="scheduled">' + AE.esc(AE.t('Scheduled', 'طے شدہ')) + '</option>' +
              '<option value="paused">' + AE.esc(AE.t('Paused', 'موقوف')) + '</option>' +
            '</select>' +
          '</div>' +
          '<div class="ae-form-field">' +
            '<label class="ae-form-label" for="ae-mses-slots">' + AE.esc(AE.t('Max Slots (0 = unlimited)', 'زیادہ سے زیادہ ٹوکن (0 = لامحدود)')) + '</label>' +
            '<input id="ae-mses-slots" type="number" dir="ltr" min="0" max="10000" class="ae-input" value="0">' +
          '</div>' +
          '<div class="ae-form-field is-full">' +
            '<label class="ae-form-label" for="ae-mses-notes">' + AE.esc(AE.t('Notes (Optional)', 'نوٹس (اختیاری)')) + '</label>' +
            '<textarea id="ae-mses-notes" rows="2" maxlength="800"></textarea>' +
          '</div>' +
        '</div>' +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-mses-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ae-btn-emerald" id="ae-mses-save">' + ico('plus', 16) + '<span>' + AE.esc(AE.t('Create Session', 'سیشن بنائیں')) + '</span></button>' +
        '</div>' +
      '</div>';

    AE.openSheet(AE.t('New Mulaakhat Session', 'نیا ملاقات سیشن'), html, function (bodyEl) {
      var errEl = bodyEl.querySelector('#ae-mses-err');
      var saveBtn = bodyEl.querySelector('#ae-mses-save');
      var cancelBtn = bodyEl.querySelector('#ae-mses-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { AE.closeSheet(); });
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          var v = function (id) { var el = bodyEl.querySelector('#' + id); return el ? String(el.value || '').trim() : ''; };
          var titleEn = v('ae-mses-title-en');
          if (titleEn.length < 2) {
            if (errEl) { errEl.textContent = AE.t('Please enter a session title (at least 2 characters).', 'براہِ کرم سیشن کا عنوان درج کریں۔'); errEl.hidden = false; }
            return;
          }
          if (errEl) errEl.hidden = true;
          saveBtn.disabled = true;
          apiCall('/api/admin/mulaakhat/session', {
            method: 'POST',
            body: {
              titleEn: titleEn,
              titleUr: v('ae-mses-title-ur'),
              locationEn: v('ae-mses-loc-en'),
              sessionDate: v('ae-mses-date'),
              status: v('ae-mses-status') || 'open',
              requestsEnabled: false,
              maxSlots: parseInt(v('ae-mses-slots'), 10) || 0,
              notesEn: v('ae-mses-notes')
            }
          }).then(function (res) {
            saveBtn.disabled = false;
            if (!res.ok || !res.data || res.data.ok === false) {
              if (errEl) { errEl.textContent = extractError(res, 'Could not create session.', 'سیشن نہیں بن سکا۔'); errEl.hidden = false; }
              return;
            }
            AE.closeSheet();
            if (res.data.session && res.data.session.id) {
              state.queue.selectedSessionId = res.data.session.id;
            }
            AE.toast(AE.t('Mulaakhat session created (Request Mulaakhat is OFF).', 'ملاقات سیشن بن گیا (درخواستیں فی الحال بند ہیں)۔'));
            loadQueueManager(true);
          });
        });
      }
    });
  }

  function patchMulaakhatSession(sessionId, patchObj, successMsg) {
    if (!sessionId || state.queue.busy) return;
    state.queue.busy = true;
    state.queue.error = '';
    renderActiveTabBody();
    apiCall('/api/admin/mulaakhat/session', {
      method: 'PATCH',
      body: Object.assign({ id: sessionId }, patchObj)
    }).then(function (res) {
      state.queue.busy = false;
      if (!res.ok || !res.data || res.data.ok === false) {
        state.queue.error = extractError(res, 'Could not update session.', 'سیشن اپ ڈیٹ نہیں ہو سکا۔');
        renderActiveTabBody();
        return;
      }
      if (successMsg) AE.toast(successMsg);
      loadQueueManager(true);
    });
  }

  function patchQueueTicket(ticketId, patchObj) {
    if (!ticketId || state.queue.busy) return;
    state.queue.busy = true;
    state.queue.error = '';
    renderActiveTabBody();
    apiCall('/api/admin/mulaakhat/queue', {
      method: 'PATCH',
      body: Object.assign({ id: ticketId }, patchObj)
    }).then(function (res) {
      state.queue.busy = false;
      if (!res.ok || !res.data || res.data.ok === false) {
        state.queue.error = extractError(res, 'Could not update queue ticket.', 'ٹوکن اپ ڈیٹ نہیں ہو سکا۔');
        renderActiveTabBody();
        return;
      }
      if (res.data.rabtaLogged) {
        AE.toast(AE.t('Mulaakhat completed and Rabta logged automatically.', 'ملاقات مکمل ہوئی اور ربط خودکار درج ہو گیا۔'));
      } else {
        AE.toast(AE.t('Queue ticket updated.', 'قطار ٹوکن اپ ڈیٹ ہو گیا۔'));
      }
      loadQueueManager(true);
    });
  }

  function openQueueNoteSheet(ticket) {
    if (!ticket) return;
    var s = ticket.saalik || {};
    var html =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div style="font-weight:700;">' + AE.esc('#' + ticket.tokenNumber + ' ' + (s.displayName || '')) + '</div>' +
        '<div id="ae-qnote-err" class="ae-auth-alert is-danger" hidden></div>' +
        '<div class="ae-form-field">' +
          '<label class="ae-form-label" for="ae-qnote-prio">' + AE.esc(AE.t('Priority (-10 to 100, higher called first)', 'ترجیح (-10 تا 100، زیادہ پہلے بلایا جائے گا)')) + '</label>' +
          '<input id="ae-qnote-prio" type="number" dir="ltr" min="-10" max="100" class="ae-input" value="' + AE.esc(String(ticket.priorityLevel || 0)) + '">' +
        '</div>' +
        '<div class="ae-form-field">' +
          '<label class="ae-form-label" for="ae-qnote-txt">' + AE.esc(AE.t('Coordinator / SPOC Notes', 'منتظم نوٹس')) + '</label>' +
          '<textarea id="ae-qnote-txt" rows="3" maxlength="1000">' + AE.esc(ticket.spocNotes || '') + '</textarea>' +
        '</div>' +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-qnote-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ae-btn-emerald" id="ae-qnote-save">' + ico('check', 16) + '<span>' + AE.esc(AE.t('Save Note', 'نوٹ محفوظ کریں')) + '</span></button>' +
        '</div>' +
      '</div>';

    AE.openSheet(AE.t('Queue Ticket Details', 'ٹوکن تفصیلات'), html, function (bodyEl) {
      var cancelBtn = bodyEl.querySelector('#ae-qnote-cancel');
      var saveBtn = bodyEl.querySelector('#ae-qnote-save');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { AE.closeSheet(); });
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          var prioEl = bodyEl.querySelector('#ae-qnote-prio');
          var txtEl = bodyEl.querySelector('#ae-qnote-txt');
          var prio = parseInt(prioEl ? prioEl.value : '0', 10);
          if (isNaN(prio)) prio = 0;
          AE.closeSheet();
          patchQueueTicket(ticket.id, { priorityLevel: prio, spocNotes: txtEl ? String(txtEl.value || '').trim() : '' });
        });
      }
    });
  }

  function renderQueueTabHtml() {
    var qs = state.queue;
    var canSess = hasPermission('AlEhsan::mulaakhat_session_control');
    var canQ = hasPermission('AlEhsan::mulaakhat_queue_manage');
    var ses = qs.activeSession;
    var counts = qs.counts || { waiting: 0, called: 0, inSession: 0, completed: 0, skipped: 0, noShow: 0, total: 0 };

    var sessionCtrlHtml = '';
    if (canSess) {
      var sessOptions = qs.sessions.map(function (s) {
        var lbl = (AE.isUr() && s.titleUr ? s.titleUr : s.titleEn) + (s.sessionDate ? (' (' + s.sessionDate + ')') : '') + ' [' + s.status + ']';
        return '<option value="' + AE.esc(s.id) + '"' + (ses && ses.id === s.id ? ' selected' : '') + '>' + AE.esc(lbl) + '</option>';
      }).join('');

      var reqOn = Boolean(ses && ses.requestsEnabled && ses.status === 'open');
      sessionCtrlHtml =
        '<div class="ae-admin-panel" style="margin-bottom:14px;">' +
          '<div class="ae-admin-panel-head">' +
            '<h3 class="ae-admin-panel-title">' + ico('queue', 18) + '<span>' + AE.esc(AE.t('Mulaakhat Session Control', 'ملاقات سیشن کنٹرول')) + '</span></h3>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-q-refresh"' + (qs.loading ? ' disabled' : '') + '>' + ico('refresh', 16) + '<span>' + AE.esc(AE.t('Refresh', 'تازہ کریں')) + '</span></button>' +
              '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-q-new-session">' + ico('plus', 16) + '<span>' + AE.esc(AE.t('New Session', 'نیا سیشن')) + '</span></button>' +
            '</div>' +
          '</div>' +
          (qs.sessions.length
            ? '<div class="ae-admin-toolbar" style="margin-bottom:12px;">' +
                '<select id="ae-q-session-sel" class="ae-select" aria-label="' + AE.esc(AE.t('Select Session', 'سیشن منتخب کریں')) + '">' + sessOptions + '</select>' +
                (ses
                  ? '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
                      sessionStatusBadgeHtml(ses.status) +
                      (ses.status !== 'open' ? '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" data-q-ses-status="open"' + (qs.busy ? ' disabled' : '') + '>' + AE.esc(AE.t('Open', 'کھولیں')) + '</button>' : '') +
                      (ses.status === 'open' ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-q-ses-status="paused"' + (qs.busy ? ' disabled' : '') + '>' + AE.esc(AE.t('Pause', 'روکیں')) + '</button>' : '') +
                      (ses.status !== 'closed' ? '<button type="button" class="ae-btn ae-btn-danger-outline ae-btn-sm" data-q-ses-status="closed"' + (qs.busy ? ' disabled' : '') + '>' + AE.esc(AE.t('Close Session', 'سیشن بند کریں')) + '</button>' : '') +
                    '</div>'
                  : '') +
              '</div>'
            : '<div class="ae-admin-empty" style="margin-bottom:10px;">' + AE.esc(AE.t('No Mulaakhat sessions created yet. Click New Session to start.', 'ابھی کوئی ملاقات سیشن نہیں بنایا گیا۔ نیا سیشن بنائیں۔')) + '</div>') +
          (ses
            ? '<label class="ae-adm-switch-card ae-q-req-master' + (reqOn ? ' is-live' : '') + '" for="ae-q-req-toggle">' +
                '<span class="ae-adm-switch-copy">' +
                  '<span class="ae-adm-switch-title">' + AE.esc(AE.t('Request Mulaakhat Queue', 'ملاقات ٹوکن درخواستیں')) + ' ' +
                    '<span class="ae-badge ' + (reqOn ? 'ae-badge-emerald' : 'ae-badge-fard') + '">' + AE.esc(reqOn ? AE.t('ON - Accepting Tokens', 'آن - ٹوکن جاری ہیں') : AE.t('OFF (Default)', 'بند (ڈیفالٹ)')) + '</span>' +
                  '</span>' +
                  '<span class="ae-adm-switch-desc">' + AE.esc(ses.status === 'open'
                    ? AE.t('Turn ON when Hazrath DB is accepting live Mulaakhat queue tokens. Turn OFF to stop new requests while finishing current tokens.', 'جب ملاقات کے ٹوکن شروع کرنے ہوں تو آن کریں۔ نئے ٹوکن روکنے کے لیے آف کر دیں۔')
                    : AE.t('Open this session first to enable Request Mulaakhat tokens.', 'ٹوکن آن کرنے کے لیے پہلے اس سیشن کو کھولیں۔')) + '</span>' +
                '</span>' +
                '<span class="ae-switch"><input id="ae-q-req-toggle" type="checkbox"' + (reqOn ? ' checked' : '') + (ses.status !== 'open' || qs.busy ? ' disabled' : '') + '><span class="ae-switch-track"></span></span>' +
              '</label>'
            : '') +
        '</div>';
    }

    var queueHtml = '';
    if (canQ) {
      var nextWaiting = qs.queue.find(function (t) { return t.status === 'waiting'; });
      var rowsHtml = '';
      if (qs.loading && !qs.loaded) {
        rowsHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading live queue...', 'لائیو قطار لوڈ ہو رہی ہے...')) + '</div>';
      } else if (!ses) {
        rowsHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No active Mulaakhat session right now.', 'اس وقت کوئی فعال ملاقات سیشن موجود نہیں۔')) + '</div>';
      } else if (!qs.queue.length) {
        rowsHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No Saaliks in this queue filter yet.', 'اس فلٹر میں ابھی کوئی سالک موجود نہیں۔')) + '</div>';
      } else {
        rowsHtml = '<div class="ae-admin-users-list">' + qs.queue.map(function (t) {
          var s = t.saalik || {};
          var isFemale = s.gender === 'female';
          var locParts = [s.city, s.state, s.countryName || s.countryCode].filter(Boolean);
          var btns = [];
          if (t.status === 'waiting' || t.status === 'skipped') {
            btns.push('<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" data-q-act="called" data-q-id="' + AE.esc(t.id) + '"' + (qs.busy ? ' disabled' : '') + '>' + AE.esc(AE.t('Call', 'بلائیں')) + '</button>');
          }
          if (t.status === 'waiting' || t.status === 'called') {
            btns.push('<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" data-q-act="in_session" data-q-id="' + AE.esc(t.id) + '"' + (qs.busy ? ' disabled' : '') + '>' + AE.esc(AE.t('In Session', 'ملاقات جاری')) + '</button>');
          }
          if (t.status === 'waiting' || t.status === 'called' || t.status === 'in_session') {
            btns.push('<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" data-q-act="completed" data-q-id="' + AE.esc(t.id) + '"' + (qs.busy ? ' disabled' : '') + '>' + ico('check', 14) + '<span>' + AE.esc(AE.t('Complete', 'مکمل')) + '</span></button>');
            btns.push('<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-q-act="skipped" data-q-id="' + AE.esc(t.id) + '"' + (qs.busy ? ' disabled' : '') + '>' + AE.esc(AE.t('Skip', 'چھوڑیں')) + '</button>');
            btns.push('<button type="button" class="ae-btn ae-btn-danger-outline ae-btn-sm" data-q-act="no_show" data-q-id="' + AE.esc(t.id) + '"' + (qs.busy ? ' disabled' : '') + '>' + AE.esc(AE.t('No Show', 'غیر حاضر')) + '</button>');
          }
          btns.push('<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-q-note="' + AE.esc(t.id) + '">' + ico('edit', 14) + '<span>' + AE.esc(AE.t('Note', 'نوٹ')) + '</span></button>');

          return (
            '<article class="ae-admin-user-card ae-q-card">' +
              '<div class="ae-admin-user-top">' +
                '<div class="ae-q-token-pill" aria-label="' + AE.esc(AE.t('Token', 'ٹوکن')) + '">#' + AE.esc(String(t.tokenNumber)) + '</div>' +
                '<div class="ae-admin-user-main">' +
                  '<div class="ae-admin-user-name-row">' +
                    '<span class="ae-admin-user-name">' + AE.esc(s.displayName || AE.t('Saalik', 'سالک')) + '</span>' +
                    queueStatusBadgeHtml(t.status) +
                    '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t('Sabaq: ', 'سبق: ') + formatSabaqLabel(s.sabaqLevel)) + '</span>' +
                    (isFemale ? '<span class="ae-badge ae-badge-emerald">' + AE.esc(AE.t('Female (PII Redacted)', 'خاتون (نجی معلومات پوشیدہ)')) + '</span>' : '') +
                    (t.priorityLevel ? '<span class="ae-admin-chip">' + AE.esc(AE.t('Priority ', 'ترجیح ') + t.priorityLevel) + '</span>' : '') +
                  '</div>' +
                  '<div class="ae-admin-user-meta">' +
                    (s.fatherHusbandName ? '<div><strong>' + AE.esc(AE.t('Father/Husband:', 'والد/شوہر:')) + '</strong> ' + AE.esc(s.fatherHusbandName) + '</div>' : '') +
                    (locParts.length ? '<div><strong>' + AE.esc(AE.t('Location:', 'مقام:')) + '</strong> ' + AE.esc(locParts.join(', ')) + '</div>' : '') +
                    (!isFemale && (s.phone || s.whatsappNumber)
                      ? '<div><strong>' + AE.esc(AE.t('Contact:', 'رابطہ:')) + '</strong> <bdi dir="ltr">' + AE.esc(s.phone || s.whatsappNumber) + '</bdi></div>'
                      : '') +
                    '<div><strong>' + AE.esc(AE.t('Rabta Info:', 'ربط معلومات:')) + '</strong> ' +
                      AE.esc(AE.t('Message: ', 'پیغام: ') + formatRabtaRecency(s.rabtaMessageRecency) + ' | ' + AE.t('Mulaakhat: ', 'ملاقات: ') + formatRabtaRecency(s.rabtaMulaakhatRecency)) +
                    '</div>' +
                    (s.baithWhen || s.shaikName || s.itekaafCount
                      ? '<div>' + AE.esc([
                          s.shaikName ? (AE.t('Shaikh: ', 'شیخ: ') + s.shaikName) : '',
                          s.baithWhen ? (AE.t('Baith: ', 'بیعت: ') + s.baithWhen) : '',
                          s.itekaafCount ? (AE.t('Itekaaf: ', 'اعتکاف: ') + s.itekaafCount) : ''
                        ].filter(Boolean).join(' | ')) + '</div>'
                      : '') +
                    (t.purpose ? '<div><strong>' + AE.esc(AE.t('Purpose:', 'مقصد:')) + '</strong> ' + AE.esc(t.purpose) + '</div>' : '') +
                    (t.spocNotes ? '<div><strong>' + AE.esc(AE.t('Notes:', 'نوٹس:')) + '</strong> ' + AE.esc(t.spocNotes) + '</div>' : '') +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="ae-admin-user-actions">' + btns.join('') + '</div>' +
            '</article>'
          );
        }).join('') + '</div>';
      }

      queueHtml =
        '<div class="ae-admin-panel">' +
          '<div class="ae-admin-panel-head">' +
            '<h3 class="ae-admin-panel-title">' + ico('users', 18) + '<span>' + AE.esc(AE.t('Live Waiting Queue', 'لائیو ملاقات قطار')) + '</span></h3>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              (nextWaiting
                ? '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-q-call-next" data-q-next-id="' + AE.esc(nextWaiting.id) + '"' + (qs.busy ? ' disabled' : '') + '>' +
                    AE.esc(AE.t('Call Next (#' + nextWaiting.tokenNumber + ')', 'اگلا بلائیں (#' + nextWaiting.tokenNumber + ')')) +
                  '</button>'
                : '') +
              (!canSess ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-q-refresh"' + (qs.loading ? ' disabled' : '') + '>' + ico('refresh', 16) + '<span>' + AE.esc(AE.t('Refresh', 'تازہ کریں')) + '</span></button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="ae-admin-kpi-grid" style="margin-bottom:14px;">' +
            '<div class="ae-admin-kpi-card"><div class="ae-admin-kpi-val is-gold">' + AE.esc(String(counts.waiting || 0)) + '</div><div class="ae-admin-kpi-label">' + AE.esc(AE.t('Waiting', 'منتظر')) + '</div></div>' +
            '<div class="ae-admin-kpi-card"><div class="ae-admin-kpi-val">' + AE.esc(String((counts.called || 0) + (counts.inSession || 0))) + '</div><div class="ae-admin-kpi-label">' + AE.esc(AE.t('Called / Active', 'بلائے گئے / جاری')) + '</div></div>' +
            '<div class="ae-admin-kpi-card"><div class="ae-admin-kpi-val is-emerald">' + AE.esc(String(counts.completed || 0)) + '</div><div class="ae-admin-kpi-label">' + AE.esc(AE.t('Completed', 'مکمل')) + '</div></div>' +
            '<div class="ae-admin-kpi-card"><div class="ae-admin-kpi-val is-danger">' + AE.esc(String((counts.skipped || 0) + (counts.noShow || 0))) + '</div><div class="ae-admin-kpi-label">' + AE.esc(AE.t('Skipped / No Show', 'چھوڑے / غیر حاضر')) + '</div></div>' +
          '</div>' +
          '<div class="ae-admin-toolbar">' +
            '<select id="ae-q-status-flt" class="ae-select" aria-label="' + AE.esc(AE.t('Filter queue status', 'قطار اسٹیٹس فلٹر')) + '">' +
              '<option value=""' + (qs.statusFilter === '' ? ' selected' : '') + '>' + AE.esc(AE.t('All Tickets', 'تمام ٹوکن')) + '</option>' +
              '<option value="waiting"' + (qs.statusFilter === 'waiting' ? ' selected' : '') + '>' + AE.esc(AE.t('Waiting', 'منتظر')) + '</option>' +
              '<option value="called"' + (qs.statusFilter === 'called' ? ' selected' : '') + '>' + AE.esc(AE.t('Called', 'بلائے گئے')) + '</option>' +
              '<option value="in_session"' + (qs.statusFilter === 'in_session' ? ' selected' : '') + '>' + AE.esc(AE.t('In Session', 'ملاقات جاری')) + '</option>' +
              '<option value="completed"' + (qs.statusFilter === 'completed' ? ' selected' : '') + '>' + AE.esc(AE.t('Completed', 'مکمل')) + '</option>' +
              '<option value="skipped"' + (qs.statusFilter === 'skipped' ? ' selected' : '') + '>' + AE.esc(AE.t('Skipped', 'چھوڑے گئے')) + '</option>' +
              '<option value="no_show"' + (qs.statusFilter === 'no_show' ? ' selected' : '') + '>' + AE.esc(AE.t('No Show', 'غیر حاضر')) + '</option>' +
            '</select>' +
          '</div>' +
          rowsHtml +
        '</div>';
    }

    return (qs.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(qs.error) + '</div>' : '') + sessionCtrlHtml + queueHtml;
  }

  function bindQueueTabEvents(body) {
    var refreshBtn = body.querySelector('#ae-q-refresh');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { loadQueueManager(true); });
    var newBtn = body.querySelector('#ae-q-new-session');
    if (newBtn) newBtn.addEventListener('click', openCreateSessionSheet);
    var sesSel = body.querySelector('#ae-q-session-sel');
    if (sesSel) {
      sesSel.addEventListener('change', function () {
        state.queue.selectedSessionId = sesSel.value;
        loadQueueManager(true);
      });
    }
    var reqToggle = body.querySelector('#ae-q-req-toggle');
    if (reqToggle && state.queue.activeSession) {
      reqToggle.addEventListener('change', function () {
        var on = Boolean(reqToggle.checked);
        patchMulaakhatSession(
          state.queue.activeSession.id,
          { requestsEnabled: on },
          on ? AE.t('Request Mulaakhat is now ON.', 'ملاقات درخواستیں اب آن ہیں۔') : AE.t('Request Mulaakhat turned OFF.', 'ملاقات درخواستیں بند کر دی گئیں۔')
        );
      });
    }
    body.querySelectorAll('[data-q-ses-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!state.queue.activeSession) return;
        var st = btn.getAttribute('data-q-ses-status');
        patchMulaakhatSession(
          state.queue.activeSession.id,
          { status: st },
          AE.t('Session status updated to ' + st + '.', 'سیشن کی حالت اپ ڈیٹ ہو گئی۔')
        );
      });
    });
    var flt = body.querySelector('#ae-q-status-flt');
    if (flt) {
      flt.addEventListener('change', function () {
        state.queue.statusFilter = flt.value;
        loadQueueManager(true);
      });
    }
    var callNext = body.querySelector('#ae-q-call-next');
    if (callNext) {
      callNext.addEventListener('click', function () {
        patchQueueTicket(callNext.getAttribute('data-q-next-id'), { status: 'called' });
      });
    }
    body.querySelectorAll('[data-q-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        patchQueueTicket(btn.getAttribute('data-q-id'), { status: btn.getAttribute('data-q-act') });
      });
    });
    body.querySelectorAll('[data-q-note]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.getAttribute('data-q-note');
        var match = state.queue.queue.find(function (x) { return x.id === tid; });
        if (match) openQueueNoteSheet(match);
      });
    });
  }

  // ---- TAB: SPOC VIEW (READ-ONLY, ZERO SABAQ_LEVEL, ZERO FEMALE PII, SAFE CSV) ----
  function loadSpocRoster(force) {
    if (!hasPermission('AlEhsan::mulaakhat_spoc_view')) return Promise.resolve();
    var sp = state.spoc;
    if (sp.loading && !force) return Promise.resolve();
    sp.loading = true;
    sp.error = '';
    renderActiveTabBody();
    var seq = state.renderSeq;
    var qs = [
      'q=' + encodeURIComponent(sp.q || ''),
      'city=' + encodeURIComponent(sp.city || ''),
      'gender=' + encodeURIComponent(sp.gender || ''),
      'page=' + encodeURIComponent(String(sp.page || 1)),
      'limit=' + encodeURIComponent(String(sp.limit || 50))
    ].join('&');
    return apiCall('/api/spoc/roster?' + qs, { method: 'GET', cache: 'no-store' }).then(function (res) {
      sp.loading = false;
      if (seq !== state.renderSeq) return;
      if (!res.ok || !res.data || res.data.ok === false) {
        sp.error = extractError(res, 'Could not load SPOC roster.', 'ایس پی او سی فہرست لوڈ نہیں ہو سکی۔');
      } else {
        sp.loaded = true;
        sp.session = res.data.session || null;
        sp.queue = Array.isArray(res.data.queue) ? res.data.queue : [];
        sp.saaliks = Array.isArray(res.data.saaliks) ? res.data.saaliks : [];
        sp.total = Number(res.data.total || sp.saaliks.length || 0);
      }
      renderActiveTabBody();
    });
  }

  function csvSafeCell(raw) {
    var s = String(raw === undefined || raw === null ? '' : raw).replace(/\r?\n/g, ' ').trim();
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function exportSpocSafeCsv() {
    var rows = state.spoc.saaliks || [];
    if (!rows.length) {
      AE.toast(AE.t('No roster rows to export.', 'برآمد کرنے کے لیے کوئی ریکارڈ نہیں۔'));
      return;
    }
    var headers = [
      'Display Name', 'Father/Husband Name', 'Gender', 'City', 'State', 'Country',
      'Profession', 'Deeni Academics', 'Baith When', 'Shaikh Name', 'Itekaaf Count',
      'Phone (Male Only)', 'WhatsApp (Male Only)', 'Rabta Message Recency', 'Rabta Mulaakhat Recency'
    ];
    var lines = [headers.map(csvSafeCell).join(',')];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var isFemale = String(r.gender || '').toLowerCase() === 'female';
      lines.push([
        r.displayName || '',
        r.fatherHusbandName || '',
        r.gender || '',
        r.city || '',
        r.state || '',
        r.countryName || r.countryCode || '',
        r.profession || '',
        r.deeniAcademics || '',
        r.baithWhen || '',
        r.shaikName || '',
        Number(r.itekaafCount) || 0,
        isFemale ? '' : (r.phone || ''),
        isFemale ? '' : (r.whatsappNumber || ''),
        r.rabtaMessageRecency || '',
        r.rabtaMulaakhatRecency || ''
      ].map(csvSafeCell).join(','));
    }
    try {
      var blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'al-ehsan-spoc-roster-' + new Date().toISOString().slice(0, 10) + '.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, 5000);
      AE.toast(AE.t('Safe SPOC CSV exported.', 'محفوظ ایس پی او سی سی ایس وی برآمد ہو گئی۔'));
    } catch (_) {
      AE.toast(AE.t('Could not download CSV in this browser.', 'اس براؤزر میں سی ایس وی ڈاؤن لوڈ نہیں ہو سکی۔'));
    }
  }

  function openSpocSaalikSheet(saalikId) {
    if (!saalikId) return;
    AE.openSheet(AE.t('Saalik Basic Profile & Rabta', 'سالک بنیادی پروفائل و ربط'), '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading...', 'لوڈ ہو رہا ہے...')) + '</div>', function (bodyEl) {
      apiCall('/api/spoc/saalik/' + encodeURIComponent(saalikId), { method: 'GET', cache: 'no-store' }).then(function (res) {
        if (!document.contains(bodyEl)) return;
        if (!res.ok || !res.data || res.data.ok === false || !res.data.saalik) {
          bodyEl.innerHTML = '<div class="ae-auth-alert is-danger">' + AE.esc(extractError(res, 'Could not load Saalik details.', 'تفصیلات لوڈ نہیں ہو سکیں۔')) + '</div>';
          return;
        }
        var s = res.data.saalik;
        var isFemale = String(s.gender || '').toLowerCase() === 'female';
        var hist = Array.isArray(res.data.rabtaHistory) ? res.data.rabtaHistory : [];
        var loc = [s.city, s.state, s.countryName || s.countryCode].filter(Boolean).join(', ');
        bodyEl.innerHTML =
          '<div class="ae-admin-shell" style="padding:0;">' +
            '<div class="ae-admin-panel">' +
              '<div class="ae-admin-user-name-row" style="margin-bottom:8px;">' +
                '<span class="ae-admin-user-name">' + AE.esc(s.displayName || AE.t('Saalik', 'سالک')) + '</span>' +
                (s.gender ? '<span class="ae-badge ae-badge-emerald">' + AE.esc(isFemale ? AE.t('Female Saalik', 'خاتون سالکہ') : AE.t('Male Saalik', 'مرد سالک')) + '</span>' : '') +
              '</div>' +
              '<div class="ae-govid-detail-list">' +
                (s.fatherHusbandName ? '<div class="ae-govid-detail-row"><span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Father / Husband Name', 'والد / شوہر کا نام')) + '</span><span class="ae-govid-detail-val">' + AE.esc(s.fatherHusbandName) + '</span></div>' : '') +
                (loc ? '<div class="ae-govid-detail-row"><span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Location', 'مقام')) + '</span><span class="ae-govid-detail-val">' + AE.esc(loc) + '</span></div>' : '') +
                (!isFemale && s.phone ? '<div class="ae-govid-detail-row"><span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Phone', 'فون')) + '</span><span class="ae-govid-detail-val"><bdi dir="ltr">' + AE.esc(s.phone) + '</bdi></span></div>' : '') +
                (!isFemale && s.whatsappNumber ? '<div class="ae-govid-detail-row"><span class="ae-govid-detail-lbl">' + AE.esc(AE.t('WhatsApp', 'واٹس ایپ')) + '</span><span class="ae-govid-detail-val"><bdi dir="ltr">' + AE.esc(s.whatsappNumber) + '</bdi></span></div>' : '') +
                (s.profession ? '<div class="ae-govid-detail-row"><span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Profession', 'پیشہ')) + '</span><span class="ae-govid-detail-val">' + AE.esc(s.profession) + '</span></div>' : '') +
                (s.deeniAcademics ? '<div class="ae-govid-detail-row"><span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Deeni Academics', 'دینی تعلیم')) + '</span><span class="ae-govid-detail-val">' + AE.esc(s.deeniAcademics) + '</span></div>' : '') +
                (s.shaikName ? '<div class="ae-govid-detail-row"><span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Shaikh Name', 'شیخ کا نام')) + '</span><span class="ae-govid-detail-val">' + AE.esc(s.shaikName) + '</span></div>' : '') +
                (s.baithWhen ? '<div class="ae-govid-detail-row"><span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Baith When', 'بیعت کب ہوئی')) + '</span><span class="ae-govid-detail-val">' + AE.esc(s.baithWhen) + '</span></div>' : '') +
                '<div class="ae-govid-detail-row"><span class="ae-govid-detail-lbl">' + AE.esc(AE.t('Rabta Recency', 'ربط کی تازگی')) + '</span><span class="ae-govid-detail-val">' + AE.esc(AE.t('Message: ', 'پیغام: ') + formatRabtaRecency(s.rabtaMessageRecency) + ' | ' + AE.t('Mulaakhat: ', 'ملاقات: ') + formatRabtaRecency(s.rabtaMulaakhatRecency)) + '</span></div>' +
              '</div>' +
            '</div>' +
            '<div class="ae-admin-panel">' +
              '<h4 style="margin:0 0 10px;">' + AE.esc(AE.t('1-Year Rabta History', 'ایک سالہ ربط تاریخچہ')) + '</h4>' +
              (hist.length
                ? '<div class="ae-audit-list">' + hist.map(function (h) {
                    return '<div class="ae-audit-row"><div class="ae-audit-main"><div class="ae-admin-badges"><span class="ae-badge ae-badge-emerald">' + AE.esc(h.rabtaType || 'rabta') + '</span><span>' + AE.esc(h.withWhom || '') + '</span></div>' + (h.summary ? '<div class="ae-muted" style="font-size:0.82rem;margin-top:4px;">' + AE.esc(h.summary) + '</div>' : '') + '</div><div class="ae-audit-time"><bdi dir="ltr">' + AE.esc(formatDateTime(h.occurredAt || h.rabtaAt)) + '</bdi></div></div>';
                  }).join('') + '</div>'
                : '<div class="ae-admin-empty">' + AE.esc(AE.t('No recorded Rabta logs in the last 12 months.', 'گزشتہ 12 ماہ میں کوئی ربط درج نہیں۔')) + '</div>') +
            '</div>' +
          '</div>';
      });
    });
  }

  function renderSpocTabHtml() {
    var sp = state.spoc;
    var totalPages = Math.max(1, Math.ceil((sp.total || 0) / (sp.limit || 50)));
    var listHtml = '';
    if (sp.loading && !sp.saaliks.length) {
      listHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading SPOC roster...', 'ایس پی او سی فہرست لوڈ ہو رہی ہے...')) + '</div>';
    } else if (!sp.saaliks.length) {
      listHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No Saaliks matched your search.', 'آپ کی تلاش کے مطابق کوئی سالک نہیں ملا۔')) + '</div>';
    } else {
      listHtml = '<div class="ae-admin-users-list">' + sp.saaliks.map(function (s) {
        var isFemale = String(s.gender || '').toLowerCase() === 'female';
        var loc = [s.city, s.state, s.countryName || s.countryCode].filter(Boolean).join(', ');
        return (
          '<article class="ae-admin-user-card">' +
            '<div class="ae-admin-user-top">' +
              '<div class="ae-admin-user-main">' +
                '<div class="ae-admin-user-name-row">' +
                  '<span class="ae-admin-user-name">' + AE.esc(s.displayName || AE.t('Unnamed Saalik', 'بے نام سالک')) + '</span>' +
                  (s.gender ? '<span class="ae-badge ae-badge-emerald">' + AE.esc(isFemale ? AE.t('Female Saalik', 'خاتون سالکہ') : AE.t('Male Saalik', 'مرد سالک')) + '</span>' : '') +
                  (isFemale ? '<span class="ae-admin-chip">' + AE.esc(AE.t('Purdah Privacy Active', 'پردہ پرائیویسی فعال')) + '</span>' : '') +
                '</div>' +
                '<div class="ae-admin-user-meta">' +
                  (s.fatherHusbandName ? '<div><strong>' + AE.esc(AE.t('Father/Husband:', 'والد/شوہر:')) + '</strong> ' + AE.esc(s.fatherHusbandName) + '</div>' : '') +
                  (loc ? '<div><strong>' + AE.esc(AE.t('Location:', 'مقام:')) + '</strong> ' + AE.esc(loc) + '</div>' : '') +
                  (!isFemale && (s.phone || s.whatsappNumber)
                    ? '<div><strong>' + AE.esc(AE.t('Phone / WhatsApp:', 'فون / واٹس ایپ:')) + '</strong> <bdi dir="ltr">' + AE.esc([s.phone, s.whatsappNumber].filter(Boolean).join(' / ')) + '</bdi></div>'
                    : '') +
                  (s.profession || s.shaikName
                    ? '<div>' + AE.esc([s.profession ? (AE.t('Profession: ', 'پیشہ: ') + s.profession) : '', s.shaikName ? (AE.t('Shaikh: ', 'شیخ: ') + s.shaikName) : ''].filter(Boolean).join(' | ')) + '</div>'
                    : '') +
                  '<div><strong>' + AE.esc(AE.t('Rabta Recency:', 'ربط:')) + '</strong> ' +
                    AE.esc(AE.t('Message: ', 'پیغام: ') + formatRabtaRecency(s.rabtaMessageRecency) + ' | ' + AE.t('Mulaakhat: ', 'ملاقات: ') + formatRabtaRecency(s.rabtaMulaakhatRecency)) +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="ae-admin-user-actions">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-spoc-view="' + AE.esc(s.id) + '">' + ico('spoc', 15) + '<span>' + AE.esc(AE.t('Rabta Details', 'ربط تفصیل')) + '</span></button>' +
            '</div>' +
          '</article>'
        );
      }).join('') + '</div>';
    }

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title">' + ico('spoc', 18) + '<span>' + AE.esc(AE.t('SPOC Read-Only Roster', 'ایس پی او سی فہرست (صرف مطالعہ)')) + '</span></h3>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
            '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t(sp.total + ' Saaliks', sp.total + ' سالکین')) + '</span>' +
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-spoc-csv"' + (!sp.saaliks.length ? ' disabled' : '') + '>' + ico('download', 15) + '<span>' + AE.esc(AE.t('Export Safe CSV', 'محفوظ سی ایس وی')) + '</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="ae-auth-alert is-warn" style="margin-bottom:12px;">' +
          AE.esc(AE.t(
            'Read-only SPOC view: Sabaq levels, photos, login emails, Government IDs, and Female personal contact details are strictly omitted.',
            'صرف مطالعہ ایس پی او سی ویو: سبق لیول، تصاویر، لاگ ان ای میلز، شناختی کارڈ اور خواتین کی ذاتی رابطہ معلومات مکمل طور پر پوشیدہ ہیں۔'
          )) +
        '</div>' +
        '<div class="ae-admin-toolbar">' +
          '<input type="search" id="ae-spoc-q" class="ae-input" value="' + AE.esc(sp.q) + '" placeholder="' + AE.esc(AE.t('Search by name, city, profession, shaikh...', 'نام، شہر، پیشہ یا شیخ سے تلاش کریں...')) + '">' +
          '<input type="text" id="ae-spoc-city" class="ae-input" value="' + AE.esc(sp.city) + '" placeholder="' + AE.esc(AE.t('Filter by city...', 'شہر فلٹر...')) + '">' +
          '<select id="ae-spoc-gender" class="ae-select">' +
            '<option value=""' + (sp.gender === '' ? ' selected' : '') + '>' + AE.esc(AE.t('All Saaliks', 'تمام سالکین')) + '</option>' +
            '<option value="male"' + (sp.gender === 'male' ? ' selected' : '') + '>' + AE.esc(AE.t('Male Saalik', 'مرد سالک')) + '</option>' +
            '<option value="female"' + (sp.gender === 'female' ? ' selected' : '') + '>' + AE.esc(AE.t('Female Saalik', 'خاتون سالکہ')) + '</option>' +
          '</select>' +
          '<button type="button" id="ae-spoc-refresh" class="ae-btn ae-btn-outline"' + (sp.loading ? ' disabled' : '') + '>' + ico('refresh', 16) + '<span>' + AE.esc(AE.t('Refresh', 'تازہ کریں')) + '</span></button>' +
        '</div>' +
        (sp.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(sp.error) + '</div>' : '') +
        listHtml +
        '<div class="ae-admin-pager">' +
          '<span class="ae-muted" style="font-size:0.86rem;">' + AE.esc(AE.t('Page ' + sp.page + ' of ' + totalPages, 'صفحہ ' + sp.page + ' از ' + totalPages)) + '</span>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-spoc-prev"' + (sp.page <= 1 || sp.loading ? ' disabled' : '') + '>' + AE.esc(AE.t('Prev', 'پچھلا')) + '</button>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-spoc-next"' + (sp.page >= totalPages || sp.loading ? ' disabled' : '') + '>' + AE.esc(AE.t('Next', 'اگلا')) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function bindSpocTabEvents(body) {
    var qInp = body.querySelector('#ae-spoc-q');
    if (qInp) {
      qInp.addEventListener('input', function () {
        state.spoc.q = qInp.value;
        state.spoc.page = 1;
        if (spocSearchDebounce) clearTimeout(spocSearchDebounce);
        spocSearchDebounce = setTimeout(function () { loadSpocRoster(true); }, 320);
      });
    }
    var cInp = body.querySelector('#ae-spoc-city');
    if (cInp) {
      cInp.addEventListener('input', function () {
        state.spoc.city = cInp.value;
        state.spoc.page = 1;
        if (spocSearchDebounce) clearTimeout(spocSearchDebounce);
        spocSearchDebounce = setTimeout(function () { loadSpocRoster(true); }, 320);
      });
    }
    var gSel = body.querySelector('#ae-spoc-gender');
    if (gSel) {
      gSel.addEventListener('change', function () {
        state.spoc.gender = gSel.value;
        state.spoc.page = 1;
        loadSpocRoster(true);
      });
    }
    var ref = body.querySelector('#ae-spoc-refresh');
    if (ref) ref.addEventListener('click', function () { loadSpocRoster(true); });
    var csvBtn = body.querySelector('#ae-spoc-csv');
    if (csvBtn) csvBtn.addEventListener('click', exportSpocSafeCsv);
    var prev = body.querySelector('#ae-spoc-prev');
    if (prev) prev.addEventListener('click', function () { if (state.spoc.page > 1) { state.spoc.page--; loadSpocRoster(true); } });
    var next = body.querySelector('#ae-spoc-next');
    if (next) next.addEventListener('click', function () {
      var tp = Math.max(1, Math.ceil((state.spoc.total || 0) / (state.spoc.limit || 50)));
      if (state.spoc.page < tp) { state.spoc.page++; loadSpocRoster(true); }
    });
    body.querySelectorAll('[data-spoc-view]').forEach(function (btn) {
      btn.addEventListener('click', function () { openSpocSaalikSheet(btn.getAttribute('data-spoc-view')); });
    });
  }

  // ---- TAB: DIRECTORY (SHAIKS NEAR ME + MAJALIS FINDER FULL CRUD) ----
  function loadDirectory(force) {
    if (!hasPermission('AlEhsan::directory_manage')) return Promise.resolve();
    var ds = state.directory;
    if (ds.loading && !force) return Promise.resolve();
    ds.loading = true;
    ds.error = '';
    renderActiveTabBody();
    var seq = state.renderSeq;
    var qParam = ds.q ? ('?q=' + encodeURIComponent(ds.q)) : '';
    return Promise.all([
      apiCall('/api/admin/directory/shaikhs' + qParam, { method: 'GET', cache: 'no-store' }),
      apiCall('/api/admin/directory/majalis' + qParam, { method: 'GET', cache: 'no-store' })
    ]).then(function (results) {
      ds.loading = false;
      if (seq !== state.renderSeq) return;
      var sRes = results[0];
      var mRes = results[1];
      if (!sRes.ok || !sRes.data || sRes.data.ok === false) {
        ds.error = extractError(sRes, 'Could not load Shaikhs directory.', 'شیوخ ڈائریکٹری لوڈ نہیں ہو سکی۔');
      } else {
        ds.loadedShaikhs = true;
        ds.shaikhs = Array.isArray(sRes.data.shaikhs) ? sRes.data.shaikhs : [];
      }
      if (!mRes.ok || !mRes.data || mRes.data.ok === false) {
        ds.error = ds.error || extractError(mRes, 'Could not load Majalis directory.', 'مجالس ڈائریکٹری لوڈ نہیں ہو سکی۔');
      } else {
        ds.loadedMajalis = true;
        ds.majalis = Array.isArray(mRes.data.majalis) ? mRes.data.majalis : [];
      }
      renderActiveTabBody();
    });
  }

  function openShaikhEditorSheet(item) {
    var isEdit = Boolean(item && item.id);
    var cur = item || { isActive: true, sortOrder: 100 };
    var html =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div id="ae-shk-err" class="ae-auth-alert is-danger" hidden></div>' +
        '<div class="ae-form-grid">' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-name-en">' + AE.esc(AE.t('Name (English)', 'نام (انگریزی)')) + ' *</label><input id="ae-shk-name-en" class="ae-input" maxlength="140" value="' + AE.esc(cur.nameEn || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-name-ur">' + AE.esc(AE.t('Name (Urdu)', 'نام (اردو)')) + '</label><input id="ae-shk-name-ur" class="ae-input ae-ur" dir="rtl" maxlength="160" value="' + AE.esc(cur.nameUr || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-title-en">' + AE.esc(AE.t('Title / Designation (EN)', 'لقب (انگریزی)')) + '</label><input id="ae-shk-title-en" class="ae-input" maxlength="140" value="' + AE.esc(cur.titleEn || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-title-ur">' + AE.esc(AE.t('Title / Designation (UR)', 'لقب (اردو)')) + '</label><input id="ae-shk-title-ur" class="ae-input ae-ur" dir="rtl" maxlength="160" value="' + AE.esc(cur.titleUr || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-city">' + AE.esc(AE.t('City', 'شہر')) + '</label><input id="ae-shk-city" class="ae-input" maxlength="80" value="' + AE.esc(cur.city || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-state">' + AE.esc(AE.t('State / Province', 'صوبہ / ریاست')) + '</label><input id="ae-shk-state" class="ae-input" maxlength="80" value="' + AE.esc(cur.state || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-cc">' + AE.esc(AE.t('Country Code (2 letters)', 'ملک کوڈ')) + '</label><input id="ae-shk-cc" dir="ltr" class="ae-input" maxlength="2" placeholder="IN" value="' + AE.esc(cur.countryCode || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-cn">' + AE.esc(AE.t('Country Name', 'ملک کا نام')) + '</label><input id="ae-shk-cn" class="ae-input" maxlength="80" value="' + AE.esc(cur.countryName || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-phone">' + AE.esc(AE.t('Phone', 'فون')) + '</label><input id="ae-shk-phone" dir="ltr" class="ae-input" maxlength="24" value="' + AE.esc(cur.phone || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-wa">' + AE.esc(AE.t('WhatsApp', 'واٹس ایپ')) + '</label><input id="ae-shk-wa" dir="ltr" class="ae-input" maxlength="24" value="' + AE.esc(cur.whatsapp || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-email">' + AE.esc(AE.t('Email', 'ای میل')) + '</label><input id="ae-shk-email" dir="ltr" type="email" class="ae-input" maxlength="160" value="' + AE.esc(cur.email || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-shk-sort">' + AE.esc(AE.t('Sort Order', 'ترتیب نمبر')) + '</label><input id="ae-shk-sort" dir="ltr" type="number" class="ae-input" min="0" value="' + AE.esc(String(cur.sortOrder !== undefined ? cur.sortOrder : 100)) + '"></div>' +
          '<div class="ae-form-field is-full"><label class="ae-form-label" for="ae-shk-addr">' + AE.esc(AE.t('Address', 'پتہ')) + '</label><input id="ae-shk-addr" class="ae-input" maxlength="240" value="' + AE.esc(cur.address || '') + '"></div>' +
          '<div class="ae-form-field is-full"><label class="ae-form-label" for="ae-shk-notes-en">' + AE.esc(AE.t('Notes (English)', 'نوٹس (انگریزی)')) + '</label><textarea id="ae-shk-notes-en" rows="2" maxlength="1200">' + AE.esc(cur.notesEn || '') + '</textarea></div>' +
          '<div class="ae-form-field is-full"><label class="ae-form-label" for="ae-shk-notes-ur">' + AE.esc(AE.t('Notes (Urdu)', 'نوٹس (اردو)')) + '</label><textarea id="ae-shk-notes-ur" class="ae-ur" dir="rtl" rows="2" maxlength="1400">' + AE.esc(cur.notesUr || '') + '</textarea></div>' +
        '</div>' +
        '<label class="ae-adm-switch-card" for="ae-shk-active">' +
          '<span class="ae-adm-switch-copy"><span class="ae-adm-switch-title">' + AE.esc(AE.t('Published in Directory', 'ڈائریکٹری میں ظاہر')) + '</span></span>' +
          '<span class="ae-switch"><input id="ae-shk-active" type="checkbox"' + (cur.isActive !== false ? ' checked' : '') + '><span class="ae-switch-track"></span></span>' +
        '</label>' +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-shk-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ae-btn-emerald" id="ae-shk-save">' + ico('check', 16) + '<span>' + AE.esc(isEdit ? AE.t('Save Shaikh', 'محفوظ کریں') : AE.t('Add Shaikh', 'شیخ شامل کریں')) + '</span></button>' +
        '</div>' +
      '</div>';

    AE.openSheet(isEdit ? AE.t('Edit Shaikh Entry', 'شیخ اندراج ترمیم') : AE.t('Add Shaikh Near Me', 'نیا شیخ شامل کریں'), html, function (bodyEl) {
      var errEl = bodyEl.querySelector('#ae-shk-err');
      var saveBtn = bodyEl.querySelector('#ae-shk-save');
      var cancelBtn = bodyEl.querySelector('#ae-shk-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { AE.closeSheet(); });
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          var v = function (id) { var el = bodyEl.querySelector('#' + id); return el ? String(el.value || '').trim() : ''; };
          var payload = {
            nameEn: v('ae-shk-name-en'),
            nameUr: v('ae-shk-name-ur'),
            titleEn: v('ae-shk-title-en'),
            titleUr: v('ae-shk-title-ur'),
            city: v('ae-shk-city'),
            state: v('ae-shk-state'),
            countryCode: v('ae-shk-cc').toUpperCase(),
            countryName: v('ae-shk-cn'),
            phone: v('ae-shk-phone'),
            whatsapp: v('ae-shk-wa'),
            email: v('ae-shk-email'),
            address: v('ae-shk-addr'),
            notesEn: v('ae-shk-notes-en'),
            notesUr: v('ae-shk-notes-ur'),
            sortOrder: parseInt(v('ae-shk-sort'), 10) || 100,
            isActive: Boolean(bodyEl.querySelector('#ae-shk-active') && bodyEl.querySelector('#ae-shk-active').checked)
          };
          if (isEdit) payload.id = cur.id;
          if (errEl) errEl.hidden = true;
          saveBtn.disabled = true;
          apiCall('/api/admin/directory/shaikhs', { method: isEdit ? 'PUT' : 'POST', body: payload }).then(function (res) {
            saveBtn.disabled = false;
            if (!res.ok || !res.data || res.data.ok === false) {
              if (errEl) { errEl.textContent = extractError(res, 'Could not save Shaikh entry.', 'اندراج محفوظ نہیں ہو سکا۔'); errEl.hidden = false; }
              return;
            }
            AE.closeSheet();
            AE.toast(isEdit ? AE.t('Shaikh updated.', 'شیخ اندراج اپ ڈیٹ ہو گیا۔') : AE.t('Shaikh added to directory.', 'شیخ ڈائریکٹری میں شامل ہو گیا۔'));
            loadDirectory(true);
          });
        });
      }
    });
  }

  function openMajlisEditorSheet(item) {
    var isEdit = Boolean(item && item.id);
    var cur = item || { isActive: true, sortOrder: 100, frequency: 'weekly', genderScope: 'all', timezone: 'Asia/Kolkata' };
    var khalifaOpts = '<option value="">' + AE.esc(AE.t('None / Standalone Majlis', 'کوئی نہیں / علیحدہ مجلس')) + '</option>' +
      (state.directory.shaikhs || []).map(function (sh) {
        return '<option value="' + AE.esc(sh.id) + '"' + (cur.khalifaId === sh.id ? ' selected' : '') + '>' + AE.esc(sh.nameEn + (sh.city ? (' (' + sh.city + ')') : '')) + '</option>';
      }).join('');

    var html =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div id="ae-maj-err" class="ae-auth-alert is-danger" hidden></div>' +
        '<div class="ae-form-grid">' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-title-en">' + AE.esc(AE.t('Majlis Title (English)', 'مجلس عنوان (انگریزی)')) + ' *</label><input id="ae-maj-title-en" class="ae-input" maxlength="160" value="' + AE.esc(cur.titleEn || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-title-ur">' + AE.esc(AE.t('Majlis Title (Urdu)', 'مجلس عنوان (اردو)')) + '</label><input id="ae-maj-title-ur" class="ae-input ae-ur" dir="rtl" maxlength="180" value="' + AE.esc(cur.titleUr || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-khalifa">' + AE.esc(AE.t('Linked Shaikh / Khalifa', 'متعلقہ شیخ / خلیفہ')) + '</label><select id="ae-maj-khalifa" class="ae-select">' + khalifaOpts + '</select></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-host-en">' + AE.esc(AE.t('Host Name (EN)', 'میزبان / خطیب')) + '</label><input id="ae-maj-host-en" class="ae-input" maxlength="140" value="' + AE.esc(cur.hostNameEn || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-day">' + AE.esc(AE.t('Day of Week', 'دن')) + '</label><input id="ae-maj-day" class="ae-input" maxlength="40" placeholder="Thursday / Friday" value="' + AE.esc(cur.dayOfWeek || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-time">' + AE.esc(AE.t('Time', 'وقت')) + '</label><input id="ae-maj-time" class="ae-input" maxlength="80" placeholder="After Maghrib" value="' + AE.esc(cur.timeText || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-freq">' + AE.esc(AE.t('Frequency', 'تکرار')) + '</label>' +
            '<select id="ae-maj-freq" class="ae-select">' +
              '<option value="weekly"' + (cur.frequency === 'weekly' ? ' selected' : '') + '>' + AE.esc(AE.t('Weekly', 'ہفتہ وار')) + '</option>' +
              '<option value="monthly"' + (cur.frequency === 'monthly' ? ' selected' : '') + '>' + AE.esc(AE.t('Monthly', 'ماہانہ')) + '</option>' +
              '<option value="daily"' + (cur.frequency === 'daily' ? ' selected' : '') + '>' + AE.esc(AE.t('Daily', 'روزانہ')) + '</option>' +
              '<option value="special"' + (cur.frequency === 'special' ? ' selected' : '') + '>' + AE.esc(AE.t('Special', 'خصوصی')) + '</option>' +
            '</select></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-scope">' + AE.esc(AE.t('Audience', 'شرکاء')) + '</label>' +
            '<select id="ae-maj-scope" class="ae-select">' +
              '<option value="all"' + ((cur.genderScope || 'all') === 'all' ? ' selected' : '') + '>' + AE.esc(AE.t('All (Brothers & Sisters)', 'سب کے لیے')) + '</option>' +
              '<option value="male"' + (cur.genderScope === 'male' ? ' selected' : '') + '>' + AE.esc(AE.t('Brothers Only', 'صرف مرد حضرات')) + '</option>' +
              '<option value="female"' + (cur.genderScope === 'female' ? ' selected' : '') + '>' + AE.esc(AE.t('Sisters Only', 'صرف خواتین')) + '</option>' +
            '</select></div>' +
          '<div class="ae-form-field is-full"><label class="ae-form-label" for="ae-maj-venue-en">' + AE.esc(AE.t('Venue / Masjid (EN)', 'مقام / مسجد')) + '</label><input id="ae-maj-venue-en" class="ae-input" maxlength="240" value="' + AE.esc(cur.venueEn || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-city">' + AE.esc(AE.t('City', 'شہر')) + '</label><input id="ae-maj-city" class="ae-input" maxlength="80" value="' + AE.esc(cur.city || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-state">' + AE.esc(AE.t('State', 'ریاست')) + '</label><input id="ae-maj-state" class="ae-input" maxlength="80" value="' + AE.esc(cur.state || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-cc">' + AE.esc(AE.t('Country Code', 'ملک کوڈ')) + '</label><input id="ae-maj-cc" dir="ltr" class="ae-input" maxlength="2" placeholder="IN" value="' + AE.esc(cur.countryCode || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-cn">' + AE.esc(AE.t('Country Name', 'ملک کا نام')) + '</label><input id="ae-maj-cn" class="ae-input" maxlength="80" value="' + AE.esc(cur.countryName || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-map">' + AE.esc(AE.t('Google Maps URL', 'گوگل میپس لنک')) + '</label><input id="ae-maj-map" dir="ltr" type="url" class="ae-input" maxlength="512" value="' + AE.esc(cur.mapUrl || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-stream">' + AE.esc(AE.t('Live Stream URL', 'لائیو لنک')) + '</label><input id="ae-maj-stream" dir="ltr" type="url" class="ae-input" maxlength="512" value="' + AE.esc(cur.streamUrl || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-phone">' + AE.esc(AE.t('Contact Phone', 'رابطہ فون')) + '</label><input id="ae-maj-phone" dir="ltr" class="ae-input" maxlength="24" value="' + AE.esc(cur.contactPhone || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-maj-sort">' + AE.esc(AE.t('Sort Order', 'ترتیب نمبر')) + '</label><input id="ae-maj-sort" dir="ltr" type="number" class="ae-input" min="0" value="' + AE.esc(String(cur.sortOrder !== undefined ? cur.sortOrder : 100)) + '"></div>' +
          '<div class="ae-form-field is-full"><label class="ae-form-label" for="ae-maj-notes-en">' + AE.esc(AE.t('Notes (EN)', 'نوٹس')) + '</label><textarea id="ae-maj-notes-en" rows="2" maxlength="1200">' + AE.esc(cur.notesEn || '') + '</textarea></div>' +
        '</div>' +
        '<label class="ae-adm-switch-card" for="ae-maj-active">' +
          '<span class="ae-adm-switch-copy"><span class="ae-adm-switch-title">' + AE.esc(AE.t('Published in Majalis Finder', 'مجالس فائنڈر میں ظاہر')) + '</span></span>' +
          '<span class="ae-switch"><input id="ae-maj-active" type="checkbox"' + (cur.isActive !== false ? ' checked' : '') + '><span class="ae-switch-track"></span></span>' +
        '</label>' +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-maj-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ae-btn-emerald" id="ae-maj-save">' + ico('check', 16) + '<span>' + AE.esc(isEdit ? AE.t('Save Majlis', 'محفوظ کریں') : AE.t('Add Majlis', 'مجلس شامل کریں')) + '</span></button>' +
        '</div>' +
      '</div>';

    AE.openSheet(isEdit ? AE.t('Edit Majlis Entry', 'مجلس اندراج ترمیم') : AE.t('Add Majlis to Finder', 'نئی مجلس شامل کریں'), html, function (bodyEl) {
      var errEl = bodyEl.querySelector('#ae-maj-err');
      var saveBtn = bodyEl.querySelector('#ae-maj-save');
      var cancelBtn = bodyEl.querySelector('#ae-maj-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { AE.closeSheet(); });
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          var v = function (id) { var el = bodyEl.querySelector('#' + id); return el ? String(el.value || '').trim() : ''; };
          var payload = {
            titleEn: v('ae-maj-title-en'),
            titleUr: v('ae-maj-title-ur'),
            khalifaId: v('ae-maj-khalifa') || null,
            hostNameEn: v('ae-maj-host-en'),
            dayOfWeek: v('ae-maj-day'),
            timeText: v('ae-maj-time'),
            frequency: v('ae-maj-freq') || 'weekly',
            genderScope: v('ae-maj-scope') || 'all',
            venueEn: v('ae-maj-venue-en'),
            city: v('ae-maj-city'),
            state: v('ae-maj-state'),
            countryCode: v('ae-maj-cc').toUpperCase(),
            countryName: v('ae-maj-cn'),
            mapUrl: v('ae-maj-map'),
            streamUrl: v('ae-maj-stream'),
            contactPhone: v('ae-maj-phone'),
            notesEn: v('ae-maj-notes-en'),
            sortOrder: parseInt(v('ae-maj-sort'), 10) || 100,
            isActive: Boolean(bodyEl.querySelector('#ae-maj-active') && bodyEl.querySelector('#ae-maj-active').checked)
          };
          if (isEdit) payload.id = cur.id;
          if (errEl) errEl.hidden = true;
          saveBtn.disabled = true;
          apiCall('/api/admin/directory/majalis', { method: isEdit ? 'PUT' : 'POST', body: payload }).then(function (res) {
            saveBtn.disabled = false;
            if (!res.ok || !res.data || res.data.ok === false) {
              if (errEl) { errEl.textContent = extractError(res, 'Could not save Majlis entry.', 'مجلس محفوظ نہیں ہو سکی۔'); errEl.hidden = false; }
              return;
            }
            AE.closeSheet();
            AE.toast(isEdit ? AE.t('Majlis updated.', 'مجلس اپ ڈیٹ ہو گئی۔') : AE.t('Majlis added to directory.', 'مجلس ڈائریکٹری میں شامل ہو گئی۔'));
            loadDirectory(true);
          });
        });
      }
    });
  }

  function confirmDeleteDirectoryItem(kind, id, label) {
    var ep = kind === 'shaikh' ? '/api/admin/directory/shaikhs' : '/api/admin/directory/majalis';
    var html =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div class="ae-auth-alert is-danger">' + AE.esc(AE.t('Remove "' + label + '" permanently from the directory?', 'کیا "' + label + '" کو ڈائریکٹری سے مستقل حذف کیا جائے؟')) + '</div>' +
        '<div id="ae-ddel-err" class="ae-auth-alert is-danger" hidden></div>' +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-ddel-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ae-btn-danger" id="ae-ddel-go">' + ico('trash', 16) + '<span>' + AE.esc(AE.t('Delete', 'حذف کریں')) + '</span></button>' +
        '</div>' +
      '</div>';
    AE.openSheet(AE.t('Confirm Delete', 'حذف کی تصدیق'), html, function (bodyEl) {
      var cBtn = bodyEl.querySelector('#ae-ddel-cancel');
      var gBtn = bodyEl.querySelector('#ae-ddel-go');
      var eEl = bodyEl.querySelector('#ae-ddel-err');
      if (cBtn) cBtn.addEventListener('click', function () { AE.closeSheet(); });
      if (gBtn) {
        gBtn.addEventListener('click', function () {
          gBtn.disabled = true;
          apiCall(ep + '?id=' + encodeURIComponent(id), { method: 'DELETE' }).then(function (res) {
            gBtn.disabled = false;
            if (!res.ok || !res.data || res.data.ok === false) {
              if (eEl) { eEl.textContent = extractError(res, 'Could not delete entry.', 'حذف نہیں ہو سکا۔'); eEl.hidden = false; }
              return;
            }
            AE.closeSheet();
            AE.toast(AE.t('Directory entry deleted.', 'ڈائریکٹری اندراج حذف ہو گیا۔'));
            loadDirectory(true);
          });
        });
      }
    });
  }

  function renderDirectoryTabHtml() {
    var ds = state.directory;
    var isShaikhs = ds.subTab !== 'majalis';
    var items = isShaikhs ? ds.shaikhs : ds.majalis;
    var listHtml = '';

    if (ds.loading && !items.length) {
      listHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading directory...', 'ڈائریکٹری لوڈ ہو رہی ہے...')) + '</div>';
    } else if (!items.length) {
      listHtml = '<div class="ae-admin-empty">' + AE.esc(isShaikhs ? AE.t('No Shaiks listed yet. Click Add Shaikh to add one.', 'ابھی کوئی شیخ شامل نہیں۔ نیا شیخ شامل کریں۔') : AE.t('No Majalis listed yet. Click Add Majlis to add one.', 'ابھی کوئی مجلس شامل نہیں۔ نئی مجلس شامل کریں۔')) + '</div>';
    } else if (isShaikhs) {
      listHtml = '<div class="ae-admin-users-list">' + items.map(function (sh) {
        var loc = [sh.city, sh.state, sh.countryName || sh.countryCode].filter(Boolean).join(', ');
        return (
          '<article class="ae-admin-user-card">' +
            '<div class="ae-admin-user-top"><div class="ae-admin-user-main">' +
              '<div class="ae-admin-user-name-row">' +
                '<span class="ae-admin-user-name">' + AE.esc(AE.t(sh.nameEn, sh.nameUr || sh.nameEn)) + '</span>' +
                '<span class="ae-badge ' + (sh.isActive ? 'ae-badge-emerald' : 'ae-badge-fard') + '">' + AE.esc(sh.isActive ? AE.t('Active', 'فعال') : AE.t('Hidden', 'پوشیدہ')) + '</span>' +
                (sh.titleEn ? '<span class="ae-admin-chip">' + AE.esc(AE.t(sh.titleEn, sh.titleUr || sh.titleEn)) + '</span>' : '') +
              '</div>' +
              '<div class="ae-admin-user-meta">' +
                (loc ? '<div><strong>' + AE.esc(AE.t('Location:', 'مقام:')) + '</strong> ' + AE.esc(loc) + '</div>' : '') +
                (sh.phone || sh.whatsapp ? '<div><strong>' + AE.esc(AE.t('Phone / WhatsApp:', 'فون / واٹس ایپ:')) + '</strong> <bdi dir="ltr">' + AE.esc([sh.phone, sh.whatsapp].filter(Boolean).join(' / ')) + '</bdi></div>' : '') +
                (sh.address ? '<div>' + AE.esc(sh.address) + '</div>' : '') +
              '</div>' +
            '</div></div>' +
            '<div class="ae-admin-user-actions">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-dir-edit-shaikh="' + AE.esc(sh.id) + '">' + ico('edit', 15) + '<span>' + AE.esc(AE.t('Edit', 'ترمیم')) + '</span></button>' +
              '<button type="button" class="ae-btn ae-btn-danger-outline ae-btn-sm" data-dir-del-shaikh="' + AE.esc(sh.id) + '">' + ico('trash', 15) + '<span>' + AE.esc(AE.t('Delete', 'حذف')) + '</span></button>' +
            '</div>' +
          '</article>'
        );
      }).join('') + '</div>';
    } else {
      listHtml = '<div class="ae-admin-users-list">' + items.map(function (mj) {
        var loc = [mj.venueEn, mj.city, mj.state, mj.countryName || mj.countryCode].filter(Boolean).join(', ');
        var sched = [mj.frequency, mj.dayOfWeek, mj.timeText].filter(Boolean).join(' | ');
        return (
          '<article class="ae-admin-user-card">' +
            '<div class="ae-admin-user-top"><div class="ae-admin-user-main">' +
              '<div class="ae-admin-user-name-row">' +
                '<span class="ae-admin-user-name">' + AE.esc(AE.t(mj.titleEn, mj.titleUr || mj.titleEn)) + '</span>' +
                '<span class="ae-badge ' + (mj.isActive ? 'ae-badge-emerald' : 'ae-badge-fard') + '">' + AE.esc(mj.isActive ? AE.t('Active', 'فعال') : AE.t('Hidden', 'پوشیدہ')) + '</span>' +
                '<span class="ae-badge ae-badge-gold">' + AE.esc(mj.genderScope || 'all') + '</span>' +
              '</div>' +
              '<div class="ae-admin-user-meta">' +
                (sched ? '<div><strong>' + AE.esc(AE.t('Schedule:', 'اوقات:')) + '</strong> ' + AE.esc(sched) + '</div>' : '') +
                (mj.khalifaNameEn || mj.hostNameEn ? '<div><strong>' + AE.esc(AE.t('Shaikh / Host:', 'شیخ / میزبان:')) + '</strong> ' + AE.esc(mj.khalifaNameEn || mj.hostNameEn) + '</div>' : '') +
                (loc ? '<div><strong>' + AE.esc(AE.t('Venue:', 'مقام:')) + '</strong> ' + AE.esc(loc) + '</div>' : '') +
              '</div>' +
            '</div></div>' +
            '<div class="ae-admin-user-actions">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-dir-edit-majlis="' + AE.esc(mj.id) + '">' + ico('edit', 15) + '<span>' + AE.esc(AE.t('Edit', 'ترمیم')) + '</span></button>' +
              '<button type="button" class="ae-btn ae-btn-danger-outline ae-btn-sm" data-dir-del-majlis="' + AE.esc(mj.id) + '">' + ico('trash', 15) + '<span>' + AE.esc(AE.t('Delete', 'حذف')) + '</span></button>' +
            '</div>' +
          '</article>'
        );
      }).join('') + '</div>';
    }

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title">' + ico('directory', 18) + '<span>' + AE.esc(AE.t('Shaiks & Majalis Directory', 'شیوخ اور مجالس ڈائریکٹری')) + '</span></h3>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-dir-add-btn">' + ico('plus', 16) + '<span>' + AE.esc(isShaikhs ? AE.t('Add Shaikh', 'شیخ شامل کریں') : AE.t('Add Majlis', 'مجلس شامل کریں')) + '</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="ae-admin-subtabs" role="tablist">' +
          '<button type="button" role="tab" class="ae-admin-subtab' + (isShaikhs ? ' is-active' : '') + '" data-dir-sub="shaikhs">' + AE.esc(AE.t('Shaiks Near Me (' + ds.shaikhs.length + ')', 'قریبی شیخ (' + ds.shaikhs.length + ')')) + '</button>' +
          '<button type="button" role="tab" class="ae-admin-subtab' + (!isShaikhs ? ' is-active' : '') + '" data-dir-sub="majalis">' + AE.esc(AE.t('Majalis Finder (' + ds.majalis.length + ')', 'مجالس فائنڈر (' + ds.majalis.length + ')')) + '</button>' +
        '</div>' +
        '<div class="ae-admin-toolbar">' +
          '<input type="search" id="ae-dir-q" class="ae-input" value="' + AE.esc(ds.q) + '" placeholder="' + AE.esc(AE.t('Search by name, title, city, state, country...', 'نام، شہر، ریاست یا ملک سے تلاش کریں...')) + '">' +
          '<button type="button" id="ae-dir-refresh" class="ae-btn ae-btn-outline"' + (ds.loading ? ' disabled' : '') + '>' + ico('refresh', 16) + '<span>' + AE.esc(AE.t('Refresh', 'تازہ کریں')) + '</span></button>' +
        '</div>' +
        (ds.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(ds.error) + '</div>' : '') +
        listHtml +
      '</div>'
    );
  }

  function bindDirectoryTabEvents(body) {
    body.querySelectorAll('[data-dir-sub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.directory.subTab = btn.getAttribute('data-dir-sub');
        renderActiveTabBody();
      });
    });
    var qInp = body.querySelector('#ae-dir-q');
    if (qInp) {
      qInp.addEventListener('input', function () {
        state.directory.q = qInp.value;
        if (dirSearchDebounce) clearTimeout(dirSearchDebounce);
        dirSearchDebounce = setTimeout(function () { loadDirectory(true); }, 320);
      });
    }
    var ref = body.querySelector('#ae-dir-refresh');
    if (ref) ref.addEventListener('click', function () { loadDirectory(true); });
    var addBtn = body.querySelector('#ae-dir-add-btn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        if (state.directory.subTab === 'majalis') openMajlisEditorSheet(null);
        else openShaikhEditorSheet(null);
      });
    }
    body.querySelectorAll('[data-dir-edit-shaikh]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-dir-edit-shaikh');
        var it = state.directory.shaikhs.find(function (x) { return x.id === id; });
        if (it) openShaikhEditorSheet(it);
      });
    });
    body.querySelectorAll('[data-dir-del-shaikh]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-dir-del-shaikh');
        var it = state.directory.shaikhs.find(function (x) { return x.id === id; });
        if (it) confirmDeleteDirectoryItem('shaikh', it.id, it.nameEn || it.id);
      });
    });
    body.querySelectorAll('[data-dir-edit-majlis]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-dir-edit-majlis');
        var it = state.directory.majalis.find(function (x) { return x.id === id; });
        if (it) openMajlisEditorSheet(it);
      });
    });
    body.querySelectorAll('[data-dir-del-majlis]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-dir-del-majlis');
        var it = state.directory.majalis.find(function (x) { return x.id === id; });
        if (it) confirmDeleteDirectoryItem('majlis', it.id, it.titleEn || it.id);
      });
    });
  }

  // ---- TAB: KHIDMAT VOLUNTEERS ----
  function loadKhidmatSubmissions(force) {
    if (!hasPermission('AlEhsan::khidmat_manage')) return Promise.resolve();
    var ks = state.khidmat;
    if (ks.loading && !force) return Promise.resolve();
    ks.loading = true;
    ks.error = '';
    renderActiveTabBody();
    var seq = state.renderSeq;
    var qs = [
      'status=' + encodeURIComponent(ks.status || ''),
      'q=' + encodeURIComponent(ks.q || ''),
      'limit=100'
    ].join('&');
    return apiCall('/api/admin/khidmat?' + qs, { method: 'GET', cache: 'no-store' }).then(function (res) {
      ks.loading = false;
      if (seq !== state.renderSeq) return;
      if (!res.ok || !res.data || res.data.ok === false) {
        ks.error = extractError(res, 'Could not load Khidmat volunteer submissions.', 'خدمت رضاکار درخواستیں لوڈ نہیں ہو سکیں۔');
      } else {
        ks.loaded = true;
        ks.items = Array.isArray(res.data.submissions) ? res.data.submissions : [];
        ks.total = Number(res.data.total || ks.items.length || 0);
      }
      renderActiveTabBody();
    });
  }

  function patchKhidmatSubmission(id, status, adminNotes) {
    if (!id || state.khidmat.busyId) return;
    state.khidmat.busyId = id;
    renderActiveTabBody();
    var body = { id: id };
    if (status !== undefined) body.status = status;
    if (adminNotes !== undefined) body.adminNotes = adminNotes;
    apiCall('/api/admin/khidmat', { method: 'PATCH', body: body }).then(function (res) {
      state.khidmat.busyId = '';
      if (!res.ok || !res.data || res.data.ok === false) {
        state.khidmat.error = extractError(res, 'Could not update Khidmat submission.', 'درخواست اپ ڈیٹ نہیں ہو سکی۔');
        renderActiveTabBody();
        return;
      }
      AE.toast(AE.t('Khidmat submission updated.', 'خدمت درخواست اپ ڈیٹ ہو گئی۔'));
      loadKhidmatSubmissions(true);
    });
  }

  function khidmatStatusBadgeHtml(status) {
    var s = String(status || 'pending').toLowerCase();
    if (s === 'approved') return '<span class="ae-badge ae-badge-emerald">' + ico('check', 12) + ' ' + AE.esc(AE.t('Approved', 'منظور شدہ')) + '</span>';
    if (s === 'active') return '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t('Reviewed', 'جائزہ مکمل')) + '</span>';
    if (s === 'inactive') return '<span class="ae-badge" style="background:var(--surface-alt);color:var(--text-muted);border:1px solid var(--border);">' + AE.esc(AE.t('Archived', 'محفوظ شدہ')) + '</span>';
    if (s === 'rejected') return '<span class="ae-badge ae-badge-fard">' + AE.esc(AE.t('Rejected', 'مسترد')) + '</span>';
    return '<span class="ae-badge ae-badge-wajib">' + AE.esc(AE.t('Pending', 'زیرِ غور')) + '</span>';
  }

  function renderKhidmatTabHtml() {
    var ks = state.khidmat;
    var listHtml = '';
    if (ks.loading && !ks.items.length) {
      listHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading Khidmat submissions...', 'خدمت درخواستیں لوڈ ہو رہی ہیں...')) + '</div>';
    } else if (!ks.items.length) {
      listHtml = '<div class="ae-admin-empty">' + AE.esc(AE.t('No volunteer submissions found for this filter.', 'اس فلٹر کے مطابق کوئی رضاکار درخواست نہیں ملی۔')) + '</div>';
    } else {
      listHtml = '<div class="ae-admin-users-list">' + ks.items.map(function (it) {
        var s = it.saalik || {};
        var isFemale = s.gender === 'female';
        var loc = [it.city || s.city, it.state || s.state, it.countryName || s.countryName || it.countryCode].filter(Boolean).join(', ');
        var areas = Array.isArray(it.khidmatAreas) && it.khidmatAreas.length ? it.khidmatAreas : (it.area ? [it.area] : []);
        var busy = ks.busyId === it.id;
        return (
          '<article class="ae-admin-user-card">' +
            '<div class="ae-admin-user-top"><div class="ae-admin-user-main">' +
              '<div class="ae-admin-user-name-row">' +
                '<span class="ae-admin-user-name">' + AE.esc(s.displayName || AE.t('Volunteer', 'رضاکار')) + '</span>' +
                khidmatStatusBadgeHtml(it.status) +
                (s.gender ? '<span class="ae-badge ae-badge-emerald">' + AE.esc(isFemale ? AE.t('Female Saalik', 'خاتون سالکہ') : AE.t('Male Saalik', 'مرد سالک')) + '</span>' : '') +
              '</div>' +
              (areas.length ? '<div class="ae-admin-badges" style="margin:4px 0;">' + areas.map(function (a) { return '<span class="ae-admin-chip">' + AE.esc(a) + '</span>'; }).join('') + '</div>' : '') +
              '<div class="ae-admin-user-meta">' +
                (loc ? '<div><strong>' + AE.esc(AE.t('Location:', 'مقام:')) + '</strong> ' + AE.esc(loc) + '</div>' : '') +
                (it.availability ? '<div><strong>' + AE.esc(AE.t('Availability:', 'دستیابی:')) + '</strong> ' + AE.esc(it.availability) + '</div>' : '') +
                (it.skills ? '<div><strong>' + AE.esc(AE.t('Skills:', 'مہارتیں:')) + '</strong> ' + AE.esc(it.skills) + '</div>' : '') +
                (it.notes ? '<div><strong>' + AE.esc(AE.t('Notes:', 'نوٹس:')) + '</strong> ' + AE.esc(it.notes) + '</div>' : '') +
                (!isFemale && (s.phone || s.whatsappNumber) ? '<div><strong>' + AE.esc(AE.t('Contact:', 'رابطہ:')) + '</strong> <bdi dir="ltr">' + AE.esc([s.phone, s.whatsappNumber].filter(Boolean).join(' / ')) + '</bdi></div>' : '') +
                (it.adminNotes ? '<div><strong>' + AE.esc(AE.t('Admin Note:', 'ایڈمن نوٹ:')) + '</strong> ' + AE.esc(it.adminNotes) + '</div>' : '') +
                '<div><strong>' + AE.esc(AE.t('Submitted:', 'تاریخ:')) + '</strong> <bdi dir="ltr">' + AE.esc(formatDateTime(it.createdAt)) + '</bdi></div>' +
              '</div>' +
            '</div></div>' +
            '<div class="ae-admin-user-actions">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-kh-status="reviewed" data-kh-id="' + AE.esc(it.id) + '"' + (busy ? ' disabled' : '') + '>' + AE.esc(AE.t('Reviewed', 'جائزہ مکمل')) + '</button>' +
              '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" data-kh-status="approved" data-kh-id="' + AE.esc(it.id) + '"' + (busy ? ' disabled' : '') + '>' + ico('check', 14) + '<span>' + AE.esc(AE.t('Approved', 'منظور')) + '</span></button>' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-kh-status="archived" data-kh-id="' + AE.esc(it.id) + '"' + (busy ? ' disabled' : '') + '>' + AE.esc(AE.t('Archived', 'آرکائیو')) + '</button>' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-kh-note="' + AE.esc(it.id) + '">' + ico('edit', 14) + '<span>' + AE.esc(AE.t('Note', 'نوٹ')) + '</span></button>' +
            '</div>' +
          '</article>'
        );
      }).join('') + '</div>';
    }

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title">' + ico('khidmat', 18) + '<span>' + AE.esc(AE.t('Volunteer for Khidmat Submissions', 'خدمت رضاکار درخواستیں')) + '</span></h3>' +
          '<span class="ae-badge ae-badge-gold">' + AE.esc(AE.t(ks.total + ' Submissions', ks.total + ' درخواستیں')) + '</span>' +
        '</div>' +
        '<div class="ae-admin-toolbar">' +
          '<input type="search" id="ae-khidmat-q" class="ae-input" value="' + AE.esc(ks.q) + '" placeholder="' + AE.esc(AE.t('Search by name, area, city, skills...', 'نام، شعبہ، شہر یا مہارت سے تلاش کریں...')) + '">' +
          '<select id="ae-khidmat-status" class="ae-select">' +
            '<option value=""' + (ks.status === '' ? ' selected' : '') + '>' + AE.esc(AE.t('All Statuses', 'تمام اسٹیٹس')) + '</option>' +
            '<option value="pending"' + (ks.status === 'pending' ? ' selected' : '') + '>' + AE.esc(AE.t('Pending', 'زیرِ غور')) + '</option>' +
            '<option value="reviewed"' + (ks.status === 'reviewed' ? ' selected' : '') + '>' + AE.esc(AE.t('Reviewed', 'جائزہ مکمل')) + '</option>' +
            '<option value="approved"' + (ks.status === 'approved' ? ' selected' : '') + '>' + AE.esc(AE.t('Approved', 'منظور شدہ')) + '</option>' +
            '<option value="archived"' + (ks.status === 'archived' ? ' selected' : '') + '>' + AE.esc(AE.t('Archived', 'آرکائیو')) + '</option>' +
            '<option value="rejected"' + (ks.status === 'rejected' ? ' selected' : '') + '>' + AE.esc(AE.t('Rejected', 'مسترد')) + '</option>' +
          '</select>' +
          '<button type="button" id="ae-khidmat-refresh" class="ae-btn ae-btn-outline"' + (ks.loading ? ' disabled' : '') + '>' + ico('refresh', 16) + '<span>' + AE.esc(AE.t('Refresh', 'تازہ کریں')) + '</span></button>' +
        '</div>' +
        (ks.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(ks.error) + '</div>' : '') +
        listHtml +
      '</div>'
    );
  }

  function bindKhidmatTabEvents(body) {
    var qInp = body.querySelector('#ae-khidmat-q');
    if (qInp) {
      qInp.addEventListener('input', function () {
        state.khidmat.q = qInp.value;
        if (khidmatSearchDebounce) clearTimeout(khidmatSearchDebounce);
        khidmatSearchDebounce = setTimeout(function () { loadKhidmatSubmissions(true); }, 320);
      });
    }
    var sSel = body.querySelector('#ae-khidmat-status');
    if (sSel) {
      sSel.addEventListener('change', function () {
        state.khidmat.status = sSel.value;
        loadKhidmatSubmissions(true);
      });
    }
    var ref = body.querySelector('#ae-khidmat-refresh');
    if (ref) ref.addEventListener('click', function () { loadKhidmatSubmissions(true); });
    body.querySelectorAll('[data-kh-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        patchKhidmatSubmission(btn.getAttribute('data-kh-id'), btn.getAttribute('data-kh-status'));
      });
    });
    body.querySelectorAll('[data-kh-note]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-kh-note');
        var it = state.khidmat.items.find(function (x) { return x.id === id; });
        if (!it) return;
        var html =
          '<div class="ae-admin-shell" style="padding:0;">' +
            '<div class="ae-form-field"><label class="ae-form-label" for="ae-khn-txt">' + AE.esc(AE.t('Admin Review Notes', 'ایڈمن جائزہ نوٹس')) + '</label><textarea id="ae-khn-txt" rows="3" maxlength="1200">' + AE.esc(it.adminNotes || '') + '</textarea></div>' +
            '<div class="ae-admin-sheet-actions">' +
              '<button type="button" class="ae-btn ae-btn-outline" id="ae-khn-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
              '<button type="button" class="ae-btn ae-btn-emerald" id="ae-khn-save">' + ico('check', 15) + '<span>' + AE.esc(AE.t('Save Note', 'محفوظ کریں')) + '</span></button>' +
            '</div>' +
          '</div>';
        AE.openSheet(AE.t('Khidmat Admin Note', 'خدمت ایڈمن نوٹ'), html, function (bEl) {
          var cBtn = bEl.querySelector('#ae-khn-cancel');
          var sBtn = bEl.querySelector('#ae-khn-save');
          if (cBtn) cBtn.addEventListener('click', function () { AE.closeSheet(); });
          if (sBtn) sBtn.addEventListener('click', function () {
            var txt = bEl.querySelector('#ae-khn-txt');
            AE.closeSheet();
            patchKhidmatSubmission(it.id, undefined, txt ? String(txt.value || '').trim() : '');
          });
        });
      });
    });
  }

  // ---- TAB: SERVICES & INBOX ----
  function loadServicesTab(force) {
    var canSvc = hasPermission('AlEhsan::services_manage');
    var canMsg = hasPermission('AlEhsan::messages_send') || hasPermission('AlEhsan::announcements_create');
    if (!canSvc && !canMsg) return Promise.resolve();
    var sv = state.services;
    if (!canSvc && sv.subTab === 'links') sv.subTab = 'inbox';
    if (!canMsg && sv.subTab === 'inbox') sv.subTab = 'links';
    if (!canSvc) {
      renderActiveTabBody();
      return Promise.resolve();
    }
    if (sv.loading && !force) return Promise.resolve();
    sv.loading = true;
    sv.error = '';
    renderActiveTabBody();
    var seq = state.renderSeq;
    return apiCall('/api/admin/services', { method: 'GET', cache: 'no-store' }).then(function (res) {
      sv.loading = false;
      if (seq !== state.renderSeq) return;
      if (!res.ok || !res.data || res.data.ok === false) {
        sv.error = extractError(res, 'Could not load Our Services links.', 'ہماری خدمات لنکس لوڈ نہیں ہو سکے۔');
      } else {
        sv.loaded = true;
        sv.items = Array.isArray(res.data.services) ? res.data.services.map(function (x) { return Object.assign({}, x); }) : [];
        sv.isDefault = Boolean(res.data.isDefault);
        sv.updatedAt = res.data.updatedAt || '';
      }
      renderActiveTabBody();
    });
  }

  function saveServicesList() {
    var sv = state.services;
    if (sv.saving || !hasPermission('AlEhsan::services_manage')) return;
    sv.saving = true;
    sv.error = '';
    sv.success = '';
    renderActiveTabBody();
    apiCall('/api/admin/services', {
      method: 'PUT',
      body: { services: sv.items }
    }).then(function (res) {
      sv.saving = false;
      if (!res.ok || !res.data || res.data.ok === false) {
        sv.error = extractError(res, 'Could not save Our Services links.', 'خدمات لنکس محفوظ نہیں ہو سکے۔');
        renderActiveTabBody();
        return;
      }
      sv.items = Array.isArray(res.data.services) ? res.data.services : sv.items;
      sv.isDefault = false;
      sv.updatedAt = res.data.updatedAt || '';
      sv.success = AE.t('Our Services links saved and published.', 'ہماری خدمات کے لنکس محفوظ اور شائع ہو گئے۔');
      AE.toast(sv.success);
      renderActiveTabBody();
    });
  }

  function openServiceLinkEditorSheet(idx) {
    var isEdit = typeof idx === 'number' && idx >= 0 && idx < state.services.items.length;
    var cur = isEdit ? state.services.items[idx] : { id: '', titleEn: '', titleUr: '', descEn: '', descUr: '', url: 'https://', icon: 'link', category: 'general' };
    var iconOpts = ['mosque', 'heart', 'youtube', 'book', 'mail', 'link', 'school', 'globe'].map(function (ic) {
      return '<option value="' + ic + '"' + (cur.icon === ic ? ' selected' : '') + '>' + ic + '</option>';
    }).join('');
    var catOpts = ['institute', 'khanqah', 'media', 'education', 'support', 'general'].map(function (ct) {
      return '<option value="' + ct + '"' + (cur.category === ct ? ' selected' : '') + '>' + ct + '</option>';
    }).join('');

    var html =
      '<div class="ae-admin-shell" style="padding:0;">' +
        '<div id="ae-svc-err" class="ae-auth-alert is-danger" hidden></div>' +
        '<div class="ae-form-grid">' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-svc-ten">' + AE.esc(AE.t('Title (English)', 'عنوان (انگریزی)')) + ' *</label><input id="ae-svc-ten" class="ae-input" maxlength="120" value="' + AE.esc(cur.titleEn || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-svc-tur">' + AE.esc(AE.t('Title (Urdu)', 'عنوان (اردو)')) + '</label><input id="ae-svc-tur" class="ae-input ae-ur" dir="rtl" maxlength="140" value="' + AE.esc(cur.titleUr || '') + '"></div>' +
          '<div class="ae-form-field is-full"><label class="ae-form-label" for="ae-svc-url">' + AE.esc(AE.t('Link URL (https://, http://, or mailto:)', 'لنک پتہ')) + ' *</label><input id="ae-svc-url" dir="ltr" class="ae-input" maxlength="512" value="' + AE.esc(cur.url || '') + '"></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-svc-icon">' + AE.esc(AE.t('Icon', 'آئیکن')) + '</label><select id="ae-svc-icon" class="ae-select">' + iconOpts + '</select></div>' +
          '<div class="ae-form-field"><label class="ae-form-label" for="ae-svc-cat">' + AE.esc(AE.t('Category', 'زمرہ')) + '</label><select id="ae-svc-cat" class="ae-select">' + catOpts + '</select></div>' +
          '<div class="ae-form-field is-full"><label class="ae-form-label" for="ae-svc-den">' + AE.esc(AE.t('Description (English)', 'تفصیل (انگریزی)')) + '</label><textarea id="ae-svc-den" rows="2" maxlength="400">' + AE.esc(cur.descEn || '') + '</textarea></div>' +
          '<div class="ae-form-field is-full"><label class="ae-form-label" for="ae-svc-dur">' + AE.esc(AE.t('Description (Urdu)', 'تفصیل (اردو)')) + '</label><textarea id="ae-svc-dur" class="ae-ur" dir="rtl" rows="2" maxlength="450">' + AE.esc(cur.descUr || '') + '</textarea></div>' +
        '</div>' +
        '<div class="ae-admin-sheet-actions">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-svc-cancel">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ae-btn-emerald" id="ae-svc-ok">' + ico('check', 15) + '<span>' + AE.esc(isEdit ? AE.t('Update Card', 'کارڈ اپ ڈیٹ کریں') : AE.t('Add Card', 'کارڈ شامل کریں')) + '</span></button>' +
        '</div>' +
      '</div>';

    AE.openSheet(isEdit ? AE.t('Edit Service Link', 'سروس لنک ترمیم') : AE.t('Add Service Link', 'نیا سروس لنک'), html, function (bEl) {
      var errEl = bEl.querySelector('#ae-svc-err');
      var cBtn = bEl.querySelector('#ae-svc-cancel');
      var okBtn = bEl.querySelector('#ae-svc-ok');
      if (cBtn) cBtn.addEventListener('click', function () { AE.closeSheet(); });
      if (okBtn) {
        okBtn.addEventListener('click', function () {
          var v = function (id) { var el = bEl.querySelector('#' + id); return el ? String(el.value || '').trim() : ''; };
          var titleEn = v('ae-svc-ten');
          var url = v('ae-svc-url');
          if (!titleEn || titleEn.length < 2) {
            if (errEl) { errEl.textContent = AE.t('Please enter an English title.', 'انگریزی عنوان درج کریں۔'); errEl.hidden = false; }
            return;
          }
          if (!/^(https?:\/\/|mailto:)/i.test(url)) {
            if (errEl) { errEl.textContent = AE.t('URL must start with https://, http://, or mailto:.', 'لنک https://، http:// یا mailto: سے شروع ہونا چاہیے۔'); errEl.hidden = false; }
            return;
          }
          var nextCard = {
            id: (isEdit && cur.id) ? cur.id : (slugifyRoleName(titleEn).replace(/_/g, '-') || ('service-' + Date.now())),
            titleEn: titleEn,
            titleUr: v('ae-svc-tur'),
            descEn: v('ae-svc-den'),
            descUr: v('ae-svc-dur'),
            url: url,
            icon: v('ae-svc-icon') || 'link',
            category: v('ae-svc-cat') || 'general'
          };
          if (isEdit) state.services.items[idx] = nextCard;
          else state.services.items.push(nextCard);
          AE.closeSheet();
          saveServicesList();
        });
      }
    });
  }

  function renderServicesTabHtml() {
    var sv = state.services;
    var canSvc = hasPermission('AlEhsan::services_manage');
    var canMsg = hasPermission('AlEhsan::messages_send') || hasPermission('AlEhsan::announcements_create');
    var activeSub = sv.subTab;
    if (!canSvc) activeSub = 'inbox';
    else if (!canMsg) activeSub = 'links';

    var subTabsHtml = (canSvc && canMsg)
      ? '<div class="ae-admin-subtabs" role="tablist">' +
          '<button type="button" role="tab" class="ae-admin-subtab' + (activeSub === 'links' ? ' is-active' : '') + '" data-svc-sub="links">' + AE.esc(AE.t('Our Services Links', 'ہماری خدمات لنکس')) + '</button>' +
          '<button type="button" role="tab" class="ae-admin-subtab' + (activeSub === 'inbox' ? ' is-active' : '') + '" data-svc-sub="inbox">' + AE.esc(AE.t('Send Inbox Message', 'ان باکس پیغام ارسال')) + '</button>' +
        '</div>'
      : '';

    var bodyHtml = '';
    if (activeSub === 'links' && canSvc) {
      var cardsHtml = sv.loading && !sv.items.length
        ? '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading service links...', 'خدمات کے لنکس لوڈ ہو رہے ہیں...')) + '</div>'
        : (!sv.items.length
            ? '<div class="ae-admin-empty">' + AE.esc(AE.t('No service links configured. Click Add Service Link to add one.', 'کوئی سروس لنک موجود نہیں۔ نیا لنک شامل کریں۔')) + '</div>'
            : '<div class="ae-admin-users-list">' + sv.items.map(function (c, i) {
                return (
                  '<article class="ae-admin-user-card">' +
                    '<div class="ae-admin-user-top"><div class="ae-admin-user-main">' +
                      '<div class="ae-admin-user-name-row">' +
                        '<span class="ae-admin-user-name">' + AE.esc(AE.t(c.titleEn, c.titleUr || c.titleEn)) + '</span>' +
                        '<span class="ae-badge ae-badge-gold">' + AE.esc(c.category || 'general') + '</span>' +
                      '</div>' +
                      '<div class="ae-admin-user-meta">' +
                        '<div><bdi dir="ltr">' + AE.esc(c.url) + '</bdi></div>' +
                        (c.descEn || c.descUr ? '<div>' + AE.esc(AE.t(c.descEn || '', c.descUr || c.descEn || '')) + '</div>' : '') +
                      '</div>' +
                    '</div></div>' +
                    '<div class="ae-admin-user-actions">' +
                      '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-svc-up="' + i + '"' + (i === 0 || sv.saving ? ' disabled' : '') + '>' + AE.esc(AE.t('Up', 'اوپر')) + '</button>' +
                      '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-svc-down="' + i + '"' + (i >= sv.items.length - 1 || sv.saving ? ' disabled' : '') + '>' + AE.esc(AE.t('Down', 'نیچے')) + '</button>' +
                      '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-svc-edit="' + i + '">' + ico('edit', 14) + '<span>' + AE.esc(AE.t('Edit', 'ترمیم')) + '</span></button>' +
                      '<button type="button" class="ae-btn ae-btn-danger-outline ae-btn-sm" data-svc-del="' + i + '"' + (sv.saving ? ' disabled' : '') + '>' + ico('trash', 14) + '<span>' + AE.esc(AE.t('Delete', 'حذف')) + '</span></button>' +
                    '</div>' +
                  '</article>'
                );
              }).join('') + '</div>');

      bodyHtml =
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">' +
          '<div class="ae-muted" style="font-size:0.86rem;">' + AE.esc(AE.t('Manage the official links displayed on the Our Services page.', 'ہماری خدمات کے صفحے پر ظاہر ہونے والے آفیشل لنکس کا انتظام کریں۔')) + '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-svc-refresh"' + (sv.loading ? ' disabled' : '') + '>' + ico('refresh', 15) + '<span>' + AE.esc(AE.t('Refresh', 'تازہ کریں')) + '</span></button>' +
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-svc-add">' + ico('plus', 15) + '<span>' + AE.esc(AE.t('Add Service Link', 'نیا سروس لنک')) + '</span></button>' +
          '</div>' +
        '</div>' +
        (sv.error ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(sv.error) + '</div>' : '') +
        (sv.success ? '<div class="ae-auth-alert is-success" style="margin-bottom:12px;">' + AE.esc(sv.success) + '</div>' : '') +
        cardsHtml;
    } else if (canMsg) {
      bodyHtml =
        '<div style="margin-bottom:12px;" class="ae-muted">' + AE.esc(AE.t("Deliver direct or broadcast notices directly to members' My Message Inbox.", 'اراکین کے میسج ان باکس میں براہِ راست یا اجتماعی پیغامات بھیجیں۔')) + '</div>' +
        (sv.msgError ? '<div class="ae-auth-alert is-danger" style="margin-bottom:12px;">' + AE.esc(sv.msgError) + '</div>' : '') +
        (sv.msgSuccess ? '<div class="ae-auth-alert is-success" style="margin-bottom:12px;">' + AE.esc(sv.msgSuccess) + '</div>' : '') +
        '<form id="ae-msg-send-form" novalidate style="display:flex;flex-direction:column;gap:12px;">' +
          '<div class="ae-form-grid">' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-msg-mode">' + AE.esc(AE.t('Audience', 'وصول کنندہ')) + '</label>' +
              '<select id="ae-msg-mode" class="ae-select">' +
                '<option value="broadcast"' + (sv.msgTargetMode !== 'direct' ? ' selected' : '') + '>' + AE.esc(AE.t('Broadcast to All Members', 'تمام اراکین کو اجتماعی پیغام')) + '</option>' +
                '<option value="direct"' + (sv.msgTargetMode === 'direct' ? ' selected' : '') + '>' + AE.esc(AE.t('Direct to Specific Member (User ID)', 'مخصوص رکن کو پیغام')) + '</option>' +
              '</select>' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-msg-cat">' + AE.esc(AE.t('Category', 'زمرہ')) + '</label>' +
              '<select id="ae-msg-cat" class="ae-select">' +
                '<option value="admin"' + (sv.msgCategory === 'admin' ? ' selected' : '') + '>' + AE.esc(AE.t('Admin Notice', 'انتظامی اطلاع')) + '</option>' +
                '<option value="hazrath"' + (sv.msgCategory === 'hazrath' ? ' selected' : '') + '>' + AE.esc(AE.t('Hazrath DB Guidance', 'حضرت دامت برکاتہم کا پیغام')) + '</option>' +
                '<option value="rabta"' + (sv.msgCategory === 'rabta' ? ' selected' : '') + '>' + AE.esc(AE.t('Rabta / Mulaakhat Update', 'ربط و ملاقات اطلاع')) + '</option>' +
                '<option value="general"' + (sv.msgCategory === 'general' ? ' selected' : '') + '>' + AE.esc(AE.t('General', 'عمومی')) + '</option>' +
                '<option value="system"' + (sv.msgCategory === 'system' ? ' selected' : '') + '>' + AE.esc(AE.t('System', 'سسٹم')) + '</option>' +
              '</select>' +
            '</div>' +
            '<div class="ae-form-field is-full" id="ae-msg-uid-wrap"' + (sv.msgTargetMode === 'direct' ? '' : ' hidden') + '>' +
              '<label class="ae-form-label" for="ae-msg-uid">' + AE.esc(AE.t('Recipient User ID', 'رکن کی یوزر آئی ڈی')) + ' *</label>' +
              '<input id="ae-msg-uid" dir="ltr" class="ae-input" maxlength="128" value="' + AE.esc(sv.msgUserId || '') + '" placeholder="usr_...">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-msg-sender-en">' + AE.esc(AE.t('Sender Name (EN)', 'بھیجنے والے کا نام (انگریزی)')) + '</label>' +
              '<input id="ae-msg-sender-en" class="ae-input" maxlength="90" value="' + AE.esc(sv.msgSenderEn || 'Khanqah Admin') + '">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-msg-sender-ur">' + AE.esc(AE.t('Sender Name (UR)', 'بھیجنے والے کا نام (اردو)')) + '</label>' +
              '<input id="ae-msg-sender-ur" class="ae-input ae-ur" dir="rtl" maxlength="110" value="' + AE.esc(sv.msgSenderUr || 'انتظامیہ خانقاہ') + '">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-msg-title-en">' + AE.esc(AE.t('Message Title (EN)', 'پیغام کا عنوان (انگریزی)')) + ' *</label>' +
              '<input id="ae-msg-title-en" class="ae-input" maxlength="180" value="' + AE.esc(sv.msgTitleEn || '') + '">' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-msg-title-ur">' + AE.esc(AE.t('Message Title (UR)', 'پیغام کا عنوان (اردو)')) + '</label>' +
              '<input id="ae-msg-title-ur" class="ae-input ae-ur" dir="rtl" maxlength="220" value="' + AE.esc(sv.msgTitleUr || '') + '">' +
            '</div>' +
            '<div class="ae-form-field is-full">' +
              '<label class="ae-form-label" for="ae-msg-body-en">' + AE.esc(AE.t('Message Body (EN)', 'پیغام کا متن (انگریزی)')) + ' *</label>' +
              '<textarea id="ae-msg-body-en" rows="3" maxlength="2800">' + AE.esc(sv.msgBodyEn || '') + '</textarea>' +
            '</div>' +
            '<div class="ae-form-field is-full">' +
              '<label class="ae-form-label" for="ae-msg-body-ur">' + AE.esc(AE.t('Message Body (UR)', 'پیغام کا متن (اردو)')) + '</label>' +
              '<textarea id="ae-msg-body-ur" class="ae-ur" dir="rtl" rows="3" maxlength="3200">' + AE.esc(sv.msgBodyUr || '') + '</textarea>' +
            '</div>' +
            '<div class="ae-form-field">' +
              '<label class="ae-form-label" for="ae-msg-ttl">' + AE.esc(AE.t('Auto-Expire After Days (Optional)', 'خودکار اختتام (دن، اختیاری)')) + '</label>' +
              '<input id="ae-msg-ttl" type="number" dir="ltr" min="0" max="365" class="ae-input" placeholder="0 = never" value="' + AE.esc(sv.msgTtlDays || '') + '">' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;justify-content:flex-end;">' +
            '<button type="submit" class="ae-btn ae-btn-emerald" id="ae-msg-send-btn"' + (sv.msgSending ? ' disabled' : '') + '>' +
              ico('send', 16) + '<span>' + AE.esc(sv.msgSending ? AE.t('Sending...', 'بھیجا جا رہا ہے...') : AE.t('Send to Inbox', 'ان باکس میں ارسال کریں')) + '</span>' +
            '</button>' +
          '</div>' +
        '</form>' +
        (sv.sentHistory.length
          ? '<div style="margin-top:16px;"><h4 style="margin:0 0 8px;">' + AE.esc(AE.t('Sent This Session', 'اس سیشن میں بھیجے گئے پیغامات')) + '</h4><div class="ae-audit-list">' +
              sv.sentHistory.map(function (m) {
                return '<div class="ae-audit-row"><div class="ae-audit-main"><div class="ae-admin-badges"><span class="ae-badge ae-badge-emerald">' + AE.esc(m.isBroadcast ? AE.t('Broadcast', 'اجتماعی') : AE.t('Direct', 'ذاتی')) + '</span><span class="ae-badge ae-badge-gold">' + AE.esc(m.category) + '</span><strong>' + AE.esc(m.titleEn) + '</strong></div></div><div class="ae-audit-time"><bdi dir="ltr">' + AE.esc(formatDateTime(m.createdAt)) + '</bdi></div></div>';
              }).join('') +
            '</div></div>'
          : '');
    }

    return (
      '<div class="ae-admin-panel">' +
        '<div class="ae-admin-panel-head">' +
          '<h3 class="ae-admin-panel-title">' + ico('services', 18) + '<span>' + AE.esc(AE.t('Services & Message Inbox', 'ہماری خدمات اور میسج ان باکس')) + '</span></h3>' +
        '</div>' +
        subTabsHtml +
        bodyHtml +
      '</div>'
    );
  }

  function bindServicesTabEvents(body) {
    body.querySelectorAll('[data-svc-sub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.services.subTab = btn.getAttribute('data-svc-sub');
        renderActiveTabBody();
      });
    });
    var ref = body.querySelector('#ae-svc-refresh');
    if (ref) ref.addEventListener('click', function () { loadServicesTab(true); });
    var addBtn = body.querySelector('#ae-svc-add');
    if (addBtn) addBtn.addEventListener('click', function () { openServiceLinkEditorSheet(-1); });
    body.querySelectorAll('[data-svc-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () { openServiceLinkEditorSheet(parseInt(btn.getAttribute('data-svc-edit'), 10)); });
    });
    body.querySelectorAll('[data-svc-up]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = parseInt(btn.getAttribute('data-svc-up'), 10);
        if (i > 0 && i < state.services.items.length) {
          var tmp = state.services.items[i - 1];
          state.services.items[i - 1] = state.services.items[i];
          state.services.items[i] = tmp;
          saveServicesList();
        }
      });
    });
    body.querySelectorAll('[data-svc-down]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = parseInt(btn.getAttribute('data-svc-down'), 10);
        if (i >= 0 && i < state.services.items.length - 1) {
          var tmp = state.services.items[i + 1];
          state.services.items[i + 1] = state.services.items[i];
          state.services.items[i] = tmp;
          saveServicesList();
        }
      });
    });
    body.querySelectorAll('[data-svc-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = parseInt(btn.getAttribute('data-svc-del'), 10);
        if (i >= 0 && i < state.services.items.length) {
          state.services.items.splice(i, 1);
          saveServicesList();
        }
      });
    });

    var modeSel = body.querySelector('#ae-msg-mode');
    var uidWrap = body.querySelector('#ae-msg-uid-wrap');
    if (modeSel) {
      modeSel.addEventListener('change', function () {
        state.services.msgTargetMode = modeSel.value;
        if (uidWrap) uidWrap.hidden = modeSel.value !== 'direct';
      });
    }
    var form = body.querySelector('#ae-msg-send-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var sv = state.services;
        if (sv.msgSending) return;
        var v = function (id) { var el = body.querySelector('#' + id); return el ? String(el.value || '').trim() : ''; };
        sv.msgTargetMode = v('ae-msg-mode') || 'broadcast';
        sv.msgCategory = v('ae-msg-cat') || 'admin';
        sv.msgUserId = v('ae-msg-uid');
        sv.msgSenderEn = v('ae-msg-sender-en') || 'Khanqah Admin';
        sv.msgSenderUr = v('ae-msg-sender-ur') || 'انتظامیہ خانقاہ';
        sv.msgTitleEn = v('ae-msg-title-en');
        sv.msgTitleUr = v('ae-msg-title-ur');
        sv.msgBodyEn = v('ae-msg-body-en');
        sv.msgBodyUr = v('ae-msg-body-ur');
        sv.msgTtlDays = v('ae-msg-ttl');
        sv.msgError = '';
        sv.msgSuccess = '';

        if (!sv.msgTitleEn && !sv.msgTitleUr) {
          sv.msgError = AE.t('Please enter a message title.', 'براہِ کرم پیغام کا عنوان درج کریں۔');
          renderActiveTabBody();
          return;
        }
        if (!sv.msgBodyEn && !sv.msgBodyUr) {
          sv.msgError = AE.t('Please enter the message body.', 'براہِ کرم پیغام کا متن درج کریں۔');
          renderActiveTabBody();
          return;
        }
        if (sv.msgTargetMode === 'direct' && !sv.msgUserId) {
          sv.msgError = AE.t('Please enter a Recipient User ID for direct messages.', 'ذاتی پیغام کے لیے رکن کی یوزر آئی ڈی درج کریں۔');
          renderActiveTabBody();
          return;
        }

        var payload = {
          category: sv.msgCategory,
          senderEn: sv.msgSenderEn,
          senderUr: sv.msgSenderUr,
          titleEn: sv.msgTitleEn || sv.msgTitleUr,
          titleUr: sv.msgTitleUr,
          bodyEn: sv.msgBodyEn || sv.msgBodyUr,
          bodyUr: sv.msgBodyUr,
          userId: sv.msgTargetMode === 'direct' ? sv.msgUserId : null
        };
        if (sv.msgTtlDays !== '') {
          var ttl = parseInt(sv.msgTtlDays, 10);
          if (isFinite(ttl) && ttl > 0) payload.ttlDays = ttl;
        }

        sv.msgSending = true;
        renderActiveTabBody();
        apiCall('/api/messages', { method: 'POST', body: payload }).then(function (res) {
          sv.msgSending = false;
          if (!res.ok || !res.data || res.data.ok === false) {
            sv.msgError = extractError(res, 'Could not send message.', 'پیغام ارسال نہیں ہو سکا۔');
            renderActiveTabBody();
            return;
          }
          sv.msgTitleEn = '';
          sv.msgTitleUr = '';
          sv.msgBodyEn = '';
          sv.msgBodyUr = '';
          sv.msgSuccess = payload.userId
            ? AE.t('Direct message sent to member inbox.', 'رکن کے ان باکس میں پیغام ارسال ہو گیا۔')
            : AE.t('Broadcast message sent to all members.', 'تمام اراکین کو اجتماعی پیغام ارسال ہو گیا۔');
          if (res.data.message) sv.sentHistory.unshift(res.data.message);
          AE.toast(sv.msgSuccess);
          renderActiveTabBody();
        });
      });
    }
  }

  // =========================================================================
  // 12. TAB SWITCHING & BODY BINDING
  // =========================================================================
  function triggerActiveTabLoad(force) {
    if (state.activeTab === 'features') {
      if (force && global.AEAdminFeatures && typeof global.AEAdminFeatures.refresh === 'function') {
        global.AEAdminFeatures.refresh();
      }
    } else if (state.activeTab === 'dashboard') {
      if (force || !state.dashboard.loaded) loadDashboard(force);
    } else if (state.activeTab === 'queue') {
      if (force || !state.queue.loaded) loadQueueManager(force);
    } else if (state.activeTab === 'spoc') {
      if (force || !state.spoc.loaded) loadSpocRoster(force);
    } else if (state.activeTab === 'directory') {
      if (force || (!state.directory.loadedShaikhs && !state.directory.loadedMajalis)) loadDirectory(force);
    } else if (state.activeTab === 'khidmat') {
      if (force || !state.khidmat.loaded) loadKhidmatSubmissions(force);
    } else if (state.activeTab === 'services') {
      if (force || !state.services.loaded) loadServicesTab(force);
    } else if (state.activeTab === 'books') {
      if (force && global.AEAdminBooks && typeof global.AEAdminBooks.refresh === 'function') {
        global.AEAdminBooks.refresh();
      }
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
    var restoreFocusId = '';
    var selStart = 0;
    var selEnd = 0;
    var focusableSearchIds = { 'ae-admin-user-q': true, 'ae-spoc-q': true, 'ae-spoc-city': true, 'ae-dir-q': true, 'ae-khidmat-q': true };
    if (document.activeElement && document.activeElement.id && focusableSearchIds[document.activeElement.id]) {
      restoreFocusId = document.activeElement.id;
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

    if (state.activeTab === 'features') {
      if (global.AEAdminFeatures && typeof global.AEAdminFeatures.mount === 'function') {
        global.AEAdminFeatures.mount(body);
      } else {
        body.innerHTML = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading Feature Manager...', 'ایپ سہولیات لوڈ ہو رہی ہیں...')) + '</div>';
      }
      return;
    } else if (state.activeTab === 'dashboard') {
      body.innerHTML = renderDashboardTabHtml();
    } else if (state.activeTab === 'queue') {
      body.innerHTML = renderQueueTabHtml();
    } else if (state.activeTab === 'spoc') {
      body.innerHTML = renderSpocTabHtml();
    } else if (state.activeTab === 'directory') {
      body.innerHTML = renderDirectoryTabHtml();
    } else if (state.activeTab === 'khidmat') {
      body.innerHTML = renderKhidmatTabHtml();
    } else if (state.activeTab === 'services') {
      body.innerHTML = renderServicesTabHtml();
    } else if (state.activeTab === 'books') {
      if (global.AEAdminBooks && typeof global.AEAdminBooks.mount === 'function') {
        global.AEAdminBooks.mount(body);
      } else {
        body.innerHTML = '<div class="ae-admin-empty">' + AE.esc(AE.t('Loading Books Manager...', 'کتب منتظم لوڈ ہو رہا ہے...')) + '</div>';
      }
      return;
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

    if (restoreFocusId) {
      var nextSearch = body.querySelector('#' + restoreFocusId);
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
    } else if (state.activeTab === 'queue') {
      bindQueueTabEvents(body);
    } else if (state.activeTab === 'spoc') {
      bindSpocTabEvents(body);
    } else if (state.activeTab === 'directory') {
      bindDirectoryTabEvents(body);
    } else if (state.activeTab === 'khidmat') {
      bindKhidmatTabEvents(body);
    } else if (state.activeTab === 'services') {
      bindServicesTabEvents(body);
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
      title: AE.t('Admin Console', 'ایڈمن کنسول'),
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
    } else if ((!state.activeTab || state.activeTab === 'dashboard') && isSuperAdmin() && isTabPermitted('features') && !paramTab) {
      state.activeTab = 'features';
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
    if (spocSearchDebounce) {
      clearTimeout(spocSearchDebounce);
      spocSearchDebounce = null;
    }
    if (dirSearchDebounce) {
      clearTimeout(dirSearchDebounce);
      dirSearchDebounce = null;
    }
    if (khidmatSearchDebounce) {
      clearTimeout(khidmatSearchDebounce);
      khidmatSearchDebounce = null;
    }
    state.dashboard.loaded = false;
    state.dashboard.loading = false;
    state.dashboard.stats = null;
    state.dashboard.recentAudit = [];
    state.dashboard.actor = null;
    state.dashboard.onboardingPolicy = null;
    state.queue.loaded = false;
    state.queue.loading = false;
    state.queue.busy = false;
    state.queue.sessions = [];
    state.queue.selectedSessionId = '';
    state.queue.activeSession = null;
    state.queue.queue = [];
    state.queue.counts = null;
    state.spoc.loaded = false;
    state.spoc.loading = false;
    state.spoc.session = null;
    state.spoc.queue = [];
    state.spoc.saaliks = [];
    state.directory.loading = false;
    state.directory.loadedShaikhs = false;
    state.directory.loadedMajalis = false;
    state.directory.shaikhs = [];
    state.directory.majalis = [];
    state.khidmat.loaded = false;
    state.khidmat.loading = false;
    state.khidmat.busyId = '';
    state.khidmat.items = [];
    state.services.loaded = false;
    state.services.loading = false;
    state.services.saving = false;
    state.services.items = [];
    state.services.sentHistory = [];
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
    if (global.AEAdminFeatures && typeof global.AEAdminFeatures.reset === 'function') {
      global.AEAdminFeatures.reset();
    }
    if (global.AEAdminBooks && typeof global.AEAdminBooks.reset === 'function') {
      global.AEAdminBooks.reset();
    }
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
