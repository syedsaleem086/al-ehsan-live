/* ==========================================================================
   TALEEM-UL-ISLAM (تعلیم الاسلام) — STRUCTURED STUDY APPENDIX (ضمیمہ و خلاصہ)
   100% Verified Against Hazrat Allama Mufti Muhammad Kifayatullah Dehlawi (RA)
   Parts 1–4 (122 Chapters, Kutub Khana Azizia / Idaratussiddeeq Edition)
   • Complete Concept Trees (شجرے), Point-wise Lists (نکات وار) & Chronological Timelines (ترتیب وار)
   • Strict Script Segregation: Inline «Arabic» uses AlQuran Neo v5x1 + Hanafi Madd U+06E4
   • Exact Part, Chapter & Book Page Citations for Instant Ustad Verification
   ========================================================================== */
(function (global) {
  'use strict';

  const RULINGS = {
    fard:     { ur: 'فرض',    en: 'Fard',     tone: 'fard' },
    shart:    { ur: 'شرط (فرض)', en: 'Shart (Fard)', tone: 'fard' },
    wajib:    { ur: 'واجب',   en: 'Wajib',    tone: 'wajib' },
    sunnah:   { ur: 'سنت',    en: 'Sunnah',   tone: 'sunnah' },
    mustahab: { ur: 'مستحب',  en: 'Mustahab', tone: 'mustahab' },
    mubah:    { ur: 'مباح',   en: 'Mubah',    tone: 'mubah' },
    makruh:   { ur: 'مکروہ',  en: 'Makruh',   tone: 'makruh' },
    mufsid:   { ur: 'مفسد / توڑنے والا', en: 'Nullifier', tone: 'haram' },
    haram:    { ur: 'حرام',   en: 'Haram',    tone: 'haram' },
    note:     { ur: 'اہم نکتہ', en: 'Key Rule', tone: 'note' }
  };

  const TOPICS = [
    // =======================================================================
    // 1. COMPLETE CONCEPT OF IMPURITY & PURIFICATION (TREE + POINT LIST)
    // =======================================================================
    {
      id: 'impurity_tree',
      icon: 'account_tree',
      accent: 'p2',
      defaultView: 'tree',
      supportedViews: ['tree', 'list'],
      hasRulingFilter: false,
      parts: [2, 3],
      chapters: ['ch_034', 'ch_039', 'ch_040', 'ch_041', 'ch_042', 'ch_057', 'ch_058', 'ch_059', 'ch_060', 'ch_062', 'ch_063'],
      badgeUr: 'شجرہ اور نکات',
      badgeEn: 'Tree & Bullets',
      titleUr: 'نجاست اور طہارت کا مکمل شجرہ',
      titleEn: 'Complete Concept of Impurity & Purification',
      subUr: 'نجاست کی تمام اقسام، ذیلی اقسام، معاف مقدار، پاکی کے طریقے، پانی، جھوٹا، کنواں اور استنجاء',
      subEn: 'Full hierarchy of Najasat: types, sub-types, excused limits, purification methods, water, Su’r, wells & Istinja',
      sourceUr: 'تعلیم الاسلام حصّہ ۲ و ۳ (ابواب ۳۴، ۳۹–۴۲، ۵۷–۶۰، ۶۲–۶۳)',
      sourceEn: 'Taleem-ul-Islam Parts 2 & 3 (Ch. 34, 39–42, 57–60, 62–63)',
      nodes: [
        {
          id: 'imp_root',
          tagUr: 'بنیادی تقسیم',
          tagEn: 'Core Taxonomy',
          titleUr: 'نجاست (ناپاکی) کی دو بڑی قسمیں',
          titleEn: 'Two Main Types of Impurity (Najasat)',
          detailUr: 'نماز درست ہونے کے لیے بدن کا دونوں قسم کی نجاست (حکمیہ اور حقیقیہ) سے پاک ہونا فرض اور شرط ہے۔',
          detailEn: 'For Salah to be valid, the body must be pure from BOTH types of impurity (Hukmiyyah and Haqiqiyyah).',
          ar: 'مِفْتَاحُ الصَّلَاةِ الطَّهُوْرُ',
          ref: { part: 2, ch: 'ch_034', page: 56 },
          children: [
            {
              id: 'imp_hukmi',
              tagUr: 'قسم ۱',
              tagEn: 'Type 1',
              titleUr: 'نجاستِ حکمیہ (شرعی و باطنی ناپاکی)',
              titleEn: 'Najasat-e-Hukmiyyah (Ritual / Unseen Impurity)',
              detailUr: 'وہ ناپاکی جو شریعت کے حکم سے ثابت ہو مگر آنکھ سے نظر نہ آئے، جیسے بے وضو ہونا یا غسل کی حاجت ہونا۔',
              detailEn: 'Impurity established by Shari‘ah ruling that cannot be physically seen, such as being without Wudu or needing Ghusl.',
              ref: { part: 2, ch: 'ch_034', page: 56 },
              children: [
                {
                  id: 'imp_asghar',
                  ruling: 'fard',
                  titleUr: 'حدثِ اصغر (چھوٹی نجاستِ حکمیہ)',
                  titleEn: 'Hadath-e-Asghar (Minor Ritual Impurity)',
                  detailUr: 'بے وضو ہونا۔ پاکی کا طریقہ: وضو کرنا (یا شرعی عذر میں تیمم کرنا)۔',
                  detailEn: 'State of being without Wudu. Purified by: Performing Wudu (or Tayammum with a valid excuse).',
                  ref: { part: 2, ch: 'ch_034', page: 57 }
                },
                {
                  id: 'imp_akbar',
                  ruling: 'fard',
                  titleUr: 'حدثِ اکبر / جنابت (بڑی نجاستِ حکمیہ)',
                  titleEn: 'Hadath-e-Akbar / Janabah (Major Ritual Impurity)',
                  detailUr: 'غسل کی حاجت ہونا۔ پاکی کا طریقہ: غسل کرنا (یا شرعی عذر میں تیمم کرنا)۔',
                  detailEn: 'State requiring a ritual bath. Purified by: Performing Ghusl (or Tayammum with a valid excuse).',
                  ref: { part: 2, ch: 'ch_036', page: 59 }
                }
              ]
            },
            {
              id: 'imp_haqiqi',
              tagUr: 'قسم ۲',
              tagEn: 'Type 2',
              titleUr: 'نجاستِ حقیقیہ (ظاہری اور نظر آنے والی ناپاکی)',
              titleEn: 'Najasat-e-Haqiqiyyah (Physical / Visible Impurity)',
              detailUr: 'وہ ظاہری پلیدی جو دیکھنے میں آ سکے، جیسے پیشاب، پاخانہ، خون، شراب۔ اِس کی دو ذیلی قسمیں ہیں:',
              detailEn: 'Visible tangible filth (e.g., urine, stool, blood, alcohol). It splits into two sub-types:',
              ref: { part: 2, ch: 'ch_039', page: 62 },
              children: [
                {
                  id: 'imp_ghalizah',
                  tagUr: 'سخت ناپاکی',
                  tagEn: 'Heavy Impurity',
                  titleUr: 'نجاستِ غلیظہ (سخت ناپاکی)',
                  titleEn: 'Najasat-e-Ghalizah (Heavy Impurity)',
                  detailUr: 'وہ ناپاکی جو سخت اور شدید ہو۔',
                  detailEn: 'Impurity that is severe and strict in ruling.',
                  ref: { part: 2, ch: 'ch_039', page: 63 },
                  children: [
                    {
                      id: 'imp_ghal_examples',
                      titleUr: '۶ بڑی مثالیں (کتاب کے مطابق)',
                      titleEn: '6 Examples Listed in the Book',
                      detailUr: '(۱) آدمی کا پیشاب اور پاخانہ۔ (۲) جانوروں کا پاخانہ۔ (۳) حرام جانوروں کا پیشاب۔ (۴) آدمی اور جانوروں کا بہتا ہوا خون۔ (۵) شراب۔ (۶) مرغی اور بطخ کی بیٹ۔',
                      detailEn: '(1) Human urine & stool. (2) Dung of animals. (3) Urine of Haram animals. (4) Flowing blood of humans & animals. (5) Wine/alcohol. (6) Droppings of chickens & ducks.',
                      ref: { part: 2, ch: 'ch_039', page: 63 }
                    },
                    {
                      id: 'imp_ghal_solid',
                      ruling: 'note',
                      titleUr: 'معاف مقدار — گاڑھی (جسم والی) نجاست',
                      titleEn: 'Excused Limit — Thick / Solid (e.g., stool)',
                      detailUr: 'ساڑھے تین ماشہ وزن تک معاف ہے (موجودہ وزن: ۴٫۳۷۴ گرام)۔ اِتنی لگی ہو تو نماز ہو جائے گی مگر مکروہ ہوگی؛ اِس سے زیادہ ہو تو نماز نہیں ہوگی۔',
                      detailEn: 'Excused up to 3.5 masha in weight (~4.374 g). Salah is valid though Makruh; exceeding it invalidates Salah.',
                      ref: { part: 2, ch: 'ch_039', page: 63 }
                    },
                    {
                      id: 'imp_ghal_liquid',
                      ruling: 'note',
                      titleUr: 'معاف مقدار — پتلی (مائع) نجاست',
                      titleEn: 'Excused Limit — Thin / Liquid (e.g., urine, alcohol)',
                      detailUr: 'ایک انگریزی روپیہ (درہم / ہتھیلی کے گہراؤ) کے پھیلاؤ کے برابر معاف ہے۔ قصداً اِتنی نجاست بھی لگی رکھنا جائز نہیں۔',
                      detailEn: 'Excused up to the spread of one Dirham (British rupee coin / hollow of the palm). Leaving even this amount intentionally is impermissible.',
                      ref: { part: 2, ch: 'ch_039', page: 63 }
                    }
                  ]
                },
                {
                  id: 'imp_khafifah',
                  tagUr: 'ہلکی ناپاکی',
                  tagEn: 'Light Impurity',
                  titleUr: 'نجاستِ خفیفہ (ہلکی ناپاکی)',
                  titleEn: 'Najasat-e-Khafifah (Light Impurity)',
                  detailUr: 'وہ ناپاکی جس کا حکم غلیظہ کے مقابلے میں ہلکا ہو۔',
                  detailEn: 'Physical impurity lighter in excused threshold than Ghalizah.',
                  ref: { part: 2, ch: 'ch_039', page: 63 },
                  children: [
                    {
                      id: 'imp_khaf_examples',
                      titleUr: '۲ مثالیں (کتاب کے مطابق)',
                      titleEn: '2 Examples Listed in the Book',
                      detailUr: '(۱) حلال جانوروں کا پیشاب۔ (۲) حرام پرندوں کی بیٹ۔',
                      detailEn: '(1) Urine of lawful (Halal) animals. (2) Droppings of unlawful (Haram) birds.',
                      ref: { part: 2, ch: 'ch_039', page: 63 }
                    },
                    {
                      id: 'imp_khaf_limit',
                      ruling: 'note',
                      titleUr: 'معاف مقدار — چوتھائی سے کم',
                      titleEn: 'Excused Limit — Less Than One-Quarter (< 1/4)',
                      detailUr: 'اگر چوتھائی کپڑے یا چوتھائی عضو سے کم ہو تو معاف ہے (نماز مکروہ کے ساتھ ہو جائے گی)؛ اگر چوتھائی یا اُس سے زیادہ ہو تو نماز نہیں ہوگی۔',
                      detailEn: 'Excused if less than one-fourth (1/4) of the garment or affected limb. If 1/4 or more, Salah is invalid.',
                      ref: { part: 2, ch: 'ch_039', page: 64 }
                    }
                  ]
                }
              ]
            }
          ]
        },
        {
          id: 'imp_purify',
          tagUr: 'پاکی کے طریقے',
          tagEn: 'Purification Tree',
          titleUr: 'نجاستِ حقیقیہ پاک کرنے کے طریقے (سطح کے اعتبار سے)',
          titleEn: 'Methods of Purifying Physical Impurity (By Surface)',
          detailUr: 'ہر چیز کی نوعیت کے مطابق شریعت نے پاکی کا آسان اور واضح طریقہ مقرر فرمایا ہے:',
          detailEn: 'The purification method depends on the material affected:',
          ref: { part: 3, ch: 'ch_057', page: 105 },
          children: [
            {
              id: 'imp_p_cloth',
              titleUr: 'کپڑا اور بدن (دھلنے والی چیزیں)',
              titleEn: 'Clothes & Body (Washable Items)',
              detailUr: 'پانی یا کسی بہنے والی پاک چیز (جیسے سِرکہ یا تربوز کا پانی) سے ۳ بار دھونا، اور کپڑے کو تینوں بار اچھی طرح نچوڑنا ضروری ہے۔',
              detailEn: 'Wash 3 times with water (or another flowing pure liquid like vinegar/watermelon juice) and wring out the cloth each of the 3 times.',
              ref: { part: 2, ch: 'ch_039', page: 64 }
            },
            {
              id: 'imp_p_nonwring',
              titleUr: 'نہ نچوڑی جانے والی چیزیں (موٹا گدّا، مٹی یا تانبے کا برتن)',
              titleEn: 'Non-Wringable Items (Thick Mattresses, Clay/Copper Vessels)',
              detailUr: 'طاقت بھر مَل کر دھوئیں اور چھوڑ دیں؛ جب پانی ٹپکنا بند ہو جائے تو دوسری بار، پھر تیسری بار اِسی طرح دھوئیں — پاک ہو جائیں گی۔',
              detailEn: 'Wash and rub thoroughly, then let it sit until dripping stops. Repeat a 2nd and 3rd time — it becomes pure.',
              ref: { part: 3, ch: 'ch_057', page: 107 }
            },
            {
              id: 'imp_p_leather',
              titleUr: 'چمڑے کی چیزیں (موزے، جوتی، بستر بند)',
              titleEn: 'Leather Items (Leather Socks, Shoes)',
              detailUr: 'جسم دار (گاڑھی) نجاست ہو تو زمین یا کسی چیز پر رگڑ کر جسم و اثر دور کرنے سے پاک ہو جاتی ہیں؛ پتلی نجاست (پیشاب، شراب) ہو تو دھونا ضروری ہے۔',
              detailEn: 'Solid/corporeal filth: becomes pure by rubbing on the ground until substance & trace are gone. Liquid filth (urine/wine): must be washed.',
              ref: { part: 3, ch: 'ch_057', page: 105 }
            },
            {
              id: 'imp_p_smooth',
              titleUr: 'ہموار دھات، شیشہ، ہاتھی دانت، چینی کے برتن (چاقو، چھری، تلوار)',
              titleEn: 'Smooth Metal, Glass, Ivory, Bone & Porcelain',
              detailUr: 'اگر صاف ہوں (زنگ یا ابھرے ہوئے نقش نہ ہوں) تو رگڑ کر یا پونچھ کر نجاست کا اثر زائل کرنے سے پاک ہو جاتے ہیں۔ (صرف رنگ کے نقش سے حرج نہیں)',
              detailEn: 'If smooth, rust-free, and not embossed/engraved (painted patterns are fine), wiping/rubbing until the trace disappears purifies them.',
              ref: { part: 3, ch: 'ch_057', page: 106 }
            },
            {
              id: 'imp_p_ground',
              titleUr: 'زمین، پکّی اینٹیں اور عمارت میں لگے پتھر',
              titleEn: 'Ground, Fixed Bricks & Stone Floors/Walls',
              detailUr: 'جب خشک ہو جائیں اور نجاست کا اثر (رنگ، بو، مزہ) جاتا رہے تو پاک ہو جاتے ہیں۔',
              detailEn: 'Become pure upon drying completely when the color, odor, and taste of impurity disappear.',
              ref: { part: 3, ch: 'ch_057', page: 107 }
            },
            {
              id: 'imp_p_ghee',
              titleUr: 'ناپاک گھی یا تیل (اور راکھ کا حکم)',
              titleEn: 'Impure Ghee/Oil & Burned Ash',
              detailUr: 'جما ہوا گھی ہو تو مرا ہوا چوہا اور آس پاس کا گھی نکال دیں، باقی پاک ہے۔ پگھلا ہو تو سب ناپاک ہے: برابر پانی ڈال کر جوش دیں اور اوپر آیا گھی اتار لیں — ۳ بار کرنے سے پاک ہو جائے گا۔ ناپاک گوبر جل کر راکھ ہو جائے تو راکھ پاک ہے۔',
              detailEn: 'Solid ghee: scoop out dead mouse + surrounding ghee (rest is pure). Melted ghee/oil: boil 3× with equal water, skimming off top layer each time. Impure dung burned completely to ash is pure.',
              ref: { part: 3, ch: 'ch_057', page: 108 }
            },
            {
              id: 'imp_p_clothes_place',
              titleUr: 'نماز کے کپڑے اور جگہ کا خاص ضابطہ',
              titleEn: 'Special Rules for Prayer Garments & Place',
              detailUr: 'جو کپڑا نمازی کے ہلنے سے ہلے (جیسے عمامہ کا کنارا) اُس کا پاک ہونا شرط ہے۔ موٹی چیز (تختہ، پتھر، اینٹ) کا اوپری رخ پاک ہو تو نماز جائز؛ پتلے کپڑے کی دوسری طرف ناپاک ہو تو جائز نہیں۔ دوہرے بے سِلے کپڑے پر اگر نیچے کی بو یا رنگ نہ آئے تو جائز ہے۔',
              detailEn: 'Any cloth moving with the worshipper (e.g., turban end) must be pure. Thick plank/stone with pure top is valid; thin cloth with impure underside is invalid. Unstitched double cloth is valid if odor/color does not show through.',
              ref: { part: 3, ch: 'ch_062', page: 116 }
            }
          ]
        },
        {
          id: 'imp_water',
          tagUr: 'پانی اور کنواں',
          tagEn: 'Water & Wells',
          titleUr: 'پانی، جھوٹا (سُؤر) اور کنوئیں کے احکام کا شجرہ',
          titleEn: 'Water Categories, Leftover Water (Su’r) & Wells',
          detailUr: 'کونسا پانی وضو و غسل کے لیے پاک ہے، کونسا ناجائز، جھوٹے کی ۳ اقسام اور کنوئیں کی صفائی کے ۵ ضابطے:',
          detailEn: 'Permissible vs. impermissible water, 3 tiers of leftover water (Su’r), and 5 well-purification rules:',
          ref: { part: 2, ch: 'ch_041', page: 65 },
          children: [
            {
              id: 'imp_w_ok',
              ruling: 'sunnah',
              titleUr: 'وضو و غسل کے لیے ۵ جائز پانی',
              titleEn: '5 Permissible Water Sources',
              detailUr: '(۱) بارش (مینہ) کا پانی۔ (۲) چشمے یا کنوئیں کا پانی۔ (۳) ندی یا سمندر کا پانی۔ (۴) پگھلی ہوئی برف یا اولوں کا پانی۔ (۵) بڑے تالاب یا بڑے حوض (۱۰×۱۰ شرعی گز / ساڑھے پانچ × ساڑھے پانچ نمبری گز = ۲۲۵ مربع فٹ کھلی سطح) کا پانی۔',
              detailEn: '(1) Rainwater. (2) Spring/well water. (3) River/sea water. (4) Melted snow/hail. (5) Large pond/tank (≥ 5.5×5.5 standard yards = 10×10 Shar‘i yards = 225 sq ft open surface).',
              ref: { part: 2, ch: 'ch_041', page: 65 }
            },
            {
              id: 'imp_w_no',
              ruling: 'mufsid',
              titleUr: 'وضو و غسل کے لیے ۸ ناجائز پانی',
              titleEn: '8 Impermissible Types of Water',
              detailUr: '(۱) پھل یا درخت کا نچوڑا پانی۔ (۲) شوربا۔ (۳) پاک چیز ملنے سے رنگ، بو، مزہ تینوں بدل کر گاڑھا ہو جائے۔ (۴) تھوڑا پانی جس میں نجاست گرے یا بہتے خون والا جانور مر جائے۔ (۵) مُستَعمل (وضو/غسل سے گرا ہوا) پانی — خود پاک ہے مگر وضو ناجائز (تازے میں برابر یا زیادہ ملے تو ناجائز)۔ (۶) نجاست کا اثر غالب ہو۔ (۷) حرام جانوروں کا جھوٹا۔ (۸) گلاب، سونف وغیرہ کا کھینچا ہوا عَرق۔',
              detailEn: '(1) Fruit/tree juice. (2) Broth. (3) Pure additive changes all 3 qualities & thickens it. (4) Small water with impurity or dead flowing-blood animal. (5) Musta‘mal (used) water — pure itself, invalid for Wudu (invalid if ≥ 50% mixed with fresh). (6) Impurity dominant. (7) Haram animal leftover. (8) Distilled herbal/rose extracts (Arq).',
              ref: { part: 2, ch: 'ch_041', page: 66 }
            },
            {
              id: 'imp_w_sur',
              titleUr: 'جھوٹے پانی (سُؤر) کی ۳ قسمیں',
              titleEn: '3 Categories of Leftover Water (Su’r)',
              detailUr: '• پاک: آدمی اور حلال جانور (گائے، بکری، کبوتر، فاختہ، گھوڑا)۔\n• مکروہ: بلّی (اگر فوراً چوہا نہ کھایا ہو)، چوہا، چھپکلی، پھرنے والی مرغی، نجاست کھانے والی گائے/بھینس، کوّا، چیل، شکرہ اور تمام حرام جانور۔\n• ناپاک: کتّا، خنزیر، شکاری چوپائے، چوہا کھا کر فوراً پینے والی بلّی، شراب پی کر فوراً پینے والا آدمی۔',
              detailEn: '• Pure: Humans & Halal animals (cow, goat, pigeon, dove, horse).\n• Makruh: Cat (not immediately after eating a mouse), mouse, lizard, free-roaming chicken, filth-eating cattle, crow/kite/shikra & other Haram animals.\n• Impure: Dog, pig, predatory quadrupeds, cat immediately after eating a mouse, person immediately after drinking alcohol.',
              ref: { part: 2, ch: 'ch_041', page: 66 }
            },
            {
              id: 'imp_w_creatures',
              ruling: 'note',
              titleUr: 'کون سے جانور مرنے سے پانی ناپاک نہیں ہوتا؟',
              titleEn: 'Creatures Whose Death Does NOT Impure Water',
              detailUr: '(۱) پانی میں پیدا ہونے اور رہنے والے جانور (مچھلی، مینڈک)۔ (۲) بغیر بہتے خون والے جانور (مکھی، مچھر، بھڑ، چھپکلی، چیونٹی)۔',
              detailEn: '(1) Aquatic creatures (fish, frogs). (2) Creatures without flowing blood (flies, mosquitoes, wasps, lizards, ants).',
              ref: { part: 2, ch: 'ch_041', page: 68 }
            },
            {
              id: 'imp_w_well',
              titleUr: 'کنوئیں کو پاک کرنے کے ۵ قواعد',
              titleEn: '5 Rules for Purifying an Impure Well',
              detailUr: '(۱) سارا پانی نکالنا: نجاست گرے، یا آدمی/سؤر/کتّا/بکری/دو بلّیاں یا بڑا جانور مرے، یا کوئی بھی بہتے خون والا جانور پھول یا پھٹ جائے۔\n(۲) ۴۰ ڈول (مستحب ۶۰): کبوتر، مرغی، بلّی یا ہم حجم جانور مرے مگر پھولا نہ ہو۔\n(۳) ۲۰ ڈول (مستحب ۳۰): چوہا، چڑیا یا ہم حجم جانور مرے مگر پھولا نہ ہو۔\n(۴) معاف: کبوتر/چڑیا کی بیٹ یا اونٹ/بکری کی ۲–۴ مینگنیاں۔\n(۵) ڈول اور رسّی: مطلوبہ پانی نکالنے کے بعد کنواں، ڈول اور رسّی سب پاک ہو جاتے ہیں۔',
              detailEn: '(1) Drain ALL water: Any impurity falls in; OR human/pig/dog/goat/2 cats or larger dies; OR any flowing-blood animal bloats/bursts.\n(2) 40 buckets (60 Mustahab): Pigeon, chicken, cat, or similar dies without bloating.\n(3) 20 buckets (30 Mustahab): Mouse, sparrow, or similar dies without bloating.\n(4) Excused: Pigeon/sparrow droppings or 2–4 camel/goat/sheep pellets.\n(5) Completion: Well, bucket & rope all become pure once required buckets are drawn.',
              ref: { part: 2, ch: 'ch_042', page: 68 }
            }
          ]
        },
        {
          id: 'imp_istinja',
          tagUr: 'استنجاء',
          tagEn: 'Istinja',
          titleUr: 'استنجاء کے احکام اور آداب کا شجرہ',
          titleEn: 'Istinja (Restroom Cleansing) Rulings & Etiquettes',
          detailUr: 'قضائے حاجت کے بعد نجاست کی مقدار کے مطابق حکم بدل جاتا ہے:',
          detailEn: 'The ruling of Istinja depends on how far impurity spreads:',
          ref: { part: 2, ch: 'ch_040', page: 64 },
          children: [
            {
              id: 'imp_ist_tiers',
              titleUr: 'استنجاء کے ۳ شرعی درجات',
              titleEn: '3 Ruling Tiers of Istinja',
              detailUr: '• مستحب: نجاست اپنے مقام سے اِدھر اُدھر نہ پھیلی ہو۔\n• سنت: پھیل گئی ہو مگر ایک درہم کے برابر یا اُس سے کم ہو۔\n• فرض: ایک درہم سے زیادہ پھیل گئی ہو۔',
              detailEn: '• Mustahab: Impurity did not spread beyond exit.\n• Sunnah: Spread equal to or less than 1 Dirham.\n• Fard: Spread more than 1 Dirham.',
              ref: { part: 2, ch: 'ch_040', page: 65 }
            },
            {
              id: 'imp_ist_method',
              ruling: 'sunnah',
              titleUr: 'مسنون طریقہ اور جائز چیزیں',
              titleEn: 'Sunnah Method & Permissible Materials',
              detailUr: 'بائیں ہاتھ سے مٹی کے پاک ڈھیلے (پاخانے کے بعد ۳ یا ۵) یا پتھر یا ٹوئلیٹ پیپر سے صاف کر کے پھر پانی سے دھو ڈالنا۔ دائیں ہاتھ سے استنجاء مکروہ ہے۔',
              detailEn: 'Use left hand only (right hand is Makruh): clean with pure clods/stones (3 or 5 after defecation) or toilet paper, then wash with water.',
              ref: { part: 2, ch: 'ch_040', page: 64 }
            },
            {
              id: 'imp_ist_makruh_mat',
              ruling: 'makruh',
              titleUr: '۷ چیزیں جن سے استنجاء مکروہ ہے',
              titleEn: '7 Materials Makruh for Istinja',
              detailUr: 'ہڈی، لید، گوبر، کھانے کی چیزیں، کوئلہ، کپڑا اور کاغذ (سوائے خاص ٹوئلیٹ پیپر کے — حاشیہ)۔',
              detailEn: 'Bones, horse/donkey dung, cow dung, food items, charcoal, cloth, and writing paper (purpose-made toilet paper is permissible per footnote).',
              ref: { part: 2, ch: 'ch_040', page: 65 }
            },
            {
              id: 'imp_ist_makruh_acts',
              ruling: 'makruh',
              titleUr: 'قضائے حاجت میں ۱۱ مکروہ باتیں',
              titleEn: '11 Makruh Acts While Relieving Oneself',
              detailUr: '(۱) قبلے کی طرف منہ یا پیٹھ کرنا۔ (۲) کھڑے ہو کر پیشاب کرنا۔ (۳) تالاب/نہر/کنوئیں کے اندر (۴) یا کنارے پر۔ (۵) مسجد کی دیوار کے پاس (۶) یا قبرستان میں۔ (۷) چوہے کے بل یا سوراخ میں۔ (۸) باتیں کرنا۔ (۹) نیچی سے اونچی جگہ کی طرف پیشاب کرنا۔ (۱۰) راستے یا بیٹھنے کی جگہ۔ (۱۱) وضو/غسل کی جگہ۔ نیز ایسی جگہ استنجاء جہاں کسی کی نظر ستر پر پڑے۔',
              detailEn: '(1) Facing/backing Qiblah. (2) Urinating standing. (3) In or (4) on banks of water bodies. (5) Near masjid wall or (6) in graveyard. (7) Into holes/burrows. (8) Talking. (9) Low-to-high slope. (10) Pathways/seating areas. (11) Wudu/Ghusl area — plus anywhere one’s Awrah may be seen.',
              ref: { part: 3, ch: 'ch_058', page: 108 }
            }
          ]
        }
      ]
    },

    // =======================================================================
    // 2. COMPLETE SALAH IN ORDER: FROM TAKBIR-E-TAHRIMAH TO SALAAM
    // =======================================================================
    {
      id: 'salah_chronological',
      icon: 'timeline',
      accent: 'p3',
      defaultView: 'timeline',
      supportedViews: ['timeline'],
      hasRulingFilter: true,
      parts: [1, 2, 3, 4],
      chapters: ['ch_019', 'ch_020', 'ch_021', 'ch_033', 'ch_062', 'ch_063', 'ch_064', 'ch_065', 'ch_066', 'ch_067', 'ch_069', 'ch_070', 'ch_071', 'ch_072', 'ch_073', 'ch_074', 'ch_075', 'ch_076', 'ch_077', 'ch_078', 'ch_089', 'ch_090'],
      badgeUr: 'تکبیر سے سلام تک',
      badgeEn: 'Takbir → Salaam',
      titleUr: 'نماز: تکبیرِ تحریمہ سے سلام تک',
      titleEn: 'Salah: Takbir to Salaam',
      subUr: 'نماز کے تمام ۷ شرائط، ۶ فرائض، ۱۴ واجبات، ۲۱ سنتیں، ۵ مستحبات، ۱۸ مفسدات اور ۲۹ مکروہات — نماز کی اصل ترتیب میں',
      subEn: 'Every Fard (6+7), Wajib (14), Sunnah (21), Mustahab (5), plus Mufsidat & Makruhat mapped in exact prayer order',
      sourceUr: 'تعلیم الاسلام حصّہ ۱ تا ۴ (ابواب ۱۹–۲۱، ۳۳، ۶۲–۷۸، ۸۹–۹۰)',
      sourceEn: 'Taleem-ul-Islam Parts 1–4 (Ch. 19–21, 33, 62–78, 89–90)',
      nodes: [
        {
          id: 'sal_s0',
          tagUr: 'مرحلہ ۰ • قبل از نماز',
          tagEn: 'Stage 0 • Pre-Salah',
          titleUr: 'تکبیر سے پہلے — نماز کی ۷ شرائط (سب فرض)',
          titleEn: 'Before Takbir — 7 Conditions (Shara’it) of Salah',
          detailUr: 'نماز شروع کرنے سے پہلے اِن سات شرائط کا پورا ہونا فرض ہے؛ اِن میں سے ایک بھی چھوٹے تو نماز نہیں ہوتی۔',
          detailEn: 'All 7 prerequisites must be met before starting Salah; missing any one invalidates the prayer.',
          ref: { part: 2, ch: 'ch_033', page: 55 },
          children: [
            { id: 'sal_0_1', ruling: 'shart', titleUr: '۱۔ بدن کا پاک ہونا', titleEn: '1. Purity of the Body', detailUr: 'حدثِ اکبر، حدثِ اصغر اور ظاہری نجاستِ حقیقیہ سب سے پاک ہونا۔', detailEn: 'Free from major & minor ritual impurity and physical filth.', ref: { part: 2, ch: 'ch_034', page: 56 } },
            { id: 'sal_0_2', ruling: 'shart', titleUr: '۲۔ کپڑوں کا پاک ہونا', titleEn: '2. Purity of Clothes', detailUr: 'بدن پر موجود تمام کپڑے (کرتا، پائجامہ، ٹوپی، عمامہ) معاف حد سے زیادہ ناپاک نہ ہوں۔', detailEn: 'All worn garments free from unexcused impurity.', ref: { part: 3, ch: 'ch_062', page: 116 } },
            { id: 'sal_0_3', ruling: 'shart', titleUr: '۳۔ جگہ کا پاک ہونا', titleEn: '3. Purity of the Place', detailUr: 'دونوں قدموں، گھٹنوں، ہاتھوں اور سجدے کی جگہ کا پاک ہونا۔', detailEn: 'Spots where feet, knees, hands, and forehead rest must be pure.', ref: { part: 3, ch: 'ch_063', page: 117 } },
            { id: 'sal_0_4', ruling: 'shart', titleUr: '۴۔ ستر کا چھپانا', titleEn: '4. Covering the Awrah (Satr)', detailUr: 'مرد: ناف سے گھٹنوں سمیت۔ عورت: منہ، دونوں ہتھیلیوں اور پاؤں کے سوا پورا بدن۔ (دونوں قدموں کے درمیان تقریباً ۴ انگل فاصلہ رکھ کر ادب سے کھڑے ہوں)', detailEn: 'Men: navel to below knees. Women: entire body except face, palms, and feet. Stand respectfully with ~4 fingers space between feet.', ref: { part: 3, ch: 'ch_064', page: 118 } },
            { id: 'sal_0_5', ruling: 'shart', titleUr: '۵۔ نماز کا وقت ہونا', titleEn: '5. Appointed Prayer Time', detailUr: 'مقررہ وقت داخل ہونے کے بعد پڑھنا (پہلے پڑھنے سے نماز نہیں ہوتی)۔', detailEn: 'Prayer offered within its appointed time (invalid before time enters).', ref: { part: 3, ch: 'ch_065', page: 119 } },
            { id: 'sal_0_6', ruling: 'shart', titleUr: '۶۔ استقبالِ قبلہ (قبلے کی طرف منہ کرنا)', titleEn: '6. Facing the Qiblah', detailUr: 'خانۂ کعبہ (مکہ مکرمہ) کی سمت سینہ اور منہ کر کے کھڑے ہونا۔', detailEn: 'Facing the Holy Ka‘bah in Makkah Mukarramah.', ref: { part: 3, ch: 'ch_066', page: 124 } },
            { id: 'sal_0_7', ruling: 'shart', titleUr: '۷۔ نیت کرنا (دل کا ارادہ)', titleEn: '7. Intention (Niyyah) in the Heart', detailUr: 'فرض و واجب نماز میں خاص اُس نماز اور امام کی اقتدا کی دل میں نیت شرط ہے۔ (زبان سے کہنا مستحب ہے)', detailEn: 'Heartfelt intention specifying the Fard/Wajib prayer and Imam if following (uttering verbally is Mustahab).', ref: { part: 3, ch: 'ch_067', page: 125 } }
          ]
        },
        {
          id: 'sal_s1',
          tagUr: 'مرحلہ ۱',
          tagEn: 'Stage 1',
          titleUr: 'تکبیرِ تحریمہ (نماز کا آغاز)',
          titleEn: 'Takbir-e-Tahrimah (Opening Takbir)',
          detailUr: 'اِس تکبیر سے نماز شروع ہو جاتی ہے اور نماز کے منافی تمام باتیں حرام ہو جاتی ہیں۔',
          detailEn: 'Enters the worshipper into the sacred state of Salah.',
          ar: 'اَللّٰهُ أَكْبَرُ',
          ref: { part: 3, ch: 'ch_070', page: 130 },
          children: [
            { id: 'sal_1_1', ruling: 'fard', titleUr: 'سیدھے کھڑے ہو کر پوری تکبیرِ تحریمہ «اَللّٰهُ أَكْبَرُ» کہنا', titleEn: 'Say complete “Allahu Akbar” while standing upright', detailUr: 'فرض اور واجب نمازوں میں بلا عذر سیدھا کھڑے ہو کر پوری تکبیر کہنا فرض (شرط) ہے۔', detailEn: 'Fard (Shart): Entire Takbir must be uttered while upright in Fard/Wajib prayers.', ref: { part: 3, ch: 'ch_070', page: 130 } },
            { id: 'sal_1_2', ruling: 'sunnah', titleUr: 'تکبیرِ تحریمہ سے پہلے دونوں ہاتھ کانوں تک اُٹھانا (سنت ۱)', titleEn: 'Raise both hands to the earlobes before Takbir (Sunnah #1)', detailUr: 'انگوٹھے کانوں کی لو کے مقابل ہوں۔', detailEn: 'Thumbs aligned with the earlobes.', ref: { part: 3, ch: 'ch_076', page: 137 } },
            { id: 'sal_1_3', ruling: 'sunnah', titleUr: 'ہاتھوں کی انگلیاں اپنے حال پر کھلی اور قبلہ رُخ رکھنا (سنت ۲)', titleEn: 'Keep fingers naturally open & palms facing Qiblah (Sunnah #2)', detailUr: 'نہ بالکل ملا کر رکھیں نہ تکلف سے زیادہ پھیلائیں۔', detailEn: 'Keep fingers naturally spaced, neither tightly pressed nor forced wide.', ref: { part: 3, ch: 'ch_076', page: 137 } },
            { id: 'sal_1_4', ruling: 'sunnah', titleUr: 'تکبیر کہتے وقت سر کو نہ جھکانا (سنت ۳)', titleEn: 'Do not bow the head while saying Takbir (Sunnah #3)', ref: { part: 3, ch: 'ch_076', page: 137 } },
            { id: 'sal_1_5', ruling: 'sunnah', titleUr: 'امام کا تکبیرِ تحریمہ و انتقال کی تکبیریں بہ قدرِ حاجت بلند کہنا (سنت ۴)', titleEn: 'Imam says opening & transition Takbirs aloud as needed (Sunnah #4)', ref: { part: 3, ch: 'ch_076', page: 137 } },
            { id: 'sal_1_6', ruling: 'mustahab', titleUr: 'تکبیرِ تحریمہ کہتے وقت آستینوں سے دونوں ہتھیلیاں نکال لینا (مستحب ۱)', titleEn: 'Bring both palms out of the sleeves during Takbir (Mustahab #1)', ref: { part: 3, ch: 'ch_077', page: 139 } }
          ]
        },
        {
          id: 'sal_s2',
          tagUr: 'مرحلہ ۲',
          tagEn: 'Stage 2',
          titleUr: 'قیام، ہاتھ باندھنا، ثنا اور قراءت',
          titleEn: 'Qiyam (Standing), Folding Hands, Thana & Qira’at',
          detailUr: 'سیدھے کھڑے ہو کر ہاتھ ناف کے نیچے باندھنا، اذکار اور قرآنِ مجید کی تلاوت۔ (مقتدی صرف پہلی رکعت میں ثنا پڑھ کر خاموش رہے)',
          detailEn: 'Standing upright, folding hands below the navel, silent opening adhkar, and Qur’an recitation. (Muqtadi recites only Thana in Raka‘at 1 then listens silently.)',
          ar: 'سُبْحٰنَكَ اللّٰهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالٰى جَدُّكَ وَلَاۤ إِلٰهَ غَيْرُكَ',
          ref: { part: 3, ch: 'ch_071', page: 131 },
          children: [
            { id: 'sal_2_1', ruling: 'fard', titleUr: 'قیام — سیدھا کھڑا ہونا (رکن ۱)', titleEn: 'Qiyam — Standing upright (Fard Pillar #1)', detailUr: 'فرض و واجب نمازوں میں اتنی دیر کھڑا ہونا جس میں بہ قدرِ فرض قراءت پڑھی جا سکے (ہاتھ گھٹنوں تک نہ پہنچیں)۔ نفل میں قیام فرض نہیں۔', detailEn: 'In Fard/Wajib prayers, standing upright (hands cannot reach knees) for the Fard Qira’at. Not Fard in Nafl.', ref: { part: 3, ch: 'ch_071', page: 131 } },
            { id: 'sal_2_2', ruling: 'sunnah', titleUr: 'سیدھا ہاتھ بائیں ہاتھ پر ناف کے نیچے باندھنا (سنت ۵)', titleEn: 'Fold right hand over left below the navel (Sunnah #5)', detailUr: 'دائیں ہتھیلی بائیں کی پشت پر، انگوٹھے اور چھنگلیا سے گٹّے کا حلقہ اور باقی تین انگلیاں کلائی پر رہیں۔', detailEn: 'Right palm on back of left hand, thumb & pinky gripping wrist, 3 fingers along forearm.', ref: { part: 3, ch: 'ch_076', page: 137 } },
            { id: 'sal_2_3', ruling: 'mustahab', titleUr: 'قیام میں نظر سجدے کی جگہ پر رکھنا (مستحب ۳)', titleEn: 'Keep gaze fixed on the spot of prostration (Mustahab #3)', ref: { part: 3, ch: 'ch_077', page: 139 } },
            { id: 'sal_2_4', ruling: 'sunnah', titleUr: 'ثنا، تعوّذ اور تسمیہ آہستہ پڑھنا (سنتیں ۶، ۷، ۸، ۱۱)', titleEn: 'Recite Thana, Ta‘awwudh & Tasmiyah silently (Sunnats #6–8, #11)', detailUr: 'پہلی رکعت میں ثنا، تعوّذ اور بسم اللہ؛ دوسری وغیرہ رکعتوں میں صرف بسم اللہ۔ مقتدی صرف پہلی رکعت میں ثنا پڑھے۔', detailEn: '1st Raka‘at: Thana, Ta‘awwudh & Bismillah; subsequent raka‘at: Bismillah only. Muqtadi recites only Thana in Raka‘at 1.', ar: 'أَعُوْذُ بِاللّٰهِ مِنَ الشَّيْطٰنِ الرَّجِيْمِ', ref: { part: 3, ch: 'ch_076', page: 137 } },
            { id: 'sal_2_5', ruling: 'fard', titleUr: 'قراءت — کم از کم ایک آیت زبان سے پڑھنا (رکن ۲)', titleEn: 'Qira’at — Recite at least 1 Ayah with the tongue (Fard Pillar #2)', detailUr: 'صرف دل میں خیال دوڑانا کافی نہیں؛ زبان سے اتنی آواز سے پڑھنا کہ خود سن سکے۔', detailEn: 'Mental reading alone is invalid; words must be uttered with the tongue.', ref: { part: 3, ch: 'ch_072', page: 131 } },
            { id: 'sal_2_6', ruling: 'wajib', titleUr: 'فرض کی پہلی دو رکعتیں قراءت کے لیے مقرر کرنا (واجب ۱)', titleEn: 'Designate first 2 raka‘at of Fard for Qira’at (Wajib #1)', ref: { part: 3, ch: 'ch_075', page: 135 } },
            { id: 'sal_2_7', ruling: 'wajib', titleUr: 'سورۂ فاتحہ پڑھنا (واجب ۲) اور سورت سے پہلے پڑھنا (واجب ۴)', titleEn: 'Recite Surah Al-Fatihah (Wajib #2) BEFORE the Surah (Wajib #4)', detailUr: 'فرض کی تیسری چوتھی رکعت کے سوا ہر نماز کی ہر رکعت میں سورۂ فاتحہ پڑھنا واجب ہے۔', detailEn: 'Wajib in every raka‘at of every prayer except 3rd & 4th of Fard.', ref: { part: 3, ch: 'ch_075', page: 135 } },
            { id: 'sal_2_8', ruling: 'sunnah', titleUr: 'سورۂ فاتحہ کے بعد آہستہ «آمین» کہنا (سنتیں ۱۰، ۱۱)', titleEn: 'Say “Ameen” softly after Surah Al-Fatihah (Sunnats #10–11)', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_2_9', ruling: 'wajib', titleUr: 'فاتحہ کے بعد کوئی سورت یا ۱ بڑی آیت یا ۳ چھوٹی آیتیں ملانا (واجب ۳)', titleEn: 'Join a Surah (or 1 long / 3 short Ayat) after Al-Fatihah (Wajib #3)', detailUr: 'فرض کی پہلی دو رکعتوں اور واجب، سنت و نفل کی تمام رکعتوں میں واجب ہے۔', detailEn: 'Wajib in first 2 raka‘at of Fard and ALL raka‘at of Wajib, Sunnah, and Nafl.', ref: { part: 3, ch: 'ch_075', page: 136 } },
            { id: 'sal_2_10', ruling: 'sunnah', titleUr: 'فرض کی تیسری اور چوتھی رکعت میں صرف سورۂ فاتحہ پڑھنا (سنت ۹)', titleEn: 'Recite ONLY Al-Fatihah in 3rd & 4th raka‘at of Fard (Sunnah #9)', ref: { part: 3, ch: 'ch_076', page: 137 } },
            { id: 'sal_2_11', ruling: 'wajib', titleUr: 'امام کا جہری نمازوں میں زور سے اور سِرّی میں آہستہ پڑھنا (واجب ۱۱)', titleEn: 'Imam recites aloud in Jahri & silently in Sirri prayers (Wajib #11)', detailUr: 'جہری: فجر، مغرب و عشاء کی پہلی دو رکعتیں، جمعہ، عیدین، تراویح اور رمضان کے وتر۔ سِرّی: ظہر، عصر (اور منفرد کو وتر میں)۔', detailEn: 'Jahri (aloud): Fajr, first 2 of Maghrib/Isha, Jumu‘ah, Eidain, Tarawih & Ramadan Witr. Sirri (silent): Zuhr, Asr (and Munfarid in Witr).', ref: { part: 3, ch: 'ch_075', page: 136 } },
            { id: 'sal_2_12', ruling: 'sunnah', titleUr: 'ہر نماز میں سنت کے موافق مقدارِ قراءت پڑھنا (سنت ۱۲)', titleEn: 'Recite the Sunnah length of Qur’an for each prayer (Sunnah #12)', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_2_13', ruling: 'wajib', titleUr: 'مخصوص نمازوں کے واجب: وتر میں تکبیر و دعائے قنوت (۱۳) اور عیدین میں ۶ زائد تکبیریں (۱۴)', titleEn: 'Special-Prayer Wajibs: Qunoot Takbir & Du‘a in Witr (#13); 6 Extra Takbirs in Eid (#14)', ref: { part: 3, ch: 'ch_075', page: 136 } }
          ]
        },
        {
          id: 'sal_s3',
          tagUr: 'مرحلہ ۳',
          tagEn: 'Stage 3',
          titleUr: 'رکوع — «سُبْحَانَ رَبِّيَ الْعَظِيْمِ»',
          titleEn: 'Ruku‘ (Bowing)',
          detailUr: 'تکبیر کہتے ہوئے کمر جھکانا، گھٹنے پکڑنا اور تسبیح پڑھنا۔',
          detailEn: 'Bowing with Takbir, grasping the knees with straight back, and reciting Tasbih.',
          ar: 'سُبْحَانَ رَبِّيَ الْعَظِيْمِ',
          ref: { part: 3, ch: 'ch_073', page: 133 },
          children: [
            { id: 'sal_3_1', ruling: 'fard', titleUr: 'رکوع کرنا — اتنا جھکنا کہ ہاتھ گھٹنوں تک پہنچ جائیں (رکن ۳)', titleEn: 'Perform Ruku‘ — bow until hands reach knees (Fard Pillar #3)', ref: { part: 3, ch: 'ch_073', page: 133 } },
            { id: 'sal_3_2', ruling: 'wajib', titleUr: 'تعدیلِ ارکان — رکوع میں اطمینان سے ٹھہرنا (واجب ۸) اور قراءت و رکوع کی ترتیب (واجب ۵)', titleEn: 'Ta‘dil-e-Arkan — pause calmly in Ruku‘ (Wajib #8) in proper order (Wajib #5)', ref: { part: 3, ch: 'ch_075', page: 136 } },
            { id: 'sal_3_3', ruling: 'sunnah', titleUr: 'سر اور پیٹھ برابر سیدھ میں رکھنا اور کھلی انگلیوں سے گھٹنے پکڑنا (سنت ۱۴)', titleEn: 'Keep head & back level; grasp knees with spread fingers (Sunnah #14)', detailUr: 'ہاتھ پسلیوں سے الگ اور پنڈلیاں سیدھی کھڑی رہیں۔', detailEn: 'Keep arms apart from ribs and shins straight upright.', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_3_4', ruling: 'sunnah', titleUr: 'رکوع میں ۳ مرتبہ «سُبْحَانَ رَبِّيَ الْعَظِيْمِ» پڑھنا (سنت ۱۳)', titleEn: 'Recite “Subhana Rabbiyal-‘Azim” 3 times (Sunnah #13)', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_3_5', ruling: 'mustahab', titleUr: 'منفرد کو ۳ سے زیادہ (۵ یا ۷) بار تسبیح پڑھنا (مستحب ۲)', titleEn: 'For one praying alone (Munfarid), recite Tasbih more than 3 times (Mustahab #2)', ref: { part: 3, ch: 'ch_077', page: 139 } },
            { id: 'sal_3_6', ruling: 'mustahab', titleUr: 'رکوع میں نظر قدموں کی پیٹھ پر رکھنا (مستحب ۳)', titleEn: 'Keep gaze on the tops of the feet (Mustahab #3)', ref: { part: 3, ch: 'ch_077', page: 139 } }
          ]
        },
        {
          id: 'sal_s4',
          tagUr: 'مرحلہ ۴',
          tagEn: 'Stage 4',
          titleUr: 'قومہ — رکوع سے سیدھا کھڑا ہونا',
          titleEn: 'Qawmah (Rising Upright From Ruku‘)',
          detailUr: 'رکوع سے پورا سیدھا کھڑے ہو کر اطمینان کے ساتھ ٹھہرنا۔',
          detailEn: 'Rising completely straight after Ruku‘ with composure.',
          ar: 'سَمِعَ اللّٰهُ لِمَنْ حَمِدَهُ',
          ref: { part: 3, ch: 'ch_075', page: 136 },
          children: [
            { id: 'sal_4_1', ruling: 'wajib', titleUr: 'قومہ — رکوع سے اُٹھ کر سیدھا کھڑا ہونا (واجب ۶) اور اطمینان (واجب ۸)', titleEn: 'Stand fully upright after Ruku‘ (Wajib #6) with calm pause (Wajib #8)', ref: { part: 3, ch: 'ch_075', page: 136 } },
            { id: 'sal_4_2', ruling: 'sunnah', titleUr: 'تسمیع اور تحمید کہنا (سنت ۱۵)', titleEn: 'Recite Tasmi‘ & Tahmid according to role (Sunnah #15)', detailUr: '• امام: صرف «سَمِعَ اللّٰهُ لِمَنْ حَمِدَهُ»۔\n• مقتدی: صرف «رَبَّنَا لَكَ الْحَمْدُ»۔\n• منفرد (اکیلا): تسمیع اور تحمید دونوں کہے۔', detailEn: '• Imam: “Sami‘allahu liman hamidah” only.\n• Muqtadi: “Rabbana lakal-hamd” only.\n• Munfarid (alone): Says BOTH.', ar: 'رَبَّنَا لَكَ الْحَمْدُ', ref: { part: 3, ch: 'ch_076', page: 138 } }
          ]
        },
        {
          id: 'sal_s5',
          tagUr: 'مرحلہ ۵',
          tagEn: 'Stage 5',
          titleUr: 'پہلا سجدہ — «سُبْحَانَ رَبِّيَ الْأَعْلٰى»',
          titleEn: 'First Sajdah (Prostration)',
          detailUr: 'تکبیر کہتے ہوئے ترتیب کے ساتھ سجدے میں جانا اور پیشانی و ناک زمین پر رکھنا۔',
          detailEn: 'Going into prostration in sequence with forehead and nose on the ground.',
          ar: 'سُبْحَانَ رَبِّيَ الْأَعْلٰى',
          ref: { part: 3, ch: 'ch_073', page: 134 },
          children: [
            { id: 'sal_5_1', ruling: 'fard', titleUr: 'سجدہ کرنا — زمین پر پیشانی رکھنا (رکن ۴ — دونوں سجدے فرض)', titleEn: 'Perform Sajdah — place forehead on the ground (Fard Pillar #4 — both Sajdahs)', detailUr: 'بلاعذر صرف ناک پر سجدہ ادا نہیں ہوگا؛ صرف پیشانی پر ہو جائے گا مگر مکروہ ہے۔ (پیشانی اور ناک دونوں رکھنا ضروری ہے)', detailEn: 'Prostrating on nose alone without excuse is invalid; forehead alone is Makruh. Both forehead and nose should rest firmly.', ref: { part: 3, ch: 'ch_073', page: 134 } },
            { id: 'sal_5_2', ruling: 'wajib', titleUr: 'تعدیلِ ارکان — سجدے میں اطمینان سے ٹھہرنا (واجب ۸)', titleEn: 'Ta‘dil-e-Arkan — pause calmly in Sajdah (Wajib #8)', ref: { part: 3, ch: 'ch_075', page: 136 } },
            { id: 'sal_5_3', ruling: 'sunnah', titleUr: 'جانے کی ترتیب: پہلے دونوں گھٹنے، پھر دونوں ہاتھ، پھر ناک و پیشانی (سنت ۱۶)', titleEn: 'Descending order: Knees → Hands → Nose → Forehead (Sunnah #16)', detailUr: 'چہرہ دونوں ہتھیلیوں کے درمیان، انگوٹھے کانوں کے مقابل، انگلیاں ملی قبلہ رخ، کہنیاں زمین و پسلیوں سے الگ اور پیٹ رانوں سے جدا رہے۔', detailEn: 'Face between palms, thumbs near ears, fingers joined toward Qiblah, elbows raised off ground & away from ribs, abdomen away from thighs.', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_5_4', ruling: 'sunnah', titleUr: 'سجدے میں ۳ مرتبہ «سُبْحَانَ رَبِّيَ الْأَعْلٰى» پڑھنا (سنت ۱۳)', titleEn: 'Recite “Subhana Rabbiyal-A‘la” 3 times (Sunnah #13)', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_5_5', ruling: 'mustahab', titleUr: 'منفرد کو ۳ سے زیادہ بار تسبیح پڑھنا (مستحب ۲)', titleEn: 'For Munfarid, recite Tasbih more than 3 times (Mustahab #2)', ref: { part: 3, ch: 'ch_077', page: 139 } }
          ]
        },
        {
          id: 'sal_s6',
          tagUr: 'مرحلہ ۶',
          tagEn: 'Stage 6',
          titleUr: 'جلسہ — دونوں سجدوں کے درمیان بیٹھنا',
          titleEn: 'Jalsah (Sitting Between the Two Sajdahs)',
          detailUr: 'پہلے سجدے سے تکبیر کہتے ہوئے اٹھنا (پہلے پیشانی، پھر ناک، پھر ہاتھ) اور سیدھا بیٹھنا۔',
          detailEn: 'Rising in reverse order (forehead → nose → hands) and sitting upright calmly.',
          ref: { part: 3, ch: 'ch_075', page: 136 },
          children: [
            { id: 'sal_6_1', ruling: 'wajib', titleUr: 'جلسہ — دونوں سجدوں کے درمیان سیدھا بیٹھنا (واجب ۷) اور اطمینان (واجب ۸)', titleEn: 'Sit upright between the two Sajdahs (Wajib #7) calmly (Wajib #8)', ref: { part: 3, ch: 'ch_075', page: 136 } },
            { id: 'sal_6_2', ruling: 'sunnah', titleUr: 'بایاں پاؤں بچھا کر بیٹھنا، دایاں پاؤں قبلہ رخ کھڑا اور ہاتھ رانوں پر (سنت ۱۷)', titleEn: 'Sit on flat left foot, right foot upright facing Qiblah, hands on thighs (Sunnah #17)', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_6_3', ruling: 'mustahab', titleUr: 'جلسے میں نظر اپنی گود پر رکھنا (مستحب ۳)', titleEn: 'Keep gaze fixed on one’s lap (Mustahab #3)', ref: { part: 3, ch: 'ch_077', page: 139 } }
          ]
        },
        {
          id: 'sal_s7',
          tagUr: 'مرحلہ ۷',
          tagEn: 'Stage 7',
          titleUr: 'دوسرا سجدہ اور اگلی رکعت کے لیے اٹھنا',
          titleEn: 'Second Sajdah & Rising for Next Raka‘at',
          detailUr: 'دوسرا سجدہ پہلے کی طرح ادا کر کے اگلی رکعت کے لیے تکبیر کہتے ہوئے پنجوں کے بل سیدھا کھڑے ہونا (ہاتھ زمین پر نہ ٹیکیں)۔',
          detailEn: 'Perform the 2nd Sajdah like the 1st, then rise on the balls of the feet with Takbir (without leaning hands on the ground).',
          ref: { part: 3, ch: 'ch_078', page: 140 },
          children: [
            { id: 'sal_7_1', ruling: 'fard', titleUr: 'دوسرا سجدہ ادا کرنا (رکن ۴ کا دوسرا حصہ)', titleEn: 'Perform the second prostration (Fard Pillar #4b)', ref: { part: 3, ch: 'ch_073', page: 134 } },
            { id: 'sal_7_2', ruling: 'wajib', titleUr: 'سجدوں اور رکعتوں میں ترتیب قائم رکھنا (واجب ۵) اور تعدیلِ ارکان (واجب ۸)', titleEn: 'Maintain order of Sajdahs & raka‘at (Wajib #5) with composure (Wajib #8)', ref: { part: 3, ch: 'ch_075', page: 136 } },
            { id: 'sal_7_3', ruling: 'sunnah', titleUr: 'دوسری رکعت میں ثنا و تعوّذ کے بغیر تسمیہ سے شروع کرنا', titleEn: 'Start 2nd raka‘at with Tasmiyah (no Thana or Ta‘awwudh)', detailUr: 'پہلی رکعت کی طرح رکوع، قومہ اور دونوں سجدے ادا کریں۔', detailEn: 'Complete Qira’at, Ruku‘, Qawmah, and both Sajdahs as in Raka‘at 1.', ref: { part: 3, ch: 'ch_078', page: 140 } }
          ]
        },
        {
          id: 'sal_s8',
          tagUr: 'مرحلہ ۸',
          tagEn: 'Stage 8',
          titleUr: 'قعدۂ اولیٰ (۳ یا ۴ رکعت والی نماز میں ۲ رکعت کے بعد)',
          titleEn: 'Qa‘dah Ula (First Sitting After 2 Raka‘at in 3/4-Raka‘at Salah)',
          detailUr: 'دوسری رکعت کے بعد بیٹھ کر صرف تشہّد پڑھنا اور تکبیر کہتے ہوئے تیسری رکعت کے لیے کھڑے ہو جانا۔',
          detailEn: 'Sit after 2 raka‘at, recite Tashahhud only, and stand immediately for the 3rd raka‘at.',
          ref: { part: 3, ch: 'ch_075', page: 136 },
          children: [
            { id: 'sal_8_1', ruling: 'wajib', titleUr: 'قعدۂ اولیٰ — دو رکعت کے بعد تشہّد کی مقدار بیٹھنا (واجب ۹)', titleEn: 'Sit for the duration of Tashahhud after 2 raka‘at (Wajib #9)', detailUr: 'بھولے سے اٹھنے لگے تو بیٹھنے کے قریب ہو تو بیٹھ جائے؛ کھڑے ہونے کے قریب ہو تو کھڑا رہے اور آخر میں سجدۂ سہو کرے۔', detailEn: 'If forgotten and rising: sit back if closer to sitting; if closer to standing, continue and perform Sajdah Sahw at the end.', ref: { part: 3, ch: 'ch_075', page: 136 } },
            { id: 'sal_8_2', ruling: 'wajib', titleUr: 'قعدۂ اولیٰ میں تشہّد پڑھنا (واجب ۱۰) — درود نہ پڑھنا', titleEn: 'Recite Tashahhud (Wajib #10) — do NOT recite Durood here', detailUr: 'بھولے سے «اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ» تک درود پڑھ لینے یا اتنی دیر خاموش بیٹھنے سے سجدۂ سہو واجب ہو جاتا ہے۔', detailEn: 'Reciting Durood up to “Allahumma salli ‘ala Muhammad” or pausing that long forgetfully necessitates Sajdah Sahw.', ref: { part: 4, ch: 'ch_096', page: 192 } },
            { id: 'sal_8_3', ruling: 'sunnah', titleUr: 'مسنون بیٹھک (سنت ۱۷) اور «أَشْهَدُ أَنْ لَّاۤ إِلٰهَ» پر شہادت کی انگلی سے اشارہ (سنت ۱۸)', titleEn: 'Sunnah sitting posture (#17) & raising index finger at “La ilaha” / lowering at “Illallah” (#18)', detailUr: 'انگوٹھے اور بیچ کی انگلی سے حلقہ بنا کر چھنگلیا اور ساتھ والی انگلی بند رکھیں۔', detailEn: 'Form a ring with thumb and middle finger, close ring & little fingers, raise index finger at “La ilaha” and lower at “Illallah”.', ref: { part: 3, ch: 'ch_078', page: 141 } }
          ]
        },
        {
          id: 'sal_s9',
          tagUr: 'مرحلہ ۹',
          tagEn: 'Stage 9',
          titleUr: 'قعدۂ اخیرہ — تشہّد، درودِ ابراہیمی اور دعا',
          titleEn: 'Qa‘dah Akhirah (Final Sitting: Tashahhud, Durood & Du‘a)',
          detailUr: 'نماز کی آخری رکعت کے دوسرے سجدے کے بعد بیٹھنا۔ تمام نمازوں (فرض، واجب، سنت، نفل) میں قعدۂ اخیرہ فرض ہے۔',
          detailEn: 'Final sitting after the last Sajdah — Fard in EVERY prayer (Fard, Wajib, Sunnah, Nafl).',
          ar: 'اَلتَّحِيَّاتُ لِلّٰهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، اَلسَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ، اَلسَّلَامُ عَلَيْنَا وَعَلٰى عِبَادِ اللّٰهِ الصَّالِحِيْنَ؛ أَشْهَدُ أَنْ لَّاۤ إِلٰهَ إِلَّا اللّٰهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُوْلُهُ',
          ref: { part: 3, ch: 'ch_074', page: 135 },
          children: [
            { id: 'sal_9_1', ruling: 'fard', titleUr: 'قعدۂ اخیرہ — «عَبْدُهُ وَرَسُوْلُهُ» تک پڑھنے کی مقدار بیٹھنا (رکن ۵)', titleEn: 'Sit for the duration of reciting At-Tahiyyat up to “‘Abduhu wa Rasuluh” (Fard Pillar #5)', ref: { part: 3, ch: 'ch_074', page: 135 } },
            { id: 'sal_9_2', ruling: 'wajib', titleUr: 'قعدۂ اخیرہ میں تشہّد (التّحیات) پڑھنا (واجب ۱۰)', titleEn: 'Recite Tashahhud (At-Tahiyyat) (Wajib #10)', ref: { part: 3, ch: 'ch_075', page: 136 } },
            { id: 'sal_9_3', ruling: 'sunnah', titleUr: 'مسنون بیٹھک (۱۷) اور کلمے کی انگلی سے اشارہ (۱۸)', titleEn: 'Sunnah sitting posture (#17) & index finger gesture (#18)', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_9_4', ruling: 'sunnah', titleUr: 'تشہّد کے بعد درودِ ابراہیمی پڑھنا (سنت ۱۹)', titleEn: 'Recite Durood-e-Ibrahimi after Tashahhud (Sunnah #19)', ar: 'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَّعَلٰىۤ اٰلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلٰۤى إِبْرَاهِيْمَ وَعَلٰۤى اٰلِ إِبْرَاهِيْمَ، إِنَّكَ حَمِيْدٌ مَّجِيْدٌ. اَللّٰهُمَّ بَارِكْ عَلٰى مُحَمَّدٍ وَّعَلٰىۤ اٰلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلٰۤى إِبْرَاهِيْمَ وَعَلٰۤى اٰلِ إِبْرَاهِيْمَ، إِنَّكَ حَمِيْدٌ مَّجِيْدٌ.', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_9_5', ruling: 'sunnah', titleUr: 'درود شریف کے بعد مسنون دعا پڑھنا (سنت ۲۰)', titleEn: 'Recite a Masnoon Du‘a after Durood (Sunnah #20)', ar: 'اَللّٰهُمَّ إِنِّيْ ظَلَمْتُ نَفْسِيْ ظُلْمًا كَثِيْرًا، وَّلَا يَغْفِرُ الذُّنُوْبَ إِلَّاۤ أَنْتَ، فَاغْفِرْ لِيْ مَغْفِرَةً مِّنْ عِنْدِكَ وَارْحَمْنِيْ، إِنَّكَ أَنْتَ الْغَفُوْرُ الرَّحِيْمُ', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_9_6', ruling: 'mustahab', titleUr: 'قعدے میں نظر اپنی گود پر رکھنا (مستحب ۳)', titleEn: 'Keep gaze on one’s lap (Mustahab #3)', ref: { part: 3, ch: 'ch_077', page: 139 } }
          ]
        },
        {
          id: 'sal_s10',
          tagUr: 'مرحلہ ۱۰ • اختتام',
          tagEn: 'Stage 10 • Closing',
          titleUr: 'سلام پھیرنا اور نماز کے بعد کا وظیفہ',
          titleEn: 'Closing Salaam & Post-Salah Adhkar',
          detailUr: 'دائیں اور بائیں سلام پھیر کر نماز مکمل کرنا۔',
          detailEn: 'Concluding Salah with Salaam to the right and left.',
          ar: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ',
          ref: { part: 3, ch: 'ch_078', page: 141 },
          children: [
            { id: 'sal_10_1', ruling: 'wajib', titleUr: 'لفظِ «سَلَامٌ» کے ساتھ نماز سے علاحدہ ہونا (واجب ۱۲)', titleEn: 'Exit Salah with the word “Salam” (Wajib #12)', detailUr: 'زبان سے ادا کرنا مراد ہے، صرف گردن گھمانا کافی نہیں۔', detailEn: 'Must be pronounced verbally, not merely turning the neck.', ref: { part: 3, ch: 'ch_075', page: 136 } },
            { id: 'sal_10_2', ruling: 'sunnah', titleUr: 'پہلے دائیں طرف پھر بائیں طرف منہ موڑ کر سلام پھیرنا (سنت ۲۱)', titleEn: 'Turn and say Salaam first to the right, then to the left (Sunnah #21)', detailUr: 'دائیں سلام میں دائیں طرف کے فرشتوں و نمازیوں اور بائیں میں بائیں طرف کے فرشتوں و نمازیوں کی نیت کرے؛ جس طرف امام ہو اُس کی بھی نیت کرے۔', detailEn: 'Intend the angels and worshippers on each respective side (and the Imam on whichever side he is).', ref: { part: 3, ch: 'ch_076', page: 138 } },
            { id: 'sal_10_3', ruling: 'mustahab', titleUr: 'سلام کے وقت اپنے کندھوں پر نظر رکھنا (مستحب ۳)', titleEn: 'Direct gaze toward each shoulder during Salaam (Mustahab #3)', ref: { part: 3, ch: 'ch_077', page: 139 } },
            { id: 'sal_10_4', ruling: 'sunnah', titleUr: 'سلام کے بعد مسنون اذکار و دعا (استغفار ۳ بار، اللّٰھمّ أنت السلام…)', titleEn: 'Post-Salah Adhkar & Du‘a (3× Astaghfirullah, Allahumma Antas-Salam…)', detailUr: 'دعا میں ہاتھ کندھوں سے زیادہ اونچے نہ اٹھائیں اور فارغ ہو کر دونوں ہاتھ منہ پر پھیر لیں۔', detailEn: 'Raise hands no higher than shoulders for Du‘a and wipe both hands over the face upon finishing.', ar: 'اَللّٰهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', ref: { part: 3, ch: 'ch_078', page: 142 } }
          ]
        },
        {
          id: 'sal_s11',
          tagUr: 'پوری نماز میں',
          tagEn: 'Throughout Salah',
          titleUr: 'پوری نماز کے آداب، ۱۸ مفسدات اور ۲۹ مکروہات',
          titleEn: 'Throughout Salah: Etiquettes, 18 Mufsidat & 29 Makruhat',
          detailUr: 'نماز کی حفاظت کے لیے یہ مستحبات یاد رکھیں اور مفسدات و مکروہات سے بچیں:',
          detailEn: 'Keep these Mustahabbat throughout prayer and guard against nullifiers & disliked acts:',
          ref: { part: 4, ch: 'ch_089', page: 175 },
          children: [
            { id: 'sal_11_1', ruling: 'mustahab', titleUr: 'کھانسی روکنا (مستحب ۴) اور جمائی میں منہ بند رکھنا (مستحب ۵)', titleEn: 'Suppress coughing (#4) & keep mouth closed during yawning (#5)', detailUr: 'جمائی میں منہ کھل جائے تو قیام میں دائیں ہاتھ کی پشت اور باقی حالتوں میں بائیں ہاتھ کی پشت سے چھپائیں۔', detailEn: 'If a yawn opens, cover with back of right hand in Qiyam, and back of left hand in all other postures.', ref: { part: 3, ch: 'ch_077', page: 139 } },
            { id: 'sal_11_2', ruling: 'mufsid', titleUr: '۱۸ مفسداتِ نماز — جن سے نماز ٹوٹ جاتی ہے', titleEn: '18 Mufsidat — Acts That Break Salah', detailUr: '(۱) کلام کرنا (قصداً یا بھول کر)۔ (۲) کسی کو سلام کرنا۔ (۳) سلام کا جواب، چھینک پر «يَرْحَمُكَ اللّٰهُ» یا باہر والے کی دعا پر آمین کہنا۔ (۴) بری/اچھی/عجیب خبر پر «إِنَّا لِلّٰهِ» / «اَلْحَمْدُ لِلّٰهِ» / «سُبْحَانَ اللّٰهِ» کہنا۔ (۵) درد/رنج سے آہ، اوہ، اُف کرنا۔ (۶) غیرِ امام کو لقمہ دینا۔ (۷) قرآن دیکھ کر پڑھنا۔ (۸) قراءت میں سخت غلطی۔ (۹) عملِ کثیر۔ (۱۰) کھانا پینا۔ (۱۱) دو صفوں کے برابر چلنا۔ (۱۲) بلا عذر قبلے سے سینہ پھیرنا۔ (۱۳) ناپاک جگہ سجدہ۔ (۱۴) ایک رکن کی مقدار ستر کھلا رہنا۔ (۱۵) آدمیوں سے مانگی جانے والی چیز دعا میں مانگنا۔ (۱۶) درد سے حروف نکال کر رونا۔ (۱۷) بالغ کا آواز سے ہنسنا (قہقہہ)۔ (۱۸) امام سے آگے بڑھ جانا۔', detailEn: '(1) Speaking (even forgetfully). (2) Greeting with Salam. (3) Replying to Salam / Yarhamukallah / outsider’s Ameen. (4) Reacting to news with Inna lillah / Alhamdulillah / Subhanallah. (5) Saying Ah/Oh/Uf from pain. (6) Prompting anyone other than own Imam. (7) Reading from a Mushaf. (8) Major Qur’an error. (9) Excessive action (‘Amal-e-Kathir). (10) Eating/drinking. (11) Walking 2 rows. (12) Turning chest from Qiblah. (13) Sajdah on impure spot. (14) Awrah exposed for 1 rukn. (15) Worldly human-like Du‘a. (16) Audible weeping with letters from pain. (17) Adult audible laughter (Qahqahah). (18) Stepping ahead of Imam.', ref: { part: 4, ch: 'ch_089', page: 175 } },
            { id: 'sal_11_3', ruling: 'makruh', titleUr: 'مکروہاتِ لباس و ہیئت (۲۹ میں سے اہم گروپ ۱)', titleEn: 'Makruhat of Dress & Posture (Group 1 of 29)', detailUr: 'سَدل (کپڑا لٹکانا)، کپڑے سمیٹنا، کپڑوں/بدن سے کھیلنا، معمولی کپڑے، سُستی سے ننگے سر پڑھنا، بالوں کا چُٹّا باندھنا، چادر میں ہاتھ لپیٹنا، جاندار تصویر والا کپڑا، کتے کی طرح بیٹھنا (اقعاء)، مرد کا سجدے میں کلائیاں بچھانا، بلا عذر آلتی پالتی، کمر پر ہاتھ رکھنا، انگلیاں چٹخانا/ملانا، انگڑائی لینا، عمامے کے پیچ پر سجدہ۔', detailEn: 'Sadl (draping loosely), gathering clothes, fidgeting, shabby clothes, praying bareheaded out of laziness, hair bun, hands trapped in shawl, animate-image clothes, dog-like sitting (Iq‘a), men laying forearms flat in Sajdah, cross-legged without excuse, hands on hips, cracking/interlacing fingers, stretching, prostrating on turban fold.', ref: { part: 4, ch: 'ch_090', page: 177 } },
            { id: 'sal_11_4', ruling: 'makruh', titleUr: 'مکروہاتِ توجہ، صف اور ماحول (گروپ ۲)', titleEn: 'Makruhat of Focus, Rows & Environment (Group 2 of 29)', detailUr: 'منہ میں سِکّہ وغیرہ رکھنا، قضائے حاجت کی حاجت میں پڑھنا، کنکریاں ہٹانا (سوائے ایک بار مجبوری میں)، ادھر ادھر دیکھنا، سامنے بیٹھے آدمی کی طرف رخ، اشارے سے سلام کا جواب، قصداً جمائی، بلا ضرورت آنکھیں بند کرنا (دل لگانے کے لیے مکروہ نہیں)، امام کا پورے طور پر محراب میں یا اکیلے اونچی جگہ کھڑا ہونا، خالی صف کے پیچھے اکیلا کھڑا ہونا، سامنے/اوپر/بائیں/دائیں تصویر ہونا، انگلیوں پر آیتیں/تسبیح گننا، سنت کے خلاف عمل۔', detailEn: 'Object in mouth, praying with toilet urge, clearing pebbles (>1×), looking around, facing a seated person, gesturing Salam reply, deliberate yawning, closing eyes unnecessarily (allowed for focus), Imam fully inside Mihrab or alone on elevated spot, standing alone behind row with space, animate pictures nearby, counting verses/tasbih on fingers, acting contrary to Sunnah.', ref: { part: 4, ch: 'ch_090', page: 177 } }
          ]
        }
      ]
    },

    // =======================================================================
    // 3. WUDU, GHUSL, MASAH & TAYAMMUM — POINT-BY-POINT (EXPLICITLY REQUESTED)
    // =======================================================================
    {
      id: 'wudu_ghusl_tayammum',
      icon: 'water_drop',
      accent: 'p1',
      defaultView: 'list',
      supportedViews: ['list'],
      hasRulingFilter: true,
      parts: [1, 2, 3],
      chapters: ['ch_018', 'ch_035', 'ch_036', 'ch_037', 'ch_038', 'ch_050', 'ch_051', 'ch_052', 'ch_053', 'ch_054', 'ch_055', 'ch_056', 'ch_061'],
      badgeUr: 'نکات وار یادداشت',
      badgeEn: 'Point-wise Lists',
      titleUr: 'وضو، غسل، مسح اور تیمم — نکات وار',
      titleEn: 'Wudu, Ghusl, Masah & Tayammum — Point-wise',
      subUr: 'وضو کے ۴ فرائض، ۱۳ سنتیں (نکات وار)، ۵ مستحبات، ۱۲ آداب، ۴ مکروہات، ۸ نواقض + غسل، موزے، جبیرہ اور تیمم',
      subEn: '4 Fara’id, 13 Sunnats of Wudu point-wise, 5 Mustahabbat, 12 Adab, 4 Makruhat, 8 Nawaqid + Ghusl, Masah & Tayammum',
      sourceUr: 'تعلیم الاسلام حصّہ ۱ تا ۳ (ابواب ۱۸، ۳۵–۳۸، ۵۰–۵۶، ۶۱)',
      sourceEn: 'Taleem-ul-Islam Parts 1–3 (Ch. 18, 35–38, 50–56, 61)',
      nodes: [
        {
          id: 'wgt_wudu_fard',
          tagUr: 'وضو • ۴ فرض',
          tagEn: 'Wudu • 4 Fara’id',
          titleUr: 'وضو کے ۴ فرائض (ایک بال برابر بھی خشک نہ رہے)',
          titleEn: '4 Fara’id (Obligatory Acts) of Wudu',
          detailUr: 'دھونے کی کم از کم حد یہ ہے کہ عضو پر پانی بہہ کر ۱–۲ قطرے ٹپک جائیں۔ ایک بار دھونا فرض، ۳ بار سنت، اور ۳ سے زیادہ مکروہ ہے۔',
          detailEn: 'Minimum washing: water flows over the limb and 1–2 drops drip off. Once is Fard, 3× is Sunnah, >3× is Makruh. Even a hair’s breadth left dry invalidates Wudu.',
          ref: { part: 2, ch: 'ch_035', page: 58 },
          children: [
            { id: 'wf_1', ruling: 'fard', titleUr: '۱۔ پورا منہ دھونا', titleEn: '1. Wash the Entire Face', detailUr: 'پیشانی کے بالوں سے ٹھوڑی کے نیچے تک اور ایک کان کی لو سے دوسرے کان کی لو تک۔ (آنکھ، ناک اور منہ کے اندر دھونا فرض نہیں)', detailEn: 'From hairline of forehead to below chin, earlobe to earlobe. (Inside of eyes, nose & mouth are not Fard in Wudu.)', ref: { part: 3, ch: 'ch_051', page: 94 } },
            { id: 'wf_2', ruling: 'fard', titleUr: '۲۔ دونوں ہاتھ کہنیوں سمیت دھونا', titleEn: '2. Wash Both Arms Including Elbows', detailUr: 'اگر چھٹی انگلی یا زائد گوشت ہو تو اُس کا دھونا بھی فرض ہے۔', detailEn: 'Any extra finger or growth within the area must also be washed.', ref: { part: 3, ch: 'ch_051', page: 94 } },
            { id: 'wf_3', ruling: 'fard', titleUr: '۳۔ چوتھائی سر کا مسح کرنا', titleEn: '3. Wipe (Masah) One-Fourth of the Head', detailUr: 'تر ہاتھ پھیرنا؛ ایک بار استعمال شدہ تری سے دوبارہ یا دوسرے دھوئے عضو سے تری لے کر مسح جائز نہیں۔', detailEn: 'Pass wet hand over 1/4 of head. Fresh water is better; cannot reuse moisture already used for wiping.', ref: { part: 3, ch: 'ch_051', page: 95 } },
            { id: 'wf_4', ruling: 'fard', titleUr: '۴۔ دونوں پاؤں ٹخنوں سمیت دھونا', titleEn: '4. Wash Both Feet Including Ankles', ref: { part: 2, ch: 'ch_035', page: 58 } }
          ]
        },
        {
          id: 'wgt_wudu_sunnah',
          tagUr: 'وضو • ۱۳ سنتیں',
          tagEn: 'Wudu • 13 Sunnats',
          titleUr: 'وضو کی ۱۳ سنتیں (نکات وار حفظ کے لیے)',
          titleEn: '13 Sunnats of Wudu (Point-by-Point for Memorization)',
          detailUr: 'سنت چھوٹنے سے وضو ہو جاتا ہے مگر ناقص ہوتا ہے۔',
          detailEn: 'Omitting a Sunnah leaves Wudu valid but deficient.',
          ar: 'بِسْمِ اللّٰهِ الْعَلِيِّ الْعَظِيْمِ وَالْحَمْدُ لِلّٰهِ عَلٰى دِيْنِ الْإِسْلَامِ',
          ref: { part: 2, ch: 'ch_035', page: 58 },
          children: [
            { id: 'ws_1', ruling: 'sunnah', titleUr: '۱۔ نیت کرنا', titleEn: '1. Making Intention (Niyyah)', detailUr: 'پاکی حاصل کرنے اور نماز جائز ہونے کا دل سے ارادہ کرنا (زبان سے کہنا ضروری نہیں)۔', detailEn: 'Heartfelt intention to attain purity for worship (verbal utterance not required).', ref: { part: 3, ch: 'ch_052', page: 96 } },
            { id: 'ws_2', ruling: 'sunnah', titleUr: '۲۔ بسم اللہ پڑھنا', titleEn: '2. Reciting Bismillah', detailUr: '«بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ» یا «بِسْمِ اللّٰهِ الْعَلِيِّ الْعَظِيْمِ وَالْحَمْدُ لِلّٰهِ عَلٰى دِيْنِ الْإِسْلَامِ» یا «بِسْمِ اللّٰهِ وَالْحَمْدُ لِلّٰهِ» تینوں جائز ہیں۔', detailEn: 'Any of the 3 formulas (Bismillahir-Rahmanir-Rahim, Bismillahil-‘Aliyyil-‘Azim…, or Bismillahi wal-hamdulillah).', ar: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', ref: { part: 3, ch: 'ch_052', page: 96 } },
            { id: 'ws_3', ruling: 'sunnah', titleUr: '۳۔ پہلے ۳ بار دونوں ہاتھ گٹوں تک دھونا', titleEn: '3. Wash Both Hands to Wrists (3×)', ref: { part: 2, ch: 'ch_035', page: 58 } },
            { id: 'ws_4', ruling: 'sunnah', titleUr: '۴۔ مسواک کرنا (سنتِ مؤکدہ)', titleEn: '4. Using Miswak (Sunnah Mu’akkadah)', detailUr: 'کڑوے درخت (پیلو یا نیم) کی، ایک بالشت سے زیادہ نہ ہو؛ دھو کر استعمال اور دھو کر رکھنا؛ پہلے دائیں پھر بائیں دانتوں میں ۳ بار نئے پانی سے۔', detailEn: 'Bitter twig (Peelu/Neem) ≤ 1 handspan; wash before & after; brush right then left side 3× with fresh water.', ref: { part: 3, ch: 'ch_052', page: 97 } },
            { id: 'ws_5', ruling: 'sunnah', titleUr: '۵۔ تین بار کُلّی کرنا (سنتِ مؤکدہ)', titleEn: '5. Rinse the Mouth 3× (Sunnah Mu’akkadah)', detailUr: 'دائیں ہاتھ سے؛ روزہ نہ ہو تو غرغرہ کرنا سنت ہے۔', detailEn: 'With right hand; gargling is Sunnah when NOT fasting.', ref: { part: 3, ch: 'ch_052', page: 97 } },
            { id: 'ws_6', ruling: 'sunnah', titleUr: '۶۔ تین بار ناک میں پانی ڈالنا (سنتِ مؤکدہ)', titleEn: '6. Rinse the Nostrils 3× (Sunnah Mu’akkadah)', detailUr: 'دائیں ہاتھ سے سانس کے ذریعے نرم ہڈی تک (روزہ دار سانس سے نہ کھینچے)، اور بائیں ہاتھ کی چھوٹی انگلی سے صاف کرے۔', detailEn: 'Right hand inhaling gently (do not inhale while fasting); clean with left little finger.', ref: { part: 3, ch: 'ch_052', page: 97 } },
            { id: 'ws_7', ruling: 'sunnah', titleUr: '۷۔ داڑھی کا خِلال کرنا', titleEn: '7. Combing Through the Beard (Khilal)', detailUr: 'داڑھی کے نیچے اور اندر کے بالوں کا خلال سنت ہے (چہرے کی کھال سے متصل بال دھونا فرض ہے)۔', detailEn: 'Passing wet fingers beneath and inside the beard.', ref: { part: 3, ch: 'ch_052', page: 97 } },
            { id: 'ws_8', ruling: 'sunnah', titleUr: '۸۔ ہاتھ پاؤں کی انگلیوں کا خِلال کرنا', titleEn: '8. Interlacing Fingers & Toes (Khilal)', detailUr: 'ہاتھوں کی انگلیاں ایک دوسرے میں ڈال کر ہلانا؛ پاؤں کی انگلیوں کا خلال بائیں ہاتھ کی چھنگلیا سے دائیں پاؤں کی چھنگلیا سے شروع کر کے بائیں پاؤں کی چھنگلیا پر ختم کرنا۔', detailEn: 'Interlace fingers; for toes use left little finger from right little toe across to left little toe.', ref: { part: 3, ch: 'ch_052', page: 98 } },
            { id: 'ws_9', ruling: 'sunnah', titleUr: '۹۔ ہر عضو کو ۳ بار دھونا', titleEn: '9. Wash Each Limb 3 Times', ref: { part: 2, ch: 'ch_035', page: 58 } },
            { id: 'ws_10', ruling: 'sunnah', titleUr: '۱۰۔ ایک بار تمام سر کا مسح کرنا', titleEn: '10. Wipe the Entire Head Once', detailUr: 'دونوں تر ہاتھ پیشانی سے گُدّی (پچھلے حصے) تک لے جا کر واپس لوٹا لانا۔', detailEn: 'Wet palms from hairline back to nape (guddi) and back forward once.', ref: { part: 3, ch: 'ch_052', page: 98 } },
            { id: 'ws_11', ruling: 'sunnah', titleUr: '۱۱۔ دونوں کانوں کا مسح کرنا', titleEn: '11. Wipe Both Ears (Same Water as Head)', detailUr: 'اندر کانوں کا شہادت کی انگلی سے اور باہر کا انگوٹھے سے (نیا پانی ضروری نہیں)۔', detailEn: 'Index fingers inside ears, thumbs behind ears — no fresh water needed.', ref: { part: 3, ch: 'ch_052', page: 98 } },
            { id: 'ws_12', ruling: 'sunnah', titleUr: '۱۲۔ ترتیب سے وضو کرنا (ترتیب)', titleEn: '12. Proper Sequence (Tartib)', ref: { part: 2, ch: 'ch_035', page: 58 } },
            { id: 'ws_13', ruling: 'sunnah', titleUr: '۱۳۔ پے در پے وضو کرنا (موالات)', titleEn: '13. Continuity Without Delay (Muwalat)', detailUr: 'ایک عضو خشک نہ ہونے پائے کہ دوسرا دھو لے۔', detailEn: 'Wash the next limb before the previous limb dries.', ref: { part: 2, ch: 'ch_035', page: 58 } }
          ]
        },
        {
          id: 'wgt_wudu_mustahab',
          tagUr: 'وضو • مستحب و مکروہ',
          tagEn: 'Wudu • Mustahab & Makruh',
          titleUr: 'وضو کے ۵ مستحبات، ۱۲ آداب اور ۴ مکروہات',
          titleEn: '5 Mustahabbat, 12 Adab & 4 Makruhat of Wudu',
          ar: 'اَللّٰهُمَّ اجْعَلْنِيْ مِنَ التَّوَّابِيْنَ وَاجْعَلْنِيْ مِنَ الْمُتَطَهِّرِيْنَ',
          ref: { part: 2, ch: 'ch_035', page: 58 },
          children: [
            { id: 'wm_1', ruling: 'mustahab', titleUr: '۵ مستحباتِ وضو', titleEn: '5 Mustahabbat of Wudu', detailUr: '(۱) دائیں طرف سے شروع کرنا (بعض علما کے نزدیک سنت اور یہی قوی ہے)۔ (۲) انگلیوں کی پشت سے گردن کا مسح (گلے کا مسح بدعت ہے!)۔ (۳) وضو خود کرنا، مدد نہ لینا۔ (۴) قبلہ رخ بیٹھنا۔ (۵) پاک اور اونچی جگہ بیٹھنا۔', detailEn: '(1) Starting from the right (stronger view: Sunnah). (2) Wiping back of neck with backs of fingers (throat is Bid‘ah!). (3) Doing it oneself. (4) Facing Qiblah. (5) Pure elevated seat.', ref: { part: 2, ch: 'ch_035', page: 58 } },
            { id: 'wm_2', ruling: 'mustahab', titleUr: '۱۲ آدابِ وضو (حصّہ سوم سے)', titleEn: '12 Additional Adab (Etiquettes) of Wudu', detailUr: '(۱) تر چھنگلیا کان کے سوراخ میں ڈالنا۔ (۲) نماز کے وقت سے پہلے وضو۔ (۳) اعضا ملنا۔ (۴) انگوٹھی/چھلّا ہلانا۔ (۵) دنیاوی بات نہ کرنا۔ (۶) منہ پر زور سے پانی نہ مارنا۔ (۷) پانی ضائع نہ کرنا۔ (۸) ہر عضو پر بسم اللہ۔ (۹) بعد میں درود شریف۔ (۱۰) کلمۂ شہادت اور «اَللّٰهُمَّ اجْعَلْنِيْ…» دعا۔ (۱۱) بچا ہوا پانی کھڑے ہو کر پینا۔ (۱۲) دو رکعت تحیۃ الوضو۔', detailEn: '(1) Wet pinky in ear canals. (2) Wudu before prayer time. (3) Rubbing limbs. (4) Moving ring. (5) No worldly talk. (6) No forceful splashing on face. (7) Avoid wasting water. (8) Bismillah on each limb. (9) Durood after Wudu. (10) Kalimah Shahadah & Wudu Du‘a. (11) Drinking leftover water standing. (12) 2 raka‘at Tahiyyat-ul-Wudu.', ref: { part: 3, ch: 'ch_053', page: 99 } },
            { id: 'wm_3', ruling: 'makruh', titleUr: '۴ مکروہاتِ وضو', titleEn: '4 Makruhat (Disliked Acts) in Wudu', detailUr: '(۱) ناپاک جگہ پر وضو۔ (۲) سیدھے ہاتھ سے ناک صاف کرنا۔ (۳) دنیا کی باتیں کرنا۔ (۴) سنت کے خلاف وضو کرنا۔', detailEn: '(1) Performing Wudu in an impure place. (2) Cleaning nose with right hand. (3) Worldly talk. (4) Performing Wudu contrary to Sunnah.', ref: { part: 2, ch: 'ch_035', page: 59 } }
          ]
        },
        {
          id: 'wgt_wudu_nawaqid',
          tagUr: '۸ نواقضِ وضو',
          tagEn: '8 Nullifiers',
          titleUr: 'وضو توڑنے والی ۸ چیزیں (نواقضِ وضو) اور مستثنیات',
          titleEn: '8 Nullifiers (Nawaqid) of Wudu & Key Exceptions',
          ref: { part: 2, ch: 'ch_035', page: 59 },
          children: [
            { id: 'wn_1', ruling: 'mufsid', titleUr: '۱–۲۔ پاخانہ، پیشاب یا کسی چیز کا نکلنا؛ پیچھے سے ہوا (ریح) نکلنا', titleEn: '1–2. Stool, urine, any exit discharge; passing wind', ref: { part: 2, ch: 'ch_035', page: 59 } },
            { id: 'wn_2', ruling: 'mufsid', titleUr: '۳۔ خون یا پیپ کا نکل کر بہہ جانا', titleEn: '3. Blood or pus emerging & flowing', detailUr: 'جونک بھر کر خون پیے تو وضو ٹوٹے گا۔ مچھر/پِسّو کاٹنے، آنکھ کے اندر خون بہنے، یا نہ بہنے والے دھبّے سے وضو نہیں ٹوٹتا۔', detailEn: 'Leech sucking blood breaks Wudu. Mosquito/flea bite, internal eye blood, or non-flowing wound stain do NOT break Wudu.', ref: { part: 3, ch: 'ch_054', page: 99 } },
            { id: 'wn_3', ruling: 'mufsid', titleUr: '۴۔ منہ بھر کے قے (پِت، خون، کھانا یا پانی)', titleEn: '4. Mouthful of Vomit (bile, blood, food, or water)', detailUr: 'خالص بلغم سے وضو نہیں ٹوٹتا؛ ایک ہی متلی کی تھوڑی تھوڑی قے مل کر منہ بھر ہو جائے تو ٹوٹے گا۔', detailEn: 'Pure phlegm does NOT break Wudu. Repeated small vomits from one bout of nausea combine.', ref: { part: 3, ch: 'ch_054', page: 100 } },
            { id: 'wn_4', ruling: 'mufsid', titleUr: '۵۔ لیٹ کر یا سہارا لگا کر سو جانا', titleEn: '5. Sleeping Lying Down or Leaning on Support', detailUr: 'کھڑے، بے سہارا بیٹھ کر، یا نماز کی کسی ہیئت (سجدہ/قعدہ) میں سونے سے وضو نہیں ٹوٹتا۔ انبیاء علیہم السلام کا وضو نیند سے نہیں ٹوٹتا۔', detailEn: 'Does NOT break when sleeping standing, sitting unsupported, or in Salah postures. Prophets’ Wudu never broke from sleep.', ref: { part: 3, ch: 'ch_054', page: 101 } },
            { id: 'wn_5', ruling: 'mufsid', titleUr: '۶–۷۔ بے ہوش ہو جانا یا مجنون (دیوانہ) ہو جانا', titleEn: '6–7. Fainting (unconsciousness) or Insanity', ref: { part: 2, ch: 'ch_035', page: 59 } },
            { id: 'wn_6', ruling: 'mufsid', titleUr: '۸۔ نماز میں قہقہہ مار کر ہنسنا', titleEn: '8. Laughing Aloud (Qahqahah) in Salah', detailUr: '۳ شرطیں: (۱) بالغ ہو، (۲) جاگتے میں ہو، (۳) رکوع سجدے والی نماز ہو (جنازہ میں نہیں ٹوٹتا)۔ نوٹ: ستر پر نظر پڑنے سے وضو نہیں ٹوٹتا۔', detailEn: '3 conditions: (1) Adult, (2) Awake, (3) Salah with Ruku‘/Sajdah (NOT Janazah). Note: Looking at Awrah does NOT break Wudu.', ref: { part: 3, ch: 'ch_054', page: 101 } }
          ]
        },
        {
          id: 'wgt_ghusl',
          tagUr: 'غسل',
          tagEn: 'Ghusl',
          titleUr: 'غسل کے ۳ فرائض، ۵ سنتیں، ۳ اقسام اور ۴ مکروہات',
          titleEn: 'Ghusl: 3 Fara’id, 5 Sunnats, 3 Types & 4 Makruhat',
          ref: { part: 2, ch: 'ch_036', page: 60 },
          children: [
            { id: 'wg_1', ruling: 'fard', titleUr: 'غسل کے ۳ فرائض', titleEn: '3 Fara’id of Ghusl', detailUr: '(۱) اچھی طرح کُلّی کرنا۔ (۲) ناک میں نرم ہڈی تک پانی چڑھانا۔ (۳) تمام ظاہر بدن پر سر سے پاؤں تک پانی بہانا۔ (غسل کے اندر وضو بھی ہو جاتا ہے)', detailEn: '(1) Thoroughly rinsing mouth. (2) Water up to soft bone of nose. (3) Flowing water over entire outer body. (Wudu is included inside Ghusl.)', ref: { part: 2, ch: 'ch_036', page: 60 } },
            { id: 'wg_2', ruling: 'sunnah', titleUr: 'غسل کی ۵ سنتیں', titleEn: '5 Sunnats of Ghusl', detailUr: '(۱) دونوں ہاتھ گٹوں تک دھونا۔ (۲) استنجاء اور بدن کی نجاست دھونا۔ (۳) ناپاکی دور کرنے کی نیت۔ (۴) پہلے وضو کرنا۔ (۵) تمام بدن پر ۳ بار پانی بہانا۔', detailEn: '(1) Wash hands to wrists. (2) Istinja & wash body filth. (3) Intention. (4) Wudu first. (5) Pour water over whole body 3×.', ref: { part: 2, ch: 'ch_036', page: 60 } },
            { id: 'wg_3', ruling: 'note', titleUr: 'غسل کی ۳ اقسام: فرض (۶) • سنت (۴) • مستحب (۷+)', titleEn: '3 Types of Ghusl: Fard (6) • Sunnah (4) • Mustahab (7+)', detailUr: '• ۴ سنت غسل: جمعہ، دونوں عیدین، حج کا احرام، وقوفِ عرفات۔\n• ۷ مستحب غسل: شبِ براءت (۱۵ شعبان)، شبِ عرفہ، سورج/چاند گرہن، استسقاء، مکہ/مدینہ میں داخلہ، میّت کو غسل دینے والا، اسلام لانے کے بعد۔', detailEn: '• 4 Sunnah Ghusls: Jumu‘ah, both Eids, Hajj Ihram, Wuquf at ‘Arafat.\n• 7 Mustahab Ghusls: 15th Sha‘ban night, Night of ‘Arafah, Eclipse prayers, Istisqa’, entering Makkah/Madinah, after bathing deceased, after accepting Islam.', ref: { part: 3, ch: 'ch_055', page: 102 } },
            { id: 'wg_4', ruling: 'makruh', titleUr: 'غسل کے ۴ مکروہات', titleEn: '4 Makruhat of Ghusl', detailUr: '(۱) پانی زیادہ بہانا۔ (۲) ستر کھلا ہونے میں کلام کرنا۔ (۳) ننگے بدن قبلہ رخ ہونا۔ (۴) سنت کے خلاف غسل۔', detailEn: '(1) Wasting water. (2) Talking while uncovered. (3) Facing Qiblah uncovered. (4) Contrary to Sunnah.', ref: { part: 3, ch: 'ch_055', page: 104 } }
          ]
        },
        {
          id: 'wgt_masah_tayammum',
          tagUr: 'مسح اور تیمم',
          tagEn: 'Masah & Tayammum',
          titleUr: 'موزوں و جبیرہ پر مسح اور تیمم کا مکمل خلاصہ',
          titleEn: 'Masah on Khuffayn / Jabirah & Complete Tayammum Map',
          ref: { part: 2, ch: 'ch_037', page: 60 },
          children: [
            { id: 'wmt_1', ruling: 'note', titleUr: 'موزوں پر مسح: ۳ جائز اقسام، مدت اور طریقہ', titleEn: 'Masah on Socks: 3 Valid Types, Duration & Method', detailUr: '• جائز موزے: (۱) چمڑے کے ٹخنوں تک، (۲) چمڑے کے تلے والے، (۳) اتنے موٹے اونی/سوتی کہ ۳–۴ میل چلنے سے نہ پھٹیں۔\n• مدت (وضو ٹوٹنے کے وقت سے): مقیم ۱ دن ۱ رات (۲۴ گھنٹے)، مسافر ۳ دن ۳ رات (۷۲ گھنٹے)۔\n• طریقہ: وضو میں صرف اوپر کی طرف ۳ پوری تر انگلیاں پنجے سے اوپر کھینچیں (غسل میں جائز نہیں)۔\n• ٹوٹنا: نواقضِ وضو، مدت گزرنا، اتار دینا، یا ایک موزے کا ۳ چھوٹی انگلیوں کے برابر پھٹ جانا۔', detailEn: '• Valid: (1) Leather covering ankles, (2) Leather-soled, (3) Thick wool/cotton walkable 3–4 miles.\n• Duration (from Wudu break): Resident 24h, Traveler 72h.\n• Method: 3 full wet fingers upward on top only (Wudu only, not Ghusl).\n• Nullifiers: Wudu breakers, expiry, removal, or tear ≥ 3 small toes on one sock.', ref: { part: 3, ch: 'ch_056', page: 104 } },
            { id: 'wmt_2', ruling: 'note', titleUr: 'جبیرہ (پٹی/پھایہ) پر مسح کا درجہ وار اصول', titleEn: 'Jabirah (Bandage/Splint) 3-Level Rule', detailUr: '(۱) زخم دھونا نقصان نہ دے ← دھونا ضروری۔ (۲) دھونا نقصان دے مگر مسح نہیں ← زخم پر مسح واجب۔ (۳) زخم پر مسح بھی نقصان دے یا پٹی کھولنا تکلیف دہ ہو ← ساری پٹی پر مسح جائز۔', detailEn: '(1) Washing safe → must wash. (2) Washing harmful, wiping safe → wipe wound directly. (3) Even direct wiping or unwrapping harmful → wipe entire bandage.', ref: { part: 2, ch: 'ch_038', page: 62 } },
            { id: 'wmt_3', ruling: 'fard', titleUr: 'تیمم کے ۳ فرائض اور جواز کے عذر', titleEn: 'Tayammum: Valid Excuses & 3 Fara’id', detailUr: '• کب جائز: پانی ۱ میل (۱٫۶۰۹ کلومیٹر) دور ہو، دشمن/درندے/پیاس/رَسّی نہ ہونے کا عذر، یا قابل حکیم/تجربے سے مرض کا خوف (وضو و غسل دونوں کے لیے جائز)۔\n• ۳ فرائض: (۱) نیت، (۲) پہلی ضرب سے پورا منہ مسح، (۳) دوسری ضرب سے کہنیوں سمیت دونوں بازو۔', detailEn: '• When valid: Water ≥ 1 mile away, enemy/beast/thirst/no rope, or strong fear of illness via experience or qualified physician (valid for both Wudu & Ghusl).\n• 3 Fara’id: (1) Niyyah, (2) 1st strike → entire face, (3) 2nd strike → both arms incl. elbows.', ref: { part: 3, ch: 'ch_061', page: 112 } },
            { id: 'wmt_4', ruling: 'note', titleUr: 'تیمم کی جائز و ناجائز چیزیں اور نواقض', titleEn: 'Tayammum: Valid vs. Invalid Surfaces & Nullifiers', detailUr: '• جائز (جنسِ زمین): پاک مٹی، ریت، پتھر، چونا، بے روغن کچا/پکا برتن، اینٹ، دیوار، گیرو، ملتانی، پاک غبار۔\n• ناجائز: جو آگ میں پگھلے یا راکھ ہو (لکڑی، لوہا، دھات، شیشہ، غلہ، کپڑا، راکھ — البتہ اڑنے والا غبار ہو تو جائز)۔\n• نواقض: نواقضِ وضو (غسل کا تیمم صرف حدثِ اکبر سے)، پانی پر قدرت، یا عذر ختم ہونا۔', detailEn: '• Valid: Pure earth, sand, stone, lime, unglazed clay, bricks, mud/stone wall, dust.\n• Invalid: Anything that melts or burns to ash (wood, metals, glass, grain, cloth, ash — unless visible dust settles on it).\n• Nullifiers: Wudu breakers (Ghusl-Tayammum only by Hadath Akbar), gaining water access, or excuse ending.', ref: { part: 3, ch: 'ch_061', page: 114 } }
          ]
        }
      ]
    },

    // =======================================================================
    // 4. SPECIAL PRAYERS, JAMA'AH, MASBUQ & SAJDAH SAHW
    // =======================================================================
    {
      id: 'special_salah_tree',
      icon: 'mosque',
      accent: 'p4',
      defaultView: 'tree',
      supportedViews: ['tree', 'list'],
      hasRulingFilter: false,
      parts: [4],
      chapters: ['ch_088', 'ch_091', 'ch_092', 'ch_093', 'ch_094', 'ch_095', 'ch_096', 'ch_097', 'ch_098', 'ch_099', 'ch_100', 'ch_101', 'ch_102'],
      badgeUr: 'مخصوص نمازیں',
      badgeEn: 'Special Prayers',
      titleUr: 'جماعت، مسبوق، سجدۂ سہو اور مخصوص نمازیں',
      titleEn: 'Jama‘ah, Masbuq, Sajdah Sahw & Special Prayers',
      subUr: 'مدرک/مسبوق/لاحق، سجدۂ سہو و تلاوت، مسافر و بیمار، وتر، جمعہ، عیدین، جنازہ اور مکروہ اوقات',
      subEn: 'Mudrik/Masbuq/Lahiq, Sajdah Sahw & Tilawat, Traveler & Sick, Witr, Jumu‘ah, Eidain, Janazah & Makruh times',
      sourceUr: 'تعلیم الاسلام حصّہ ۴ (ابواب ۸۸، ۹۱–۱۰۲)',
      sourceEn: 'Taleem-ul-Islam Part 4 (Ch. 88, 91–102)',
      nodes: [
        {
          id: 'sp_muqtadi',
          tagUr: 'جماعت و مقتدی',
          tagEn: 'Congregation',
          titleUr: 'مقتدی کی ۳ قسمیں: مُدرِک، مَسبوق اور لاحِق',
          titleEn: '3 Types of Followers: Mudrik, Masbuq & Lahiq',
          ref: { part: 4, ch: 'ch_095', page: 186 },
          children: [
            { id: 'sp_m1', titleUr: 'مُدرِک: پہلی رکعت سے آخر تک امام کے ساتھ شریک', titleEn: 'Mudrik: Joins from Raka‘at 1 to the end with the Imam', ref: { part: 4, ch: 'ch_095', page: 186 } },
            { id: 'sp_m2', titleUr: 'مَسبوق: شروع کی ۱ یا زیادہ رکعتیں چھوٹ گئیں', titleEn: 'Masbuq: Missed 1+ raka‘at from the start', detailUr: 'امام کے سلام پر سلام نہ پھیرے بلکہ کھڑا ہو کر چھوٹی رکعتیں شروع سے پوری کرے:\n• ۱ رکعت چھوٹی: ثنا + تعوّذ + تسمیہ + فاتحہ + سورت ← قعدہ ← سلام۔\n• ۲ رکعتیں (فجر/ظہر/عصر/عشاء): دونوں میں فاتحہ + سورت ← قعدہ ← سلام۔\n• ۳ رکعتیں (ظہر/عصر/عشاء): پہلی رکعت (فاتحہ+سورت) ← قعدۂ اولیٰ ← دوسری (فاتحہ+سورت) ← تیسری (صرف فاتحہ) ← قعدۂ اخیرہ ← سلام۔\n• مغرب کی ۲ چھوٹی (۱ ملی): پہلی رکعت (فاتحہ+سورت) ← قعدہ ← دوسری (فاتحہ+سورت) ← قعدہ ← سلام۔', detailEn: 'Do not say Salaam with Imam; stand and complete missed raka‘at:\n• 1 missed: Thana + Ta‘awwudh + Tasmiyah + Fatihah + Surah → Qa‘dah → Salaam.\n• 2 missed (Fajr/4-raka‘at): Both w/ Fatihah + Surah → Qa‘dah → Salaam.\n• 3 missed (4-raka‘at): R1 (Fatihah+Surah) → Qa‘dah Ula → R2 (Fatihah+Surah) → R3 (Fatihah only) → Qa‘dah Akhirah → Salaam.\n• 2 missed in Maghrib (caught 1): R1 (Fatihah+Surah) → Qa‘dah → R2 (Fatihah+Surah) → Qa‘dah → Salaam.', ref: { part: 4, ch: 'ch_095', page: 187 } },
            { id: 'sp_m3', titleUr: 'لاحِق: شریک ہونے کے بعد کسی عذر (جیسے نیند) سے رکعت رہ گئی', titleEn: 'Lahiq: Missed raka‘at AFTER joining (e.g., fell asleep)', detailUr: 'جاگتے ہی پہلے چھوٹی رکعتیں مقتدی کی طرح (بغیر قراءت) پوری کرے، پھر امام سے مل جائے۔ اُس کے سہو پر سجدۂ سہو نہیں۔', detailEn: 'Upon waking, complete missed raka‘at silently without Qira’at (like a follower), then rejoin Imam. No Sajdah Sahw for his own mistake.', ref: { part: 4, ch: 'ch_095', page: 189 } }
          ]
        },
        {
          id: 'sp_sahw',
          tagUr: 'سجدۂ سہو و تلاوت',
          tagEn: 'Sajdah Sahw & Tilawat',
          titleUr: 'سجدۂ سہو (۶ اسباب اور طریقہ) اور سجدۂ تلاوت (۱۴ مقام)',
          titleEn: 'Sajdah Sahw (6 Triggers & Method) & Sajdah Tilawat (14 Places)',
          ref: { part: 4, ch: 'ch_096', page: 189 },
          children: [
            { id: 'sp_sw1', ruling: 'wajib', titleUr: 'سجدۂ سہو کے ۶ بنیادی اسباب (بھولے سے ہوں تو)', titleEn: '6 Core Triggers of Sajdah Sahw (When Forgetful)', detailUr: '(۱) واجب چھوٹ جانا۔ (۲) واجب میں تاخیر۔ (۳) فرض میں تاخیر۔ (۴) فرض کو وقت سے پہلے کرنا۔ (۵) فرض کو مکرر کرنا (مثلاً ۲ رکوع)۔ (۶) واجب کی کیفیت بدلنا (جہر/سِرّ)۔ نوٹ: قصداً کیا تو نماز لوٹانا واجب؛ کئی سہو پر ایک ہی بار ۲ سجدے کافی؛ مقتدی کے اپنے سہو پر واجب نہیں۔', detailEn: '(1) Omitting a Wajib. (2) Delaying a Wajib. (3) Delaying a Fard. (4) Advancing a Fard. (5) Repeating a Fard (e.g., 2 Ruku‘s). (6) Altering a Wajib’s manner (aloud/silent). Deliberate omission requires repeating Salah; 1 Sajdah Sahw suffices for multiple errors.', ref: { part: 4, ch: 'ch_096', page: 190 } },
            { id: 'sp_sw2', ruling: 'note', titleUr: 'سجدۂ سہو کرنے کی ترتیب', titleEn: 'Step-by-Step Procedure of Sajdah Sahw', detailUr: 'قعدۂ اخیرہ میں تشہّد پڑھ کر ← صرف دائیں طرف ۱ سلام ← تکبیر کہہ کر ۲ سجدے ← دوبارہ تشہّد، درود شریف اور دعا ← دونوں طرف سلام۔', detailEn: 'In Qa‘dah Akhirah: Tashahhud → 1 Salaam to right only → 2 Sajdahs with Takbir → Tashahhud + Durood + Du‘a again → Salaam to both sides.', ref: { part: 4, ch: 'ch_096', page: 189 } },
            { id: 'sp_sw3', ruling: 'wajib', titleUr: 'سجدۂ تلاوت (قرآن میں ۱۴ مقام)', titleEn: 'Sajdah Tilawat (14 Places in the Qur’an)', detailUr: 'آیتِ سجدہ پڑھنے یا سننے سے واجب۔ ۶ شرائط (وقت کے سوا نماز کی تمام شرائط)۔ ایک مجلس میں ایک آیت بار بار ← ۱ سجدہ؛ مختلف آیتیں یا مختلف مجالس ← اتنے ہی سجدے۔ طریقہ: کھڑے ہو کر تکبیر کہہ کر ۱ سجدہ کر کے تکبیر کہتے کھڑے ہو جانا افضل (بیٹھ کر بھی ادا)۔', detailEn: 'Wajib upon reciting or hearing any of 14 verses. 6 conditions (same as Salah except fixed time). Same verse repeated in 1 sitting = 1 Sajdah; different verses or sittings = multiple. Best: stand → Takbir → 1 Sajdah → Takbir → stand.', ref: { part: 4, ch: 'ch_097', page: 192 } }
          ]
        },
        {
          id: 'sp_musafir_sick',
          tagUr: 'مسافر اور بیمار',
          tagEn: 'Traveler & Sick',
          titleUr: 'مسافر (قصر) اور بیمار کی نماز کے قواعد',
          titleEn: 'Traveler (Qasr) & Sick Person’s Prayer Rules',
          ref: { part: 4, ch: 'ch_099', page: 196 },
          children: [
            { id: 'sp_ms1', titleUr: 'مسافر اور قصر کے ۵ اصول', titleEn: '5 Rules of Traveler (Musafir) & Qasr', detailUr: '(۱) مسافت: ۳ منزل ≈ ۴۸ میل (۷۷٫۲۵ کلومیٹر) کے ارادے سے بستی سے باہر نکلنا۔\n(۲) قصر: ظہر، عصر، عشاء کی ۴ فرض رکعتیں ۲ پڑھنا (فجر، مغرب، وتر جوں کے توں)۔\n(۳) مدت: کسی جگہ اِکٹھے ۱۵ دن ٹھہرنے کی نیت نہ کرے تب تک قصر۔\n(۴) مقیم امام کے پیچھے مسافر پوری ۴ پڑھے گا۔\n(۵) مسافر امام ۲ پر سلام پھیر کر کہے: «مَیں مسافر ہوں، اپنی نماز پوری کر لو» — مقیم مقتدی بغیر قراءت بقیہ ۲ پوری کریں۔', detailEn: '(1) Distance: Intending ≥ 48 miles (~77.25 km) upon exiting town limits.\n(2) Qasr: Shorten 4-raka‘at Fard (Zuhr/Asr/Isha) to 2 (Fajr, Maghrib, Witr unchanged).\n(3) Stay rule: Continue Qasr unless intending 15+ consecutive days in one place.\n(4) Behind resident Imam → traveler prays full 4.\n(5) Resident behind traveler Imam → stands after Imam’s 2-raka‘at Salaam and completes 2 silently without Qira’at.', ref: { part: 4, ch: 'ch_099', page: 196 } },
            { id: 'sp_ms2', titleUr: 'بیمار کی نماز کا درجہ وار سلسلہ', titleEn: 'Sick Person’s Prayer Escalation Ladder', detailUr: '(۱) کھڑے ہونے پر قدرت نہ ہو یا مرض بڑھنے/چکّر کا خوف ← بیٹھ کر رکوع سجدے کے ساتھ۔\n(۲) رکوع سجدہ نہ ہو سکے ← بیٹھ کر سر کے اشارے سے (سجدے میں زیادہ جھکائے)۔\n(۳) بیٹھ بھی نہ سکے ← چِت لیٹ کر گھٹنے کھڑے، پاؤں قبلہ رخ، سر اونچا رکھ کر سر کے اشارے سے (یا دائیں کروٹ)۔\n(۴) سر سے اشارہ بھی نہ ہو سکے اور ۱ دن رات (۵ نمازوں) سے زیادہ رہے ← قضا بھی ساقط۔', detailEn: '(1) Cannot stand safely → sit with actual Ruku‘/Sajdah.\n(2) Cannot bow/prostrate → sit and gesture with head (lower for Sajdah).\n(3) Cannot sit → lie on back with knees raised, feet toward Qiblah, head elevated (or right side) & gesture.\n(4) Cannot even gesture for >24h (>5 prayers) → missed prayers waived.', ref: { part: 4, ch: 'ch_098', page: 194 } }
          ]
        },
        {
          id: 'sp_eid_janazah',
          tagUr: 'جمعہ، عیدین، جنازہ',
          tagEn: 'Jumu‘ah, Eid & Janazah',
          titleUr: 'جمعہ، عیدین (۶ زائد تکبیریں)، جنازہ (۴ تکبیریں) اور مکروہ اوقات',
          titleEn: 'Jumu‘ah, Eidain (6 Extra Takbirs), Janazah (4 Takbirs) & Makruh Times',
          ref: { part: 4, ch: 'ch_100', page: 199 },
          children: [
            { id: 'sp_ej1', ruling: 'fard', titleUr: 'جمعہ کی ۵ شرائط اور خطبے میں ۶ ممنوعات', titleEn: 'Jumu‘ah: 5 Validity Conditions & 6 Forbidden Acts in Khutbah', detailUr: '• ۵ شرائط: (۱) شہر/بڑا قصبہ، (۲) ظہر کا وقت، (۳) نماز سے پہلے خطبہ، (۴) جماعت (امام کے سوا کم از کم ۳ مرد)، (۵) اِذنِ عام۔\n• خطبے میں ممنوع: باتیں، سنت/نفل شروع کرنا، کھانا، پینا، جواب دینا، تلاوت۔', detailEn: '• 5 Conditions: (1) City/town, (2) Zuhr time, (3) Pre-prayer Khutbah, (4) Congregation (Imam + ≥3 men), (5) Public access.\n• Forbidden during Khutbah: Talking, starting Sunnah/Nafl, eating, drinking, replying, reciting.', ref: { part: 4, ch: 'ch_100', page: 199 } },
            { id: 'sp_ej2', ruling: 'wajib', titleUr: 'عیدین کی ترتیب (۶ زائد تکبیریں) اور تکبیرِ تشریق', titleEn: 'Eid Prayer Step-by-Step (6 Extra Takbirs) & Takbir-e-Tashriq', detailUr: '• پہلی رکعت: تکبیرِ تحریمہ ← ثنا ← ۳ زائد تکبیریں (۱ و ۲ پر ہاتھ چھوڑیں، ۳ پر باندھ لیں) ← قراءت و رکوع۔\n• دوسری رکعت: پہلے قراءت ← پھر ۳ زائد تکبیریں (تینوں پر ہاتھ چھوڑیں) ← چوتھی تکبیر بغیر ہاتھ اٹھائے رکوع میں ← خطبہ نماز کے بعد۔\n• تکبیرِ تشریق (واجب): ۹ ذی الحجہ کی فجر سے ۱۳ ذی الحجہ کی عصر تک (۵ دن) ہر فرض کے بعد ۱ بار بلند آواز سے (عورتیں آہستہ)۔', detailEn: '• Raka‘at 1: Opening Takbir → Thana → 3 extra Takbirs (drop hands on 1st & 2nd, fold on 3rd) → Qira’at & Ruku‘.\n• Raka‘at 2: Qira’at first → 3 extra Takbirs (drop hands on all 3) → 4th Takbir into Ruku‘ without raising hands → Khutbah after prayer.\n• Takbir-e-Tashriq (Wajib): 9th Dhul-Hijjah Fajr → 13th Asr (5 days), once aloud after every Fard (women softly).', ar: 'اَللّٰهُ أَكْبَرُ اَللّٰهُ أَكْبَرُ، لَاۤ إِلٰهَ إِلَّا اللّٰهُ وَاللّٰهُ أَكْبَرُ، اَللّٰهُ أَكْبَرُ وَلِلّٰهِ الْحَمْدُ', ref: { part: 4, ch: 'ch_101', page: 202 } },
            { id: 'sp_ej3', ruling: 'fard', titleUr: 'نمازِ جنازہ — فرضِ کفایہ، ۵ شرائط اور ۴ تکبیریں ترتیب وار', titleEn: 'Namaz-e-Janazah — Fard Kifayah, 5 Conditions & 4 Takbirs in Order', detailUr: '• میت کی ۵ شرائط: مسلمان ہونا، بدن پاک، کفن پاک، ستر ڈھکا، نمازی کے سامنے رکھا ہونا۔\n• ۴ تکبیروں کی ترتیب:\n  ۱۔ پہلی تکبیر (ہاتھ اٹھا کر باندھیں) ← ثنا (مع «وَجَلَّ ثَنَآؤُكَ»)۔\n  ۲۔ دوسری تکبیر (بغیر ہاتھ اٹھائے) ← دونوں درودِ ابراہیمی۔\n  ۳۔ تیسری تکبیر (بغیر ہاتھ اٹھائے) ← بالغ / نابالغ لڑکے / لڑکی کی دعا۔\n  ۴۔ چوتھی تکبیر (بغیر ہاتھ اٹھائے) ← دائیں اور بائیں سلام۔', detailEn: '• 5 Conditions for deceased: Muslim, pure body, pure shroud, Awrah covered, placed in front.\n• 4 Takbirs in order:\n  1. 1st Takbir (raise & fold hands) → Thana (with “wa jalla thana’uka”).\n  2. 2nd Takbir (no hand-raising) → Durood-e-Ibrahimi.\n  3. 3rd Takbir (no hand-raising) → Du‘a (adult / boy / girl).\n  4. 4th Takbir (no hand-raising) → Salaam right & left.', ref: { part: 4, ch: 'ch_102', page: 204 } },
            { id: 'sp_ej4', ruling: 'makruh', titleUr: 'نماز کے مکروہ اوقات (۳ صرف نفل، ۳ ہر نماز کے لیے)', titleEn: 'Makruh Prayer Times (3 Nafl-Only vs. 3 All Prayers)', detailUr: '• صرف نفل مکروہ (قضا/جنازہ/سجدۂ تلاوت جائز): (۱) صبح صادق سے فجر فرض تک (سوائے فجر کی ۲ سنتوں کے)، (۲) فجر کے بعد طلوع تک، (۳) عصر کے بعد سورج پیلا ہونے تک۔\n• ہر نماز مکروہ: (۱) طلوعِ آفتاب سے ایک نیزہ بلند ہونے تک، (۲) ٹھیک دوپہر (زوال)، (۳) سورج متغیّر (سرخ/پیلا) ہونے سے غروب تک (سوائے اُسی دن کی عصر کے)۔', detailEn: '• Nafl-only Makruh (Qada/Janazah/Sajdah Tilawat allowed): (1) Subh Sadiq to Fajr Fard (except 2 Fajr Sunnahs), (2) After Fajr till sunrise, (3) After Asr till sun pales.\n• ALL Prayers Makruh: (1) Sunrise until 1 spear high, (2) Exact zenith (Istiwa’), (3) Sun reddening/paling until sunset (except same-day Asr).', ref: { part: 4, ch: 'ch_092', page: 181 } }
          ]
        }
      ]
    },

    // =======================================================================
    // 5. FASTING (ROZA) & I'TIKAF COMPLETE TREE
    // =======================================================================
    {
      id: 'fasting_itikaf_tree',
      icon: 'dark_mode',
      accent: 'p1',
      defaultView: 'tree',
      supportedViews: ['tree'],
      hasRulingFilter: true,
      parts: [4],
      chapters: ['ch_103', 'ch_104', 'ch_106', 'ch_107', 'ch_108', 'ch_109', 'ch_110', 'ch_111', 'ch_112', 'ch_113', 'ch_114', 'ch_115', 'ch_116'],
      badgeUr: 'روزہ و اعتکاف',
      badgeEn: 'Roza & I‘tikaf',
      titleUr: 'روزہ اور اعتکاف کا مکمل شجرہ',
      titleEn: 'Fasting (Roza) & I‘tikaf Complete Tree',
      subUr: 'روزے کی ۸ اقسام، نیت کا وقت، مستحبات، مکروہات، مفسدات (قضا بمقابلہ کفارہ) اور اعتکاف کی ۳ اقسام',
      subEn: '8 types of fasts, Niyyah cutoffs, Mustahabbat, Makruhat, Mufsidat (Qada vs. Kaffarah) & 3 types of I‘tikaf',
      sourceUr: 'تعلیم الاسلام حصّہ ۴ (ابواب ۱۰۳–۱۱۶)',
      sourceEn: 'Taleem-ul-Islam Part 4 (Ch. 103–116)',
      nodes: [
        {
          id: 'rz_types',
          tagUr: '۸ اقسام',
          tagEn: '8 Types',
          titleUr: 'روزے کی ۸ اقسام کا شجرہ',
          titleEn: 'Tree of the 8 Types of Fasts',
          ar: 'اَللّٰهُمَّ إِنِّيْ لَكَ صُمْتُ وَبِكَ اٰمَنْتُ وَعَلٰى رِزْقِكَ أَفْطَرْتُ',
          ref: { part: 4, ch: 'ch_103', page: 207 },
          children: [
            { id: 'rz_t1', ruling: 'fard', titleUr: '۱–۲۔ فرضِ معیّن (رمضان) اور فرضِ غیر معیّن (رمضان کی قضا)', titleEn: '1–2. Fard Mu‘ayyan (Ramadan) & Fard Ghayr Mu‘ayyan (Ramadan Qada)', ref: { part: 4, ch: 'ch_103', page: 207 } },
            { id: 'rz_t2', ruling: 'wajib', titleUr: '۳–۴۔ واجبِ معیّن (مقرر دن کی منت) اور واجبِ غیر معیّن (کفارہ و غیر مقرر منت)', titleEn: '3–4. Wajib Mu‘ayyan (Fixed Vow) & Wajib Ghayr Mu‘ayyan (Kaffarah & Unfixed Vow)', ref: { part: 4, ch: 'ch_103', page: 208 } },
            { id: 'rz_t3', ruling: 'sunnah', titleUr: '۵۔ سنت روزے (۹–۱۰ محرم، ۹ ذی الحجہ، ۱۳–۱۵ ایامِ بیض)', titleEn: '5. Sunnah Fasts (9–10 Muharram, 9 Dhul-Hijjah, 13–15 White Days)', ref: { part: 4, ch: 'ch_103', page: 208 } },
            { id: 'rz_t4', ruling: 'mustahab', titleUr: '۶۔ نفل / مستحب روزے (شوال کے ۶، ۱۵ شعبان، پیر، جمعرات، جمعہ)', titleEn: '6. Mustahab / Nafl Fasts (6 Shawwal, 15 Sha‘ban, Mon, Thu, Fri)', ref: { part: 4, ch: 'ch_103', page: 209 } },
            { id: 'rz_t5', ruling: 'makruh', titleUr: '۷۔ ۴ مکروہ روزے', titleEn: '7. 4 Makruh Fasts', detailUr: '(۱) صرف سنیچر، (۲) صرف دسویں محرم (عاشورہ)، (۳) نوروز، (۴) عورت کا شوہر کی اجازت کے بغیر نفلی روزہ۔', detailEn: '(1) Saturday alone, (2) 10th Muharram alone, (3) Nowruz, (4) Wife’s Nafl fast without husband’s permission.', ref: { part: 4, ch: 'ch_103', page: 209 } },
            { id: 'rz_t6', ruling: 'haram', titleUr: '۸۔ سال میں ۵ حرام روزے', titleEn: '8. 5 Haram Days of Fasting', detailUr: 'عید الفطر، عید الاضحیٰ، اور ایامِ تشریق کے ۳ دن (۱۱، ۱۲، ۱۳ ذی الحجہ)۔', detailEn: 'Eid al-Fitr, Eid al-Adha, and the 3 Days of Tashriq (11, 12, 13 Dhul-Hijjah).', ref: { part: 4, ch: 'ch_103', page: 209 } }
          ]
        },
        {
          id: 'rz_niyyah_rules',
          tagUr: 'نیت و آداب',
          tagEn: 'Niyyah & Rules',
          titleUr: 'نیت کا وقت، ۷ عذر، ۶ مستحبات، ۸ مکروہات اور ۹ جائز چیزیں',
          titleEn: 'Niyyah Cutoffs, 7 Excuses, 6 Mustahabbat, 8 Makruhat & 9 Safe Acts',
          ref: { part: 4, ch: 'ch_106', page: 214 },
          children: [
            { id: 'rz_n1', ruling: 'shart', titleUr: 'نیت کے ۲ اوقات (شرعی دن کی بنیاد پر)', titleEn: '2 Niyyah Cutoffs (Shar‘i Day)', detailUr: '• رات سے شرعی آدھے دن (نصف النہار) سے پہلے تک: رمضان، نذرِ معیّن، سنت، نفل۔\n• صبحِ صادق سے پہلے ہی ضروری: قضائے رمضان، کفارہ، نذرِ غیر معیّن۔', detailEn: '• Night until before Islamic midday: Ramadan, Fixed Vow, Sunnah, Nafl.\n• Strictly before Subh Sadiq (true dawn): Ramadan Qada, Kaffarah, Unfixed Vow.', ref: { part: 4, ch: 'ch_106', page: 214 } },
            { id: 'rz_n2', ruling: 'note', titleUr: 'روزہ نہ رکھنے کے ۷ شرعی عذر', titleEn: '7 Valid Excuses Not to Fast', detailUr: '(۱) سفر، (۲) مرض، (۳) بہت بڑھاپا، (۴) حمل (نقصان کا خوف)، (۵) دودھ پلانا (نقصان کا خوف)، (۶) جان لیوا بھوک/پیاس، (۷) حیض و نفاس (ناجائز)۔', detailEn: '(1) Travel, (2) Illness, (3) Extreme old age, (4) Pregnancy w/ fear of harm, (5) Breastfeeding w/ fear of harm, (6) Life-threatening hunger/thirst, (7) Hayd & Nifas (impermissible).', ref: { part: 4, ch: 'ch_104', page: 211 } },
            { id: 'rz_n3', ruling: 'mustahab', titleUr: 'روزے کے ۶ مستحبات', titleEn: '6 Mustahabbat of Fasting', detailUr: '(۱) سحری کھانا (سنت)، (۲) رات سے نیت، (۳) سحری اخیر وقت میں، (۴) غروب کے یقین پر افطار میں جلدی، (۵) غیبت/جھوٹ سے بچنا، (۶) کھجور/چھوہارے یا پانی سے افطار۔', detailEn: '(1) Eating Suhoor (Sunnah), (2) Night intention, (3) Late Suhoor before dawn, (4) Hastening Iftar once sunset certain, (5) Avoiding backbiting/lies, (6) Breaking with dates or water.', ref: { part: 4, ch: 'ch_107', page: 215 } },
            { id: 'rz_n4', ruling: 'makruh', titleUr: 'روزے کے ۸ مکروہات', titleEn: '8 Makruhat of Fasting', detailUr: '(۱) گوند چبانا/منہ میں چیز رکھنا، (۲) چکھنا (سوائے مجبور عورت کے)، (۳) کُلّی/ناک میں مبالغہ، (۴) بہت تھوک جمع کر کے نگلنا، (۵) غیبت/جھوٹ/گالی، (۶) بے قراری، (۷) قصداً غسلِ فرض صبح تک مؤخر کرنا، (۸) کوئلے/منجن سے دانت مانجھنا۔', detailEn: '(1) Chewing gum/holding object in mouth, (2) Tasting (except compelled wife), (3) Exaggerating mouth/nose rinse, (4) Gathering & swallowing saliva, (5) Backbiting/lies/abuse, (6) Impatience, (7) Deliberately delaying Fard Ghusl past dawn, (8) Charcoal/tooth-powder.', ref: { part: 4, ch: 'ch_108', page: 215 } },
            { id: 'rz_n5', ruling: 'mubah', titleUr: '۹ چیزیں جن سے روزہ نہ ٹوٹتا ہے نہ مکروہ ہوتا ہے', titleEn: '9 Things That Neither Break Nor Render Fast Makruh', detailUr: '(۱) سُرمہ، (۲) بدن/سر پر تیل، (۳) ٹھنڈک کے لیے غسل، (۴) مسواک (تازی ہو تب بھی)، (۵) خوشبو، (۶) بھولے سے کھانا پینا، (۷) خود بخود قے، (۸) اپنا تھوک نگلنا، (۹) بلا قصد مکھی یا دھواں حلق میں جانا۔', detailEn: '(1) Surma (kohl), (2) Oil on body/head, (3) Bath for cooling, (4) Miswak (even fresh twig), (5) Fragrance, (6) Eating/drinking forgetfully, (7) Involuntary vomit, (8) Swallowing own saliva, (9) Unintentional fly/smoke in throat.', ref: { part: 4, ch: 'ch_108', page: 216 } }
          ]
        },
        {
          id: 'rz_mufsidat',
          tagUr: 'مفسداتِ روزہ',
          tagEn: 'Invalidators',
          titleUr: 'مفسداتِ روزہ کا شجرہ: صرف قضا بمقابلہ قضا + کفارہ',
          titleEn: 'Fast Invalidators Tree: Qada Only vs. Qada + Kaffarah',
          ref: { part: 4, ch: 'ch_109', page: 216 },
          children: [
            { id: 'rz_mf1', ruling: 'mufsid', titleUr: '۱۳ صورتیں جن میں صرف قضا واجب ہے', titleEn: '13 Cases Requiring Qada ONLY', detailUr: '(۱) زبردستی کھلانا، (۲) روزہ یاد ہونے میں کُلّی کا پانی اُترنا، (۳) قے قصداً لوٹانا، (۴) قصداً منہ بھر قے، (۵) کنکری/گٹھلی/کاغذ نگلنا، (۶) دانتوں سے چنے برابر یا باہر نکال کر نگلنا، (۷) کان میں تیل، (۸) ناس لینا، (۹) تھوک پر غالب خون نگلنا، (۱۰) بھول کر کھانے کے بعد ٹوٹا سمجھ کر قصداً کھانا، (۱۱) صبح ہونے کے بعد سحری، (۱۲) غیرِ رمضان کا روزہ قصداً توڑنا، (۱۳) بادل میں وقت سے پہلے افطار۔', detailEn: '(1) Force-fed, (2) Water swallowed while rinsing consciously, (3) Swallowing vomit intentionally, (4) Intentional mouthful vomit, (5) Swallowing pebble/pit/paper, (6) Tooth food ≥ chickpea (or removed & swallowed), (7) Oil in ear, (8) Nasal snuff/medicine, (9) Blood ≥ saliva, (10) Eating intentionally after forgetful eating, (11) Suhoor after dawn by mistake, (12) Breaking non-Ramadan fast, (13) Iftar before sunset due to clouds.', ref: { part: 4, ch: 'ch_109', page: 217 } },
            { id: 'rz_mf2', ruling: 'haram', titleUr: '۳ صورتیں جن میں قضا + کفارہ دونوں واجب (صرف رمضان کے فرض روزے میں)', titleEn: '3 Cases Requiring Qada + Kaffarah (Ramadan Fard ONLY)', detailUr: '(۱) غذا، دوا یا لذت کی چیز قصداً کھانا پینا۔ (۲) قصداً صحبت کرنا۔ (۳) فصد یا سرمہ کے بعد روزہ ٹوٹا سمجھ کر قصداً کھانا پینا۔\n• کفارہ: ۲ مہینے لگاتار روزے؛ طاقت نہ ہو تو ۶۰ مسکینوں کو ۲ وقت کھانا یا فی مسکین پونے دو سیر (۱٫۶۶۲ کلوگرام) گیہوں یا قیمت۔', detailEn: '(1) Intentionally eating/drinking nourishment, medicine, or pleasure. (2) Intentional marital intercourse. (3) Eating intentionally after thinking bloodletting/surma broke fast.\n• Kaffarah: 60 consecutive fasts; if unable, feed 60 poor 2 meals or 1.75 seer (~1.662 kg) wheat/value each.', ref: { part: 4, ch: 'ch_109', page: 218 } },
            { id: 'rz_mf3', ruling: 'note', titleUr: 'فدیہ (دائمی معذور بوڑھے یا لاعلاج مریض کے لیے)', titleEn: 'Fidyah (Permanently Unable Elderly / Chronically Ill)', detailUr: 'ہر روزے (یا قضا نماز) کے بدلے پونے دو سیر (۱٫۶۶۲ کلوگرام) گیہوں یا ساڑھے تین سیر (۳٫۳۲۴ کلوگرام) جَو یا اُس کی قیمت۔', detailEn: 'Per missed fast (or prayer): 1.75 seer (~1.662 kg) wheat or 3.5 seer (~3.324 kg) barley or cash equivalent.', ref: { part: 4, ch: 'ch_110', page: 220 } }
          ]
        },
        {
          id: 'rz_itikaf',
          tagUr: 'اعتکاف',
          tagEn: 'I‘tikaf',
          titleUr: 'اعتکاف: ۳ اقسام، ۶ شرائط، ۴ جائز عذر اور ۴ مفسدات',
          titleEn: 'I‘tikaf: 3 Types, 6 Conditions, 4 Valid Exits & 4 Mufsidat',
          ref: { part: 4, ch: 'ch_112', page: 222 },
          children: [
            { id: 'rz_it1', titleUr: 'اعتکاف کی ۳ اقسام اور اوقات', titleEn: '3 Types & Durations of I‘tikaf', detailUr: '• واجب: نذر کا (کم از کم ۱ دن، روزہ شرط؛ فاسد ہو تو قضا واجب)۔\n• سنتِ مؤکدہ علی الکفایہ: رمضان کا عشرۂ اخیرہ (۲۰ کی شام غروب سے عید کے چاند تک)۔\n• مستحب/نفل: کوئی مدت مقرر نہیں (مسجد میں داخل ہوتے وقت نیت کریں)۔\n• عورتیں: گھر میں نماز کی مقرر جگہ پر اعتکاف کریں۔', detailEn: '• Wajib: Vow (min 1 day + fasting; Qada if broken).\n• Sunnah Mu’akkadah alal-Kifayah: Last 10 days of Ramadan (20th sunset → Eid crescent).\n• Mustahab/Nafl: Any duration (intend whenever entering Masjid).\n• Women: Designated prayer spot at home.', ref: { part: 4, ch: 'ch_112', page: 223 } },
            { id: 'rz_it2', ruling: 'note', titleUr: '۴ جائز عذر (مسجد سے نکلنے کے) بمقابلہ ۴ مفسدات', titleEn: '4 Valid Excuses to Exit vs. 4 Invalidators', detailUr: '• جائز عذر: (۱) قضائے حاجت، (۲) غسلِ فرض، (۳) جمعہ (اگر اس مسجد میں نہ ہو)، (۴) اذان۔\n• ۴ مفسدات: (۱) بلا عذر نکلنا (قصداً یا سہواً)، (۲) صحبت، (۳) عذر کے بعد ضرورت سے زیادہ باہر ٹھہرنا، (۴) بیماری یا خوف سے نکلنا۔', detailEn: '• 4 Valid Exits: (1) Restroom, (2) Fard Ghusl, (3) Jumu‘ah (if not held there), (4) Calling Adhan.\n• 4 Invalidators: (1) Exiting without excuse (even forgetfully), (2) Intercourse, (3) Lingering outside after need, (4) Leaving due to illness or fear.', ref: { part: 4, ch: 'ch_115', page: 225 } }
          ]
        }
      ]
    },

    // =======================================================================
    // 6. ZAKAH & SADAQATUL FITR COMPLETE TREE
    // =======================================================================
    {
      id: 'zakah_fitr_tree',
      icon: 'balance',
      accent: 'p4',
      defaultView: 'tree',
      supportedViews: ['tree', 'list'],
      hasRulingFilter: false,
      parts: [4],
      chapters: ['ch_118', 'ch_119', 'ch_120', 'ch_121', 'ch_122'],
      badgeUr: 'زکوٰۃ و فطرانہ',
      badgeEn: 'Zakah & Fitr',
      titleUr: 'زکوٰۃ اور صدقۂ فطر کا مکمل شجرہ',
      titleEn: 'Zakah & Sadaqatul Fitr Complete Map',
      subUr: '۷ شرائط، نصابِ سونا و چاندی، قابلِ زکوٰۃ مال، ۴ مصارف، ۷ غیر مستحقین اور صدقۂ فطر سے فرق',
      subEn: '7 conditions, Gold/Silver Nisab, Zakatable wealth, 4 eligible recipients, 7 ineligible & Zakah vs. Fitr comparison',
      sourceUr: 'تعلیم الاسلام حصّہ ۴ (ابواب ۱۱۸–۱۲۲)',
      sourceEn: 'Taleem-ul-Islam Part 4 (Ch. 118–122)',
      nodes: [
        {
          id: 'zk_conds',
          tagUr: '۷ شرائط',
          tagEn: '7 Conditions',
          titleUr: 'زکوٰۃ فرض ہونے کی ۷ شرائط',
          titleEn: '7 Conditions Making Zakah Obligatory (Fard)',
          detailUr: '(۱) مسلمان، (۲) آزاد، (۳) عاقل، (۴) بالغ، (۵) مالکِ نصاب، (۶) نصاب حاجتِ اصلیہ سے زائد اور قرض سے بچا ہوا، (۷) قمری سال گزر جانا۔ شرح: چالیسواں حصہ (ڈھائی فیصد)۔ ادا کرتے یا الگ کرتے وقت نیت شرط ہے (مستحق کو بتانا ضروری نہیں)۔',
          detailEn: '(1) Muslim, (2) Free, (3) Sane, (4) Baligh, (5) Owner of Nisab, (6) Excess of basic needs & debt-free, (7) 1 full lunar year. Rate: 1/40th (2.5%). Intention required when giving/setting aside (informing recipient not required).',
          ref: { part: 4, ch: 'ch_118', page: 228 },
          children: [
            { id: 'zk_c1', titleUr: 'قابلِ زکوٰۃ مال اور نصاب', titleEn: 'Zakatable Wealth & Nisab Thresholds', detailUr: '• سونا: ۷ تولہ ساڑھے ۸ ماشہ (حاشیہ: ساڑھے ۷ تولہ = ۸۷٫۴۷۹ گرام)۔\n• چاندی: ۵۴ تولہ ۲ ماشہ (حاشیہ: ساڑھے ۵۲ تولہ = ۶۱۲٫۳۵ گرام)۔\n• سرکاری نوٹ / نقدی اور ہر قسم کا مالِ تجارت (بیچ کر نفع کمانے کا سامان)۔', detailEn: '• Gold: 7 tola 8.5 masha (modern footnote: 7.5 tola = 87.479 g).\n• Silver: 54 tola 2 masha (modern footnote: 52.5 tola = 612.35 g).\n• Currency/cash and all trade merchandise.', ref: { part: 4, ch: 'ch_119', page: 230 } },
            { id: 'zk_c2', titleUr: 'جن مالوں پر زکوٰۃ فرض نہیں', titleEn: 'Non-Zakatable Assets', detailUr: 'ذاتی جواہرات (غیر تجارتی)، رہائشی یا کرایے کا مکان/دکان (اصل قیمت)، اور گھریلو برتن/اسباب جو تجارت کے لیے نہ ہوں۔', detailEn: 'Personal non-trade gemstones, residential or rental property (principal value), and household goods not held for trade.', ref: { part: 4, ch: 'ch_119', page: 229 } }
          ]
        },
        {
          id: 'zk_masarif',
          tagUr: 'مصارفِ زکوٰۃ',
          tagEn: 'Recipients Tree',
          titleUr: 'زکوٰۃ کے مستحقین بمقابلہ غیر مستحقین کا شجرہ',
          titleEn: 'Eligible vs. Ineligible Recipients Tree',
          ref: { part: 4, ch: 'ch_121', page: 234 },
          children: [
            { id: 'zk_m1', ruling: 'sunnah', titleUr: '۴ مستحقین (اِس زمانے کے مصارف) + فضیلت کی ترتیب', titleEn: '4 Eligible Recipients + Priority Order', detailUr: '• ۴ مصارف: (۱) فقیر (نصاب سے کم مال)، (۲) مسکین (کچھ نہ ہو)، (۳) قرض دار (قرض کے بعد نصاب نہ بچے)، (۴) تنگ دست مسافر (+ دینی طالبِ علم)۔\n• افضل ترتیب: اول مستحق رشتے دار (بھائی، بہن، چچا، ماموں وغیرہ) ← پھر پڑوسی/اہلِ شہر ← پھر طالبِ علمِ دین۔', detailEn: '• 4 Eligible: (1) Faqir (< Nisab), (2) Miskin (nothing), (3) Debtor (net < Nisab), (4) Stranded traveler (+ students of Deen).\n• Best Priority: Needy relatives (siblings, aunts/uncles, etc.) → Neighbors/locals → Students of sacred knowledge.', ref: { part: 4, ch: 'ch_121', page: 234 } },
            { id: 'zk_m2', ruling: 'haram', titleUr: '۷ غیر مستحق افراد + غیر تملیک کام', titleEn: '7 Ineligible People + Non-Ownership Uses', detailUr: '• ۷ افراد: (۱) مالدار (حاجت سے زائد نصاب والا)، (۲) سید و بنی ہاشم، (۳) اوپر کے رشتے (ماں باپ، دادا دادی، نانا نانی)، (۴) نیچے کے رشتے (اولاد، پوتے، نواسے)، (۵) میاں بیوی ایک دوسرے کو، (۶) کافر، (۷) مالدار کی نابالغ اولاد۔\n• غیر تملیک (ناجائز): میت کا کفن/قرض، مسجد کی تعمیر/فرش/لوٹے، یا کسی کام کی اُجرت۔', detailEn: '• 7 Ineligible: (1) Wealthy (surplus ≥ Nisab), (2) Sayyid & Banu Hashim, (3) Ascendants (parents/grandparents), (4) Descendants (children/grandchildren), (5) Spouse, (6) Non-Muslim, (7) Minor child of wealthy.\n• Non-Tamlik (Impermissible): Burial/debt of deceased, masjid construction/carpets, or wages for services.', ref: { part: 4, ch: 'ch_121', page: 234 } }
          ]
        },
        {
          id: 'zk_fitr',
          tagUr: 'صدقۂ فطر',
          tagEn: 'Sadaqatul Fitr',
          titleUr: 'صدقۂ فطر (واجب) اور زکوٰۃ سے کلیدی فرق',
          titleEn: 'Sadaqatul Fitr (Wajib) & Key Differences from Zakah',
          ref: { part: 4, ch: 'ch_122', page: 236 },
          children: [
            { id: 'zk_f1', ruling: 'wajib', titleUr: 'نصاب اور سال کا فرق (انتہائی اہم!)', titleEn: 'Crucial Difference in Nisab & Year Requirement', detailUr: 'صدقۂ فطر میں صرف سونا چاندی نہیں بلکہ حاجتِ اصلیہ سے زائد ہر قسم کا مال (اضافی کپڑے، برتن، خالی مکان) نصاب میں شمار ہوتا ہے، اور سال گزرنا شرط نہیں — نیز روزے نہ رکھے ہوں تب بھی واجب ہے! اپنی اور نابالغ اولاد کی طرف سے ادا کرے۔', detailEn: 'Unlike Zakah, ANY surplus wealth beyond basic needs counts toward Nisab, NO 1-year wait is needed, and it is Wajib even if one did not fast! Paid for self & minor children.', ref: { part: 4, ch: 'ch_122', page: 237 } },
            { id: 'zk_f2', ruling: 'note', titleUr: 'وقت، مقدار اور مصارف', titleEn: 'Timing, Exact Measure & Recipients', detailUr: '• وجوب: عید کی صبحِ صادق۔ افضل: عید کی نماز سے پہلے (رمضان میں پہلے بھی جائز)۔\n• مقدار فی کس: پونے دو سیر (۱٫۶۶۲ کلوگرام) گیہوں/آٹا/ستّو یا ساڑھے تین سیر (۳٫۳۲۴ کلوگرام) جَو یا اُن کی قیمت۔\n• مصارف: وہی جو زکوٰۃ کے ہیں۔', detailEn: '• Due: Eid true dawn (best before Eid prayer; valid earlier in Ramadan).\n• Amount/person: 1.75 seer (~1.662 kg) wheat/flour or 3.5 seer (~3.324 kg) barley or cash value.\n• Recipients: Identical to Zakah.', ref: { part: 4, ch: 'ch_122', page: 238 } }
          ]
        }
      ]
    },

    // =======================================================================
    // 7. AQAAID, 8 SHARI'AH RULINGS & HIERARCHY OF SINS
    // =======================================================================
    {
      id: 'aqaaid_rulings_tree',
      icon: 'menu_book',
      accent: 'p1',
      defaultView: 'tree',
      supportedViews: ['tree', 'list'],
      hasRulingFilter: false,
      parts: [1, 2, 3, 4],
      chapters: ['ch_004', 'ch_024', 'ch_026', 'ch_027', 'ch_028', 'ch_044', 'ch_045', 'ch_049', 'ch_065', 'ch_082', 'ch_083', 'ch_084', 'ch_085', 'ch_086'],
      badgeUr: 'عقائد و احکام',
      badgeEn: 'Aqaaid & Rulings',
      titleUr: 'عقائد، ۸ شرعی احکام اور گناہوں کا شجرہ',
      titleEn: 'Beliefs (Aqaaid), 8 Shari‘ah Rulings & Sins Tree',
      subUr: '۵ ارکانِ اسلام، ۷ اجزائے ایمان، ۴ مقرب فرشتے، ۴ آسمانی کتابیں، ۸ شرعی درجات، کفر/شرک/بدعت اور توبہ',
      subEn: '5 Pillars of Islam, 7 Articles of Iman, 4 Archangels, 4 Books, 8 Shari‘ah Rulings, Kufr/Shirk/Bid‘ah & Tawbah',
      sourceUr: 'تعلیم الاسلام حصّہ ۱ تا ۴ (ابواب ۴، ۲۴–۲۸، ۴۴–۴۹، ۶۵، ۸۲–۸۶)',
      sourceEn: 'Taleem-ul-Islam Parts 1–4 (Ch. 4, 24–28, 44–49, 65, 82–86)',
      nodes: [
        {
          id: 'aq_pillars',
          tagUr: 'ایمان و اسلام',
          tagEn: 'Iman & Islam',
          titleUr: 'اسلام کی ۵ بنیادیں اور ایمان کے ۷ ارکان',
          titleEn: '5 Foundations of Islam & 7 Articles of Faith',
          ar: 'اٰمَنْتُ بِاللّٰهِ، وَمَلٰٓئِكَتِهِ، وَكُتُبِهِ، وَرُسُلِهِ، وَالْيَوْمِ الْاٰخِرِ، وَالْقَدْرِ خَيْرِهِ وَشَرِّهِ مِنَ اللّٰهِ تَعَالٰى، وَالْبَعْثِ بَعْدَ الْمَوْتِ',
          ref: { part: 2, ch: 'ch_024', page: 45 },
          children: [
            { id: 'aq_p1', titleUr: '۵ ارکانِ اسلام', titleEn: '5 Pillars of Islam', detailUr: '(۱) کلمہ (دل سے تصدیق و زبان سے اقرار)، (۲) نماز، (۳) زکوٰۃ، (۴) روزۂ رمضان، (۵) حجِ بیت اللہ۔', detailEn: '(1) Kalimah (heartfelt belief + verbal affirmation), (2) Salah, (3) Zakah, (4) Ramadan Fasting, (5) Hajj.', ref: { part: 2, ch: 'ch_024', page: 45 } },
            { id: 'aq_p2', titleUr: '۷ اجزائے ایمانِ مفصّل', titleEn: '7 Articles of Iman-e-Mufassal', detailUr: '(۱) اللہ، (۲) فرشتے، (۳) آسمانی کتابیں، (۴) رسول، (۵) قیامت کا دن، (۶) اچھی بری تقدیر اللہ کی طرف سے، (۷) مرنے کے بعد زندہ ہونا۔', detailEn: '(1) Allah, (2) Angels, (3) Revealed Books, (4) Messengers, (5) Day of Judgment, (6) Divine Decree (good & bad from Allah), (7) Resurrection after death.', ref: { part: 2, ch: 'ch_024', page: 46 } },
            { id: 'aq_p3', titleUr: '۴ مقرب فرشتے اور ۴ مشہور آسمانی کتابیں', titleEn: '4 Archangels & 4 Well-Known Heavenly Books', detailUr: '• فرشتے: جبرئیلؑ (وحی)، اسرافیلؑ (صور)، میکائیلؑ (بارش و روزی)، عزرائیلؑ (قبضِ روح)۔ دیگر: کرامًا کاتبین، منکر نکیر، محافظ، عرش اٹھانے والے۔\n• کتابیں: توریت (موسیٰؑ)، زبور (داؤدؑ)، انجیل (عیسیٰؑ)، قرآن مجید (محمد ﷺ — محفوظ و آخری کتاب) + صحیفے (آدمؑ، شیثؑ، ابراہیمؑ)۔', detailEn: '• Angels: Jibril (revelation), Israfil (Trumpet), Mika’il (rain & sustenance), ‘Izra’il (taking souls); plus Kiraman Katibin, Munkar & Nakir, protectors, Throne-bearers.\n• Books: Tawrat (Musa), Zabur (Dawud), Injil (‘Isa), Noble Qur’an (Muhammad ﷺ — preserved & final) + Scrolls (Adam, Shith, Ibrahim).', ref: { part: 2, ch: 'ch_026', page: 48 } },
            { id: 'aq_p4', titleUr: 'نبی بمقابلہ رسول، اور معجزہ بمقابلہ کرامت و استدراج', titleEn: 'Nabi vs. Rasul & Mu‘jizah vs. Karamah vs. Istidraj', detailUr: '• رسول: جسے نئی شریعت اور کتاب دی گئی ہو؛ نبی: ہر پیغمبر (چاہے پہلی شریعت کا تابع ہو)۔ پہلے نبی: آدمؑ؛ آخری اور سب سے افضل: محمد ﷺ۔\n• معجزہ: نبی سے؛ کرامت: شریعت کے پابند ولی سے؛ استدراج/جادو: خلافِ شرع شخص سے۔', detailEn: '• Rasul: Given a new Shari‘ah & book; Nabi: Every Prophet. First: Adam (AS); Final & highest: Muhammad ﷺ.\n• Mu‘jizah: Through a Prophet; Karamah: Through a Shari‘ah-abiding Wali; Istidraj/Magic: Through one violating Shari‘ah.', ref: { part: 2, ch: 'ch_028', page: 50 } }
          ]
        },
        {
          id: 'aq_rulings',
          tagUr: '۸ شرعی درجات',
          tagEn: '8 Shari‘ah Levels',
          titleUr: 'شرعی احکام کے ۸ درجات (فرض سے حرام تک)',
          titleEn: 'The 8-Level Shari‘ah Rulings Ladder (Fard → Haram)',
          ref: { part: 3, ch: 'ch_065', page: 119 },
          children: [
            { id: 'aq_r1', ruling: 'fard', titleUr: '۱۔ فرض (دلیلِ قطعی) — فرضِ عین اور فرضِ کفایہ', titleEn: '1. Fard (Decisive Proof) — Fard ‘Ayn & Fard Kifayah', detailUr: 'بلا عذر چھوڑنے والا فاسق و عذاب کا مستحق؛ انکار کرنے والا کافر۔ عین: ہر ایک پر؛ کفایہ: چند کے ادا کرنے سے سب بری۔', detailEn: 'Omitting without excuse = sinful/Fasiq; denying = Kufr. ‘Ayn: individual; Kifayah: communal.', ref: { part: 3, ch: 'ch_065', page: 119 } },
            { id: 'aq_r2', ruling: 'wajib', titleUr: '۲۔ واجب (دلیلِ ظنّی)', titleEn: '2. Wajib (Presumptive Proof)', detailUr: 'بلا عذر چھوڑنے والا فاسق و گنہگار؛ انکار کرنے والا کافر نہیں ہوتا۔', detailEn: 'Omitting without excuse = sinful/Fasiq; denying does not cause Kufr.', ref: { part: 3, ch: 'ch_065', page: 119 } },
            { id: 'aq_r3', ruling: 'sunnah', titleUr: '۳–۴۔ سنتِ مؤکدہ اور سنتِ غیر مؤکدہ (سننِ زوائد)', titleEn: '3–4. Sunnah Mu’akkadah & Sunnah Ghayr Mu’akkadah', detailUr: 'مؤکدہ: حضور ﷺ نے ہمیشہ پابندی سے کیا، چھوڑنے کی عادت سخت گناہ۔ غیر مؤکدہ: اکثر کیا کبھی چھوڑا، مستحب سے زیادہ ثواب اور چھوڑنے پر گناہ نہیں۔', detailEn: 'Mu’akkadah: consistently practiced; habitually leaving is grave sin. Ghayr Mu’akkadah: more reward than Mustahab, no sin if omitted.', ref: { part: 3, ch: 'ch_065', page: 120 } },
            { id: 'aq_r4', ruling: 'mustahab', titleUr: '۵۔ نفل / مستحب / مندوب / تطوّع', titleEn: '5. Nafl / Mustahab / Mandub / Tatawwu‘', detailUr: 'کرنے میں ثواب اور چھوڑنے میں کوئی گناہ یا عذاب نہیں۔', detailEn: 'Rewarded when done; no sin or blame if omitted.', ref: { part: 3, ch: 'ch_065', page: 120 } },
            { id: 'aq_r5', ruling: 'mubah', titleUr: '۶۔ مباح (جائز)', titleEn: '6. Mubah (Permissible / Neutral)', detailUr: 'کرنے میں ثواب نہ ہو اور نہ کرنے میں گناہ نہ ہو۔', detailEn: 'Neither reward nor sin on its own.', ref: { part: 3, ch: 'ch_065', page: 121 } },
            { id: 'aq_r6', ruling: 'makruh', titleUr: '۷۔ مکروہِ تنزیہی اور مکروہِ تحریمی', titleEn: '7. Makruh Tanzihi & Makruh Tahrimi', detailUr: 'تنزیہی: چھوڑنے پر ثواب، کرنے پر عذاب نہیں مگر ناپسندیدہ۔ تحریمی: دلیلِ ظنّی سے ممنوع، کرنے والا گنہگار (منکر کافر نہیں)۔', detailEn: 'Tanzihi: avoiding rewarded, doing not punished. Tahrimi: prohibited by presumptive proof, doing is sinful (denying is not Kufr).', ref: { part: 3, ch: 'ch_065', page: 121 } },
            { id: 'aq_r7', ruling: 'haram', titleUr: '۸۔ حرام (دلیلِ قطعی سے ممنوع)', titleEn: '8. Haram (Categorically Forbidden)', detailUr: 'کرنے والا فاسق و عذاب کا مستحق؛ اِس کی حرمت کا انکار کرنے والا کافر۔', detailEn: 'Doing is grave sin (Fasiq); denying its prohibition is Kufr.', ref: { part: 3, ch: 'ch_065', page: 121 } }
          ]
        },
        {
          id: 'aq_sins',
          tagUr: 'گناہ اور توبہ',
          tagEn: 'Sins & Tawbah',
          titleUr: 'گناہوں کے درجات (کفر، شرک، بدعت، کبائر) اور توبہ کی شرائط',
          titleEn: 'Hierarchy of Sins (Kufr, Shirk, Bid‘ah, Major Sins) & Tawbah',
          ref: { part: 4, ch: 'ch_084', page: 161 },
          children: [
            { id: 'aq_s1', ruling: 'haram', titleUr: 'کفر اور شرک (سب سے بڑا گناہ — اسلام سے خارج)', titleEn: 'Kufr & Shirk (Greatest Sin — Exits Islam)', detailUr: '• شرک فی الذات: دو یا زیادہ خدا ماننا۔\n• شرک فی الصفات کی ۵ اقسام: (۱) قدرت، (۲) علمِ غیب، (۳) سمع و بصر، (۴) حکم، (۵) عبادت (سجدہ، طواف، نذر)۔\n• ۱۴ افعالِ شرکیہ: نجومی/فال، تعزیہ، علم، قبروں پر چڑھاوا/میلہ، غیر اللہ کی قسم، حاجت روا پکارنا وغیرہ۔', detailEn: '• Shirk in Essence (Dhat): Multiple deities.\n• 5 Types of Shirk in Attributes: (1) Power, (2) Knowledge of Unseen, (3) Hearing/Sight, (4) Sovereign Command, (5) Worship.\n• Avoid all 14 polytheistic practices (astrology, divination, grave offerings, oaths by other than Allah, etc.).', ref: { part: 4, ch: 'ch_084', page: 162 } },
            { id: 'aq_s2', ruling: 'makruh', titleUr: 'بدعت (مُبتَدِع) اور گناہِ کبیرہ (فاسق)', titleEn: 'Bid‘ah (Mubtadi‘) & Major Sins (Fasiq)', detailUr: '• بدعت: جو کام قرآن، حدیث اور قرونِ ثلاثہ میں نہ ہو اور دین سمجھ کر کیا جائے (جیسے پختہ قبریں، گنبد، عرس، قبروں پر چراغ/غلاف، میت کے گھر کھانے پر جمع ہونا) — ایمان ناقص ہوتا ہے۔\n• کبائر: جھوٹ، ترکِ نماز/روزہ/زکوٰۃ، سود، غیبت، چوری، والدین و استاد کی نافرمانی وغیرہ — مسلمان رہتا ہے مگر فاسق ہے۔', detailEn: '• Bid‘ah: Invented religious act with no basis in Qur’an/Sunnah/early 3 generations (e.g., cemented graves, domes, ‘urs, grave lamps/sheets, gathering to eat at deceased’s house) — renders faith deficient.\n• Major sins (Fasiq): Lies, abandoning Salah/Roza/Zakah, Riba, backbiting, disobeying parents/teachers, etc.', ref: { part: 4, ch: 'ch_085', page: 164 } },
            { id: 'aq_s3', ruling: 'sunnah', titleUr: 'توبہ کا شجرہ: حقوق اللہ بمقابلہ حقوق العباد', titleEn: 'Tawbah Tree: Rights of Allah vs. Rights of Servants', detailUr: '• اصلی توبہ: ندامت + اللہ کے حضور رو کر معافی + آئندہ نہ کرنے کا پکا عہد (موت کے غرغرے سے پہلے ہر وقت مقبول)۔\n• حقوق اللہ: سچی توبہ سے معاف (حتیٰ کہ کفر و شرک بھی)۔\n• حقوق العباد: پہلے بندے کا حق ادا کرے یا معاف کرائے، پھر اللہ سے توبہ کرے۔', detailEn: '• True Tawbah: Deep remorse + imploring Allah + firm resolve never to repeat (accepted anytime before death throes).\n• Rights of Allah: Forgiven by sincere Tawbah (even Kufr/Shirk).\n• Rights of Servants: Must first restore the right or seek their pardon, then repent to Allah.', ref: { part: 4, ch: 'ch_086', page: 166 } }
          ]
        }
      ]
    }
  ];

  // Map any chapter ID to the most relevant Appendix Topic for 1-tap contextual launch!
  const CHAPTER_TO_TOPIC = {};
  TOPICS.forEach((tp) => {
    (tp.chapters || []).forEach((chId) => {
      if (!CHAPTER_TO_TOPIC[chId]) CHAPTER_TO_TOPIC[chId] = tp.id;
    });
  });

  // Collect all leaf/memorizable items for progress counting
  function countNodes(nodes) {
    let total = 0;
    const walk = (arr) => {
      (arr || []).forEach((n) => {
        if (n.children && n.children.length) walk(n.children);
        else total += 1;
      });
    };
    walk(nodes);
    return total;
  }

  function getLeafIds(nodes) {
    const ids = [];
    const walk = (arr) => {
      (arr || []).forEach((n) => {
        if (n.children && n.children.length) walk(n.children);
        else if (n.id) ids.push(n.id);
      });
    };
    walk(nodes);
    return ids;
  }

  global.TALEEM_APPENDIX = {
    version: '5.1.0',
    RULINGS,
    TOPICS,
    CHAPTER_TO_TOPIC,
    countNodes,
    getLeafIds
  };
})(window);
