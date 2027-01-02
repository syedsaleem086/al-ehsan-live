/*!
 * Al-Ehsan - Centralized Multi-Level (L1/L2/L3) Frontend Feature Control & Schedule Engine
 * Exposes window.AEFeatures and attaches AE.Features
 * Zero-build Vanilla JS IIFE, offline-first, timezone-accurate scheduling.
 */
(function (global) {
  'use strict';

  var CACHE_KEY = 'ae_features_cache_v2';
  var SCHEMA_VERSION = 4;
  var DEFAULT_TZ = 'Asia/Kolkata';

  var DEPRECATED_FEATURE_IDS = {
    home_daily_whisper: true,
    home_progress_strip: true,
    prog_pill_mamulat: true,
    prog_pill_tasbeeh: true,
    prog_pill_goal: true,
    awrad_ikhlas: true,
    tilawat_surahs: true,
    tilawat_surah_36: true,
    tilawat_surah_67: true,
    tilawat_surah_56: true,
    tilawat_surah_18: true,
    tilawat_surah_55: true,
    tilawat_surah_73: true,
    wuquf_60s_timer: true,
    adaab_duas: true,
    adaab_dua_taawwuz: true,
    adaab_dua_tasmiyah: true,
    adaab_dua_before_tilawah: true,
    adaab_dua_after_tilawah: true,
    adaab_dua_kaffarah: true
  };

  var TIMEZONES = [
    { value: 'Asia/Kolkata', labelEn: 'India (IST)', labelUr: 'بھارت (IST)' },
    { value: 'Asia/Karachi', labelEn: 'Pakistan (PKT)', labelUr: 'پاکستان (PKT)' },
    { value: 'Asia/Riyadh', labelEn: 'Saudi Arabia (AST)', labelUr: 'سعودی عرب (AST)' },
    { value: 'Asia/Dubai', labelEn: 'UAE (GST)', labelUr: 'متحدہ عرب امارات (GST)' },
    { value: 'Asia/Dhaka', labelEn: 'Bangladesh (BST)', labelUr: 'بنگلہ دیش (BST)' },
    { value: 'Europe/London', labelEn: 'United Kingdom (London)', labelUr: 'برطانیہ (لندن)' },
    { value: 'America/New_York', labelEn: 'US Eastern (New York)', labelUr: 'امریکہ مشرقی' },
    { value: 'America/Chicago', labelEn: 'US Central (Chicago)', labelUr: 'امریکہ وسطی' },
    { value: 'Australia/Sydney', labelEn: 'Australia (Sydney)', labelUr: 'آسٹریلیا (سڈنی)' },
    { value: 'local', labelEn: "Member's Own Device Time", labelUr: 'صارف کے اپنے موبائل کا وقت' }
  ];

  var GROUPS = [
    { id: 'sections', labelEn: 'Main Sections', labelUr: 'مرکزی حصے', descEn: 'Home screen tiles, sidebar menu, and main app areas', descUr: 'ہوم اسکرین کارڈز، سائیڈ مینو اور بنیادی حصے', icon: 'grid_view' },
    { id: 'home_widgets', labelEn: 'Home Widgets', labelUr: 'ہوم اسکرین حصے', descEn: 'Prayer bar, banners, reminders, status panels, and side cards on Home', descUr: 'اوقاتِ نماز بار، بینرز، یاددہانیاں، معمولات پینل اور شارٹ کٹس', icon: 'dashboard' },
    { id: 'tools', labelEn: 'Menu & Tools', labelUr: 'مینو اور سہولیات', descEn: 'Top bar icons, drawer items, Our Services, Diary, search, help, and welcome screen', descUr: 'اوپری بار، مینو، ہماری خدمات، ذاتی ڈائری، تلاش، مدد اور خوش آمدید اسکرین', icon: 'tune' },
    { id: 'subfeatures', labelEn: 'Inside Modules', labelUr: 'اندرونی حصے', descEn: 'All inner tiles, tabs, and screen controls inside every section', descUr: 'ہر حصے کے اندرونی کارڈز، ٹیبز اور اختیارات', icon: 'layers' }
  ];

  var SUBGROUPS = [
    { id: 'quran', labelEn: 'Quran', labelUr: 'قرآنِ کریم' },
    { id: 'salat', labelEn: 'Salat & Saum', labelUr: 'نماز و روزہ' },
    { id: 'zikr', labelEn: 'Zikr & Wazaif', labelUr: 'ذکر و وظائف' },
    { id: 'duas', labelEn: 'Masnoon Duas', labelUr: 'مسنون دعائیں' },
    { id: 'masaail', labelEn: 'Masaail (Hanafi)', labelUr: 'مسائل (حنفی)' },
    { id: 'mamulat', labelEn: "5 Naqshbandi Ma'mulat", labelUr: '۵ نقشبندی معمولات' },
    { id: 'majlis_shaik', labelEn: 'Majlis / Shaik Near Me', labelUr: 'مجلس اور شیخِ قریب' },
    { id: 'hundi', labelEn: 'Digital Hundi & Zakaat', labelUr: 'ڈیجیٹل ہنڈی و زکوٰۃ' },
    { id: 'bayanaat', labelEn: 'Bayanaat', labelUr: 'بیانات' },
    { id: 'announcements', labelEn: 'Announcements', labelUr: 'اعلانات' },
    { id: 'books', labelEn: 'Books', labelUr: 'کتبِ حضرت' }
  ];

  function f(id, group, order, titleEn, titleUr, subEn, subUr, extra) {
    var x = extra || {};
    return {
      id: id,
      group: group,
      parent: x.parent || '',
      order: order,
      titleEn: titleEn,
      titleUr: titleUr,
      subEn: subEn,
      subUr: subUr,
      icon: x.icon || 'widgets',
      pillar: x.pillar || '',
      defaultVisible: x.defaultVisible !== false,
      phase: Number(x.phase) || 1,
      routes: Array.isArray(x.routes) ? x.routes : []
    };
  }

  function l3(id, parent, order, titleEn, titleUr, subEn, subUr, icon, pillar, extra) {
    var x = Object.assign({}, extra || {}, { parent: parent, icon: icon, pillar: pillar });
    return f(id, 'screen_options', order, titleEn, titleUr, subEn, subUr, x);
  }

  var CATALOG = [
    // LEVEL 1A: Main Sections (10 - Slide 9 Canonical Order)
    f('quran', 'sections', 1, 'Quran', 'قرآنِ کریم', 'Mushaf, Tafsir & Noorani Qaidah', 'مصحف، تفسیر اور نورانی قاعدہ', {
      icon: 'menu_book', pillar: 'quran',
      routes: ['quran', 'quran-surahs', 'quran-paras', 'quran-mushaf', 'quran-reader', 'quran-bookmarks', 'quran-tafsir', 'quran-qaida']
    }),
    f('salat', 'sections', 2, 'Salat & Saum', 'نماز و روزہ', 'Timings, Qibla & Qaza', 'اوقات، قبلہ اور قضا', {
      icon: 'schedule', pillar: 'salat',
      routes: ['salat', 'salat-timings', 'salat-inflight', 'salat-qibla', 'salat-masjid', 'salat-hijri', 'salat-qaza']
    }),
    f('zikr', 'sections', 3, 'Zikr & Wazaif', 'ذکر و وظائف', 'Tasbeeh, Azkar & Wird', 'تسبیح، اذکار اور وظائف', {
      icon: 'brightness_7', pillar: 'zikr',
      routes: ['zikr', 'zikr-tasbeeh', 'zikr-adaab', 'zikr-morning', 'zikr-evening', 'zikr-quranic', 'zikr-misc']
    }),
    f('duas', 'sections', 4, 'Masnoon Duas', 'مسنون دعائیں', 'Daily Routine & Protection', 'روزمرہ اور حفاظت', {
      icon: 'volunteer_activism', pillar: 'duas',
      routes: ['duas', 'duas-cat']
    }),
    f('masaail', 'sections', 5, 'Masaail (Hanafi)', 'مسائل (حنفی)', 'Hanafi Fiqh', 'حنفی فقہ', {
      icon: 'balance', pillar: 'masaail',
      routes: ['masaail', 'masaail-cat']
    }),
    f('mamulat', 'sections', 6, "5 Naqshbandi Ma'mulat", '۵ نقشبندی معمولات', "Naqshbandi Ma'mulat & Asbaq", 'نقشبندی معمولات و اسباق', {
      icon: 'spa', pillar: 'mamulat',
      routes: ['mamulat', 'mamulat-muraqaba', 'mamulat-tasbiyat', 'mamulat-tilawat', 'mamulat-wuquf', 'mamulat-rabt', 'mamulat-card', 'mamulat-report', 'mamulat-asbaq-pdf']
    }),
    f('majlis_shaik', 'sections', 7, 'Majlis / Shaik Near Me', 'مجلس اور شیخِ قریب', 'Majalis, FAQs & Khidmat', 'مجالس، سوالات اور خدمت', {
      icon: 'groups', pillar: 'majlis_shaik',
      routes: ['majlis-near-me', 'majlis-shaik', 'majlis-finder', 'sulooq-faqs', 'sulooq-ask', 'majlis-khidmat']
    }),
    f('hundi', 'sections', 8, 'Digital Hundi & Zakaat', 'ڈیجیٹل ہنڈی و زکوٰۃ', 'Daily Sadaqa & Zakat Calculator', 'روزانہ صدقہ اور زکوٰۃ کیلکولیٹر', {
      icon: 'savings', pillar: 'hundi',
      routes: ['hundi', 'hundi-zakaat']
    }),
    f('bayanaat', 'sections', 9, 'Bayanaat', 'بیانات', 'YouTube Channel of Hazrath DB & Reminders', 'حضرت دامت برکاتہم کا یوٹیوب چینل و نصیحتیں', {
      icon: 'podcasts', pillar: 'bayanaat',
      routes: ['bayanaat', 'bayanaat-watch', 'bayanaat-shorts']
    }),
    f('announcements', 'sections', 10, 'Announcements', 'اعلانات', 'Majalis, Khanqah & Important', 'مجالس، خانقاہ اور اہم اعلانات', {
      icon: 'campaign', pillar: 'announcements',
      routes: ['announcements']
    }),
    f('books', 'sections', 11, 'Books', 'کتبِ حضرت', 'Hazrath Peer Zulfiqar DB', 'حضرت پیر ذوالفقار دامت برکاتہم', {
      icon: 'auto_stories', pillar: 'books',
      routes: ['books', 'books-reader']
    }),

    // LEVEL 1B: Home Widgets (9)
    f('home_namaz_widget', 'home_widgets', 1, 'Prayer Times Bar', 'اوقاتِ نماز بار', 'Live countdown and five daily prayer timings', 'اگلی نماز کا وقت اور پانچ نمازوں کا جدول', { icon: 'schedule', pillar: 'salat' }),
    f('home_hundi_banner', 'home_widgets', 2, 'Morning Sadaqa Reminder', 'صبح کے صدقے کی یاددہانی', 'Daily morning Sadaqa reminder banner', 'صبح روزانہ صدقہ ڈالنے کی یاددہانی', { icon: 'wb_sunny', pillar: 'hundi' }),
    f('home_ayah_crest', 'home_widgets', 3, 'Quranic Ayah Banner', 'قرآنی آیت بینر', 'Featured Quranic verse banner at top of Home', 'ہوم اسکرین پر نمایاں قرآنی آیت', { icon: 'auto_stories', pillar: 'quran' }),
    f('home_view_toggle', 'home_widgets', 4, 'Folder / List View Switcher', 'فولڈر / فہرست ویو سوئچر', 'Switch Home layout between 5x2 Folder tiles and List view', 'ہوم اسکرین کو فولڈر یا فہرست انداز میں دیکھیں', { icon: 'view_module', pillar: 'quran' }),
    f('home_reminder_panel', 'home_widgets', 5, 'Smart Reminder Panel', 'ذہین یاددہانی پینل', 'Contextual reminders for Wuquf, Nafl Salat, Sadaqa & Azkar', 'وقوفِ قلبی، نوافل، صدقہ اور اذکار کی یاددہانیاں', { icon: 'notifications', pillar: 'mamulat' }),
    f('home_mamulat_status_panel', 'home_widgets', 6, 'Mamulaat Status Panel', 'معمولات اسٹیٹس پینل', 'At-a-glance status for Muraqaba, Tasbihat, Tilawat, Azkar & Rabta', 'مراقبہ، تسبیحات، تلاوت، اذکار اور ربط کا خلاصہ', { icon: 'insights', pillar: 'mamulat' }),
    f('home_resume_card', 'home_widgets', 7, 'Continue Reading Card', 'تلاوت جاری رکھیں کارڈ', 'Quick button to reopen your last Surah', 'آخری سورت دوبارہ کھولنے کا بٹن', { icon: 'play_circle', pillar: 'quran' }),
    f('home_quick_access', 'home_widgets', 8, 'Quick Access Shortcuts', 'فوری رسائی بٹن', 'Muraqabah, Hundi, My Report, Inbox & Quick Wheel', 'مراقبہ، ہنڈی، رپورٹ، ان باکس اور فوری وہیل', { icon: 'bolt', pillar: 'zikr' }),
    f('home_footer_help', 'home_widgets', 9, 'Home Help Link', 'ہوم مدد لنک', 'Help button shown at the bottom of Home', 'ہوم اسکرین کے نیچے مدد کا لنک', { icon: 'help', pillar: 'masaail' }),

    // LEVEL 1C: Menu, Top Bar & Support Tools (9)
    f('qaida', 'tools', 1, 'Noorani Qaida', 'نورانی قاعدہ', 'Complete Hardoi Qaida in sidebar and menu', 'سائیڈبار اور مینو میں مکمل نورانی قاعدہ', { icon: 'school', pillar: 'quran', routes: ['quran-qaida'] }),
    f('inbox', 'tools', 2, 'Inbox & Receipts', 'ان باکس و رسیدیں', 'Top bar mail button, messages, and receipts', 'اوپری بار، پیغامات اور ڈیجیٹل رسیدیں', { icon: 'mail', pillar: 'announcements', routes: ['inbox'] }),
    f('search', 'tools', 3, 'App Search', 'ایپ تلاش', 'Top bar search icon and full app search', 'اوپری بار اور مکمل ایپ تلاش', { icon: 'search', pillar: 'quran', routes: ['search'] }),
    f('our_services', 'tools', 4, 'Our Services', 'ہماری خدمات', 'Official Jamia, Khanqah, YouTube & Islamic study links', 'جامعہ، خانقاہ، یوٹیوب اور دینی تعلیم کے لنکس', { icon: 'link', pillar: 'announcements', routes: ['our-services'] }),
    f('personal_diary', 'tools', 5, 'My Personal Diary', 'میری ذاتی ڈائری', 'Private PIN-locked spiritual journal, notes & backup', 'نجی پن لاک ڈائری، نوٹس اور بیک اپ', { icon: 'edit', pillar: 'mamulat', routes: ['personal-diary'] }),
    f('offline_manager', 'tools', 6, 'Offline Files', 'آف لائن مواد', 'Save Quran, audio, and books for offline use', 'قرآن، آڈیو اور کتب آف لائن محفوظ کریں', { icon: 'cloud_download', pillar: 'salat', routes: ['offline-manager'] }),
    f('help_center', 'tools', 7, 'Help Center', 'مدد مرکز', 'Top bar help button, app tour, and guides', 'اوپری بار مدد بٹن اور ایپ رہنمائی', { icon: 'help_center', pillar: 'masaail' }),
    f('issue_reporter', 'tools', 8, 'Report an Issue', 'غلطی بتائیں', 'Feedback and screenshot tool in menu', 'مینو میں شکایت اور تجویز بھیجنے کا ٹول', { icon: 'flag', pillar: 'bayanaat' }),
    f('welcome_splash', 'tools', 9, 'Welcome Salam Screen', 'خوش آمدید سلام اسکرین', 'Greeting screen shown when opening the app', 'ایپ کھلنے پر السلام علیکم اسکرین', { icon: 'waving_hand', pillar: 'hundi' }),

    // LEVEL 2: Inside Modules (across all 10 Main Sections)
    f('quran_surahs', 'subfeatures', 1, '114 Surahs', '۱۱۴ سورتیں', 'Search & browse', 'تلاش اور فہرست', { parent: 'quran', icon: 'format_list_numbered', pillar: 'quran', routes: ['quran-surahs'] }),
    f('quran_paras', 'subfeatures', 2, 'Paras & Juz', 'پارے اور منازل', '30 Paras · 7 Manzils', '۳۰ پارے · ۷ منازل', { parent: 'quran', icon: 'view_module', pillar: 'quran', routes: ['quran-paras'] }),
    f('quran_mushaf', 'subfeatures', 3, '15-Line Mushaf', '۱۵ سطری مصحف', 'Classic 15-Line', 'روایتی ۱۵ سطری', { parent: 'quran', icon: 'auto_stories', pillar: 'quran', routes: ['quran-mushaf'] }),
    f('quran_bookmarks', 'subfeatures', 4, 'Favorites & Bookmarks', 'پسندیدہ اور نشانیاں', 'Saved, Notes & Khatm', 'محفوظ آیات، نوٹس اور ختم', { parent: 'quran', icon: 'bookmarks', pillar: 'quran', routes: ['quran-bookmarks'] }),
    f('quran_tafsir', 'subfeatures', 5, 'Tafsir & Hifz', 'تفسیر اور حفظ', 'Tafsir & Memorization', 'تفسیر اور حفظ', { parent: 'quran', icon: 'school', pillar: 'quran', routes: ['quran-tafsir'] }),
    f('quran_qaida', 'subfeatures', 6, 'Noorani Qaidah', 'نورانی قاعدہ', '29 Guided Lessons', '۲۹ رہنمائی اسباق', { parent: 'quran', icon: 'menu_book', pillar: 'quran', routes: ['quran-qaida'] }),

    f('mamulat_muraqaba', 'subfeatures', 1, 'Muraqaba', 'مراقبہ', 'Silent Contemplation', 'خاموش حضوری و ذکرِ قلب', { parent: 'mamulat', icon: 'self_improvement', pillar: 'mamulat', routes: ['mamulat-muraqaba'] }),
    f('mamulat_tasbiyat', 'subfeatures', 2, 'Tasbihat', 'تسبیحات', 'Morning & Evening Zikr', 'صبح و شام کے اوراد و ذکر', { parent: 'mamulat', icon: 'spa', pillar: 'mamulat', routes: ['mamulat-tasbiyat'] }),
    f('mamulat_tilawat', 'subfeatures', 3, 'Tilawat', 'تلاوتِ قرآن', "Daily Qur'an Portion", 'روزانہ تلاوتِ قرآن', { parent: 'mamulat', icon: 'menu_book', pillar: 'mamulat', routes: ['mamulat-tilawat'] }),
    f('mamulat_wuquf', 'subfeatures', 4, 'Wuquf-e-Qalbi', 'وقوفِ قلبی', 'Heart Awareness', 'ہر لمحہ دل کی بیداری', { parent: 'mamulat', icon: 'favorite', pillar: 'mamulat', routes: ['mamulat-wuquf'] }),
    f('mamulat_rabt', 'subfeatures', 5, 'Rabt-e-Shaikh', 'ربطِ شیخ', 'Message & Mulaakhat', 'پیغام اور ملاقات', { parent: 'mamulat', icon: 'account_tree', pillar: 'mamulat', routes: ['mamulat-rabt'] }),
    f('mamulat_report', 'subfeatures', 6, 'My Report / Digital Parchi', 'میری رپورٹ / ڈیجیٹل پرچی', 'Private Report & Log', 'میری رپورٹ اور ڈیجیٹل پرچی', { parent: 'mamulat', icon: 'assignment', pillar: 'mamulat', routes: ['mamulat-report'] }),
    f('mamulat_card', 'subfeatures', 7, "Ma'mulat Card (PDF)", 'معمولات کارڈ (PDF)', 'Wazaif, Khatmaat & Shajra Tayyiba', 'وظائف، ختمات اور شجرۂ طیبہ', { parent: 'mamulat', icon: 'description', pillar: 'mamulat', routes: ['mamulat-card'] }),
    f('mamulat_35_asbaq_pdf', 'subfeatures', 8, '35 Asbaq Guide (PDF)', '۳۵ اسباق گائیڈ (PDF)', 'Complete Naqshbandi 35 Asbaq reference PDF', 'نقشبندی ۳۵ اسباق کا مکمل پی ڈی ایف', { parent: 'mamulat', icon: 'auto_stories', pillar: 'mamulat', routes: ['mamulat-asbaq-pdf'] }),

    f('zikr_tasbeeh', 'subfeatures', 1, 'Smart Tasbeeh', 'سمارٹ تسبیح', 'Digital Counter', 'ڈیجیٹل تسبیح کاؤنٹر', { parent: 'zikr', icon: 'touch_app', pillar: 'zikr', routes: ['zikr-tasbeeh'] }),
    f('zikr_adaab', 'subfeatures', 2, 'Adaab-e-Zikr & Dua', 'آدابِ ذکر و دعا', 'Etiquette & Virtues', 'ذکر، تلاوت اور دعا کے آداب', { parent: 'zikr', icon: 'auto_stories', pillar: 'zikr', routes: ['zikr-adaab'] }),
    f('zikr_morning', 'subfeatures', 3, 'Morning Azkar', 'صبح کے اذکار', 'After Fajr', 'بعد از فجر', { parent: 'zikr', icon: 'wb_sunny', pillar: 'zikr', routes: ['zikr-morning'] }),
    f('zikr_evening', 'subfeatures', 4, 'Evening Azkar', 'شام کے اذکار', 'Night Shield & Duas', 'شام و رات کا حصار', { parent: 'zikr', icon: 'bedtime', pillar: 'zikr', routes: ['zikr-evening'] }),
    f('zikr_quranic', 'subfeatures', 5, 'Quranic Wazaif', 'قرآنی وظائف', 'Manzil · Shifa · 40 Rabbanas', 'منزل · شفا · ۴۰ ربّنا', { parent: 'zikr', icon: 'verified', pillar: 'zikr', routes: ['zikr-quranic'] }),
    f('zikr_misc', 'subfeatures', 6, 'Extra Zikr/Wazaif', 'اضافی ذکر و وظائف', 'Hizb-ul-Bahr · 99 Names', 'حزب البحر · ۹۹ اسماء', { parent: 'zikr', icon: 'auto_awesome', pillar: 'zikr', routes: ['zikr-misc'] }),

    f('duas_daily', 'subfeatures', 1, 'Daily Routines', 'روزمرہ کی دعائیں', 'Waking, Eating, Sleep', 'جاگنا، کھانا، سونا', { parent: 'duas', icon: 'wb_sunny', pillar: 'duas' }),
    f('duas_worship', 'subfeatures', 2, 'Worship & Masjid', 'عبادت اور مسجد', 'Wudu, Adhan, Prayer', 'وضو، اذان، نماز، حج', { parent: 'duas', icon: 'mosque', pillar: 'duas' }),
    f('duas_travel', 'subfeatures', 3, 'Travel & Safar', 'سفر اور سواری', 'Journey, Flight & Return', 'سفر، پرواز اور واپسی', { parent: 'duas', icon: 'flight', pillar: 'duas' }),
    f('duas_social', 'subfeatures', 4, 'Social & Home', 'سماجی و مواقع', 'Sick, Nikah, Greetings', 'عیادت، نکاح، ملاقات', { parent: 'duas', icon: 'groups', pillar: 'duas' }),
    f('duas_protection', 'subfeatures', 5, 'Protection', 'حفاظت و پریشانی', 'Anxiety, Rain, Relief', 'پریشانی، بارش، حفاظت', { parent: 'duas', icon: 'shield', pillar: 'duas' }),
    f('duas_misc', 'subfeatures', 6, 'Extra Duas', 'اضافی دعائیں', 'Rabbana, Kalimas, Hajat', 'ربنا، کلمات، حاجات', { parent: 'duas', icon: 'auto_awesome', pillar: 'duas' }),

    f('salat_timings', 'subfeatures', 1, 'Prayer Timings', 'اوقاتِ نماز', 'Timetable & Alerts', 'جدول اور اوقات', { parent: 'salat', icon: 'schedule', pillar: 'salat', routes: ['salat-timings'] }),
    f('salat_inflight', 'subfeatures', 2, 'In-Flight Namaz', 'دورانِ پرواز', 'World Map & Cabin', 'عالمی نقشہ و پرواز', { parent: 'salat', icon: 'flight_takeoff', pillar: 'salat', routes: ['salat-inflight'] }),
    f('salat_qibla', 'subfeatures', 3, 'Qibla Compass', 'قبلہ کمپاس', 'Direction to Makkah', 'مکہ مکرمہ کی سمت', { parent: 'salat', icon: 'explore', pillar: 'salat', routes: ['salat-qibla'] }),
    f('salat_masjid', 'subfeatures', 4, 'Masjid Near Me', 'قریبی مساجد', 'Nearby & Iqamah', 'مساجد اور جماعت', { parent: 'salat', icon: 'mosque', pillar: 'salat', routes: ['salat-masjid'] }),
    f('salat_hijri', 'subfeatures', 5, 'Islamic Calendar', 'اسلامی کیلنڈر', 'Fasting & Events', 'روزے اور اسلامی دن', { parent: 'salat', icon: 'calendar_month', pillar: 'salat', routes: ['salat-hijri'] }),
    f('salat_qaza', 'subfeatures', 6, 'Qaza-e-Umri', 'قضائے عمری', 'Private Tracker', 'قضا نمازوں اور روزوں کا حساب', { parent: 'salat', icon: 'history', pillar: 'salat', routes: ['salat-qaza'] }),

    f('masaail_aqaaid', 'subfeatures', 1, 'Aqaaid', 'عقائد و ایمان', 'Beliefs & Foundations', 'توحید، رسالت و ایمان', { parent: 'masaail', icon: 'menu_book', pillar: 'masaail' }),
    f('masaail_taharat', 'subfeatures', 2, 'Taharat', 'طہارت و پاکی', 'Wudu, Ghusl & Purity', 'وضو، غسل اور تیمم', { parent: 'masaail', icon: 'water_drop', pillar: 'masaail' }),
    f('masaail_salat', 'subfeatures', 3, 'Salat', 'مسائلِ نماز', 'How to Pray & 51 Sunnahs', 'طریقۂ نماز اور ۵۱ سنتیں', { parent: 'masaail', icon: 'mosque', pillar: 'masaail' }),
    f('masaail_tijarat', 'subfeatures', 4, 'Tijarat & Mulazimat', 'تجارت و ملازمت', 'Halal Trade & Work', 'حلال روزی و معاملات', { parent: 'masaail', icon: 'balance', pillar: 'masaail' }),
    f('masaail_fasting', 'subfeatures', 5, 'Fasting', 'روزہ و اعتکاف', "Ramadan & I'tikaf", 'رمضان، قضا اور اعتکاف', { parent: 'masaail', icon: 'dark_mode', pillar: 'masaail' }),
    f('masaail_misc', 'subfeatures', 6, 'Other Masaail', 'دیگر مسائل', 'Zakat, Hajj & Nikah', 'زکوٰۃ، حج اور نکاح', { parent: 'masaail', icon: 'layers', pillar: 'masaail' }),

    f('bayanaat_home', 'subfeatures', 1, 'Home', 'ہوم', 'Featured bayan & channel shelves', 'تازہ ترین بیان اور سلسلے', { parent: 'bayanaat', icon: 'home', pillar: 'bayanaat' }),
    f('bayanaat_videos', 'subfeatures', 2, 'Videos', 'ویڈیوز', 'Full-length bayanaat feed', 'مکمل بیانات کی فہرست', { parent: 'bayanaat', icon: 'play_circle', pillar: 'bayanaat' }),
    f('bayanaat_shorts', 'subfeatures', 3, 'Shorts', 'مختصر کلپس', 'Short video clips & vertical reel', 'مختصر ویڈیو کلپس', { parent: 'bayanaat', icon: 'bolt', pillar: 'bayanaat', routes: ['bayanaat-shorts'] }),
    f('bayanaat_live', 'subfeatures', 4, 'Live', 'لائیو', 'Live Majalis & stream recordings', 'لائیو مجالس اور ریکارڈنگز', { parent: 'bayanaat', icon: 'podcasts', pillar: 'bayanaat' }),
    f('bayanaat_playlists', 'subfeatures', 5, 'Series', 'سلسلے', 'Curated playlists & series', 'منتخب بیانات کے سلسلے', { parent: 'bayanaat', icon: 'layers', pillar: 'bayanaat' }),
    f('bayanaat_library', 'subfeatures', 6, 'Library', 'محفوظ', 'Recent, Saved, Favorites & Play Next', 'حالیہ، محفوظ اور پسندیدہ فہرست', { parent: 'bayanaat', icon: 'bookmarks', pillar: 'bayanaat' }),

    f('announcements_cat_important', 'subfeatures', 1, 'Important Notices Filter', 'اہم اعلانات فلٹر', 'Priority & pinned important announcements tab', 'اہم اور فوری اعلانات کا ٹیب', { parent: 'announcements', icon: 'campaign', pillar: 'announcements' }),
    f('announcements_cat_majlis', 'subfeatures', 2, 'Majlis & Events Filter', 'مجالس و پروگرام فلٹر', 'Weekly majalis and gatherings tab', 'ہفتہ وار مجالس اور دینی پروگرام', { parent: 'announcements', icon: 'groups', pillar: 'announcements' }),
    f('announcements_cat_khankah', 'subfeatures', 3, 'Khanqah & Madrasa Filter', 'خانقاہ و مدرسہ فلٹر', 'Khanqah and Madrasa notices tab', 'خانقاہ اور مدرسہ کے اعلانات', { parent: 'announcements', icon: 'mosque', pillar: 'announcements' }),
    f('announcements_cat_safar', 'subfeatures', 4, 'Safar & Notice Filter', 'سفر و اطلاع فلٹر', 'Travel updates and notices tab', 'اسفار اور عمومی اطلاعات', { parent: 'announcements', icon: 'flight', pillar: 'announcements' }),
    f('announcements_contribute_bar', 'subfeatures', 5, 'Direct Contribute Bar', 'براہِ راست تعاون بار', 'Quick amounts & Pay Now inside cards', 'اعلان کارڈ میں فوری رقم اور ادائیگی', { parent: 'announcements', icon: 'savings', pillar: 'announcements' }),
    f('announcements_whatsapp_share', 'subfeatures', 6, 'Share on WhatsApp', 'واٹس ایپ شیئر', 'Share announcement via WhatsApp button', 'اعلان کو واٹس ایپ پر شیئر کریں', { parent: 'announcements', icon: 'forum', pillar: 'announcements' }),

    f('hundi_kpi_summary', 'subfeatures', 1, 'Summary KPI Strip', 'ہنڈی خلاصہ کارڈز', 'Balance, Today, Month & Sent totals', 'موجودہ رقم، آج، اس ماہ اور منتقل شدہ', { parent: 'hundi', icon: 'insights', pillar: 'hundi' }),
    f('hundi_jar', 'subfeatures', 2, 'Digital Hundi Jar', 'ڈیجیٹل ہنڈی مرتبان', 'Interactive jar & Send to Rahmat Group', 'انٹرایکٹو ہنڈی جار اور رحمت گروپ بٹن', { parent: 'hundi', icon: 'savings', pillar: 'hundi' }),
    f('hundi_currencies', 'subfeatures', 3, 'Currency Switcher', 'کرنسی منتخب کریں', 'Switch between INR, USD, and SAR', 'بھارتی روپیہ، ڈالر اور ریال کا انتخاب', { parent: 'hundi', icon: 'balance', pillar: 'hundi' }),
    f('hundi_occasions', 'subfeatures', 4, 'Sadaqa Occasion Chips', 'صدقہ کے ۹ مواقع', '9 quick Sadaqa intention chips', 'صدقہ کے ۹ مواقع کے بٹن', { parent: 'hundi', icon: 'volunteer_activism', pillar: 'hundi' }),
    f('hundi_morning_reminder', 'subfeatures', 5, 'Morning Sadaqa Reminder', 'صبح کے صدقے کی یاددہانی', 'Daily reminder switch and time picker', 'یاددہانی سوئچ اور وقت کا انتخاب', { parent: 'hundi', icon: 'wb_sunny', pillar: 'hundi' }),
    f('hundi_history_tabs', 'subfeatures', 6, 'In Hundi & Sent History', 'اندراجات اور بھیجی گئی تاریخ', 'Pending entries and past receipts tabs', 'موجودہ صدقات اور منتقل شدہ تاریخ', { parent: 'hundi', icon: 'history', pillar: 'hundi' }),
    f('hundi_zakat_calc', 'subfeatures', 9, 'Hanafi Zakat Calculator', 'حنفی زکوٰۃ کیلکولیٹر', 'Nisab, gold, silver, cash & business assets Zakat calculator', 'نصاب، سونا، چاندی، نقدی اور کاروباری مال کی زکوٰۃ کا حساب', { parent: 'hundi', icon: 'calculate', pillar: 'hundi', routes: ['hundi-zakaat'] }),

    f('majlis_shaik_dir', 'subfeatures', 1, 'Shaik Near Me', 'قریبی شیخ و خلفاء', 'Verified Khulafa & Mashaikh directory by city and country', 'شہر اور ملک کے مطابق مجاز خلفاء و مشائخ کی فہرست', { parent: 'majlis_shaik', icon: 'explore', pillar: 'majlis_shaik', routes: ['majlis-shaik'] }),
    f('majlis_finder', 'subfeatures', 2, 'Majlis Finder', 'مجالس تلاش کریں', 'Weekly and monthly Islahi Majalis with schedule & maps', 'ہفتہ وار اور ماہانہ اصلاحی مجالس مع اوقات و نقشہ', { parent: 'majlis_shaik', icon: 'mosque', pillar: 'majlis_shaik', routes: ['majlis-finder'] }),
    f('sulooq_faqs', 'subfeatures', 3, 'Saalik FAQs', 'سالکین کے عام سوالات', 'Common Sulooq questions and answers', 'سلوک کے عام سوالات اور جوابات', { parent: 'majlis_shaik', icon: 'quiz', pillar: 'majlis_shaik', routes: ['sulooq-faqs'] }),
    f('sulooq_ask', 'subfeatures', 4, 'Ask a Question (Sulooq)', 'سوال پوچھیں (سلوک)', 'Private Sulooq guidance question form', 'سلوک سے متعلق رہنمائی فارم', { parent: 'majlis_shaik', icon: 'forum', pillar: 'majlis_shaik', routes: ['sulooq-ask'] }),
    f('majlis_khidmat', 'subfeatures', 5, 'Volunteer for Khidmat', 'خدمت کے لیے رضاکار', 'Register skills and availability for Khanqah & Majlis Khidmat', 'خانقاہ اور مجالس کی خدمت کے لیے رضاکارانہ اندراج', { parent: 'majlis_shaik', icon: 'volunteer_activism', pillar: 'majlis_shaik', routes: ['majlis-khidmat'] }),

    f('books_popular', 'subfeatures', 1, 'Most Popular Books Shelf', 'مقبول ترین کتب', 'Admin-curated popular books spotlight', 'انتظامیہ کی منتخب مقبول ترین کتب', { parent: 'books', icon: 'auto_awesome', pillar: 'books' }),
    f('books_library', 'subfeatures', 2, 'Published Books Collection', 'شائع شدہ کتب', 'Browse and read launched Hazrath DB books', 'حضرت دامت برکاتہم کی شائع شدہ کتب کا مطالعہ', { parent: 'books', icon: 'auto_stories', pillar: 'books', routes: ['books-reader'] }),
    f('books_coming_soon', 'subfeatures', 3, 'More Books Coming Soon', 'مزید آنے والی کتب', 'Preview upcoming books staged for launch', 'جلد شائع ہونے والی کتب کا تعارف', { parent: 'books', icon: 'schedule', pillar: 'books' }),
    f('books_bookmarks', 'subfeatures', 4, 'Saved Books & Progress', 'محفوظ کتب اور پیشرفت', 'Continue reading banner and bookmarked volumes', 'مطالعہ جاری رکھیں اور محفوظ کتب', { parent: 'books', icon: 'bookmarks', pillar: 'books' }),

    // LEVEL 3: Deep Inner Screen Options
    l3('muraqaba_tab_practice', 'mamulat_muraqaba', 1, 'Sabaq & Timer Tab', 'سبق و مراقبہ ٹیب', 'Main sitting timer & contemplation tab', 'مراقبہ اور سبق کا بنیادی حصہ', 'self_improvement', 'mamulat'),
    l3('muraqaba_tab_ashghaal', 'mamulat_muraqaba', 2, 'Ashghaal Guide Tab', 'اشغال رہنمائی ٹیب', 'Five Naqshbandi Ashghaal visual guides', 'پانچ نقشبندی اشغال اور تصویری نقشے', 'auto_stories', 'mamulat'),
    l3('muraqaba_tab_history', 'mamulat_muraqaba', 3, 'History & Analytics Tab', 'تاریخچہ و خلاصہ ٹیب', 'Session charts, 30-day heatmap & export', 'نشستوں کا خلاصہ، گراف اور ایکسپورٹ', 'insights', 'mamulat'),
    l3('muraqaba_sabaq_strip', 'mamulat_muraqaba', 4, '7 Lataif / Sabaq Selector', 'سات لطائف / سبق بار', 'Switch between the 7 Naqshbandi Lataif', 'سات لطائف اور ان کے اوقات', 'layers', 'mamulat'),
    l3('muraqaba_multi_sabaq', 'mamulat_muraqaba', 5, 'Multi-Sabaq Sequence', 'متعدد اسباق کا مسلسل ٹائمر', 'Queue multiple Sabaqs in one sitting', 'ایک نشست میں متعدد اسباق', 'format_list_numbered', 'mamulat'),
    l3('muraqaba_voice_audio', 'mamulat_muraqaba', 6, 'Guided Voice & Alarm', 'صوتی رہنمائی اور الارم', 'Hazrat DB guidance voice & end chime', 'حضرت کی آواز اور الارم ترتیبات', 'podcasts', 'mamulat'),
    l3('muraqaba_location_guide', 'mamulat_muraqaba', 7, 'Sabaq Visual Diagram', 'سبق کا روشن مقام و نقشہ', 'Illuminated torso guide & zoom modal', 'تصویری نقشہ اور فل اسکرین زوم', 'explore', 'mamulat'),
    l3('muraqaba_today_card', 'mamulat_muraqaba', 8, "Today's Muraqabah Log", 'آج کا مراقبہ ریکارڈ', "Today's sittings total & My Report link", 'آج کی نشستیں اور کل وقت', 'assignment', 'mamulat'),
    l3('muraqaba_adaab', 'mamulat_muraqaba', 9, 'Adaab of Muraqabah', 'آدابِ مراقبہ', 'Etiquette and preparation guidelines before sitting', 'مراقبہ سے قبل تیاری اور آداب کی رہنمائی', 'auto_stories', 'mamulat'),
    l3('muraqaba_timer_mode_toggle', 'mamulat_muraqaba', 10, 'Countdown / Stopwatch Mode', 'الٹی گنتی / اسٹاپ واچ موڈ', 'Switch between fixed countdown and open stopwatch timer', 'مقررہ وقت یا کھلا اسٹاپ واچ ٹائمر منتخب کریں', 'schedule', 'mamulat'),

    l3('tasbiyat_tab_awrad', 'mamulat_tasbiyat', 1, 'Daily Awrad', 'روزانہ اوراد', 'Istighfar, Durood & Kalima', 'روزانہ اوراد، کاؤنٹر اور آڈیو', 'spa', 'mamulat'),
    l3('tasbiyat_display_bar', 'mamulat_tasbiyat', 2, 'Display & Play-All Bar', 'مطالعہ ڈسپلے اور آڈیو بار', 'Language layers, font size & Play All', 'زبانیں، فونٹ اور مسلسل آڈیو', 'tune', 'mamulat'),

    l3('tilawat_daily_juz', 'mamulat_tilawat', 1, 'Daily Para / Juz Selector', 'روزانہ پارہ', 'Juz 1-30 stepper with Mushaf launch', 'پارہ ۱ تا ۳۰ اور مصحف لنک', 'view_module', 'mamulat'),
    l3('tilawat_daily_goal', 'mamulat_tilawat', 2, 'Daily Tilawat Goal & Pages', 'روزانہ تلاوت ہدف اور صفحات', 'Set daily pages or Juz target and track completion', 'روزانہ صفحات یا پارہ ہدف مقرر اور ٹریک کریں', 'insights', 'mamulat'),
    l3('tilawat_complete_btn', 'mamulat_tilawat', 3, 'Mark Tilawat Complete', 'آج کی تلاوت مکمل بٹن', 'One-tap daily completion button', 'روزانہ تلاوت تکمیل بٹن', 'check', 'mamulat'),

    l3('wuquf_intro', 'mamulat_wuquf', 1, 'Wuquf-e-Qalbi Overview', 'وقوفِ قلبی تعارف', 'Naqshbandi heart-awareness explanation', 'وقوفِ قلبی کا مختصر تعارف', 'favorite', 'mamulat'),
    l3('wuquf_reminders', 'mamulat_wuquf', 2, 'Reminder Interval & Check-In', 'یاد دہانی اور حاضری', '30m/60m/2h interval pills & Log Check-In', 'وقفہ یاد دہانی، نوٹیفکیشن اور حاضری', 'bolt', 'mamulat'),
    l3('wuquf_daily_log', 'mamulat_wuquf', 3, 'Daily Wuquf-e-Qalbi Log', 'روزانہ وقوفِ قلبی ریکارڈ', 'Track daily heart-awareness check-ins and streaks', 'روزانہ وقوفِ قلبی حاضریوں اور تسلسل کا ریکارڈ', 'history', 'mamulat'),

    l3('rabt_hero', 'mamulat_rabt', 1, 'Etiquette of Rabt-e-Shaikh', 'آدابِ ربطِ شیخ', 'Guidance banner & Mark Complete', 'آداب، تکمیل اور کارڈ لنک', 'account_tree', 'mamulat'),
    l3('rabt_silsilah', 'mamulat_rabt', 2, '41 Golden Links Silsilah', '۴۱ مشائخِ سلسلہ', 'Expandable lineage of 41 Mashaikh', 'سلسلۂ عالیہ کے ۴۱ مشائخ کی فہرست', 'format_list_numbered', 'mamulat'),
    l3('rabt_my_report_link', 'mamulat_rabt', 3, 'Open My Report / Digital Parchi', 'میری رپورٹ / ڈیجیٹل پرچی لنک', 'Direct shortcut to review and share your Parchi before Rabta', 'ربط سے پہلے اپنی پرچی دیکھنے اور شیئر کرنے کا لنک', 'assignment', 'mamulat'),
    l3('rabt_note_maker', 'mamulat_rabt', 4, 'Rabta Note Maker', 'ربط نوٹ میکر', 'Prepare concise spiritual points before contacting Hazrath DB', 'ربط یا ملاقات سے پہلے مختصر نکات تحریر کریں', 'edit', 'mamulat'),
    l3('rabt_history_1yr', 'mamulat_rabt', 5, '1-Year Rabta History', 'ایک سالہ ربط تاریخچہ', 'View last 12 months of Message and Mulaakhat Rabta logs', 'گزشتہ ۱۲ ماہ کے پیغامات اور ملاقاتوں کا ریکارڈ', 'history', 'mamulat'),
    l3('rabt_request_mulaakhat', 'mamulat_rabt', 6, 'Request Mulaakhat Token', 'ملاقات ٹوکن درخواست', 'Join live Mulaakhat queue when opened by Admin Console', 'لائیو ملاقات سیشن کھلنے پر ٹوکن حاصل کریں', 'groups', 'mamulat'),
    l3('rabt_queue_status', 'mamulat_rabt', 7, 'Live Mulaakhat Queue Status', 'لائیو ملاقات قطار اسٹیٹس', 'Real-time token number and wait status tracker', 'اپنے ٹوکن نمبر اور قطار کی براہِ راست صورتحال دیکھیں', 'schedule', 'mamulat'),

    l3('report_muraqaba_kpi', 'mamulat_report', 1, 'Muraqaba Summary KPIs', 'مراقبہ کا وقت اور نشستیں', 'Total sessions, time, today & avg', 'مراقبہ کا مختصر خلاصہ', 'insights', 'mamulat'),
    l3('report_checklist', 'mamulat_report', 2, "Today's 6-Item Checklist", 'آج کے معمولات (۶/۶)', 'Interactive daily 6-item checklist', 'روزانہ ۶ معمولات کی فہرست', 'check', 'mamulat'),
    l3('report_30d_heatmap', 'mamulat_report', 3, '30-Day Heatmap & Bars', 'گزشتہ ۳۰ دن کی کارکردگی', '30-day calendar & practice breakdown', '۳۰ دن کا نقشہ اور فیصد بارز', 'calendar_month', 'mamulat'),
    l3('report_reflections', 'mamulat_report', 4, 'Daily Reflection Journal', 'روزانہ تاثرات', 'Mood chips & private journal entries', 'کیفیات اور نجی روزنامچہ', 'edit', 'mamulat'),
    l3('report_share_shaykh', 'mamulat_report', 5, 'Send Report to Hazrat DB', 'حضرت دامت برکاتہم کو رپورٹ بھیجیں', 'WhatsApp, PDF, Copy & Save Text', 'واٹس ایپ، پی ڈی ایف، کاپی اور ٹیکسٹ', 'forum', 'mamulat'),
    l3('report_pin_setup', 'mamulat_report', 6, '4-Digit PIN Lock Settings', 'پن لاک ترتیبات', 'Set, change, or remove private PIN', 'پن محفوظ، تبدیل یا ختم کریں', 'shield', 'mamulat'),
    l3('report_period_tabs', 'mamulat_report', 7, 'Period Tabs (Daily / Weekly / Monthly)', 'مدت ٹیبز (روزانہ / ہفتہ وار / ماہانہ)', 'Switch Parchi summary across Daily, Weekly & Monthly views', 'روزانہ، ہفتہ وار اور ماہانہ کارکردگی کا موازنہ', 'calendar_month', 'mamulat'),
    l3('report_daily_wazaif_3', 'mamulat_report', 8, 'Daily 3 Core Wazaif Summary', 'تین بنیادی روزانہ وظائف', 'Track Istighfar, Durood & Kalima completion in Digital Parchi', 'ڈیجیٹل پرچی میں استغفار، درود اور کلمہ کا اندراج', 'spa', 'mamulat'),
    l3('report_diary_notes', 'mamulat_report', 9, 'Linked Diary Notes in Report', 'رپورٹ میں ذاتی ڈائری نوٹس', 'Include selected Personal Diary notes inside Digital Parchi', 'ڈیجیٹل پرچی کے ساتھ منتخب ڈائری نوٹس شامل کریں', 'description', 'mamulat'),
    l3('report_pin_email_reset', 'mamulat_report', 10, 'Forgot PIN Email Reset', 'بھولے ہوئے پن کی ای میل بحالی', 'Recover privacy PIN via registered account email', 'رجسٹرڈ ای میل کے ذریعے نجی پن ری سیٹ کریں', 'mail', 'mamulat'),

    l3('card_pdf_actions', 'mamulat_card', 1, 'Download / Open PDF Bar', 'پی ڈی ایف ڈاؤن لوڈ / کھولیں', 'Direct PDF download & external view', 'مکمل پی ڈی ایف کارڈ بٹن', 'cloud_download', 'mamulat'),
    l3('card_page_tabs', 'mamulat_card', 2, '4 Page Tabs (EN/UR)', '۴ صفحات (وظائف و شجرہ)', 'Switch EN/UR Wazaif & Shajrah pages', 'انگریزی اور اردو صفحات کا انتخاب', 'description', 'mamulat'),
    l3('card_viewer_zoom', 'mamulat_card', 3, 'Image Zoom & Pager', 'زوم اور صفحہ نیویگیشن', 'Fit/150%/200% zoom & Prev/Next page', 'زوم کنٹرول اور اگلا/پچھلا صفحہ', 'search', 'mamulat'),

    l3('tasbeeh_presets', 'zikr_tasbeeh', 1, 'Dhikr Presets Bar', 'ذکر کا انتخاب', 'Fatimah, Istighfar, Durood & Custom', '۶ تسبیح پری سیٹس', 'format_list_numbered', 'zikr'),
    l3('tasbeeh_custom_form', 'zikr_tasbeeh', 2, 'Custom Dhikr Editor', 'اپنی مرضی کی تسبیح', 'Set custom title, target & Arabic text', 'ذاتی ذکر اور تعداد سیٹ کریں', 'edit', 'zikr'),
    l3('tasbeeh_display_audio', 'zikr_tasbeeh', 3, 'Audio Listen & Bead Sound', 'ذکر آڈیو اور تسبیح آواز', 'Audio playback & tactile bead click', 'عربی تلاوت اور تسبیح کلک آواز', 'play_circle', 'zikr'),
    l3('tasbeeh_controls', 'zikr_tasbeeh', 4, 'Counter Controls & Totals', 'کنٹرول بٹن اور کل تعداد', 'Undo, Reset, Vibrate & lifetime totals', '-۱، صفر، وائبریشن اور کل تعداد', 'touch_app', 'zikr'),

    l3('adaab_virtues', 'zikr_adaab', 1, "Qur'anic Virtues of Zikr", 'ذکر کے قرآنی فضائل', "Qur'an 13:28 & 2:152 recitation cards", 'ذکرِ الٰہی کی فضیلت کی آیات', 'menu_book', 'zikr'),
    l3('adaab_etiquettes', 'zikr_adaab', 2, 'Core Etiquettes of Zikr', 'بنیادی آدابِ ذکر', 'Wudu, Qiblah, Heart Presence & Voice', 'ذکر کے چار بنیادی آداب', 'auto_stories', 'zikr'),
    l3('adaab_tilawat', 'zikr_adaab', 3, 'Adaab of Tilawat', 'آدابِ تلاوتِ قرآن', 'Respect, purity, reflection & etiquette of reciting Quran', 'تلاوتِ قرآن کے آداب، طہارت اور تدبر', 'menu_book', 'zikr'),
    l3('adaab_dua', 'zikr_adaab', 4, 'Adaab of Dua', 'آدابِ دعا', 'Praise, Durood, humility & etiquette of supplication', 'حمد، درود شریف، عاجزی اور دعا کے آداب', 'volunteer_activism', 'zikr'),

    l3('azkar_tab_morning', 'zikr_morning', 1, 'Morning Azkar Tab', 'صبح کے اذکار', 'Post-Fajr Masnoon Azkar', 'بعد از فجر مسنون اذکار', 'wb_sunny', 'zikr'),
    l3('azkar_tab_evening', 'zikr_morning', 2, 'Evening Azkar Tab', 'شام کے اذکار', 'Post-Asr/Maghrib Azkar', 'شام کے مسنون اذکار', 'bedtime', 'zikr'),
    l3('azkar_tab_salah', 'zikr_morning', 3, 'After Salah Azkar Tab', 'بعد نماز اذکار', 'Post-Salah remembrances', 'نماز کے بعد کے مسنون اذکار', 'mosque', 'zikr'),
    l3('azkar_tab_jumuah', 'zikr_morning', 4, "Jumu'ah Azkar Tab", 'جمعہ کے اذکار', 'Friday Sunnah remembrances', 'جمعہ کے مسنون اذکار', 'calendar_month', 'zikr'),
    l3('azkar_tab_night', 'zikr_morning', 5, 'Night / Sleep Azkar Tab', 'رات / نیند کے اذکار', 'Bedtime protection shield', 'سونے سے پہلے کا حصار', 'dark_mode', 'zikr'),
    l3('azkar_carryover_banner', 'zikr_morning', 6, 'Pending Azkar Carryover Banner', 'باقی ماندہ اذکار یاددہانی پٹی', 'Highlights unfinished Morning/Evening Azkar to complete', 'ادھورے صبح و شام کے اذکار مکمل کرنے کی یاددہانی', 'notifications', 'zikr'),
    l3('azkar_view_controls', 'zikr_morning', 7, 'Azkar Reading & Display Controls', 'اذکار مطالعہ و ڈسپلے کنٹرولز', 'Toggle translation layers, font zoom & compact list view', 'ترجمہ تہیں، خط سائز اور مختصر فہرست کنٹرول', 'tune', 'zikr'),

    l3('qw_manzil', 'zikr_quranic', 1, 'Manzil Sharif', 'منزل شریف', "33 Qur'anic passages for protection", 'حفاظت کی ۳۳ قرآنی آیات', 'shield', 'zikr'),
    l3('qw_munjiyat', 'zikr_quranic', 2, 'Seven Munjiyat', 'آیاتِ منجیات', '7 verses of deliverance & tawakkul', 'مصائب سے نجات کی ۷ آیات', 'verified', 'zikr'),
    l3('qw_rabbana', 'zikr_quranic', 3, '40 Rabbana Duas', 'چالیس ربّنا دعائیں', "Complete 40 Qur'anic Rabbana duas", 'مکمل ۴۰ قرآنی ربنا دعائیں', 'volunteer_activism', 'zikr'),
    l3('qw_shifa', 'zikr_quranic', 4, 'Ayat-e-Shifa', 'آیاتِ شفا', "6 Qur'anic verses of healing", 'جسمانی و روحانی شفا کی ۶ آیات', 'favorite', 'zikr'),
    l3('qw_sakina', 'zikr_quranic', 5, 'Ayat-e-Sakina', 'آیاتِ سکینہ', 'Verses of divine tranquility', 'قلبی سکون و سکینت کی آیات', 'spa', 'zikr'),
    l3('qw_hifazat', 'zikr_quranic', 6, 'Ayat-e-Hifazat', 'آیاتِ حفاظت', "Verses invoking Allah's protection", 'اللہ کی حفاظت کی آیات', 'shield', 'zikr'),
    l3('qw_five_protection', 'zikr_quranic', 7, '5 Protection Ayahs', 'حفاظت کی ۵ آیات', 'Protection from envy, enemies & fitnah', 'حاسدین و فتنہ سے حفاظت کی ۵ آیات', 'verified', 'zikr'),
    l3('qw_ruqyah', 'zikr_quranic', 8, 'Ruqyah Shariah', 'رقیہ شرعیہ', "Authentic Qur'anic & Prophetic healing", 'مسنون قرآنی و نبوی دم', 'auto_awesome', 'zikr'),

    l3('misc_tab_litanies', 'zikr_misc', 1, 'Zikr Collection', 'مجموعہ اذکار', 'Classical litanies & guides', 'مستند وظائف اور اوراد', 'auto_stories', 'zikr'),
    l3('misc_tab_names', 'zikr_misc', 2, '99 Names of Allah', '۹۹ اسماء الحسنیٰ', 'Asma-ul-Husna study & flashcard quiz', 'اسمائے حسنیٰ فہرست اور حفظ کوئز', 'auto_awesome', 'zikr'),
    l3('misc_tab_studio', 'zikr_misc', 3, 'Wazifa Studio Tab', 'وظیفہ اسٹوڈیو ٹیب', 'Custom Wazifa builder & recitation theater', 'ذاتی وظیفہ ساز اور تلاوت تھیٹر', 'tune', 'zikr'),
    l3('misc_hizbul_bahr', 'zikr_misc', 4, 'Hizb-ul-Bahr', 'حزب البحر الشریف', "Imam Shadhili's protective litany", 'امام شاذلی کا حفاظتی وظیفہ', 'shield', 'zikr'),
    l3('misc_dua_saifi', 'zikr_misc', 5, 'Dua-e-Saifi', 'دعائے سیفی', 'Mashaikh-gated classical litany', 'دعائے سیفی (مشائخ رسائی)', 'verified', 'zikr'),
    l3('misc_ganjul_arsh', 'zikr_misc', 6, 'Dua Ganjul Arsh', 'دعائے گنج العرش', 'Invocation of Divine Names & Tawhid', 'اسمائے الٰہیہ و توحید کی دعا', 'auto_awesome', 'zikr'),
    l3('misc_durood_col', 'zikr_misc', 7, 'Durood Collection', 'مجموعہ درود شریف', '20 authentic & classical Salawat', '۲۰ مستند درود شریف', 'favorite', 'zikr', { defaultVisible: false, phase: 2 }),
    l3('misc_jawami', 'zikr_misc', 8, "Jawami' al-Zikr", 'جوامع الاذکار و استغفار', 'Multiplied prophetic praise & istighfar', 'مضاعف تسبیحات و استغفار', 'spa', 'zikr', { defaultVisible: false, phase: 2 }),
    l3('misc_jumuah', 'zikr_misc', 9, "Jumu'ah Sunnahs", 'جمعہ کی سنتیں اور فضائل', 'Surah Kahf, Ghusl & Friday Durood', 'جمعہ کی سنتیں اور آداب', 'calendar_month', 'zikr'),
    l3('misc_salat_tasbih', 'zikr_misc', 10, 'Salat-ul-Tasbih', 'صلوٰۃ التسبیح کا طریقہ', '4-rakah step-by-step guide (300 tasbih)', 'چار رکعت اور ۳۰۰ تسبیحات', 'mosque', 'zikr'),
    l3('misc_ramadan', 'zikr_misc', 11, 'Ramadan & Laylatul Qadr', 'رمضان اور شبِ قدر', 'Sehri, Iftar, Taraweeh & Qadr duas', 'رمضان اور شبِ قدر کی دعائیں', 'dark_mode', 'zikr'),
    l3('tasbiyat_tab_khwajagan', 'zikr_misc', 12, "Khatm-e-Jami' Khwajagan", 'ختمِ جمیع خواجگان', 'Mashaikh-gated Khatm-e-Khwajagan', 'ختمِ خواجگان (مشائخ رسائی)', 'verified', 'zikr'),
    l3('tasbiyat_tab_khatmat', 'zikr_misc', 13, 'Khatmat-e-Sharifah', 'ختماتِ شریفہ', 'Classical Khatmat with step counters', 'ختماتِ شریفہ، کاؤنٹر اور آڈیو', 'auto_stories', 'zikr'),
    l3('rabt_shajrah', 'zikr_misc', 14, 'Shajrah Tayyibah Reader', 'شجرۂ طیبہ (منظوم)', 'Full poetic Shajrah cards & audio', 'مکمل منظوم شجرۂ طیبہ اور آڈیو', 'auto_stories', 'zikr'),

    l3('surahs_voice_search', 'quran_surahs', 1, 'Voice Recitation Search', 'صوتی تلاوت تلاش', 'Speak Arabic, English, or Urdu to search', 'عربی، انگریزی یا اردو میں بول کر تلاش', 'podcasts', 'quran'),
    l3('surahs_filters', 'quran_surahs', 2, 'Favorites & Makki/Madani Filters', 'پسندیدہ اور مکی/مدنی فلٹرز', 'Filter chips for Favorites, Meccan & Medinan', 'پسندیدہ، مکی اور مدنی سورتوں کی چھانٹی', 'tune', 'quran'),
    l3('surahs_instant_jump', 'quran_surahs', 3, 'Instant & Featured Ayah Jump', 'فوری آیت جمپ کارڈ', 'Direct jump cards to Reader, Mushaf & Tafsir', 'آیت ریڈر، مصحف یا تفسیر پر فوری جائیں', 'bolt', 'quran'),

    l3('paras_tab_juz', 'quran_paras', 1, '30 Paras (Juz)', '۳۰ پارے', 'All 30 Juz with Surah, Ayah & page', 'تمام ۳۰ پارے مع ابتدائی سورت اور صفحہ', 'view_module', 'quran'),
    l3('paras_tab_manzils', 'quran_paras', 2, '7 Manzils', '۷ منازل', "Complete Qur'an in 7 daily portions", 'سات دنوں میں ختمِ قرآن کا نظام', 'calendar_month', 'quran'),
    l3('paras_tab_sajdahs', 'quran_paras', 3, '14 Sajdahs (Hanafi)', '۱۴ سجدات (حنفی)', '14 Wajib Sajdah-e-Tilawah with Dua', '۱۴ واجب آیاتِ سجدۂ تلاوت مع دعا', 'mosque', 'quran'),
    l3('paras_tab_page_jump', 'quran_paras', 4, 'Page Jump (1-610)', 'صفحہ جمپ (۱ تا ۶۱۰)', 'Page number input, slider & preview', 'صفحہ نمبر، سلائیڈر اور پارہ جھلک', 'search', 'quran'),

    l3('mushaf_audio', 'quran_mushaf', 1, 'Page Audio & Word Highlight', 'صفحہ تلاوت اور ہائی لائٹ', 'Play page Ayahs with word karaoke', 'صفحے کی تلاوت مع لفظ بلفظ ہائی لائٹ', 'play_circle', 'quran'),
    l3('mushaf_autoscroll', 'quran_mushaf', 2, 'Auto-Scroll & Speed Control', 'آٹو اسکرول اور رفتار', 'Timed page auto-advance & speed slider', 'مقررہ وقفے پر صفحہ پلٹنا اور رفتار', 'schedule', 'quran'),
    l3('mushaf_range_select', 'quran_mushaf', 3, 'Multi-Ayah Range Selector', 'متعدد آیات کا انتخاب', 'Select range to Play, Repeat, Copy or Share', 'متعدد آیات منتخب کر کے سنیں یا کاپی کریں', 'format_list_numbered', 'quran'),
    l3('mushaf_fullscreen', 'quran_mushaf', 4, 'Fullscreen Mode Button', 'مکمل اسکرین موڈ', 'Immersive full-screen Mushaf reading', 'اوپری و نچلی پٹی چھپائیں یا فل اسکرین', 'auto_stories', 'quran'),
    l3('mushaf_zoom', 'quran_mushaf', 5, 'Font Zoom Controls', 'خط زوم کنٹرولز', 'Dock +/- zoom buttons on Mushaf', 'مصحف میں جمع منفی زوم بٹن', 'search', 'quran'),

    l3('bm_tab_saved', 'quran_bookmarks', 1, 'Saved Bookmarks', 'محفوظ نشانیاں', 'Bookmarked Ayahs with quick jump', 'محفوظ آیات اور فوری رسائی', 'bookmarks', 'quran'),
    l3('bm_tab_favorites', 'quran_bookmarks', 2, 'Favorite Surahs', 'پسندیدہ سورتیں', 'Starred Surahs quick list', 'پسندیدہ سورتوں کی فہرست', 'favorite', 'quran'),
    l3('bm_tab_notes', 'quran_bookmarks', 3, 'Personal Notes', 'ذاتی نوٹس', 'Saved personal Ayah reflections', 'محفوظ شدہ ذاتی نوٹس', 'edit', 'quran'),
    l3('bm_tab_khatm', 'quran_bookmarks', 4, "Khatm-ul-Qur'an Planner", 'ختمِ قرآن منصوبہ', '610-page progress bar & daily targets', '۶۱۰ صفحات کا حساب اور روزانہ ہدف', 'insights', 'quran'),

    l3('tafsir_tab_commentary', 'quran_tafsir', 1, 'Tafsir Commentary', 'تفسیرِ قرآن', "Ma'ariful Qur'an (EN) & Ibn Kathir (UR)", 'انگریزی معارف القرآن اور اردو ابنِ کثیر', 'menu_book', 'quran'),
    l3('tafsir_tab_hifz', 'quran_tafsir', 2, 'Hifz Recall Studio', 'حفظِ قرآن اسٹوڈیو', 'First-Word & Hide-All blur practice', 'الفاظ چھپا کر حفظ کی مشق اور آڈیو', 'school', 'quran'),
    l3('tafsir_tab_roots', 'quran_tafsir', 3, 'Quranic Word Roots', 'قرآنی مادّے', 'Arabic root analyzer & lexicon search', 'عربی لفظ کا مادہ اور لغت تلاش', 'account_tree', 'quran'),
    l3('tafsir_tab_mutashabihat', 'quran_tafsir', 4, 'Similar Verses (Mutashabihat)', 'متشابہات (ملتی جلتی آیات)', 'Mutashabihat groups & Dabit rules', 'متشابہ آیات اور ضابطے', 'layers', 'quran'),

    l3('qaida_tab_lessons', 'quran_qaida', 1, '29 Guided Lessons (Takhtis)', '۲۹ رہنمائی اسباق', 'Interactive audio drill grid & repeat', '۲۹ تختیاں اور آڈیو مشق', 'menu_book', 'quran'),
    l3('qaida_tab_book', 'quran_qaida', 2, 'Hardoi Scanned Book', 'ہردوئی قاعدہ کتاب', '56-page zoomable book & Waqf signs', '۵۶ صفحات کی کتاب اور علاماتِ وقف', 'auto_stories', 'quran'),
    l3('qaida_tab_makharij', 'quran_qaida', 3, 'Makharij Guide & Vocal Tract', 'مخارج گائیڈ اور نقشہ', 'Interactive SVG vocal tract & 5 zones', 'انٹرایکٹو مخارج نقشہ اور حروف', 'explore', 'quran'),
    l3('qaida_tab_quiz', 'quran_qaida', 4, 'Noorani Qaidah Quiz', 'نورانی قاعدہ امتحان', '10-question Makhraj & Waqf quiz', '۱۰ سوالات کا امتحان مع اسکور', 'quiz', 'quran'),

    l3('timings_tab_today', 'salat_timings', 1, "Today's Timetable", 'آج کے اوقات', 'Six daily prayer rows & alert bells', 'چھ اوقاتِ نماز اور الرٹ گھنٹی', 'schedule', 'salat'),
    l3('timings_tab_7d', 'salat_timings', 2, '7-Day Timetable', '۷ دن کا جدول', 'Weekly prayer table with Hijri dates', 'ہفتہ وار جدول مع ہجری تاریخ', 'calendar_month', 'salat'),
    l3('timings_tab_30d', 'salat_timings', 3, '30-Day Monthly Timetable', '۳۰ دن کا جدول', 'Monthly & Ramadan timetable', 'ماہانہ ۳۰ دن اور رمضان جدول', 'view_module', 'salat'),
    l3('timings_makruh', 'salat_timings', 4, 'Tahajjud & Makruh Times', 'تہجد اور مکروہ اوقات', 'Imsak, Ishraq, Zawal, Midnight & Tahajjud', 'امساک، اشراق، مکروہ اوقات اور تہجد', 'wb_sunny', 'salat'),
    l3('timings_ics_export', 'salat_timings', 5, 'Save to Calendar (.ICS)', 'کیلنڈر میں محفوظ کریں', 'Export 30-day timetable .ICS file', '۳۰ دن کے اوقات کیلنڈر فائل میں محفوظ', 'cloud_download', 'salat'),

    l3('inflight_presets', 'salat_inflight', 1, 'Quick Flight Presets', 'مقبول بین الاقوامی پروازیں', '15 international route chips', '۱۵ مقبول بین الاقوامی پروازیں', 'flight', 'salat'),
    l3('inflight_map', 'salat_inflight', 2, 'Interactive World Route Map', 'پرواز کا عالمی نقشہ', 'Great-circle path & prayer markers', 'پرواز کا راستہ اور اوقاتِ نماز', 'explore', 'salat'),
    l3('inflight_cabin_qibla', 'salat_inflight', 3, 'Cabin Qibla & Slider', 'کابینہ میں قبلہ رخ', 'Aircraft-relative Qibla & flight slider', 'جہاز کے مطابق قبلہ رخ اور سلائیڈر', 'flight_takeoff', 'salat'),
    l3('inflight_fiqh', 'salat_inflight', 4, 'Travel Fiqh & Seated Salah', 'مسافر کے مسائل و قصر', 'Hanafi Safar distance & Qasr guide', 'شرعی مسافت، قصر اور جہاز میں نماز', 'balance', 'salat'),

    l3('qibla_styles', 'salat_qibla', 1, 'Compass Dial Styles (4)', 'کمپاس ڈیزائن (۴ انداز)', 'Emerald, Gold, Classic & Minimal themes', 'زمرد، سنہری، کلاسک اور سادہ انداز', 'tune', 'salat'),
    l3('qibla_sun_shadow', 'salat_qibla', 2, 'Sun Direction & Shadow', 'سورج کی سمت اور سایہ', 'Sun azimuth & Qibla shadow crossing times', 'سورج کی سمت اور سائے سے تصدیق', 'wb_sunny', 'salat'),
    l3('qibla_rasd', 'salat_qibla', 3, 'Sun Over Kaaba (Rasd)', 'کعبہ پر سورج (رصد القبلہ)', 'Next Rasd-ul-Qiblah date & countdown', 'اگلے رصد القبلہ کی تاریخ اور باقی دن', 'schedule', 'salat'),
    l3('qibla_preview', 'salat_qibla', 4, 'Calibration & Preview Tool', 'کمپاس مدد اور پیش نظارہ', 'Figure-8 calibration & preview slider', 'کمپاس درستگی مدد اور پیش نظارہ', 'explore', 'salat'),

    l3('masjid_osm_search', 'salat_masjid', 1, 'Live Nearby Masjid Search', 'قریبی مساجد تلاش کریں', 'Search nearby masjids within 6 km', '۶ کلومیٹر میں قریبی مساجد کی تلاش', 'search', 'salat'),
    l3('masjid_maps_link', 'salat_masjid', 2, 'Open in Google Maps', 'نقشے میں کھولیں', 'Open city masjids in Google Maps', 'گوگل میپس پر قریبی مساجد کھولیں', 'explore', 'salat'),
    l3('masjid_filters', 'salat_masjid', 3, 'Masjid Facility Filters', 'مساجد فلٹرز', "Filter by Jumu'ah, Wudu & Women's area", 'جمعہ، وضو خانہ اور خواتین حصہ فلٹر', 'tune', 'salat'),
    l3('masjid_add_form', 'salat_masjid', 4, 'Add Local Masjid Form', 'مسجد شامل کریں فارم', 'Save local Masjid Iqamah & Jumuah times', 'مقامی مسجد اور جماعت کے اوقات محفوظ', 'mosque', 'salat'),

    l3('hijri_offset', 'salat_hijri', 1, 'Moon Sighting Offset', 'چاند کی رویت ترمیم', '-1d / 0d / +1d crescent adjustment', 'چاند کی تاریخ کی کمی بیشی', 'dark_mode', 'salat'),
    l3('hijri_fasting', 'salat_hijri', 2, 'Fasting Tracker & Suhoor/Iftar', 'روزہ ٹریکر اور سحر و افطار', 'Mark Fasted toggle & Suhoor/Iftar times', 'روزہ درج کریں اور سحری و افطار اوقات', 'wb_sunny', 'salat'),
    l3('hijri_date_converter', 'salat_hijri', 3, 'Check Any Date Converter', 'تاریخ کی تبدیلی', 'Inspect Hijri date for any Gregorian date', 'کسی بھی عیسوی تاریخ کی ہجری تاریخ', 'calendar_month', 'salat'),
    l3('hijri_events', 'salat_hijri', 4, 'Upcoming Islamic Events', 'آنے والے اسلامی ایام', 'Upcoming major Islamic dates countdown', 'اہم اسلامی ایام کی فہرست اور باقی دن', 'auto_awesome', 'salat'),

    l3('qaza_calculator', 'salat_qaza', 1, 'Qaza-e-Umri Calculator', 'قضائے عمری کیلکولیٹر', 'Calculate by years, months & exemption', 'سال، مہینے اور عذر کے دنوں سے حساب', 'assignment', 'salat'),
    l3('qaza_progress_pace', 'salat_qaza', 2, 'Progress Ring & Daily Pace', 'تکمیل دائرہ اور روزانہ ہدف', 'Completion ring & 1/2/3/5 days/day pace', 'فیصد دائرہ اور روزانہ قضا ہدف', 'insights', 'salat'),
    l3('qaza_history', 'salat_qaza', 3, 'Recent Qaza Log', 'حالیہ قضا اندراجات', 'Recent logs & Makruh times note', 'حالیہ ادا شدہ قضا اور مکروہ ہدایت', 'history', 'salat'),
    l3('qaza_pin', 'salat_qaza', 4, '4-Digit Privacy PIN Lock', 'نجی پن لاک', 'Lock Qaza tracker with a 4-digit PIN', '۴ ہندسوں کے پن لاک سے نجی حفاظت', 'shield', 'salat'),
    l3('salat_qaza_fast', 'salat_qaza', 5, 'Qaza Fast (Roza) Tracker', 'قضا روزے ٹریکر', 'Track missed Ramadan fasts and Qaza completions', 'قضا روزوں کا حساب اور ادائیگی کا ریکارڈ', 'dark_mode', 'salat'),

    l3('taharat_wudu_steps', 'masaail_taharat', 1, 'How to Perform Wudu Steps', 'وضو کا ترتیب وار طریقہ', 'Numbered Wudu steps, duas & audio', 'وضو کے مراحل مع دعائیں اور آڈیو', 'water_drop', 'masaail'),
    l3('taharat_ghusl_faraid', 'masaail_taharat', 2, 'Ghusl (3 Fard) Guide', 'غسل (۳ فرائض)', 'Three obligatory acts of Ghusl', 'غسل کے تین فرائض کا کارڈ', 'check', 'masaail'),
    l3('taharat_tayammum_faraid', 'masaail_taharat', 3, 'Tayammum (3 Fard) Guide', 'تیمم (۳ فرائض)', 'Three obligatory acts of Tayammum', 'تیمم کے تین فرائض کا کارڈ', 'layers', 'masaail'),
    l3('msalat_8steps', 'masaail_salat', 1, '8-Step Illustrated How to Pray', 'نماز کا ۸ مراحل تصویری طریقہ', 'Illustrated Takbir to Salaam postures', 'تکبیر تحریمہ سے سلام تک ۸ تصویری مراحل', 'mosque', 'masaail'),
    l3('msalat_rakaat_matrix', 'masaail_salat', 2, "Daily Raka'at Table", 'روزانہ کی رکعتیں', "Complete Hanafi Raka'at matrix", 'پانچوں نمازوں کی رکعات کا جدول', 'view_module', 'masaail'),
    l3('msalat_51_sunnahs', 'masaail_salat', 3, '51 Sunnahs of Salah Checklist', 'نماز کی ۵۱ سنتیں', 'Interactive checklist with 7 stage filters', 'نماز کی ۵۱ سنتوں کی چیک لسٹ', 'check', 'masaail'),

    l3('inbox_messages_pane', 'inbox', 1, 'Messages Tab', 'پیغامات ٹیب', 'Direct and broadcast Khanqah & Admin messages', 'خانقاہ اور انتظامیہ کے پیغامات', 'mail', 'announcements'),
    l3('inbox_receipts_pane', 'inbox', 2, 'Receipts Tab', 'رسیدیں ٹیب', 'Digital Hundi and contribution receipts', 'ڈیجیٹل ہنڈی اور تعاون کی رسیدیں', 'description', 'hundi'),
    l3('inbox_filter_hundi', 'inbox', 3, 'Digital Hundi Filter', 'ڈیجیٹل ہنڈی فلٹر', 'Filter receipts from Digital Hundi', 'صرف ڈیجیٹل ہنڈی کی رسیدیں', 'savings', 'hundi'),
    l3('inbox_filter_announcements', 'inbox', 4, 'Announcements Filter', 'اعلانات فلٹر', 'Filter receipts from Khanqah notices', 'صرف اعلانات اور خانقاہ رسیدیں', 'campaign', 'announcements'),
    l3('inbox_filter_unread', 'inbox', 5, 'Unread Filter', 'غیر خواندہ فلٹر', 'Show unread messages and receipts only', 'صرف غیر خواندہ پیغامات اور رسیدیں', 'mail', 'announcements'),
    l3('inbox_mark_all_read', 'inbox', 6, 'Mark All Read Button', 'سب پڑھا ہوا نشان زد کریں', 'Clear all unread counts in one tap', 'تمام غیر خواندہ پیغامات صاف کریں', 'check', 'announcements'),
    l3('inbox_pdf_download_share', 'inbox', 7, 'PDF Receipt Download & Share', 'پی ڈی ایف رسید ڈاؤن لوڈ و شیئر', 'Download branded PDF receipt or share via WhatsApp', 'پی ڈی ایف رسید ڈاؤن لوڈ یا شیئر کریں', 'cloud_download', 'hundi'),
    l3('inbox_bulk_delete', 'inbox', 8, 'Bulk Delete Messages', 'متعدد پیغامات حذف کریں', 'Select and delete multiple inbox messages at once', 'متعدد پیغامات منتخب کر کے حذف کریں', 'delete', 'announcements'),
    l3('diary_pin_lock', 'personal_diary', 1, 'Diary PIN Lock', 'ڈائری پن لاک', 'Protect private diary notes with your 4-digit Privacy PIN', 'ذاتی ڈائری کو ۴ ہندسوں کے پن لاک سے محفوظ رکھیں', 'lock', 'mamulat'),
    l3('diary_attachments', 'personal_diary', 2, 'Diary Attachments', 'ڈائری منسلکات', 'Attach images or voice notes to diary entries', 'ڈائری اندراجات کے ساتھ تصاویر یا فائلز منسلک کریں', 'description', 'mamulat'),
    l3('diary_backup', 'personal_diary', 3, 'Diary Backup & Export', 'ڈائری بیک اپ و ایکسپورٹ', 'Export encrypted or JSON diary backup locally', 'اپنی ذاتی ڈائری کا محفوظ بیک اپ محفوظ کریں', 'cloud_download', 'mamulat'),

    l3('search_tab_surahs', 'search', 1, 'Surahs Tab', 'سورتیں نتائج', 'Surah spotlight & matching Surahs', 'مطلوبہ سورت اور فہرست', 'menu_book', 'quran'),
    l3('search_tab_topics', 'search', 2, 'Topics & Routes Tab', 'موضوعات اور حصے', 'Curated topics & quick app jumps', 'منتخب موضوعات اور فوری رسائی', 'layers', 'quran'),
    l3('search_tab_ayahs', 'search', 3, 'Quran Ayahs Tab', 'قرآنی آیات نتائج', '6,236-Ayah search with inline play', 'مکمل قرآنی آیات مع آڈیو اور کاپی', 'auto_stories', 'quran'),
    l3('search_tab_duas', 'search', 4, 'Masnoon Duas Tab', 'مسنون دعائیں نتائج', 'Need-based & Taleem Masnoon Duas', 'ضرورت کی خاص اور ۸۷ مسنون دعائیں', 'volunteer_activism', 'duas'),
    l3('search_tab_masaail', 'search', 5, 'Hanafi Masaail Tab', 'حنفی مسائل نتائج', '684 Q&As & 51 Sunnahs search', '۶۸۴ مسائل اور ۵۱ سنتوں کی تلاش', 'balance', 'masaail'),
    l3('search_tab_zikr', 'search', 6, 'Zikr & 99 Names Tab', 'ذکر اور ۹۹ اسماء', 'Masnoon Azkar & Asma-ul-Husna', 'اذکار اور ۹۹ اسمائے حسنیٰ', 'brightness_7', 'zikr'),
    l3('search_tab_bayanaat', 'search', 7, 'Bayanaat Tab', 'بیانات نتائج', 'Bayans, Shorts, Series & Live', 'بیانات، مختصر کلپس اور سلسلے', 'podcasts', 'bayanaat'),

    // BEGIN_FINAL_LEAF_ADDITIONS
    f("quran_reader", 'subfeatures', 7, "Quran Reader (Normal & WBW)", "قرآن ریڈر (نارمل اور لفظ بلفظ)", "Ayah reader, WBW, audio & tools", "آیت ریڈر، لفظ بلفظ، آڈیو اور ٹولز", { parent: "quran", icon: "menu_book", pillar: "quran", routes: ["quran-reader"] }),
    f("duas_hub_tools", 'subfeatures', 7, "Duas Search & Reader Tools", "دعا تلاش اور مطالعہ ٹولز", "Search bar, need chips, Ayat-e-Karimah & actions", "تلاش بار، ضرورت فلٹرز اور بٹن", { parent: "duas", icon: "tune", pillar: "duas" }),
    f("masaail_reference", 'subfeatures', 7, "Fiqh Reference & Search", "فقہی حوالہ جات اور تلاش", "Masaail search, Rulings Ladder & Fiqh Glossary", "مسائل تلاش، احکام کی اقسام اور اصطلاحات", { parent: "masaail", icon: "auto_stories", pillar: "masaail" }),
    f("hundi_funds", 'subfeatures', 7, "Donation Funds (5)", "عطیہ کے ۵ شعبے", "Sadaqa, Ahdiya, Zakaat, Khanqah & Madrasa", "صدقہ، اہدیہ، زکوٰۃ، خانقاہ اور مدرسہ", { parent: "hundi", icon: "volunteer_activism", pillar: "hundi" }),
    f("hundi_payment_channels", 'subfeatures', 8, "Payment Channels (UPI / Card / Bank)", "ادائیگی کے ذرائع", "Control UPI, Online Card & Bank / PayID channels", "یو پی آئی، آن لائن کارڈ اور بینک کنٹرول", { parent: "hundi", icon: "verified", pillar: "hundi" }),
    l3("awrad_istighfar", "tasbiyat_tab_awrad", 1, "Istighfar (100x)", "استغفار (۱۰۰ بار)", "Daily Naqshbandi Istighfar wird", "روزانہ نقشبندی استغفار ورد", "spa", "mamulat"),
    l3("awrad_durood", "tasbiyat_tab_awrad", 2, "Durood Sharif (100x)", "درود شریف (۱۰۰ بار)", "Daily Durood Sharif recitation", "روزانہ درود شریف کا ورد", "favorite", "mamulat"),
    l3("awrad_kalima", "tasbiyat_tab_awrad", 3, "Kalima Tayyibah / Ism-e-Zat (100x)", "کلمۂ طیبہ / اسمِ ذات (۱۰۰ بار)", "Daily Kalima & Ism-e-Zat remembrance", "روزانہ کلمۂ طیبہ اور اسمِ ذات", "brightness_7", "mamulat"),
    l3("khatmat_opening", "tasbiyat_tab_khatmat", 1, "Opening: Durood Sharif (11x)", "افتتاحیہ: درود شریف (۱۱ بار)", "Opening Durood before Khatmat", "ختمات سے پہلے افتتاحیہ درود", "favorite", "zikr"),
    l3("khatmat_jilani", "tasbiyat_tab_khatmat", 2, "Khatm: Shaykh Abdul Qadir Jilani (RA)", "ختم حضرت شیخ عبد القادر جیلانیؒ", "100x Qadiriya Khatm", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("khatmat_naqshband", "tasbiyat_tab_khatmat", 3, "Khatm: Khwaja Bahauddin Naqshband (RA)", "ختم حضرت خواجہ بہاؤ الدین نقشبندؒ", "100x Naqshbandi Khatm", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("khatmat_baqibillah", "tasbiyat_tab_khatmat", 4, "Khatm: Khwaja Baqi Billah (RA)", "ختم حضرت خواجہ باقی باللہؒ", "100x Khatm-e-Sharif", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("khatmat_mujaddid", "tasbiyat_tab_khatmat", 5, "Khatm: Imam Rabbani Mujaddid Alf-e-Thani (RA)", "ختم امام ربانی مجدد الف ثانیؒ", "100x Mujaddidi Khatm", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("khatmat_masoom", "tasbiyat_tab_khatmat", 6, "Khatm: Khwaja Muhammad Ma'soom (RA)", "ختم حضرت خواجہ محمد معصومؒ", "100x Khatm-e-Sharif", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("khatmat_mazhar", "tasbiyat_tab_khatmat", 7, "Khatm: Mirza Mazhar Jan-e-Janan (RA)", "ختم حضرت مرزا مظہر جان جاناں شہیدؒ", "100x Khatm-e-Sharif", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("khatmat_fazalali", "tasbiyat_tab_khatmat", 8, "Khatm: Khwaja Fazal Ali Qureshi (RA)", "ختم حضرت خواجہ فضل علی قریشیؒ", "100x Khatm-e-Sharif", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("khatmat_abdulmalik", "tasbiyat_tab_khatmat", 9, "Khatm: Khwaja Abdul Malik Siddiqui (RA)", "ختم حضرت خواجہ عبد المالک صدیقیؒ", "100x Khatm-e-Sharif", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("khatmat_ghulamhabib", "tasbiyat_tab_khatmat", 10, "Khatm: Pir Ghulam Habib Naqshbandi (RA)", "ختم حضرت پیر غلام حبیب نقشبندیؒ", "100x Khatm-e-Sharif", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("khatmat_zulfiqar", "tasbiyat_tab_khatmat", 11, "Khatm: Pir Zulfiqar Ahmad Naqshbandi", "ختم حضرت پیر ذوالفقار احمد نقشبندی", "100x Khatm-e-Sharif", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("khatmat_talha", "tasbiyat_tab_khatmat", 12, "Khatm: Sayyid Muhammad Talha Qasmi (DB)", "ختم سید محمد طلحہ قاسمی دامت برکاتہم", "100x Khatm-e-Sharif", "۱۰۰ مرتبہ ختمِ شریف", "auto_stories", "zikr"),
    l3("latifa_qalb", "muraqaba_sabaq_strip", 1, "Latifa-e-Qalb", "لطیفۂ قلب", "Sabaq 1: Heart (below left breast)", "سبق ۱: لطیفۂ قلب", "favorite", "mamulat"),
    l3("latifa_ruh", "muraqaba_sabaq_strip", 2, "Latifa-e-Rooh", "لطیفۂ روح", "Sabaq 2: Spirit (below right breast)", "سبق ۲: لطیفۂ روح", "spa", "mamulat"),
    l3("latifa_sirr", "muraqaba_sabaq_strip", 3, "Latifa-e-Sirr", "لطیفۂ سرّ", "Sabaq 3: Secret (above left breast)", "سبق ۳: لطیفۂ سرّ", "auto_awesome", "mamulat"),
    l3("latifa_khafi", "muraqaba_sabaq_strip", 4, "Latifa-e-Khafi", "لطیفۂ خفی", "Sabaq 4: Hidden (above right breast)", "سبق ۴: لطیفۂ خفی", "auto_awesome", "mamulat"),
    l3("latifa_akhfa", "muraqaba_sabaq_strip", 5, "Latifa-e-Akhfa", "لطیفۂ اخفیٰ", "Sabaq 5: Most Hidden (center of chest)", "سبق ۵: لطیفۂ اخفیٰ", "brightness_7", "mamulat"),
    l3("latifa_nafs", "muraqaba_sabaq_strip", 6, "Latifa-e-Nafs", "لطیفۂ نفس", "Sabaq 6: Self (center of forehead)", "سبق ۶: لطیفۂ نفس", "self_improvement", "mamulat"),
    l3("latifa_qalbia", "muraqaba_sabaq_strip", 7, "Latifa-e-Qalbia", "لطیفۂ قالبیہ", "Sabaq 7: Entire Body (Sultan-ul-Azkar)", "سبق ۷: لطیفۂ قالبیہ", "layers", "mamulat"),
    l3("ashghaal_zikr_qalbi", "muraqaba_tab_ashghaal", 1, "Zikr-e-Qalbi (Ism-e-Zaat)", "ذکرِ قلبی (اسمِ ذات)", "Silent heartbeat remembrance guide", "دل کی دھڑکن کے ساتھ ذکرِ الٰہی", "favorite", "mamulat"),
    l3("ashghaal_pas_anfas", "muraqaba_tab_ashghaal", 2, "Pas-e-Anfas (Guarding Breath)", "پاسِ انفاس (سانس کی حفاظت)", "Breath awareness visual guide", "سانس کی آمد و رفت میں ذکر", "spa", "mamulat"),
    l3("ashghaal_nafi_isbat", "muraqaba_tab_ashghaal", 3, "Nafi-o-Isbat (La Ilaha Illallah)", "نفی و اثبات (لا الہ الا اللہ)", "Negation & affirmation visual path", "نفی و اثبات کا تصویری نقشہ", "auto_stories", "mamulat"),
    l3("ashghaal_wuquf_sultan", "muraqaba_tab_ashghaal", 4, "Wuquf-e-Qalbi & Sultan-ul-Azkar", "وقوفِ قلبی و سلطان الاذکار", "Whole-body luminous remembrance", "وقوفِ قلبی اور سلطان الاذکار", "brightness_7", "mamulat"),
    l3("ashghaal_muraqabah", "muraqaba_tab_ashghaal", 5, "Muraqabah (Ahadiyyat / Aqrabiyyat)", "مراقبہ (احدیت / معیت / اقربیت)", "Contemplation posture & focus guide", "مراقبہ کی کیفیت اور نشست", "self_improvement", "mamulat"),
    l3("muraqaba_hist_summary", "muraqaba_tab_history", 1, "Timeframe Summary Banner", "مراقبہ خلاصہ اور مدت فلٹر", "Today / 7d / 30d / All range filter", "آج / ۷ دن / ۳۰ دن / کل فلٹر", "calendar_month", "mamulat"),
    l3("muraqaba_hist_kpis", "muraqaba_tab_history", 2, "Summary KPI Cards (4)", "خلاصہ کارڈز (۴)", "Sessions, Total Time, Avg & Longest", "نشستیں، کل وقت، اوسط اور طویل ترین", "insights", "mamulat"),
    l3("muraqaba_hist_14d", "muraqaba_tab_history", 3, "14-Day Daily Time Chart", "۱۴ دن کا روزانہ گراف", "Daily minutes bar chart & callout", "گزشتہ ۱۴ دن کے منٹوں کا گراف", "insights", "mamulat"),
    l3("muraqaba_hist_bysabaq", "muraqaba_tab_history", 4, "Time & Sessions by Sabaq", "ہر سبق کا وقت اور نشستیں", "Donut chart & 7-Sabaq breakdown", "سات لطائف کا تفصیلی گراف", "layers", "mamulat"),
    l3("muraqaba_hist_heatmap", "muraqaba_tab_history", 5, "30-Day Consistency Heatmap", "۳۰ دن کی پابندی کا نقشہ", "30-day visual activity calendar", "گزشتہ ۳۰ دن کا کیلنڈر نقشہ", "calendar_month", "mamulat"),
    l3("muraqaba_hist_log", "muraqaba_tab_history", 6, "Session History & Log Past Sitting", "نشستوں کا ریکارڈ اور اندراج", "Filterable log list & manual entry", "نشستوں کی فہرست اور نیا اندراج", "history", "mamulat"),
    l3("muraqaba_hist_export", "muraqaba_tab_history", 7, "Export Muraqaba Report (PDF/CSV)", "مراقبہ رپورٹ ایکسپورٹ", "Download PDF, Copy & CSV buttons", "پی ڈی ایف، کاپی اور سی ایس وی بٹن", "cloud_download", "mamulat"),
    l3("muraqaba_voice_master", "muraqaba_voice_audio", 1, "Voice / Mute Toggle", "آواز / خاموش بٹن", "Master voice alarm switch in header", "مراقبہ آواز آن/آف سوئچ", "podcasts", "mamulat"),
    l3("muraqaba_voice_guidance", "muraqaba_voice_audio", 2, "Full Guidance + Allah 3x Mode", "مکمل رہنمائی + اللہ ۳ بار", "Start sitting with full Hazrat DB guidance", "حضرت کی مکمل ابتدائی رہنمائی", "play_circle", "mamulat"),
    l3("muraqaba_voice_short", "muraqaba_voice_audio", 3, "Short Allah 3x Only Mode", "صرف اللہ ۳ بار موڈ", "Short voice start option", "مختصر ابتدائی آواز کا انتخاب", "bolt", "mamulat"),
    l3("muraqaba_voice_prev_start", "muraqaba_voice_audio", 4, "Preview Start Voice Button", "ابتدائی آواز سنیں بٹن", "Test start guidance audio before sitting", "نشست سے پہلے ابتدائی آواز جانچیں", "play_circle", "mamulat"),
    l3("muraqaba_voice_prev_end", "muraqaba_voice_audio", 5, "Preview End Alarm Button", "اختتامی الارم سنیں بٹن", "Test ending Kalima alarm audio", "اختتامی کلمہ الارم جانچیں", "schedule", "mamulat"),
    l3("wuquf_rem_intervals", "wuquf_reminders", 1, "Interval Selector (30m/60m/2h/Off)", "یاد دہانی وقفہ بٹن", "Choose check-in reminder interval", "۳۰ منٹ، ۶۰ منٹ، ۲ گھنٹے یا بند", "schedule", "mamulat"),
    l3("wuquf_rem_notif", "wuquf_reminders", 2, "Enable Notifications Button", "نوٹیفکیشن آن کریں بٹن", "Browser notification permission button", "براؤزر یاد دہانی اجازت بٹن", "campaign", "mamulat"),
    l3("wuquf_rem_checkin", "wuquf_reminders", 3, "Log Heart Check-In Button", "حاضری درج کریں بٹن", "Record Wuquf-e-Qalbi check-in", "وقوفِ قلبی حاضری درج کریں", "check", "mamulat"),
    l3("rep_chk_muraqaba", "report_checklist", 1, "Muraqaba Checklist Item", "مراقبہ اندراج", "Daily Muraqaba tick item", "روزانہ مراقبہ چیک لسٹ", "self_improvement", "mamulat"),
    l3("rep_chk_tasbiyat", "report_checklist", 2, "Tasbiyat & Daily Awrad Item", "تسبیحات اور روزانہ اوراد", "Daily Tasbiyat tick item", "روزانہ تسبیحات چیک لسٹ", "spa", "mamulat"),
    l3("rep_chk_tilawat", "report_checklist", 3, "Daily Quran Tilawat Item", "روزانہ تلاوتِ قرآن", "Daily Tilawat tick item", "روزانہ تلاوت چیک لسٹ", "menu_book", "mamulat"),
    l3("rep_chk_wuquf", "report_checklist", 4, "Wuquf-e-Qalbi Item", "وقوفِ قلبی", "Daily heart awareness tick item", "وقوفِ قلبی چیک لسٹ", "favorite", "mamulat"),
    l3("rep_chk_rabt", "report_checklist", 5, "Rabt-e-Shaikh & Shajrah Item", "ربطِ شیخ و شجرۂ طیبہ", "Daily Rabt & Shajrah tick item", "ربطِ شیخ چیک لسٹ", "account_tree", "mamulat"),
    l3("rep_chk_report", "report_checklist", 6, "Daily Reflection Item", "روزانہ تاثرات", "Daily reflection tick item", "روزانہ تاثرات چیک لسٹ", "edit", "mamulat"),
    l3("rep_share_wa", "report_share_shaykh", 1, "Send via WhatsApp", "واٹس ایپ پر بھیجیں", "Share private report via WhatsApp", "رپورٹ واٹس ایپ پر شیئر کریں", "forum", "mamulat"),
    l3("rep_share_pdf", "report_share_shaykh", 2, "Download PDF Report", "پی ڈی ایف ڈاؤن لوڈ", "Generate printable PDF report", "پرنٹ قابل پی ڈی ایف رپورٹ", "description", "mamulat"),
    l3("rep_share_copy", "report_share_shaykh", 3, "Copy Summary Button", "خلاصہ کاپی بٹن", "Copy formatted report text", "رپورٹ متن کاپی کریں", "assignment", "mamulat"),
    l3("rep_share_txt", "report_share_shaykh", 4, "Save Text File Button", "ٹیکسٹ فائل محفوظ کریں", "Download plain text report backup", "ٹیکسٹ فائل ڈاؤن لوڈ کریں", "cloud_download", "mamulat"),
    l3("card_pg_en_wazaif", "card_page_tabs", 1, "EN: Wazaif & Khatmaat", "انگریزی: وظائف و ختمات", "English Wazaif & Khatmaat page", "انگریزی وظائف کارڈ صفحہ", "description", "mamulat"),
    l3("card_pg_en_shajra", "card_page_tabs", 2, "EN: Shajra Tayyiba", "انگریزی: شجرۂ طیبہ", "English Shajra Tayyiba chain page", "انگریزی شجرۂ طیبہ صفحہ", "account_tree", "mamulat"),
    l3("card_pg_ur_wazaif", "card_page_tabs", 3, "UR: Wazaif & Khatmaat", "اردو: وظائف و ختمات", "Urdu Wazaif & Khatmaat page", "اردو وظائف کارڈ صفحہ", "description", "mamulat"),
    l3("card_pg_ur_shajra", "card_page_tabs", 4, "UR: Shajra Tayyiba", "اردو: شجرۂ طیبہ", "Urdu Shajra Tayyiba chain page", "اردو شجرۂ طیبہ صفحہ", "account_tree", "mamulat"),
    l3("tb_preset_fatimah", "tasbeeh_presets", 1, "Tasbeeh-e-Fatimah (33/33/34)", "تسبیحِ فاطمہ (۳۳/۳۳/۳۴)", "SubhanAllah, Alhamdulillah, Allahu Akbar", "تسبیحِ فاطمی پری سیٹ", "touch_app", "zikr"),
    l3("tb_preset_istighfar", "tasbeeh_presets", 2, "Istighfar (100)", "استغفار (۱۰۰)", "100x Astaghfirullah preset", "۱۰۰ مرتبہ استغفار پری سیٹ", "spa", "zikr"),
    l3("tb_preset_durood", "tasbeeh_presets", 3, "Durood Sharif (100)", "درود شریف (۱۰۰)", "100x Durood Sharif preset", "۱۰۰ مرتبہ درود شریف پری سیٹ", "favorite", "zikr"),
    l3("tb_preset_subhanallah", "tasbeeh_presets", 4, "SubhanAllahi wa biHamdihi (100)", "سبحان اللہ وبحمدہ (۱۰۰)", "100x Prophetic tasbih preset", "۱۰۰ مرتبہ سبحان اللہ وبحمدہ", "brightness_7", "zikr"),
    l3("tb_preset_tahlil", "tasbeeh_presets", 5, "La ilaha illAllah (100)", "لا الہ الا اللہ (۱۰۰)", "100x Kalima Tahlil preset", "۱۰۰ مرتبہ لا الہ الا اللہ", "auto_awesome", "zikr"),
    l3("tb_ctrl_undo", "tasbeeh_controls", 1, "Undo (-1) Button", "واپس (-۱) بٹن", "Step back 1 count", "تعداد ایک کم کریں", "history", "zikr"),
    l3("tb_ctrl_reset", "tasbeeh_controls", 2, "Reset Counter Button", "صفر بٹن", "Reset current count to zero", "موجودہ گنتی صفر کریں", "tune", "zikr"),
    l3("tb_ctrl_haptic", "tasbeeh_controls", 3, "Vibrate Toggle", "وائبریشن بٹن", "Toggle tactile vibration feedback", "وائبریشن آن یا بند کریں", "bolt", "zikr"),
    l3("tb_ctrl_next", "tasbeeh_controls", 4, "Next Dhikr Button", "اگلا ذکر بٹن", "Switch to next dhikr preset", "اگلے ذکر پر جائیں", "play_circle", "zikr"),
    l3("tb_ctrl_totals", "tasbeeh_controls", 5, "Today & Lifetime Totals", "آج اور کل تعداد", "Display daily & lifetime counter totals", "آج اور کل تسبیحات کی گنتی", "insights", "zikr"),
    l3("adaab_virtue_13_28", "adaab_virtues", 1, "Quran 13:28: Tranquility of Heart", "القرآن ۱۳:۲۸: دلوں کا اطمینان", "Verse on hearts finding rest in Zikr", "ذکرِ الٰہی سے دلوں کے اطمینان کی آیت", "menu_book", "zikr"),
    l3("adaab_virtue_2_152", "adaab_virtues", 2, "Quran 2:152: Remember Me", "القرآن ۲:۱۵۲: اللہ کی یاد کا صلہ", "Verse on Allah remembering His servant", "اللہ کی یاد کے عظیم صلے کی آیت", "menu_book", "zikr"),
    l3("adaab_etq_wudu", "adaab_etiquettes", 1, "Purification (Wudu) & Cleanliness", "باوضو اور پاک صاف بیٹھنا", "Sitting in state of purity", "وضو اور طہارت کا ادب", "water_drop", "zikr"),
    l3("adaab_etq_qiblah", "adaab_etiquettes", 2, "Facing the Qiblah with Humility", "قبلہ رخ عاجزی سے بیٹھنا", "Orientation & humility during Zikr", "قبلہ رخ اور عاجزی کا ادب", "explore", "zikr"),
    l3("adaab_etq_hudur", "adaab_etiquettes", 3, "Presence of Heart (Hudur-e-Qalb)", "حضورِ قلب اور دھیان", "Focus & inner attentiveness", "قلبی توجہ اور حضورِ قلب", "favorite", "zikr"),
    l3("adaab_etq_voice", "adaab_etiquettes", 4, "Soft, Measured Voice & Steadiness", "پست آواز، وقار اور استقامت", "Dignified tone & regularity", "وقار، اعتدال اور استقامت", "spa", "zikr"),
    l3("azkar_m_ayatul_kursi", "azkar_tab_morning", 1, "Ayat-ul-Kursi (Morning)", "آیت الکرسی (صبح)", "Protection until evening (1x)", "شام تک حفاظت (۱ بار)", "shield", "zikr"),
    l3("azkar_m_3quls", "azkar_tab_morning", 2, "Three Quls (Morning)", "تینوں قل (صبح)", "Al-Ikhlas, Al-Falaq & An-Nas (3x)", "اخلاص، فلق، ناس (۳ بار)", "menu_book", "zikr"),
    l3("azkar_m_sayyidul_istighfar", "azkar_tab_morning", 3, "Sayyid-ul-Istighfar (Morning)", "سید الاستغفار (صبح)", "Chief of seeking forgiveness (1x)", "استغفار کی سردار دعا (۱ بار)", "spa", "zikr"),
    l3("azkar_m_asbahna", "azkar_tab_morning", 4, "Morning Opening Remembrance", "صبح کی مسنون دعا", "Asbahna wa asbahal mulku lillah (1x)", "صبح کی ابتدائی مسنون دعا", "wb_sunny", "zikr"),
    l3("azkar_m_bismillah_ladhi", "azkar_tab_morning", 5, "Protection Against Sudden Harm", "ہر آفت سے حفاظت کی دعا", "Bismillahil ladhi la yadurru (3x)", "ناگہانی آفت سے حفاظت (۳ بار)", "shield", "zikr"),
    l3("azkar_m_hasbiyallah", "azkar_tab_morning", 6, "HasbiyAllahu La Ilaha Illa Huwa", "حسبی اللہ (۷ بار)", "Sufficiency in all matters (7x)", "دنیا و آخرت کی فکروں سے کفایت (۷ بار)", "verified", "zikr"),
    l3("azkar_m_raditu", "azkar_tab_morning", 7, "Raditu billahi Rabban", "اللہ و رسول پر رضا مندی (۳ بار)", "Contentment with Allah & Islam (3x)", "رضا مندی کی مسنون دعا (۳ بار)", "favorite", "zikr"),
    l3("azkar_m_subhanallah_100", "azkar_tab_morning", 8, "SubhanAllahi wa biHamdihi (100x)", "سبحان اللہ وبحمدہ (۱۰۰ بار)", "100x morning tasbih", "صبح کی ۱۰۰ مرتبہ تسبیح", "touch_app", "zikr"),
    l3("azkar_m_tahlil_100", "azkar_tab_morning", 9, "Kalima Tawhid (100x)", "کلمۂ توحید (۱۰۰ بار)", "La ilaha illAllahu wahdahu (100x)", "صبح کا ۱۰۰ مرتبہ کلمۂ توحید", "brightness_7", "zikr"),
    l3("azkar_e_ayatul_kursi", "azkar_tab_evening", 1, "Ayat-ul-Kursi (Evening)", "آیت الکرسی (شام)", "Protection until morning (1x)", "صبح تک حفاظت (۱ بار)", "shield", "zikr"),
    l3("azkar_e_baqarah_last2", "azkar_tab_evening", 2, "Last 2 Verses of Al-Baqarah", "سورۃ البقرہ کی آخری دو آیات", "Sufficient through the night (2:285-286)", "رات بھر کے لیے کافی آیات", "menu_book", "zikr"),
    l3("azkar_e_amsayna", "azkar_tab_evening", 3, "Evening Opening Remembrance", "شام کی مسنون دعا", "Amsayna wa amsal mulku lillah (1x)", "شام کی ابتدائی مسنون دعا", "bedtime", "zikr"),
    l3("azkar_e_kalimat_tammat", "azkar_tab_evening", 4, "Allah's Perfect Words Protection", "کلماتِ تامات سے حفاظت", "Auzu bi-kalimatillahit-tammat (3x)", "ہر مخلوق کے شر سے پناہ (۳ بار)", "shield", "zikr"),
    l3("azkar_e_bismillah_ladhi", "azkar_tab_evening", 5, "Protection Against Harm (Evening)", "نقصان سے حفاظت کی دعا (شام)", "Bismillahil ladhi la yadurru (3x)", "ہر نقصان سے حفاظت (۳ بار)", "shield", "zikr"),
    l3("azkar_e_sayyidul_istighfar", "azkar_tab_evening", 6, "Sayyid-ul-Istighfar (Evening)", "سید الاستغفار (شام)", "Chief of seeking forgiveness (1x)", "شام کا سید الاستغفار", "spa", "zikr"),
    l3("azkar_e_3quls", "azkar_tab_evening", 7, "Three Quls (Evening)", "تینوں قل (شام)", "Al-Ikhlas, Al-Falaq & An-Nas (3x)", "اخلاص، فلق، ناس (۳ بار)", "menu_book", "zikr"),
    l3("azkar_s_istighfar_3", "azkar_tab_salah", 1, "Istighfar & Allahumma Antas-Salam", "سلام کے بعد استغفار و دعا", "3x Istighfar & Salam dua", "نماز کے بعد استغفار اور دعا", "mosque", "zikr"),
    l3("azkar_s_subhanallah_33", "azkar_tab_salah", 2, "Tasbih Fatimi: SubhanAllah (33x)", "تسبیحِ فاطمی: سبحان اللہ (۳۳)", "33x SubhanAllah after Salah", "نماز کے بعد ۳۳ بار سبحان اللہ", "touch_app", "zikr"),
    l3("azkar_s_alhamdulillah_33", "azkar_tab_salah", 3, "Tasbih Fatimi: Alhamdulillah (33x)", "تسبیحِ فاطمی: الحمد للہ (۳۳)", "33x Alhamdulillah after Salah", "نماز کے بعد ۳۳ بار الحمد للہ", "touch_app", "zikr"),
    l3("azkar_s_allahuakbar_34", "azkar_tab_salah", 4, "Tasbih Fatimi: Allahu Akbar (34x)", "تسبیحِ فاطمی: اللہ اکبر (۳۴)", "34x Allahu Akbar after Salah", "نماز کے بعد ۳۴ بار اللہ اکبر", "touch_app", "zikr"),
    l3("azkar_s_a_inni", "azkar_tab_salah", 5, "Dua: A'inni 'ala Dhikrika", "ذکر، شکر اور حسنِ عبادت کی دعا", "Prophetic post-Salah supplication", "ذکر و شکر کی مسنون دعا", "volunteer_activism", "zikr"),
    l3("azkar_j_durood_ibrahim", "azkar_tab_jumuah", 1, "Durood Ibrahimi (100x)", "درودِ ابراہیمی (۱۰۰ بار)", "Abundant blessings on Jumuah", "جمعہ کے دن کثرت سے درود", "favorite", "zikr"),
    l3("azkar_j_durood_short_80", "azkar_tab_jumuah", 2, "Jumu'ah Asr Durood (80x)", "جمعہ عصر کے بعد درود (۸۰ بار)", "80x Asr Friday Durood", "عصر کے بعد ۸۰ مرتبہ درود شریف", "verified", "zikr"),
    l3("azkar_j_ayat_karimah", "azkar_tab_jumuah", 3, "Ayat-e-Karimah (100x)", "آیتِ کریمہ (۱۰۰ بار)", "Acceptance hour dua on Jumuah", "جمعہ میں قبولیت کی گھڑی کی دعا", "auto_awesome", "zikr"),
    l3("azkar_n_ayatul_kursi", "azkar_tab_night", 1, "Ayat-ul-Kursi (Night)", "آیت الکرسی (رات)", "Guardian angel until Fajr (1x)", "فجر تک محافظ فرشتہ (۱ بار)", "shield", "zikr"),
    l3("azkar_n_baqarah_last2", "azkar_tab_night", 2, "Last 2 Verses of Al-Baqarah (Night)", "سورۃ البقرہ کی آخری دو آیات (رات)", "Sufficient through the night", "رات بھر کے لیے کافی آیات", "menu_book", "zikr"),
    l3("azkar_n_3quls", "azkar_tab_night", 3, "Three Quls: Blow & Wipe Body", "تینوں قل: دم کر کے جسم پر پھیرنا", "Bedtime Sunnah protection (3x)", "سونے سے پہلے ۳ بار دم کرنا", "spa", "zikr"),
    l3("azkar_n_bismika", "azkar_tab_night", 4, "Sleeping Dua (BismikAllahumma)", "سونے کی مسنون دعا", "Bedtime remembrance (1x)", "سونے کے وقت کی دعا", "dark_mode", "zikr"),
    l3("azkar_n_kafirun", "azkar_tab_night", 5, "Surah Al-Kafirun (Bedtime)", "سورۃ الکافرون (سوتے وقت)", "Immunity from shirk (1x)", "شرک سے براءت کی سورت", "menu_book", "zikr"),
    l3("azkar_n_qini_adhabak", "azkar_tab_night", 6, "Dua on Right Side (3x)", "دائیں کروٹ لیٹ کر دعا (۳ بار)", "Allahumma qini adhabaka (3x)", "دائیں کروٹ کی مسنون دعا", "bedtime", "zikr"),
    l3("azkar_n_tasbih_sleep", "azkar_tab_night", 7, "Bedtime Tasbih Fatimi (100x)", "سوتے وقت تسبیحِ فاطمی (۱۰۰)", "33/33/34 before sleep", "سونے سے پہلے تسبیحِ فاطمی", "touch_app", "zikr"),
    l3("names_mode_browse", "misc_tab_names", 1, "Browse 99 Names Grid", "۹۹ اسماء دیکھیں گرڈ", "Study all 99 Names with meanings", "تمام ۹۹ اسماء مع معانی دیکھیں", "grid_view", "zikr"),
    l3("names_mode_quiz", "misc_tab_names", 2, "Flashcard Memorization Quiz", "حفظ کوئز (امتحان)", "4-option quiz with streak & score", "چار اختیارات کا حفظ امتحان", "quiz", "zikr"),
    l3("names_ayah_audio", "misc_tab_names", 3, "Ayah 7:180 Audio Button", "آیت ۷:۱۸۰ آڈیو بٹن", "Listen to Surah Al-Araf 7:180", "اسمائے حسنیٰ کی آیت کی تلاوت", "play_circle", "zikr"),
    l3("names_search", "misc_tab_names", 4, "Search 99 Names Bar", "اسمائے حسنیٰ تلاش بار", "Filter Names by Arabic, English or Urdu", "اسمائے حسنیٰ تلاش کریں", "search", "zikr"),
    l3("studio_tab_manager", "misc_tab_studio", 1, "My Wazaif Tab", "میرے وظائف ٹیب", "KPIs, saved wazaif cards & export", "محفوظ وظائف کی فہرست اور کارڈز", "bookmarks", "zikr"),
    l3("studio_tab_builder", "misc_tab_studio", 2, "Create / Edit Wazifa Builder", "نیا وظیفہ بنائیں / ترمیم", "Custom step builder & step pickers", "ذاتی وظیفہ ساز اور مراحل کا انتخاب", "edit", "zikr"),
    l3("studio_templates", "misc_tab_studio", 3, "Ready Wazifa Templates (8)", "تیار وظائف (۸ ٹیمپلیٹس)", "Curated one-tap Wazifa templates", "منتخب ۸ تیار وظائف", "auto_awesome", "zikr"),
    l3("studio_theater", "misc_tab_studio", 4, "Recitation Theater & Mini-Bar", "تلاوت تھیٹر اور منی بار", "Full-screen cycle theater & Qari controls", "مکمل اسکرین تلاوت تھیٹر اور قاری", "play_circle", "zikr"),
    l3("st_tpl_alam_nashrah", "studio_templates", 1, "Alam Nashrah 79x Wazifa", "الم نشرح ۷۹ مرتبہ وظیفہ", "Opening/closing Durood + 79x Alam Nashrah", "۷۹ مرتبہ سورۃ الم نشرح کا وظیفہ", "auto_awesome", "zikr"),
    l3("st_tpl_morning_shield", "studio_templates", 2, "Morning & Evening Shield", "صبح و شام کا حصار", "Daily protective Quranic & Masnoon shield", "صبح و شام کا حفاظتی حصار", "shield", "zikr"),
    l3("st_tpl_shifa", "studio_templates", 3, "Shifa & Healing Wazifa", "وظیفۂ شفاء و صحت", "Healing verses & Prophetic shifa duas", "جسمانی و روحانی شفا کا وظیفہ", "favorite", "zikr"),
    l3("st_tpl_rizq", "studio_templates", 4, "Rizq, Barakah & Ease", "رزق و کشادگی کا وظیفہ", "Barakah & provision supplications", "رزق میں برکت اور آسانی کا وظیفہ", "wb_sunny", "zikr"),
    l3("st_tpl_anxiety", "studio_templates", 5, "Anxiety Relief & Sakina", "سکونِ قلب اور پریشانی سے نجات", "Ayat-e-Karimah & verses of tranquility", "اطمینانِ قلب اور پریشانی سے نجات", "spa", "zikr"),
    l3("st_tpl_sleep", "studio_templates", 6, "Before Sleep Sunnah", "سونے سے پہلے کے مسنون اذکار", "Bedtime Surahs & protective Sunnahs", "سونے سے پہلے کے مسنون وظائف", "bedtime", "zikr"),
    l3("st_tpl_fajr5", "studio_templates", 7, "After-Fajr 5-Min Wird", "بعد از فجر مختصر ورد", "Compact 5-minute post-Fajr routine", "فجر کے بعد ۵ منٹ کا جامع ورد", "schedule", "zikr"),
    l3("st_tpl_five_verses", "studio_templates", 8, "5 Verses of Protection Shield", "حفاظت کی ۵ آیات کا حصار", "Protection from envy, enemies & fitnah", "حاسدین و فتنہ سے حفاظت کی ۵ آیات", "verified", "zikr"),
    l3("reader_mode_switcher", "quran_reader", 1, "Reading Mode Switcher", "تلاوت کا انداز سوئچر", "Switch Normal, 15-Line Mushaf & WBW", "نارمل، ۱۵ سطری مصحف اور لفظ بلفظ", "view_module", "quran"),
    l3("reader_translations", "quran_reader", 2, "Translation Layers (AR/UR/EN)", "ترجمہ تہیں (عربی/اردو/انگریزی)", "Toggle Arabic, Urdu & English translations", "عربی، اردو اور انگریزی ترجمہ", "auto_stories", "quran"),
    l3("reader_tajweed", "quran_reader", 3, "Tajweed Color Coding", "تجوید رنگ کنٹرول", "Color-coded Tajweed toggle in Reader", "تجوید رنگ آن یا آف کریں", "tune", "quran"),
    l3("reader_roman_urdu", "quran_reader", 4, "Roman Urdu Transliteration", "رومن اردو تلفظ", "Show/hide Roman Urdu under Ayahs", "آیات کے نیچے رومن اردو", "edit", "quran"),
    l3("reader_typography", "quran_reader", 5, "Arabic Font Size & Weight", "عربی خط سائز اور موٹائی", "Font size slider, weight & pinch-zoom", "فونٹ سائز، موٹائی اور زوم", "tune", "quran"),
    l3("reader_audio", "quran_reader", 6, "Ayah Audio Player & Reciter", "آیت آڈیو پلیئر اور قاری", "Play bar, 80+ Qaris & Arabic+Urdu audio", "تلاوت پلیئر، ۸۰ قاری اور اردو آڈیو", "play_circle", "quran"),
    l3("reader_ab_repeat", "quran_reader", 7, "A-B Ayah Repeat Tool", "آیات کی تکرار (A-B Repeat)", "Loop Ayah range for Hifz practice", "حفظ کے لیے آیات کی تکرار", "history", "quran"),
    l3("reader_sleep_timer", "quran_reader", 8, "Audio Sleep Timer", "آڈیو سلیپ ٹائمر", "Auto-stop recitation after 10-60 min", "مقررہ وقت پر تلاوت خودکار بند", "bedtime", "quran"),
    l3("reader_autoscroll", "quran_reader", 9, "Reader Auto-Scroll & Speed", "ریڈر آٹو اسکرول اور رفتار", "Hands-free smooth scrolling & speed", "بغیر چھوئے تلاوت اسکرول اور رفتار", "schedule", "quran"),
    l3("reader_range_select", "quran_reader", 10, "Multi-Ayah Range Selector", "متعدد آیات کا انتخاب", "Select range to Play, Repeat or Copy", "متعدد آیات منتخب کر کے سنیں یا کاپی کریں", "format_list_numbered", "quran"),
    l3("reader_ayah_actions", "quran_reader", 11, "Per-Ayah Action Buttons", "ہر آیت کے ایکشن بٹن", "Bookmark, Note, Copy, Share, Roots & Tafsir", "نشانی، نوٹ، کاپی، شیئر اور تفسیر بٹن", "widgets", "quran"),
    l3("reader_act_bookmark", "reader_ayah_actions", 1, "Bookmark Ayah Button", "آیت نشانی بٹن", "Save Ayah to Bookmarks", "آیت نشانی میں محفوظ کریں", "bookmarks", "quran"),
    l3("reader_act_note", "reader_ayah_actions", 2, "Personal Note Button", "ذاتی نوٹ بٹن", "Write personal reflection note on Ayah", "آیت پر ذاتی نوٹ لکھیں", "edit", "quran"),
    l3("reader_act_copy", "reader_ayah_actions", 3, "Copy Ayah Text Button", "آیت کاپی بٹن", "Copy Arabic & translation text", "آیت اور ترجمہ کاپی کریں", "assignment", "quran"),
    l3("reader_act_share", "reader_ayah_actions", 4, "Share Calligraphy Card", "کیلیگرافی کارڈ شیئر", "Create & share Ayah calligraphy card", "خوبصورت قرآنی کارڈ شیئر کریں", "forum", "quran"),
    l3("surahs_filter_fav", "surahs_filters", 1, "Favorites Filter Chip", "پسندیدہ فلٹر", "Show starred Surahs only", "صرف پسندیدہ سورتیں دیکھیں", "favorite", "quran"),
    l3("surahs_filter_makki", "surahs_filters", 2, "Makki Surahs Chip", "مکی سورتیں فلٹر", "Show 86 Makki Surahs", "صرف مکی سورتیں دیکھیں", "mosque", "quran"),
    l3("surahs_filter_madani", "surahs_filters", 3, "Madani Surahs Chip", "مدنی سورتیں فلٹر", "Show 28 Madani Surahs", "صرف مدنی سورتیں دیکھیں", "mosque", "quran"),
    l3("tafsir_lang_en", "tafsir_tab_commentary", 1, "Ma'ariful Qur'an (English)", "انگریزی تفسیر: معارف القرآن", "Mufti Muhammad Shafi (RA) English Tafsir", "معارف القرآن انگریزی تفسیر", "menu_book", "quran"),
    l3("tafsir_lang_ur", "tafsir_tab_commentary", 2, "Tafsir Ibn Kathir (Urdu)", "اردو تفسیر: ابنِ کثیر", "Complete Urdu Tafsir Ibn Kathir", "تفسیر ابنِ کثیر اردو", "menu_book", "quran"),
    l3("tafsir_ayah_share", "tafsir_tab_commentary", 3, "Share Ayah Card Button", "آیت کارڈ شیئر بٹن", "Generate shareable Ayah card from Tafsir", "تفسیر سے آیت کارڈ شیئر کریں", "forum", "quran"),
    l3("tafsir_copy_commentary", "tafsir_tab_commentary", 4, "Copy Commentary Button", "تفسیر کاپی بٹن", "Copy Ayah & Tafsir text", "آیت اور تفسیر کاپی کریں", "assignment", "quran"),
    l3("hifz_mode_first_word", "tafsir_tab_hifz", 1, "First-Word Recall Mode", "پہلا لفظ ظاہر موڈ", "Reveal first word, blur remaining words", "پہلا لفظ ظاہر، باقی الفاظ چھپائیں", "school", "quran"),
    l3("hifz_mode_hide_all", "tafsir_tab_hifz", 2, "Hide-All Recall Mode", "تمام الفاظ پوشیدہ موڈ", "Blur full Ayah for strict memorization", "مکمل آیت چھپا کر حفظ جانچیں", "school", "quran"),
    l3("hifz_audio_listen", "tafsir_tab_hifz", 3, "Hifz Recitation Audio", "حفظ تلاوت سنیں بٹن", "Listen to Qari recitation while testing", "حفظ کے دوران قاری کی تلاوت سنیں", "play_circle", "quran"),
    l3("qaida_listen_repeat", "qaida_tab_lessons", 1, "Listen & Repeat Auto-Play", "سنیں اور دہرائیں (آٹو پلے)", "Auto-play cells for repetition drills", "حروف سنیں اور دہرائیں", "play_circle", "quran"),
    l3("qaida_speed_toggle", "qaida_tab_lessons", 2, "Speed Toggle (1x / 0.75x)", "رفتار تبدیلی (1x / 0.75x)", "Slow down pronunciation for beginners", "نئے طلبہ کے لیے سست رفتار", "schedule", "quran"),
    l3("qaida_lesson_complete", "qaida_tab_lessons", 3, "Progress Bar & Mark Complete", "پیش رفت اور مکمل بٹن", "Track completed Takhtis", "مکمل اسباق کا ریکارڈ", "check", "quran"),
    l3("qaida_book_zoom", "qaida_tab_book", 1, "Book Page Zoom Controls", "کتاب صفحہ زوم", "Zoom 100% / 150% / 200%", "صفحہ زوم ۱۰۰/۱۵۰/۲۰۰ فیصد", "search", "quran"),
    l3("qaida_book_hidayat", "qaida_tab_book", 2, "Hardoi Teacher Guidance (Hidayat)", "ہدایاتِ معلم (ہردوئی)", "Authentic Hardoi teaching instructions", "ہردوئی قاعدہ کی ہدایاتِ معلم", "auto_stories", "quran"),
    l3("qaida_book_contrast_pairs", "qaida_tab_book", 3, "Similar Sound Contrast Pairs", "ملتے جلتے حروف کا فرق", "Side-by-side pronunciation contrasts", "مشابہ آواز والے حروف کا فرق", "balance", "quran"),
    l3("qaida_book_waqf_signs", "qaida_tab_book", 4, "16 IndoPak Waqf (Stop) Signs", "۱۶ علاماتِ وقف", "Reference table of Quranic stop signs", "قرآنی علاماتِ وقف کا جدول", "layers", "quran"),
    l3("qaida_zone_jawf", "qaida_tab_makharij", 1, "Zone 1: Al-Jawf (Oral Cavity)", "جوفِ دہن (Al-Jawf)", "Madd vowels articulation zone", "حروفِ مدّہ کا مخرج", "explore", "quran"),
    l3("qaida_zone_halq", "qaida_tab_makharij", 2, "Zone 2: Al-Halq (Throat)", "حلق (Al-Halq)", "6 throat letters articulation zone", "حروفِ حلقی کا مخرج", "explore", "quran"),
    l3("qaida_zone_lisan", "qaida_tab_makharij", 3, "Zone 3: Al-Lisan (Tongue)", "لسان / زبان (Al-Lisan)", "18 tongue letters articulation zone", "زبان کے حروف کا مخرج", "explore", "quran"),
    l3("qaida_zone_shafatan", "qaida_tab_makharij", 4, "Zone 4: Ash-Shafatan (Lips)", "شفتان / ہونٹ (Ash-Shafatan)", "4 lip letters articulation zone", "ہونٹوں کے حروف کا مخرج", "explore", "quran"),
    l3("qaida_zone_khayshum", "qaida_tab_makharij", 5, "Zone 5: Al-Khayshum (Nasal)", "خیشوم / ناک (Al-Khayshum)", "Ghunnah nasal resonance zone", "غنہ اور ناک کے بانسے کا مخرج", "explore", "quran"),
    l3("search_tab_qaida", "search", 8, "Noorani Qaida Tab", "نورانی قاعدہ نتائج", "Matching Noorani Qaida lessons & card", "نورانی قاعدہ نتائج اور کارڈ", "school", "quran"),
    l3("search_voice", "search", 9, "Voice Search Mic & Language", "صوتی تلاش اور زبان", "Speak Arabic, Urdu or English to search", "بول کر عربی، اردو یا انگریزی تلاش", "podcasts", "quran"),
    l3("search_scope_filter", "search", 10, "Language Scope Filter (AR/UR/EN)", "زبان اسکوپ فلٹر", "Filter search by Arabic, Urdu or English", "عربی، اردو یا انگریزی تک محدود کریں", "tune", "quran"),
    l3("search_sort_controls", "search", 11, "Sort Switcher (Relevance/Mushaf)", "ترتیب سوئچر (مطابقت/مصحف)", "Switch between Relevance & Mushaf order", "مطابقت یا مصحف ترتیب منتخب کریں", "format_list_numbered", "quran"),
    l3("search_recent", "search", 12, "Recent Searches History", "حالیہ تلاش کی فہرست", "Tap recent searches to re-run quickly", "پچھلی تلاش دوبارہ کھولیں", "history", "quran"),
    l3("search_popular", "search", 13, "Popular Topic Suggestions (12)", "مقبول موضوعات کی تجاویز", "Quick topic chips on empty search", "فوری موضوعات کے ۱۲ بٹن", "bolt", "quran"),
    l3("search_ayah_audio", "search_tab_ayahs", 1, "Inline Ayah Audio Play", "نتائج میں آیت آڈیو پلے", "Play Ayah directly inside search results", "تلاش نتائج میں براہِ راست تلاوت سنیں", "play_circle", "quran"),
    l3("search_ayah_bookmark", "search_tab_ayahs", 2, "Inline Ayah Bookmark", "نتائج میں آیت نشانی", "Star/bookmark Ayah from search card", "نتائج کارڈ سے آیت محفوظ کریں", "bookmarks", "quran"),
    l3("search_ayah_copy", "search_tab_ayahs", 3, "Inline Ayah Copy", "نتائج میں آیت کاپی", "Copy Ayah text from search result", "نتائج کارڈ سے آیت کاپی کریں", "assignment", "quran"),
    l3("search_ayah_open_mushaf", "search_tab_ayahs", 4, "Inline Open in 15-Line Mushaf", "نتائج سے ۱۵ سطری مصحف کھولیں", "Jump straight to Mushaf page", "تلاش سے سیدھے مصحف صفحہ پر جائیں", "auto_stories", "quran"),
    l3("duas_search", "duas_hub_tools", 1, "Search Masnoon Duas Bar", "مسنون دعائیں تلاش بار", "Search all Duas by keyword or need", "تمام مسنون دعائیں تلاش کریں", "search", "duas"),
    l3("duas_need_chips", "duas_hub_tools", 2, "Need-Based Filter Chips (5)", "ضرورت کے ۵ فلٹر بٹن", "Peace, Travel, Sleep, Healing & Protection", "سکون، سفر، نیند، شفا اور حفاظت", "tune", "duas"),
    l3("duas_karimah_spotlight", "duas_hub_tools", 3, "Ayat-e-Karimah Spotlight Banner", "آیتِ کریمہ نمایاں بینر", "Quick spotlight card for Ayat-e-Karimah", "آیتِ کریمہ کا نمایاں بینر", "auto_awesome", "duas"),
    l3("duas_reader_tools", "duas_hub_tools", 4, "Dua Card Actions (Audio/Save/Share)", "دعا کارڈ بٹن (آڈیو/محفوظ/شیئر)", "Control Listen, Bookmark, Copy & Share", "سنیں، محفوظ، کاپی اور شیئر کنٹرول", "widgets", "duas"),
    l3("dua_need_peace", "duas_need_chips", 1, "Peace & Relief Chip", "سکون فلٹر", "Duas for calm & anxiety relief", "قلبی سکون اور پریشانی کی دعائیں", "spa", "duas"),
    l3("dua_need_travel", "duas_need_chips", 2, "Travel & Safar Chip", "سفر فلٹر", "Duas for journeys & flights", "سفر اور سواری کی دعائیں", "flight", "duas"),
    l3("dua_need_sleep", "duas_need_chips", 3, "Sleep & Night Chip", "نیند فلٹر", "Bedtime & waking up duas", "سونے اور جاگنے کی دعائیں", "bedtime", "duas"),
    l3("dua_need_healing", "duas_need_chips", 4, "Healing & Shifa Chip", "شفا فلٹر", "Duas for health & visiting the sick", "بیماری اور شفا کی دعائیں", "favorite", "duas"),
    l3("dua_need_protection", "duas_need_chips", 5, "Protection Chip", "حفاظت فلٹر", "Shield & safety supplications", "حفاظت اور حصار کی دعائیں", "shield", "duas"),
    l3("dua_act_audio", "duas_reader_tools", 1, "Dua Audio Listen Button", "دعا آڈیو سنیں بٹن", "Play Arabic recitation for each Dua", "ہر دعا کی عربی آڈیو تلاوت", "play_circle", "duas"),
    l3("dua_act_bookmark", "duas_reader_tools", 2, "Bookmark Dua Button", "دعا محفوظ بٹن", "Save Dua to Saved Duas list", "دعا پسندیدہ میں محفوظ کریں", "bookmarks", "duas"),
    l3("dua_act_copy", "duas_reader_tools", 3, "Copy Dua Button", "دعا کاپی بٹن", "Copy Arabic & translation text", "دعا کا متن کاپی کریں", "assignment", "duas"),
    l3("dua_act_share", "duas_reader_tools", 4, "Share Dua Button", "دعا شیئر بٹن", "Share Dua with family or WhatsApp", "دعا آگے شیئر کریں", "forum", "duas"),
    l3("makruh_imsak", "timings_makruh", 1, "Imsak (Suhoor Caution)", "امساک (احتیاطِ سحری)", "Pre-Fajr Suhoor end caution time", "سحری کے اختتام کا احتیاطی وقت", "dark_mode", "salat"),
    l3("makruh_sunrise", "timings_makruh", 2, "Sunrise Makruh (Prohibited)", "طلوع مکروہ (ممنوع)", "Prohibited prayer window after sunrise", "طلوعِ آفتاب کا ممنوع وقت", "wb_sunny", "salat"),
    l3("makruh_ishraq", "timings_makruh", 3, "Ishraq / Duha Window", "اشراق و چاشت", "Voluntary Ishraq & Chasht window", "نمازِ اشراق اور چاشت کا وقت", "wb_sunny", "salat"),
    l3("makruh_zawal", "timings_makruh", 4, "Zawal / Istiwa (Makruh)", "زوال / استواء (مکروہ)", "Prohibited solar zenith window", "زوالِ آفتاب کا ممنوع وقت", "schedule", "salat"),
    l3("makruh_sunset", "timings_makruh", 5, "Sunset Makruh (Prohibited)", "غروب مکروہ (ممنوع)", "Prohibited prayer window before Maghrib", "غروبِ آفتاب کا ممنوع وقت", "bedtime", "salat"),
    l3("makruh_midnight", "timings_makruh", 6, "Islamic Midnight", "نصف شب شرعی", "Shariah midpoint between Maghrib & Fajr", "مغرب اور فجر کا شرعی نصف", "dark_mode", "salat"),
    l3("makruh_tahajjud", "timings_makruh", 7, "Last Third / Tahajjud", "آخری تہائی / تہجد", "Blessed last third of the night", "رات کا آخری تہائی اور وقتِ تہجد", "auto_awesome", "salat"),
    l3("qibla_style_emerald", "qibla_styles", 1, "Emerald Dial Style", "زمرد ڈیزائن", "Deep emerald luminous compass", "زمردی رنگ کا کمپاس", "explore", "salat"),
    l3("qibla_style_gold", "qibla_styles", 2, "Gold Dial Style", "سنہری ڈیزائن", "Burnished gold luxury compass", "سنہری انداز کا کمپاس", "explore", "salat"),
    l3("qibla_style_classic", "qibla_styles", 3, "Classic Astrolabe Style", "کلاسک ڈیزائن", "Traditional brass astrolabe dial", "روایتی کلاسک کمپاس", "explore", "salat"),
    l3("qibla_style_minimal", "qibla_styles", 4, "Minimal Halo Style", "سادہ ڈیزائن", "Clean minimal compass dial", "سادہ اور ہلکا کمپاس", "explore", "salat"),
    l3("masjid_flt_jumuah", "masjid_filters", 1, "Jumu'ah Filter Chip", "جمعہ فلٹر", "Filter masjids with Jumuah prayer", "جمعہ والی مساجد الگ کریں", "mosque", "salat"),
    l3("masjid_flt_wudu", "masjid_filters", 2, "Wudu Facility Filter Chip", "وضو خانہ فلٹر", "Filter masjids with Wudu area", "وضو خانے والی مساجد الگ کریں", "water_drop", "salat"),
    l3("masjid_flt_women", "masjid_filters", 3, "Women's Section Filter Chip", "خواتین کا حصہ فلٹر", "Filter masjids with sisters prayer hall", "خواتین حصے والی مساجد الگ کریں", "groups", "salat"),
    l3("qaza_pace_1", "qaza_progress_pace", 1, "1 Day / Day Pace", "روزانہ ۱ دن ہدف", "1 full Qaza day per day pace", "روزانہ ایک دن کی قضا", "schedule", "salat"),
    l3("qaza_pace_2", "qaza_progress_pace", 2, "2 Days / Day Pace", "روزانہ ۲ دن ہدف", "2 full Qaza days per day pace", "روزانہ دو دن کی قضا", "schedule", "salat"),
    l3("qaza_pace_3", "qaza_progress_pace", 3, "3 Days / Day Pace", "روزانہ ۳ دن ہدف", "3 full Qaza days per day pace", "روزانہ تین دن کی قضا", "schedule", "salat"),
    l3("qaza_pace_5", "qaza_progress_pace", 4, "5 Days / Day Pace", "روزانہ ۵ دن ہدف", "5 full Qaza days per day pace", "روزانہ پانچ دن کی قضا", "schedule", "salat"),
    l3("masaail_hub_search", "masaail_reference", 1, "Search Hanafi Masaail Bar", "مسائل تلاش بار", "Search all 684 Q&As from Masaail Hub", "تمام ۶۸۴ مسائل تلاش کریں", "search", "masaail"),
    l3("masaail_ref_ladder", "masaail_reference", 2, "8-Tier Types of Rulings Ladder", "احکام کی ۸ اقسام", "Fard, Wajib, Sunnah, Mustahab to Haram", "فرض، واجب، سنت سے حرام تک", "balance", "masaail"),
    l3("masaail_ref_glossary", "masaail_reference", 3, "24-Term Fiqh Glossary", "۲۴ فقہی اصطلاحات لغت", "Searchable Hanafi Fiqh terminology guide", "قابلِ تلاش فقہی اصطلاحات", "auto_stories", "masaail"),
    l3("sunnah_stg_qiyam", "msalat_51_sunnahs", 1, "Qiyam & Takbir (15)", "قیام و تکبیر (۱۵)", "15 Sunnahs of standing & opening Takbir", "قیام اور تکبیر کی ۱۵ سنتیں", "check", "masaail"),
    l3("sunnah_stg_ruku", "msalat_51_sunnahs", 2, "Ruku (7)", "رکوع (۷)", "7 Sunnahs of bowing in Ruku", "رکوع کی ۷ سنتیں", "check", "masaail"),
    l3("sunnah_stg_qawmah", "msalat_51_sunnahs", 3, "Qawmah (3)", "قومہ (۳)", "3 Sunnahs of standing after Ruku", "قومہ کی ۳ سنتیں", "check", "masaail"),
    l3("sunnah_stg_sajdah", "msalat_51_sunnahs", 4, "Sajdah (10)", "سجدہ (۱۰)", "10 Sunnahs of prostration", "سجدہ کی ۱۰ سنتیں", "check", "masaail"),
    l3("sunnah_stg_jalsah", "msalat_51_sunnahs", 5, "Jalsah (5)", "جلسہ (۵)", "5 Sunnahs of sitting between Sajdahs", "جلسہ کی ۵ سنتیں", "check", "masaail"),
    l3("sunnah_stg_qadah", "msalat_51_sunnahs", 6, "Qa'dah & Tashahhud (7)", "قعدہ و تشہد (۷)", "7 Sunnahs of final sitting", "قعدہ اور تشہد کی ۷ سنتیں", "check", "masaail"),
    l3("sunnah_stg_salam", "msalat_51_sunnahs", 7, "Salam (4)", "سلام (۴)", "4 Sunnahs of concluding Salah", "سلام پھیرنے کی ۴ سنتیں", "check", "masaail"),
    l3("bay_home_continue", "bayanaat_home", 1, "Continue Watching Shelf", "دیکھنا جاری رکھیں پٹی", "Resume recently watched Bayanaat", "ادھورے بیانات دوبارہ دیکھیں", "history", "bayanaat"),
    l3("bay_home_featured", "bayanaat_home", 2, "Featured Latest Bayan Hero", "نمایاں تازہ ترین بیان", "Top spotlight video card on Home tab", "ہوم ٹیب کا نمایاں بیان کارڈ", "play_circle", "bayanaat"),
    l3("bay_home_latest", "bayanaat_home", 3, "Latest Bayanaat Shelf", "تازہ ترین بیانات پٹی", "Horizontal shelf of latest full talks", "تازہ ترین مکمل بیانات", "podcasts", "bayanaat"),
    l3("bay_home_shorts", "bayanaat_home", 4, "Shorts Vertical Shelf", "مختصر کلپس پٹی", "9:16 vertical short clips strip", "مختصر ویڈیو کلپس کی پٹی", "bolt", "bayanaat"),
    l3("bay_home_live", "bayanaat_home", 5, "Live Majalis Shelf", "لائیو مجالس پٹی", "Recent live stream recordings shelf", "لائیو مجالس کی ریکارڈنگز", "podcasts", "bayanaat"),
    l3("bay_home_popular", "bayanaat_home", 6, "Popular Bayanaat Shelf", "مقبول بیانات پٹی", "Most viewed talks shelf", "سب سے زیادہ دیکھے گئے بیانات", "auto_awesome", "bayanaat"),
    l3("bay_home_series", "bayanaat_home", 7, "Featured Series Shelf", "منتخب سلسلے پٹی", "Curated playlists shelf on Home tab", "منتخب بیانات کے سلسلے", "layers", "bayanaat"),
    l3("bay_topic_juma", "bayanaat_videos", 1, "Juma Bayanat Filter", "جمعہ بیانات فلٹر", "Filter Friday sermon bayanaat", "جمعہ کے بیانات الگ کریں", "mosque", "bayanaat"),
    l3("bay_topic_ramzan", "bayanaat_videos", 2, "Ramzan & I'tikaf Filter", "رمضان و اعتکاف فلٹر", "Filter Ramadan & Itikaf bayanaat", "رمضان اور اعتکاف کے بیانات", "dark_mode", "bayanaat"),
    l3("bay_topic_tasawwuf", "bayanaat_videos", 3, "Tasawwuf & Islah Filter", "تصوف و اصلاح فلٹر", "Filter spiritual purification talks", "تصوف اور اصلاحِ نفس کے بیانات", "spa", "bayanaat"),
    l3("bay_topic_dua", "bayanaat_videos", 4, "Dua & Zikr Filter", "دعا و ذکر فلٹر", "Filter Dua & Zikr bayanaat", "دعا اور ذکر کے بیانات", "volunteer_activism", "bayanaat"),
    l3("bay_topic_safar", "bayanaat_videos", 5, "Safar Series Filter", "سفر کے بیانات فلٹر", "Filter travel & tour bayanaat", "اسفار کے بیانات", "flight", "bayanaat"),
    l3("bay_topic_english", "bayanaat_videos", 6, "English Bayanaat Filter", "انگریزی بیانات فلٹر", "Filter English-language talks", "انگریزی زبان کے بیانات", "auto_stories", "bayanaat"),
    l3("bay_lib_history", "bayanaat_library", 1, "Recent History Sub-Tab", "حالیہ فہرست ٹیب", "Recently watched bayanaat", "حال ہی میں دیکھے گئے بیانات", "history", "bayanaat"),
    l3("bay_lib_watchlater", "bayanaat_library", 2, "Saved (Watch Later) Sub-Tab", "محفوظ فہرست ٹیب", "Saved talks for later listening", "بعد میں سننے کے لیے محفوظ", "bookmarks", "bayanaat"),
    l3("bay_lib_liked", "bayanaat_library", 3, "Favorites Sub-Tab", "پسندیدہ فہرست ٹیب", "Liked / favorited bayanaat", "پسندیدہ بیانات کی فہرست", "favorite", "bayanaat"),
    l3("bay_lib_queue", "bayanaat_library", 4, "Play Next Queue Sub-Tab", "اگلی فہرست ٹیب", "Queued bayanaat to play next", "آگے چلنے والے بیانات کی قطار", "format_list_numbered", "bayanaat"),
    l3("hundi_fund_sadaqa", "hundi_funds", 1, "Sadaqa Fund", "صدقہ شعبہ", "General voluntary Sadaqa fund", "نفلی صدقہ کا شعبہ", "volunteer_activism", "hundi"),
    l3("hundi_fund_ahdiya", "hundi_funds", 2, "Ahdiya Fund", "اہدیہ شعبہ", "Ahdiya / gift contribution fund", "اہدیہ کا شعبہ", "favorite", "hundi"),
    l3("hundi_fund_zakaat", "hundi_funds", 3, "Zakaat Fund", "زکوٰۃ شعبہ", "Obligatory Zakaat fund", "فرض زکوٰۃ کا شعبہ", "balance", "hundi"),
    l3("hundi_fund_khankah", "hundi_funds", 4, "Khanqah Fund", "خانقاہ شعبہ", "Khanqah maintenance & hospitality", "خانقاہ کی ضروریات کا شعبہ", "mosque", "hundi"),
    l3("hundi_fund_madrasa", "hundi_funds", 5, "Madrasa Fund", "مدرسہ شعبہ", "Madrasa students & education fund", "مدرسہ اور طلبہ کا شعبہ", "school", "hundi"),
    l3("pay_channel_upi", "hundi_payment_channels", 1, "UPI / Instant Pay Channel", "یو پی آئی (فوری ادائیگی)", "UPI QR code, ID copy & UPI app deep link", "یو پی آئی کیو آر کوڈ اور لنک", "bolt", "hundi"),
    l3("pay_channel_card", "hundi_payment_channels", 2, "Online Card Channel", "آن لائن کارڈ ادائیگی", "Visa, Mastercard, Apple Pay & RuPay", "آن لائن کارڈ کے ذریعے ادائیگی", "verified", "hundi"),
    l3("pay_channel_bank", "hundi_payment_channels", 3, "Bank / PayID Transfer Channel", "بینک / پے آئی ڈی منتقلی", "Direct bank account, IFSC & PayID details", "براہِ راست بینک اکاؤنٹ تفصیلات", "balance", "hundi"),
    l3("hundi_cur_inr", "hundi_currencies", 1, "Indian Rupee (INR)", "بھارتی روپیہ (INR)", "Track & send Sadaqa in INR", "بھارتی روپے میں حساب", "savings", "hundi"),
    l3("hundi_cur_usd", "hundi_currencies", 2, "US Dollar (USD)", "امریکی ڈالر (USD)", "Track & send Sadaqa in USD", "امریکی ڈالر میں حساب", "savings", "hundi"),
    l3("hundi_cur_sar", "hundi_currencies", 3, "Saudi Riyal (SAR)", "سعودی ریال (SAR)", "Track & send Sadaqa in SAR", "سعودی ریال میں حساب", "savings", "hundi"),
    l3("hundi_occ_daily", "hundi_occasions", 1, "Daily Sadaqa", "روزانہ صدقہ", "Everyday morning Sadaqa intention", "روزمرہ صدقے کی نیت", "wb_sunny", "hundi"),
    l3("hundi_occ_grateful", "hundi_occasions", 2, "Feeling Grateful / Niyamat", "شکرگزاری / نعمت پر", "Sadaqa in gratitude for blessings", "نعمت اور شکرگزاری پر صدقہ", "auto_awesome", "hundi"),
    l3("hundi_occ_happy", "hundi_occasions", 3, "Happy Occasion", "خوشی کے موقع پر", "Sadaqa on joyful moments", "خوشی کے موقع پر صدقہ", "favorite", "hundi"),
    l3("hundi_occ_good_news", "hundi_occasions", 4, "Good News", "خوشخبری پر", "Sadaqa on receiving good news", "خوشخبری ملنے پر صدقہ", "campaign", "hundi"),
    l3("hundi_occ_before_ibadah", "hundi_occasions", 5, "Before Doing Ibadah", "عبادت سے پہلے", "Sadaqa before worship or prayer", "عبادت سے پہلے صدقہ", "mosque", "hundi"),
    l3("hundi_occ_travelling", "hundi_occasions", 6, "Travelling (Before Safar)", "سفر سے پہلے", "Sadaqa for safe journey", "سفر میں حفاظت کے لیے صدقہ", "flight", "hundi"),
    l3("hundi_occ_sickness", "hundi_occasions", 7, "During Sickness (Shifa)", "بیماری و شفا کے لیے", "Sadaqa for healing & recovery", "بیماری سے شفا کے لیے صدقہ", "favorite", "hundi"),
    l3("hundi_occ_sad", "hundi_occasions", 8, "Sad / Difficult News", "غم / افسوسناک خبر پر", "Sadaqa to ward off hardship", "غم اور مصیبت ٹالنے کا صدقہ", "shield", "hundi"),
    l3("hundi_occ_feeling_low", "hundi_occasions", 9, "Feeling Low / Anxiety", "دل اداس / پریشانی میں", "Sadaqa for ease & comfort of heart", "پریشانی اور بے چینی میں صدقہ", "spa", "hundi"),
    l3("hundi_tab_pending", "hundi_history_tabs", 1, "In Hundi (Pending) Tab", "ہنڈی میں (بقایا) ٹیب", "Entries waiting to be sent to RG", "ہنڈی میں جمع شدہ صدقات", "savings", "hundi"),
    l3("hundi_tab_transfers", "hundi_history_tabs", 2, "Sent History & Receipts Tab", "بھیجی گئی تاریخ و رسیدیں", "Past transfers & digital receipts", "منتقل شدہ صدقات اور رسیدیں", "history", "hundi"),
    l3("nw_city_picker", "home_namaz_widget", 1, "City Picker Button", "شہر منتخب کریں بٹن", "Tap city name on Prayer Bar to switch city", "نماز بار پر شہر تبدیل کریں", "explore", "salat"),
    l3("nw_qibla_btn", "home_namaz_widget", 2, "Qibla Degree Shortcut", "قبلہ سمت شارٹ کٹ", "Quick Qibla degree pill on Prayer Bar", "نماز بار پر قبلہ سمت لنک", "explore", "salat"),
    l3("nw_madhab_pill", "home_namaz_widget", 3, "Hanafi / Shafi School Pill", "حنفی / شافعی بٹن", "Asr calculation school pill on Prayer Bar", "فقہی مسلک تبدیل کرنے کا بٹن", "balance", "salat"),
    l3("nw_countdown_pill", "home_namaz_widget", 4, "Live Next-Prayer Countdown", "اگلی نماز الٹی گنتی", "Golden live countdown pill on Prayer Bar", "اگلی نماز کا باقی وقت", "schedule", "salat"),
    l3("nw_makruh_strip", "home_namaz_widget", 5, "Makruh Caution Strip", "مکروہ وقت انتباہ پٹی", "Amber warning during prohibited prayer times", "مکروہ اوقات میں تنبیہی پٹی", "wb_sunny", "salat"),
    l3("rem_wuquf_dil", "home_reminder_panel", 1, "Wuquf-e-Qalbi Reminder", "وقوفِ قلبی یاددہانی", "Gentle heart-awareness reminder card on Home", "ہوم پر وقوفِ قلبی کی یاددہانی", "favorite", "mamulat"),
    l3("rem_nafl_salat", "home_reminder_panel", 2, "Nafl Salat Reminder", "نفل نماز یاددہانی", "Ishraq, Chasht, Awwabin & Tahajjud reminder", "اشراق، چاشت، اوابین اور تہجد کی یاددہانی", "mosque", "salat"),
    l3("rem_fajr_sadaqa", "home_reminder_panel", 3, "Fajr Sadaqa Reminder", "فجر صدقہ یاددہانی", "Morning Sadaqa reminder linked to Digital Hundi", "فجر کے بعد صدقہ کی یاددہانی", "wb_sunny", "hundi"),
    l3("rem_morning_azkar", "home_reminder_panel", 4, "Morning Azkar Reminder", "صبح کے اذکار یاددہانی", "Prompt to complete Morning Azkar after Fajr", "فجر کے بعد صبح کے اذکار کی یاددہانی", "wb_sunny", "zikr"),
    l3("rem_evening_azkar", "home_reminder_panel", 5, "Evening Azkar Reminder", "شام کے اذکار یاددہانی", "Prompt to complete Evening Azkar after Asr/Maghrib", "عصر یا مغرب کے بعد شام کے اذکار کی یاددہانی", "bedtime", "zikr"),
    l3("mstat_muraqaba", "home_mamulat_status_panel", 1, "Muraqaba Status", "مراقبہ اسٹیٹس", "Today's Muraqaba progress inside Status Panel", "اسٹیٹس پینل میں آج کے مراقبہ کی صورتحال", "self_improvement", "mamulat"),
    l3("mstat_tasbiyat", "home_mamulat_status_panel", 2, "Tasbihat Status", "تسبیحات اسٹیٹس", "Today's Tasbihat completion inside Status Panel", "اسٹیٹس پینل میں تسبیحات کی تکمیل", "spa", "mamulat"),
    l3("mstat_tilawat", "home_mamulat_status_panel", 3, "Tilawat Status", "تلاوت اسٹیٹس", "Today's Quran Tilawat status inside Status Panel", "اسٹیٹس پینل میں تلاوتِ قرآن کی صورتحال", "menu_book", "mamulat"),
    l3("mstat_azkar_wazaif", "home_mamulat_status_panel", 4, "Azkar & Wazaif Status", "اذکار و وظائف اسٹیٹس", "Morning & Evening Azkar status inside Status Panel", "اسٹیٹس پینل میں صبح و شام کے اذکار کی صورتحال", "brightness_7", "zikr"),
    l3("mstat_rabta_monthly", "home_mamulat_status_panel", 5, "Monthly Rabta Status", "ماہانہ ربط اسٹیٹس", "Monthly Rabt-e-Shaikh recency badge inside Status Panel", "اسٹیٹس پینل میں ماہانہ ربطِ شیخ کی صورتحال", "account_tree", "mamulat"),
    l3("qa_btn_muraqaba", "home_quick_access", 1, "Quick Access: Muraqabah", "فوری رسائی: مراقبہ", "One-tap Muraqabah shortcut on Home", "ہوم سے مراقبہ کھولیں", "self_improvement", "mamulat"),
    l3("qa_btn_hundi", "home_quick_access", 2, "Quick Access: Digital Hundi", "فوری رسائی: ڈیجیٹل ہنڈی", "One-tap Digital Hundi shortcut on Home", "ہوم سے ڈیجیٹل ہنڈی کھولیں", "savings", "hundi"),
    l3("qa_btn_report", "home_quick_access", 3, "Quick Access: My Report", "فوری رسائی: میری رپورٹ", "One-tap My Report shortcut on Home", "ہوم سے میری رپورٹ کھولیں", "assignment", "mamulat"),
    l3("qa_btn_inbox", "home_quick_access", 4, "Quick Access: Inbox", "فوری رسائی: ان باکس", "One-tap Inbox shortcut on Home", "ہوم سے ان باکس کھولیں", "mail", "announcements"),
    l3("qa_customize_wheel", "home_quick_access", 5, "Customize Quick Wheel", "فوری وہیل ترتیب دیں", "Let members pick custom shortcuts on Quick Access wheel", "صارفین کو فوری رسائی وہیل ترتیب دینے کی سہولت", "tune", "zikr"),
    l3("offline_pack_core", "offline_manager", 1, "Core App & 15-Line Mushaf Pack", "بنیادی ایپ اور مصحف پیک", "Core shell & offline 15-Line Mushaf pages", "بنیادی ایپ اور مصحف ڈاؤن لوڈ", "auto_stories", "quran"),
    l3("offline_pack_surahs", "offline_manager", 2, "All 114 Surahs Text Pack", "مکمل ۱۱۴ سورتیں پیک", "Complete Arabic, Urdu & English Quran text", "مکمل قرآن متن آف لائن", "menu_book", "quran"),
    l3("offline_pack_tafsirs", "offline_manager", 3, "Tafsir Commentary Pack", "تفسیرِ قرآن پیک", "Ma'ariful Qur'an & Ibn Kathir offline", "معارف القرآن اور ابنِ کثیر آف لائن", "school", "quran"),
    l3("offline_pack_topics", "offline_manager", 4, "Wazaif, Duas & Masaail Pack", "وظائف، دعائیں اور مسائل پیک", "All Awrad, Khatmat, Duas & Masaail data", "تمام وظائف اور دعائیں آف لائن", "volunteer_activism", "duas"),
    l3("offline_pack_audio", "offline_manager", 5, "Dua & Zikr Audio Pack", "دعا اور ذکر آڈیو پیک", "Offline voice guidance & Masnoon audio", "دعا، ذکر اور مراقبہ آڈیو آف لائن", "play_circle", "zikr"),
    l3("offline_pack_qaida", "offline_manager", 6, "Noorani Qaidah & Search Pack", "نورانی قاعدہ اور تلاش پیک", "Offline Qaida lessons & search index", "نورانی قاعدہ اور تلاش انڈیکس", "school", "quran"),
    l3("sq_ask_topics", "sulooq_ask", 1, "Sulooq Topic Chips (6)", "سلوک کے ۶ موضوعات", "Tag question by Muraqaba, Ashghaal, Rabta", "سوال کا موضوع منتخب کریں", "layers", "majlis_shaik"),
    l3("sq_ask_wa_send", "sulooq_ask", 2, "Send via WhatsApp (Rabta)", "واٹس ایپ پر بھیجیں بٹن", "Save & send Sulooq question via WhatsApp", "سوال محفوظ کر کے واٹس ایپ پر بھیجیں", "forum", "majlis_shaik"),
    l3("sq_ask_saved_list", "sulooq_ask", 3, "Saved Sulooq Questions List", "محفوظ سلوک سوالات فہرست", "Personal list of past Sulooq questions", "سابقہ محفوظ کردہ سوالات دیکھیں", "history", "majlis_shaik"),
    l3("sq_ask_faq_targeeb", "sulooq_ask", 4, "Read FAQs Before Asking Prompt", "سوال سے پہلے عام سوالات کی ترغیب", "Encourages checking Saalik FAQs before sending a question", "سوال بھیجنے سے پہلے عام سوالات پڑھنے کی ترغیب", "quiz", "majlis_shaik"),
    l3("sfaq_cat_start", "sulooq_faqs", 1, "Starting & Sabaq FAQs", "آغاز اور سبق سوالات", "Questions on starting the Naqshbandi path", "آغازِ سلوک اور سبق کے سوالات", "spa", "majlis_shaik"),
    l3("sfaq_cat_muraqaba", "sulooq_faqs", 2, "Muraqaba & Lataif FAQs", "مراقبہ اور لطائف سوالات", "Questions on Lataif & sitting practice", "مراقبہ اور لطائف سے متعلق سوالات", "self_improvement", "majlis_shaik"),
    l3("sfaq_cat_thoughts", "sulooq_faqs", 3, "Thoughts & Distractions FAQs", "خیالات اور وساوس سوالات", "Guidance on stray thoughts during Zikr", "دورانِ ذکر خیالات کے متعلق رہنمائی", "auto_awesome", "majlis_shaik"),
    l3("sfaq_cat_ashghaal", "sulooq_faqs", 4, "Pas-e-Anfas & Ashghaal FAQs", "پاسِ انفاس اور اشغال سوالات", "Questions on breath & Ashghaal methods", "پاسِ انفاس اور اشغال کے سوالات", "auto_stories", "majlis_shaik"),
    l3("sfaq_cat_routine", "sulooq_faqs", 5, "Travel, Illness & Routine FAQs", "سفر، بیماری اور معمولات", "Maintaining Ma'mulat during travel or illness", "سفر و بیماری میں معمولات کے سوالات", "flight", "majlis_shaik"),
    l3("sfaq_cat_rabta", "sulooq_faqs", 6, "Rabta & Digital Parchi", "ربط اور ڈیجیٹل پرچی", "Questions on Rabta & Digital Parchi", "ربطِ شیخ اور ڈیجیٹل پرچی کے سوالات", "groups", "majlis_shaik"),
    l3("help_app_tour", "help_center", 1, "Guided 6-Step App Tour", "ایپ کا ۶ مراحل تعارف", "Interactive walkthrough tour of Al-Ehsan", "الاحسان ایپ کا انٹرایکٹو تعارف", "explore", "masaail"),
    l3("help_quick_faqs", "help_center", 2, "Quick Help FAQs", "عام سوالات کے فوری جوابات", "Common how-to answers inside Help Center", "ایپ استعمال کے فوری جوابات", "quiz", "masaail"),
    l3("help_support_card", "help_center", 3, "Support & Contact Card", "سپورٹ اور رابطہ کارڈ", "Report Issue & Email Support buttons", "غلطی رپورٹ اور ای میل سپورٹ", "forum", "masaail")
    // END_FINAL_LEAF_ADDITIONS
  ];

  var BY_ID = {};
  var CHILDREN_BY_PARENT = {};
  var ROUTE_TO_SPECIFIC = {};
  var ROUTE_TO_SECTION = {};
  for (var ci = 0; ci < CATALOG.length; ci++) {
    var cm = CATALOG[ci];
    BY_ID[cm.id] = cm;
    if (cm.parent) {
      if (!CHILDREN_BY_PARENT[cm.parent]) CHILDREN_BY_PARENT[cm.parent] = [];
      CHILDREN_BY_PARENT[cm.parent].push(cm);
    }
    for (var ri = 0; ri < cm.routes.length; ri++) {
      var rt = cm.routes[ri];
      if (cm.group === 'sections') {
        ROUTE_TO_SECTION[rt] = cm.id;
      } else if (!ROUTE_TO_SPECIFIC[rt]) {
        ROUTE_TO_SPECIFIC[rt] = cm.id;
      }
    }
  }

  function getChildren(parentId) {
    return (parentId && CHILDREN_BY_PARENT[parentId]) ? CHILDREN_BY_PARENT[parentId].slice() : [];
  }

  function hasChildren(id) {
    return Boolean(id && CHILDREN_BY_PARENT[id] && CHILDREN_BY_PARENT[id].length > 0);
  }

  function getAncestors(id) {
    var chain = [];
    var seen = {};
    var cur = BY_ID[id];
    while (cur && cur.parent && !seen[cur.parent]) {
      seen[cur.parent] = true;
      var p = BY_ID[cur.parent];
      if (!p) break;
      chain.unshift(p);
      cur = p;
    }
    return chain;
  }

  function isDescendantOf(meta, ancestorId) {
    if (!meta || !ancestorId) return false;
    var cur = meta.parent;
    var depth = 0;
    while (cur && depth < 12) {
      if (cur === ancestorId) return true;
      var p = BY_ID[cur];
      cur = p ? p.parent : '';
      depth++;
    }
    return false;
  }

  function getDescendants(ancestorId) {
    if (!ancestorId) return [];
    var out = [];
    for (var i = 0; i < CATALOG.length; i++) {
      if (isDescendantOf(CATALOG[i], ancestorId)) out.push(CATALOG[i]);
    }
    return out;
  }

  function getBreadcrumb(id, lang) {
    var meta = BY_ID[id];
    if (!meta) return id;
    var anc = getAncestors(id);
    var isU = lang === 'ur';
    var parts = [];
    for (var i = 0; i < anc.length; i++) {
      parts.push(isU ? anc[i].titleUr : anc[i].titleEn);
    }
    parts.push(isU ? meta.titleUr : meta.titleEn);
    return parts.join(' > ');
  }

  var PROTECTED_ROUTES = {
    home: true,
    admin: true,
    settings: true,
    'settings-advanced': true,
    profile: true,
    'app-info': true
  };

  var DAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var DAY_NAMES_UR = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];
  var WEEKDAY_MAP = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function defaultSchedule(tz) {
    return {
      enabled: false,
      mode: 'show_during',
      timezone: tz || DEFAULT_TZ,
      startAt: '',
      endAt: '',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      dailyStart: '',
      dailyEnd: ''
    };
  }

  function defaultEntry(meta) {
    return {
      id: meta.id,
      order: meta.order,
      visible: meta.defaultVisible !== false,
      titleEn: '',
      titleUr: '',
      subEn: '',
      subUr: '',
      audience: 'all',
      noticeEn: '',
      noticeUr: '',
      schedule: defaultSchedule(DEFAULT_TZ)
    };
  }

  function buildDefaultConfig() {
    var features = {};
    for (var i = 0; i < CATALOG.length; i++) {
      features[CATALOG[i].id] = defaultEntry(CATALOG[i]);
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      revision: 1,
      defaultTimezone: DEFAULT_TZ,
      features: features
    };
  }

  function cloneSchedule(s, fallbackTz) {
    var def = defaultSchedule(fallbackTz);
    if (!s || typeof s !== 'object') return def;
    var days = Array.isArray(s.daysOfWeek) && s.daysOfWeek.length
      ? s.daysOfWeek.filter(function (d) { return Number.isInteger(Number(d)) && Number(d) >= 0 && Number(d) <= 6; }).map(Number)
      : [0, 1, 2, 3, 4, 5, 6];
    if (!days.length) days = [0, 1, 2, 3, 4, 5, 6];
    return {
      enabled: Boolean(s.enabled === true),
      mode: s.mode === 'hide_during' ? 'hide_during' : 'show_during',
      timezone: (typeof s.timezone === 'string' && s.timezone.trim()) ? s.timezone.trim() : def.timezone,
      startAt: typeof s.startAt === 'string' ? s.startAt.trim().slice(0, 16) : '',
      endAt: typeof s.endAt === 'string' ? s.endAt.trim().slice(0, 16) : '',
      daysOfWeek: days,
      dailyStart: typeof s.dailyStart === 'string' ? s.dailyStart.trim().slice(0, 5) : '',
      dailyEnd: typeof s.dailyEnd === 'string' ? s.dailyEnd.trim().slice(0, 5) : ''
    };
  }

  function normalizeConfig(raw) {
    var def = buildDefaultConfig();
    if (!raw || typeof raw !== 'object') return def;
    var tz = (typeof raw.defaultTimezone === 'string' && raw.defaultTimezone.trim()) ? raw.defaultTimezone.trim() : DEFAULT_TZ;
    var incoming = raw.features && typeof raw.features === 'object' ? raw.features : {};
    if (Array.isArray(raw.features)) {
      incoming = {};
      for (var k = 0; k < raw.features.length; k++) {
        if (raw.features[k] && raw.features[k].id) incoming[raw.features[k].id] = raw.features[k];
      }
    }
    var outFeatures = {};
    var isLegacyV3 = Number(raw.schemaVersion || 1) < SCHEMA_VERSION;
    for (var i = 0; i < CATALOG.length; i++) {
      var meta = CATALOG[i];
      var src = incoming[meta.id];
      if (!src || typeof src !== 'object') {
        outFeatures[meta.id] = defaultEntry(meta);
        outFeatures[meta.id].schedule.timezone = tz;
      } else {
        var ord = Number(src.order);
        var defaultVis = meta.defaultVisible !== false;
        var resolvedVis = src.visible !== undefined ? Boolean(src.visible) : defaultVis;
        if (isLegacyV3 && !defaultVis && resolvedVis === true && !src.titleEn && !src.titleUr && !(src.schedule && src.schedule.enabled)) {
          resolvedVis = false;
        }
        outFeatures[meta.id] = {
          id: meta.id,
          order: Number.isInteger(ord) && ord >= 1 && ord <= 1000 ? ord : meta.order,
          visible: resolvedVis,
          titleEn: typeof src.titleEn === 'string' ? src.titleEn.trim().slice(0, 80) : '',
          titleUr: typeof src.titleUr === 'string' ? src.titleUr.trim().slice(0, 100) : '',
          subEn: typeof src.subEn === 'string' ? src.subEn.trim().slice(0, 120) : '',
          subUr: typeof src.subUr === 'string' ? src.subUr.trim().slice(0, 140) : '',
          audience: (src.audience === 'mashaikh' || src.audience === 'admin') ? src.audience : 'all',
          noticeEn: typeof src.noticeEn === 'string' ? src.noticeEn.trim().slice(0, 200) : '',
          noticeUr: typeof src.noticeUr === 'string' ? src.noticeUr.trim().slice(0, 240) : '',
          schedule: cloneSchedule(src.schedule, tz)
        };
      }
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      revision: Math.max(1, Number(raw.revision) || 1),
      defaultTimezone: tz,
      updatedAt: raw.updatedAt || null,
      updatedBy: raw.updatedBy || '',
      features: outFeatures
    };
  }

  function cloneConfig(cfg) {
    return normalizeConfig(JSON.parse(JSON.stringify(cfg || buildDefaultConfig())));
  }

  var activeConfig = buildDefaultConfig();
  var lastRefreshMs = 0;
  var inflightRefresh = null;

  (function loadCached() {
    try {
      var raw = global.localStorage ? global.localStorage.getItem(CACHE_KEY) : null;
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          activeConfig = normalizeConfig(parsed);
        }
      }
    } catch (_err) {
      // Storage may be restricted in private browsing; defaults remain active
    }
  })();

  function saveCache(cfg) {
    try {
      if (global.localStorage) {
        // Store compact non-default overrides in localStorage so storage stays tiny & fast
        var compact = {};
        var tz = cfg.defaultTimezone || DEFAULT_TZ;
        for (var i = 0; i < CATALOG.length; i++) {
          var meta = CATALOG[i];
          var cur = cfg.features && cfg.features[meta.id];
          if (!cur) continue;
          var s = cur.schedule || {};
          var defaultVis = meta.defaultVisible !== false;
          if (
            cur.order !== meta.order || cur.visible !== defaultVis ||
            cur.titleEn || cur.titleUr || cur.subEn || cur.subUr ||
            (cur.audience && cur.audience !== 'all') ||
            cur.noticeEn || cur.noticeUr || s.enabled ||
            (s.timezone && s.timezone !== tz)
          ) {
            compact[meta.id] = cur;
          }
        }
        global.localStorage.setItem(CACHE_KEY, JSON.stringify({
          schemaVersion: SCHEMA_VERSION,
          revision: cfg.revision,
          defaultTimezone: tz,
          updatedAt: cfg.updatedAt || null,
          features: compact
        }));
      }
    } catch (_err) {
      // Non-fatal when storage quota or private mode blocks persistence
    }
  }

  function pad2(n) {
    return n < 10 ? ('0' + n) : String(n);
  }

  var WALL_FMT_CACHE = Object.create(null);
  var WALL_FMT_CACHE_COUNT = 0;

  function getWallParts(dateObj, tz) {
    var d = dateObj instanceof Date ? dateObj : new Date(dateObj || Date.now());
    if (isNaN(d.getTime())) d = new Date();
    if (!tz || tz === 'local') {
      var y = d.getFullYear();
      var mo = d.getMonth() + 1;
      var da = d.getDate();
      var hr = d.getHours();
      var mi = d.getMinutes();
      return {
        wall: y + '-' + pad2(mo) + '-' + pad2(da) + 'T' + pad2(hr) + ':' + pad2(mi),
        dow: d.getDay(),
        minutes: hr * 60 + mi
      };
    }
    try {
      var fmt = WALL_FMT_CACHE[tz];
      if (!fmt) {
        fmt = new Intl.DateTimeFormat('en-US', {
          timeZone: tz,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          weekday: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23'
        });
        if (WALL_FMT_CACHE_COUNT < 64) {
          WALL_FMT_CACHE[tz] = fmt;
          WALL_FMT_CACHE_COUNT++;
        }
      }
      var parts = fmt.formatToParts(d);
      var map = {};
      for (var i = 0; i < parts.length; i++) {
        map[parts[i].type] = parts[i].value;
      }
      var h = parseInt(map.hour, 10);
      if (isNaN(h) || h === 24) h = 0;
      var m = parseInt(map.minute, 10) || 0;
      var dow = Object.prototype.hasOwnProperty.call(WEEKDAY_MAP, map.weekday) ? WEEKDAY_MAP[map.weekday] : d.getDay();
      return {
        wall: map.year + '-' + map.month + '-' + map.day + 'T' + pad2(h) + ':' + pad2(m),
        dow: dow,
        minutes: h * 60 + m
      };
    } catch (_err) {
      return getWallParts(d, 'local');
    }
  }

  function parseHHMM(str) {
    if (typeof str !== 'string' || !/^\d{2}:\d{2}$/.test(str)) return -1;
    var p = str.split(':');
    return (parseInt(p[0], 10) * 60) + parseInt(p[1], 10);
  }

  function evaluateSchedule(schedule, nowDate) {
    if (!schedule || !schedule.enabled) {
      return { active: true, inWindow: true, scheduled: false };
    }
    var parts = getWallParts(nowDate || new Date(), schedule.timezone || activeConfig.defaultTimezone || DEFAULT_TZ);
    var inWindow = true;

    if (schedule.startAt && parts.wall < schedule.startAt) {
      inWindow = false;
    }
    if (inWindow && schedule.endAt && parts.wall > schedule.endAt) {
      inWindow = false;
    }

    if (inWindow) {
      var days = Array.isArray(schedule.daysOfWeek) && schedule.daysOfWeek.length
        ? schedule.daysOfWeek
        : [0, 1, 2, 3, 4, 5, 6];
      var sMin = parseHHMM(schedule.dailyStart);
      var eMin = parseHHMM(schedule.dailyEnd);

      if (sMin >= 0 && eMin >= 0) {
        if (sMin <= eMin) {
          if (days.indexOf(parts.dow) === -1 || parts.minutes < sMin || parts.minutes > eMin) {
            inWindow = false;
          }
        } else {
          var prevDow = (parts.dow + 6) % 7;
          var inLatePart = parts.minutes >= sMin && days.indexOf(parts.dow) !== -1;
          var inEarlyPart = parts.minutes <= eMin && days.indexOf(prevDow) !== -1;
          if (!inLatePart && !inEarlyPart) {
            inWindow = false;
          }
        }
      } else if (days.indexOf(parts.dow) === -1) {
        inWindow = false;
      }
    }

    var active = schedule.mode === 'hide_during' ? !inWindow : inWindow;
    return { active: active, inWindow: inWindow, scheduled: true };
  }

  function formatTime12(hhmm) {
    var mins = parseHHMM(hhmm);
    if (mins < 0) return '';
    var h24 = Math.floor(mins / 60);
    var m = mins % 60;
    var suffix = h24 >= 12 ? 'PM' : 'AM';
    var h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    return h12 + (m ? (':' + pad2(m)) : '') + ' ' + suffix;
  }

  function formatShortDate(wallStr) {
    if (!wallStr || wallStr.length < 10) return '';
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var mo = parseInt(wallStr.slice(5, 7), 10) - 1;
    var da = parseInt(wallStr.slice(8, 10), 10);
    var t = wallStr.length >= 16 ? formatTime12(wallStr.slice(11, 16)) : '';
    var out = (months[mo] || '') + ' ' + da;
    if (t && wallStr.slice(11, 16) !== '00:00' && wallStr.slice(11, 16) !== '23:59') {
      out += ', ' + t;
    }
    return out;
  }

  function describeDays(days, isUr) {
    if (!Array.isArray(days) || days.length === 0 || days.length === 7) return '';
    var names = isUr ? DAY_NAMES_UR : DAY_NAMES_EN;
    if (days.length === 1 && days[0] === 5) return isUr ? 'صرف جمعہ' : 'Fridays';
    var sorted = days.slice().sort(function (a, b) { return a - b; });
    if (sorted.join(',') === '1,2,3,4,5') return isUr ? 'پیر تا جمعہ' : 'Mon - Fri';
    if (sorted.join(',') === '0,6') return isUr ? 'ہفتہ اور اتوار' : 'Weekends';
    return sorted.map(function (d) { return names[d] || ''; }).filter(Boolean).join(', ');
  }

  function describeSchedule(entry, lang, nowDate) {
    var isUr = lang === 'ur';
    if (!entry || entry.visible === false) {
      return {
        tone: 'hidden',
        pill: isUr ? 'پوشیدہ' : 'Hidden',
        detail: isUr ? 'ایپ میں تمام صارفین سے پوشیدہ ہے' : 'Hidden from all members'
      };
    }
    var sched = entry.schedule;
    if (!sched || !sched.enabled) {
      if (entry.audience === 'admin') {
        return {
          tone: 'staff',
          pill: isUr ? 'صرف ایڈمن' : 'Admins Only',
          detail: isUr ? 'صرف ایڈمنز کو دکھائی دیتا ہے' : 'Visible to admins only'
        };
      }
      if (entry.audience === 'mashaikh') {
        return {
          tone: 'staff',
          pill: isUr ? 'صرف مشائخ' : 'Mashaikh Only',
          detail: isUr ? 'صرف مشائخ اور رہنماؤں کو دکھائی دیتا ہے' : 'Visible to Mashaikh and guides only'
        };
      }
      return {
        tone: 'visible',
        pill: isUr ? 'ظاہر' : 'Visible',
        detail: isUr ? 'ہر وقت تمام صارفین کے لیے کھلا ہے' : 'Always visible to everyone'
      };
    }

    var res = evaluateSchedule(sched, nowDate || new Date());
    var pieces = [];
    var dayLabel = describeDays(sched.daysOfWeek, isUr);
    if (dayLabel) pieces.push(dayLabel);
    if (sched.dailyStart && sched.dailyEnd) {
      pieces.push('\u2066' + formatTime12(sched.dailyStart) + ' - ' + formatTime12(sched.dailyEnd) + '\u2069');
    }
    if (sched.startAt && sched.endAt) {
      pieces.push('\u2066' + formatShortDate(sched.startAt) + ' - ' + formatShortDate(sched.endAt) + '\u2069');
    } else if (sched.startAt) {
      pieces.push((isUr ? 'از ' : 'From ') + '\u2066' + formatShortDate(sched.startAt) + '\u2069');
    } else if (sched.endAt) {
      pieces.push((isUr ? 'تک ' : 'Until ') + '\u2066' + formatShortDate(sched.endAt) + '\u2069');
    }

    var windowDesc = pieces.length ? pieces.join(' · ') : (isUr ? 'مقررہ اوقات' : 'Scheduled');
    var modeWord = sched.mode === 'hide_during'
      ? (isUr ? 'اس وقت پوشیدہ' : 'Hidden during')
      : (isUr ? 'ظاہر اوقات' : 'Shown');

    return {
      tone: res.active ? 'scheduled-on' : 'scheduled-off',
      activeNow: res.active,
      pill: res.active
        ? (isUr ? ('فعال · ' + windowDesc) : ('Active · ' + windowDesc))
        : (isUr ? ('مقررہ وقت · ' + windowDesc) : ('Scheduled · ' + windowDesc)),
      detail: (res.active
        ? (isUr ? 'ابھی ایپ میں ظاہر ہے' : 'Showing right now')
        : (isUr ? 'اس وقت ایپ میں پوشیدہ ہے' : 'Currently hidden until next time window'))
        + ' (' + modeWord + ': ' + windowDesc + ')'
    };
  }

  function checkAudience(audience) {
    if (!audience || audience === 'all') return true;
    var a = global.AEAuth || null;
    if (a && typeof a.isSuperAdmin === 'function' && a.isSuperAdmin()) return true;
    if (audience === 'admin') {
      return Boolean(a && typeof a.hasAdminAccess === 'function' && a.hasAdminAccess());
    }
    if (audience === 'mashaikh') {
      if (a && typeof a.hasPermission === 'function' && a.hasPermission('AlEhsan::sulooq_mashaikh')) return true;
      if (global.AE && typeof global.AE.isMashaikhAccess === 'function' && global.AE.isMashaikhAccess()) return true;
      return false;
    }
    return true;
  }

  function getEntry(id, cfgOverride) {
    var cfg = cfgOverride || activeConfig;
    if (cfg && cfg.features && cfg.features[id]) return cfg.features[id];
    var meta = BY_ID[id];
    return meta ? defaultEntry(meta) : null;
  }

  function isVisible(id, opts) {
    var o = opts || {};
    var cfg = o.config || activeConfig;
    var meta = BY_ID[id];
    if (!meta) return true;
    var entry = getEntry(id, cfg);
    if (!entry) return true;

    // Multi-level parent inheritance (L5 -> L4 -> L3 -> L2 -> L1) with cycle protection
    if (meta.parent && meta.parent !== id && !o.skipParent) {
      var depth = Number(o._depth) || 0;
      if (depth < 12) {
        if (!isVisible(meta.parent, Object.assign({}, o, { _depth: depth + 1 }))) return false;
      }
    }

    if (entry.visible === false) return false;
    if (!o.ignoreAudience && !checkAudience(entry.audience)) return false;

    if (entry.schedule && entry.schedule.enabled) {
      var ev = evaluateSchedule(entry.schedule, o.now || new Date());
      if (!ev.active) return false;
    }
    return true;
  }

  function getTitle(id, fallbackEn, fallbackUr, opts) {
    var o = opts || {};
    var cfg = o.config || activeConfig;
    var meta = BY_ID[id];
    var entry = getEntry(id, cfg);
    var lang = o.lang || (global.AE && global.AE.state && global.AE.state.lang) || 'en';
    if (lang === 'ur') {
      return (entry && entry.titleUr) || fallbackUr || (meta && meta.titleUr) || (entry && entry.titleEn) || fallbackEn || (meta && meta.titleEn) || id;
    }
    return (entry && entry.titleEn) || fallbackEn || (meta && meta.titleEn) || id;
  }

  function getSubtitle(id, fallbackEn, fallbackUr, opts) {
    var o = opts || {};
    var cfg = o.config || activeConfig;
    var meta = BY_ID[id];
    var entry = getEntry(id, cfg);
    var lang = o.lang || (global.AE && global.AE.state && global.AE.state.lang) || 'en';
    if (lang === 'ur') {
      return (entry && entry.subUr) || fallbackUr || (meta && meta.subUr) || '';
    }
    return (entry && entry.subEn) || fallbackEn || (meta && meta.subEn) || '';
  }

  function getOrder(id, fallbackOrder, opts) {
    var o = opts || {};
    var entry = getEntry(id, o.config || activeConfig);
    if (entry && Number.isInteger(entry.order)) return entry.order;
    var meta = BY_ID[id];
    return meta ? meta.order : (fallbackOrder || 999);
  }

  function applyList(items, getId, opts) {
    if (!Array.isArray(items)) return [];
    var o = opts || (getId && typeof getId === 'object' ? getId : {});
    var keyProp = typeof getId === 'string'
      ? getId
      : (getId && typeof getId === 'object' && typeof getId.idKey === 'string' ? getId.idKey : 'id');
    var idFn = typeof getId === 'function'
      ? getId
      : function (it) { return it && it[keyProp]; };

    var decorated = [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var fid = idFn(item);
      if (fid && BY_ID[fid] && !isVisible(fid, o)) continue;
      decorated.push({
        item: item,
        idx: i,
        order: (fid && BY_ID[fid]) ? getOrder(fid, i + 1, o) : (i + 1000)
      });
    }
    decorated.sort(function (a, b) {
      if (a.order !== b.order) return a.order - b.order;
      return a.idx - b.idx;
    });
    var out = [];
    for (var j = 0; j < decorated.length; j++) {
      out.push(decorated[j].item);
    }
    return out;
  }

  function resolveFeatureForRoute(route, params) {
    var r = String(route || '').trim();
    if (!r || PROTECTED_ROUTES[r]) return null;
    if (r === 'duas-cat' && params && params.cat && params.cat !== 'saved') {
      var df = 'duas_' + String(params.cat).trim();
      if (BY_ID[df]) return df;
    }
    if (r === 'masaail-cat' && params && params.cat && params.cat !== 'saved') {
      var mf = 'masaail_' + String(params.cat).trim();
      if (BY_ID[mf]) return mf;
    }
    if (ROUTE_TO_SPECIFIC[r]) return ROUTE_TO_SPECIFIC[r];
    if (ROUTE_TO_SECTION[r]) return ROUTE_TO_SECTION[r];
    return null;
  }

  function isRouteAllowed(route, params, opts) {
    var r = String(route || '').trim();
    if (!r || PROTECTED_ROUTES[r]) {
      return { allowed: true, featureId: null };
    }
    var fid = resolveFeatureForRoute(r, params);
    if (!fid) return { allowed: true, featureId: null };
    var ok = isVisible(fid, opts);
    if (ok) return { allowed: true, featureId: fid };
    var entry = getEntry(fid, opts && opts.config);
    var meta = BY_ID[fid];
    var parentEntry = (meta && meta.parent) ? getEntry(meta.parent, opts && opts.config) : null;
    var noticeEn = (entry && entry.noticeEn) || (parentEntry && parentEntry.noticeEn) || 'This section is not available right now.';
    var noticeUr = (entry && entry.noticeUr) || (parentEntry && parentEntry.noticeUr) || 'یہ حصہ اس وقت دستیاب نہیں ہے۔';
    return {
      allowed: false,
      featureId: fid,
      noticeEn: noticeEn,
      noticeUr: noticeUr
    };
  }

  function getStateSignature(nowDate, cfgOverride) {
    var cfg = cfgOverride || activeConfig;
    var now = nowDate || new Date();
    var bits = [];
    for (var i = 0; i < CATALOG.length; i++) {
      var id = CATALOG[i].id;
      bits.push(isVisible(id, { now: now, config: cfg }) ? '1' : '0');
    }
    return String(cfg.revision || 1) + ':' + bits.join('');
  }

  function notifyChanged(reason) {
    try {
      global.dispatchEvent(new CustomEvent('ae-features-changed', {
        detail: { revision: activeConfig.revision, reason: reason || 'update' }
      }));
    } catch (_err) {
      // CustomEvent unavailable in legacy contexts
    }
  }

  function setConfig(raw, opts) {
    var prevJson = JSON.stringify(activeConfig.features || {});
    var prevRev = activeConfig.revision;
    var next = normalizeConfig(raw);
    activeConfig = next;
    saveCache(next);
    var changed = prevRev !== next.revision || prevJson !== JSON.stringify(next.features || {});
    if (changed || (opts && opts.forceNotify)) {
      notifyChanged((opts && opts.reason) || 'set');
    }
    return next;
  }

  function refreshFromServer(force) {
    var now = Date.now();
    if (!force && inflightRefresh) return inflightRefresh;
    if (!force && now - lastRefreshMs < 20000) return Promise.resolve(activeConfig);

    var apiBase = '';
    if (global.AEAuth && typeof global.AEAuth.getApiBase === 'function') {
      try {
        apiBase = String(global.AEAuth.getApiBase() || '').replace(/\/+$/, '');
      } catch (_err) {
        apiBase = '';
      }
    }
    if (!apiBase && global.location && global.location.protocol === 'file:') {
      return Promise.resolve(activeConfig);
    }
    var url = apiBase + '/api/app/features';
    var headers = {};
    if (force) headers['Cache-Control'] = 'no-cache';

    inflightRefresh = fetch(url, {
      method: 'GET',
      credentials: apiBase ? 'omit' : 'same-origin',
      cache: force ? 'no-store' : 'default',
      headers: headers
    })
      .then(function (resp) {
        if (!resp || !resp.ok) return null;
        var ct = (resp.headers && typeof resp.headers.get === 'function' ? resp.headers.get('content-type') : '') || '';
        if (ct.toLowerCase().indexOf('application/json') === -1) return null;
        return resp.json().catch(function () { return null; });
      })
      .then(function (data) {
        lastRefreshMs = Date.now();
        if (data && data.ok && data.featureConfig) {
          return setConfig(data.featureConfig, { reason: 'server_sync' });
        }
        return activeConfig;
      })
      .catch(function () { return activeConfig; })
      .finally(function () { inflightRefresh = null; });

    return inflightRefresh;
  }

  function resetScopeInConfig(cfg, opts) {
    var o = opts || {};
    var scope = String(o.scope || 'all').toLowerCase();
    var group = String(o.group || '').toLowerCase();
    var parent = String(o.parent || '').toLowerCase();
    var featureId = String(o.featureId || '');
    var next = cloneConfig(cfg || activeConfig);
    if (scope === 'all') {
      next.defaultTimezone = DEFAULT_TZ;
    }
    var count = 0;
    for (var i = 0; i < CATALOG.length; i++) {
      var meta = CATALOG[i];
      var match =
        scope === 'all' ||
        (scope === 'group' && (meta.group === group || (group === 'subfeatures' && meta.group === 'screen_options'))) ||
        (scope === 'subgroup' && (meta.parent === parent || isDescendantOf(meta, parent))) ||
        (scope === 'parent' && (meta.parent === parent || isDescendantOf(meta, parent))) ||
        (scope === 'feature' && meta.id === featureId);
      if (match) {
        next.features[meta.id] = defaultEntry(meta);
        next.features[meta.id].schedule.timezone = scope === 'all' ? DEFAULT_TZ : (next.defaultTimezone || DEFAULT_TZ);
        count++;
      }
    }
    return { config: next, count: count };
  }

  function countModifiedInScope(cfg, opts) {
    var o = opts || {};
    var scope = String(o.scope || 'all').toLowerCase();
    var group = String(o.group || '').toLowerCase();
    var parent = String(o.parent || '').toLowerCase();
    var target = cfg || activeConfig;
    var modified = 0;
    for (var i = 0; i < CATALOG.length; i++) {
      var meta = CATALOG[i];
      var match =
        scope === 'all' ||
        (scope === 'group' && (meta.group === group || (group === 'subfeatures' && meta.group === 'screen_options'))) ||
        (scope === 'subgroup' && (meta.parent === parent || isDescendantOf(meta, parent))) ||
        (scope === 'parent' && (meta.parent === parent || isDescendantOf(meta, parent)));
      if (!match) continue;
      var cur = (target.features && target.features[meta.id]) || defaultEntry(meta);
      var def = defaultEntry(meta);
      var defaultVis = meta.defaultVisible !== false;
      if (
        cur.order !== def.order ||
        cur.visible !== defaultVis ||
        cur.titleEn !== def.titleEn ||
        cur.titleUr !== def.titleUr ||
        cur.subEn !== def.subEn ||
        cur.subUr !== def.subUr ||
        (cur.audience || 'all') !== 'all' ||
        (cur.noticeEn || '') !== '' ||
        (cur.noticeUr || '') !== '' ||
        Boolean(cur.schedule && cur.schedule.enabled)
      ) {
        modified++;
      }
    }
    return modified;
  }

  var api = {
    CACHE_KEY: CACHE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    FEATURES_SCHEMA_VERSION: SCHEMA_VERSION,
    DEPRECATED_FEATURE_IDS: DEPRECATED_FEATURE_IDS,
    DEFAULT_TIMEZONE: DEFAULT_TZ,
    TIMEZONES: TIMEZONES,
    GROUPS: GROUPS,
    SUBGROUPS: SUBGROUPS,
    CATALOG: CATALOG,
    BY_ID: BY_ID,
    DAY_NAMES_EN: DAY_NAMES_EN,
    DAY_NAMES_UR: DAY_NAMES_UR,
    getChildren: getChildren,
    hasChildren: hasChildren,
    getAncestors: getAncestors,
    getDescendants: getDescendants,
    getBreadcrumb: getBreadcrumb,
    isDescendantOf: isDescendantOf,
    buildDefaultConfig: buildDefaultConfig,
    defaultSchedule: defaultSchedule,
    defaultEntry: defaultEntry,
    normalizeConfig: normalizeConfig,
    cloneConfig: cloneConfig,
    resetScopeInConfig: resetScopeInConfig,
    countModifiedInScope: countModifiedInScope,
    getConfig: function () { return activeConfig; },
    getRevision: function () { return activeConfig.revision || 1; },
    getEntry: getEntry,
    setConfig: setConfig,
    refreshFromServer: refreshFromServer,
    evaluateSchedule: evaluateSchedule,
    describeSchedule: describeSchedule,
    isVisible: isVisible,
    getTitle: getTitle,
    getSubtitle: getSubtitle,
    getOrder: getOrder,
    applyList: applyList,
    resolveFeatureForRoute: resolveFeatureForRoute,
    isRouteAllowed: isRouteAllowed,
    getStateSignature: getStateSignature
  };

  global.AEFeatures = api;
  if (global.AE && typeof global.AE === 'object') {
    global.AE.Features = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
