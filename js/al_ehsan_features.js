/*!
 * Al-Ehsan - Centralized Frontend Feature Control & Schedule Engine
 * Exposes window.AEFeatures and attaches AE.Features
 * Zero-build Vanilla JS IIFE, offline-first, timezone-accurate scheduling.
 */
(function (global) {
  'use strict';

  var CACHE_KEY = 'ae_features_cache_v1';
  var DEFAULT_TZ = 'Asia/Kolkata';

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
    { id: 'home_widgets', labelEn: 'Home Widgets', labelUr: 'ہوم اسکرین حصے', descEn: 'Prayer bar, banners, progress pills, and side cards on Home', descUr: 'اوقاتِ نماز بار، بینرز، روزانہ کارڈ اور شارٹ کٹس', icon: 'dashboard' },
    { id: 'tools', labelEn: 'Menu & Tools', labelUr: 'مینو اور سہولیات', descEn: 'Top bar icons, drawer items, search, help, and welcome screen', descUr: 'اوپری بار، مینو، تلاش، مدد اور خوش آمدید اسکرین', icon: 'tune' },
    { id: 'subfeatures', labelEn: 'Inside Modules', labelUr: 'اندرونی حصے', descEn: "Tiles inside Qur'an, Ma'mulat, Zikr, Duas, Salat, and Masaail", descUr: 'قرآن، معمولات، ذکر، دعائیں، نماز اور مسائل کے اندرونی کارڈز', icon: 'layers' }
  ];

  var SUBGROUPS = [
    { id: 'quran', labelEn: 'Quran', labelUr: 'قرآنِ کریم' },
    { id: 'mamulat', labelEn: "Naqshbandi Ma'mulat", labelUr: 'نقشبندی معمولات' },
    { id: 'zikr', labelEn: 'Zikr & Wazaif', labelUr: 'ذکر و وظائف' },
    { id: 'duas', labelEn: 'Masnoon Duas', labelUr: 'مسنون دعائیں' },
    { id: 'salat', labelEn: 'Salat', labelUr: 'نماز' },
    { id: 'masaail', labelEn: 'Masaail', labelUr: 'مسائل' }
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
      routes: Array.isArray(x.routes) ? x.routes : []
    };
  }

  var CATALOG = [
    // 1. Main Sections (9)
    f('quran', 'sections', 1, 'Quran', 'قرآنِ کریم', 'Mushaf, Tafsir & Qaidah', 'مصحف، تفسیر اور قاعدہ', {
      icon: 'menu_book', pillar: 'quran',
      routes: ['quran', 'quran-surahs', 'quran-paras', 'quran-mushaf', 'quran-reader', 'quran-bookmarks', 'quran-tafsir', 'quran-qaida']
    }),
    f('mamulat', 'sections', 2, "Naqshbandi Ma'mulat", 'نقشبندی معمولات', 'Daily Routine', 'روزانہ معمولات', {
      icon: 'spa', pillar: 'mamulat',
      routes: ['mamulat', 'mamulat-muraqaba', 'mamulat-tasbiyat', 'mamulat-tilawat', 'mamulat-wuquf', 'mamulat-rabt', 'mamulat-card', 'mamulat-report']
    }),
    f('zikr', 'sections', 3, 'Zikr & Wazaif', 'ذکر و وظائف', 'Tasbeeh, Azkar & Wird', 'تسبیح، اذکار اور وظائف', {
      icon: 'brightness_7', pillar: 'zikr',
      routes: ['zikr', 'zikr-tasbeeh', 'zikr-adaab', 'zikr-morning', 'zikr-evening', 'zikr-quranic', 'zikr-misc']
    }),
    f('duas', 'sections', 4, 'Masnoon Duas', 'مسنون دعائیں', 'Daily & Protection', 'روزمرہ و حفاظت', {
      icon: 'volunteer_activism', pillar: 'duas',
      routes: ['duas', 'duas-cat']
    }),
    f('salat', 'sections', 5, 'Salat', 'نماز', 'Timings, Qibla & Qaza', 'اوقات، قبلہ اور قضا', {
      icon: 'schedule', pillar: 'salat',
      routes: ['salat', 'salat-timings', 'salat-inflight', 'salat-qibla', 'salat-masjid', 'salat-hijri', 'salat-qaza']
    }),
    f('masaail', 'sections', 6, 'Masaail', 'مسائل', 'Hanafi Fiqh', 'حنفی فقہ', {
      icon: 'balance', pillar: 'masaail',
      routes: ['masaail', 'masaail-cat']
    }),
    f('bayanaat', 'sections', 7, 'Bayanaat', 'بیانات', 'Peer Talha Qasmi DB', 'پیر طلحہ قاسمی دامت برکاتہم', {
      icon: 'podcasts', pillar: 'bayanaat',
      routes: ['bayanaat', 'bayanaat-watch', 'bayanaat-shorts']
    }),
    f('announcements', 'sections', 8, 'Announcements', 'اعلانات', 'Majalis, Khankah & Safar', 'مجالس، خانقاہ اور اسفار', {
      icon: 'campaign', pillar: 'announcements',
      routes: ['announcements']
    }),
    f('hundi', 'sections', 9, 'Digital Hundi', 'ڈیجیٹل ہنڈی', 'Daily Sadaqa', 'روزانہ صدقہ', {
      icon: 'savings', pillar: 'hundi',
      routes: ['hundi']
    }),

    // 2. Home Widgets (8)
    f('home_namaz_widget', 'home_widgets', 1, 'Prayer Times Bar', 'اوقاتِ نماز بار', 'Live countdown and five daily prayer timings', 'اگلی نماز کا وقت اور پانچ نمازوں کا جدول', { icon: 'schedule', pillar: 'salat' }),
    f('home_hundi_banner', 'home_widgets', 2, 'Morning Sadaqa Reminder', 'صبح کے صدقے کی یاددہانی', 'Daily morning Sadaqa reminder banner', 'صبح روزانہ صدقہ ڈالنے کی یاددہانی', { icon: 'wb_sunny', pillar: 'hundi' }),
    f('home_ayah_crest', 'home_widgets', 3, 'Quranic Ayah Banner', 'قرآنی آیت بینر', 'Featured Quranic verse banner at top of Home', 'ہوم اسکرین پر نمایاں قرآنی آیت', { icon: 'auto_stories', pillar: 'quran' }),
    f('home_progress_strip', 'home_widgets', 4, "Today's Progress Strip", 'آج کی پیش رفت', "Ma'mulat, Tasbeeh, and Reading Goal pills", 'معمولات، تسبیح اور تلاوت کے ہدف کا خلاصہ', { icon: 'insights', pillar: 'mamulat' }),
    f('home_daily_whisper', 'home_widgets', 5, 'Daily Ayah & Dua Card', 'روزانہ آیت و دعا', 'Rotating daily verse and supplication card', 'روزانہ تلاوت اور مسنون دعا کا کارڈ', { icon: 'auto_awesome', pillar: 'duas' }),
    f('home_resume_card', 'home_widgets', 6, 'Continue Reading Card', 'تلاوت جاری رکھیں کارڈ', 'Quick button to reopen your last Surah', 'آخری سورت دوبارہ کھولنے کا بٹن', { icon: 'play_circle', pillar: 'quran' }),
    f('home_quick_access', 'home_widgets', 7, 'Quick Access Shortcuts', 'فوری رسائی بٹن', 'Muraqabah, Hundi, My Report, and Inbox', 'مراقبہ، ہنڈی، رپورٹ اور ان باکس تک فوری رسائی', { icon: 'bolt', pillar: 'zikr' }),
    f('home_footer_help', 'home_widgets', 8, 'Home Help Link', 'ہوم مدد لنک', 'Help button shown at the bottom of Home', 'ہوم اسکرین کے نیچے مدد کا لنک', { icon: 'help', pillar: 'masaail' }),

    // 3. Menu, Top Bar & Support Tools (9)
    f('qaida', 'tools', 1, 'Noorani Qaida', 'نورانی قاعدہ', 'Complete Hardoi Qaida in sidebar and menu', 'سائیڈبار اور مینو میں مکمل نورانی قاعدہ', { icon: 'school', pillar: 'quran', routes: ['quran-qaida'] }),
    f('inbox', 'tools', 2, 'Inbox & Receipts', 'ان باکس و رسیدیں', 'Top bar mail button, menu, and receipts', 'اوپری بار، مینو اور ڈیجیٹل رسیدیں', { icon: 'mail', pillar: 'announcements', routes: ['inbox'] }),
    f('search', 'tools', 3, 'App Search', 'ایپ تلاش', 'Top bar search icon and full app search', 'اوپری بار اور مکمل ایپ تلاش', { icon: 'search', pillar: 'quran', routes: ['search'] }),
    f('sulooq_ask', 'tools', 4, 'Ask a Question (Sulooq)', 'سوال پوچھیں (سلوک)', 'Private Sulooq guidance question form', 'سلوک سے متعلق رہنمائی فارم', { icon: 'forum', pillar: 'mamulat', routes: ['sulooq-ask'] }),
    f('sulooq_faqs', 'tools', 5, 'Saalik FAQs', 'سالکین کے عام سوالات', 'Common Sulooq questions and answers', 'سلوک کے عام سوالات اور جوابات', { icon: 'quiz', pillar: 'mamulat', routes: ['sulooq-faqs'] }),
    f('offline_manager', 'tools', 6, 'Offline Files', 'آف لائن مواد', 'Save Quran, audio, and books for offline use', 'قرآن، آڈیو اور کتب آف لائن محفوظ کریں', { icon: 'cloud_download', pillar: 'salat', routes: ['offline-manager'] }),
    f('help_center', 'tools', 7, 'Help Center', 'مدد مرکز', 'Top bar help button, app tour, and guides', 'اوپری بار مدد بٹن اور ایپ رہنمائی', { icon: 'help_center', pillar: 'masaail' }),
    f('issue_reporter', 'tools', 8, 'Report an Issue', 'غلطی بتائیں', 'Feedback and screenshot tool in menu', 'مینو میں شکایت اور تجویز بھیجنے کا ٹول', { icon: 'flag', pillar: 'bayanaat' }),
    f('welcome_splash', 'tools', 9, 'Welcome Salam Screen', 'خوش آمدید سلام اسکرین', 'Greeting screen shown when opening the app', 'ایپ کھلنے پر السلام علیکم اسکرین', { icon: 'waving_hand', pillar: 'hundi' }),

    // 4. Inside Modules (37)
    f('quran_surahs', 'subfeatures', 1, '114 Surahs', '۱۱۴ سورتیں', 'Search & browse', 'تلاش اور فہرست', { parent: 'quran', icon: 'format_list_numbered', pillar: 'quran', routes: ['quran-surahs'] }),
    f('quran_paras', 'subfeatures', 2, 'Paras & Juz', 'پارے اور منازل', '30 Paras · 7 Manzils', '۳۰ پارے · ۷ منازل', { parent: 'quran', icon: 'view_module', pillar: 'quran', routes: ['quran-paras'] }),
    f('quran_mushaf', 'subfeatures', 3, '15-Line Mushaf', '۱۵ سطری مصحف', 'Classic 15-Line', 'روایتی ۱۵ سطری', { parent: 'quran', icon: 'auto_stories', pillar: 'quran', routes: ['quran-mushaf'] }),
    f('quran_bookmarks', 'subfeatures', 4, 'Bookmarks', 'نشانیاں اور ختم', 'Saved, Notes & Khatm', 'محفوظ آیات اور ختم', { parent: 'quran', icon: 'bookmarks', pillar: 'quran', routes: ['quran-bookmarks'] }),
    f('quran_tafsir', 'subfeatures', 5, 'Tafsir & Hifz', 'تفسیر اور حفظ', 'Tafsir & Memorization', 'تفسیر اور حفظ', { parent: 'quran', icon: 'school', pillar: 'quran', routes: ['quran-tafsir'] }),
    f('quran_qaida', 'subfeatures', 6, 'Noorani Qaidah', 'نورانی قاعدہ', '29 Guided Lessons', '۲۹ رہنمائی اسباق', { parent: 'quran', icon: 'menu_book', pillar: 'quran', routes: ['quran-qaida'] }),

    f('mamulat_muraqaba', 'subfeatures', 1, 'Muraqaba', 'مراقبہ', 'Silent Contemplation', 'خاموش حضوری و ذکرِ قلب', { parent: 'mamulat', icon: 'self_improvement', pillar: 'mamulat', routes: ['mamulat-muraqaba'] }),
    f('mamulat_tasbiyat', 'subfeatures', 2, 'Tasbiyat', 'تسبیحات', 'Awrad & Khatmat', 'اوراد اور ختماتِ شریفہ', { parent: 'mamulat', icon: 'spa', pillar: 'mamulat', routes: ['mamulat-tasbiyat'] }),
    f('mamulat_tilawat', 'subfeatures', 3, 'Tilawat', 'تلاوتِ قرآن', "Daily Qur'an Portion", 'مسنون و معمول سورتیں', { parent: 'mamulat', icon: 'menu_book', pillar: 'mamulat', routes: ['mamulat-tilawat'] }),
    f('mamulat_wuquf', 'subfeatures', 4, 'Wuquf-e-Qalbi', 'وقوفِ قلبی', 'Heart Awareness', 'ہر لمحہ دل کی بیداری', { parent: 'mamulat', icon: 'favorite', pillar: 'mamulat', routes: ['mamulat-wuquf'] }),
    f('mamulat_rabt', 'subfeatures', 5, 'Rabt-e-Shaikh', 'ربطِ شیخ', 'Silsilah & Shajrah', 'سلسلۂ عالیہ و شجرۂ طیبہ', { parent: 'mamulat', icon: 'account_tree', pillar: 'mamulat', routes: ['mamulat-rabt'] }),
    f('mamulat_report', 'subfeatures', 6, 'My Report', 'میری رپورٹ', 'Private Report & Log', 'میری رپورٹ اور روزنامچہ', { parent: 'mamulat', icon: 'assignment', pillar: 'mamulat', routes: ['mamulat-report'] }),
    f('mamulat_card', 'subfeatures', 7, "Ma'mulat Card (PDF)", 'معمولات کارڈ (PDF)', 'Wazaif, Khatmaat & Shajra Tayyiba', 'وظائف، ختمات اور شجرۂ طیبہ', { parent: 'mamulat', icon: 'description', pillar: 'mamulat', routes: ['mamulat-card'] }),

    f('zikr_tasbeeh', 'subfeatures', 1, 'Smart Tasbeeh', 'سمارٹ تسبیح', 'Digital Counter', 'ڈیجیٹل تسبیح کاؤنٹر', { parent: 'zikr', icon: 'touch_app', pillar: 'zikr', routes: ['zikr-tasbeeh'] }),
    f('zikr_adaab', 'subfeatures', 2, 'Adaab-e-Zikr', 'آدابِ ذکر', 'Etiquette & Virtues', 'ذکر کے آداب و فضائل', { parent: 'zikr', icon: 'auto_stories', pillar: 'zikr', routes: ['zikr-adaab'] }),
    f('zikr_morning', 'subfeatures', 3, 'Morning Azkar', 'صبح کے اذکار', 'After Fajr', 'بعد از فجر', { parent: 'zikr', icon: 'wb_sunny', pillar: 'zikr', routes: ['zikr-morning'] }),
    f('zikr_evening', 'subfeatures', 4, 'Evening Azkar', 'شام کے اذکار', 'Night Shield & Duas', 'شام و رات کا حصار', { parent: 'zikr', icon: 'bedtime', pillar: 'zikr', routes: ['zikr-evening'] }),
    f('zikr_quranic', 'subfeatures', 5, 'Quranic Wazaif', 'قرآنی وظائف', 'Manzil · Shifa · 40', 'منزل · شفا · 40 ربّنا', { parent: 'zikr', icon: 'verified', pillar: 'zikr', routes: ['zikr-quranic'] }),
    f('zikr_misc', 'subfeatures', 6, 'Misc. Zikr', 'متفرق اذکار', 'Litanies · 99 Names', 'حزب البحر · 99 اسماء', { parent: 'zikr', icon: 'auto_awesome', pillar: 'zikr', routes: ['zikr-misc'] }),

    f('duas_daily', 'subfeatures', 1, 'Daily Routines', 'روزمرہ کی دعائیں', 'Waking, Eating, Sleep', 'جاگنا، کھانا، سونا', { parent: 'duas', icon: 'wb_sunny', pillar: 'duas' }),
    f('duas_worship', 'subfeatures', 2, 'Worship & Masjid', 'عبادت اور مسجد', 'Wudu, Adhan, Prayer', 'وضو، اذان، نماز، حج', { parent: 'duas', icon: 'mosque', pillar: 'duas' }),
    f('duas_travel', 'subfeatures', 3, 'Travel & Safar', 'سفر اور سواری', 'Journey, Flight & Return', 'سفر، پرواز اور واپسی', { parent: 'duas', icon: 'flight', pillar: 'duas' }),
    f('duas_social', 'subfeatures', 4, 'Social & Home', 'سماجی و مواقع', 'Sick, Nikah, Greetings', 'عیادت، نکاح، ملاقات', { parent: 'duas', icon: 'groups', pillar: 'duas' }),
    f('duas_protection', 'subfeatures', 5, 'Protection', 'حفاظت و پریشانی', 'Anxiety, Rain, Relief', 'پریشانی، بارش، حفاظت', { parent: 'duas', icon: 'shield', pillar: 'duas' }),
    f('duas_misc', 'subfeatures', 6, 'Misc. Duas', 'متفرق دعائیں', 'Rabbana, Kalimas, Hajat', 'ربنا، کلمات، حاجات', { parent: 'duas', icon: 'auto_awesome', pillar: 'duas' }),

    f('salat_timings', 'subfeatures', 1, 'Prayer Timings', 'اوقاتِ نماز', 'Timetable & Alerts', 'جدول اور اوقات', { parent: 'salat', icon: 'schedule', pillar: 'salat', routes: ['salat-timings'] }),
    f('salat_inflight', 'subfeatures', 2, 'In-Flight Namaz', 'دورانِ پرواز', 'World Map & Cabin', 'عالمی نقشہ و پرواز', { parent: 'salat', icon: 'flight_takeoff', pillar: 'salat', routes: ['salat-inflight'] }),
    f('salat_qibla', 'subfeatures', 3, 'Qibla Compass', 'قبلہ کمپاس', 'Direction to Makkah', 'مکہ مکرمہ کی سمت', { parent: 'salat', icon: 'explore', pillar: 'salat', routes: ['salat-qibla'] }),
    f('salat_masjid', 'subfeatures', 4, 'Masjid Near Me', 'قریبی مساجد', 'Nearby & Iqamah', 'مساجد اور جماعت', { parent: 'salat', icon: 'mosque', pillar: 'salat', routes: ['salat-masjid'] }),
    f('salat_hijri', 'subfeatures', 5, 'Islamic Calendar', 'اسلامی کیلنڈر', 'Fasting & Events', 'روزے اور اسلامی دن', { parent: 'salat', icon: 'calendar_month', pillar: 'salat', routes: ['salat-hijri'] }),
    f('salat_qaza', 'subfeatures', 6, 'Qaza-e-Umri', 'قضائے عمری', 'Private Tracker', 'قضا نمازوں کا حساب', { parent: 'salat', icon: 'history', pillar: 'salat', routes: ['salat-qaza'] }),

    f('masaail_aqaaid', 'subfeatures', 1, 'Aqaaid', 'عقائد و ایمان', 'Beliefs & Foundations', 'توحید، رسالت و ایمان', { parent: 'masaail', icon: 'menu_book', pillar: 'masaail' }),
    f('masaail_taharat', 'subfeatures', 2, 'Taharat', 'طہارت و پاکی', 'Wudu, Ghusl & Purity', 'وضو، غسل اور تیمم', { parent: 'masaail', icon: 'water_drop', pillar: 'masaail' }),
    f('masaail_salat', 'subfeatures', 3, 'Salat', 'مسائلِ نماز', 'How to Pray & 51 Sunnahs', 'طریقۂ نماز اور ۵۱ سنتیں', { parent: 'masaail', icon: 'mosque', pillar: 'masaail' }),
    f('masaail_tijarat', 'subfeatures', 4, 'Tijarat & Mulazimat', 'تجارت و ملازمت', 'Halal Trade & Work', 'حلال روزی و معاملات', { parent: 'masaail', icon: 'balance', pillar: 'masaail' }),
    f('masaail_fasting', 'subfeatures', 5, 'Fasting', 'روزہ و اعتکاف', "Ramadan & I'tikaf", 'رمضان، قضا اور اعتکاف', { parent: 'masaail', icon: 'dark_mode', pillar: 'masaail' }),
    f('masaail_misc', 'subfeatures', 6, 'Misc. Masaail', 'متفرق مسائل', 'Zakat, Hajj & Nikah', 'زکوٰۃ، حج اور نکاح', { parent: 'masaail', icon: 'layers', pillar: 'masaail' })
  ];

  var BY_ID = {};
  var ROUTE_TO_SPECIFIC = {};
  var ROUTE_TO_SECTION = {};
  for (var ci = 0; ci < CATALOG.length; ci++) {
    var cm = CATALOG[ci];
    BY_ID[cm.id] = cm;
    for (var ri = 0; ri < cm.routes.length; ri++) {
      var rt = cm.routes[ri];
      if (cm.group === 'sections') {
        ROUTE_TO_SECTION[rt] = cm.id;
      } else if (!ROUTE_TO_SPECIFIC[rt]) {
        ROUTE_TO_SPECIFIC[rt] = cm.id;
      }
    }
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
      visible: true,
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
      schemaVersion: 1,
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
    for (var i = 0; i < CATALOG.length; i++) {
      var meta = CATALOG[i];
      var src = incoming[meta.id];
      if (!src || typeof src !== 'object') {
        outFeatures[meta.id] = defaultEntry(meta);
        outFeatures[meta.id].schedule.timezone = tz;
      } else {
        var ord = Number(src.order);
        outFeatures[meta.id] = {
          id: meta.id,
          order: Number.isInteger(ord) && ord >= 1 && ord <= 500 ? ord : meta.order,
          visible: src.visible !== false,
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
      schemaVersion: 1,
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

  // Hydrate immediately from localStorage so first paint never flickers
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
        global.localStorage.setItem(CACHE_KEY, JSON.stringify({
          schemaVersion: cfg.schemaVersion,
          revision: cfg.revision,
          defaultTimezone: cfg.defaultTimezone,
          updatedAt: cfg.updatedAt || null,
          features: cfg.features
        }));
      }
    } catch (_err) {
      // Non-fatal when storage quota or private mode blocks persistence
    }
  }

  function pad2(n) {
    return n < 10 ? ('0' + n) : String(n);
  }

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
      var fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      });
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
    } catch (_) {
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
          // Overnight window (e.g., 20:00 to 04:00)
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

    // If a child module feature belongs to a parent section that is itself hidden, hide the child too
    if (meta.parent && meta.parent !== id && !o.skipParent) {
      if (!isVisible(meta.parent, o)) return false;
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
    var o = opts || {};
    var idFn = typeof getId === 'function'
      ? getId
      : function (it) { return it && it[getId || 'id']; };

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
        (scope === 'group' && meta.group === group) ||
        (scope === 'subgroup' && meta.group === 'subfeatures' && meta.parent === parent) ||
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
        (scope === 'group' && meta.group === group) ||
        (scope === 'subgroup' && meta.group === 'subfeatures' && meta.parent === parent);
      if (!match) continue;
      var cur = (target.features && target.features[meta.id]) || defaultEntry(meta);
      var def = defaultEntry(meta);
      if (
        cur.order !== def.order ||
        cur.visible !== def.visible ||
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
    DEFAULT_TIMEZONE: DEFAULT_TZ,
    TIMEZONES: TIMEZONES,
    GROUPS: GROUPS,
    SUBGROUPS: SUBGROUPS,
    CATALOG: CATALOG,
    BY_ID: BY_ID,
    DAY_NAMES_EN: DAY_NAMES_EN,
    DAY_NAMES_UR: DAY_NAMES_UR,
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
