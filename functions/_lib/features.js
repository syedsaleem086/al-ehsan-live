// Canonical Frontend Feature Registry, Validation, Diffing & D1 Persistence for Al-Ehsan.
// Pure WebCrypto / ESM compatible with Cloudflare Pages Functions and Node 22.

import { sanitizeText } from './http.js';
import { toSqliteUtc } from './auth.js';

export const FEATURES_SETTING_KEY = 'frontend_features';
export const FEATURES_HISTORY_KEY = 'frontend_features_history';
export const FEATURES_SCHEMA_VERSION = 1;
export const DEFAULT_FEATURE_TIMEZONE = 'Asia/Kolkata';
export const MAX_FEATURE_HISTORY = 25;

const VALID_AUDIENCES = new Set(['all', 'mashaikh', 'admin']);
const VALID_SCHEDULE_MODES = new Set(['show_during', 'hide_during']);
const WALL_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const TIME_HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function f(id, group, order, titleEn, titleUr, subEn, subUr, extra = {}) {
  return Object.freeze({
    id,
    group,
    parent: extra.parent || '',
    order,
    titleEn,
    titleUr,
    subEn,
    subUr,
    icon: extra.icon || 'widgets',
    pillar: extra.pillar || '',
    routes: Object.freeze(Array.isArray(extra.routes) ? extra.routes : [])
  });
}

