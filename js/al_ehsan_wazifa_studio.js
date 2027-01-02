/*!
 * Al-Ehsan Wazifa Studio & Whole-Cycle Recitation Theater v1.0.0
 * Native MyQuran-parity Wazifa Manager, Builder, Bottom Sub-Sheet,
 * Whole-Cycle Recitation Theater, Floating Mini-Bar, and A4 Print/PDF Engine.
 * 100% Offline-First, Zero External Dependencies, AlQuran Neo v5x1 Hanafi Dual-Madd.
 * Exposes window.AEWazifaStudio.
 */
(function (global) {
  'use strict';

  function wsFm() { return global.AEFeatures || null; }
  function wsVis(id) { var F = wsFm(); return !F || F.isVisible(id); }
  function wsTitle(id, en, ur) { var F = wsFm(); return F ? F.getTitle(id, en, ur) : (isUr() ? (ur || en) : (en || ur)); }
  function wsOrder(list, idKey) { var F = wsFm(); return F ? F.applyList(list, idKey || 'fid') : list; }

  function wsVisibleTemplates() {
    if (!wsVis('studio_templates')) return [];
    return wsOrder(WAZIFA_TEMPLATES, 'fid');
  }

  function wsTemplatesBtnLabel(count) {
    return wsTitle('studio_templates', 'Templates', 'تیار وظائف') + ' (' + count + ')';
  }

  function wsVisibleTabs() {
    var defs = [
      { fid: 'studio_tab_manager', key: 'manager', icon: 'bookmarks', en: 'My Wazaif', ur: 'میرے وظائف' },
      { fid: 'studio_tab_builder', key: 'builder', icon: 'edit_note', en: 'Create / Edit', ur: 'بنائیں / ترمیم' }
    ];
    return wsOrder(defs, 'fid');
  }

  function wsResolveTab() {
    var visTabs = wsVisibleTabs();
    if (!visTabs.length) return 'none';
    if (studioView.tab === 'read') {
      return wsVis('studio_tab_manager') ? 'read' : visTabs[0].key;
    }
    if (studioView.tab === 'manager' && wsVis('studio_tab_manager')) return 'manager';
    if (studioView.tab === 'builder' && wsVis('studio_tab_builder')) return 'builder';
    return visTabs[0].key;
  }

  var STUDIO_KEY = 'ae_wazifa_studio_v1';
  var DRAFT_KEY = 'ae_wazifa_draft_v1';
  var CHECKPOINT_KEY = 'ae_wazifa_checkpoints_v1';
  var SETTINGS_KEY = 'ae_wazifa_settings_v1';

  var DEFAULT_RECITER = 'Alafasy_128kbps';
  var MAX_CUSTOM_REPEAT = 10000;
  var MAX_IMPORT_BYTES = 2 * 1024 * 1024;
  var MAX_IMPORT_STEPS = 500;
  var MAX_CHECKPOINTS = 20;

  var GAP_OPTIONS_MS = [0, 800, 1500, 3000];
  var SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

  var LOCAL_AUDIO = Object.freeze({
    tasmiyah: './audio/tasmiyah.mp3',
    taawwuz: './audio/taawwuz.mp3',
    durood_ibrahimi: './audio/durood_ibrahimi.mp3',
    durood_short: './audio/durood_short.mp3',
    subhanallah: './audio/subhanallah.mp3',
    alhamdulillah: './audio/alhamdulillah.mp3',
    allahu_akbar: './audio/allahu_akbar.mp3'
  });

  var FALLBACK_RECITERS = Object.freeze([
    { id: 'Alafasy_128kbps', name: 'Mishary Rashid Alafasy (128kbps)' },
    { id: 'Abdurrahmaan_As-Sudais_192kbps', name: 'Abdurrahmaan As-Sudais (192kbps)' },
    { id: 'Husary_128kbps', name: 'Mahmoud Khalil Al-Husary (128kbps)' },
    { id: 'Abdul_Basit_Murattal_192kbps', name: 'Abdul Basit Murattal (192kbps)' },
    { id: 'MaherAlMuaiqly128kbps', name: 'Maher Al-Muaiqly (128kbps)' },
    { id: 'Minshawy_Murattal_128kbps', name: 'Mohamed Siddiq Al-Minshawi (128kbps)' },
    { id: 'Ghamadi_40kbps', name: 'Saad Al-Ghamdi (40kbps)' },
    { id: 'Saood_ash-Shuraym_128kbps', name: 'Saood Ash-Shuraym (128kbps)' }
  ]);

  var SURAH_LIST_114 = [
    [1, 'Al-Fatihah', 'الفاتحة', 7], [2, 'Al-Baqarah', 'البقرة', 286], [3, 'Aal-e-Imran', 'آل عمران', 200], [4, 'An-Nisa', 'النساء', 176],
    [5, "Al-Ma'idah", 'المائدة', 120], [6, "Al-An'am", 'الأنعام', 165], [7, "Al-A'raf", 'الأعراف', 206], [8, 'Al-Anfal', 'الأنفال', 75],
    [9, 'At-Tawbah', 'التوبة', 129], [10, 'Yunus', 'يونس', 109], [11, 'Hud', 'هود', 123], [12, 'Yusuf', 'يوسف', 111],
    [13, "Ar-Ra'd", 'الرعد', 43], [14, 'Ibrahim', 'إبراهيم', 52], [15, 'Al-Hijr', 'الحجر', 99], [16, 'An-Nahl', 'النحل', 128],
    [17, 'Al-Isra', 'الإسراء', 111], [18, 'Al-Kahf', 'الكهف', 110], [19, 'Maryam', 'مريم', 98], [20, 'Ta-Ha', 'طه', 135],
    [21, 'Al-Anbiya', 'الأنبياء', 112], [22, 'Al-Hajj', 'الحج', 78], [23, "Al-Mu'minun", 'المؤمنون', 118], [24, 'An-Nur', 'النور', 64],
    [25, 'Al-Furqan', 'الفرقان', 77], [26, "Ash-Shu'ara", 'الشعراء', 227], [27, 'An-Naml', 'النمل', 93], [28, 'Al-Qasas', 'القصص', 88],
    [29, 'Al-Ankabut', 'العنكبوت', 69], [30, 'Ar-Rum', 'الروم', 60], [31, 'Luqman', 'لقمان', 34], [32, 'As-Sajdah', 'السجدة', 30],
    [33, 'Al-Ahzab', 'الأحزاب', 73], [34, 'Saba', 'سبأ', 54], [35, 'Fatir', 'فاطر', 45], [36, 'Yaseen', 'يس', 83],
    [37, 'As-Saffat', 'الصافات', 182], [38, 'Sad', 'ص', 88], [39, 'Az-Zumar', 'الزمر', 75], [40, 'Ghafir', 'غافر', 85],
    [41, 'Fussilat', 'فصلت', 54], [42, 'Ash-Shura', 'الشورى', 53], [43, 'Az-Zukhruf', 'الزخرف', 89], [44, 'Ad-Dukhan', 'الدخان', 59],
    [45, 'Al-Jathiyah', 'الجاثية', 37], [46, 'Al-Ahqaf', 'الأحقاف', 35], [47, 'Muhammad', 'محمد', 38], [48, 'Al-Fath', 'الفتح', 29],
    [49, 'Al-Hujurat', 'الحجرات', 18], [50, 'Qaf', 'ق', 45], [51, 'Adh-Dhariyat', 'الذاريات', 60], [52, 'At-Tur', 'الطور', 49],
    [53, 'An-Najm', 'النجم', 62], [54, 'Al-Qamar', 'القمر', 55], [55, 'Ar-Rahman', 'الرحمن', 78], [56, "Al-Waqi'ah", 'الواقعة', 96],
    [57, 'Al-Hadid', 'الحديد', 29], [58, 'Al-Mujadila', 'المجادلة', 22], [59, 'Al-Hashr', 'الحشر', 24], [60, 'Al-Mumtahanah', 'الممتحنة', 13],
    [61, 'As-Saff', 'الصف', 14], [62, "Al-Jumu'ah", 'الجمعة', 11], [63, 'Al-Munafiqun', 'المنافقون', 11], [64, 'At-Taghabun', 'التغابن', 18],
    [65, 'At-Talaq', 'الطلاق', 12], [66, 'At-Tahrim', 'التحريم', 12], [67, 'Al-Mulk', 'الملك', 30], [68, 'Al-Qalam', 'القلم', 52],
    [69, 'Al-Haqqah', 'الحاقة', 52], [70, "Al-Ma'arij", 'المعارج', 44], [71, 'Nuh', 'نوح', 28], [72, 'Al-Jinn', 'الجن', 28],
    [73, 'Al-Muzzammil', 'المزمل', 20], [74, 'Al-Muddaththir', 'المدثر', 56], [75, 'Al-Qiyamah', 'القيامة', 40], [76, 'Al-Insan', 'الإنسان', 31],
    [77, 'Al-Mursalat', 'المرسلات', 50], [78, 'An-Naba', 'النبأ', 40], [79, "An-Nazi'at", 'النازعات', 46], [80, 'Abasa', 'عبس', 42],
    [81, 'At-Takwir', 'التكوير', 29], [82, 'Al-Infitar', 'الانفطار', 19], [83, 'Al-Mutaffifin', 'المطففين', 36], [84, 'Al-Inshiqaq', 'الانشقاق', 25],
    [85, 'Al-Buruj', 'البروج', 22], [86, 'At-Tariq', 'الطارق', 17], [87, "Al-A'la", 'الأعلى', 19], [88, 'Al-Ghashiyah', 'الغاشية', 26],
    [89, 'Al-Fajr', 'الفجر', 30], [90, 'Al-Balad', 'البلد', 20], [91, 'Ash-Shams', 'الشمس', 15], [92, 'Al-Layl', 'الليل', 21],
    [93, 'Ad-Duhaa', 'الضحى', 11], [94, 'Al-Inshirah (Alam Nashrah / Ash-Sharh)', 'الشرح (الم نشرح)', 8], [95, 'At-Tin', 'التين', 8], [96, 'Al-Alaq', 'العلق', 19],
    [97, 'Al-Qadr', 'القدر', 5], [98, 'Al-Bayyinah', 'البينة', 8], [99, 'Az-Zalzalah', 'الزلزلة', 8], [100, 'Al-Adiyat', 'العاديات', 11],
    [101, "Al-Qari'ah", 'القارعة', 11], [102, 'At-Takathur', 'التكاثر', 8], [103, 'Al-Asr', 'العصر', 3], [104, 'Al-Humazah', 'الهمزة', 9],
    [105, 'Al-Fil', 'الفيل', 5], [106, 'Quraysh', 'قريش', 4], [107, "Al-Ma'un", 'الماعون', 7], [108, 'Al-Kawthar', 'الكوثر', 3],
    [109, 'Al-Kafirun', 'الكافرون', 6], [110, 'An-Nasr', 'النصر', 3], [111, 'Al-Masad', 'المسد', 5], [112, 'Al-Ikhlas', 'الإخلاص', 4],
    [113, 'Al-Falaq', 'الفلق', 5], [114, 'An-Nas', 'الناس', 6]
  ];

  var SURAH_SPELLING_ALIASES = Object.freeze({
    fatiha: 1, fatihah: 1, alfatiha: 1, alfatihah: 1, alhamd: 1, hamd: 1,
    baqara: 2, baqarah: 2, albaqarah: 2, kursi: 2,
    imran: 3, alimran: 3, aaleimran: 3,
    tawbah: 9, taubah: 9, toba: 9, baraat: 9,
    kahaf: 18, kahf: 18, alkahf: 18,
    yasin: 36, yaaseen: 36, yaseen: 36,
    rahman: 55, rehman: 55, arrahman: 55,
    waqia: 56, waqiah: 56, alwaqiah: 56,
    mulk: 67, almulk: 67, tabarak: 67,
    muzammil: 73, muzzammil: 73,
    duha: 93, duhaa: 93, wadduha: 93,
    alamnashrah: 94, alamnashra: 94, inshirah: 94, alinshirah: 94,
    nashrah: 94, nashra: 94, sharh: 94, ashsharh: 94, asharh: 94, sharah: 94,
    qadr: 97, alqadr: 97, innaanzalna: 97,
    kausar: 108, kawthar: 108, kawsar: 108, alkawthar: 108,
    kafirun: 109, kafiroon: 109,
    ikhlas: 112, ikhlaas: 112, alikhlas: 112, qulhuwallah: 112,
    falaq: 113, alfalaq: 113,
    nas: 114, naas: 114, annas: 114
  });

  var SURAH_EXTRA_SEARCH_TERMS = Object.freeze({
    1: 'fatiha alhamd shifa opening الفاتحة الحمد',
    2: 'baqara kursi البقرة الكرسي',
    9: 'taubah toba baraat التوبة',
    18: 'kahaf cave الكهف',
    36: 'yasin yaaseen يس',
    55: 'rehman الرحمن',
    56: 'waqia waqiah الواقعة',
    67: 'tabarak mulk الملك تبارك',
    93: 'wadduha duha الضحى',
    94: 'alam nashrah inshirah al-inshirah nashrah sharh ash-sharh الم نشرح الانشراح انشراح الشرح',
    97: 'qadr inna anzalna القدر',
    108: 'kausar kawsar الكوثر',
    112: 'ikhlaas qul huwallah الاخلاص',
    113: 'falaq qul auzu الفلق',
    114: 'naas nas الناس'
  });

  // Curated Al-Ehsan Offline Topics Catalog (29 data/topics/*.js files)
  var CURATED_TOPICS = Object.freeze([
    { slug: 'manzil-sharif', title: 'Manzil Sharif (33 Protection Ayahs)', title_ur: 'منزل شریف (۳۳ حفاظتی آیات)', kw: 'manzil ruqyah protection hifazat shield black magic jadu sihr evil eye nazar' },
    { slug: 'five-verses-protection', title: 'Protection from Envy, Enemies & Fitnah (5 Verses)', title_ur: 'حاسدین، دشمنوں کے شر اور فتنہ سے حفاظت کی ۵ آیات', kw: 'protection hifazat envy hasad enemies dushman fitnah nazar' },
    { slug: 'seven-munjiyat', title: 'Seven Munjiyat (7 Saving Verses)', title_ur: 'سات منجیات', kw: 'munjiyat saving deliverance relief hardship distress anxiety pareshani sabr patience tawakkul' },
    { slug: 'forty-rabbana-duas', title: '40 Rabbana Duas', title_ur: 'چالیس ربنا دعائیں', kw: 'rabbana quranic duas sabr patience rizq provision sustenance forgiveness mercy guidance' },
    { slug: 'ayat-e-shifa', title: 'Ayat-e-Shifa (6 Healing Verses)', title_ur: 'آیاتِ شفاء (۶ آیات)', kw: 'shifa healing cure sick illness disease bimari health' },
    { slug: 'ayat-e-sakina', title: 'Ayat-e-Sakina (6 Peace Verses)', title_ur: 'آیاتِ سکینہ (۶ آیات)', kw: 'sakina sakeena peace tranquility calm serenity anxiety distress grief pareshani sabr patience heart' },
    { slug: 'ayat-e-hifazat', title: 'Ayat-e-Hifazat (Protection Verses)', title_ur: 'آیاتِ حفاظت', kw: 'hifazat protection safety guard shield' },
    { slug: 'ruqyah-shariah', title: 'Ruqyah Shariah', title_ur: 'رقیہ شرعیہ', kw: 'ruqyah ruqya shifa healing cure dam protection hifazat jadu nazar' },
    { slug: 'hizbul-bahr', title: 'Hizb-ul-Bahr', title_ur: 'حزب البحر', kw: 'hizbul bahr shadhili travel sea protection hifazat safety' },
    { slug: 'dua-e-saifi', title: 'Dua-e-Saifi', title_ur: 'دعائے سیفی', kw: 'saifi hirz yamani protection hifazat strength refuge' },
    { slug: 'dua-ganjul-arsh', title: 'Dua Ganj-ul-Arsh', title_ur: 'دعائے گنج العرش', kw: 'ganjul arsh treasure throne rizq provision sustenance barkat need' },
    { slug: 'durood-sharif-collection', title: 'Durood Sharif Collection (20)', title_ur: 'مجموعہ درود شریف (۲۰)', kw: 'durood darood salawat ibrahimi taj shifa tunajjina nariya' },
    { slug: 'hisn-and-protection-duas', title: 'Hisn & Protection Duas', title_ur: 'حصن و حفاظت کی دعائیں', kw: 'hisn hisnul muslim protection hifazat shield fortress distress anxiety fear pareshani' },
    { slug: 'jawami-azkar-and-istighfar', title: 'Jawami Azkar & Istighfar', title_ur: 'جوامع اذکار و استغفار', kw: 'zikr dhikr azkar istighfar repentance forgiveness rizq barkat tasbih' },
    { slug: 'khatm-khwajagan', title: 'Khatm-e-Khwajagan', title_ur: 'ختمِ خواجگان', kw: 'khatm khwajagan naqshbandi mujaddidi need hajat distress pareshani' },
    { slug: 'khatmat-sharifah', title: 'Khatmat Sharifah', title_ur: 'ختمات شریفہ', kw: 'khatmat sharifah khatam wazifa' },
    { slug: 'masnoon-daily-duas', title: 'Masnoon Daily Duas', title_ur: 'مسنون روزمرہ دعائیں', kw: 'masnoon daily routine eating sleeping home rizq provision sustenance' },
    { slug: 'morning-evening-masnoon-duas', title: 'Morning & Evening Masnoon Duas', title_ur: 'صبح و شام کی مسنون دعائیں', kw: 'morning evening subah sham azkar adhkar protection hifazat anxiety pareshani debt qarz rizq' },
    { slug: 'salat-ul-hajat-and-isme-azam', title: 'Salat-ul-Hajat & Ism-e-Azam', title_ur: 'صلوٰۃ الحاجت و اسمِ اعظم', kw: 'salat ul hajat need wish isme azam rizq provision sustenance distress pareshani' },
    { slug: 'shajrah-tayyibah', title: 'Shajrah Tayyibah', title_ur: 'شجرہ طیبہ', kw: 'shajrah shajara silsilah lineage naqshbandi' },
    { slug: 'six-kalimas-and-iman', title: 'Six Kalimas & Iman', title_ur: 'چھ کلمے اور ایمان', kw: 'kalima kalimas iman shahadat tawheed istighfar' },
    { slug: 'complete-salah-namaz-duas', title: 'Complete Salah & Namaz Duas', title_ur: 'نماز کی مکمل دعائیں', kw: 'complete salah namaz prayer sana tashahhud qunoot dua ruku sujood post salah' },
    { slug: 'wudu-adhan-and-masjid-duas', title: 'Wudu, Adhan & Masjid Duas', title_ur: 'وضو، اذان اور مسجد کی دعائیں', kw: 'wudu wudhu adhan azan masjid mosque duas ablution' },
    { slug: 'salat-ul-tasbih', title: 'Salat-ul-Tasbih Guide', title_ur: 'صلاۃ التسبیح کا طریقہ', kw: 'salat ul tasbih tasbeeh nafl prayer 300' },
    { slug: 'jumuah-friday-sunnahs-and-virtues', title: "Jumu'ah Friday Sunnahs & Virtues", title_ur: 'جمعہ کی سنتیں اور فضائل', kw: 'jumuah jumma friday sunnahs virtues kahf ghusl durood' },
    { slug: 'ramadan-fasting-and-laylatul-qadr', title: 'Ramadan Fasting & Laylatul Qadr', title_ur: 'رمضان، روزے اور شبِ قدر', kw: 'ramadan ramazan fasting roza sawm laylatul qadr shab e qadr taraweeh itikaf suhoor iftar' },
    { slug: 'hajj-guide', title: 'Hajj Guide & Manasik', title_ur: 'حج گائیڈ اور مناسک', kw: 'hajj guide manasik ihram mina arafah muzdalifah tawaf talbiyah makkah' },
    { slug: 'umrah-guide', title: 'Umrah Guide & Talbiyah', title_ur: 'عمرہ گائیڈ اور تلبیہ', kw: 'umrah umra guide ihram tawaf sai safa marwa talbiyah makkah' },
    { slug: 'namaz-e-janazah-and-funeral', title: 'Namaz-e-Janazah & Funeral Duas', title_ur: 'نمازِ جنازہ اور تدفین کی دعائیں', kw: 'namaz e janazah janaza funeral burial grave dua condolence' }
  ]);

  // 16 Authentic Hanafi Presets
  // AlQuran Neo v5x1: U+0653 Muttasil/Lazim, U+06E4 Munfasil, U+0670 Khari Zabar, 100% Tashkeel & Jazm
  var DUA_PRESETS = Object.freeze([
    {
      id: 'tasmiyah',
      stepKind: 'tasmiyah',
      title: 'Tasmiyah (Bismillah)',
      title_ur: 'تسمیہ (بسم اللہ شریف)',
      surah: 1, ayah_start: 1, ayah_end: 1,
      repeat: 1,
      arabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      transliteration: 'Bismillahir-Rahmanir-Rahim',
      translation_ur: 'شروع اللہ کے نام سے جو بے حد مہربان، نہایت رحم والا ہے۔',
      translation_en: 'In the Name of Allah, the Most Gracious, the Most Merciful.',
      note: '',
      audio_url: LOCAL_AUDIO.tasmiyah,
      audio_fallback: 'https://everyayah.com/data/Alafasy_128kbps/001001.mp3'
    },
    {
      id: 'ta_awwuz',
      stepKind: 'ta_awwuz',
      title: "Ta'awwuz (Seeking Refuge)",
      title_ur: 'تعوذ',
      repeat: 1,
      arabic: 'أَعُوْذُ بِاللّٰهِ مِنَ الشَّيْطٰنِ الرَّجِيْمِ',
      transliteration: "A'udhu billahi minash-shaytanir-rajim",
      translation_ur: 'میں اللہ کی پناہ مانگتا ہوں شیطان مردود کے شر سے۔',
      translation_en: 'I seek refuge in Allah from the accursed Satan.',
      note: '',
      audio_url: LOCAL_AUDIO.taawwuz,
      audio_fallback: ''
    },
    {
      id: 'durood_ibrahimi',
      stepKind: 'durood',
      title: 'Durood-e-Ibrahimi',
      title_ur: 'درودِ ابراہیمی',
      repeat: 1,
      arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَّعَلٰۤی اٰلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلٰۤی إِبْرَاهِيْمَ وَعَلٰۤی اٰلِ إِبْرَاهِيْمَ إِنَّكَ حَمِيْدٌ مَّجِيْدٌ ۝ اَللّٰهُمَّ بَارِكْ عَلٰى مُحَمَّدٍ وَّعَلٰۤی اٰلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلٰۤی إِبْرَاهِيْمَ وَعَلٰۤی اٰلِ إِبْرَاهِيْمَ إِنَّكَ حَمِيْدٌ مَّجِيْدٌ',
      transliteration: "Allahumma salli 'ala Muhammadin wa 'ala aali Muhammadin kama sallayta 'ala Ibrahima wa 'ala aali Ibrahima innaka Hamidun Majid. Allahumma barik 'ala Muhammadin wa 'ala aali Muhammadin kama barakta 'ala Ibrahima wa 'ala aali Ibrahima innaka Hamidun Majid.",
      translation_ur: 'اے اللہ! رحمت نازل فرما حضرت محمد ﷺ اور آپ کی آل پر جیسا کہ تو نے رحمت نازل فرمائی حضرت ابراہیمؑ اور آپ کی آل پر، بے شک تو تعریف کیا گیا اور بزرگی والا ہے۔ اے اللہ! برکت نازل فرما حضرت محمد ﷺ اور آپ کی آل پر جیسا کہ تو نے برکت نازل فرمائی حضرت ابراہیمؑ اور آپ کی آل پر، بے شک تو تعریف کیا گیا اور بزرگی والا ہے۔',
      translation_en: 'O Allah, send mercy upon Muhammad (ﷺ) and the family of Muhammad as You sent mercy upon Ibrahim and the family of Ibrahim; indeed You are Praiseworthy, Glorious. O Allah, bless Muhammad (ﷺ) and the family of Muhammad as You blessed Ibrahim and the family of Ibrahim; indeed You are Praiseworthy, Glorious.',
      note: '',
      audio_url: LOCAL_AUDIO.durood_ibrahimi,
      audio_fallback: ''
    },
    {
      id: 'durood_short',
      stepKind: 'durood',
      title: 'Durood Sharif (Short)',
      title_ur: 'درود شریف (مختصر)',
      repeat: 1,
      arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَّعَلٰۤى اٰلِ مُحَمَّدٍ',
      transliteration: "Allahumma salli 'ala Muhammadin wa 'ala aali Muhammad",
      translation_ur: 'اے اللہ! حضرت محمد ﷺ اور آپ کی آل پر رحمت نازل فرما۔',
      translation_en: 'O Allah, send blessings upon Muhammad (ﷺ) and the family of Muhammad.',
      note: '',
      audio_url: LOCAL_AUDIO.durood_short,
      audio_fallback: ''
    },
    {
      id: 'subhanallah',
      stepKind: 'zikr',
      title: 'SubhanAllah',
      title_ur: 'سبحان اللہ',
      repeat: 33,
      arabic: 'سُبْحَانَ اللّٰهِ',
      transliteration: 'SubhanAllah',
      translation_ur: 'اللہ پاک ہے۔',
      translation_en: 'Glory be to Allah.',
      note: 'Tasbih-e-Fatimah',
      audio_url: LOCAL_AUDIO.subhanallah,
      audio_fallback: ''
    },
    {
      id: 'alhamdulillah',
      stepKind: 'zikr',
      title: 'Alhamdulillah',
      title_ur: 'الحمد للہ',
      repeat: 33,
      arabic: 'اَلْحَمْدُ لِلّٰهِ',
      transliteration: 'Alhamdulillah',
      translation_ur: 'تمام تعریفیں اللہ کے لیے ہیں۔',
      translation_en: 'All praise is due to Allah.',
      note: 'Tasbih-e-Fatimah',
      audio_url: LOCAL_AUDIO.alhamdulillah,
      audio_fallback: ''
    },
    {
      id: 'allahu_akbar',
      stepKind: 'zikr',
      title: 'Allahu Akbar',
      title_ur: 'اللہ اکبر',
      repeat: 34,
      arabic: 'اَللّٰهُ أَكْبَرُ',
      transliteration: 'Allahu Akbar',
      translation_ur: 'اللہ سب سے بڑا ہے۔',
      translation_en: 'Allah is the Greatest.',
      note: 'Tasbih-e-Fatimah',
      audio_url: LOCAL_AUDIO.allahu_akbar,
      audio_fallback: ''
    },
    {
      id: 'ayat_karimah',
      stepKind: 'dua',
      title: 'Ayat-e-Karimah (21:87)',
      title_ur: 'آیتِ کریمہ (21:87)',
      surah: 21, ayah_start: 87, ayah_end: 87,
      repeat: 41,
      arabic: 'لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ سُبْحَانَكَ إِنِّيْ كُنْتُ مِنَ الظَّالِمِيْنَ',
      transliteration: 'La ilaha illa Anta Subhanaka inni kuntu minaz-zalimin',
      translation_ur: 'تیرے سوا کوئی معبود نہیں، تو پاک ہے، بے شک میں ہی قصورواروں میں سے تھا۔',
      translation_en: 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
      note: ''
    },
    {
      id: 'hasbiyallah',
      stepKind: 'dua',
      title: 'Hasbiyallah (9:129)',
      title_ur: 'حسبی اللہ (9:129)',
      surah: 9, ayah_start: 129, ayah_end: 129,
      repeat: 7,
      arabic: 'حَسْبِيَ اللّٰهُ لَاۤ إِلٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيْمِ',
      transliteration: "Hasbiyallahu la ilaha illa Huwa 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Azim",
      translation_ur: 'مجھے اللہ کافی ہے، اس کے سوا کوئی معبود نہیں، اسی پر میں نے بھروسہ کیا اور وہ عرشِ عظیم کا مالک ہے۔',
      translation_en: 'Sufficient for me is Allah; there is no deity except Him. On Him I have relied, and He is the Lord of the Great Throne.',
      note: 'Morning & evening reliance'
    },
    {
      id: 'rabbana_atina',
      stepKind: 'dua',
      title: 'Rabbana Atina (2:201)',
      title_ur: 'ربنا آتنا (2:201)',
      surah: 2, ayah_start: 201, ayah_end: 201,
      repeat: 3,
      arabic: 'رَبَّنَاۤ اٰتِنَا فِی الدُّنْیَا حَسَنَةً وَّفِی الْاٰخِرَةِ حَسَنَةً وَّقِنَا عَذَابَ النَّارِ',
      transliteration: 'Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina adhaban-nar',
      translation_ur: 'اے ہمارے رب! ہمیں دنیا میں بھی بھلائی عطا فرما اور آخرت میں بھی بھلائی عطا فرما، اور ہمیں دوزخ کے عذاب سے بچا لے۔',
      translation_en: 'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
      note: ''
    },
    {
      id: 'istighfar',
      stepKind: 'dua',
      title: 'Istighfar Ki Dua',
      title_ur: 'استغفار کی دعا',
      repeat: 7,
      arabic: 'أَسْتَغْفِرُ اللّٰهَ الَّذِيْ لَاۤ إِلٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّوْمُ وَأَتُوْبُ إِلَيْهِ',
      transliteration: 'Astaghfirullahalladhi la ilaha illa Huwal-Hayyul-Qayyumu wa atubu ilayh',
      translation_ur: 'میں اللہ سے مغفرت مانگتا ہوں جس کے سوا کوئی معبود نہیں، وہ زندہ اور قائم رکھنے والا ہے، اور میں اسی کی طرف توبہ کرتا ہوں۔',
      translation_en: 'I seek forgiveness from Allah, besides Whom there is no deity, the Ever-Living, the Sustainer of all, and I repent unto Him.',
      note: ''
    },
    {
      id: 'sayyid_istighfar',
      stepKind: 'dua',
      title: 'Sayyid-ul-Istighfar (Sahih Bukhari 6306)',
      title_ur: 'سید الاستغفار',
      repeat: 1,
      arabic: 'اَللّٰهُمَّ أَنْتَ رَبِّيْ لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ خَلَقْتَنِيْ وَأَنَا عَبْدُكَ وَأَنَا عَلٰى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ أَعُوْذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ أَبُوْٓءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوْٓءُ بِذَنْبِيْ فَاغْفِرْ لِيْ فَإِنَّهٗ لَا يَغْفِرُ الذُّنُوْبَ إِلَّاۤ أَنْتَ',
      transliteration: "Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana 'abduka wa ana 'ala 'ahdika wa wa'dika mastata'tu, a'udhu bika min sharri ma sana'tu, abu'u laka bini'matika 'alayya wa abu'u bidhanbi faghfir li fa-innahu la yaghfirudh-dhunuba illa Anta.",
      translation_ur: 'اے اللہ! تو میرا رب ہے، تیرے سوا کوئی معبود نہیں، تو نے مجھے پیدا کیا اور میں تیرا بندہ ہوں، میں اپنی طاقت کے مطابق تیرے عہد اور وعدے پر قائم ہوں۔ میں اپنے کیے ہوئے برے اعمال کے شر سے تیری پناہ مانگتا ہوں، مجھ پر تیری نعمتوں کا اقرار کرتا ہوں اور اپنے گناہوں کا اعتراف کرتا ہوں، پس مجھے بخش دے کیونکہ تیرے سوا کوئی گناہ معاف کرنے والا نہیں۔',
      translation_en: 'O Allah, You are my Lord; there is no deity worthy of worship except You. You created me and I am Your servant, abiding by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and confess my sin, so forgive me, for none forgives sins except You.',
      note: 'Morning & evening'
    },
    {
      id: 'ya_hayyu',
      stepKind: 'zikr',
      title: 'Ya Hayyu Ya Qayyum',
      title_ur: 'یا حی یا قیوم',
      repeat: 41,
      arabic: 'يَا حَيُّ يَا قَيُّوْمُ بِرَحْمَتِكَ أَسْتَغِيْثُ',
      transliteration: 'Ya Hayyu Ya Qayyumu bi-rahmatika astaghith',
      translation_ur: 'اے ہمیشہ زندہ رہنے والے! اے سب کو قائم رکھنے والے! میں تیری رحمت کے وسیلے سے فریاد کرتا ہوں۔',
      translation_en: 'O Ever-Living, O Sustainer of all! In Your mercy I seek relief.',
      note: 'Relief & tranquility'
    },
    {
      id: 'bismillahillazi',
      stepKind: 'dua',
      title: 'Bismillahillazi Shield',
      title_ur: 'صبح و شام کا حصار',
      repeat: 3,
      arabic: 'بِسْمِ اللّٰهِ الَّذِيْ لَا يَضُرُّ مَعَ اسْمِهٖ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَآءِ وَهُوَ السَّمِيْعُ الْعَلِيْمُ',
      transliteration: "Bismillahilladhi la yadurru ma'asmihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul-'Alim",
      translation_ur: 'اللہ کے نام کے ساتھ جس کے نام کی برکت سے زمین و آسمان کی کوئی چیز نقصان نہیں پہنچا سکتی، اور وہ سب کچھ سننے والا، جاننے والا ہے۔',
      translation_en: 'In the Name of Allah, with Whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.',
      note: 'Abu Dawud 5088'
    },
    {
      id: 'audhu_kalimat',
      stepKind: 'dua',
      title: "A'udhu bi-Kalimatillah",
      title_ur: 'ہر شر سے پناہ',
      repeat: 3,
      arabic: 'أَعُوْذُ بِكَلِمَاتِ اللّٰهِ التَّآمَّاتِ مِنْ شَرِّ مَا خَلَقَ',
      transliteration: "A'udhu bi-kalimatillahit-tammati min sharri ma khalaq",
      translation_ur: 'میں اللہ کے کامل کلمات کی پناہ مانگتا ہوں ہر اس چیز کے شر سے جو اس نے پیدا کی۔',
      translation_en: 'I seek refuge in the perfect words of Allah from the evil of what He has created.',
      note: 'Sahih Muslim 2708'
    },
    {
      id: 'kalima_3',
      stepKind: 'zikr',
      title: '3rd Kalima Tamjeed',
      title_ur: 'تیسرا کلمہ تمجید',
      repeat: 3,
      arabic: 'سُبْحَانَ اللّٰهِ وَالْحَمْدُ لِلّٰهِ وَلَاۤ إِلٰهَ إِلَّا اللّٰهُ وَاللّٰهُ أَكْبَرُ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ الْعَلِيِّ الْعَظِيْمِ',
      transliteration: 'SubhanAllahi wal-hamdulillahi wa la ilaha illAllahu wAllahu Akbar, wa la hawla wa la quwwata illa billahil-Aliyyil-Azim',
      translation_ur: 'اللہ پاک ہے اور تمام تعریفیں اللہ ہی کے لیے ہیں، اور اللہ کے سوا کوئی معبود نہیں اور اللہ سب سے بڑا ہے، اور گناہ سے بچنے کی طاقت اور نیکی کرنے کی قوت صرف اللہ ہی کی طرف سے ہے جو بلند و عظیم ہے۔',
      translation_en: 'Glory be to Allah, all praise is for Allah, there is no deity except Allah, and Allah is the Greatest. There is no power nor strength except through Allah, the Most High, the Most Great.',
      note: ''
    }
  ]);

  var PRESET_ALIASES = Object.freeze({
    bismillah: 'tasmiyah',
    ta_awwuz_tasmiyah: 'ta_awwuz',
    durood_3: 'durood_short',
    subhanallah_33: 'subhanallah',
    alhamdulillah_33: 'alhamdulillah',
    allahuakbar_34: 'allahu_akbar'
  });

  var SCHEDULE_TAGS = Object.freeze([
    { id: 'anytime', label: 'Anytime', label_ur: 'کسی بھی وقت', icon: 'schedule' },
    { id: 'fajr', label: 'After Fajr', label_ur: 'بعد از فجر', icon: 'wb_twilight' },
    { id: 'maghrib', label: 'After Maghrib', label_ur: 'بعد از مغرب', icon: 'nights_stay' },
    { id: 'sleep', label: 'Before Sleep', label_ur: 'سونے سے پہلے', icon: 'bedtime' },
    { id: 'jumuah', label: "Jumu'ah", label_ur: 'جمعہ', icon: 'mosque' }
  ]);

  var HERO_SHAMSA_SVG =
    '<svg class="aewz-hero-shamsa" viewBox="0 0 180 180" fill="none" aria-hidden="true" focusable="false">' +
      '<g stroke="currentColor" stroke-width="0.95">' +
        '<circle cx="90" cy="90" r="78" stroke-opacity="0.28" stroke-dasharray="3 4"/>' +
        '<circle cx="90" cy="90" r="66" stroke-opacity="0.34"/>' +
        '<rect x="44" y="44" width="92" height="92" rx="3" stroke-opacity="0.46"/>' +
        '<rect x="44" y="44" width="92" height="92" rx="3" transform="rotate(45 90 90)" stroke-opacity="0.46"/>' +
        '<polygon points="90,34 102,78 146,90 102,102 90,146 78,102 34,90 78,78" stroke-opacity="0.42" fill="currentColor" fill-opacity="0.06"/>' +
        '<circle cx="90" cy="90" r="22" stroke-opacity="0.48"/>' +
        '<circle cx="90" cy="90" r="10" stroke-opacity="0.58" fill="currentColor" fill-opacity="0.12"/>' +
      '</g>' +
    '</svg>';

  var TPL_MEDALLION_SVGS = Object.freeze({
    alam_nashrah: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="5.2" stroke="currentColor" stroke-width="1.75" fill="currentColor" fill-opacity="0.14"/><path d="M14 3.5V6.6M14 21.4V24.5M3.5 14H6.6M21.4 14H24.5M6.6 6.6L8.8 8.8M19.2 19.2L21.4 21.4M21.4 6.6L19.2 8.8M8.8 19.2L6.6 21.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    shield: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M14 3.2L22.6 6.8V13.6C22.6 18.9 18.9 23.1 14 24.8C9.1 23.1 5.4 18.9 5.4 13.6V6.8L14 3.2Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" fill="currentColor" fill-opacity="0.10"/><path d="M14 9.2L15.4 12.6L18.8 14L15.4 15.4L14 18.8L12.6 15.4L9.2 14L12.6 12.6L14 9.2Z" fill="currentColor" fill-opacity="0.85"/></svg>',
    shifa: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M18.8 19.6A7.6 7.6 0 0 1 11.4 6.2A7.8 7.8 0 1 0 21.6 18.4A7.4 7.4 0 0 1 18.8 19.6Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="currentColor" fill-opacity="0.12"/><path d="M19.5 6.4L20.5 9.2L23.3 10.2L20.5 11.2L19.5 14L18.5 11.2L15.7 10.2L18.5 9.2L19.5 6.4Z" fill="currentColor"/></svg>',
    rizq: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><rect x="7.5" y="7.5" width="13" height="13" rx="1.4" stroke="currentColor" stroke-width="1.6" fill="currentColor" fill-opacity="0.10"/><rect x="7.5" y="7.5" width="13" height="13" rx="1.4" transform="rotate(45 14 14)" stroke="currentColor" stroke-width="1.6" fill="currentColor" fill-opacity="0.08"/><circle cx="14" cy="14" r="2.6" fill="currentColor"/></svg>',
    sakina: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M21.8 6.4C14.2 6.4 8.2 10.4 7.2 18.2C7.0 19.7 7.6 20.9 8.9 21.1C16.6 21.9 21.8 15.8 21.8 6.4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="currentColor" fill-opacity="0.12"/><path d="M6.4 22.2C9.8 18.6 13.8 14.6 18.6 10.4" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg>',
    sleep: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M20.6 17.6A7.6 7.6 0 0 1 10.8 7.2A8.1 8.1 0 1 0 21.4 17.8C21.1 17.7 20.9 17.7 20.6 17.6Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" fill="currentColor" fill-opacity="0.14"/><path d="M19.4 6.2L20.1 8.1L22 8.8L20.1 9.5L19.4 11.4L18.7 9.5L16.8 8.8L18.7 8.1L19.4 6.2Z" fill="currentColor"/></svg>',
    fajr: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M5 19.2H23" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M8.4 19.2A5.6 5.6 0 0 1 19.6 19.2" stroke="currentColor" stroke-width="1.75" fill="currentColor" fill-opacity="0.16"/><path d="M14 6.4V9.6M7.6 10.2L9.8 12.4M20.4 10.2L18.2 12.4" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg>',
    shield5: '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><polygon points="14,3 17,10 24.5,10.8 18.8,15.6 20.5,23 14,19.1 7.5,23 9.2,15.6 3.5,10.8 11,10" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" fill="currentColor" fill-opacity="0.14"/></svg>'
  });

  // 8 Authentic Starter Templates (7 MyQuran templates + Protection from Envy, Enemies & Fitnah)
  var WAZIFA_TEMPLATES = Object.freeze([
    {
      id: 'alam_nashrah_79',
      fid: 'st_tpl_alam_nashrah',
      featured: true,
      icon: 'alam_nashrah',
      tone: 'gold',
      badge: 'Featured · Full Audio',
      badge_ur: 'خاص وظیفہ · مکمل آڈیو',
      title: 'Alam Nashrah 79x Wazifa',
      title_ur: 'الم نشرح ۷۹ مرتبہ وظیفہ',
      summary: '7 Steps · 91 Cycles · ~24 min',
      summary_ur: '7 مراحل · 91 مرتبہ · ~24 منٹ',
      schedule: 'anytime',
      intro: 'Complete 7-step Alam Nashrah Wazifa with Opening & Closing Durood, Al-Fatihah 7x, and Surah Al-Inshirah (Alam Nashrah) 79x with Bismillah before each cycle.',
      steps: [
        { type: 'preset', id: 'tasmiyah', rep: 1, title: 'Tasmiyah (Bismillah)' },
        { type: 'preset', id: 'durood_ibrahimi', rep: 1, title: 'Durood Sharif' },
        { type: 'preset', id: 'ta_awwuz', rep: 1, title: "Ta'awwuz (Seeking Refuge)" },
        { type: 'ayah', s: 1, a1: 1, a2: 7, rep: 7, repeatMode: 'whole_cycle', bismillahMode: 'embedded_ayah1', note: 'Complete Surah Al-Fatihah' },
        { type: 'ayah', s: 94, a1: 1, a2: 8, rep: 79, repeatMode: 'whole_cycle', bismillahMode: 'each_cycle', note: 'Complete Surah Al-Inshirah (Alam Nashrah)' },
        { type: 'ayah', s: 1, a1: 1, a2: 7, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'embedded_ayah1', note: 'Closing Surah Al-Fatihah' },
        { type: 'preset', id: 'durood_ibrahimi', rep: 1, title: 'Closing Durood Sharif' }
      ]
    },
    {
      id: 'morning_shield',
      fid: 'st_tpl_morning_shield',
      icon: 'shield',
      tone: 'gold',
      badge: 'Protection',
      badge_ur: 'حفاظت',
      title: 'Morning & Evening Shield',
      title_ur: 'صبح و شام کا حصار',
      schedule: 'fajr',
      intro: 'Complete Masnoon protection routine for morning & evening with Opening and Closing Durood.',
      steps: [
        { type: 'preset', id: 'durood_short', rep: 3, title: 'Opening Durood Sharif' },
        { type: 'ayah', s: 2, a1: 255, a2: 255, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Ayat-ul-Kursi Shield' },
        { type: 'ayah', s: 2, a1: 285, a2: 286, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Last 2 Ayahs of Al-Baqarah' },
        { type: 'ayah', s: 112, a1: 1, a2: 4, rep: 3, repeatMode: 'whole_cycle', bismillahMode: 'each_cycle', note: 'Surah Al-Ikhlas' },
        { type: 'ayah', s: 113, a1: 1, a2: 5, rep: 3, repeatMode: 'whole_cycle', bismillahMode: 'each_cycle', note: 'Surah Al-Falaq' },
        { type: 'ayah', s: 114, a1: 1, a2: 6, rep: 3, repeatMode: 'whole_cycle', bismillahMode: 'each_cycle', note: 'Surah An-Nas' },
        { type: 'preset', id: 'bismillahillazi', rep: 3 },
        { type: 'preset', id: 'durood_short', rep: 3, title: 'Closing Durood Sharif' }
      ]
    },
    {
      id: 'shifa_healing',
      fid: 'st_tpl_shifa',
      icon: 'shifa',
      tone: 'emerald',
      badge: 'Shifa',
      badge_ur: 'شفاء',
      title: 'Shifa & Healing Wazifa',
      title_ur: 'وظیفۂ شفاء و صحت',
      schedule: 'anytime',
      intro: "Al-Fatihah 7x and the 6 Qur'anic Ayat-e-Shifa wrapped in Durood Sharif.",
      steps: [
        { type: 'preset', id: 'durood_short', rep: 7, title: 'Opening Durood Sharif' },
        { type: 'ayah', s: 1, a1: 1, a2: 7, rep: 7, repeatMode: 'whole_cycle', bismillahMode: 'embedded_ayah1', note: 'Surah Al-Fatihah (Surah ash-Shifa)' },
        { type: 'ayah', s: 9, a1: 14, a2: 14, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'forbidden', note: 'Ayat-e-Shifa #1' },
        { type: 'ayah', s: 10, a1: 57, a2: 57, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Ayat-e-Shifa #2' },
        { type: 'ayah', s: 16, a1: 69, a2: 69, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Ayat-e-Shifa #3' },
        { type: 'ayah', s: 17, a1: 82, a2: 82, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Ayat-e-Shifa #4' },
        { type: 'ayah', s: 26, a1: 80, a2: 80, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Ayat-e-Shifa #5' },
        { type: 'ayah', s: 41, a1: 44, a2: 44, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Ayat-e-Shifa #6' },
        { type: 'preset', id: 'durood_short', rep: 7, title: 'Closing Durood Sharif' }
      ]
    },
    {
      id: 'rizq_barakah',
      fid: 'st_tpl_rizq',
      icon: 'rizq',
      tone: 'amber',
      badge: 'Rizq',
      badge_ur: 'رزق و برکت',
      title: 'Rizq, Barakah & Ease',
      title_ur: 'رزق و کشادگی کا وظیفہ',
      schedule: 'fajr',
      intro: 'Daily Istighfar, At-Talaq 65:2-3, and comprehensive Rabbana supplication for Halal Barakah.',
      steps: [
        { type: 'preset', id: 'durood_short', rep: 7, title: 'Opening Durood Sharif' },
        { type: 'ayah', s: 65, a1: 2, a2: 3, rep: 7, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Verse of Provision (65:2-3)' },
        { type: 'preset', id: 'istighfar', rep: 7 },
        { type: 'preset', id: 'rabbana_atina', rep: 3 },
        { type: 'preset', id: 'durood_short', rep: 7, title: 'Closing Durood Sharif' }
      ]
    },
    {
      id: 'anxiety_sakina',
      fid: 'st_tpl_anxiety',
      icon: 'sakina',
      tone: 'teal',
      badge: 'Sakina',
      badge_ur: 'سکونِ قلب',
      title: 'Anxiety Relief & Sakina',
      title_ur: 'سکونِ قلب اور پریشانی سے نجات',
      schedule: 'anytime',
      intro: 'Prophetic relief routine with Ayat-e-Karimah 41x, Hasbiyallah 7x, and Ya Hayyu Ya Qayyum.',
      steps: [
        { type: 'preset', id: 'durood_short', rep: 3, title: 'Opening Durood Sharif' },
        { type: 'ayah', s: 13, a1: 28, a2: 28, rep: 3, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Tranquility of Hearts (13:28)' },
        { type: 'preset', id: 'ayat_karimah', rep: 41 },
        { type: 'preset', id: 'hasbiyallah', rep: 7 },
        { type: 'preset', id: 'ya_hayyu', rep: 41 },
        { type: 'preset', id: 'durood_short', rep: 3, title: 'Closing Durood Sharif' }
      ]
    },
    {
      id: 'before_sleep',
      fid: 'st_tpl_sleep',
      icon: 'sleep',
      tone: 'indigo',
      badge: 'Sleep',
      badge_ur: 'سونے سے پہلے',
      title: 'Before Sleep Sunnah',
      title_ur: 'سونے سے پہلے کے مسنون اذکار',
      schedule: 'sleep',
      intro: 'Bedtime protection with Ayat-ul-Kursi, last 2 ayahs of Baqarah, 3 Quls & Tasbih-e-Fatimah.',
      steps: [
        { type: 'ayah', s: 2, a1: 255, a2: 255, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Guardian angel all night (Bukhari)' },
        { type: 'ayah', s: 2, a1: 285, a2: 286, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Suffices for the night (Bukhari)' },
        { type: 'ayah', s: 112, a1: 1, a2: 4, rep: 3, repeatMode: 'whole_cycle', bismillahMode: 'each_cycle' },
        { type: 'ayah', s: 113, a1: 1, a2: 5, rep: 3, repeatMode: 'whole_cycle', bismillahMode: 'each_cycle' },
        { type: 'ayah', s: 114, a1: 1, a2: 6, rep: 3, repeatMode: 'whole_cycle', bismillahMode: 'each_cycle' },
        { type: 'preset', id: 'subhanallah', rep: 33 },
        { type: 'preset', id: 'alhamdulillah', rep: 33 },
        { type: 'preset', id: 'allahu_akbar', rep: 34 }
      ]
    },
    {
      id: 'after_fajr_5min',
      fid: 'st_tpl_fajr5',
      icon: 'fajr',
      tone: 'dawn',
      badge: 'Fajr',
      badge_ur: 'بعد از فجر',
      title: 'After-Fajr 5-Min Wird',
      title_ur: 'بعد از فجر مختصر ورد',
      schedule: 'fajr',
      intro: 'Focused 5-minute daily anchor: Sayyid-ul-Istighfar, Last 3 Ayahs of Al-Hashr, Hasbiyallah & Durood.',
      steps: [
        { type: 'preset', id: 'sayyid_istighfar', rep: 1 },
        { type: 'ayah', s: 59, a1: 22, a2: 24, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Last 3 Ayahs of Al-Hashr' },
        { type: 'preset', id: 'hasbiyallah', rep: 7 },
        { type: 'preset', id: 'durood_ibrahimi', rep: 3 }
      ]
    },
    {
      id: 'five_verses_protection_shield',
      fid: 'st_tpl_five_verses',
      icon: 'shield5',
      tone: 'emerald',
      badge: 'Fajr & Maghrib Shield',
      badge_ur: 'فجر و مغرب حفاظت',
      title: 'Protection from Envy, Enemies & Fitnah (5 Verses)',
      title_ur: 'حاسدین، دشمنوں کے شر اور فتنہ سے حفاظت کی ۵ آیات',
      summary: '7 Steps · 11 Cycles · ~5 min',
      summary_ur: '7 مراحل · 11 مرتبہ · ~5 منٹ',
      schedule: 'fajr',
      intro: 'Recite after Fajr and Maghrib; by their blessing, Allah grants protection from the envy of the envious, the evil of enemies, and fitnah. (Source: Allah Se Mango - Peer Syed Muhammad Talha Qasmi Naqshbandi Mujaddidi DBA)',
      steps: [
        { type: 'preset', id: 'durood_short', rep: 3, title: 'Opening Durood Sharif' },
        { type: 'ayah', s: 2, a1: 246, a2: 246, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Verse 1 of 5 (Al-Baqarah 2:246)' },
        { type: 'ayah', s: 3, a1: 181, a2: 181, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Verse 2 of 5 (Aal-e-Imran 3:181)' },
        { type: 'ayah', s: 4, a1: 77, a2: 77, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Verse 3 of 5 (An-Nisa 4:77)' },
        { type: 'ayah', s: 5, a1: 27, a2: 27, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Verse 4 of 5 (Al-Ma\'idah 5:27)' },
        { type: 'ayah', s: 13, a1: 16, a2: 16, rep: 1, repeatMode: 'whole_cycle', bismillahMode: 'off', note: 'Verse 5 of 5 (Ar-Ra\'d 13:16)' },
        { type: 'preset', id: 'durood_short', rep: 3, title: 'Closing Durood Sharif' }
      ]
    }
  ]);

  var TEXT_TAAWWUZ = Object.freeze({
    title: "Ta'awwuz (Seeking Refuge)",
    arabic: 'أَعُوْذُ بِاللّٰهِ مِنَ الشَّيْطٰنِ الرَّجِيْمِ',
    transliteration: "A'udhu billahi minash-shaytanir-rajim",
    translationEn: 'I seek refuge in Allah from the accursed Satan.',
    translationUr: 'میں شیطان مردود کے شر سے اللہ کی پناہ مانگتا ہوں۔'
  });

  var TEXT_TASMIYAH = Object.freeze({
    title: 'Bismillah ir-Rahman ir-Rahim',
    arabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
    transliteration: 'Bismillahir-Rahmanir-Rahim',
    translationEn: 'In the Name of Allah, the Most Compassionate, the Most Merciful.',
    translationUr: 'شروع اللہ کے نام سے جو بے حد مہربان، نہایت رحم والا ہے۔'
  });

  /* ==========================================================================
     STATE CONTAINERS
     ========================================================================== */
  var store = { v: 1, litanies: [], tracking: {}, readCounts: {}, migratedLegacy: false };
  var settings = {
    gapMs: 800,
    speed: 1,
    chimeEnabled: true,
    showTranslation: true,
    guidedMode: 'timed_chime'
  };

  var studioView = {
    container: null,
    tab: 'manager', // 'manager' | 'builder' | 'read'
    readSlug: null,
    readCounts: {}, // stepIdx -> count
    subTabHistPushed: false,
    recToolbarCleanup: null
  };

  var draft = {
    editSlug: null,
    title: '',
    title_ur: '',
    intro: '',
    schedule: 'anytime',
    detailsOpen: false,
    restoredFromDraft: false,
    items: []
  };
  var draftLoadToken = 0;

  function makeUniqueCustomSlug() {
    return 'custom-' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  }

  var sheetState = {
    open: false,
    histPushed: false,
    mode: null, // 'surah' | 'range' | 'durood' | 'zikr' | 'edit' | 'templates'
    editIdx: -1,
    surahQuery: '',
    surah: 1,
    ayahFrom: 1,
    ayahTo: 7,
    quickRef: '',
    repeat: 1,
    repeatMode: 'whole_cycle',
    bismillahMode: 'embedded_ayah1',
    note: '',
    editTitle: '',
    editArabic: '',
    editTr: '',
    editUr: '',
    editEn: '',
    zikrTab: 'presets', // 'presets' | 'custom' | 'topics'
    zikrRepeat: 1,
    zikrRepeatTouched: false,
    duroodRepeat: 1,
    duroodRepeatTouched: false,
    duroodQuery: '',
    loadingDurood: false,
    customTitle: '',
    customAr: '',
    customTr: '',
    customUr: '',
    customEn: '',
    confirmTemplateId: null,
    topicPickerSlug: 'manzil-sharif',
    topicFilterQuery: '',
    searchQuery: '',
    searchVoiceAlts: null,
    loadingTopic: null,
    loadingSearchIdx: false
  };

  var pendingDeleteSlug = null;
  var pendingDeleteTimer = null;
  var pendingClearConfirm = false;
  var pendingClearTimer = null;

  var taleemNormalizedMap = null;
  var globalListenersBound = false;
  var suppressingAEStop = false;

  /* ==========================================================================
     CORE HELPERS
     ========================================================================== */
  function isBrowser() {
    return typeof document !== 'undefined' && typeof window !== 'undefined';
  }

  function isUr() {
    if (global.AE && typeof global.AE.isUr === 'function') return Boolean(global.AE.isUr());
    return isBrowser() && document.documentElement && document.documentElement.getAttribute('data-lang') === 'ur';
  }

  function t(en, ur) {
    return isUr() && ur ? String(ur) : String(en || '');
  }

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function mIcon(name, cls) {
    return '<span class="material-symbols-rounded' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + name + '</span>';
  }

  function toast(msg) {
    if (!msg) return;
    if (global.AE && typeof global.AE.toast === 'function') {
      global.AE.toast(msg);
    }
  }

  function haptic(pat) {
    if (global.AE && typeof global.AE.haptic === 'function') {
      try { global.AE.haptic(pat); } catch (_) {}
    }
  }

  function safeLSGet(key) {
    try { return global.localStorage ? global.localStorage.getItem(key) : null; } catch (_) { return null; }
  }

  function safeLSSet(key, val) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, val);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function safeLSRemove(key) {
    try { if (global.localStorage) global.localStorage.removeItem(key); } catch (_) {}
  }

  function todayStr(offsetDays) {
    var d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function clampInt(val, min, max, fallback) {
    var n = parseInt(val, 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function clampNum(val, min, max, fallback) {
    var n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function clampRepeat(val, fallback) {
    return clampInt(val, 1, MAX_CUSTOM_REPEAT, fallback || 1);
  }

  function pad3(n) {
    return String(Math.max(0, parseInt(n, 10) || 0)).padStart(3, '0');
  }

  function fnv1a32(str) {
    var h = 0x811c9dc5;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function normalizeArabicForMatch(str) {
    return String(str || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uE000-\uF8FF]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ىی]/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[،؛:.!؟۝۞()\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeDigitsToAscii(str) {
    return String(str || '')
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); });
  }

  function getSurahMeta(surahId) {
    var id = clampInt(surahId, 1, 114, 1);
    var row = SURAH_LIST_114[id - 1] || SURAH_LIST_114[0];
    if (id === 94) {
      return { id: 94, nameEn: row[1], nameAr: row[2], total: row[3] };
    }
    if (global.QURAN_META && Array.isArray(global.QURAN_META.surahs)) {
      for (var i = 0; i < global.QURAN_META.surahs.length; i++) {
        var m = global.QURAN_META.surahs[i];
        if (m && Number(m.id) === id) {
          return {
            id: id,
            nameEn: m.name_en || row[1],
            nameAr: m.name_ar || row[2],
            total: Number(m.total_verses || m.verses || row[3]) || row[3]
          };
        }
      }
    }
    return { id: row[0], nameEn: row[1], nameAr: row[2], total: row[3] };
  }

  function findDuaPreset(id) {
    var key = PRESET_ALIASES[id] || id;
    for (var i = 0; i < DUA_PRESETS.length; i++) {
      if (DUA_PRESETS[i].id === key) return DUA_PRESETS[i];
    }
    return null;
  }

  function buildTaleemAudioIndex() {
    if (taleemNormalizedMap !== null) return taleemNormalizedMap;
    taleemNormalizedMap = Object.create(null);
    var rawMap = global.TALEEM_AUDIO_MAP;
    if (!rawMap || typeof rawMap !== 'object') return taleemNormalizedMap;
    var keys = Object.keys(rawMap);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var h = rawMap[k];
      if (!h) continue;
      taleemNormalizedMap[k] = './audio/taleem/' + h + '.mp3';
      var norm = normalizeArabicForMatch(k);
      if (norm && !taleemNormalizedMap[norm]) {
        taleemNormalizedMap[norm] = './audio/taleem/' + h + '.mp3';
      }
    }
    return taleemNormalizedMap;
  }

  function resolveTaleemAudioUrl(arabicText) {
    var raw = String(arabicText || '').trim();
    if (!raw) return '';
    var map = buildTaleemAudioIndex();
    if (map[raw]) return map[raw];
    var norm = normalizeArabicForMatch(raw);
    if (norm && map[norm]) return map[norm];
    return '';
  }

  function sanitizeAudioUrl(u) {
    var s = String(u || '').trim();
    if (!s) return '';
    if (/^\.\/audio\/(?:taleem\/)?[a-z0-9_-]+\.mp3$/i.test(s)) return s;
    if (/^https:\/\/(everyayah\.com|mirrors\.quranicaudio\.com|verses\.quran\.com|audios\.quranwbw\.com)\/[a-zA-Z0-9_./%-]+\.mp3$/i.test(s)) return s;
    return '';
  }

  function audioUrlFor(surah, ayah, reciterId) {
    if (!surah || !ayah) return '';
    var rec = reciterId || getActiveReciterId() || DEFAULT_RECITER;
    return 'https://everyayah.com/data/' + rec + '/' + pad3(surah) + pad3(ayah) + '.mp3';
  }

  function getReciterList() {
    var raw = null;
    if (Array.isArray(global.QARIS_80) && global.QARIS_80.length) raw = global.QARIS_80;
    else if (Array.isArray(global.EVERYAYAH_RECITERS) && global.EVERYAYAH_RECITERS.length) raw = global.EVERYAYAH_RECITERS;
    else if (global.AE && Array.isArray(global.AE.RECITERS) && global.AE.RECITERS.length) raw = global.AE.RECITERS;
    else raw = FALLBACK_RECITERS;
    return raw.filter(function (r) {
      return r && r.id && !/^(?:translations\/|English\/|MultiLanguage\/)/i.test(r.id);
    });
  }

  function getActiveReciterId() {
    var qRec = global.AE && global.AE.state && global.AE.state.quran && global.AE.state.quran.reciter;
    if (typeof qRec === 'string' && qRec && !/^(?:translations\/|English\/|MultiLanguage\/)/i.test(qRec)) {
      return qRec;
    }
    return DEFAULT_RECITER;
  }

  function getReciterDisplayName(reciterId) {
    var id = reciterId || DEFAULT_RECITER;
    var list = getReciterList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id && list[i].name) {
        return list[i].name.replace(/\s*\([^)]*\)\s*/g, '').trim();
      }
    }
    return String(id).replace(/_/g, ' ').replace(/\d+kbps/gi, '').trim() || 'Alafasy';
  }

  function getReciterShortName(reciterId) {
    var full = getReciterDisplayName(reciterId);
    var parts = full.split(/\s+/);
    return parts.length <= 2 ? full : parts[parts.length - 1];
  }

  function defaultBismillahModeForSurah(surahId, ayahStart) {
    var sid = Number(surahId) || 0;
    var a1 = Number(ayahStart) || 1;
    if (!sid) return 'off';
    if (sid === 1) return 'embedded_ayah1';
    if (sid === 9) return 'forbidden';
    return a1 === 1 ? 'each_cycle' : 'off';
  }

  function sanitizeBismillahMode(surahId, mode, ayahStart, stepKind) {
    if (stepKind === 'tasmiyah' || stepKind === 'ta_awwuz' || stepKind === 'ta_awwuz_tasmiyah' || stepKind === 'durood' || stepKind === 'zikr' || stepKind === 'dua') {
      return 'off';
    }
    var sid = Number(surahId) || 0;
    if (!sid) return 'off';
    if (sid === 1) return 'embedded_ayah1';
    if (sid === 9) return 'forbidden';
    var m = String(mode || '').trim().toLowerCase();
    if (m === 'each_cycle') return 'each_cycle';
    if (m === 'once' || m === 'once_at_start') return 'once';
    if (m === 'off' || m === 'none') return 'off';
    return defaultBismillahModeForSurah(sid, ayahStart);
  }

  function stripRepeatSuffix(title) {
    if (global.AERecitation && typeof global.AERecitation.cleanHeaderText === 'function') {
      return global.AERecitation.cleanHeaderText(title);
    }
    return String(title || '').replace(/\s*[•·]\s*\d+[×x]$/iu, '').trim();
  }

  function stripAutoRepeatNote(note) {
    var s = String(note || '').trim();
    s = s.replace(/^(?:Recite|Repeat) \d{1,5}\s?(?:[×x]|times?)\s?[-·•:]?\s?/i, '');
    s = s.replace(/^\((?:Recite |Repeat )?\d{1,5}\s?(?:[×x]|times?)\)\s?/i, '');
    s = s.replace(/^\d{1,5}\s?(?:مرتبہ|بار|دفعہ)(?: پڑھیں| دہرائیں)?\s?[-·•:]?\s?/, '');
    s = s.trim();
    if (s && global.AERecitation && typeof global.AERecitation.cleanBodyText === 'function') {
      s = global.AERecitation.cleanBodyText(s, 2);
    }
    return s;
  }

  function cleanArabicDisplay(str) {
    return String(str || '').trim();
  }

  function countCleanWords(str) {
    var cleaned = String(str || '')
      .replace(/[\uE000-\uF8FF\u06DD\uFD3E\uFD3F۝۞]/g, ' ')
      .trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  function estimateGuidedDurationSec(arabic, fallbackText) {
    var words = countCleanWords(arabic) || countCleanWords(fallbackText) || 6;
    return Math.round(clampNum(words * 0.85, 4, 22, 6) * 10) / 10;
  }

  function normalizeStepItem(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var rawSid = parseInt(raw.surah, 10) || 0;
    var sid = rawSid > 0 ? Math.max(1, Math.min(114, rawSid)) : 0;
    var meta = sid > 0 ? getSurahMeta(sid) : null;
    var maxAyah = meta ? (meta.total || 286) : 0;
    var a1 = sid > 0 ? Math.max(1, Math.min(maxAyah, parseInt(raw.ayah_start, 10) || 1)) : 0;
    var a2 = sid > 0 ? Math.max(a1, Math.min(maxAyah, parseInt(raw.ayah_end || a1, 10) || a1)) : 0;
    var rep = clampInt(raw.repeat, 1, MAX_CUSTOM_REPEAT, 1);
    var isFullSurah = Boolean(meta && a1 === 1 && a2 === meta.total);
    var stepKind = raw.stepKind || (sid > 0 ? (isFullSurah ? 'surah' : 'ayah_range') : 'dua');
    var repeatMode = raw.repeatMode === 'per_ayah' ? 'per_ayah' : 'whole_cycle';
    var bismMode = raw.bismillahMode;
    if (!bismMode) {
      if (stepKind === 'tasmiyah' || !sid) bismMode = 'off';
      else if (sid === 1) bismMode = 'embedded_ayah1';
      else if (sid === 9) bismMode = 'forbidden';
      else if (raw.bismillah || isFullSurah) bismMode = 'each_cycle';
      else bismMode = 'off';
    }
    bismMode = sanitizeBismillahMode(sid, bismMode, a1, stepKind);

    var resolvedTaleem = resolveTaleemAudioUrl(raw.arabic);
    var audioUrl = sanitizeAudioUrl(raw.audio_url) || resolvedTaleem || (sid > 0 && a1 > 0 ? audioUrlFor(sid, a1) : '');
    var audioFallback = sanitizeAudioUrl(raw.audio_fallback) || (sid > 0 && a1 > 0 ? audioUrlFor(sid, a1) : '') || resolvedTaleem;

    return Object.assign({}, raw, {
      stepKind: stepKind,
      surah: sid,
      surah_name: raw.surah_name || (meta ? meta.nameEn : 'Dua / Zikr'),
      surah_name_ar: raw.surah_name_ar || (meta ? meta.nameAr : ''),
      ayah_start: a1,
      ayah_end: a2,
      ayah_display: raw.ayah_display || (a1 > 0 ? (a2 > a1 ? (a1 + '-' + a2) : String(a1)) : ''),
      repeat: rep,
      repeatMode: repeatMode,
      bismillahMode: bismMode,
      bismillah: bismMode === 'each_cycle' || bismMode === 'once',
      audio_url: audioUrl || null,
      audio_fallback: audioFallback || null
    });
  }

  function computeQueueStats(items) {
    var arr = Array.isArray(items) ? items : [];
    var totalCycles = 0;
    var estSeconds = 0;
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      if (!it) continue;
      var rep = Math.max(1, parseInt(it.repeat, 10) || 1);
      totalCycles += rep;
      var sid = Number(it.surah) || 0;
      var a1 = Number(it.ayah_start) || 0;
      var a2 = Number(it.ayah_end || a1) || 0;
      var cnt = sid > 0 && a1 > 0 ? Math.max(1, a2 - a1 + 1) : 1;
      var cycleSec;
      if (sid > 0 && it.stepKind !== 'tasmiyah') {
        var avg = sid === 1 ? 4.8 : (sid >= 78 ? 4.4 : 7.5);
        var bis = it.bismillahMode === 'each_cycle' ? 4.5 : 0;
        cycleSec = (cnt * avg) + bis;
      } else if (it.stepKind === 'durood') {
        cycleSec = String(it.audio_url || '').indexOf('ibrahimi') !== -1 ? 18 : 5.5;
      } else if (it.stepKind === 'tasmiyah' || it.stepKind === 'ta_awwuz') {
        cycleSec = 4.5;
      } else {
        cycleSec = estimateGuidedDurationSec(it.arabic, it.translation_en || it.title);
      }
      estSeconds += (cycleSec * rep) + (it.bismillahMode === 'once' && sid > 0 ? 4.5 : 0);
    }
    return { count: arr.length, totalCycles: totalCycles, estSeconds: Math.round(estSeconds) };
  }

  function formatEstDuration(sec, ur) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    if (s < 60) return ur ? ('~' + Math.max(1, s) + ' سیکنڈ') : ('~' + Math.max(1, s) + ' sec');
    var mins = Math.max(1, Math.round(s / 60));
    if (mins < 60) return ur ? ('~' + mins + ' منٹ') : ('~' + mins + ' min');
    var hrs = Math.floor(mins / 60);
    var rem = mins % 60;
    return ur
      ? ('~' + hrs + ' گھنٹہ' + (rem ? ' ' + rem + ' منٹ' : ''))
      : ('~' + hrs + 'h' + (rem ? ' ' + rem + 'm' : ''));
  }

  function formatLiveSummary(stats, ur) {
    if (!stats.count) {
      return ur ? '0 مراحل · شروع کرنے کے لیے مرحلہ شامل کریں' : '0 Steps · Tap + below to begin';
    }
    var dur = formatEstDuration(stats.estSeconds, ur);
    return ur
      ? (stats.count + ' مراحل · ' + stats.totalCycles + ' چکر · ' + dur)
      : (stats.count + ' Step' + (stats.count === 1 ? '' : 's') + ' · ' + stats.totalCycles + ' Cycles · ' + dur);
  }

  /* ==========================================================================
     SURAH SEARCH & QUICK REFERENCE PARSER
     ========================================================================== */
  var _surahEngineListCache = null;
  function getSurahEngineList() {
    if (global.QURAN_META && Array.isArray(global.QURAN_META.surahs) && global.QURAN_META.surahs.length === 114) {
      return global.QURAN_META.surahs;
    }
    if (!_surahEngineListCache) {
      _surahEngineListCache = SURAH_LIST_114.map(function (r) {
        return { id: r[0], name_en: r[1], name_ar: r[2], verses: r[3] };
      });
    }
    return _surahEngineListCache;
  }

  function findAyahInIndex(idxArr, surahId, ayahNum) {
    var sNum = Number(surahId);
    var aNum = Number(ayahNum);
    if (!idxArr || !idxArr.length || !sNum || !aNum) return null;
    if (idxArr._byVk) {
      var direct = idxArr._byVk[sNum + ':' + aNum];
      if (direct) return direct;
    }
    for (var i = 0; i < idxArr.length; i++) {
      if (Number(idxArr[i].s) === sNum && Number(idxArr[i].a) === aNum) return idxArr[i];
    }
    return null;
  }

  function searchSurahs(query) {
    var q = normalizeDigitsToAscii(query).trim();
    if (!q) return SURAH_LIST_114.slice();
    var eng = global.AESearchEngine;
    if (eng && typeof eng.rankSurahsOffline === 'function') {
      var ranked = eng.rankSurahsOffline(getSurahEngineList(), q, { strictNumeric: false, allowBarePrefix: true });
      if (ranked && ranked.length) {
        var engOut = [];
        var seenEng = Object.create(null);
        for (var rIdx = 0; rIdx < ranked.length; rIdx++) {
          var rSid = Number(ranked[rIdx] && ranked[rIdx].id);
          if (rSid >= 1 && rSid <= 114 && !seenEng[rSid]) {
            seenEng[rSid] = true;
            engOut.push(SURAH_LIST_114[rSid - 1]);
          }
        }
        if (engOut.length) return engOut;
      }
    }
    var lower = q.toLowerCase();
    var alphaOnly = lower.replace(/[^a-z]/g, '');
    var arNeedle = normalizeArabicForMatch(q);
    var numMatch = q.match(/^(\d{1,3})$/);

    var exactHits = [];
    var prefixHits = [];
    var partialHits = [];
    var seen = Object.create(null);

    function pushHit(bucket, row) {
      if (!row || seen[row[0]]) return;
      seen[row[0]] = true;
      bucket.push(row);
    }

    if (numMatch) {
      var sid = parseInt(numMatch[1], 10);
      if (sid >= 1 && sid <= 114) pushHit(exactHits, SURAH_LIST_114[sid - 1]);
    }
    if (alphaOnly && SURAH_SPELLING_ALIASES[alphaOnly]) {
      pushHit(exactHits, SURAH_LIST_114[SURAH_SPELLING_ALIASES[alphaOnly] - 1]);
    }

    for (var i = 0; i < SURAH_LIST_114.length; i++) {
      var row = SURAH_LIST_114[i];
      var idStr = String(row[0]);
      var nameLower = row[1].toLowerCase();
      var nameAlpha = nameLower.replace(/[^a-z]/g, '');
      var extra = (SURAH_EXTRA_SEARCH_TERMS[row[0]] || '').toLowerCase();
      var arNorm = normalizeArabicForMatch(row[2]);
      var extraAr = normalizeArabicForMatch(SURAH_EXTRA_SEARCH_TERMS[row[0]] || '');

      if (idStr === q || nameLower === lower || (alphaOnly && nameAlpha === alphaOnly)) {
        pushHit(exactHits, row);
      } else if (
        nameLower.indexOf(lower) === 0 ||
        (alphaOnly.length >= 2 && (nameAlpha.indexOf(alphaOnly) === 0 || extra.split(/\s+/).some(function (w) { return w.indexOf(lower) === 0; }))) ||
        (arNeedle.length >= 2 && (arNorm.indexOf(arNeedle) === 0 || extraAr.indexOf(arNeedle) !== -1))
      ) {
        pushHit(prefixHits, row);
      } else if (
        idStr.indexOf(q) !== -1 ||
        nameLower.indexOf(lower) !== -1 ||
        (alphaOnly.length >= 2 && nameAlpha.indexOf(alphaOnly) !== -1) ||
        extra.indexOf(lower) !== -1 ||
        (arNeedle.length >= 2 && arNorm.indexOf(arNeedle) !== -1)
      ) {
        pushHit(partialHits, row);
      }
    }
    return exactHits.concat(prefixHits, partialHits);
  }

  function parseQuickRefString(raw) {
    var cleaned = normalizeDigitsToAscii(raw).trim();
    if (!cleaned) return null;
    var eng = global.AESearchEngine;
    if (eng && typeof eng.parseQuranReference === 'function') {
      var engRef = eng.parseQuranReference(cleaned, getSurahEngineList());
      if (engRef && engRef.surah) {
        var rSid = Number(engRef.surah.id);
        var rA1 = Number(engRef.ayah) || 1;
        var rA2 = Number(engRef.endAyah) || rA1;
        return { s: rSid, a1: rA1, a2: rA2 };
      }
    }
    if (eng && typeof eng.resolveFamousAyahKeys === 'function') {
      var famKeys = eng.resolveFamousAyahKeys(cleaned, { directOnly: true });
      if (Array.isArray(famKeys) && famKeys.length) {
        var fp = String(famKeys[0]).split(':');
        var fSid = parseInt(fp[0], 10);
        var fA = parseInt(fp[1], 10);
        if (fSid >= 1 && fSid <= 114 && fA >= 1) return { s: fSid, a1: fA, a2: fA };
      }
    }
    var s = cleaned.toLowerCase();

    var numRange = s.match(/^(\d{1,3})\s*[:：;؛,،/.\-–_*\s]+\s*(\d{1,3})(?:\s*(?:[-–]|to|تا)\s*(\d{1,3}))?$/);
    if (numRange) {
      var sid = parseInt(numRange[1], 10);
      if (sid >= 1 && sid <= 114) {
        var m = getSurahMeta(sid);
        var a1 = Math.max(1, Math.min(m.total, parseInt(numRange[2], 10)));
        var a2 = numRange[3] ? Math.max(a1, Math.min(m.total, parseInt(numRange[3], 10))) : a1;
        return { s: sid, a1: a1, a2: a2 };
      }
    }
    var onlyNum = s.match(/^(\d{1,3})$/);
    if (onlyNum) {
      var sidOnly = parseInt(onlyNum[1], 10);
      if (sidOnly >= 1 && sidOnly <= 114) {
        var mOnly = getSurahMeta(sidOnly);
        return { s: sidOnly, a1: 1, a2: mOnly.total };
      }
    }
    if (s.indexOf('kursi') !== -1 || cleaned.indexOf('الکرسی') !== -1 || cleaned.indexOf('الكرسي') !== -1) {
      return { s: 2, a1: 255, a2: 255 };
    }
    if (s.indexOf('karimah') !== -1 || s.indexOf('karima') !== -1) {
      return { s: 21, a1: 87, a2: 87 };
    }
    var nameWithAyah = s.match(/^([^\d]+?)\s*[:：;؛,،/.\-–_*\s]+(\d{1,3})(?:\s*(?:[-–]|to|تا)\s*(\d{1,3}))?$/);
    var nameRange = nameWithAyah || s.match(/^([^\d:：;؛,،/.*_]+)$/);
    if (nameRange) {
      var rawName = nameRange[1].trim();
      var hits = searchSurahs(rawName);
      if (hits && hits.length) {
        var hit = hits[0];
        var hSid = hit[0];
        var hTot = hit[3];
        var ha1 = nameRange[2] ? Math.max(1, Math.min(hTot, parseInt(nameRange[2], 10))) : 1;
        var ha2 = nameRange[3] ? Math.max(ha1, Math.min(hTot, parseInt(nameRange[3], 10))) : (nameRange[2] ? ha1 : hTot);
        return { s: hSid, a1: ha1, a2: ha2 };
      }
    }
    return null;
  }

  /* ==========================================================================
     STORAGE, SETTINGS, CHECKPOINTS & LEGACY MIGRATION
     ========================================================================== */
  function loadSettings() {
    var raw = safeLSGet(SETTINGS_KEY);
    if (!raw) return;
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      if (GAP_OPTIONS_MS.indexOf(Number(parsed.gapMs)) !== -1) settings.gapMs = Number(parsed.gapMs);
      if (SPEED_OPTIONS.indexOf(Number(parsed.speed)) !== -1) settings.speed = Number(parsed.speed);
      if (typeof parsed.chimeEnabled === 'boolean') settings.chimeEnabled = parsed.chimeEnabled;
      if (typeof parsed.showTranslation === 'boolean') settings.showTranslation = parsed.showTranslation;
      if (parsed.guidedMode === 'timed_chime' || parsed.guidedMode === 'manual_tap') settings.guidedMode = parsed.guidedMode;
    } catch (_) {}
  }

  function saveSettings() {
    safeLSSet(SETTINGS_KEY, JSON.stringify(settings));
  }

  function loadStore() {
    try {
      var raw = safeLSGet(STUDIO_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          store.v = 1;
          store.migratedLegacy = Boolean(parsed.migratedLegacy);
          store.litanies = Array.isArray(parsed.litanies)
            ? parsed.litanies.filter(function (l) { return l && typeof l === 'object'; }).map(function (l) {
                var out = Object.assign({}, l);
                out.verses = Array.isArray(out.verses) ? out.verses.map(normalizeStepItem).filter(Boolean) : [];
                out.verses_count = out.verses.length;
                return out;
              })
            : [];
          var rawTrack = (parsed.tracking && typeof parsed.tracking === 'object') ? parsed.tracking : {};
          var cleanTrack = {};
          Object.keys(rawTrack).forEach(function (slug) {
            var rec = rawTrack[slug];
            if (rec && typeof rec === 'object') {
              cleanTrack[slug] = Object.assign({}, rec, {
                totalCompletions: Math.max(0, Number(rec.totalCompletions) || 0),
                bestStreak: Math.max(0, Number(rec.bestStreak) || 0),
                dates: Array.isArray(rec.dates) ? rec.dates.slice(-365) : []
              });
            }
          });
          store.tracking = cleanTrack;
          store.readCounts = (parsed.readCounts && typeof parsed.readCounts === 'object' && !Array.isArray(parsed.readCounts))
            ? parsed.readCounts
            : {};
          migrateLegacyCustomWazifas();
          return;
        }
      }
    } catch (_) {}
    store = { v: 1, litanies: [], tracking: {}, readCounts: {}, migratedLegacy: false };
    migrateLegacyCustomWazifas();
  }

  function getReadCountsKey(slug) {
    return String(slug || '') + '::' + todayStr();
  }

  function pruneOldReadCounts() {
    if (!store.readCounts || typeof store.readCounts !== 'object') {
      store.readCounts = {};
      return;
    }
    var suffix = '::' + todayStr();
    var keys = Object.keys(store.readCounts);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].slice(-suffix.length) !== suffix) {
        delete store.readCounts[keys[i]];
      }
    }
  }

  function getReadCountsMap(slug) {
    if (!slug || !store.readCounts || typeof store.readCounts !== 'object') return {};
    var map = store.readCounts[getReadCountsKey(slug)];
    if (!map || typeof map !== 'object' || Array.isArray(map)) return {};
    return Object.assign({}, map);
  }

  function getStepReadCount(slug, stepIdx) {
    var key = getReadCountsKey(slug);
    var map = store.readCounts && store.readCounts[key];
    if (map && typeof map === 'object') {
      return Math.max(0, parseInt(map[stepIdx], 10) || 0);
    }
    if (studioView.readSlug === slug && studioView.readCounts) {
      return Math.max(0, parseInt(studioView.readCounts[stepIdx], 10) || 0);
    }
    return 0;
  }

  function setStepReadCount(slug, stepIdx, val) {
    if (!slug) return;
    pruneOldReadCounts();
    var key = getReadCountsKey(slug);
    if (!store.readCounts[key] || typeof store.readCounts[key] !== 'object') {
      store.readCounts[key] = {};
    }
    var safeVal = Math.max(0, parseInt(val, 10) || 0);
    if (safeVal <= 0) {
      delete store.readCounts[key][stepIdx];
    } else {
      store.readCounts[key][stepIdx] = safeVal;
    }
    if (studioView.readSlug === slug) {
      studioView.readCounts = Object.assign({}, store.readCounts[key]);
    }
    saveStore();
  }

  function resetAllReadCounts(slug) {
    if (!slug) return;
    pruneOldReadCounts();
    var key = getReadCountsKey(slug);
    if (store.readCounts && Object.prototype.hasOwnProperty.call(store.readCounts, key)) {
      delete store.readCounts[key];
    }
    if (studioView.readSlug === slug) {
      studioView.readCounts = {};
    }
    saveStore();
  }

  function deleteAllReadCountsForSlug(slug) {
    if (!slug || !store.readCounts || typeof store.readCounts !== 'object') return;
    var prefix = String(slug) + '::';
    var keys = Object.keys(store.readCounts);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf(prefix) === 0) {
        delete store.readCounts[keys[i]];
      }
    }
  }

  function countCompletedReadSteps(lit) {
    if (!lit || !Array.isArray(lit.verses)) return 0;
    var done = 0;
    for (var i = 0; i < lit.verses.length; i++) {
      var rep = Math.max(1, parseInt(lit.verses[i].repeat, 10) || 1);
      if (getStepReadCount(lit.slug, i) >= rep) done++;
    }
    return done;
  }

  function saveStore() {
    if (!safeLSSet(STUDIO_KEY, JSON.stringify(store))) {
      toast(t('Storage full. Export a backup file or clear unused Wazaif.', 'اسٹوریج بھرا ہوا ہے، پرانے وظائف حذف یا بیک اپ کریں۔'));
    }
  }

  function migrateLegacyCustomWazifas() {
    if (store.migratedLegacy) return;
    if (!global.AE || !global.AE.state || !global.AE.state.zikr) return;
    var legacyList = Array.isArray(global.AE.state.zikr.customWazifas)
      ? global.AE.state.zikr.customWazifas
      : [];
    if (!legacyList.length) {
      store.migratedLegacy = true;
      saveStore();
      return;
    }
    var userItems = legacyList.filter(function (x) { return x && x.id !== 'cw_default_1'; });
    var toImport = userItems.length > 0 ? legacyList : (store.litanies.length === 0 ? legacyList : []);
    if (toImport.length > 0) {
      var now = Date.now();
      var verses = toImport.map(function (item, idx) {
        var ar = String(item.arabic || '').trim();
        var tAudio = resolveTaleemAudioUrl(ar);
        return normalizeStepItem({
          index: idx,
          stepKind: /durood|صَلِّ عَلٰى مُحَمَّد/i.test((item.title || '') + ' ' + ar) ? 'durood' : 'zikr',
          title: String(item.title || ('Custom Zikr ' + (idx + 1))).slice(0, 140),
          surah: 0,
          ayah_start: 0,
          ayah_end: 0,
          repeat: clampRepeat(item.target, 33),
          repeatMode: 'whole_cycle',
          bismillahMode: 'off',
          arabic: ar,
          note: String(item.note || '').trim(),
          audio_url: tAudio || null
        });
      }).filter(Boolean);

      if (verses.length > 0) {
        store.litanies.unshift({
          slug: 'custom-legacy-' + now,
          isCustom: true,
          title: 'My Saved Custom Zikr',
          title_ur: 'میرے محفوظ کردہ اذکار',
          schedule: 'anytime',
          intro: 'Imported seamlessly from your saved Al-Ehsan Custom Zikr list.',
          verses: verses,
          verses_count: verses.length,
          createdAt: now,
          updatedAt: now
        });
      }
    }
    store.migratedLegacy = true;
    saveStore();
  }

  function persistDraftSnapshot() {
    if (draft.editSlug) return;
    if (!draft.title.trim() && !draft.items.length) {
      safeLSRemove(DRAFT_KEY);
      return;
    }
    safeLSSet(DRAFT_KEY, JSON.stringify({
      title: draft.title,
      title_ur: draft.title_ur,
      intro: draft.intro,
      schedule: draft.schedule || 'anytime',
      items: draft.items.slice(0, 250),
      savedAt: Date.now()
    }));
  }

  function loadSavedDraftSnapshot() {
    var raw = safeLSGet(DRAFT_KEY);
    if (!raw) return null;
    try {
      var d = JSON.parse(raw);
      if (d && (d.title || (Array.isArray(d.items) && d.items.length))) {
        if (Array.isArray(d.items)) {
          d.items = d.items.map(normalizeStepItem).filter(Boolean);
        }
        return d;
      }
    } catch (_) {}
    return null;
  }

  function clearSavedDraftSnapshot() {
    safeLSRemove(DRAFT_KEY);
  }

  function loadAllCheckpoints() {
    var raw = safeLSGet(CHECKPOINT_KEY);
    if (!raw) return {};
    try {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch (_) {}
    return {};
  }

  function saveAllCheckpoints(map) {
    var entries = Object.keys(map || {}).map(function (k) { return map[k]; })
      .filter(function (cp) { return cp && typeof cp === 'object' && typeof cp.slug === 'string' && cp.slug; })
      .sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); })
      .slice(0, MAX_CHECKPOINTS);
    var pruned = {};
    for (var i = 0; i < entries.length; i++) {
      pruned[entries[i].slug] = entries[i];
    }
    safeLSSet(CHECKPOINT_KEY, JSON.stringify(pruned));
  }

  function getCheckpoint(slug) {
    if (!slug) return null;
    var map = loadAllCheckpoints();
    return map[String(slug)] || null;
  }

  function clearCheckpoint(slug) {
    if (!slug) return;
    var map = loadAllCheckpoints();
    if (Object.prototype.hasOwnProperty.call(map, String(slug))) {
      delete map[String(slug)];
      saveAllCheckpoints(map);
    }
  }

  function saveCheckpointForTrack(plan, trackIdx) {
    if (!plan || !plan.slug || plan.totalTracks <= 0) return;
    var clamped = clampInt(trackIdx, 0, plan.totalTracks - 1, 0);
    var tr = plan.getTrack(clamped);
    if (!tr) return;
    var map = loadAllCheckpoints();
    map[plan.slug] = {
      slug: plan.slug,
      planHash: plan.planHash,
      trackIdx: tr.idx,
      stepIdx: tr.stepIdx,
      cycleNum: tr.cycleNum,
      totalCycles: tr.totalCycles,
      subIdx: tr.subIdx,
      reciterId: plan.reciterId,
      updatedAt: Date.now()
    };
    saveAllCheckpoints(map);
  }

  function getLitanyBySlug(slug) {
    for (var i = 0; i < store.litanies.length; i++) {
      if (store.litanies[i].slug === slug) return store.litanies[i];
    }
    return null;
  }

  function computeLitanyStreak(datesArr) {
    if (!Array.isArray(datesArr) || !datesArr.length) return 0;
    var set = Object.create(null);
    for (var i = 0; i < datesArr.length; i++) set[datesArr[i]] = true;
    var td = todayStr();
    var cursor = set[td] ? td : todayStr(-1);
    if (!set[cursor]) return 0;
    var streak = 0;
    var parts = cursor.split('-');
    var dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    for (var d = 0; d < 3660; d++) {
      var k = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
      if (!set[k]) break;
      streak++;
      dt.setDate(dt.getDate() - 1);
    }
    return streak;
  }

  function getTrackingStats(slug) {
    var rec = store.tracking[slug] || { totalCompletions: 0, bestStreak: 0, lastDate: null, dates: [] };
    var td = todayStr();
    var doneToday = Array.isArray(rec.dates) && rec.dates.indexOf(td) !== -1;
    var streak = computeLitanyStreak(rec.dates || []);
    var safeTotal = Math.max(0, Number(rec.totalCompletions) || 0);
    var safeBest = Math.max(0, Number(rec.bestStreak) || 0);
    return {
      doneToday: doneToday,
      totalCompletions: safeTotal,
      streak: streak,
      bestStreak: Math.max(safeBest, streak),
      lastDate: rec.lastDate || null
    };
  }

  function markLitanyCompleted(slug, titleOpt) {
    var td = todayStr();
    var rec = store.tracking[slug] || { totalCompletions: 0, bestStreak: 0, lastDate: null, dates: [] };
    if (!Array.isArray(rec.dates)) rec.dates = [];
    rec.totalCompletions = Math.max(0, Number(rec.totalCompletions) || 0) + 1;
    rec.lastDate = td;
    if (rec.dates.indexOf(td) === -1) {
      rec.dates.push(td);
      if (rec.dates.length > 365) rec.dates = rec.dates.slice(-365);
    }
    var st = computeLitanyStreak(rec.dates);
    if (st > (rec.bestStreak || 0)) rec.bestStreak = st;
    store.tracking[slug] = rec;
    saveStore();

    var lit = getLitanyBySlug(slug);
    var finalTitle = titleOpt || (lit ? (isUr() && lit.title_ur ? lit.title_ur : lit.title) : slug);
    haptic('success');
    toast(t(
      'Completed "' + finalTitle + '" (' + rec.totalCompletions + 'x total · ' + st + 'd streak)',
      '"' + finalTitle + '" مکمل ہو گیا (' + rec.totalCompletions + ' مرتبہ · ' + st + ' دن تسلسل)'
    ));
    renderStudio();
  }

  /* ==========================================================================
     OFFLINE SURAH & TOPIC RESOLVERS (VIA AE.loadSurah / AE.loadTopic)
     ========================================================================== */
  function loadLocalSurahData(surahId) {
    var sid = clampInt(surahId, 1, 114, 1);
    if (global.SURAH_DATA && global.SURAH_DATA[sid] && Array.isArray(global.SURAH_DATA[sid].verses)) {
      return Promise.resolve(global.SURAH_DATA[sid]);
    }
    if (global.AE && typeof global.AE.loadSurah === 'function') {
      return global.AE.loadSurah(sid).catch(function () { return null; });
    }
    return Promise.resolve(null);
  }

  function extractVerseTranslit(v) {
    if (!v || typeof v !== 'object') return '';
    var direct = String(v.transliteration || v.translit || '').trim();
    if (direct) return direct;
    if (Array.isArray(v.words) && v.words.length) {
      var parts = [];
      for (var wi = 0; wi < v.words.length; wi++) {
        var w = v.words[wi];
        if (w && w.tr) parts.push(String(w.tr).trim());
      }
      return parts.join(' ').trim();
    }
    return '';
  }

  function getCachedAyahTextSync(surahId, ayahNum) {
    var sid = parseInt(surahId, 10);
    var aNum = parseInt(ayahNum, 10);
    if (!sid || !aNum) return null;
    var sd = global.SURAH_DATA && global.SURAH_DATA[sid];
    if (sd && Array.isArray(sd.verses)) {
      var v = sd.verses[aNum - 1];
      if (v && Number(v.ayah || aNum) === aNum) {
        return {
          arabic: String(v.arabic || v.text || ''),
          transEn: String(v.trans_en || v.translation_en || ''),
          transUr: String(v.trans_ur || v.translation_ur || ''),
          translit: extractVerseTranslit(v)
        };
      }
      for (var i = 0; i < sd.verses.length; i++) {
        if (sd.verses[i] && Number(sd.verses[i].ayah) === aNum) {
          return {
            arabic: String(sd.verses[i].arabic || sd.verses[i].text || ''),
            transEn: String(sd.verses[i].trans_en || sd.verses[i].translation_en || ''),
            transUr: String(sd.verses[i].trans_ur || sd.verses[i].translation_ur || ''),
            translit: extractVerseTranslit(sd.verses[i])
          };
        }
      }
    }
    return null;
  }

  function fetchSurahVerses(surahId, fromAyah, toAyah) {
    var meta = getSurahMeta(surahId);
    var a1 = Math.max(1, Math.min(meta.total, parseInt(fromAyah, 10) || 1));
    var a2 = Math.max(a1, Math.min(meta.total, parseInt(toAyah, 10) || a1));
    return loadLocalSurahData(meta.id).then(function (sd) {
      if (sd && Array.isArray(sd.verses)) {
        var results = [];
        for (var a = a1; a <= a2; a++) {
          var v = sd.verses[a - 1];
          if (!v) continue;
          results.push({
            surah: meta.id,
            surah_name: meta.id === 94 ? meta.nameEn : (sd.name_en || meta.nameEn),
            surah_name_ar: meta.id === 94 ? meta.nameAr : (sd.name_ar || meta.nameAr),
            ayah_start: a,
            ayah_end: a,
            ayah_display: String(a),
            arabic: String(v.arabic || ''),
            transliteration: extractVerseTranslit(v),
            translation_en: String(v.trans_en || v.translation_en || ''),
            translation_ur: String(v.trans_ur || v.translation_ur || ''),
            audio_url: audioUrlFor(meta.id, a),
            audio_fallback: audioUrlFor(meta.id, a, DEFAULT_RECITER)
          });
        }
        if (results.length === (a2 - a1 + 1)) {
          return { ok: true, verses: results };
        }
      }
      return {
        ok: false,
        error: t('Could not load Surah ' + meta.id + ' offline.', 'سورۃ ' + meta.id + ' آف لائن لوڈ نہیں ہو سکی۔')
      };
    });
  }

  function loadTopicSafe(slug) {
    if (global.TOPIC_DATA && global.TOPIC_DATA[slug] && Array.isArray(global.TOPIC_DATA[slug].verses)) {
      return Promise.resolve(global.TOPIC_DATA[slug]);
    }
    if (global.AE && typeof global.AE.loadTopic === 'function') {
      return global.AE.loadTopic(slug).catch(function () { return null; });
    }
    return Promise.resolve(null);
  }

  function presetToVerseObj(p, overrideOpts) {
    var o = overrideOpts || {};
    var rep = clampRepeat(o.rep !== undefined ? o.rep : (o.repeat !== undefined ? o.repeat : p.repeat), 1);
    var sid = Number(p.surah) || 0;
    var a1 = Number(p.ayah_start) || 0;
    var a2 = Number(p.ayah_end || a1) || 0;
    var stepKind = p.stepKind || (sid > 0 ? 'ayah_range' : 'dua');
    var baseTitle = o.title || p.title;
    var taleemUrl = resolveTaleemAudioUrl(p.arabic);
    var audioUrl = sanitizeAudioUrl(p.audio_url) || taleemUrl || (sid > 0 && a1 > 0 ? audioUrlFor(sid, a1) : '');
    var audioFallback = sanitizeAudioUrl(p.audio_fallback) || (sid > 0 && a1 > 0 ? audioUrlFor(sid, a1, DEFAULT_RECITER) : '') || taleemUrl;
    var noteTxt = o.note !== undefined ? o.note : (p.note || '');
    return normalizeStepItem({
      stepKind: stepKind,
      title: baseTitle,
      title_ur: p.title_ur || '',
      surah: sid,
      surah_name: sid ? getSurahMeta(sid).nameEn : 'Dua / Zikr',
      surah_name_ar: sid ? getSurahMeta(sid).nameAr : '',
      ayah_start: a1,
      ayah_end: a2,
      ayah_display: a1 ? (a2 > a1 ? (a1 + '-' + a2) : String(a1)) : (rep + 'x'),
      repeat: rep,
      repeatMode: 'whole_cycle',
      bismillahMode: 'off',
      arabic: p.arabic,
      transliteration: p.transliteration || '',
      translation_ur: p.translation_ur || '',
      translation_en: p.translation_en || '',
      note: noteTxt,
      audio_url: audioUrl || null,
      audio_fallback: audioFallback || null
    });
  }

  function buildRangeItem(verses, opts) {
    var o = opts || {};
    var rep = clampRepeat(o.repeat, 1);
    var note = String(o.note || '').trim();
    var first = verses[0];
    var last = verses[verses.length - 1];
    var meta = getSurahMeta(first.surah);
    var isFullSurah = first.ayah_start === 1 && last.ayah_end === meta.total;
    var rangeDisp = first.ayah_start === last.ayah_end ? String(first.ayah_start) : (first.ayah_start + '-' + last.ayah_end);
    var repeatMode = o.repeatMode === 'per_ayah' ? 'per_ayah' : 'whole_cycle';
    var bismMode = sanitizeBismillahMode(
      first.surah,
      o.bismillahMode !== undefined ? o.bismillahMode : (o.bismillah ? 'each_cycle' : defaultBismillahModeForSurah(first.surah, first.ayah_start)),
      first.ayah_start,
      isFullSurah ? 'surah' : 'ayah_range'
    );
    var surahDisplayName = first.surah === 94 ? 'Al-Inshirah (Alam Nashrah)' : (first.surah_name || meta.nameEn);
    var title = o.title || (isFullSurah
      ? ('Surah ' + surahDisplayName)
      : ('Surah ' + surahDisplayName + ' (' + first.surah + ':' + rangeDisp + ')'));

    return normalizeStepItem({
      stepKind: isFullSurah ? 'surah' : 'ayah_range',
      title: title,
      surah: first.surah,
      surah_name: surahDisplayName,
      surah_name_ar: first.surah_name_ar || meta.nameAr,
      ayah_start: first.ayah_start,
      ayah_end: last.ayah_end,
      ayah_display: rangeDisp,
      repeat: rep,
      repeatMode: repeatMode,
      bismillahMode: bismMode,
      bismillah: bismMode === 'each_cycle' || bismMode === 'once',
      arabic: verses.map(function (v) { return v.arabic; }).join(' '),
      transliteration: verses.map(function (v) { return v.transliteration; }).filter(Boolean).join(' '),
      translation_en: verses.map(function (v) { return v.translation_en; }).filter(Boolean).join(' '),
      translation_ur: verses.map(function (v) { return v.translation_ur; }).filter(Boolean).join(' '),
      note: note,
      audio_url: first.audio_url || audioUrlFor(first.surah, first.ayah_start),
      audio_fallback: first.audio_fallback || audioUrlFor(first.surah, first.ayah_start, DEFAULT_RECITER)
    });
  }

  /* ==========================================================================
     WHOLE-CYCLE WAZIFA COMPILER (O(log S) VIRTUAL TRACK INDEXING)
     ========================================================================== */
  function dedupeStrings(arr) {
    var out = [];
    var seen = Object.create(null);
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i];
      if (typeof v === 'string' && v.trim() && !seen[v]) {
        seen[v] = true;
        out.push(v);
      }
    }
    return out;
  }

  function buildAyahCandidateUrls(surah, ayah, reciterId, includeLocalTasmiyah) {
    var s3 = pad3(surah);
    var a3 = pad3(ayah);
    var rec = reciterId || DEFAULT_RECITER;
    var list = [
      'https://everyayah.com/data/' + rec + '/' + s3 + a3 + '.mp3',
      'https://mirrors.quranicaudio.com/everyayah/' + rec + '/' + s3 + a3 + '.mp3',
      'https://everyayah.com/data/Alafasy_128kbps/' + s3 + a3 + '.mp3',
      'https://mirrors.quranicaudio.com/everyayah/Alafasy_128kbps/' + s3 + a3 + '.mp3',
      'https://verses.quran.com/Alafasy/mp3/' + s3 + a3 + '.mp3'
    ];
    if (includeLocalTasmiyah && surah === 1 && ayah === 1) {
      list.unshift(LOCAL_AUDIO.tasmiyah);
    }
    return dedupeStrings(list);
  }

  function inferStepKind(raw, surah, ayahStart, ayahEnd) {
    var explicit = String(raw.stepKind || raw.step_kind || raw.kind || '').trim().toLowerCase();
    if (explicit) {
      if (explicit === 'taawwuz' || explicit === 'ta_awwuz') return 'ta_awwuz';
      if (explicit === 'taawwuz_tasmiyah' || explicit === 'ta_awwuz_tasmiyah') return 'ta_awwuz_tasmiyah';
      if (explicit === 'tasmiyah' || explicit === 'bismillah') return 'tasmiyah';
      if (explicit === 'durood' || explicit === 'salawat') return 'durood';
      if (explicit === 'surah') return 'surah';
      if (explicit === 'ayah_range' || explicit === 'ayah') return 'ayah_range';
      if (explicit === 'zikr' || explicit === 'dhikr') return 'zikr';
      if (explicit === 'dua') return 'dua';
    }
    if (surah >= 1 && surah <= 114) {
      var meta = getSurahMeta(surah);
      return (ayahStart === 1 && ayahEnd === meta.total) ? 'surah' : 'ayah_range';
    }
    var titleLower = String(raw.title || raw.id || '').toLowerCase();
    var arNorm = normalizeArabicForMatch(raw.arabic || '');
    var urlLower = String(raw.audio_url || '').toLowerCase();

    var hasTaawwuz = /ta['’]?awwuz|taawwuz|اعوذ بالله من الشيطان/i.test(titleLower + ' ' + arNorm) || urlLower.indexOf('taawwuz') !== -1;
    var isShield = /لا يضر|bismillahillazi|bismillahilladhi/i.test(titleLower + ' ' + arNorm);
    var hasTasmiyah = !isShield && (/tasmiyah|bismillah|بسم الله الرحمن الرحيم/i.test(titleLower + ' ' + arNorm) || urlLower.indexOf('tasmiyah') !== -1);
    if (hasTaawwuz && hasTasmiyah) return 'ta_awwuz_tasmiyah';
    if (hasTaawwuz) return 'ta_awwuz';
    if (hasTasmiyah) return 'tasmiyah';
    if (/durood|darood|salawat|صل علي محمد/i.test(titleLower + ' ' + arNorm) || urlLower.indexOf('durood') !== -1) return 'durood';
    if (/subhanallah|alhamdulillah|allahu\s*akbar|tasbih|istighfar|kalima|zikr/i.test(titleLower)) return 'zikr';
    return 'dua';
  }

  function resolveCompilerBismillah(raw, surah, ayahStart) {
    if (!surah || surah < 1 || surah > 114) return 'off';
    if (surah === 1 && ayahStart === 1) return 'embedded_ayah1';
    if (surah === 9) return 'forbidden';
    var exp = String(raw.bismillahMode || '').trim().toLowerCase();
    if (exp === 'once_at_start') exp = 'once';
    if (exp === 'none') exp = 'off';
    var hasExp = (exp === 'each_cycle' || exp === 'once' || exp === 'off');
    if (ayahStart === 1) return hasExp ? exp : 'each_cycle';
    if (hasExp) return exp;
    if (raw.bismillah === true) return 'once';
    return 'off';
  }

  function inferNonQuranAudioUrls(stepKind, raw) {
    var urls = [];
    var expUrl = sanitizeAudioUrl(raw.audio_url);
    var expFb = sanitizeAudioUrl(raw.audio_fallback);
    if (expUrl) urls.push(expUrl);
    if (expFb) urls.push(expFb);

    var taleem = resolveTaleemAudioUrl(raw.arabic);
    if (taleem) urls.push(taleem);

    var titleLower = String(raw.title || '').toLowerCase();
    var arNorm = normalizeArabicForMatch(raw.arabic || '');
    if (stepKind === 'durood') {
      if (/ibrahim|ابراهيم|ابراہیم/i.test(titleLower + ' ' + arNorm)) {
        urls.push(LOCAL_AUDIO.durood_ibrahimi);
      } else if (/\bshort\b|مختصر/i.test(titleLower) || arNorm === 'اللهم صل علي محمد وعلي ال محمد') {
        urls.push(LOCAL_AUDIO.durood_short);
      }
    }
    if (arNorm === 'سبحان الله' || (/^subhanallah\b/i.test(titleLower) && !/bihamd|wal-hamd/i.test(titleLower))) {
      urls.push(LOCAL_AUDIO.subhanallah);
    } else if (arNorm === 'الحمد لله' || (/^alhamdulillah\b/i.test(titleLower) && !/subhan/i.test(titleLower))) {
      urls.push(LOCAL_AUDIO.alhamdulillah);
    } else if (arNorm === 'الله اكبر' || (/^allahu\s*akbar\b/i.test(titleLower) && !/subhan/i.test(titleLower))) {
      urls.push(LOCAL_AUDIO.allahu_akbar);
    }
    return dedupeStrings(urls);
  }

  function compilePlan(litanyInput, reciterIdOpt) {
    var litany = (litanyInput && typeof litanyInput === 'object') ? litanyInput : {};
    var reciterId = String(reciterIdOpt || getActiveReciterId() || DEFAULT_RECITER);
    var slug = String(litany.slug || litany.id || fnv1a32(litany.title || 'custom-wazifa'));
    var title = String(litany.title || 'Wazifa');
    var titleUr = String(litany.title_ur || '');
    var rawVerses = Array.isArray(litany.verses) ? litany.verses : [];

    var steps = [];
    var cursor = 0;

    for (var i = 0; i < rawVerses.length; i++) {
      var raw = (rawVerses[i] && typeof rawVerses[i] === 'object') ? rawVerses[i] : {};
      var rawSurah = clampInt(raw.surah, 0, 114, 0);
      var rawMeta = rawSurah > 0 ? getSurahMeta(rawSurah) : null;

      var ayahStart = 0;
      var ayahEnd = 0;
      if (rawSurah > 0 && rawMeta) {
        var rStart = parseInt(raw.ayah_start || raw.ayah, 10);
        var rEnd = parseInt(raw.ayah_end || rStart, 10);
        ayahStart = Number.isFinite(rStart) && rStart >= 1 ? clampInt(rStart, 1, rawMeta.total, 1) : 1;
        ayahEnd = Number.isFinite(rEnd) && rEnd >= 1
          ? clampInt(rEnd, ayahStart, rawMeta.total, rawMeta.total)
          : (Number.isFinite(rStart) && rStart >= 1 ? ayahStart : rawMeta.total);
      }

      var stepKind = inferStepKind(raw, rawSurah, ayahStart, ayahEnd);
      var isStandaloneSpecial = (stepKind === 'tasmiyah' || stepKind === 'ta_awwuz' || stepKind === 'ta_awwuz_tasmiyah');
      var surah = isStandaloneSpecial ? 0 : rawSurah;
      var meta = surah > 0 ? rawMeta : null;
      if (isStandaloneSpecial) { ayahStart = 0; ayahEnd = 0; }

      var repeat = clampInt(raw.repeat, 1, MAX_CUSTOM_REPEAT, 1);
      var repeatMode = (String(raw.repeatMode || '').trim().toLowerCase() === 'per_ayah' && surah > 0) ? 'per_ayah' : 'whole_cycle';
      var bismillahMode = resolveCompilerBismillah(raw, surah, ayahStart);
      var ayahCount = surah > 0 ? (ayahEnd - ayahStart + 1) : 0;
      var localUrls = (surah === 0 && !isStandaloneSpecial) ? inferNonQuranAudioUrls(stepKind, raw) : [];

      var tracksPerCycle = 1;
      var totalTracks = repeat;
      if (surah > 0) {
        if (repeatMode === 'per_ayah') {
          var leadBis = (bismillahMode === 'once' || bismillahMode === 'each_cycle') ? 1 : 0;
          tracksPerCycle = ayahCount;
          totalTracks = leadBis + (ayahCount * repeat);
        } else {
          if (bismillahMode === 'each_cycle') {
            tracksPerCycle = 1 + ayahCount;
            totalTracks = repeat * (1 + ayahCount);
          } else if (bismillahMode === 'once') {
            tracksPerCycle = ayahCount;
            totalTracks = 1 + (repeat * ayahCount);
          } else {
            tracksPerCycle = ayahCount;
            totalTracks = repeat * ayahCount;
          }
        }
      } else if (stepKind === 'ta_awwuz_tasmiyah') {
        tracksPerCycle = 2;
        totalTracks = repeat * 2;
      }

      var isGuidedOnly = (surah === 0 && !isStandaloneSpecial && localUrls.length === 0);
      var stTitle = String(
        raw.title ||
        (surah > 0 && meta
          ? ('Surah ' + meta.nameEn + ' (' + surah + ':' + (ayahStart === ayahEnd ? ayahStart : (ayahStart + '-' + ayahEnd)) + ')')
          : (stepKind === 'ta_awwuz_tasmiyah'
              ? "Ta'awwuz & Tasmiyah"
              : (stepKind === 'ta_awwuz' ? TEXT_TAAWWUZ.title : (stepKind === 'tasmiyah' ? TEXT_TASMIYAH.title : ('Step ' + (i + 1))))))
      );
      var arabic = String(
        raw.arabic ||
        (stepKind === 'ta_awwuz' ? TEXT_TAAWWUZ.arabic : (stepKind === 'tasmiyah' ? TEXT_TASMIYAH.arabic : ''))
      );
      var transEn = String(raw.translation_en || '');
      var transUr = String(raw.translation_ur || '');
      var guidedSec = estimateGuidedDurationSec(arabic, transEn || stTitle);

      steps.push({
        stepIdx: i,
        stepKind: stepKind,
        repeatMode: repeatMode,
        bismillahMode: bismillahMode,
        surah: surah,
        surahName: meta ? meta.nameEn : (raw.surah_name || ''),
        surahNameAr: meta ? meta.nameAr : (raw.surah_name_ar || ''),
        ayahStart: ayahStart,
        ayahEnd: ayahEnd,
        ayahCount: ayahCount,
        repeat: repeat,
        totalCycles: repeat,
        tracksPerCycle: tracksPerCycle,
        totalTracks: totalTracks,
        firstTrackIdx: cursor,
        lastTrackIdx: cursor + totalTracks - 1,
        localUrls: localUrls,
        isGuidedOnly: isGuidedOnly,
        defaultAudioMode: isGuidedOnly ? settings.guidedMode : 'qari',
        guidedDurationSec: guidedSec,
        title: stTitle,
        arabic: arabic,
        translationEn: transEn,
        translationUr: transUr,
        transliteration: String(raw.transliteration || ''),
        note: String(raw.note || '')
      });
      cursor += totalTracks;
    }

    var totalTracksAll = cursor;
    var sig = steps.map(function (st) {
      return st.stepKind + '|' + st.surah + ':' + st.ayahStart + '-' + st.ayahEnd + '|r' + st.repeat + '|' + st.repeatMode + '|' + st.bismillahMode + '|' + (st.localUrls[0] || '');
    }).join(';');
    var planHash = fnv1a32(slug + '::' + sig);

    function findStepForTrackIdx(idx) {
      var lo = 0;
      var hi = steps.length - 1;
      while (lo <= hi) {
        var mid = (lo + hi) >>> 1;
        var st = steps[mid];
        if (idx < st.firstTrackIdx) hi = mid - 1;
        else if (idx > st.lastTrackIdx) lo = mid + 1;
        else return st;
      }
      return null;
    }

    function getTrackIndexForStepCycle(stepIdx, cycleNumOpt, ayahOffOpt) {
      var sIdx = clampInt(stepIdx, 0, Math.max(0, steps.length - 1), 0);
      var st = steps[sIdx];
      if (!st || st.totalTracks <= 0) return -1;
      var cyc = clampInt(cycleNumOpt || 1, 1, st.totalCycles, 1);

      if (st.surah > 0) {
        if (st.repeatMode === 'per_ayah') {
          var leadBis = (st.bismillahMode === 'once' || st.bismillahMode === 'each_cycle') ? 1 : 0;
          var aOff = clampInt(ayahOffOpt || 0, 0, Math.max(0, st.ayahCount - 1), 0);
          if (cyc === 1 && aOff === 0) return st.firstTrackIdx;
          return st.firstTrackIdx + leadBis + (aOff * st.repeat) + (cyc - 1);
        }
        if (st.bismillahMode === 'each_cycle') {
          return st.firstTrackIdx + (cyc - 1) * (1 + st.ayahCount);
        }
        if (st.bismillahMode === 'once') {
          return cyc === 1 ? st.firstTrackIdx : (st.firstTrackIdx + 1 + (cyc - 1) * st.ayahCount);
        }
        return st.firstTrackIdx + (cyc - 1) * st.ayahCount;
      }
      if (st.stepKind === 'ta_awwuz_tasmiyah') {
        return st.firstTrackIdx + (cyc - 1) * 2;
      }
      return st.firstTrackIdx + (cyc - 1);
    }

    function getTrack(trackIdx) {
      var idx = parseInt(trackIdx, 10);
      if (!Number.isFinite(idx) || idx < 0 || idx >= totalTracksAll) return null;
      var st = findStepForTrackIdx(idx);
      if (!st) return null;

      var offset = idx - st.firstTrackIdx;
      var isStepStart = (idx === st.firstTrackIdx);
      var isStepEnd = (idx === st.lastTrackIdx);

      if (st.surah > 0) {
        var cycleNum = 1;
        var subIdx = 0;
        var totalSubs = st.tracksPerCycle;
        var isBismillah = false;
        var ayah = st.ayahStart;
        var isCycleStart = false;
        var isCycleEnd = false;

        if (st.repeatMode === 'per_ayah') {
          var leadBis = (st.bismillahMode === 'once' || st.bismillahMode === 'each_cycle') ? 1 : 0;
          if (leadBis && offset === 0) {
            isBismillah = true;
            cycleNum = 1;
            subIdx = 0;
            totalSubs = 1;
            ayah = 1;
            isCycleStart = true;
            isCycleEnd = false;
          } else {
            var adj = offset - leadBis;
            var ayahOff = Math.floor(adj / st.repeat);
            var repInAyah = (adj % st.repeat) + 1;
            ayah = st.ayahStart + ayahOff;
            cycleNum = repInAyah;
            subIdx = ayahOff;
            totalSubs = st.ayahCount;
            isCycleStart = (repInAyah === 1);
            isCycleEnd = (repInAyah === st.repeat);
          }
        } else {
          if (st.bismillahMode === 'each_cycle') {
            totalSubs = 1 + st.ayahCount;
            cycleNum = Math.floor(offset / totalSubs) + 1;
            subIdx = offset % totalSubs;
            isBismillah = (subIdx === 0);
            ayah = isBismillah ? 1 : (st.ayahStart + (subIdx - 1));
            isCycleStart = (subIdx === 0);
            isCycleEnd = (subIdx === totalSubs - 1);
          } else if (st.bismillahMode === 'once') {
            if (offset === 0) {
              isBismillah = true;
              cycleNum = 1;
              subIdx = 0;
              totalSubs = 1 + st.ayahCount;
              ayah = 1;
              isCycleStart = true;
              isCycleEnd = false;
            } else {
              var adj2 = offset - 1;
              cycleNum = Math.floor(adj2 / st.ayahCount) + 1;
              var aOff2 = adj2 % st.ayahCount;
              subIdx = (cycleNum === 1) ? (aOff2 + 1) : aOff2;
              totalSubs = (cycleNum === 1) ? (1 + st.ayahCount) : st.ayahCount;
              ayah = st.ayahStart + aOff2;
              isCycleStart = (cycleNum > 1 && aOff2 === 0);
              isCycleEnd = (aOff2 === st.ayahCount - 1);
            }
          } else {
            totalSubs = st.ayahCount;
            cycleNum = Math.floor(offset / st.ayahCount) + 1;
            subIdx = offset % st.ayahCount;
            ayah = st.ayahStart + subIdx;
            isCycleStart = (subIdx === 0);
            isCycleEnd = (subIdx === st.ayahCount - 1);
          }
        }

        var audioSurah = isBismillah ? 1 : st.surah;
        var audioAyah = isBismillah ? 1 : ayah;
        var urls = buildAyahCandidateUrls(audioSurah, audioAyah, reciterId, isBismillah);
        var cachedText = isBismillah ? null : getCachedAyahTextSync(st.surah, ayah);

        return {
          idx: idx,
          stepIdx: st.stepIdx,
          stepKind: st.stepKind,
          repeatMode: st.repeatMode,
          bismillahMode: st.bismillahMode,
          cycleNum: cycleNum,
          totalCycles: st.totalCycles,
          subIdx: subIdx,
          totalSubsInCycle: totalSubs,
          isBismillah: isBismillah,
          isCycleStart: isCycleStart,
          isCycleEnd: isCycleEnd,
          isStepStart: isStepStart,
          isStepEnd: isStepEnd,
          sourceSurah: st.surah,
          surah: audioSurah,
          surahName: st.surahName,
          surahNameAr: st.surahNameAr,
          ayahStart: st.ayahStart,
          ayahEnd: st.ayahEnd,
          ayahCount: st.ayahCount,
          ayah: ayah,
          title: st.title,
          arabic: isBismillah ? TEXT_TASMIYAH.arabic : (cachedText && cachedText.arabic ? cachedText.arabic : st.arabic),
          transliteration: isBismillah ? TEXT_TASMIYAH.transliteration : (cachedText && cachedText.translit ? cachedText.translit : st.transliteration),
          translationEn: isBismillah ? TEXT_TASMIYAH.translationEn : (cachedText && cachedText.transEn ? cachedText.transEn : st.translationEn),
          translationUr: isBismillah ? TEXT_TASMIYAH.translationUr : (cachedText && cachedText.transUr ? cachedText.transUr : st.translationUr),
          note: isBismillah ? '' : st.note,
          urls: urls,
          isGuidedOnly: false,
          guidedDurationSec: st.guidedDurationSec
        };
      }

      if (st.stepKind === 'ta_awwuz_tasmiyah') {
        var cycTT = Math.floor(offset / 2) + 1;
        var subTT = offset % 2;
        var isTa = (subTT === 0);
        return {
          idx: idx,
          stepIdx: st.stepIdx,
          stepKind: st.stepKind,
          repeatMode: 'whole_cycle',
          bismillahMode: 'off',
          cycleNum: cycTT,
          totalCycles: st.totalCycles,
          subIdx: subTT,
          totalSubsInCycle: 2,
          isBismillah: !isTa,
          isCycleStart: isTa,
          isCycleEnd: !isTa,
          isStepStart: isStepStart,
          isStepEnd: isStepEnd,
          sourceSurah: 0,
          surah: isTa ? 0 : 1,
          surahName: '',
          surahNameAr: '',
          ayahStart: 0,
          ayahEnd: 0,
          ayahCount: 0,
          ayah: isTa ? 0 : 1,
          title: isTa ? TEXT_TAAWWUZ.title : TEXT_TASMIYAH.title,
          arabic: isTa ? TEXT_TAAWWUZ.arabic : TEXT_TASMIYAH.arabic,
          transliteration: isTa ? TEXT_TAAWWUZ.transliteration : TEXT_TASMIYAH.transliteration,
          translationEn: isTa ? TEXT_TAAWWUZ.translationEn : TEXT_TASMIYAH.translationEn,
          translationUr: isTa ? TEXT_TAAWWUZ.translationUr : TEXT_TASMIYAH.translationUr,
          note: st.note || '',
          urls: isTa ? [LOCAL_AUDIO.taawwuz] : buildAyahCandidateUrls(1, 1, reciterId, true),
          isGuidedOnly: false,
          guidedDurationSec: 4.5
        };
      }

      if (st.stepKind === 'ta_awwuz' || st.stepKind === 'tasmiyah') {
        var isTaa = (st.stepKind === 'ta_awwuz');
        var specialUrls = isTaa
          ? [LOCAL_AUDIO.taawwuz]
          : buildAyahCandidateUrls(1, 1, reciterId, true);
        return {
          idx: idx,
          stepIdx: st.stepIdx,
          stepKind: st.stepKind,
          repeatMode: 'whole_cycle',
          bismillahMode: 'off',
          cycleNum: offset + 1,
          totalCycles: st.totalCycles,
          subIdx: 0,
          totalSubsInCycle: 1,
          isBismillah: !isTaa,
          isCycleStart: true,
          isCycleEnd: true,
          isStepStart: isStepStart,
          isStepEnd: isStepEnd,
          sourceSurah: 0,
          surah: isTaa ? 0 : 1,
          surahName: '',
          surahNameAr: '',
          ayahStart: 0,
          ayahEnd: 0,
          ayahCount: 0,
          ayah: isTaa ? 0 : 1,
          title: st.title,
          arabic: st.arabic || (isTaa ? TEXT_TAAWWUZ.arabic : TEXT_TASMIYAH.arabic),
          transliteration: st.transliteration || (isTaa ? TEXT_TAAWWUZ.transliteration : TEXT_TASMIYAH.transliteration),
          translationEn: st.translationEn || (isTaa ? TEXT_TAAWWUZ.translationEn : TEXT_TASMIYAH.translationEn),
          translationUr: st.translationUr || (isTaa ? TEXT_TAAWWUZ.translationUr : TEXT_TASMIYAH.translationUr),
          note: st.note || '',
          urls: specialUrls,
          isGuidedOnly: false,
          guidedDurationSec: 4.5
        };
      }

      return {
        idx: idx,
        stepIdx: st.stepIdx,
        stepKind: st.stepKind,
        repeatMode: 'whole_cycle',
        bismillahMode: 'off',
        cycleNum: offset + 1,
        totalCycles: st.totalCycles,
        subIdx: 0,
        totalSubsInCycle: 1,
        isBismillah: false,
        isCycleStart: true,
        isCycleEnd: true,
        isStepStart: isStepStart,
        isStepEnd: isStepEnd,
        sourceSurah: 0,
        surah: 0,
        surahName: '',
        surahNameAr: '',
        ayahStart: 0,
        ayahEnd: 0,
        ayahCount: 0,
        ayah: 0,
        title: st.title,
        arabic: st.arabic,
        transliteration: st.transliteration || '',
        translationEn: st.translationEn,
        translationUr: st.translationUr,
        note: st.note || '',
        urls: st.localUrls.slice(),
        isGuidedOnly: st.isGuidedOnly,
        guidedDurationSec: st.guidedDurationSec
      };
    }

    return {
      slug: slug,
      title: title,
      titleUr: titleUr,
      reciterId: reciterId,
      planHash: planHash,
      steps: steps,
      totalSteps: steps.length,
      totalTracks: totalTracksAll,
      getTrack: getTrack,
      getTrackIndexForStepCycle: getTrackIndexForStepCycle
    };
  }

  function getCheckpointInfo(slug, litanyOpt) {
    var cp = getCheckpoint(slug);
    if (!cp || typeof cp !== 'object') return null;
    var lit = litanyOpt || getLitanyBySlug(slug);
    if (!lit || !Array.isArray(lit.verses) || !lit.verses.length) return null;
    var plan = compilePlan(lit, cp.reciterId || getActiveReciterId());
    if (cp.planHash && cp.planHash !== plan.planHash) return null;
    var stepIdx = Math.max(0, Number(cp.stepIdx) || 0);
    var stepObj = lit.verses[stepIdx];
    var totalCycles = Number(cp.totalCycles || (stepObj && stepObj.repeat) || 1);
    return {
      step: stepIdx + 1,
      cycle: Math.max(1, Number(cp.cycleNum) || 1),
      totalCycles: Math.max(1, totalCycles),
      raw: cp
    };
  }

  /* ==========================================================================
     WEB AUDIO GENTLE CHIME SYNTHESIZER
     ========================================================================== */
  var chimeCtx = null;

  function getChimeContext() {
    if (!isBrowser()) return null;
    var Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    if (!chimeCtx) {
      try { chimeCtx = new Ctx(); } catch (_) { return null; }
    }
    if (chimeCtx && chimeCtx.state === 'suspended') {
      try { chimeCtx.resume().catch(function () {}); } catch (_) {}
    }
    return chimeCtx;
  }

  function playChime(kind) {
    if (!settings.chimeEnabled && kind !== 'complete') return;
    var ctx = getChimeContext();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      function scheduleTone(freq, offset, dur, peak) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(peak, now + offset + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      }
      if (kind === 'complete') {
        scheduleTone(523.25, 0, 0.36, 0.12);
        scheduleTone(783.99, 0.18, 0.48, 0.11);
      } else if (kind === 'step') {
        scheduleTone(528, 0, 0.20, 0.09);
      } else {
        scheduleTone(440, 0, 0.20, 0.085);
      }
    } catch (_) {}
  }

  /* ==========================================================================
     WHOLE-CYCLE RECITATION THEATER RUNTIME
     ========================================================================== */
  var sessionToken = 0;
  var theaterAudioEl = null;

  var runtime = {
    active: false,
    status: 'idle', // 'idle' | 'loading' | 'playing' | 'paused' | 'gap' | 'guided' | 'completed'
    litany: null,
    plan: null,
    trackIdx: 0,
    currentTrack: null,
    reciterId: DEFAULT_RECITER,
    stepAudioModes: {}, // stepIdx -> 'qari' | 'timed_chime' | 'manual_tap'
    theaterOpen: false,
    theaterHistPushed: false,
    minimized: false,
    queueDrawerOpen: false,
    reciterDrawerOpen: false,
    drawerHistPushed: false,
    jumpInputOpen: false,
    errorMsg: '',
    gapTimer: null,
    gapPendingNextIdx: -1,
    guidedTimer: null,
    guidedTickInterval: null,
    guidedTotalMs: 0,
    guidedRemainingMs: 0,
    guidedStartedAt: 0,
    audioCleanup: null,
    needsReloadTrack: false
  };

  function getTheaterAudio() {
    if (!isBrowser()) return null;
    if (!theaterAudioEl) {
      theaterAudioEl = document.getElementById('ae-wz-audio');
      if (!theaterAudioEl) {
        theaterAudioEl = document.createElement('audio');
        theaterAudioEl.id = 'ae-wz-audio';
        theaterAudioEl.preload = 'none';
        theaterAudioEl.setAttribute('playsinline', '');
        theaterAudioEl.setAttribute('webkit-playsinline', '');
        theaterAudioEl.style.display = 'none';
        if (document.body) document.body.appendChild(theaterAudioEl);
      }
    }
    return theaterAudioEl;
  }

  function clearAudioListeners() {
    if (typeof runtime.audioCleanup === 'function') {
      var fn = runtime.audioCleanup;
      runtime.audioCleanup = null;
      try { fn(); } catch (_) {}
    }
  }

  function clearRuntimeTimers() {
    if (runtime.gapTimer) { clearTimeout(runtime.gapTimer); runtime.gapTimer = null; }
    if (runtime.guidedTimer) { clearTimeout(runtime.guidedTimer); runtime.guidedTimer = null; }
    if (runtime.guidedTickInterval) { clearInterval(runtime.guidedTickInterval); runtime.guidedTickInterval = null; }
  }

  function broadcastAudioChange(playingNow) {
    if (!isBrowser()) return;
    suppressingAEStop = true;
    try {
      document.dispatchEvent(new CustomEvent('ae:audio-change', {
        detail: { playing: Boolean(playingNow), source: 'wazifa_studio' }
      }));
    } catch (_) {
    } finally {
      suppressingAEStop = false;
    }
  }

  function suspendChimeCtx() {
    try {
      if (chimeCtx && chimeCtx.state === 'running' && typeof chimeCtx.suspend === 'function') {
        chimeCtx.suspend().catch(function () {});
      }
    } catch (_) {}
  }

  function stopHostAEAudio() {
    suppressingAEStop = true;
    try {
      if (global.AE && typeof global.AE.stopAudio === 'function') {
        global.AE.stopAudio();
      }
    } catch (_) {
    } finally {
      suppressingAEStop = false;
    }
  }

  function applyPlaybackSpeed(el) {
    if (!el) return;
    try {
      el.playbackRate = settings.speed || 1;
      if ('preservesPitch' in el) el.preservesPitch = true;
      else if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = true;
    } catch (_) {}
  }

  function getStepEffectiveMode(step) {
    if (!step) return 'qari';
    var override = runtime.stepAudioModes[step.stepIdx];
    if (step.isGuidedOnly) {
      return (override === 'manual_tap' || override === 'timed_chime') ? override : settings.guidedMode;
    }
    if (override === 'timed_chime' || override === 'manual_tap' || override === 'qari') {
      return override;
    }
    return step.defaultAudioMode || 'qari';
  }

  function buildTrackSubLabel(tr) {
    if (!tr) return '';
    var ur = isUr();
    if (tr.sourceSurah > 0) {
      var sName = ur && tr.surahNameAr
        ? ('سورۃ ' + tr.surahNameAr)
        : (tr.surahName ? ('Surah ' + tr.surahName) : ('Surah ' + tr.sourceSurah));
      if (tr.isBismillah) return sName + ' · ' + t('Bismillah', 'بسم اللہ');
      var relAyah = (tr.ayah - tr.ayahStart) + 1;
      if (tr.ayahStart === 1) {
        return ur
          ? (sName + ' · آیت ' + tr.ayah + ' از ' + tr.ayahEnd)
          : (sName + ' · Ayah ' + tr.ayah + ' of ' + tr.ayahEnd);
      }
      return ur
        ? (sName + ' (' + tr.sourceSurah + ':' + tr.ayah + ') · ' + relAyah + ' از ' + tr.ayahCount)
        : (sName + ' (' + tr.sourceSurah + ':' + tr.ayah + ') · ' + relAyah + ' of ' + tr.ayahCount);
    }
    if (tr.stepKind === 'ta_awwuz_tasmiyah') {
      return tr.subIdx === 0
        ? t("Ta'awwuz (1 of 2)", 'تعوذ (1 از 2)')
        : t('Tasmiyah · Bismillah (2 of 2)', 'تسمیہ · بسم اللہ (2 از 2)');
    }
    return stripRepeatSuffix(tr.title) || t('Step ' + (tr.stepIdx + 1), 'مرحلہ ' + (tr.stepIdx + 1));
  }

  function prefetchSurahTextsAround(plan, stepIdx) {
    if (!plan || !plan.steps) return;
    var targets = [stepIdx, stepIdx + 1];
    for (var i = 0; i < targets.length; i++) {
      var st = plan.steps[targets[i]];
      if (st && st.surah > 0 && !(global.SURAH_DATA && global.SURAH_DATA[st.surah])) {
        (function (surahNum) {
          loadLocalSurahData(surahNum).then(function (sd) {
            if (sd && runtime.active && runtime.plan === plan && runtime.currentTrack && runtime.currentTrack.sourceSurah === surahNum) {
              runtime.currentTrack = plan.getTrack(runtime.trackIdx);
              renderTheaterDynamic();
            }
          });
        })(st.surah);
      }
    }
  }

  function playUrlChain(audioEl, urls, myToken, onPlaying, onEnded, onAllFailed) {
    clearAudioListeners();
    var idx = 0;
    function isStale() { return myToken !== sessionToken; }

    function tryNext(lastErr) {
      if (isStale()) return;
      if (idx >= urls.length) {
        clearAudioListeners();
        onAllFailed(lastErr || new Error('ALL_FAILED'), false);
        return;
      }
      var url = urls[idx++];
      var isRemote = /^https?:\/\//i.test(url);
      var isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

      var settled = false;
      var loadTimer = setTimeout(function () {
        if (!settled && !isStale()) {
          settled = true;
          clearAudioListeners();
          tryNext(new Error('TIMEOUT'));
        }
      }, isOffline ? 3500 : (isRemote ? 8500 : 5000));

      function handlePlaying() {
        if (settled || isStale()) return;
        if (loadTimer) { clearTimeout(loadTimer); loadTimer = null; }
        applyPlaybackSpeed(audioEl);
        onPlaying(url);
      }
      function handleEnded() {
        if (settled || isStale()) return;
        settled = true;
        clearAudioListeners();
        onEnded(url);
      }
      function handleError() {
        if (settled || isStale()) return;
        settled = true;
        clearAudioListeners();
        tryNext(new Error('MEDIA_ERROR'));
      }

      runtime.audioCleanup = function () {
        if (loadTimer) { clearTimeout(loadTimer); loadTimer = null; }
        audioEl.removeEventListener('playing', handlePlaying);
        audioEl.removeEventListener('ended', handleEnded);
        audioEl.removeEventListener('error', handleError);
      };

      audioEl.addEventListener('playing', handlePlaying);
      audioEl.addEventListener('ended', handleEnded);
      audioEl.addEventListener('error', handleError);

      try {
        audioEl.pause();
        audioEl.src = url;
        applyPlaybackSpeed(audioEl);
        var pr = audioEl.play();
        if (pr && typeof pr.catch === 'function') {
          pr.catch(function (err) {
            if (settled || isStale()) return;
            settled = true;
            clearAudioListeners();
            if (err && err.name === 'NotAllowedError') {
              onAllFailed(err, true);
            } else {
              tryNext(err);
            }
          });
        }
      } catch (err) {
        if (!settled) {
          settled = true;
          clearAudioListeners();
          tryNext(err);
        }
      }
    }

    tryNext(null);
  }

  function executeTrack(trackIdx, myToken) {
    if (myToken !== sessionToken || !runtime.plan) return;
    var plan = runtime.plan;
    if (trackIdx >= plan.totalTracks) {
      handleWazifaCompleted(myToken);
      return;
    }
    if (trackIdx < 0) trackIdx = 0;

    clearRuntimeTimers();
    clearAudioListeners();

    var track = plan.getTrack(trackIdx);
    if (!track) return;

    var prevStepIdx = runtime.currentTrack ? runtime.currentTrack.stepIdx : -1;
    runtime.trackIdx = trackIdx;
    runtime.currentTrack = track;
    runtime.gapPendingNextIdx = -1;
    runtime.needsReloadTrack = false;
    runtime.errorMsg = '';

    if (prevStepIdx >= 0 && track.stepIdx !== prevStepIdx && track.isStepStart) {
      playChime('step');
      haptic('milestone');
    }

    prefetchSurahTextsAround(plan, track.stepIdx);

    var step = plan.steps[track.stepIdx];
    var effMode = getStepEffectiveMode(step);

    if (track.isGuidedOnly || effMode === 'timed_chime' || effMode === 'manual_tap' || !track.urls.length) {
      startGuidedExecution(track, effMode === 'manual_tap' ? 'manual_tap' : 'timed_chime', myToken);
      return;
    }

    runtime.status = 'loading';
    renderTheaterDynamic();
    renderMiniBar();

    var el = getTheaterAudio();
    if (!el) {
      startGuidedExecution(track, settings.guidedMode, myToken);
      return;
    }

    playUrlChain(
      el,
      track.urls,
      myToken,
      function () {
        if (myToken !== sessionToken) return;
        runtime.status = 'playing';
        runtime.errorMsg = '';
        broadcastAudioChange(true);
        renderTheaterDynamic();
        renderMiniBar();
      },
      function () {
        if (myToken !== sessionToken) return;
        handleTrackFinished(track, myToken);
      },
      function (_err, isNotAllowed) {
        if (myToken !== sessionToken) return;
        if (isNotAllowed) {
          runtime.status = 'paused';
          runtime.errorMsg = t('Tap Play to resume audio playback.', 'آڈیو چلانے کے لیے پلے پر ٹیپ کریں۔');
          renderTheaterDynamic();
          renderMiniBar();
          return;
        }
        runtime.errorMsg = t('Qari audio unavailable - continuing with chime.', 'آڈیو دستیاب نہیں، گھنٹی کے ساتھ جاری ہے۔');
        startGuidedExecution(track, settings.guidedMode, myToken);
      }
    );
  }

  function startGuidedExecution(track, mode, myToken, resumeRemainingMsOpt) {
    if (myToken !== sessionToken) return;
    var el = getTheaterAudio();
    if (el) {
      clearAudioListeners();
      try { el.pause(); } catch (_) {}
    }

    runtime.status = 'guided';
    if (resumeRemainingMsOpt === undefined) {
      playChime('guided');
    }

    var baseMs = Math.round(((track.guidedDurationSec || 6) * 1000) / (settings.speed || 1));
    runtime.guidedTotalMs = Math.max(2500, baseMs);
    runtime.guidedRemainingMs = (typeof resumeRemainingMsOpt === 'number' && resumeRemainingMsOpt > 250)
      ? resumeRemainingMsOpt
      : runtime.guidedTotalMs;
    runtime.guidedStartedAt = Date.now();

    if (mode === 'timed_chime') {
      var endAt = Date.now() + runtime.guidedRemainingMs;
      runtime.guidedTickInterval = setInterval(function () {
        if (myToken !== sessionToken || runtime.status !== 'guided') {
          clearInterval(runtime.guidedTickInterval);
          runtime.guidedTickInterval = null;
          return;
        }
        runtime.guidedRemainingMs = Math.max(0, endAt - Date.now());
        if ((typeof document !== 'undefined' && document.hidden) || !runtime.theaterOpen) return;
        updateGuidedCountdownDOM();
      }, 120);

      runtime.guidedTimer = setTimeout(function () {
        if (myToken !== sessionToken || runtime.status !== 'guided') return;
        clearRuntimeTimers();
        runtime.guidedRemainingMs = 0;
        handleTrackFinished(track, myToken);
      }, runtime.guidedRemainingMs);
    } else {
      runtime.guidedRemainingMs = 0;
    }

    renderTheaterDynamic();
    renderMiniBar();
  }

  function handleTrackFinished(track, myToken) {
    if (myToken !== sessionToken || !runtime.plan) return;
    var plan = runtime.plan;
    var nextIdx = track.idx + 1;

    if (track.isCycleEnd && nextIdx < plan.totalTracks) {
      saveCheckpointForTrack(plan, nextIdx);
    }

    if (nextIdx >= plan.totalTracks) {
      handleWazifaCompleted(myToken);
      return;
    }

    var shouldGap = (track.isCycleEnd || track.isStepEnd) && settings.gapMs > 0;
    if (shouldGap) {
      runtime.status = 'gap';
      runtime.gapPendingNextIdx = nextIdx;
      renderTheaterDynamic();
      renderMiniBar();
      runtime.gapTimer = setTimeout(function () {
        if (myToken !== sessionToken) return;
        runtime.gapTimer = null;
        runtime.gapPendingNextIdx = -1;
        executeTrack(nextIdx, myToken);
      }, settings.gapMs);
    } else {
      executeTrack(nextIdx, myToken);
    }
  }

  function handleWazifaCompleted(myToken) {
    if (myToken !== sessionToken || !runtime.plan) return;
    clearRuntimeTimers();
    clearAudioListeners();
    runtime.gapPendingNextIdx = -1;
    var el = getTheaterAudio();
    if (el) {
      try { el.pause(); } catch (_) {}
    }

    var plan = runtime.plan;
    runtime.status = 'completed';
    broadcastAudioChange(false);
    clearCheckpoint(plan.slug);
    playChime('complete');
    setTimeout(suspendChimeCtx, 1200);
    markLitanyCompleted(plan.slug, plan.title);
    renderTheaterDynamic();
    renderMiniBar();
  }

  function playWazifa(litanyOrSlug, optsInput) {
    if (!wsVis('studio_theater')) {
      toast(t('Recitation Theater is currently unavailable.', 'تلاوت تھیٹر اس وقت دستیاب نہیں ہے۔'));
      return null;
    }
    var opts = (optsInput && typeof optsInput === 'object') ? optsInput : {};
    var litany = (typeof litanyOrSlug === 'string') ? getLitanyBySlug(litanyOrSlug) : litanyOrSlug;
    if (!litany || typeof litany !== 'object' || !Array.isArray(litany.verses) || !litany.verses.length) {
      toast(t('This Wazifa has no steps to play.', 'اس وظیفے میں چلانے کے لیے کوئی مرحلہ موجود نہیں۔'));
      return null;
    }

    stopHostAEAudio();
    var myToken = ++sessionToken;
    clearRuntimeTimers();
    clearAudioListeners();

    var reciterId = String(opts.reciterId || getActiveReciterId() || DEFAULT_RECITER);
    var plan = compilePlan(litany, reciterId);
    if (!plan || plan.totalTracks <= 0) return null;

    var startTrackIdx = 0;
    if (typeof opts.startStepIdx === 'number') {
      var idx = plan.getTrackIndexForStepCycle(opts.startStepIdx, opts.startCycleNum || 1);
      if (idx >= 0) startTrackIdx = idx;
    } else if (opts.resumeFromCheckpoint === true) {
      var cp = getCheckpoint(plan.slug);
      if (cp && cp.planHash === plan.planHash && cp.trackIdx >= 0 && cp.trackIdx < plan.totalTracks) {
        startTrackIdx = cp.trackIdx;
      }
    }

    runtime.active = true;
    runtime.litany = litany;
    runtime.plan = plan;
    runtime.reciterId = reciterId;
    runtime.trackIdx = startTrackIdx;
    runtime.currentTrack = plan.getTrack(startTrackIdx);
    runtime.stepAudioModes = {};
    runtime.errorMsg = '';
    if (runtime.queueDrawerOpen || runtime.reciterDrawerOpen || runtime.drawerHistPushed) {
      closeTheaterDrawers({ silentHistory: true });
    }
    runtime.jumpInputOpen = false;
    runtime.gapPendingNextIdx = -1;

    if (isBrowser() && opts.openTheater !== false) {
      openTheater();
    }

    executeTrack(startTrackIdx, myToken);
    return plan;
  }

  function pausePlayback() {
    if (!runtime.active || !runtime.plan) return;
    if (runtime.status === 'paused' || runtime.status === 'completed' || runtime.status === 'idle') return;

    var wasLoading = runtime.status === 'loading';
    var wasGap = runtime.status === 'gap';
    var wasGuided = runtime.status === 'guided';
    if (wasGuided && runtime.guidedTimer) {
      var elapsed = Date.now() - runtime.guidedStartedAt;
      runtime.guidedRemainingMs = Math.max(500, runtime.guidedRemainingMs - elapsed);
    }

    ++sessionToken;
    clearRuntimeTimers();
    clearAudioListeners();
    var el = getTheaterAudio();
    if (!wasGap && !wasGuided && el) {
      try { el.pause(); } catch (_) {}
    }
    if (wasLoading) {
      runtime.needsReloadTrack = true;
    }

    runtime.status = 'paused';
    broadcastAudioChange(false);
    suspendChimeCtx();
    var saveIdx = (wasGap && runtime.gapPendingNextIdx >= 0) ? runtime.gapPendingNextIdx : runtime.trackIdx;
    saveCheckpointForTrack(runtime.plan, saveIdx);
    renderTheaterDynamic();
    renderMiniBar();
    renderStudio();
  }

  function resumePlayback() {
    if (!runtime.active || !runtime.plan) return;
    if (runtime.status === 'completed') {
      jumpToStep(0, 1);
      return;
    }
    if (runtime.status !== 'paused') return;

    stopHostAEAudio();

    if (runtime.gapPendingNextIdx >= 0) {
      var nextIdx = runtime.gapPendingNextIdx;
      runtime.gapPendingNextIdx = -1;
      executeTrack(nextIdx, ++sessionToken);
      return;
    }

    var tr = runtime.currentTrack;
    if (!tr) return;
    var step = runtime.plan.steps[tr.stepIdx];
    var effMode = getStepEffectiveMode(step);

    if (tr.isGuidedOnly || effMode === 'timed_chime' || effMode === 'manual_tap') {
      startGuidedExecution(tr, effMode === 'manual_tap' ? 'manual_tap' : 'timed_chime', ++sessionToken, runtime.guidedRemainingMs || undefined);
      return;
    }

    var el = getTheaterAudio();
    if (!runtime.needsReloadTrack && el && el.src && el.readyState >= 1) {
      try {
        var myToken = ++sessionToken;
        clearAudioListeners();
        var settled = false;
        var handleResumedPlaying = function () {
          if (settled || myToken !== sessionToken) return;
          applyPlaybackSpeed(el);
          runtime.status = 'playing';
          runtime.errorMsg = '';
          broadcastAudioChange(true);
          renderTheaterDynamic();
          renderMiniBar();
        };
        var handleResumedEnded = function () {
          if (settled || myToken !== sessionToken) return;
          settled = true;
          clearAudioListeners();
          handleTrackFinished(tr, myToken);
        };
        var handleResumedError = function () {
          if (settled || myToken !== sessionToken) return;
          settled = true;
          clearAudioListeners();
          executeTrack(runtime.trackIdx, myToken);
        };
        runtime.audioCleanup = function () {
          el.removeEventListener('playing', handleResumedPlaying);
          el.removeEventListener('ended', handleResumedEnded);
          el.removeEventListener('error', handleResumedError);
        };
        el.addEventListener('playing', handleResumedPlaying);
        el.addEventListener('ended', handleResumedEnded);
        el.addEventListener('error', handleResumedError);

        applyPlaybackSpeed(el);
        var pr = el.play();
        runtime.status = 'playing';
        broadcastAudioChange(true);
        renderTheaterDynamic();
        renderMiniBar();
        if (pr && typeof pr.catch === 'function') {
          pr.catch(function (err) {
            if (settled || myToken !== sessionToken) return;
            settled = true;
            clearAudioListeners();
            if (err && err.name === 'NotAllowedError') {
              runtime.status = 'paused';
              runtime.errorMsg = t('Tap Play to resume audio playback.', 'آڈیو چلانے کے لیے پلے پر ٹیپ کریں۔');
              broadcastAudioChange(false);
              renderTheaterDynamic();
              renderMiniBar();
            } else {
              executeTrack(runtime.trackIdx, ++sessionToken);
            }
          });
        }
        return;
      } catch (_) {}
    }
    executeTrack(runtime.trackIdx, ++sessionToken);
  }

  function togglePlayPause() {
    if (!runtime.active) return;
    if (runtime.status === 'playing' || runtime.status === 'loading' || runtime.status === 'gap' || runtime.status === 'guided') {
      pausePlayback();
    } else {
      resumePlayback();
    }
  }

  function completeGuidedCycle() {
    if (!runtime.active || !runtime.plan || !runtime.currentTrack) return;
    var tr = runtime.currentTrack;
    var myToken = sessionToken;
    clearRuntimeTimers();
    haptic(tr.isStepEnd ? 'milestone' : 'light');
    handleTrackFinished(tr, myToken);
  }

  function stopPlayback() {
    var wasActive = runtime.active;
    var plan = runtime.plan;
    if (wasActive && plan && runtime.status !== 'completed') {
      var saveIdx = runtime.gapPendingNextIdx >= 0 ? runtime.gapPendingNextIdx : runtime.trackIdx;
      saveCheckpointForTrack(plan, saveIdx);
    }
    ++sessionToken;
    clearRuntimeTimers();
    clearAudioListeners();
    var el = getTheaterAudio();
    if (el) {
      try { el.pause(); el.currentTime = 0; } catch (_) {}
    }

    var popSteps = (runtime.drawerHistPushed ? 1 : 0) + (runtime.theaterHistPushed ? 1 : 0);
    runtime.active = false;
    runtime.status = 'idle';
    broadcastAudioChange(false);
    suspendChimeCtx();
    runtime.theaterOpen = false;
    runtime.theaterHistPushed = false;
    runtime.minimized = false;
    runtime.queueDrawerOpen = false;
    runtime.reciterDrawerOpen = false;
    runtime.drawerHistPushed = false;
    runtime.jumpInputOpen = false;
    runtime.gapPendingNextIdx = -1;
    runtime.errorMsg = '';

    var modal = document.getElementById('ae-wz-theater');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    if (document.body) document.body.classList.remove('aewz-has-minibar');
    if (runtime.theaterOpener && document.contains(runtime.theaterOpener) && typeof runtime.theaterOpener.focus === 'function') {
      try { runtime.theaterOpener.focus(); } catch (_) {}
    }
    runtime.theaterOpener = null;
    if (global.AE && typeof global.AE.unlockBodyScroll === 'function') {
      global.AE.unlockBodyScroll('wz-theater');
    }
    var hostOvStop = document.getElementById('ae-sheet-overlay');
    if (hostOvStop) hostOvStop.classList.remove('aewz-above-theater');
    renderDrawers();
    var mini = document.getElementById('ae-wz-minibar');
    if (mini) mini.classList.remove('open');
    if (popSteps > 0 && global.AE && typeof global.AE.popHistoryStep === 'function') {
      global.AE.popHistoryStep(popSteps);
    }
    renderStudio();
  }

  function isPlaying() {
    return Boolean(runtime.active && (
      runtime.status === 'playing' ||
      runtime.status === 'loading' ||
      runtime.status === 'gap' ||
      runtime.status === 'guided'
    ));
  }

  function jumpToStep(stepIdx, cycleNumOpt, ayahOffOpt) {
    if (!runtime.active || !runtime.plan) return;
    var targetIdx = runtime.plan.getTrackIndexForStepCycle(stepIdx, cycleNumOpt || 1, ayahOffOpt);
    if (targetIdx < 0) return;
    runtime.jumpInputOpen = false;
    closeTheaterDrawers();
    saveCheckpointForTrack(runtime.plan, targetIdx);
    executeTrack(targetIdx, ++sessionToken);
  }

  function prevCycle() {
    if (!runtime.active || !runtime.plan || !runtime.currentTrack) return;
    var tr = runtime.currentTrack;
    var isPerAyah = tr.repeatMode === 'per_ayah' && tr.sourceSurah > 0;
    if (isPerAyah) {
      if (!tr.isBismillah && tr.cycleNum > 1) {
        jumpToStep(tr.stepIdx, tr.cycleNum - 1, tr.subIdx);
      } else if (!tr.isBismillah && tr.subIdx > 0) {
        jumpToStep(tr.stepIdx, tr.totalCycles, tr.subIdx - 1);
      } else if (tr.stepIdx > 0) {
        var prevStPA = runtime.plan.steps[tr.stepIdx - 1];
        var prevAOff = (prevStPA && prevStPA.repeatMode === 'per_ayah' && prevStPA.ayahCount > 0) ? (prevStPA.ayahCount - 1) : 0;
        jumpToStep(tr.stepIdx - 1, prevStPA ? prevStPA.totalCycles : 1, prevAOff);
      } else {
        jumpToStep(0, 1, 0);
      }
      return;
    }
    if (tr.cycleNum > 1) {
      jumpToStep(tr.stepIdx, tr.cycleNum - 1);
    } else if (tr.stepIdx > 0) {
      var prevSt = runtime.plan.steps[tr.stepIdx - 1];
      var prevOff = (prevSt && prevSt.repeatMode === 'per_ayah' && prevSt.ayahCount > 0) ? (prevSt.ayahCount - 1) : 0;
      jumpToStep(tr.stepIdx - 1, prevSt ? prevSt.totalCycles : 1, prevOff);
    } else {
      jumpToStep(0, 1, 0);
    }
  }

  function nextCycle() {
    if (!runtime.active || !runtime.plan || !runtime.currentTrack) return;
    var tr = runtime.currentTrack;
    var isPerAyah = tr.repeatMode === 'per_ayah' && tr.sourceSurah > 0;
    if (isPerAyah) {
      if (tr.isBismillah && tr.idx + 1 < runtime.plan.totalTracks) {
        runtime.jumpInputOpen = false;
        closeTheaterDrawers();
        saveCheckpointForTrack(runtime.plan, tr.idx + 1);
        executeTrack(tr.idx + 1, ++sessionToken);
      } else if (tr.cycleNum < tr.totalCycles) {
        jumpToStep(tr.stepIdx, tr.cycleNum + 1, tr.subIdx);
      } else if (tr.subIdx + 1 < tr.totalSubsInCycle) {
        jumpToStep(tr.stepIdx, 1, tr.subIdx + 1);
      } else if (tr.stepIdx + 1 < runtime.plan.totalSteps) {
        jumpToStep(tr.stepIdx + 1, 1, 0);
      } else {
        handleWazifaCompleted(sessionToken);
      }
      return;
    }
    if (tr.cycleNum < tr.totalCycles) {
      jumpToStep(tr.stepIdx, tr.cycleNum + 1);
    } else if (tr.stepIdx + 1 < runtime.plan.totalSteps) {
      jumpToStep(tr.stepIdx + 1, 1, 0);
    } else {
      handleWazifaCompleted(sessionToken);
    }
  }

  function setTheaterReciter(recId) {
    if (!recId || !runtime.active || !runtime.litany || !runtime.plan) return;
    var curIdx = runtime.trackIdx;
    var wasPlaying = isPlaying();
    runtime.reciterId = recId;
    runtime.plan = compilePlan(runtime.litany, recId);
    runtime.currentTrack = runtime.plan.getTrack(curIdx);
    closeTheaterDrawers();
    if (global.AE && global.AE.state && global.AE.state.quran) {
      global.AE.state.quran.reciter = recId;
      global.AE.state.quran.reciterName = getReciterDisplayName(recId);
      if (typeof global.AE.save === 'function') global.AE.save();
    }
    if (wasPlaying) {
      executeTrack(curIdx, ++sessionToken);
    } else {
      runtime.needsReloadTrack = true;
      renderTheaterDynamic();
      renderMiniBar();
    }
    toast(t('Reciter: ' + getReciterDisplayName(recId), 'قاری: ' + getReciterDisplayName(recId)));
  }

  function setStepAudioMode(stepIdx, mode) {
    if (!runtime.active || !runtime.plan) return;
    if (mode !== 'qari' && mode !== 'timed_chime' && mode !== 'manual_tap') return;
    runtime.stepAudioModes[stepIdx] = mode;
    if (mode === 'timed_chime' || mode === 'manual_tap') {
      settings.guidedMode = mode;
      saveSettings();
    }
    renderDrawers();
    if (runtime.currentTrack && runtime.currentTrack.stepIdx === stepIdx) {
      executeTrack(runtime.trackIdx, ++sessionToken);
    }
  }

  /* ==========================================================================
     THEATER & MINI-BAR DOM (#ae-wz-theater & #ae-wz-minibar)
     ========================================================================== */
  function ensureTheaterDOM() {
    if (!isBrowser()) return null;
    var modal = document.getElementById('ae-wz-theater');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ae-wz-theater';
      modal.className = 'aewz-theater';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Wazifa Recitation Theater');
      modal.setAttribute('aria-hidden', 'true');
      modal.innerHTML =
        '<div class="aewz-th-shell" role="document">' +
          '<div class="aewz-th-topbar">' +
            '<div class="aewz-th-title-col">' +
              '<h2 class="aewz-th-title" id="aewz-th-title">Wazifa Theater</h2>' +
              '<div class="aewz-th-step-badge" id="aewz-th-step-badge">Step 1 of 1</div>' +
            '</div>' +
            '<div class="aewz-th-top-actions">' +
              '<button type="button" class="aewz-th-icon-btn" data-aewz-th="minimize" aria-label="Minimize theater">' + mIcon('keyboard_arrow_down') + '</button>' +
              '<button type="button" class="aewz-th-icon-btn" data-aewz-th="close-stop" aria-label="Stop and close">' + mIcon('close') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="aewz-th-ribbon" id="aewz-th-ribbon" aria-label="Wazifa Steps"></div>' +
          '<div class="aewz-th-body" id="aewz-th-body">' +
            '<div class="aewz-th-ring-wrap" aria-live="polite" aria-atomic="true">' +
              '<svg class="aewz-th-ring-svg" viewBox="0 0 214 214" aria-hidden="true">' +
                '<circle class="aewz-th-ring-track-outer" cx="107" cy="107" r="98"></circle>' +
                '<circle class="aewz-th-ring-fill-outer" id="aewz-ring-outer" cx="107" cy="107" r="98" stroke-dasharray="615.75" stroke-dashoffset="615.75"></circle>' +
                '<circle class="aewz-th-ring-track-inner" cx="107" cy="107" r="84"></circle>' +
                '<circle class="aewz-th-ring-fill-inner" id="aewz-ring-inner" cx="107" cy="107" r="84" stroke-dasharray="527.79" stroke-dashoffset="527.79"></circle>' +
              '</svg>' +
              '<div class="aewz-th-ring-center">' +
                '<button type="button" class="aewz-th-cycle-btn" id="aewz-th-cycle-btn" dir="ltr" data-aewz-th="toggle-jump" title="Tap to jump to cycle">' +
                  '<span id="aewz-th-cycle-cur">1</span><span class="aewz-th-cycle-den" id="aewz-th-cycle-tot"> / 1</span>' +
                '</button>' +
                '<div class="aewz-th-mode-pill" id="aewz-th-mode-pill">Full Recitation</div>' +
                '<div class="aewz-th-sub-label" id="aewz-th-sub-label">Preparing...</div>' +
              '</div>' +
            '</div>' +
            '<div class="aewz-th-jump-bar" id="aewz-th-jump-bar">' +
              '<label for="aewz-jump-input" class="aewz-th-jump-lbl" id="aewz-jump-lbl">Jump to #:</label>' +
              '<input type="number" min="1" max="10000" inputmode="numeric" id="aewz-jump-input" class="aewz-th-jump-input" value="1">' +
              '<span id="aewz-jump-max" dir="ltr">/ 1</span>' +
              '<button type="button" class="aewz-th-jump-go" id="aewz-jump-go" data-aewz-th="apply-jump">Go</button>' +
              '<button type="button" class="aewz-th-icon-btn" data-aewz-th="toggle-jump" aria-label="Cancel">' + mIcon('close') + '</button>' +
            '</div>' +
            '<div class="aewz-th-err" id="aewz-th-err" hidden></div>' +
            '<div class="aewz-th-ayah-card" id="aewz-th-ayah-card">' +
              '<p class="aewz-th-arabic ae-ar" id="aewz-th-arabic" dir="rtl" lang="ar"></p>' +
              '<div class="aewz-th-trans-box" id="aewz-th-trans-box" hidden>' +
                '<p class="aewz-th-tr" id="aewz-th-trans-tr" dir="ltr" lang="en" hidden></p>' +
                '<p class="aewz-th-trans-en" id="aewz-th-trans-en" dir="ltr" lang="en" hidden></p>' +
                '<p class="aewz-th-trans-ur ae-ur" id="aewz-th-trans-ur" dir="rtl" lang="ur" hidden></p>' +
                '<p class="aewz-th-trans-ro" id="aewz-th-trans-ro" dir="ltr" hidden></p>' +
              '</div>' +
            '</div>' +
            '<div class="aewz-th-guided-box" id="aewz-th-guided-box" hidden>' +
              '<button type="button" class="aewz-th-guided-cta" id="aewz-th-guided-cta" data-aewz-th="guided-done">' +
                '<span id="aewz-th-guided-cta-label">Done · Next</span>' +
                '<span class="aewz-th-guided-prog" id="aewz-th-guided-prog" style="width:0%;"></span>' +
              '</button>' +
              '<div class="aewz-th-guided-switch" id="aewz-th-guided-switch"></div>' +
            '</div>' +
            '<div class="aewz-th-complete-box" id="aewz-th-complete-box" hidden>' +
              '<div class="aewz-th-complete-title" id="aewz-th-complete-title">Alhamdulillah · Wazifa Complete</div>' +
              '<div class="aewz-th-complete-sub" id="aewz-th-complete-sub">May Allah accept your recitation and grant Barakah.</div>' +
              '<div class="aewz-th-complete-actions">' +
                '<button type="button" class="aewz-btn-pri" data-aewz-th="replay">' + mIcon('replay') + '<span id="aewz-th-replay-lbl">Replay</span></button>' +
                '<button type="button" class="aewz-btn-sec" data-aewz-th="close-stop"><span id="aewz-th-close-lbl">Close</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="aewz-th-transport" id="aewz-th-transport">' +
              '<button type="button" class="aewz-th-tr-btn" data-aewz-th="prev-cycle" aria-label="Previous">' + mIcon('skip_previous') + '<span id="aewz-th-prev-lbl">Previous</span></button>' +
              '<button type="button" class="aewz-th-play-btn" id="aewz-th-play-btn" data-aewz-th="toggle-play" aria-label="Play or Pause">' + mIcon('play_arrow') + '</button>' +
              '<button type="button" class="aewz-th-tr-btn" data-aewz-th="next-cycle" aria-label="Next"><span id="aewz-th-next-lbl">Next</span>' + mIcon('skip_next') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="aewz-th-controls" id="aewz-th-controls">' +
            '<button type="button" class="aewz-th-ctrl-pill" id="aewz-pill-qari" data-aewz-th="open-reciter">Qari: Alafasy</button>' +
            '<button type="button" class="aewz-th-ctrl-pill" id="aewz-pill-gap" data-aewz-th="cycle-gap">Pause: 0.8s</button>' +
            '<button type="button" class="aewz-th-ctrl-pill" id="aewz-pill-speed" data-aewz-th="cycle-speed">Speed: 1x</button>' +
            '<button type="button" class="aewz-th-ctrl-pill" id="aewz-pill-chime" data-aewz-th="toggle-chime">Chime: On</button>' +
            '<button type="button" class="aewz-th-ctrl-pill" id="aewz-pill-trans" data-aewz-th="open-display">Display</button>' +
            '<button type="button" class="aewz-th-ctrl-pill" id="aewz-pill-queue" data-aewz-th="open-queue">Steps</button>' +
          '</div>' +
          '<div class="aewz-th-drawer" id="aewz-drawer-queue" aria-label="Steps">' +
            '<div class="aewz-th-drawer-hdr">' +
              '<h3 class="aewz-th-drawer-title" id="aewz-drawer-queue-title">Steps</h3>' +
              '<button type="button" class="aewz-th-icon-btn" data-aewz-th="close-drawers" aria-label="Close">' + mIcon('close') + '</button>' +
            '</div>' +
            '<div class="aewz-th-drawer-list" id="aewz-drawer-queue-list"></div>' +
          '</div>' +
          '<div class="aewz-th-drawer" id="aewz-drawer-reciter" aria-label="Select Qari">' +
            '<div class="aewz-th-drawer-hdr">' +
              '<h3 class="aewz-th-drawer-title" id="aewz-drawer-reciter-title">Select Qari</h3>' +
              '<button type="button" class="aewz-th-icon-btn" data-aewz-th="close-drawers" aria-label="Close">' + mIcon('close') + '</button>' +
            '</div>' +
            '<div class="aewz-th-drawer-search">' +
              '<input type="search" id="aewz-reciter-search" class="aewz-input" placeholder="Search reciter (Alafasy, Sudais, Husary)...">' +
            '</div>' +
            '<div class="aewz-th-drawer-list" id="aewz-drawer-reciter-list"></div>' +
          '</div>' +
        '</div>';

      modal.addEventListener('click', function (e) {
        if (e.target === modal) {
          minimizeTheater();
          return;
        }
        var btn = e.target.closest('[data-aewz-th]');
        if (!btn) return;
        handleTheaterAction(btn.getAttribute('data-aewz-th'), btn);
      });

      var recSearch = modal.querySelector('#aewz-reciter-search');
      if (recSearch) {
        recSearch.addEventListener('input', function () { renderReciterDrawerList(recSearch.value); });
      }
      var jumpInp = modal.querySelector('#aewz-jump-input');
      if (jumpInp) {
        jumpInp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleTheaterAction('apply-jump', jumpInp);
          }
        });
      }
      document.body.appendChild(modal);
    }

    var mini = document.getElementById('ae-wz-minibar');
    if (!mini) {
      mini = document.createElement('div');
      mini.id = 'ae-wz-minibar';
      mini.className = 'aewz-minibar';
      mini.setAttribute('role', 'region');
      mini.setAttribute('aria-label', 'Minimized Wazifa Player');
      mini.innerHTML =
        '<button type="button" class="aewz-mb-play" id="aewz-mb-play" data-aewz-th="toggle-play" aria-label="Play or Pause">' + mIcon('play_arrow') + '</button>' +
        '<div class="aewz-mb-info" data-aewz-th="expand">' +
          '<div class="aewz-mb-title" id="aewz-mb-title">Wazifa</div>' +
          '<div class="aewz-mb-sub" id="aewz-mb-sub" aria-live="polite" aria-atomic="true">Cycle 1/1</div>' +
          '<div class="aewz-mb-bar"><div class="aewz-mb-bar-fill" id="aewz-mb-bar-fill" style="width:0%;"></div></div>' +
        '</div>' +
        '<button type="button" class="aewz-th-icon-btn" data-aewz-th="expand" aria-label="Expand Theater">' + mIcon('keyboard_arrow_up') + '</button>' +
        '<button type="button" class="aewz-th-icon-btn" data-aewz-th="close-stop" aria-label="Stop Wazifa">' + mIcon('close') + '</button>';

      mini.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-aewz-th]');
        if (!btn) return;
        handleTheaterAction(btn.getAttribute('data-aewz-th'), btn);
      });
      document.body.appendChild(mini);
    }

    return modal;
  }

  function closeTheaterDrawers(opts) {
    var wasOpen = runtime.queueDrawerOpen || runtime.reciterDrawerOpen;
    var hadHist = runtime.drawerHistPushed;
    runtime.queueDrawerOpen = false;
    runtime.reciterDrawerOpen = false;
    runtime.drawerHistPushed = false;
    if (hadHist && !(opts && opts.silentHistory) && global.AE && typeof global.AE.popHistoryStep === 'function') {
      global.AE.popHistoryStep(1);
    }
    if (wasOpen) renderDrawers();
    return wasOpen;
  }

  function openTheater() {
    if (!isBrowser() || !wsVis('studio_theater')) return;
    var modal = ensureTheaterDOM();
    if (!modal) return;
    var wasOpen = runtime.theaterOpen;
    if (!wasOpen) {
      runtime.theaterOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    runtime.theaterOpen = true;
    runtime.minimized = false;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    if (document.body) document.body.classList.remove('aewz-has-minibar');
    if (global.AE && typeof global.AE.lockBodyScroll === 'function') {
      global.AE.lockBodyScroll('wz-theater');
    }
    if (!wasOpen && !runtime.theaterHistPushed && global.AE && typeof global.AE.pushHistoryStep === 'function') {
      runtime.theaterHistPushed = true;
      global.AE.pushHistoryStep('wz-theater');
    }
    var mini = document.getElementById('ae-wz-minibar');
    if (mini) mini.classList.remove('open');
    renderTheaterDynamic();
    if (!wasOpen) {
      var playFoc = modal.querySelector('#aewz-th-play-btn') || modal.querySelector('button');
      if (playFoc && typeof playFoc.focus === 'function') { try { playFoc.focus(); } catch (_) {} }
    }
  }

  function minimizeTheater(opts) {
    if (!isBrowser()) return;
    var popSteps = (runtime.drawerHistPushed ? 1 : 0) + (runtime.theaterHistPushed ? 1 : 0);
    runtime.queueDrawerOpen = false;
    runtime.reciterDrawerOpen = false;
    runtime.drawerHistPushed = false;
    runtime.theaterHistPushed = false;
    renderDrawers();
    var modal = document.getElementById('ae-wz-theater');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    if (global.AE && typeof global.AE.unlockBodyScroll === 'function') {
      global.AE.unlockBodyScroll('wz-theater');
    }
    var hostOvMin = document.getElementById('ae-sheet-overlay');
    if (hostOvMin) hostOvMin.classList.remove('aewz-above-theater');
    runtime.theaterOpen = false;
    runtime.minimized = runtime.active;
    if (popSteps > 0 && !(opts && opts.silentHistory) && global.AE && typeof global.AE.popHistoryStep === 'function') {
      global.AE.popHistoryStep(popSteps);
    }
    renderMiniBar();
  }

  function handleTheaterAction(act, el) {
    if (!act) return;
    switch (act) {
      case 'minimize': minimizeTheater(); break;
      case 'expand': openTheater(); break;
      case 'close-stop': stopPlayback(); break;
      case 'toggle-play': togglePlayPause(); break;
      case 'prev-cycle': prevCycle(); break;
      case 'next-cycle': nextCycle(); break;
      case 'guided-done': completeGuidedCycle(); break;
      case 'replay':
        if (runtime.litany) playWazifa(runtime.litany, { resumeFromCheckpoint: false, reciterId: runtime.reciterId });
        break;
      case 'jump-step': {
        var sIdx = parseInt(el.getAttribute('data-step-idx'), 10);
        if (Number.isFinite(sIdx)) jumpToStep(sIdx, 1);
        break;
      }
      case 'toggle-jump': {
        runtime.jumpInputOpen = !runtime.jumpInputOpen;
        renderTheaterDynamic();
        if (runtime.jumpInputOpen) {
          var inp = document.getElementById('aewz-jump-input');
          if (inp) { inp.focus(); inp.select(); }
        }
        break;
      }
      case 'apply-jump': {
        var jInp = document.getElementById('aewz-jump-input');
        if (jInp && runtime.currentTrack) {
          var cyc = clampInt(jInp.value, 1, runtime.currentTrack.totalCycles, runtime.currentTrack.cycleNum);
          var curAOff = (runtime.currentTrack.repeatMode === 'per_ayah' && runtime.currentTrack.sourceSurah > 0) ? runtime.currentTrack.subIdx : 0;
          jumpToStep(runtime.currentTrack.stepIdx, cyc, curAOff);
        }
        break;
      }
      case 'cycle-gap': {
        var gi = GAP_OPTIONS_MS.indexOf(settings.gapMs);
        settings.gapMs = GAP_OPTIONS_MS[(gi + 1) % GAP_OPTIONS_MS.length];
        saveSettings();
        renderTheaterDynamic();
        break;
      }
      case 'cycle-speed': {
        var si = SPEED_OPTIONS.indexOf(settings.speed);
        settings.speed = SPEED_OPTIONS[(si + 1) % SPEED_OPTIONS.length];
        saveSettings();
        var elA = getTheaterAudio();
        if (elA) applyPlaybackSpeed(elA);
        renderTheaterDynamic();
        break;
      }
      case 'toggle-chime':
        settings.chimeEnabled = !settings.chimeEnabled;
        saveSettings();
        renderTheaterDynamic();
        break;
      case 'open-display':
        if (global.AERecitation && typeof global.AERecitation.openSettingsSheet === 'function') {
          global.AERecitation.openSettingsSheet({
            onChange: function (nextLayers) {
              if (nextLayers && typeof nextLayers.reciteOnly === 'boolean') {
                settings.showTranslation = !nextLayers.reciteOnly;
                saveSettings();
              }
              renderTheaterDynamic();
            }
          });
          var hostOv = document.getElementById('ae-sheet-overlay');
          if (hostOv) hostOv.classList.add('aewz-above-theater');
        } else {
          settings.showTranslation = !settings.showTranslation;
          saveSettings();
          renderTheaterDynamic();
        }
        break;
      case 'toggle-trans':
        settings.showTranslation = !settings.showTranslation;
        saveSettings();
        renderTheaterDynamic();
        break;
      case 'open-queue': {
        var hadDrQ = runtime.queueDrawerOpen || runtime.reciterDrawerOpen;
        runtime.reciterDrawerOpen = false;
        runtime.queueDrawerOpen = true;
        if (!hadDrQ && !runtime.drawerHistPushed && global.AE && typeof global.AE.pushHistoryStep === 'function') {
          runtime.drawerHistPushed = true;
          global.AE.pushHistoryStep('wz-drawer-queue');
        }
        renderDrawers();
        break;
      }
      case 'open-reciter': {
        var hadDrR = runtime.queueDrawerOpen || runtime.reciterDrawerOpen;
        runtime.queueDrawerOpen = false;
        runtime.reciterDrawerOpen = true;
        if (!hadDrR && !runtime.drawerHistPushed && global.AE && typeof global.AE.pushHistoryStep === 'function') {
          runtime.drawerHistPushed = true;
          global.AE.pushHistoryStep('wz-drawer-reciter');
        }
        renderDrawers();
        break;
      }
      case 'close-drawers':
        closeTheaterDrawers();
        break;
      case 'pick-reciter': {
        var recId = el.getAttribute('data-reciter-id');
        if (recId) setTheaterReciter(recId);
        break;
      }
      case 'set-step-mode': {
        var smIdx = parseInt(el.getAttribute('data-step-idx'), 10);
        var smMode = el.getAttribute('data-mode');
        if (Number.isFinite(smIdx) && smMode) setStepAudioMode(smIdx, smMode);
        break;
      }
      default: break;
    }
  }

  function updateGuidedCountdownDOM() {
    var prog = document.getElementById('aewz-th-guided-prog');
    var lbl = document.getElementById('aewz-th-guided-cta-label');
    if (!runtime.currentTrack) return;
    var step = runtime.plan && runtime.plan.steps[runtime.currentTrack.stepIdx];
    var mode = getStepEffectiveMode(step);
    if (mode === 'timed_chime' && runtime.guidedTotalMs > 0) {
      var pct = Math.max(0, Math.min(100, ((runtime.guidedTotalMs - runtime.guidedRemainingMs) / runtime.guidedTotalMs) * 100));
      if (prog) prog.style.width = pct.toFixed(1) + '%';
      var remSec = Math.max(0, Math.ceil(runtime.guidedRemainingMs / 1000));
      if (lbl) lbl.textContent = t('Done · Next (' + remSec + 's)', 'مکمل · اگلا (' + remSec + 's)');
    }
  }

  function renderDrawers() {
    var qDr = document.getElementById('aewz-drawer-queue');
    var rDr = document.getElementById('aewz-drawer-reciter');
    if (qDr) {
      qDr.classList.toggle('open', runtime.queueDrawerOpen);
      if (runtime.queueDrawerOpen) renderQueueDrawerList();
    }
    if (rDr) {
      rDr.classList.toggle('open', runtime.reciterDrawerOpen);
      if (runtime.reciterDrawerOpen) {
        var inp = document.getElementById('aewz-reciter-search');
        renderReciterDrawerList(inp ? inp.value : '');
      }
    }
  }

  function renderQueueDrawerList() {
    var host = document.getElementById('aewz-drawer-queue-list');
    var plan = runtime.plan;
    if (!host || !plan) return;
    var curStep = runtime.currentTrack ? runtime.currentTrack.stepIdx : 0;
    host.innerHTML = plan.steps.map(function (st) {
      var eff = getStepEffectiveMode(st);
      var active = st.stepIdx === curStep;
      var modesHtml =
        '<div class="aewz-th-q-modes">' +
          (!st.isGuidedOnly ? '<button type="button" class="aewz-th-seg-btn' + (eff === 'qari' ? ' active' : '') + '" data-aewz-th="set-step-mode" data-step-idx="' + st.stepIdx + '" data-mode="qari">' + esc(t('Qari', 'قاری')) + '</button>' : '') +
          '<button type="button" class="aewz-th-seg-btn' + (eff === 'timed_chime' ? ' active' : '') + '" data-aewz-th="set-step-mode" data-step-idx="' + st.stepIdx + '" data-mode="timed_chime">' + esc(t('Chime', 'گھنٹی')) + '</button>' +
          '<button type="button" class="aewz-th-seg-btn' + (eff === 'manual_tap' ? ' active' : '') + '" data-aewz-th="set-step-mode" data-step-idx="' + st.stepIdx + '" data-mode="manual_tap">' + esc(t('Tap', 'ٹیپ')) + '</button>' +
        '</div>';
      return (
        '<div class="aewz-th-q-item' + (active ? ' active' : '') + '">' +
          '<button type="button" class="aewz-th-q-main" data-aewz-th="jump-step" data-step-idx="' + st.stepIdx + '">' +
            '<div class="aewz-th-q-title">' + (st.stepIdx + 1) + '. ' + esc(stripRepeatSuffix(st.title)) + '</div>' +
            '<div class="aewz-th-q-meta">' + st.totalCycles + 'x · ' + esc(st.repeatMode === 'per_ayah' ? t('Per Ayah', 'ہر آیت') : t('Whole Cycle', 'مکمل چکر')) + '</div>' +
          '</button>' +
          modesHtml +
        '</div>'
      );
    }).join('');
  }

  function renderReciterDrawerList(query) {
    var host = document.getElementById('aewz-drawer-reciter-list');
    if (!host) return;
    var rawQ = String(query || '').trim();
    var q = rawQ.toLowerCase();
    var list = getReciterList();
    var eng = global.AESearchEngine;
    var filtered = q ? list.filter(function (r) {
      if (eng && typeof eng.matchesSmartOffline === 'function') {
        return eng.matchesSmartOffline((r.name || '') + ' ' + (r.id || ''), rawQ);
      }
      return (r.name && r.name.toLowerCase().indexOf(q) !== -1) || (r.id && r.id.toLowerCase().indexOf(q) !== -1);
    }) : list;
    host.innerHTML = filtered.map(function (r) {
      var active = r.id === runtime.reciterId;
      return '<button type="button" class="aewz-th-q-item' + (active ? ' active' : '') + '" data-aewz-th="pick-reciter" data-reciter-id="' + esc(r.id) + '">' +
        '<span>' + esc(r.name || r.id) + '</span>' +
        (active ? mIcon('check_circle') : '') +
      '</button>';
    }).join('') || '<div class="aewz-list-empty">' + esc(t('No reciter found', 'کوئی قاری نہیں ملا')) + '</div>';
  }

  function renderTheaterDynamic() {
    if (!isBrowser() || !runtime.plan) return;
    var plan = runtime.plan;
    var tr = runtime.currentTrack || plan.getTrack(0);
    if (!tr) return;

    var overallPct = runtime.status === 'completed'
      ? 100
      : Math.round(((runtime.trackIdx) / Math.max(1, plan.totalTracks)) * 100);
    var stepObj = plan.steps[tr.stepIdx];
    var stepPct = runtime.status === 'completed'
      ? 100
      : Math.round((((runtime.trackIdx - stepObj.firstTrackIdx) + (runtime.status === 'playing' || runtime.status === 'guided' ? 0.5 : 0)) / Math.max(1, stepObj.totalTracks)) * 100);

    var titleEl = document.getElementById('aewz-th-title');
    if (titleEl) {
      var thUr = Boolean(isUr() && plan.titleUr);
      titleEl.textContent = thUr ? plan.titleUr : plan.title;
      titleEl.classList.toggle('ae-ur', thUr);
      titleEl.setAttribute('dir', 'auto');
      if (thUr) titleEl.setAttribute('lang', 'ur');
      else titleEl.removeAttribute('lang');
    }

    var badgeEl = document.getElementById('aewz-th-step-badge');
    if (badgeEl) {
      badgeEl.textContent = t(
        'Step ' + (tr.stepIdx + 1) + ' of ' + plan.totalSteps,
        'مرحلہ ' + (tr.stepIdx + 1) + ' از ' + plan.totalSteps
      );
    }

    var ribbon = document.getElementById('aewz-th-ribbon');
    if (ribbon) {
      ribbon.innerHTML = plan.steps.map(function (st) {
        var cls = 'aewz-th-step-pill';
        if (runtime.status === 'completed' || st.stepIdx < tr.stepIdx) cls += ' done';
        else if (st.stepIdx === tr.stepIdx) cls += ' active';
        var shortT = stripRepeatSuffix(st.title);
        if (shortT.length > 22) shortT = shortT.slice(0, 20) + '...';
        return '<button type="button" class="' + cls + '" data-aewz-th="jump-step" data-step-idx="' + st.stepIdx + '">' +
          (st.stepIdx + 1) + '. ' + esc(shortT) + (st.totalCycles > 1 ? ' (' + st.totalCycles + 'x)' : '') +
        '</button>';
      }).join('');
    }

    var outerCirc = 2 * Math.PI * 98;
    var innerCirc = 2 * Math.PI * 84;
    var rOut = document.getElementById('aewz-ring-outer');
    var rIn = document.getElementById('aewz-ring-inner');
    if (rOut) rOut.style.strokeDashoffset = (outerCirc * (1 - overallPct / 100)).toFixed(2);
    if (rIn) rIn.style.strokeDashoffset = (innerCirc * (1 - Math.min(100, stepPct) / 100)).toFixed(2);

    var curEl = document.getElementById('aewz-th-cycle-cur');
    var totEl = document.getElementById('aewz-th-cycle-tot');
    if (curEl) curEl.textContent = String(tr.cycleNum);
    if (totEl) totEl.textContent = ' / ' + tr.totalCycles;

    var effMode = getStepEffectiveMode(stepObj);
    var modePill = document.getElementById('aewz-th-mode-pill');
    if (modePill) {
      if (runtime.status === 'completed') modePill.textContent = t('Completed', 'مکمل ہو گیا');
      else if (runtime.status === 'gap') modePill.textContent = t('Breath Pause...', 'سانس کا وقفہ...');
      else if (effMode === 'manual_tap') modePill.textContent = t('Tap Mode', 'دستی ٹیپ');
      else if (effMode === 'timed_chime') modePill.textContent = t('Timed Chime', 'وقتی گھنٹی');
      else modePill.textContent = tr.repeatMode === 'per_ayah' ? t('Repeat Each Ayah', 'ہر آیت کی تکرار') : t('Full Recitation', 'مکمل تلاوت');
    }

    var subEl = document.getElementById('aewz-th-sub-label');
    if (subEl) subEl.textContent = buildTrackSubLabel(tr);

    var jumpBar = document.getElementById('aewz-th-jump-bar');
    if (jumpBar) {
      jumpBar.classList.toggle('open', runtime.jumpInputOpen);
      var jInp = document.getElementById('aewz-jump-input');
      var jMax = document.getElementById('aewz-jump-max');
      if (jInp && !runtime.jumpInputOpen) {
        jInp.max = String(tr.totalCycles);
        jInp.value = String(tr.cycleNum);
      }
      if (jMax) jMax.textContent = '/ ' + tr.totalCycles;
    }

    var errEl = document.getElementById('aewz-th-err');
    if (errEl) {
      errEl.hidden = !runtime.errorMsg;
      errEl.textContent = runtime.errorMsg || '';
    }

    var modal = document.getElementById('ae-wz-theater');
    if (modal) modal.setAttribute('dir', isUr() ? 'rtl' : 'ltr');

    var jumpLbl = document.getElementById('aewz-jump-lbl');
    var jumpGo = document.getElementById('aewz-jump-go');
    var prevLbl = document.getElementById('aewz-th-prev-lbl');
    var nextLbl = document.getElementById('aewz-th-next-lbl');
    var compTitle = document.getElementById('aewz-th-complete-title');
    var compSub = document.getElementById('aewz-th-complete-sub');
    var replayLbl = document.getElementById('aewz-th-replay-lbl');
    var closeLbl = document.getElementById('aewz-th-close-lbl');
    var qDrTitle = document.getElementById('aewz-drawer-queue-title');
    var rDrTitle = document.getElementById('aewz-drawer-reciter-title');
    var rSearch = document.getElementById('aewz-reciter-search');
    if (jumpLbl) jumpLbl.textContent = t('Jump to #:', 'نمبر پر جائیں:');
    if (jumpGo) jumpGo.textContent = t('Go', 'جائیں');
    if (prevLbl) prevLbl.textContent = t('Previous', 'پچھلا');
    if (nextLbl) nextLbl.textContent = t('Next', 'اگلا');
    if (compTitle) compTitle.textContent = t('Alhamdulillah · Wazifa Complete', 'الحمد للہ · وظیفہ مکمل');
    if (compSub) compSub.textContent = t('May Allah accept your recitation and grant Barakah.', 'اللہ تعالیٰ آپ کی تلاوت قبول فرمائے اور برکت عطا فرمائے۔');
    if (replayLbl) replayLbl.textContent = t('Replay', 'دوبارہ چلائیں');
    if (closeLbl) closeLbl.textContent = t('Close', 'بند کریں');
    if (qDrTitle) qDrTitle.textContent = t('Steps', 'مراحل');
    if (rDrTitle) rDrTitle.textContent = t('Select Qari', 'قاری منتخب کریں');
    if (rSearch) rSearch.placeholder = t('Search reciter (Alafasy, Sudais, Husary)...', 'قاری تلاش کریں (العفاسی، السدیس، الحصری)...');

    var arEl = document.getElementById('aewz-th-arabic');
    if (arEl) arEl.textContent = cleanArabicDisplay(tr.arabic) || stripRepeatSuffix(tr.title);

    var rec = global.AERecitation;
    var recLayers = (rec && typeof rec.resolveLayers === 'function')
      ? rec.resolveLayers()
      : { reciteOnly: false, showTr: false, showEn: !isUr(), showUr: isUr(), showRomanUr: false };
    var showLayers = Boolean(settings.showTranslation && !recLayers.reciteOnly);
    var cleanTr = tr.transliteration ? String(tr.transliteration).replace(/\u2014/g, ' - ').trim() : '';
    var cleanEn = tr.translationEn
      ? (rec && typeof rec.cleanBodyText === 'function' ? rec.cleanBodyText(tr.translationEn, tr.totalCycles) : String(tr.translationEn).trim())
      : '';
    var cleanUr = tr.translationUr
      ? (rec && typeof rec.cleanBodyText === 'function' ? rec.cleanBodyText(tr.translationUr, tr.totalCycles) : String(tr.translationUr).trim())
      : '';
    var cleanRo = (showLayers && recLayers.showRomanUr && cleanUr && rec && typeof rec.formatRomanUrdu === 'function')
      ? rec.formatRomanUrdu(cleanUr)
      : '';

    var visTr = Boolean(showLayers && recLayers.showTr && cleanTr);
    var visEn = Boolean(showLayers && recLayers.showEn && cleanEn);
    var visUr = Boolean(showLayers && recLayers.showUr && cleanUr);
    var visRo = Boolean(showLayers && recLayers.showRomanUr && cleanRo);

    var trBox = document.getElementById('aewz-th-trans-box');
    var trEl = document.getElementById('aewz-th-trans-tr');
    var enEl = document.getElementById('aewz-th-trans-en');
    var urEl = document.getElementById('aewz-th-trans-ur');
    var roEl = document.getElementById('aewz-th-trans-ro');
    if (trBox) trBox.hidden = !(visTr || visEn || visUr || visRo);
    if (trEl) { trEl.textContent = visTr ? cleanTr : ''; trEl.hidden = !visTr; }
    if (enEl) { enEl.textContent = visEn ? cleanEn : ''; enEl.hidden = !visEn; }
    if (urEl) { urEl.textContent = visUr ? cleanUr : ''; urEl.hidden = !visUr; }
    if (roEl) { roEl.textContent = visRo ? cleanRo : ''; roEl.hidden = !visRo; }

    var guidedBox = document.getElementById('aewz-th-guided-box');
    var isGuidedActive = runtime.status !== 'completed' && (tr.isGuidedOnly || effMode === 'timed_chime' || effMode === 'manual_tap');
    if (guidedBox) {
      guidedBox.hidden = !isGuidedActive;
      if (isGuidedActive) {
        var ctaLbl = document.getElementById('aewz-th-guided-cta-label');
        var progEl = document.getElementById('aewz-th-guided-prog');
        if (effMode === 'manual_tap') {
          if (ctaLbl) ctaLbl.textContent = t('Tap After Reciting (' + tr.cycleNum + '/' + tr.totalCycles + ')', 'پڑھنے کے بعد ٹیپ کریں (' + tr.cycleNum + '/' + tr.totalCycles + ')');
          if (progEl) progEl.style.width = '0%';
        } else {
          updateGuidedCountdownDOM();
        }
        var sw = document.getElementById('aewz-th-guided-switch');
        if (sw) {
          sw.innerHTML =
            (!stepObj.isGuidedOnly ? '<button type="button" class="aewz-th-seg-btn' + (effMode === 'qari' ? ' active' : '') + '" data-aewz-th="set-step-mode" data-step-idx="' + tr.stepIdx + '" data-mode="qari">' + esc(t('Qari Audio', 'قاری آڈیو')) + '</button>' : '') +
            '<button type="button" class="aewz-th-seg-btn' + (effMode === 'timed_chime' ? ' active' : '') + '" data-aewz-th="set-step-mode" data-step-idx="' + tr.stepIdx + '" data-mode="timed_chime">' + esc(t('Timed Chime', 'وقتی گھنٹی')) + '</button>' +
            '<button type="button" class="aewz-th-seg-btn' + (effMode === 'manual_tap' ? ' active' : '') + '" data-aewz-th="set-step-mode" data-step-idx="' + tr.stepIdx + '" data-mode="manual_tap">' + esc(t('Tap Mode', 'دستی ٹیپ')) + '</button>';
        }
      }
    }

    var compBox = document.getElementById('aewz-th-complete-box');
    var transRow = document.getElementById('aewz-th-transport');
    if (compBox) compBox.hidden = (runtime.status !== 'completed');
    if (transRow) transRow.hidden = (runtime.status === 'completed');

    var playBtn = document.getElementById('aewz-th-play-btn');
    if (playBtn) {
      var playingNow = isPlaying();
      playBtn.innerHTML = mIcon(playingNow ? 'pause' : 'play_arrow');
      playBtn.setAttribute('aria-label', playingNow ? t('Pause', 'روکیں') : t('Play', 'چلائیں'));
    }

    var qariPill = document.getElementById('aewz-pill-qari');
    var gapPill = document.getElementById('aewz-pill-gap');
    var spdPill = document.getElementById('aewz-pill-speed');
    var chmPill = document.getElementById('aewz-pill-chime');
    var trnPill = document.getElementById('aewz-pill-trans');
    var qPill = document.getElementById('aewz-pill-queue');
    if (qariPill) qariPill.textContent = t('Qari: ', 'قاری: ') + getReciterShortName(runtime.reciterId);
    if (gapPill) gapPill.textContent = t('Pause: ', 'وقفہ: ') + (settings.gapMs ? (settings.gapMs / 1000) + 's' : '0s');
    if (spdPill) spdPill.textContent = t('Speed: ', 'رفتار: ') + settings.speed + 'x';
    if (chmPill) {
      chmPill.textContent = t('Chime: ', 'گھنٹی: ') + (settings.chimeEnabled ? t('On', 'آن') : t('Off', 'بند'));
      chmPill.classList.toggle('active', settings.chimeEnabled);
    }
    if (trnPill) {
      if (rec && typeof rec.getActiveSummaryLabel === 'function') {
        var dispSummary = !settings.showTranslation
          ? t('Off', 'بند')
          : rec.getActiveSummaryLabel();
        trnPill.textContent = t('Display: ', 'ڈسپلے: ') + dispSummary;
        trnPill.classList.toggle('active', Boolean(settings.showTranslation && !recLayers.reciteOnly));
      } else {
        trnPill.textContent = t('Trans: ', 'ترجمہ: ') + (settings.showTranslation ? t('On', 'آن') : t('Off', 'بند'));
        trnPill.classList.toggle('active', settings.showTranslation);
      }
    }
    if (qPill) qPill.textContent = t('Steps (' + plan.totalSteps + ')', 'مراحل (' + plan.totalSteps + ')');
  }

  function renderMiniBar() {
    if (!isBrowser()) return;
    var mini = document.getElementById('ae-wz-minibar');
    if (!mini) return;
    var show = Boolean(wsVis('studio_theater') && runtime.active && runtime.minimized && !runtime.theaterOpen && runtime.plan);
    mini.classList.toggle('open', show);
    if (document.body) document.body.classList.toggle('aewz-has-minibar', show);
    if (!show) return;

    var plan = runtime.plan;
    var tr = runtime.currentTrack || plan.getTrack(0);
    var pct = runtime.status === 'completed' ? 100 : Math.round((runtime.trackIdx / Math.max(1, plan.totalTracks)) * 100);
    var mbTitle = document.getElementById('aewz-mb-title');
    var mbSub = document.getElementById('aewz-mb-sub');
    var mbFill = document.getElementById('aewz-mb-bar-fill');
    var mbPlay = document.getElementById('aewz-mb-play');

    if (mbTitle) {
      var mbUr = Boolean(isUr() && plan.titleUr);
      mbTitle.textContent = mbUr ? plan.titleUr : plan.title;
      mbTitle.classList.toggle('ae-ur', mbUr);
      mbTitle.setAttribute('dir', 'auto');
      if (mbUr) mbTitle.setAttribute('lang', 'ur');
      else mbTitle.removeAttribute('lang');
    }
    if (mbSub && tr) mbSub.textContent = t('Step ' + (tr.stepIdx + 1) + '/' + plan.totalSteps + ' · Cycle ' + tr.cycleNum + '/' + tr.totalCycles, 'مرحلہ ' + (tr.stepIdx + 1) + '/' + plan.totalSteps + ' · چکر ' + tr.cycleNum + '/' + tr.totalCycles);
    if (mbFill) mbFill.style.width = pct + '%';
    if (mbPlay) mbPlay.innerHTML = mIcon(isPlaying() ? 'pause' : 'play_arrow');
  }

  /* ==========================================================================
     PRINT / PDF / SHARE / EXPORT / IMPORT
     ========================================================================== */
  function buildWazifaPrintableHtml(lit) {
    var urPrint = isUr();
    var todayLabel = new Date().toLocaleDateString(urPrint ? 'ur-PK' : undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    var schedObj = SCHEDULE_TAGS.filter(function (s) { return s.id === lit.schedule; })[0];
    var schedBadge = schedObj && schedObj.id !== 'anytime' ? (' · ' + (urPrint && schedObj.label_ur ? schedObj.label_ur : schedObj.label)) : '';
    var stats = computeQueueStats(lit.verses);
    var baseHref = (global.location && global.location.href) ? global.location.href : '';

    var cardsHtml = (lit.verses || []).map(function (v, idx) {
      var surahDisp = (urPrint && v.surah_name_ar)
        ? ('سورۃ ' + v.surah_name_ar)
        : (v.surah_name || ('Surah ' + v.surah));
      var refLabel = v.surah && v.stepKind !== 'tasmiyah'
        ? (surahDisp + ' (' + v.surah + ':' + (v.ayah_display || v.ayah_start || '') + ')')
        : ((urPrint && v.title_ur) ? v.title_ur : (stripRepeatSuffix(v.title) || (urPrint ? ('مرحلہ ' + (idx + 1)) : ('Step ' + (idx + 1)))));
      var rep = parseInt(v.repeat, 10) || 1;
      var showBism = Boolean(v.bismillah || v.bismillahMode === 'each_cycle' || v.bismillahMode === 'once');
      return '<section class="wz-card">' +
        '<div class="wz-card-head">' +
          '<span class="wz-num' + (urPrint ? ' wz-ur-ui' : '') + '">' + (idx + 1) + '. ' + esc(refLabel) + '</span>' +
          (rep > 1 ? '<span class="wz-rep" dir="ltr">' + rep + 'x</span>' : '') +
        '</div>' +
        (v.note ? '<div class="wz-note">' + esc(v.note) + '</div>' : '') +
        (showBism ? '<div class="wz-card-bism" lang="ar" dir="rtl">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</div>' : '') +
        '<div class="wz-ar" lang="ar" dir="rtl">' + esc(v.arabic || '') + '</div>' +
        (v.transliteration ? '<div class="wz-tr" dir="ltr">' + esc(v.transliteration) + '</div>' : '') +
        (v.translation_ur ? '<div class="wz-ur" lang="ur" dir="rtl">' + esc(v.translation_ur) + '</div>' : '') +
        (v.translation_en ? '<div class="wz-en" dir="ltr">' + esc(v.translation_en) + '</div>' : '') +
      '</section>';
    }).join('\n');

    var docTitle = (urPrint && lit.title_ur) ? lit.title_ur : lit.title;
    var metaText = urPrint
      ? (stats.count + ' مراحل · ' + stats.totalCycles + ' چکر' + schedBadge + ' · ' + todayLabel)
      : (stats.count + ' Steps · ' + stats.totalCycles + ' Cycles' + schedBadge + ' · ' + todayLabel);
    var footerText = urPrint
      ? 'الاحسان اسلامی ایپ کے ذریعے آف لائن تیار کیا گیا'
      : 'Prepared Offline via Al-Ehsan Islamic Sanctuary';

    return '<!DOCTYPE html><html lang="' + (urPrint ? 'ur" dir="rtl' : 'en" dir="ltr') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=794,initial-scale=1">' +
      (baseHref ? '<base href="' + esc(baseHref) + '">' : '') +
      '<title>' + esc(docTitle) + (urPrint ? ' - الاحسان وظیفہ' : ' - Al-Ehsan Printable Wazifa') + '</title>' +
      '<style>' +
      "@font-face{font-family:'AlQuran Neo v5x1';src:url('fonts/AlQuranNeo5x3.woff2') format('woff2');font-display:block;}" +
      "@font-face{font-family:'Jameel Noori Nastaleeq';src:url('fonts/JameelNooriNastaleeq.woff2') format('woff2');font-display:block;}" +
      '@page{size:A4 portrait;margin:14mm 12mm;}*{box-sizing:border-box;}' +
      'html,body{margin:0;padding:0;background:#fff;color:#14181f;font-family:' + (urPrint ? "'Jameel Noori Nastaleeq',serif" : '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif') + ';-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
      '.wz-sheet{width:100%;max-width:740px;margin:0 auto;padding:18px 20px 26px;}' +
      '.wz-header{text-align:center;padding:16px 18px 14px;margin-bottom:16px;border:2px solid #9a741c;outline:1px solid #d4af37;outline-offset:-5px;border-radius:10px;background:linear-gradient(180deg,#fffdf6 0%,#faf4e1 100%);}' +
      ".wz-bismillah{font-family:'AlQuran Neo v5x1',serif;font-size:22px;line-height:1.9;color:#7c5a0e;margin-bottom:4px;direction:rtl;}" +
      '.wz-title{margin:2px 0 4px;font-size:' + (urPrint ? '24px;line-height:1.95;font-weight:400' : '20px;font-weight:800') + ';color:#111827;}' +
      ".wz-title-ur{font-family:'Jameel Noori Nastaleeq',serif;font-size:20px;line-height:1.95;font-weight:400;color:#5b430a;direction:rtl;margin:2px 0 4px;}" +
      '.wz-intro{font-size:' + (urPrint ? '15px;line-height:1.95' : '11.5px') + ';color:#4b5563;margin:4px 0 6px;}' +
      '.wz-meta{display:inline-block;font-size:' + (urPrint ? '14px;line-height:1.9;font-weight:400' : '10.5px;font-weight:700') + ';color:#7c5a0e;background:#f5e9c6;border:1px solid #d4af37;border-radius:99px;padding:2px 11px;}' +
      '.wz-card{border:1px solid #d6c596;border-radius:10px;padding:12px 15px;margin-bottom:12px;background:#fff;break-inside:avoid;page-break-inside:avoid;}' +
      '.wz-card-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding-bottom:6px;margin-bottom:8px;border-bottom:1px dashed #e5d8b0;}' +
      '.wz-num{font-size:' + (urPrint ? '16px;line-height:1.95;font-weight:400' : '11.5px;font-weight:800') + ';color:#7c5a0e;}' +
      '.wz-rep{font-size:11px;font-weight:800;color:#fff;background:#8a6412;border-radius:99px;padding:2px 9px;}' +
      '.wz-note{font-size:' + (urPrint ? '14px;line-height:1.95;font-weight:400' : '11px;font-weight:600') + ';color:#475569;background:#f8fafc;border-inline-start:3px solid #c59b27;padding:4px 8px;border-radius:4px;margin-bottom:8px;}' +
      ".wz-card-bism{font-family:'AlQuran Neo v5x1',serif;font-size:20px;line-height:1.95;color:#7c5a0e;text-align:center;direction:rtl;margin:2px 0 6px;}" +
      ".wz-ar{font-family:'AlQuran Neo v5x1',serif;font-size:25px;line-height:2.25;color:#0b0f17;text-align:right;direction:rtl;word-spacing:2px;padding:4px 0;}" +
      '.wz-tr{font-size:11px;font-style:italic;line-height:1.5;color:#6b5314;margin-top:6px;text-align:left;}' +
      ".wz-ur{font-family:'Jameel Noori Nastaleeq',serif;font-size:16px;line-height:1.95;font-weight:400;color:#1f2937;text-align:right;direction:rtl;margin-top:8px;padding-top:7px;border-top:1px solid #f1ece0;}" +
      '.wz-en{font-size:11.5px;line-height:1.55;color:#374151;margin-top:6px;text-align:left;}' +
      '.wz-footer{margin-top:16px;padding-top:8px;border-top:1px solid #e5d8b0;text-align:center;font-size:' + (urPrint ? '13px;line-height:1.95' : '10px') + ';color:#6b7280;}' +
      '</style></head><body><main class="wz-sheet"><header class="wz-header">' +
      '<div class="wz-bismillah" lang="ar" dir="rtl">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</div>' +
      '<h1 class="wz-title">' + esc(docTitle) + '</h1>' +
      (urPrint
        ? (lit.title && lit.title !== docTitle ? '<div class="wz-intro" dir="ltr">' + esc(lit.title) + '</div>' : '')
        : (lit.title_ur ? '<div class="wz-title-ur" lang="ur" dir="rtl">' + esc(lit.title_ur) + '</div>' : '')) +
      (lit.intro ? '<div class="wz-intro">' + esc(lit.intro) + '</div>' : '') +
      '<div class="wz-meta">' + esc(metaText) + '</div>' +
      '</header>' + cardsHtml + '<footer class="wz-footer">' + esc(footerText) + '</footer></main></body></html>';
  }

  function printWazifaPdf(slug) {
    var lit = getLitanyBySlug(slug);
    if (!lit || !Array.isArray(lit.verses) || !lit.verses.length) {
      toast(t('Wazifa has no steps to print.', 'پرنٹ کرنے کے لیے کوئی مرحلہ موجود نہیں۔'));
      return;
    }
    var html = buildWazifaPrintableHtml(lit);
    var safeName = (lit.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || lit.slug) + '.pdf';

    if (global.AndroidBridge && typeof global.AndroidBridge.shareWazifaPdf === 'function') {
      try {
        global.AndroidBridge.shareWazifaPdf(html, safeName, lit.title);
        toast(t('Preparing PDF for "' + lit.title + '"...', 'پی ڈی ایف تیار ہو رہی ہے...'));
        return;
      } catch (_) {}
    }

    try {
      var oldFrame = document.getElementById('ae-wz-print-frame');
      if (oldFrame) oldFrame.remove();
      var frame = document.createElement('iframe');
      frame.id = 'ae-wz-print-frame';
      frame.setAttribute('aria-hidden', 'true');
      frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;opacity:0.001;pointer-events:none;';
      document.body.appendChild(frame);
      var cleanupFrame = function () {
        try { if (frame && frame.parentNode) frame.parentNode.removeChild(frame); } catch (_) {}
      };
      frame.onload = function () {
        try {
          var cw = frame.contentWindow;
          if (!cw) { cleanupFrame(); return; }
          if (typeof cw.addEventListener === 'function') {
            cw.addEventListener('afterprint', cleanupFrame, { once: true });
          }
          var doc = frame.contentDocument;
          var ready = (doc && doc.fonts && doc.fonts.ready) ? doc.fonts.ready : Promise.resolve();
          ready.then(function () {
            setTimeout(function () {
              try { cw.focus(); cw.print(); } catch (_) {}
              setTimeout(cleanupFrame, 60000);
            }, 120);
          });
        } catch (_) { cleanupFrame(); }
      };
      frame.srcdoc = html;
      toast(t('Opening Print / PDF for "' + lit.title + '"', 'پرنٹ / پی ڈی ایف کھل رہا ہے'));
    } catch (_) {
      var printArea = document.getElementById('ae-wz-print-area');
      if (!printArea && document.body) {
        printArea = document.createElement('div');
        printArea.id = 'ae-wz-print-area';
        printArea.className = 'aewz-print-area';
        document.body.appendChild(printArea);
      }
      if (printArea) {
        var match = html.match(/<main class="wz-sheet">[\s\S]*<\/main>/);
        printArea.innerHTML = match ? match[0] : '';
      }
      var removePrintCls = function () {
        try { if (document.body) document.body.classList.remove('aewz-printing'); } catch (__) {}
        if (printArea) printArea.innerHTML = '';
      };
      try {
        if (document.body) document.body.classList.add('aewz-printing');
        if (typeof global.addEventListener === 'function') {
          global.addEventListener('afterprint', removePrintCls, { once: true });
        }
        global.print();
        setTimeout(removePrintCls, 1500);
      } catch (__) {
        removePrintCls();
        toast(t('Print unavailable on this device.', 'اس ڈیوائس پر پرنٹ دستیاب نہیں۔'));
      }
    }
  }

  function formatWazifaPlainText(lit) {
    var sched = SCHEDULE_TAGS.filter(function (s) { return s.id === lit.schedule; })[0];
    var lines = [
      '* ' + lit.title + (lit.title_ur ? ' · ' + lit.title_ur : ''),
      (sched && sched.id !== 'anytime') ? ('Schedule: ' + sched.label) : '',
      lit.intro ? lit.intro : '',
      '--------------------'
    ].filter(Boolean);
    (lit.verses || []).forEach(function (v, i) {
      var rep = parseInt(v.repeat, 10) || 1;
      var tClean = stripRepeatSuffix(v.title) || (v.surah ? (v.surah_name + ' ' + v.surah + ':' + v.ayah_display) : 'Dua');
      lines.push((i + 1) + '. ' + tClean + (rep > 1 ? (' (' + rep + 'x)') : ''));
      if (v.note) lines.push('Note: ' + v.note);
      if (v.bismillah || v.bismillahMode === 'each_cycle' || v.bismillahMode === 'once') {
        lines.push('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ');
      }
      if (v.arabic) lines.push(v.arabic);
      if (v.transliteration) lines.push(v.transliteration);
      if (v.translation_ur) lines.push(v.translation_ur);
      if (v.translation_en) lines.push(v.translation_en);
      lines.push('');
    });
    lines.push('- Prepared with Al-Ehsan Offline');
    return lines.join('\n').trim();
  }

  function shareWazifaText(slug) {
    var lit = getLitanyBySlug(slug);
    if (!lit || !Array.isArray(lit.verses) || !lit.verses.length) return;
    var fullTxt = formatWazifaPlainText(lit);
    if (global.AndroidBridge && typeof global.AndroidBridge.shareText === 'function') {
      try {
        if (global.AndroidBridge.shareText(lit.title || 'Al-Ehsan', fullTxt) !== false) return;
      } catch (_) {}
    }
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title: lit.title, text: fullTxt }).catch(function () {
        if (global.AE && typeof global.AE.copyText === 'function') global.AE.copyText(fullTxt, lit.title);
      });
      return;
    }
    if (global.AE && typeof global.AE.copyText === 'function') {
      global.AE.copyText(fullTxt, lit.title);
    }
  }

  function copyWazifaText(slug) {
    var lit = getLitanyBySlug(slug);
    if (!lit || !Array.isArray(lit.verses) || !lit.verses.length) return;
    var fullTxt = formatWazifaPlainText(lit);
    if (global.AE && typeof global.AE.copyText === 'function') {
      global.AE.copyText(fullTxt, lit.title);
    }
  }

  function exportSingleJson(slug) {
    var lit = getLitanyBySlug(slug);
    if (!lit) return;
    var payload = { schema: 'deen_custom_litany_v1', exportedAt: new Date().toISOString(), litany: lit };
    var json = JSON.stringify(payload, null, 2);
    var safeName = (lit.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || lit.slug) + '.json';
    if (global.AndroidBridge && typeof global.AndroidBridge.exportBackupJson === 'function') {
      try {
        global.AndroidBridge.exportBackupJson(json, safeName);
        toast(t('Exported "' + lit.title + '"', '"' + lit.title + '" برآمد ہو گیا'));
        return;
      } catch (_) {}
    }
    try {
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = safeName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
      toast(t('Downloaded "' + safeName + '"', '"' + safeName + '" ڈاؤن لوڈ ہو گیا'));
    } catch (_) {
      toast(t('Could not save backup file.', 'وظیفہ فائل محفوظ نہیں ہو سکی۔'));
    }
  }

  function importSingleJson(rawJson) {
    try {
      var rawStr = String(rawJson || '');
      if (rawStr.length > MAX_IMPORT_BYTES) {
        toast(t('Wazifa file exceeds 2 MB safety limit.', 'فائل 2MB کی حد سے بڑی ہے۔'));
        return { ok: false };
      }
      var parsed = JSON.parse(rawStr);
      var lit = (parsed && parsed.schema === 'deen_custom_litany_v1' && parsed.litany) ? parsed.litany : parsed;
      if (!lit || typeof lit !== 'object' || Array.isArray(lit) || typeof lit.title !== 'string' || !lit.title.trim() || !Array.isArray(lit.verses) || !lit.verses.length) {
        toast(t('Invalid backup file.', 'درست وظیفہ فائل نہیں ہے۔'));
        return { ok: false };
      }
      var now = Date.now();
      var slug = makeUniqueCustomSlug();
      var validSched = SCHEDULE_TAGS.some(function (s) { return s.id === lit.schedule; }) ? lit.schedule : 'anytime';
      var safeVerses = lit.verses.slice(0, MAX_IMPORT_STEPS).filter(function (v) {
        return v && typeof v === 'object' && !Array.isArray(v) && (Number(v.surah) > 0 || (typeof v.arabic === 'string' && v.arabic.trim()) || (typeof v.title === 'string' && v.title.trim()));
      }).map(function (v, i) {
        return normalizeStepItem({
          index: i,
          stepKind: v.stepKind,
          title: String(v.title || ('Step ' + (i + 1))).slice(0, 180),
          title_ur: typeof v.title_ur === 'string' ? v.title_ur.slice(0, 180) : '',
          source_note: typeof v.source_note === 'string' ? v.source_note.slice(0, 240) : '',
          surah: Number(v.surah) || 0,
          surah_name: String(v.surah_name || '').slice(0, 80),
          surah_name_ar: String(v.surah_name_ar || '').slice(0, 80),
          ayah_start: Number(v.ayah_start) || 0,
          ayah_end: Number(v.ayah_end) || 0,
          ayah_display: String(v.ayah_display || '').slice(0, 40),
          repeat: clampRepeat(v.repeat, 1),
          repeatMode: v.repeatMode === 'per_ayah' ? 'per_ayah' : 'whole_cycle',
          bismillahMode: v.bismillahMode,
          bismillah: Boolean(v.bismillah),
          arabic: String(v.arabic || '').slice(0, 60000),
          transliteration: String(v.transliteration || '').slice(0, 60000),
          translation_ur: String(v.translation_ur || '').slice(0, 60000),
          translation_en: String(v.translation_en || '').slice(0, 60000),
          note: String(v.note || '').slice(0, 1200),
          tafseer: String(v.tafseer || '').slice(0, 12000),
          virtue: String(v.virtue || '').slice(0, 12000),
          audio_url: sanitizeAudioUrl(v.audio_url),
          audio_fallback: sanitizeAudioUrl(v.audio_fallback)
        });
      }).filter(Boolean);
      if (!safeVerses.length) {
        toast(t('Backup file contains no valid steps.', 'فائل میں کوئی درست مرحلہ موجود نہیں۔'));
        return { ok: false };
      }

      var clean = {
        slug: slug,
        isCustom: true,
        title: String(lit.title).slice(0, 140),
        title_ur: String(lit.title_ur || '').slice(0, 140),
        schedule: validSched,
        intro: String(lit.intro || '').slice(0, 1200),
        verses: safeVerses,
        verses_count: safeVerses.length,
        createdAt: now,
        updatedAt: now
      };
      store.litanies.unshift(clean);
      saveStore();
      renderStudio();
      toast(t('Imported "' + clean.title + '" (' + clean.verses.length + ' steps)', '"' + (clean.title_ur || clean.title) + '" درآمد ہو گیا (' + clean.verses.length + ' مراحل)'));
      return { ok: true, litany: clean };
    } catch (_) {
      toast(t('Could not read backup file.', 'وظیفہ فائل پڑھی نہیں جا سکی۔'));
      return { ok: false };
    }
  }

  function triggerImportJsonFile() {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.style.display = 'none';
    inp.addEventListener('change', function () {
      var file = inp.files && inp.files[0];
      inp.remove();
      if (!file) return;
      if (file.size > MAX_IMPORT_BYTES) {
        toast(t('File exceeds 2 MB limit.', 'فائل 2MB کی حد سے بڑی ہے۔'));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () { importSingleJson(reader.result); };
      reader.onerror = function () { toast(t('Could not read file.', 'فائل پڑھی نہیں جا سکی۔')); };
      reader.readAsText(file);
    });
    document.body.appendChild(inp);
    inp.click();
  }

  /* ==========================================================================
     DRAFT & TEMPLATE OPERATIONS
     ========================================================================== */
  function resetDraft(existingLitany, opts) {
    draftLoadToken++;
    var skipSaved = Boolean(opts && opts.skipSavedDraft);
    closeStepSheet();
    if (existingLitany) {
      draft = {
        editSlug: existingLitany.slug,
        title: existingLitany.title || '',
        title_ur: existingLitany.title_ur || '',
        intro: existingLitany.intro || '',
        schedule: existingLitany.schedule || 'anytime',
        detailsOpen: false,
        restoredFromDraft: false,
        items: (existingLitany.verses || []).map(normalizeStepItem).filter(Boolean)
      };
    } else {
      var saved = skipSaved ? null : loadSavedDraftSnapshot();
      draft = {
        editSlug: null,
        title: (saved && saved.title) || '',
        title_ur: (saved && saved.title_ur) || '',
        intro: (saved && saved.intro) || '',
        schedule: (saved && saved.schedule) || 'anytime',
        detailsOpen: false,
        restoredFromDraft: Boolean(saved && (saved.title || (saved.items && saved.items.length))),
        items: (saved && Array.isArray(saved.items)) ? saved.items.map(normalizeStepItem).filter(Boolean) : []
      };
    }
  }

  function syncDraftHeaderInputs() {
    var root = studioView.container;
    if (!root) return;
    var tEl = root.querySelector('#aewz-bld-title');
    var tuEl = root.querySelector('#aewz-bld-title-ur');
    var inEl = root.querySelector('#aewz-bld-intro');
    if (tEl) draft.title = tEl.value;
    if (tuEl) draft.title_ur = tuEl.value;
    if (inEl) draft.intro = inEl.value;
    persistDraftSnapshot();
  }

  function addSurahSelectionToDraft(sId, a1, a2, opts) {
    syncDraftHeaderInputs();
    var myTok = draftLoadToken;
    return fetchSurahVerses(sId, a1, a2).then(function (res) {
      if (myTok !== draftLoadToken) return false;
      if (!res.ok || !res.verses || !res.verses.length) {
        toast(res.error || t('Unable to load selected ayah.', 'منتخب آیت لوڈ نہیں ہو سکی۔'));
        return false;
      }
      var o = opts || {};
      draft.items.push(buildRangeItem(res.verses, o));
      persistDraftSnapshot();
      renderStudio({ scrollToNewStep: true });
      var meta = getSurahMeta(sId);
      var rep = clampRepeat(o.repeat, 1);
      toast(t(
        'Added ' + meta.nameEn + ' (' + sId + ':' + a1 + (a2 > a1 ? ('-' + a2) : '') + ')' + (rep > 1 ? (' · ' + rep + 'x') : ''),
        'سورۃ ' + meta.nameAr + ' (' + sId + ':' + a1 + (a2 > a1 ? ('-' + a2) : '') + ') شامل ہو گئی'
      ));
      return true;
    });
  }

  function loadWazifaTemplate(tplId, opts) {
    var tpl = null;
    for (var i = 0; i < WAZIFA_TEMPLATES.length; i++) {
      if (WAZIFA_TEMPLATES[i].id === tplId) { tpl = WAZIFA_TEMPLATES[i]; break; }
    }
    if (!tpl || !wsVis('studio_templates') || (tpl.fid && !wsVis(tpl.fid))) return Promise.resolve(false);
    if (!wsVis('studio_tab_builder')) {
      toast(t('Wazifa Builder is currently unavailable.', 'وظیفہ ساز اس وقت دستیاب نہیں ہے۔'));
      return Promise.resolve(false);
    }
    var myTok = ++draftLoadToken;
    var append = Boolean(opts && opts.append);
    var builtItems = [];
    var failedAyah = false;

    var chain = Promise.resolve();
    tpl.steps.forEach(function (st) {
      chain = chain.then(function () {
        if (myTok !== draftLoadToken || failedAyah) return;
        if (st.type === 'preset') {
          var p = findDuaPreset(st.id);
          if (p) builtItems.push(presetToVerseObj(p, { rep: st.rep, title: st.title, note: st.note }));
          return;
        }
        if (st.type === 'ayah') {
          return fetchSurahVerses(st.s, st.a1, st.a2).then(function (res) {
            if (myTok !== draftLoadToken) return;
            if (res && res.ok && res.verses && res.verses.length) {
              builtItems.push(buildRangeItem(res.verses, {
                repeat: st.rep || 1,
                repeatMode: st.repeatMode || 'whole_cycle',
                bismillahMode: st.bismillahMode,
                note: st.note || ''
              }));
            } else {
              failedAyah = true;
            }
          });
        }
      });
    });

    return chain.then(function () {
      if (myTok !== draftLoadToken) return false;
      if (failedAyah || !builtItems.length) {
        toast(t('Could not load all Quran verses offline. Connect once or download the Quran pack.', 'تمام قرآنی آیات آف لائن لوڈ نہیں ہو سکیں۔ انٹرنیٹ سے جڑیں یا آف لائن پیک ڈاؤن لوڈ کریں۔'));
        return false;
      }
      if (!append) {
        draft.editSlug = null;
        draft.title = tpl.title;
        draft.title_ur = tpl.title_ur || '';
        draft.intro = tpl.intro || '';
        draft.schedule = tpl.schedule || 'anytime';
        draft.items = builtItems;
      } else {
        if (!draft.title.trim()) {
          draft.title = tpl.title;
          draft.title_ur = tpl.title_ur || '';
        }
        draft.items = draft.items.concat(builtItems);
      }
      closeStepSheet();
      setStudioTab('builder');
      persistDraftSnapshot();
      renderStudio();
      var dispTitle = wsTitle(tpl.fid, tpl.title, tpl.title_ur);
      toast(t(
        'Loaded "' + dispTitle + '" (' + draft.items.length + ' steps)',
        '"' + dispTitle + '" لوڈ ہو گیا (' + draft.items.length + ' مراحل)'
      ));
      return true;
    });
  }

  function wrapDraftWithDurood() {
    syncDraftHeaderInputs();
    var p = findDuaPreset('durood_ibrahimi');
    if (!p) return;
    var firstIsDurood = draft.items.length > 0 && /durood|صَلِّ عَلٰى مُحَمَّدٍ/i.test((draft.items[0].title || '') + ' ' + (draft.items[0].arabic || ''));
    var lastIsDurood = draft.items.length > 1 && /durood|صَلِّ عَلٰى مُحَمَّدٍ/i.test((draft.items[draft.items.length - 1].title || '') + ' ' + (draft.items[draft.items.length - 1].arabic || ''));
    var added = 0;
    if (!firstIsDurood) {
      draft.items.unshift(presetToVerseObj(p, { rep: 1, title: 'Opening Durood Sharif' }));
      added++;
    }
    if (!lastIsDurood) {
      draft.items.push(presetToVerseObj(p, { rep: 1, title: 'Closing Durood Sharif' }));
      added++;
    }
    persistDraftSnapshot();
    renderStudio();
    toast(added
      ? t('Added Opening & Closing Durood Sharif', 'اول و آخر درود شریف شامل ہو گیا')
      : t('Already wrapped with Opening & Closing Durood', 'اول و آخر درود شریف پہلے سے شامل ہے'));
  }

  function saveDraftLitany(mode) {
    syncDraftHeaderInputs();
    var title = String(draft.title || '').trim();
    if (!title) {
      toast(t('Please enter a name for your Wazifa.', 'براہ کرم اپنے وظیفے کا نام درج کریں۔'));
      var inp = studioView.container && studioView.container.querySelector('#aewz-bld-title');
      if (inp) {
        inp.focus();
        inp.classList.add('is-invalid');
        setTimeout(function () { inp.classList.remove('is-invalid'); }, 1200);
      }
      return null;
    }
    if (!draft.items.length) {
      toast(t('Please add at least 1 step first.', 'براہ کرم کم از کم 1 مرحلہ شامل کریں۔'));
      return null;
    }

    var now = Date.now();
    var slug = draft.editSlug || makeUniqueCustomSlug();
    var normalizedVerses = draft.items.map(function (v, idx) {
      return Object.assign({}, normalizeStepItem(v), { index: idx });
    });
    var obj = {
      slug: slug,
      isCustom: true,
      title: title,
      title_ur: String(draft.title_ur || '').trim(),
      schedule: draft.schedule || 'anytime',
      intro: String(draft.intro || '').trim() || ('Custom Wazifa (' + normalizedVerses.length + ' steps)'),
      createdAt: now,
      updatedAt: now,
      verses_count: normalizedVerses.length,
      verses: normalizedVerses
    };

    var existingIdx = -1;
    for (var i = 0; i < store.litanies.length; i++) {
      if (store.litanies[i].slug === slug) { existingIdx = i; break; }
    }
    if (existingIdx >= 0) {
      obj.createdAt = store.litanies[existingIdx].createdAt || now;
      store.litanies[existingIdx] = obj;
    } else {
      store.litanies.unshift(obj);
    }
    saveStore();
    clearSavedDraftSnapshot();
    resetDraft(null, { skipSavedDraft: true });
    setStudioTab('manager');
    renderStudio();
    haptic('success');
    toast(t(
      'Saved "' + title + '" (' + normalizedVerses.length + ' steps)',
      '"' + (obj.title_ur || title) + '" (' + normalizedVerses.length + ' مراحل) محفوظ ہو گیا'
    ));

    if (mode === 'play' && wsVis('studio_theater')) {
      playWazifa(obj, { resumeFromCheckpoint: false });
    }
    return obj;
  }

  function duplicateLitany(slug) {
    var orig = getLitanyBySlug(slug);
    if (!orig) return null;
    var now = Date.now();
    var copy = JSON.parse(JSON.stringify(orig));
    copy.slug = makeUniqueCustomSlug();
    copy.title = orig.title + ' (Copy)';
    copy.createdAt = now;
    copy.updatedAt = now;
    store.litanies.unshift(copy);
    saveStore();
    renderStudio();
    toast(t('Duplicated "' + orig.title + '"', '"' + (orig.title_ur || orig.title) + '" کی نقل بن گئی'));
    return copy;
  }

  function deleteLitany(slug) {
    var orig = getLitanyBySlug(slug);
    if (!orig) return;
    if (pendingDeleteSlug !== slug) {
      pendingDeleteSlug = slug;
      if (pendingDeleteTimer) clearTimeout(pendingDeleteTimer);
      pendingDeleteTimer = setTimeout(function () {
        pendingDeleteSlug = null;
        pendingDeleteTimer = null;
        renderStudio();
      }, 5000);
      toast(t('Tap Delete again within 5s to confirm removing "' + orig.title + '"', 'حذف کرنے کی تصدیق کے لیے 5 سیکنڈ میں دوبارہ ٹیپ کریں'));
      renderStudio();
      return;
    }
    pendingDeleteSlug = null;
    if (pendingDeleteTimer) { clearTimeout(pendingDeleteTimer); pendingDeleteTimer = null; }
    if (runtime.active && runtime.plan && runtime.plan.slug === slug) {
      stopPlayback();
    }
    if (draft.editSlug === slug) {
      draft.editSlug = null;
      draftLoadToken++;
    }
    if (studioView.readSlug === slug) {
      studioView.readSlug = null;
      studioView.readCounts = {};
      if (studioView.tab === 'read') setStudioTab('manager');
    }
    store.litanies = store.litanies.filter(function (x) { return x.slug !== slug; });
    delete store.tracking[slug];
    deleteAllReadCountsForSlug(slug);
    clearCheckpoint(slug);
    saveStore();
    renderStudio();
    toast(t('Deleted "' + orig.title + '"', '"' + (orig.title_ur || orig.title) + '" حذف ہو گیا'));
  }

  /* ==========================================================================
     REPEAT STEPPER & SHARED BUILDER HELPERS
     ========================================================================== */
  function renderRepeatStepperHtml(opts) {
    var val = clampRepeat(opts.value, 1);
    var labelHtml = opts.label
      ? '<label class="aewz-field-lbl"' + (opts.inputId ? (' for="' + esc(opts.inputId) + '"') : '') + '>' + esc(opts.label) + '</label>'
      : '';
    var inputAttr = opts.dataAttr ? (opts.dataAttr + '="' + esc(opts.dataVal || '1') + '"') : '';
    var stepAttr = opts.stepAttr || '';
    var compactCls = opts.compact ? ' is-compact' : '';
    return '<div class="aewz-rep-field' + compactCls + '">' +
      labelHtml +
      '<div class="aewz-stepper' + compactCls + '" role="group" aria-label="' + esc(opts.ariaLabel || t('Repeat count', 'تعدادِ تکرار')) + '">' +
        '<button type="button" class="aewz-step-btn" ' + stepAttr + '="' + esc((opts.stepPrefix || '') + '-1') + '" aria-label="' + esc(t('Decrease', 'کم کریں')) + '"' + (val <= 1 ? ' disabled' : '') + '>' + mIcon('remove') + '</button>' +
        '<div class="aewz-step-in-wrap">' +
          '<input type="number" ' + (opts.inputId ? ('id="' + esc(opts.inputId) + '"') : '') + ' class="aewz-step-input" ' + inputAttr + ' inputmode="numeric" pattern="[0-9]*" min="1" max="' + MAX_CUSTOM_REPEAT + '" value="' + val + '" aria-label="' + esc(opts.ariaLabel || t('Repeat count', 'تعدادِ تکرار')) + '">' +
          '<span class="aewz-step-suffix" aria-hidden="true">x</span>' +
        '</div>' +
        '<button type="button" class="aewz-step-btn" ' + stepAttr + '="' + esc((opts.stepPrefix || '') + '1') + '" aria-label="' + esc(t('Increase', 'بڑھائیں')) + '"' + (val >= MAX_CUSTOM_REPEAT ? ' disabled' : '') + '>' + mIcon('add') + '</button>' +
      '</div>' +
    '</div>';
  }

  function getStepSubtitle(it, ur) {
    var sid = Number(it.surah) || 0;
    var a1 = Number(it.ayah_start) || 0;
    var a2 = Number(it.ayah_end || a1) || 0;
    var hasAudio = Boolean(sanitizeAudioUrl(it.audio_url) || resolveTaleemAudioUrl(it.arabic) || (sid > 0 && a1 > 0));
    if (it.stepKind === 'tasmiyah') return ur ? 'تسمیہ · قاری آڈیو شامل' : 'Tasmiyah · Qari Audio';
    if (it.stepKind === 'ta_awwuz' || it.stepKind === 'ta_awwuz_tasmiyah') return ur ? 'آغازِ تلاوت · قاری آڈیو شامل' : 'Opening · Qari Audio';
    if (it.stepKind === 'durood') return hasAudio ? (ur ? 'درود شریف · قاری آڈیو شامل' : 'Durood · Qari Audio') : (ur ? 'درود شریف' : 'Durood Sharif');
    if (sid > 0 && a1 > 0) {
      var cnt = Math.max(1, a2 - a1 + 1);
      var rangeStr = a2 > a1 ? (sid + ':' + a1 + '-' + a2) : (sid + ':' + a1);
      return ur ? (rangeStr + ' · ' + cnt + ' آیات') : (rangeStr + ' · ' + cnt + (cnt === 1 ? ' Ayah' : ' Ayahs'));
    }
    return hasAudio ? (ur ? 'ذکر / دعا · آڈیو شامل' : 'Zikr / Dua · Qari Audio') : (ur ? 'ذکر / دعا' : 'Zikr / Dua');
  }

  function getBismillahPillMeta(it, ur) {
    var sid = Number(it.surah) || 0;
    if (!sid || it.stepKind === 'tasmiyah') return null;
    if (sid === 1) return { clickable: false, label: ur ? 'بسم اللہ: آیت 1' : 'Bismillah: Ayah 1', tone: 'muted' };
    if (sid === 9) return { clickable: false, label: ur ? 'بغیر بسم اللہ (التوبہ)' : 'No Bismillah (At-Tawbah)', tone: 'muted' };
    var mode = sanitizeBismillahMode(sid, it.bismillahMode, it.ayah_start, it.stepKind);
    if (mode === 'each_cycle') return { clickable: true, label: ur ? 'بسم اللہ: ہر چکر' : 'Bismillah: Each', tone: 'active' };
    if (mode === 'once') return { clickable: true, label: ur ? 'بسم اللہ: ایک بار' : 'Bismillah: Once', tone: 'soft' };
    return { clickable: true, label: ur ? 'بسم اللہ: بند' : 'Bismillah: Off', tone: 'off' };
  }

  /* ==========================================================================
     STUDIO INLINE RENDERING (HERO + MANAGER + BUILDER + READ MODE)
     ========================================================================== */
  function renderHeroHtml(ur, activeTab) {
    var tabNow = activeTab || studioView.tab;
    var visTabs = wsVisibleTabs();
    var visTpls = wsVisibleTemplates();
    var isBuilder = tabNow === 'builder';
    var isRead = tabNow === 'read';
    var heading = isBuilder
      ? (draft.editSlug ? t('Edit Wazifa', 'وظیفہ ترمیم کریں') : t('Wazifa Builder', 'وظیفہ ساز'))
      : (isRead ? t('Read Wazifa', 'وظیفہ تلاوت') : t('Wazifa Studio', 'وظیفہ اسٹوڈیو'));
    var sub = t(
      'Build and listen to your personal Wazaif',
      'اپنے ذاتی وظائف بنائیں اور سنیں'
    );
    var tplPillHtml = visTpls.length
      ? '<button type="button" class="aewz-tpl-pill" data-aewz-act="open-templates">' +
          mIcon('auto_awesome') + '<span>' + esc(wsTemplatesBtnLabel(visTpls.length)) + '</span>' +
        '</button>'
      : '';
    var tabsHtml = visTabs.length
      ? '<div class="aewz-tabs" role="tablist" aria-label="' + esc(t('Wazifa Studio tabs', 'وظیفہ اسٹوڈیو')) + '"' +
          (visTabs.length !== 2 ? ' style="grid-template-columns:repeat(' + visTabs.length + ',minmax(0,1fr));"' : '') + '>' +
          visTabs.map(function (tb) {
            var isMgr = tb.key === 'manager';
            var isAct = isMgr ? (tabNow === 'manager' || tabNow === 'read') : isBuilder;
            return '<button type="button" class="aewz-tab' + (isAct ? ' active' : '') + '" role="tab" aria-selected="' + isAct + '" data-aewz-tab="' + tb.key + '">' +
              mIcon(tb.icon) +
              '<span>' + esc(wsTitle(tb.fid, tb.en, tb.ur)) + '</span>' +
              (isMgr ? '<span class="aewz-count-pill">' + store.litanies.length + '</span>' : '') +
            '</button>';
          }).join('') +
        '</div>'
      : '';
    return (
      '<header class="aewz-hero">' +
        '<div class="aewz-hero-ornament" aria-hidden="true">' + HERO_SHAMSA_SVG + '</div>' +
        '<div class="aewz-hero-top">' +
          '<div class="aewz-hero-copy">' +
            '<h3 class="aewz-hero-title' + (ur ? ' ae-ur' : '') + '">' + esc(heading) + '</h3>' +
            '<div class="aewz-hero-sub' + (ur ? ' ae-ur' : '') + '">' + esc(sub) + '</div>' +
          '</div>' +
          tplPillHtml +
        '</div>' +
        tabsHtml +
      '</header>'
    );
  }

  function renderStudioUnavailableHtml(ur) {
    return (
      '<section class="aewz-manager">' +
        '<div class="aewz-empty">' +
          '<div class="aewz-empty-medallion" aria-hidden="true">' + TPL_MEDALLION_SVGS.shield + '</div>' +
          '<h4 class="aewz-empty-title' + (ur ? ' ae-ur' : '') + '">' + esc(t('Wazifa Studio Unavailable', 'وظیفہ اسٹوڈیو دستیاب نہیں')) + '</h4>' +
          '<p class="aewz-empty-desc' + (ur ? ' ae-ur' : '') + '">' + esc(t('No Wazifa Studio tabs are active right now. Please check back later.', 'اس وقت وظیفہ اسٹوڈیو کا کوئی ٹیب فعال نہیں ہے۔ براہ کرم بعد میں دوبارہ دیکھیں۔')) + '</p>' +
        '</div>' +
      '</section>'
    );
  }

  function renderManagerHtml(ur) {
    var showBuilder = wsVis('studio_tab_builder');
    var showTheater = wsVis('studio_theater');
    var visTpls = wsVisibleTemplates();
    var firstTpl = visTpls.length ? visTpls[0] : null;
    var firstTplTitle = firstTpl ? wsTitle(firstTpl.fid, firstTpl.title, firstTpl.title_ur) : '';
    var doneTodayCnt = 0;
    var totalRecs = 0;
    for (var i = 0; i < store.litanies.length; i++) {
      var tr = getTrackingStats(store.litanies[i].slug);
      if (tr.doneToday) doneTodayCnt++;
      totalRecs += tr.totalCompletions;
    }

    var emptyCtasHtml = '';
    if (firstTpl && showBuilder) {
      emptyCtasHtml += '<button type="button" class="aewz-btn-pri" data-aewz-tpl="' + esc(firstTpl.id) + '">' + mIcon('auto_awesome') + '<span>' + esc(t('Start with ' + firstTplTitle, firstTplTitle + ' لوڈ کریں')) + '</span></button>';
    } else if (showBuilder) {
      emptyCtasHtml += '<button type="button" class="aewz-btn-pri" data-aewz-act="new-wazifa">' + mIcon('add_circle') + '<span>' + esc(t('Create Wazifa', 'نیا وظیفہ')) + '</span></button>';
    }
    if (visTpls.length) {
      emptyCtasHtml += '<button type="button" class="aewz-btn-sec" data-aewz-act="open-templates">' + esc(t('Browse ' + visTpls.length + ' Template' + (visTpls.length === 1 ? '' : 's'), 'تمام ' + visTpls.length + ' تیار وظائف دیکھیں')) + '</button>';
    }

    var cardsHtml = store.litanies.length
      ? store.litanies.map(function (l) {
          var tr = getTrackingStats(l.slug);
          var stats = computeQueueStats(l.verses);
          var durLabel = formatEstDuration(stats.estSeconds, ur);
          var schedObj = SCHEDULE_TAGS.filter(function (s) { return s.id === l.schedule; })[0];
          var hasSched = Boolean(schedObj && schedObj.id !== 'anytime');
          var cp = getCheckpointInfo(l.slug, l);
          var isDelConfirm = pendingDeleteSlug === l.slug;

          return '<article class="aewz-card' + (tr.doneToday ? ' is-done' : '') + '">' +
            '<div class="aewz-card-top">' +
              '<div class="aewz-card-title-col">' +
                (ur && l.title_ur
                  ? '<div class="aewz-card-title ae-ur" dir="rtl" lang="ur">' + esc(l.title_ur) + '</div><div class="aewz-card-title-sub">' + esc(l.title) + '</div>'
                  : '<div class="aewz-card-title">' + esc(l.title) + '</div>' + (l.title_ur ? '<div class="aewz-card-title-ur ae-ur" dir="rtl" lang="ur">' + esc(l.title_ur) + '</div>' : '')) +
              '</div>' +
              '<span class="aewz-status-pill' + (tr.doneToday ? ' is-done' : '') + '">' +
                mIcon(tr.doneToday ? 'check_circle' : 'radio_button_unchecked') +
                '<span>' + esc(tr.doneToday ? t('Done Today', 'آج مکمل') : t('Pending', 'باقی')) + '</span>' +
              '</span>' +
            '</div>' +
            '<div class="aewz-meta-row">' +
              '<span class="aewz-meta-pill">' + esc(ur ? (stats.count + ' مراحل · ' + stats.totalCycles + ' چکر · ' + durLabel) : (stats.count + ' Step' + (stats.count === 1 ? '' : 's') + ' · ' + stats.totalCycles + ' Cycles · ' + durLabel)) + '</span>' +
              (hasSched ? '<span class="aewz-meta-pill is-sched">' + mIcon(schedObj.icon) + '<span>' + esc(ur ? schedObj.label_ur : schedObj.label) + '</span></span>' : '') +
              '<span class="aewz-meta-pill">' + esc(ur ? ('مکمل: ' + tr.totalCompletions + 'x') : ('Done ' + tr.totalCompletions + 'x')) + '</span>' +
              '<span class="aewz-meta-pill">' + esc(ur ? ('تسلسل: ' + tr.streak + ' دن') : (tr.streak + 'd streak')) + '</span>' +
            '</div>' +
            (showTheater
              ? '<div class="aewz-play-row' + (cp ? ' has-resume' : '') + '">' +
                  '<button type="button" class="aewz-play-btn" data-aewz-play="' + esc(l.slug) + '">' +
                    mIcon('play_arrow') + '<span>' + esc(t('Play Wazifa', 'وظیفہ چلائیں')) + '</span>' +
                  '</button>' +
                  (cp ? '<button type="button" class="aewz-resume-pill" data-aewz-resume="' + esc(l.slug) + '">' +
                    mIcon('play_circle') +
                    '<span>' + esc(ur ? ('جاری: مرحلہ ' + cp.step + ' · چکر ' + cp.cycle + '/' + cp.totalCycles) : ('Resume Step ' + cp.step + ' · Cycle ' + cp.cycle + '/' + cp.totalCycles)) + '</span>' +
                  '</button>' : '') +
                '</div>'
              : '') +
            '<div class="aewz-tier-1"' + (!showBuilder ? ' style="grid-template-columns:repeat(auto-fit,minmax(108px,1fr));"' : '') + '>' +
              '<button type="button" class="aewz-tier-btn" data-aewz-read="' + esc(l.slug) + '">' + mIcon('menu_book') + '<span>' + esc(t('Read', 'پڑھیں')) + '</span></button>' +
              '<button type="button" class="aewz-tier-btn' + (tr.doneToday ? ' is-done' : '') + '" data-aewz-done="' + esc(l.slug) + '">' + mIcon('check_circle') + '<span>' + esc(tr.doneToday ? t('Done Today', 'آج مکمل') : t('Mark Done', 'مکمل نشان')) + '</span></button>' +
              '<button type="button" class="aewz-tier-btn" data-aewz-pdf="' + esc(l.slug) + '">' + mIcon('picture_as_pdf') + '<span>' + esc(t('Print / PDF', 'پرنٹ / PDF')) + '</span></button>' +
              (showBuilder ? '<button type="button" class="aewz-tier-btn" data-aewz-edit="' + esc(l.slug) + '">' + mIcon('edit') + '<span>' + esc(t('Edit', 'ترمیم')) + '</span></button>' : '') +
            '</div>' +
            '<div class="aewz-tier-2" role="toolbar" aria-label="' + esc(t('More actions', 'مزید اختیارات')) + '">' +
              '<button type="button" class="aewz-util-btn" data-aewz-share="' + esc(l.slug) + '">' + mIcon('share') + '<span>' + esc(t('Share', 'شیئر')) + '</span></button>' +
              '<button type="button" class="aewz-util-btn" data-aewz-copy="' + esc(l.slug) + '">' + mIcon('content_copy') + '<span>' + esc(t('Copy', 'کاپی')) + '</span></button>' +
              '<button type="button" class="aewz-util-btn" data-aewz-dup="' + esc(l.slug) + '">' + mIcon('library_add') + '<span>' + esc(t('Duplicate', 'نقل')) + '</span></button>' +
              '<button type="button" class="aewz-util-btn" data-aewz-export="' + esc(l.slug) + '">' + mIcon('download') + '<span>' + esc(t('Backup', 'بیک اپ')) + '</span></button>' +
              '<button type="button" class="aewz-util-btn is-danger' + (isDelConfirm ? ' is-confirm' : '') + '" data-aewz-del="' + esc(l.slug) + '">' + mIcon('delete') + '<span>' + esc(isDelConfirm ? t('Confirm?', 'تصدیق؟') : t('Delete', 'حذف')) + '</span></button>' +
            '</div>' +
          '</article>';
        }).join('')
      : '<div class="aewz-empty">' +
          '<div class="aewz-empty-medallion" aria-hidden="true">' + TPL_MEDALLION_SVGS.alam_nashrah + '</div>' +
          '<h4 class="aewz-empty-title' + (ur ? ' ae-ur' : '') + '">' + esc(t('No Custom Wazaif Saved Yet', 'ابھی کوئی ذاتی وظیفہ محفوظ نہیں')) + '</h4>' +
          '<p class="aewz-empty-desc' + (ur ? ' ae-ur' : '') + '">' + esc(
            showBuilder && visTpls.length
              ? t('Build a custom Wazifa or start from a template.', 'اپنا ذاتی وظیفہ بنائیں یا کسی تیار وظیفے سے شروع کریں۔')
              : (showBuilder
                  ? t('Build a custom Wazifa or import a backup file.', 'اپنا ذاتی وظیفہ بنائیں یا بیک اپ فائل درآمد کریں۔')
                  : t('Import a saved Wazifa backup file to begin.', 'شروع کرنے کے لیے محفوظ شدہ وظیفہ فائل درآمد کریں۔'))
          ) + '</p>' +
          (emptyCtasHtml ? '<div class="aewz-empty-ctas">' + emptyCtasHtml + '</div>' : '') +
        '</div>';

    return (
      '<section class="aewz-manager">' +
        '<div class="aewz-kpi-row">' +
          '<div class="aewz-kpi-card"><div class="aewz-kpi-val">' + store.litanies.length + '</div><div class="aewz-kpi-lbl">' + esc(wsTitle('studio_tab_manager', 'My Wazaif', 'میرے وظائف')) + '</div></div>' +
          '<div class="aewz-kpi-card"><div class="aewz-kpi-val">' + doneTodayCnt + '/' + store.litanies.length + '</div><div class="aewz-kpi-lbl">' + esc(t('Done Today', 'آج مکمل')) + '</div></div>' +
          '<div class="aewz-kpi-card"><div class="aewz-kpi-val">' + totalRecs + 'x</div><div class="aewz-kpi-lbl">' + esc(t('Total Recited', 'کل تلاوت')) + '</div></div>' +
        '</div>' +
        '<div class="aewz-action-row">' +
          (showBuilder ? '<button type="button" class="aewz-btn-pri" data-aewz-act="new-wazifa">' + mIcon('add_circle') + '<span>' + esc(t('Create Wazifa', 'نیا وظیفہ')) + '</span></button>' : '') +
          (visTpls.length ? '<button type="button" class="aewz-btn-sec" data-aewz-act="open-templates">' + mIcon('auto_awesome') + '<span>' + esc(wsTemplatesBtnLabel(visTpls.length)) + '</span></button>' : '') +
          '<button type="button" class="aewz-btn-sec" data-aewz-act="import-json">' + mIcon('file_upload') + '<span>' + esc(t('Import', 'درآمد')) + '</span></button>' +
        '</div>' +
        '<div class="aewz-card-list">' + cardsHtml + '</div>' +
      '</section>'
    );
  }

  function renderReadModeHtml(ur) {
    var lit = getLitanyBySlug(studioView.readSlug);
    if (!lit) {
      studioView.tab = 'manager';
      return renderManagerHtml(ur);
    }
    var showTheater = wsVis('studio_theater');
    var rec = global.AERecitation;
    var tr = getTrackingStats(lit.slug);
    var stats = computeQueueStats(lit.verses);
    var cp = getCheckpointInfo(lit.slug, lit);
    var verses = Array.isArray(lit.verses) ? lit.verses : [];
    var totalSteps = verses.length;
    var doneSteps = countCompletedReadSteps(lit);
    var progressPct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;
    var allDone = totalSteps > 0 && doneSteps >= totalSteps;
    var checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12.5 10 17.5 19 7"/></svg>';

    var stepsHtml = verses.map(function (v, idx) {
      var rep = Math.max(1, parseInt(v.repeat, 10) || 1);
      var cur = Math.min(rep, getStepReadCount(lit.slug, idx));
      var stepDone = cur >= rep;
      var stepNumLabel = String(idx + 1).padStart(2, '0');
      var rawTitle = (ur && v.title_ur)
        ? v.title_ur
        : (v.title || (v.surah ? ((v.surah_name || ('Surah ' + v.surah)) + ' (' + v.surah + ':' + (v.ayah_display || v.ayah_start) + ')') : t('Step ' + (idx + 1), 'مرحلہ ' + (idx + 1))));
      var titleClean = rec && typeof rec.cleanHeaderText === 'function'
        ? rec.stripLeadingStepNumber(rec.cleanHeaderText(rawTitle))
        : stripRepeatSuffix(rawTitle).replace(/^(?:step |قدم )?\d{1,4}[.):-]\s?/i, '').trim();
      if (!titleClean) titleClean = t('Step ' + (idx + 1), 'مرحلہ ' + (idx + 1));

      var rawSub = '';
      if (v.surah && v.stepKind !== 'tasmiyah') {
        rawSub = (v.surah_name || ('Surah ' + v.surah)) + ' · ' + v.surah + ':' + (v.ayah_display || v.ayah_start || '');
      }
      var subClean = (rawSub && rec && typeof rec.cleanSubtitleText === 'function')
        ? rec.cleanSubtitleText(rawSub, titleClean, idx + 1)
        : '';

      var showBism = Boolean(v.bismillah || v.bismillahMode === 'each_cycle' || v.bismillahMode === 'once');

      var layersHtml = rec && typeof rec.renderLayersHTML === 'function'
        ? rec.renderLayersHTML({
            tr: v.transliteration || '',
            en: v.translation_en || '',
            ur: v.translation_ur || '',
            repeat: rep
          })
        : (
            (v.transliteration ? '<div class="aewz-read-tr">' + esc(v.transliteration) + '</div>' : '') +
            (v.translation_en ? '<div class="aewz-read-en">' + esc(v.translation_en) + '</div>' : '') +
            (v.translation_ur ? '<div class="aewz-read-ur ae-ur" lang="ur" dir="rtl">' + esc(v.translation_ur) + '</div>' : '')
          );

      var cleanNote = stripAutoRepeatNote(v.note);
      var noteHtml = rec && typeof rec.renderScholarlyDisclosureHTML === 'function'
        ? rec.renderScholarlyDisclosureHTML({
            tafseer: v.tafseer || '',
            virtue: v.virtue || '',
            note: cleanNote,
            sourceNote: v.source_note || v.source || '',
            titleClean: titleClean
          })
        : (cleanNote ? '<div class="aewz-read-note">' + esc(cleanNote) + '</div>' : '');

      var playHereBtnHtml = showTheater
        ? '<button type="button" class="aewz-util-btn aewz-read-play-here" data-aewz-play-step="' + esc(lit.slug) + ':' + idx + '" aria-label="' + esc(t('Play from step ' + (idx + 1), 'مرحلہ ' + (idx + 1) + ' سے چلائیں')) + '">' +
            mIcon('play_arrow') + '<span>' + esc(t('Play Here', 'یہاں سے چلائیں')) + '</span>' +
          '</button>'
        : '';

      var dockHtml = rec && typeof rec.renderCounterDockHTML === 'function'
        ? rec.renderCounterDockHTML({
            key: String(idx),
            cur: cur,
            max: rep,
            checklist: true,
            audioBtnHTML: playHereBtnHtml,
            extraAttrs: 'data-aewz-read-dock="' + idx + '"'
          })
        : (
            '<div class="aewz-read-step-foot">' +
              '<button type="button" class="aewz-read-rep-pill' + (stepDone ? ' is-done' : '') + '" data-rec-cnt-action="' + (rep <= 1 ? 'toggle' : 'inc') + '" data-rec-cnt-key="' + idx + '">' +
                mIcon(stepDone ? 'check_circle' : 'touch_app') +
                '<span><bdi dir="ltr">' + esc(cur + ' / ' + rep) + '</bdi></span>' +
              '</button>' +
              playHereBtnHtml +
            '</div>'
          );

      return '<article class="ae-rec-card aewz-read-step' + (stepDone ? ' is-done' : '') + '" data-aewz-read-card="' + idx + '">' +
        '<div class="ae-rec-card-head">' +
          '<span class="ae-rec-medallion' + (stepDone ? ' is-done' : '') + '" data-rec-step-label="' + stepNumLabel + '" aria-hidden="true">' + (stepDone ? checkSvg : stepNumLabel) + '</span>' +
          '<div class="ae-rec-card-titles">' +
            '<h5 class="ae-rec-card-title' + (ur && v.title_ur ? ' ae-ur' : '') + '"' + (ur && v.title_ur ? ' dir="rtl" lang="ur"' : '') + '>' + esc(titleClean) + '</h5>' +
            (subClean ? '<p class="ae-rec-card-sub">' + esc(subClean) + '</p>' : '') +
          '</div>' +
        '</div>' +
        (showBism ? '<div class="aewz-read-bism ae-ar" lang="ar" dir="rtl">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</div>' : '') +
        (v.arabic ? '<div class="ae-rec-ar-well aewz-read-ar ae-ar" lang="ar" dir="rtl"><span class="ae-rec-ar-text">' + esc(v.arabic) + '</span></div>' : '') +
        layersHtml +
        noteHtml +
        dockHtml +
      '</article>';
    }).join('');

    var titleBlockHtml = (ur && lit.title_ur)
      ? '<h4 class="aewz-read-title ae-ur" dir="rtl" lang="ur">' + esc(lit.title_ur) + '</h4>' +
        '<div class="aewz-read-title-sub">' + esc(lit.title) + '</div>'
      : '<h4 class="aewz-read-title">' + esc(lit.title) + '</h4>' +
        (lit.title_ur ? '<div class="aewz-read-title-ur ae-ur" lang="ur" dir="rtl">' + esc(lit.title_ur) + '</div>' : '');

    var toolbarControlsHtml = rec && typeof rec.buildToolbarControlsHTML === 'function'
      ? '<div class="aewz-read-display-bar">' + rec.buildToolbarControlsHTML() + '</div>'
      : '';

    var progressUnit = t('steps completed', 'مراحل مکمل');
    var progressHtml = totalSteps > 0
      ? '<div class="ae-rec-progress aewz-read-progress" data-rec-progress="1" aria-live="polite" aria-atomic="true">' +
          '<div class="ae-rec-progress-track"><div class="ae-rec-progress-fill" style="width:' + progressPct + '%;"></div></div>' +
          '<div class="ae-rec-progress-label"><bdi dir="ltr">' + doneSteps + ' / ' + totalSteps + '</bdi> ' + esc(progressUnit) + '</div>' +
        '</div>'
      : '';

    var allDoneBannerHtml =
      '<div class="aewz-read-all-done" id="aewz-read-all-done"' + (allDone ? '' : ' hidden') + ' role="status" aria-live="polite" aria-atomic="true">' +
        '<div class="aewz-read-all-done-copy">' +
          '<div class="aewz-read-all-done-title">' + esc(t('Alhamdulillah · All Steps Completed', 'الحمد للہ · تمام مراحل مکمل ہو گئے')) + '</div>' +
          '<div class="aewz-read-all-done-sub">' + esc(tr.doneToday
            ? t('Logged as Done Today (' + tr.streak + 'd streak).', 'آج مکمل کے طور پر محفوظ ہو چکا ہے (' + tr.streak + ' دن تسلسل)۔')
            : t('Tap below to save today\'s completion.', 'آج کی تکمیل محفوظ کرنے کے لیے نیچے ٹیپ کریں۔')) + '</div>' +
        '</div>' +
        '<div class="aewz-read-all-done-actions">' +
          '<button type="button" class="aewz-btn-pri" data-aewz-done="' + esc(lit.slug) + '">' + mIcon('check_circle') + '<span>' + esc(tr.doneToday ? t('Log Again Today', 'آج دوبارہ محفوظ کریں') : t('Mark Done Today', 'آج مکمل نشان')) + '</span></button>' +
          '<button type="button" class="aewz-btn-sec" data-aewz-read-reset-all="' + esc(lit.slug) + '">' + mIcon('restart_alt') + '<span>' + esc(t('Reset Counters', 'گنتی ری سیٹ')) + '</span></button>' +
        '</div>' +
      '</div>';

    return (
      '<section class="aewz-read-view ae-rec-column" data-aewz-read-slug="' + esc(lit.slug) + '">' +
        '<div class="aewz-read-head">' +
          '<div class="aewz-read-head-top">' +
            '<button type="button" class="aewz-btn-sec aewz-read-back" data-aewz-tab="manager">' + mIcon(ur ? 'arrow_forward' : 'arrow_back') + '<span>' + esc(t('Back to My Wazaif', 'میرے وظائف پر واپس')) + '</span></button>' +
            toolbarControlsHtml +
          '</div>' +
          '<div class="aewz-read-title-wrap">' +
            titleBlockHtml +
            '<div class="aewz-read-meta">' + esc(formatLiveSummary(stats, ur)) + '</div>' +
          '</div>' +
          progressHtml +
          '<div class="aewz-read-bar">' +
            (showTheater ? '<button type="button" class="aewz-play-btn" data-aewz-play="' + esc(lit.slug) + '">' + mIcon('play_arrow') + '<span>' + esc(t('Play Wazifa', 'وظیفہ چلائیں')) + '</span></button>' : '') +
            (showTheater && cp ? '<button type="button" class="aewz-resume-pill" data-aewz-resume="' + esc(lit.slug) + '">' + mIcon('play_circle') + '<span>' + esc(t('Resume Step ' + cp.step + ' · Cycle ' + cp.cycle + '/' + cp.totalCycles, 'جاری: مرحلہ ' + cp.step + ' · چکر ' + cp.cycle + '/' + cp.totalCycles)) + '</span></button>' : '') +
            '<button type="button" class="aewz-tier-btn' + (tr.doneToday ? ' is-done' : '') + '" data-aewz-done="' + esc(lit.slug) + '">' + mIcon('check_circle') + '<span>' + esc(tr.doneToday ? t('Done Today', 'آج مکمل') : t('Mark Done', 'مکمل نشان')) + '</span></button>' +
            '<button type="button" class="aewz-tier-btn" data-aewz-pdf="' + esc(lit.slug) + '">' + mIcon('picture_as_pdf') + '<span>' + esc(t('PDF', 'پی ڈی ایف')) + '</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="aewz-read-list">' + stepsHtml + '</div>' +
        allDoneBannerHtml +
      '</section>'
    );
  }

  function renderBuilderStepCardHtml(it, i, totalLen, ur) {
    var safeRep = clampRepeat(it.repeat, 1);
    var sid = Number(it.surah) || 0;
    var a1 = Number(it.ayah_start) || 0;
    var a2 = Number(it.ayah_end || a1) || 0;
    var meta = sid > 0 ? getSurahMeta(sid) : null;
    var isMultiAyah = sid > 0 && a2 > a1 && it.stepKind !== 'tasmiyah';
    var isFullSurah = Boolean(meta && a1 === 1 && a2 === meta.total);
    var cleanTitle = stripRepeatSuffix(it.title) || (meta ? ('Surah ' + meta.nameEn) : ('Step ' + (i + 1)));
    var subtitle = getStepSubtitle(it, ur);
    var cleanNote = stripAutoRepeatNote(it.note);
    var bismMeta = getBismillahPillMeta(it, ur);
    var hasAudio = Boolean(sanitizeAudioUrl(it.audio_url) || resolveTaleemAudioUrl(it.arabic) || (sid > 0 && a1 > 0));

    var pillsHtml = '';
    if (isMultiAyah || bismMeta) {
      var repModeLabel = it.repeatMode === 'per_ayah'
        ? t('Per Ayah', 'ہر آیت')
        : (isFullSurah ? t('Full Surah ↻', 'مکمل سورۃ ↻') : t('Whole Range ↻', 'مکمل حصہ ↻'));
      pillsHtml = '<div class="aewz-step-pills">' +
        (isMultiAyah ? '<button type="button" class="aewz-pill' + (it.repeatMode !== 'per_ayah' ? ' is-primary' : '') + '" data-aewz-toggle-repmode="' + i + '">' +
          mIcon(it.repeatMode === 'per_ayah' ? 'repeat_one' : 'repeat') + '<span>' + esc(repModeLabel) + '</span></button>' : '') +
        (bismMeta ? (bismMeta.clickable
          ? '<button type="button" class="aewz-pill is-bism tone-' + bismMeta.tone + '" data-aewz-cycle-bism="' + i + '"><span>' + esc(bismMeta.label) + '</span></button>'
          : '<span class="aewz-pill is-static tone-' + bismMeta.tone + '">' + esc(bismMeta.label) + '</span>') : '') +
      '</div>';
    }

    return '<div class="aewz-timeline-item" data-aewz-step-idx="' + i + '">' +
      '<div class="aewz-rail" aria-hidden="true">' +
        '<span class="aewz-step-badge">' + (i + 1) + '</span>' +
        (i < totalLen - 1 ? '<span class="aewz-rail-line"></span>' : '') +
      '</div>' +
      '<article class="aewz-step-card">' +
        '<div class="aewz-step-head">' +
          '<div class="aewz-step-title-col">' +
            '<div class="aewz-step-title">' + esc(cleanTitle) + '</div>' +
            '<div class="aewz-step-sub">' + (hasAudio ? mIcon('volume_up', 'aewz-audio-ico') : '') + '<span>' + esc(subtitle) + '</span></div>' +
          '</div>' +
        '</div>' +
        (it.arabic ? '<div class="aewz-step-ar ae-ar" lang="ar" dir="rtl">' + esc(it.arabic.slice(0, 150)) + '</div>' : '') +
        (cleanNote ? '<div class="aewz-step-note">' + esc(cleanNote) + '</div>' : '') +
        pillsHtml +
        '<div class="aewz-step-foot">' +
          renderRepeatStepperHtml({
            compact: true,
            value: safeRep,
            dataAttr: 'data-aewz-qrep-in',
            dataVal: String(i),
            stepAttr: 'data-aewz-qrep-step',
            stepPrefix: i + ':',
            ariaLabel: t('Repeat count for step ' + (i + 1), 'مرحلہ ' + (i + 1) + ' کی تعداد')
          }) +
          '<div class="aewz-step-actions" role="toolbar">' +
            '<button type="button" class="aewz-act-btn" data-aewz-qmv="' + i + ':-1" title="' + esc(t('Move up', 'اوپر')) + '"' + (i === 0 ? ' disabled' : '') + '>' + mIcon('arrow_upward') + '</button>' +
            '<button type="button" class="aewz-act-btn" data-aewz-qmv="' + i + ':1" title="' + esc(t('Move down', 'نیچے')) + '"' + (i === totalLen - 1 ? ' disabled' : '') + '>' + mIcon('arrow_downward') + '</button>' +
            '<button type="button" class="aewz-act-btn" data-aewz-edit-step="' + i + '" title="' + esc(t('Edit step', 'ترمیم')) + '">' + mIcon('edit') + '</button>' +
            '<button type="button" class="aewz-act-btn" data-aewz-qdup="' + i + '" title="' + esc(t('Duplicate', 'نقل')) + '">' + mIcon('content_copy') + '</button>' +
            '<button type="button" class="aewz-act-btn is-danger" data-aewz-qdel="' + i + '" title="' + esc(t('Delete', 'حذف')) + '">' + mIcon('delete') + '</button>' +
          '</div>' +
        '</div>' +
      '</article>' +
    '</div>';
  }

  function renderBuilderHtml(ur) {
    var showTheater = wsVis('studio_theater');
    var visTpls = wsVisibleTemplates();
    var firstTpl = visTpls.length ? visTpls[0] : null;
    var firstTplTitle = firstTpl ? wsTitle(firstTpl.fid, firstTpl.title, firstTpl.title_ur) : '';
    var qStats = computeQueueStats(draft.items);
    var hasExtra = Boolean(draft.title_ur.trim() || draft.intro.trim() || (draft.schedule && draft.schedule !== 'anytime'));

    var draftBanner = (draft.restoredFromDraft && !draft.editSlug)
      ? '<div class="aewz-draft-pill">' +
          '<span class="aewz-draft-pill-txt">' + mIcon('history') + '<span>' + esc(t('Draft restored', 'مسودہ بحال ہو گیا')) + '</span></span>' +
          '<button type="button" class="aewz-link-btn" data-aewz-act="discard-draft">' + esc(t('Start Fresh', 'نیا شروع کریں')) + '</button>' +
        '</div>'
      : '';

    var zone1 = '<section class="aewz-name-card">' +
      '<div class="aewz-name-row">' +
        '<input type="text" id="aewz-bld-title" class="aewz-title-input" value="' + esc(draft.title) + '" placeholder="' + esc(t('Wazifa Name (e.g. Alam Nashrah 79x Wazifa)', 'وظیفے کا نام (مثلاً الم نشرح ۷۹ مرتبہ)')) + '" aria-label="' + esc(t('Wazifa Name', 'وظیفے کا نام')) + '">' +
        '<button type="button" class="aewz-details-toggle' + (draft.detailsOpen ? ' is-open' : '') + (hasExtra ? ' has-vals' : '') + '" data-aewz-act="toggle-details" aria-expanded="' + draft.detailsOpen + '">' +
          '<span>' + esc(t('Details', 'تفصیل')) + '</span>' + mIcon(draft.detailsOpen ? 'expand_less' : 'expand_more') +
        '</button>' +
      '</div>' +
      (draft.detailsOpen ? (
        '<div class="aewz-details-panel">' +
          '<div class="aewz-details-grid">' +
            '<input type="text" id="aewz-bld-title-ur" class="aewz-input ae-ur" dir="rtl" lang="ur" value="' + esc(draft.title_ur) + '" placeholder="' + esc(t('Optional Urdu title...', 'اردو عنوان (اختیاری)...')) + '">' +
            '<input type="text" id="aewz-bld-intro" class="aewz-input" value="' + esc(draft.intro) + '" placeholder="' + esc(t('Recitation intro or note (optional)...', 'نوٹ یا ہدایت (اختیاری)...')) + '">' +
          '</div>' +
          '<div class="aewz-sched-row" role="group" aria-label="' + esc(t('Schedule', 'تلاوت کا وقت')) + '">' +
            SCHEDULE_TAGS.map(function (s) {
              return '<button type="button" class="aewz-sched-pill' + ((draft.schedule || 'anytime') === s.id ? ' active' : '') + '" data-aewz-sched="' + s.id + '">' +
                mIcon(s.icon) + '<span>' + esc(ur ? s.label_ur : s.label) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>'
      ) : '') +
    '</section>';

    var timelineHtml = draft.items.length
      ? '<div class="aewz-timeline" id="aewz-timeline-list">' +
          draft.items.map(function (it, i) { return renderBuilderStepCardHtml(it, i, draft.items.length, ur); }).join('') +
        '</div>'
      : '<div class="aewz-empty">' +
          '<div class="aewz-empty-medallion" aria-hidden="true">' + TPL_MEDALLION_SVGS.alam_nashrah + '</div>' +
          '<h4 class="aewz-empty-title' + (ur ? ' ae-ur' : '') + '">' + esc(t('Build your Wazifa step by step', 'مرحلہ وار اپنا وظیفہ ترتیب دیں')) + '</h4>' +
          '<p class="aewz-empty-desc' + (ur ? ' ae-ur' : '') + '">' + esc(
            firstTpl
              ? t('Tap + below to add Tasmiyah, Durood, complete Surahs, Ayah ranges, or Zikr, or start from a ready template.', 'نیچے + پر ٹیپ کر کے تسمیہ، درود، سورتیں یا اذکار شامل کریں، یا کسی تیار وظیفے سے شروع کریں۔')
              : t('Tap + below to add Tasmiyah, Durood, complete Surahs, Ayah ranges, or Zikr.', 'نیچے + پر ٹیپ کر کے تسمیہ، درود، سورتیں، آیات یا اذکار شامل کریں۔')
          ) + '</p>' +
          (firstTpl
            ? '<div class="aewz-empty-ctas">' +
                '<button type="button" class="aewz-btn-pri" data-aewz-tpl="' + esc(firstTpl.id) + '">' + mIcon('auto_awesome') + '<span>' + esc(t('Start with ' + firstTplTitle, firstTplTitle + ' لوڈ کریں')) + '</span></button>' +
                '<button type="button" class="aewz-btn-sec" data-aewz-act="open-templates">' + esc(t('All ' + visTpls.length + ' Template' + (visTpls.length === 1 ? '' : 's'), 'تمام ' + visTpls.length + ' تیار وظائف')) + '</button>' +
              '</div>'
            : '') +
        '</div>';

    var zone2 = '<section class="aewz-stage">' +
      '<div class="aewz-stage-head">' +
        '<h4 class="aewz-stage-title">' + esc(t('Steps (' + qStats.count + ')', 'مراحل (' + qStats.count + ')')) + '</h4>' +
        (draft.items.length ? '<div class="aewz-stage-tools">' +
          '<button type="button" class="aewz-text-btn" data-aewz-act="wrap-durood">' + mIcon('auto_awesome') + '<span>' + esc(t('+ Opening & Closing Durood', '+ اول و آخر درود')) + '</span></button>' +
          '<button type="button" class="aewz-text-btn is-danger" data-aewz-act="clear-draft">' + esc(pendingClearConfirm ? t('Tap again to Clear', 'دوبارہ ٹیپ کریں') : t('Clear All', 'سب صاف')) + '</button>' +
        '</div>' : '') +
      '</div>' +
      timelineHtml +
    '</section>';

    var zone3 = '<section class="aewz-add-zone" aria-label="' + esc(t('Add step', 'مرحلہ شامل کریں')) + '">' +
      '<div class="aewz-add-label">' + esc(t('Add Step', 'مرحلہ شامل کریں')) + '</div>' +
      '<div class="aewz-add-grid">' +
        '<button type="button" class="aewz-add-chip is-instant" data-aewz-quick-preset="tasmiyah">' + mIcon('add') + '<span>' + esc(t('Tasmiyah', 'تسمیہ')) + '</span></button>' +
        '<button type="button" class="aewz-add-chip is-instant" data-aewz-quick-preset="ta_awwuz">' + mIcon('add') + '<span>' + esc(t("Ta'awwuz", 'تعوذ')) + '</span></button>' +
        '<button type="button" class="aewz-add-chip is-sheet" data-aewz-sheet="durood">' + mIcon('add') + '<span>' + esc(t('Durood', 'درود شریف')) + '</span></button>' +
        '<button type="button" class="aewz-add-chip is-sheet" data-aewz-sheet="surah">' + mIcon('menu_book') + '<span>' + esc(t('Surah', 'سورۃ')) + '</span></button>' +
        '<button type="button" class="aewz-add-chip is-sheet" data-aewz-sheet="range">' + mIcon('format_list_numbered') + '<span>' + esc(t('Ayah Range', 'آیات منتخب')) + '</span></button>' +
        '<button type="button" class="aewz-add-chip is-sheet" data-aewz-sheet="zikr">' + mIcon('volunteer_activism') + '<span>' + esc(t('Zikr / Dua', 'ذکر / دعا')) + '</span></button>' +
      '</div>' +
    '</section>';

    var footer = '<footer class="aewz-footer" id="aewz-builder-footer">' +
      '<div class="aewz-foot-meta">' +
        '<span class="aewz-foot-dot' + (qStats.count ? ' is-ready' : '') + '" aria-hidden="true"></span>' +
        '<span class="aewz-foot-summary" id="aewz-foot-summary">' + esc(formatLiveSummary(qStats, ur)) + '</span>' +
      '</div>' +
      '<div class="aewz-foot-actions">' +
        '<button type="button" class="' + (showTheater ? 'aewz-btn-sec' : 'aewz-btn-pri') + '" data-aewz-save="only">' + mIcon('save') + '<span>' + esc(t('Save', 'محفوظ')) + '</span></button>' +
        (showTheater ? '<button type="button" class="aewz-btn-pri" data-aewz-save="play">' + mIcon('play_arrow') + '<span>' + esc(t('Save & Play', 'محفوظ اور چلائیں')) + '</span></button>' : '') +
      '</div>' +
    '</footer>';

    return '<section class="aewz-builder">' + draftBanner + zone1 + zone2 + zone3 + footer + '</section>';
  }

  function updateBuilderFooterOnly() {
    var root = studioView.container;
    if (!root) return;
    var sumEl = root.querySelector('#aewz-foot-summary');
    if (sumEl) {
      sumEl.textContent = formatLiveSummary(computeQueueStats(draft.items), isUr());
    }
  }

  function renderStudio(opts) {
    var host = studioView.container;
    if (!host || !host.isConnected) return;
    if (typeof studioView.recToolbarCleanup === 'function') {
      try { studioView.recToolbarCleanup(); } catch (_) {}
      studioView.recToolbarCleanup = null;
    }
    var resolvedTab = wsResolveTab();
    if (resolvedTab !== 'none' && resolvedTab !== studioView.tab) {
      studioView.tab = resolvedTab;
      if (resolvedTab === 'builder' && !draft.editSlug && !draft.items.length && !draft.title) {
        resetDraft(null);
      }
    }
    var ur = isUr();
    var bodyHtml = resolvedTab === 'none'
      ? renderStudioUnavailableHtml(ur)
      : (resolvedTab === 'builder'
          ? renderBuilderHtml(ur)
          : (resolvedTab === 'read' ? renderReadModeHtml(ur) : renderManagerHtml(ur)));

    host.innerHTML =
      '<div class="aewz-studio' + (ur ? ' is-ur' : '') + '" dir="' + (ur ? 'rtl' : 'ltr') + '">' +
        renderHeroHtml(ur, resolvedTab) +
        bodyHtml +
      '</div>';

    if (resolvedTab === 'read' && global.AERecitation && typeof global.AERecitation.bindToolbarControls === 'function') {
      var readEl = host.querySelector('.aewz-read-view') || host;
      studioView.recToolbarCleanup = global.AERecitation.bindToolbarControls(readEl);
    }

    if (opts && opts.scrollToNewStep) {
      var list = host.querySelector('#aewz-timeline-list');
      var last = list && list.lastElementChild;
      if (last && typeof last.scrollIntoView === 'function') {
        requestAnimationFrame(function () {
          try { last.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
          last.classList.add('is-just-added');
          setTimeout(function () { last.classList.remove('is-just-added'); }, 900);
        });
      }
    }
  }

  /* ==========================================================================
     FOCUSED BOTTOM SUB-SHEET (#ae-wz-sheet-overlay) - ALL 6 MODES
     ========================================================================== */
  function ensureSheetDOM() {
    if (!isBrowser()) return null;
    var ov = document.getElementById('ae-wz-sheet-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ae-wz-sheet-overlay';
      ov.className = 'aewz-sheet-overlay';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.setAttribute('aria-hidden', 'true');
      ov.innerHTML =
        '<div class="aewz-sheet-backdrop" data-aewz-close-sheet="1"></div>' +
        '<div class="aewz-sheet-card" id="aewz-sheet-card"></div>';
      document.body.appendChild(ov);
    }
    return ov;
  }

  function openStepSheet(mode, opts) {
    if (mode === 'templates' && wsVisibleTemplates().length === 0) return;
    syncDraftHeaderInputs();
    var o = opts || {};
    var editIdx = -1;
    var editItem = null;
    if (mode === 'edit') {
      editIdx = Number(o.editIdx);
      if (!Number.isInteger(editIdx) || editIdx < 0 || !draft.items[editIdx]) return;
      editItem = draft.items[editIdx];
    }
    var wasOpen = sheetState.open;
    if (!wasOpen) {
      sheetState.openerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    sheetState.open = true;
    sheetState.mode = mode;
    sheetState.confirmTemplateId = null;

    if (mode === 'surah') {
      sheetState.editIdx = -1;
      sheetState.surahQuery = '';
      sheetState.surah = o.surah || 1;
      var m1 = getSurahMeta(sheetState.surah);
      sheetState.ayahFrom = 1;
      sheetState.ayahTo = m1.total;
      sheetState.repeat = 1;
      sheetState.repeatMode = 'whole_cycle';
      sheetState.bismillahMode = defaultBismillahModeForSurah(sheetState.surah, 1);
      sheetState.note = '';
    } else if (mode === 'range') {
      sheetState.editIdx = -1;
      sheetState.surahQuery = '';
      sheetState.quickRef = '';
      sheetState.surah = o.surah || 2;
      var m2 = getSurahMeta(sheetState.surah);
      sheetState.ayahFrom = sheetState.surah === 2 ? 255 : 1;
      sheetState.ayahTo = sheetState.surah === 2 ? 255 : Math.min(m2.total, 5);
      sheetState.repeat = 1;
      sheetState.repeatMode = 'whole_cycle';
      sheetState.bismillahMode = defaultBismillahModeForSurah(sheetState.surah, sheetState.ayahFrom);
      sheetState.note = '';
    } else if (mode === 'durood') {
      sheetState.editIdx = -1;
      sheetState.duroodRepeat = 1;
      sheetState.duroodRepeatTouched = false;
      sheetState.duroodQuery = '';
      ensureDuroodCollectionLoaded();
    } else if (mode === 'zikr') {
      sheetState.editIdx = -1;
      sheetState.zikrTab = 'presets';
      sheetState.zikrRepeat = 1;
      sheetState.zikrRepeatTouched = false;
      sheetState.customTitle = '';
      sheetState.customAr = '';
      sheetState.customTr = '';
      sheetState.customUr = '';
      sheetState.customEn = '';
    } else if (mode === 'edit') {
      var idx = editIdx;
      var it = editItem;
      sheetState.editIdx = idx;
      sheetState.surah = Number(it.surah) || 0;
      sheetState.ayahFrom = Number(it.ayah_start) || 1;
      sheetState.ayahTo = Number(it.ayah_end || it.ayah_start) || 1;
      sheetState.repeat = clampRepeat(it.repeat, 1);
      sheetState.repeatMode = it.repeatMode === 'per_ayah' ? 'per_ayah' : 'whole_cycle';
      sheetState.bismillahMode = sanitizeBismillahMode(it.surah, it.bismillahMode, it.ayah_start, it.stepKind);
      sheetState.note = stripAutoRepeatNote(it.note);
      sheetState.editTitle = stripRepeatSuffix(it.title);
      sheetState.editArabic = it.arabic || '';
      sheetState.editTr = it.transliteration || '';
      sheetState.editUr = it.translation_ur || '';
      sheetState.editEn = it.translation_en || '';
    }

    var ov = ensureSheetDOM();
    renderStepSheet();
    if (ov) {
      ov.classList.add('open');
      ov.setAttribute('aria-hidden', 'false');
      if (!wasOpen) {
        var firstSheetFocus = ov.querySelector('input:not([disabled]), select:not([disabled]), button:not([disabled])');
        if (firstSheetFocus && typeof firstSheetFocus.focus === 'function') {
          try { firstSheetFocus.focus(); } catch (_) {}
        }
      }
    }
    if (global.AE && typeof global.AE.lockBodyScroll === 'function') {
      global.AE.lockBodyScroll('wz-sheet');
    }
    if (!wasOpen && !sheetState.histPushed && global.AE && typeof global.AE.pushHistoryStep === 'function') {
      sheetState.histPushed = true;
      global.AE.pushHistoryStep('wz-sheet');
    }
    if (mode === 'range') refreshRangePreview();
  }

  function closeStepSheet(opts) {
    var hadHist = sheetState.histPushed;
    sheetState.open = false;
    sheetState.histPushed = false;
    sheetState.mode = null;
    sheetState.confirmTemplateId = null;
    sheetState.searchVoiceAlts = null;
    if (global.AESearchEngine && typeof global.AESearchEngine.isVoiceListening === 'function' && global.AESearchEngine.isVoiceListening() && typeof global.AESearchEngine.stopVoiceSearch === 'function') {
      global.AESearchEngine.stopVoiceSearch(false);
    }
    var ov = document.getElementById('ae-wz-sheet-overlay');
    if (ov) {
      ov.classList.remove('open');
      ov.setAttribute('aria-hidden', 'true');
    }
    if (global.AE && typeof global.AE.unlockBodyScroll === 'function') {
      global.AE.unlockBodyScroll('wz-sheet');
    }
    if (hadHist && !(opts && opts.silentHistory) && global.AE && typeof global.AE.popHistoryStep === 'function') {
      global.AE.popHistoryStep(1);
    }
    var op = sheetState.openerEl;
    sheetState.openerEl = null;
    if (op && document.contains(op) && typeof op.focus === 'function') {
      try { op.focus(); } catch (_) {}
    }
  }

  function renderBismillahControlHtml(surahId, mode) {
    var sid = Number(surahId) || 0;
    if (!sid || sid === 1) return '';
    if (sid === 9) {
      return '<div class="aewz-bism-box is-disabled">' +
        '<span class="aewz-switch-track is-disabled" aria-hidden="true"></span>' +
        '<div class="aewz-bism-copy">' +
          '<div class="aewz-bism-title">' + esc(t('Recite Bismillah before each repeat', 'ہر تکرار سے پہلے بسم اللہ پڑھیں')) + '</div>' +
          '<div class="aewz-bism-note">' + esc(t('Surah At-Tawbah is recited without Bismillah.', 'سورۃ التوبہ بسم اللہ کے بغیر پڑھی جاتی ہے۔')) + '</div>' +
        '</div>' +
      '</div>';
    }
    var checked = mode === 'each_cycle';
    return '<label class="aewz-bism-box">' +
      '<input type="checkbox" id="aewz-sheet-bism-toggle" class="aewz-switch-in"' + (checked ? ' checked' : '') + '>' +
      '<span class="aewz-switch-track" aria-hidden="true"></span>' +
      '<div class="aewz-bism-copy">' +
        '<div class="aewz-bism-title">' + esc(t('Recite Bismillah before each repeat', 'ہر تکرار سے پہلے بسم اللہ پڑھیں')) + '</div>' +
        '<div class="aewz-bism-note">' + esc(checked ? t('Bismillah plays before every complete repeat cycle', 'ہر مکمل چکر کے آغاز میں بسم اللہ تلاوت ہو گی') : t('Off', 'بند')) + '</div>' +
      '</div>' +
    '</label>';
  }

  function renderRepeatModeCardsHtml(isFullSurah, repeatMode, repeatCount) {
    var n = clampRepeat(repeatCount, 1);
    var wholeTitle = isFullSurah ? t('Complete Surah Repeat', 'مکمل سورۃ کی تکرار') : t('Complete Range Repeat', 'مکمل حصے کی تکرار');
    var wholeDesc = isFullSurah
      ? t('Plays Ayah 1 to end, then repeats all ' + n + ' time' + (n === 1 ? '' : 's'), 'آیت 1 سے آخر تک پوری سورۃ ' + n + ' مرتبہ دہرائی جائے گی')
      : t('Plays Ayah ' + sheetState.ayahFrom + ' to ' + sheetState.ayahTo + ', then repeats all ' + n + ' time' + (n === 1 ? '' : 's'), 'آیت ' + sheetState.ayahFrom + ' تا ' + sheetState.ayahTo + ' مکمل حصہ ' + n + ' مرتبہ دہرایا جائے گا');
    var perDesc = t('Repeats each ayah ' + n + ' time' + (n === 1 ? '' : 's') + ' before the next', 'ہر آیت ' + n + ' مرتبہ پڑھ کر اگلی آیت پر جائیں');

    return '<div class="aewz-field-group">' +
      '<div class="aewz-field-lbl">' + esc(t('Repeat Style', 'تکرار کا انداز')) + '</div>' +
      '<div class="aewz-radio-grid" role="radiogroup">' +
        '<button type="button" class="aewz-radio-card' + (repeatMode !== 'per_ayah' ? ' active' : '') + '" role="radio" aria-checked="' + (repeatMode !== 'per_ayah') + '" data-aewz-sheet-repmode="whole_cycle">' +
          '<span class="aewz-radio-dot" aria-hidden="true"></span>' +
          '<span class="aewz-radio-copy"><span class="aewz-radio-title">' + esc(wholeTitle) + '</span><span class="aewz-radio-desc">' + esc(wholeDesc) + '</span></span>' +
        '</button>' +
        '<button type="button" class="aewz-radio-card' + (repeatMode === 'per_ayah' ? ' active' : '') + '" role="radio" aria-checked="' + (repeatMode === 'per_ayah') + '" data-aewz-sheet-repmode="per_ayah">' +
          '<span class="aewz-radio-dot" aria-hidden="true"></span>' +
          '<span class="aewz-radio-copy"><span class="aewz-radio-title">' + esc(t('Repeat Each Ayah', 'ہر آیت کی تکرار')) + '</span><span class="aewz-radio-desc">' + esc(perDesc) + '</span></span>' +
        '</button>' +
      '</div>' +
    '</div>';
  }

  function renderSurahPickerListHtml(query, selectedId) {
    var matches = searchSurahs(query);
    if (!matches.length) {
      return '<div class="aewz-list-empty">' + esc(t('No Surah matches "' + query + '"', '"' + query + '" کے لیے کوئی سورۃ نہیں ملی')) + '</div>';
    }
    return matches.map(function (row) {
      var isSel = row[0] === selectedId;
      return '<button type="button" class="aewz-surah-opt' + (isSel ? ' active' : '') + '" data-aewz-pick-surah="' + row[0] + '">' +
        '<span class="aewz-surah-num">' + row[0] + '</span>' +
        '<span class="aewz-surah-names">' +
          '<span class="aewz-surah-en">' + esc(row[1]) + '</span>' +
          '<span class="aewz-surah-meta">' + row[3] + ' ' + esc(t('Ayahs', 'آیات')) + '</span>' +
        '</span>' +
        '<span class="aewz-surah-ar ae-ar" lang="ar" dir="rtl">' + esc(row[2]) + '</span>' +
        (isSel ? mIcon('check_circle', 'aewz-sel-check') : '') +
      '</button>';
    }).join('');
  }

  function getDuroodCatalog() {
    var list = [];
    var pIbr = findDuaPreset('durood_ibrahimi');
    var pShort = findDuaPreset('durood_short');
    if (pIbr) list.push(Object.assign({ _key: 'preset:durood_ibrahimi' }, pIbr));
    if (pShort) list.push(Object.assign({ _key: 'preset:durood_short' }, pShort));
    var col = global.TOPIC_DATA && global.TOPIC_DATA['durood-sharif-collection'];
    if (col && Array.isArray(col.verses)) {
      col.verses.forEach(function (v, idx) {
        if (idx === 0 && /ibrahim/i.test(v.title || '')) return;
        var cleanTitle = String(v.title || ('Durood #' + (idx + 1))).replace(/^\d+\.\s*/, '').trim();
        list.push({
          _key: 'col:' + idx,
          stepKind: 'durood',
          title: cleanTitle,
          title_ur: v.title_ur || '',
          repeat: Number(v.repeat) > 1 ? Number(v.repeat) : 1,
          suggestedRepeat: Number(v.repeat) > 1 ? Number(v.repeat) : 0,
          arabic: v.arabic || '',
          transliteration: v.transliteration || '',
          translation_ur: v.translation_ur || '',
          translation_en: v.translation_en || '',
          note: v.note || '',
          audio_url: sanitizeAudioUrl(v.audio_url) || resolveTaleemAudioUrl(v.arabic) || '',
          audio_fallback: ''
        });
      });
    }
    return list;
  }

  function ensureDuroodCollectionLoaded() {
    var slug = 'durood-sharif-collection';
    if ((global.TOPIC_DATA && global.TOPIC_DATA[slug]) || sheetState.loadingDurood) return;
    sheetState.loadingDurood = true;
    loadTopicSafe(slug).then(function (td) {
      sheetState.loadingDurood = false;
      if (td && sheetState.open && sheetState.mode === 'durood') {
        var listEl = document.getElementById('aewz-durood-list');
        if (listEl) listEl.innerHTML = renderDuroodPickerListHtml(sheetState.duroodQuery, isUr());
        else renderStepSheet();
      }
    });
  }

  function renderDuroodPickerListHtml(query, ur) {
    var rawQ = String(query || '').trim();
    var q = rawQ.toLowerCase();
    var catalog = getDuroodCatalog();
    var eng = global.AESearchEngine;
    var filtered = q ? catalog.filter(function (d) {
      if (eng && typeof eng.matchesSmartOffline === 'function') {
        var hay = [d.title || '', d.title_ur || '', d.arabic || '', d.transliteration || '', d.translation_en || ''].join(' ');
        return eng.matchesSmartOffline(hay, rawQ);
      }
      return (d.title && d.title.toLowerCase().indexOf(q) !== -1) ||
        (d.title_ur && d.title_ur.indexOf(rawQ) !== -1) ||
        (d.arabic && d.arabic.indexOf(rawQ) !== -1) ||
        (d.transliteration && d.transliteration.toLowerCase().indexOf(q) !== -1) ||
        (d.translation_en && d.translation_en.toLowerCase().indexOf(q) !== -1);
    }) : catalog;
    if (!filtered.length) {
      return '<div class="aewz-list-empty">' + esc(t('No matching Durood found', 'کوئی درود شریف نہیں ملا')) + '</div>';
    }
    return filtered.map(function (d) {
      var hasAudio = Boolean(sanitizeAudioUrl(d.audio_url) || resolveTaleemAudioUrl(d.arabic));
      return '<div class="aewz-preset-row">' +
        '<div class="aewz-preset-copy">' +
          '<div class="aewz-preset-head">' +
            '<span class="aewz-preset-title">' + esc(ur && d.title_ur ? d.title_ur : d.title) + '</span>' +
            (hasAudio ? '<span class="aewz-audio-tag">' + mIcon('volume_up') + '<span>' + esc(t('Audio', 'آڈیو')) + '</span></span>' : '') +
            (d.suggestedRepeat > 1 ? '<span class="aewz-audio-tag">' + esc(d.suggestedRepeat + 'x') + '</span>' : '') +
          '</div>' +
          '<div class="aewz-preset-ar ae-ar" lang="ar" dir="rtl">' + esc((d.arabic || '').slice(0, 120)) + '</div>' +
        '</div>' +
        '<button type="button" class="aewz-mini-add" data-aewz-add-durood="' + esc(d._key) + '">' + mIcon('add') + '<span>' + esc(t('Add', 'شامل')) + '</span></button>' +
      '</div>';
    }).join('') + (sheetState.loadingDurood ? '<div class="aewz-list-empty">' + esc(t('Loading Durood Sharif collection...', 'مزید درود شریف لوڈ ہو رہے ہیں...')) + '</div>' : '');
  }

  function isBlockedAdvancedTopic(slug) {
    var ae = global.AE;
    return !!(ae && typeof ae.isAdvancedZikrSlug === 'function' && ae.isAdvancedZikrSlug(slug) && !(typeof ae.isMashaikhAccess === 'function' && ae.isMashaikhAccess()));
  }

  function getVisibleCuratedTopics() {
    return CURATED_TOPICS.filter(function (tp) {
      return tp && !isBlockedAdvancedTopic(tp.slug);
    });
  }

  function matchesCuratedTopic(topic, rawQuery) {
    if (!topic || isBlockedAdvancedTopic(topic.slug)) return false;
    var q = String(rawQuery || '').trim();
    if (!q) return true;
    var qLow = q.toLowerCase();
    var aeMeta = null;
    if (global.AE && Array.isArray(global.AE.CURATED_TOPICS)) {
      for (var i = 0; i < global.AE.CURATED_TOPICS.length; i++) {
        if (global.AE.CURATED_TOPICS[i] && global.AE.CURATED_TOPICS[i].slug === topic.slug) {
          aeMeta = global.AE.CURATED_TOPICS[i];
          break;
        }
      }
    }
    var loaded = global.TOPIC_DATA && global.TOPIC_DATA[topic.slug];
    var hayParts = [
      topic.title || '',
      topic.title_ur || '',
      String(topic.slug || '').replace(/-/g, ' '),
      topic.kw || ''
    ];
    if (aeMeta) {
      hayParts.push(aeMeta.title || '', aeMeta.titleUr || '', aeMeta.sub || '', aeMeta.subUr || '', aeMeta.kw || '', aeMeta.badge || '', aeMeta.badgeUr || '');
    }
    if (loaded) {
      hayParts.push(loaded.intro || '', loaded.keywords || '', loaded.category || '');
    }
    var hay = hayParts.join(' ');
    var eng = global.AESearchEngine;
    if (eng && typeof eng.matchesSmartOffline === 'function') {
      if (eng.matchesSmartOffline(hay, q)) return true;
      if (typeof eng.lookupOfflineSynonyms === 'function') {
        var syns = eng.lookupOfflineSynonyms(q);
        if (Array.isArray(syns)) {
          for (var si = 0; si < syns.length; si++) {
            if (syns[si] && eng.matchesSmartOffline(hay, syns[si])) return true;
          }
        }
      }
      if (typeof eng.matchesTopicOffline === 'function' && eng.matchesTopicOffline(topic, q)) return true;
      return false;
    }
    return (topic.title && topic.title.toLowerCase().indexOf(qLow) !== -1) ||
      (topic.title_ur && topic.title_ur.indexOf(q) !== -1) ||
      (topic.slug && topic.slug.indexOf(qLow) !== -1) ||
      (topic.kw && topic.kw.toLowerCase().indexOf(qLow) !== -1);
  }

  function renderTopicsSubTabHtml(ur) {
    var visibleTopics = getVisibleCuratedTopics();
    var rawTf = String(sheetState.topicFilterQuery || '').trim();
    var filtered = rawTf ? visibleTopics.filter(function (x) {
      return matchesCuratedTopic(x, rawTf);
    }) : visibleTopics;
    var pool = filtered.length ? filtered : visibleTopics;
    var selTopic = sheetState.topicPickerSlug || (pool[0] ? pool[0].slug : '');
    if (pool.length && !pool.some(function (x) { return x.slug === selTopic; })) {
      selTopic = pool[0].slug;
      sheetState.topicPickerSlug = selTopic;
    }

    var optsHtml = pool.map(function (x) {
      return '<option value="' + esc(x.slug) + '"' + (x.slug === selTopic ? ' selected' : '') + '>' + esc(ur ? x.title_ur : x.title) + '</option>';
    }).join('');

    var loaded = global.TOPIC_DATA && global.TOPIC_DATA[selTopic];
    var versesHtml = '<div class="aewz-list-empty">' + esc(t('Loading topic verses...', 'موضوع کی آیات لوڈ ہو رہی ہیں...')) + '</div>';
    if (loaded && Array.isArray(loaded.verses)) {
      versesHtml = loaded.verses.slice(0, 200).map(function (v, idx) {
        var ref = v.title ? v.title : (v.surah ? (v.surah + ':' + (v.ayah_display || v.ayah_start)) : ('Entry #' + (idx + 1)));
        return '<div class="aewz-pick-row">' +
          '<div class="aewz-pick-main">' +
            '<div class="aewz-pick-ref">' + esc(ref) + '</div>' +
            '<div class="aewz-pick-ar ae-ar" lang="ar" dir="rtl">' + esc((v.arabic || '').slice(0, 110)) + '</div>' +
          '</div>' +
          '<button type="button" class="aewz-mini-add" data-aewz-add-topicv="' + esc(selTopic) + ':' + idx + '">' + mIcon('add') + '<span>' + esc(t('Add', 'شامل')) + '</span></button>' +
        '</div>';
      }).join('');
    } else if (sheetState.failedTopicSlug === selTopic) {
      versesHtml = '<div class="aewz-list-empty">' + esc(t('Collection unavailable offline. Connect once to cache it.', 'یہ مجموعہ آف لائن دستیاب نہیں۔ محفوظ کرنے کے لیے انٹرنیٹ سے جڑیں۔')) + '</div>';
    } else if (sheetState.loadingTopic !== selTopic) {
      sheetState.loadingTopic = selTopic;
      loadTopicSafe(selTopic).then(function (td) {
        sheetState.loadingTopic = null;
        sheetState.failedTopicSlug = td ? null : selTopic;
        if (sheetState.open && sheetState.mode === 'zikr' && sheetState.zikrTab === 'topics' && sheetState.topicPickerSlug === selTopic) {
          refreshSheetTopicsInPlace();
        }
      });
    }

    return (
      '<div class="aewz-field-group">' +
        '<label class="aewz-field-lbl">' + esc(t('Collections (' + visibleTopics.length + ')', 'مجموعے (' + visibleTopics.length + ')')) + '</label>' +
        '<div class="aewz-search-box">' +
          mIcon('search') +
          '<input type="search" id="aewz-topic-filter" class="aewz-input aewz-search-in" value="' + esc(sheetState.topicFilterQuery) + '" placeholder="' + esc(t('Filter Manzil, Protection, Shifa, Rizq, Sabr...', 'منزل، حفاظت، شفاء، رزق، صبر تلاش کریں...')) + '">' +
        '</div>' +
        '<div class="aewz-topic-bar">' +
          '<select id="aewz-topic-select" class="aewz-input aewz-select">' + optsHtml + '</select>' +
          '<button type="button" id="aewz-topic-add-all" class="aewz-btn-sec" data-aewz-add-topic-all="' + esc(selTopic) + '">' + esc(t('Add All', 'سب شامل')) + '</button>' +
        '</div>' +
        '<div id="aewz-topic-list" class="aewz-scroll-list">' + versesHtml + '</div>' +
      '</div>' +
      renderAyahSearchBlockHtml()
    );
  }

  function renderAyahSearchBlockHtml() {
    var rawQ = String(sheetState.searchQuery || '').trim();
    var q = rawQ.toLowerCase();
    var idxArr = Array.isArray(global.AYAH_SEARCH_INDEX) ? global.AYAH_SEARCH_INDEX : [];
    if (!idxArr.length && global.AE && typeof global.AE.loadSearchIndex === 'function' && !sheetState.loadingSearchIdx) {
      sheetState.loadingSearchIdx = true;
      global.AE.loadSearchIndex().then(function () {
        sheetState.loadingSearchIdx = false;
        if (sheetState.open && sheetState.mode === 'zikr' && sheetState.zikrTab === 'topics') {
          refreshSheetSearchInPlace();
        }
      }).catch(function () { sheetState.loadingSearchIdx = false; });
    }

    var matches = [];
    if (q.length >= 2 && idxArr.length) {
      var seenVk = Object.create(null);
      var pushMatch = function (row) {
        if (!row || matches.length >= 20) return;
        var vk = row.vk || (row.s + ':' + row.a);
        if (seenVk[vk]) return;
        seenVk[vk] = true;
        matches.push(row);
      };
      var eng = global.AESearchEngine;
      var matchedDirectRef = false;
      if (eng && typeof eng.parseQuranReference === 'function') {
        var engRef = eng.parseQuranReference(rawQ, getSurahEngineList());
        if (engRef && engRef.surah) {
          matchedDirectRef = true;
          var rSid = Number(engRef.surah.id);
          var rA1 = Number(engRef.ayah) || 1;
          var rA2 = Number(engRef.endAyah) || rA1;
          for (var aNum = rA1; aNum <= rA2 && matches.length < 20; aNum++) {
            pushMatch(findAyahInIndex(idxArr, rSid, aNum));
          }
        }
      }
      if (!matchedDirectRef && eng && typeof eng.resolveFamousAyahKeys === 'function') {
        var famousKeys = eng.resolveFamousAyahKeys(rawQ, { scope: 'all' });
        if (Array.isArray(famousKeys) && famousKeys.length) {
          for (var fi = 0; fi < famousKeys.length && matches.length < 20; fi++) {
            var fp = String(famousKeys[fi]).split(':');
            pushMatch(findAyahInIndex(idxArr, parseInt(fp[0], 10), parseInt(fp[1], 10)));
          }
        }
      }
      if (!matchedDirectRef && matches.length < 20 && eng && typeof eng.scoreAyahIndex === 'function') {
        var queryArg = (Array.isArray(sheetState.searchVoiceAlts) && sheetState.searchVoiceAlts.length)
          ? sheetState.searchVoiceAlts
          : rawQ;
        var scored = eng.scoreAyahIndex(idxArr, queryArg, 'all');
        if (scored && Array.isArray(scored.allMatches)) {
          for (var si = 0; si < scored.allMatches.length && matches.length < 20; si++) {
            pushMatch(scored.allMatches[si] && scored.allMatches[si].v);
          }
        }
      }
      if (!matches.length && (!eng || typeof eng.scoreAyahIndex !== 'function')) {
        var quickHit = parseQuickRefString(rawQ);
        if (quickHit && quickHit.s) {
          for (var i = 0; i < idxArr.length && matches.length < 20; i++) {
            var row = idxArr[i];
            if (Number(row.s) === quickHit.s && Number(row.a) >= quickHit.a1 && Number(row.a) <= quickHit.a2) {
              pushMatch(row);
            }
          }
        }
        if (!matches.length) {
          for (var j = 0; j < idxArr.length && matches.length < 20; j++) {
            var r = idxArr[j];
            if (
              (r.en && r.en.toLowerCase().indexOf(q) !== -1) ||
              (r.ur && r.ur.toLowerCase().indexOf(q) !== -1) ||
              (r.ar && r.ar.indexOf(rawQ) !== -1) ||
              (r.arc && r.arc.indexOf(rawQ) !== -1)
            ) {
              pushMatch(r);
            }
          }
        }
      }
    }

    var rowsHtml = !idxArr.length && sheetState.loadingSearchIdx
      ? '<div class="aewz-list-empty">' + esc(t('Loading verses...', 'آیات لوڈ ہو رہی ہیں...')) + '</div>'
      : (q.length < 2
          ? ''
          : (matches.length
              ? matches.map(function (m) {
                  var meta = getSurahMeta(m.s);
                  return '<div class="aewz-pick-row">' +
                    '<div class="aewz-pick-main">' +
                      '<div class="aewz-pick-ref">' + esc(meta.nameEn) + ' (' + m.s + ':' + m.a + ')</div>' +
                      '<div class="aewz-pick-ar ae-ar" lang="ar" dir="rtl">' + esc((m.ar || '').slice(0, 110)) + '</div>' +
                    '</div>' +
                    '<button type="button" class="aewz-mini-add" data-aewz-add-ref="' + m.s + ':' + m.a + '">' + mIcon('add') + '<span>' + esc(t('Add', 'شامل')) + '</span></button>' +
                  '</div>';
                }).join('')
              : '<div class="aewz-list-empty">' + esc(t('No matching ayahs for "' + rawQ + '"', '"' + rawQ + '" کے لیے کوئی آیت نہیں ملی')) + '</div>'));

    return '<div class="aewz-field-group">' +
      '<label class="aewz-field-lbl" for="aewz-ayah-search">' + esc(t("Search Qur'an Ayahs", 'قرآن کی آیات تلاش کریں')) + '</label>' +
      '<div class="aewz-search-box aewz-has-mic" style="position:relative;">' +
        mIcon('search') +
        '<input type="search" id="aewz-ayah-search" class="aewz-input aewz-search-in" dir="auto" value="' + esc(sheetState.searchQuery) + '" placeholder="' + esc(t('Search by keyword or reference (sabr, shifa, 2:255)...', 'لفظ یا حوالہ لکھیں (صبر، شفاء، 2:255)...')) + '">' +
        '<button type="button" id="aewz-ayah-mic" class="ds-voice-mic-btn aewz-inline-mic" data-ds-voice-search="aewz-ayah-search" aria-label="' + esc(t('Voice Recitation Search', 'صوتی تلاوت تلاش')) + '" title="' + esc(t('Voice Recitation Search', 'صوتی تلاوت تلاش')) + '">' +
          '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:19px;">mic</span>' +
        '</button>' +
      '</div>' +
      '<div id="aewz-search-list" class="aewz-scroll-list">' + rowsHtml + '</div>' +
    '</div>';
  }

  function refreshSheetTopicsInPlace() {
    var listEl = document.getElementById('aewz-topic-list');
    var selEl = document.getElementById('aewz-topic-select');
    var allBtn = document.getElementById('aewz-topic-add-all');
    if (!listEl) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = renderTopicsSubTabHtml(isUr());
    var nextSel = tmp.querySelector('#aewz-topic-select');
    var nextList = tmp.querySelector('#aewz-topic-list');
    var nextAll = tmp.querySelector('#aewz-topic-add-all');
    if (selEl && nextSel) { selEl.innerHTML = nextSel.innerHTML; selEl.value = nextSel.value; }
    if (listEl && nextList) listEl.innerHTML = nextList.innerHTML;
    if (allBtn && nextAll) allBtn.setAttribute('data-aewz-add-topic-all', nextAll.getAttribute('data-aewz-add-topic-all') || '');
  }

  function refreshSheetSearchInPlace() {
    var listEl = document.getElementById('aewz-search-list');
    if (!listEl) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = renderAyahSearchBlockHtml();
    var nextList = tmp.querySelector('#aewz-search-list');
    if (nextList) listEl.innerHTML = nextList.innerHTML;
  }

  function refreshRangePreview() {
    var box = document.getElementById('aewz-range-preview');
    if (!box) return;
    var meta = getSurahMeta(sheetState.surah);
    var a1 = Math.max(1, Math.min(meta.total, parseInt(sheetState.ayahFrom, 10) || 1));
    var a2 = Math.max(a1, Math.min(meta.total, parseInt(sheetState.ayahTo, 10) || a1));
    loadLocalSurahData(meta.id).then(function (sd) {
      var liveBox = document.getElementById('aewz-range-preview');
      if (!liveBox) return;
      if (sd && Array.isArray(sd.verses) && sd.verses[a1 - 1]) {
        var v = sd.verses[a1 - 1];
        var cnt = a2 - a1 + 1;
        liveBox.innerHTML =
          '<div class="aewz-preview-head">' + esc(meta.nameEn) + ' (' + meta.id + ':' + a1 + (cnt > 1 ? ('-' + a2 + ' · ' + cnt + ' Ayahs') : '') + ')</div>' +
          '<div class="aewz-preview-ar ae-ar" lang="ar" dir="rtl">' + esc(v.arabic) + '</div>';
      } else {
        liveBox.innerHTML = '<div class="aewz-preview-head">' + esc(meta.nameEn) + ' (' + meta.id + ':' + a1 + (a2 > a1 ? ('-' + a2) : '') + ')</div>';
      }
    });
  }

  function refreshRangeRepeatModeInPlace() {
    var wrap = document.getElementById('aewz-range-repmode-wrap');
    if (!wrap) return;
    wrap.innerHTML = sheetState.ayahTo > sheetState.ayahFrom
      ? renderRepeatModeCardsHtml(false, sheetState.repeatMode, sheetState.repeat)
      : '';
  }

  function refreshSheetRepeatModeInPlace() {
    var rangeWrap = document.getElementById('aewz-range-repmode-wrap');
    if (rangeWrap) {
      refreshRangeRepeatModeInPlace();
      return;
    }
    var sheetWrap = document.getElementById('aewz-sheet-repmode-wrap');
    if (!sheetWrap) return;
    var isFull = sheetWrap.getAttribute('data-full-surah') === '1';
    sheetWrap.innerHTML = renderRepeatModeCardsHtml(isFull, sheetState.repeatMode, sheetState.repeat);
  }

  function patchStepperInPlace(triggerEl, newVal) {
    var stepper = triggerEl && triggerEl.closest ? triggerEl.closest('.aewz-stepper') : null;
    if (!stepper) return false;
    var inp = stepper.querySelector('.aewz-step-input');
    if (inp && document.activeElement !== inp) inp.value = String(newVal);
    else if (inp && triggerEl !== inp) inp.value = String(newVal);
    var btns = stepper.querySelectorAll('.aewz-step-btn');
    if (btns.length >= 2) {
      btns[0].disabled = newVal <= 1;
      btns[1].disabled = newVal >= MAX_CUSTOM_REPEAT;
    }
    return true;
  }

  function renderStepSheet() {
    var host = document.getElementById('aewz-sheet-card');
    if (!host) return;
    var ur = isUr();
    var mode = sheetState.mode;
    var title = '';
    var bodyHtml = '';
    var footHtml = '';

    if (mode === 'surah') {
      var meta1 = getSurahMeta(sheetState.surah);
      title = t('Add Complete Surah', 'مکمل سورۃ شامل کریں');
      bodyHtml =
        '<div class="aewz-field-group">' +
          '<label class="aewz-field-lbl" for="aewz-surah-search">' + esc(t('Choose Surah', 'سورۃ منتخب کریں')) + '</label>' +
          '<div class="aewz-search-box">' + mIcon('search') + '<input type="search" id="aewz-surah-search" class="aewz-input aewz-search-in" value="' + esc(sheetState.surahQuery) + '" placeholder="' + esc(t('e.g. Alam Nashrah, Fatihah, 94, Yaseen...', 'مثلاً الم نشرح، فاتحہ، 94، یٰسٓ...')) + '"></div>' +
          '<div id="aewz-surah-list" class="aewz-surah-list">' + renderSurahPickerListHtml(sheetState.surahQuery, sheetState.surah) + '</div>' +
          '<div class="aewz-selected-chip">' + mIcon('menu_book') + '<span><strong>' + meta1.id + '. ' + esc(meta1.nameEn) + '</strong> · ' + meta1.total + ' ' + esc(t('Ayahs', 'آیات')) + '</span></div>' +
        '</div>' +
        renderRepeatStepperHtml({ inputId: 'aewz-sheet-repeat', value: sheetState.repeat, label: t('Repeat Count', 'تعدادِ تکرار'), dataAttr: 'data-aewz-sheet-rep-in', stepAttr: 'data-aewz-sheet-rep-step' }) +
        '<div id="aewz-sheet-repmode-wrap" data-full-surah="1">' +
          renderRepeatModeCardsHtml(true, sheetState.repeatMode, sheetState.repeat) +
        '</div>' +
        renderBismillahControlHtml(meta1.id, sheetState.bismillahMode) +
        '<div class="aewz-field-group">' +
          '<label class="aewz-field-lbl" for="aewz-sheet-note">' + esc(t('Note (optional)', 'نوٹ (اختیاری)')) + '</label>' +
          '<input type="text" id="aewz-sheet-note" class="aewz-input" value="' + esc(sheetState.note) + '" placeholder="' + esc(t('e.g. Recite with presence of heart', 'مثلاً توجہ اور اخلاص کے ساتھ پڑھیں')) + '">' +
        '</div>';
      footHtml =
        '<button type="button" class="aewz-btn-sec" data-aewz-close-sheet="1">' + esc(t('Cancel', 'منسوخ')) + '</button>' +
        '<button type="button" class="aewz-btn-pri" data-aewz-commit-surah="1">' + mIcon('add_circle') + '<span>' + esc(t('Add Surah', 'سورۃ شامل کریں')) + '</span></button>';
    } else if (mode === 'range') {
      var meta2 = getSurahMeta(sheetState.surah);
      title = t('Add Ayah Range', 'آیات منتخب کریں');
      bodyHtml =
        '<div class="aewz-field-group">' +
          '<label class="aewz-field-lbl" for="aewz-range-quickref">' + esc(t('Quick Reference', 'فوری حوالہ')) + '</label>' +
          '<div class="aewz-quickref-row">' +
            '<input type="text" id="aewz-range-quickref" class="aewz-input" value="' + esc(sheetState.quickRef) + '" placeholder="' + esc(t('2:255 or alam nashrah 1-4...', '2:255 یا الم نشرح 1-4...')) + '">' +
            '<button type="button" class="aewz-btn-sec" data-aewz-apply-quickref="1">' + esc(t('Set', 'سیٹ')) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="aewz-field-group">' +
          '<label class="aewz-field-lbl" for="aewz-surah-search">' + esc(t('Surah', 'سورۃ')) + ': <strong>' + meta2.id + '. ' + esc(meta2.nameEn) + '</strong></label>' +
          '<div class="aewz-search-box">' + mIcon('search') + '<input type="search" id="aewz-surah-search" class="aewz-input aewz-search-in" value="' + esc(sheetState.surahQuery) + '" placeholder="' + esc(t('Filter Surah...', 'سورۃ تلاش کریں...')) + '"></div>' +
          '<div id="aewz-surah-list" class="aewz-surah-list is-compact">' + renderSurahPickerListHtml(sheetState.surahQuery, sheetState.surah) + '</div>' +
        '</div>' +
        '<div class="aewz-range-row">' +
          '<div class="aewz-field-group">' +
            '<label class="aewz-field-lbl" for="aewz-range-from">' + esc(t('From Ayah (1-' + meta2.total + ')', 'آیت از (1-' + meta2.total + ')')) + '</label>' +
            '<input type="number" id="aewz-range-from" class="aewz-input" inputmode="numeric" min="1" max="' + meta2.total + '" value="' + sheetState.ayahFrom + '">' +
          '</div>' +
          '<div class="aewz-field-group">' +
            '<label class="aewz-field-lbl" for="aewz-range-to">' + esc(t('To Ayah (1-' + meta2.total + ')', 'آیت تا (1-' + meta2.total + ')')) + '</label>' +
            '<input type="number" id="aewz-range-to" class="aewz-input" inputmode="numeric" min="1" max="' + meta2.total + '" value="' + sheetState.ayahTo + '">' +
          '</div>' +
        '</div>' +
        '<div id="aewz-range-preview" class="aewz-preview-card"></div>' +
        renderRepeatStepperHtml({ inputId: 'aewz-sheet-repeat', value: sheetState.repeat, label: t('Repeat Count', 'تعدادِ تکرار'), dataAttr: 'data-aewz-sheet-rep-in', stepAttr: 'data-aewz-sheet-rep-step' }) +
        '<div id="aewz-range-repmode-wrap">' +
          (sheetState.ayahTo > sheetState.ayahFrom ? renderRepeatModeCardsHtml(false, sheetState.repeatMode, sheetState.repeat) : '') +
        '</div>' +
        renderBismillahControlHtml(meta2.id, sheetState.bismillahMode) +
        '<div class="aewz-field-group">' +
          '<label class="aewz-field-lbl" for="aewz-sheet-note">' + esc(t('Note (optional)', 'نوٹ (اختیاری)')) + '</label>' +
          '<input type="text" id="aewz-sheet-note" class="aewz-input" value="' + esc(sheetState.note) + '" placeholder="' + esc(t('e.g. Ayat-ul-Kursi Shield', 'مثلاً آیت الکرسی کا حصار')) + '">' +
        '</div>';
      footHtml =
        '<button type="button" class="aewz-btn-sec" data-aewz-close-sheet="1">' + esc(t('Cancel', 'منسوخ')) + '</button>' +
        '<button type="button" class="aewz-btn-pri" data-aewz-commit-range="1">' + mIcon('add_circle') + '<span>' + esc(t('Add Ayah Range', 'آیات شامل کریں')) + '</span></button>';
    } else if (mode === 'durood') {
      title = t('Select Durood Sharif', 'درود شریف منتخب کریں');
      bodyHtml =
        renderRepeatStepperHtml({ inputId: 'aewz-durood-repeat', value: sheetState.duroodRepeat, label: t('Repeat Count', 'تعدادِ تکرار'), dataAttr: 'data-aewz-durood-rep-in', stepAttr: 'data-aewz-durood-rep-step' }) +
        '<div class="aewz-field-group">' +
          '<div class="aewz-search-box">' + mIcon('search') + '<input type="search" id="aewz-durood-search" class="aewz-input aewz-search-in" value="' + esc(sheetState.duroodQuery) + '" placeholder="' + esc(t('Search Durood (Ibrahimi, Tunajjina, Shifa, Nariya...)', 'درود تلاش کریں (ابراہیمی، تنجینا، شفاء، ناریہ...)')) + '"></div>' +
        '</div>' +
        '<div class="aewz-preset-list" id="aewz-durood-list">' + renderDuroodPickerListHtml(sheetState.duroodQuery, ur) + '</div>';
      footHtml = '<button type="button" class="aewz-btn-sec aewz-full-btn" data-aewz-close-sheet="1">' + esc(t('Done', 'مکمل')) + '</button>';
    } else if (mode === 'zikr') {
      title = t('Add Zikr, Dua or Topic', 'ذکر، دعا یا موضوع شامل کریں');
      var subBody = '';
      if (sheetState.zikrTab === 'presets') {
        subBody =
          renderRepeatStepperHtml({ inputId: 'aewz-zikr-repeat', value: sheetState.zikrRepeat, label: t('Repeat Count', 'تعدادِ تکرار'), dataAttr: 'data-aewz-zikr-rep-in', stepAttr: 'data-aewz-zikr-rep-step' }) +
          '<div class="aewz-preset-list">' +
            DUA_PRESETS.map(function (p) {
              var hasAudio = Boolean(sanitizeAudioUrl(p.audio_url) || resolveTaleemAudioUrl(p.arabic) || (p.surah && p.ayah_start));
              return '<div class="aewz-preset-row">' +
                '<div class="aewz-preset-copy">' +
                  '<div class="aewz-preset-head">' +
                    '<span class="aewz-preset-title">' + esc(ur && p.title_ur ? p.title_ur : p.title) + '</span>' +
                    (hasAudio ? '<span class="aewz-audio-tag">' + mIcon('volume_up') + '<span>' + esc(t('Audio', 'آڈیو')) + '</span></span>' : '') +
                  '</div>' +
                  '<div class="aewz-preset-ar ae-ar" lang="ar" dir="rtl">' + esc(p.arabic.slice(0, 105)) + '</div>' +
                '</div>' +
                '<button type="button" class="aewz-mini-add" data-aewz-add-preset="' + esc(p.id) + '">' + mIcon('add') + '<span>' + esc(t('Add', 'شامل')) + '</span></button>' +
              '</div>';
            }).join('') +
          '</div>';
      } else if (sheetState.zikrTab === 'custom') {
        subBody =
          '<div class="aewz-field-group">' +
            '<label class="aewz-field-lbl" for="aewz-ctitle">' + esc(t('Title', 'عنوان')) + '</label>' +
            '<input type="text" id="aewz-ctitle" class="aewz-input" value="' + esc(sheetState.customTitle) + '" placeholder="' + esc(t('e.g. Special Dua / Durood', 'مثلاً خاص دعا یا ذکر')) + '">' +
          '</div>' +
          '<div class="aewz-field-group">' +
            '<label class="aewz-field-lbl" for="aewz-car">' + esc(t('Arabic Text', 'عربی متن')) + '</label>' +
            '<textarea id="aewz-car" class="aewz-input ae-ar" rows="3" dir="rtl" lang="ar" placeholder="' + esc(t('Arabic text...', 'عربی متن درج کریں...')) + '">' + esc(sheetState.customAr) + '</textarea>' +
          '</div>' +
          '<div class="aewz-field-group">' +
            '<label class="aewz-field-lbl" for="aewz-ctr">' + esc(t('Transliteration (optional)', 'تلفظ (اختیاری)')) + '</label>' +
            '<input type="text" id="aewz-ctr" class="aewz-input" value="' + esc(sheetState.customTr) + '" placeholder="' + esc(t('Roman transliteration...', 'رومن تلفظ...')) + '">' +
          '</div>' +
          '<div class="aewz-details-grid">' +
            '<input type="text" id="aewz-cur" class="aewz-input ae-ur" dir="rtl" lang="ur" value="' + esc(sheetState.customUr) + '" placeholder="' + esc(t('Urdu translation (optional)...', 'اردو ترجمہ (اختیاری)...')) + '">' +
            '<input type="text" id="aewz-cen" class="aewz-input" value="' + esc(sheetState.customEn) + '" placeholder="' + esc(t('English meaning (optional)...', 'انگریزی مفہوم (اختیاری)...')) + '">' +
          '</div>' +
          renderRepeatStepperHtml({ inputId: 'aewz-crep', value: sheetState.zikrRepeat, label: t('Repeat Count', 'تعدادِ تکرار'), dataAttr: 'data-aewz-zikr-rep-in', stepAttr: 'data-aewz-zikr-rep-step' });
        footHtml =
          '<button type="button" class="aewz-btn-sec" data-aewz-close-sheet="1">' + esc(t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="aewz-btn-pri" data-aewz-add-custom="1">' + mIcon('add_circle') + '<span>' + esc(t('Add Custom Text', 'ذاتی متن شامل کریں')) + '</span></button>';
      } else {
        subBody = renderTopicsSubTabHtml(ur);
      }

      bodyHtml =
        '<div class="aewz-subtabs" role="tablist">' +
          '<button type="button" class="aewz-subtab' + (sheetState.zikrTab === 'presets' ? ' active' : '') + '" data-aewz-zikr-tab="presets">' + esc(t('Quick Duas', 'مسنون اذکار')) + '</button>' +
          '<button type="button" class="aewz-subtab' + (sheetState.zikrTab === 'custom' ? ' active' : '') + '" data-aewz-zikr-tab="custom">' + esc(t('Custom Text', 'ذاتی متن')) + '</button>' +
          '<button type="button" class="aewz-subtab' + (sheetState.zikrTab === 'topics' ? ' active' : '') + '" data-aewz-zikr-tab="topics">' + esc(t('Topics & Search', 'موضوعات')) + '</button>' +
        '</div>' + subBody;
      if (!footHtml) {
        footHtml = '<button type="button" class="aewz-btn-sec aewz-full-btn" data-aewz-close-sheet="1">' + esc(t('Done', 'مکمل')) + '</button>';
      }
    } else if (mode === 'edit') {
      var it = draft.items[sheetState.editIdx];
      if (!it) { closeStepSheet(); return; }
      var sid = Number(it.surah) || 0;
      var a1 = Number(it.ayah_start) || 0;
      var a2 = Number(it.ayah_end || a1) || 0;
      var metaE = sid > 0 ? getSurahMeta(sid) : null;
      var isFullS = Boolean(metaE && a1 === 1 && a2 === metaE.total);
      var isMultiA = sid > 0 && a2 > a1 && it.stepKind !== 'tasmiyah';
      title = t('Edit Step #' + (sheetState.editIdx + 1), 'مرحلہ #' + (sheetState.editIdx + 1) + ' کی ترمیم');

      var bismEditHtml = '';
      if (sid > 0 && it.stepKind !== 'tasmiyah') {
        if (sid === 9) {
          bismEditHtml = renderBismillahControlHtml(9, 'forbidden');
        } else if (sid !== 1) {
          bismEditHtml = '<div class="aewz-field-group">' +
            '<div class="aewz-field-lbl">' + esc(t('Bismillah Before Recitation', 'تلاوت سے پہلے بسم اللہ')) + '</div>' +
            '<div class="aewz-subtabs">' +
              '<button type="button" class="aewz-subtab' + (sheetState.bismillahMode === 'each_cycle' ? ' active' : '') + '" data-aewz-edit-bism="each_cycle">' + esc(t('Each Repeat', 'ہر چکر')) + '</button>' +
              '<button type="button" class="aewz-subtab' + (sheetState.bismillahMode === 'once' ? ' active' : '') + '" data-aewz-edit-bism="once">' + esc(t('Once at Start', 'شروع میں ایک بار')) + '</button>' +
              '<button type="button" class="aewz-subtab' + (sheetState.bismillahMode === 'off' ? ' active' : '') + '" data-aewz-edit-bism="off">' + esc(t('Off', 'بند')) + '</button>' +
            '</div>' +
          '</div>';
        }
      }

      bodyHtml =
        '<div class="aewz-field-group">' +
          '<label class="aewz-field-lbl" for="aewz-edit-title">' + esc(t('Step Title', 'مرحلے کا عنوان')) + '</label>' +
          '<input type="text" id="aewz-edit-title" class="aewz-input" value="' + esc(sheetState.editTitle) + '">' +
        '</div>' +
        renderRepeatStepperHtml({ inputId: 'aewz-sheet-repeat', value: sheetState.repeat, label: t('Repeat Count', 'تعدادِ تکرار'), dataAttr: 'data-aewz-sheet-rep-in', stepAttr: 'data-aewz-sheet-rep-step' }) +
        (isMultiA ? '<div id="aewz-sheet-repmode-wrap" data-full-surah="' + (isFullS ? '1' : '0') + '">' + renderRepeatModeCardsHtml(isFullS, sheetState.repeatMode, sheetState.repeat) + '</div>' : '') +
        bismEditHtml +
        '<div class="aewz-field-group">' +
          '<label class="aewz-field-lbl" for="aewz-sheet-note">' + esc(t('Note (optional)', 'نوٹ (اختیاری)')) + '</label>' +
          '<input type="text" id="aewz-sheet-note" class="aewz-input" value="' + esc(sheetState.note) + '">' +
        '</div>' +
        (!sid ? (
          '<div class="aewz-field-group">' +
            '<label class="aewz-field-lbl" for="aewz-edit-ar">' + esc(t('Arabic Text', 'عربی متن')) + '</label>' +
            '<textarea id="aewz-edit-ar" class="aewz-input ae-ar" rows="3" dir="rtl" lang="ar">' + esc(sheetState.editArabic) + '</textarea>' +
          '</div>' +
          '<div class="aewz-field-group">' +
            '<label class="aewz-field-lbl" for="aewz-edit-tr">' + esc(t('Transliteration', 'تلفظ')) + '</label>' +
            '<input type="text" id="aewz-edit-tr" class="aewz-input" value="' + esc(sheetState.editTr) + '">' +
          '</div>' +
          '<div class="aewz-details-grid">' +
            '<input type="text" id="aewz-edit-ur" class="aewz-input ae-ur" dir="rtl" lang="ur" value="' + esc(sheetState.editUr) + '" placeholder="' + esc(t('Urdu translation', 'اردو ترجمہ')) + '">' +
            '<input type="text" id="aewz-edit-en" class="aewz-input" value="' + esc(sheetState.editEn) + '" placeholder="' + esc(t('English meaning', 'انگریزی مفہوم')) + '">' +
          '</div>'
        ) : '');
      footHtml =
        '<button type="button" class="aewz-btn-sec" data-aewz-close-sheet="1">' + esc(t('Cancel', 'منسوخ')) + '</button>' +
        '<button type="button" class="aewz-btn-pri" data-aewz-commit-edit="1">' + mIcon('check') + '<span>' + esc(t('Save Step', 'تبدیلی محفوظ کریں')) + '</span></button>';
    } else if (mode === 'templates') {
      var visTpls = wsVisibleTemplates();
      title = wsTitle('studio_templates', 'Ready Wazaif', 'تیار وظائف') + ' (' + visTpls.length + ')';
      var confTpl = sheetState.confirmTemplateId
        ? visTpls.filter(function (x) { return x.id === sheetState.confirmTemplateId; })[0]
        : null;
      var confTplTitle = confTpl ? wsTitle(confTpl.fid, confTpl.title, confTpl.title_ur) : '';
      var confirmBanner = confTpl ? (
        '<div class="aewz-tpl-confirm">' +
          '<div class="aewz-tpl-confirm-txt">' + esc(t(
            'Your draft already has ' + draft.items.length + ' step' + (draft.items.length === 1 ? '' : 's') + '. Replace with "' + confTplTitle + '" or append?',
            'آپ کے مسودے میں پہلے سے ' + draft.items.length + ' مراحل موجود ہیں۔ کیا "' + confTplTitle + '" سے تبدیل کریں یا آگے شامل کریں؟'
          )) + '</div>' +
          '<div class="aewz-tpl-confirm-btns">' +
            '<button type="button" class="aewz-btn-pri" data-aewz-tpl-confirm="replace:' + esc(confTpl.id) + '">' + esc(t('Replace', 'تبدیل کریں')) + '</button>' +
            '<button type="button" class="aewz-btn-sec" data-aewz-tpl-confirm="append:' + esc(confTpl.id) + '">' + esc(t('Append', 'آگے شامل')) + '</button>' +
            '<button type="button" class="aewz-text-btn" data-aewz-tpl-confirm="cancel">' + esc(t('Cancel', 'منسوخ')) + '</button>' +
          '</div>' +
        '</div>'
      ) : '';

      bodyHtml = confirmBanner + '<div class="aewz-tpl-list">' + visTpls.map(function (tpl) {
        var svg = TPL_MEDALLION_SVGS[tpl.icon] || TPL_MEDALLION_SVGS.shield;
        var totalCycles = tpl.steps.reduce(function (acc, s) {
          var p = s.type === 'preset' ? findDuaPreset(s.id) : null;
          return acc + (s.rep || (p && p.repeat) || 1);
        }, 0);
        var metaText = (ur && tpl.summary_ur) ? tpl.summary_ur : (tpl.summary || (tpl.steps.length + ' ' + t('Steps', 'مراحل') + ' · ' + totalCycles + ' ' + t('Cycles', 'چکر')));
        var tplTitle = wsTitle(tpl.fid, tpl.title, tpl.title_ur);
        return '<button type="button" class="aewz-tpl-row' + (tpl.featured ? ' is-featured' : '') + '" data-aewz-tpl="' + esc(tpl.id) + '">' +
          '<span class="aewz-tpl-orb tone-' + esc(tpl.tone || 'gold') + '">' + svg + '</span>' +
          '<span class="aewz-tpl-copy">' +
            '<span class="aewz-tpl-badge">' + esc(ur ? tpl.badge_ur : tpl.badge) + '</span>' +
            '<span class="aewz-tpl-title">' + esc(tplTitle) + '</span>' +
            '<span class="aewz-tpl-meta">' + esc(metaText) + '</span>' +
          '</span>' +
          mIcon(ur ? 'chevron_left' : 'chevron_right', 'aewz-tpl-go') +
        '</button>';
      }).join('') + '</div>';
      footHtml = '<button type="button" class="aewz-btn-sec aewz-full-btn" data-aewz-close-sheet="1">' + esc(t('Close', 'بند کریں')) + '</button>';
    }

    host.setAttribute('dir', ur ? 'rtl' : 'ltr');
    host.innerHTML =
      '<div class="aewz-sheet-head">' +
        '<div class="aewz-sheet-handle" aria-hidden="true"></div>' +
        '<div class="aewz-sheet-top">' +
          '<h4 class="aewz-sheet-title">' + esc(title) + '</h4>' +
          '<button type="button" class="aewz-sheet-close" data-aewz-close-sheet="1" aria-label="' + esc(t('Close', 'بند کریں')) + '">' + mIcon('close') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="aewz-sheet-body">' + bodyHtml + '</div>' +
      '<div class="aewz-sheet-foot">' + footHtml + '</div>';
  }

  function syncSheetInputs() {
    var noteEl = document.getElementById('aewz-sheet-note');
    if (noteEl) sheetState.note = noteEl.value;
    var ct = document.getElementById('aewz-ctitle');
    var car = document.getElementById('aewz-car');
    var ctr = document.getElementById('aewz-ctr');
    var cur = document.getElementById('aewz-cur');
    var cen = document.getElementById('aewz-cen');
    if (ct) sheetState.customTitle = ct.value;
    if (car) sheetState.customAr = car.value;
    if (ctr) sheetState.customTr = ctr.value;
    if (cur) sheetState.customUr = cur.value;
    if (cen) sheetState.customEn = cen.value;

    var et = document.getElementById('aewz-edit-title');
    var ear = document.getElementById('aewz-edit-ar');
    var etr = document.getElementById('aewz-edit-tr');
    var eur = document.getElementById('aewz-edit-ur');
    var een = document.getElementById('aewz-edit-en');
    if (et) sheetState.editTitle = et.value;
    if (ear) sheetState.editArabic = ear.value;
    if (etr) sheetState.editTr = etr.value;
    if (eur) sheetState.editUr = eur.value;
    if (een) sheetState.editEn = een.value;

    var repIn = document.getElementById('aewz-sheet-repeat');
    if (repIn) sheetState.repeat = clampRepeat(repIn.value, sheetState.repeat || 1);
    var dRepIn = document.getElementById('aewz-durood-repeat');
    if (dRepIn) sheetState.duroodRepeat = clampRepeat(dRepIn.value, sheetState.duroodRepeat || 1);
    var zRepIn = document.getElementById('aewz-zikr-repeat') || document.getElementById('aewz-crep');
    if (zRepIn) sheetState.zikrRepeat = clampRepeat(zRepIn.value, sheetState.zikrRepeat || 1);
    var qref = document.getElementById('aewz-range-quickref');
    if (qref) sheetState.quickRef = qref.value;
    var rFrom = document.getElementById('aewz-range-from');
    var rTo = document.getElementById('aewz-range-to');
    if (rFrom || rTo) {
      var m = getSurahMeta(sheetState.surah);
      if (rFrom) sheetState.ayahFrom = Math.max(1, Math.min(m.total, parseInt(rFrom.value, 10) || 1));
      if (rTo) sheetState.ayahTo = Math.max(sheetState.ayahFrom, Math.min(m.total, parseInt(rTo.value, 10) || sheetState.ayahFrom));
    }
  }

  /* ==========================================================================
     GLOBAL EVENT DELEGATION (STUDIO + SHEET + AUDIO EXCLUSION + LIFECYCLE)
     ========================================================================== */
  function bindGlobalListeners() {
    if (globalListenersBound || !isBrowser()) return;
    globalListenersBound = true;

    // Mutual audio exclusion with Al-Ehsan core player
    document.addEventListener('ae:audio-change', function (e) {
      if (suppressingAEStop) return;
      if (e && e.detail && e.detail.playing && isPlaying()) {
        pausePlayback();
      }
    });

    // Crash-safe checkpoint persistence on background / pagehide
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        suspendChimeCtx();
        if (runtime.active && runtime.plan && runtime.status !== 'completed') {
          var idx = runtime.gapPendingNextIdx >= 0 ? runtime.gapPendingNextIdx : runtime.trackIdx;
          saveCheckpointForTrack(runtime.plan, idx);
        }
      } else if (runtime.status === 'guided' && runtime.theaterOpen) {
        updateGuidedCountdownDOM();
      }
    });
    global.addEventListener('pagehide', function () {
      suspendChimeCtx();
      if (runtime.active && runtime.plan && runtime.status !== 'completed') {
        var idx = runtime.gapPendingNextIdx >= 0 ? runtime.gapPendingNextIdx : runtime.trackIdx;
        saveCheckpointForTrack(runtime.plan, idx);
      }
    });
    global.addEventListener('storage', function (ev) {
      if (!ev || !ev.key) return;
      if (ev.key === STUDIO_KEY || ev.key === CHECKPOINT_KEY || ev.key === SETTINGS_KEY) {
        loadStore();
        loadSettings();
        renderStudio();
      }
    });

    // Sync Recitation Theater live when global Reading & Display Settings change
    document.addEventListener('ae:reading-change', function () {
      if (runtime.theaterOpen && runtime.plan) {
        renderTheaterDynamic();
      }
    });

    // Live-sync Studio controls, templates, and theater when AEFeatures changes
    global.addEventListener('ae-features-changed', function () {
      if (sheetState.open && sheetState.mode === 'templates') {
        if (wsVisibleTemplates().length === 0) {
          closeStepSheet();
        } else {
          renderStepSheet();
        }
      }
      if (!wsVis('studio_theater')) {
        if (runtime.active || runtime.theaterOpen || runtime.minimized) {
          stopPlayback();
        } else {
          renderMiniBar();
        }
      }
      renderStudio();
    });

    // Escape key closes sheet, theater jump bar/drawer, or minimizes theater; Tab traps focus in open overlays
    document.addEventListener('keydown', function (e) {
      var hostSheet = document.getElementById('ae-sheet-overlay');
      if (hostSheet && !hostSheet.hidden) return;
      if (e.key === 'Escape') {
        if (handleBack()) {
          e.preventDefault();
        }
        return;
      }
      if (e.key === 'Tab') {
        var activeTrap = null;
        var sheetOv = document.getElementById('ae-wz-sheet-overlay');
        if (sheetOv && sheetOv.classList.contains('open')) {
          activeTrap = sheetOv;
        } else {
          var qDr = document.getElementById('aewz-drawer-queue');
          var rDr = document.getElementById('aewz-drawer-reciter');
          var thModal = document.getElementById('ae-wz-theater');
          if (qDr && qDr.classList.contains('open')) activeTrap = qDr;
          else if (rDr && rDr.classList.contains('open')) activeTrap = rDr;
          else if (thModal && thModal.classList.contains('open')) activeTrap = thModal;
        }
        if (activeTrap) {
          var focusables = Array.prototype.slice.call(
            activeTrap.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
          ).filter(function (el) { return el.offsetParent !== null; });
          if (focusables.length) {
            var first = focusables[0];
            var last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        }
      }
    });

    // Delegated clicks inside studio container & bottom sheet
    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;

      var inStudio = studioView.container && studioView.container.contains(target);
      var sheetOv = document.getElementById('ae-wz-sheet-overlay');
      var inSheet = sheetOv && sheetOv.contains(target);
      if (!inStudio && !inSheet) return;

      if (target.hasAttribute('data-aewz-close-sheet') && !target.closest('button')) {
        closeStepSheet();
        return;
      }

      var btn = target.closest('button');
      if (!btn) return;

      if (btn.hasAttribute('data-aewz-close-sheet')) {
        closeStepSheet();
        return;
      }

      // Voice search mic inside Wazifa Studio Ayah search
      var voiceTarget = btn.getAttribute('data-ds-voice-search');
      if (voiceTarget === 'aewz-ayah-search') {
        if (isPlaying()) pausePlayback();
        var engVoice = global.AESearchEngine;
        if (engVoice && typeof engVoice.startVoiceQuranSearch === 'function') {
          if (typeof engVoice.setVoiceCallback === 'function') {
            engVoice.setVoiceCallback(function (bestQ, alts) {
              var spoken = String(bestQ || '').trim();
              if (!spoken) return;
              sheetState.searchQuery = spoken;
              sheetState.searchVoiceAlts = Array.isArray(alts) && alts.length ? alts.slice() : [spoken];
              var inp = document.getElementById('aewz-ayah-search');
              if (inp) inp.value = spoken;
              refreshSheetSearchInPlace();
            });
          }
          engVoice.startVoiceQuranSearch(btn);
        } else {
          toast(t('Voice search is unavailable in this browser.', 'اس براؤزر میں صوتی تلاش دستیاب نہیں ہے۔'));
        }
        return;
      }

      // Studio tabs
      var tab = btn.getAttribute('data-aewz-tab');
      if (tab) {
        if (tab === 'builder' && !wsVis('studio_tab_builder')) return;
        if (tab === 'manager' && !wsVis('studio_tab_manager')) return;
        if (studioView.tab === 'builder') syncDraftHeaderInputs();
        setStudioTab(tab);
        if (tab === 'builder' && !draft.editSlug && !draft.items.length && !draft.title) {
          resetDraft(null);
        }
        renderStudio();
        return;
      }

      var act = btn.getAttribute('data-aewz-act');
      if (act === 'new-wazifa') {
        if (!wsVis('studio_tab_builder')) return;
        resetDraft(null, { skipSavedDraft: false });
        setStudioTab('builder');
        renderStudio();
        return;
      }
      if (act === 'open-templates') {
        if (wsVisibleTemplates().length === 0) return;
        openStepSheet('templates');
        return;
      }
      if (act === 'import-json') {
        triggerImportJsonFile();
        return;
      }
      if (act === 'discard-draft') {
        clearSavedDraftSnapshot();
        resetDraft(null, { skipSavedDraft: true });
        renderStudio();
        toast(t('Started fresh Wazifa draft.', 'نیا وظیفہ مسودہ شروع ہو گیا۔'));
        return;
      }
      if (act === 'toggle-details') {
        syncDraftHeaderInputs();
        draft.detailsOpen = !draft.detailsOpen;
        renderStudio();
        return;
      }
      if (act === 'wrap-durood') {
        wrapDraftWithDurood();
        return;
      }
      if (act === 'clear-draft') {
        if (!pendingClearConfirm) {
          pendingClearConfirm = true;
          if (pendingClearTimer) clearTimeout(pendingClearTimer);
          pendingClearTimer = setTimeout(function () { pendingClearConfirm = false; renderStudio(); }, 4500);
          renderStudio();
          return;
        }
        pendingClearConfirm = false;
        if (pendingClearTimer) { clearTimeout(pendingClearTimer); pendingClearTimer = null; }
        draft.items = [];
        persistDraftSnapshot();
        renderStudio();
        toast(t('Cleared all steps.', 'تمام مراحل صاف ہو گئے۔'));
        return;
      }

      // Manager actions
      var playSlug = btn.getAttribute('data-aewz-play');
      if (playSlug) { playWazifa(playSlug, { resumeFromCheckpoint: false }); return; }

      var resumeSlug = btn.getAttribute('data-aewz-resume');
      if (resumeSlug) { playWazifa(resumeSlug, { resumeFromCheckpoint: true }); return; }

      var playStepAttr = btn.getAttribute('data-aewz-play-step');
      if (playStepAttr) {
        var ps = playStepAttr.split(':');
        playWazifa(ps[0], { startStepIdx: parseInt(ps[1], 10) || 0, startCycleNum: 1 });
        return;
      }

      var readSlug = btn.getAttribute('data-aewz-read');
      if (readSlug) {
        studioView.readSlug = readSlug;
        studioView.readCounts = getReadCountsMap(readSlug);
        setStudioTab('read');
        renderStudio();
        return;
      }

      var resetAllSlug = btn.getAttribute('data-aewz-read-reset-all');
      if (resetAllSlug) {
        var rAllLit = getLitanyBySlug(resetAllSlug);
        if (rAllLit && Array.isArray(rAllLit.verses)) {
          resetAllReadCounts(resetAllSlug);
          var readRootR = studioView.container ? (studioView.container.querySelector('.aewz-read-view') || studioView.container) : null;
          if (readRootR) {
            for (var ri = 0; ri < rAllLit.verses.length; ri++) {
              var cEl = readRootR.querySelector('[data-aewz-read-card="' + ri + '"]');
              var rRep = Math.max(1, parseInt(rAllLit.verses[ri].repeat, 10) || 1);
              if (cEl && global.AERecitation && typeof global.AERecitation.patchCounterDock === 'function') {
                global.AERecitation.patchCounterDock(cEl, 0, rRep);
              }
            }
            if (global.AERecitation && typeof global.AERecitation.patchMastheadProgress === 'function') {
              global.AERecitation.patchMastheadProgress(readRootR, 0, rAllLit.verses.length, 'steps completed', 'مراحل مکمل');
            }
            var doneBanR = readRootR.querySelector('#aewz-read-all-done');
            if (doneBanR) doneBanR.hidden = true;
          }
          if (global.AERecitation && typeof global.AERecitation.playFeedback === 'function') {
            global.AERecitation.playFeedback('reset');
          } else {
            haptic('light');
          }
          toast(t('Counters reset for this session.', 'اس نشست کی تمام گنتی ری سیٹ ہو گئی۔'));
        }
        return;
      }

      var cntAction = btn.getAttribute('data-rec-cnt-action');
      if (cntAction && studioView.tab === 'read') {
        var rKey = btn.getAttribute('data-rec-cnt-key');
        var rIdx = parseInt(rKey, 10);
        var rLit = getLitanyBySlug(studioView.readSlug);
        if (rLit && Array.isArray(rLit.verses) && rLit.verses[rIdx]) {
          var rep = Math.max(1, parseInt(rLit.verses[rIdx].repeat, 10) || 1);
          var prev = getStepReadCount(rLit.slug, rIdx);
          var next = prev;
          var fbKind = 'tap';

          if (cntAction === 'toggle') {
            next = prev >= rep ? 0 : rep;
            fbKind = next >= rep ? 'complete' : 'undo';
          } else if (cntAction === 'inc') {
            if (prev >= rep) return;
            next = Math.min(rep, prev + 1);
            fbKind = next >= rep ? 'complete' : 'tap';
          } else if (cntAction === 'dec') {
            if (prev <= 0) return;
            next = Math.max(0, prev - 1);
            fbKind = 'undo';
          } else if (cntAction === 'plus10') {
            if (prev >= rep) return;
            next = Math.min(rep, prev + 10);
            fbKind = next >= rep ? 'complete' : 'tap';
          } else if (cntAction === 'reset') {
            if (prev <= 0) return;
            next = 0;
            fbKind = 'reset';
          } else {
            return;
          }

          var totalSteps = rLit.verses.length;
          var prevAllDone = totalSteps > 0 && countCompletedReadSteps(rLit) >= totalSteps;
          setStepReadCount(rLit.slug, rIdx, next);
          var doneNow = countCompletedReadSteps(rLit);
          var allDoneNow = totalSteps > 0 && doneNow >= totalSteps;

          var cardEl = btn.closest('.ae-rec-card') || btn.closest('.aewz-read-step');
          var readRoot = studioView.container ? (studioView.container.querySelector('.aewz-read-view') || studioView.container) : null;
          if (global.AERecitation) {
            if (cardEl && typeof global.AERecitation.patchCounterDock === 'function') {
              global.AERecitation.patchCounterDock(cardEl, next, rep);
            }
            if (readRoot && typeof global.AERecitation.patchMastheadProgress === 'function') {
              global.AERecitation.patchMastheadProgress(readRoot, doneNow, totalSteps, 'steps completed', 'مراحل مکمل');
            }
            if (typeof global.AERecitation.playFeedback === 'function') {
              global.AERecitation.playFeedback(fbKind);
            }
          } else {
            haptic(fbKind === 'complete' ? 'success' : 'light');
          }

          var doneBanner = readRoot ? readRoot.querySelector('#aewz-read-all-done') : null;
          if (doneBanner) doneBanner.hidden = !allDoneNow;

          if (allDoneNow && !prevAllDone) {
            toast(t(
              'Alhamdulillah! All ' + totalSteps + ' steps completed. Tap "Mark Done Today" to save today\'s completion.',
              'الحمد للہ! تمام ' + totalSteps + ' مراحل مکمل ہو گئے۔ آج کی تکمیل محفوظ کرنے کے لیے "آج مکمل نشان" پر ٹیپ کریں۔'
            ));
          } else if (next >= rep && prev < rep && !allDoneNow && readRoot && global.AERecitation && typeof global.AERecitation.resolveLayers === 'function') {
            var curLayers = global.AERecitation.resolveLayers();
            if (curLayers && curLayers.autoAdvance) {
              var nextCard = null;
              for (var ni = rIdx + 1; ni < totalSteps; ni++) {
                var nRep = Math.max(1, parseInt(rLit.verses[ni].repeat, 10) || 1);
                if (getStepReadCount(rLit.slug, ni) < nRep) {
                  nextCard = readRoot.querySelector('[data-aewz-read-card="' + ni + '"]');
                  break;
                }
              }
              if (nextCard && typeof nextCard.scrollIntoView === 'function') {
                setTimeout(function () {
                  try { nextCard.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
                }, 220);
              }
            }
          }
        }
        return;
      }

      var doneSlug = btn.getAttribute('data-aewz-done');
      if (doneSlug) { markLitanyCompleted(doneSlug); return; }

      var pdfSlug = btn.getAttribute('data-aewz-pdf');
      if (pdfSlug) { printWazifaPdf(pdfSlug); return; }

      var editSlug = btn.getAttribute('data-aewz-edit');
      if (editSlug) {
        if (!wsVis('studio_tab_builder')) return;
        openBuilder(editSlug);
        return;
      }

      var shareSlug = btn.getAttribute('data-aewz-share');
      if (shareSlug) { shareWazifaText(shareSlug); return; }

      var copySlug = btn.getAttribute('data-aewz-copy');
      if (copySlug) { copyWazifaText(copySlug); return; }

      var dupSlug = btn.getAttribute('data-aewz-dup');
      if (dupSlug) { duplicateLitany(dupSlug); return; }

      var expSlug = btn.getAttribute('data-aewz-export');
      if (expSlug) { exportSingleJson(expSlug); return; }

      var delSlug = btn.getAttribute('data-aewz-del');
      if (delSlug) { deleteLitany(delSlug); return; }

      // Builder schedule pill
      var schedId = btn.getAttribute('data-aewz-sched');
      if (schedId) {
        syncDraftHeaderInputs();
        draft.schedule = schedId;
        persistDraftSnapshot();
        renderStudio();
        return;
      }

      // Builder quick 1-tap presets
      var quickPre = btn.getAttribute('data-aewz-quick-preset');
      if (quickPre) {
        syncDraftHeaderInputs();
        var pr = findDuaPreset(quickPre);
        if (pr) {
          draft.items.push(presetToVerseObj(pr, { rep: 1 }));
          persistDraftSnapshot();
          renderStudio({ scrollToNewStep: true });
          toast(t('Added "' + pr.title + '"', '"' + (pr.title_ur || pr.title) + '" شامل ہو گیا'));
        }
        return;
      }

      // Builder open bottom sheet
      var openSh = btn.getAttribute('data-aewz-sheet');
      if (openSh) { openStepSheet(openSh); return; }

      // Builder timeline controls
      var editStepIdx = btn.getAttribute('data-aewz-edit-step');
      if (editStepIdx !== null) {
        openStepSheet('edit', { editIdx: parseInt(editStepIdx, 10) });
        return;
      }

      var togRm = btn.getAttribute('data-aewz-toggle-repmode');
      if (togRm !== null) {
        syncDraftHeaderInputs();
        var itRm = draft.items[parseInt(togRm, 10)];
        if (itRm) {
          itRm.repeatMode = itRm.repeatMode === 'per_ayah' ? 'whole_cycle' : 'per_ayah';
          persistDraftSnapshot();
          renderStudio();
        }
        return;
      }

      var cycBism = btn.getAttribute('data-aewz-cycle-bism');
      if (cycBism !== null) {
        syncDraftHeaderInputs();
        var itB = draft.items[parseInt(cycBism, 10)];
        if (itB && Number(itB.surah) > 0 && Number(itB.surah) !== 1 && Number(itB.surah) !== 9) {
          var order = ['each_cycle', 'once', 'off'];
          var curIdx = order.indexOf(sanitizeBismillahMode(itB.surah, itB.bismillahMode, itB.ayah_start, itB.stepKind));
          var nextM = order[(curIdx + 1) % order.length];
          itB.bismillahMode = nextM;
          itB.bismillah = (nextM === 'each_cycle' || nextM === 'once');
          persistDraftSnapshot();
          renderStudio();
        }
        return;
      }

      var qRepStep = btn.getAttribute('data-aewz-qrep-step');
      if (qRepStep) {
        syncDraftHeaderInputs();
        var pStep = qRepStep.split(':');
        var qi = parseInt(pStep[0], 10);
        var qd = parseInt(pStep[1], 10);
        if (draft.items[qi]) {
          draft.items[qi].repeat = clampRepeat((draft.items[qi].repeat || 1) + qd, 1);
          persistDraftSnapshot();
          if (!patchStepperInPlace(btn, draft.items[qi].repeat)) renderStudio();
          else updateBuilderFooterOnly();
        }
        return;
      }

      var qMv = btn.getAttribute('data-aewz-qmv');
      if (qMv) {
        syncDraftHeaderInputs();
        var pm = qMv.split(':');
        var mi = parseInt(pm[0], 10);
        var md = parseInt(pm[1], 10);
        var targetI = mi + md;
        if (targetI >= 0 && targetI < draft.items.length) {
          var tmpItem = draft.items[mi];
          draft.items[mi] = draft.items[targetI];
          draft.items[targetI] = tmpItem;
          persistDraftSnapshot();
          renderStudio();
        }
        return;
      }

      var qDup = btn.getAttribute('data-aewz-qdup');
      if (qDup !== null) {
        syncDraftHeaderInputs();
        var di = parseInt(qDup, 10);
        if (draft.items[di]) {
          draft.items.splice(di + 1, 0, JSON.parse(JSON.stringify(draft.items[di])));
          persistDraftSnapshot();
          renderStudio();
        }
        return;
      }

      var qDel = btn.getAttribute('data-aewz-qdel');
      if (qDel !== null) {
        syncDraftHeaderInputs();
        var delI = parseInt(qDel, 10);
        if (draft.items[delI]) {
          draft.items.splice(delI, 1);
          persistDraftSnapshot();
          renderStudio();
        }
        return;
      }

      // Builder Save / Save & Play
      var saveMode = btn.getAttribute('data-aewz-save');
      if (saveMode) { saveDraftLitany(saveMode); return; }

      // Template click (with Replace/Append guard when draft has steps)
      var tplId = btn.getAttribute('data-aewz-tpl');
      if (tplId) {
        if (wsVisibleTemplates().length === 0) return;
        if (draft.items.length > 0 && sheetState.open && sheetState.mode === 'templates') {
          sheetState.confirmTemplateId = tplId;
          renderStepSheet();
          return;
        }
        btn.disabled = true;
        loadWazifaTemplate(tplId).finally(function () { btn.disabled = false; });
        return;
      }

      var tplConf = btn.getAttribute('data-aewz-tpl-confirm');
      if (tplConf) {
        if (tplConf === 'cancel') {
          sheetState.confirmTemplateId = null;
          renderStepSheet();
          return;
        }
        var tc = tplConf.split(':');
        btn.disabled = true;
        loadWazifaTemplate(tc[1], { append: tc[0] === 'append' }).finally(function () { btn.disabled = false; });
        return;
      }

      // Sheet controls
      var pickSurah = btn.getAttribute('data-aewz-pick-surah');
      if (pickSurah) {
        syncSheetInputs();
        var sid = parseInt(pickSurah, 10) || 1;
        var sm = getSurahMeta(sid);
        sheetState.surah = sid;
        sheetState.ayahFrom = 1;
        sheetState.ayahTo = sheetState.mode === 'surah' ? sm.total : Math.min(sm.total, 5);
        sheetState.bismillahMode = defaultBismillahModeForSurah(sid, sheetState.ayahFrom);
        renderStepSheet();
        if (sheetState.mode === 'range') refreshRangePreview();
        return;
      }

      if (btn.hasAttribute('data-aewz-apply-quickref')) {
        syncSheetInputs();
        var parsedRef = parseQuickRefString(sheetState.quickRef);
        if (!parsedRef) {
          toast(t('Try formats like 2:255, 2:285-286, alam nashrah 1-4, or kursi', 'مثال: 2:255، 2:285-286، alam nashrah 1-4، یا kursi'));
          return;
        }
        sheetState.surah = parsedRef.s;
        sheetState.ayahFrom = parsedRef.a1;
        sheetState.ayahTo = parsedRef.a2;
        sheetState.bismillahMode = defaultBismillahModeForSurah(parsedRef.s, parsedRef.a1);
        renderStepSheet();
        refreshRangePreview();
        return;
      }

      var sRepMode = btn.getAttribute('data-aewz-sheet-repmode');
      if (sRepMode) {
        syncSheetInputs();
        sheetState.repeatMode = sRepMode === 'per_ayah' ? 'per_ayah' : 'whole_cycle';
        renderStepSheet();
        return;
      }

      var sEditBism = btn.getAttribute('data-aewz-edit-bism');
      if (sEditBism) {
        syncSheetInputs();
        sheetState.bismillahMode = sEditBism;
        renderStepSheet();
        return;
      }

      var sRepStep = btn.getAttribute('data-aewz-sheet-rep-step');
      if (sRepStep) {
        syncSheetInputs();
        sheetState.repeat = clampRepeat(sheetState.repeat + parseInt(sRepStep, 10), 1);
        if (!patchStepperInPlace(btn, sheetState.repeat)) {
          renderStepSheet();
          if (sheetState.mode === 'range') refreshRangePreview();
        } else {
          refreshSheetRepeatModeInPlace();
        }
        return;
      }

      var dRepStep = btn.getAttribute('data-aewz-durood-rep-step');
      if (dRepStep) {
        syncSheetInputs();
        sheetState.duroodRepeat = clampRepeat(sheetState.duroodRepeat + parseInt(dRepStep, 10), 1);
        sheetState.duroodRepeatTouched = true;
        if (!patchStepperInPlace(btn, sheetState.duroodRepeat)) renderStepSheet();
        return;
      }

      var zRepStep = btn.getAttribute('data-aewz-zikr-rep-step');
      if (zRepStep) {
        syncSheetInputs();
        sheetState.zikrRepeat = clampRepeat(sheetState.zikrRepeat + parseInt(zRepStep, 10), 1);
        sheetState.zikrRepeatTouched = true;
        if (!patchStepperInPlace(btn, sheetState.zikrRepeat)) renderStepSheet();
        return;
      }

      var zTab = btn.getAttribute('data-aewz-zikr-tab');
      if (zTab) {
        syncSheetInputs();
        sheetState.zikrTab = zTab;
        renderStepSheet();
        return;
      }

      if (btn.hasAttribute('data-aewz-commit-surah')) {
        syncSheetInputs();
        var mSur = getSurahMeta(sheetState.surah);
        btn.disabled = true;
        addSurahSelectionToDraft(mSur.id, 1, mSur.total, {
          repeat: sheetState.repeat,
          repeatMode: sheetState.repeatMode,
          bismillahMode: sheetState.bismillahMode,
          note: sheetState.note
        }).then(function (ok) { if (ok) closeStepSheet(); }).finally(function () { btn.disabled = false; });
        return;
      }

      if (btn.hasAttribute('data-aewz-commit-range')) {
        syncSheetInputs();
        btn.disabled = true;
        addSurahSelectionToDraft(sheetState.surah, sheetState.ayahFrom, sheetState.ayahTo, {
          repeat: sheetState.repeat,
          repeatMode: sheetState.repeatMode,
          bismillahMode: sheetState.bismillahMode,
          note: sheetState.note
        }).then(function (ok) { if (ok) closeStepSheet(); }).finally(function () { btn.disabled = false; });
        return;
      }

      var addDuroodKey = btn.getAttribute('data-aewz-add-durood');
      if (addDuroodKey) {
        syncSheetInputs();
        var cat = getDuroodCatalog();
        var dItem = cat.filter(function (x) { return x._key === addDuroodKey; })[0];
        if (dItem) {
          var dRep = (sheetState.duroodRepeatTouched || sheetState.duroodRepeat > 1) ? sheetState.duroodRepeat : (dItem.repeat || 1);
          draft.items.push(presetToVerseObj(dItem, { rep: dRep }));
          persistDraftSnapshot();
          renderStudio({ scrollToNewStep: true });
          toast(t('Added "' + dItem.title + '" (' + dRep + 'x)', '"' + (dItem.title_ur || dItem.title) + '" شامل ہو گیا'));
        }
        return;
      }

      var addPreId = btn.getAttribute('data-aewz-add-preset');
      if (addPreId) {
        syncSheetInputs();
        var dp = findDuaPreset(addPreId);
        if (dp) {
          var zRep = (sheetState.zikrRepeatTouched || sheetState.zikrRepeat > 1) ? sheetState.zikrRepeat : (dp.repeat || 1);
          draft.items.push(presetToVerseObj(dp, { rep: zRep }));
          persistDraftSnapshot();
          renderStudio({ scrollToNewStep: true });
          toast(t('Added "' + dp.title + '" (' + zRep + 'x)', '"' + (dp.title_ur || dp.title) + '" شامل ہو گیا'));
        }
        return;
      }

      if (btn.hasAttribute('data-aewz-add-custom')) {
        syncSheetInputs();
        var cTitle = sheetState.customTitle.trim();
        var cAr = sheetState.customAr.trim();
        if (!cTitle && !cAr) {
          toast(t('Enter a title or Arabic text.', 'عنوان یا عربی متن درج کریں۔'));
          return;
        }
        draft.items.push(normalizeStepItem({
          stepKind: 'dua',
          title: cTitle || t('Custom Dua / Zikr', 'ذاتی دعا / ذکر'),
          surah: 0,
          ayah_start: 0,
          ayah_end: 0,
          repeat: clampRepeat(sheetState.zikrRepeat, 1),
          repeatMode: 'whole_cycle',
          bismillahMode: 'off',
          arabic: cAr,
          transliteration: sheetState.customTr.trim(),
          translation_ur: sheetState.customUr.trim(),
          translation_en: sheetState.customEn.trim(),
          note: '',
          audio_url: resolveTaleemAudioUrl(cAr) || null
        }));
        persistDraftSnapshot();
        closeStepSheet();
        renderStudio({ scrollToNewStep: true });
        toast(t('Added custom step.', 'ذاتی مرحلہ شامل ہو گیا۔'));
        return;
      }

      var addTopicV = btn.getAttribute('data-aewz-add-topicv');
      if (addTopicV) {
        var tv = addTopicV.split(':');
        if (isBlockedAdvancedTopic(tv[0])) return;
        var tData = global.TOPIC_DATA && global.TOPIC_DATA[tv[0]];
        var vObj = tData && tData.verses && tData.verses[parseInt(tv[1], 10)];
        if (vObj) {
          draft.items.push(normalizeStepItem({
            title: vObj.title || (vObj.surah ? (vObj.surah_name + ' (' + vObj.surah + ':' + (vObj.ayah_display || vObj.ayah_start) + ')') : 'Topic Step'),
            title_ur: vObj.title_ur || '',
            surah: Number(vObj.surah) || 0,
            surah_name: vObj.surah_name || '',
            surah_name_ar: vObj.surah_name_ar || '',
            ayah_start: Number(vObj.ayah_start) || 0,
            ayah_end: Number(vObj.ayah_end || vObj.ayah_start) || 0,
            ayah_display: String(vObj.ayah_display || vObj.ayah_start || ''),
            repeat: clampRepeat(vObj.repeat, 1),
            repeatMode: 'whole_cycle',
            bismillahMode: defaultBismillahModeForSurah(vObj.surah, vObj.ayah_start),
            arabic: vObj.arabic || '',
            transliteration: vObj.transliteration || '',
            translation_ur: vObj.translation_ur || '',
            translation_en: vObj.translation_en || '',
            note: vObj.note || '',
            tafseer: vObj.tafseer || '',
            virtue: vObj.virtue || '',
            source_note: vObj.source_note || vObj.source || '',
            audio_url: sanitizeAudioUrl(vObj.audio_url) || resolveTaleemAudioUrl(vObj.arabic) || ''
          }));
          persistDraftSnapshot();
          renderStudio({ scrollToNewStep: true });
          toast(t('Added step from topic.', 'موضوع سے مرحلہ شامل ہو گیا۔'));
        }
        return;
      }

      var addTopicAll = btn.getAttribute('data-aewz-add-topic-all');
      if (addTopicAll) {
        if (isBlockedAdvancedTopic(addTopicAll)) return;
        var tdAll = global.TOPIC_DATA && global.TOPIC_DATA[addTopicAll];
        if (tdAll && Array.isArray(tdAll.verses) && tdAll.verses.length) {
          var slice = tdAll.verses.slice(0, 200);
          slice.forEach(function (vObj2) {
            draft.items.push(normalizeStepItem({
              title: vObj2.title || (vObj2.surah ? (vObj2.surah_name + ' (' + vObj2.surah + ':' + (vObj2.ayah_display || vObj2.ayah_start) + ')') : 'Topic Step'),
              title_ur: vObj2.title_ur || '',
              surah: Number(vObj2.surah) || 0,
              surah_name: vObj2.surah_name || '',
              surah_name_ar: vObj2.surah_name_ar || '',
              ayah_start: Number(vObj2.ayah_start) || 0,
              ayah_end: Number(vObj2.ayah_end || vObj2.ayah_start) || 0,
              ayah_display: String(vObj2.ayah_display || vObj2.ayah_start || ''),
              repeat: clampRepeat(vObj2.repeat, 1),
              repeatMode: 'whole_cycle',
              bismillahMode: defaultBismillahModeForSurah(vObj2.surah, vObj2.ayah_start),
              arabic: vObj2.arabic || '',
              transliteration: vObj2.transliteration || '',
              translation_ur: vObj2.translation_ur || '',
              translation_en: vObj2.translation_en || '',
              note: vObj2.note || '',
              tafseer: vObj2.tafseer || '',
              virtue: vObj2.virtue || '',
              source_note: vObj2.source_note || vObj2.source || '',
              audio_url: sanitizeAudioUrl(vObj2.audio_url) || resolveTaleemAudioUrl(vObj2.arabic) || ''
            }));
          });
          persistDraftSnapshot();
          closeStepSheet();
          renderStudio({ scrollToNewStep: true });
          toast(t('Added ' + slice.length + ' steps from "' + (tdAll.title || addTopicAll) + '"', slice.length + ' مراحل شامل ہو گئے'));
        }
        return;
      }

      var addRef = btn.getAttribute('data-aewz-add-ref');
      if (addRef) {
        var rp = addRef.split(':');
        btn.disabled = true;
        addSurahSelectionToDraft(parseInt(rp[0], 10), parseInt(rp[1], 10), parseInt(rp[1], 10), { repeat: 1 })
          .finally(function () { btn.disabled = false; });
        return;
      }

      if (btn.hasAttribute('data-aewz-commit-edit')) {
        syncSheetInputs();
        var item = draft.items[sheetState.editIdx];
        if (item) {
          item.title = sheetState.editTitle.trim() || item.title;
          item.repeat = clampRepeat(sheetState.repeat, 1);
          item.repeatMode = sheetState.repeatMode === 'per_ayah' ? 'per_ayah' : 'whole_cycle';
          item.bismillahMode = sanitizeBismillahMode(item.surah, sheetState.bismillahMode, item.ayah_start, item.stepKind);
          item.bismillah = (item.bismillahMode === 'each_cycle' || item.bismillahMode === 'once');
          item.note = sheetState.note.trim();
          if (!Number(item.surah)) {
            item.arabic = sheetState.editArabic.trim();
            item.transliteration = sheetState.editTr.trim();
            item.translation_ur = sheetState.editUr.trim();
            item.translation_en = sheetState.editEn.trim();
            var tAu = resolveTaleemAudioUrl(item.arabic);
            if (tAu && !sanitizeAudioUrl(item.audio_url)) item.audio_url = tAu;
          }
          persistDraftSnapshot();
          closeStepSheet();
          renderStudio();
          toast(t('Step updated.', 'مرحلہ محفوظ ہو گیا۔'));
        }
        return;
      }
    });

    // Delegated input & change handlers
    document.addEventListener('input', function (e) {
      var el = e.target;
      if (!el) return;

      if (el.id === 'aewz-bld-title' || el.id === 'aewz-bld-title-ur' || el.id === 'aewz-bld-intro') {
        syncDraftHeaderInputs();
        return;
      }

      var qRepAttr = el.getAttribute('data-aewz-qrep-in');
      if (qRepAttr !== null) {
        var idx = parseInt(qRepAttr, 10);
        if (draft.items[idx] && el.value !== '') {
          draft.items[idx].repeat = clampRepeat(el.value, 1);
          persistDraftSnapshot();
          updateBuilderFooterOnly();
        }
        return;
      }

      if (el.id === 'aewz-surah-search') {
        sheetState.surahQuery = el.value;
        var sList = document.getElementById('aewz-surah-list');
        if (sList) sList.innerHTML = renderSurahPickerListHtml(sheetState.surahQuery, sheetState.surah);
        return;
      }

      if (el.id === 'aewz-durood-search') {
        sheetState.duroodQuery = el.value;
        var dList = document.getElementById('aewz-durood-list');
        if (dList) dList.innerHTML = renderDuroodPickerListHtml(sheetState.duroodQuery, isUr());
        return;
      }

      if (el.id === 'aewz-topic-filter') {
        sheetState.topicFilterQuery = el.value;
        refreshSheetTopicsInPlace();
        return;
      }

      if (el.id === 'aewz-ayah-search') {
        sheetState.searchQuery = el.value;
        sheetState.searchVoiceAlts = null;
        refreshSheetSearchInPlace();
        return;
      }

      if (el.id === 'aewz-range-from' || el.id === 'aewz-range-to') {
        syncSheetInputs();
        refreshRangePreview();
        refreshRangeRepeatModeInPlace();
        return;
      }

      if (el.id === 'aewz-sheet-repeat' || el.id === 'aewz-durood-repeat' || el.id === 'aewz-zikr-repeat' || el.id === 'aewz-crep') {
        if (el.id === 'aewz-durood-repeat') sheetState.duroodRepeatTouched = true;
        if (el.id === 'aewz-zikr-repeat' || el.id === 'aewz-crep') sheetState.zikrRepeatTouched = true;
        syncSheetInputs();
        if (el.id === 'aewz-sheet-repeat') {
          patchStepperInPlace(el, sheetState.repeat);
          refreshSheetRepeatModeInPlace();
        } else if (el.id === 'aewz-durood-repeat') {
          patchStepperInPlace(el, sheetState.duroodRepeat);
        } else {
          patchStepperInPlace(el, sheetState.zikrRepeat);
        }
        return;
      }
    });

    document.addEventListener('change', function (e) {
      var el = e.target;
      if (!el) return;

      if (el.id === 'aewz-sheet-bism-toggle') {
        sheetState.bismillahMode = el.checked ? 'each_cycle' : 'off';
        renderStepSheet();
        if (sheetState.mode === 'range') refreshRangePreview();
        return;
      }

      if (el.id === 'aewz-topic-select') {
        if (isBlockedAdvancedTopic(el.value)) return;
        sheetState.topicPickerSlug = el.value;
        refreshSheetTopicsInPlace();
        return;
      }

      if (el.getAttribute('data-aewz-qrep-in') !== null) {
        var idx = parseInt(el.getAttribute('data-aewz-qrep-in'), 10);
        if (draft.items[idx]) {
          draft.items[idx].repeat = clampRepeat(el.value, 1);
          el.value = String(draft.items[idx].repeat);
          persistDraftSnapshot();
          patchStepperInPlace(el, draft.items[idx].repeat);
          updateBuilderFooterOnly();
        }
        return;
      }
    });
  }

  /* ==========================================================================
     PUBLIC API (window.AEWazifaStudio)
     ========================================================================== */
  function initOnce() {
    loadSettings();
    loadStore();
    bindGlobalListeners();
  }

  function setStudioTab(nextTab, opts) {
    var skipHist = Boolean(opts && opts.skipHistory);
    studioView.tab = nextTab;
    if (skipHist) return;
    if (nextTab === 'read' || nextTab === 'builder') {
      if (!studioView.subTabHistPushed) {
        studioView.subTabHistPushed = true;
        if (global.AE && typeof global.AE.pushHistoryStep === 'function') {
          global.AE.pushHistoryStep('wz-' + nextTab);
        }
      } else if (global.AE && typeof global.AE.replaceHistoryStep === 'function') {
        global.AE.replaceHistoryStep('wz-' + nextTab);
      }
    } else if (nextTab === 'manager' && studioView.subTabHistPushed) {
      studioView.subTabHistPushed = false;
      if (global.AE && typeof global.AE.popHistoryStep === 'function') {
        global.AE.popHistoryStep(1);
      }
    }
  }

  function handleBack(fromPopState) {
    var silentOpts = { silentHistory: Boolean(fromPopState) };
    var sheetOv = isBrowser() ? document.getElementById('ae-wz-sheet-overlay') : null;
    if (sheetState.open || (sheetOv && sheetOv.classList.contains('open'))) {
      closeStepSheet(silentOpts);
      return true;
    }
    var qDr = isBrowser() ? document.getElementById('aewz-drawer-queue') : null;
    var rDr = isBrowser() ? document.getElementById('aewz-drawer-reciter') : null;
    if (
      runtime.queueDrawerOpen ||
      runtime.reciterDrawerOpen ||
      (qDr && qDr.classList.contains('open')) ||
      (rDr && rDr.classList.contains('open'))
    ) {
      closeTheaterDrawers(silentOpts);
      return true;
    }
    if (runtime.jumpInputOpen) {
      runtime.jumpInputOpen = false;
      renderTheaterDynamic();
      return true;
    }
    var thModal = isBrowser() ? document.getElementById('ae-wz-theater') : null;
    if (runtime.theaterOpen || (thModal && thModal.classList.contains('open'))) {
      minimizeTheater(silentOpts);
      return true;
    }
    return false;
  }

  function handleTabBack(fromPopState) {
    if (!studioView.container || !studioView.container.isConnected) return false;
    if (studioView.tab === 'read' || studioView.tab === 'builder') {
      if (!wsVis('studio_tab_manager')) return false;
      if (fromPopState && !studioView.subTabHistPushed) return false;
      if (studioView.tab === 'builder') syncDraftHeaderInputs();
      setStudioTab('manager', { skipHistory: Boolean(fromPopState) });
      if (fromPopState) studioView.subTabHistPushed = false;
      renderStudio();
      return true;
    }
    return false;
  }

  function resetSubTabHistory(opts) {
    var hadSub = studioView.subTabHistPushed;
    studioView.subTabHistPushed = false;
    if (hadSub && !(opts && opts.silentHistory) && global.AE && typeof global.AE.popHistoryStep === 'function') {
      global.AE.popHistoryStep(1);
    }
  }

  function mount(containerEl, opts) {
    initOnce();
    migrateLegacyCustomWazifas();
    if (!containerEl) return;
    var o = opts || {};
    var isSameMount = studioView.container === containerEl;
    studioView.container = containerEl;
    if (!isSameMount) studioView.subTabHistPushed = false;
    if (o.editSlug && wsVis('studio_tab_builder')) {
      var ex = getLitanyBySlug(o.editSlug);
      resetDraft(ex);
      studioView.tab = 'builder';
      if (!studioView.subTabHistPushed && global.AE && typeof global.AE.pushHistoryStep === 'function') {
        studioView.subTabHistPushed = true;
        global.AE.pushHistoryStep('wz-builder');
      } else if (studioView.subTabHistPushed && global.AE && typeof global.AE.replaceHistoryStep === 'function') {
        global.AE.replaceHistoryStep('wz-builder');
      }
    } else if (o.readSlug && wsVis('studio_tab_manager') && getLitanyBySlug(o.readSlug)) {
      studioView.readSlug = o.readSlug;
      studioView.readCounts = getReadCountsMap(o.readSlug);
      studioView.readDate = todayStr();
      studioView.tab = 'read';
      if (!studioView.subTabHistPushed && global.AE && typeof global.AE.pushHistoryStep === 'function') {
        studioView.subTabHistPushed = true;
        global.AE.pushHistoryStep('wz-read');
      } else if (studioView.subTabHistPushed && global.AE && typeof global.AE.replaceHistoryStep === 'function') {
        global.AE.replaceHistoryStep('wz-read');
      }
    } else if (o.tab === 'builder' && wsVis('studio_tab_builder')) {
      studioView.tab = 'builder';
      if (!draft.editSlug && !draft.items.length && !draft.title) {
        resetDraft(null);
      }
      if (!studioView.subTabHistPushed && global.AE && typeof global.AE.pushHistoryStep === 'function') {
        studioView.subTabHistPushed = true;
        global.AE.pushHistoryStep('wz-builder');
      } else if (studioView.subTabHistPushed && global.AE && typeof global.AE.replaceHistoryStep === 'function') {
        global.AE.replaceHistoryStep('wz-builder');
      }
    } else {
      studioView.tab = 'manager';
      if (studioView.subTabHistPushed) {
        studioView.subTabHistPushed = false;
        if (global.AE && typeof global.AE.popHistoryStep === 'function') {
          global.AE.popHistoryStep(1);
        }
      }
    }
    renderStudio();
  }

  function openManager() {
    initOnce();
    if (!wsVis('studio_tab_manager')) {
      renderStudio();
      return;
    }
    setStudioTab('manager');
    renderStudio();
  }

  function openBuilder(editSlug) {
    initOnce();
    if (!wsVis('studio_tab_builder')) {
      renderStudio();
      return;
    }
    var ex = editSlug ? getLitanyBySlug(editSlug) : null;
    resetDraft(ex);
    setStudioTab('builder');
    renderStudio();
  }

  function getLitanies() {
    initOnce();
    return store.litanies.slice();
  }

  function isOpen() {
    var thModal = isBrowser() ? document.getElementById('ae-wz-theater') : null;
    var sheetOv = isBrowser() ? document.getElementById('ae-wz-sheet-overlay') : null;
    return Boolean(
      (runtime && (runtime.theaterOpen || runtime.queueDrawerOpen || runtime.reciterDrawerOpen)) ||
      (sheetState && sheetState.open) ||
      (thModal && thModal.classList.contains('open')) ||
      (sheetOv && sheetOv.classList.contains('open'))
    );
  }

  initOnce();

  global.AEWazifaStudio = {
    version: '1.0.0',
    mount: mount,
    openManager: openManager,
    openBuilder: openBuilder,
    openTemplates: function () { openStepSheet('templates'); },
    isOpen: isOpen,
    handleBack: handleBack,
    handleTabBack: handleTabBack,
    resetSubTabHistory: resetSubTabHistory,
    closeStepSheet: closeStepSheet,
    playWazifa: playWazifa,
    pause: pausePlayback,
    pausePlayback: pausePlayback,
    resumePlayback: resumePlayback,
    stopPlayback: stopPlayback,
    isPlaying: isPlaying,
    getLitanies: getLitanies,
    getCheckpoint: getCheckpoint,
    markCompleted: markLitanyCompleted,
    compilePlan: compilePlan,
    parseQuickRef: parseQuickRefString,
    DUA_PRESETS: DUA_PRESETS,
    WAZIFA_TEMPLATES: WAZIFA_TEMPLATES
  };
})(typeof window !== 'undefined' ? window : globalThis);
