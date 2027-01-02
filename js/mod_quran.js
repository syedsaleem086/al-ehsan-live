/* ==========================================================================
   Al-Ehsan Product 1: Holy Qur'an & Noorani Qaidah (Hardoi Edition)
   Views: quran, quran-surahs, quran-paras, quran-mushaf, quran-reader,
          quran-bookmarks, quran-tafsir, quran-qaida
   Modes: normal (Continuous / With Translation), mushaf15 (Single-Line 15-Line), wbw
   Contextual Sheet: AE.registerProductSheet('quran', openQuranSettingsSheet)
   100% Offline · Strict AlQuran Neo v5x1 · Hanafi Dual-Madd · Nastaliq 400
   ========================================================================== */
(function (global) {
  'use strict';

  const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const BISMILLAH_AR = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ';
  const SAJDAH_DUA_AR = 'سَجَدَ وَجْهِيَ لِلَّذِيْ خَلَقَهٗ وَصَوَّرَهٗ وَشَقَّ سَمْعَهٗ وَبَصَرَهٗ بِحَوْلِهٖ وَقُوَّتِهٖ فَتَبَارَكَ اللّٰهُ أَحْسَنُ الْخَالِقِيْنَ';
  const SAJDAH_DUA_EN = 'My face prostrates to the One Who created it, shaped it, and opened its hearing and sight by His power and strength. Blessed is Allah, the Best of creators.';
  const SAJDAH_DUA_UR = 'میرے چہرے نے اس ذات کو سجدہ کیا جس نے اسے پیدا کیا، اس کی صورت بنائی اور اپنی قوت و طاقت سے اس کے کان اور آنکھیں کھولیں، پس بابرکت ہے اللہ جو سب سے بہترین خالق ہے۔';

  const RECITERS = Object.freeze([
    { id: 'Alafasy_128kbps', name: 'Mishary Rashid Alafasy', ur: 'مشاری راشد العفاسی' },
    { id: 'Abdul_Basit_Murattal_192kbps', name: 'Abdul Basit (Murattal)', ur: 'عبد الباسط عبد الصمد (مرتل)' },
    { id: 'Husary_128kbps', name: 'Mahmoud Khalil Al-Husary', ur: 'محمود خلیل الحصری' },
    { id: 'Minshawy_Murattal_192kbps', name: 'Muhammad Siddiq Al-Minshawi', ur: 'محمد صدیق المنشاوی' },
    { id: 'Abdurrahmaan_As-Sudais_192kbps', name: 'Abdurrahman As-Sudais', ur: 'عبد الرحمن السدیس' },
    { id: 'Saood_ash-Shuraym_192kbps', name: 'Saud Al-Shuraim', ur: 'سعود الشریم' },
    { id: 'Ghamadi_40kbps', name: 'Saad Al-Ghamdi', ur: 'سعد الغامدی' }
  ]);

  const DEFAULT_URDU_VOICE = 'translations/urdu_shamshad_ali_khan_46kbps';
  const WBW_RECITER_IDS = new Set([
    'Alafasy_128kbps',
    'Abdul_Basit_Murattal_192kbps',
    'Abdul_Basit_Mujawwad_128kbps',
    'Husary_128kbps',
    'Saood_ash-Shuraym_128kbps',
    'Hani_Rifai_192kbps'
  ]);
  function isWbwReciter(recId) {
    if (!recId) return false;
    if (typeof global.isWbwSupportedReciter === 'function') return Boolean(global.isWbwSupportedReciter(recId));
    return WBW_RECITER_IDS.has(recId);
  }
  const FALLBACK_URDU_VOICES = Object.freeze([
    { id: 'translations/urdu_shamshad_ali_khan_46kbps', name: 'Shamshad Ali Khan (Urdu Translation)', ur: 'شمشاد علی خان (اردو ترجمہ)' },
    { id: 'translations/urdu_farhat_hashmi', name: 'Dr. Farhat Hashmi (Lafzi Urdu)', ur: 'ڈاکٹر فرحت ہاشمی (لفظی ترجمہ)' }
  ]);

  const AUTOSCROLL_MIN_SPEED = 0.2;
  const AUTOSCROLL_MAX_SPEED = 2.0;
  const AUTOSCROLL_BASE_PX_PER_SEC = 60;
  const AUTOSCROLL_PRESETS = Object.freeze([0.25, 0.5, 0.75, 1, 1.5, 2]);
  const IS_WEBKIT_ENGINE = (typeof navigator !== 'undefined') &&
    /AppleWebKit/i.test(navigator.userAgent || '') &&
    !/Chrome|CriOS|Edg|OPR|Android/i.test(navigator.userAgent || '');

  function clampAutoScrollSpeed(v) {
    const n = Number(v);
    if (!isFinite(n)) return 1;
    const clamped = Math.max(AUTOSCROLL_MIN_SPEED, Math.min(AUTOSCROLL_MAX_SPEED, n));
    return Math.round(clamped * 20) / 20;
  }
  function formatAutoScrollSpeed(v) {
    const s = clampAutoScrollSpeed(v);
    return parseFloat(s.toFixed(2)) + '×';
  }
  function getAutoScrollPaceLabel(v) {
    const s = clampAutoScrollSpeed(v);
    if (s <= 0.35) return L('Very Slow', 'بہت آہستہ');
    if (s <= 0.65) return L('Slow', 'آہستہ');
    if (s <= 0.9) return L('Gentle', 'ہلکا');
    if (s <= 1.15) return L('Normal', 'نارمل');
    if (s <= 1.55) return L('Brisk', 'چست');
    return L('Fast', 'تیز');
  }

  const PLAY_SPEEDS = [0.75, 1, 1.25, 1.5];
  const FONT_WEIGHT_STROKES = Object.freeze({
    regular: '0em',
    medium: '0.015em',
    semibold: '0.026em',
    bold: '0.038em'
  });
  const FONT_WEIGHT_OPTS = Object.freeze([
    { id: 'regular', en: 'Regular', ur: 'عام' },
    { id: 'medium', en: 'Medium', ur: 'درمیانہ' },
    { id: 'semibold', en: 'Semi-Bold', ur: 'گہرا' },
    { id: 'bold', en: 'Bold', ur: 'موٹا' }
  ]);

  const QUICK_JUMPS = Object.freeze([
    { surah: 2, ayah: 255, en: 'Ayatul Kursi', ur: 'آیت الکرسی' },
    { surah: 18, ayah: 1, en: 'Al-Kahf', ur: 'الکہف' },
    { surah: 36, ayah: 1, en: 'Yaseen', ur: 'یٰسٓ' },
    { surah: 55, ayah: 1, en: 'Ar-Rahman', ur: 'الرحمن' },
    { surah: 56, ayah: 1, en: 'Al-Waqiah', ur: 'الواقعہ' },
    { surah: 67, ayah: 1, en: 'Al-Mulk', ur: 'الملک' }
  ]);

  const MANZILS_BASE = Object.freeze([
    { num: 1, dayEn: 'Day 1 (Friday)', dayUr: 'پہلا دن (جمعہ)', startS: 1, endS: 4, rangeEn: 'Al-Fatihah to An-Nisa', rangeUr: 'الفاتحہ تا النساء' },
    { num: 2, dayEn: 'Day 2 (Saturday)', dayUr: 'دوسرا دن (ہفتہ)', startS: 5, endS: 9, rangeEn: 'Al-Ma\'idah to At-Tawbah', rangeUr: 'المائدہ تا التوبہ' },
    { num: 3, dayEn: 'Day 3 (Sunday)', dayUr: 'تیسرا دن (اتوار)', startS: 10, endS: 16, rangeEn: 'Yunus to An-Nahl', rangeUr: 'یونس تا النحل' },
    { num: 4, dayEn: 'Day 4 (Monday)', dayUr: 'چوتھا دن (پیر)', startS: 17, endS: 25, rangeEn: 'Al-Isra to Al-Furqan', rangeUr: 'بنی اسرائیل تا الفرقان' },
    { num: 5, dayEn: 'Day 5 (Tuesday)', dayUr: 'پانچواں دن (منگل)', startS: 26, endS: 36, rangeEn: 'Ash-Shu\'ara to Yaseen', rangeUr: 'الشعراء تا یٰسٓ' },
    { num: 6, dayEn: 'Day 6 (Wednesday)', dayUr: 'چھٹا دن (بدھ)', startS: 37, endS: 49, rangeEn: 'As-Saffat to Al-Hujurat', rangeUr: 'الصافات تا الحجرات' },
    { num: 7, dayEn: 'Day 7 (Thursday)', dayUr: 'ساتواں دن (جمعرات)', startS: 50, endS: 114, rangeEn: 'Qaf to An-Nas', rangeUr: 'قٓ تا الناس' }
  ]);

  const FALLBACK_SAJDAHS = Object.freeze([
    { num: 1, vk: '7:206', s: 7, a: 206, page: 176, line: 15 },
    { num: 2, vk: '13:15', s: 13, a: 15, page: 251, line: 5 },
    { num: 3, vk: '16:50', s: 16, a: 50, page: 272, line: 11 },
    { num: 4, vk: '17:109', s: 17, a: 109, page: 293, line: 11 },
    { num: 5, vk: '19:58', s: 19, a: 58, page: 309, line: 11 },
    { num: 6, vk: '22:18', s: 22, a: 18, page: 334, line: 5 },
    { num: 7, vk: '25:60', s: 25, a: 60, page: 365, line: 10 },
    { num: 8, vk: '27:26', s: 27, a: 26, page: 379, line: 1 },
    { num: 9, vk: '32:15', s: 32, a: 15, page: 416, line: 9 },
    { num: 10, vk: '38:24', s: 38, a: 24, page: 454, line: 15 },
    { num: 11, vk: '41:38', s: 41, a: 38, page: 480, line: 13 },
    { num: 12, vk: '53:62', s: 53, a: 62, page: 528, line: 12 },
    { num: 13, vk: '84:21', s: 84, a: 21, page: 589, line: 14 },
    { num: 14, vk: '96:19', s: 96, a: 19, page: 597, line: 15 }
  ]);

  /* Authentic Hardoi Noorani Qaidah drill items for Takhtis 2..29 (Takhti 1 uses QAIDA_CURRICULUM.letters) */
  const QAIDA_DRILLS = Object.freeze({
    2: [
      { ar: 'لَا', tr: 'Laam-Alif', tip: 'Lam joined with Alif' },
      { ar: 'بَا', tr: 'Baa-Alif', tip: 'Initial Baa (1 dot below) + Alif' },
      { ar: 'تَا', tr: 'Taa-Alif', tip: 'Initial Taa (2 dots above) + Alif' },
      { ar: 'ثَا', tr: 'Thaa-Alif', tip: 'Initial Thaa (3 dots above) + Alif' },
      { ar: 'نَا', tr: 'Noon-Alif', tip: 'Initial Noon (1 dot above) + Alif' },
      { ar: 'یَا', tr: 'Yaa-Alif', tip: 'Initial Yaa (2 dots below) + Alif' },
      { ar: 'بَتَ', tr: 'Baa-Taa', tip: 'Baa joined into final Taa' },
      { ar: 'نَبَتَ', tr: 'Noon-Baa-Taa', tip: 'Three joined tooth-letters' },
      { ar: 'یَخْشٰی', tr: 'Yaa-Khaa-Sheen-Yaa', tip: 'Compound Quranic form' }
    ],
    3: [
      { ar: 'اَ', tr: 'A (Zabar)', tip: 'Short crisp Fatha, never stretch' },
      { ar: 'اِ', tr: 'I (Zer)', tip: 'Short crisp Kasra, clear Ma\'roof sound' },
      { ar: 'اُ', tr: 'U (Pesh)', tip: 'Short crisp Zamma, round lips fully' },
      { ar: 'بَ', tr: 'Ba', tip: 'Baa with Zabar, brisk 1 count' },
      { ar: 'بِ', tr: 'Bi', tip: 'Baa with Zer, brisk 1 count' },
      { ar: 'بُ', tr: 'Bu', tip: 'Baa with Pesh, brisk 1 count' },
      { ar: 'دَرَسَ', tr: 'Da-ra-sa', tip: 'Three short Zabar letters' },
      { ar: 'كُتِبَ', tr: 'Ku-ti-ba', tip: 'Pesh, Zer, Zabar in sequence' },
      { ar: 'خُلِقَ', tr: 'Khu-li-qa', tip: 'Heavy Khaa + light Lam + heavy Qaf' }
    ],
    4: [
      { ar: 'بَا', tr: 'Baa (Alif Maddah)', tip: 'Zabar followed by empty Alif: stretch 2 counts' },
      { ar: 'بِیْ', tr: 'Bee (Yaa Maddah)', tip: 'Zer followed by Yaa Sakinah: stretch 2 counts' },
      { ar: 'بُوْ', tr: 'Boo (Waw Maddah)', tip: 'Pesh followed by Waw Sakinah: stretch 2 counts' },
      { ar: 'بٰ', tr: 'Baa (Khara Zabar)', tip: 'Vertical Fatha = Alif Maddah (2 counts)' },
      { ar: 'بٖ', tr: 'Bee (Khari Zer)', tip: 'Vertical Kasra = Yaa Maddah (2 counts)' },
      { ar: 'بٗ', tr: 'Boo (Ulta Pesh)', tip: 'Inverted Zamma = Waw Maddah (2 counts)' },
      { ar: 'نُوْحِیْهَا', tr: 'Noo-hee-haa', tip: 'All three Maddah letters in one word' },
      { ar: 'مٰلِكِ', tr: 'Maa-li-ki', tip: 'Khara Zabar on Meem (2 counts)' },
      { ar: 'رَسُوْلُهٗ', tr: 'Ra-soo-lu-hoo', tip: 'Waw Maddah + Ulta Pesh' }
    ],
    5: [
      { ar: 'بَوْ', tr: 'Baw', tip: 'Waw Sakinah after Zabar: soft quick glide' },
      { ar: 'بَیْ', tr: 'Bay', tip: 'Yaa Sakinah after Zabar: soft quick glide' },
      { ar: 'تَوْ', tr: 'Taw', tip: 'Waw Leen: avoid stretching or Majhool "to"' },
      { ar: 'تَیْ', tr: 'Tay', tip: 'Yaa Leen: avoid Majhool "te"' },
      { ar: 'خَوْفٌ', tr: 'Khaw-fun', tip: 'Heavy Khaa into soft Waw Leen' },
      { ar: 'بَیْتٍ', tr: 'Bay-tin', tip: 'Soft Yaa Leen before Taa' },
      { ar: 'یَوْمَ', tr: 'Yaw-ma', tip: 'Crisp Waw Leen in Yawm' },
      { ar: 'غَیْرِ', tr: 'Ghay-ri', tip: 'Heavy Ghayn + Yaa Leen + light Raa' },
      { ar: 'قُرَیْشٍ', tr: 'Qu-ray-shin', tip: 'Surah Quraish Leen example' }
    ],
    6: [
      { ar: 'قَالَ', tr: 'Qaa-la', tip: 'Heavy Qaf + Alif Maddah + short Lam' },
      { ar: 'قِیْلَ', tr: 'Qee-la', tip: 'Qaf + Yaa Maddah + short Lam' },
      { ar: 'یَقُوْلُ', tr: 'Ya-qoo-lu', tip: 'Short Ya + Qaf with Waw Maddah' },
      { ar: 'اٰمَنَ', tr: 'Aa-ma-na', tip: 'Khara Zabar (2 counts) + short Harakat' },
      { ar: 'خَیْرٌ', tr: 'Khay-run', tip: 'Heavy Khaa + Yaa Leen + Tanween' },
      { ar: 'لَوْحٍ', tr: 'Law-hin', tip: 'Waw Leen + crisp throat Haa' },
      { ar: 'مُوْسٰی', tr: 'Moo-saa', tip: 'Waw Maddah + Khara Zabar' },
      { ar: 'عِیْسٰی', tr: 'Ee-saa', tip: 'Yaa Maddah + Khara Zabar' },
      { ar: 'ذٰلِكَ', tr: 'Dhaa-li-ka', tip: 'Khara Zabar on Dhaal' }
    ],
    7: [
      { ar: 'اً', tr: 'An (Do Zabar)', tip: 'Fathatan: hidden Noon Sakinah sound' },
      { ar: 'اٍ', tr: 'In (Do Zer)', tip: 'Kasratan: clear In sound' },
      { ar: 'اٌ', tr: 'Un (Do Pesh)', tip: 'Zammatan: clear Un sound' },
      { ar: 'بًا', tr: 'Ban', tip: 'Baa with Do Zabar' },
      { ar: 'بٍ', tr: 'Bin', tip: 'Baa with Do Zer' },
      { ar: 'بٌ', tr: 'Bun', tip: 'Baa with Do Pesh' },
      { ar: 'كِتٰبًا', tr: 'Ki-taa-ban', tip: 'Khara Zabar + Do Zabar' },
      { ar: 'عَلِیْمٍ', tr: 'A-lee-min', tip: 'Yaa Maddah + Do Zer' },
      { ar: 'غَفُوْرٌ', tr: 'Gha-foo-run', tip: 'Waw Maddah + Do Pesh' }
    ],
    8: [
      { ar: 'بَنْ', tr: 'Ban (Noon Sakin)', tip: 'Same sound as بًا (Do Zabar)' },
      { ar: 'بِنْ', tr: 'Bin (Noon Sakin)', tip: 'Same sound as بٍ (Do Zer)' },
      { ar: 'بُنْ', tr: 'Bun (Noon Sakin)', tip: 'Same sound as بٌ (Do Pesh)' },
      { ar: 'مِنْ', tr: 'Min', tip: 'Noon Sakinah held cleanly' },
      { ar: 'عَنْ', tr: 'An', tip: 'Mid-throat Ayn + Noon Sakinah' },
      { ar: 'أَنْتَ', tr: 'An-ta', tip: 'Noon Sakinah before Ikhfa letter Taa' },
      { ar: 'كُنْتُمْ', tr: 'Kun-tum', tip: 'Noon Sakinah inside Quranic verb' },
      { ar: 'اَحَدٌ', tr: 'A-ha-dun', tip: 'Tanween at verse end' },
      { ar: 'سَلٰمٌ', tr: 'Sa-laa-mun', tip: 'Khara Zabar + Tanween' }
    ],
    9: [
      { ar: 'مِنْ أَهْلِ', tr: 'Min Ah-li', tip: 'Izhar before Hamza: NO Ghunnah' },
      { ar: 'مِنْهُمْ', tr: 'Min-hum', tip: 'Izhar before Haa: crisp and clear' },
      { ar: 'اَنْعَمْتَ', tr: 'An-am-ta', tip: 'Izhar before Ayn: no nasal hold' },
      { ar: 'وَانْحَرْ', tr: 'Wan-har', tip: 'Izhar before Haa: crisp throat Haa' },
      { ar: 'مِنْ غِلٍّ', tr: 'Min Ghil-lin', tip: 'Izhar before Ghayn: no Ghunnah' },
      { ar: 'مِنْ خَوْفٍ', tr: 'Min Khaw-fin', tip: 'Izhar before Khaa: clear Noon' },
      { ar: 'سَمِیْعٌ عَلِیْمٌ', tr: 'Sa-mee-un A-leem', tip: 'Tanween + Ayn: Izhar Halqi' },
      { ar: 'عَلِیْمٌ حَكِیْمٌ', tr: 'A-lee-mun Ha-keem', tip: 'Tanween + Haa: Izhar Halqi' },
      { ar: 'غَفُوْرٌ حَلِیْمٌ', tr: 'Gha-foo-run Ha-leem', tip: 'Tanween + Haa: clear pronunciation' }
    ],
    10: [
      { ar: 'مِنْ تَحْتِهَا', tr: 'Min tah-ti-haa', tip: 'Ikhfa before Taa: 2-count nasal hide' },
      { ar: 'مِنْ ثَمَرَةٍ', tr: 'Min tha-ma-rah', tip: 'Ikhfa before Thaa: soft nasal hold' },
      { ar: 'اَنْجَیْنٰكُمْ', tr: 'An-jay-naa-kum', tip: 'Ikhfa before Jeem: 2-count Ghunnah' },
      { ar: 'عِنْدَ', tr: 'In-da', tip: 'Ikhfa before Daal' },
      { ar: 'مُنْذِرٌ', tr: 'Mun-dhi-run', tip: 'Ikhfa before Dhaal' },
      { ar: 'اَنْزَلْنَا', tr: 'An-zal-naa', tip: 'Ikhfa before Zaa' },
      { ar: 'اِنْسَانٌ', tr: 'In-saa-nun', tip: 'Ikhfa before Seen' },
      { ar: 'مِنْ قَبْلِ', tr: 'Min qab-li', tip: 'Heavy Ikhfa before heavy Qaaf' },
      { ar: 'مِنْ طَیِّبٰتِ', tr: 'Min tay-yi-baa-ti', tip: 'Heavy Ikhfa before heavy Taa' }
    ],
    11: [
      { ar: 'اَقْ', tr: 'Aq (Qalqalah)', tip: 'Qaaf Sakinah: crisp heavy echo bounce' },
      { ar: 'اَطْ', tr: 'At (Qalqalah)', tip: 'Heavy Taa Sakinah: crisp bounce' },
      { ar: 'اَبْ', tr: 'Ab (Qalqalah)', tip: 'Baa Sakinah: lips bounce cleanly' },
      { ar: 'اَجْ', tr: 'Aj (Qalqalah)', tip: 'Jeem Sakinah: mid-tongue bounce' },
      { ar: 'اَدْ', tr: 'Ad (Qalqalah)', tip: 'Daal Sakinah: tip bounce' },
      { ar: 'خَلَقْنَا', tr: 'Kha-laq-naa', tip: 'Qalqalah Sughra on Qaaf' },
      { ar: 'یَطْمَعُ', tr: 'Yat-ma-u', tip: 'Qalqalah on Taa Sakinah' },
      { ar: 'تَجْرِیْ', tr: 'Taj-ree', tip: 'Qalqalah on Jeem Sakinah' },
      { ar: 'اَحَدْ', tr: 'A-had', tip: 'Strong Qalqalah Kubra at stop' }
    ],
    12: [
      { ar: 'یَأْكُلُ', tr: 'Ya\'-ku-lu', tip: 'Hamza Sakinah: crisp glottal stop' },
      { ar: 'یُؤْمِنُوْنَ', tr: 'Yu\'-mi-noo-na', tip: 'Hamza Sakinah on Waw seat' },
      { ar: 'بِئْسَ', tr: 'Bi\'-sa', tip: 'Hamza Sakinah on Yaa seat' },
      { ar: 'اَلْحَمْدُ', tr: 'Al-ham-du', tip: 'Clean Sukoon on Lam and Meem (no Qalqalah)' },
      { ar: 'نَعْبُدُ', tr: 'Na-bu-du', tip: 'Smooth Ayn Sakinah without bounce' },
      { ar: 'نَسْتَعِیْنُ', tr: 'Nas-ta-ee-nu', tip: 'Crisp Seen Sakinah' },
      { ar: 'اِهْدِنَا', tr: 'Ih-di-naa', tip: 'Clear deep Haa Sakinah' },
      { ar: 'مَغْضُوْبِ', tr: 'Magh-doo-bi', tip: 'Heavy Ghayn Sakinah without Qalqalah' },
      { ar: 'اَلَمْ نَشْرَحْ', tr: 'A-lam nash-rah', tip: 'Meem, Sheen, and Haa Sakinah' }
    ],
    13: [
      { ar: 'اَبَّ', tr: 'Ab-ba', tip: 'Tashdeed: pronounced twice firmly' },
      { ar: 'رَبِّ', tr: 'Rab-bi', tip: 'Firm Baa Mushaddadah' },
      { ar: 'اِنَّ', tr: 'In-na (Ghunnah)', tip: 'Noon Mushaddadah: mandatory 2-count Ghunnah' },
      { ar: 'ثُمَّ', tr: 'Thum-ma (Ghunnah)', tip: 'Meem Mushaddadah: mandatory 2-count Ghunnah' },
      { ar: 'عَمَّ', tr: 'Am-ma', tip: 'Hold nasal Ghunnah on Meem Mushaddadah' },
      { ar: 'جَنَّةٍ', tr: 'Jan-na-tin', tip: 'Hold nasal Ghunnah on Noon Mushaddadah' },
      { ar: 'اِیَّاكَ', tr: 'Iy-yaa-ka', tip: 'Firm Yaa Mushaddadah (no over-sliding)' },
      { ar: 'تَبَّتْ', tr: 'Tab-bat', tip: 'Baa Mushaddadah + Taa Sakinah' },
      { ar: 'النَّاسِ', tr: 'An-naa-si', tip: 'Shamsi + mandatory Noon Ghunnah' }
    ],
    14: [
      { ar: 'رَبَّنَا', tr: 'Rab-ba-naa (Heavy)', tip: 'Raa with Zabar: always Pur (Heavy)' },
      { ar: 'رُزِقْنَا', tr: 'Ru-ziq-naa (Heavy)', tip: 'Raa with Pesh: always Pur (Heavy)' },
      { ar: 'رِزْقًا', tr: 'Riz-qan (Light)', tip: 'Raa with Zer: always Bareek (Light)' },
      { ar: 'اَرْسَلَ', tr: 'Ar-sa-la (Heavy)', tip: 'Raa Sakinah after Zabar: Heavy' },
      { ar: 'قُرْاٰنٌ', tr: 'Qur-aa-nun (Heavy)', tip: 'Raa Sakinah after Pesh: Heavy' },
      { ar: 'فِرْعَوْنَ', tr: 'Fir-aw-na (Light)', tip: 'Raa Sakinah after asli Zer: Light' },
      { ar: 'قِرْطَاسٍ', tr: 'Qir-taa-sin (Heavy)', tip: 'Before Musta\'liyah letter in same word: Heavy' },
      { ar: 'خَیْرٌ', tr: 'Khayr (Light on stop)', tip: 'Raa after Yaa Sakinah on Waqf: Light' },
      { ar: 'بِالشَّرِّ', tr: 'Bish-shar-ri (Light)', tip: 'Raa Mushaddadah with Zer: Light' }
    ],
    15: [
      { ar: 'اَلْقَمَرُ', tr: 'Al-qa-ma-ru (Qamari)', tip: 'Moon letter: pronounce Lam clearly' },
      { ar: 'اَلْحَمْدُ', tr: 'Al-ham-du (Qamari)', tip: 'Haa is Qamari: clear Lam' },
      { ar: 'اَلْكِتٰبُ', tr: 'Al-ki-taa-bu (Qamari)', tip: 'Kaaf is Qamari: clear Lam' },
      { ar: 'اَلْغَفُوْرُ', tr: 'Al-gha-foo-ru (Qamari)', tip: 'Ghayn is Qamari: clear Lam' },
      { ar: 'اَلشَّمْسُ', tr: 'Ash-sham-su (Shamsi)', tip: 'Sun letter: merge Lam into Sheen' },
      { ar: 'اَلرَّحْمٰنُ', tr: 'Ar-rah-maa-nu (Shamsi)', tip: 'Raa is Shamsi: merge Lam into Raa' },
      { ar: 'اَلصِّرَاطَ', tr: 'As-si-raa-ta (Shamsi)', tip: 'Saad is Shamsi: merge Lam into Saad' },
      { ar: 'اَلنَّاسُ', tr: 'An-naa-su (Shamsi)', tip: 'Noon is Shamsi + mandatory Ghunnah' },
      { ar: 'اَلضُّحٰی', tr: 'Ad-du-haa (Shamsi)', tip: 'Zaad is Shamsi: heavy assimilation' }
    ],
    16: [
      { ar: 'هُوَ اللّٰهُ', tr: 'Hu-wal-laa-hu (Heavy)', tip: 'Zabar before Allah: Lam is Pur (Heavy)' },
      { ar: 'نَصْرُ اللّٰهِ', tr: 'Nas-rul-laa-hi (Heavy)', tip: 'Pesh before Allah: Lam is Pur (Heavy)' },
      { ar: 'بِسْمِ اللّٰهِ', tr: 'Bis-mil-laa-hi (Light)', tip: 'Zer before Allah: Lam is Bareek (Light)' },
      { ar: 'لِلّٰهِ', tr: 'Lil-laa-hi (Light)', tip: 'Zer before Allah: Lam is Light' },
      { ar: 'اَللّٰهُمَّ', tr: 'Al-laa-hum-ma (Heavy)', tip: 'Zabar before Allahumma: Lam is Heavy' },
      { ar: 'رَسُوْلُ اللّٰهِ', tr: 'Ra-soo-lul-laa-hi (Heavy)', tip: 'Pesh before Allah: Lam is Heavy' },
      { ar: 'فِیْ دِیْنِ اللّٰهِ', tr: 'Fee dee-nil-laa-hi (Light)', tip: 'Zer before Allah: Lam is Light' },
      { ar: 'سَبِیْلِ اللّٰهِ', tr: 'Sa-bee-lil-laa-hi (Light)', tip: 'Zer before Allah: Lam is Light' },
      { ar: 'قُلِ اللّٰهُمَّ', tr: 'Qu-lil-laa-hum-ma (Light)', tip: 'Zer on Lam before Allahumma: Light' }
    ],
    17: [
      { ar: 'اَلْعٰلَمِیْنَ ← اَلْعٰلَمِیْنْ', tr: 'Al-aa-la-meen', tip: 'Stop on Fatha/Kasra/Zamma -> Sukoon' },
      { ar: 'اَحَدٌ ← اَحَدْ', tr: 'A-had', tip: 'Stop on Do Pesh/Do Zer -> Sukoon + Qalqalah' },
      { ar: 'عَلِیْمًا ← عَلِیْمَا', tr: 'A-lee-maa', tip: 'Stop on Do Zabar -> Alif Maddah (Madd Iwad)' },
      { ar: 'قَارِعَةٌ ← قَارِعَهْ', tr: 'Qaa-ri-ah', tip: 'Stop on round Taa -> Haa Sakinah' },
      { ar: 'رَحْمَةً ← رَحْمَهْ', tr: 'Rah-mah', tip: 'Round Taa with Do Zabar -> Haa Sakinah' },
      { ar: 'مَسَدٍ ← مَسَدْ', tr: 'Ma-sad', tip: 'Stop on Do Zer -> Sukoon + Qalqalah' },
      { ar: 'غَفُوْرًا ← غَفُوْرَا', tr: 'Gha-foo-raa', tip: 'Do Zabar becomes 2-count Alif Maddah' },
      { ar: 'نَسْتَعِیْنُ ← نَسْتَعِیْنْ', tr: 'Nas-ta-een', tip: 'Madd Arid lis-Sukoon (2-4 counts)' },
      { ar: 'حَامِیَةٌ ← حَامِیَهْ', tr: 'Haa-mi-yah', tip: 'Round Taa becomes breathless soft Haa' }
    ],
    18: [
      { ar: 'عِلِّیِّیْنَ', tr: 'Il-liy-yee-na', tip: 'Two consecutive Tashdeeds: Lam then Yaa' },
      { ar: 'اَلْمُزَّمِّلُ', tr: 'Al-muz-zam-mi-lu', tip: 'Zaa Mushaddadah + Meem Mushaddadah (Ghunnah)' },
      { ar: 'اَلْمُدَّثِّرُ', tr: 'Al-mud-dath-thi-ru', tip: 'Daal Mushaddadah + Thaa Mushaddadah' },
      { ar: 'وَیُزَكِّیْهِمْ', tr: 'Wa yu-zak-kee-him', tip: 'Firm Kaaf Mushaddadah' },
      { ar: 'اِلَّا الَّذِیْنَ', tr: 'Il-lal-la-dhee-na', tip: 'Two Lam Mushaddadah in sequence' },
      { ar: 'وَتَبَّ', tr: 'Wa tab-ba', tip: 'Strong stop on doubled Baa' },
      { ar: 'رَبَّنَا تَقَبَّلْ', tr: 'Rab-ba-naa ta-qab-bal', tip: 'Doubled Baa clearly articulated' },
      { ar: 'مُحَمَّدٌ رَّسُوْلُ', tr: 'Mu-ham-ma-dur-ra-sool', tip: 'Meem Ghunnah + Raa Tashdeed' },
      { ar: 'اَشَدَّ', tr: 'A-shad-da', tip: 'Firm Daal Mushaddadah' }
    ],
    19: [
      { ar: 'جَآءَ', tr: 'Jaa-a (Madd Muttasil)', tip: 'Thick arched Madd: Hamza in same word (4-5 counts)' },
      { ar: 'السَّمَآءِ', tr: 'As-sa-maa-i (Muttasil)', tip: 'Madd Muttasil: obligatory stretch' },
      { ar: 'سُوْٓءَ', tr: 'Soo-a (Muttasil)', tip: 'Waw Maddah + Hamza in same word' },
      { ar: 'لَاۤ إِلٰهَ', tr: 'Laa i-laa-ha (Munfasil)', tip: 'Wavy Madd: Hamza in next word (2-4 counts)' },
      { ar: 'إِلَّاۤ أَنْتَ', tr: 'Il-laa an-ta (Munfasil)', tip: 'Madd Munfasil before separate Hamza' },
      { ar: 'فِیْۤ اَنْفُسِكُمْ', tr: 'Fee an-fu-si-kum (Munfasil)', tip: 'Yaa Maddah + separate Hamza' },
      { ar: 'قَالُوْۤا اٰمَنَّا', tr: 'Qaa-loo aa-man-naa', tip: 'Waw Maddah Munfasil' },
      { ar: 'یٰۤاَیُّهَا', tr: 'Yaa ay-yu-haa (Munfasil)', tip: 'Munfasil Hukmi' },
      { ar: 'هٰۤؤُلَآءِ', tr: 'Haa-u-laa-i (Both)', tip: 'Munfasil then Muttasil in one word' }
    ],
    20: [
      { ar: 'الضَّآلِّیْنَ', tr: 'Ad-daaal-lee-na', tip: 'Madd Lazim Kalimi Muthaqqal: 6 counts' },
      { ar: 'دَآبَّةٍ', tr: 'Daaab-ba-tin', tip: 'Alif Maddah before Baa Tashdeed: full 6 counts' },
      { ar: 'اَلْحَآقَّةُ', tr: 'Al-haaaq-qa-tu', tip: 'Madd Lazim + heavy Qaaf Tashdeed' },
      { ar: 'اَلطَّآمَّةُ', tr: 'At-taaam-ma-tu', tip: 'Madd Lazim (6 counts) + Meem Ghunnah (2 counts)' },
      { ar: 'اَلصَّآخَّةُ', tr: 'As-saaakh-kha-tu', tip: 'Madd Lazim (6 counts) + Khaa Tashdeed' },
      { ar: 'كَآفَّةً', tr: 'Kaaaf-fa-tan', tip: 'Alif Maddah + Faa Tashdeed: 6 counts' },
      { ar: 'آٰلْـٰٔنَ', tr: 'Aaal-aa-na', tip: 'Madd Lazim Kalimi Mukhaffaf: 6 counts' },
      { ar: 'اَتُحَآجُّوْٓنِّیْ', tr: 'A-tu-haaaj-joooon-nee', tip: 'Double Madd Lazim in Surah Al-An\'am' },
      { ar: 'تَأْمُرُوْٓنِّیْ', tr: 'Ta\'-mu-roooon-nee', tip: 'Waw Maddah Lazim + Noon Ghunnah' }
    ],
    21: [
      { ar: 'الٓمّٓ', tr: 'Alif-Laaam-Meeem', tip: 'Alif (0), Lam (6 + Meem Idgham Ghunnah), Meem (6)' },
      { ar: 'الٓمّٓصٓ', tr: 'Alif-Laaam-Meeem-Saaad', tip: 'Lam (6), Meem (6), Saad (6 + Qalqalah on Daal)' },
      { ar: 'الٓرٰ', tr: 'Alif-Laaam-Raa', tip: 'Alif (0), Lam (6), Raa (2 counts - Hayyun Tahur)' },
      { ar: 'كٓهٰیٰعٓصٓ', tr: 'Kaaaf-Haa-Yaa-Ayn-Saaad', tip: 'Kaaf (6), Haa/Yaa (2), Ayn (4-6 + Ikhfa), Saad (6)' },
      { ar: 'طٰهٰ', tr: 'Taa-Haa', tip: 'Both Taa & Haa are 2 counts only' },
      { ar: 'طٰسٓمّٓ', tr: 'Taa-Seeem-Meeem', tip: 'Taa (2), Seen (6 + Idgham into Meem), Meem (6)' },
      { ar: 'یٰسٓ', tr: 'Yaa-Seeen', tip: 'Yaa (2 counts), Seen (6 counts)' },
      { ar: 'حٰمٓ', tr: 'Haa-Meeem', tip: 'Haa (2 counts), Meem (6 counts)' },
      { ar: 'قٓ', tr: 'Qaaaf', tip: 'Madd Lazim Harfi (6 counts)' }
    ],
    22: [
      { ar: 'لَهُمْ مَّغْفِرَةٌ', tr: 'La-hum-magh-fi-rah', tip: 'Idgham Shafawi (Meem + Meem): 2-count Ghunnah' },
      { ar: 'عَلَیْهِمْ مُّؤْصَدَةٌ', tr: 'A-lay-him-mu\'-sa-dah', tip: 'Idgham Shafawi: merge Meem into Meem' },
      { ar: 'تَرْمِیْهِمْ بِحِجَارَةٍ', tr: 'Tar-mee-him bi-hi-jaa-rah', tip: 'Ikhfa Shafawi (Meem + Baa): soft lips + 2-count Ghunnah' },
      { ar: 'رَبَّهُمْ بِهِمْ', tr: 'Rab-ba-hum bi-him', tip: 'Ikhfa Shafawi before Baa' },
      { ar: 'اَلَمْ تَرَ', tr: 'A-lam ta-ra', tip: 'Izhar Shafawi: crisp Meem, NO Ghunnah' },
      { ar: 'عَلَیْهِمْ وَلَا', tr: 'A-lay-him wa laa', tip: 'Extra care Izhar Shafawi before Waw' },
      { ar: 'هُمْ فِیْهَا', tr: 'Hum fee-haa', tip: 'Extra care Izhar Shafawi before Faa' },
      { ar: 'لَكُمْ دِیْنُكُمْ', tr: 'La-kum dee-nu-kum', tip: 'Izhar Shafawi before Daal' },
      { ar: 'اَنْعَمْتَ', tr: 'An-am-ta', tip: 'Izhar Shafawi inside word' }
    ],
    23: [
      { ar: 'مِنْۢ بَعْدِ', tr: 'Mim ba-di', tip: 'Iqlab (Noon Sakin + Baa): convert Noon into soft Meem (2 counts)' },
      { ar: 'اَنْۢبِئْهُمْ', tr: 'Am-bi\'-hum', tip: 'Iqlab inside single word (small Meem)' },
      { ar: 'سَمِیْعٌۢ بَصِیْرٌ', tr: 'Sa-mee-um ba-see-run', tip: 'Tanween + Baa: Iqlab with 2-count Ghunnah' },
      { ar: 'عَلِیْمٌۢ بِذَاتِ', tr: 'A-lee-mum bi-dhaa-ti', tip: 'Iqlab: light lip closure, no hard press' },
      { ar: 'لَیُنْۢبَذَنَّ', tr: 'La-yum-ba-dhan-na', tip: 'Iqlab inside Surah Al-Humazah' },
      { ar: 'زَوْجٍۢ بَهِیْجٍ', tr: 'Zaw-jim ba-hee-jin', tip: 'Do Zer + Baa: Iqlab' },
      { ar: 'كِرَامٍۢ بَرَرَةٍ', tr: 'Ki-raa-mim ba-ra-rah', tip: 'Iqlab in Surah Abasa' },
      { ar: 'جَزَآءًۢ بِمَا', tr: 'Ja-zaa-am bi-maa', tip: 'Madd Muttasil + Iqlab' },
      { ar: 'خَبِیْرٌۢ بِمَا', tr: 'Kha-bee-rum bi-maa', tip: 'Tanween + Baa: gentle nasal Meem' }
    ],
    24: [
      { ar: 'مَنْ یَّقُوْلُ', tr: 'May-ya-qoo-lu', tip: 'Idgham Ma\'al Ghunnah (Yaa): 2-count nasal merge' },
      { ar: 'مِنْ وَّرَآئِهِمْ', tr: 'Miw-wa-raa-i-him', tip: 'Idgham Ma\'al Ghunnah (Waw): 2-count merge' },
      { ar: 'مِنْ مَّآءٍ', tr: 'Mim-maa-in', tip: 'Idgham Ma\'al Ghunnah (Meem): 2-count merge' },
      { ar: 'مِنْ نِّعْمَةٍ', tr: 'Min-ni-ma-tin', tip: 'Idgham Ma\'al Ghunnah (Noon): 2-count merge' },
      { ar: 'مِنْ رَّبِّهِمْ', tr: 'Mir-rab-bi-him', tip: 'Idgham Bila Ghunnah (Raa): NO Ghunnah' },
      { ar: 'مِنْ لَّدُنْهُ', tr: 'Mil-la-dun-hu', tip: 'Idgham Bila Ghunnah (Lam): NO Ghunnah' },
      { ar: 'غَفُوْرٌ رَّحِیْمٌ', tr: 'Gha-foo-rur-ra-heem', tip: 'Tanween + Raa: complete merge, no Ghunnah' },
      { ar: 'هُدًی لِّلْمُتَّقِیْنَ', tr: 'Hu-dal-lil-mut-ta-qeen', tip: 'Tanween + Lam: complete merge, no Ghunnah' },
      { ar: 'دُنْیَا / بُنْیَانٌ', tr: 'Dun-yaa (Izhar Mutlaq)', tip: 'Exception: same word -> NO Idgham' }
    ],
    27: [
      { ar: 'عِوَجَاۜ قَیِّمًا', tr: 'I-wa-jaa [Saktah] qay-yi-maa', tip: 'Saktah (18:1-2): brief breathless pause' },
      { ar: 'مَرْقَدِنَاۜ هٰذَا', tr: 'Mar-qa-di-naa [Saktah] haa-dhaa', tip: 'Saktah (36:52): pause without breathing' },
      { ar: 'مَنْۜ رَاقٍ', tr: 'Man [Saktah] raa-qin', tip: 'Saktah (75:27): halts Idgham into Raa' },
      { ar: 'بَلْۜ رَانَ', tr: 'Bal [Saktah] raa-na', tip: 'Saktah (83:14): halts Lam-Raa assimilation' },
      { ar: 'خَیْرًاۨ الْوَصِیَّةُ', tr: 'Khay-ra-nil wa-siy-yah', tip: 'Noon-e-Qutni: connect Tanween with small Noon Kasra' },
      { ar: 'عَادًاۨ الْاُوْلٰی', tr: 'Aa-da-nil oo-laa', tip: 'Noon-e-Qutni in Surah An-Najm (53:50)' },
      { ar: 'مَجْرٖىهَا', tr: 'Maj-ray-haa (Imalah)', tip: 'Only Imalah in Hafs (11:41): tilt Fatha toward Kasra' },
      { ar: 'ءَاَعْجَمِیٌّ', tr: 'A-a-ja-miy-yun (Tasheel)', tip: 'Softened second Hamza (41:44)' },
      { ar: 'لَا تَأْمَنَّا', tr: 'Laa ta\'-man-naa (Ishmam)', tip: 'Subtle lip-rounding during Ghunnah (12:11)' }
    ],
    28: [
      { ar: 'لَاۤ إِلٰهَ إِلَّا اللّٰهُ مُحَمَّدٌ رَّسُوْلُ اللّٰهِ', tr: '1st Kalimah Tayyibah', tip: 'Madd Munfasil on Laa, Khari Zabar on Ilah' },
      { ar: 'أَشْهَدُ أَنْ لَّاۤ إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِیْكَ لَهٗ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهٗ وَرَسُوْلُهٗ', tr: '2nd Kalimah Shahadah', tip: 'Testimony of Tawheed and Risalah' },
      { ar: 'سُبْحَانَ اللّٰهِ وَالْحَمْدُ لِلّٰهِ وَلَاۤ إِلٰهَ إِلَّا اللّٰهُ وَاللّٰهُ أَكْبَرُ', tr: '3rd Kalimah Tamjeed', tip: 'Glorification and Praise of Allah' },
      { ar: 'لَاۤ إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِیْكَ لَهٗ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ', tr: '4th Kalimah Tawheed', tip: 'Oneness and Sovereignty of Allah' },
      { ar: 'أَسْتَغْفِرُ اللّٰهَ رَبِّیْ مِنْ كُلِّ ذَنْۢبٍ أَذْنَبْتُهٗ عَمَدًا أَوْ خَطَأً', tr: '5th Kalimah Istighfar', tip: 'Includes Ikhfa and Iqlab rules' },
      { ar: 'اٰمَنْتُ بِاللّٰهِ كَمَا هُوَ بِأَسْمَآئِهٖ وَصِفَاتِهٖ وَقَبِلْتُ جَمِیْعَ أَحْكَامِهٖ', tr: 'Iman-e-Mujmal', tip: 'Summary declaration of Faith (Madd Muttasil)' },
      { ar: 'اٰمَنْتُ بِاللّٰهِ وَمَلٰٓئِكَتِهٖ وَكُتُبِهٖ وَرُسُلِهٖ وَالْیَوْمِ الْاٰخِرِ', tr: 'Iman-e-Mufassal', tip: 'Detailed Articles of Islamic Faith' },
      { ar: 'اَللّٰهُمَّ أَنْتَ رَبِّیْ لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ خَلَقْتَنِیْ وَأَنَا عَبْدُكَ', tr: 'Sayyid-ul-Istighfar', tip: 'Chief supplication for forgiveness' },
      { ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ الْعَلِیِّ الْعَظِیْمِ', tr: 'Hawqalah', tip: 'Treasure from the treasures of Paradise' }
    ],
    29: [
      { ar: 'اَللّٰهُ أَكْبَرُ اَللّٰهُ أَكْبَرُ', tr: 'Allahu Akbar (2x)', tip: 'Keep Alif clean, never stretch Akbaar' },
      { ar: 'أَشْهَدُ أَنْ لَّاۤ إِلٰهَ إِلَّا اللّٰهُ', tr: 'Ash-hadu an laa ilaha illallah', tip: 'Idgham Bila Ghunnah (An-laa) + Munfasil' },
      { ar: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَّسُوْلُ اللّٰهِ', tr: 'Ash-hadu anna Muhammadar Rasulullah', tip: 'Ghunnah on Anna + Idgham into Raa' },
      { ar: 'حَیَّ عَلَی الصَّلٰوةِ', tr: 'Hayya alas-Salah', tip: 'Turn face slightly right; crisp throat Haa' },
      { ar: 'حَیَّ عَلَی الْفَلَاحِ', tr: 'Hayya alal-Falah', tip: 'Turn face slightly left; crisp Haa at end' },
      { ar: 'اَلصَّلٰوةُ خَیْرٌ مِّنَ النَّوْمِ', tr: 'As-Salatu Khayrum minan-Nawm', tip: 'Fajr Azan addition (2x): Idgham Ghunnah' },
      { ar: 'قَدْ قَامَتِ الصَّلٰوةُ', tr: 'Qad qamatis-Salah', tip: 'Iqamat addition (2x): Qalqalah on Daal' },
      { ar: 'لَاۤ إِلٰهَ إِلَّا اللّٰهُ', tr: 'Laa ilaha illallah', tip: 'Concluding declaration of Tawheed' },
      { ar: 'اَللّٰهُمَّ رَبَّ هٰذِهِ الدَّعْوَةِ التَّآمَّةِ', tr: 'Dua After Azan', tip: 'Madd Lazim on At-Taammah' }
    ]
  });

  const STAR_BADGE_SVG = '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="10" y="10" width="28" height="28" rx="4" fill="currentColor" fill-opacity="0.09" stroke="currentColor" stroke-width="2.2"/><rect x="10" y="10" width="28" height="28" rx="4" transform="rotate(45 24 24)" fill="currentColor" fill-opacity="0.09" stroke="currentColor" stroke-width="2.2"/></svg>';
  const QAIDA_CDN_AUDIO_BASE = 'https://al-ehsan-live.pages.dev/audio/qaida/';
  const QURAN_AUDIO_CACHE_NAME = 'ae-quran-audio-v1';
  const localScriptCache = Object.create(null);
  const urduTafsirCache = Object.create(null);

  /* Runtime module state (non-persisted session state) */
  const rt = {
    currentView: null,
    currentParams: null,
    mushafChromeHidden: false,
    mushafFullscreenHistPushed: false,
    m15FittedFs: 22,
    m15ZoomScale: 1,
    m15SuggestDismissed: false,
    m15SuggestForced: false,
    m15ResizeBound: false,
    m15ResizeRaf: 0,
    m15ResizeObs: null,
    m15ImmersiveActive: false,
    m15RenderSeq: 0,
    lastNonArTrans: 'both',
    pinchActive: false,
    pinchCleanup: null,
    readerSurahId: 1,
    readerTargetAyah: 1,
    readerRenderLimit: 40,
    ensureAyahRendered: null,
    surahSearch: '',
    surahFilter: 'all',
    parasTab: 'paras',
    bookmarksTab: 'bookmarks',
    tafsirTab: 'tafsir',
    tafsirLang: null,
    tafsirSurah: 67,
    tafsirAyah: 1,
    hifzMode: 'first-word',
    hifzRevealAll: false,
    rootQuery: '',
    mutaQuery: '',
    mutaCat: 'all',
    qaidaTab: 'lessons',
    qaidaSelectedCell: 0,
    qaidaSpeakingCell: -1,
    qaidaPlaying: false,
    qaidaPlayTimer: null,
    qaidaAudioEl: null,
    qaidaAudioToken: 0,
    qaidaAudioTier1Map: null,
    qaidaAudioNormMap: null,
    wakeLockSentinel: null,
    wakeLockWanted: false,
    speedPopoverOpener: null,
    rcsOpener: null,
    sajdahMemoList: null,
    sajdahMemoSet: null,
    sajdahMemoHasMushaf: false,
    autoScrollAdvanceSince: 0,
    qaidaBookPage: 10,
    qaidaBookZoom: 1,
    qaidaMakhrajFilter: 'all',
    qaidaMakhrajZone: 'all',
    qaidaQuiz: null,
    audioEl: null,
    audioBlobUrl: null,
    wordAudioEl: null,
    wordAudioBlobUrl: null,
    wordAudioToken: 0,
    wordSliceStopTimer: null,
    audioState: { phase: 'ar' },
    playingVk: null,
    playingQueue: [],
    playingIdx: -1,
    activeWordIdx: -1,
    karaokeRaf: 0,
    readerRenderSeq: 0,
    ayahBeaconTimer: null,
    landingFlashTimer: null,
    abRepeat: { enabled: false, startA: 1, endA: 3, reps: 3, done: 0 },
    rangeSel: null,
    rangeLoop: false,
    sleepTimer: { mins: 0, endTs: 0, timerId: null },
    ayahToPageMap: null,
    sessionLoggedPages: Object.create(null),
    sessionLoggedSurahs: Object.create(null),
    surahCacheBusy: false,
    autoScrollRunning: false,
    autoScrollSpeedPanelOpen: false,
    autoScrollRaf: 0,
    autoScrollLoopGen: 0,
    autoScrollLastTs: 0,
    autoScrollCurVel: 0,
    autoScrollVirtualY: 0,
    autoScrollLastTargetY: 0,
    autoScrollStepPx: 1,
    autoScrollExternalDirty: false,
    autoScrollSelfWrite: false,
    autoScrollDwellMs: 0,
    autoScrollTouchHeld: false,
    autoScrollTouchWaiting: false,
    autoScrollResumeTimer: null,
    autoScrollCleanup: null,
    autoScrollPrevBehavior: null,
    autoScrollMushafAdvancing: false,
    autoScrollLoadMore: null,
    autoScrollPopoverOutsideBound: false
  };

  function loadScriptOnce(src) {
    const AE = getAE();
    if (typeof AE.loadScriptOnce === 'function') return AE.loadScriptOnce(src);
    if (typeof AE.loadScript === 'function') return AE.loadScript(src);
    if (localScriptCache[src]) return localScriptCache[src];
    localScriptCache[src] = new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(true); };
      s.onerror = function () {
        delete localScriptCache[src];
        reject(new Error('Failed to load ' + src));
      };
      document.head.appendChild(s);
    });
    return localScriptCache[src];
  }

  function loadUrduTafsir(surahId) {
    const num = parseInt(surahId, 10);
    if (isNaN(num) || num < 1 || num > 114) return Promise.reject(new Error('Invalid surah id'));
    if (urduTafsirCache[num]) return Promise.resolve(urduTafsirCache[num]);
    const AE = getAE();
    if (AE && typeof AE.loadTafsirUrdu === 'function') {
      return AE.loadTafsirUrdu(num).then(function (json) {
        urduTafsirCache[num] = json;
        return json;
      });
    }
    return fetch('data/tafsir/ur-tafseer-ibn-e-kaseer/' + num + '.json')
      .then(function (res) {
        if (!res || !res.ok) throw new Error('Urdu Tafsir HTTP ' + (res ? res.status : 0));
        const ct = (res.headers && res.headers.get('content-type')) || '';
        if (/text\/html|application\/xhtml/i.test(ct)) throw new Error('Urdu Tafsir unexpected HTML');
        return res.text();
      })
      .then(function (txt) {
        if (!txt || /^\s*</.test(txt)) throw new Error('Urdu Tafsir invalid payload');
        const json = JSON.parse(txt);
        urduTafsirCache[num] = json;
        return json;
      });
  }

  function getReciterShortName(id) {
    const full = getReciterDisplayName(id) || 'Alafasy';
    const cleaned = String(full).replace(/\([^)]*\)/g, '').trim();
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (!words.length) return 'Qari';
    const last = words[words.length - 1];
    return last.length >= 4 ? last : words.slice(-2).join(' ');
  }

  function recordAutoKhatmProgress(pageNum, ayahDelta) {
    const q = getQState();
    const p = parseInt(pageNum, 10);
    let dirty = false;
    if (Number.isInteger(p) && p >= 1 && p <= 610) {
      if (!Array.isArray(q.khatm.visitedPages)) q.khatm.visitedPages = [];
      if (q.khatm.visitedPages.indexOf(p) === -1) {
        q.khatm.visitedPages.push(p);
        q.khatmPagesRead = Math.min(610, Math.max(q.khatmPagesRead || 0, (q.khatmPagesRead || 0) + 1));
        q.khatm.pagesRead = q.khatmPagesRead;
        dirty = true;
      }
      if (!rt.sessionLoggedPages[p]) {
        rt.sessionLoggedPages[p] = true;
        const AE = getAE();
        const cnt = Math.max(1, parseInt(ayahDelta, 10) || (getPageAyahList(p).length || 1));
        if (typeof AE.logAyahsRead === 'function') {
          try { AE.logAyahsRead(cnt, 1); } catch (_) {}
        }
      }
    }
    if (dirty) saveState();
  }

  function getReciters() {
    if (Array.isArray(global.EVERYAYAH_RECITERS) && global.EVERYAYAH_RECITERS.length) {
      return global.EVERYAYAH_RECITERS;
    }
    const AE = getAE();
    return (AE.RECITERS && Array.isArray(AE.RECITERS) && AE.RECITERS.length) ? AE.RECITERS : RECITERS;
  }

  function getReciterGroups() {
    if (Array.isArray(global.EVERYAYAH_RECITER_GROUPS) && global.EVERYAYAH_RECITER_GROUPS.length) {
      return global.EVERYAYAH_RECITER_GROUPS;
    }
    return [{ group: L('Featured Reciters', 'مشہور قراء'), items: getReciters() }];
  }

  function isValidReciterId(id) {
    if (!id || typeof id !== 'string') return false;
    if (global.EVERYAYAH_RECITER_MAP && Object.prototype.hasOwnProperty.call(global.EVERYAYAH_RECITER_MAP, id)) return true;
    const AE = getAE();
    if (AE.RECITERS && Array.isArray(AE.RECITERS) && AE.RECITERS.some(function (r) { return r.id === id; })) return true;
    return RECITERS.some(function (r) { return r.id === id; });
  }

  function getReciterDisplayName(id) {
    if (global.EVERYAYAH_RECITER_MAP && global.EVERYAYAH_RECITER_MAP[id]) return global.EVERYAYAH_RECITER_MAP[id];
    const found = getReciters().find(function (r) { return r.id === id; });
    return found ? found.name : id;
  }

  function getUrduAudioReciters() {
    if (Array.isArray(global.AE_URDU_AUDIO_RECITERS) && global.AE_URDU_AUDIO_RECITERS.length) {
      return global.AE_URDU_AUDIO_RECITERS;
    }
    return FALLBACK_URDU_VOICES;
  }

  function encodeEveryAyahPath(reciterId) {
    return String(reciterId || '').split('/').map(encodeURIComponent).join('/');
  }

  /* ------------------------------------------------------------------------
     Core Contract Defensive Wrappers & Utilities
     ------------------------------------------------------------------------ */
  function getAE() { return global.AE || {}; }
  function isUr() {
    const AE = getAE();
    return typeof AE.isUr === 'function' ? !!AE.isUr() : (document.documentElement.lang === 'ur');
  }
  function L(en, ur) { return isUr() ? (ur || en) : en; }
  function fmVis(id) { const F = global.AEFeatures; return !F || F.isVisible(id); }
  function fmTitle(id, en, ur) { const F = global.AEFeatures; return F ? F.getTitle(id, en, ur) : L(en, ur); }
  function fmOrder(list, idKey) { const F = global.AEFeatures; return F ? F.applyList(list, idKey || 'fid') : list; }
  function esc(s) {
    const AE = getAE();
    if (typeof AE.esc === 'function') return AE.esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function cleanText(s) {
    return String(s == null ? '' : s).replace(/\u2014/g, ' - ');
  }
  function toArNum(n) {
    return String(n).replace(/\d/g, function (d) { return ARABIC_DIGITS[d]; });
  }
  function pad3(n) {
    const s = String(parseInt(n, 10) || 1);
    return s.length === 1 ? '00' + s : (s.length === 2 ? '0' + s : s);
  }
  function stripPUA(s) {
    return String(s == null ? '' : s)
      .replace(/[\uE000-\uF8FF]/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .trim();
  }
  function haptic(type) {
    const AE = getAE();
    if (typeof AE.haptic === 'function') { try { AE.haptic(type || 'light'); } catch (_) {} }
  }
  function toast(msg) {
    const AE = getAE();
    if (typeof AE.toast === 'function') { AE.toast(cleanText(msg)); }
  }
  function copyText(str, okMsg) {
    const AE = getAE();
    const cleaned = stripPUA(cleanText(str));
    if (typeof AE.copyText === 'function') {
      AE.copyText(cleaned);
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(cleaned).catch(function () {});
    }
    if (okMsg) toast(okMsg);
  }
  function iconHtml(name) {
    const AE = getAE();
    if (AE.icons && AE.icons[name]) return AE.icons[name];
    return '<span class="material-symbols-rounded" aria-hidden="true">' + esc(name) + '</span>';
  }
  function setTopbar(opts) {
    const AE = getAE();
    if (typeof AE.setTopbar === 'function') {
      const cfg = Object.assign({}, opts || {});
      if (cfg.product && !cfg.productKey) cfg.productKey = cfg.product;
      try { AE.setTopbar(cfg); } catch (_) {}
    }
  }
  function openSheet(title, html, onMount) {
    const AE = getAE();
    if (typeof AE.openSheet === 'function') {
      AE.openSheet(title, html, onMount);
      return;
    }
    const ov = document.getElementById('ae-sheet-overlay');
    const tEl = document.getElementById('ae-sheet-title');
    const bEl = document.getElementById('ae-sheet-body');
    if (ov && tEl && bEl) {
      if (ov.hidden) {
        rt.sheetOpenerEl = (typeof HTMLElement !== 'undefined' && document.activeElement instanceof HTMLElement) ? document.activeElement : null;
      }
      tEl.textContent = cleanText(title);
      bEl.innerHTML = html;
      ov.hidden = false;
      if (!rt.sheetEscHandler) {
        rt.sheetEscHandler = function (ev) {
          if (ev.key === 'Escape') {
            ev.preventDefault();
            closeSheet();
            return;
          }
          if (ev.key === 'Tab' && ov && !ov.hidden) {
            const focusables = Array.from(ov.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(function (el) {
              return el.offsetParent !== null;
            });
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (ev.shiftKey && document.activeElement === first) {
              ev.preventDefault();
              last.focus();
            } else if (!ev.shiftKey && document.activeElement === last) {
              ev.preventDefault();
              first.focus();
            }
          }
        };
        document.addEventListener('keydown', rt.sheetEscHandler);
      }
      if (typeof onMount === 'function') onMount(bEl);
      const closeBtn = document.getElementById('ae-sheet-close');
      if (closeBtn && typeof closeBtn.focus === 'function') {
        try { closeBtn.focus(); } catch (_) {}
      } else {
        const firstFocus = bEl.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (firstFocus && typeof firstFocus.focus === 'function') {
          try { firstFocus.focus(); } catch (_) {}
        }
      }
    }
  }
  function closeSheet() {
    const AE = getAE();
    if (typeof AE.closeSheet === 'function') { AE.closeSheet(); return; }
    const ov = document.getElementById('ae-sheet-overlay');
    if (ov) ov.hidden = true;
    if (rt.sheetEscHandler) {
      document.removeEventListener('keydown', rt.sheetEscHandler);
      rt.sheetEscHandler = null;
    }
    if (rt.sheetOpenerEl && document.contains(rt.sheetOpenerEl) && typeof rt.sheetOpenerEl.focus === 'function') {
      try { rt.sheetOpenerEl.focus(); } catch (_) {}
    }
    rt.sheetOpenerEl = null;
  }

  function getQState() {
    const AE = getAE();
    if (!AE.state) AE.state = {};
    if (!AE.state.quran || typeof AE.state.quran !== 'object') AE.state.quran = {};
    const q = AE.state.quran;
    if (q.mode === 'mushaf') q.mode = 'mushaf15';
    if (q.mode === 'verse') q.mode = 'normal';
    if (!['normal', 'mushaf15', 'wbw'].includes(q.mode)) q.mode = 'mushaf15';
    if (!q.trans && q.translation) q.trans = q.translation;
    if (q.trans === 'arabic') q.trans = 'ar';
    if (!['ar', 'ur', 'en', 'both'].includes(q.trans)) q.trans = 'both';
    q.translation = q.trans;
    if (q.trans !== 'ar') rt.lastNonArTrans = q.trans;
    if (typeof q.wbwEn !== 'boolean') q.wbwEn = true;
    if (typeof q.wbwUr !== 'boolean') q.wbwUr = true;
    if (typeof q.wbwTr !== 'boolean') q.wbwTr = true;
    if (typeof q.romanUrdu !== 'boolean') q.romanUrdu = false;
    if (typeof q.tajweed !== 'boolean') q.tajweed = false;
    const fs = parseInt(q.fontSize, 10);
    q.fontSize = (!isNaN(fs) && fs >= 22 && fs <= 64) ? fs : 32;
    if (!FONT_WEIGHT_STROKES[q.fontWeight]) q.fontWeight = 'regular';
    const reciters = getReciters();
    if (!isValidReciterId(q.reciter)) q.reciter = reciters[0].id;
    if (typeof q.urduAudio !== 'boolean') q.urduAudio = false;
    const urVoices = getUrduAudioReciters();
    if (!q.urduReciter || !urVoices.some(function (u) { return u.id === q.urduReciter; })) {
      q.urduReciter = urVoices[0].id;
    }
    const sp = parseFloat(q.speed);
    q.speed = PLAY_SPEEDS.includes(sp) ? sp : 1;
    q.autoScrollSpeed = clampAutoScrollSpeed(typeof q.autoScrollSpeed === 'number' ? q.autoScrollSpeed : 1);
    const lp = parseInt(q.lastPage, 10);
    q.lastPage = (!isNaN(lp) && lp >= 1 && lp <= 610) ? lp : 562;
    const ls = parseInt(q.lastSurah, 10);
    q.lastSurah = (!isNaN(ls) && ls >= 1 && ls <= 114) ? ls : 67;
    const la = parseInt(q.lastAyah, 10);
    q.lastAyah = (!isNaN(la) && la >= 1) ? la : 1;
    const rawFavs = Array.isArray(q.favSurahs) ? q.favSurahs : (Array.isArray(q.favorites) ? q.favorites : [36, 56, 67]);
    const seenFavs = Object.create(null);
    const cleanFavs = [];
    for (let fi = 0; fi < rawFavs.length; fi++) {
      const fv = rawFavs[fi];
      let n = NaN;
      if (typeof fv === 'number') n = fv;
      else if (typeof fv === 'string' && /^\d{1,3}$/.test(fv.trim())) n = parseInt(fv.trim(), 10);
      if (Number.isInteger(n) && n >= 1 && n <= 114 && !seenFavs[n]) {
        seenFavs[n] = true;
        cleanFavs.push(n);
      }
    }
    q.favSurahs = cleanFavs;
    q.favorites = q.favSurahs;
    if (!Array.isArray(q.bookmarks)) {
      q.bookmarks = [];
    } else {
      const seenBm = Object.create(null);
      const cleanBm = [];
      for (let bi = 0; bi < q.bookmarks.length; bi++) {
        const raw = q.bookmarks[bi];
        if (!raw) continue;
        let s = 0, a = 0, vk = '', page = 0, format = '', snippet = '', ts = 0;
        if (typeof raw === 'string') {
          const p = raw.split(':');
          s = parseInt(p[0], 10);
          a = parseInt(p[1], 10);
        } else if (typeof raw === 'object' && !Array.isArray(raw)) {
          s = parseInt(raw.s != null ? raw.s : raw.surah, 10);
          a = parseInt(raw.a != null ? raw.a : raw.ayah, 10);
          if ((!s || !a) && typeof raw.vk === 'string') {
            const p2 = raw.vk.split(':');
            s = parseInt(p2[0], 10);
            a = parseInt(p2[1], 10);
          }
          page = parseInt(raw.page, 10) || 0;
          format = typeof raw.format === 'string' ? raw.format : '';
          snippet = typeof raw.snippet === 'string' ? raw.snippet : '';
          ts = Number(raw.ts) || 0;
        }
        if (!Number.isInteger(s) || s < 1 || s > 114 || !Number.isInteger(a) || a < 1) continue;
        vk = s + ':' + a;
        if (seenBm[vk]) continue;
        seenBm[vk] = true;
        const entry = { vk: vk, s: s, a: a };
        if (page >= 1 && page <= 610) entry.page = page;
        if (format) entry.format = format;
        if (snippet) entry.snippet = snippet;
        if (ts) entry.ts = ts;
        cleanBm.push(entry);
      }
      q.bookmarks = cleanBm;
    }
    if (!q.notes || typeof q.notes !== 'object' || Array.isArray(q.notes)) {
      q.notes = {};
    } else {
      const cleanNotes = {};
      Object.keys(q.notes).forEach(function (k) {
        if (/^\d{1,3}:\d{1,3}$/.test(k)) {
          cleanNotes[k] = q.notes[k];
        }
      });
      q.notes = cleanNotes;
    }
    const rawKhObj = (q.khatm && typeof q.khatm === 'object' && !Array.isArray(q.khatm)) ? q.khatm : null;
    const rawVisited = rawKhObj && Array.isArray(rawKhObj.visitedPages) ? rawKhObj.visitedPages : [];
    const seenVisited = Object.create(null);
    const cleanVisited = [];
    for (let vi = 0; vi < rawVisited.length; vi++) {
      const vp = parseInt(rawVisited[vi], 10);
      if (Number.isInteger(vp) && vp >= 1 && vp <= 610 && !seenVisited[vp]) {
        seenVisited[vp] = true;
        cleanVisited.push(vp);
      }
    }
    const khReadTop = (typeof q.khatmPagesRead === 'number' && !isNaN(q.khatmPagesRead)) ? Math.max(0, Math.min(610, Math.floor(q.khatmPagesRead))) : 0;
    const khReadObj = (rawKhObj && typeof rawKhObj.pagesRead === 'number' && !isNaN(rawKhObj.pagesRead)) ? Math.max(0, Math.min(610, Math.floor(rawKhObj.pagesRead))) : 0;
    const reconciledRead = Math.max(0, Math.min(610, khReadTop || khReadObj || cleanVisited.length));
    q.khatmPagesRead = reconciledRead;
    if (!rawKhObj) {
      q.khatm = { targetDays: 30, pagesRead: reconciledRead, visitedPages: cleanVisited, startDate: new Date().toISOString().slice(0, 10) };
    } else {
      q.khatm.pagesRead = reconciledRead;
      q.khatm.visitedPages = cleanVisited;
      if (!q.khatm.targetDays || isNaN(parseInt(q.khatm.targetDays, 10))) q.khatm.targetDays = 30;
    }
    return q;
  }

  function getQaidaState() {
    const AE = getAE();
    if (!AE.state) AE.state = {};
    if (!AE.state.qaida || typeof AE.state.qaida !== 'object') AE.state.qaida = {};
    const qs = AE.state.qaida;
    const ll = parseInt(qs.lastTakhti || qs.lastLesson, 10);
    qs.lastTakhti = (!isNaN(ll) && ll >= 1 && ll <= 29) ? ll : 1;
    qs.lastLesson = qs.lastTakhti;
    if (!Array.isArray(qs.completed)) qs.completed = [];
    qs.quizBest = parseInt(qs.quizBest, 10) || 0;
    qs.speed = (qs.speed === 0.75 || qs.speed === 1) ? qs.speed : 1;
    return qs;
  }

  function saveState() {
    const AE = getAE();
    if (typeof AE.save === 'function') AE.save();
  }

  function applyArabicFontSize(px) {
    const val = Math.max(22, Math.min(64, parseInt(px, 10) || 32));
    document.documentElement.style.setProperty('--arabic-fs', val + 'px');
    return val;
  }

  function applyArabicFontWeight(fw) {
    const key = FONT_WEIGHT_STROKES[fw] ? fw : 'regular';
    const q = getQState();
    q.fontWeight = key;
    const AE = getAE();
    if (typeof AE.applyQuranVisualVars === 'function') {
      try { AE.applyQuranVisualVars(); } catch (_) {}
    }
    // Defensive fallback in case AE.applyQuranVisualVars has not mapped fontWeight yet
    const root = document.documentElement;
    root.style.setProperty('--arabic-fw', '400');
    root.style.setProperty('--arabic-stroke', FONT_WEIGHT_STROKES[key]);
    return key;
  }

  function applyTajweedAttr(on) {
    document.documentElement.setAttribute('data-tajweed', on ? 'on' : 'off');
  }

  function modeLabel(mode) {
    if (mode === 'mushaf15') return L('15-Line Mushaf', '۱۵ سطری مصحف');
    if (mode === 'wbw') return L('Word by Word', 'لفظ بلفظ');
    return L('Normal Reading', 'نارمل تلاوت');
  }

  /* ------------------------------------------------------------------------
     Quran Metadata & Mushaf Index Helpers
     ------------------------------------------------------------------------ */
  function getSurahList() {
    return (global.QURAN_META && Array.isArray(global.QURAN_META.surahs)) ? global.QURAN_META.surahs : [];
  }
  function getSurahMeta(id) {
    const sId = parseInt(id, 10) || 1;
    const list = getSurahList();
    return list[sId - 1] || { id: sId, name_ar: '', name_en: 'Surah ' + sId, name_ur: 'سورۃ ' + sId, translation_en: '', verses: 7, revelation: 'Meccan', icon: '' };
  }
  function getSurahStartPage(surahId) {
    const m = global.MUSHAF15_INDOPAK;
    if (m && m.surahPages) {
      const p = m.surahPages[surahId - 1];
      if (p >= 1 && p <= 610) return p;
    }
    return 1;
  }
  function getSurahStartJuz(surahId) {
    const m = global.MUSHAF15_INDOPAK;
    const p = getSurahStartPage(surahId);
    if (m && Array.isArray(m.pages) && m.pages[p - 1] && m.pages[p - 1][0]) {
      return m.pages[p - 1][0];
    }
    return 1;
  }
  function getSurahCallig(s) {
    if (s && s.icon) {
      const code = parseInt(String(s.icon), 16);
      if (Number.isFinite(code)) {
        return '<span class="ae-surah-callig aeq-callig" aria-hidden="true">' + String.fromCodePoint(0xE900 + code) + '</span>';
      }
    }
    return '<span class="ae-ar aeq-callig-fallback" lang="ar" dir="rtl">' + esc((s && s.name_ar) || '') + '</span>';
  }
  function findPageForAyah(surahId, ayahNum) {
    const data = global.MUSHAF15_INDOPAK;
    if (!data || !Array.isArray(data.pages)) return 1;
    const s = parseInt(surahId, 10) || 1;
    const a = parseInt(ayahNum, 10) || 1;
    if (!rt.ayahToPageMap) {
      rt.ayahToPageMap = new Map();
      for (let pi = 0; pi < data.pages.length; pi++) {
        const slots = data.pages[pi][2] || [];
        for (let li = 0; li < slots.length; li++) {
          const sl = slots[li];
          if (Array.isArray(sl) && sl[0] === 'A' && Array.isArray(sl[2])) {
            for (let si = 0; si < sl[2].length; si++) {
              const seg = sl[2][si];
              const k = seg[0] + ':' + seg[1];
              if (!rt.ayahToPageMap.has(k)) rt.ayahToPageMap.set(k, pi + 1);
            }
          }
        }
      }
    }
    return rt.ayahToPageMap.get(s + ':' + a) || getSurahStartPage(s);
  }
  function getFirstAyahOnPage(pageNum) {
    const data = global.MUSHAF15_INDOPAK;
    if (!data || !Array.isArray(data.pages)) return { s: 1, a: 1 };
    const p = Math.max(1, Math.min(data.pages.length, parseInt(pageNum, 10) || 1));
    const pageSpec = data.pages[p - 1];
    const slots = (pageSpec && pageSpec[2]) || [];
    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i];
      if (Array.isArray(sl) && sl[0] === 'A' && Array.isArray(sl[2]) && sl[2].length) {
        return { s: sl[2][0][0], a: sl[2][0][1] };
      }
    }
    const surahs = (pageSpec && pageSpec[1]) || [1];
    return { s: surahs[0] || 1, a: 1 };
  }
  function getPageAyahList(pageNum) {
    const data = global.MUSHAF15_INDOPAK;
    if (!data || !Array.isArray(data.pages)) return [];
    const p = Math.max(1, Math.min(data.pages.length, parseInt(pageNum, 10) || 1));
    const slots = (data.pages[p - 1] && data.pages[p - 1][2]) || [];
    const seen = new Set();
    const out = [];
    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i];
      if (Array.isArray(sl) && sl[0] === 'A' && Array.isArray(sl[2])) {
        for (let j = 0; j < sl[2].length; j++) {
          const s = sl[2][j][0], a = sl[2][j][1];
          const k = s + ':' + a;
          if (!seen.has(k)) { seen.add(k); out.push({ s: s, a: a, vk: k }); }
        }
      }
    }
    return out;
  }
  function normalizeArabicSearch(str) {
    return stripPUA(String(str || ''))
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0610-\u061A\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ک/g, 'ك')
      .replace(/[یىے]/g, 'ي')
      .replace(/[ةہھ]/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
  function getHanafiSajdahs() {
    const hasMushaf = Boolean(global.MUSHAF15_INDOPAK && Array.isArray(global.MUSHAF15_INDOPAK.pages));
    if (rt.sajdahMemoList && rt.sajdahMemoHasMushaf === hasMushaf) {
      return rt.sajdahMemoList;
    }
    let out;
    if (Array.isArray(global.HANAFI_SAJDAH_VERSES) && global.HANAFI_SAJDAH_VERSES.length) {
      out = global.HANAFI_SAJDAH_VERSES.map(function (item, idx) {
        if (typeof item === 'string') {
          const parts = item.split(':');
          const s = parseInt(parts[0], 10), a = parseInt(parts[1], 10);
          return { num: idx + 1, vk: item, s: s, a: a, page: findPageForAyah(s, a), line: 1 };
        }
        const s = Number(item.s || item.surah) || 0;
        const a = Number(item.a || item.ayah) || 0;
        const vk = item.vk || item.key || (s + ':' + a);
        return {
          num: item.num || (idx + 1),
          vk: vk,
          s: s,
          a: a,
          page: item.page || findPageForAyah(s, a),
          line: item.line || 1
        };
      });
    } else {
      const m = global.MUSHAF15_INDOPAK;
      out = (m && Array.isArray(m.sajdahs) && m.sajdahs.length) ? m.sajdahs : FALLBACK_SAJDAHS;
    }
    rt.sajdahMemoList = out;
    rt.sajdahMemoHasMushaf = hasMushaf;
    rt.sajdahMemoSet = new Set(out.map(function (x) { return x.vk; }));
    return out;
  }
  function isSajdahVk(vk) {
    if (!vk) return false;
    if (global.HANAFI_SAJDAH_SET && typeof global.HANAFI_SAJDAH_SET.has === 'function') {
      return global.HANAFI_SAJDAH_SET.has(vk);
    }
    if (!rt.sajdahMemoSet) getHanafiSajdahs();
    return Boolean(rt.sajdahMemoSet && rt.sajdahMemoSet.has(vk));
  }
  function acquireQuranWakeLock() {
    rt.wakeLockWanted = true;
    const AE = getAE();
    if (AE && typeof AE.syncScreenAwake === 'function') {
      try { AE.syncScreenAwake(true); } catch (_) {}
    }
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.setKeepScreenOn === 'function') {
        global.AndroidBridge.setKeepScreenOn(true);
      }
    } catch (_) {}
    if (!rt.wakeLockSentinel && typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function' && !document.hidden) {
      navigator.wakeLock.request('screen').then(function (sentinel) {
        if (!rt.wakeLockWanted) {
          try { sentinel.release(); } catch (_) {}
          return;
        }
        rt.wakeLockSentinel = sentinel;
        sentinel.addEventListener('release', function () {
          if (rt.wakeLockSentinel === sentinel) rt.wakeLockSentinel = null;
        });
      }).catch(function () {});
    }
  }
  function releaseQuranWakeLock() {
    rt.wakeLockWanted = false;
    if (rt.wakeLockSentinel) {
      const s = rt.wakeLockSentinel;
      rt.wakeLockSentinel = null;
      try { s.release(); } catch (_) {}
    }
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.setKeepScreenOn === 'function') {
        global.AndroidBridge.setKeepScreenOn(false);
      }
    } catch (_) {}
    const AE = getAE();
    if (AE && typeof AE.syncScreenAwake === 'function') {
      try { AE.syncScreenAwake(false); } catch (_) {}
    }
  }
  function renderArabicWordsHtml(wordsArr, tajweedOn) {
    if (!Array.isArray(wordsArr)) return [];
    const rawWords = wordsArr.map(function (w) { return typeof w === 'string' ? w : (w && w.ar ? w.ar : ''); });
    if (tajweedOn && global.TajweedEngine && typeof global.TajweedEngine.renderWords === 'function') {
      try {
        return global.TajweedEngine.renderWords(rawWords);
      } catch (_) {}
    }
    return rawWords.map(function (t) { return esc(t); });
  }
  function getRomanUrduForVerse(sId, vObj) {
    if (global.RomanUrduEngine) {
      try {
        if (typeof global.RomanUrduEngine.getAyahRomanUrdu === 'function') {
          const res = global.RomanUrduEngine.getAyahRomanUrdu(sId, vObj.ayah, vObj.trans_ur);
          if (res) return cleanText(res);
        }
        if (typeof global.RomanUrduEngine.getVerse === 'function') {
          const res2 = global.RomanUrduEngine.getVerse(sId, vObj.ayah);
          if (res2) return cleanText(res2);
        }
        if (typeof global.RomanUrduEngine.transliterate === 'function' && vObj.trans_ur) {
          return cleanText(global.RomanUrduEngine.transliterate(vObj.trans_ur));
        }
      } catch (_) {}
    }
    return '';
  }

  /* Bookmarks & Notes helpers */
  function findBookmarkIdx(vk) {
    const q = getQState();
    return q.bookmarks.findIndex(function (b) {
      return (typeof b === 'string' ? b : (b && b.vk)) === vk;
    });
  }
  function isBookmarked(vk) { return findBookmarkIdx(vk) !== -1; }
  function toggleBookmark(sId, ayahNum, snippet, formatOpt) {
    const q = getQState();
    const vk = sId + ':' + ayahNum;
    const idx = findBookmarkIdx(vk);
    if (idx !== -1) {
      q.bookmarks.splice(idx, 1);
      saveState();
      haptic('light');
      toast(L('Bookmark removed', 'نشانی ہٹا دی گئی'));
      return false;
    }
    const sm = getSurahMeta(sId);
    let fmt = formatOpt;
    if (fmt === 'mushaf15') fmt = 'mushaf';
    if (fmt !== 'mushaf' && fmt !== 'normal' && fmt !== 'wbw') {
      if (rt.currentView === 'quran-mushaf') fmt = 'mushaf';
      else if (q.mode === 'wbw') fmt = 'wbw';
      else fmt = 'normal';
    }
    q.bookmarks.unshift({
      vk: vk,
      s: sId,
      a: ayahNum,
      page: findPageForAyah(sId, ayahNum),
      format: fmt,
      surahEn: sm.name_en,
      surahUr: sm.name_ur,
      snippet: stripPUA(snippet || '').replace(/\s+/g, ' ').slice(0, 90),
      createdAt: Date.now()
    });
    saveState();
    haptic('medium');
    toast(L('Bookmarked ' + sm.name_en + ' ' + vk, 'نشانی محفوظ ہو گئی: ' + sm.name_ur + ' ' + vk));
    return true;
  }
  function getNoteText(vk) {
    const q = getQState();
    const entry = q.notes[vk];
    if (!entry) return '';
    return typeof entry === 'string' ? entry : (entry.text || '');
  }
  function saveNoteText(sId, ayahNum, text) {
    const q = getQState();
    const vk = sId + ':' + ayahNum;
    const trimmed = String(text || '').trim();
    if (!trimmed) {
      delete q.notes[vk];
    } else {
      q.notes[vk] = { text: trimmed, s: sId, a: ayahNum, updatedAt: Date.now() };
    }
    saveState();
  }
  function toggleFavoriteSurah(sId) {
    const q = getQState();
    const idx = q.favorites.indexOf(sId);
    if (idx !== -1) {
      q.favorites.splice(idx, 1);
      saveState();
      haptic('light');
      return false;
    }
    q.favorites.push(sId);
    saveState();
    haptic('medium');
    return true;
  }

  /* ------------------------------------------------------------------------
     Audio Playback Engine (80 EveryAyah Qaris + Dual AR/UR + A-B + Sleep)
     ------------------------------------------------------------------------ */
  function buildEveryAyahUrl(sId, ayahNum, customReciterId) {
    const q = getQState();
    const rec = customReciterId || q.reciter || 'Alafasy_128kbps';
    return 'https://everyayah.com/data/' + encodeEveryAyahPath(rec) + '/' + pad3(sId) + pad3(ayahNum) + '.mp3';
  }
  function ensureWbwTimestampsLoaded() {
    if (typeof global.getQwbwTimestamps === 'function') return Promise.resolve(true);
    return loadScriptOnce('data/wbw_timestamps.js').catch(function () { return false; });
  }
  function revokeWordAudioBlobUrl() {
    if (rt.wordAudioBlobUrl) {
      try { URL.revokeObjectURL(rt.wordAudioBlobUrl); } catch (_) {}
      rt.wordAudioBlobUrl = null;
    }
  }
  function stopWordAudio() {
    rt.wordAudioToken++;
    if (rt.wordSliceStopTimer) {
      clearTimeout(rt.wordSliceStopTimer);
      rt.wordSliceStopTimer = null;
    }
    if (rt.wordAudioEl) {
      try { rt.wordAudioEl.pause(); rt.wordAudioEl.currentTime = 0; } catch (_) {}
    }
    revokeWordAudioBlobUrl();
    document.querySelectorAll('.aeq-wbw-cell.is-word-playing, .aeq-qs-wbw-chip.is-word-playing').forEach(function (el) {
      el.classList.remove('is-word-playing');
    });
  }
  function ensureWordAudioEl() {
    if (!rt.wordAudioEl) {
      const el = document.createElement('audio');
      el.preload = 'none';
      el.addEventListener('ended', function () {
        document.querySelectorAll('.aeq-wbw-cell.is-word-playing, .aeq-qs-wbw-chip.is-word-playing').forEach(function (node) {
          node.classList.remove('is-word-playing');
        });
      });
      rt.wordAudioEl = el;
    }
    return rt.wordAudioEl;
  }
  function playOfflineWordSlice(sId, ayahNum, wordIdx, tok) {
    return ensureWbwTimestampsLoaded().then(function (ok) {
      if (!ok || tok !== rt.wordAudioToken || typeof global.getQwbwTimestamps !== 'function') return false;
      if (typeof caches === 'undefined' || !caches.open) return false;
      const q = getQState();
      const candidates = [q.reciter].concat(Array.from(WBW_RECITER_IDS)).filter(function (id, idx, arr) {
        return id && isWbwReciter(id) && arr.indexOf(id) === idx;
      });
      return caches.open(QURAN_AUDIO_CACHE_NAME).then(function (cache) {
        let chain = Promise.resolve(null);
        candidates.forEach(function (recId) {
          chain = chain.then(function (found) {
            if (found) return found;
            const ts = global.getQwbwTimestamps(recId, sId, ayahNum);
            if (!ts || wordIdx < 0 || wordIdx >= ts.length) return null;
            const url = buildEveryAyahUrl(sId, ayahNum, recId);
            return cache.match(url).then(function (resp) {
              return resp ? { resp: resp, ts: ts } : null;
            }).catch(function () { return null; });
          });
        });
        return chain;
      }).then(function (match) {
        if (!match || tok !== rt.wordAudioToken) return false;
        return match.resp.blob().then(function (blob) {
          if (tok !== rt.wordAudioToken) return false;
          revokeWordAudioBlobUrl();
          rt.wordAudioBlobUrl = URL.createObjectURL(blob);
          const el = ensureWordAudioEl();
          const startSec = Math.max(0, match.ts[wordIdx]);
          const endSec = (wordIdx + 1 < match.ts.length) ? match.ts[wordIdx + 1] : null;
          el.src = rt.wordAudioBlobUrl;
          el.playbackRate = q.speed || 1;
          let didSeek = false;
          const seekStart = function () {
            if (tok !== rt.wordAudioToken || didSeek) return;
            try { el.currentTime = startSec; didSeek = true; } catch (_) {}
          };
          el.addEventListener('loadedmetadata', seekStart, { once: true });
          el.addEventListener('canplay', seekStart, { once: true });
          return el.play().then(function () {
            if (tok !== rt.wordAudioToken) { try { el.pause(); } catch (_) {} return false; }
            if (!didSeek) seekStart();
            if (endSec !== null && endSec > startSec) {
              const spd = Math.max(0.5, Number(el.playbackRate) || 1);
              const durMs = Math.max(120, Math.round(((endSec - startSec) / spd) * 1000) + 60);
              rt.wordSliceStopTimer = setTimeout(function () {
                if (tok !== rt.wordAudioToken) return;
                try { el.pause(); } catch (_) {}
                document.querySelectorAll('.aeq-wbw-cell.is-word-playing, .aeq-qs-wbw-chip.is-word-playing').forEach(function (node) {
                  node.classList.remove('is-word-playing');
                });
              }, durMs);
            }
            return true;
          }).catch(function (err) {
            if (err && err.name === 'AbortError') return false;
            return false;
          });
        });
      });
    }).catch(function () { return false; });
  }
  function playWordAudio(sId, ayahNum, wordIdx, wordEl) {
    const sNum = parseInt(sId, 10);
    const aNum = parseInt(ayahNum, 10);
    const wIdx = parseInt(wordIdx, 10);
    if (!sNum || !aNum || isNaN(wIdx) || wIdx < 0) return;
    const vk = sNum + ':' + aNum;
    const q = getQState();

    // If full-verse Arabic audio is actively playing this exact Ayah on a WBW reciter, seek cleanly
    if (rt.playingVk === vk && rt.audioState.phase === 'ar' && rt.audioEl && !rt.audioEl.paused && isWbwReciter(q.reciter)) {
      ensureWbwTimestampsLoaded().then(function () {
        if (rt.playingVk !== vk || !rt.audioEl || rt.audioEl.paused || typeof global.getQwbwTimestamps !== 'function') return;
        const ts = global.getQwbwTimestamps(q.reciter, sNum, aNum);
        if (ts && wIdx < ts.length) {
          try { rt.audioEl.currentTime = Math.max(0, ts[wIdx]); syncKaraokeWord(); } catch (_) {}
        }
      });
      return;
    }

    if (rt.playingVk) stopQuranAudio(false);
    stopQaidaAutoPlay();
    const AEStop = getAE();
    if (AEStop && typeof AEStop.stopAudio === 'function') { try { AEStop.stopAudio(); } catch (_) {} }
    const wasSame = Boolean(wordEl && wordEl.classList.contains('is-word-playing') && rt.wordAudioEl && !rt.wordAudioEl.paused);
    stopWordAudio();
    if (wasSame) return;

    const tok = ++rt.wordAudioToken;
    if (wordEl) wordEl.classList.add('is-word-playing');
    const url = 'https://audios.quranwbw.com/words/' + sNum + '/' + pad3(sNum) + '_' + pad3(aNum) + '_' + pad3(wIdx + 1) + '.mp3?version=2';
    const onUnavailable = function () {
      if (tok !== rt.wordAudioToken) return;
      if (wordEl) wordEl.classList.remove('is-word-playing');
      toast(navigator.onLine
        ? L('Word audio unavailable right now', 'لفظ کی آڈیو اس وقت دستیاب نہیں')
        : L('Connect to internet or download this Surah in Settings', 'انٹرنیٹ سے جڑیں یا ترتیبات میں یہ سورت محفوظ کریں'));
    };

    if (!navigator.onLine) {
      playOfflineWordSlice(sNum, aNum, wIdx, tok).then(function (ok) {
        if (!ok) onUnavailable();
      });
      return;
    }

    const el = ensureWordAudioEl();
    el.src = url;
    el.playbackRate = q.speed || 1;
    el.play().catch(function (err) {
      if (err && err.name === 'AbortError') return;
      if (tok !== rt.wordAudioToken) return;
      playOfflineWordSlice(sNum, aNum, wIdx, tok).then(function (ok) {
        if (!ok) onUnavailable();
      });
    });
  }
  function clearAyahBeacon() {
    if (rt.ayahBeaconTimer) {
      clearTimeout(rt.ayahBeaconTimer);
      rt.ayahBeaconTimer = null;
    }
    document.querySelectorAll('.ae-ayah-beacon').forEach(function (el) {
      el.classList.remove('ae-ayah-beacon');
    });
  }
  function triggerAyahBeacon(targetEl) {
    clearAyahBeacon();
    if (!targetEl || !targetEl.isConnected) return;
    void targetEl.offsetWidth;
    targetEl.classList.add('ae-ayah-beacon');
    const cleanup = function () {
      if (targetEl) targetEl.classList.remove('ae-ayah-beacon');
      if (rt.ayahBeaconTimer) {
        clearTimeout(rt.ayahBeaconTimer);
        rt.ayahBeaconTimer = null;
      }
    };
    targetEl.addEventListener('animationend', cleanup, { once: true });
    rt.ayahBeaconTimer = setTimeout(cleanup, 3800);
  }
  function clearLandingFlash() {
    if (rt.landingFlashTimer) {
      clearTimeout(rt.landingFlashTimer);
      rt.landingFlashTimer = null;
    }
    document.querySelectorAll('.ae-landing-flash').forEach(function (el) {
      el.classList.remove('ae-landing-flash');
    });
  }
  function triggerLandingFlash(els) {
    clearLandingFlash();
    const list = Array.prototype.slice.call(els || []).filter(function (el) { return el && el.isConnected; });
    if (!list.length) return;
    void list[0].offsetWidth;
    list.forEach(function (el) { el.classList.add('ae-landing-flash'); });
    rt.landingFlashTimer = setTimeout(clearLandingFlash, 2600);
  }
  function clearKaraokeHighlight() {
    rt.activeWordIdx = -1;
    document.querySelectorAll('.is-karaoke').forEach(function (el) {
      el.classList.remove('is-karaoke');
    });
  }
  function updateAudioProgressBar() {
    const fill = document.getElementById('ae-rd-progress-fill');
    const slider = document.getElementById('ae-rd-progress');
    if (!fill) return;
    const el = rt.audioEl;
    if (!el || !rt.playingVk || !el.duration || !isFinite(el.duration) || el.duration <= 0) {
      fill.style.width = '0%';
      if (slider) {
        slider.setAttribute('aria-valuenow', '0');
        slider.setAttribute('aria-valuetext', '0%');
      }
      return;
    }
    const pct = Math.max(0, Math.min(100, (el.currentTime / el.duration) * 100));
    fill.style.width = pct.toFixed(2) + '%';
    if (slider) {
      const rounded = Math.round(pct);
      slider.setAttribute('aria-valuenow', String(rounded));
      slider.setAttribute('aria-valuetext', rounded + '%');
    }
  }
  function syncKaraokeWord() {
    updateAudioProgressBar();
    if (!rt.playingVk || rt.audioState.phase !== 'ar' || !rt.audioEl || rt.audioEl.paused) return;
    if (typeof global.getQwbwTimestamps !== 'function' || typeof global.findQwbwWordIndex !== 'function') return;
    const parts = rt.playingVk.split(':');
    const sId = parseInt(parts[0], 10);
    const aNum = parseInt(parts[1], 10);
    const q = getQState();
    const ts = global.getQwbwTimestamps(q.reciter, sId, aNum);
    if (!ts || !ts.length) return;
    const wi = global.findQwbwWordIndex(ts, rt.audioEl.currentTime, rt.audioEl.playbackRate || 1);
    if (wi === rt.activeWordIdx) return;
    document.querySelectorAll('.is-karaoke').forEach(function (el) {
      el.classList.remove('is-karaoke');
    });
    rt.activeWordIdx = wi;
    if (wi < 0) return;
    let targetWord = null;
    if (rt.currentView === 'quran-mushaf') {
      targetWord = document.querySelector('.ae-m15-tok[data-s="' + sId + '"][data-a="' + aNum + '"][data-wi="' + wi + '"]');
    } else if (rt.currentView === 'quran-reader') {
      targetWord = document.querySelector('.aeq-wbw-cell[data-vk="' + rt.playingVk + '"][data-wi="' + wi + '"]') ||
        document.querySelector('[data-vk="' + rt.playingVk + '"] [data-wi="' + wi + '"]');
    }
    if (targetWord) targetWord.classList.add('is-karaoke');
  }
  function stopKaraokeLoop() {
    if (rt.karaokeRaf) {
      cancelAnimationFrame(rt.karaokeRaf);
      rt.karaokeRaf = 0;
    }
    clearKaraokeHighlight();
  }
  function startKaraokeLoop() {
    if (typeof global.getQwbwTimestamps !== 'function') {
      ensureWbwTimestampsLoaded();
    }
    if (rt.karaokeRaf) return;
    function tick() {
      if (!rt.playingVk || !rt.audioEl || rt.audioEl.paused) {
        rt.karaokeRaf = 0;
        return;
      }
      syncKaraokeWord();
      rt.karaokeRaf = requestAnimationFrame(tick);
    }
    rt.karaokeRaf = requestAnimationFrame(tick);
  }
  function revokeAudioBlobUrl() {
    if (rt.audioBlobUrl) {
      try { URL.revokeObjectURL(rt.audioBlobUrl); } catch (_) {}
      rt.audioBlobUrl = null;
    }
  }
  function resolvePlayableAudioUrl(url) {
    if (typeof caches === 'undefined' || !caches.open) return Promise.resolve(url);
    return caches.open(QURAN_AUDIO_CACHE_NAME).then(function (cache) {
      return cache.match(url);
    }).then(function (resp) {
      if (!resp) return url;
      return resp.blob().then(function (blob) {
        revokeAudioBlobUrl();
        rt.audioBlobUrl = URL.createObjectURL(blob);
        return rt.audioBlobUrl;
      });
    }).catch(function () { return url; });
  }
  async function cacheSurahAudioOffline(sId, reciterId, onProgress) {
    if (typeof caches === 'undefined' || !caches.open) {
      toast(L('Saving audio is not supported here', 'یہاں آڈیو محفوظ کرنے کی سہولت دستیاب نہیں'));
      return { ok: 0, total: 0 };
    }
    if (rt.surahCacheBusy) return { ok: 0, total: 0 };
    rt.surahCacheBusy = true;
    const sm = getSurahMeta(sId);
    const total = sm.verses || 7;
    let done = 0;
    let ok = 0;
    let quotaHit = false;
    try {
      let cache;
      try {
        cache = await caches.open(QURAN_AUDIO_CACHE_NAME);
      } catch (openErr) {
        toast(L('Offline storage is unavailable in this browsing mode', 'اس براؤزنگ موڈ میں آف لائن اسٹوریج دستیاب نہیں'));
        return { ok: 0, total: 0, error: openErr };
      }
      const urls = [];
      for (let a = 1; a <= total; a++) {
        urls.push(buildEveryAyahUrl(sId, a, reciterId));
      }
      const concurrency = 4;
      let cursor = 0;
      async function worker() {
        while (cursor < urls.length && !quotaHit) {
          const u = urls[cursor++];
          try {
            const existing = await cache.match(u);
            if (existing) {
              ok++;
            } else {
              const resp = await fetch(u, { mode: 'cors' });
              const ct = ((resp && resp.headers && resp.headers.get('content-type')) || '').toLowerCase().split(';')[0].trim();
              if (resp && resp.ok && /^(audio\/|application\/octet-stream$)/.test(ct)) {
                await cache.put(u, resp.clone());
                ok++;
              }
            }
          } catch (err) {
            if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
              quotaHit = true;
              break;
            }
          }
          done++;
          if (typeof onProgress === 'function') onProgress(ok, done, total);
        }
      }
      const workers = [];
      for (let w = 0; w < concurrency; w++) workers.push(worker());
      await Promise.all(workers);
      if (quotaHit) {
        toast(L('Storage full - some Ayah audio could not be saved', 'اسٹوریج بھر گیا ہے - تمام آیات کی آڈیو محفوظ نہیں ہو سکی'));
      }
    } finally {
      rt.surahCacheBusy = false;
    }
    return { ok: ok, total: total, quotaHit: quotaHit };
  }
  function syncUrduAudioPill() {
    const q = getQState();
    const pill = document.getElementById('ae-rd-urdu-audio');
    if (pill) {
      pill.classList.toggle('is-scrolling', !!q.urduAudio);
      pill.setAttribute('aria-pressed', q.urduAudio ? 'true' : 'false');
    }
    const qsBtn = document.getElementById('ae-qs-urdu-audio');
    if (qsBtn) {
      qsBtn.classList.toggle('active', !!q.urduAudio);
      qsBtn.setAttribute('aria-pressed', q.urduAudio ? 'true' : 'false');
    }
    syncReaderToolsBadge();
    const recChip = document.getElementById('ae-rd-reciter-chip');
    if (recChip) {
      recChip.textContent = getReciterShortName(q.reciter);
    }
  }
  let _mediaSessionBound = false;
  function bindQuranMediaSessionHandlers() {
    if (_mediaSessionBound || typeof navigator === 'undefined' || !navigator.mediaSession) return;
    _mediaSessionBound = true;
    const ms = navigator.mediaSession;
    const setH = function (action, fn) {
      try { ms.setActionHandler(action, fn); } catch (_) {}
    };
    setH('play', function () {
      if (rt.audioEl && rt.playingVk) {
        rt.audioEl.play().then(function () {
          syncQuranMediaSession(null, null, 'playing');
          updateAudioUiHighlights(false);
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
        });
      } else if (rt.currentView === 'quran-mushaf') {
        playPageAyahs(getQState().lastPage);
      } else {
        const curQ = getQState();
        playAyahFromSurah(curQ.lastSurah, curQ.lastAyah);
      }
    });
    setH('pause', function () {
      if (rt.audioEl && !rt.audioEl.paused) {
        try { rt.audioEl.pause(); } catch (_) {}
        syncQuranMediaSession(null, null, 'paused');
      }
    });
    setH('stop', function () {
      stopQuranAudio(false);
    });
    setH('nexttrack', function () {
      stepAudioAyah(1);
    });
    setH('previoustrack', function () {
      stepAudioAyah(-1);
    });
  }

  function syncQuranMediaSession(sId, ayahNum, playbackState) {
    if (typeof navigator === 'undefined' || !navigator.mediaSession) return;
    bindQuranMediaSessionHandlers();
    const ms = navigator.mediaSession;
    try {
      if (playbackState === 'none') {
        ms.playbackState = 'none';
        return;
      }
      if (sId && ayahNum && typeof global.MediaMetadata === 'function') {
        const sm = getSurahMeta(sId);
        const q = getQState();
        const phaseLbl = rt.audioState.phase === 'ur' ? ' (Urdu)' : '';
        ms.metadata = new global.MediaMetadata({
          title: sm.name_en + ' · Ayah ' + ayahNum + phaseLbl,
          artist: getReciterDisplayName(q.reciter),
          album: "Al-Ehsan Holy Qur'an",
          artwork: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }
          ]
        });
      }
      if (playbackState) ms.playbackState = playbackState;
    } catch (_) {}
  }

  function ensureAudioEl() {
    if (!rt.audioEl) {
      rt.audioEl = new Audio();
      rt.audioEl.preload = 'none';
      rt.audioEl.addEventListener('ended', handleAudioEnded);
      rt.audioEl.addEventListener('timeupdate', syncKaraokeWord);
      rt.audioEl.addEventListener('play', function () {
        startKaraokeLoop();
        syncQuranMediaSession(null, null, 'playing');
      });
      rt.audioEl.addEventListener('pause', function () {
        if (rt.karaokeRaf) { cancelAnimationFrame(rt.karaokeRaf); rt.karaokeRaf = 0; }
        if (rt.playingVk) {
          syncQuranMediaSession(null, null, 'paused');
          updateAudioUiHighlights(false);
        }
      });
      rt.audioEl.addEventListener('error', function () {
        if (rt.audioState.phase === 'ur' && rt.playingQueue.length) {
          rt.audioState.phase = 'ar';
          toast(L('Urdu audio unavailable - continuing Arabic', 'اردو آڈیو دستیاب نہیں - عربی تلاوت جاری ہے'));
          handleAudioEnded();
          return;
        }
        toast(L('Audio unavailable - connect to internet or download this Surah in Settings', 'آڈیو دستیاب نہیں - انٹرنیٹ سے جڑیں یا ترتیبات میں یہ سورت محفوظ کریں'));
        stopQuranAudio(true);
      });
    }
    return rt.audioEl;
  }
  function updateAudioUiHighlights(scrollToActive) {
    const activeVk = rt.playingVk;
    document.querySelectorAll('[data-ae-play-vk]').forEach(function (btn) {
      const active = !!(activeVk && btn.getAttribute('data-ae-play-vk') === activeVk);
      btn.classList.toggle('is-playing', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      const ic = btn.querySelector('.material-symbols-rounded');
      if (ic) ic.textContent = active ? 'pause' : 'play_arrow';
    });

    let activeEl = null;
    document.querySelectorAll('.ae-ayah-card').forEach(function (card) {
      const on = !!(activeVk && card.getAttribute('data-vk') === activeVk);
      card.classList.toggle('is-playing', on);
      if (on) activeEl = card;
    });

    document.querySelectorAll('.aeq-normal-ayah').forEach(function (span) {
      const on = !!(activeVk && span.getAttribute('data-vk') === activeVk);
      span.classList.toggle('is-playing', on);
      if (on) activeEl = span;
    });

    document.querySelectorAll('.ae-m15-tok, .ae-m15-end').forEach(function (tok) {
      const s = tok.getAttribute('data-s') || tok.getAttribute('data-end-s');
      const a = tok.getAttribute('data-a') || tok.getAttribute('data-end-a');
      const on = !!(activeVk && s && a && (s + ':' + a) === activeVk);
      tok.classList.toggle('is-playing', on);
    });

    const mPlayBtn = document.getElementById('ae-m15-play-btn');
    if (mPlayBtn) {
      const on = !!activeVk;
      mPlayBtn.classList.toggle('is-playing', on);
      mPlayBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const ic = mPlayBtn.querySelector('.material-symbols-rounded');
      if (ic) ic.textContent = on ? 'pause' : 'play_arrow';
    }

    const rdPlayBtn = document.getElementById('ae-rd-play');
    if (rdPlayBtn) {
      const on = !!activeVk;
      rdPlayBtn.classList.toggle('is-playing', on);
      rdPlayBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const ic = rdPlayBtn.querySelector('.material-symbols-rounded');
      if (ic) ic.textContent = on ? 'pause' : 'play_arrow';
    }
    const rdPrev = document.getElementById('ae-rd-prev');
    const rdNext = document.getElementById('ae-rd-next');
    if (rdPrev) rdPrev.style.display = activeVk ? 'inline-flex' : 'none';
    if (rdNext) rdNext.style.display = activeVk ? 'inline-flex' : 'none';
    const rdProg = document.getElementById('ae-rd-progress');
    if (rdProg) rdProg.classList.toggle('is-active', !!activeVk);
    const rdBmBtn = document.getElementById('ae-rd-bm');
    if (rdBmBtn) {
      const bmVk = activeVk || rdBmBtn.getAttribute('data-bm-vk') || '';
      const bmOn = bmVk ? isBookmarked(bmVk) : false;
      rdBmBtn.classList.toggle('is-bm', bmOn);
      rdBmBtn.setAttribute('aria-pressed', bmOn ? 'true' : 'false');
      const bmIc = rdBmBtn.querySelector('.material-symbols-rounded');
      if (bmIc) bmIc.textContent = bmOn ? 'bookmark' : 'bookmark_border';
    }

    const dockStatus = document.getElementById('ae-reader-audio-status');
    if (dockStatus) {
      if (activeVk) {
        const parts = activeVk.split(':');
        const sm = getSurahMeta(parts[0]);
        const phaseTag = ' · ' + (rt.audioState.phase === 'ur' ? 'UR' : 'AR');
        const abTag = rt.abRepeat.enabled ? (' · ' + L('Repeat ', 'تکرار ') + rt.abRepeat.startA + '-' + rt.abRepeat.endA + ' (' + (rt.abRepeat.done + 1) + '/' + (rt.abRepeat.reps === 0 ? '∞' : rt.abRepeat.reps) + ')') : '';
        dockStatus.textContent = (isUr() ? sm.name_ur : sm.name_en) + ' ' + activeVk + phaseTag + abTag;
      } else {
        dockStatus.textContent = L('Tap Ayah or Play', 'تلاوت کے لیے پلے دبائیں');
      }
    }
    syncUrduAudioPill();
    updateAudioProgressBar();
    const rdAbBtn = document.getElementById('ae-rd-ab');
    if (rdAbBtn) {
      rdAbBtn.classList.toggle('active', !!rt.abRepeat.enabled);
      const abLbl = rdAbBtn.querySelector('span:not(.material-symbols-rounded)');
      const abTxt = rt.abRepeat.enabled ? L('Repeat ✓', 'تکرار ✓') : L('Repeat Ayahs', 'آیات کی تکرار');
      if (abLbl) abLbl.textContent = abTxt;
      else rdAbBtn.textContent = abTxt;
    }
    syncReaderToolsBadge();
    syncRangeBarControls();
    syncAutoScrollButtons();

    if (scrollToActive && activeEl && typeof activeEl.scrollIntoView === 'function') {
      try { activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
    }
  }

  function stopQuranAudio(skipGlobal) {
    if (!skipGlobal) {
      const AE = getAE();
      if (typeof AE.stopAudio === 'function') { try { AE.stopAudio(); } catch (_) {} }
    }
    stopWordAudio();
    stopKaraokeLoop();
    if (rt.audioEl) {
      try { rt.audioEl.pause(); rt.audioEl.currentTime = 0; } catch (_) {}
    }
    revokeAudioBlobUrl();
    rt.audioState.phase = 'ar';
    rt.playingVk = null;
    rt.playingQueue = [];
    rt.playingIdx = -1;
    rt.rangeLoop = false;
    try {
      const aeObj = getAE();
      if (aeObj && aeObj.audioState) {
        aeObj.audioState.playing = false;
        aeObj.audioState.url = '';
      }
      document.dispatchEvent(new CustomEvent('ae:audio-change', { detail: { playing: false, url: '', source: 'quran' } }));
    } catch (_) {}
    syncQuranMediaSession(null, null, 'none');
    updateAudioUiHighlights(false);
  }

  function playQueueIndex(idx, phase) {
    if (!rt.playingQueue.length || idx < 0 || idx >= rt.playingQueue.length) {
      stopQuranAudio(false);
      return;
    }
    const AE = getAE();
    if (AE && AE.audioState && AE.audioState.playing && typeof AE.stopAudio === 'function') {
      try { AE.stopAudio(); } catch (_) {}
    }
    stopQaidaAudio();
    if (rt.autoScrollRunning) stopAutoScroll();
    clearKaraokeHighlight();
    const item = rt.playingQueue[idx];
    const ph = phase === 'ur' ? 'ur' : 'ar';
    rt.audioState.phase = ph;
    rt.playingIdx = idx;
    rt.playingVk = item.s + ':' + item.a;

    // Auto-expand long Surahs in reader view if continuous playback passes the rendered batch
    if (rt.currentView === 'quran-reader' && typeof rt.ensureAyahRendered === 'function') {
      rt.ensureAyahRendered(item.s, item.a);
    }

    const q = getQState();
    q.lastSurah = item.s;
    q.lastAyah = item.a;
    q.lastPage = findPageForAyah(item.s, item.a);
    if (ph === 'ar') {
      recordAutoKhatmProgress(q.lastPage, 1);
      ensureWbwTimestampsLoaded();
    }

    const recId = ph === 'ur' ? (q.urduReciter || DEFAULT_URDU_VOICE) : q.reciter;
    const remoteUrl = buildEveryAyahUrl(item.s, item.a, recId);
    try {
      if (AE && AE.audioState) {
        AE.audioState.playing = true;
        AE.audioState.url = remoteUrl;
      }
      document.dispatchEvent(new CustomEvent('ae:audio-change', { detail: { playing: true, url: remoteUrl, source: 'quran' } }));
    } catch (_) {}
    const el = ensureAudioEl();
    const expectedVk = rt.playingVk;
    const expectedPhase = ph;
    resolvePlayableAudioUrl(remoteUrl).then(function (playSrc) {
      if (rt.playingVk !== expectedVk || rt.audioState.phase !== expectedPhase) return;
      el.src = playSrc;
      el.playbackRate = q.speed || 1;
      syncQuranMediaSession(item.s, item.a, 'playing');
      el.play().then(function () {
        if (rt.playingVk !== expectedVk || rt.audioState.phase !== expectedPhase) return;
        startKaraokeLoop();
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        if (rt.playingVk !== expectedVk || rt.audioState.phase !== expectedPhase) return;
        toast(L('Unable to play audio right now', 'اس وقت آڈیو نہیں چل سکی'));
        stopQuranAudio(true);
      });
    });
    updateAudioUiHighlights(ph === 'ar');
  }

  function stepAudioAyah(delta) {
    const step = delta < 0 ? -1 : 1;
    if (rt.playingQueue.length && rt.playingIdx >= 0) {
      const next = rt.playingIdx + step;
      if (next >= 0 && next < rt.playingQueue.length) {
        playQueueIndex(next, 'ar');
      } else {
        toast(step > 0 ? L('End of Surah', 'سورت کا اختتام') : L('First Ayah of Surah', 'سورت کی پہلی آیت'));
      }
      return;
    }
    const sId = rt.readerSurahId || getQState().lastSurah || 1;
    const total = getSurahMeta(sId).verses || 7;
    const curA = rt.readerTargetAyah || getQState().lastAyah || 1;
    const nextA = Math.max(1, Math.min(total, curA + step));
    rt.readerTargetAyah = nextA;
    playAyahFromSurah(sId, nextA, total);
  }

  function handleAudioEnded() {
    if (!rt.playingQueue.length) { stopQuranAudio(false); return; }
    const cur = rt.playingQueue[rt.playingIdx];
    const q = getQState();
    if (rt.audioState.phase === 'ar' && q.urduAudio && cur && String(q.reciter || '').indexOf('translations/') !== 0) {
      playQueueIndex(rt.playingIdx, 'ur');
      return;
    }
    rt.audioState.phase = 'ar';
    if (rt.abRepeat.enabled && cur && (!rt.abRepeat.surahId || rt.abRepeat.surahId === cur.s)) {
      const nextA = cur.a + 1;
      if (nextA <= rt.abRepeat.endA) {
        const nextIdx = rt.playingQueue.findIndex(function (x) { return x.s === cur.s && x.a === nextA; });
        if (nextIdx !== -1) { playQueueIndex(nextIdx, 'ar'); return; }
      }
      rt.abRepeat.done++;
      if (rt.abRepeat.reps === 0 || rt.abRepeat.done < rt.abRepeat.reps) {
        const startIdx = rt.playingQueue.findIndex(function (x) { return x.s === cur.s && x.a === rt.abRepeat.startA; });
        if (startIdx !== -1) { playQueueIndex(startIdx, 'ar'); return; }
      }
      rt.abRepeat.done = 0;
      stopQuranAudio(false);
      return;
    }
    if (rt.playingIdx + 1 < rt.playingQueue.length) {
      playQueueIndex(rt.playingIdx + 1, 'ar');
    } else if (rt.rangeLoop && rt.playingQueue.length) {
      playQueueIndex(0, 'ar');
    } else {
      stopQuranAudio(false);
    }
  }

  function playAyahFromSurah(sId, ayahNum, totalVerses, forceStart) {
    const vk = sId + ':' + ayahNum;
    if (!forceStart && rt.playingVk === vk) { stopQuranAudio(false); return; }
    const count = totalVerses || getSurahMeta(sId).verses || 7;
    const queue = [];
    for (let a = 1; a <= count; a++) queue.push({ s: sId, a: a });
    rt.playingQueue = queue;
    rt.rangeLoop = false;
    if (rt.abRepeat.enabled && (rt.abRepeat.surahId !== sId || ayahNum < rt.abRepeat.startA || ayahNum > rt.abRepeat.endA)) {
      rt.abRepeat.enabled = false;
    }
    rt.abRepeat.done = 0;
    if (forceStart && rt.playingVk === vk && rt.audioEl && !rt.audioEl.paused) {
      rt.playingIdx = Math.max(0, ayahNum - 1);
      updateAudioUiHighlights(false);
      return;
    }
    playQueueIndex(Math.max(0, ayahNum - 1));
  }

  function playPageAyahs(pageNum) {
    if (rt.playingVk) { stopQuranAudio(false); return; }
    const list = getPageAyahList(pageNum);
    if (!list.length) return;
    rt.playingQueue = list;
    rt.rangeLoop = false;
    rt.abRepeat.enabled = false;
    playQueueIndex(0);
  }

  function playSingleAyah(surah, ayah) {
    const s = Math.max(1, Math.min(114, parseInt(surah, 10) || 1));
    const sm = getSurahMeta(s);
    const a = Math.max(1, Math.min(sm.verses || 7, parseInt(ayah, 10) || 1));
    const vk = s + ':' + a;
    if (rt.playingVk === vk) {
      stopQuranAudio(false);
      return false;
    }
    rt.playingQueue = [{ s: s, a: a }];
    rt.rangeLoop = false;
    rt.abRepeat.enabled = false;
    rt.abRepeat.done = 0;
    playQueueIndex(0, 'ar');
    return true;
  }

  /* ------------------------------------------------------------------------
     Multi-Ayah Range Selection (Shared by 15-Line Mushaf & Normal/WBW Reader)
     ------------------------------------------------------------------------ */
  function cmpAyahRef(a, b) {
    if (!a || !b) return 0;
    if (a.s !== b.s) return a.s - b.s;
    return a.a - b.a;
  }

  function isAyahInRangeSel(s, a) {
    if (!rt.rangeSel) return false;
    const ref = { s: parseInt(s, 10) || 0, a: parseInt(a, 10) || 0 };
    if (!ref.s || !ref.a) return false;
    return cmpAyahRef(ref, rt.rangeSel.start) >= 0 && cmpAyahRef(ref, rt.rangeSel.end) <= 0;
  }

  function buildRangeAyahList(start, end) {
    if (!start || !end) return [];
    const lo = cmpAyahRef(start, end) <= 0 ? start : end;
    const hi = cmpAyahRef(start, end) <= 0 ? end : start;
    const out = [];
    for (let s = lo.s; s <= hi.s && out.length < 300; s++) {
      const sm = getSurahMeta(s);
      const total = (sm && sm.verses) || 7;
      const a0 = (s === lo.s) ? Math.max(1, lo.a) : 1;
      const a1 = (s === hi.s) ? Math.min(total, hi.a) : total;
      for (let a = a0; a <= a1 && out.length < 300; a++) {
        out.push({ s: s, a: a });
      }
    }
    return out;
  }

  function formatRangeShort(start, end) {
    if (!start || !end) return '';
    if (start.s === end.s) {
      return start.a === end.a ? (start.s + ':' + start.a) : (start.s + ':' + start.a + '-' + end.a);
    }
    return start.s + ':' + start.a + '-' + end.s + ':' + end.a;
  }

  function formatRangeLabel(start, end, count) {
    if (!start || !end) return '';
    const n = count || buildRangeAyahList(start, end).length;
    if (isUr()) {
      const sm1 = getSurahMeta(start.s);
      if (start.s === end.s) {
        const rng = start.a === end.a ? toArNum(start.a) : (toArNum(start.a) + '-' + toArNum(end.a));
        return sm1.name_ur + ' ' + rng + ' (' + toArNum(n) + ' ' + (n === 1 ? 'آیت' : 'آیات') + ')';
      }
      return toArNum(start.s) + ':' + toArNum(start.a) + '-' + toArNum(end.s) + ':' + toArNum(end.a) + ' (' + toArNum(n) + ' آیات)';
    }
    const rText = formatRangeShort(start, end);
    return rText + ' (' + n + ' ' + (n === 1 ? 'Ayah' : 'Ayahs') + ')';
  }

  function prewarmRangeSurahs(start, end) {
    if (!start || !end) return;
    const AE = getAE();
    if (typeof AE.loadSurah !== 'function') return;
    const s0 = Math.min(start.s, end.s);
    const s1 = Math.min(Math.max(start.s, end.s), s0 + 10);
    for (let s = s0; s <= s1; s++) {
      if (!(global.SURAH_DATA && global.SURAH_DATA[s])) {
        AE.loadSurah(s).catch(function () {});
      }
    }
  }

  function formatSelectedRangeText(range, includeTrans) {
    if (!range || !range.length) return '';
    const first = range[0];
    const last = range[range.length - 1];
    const sameSurah = range.every(function (r) { return r.s === first.s; });
    const smFirst = getSurahMeta(first.s);
    const smLast = getSurahMeta(last.s);
    const header = sameSurah
      ? (smFirst.name_en + ' (' + first.s + ':' + (first.a === last.a ? first.a : (first.a + '-' + last.a)) + ')')
      : (smFirst.name_en + ' (' + first.s + ':' + first.a + ') - ' + smLast.name_en + ' (' + last.s + ':' + last.a + ')');

    const arParts = [];
    const urParts = [];
    const enParts = [];
    const q = getQState();
    const wantEn = includeTrans && (q.translation === 'en' || q.translation === 'both' || q.translation === 'ar');
    const wantUr = includeTrans && (q.translation === 'ur' || q.translation === 'both');

    for (let i = 0; i < range.length; i++) {
      const item = range[i];
      const sd = global.SURAH_DATA && global.SURAH_DATA[item.s];
      const vObj = sd && Array.isArray(sd.verses) ? sd.verses[item.a - 1] : null;
      if (!vObj) continue;
      const ar = stripPUA(vObj.arabic || '');
      if (ar) arParts.push(ar + ' ﴿' + toArNum(item.a) + '﴾');
      if (wantUr && vObj.trans_ur) urParts.push('(' + item.a + ') ' + stripPUA(vObj.trans_ur));
      if (wantEn && vObj.trans_en) enParts.push('(' + item.a + ') ' + stripPUA(cleanText(vObj.trans_en)));
    }

    const blocks = [header];
    if (arParts.length) blocks.push(arParts.join(' '));
    if (urParts.length) blocks.push(urParts.join('\n'));
    if (enParts.length) blocks.push(enParts.join('\n'));
    return stripPUA(blocks.join('\n\n'));
  }

  function withRangeSurahsLoaded(range, cb) {
    const uniq = [];
    for (let i = 0; i < range.length; i++) {
      if (uniq.indexOf(range[i].s) === -1) uniq.push(range[i].s);
    }
    const allLoaded = uniq.every(function (s) {
      return Boolean(global.SURAH_DATA && global.SURAH_DATA[s] && Array.isArray(global.SURAH_DATA[s].verses));
    });
    if (allLoaded) {
      cb();
      return;
    }
    const AE = getAE();
    if (typeof AE.loadSurah !== 'function') {
      cb();
      return;
    }
    Promise.all(uniq.map(function (s) {
      if (global.SURAH_DATA && global.SURAH_DATA[s]) return Promise.resolve(global.SURAH_DATA[s]);
      return AE.loadSurah(s).catch(function () { return null; });
    })).then(function () { cb(); });
  }

  function copySelectedRange() {
    if (!rt.rangeSel) return '';
    const range = buildRangeAyahList(rt.rangeSel.start, rt.rangeSel.end);
    if (!range.length) return '';
    const rShort = formatRangeShort(rt.rangeSel.start, rt.rangeSel.end);
    const msg = range.length === 1
      ? L('Copied Ayah ' + rShort, 'آیت ' + rShort + ' کاپی ہو گئی')
      : L('Copied ' + range.length + ' Ayahs (' + rShort + ')', toArNum(range.length) + ' آیات (' + rShort + ') کاپی ہو گئیں');
    let outText = '';
    withRangeSurahsLoaded(range, function () {
      outText = formatSelectedRangeText(range, true);
      if (!outText) {
        toast(L('Unable to load selected Ayahs', 'منتخب آیات لوڈ نہیں ہو سکیں'));
        return;
      }
      copyText(outText, msg);
    });
    return outText;
  }

  function shareSelectedRange() {
    if (!rt.rangeSel) return;
    const range = buildRangeAyahList(rt.rangeSel.start, rt.rangeSel.end);
    if (!range.length) return;
    const rShort = formatRangeShort(rt.rangeSel.start, rt.rangeSel.end);
    const title = L('Quran ' + rShort, 'قرآن مجید ' + rShort);
    withRangeSurahsLoaded(range, function () {
      const txt = formatSelectedRangeText(range, true);
      if (!txt) {
        toast(L('Unable to load selected Ayahs', 'منتخب آیات لوڈ نہیں ہو سکیں'));
        return;
      }
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.shareText === 'function') {
          if (global.AndroidBridge.shareText(title, txt) !== false) return;
        }
      } catch (_) {}
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        navigator.share({ title: title, text: txt }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(txt, L('Copied for sharing (' + rShort + ')', 'شیئر کے لیے کاپی ہو گیا (' + rShort + ')'));
        });
        return;
      }
      copyText(txt, L('Copied for sharing (' + rShort + ')', 'شیئر کے لیے کاپی ہو گیا (' + rShort + ')'));
    });
  }

  function bookmarkSelectedRangeStart() {
    if (!rt.rangeSel) return;
    const start = rt.rangeSel.start;
    const vk = start.s + ':' + start.a;
    const sd = global.SURAH_DATA && global.SURAH_DATA[start.s];
    const vObj = sd && Array.isArray(sd.verses) ? sd.verses[start.a - 1] : null;
    const added = toggleBookmark(start.s, start.a, vObj ? vObj.arabic : '');
    document.querySelectorAll('[data-end-s="' + start.s + '"][data-end-a="' + start.a + '"], .aeq-normal-ayah[data-vk="' + vk + '"] .aeq-normal-end').forEach(function (el) {
      el.classList.toggle('is-bm', added);
    });
    document.querySelectorAll('[data-bm-a="' + start.a + '"]').forEach(function (btn) {
      const card = btn.closest('.ae-ayah-card');
      if (card && card.getAttribute('data-vk') === vk) {
        btn.classList.toggle('is-bm', added);
        btn.setAttribute('aria-pressed', String(added));
        btn.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">' + (added ? 'bookmark' : 'bookmark_border') + '</span>';
      }
    });
    syncRangeBarControls();
  }

  function playSelectedRange(loopMode) {
    if (!rt.rangeSel) return false;
    const range = buildRangeAyahList(rt.rangeSel.start, rt.rangeSel.end);
    if (!range.length) return false;
    const lo = range[0];
    const hi = range[range.length - 1];
    const sameSurah = lo.s === hi.s;
    const shouldLoop = typeof loopMode === 'boolean' ? loopMode : Boolean(rt.rangeSel.loop);
    rt.rangeSel.loop = shouldLoop;
    rt.playingQueue = range.slice();
    rt.rangeLoop = shouldLoop;
    rt.abRepeat = {
      enabled: Boolean(shouldLoop && sameSurah),
      startA: lo.a,
      endA: hi.a,
      reps: shouldLoop ? 0 : 1,
      done: 0
    };
    playQueueIndex(0, 'ar');
    syncRangeBarControls();
    return true;
  }

  function toggleSelectedRangeLoop() {
    if (!rt.rangeSel) return false;
    rt.rangeSel.loop = !rt.rangeSel.loop;
    const range = buildRangeAyahList(rt.rangeSel.start, rt.rangeSel.end);
    const lo = range[0];
    const hi = range[range.length - 1];
    const sameSurah = Boolean(lo && hi && lo.s === hi.s);
    rt.rangeLoop = rt.rangeSel.loop;
    if (sameSurah && lo && hi) {
      rt.abRepeat = {
        enabled: rt.rangeSel.loop,
        startA: lo.a,
        endA: hi.a,
        reps: rt.rangeSel.loop ? 0 : 1,
        done: 0
      };
    } else if (!rt.rangeSel.loop) {
      rt.abRepeat.enabled = false;
    }
    syncRangeBarControls();
    updateAudioUiHighlights(false);
    const rShort = formatRangeShort(rt.rangeSel.start, rt.rangeSel.end);
    toast(rt.rangeSel.loop
      ? L('Repeat ON (' + rShort + ')', 'تکرار فعال (' + rShort + ')')
      : L('Repeat OFF', 'تکرار بند'));
    return rt.rangeSel.loop;
  }

  function buildRangeActionBarHtml() {
    const inReader = rt.currentView === 'quran-reader';
    const canPlay = inReader ? fmVis('reader_audio') : fmVis('mushaf_audio');
    const canRep = inReader ? (fmVis('reader_audio') && fmVis('reader_ab_repeat')) : fmVis('mushaf_audio');
    const canCopy = !inReader || fmVis('reader_act_copy');
    const canShare = !inReader || fmVis('reader_act_share');
    const canBm = !inReader || fmVis('reader_act_bookmark');
    return (
      '<div class="ae-range-bar" id="ae-range-bar" role="region" aria-label="' + esc(L('Selected Ayahs Actions', 'منتخب آیات کے اختیارات')) + '" hidden>' +
        '<div class="ae-range-bar-top">' +
          '<div class="ae-range-bar-lbl' + (isUr() ? ' ae-ur' : '') + '">' +
            '<span class="material-symbols-rounded" aria-hidden="true">checklist</span>' +
            '<span id="ae-rsel-label"></span>' +
          '</div>' +
          '<button type="button" class="ae-range-bar-close" id="ae-rsel-clear" aria-label="' + esc(L('Clear Selection', 'انتخاب ختم کریں')) + '">' +
            '<span class="material-symbols-rounded" aria-hidden="true">close</span>' +
            '<span>' + esc(L('Clear', 'بند')) + '</span>' +
          '</button>' +
        '</div>' +
        '<div class="ae-range-bar-acts" role="toolbar" aria-label="' + esc(L('Range Actions', 'آیات کے عمل')) + '">' +
          (canPlay ? '<button type="button" class="ae-range-btn primary" id="ae-rsel-play" aria-label="' + esc(L('Play Selected Range', 'منتخب آیات چلائیں')) + '">' +
            '<span class="material-symbols-rounded" aria-hidden="true">play_arrow</span>' +
            '<span>' + esc(L('Play', 'سنیں')) + '</span>' +
          '</button>' : '') +
          (canRep ? '<button type="button" class="ae-range-btn" id="ae-rsel-repeat" aria-pressed="false" aria-label="' + esc(L('Repeat Selected Ayahs', 'منتخب آیات کی تکرار')) + '">' +
            '<span class="material-symbols-rounded" aria-hidden="true">repeat</span>' +
            '<span>' + esc(L('Repeat', 'تکرار')) + '</span>' +
          '</button>' : '') +
          (canCopy ? '<button type="button" class="ae-range-btn" id="ae-rsel-copy" aria-label="' + esc(L('Copy Selected Ayahs', 'منتخب آیات کاپی کریں')) + '">' +
            '<span class="material-symbols-rounded" aria-hidden="true">content_copy</span>' +
            '<span>' + esc(L('Copy', 'کاپی')) + '</span>' +
          '</button>' : '') +
          (canShare ? '<button type="button" class="ae-range-btn" id="ae-rsel-share" aria-label="' + esc(L('Share Selected Ayahs', 'منتخب آیات شیئر کریں')) + '">' +
            '<span class="material-symbols-rounded" aria-hidden="true">share</span>' +
            '<span>' + esc(L('Share', 'شیئر')) + '</span>' +
          '</button>' : '') +
          (canBm ? '<button type="button" class="ae-range-btn" id="ae-rsel-bm" aria-label="' + esc(L('Bookmark Range Start', 'ابتدائی آیت محفوظ کریں')) + '">' +
            '<span class="material-symbols-rounded" aria-hidden="true">bookmark</span>' +
            '<span>' + esc(L('Save', 'نشانی')) + '</span>' +
          '</button>' : '') +
        '</div>' +
      '</div>'
    );
  }

  function bindRangeActionBar(bar) {
    if (!bar || bar.getAttribute('data-rsel-bound') === '1') return;
    bar.setAttribute('data-rsel-bound', '1');
    bar.addEventListener('click', function (ev) { ev.stopPropagation(); });
    const playBtn = bar.querySelector('#ae-rsel-play');
    const repBtn = bar.querySelector('#ae-rsel-repeat');
    const copyBtn = bar.querySelector('#ae-rsel-copy');
    const shareBtn = bar.querySelector('#ae-rsel-share');
    const bmBtn = bar.querySelector('#ae-rsel-bm');
    const clearBtn = bar.querySelector('#ae-rsel-clear');

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        haptic('light');
        if (!rt.rangeSel) return;
        const playingInRange = Boolean(rt.playingVk && rt.playingQueue.length && isAyahInRangeSel.apply(null, rt.playingVk.split(':')));
        if (playingInRange) {
          stopQuranAudio(false);
        } else {
          playSelectedRange(rt.rangeSel.loop);
        }
      });
    }
    if (repBtn) {
      repBtn.addEventListener('click', function () {
        haptic('light');
        toggleSelectedRangeLoop();
      });
    }
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        haptic('light');
        copySelectedRange();
      });
    }
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        haptic('light');
        shareSelectedRange();
      });
    }
    if (bmBtn) {
      bmBtn.addEventListener('click', function () {
        haptic('light');
        bookmarkSelectedRangeStart();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        haptic('light');
        clearRangeSelection();
      });
    }
  }

  function syncRangeBarControls() {
    const bar = document.getElementById('ae-range-bar');
    const active = Boolean(rt.rangeSel);
    const mSelBtn = document.getElementById('ae-m15-select-btn');
    if (mSelBtn) {
      mSelBtn.classList.toggle('active', active);
      mSelBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    const rSelBtn = document.getElementById('ae-rd-select-btn');
    if (rSelBtn) {
      rSelBtn.classList.toggle('active', active);
      rSelBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    if (!bar) return;
    bar.hidden = !active;
    if (!active) {
      bar.removeAttribute('data-range-start');
      bar.removeAttribute('data-range-end');
      bar.removeAttribute('data-range-count');
      bar.removeAttribute('data-range-loop');
      bar.removeAttribute('data-play-bounds');
      return;
    }
    const sel = rt.rangeSel;
    const range = buildRangeAyahList(sel.start, sel.end);
    const lblEl = bar.querySelector('#ae-rsel-label');
    if (lblEl) {
      lblEl.textContent = formatRangeLabel(sel.start, sel.end, range.length);
    }
    bar.setAttribute('data-range-start', sel.start.s + ':' + sel.start.a);
    bar.setAttribute('data-range-end', sel.end.s + ':' + sel.end.a);
    bar.setAttribute('data-range-count', String(range.length));
    bar.setAttribute('data-range-loop', sel.loop ? 'true' : 'false');
    if (rt.abRepeat && rt.abRepeat.startA && rt.abRepeat.endA && (rt.playingQueue.length || rt.abRepeat.enabled)) {
      bar.setAttribute('data-play-bounds', rt.abRepeat.startA + '..' + rt.abRepeat.endA);
    } else {
      bar.removeAttribute('data-play-bounds');
    }

    const playBtn = bar.querySelector('#ae-rsel-play');
    if (playBtn) {
      const playingInRange = Boolean(rt.playingVk && rt.playingQueue.length && isAyahInRangeSel.apply(null, rt.playingVk.split(':')));
      playBtn.classList.toggle('is-playing', playingInRange);
      const ic = playBtn.querySelector('.material-symbols-rounded');
      if (ic) ic.textContent = playingInRange ? 'stop' : 'play_arrow';
    }
    const repBtn = bar.querySelector('#ae-rsel-repeat');
    if (repBtn) {
      const loopOn = Boolean(sel.loop);
      repBtn.classList.toggle('active', loopOn);
      repBtn.setAttribute('aria-pressed', loopOn ? 'true' : 'false');
    }
    const bmBtn = bar.querySelector('#ae-rsel-bm');
    if (bmBtn) {
      const isBm = isBookmarked(sel.start.s + ':' + sel.start.a);
      bmBtn.classList.toggle('active', isBm);
    }
  }

  function syncRangeSelectionHighlights() {
    document.querySelectorAll('.ae-m15-tok, .ae-m15-end').forEach(function (el) {
      const s = el.getAttribute('data-s') || el.getAttribute('data-end-s');
      const a = el.getAttribute('data-a') || el.getAttribute('data-end-a');
      el.classList.toggle('ae-range-sel', Boolean(s && a && isAyahInRangeSel(s, a)));
    });
    document.querySelectorAll('.aeq-normal-ayah, .ae-ayah-card').forEach(function (el) {
      const vk = el.getAttribute('data-vk');
      if (!vk) return;
      const parts = vk.split(':');
      el.classList.toggle('ae-range-sel', parts.length === 2 && isAyahInRangeSel(parts[0], parts[1]));
    });
  }

  function syncRangeSelectionUI() {
    syncRangeSelectionHighlights();
    syncRangeBarControls();
  }

  function startRangeSelection(sId, ayahNum, silentToast) {
    const s = Math.max(1, Math.min(114, parseInt(sId, 10) || 1));
    const sm = getSurahMeta(s);
    const a = Math.max(1, Math.min((sm && sm.verses) || 7, parseInt(ayahNum, 10) || 1));
    if (rt.currentView === 'quran-mushaf' && rt.mushafChromeHidden) {
      setMushafChromeHidden(false);
    }
    const rcs = document.getElementById('ae-reader-controls-sheet');
    if (rcs && !rcs.hidden) {
      rcs.hidden = true;
      const tb = document.getElementById('ae-rd-tools-btn');
      if (tb) { tb.classList.remove('active'); tb.setAttribute('aria-expanded', 'false'); }
    }
    rt.rangeSel = {
      anchor: { s: s, a: a },
      start: { s: s, a: a },
      end: { s: s, a: a },
      loop: false
    };
    prewarmRangeSurahs(rt.rangeSel.start, rt.rangeSel.end);
    syncRangeSelectionUI();
    if (!silentToast) {
      toast(L('Selected ' + s + ':' + a + ' - tap another Ayah to extend', s + ':' + a + ' منتخب - مزید آیات منتخب کرنے کے لیے دوسری آیت پر ٹیپ کریں'));
    }
  }

  function selectRangeAyah(sId, ayahNum) {
    const s = Math.max(1, Math.min(114, parseInt(sId, 10) || 1));
    const sm = getSurahMeta(s);
    const a = Math.max(1, Math.min((sm && sm.verses) || 7, parseInt(ayahNum, 10) || 1));
    if (!rt.rangeSel) {
      startRangeSelection(s, a);
      return;
    }
    const tapped = { s: s, a: a };
    const anchor = rt.rangeSel.anchor;
    const start = rt.rangeSel.start;
    const end = rt.rangeSel.end;

    if (cmpAyahRef(start, end) === 0) {
      if (cmpAyahRef(tapped, start) === 0) {
        rt.rangeSel.anchor = tapped;
      } else if (cmpAyahRef(tapped, start) < 0) {
        rt.rangeSel.start = tapped;
        rt.rangeSel.end = { s: start.s, a: start.a };
      } else {
        rt.rangeSel.start = { s: start.s, a: start.a };
        rt.rangeSel.end = tapped;
      }
    } else if (cmpAyahRef(tapped, start) < 0) {
      rt.rangeSel.start = tapped;
      rt.rangeSel.anchor = { s: end.s, a: end.a };
    } else if (cmpAyahRef(tapped, end) > 0) {
      rt.rangeSel.end = tapped;
      rt.rangeSel.anchor = { s: start.s, a: start.a };
    } else if (cmpAyahRef(tapped, anchor) === 0) {
      rt.rangeSel.start = tapped;
      rt.rangeSel.end = tapped;
      rt.rangeSel.anchor = tapped;
    } else {
      const lo = cmpAyahRef(anchor, tapped) <= 0 ? anchor : tapped;
      const hi = cmpAyahRef(anchor, tapped) <= 0 ? tapped : anchor;
      rt.rangeSel.start = { s: lo.s, a: lo.a };
      rt.rangeSel.end = { s: hi.s, a: hi.a };
    }
    prewarmRangeSurahs(rt.rangeSel.start, rt.rangeSel.end);
    syncRangeSelectionUI();
  }

  function clearRangeSelection() {
    if (!rt.rangeSel) return;
    rt.rangeSel = null;
    if (rt.rangeLoop) {
      rt.rangeLoop = false;
      rt.abRepeat.enabled = false;
    }
    syncRangeSelectionUI();
    updateAudioUiHighlights(false);
  }

  function syncReaderToolsBadge() {
    const q = getQState();
    const toolsBtn = document.getElementById('ae-rd-tools-btn');
    if (toolsBtn) {
      toolsBtn.classList.toggle('has-active-opt', Boolean(
        (fmVis('reader_audio') && q.urduAudio) ||
        (fmVis('reader_ab_repeat') && rt.abRepeat.enabled) ||
        (fmVis('reader_sleep_timer') && rt.sleepTimer.mins)
      ));
    }
  }

  function syncSleepTimerUi(minsLeft) {
    const lbl = document.getElementById('ae-sleep-badge');
    const sleepBtn = document.getElementById('ae-rd-sleep');
    const active = minsLeft > 0;
    if (lbl) lbl.textContent = active ? (minsLeft + 'm') : L('Sleep Timer', 'نیند ٹائمر');
    if (sleepBtn) sleepBtn.classList.toggle('active', active);
    syncReaderToolsBadge();
  }

  function setSleepTimer(mins) {
    if (rt.sleepTimer.timerId) {
      clearInterval(rt.sleepTimer.timerId);
      rt.sleepTimer.timerId = null;
    }
    rt.sleepTimer.mins = mins;
    if (!mins) {
      rt.sleepTimer.endTs = 0;
      syncSleepTimerUi(0);
      toast(L('Sleep timer turned off', 'سلیپ ٹائمر بند کر دیا گیا'));
      return;
    }
    rt.sleepTimer.endTs = Date.now() + mins * 60000;
    syncSleepTimerUi(mins);
    toast(L('Sleep timer set for ' + mins + ' min', 'سلیپ ٹائمر ' + mins + ' منٹ کے لیے سیٹ ہو گیا'));
    rt.sleepTimer.timerId = setInterval(function () {
      const rem = rt.sleepTimer.endTs - Date.now();
      if (rem <= 0) {
        clearInterval(rt.sleepTimer.timerId);
        rt.sleepTimer.timerId = null;
        rt.sleepTimer.mins = 0;
        rt.sleepTimer.endTs = 0;
        stopQuranAudio(false);
        syncSleepTimerUi(0);
        toast(L('Sleep timer finished - audio paused', 'سلیپ ٹائمر مکمل، تلاوت روک دی گئی'));
      } else {
        syncSleepTimerUi(Math.ceil(rem / 60000));
      }
    }, 5000);
  }

  /* ------------------------------------------------------------------------
     Butter-Smooth 60/120fps Auto-Scroll Engine + Floating Speed Popover
     (MyQuran v3.0.0 Parity: Exact Exponential Integration + 15-Line Dwell)
     ------------------------------------------------------------------------ */
  function getAutoScrollSpeedValue() {
    return clampAutoScrollSpeed(getQState().autoScrollSpeed);
  }

  function computeAutoScrollStepPx() {
    if (IS_WEBKIT_ENGINE) return 1;
    const dpr = Math.min(4, Math.max(1, global.devicePixelRatio || 1));
    return 1 / dpr;
  }

  function setM15DwellProgress(ratio) {
    const bar = document.getElementById('ae-m15-dwell-bar');
    if (!bar) return;
    const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
    bar.classList.toggle('active', rt.autoScrollRunning && rt.currentView === 'quran-mushaf' && clamped > 0);
    bar.style.transform = 'scaleX(' + clamped.toFixed(4) + ')';
  }

  function ensureAutoScrollSpeedPopover() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return null;
    let pop = document.getElementById('ae-as-speed-popover');
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'ae-as-speed-popover';
    pop.className = 'ae-as-speed-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-modal', 'false');
    pop.setAttribute('aria-label', L('Scroll Speed', 'اسکرول کی رفتار'));
    pop.setAttribute('aria-hidden', 'true');
    const curSpd = getAutoScrollSpeedValue();
    const presetBtns = AUTOSCROLL_PRESETS.map(function (p) {
      return '<button type="button" class="ae-ass-preset" data-ae-as-preset="' + p + '" aria-pressed="false">' + formatAutoScrollSpeed(p) + '</button>';
    }).join('');
    pop.innerHTML =
      '<div class="ae-ass-head">' +
        '<div class="ae-ass-title-wrap">' +
          '<span class="material-symbols-rounded ae-ass-ico" aria-hidden="true">speed</span>' +
          '<span class="ae-ass-title" id="ae-as-speed-title">' + esc(L('Scroll Speed', 'اسکرول کی رفتار')) + '</span>' +
        '</div>' +
        '<div class="ae-ass-head-right">' +
          '<span class="ae-ass-badge" id="ae-as-speed-readout">' + formatAutoScrollSpeed(curSpd) + ' · ' + esc(getAutoScrollPaceLabel(curSpd)) + '</span>' +
          '<button type="button" id="ae-as-speed-close" class="ae-ass-close" aria-label="' + esc(L('Done and resume scrolling', 'بند کریں اور اسکرول جاری رکھیں')) + '" title="' + esc(L('Done', 'مکمل')) + '">' +
            '<span class="material-symbols-rounded" aria-hidden="true">close</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<div class="ae-ass-slider-row" dir="ltr">' +
        '<button type="button" id="ae-as-slower" class="ae-ass-step-btn" aria-label="' + esc(L('Slower scroll speed', 'آہستہ')) + '" title="' + esc(L('Slower', 'آہستہ')) + '">' +
          '<span class="material-symbols-rounded" aria-hidden="true">remove</span>' +
        '</button>' +
        '<div class="ae-ass-track-wrap">' +
          '<input type="range" id="ae-as-speed-slider" class="ae-ass-slider" min="' + AUTOSCROLL_MIN_SPEED + '" max="' + AUTOSCROLL_MAX_SPEED + '" step="0.05" value="' + curSpd + '" aria-label="' + esc(L('Scroll Speed', 'اسکرول کی رفتار')) + '">' +
          '<div class="ae-ass-ends" aria-hidden="true">' +
            '<span id="ae-as-lbl-slower">' + esc(L('Slower', 'آہستہ')) + '</span>' +
            '<span id="ae-as-lbl-faster">' + esc(L('Faster', 'تیز')) + '</span>' +
          '</div>' +
        '</div>' +
        '<button type="button" id="ae-as-faster" class="ae-ass-step-btn" aria-label="' + esc(L('Faster scroll speed', 'تیز')) + '" title="' + esc(L('Faster', 'تیز')) + '">' +
          '<span class="material-symbols-rounded" aria-hidden="true">add</span>' +
        '</button>' +
      '</div>' +
      '<div class="ae-ass-presets" role="group" aria-label="' + esc(L('Quick Speed Presets', 'رفتار کے انتخاب')) + '">' + presetBtns + '</div>';
    document.body.appendChild(pop);

    const slider = pop.querySelector('#ae-as-speed-slider');
    if (slider) {
      slider.addEventListener('input', function () {
        setAutoScrollSpeed(parseFloat(slider.value), false);
      });
      slider.addEventListener('change', function () {
        setAutoScrollSpeed(parseFloat(slider.value), true);
      });
    }
    const slowerBtn = pop.querySelector('#ae-as-slower');
    if (slowerBtn) {
      slowerBtn.addEventListener('click', function () {
        haptic('light');
        stepAutoScrollSpeed(-1);
      });
    }
    const fasterBtn = pop.querySelector('#ae-as-faster');
    if (fasterBtn) {
      fasterBtn.addEventListener('click', function () {
        haptic('light');
        stepAutoScrollSpeed(1);
      });
    }
    const closeBtn = pop.querySelector('#ae-as-speed-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        haptic('light');
        setAutoScrollSpeedPanelOpen(false);
      });
    }
    pop.querySelectorAll('[data-ae-as-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        haptic('light');
        setAutoScrollSpeed(parseFloat(btn.getAttribute('data-ae-as-preset')), true);
      });
    });

    if (!rt.autoScrollPopoverOutsideBound) {
      rt.autoScrollPopoverOutsideBound = true;
      document.addEventListener('pointerdown', function (ev) {
        if (!rt.autoScrollSpeedPanelOpen) return;
        const t = ev && ev.target;
        if (t && t.closest && t.closest('#ae-as-speed-popover, #ae-rd-as-speed, #ae-m15-as-speed')) return;
        setAutoScrollSpeedPanelOpen(false);
      }, { passive: true });
    }
    return pop;
  }

  function syncAutoScrollSpeedUI() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
    const s = getAutoScrollSpeedValue();
    const label = formatAutoScrollSpeed(s);
    const active = rt.autoScrollRunning && !rt.playingVk;
    const isOpen = Boolean(rt.autoScrollSpeedPanelOpen && active);
    if (rt.autoScrollSpeedPanelOpen && !active) rt.autoScrollSpeedPanelOpen = false;

    const rdSpd = document.getElementById('ae-rd-as-speed');
    if (rdSpd) {
      rdSpd.textContent = label;
      rdSpd.style.display = active ? 'inline-flex' : 'none';
      rdSpd.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      rdSpd.classList.toggle('active', isOpen);
    }
    const m15Spd = document.getElementById('ae-m15-as-speed');
    if (m15Spd) {
      m15Spd.textContent = label;
      m15Spd.classList.toggle('show', active);
      m15Spd.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      m15Spd.classList.toggle('active', isOpen);
    }

    const pop = document.getElementById('ae-as-speed-popover');
    if (!pop) return;
    pop.classList.toggle('open', isOpen);
    pop.classList.toggle('in-m15', rt.currentView === 'quran-mushaf');
    pop.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    const titleEl = pop.querySelector('#ae-as-speed-title');
    if (titleEl) titleEl.textContent = L('Scroll Speed', 'اسکرول کی رفتار');
    const slLbl = pop.querySelector('#ae-as-lbl-slower');
    if (slLbl) slLbl.textContent = L('Slower', 'آہستہ');
    const faLbl = pop.querySelector('#ae-as-lbl-faster');
    if (faLbl) faLbl.textContent = L('Faster', 'تیز');
    const readout = pop.querySelector('#ae-as-speed-readout');
    if (readout) readout.textContent = label + ' · ' + getAutoScrollPaceLabel(s);
    const slider = pop.querySelector('#ae-as-speed-slider');
    if (slider) {
      slider.value = String(s);
      const pct = ((s - AUTOSCROLL_MIN_SPEED) / (AUTOSCROLL_MAX_SPEED - AUTOSCROLL_MIN_SPEED)) * 100;
      slider.style.setProperty('--ae-as-pct', pct.toFixed(2) + '%');
      slider.setAttribute('aria-valuetext', label + ', ' + getAutoScrollPaceLabel(s));
    }
    const slowerBtn = pop.querySelector('#ae-as-slower');
    const fasterBtn = pop.querySelector('#ae-as-faster');
    if (slowerBtn) slowerBtn.disabled = s <= AUTOSCROLL_MIN_SPEED + 0.001;
    if (fasterBtn) fasterBtn.disabled = s >= AUTOSCROLL_MAX_SPEED - 0.001;
    pop.querySelectorAll('[data-ae-as-preset]').forEach(function (btn) {
      const pv = parseFloat(btn.getAttribute('data-ae-as-preset'));
      const match = Math.abs(pv - s) < 0.005;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-pressed', match ? 'true' : 'false');
    });
  }

  function setAutoScrollSpeed(val, persist) {
    const s = clampAutoScrollSpeed(val);
    const q = getQState();
    q.autoScrollSpeed = s;
    if (persist) saveState();
    syncAutoScrollSpeedUI();
  }

  function stepAutoScrollSpeed(dir) {
    const cur = getAutoScrollSpeedValue();
    const step = (dir < 0 ? cur <= 0.5 : cur < 0.5) ? 0.05 : 0.1;
    setAutoScrollSpeed(cur + (dir < 0 ? -step : step), true);
  }

  function setAutoScrollSpeedPanelOpen(val) {
    const prev = Boolean(rt.autoScrollSpeedPanelOpen);
    const next = Boolean(val) && rt.autoScrollRunning && !rt.playingVk;
    if (next) {
      if (!prev) {
        rt.speedPopoverOpener = (typeof HTMLElement !== 'undefined' && document.activeElement instanceof HTMLElement) ? document.activeElement : null;
      }
      ensureAutoScrollSpeedPopover();
    }
    rt.autoScrollSpeedPanelOpen = next;
    if (rt.autoScrollRunning) {
      if (next) {
        // Hold scrolling & Mushaf 15-line dwell cleanly on the exact pixel while speed adjuster is open
        rt.autoScrollLoopGen++;
        if (rt.autoScrollRaf) {
          cancelAnimationFrame(rt.autoScrollRaf);
          rt.autoScrollRaf = 0;
        }
        rt.autoScrollCurVel = 0;
        rt.autoScrollLastTs = 0;
      } else if (prev && !document.hidden && !isOverlayBlockingScroll()) {
        // Resume smoothly from exact current scrollTop when speed adjuster closes
        if (rt.autoScrollResumeTimer) {
          clearTimeout(rt.autoScrollResumeTimer);
          rt.autoScrollResumeTimer = null;
        }
        rt.autoScrollTouchHeld = false;
        rt.autoScrollTouchWaiting = false;
        const sc = document.scrollingElement || document.documentElement;
        const nowY = sc ? (sc.scrollTop || global.scrollY || 0) : (global.scrollY || 0);
        rt.autoScrollVirtualY = nowY;
        rt.autoScrollLastTargetY = nowY;
        rt.autoScrollCurVel = 0;
        rt.autoScrollLastTs = 0;
        rt.autoScrollExternalDirty = false;
        rt.autoScrollSelfWrite = false;
        scheduleAutoScrollRaf();
      }
    }
    syncAutoScrollSpeedUI();
    if (next && !prev && typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const sl = document.getElementById('ae-as-speed-slider') || document.getElementById('ae-as-speed-close');
      if (sl && typeof sl.focus === 'function') { try { sl.focus(); } catch (_) {} }
    } else if (!next && prev) {
      const opener = rt.speedPopoverOpener;
      rt.speedPopoverOpener = null;
      if (opener && typeof document !== 'undefined' && typeof document.contains === 'function' && document.contains(opener) && typeof opener.focus === 'function') {
        try { opener.focus(); } catch (_) {}
      }
    }
  }

  function syncAutoScrollButtons() {
    const active = rt.autoScrollRunning && !rt.playingVk;
    const hideForAudio = Boolean(rt.playingVk);
    document.documentElement.classList.toggle('ae-autoscrolling', active);
    const lblText = active ? L('Pause', 'روکیں') : L('Scroll', 'اسکرول');
    const ariaLbl = active
      ? L('Pause Scroll', 'اسکرول روکیں')
      : L('Start Scroll', 'اسکرول شروع کریں');

    const rdBtn = document.getElementById('ae-rd-autoscroll');
    if (rdBtn) {
      rdBtn.style.display = hideForAudio ? 'none' : 'inline-flex';
      const ico = rdBtn.querySelector('.material-symbols-rounded');
      if (ico) ico.textContent = active ? 'pause' : 'south';
      const lblSpan = rdBtn.querySelector('.ae-rf-as-lbl');
      if (lblSpan) lblSpan.textContent = lblText;
      rdBtn.classList.toggle('is-scrolling', active);
      rdBtn.classList.toggle('active', active);
      rdBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      rdBtn.setAttribute('aria-label', ariaLbl);
    }

    const m15Btn = document.getElementById('ae-m15-autoscroll');
    if (m15Btn) {
      m15Btn.style.display = hideForAudio ? 'none' : 'inline-flex';
      const ico = m15Btn.querySelector('.material-symbols-rounded');
      if (ico) ico.textContent = active ? 'pause' : 'south';
      m15Btn.classList.toggle('is-scrolling', active);
      m15Btn.classList.toggle('active', active);
      m15Btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      m15Btn.setAttribute('aria-label', ariaLbl);
    }
    if (!active) setM15DwellProgress(0);
    syncAutoScrollSpeedUI();
  }

  function isOverlayBlockingScroll() {
    if (rt.autoScrollSpeedPanelOpen) return true;
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return false;
    const sheet = document.getElementById('ae-sheet-overlay');
    if (sheet && !sheet.hidden) return true;
    const help = document.getElementById('ae-help-modal');
    if (help && help.classList.contains('open')) return true;
    const drawer = document.getElementById('ae-drawer-overlay');
    if (drawer && !drawer.hidden) return true;
    const rcs = document.getElementById('ae-reader-controls-sheet');
    if (rcs && !rcs.hidden) return true;
    const rng = document.getElementById('ae-range-bar');
    if (rng && !rng.hidden) return true;
    return false;
  }

  function stopAutoScroll() {
    rt.autoScrollLoopGen++;
    if (rt.autoScrollRaf) {
      cancelAnimationFrame(rt.autoScrollRaf);
      rt.autoScrollRaf = 0;
    }
    if (rt.autoScrollResumeTimer) {
      clearTimeout(rt.autoScrollResumeTimer);
      rt.autoScrollResumeTimer = null;
    }
    if (typeof rt.autoScrollCleanup === 'function') {
      try { rt.autoScrollCleanup(); } catch (_) {}
      rt.autoScrollCleanup = null;
    }
    if (rt.autoScrollPrevBehavior !== null) {
      try { document.documentElement.style.scrollBehavior = rt.autoScrollPrevBehavior; } catch (_) {}
      rt.autoScrollPrevBehavior = null;
    }
    rt.autoScrollRunning = false;
    rt.autoScrollSpeedPanelOpen = false;
    rt.autoScrollLastTs = 0;
    rt.autoScrollCurVel = 0;
    rt.autoScrollDwellMs = 0;
    rt.autoScrollTouchHeld = false;
    rt.autoScrollTouchWaiting = false;
    rt.autoScrollExternalDirty = false;
    rt.autoScrollSelfWrite = false;
    rt.autoScrollMushafAdvancing = false;
    setM15DwellProgress(0);
    syncAutoScrollButtons();
  }

  function scheduleAutoScrollRaf() {
    if (!rt.autoScrollRunning || rt.autoScrollTouchHeld) return;
    if (rt.autoScrollRaf) {
      cancelAnimationFrame(rt.autoScrollRaf);
      rt.autoScrollRaf = 0;
    }
    const myGen = ++rt.autoScrollLoopGen;
    rt.autoScrollLastTs = 0;

    function step(ts) {
      if (!rt.autoScrollRunning || myGen !== rt.autoScrollLoopGen) {
        rt.autoScrollRaf = 0;
        return;
      }
      if (rt.currentView !== 'quran-reader' && rt.currentView !== 'quran-mushaf') {
        stopAutoScroll();
        return;
      }
      if (rt.playingVk) {
        stopAutoScroll();
        return;
      }
      const btnConnected = document.getElementById('ae-rd-autoscroll') || document.getElementById('ae-m15-autoscroll');
      if (!btnConnected) {
        if (rt.autoScrollMushafAdvancing) {
          if (rt.autoScrollAdvanceSince && (Date.now() - rt.autoScrollAdvanceSince) > 6000) {
            rt.autoScrollMushafAdvancing = false;
            stopAutoScroll();
            return;
          }
          rt.autoScrollLastTs = 0;
          rt.autoScrollRaf = requestAnimationFrame(step);
          return;
        }
        stopAutoScroll();
        return;
      }
      if (document.hidden) {
        rt.autoScrollRaf = 0;
        rt.autoScrollLastTs = 0;
        rt.autoScrollCurVel = 0;
        return;
      }
      if (rt.autoScrollTouchHeld || isOverlayBlockingScroll()) {
        rt.autoScrollLastTs = 0;
        rt.autoScrollCurVel = 0;
        rt.autoScrollRaf = requestAnimationFrame(step);
        return;
      }
      if (!rt.autoScrollLastTs) {
        rt.autoScrollLastTs = ts;
        rt.autoScrollRaf = requestAnimationFrame(step);
        return;
      }
      const rawDelta = ts - rt.autoScrollLastTs;
      if (rawDelta <= 0) {
        rt.autoScrollRaf = requestAnimationFrame(step);
        return;
      }
      rt.autoScrollLastTs = ts;
      if (rawDelta > 150) {
        rt.autoScrollCurVel *= 0.5;
        rt.autoScrollRaf = requestAnimationFrame(step);
        return;
      }
      const dt = Math.min(rawDelta, 50);
      const targetVel = getAutoScrollSpeedValue() * AUTOSCROLL_BASE_PX_PER_SEC;

      if (rt.currentView === 'quran-mushaf') {
        const dwellMs = Math.max(5000, Math.round((680 / Math.max(12, targetVel)) * 1000));
        rt.autoScrollDwellMs += dt;
        const progress = Math.min(1, rt.autoScrollDwellMs / dwellMs);
        setM15DwellProgress(progress);
        if (rt.autoScrollDwellMs >= dwellMs) {
          rt.autoScrollDwellMs = 0;
          setM15DwellProgress(0);
          const curPage = getQState().lastPage || 1;
          if (curPage < 610) {
            rt.autoScrollMushafAdvancing = true;
            rt.autoScrollAdvanceSince = Date.now();
            rt.autoScrollLoopGen++;
            rt.autoScrollRaf = 0;
            getAE().navigate('quran-mushaf', { page: curPage + 1 }, { replace: true });
            return;
          }
          stopAutoScroll();
          toast(L('Reached Page 610 ✓', 'صفحہ ۶۱۰ مکمل ہو گیا ✓'));
          return;
        }
        rt.autoScrollRaf = requestAnimationFrame(step);
        return;
      }

      // Continuous 60/120fps Reader Scroll: Exact Analytical Exponential Integration (TAU_MS = 120)
      const scroller = document.scrollingElement || document.documentElement;
      const maxY = Math.max(0, (scroller.scrollHeight || document.body.scrollHeight || 0) - global.innerHeight);

      if (rt.autoScrollExternalDirty) {
        rt.autoScrollExternalDirty = false;
        const actualTop = scroller.scrollTop || global.scrollY || 0;
        if (Math.abs(actualTop - rt.autoScrollLastTargetY) > Math.max(4.5, rt.autoScrollStepPx * 3)) {
          rt.autoScrollVirtualY = actualTop;
          rt.autoScrollLastTargetY = actualTop;
        }
      }

      // Seamlessly auto-load remaining Ayahs on long Surahs before reaching end
      if (typeof rt.autoScrollLoadMore === 'function' && maxY - rt.autoScrollVirtualY < 640) {
        rt.autoScrollLoadMore();
      }

      const v0 = rt.autoScrollCurVel;
      const TAU_MS = 120;
      const decay = Math.exp(-dt / TAU_MS);
      const dispPx = (targetVel * dt + (v0 - targetVel) * TAU_MS * (1 - decay)) / 1000;
      rt.autoScrollCurVel = targetVel + (v0 - targetVel) * decay;
      rt.autoScrollVirtualY = Math.max(0, rt.autoScrollVirtualY + dispPx);

      const liveMaxY = Math.max(0, (scroller.scrollHeight || document.body.scrollHeight || 0) - global.innerHeight);
      if (rt.autoScrollVirtualY >= liveMaxY - 1.5) {
        if (typeof rt.autoScrollLoadMore === 'function' && rt.autoScrollLoadMore()) {
          rt.autoScrollRaf = requestAnimationFrame(step);
          return;
        }
        rt.autoScrollSelfWrite = true;
        scroller.scrollTop = liveMaxY;
        rt.autoScrollVirtualY = liveMaxY;
        rt.autoScrollLastTargetY = liveMaxY;
        stopAutoScroll();
        toast(L('Reached end of reading ✓', 'تلاوت مکمل ہو گئی ✓'));
        return;
      }

      const stepPx = rt.autoScrollStepPx || 1;
      const qY = Math.round(rt.autoScrollVirtualY / stepPx) * stepPx;
      if (Math.abs(qY - rt.autoScrollLastTargetY) >= stepPx * 0.5) {
        rt.autoScrollSelfWrite = true;
        scroller.scrollTop = qY;
        rt.autoScrollLastTargetY = qY;
      }

      rt.autoScrollRaf = requestAnimationFrame(step);
    }

    rt.autoScrollRaf = requestAnimationFrame(step);
  }

  function startAutoScroll() {
    if (rt.playingVk) {
      toast(L('Pause audio to use Scroll', 'اسکرول کے لیے تلاوت روکیں'));
      return stopAutoScroll;
    }
    const scroller = document.scrollingElement || document.documentElement;
    const startY = scroller ? (scroller.scrollTop || global.scrollY || 0) : (global.scrollY || 0);
    rt.autoScrollStepPx = computeAutoScrollStepPx();
    rt.autoScrollVirtualY = startY;
    rt.autoScrollLastTargetY = startY;
    rt.autoScrollCurVel = 0;
    rt.autoScrollDwellMs = 0;
    rt.autoScrollExternalDirty = false;
    rt.autoScrollSelfWrite = false;
    rt.autoScrollTouchHeld = false;
    rt.autoScrollTouchWaiting = false;

    if (typeof rt.autoScrollCleanup !== 'function') {
      rt.autoScrollPrevBehavior = document.documentElement.style.scrollBehavior || '';
      document.documentElement.style.scrollBehavior = 'auto';

      const IGNORE_SEL = '#ae-reader-dock, #ae-m15-dock, #ae-as-speed-popover, #ae-rd-autoscroll, #ae-m15-autoscroll, #ae-rd-as-speed, #ae-m15-as-speed';
      const finishTouchResume = function () {
        if (rt.autoScrollResumeTimer) {
          clearTimeout(rt.autoScrollResumeTimer);
          rt.autoScrollResumeTimer = null;
        }
        rt.autoScrollTouchWaiting = false;
        if (!rt.autoScrollRunning) return;
        const sc = document.scrollingElement || document.documentElement;
        const nowY = sc ? (sc.scrollTop || global.scrollY || 0) : (global.scrollY || 0);
        rt.autoScrollVirtualY = nowY;
        rt.autoScrollLastTargetY = nowY;
        rt.autoScrollCurVel = 0;
        rt.autoScrollTouchHeld = false;
        scheduleAutoScrollRaf();
      };
      const scheduleTouchResume = function (delayMs) {
        if (!rt.autoScrollRunning || !rt.autoScrollTouchHeld) return;
        rt.autoScrollTouchWaiting = true;
        if (rt.autoScrollResumeTimer) clearTimeout(rt.autoScrollResumeTimer);
        rt.autoScrollResumeTimer = setTimeout(finishTouchResume, delayMs || 320);
      };
      const onTouchPause = function (ev) {
        if (!rt.autoScrollRunning) return;
        if (ev && ev.target && ev.target.closest && ev.target.closest(IGNORE_SEL)) return;
        rt.autoScrollTouchHeld = true;
        rt.autoScrollTouchWaiting = false;
        rt.autoScrollLoopGen++;
        if (rt.autoScrollRaf) {
          cancelAnimationFrame(rt.autoScrollRaf);
          rt.autoScrollRaf = 0;
        }
        rt.autoScrollCurVel = 0;
        rt.autoScrollDwellMs = 0;
        setM15DwellProgress(0);
        if (rt.autoScrollResumeTimer) {
          clearTimeout(rt.autoScrollResumeTimer);
          rt.autoScrollResumeTimer = null;
        }
      };
      const onTouchRelease = function (ev) {
        if (!rt.autoScrollRunning || !rt.autoScrollTouchHeld) return;
        if (ev && ev.target && ev.target.closest && ev.target.closest(IGNORE_SEL)) return;
        scheduleTouchResume(320);
      };
      const onScrollEvt = function () {
        if (!rt.autoScrollRunning) return;
        if (rt.autoScrollSelfWrite) {
          rt.autoScrollSelfWrite = false;
          return;
        }
        rt.autoScrollExternalDirty = true;
        if (rt.autoScrollTouchWaiting) scheduleTouchResume(320);
      };
      const onScrollEndEvt = function () {
        if (rt.autoScrollRunning && rt.autoScrollTouchWaiting) finishTouchResume();
      };
      const onWheelEvt = function (ev) {
        if (!rt.autoScrollRunning) return;
        if (ev && (ev.ctrlKey || ev.metaKey)) return;
        if (ev && ev.target && ev.target.closest && ev.target.closest('#ae-as-speed-popover')) return;
        stopAutoScroll();
      };
      const onVisChange = function () {
        if (!rt.autoScrollRunning) return;
        if (document.hidden) {
          rt.autoScrollLoopGen++;
          if (rt.autoScrollRaf) {
            cancelAnimationFrame(rt.autoScrollRaf);
            rt.autoScrollRaf = 0;
          }
          if (rt.autoScrollResumeTimer) {
            clearTimeout(rt.autoScrollResumeTimer);
            rt.autoScrollResumeTimer = null;
          }
          rt.autoScrollTouchWaiting = false;
          rt.autoScrollLastTs = 0;
          rt.autoScrollCurVel = 0;
        } else if (!rt.playingVk && !rt.autoScrollTouchHeld && !isOverlayBlockingScroll() && (rt.currentView === 'quran-reader' || rt.currentView === 'quran-mushaf')) {
          scheduleAutoScrollRaf();
        }
      };

      global.addEventListener('touchstart', onTouchPause, { passive: true });
      global.addEventListener('touchend', onTouchRelease, { passive: true });
      global.addEventListener('touchcancel', onTouchRelease, { passive: true });
      global.addEventListener('pointerdown', onTouchPause, { passive: true });
      global.addEventListener('pointerup', onTouchRelease, { passive: true });
      global.addEventListener('pointercancel', onTouchRelease, { passive: true });
      global.addEventListener('scroll', onScrollEvt, { passive: true });
      global.addEventListener('wheel', onWheelEvt, { passive: true });
      if ('onscrollend' in global) global.addEventListener('scrollend', onScrollEndEvt, { passive: true });
      document.addEventListener('visibilitychange', onVisChange);

      rt.autoScrollCleanup = function () {
        global.removeEventListener('touchstart', onTouchPause);
        global.removeEventListener('touchend', onTouchRelease);
        global.removeEventListener('touchcancel', onTouchRelease);
        global.removeEventListener('pointerdown', onTouchPause);
        global.removeEventListener('pointerup', onTouchRelease);
        global.removeEventListener('pointercancel', onTouchRelease);
        global.removeEventListener('scroll', onScrollEvt);
        global.removeEventListener('wheel', onWheelEvt);
        if ('onscrollend' in global) global.removeEventListener('scrollend', onScrollEndEvt);
        document.removeEventListener('visibilitychange', onVisChange);
      };
    }

    rt.autoScrollRunning = true;
    syncAutoScrollButtons();
    if (!document.hidden) scheduleAutoScrollRaf();
    return stopAutoScroll;
  }

  function toggleAutoScroll() {
    haptic('light');
    if (rt.autoScrollRunning) {
      stopAutoScroll();
      toast(L('Scroll paused', 'اسکرول رک گیا'));
    } else {
      startAutoScroll();
      if (rt.autoScrollRunning) {
        const s = getAutoScrollSpeedValue();
        toast(L('Scroll: ' + formatAutoScrollSpeed(s) + ' · ' + getAutoScrollPaceLabel(s), 'اسکرول: ' + formatAutoScrollSpeed(s) + ' · ' + getAutoScrollPaceLabel(s)));
      }
    }
  }

  /* ------------------------------------------------------------------------
     Smooth 2-Finger Pinch-to-Zoom (Touch + Pointer + Ctrl+Wheel)
     ------------------------------------------------------------------------ */
  function detachPinchZoom() {
    if (typeof rt.pinchCleanup === 'function') {
      try { rt.pinchCleanup(); } catch (_) {}
      rt.pinchCleanup = null;
    }
    rt.pinchActive = false;
  }

  function attachPinchZoom(el, opts) {
    detachPinchZoom();
    if (!el || !opts) return detachPinchZoom;

    let touchPinching = false;
    let startDist = 0;
    let startVal = null;
    let didChange = false;
    let pinchGuardTimer = null;
    let wheelTimer = null;
    let rafId = 0;
    let pendingRatio = 0;
    const activePtrs = new Map();
    let ptrPinching = false;

    function dist(a, b) {
      const dx = a.clientX - b.clientX;
      const dy = a.clientY - b.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }

    function scheduleScale(ratio) {
      pendingRatio = ratio;
      if (rafId) return;
      rafId = requestAnimationFrame(function () {
        rafId = 0;
        if (!touchPinching && !ptrPinching) return;
        if (opts.onScale && opts.onScale(pendingRatio, startVal)) {
          didChange = true;
        }
      });
    }

    function finishPinch() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      const changed = didChange;
      touchPinching = false;
      ptrPinching = false;
      startDist = 0;
      didChange = false;
      if (opts.onEnd) opts.onEnd(changed);
      if (pinchGuardTimer) clearTimeout(pinchGuardTimer);
      pinchGuardTimer = setTimeout(function () {
        rt.pinchActive = false;
        pinchGuardTimer = null;
      }, 180);
    }

    function onTouchStart(ev) {
      if (ev.touches && ev.touches.length === 2) {
        const d = dist(ev.touches[0], ev.touches[1]);
        if (d < 10) return;
        touchPinching = true;
        ptrPinching = false;
        rt.pinchActive = true;
        startDist = d;
        didChange = false;
        startVal = opts.onStart ? opts.onStart() : null;
      }
    }

    function onTouchMove(ev) {
      if (!touchPinching || !ev.touches || ev.touches.length !== 2) return;
      ev.preventDefault();
      const d = dist(ev.touches[0], ev.touches[1]);
      if (startDist > 0 && d > 0) {
        scheduleScale(d / startDist);
      }
    }

    function onTouchEnd(ev) {
      if (!touchPinching) return;
      if (!ev.touches || ev.touches.length < 2) {
        finishPinch();
      }
    }

    function onPointerDown(ev) {
      if (ev.pointerType !== 'touch' || touchPinching) return;
      activePtrs.set(ev.pointerId, { clientX: ev.clientX, clientY: ev.clientY });
      if (activePtrs.size === 2 && !ptrPinching) {
        const pts = Array.from(activePtrs.values());
        const d = dist(pts[0], pts[1]);
        if (d < 10) return;
        ptrPinching = true;
        rt.pinchActive = true;
        startDist = d;
        didChange = false;
        startVal = opts.onStart ? opts.onStart() : null;
      }
    }

    function onPointerMove(ev) {
      if (!activePtrs.has(ev.pointerId)) return;
      activePtrs.set(ev.pointerId, { clientX: ev.clientX, clientY: ev.clientY });
      if (ptrPinching && !touchPinching && activePtrs.size === 2) {
        const pts = Array.from(activePtrs.values());
        const d = dist(pts[0], pts[1]);
        if (startDist > 0 && d > 0) scheduleScale(d / startDist);
      }
    }

    function onPointerUp(ev) {
      activePtrs.delete(ev.pointerId);
      if (ptrPinching && activePtrs.size < 2) {
        finishPinch();
      }
    }

    function onWheel(ev) {
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      const sign = ev.deltaY < 0 ? 1 : -1;
      if (opts.onWheelStep) opts.onWheelStep(sign);
      if (wheelTimer) clearTimeout(wheelTimer);
      wheelTimer = setTimeout(function () {
        wheelTimer = null;
        if (opts.onEnd) opts.onEnd(true);
      }, 320);
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    el.addEventListener('pointerdown', onPointerDown, { passive: true });
    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerup', onPointerUp, { passive: true });
    el.addEventListener('pointercancel', onPointerUp, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });

    rt.pinchCleanup = function () {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (pinchGuardTimer) { clearTimeout(pinchGuardTimer); pinchGuardTimer = null; }
      if (wheelTimer) { clearTimeout(wheelTimer); wheelTimer = null; }
      activePtrs.clear();
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('wheel', onWheel);
    };
    return detachPinchZoom;
  }

  /* Real Studio Qari MP3 Engine for Noorani Qaidah (Local -> Online CDN -> Speech Fallback) */
  let qaidaAudioCtx = null;

  function normalizeQaidaKey(s) {
    return String(s || '')
      .replace(/[۔○،۞❖•|←]/g, ' ')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0610-\u061A\u0640]/g, '')
      .replace(/[یى]/g, 'ي')
      .replace(/ک/g, 'ك')
      .replace(/[ہھ]/g, 'ه')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanQaidaExactKey(s) {
    return String(s || '')
      .replace(/[۔○،۞❖•|←]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeQaidaOrthographic(s) {
    return cleanQaidaExactKey(s)
      .replace(/[یى]/g, 'ي')
      .replace(/ک/g, 'ك')
      .replace(/[ہھ]/g, 'ه')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function resolveQaidaAudioHash(arabicText) {
    const map = global.QAIDA_AUDIO_MAP;
    if (!map || !arabicText) return null;
    const raw = String(arabicText).trim();
    if (map[raw]) return map[raw];
    const clean = cleanQaidaExactKey(raw);
    if (clean && map[clean]) return map[clean];
    if (!rt.qaidaAudioTier1Map) {
      rt.qaidaAudioTier1Map = Object.create(null);
      rt.qaidaAudioNormMap = Object.create(null);
      const keys = Object.keys(map);
      for (let i = 0; i < keys.length; i++) {
        const t1 = normalizeQaidaOrthographic(keys[i]);
        if (t1 && !rt.qaidaAudioTier1Map[t1]) rt.qaidaAudioTier1Map[t1] = map[keys[i]];
        const nk = normalizeQaidaKey(keys[i]);
        if (nk && !rt.qaidaAudioNormMap[nk]) rt.qaidaAudioNormMap[nk] = map[keys[i]];
      }
    }
    const ortho = normalizeQaidaOrthographic(raw);
    if (ortho && rt.qaidaAudioTier1Map[ortho]) return rt.qaidaAudioTier1Map[ortho];
    const norm = normalizeQaidaKey(raw);
    if (norm && norm.length >= 2 && rt.qaidaAudioNormMap[norm]) return rt.qaidaAudioNormMap[norm];
    return null;
  }

  function setQaidaSpeakingTile(cellIdx) {
    rt.qaidaSpeakingCell = typeof cellIdx === 'number' ? cellIdx : -1;
    document.querySelectorAll('.ae-qaida-cell').forEach(function (el) {
      const idx = parseInt(el.getAttribute('data-qcell'), 10);
      el.classList.toggle('is-speaking', idx === rt.qaidaSpeakingCell);
    });
  }

  function stopQaidaAudio() {
    rt.qaidaAudioToken++;
    if (rt.qaidaAudioEl) {
      try {
        rt.qaidaAudioEl.onended = null;
        rt.qaidaAudioEl.onerror = null;
        rt.qaidaAudioEl.pause();
        rt.qaidaAudioEl.currentTime = 0;
      } catch (_) {}
    }
    try {
      if (global.speechSynthesis && typeof global.speechSynthesis.cancel === 'function') {
        global.speechSynthesis.cancel();
      }
    } catch (_) {}
    setQaidaSpeakingTile(-1);
  }

  function playQaidaSpeechFallback(textToSpeak, speed, onDone) {
    let spoke = false;
    try {
      if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance === 'function' && textToSpeak) {
        global.speechSynthesis.cancel();
        const u = new global.SpeechSynthesisUtterance(stripPUA(textToSpeak));
        u.lang = 'ar-SA';
        u.rate = speed || 0.85;
        u.onend = function () { if (typeof onDone === 'function') onDone(); };
        u.onerror = function () { if (typeof onDone === 'function') onDone(); };
        global.speechSynthesis.speak(u);
        spoke = true;
      }
    } catch (_) {}
    if (!spoke) {
      try {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (AC) {
          if (!qaidaAudioCtx) qaidaAudioCtx = new AC();
          if (qaidaAudioCtx.state === 'suspended') qaidaAudioCtx.resume();
          const osc = qaidaAudioCtx.createOscillator();
          const gain = qaidaAudioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(528, qaidaAudioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(660, qaidaAudioCtx.currentTime + 0.08);
          gain.gain.setValueAtTime(0.05, qaidaAudioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, qaidaAudioCtx.currentTime + 0.14);
          osc.connect(gain);
          gain.connect(qaidaAudioCtx.destination);
          osc.start();
          osc.stop(qaidaAudioCtx.currentTime + 0.15);
        }
      } catch (_) {}
      setTimeout(function () { if (typeof onDone === 'function') onDone(); }, 180);
    }
  }

  function playQaidaFeedback(textToSpeak, speed, cellIdx, onFinished) {
    stopQuranAudio(false);
    stopWordAudio();
    const AEStop = getAE();
    if (AEStop && typeof AEStop.stopAudio === 'function') { try { AEStop.stopAudio(); } catch (_) {} }
    stopQaidaAudio();
    const myTok = ++rt.qaidaAudioToken;
    const rate = (speed && isFinite(speed) && speed > 0) ? speed : 1;
    const activeCell = typeof cellIdx === 'number' ? cellIdx : -1;
    if (activeCell >= 0) setQaidaSpeakingTile(activeCell);

    const hash = resolveQaidaAudioHash(textToSpeak);
    let finished = false;
    const finish = function () {
      if (finished || myTok !== rt.qaidaAudioToken) return;
      finished = true;
      if (rt.qaidaSpeakingCell === activeCell) setQaidaSpeakingTile(-1);
      if (typeof onFinished === 'function') onFinished();
    };

    if (!hash) {
      playQaidaSpeechFallback(textToSpeak, rate, finish);
      return;
    }

    if (!rt.qaidaAudioEl) {
      rt.qaidaAudioEl = new Audio();
      rt.qaidaAudioEl.preload = 'none';
    }
    const audio = rt.qaidaAudioEl;
    const isApkOrigin = typeof location !== 'undefined' && location.hostname === 'appassets.androidplatform.net';
    let triedCdn = !isApkOrigin;
    let fallbackFired = false;
    const localSrc = 'audio/qaida/' + hash + '.mp3';
    const cdnSrc = QAIDA_CDN_AUDIO_BASE + hash + '.mp3';

    function handleFailure() {
      if (myTok !== rt.qaidaAudioToken || finished) return;
      if (!triedCdn) {
        triedCdn = true;
        audio.src = cdnSrc;
        audio.playbackRate = rate;
        audio.play().catch(function (err) {
          if (err && err.name === 'AbortError') return;
          handleFailure();
        });
        return;
      }
      if (fallbackFired) return;
      fallbackFired = true;
      audio.onended = null;
      audio.onerror = null;
      playQaidaSpeechFallback(textToSpeak, rate, finish);
    }

    audio.onended = finish;
    audio.onerror = handleFailure;
    audio.src = localSrc;
    audio.playbackRate = rate;
    audio.play().catch(function (err) {
      if (err && err.name === 'AbortError') return;
      handleFailure();
    });
  }

  function ensureQaidaDatasets() {
    const jobs = [];
    if (!global.QAIDA_PAGES) {
      jobs.push(loadScriptOnce('data/qaida_pages.js').then(function () {
        if (global.QAIDA_CURRICULUM && typeof global.QAIDA_CURRICULUM.hydrateFromPages === 'function' && global.QAIDA_PAGES) {
          global.QAIDA_CURRICULUM.hydrateFromPages(global.QAIDA_PAGES);
        }
      }).catch(function () {}));
    } else if (global.QAIDA_CURRICULUM && typeof global.QAIDA_CURRICULUM.hydrateFromPages === 'function') {
      const t1 = global.QAIDA_CURRICULUM.takhtis && global.QAIDA_CURRICULUM.takhtis[0];
      if (t1 && (!Array.isArray(t1.blocks) || !t1.blocks.length)) {
        global.QAIDA_CURRICULUM.hydrateFromPages(global.QAIDA_PAGES);
      }
    }
    if (!global.QAIDA_AUDIO_MAP) {
      jobs.push(loadScriptOnce('data/qaida_audio_map.js').then(function () {
        rt.qaidaAudioNormMap = null;
      }).catch(function () {}));
    }
    return Promise.all(jobs);
  }

  /* Offline High-Resolution Calligraphy Share Card Generator (1080x1350 PNG) */
  function wrapCanvasLines(ctx, text, maxWidth) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? (cur + ' ' + words[i]) : words[i];
      if (ctx.measureText(test).width <= maxWidth || !cur) {
        cur = test;
      } else {
        lines.push(cur);
        cur = words[i];
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  async function shareAyahCalligraphyCard(sId, ayahNum, verseObj) {
    if (!verseObj) return;
    const sm = getSurahMeta(sId);
    const vk = sId + ':' + ayahNum;
    const theme = document.documentElement.getAttribute('data-theme') || 'golden-glint';
    const isDark = theme === 'dark-luxury';

    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (_) {}
    }

    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      toast(L('Unable to create image card', 'کارڈ تیار نہیں ہو سکا'));
      return;
    }

    // Background gradient (Obsidian Luxury or Warm Ivory Parchment)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    if (isDark) {
      bgGrad.addColorStop(0, '#101417');
      bgGrad.addColorStop(0.5, '#151c20');
      bgGrad.addColorStop(1, '#0d1114');
    } else {
      bgGrad.addColorStop(0, '#fcf7ec');
      bgGrad.addColorStop(0.5, '#f8eed9');
      bgGrad.addColorStop(1, '#f3e5c7');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial golden sanctuary glow
    const rad = ctx.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H * 0.42, 580);
    rad.addColorStop(0, isDark ? 'rgba(219,176,94,0.12)' : 'rgba(182,137,52,0.14)');
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    const gold = isDark ? '#e2be71' : '#b2842e';
    const emerald = isDark ? '#e2be71' : '#0f5c43';
    const textMain = isDark ? '#f5efe2' : '#1b2421';
    const textMuted = isDark ? '#b7b0a1' : '#57605c';

    // Double Illuminated Gold Manuscript Border
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(46, 46, W - 92, H - 92);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(62, 62, W - 124, H - 124);

    // Geometric 8-point corner rosettes
    const corners = [[62, 62], [W - 62, 62], [62, H - 62], [W - 62, H - 62]];
    corners.forEach(function (pt) {
      ctx.save();
      ctx.translate(pt[0], pt[1]);
      ctx.fillStyle = isDark ? '#151c20' : '#f8eed9';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.restore();
    });

    // Header
    ctx.textAlign = 'center';
    ctx.fillStyle = gold;
    ctx.font = '700 24px sans-serif';
    ctx.fillText('AL-EHSAN · HOLY QUR\'AN', W / 2, 134);

    ctx.fillStyle = emerald;
    ctx.font = '400 44px "AlQuran Neo v5x1", serif';
    ctx.direction = 'rtl';
    ctx.fillText('سُوْرَةُ ' + (sm.name_ar || ''), W / 2, 200);
    ctx.direction = 'ltr';

    // Decorative gold divider
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 140, 230);
    ctx.lineTo(W / 2 + 140, 230);
    ctx.stroke();

    // Arabic Ayah
    const arText = stripPUA(verseObj.arabic || '') + ' ۝' + toArNum(ayahNum);
    const arSize = arText.length > 180 ? 44 : (arText.length > 90 ? 54 : 64);
    ctx.font = '400 ' + arSize + 'px "AlQuran Neo v5x1", serif';
    ctx.fillStyle = textMain;
    ctx.direction = 'rtl';
    const arLines = wrapCanvasLines(ctx, arText, W - 190).slice(0, 8);
    const arLineH = Math.round(arSize * 1.95);
    let y = 325;
    for (let i = 0; i < arLines.length; i++) {
      ctx.fillText(arLines[i], W / 2, y);
      y += arLineH;
    }

    y += 18;
    ctx.direction = 'ltr';
    const q = getQState();
    const showEn = (q.translation === 'en' || q.translation === 'both' || q.translation === 'ar') && verseObj.trans_en;
    const showUr = (q.translation === 'ur' || q.translation === 'both') && verseObj.trans_ur;

    if (showEn && y < H - 230) {
      ctx.font = '500 28px Georgia, serif';
      ctx.fillStyle = textMuted;
      const enLines = wrapCanvasLines(ctx, '"' + cleanText(verseObj.trans_en) + '"', W - 200).slice(0, 5);
      for (let i = 0; i < enLines.length && y < H - 210; i++) {
        ctx.fillText(enLines[i], W / 2, y);
        y += 42;
      }
      y += 16;
    }

    if (showUr && y < H - 170) {
      ctx.direction = 'rtl';
      ctx.font = '400 36px "Jameel Noori Nastaleeq", serif';
      ctx.fillStyle = textMain;
      const urLines = wrapCanvasLines(ctx, verseObj.trans_ur, W - 200).slice(0, 4);
      for (let i = 0; i < urLines.length && y < H - 150; i++) {
        ctx.fillText(urLines[i], W / 2, y);
        y += 72;
      }
      ctx.direction = 'ltr';
    }

    // Footer reference
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 120, H - 146);
    ctx.lineTo(W / 2 + 120, H - 146);
    ctx.stroke();

    ctx.fillStyle = gold;
    ctx.font = '700 26px sans-serif';
    ctx.fillText(sm.name_en + ' · Ayah ' + vk, W / 2, H - 102);

    const dataUrl = canvas.toDataURL('image/png');
    const fileName = 'al-ehsan-' + sId + '-' + ayahNum + '.png';

    const sheetHtml =
      '<div style="text-align:center;margin-bottom:12px;">' +
        '<img src="' + dataUrl + '" alt="' + esc(sm.name_en + ' ' + vk) + '" style="width:100%;max-width:340px;border-radius:14px;border:1px solid var(--border-strong);box-shadow:var(--shadow-md);">' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="ae-btn ae-btn-emerald" id="ae-card-share" style="flex:1;"><span class="material-symbols-rounded" aria-hidden="true">share</span><span>' + esc(L('Share', 'شیئر کریں')) + '</span></button>' +
        '<button type="button" class="ae-btn ae-btn-outline" id="ae-card-dl" style="flex:1;"><span class="material-symbols-rounded" aria-hidden="true">download</span><span>' + esc(L('Save Image', 'تصویر محفوظ کریں')) + '</span></button>' +
      '</div>';

    openSheet(L('Share Ayah', 'آیت شیئر کریں') + ' · ' + vk, sheetHtml, function (b) {
      const root = b || document.getElementById('ae-sheet-body');
      if (!root) return;
      function downloadPng() {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast(L('Image saved', 'تصویر محفوظ ہو گئی'));
      }
      root.querySelector('#ae-card-dl').addEventListener('click', downloadPng);
      root.querySelector('#ae-card-share').addEventListener('click', function () {
        if (navigator.share && canvas.toBlob) {
          canvas.toBlob(function (blob) {
            if (!blob) { downloadPng(); return; }
            const file = new File([blob], fileName, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              navigator.share({ files: [file], title: sm.name_en + ' ' + vk }).catch(function () {});
            } else {
              downloadPng();
            }
          }, 'image/png');
        } else {
          downloadPng();
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Module Scoped CSS (.aeq-* prefixed, ZERO global clobber, 100% real tokens)
     Android 10 Safe, 0px Overflow, 3 Themes, RTL + Senior Mode (140%) Ready
     ------------------------------------------------------------------------ */
  function ensureModuleStyles() {
    if (document.getElementById('ae-mod-quran-css')) return;
    const style = document.createElement('style');
    style.id = 'ae-mod-quran-css';
    style.textContent = [
      '.ae-q-wrap{max-width:var(--ae-content-max,860px);margin:0 auto;padding:0 0 28px;padding:0 0 calc(28px + env(safe-area-inset-bottom,0px));box-sizing:border-box;width:100%;overflow-x:hidden;overflow-x:clip;}',
      '.ae-q-wrap.ae-q-read{max-width:var(--ae-read-max,820px);}',
      '.ae-q-wrap *,.ae-m15-shell *{box-sizing:border-box;}',
      '.aeq-callig{font-size:1.75rem;line-height:1.15;color:var(--accent-emerald);}',
      '.aeq-callig-fallback{font-size:1.35rem;color:var(--accent-emerald);}',
      '[data-theme="dark-luxury"] .aeq-callig,[data-theme="dark-luxury"] .aeq-callig-fallback{color:var(--accent);}',

      /* Continue Reading Banner */
      '.aeq-continue{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 16px;border-radius:18px;border:1px solid rgba(229,184,99,0.34);background:var(--hero-grad);color:#fffdf6;text-align:start;cursor:pointer;box-shadow:var(--shadow-md);margin-bottom:14px;min-height:74px;}',
      '.aeq-continue:active{transform:scale(0.99);}',
      '.aeq-cont-kicker{font-size:0.72rem;letter-spacing:0.06em;text-transform:uppercase;color:#f3d796;font-weight:700;margin-bottom:3px;}',
      '.aeq-cont-title{font-size:1.02rem;font-weight:700;line-height:1.35;color:#ffffff;}',
      '.aeq-cont-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:0.8rem;color:rgba(255,253,246,0.9);margin-top:3px;}',
      '.aeq-cont-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,0.16);color:#fffdf6;font-size:0.74rem;font-weight:600;white-space:nowrap;}',
      '.aeq-cont-play{flex:0 0 46px;width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,0.18);border:1px solid rgba(229,184,99,0.4);display:flex;align-items:center;justify-content:center;color:#f5d58c;}',

      /* Section Header, Horizontal Scroll & Chips */
      '.aeq-sec-hdr{display:flex;align-items:center;justify-content:space-between;margin:14px 2px 8px;gap:8px;}',
      '.aeq-sec-title{font-size:0.8rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--accent);}',
      '.aeq-hscroll{display:flex;gap:8px;overflow-x:auto;padding:2px 0 6px;-webkit-overflow-scrolling:touch;scrollbar-width:none;}',
      '.aeq-hscroll::-webkit-scrollbar{display:none;}',
      '.aeq-chip{flex:0 0 auto;min-height:42px;padding:6px 13px;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:0.84rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:background-color 0.14s ease,border-color 0.14s ease,color 0.14s ease;}',
      '.aeq-chip:hover{border-color:var(--accent);}',
      '.aeq-chip.active{background:var(--accent-emerald);color:var(--emerald-text);border-color:var(--accent-emerald);}',
      '[data-theme="dark-luxury"] .aeq-chip.active{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',

      /* Compact Single-Line Segmented Tabs */
      '.aeq-seg{display:flex;align-items:stretch;gap:3px;padding:4px;border-radius:14px;background:var(--surface-alt);border:1px solid var(--border);width:100%;min-width:0;}',
      '.aeq-seg-btn{flex:1 1 0;min-width:0;min-height:44px;padding:6px 4px;border:none;border-radius:10px;background:transparent;color:var(--text-muted);font-size:0.8rem;font-weight:600;cursor:pointer;text-align:center;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:inline-flex;align-items:center;justify-content:center;}',
      '.aeq-seg-btn.ae-ur,html[lang="ur"] .aeq-seg-btn{font-family:"Jameel Noori Nastaleeq",serif;line-height:1.85;min-height:46px;padding:4px 6px;overflow:visible;white-space:normal;}',
      '.aeq-seg-btn.active{background:var(--surface);color:var(--accent);box-shadow:var(--shadow-sm);}',

      /* Search & Module Cards */
      '.aeq-search-wrap{position:relative;margin-bottom:10px;}',
      '.aeq-search{width:100%;min-height:48px;padding:10px 44px 10px 14px;border-radius:14px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);font-size:0.94rem;outline:none;}',
      '.aeq-search:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft);}',
      '.aeq-search-clear{position:absolute;inset-inline-end:4px;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:10px;border:none;background:transparent;color:var(--text-muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;}',
      '.aeq-search-clear:hover{color:var(--accent);background:var(--accent-soft);}',
      '.aeq-card{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:14px 15px;margin-bottom:12px;min-width:0;color:var(--text);box-shadow:var(--shadow-sm);}',
      '.aeq-card-accent{border-color:var(--border-strong);background:var(--accent-soft);}',
      '.aeq-card-emerald{border-color:var(--border-strong);background:var(--emerald-soft);}',
      '.aeq-btn{min-height:46px;padding:8px 14px;border-radius:12px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);font-size:0.88rem;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;}',
      '.aeq-btn.primary{background:var(--accent-emerald);color:var(--emerald-text);border-color:var(--accent-emerald);}',
      '[data-theme="dark-luxury"] .aeq-btn.primary{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',
      '.aeq-btn.gold{background:var(--accent-soft);color:var(--accent);border-color:var(--border-strong);}',
      '.aeq-btn:disabled{opacity:0.42;cursor:not-allowed;}',
      '.aeq-act-btn{width:42px;height:42px;border-radius:10px;border:none;background:transparent;color:var(--text-muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:0 0 auto;}',
      '.aeq-act-btn:hover,.aeq-act-btn.active{color:var(--accent);background:var(--accent-soft);}',
      '.aeq-act-btn.is-bm{color:var(--accent);}',
      '.aeq-act-btn.is-playing{color:var(--emerald-text);background:var(--accent-emerald);}',
      '[data-theme="dark-luxury"] .aeq-act-btn.is-playing{color:var(--accent-text);background:var(--accent);}',
      '.aeq-prog-track{width:100%;height:10px;border-radius:999px;background:var(--surface-alt);overflow:hidden;border:1px solid var(--border);}',
      '.aeq-prog-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,var(--accent-emerald),var(--accent));transition:width 0.25s ease;}',

      /* Surah Index Rows */
      '.aeq-surah-row{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:15px;border:1px solid var(--border);background:var(--surface);color:var(--text);margin-bottom:8px;cursor:pointer;min-height:66px;min-width:0;box-shadow:var(--shadow-sm);content-visibility:auto;contain-intrinsic-size:66px;}',
      '.aeq-surah-row:hover{border-color:var(--accent);}',
      '.aeq-surah-row:active{background:var(--surface-alt);}',
      '.aeq-star-badge{position:relative;flex:0 0 42px;width:42px;height:42px;display:flex;align-items:center;justify-content:center;color:var(--accent);font-weight:700;font-size:0.78rem;}',
      '.aeq-star-badge svg{position:absolute;top:0;right:0;bottom:0;left:0;inset:0;width:100%;height:100%;opacity:0.62;pointer-events:none;}',
      '.aeq-star-badge span{position:relative;z-index:1;}',
      '.aeq-surah-meta{flex:1 1 auto;min-width:0;}',
      '.aeq-surah-name{font-size:0.96rem;font-weight:700;color:var(--text);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.aeq-surah-sub{font-size:0.78rem;color:var(--text-muted);margin-top:2px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.aeq-surah-name.ae-ur,.aeq-surah-sub.ae-ur{font-family:"Jameel Noori Nastaleeq",serif;font-weight:400 !important;line-height:var(--urdu-lh,2.05);overflow:visible;white-space:normal;}',
      '.aeq-surah-right{display:flex;align-items:center;gap:4px;flex:0 0 auto;}',
      '.aeq-fav-btn{width:44px;height:44px;border-radius:12px;border:none;background:transparent;color:var(--text-muted);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color 0.14s ease,color 0.14s ease;}',
      '.aeq-fav-btn.is-fav{color:#c98a18;background:var(--accent-soft);}',
      '[data-theme="dark-luxury"] .aeq-fav-btn.is-fav{color:#f5cd68;background:rgba(245,205,104,0.14);}',

      /* 15-Line IndoPak Mushaf (100% Edge-to-Edge Full-Screen, Zero-Scroll, Strictly 1 Line per Row) */
      '.ae-m15-shell{width:100%;height:100%;max-width:var(--ae-mushaf-max,740px);margin:0 auto;padding:0;display:flex;flex-direction:column;gap:0;box-sizing:border-box;overflow:hidden;background:var(--bg);position:relative;}',
      '.ae-m15-topbar{flex:0 0 auto;min-height:40px;height:auto;padding:max(2px,env(safe-area-inset-top,0px)) max(6px,env(safe-area-inset-right,6px)) 2px max(6px,env(safe-area-inset-left,6px));margin:0;display:flex;align-items:center;justify-content:space-between;gap:4px;background:var(--surface);border-bottom:1px solid var(--border);overflow:visible;z-index:5;}',
      '.ae-m15-tb-btn{flex:0 0 auto;width:36px;height:36px;min-width:36px;min-height:36px;padding:0;border:none;border-radius:8px;background:transparent;color:var(--text);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;}',
      '.ae-m15-tb-btn .material-symbols-rounded{font-size:19px;line-height:1;}',
      '.ae-m15-tb-btn:hover,.ae-m15-tb-btn.active{background:var(--accent-soft);color:var(--accent);}',
      '.ae-m15-tb-pill{flex:1 1 auto;min-width:0;min-height:30px;height:auto;padding:2px 8px;border-radius:999px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text);font-size:0.72rem;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;}',
      '.ae-m15-tb-pill.ae-ur{font-family:"Jameel Noori Nastaleeq",serif;font-size:0.86rem;line-height:1.95;min-height:36px;padding:2px 10px;overflow:hidden;text-overflow:ellipsis;}',
      '.ae-m15-tb-pill:hover{border-color:var(--accent);color:var(--accent);}',
      '.ae-m15-tb-actions{display:flex;align-items:center;gap:2px;flex:0 0 auto;}',

      /* Higher-Font Suggestion Banner (Floating Overlay so 15-Line Grid Never Scrolls) */
      '.ae-m15-suggest{position:absolute;top:calc(40px + env(safe-area-inset-top,0px));left:6px;right:6px;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;background:var(--surface);border:1.5px solid var(--border-strong);color:var(--text);box-shadow:var(--shadow-md);flex-wrap:wrap;}',
      '#ae-qs-m15-suggest.ae-m15-suggest{position:static;top:auto;left:auto;right:auto;z-index:auto;box-shadow:none;}',
      '.ae-m15-suggest[hidden]{display:none !important;}',
      '.ae-m15-suggest-txt{flex:1 1 170px;min-width:0;font-size:0.78rem;line-height:1.35;color:var(--text);}',
      '.ae-m15-suggest-txt.ae-ur{line-height:1.85;}',
      '.ae-m15-suggest-acts{display:flex;align-items:center;gap:6px;flex:0 0 auto;}',
      '.ae-m15-suggest-acts .ae-btn,.ae-m15-suggest .ae-btn{white-space:nowrap;flex-shrink:0;}',

      /* Authentic Qudratullah Illuminated Double-Hairline Page Frame + Corner Arabesques */
      '.ae-m15-canvas{flex:1 1 0;min-height:0;width:100%;height:100%;margin:0;padding:1px;background:var(--surface);border:1.5px solid var(--border-strong);border-radius:6px;display:flex;flex-direction:column;cursor:pointer;position:relative;overflow:hidden;}',
      '.ae-m15-inner{flex:1 1 0;min-height:0;width:100%;height:100%;padding:2px 3px;border:1px solid var(--border);border-radius:4px;display:flex;flex-direction:column;position:relative;overflow:hidden;}',
      '.ae-m15-corner{position:absolute;width:14px;height:14px;color:var(--accent);opacity:0.42;pointer-events:none;z-index:2;}',
      '.ae-m15-corner.tl{top:2px;left:2px;}',
      '.ae-m15-corner.tr{top:2px;right:2px;transform:scaleX(-1);}',
      '.ae-m15-corner.bl{bottom:2px;left:2px;transform:scaleY(-1);}',
      '.ae-m15-corner.br{bottom:2px;right:2px;transform:scale(-1,-1);}',
      '.ae-m15-lines{flex:1 1 0;min-height:0;width:100%;height:100%;display:grid;grid-template-rows:repeat(15,minmax(0,1fr));gap:0;padding:0;overflow:hidden;direction:rtl;--m15-fs:22px;}',
      '.ae-m15-line{height:100%;min-height:0;display:flex;align-items:center;justify-content:space-between;flex-wrap:nowrap !important;white-space:nowrap !important;direction:rtl;width:100%;min-width:0;padding:0 1px;gap:1px;border-bottom:1px solid var(--border);overflow:visible;font-family:"AlQuran Neo v5x1",serif !important;font-size:var(--m15-fs,22px);line-height:1.38;color:var(--text);font-weight:var(--arabic-fw,400) !important;-webkit-text-stroke:var(--arabic-stroke,0em) currentColor;paint-order:stroke fill;}',
      '.ae-m15-line:last-child{border-bottom:none;}',
      '.ae-m15-line.ae-m15-centered{justify-content:center;gap:0.32em;}',
      '.ae-m15-tok{display:inline-block;white-space:nowrap !important;flex-shrink:0;line-height:1.36;cursor:pointer;border-radius:4px;padding:0;-webkit-user-select:none;user-select:none;transition:background-color 0.14s ease,color 0.14s ease;}',
      '@media (hover:hover) and (pointer:fine){.ae-m15-tok:hover{background:rgba(182,137,52,0.09);}}',
      '.ae-m15-tok.is-playing,.ae-m15-end.is-playing{background:var(--accent-soft);color:var(--accent);box-shadow:0 0 0 1px var(--border-strong);}',
      '.ae-m15-tok.ae-range-sel,.ae-m15-end.ae-range-sel{background:rgba(12,74,56,0.18);box-shadow:0 0 0 1px rgba(12,74,56,0.44);border-radius:4px;}',
      '[data-theme="golden-glint"] .ae-m15-tok.ae-range-sel,[data-theme="golden-glint"] .ae-m15-end.ae-range-sel{background:rgba(180,122,22,0.20);box-shadow:0 0 0 1px rgba(112,73,4,0.48);}',
      '[data-theme="dark-luxury"] .ae-m15-tok.ae-range-sel,[data-theme="dark-luxury"] .ae-m15-end.ae-range-sel{background:rgba(229,184,99,0.24);box-shadow:0 0 0 1px rgba(229,184,99,0.58);}',
      '[data-theme="classic-light"] .ae-m15-tok.ae-range-sel,[data-theme="classic-light"] .ae-m15-end.ae-range-sel{background:rgba(15,82,73,0.18);box-shadow:0 0 0 1px rgba(15,82,73,0.48);}',
      '.ae-m15-tok.is-playing.ae-range-sel,.ae-m15-end.is-playing.ae-range-sel{background:var(--accent-soft);box-shadow:0 0 0 1.5px var(--accent);}',
      '.ae-m15-tok.is-karaoke,.aeq-nw.is-karaoke,.aeq-nw-end.is-karaoke{background:var(--accent);color:var(--accent-text) !important;border-radius:5px;box-shadow:0 1px 6px rgba(182,137,52,0.38);}',
      '.aeq-wbw-cell.is-karaoke,.aeq-wbw-cell.is-word-playing{border-color:var(--accent);background:var(--accent-soft);box-shadow:0 0 0 2px var(--accent);transform:translateY(-1px);}',
      '.ae-m15-end{position:relative;isolation:isolate;display:inline-block;white-space:nowrap !important;flex-shrink:0;line-height:1.36;color:var(--accent);cursor:pointer;padding:0 1px;border-radius:6px;-webkit-user-select:none;user-select:none;}',
      '.ae-m15-end::before{content:"";position:absolute;left:50%;top:calc(50% + 0.245em);width:1.04em;height:1.04em;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;z-index:-1;background:transparent;}',
      '.ae-m15-end.is-bm{background:var(--accent-soft);}',
      '@keyframes aeM15AyahBeacon{0%{background:rgba(var(--accent-rgb,112,73,4),0.18);box-shadow:0 0 0 0 rgba(var(--accent-rgb,112,73,4),0.65);transform:translate(-50%,-50%) scale(1);}50%{background:rgba(var(--accent-rgb,112,73,4),0.30);box-shadow:0 0 0 6px rgba(var(--accent-rgb,112,73,4),0);transform:translate(-50%,-50%) scale(1.07);}100%{background:rgba(var(--accent-rgb,112,73,4),0.08);box-shadow:0 0 0 0 rgba(var(--accent-rgb,112,73,4),0);transform:translate(-50%,-50%) scale(1);}}',
      '.ae-m15-end.ae-ayah-beacon::before{animation:aeM15AyahBeacon 1.17s ease-in-out 3;}',
      '@keyframes aeM15LandingPulse{0%{background:rgba(var(--accent-rgb,112,73,4),0.34);box-shadow:0 0 0 2px rgba(var(--accent-rgb,112,73,4),0.52);}65%{background:rgba(var(--accent-rgb,112,73,4),0.16);box-shadow:0 0 0 1px rgba(var(--accent-rgb,112,73,4),0.22);}100%{background:transparent;box-shadow:none;}}',
      '.ae-m15-tok.ae-landing-flash,.ae-m15-end.ae-landing-flash{animation:aeM15LandingPulse 2.4s ease-out forwards;}',
      '@keyframes aeAyahBeaconPulse{0%{box-shadow:0 0 0 0 rgba(var(--accent-rgb,112,73,4),0.58),0 0 0 0 rgba(var(--accent-rgb,112,73,4),0.30);transform:scale(1);}45%{box-shadow:0 0 0 7px rgba(var(--accent-rgb,112,73,4),0.15),0 0 0 13px rgba(var(--accent-rgb,112,73,4),0);transform:scale(1.06);}100%{box-shadow:0 0 0 11px rgba(var(--accent-rgb,112,73,4),0),0 0 0 16px rgba(var(--accent-rgb,112,73,4),0);transform:scale(1);}}',
      '.aeq-normal-end.ae-ayah-beacon,.aeq-wbw-end.ae-ayah-beacon,.aeq-ayah-badge.ae-ayah-beacon{animation:aeAyahBeaconPulse 1.17s cubic-bezier(0.22,0.61,0.36,1) 3;border-color:var(--accent) !important;background:rgba(var(--accent-rgb,112,73,4),0.22) !important;}',
      '@keyframes aeCardLandingPulse{0%{box-shadow:0 0 0 2.5px rgba(var(--accent-rgb,112,73,4),0.72),0 0 18px rgba(var(--accent-rgb,112,73,4),0.26);background:rgba(var(--accent-rgb,112,73,4),0.12);}70%{box-shadow:0 0 0 1.5px rgba(var(--accent-rgb,112,73,4),0.28);background:rgba(var(--accent-rgb,112,73,4),0.04);}100%{box-shadow:none;}}',
      '.ae-ayah-card.ae-landing-flash,.aeq-normal-ayah.ae-landing-flash{animation:aeCardLandingPulse 2.4s ease-out forwards;}',
      'html.ae-autoscrolling{scroll-behavior:auto !important;overflow-anchor:none !important;}',
      'html.ae-autoscrolling .ae-ayah-beacon,html.ae-autoscrolling .ae-ayah-beacon::before{animation-play-state:paused !important;}',
      '@media (prefers-reduced-motion:reduce){.ae-m15-end.ae-ayah-beacon::before{animation:none !important;background:rgba(var(--accent-rgb,112,73,4),0.18);box-shadow:0 0 0 1.5px rgba(var(--accent-rgb,112,73,4),0.65);}.aeq-normal-end.ae-ayah-beacon,.aeq-wbw-end.ae-ayah-beacon,.aeq-ayah-badge.ae-ayah-beacon{animation:none !important;box-shadow:0 0 0 2px rgba(var(--accent-rgb,112,73,4),0.68);}}',
      '.ae-m15-saj{display:inline-block;white-space:nowrap !important;flex-shrink:0;font-size:0.60em;padding:0 4px;border-radius:999px;background:var(--accent-soft);color:var(--accent);border:1px solid var(--border);cursor:pointer;line-height:1.15;}',

      /* Illuminated Sarlauh Surah Header Cartouche (Strictly 1 Grid Row) */
      '.ae-m15-hdr{height:100%;min-height:0;position:relative;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 4px;margin:0;border-radius:6px;border:1.2px solid var(--border-strong);background:linear-gradient(90deg,var(--accent-soft) 0%,var(--surface) 22%,var(--surface) 78%,var(--accent-soft) 100%);direction:rtl;width:100%;overflow:visible;box-shadow:inset 0 0 0 1px var(--border);}',
      '.ae-m15-hdr-side{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;}',
      '.ae-m15-hdr-medallion{width:13px;height:13px;color:var(--accent);opacity:0.75;flex:0 0 auto;}',
      '.ae-m15-hdr-ar{font-family:"AlQuran Neo v5x1",serif !important;font-size:clamp(15px,calc(var(--m15-fs,22px) * 0.90),24px);line-height:1.24;color:var(--accent-emerald);font-weight:var(--arabic-fw,400) !important;-webkit-text-stroke:var(--arabic-stroke,0em) currentColor;paint-order:stroke fill;white-space:nowrap;}',
      '[data-theme="dark-luxury"] .ae-m15-hdr-ar{color:var(--accent);}',
      '.ae-m15-hdr-meta{font-size:0.65rem;color:var(--text-muted);white-space:nowrap;font-weight:600;}',
      '.ae-m15-hdr-meta.ae-ur{font-family:"Jameel Noori Nastaleeq",serif;font-size:0.82rem;line-height:1.85;}',
      '.ae-m15-bism{height:100%;min-height:0;display:flex;align-items:center;justify-content:center;text-align:center;font-family:"AlQuran Neo v5x1",serif !important;font-size:clamp(16px,calc(var(--m15-fs,22px) * 0.96),26px);line-height:1.30;color:var(--accent-emerald);font-weight:var(--arabic-fw,400) !important;-webkit-text-stroke:var(--arabic-stroke,0em) currentColor;paint-order:stroke fill;direction:rtl;width:100%;padding:0 4px;margin:0;overflow:visible;border-bottom:1px solid var(--border);}',
      '[data-theme="dark-luxury"] .ae-m15-bism{color:var(--accent);}',

      /* Illuminated Manuscript Opening/Closing Frame (Pages 1, 2, 610) */
      '.ae-m15-orn{height:100%;min-height:0;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:4px;border:1.5px solid var(--border-strong);border-radius:10px;margin:0;background:radial-gradient(ellipse at 50% 42%,rgba(12,74,56,0.11) 0%,var(--accent-soft) 52%,var(--surface) 100%);overflow:hidden;box-shadow:inset 0 0 24px rgba(182,137,52,0.12);}',
      '[data-theme="dark-luxury"] .ae-m15-orn{background:radial-gradient(ellipse at 50% 42%,rgba(229,184,99,0.14) 0%,rgba(12,74,56,0.18) 54%,var(--surface) 100%);}',
      '.ae-m15-orn-inner{position:relative;width:100%;height:100%;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:6px 12px;border:1px solid var(--border-strong);border-radius:7px;overflow:hidden;box-shadow:inset 0 0 0 2px rgba(182,137,52,0.10);}',
      '.ae-m15-orn-filigree{position:absolute;width:18px;height:18px;color:var(--accent);opacity:0.78;pointer-events:none;}',
      '.ae-m15-orn-filigree.tl{top:4px;left:4px;}',
      '.ae-m15-orn-filigree.tr{top:4px;right:4px;transform:scaleX(-1);}',
      '.ae-m15-orn-filigree.bl{bottom:4px;left:4px;transform:scaleY(-1);}',
      '.ae-m15-orn-filigree.br{bottom:4px;right:4px;transform:scale(-1,-1);}',
      '.ae-m15-orn-badge{position:relative;width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;color:var(--accent);font-size:0.78rem;font-weight:800;flex-shrink:0;margin-bottom:1px;}',
      '.ae-m15-orn-badge svg{position:absolute;inset:0;width:100%;height:100%;opacity:0.86;pointer-events:none;}',
      '.ae-m15-orn-badge span{position:relative;z-index:1;}',
      '.ae-m15-orn-rule{display:flex;align-items:center;justify-content:center;gap:8px;width:min(180px,70%);margin:1px 0;}',
      '.ae-m15-orn-rule::before,.ae-m15-orn-rule::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--accent),transparent);opacity:0.55;}',
      '.ae-m15-orn-diamond{width:6px;height:6px;background:var(--accent);transform:rotate(45deg);opacity:0.8;flex-shrink:0;}',
      '.ae-m15-orn-pill{display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:3px 11px;border-radius:999px;background:var(--accent-soft);border:1px solid var(--border-strong);color:var(--text);font-size:0.74rem;font-weight:600;max-width:94%;}',

      /* MyQuran-Parity Edge-to-Edge Docked Reading Footer (Reader) + Ultra-Slim 38px Mushaf Footer Dock */
      '.ae-m15-dock{position:fixed;left:var(--ae-rail-w,0px);right:0;bottom:0;width:auto;max-width:none;transform:none;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px max(10px,env(safe-area-inset-right,10px)) max(8px,env(safe-area-inset-bottom,8px)) max(10px,env(safe-area-inset-left,10px));min-height:56px;border-radius:0;background:var(--surface);border:none;border-top:1px solid var(--border-strong);box-shadow:0 -4px 18px rgba(0,0,0,0.12);z-index:45;overflow:visible;box-sizing:border-box;transition:opacity 0.2s ease,transform 0.2s ease;}',
      '.ae-m15-dock.ae-chrome-hidden{opacity:0;pointer-events:none;transform:translateY(100%);}',
      '.ae-m15-shell .ae-m15-dock{position:relative;left:auto;right:auto;bottom:auto;transform:none;width:100%;max-width:none;flex:0 0 auto;height:auto;min-height:42px;padding:2px 4px;padding:2px max(4px,env(safe-area-inset-right,4px)) max(2px,env(safe-area-inset-bottom,2px)) max(4px,env(safe-area-inset-left,4px));margin:0;border-radius:0;border:none;border-top:1px solid var(--border);box-shadow:none;background:var(--surface);display:flex;align-items:center;justify-content:space-between;gap:2px;overflow:visible;z-index:5;transition:none;}',
      '.ae-m15-shell .ae-m15-dock .aeq-dock-btn{min-width:30px;height:38px;min-height:38px;padding:0 4px;border-radius:8px;font-size:0.70rem;}',
      '@media (max-width:420px){.ae-m15-shell .ae-m15-dock{gap:1px;}.ae-m15-shell .ae-m15-dock .aeq-dock-btn{min-width:26px;padding:0 3px;font-size:0.64rem;}#ae-m15-to-normal,#ae-m15-to-wbw{max-width:52px;overflow:hidden;text-overflow:ellipsis;padding:0 3px;}}',
      '@media (max-width:350px){#ae-m15-to-wbw{display:none;}}',
      '.ae-m15-shell .ae-m15-dock .aeq-dock-btn .material-symbols-rounded{font-size:17px;line-height:1;}',
      '.ae-m15-shell .ae-m15-dock .aeq-dock-btn.primary{min-width:28px;}',
      '.ae-m15-shell .ae-m15-dock .aeq-dock-btn.is-bm{color:var(--accent);background:var(--accent-soft);}',
      '.ae-m15-shell .ae-m15-dock .aeq-dock-btn.is-scrolling{background:var(--accent);color:var(--accent-text);}',
      '.ae-m15-dwell-bar{position:absolute;top:0;left:0;right:0;height:2px;background:var(--accent);transform-origin:left center;transform:scaleX(0);opacity:0;pointer-events:none;transition:opacity 0.16s ease;}',
      '.ae-m15-dwell-bar.active{opacity:0.95;}',
      '.ae-m15-as-speed{display:none;align-items:center;justify-content:center;height:26px;min-height:26px;padding:0 6px;border-radius:999px;border:1px solid rgba(var(--accent-rgb,112,73,4),0.40);background:var(--accent-soft);color:var(--accent);font-size:0.68rem;font-weight:800;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;flex:0 0 auto;}',
      '.ae-m15-as-speed.show{display:inline-flex;}',
      '.ae-m15-as-speed.active{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',
      '#ae-rd-as-speed{font-variant-numeric:tabular-nums;padding:0 7px;}',
      '.ae-as-speed-popover{position:fixed;left:calc(50% + var(--ae-rail-shift,0px));bottom:calc(60px + env(safe-area-inset-bottom,0px));z-index:980;width:min(392px,calc(100vw - var(--ae-rail-w,0px) - 16px));padding:10px 12px 11px;border-radius:18px;background:var(--surface);color:var(--text);border:1.5px solid rgba(var(--accent-rgb,112,73,4),0.38);box-shadow:0 -10px 32px rgba(0,0,0,0.28),0 6px 20px rgba(0,0,0,0.16);transform:translateX(-50%) translateY(12px) scale(0.98);opacity:0;visibility:hidden;pointer-events:none;transition:opacity 0.16s ease,transform 0.2s cubic-bezier(0.22,1,0.36,1),visibility 0.16s ease;box-sizing:border-box;touch-action:manipulation;}',
      '.ae-as-speed-popover.in-m15{left:50%;width:min(392px,calc(100vw - 16px));bottom:calc(42px + env(safe-area-inset-bottom,0px));}',
      '.ae-as-speed-popover.open{transform:translateX(-50%) translateY(0) scale(1);opacity:1;visibility:visible;pointer-events:auto;}',
      '.ae-ass-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;}',
      '.ae-ass-title-wrap{display:inline-flex;align-items:center;gap:6px;min-width:0;}',
      '.ae-ass-ico{font-size:18px;color:var(--accent);}',
      '.ae-ass-title{font-size:0.78rem;font-weight:800;letter-spacing:0.01em;color:var(--text);}',
      '.ae-ass-head-right{display:inline-flex;align-items:center;gap:6px;flex-shrink:0;}',
      '.ae-ass-badge{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:rgba(var(--accent-rgb,112,73,4),0.15);border:1px solid rgba(var(--accent-rgb,112,73,4),0.34);color:var(--accent);font-size:0.73rem;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '.ae-ass-close{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:999px;border:1px solid rgba(var(--accent-rgb,112,73,4),0.24);background:rgba(var(--accent-rgb,112,73,4),0.08);color:var(--text-muted);cursor:pointer;padding:0;}',
      '.ae-ass-close .material-symbols-rounded{font-size:16px;}',
      '.ae-ass-slider-row{display:flex;align-items:center;gap:9px;margin-bottom:9px;}',
      '.ae-ass-step-btn{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;flex-shrink:0;border-radius:12px;border:1px solid rgba(var(--accent-rgb,112,73,4),0.32);background:rgba(var(--accent-rgb,112,73,4),0.11);color:var(--text);cursor:pointer;padding:0;transition:background 0.14s ease,transform 0.1s ease,opacity 0.14s ease;}',
      '.ae-ass-step-btn:active:not(:disabled){transform:scale(0.94);background:rgba(var(--accent-rgb,112,73,4),0.24);}',
      '.ae-ass-step-btn:disabled{opacity:0.36;cursor:not-allowed;}',
      '.ae-ass-step-btn .material-symbols-rounded{font-size:20px;}',
      '.ae-ass-track-wrap{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}',
      '.ae-ass-slider{-webkit-appearance:none;appearance:none;width:100%;height:30px;margin:0;padding:0;background:transparent;cursor:pointer;touch-action:none;--ae-as-pct:44.44%;}',
      '.ae-ass-slider::-webkit-slider-runnable-track{height:7px;border-radius:999px;background:linear-gradient(to right,var(--accent) 0%,var(--accent) var(--ae-as-pct,44.44%),rgba(var(--accent-rgb,112,73,4),0.22) var(--ae-as-pct,44.44%),rgba(var(--accent-rgb,112,73,4),0.22) 100%);}',
      '.ae-ass-slider::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:22px;height:22px;border-radius:50%;background:var(--accent);border:2.5px solid var(--surface);margin-top:-7.5px;box-shadow:0 2px 8px rgba(0,0,0,0.30),0 0 0 1px rgba(var(--accent-rgb,112,73,4),0.45);transition:transform 0.12s ease;}',
      '.ae-ass-slider:active::-webkit-slider-thumb{transform:scale(1.12);}',
      '.ae-ass-slider::-moz-range-track{height:7px;border-radius:999px;background:rgba(var(--accent-rgb,112,73,4),0.22);}',
      '.ae-ass-slider::-moz-range-progress{height:7px;border-radius:999px;background:var(--accent);}',
      '.ae-ass-slider::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:var(--accent);border:2.5px solid var(--surface);box-shadow:0 2px 8px rgba(0,0,0,0.30);}',
      '.ae-ass-ends{display:flex;justify-content:space-between;font-size:0.64rem;font-weight:700;letter-spacing:0.02em;color:var(--text-muted);padding:0 2px;line-height:1;}',
      '.ae-ass-presets{display:flex;align-items:center;gap:4px;}',
      '.ae-ass-preset{flex:1 1 0;min-width:0;min-height:32px;padding:4px 2px;border-radius:999px;border:1px solid rgba(var(--accent-rgb,112,73,4),0.24);background:rgba(var(--accent-rgb,112,73,4),0.08);color:var(--text-muted);font-size:0.71rem;font-weight:800;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;transition:background 0.14s ease,color 0.14s ease,border-color 0.14s ease;}',
      '.ae-ass-preset.active{background:var(--accent);border-color:var(--accent);color:var(--accent-text);box-shadow:0 2px 8px rgba(var(--accent-rgb,112,73,4),0.30);}',
      '.ae-m15-shell.ae-m15-hud-hidden .ae-m15-topbar,.ae-m15-shell.ae-m15-hud-hidden .ae-m15-dock,html.ae-m15-hud-hidden .ae-m15-topbar,html.ae-m15-hud-hidden .ae-m15-shell .ae-m15-dock{display:none !important;}',
      '.aeq-dock-row{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;min-width:0;}',
      '.ae-rf-left,.ae-rf-right{display:flex;align-items:center;gap:6px;flex:0 0 auto;}',
      '.ae-rf-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:44px;min-height:44px;min-width:44px;padding:0 11px;border-radius:12px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);font-size:0.78rem;font-weight:700;cursor:pointer;white-space:nowrap;flex:0 0 auto;transition:background-color 0.15s ease,color 0.15s ease,border-color 0.15s ease;}',
      '.ae-rf-btn .material-symbols-rounded{font-size:20px;line-height:1;}',
      '.ae-rf-btn:hover{border-color:var(--accent);color:var(--accent);}',
      '.ae-rf-btn.primary{background:var(--accent-emerald);color:var(--emerald-text);border-color:var(--accent-emerald);padding:0 12px;}',
      '[data-theme="dark-luxury"] .ae-rf-btn.primary{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',
      '.ae-rf-btn.is-bm{color:var(--accent);background:var(--accent-soft);border-color:var(--accent);}',
      '.ae-rf-btn.is-playing,.ae-rf-btn.active,.ae-rf-btn.is-scrolling{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',
      '.ae-rf-btn-dot{position:absolute;top:6px;right:6px;width:6px;height:6px;border-radius:999px;background:var(--accent-emerald);display:none;}',
      '[data-theme="dark-luxury"] .ae-rf-btn-dot{background:var(--accent);}',
      '.ae-rf-btn.has-active-opt .ae-rf-btn-dot{display:block;}',
      '.ae-rcs-sheet{position:fixed;left:var(--ae-rail-w,0px);right:0;bottom:calc(58px + env(safe-area-inset-bottom,0px));z-index:49;background:var(--surface);border-top:1.5px solid var(--border-strong);box-shadow:0 -10px 28px rgba(0,0,0,0.18);padding:10px 12px 12px;padding:10px max(12px,env(safe-area-inset-right,12px)) 12px max(12px,env(safe-area-inset-left,12px));display:flex;flex-direction:column;gap:9px;box-sizing:border-box;}',
      '.ae-rcs-sheet[hidden]{display:none !important;}',
      '.ae-rcs-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;}',
      '.ae-rcs-status{flex:1 1 auto;min-width:0;font-size:0.78rem;font-weight:700;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.ae-rcs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:6px;width:100%;}',
      '.ae-rcs-chip{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:38px;padding:6px 10px;border-radius:10px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);font-size:0.75rem;font-weight:700;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.ae-rcs-chip .material-symbols-rounded{font-size:17px;flex:0 0 auto;}',
      '.ae-rcs-chip:hover{border-color:var(--accent);color:var(--accent);}',
      '.ae-rcs-chip.is-scrolling,.ae-rcs-chip.active{background:var(--accent-emerald);color:var(--emerald-text);border-color:var(--accent-emerald);}',
      '[data-theme="dark-luxury"] .ae-rcs-chip.is-scrolling,[data-theme="dark-luxury"] .ae-rcs-chip.active{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',
      '.aeq-rd-prog{position:absolute;top:-1px;left:0;right:0;height:3px;border-radius:0;background:transparent;cursor:pointer;overflow:hidden;opacity:0;transition:opacity 0.16s ease;}',
      '.aeq-rd-prog.is-active{opacity:1;background:var(--surface-alt);}',
      '.aeq-rd-prog-fill{height:100%;width:0%;background:linear-gradient(90deg,var(--accent-emerald),var(--accent));transition:width 0.12s linear;}',
      '.aeq-reciter-chip{min-height:34px;max-width:190px;padding:0 10px;border-radius:999px;border:1px solid var(--border-strong);background:var(--accent-soft);color:var(--accent);font-size:0.74rem;font-weight:700;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto;display:inline-flex;align-items:center;gap:4px;}',
      '.aeq-dock-btn{min-width:38px;min-height:40px;padding:0 7px;border-radius:999px;border:none;background:transparent;color:var(--text);display:inline-flex;align-items:center;justify-content:center;gap:3px;font-size:0.76rem;font-weight:700;cursor:pointer;white-space:nowrap;flex:0 0 auto;}',
      '.aeq-dock-btn:hover{background:var(--accent-soft);color:var(--accent);}',
      '.aeq-dock-btn:disabled{opacity:0.35;cursor:not-allowed;}',
      '.aeq-dock-btn.primary{background:var(--accent-emerald);color:var(--emerald-text);min-width:40px;}',
      '[data-theme="dark-luxury"] .aeq-dock-btn.primary{background:var(--accent);color:var(--accent-text);}',
      '.aeq-dock-btn.is-playing{background:var(--accent);color:var(--accent-text);}',
      '.aeq-scroll-btn{min-width:42px;min-height:40px;padding:0 8px;border-radius:999px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text);display:inline-flex;align-items:center;justify-content:center;gap:3px;font-size:0.73rem;font-weight:700;cursor:pointer;white-space:nowrap;flex:0 0 auto;transition:background-color 0.16s ease,color 0.16s ease,border-color 0.16s ease;}',
      '.aeq-scroll-btn.is-scrolling{background:var(--accent-emerald);color:var(--emerald-text);border-color:var(--accent-emerald);}',
      '[data-theme="dark-luxury"] .aeq-scroll-btn.is-scrolling{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',
      '@media (max-width:380px){.ae-m15-dock{padding:6px max(6px,env(safe-area-inset-right,6px)) max(8px,env(safe-area-inset-bottom,8px)) max(6px,env(safe-area-inset-left,6px));gap:4px;}.ae-rf-left,.ae-rf-right{gap:4px;}.ae-rf-btn{height:44px;min-height:44px;min-width:44px;padding:0 9px;font-size:0.74rem;}}',
      '@media (max-width:340px){.ae-rf-btn .ae-rf-as-lbl{display:none;}}',
      '.aeq-dock-pill{display:inline-flex;align-items:center;padding:2px;border-radius:999px;background:var(--surface-alt);border:1px solid var(--border);flex:0 1 auto;min-width:0;}',
      '.aeq-dock-pill button{min-height:36px;padding:0 9px;border-radius:999px;border:none;background:transparent;color:var(--text-muted);font-size:0.74rem;font-weight:700;cursor:pointer;white-space:nowrap;}',
      '.aeq-dock-pill button.active{background:var(--surface);color:var(--accent);box-shadow:var(--shadow-sm);}',

      /* Illuminated Surah Sarlauh Header & Normal Continuous Reading Mode */
      '.aeq-sarlauh{background:var(--surface);border:1.5px solid var(--border-strong);border-radius:16px;padding:3px;margin-bottom:12px;box-shadow:var(--shadow-sm);}',
      '.aeq-sarlauh-inner{border:1px solid var(--border);border-radius:13px;padding:12px 12px 10px;text-align:center;background:linear-gradient(180deg,var(--accent-soft) 0%,var(--surface) 52%);}',
      '.aeq-surah-jump-row{display:flex;align-items:center;justify-content:center;gap:8px;margin:8px 0 10px;}',
      '.aeq-surah-jump{max-width:260px;width:100%;min-height:40px;padding:6px 10px;border-radius:10px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);font-size:0.84rem;font-weight:600;}',
      '.aeq-bism-band{text-align:center;font-family:"AlQuran Neo v5x1",serif !important;font-size:clamp(22px,calc(var(--arabic-fs,32px) * 0.86),42px);line-height:1.95;color:var(--accent);padding:4px 8px 8px;direction:rtl;}',

      '.aeq-normal-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;}',
      '.aeq-normal-canvas{background:var(--surface);border:1.5px solid var(--border-strong);border-radius:16px;padding:4px;margin-bottom:14px;box-shadow:var(--shadow-md);direction:rtl;font-family:"AlQuran Neo v5x1",serif;overflow:hidden;}',
      '.aeq-normal-inner{border:1px solid var(--border);border-radius:12px;padding:14px 12px;background:var(--surface);}',
      '.aeq-normal-flow{font-family:"AlQuran Neo v5x1",serif !important;font-size:var(--arabic-fs,32px);line-height:calc(var(--arabic-fs,32px) * 2.22);direction:rtl;text-align:justify;text-align-last:right;color:var(--text);font-weight:var(--arabic-fw,400) !important;-webkit-text-stroke:var(--arabic-stroke,0em) currentColor;paint-order:stroke fill;word-spacing:0.06em;}',
      '.aeq-normal-ayah{cursor:pointer;border-radius:8px;padding:1px 2px;background:transparent;-webkit-user-select:none;user-select:none;transition:background-color 0.16s ease;}',
      '@media (hover:hover) and (pointer:fine){.aeq-normal-ayah:hover{background:rgba(182,137,52,0.09);}}',
      '.aeq-normal-ayah:active{background:var(--accent-soft);}',
      '.aeq-normal-ayah.is-playing{background:var(--accent-soft);box-shadow:inset 0 -2px 0 var(--accent);}',
      '.aeq-normal-ayah.ae-range-sel{background:rgba(12,74,56,0.17);box-shadow:inset 0 -2px 0 var(--accent-emerald);border-radius:7px;}',
      '[data-theme="golden-glint"] .aeq-normal-ayah.ae-range-sel{background:rgba(180,122,22,0.19);box-shadow:inset 0 -2px 0 var(--accent);}',
      '[data-theme="dark-luxury"] .aeq-normal-ayah.ae-range-sel{background:rgba(229,184,99,0.22);box-shadow:inset 0 -2px 0 var(--accent);}',
      '[data-theme="classic-light"] .aeq-normal-ayah.ae-range-sel{background:rgba(15,82,73,0.16);box-shadow:inset 0 -2px 0 var(--accent);}',
      '.aeq-nw{display:inline-block;white-space:nowrap;border-radius:4px;padding:0 1px;transition:background-color 0.12s ease,color 0.12s ease;}',
      '.aeq-nw-end{display:inline-block;white-space:nowrap;border-radius:4px;padding:0 1px;transition:background-color 0.12s ease,color 0.12s ease;}',
      '.aeq-normal-end{display:inline-flex;align-items:center;justify-content:center;min-width:1.35em;height:1.35em;padding:0 0.24em;margin-inline-start:0.12em;border-radius:999px;border:1.25px solid var(--border-strong);background:var(--accent-soft);color:var(--accent);font-size:0.56em;line-height:1;vertical-align:middle;font-family:"AlQuran Neo v5x1",serif !important;}',
      '.aeq-normal-end.is-bm{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',
      '.aeq-normal-inline-item{padding:10px 0;border-bottom:1px dashed var(--border);}',
      '.aeq-normal-inline-item:last-child{border-bottom:none;}',

      /* Verse & WBW Study Extras */
      '.aeq-ayah-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;flex-wrap:wrap;}',
      '.aeq-ayah-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:var(--emerald-soft);color:var(--accent-emerald);font-size:0.78rem;font-weight:700;}',
      '[data-theme="dark-luxury"] .aeq-ayah-badge{color:var(--accent);}',
      '.aeq-ayah-acts{display:flex;align-items:center;gap:2px;flex-wrap:wrap;}',
      '.ae-ayah-card.is-playing{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-soft);}',
      '.ae-ayah-card.ae-range-sel{border-color:var(--accent-emerald);background:rgba(12,74,56,0.07);box-shadow:0 0 0 2px rgba(12,74,56,0.24);}',
      '[data-theme="golden-glint"] .ae-ayah-card.ae-range-sel{border-color:var(--accent);background:rgba(180,122,22,0.08);box-shadow:0 0 0 2px rgba(112,73,4,0.22);}',
      '[data-theme="dark-luxury"] .ae-ayah-card.ae-range-sel{border-color:var(--accent);background:rgba(229,184,99,0.10);box-shadow:0 0 0 2px rgba(229,184,99,0.28);}',
      '[data-theme="classic-light"] .ae-ayah-card.ae-range-sel{border-color:var(--accent);background:rgba(15,82,73,0.07);box-shadow:0 0 0 2px rgba(15,82,73,0.22);}',

      /* Floating Multi-Ayah Range Selection Action Bar (Zero-Scroll Overlay) */
      '.ae-range-bar{position:fixed;left:calc(50% + var(--ae-rail-shift,0px));transform:translateX(-50%);bottom:calc(64px + env(safe-area-inset-bottom,0px));width:min(calc(100% - 14px),640px);max-width:calc(100vw - var(--ae-rail-w,0px) - 16px);z-index:48;display:flex;flex-direction:column;gap:5px;padding:7px 8px;border-radius:16px;background:var(--surface);border:1.5px solid var(--accent);box-shadow:0 8px 26px rgba(0,0,0,0.24);box-sizing:border-box;}',
      '.ae-range-bar[hidden]{display:none !important;}',
      '.ae-m15-shell .ae-range-bar{position:absolute;left:6px;right:6px;bottom:calc(42px + env(safe-area-inset-bottom,0px));transform:none;width:auto;max-width:none;z-index:48;padding:6px 7px;gap:4px;border-radius:14px;}',
      '.ae-range-bar-top{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0;}',
      '.ae-range-bar-lbl{flex:1 1 auto;min-width:0;font-size:0.76rem;font-weight:700;color:var(--accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:inline-flex;align-items:center;gap:5px;}',
      '.ae-range-bar-lbl .material-symbols-rounded{font-size:16px;flex:0 0 auto;}',
      '.ae-range-bar-close{flex:0 0 auto;min-height:26px;padding:0 8px;border-radius:999px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);font-size:0.71rem;font-weight:700;display:inline-flex;align-items:center;gap:2px;cursor:pointer;white-space:nowrap;}',
      '.ae-range-bar-close .material-symbols-rounded{font-size:15px;}',
      '.ae-range-bar-acts{display:flex;align-items:center;gap:4px;width:100%;min-width:0;}',
      '.ae-range-btn{flex:1 1 0;min-width:0;height:34px;min-height:34px;padding:0 4px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text);font-size:0.71rem;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:3px;cursor:pointer;white-space:nowrap;overflow:hidden;transition:background-color 0.14s ease,color 0.14s ease,border-color 0.14s ease;}',
      '.ae-range-btn .material-symbols-rounded{font-size:16px;line-height:1;flex:0 0 auto;}',
      '.ae-range-btn.primary{background:var(--accent-emerald);color:var(--emerald-text);border-color:var(--accent-emerald);}',
      '[data-theme="dark-luxury"] .ae-range-btn.primary{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',
      '.ae-range-btn.active{background:var(--accent-soft);color:var(--accent);border-color:var(--accent);}',
      '.ae-range-btn.is-playing{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',
      '.aeq-wbw-cell{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 10px;border-radius:12px;border:1px solid var(--border);background:var(--surface-alt);min-width:68px;max-width:100%;cursor:pointer;text-align:center;transition:border-color 0.14s ease,background-color 0.14s ease,transform 0.14s ease;}',
      '.aeq-wbw-cell:hover{border-color:var(--accent);}',
      '.aeq-wbw-ar{font-family:"AlQuran Neo v5x1",serif !important;font-size:calc(var(--arabic-fs,32px) * 0.84);line-height:1.7;color:var(--text);font-weight:var(--arabic-fw,400) !important;-webkit-text-stroke:var(--arabic-stroke,0em) currentColor;paint-order:stroke fill;}',
      '.aeq-wbw-tr{font-size:0.72rem;color:var(--accent);direction:ltr;}',
      '.aeq-wbw-en{font-size:0.76rem;color:var(--text-muted);direction:ltr;line-height:1.25;}',
      '.aeq-wbw-ur{font-family:"Jameel Noori Nastaleeq",serif !important;font-weight:400 !important;font-size:0.95rem;color:var(--text);line-height:1.9;}',
      '.aeq-wbw-end{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:46px;min-height:46px;padding:6px 8px;align-self:center;border-radius:999px;border:1.5px solid var(--border-strong);background:var(--accent-soft);color:var(--accent);cursor:pointer;font-family:"AlQuran Neo v5x1",serif !important;font-size:1.15rem;line-height:1;transition:border-color 0.14s ease,background-color 0.14s ease,transform 0.14s ease;}',
      '.aeq-wbw-end:hover{border-color:var(--accent);transform:scale(1.04);}',
      '.aeq-wbw-end.is-bm{background:var(--accent);color:var(--accent-text);border-color:var(--accent);}',
      '.aeq-wbw-end-ref{font-family:system-ui,-apple-system,sans-serif;font-size:0.62rem;font-weight:700;opacity:0.86;direction:ltr;}',
      '.aeq-wbw-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;}',
      '.aeq-wbw-toggles{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;}',
      '.aeq-wbw-tog{min-height:32px;padding:0 10px;border-radius:999px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text-muted);font-size:0.74rem;font-weight:700;cursor:pointer;transition:background-color 0.14s ease,color 0.14s ease,border-color 0.14s ease;}',
      '.aeq-wbw-tog.active{background:var(--accent-soft);color:var(--accent);border-color:var(--accent);}',
      '.aeq-qs-wbw-strip{display:flex;gap:6px;overflow-x:auto;direction:rtl;padding:4px 2px 8px;margin-bottom:10px;scrollbar-width:thin;}',
      '.aeq-qs-wbw-chip{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 9px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt);cursor:pointer;text-align:center;min-width:60px;transition:border-color 0.14s ease,background-color 0.14s ease;}',
      '.aeq-qs-wbw-chip:hover,.aeq-qs-wbw-chip.is-word-playing{border-color:var(--accent);background:var(--accent-soft);}',
      '.aeq-hub-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:14px;}',
      '.aeq-hub-mode-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:54px;padding:8px 6px;border-radius:12px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);cursor:pointer;font-size:0.78rem;font-weight:700;text-align:center;transition:border-color 0.14s ease,background-color 0.14s ease,color 0.14s ease;}',
      '.aeq-hub-mode-btn:hover,.aeq-hub-mode-btn.active{border-color:var(--accent);background:var(--accent-soft);color:var(--accent);}',
      '.aeq-hub-mode-sub{font-size:0.66rem;font-weight:600;color:var(--text-muted);}',
      '.aeq-trans-en{font-size:0.95rem;line-height:1.6;color:var(--text);margin-top:8px;direction:ltr;}',
      '.aeq-trans-ro{font-size:0.86rem;line-height:1.55;color:var(--accent);font-style:italic;margin-top:6px;direction:ltr;}',
      '.aeq-trans-ur{font-family:"Jameel Noori Nastaleeq",serif !important;font-weight:400 !important;font-size:1.3rem;line-height:2.05;color:var(--text);margin-top:8px;text-align:right;direction:rtl;}',
      '.aeq-tafsir-ur{font-family:"Jameel Noori Nastaleeq",serif !important;font-weight:400 !important;font-size:1.34rem;line-height:2.18;color:var(--text);text-align:right;direction:rtl;white-space:pre-wrap;}',

      /* Noorani Qaidah Studio Cells, Book Viewer & Anatomical Makharij Diagram */
      '.ae-qaida-cell{position:relative;}',
      '.ae-qaida-cell.aeq-qcell-wide{grid-column:1 / -1;padding:12px 14px;}',
      '.ae-qaida-cell.aeq-qcell-wide .ae-qaida-ar{font-size:clamp(22px,5.6vw,32px);line-height:1.85;}',
      '.aeq-qcell-spk{position:absolute;top:6px;inset-inline-end:6px;width:22px;height:22px;border-radius:999px;background:var(--accent);color:var(--accent-text);display:none;align-items:center;justify-content:center;font-size:14px;}',
      '.ae-qaida-cell.is-speaking{border-color:var(--accent);background:var(--accent-soft);box-shadow:0 0 0 2px var(--accent);}',
      '.ae-qaida-cell.is-speaking .aeq-qcell-spk{display:inline-flex;}',
      '.aeq-book-stage{position:relative;width:100%;overflow:auto;border-radius:14px;border:1.5px solid var(--border-strong);background:var(--surface-alt);max-height:72vh;-webkit-overflow-scrolling:touch;text-align:center;}',
      '.aeq-book-img{display:block;margin:0 auto;width:100%;height:auto;transition:width 0.18s ease;border-radius:10px;cursor:zoom-in;}',
      '.aeq-book-img.is-zoomed{cursor:zoom-out;}',
      '.aeq-vt-wrap{display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px;border-radius:14px;background:var(--surface-alt);border:1px solid var(--border);margin-bottom:12px;}',
      '.aeq-vt-svg{width:100%;max-width:340px;height:auto;display:block;}',
      '.aeq-vt-zone{cursor:pointer;transition:opacity 0.18s ease,filter 0.18s ease;}',
      '.aeq-vt-zone:hover{opacity:0.95;}',

      /* Hifz Recall Blur */
      '.ae-hifz-word{display:inline-block;padding:2px 6px;margin:2px;border-radius:8px;cursor:pointer;transition:filter 0.18s ease,background 0.18s ease;}',
      '.ae-hifz-word.blurred{filter:blur(7px);background:var(--emerald-soft);user-select:none;}',
      '.ae-hifz-word.blurred.revealed{filter:none;background:var(--accent-soft);}',

      /* Sheet Controls */
      '.aeq-sheet-group{margin-bottom:14px;}',
      '.aeq-sheet-label{display:flex;align-items:center;justify-content:space-between;font-size:0.82rem;font-weight:700;color:var(--text-muted);margin-bottom:7px;}',
      '.aeq-muted{color:var(--text-muted);}',
      '.aeq-accent{color:var(--accent);}',
      '.aeq-emerald{color:var(--accent-emerald);}',
      '[data-theme="dark-luxury"] .aeq-emerald{color:var(--accent);}',

      /* Desktop Multi-Column Catalogs & Noorani Qaidah Split Studio */
      '.aeq-qaida-book-split{display:flex;flex-direction:column;gap:12px;}',
      '.aeq-qaida-book-pane,.aeq-qaida-guide-pane{min-width:0;}',
      '@media (min-width:960px){' +
        '#ae-surah-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}' +
        '#ae-surah-list .aeq-surah-row{margin-bottom:0;}' +
        '#ae-surah-list > .aeq-card{grid-column:1 / -1;margin-bottom:0;}' +
        '#ae-paras-body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:start;}' +
        '#ae-paras-body .aeq-surah-row{margin-bottom:0;}' +
        '#ae-paras-body > .aeq-card{grid-column:1 / -1;margin-bottom:0;}' +
        '.ae-qaida-grid{grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;}' +
        'html.senior-mode .ae-qaida-grid{grid-template-columns:repeat(3,minmax(0,1fr));}' +
        'html.senior-mode #ae-surah-list,html.senior-mode #ae-paras-body{grid-template-columns:minmax(0,1fr);}' +
        '.aeq-qaida-book-split{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:18px;align-items:start;}' +
        '.aeq-qaida-book-pane{position:sticky;top:calc(var(--topbar-h,56px) + env(safe-area-inset-top,0px) + 18px);max-height:calc(100dvh - var(--topbar-h,56px) - env(safe-area-inset-top,0px) - 32px);overflow-y:auto;overscroll-behavior:contain;}' +
        '.aeq-book-stage{max-height:80vh;}' +
      '}',
      '@media (min-width:1280px){' +
        '.ae-qaida-grid{grid-template-columns:repeat(6,minmax(0,1fr));}' +
        'html.senior-mode .ae-qaida-grid{grid-template-columns:repeat(3,minmax(0,1fr));}' +
      '}',
      '@media (min-width:1440px){' +
        '#ae-surah-list{grid-template-columns:repeat(3,minmax(0,1fr));}' +
        'html.senior-mode #ae-surah-list{grid-template-columns:repeat(2,minmax(0,1fr));}' +
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     2. Contextual Quran Settings Bottom Sheet (Live Preview + Smart Suggestion)
     ------------------------------------------------------------------------ */
  function openQuranSettingsSheet() {
    ensureModuleStyles();
    const q = getQState();
    const canReader = fmVis('quran_reader');
    const canMushaf = fmVis('quran_mushaf');
    const showModeSwitcher = fmVis('reader_mode_switcher');
    const showTranslations = fmVis('reader_translations');
    const showTajweed = fmVis('reader_tajweed');
    const showRomanUrdu = fmVis('reader_roman_urdu');
    const showTypography = fmVis('reader_typography');
    const showAudio = fmVis('reader_audio') && (rt.currentView !== 'quran-mushaf' || fmVis('mushaf_audio'));

    const modes = [
      { id: 'normal', en: 'Normal', ur: 'نارمل', vis: canReader },
      { id: 'mushaf15', en: '15-Line', ur: '۱۵ سطری', vis: canMushaf },
      { id: 'wbw', en: 'Word by Word', ur: 'لفظ بلفظ', vis: canReader }
    ].filter(function (m) { return m.vis; });
    const transOpts = [
      { id: 'ar', en: 'Arabic', ur: 'صرف عربی' },
      { id: 'ur', en: 'Urdu', ur: 'اردو' },
      { id: 'en', en: 'English', ur: 'انگریزی' },
      { id: 'both', en: 'Both', ur: 'دونوں' }
    ];

    const showM15Tip = canReader && q.mode === 'mushaf15' && q.fontSize > 28;

    const html =
      (showModeSwitcher && modes.length ? (
        '<div class="aeq-sheet-group">' +
          '<div class="aeq-sheet-label"><span>' + esc(L('Reading Mode', 'تلاوت کا انداز')) + '</span></div>' +
          '<div class="aeq-seg" role="group" aria-label="Reading Mode">' +
            modes.map(function (m) {
              return '<button type="button" class="aeq-seg-btn' + (q.mode === m.id ? ' active' : '') + '" data-qs-mode="' + m.id + '" data-q-mode="' + m.id + '" aria-pressed="' + (q.mode === m.id) + '">' + esc(L(m.en, m.ur)) + '</button>';
            }).join('') +
          '</div>' +
        '</div>'
      ) : '') +

      ((showTranslations || showTajweed || showRomanUrdu) ? (
        '<div class="aeq-sheet-group">' +
          (showTranslations ? (
            '<div class="aeq-sheet-label"><span>' + esc(L('Translation', 'ترجمہ')) + '</span></div>' +
            '<div class="aeq-seg" role="group" aria-label="Translation">' +
              transOpts.map(function (tr) {
                return '<button type="button" class="aeq-seg-btn' + (q.translation === tr.id ? ' active' : '') + '" data-qs-trans="' + tr.id + '" aria-pressed="' + (q.translation === tr.id) + '">' + esc(L(tr.en, tr.ur)) + '</button>';
              }).join('') +
            '</div>'
          ) : '') +
          ((showTajweed || showRomanUrdu) ? (
            '<div style="display:flex;gap:8px;margin-top:' + (showTranslations ? '10px' : '0') + ';flex-wrap:wrap;">' +
              (showTajweed ? '<button type="button" class="aeq-chip' + (q.tajweed ? ' active' : '') + '" id="ae-qs-tajweed" aria-pressed="' + q.tajweed + '">' + esc(L('Tajweed Colors', 'تجوید رنگ')) + '</button>' : '') +
              (showRomanUrdu ? '<button type="button" class="aeq-chip' + (q.romanUrdu ? ' active' : '') + '" id="ae-qs-roman" aria-pressed="' + q.romanUrdu + '">' + esc(L('Roman Urdu', 'رومن اردو')) + '</button>' : '') +
            '</div>'
          ) : '') +
        '</div>'
      ) : '') +

      (showTypography ? (
        '<div class="aeq-sheet-group">' +
          '<div class="aeq-sheet-label"><span>' + esc(L('Arabic Font Size', 'عربی خط کا سائز')) + '</span><strong id="ae-qs-fs-val" class="aeq-accent">' + q.fontSize + 'px</strong></div>' +
          '<input type="range" class="ae-range" id="ae-qs-fs" min="22" max="64" step="1" value="' + q.fontSize + '" aria-label="Arabic Font Size">' +
          '<div class="aeq-sheet-label" style="margin-top:10px;"><span>' + esc(L('Font Weight', 'خط کی موٹائی')) + '</span></div>' +
          '<div class="aeq-seg" role="group" aria-label="Arabic Font Weight">' +
            FONT_WEIGHT_OPTS.map(function (fw) {
              return '<button type="button" class="aeq-seg-btn' + (q.fontWeight === fw.id ? ' active' : '') + '" data-qs-fw="' + fw.id + '" aria-pressed="' + (q.fontWeight === fw.id) + '">' + esc(L(fw.en, fw.ur)) + '</button>';
            }).join('') +
          '</div>' +
          (canReader ? (
            '<div id="ae-qs-m15-suggest" class="ae-m15-suggest" style="margin-top:8px;' + (showM15Tip ? '' : 'display:none;') + '">' +
              '<div class="ae-m15-suggest-txt' + (isUr() ? ' ae-ur' : '') + '">' +
                esc(L('For larger text, switch to Normal view.', 'بڑے خط کے لیے نارمل انداز اختیار کریں۔')) +
              '</div>' +
              '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" id="ae-qs-switch-normal">' + esc(L('Switch to Normal Reading', 'نارمل تلاوت موڈ')) + '</button>' +
            '</div>'
          ) : '') +
          '<div class="ae-ar" id="ae-qs-preview" lang="ar" dir="rtl" style="font-size:' + q.fontSize + 'px;line-height:1.95;text-align:center;padding:8px 6px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);margin-top:8px;overflow:hidden;">' + BISMILLAH_AR + '</div>' +
        '</div>'
      ) : '') +

      (showAudio ? (
        '<div class="aeq-sheet-group">' +
          '<div class="aeq-sheet-label"><span>' + esc(L('Reciter Audio (' + getReciters().length + ' Qaris)', 'قاری کی تلاوت (' + getReciters().length + ' قراء)')) + '</span></div>' +
          '<div style="display:flex;gap:8px;align-items:stretch;">' +
            '<select class="ae-select" id="ae-qs-reciter" aria-label="Reciter Audio" style="flex:1;min-width:0;">' +
              getReciterGroups().map(function (grp) {
                return '<optgroup label="' + esc(grp.group) + '">' +
                  (grp.items || []).map(function (r) {
                    const baseLbl = (isUr() && r.ur) ? r.ur : r.name;
                    const lbl = isWbwReciter(r.id) ? (baseLbl + ' ★') : baseLbl;
                    return '<option value="' + esc(r.id) + '"' + (q.reciter === r.id ? ' selected' : '') + '>' + esc(lbl) + '</option>';
                  }).join('') +
                '</optgroup>';
              }).join('') +
            '</select>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-qs-cache-surah" aria-label="' + esc(L('Download Surah Audio', 'سورت آڈیو محفوظ کریں')) + '" title="' + esc(L('Download Surah Audio', 'سورت آڈیو محفوظ کریں')) + '" style="flex:0 0 auto;min-width:48px;padding:0 10px;">' +
              '<span class="material-symbols-rounded" aria-hidden="true">download_for_offline</span>' +
            '</button>' +
          '</div>' +
          '<div id="ae-qs-cache-status" class="aeq-muted" style="font-size:0.75rem;margin-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
            '<span>' + esc(L('Download Audio: Surah ' + getSurahMeta(q.lastSurah).name_en + ' (' + getSurahMeta(q.lastSurah).verses + ' Ayahs)', 'آڈیو محفوظ کریں: سورۃ ' + getSurahMeta(q.lastSurah).name_ur + ' (' + getSurahMeta(q.lastSurah).verses + ' آیات)')) + '</span>' +
            '<strong id="ae-qs-cache-pct" class="aeq-accent"></strong>' +
          '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;flex-wrap:wrap;">' +
            '<button type="button" class="aeq-chip' + (q.urduAudio ? ' active' : '') + '" id="ae-qs-urdu-audio" aria-pressed="' + (!!q.urduAudio) + '">' + esc(L('Arabic + Urdu Audio', 'عربی + اردو آڈیو')) + '</button>' +
            '<span class="aeq-muted" style="font-size:0.74rem;">' + esc(L('Plays Urdu after each Ayah', 'ہر آیت کے بعد اردو ترجمہ')) + '</span>' +
          '</div>' +
          '<div id="ae-qs-urdu-voice-wrap" style="margin-top:8px;">' +
            '<div class="aeq-sheet-label" style="margin-bottom:4px;"><span>' + esc(L('Urdu Translation Voice', 'اردو ترجمہ کی آواز')) + '</span></div>' +
            '<select class="ae-select" id="ae-qs-urdu-reciter" aria-label="Urdu Translation Voice">' +
              getUrduAudioReciters().map(function (u) {
                return '<option value="' + esc(u.id) + '"' + (q.urduReciter === u.id ? ' selected' : '') + '>' + esc(L(u.name, u.ur)) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +

        '<div class="aeq-sheet-group">' +
          '<div class="aeq-sheet-label"><span>' + esc(L('Playback Speed', 'تلاوت کی رفتار')) + '</span></div>' +
          '<div class="aeq-seg" role="group" aria-label="Playback Speed">' +
            PLAY_SPEEDS.map(function (sp) {
              return '<button type="button" class="aeq-seg-btn' + (q.speed === sp ? ' active' : '') + '" data-qs-speed="' + sp + '" aria-pressed="' + (q.speed === sp) + '">' + sp.toFixed(sp % 1 === 0 ? 1 : 2).replace(/0$/, '') + 'x</button>';
            }).join('') +
          '</div>' +
        '</div>'
      ) : '') +

      '<button type="button" class="ae-btn ae-btn-outline ae-btn-block" id="ae-qs-adv" style="justify-content:space-between;">' +
        '<span>' + esc(L('More Mushaf & Tajweed Options', 'مزید مصحف اور تجوید ترتیبات')) + '</span>' +
        '<span aria-hidden="true">&gt;</span>' +
      '</button>';

    openSheet(L('Quran Reading Settings', 'قرآن پڑھنے کی ترتیبات'), html, function (bodyEl) {
      const root = bodyEl || document.getElementById('ae-sheet-body');
      if (!root) return;

      const m15Tip = root.querySelector('#ae-qs-m15-suggest');

      function updateSheetM15Tip() {
        const curQ = getQState();
        if (m15Tip) {
          m15Tip.style.display = (curQ.mode === 'mushaf15' && curQ.fontSize > 28) ? '' : 'none';
        }
      }

      function refreshActiveView() {
        const AE = getAE();
        if (!AE.navigate) return;
        if (rt.currentView === 'quran-mushaf' || rt.currentView === 'quran-reader') {
          const curQ = getQState();
          if (curQ.mode === 'mushaf15') {
            const p = findPageForAyah(curQ.lastSurah, curQ.lastAyah);
            curQ.lastPage = p;
            saveState();
            AE.navigate('quran-mushaf', { page: p }, { replace: true });
          } else {
            AE.navigate('quran-reader', { surah: curQ.lastSurah, ayah: curQ.lastAyah, mode: curQ.mode }, { replace: true });
          }
        }
      }

      function switchToNormalFromSheet() {
        const curQ = getQState();
        if (rt.currentView === 'quran-mushaf') {
          const pos = getFirstAyahOnPage(curQ.lastPage);
          curQ.lastSurah = pos.s;
          curQ.lastAyah = pos.a;
        }
        curQ.mode = 'normal';
        saveState();
        haptic('light');
        closeSheet();
        if (getAE().navigate) {
          getAE().navigate('quran-reader', { surah: curQ.lastSurah, ayah: curQ.lastAyah, mode: 'normal' }, { replace: rt.currentView === 'quran-mushaf' || rt.currentView === 'quran-reader' });
        }
      }

      const swNormalBtn = root.querySelector('#ae-qs-switch-normal');
      if (swNormalBtn) swNormalBtn.addEventListener('click', switchToNormalFromSheet);

      root.querySelectorAll('[data-qs-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const nextMode = btn.getAttribute('data-qs-mode');
          const curQ = getQState();
          const prevMode = curQ.mode;
          if (rt.currentView === 'quran-mushaf' && nextMode !== 'mushaf15') {
            const pos = getFirstAyahOnPage(curQ.lastPage);
            curQ.lastSurah = pos.s;
            curQ.lastAyah = pos.a;
          } else if (rt.currentView === 'quran-reader' && nextMode === 'mushaf15') {
            curQ.lastPage = findPageForAyah(curQ.lastSurah, curQ.lastAyah);
          }
          curQ.mode = nextMode;
          saveState();
          haptic('light');
          root.querySelectorAll('[data-qs-mode]').forEach(function (b) {
            const on = b === btn;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
          });
          updateSheetM15Tip();
          refreshActiveView();
          // Auto-close cleanly when switching across views (e.g., 15-Line <-> Normal/Verse/WBW)
          const crossedView = (prevMode === 'mushaf15') !== (nextMode === 'mushaf15');
          if (crossedView && prevMode !== nextMode) {
            closeSheet();
          }
        });
      });

      root.querySelectorAll('[data-qs-trans]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const curQ = getQState();
          const val = btn.getAttribute('data-qs-trans');
          curQ.trans = val;
          curQ.translation = val;
          if (val !== 'ar') rt.lastNonArTrans = val;
          saveState();
          haptic('light');
          root.querySelectorAll('[data-qs-trans]').forEach(function (b) {
            const on = b === btn;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
          });
          if (rt.currentView === 'quran-reader') refreshActiveView();
        });
      });

      const tjBtn = root.querySelector('#ae-qs-tajweed');
      if (tjBtn) {
        tjBtn.addEventListener('click', function () {
          const curQ = getQState();
          curQ.tajweed = !curQ.tajweed;
          applyTajweedAttr(curQ.tajweed);
          saveState();
          haptic('light');
          tjBtn.classList.toggle('active', curQ.tajweed);
          tjBtn.setAttribute('aria-pressed', String(curQ.tajweed));
          refreshActiveView();
        });
      }

      const roBtn = root.querySelector('#ae-qs-roman');
      if (roBtn) {
        roBtn.addEventListener('click', function () {
          const curQ = getQState();
          curQ.romanUrdu = !curQ.romanUrdu;
          saveState();
          haptic('light');
          roBtn.classList.toggle('active', curQ.romanUrdu);
          roBtn.setAttribute('aria-pressed', String(curQ.romanUrdu));
          if (rt.currentView === 'quran-reader') refreshActiveView();
        });
      }

      const slider = root.querySelector('#ae-qs-fs');
      const fsVal = root.querySelector('#ae-qs-fs-val');
      const prevEl = root.querySelector('#ae-qs-preview');
      if (slider) {
        slider.addEventListener('input', function () {
          const v = applyArabicFontSize(slider.value);
          if (fsVal) fsVal.textContent = v + 'px';
          if (prevEl) prevEl.style.fontSize = v + 'px';
          getQState().fontSize = v;
          updateSheetM15Tip();
          if (rt.currentView === 'quran-mushaf') {
            const linesRoot = document.querySelector('#ae-m15-canvas .ae-m15-lines');
            if (linesRoot) fitMushaf15Page(linesRoot);
            syncM15NormalSuggest();
          }
        });
        slider.addEventListener('change', function () {
          getQState().fontSize = applyArabicFontSize(slider.value);
          saveState();
        });
      }

      root.querySelectorAll('[data-qs-fw]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const fwVal = btn.getAttribute('data-qs-fw');
          applyArabicFontWeight(fwVal);
          saveState();
          haptic('light');
          root.querySelectorAll('[data-qs-fw]').forEach(function (b) {
            const on = b === btn;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
          });
          if (rt.currentView === 'quran-mushaf') {
            const linesRoot = document.querySelector('#ae-m15-canvas .ae-m15-lines');
            if (linesRoot) fitMushaf15Page(linesRoot);
          }
        });
      });

      const recSel = root.querySelector('#ae-qs-reciter');
      if (recSel) {
        recSel.addEventListener('change', function () {
          const curQ = getQState();
          curQ.reciter = recSel.value;
          curQ.reciterName = getReciterDisplayName(recSel.value);
          saveState();
          syncUrduAudioPill();
          toast(L('Reciter updated', 'قاری تبدیل ہو گیا'));
        });
      }

      const cacheBtn = root.querySelector('#ae-qs-cache-surah');
      const cachePct = root.querySelector('#ae-qs-cache-pct');
      if (cacheBtn) {
        cacheBtn.addEventListener('click', function () {
          if (rt.surahCacheBusy) return;
          const curQ = getQState();
          const sId = rt.readerSurahId || curQ.lastSurah || 1;
          const sm = getSurahMeta(sId);
          cacheBtn.disabled = true;
          if (cachePct) cachePct.textContent = '0/' + sm.verses + ' ' + L('saved', 'محفوظ');
          haptic('light');
          cacheSurahAudioOffline(sId, curQ.reciter, function (ok, done, total) {
            if (cachePct) cachePct.textContent = ok + '/' + total + ' ' + L('saved', 'محفوظ');
          }).then(function (res) {
            cacheBtn.disabled = false;
            if (res && res.total > 0) {
              if (cachePct) cachePct.textContent = res.ok + '/' + res.total + ' ' + L('saved ✓', 'محفوظ ✓');
              toast(L('Saved ' + res.ok + '/' + res.total + ' Ayahs of ' + sm.name_en, 'سورۃ ' + sm.name_ur + ' کی ' + res.ok + '/' + res.total + ' آیات محفوظ ہو گئیں'));
            } else if (cachePct) {
              cachePct.textContent = '';
            }
          }).catch(function () {
            cacheBtn.disabled = false;
            if (cachePct) cachePct.textContent = '';
            toast(L('Unable to save Surah audio offline', 'سورت کی آڈیو آف لائن محفوظ نہیں ہو سکی'));
          });
        });
      }

      const urAudioBtn = root.querySelector('#ae-qs-urdu-audio');
      if (urAudioBtn) {
        urAudioBtn.addEventListener('click', function () {
          const curQ = getQState();
          curQ.urduAudio = !curQ.urduAudio;
          saveState();
          haptic('light');
          syncUrduAudioPill();
          toast(curQ.urduAudio ? L('Arabic + Urdu Audio: ON', 'عربی + اردو آڈیو: فعال') : L('Arabic + Urdu Audio: OFF', 'عربی + اردو آڈیو: بند'));
        });
      }

      const urRecSel = root.querySelector('#ae-qs-urdu-reciter');
      if (urRecSel) {
        urRecSel.addEventListener('change', function () {
          const curQ = getQState();
          curQ.urduReciter = urRecSel.value;
          saveState();
          toast(L('Urdu voice updated', 'اردو ترجمہ کی آواز تبدیل ہو گئی'));
        });
      }

      root.querySelectorAll('[data-qs-speed]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const sp = parseFloat(btn.getAttribute('data-qs-speed')) || 1;
          getQState().speed = sp;
          if (rt.audioEl) rt.audioEl.playbackRate = sp;
          saveState();
          haptic('light');
          root.querySelectorAll('[data-qs-speed]').forEach(function (b) {
            const on = b === btn;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
          });
        });
      });

      const advBtn = root.querySelector('#ae-qs-adv');
      if (advBtn) {
        advBtn.addEventListener('click', function () {
          closeSheet();
          if (getAE().navigate) getAE().navigate('settings-advanced');
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     1. Product Hub ('quran')
     ------------------------------------------------------------------------ */
  function renderQuranHub(container) {
    ensureModuleStyles();
    rt.currentView = 'quran';
    const q = getQState();
    applyArabicFontSize(q.fontSize);
    applyArabicFontWeight(q.fontWeight);
    applyTajweedAttr(q.tajweed);

    const Fq = global.AEFeatures || null;
    setTopbar({
      title: Fq ? Fq.getTitle('quran', 'Quran', 'قرآن') : L('Quran', 'قرآن'),
      productKey: 'quran',
      showSearch: true
    });

    const lastSm = getSurahMeta(q.lastSurah);
    const contName = isUr() ? lastSm.name_ur : lastSm.name_en;
    const contHeading = isUr()
      ? ('سورۃ ' + contName + ' · آیت ' + q.lastAyah)
      : ('Surah ' + contName + ' · Ayah ' + q.lastAyah);
    const contPagePill = isUr() ? ('ص ' + q.lastPage) : ('p.' + q.lastPage);

    let tiles = [
      { fid: 'quran_surahs', view: 'quran-surahs', icon: 'surahs', en: '114 Surahs', ur: '۱۱۴ سورتیں', subEn: 'Search & browse', subUr: 'تلاش اور فہرست' },
      { fid: 'quran_paras', view: 'quran-paras', icon: 'paras', en: 'Paras & Juz', ur: 'پارے اور منازل', subEn: '30 Paras · 7 Manzils', subUr: '۳۰ پارے · ۷ منازل' },
      { fid: 'quran_mushaf', view: 'quran-mushaf', icon: 'mushaf', en: '15-Line Mushaf', ur: '۱۵ سطری مصحف', subEn: 'Classic 15-Line', subUr: 'روایتی ۱۵ سطری' },
      { fid: 'quran_bookmarks', view: 'quran-bookmarks', icon: 'bookmarks', en: 'Favorites & Bookmarks', ur: 'پسندیدہ اور نشانیاں', subEn: 'Saved, Notes & Khatm', subUr: 'محفوظ آیات اور ختم' },
      { fid: 'quran_tafsir', view: 'quran-tafsir', icon: 'tafsir', en: 'Tafsir & Hifz', ur: 'تفسیر اور حفظ', subEn: 'Tafsir & Memorization', subUr: 'تفسیر اور حفظ' },
      { fid: 'quran_qaida', view: 'quran-qaida', icon: 'qaida', en: 'Noorani Qaidah', ur: 'نورانی قاعدہ', subEn: '29 Guided Lessons', subUr: '۲۹ رہنمائی اسباق' }
    ];
    if (Fq) {
      tiles = Fq.applyList(tiles, 'fid').filter(function (t) {
        return t.fid !== 'quran_qaida' || Fq.isVisible('qaida');
      }).map(function (t) {
        return Object.assign({}, t, {
          en: Fq.getTitle(t.fid, t.en, t.ur, { lang: 'en' }),
          ur: Fq.getTitle(t.fid, t.en, t.ur, { lang: 'ur' }),
          subEn: Fq.getSubtitle(t.fid, t.subEn, t.subUr, { lang: 'en' }),
          subUr: Fq.getSubtitle(t.fid, t.subEn, t.subUr, { lang: 'ur' })
        });
      });
    }

    const canMushaf = fmVis('quran_mushaf');
    const canReader = fmVis('quran_reader');
    const hubModeBtns = [
      canMushaf ? ('<button type="button" class="aeq-hub-mode-btn' + (q.mode === 'mushaf15' ? ' active' : '') + '" data-hub-mode="mushaf15">' +
        '<span>' + esc(L('15-Line', '۱۵ سطری')) + '</span>' +
        '<span class="aeq-hub-mode-sub">' + esc(L('610p Mushaf', 'مصحف')) + '</span>' +
      '</button>') : '',
      canReader ? ('<button type="button" class="aeq-hub-mode-btn' + (q.mode === 'normal' ? ' active' : '') + '" data-hub-mode="normal">' +
        '<span>' + esc(L('Normal', 'نارمل')) + '</span>' +
        '<span class="aeq-hub-mode-sub">' + esc(L('Continuous', 'مسلسل تلاوت')) + '</span>' +
      '</button>') : '',
      canReader ? ('<button type="button" class="aeq-hub-mode-btn' + (q.mode === 'wbw' ? ' active' : '') + '" data-hub-mode="wbw">' +
        '<span>' + esc(L('Word by Word', 'لفظ بلفظ')) + '</span>' +
        '<span class="aeq-hub-mode-sub">' + esc(L('Meanings & Audio', 'معانی اور آڈیو')) + '</span>' +
      '</button>') : ''
    ].filter(Boolean);
    const effectiveMode = (q.mode === 'mushaf15' && !canMushaf && canReader)
      ? 'normal'
      : ((q.mode !== 'mushaf15' && !canReader && canMushaf) ? 'mushaf15' : q.mode);

    container.innerHTML =
      '<div class="ae-q-wrap">' +
        ((canMushaf || canReader) ? (
          '<button type="button" class="aeq-continue" id="ae-q-continue-btn" aria-label="Continue Reading">' +
            '<div style="min-width:0;flex:1 1 auto;">' +
              '<div class="aeq-cont-kicker">' + esc(L('Continue Reading', 'تلاوت جاری رکھیں')) + '</div>' +
              '<div class="aeq-cont-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(contHeading) + '</div>' +
              '<div class="aeq-cont-meta">' +
                '<span class="aeq-cont-pill">' + esc(modeLabel(effectiveMode)) + '</span>' +
                '<span class="aeq-cont-pill">' + esc(contPagePill) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="aeq-cont-play" aria-hidden="true">' + iconHtml('play') + '</div>' +
          '</button>'
        ) : '') +

        (hubModeBtns.length ? (
          '<div class="aeq-hub-modes" role="group" aria-label="' + esc(L('Quick Reading Modes', 'تلاوت کے موڈز')) + '">' +
            hubModeBtns.join('') +
          '</div>'
        ) : '') +

        '<div class="ae-tile-grid" style="margin-bottom:16px;">' +
          tiles.map(function (t) {
            return '<button type="button" class="ae-tile" data-q-nav="' + t.view + '">' +
              '<span class="ae-tile-icon" aria-hidden="true">' + iconHtml(t.icon) + '</span>' +
              '<span class="ae-tile-title' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(t.en, t.ur)) + '</span>' +
              '<span class="ae-tile-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(L(t.subEn, t.subUr)) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +

        ((canMushaf || canReader) ? (
          '<div class="aeq-sec-hdr">' +
            '<div class="aeq-sec-title">' + esc(L('Quick Surahs', 'فوری سورتیں')) + '</div>' +
          '</div>' +
          '<div class="aeq-hscroll">' +
            QUICK_JUMPS.map(function (mr) {
              return '<button type="button" class="aeq-chip" data-mr-s="' + mr.surah + '" data-mr-a="' + mr.ayah + '">' +
                '<span class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(L(mr.en, mr.ur)) + '</span>' +
                '<span class="aeq-muted" style="font-size:0.74rem;"><bdi dir="ltr">' + mr.surah + ':' + mr.ayah + '</bdi></span>' +
              '</button>';
            }).join('') +
          '</div>'
        ) : '') +
      '</div>';

    const contBtn = container.querySelector('#ae-q-continue-btn');
    if (contBtn) {
      contBtn.addEventListener('click', function () {
        haptic('light');
        const curQ = getQState();
        if (curQ.mode === 'mushaf15' && fmVis('quran_mushaf')) {
          getAE().navigate('quran-mushaf', { page: curQ.lastPage });
        } else if (fmVis('quran_reader')) {
          const nextM = curQ.mode === 'wbw' ? 'wbw' : 'normal';
          getAE().navigate('quran-reader', { surah: curQ.lastSurah, ayah: curQ.lastAyah, mode: nextM });
        } else if (fmVis('quran_mushaf')) {
          getAE().navigate('quran-mushaf', { page: curQ.lastPage });
        }
      });
    }

    container.querySelectorAll('[data-hub-mode]').forEach(function (el) {
      el.addEventListener('click', function () {
        haptic('light');
        const m = el.getAttribute('data-hub-mode');
        const curQ = getQState();
        curQ.mode = m;
        saveState();
        if (m === 'mushaf15') {
          getAE().navigate('quran-mushaf', { page: curQ.lastPage });
        } else {
          getAE().navigate('quran-reader', { surah: curQ.lastSurah, ayah: curQ.lastAyah, mode: m });
        }
      });
    });

    container.querySelectorAll('[data-q-nav]').forEach(function (el) {
      el.addEventListener('click', function () {
        haptic('light');
        const dest = el.getAttribute('data-q-nav');
        if (dest === 'quran-mushaf') {
          getAE().navigate('quran-mushaf', { page: getQState().lastPage });
        } else if (dest === 'quran-qaida') {
          global.location.href = './noorani-qaida/';
        } else {
          getAE().navigate(dest);
        }
      });
    });

    container.querySelectorAll('[data-mr-s]').forEach(function (el) {
      el.addEventListener('click', function () {
        haptic('light');
        const s = parseInt(el.getAttribute('data-mr-s'), 10);
        const a = parseInt(el.getAttribute('data-mr-a'), 10);
        openSurahOrAyahInPreferredMode(s, a);
      });
    });
  }

  function openSurahOrAyahInPreferredMode(sId, ayahNum) {
    const q = getQState();
    const s = parseInt(sId, 10) || 1;
    const a = parseInt(ayahNum, 10) || 1;
    q.lastSurah = s;
    q.lastAyah = a;
    q.lastPage = findPageForAyah(s, a);
    saveState();
    if (q.mode === 'mushaf15' && fmVis('quran_mushaf')) {
      getAE().navigate('quran-mushaf', { page: q.lastPage });
    } else if (fmVis('quran_reader')) {
      const m = q.mode === 'wbw' ? 'wbw' : 'normal';
      getAE().navigate('quran-reader', { surah: s, ayah: a, mode: m });
    } else if (fmVis('quran_mushaf')) {
      getAE().navigate('quran-mushaf', { page: q.lastPage });
    }
  }

  /* ------------------------------------------------------------------------
     3. 114 Surah Index ('quran-surahs')
     ------------------------------------------------------------------------ */
  function renderSurahIndex(container) {
    ensureModuleStyles();
    rt.currentView = 'quran-surahs';
    setTopbar({
      title: fmTitle('quran_surahs', '114 Surahs', '۱۱۴ سورتیں'),
      productKey: 'quran',
      showSearch: false
    });

    const allSurahs = getSurahList();
    const eng = global.AESearchEngine;
    const voiceShortMap = { 'ar-SA': 'عربي', 'en-US': 'EN', 'ur-PK': 'اردو' };
    const voiceLangNow = (eng && typeof eng.getVoiceLang === 'function') ? eng.getVoiceLang() : 'ar-SA';
    const showVoiceSearch = fmVis('surahs_voice_search');
    const showFilters = fmVis('surahs_filters');
    const showInstantJump = fmVis('surahs_instant_jump');
    const filterChips = showFilters ? fmOrder([
      { fid: 'surahs_filter_fav', k: 'fav', en: 'Favorites', ur: 'پسندیدہ' },
      { fid: 'surahs_filter_makki', k: 'Meccan', en: 'Makki', ur: 'مکی' },
      { fid: 'surahs_filter_madani', k: 'Medinan', en: 'Madani', ur: 'مدنی' }
    ], 'fid') : [];
    const hasFilterChips = filterChips.length > 0;
    if (!hasFilterChips || (rt.surahFilter !== 'all' && !filterChips.some(function (c) { return c.k === rt.surahFilter; }))) {
      rt.surahFilter = 'all';
    }
    const voiceLabel = fmTitle('surahs_voice_search', 'Voice Recitation Search', 'صوتی تلاوت تلاش');
    const filtersLabel = fmTitle('surahs_filters', 'Favorites & Makki/Madani Filters', 'پسندیدہ اور مکی/مدنی فلٹرز');
    let mounted = true;

    container.innerHTML =
      '<div class="ae-q-wrap">' +
        '<div class="ae-search-input-row aeq-search-row">' +
          '<div class="ae-search-field' + (showVoiceSearch ? ' has-inline-voice' : '') + (rt.surahSearch ? ' has-query' : '') + '" id="ae-surah-search-field">' +
            '<span class="material-symbols-rounded ae-search-ico" aria-hidden="true">search</span>' +
            '<input type="search" id="ae-surah-search" class="ae-search-input" dir="auto" autocomplete="off" value="' + esc(rt.surahSearch) + '" placeholder="' + esc(showVoiceSearch ? L('Surah, 2:255, or speak...', 'سورت، 2:255 یا بولیں...') : L('Surah or 2:255...', 'سورت یا 2:255...')) + '" aria-label="Search Surahs or Ayah">' +
            '<button type="button" id="ae-surah-search-clear" class="ae-search-clear-btn" aria-label="Clear search"' + (rt.surahSearch ? '' : ' hidden') + '>' +
              '<span class="material-symbols-rounded" aria-hidden="true">close</span>' +
            '</button>' +
            (showVoiceSearch ? (
              '<div class="ae-voice-pill-group" role="group" aria-label="' + esc(voiceLabel) + '">' +
                '<button type="button" id="ae-surah-mic" class="ds-voice-mic-btn" data-ds-voice-search="ae-surah-search" aria-label="' + esc(voiceLabel) + '" title="' + esc(voiceLabel) + '">' +
                  '<span class="material-symbols-rounded" aria-hidden="true" style="font-size:19px;">mic</span>' +
                '</button>' +
                '<span class="ae-voice-pill-sep" aria-hidden="true"></span>' +
                '<button type="button" id="ae-surah-voice-lang" class="ae-voice-lang-pill' + (voiceLangNow === 'ur-PK' ? ' is-ur' : '') + '" aria-label="' + esc(L('Switch Voice Language (Arabic / English / Urdu)', 'صوتی زبان تبدیل کریں')) + '" title="' + esc(L('Switch Voice Language', 'صوتی زبان تبدیل کریں')) + '">' +
                  esc(voiceShortMap[voiceLangNow] || 'عربي') +
                '</button>' +
              '</div>'
            ) : '') +
          '</div>' +
        '</div>' +
        (hasFilterChips ? (
          '<div class="aeq-hscroll" id="ae-surah-chips" role="group" aria-label="' + esc(filtersLabel) + '" style="margin-bottom:10px;">' +
            '<button type="button" class="aeq-chip' + (rt.surahFilter === 'all' ? ' active' : '') + '" data-sf="all" aria-pressed="' + (rt.surahFilter === 'all') + '">' + esc(L('All (114)', 'سب (۱۱۴)')) + '</button>' +
            filterChips.map(function (c) {
              return '<button type="button" class="aeq-chip' + (rt.surahFilter === c.k ? ' active' : '') + '" data-sf="' + c.k + '" aria-pressed="' + (rt.surahFilter === c.k) + '">' + esc(fmTitle(c.fid, c.en, c.ur)) + '</button>';
            }).join('') +
          '</div>'
        ) : '') +
        (showInstantJump ? '<div id="ae-surah-jump"></div>' : '') +
        '<div id="ae-surah-bridge"></div>' +
        '<div id="ae-surah-list"></div>' +
      '</div>';

    const searchField = container.querySelector('#ae-surah-search-field');
    const searchInput = container.querySelector('#ae-surah-search');
    const clearBtn = container.querySelector('#ae-surah-search-clear');
    const micBtn = container.querySelector('#ae-surah-mic');
    const langBtn = container.querySelector('#ae-surah-voice-lang');
    const jumpHost = container.querySelector('#ae-surah-jump');
    const bridgeHost = container.querySelector('#ae-surah-bridge');
    const listHost = container.querySelector('#ae-surah-list');

    function collectSurahTermSynonyms(term) {
      if (!eng || typeof eng.lookupOfflineSynonyms !== 'function' || !term) return [];
      const out = [];
      const addList = function (arr) {
        if (!Array.isArray(arr)) return;
        for (let i = 0; i < arr.length; i++) {
          const v = String(arr[i] || '').trim();
          if (v && out.indexOf(v) === -1) out.push(v);
        }
      };
      addList(eng.lookupOfflineSynonyms(term));
      if (!out.length && term.indexOf(' ') !== -1) {
        term.split(/\s+/).forEach(function (tok) {
          if (tok.length >= 2) addList(eng.lookupOfflineSynonyms(tok));
        });
      }
      return out;
    }

    function renderRows() {
      const term = (rt.surahSearch || '').trim();
      const termLower = term.toLowerCase();
      const curQ = getQState();
      if (searchField) searchField.classList.toggle('has-query', Boolean(term));
      if (clearBtn) clearBtn.hidden = !term;

      // 1. Named Ayah Reference (e.g. "baqarah 255", "yaseen 58", "mulk 14", "3 129") + Famous Ayah Jump ("ayatul kursi", "ayat e karimah", "hasbiyallah", "rabbi zidni")
      let jumpTarget = null;
      if (term) {
        let refMatch = (eng && typeof eng.parseQuranReference === 'function')
          ? eng.parseQuranReference(term, allSurahs)
          : null;
        if (!refMatch) {
          const saMatch = term.match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/);
          if (saMatch) {
            const sNum = parseInt(saMatch[1], 10);
            const aNum = parseInt(saMatch[2], 10);
            if (sNum >= 1 && sNum <= 114) {
              refMatch = { surah: getSurahMeta(sNum), ayah: aNum, endAyah: aNum };
            }
          }
        }
        if (refMatch && refMatch.surah) {
          jumpTarget = {
            surah: refMatch.surah,
            ayah: Math.max(1, Math.min(refMatch.surah.verses, refMatch.ayah || 1)),
            endAyah: refMatch.endAyah ? Math.max(1, Math.min(refMatch.surah.verses, refMatch.endAyah)) : (refMatch.ayah || 1)
          };
        } else if (eng && typeof eng.resolveFamousAyahKeys === 'function') {
          const famousKeys = eng.resolveFamousAyahKeys(term, { directOnly: true });
          if (famousKeys.length >= 1) {
            const parts = String(famousKeys[0]).split(':').map(Number);
            if (parts[0] >= 1 && parts[0] <= 114 && parts[1] >= 1) {
              const smF = getSurahMeta(parts[0]);
              jumpTarget = {
                surah: smF,
                ayah: Math.max(1, Math.min(smF.verses, parts[1])),
                endAyah: Math.max(1, Math.min(smF.verses, parts[1])),
                isFamous: true
              };
            }
          }
        }
      }

      if (jumpHost) {
        if (showInstantJump && jumpTarget && jumpTarget.surah) {
          const sNum = Number(jumpTarget.surah.id);
          const sm = getSurahMeta(sNum);
          const safeA = jumpTarget.ayah;
          const rangeSuffix = (jumpTarget.endAyah && jumpTarget.endAyah > safeA) ? ('-' + jumpTarget.endAyah) : '';
          const pg = findPageForAyah(sNum, safeA);
          const jumpHeading = fmTitle(
            'surahs_instant_jump',
            jumpTarget.isFamous ? 'Featured Ayah Jump' : 'Instant Ayah Jump',
            jumpTarget.isFamous ? 'معروف آیت پر جائیں' : 'فوری آیت پر جائیں'
          );
          const jumpBtns = [
            fmVis('quran_reader') ? '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-jump-normal">' + esc(L('Normal Reading', 'نارمل تلاوت')) + '</button>' : '',
            fmVis('quran_mushaf') ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-jump-mushaf">' + esc(L('15-Line p.' + pg, '۱۵ سطری ص ' + pg)) + '</button>' : '',
            fmVis('quran_reader') ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-jump-wbw">' + esc(L('Word by Word', 'لفظ بلفظ')) + '</button>' : '',
            fmVis('quran_tafsir') ? '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" id="ae-jump-tafsir">' + esc(L('Tafsir', 'تفسیر')) + '</button>' : ''
          ].filter(Boolean);
          if (jumpBtns.length) {
            jumpHost.innerHTML =
              '<div class="aeq-card aeq-card-emerald">' +
                '<div class="aeq-sec-title" style="margin-bottom:4px;">' + esc(jumpHeading) + '</div>' +
                '<div style="font-size:1.02rem;font-weight:700;margin-bottom:8px;">' + esc(isUr() ? sm.name_ur : sm.name_en) + ' · <bdi dir="ltr">' + sNum + ':' + safeA + esc(rangeSuffix) + '</bdi> (' + esc(isUr() ? ('ص ' + pg) : ('p.' + pg)) + ')</div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                  jumpBtns.join('') +
                '</div>' +
              '</div>';
            const jn = jumpHost.querySelector('#ae-jump-normal');
            const jm = jumpHost.querySelector('#ae-jump-mushaf');
            const jw = jumpHost.querySelector('#ae-jump-wbw');
            const jt = jumpHost.querySelector('#ae-jump-tafsir');
            if (jn) jn.addEventListener('click', function () { getAE().navigate('quran-reader', { surah: sNum, ayah: safeA, mode: 'normal' }); });
            if (jm) jm.addEventListener('click', function () { getAE().navigate('quran-mushaf', { page: pg, surah: sNum, ayah: safeA }); });
            if (jw) jw.addEventListener('click', function () { getAE().navigate('quran-reader', { surah: sNum, ayah: safeA, mode: 'wbw' }); });
            if (jt) jt.addEventListener('click', function () { getAE().navigate('quran-tafsir', { surah: sNum, ayah: safeA, tab: 'tafsir' }); });
          } else {
            jumpHost.innerHTML = '';
          }
        } else {
          jumpHost.innerHTML = '';
        }
      }

      // 2. Phonetic + Synonym Surah Ranking via AESearchEngine.rankSurahsOffline
      const chipPool = allSurahs.filter(function (s) {
        if (rt.surahFilter === 'fav' && !curQ.favorites.includes(s.id)) return false;
        if (rt.surahFilter === 'Meccan' && s.revelation !== 'Meccan') return false;
        if (rt.surahFilter === 'Medinan' && s.revelation !== 'Medinan') return false;
        return true;
      });

      let filtered = chipPool;
      if (term) {
        if (eng && typeof eng.rankSurahsOffline === 'function') {
          filtered = eng.rankSurahsOffline(chipPool, term, { strictNumeric: false, allowBarePrefix: true });
        } else {
          const normTerm = normalizeArabicSearch(term);
          filtered = chipPool.filter(function (s) {
            return String(s.id) === termLower ||
              String(s.name_en || '').toLowerCase().includes(termLower) ||
              String(s.translation_en || '').toLowerCase().includes(termLower) ||
              (s.name_ur && normalizeArabicSearch(s.name_ur).includes(normTerm)) ||
              (s.name_ar && normalizeArabicSearch(s.name_ar).includes(normTerm));
          });
        }
        if (jumpTarget && jumpTarget.surah) {
          const jId = Number(jumpTarget.surah.id);
          const inPool = chipPool.find(function (s) { return Number(s.id) === jId; });
          if (inPool && !filtered.some(function (s) { return Number(s.id) === jId; })) {
            filtered = [inPool].concat(filtered);
          }
        }
      }

      // 3. Full-Quran Synonym / Keyword Bridge Card (always shown when term.length >= 2 and search is visible)
      if (bridgeHost) {
        if (term.length >= 2 && fmVis('search')) {
          const syns = collectSurahTermSynonyms(term);
          const synPreview = syns.slice(0, 5).map(function (st) {
            const isUrTerm = /[\u0600-\u06FF]/.test(st);
            return '<span class="ae-syn-pill' + (isUrTerm ? ' is-ur' : '') + '">' + esc(st) + '</span>';
          }).join('');
          bridgeHost.innerHTML =
            '<button type="button" id="ae-surah-full-search-btn" class="aeq-surah-bridge">' +
              '<span class="aeq-surah-bridge-ico"><span class="material-symbols-rounded" aria-hidden="true">manage_search</span></span>' +
              '<span class="aeq-surah-bridge-body">' +
                '<span class="aeq-surah-bridge-title' + (isUr() ? ' ae-ur' : '') + '">' +
                  esc(L('Search Quran, Duas & Masaail for "' + term + '"', '"' + term + '" کے لیے قرآن، دعائیں اور مسائل تلاش کریں')) +
                '</span>' +
                (synPreview
                  ? '<span class="aeq-surah-bridge-syns"><span class="aeq-surah-bridge-syn-lbl">' + esc(L('Related:', 'متعلقہ:')) + '</span> ' + synPreview + '</span>'
                  : '') +
              '</span>' +
              '<span class="material-symbols-rounded aeq-surah-bridge-arrow" aria-hidden="true">arrow_forward</span>' +
            '</button>';
          const bridgeBtn = bridgeHost.querySelector('#ae-surah-full-search-btn');
          if (bridgeBtn) {
            bridgeBtn.addEventListener('click', function () {
              haptic('light');
              getAE().navigate('search', { q: term });
            });
          }
        } else {
          bridgeHost.innerHTML = '';
        }
      }

      if (!filtered.length) {
        listHost.innerHTML = '<div class="aeq-card aeq-muted" style="text-align:center;padding:22px 16px;">' + esc(L('No Surah matched "' + term + '". Tap above to search Quran, Duas & Masaail.', '"' + term + '" سے کوئی سورت نہیں ملی۔ قرآن، دعاؤں اور مسائل میں تلاش کے لیے اوپر ٹیپ کریں۔')) + '</div>';
        return;
      }

      listHost.innerHTML = filtered.map(function (s) {
        const fav = curQ.favorites.includes(s.id);
        const revLbl = s.revelation === 'Medinan' ? L('Madani', 'مدنی') : L('Makki', 'مکی');
        const juzNum = getSurahStartJuz(s.id);
        const subText = isUr()
          ? (s.verses + ' آیات · ' + revLbl + ' · پارہ ' + juzNum)
          : ((s.translation_en ? cleanText(s.translation_en) + ' · ' : '') + s.verses + ' Ayahs · ' + revLbl + ' · Juz ' + juzNum);
        return '<div class="aeq-surah-row" role="button" tabindex="0" data-open-surah="' + s.id + '">' +
          '<div class="aeq-star-badge">' + STAR_BADGE_SVG + '<span>' + s.id + '</span></div>' +
          '<div class="aeq-surah-meta">' +
            '<div class="aeq-surah-name' + (isUr() ? ' ae-ur' : '') + '">' + esc(isUr() ? s.name_ur : s.name_en) + '</div>' +
            '<div class="aeq-surah-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(subText) + '</div>' +
          '</div>' +
          '<div class="aeq-surah-right">' +
            getSurahCallig(s) +
            '<button type="button" class="aeq-fav-btn' + (fav ? ' is-fav' : '') + '" data-fav-surah="' + s.id + '" aria-label="' + esc(fav ? 'Remove from favorites' : 'Add to favorites') + '" aria-pressed="' + fav + '">' +
              '<span class="material-symbols-rounded" aria-hidden="true">' + (fav ? 'star' : 'star_outline') + '</span>' +
            '</button>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    if (listHost) {
      listHost.addEventListener('click', function (ev) {
        const favBtn = ev.target && ev.target.closest ? ev.target.closest('[data-fav-surah]') : null;
        if (favBtn) {
          ev.stopPropagation();
          const sid = parseInt(favBtn.getAttribute('data-fav-surah'), 10);
          toggleFavoriteSurah(sid);
          renderRows();
          return;
        }
        const row = ev.target && ev.target.closest ? ev.target.closest('[data-open-surah]') : null;
        if (row) {
          haptic('light');
          openSurahOrAyahInPreferredMode(parseInt(row.getAttribute('data-open-surah'), 10), 1);
        }
      });
      listHost.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        const row = ev.target && ev.target.closest ? ev.target.closest('[data-open-surah]') : null;
        if (!row || (ev.target && ev.target.closest('[data-fav-surah]'))) return;
        ev.preventDefault();
        openSurahOrAyahInPreferredMode(parseInt(row.getAttribute('data-open-surah'), 10), 1);
      });
    }

    let surahSearchTimer = null;
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        rt.surahSearch = searchInput.value;
        if (surahSearchTimer) clearTimeout(surahSearchTimer);
        surahSearchTimer = setTimeout(function () {
          surahSearchTimer = null;
          if (mounted) renderRows();
        }, 120);
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        rt.surahSearch = '';
        if (searchInput) { searchInput.value = ''; searchInput.focus(); }
        renderRows();
      });
    }
    if (micBtn && eng) {
      micBtn.addEventListener('click', function () {
        eng.startVoiceQuranSearch(micBtn);
      });
    }
    if (langBtn && eng) {
      langBtn.addEventListener('click', function () {
        const order = ['ar-SA', 'en-US', 'ur-PK'];
        const cur = eng.getVoiceLang();
        const next = order[(order.indexOf(cur) + 1) % order.length];
        eng.setVoiceLang(next);
        langBtn.textContent = voiceShortMap[next] || 'عربي';
        langBtn.classList.toggle('is-ur', next === 'ur-PK');
      });
    }
    if (showVoiceSearch && eng && typeof eng.setVoiceCallback === 'function') {
      eng.setVoiceCallback(function (bestQ) {
        if (!mounted) return;
        const spoken = String(bestQ || '').trim();
        if (!spoken) return;
        rt.surahSearch = spoken;
        if (searchInput) searchInput.value = spoken;
        renderRows();
      });
    }

    container.querySelectorAll('[data-sf]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        rt.surahFilter = chip.getAttribute('data-sf');
        container.querySelectorAll('[data-sf]').forEach(function (c) {
          const on = c === chip;
          c.classList.toggle('active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        renderRows();
      });
    });

    renderRows();

    return function () {
      mounted = false;
      if (surahSearchTimer) { clearTimeout(surahSearchTimer); surahSearchTimer = null; }
      if (eng) {
        if (typeof eng.setVoiceCallback === 'function') eng.setVoiceCallback(null);
        if (typeof eng.stopVoiceSearch === 'function') eng.stopVoiceSearch(false);
      }
    };
  }

  /* ------------------------------------------------------------------------
     4. Paras / Juz, 7 Manzils & 14 Hanafi Sajdahs ('quran-paras')
     ------------------------------------------------------------------------ */
  function renderParasView(container, params) {
    ensureModuleStyles();
    rt.currentView = 'quran-paras';
    if (params && params.tab) rt.parasTab = params.tab;
    setTopbar({
      title: fmTitle('quran_paras', 'Paras & Juz', 'پارے اور منازل'),
      productKey: 'quran',
      showSearch: false
    });

    const tabs = fmOrder([
      { fid: 'paras_tab_juz', id: 'paras', en: '30 Paras', ur: '۳۰ پارے' },
      { fid: 'paras_tab_manzils', id: 'manzils', en: '7 Manzils', ur: '۷ منازل' },
      { fid: 'paras_tab_sajdahs', id: 'sajdahs', en: '14 Sajdahs', ur: '۱۴ سجدات' },
      { fid: 'paras_tab_page_jump', id: 'pagejump', en: 'Page Jump', ur: 'صفحہ' }
    ], 'fid');

    if (!tabs.length) {
      container.innerHTML =
        '<div class="ae-q-wrap">' +
          '<div class="aeq-card aeq-muted" style="text-align:center;padding:28px 16px;">' +
            esc(L('No options are currently available in this section.', 'اس حصے میں فی الحال کوئی اختیار دستیاب نہیں ہے۔')) +
          '</div>' +
        '</div>';
      return;
    }
    if (!tabs.some(function (t) { return t.id === rt.parasTab; })) {
      rt.parasTab = tabs[0].id;
    }

    container.innerHTML =
      '<div class="ae-q-wrap">' +
        '<div class="aeq-seg" style="margin-bottom:12px;">' +
          tabs.map(function (t) {
            return '<button type="button" class="aeq-seg-btn' + (rt.parasTab === t.id ? ' active' : '') + '" data-ptab="' + t.id + '" aria-pressed="' + (rt.parasTab === t.id) + '">' + esc(fmTitle(t.fid, t.en, t.ur)) + '</button>';
          }).join('') +
        '</div>' +
        '<div id="ae-paras-body"></div>' +
      '</div>';

    const body = container.querySelector('#ae-paras-body');

    function renderTab() {
      if (!body) return;
      if (rt.parasTab === 'paras') {
        const mParas = (global.MUSHAF15_INDOPAK && global.MUSHAF15_INDOPAK.paras) || [];
        const jMeta = (global.QURAN_META && global.QURAN_META.juz) || [];
        body.innerHTML = mParas.map(function (p, idx) {
          const pNum = p[0], startPage = p[1], arName = p[2], enName = p[3], sId = p[4], aNum = p[5];
          const jm = jMeta[idx] || {};
          const sm = getSurahMeta(sId);
          return '<div class="aeq-surah-row" role="button" tabindex="0" data-open-page="' + startPage + '" data-open-s="' + sId + '" data-open-a="' + aNum + '">' +
            '<div class="aeq-star-badge">' + STAR_BADGE_SVG + '<span>' + pNum + '</span></div>' +
            '<div class="aeq-surah-meta">' +
              '<div class="aeq-surah-name' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Para ' + pNum + ': ' + enName, 'پارہ ' + pNum + ': ' + (jm.name_ur || enName))) + '</div>' +
              '<div class="aeq-surah-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(isUr() ? sm.name_ur : sm.name_en) + ' <bdi dir="ltr">' + sId + ':' + aNum + '</bdi> · ' + esc(L('p.', 'ص ') + startPage) + '</div>' +
            '</div>' +
            '<div class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:1.25rem;flex:0 0 auto;">' + esc(arName) + '</div>' +
          '</div>';
        }).join('');
        body.querySelectorAll('[data-open-page]').forEach(function (row) {
          row.addEventListener('click', function () {
            haptic('light');
            const pg = parseInt(row.getAttribute('data-open-page'), 10);
            const s = parseInt(row.getAttribute('data-open-s'), 10);
            const a = parseInt(row.getAttribute('data-open-a'), 10);
            if (getQState().mode === 'mushaf15') {
              getAE().navigate('quran-mushaf', { page: pg });
            } else {
              getAE().navigate('quran-reader', { surah: s, ayah: a, mode: getQState().mode });
            }
          });
        });
        return;
      }

      if (rt.parasTab === 'manzils') {
        body.innerHTML =
          '<div class="aeq-card aeq-card-emerald" style="font-size:0.86rem;">' +
            esc(L('Complete the entire Holy Qur\'an in 7 days by reciting one Manzil daily.', 'روزانہ ایک منزل تلاوت کر کے سات دنوں میں پورا قرآنِ مجید مکمل کریں۔')) +
          '</div>' +
          MANZILS_BASE.map(function (mz) {
            const pg = getSurahStartPage(mz.startS);
            return '<div class="aeq-surah-row" role="button" tabindex="0" data-mz-page="' + pg + '" data-mz-s="' + mz.startS + '">' +
              '<div class="aeq-star-badge">' + STAR_BADGE_SVG + '<span>' + mz.num + '</span></div>' +
              '<div class="aeq-surah-meta">' +
                '<div class="aeq-surah-name">' + esc(L('Manzil ' + mz.num + ' · ' + mz.dayEn, 'منزل ' + mz.num + ' · ' + mz.dayUr)) + '</div>' +
                '<div class="aeq-surah-sub">' + esc(L(mz.rangeEn, mz.rangeUr) + ' · ' + L('Starts p.' + pg, 'آغاز ص ' + pg)) + '</div>' +
              '</div>' +
              '<span class="material-symbols-rounded aeq-muted" aria-hidden="true">chevron_right</span>' +
            '</div>';
          }).join('');
        body.querySelectorAll('[data-mz-page]').forEach(function (row) {
          row.addEventListener('click', function () {
            haptic('light');
            const pg = parseInt(row.getAttribute('data-mz-page'), 10);
            const s = parseInt(row.getAttribute('data-mz-s'), 10);
            if (getQState().mode === 'mushaf15') getAE().navigate('quran-mushaf', { page: pg });
            else getAE().navigate('quran-reader', { surah: s, ayah: 1, mode: getQState().mode });
          });
        });
        return;
      }

      if (rt.parasTab === 'sajdahs') {
        const list = getHanafiSajdahs();
        body.innerHTML =
          '<div class="aeq-card aeq-card-accent">' +
            '<div style="font-weight:700;margin-bottom:4px;">' + esc(L('14 Sajdah-e-Tilawah Ayahs (Hanafi)', '۱۴ آیاتِ سجدۂ تلاوت (حنفی)')) + '</div>' +
            '<div class="aeq-muted" style="font-size:0.84rem;margin-bottom:8px;">' + esc(L('In Hanafi Fiqh, Sajdah-e-Tilawah is Wajib upon reciting or hearing any of these 14 Ayahs.', 'فقہ حنفی میں ان ۱۴ آیات کی تلاوت کرنے یا سننے پر سجدۂ تلاوت واجب ہے۔')) + '</div>' +
            '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:1.35rem;line-height:2;margin-bottom:6px;">' + SAJDAH_DUA_AR + '</div>' +
            '<div class="' + (isUr() ? 'ae-ur' : 'aeq-muted') + '" style="font-size:0.86rem;">' + esc(L(SAJDAH_DUA_EN, SAJDAH_DUA_UR)) + '</div>' +
          '</div>' +
          list.map(function (sj) {
            const sm = getSurahMeta(sj.s);
            return '<div class="aeq-surah-row" role="button" tabindex="0" data-sj-p="' + sj.page + '" data-sj-s="' + sj.s + '" data-sj-a="' + sj.a + '">' +
              '<div class="aeq-star-badge">' + STAR_BADGE_SVG + '<span>' + sj.num + '</span></div>' +
              '<div class="aeq-surah-meta">' +
                '<div class="aeq-surah-name' + (isUr() ? ' ae-ur' : '') + '">' + esc(isUr() ? sm.name_ur : sm.name_en) + ' · <bdi dir="ltr">' + esc(sj.vk) + '</bdi></div>' +
                '<div class="aeq-surah-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('15-Line p.' + sj.page + ' · Line ' + sj.line, '۱۵ سطری ص ' + sj.page + ' · سطر ' + sj.line)) + '</div>' +
              '</div>' +
              '<span class="ae-ar aeq-accent" lang="ar" dir="rtl" style="font-size:1.2rem;flex:0 0 auto;">۩ سَجْدَةٌ</span>' +
            '</div>';
          }).join('');
        body.querySelectorAll('[data-sj-p]').forEach(function (row) {
          row.addEventListener('click', function () {
            haptic('light');
            const pg = parseInt(row.getAttribute('data-sj-p'), 10);
            const s = parseInt(row.getAttribute('data-sj-s'), 10);
            const a = parseInt(row.getAttribute('data-sj-a'), 10);
            if (getQState().mode === 'mushaf15') getAE().navigate('quran-mushaf', { page: pg });
            else getAE().navigate('quran-reader', { surah: s, ayah: a, mode: getQState().mode });
          });
        });
        return;
      }

      if (rt.parasTab !== 'pagejump') return;
      const curPage = getQState().lastPage || 1;
      body.innerHTML =
        '<div class="aeq-card">' +
          '<div style="font-weight:700;margin-bottom:8px;">' + esc(L('Jump to 15-Line Mushaf Page (1-610)', '۱۵ سطری مصحف کے کسی بھی صفحے پر جائیں (۱ تا ۶۱۰)')) + '</div>' +
          '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;">' +
            '<input type="number" id="ae-pj-input" class="ae-input" style="flex:1;" min="1" max="610" value="' + curPage + '" aria-label="Mushaf Page Number">' +
            '<button type="button" class="ae-btn ae-btn-emerald" id="ae-pj-go">' + esc(L('Open Page', 'صفحہ کھولیں')) + '</button>' +
          '</div>' +
          '<input type="range" id="ae-pj-range" class="ae-range" min="1" max="610" value="' + curPage + '" aria-label="Page Slider">' +
          '<div id="ae-pj-preview" class="aeq-muted" style="font-size:0.86rem;margin-top:6px;"></div>' +
        '</div>';

      const inp = body.querySelector('#ae-pj-input');
      const rng = body.querySelector('#ae-pj-range');
      const prv = body.querySelector('#ae-pj-preview');
      function updatePreview(pVal) {
        const p = Math.max(1, Math.min(610, parseInt(pVal, 10) || 1));
        const spec = global.MUSHAF15_INDOPAK && global.MUSHAF15_INDOPAK.pages ? global.MUSHAF15_INDOPAK.pages[p - 1] : null;
        if (spec && prv) {
          const para = spec[0];
          const sNames = (spec[1] || []).map(function (id) { return isUr() ? getSurahMeta(id).name_ur : getSurahMeta(id).name_en; }).join(', ');
          prv.textContent = L('Page ' + p + ' · Para ' + para + ' · ' + sNames, 'صفحہ ' + p + ' · پارہ ' + para + ' · ' + sNames);
        }
      }
      updatePreview(curPage);
      if (inp) inp.addEventListener('input', function () { if (rng) rng.value = inp.value; updatePreview(inp.value); });
      if (rng) rng.addEventListener('input', function () { if (inp) inp.value = rng.value; updatePreview(rng.value); });
      const goBtn = body.querySelector('#ae-pj-go');
      if (goBtn) goBtn.addEventListener('click', function () {
        const p = Math.max(1, Math.min(610, parseInt(inp ? inp.value : curPage, 10) || 1));
        getAE().navigate('quran-mushaf', { page: p });
      });
    }

    container.querySelectorAll('[data-ptab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        rt.parasTab = btn.getAttribute('data-ptab');
        container.querySelectorAll('[data-ptab]').forEach(function (b) {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        renderTab();
      });
    });

    renderTab();
  }

  /* ------------------------------------------------------------------------
     5. Bulletproof Single-Line 15-Line IndoPak Mushaf ('quran-mushaf')
     ------------------------------------------------------------------------ */
  const MUSHAF_FILIGREE_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 16V4a2 2 0 0 1 2-2h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M6 12V6h6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="6" cy="6" r="1.6" fill="currentColor"/></svg>';
  const MUSHAF_MEDALLION_SVG = '<svg class="ae-m15-hdr-medallion" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5" stroke="currentColor" stroke-width="1.6"/><rect x="6" y="6" width="12" height="12" rx="1.5" transform="rotate(45 12 12)" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>';

  function buildMushafOrnamentHtml(pageNum, spanRows) {
    const spanStyle = spanRows > 1 ? (' style="grid-row:span ' + spanRows + ';"') : '';
    const cornersHtml =
      '<span class="ae-m15-orn-filigree tl" aria-hidden="true">' + MUSHAF_FILIGREE_SVG + '</span>' +
      '<span class="ae-m15-orn-filigree tr" aria-hidden="true">' + MUSHAF_FILIGREE_SVG + '</span>' +
      '<span class="ae-m15-orn-filigree bl" aria-hidden="true">' + MUSHAF_FILIGREE_SVG + '</span>' +
      '<span class="ae-m15-orn-filigree br" aria-hidden="true">' + MUSHAF_FILIGREE_SVG + '</span>';

    const ornDir = isUr() ? 'rtl' : 'ltr';
    if (pageNum === 1) {
      return '<div class="ae-m15-orn"' + spanStyle + '>' +
        '<div class="ae-m15-orn-inner" dir="' + ornDir + '">' + cornersHtml +
          '<div class="ae-m15-orn-badge" aria-hidden="true">' + STAR_BADGE_SVG + '<span>1</span></div>' +
          '<div class="aeq-accent' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.72rem;' + (isUr() ? '' : 'letter-spacing:0.06em;text-transform:uppercase;font-weight:700;') + '">' + esc(L('Holy Qur\'an', 'قرآنِ کریم')) + '</div>' +
          '<div class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:clamp(1.55rem,5.2vw,1.95rem);line-height:1.45;margin:1px 0;">سُوْرَةُ الْفَاتِحَةِ</div>' +
          '<div class="ae-m15-orn-rule" aria-hidden="true"><span class="ae-m15-orn-diamond"></span></div>' +
          '<div class="ae-m15-orn-pill' + (isUr() ? ' ae-ur' : '') + '">' + esc(L('Makki · 7 Ayahs · Para 1 (', 'مکی · ۷ آیات · پارہ ۱ (')) + '<span class="ae-ar" lang="ar" dir="rtl">الٓمّٓ</span>)</div>' +
        '</div>' +
      '</div>';
    }
    if (pageNum === 2) {
      return '<div class="ae-m15-orn"' + spanStyle + '>' +
        '<div class="ae-m15-orn-inner" dir="' + ornDir + '">' + cornersHtml +
          '<div class="aeq-accent' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.74rem;' + (isUr() ? '' : 'letter-spacing:0.05em;text-transform:uppercase;font-weight:700;') + '">' + esc(L('Para 1 · Alif-Laam-Meem', 'پارہ ۱ · الم')) + '</div>' +
          '<div class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:1.75rem;line-height:1.5;margin:4px 0;">الْقُرْاٰنُ الْكَرِیْمُ</div>' +
          '<div class="aeq-muted' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.78rem;">' + esc(L('Holy Qur\'an', 'قرآنِ کریم')) + '</div>' +
        '</div>' +
      '</div>';
    }
    return '<div class="ae-m15-orn"' + spanStyle + '>' +
      '<div class="ae-m15-orn-inner" dir="' + ornDir + '">' + cornersHtml +
        '<div class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:1.7rem;line-height:1.5;margin:4px 0;">صَدَقَ اللّٰهُ الْعَظِیْمُ</div>' +
        '<div class="aeq-muted' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.78rem;">' + esc(L('Completion of the Holy Qur\'an', 'تکمیلِ قرآنِ کریم')) + '</div>' +
      '</div>' +
    '</div>';
  }

  /* Batched Read/Write Typography Fitter (Maximum Big Font, 0 Wrapping, Zero Harakaat Collision) */
  function fitMushaf15Page(linesRoot) {
    if (!linesRoot || !linesRoot.isConnected) return;
    const boxW = linesRoot.clientWidth;
    const boxH = linesRoot.clientHeight;
    if (boxW < 80) return;

    const rowH = boxH > 0 ? (boxH / 15) : 0;
    const maxFsForHeight = rowH > 0 ? Math.max(11, Math.min(44, rowH * 0.64)) : 44;
    const minPageFs = rowH > 0 && rowH < 24 ? Math.max(10, rowH * 0.5) : 17;
    const ayahLines = Array.from(linesRoot.querySelectorAll('.ae-m15-line'));
    const zoomScale = Math.max(0.85, Math.min(1.36, rt.m15ZoomScale || 1));
    const baseFs = Math.min(maxFsForHeight, Math.max(minPageFs, Math.min(50, (boxW / 8.5) * zoomScale)));

    if (!ayahLines.length) {
      linesRoot.style.setProperty('--m15-fs', baseFs.toFixed(2) + 'px');
      rt.m15FittedFs = Math.round(baseFs);
      return;
    }

    function measureLineW(lineEl) {
      const kids = lineEl.children;
      let sum = 0;
      for (let k = 0; k < kids.length; k++) {
        sum += kids[k].getBoundingClientRect().width;
      }
      const cs = getComputedStyle(lineEl);
      const cssGap = parseFloat(cs.columnGap) || 0;
      const gapPx = Math.max(1.2, cssGap);
      const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      const minGap = kids.length > 1 ? (kids.length - 1) * gapPx : 0;
      const contentW = sum + minGap + padX;
      // Only include scrollWidth when it genuinely overflows clientWidth (> +1px)
      const overflowSw = lineEl.scrollWidth > lineEl.clientWidth + 1 ? lineEl.scrollWidth : 0;
      return Math.max(contentW, overflowSw);
    }

    // Pass 0 WRITE: set uniform base size and clear per-line overrides
    linesRoot.style.setProperty('--m15-fs', baseFs.toFixed(2) + 'px');
    for (let i = 0; i < ayahLines.length; i++) {
      ayahLines[i].style.fontSize = '';
      ayahLines[i].classList.remove('ae-m15-auto-centered');
    }

    // Pass 1 READ: measure true ink/content width ONLY (never scrollWidth)
    let maxOverflowRatio = 1;
    const pass1Ratios = new Array(ayahLines.length);
    for (let i = 0; i < ayahLines.length; i++) {
      const lineEl = ayahLines[i];
      const cw = lineEl.clientWidth - 2;
      const sw = measureLineW(lineEl);
      const r = (cw > 0 && sw > cw) ? (sw / cw) : 1;
      pass1Ratios[i] = r;
      if (r > maxOverflowRatio) maxOverflowRatio = r;
    }

    // Pass 1 WRITE: harmonious page font size + per-line direct fit ONLY for denser lines
    const uniformDrop = Math.min(Math.max(1, maxOverflowRatio), 1.35);
    const pageFs = Math.min(maxFsForHeight, Math.max(minPageFs, baseFs / uniformDrop));
    linesRoot.style.setProperty('--m15-fs', pageFs.toFixed(2) + 'px');

    const lineFs = new Array(ayahLines.length).fill(pageFs);
    const minDirectFs = Math.max(rowH > 0 && rowH < 24 ? 9.5 : 14, pageFs * 0.78);
    for (let i = 0; i < ayahLines.length; i++) {
      if (pass1Ratios[i] > uniformDrop) {
        const directFs = Math.min(maxFsForHeight, Math.max(minDirectFs, (baseFs / pass1Ratios[i]) * 0.985));
        if (directFs < pageFs - 0.1) {
          lineFs[i] = directFs;
          ayahLines[i].style.fontSize = directFs.toFixed(2) + 'px';
        }
      }
    }

    // Pass 2 SAFETY TRIM (up to 3 passes ONLY on lines where measureLineW > cw + 0.5)
    for (let trim = 0; trim < 3; trim++) {
      const updates = [];
      for (let i = 0; i < ayahLines.length; i++) {
        const lineEl = ayahLines[i];
        const cw = lineEl.clientWidth - 2;
        if (cw <= 0) continue;
        const sw = measureLineW(lineEl);
        if (sw > cw + 0.5) {
          const nextFs = Math.max(13, lineFs[i] * (cw / sw) * 0.988);
          if (nextFs < lineFs[i] - 0.04) {
            updates.push([i, nextFs]);
          }
        }
      }
      if (!updates.length) break;
      for (let u = 0; u < updates.length; u++) {
        const idx = updates[u][0];
        const nextFs = updates[u][1];
        lineFs[idx] = nextFs;
        ayahLines[idx].style.fontSize = nextFs.toFixed(2) + 'px';
      }
    }

    // Auto-center short closing Surah lines
    const toCenter = [];
    for (let i = 0; i < ayahLines.length; i++) {
      const lineEl = ayahLines[i];
      if (lineEl.getAttribute('data-surah-end') === '1' && !lineEl.classList.contains('ae-m15-centered')) {
        const cw = lineEl.clientWidth - 2;
        const sw = measureLineW(lineEl);
        if (cw > 0 && sw > 0 && sw < cw * 0.72) toCenter.push(lineEl);
      }
    }
    for (let c = 0; c < toCenter.length; c++) {
      toCenter[c].classList.add('ae-m15-centered', 'ae-m15-auto-centered');
    }

    let minLineFs = pageFs;
    for (let i = 0; i < lineFs.length; i++) {
      if (lineFs[i] < minLineFs) minLineFs = lineFs[i];
    }
    rt.m15FittedFs = Math.round(minLineFs);
  }

  function syncM15NormalSuggest() {
    const bar = document.getElementById('ae-m15-normal-suggest');
    if (!bar) return;
    if (!fmVis('quran_reader')) {
      bar.hidden = true;
      return;
    }
    const squeezed = rt.m15FittedFs > 0 && rt.m15FittedFs < 15;
    const show = Boolean(rt.m15SuggestForced || (squeezed && !rt.m15SuggestDismissed));
    bar.hidden = !show;
    const txt = bar.querySelector('.ae-m15-suggest-txt');
    if (txt) {
      txt.textContent = L(
        'For larger text, switch to Normal view.',
        'بڑے خط کے لیے نارمل انداز اختیار کریں۔'
      );
    }
  }

  function ensureM15ResizeListener() {
    if (rt.m15ResizeBound) return;
    rt.m15ResizeBound = true;
    const scheduleRefit = function () {
      if (rt.currentView !== 'quran-mushaf') return;
      if (rt.m15ResizeRaf) cancelAnimationFrame(rt.m15ResizeRaf);
      rt.m15ResizeRaf = requestAnimationFrame(function () {
        const linesRoot = document.querySelector('#ae-m15-canvas .ae-m15-lines');
        if (linesRoot) {
          fitMushaf15Page(linesRoot);
          syncM15NormalSuggest();
        }
      });
    };
    global.addEventListener('resize', scheduleRefit);
    if (document.fonts && typeof document.fonts.addEventListener === 'function') {
      document.fonts.addEventListener('loadingdone', scheduleRefit);
    }
  }

  function openMushafAyahQuickSheet(sId, ayahNum, verseObj) {
    const sm = getSurahMeta(sId);
    const vk = sId + ':' + ayahNum;
    const bm = isBookmarked(vk);
    const note = getNoteText(vk);
    const wbwStripHtml = (verseObj && Array.isArray(verseObj.words) && verseObj.words.length)
      ? '<div class="aeq-muted" style="font-size:0.72rem;font-weight:700;margin-bottom:4px;">' + esc(L('Word by Word (Tap any word to listen)', 'لفظ بلفظ (سننے کے لیے کسی لفظ پر ٹیپ کریں)')) + '</div>' +
        '<div class="aeq-qs-wbw-strip" lang="ar" dir="rtl">' +
          verseObj.words.map(function (w, idx) {
            return '<button type="button" class="aeq-qs-wbw-chip" data-qs-wbw-wi="' + idx + '">' +
              '<span class="ae-ar" style="font-size:1.35rem;line-height:1.5;">' + esc(w.ar || '') + '</span>' +
              (w.en ? '<span style="font-size:0.68rem;color:var(--text-muted);direction:ltr;line-height:1.2;">' + esc(cleanText(w.en)) + '</span>' : '') +
              (w.ur ? '<span class="ae-ur" lang="ur" dir="rtl" style="font-size:0.84rem;line-height:1.85;">' + esc(w.ur) + '</span>' : '') +
            '</button>';
          }).join('') +
        '</div>'
      : '';
    const canMaPlay = (rt.currentView !== 'quran-mushaf' || fmVis('mushaf_audio')) && (rt.currentView !== 'quran-reader' || fmVis('reader_audio'));
    const canMaRange = (rt.currentView !== 'quran-mushaf' || fmVis('mushaf_range_select')) && (rt.currentView !== 'quran-reader' || fmVis('reader_range_select'));
    const canMaBm = fmVis('reader_act_bookmark');
    const canMaNote = fmVis('reader_act_note');
    const canMaCopy = fmVis('reader_act_copy');
    const canMaShare = fmVis('reader_act_share');
    const canMaTafsir = fmVis('quran_tafsir');
    const canMaStudy = fmVis('quran_reader');
    const html =
      '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:clamp(22px,calc(var(--arabic-fs,30px) * 0.85),40px);line-height:2;text-align:right;margin-bottom:10px;">' + esc(stripPUA(verseObj ? verseObj.arabic : '')) + '</div>' +
      wbwStripHtml +
      (verseObj && verseObj.trans_en ? '<div class="ae-trans-en aeq-trans-en" style="margin-bottom:8px;">' + esc(cleanText(verseObj.trans_en)) + '</div>' : '') +
      (verseObj && verseObj.trans_ur ? '<div class="ae-trans-ur aeq-trans-ur" lang="ur" dir="rtl" style="margin-bottom:10px;">' + esc(verseObj.trans_ur) + '</div>' : '') +
      (note ? '<div class="aeq-card aeq-card-accent" style="padding:8px 10px;font-size:0.84rem;margin-bottom:10px;"><strong>' + esc(L('Note: ', 'نوٹ: ')) + '</strong>' + esc(note) + '</div>' : '') +
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">' +
        (canMaPlay
          ? '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-ma-play"><span class="material-symbols-rounded" aria-hidden="true">play_arrow</span><span>' + esc(L('Play Ayah', 'تلاوت سنیں')) + '</span></button>'
          : '') +
        (canMaBm ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-ma-bm"><span class="material-symbols-rounded" aria-hidden="true">' + (bm ? 'bookmark' : 'bookmark_border') + '</span><span>' + esc(bm ? L('Bookmarked', 'محفوظ ہے') : L('Bookmark', 'نشانی')) + '</span></button>' : '') +
        (canMaNote ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-ma-note"><span class="material-symbols-rounded" aria-hidden="true">edit_note</span><span>' + esc(note ? L('Edit Note', 'نوٹ ترمیم') : L('Add Note', 'نوٹ لکھیں')) + '</span></button>' : '') +
        (canMaCopy ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-ma-copy"><span class="material-symbols-rounded" aria-hidden="true">content_copy</span><span>' + esc(L('Copy Text', 'کاپی کریں')) + '</span></button>' : '') +
        (canMaShare ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-ma-share-card"><span class="material-symbols-rounded" aria-hidden="true">share</span><span>' + esc(L('Share Ayah', 'آیت شیئر کریں')) + '</span></button>' : '') +
        (canMaTafsir ? '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" id="ae-ma-tafsir"><span class="material-symbols-rounded" aria-hidden="true">menu_book</span><span>' + esc(L('Tafsir', 'تفسیر')) + '</span></button>' : '') +
        (canMaRange
          ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-ma-select-range"><span class="material-symbols-rounded" aria-hidden="true">checklist</span><span>' + esc(L('Select Range', 'آیات منتخب کریں')) + '</span></button>'
          : '') +
        (canMaStudy ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-ma-study"><span class="material-symbols-rounded" aria-hidden="true">translate</span><span>' + esc(L('Word by Word', 'لفظ بلفظ')) + '</span></button>' : '') +
      '</div>';

    openSheet((isUr() ? sm.name_ur : sm.name_en) + ' · ' + vk, html, function (b) {
      const root = b || document.getElementById('ae-sheet-body');
      if (!root) return;
      root.querySelectorAll('[data-qs-wbw-wi]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          if (!canMaPlay) return;
          haptic('light');
          playWordAudio(sId, ayahNum, parseInt(chip.getAttribute('data-qs-wbw-wi'), 10), chip);
        });
      });
      const maPlayBtn = root.querySelector('#ae-ma-play');
      if (maPlayBtn) {
        maPlayBtn.addEventListener('click', function () {
          closeSheet();
          playAyahFromSurah(sId, ayahNum, sm.verses);
        });
      }
      const maBmBtn = root.querySelector('#ae-ma-bm');
      if (maBmBtn) {
        maBmBtn.addEventListener('click', function () {
          const added = toggleBookmark(sId, ayahNum, verseObj ? verseObj.arabic : '');
          document.querySelectorAll('[data-end-s="' + sId + '"][data-end-a="' + ayahNum + '"], .aeq-normal-ayah[data-vk="' + vk + '"] .aeq-normal-end').forEach(function (el) {
            el.classList.toggle('is-bm', added);
          });
          const rdBmBtn = document.getElementById('ae-rd-bm');
          const curDockVk = rt.playingVk || (rdBmBtn && rdBmBtn.getAttribute('data-bm-vk')) || '';
          if (rdBmBtn && curDockVk === vk) {
            rdBmBtn.classList.toggle('is-bm', added);
            rdBmBtn.setAttribute('aria-pressed', String(added));
            const ic = rdBmBtn.querySelector('.material-symbols-rounded');
            if (ic) ic.textContent = added ? 'bookmark' : 'bookmark_border';
          }
          closeSheet();
        });
      }
      const maNoteBtn = root.querySelector('#ae-ma-note');
      if (maNoteBtn) {
        maNoteBtn.addEventListener('click', function () {
          closeSheet();
          openNoteEditorSheet(sId, ayahNum);
        });
      }
      const maCopyBtn = root.querySelector('#ae-ma-copy');
      if (maCopyBtn) {
        maCopyBtn.addEventListener('click', function () {
          const txt = stripPUA(verseObj ? verseObj.arabic : '') + '\n' + cleanText(verseObj ? verseObj.trans_en : '') + '\n[' + sm.name_en + ' ' + vk + ']';
          copyText(txt, L('Ayah copied', 'آیت کاپی ہو گئی'));
          closeSheet();
        });
      }
      const shareCardBtn = root.querySelector('#ae-ma-share-card');
      if (shareCardBtn) {
        shareCardBtn.addEventListener('click', function () {
          closeSheet();
          shareAyahCalligraphyCard(sId, ayahNum, verseObj);
        });
      }
      const maTafsirBtn = root.querySelector('#ae-ma-tafsir');
      if (maTafsirBtn) {
        maTafsirBtn.addEventListener('click', function () {
          closeSheet();
          getAE().navigate('quran-tafsir', { surah: sId, ayah: ayahNum, tab: 'tafsir' });
        });
      }
      const selRangeBtn = root.querySelector('#ae-ma-select-range');
      if (selRangeBtn) {
        selRangeBtn.addEventListener('click', function () {
          closeSheet();
          haptic('light');
          startRangeSelection(sId, ayahNum);
        });
      }
      const maStudyBtn = root.querySelector('#ae-ma-study');
      if (maStudyBtn) {
        maStudyBtn.addEventListener('click', function () {
          closeSheet();
          const curQ = getQState();
          curQ.mode = 'wbw';
          saveState();
          getAE().navigate('quran-reader', { surah: sId, ayah: ayahNum, mode: 'wbw' });
        });
      }
    });
  }

  function openMushafPageJumpSheet(currentPage) {
    const html =
      '<div class="aeq-sheet-group">' +
        '<div class="aeq-sheet-label"><span>' + esc(L('Go to Page (1-610)', 'صفحہ نمبر (۱ تا ۶۱۰)')) + '</span><strong id="ae-mpj-lbl" class="aeq-accent">p.' + currentPage + '</strong></div>' +
        '<div style="display:flex;gap:8px;margin-bottom:10px;">' +
          '<input type="number" id="ae-mpj-num" class="ae-input" style="flex:1;" min="1" max="610" value="' + currentPage + '">' +
          '<button type="button" class="ae-btn ae-btn-emerald" id="ae-mpj-go">' + esc(L('Go', 'جائیں')) + '</button>' +
        '</div>' +
        '<input type="range" id="ae-mpj-rng" class="ae-range" min="1" max="610" value="' + currentPage + '">' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        [1, 22, 106, 208, 294, 440, 562, 582, 610].map(function (pg) {
          return '<button type="button" class="aeq-chip" data-quick-pg="' + pg + '">p.' + pg + '</button>';
        }).join('') +
      '</div>';

    openSheet(L('Jump to Mushaf Page', 'مصحف صفحہ پر جائیں'), html, function (b) {
      const root = b || document.getElementById('ae-sheet-body');
      if (!root) return;
      const num = root.querySelector('#ae-mpj-num');
      const rng = root.querySelector('#ae-mpj-rng');
      const lbl = root.querySelector('#ae-mpj-lbl');
      function sync(v) {
        const p = Math.max(1, Math.min(610, parseInt(v, 10) || 1));
        if (lbl) lbl.textContent = 'p.' + p;
      }
      num.addEventListener('input', function () { rng.value = num.value; sync(num.value); });
      rng.addEventListener('input', function () { num.value = rng.value; sync(rng.value); });
      root.querySelector('#ae-mpj-go').addEventListener('click', function () {
        const p = Math.max(1, Math.min(610, parseInt(num.value, 10) || 1));
        closeSheet();
        getAE().navigate('quran-mushaf', { page: p }, { replace: true });
      });
      root.querySelectorAll('[data-quick-pg]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          closeSheet();
          getAE().navigate('quran-mushaf', { page: parseInt(btn.getAttribute('data-quick-pg'), 10) }, { replace: true });
        });
      });
    });
  }

  function enterMushafFullscreen() {
    document.documentElement.classList.add('ae-m15-fullscreen');
    if (!rt.m15ImmersiveActive) {
      rt.m15ImmersiveActive = true;
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.setImmersiveFullscreen === 'function') {
          global.AndroidBridge.setImmersiveFullscreen(true);
        }
      } catch (_) {}
    }
  }

  function exitMushafFullscreen(opts) {
    document.documentElement.classList.remove('ae-m15-fullscreen', 'ae-m15-hud-hidden');
    document.body.classList.remove('ae-chrome-hidden');
    const hadFsHist = Boolean(rt.mushafFullscreenHistPushed);
    rt.mushafChromeHidden = false;
    rt.mushafFullscreenHistPushed = false;
    if (hadFsHist && opts && opts.unwindHistory === true) {
      const aeFs = getAE();
      if (aeFs && typeof aeFs.popHistoryStep === 'function') aeFs.popHistoryStep(1);
    }
    if (rt.m15ResizeObs) {
      try { rt.m15ResizeObs.disconnect(); } catch (_) {}
      rt.m15ResizeObs = null;
    }
    if (rt.m15ImmersiveActive) {
      rt.m15ImmersiveActive = false;
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.setImmersiveFullscreen === 'function') {
          global.AndroidBridge.setImmersiveFullscreen(false);
        }
      } catch (_) {}
    }
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(function () {});
      }
    } catch (_) {}
  }

  function toggleWebFullscreen() {
    try {
      const docEl = document.documentElement;
      if (document.fullscreenElement) {
        if (typeof document.exitFullscreen === 'function') {
          document.exitFullscreen().catch(function () {});
        }
      } else if (docEl && typeof docEl.requestFullscreen === 'function') {
        docEl.requestFullscreen().catch(function () {});
      }
    } catch (_) {}
  }

  function scheduleM15Refit() {
    if (rt.currentView !== 'quran-mushaf') return;
    if (rt.m15ResizeRaf) cancelAnimationFrame(rt.m15ResizeRaf);
    rt.m15ResizeRaf = requestAnimationFrame(function () {
      const linesRoot = document.querySelector('#ae-m15-canvas .ae-m15-lines');
      if (linesRoot && linesRoot.isConnected) {
        fitMushaf15Page(linesRoot);
        syncM15NormalSuggest();
      }
    });
  }

  function setMushafChromeHidden(hidden, opts) {
    const next = Boolean(hidden);
    if (rt.mushafChromeHidden === next) return;
    rt.mushafChromeHidden = next;
    document.documentElement.classList.toggle('ae-m15-hud-hidden', rt.mushafChromeHidden);
    document.body.classList.toggle('ae-chrome-hidden', rt.mushafChromeHidden);
    const shellEl = document.querySelector('#ae-main .ae-m15-shell');
    if (shellEl) shellEl.classList.toggle('ae-m15-hud-hidden', rt.mushafChromeHidden);
    const AE = getAE();
    if (next) {
      if (!rt.mushafFullscreenHistPushed) {
        rt.mushafFullscreenHistPushed = true;
        if (AE && typeof AE.pushHistoryStep === 'function') AE.pushHistoryStep('mushaf-fs');
      }
    } else if (rt.mushafFullscreenHistPushed) {
      rt.mushafFullscreenHistPushed = false;
      if (!(opts && opts.silentHistory) && AE && typeof AE.popHistoryStep === 'function') AE.popHistoryStep(1);
    }
    scheduleM15Refit();
  }

  function renderMushafView(container, params) {
    ensureModuleStyles();
    ensureM15ResizeListener();
    detachPinchZoom();
    enterMushafFullscreen();
    if (rt.m15ResizeObs) {
      try { rt.m15ResizeObs.disconnect(); } catch (_) {}
      rt.m15ResizeObs = null;
    }
    const renderSeq = ++rt.m15RenderSeq;
    const AE0 = getAE();
    acquireQuranWakeLock();
    if (AE0 && typeof AE0.registerBackHandler === 'function') {
      AE0.registerBackHandler(function (fromPopState) {
        if (rt.autoScrollSpeedPanelOpen) {
          setAutoScrollSpeedPanelOpen(false);
          return true;
        }
        if (rt.rangeSel) {
          clearRangeSelection();
          return true;
        }
        if (rt.mushafChromeHidden) {
          if (fromPopState && !rt.mushafFullscreenHistPushed) return false;
          setMushafChromeHidden(false, { silentHistory: Boolean(fromPopState) });
          return true;
        }
        return false;
      });
    }
    if (!rt.autoScrollMushafAdvancing) {
      stopAutoScroll();
    }
    rt.currentView = 'quran-mushaf';
    const q = getQState();
    applyArabicFontSize(q.fontSize);
    applyArabicFontWeight(q.fontWeight);
    applyTajweedAttr(q.tajweed);

    const data = global.MUSHAF15_INDOPAK;
    if (!data || !Array.isArray(data.pages)) {
      rt.autoScrollMushafAdvancing = false;
      stopAutoScroll();
      container.innerHTML = '<div class="ae-q-wrap"><div class="aeq-card">' + esc(L('15-Line Mushaf data unavailable.', '۱۵ سطری مصحف ڈیٹا دستیاب نہیں۔')) + '</div></div>';
      return function cleanupMushafUnavailable() {
        const aeNow = getAE();
        const nextRoute = aeNow && aeNow.navStack && aeNow.navStack.length ? aeNow.navStack[aeNow.navStack.length - 1].route : '';
        if (nextRoute !== 'quran-mushaf') exitMushafFullscreen({ unwindHistory: false });
      };
    }

    let page = q.lastPage;
    if (params && params.page) {
      page = parseInt(params.page, 10);
    } else if (params && params.surah) {
      const sParam = parseInt(params.surah, 10) || 1;
      page = params.ayah ? findPageForAyah(sParam, parseInt(params.ayah, 10) || 1) : getSurahStartPage(sParam);
    }
    if (isNaN(page) || page < 1) page = 1;
    if (page > data.totalPages) page = data.totalPages;

    const pageSpec = data.pages[page - 1];
    const paraNum = pageSpec[0];
    const surahIds = pageSpec[1] || [1];
    const slots = pageSpec[2] || [];
    const reqSurah = (params && params.surah) ? parseInt(params.surah, 10) : 0;
    const reqAyah = (params && params.ayah) ? parseInt(params.ayah, 10) : 1;
    const firstAyah = (reqSurah && surahIds.includes(reqSurah))
      ? { s: reqSurah, a: Math.max(1, reqAyah || 1) }
      : getFirstAyahOnPage(page);

    q.lastPage = page;
    q.lastSurah = firstAyah.s;
    q.lastAyah = firstAyah.a;
    saveState();

    const primarySm = getSurahMeta((reqSurah && surahIds.includes(reqSurah)) ? reqSurah : (surahIds[0] || firstAyah.s));
    const shortSurahName = isUr() ? primarySm.name_ur : primarySm.name_en;
    setTopbar({
      title: shortSurahName + ' · p.' + page,
      productKey: 'quran',
      showSearch: false
    });

    container.innerHTML =
      '<div class="ae-m15-shell' + (rt.mushafChromeHidden ? ' ae-m15-hud-hidden' : '') + '">' +
        '<div style="flex:1 1 0;display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:0.9rem;">' +
          esc(L('Loading 15-Line Page ' + page + '...', 'صفحہ ' + page + ' لوڈ ہو رہا ہے...')) +
        '</div>' +
      '</div>';

    (async function loadAndRenderMushafPage() {
      const loadedMap = {};
      const AE = getAE();
      try {
        await Promise.all(surahIds.map(async function (sid) {
          if (typeof AE.loadSurah === 'function') {
            loadedMap[sid] = await AE.loadSurah(sid);
          } else if (global.SURAH_DATA && global.SURAH_DATA[sid]) {
            loadedMap[sid] = global.SURAH_DATA[sid];
          }
        }));
      } catch (_) {}

      if (rt.currentView !== 'quran-mushaf' || rt.m15RenderSeq !== renderSeq) return;

      const hasAnySurah = surahIds.some(function (sid) {
        return Boolean(loadedMap[sid] && Array.isArray(loadedMap[sid].verses) && loadedMap[sid].verses.length);
      });
      if (!hasAnySurah) {
        rt.autoScrollMushafAdvancing = false;
        stopAutoScroll();
        container.innerHTML =
          '<div class="ae-q-wrap" style="padding:18px;">' +
            '<div class="aeq-card" style="text-align:center;padding:24px 16px;">' +
              '<div style="font-weight:700;margin-bottom:8px;">' + esc(L('This Mushaf page is not saved offline yet.', 'یہ مصحف صفحہ ابھی آف لائن محفوظ نہیں ہے۔')) + '</div>' +
              '<div class="aeq-muted' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.86rem;margin-bottom:14px;">' + esc(L('Connect to the internet or download the Qur\'an pack in Offline Content.', 'انٹرنیٹ سے جڑیں یا آف لائن مواد میں قرآن پیک محفوظ کریں۔')) + '</div>' +
              '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
                '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-m15-retry-btn">' + esc(L('Retry', 'دوبارہ کوشش کریں')) + '</button>' +
                '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-m15-offline-btn">' + esc(L('Offline Content', 'آف لائن مواد')) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        const rBtn = container.querySelector('#ae-m15-retry-btn');
        if (rBtn) rBtn.addEventListener('click', function () { getAE().navigate('quran-mushaf', { page: page }, { replace: true }); });
        const oBtn = container.querySelector('#ae-m15-offline-btn');
        if (oBtn) oBtn.addEventListener('click', function () { getAE().navigate('settings-offline'); });
        return;
      }
      recordAutoKhatmProgress(page);

      const linesHtml = [];
      let i = 0;
      while (i < slots.length) {
        const sl = slots[i];
        if (sl === 'O') {
          let span = 0;
          while (i < slots.length && slots[i] === 'O') { i++; span++; }
          linesHtml.push(buildMushafOrnamentHtml(page, span));
          continue;
        }
        if (Array.isArray(sl) && sl[0] === 'H') {
          const sId = sl[1];
          const sm = getSurahMeta(sId);
          linesHtml.push(
            '<div class="ae-m15-hdr" data-surah="' + sId + '">' +
              '<span class="ae-m15-hdr-side">' + MUSHAF_MEDALLION_SVG + '<span class="ae-m15-hdr-meta' + (isUr() ? ' ae-ur" lang="ur" dir="rtl' : '" dir="ltr') + '">' + esc(sm.revelation === 'Medinan' ? L('Madani', 'مدنی') : L('Makki', 'مکی')) + '</span></span>' +
              '<span class="ae-m15-hdr-ar" lang="ar" dir="rtl">سُوْرَةُ ' + esc(sm.name_ar) + '</span>' +
              '<span class="ae-m15-hdr-side"><span class="ae-m15-hdr-meta' + (isUr() ? ' ae-ur" lang="ur" dir="rtl' : '" dir="ltr') + '">' + (isUr() ? ('<bdi dir="ltr">' + sm.verses + '</bdi> آیات') : (sm.verses + ' Ayahs')) + '</span>' + MUSHAF_MEDALLION_SVG + '</span>' +
            '</div>'
          );
          i++;
          continue;
        }
        if (sl === 'B') {
          const prevSlot = i > 0 ? slots[i - 1] : null;
          const isTawbah = Array.isArray(prevSlot) && prevSlot[0] === 'H' && prevSlot[1] === 9;
          if (!isTawbah) {
            linesHtml.push('<div class="ae-m15-bism" lang="ar" dir="rtl">' + BISMILLAH_AR + '</div>');
          }
          i++;
          continue;
        }
        if (Array.isArray(sl) && sl[0] === 'A') {
          const centered = sl[1] === 1;
          const segs = sl[2] || [];
          const tokens = [];
          let isSurahEnd = false;

          for (let si = 0; si < segs.length; si++) {
            const seg = segs[si];
            const sId = seg[0], aNum = seg[1], w0 = seg[2], w1 = seg[3], hasEnd = seg[4];
            const sData = loadedMap[sId];
            const vObj = sData && sData.verses ? sData.verses[aNum - 1] : null;
            if (!vObj || !Array.isArray(vObj.words)) continue;
            const wordHtmls = renderArabicWordsHtml(vObj.words, q.tajweed);
            const vk = sId + ':' + aNum;
            const playCls = rt.playingVk === vk ? ' is-playing' : '';
            const rngCls = isAyahInRangeSel(sId, aNum) ? ' ae-range-sel' : '';
            for (let wi = w0; wi <= w1; wi++) {
              if (wordHtmls[wi] != null) {
                tokens.push('<span class="ae-m15-tok' + playCls + rngCls + '" data-s="' + sId + '" data-a="' + aNum + '" data-wi="' + wi + '">' + wordHtmls[wi] + '</span>');
              }
            }
            if (hasEnd) {
              const endGlyph = vObj.end_icon || ('۝' + toArNum(aNum));
              const bmCls = isBookmarked(vk) ? ' is-bm' : '';
              tokens.push('<span class="ae-m15-end' + bmCls + playCls + rngCls + '" role="button" tabindex="0" data-end-s="' + sId + '" data-end-a="' + aNum + '" aria-label="Ayah ' + vk + ' options">' + esc(endGlyph) + '</span>');
              if (isSajdahVk(vk)) {
                tokens.push('<button type="button" class="ae-m15-saj" data-saj-vk="' + vk + '" aria-label="Sajdah-e-Tilawah Dua">۩</button>');
              }
              if (si === segs.length - 1 && aNum === getSurahMeta(sId).verses) {
                isSurahEnd = true;
              }
            }
          }
          linesHtml.push(
            '<div class="ae-m15-line' + (centered ? ' ae-m15-centered' : '') + '"' +
              (isSurahEnd ? ' data-surah-end="1"' : '') + ' lang="ar" dir="rtl">' +
              tokens.join('') +
            '</div>'
          );
          i++;
          continue;
        }
        i++;
      }

      const showAudio = fmVis('mushaf_audio');
      const showAutoScroll = fmVis('mushaf_autoscroll');
      const showRangeSelect = fmVis('mushaf_range_select');
      const showFullscreen = fmVis('mushaf_fullscreen');
      const showZoom = fmVis('mushaf_zoom');

      if (!showAutoScroll && rt.autoScrollRunning) stopAutoScroll();
      if (!showRangeSelect && rt.rangeSel) clearRangeSelection();
      if (!showFullscreen && rt.mushafChromeHidden) setMushafChromeHidden(false, { silentHistory: true });
      if (!showZoom) rt.m15ZoomScale = 1;

      const audioLbl = fmTitle('mushaf_audio', 'Play Reciter Audio', 'صفحہ تلاوت اور ہائی لائٹ');
      const autoScrollLbl = fmTitle('mushaf_autoscroll', 'Auto-Scroll', 'آٹو اسکرول');
      const rangeSelLbl = fmTitle('mushaf_range_select', 'Select Range', 'متعدد آیات کا انتخاب');
      const fullScreenLbl = fmTitle('mushaf_fullscreen', 'Fullscreen Mode', 'مکمل اسکرین موڈ');
      const zoomLbl = fmTitle('mushaf_zoom', 'Font Zoom Controls', 'خط زوم کنٹرولز');

      const hudCls = (showFullscreen && rt.mushafChromeHidden) ? ' ae-m15-hud-hidden' : '';
      const pageBmKey = firstAyah.s + ':' + firstAyah.a;
      const isPageBm = isBookmarked(pageBmKey);
      const canWebFs = !global.AndroidBridge && Boolean(document.fullscreenEnabled || document.documentElement.requestFullscreen);
      const pillLabel = isUr()
        ? ('پارہ ' + toArNum(paraNum) + ' · ' + shortSurahName + ' · ص ' + toArNum(page))
        : ('Para ' + paraNum + ' · ' + shortSurahName + ' · p.' + page);

      container.innerHTML =
        '<div class="ae-m15-shell' + hudCls + '" id="ae-m15-shell">' +
          '<div class="ae-m15-topbar" id="ae-m15-topbar">' +
            '<button type="button" class="ae-m15-tb-btn" id="ae-m15-back" aria-label="' + esc(L('Back', 'واپس')) + '"><span class="material-symbols-rounded" aria-hidden="true">arrow_back</span></button>' +
            '<button type="button" class="ae-m15-tb-pill' + (isUr() ? ' ae-ur" lang="ur" dir="rtl' : '') + '" id="ae-m15-page-btn" aria-label="' + esc(L('Jump to Page', 'صفحہ پر جائیں')) + '">' + esc(pillLabel) + '</button>' +
            '<div class="ae-m15-tb-actions">' +
              (showRangeSelect ? '<button type="button" class="ae-m15-tb-btn' + (rt.rangeSel ? ' active' : '') + '" id="ae-m15-select-btn" aria-pressed="' + (rt.rangeSel ? 'true' : 'false') + '" aria-label="' + esc(rangeSelLbl) + '" title="' + esc(rangeSelLbl) + '"><span class="material-symbols-rounded" aria-hidden="true">checklist</span></button>' : '') +
              '<button type="button" class="ae-m15-tb-btn" id="ae-m15-settings-btn" aria-label="' + esc(L('Quran Settings', 'قرآن ترتیبات')) + '"><span class="material-symbols-rounded" aria-hidden="true">tune</span></button>' +
              ((canWebFs && showFullscreen) ? '<button type="button" class="ae-m15-tb-btn" id="ae-m15-webfs-btn" aria-label="' + esc(fullScreenLbl) + '" title="' + esc(fullScreenLbl) + '"><span class="material-symbols-rounded" aria-hidden="true">open_in_full</span></button>' : '') +
              (showFullscreen ? '<button type="button" class="ae-m15-tb-btn" id="ae-m15-chrome-btn" aria-label="' + esc(fullScreenLbl) + '" title="' + esc(fullScreenLbl) + '"><span class="material-symbols-rounded" aria-hidden="true">fullscreen</span></button>' : '') +
            '</div>' +
          '</div>' +

          '<div class="ae-m15-suggest" id="ae-m15-normal-suggest" hidden>' +
            '<div class="ae-m15-suggest-txt' + (isUr() ? ' ae-ur' : '') + '"></div>' +
            '<div class="ae-m15-suggest-acts">' +
              '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" id="ae-m15-switch-normal">' + esc(L('Switch to Normal Reading', 'نارمل تلاوت موڈ')) + '</button>' +
              '<button type="button" class="aeq-act-btn" id="ae-m15-suggest-dismiss" aria-label="Dismiss suggestion" style="width:32px;height:32px;"><span class="material-symbols-rounded" aria-hidden="true">close</span></button>' +
            '</div>' +
          '</div>' +

          '<div class="ae-m15-canvas" id="ae-m15-canvas">' +
            '<span class="ae-m15-corner tl" aria-hidden="true">' + MUSHAF_FILIGREE_SVG + '</span>' +
            '<span class="ae-m15-corner tr" aria-hidden="true">' + MUSHAF_FILIGREE_SVG + '</span>' +
            '<span class="ae-m15-corner bl" aria-hidden="true">' + MUSHAF_FILIGREE_SVG + '</span>' +
            '<span class="ae-m15-corner br" aria-hidden="true">' + MUSHAF_FILIGREE_SVG + '</span>' +
            '<div class="ae-m15-inner">' +
              '<div class="ae-m15-lines">' + linesHtml.join('') + '</div>' +
            '</div>' +
          '</div>' +

          (showRangeSelect ? buildRangeActionBarHtml() : '') +

          '<div class="ae-m15-dock" id="ae-m15-dock" role="toolbar" aria-label="Mushaf Controls">' +
            (showAutoScroll ? '<div class="ae-m15-dwell-bar" id="ae-m15-dwell-bar" aria-hidden="true"></div>' : '') +
            '<button type="button" class="aeq-dock-btn" id="ae-m15-prev" data-m15-prev="" aria-label="Previous Page"' + (page <= 1 ? ' disabled' : '') + '><span class="material-symbols-rounded" aria-hidden="true">chevron_left</span></button>' +
            (showAudio ? '<button type="button" class="aeq-dock-btn primary' + (rt.playingVk ? ' is-playing' : '') + '" id="ae-m15-play-btn" aria-label="' + esc(audioLbl) + '" title="' + esc(audioLbl) + '"><span class="material-symbols-rounded" aria-hidden="true">' + (rt.playingVk ? 'pause' : 'play_arrow') + '</span></button>' : '') +
            (showAutoScroll ? (
              '<button type="button" class="aeq-dock-btn' + (rt.autoScrollRunning ? ' is-scrolling active' : '') + '" id="ae-m15-autoscroll" aria-pressed="' + (rt.autoScrollRunning ? 'true' : 'false') + '" aria-label="' + esc(autoScrollLbl) + '" title="' + esc(autoScrollLbl) + '"><span class="material-symbols-rounded" aria-hidden="true">' + (rt.autoScrollRunning ? 'pause' : 'south') + '</span></button>' +
              '<button type="button" class="ae-m15-as-speed' + (rt.autoScrollRunning ? ' show' : '') + '" id="ae-m15-as-speed" aria-controls="ae-as-speed-popover" aria-expanded="false" aria-label="' + esc(L('Adjust Scroll Speed', 'اسکرول کی رفتار')) + '">' + formatAutoScrollSpeed(q.autoScrollSpeed) + '</button>'
            ) : '') +
            '<button type="button" class="aeq-dock-btn' + (isPageBm ? ' is-bm' : '') + '" id="ae-m15-bm-btn" aria-label="Bookmark Page"><span class="material-symbols-rounded" aria-hidden="true">' + (isPageBm ? 'bookmark' : 'bookmark_border') + '</span></button>' +
            (showZoom ? (
              '<button type="button" class="aeq-dock-btn" id="ae-m15-zoom-out" aria-label="' + esc(L('Decrease Font', 'خط چھوٹا کریں')) + '" title="' + esc(zoomLbl) + '"><span class="material-symbols-rounded" aria-hidden="true">text_decrease</span></button>' +
              '<button type="button" class="aeq-dock-btn" id="ae-m15-zoom-in" aria-label="' + esc(L('Increase Font', 'خط بڑا کریں')) + '" title="' + esc(zoomLbl) + '"><span class="material-symbols-rounded" aria-hidden="true">text_increase</span></button>'
            ) : '') +
            (fmVis('quran_reader') ? (
              '<button type="button" class="aeq-dock-btn" data-q-mode="normal" id="ae-m15-to-normal" aria-label="' + esc(L('Switch to Normal Reading', 'نارمل تلاوت موڈ')) + '">' + esc(L('Normal', 'نارمل')) + '</button>' +
              '<button type="button" class="aeq-dock-btn" data-q-mode="wbw" id="ae-m15-to-wbw" aria-label="' + esc(L('Switch to Word by Word', 'لفظ بلفظ موڈ')) + '">' + esc(L('Words', 'لفظ بلفظ')) + '</button>'
            ) : '') +
            '<button type="button" class="aeq-dock-btn" id="ae-m15-next" data-m15-next="" aria-label="Next Page"' + (page >= 610 ? ' disabled' : '') + '><span class="material-symbols-rounded" aria-hidden="true">chevron_right</span></button>' +
          '</div>' +
        '</div>';

      const linesRoot = container.querySelector('#ae-m15-canvas .ae-m15-lines');
      const runFit = function () {
        if (rt.currentView !== 'quran-mushaf' || !linesRoot || !linesRoot.isConnected) return;
        fitMushaf15Page(linesRoot);
        syncM15NormalSuggest();
      };
      runFit();
      requestAnimationFrame(function () {
        // Re-assert Android immersive fullscreen after commit in case cold-boot landed directly here
        if (rt.currentView === 'quran-mushaf') {
          try {
            if (global.AndroidBridge && typeof global.AndroidBridge.setImmersiveFullscreen === 'function') {
              global.AndroidBridge.setImmersiveFullscreen(true);
            }
          } catch (_) {}
        }
        runFit();
      });
      setTimeout(runFit, 120);
      if (typeof ResizeObserver === 'function' && linesRoot) {
        rt.m15ResizeObs = new ResizeObserver(function () {
          scheduleM15Refit();
        });
        rt.m15ResizeObs.observe(linesRoot);
      }
      if (document.fonts) {
        if (typeof document.fonts.load === 'function') {
          document.fonts.load('400 24px "AlQuran Neo v5x1"').then(function () {
            requestAnimationFrame(runFit);
          }).catch(function () {});
        }
        if (document.fonts.ready) {
          document.fonts.ready.then(function () { requestAnimationFrame(runFit); }).catch(function () {});
        }
      }

      function toggleChrome() {
        setMushafChromeHidden(!rt.mushafChromeHidden);
      }

      function adjustZoom(delta) {
        const raw = (rt.m15ZoomScale || 1) + delta;
        const clamped = Math.max(0.85, Math.min(1.36, Math.round(raw * 100) / 100));
        if (raw > 1.32) {
          rt.m15SuggestDismissed = false;
          rt.m15SuggestForced = true;
        } else if (clamped < 1.20) {
          rt.m15SuggestForced = false;
        }
        rt.m15ZoomScale = clamped;
        runFit();
        toast(Math.round(clamped * 100) + '%');
      }

      function switchToNormalReading() {
        if (rt.mushafChromeHidden) setMushafChromeHidden(false);
        const curQ = getQState();
        curQ.mode = 'normal';
        curQ.trans = 'ar';
        curQ.translation = 'ar';
        curQ.lastSurah = firstAyah.s;
        curQ.lastAyah = firstAyah.a;
        saveState();
        haptic('light');
        getAE().navigate('quran-reader', { surah: firstAyah.s, ayah: firstAyah.a, mode: 'normal' }, { replace: true });
      }

      function switchToWbwReading() {
        if (rt.mushafChromeHidden) setMushafChromeHidden(false);
        const curQ = getQState();
        curQ.mode = 'wbw';
        curQ.lastSurah = firstAyah.s;
        curQ.lastAyah = firstAyah.a;
        saveState();
        haptic('light');
        getAE().navigate('quran-reader', { surah: firstAyah.s, ayah: firstAyah.a, mode: 'wbw' }, { replace: true });
      }

      // 3-Pulse Ayah Medallion Beacon (MyQuran parity) + Landing Highlight on explicit Ayah jump
      setTimeout(function () {
        if (rt.currentView !== 'quran-mushaf' || rt.m15RenderSeq !== renderSeq) return;

      const hasAnySurah = surahIds.some(function (sid) {
        return Boolean(loadedMap[sid] && Array.isArray(loadedMap[sid].verses) && loadedMap[sid].verses.length);
      });
      if (!hasAnySurah) {
        rt.autoScrollMushafAdvancing = false;
        stopAutoScroll();
        container.innerHTML =
          '<div class="ae-q-wrap" style="padding:18px;">' +
            '<div class="aeq-card" style="text-align:center;padding:24px 16px;">' +
              '<div style="font-weight:700;margin-bottom:8px;">' + esc(L('This Mushaf page is not saved offline yet.', 'یہ مصحف صفحہ ابھی آف لائن محفوظ نہیں ہے۔')) + '</div>' +
              '<div class="aeq-muted' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.86rem;margin-bottom:14px;">' + esc(L('Connect to the internet or download the Qur\'an pack in Offline Content.', 'انٹرنیٹ سے جڑیں یا آف لائن مواد میں قرآن پیک محفوظ کریں۔')) + '</div>' +
              '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
                '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-m15-retry-btn">' + esc(L('Retry', 'دوبارہ کوشش کریں')) + '</button>' +
                '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-m15-offline-btn">' + esc(L('Offline Content', 'آف لائن مواد')) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        const rBtn = container.querySelector('#ae-m15-retry-btn');
        if (rBtn) rBtn.addEventListener('click', function () { getAE().navigate('quran-mushaf', { page: page }, { replace: true }); });
        const oBtn = container.querySelector('#ae-m15-offline-btn');
        if (oBtn) oBtn.addEventListener('click', function () { getAE().navigate('settings-offline'); });
        return;
      }
      recordAutoKhatmProgress(page);
        const jumped = Boolean(reqSurah && surahIds.includes(reqSurah));
        const beaconTarget = jumped
          ? (container.querySelector('.ae-m15-end[data-end-s="' + reqSurah + '"][data-end-a="' + firstAyah.a + '"]') || container.querySelector('.ae-m15-end'))
          : container.querySelector('.ae-m15-end');
        if (beaconTarget) triggerAyahBeacon(beaconTarget);
        if (jumped) {
          const jumpTokens = container.querySelectorAll('.ae-m15-tok[data-s="' + reqSurah + '"][data-a="' + firstAyah.a + '"], .ae-m15-end[data-end-s="' + reqSurah + '"][data-end-a="' + firstAyah.a + '"]');
          if (jumpTokens.length) triggerLandingFlash(jumpTokens);
        }
      }, 140);

      document.documentElement.classList.toggle('ae-m15-hud-hidden', rt.mushafChromeHidden);
      document.body.classList.toggle('ae-chrome-hidden', rt.mushafChromeHidden);
      const canvas = container.querySelector('#ae-m15-canvas');

      if (canvas) {
        let lpTimer = null;
        let lpFired = false;
        const cancelLongPress = function () {
          if (lpTimer) {
            clearTimeout(lpTimer);
            lpTimer = null;
          }
        };

        canvas.addEventListener('contextmenu', function (ev) {
          if (ev.target && ev.target.closest('.ae-m15-tok, .ae-m15-end')) {
            ev.preventDefault();
          }
        });

        canvas.addEventListener('pointerdown', function (ev) {
          lpFired = false;
          cancelLongPress();
          if (!showRangeSelect) return;
          const hit = ev.target && ev.target.closest('.ae-m15-tok, .ae-m15-end');
          if (!hit) return;
          const sId = parseInt(hit.getAttribute('data-s') || hit.getAttribute('data-end-s'), 10);
          const aNum = parseInt(hit.getAttribute('data-a') || hit.getAttribute('data-end-a'), 10);
          if (!sId || !aNum) return;
          lpTimer = setTimeout(function () {
            lpTimer = null;
            lpFired = true;
            haptic('medium');
            startRangeSelection(sId, aNum);
          }, 420);
        }, { passive: true });
        canvas.addEventListener('pointerup', cancelLongPress, { passive: true });
        canvas.addEventListener('pointermove', cancelLongPress, { passive: true });
        canvas.addEventListener('pointercancel', cancelLongPress, { passive: true });

        canvas.addEventListener('click', function (ev) {
          clearAyahBeacon();
          if (lpFired) {
            lpFired = false;
            return;
          }
          if (showRangeSelect && rt.rangeSel) {
            const hit = ev.target && ev.target.closest('.ae-m15-tok, .ae-m15-end');
            if (hit) {
              ev.stopPropagation();
              const sId = parseInt(hit.getAttribute('data-s') || hit.getAttribute('data-end-s'), 10);
              const aNum = parseInt(hit.getAttribute('data-a') || hit.getAttribute('data-end-a'), 10);
              if (sId && aNum) {
                haptic('light');
                selectRangeAyah(sId, aNum);
              }
            }
            return;
          }
          const endEl = ev.target && ev.target.closest('[data-end-s]');
          if (endEl) {
            ev.stopPropagation();
            const sId = parseInt(endEl.getAttribute('data-end-s'), 10);
            const aNum = parseInt(endEl.getAttribute('data-end-a'), 10);
            const vObj = loadedMap[sId] && loadedMap[sId].verses ? loadedMap[sId].verses[aNum - 1] : null;
            openMushafAyahQuickSheet(sId, aNum, vObj);
            return;
          }
          if (ev.target && ev.target.closest('[data-saj-vk],button')) return;
          if (showFullscreen) toggleChrome();
        });

        let touchStartX = 0, touchStartY = 0, swipeCancelled = false;
        canvas.addEventListener('touchstart', function (ev) {
          if (ev.touches && ev.touches.length === 1) {
            swipeCancelled = false;
            touchStartX = ev.touches[0].clientX;
            touchStartY = ev.touches[0].clientY;
          } else {
            swipeCancelled = true;
          }
        }, { passive: true });
        canvas.addEventListener('touchend', function (ev) {
          if (swipeCancelled || rt.pinchActive || !ev.changedTouches || ev.changedTouches.length !== 1) return;
          const dx = ev.changedTouches[0].clientX - touchStartX;
          const dy = ev.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            if (dx > 0 && page < 610) getAE().navigate('quran-mushaf', { page: page + 1 }, { replace: true });
            else if (dx < 0 && page > 1) getAE().navigate('quran-mushaf', { page: page - 1 }, { replace: true });
          }
        }, { passive: true });

        if (showZoom) {
          let hitCeiling = false;
          attachPinchZoom(canvas, {
            onStart: function () {
              hitCeiling = false;
              return rt.m15ZoomScale || 1;
            },
            onScale: function (ratio, startScale) {
              const raw = startScale * ratio;
              const clamped = Math.max(0.85, Math.min(1.36, Math.round(raw * 100) / 100));
              if (raw > 1.32) {
                hitCeiling = true;
                rt.m15SuggestDismissed = false;
                rt.m15SuggestForced = true;
              } else if (clamped < 1.20) {
                rt.m15SuggestForced = false;
              }
              if (Math.abs(clamped - rt.m15ZoomScale) < 0.01 && !hitCeiling) return false;
              rt.m15ZoomScale = clamped;
              runFit();
              return true;
            },
            onWheelStep: function (sign) {
              const raw = (rt.m15ZoomScale || 1) + sign * 0.05;
              const clamped = Math.max(0.85, Math.min(1.36, Math.round(raw * 100) / 100));
              if (raw > 1.32) {
                hitCeiling = true;
                rt.m15SuggestDismissed = false;
                rt.m15SuggestForced = true;
              } else if (clamped < 1.20) {
                rt.m15SuggestForced = false;
              }
              rt.m15ZoomScale = clamped;
              runFit();
            },
            onEnd: function (changed) {
              if (hitCeiling) {
                syncM15NormalSuggest();
              } else if (changed) {
                toast(Math.round((rt.m15ZoomScale || 1) * 100) + '%');
              }
              hitCeiling = false;
            }
          });
        }
      }

      container.querySelectorAll('[data-saj-vk]').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          openSheet(L('Sajdah-e-Tilawah (Wajib)', 'سجدۂ تلاوت (واجب)'),
            '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:1.6rem;line-height:2;margin-bottom:10px;">' + SAJDAH_DUA_AR + '</div>' +
            '<div class="ae-trans-en aeq-trans-en" style="margin-bottom:8px;">' + esc(SAJDAH_DUA_EN) + '</div>' +
            '<div class="ae-trans-ur aeq-trans-ur" lang="ur" dir="rtl">' + esc(SAJDAH_DUA_UR) + '</div>'
          );
        });
      });

      const backBtn = container.querySelector('#ae-m15-back');
      if (backBtn) {
        backBtn.addEventListener('click', function () {
          haptic('light');
          const ae = getAE();
          if (!ae || !ae.back()) {
            if (ae) ae.navigate('quran');
          }
        });
      }
      const selBtn = container.querySelector('#ae-m15-select-btn');
      if (selBtn) {
        selBtn.addEventListener('click', function () {
          haptic('light');
          if (rt.rangeSel) clearRangeSelection();
          else startRangeSelection(firstAyah.s, firstAyah.a);
        });
      }
      bindRangeActionBar(container.querySelector('#ae-range-bar'));
      syncRangeSelectionUI();

      const settingsBtn = container.querySelector('#ae-m15-settings-btn');
      if (settingsBtn) settingsBtn.addEventListener('click', openQuranSettingsSheet);
      const webFsBtn = container.querySelector('#ae-m15-webfs-btn');
      if (webFsBtn) webFsBtn.addEventListener('click', toggleWebFullscreen);

      const swBtn = container.querySelector('#ae-m15-switch-normal');
      if (swBtn) swBtn.addEventListener('click', switchToNormalReading);
      const disBtn = container.querySelector('#ae-m15-suggest-dismiss');
      if (disBtn) {
        disBtn.addEventListener('click', function () {
          rt.m15SuggestDismissed = true;
          rt.m15SuggestForced = false;
          syncM15NormalSuggest();
        });
      }

      const bmBtn = container.querySelector('#ae-m15-bm-btn');
      if (bmBtn) {
        bmBtn.addEventListener('click', function () {
          const sData = loadedMap[firstAyah.s];
          const vObj = sData && sData.verses ? sData.verses[firstAyah.a - 1] : null;
          const added = toggleBookmark(firstAyah.s, firstAyah.a, vObj ? vObj.arabic : '');
          bmBtn.classList.toggle('is-bm', added);
          bmBtn.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">' + (added ? 'bookmark' : 'bookmark_border') + '</span>';
        });
      }
      const chBtn = container.querySelector('#ae-m15-chrome-btn');
      if (chBtn) chBtn.addEventListener('click', toggleChrome);

      const zOutBtn = container.querySelector('#ae-m15-zoom-out');
      if (zOutBtn) zOutBtn.addEventListener('click', function () { haptic('light'); adjustZoom(-0.06); });
      const zInBtn = container.querySelector('#ae-m15-zoom-in');
      if (zInBtn) zInBtn.addEventListener('click', function () { haptic('light'); adjustZoom(0.06); });

      const prevBtn = container.querySelector('#ae-m15-prev');
      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          if (page > 1) { haptic('light'); getAE().navigate('quran-mushaf', { page: page - 1 }, { replace: true }); }
        });
      }
      const nextBtn = container.querySelector('#ae-m15-next');
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          if (page < 610) { haptic('light'); getAE().navigate('quran-mushaf', { page: page + 1 }, { replace: true }); }
        });
      }
      const m15PlayBtn = container.querySelector('#ae-m15-play-btn');
      if (m15PlayBtn) {
        m15PlayBtn.addEventListener('click', function () {
          haptic('light');
          playPageAyahs(page);
        });
      }
      const m15AsBtn = container.querySelector('#ae-m15-autoscroll');
      if (m15AsBtn) m15AsBtn.addEventListener('click', toggleAutoScroll);
      const m15AsSpdBtn = container.querySelector('#ae-m15-as-speed');
      if (m15AsSpdBtn) {
        m15AsSpdBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          haptic('light');
          setAutoScrollSpeedPanelOpen(!rt.autoScrollSpeedPanelOpen);
        });
      }
      if (!showAutoScroll || document.getElementById('ae-m15-autoscroll')) {
        rt.autoScrollMushafAdvancing = false;
      }
      syncAutoScrollButtons();
      if (showAutoScroll && rt.autoScrollRunning && !document.hidden && !rt.autoScrollRaf && !rt.autoScrollTouchHeld) {
        scheduleAutoScrollRaf();
      }
      const toNorm = container.querySelector('#ae-m15-to-normal');
      if (toNorm) toNorm.addEventListener('click', switchToNormalReading);
      const toWbw = container.querySelector('#ae-m15-to-wbw');
      if (toWbw) toWbw.addEventListener('click', switchToWbwReading);
      const pageBtn = container.querySelector('#ae-m15-page-btn');
      if (pageBtn) {
        pageBtn.addEventListener('click', function () {
          openMushafPageJumpSheet(page);
        });
      }
    })();

    return function cleanupMushafView() {
      clearAyahBeacon();
      clearLandingFlash();
      if (!rt.autoScrollMushafAdvancing) stopAutoScroll();
      detachPinchZoom();
      if (rt.m15ResizeObs) {
        try { rt.m15ResizeObs.disconnect(); } catch (_) {}
        rt.m15ResizeObs = null;
      }
      const aeNow = getAE();
      const nextRoute = aeNow && aeNow.navStack && aeNow.navStack.length ? aeNow.navStack[aeNow.navStack.length - 1].route : '';
      if (nextRoute !== 'quran-mushaf') {
        clearRangeSelection();
        const inPop = Boolean(aeNow && typeof aeNow.isInPopState === 'function' && aeNow.isInPopState());
        exitMushafFullscreen({ unwindHistory: !inPop });
        if (nextRoute !== 'quran-reader') releaseQuranWakeLock();
      }
    };
  }

  /* ------------------------------------------------------------------------
     6. Normal (Continuous / With Translation) & WBW Reader ('quran-reader')
     ------------------------------------------------------------------------ */
  function openNoteEditorSheet(sId, ayahNum, onSaved) {
    const sm = getSurahMeta(sId);
    const vk = sId + ':' + ayahNum;
    const existing = getNoteText(vk);
    const html =
      '<div class="aeq-sheet-group">' +
        '<div class="aeq-sheet-label"><span>' + esc(L('Personal Reflection / Note for ' + sm.name_en + ' ' + vk, 'ذاتی نوٹ برائے ' + sm.name_ur + ' ' + vk)) + '</span></div>' +
        '<textarea id="ae-note-ta" class="ae-input" rows="5" style="min-height:120px;resize:vertical;" placeholder="' + esc(L('Write your reflection, Tafsir point, or Hifz cue...', 'اپنا ذاتی نوٹ یا حفظ کی یادداشت لکھیں...')) + '">' + esc(existing) + '</textarea>' +
      '</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" class="ae-btn ae-btn-emerald" id="ae-note-save" style="flex:1;">' + esc(L('Save Note', 'نوٹ محفوظ کریں')) + '</button>' +
        (existing ? '<button type="button" class="ae-btn ae-btn-outline" id="ae-note-del">' + esc(L('Delete', 'حذف کریں')) + '</button>' : '') +
      '</div>';

    openSheet(L('Ayah Note', 'آیت کا نوٹ') + ' · ' + vk, html, function (b) {
      const root = b || document.getElementById('ae-sheet-body');
      if (!root) return;
      const ta = root.querySelector('#ae-note-ta');
      root.querySelector('#ae-note-save').addEventListener('click', function () {
        saveNoteText(sId, ayahNum, ta.value);
        toast(L('Note saved', 'نوٹ محفوظ ہو گیا'));
        closeSheet();
        if (typeof onSaved === 'function') onSaved();
      });
      const del = root.querySelector('#ae-note-del');
      if (del) {
        del.addEventListener('click', function () {
          saveNoteText(sId, ayahNum, '');
          toast(L('Note deleted', 'نوٹ حذف کر دیا گیا'));
          closeSheet();
          if (typeof onSaved === 'function') onSaved();
        });
      }
    });
  }

  function openABRepeatSheet(totalVerses) {
    const ab = rt.abRepeat;
    const isInf = ab.reps === 0;
    const initNum = ab.reps > 0 ? ab.reps : 3;
    const html =
      '<div class="aeq-sheet-group">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
          '<div><div class="aeq-sheet-label"><span>' + esc(L('From Ayah', 'آیت سے')) + '</span></div><input type="number" id="ae-ab-a" class="ae-input" inputmode="numeric" min="1" max="' + totalVerses + '" value="' + Math.min(totalVerses, ab.startA) + '"></div>' +
          '<div><div class="aeq-sheet-label"><span>' + esc(L('To Ayah', 'آیت تک')) + '</span></div><input type="number" id="ae-ab-b" class="ae-input" inputmode="numeric" min="1" max="' + totalVerses + '" value="' + Math.min(totalVerses, Math.max(ab.startA, ab.endA)) + '"></div>' +
        '</div>' +
      '</div>' +
      '<div class="aeq-sheet-group">' +
        '<div class="aeq-sheet-label"><span>' + esc(L('Repeat Count', 'تکرار کی تعداد')) + '</span></div>' +
        '<div style="display:flex;gap:10px;align-items:stretch;">' +
          '<input type="number" id="ae-ab-reps" class="ae-input" inputmode="numeric" min="1" max="999" value="' + (isInf ? '' : initNum) + '" placeholder="' + esc(isInf ? '∞' : L('Enter number', 'تعداد درج کریں')) + '" aria-label="' + esc(L('Repeat Count Number', 'تکرار کی تعداد')) + '" style="flex:1;min-width:0;"' + (isInf ? ' disabled' : '') + '>' +
          '<button type="button" class="ae-btn ' + (isInf ? 'ae-btn-primary' : 'ae-btn-outline') + '" id="ae-ab-inf" aria-pressed="' + (isInf ? 'true' : 'false') + '" aria-label="' + esc(L('Infinite Repeat', 'لامحدود تکرار')) + '" style="flex:0 0 auto;min-width:112px;white-space:nowrap;">∞ ' + esc(L('Infinity', 'لامحدود')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="ae-btn ae-btn-emerald" id="ae-ab-start" style="flex:1 1 180px;">' + esc(L('Start Repeat', 'تکرار شروع کریں')) + '</button>' +
        '<button type="button" class="ae-btn ae-btn-outline" id="ae-ab-copy" aria-label="' + esc(L('Copy Selected Ayahs', 'آیات کاپی کریں')) + '" style="flex:0 0 auto;white-space:nowrap;"><span class="material-symbols-rounded" aria-hidden="true">content_copy</span><span>' + esc(L('Copy', 'کاپی')) + '</span></button>' +
        (ab.enabled ? '<button type="button" class="ae-btn ae-btn-outline" id="ae-ab-off">' + esc(L('Off', 'بند')) + '</button>' : '') +
      '</div>';

    openSheet(L('Repeat Ayahs', 'آیات کی تکرار'), html, function (b) {
      const root = b || document.getElementById('ae-sheet-body');
      if (!root) return;
      const repsInput = root.querySelector('#ae-ab-reps');
      const infBtn = root.querySelector('#ae-ab-inf');
      let infiniteOn = isInf;
      let lastNum = initNum;

      function syncInfUi() {
        if (infBtn) {
          infBtn.setAttribute('aria-pressed', infiniteOn ? 'true' : 'false');
          infBtn.classList.toggle('ae-btn-primary', infiniteOn);
          infBtn.classList.toggle('ae-btn-outline', !infiniteOn);
        }
        if (repsInput) {
          repsInput.disabled = infiniteOn;
          if (infiniteOn) {
            repsInput.value = '';
            repsInput.placeholder = '∞';
          } else {
            repsInput.value = String(lastNum);
            repsInput.placeholder = L('Enter number', 'تعداد درج کریں');
          }
        }
      }

      if (repsInput) {
        repsInput.addEventListener('input', function () {
          const parsed = parseInt(repsInput.value, 10);
          if (Number.isFinite(parsed) && parsed >= 1) {
            lastNum = Math.min(999, parsed);
          }
        });
      }
      if (infBtn) {
        infBtn.addEventListener('click', function () {
          haptic('light');
          infiniteOn = !infiniteOn;
          syncInfUi();
          if (!infiniteOn && repsInput) {
            try { repsInput.focus(); } catch (_) {}
          }
        });
      }

      function readRange() {
        const a = Math.max(1, Math.min(totalVerses, parseInt(root.querySelector('#ae-ab-a').value, 10) || 1));
        const end = Math.max(a, Math.min(totalVerses, parseInt(root.querySelector('#ae-ab-b').value, 10) || a));
        return { a: a, end: end };
      }

      root.querySelector('#ae-ab-start').addEventListener('click', function () {
        const rng = readRange();
        const entered = repsInput ? parseInt(repsInput.value, 10) : lastNum;
        const reps = infiniteOn ? 0 : Math.max(1, Math.min(999, Number.isFinite(entered) && entered >= 1 ? entered : lastNum));
        rt.abRepeat = { enabled: true, surahId: rt.readerSurahId, startA: rng.a, endA: rng.end, reps: reps, done: 0 };
        closeSheet();
        playAyahFromSurah(rt.readerSurahId, rng.a, totalVerses, true);
      });

      const copyBtn = root.querySelector('#ae-ab-copy');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          haptic('light');
          const rng = readRange();
          const sId = rt.readerSurahId;
          const sm = getSurahMeta(sId);
          const q = getQState();
          const AE = getAE();
          const rangeLabel = rng.a === rng.end ? (sId + ':' + rng.a) : (sId + ':' + rng.a + '-' + rng.end);
          const finishCopy = function (surahObj) {
            const verses = (surahObj && Array.isArray(surahObj.verses)) ? surahObj.verses : [];
            const lines = [];
            for (let num = rng.a; num <= rng.end; num++) {
              const vObj = verses[num - 1];
              if (!vObj) continue;
              let block = stripPUA(vObj.arabic || '') + ' (' + num + ')';
              if ((q.translation === 'en' || q.translation === 'both') && vObj.trans_en) {
                block += '\n' + cleanText(vObj.trans_en);
              }
              if ((q.translation === 'ur' || q.translation === 'both') && vObj.trans_ur) {
                block += '\n' + vObj.trans_ur;
              }
              lines.push(block);
            }
            const payload = lines.length
              ? (lines.join('\n\n') + '\n[' + sm.name_en + ' ' + rangeLabel + ']')
              : (sm.name_en + ' ' + rangeLabel);
            copyText(payload, L('Copied Ayahs ' + rangeLabel, 'آیات ' + rangeLabel + ' کاپی ہو گئیں'));
          };
          if (typeof AE.loadSurah === 'function') {
            AE.loadSurah(sId).then(finishCopy).catch(function () { finishCopy(null); });
          } else {
            finishCopy(null);
          }
        });
      }

      const offBtn = root.querySelector('#ae-ab-off');
      if (offBtn) {
        offBtn.addEventListener('click', function () {
          rt.abRepeat.enabled = false;
          closeSheet();
          updateAudioUiHighlights(false);
        });
      }
    });
  }

  function openSleepTimerSheet() {
    const opts = [0, 10, 15, 30, 45, 60];
    const html =
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">' +
        opts.map(function (m) {
          return '<button type="button" class="ae-btn ' + (rt.sleepTimer.mins === m ? 'ae-btn-emerald' : 'ae-btn-outline') + '" data-sleep-m="' + m + '">' +
            esc(m === 0 ? L('Off', 'بند') : (m + ' ' + L('Minutes', 'منٹ'))) +
          '</button>';
        }).join('') +
      '</div>';
    openSheet(L('Audio Sleep Timer', 'آڈیو سلیپ ٹائمر'), html, function (b) {
      const root = b || document.getElementById('ae-sheet-body');
      if (!root) return;
      root.querySelectorAll('[data-sleep-m]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setSleepTimer(parseInt(btn.getAttribute('data-sleep-m'), 10));
          closeSheet();
        });
      });
    });
  }

  function renderReaderView(container, params) {
    ensureModuleStyles();
    stopAutoScroll();
    detachPinchZoom();
    clearAyahBeacon();
    clearLandingFlash();
    const renderSeq = ++rt.readerRenderSeq;
    rt.currentView = 'quran-reader';
    if (!fmVis('quran_reader')) {
      container.innerHTML =
        '<div class="ae-q-wrap">' +
          '<div class="aeq-card aeq-muted" style="text-align:center;padding:28px 16px;">' +
            esc(L('This feature is currently disabled.', 'یہ سہولت فی الحال بند ہے۔')) +
          '</div>' +
        '</div>';
      return function () {};
    }
    const showModeSwitcher = fmVis('reader_mode_switcher');
    const showTranslations = fmVis('reader_translations');
    const showTajweed = fmVis('reader_tajweed');
    const showRomanUrdu = fmVis('reader_roman_urdu');
    const showTypography = fmVis('reader_typography');
    const showAudio = fmVis('reader_audio');
    const showAbRepeat = fmVis('reader_ab_repeat');
    const showSleepTimer = fmVis('reader_sleep_timer');
    const showAutoScroll = fmVis('reader_autoscroll');
    const showRangeSelect = fmVis('reader_range_select');
    const showAyahActions = fmVis('reader_ayah_actions');
    const showActBookmark = showAyahActions && fmVis('reader_act_bookmark');
    const showActNote = showAyahActions && fmVis('reader_act_note');
    const showActCopy = showAyahActions && fmVis('reader_act_copy');
    const showActShare = showAyahActions && fmVis('reader_act_share');
    const hasSheetSettings = showModeSwitcher || showTranslations || showTajweed || showRomanUrdu || showTypography || showAudio;
    const hasControlsSheet = showAudio || showAbRepeat || showSleepTimer || showRangeSelect || hasSheetSettings;
    if (!showAudio && rt.playingVk) stopQuranAudio(false);
    if (!showAbRepeat && rt.abRepeat.enabled) rt.abRepeat.enabled = false;
    if (!showRangeSelect && rt.rangeSel) clearRangeSelection();

    acquireQuranWakeLock();
    const q = getQState();
    applyArabicFontSize(q.fontSize);
    applyArabicFontWeight(q.fontWeight);
    applyTajweedAttr(showTajweed && q.tajweed);

    const sId = Math.max(1, Math.min(114, parseInt((params && params.surah) || q.lastSurah, 10) || 1));
    const sm = getSurahMeta(sId);
    const targetAyah = Math.max(1, Math.min(sm.verses, parseInt((params && params.ayah) || q.lastAyah, 10) || 1));
    const explicitAyahJump = Boolean(params && params.ayah && parseInt(params.ayah, 10) >= 1);
    let rawMode = (params && params.mode) ? params.mode : q.mode;
    if (rawMode === 'verse') rawMode = 'normal';
    let readerMode = ['normal', 'wbw'].includes(rawMode) ? rawMode : 'normal';

    rt.readerSurahId = sId;
    rt.readerTargetAyah = targetAyah;
    rt.readerRenderLimit = Math.max(readerMode === 'normal' ? 60 : 40, targetAyah + 15);

    q.lastSurah = sId;
    q.lastAyah = targetAyah;
    q.lastPage = findPageForAyah(sId, targetAyah);
    q.mode = readerMode;
    recordAutoKhatmProgress(q.lastPage, Math.min(sm.verses || 7, 10));
    ensureWbwTimestampsLoaded();
    saveState();

    const shortSurahName = isUr() ? sm.name_ur : sm.name_en;
    setTopbar({
      title: shortSurahName,
      productKey: 'quran',
      showSearch: false
    });

    container.innerHTML =
      '<div class="ae-q-wrap">' +
        '<div class="aeq-card" style="text-align:center;padding:36px 16px;">' +
          esc(L('Loading Surah ' + sm.name_en + '...', 'سورۃ ' + sm.name_ur + ' لوڈ ہو رہی ہے...')) +
        '</div>' +
      '</div>';

    (async function loadAndRenderReader() {
    let sData = null;
    try {
      const AE = getAE();
      sData = typeof AE.loadSurah === 'function' ? await AE.loadSurah(sId) : (global.SURAH_DATA && global.SURAH_DATA[sId]);
    } catch (_) {}

    if (rt.currentView !== 'quran-reader' || rt.readerRenderSeq !== renderSeq) return;
    if (!sData || !Array.isArray(sData.verses)) {
      container.innerHTML = '<div class="ae-q-wrap"><div class="aeq-card">' + esc(L('Could not load Surah data.', 'سورت کا ڈیٹا لوڈ نہیں ہو سکا۔')) + '</div></div>';
      return;
    }

    const totalVerses = sData.verses.length;
    const isNormal = readerMode === 'normal';
    const isWbw = readerMode === 'wbw';
    const allSurahs = getSurahList();

    function buildNormalAyahSpan(v) {
      const vk = sId + ':' + v.ayah;
      const bm = isBookmarked(vk);
      const sj = isSajdahVk(vk);
      const wordHtmls = renderArabicWordsHtml(v.words, showTajweed && q.tajweed);
      const medallion = '<span class="aeq-normal-end' + (bm ? ' is-bm' : '') + '">' + toArNum(v.ayah) + (sj ? '۩' : '') + '</span>';
      let inner = '';
      if (wordHtmls.length > 0) {
        const leading = wordHtmls.slice(0, -1).map(function (w, idx) { return '<span class="aeq-nw" data-wi="' + idx + '">' + w + '</span>'; }).join(' ');
        const lastIdx = wordHtmls.length - 1;
        const lastWord = '<span class="aeq-nw-end" data-wi="' + lastIdx + '">' + wordHtmls[lastIdx] + '&nbsp;' + medallion + '</span>';
        inner = leading ? (leading + ' ' + lastWord) : lastWord;
      } else {
        inner = '<span class="aeq-nw-end">' + esc(stripPUA(v.arabic || '')) + '&nbsp;' + medallion + '</span>';
      }
      const rngCls = isAyahInRangeSel(sId, v.ayah) ? ' ae-range-sel' : '';
      return '<span class="aeq-normal-ayah' + (rt.playingVk === vk ? ' is-playing' : '') + rngCls + '" id="ae-ayah-' + v.ayah + '" data-ayah="' + v.ayah + '" data-vk="' + vk + '" role="button" tabindex="0" aria-label="Ayah ' + vk + '">' + inner + '</span>';
    }

    function buildNormalInlineBlock(v) {
      const showEn = q.translation === 'en' || q.translation === 'both' || q.translation === 'arabic';
      const showUr = q.translation === 'ur' || q.translation === 'both';
      return '<div class="aeq-normal-inline-item">' +
        '<div class="aeq-normal-flow" lang="ar" dir="rtl" style="text-align:right;text-align-last:right;">' + buildNormalAyahSpan(v) + '</div>' +
        (showEn && v.trans_en ? '<div class="ae-trans-en aeq-trans-en">' + esc(cleanText(v.trans_en)) + '</div>' : '') +
        (showUr && v.trans_ur ? '<div class="ae-trans-ur aeq-trans-ur" lang="ur" dir="rtl">' + esc(v.trans_ur) + '</div>' : '') +
      '</div>';
    }

    function renderAyahCardHtml(v) {
      const vk = sId + ':' + v.ayah;
      const bm = isBookmarked(vk);
      const note = getNoteText(vk);
      const sj = isSajdahVk(vk);
      const wordHtmls = renderArabicWordsHtml(v.words, showTajweed && q.tajweed);
      let arabicBlock = '';

      if (isWbw && Array.isArray(v.words)) {
        const wbwMedallion = '<button type="button" class="aeq-wbw-end' + (bm ? ' is-bm' : '') + '" data-wbw-end-a="' + v.ayah + '" aria-label="Ayah ' + vk + ' options">' +
          '<span>' + toArNum(v.ayah) + (sj ? '۩' : '') + '</span>' +
          '<span class="aeq-wbw-end-ref"><bdi dir="ltr">' + esc(vk) + '</bdi></span>' +
        '</button>';
        arabicBlock = '<div class="ae-wbw-grid" lang="ar" dir="rtl">' +
          v.words.map(function (w, idx) {
            return '<button type="button" class="aeq-wbw-cell" data-vk="' + vk + '" data-wi="' + idx + '" data-wbw-ar="' + esc(w.ar) + '" data-wbw-tr="' + esc(w.tr || '') + '" data-wbw-en="' + esc(w.en || '') + '" data-wbw-ur="' + esc(w.ur || '') + '">' +
              '<span class="aeq-wbw-ar">' + (wordHtmls[idx] || esc(w.ar)) + '</span>' +
              (q.wbwTr && w.tr ? '<span class="aeq-wbw-tr">' + esc(w.tr) + '</span>' : '') +
              (q.wbwEn && w.en ? '<span class="aeq-wbw-en">' + esc(cleanText(w.en)) + '</span>' : '') +
              (q.wbwUr && w.ur ? '<span class="aeq-wbw-ur" lang="ur" dir="rtl">' + esc(w.ur) + '</span>' : '') +
            '</button>';
          }).join('') +
          wbwMedallion +
        '</div>';
      } else {
        const endGlyph = v.end_icon || ('۝' + toArNum(v.ayah));
        const wrappedWords = wordHtmls.map(function (wh, idx) { return '<span class="aeq-nw" data-wi="' + idx + '">' + wh + '</span>'; }).join(' ');
        arabicBlock = '<div class="ae-ayah-ar" lang="ar" dir="rtl">' + wrappedWords + ' <span class="aeq-accent">' + esc(endGlyph) + '</span></div>';
      }

      const showEn = q.translation === 'en' || q.translation === 'both' || (isWbw && q.translation === 'ar' && q.wbwEn);
      const showUr = q.translation === 'ur' || q.translation === 'both' || (isWbw && q.translation === 'ar' && q.wbwUr);
      const roText = (showRomanUrdu && q.romanUrdu) ? getRomanUrduForVerse(sId, v) : '';
      const actBtnsHtml = showAyahActions ? [
        showAudio ? '<button type="button" class="aeq-act-btn' + (rt.playingVk === vk ? ' is-playing' : '') + '" data-ae-play-vk="' + vk + '" data-play-a="' + v.ayah + '" aria-label="Play Ayah ' + vk + '"><span class="material-symbols-rounded" aria-hidden="true">' + (rt.playingVk === vk ? 'pause' : 'play_arrow') + '</span></button>' : '',
        showRangeSelect ? '<button type="button" class="aeq-act-btn" data-select-a="' + v.ayah + '" aria-label="Select Range ' + vk + '" title="' + esc(L('Select Range', 'آیات منتخب کریں')) + '"><span class="material-symbols-rounded" aria-hidden="true">checklist</span></button>' : '',
        showActBookmark ? '<button type="button" class="aeq-act-btn' + (bm ? ' is-bm' : '') + '" data-bm-a="' + v.ayah + '" aria-label="Bookmark Ayah ' + vk + '" aria-pressed="' + bm + '"><span class="material-symbols-rounded" aria-hidden="true">' + (bm ? 'bookmark' : 'bookmark_border') + '</span></button>' : '',
        showActNote ? '<button type="button" class="aeq-act-btn' + (note ? ' active' : '') + '" data-note-a="' + v.ayah + '" aria-label="Edit Note for Ayah ' + vk + '"><span class="material-symbols-rounded" aria-hidden="true">edit_note</span></button>' : '',
        showActCopy ? '<button type="button" class="aeq-act-btn" data-copy-a="' + v.ayah + '" aria-label="Copy Ayah ' + vk + '"><span class="material-symbols-rounded" aria-hidden="true">content_copy</span></button>' : '',
        showActShare ? '<button type="button" class="aeq-act-btn" data-share-a="' + v.ayah + '" aria-label="Share Ayah ' + vk + '"><span class="material-symbols-rounded" aria-hidden="true">share</span></button>' : '',
        isWbw ? '<button type="button" class="aeq-act-btn" data-roots-a="' + v.ayah + '" aria-label="Word Root & Meaning ' + vk + '" title="' + esc(L('Word Root & Meaning', 'لفظ کا مادہ اور معنی')) + '"><span class="material-symbols-rounded" aria-hidden="true">account_tree</span></button>' : '',
        fmVis('quran_tafsir') ? '<button type="button" class="aeq-act-btn" data-tafsir-a="' + v.ayah + '" aria-label="Open Tafsir for Ayah ' + vk + '"><span class="material-symbols-rounded" aria-hidden="true">menu_book</span></button>' : ''
      ].join('') : '';

      const rngCls = isAyahInRangeSel(sId, v.ayah) ? ' ae-range-sel' : '';
      return '<article class="ae-ayah-card' + (rt.playingVk === vk ? ' is-playing' : '') + rngCls + '" id="ae-ayah-' + v.ayah + '" data-ayah="' + v.ayah + '" data-vk="' + vk + '">' +
        '<div class="aeq-ayah-bar">' +
          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<span class="aeq-ayah-badge"><bdi dir="ltr">' + esc(vk) + '</bdi></span>' +
            '<span class="aeq-muted" style="font-size:0.74rem;">' + esc(L('Para ' + (v.juz || 1), 'پارہ ' + (v.juz || 1))) + '</span>' +
            (sj ? '<span class="ae-m15-saj">۩ سَجْدَةٌ</span>' : '') +
          '</div>' +
          (actBtnsHtml ? '<div class="aeq-ayah-acts">' + actBtnsHtml + '</div>' : '') +
        '</div>' +
        arabicBlock +
        (roText ? '<div class="aeq-trans-ro">' + esc(roText) + '</div>' : '') +
        (showEn && v.trans_en ? '<div class="ae-trans-en aeq-trans-en">' + esc(cleanText(v.trans_en)) + '</div>' : '') +
        (showUr && v.trans_ur ? '<div class="ae-trans-ur aeq-trans-ur" lang="ur" dir="rtl">' + esc(v.trans_ur) + '</div>' : '') +
        (note ? '<div class="aeq-card-accent" style="margin-top:8px;padding:8px 10px;border-radius:10px;font-size:0.84rem;"><strong>' + esc(L('Note: ', 'نوٹ: ')) + '</strong>' + esc(note) + '</div>' : '') +
      '</article>';
    }

    const showBismillah = sId !== 1 && sId !== 9;
    const renderCount = Math.min(totalVerses, rt.readerRenderLimit);
    const slice = sData.verses.slice(0, renderCount);
    const isArOnly = (q.trans === 'ar' || q.trans === 'arabic');

    let bodyHtml = '';
    if (isNormal) {
      bodyHtml =
        (showTranslations ? (
          '<div class="aeq-normal-bar">' +
            '<div class="aeq-dock-pill" role="group" aria-label="Normal Reading Display">' +
              '<button type="button" class="' + (isArOnly ? 'active' : '') + '" id="ae-normal-ar-only" aria-pressed="' + isArOnly + '">' + esc(L('Arabic Only', 'صرف عربی')) + '</button>' +
              '<button type="button" class="' + (!isArOnly ? 'active' : '') + '" id="ae-normal-inline-toggle" aria-pressed="' + (!isArOnly) + '">' + esc(L('With Translation', 'مع ترجمہ')) + '</button>' +
            '</div>' +
          '</div>'
        ) : '') +
        '<div id="ae-reader-body">' +
          (isArOnly ? (
            '<div class="aeq-normal-canvas" dir="rtl" lang="ar">' +
              '<div class="aeq-normal-inner" id="ae-verses-host">' +
                '<div class="aeq-normal-flow" id="ae-normal-flow" lang="ar" dir="rtl">' + slice.map(buildNormalAyahSpan).join(' ') + '</div>' +
              '</div>' +
            '</div>'
          ) : (
            '<div id="ae-verses-host">' +
              slice.map(renderAyahCardHtml).join('') +
            '</div>'
          )) +
        '</div>';
    } else {
      bodyHtml =
        ((showTranslations || showAudio) ? (
          '<div class="aeq-wbw-bar" id="ae-wbw-bar">' +
            (showTranslations ? (
              '<div class="aeq-wbw-toggles" role="group" aria-label="' + esc(L('Word by Word Options', 'لفظ بلفظ اختیارات')) + '">' +
                '<button type="button" class="aeq-wbw-tog' + (q.wbwEn ? ' active' : '') + '" data-wbw-tog="wbwEn" aria-pressed="' + q.wbwEn + '">' + esc(L('English', 'انگریزی')) + '</button>' +
                '<button type="button" class="aeq-wbw-tog' + (q.wbwUr ? ' active' : '') + '" data-wbw-tog="wbwUr" aria-pressed="' + q.wbwUr + '">' + esc(L('Urdu', 'اردو')) + '</button>' +
                '<button type="button" class="aeq-wbw-tog' + (q.wbwTr ? ' active' : '') + '" data-wbw-tog="wbwTr" aria-pressed="' + q.wbwTr + '">' + esc(L('Pronunciation', 'تلفظ')) + '</button>' +
              '</div>'
            ) : '') +
            (showAudio ? '<span class="aeq-muted" style="font-size:0.74rem;">' + esc(L('Tap word to listen', 'سننے کے لیے لفظ پر ٹیپ کریں')) + '</span>' : '') +
          '</div>'
        ) : '') +
        '<div id="ae-reader-body">' +
          '<div id="ae-verses-host">' +
            slice.map(renderAyahCardHtml).join('') +
          '</div>' +
        '</div>';
    }

    const showReaderDock = showAudio || showAutoScroll || showActBookmark || hasControlsSheet;
    const dockToolsActive = Boolean((showAudio && q.urduAudio) || (showAbRepeat && rt.abRepeat.enabled) || (showSleepTimer && rt.sleepTimer.mins));

    container.innerHTML =
      '<div class="ae-q-wrap ae-q-read" style="padding-bottom:calc(96px + env(safe-area-inset-bottom,0px));">' +
        '<div class="aeq-sarlauh">' +
          '<div class="aeq-sarlauh-inner">' +
            getSurahCallig(sm) +
            '<div style="font-size:1.1rem;font-weight:700;margin-top:3px;">' + esc(sm.id + '. ' + shortSurahName) + '</div>' +
            '<div class="aeq-muted" style="font-size:0.8rem;margin-top:2px;">' + esc(cleanText(sm.translation_en) + ' · ' + totalVerses + ' ' + L('Ayahs', 'آیات') + ' · ' + (sm.revelation === 'Medinan' ? L('Madani', 'مدنی') : L('Makki', 'مکی'))) + '</div>' +
            '<div class="aeq-surah-jump-row">' +
              '<select id="ae-reader-surah-jump" class="aeq-surah-jump" aria-label="Quick Switch Surah">' +
                allSurahs.map(function (s) {
                  return '<option value="' + s.id + '"' + (s.id === sId ? ' selected' : '') + '>' + esc(s.id + '. ' + (isUr() ? s.name_ur : s.name_en)) + '</option>';
                }).join('') +
              '</select>' +
              (showRangeSelect ? '<button type="button" class="aeq-act-btn' + (rt.rangeSel ? ' active' : '') + '" id="ae-rd-select-btn" aria-pressed="' + (rt.rangeSel ? 'true' : 'false') + '" aria-label="' + esc(L('Select Multiple Ayahs', 'متعدد آیات منتخب کریں')) + '" title="' + esc(L('Select Range', 'آیات منتخب کریں')) + '" style="width:40px;height:40px;border:1px solid var(--border-strong);background:var(--surface);border-radius:10px;"><span class="material-symbols-rounded" aria-hidden="true">checklist</span></button>' : '') +
            '</div>' +
            (showModeSwitcher ? (
              '<div class="aeq-seg" role="group" aria-label="Reading Mode">' +
                '<button type="button" class="aeq-seg-btn' + (isNormal ? ' active' : '') + (isUr() ? ' ae-ur' : '') + '" id="ae-rm-normal" data-rd-mode="normal" data-q-mode="normal" aria-pressed="' + isNormal + '">' + esc(L('Normal', 'نارمل')) + '</button>' +
                (fmVis('quran_mushaf') ? '<button type="button" class="aeq-seg-btn' + (isUr() ? ' ae-ur' : '') + '" id="ae-rm-mushaf" data-rd-mode="mushaf15" data-q-mode="mushaf15" aria-pressed="false">' + esc(L('15-Line', '۱۵ سطری')) + '</button>' : '') +
                '<button type="button" class="aeq-seg-btn' + (isWbw ? ' active' : '') + (isUr() ? ' ae-ur' : '') + '" id="ae-rm-wbw" data-rd-mode="wbw" data-q-mode="wbw" aria-pressed="' + isWbw + '">' + esc(L('Word by Word', 'لفظ بلفظ')) + '</button>' +
              '</div>'
            ) : '') +
          '</div>' +
        '</div>' +

        (showBismillah ? '<div class="aeq-bism-band" lang="ar" dir="rtl">' + BISMILLAH_AR + '</div>' : '') +

        bodyHtml +

        (renderCount < totalVerses ? (
          '<button type="button" class="ae-btn ae-btn-emerald ae-btn-block" id="ae-load-more-ayahs" style="margin-bottom:14px;">' +
            esc(L('Load Remaining Ayahs (' + (totalVerses - renderCount) + ' more)', 'باقی آیات لوڈ کریں (' + (totalVerses - renderCount) + ')')) +
          '</button>'
        ) : '') +

        '<div style="display:flex;gap:10px;justify-content:space-between;margin-top:6px;">' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-prev-surah"' + (sId <= 1 ? ' disabled' : '') + ' style="flex:1;"><span class="material-symbols-rounded" aria-hidden="true">chevron_left</span><span>' + esc(L('Prev Surah', 'پچھلی سورت')) + '</span></button>' +
          '<button type="button" class="ae-btn ae-btn-outline" id="ae-next-surah"' + (sId >= 114 ? ' disabled' : '') + ' style="flex:1;"><span>' + esc(L('Next Surah', 'اگلی سورت')) + '</span><span class="material-symbols-rounded" aria-hidden="true">chevron_right</span></button>' +
        '</div>' +
      '</div>' +

      (showRangeSelect ? buildRangeActionBarHtml() : '') +

      (hasControlsSheet ? (
        '<div class="ae-rcs-sheet" id="ae-reader-controls-sheet" role="dialog" aria-modal="false" aria-label="' + esc(L('Audio & Reading Controls', 'آڈیو اور تلاوت کے اختیارات')) + '" hidden>' +
          (showAudio ? (
            '<div class="ae-rcs-head">' +
              '<div class="ae-rcs-status" id="ae-reader-audio-status">' + esc(L('Tap any Ayah or Play', 'تلاوت کے لیے آیت یا پلے دبائیں')) + '</div>' +
              '<button type="button" class="aeq-reciter-chip" id="ae-rd-reciter-chip" aria-label="Change Reciter"><span class="material-symbols-rounded" aria-hidden="true" style="font-size:15px;">headphones</span><span>' + esc(getReciterShortName(q.reciter)) + '</span></button>' +
            '</div>'
          ) : '') +
          '<div class="ae-rcs-grid">' +
            (showAudio ? '<button type="button" class="ae-rcs-chip' + (q.urduAudio ? ' is-scrolling' : '') + '" id="ae-rd-urdu-audio" aria-pressed="' + (!!q.urduAudio) + '"><span class="material-symbols-rounded" aria-hidden="true">translate</span><span>' + esc(L('+ Urdu Audio', '+ اردو آڈیو')) + '</span></button>' : '') +
            (showAbRepeat ? '<button type="button" class="ae-rcs-chip' + (rt.abRepeat.enabled ? ' active' : '') + '" id="ae-rd-ab" aria-label="' + esc(L('Repeat Ayahs', 'آیات کی تکرار')) + '"><span class="material-symbols-rounded" aria-hidden="true">repeat</span><span>' + esc(rt.abRepeat.enabled ? L('Repeat ✓', 'تکرار ✓') : L('Repeat Ayahs', 'آیات کی تکرار')) + '</span></button>' : '') +
            (showSleepTimer ? '<button type="button" class="ae-rcs-chip' + (rt.sleepTimer.mins ? ' active' : '') + '" id="ae-rd-sleep" aria-label="Sleep Timer"><span class="material-symbols-rounded" aria-hidden="true">bedtime</span><span id="ae-sleep-badge">' + esc(rt.sleepTimer.mins ? rt.sleepTimer.mins + 'm' : L('Sleep Timer', 'نیند ٹائمر')) + '</span></button>' : '') +
            (showRangeSelect ? '<button type="button" class="ae-rcs-chip" id="ae-rd-sheet-select" aria-label="' + esc(L('Select Multiple Ayahs', 'متعدد آیات منتخب کریں')) + '"><span class="material-symbols-rounded" aria-hidden="true">checklist</span><span>' + esc(L('Select Ayahs', 'آیات انتخاب')) + '</span></button>' : '') +
            (hasSheetSettings ? '<button type="button" class="ae-rcs-chip" id="ae-rd-sheet-settings" aria-label="' + esc(L('Font & Display Settings', 'خط اور ترتیبات')) + '"><span class="material-symbols-rounded" aria-hidden="true">tune</span><span>' + esc(L('Font & Style', 'خط اور سیٹنگ')) + '</span></button>' : '') +
          '</div>' +
        '</div>'
      ) : '') +

      (showReaderDock ? (
        '<div class="ae-m15-dock" id="ae-reader-dock" role="toolbar" aria-label="Reader Audio & Bookmark Controls">' +
          (showAudio ? '<div class="aeq-rd-prog' + (rt.playingVk ? ' is-active' : '') + '" id="ae-rd-progress" role="slider" aria-label="Audio Playback Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="0%" tabindex="0"><div class="aeq-rd-prog-fill" id="ae-rd-progress-fill"></div></div>' : '') +
          '<div class="aeq-dock-row">' +
            '<div class="ae-rf-left">' +
              (showAudio ? (
                '<button type="button" class="ae-rf-btn" id="ae-rd-prev" aria-label="Previous Ayah" style="display:' + (rt.playingVk ? 'inline-flex' : 'none') + ';padding:0 6px;"><span class="material-symbols-rounded" aria-hidden="true">skip_previous</span></button>' +
                '<button type="button" class="ae-rf-btn primary' + (rt.playingVk ? ' is-playing' : '') + '" id="ae-rd-play" aria-label="Play or Pause"><span class="material-symbols-rounded" aria-hidden="true">' + (rt.playingVk ? 'pause' : 'play_arrow') + '</span></button>' +
                '<button type="button" class="ae-rf-btn" id="ae-rd-next" aria-label="Next Ayah" style="display:' + (rt.playingVk ? 'inline-flex' : 'none') + ';padding:0 6px;"><span class="material-symbols-rounded" aria-hidden="true">skip_next</span></button>'
              ) : '') +
              (showAutoScroll ? (
                '<button type="button" class="ae-rf-btn" id="ae-rd-autoscroll" aria-pressed="false" aria-label="' + esc(L('Start Scroll', 'اسکرول شروع کریں')) + '"><span class="material-symbols-rounded" aria-hidden="true">south</span><span class="ae-rf-as-lbl">' + esc(L('Scroll', 'اسکرول')) + '</span></button>' +
                '<button type="button" class="ae-rf-btn" id="ae-rd-as-speed" style="display:none;" aria-controls="ae-as-speed-popover" aria-expanded="false" aria-label="' + esc(L('Adjust Scroll Speed', 'اسکرول کی رفتار')) + '">' + formatAutoScrollSpeed(q.autoScrollSpeed) + '</button>'
              ) : '') +
            '</div>' +
            '<div class="ae-rf-right">' +
              (showActBookmark ? '<button type="button" class="ae-rf-btn' + (isBookmarked(sId + ':' + targetAyah) ? ' is-bm' : '') + '" id="ae-rd-bm" data-bm-vk="' + sId + ':' + targetAyah + '" aria-pressed="' + (isBookmarked(sId + ':' + targetAyah) ? 'true' : 'false') + '" aria-label="' + esc(L('Bookmark Ayah', 'آیت محفوظ کریں')) + '" title="' + esc(L('Bookmark Ayah', 'آیت محفوظ کریں')) + '"><span class="material-symbols-rounded" aria-hidden="true">' + (isBookmarked(sId + ':' + targetAyah) ? 'bookmark' : 'bookmark_border') + '</span></button>' : '') +
              (hasControlsSheet ? '<button type="button" class="ae-rf-btn' + (dockToolsActive ? ' has-active-opt' : '') + '" id="ae-rd-tools-btn" aria-controls="ae-reader-controls-sheet" aria-expanded="false" aria-label="' + esc(L('Audio & Reading Controls', 'آڈیو اور تلاوت کے اختیارات')) + '" title="' + esc(L('Audio & Reading Controls', 'آڈیو اور تلاوت کے اختیارات')) + '"><span class="material-symbols-rounded" aria-hidden="true">tune</span><span class="ae-rf-btn-dot" aria-hidden="true"></span></button>' : '') +
            '</div>' +
          '</div>' +
        '</div>'
      ) : '');

    function bindNormalEvents(scope) {
      scope.querySelectorAll('.aeq-normal-ayah').forEach(function (span) {
        let lpTimer = null;
        let lpFired = false;
        const cancelLp = function () { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } };
        span.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
        span.addEventListener('pointerdown', function () {
          lpFired = false;
          cancelLp();
          if (!showRangeSelect) return;
          const a = parseInt(span.getAttribute('data-ayah'), 10);
          if (!a) return;
          lpTimer = setTimeout(function () {
            lpTimer = null;
            lpFired = true;
            haptic('medium');
            startRangeSelection(sId, a);
          }, 420);
        }, { passive: true });
        span.addEventListener('pointerup', cancelLp, { passive: true });
        span.addEventListener('pointermove', cancelLp, { passive: true });
        span.addEventListener('pointercancel', cancelLp, { passive: true });
        span.addEventListener('click', function () {
          if (lpFired) { lpFired = false; return; }
          haptic('light');
          const a = parseInt(span.getAttribute('data-ayah'), 10);
          if (showRangeSelect && rt.rangeSel) {
            selectRangeAyah(sId, a);
            return;
          }
          const vObj = sData.verses[a - 1];
          getQState().lastAyah = a;
          saveState();
          openMushafAyahQuickSheet(sId, a, vObj);
        });
        span.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            span.click();
          }
        });
      });
    }

    function bindAyahEvents(scope) {
      if (isNormal && isArOnly) {
        bindNormalEvents(scope);
        return;
      }
      scope.querySelectorAll('.ae-ayah-card').forEach(function (card) {
        let lpTimer = null;
        let lpFired = false;
        const cancelLp = function () { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } };
        const getA = function () {
          const aAttr = parseInt(card.getAttribute('data-ayah'), 10);
          if (aAttr) return aAttr;
          const vk = String(card.getAttribute('data-vk') || '').split(':');
          return parseInt(vk[1], 10) || 0;
        };
        card.addEventListener('pointerdown', function (ev) {
          if (ev.target && ev.target.closest('button,a,input,select')) return;
          lpFired = false;
          cancelLp();
          if (!showRangeSelect) return;
          const a = getA();
          if (!a) return;
          lpTimer = setTimeout(function () {
            lpTimer = null;
            lpFired = true;
            haptic('medium');
            startRangeSelection(sId, a);
          }, 420);
        }, { passive: true });
        card.addEventListener('pointerup', cancelLp, { passive: true });
        card.addEventListener('pointermove', cancelLp, { passive: true });
        card.addEventListener('pointercancel', cancelLp, { passive: true });
        card.addEventListener('click', function (ev) {
          if (lpFired) { lpFired = false; return; }
          if (!showRangeSelect || !rt.rangeSel) return;
          if (ev.target && ev.target.closest('.aeq-ayah-acts button:not([data-select-a])')) return;
          const a = getA();
          if (a) {
            haptic('light');
            selectRangeAyah(sId, a);
          }
        });
      });
      scope.querySelectorAll('[data-select-a]').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          haptic('light');
          const a = parseInt(btn.getAttribute('data-select-a'), 10);
          if (!a) return;
          if (rt.rangeSel) selectRangeAyah(sId, a);
          else startRangeSelection(sId, a);
        });
      });
      scope.querySelectorAll('[data-play-a]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          haptic('light');
          const a = parseInt(btn.getAttribute('data-play-a'), 10);
          getQState().lastAyah = a;
          saveState();
          playAyahFromSurah(sId, a, totalVerses);
        });
      });
      scope.querySelectorAll('[data-bm-a]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const a = parseInt(btn.getAttribute('data-bm-a'), 10);
          const vObj = sData.verses[a - 1];
          const added = toggleBookmark(sId, a, vObj ? vObj.arabic : '');
          btn.classList.toggle('is-bm', added);
          btn.setAttribute('aria-pressed', String(added));
          btn.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">' + (added ? 'bookmark' : 'bookmark_border') + '</span>';
          const rdBmBtn = document.getElementById('ae-rd-bm');
          const curDockVk = rt.playingVk || (rdBmBtn && rdBmBtn.getAttribute('data-bm-vk')) || '';
          if (rdBmBtn && curDockVk === (sId + ':' + a)) {
            rdBmBtn.classList.toggle('is-bm', added);
            rdBmBtn.setAttribute('aria-pressed', String(added));
            const ic = rdBmBtn.querySelector('.material-symbols-rounded');
            if (ic) ic.textContent = added ? 'bookmark' : 'bookmark_border';
          }
        });
      });
      scope.querySelectorAll('[data-note-a]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const a = parseInt(btn.getAttribute('data-note-a'), 10);
          openNoteEditorSheet(sId, a, function () {
            renderReaderView(container, { surah: sId, ayah: a, mode: readerMode });
          });
        });
      });
      scope.querySelectorAll('[data-copy-a]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const a = parseInt(btn.getAttribute('data-copy-a'), 10);
          const vObj = sData.verses[a - 1];
          if (!vObj) return;
          const parts = [stripPUA(vObj.arabic)];
          if (vObj.trans_en) parts.push(cleanText(vObj.trans_en));
          if (vObj.trans_ur) parts.push(vObj.trans_ur);
          parts.push('[' + sm.name_en + ' ' + sId + ':' + a + ']');
          copyText(parts.join('\n'), L('Ayah copied', 'آیت کاپی ہو گئی'));
        });
      });
      scope.querySelectorAll('[data-share-a]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          haptic('light');
          const a = parseInt(btn.getAttribute('data-share-a'), 10);
          const vObj = sData.verses[a - 1];
          if (vObj) shareAyahCalligraphyCard(sId, a, vObj);
        });
      });
      scope.querySelectorAll('[data-tafsir-a]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const a = parseInt(btn.getAttribute('data-tafsir-a'), 10);
          getAE().navigate('quran-tafsir', { surah: sId, ayah: a, tab: 'tafsir' });
        });
      });
      function openWordMorphologySheet(aNum, wIdx, ar, tr, en, ur) {
        const analysis = (global.DeenWordRoots && typeof global.DeenWordRoots.analyzeWord === 'function')
          ? global.DeenWordRoots.analyzeWord(ar) : null;
        openSheet(L('Word Root & Meaning', 'لفظ کا مادہ اور معنی'),
          '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:2.4rem;text-align:center;margin-bottom:6px;">' + esc(ar) + '</div>' +
          (tr ? '<div style="text-align:center;font-size:0.84rem;color:var(--accent);margin-bottom:4px;">' + esc(tr) + '</div>' : '') +
          (en ? '<div style="text-align:center;font-weight:700;margin-bottom:4px;">' + esc(cleanText(en)) + '</div>' : '') +
          (ur ? '<div class="ae-ur" lang="ur" dir="rtl" style="text-align:center;font-size:1.3rem;margin-bottom:10px;">' + esc(ur) + '</div>' : '') +
          (showAudio ? '<button type="button" class="ae-btn ae-btn-emerald ae-btn-block" id="ae-wm-listen" style="margin-bottom:10px;"><span class="material-symbols-rounded" aria-hidden="true">volume_up</span><span>' + esc(L('Listen to Word', 'لفظ کی تلاوت سنیں')) + '</span></button>' : '') +
          (analysis ? (
            '<div class="aeq-card aeq-card-emerald">' +
              '<div style="display:flex;justify-content:space-between;margin-bottom:6px;"><span>' + esc(L('Root (مادہ)', 'مادہ')) + '</span><strong class="ae-ar" lang="ar" dir="rtl" style="font-size:1.3rem;">' + esc(analysis.spacedRoot || analysis.root || '-') + '</strong></div>' +
              (analysis.pos ? '<div class="aeq-muted" style="font-size:0.84rem;margin-bottom:4px;">' + esc(analysis.pos) + '</div>' : '') +
              (analysis.meaningEn ? '<div style="font-size:0.88rem;margin-bottom:4px;">' + esc(analysis.meaningEn) + '</div>' : '') +
              (analysis.meaningUr ? '<div class="ae-ur" lang="ur" dir="rtl" style="font-size:1.15rem;">' + esc(analysis.meaningUr) + '</div>' : '') +
            '</div>'
          ) : ''),
          function (b) {
            const root = b || document.getElementById('ae-sheet-body');
            const listenBtn = root ? root.querySelector('#ae-wm-listen') : null;
            if (listenBtn) {
              listenBtn.addEventListener('click', function () {
                haptic('light');
                playWordAudio(sId, aNum, wIdx, null);
              });
            }
          }
        );
      }

      scope.querySelectorAll('[data-wbw-end-a]').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          clearAyahBeacon();
          haptic('light');
          const a = parseInt(btn.getAttribute('data-wbw-end-a'), 10);
          const vObj = sData.verses[a - 1];
          if (vObj) openMushafAyahQuickSheet(sId, a, vObj);
        });
      });

      scope.querySelectorAll('[data-roots-a]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          haptic('light');
          const a = parseInt(btn.getAttribute('data-roots-a'), 10);
          const vObj = sData.verses[a - 1];
          if (!vObj || !Array.isArray(vObj.words)) return;
          const rowsHtml = vObj.words.map(function (w, idx) {
            const an = (global.DeenWordRoots && typeof global.DeenWordRoots.analyzeWord === 'function')
              ? global.DeenWordRoots.analyzeWord(w.ar) : null;
            return '<div class="aeq-card" style="padding:10px 12px;margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-weight:700;font-size:0.86rem;">' + esc(cleanText(w.en || '')) + '</div>' +
                (w.ur ? '<div class="ae-ur" lang="ur" dir="rtl" style="font-size:1.05rem;">' + esc(w.ur) + '</div>' : '') +
                (an && (an.spacedRoot || an.root) ? '<div class="aeq-muted" style="font-size:0.78rem;margin-top:2px;">' + esc(L('Root: ', 'مادہ: ')) + '<strong class="ae-ar" lang="ar" dir="rtl">' + esc(an.spacedRoot || an.root) + '</strong>' + (an.pos ? ' · ' + esc(an.pos) : '') + '</div>' : '') +
              '</div>' +
              (showAudio ? (
                '<button type="button" class="aeq-qs-wbw-chip" data-root-play-wi="' + idx + '" aria-label="Listen">' +
                  '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.45rem;line-height:1.4;">' + esc(w.ar) + '</span>' +
                  '<span class="material-symbols-rounded" style="font-size:15px;color:var(--accent);" aria-hidden="true">volume_up</span>' +
                '</button>'
              ) : (
                '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.45rem;line-height:1.4;">' + esc(w.ar) + '</span>'
              )) +
            '</div>';
          }).join('');
          openSheet(L('Word Roots' + (showAudio ? ' & Audio' : '') + ' · ' + sId + ':' + a, 'مادہ' + (showAudio ? ' اور آڈیو' : '') + ' · ' + sId + ':' + a), rowsHtml, function (b) {
            const root = b || document.getElementById('ae-sheet-body');
            if (!root || !showAudio) return;
            root.querySelectorAll('[data-root-play-wi]').forEach(function (wb) {
              wb.addEventListener('click', function () {
                haptic('light');
                playWordAudio(sId, a, parseInt(wb.getAttribute('data-root-play-wi'), 10), wb);
              });
            });
          });
        });
      });

      scope.querySelectorAll('[data-wbw-ar]').forEach(function (cell) {
        let lpTimer = null;
        let lpFired = false;
        const cancelLp = function () { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } };
        const getMeta = function () {
          const vkParts = String(cell.getAttribute('data-vk') || '').split(':');
          return {
            aNum: parseInt(vkParts[1], 10) || 1,
            wIdx: parseInt(cell.getAttribute('data-wi'), 10) || 0,
            ar: cell.getAttribute('data-wbw-ar') || '',
            tr: cell.getAttribute('data-wbw-tr') || '',
            en: cell.getAttribute('data-wbw-en') || '',
            ur: cell.getAttribute('data-wbw-ur') || ''
          };
        };
        cell.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
        cell.addEventListener('pointerdown', function () {
          lpFired = false;
          cancelLp();
          lpTimer = setTimeout(function () {
            lpTimer = null;
            lpFired = true;
            haptic('medium');
            const m = getMeta();
            openWordMorphologySheet(m.aNum, m.wIdx, m.ar, m.tr, m.en, m.ur);
          }, 440);
        }, { passive: true });
        cell.addEventListener('pointerup', cancelLp, { passive: true });
        cell.addEventListener('pointermove', cancelLp, { passive: true });
        cell.addEventListener('pointercancel', cancelLp, { passive: true });
        cell.addEventListener('click', function (ev) {
          clearAyahBeacon();
          if (lpFired) { lpFired = false; return; }
          const m = getMeta();
          if (showRangeSelect && rt.rangeSel) {
            ev.stopPropagation();
            if (m.aNum) { haptic('light'); selectRangeAyah(sId, m.aNum); }
            return;
          }
          if (!showAudio) return;
          haptic('light');
          playWordAudio(sId, m.aNum, m.wIdx, cell);
        });
      });
    }

    const host = container.querySelector('#ae-verses-host');
    bindAyahEvents(host);

    const readerBody = container.querySelector('#ae-reader-body');
    if (readerBody && showTypography) {
      let lastZoomFs = q.fontSize;
      attachPinchZoom(readerBody, {
        onStart: function () {
          lastZoomFs = getQState().fontSize || 32;
          return lastZoomFs;
        },
        onScale: function (ratio, startFs) {
          const nextFs = Math.max(22, Math.min(64, Math.round(startFs * ratio)));
          if (nextFs === lastZoomFs) return false;
          lastZoomFs = nextFs;
          getQState().fontSize = applyArabicFontSize(nextFs);
          return true;
        },
        onWheelStep: function (sign) {
          const cur = getQState().fontSize || 32;
          const nextFs = Math.max(22, Math.min(64, cur + sign * 2));
          if (nextFs === cur) return;
          lastZoomFs = nextFs;
          getQState().fontSize = applyArabicFontSize(nextFs);
        },
        onEnd: function (changed) {
          if (!changed) return;
          saveState();
          toast(lastZoomFs + 'px');
        }
      });
    }

    const arOnlyBtn = container.querySelector('#ae-normal-ar-only');
    const inlineBtn = container.querySelector('#ae-normal-inline-toggle');
    container.querySelectorAll('[data-wbw-tog]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.getAttribute('data-wbw-tog');
        const curQ = getQState();
        curQ[key] = !curQ[key];
        // Prevent turning all 3 off simultaneously - keep at least English visible
        if (!curQ.wbwEn && !curQ.wbwUr && !curQ.wbwTr) curQ.wbwEn = true;
        saveState();
        haptic('light');
        renderReaderView(container, { surah: sId, ayah: targetAyah, mode: 'wbw' });
      });
    });
    if (arOnlyBtn) {
      arOnlyBtn.addEventListener('click', function () {
        const curQ = getQState();
        if (curQ.trans === 'ar') return;
        rt.lastNonArTrans = curQ.trans;
        curQ.trans = 'ar';
        curQ.translation = 'ar';
        saveState();
        haptic('light');
        renderReaderView(container, { surah: sId, ayah: targetAyah, mode: 'normal' });
      });
    }
    if (inlineBtn) {
      inlineBtn.addEventListener('click', function () {
        const curQ = getQState();
        if (curQ.trans !== 'ar') return;
        const nextTr = rt.lastNonArTrans && rt.lastNonArTrans !== 'ar' ? rt.lastNonArTrans : 'both';
        curQ.trans = nextTr;
        curQ.translation = nextTr;
        saveState();
        haptic('light');
        renderReaderView(container, { surah: sId, ayah: targetAyah, mode: 'normal' });
      });
    }

    let renderedSoFar = renderCount;

    function appendVersesUpTo(targetCount) {
      const nextLimit = Math.min(totalVerses, Math.max(renderedSoFar, targetCount));
      if (nextLimit <= renderedSoFar) return;
      const chunk = sData.verses.slice(renderedSoFar, nextLimit);
      renderedSoFar = nextLimit;
      if (isNormal && isArOnly) {
        const flow = container.querySelector('#ae-normal-flow');
        if (flow) {
          const tmp = document.createElement('span');
          tmp.innerHTML = ' ' + chunk.map(buildNormalAyahSpan).join(' ');
          bindNormalEvents(tmp);
          while (tmp.firstChild) flow.appendChild(tmp.firstChild);
        }
      } else {
        const div = document.createElement('div');
        div.innerHTML = chunk.map(renderAyahCardHtml).join('');
        bindAyahEvents(div);
        while (div.firstChild) host.appendChild(div.firstChild);
      }
      const btn = container.querySelector('#ae-load-more-ayahs');
      if (btn) {
        if (renderedSoFar >= totalVerses) {
          btn.remove();
        } else {
          btn.textContent = L('Load Remaining Ayahs (' + (totalVerses - renderedSoFar) + ' more)', 'باقی آیات لوڈ کریں (' + (totalVerses - renderedSoFar) + ')');
        }
      }
      syncRangeSelectionHighlights();
    }

    rt.ensureAyahRendered = function (surahCheck, ayahNum) {
      if (surahCheck !== sId) return;
      if (ayahNum > renderedSoFar) {
        appendVersesUpTo(Math.min(totalVerses, ayahNum + 40));
      }
    };
    rt.autoScrollLoadMore = function () {
      if (renderedSoFar >= totalVerses) return false;
      appendVersesUpTo(Math.min(totalVerses, renderedSoFar + 60));
      return true;
    };

    const loadMoreBtn = container.querySelector('#ae-load-more-ayahs');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', function () {
        appendVersesUpTo(totalVerses);
      });
    }

    const surahJump = container.querySelector('#ae-reader-surah-jump');
    if (surahJump) {
      surahJump.addEventListener('change', function () {
        const nextS = parseInt(surahJump.value, 10) || 1;
        getAE().navigate('quran-reader', { surah: nextS, ayah: 1, mode: readerMode }, { replace: true });
      });
    }

    const rmNormal = container.querySelector('#ae-rm-normal');
    if (rmNormal) {
      rmNormal.addEventListener('click', function () {
        const curQ = getQState();
        curQ.mode = 'normal';
        saveState();
        getAE().navigate('quran-reader', { surah: sId, ayah: targetAyah, mode: 'normal' }, { replace: true });
      });
    }
    const rmMushaf = container.querySelector('#ae-rm-mushaf');
    if (rmMushaf) {
      rmMushaf.addEventListener('click', function () {
        const curQ = getQState();
        curQ.mode = 'mushaf15';
        curQ.lastPage = findPageForAyah(sId, targetAyah);
        saveState();
        getAE().navigate('quran-mushaf', { page: curQ.lastPage }, { replace: true });
      });
    }
    const rmWbw = container.querySelector('#ae-rm-wbw');
    if (rmWbw) {
      rmWbw.addEventListener('click', function () {
        const curQ = getQState();
        curQ.mode = 'wbw';
        saveState();
        getAE().navigate('quran-reader', { surah: sId, ayah: targetAyah, mode: 'wbw' }, { replace: true });
      });
    }

    const prevSurahBtn = container.querySelector('#ae-prev-surah');
    if (prevSurahBtn) {
      prevSurahBtn.addEventListener('click', function () {
        if (sId > 1) getAE().navigate('quran-reader', { surah: sId - 1, ayah: 1, mode: readerMode }, { replace: true });
      });
    }
    const nextSurahBtn = container.querySelector('#ae-next-surah');
    if (nextSurahBtn) {
      nextSurahBtn.addEventListener('click', function () {
        if (sId < 114) getAE().navigate('quran-reader', { surah: sId + 1, ayah: 1, mode: readerMode }, { replace: true });
      });
    }

    const rdPrevBtn = container.querySelector('#ae-rd-prev');
    if (rdPrevBtn) {
      rdPrevBtn.addEventListener('click', function () {
        haptic('light');
        stepAudioAyah(-1);
      });
    }
    const rdPlayBtn = container.querySelector('#ae-rd-play');
    if (rdPlayBtn) {
      rdPlayBtn.addEventListener('click', function () {
        if (rt.playingVk) stopQuranAudio(false);
        else playAyahFromSurah(sId, targetAyah, totalVerses);
      });
    }
    const rdNextBtn = container.querySelector('#ae-rd-next');
    if (rdNextBtn) {
      rdNextBtn.addEventListener('click', function () {
        haptic('light');
        stepAudioAyah(1);
      });
    }
    const rdRecChip = container.querySelector('#ae-rd-reciter-chip');
    if (rdRecChip) {
      rdRecChip.addEventListener('click', function () {
        haptic('light');
        openQuranSettingsSheet();
        setTimeout(function () {
          const sel = document.getElementById('ae-qs-reciter');
          if (sel && typeof sel.scrollIntoView === 'function') {
            try { sel.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
          }
        }, 120);
      });
    }
    const rdProg = container.querySelector('#ae-rd-progress');
    if (rdProg) {
      rdProg.addEventListener('click', function (ev) {
        if (!rt.audioEl || !rt.playingVk || !rt.audioEl.duration || !isFinite(rt.audioEl.duration)) return;
        const rect = rdProg.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
        rt.audioEl.currentTime = ratio * rt.audioEl.duration;
        syncKaraokeWord();
      });
      rdProg.addEventListener('keydown', function (ev) {
        if (!rt.audioEl || !rt.playingVk || !rt.audioEl.duration || !isFinite(rt.audioEl.duration)) return;
        const dur = rt.audioEl.duration;
        const step = Math.max(2, dur * 0.05);
        if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          rt.audioEl.currentTime = Math.min(dur, rt.audioEl.currentTime + step);
          syncKaraokeWord();
        } else if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          rt.audioEl.currentTime = Math.max(0, rt.audioEl.currentTime - step);
          syncKaraokeWord();
        } else if (ev.key === 'Home') {
          ev.preventDefault();
          rt.audioEl.currentTime = 0;
          syncKaraokeWord();
        } else if (ev.key === 'End') {
          ev.preventDefault();
          rt.audioEl.currentTime = dur;
          syncKaraokeWord();
        }
      });
    }
    const rdUrduBtn = container.querySelector('#ae-rd-urdu-audio');
    if (rdUrduBtn) {
      rdUrduBtn.addEventListener('click', function () {
        const curQ = getQState();
        curQ.urduAudio = !curQ.urduAudio;
        saveState();
        haptic('light');
        syncUrduAudioPill();
        toast(curQ.urduAudio ? L('Arabic + Urdu Audio: ON', 'عربی + اردو آڈیو: فعال') : L('Arabic + Urdu Audio: OFF', 'عربی + اردو آڈیو: بند'));
      });
    }
    const rdScrollBtn = container.querySelector('#ae-rd-autoscroll');
    if (rdScrollBtn) rdScrollBtn.addEventListener('click', toggleAutoScroll);
    const rdSpdBtn = container.querySelector('#ae-rd-as-speed');
    if (rdSpdBtn) {
      rdSpdBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        haptic('light');
        setAutoScrollSpeedPanelOpen(!rt.autoScrollSpeedPanelOpen);
      });
    }
    syncAutoScrollButtons();
    const rdControlsSheet = container.querySelector('#ae-reader-controls-sheet');
    const rdToolsBtn = container.querySelector('#ae-rd-tools-btn');
    function setControlsSheetOpen(open) {
      if (!rdControlsSheet || !rdToolsBtn) return;
      const wasOpen = !rdControlsSheet.hidden;
      if (open && !wasOpen) {
        rt.rcsOpener = (typeof HTMLElement !== 'undefined' && document.activeElement instanceof HTMLElement) ? document.activeElement : rdToolsBtn;
      }
      rdControlsSheet.hidden = !open;
      rdToolsBtn.classList.toggle('active', open);
      rdToolsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && !wasOpen) {
        const firstBtn = rdControlsSheet.querySelector('button:not([disabled])');
        if (firstBtn && typeof firstBtn.focus === 'function') { try { firstBtn.focus(); } catch (_) {} }
      } else if (!open && wasOpen) {
        const op = rt.rcsOpener;
        rt.rcsOpener = null;
        if (op && document.contains(op) && typeof op.focus === 'function') { try { op.focus(); } catch (_) {} }
      }
    }
    if (rdToolsBtn && rdControlsSheet) {
      rdToolsBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        haptic('light');
        setControlsSheetOpen(rdControlsSheet.hidden);
      });
    }
    const aeReg = getAE();
    if (aeReg && typeof aeReg.registerBackHandler === 'function') {
      aeReg.registerBackHandler(function () {
        if (rt.autoScrollSpeedPanelOpen) {
          setAutoScrollSpeedPanelOpen(false);
          return true;
        }
        if (rdControlsSheet && !rdControlsSheet.hidden) {
          setControlsSheetOpen(false);
          return true;
        }
        if (rt.rangeSel) {
          clearRangeSelection();
          return true;
        }
        return false;
      });
    }
    const rdBmBtn = container.querySelector('#ae-rd-bm');
    if (rdBmBtn) {
      rdBmBtn.addEventListener('click', function () {
        haptic('light');
        const activeVk = rt.playingVk || rdBmBtn.getAttribute('data-bm-vk') || (sId + ':' + targetAyah);
        const parts = String(activeVk).split(':');
        const bmS = parseInt(parts[0], 10) || sId;
        const bmA = parseInt(parts[1], 10) || targetAyah;
        const vObj = (bmS === sId && sData.verses) ? sData.verses[bmA - 1] : null;
        const added = toggleBookmark(bmS, bmA, vObj ? vObj.arabic : '');
        rdBmBtn.classList.toggle('is-bm', added);
        rdBmBtn.setAttribute('aria-pressed', String(added));
        const ic = rdBmBtn.querySelector('.material-symbols-rounded');
        if (ic) ic.textContent = added ? 'bookmark' : 'bookmark_border';
        container.querySelectorAll('.ae-ayah-card[data-vk="' + bmS + ':' + bmA + '"] [data-bm-a]').forEach(function (cardBm) {
          cardBm.classList.toggle('is-bm', added);
          cardBm.setAttribute('aria-pressed', String(added));
          cardBm.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">' + (added ? 'bookmark' : 'bookmark_border') + '</span>';
        });
        container.querySelectorAll('.aeq-normal-ayah[data-vk="' + bmS + ':' + bmA + '"] .aeq-normal-end, .aeq-wbw-end[data-wbw-end-a="' + bmA + '"]').forEach(function (med) {
          if (bmS === sId) med.classList.toggle('is-bm', added);
        });
      });
    }
    const rdAbBtn = container.querySelector('#ae-rd-ab');
    if (rdAbBtn) {
      rdAbBtn.addEventListener('click', function () {
        setControlsSheetOpen(false);
        openABRepeatSheet(totalVerses);
      });
    }
    const rdSleepBtn = container.querySelector('#ae-rd-sleep');
    if (rdSleepBtn) {
      rdSleepBtn.addEventListener('click', function () {
        setControlsSheetOpen(false);
        openSleepTimerSheet();
      });
    }
    const rdSheetSel = container.querySelector('#ae-rd-sheet-select');
    if (rdSheetSel) {
      rdSheetSel.addEventListener('click', function () {
        setControlsSheetOpen(false);
        haptic('light');
        if (rt.rangeSel) clearRangeSelection();
        else startRangeSelection(sId, targetAyah);
      });
    }
    const rdSheetSet = container.querySelector('#ae-rd-sheet-settings');
    if (rdSheetSet) {
      rdSheetSet.addEventListener('click', function () {
        setControlsSheetOpen(false);
        haptic('light');
        openQuranSettingsSheet();
      });
    }

    const rdSelBtn = container.querySelector('#ae-rd-select-btn');
    if (rdSelBtn) {
      rdSelBtn.addEventListener('click', function () {
        haptic('light');
        if (rt.rangeSel) clearRangeSelection();
        else startRangeSelection(sId, targetAyah);
      });
    }
    bindRangeActionBar(container.querySelector('#ae-range-bar'));
    syncRangeSelectionUI();

    updateAudioUiHighlights(false);

    const targetEl = document.getElementById('ae-ayah-' + targetAyah) || container.querySelector('[data-ayah]');
    if (targetAyah > 1 && targetEl) {
      setTimeout(function () {
        if (rt.currentView !== 'quran-reader' || rt.readerRenderSeq !== renderSeq) return;
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    }
    // 3-Pulse Ayah Medallion Beacon (MyQuran parity across Normal, Translation & WBW)
    setTimeout(function () {
      if (rt.currentView !== 'quran-reader' || rt.readerRenderSeq !== renderSeq) return;
      const scopeEl = targetEl || container;
      const beaconEl = scopeEl.querySelector('.aeq-normal-end, .aeq-wbw-end, .aeq-ayah-badge');
      if (beaconEl) triggerAyahBeacon(beaconEl);
      if ((explicitAyahJump || targetAyah > 1) && targetEl) {
        triggerLandingFlash([targetEl]);
      }
    }, targetAyah > 1 ? 260 : 120);
    })();

    return function cleanupReaderView() {
      clearAyahBeacon();
      clearLandingFlash();
      stopWordAudio();
      rt.ensureAyahRendered = null;
      rt.autoScrollLoadMore = null;
      stopAutoScroll();
      detachPinchZoom();
      const aeNow = getAE();
      const nextRoute = aeNow && aeNow.navStack && aeNow.navStack.length ? aeNow.navStack[aeNow.navStack.length - 1].route : '';
      if (nextRoute !== 'quran-reader') {
        clearRangeSelection();
        if (nextRoute !== 'quran-mushaf') releaseQuranWakeLock();
      }
    };
  }

  /* ------------------------------------------------------------------------
     7. Bookmarks, Favorites, Notes & Khatm Planner ('quran-bookmarks')
     ------------------------------------------------------------------------ */
  function renderBookmarksView(container, params) {
    ensureModuleStyles();
    rt.currentView = 'quran-bookmarks';
    if (params && params.tab) rt.bookmarksTab = params.tab;

    setTopbar({
      title: fmTitle('quran_bookmarks', 'Favorites & Bookmarks', 'پسندیدہ اور نشانیاں'),
      productKey: 'quran',
      showSearch: false
    });

    const tabs = fmOrder([
      { fid: 'bm_tab_saved', id: 'bookmarks', en: 'Bookmarks', ur: 'نشانیاں' },
      { fid: 'bm_tab_favorites', id: 'favorites', en: 'Favorites', ur: 'پسندیدہ' },
      { fid: 'bm_tab_notes', id: 'notes', en: 'Notes', ur: 'نوٹس' },
      { fid: 'bm_tab_khatm', id: 'khatm', en: 'Khatm', ur: 'ختم' }
    ], 'fid');

    if (!tabs.length) {
      container.innerHTML =
        '<div class="ae-q-wrap">' +
          '<div class="aeq-card aeq-muted" style="text-align:center;padding:28px 16px;">' +
            esc(L('No options are currently available in this section.', 'اس حصے میں فی الحال کوئی اختیار دستیاب نہیں ہے۔')) +
          '</div>' +
        '</div>';
      return;
    }
    if (!tabs.some(function (t) { return t.id === rt.bookmarksTab; })) {
      rt.bookmarksTab = tabs[0].id;
    }

    container.innerHTML =
      '<div class="ae-q-wrap">' +
        '<div class="aeq-seg" style="margin-bottom:12px;">' +
          tabs.map(function (t) {
            return '<button type="button" class="aeq-seg-btn' + (rt.bookmarksTab === t.id ? ' active' : '') + '" data-bmtab="' + t.id + '" aria-pressed="' + (rt.bookmarksTab === t.id) + '">' + esc(fmTitle(t.fid, t.en, t.ur)) + '</button>';
          }).join('') +
        '</div>' +
        '<div id="ae-bm-body"></div>' +
      '</div>';

    const body = container.querySelector('#ae-bm-body');

    function renderTab() {
      if (!body) return;
      const q = getQState();
      if (rt.bookmarksTab === 'bookmarks') {
        if (!q.bookmarks.length) {
          body.innerHTML = '<div class="aeq-card aeq-muted" style="text-align:center;padding:30px 16px;">' + esc(L('No bookmarks saved yet. Tap the bookmark icon on any Mushaf page or Ayah.', 'ابھی کوئی نشانی محفوظ نہیں ہے۔ کسی بھی آیت یا صفحے پر نشانی لگائیں۔')) + '</div>';
          return;
        }
        body.innerHTML = q.bookmarks.map(function (b, idx) {
          const obj = typeof b === 'string'
            ? { vk: b, s: parseInt(b.split(':')[0], 10) || 1, a: parseInt(b.split(':')[1], 10) || 1 }
            : b;
          const sm = getSurahMeta(obj.s);
          const pg = obj.page || findPageForAyah(obj.s, obj.a);
          const fmt = obj.format === 'mushaf15' ? 'mushaf' : obj.format;
          const fmtLbl = fmt === 'mushaf'
            ? L('15-Line p.' + pg, '۱۵ سطری ص ' + pg)
            : (fmt === 'wbw'
              ? L('Word by Word · p.' + pg, 'لفظ بلفظ · ص ' + pg)
              : (fmt === 'normal'
                ? L('Normal Reading · p.' + pg, 'نارمل تلاوت · ص ' + pg)
                : L('15-Line p.' + pg, '۱۵ سطری ص ' + pg)));
          return '<div class="aeq-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
              '<div style="min-width:0;">' +
                '<div style="font-weight:700;">' + esc(isUr() ? sm.name_ur : sm.name_en) + ' · <bdi dir="ltr">' + esc(obj.vk) + '</bdi></div>' +
                '<div class="aeq-muted" style="font-size:0.78rem;">' + esc(fmtLbl) + '</div>' +
              '</div>' +
              '<div style="display:flex;gap:4px;align-items:center;">' +
                '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" data-bm-jump="' + idx + '">' + esc(L('Open', 'کھولیں')) + '</button>' +
                '<button type="button" class="aeq-act-btn" data-bm-del="' + idx + '" aria-label="Delete Bookmark"><span class="material-symbols-rounded" aria-hidden="true">delete_outline</span></button>' +
              '</div>' +
            '</div>' +
            (obj.snippet ? '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:1.3rem;margin-top:8px;opacity:0.9;">' + esc(obj.snippet) + '</div>' : '') +
          '</div>';
        }).join('');

        body.querySelectorAll('[data-bm-jump]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const b = q.bookmarks[parseInt(btn.getAttribute('data-bm-jump'), 10)];
            if (!b) return;
            const s = typeof b === 'string' ? parseInt(b.split(':')[0], 10) : b.s;
            const a = typeof b === 'string' ? parseInt(b.split(':')[1], 10) : b.a;
            const fmt = (b && typeof b === 'object') ? (b.format === 'mushaf15' ? 'mushaf' : b.format) : '';
            if (fmt === 'mushaf' && fmVis('quran_mushaf')) {
              const pg = (b.page >= 1 && b.page <= 610) ? b.page : findPageForAyah(s, a);
              q.mode = 'mushaf15';
              q.lastPage = pg;
              q.lastSurah = s;
              q.lastAyah = a;
              saveState();
              getAE().navigate('quran-mushaf', { page: pg, surah: s, ayah: a });
            } else if ((fmt === 'normal' || fmt === 'wbw') && fmVis('quran_reader')) {
              q.mode = fmt;
              q.lastSurah = s;
              q.lastAyah = a;
              q.lastPage = findPageForAyah(s, a);
              saveState();
              getAE().navigate('quran-reader', { surah: s, ayah: a, mode: fmt });
            } else {
              openSurahOrAyahInPreferredMode(s, a);
            }
          });
        });
        body.querySelectorAll('[data-bm-del]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            q.bookmarks.splice(parseInt(btn.getAttribute('data-bm-del'), 10), 1);
            saveState();
            renderTab();
          });
        });
        return;
      }

      if (rt.bookmarksTab === 'favorites') {
        if (!q.favorites.length) {
          body.innerHTML = '<div class="aeq-card aeq-muted" style="text-align:center;padding:30px 16px;">' + esc(L('No favorite Surahs yet. Star any Surah in the Surah Index.', 'ابھی کوئی پسندیدہ سورت نہیں ہے۔')) + '</div>';
          return;
        }
        body.innerHTML = q.favorites.map(function (rawSid) {
          const sid = Number(rawSid);
          if (!Number.isInteger(sid) || sid < 1 || sid > 114) return '';
          const sm = getSurahMeta(sid);
          return '<div class="aeq-surah-row" role="button" tabindex="0" data-fav-open="' + sid + '">' +
            '<div class="aeq-star-badge">' + STAR_BADGE_SVG + '<span>' + sid + '</span></div>' +
            '<div class="aeq-surah-meta">' +
              '<div class="aeq-surah-name' + (isUr() ? ' ae-ur' : '') + '">' + esc(isUr() ? sm.name_ur : sm.name_en) + '</div>' +
              '<div class="aeq-surah-sub' + (isUr() ? ' ae-ur' : '') + '">' + esc(cleanText(sm.translation_en) + ' · ' + sm.verses + ' ' + L('Ayahs', 'آیات')) + '</div>' +
            '</div>' +
            '<button type="button" class="aeq-fav-btn is-fav" data-fav-rm="' + sid + '" aria-label="Remove Favorite"><span class="material-symbols-rounded" aria-hidden="true">star</span></button>' +
          '</div>';
        }).join('');
        body.querySelectorAll('[data-fav-open]').forEach(function (row) {
          row.addEventListener('click', function (ev) {
            if (ev.target && ev.target.closest('[data-fav-rm]')) return;
            openSurahOrAyahInPreferredMode(parseInt(row.getAttribute('data-fav-open'), 10), 1);
          });
        });
        body.querySelectorAll('[data-fav-rm]').forEach(function (btn) {
          btn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            toggleFavoriteSurah(parseInt(btn.getAttribute('data-fav-rm'), 10));
            renderTab();
          });
        });
        return;
      }

      if (rt.bookmarksTab === 'notes') {
        const entries = Object.keys(q.notes).filter(function (k) {
          return /^\d{1,3}:\d{1,3}$/.test(k) && !!getNoteText(k);
        });
        if (!entries.length) {
          body.innerHTML = '<div class="aeq-card aeq-muted" style="text-align:center;padding:30px 16px;">' + esc(L('No notes yet. Tap the note icon on any Ayah to record your reflection.', 'ابھی کوئی ذاتی نوٹ محفوظ نہیں ہے۔')) + '</div>';
          return;
        }
        body.innerHTML = entries.map(function (vk) {
          const parts = vk.split(':');
          const s = parseInt(parts[0], 10) || 1, a = parseInt(parts[1], 10) || 1;
          const sm = getSurahMeta(s);
          const safeVk = esc(vk);
          return '<div class="aeq-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">' +
              '<strong>' + esc(isUr() ? sm.name_ur : sm.name_en) + ' · <bdi dir="ltr">' + safeVk + '</bdi></strong>' +
              '<div style="display:flex;gap:4px;">' +
                '<button type="button" class="aeq-act-btn" data-n-edit="' + safeVk + '" aria-label="Edit Note"><span class="material-symbols-rounded" aria-hidden="true">edit</span></button>' +
                '<button type="button" class="aeq-act-btn" data-n-jump="' + safeVk + '" aria-label="Open Ayah"><span class="material-symbols-rounded" aria-hidden="true">open_in_new</span></button>' +
                '<button type="button" class="aeq-act-btn" data-n-del="' + safeVk + '" aria-label="Delete Note"><span class="material-symbols-rounded" aria-hidden="true">delete_outline</span></button>' +
              '</div>' +
            '</div>' +
            '<div style="font-size:0.9rem;line-height:1.55;white-space:pre-wrap;">' + esc(getNoteText(vk)) + '</div>' +
          '</div>';
        }).join('');
        body.querySelectorAll('[data-n-edit]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const p = btn.getAttribute('data-n-edit').split(':');
            openNoteEditorSheet(parseInt(p[0], 10), parseInt(p[1], 10), renderTab);
          });
        });
        body.querySelectorAll('[data-n-jump]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const p = btn.getAttribute('data-n-jump').split(':');
            openSurahOrAyahInPreferredMode(parseInt(p[0], 10), parseInt(p[1], 10));
          });
        });
        body.querySelectorAll('[data-n-del]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const p = btn.getAttribute('data-n-del').split(':');
            saveNoteText(parseInt(p[0], 10), parseInt(p[1], 10), '');
            renderTab();
          });
        });
        return;
      }

      if (rt.bookmarksTab !== 'khatm') return;
      const kh = q.khatm;
      const pagesRead = Math.max(0, Math.min(610, parseInt(kh.pagesRead, 10) || 0));
      const targetDays = parseInt(kh.targetDays, 10) || 30;
      const remaining = Math.max(0, 610 - pagesRead);
      const perDay = Math.ceil(610 / targetDays);
      const perPrayer = (perDay / 5).toFixed(1).replace(/\.0$/, '');
      const pct = Math.round((pagesRead / 610) * 100);

      body.innerHTML =
        '<div class="aeq-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;">' +
            '<strong>' + esc(L('Khatm-ul-Qur\'an Progress', 'ختمِ قرآن کی پیش رفت')) + '</strong>' +
            '<span class="aeq-accent" style="font-weight:700;"><bdi dir="ltr">' + pagesRead + ' / 610</bdi> (' + pct + '%)</span>' +
          '</div>' +
          '<div class="aeq-prog-track" style="margin-bottom:12px;"><div class="aeq-prog-fill" style="width:' + pct + '%;"></div></div>' +
          '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;text-align:center;margin-bottom:14px;">' +
            '<div style="padding:10px 6px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);"><div style="font-size:1.1rem;font-weight:700;">' + perDay + '</div><div class="aeq-muted" style="font-size:0.74rem;">' + esc(L('Pages / Day', 'صفحات روزانہ')) + '</div></div>' +
            '<div style="padding:10px 6px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);"><div style="font-size:1.1rem;font-weight:700;">' + perPrayer + '</div><div class="aeq-muted" style="font-size:0.74rem;">' + esc(L('Pages / Salah', 'صفحات فی نماز')) + '</div></div>' +
            '<div style="padding:10px 6px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);"><div style="font-size:1.1rem;font-weight:700;">' + remaining + '</div><div class="aeq-muted" style="font-size:0.74rem;">' + esc(L('Pages Left', 'باقی صفحات')) + '</div></div>' +
          '</div>' +
          '<div class="aeq-sheet-label"><span>' + esc(L('Completion Target', 'مکمل کرنے کا ہدف')) + '</span></div>' +
          '<div class="aeq-seg" style="margin-bottom:14px;">' +
            [15, 30, 60, 90].map(function (d) {
              return '<button type="button" class="aeq-seg-btn' + (targetDays === d ? ' active' : '') + '" data-kh-days="' + d + '">' + d + ' ' + esc(L('Days', 'دن')) + '</button>';
            }).join('') +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" data-kh-add="1" style="flex:1;">' + esc(L('+1 Page Read', '+۱ صفحہ پڑھا')) + '</button>' +
            '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" data-kh-add="4">+4</button>' +
            '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" data-kh-add="20">+20 (1 Juz)</button>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-kh-add="-1">-1</button>' +
          '</div>' +
          '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-kh-sync" style="flex:1;">' + esc(L('Use Current Page (p.' + q.lastPage + ')', 'موجودہ صفحہ (ص ' + q.lastPage + ') لگائیں')) + '</button>' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-kh-reset">' + esc(L('Reset', 'ری سیٹ')) + '</button>' +
          '</div>' +
        '</div>';

      body.querySelectorAll('[data-kh-days]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          kh.targetDays = parseInt(btn.getAttribute('data-kh-days'), 10);
          saveState();
          renderTab();
        });
      });
      body.querySelectorAll('[data-kh-add]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const delta = parseInt(btn.getAttribute('data-kh-add'), 10);
          kh.pagesRead = Math.max(0, Math.min(610, pagesRead + delta));
          q.khatmPagesRead = kh.pagesRead;
          saveState();
          haptic('light');
          renderTab();
        });
      });
      const khSyncBtn = body.querySelector('#ae-kh-sync');
      if (khSyncBtn) {
        khSyncBtn.addEventListener('click', function () {
          kh.pagesRead = q.lastPage;
          q.khatmPagesRead = kh.pagesRead;
          saveState();
          toast(L('Updated to page ' + q.lastPage, 'صفحہ ' + q.lastPage + ' محفوظ ہو گیا'));
          renderTab();
        });
      }
      const khResetBtn = body.querySelector('#ae-kh-reset');
      if (khResetBtn) {
        khResetBtn.addEventListener('click', function () {
          kh.pagesRead = 0;
          kh.visitedPages = [];
          q.khatmPagesRead = 0;
          saveState();
          renderTab();
        });
      }
    }

    container.querySelectorAll('[data-bmtab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        rt.bookmarksTab = btn.getAttribute('data-bmtab');
        container.querySelectorAll('[data-bmtab]').forEach(function (b) {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        renderTab();
      });
    });

    renderTab();
  }

  /* ------------------------------------------------------------------------
     8. Ma'ariful Qur'an Commentary & Hifz Recall Studio ('quran-tafsir')
     ------------------------------------------------------------------------ */
  async function renderTafsirView(container, params) {
    ensureModuleStyles();
    rt.currentView = 'quran-tafsir';
    const q = getQState();
    if (params && params.tab) rt.tafsirTab = params.tab;
    if (params && params.lang) rt.tafsirLang = params.lang;
    if (!rt.tafsirLang) rt.tafsirLang = isUr() ? 'ur' : 'en';
    if (params && params.surah) rt.tafsirSurah = parseInt(params.surah, 10) || 67;
    else if (!rt.tafsirSurah) rt.tafsirSurah = q.lastSurah || 67;
    if (params && params.ayah) rt.tafsirAyah = parseInt(params.ayah, 10) || 1;

    setTopbar({
      title: fmTitle('quran_tafsir', 'Tafsir & Hifz', 'تفسیر اور حفظ'),
      productKey: 'quran',
      showSearch: false
    });

    const tabs = fmOrder([
      { fid: 'tafsir_tab_commentary', id: 'tafsir', en: 'Tafsir', ur: 'تفسیر' },
      { fid: 'tafsir_tab_hifz', id: 'hifz', en: 'Hifz', ur: 'حفظ' },
      { fid: 'tafsir_tab_roots', id: 'roots', en: 'Roots', ur: 'مادّے' },
      { fid: 'tafsir_tab_mutashabihat', id: 'mutashabihat', en: 'Similar', ur: 'متشابہات' }
    ], 'fid');

    if (!tabs.length) {
      container.innerHTML =
        '<div class="ae-q-wrap ae-q-read">' +
          '<div class="aeq-card aeq-muted" style="text-align:center;padding:28px 16px;">' +
            esc(L('No options are currently available in this section.', 'اس حصے میں فی الحال کوئی اختیار دستیاب نہیں ہے۔')) +
          '</div>' +
        '</div>';
      return function () {};
    }
    if (!tabs.some(function (t) { return t.id === rt.tafsirTab; })) {
      rt.tafsirTab = tabs[0].id;
    }

    container.innerHTML =
      '<div class="ae-q-wrap ae-q-read">' +
        '<div class="ae-seg" style="margin-bottom:12px;">' +
          tabs.map(function (t) {
            return '<button type="button" class="ae-seg-btn' + (rt.tafsirTab === t.id ? ' active' : '') + '" style="white-space:nowrap;" data-ttab="' + t.id + '" data-tafsir-tab="' + t.id + '" aria-pressed="' + (rt.tafsirTab === t.id) + '">' + esc(fmTitle(t.fid, t.en, t.ur)) + '</button>';
          }).join('') +
        '</div>' +
        '<div id="ae-tafsir-body"></div>' +
      '</div>';

    const body = container.querySelector('#ae-tafsir-body');
    let tafsirSeq = 0;

    function buildPickerHtml(sId, aNum) {
      const surahs = getSurahList();
      const sm = getSurahMeta(sId);
      const safeA = Math.max(1, Math.min(sm.verses, aNum));
      return '<div class="aeq-card" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
        '<select id="ae-tf-surah" class="ae-select" style="flex:2 1 160px;" aria-label="Select Surah">' +
          surahs.map(function (s) {
            return '<option value="' + s.id + '"' + (s.id === sId ? ' selected' : '') + '>' + esc(s.id + '. ' + (isUr() ? s.name_ur : s.name_en)) + '</option>';
          }).join('') +
        '</select>' +
        '<div style="display:flex;align-items:center;gap:4px;flex:1 1 120px;">' +
          '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-tf-prev" aria-label="Previous Ayah">-</button>' +
          '<input type="number" id="ae-tf-ayah" class="ae-input" style="padding:8px 6px;text-align:center;" min="1" max="' + sm.verses + '" value="' + safeA + '" aria-label="Ayah Number">' +
          '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-tf-next" aria-label="Next Ayah">+</button>' +
        '</div>' +
      '</div>';
    }

    async function renderTab() {
      const mySeq = ++tafsirSeq;
      const AE = getAE();
      const sId = rt.tafsirSurah || 67;
      const sm = getSurahMeta(sId);
      const aNum = Math.max(1, Math.min(sm.verses, rt.tafsirAyah || 1));
      rt.tafsirAyah = aNum;

      if (rt.tafsirTab === 'tafsir') {
        const langOpts = fmOrder([
          { fid: 'tafsir_lang_en', id: 'en', en: "English (Ma'ariful)", ur: "English (Ma'ariful)", cls: '', attrs: '' },
          { fid: 'tafsir_lang_ur', id: 'ur', en: 'اردو (تفسیر ابنِ کثیر)', ur: 'اردو (تفسیر ابنِ کثیر)', cls: ' ae-ur', attrs: ' lang="ur" dir="rtl"' }
        ], 'fid');
        if (!langOpts.length) {
          body.innerHTML = buildPickerHtml(sId, aNum) +
            '<div class="aeq-card aeq-muted" style="text-align:center;padding:24px;">' +
              esc(L('No Tafsir commentary languages are currently enabled.', 'فی الحال کوئی تفسیر زبان فعال نہیں ہے۔')) +
            '</div>';
          bindPickerEvents();
          return;
        }
        if (!langOpts.some(function (o) { return o.id === rt.tafsirLang; })) {
          rt.tafsirLang = langOpts[0].id;
        }
        const tfLang = rt.tafsirLang === 'ur' ? 'ur' : 'en';
        const isUrTafsir = tfLang === 'ur';
        const showTfShare = fmVis('tafsir_ayah_share');
        const showTfCopy = fmVis('tafsir_copy_commentary');
        const langSwitcherHtml =
          '<div class="aeq-seg" style="margin-bottom:12px;" role="group" aria-label="' + esc(L('Tafsir Language', 'تفسیر کی زبان')) + '">' +
            langOpts.map(function (o) {
              const active = tfLang === o.id;
              return '<button type="button" class="aeq-seg-btn' + o.cls + (active ? ' active' : '') + '" data-tf-lang="' + o.id + '" aria-pressed="' + active + '"' + o.attrs + '>' + esc(fmTitle(o.fid, o.en, o.ur)) + '</button>';
            }).join('') +
          '</div>';

        body.innerHTML = buildPickerHtml(sId, aNum) + langSwitcherHtml +
          '<div id="ae-tafsir-host" class="aeq-card" style="text-align:center;padding:28px;">' +
            esc(isUrTafsir ? 'تفسیر ابنِ کثیر لوڈ ہو رہی ہے...' : L("Loading Ma'ariful Qur'an...", 'معارف القرآن لوڈ ہو رہی ہے...')) +
          '</div>';

        const tafsirPromise = isUrTafsir
          ? loadUrduTafsir(sId).catch(function () { return null; })
          : (typeof AE.loadTafsir === 'function' ? AE.loadTafsir(sId).catch(function () { return null; }) : Promise.resolve(null));

        const [sData, tafData] = await Promise.all([
          typeof AE.loadSurah === 'function' ? AE.loadSurah(sId).catch(function () { return null; }) : Promise.resolve(global.SURAH_DATA && global.SURAH_DATA[sId]),
          tafsirPromise
        ]);
        if (mySeq !== tafsirSeq || rt.currentView !== 'quran-tafsir' || rt.tafsirTab !== 'tafsir' || rt.tafsirLang !== tfLang || !container.isConnected) return;

        const vObj = sData && sData.verses ? sData.verses[aNum - 1] : null;
        let tafGroup = null;
        if (tafData && Array.isArray(tafData.g)) {
          tafGroup = tafData.g.find(function (g) { return g[0] <= aNum && aNum <= g[1]; }) || tafData.g[0];
        }
        const vk = sId + ':' + aNum;
        const bm = isBookmarked(vk);
        const rawTaf = tafGroup ? String(tafGroup[2] || '').replace(/<[^>]+>/g, '') : '';
        const tafText = rawTaf ? cleanText(rawTaf) : (isUrTafsir ? 'اس آیت کی اردو تفسیر دستیاب نہیں ہے۔' : L('Tafsir is not available for this Ayah.', 'اس آیت کی تفسیر دستیاب نہیں ہے۔'));
        const rangeLabel = tafGroup
          ? (tafGroup[0] === tafGroup[1]
            ? (isUrTafsir ? ('آیت ' + toArNum(tafGroup[0])) : ('Ayah ' + tafGroup[0]))
            : (isUrTafsir ? ('آیات ' + toArNum(tafGroup[0]) + ' تا ' + toArNum(tafGroup[1])) : ('Ayahs ' + tafGroup[0] + '-' + tafGroup[1])))
          : (isUrTafsir ? ('آیت ' + toArNum(aNum)) : ('Ayah ' + aNum));

        body.innerHTML =
          buildPickerHtml(sId, aNum) +
          langSwitcherHtml +
          (vObj ? (
            '<div class="aeq-card">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
                '<span class="aeq-ayah-badge">' + esc(isUr() ? sm.name_ur : sm.name_en) + ' · <bdi dir="ltr">' + esc(vk) + '</bdi></span>' +
                '<div style="display:flex;gap:4px;">' +
                  '<button type="button" class="aeq-act-btn' + (bm ? ' is-bm' : '') + '" id="ae-tf-bm" aria-label="Bookmark Ayah"><span class="material-symbols-rounded" aria-hidden="true">' + (bm ? 'bookmark' : 'bookmark_border') + '</span></button>' +
                  (showTfShare ? '<button type="button" class="aeq-act-btn" id="ae-tf-share" aria-label="Share Ayah"><span class="material-symbols-rounded" aria-hidden="true">share</span></button>' : '') +
                  (showTfCopy ? '<button type="button" class="aeq-act-btn" id="ae-tf-copy" aria-label="Copy Commentary"><span class="material-symbols-rounded" aria-hidden="true">content_copy</span></button>' : '') +
                '</div>' +
              '</div>' +
              '<div class="ae-ayah-ar" lang="ar" dir="rtl">' + esc(stripPUA(vObj.arabic)) + '</div>' +
              (vObj.trans_en ? '<div class="ae-trans-en aeq-trans-en">' + esc(cleanText(vObj.trans_en)) + '</div>' : '') +
              (vObj.trans_ur ? '<div class="ae-trans-ur aeq-trans-ur" lang="ur" dir="rtl">' + esc(vObj.trans_ur) + '</div>' : '') +
            '</div>'
          ) : '') +

          (fmVis('tafsir_tab_hifz') ? (
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-block" id="ae-switch-hifz" style="margin-bottom:12px;">' +
              '<span class="material-symbols-rounded" aria-hidden="true">visibility_off</span>' +
              '<span>' + esc(L('Practice Hifz', 'حفظ کی مشق کریں')) + '</span>' +
            '</button>'
          ) : '') +

          '<div class="aeq-card" id="ae-tafsir-host">' +
            (isUrTafsir ? (
              '<div class="aeq-accent ae-ur" lang="ur" dir="rtl" style="font-size:1.05rem;margin-bottom:4px;text-align:right;">تفسیر ابنِ کثیر (اردو) · امام اسماعیل بن کثیرؒ</div>' +
              '<div class="ae-ur" lang="ur" dir="rtl" style="font-size:1.15rem;margin-bottom:10px;text-align:right;color:var(--text-muted);">' + esc('سورۃ ' + sm.name_ur + ' · ' + rangeLabel) + '</div>' +
              '<div class="aeq-tafsir-ur" lang="ur" dir="rtl">' + esc(tafText) + '</div>'
            ) : (
              '<div class="aeq-accent" style="font-size:0.76rem;font-weight:700;text-transform:uppercase;margin-bottom:4px;">' + esc("Ma'ariful Qur'an · Mufti Muhammad Shafi (RA)") + '</div>' +
              '<div style="font-weight:700;margin-bottom:10px;">' + esc(sm.name_en + ' · ' + rangeLabel) + '</div>' +
              '<div style="font-size:0.94rem;line-height:1.72;white-space:pre-wrap;direction:ltr;">' + esc(tafText) + '</div>'
            )) +
          '</div>';

        bindPickerEvents();
        body.querySelectorAll('[data-tf-lang]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const nextLang = btn.getAttribute('data-tf-lang') === 'ur' ? 'ur' : 'en';
            if (rt.tafsirLang === nextLang) return;
            rt.tafsirLang = nextLang;
            haptic('light');
            renderTab();
          });
        });
        const sw = body.querySelector('#ae-switch-hifz');
        if (sw) sw.addEventListener('click', function () {
          rt.tafsirTab = 'hifz';
          container.querySelectorAll('[data-ttab]').forEach(function (b) {
            const on = b.getAttribute('data-ttab') === 'hifz';
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
          });
          renderTab();
        });
        const bmBtn = body.querySelector('#ae-tf-bm');
        if (bmBtn) bmBtn.addEventListener('click', function () {
          const added = toggleBookmark(sId, aNum, vObj ? vObj.arabic : '');
          bmBtn.classList.toggle('is-bm', added);
          bmBtn.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">' + (added ? 'bookmark' : 'bookmark_border') + '</span>';
        });
        const shBtn = body.querySelector('#ae-tf-share');
        if (shBtn && vObj) shBtn.addEventListener('click', function () {
          haptic('light');
          shareAyahCalligraphyCard(sId, aNum, vObj);
        });
        const cpBtn = body.querySelector('#ae-tf-copy');
        if (cpBtn) cpBtn.addEventListener('click', function () {
          const srcTag = isUrTafsir ? ('[تفسیر ابنِ کثیر ' + vk + ']') : ('[Ma\'ariful Qur\'an ' + vk + ']');
          copyText((vObj ? stripPUA(vObj.arabic) + '\n' : '') + tafText.slice(0, 1200) + '\n' + srcTag, L('Commentary copied', 'تفسیر کاپی ہو گئی'));
        });
        return;
      }

      if (rt.tafsirTab === 'hifz') {
        const curQ = getQState();
        if (!rt.hifzModeUserPicked) {
          rt.hifzMode = curQ.hifzBlurMode === 'all' ? 'blur-all' : 'first-word';
        }
        const hifzModes = fmOrder([
          { fid: 'hifz_mode_first_word', id: 'first-word', en: 'First Word Visible', ur: 'پہلا لفظ ظاہر' },
          { fid: 'hifz_mode_hide_all', id: 'blur-all', en: 'Hide All Words', ur: 'تمام الفاظ پوشیدہ' }
        ], 'fid');
        if (hifzModes.length && !hifzModes.some(function (m) { return m.id === rt.hifzMode; })) {
          rt.hifzMode = hifzModes[0].id;
        }
        const showHifzListen = fmVis('hifz_audio_listen');

        body.innerHTML = buildPickerHtml(sId, aNum) +
          '<div class="aeq-card" style="text-align:center;padding:24px;">' + esc(L('Loading Hifz verses...', 'آیات لوڈ ہو رہی ہیں...')) + '</div>';
        const sData = typeof AE.loadSurah === 'function' ? await AE.loadSurah(sId).catch(function () { return null; }) : (global.SURAH_DATA && global.SURAH_DATA[sId]);
        if (mySeq !== tafsirSeq || rt.currentView !== 'quran-tafsir' || rt.tafsirTab !== 'hifz' || !container.isConnected) return;

        const sliceEnd = Math.min(sm.verses, aNum + 6);
        const verses = sData && sData.verses ? sData.verses.slice(aNum - 1, sliceEnd) : [];

        body.innerHTML =
          buildPickerHtml(sId, aNum) +
          '<div class="aeq-card" style="display:flex;flex-direction:column;gap:10px;">' +
            (hifzModes.length ? (
              '<div class="aeq-seg">' +
                hifzModes.map(function (m) {
                  return '<button type="button" class="aeq-seg-btn' + (rt.hifzMode === m.id ? ' active' : '') + '" data-hm="' + m.id + '" aria-pressed="' + (rt.hifzMode === m.id) + '">' + esc(fmTitle(m.fid, m.en, m.ur)) + '</button>';
                }).join('') +
              '</div>'
            ) : '') +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-hifz-toggle" style="flex:1;">' + esc(rt.hifzRevealAll ? L('Hide All', 'سب چھپائیں') : L('Reveal All', 'سب ظاہر کریں')) + '</button>' +
              (showHifzListen ? '<button type="button" class="ae-btn ae-btn-primary ae-btn-sm" id="ae-hifz-listen"><span class="material-symbols-rounded" aria-hidden="true">volume_up</span><span>' + esc(L('Listen', 'سنیں')) + '</span></button>' : '') +
            '</div>' +
            '<div class="aeq-muted" style="font-size:0.8rem;">' + esc(L('Tap any blurred word to reveal or re-hide it.', 'کسی بھی دھندلے لفظ کو دیکھنے کے لیے اس پر ٹیپ کریں۔')) + '</div>' +
          '</div>' +
          verses.map(function (v) {
            const words = Array.isArray(v.words) ? v.words : [];
            return '<div class="aeq-card">' +
              '<div class="aeq-ayah-badge" style="margin-bottom:8px;"><bdi dir="ltr">' + sId + ':' + v.ayah + '</bdi></div>' +
              '<div class="ae-ayah-ar" lang="ar" dir="rtl">' +
                words.map(function (w, idx) {
                  const shouldBlur = rt.hifzMode === 'blur-all' || idx > 0;
                  const cls = 'ae-hifz-word' + (shouldBlur ? ' blurred ae-hifz-blur' : '') + (shouldBlur && rt.hifzRevealAll ? ' revealed' : '');
                  return '<span class="' + cls + '" role="button" tabindex="0">' + esc(w.ar) + '</span>';
                }).join(' ') +
              '</div>' +
            '</div>';
          }).join('');

        bindPickerEvents();
        body.querySelectorAll('[data-hm]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            rt.hifzMode = btn.getAttribute('data-hm');
            rt.hifzModeUserPicked = true;
            rt.hifzRevealAll = false;
            renderTab();
          });
        });
        const hifzToggleBtn = body.querySelector('#ae-hifz-toggle');
        if (hifzToggleBtn) {
          hifzToggleBtn.addEventListener('click', function () {
            rt.hifzRevealAll = !rt.hifzRevealAll;
            body.querySelectorAll('.ae-hifz-word.blurred').forEach(function (w) {
              w.classList.toggle('revealed', rt.hifzRevealAll);
            });
            hifzToggleBtn.textContent = rt.hifzRevealAll ? L('Hide All', 'سب چھپائیں') : L('Reveal All', 'سب ظاہر کریں');
          });
        }
        const hifzListenBtn = body.querySelector('#ae-hifz-listen');
        if (hifzListenBtn) {
          hifzListenBtn.addEventListener('click', function () {
            playAyahFromSurah(sId, aNum, sm.verses);
          });
        }
        body.querySelectorAll('.ae-hifz-word.blurred').forEach(function (w) {
          w.addEventListener('click', function () {
            haptic('light');
            w.classList.toggle('revealed');
          });
          w.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              haptic('light');
              w.classList.toggle('revealed');
            }
          });
        });
        return;
      }

      if (rt.tafsirTab === 'roots') {
        const wr = global.DeenWordRoots || {};
        const lexicon = wr.ROOT_LEXICON || {};
        const keys = Object.keys(lexicon);
        body.innerHTML =
          '<div class="aeq-search-wrap">' +
            '<input type="search" id="ae-root-q" class="aeq-search" value="' + esc(rt.rootQuery) + '" placeholder="' + esc(L('Enter Arabic word (الحمد), root (رحم), or meaning...', 'عربی لفظ، مادہ (رحم) یا معنی تلاش کریں...')) + '" aria-label="Search Quranic Roots">' +
          '</div>' +
          '<div id="ae-root-analysis"></div>' +
          '<div id="ae-root-list"></div>';

        const rInput = body.querySelector('#ae-root-q');
        const rAna = body.querySelector('#ae-root-analysis');
        const rList = body.querySelector('#ae-root-list');

        function renderRoots() {
          const term = (rt.rootQuery || '').trim();
          const low = term.toLowerCase();
          if (term && /[\u0600-\u06FF]/.test(term) && typeof wr.analyzeWord === 'function') {
            const res = wr.analyzeWord(term);
            if (res) {
              rAna.innerHTML =
                '<div class="aeq-card aeq-card-emerald">' +
                  '<div class="aeq-sec-title" style="margin-bottom:4px;">' + esc(L('Detected Arabic Root', 'شناخت شدہ عربی مادہ')) + '</div>' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">' +
                    '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.75rem;">' + esc(term) + '</span>' +
                    '<strong class="ae-ar aeq-accent" lang="ar" dir="rtl" style="font-size:1.6rem;">' + esc(res.spacedRoot || res.root || '-') + '</strong>' +
                  '</div>' +
                  (res.pos ? '<div class="aeq-muted" style="font-size:0.82rem;margin-bottom:4px;">' + esc(res.pos) + '</div>' : '') +
                  (res.meaningEn ? '<div style="font-size:0.9rem;margin-bottom:4px;">' + esc(res.meaningEn) + '</div>' : '') +
                  (res.meaningUr ? '<div class="ae-ur" lang="ur" dir="rtl" style="font-size:1.2rem;">' + esc(res.meaningUr) + '</div>' : '') +
                '</div>';
            }
          } else {
            rAna.innerHTML = '';
          }

          const normTerm = normalizeArabicSearch(term);
          const normTermCompact = normTerm.replace(/\s+/g, '');
          const matches = keys.filter(function (k) {
            if (!low) return true;
            const e = lexicon[k];
            const nk = normalizeArabicSearch(k).replace(/\s+/g, '');
            return k.includes(term) || (normTermCompact && nk.includes(normTermCompact)) ||
              (e.en && e.en.toLowerCase().includes(low)) ||
              (e.ur && normalizeArabicSearch(e.ur).includes(normTerm));
          }).slice(0, 60);

          rList.innerHTML =
            matches.map(function (k) {
              const e = lexicon[k];
              return '<div class="aeq-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">' +
                '<div style="min-width:0;flex:1;">' +
                  '<div style="font-size:0.92rem;font-weight:600;">' + esc(e.en) + '</div>' +
                  '<div class="ae-ur aeq-muted" lang="ur" dir="rtl" style="font-size:1.15rem;">' + esc(e.ur) + '</div>' +
                '</div>' +
                '<div class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:1.55rem;flex:0 0 auto;">' + esc(k.split('').join(' ')) + '</div>' +
              '</div>';
            }).join('');
        }
        if (rInput) rInput.addEventListener('input', function () { rt.rootQuery = rInput.value; renderRoots(); });
        renderRoots();
        return;
      }

      if (rt.tafsirTab !== 'mutashabihat') return;
      const allMuta = Array.isArray(global.MYQURAN_MUTASHABIHAT) ? global.MYQURAN_MUTASHABIHAT : [];
      const cats = ['all'];
      allMuta.forEach(function (m) { if (m.category && !cats.includes(m.category)) cats.push(m.category); });

      body.innerHTML =
        '<div class="aeq-search-wrap">' +
          '<input type="search" id="ae-muta-q" class="aeq-search" value="' + esc(rt.mutaQuery) + '" placeholder="' + esc(L('Search similar verses by Surah, topic, or phrase...', 'متشابہات تلاش کریں...')) + '" aria-label="Search Similar Verses">' +
        '</div>' +
        '<div class="aeq-hscroll" style="margin-bottom:10px;">' +
          cats.slice(0, 12).map(function (c) {
            return '<button type="button" class="aeq-chip' + (rt.mutaCat === c ? ' active' : '') + '" data-mcat="' + esc(c) + '">' + esc(c === 'all' ? L('All (' + allMuta.length + ')', 'سب (' + allMuta.length + ')') : c) + '</button>';
          }).join('') +
        '</div>' +
        '<div id="ae-muta-list"></div>';

      const mInput = body.querySelector('#ae-muta-q');
      const mList = body.querySelector('#ae-muta-list');

      function renderMuta() {
        const term = (rt.mutaQuery || '').trim();
        const low = term.toLowerCase();
        const normTerm = normalizeArabicSearch(term);
        const list = allMuta.filter(function (m) {
          if (rt.mutaCat !== 'all' && m.category !== rt.mutaCat) return false;
          if (!low) return true;
          return (m.title && m.title.toLowerCase().includes(low)) ||
            (m.title_ur && normalizeArabicSearch(m.title_ur).includes(normTerm)) ||
            (m.dabit_en && m.dabit_en.toLowerCase().includes(low)) ||
            (m.dabit_ur && normalizeArabicSearch(m.dabit_ur).includes(normTerm)) ||
            (m.category && m.category.toLowerCase().includes(low)) ||
            (Array.isArray(m.verses) && m.verses.some(function (v) { return (v.ref && v.ref.toLowerCase().includes(low)) || (v.ar && normalizeArabicSearch(v.ar).includes(normTerm)); }));
        });

        if (!list.length) {
          mList.innerHTML = '<div class="aeq-card aeq-muted" style="text-align:center;padding:24px;">' + esc(L('No similar verses matched.', 'کوئی متشابہ آیت نہیں ملی۔')) + '</div>';
          return;
        }

        mList.innerHTML = list.map(function (m) {
          return '<div class="aeq-card">' +
            '<div class="aeq-accent" style="font-size:0.74rem;font-weight:700;text-transform:uppercase;margin-bottom:4px;">' + esc(m.category || '') + '</div>' +
            '<div style="font-weight:700;margin-bottom:6px;">' + esc(cleanText(isUr() ? (m.title_ur || m.title) : m.title)) + '</div>' +
            '<div class="' + (isUr() ? 'ae-ur ' : '') + 'aeq-card-emerald" style="font-size:0.88rem;line-height:' + (isUr() ? '1.95' : '1.6') + ';padding:8px 10px;border-radius:10px;margin-bottom:10px;">' +
              esc(cleanText(isUr() ? (m.dabit_ur || m.dabit_en) : m.dabit_en)) +
            '</div>' +
            (m.verses || []).map(function (v) {
              return '<div style="padding:8px 0;border-top:1px dashed var(--border);">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
                  '<span class="aeq-ayah-badge"><bdi dir="ltr">' + esc(v.ref || (v.s + ':' + v.a)) + '</bdi></span>' +
                  '<button type="button" class="aeq-chip" style="min-height:34px;padding:4px 10px;font-size:0.76rem;" data-mv-s="' + v.s + '" data-mv-a="' + v.a + '">' + esc(L('Open', 'کھولیں')) + '</button>' +
                '</div>' +
                '<div class="ae-ar" lang="ar" dir="rtl" style="font-size:clamp(20px,calc(var(--arabic-fs,30px) * 0.82),36px);line-height:1.95;text-align:right;">' + esc(v.ar) + '</div>' +
              '</div>';
            }).join('') +
          '</div>';
        }).join('');

        mList.querySelectorAll('[data-mv-s]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            openSurahOrAyahInPreferredMode(parseInt(btn.getAttribute('data-mv-s'), 10), parseInt(btn.getAttribute('data-mv-a'), 10));
          });
        });
      }

      if (mInput) mInput.addEventListener('input', function () { rt.mutaQuery = mInput.value; renderMuta(); });
      body.querySelectorAll('[data-mcat]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          rt.mutaCat = chip.getAttribute('data-mcat');
          body.querySelectorAll('[data-mcat]').forEach(function (c) { c.classList.toggle('active', c === chip); });
          renderMuta();
        });
      });
      renderMuta();
    }

    function bindPickerEvents() {
      const sel = body.querySelector('#ae-tf-surah');
      const aInp = body.querySelector('#ae-tf-ayah');
      const prev = body.querySelector('#ae-tf-prev');
      const next = body.querySelector('#ae-tf-next');
      if (sel) sel.addEventListener('change', function () { rt.tafsirSurah = parseInt(sel.value, 10); rt.tafsirAyah = 1; renderTab(); });
      if (aInp) aInp.addEventListener('change', function () { rt.tafsirAyah = parseInt(aInp.value, 10) || 1; renderTab(); });
      if (prev) prev.addEventListener('click', function () { if (rt.tafsirAyah > 1) { rt.tafsirAyah--; renderTab(); } });
      if (next) next.addEventListener('click', function () {
        const max = getSurahMeta(rt.tafsirSurah).verses;
        if (rt.tafsirAyah < max) { rt.tafsirAyah++; renderTab(); }
      });
    }

    container.querySelectorAll('[data-ttab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        rt.tafsirTab = btn.getAttribute('data-ttab');
        container.querySelectorAll('[data-ttab]').forEach(function (b) {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        renderTab();
      });
    });

    renderTab();
    return function () { tafsirSeq++; };
  }

  /* ------------------------------------------------------------------------
     9. Noorani Qaidah - Hardoi Edition ('quran-qaida')
     ------------------------------------------------------------------------ */
  function stopQaidaAutoPlay() {
    rt.qaidaPlaying = false;
    if (rt.qaidaPlayTimer) { clearTimeout(rt.qaidaPlayTimer); rt.qaidaPlayTimer = null; }
    stopQaidaAudio();
  }

  function pad2(n) {
    const num = Math.max(1, Math.min(56, parseInt(n, 10) || 1));
    return num < 10 ? ('0' + num) : String(num);
  }

  function getTakhtiCells(takhti) {
    const qc = global.QAIDA_CURRICULUM || {};
    const tid = takhti ? takhti.id : 1;
    const defaultTip = cleanText(isUr() ? (takhti && takhti.goalUr) : (takhti && takhti.goalEn)) || '';
    const letterByAr = Object.create(null);
    if (Array.isArray(qc.letters)) {
      qc.letters.forEach(function (lt) {
        if (lt && lt.ar) letterByAr[lt.ar] = lt;
      });
    }

    if (takhti && Array.isArray(takhti.blocks) && takhti.blocks.length) {
      const out = [];
      let sectionTip = defaultTip;

      takhti.blocks.forEach(function (blk) {
        if (!blk || typeof blk !== 'object') return;
        if (blk.type === 'rule_box' && blk.textUr) {
          sectionTip = isUr() ? blk.textUr : (defaultTip || blk.textUr);
          return;
        }
        if (blk.type === 'part_banner' && blk.textUr) {
          sectionTip = isUr() ? blk.textUr : (defaultTip || blk.textUr);
          return;
        }
        if (Array.isArray(blk.cells)) {
          blk.cells.forEach(function (c) {
            if (typeof c === 'string') out.push({ ar: c, tr: '', tip: blk.titleEn || sectionTip });
            else if (c && c.ar) out.push({ ar: c.ar, tr: c.tr || (isUr() ? c.nameUr : c.nameRo) || '', tip: c.tip || blk.titleEn || sectionTip });
          });
          return;
        }
        if (blk.type === 'mufradat_grid' || blk.type === 'drill_grid' || blk.type === 'murakkabat_group') {
          const rows = Array.isArray(blk.rows) ? blk.rows : [];
          rows.forEach(function (row) {
            if (!Array.isArray(row)) return;
            row.forEach(function (c) {
              if (!c || c.empty || c.ornament || !c.ar) return;
              const lt = letterByAr[c.ar];
              let lbl = '';
              if (lt) lbl = isUr() ? lt.nameUr : lt.nameRo;
              else if (c.nameUr) lbl = c.nameUr;
              else if (Array.isArray(c.parts) && c.parts.length) lbl = c.parts.join(' + ');
              const tipTxt = lt
                ? (isUr() ? lt.makhrajUr : lt.makhrajEn)
                : (blk.headingAr ? (L('Practice: ', 'مشق: ') + blk.headingAr + ' - ' + sectionTip) : sectionTip);
              out.push({
                ar: c.ar,
                tr: lbl,
                tip: tipTxt,
                heavy: lt ? !!lt.heavy : false,
                forms: lt ? lt.forms : null
              });
            });
          });
          return;
        }
        if (blk.type === 'drill_rows') {
          const rows = Array.isArray(blk.rows) ? blk.rows : [];
          rows.forEach(function (r) {
            const items = Array.isArray(r && r.items) ? r.items : [];
            items.forEach(function (it) {
              if (!it || !it.ar) return;
              out.push({
                ar: it.ar,
                tr: it.tr || '',
                tip: it.tip || sectionTip,
                wide: it.ar.length > 22
              });
            });
          });
          return;
        }
        if (blk.type === 'comparison_table') {
          const rows = Array.isArray(blk.rows) ? blk.rows : [];
          rows.forEach(function (row) {
            if (!Array.isArray(row)) return;
            row.forEach(function (c) {
              if (!c || (!c.display && !c.tanween)) return;
              out.push({
                ar: c.display || (c.tanween + ' | ' + (c.nunSakin || '')),
                audioAr: c.tanween || c.nunSakin || c.display,
                tr: L('Tanween = Noon Sakin', 'تنوین = نون ساکن'),
                tip: sectionTip
              });
            });
          });
          return;
        }
        if (blk.type === 'labeled_drills') {
          const groups = Array.isArray(blk.groups) ? blk.groups : [];
          groups.forEach(function (g) {
            const gLbl = (g && g.labelUr) || '';
            const rows = Array.isArray(g && g.rows) ? g.rows : [];
            rows.forEach(function (r) {
              if (!Array.isArray(r)) return;
              r.forEach(function (item) {
                const ar = typeof item === 'string' ? item : (item && item.ar);
                if (!ar) return;
                out.push({ ar: ar, tr: gLbl, tip: gLbl ? (gLbl + ' - ' + sectionTip) : sectionTip });
              });
            });
          });
          return;
        }
        if (blk.type === 'rasmul_khat') {
          const rows = Array.isArray(blk.rows) ? blk.rows : [];
          rows.forEach(function (row) {
            if (!Array.isArray(row)) return;
            row.forEach(function (rk) {
              if (!rk || !rk.written) return;
              const pron = rk.pronounced || rk.written;
              out.push({
                ar: rk.written,
                audioAr: pron,
                tr: L('Read: ', 'پڑھیں: ') + pron,
                tip: L('Written vs Pronounced: ' + pron + (rk.referenceUr ? ' (' + rk.referenceUr + ')' : ''), 'تلاوت: ' + pron + (rk.referenceUr ? ' (' + rk.referenceUr + ')' : ''))
              });
            });
          });
          return;
        }
        if (blk.type === 'waqf_signs') {
          const list = (Array.isArray(blk.rightColumn) ? blk.rightColumn : []).concat(Array.isArray(blk.leftColumn) ? blk.leftColumn : []);
          list.forEach(function (w) {
            if (!w || (!w.unicodeSign && !w.symbol)) return;
            out.push({
              ar: w.unicodeSign || w.symbol,
              audioAr: w.symbol || w.unicodeSign,
              tr: w.symbol || '',
              tip: w.explanationUr || sectionTip
            });
          });
          return;
        }
        if (blk.type === 'kalima' && blk.fullArabic) {
          out.push({
            ar: blk.fullArabic,
            tr: blk.badgeUr || '',
            tip: blk.fullTranslationUr || sectionTip,
            wide: true
          });
          return;
        }
        if (blk.type === 'azan' && Array.isArray(blk.lines)) {
          blk.lines.forEach(function (ln) {
            if (!ln || !ln.arabic) return;
            out.push({
              ar: ln.arabic,
              audioAr: cleanQaidaExactKey(ln.arabic),
              tr: L('Azan Line ' + ln.lineNum, 'اذان سطر ' + toArNum(ln.lineNum)),
              tip: sectionTip,
              wide: true
            });
          });
        }
      });

      if (out.length) return out;
    }

    if (tid === 1 && Array.isArray(qc.letters)) {
      return qc.letters.map(function (lt) {
        return {
          ar: lt.ar,
          tr: isUr() ? lt.nameUr : lt.nameRo,
          tip: isUr() ? lt.makhrajUr : lt.makhrajEn,
          heavy: !!lt.heavy,
          forms: lt.forms
        };
      });
    }
    if (tid === 25 && Array.isArray(qc.rasmulKhat)) {
      return qc.rasmulKhat.slice(0, 12).map(function (rk) {
        return {
          ar: rk.written,
          audioAr: rk.pronounced,
          tr: L('Read: ', 'پڑھیں: ') + rk.pronounced,
          tip: L('Written vs Pronounced: ' + rk.pronounced + ' (' + (rk.referenceUr || '') + ')', 'تلاوت: ' + rk.pronounced + ' (' + (rk.referenceUr || '') + ')')
        };
      });
    }
    if (tid === 26 && Array.isArray(qc.waqfSigns)) {
      return qc.waqfSigns.map(function (w) {
        return {
          ar: w.unicodeSign || w.symbol,
          tr: w.symbol,
          tip: w.explanationUr
        };
      });
    }
    return QAIDA_DRILLS[tid] || QAIDA_DRILLS[2];
  }

  function buildVocalTractSvg(activeZone) {
    const z = activeZone || 'all';
    function zoneAttrs(id, baseColor) {
      const isAll = z === 'all';
      const isHit = z === id;
      const fillOp = isHit ? '0.68' : (isAll ? '0.32' : '0.12');
      const strokeW = isHit ? '2.6' : '1.4';
      return 'class="aeq-vt-zone" data-vt-zone="' + id + '" fill="' + baseColor + '" fill-opacity="' + fillOp + '" stroke="' + baseColor + '" stroke-width="' + strokeW + '"';
    }
    return '<svg class="aeq-vt-svg" viewBox="0 0 320 230" role="img" aria-label="' + esc(L('Makharij Guide Diagram', 'مخارج گائیڈ نقشہ')) + '">' +
      '<defs>' +
        '<linearGradient id="aeq-vt-bg" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="currentColor" stop-opacity="0.06"/>' +
          '<stop offset="100%" stop-color="currentColor" stop-opacity="0.02"/>' +
        '</linearGradient>' +
      '</defs>' +
      // Head & neck sagittal profile silhouette
      '<path d="M115 20 C185 15 248 48 258 112 C264 150 245 186 232 218 L155 218 L155 186 C132 186 112 178 104 164 L96 154 C84 152 80 144 86 136 L78 128 C72 122 76 114 86 112 L74 96 C66 86 76 74 92 72 C95 45 102 26 115 20 Z" fill="url(#aeq-vt-bg)" stroke="currentColor" stroke-opacity="0.35" stroke-width="2"/>' +
      // 5. Al-Khayshum (Nasal Cavity)
      '<path ' + zoneAttrs('khayshum', '#8b5cf6') + ' d="M98 76 C122 52 174 52 194 74 C188 86 168 92 142 92 C118 92 104 86 98 76 Z"/>' +
      // 1. Al-Jawf (Empty Oral & Pharyngeal Air Cavity)
      '<path ' + zoneAttrs('jawf', '#d97706') + ' d="M106 106 C130 94 176 96 196 118 C206 130 206 152 198 168 C184 166 178 148 176 132 C164 114 134 110 108 120 Z"/>' +
      // 2. Al-Halq (Throat: Adna, Wasat, Aqsa)
      '<path ' + zoneAttrs('halq', '#0284c7') + ' d="M188 134 C208 134 218 156 218 212 L182 212 C182 174 180 152 188 134 Z"/>' +
      // 3. Al-Lisan (The Tongue)
      '<path ' + zoneAttrs('lisan', '#0f766e') + ' d="M104 134 C122 122 158 120 174 138 C182 148 180 166 166 172 C142 176 114 166 104 150 C98 143 99 138 104 134 Z"/>' +
      // 4. Ash-Shafatan (Upper & Lower Lips)
      '<g ' + zoneAttrs('shafatan', '#db2777') + '>' +
        '<ellipse cx="86" cy="119" rx="13" ry="8"/>' +
        '<ellipse cx="89" cy="144" rx="13" ry="8"/>' +
      '</g>' +
      // Clean Bilingual Callout Labels (pointer-events="none" so taps hit the anatomical zone path cleanly)
      '<g font-size="10.5" font-weight="700" fill="currentColor" pointer-events="none">' +
        '<text x="150" y="75" text-anchor="middle">' + esc(L('Khayshum', 'خیشوم')) + '</text>' +
        '<text x="154" y="112" text-anchor="middle">' + esc(L('Jawf', 'جوف')) + '</text>' +
        '<text x="142" y="152" text-anchor="middle">' + esc(L('Lisan', 'لسان')) + '</text>' +
        '<text x="200" y="184" text-anchor="middle">' + esc(L('Halq', 'حلق')) + '</text>' +
        '<text x="36" y="135" text-anchor="middle">' + esc(L('Shafatan', 'شفتان')) + '</text>' +
      '</g>' +
    '</svg>';
  }

  function generateQaidaQuizQuestion() {
    const qc = global.QAIDA_CURRICULUM || {};
    const letters = Array.isArray(qc.letters) ? qc.letters : [];
    const makharij = Array.isArray(qc.makharij) ? qc.makharij : [];
    const waqf = Array.isArray(qc.waqfSigns) ? qc.waqfSigns : [];

    const roll = Math.floor(Math.random() * 3);
    if (roll === 0 && letters.length >= 4) {
      const target = letters[Math.floor(Math.random() * letters.length)];
      const opts = [target];
      while (opts.length < 4) {
        const pick = letters[Math.floor(Math.random() * letters.length)];
        if (!opts.includes(pick)) opts.push(pick);
      }
      opts.sort(function () { return Math.random() - 0.5; });
      return {
        prompt: L('Identify this Arabic letter:', 'اس عربی حرف کی شناخت کریں:'),
        displayAr: target.ar,
        correctIdx: opts.indexOf(target),
        options: opts.map(function (o) { return isUr() ? o.nameUr : (o.nameRo + ' (' + o.nameUr + ')'); }),
        explain: isUr() ? target.makhrajUr : target.makhrajEn
      };
    }
    if (roll === 1 && letters.length && makharij.length >= 4) {
      const target = letters[Math.floor(Math.random() * letters.length)];
      const correctZone = makharij.find(function (m) { return m.id === target.zone; }) || makharij[0];
      const opts = [correctZone];
      while (opts.length < 4 && opts.length < makharij.length) {
        const pick = makharij[Math.floor(Math.random() * makharij.length)];
        if (!opts.includes(pick)) opts.push(pick);
      }
      opts.sort(function () { return Math.random() - 0.5; });
      return {
        prompt: L('Which Makhraj (Articulation Zone) produces this letter?', 'یہ حرف کس مخرج سے ادا ہوتا ہے؟'),
        displayAr: target.ar,
        correctIdx: opts.indexOf(correctZone),
        options: opts.map(function (z) { return isUr() ? z.nameUr : z.nameEn; }),
        explain: isUr() ? target.makhrajUr : target.makhrajEn
      };
    }
    if (waqf.length >= 4) {
      const target = waqf[Math.floor(Math.random() * waqf.length)];
      const opts = [target];
      while (opts.length < 4) {
        const pick = waqf[Math.floor(Math.random() * waqf.length)];
        if (!opts.includes(pick)) opts.push(pick);
      }
      opts.sort(function () { return Math.random() - 0.5; });
      return {
        prompt: L('What is the ruling of this Quranic Waqf (Stop) sign?', 'قرآن کی اس علامتِ وقف کا حکم کیا ہے؟'),
        displayAr: target.unicodeSign || target.symbol,
        correctIdx: opts.indexOf(target),
        options: opts.map(function (w) { return w.explanationUr; }),
        explain: target.symbol + ' : ' + target.explanationUr
      };
    }
    return null;
  }

  async function renderQaidaView(container, params) {
    ensureModuleStyles();
    stopQaidaAutoPlay();
    rt.currentView = 'quran-qaida';

    setTopbar({
      title: fmTitle('quran_qaida', 'Noorani Qaidah', 'نورانی قاعدہ'),
      productKey: 'quran',
      showSearch: false
    });

    // Launch flagship standalone Noorani Qaida app unless user explicitly requested inline preview or just returned via Back
    let recentlyLaunched = false;
    try {
      const ts = parseInt(sessionStorage.getItem('ae_qaida_launch_ts') || '0', 10);
      recentlyLaunched = (Date.now() - ts) < 4000;
    } catch (_) {}

    if (!params || !params.inline) {
      container.innerHTML =
        '<div class="ae-q-wrap">' +
          '<div class="aeq-card aeq-card-emerald" style="text-align:center;padding:26px 18px;">' +
            '<div class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:2rem;margin-bottom:6px;">نُوْرَانِیْ قَاعِدَہ</div>' +
            '<h2 style="margin:0 0 8px;font-size:1.15rem;">' + esc(L('Noorani Qaidah', 'نورانی قاعدہ')) + '</h2>' +
            '<p class="aeq-muted' + (isUr() ? ' ae-ur' : '') + '" style="margin:0 0 16px;font-size:0.9rem;line-height:' + (isUr() ? '1.95' : '1.6') + ';">' +
              esc(L('29 guided lessons with pronunciation, audio, and book pages.', '۲۹ رہنمائی اسباق، تلفظ، آڈیو اور کتاب کے صفحات کے ساتھ۔')) +
            '</p>' +
            '<div style="display:flex;flex-direction:column;gap:10px;max-width:340px;margin:0 auto;">' +
              '<a class="ae-btn ae-btn-emerald ae-btn-block" id="ae-qaida-launch-link" href="./noorani-qaida/">' +
                '<span class="material-symbols-rounded" aria-hidden="true">menu_book</span>' +
                '<span>' + esc(L('Open Noorani Qaidah', 'نورانی قاعدہ کھولیں')) + '</span>' +
              '</a>' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-block" id="ae-qaida-inline-btn">' +
                esc(L('Open Here', 'یہاں کھولیں')) +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      const inlineBtn = container.querySelector('#ae-qaida-inline-btn');
      if (inlineBtn) {
        inlineBtn.addEventListener('click', function () {
          renderQaidaView(container, Object.assign({}, params || {}, { inline: true }));
        });
      }

      if (!recentlyLaunched && !(params && params.noRedirect)) {
        try { sessionStorage.setItem('ae_qaida_launch_ts', String(Date.now())); } catch (_) {}
        global.location.href = './noorani-qaida/';
      }
      return;
    }

    const qs = getQaidaState();
    if (params && params.lesson) {
      const lNum = Math.max(1, Math.min(29, parseInt(params.lesson, 10) || 1));
      qs.lastLesson = lNum;
      qs.lastTakhti = lNum;
      saveState();
    }
    if (params && params.tab) rt.qaidaTab = params.tab;

    await ensureQaidaDatasets();
    if (rt.currentView !== 'quran-qaida') return;

    const qc = global.QAIDA_CURRICULUM || { takhtis: [], letters: [], makharij: [], contrastPairs: [], waqfSigns: [], rasmulKhat: [] };
    const takhtis = Array.isArray(qc.takhtis) ? qc.takhtis : [];
    const curTakhti = takhtis.find(function (t) { return t.id === qs.lastLesson; }) || takhtis[0] || { id: 1, numUr: '۱', titleEn: 'Mufradat', titleUr: 'مفردات', goalEn: '', goalUr: '', pages: [10, 11] };
    if (Array.isArray(curTakhti.pages) && curTakhti.pages.length && (!params || !params.keepBookPage)) {
      rt.qaidaBookPage = curTakhti.pages[0];
    }

    const tabs = fmOrder([
      { fid: 'qaida_tab_lessons', id: 'lessons', en: 'Lessons', ur: 'اسباق' },
      { fid: 'qaida_tab_book', id: 'book', en: 'Book', ur: 'کتاب' },
      { fid: 'qaida_tab_makharij', id: 'makharij', en: 'Makharij', ur: 'مخارج' },
      { fid: 'qaida_tab_quiz', id: 'quiz', en: 'Quiz', ur: 'امتحان' }
    ], 'fid');

    if (!tabs.length) {
      container.innerHTML =
        '<div class="ae-q-wrap">' +
          '<div class="aeq-card aeq-muted" style="text-align:center;padding:28px 16px;">' +
            esc(L('No options are currently available in this section.', 'اس حصے میں فی الحال کوئی اختیار دستیاب نہیں ہے۔')) +
          '</div>' +
        '</div>';
      return;
    }
    if (!tabs.some(function (t) { return t.id === rt.qaidaTab; })) {
      rt.qaidaTab = tabs[0].id;
    }

    container.innerHTML =
      '<div class="ae-q-wrap">' +
        '<div class="aeq-accent' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.82rem;font-weight:700;margin-bottom:8px;">' +
          esc(L('Lesson ' + curTakhti.id + ' of 29 · Hardoi Edition', 'تختی ' + (curTakhti.numUr || toArNum(curTakhti.id)) + ' از ۲۹ · ہردوئی ایڈیشن')) +
        '</div>' +
        '<div class="aeq-seg" id="ae-qaida-tabs" style="margin-bottom:12px;">' +
          tabs.map(function (t) {
            return '<button type="button" class="aeq-seg-btn' + (rt.qaidaTab === t.id ? ' active' : '') + '" data-qtab="' + t.id + '" aria-pressed="' + (rt.qaidaTab === t.id) + '">' + esc(fmTitle(t.fid, t.en, t.ur)) + '</button>';
          }).join('') +
        '</div>' +
        '<div id="ae-qaida-body"></div>' +
      '</div>';

    const body = container.querySelector('#ae-qaida-body');

    function renderTab() {
      if (!body) return;
      stopQaidaAutoPlay();
      const curT = takhtis.find(function (t) { return t.id === qs.lastLesson; }) || curTakhti;

      if (rt.qaidaTab === 'lessons') {
        const showListenRepeat = fmVis('qaida_listen_repeat');
        const showSpeedToggle = fmVis('qaida_speed_toggle');
        const showLessonComplete = fmVis('qaida_lesson_complete');
        const cells = getTakhtiCells(curT);
        if (rt.qaidaSelectedCell >= cells.length) rt.qaidaSelectedCell = 0;
        const selCell = cells[rt.qaidaSelectedCell] || cells[0];
        const isDone = qs.completed.includes(curT.id);
        const pct = Math.round((qs.completed.length / 29) * 100);
        const tkPages = Array.isArray(curT.pages) ? curT.pages : [];

        body.innerHTML =
          '<div class="aeq-hscroll" style="margin-bottom:10px;">' +
            takhtis.map(function (t) {
              const done = showLessonComplete && qs.completed.includes(t.id);
              const active = t.id === curT.id;
              return '<button type="button" class="aeq-chip' + (active ? ' active' : '') + '" data-tk-id="' + t.id + '">' +
                '<span>' + esc(L('L' + t.id, 'تختی ' + (t.numUr || toArNum(t.id)))) + '</span>' +
                (done ? '<span aria-hidden="true">✓</span>' : '') +
              '</button>';
            }).join('') +
          '</div>' +

          '<div class="aeq-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
              '<strong class="' + (isUr() ? 'ae-ur' : '') + '" style="font-size:1.02rem;">' + esc(isUr() ? curT.titleUr : curT.titleEn) + '</strong>' +
              (showLessonComplete ? '<span class="aeq-accent" style="font-size:0.78rem;font-weight:700;">' + qs.completed.length + '/29</span>' : '') +
            '</div>' +
            '<div class="' + (isUr() ? 'ae-ur ' : '') + 'aeq-muted" style="font-size:0.86rem;margin-bottom:8px;">' + esc(cleanText(isUr() ? curT.goalUr : curT.goalEn)) + '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:' + (showLessonComplete ? '8px' : '0') + ';flex-wrap:wrap;">' +
              '<span class="aeq-muted" style="font-size:0.76rem;">' + esc(L('Tap any box to listen', 'سننے کے لیے کسی بھی خانے پر ٹیپ کریں')) + '</span>' +
              (tkPages.length && fmVis('qaida_tab_book') ? '<button type="button" class="aeq-chip" id="ae-q-open-book-pg" style="min-height:32px;padding:3px 10px;font-size:0.74rem;"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">menu_book</span><span>' + esc(L('Book p.' + tkPages[0], 'کتاب ص ' + toArNum(tkPages[0]))) + '</span></button>' : '') +
            '</div>' +
            (showLessonComplete ? '<div class="aeq-prog-track"><div class="aeq-prog-fill" style="width:' + pct + '%;"></div></div>' : '') +
          '</div>' +

          '<div class="ae-qaida-grid" style="margin:12px 0;" lang="ar" dir="rtl">' +
            cells.map(function (c, idx) {
              const wideCls = (c.wide || (c.ar && c.ar.length > 22)) ? ' aeq-qcell-wide' : '';
              return '<button type="button" class="ae-qaida-cell' + wideCls + (idx === rt.qaidaSelectedCell ? ' active' : '') + '" data-qcell="' + idx + '">' +
                '<span class="aeq-qcell-spk" aria-hidden="true"><span class="material-symbols-rounded" style="font-size:14px;">volume_up</span></span>' +
                '<span class="ae-qaida-ar">' + esc(c.ar) + '</span>' +
                (c.tr ? '<span class="ae-qaida-label' + (isUr() ? ' ae-ur' : '') + '">' + esc(c.tr) + '</span>' : '') +
              '</button>';
            }).join('') +
          '</div>' +

          (selCell ? (function () {
            const tipTxt = cleanText((isUr() && selCell.tipUr) ? selCell.tipUr : (selCell.tip || ''));
            const tipIsUr = /[\u0600-\u06FF]/.test(tipTxt);
            const trTxt = (isUr() && selCell.trUr) ? selCell.trUr : (selCell.tr || '');
            const trIsUr = /[\u0600-\u06FF]/.test(trTxt);
            return '<div class="aeq-card aeq-card-emerald" id="ae-q-coach">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px;">' +
                '<span class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:2rem;">' + esc(selCell.ar) + '</span>' +
                '<strong class="' + (trIsUr ? 'ae-ur' : '') + '" style="font-size:0.95rem;">' + esc(trTxt) + '</strong>' +
              '</div>' +
              '<div class="' + (tipIsUr ? 'ae-ur' : '') + '" dir="' + (tipIsUr ? 'rtl' : 'ltr') + '" style="font-size:0.88rem;line-height:' + (tipIsUr ? '1.95' : '1.6') + ';">' + esc(tipTxt) + '</div>' +
            '</div>';
          })() : '') +

          ((showListenRepeat || showSpeedToggle || showLessonComplete) ? (
            '<div class="aeq-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              (showListenRepeat ? '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-q-listen" style="flex:1 1 150px;"><span class="material-symbols-rounded" aria-hidden="true">volume_up</span><span>' + esc(L('Listen & Repeat', 'سنیں اور دہرائیں')) + '</span></button>' : '') +
              (showSpeedToggle ? '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-q-spd" aria-label="' + esc(L('Playback Speed', 'رفتار')) + '">' + qs.speed + 'x</button>' : '') +
              (showLessonComplete ? '<button type="button" class="ae-btn ' + (isDone ? 'ae-btn-primary' : 'ae-btn-outline') + ' ae-btn-sm" id="ae-q-done">' + esc(isDone ? L('Completed ✓', 'مکمل ✓') : L('Mark Complete', 'مکمل')) + '</button>' : '') +
            '</div>'
          ) : '');

        const openBookBtn = body.querySelector('#ae-q-open-book-pg');
        if (openBookBtn && tkPages.length) {
          openBookBtn.addEventListener('click', function () {
            rt.qaidaBookPage = tkPages[0];
            rt.qaidaTab = 'book';
            container.querySelectorAll('[data-qtab]').forEach(function (b) {
              const on = b.getAttribute('data-qtab') === 'book';
              b.classList.toggle('active', on);
              b.setAttribute('aria-pressed', String(on));
            });
            renderTab();
          });
        }

        body.querySelectorAll('[data-tk-id]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const lNum = parseInt(btn.getAttribute('data-tk-id'), 10);
            qs.lastLesson = lNum;
            qs.lastTakhti = lNum;
            rt.qaidaSelectedCell = 0;
            saveState();
            renderQaidaView(container, { lesson: lNum, tab: 'lessons', inline: true });
          });
        });

        function selectCell(idx, speak, onAudioDone) {
          rt.qaidaSelectedCell = idx;
          const c = cells[idx];
          body.querySelectorAll('[data-qcell]').forEach(function (el, i) {
            el.classList.toggle('active', i === idx);
          });
          const coach = body.querySelector('#ae-q-coach');
          if (coach && c) {
            const tipTxt = cleanText((isUr() && c.tipUr) ? c.tipUr : (c.tip || ''));
            const tipIsUr = /[\u0600-\u06FF]/.test(tipTxt);
            const trTxt = (isUr() && c.trUr) ? c.trUr : (c.tr || '');
            const trIsUr = /[\u0600-\u06FF]/.test(trTxt);
            coach.innerHTML =
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px;">' +
                '<span class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:2rem;">' + esc(c.ar) + '</span>' +
                '<strong class="' + (trIsUr ? 'ae-ur' : '') + '" style="font-size:0.95rem;">' + esc(trTxt) + '</strong>' +
              '</div>' +
              '<div class="' + (tipIsUr ? 'ae-ur' : '') + '" dir="' + (tipIsUr ? 'rtl' : 'ltr') + '" style="font-size:0.88rem;line-height:' + (tipIsUr ? '1.95' : '1.6') + ';">' + esc(tipTxt) + '</div>';
          }
          if (speak && c) {
            playQaidaFeedback(c.audioAr || c.ar, qs.speed, idx, onAudioDone);
          }
        }

        body.querySelectorAll('[data-qcell]').forEach(function (cellBtn) {
          cellBtn.addEventListener('click', function () {
            haptic('light');
            stopQaidaAutoPlay();
            const listenBtnEl = body.querySelector('#ae-q-listen');
            if (listenBtnEl) {
              listenBtnEl.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">volume_up</span><span>' + esc(L('Listen & Repeat', 'سنیں اور دہرائیں')) + '</span>';
            }
            selectCell(parseInt(cellBtn.getAttribute('data-qcell'), 10), true);
          });
        });

        const listenBtn = body.querySelector('#ae-q-listen');
        if (listenBtn) {
          listenBtn.addEventListener('click', function () {
            if (rt.qaidaPlaying) {
              stopQaidaAutoPlay();
              listenBtn.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">volume_up</span><span>' + esc(L('Listen & Repeat', 'سنیں اور دہرائیں')) + '</span>';
              return;
            }
            rt.qaidaPlaying = true;
            listenBtn.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">stop</span><span>' + esc(L('Stop Practice', 'مشق روکیں')) + '</span>';
            let idx = rt.qaidaSelectedCell;
            function playStep() {
              if (!rt.qaidaPlaying || rt.currentView !== 'quran-qaida') return;
              const tileEl = body.querySelector('[data-qcell="' + idx + '"]');
              if (tileEl && typeof tileEl.scrollIntoView === 'function') {
                try { tileEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
              }
              selectCell(idx, true, function () {
                if (!rt.qaidaPlaying) return;
                rt.qaidaPlayTimer = setTimeout(function () {
                  if (!rt.qaidaPlaying) return;
                  idx = (idx + 1) % cells.length;
                  playStep();
                }, Math.round(620 / (qs.speed || 1)));
              });
            }
            playStep();
          });
        }

        const spdBtn = body.querySelector('#ae-q-spd');
        if (spdBtn) {
          spdBtn.addEventListener('click', function () {
            qs.speed = qs.speed === 1 ? 0.75 : 1;
            saveState();
            spdBtn.textContent = qs.speed + 'x';
            toast(L('Qaidah audio speed: ' + qs.speed + 'x', 'قاعدہ رفتار: ' + qs.speed + 'x'));
          });
        }

        const doneBtn = body.querySelector('#ae-q-done');
        if (doneBtn) {
          doneBtn.addEventListener('click', function () {
            const i = qs.completed.indexOf(curT.id);
            if (i === -1) {
              qs.completed.push(curT.id);
              toast(L('Lesson ' + curT.id + ' marked complete!', 'تختی ' + (curT.numUr || toArNum(curT.id)) + ' مکمل ہو گئی!'));
            } else {
              qs.completed.splice(i, 1);
            }
            saveState();
            haptic('medium');
            renderTab();
          });
        }
        return;
      }

      if (rt.qaidaTab === 'book') {
        const showBookZoom = fmVis('qaida_book_zoom');
        const showBookHidayat = fmVis('qaida_book_hidayat');
        const showBookContrast = fmVis('qaida_book_contrast_pairs');
        const showBookWaqf = fmVis('qaida_book_waqf_signs');
        const totalPages = 56;
        const tkPages = Array.isArray(curT.pages) && curT.pages.length ? curT.pages : [10];
        let bkPage = parseInt(rt.qaidaBookPage, 10);
        if (isNaN(bkPage) || bkPage < 1 || bkPage > totalPages) bkPage = tkPages[0] || 1;
        rt.qaidaBookPage = bkPage;
        if (!showBookZoom) rt.qaidaBookZoom = 1;
        const zoomPct = Math.round((rt.qaidaBookZoom || 1) * 100);
        const imgSrc = 'art/qaida_pages/page-' + pad2(bkPage) + '.webp';
        const hidayatList = Array.isArray(curT.hidayat) ? curT.hidayat : [];
        const pairs = Array.isArray(qc.contrastPairs) ? qc.contrastPairs : [];
        const waqf = Array.isArray(qc.waqfSigns) ? qc.waqfSigns : [];

        const pageOpts = [];
        for (let p = 1; p <= totalPages; p++) {
          pageOpts.push('<option value="' + p + '"' + (p === bkPage ? ' selected' : '') + '>' + esc(L('Page ' + p + ' of 56', 'صفحہ ' + toArNum(p) + ' از ۵۶')) + '</option>');
        }

        const hasGuidePane = showBookHidayat || showBookContrast || showBookWaqf;

        body.innerHTML =
          '<div class="aeq-qaida-book-split">' +
          '<div class="aeq-qaida-book-pane">' +
          '<div class="aeq-card" style="padding:12px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">' +
              '<div class="aeq-accent' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.78rem;font-weight:700;">' + esc(L('Noorani Qaidah Book', 'نورانی قاعدہ کتاب')) + '</div>' +
              (showBookZoom ? '<button type="button" class="aeq-chip" id="ae-qb-zoom" style="min-height:34px;padding:3px 10px;font-size:0.74rem;"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">' + (zoomPct > 100 ? 'zoom_out' : 'zoom_in') + '</span><span>' + zoomPct + '%</span></button>' : '') +
            '</div>' +

            (tkPages.length ? (
              '<div class="aeq-hscroll" style="margin-bottom:8px;">' +
                tkPages.map(function (pg) {
                  return '<button type="button" class="aeq-chip' + (pg === bkPage ? ' active' : '') + '" data-qb-pg="' + pg + '" style="min-height:36px;padding:4px 11px;font-size:0.78rem;">' + esc(L('Lesson p.' + pg, 'تختی ص ' + toArNum(pg))) + '</button>';
                }).join('') +
              '</div>'
            ) : '') +

            '<div style="display:flex;align-items:center;gap:6px;margin-bottom:10px;">' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-qb-prev" aria-label="' + esc(L('Previous Book Page', 'پچھلا صفحہ')) + '"' + (bkPage <= 1 ? ' disabled' : '') + '><span class="material-symbols-rounded" aria-hidden="true">chevron_left</span></button>' +
              '<select id="ae-qb-select" class="ae-select" style="flex:1;min-width:0;" aria-label="' + esc(L('Select Book Page', 'صفحہ منتخب کریں')) + '">' + pageOpts.join('') + '</select>' +
              '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-qb-next" aria-label="' + esc(L('Next Book Page', 'اگلا صفحہ')) + '"' + (bkPage >= totalPages ? ' disabled' : '') + '><span class="material-symbols-rounded" aria-hidden="true">chevron_right</span></button>' +
            '</div>' +

            '<div class="aeq-book-stage" id="ae-qb-stage">' +
              '<img id="ae-qb-img" class="aeq-book-img' + (zoomPct > 100 ? ' is-zoomed' : '') + '" src="' + imgSrc + '" alt="' + esc(L('Noorani Qaidah Hardoi Edition Page ' + bkPage, 'نورانی قاعدہ ہردوئی صفحہ ' + toArNum(bkPage))) + '" style="width:' + zoomPct + '%;" loading="eager">' +
            '</div>' +
            (showBookZoom ? '<div class="aeq-muted" style="text-align:center;font-size:0.74rem;margin-top:6px;">' + esc(L('Tap page image to zoom (100% / 150% / 200%)', 'بڑا کرنے کے لیے صفحے پر ٹیپ کریں')) + '</div>' : '') +
          '</div>' +
          '</div>' +

          (hasGuidePane ? (
            '<div class="aeq-qaida-guide-pane">' +
            (showBookHidayat ? (
              '<div class="aeq-card">' +
                '<div class="aeq-accent' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.76rem;font-weight:700;text-transform:uppercase;margin-bottom:4px;">' + esc(L('Hardoi Edition Teacher Guidance (Hidayat)', 'ہدایاتِ معلم (ہردوئی ایڈیشن)')) + '</div>' +
                '<div class="' + (isUr() ? 'ae-ur' : '') + '" style="font-weight:700;font-size:1.05rem;margin-bottom:6px;">' + esc(L('Lesson ' + curT.id + ': ' + curT.titleEn, 'تختی ' + (curT.numUr || toArNum(curT.id)) + ': ' + curT.titleUr)) + '</div>' +
                (!isUr() ? '<div style="font-size:0.9rem;line-height:1.6;margin-bottom:8px;">' + esc(cleanText(curT.goalEn)) + '</div>' : '') +
                '<div class="ae-ur aeq-emerald" lang="ur" dir="rtl" style="font-size:1.2rem;">' + esc(curT.goalUr) + '</div>' +
                (hidayatList.length ? (
                  '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--border);">' +
                    hidayatList.map(function (h) {
                      const hText = h.textUr || (Array.isArray(h.items) ? h.items.map(function (it) { return it.textUr || it; }).join(' ') : '');
                      if (!hText) return '';
                      return '<div class="ae-ur" lang="ur" dir="rtl" style="font-size:1.08rem;line-height:1.95;margin-bottom:6px;">' + esc(hText) + '</div>';
                    }).join('') +
                  '</div>'
                ) : '') +
              '</div>'
            ) : '') +

            (showBookContrast ? (
              '<div class="aeq-sec-hdr"><div class="aeq-sec-title">' + esc(L('Similar Sound Contrast Pairs', 'ملتے جلتے حروف کا فرق')) + '</div></div>' +
              pairs.map(function (p) {
                return '<div class="aeq-card">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
                    '<strong class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(isUr() ? p.titleUr : p.titleEn) + '</strong>' +
                    '<span class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:1.5rem;">' + esc((p.letters || []).join('  ')) + '</span>' +
                  '</div>' +
                  '<div class="' + (isUr() ? 'ae-ur ' : '') + 'aeq-muted" style="font-size:0.86rem;">' + esc(cleanText(isUr() ? p.noteUr : p.noteEn)) + '</div>' +
                '</div>';
              }).join('')
            ) : '') +

            (showBookWaqf ? (
              '<div class="aeq-sec-hdr"><div class="aeq-sec-title">' + esc(L('16 IndoPak Waqf (Stop) Signs', 'قرآن کی ۱۶ علاماتِ وقف')) + '</div></div>' +
              '<div class="aeq-card">' +
                waqf.map(function (w) {
                  return '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px dashed var(--border);">' +
                    '<span class="ae-ur" lang="ur" dir="rtl" style="font-size:1.1rem;flex:1;">' + esc(w.explanationUr) + '</span>' +
                    '<span class="ae-ar aeq-accent" lang="ar" dir="rtl" style="font-size:1.5rem;min-width:44px;text-align:center;">' + esc(w.unicodeSign || w.symbol) + '</span>' +
                  '</div>';
                }).join('') +
              '</div>'
            ) : '') +
            '</div>'
          ) : '') +
          '</div>';

        const prevPgBtn = body.querySelector('#ae-qb-prev');
        const nextPgBtn = body.querySelector('#ae-qb-next');
        const selPg = body.querySelector('#ae-qb-select');
        const zoomBtn = body.querySelector('#ae-qb-zoom');
        const bookImg = body.querySelector('#ae-qb-img');

        function cycleBookZoom() {
          if (!showBookZoom) return;
          const curZ = rt.qaidaBookZoom || 1;
          rt.qaidaBookZoom = curZ < 1.4 ? 1.5 : (curZ < 1.9 ? 2 : 1);
          const pctStr = Math.round(rt.qaidaBookZoom * 100) + '%';
          if (bookImg) {
            bookImg.style.width = pctStr;
            bookImg.classList.toggle('is-zoomed', rt.qaidaBookZoom > 1);
          }
          if (zoomBtn) {
            zoomBtn.innerHTML = '<span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">' + (rt.qaidaBookZoom > 1 ? 'zoom_out' : 'zoom_in') + '</span><span>' + pctStr + '</span>';
          }
        }

        if (prevPgBtn) prevPgBtn.addEventListener('click', function () {
          if (bkPage > 1) { rt.qaidaBookPage = bkPage - 1; rt.qaidaBookZoom = 1; haptic('light'); renderTab(); }
        });
        if (nextPgBtn) nextPgBtn.addEventListener('click', function () {
          if (bkPage < totalPages) { rt.qaidaBookPage = bkPage + 1; rt.qaidaBookZoom = 1; haptic('light'); renderTab(); }
        });
        if (selPg) selPg.addEventListener('change', function () {
          rt.qaidaBookPage = parseInt(selPg.value, 10) || 1;
          rt.qaidaBookZoom = 1;
          renderTab();
        });
        body.querySelectorAll('[data-qb-pg]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            rt.qaidaBookPage = parseInt(btn.getAttribute('data-qb-pg'), 10) || 1;
            rt.qaidaBookZoom = 1;
            haptic('light');
            renderTab();
          });
        });
        if (showBookZoom && zoomBtn) zoomBtn.addEventListener('click', cycleBookZoom);
        if (showBookZoom && bookImg) bookImg.addEventListener('click', cycleBookZoom);
        return;
      }

      if (rt.qaidaTab === 'makharij') {
        const zones = Array.isArray(qc.makharij) ? qc.makharij : [];
        const letters = Array.isArray(qc.letters) ? qc.letters : [];
        const visibleZones = fmOrder([
          { fid: 'qaida_zone_jawf', id: 'jawf', en: 'Al-Jawf', ur: 'جوفِ دہن' },
          { fid: 'qaida_zone_halq', id: 'halq', en: 'Al-Halq', ur: 'حلق' },
          { fid: 'qaida_zone_lisan', id: 'lisan', en: 'Al-Lisan', ur: 'لسان (زبان)' },
          { fid: 'qaida_zone_shafatan', id: 'shafatan', en: 'Ash-Shafatan', ur: 'شفتان (ہونٹ)' },
          { fid: 'qaida_zone_khayshum', id: 'khayshum', en: 'Al-Khayshum', ur: 'خیشوم (ناک)' }
        ], 'fid');
        const visibleZoneIds = new Set(visibleZones.map(function (z) { return z.id; }));
        if (!visibleZones.length) {
          body.innerHTML = '<div class="aeq-card aeq-muted" style="text-align:center;padding:24px;">' +
            esc(L('No Makharij zones are currently enabled.', 'فی الحال کوئی مخرج زون فعال نہیں ہے۔')) +
          '</div>';
          return;
        }
        if (rt.qaidaMakhrajZone && rt.qaidaMakhrajZone !== 'all' && !visibleZoneIds.has(rt.qaidaMakhrajZone)) {
          rt.qaidaMakhrajZone = visibleZones.length === 1 ? visibleZones[0].id : 'all';
        }
        if (visibleZones.length === 1 && rt.qaidaMakhrajZone === 'all') {
          rt.qaidaMakhrajZone = visibleZones[0].id;
        }
        const activeZone = rt.qaidaMakhrajZone || 'all';
        const allowedZones = zones.filter(function (z) { return visibleZoneIds.has(z.id); });
        const filtLetters = letters.filter(function (lt) {
          if (!visibleZoneIds.has(lt.zone)) return false;
          if (activeZone !== 'all' && lt.zone !== activeZone) return false;
          if (rt.qaidaMakhrajFilter === 'heavy') return !!lt.heavy;
          if (rt.qaidaMakhrajFilter === 'light') return !lt.heavy;
          return true;
        });
        const shownZones = activeZone === 'all'
          ? visibleZones.map(function (vz) { return allowedZones.find(function (z) { return z.id === vz.id; }); }).filter(Boolean)
          : allowedZones.filter(function (z) { return z.id === activeZone; });

        const zoneChips = (visibleZones.length > 1
          ? [{ fid: null, id: 'all', en: 'All ' + visibleZones.length + ' Zones', ur: 'تمام ' + toArNum(visibleZones.length) + ' مخارج' }]
          : []
        ).concat(visibleZones);

        body.innerHTML =
          '<div class="aeq-vt-wrap">' +
            '<div class="aeq-accent' + (isUr() ? ' ae-ur' : '') + '" style="font-size:0.78rem;font-weight:700;">' + esc(L('Makharij Guide · Tap any area', 'مخارج گائیڈ · کسی بھی حصے پر ٹیپ کریں')) + '</div>' +
            buildVocalTractSvg(activeZone) +
          '</div>' +

          '<div class="aeq-hscroll" style="margin-bottom:10px;">' +
            zoneChips.map(function (zc) {
              const lbl = zc.fid ? fmTitle(zc.fid, zc.en, zc.ur) : L(zc.en, zc.ur);
              return '<button type="button" class="aeq-chip' + (activeZone === zc.id ? ' active' : '') + '" data-mzone="' + zc.id + '" aria-pressed="' + (activeZone === zc.id) + '">' + esc(lbl) + '</button>';
            }).join('') +
          '</div>' +

          '<div class="aeq-seg" style="margin-bottom:12px;">' +
            [
              { id: 'all', en: 'All 29', ur: 'تمام ۲۹' },
              { id: 'heavy', en: 'Heavy (7)', ur: 'پُر (۷)' },
              { id: 'light', en: 'Light', ur: 'باریک' }
            ].map(function (f) {
              return '<button type="button" class="aeq-seg-btn' + (rt.qaidaMakhrajFilter === f.id ? ' active' : '') + '" data-mf="' + f.id + '">' + esc(L(f.en, f.ur)) + '</button>';
            }).join('') +
          '</div>' +

          '<div class="aeq-hscroll" style="margin-bottom:12px;direction:rtl;">' +
            filtLetters.map(function (lt) {
              return '<button type="button" class="aeq-chip" data-mlt="' + esc(lt.ar) + '">' +
                '<span class="ae-ar" lang="ar" dir="rtl" style="font-size:1.35rem;">' + esc(lt.ar) + '</span>' +
                '<span class="' + (isUr() ? 'ae-ur' : '') + '" style="font-size:0.78rem;">' + esc(isUr() ? lt.nameUr : lt.nameRo) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +

          shownZones.map(function (z) {
            return '<div class="aeq-card">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
                '<strong class="' + (isUr() ? 'ae-ur' : '') + '">' + esc(isUr() ? z.nameUr : z.nameEn) + '</strong>' +
                '<span class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:1.35rem;">' + esc(z.nameAr) + '</span>' +
              '</div>' +
              '<div class="' + (isUr() ? 'ae-ur ' : '') + 'aeq-muted" style="font-size:0.84rem;margin-bottom:10px;">' + esc(cleanText(isUr() ? z.descUr : z.descEn)) + '</div>' +
              (z.points || []).map(function (pt) {
                return '<div style="padding:8px 10px;border-radius:10px;background:var(--surface-alt);border:1px solid var(--border);margin-bottom:6px;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                    '<strong class="' + (isUr() ? 'ae-ur' : '') + '" style="font-size:0.85rem;">' + esc(isUr() ? pt.nameUr : pt.nameEn) + '</strong>' +
                    '<span class="ae-ar aeq-accent" lang="ar" dir="rtl" style="font-size:1.35rem;">' + esc((pt.letters || []).join('  ')) + '</span>' +
                  '</div>' +
                  '<div class="' + (isUr() ? 'ae-ur ' : '') + 'aeq-muted" style="font-size:0.82rem;margin-top:3px;">' + esc(cleanText(isUr() ? pt.detailUr : pt.detailEn)) + '</div>' +
                '</div>';
              }).join('') +
            '</div>';
          }).join('');

        body.querySelectorAll('[data-mzone], [data-vt-zone]').forEach(function (el) {
          el.addEventListener('click', function () {
            const zid = el.getAttribute('data-mzone') || el.getAttribute('data-vt-zone');
            if (zid !== 'all' && !visibleZoneIds.has(zid)) return;
            rt.qaidaMakhrajZone = (el.hasAttribute('data-vt-zone') && rt.qaidaMakhrajZone === zid && visibleZones.length > 1) ? 'all' : zid;
            haptic('light');
            renderTab();
          });
        });
        body.querySelectorAll('[data-mf]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            rt.qaidaMakhrajFilter = btn.getAttribute('data-mf');
            renderTab();
          });
        });
        body.querySelectorAll('[data-mlt]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const lt = letters.find(function (x) { return x.ar === btn.getAttribute('data-mlt'); });
            if (!lt) return;
            playQaidaFeedback(lt.ar, qs.speed);
            openSheet((isUr() ? lt.nameUr : lt.nameRo) + L(' · Makhraj #', ' · مخرج نمبر ') + (isUr() ? toArNum(lt.makhraj) : lt.makhraj),
              '<div class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:3rem;text-align:center;margin-bottom:8px;">' + esc(lt.ar) + '</div>' +
              '<div style="text-align:center;margin-bottom:10px;">' +
                '<span class="aeq-chip" style="min-height:32px;">' + esc(lt.heavy ? L('Heavy (Musta\'liyah)', 'پُر / مستعلیہ') : L('Light (Mustafilah)', 'باریک / مستفلہ')) + '</span>' +
              '</div>' +
              '<div class="aeq-card">' +
                '<div style="font-size:0.82rem;font-weight:700;margin-bottom:6px;">' + esc(L('Connected Shapes', 'ملے ہوئے حروف کی شکلیں')) + '</div>' +
                '<div class="ae-ar" lang="ar" dir="rtl" style="display:flex;justify-content:space-around;font-size:1.85rem;">' +
                  (lt.forms || []).map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('') +
                '</div>' +
              '</div>' +
              (!isUr() ? '<div style="font-size:0.9rem;line-height:1.55;margin-bottom:8px;">' + esc(lt.makhrajEn) + '</div>' : '') +
              '<div class="ae-ur" lang="ur" dir="rtl" style="font-size:1.2rem;">' + esc(lt.makhrajUr) + '</div>'
            );
          });
        });
        return;
      }

      if (rt.qaidaTab !== 'quiz') return;
      if (!rt.qaidaQuiz) {
        rt.qaidaQuiz = { score: 0, total: 0, maxQ: 10, answered: false, chosen: -1, q: generateQaidaQuizQuestion() };
      }
      const qz = rt.qaidaQuiz;
      if (qz.total >= qz.maxQ) {
        if (qz.score > qs.quizBest) { qs.quizBest = qz.score; saveState(); }
        body.innerHTML =
          '<div class="aeq-card" style="text-align:center;padding:28px 16px;">' +
            '<div class="aeq-accent" style="font-size:2.4rem;font-weight:800;margin-bottom:6px;"><bdi dir="ltr">' + qz.score + ' / ' + qz.maxQ + '</bdi></div>' +
            '<div style="font-weight:700;margin-bottom:6px;">' + esc(L('Quiz Complete! Best Score: ', 'امتحان مکمل! بہترین اسکور: ')) + '<bdi dir="ltr">' + qs.quizBest + '/10</bdi></div>' +
            '<button type="button" class="ae-btn ae-btn-emerald" id="ae-qz-restart" style="margin-top:12px;">' + esc(L('Start New Quiz', 'نیا امتحان شروع کریں')) + '</button>' +
          '</div>';
        const qzRestartBtn = body.querySelector('#ae-qz-restart');
        if (qzRestartBtn) {
          qzRestartBtn.addEventListener('click', function () {
            rt.qaidaQuiz = null;
            renderTab();
          });
        }
        return;
      }

      const curQ = qz.q || generateQaidaQuizQuestion();
      qz.q = curQ;
      if (!curQ) {
        body.innerHTML = '<div class="aeq-card">' + esc(L('Quiz data unavailable.', 'امتحان کا ڈیٹا دستیاب نہیں۔')) + '</div>';
        return;
      }

      body.innerHTML =
        '<div class="aeq-card">' +
          '<div class="aeq-muted" style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:10px;">' +
            '<span>' + esc(L('Question ' + (qz.total + 1) + ' of ' + qz.maxQ, 'سوال ' + (qz.total + 1) + ' از ' + qz.maxQ)) + '</span>' +
            '<strong>' + esc(L('Score: ' + qz.score + ' · Best: ' + qs.quizBest, 'اسکور: ' + qz.score + ' · بہترین: ' + qs.quizBest)) + '</strong>' +
          '</div>' +
          '<div style="font-weight:700;margin-bottom:10px;">' + esc(curQ.prompt) + '</div>' +
          '<div class="ae-ar aeq-emerald" lang="ar" dir="rtl" style="font-size:3.2rem;text-align:center;padding:18px;border-radius:14px;background:var(--surface-alt);border:1px solid var(--border);margin-bottom:14px;">' + esc(curQ.displayAr) + '</div>' +
          '<div style="display:grid;grid-template-columns:1fr;gap:8px;">' +
            curQ.options.map(function (opt, idx) {
              let styleStr = 'justify-content:flex-start;text-align:start;width:100%;';
              if (qz.answered) {
                if (idx === curQ.correctIdx) styleStr += 'border-color:var(--success);background:var(--success-soft);';
                else if (idx === qz.chosen) styleStr += 'border-color:var(--danger);background:var(--danger-soft);';
              }
              return '<button type="button" class="ae-btn ae-btn-outline" style="' + styleStr + '" data-qz-opt="' + idx + '"' + (qz.answered ? ' disabled' : '') + '>' + esc(opt) + '</button>';
            }).join('') +
          '</div>' +
          (qz.answered ? (
            '<div class="aeq-card-emerald" style="margin-top:12px;padding:10px 12px;border-radius:12px;font-size:0.86rem;">' +
              '<strong>' + esc(qz.chosen === curQ.correctIdx ? L('MashaAllah! Correct. ', 'ماشاءاللہ! درست جواب۔ ') : L('Keep practicing: ', 'تصحیح: ')) + '</strong>' +
              esc(cleanText(curQ.explain)) +
            '</div>' +
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-block" id="ae-qz-next" style="margin-top:10px;">' + esc(L('Next Question', 'اگلا سوال')) + '</button>'
          ) : '') +
        '</div>';

      body.querySelectorAll('[data-qz-opt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (qz.answered) return;
          const idx = parseInt(btn.getAttribute('data-qz-opt'), 10);
          qz.answered = true;
          qz.chosen = idx;
          if (idx === curQ.correctIdx) {
            qz.score++;
            if (qz.score > qs.quizBest) { qs.quizBest = qz.score; saveState(); }
            haptic('medium');
          } else {
            haptic('light');
          }
          renderTab();
        });
      });

      const nxt = body.querySelector('#ae-qz-next');
      if (nxt) {
        nxt.addEventListener('click', function () {
          qz.total++;
          qz.answered = false;
          qz.chosen = -1;
          qz.q = generateQaidaQuizQuestion();
          renderTab();
        });
      }
    }

    container.querySelectorAll('[data-qtab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        rt.qaidaTab = btn.getAttribute('data-qtab');
        container.querySelectorAll('[data-qtab]').forEach(function (b) {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        renderTab();
      });
    });

    renderTab();
  }

  /* ------------------------------------------------------------------------
     Registration with window.AE
     ------------------------------------------------------------------------ */
  function registerAll() {
    const AE = global.AE;
    if (!AE || typeof AE.registerView !== 'function') return false;
    AE.registerView('quran', renderQuranHub);
    AE.registerView('quran-surahs', renderSurahIndex);
    AE.registerView('quran-paras', renderParasView);
    AE.registerView('quran-mushaf', renderMushafView);
    AE.registerView('quran-reader', renderReaderView);
    AE.registerView('quran-bookmarks', renderBookmarksView);
    AE.registerView('quran-tafsir', renderTafsirView);
    AE.registerView('quran-qaida', renderQaidaView);
    if (typeof AE.registerProductSheet === 'function') {
      AE.registerProductSheet('quran', openQuranSettingsSheet);
    }
    AE.playSingleAyah = playSingleAyah;
    AE.stopQuranAudio = stopQuranAudio;
    AE.applyArabicFontWeight = applyArabicFontWeight;
    applyArabicFontWeight(getQState().fontWeight);
    document.addEventListener('ae:route', function (ev) {
      const route = ev && ev.detail ? ev.detail.route : '';
      rt.currentView = route || '';
      if (route !== 'quran-mushaf') {
        rt.m15RenderSeq++;
        const aeRoute = getAE();
        const inPop = Boolean(aeRoute && typeof aeRoute.isInPopState === 'function' && aeRoute.isInPopState());
        exitMushafFullscreen({ unwindHistory: !inPop });
      }
      if (route !== 'quran-reader') {
        rt.readerRenderSeq++;
      }
      if (route !== 'quran-reader' && route !== 'quran-mushaf') {
        clearRangeSelection();
        stopAutoScroll();
        detachPinchZoom();
        releaseQuranWakeLock();
      }
      if (route !== 'quran-qaida') {
        stopQaidaAutoPlay();
      }
      if (route && route.indexOf('quran') !== 0 && rt.playingVk) {
        stopQuranAudio(false);
      }
    });
    document.addEventListener('ae:audio-change', function (ev) {
      if (ev && ev.detail && ev.detail.playing && ev.detail.source !== 'quran') {
        if (rt.playingVk) stopQuranAudio(true);
        stopWordAudio();
        stopQaidaAutoPlay();
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (rt.karaokeRaf) {
          cancelAnimationFrame(rt.karaokeRaf);
          rt.karaokeRaf = 0;
        }
        stopWordAudio();
        stopQaidaAutoPlay();
        stopQaidaAudio();
      } else {
        if (rt.playingVk && rt.audioEl && !rt.audioEl.paused) {
          startKaraokeLoop();
        }
        if (rt.wakeLockWanted && (rt.currentView === 'quran-mushaf' || rt.currentView === 'quran-reader')) {
          acquireQuranWakeLock();
        }
      }
    });
    global.addEventListener('pagehide', function () {
      stopWordAudio();
      stopQaidaAutoPlay();
      stopQaidaAudio();
      releaseQuranWakeLock();
    });
    return true;
  }

  if (!registerAll()) {
    document.addEventListener('DOMContentLoaded', registerAll);
  }
})(window);