export const FEATURE_CATALOG = Object.freeze([
  // 1. Main App Sections (9 Home Screen Pillars + Sidebar + Routes)
  f('quran', 'sections', 1, 'Quran', 'قرآنِ کریم', 'Mushaf, Tafsir & Qaidah', 'مصحف، تفسیر اور قاعدہ', {
    icon: 'menu_book',
    pillar: 'quran',
    routes: ['quran', 'quran-surahs', 'quran-paras', 'quran-mushaf', 'quran-reader', 'quran-bookmarks', 'quran-tafsir', 'quran-qaida']
  }),
  f('mamulat', 'sections', 2, "Naqshbandi Ma'mulat", 'نقشبندی معمولات', 'Daily Routine', 'روزانہ معمولات', {
    icon: 'spa',
    pillar: 'mamulat',
    routes: ['mamulat', 'mamulat-muraqaba', 'mamulat-tasbiyat', 'mamulat-tilawat', 'mamulat-wuquf', 'mamulat-rabt', 'mamulat-card', 'mamulat-report']
  }),
  f('zikr', 'sections', 3, 'Zikr & Wazaif', 'ذکر و وظائف', 'Tasbeeh, Azkar & Wird', 'تسبیح، اذکار اور وظائف', {
    icon: 'brightness_7',
    pillar: 'zikr',
    routes: ['zikr', 'zikr-tasbeeh', 'zikr-adaab', 'zikr-morning', 'zikr-evening', 'zikr-quranic', 'zikr-misc']
  }),
  f('duas', 'sections', 4, 'Masnoon Duas', 'مسنون دعائیں', 'Daily & Protection', 'روزمرہ و حفاظت', {
    icon: 'volunteer_activism',
    pillar: 'duas',
    routes: ['duas', 'duas-cat']
  }),
  f('salat', 'sections', 5, 'Salat', 'نماز', 'Timings, Qibla & Qaza', 'اوقات، قبلہ اور قضا', {
    icon: 'schedule',
    pillar: 'salat',
    routes: ['salat', 'salat-timings', 'salat-inflight', 'salat-qibla', 'salat-masjid', 'salat-hijri', 'salat-qaza']
  }),
  f('masaail', 'sections', 6, 'Masaail', 'مسائل', 'Hanafi Fiqh', 'حنفی فقہ', {
    icon: 'balance',
    pillar: 'masaail',
    routes: ['masaail', 'masaail-cat']
  }),
  f('bayanaat', 'sections', 7, 'Bayanaat', 'بیانات', 'Peer Talha Qasmi DB', 'پیر طلحہ قاسمی دامت برکاتہم', {
    icon: 'podcasts',
    pillar: 'bayanaat',
    routes: ['bayanaat', 'bayanaat-watch', 'bayanaat-shorts']
  }),
  f('announcements', 'sections', 8, 'Announcements', 'اعلانات', 'Majalis, Khankah & Safar', 'مجالس، خانقاہ اور اسفار', {
    icon: 'campaign',
    pillar: 'announcements',
    routes: ['announcements']
  }),
  f('hundi', 'sections', 9, 'Digital Hundi', 'ڈیجیٹل ہنڈی', 'Daily Sadaqa', 'روزانہ صدقہ', {
    icon: 'savings',
    pillar: 'hundi',
    routes: ['hundi']
  }),

  // 2. Home Screen Widgets & Blocks (8)
  f('home_namaz_widget', 'home_widgets', 1, 'Prayer Times Bar', 'اوقاتِ نماز بار', 'Live countdown and five daily prayer timings', 'اگلی نماز کا وقت اور پانچ نمازوں کا جدول', {
    icon: 'schedule',
    pillar: 'salat'
  }),
  f('home_hundi_banner', 'home_widgets', 2, 'Morning Sadaqa Reminder', 'صبح کے صدقے کی یاددہانی', 'Daily morning Sadaqa reminder banner', 'صبح روزانہ صدقہ ڈالنے کی یاددہانی', {
    icon: 'wb_sunny',
    pillar: 'hundi'
  }),
  f('home_ayah_crest', 'home_widgets', 3, 'Quranic Ayah Banner', 'قرآنی آیت بینر', 'Featured Quranic verse banner at top of Home', 'ہوم اسکرین پر نمایاں قرآنی آیت', {
    icon: 'auto_stories',
    pillar: 'quran'
  }),
  f('home_progress_strip', 'home_widgets', 4, "Today's Progress Strip", 'آج کی پیش رفت', "Ma'mulat, Tasbeeh, and Reading Goal pills", 'معمولات، تسبیح اور تلاوت کے ہدف کا خلاصہ', {
    icon: 'insights',
    pillar: 'mamulat'
  }),
  f('home_daily_whisper', 'home_widgets', 5, 'Daily Ayah & Dua Card', 'روزانہ آیت و دعا', 'Rotating daily verse and supplication card', 'روزانہ تلاوت اور مسنون دعا کا کارڈ', {
    icon: 'auto_awesome',
    pillar: 'duas'
  }),
  f('home_resume_card', 'home_widgets', 6, 'Continue Reading Card', 'تلاوت جاری رکھیں کارڈ', 'Quick button to reopen your last Surah', 'آخری سورت دوبارہ کھولنے کا بٹن', {
    icon: 'play_circle',
    pillar: 'quran'
  }),
  f('home_quick_access', 'home_widgets', 7, 'Quick Access Shortcuts', 'فوری رسائی بٹن', 'Muraqabah, Hundi, My Report, and Inbox', 'مراقبہ، ہنڈی، رپورٹ اور ان باکس تک فوری رسائی', {
    icon: 'bolt',
    pillar: 'zikr'
  }),
  f('home_footer_help', 'home_widgets', 8, 'Home Help Link', 'ہوم مدد لنک', 'Help button shown at the bottom of Home', 'ہوم اسکرین کے نیچے مدد کا لنک', {
    icon: 'help',
    pillar: 'masaail'
  }),

  // 3. Menu, Top Bar & Support Tools (9)
  f('qaida', 'tools', 1, 'Noorani Qaida', 'نورانی قاعدہ', 'Complete Hardoi Qaida in sidebar and menu', 'سائیڈبار اور مینو میں مکمل نورانی قاعدہ', {
    icon: 'school',
    pillar: 'quran',
    routes: ['quran-qaida']
  }),
  f('inbox', 'tools', 2, 'Inbox & Receipts', 'ان باکس و رسیدیں', 'Top bar mail button, menu, and receipts', 'اوپری بار، مینو اور ڈیجیٹل رسیدیں', {
    icon: 'mail',
    pillar: 'announcements',
    routes: ['inbox']
  }),
  f('search', 'tools', 3, 'App Search', 'ایپ تلاش', 'Top bar search icon and full app search', 'اوپری بار اور مکمل ایپ تلاش', {
    icon: 'search',
    pillar: 'quran',
    routes: ['search']
  }),
  f('sulooq_ask', 'tools', 4, 'Ask a Question (Sulooq)', 'سوال پوچھیں (سلوک)', 'Private Sulooq guidance question form', 'سلوک سے متعلق رہنمائی فارم', {
    icon: 'forum',
    pillar: 'mamulat',
    routes: ['sulooq-ask']
  }),
  f('sulooq_faqs', 'tools', 5, 'Saalik FAQs', 'سالکین کے عام سوالات', 'Common Sulooq questions and answers', 'سلوک کے عام سوالات اور جوابات', {
    icon: 'quiz',
    pillar: 'mamulat',
    routes: ['sulooq-faqs']
  }),
  f('offline_manager', 'tools', 6, 'Offline Files', 'آف لائن مواد', 'Save Quran, audio, and books for offline use', 'قرآن، آڈیو اور کتب آف لائن محفوظ کریں', {
    icon: 'cloud_download',
    pillar: 'salat',
    routes: ['offline-manager']
  }),
  f('help_center', 'tools', 7, 'Help Center', 'مدد مرکز', 'Top bar help button, app tour, and guides', 'اوپری بار مدد بٹن اور ایپ رہنمائی', {
    icon: 'help_center',
    pillar: 'masaail'
  }),
  f('issue_reporter', 'tools', 8, 'Report an Issue', 'غلطی بتائیں', 'Feedback and screenshot tool in menu', 'مینو میں شکایت اور تجویز بھیجنے کا ٹول', {
    icon: 'flag',
    pillar: 'bayanaat'
  }),
  f('welcome_splash', 'tools', 9, 'Welcome Salam Screen', 'خوش آمدید سلام اسکرین', 'Greeting screen shown when opening the app', 'ایپ کھلنے پر السلام علیکم اسکرین', {
    icon: 'waving_hand',
    pillar: 'hundi'
  }),

  // 4. Inside-Module Sub-Features (37 across 6 modules)
  // 4a. Quran Sub-Features (6)
  f('quran_surahs', 'subfeatures', 1, '114 Surahs', '۱۱۴ سورتیں', 'Search & browse', 'تلاش اور فہرست', {
    parent: 'quran', icon: 'format_list_numbered', pillar: 'quran', routes: ['quran-surahs']
  }),
  f('quran_paras', 'subfeatures', 2, 'Paras & Juz', 'پارے اور منازل', '30 Paras · 7 Manzils', '۳۰ پارے · ۷ منازل', {
    parent: 'quran', icon: 'view_module', pillar: 'quran', routes: ['quran-paras']
  }),
  f('quran_mushaf', 'subfeatures', 3, '15-Line Mushaf', '۱۵ سطری مصحف', 'Classic 15-Line', 'روایتی ۱۵ سطری', {
    parent: 'quran', icon: 'auto_stories', pillar: 'quran', routes: ['quran-mushaf']
  }),
  f('quran_bookmarks', 'subfeatures', 4, 'Bookmarks', 'نشانیاں اور ختم', 'Saved, Notes & Khatm', 'محفوظ آیات اور ختم', {
    parent: 'quran', icon: 'bookmarks', pillar: 'quran', routes: ['quran-bookmarks']
  }),
  f('quran_tafsir', 'subfeatures', 5, 'Tafsir & Hifz', 'تفسیر اور حفظ', 'Tafsir & Memorization', 'تفسیر اور حفظ', {
    parent: 'quran', icon: 'school', pillar: 'quran', routes: ['quran-tafsir']
  }),
  f('quran_qaida', 'subfeatures', 6, 'Noorani Qaidah', 'نورانی قاعدہ', '29 Guided Lessons', '۲۹ رہنمائی اسباق', {
    parent: 'quran', icon: 'menu_book', pillar: 'quran', routes: ['quran-qaida']
  }),

  // 4b. Ma'mulat Sub-Features (7)
  f('mamulat_muraqaba', 'subfeatures', 1, 'Muraqaba', 'مراقبہ', 'Silent Contemplation', 'خاموش حضوری و ذکرِ قلب', {
    parent: 'mamulat', icon: 'self_improvement', pillar: 'mamulat', routes: ['mamulat-muraqaba']
  }),
  f('mamulat_tasbiyat', 'subfeatures', 2, 'Tasbiyat', 'تسبیحات', 'Awrad & Khatmat', 'اوراد اور ختماتِ شریفہ', {
    parent: 'mamulat', icon: 'spa', pillar: 'mamulat', routes: ['mamulat-tasbiyat']
  }),
  f('mamulat_tilawat', 'subfeatures', 3, 'Tilawat', 'تلاوتِ قرآن', "Daily Qur'an Portion", 'مسنون و معمول سورتیں', {
    parent: 'mamulat', icon: 'menu_book', pillar: 'mamulat', routes: ['mamulat-tilawat']
  }),
  f('mamulat_wuquf', 'subfeatures', 4, 'Wuquf-e-Qalbi', 'وقوفِ قلبی', 'Heart Awareness', 'ہر لمحہ دل کی بیداری', {
    parent: 'mamulat', icon: 'favorite', pillar: 'mamulat', routes: ['mamulat-wuquf']
  }),
  f('mamulat_rabt', 'subfeatures', 5, 'Rabt-e-Shaikh', 'ربطِ شیخ', 'Silsilah & Shajrah', 'سلسلۂ عالیہ و شجرۂ طیبہ', {
    parent: 'mamulat', icon: 'account_tree', pillar: 'mamulat', routes: ['mamulat-rabt']
  }),
  f('mamulat_report', 'subfeatures', 6, 'My Report', 'میری رپورٹ', 'Private Report & Log', 'میری رپورٹ اور روزنامچہ', {
    parent: 'mamulat', icon: 'assignment', pillar: 'mamulat', routes: ['mamulat-report']
  }),
  f('mamulat_card', 'subfeatures', 7, "Ma'mulat Card (PDF)", 'معمولات کارڈ (PDF)', 'Wazaif, Khatmaat & Shajra Tayyiba', 'وظائف، ختمات اور شجرۂ طیبہ', {
    parent: 'mamulat', icon: 'description', pillar: 'mamulat', routes: ['mamulat-card']
  }),

  // 4c. Zikr Sub-Features (6)
  f('zikr_tasbeeh', 'subfeatures', 1, 'Smart Tasbeeh', 'سمارٹ تسبیح', 'Digital Counter', 'ڈیجیٹل تسبیح کاؤنٹر', {
    parent: 'zikr', icon: 'touch_app', pillar: 'zikr', routes: ['zikr-tasbeeh']
  }),
  f('zikr_adaab', 'subfeatures', 2, 'Adaab-e-Zikr', 'آدابِ ذکر', 'Etiquette & Virtues', 'ذکر کے آداب و فضائل', {
    parent: 'zikr', icon: 'auto_stories', pillar: 'zikr', routes: ['zikr-adaab']
  }),
  f('zikr_morning', 'subfeatures', 3, 'Morning Azkar', 'صبح کے اذکار', 'After Fajr', 'بعد از فجر', {
    parent: 'zikr', icon: 'wb_sunny', pillar: 'zikr', routes: ['zikr-morning']
  }),
  f('zikr_evening', 'subfeatures', 4, 'Evening Azkar', 'شام کے اذکار', 'Night Shield & Duas', 'شام و رات کا حصار', {
    parent: 'zikr', icon: 'bedtime', pillar: 'zikr', routes: ['zikr-evening']
  }),
  f('zikr_quranic', 'subfeatures', 5, 'Quranic Wazaif', 'قرآنی وظائف', 'Manzil · Shifa · 40', 'منزل · شفا · 40 ربّنا', {
    parent: 'zikr', icon: 'verified', pillar: 'zikr', routes: ['zikr-quranic']
  }),
  f('zikr_misc', 'subfeatures', 6, 'Misc. Zikr', 'متفرق اذکار', 'Litanies · 99 Names', 'حزب البحر · 99 اسماء', {
    parent: 'zikr', icon: 'auto_awesome', pillar: 'zikr', routes: ['zikr-misc']
  }),

  // 4d. Masnoon Duas Categories (6)
  f('duas_daily', 'subfeatures', 1, 'Daily Routines', 'روزمرہ کی دعائیں', 'Waking, Eating, Sleep', 'جاگنا، کھانا، سونا', {
    parent: 'duas', icon: 'wb_sunny', pillar: 'duas'
  }),
  f('duas_worship', 'subfeatures', 2, 'Worship & Masjid', 'عبادت اور مسجد', 'Wudu, Adhan, Prayer', 'وضو، اذان، نماز، حج', {
    parent: 'duas', icon: 'mosque', pillar: 'duas'
  }),
  f('duas_travel', 'subfeatures', 3, 'Travel & Safar', 'سفر اور سواری', 'Journey, Flight & Return', 'سفر، پرواز اور واپسی', {
    parent: 'duas', icon: 'flight', pillar: 'duas'
  }),
  f('duas_social', 'subfeatures', 4, 'Social & Home', 'سماجی و مواقع', 'Sick, Nikah, Greetings', 'عیادت، نکاح، ملاقات', {
    parent: 'duas', icon: 'groups', pillar: 'duas'
  }),
  f('duas_protection', 'subfeatures', 5, 'Protection', 'حفاظت و پریشانی', 'Anxiety, Rain, Relief', 'پریشانی، بارش، حفاظت', {
    parent: 'duas', icon: 'shield', pillar: 'duas'
  }),
  f('duas_misc', 'subfeatures', 6, 'Misc. Duas', 'متفرق دعائیں', 'Rabbana, Kalimas, Hajat', 'ربنا، کلمات، حاجات', {
    parent: 'duas', icon: 'auto_awesome', pillar: 'duas'
  }),

  // 4e. Salat Sub-Features (6)
  f('salat_timings', 'subfeatures', 1, 'Prayer Timings', 'اوقاتِ نماز', 'Timetable & Alerts', 'جدول اور اوقات', {
    parent: 'salat', icon: 'schedule', pillar: 'salat', routes: ['salat-timings']
  }),
  f('salat_inflight', 'subfeatures', 2, 'In-Flight Namaz', 'دورانِ پرواز', 'World Map & Cabin', 'عالمی نقشہ و پرواز', {
    parent: 'salat', icon: 'flight_takeoff', pillar: 'salat', routes: ['salat-inflight']
  }),
  f('salat_qibla', 'subfeatures', 3, 'Qibla Compass', 'قبلہ کمپاس', 'Direction to Makkah', 'مکہ مکرمہ کی سمت', {
    parent: 'salat', icon: 'explore', pillar: 'salat', routes: ['salat-qibla']
  }),
  f('salat_masjid', 'subfeatures', 4, 'Masjid Near Me', 'قریبی مساجد', 'Nearby & Iqamah', 'مساجد اور جماعت', {
    parent: 'salat', icon: 'mosque', pillar: 'salat', routes: ['salat-masjid']
  }),
  f('salat_hijri', 'subfeatures', 5, 'Islamic Calendar', 'اسلامی کیلنڈر', 'Fasting & Events', 'روزے اور اسلامی دن', {
    parent: 'salat', icon: 'calendar_month', pillar: 'salat', routes: ['salat-hijri']
  }),
  f('salat_qaza', 'subfeatures', 6, 'Qaza-e-Umri', 'قضائے عمری', 'Private Tracker', 'قضا نمازوں کا حساب', {
    parent: 'salat', icon: 'history', pillar: 'salat', routes: ['salat-qaza']
  }),

  // 4f. Masaail Categories (6)
  f('masaail_aqaaid', 'subfeatures', 1, 'Aqaaid', 'عقائد و ایمان', 'Beliefs & Foundations', 'توحید، رسالت و ایمان', {
    parent: 'masaail', icon: 'menu_book', pillar: 'masaail'
  }),
  f('masaail_taharat', 'subfeatures', 2, 'Taharat', 'طہارت و پاکی', 'Wudu, Ghusl & Purity', 'وضو، غسل اور تیمم', {
    parent: 'masaail', icon: 'water_drop', pillar: 'masaail'
  }),
  f('masaail_salat', 'subfeatures', 3, 'Salat', 'مسائلِ نماز', 'How to Pray & 51 Sunnahs', 'طریقۂ نماز اور ۵۱ سنتیں', {
    parent: 'masaail', icon: 'mosque', pillar: 'masaail'
  }),
  f('masaail_tijarat', 'subfeatures', 4, 'Tijarat & Mulazimat', 'تجارت و ملازمت', 'Halal Trade & Work', 'حلال روزی و معاملات', {
    parent: 'masaail', icon: 'balance', pillar: 'masaail'
  }),
  f('masaail_fasting', 'subfeatures', 5, 'Fasting', 'روزہ و اعتکاف', "Ramadan & I'tikaf", 'رمضان، قضا اور اعتکاف', {
    parent: 'masaail', icon: 'dark_mode', pillar: 'masaail'
  }),
  f('masaail_misc', 'subfeatures', 6, 'Misc. Masaail', 'متفرق مسائل', 'Zakat, Hajj & Nikah', 'زکوٰۃ، حج اور نکاح', {
    parent: 'masaail', icon: 'layers', pillar: 'masaail'
  })
]);

export const FEATURE_BY_ID = Object.freeze(
  Object.fromEntries(FEATURE_CATALOG.map((item) => [item.id, item]))
);

export const ALL_FEATURE_IDS = Object.freeze(FEATURE_CATALOG.map((item) => item.id));

export function isValidTimezone(tz) {
  if (typeof tz !== 'string') return false;
  const s = tz.trim();
  if (!s || s.length > 64) return false;
  if (s === 'local' || s === 'UTC') return true;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: s }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}

export function defaultSchedule(tz = DEFAULT_FEATURE_TIMEZONE) {
  return {
    enabled: false,
    mode: 'show_during',
    timezone: isValidTimezone(tz) ? tz : DEFAULT_FEATURE_TIMEZONE,
    startAt: '',
    endAt: '',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    dailyStart: '',
    dailyEnd: ''
  };
}

export function buildDefaultFeatureEntry(meta) {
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
    schedule: defaultSchedule(DEFAULT_FEATURE_TIMEZONE)
  };
}

export function buildDefaultFeaturesConfig(opts = {}) {
  const includeMeta = Boolean(opts && opts.includeMeta === true);
  const features = {};
  for (let i = 0; i < FEATURE_CATALOG.length; i++) {
    const meta = FEATURE_CATALOG[i];
    features[meta.id] = buildDefaultFeatureEntry(meta);
  }
  const base = {
    schemaVersion: FEATURES_SCHEMA_VERSION,
    revision: 1,
    defaultTimezone: DEFAULT_FEATURE_TIMEZONE,
    features
  };
  if (includeMeta) {
    base.updatedAt = null;
    base.updatedBy = '';
  }
  return base;
}

function normalizeSchedule(raw, fallbackTz, strict) {
  const def = defaultSchedule(fallbackTz);
  if (raw === undefined || raw === null) return { ok: true, value: def };
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return strict ? { ok: false, error: 'invalid_schedule' } : { ok: true, value: def };
  }

  const enabled = Boolean(raw.enabled === true);
  const rawMode = typeof raw.mode === 'string' ? raw.mode.trim().toLowerCase() : 'show_during';
  if (strict && raw.mode !== undefined && !VALID_SCHEDULE_MODES.has(rawMode)) {
    return { ok: false, error: 'invalid_schedule_mode' };
  }
  const mode = VALID_SCHEDULE_MODES.has(rawMode) ? rawMode : 'show_during';

  const rawTz = typeof raw.timezone === 'string' && raw.timezone.trim() ? raw.timezone.trim() : fallbackTz;
  if (strict && raw.timezone !== undefined && raw.timezone !== '' && !isValidTimezone(rawTz)) {
    return { ok: false, error: 'invalid_timezone' };
  }
  const timezone = isValidTimezone(rawTz) ? rawTz : def.timezone;

  const startAt = typeof raw.startAt === 'string' ? raw.startAt.trim().slice(0, 16) : '';
  const endAt = typeof raw.endAt === 'string' ? raw.endAt.trim().slice(0, 16) : '';
  if (strict) {
    if (startAt && !WALL_DATETIME_RE.test(startAt)) return { ok: false, error: 'invalid_schedule_date' };
    if (endAt && !WALL_DATETIME_RE.test(endAt)) return { ok: false, error: 'invalid_schedule_date' };
    if (startAt && endAt && endAt < startAt) return { ok: false, error: 'invalid_schedule_range' };
  }

  const safeStartAt = WALL_DATETIME_RE.test(startAt) ? startAt : '';
  const safeEndAt = WALL_DATETIME_RE.test(endAt) && (!safeStartAt || endAt >= safeStartAt) ? endAt : '';

  const dailyStart = typeof raw.dailyStart === 'string' ? raw.dailyStart.trim().slice(0, 5) : '';
  const dailyEnd = typeof raw.dailyEnd === 'string' ? raw.dailyEnd.trim().slice(0, 5) : '';
  if (strict) {
    if (dailyStart && !TIME_HHMM_RE.test(dailyStart)) return { ok: false, error: 'invalid_schedule_time' };
    if (dailyEnd && !TIME_HHMM_RE.test(dailyEnd)) return { ok: false, error: 'invalid_schedule_time' };
    if ((dailyStart && !dailyEnd) || (!dailyStart && dailyEnd)) {
      return { ok: false, error: 'invalid_schedule_time_pair' };
    }
  }
  const safeDailyStart = TIME_HHMM_RE.test(dailyStart) && TIME_HHMM_RE.test(dailyEnd) ? dailyStart : '';
  const safeDailyEnd = safeDailyStart ? dailyEnd : '';

  let daysOfWeek = [0, 1, 2, 3, 4, 5, 6];
  if (Array.isArray(raw.daysOfWeek)) {
    const uniq = new Set();
    for (let i = 0; i < raw.daysOfWeek.length; i++) {
      const d = Number(raw.daysOfWeek[i]);
      if (Number.isInteger(d) && d >= 0 && d <= 6) {
        uniq.add(d);
      } else if (strict) {
        return { ok: false, error: 'invalid_schedule_days' };
      }
    }
    if (uniq.size > 0) {
      daysOfWeek = Array.from(uniq).sort((a, b) => a - b);
    } else if (strict && enabled) {
      return { ok: false, error: 'invalid_schedule_days' };
    }
  }

  return {
    ok: true,
    value: {
      enabled,
      mode,
      timezone,
      startAt: safeStartAt,
      endAt: safeEndAt,
      daysOfWeek,
      dailyStart: safeDailyStart,
      dailyEnd: safeDailyEnd
    }
  };
}

export function validateAndNormalizeFeaturesConfig(raw, opts = {}) {
  const strict = Boolean(opts && opts.strict === true);
  const existing = opts && opts.existing ? opts.existing : null;
  const fallback = buildDefaultFeaturesConfig();

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    if (strict) return { ok: false, error: 'invalid_feature_config', message: 'Feature settings must be an object.' };
    return { ok: true, value: fallback };
  }

  const rawTz = typeof raw.defaultTimezone === 'string' && raw.defaultTimezone.trim()
    ? raw.defaultTimezone.trim()
    : (existing && existing.defaultTimezone) || DEFAULT_FEATURE_TIMEZONE;
  if (strict && raw.defaultTimezone !== undefined && !isValidTimezone(rawTz)) {
    return { ok: false, error: 'invalid_timezone', message: 'Please choose a valid timezone.' };
  }
  const defaultTimezone = isValidTimezone(rawTz) ? rawTz : DEFAULT_FEATURE_TIMEZONE;

  // Support features provided either as a map { [id]: entry } or an array [ { id, ... } ]
  let incomingMap = {};
  if (Array.isArray(raw.features)) {
    for (let i = 0; i < raw.features.length; i++) {
      const item = raw.features[i];
      if (!item || typeof item !== 'object' || typeof item.id !== 'string') {
        if (strict) return { ok: false, error: 'invalid_feature_entry', message: 'Each feature entry must include a valid ID.' };
        continue;
      }
      incomingMap[item.id.trim()] = item;
    }
  } else if (raw.features && typeof raw.features === 'object') {
    incomingMap = raw.features;
  } else if (strict) {
    return { ok: false, error: 'invalid_feature_config', message: 'Missing features map.' };
  }

  if (strict) {
    const keys = Object.keys(incomingMap);
    for (let i = 0; i < keys.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(FEATURE_BY_ID, keys[i])) {
        return {
          ok: false,
          error: 'unknown_feature_id',
          message: `Unknown feature "${keys[i]}".`
        };
      }
    }
  }

  const outFeatures = {};
  for (let i = 0; i < FEATURE_CATALOG.length; i++) {
    const meta = FEATURE_CATALOG[i];
    const baseEntry = (existing && existing.features && existing.features[meta.id]) || buildDefaultFeatureEntry(meta);
    const inc = Object.prototype.hasOwnProperty.call(incomingMap, meta.id) ? incomingMap[meta.id] : null;

    if (!inc || typeof inc !== 'object') {
      outFeatures[meta.id] = {
        ...baseEntry,
        id: meta.id,
        schedule: { ...baseEntry.schedule, daysOfWeek: [...(baseEntry.schedule?.daysOfWeek || [0, 1, 2, 3, 4, 5, 6])] }
      };
      continue;
    }

    let order = baseEntry.order;
    if (inc.order !== undefined) {
      const n = Number(inc.order);
      if (!Number.isInteger(n) || n < 1 || n > 500) {
        if (strict) return { ok: false, error: 'invalid_feature_order', message: `Invalid order for "${meta.titleEn}".` };
      } else {
        order = n;
      }
    }

    let visible = baseEntry.visible;
    if (inc.visible !== undefined) {
      if (strict && typeof inc.visible !== 'boolean') {
        return { ok: false, error: 'invalid_feature_visibility', message: `Visibility for "${meta.titleEn}" must be on or off.` };
      }
      visible = Boolean(inc.visible);
    }

    const titleEn = inc.titleEn !== undefined ? sanitizeText(String(inc.titleEn || ''), 80, false) : baseEntry.titleEn;
    const titleUr = inc.titleUr !== undefined ? sanitizeText(String(inc.titleUr || ''), 100, false) : baseEntry.titleUr;
    const subEn = inc.subEn !== undefined ? sanitizeText(String(inc.subEn || ''), 120, false) : baseEntry.subEn;
    const subUr = inc.subUr !== undefined ? sanitizeText(String(inc.subUr || ''), 140, false) : baseEntry.subUr;
    const noticeEn = inc.noticeEn !== undefined ? sanitizeText(String(inc.noticeEn || ''), 200, false) : baseEntry.noticeEn;
    const noticeUr = inc.noticeUr !== undefined ? sanitizeText(String(inc.noticeUr || ''), 240, false) : baseEntry.noticeUr;

    let audience = baseEntry.audience || 'all';
    if (inc.audience !== undefined) {
      const a = String(inc.audience || '').trim().toLowerCase();
      if (strict && !VALID_AUDIENCES.has(a)) {
        return { ok: false, error: 'invalid_feature_audience', message: `Invalid audience for "${meta.titleEn}".` };
      }
      if (VALID_AUDIENCES.has(a)) audience = a;
    }

    const schedRes = inc.schedule !== undefined
      ? normalizeSchedule(inc.schedule, defaultTimezone, strict)
      : { ok: true, value: { ...baseEntry.schedule, daysOfWeek: [...(baseEntry.schedule?.daysOfWeek || [0, 1, 2, 3, 4, 5, 6])] } };

    if (!schedRes.ok) {
      const messages = {
        invalid_schedule: `Invalid schedule settings for "${meta.titleEn}".`,
        invalid_schedule_mode: `Invalid schedule mode for "${meta.titleEn}".`,
        invalid_timezone: `Invalid timezone for "${meta.titleEn}".`,
        invalid_schedule_date: `Start or end date is invalid for "${meta.titleEn}".`,
        invalid_schedule_range: `End date must be after start date for "${meta.titleEn}".`,
        invalid_schedule_time: `Daily start or end time is invalid for "${meta.titleEn}".`,
        invalid_schedule_time_pair: `Please set both start and end daily times for "${meta.titleEn}".`,
        invalid_schedule_days: `Please choose at least one day of the week for "${meta.titleEn}".`
      };
      return { ok: false, error: schedRes.error, message: messages[schedRes.error] || 'Invalid schedule.' };
    }

    outFeatures[meta.id] = {
      id: meta.id,
      order,
      visible,
      titleEn,
      titleUr,
      subEn,
      subUr,
      audience,
      noticeEn,
      noticeUr,
      schedule: schedRes.value
    };
  }

  const prevRev = Number(existing && existing.revision) || Number(raw.revision) || 1;
  const revision = opts && opts.bumpRevision ? prevRev + 1 : Math.max(1, prevRev);

  return {
    ok: true,
    value: {
      schemaVersion: FEATURES_SCHEMA_VERSION,
      revision,
      defaultTimezone,
      features: outFeatures
    }
  };
}

export function summarizeFeatureChanges(beforeCfg, afterCfg) {
  const before = (beforeCfg && beforeCfg.features) || {};
  const after = (afterCfg && afterCfg.features) || {};
  const summary = {
    hidden: [],
    shown: [],
    renamed: [],
    reordered: [],
    scheduled: [],
    audienceChanged: []
  };

  for (let i = 0; i < FEATURE_CATALOG.length; i++) {
    const meta = FEATURE_CATALOG[i];
    const b = before[meta.id] || buildDefaultFeatureEntry(meta);
    const a = after[meta.id] || buildDefaultFeatureEntry(meta);
    const label = a.titleEn || meta.titleEn;

    if (b.visible !== a.visible) {
      if (a.visible) summary.shown.push(label);
      else summary.hidden.push(label);
    }
    if (b.titleEn !== a.titleEn || b.titleUr !== a.titleUr || b.subEn !== a.subEn || b.subUr !== a.subUr) {
      summary.renamed.push(`${meta.titleEn} -> ${a.titleEn || meta.titleEn}`);
    }
    if (b.order !== a.order) {
      summary.reordered.push(`${label} (#${a.order})`);
    }
    if (JSON.stringify(b.schedule) !== JSON.stringify(a.schedule)) {
      summary.scheduled.push(a.schedule && a.schedule.enabled ? `${label} (scheduled)` : `${label} (schedule off)`);
    }
    if ((b.audience || 'all') !== (a.audience || 'all')) {
      summary.audienceChanged.push(`${label} (${a.audience})`);
    }
  }

  const compact = {};
  if (summary.hidden.length) compact.hidden = summary.hidden.slice(0, 12);
  if (summary.shown.length) compact.shown = summary.shown.slice(0, 12);
  if (summary.renamed.length) compact.renamed = summary.renamed.slice(0, 12);
  if (summary.reordered.length) compact.reordered = summary.reordered.slice(0, 12);
  if (summary.scheduled.length) compact.scheduled = summary.scheduled.slice(0, 12);
  if (summary.audienceChanged.length) compact.audienceChanged = summary.audienceChanged.slice(0, 12);
  if (beforeCfg && afterCfg && beforeCfg.defaultTimezone !== afterCfg.defaultTimezone) {
    compact.timezone = `${beforeCfg.defaultTimezone} -> ${afterCfg.defaultTimezone}`;
  }
  return compact;
}

export async function getFrontendFeaturesConfig(db, opts = {}) {
  const includeMeta = Boolean(opts && opts.includeMeta === true);
  const fallback = buildDefaultFeaturesConfig({ includeMeta });
  if (!db) return fallback;

  try {
    const row = await db
      .prepare('SELECT value_json, updated_at, updated_by FROM app_settings WHERE key = ? LIMIT 1')
      .bind(FEATURES_SETTING_KEY)
      .first();
    if (!row || typeof row.value_json !== 'string' || !row.value_json.trim()) {
      return fallback;
    }
    let parsed = null;
    try {
      parsed = JSON.parse(row.value_json);
    } catch {
      return fallback;
    }
    const norm = validateAndNormalizeFeaturesConfig(parsed, { strict: false });
    if (!norm.ok) return fallback;
    const out = { ...norm.value };
    if (includeMeta) {
      out.updatedAt = row.updated_at || null;
      out.updatedBy = row.updated_by || '';
    }
    return out;
  } catch {
    return fallback;
  }
}

export function buildResetFeaturesConfig(existingCfg, opts = {}) {
  const scope = String((opts && opts.scope) || 'all').trim().toLowerCase();
  const group = String((opts && opts.group) || '').trim().toLowerCase();
  const parent = String((opts && opts.parent) || '').trim().toLowerCase();
  const featureId = String((opts && opts.featureId) || '').trim();
  const base = existingCfg && existingCfg.features
    ? validateAndNormalizeFeaturesConfig(existingCfg, { strict: false }).value
    : buildDefaultFeaturesConfig();

  const nextFeatures = {};
  let resetCount = 0;
  for (let i = 0; i < FEATURE_CATALOG.length; i++) {
    const meta = FEATURE_CATALOG[i];
    const shouldReset =
      scope === 'all' ||
      (scope === 'group' && meta.group === group) ||
      (scope === 'subgroup' && meta.group === 'subfeatures' && meta.parent === parent) ||
      (scope === 'feature' && meta.id === featureId);

    if (shouldReset) {
      nextFeatures[meta.id] = buildDefaultFeatureEntry(meta);
      nextFeatures[meta.id].schedule.timezone = scope === 'all'
        ? DEFAULT_FEATURE_TIMEZONE
        : (base.defaultTimezone || DEFAULT_FEATURE_TIMEZONE);
      resetCount++;
    } else {
      const prev = base.features[meta.id] || buildDefaultFeatureEntry(meta);
      nextFeatures[meta.id] = {
        ...prev,
        schedule: {
          ...prev.schedule,
          daysOfWeek: [...(prev.schedule?.daysOfWeek || [0, 1, 2, 3, 4, 5, 6])]
        }
      };
    }
  }

  return {
    resetCount,
    config: {
      schemaVersion: FEATURES_SCHEMA_VERSION,
      revision: (Number(base.revision) || 1) + 1,
      defaultTimezone: scope === 'all' ? DEFAULT_FEATURE_TIMEZONE : (base.defaultTimezone || DEFAULT_FEATURE_TIMEZONE),
      features: nextFeatures
    }
  };
}

export function buildHumanChangeSummary(diff, fallbackEn = 'Updated app features', fallbackUr = 'ایپ کی سہولیات اپ ڈیٹ کی گئیں') {
  const partsEn = [];
  const partsUr = [];
  if (diff && typeof diff === 'object') {
    if (Array.isArray(diff.hidden) && diff.hidden.length) {
      partsEn.push(`Hid ${diff.hidden.slice(0, 2).join(', ')}${diff.hidden.length > 2 ? ` (+${diff.hidden.length - 2})` : ''}`);
      partsUr.push(`${diff.hidden.length} حصے پوشیدہ کیے`);
    }
    if (Array.isArray(diff.shown) && diff.shown.length) {
      partsEn.push(`Showed ${diff.shown.slice(0, 2).join(', ')}${diff.shown.length > 2 ? ` (+${diff.shown.length - 2})` : ''}`);
      partsUr.push(`${diff.shown.length} حصے ظاہر کیے`);
    }
    if (Array.isArray(diff.renamed) && diff.renamed.length) {
      partsEn.push(`Renamed ${diff.renamed.length === 1 ? diff.renamed[0] : `${diff.renamed.length} items`}`);
      partsUr.push(`${diff.renamed.length} نام تبدیل کیے`);
    }
    if (Array.isArray(diff.reordered) && diff.reordered.length) {
      partsEn.push(`Reordered ${diff.reordered.length} item${diff.reordered.length > 1 ? 's' : ''}`);
      partsUr.push(`${diff.reordered.length} حصوں کی ترتیب بدلی`);
    }
    if (Array.isArray(diff.scheduled) && diff.scheduled.length) {
      partsEn.push(`Updated schedule for ${diff.scheduled.length} item${diff.scheduled.length > 1 ? 's' : ''}`);
      partsUr.push(`${diff.scheduled.length} حصوں کا وقت مقرر کیا`);
    }
    if (Array.isArray(diff.audienceChanged) && diff.audienceChanged.length) {
      partsEn.push(`Updated access for ${diff.audienceChanged.length} item${diff.audienceChanged.length > 1 ? 's' : ''}`);
      partsUr.push(`${diff.audienceChanged.length} حصوں کی رسائی بدلی`);
    }
  }
  return {
    en: partsEn.length ? partsEn.slice(0, 3).join(' · ') : fallbackEn,
    ur: partsUr.length ? partsUr.slice(0, 3).join(' · ') : fallbackUr
  };
}

export async function getFrontendFeaturesHistory(db) {
  if (!db) return [];
  try {
    const row = await db
      .prepare('SELECT value_json FROM app_settings WHERE key = ? LIMIT 1')
      .bind(FEATURES_HISTORY_KEY)
      .first();
    if (!row || typeof row.value_json !== 'string' || !row.value_json.trim()) return [];
    const parsed = JSON.parse(row.value_json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function appendFrontendFeaturesHistory(db, entry) {
  if (!db || !entry || typeof entry !== 'object') return [];
  const existing = await getFrontendFeaturesHistory(db);
  const safeEntry = {
    id: sanitizeText(entry.id || `rev_${entry.revision || Date.now()}`, 64),
    revision: Number(entry.revision) || 1,
    action: sanitizeText(entry.action || 'save', 40),
    labelEn: sanitizeText(entry.labelEn || 'Updated app features', 180),
    labelUr: sanitizeText(entry.labelUr || 'ایپ کی سہولیات اپ ڈیٹ کی گئیں', 220),
    actorName: sanitizeText(entry.actorName || 'Super Admin', 80),
    actorEmail: sanitizeText(entry.actorEmail || '', 120),
    savedAt: entry.savedAt || toSqliteUtc(),
    config: {
      schemaVersion: FEATURES_SCHEMA_VERSION,
      revision: Number(entry.revision) || 1,
      defaultTimezone: (entry.config && entry.config.defaultTimezone) || DEFAULT_FEATURE_TIMEZONE,
      features: (entry.config && entry.config.features) || {}
    }
  };
  const next = [safeEntry, ...existing].slice(0, MAX_FEATURE_HISTORY);

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS app_settings (
         key TEXT PRIMARY KEY,
         value_json TEXT NOT NULL DEFAULT '{}',
         updated_by TEXT NOT NULL DEFAULT '',
         updated_at TEXT NOT NULL DEFAULT ''
       )`
    )
    .run();

  await db
    .prepare(
      `INSERT INTO app_settings (key, value_json, updated_by, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value_json = excluded.value_json,
         updated_by = excluded.updated_by,
         updated_at = excluded.updated_at`
    )
    .bind(FEATURES_HISTORY_KEY, JSON.stringify(next), safeEntry.actorName || 'super_admin', safeEntry.savedAt)
    .run();

  return next;
}

export function serializeHistoryForAdmin(historyList) {
  if (!Array.isArray(historyList)) return [];
  return historyList.map((item) => ({
    id: item.id,
    revision: item.revision,
    action: item.action,
    labelEn: item.labelEn,
    labelUr: item.labelUr,
    actorName: item.actorName || 'Super Admin',
    savedAt: item.savedAt || null
  }));
}

export async function saveFrontendFeaturesConfig(db, config, updatedBy) {
  if (!db) {
    throw new Error('db_not_configured');
  }
  const safeUpdatedBy = sanitizeText(updatedBy || 'super_admin', 128) || 'super_admin';
  const updatedAt = toSqliteUtc();
  const valueJson = JSON.stringify({
    schemaVersion: config.schemaVersion || FEATURES_SCHEMA_VERSION,
    revision: Number(config.revision) || 1,
    defaultTimezone: config.defaultTimezone || DEFAULT_FEATURE_TIMEZONE,
    features: config.features || {}
  });

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS app_settings (
         key TEXT PRIMARY KEY,
         value_json TEXT NOT NULL DEFAULT '{}',
         updated_by TEXT NOT NULL DEFAULT '',
         updated_at TEXT NOT NULL DEFAULT ''
       )`
    )
    .run();

  await db
    .prepare(
      `INSERT INTO app_settings (key, value_json, updated_by, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value_json = excluded.value_json,
         updated_by = excluded.updated_by,
         updated_at = excluded.updated_at`
    )
    .bind(FEATURES_SETTING_KEY, valueJson, safeUpdatedBy, updatedAt)
    .run();

  return {
    ...config,
    updatedAt,
    updatedBy: safeUpdatedBy
  };
}
