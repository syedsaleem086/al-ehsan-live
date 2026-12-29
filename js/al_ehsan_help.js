/**
 * Al-Ehsan Interactive Help Center (v1.0.0)
 * Enterprise-Grade · Simple · Zero Clutter · Interactive Sandboxes & 60s Tour
 * Bilingual EN (LTR) + UR (RTL Jameel Noori Nastaleeq) · 3 Themes · 100% Offline
 */
(function (global) {
    'use strict';

    const MODAL_ID = 'ae-help-modal';

    const TASBEEH_PHRASES = Object.freeze([
        { ar: 'سُبْحَانَ اللّٰهِ', en: 'SubhanAllah', ur: 'سبحان اللہ', target: 33 },
        { ar: 'اَلْحَمْدُ لِلّٰهِ', en: 'Alhamdulillah', ur: 'الحمد للہ', target: 33 },
        { ar: 'اَللّٰهُ أَكْبَرُ', en: 'Allahu Akbar', ur: 'اللہ اکبر', target: 34 }
    ]);

    const SEARCH_SHORTCUTS = Object.freeze([
        {
            q: '2:255',
            labelUr: '2:255',
            desc: 'Jumps directly to Ayat-ul-Kursi (Surah Al-Baqarah, Ayah 255) with Hanafi script and Tafsir.',
            descUr: 'فوری طور پر سورۃ البقرہ کی آیت الکرسی (2:255) مع حنفی رسم الخط اور تفسیر کھولتا ہے۔',
            act: 'search-2-255'
        },
        {
            q: 'Yaseen',
            labelUr: 'یٰسٓ',
            desc: 'Opens Surah Yaseen (36) or lets you jump straight into its 15-Line Mushaf pages.',
            descUr: 'سورۃ یٰسین (36) یا اس کے 15 سطری مصحف کے صفحات فوری کھولتا ہے۔',
            act: 'search-yaseen'
        },
        {
            q: 'Wudu',
            labelUr: 'وضو',
            desc: 'Finds Hanafi Wudu Masaail, Faraiz, Sunan, Nullifiers, and Masnoon Wudu Duas.',
            descUr: 'حنفی وضو کے فرائض، سنتیں، نواقض اور وضو کی مسنون دعائیں فوری دکھاتا ہے۔',
            act: 'search-wudu'
        },
        {
            q: 'Anxiety',
            labelUr: 'پریشانی',
            desc: 'Opens Masnoon Duas for anxiety, peace of heart, and Prophetic solace including Ayat-e-Karimah.',
            descUr: 'پریشانی، بے چینی اور قلبی سکون کی مسنون دعائیں بشمول آیتِ کریمہ کھولتا ہے۔',
            act: 'search-anxiety'
        }
    ]);

    const state = {
        view: 'home', // 'home' | 'category' | 'tour'
        categoryId: null,
        query: '',
        tourIdx: 0,
        demoReadMode: 'mushaf15', // 'normal' | 'mushaf15' | 'wbw'
        demoTasbeehPhase: 0,
        demoTasbeehCount: 0,
        demoShortcut: '2:255',
        openerEl: null,
        open: false,
        prevBodyOverflow: '',
        histDepth: 0
    };

    function isUr() {
        if (global.AE && typeof global.AE.isUr === 'function') {
            try { return !!global.AE.isUr(); } catch (_) { /* ignore */ }
        }
        const r = document.documentElement;
        return !!(r && (r.getAttribute('data-lang') === 'ur' || r.dir === 'rtl'));
    }

    function t(en, ur) {
        return isUr() && ur ? ur : en;
    }

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getCurrentTheme() {
        if (global.AE && global.AE.state && global.AE.state.theme) {
            return global.AE.state.theme;
        }
        return document.documentElement.getAttribute('data-theme') || 'golden-glint';
    }

    function isSeniorMode() {
        if (global.AE && global.AE.state && typeof global.AE.state.seniorMode === 'boolean') {
            return global.AE.state.seniorMode;
        }
        const h = document.documentElement;
        const ds = h.getAttribute('data-senior');
        return ds === 'on' || ds === '1' || h.classList.contains('senior-mode');
    }

    const HELP_CATEGORIES = Object.freeze([
        {
            id: 'sanctuary',
            icon: 'grid_view',
            art: 'icons/help_hero_sanctuary.webp',
            title: 'Getting Around & 6-Tile Sanctuary',
            titleUr: 'ایپ میں رہنمائی اور 6 خانے',
            sub: 'Home Context Strip · 3-Click · Search',
            subUr: 'ہوم کارڈ · 3 کلک نیویگیشن · تلاش',
            desc: 'Al-Ehsan brings Qur\'an, Worship, Salat, Duas, Masaail, and Learning into a calm 6-tile sanctuary where every screen is at most 3 taps away.',
            descUr: 'الاحسان میں قرآن، عبادات، اوقاتِ نماز، دعائیں، مسائل اور تعلیم سب ایک پُرسکون 6 خانوں والے ہوم پیج پر صرف 3 کلک کی دوری پر ہیں۔',
            sandbox: 'sanctuary-nav',
            guides: [
                {
                    id: 'context-strip',
                    icon: 'home',
                    title: 'Home Context Strip & 6-Tile Sanctuary',
                    titleUr: 'ہوم اسکرین کارڈ اور 6 بنیادی خانے',
                    hint: 'Next prayer countdown + Resume Reading right at the top',
                    hintUr: 'اگلی نماز کا وقت اور تلاوت جاری رکھیں سب سے اوپر',
                    desc: 'Open Al-Ehsan and immediately see the next Hanafi prayer time, Hijri date, and a one-tap Resume tile alongside the 6 calm sanctuary tiles.',
                    descUr: 'الاحسان کھولتے ہی اگلی نماز کا وقت، ہجری تاریخ اور آخری تلاوت جاری رکھنے کا بٹن 6 پُرسکون خانوں کے ساتھ سامنے ہوتا ہے۔',
                    steps: [
                        ['Tap the Home Context Strip to jump straight back to your last Surah, 15-Line Mushaf page, or upcoming Salat.', 'اپنی آخری سورۃ، 15 سطری صفحے یا اگلی نماز پر جانے کے لیے ہوم کارڈ پر ٹیپ کریں۔'],
                        ['Use the 6 main Sanctuary Tiles to open Qur\'an, Ma\'mulat & Zikr, Salat & Qibla, Duas, Hanafi Masaail, or Noorani Qaidah.', '6 بنیادی خانوں سے قرآن، معمولات و ذکر، نماز و قبلہ، دعائیں، حنفی مسائل یا نورانی قاعدہ کھولیں۔']
                    ],
                    tip: ['Every feature in Al-Ehsan follows the 3-Click Rule so elders and students never get lost in nested menus.', 'الاحسان میں ہر سہولت 3 کلک کے اصول پر ہے تاکہ بزرگ اور طلبہ آسانی سے استعمال کر سکیں۔'],
                    actions: [
                        { label: 'Go to Sanctuary Home', labelUr: 'ہوم اسکرین پر جائیں', act: 'open-home' }
                    ]
                },
                {
                    id: 'universal-search-brand',
                    icon: 'search',
                    title: 'Universal Search & Brand Quick Menu',
                    titleUr: 'عالمگیر تلاش اور برانڈ کوئیک مینیو',
                    hint: 'Search Ayahs, Surahs, Duas & Masaail in one bar',
                    hintUr: 'آیات، سورتیں، دعائیں اور مسائل ایک ہی جگہ تلاش کریں',
                    desc: 'Find anything offline across the entire sanctuary or switch sections instantly from the top Brand Quick Menu.',
                    descUr: 'پوری ایپ میں کوئی بھی آیت، دعا یا مسئلہ آف لائن تلاش کریں یا اوپر برانڈ مینیو سے فوری سیکشن بدلیں۔',
                    steps: [
                        ['Tap the Search icon in the top bar to search Surahs, Ayah numbers (like 2:255), Duas, and Masaail.', 'اوپر تلاش کے نشان پر ٹیپ کر کے سورتیں، آیت نمبر (مثلاً 2:255)، دعائیں اور مسائل تلاش کریں۔'],
                        ['Tap the Al-Ehsan emblem/title in the header to open the Brand Quick Menu for instant section switching and theme/language toggles.', 'فوری نیویگیشن، تھیم اور زبان بدلنے کے لیے ہیڈر میں الاحسان نام یا نشان پر ٹیپ کریں۔']
                    ],
                    actions: [
                        { label: 'Open Universal Search', labelUr: 'تلاش کھولیں', act: 'open-search' }
                    ]
                }
            ]
        },
        {
            id: 'quran',
            icon: 'auto_stories',
            art: 'icons/help_reading_modes.webp',
            title: 'Qur\'an, 15-Line Mushaf, Normal Mode & Qaidah',
            titleUr: 'قرآن، 15 سطری مصحف، عام تلاوت اور قاعدہ',
            sub: 'Normal · 15-Line · WBW · Tafsir · Qaidah',
            subUr: 'عام تلاوت · 15 سطری · لفظ بہ لفظ · تفسیر · قاعدہ',
            desc: 'Read with authentic AlQuran Neo Hanafi script and dual-Madd marks across 3 focused reading modes: Normal (Arabic Only or With Translation, pinch-to-zoom up to 64px), 15-Line IndoPak Mushaf (strictly 1 single line per row), and Word-by-Word (WBW), plus offline Tafsir and Noorani Qaidah.',
            descUr: 'مستند القرآن نیو حنفی رسم الخط کے ساتھ 3 تلاوت موڈز میں پڑھیں: عام تلاوت (صرف عربی یا مع ترجمہ، دو انگلیوں سے زوم 64px تک)، 15 سطری انڈوپاک مصحف (ہر قطار میں صرف ایک سطر)، اور لفظ بہ لفظ (WBW)، ساتھ آف لائن تفسیر اور نورانی قاعدہ۔',
            sandbox: 'reading-modes',
            guides: [
                {
                    id: 'mushaf-surahs',
                    icon: 'menu_book',
                    title: '3 Reading Modes: Normal, 15-Line Mushaf & WBW',
                    titleUr: '3 تلاوت موڈز: عام تلاوت، 15 سطری مصحف اور لفظ بہ لفظ',
                    hint: 'Normal (2-finger pinch up to 64px) · 15-Line (1 line/row) · WBW',
                    hintUr: 'عام تلاوت (دو انگلیوں سے زوم 64px تک) · 15 سطری · لفظ بہ لفظ',
                    desc: 'Switch effortlessly between 3 clean reading modes: Normal (continuous Arabic-only Mushaf or Ayah-by-Ayah With Translation), 15-Line IndoPak Mushaf (strictly 1 single line per row for Hifz), and Word-by-Word (WBW) morphology & meanings.',
                    descUr: 'تین صاف ستھرے تلاوت موڈز کے درمیان آسانی سے بدلیں: عام تلاوت (مسلسل صرف عربی یا مع اردو/انگریزی ترجمہ)، 15 سطری انڈوپاک مصحف (حفظ کے لیے ہر قطار میں صرف 1 سطر)، اور لفظ بہ لفظ معانی۔',
                    steps: [
                        ['Use 2-finger pinch-to-zoom directly on the reading canvas to resize Arabic text smoothly (22px to 64px in Normal & WBW), or adjust the Arabic Font Size slider anytime inside Quran Settings (top gear icon).', 'عربی خط کا سائز بدلنے کے لیے صفحے پر دو انگلیوں سے پِنچ زوم کریں (22px سے 64px تک)، یا اوپر سیٹنگز آئیکن میں فونٹ سائز سلائیڈر استعمال کریں۔'],
                        ['15-Line Mushaf keeps strictly 1 single line per row across all 610 pages. Pinching wider gently offers a 1-tap switch to Normal Reading Mode for larger typography.', '15 سطری مصحف تمام 610 صفحات پر ہر قطار میں صرف ایک سطر برقرار رکھتا ہے۔ زیادہ بڑا فونٹ چاہیے تو 1 ٹیپ پر عام تلاوت موڈ کھولیں۔'],
                        ['In Normal Mode, toggle Arabic Only or With Translation right under Bismillah, use calm Auto-Scroll for hands-free Tilawat, and swipe or jump by Para (1 to 30) or Surah (1 to 114).', 'عام تلاوت موڈ میں بسم اللہ کے نیچے صرف عربی یا مع ترجمہ چنیں، پرسکون آٹو اسکرول استعمال کریں، اور پارہ یا سورۃ پر فوری جائیں۔']
                    ],
                    tip: ['All Arabic text uses AlQuran Neo Hanafi Edition with authentic U+0653 Muttasil/Lazim, U+06E4 Munfasil, and U+0670 Khari Zabar. Adjust Font Size anytime via 2-finger pinch or Quran Settings.', 'تمام عربی متن مستند حنفی رسم الخط اور مکمل اعراب و مدات کے ساتھ پیش کیا جاتا ہے۔ دو انگلیوں کے زوم یا سیٹنگز سے فونٹ سائز بدلیں۔'],
                    actions: [
                        { label: 'Open 15-Line Mushaf', labelUr: '15 سطری مصحف کھولیں', act: 'open-mushaf' },
                        { label: 'Normal Reading Mode', labelUr: 'عام تلاوت موڈ', act: 'open-normal-reading' }
                    ]
                },
                {
                    id: 'tafsir-qaidah',
                    icon: 'school',
                    title: 'Offline Tafsir & Interactive Noorani Qaidah',
                    titleUr: 'آف لائن تفسیر اور انٹرایکٹو نورانی قاعدہ',
                    hint: 'Classical commentary + 29-lesson Hardoi Noorani Qaidah',
                    hintUr: 'مستند تفسیر اور 29 اسباق پر مشتمل نورانی قاعدہ',
                    desc: 'Study authentic Urdu and English Tafsir alongside the complete Noorani Qaidah for children, adults, and Tajweed beginners.',
                    descUr: 'مستند اردو و انگریزی تفسیر کا مطالعہ کریں اور بچوں و بڑوں کے لیے مکمل نورانی قاعدہ سے تجوید سیکھیں۔',
                    steps: [
                        ['Open Tafsir from any Ayah or via the Qur\'an section to read commentary completely offline.', 'کسی بھی آیت سے یا قرآن سیکشن سے مکمل آف لائن تفسیر کھولیں۔'],
                        ['Open Noorani Qaidah to practice letters, harakaat, madd, and Tajweed rules with crisp Hanafi calligraphy.', 'حروف، حرکات اور تجوید کی مشق کے لیے نورانی قاعدہ کھولیں۔']
                    ],
                    actions: [
                        { label: 'Open Tafsir', labelUr: 'تفسیر کھولیں', act: 'open-tafsir' },
                        { label: 'Open Noorani Qaidah', labelUr: 'نورانی قاعدہ کھولیں', act: 'open-qaidah' }
                    ]
                }
            ]
        },
        {
            id: 'worship',
            icon: 'self_improvement',
            art: 'icons/help_wazifa_worship.webp',
            title: 'Naqshbandi Ma\'mulat & Zikr / Wazaif',
            titleUr: 'نقشبندی معمولات اور ذکر و وظائف',
            sub: 'Daily Ma\'mulat · Smart Tasbeeh · Wazaif',
            subUr: 'روزانہ معمولات · اسمارٹ تسبیح · وظائف',
            desc: 'Maintain your daily Naqshbandi Ma\'mulat, Shajarah, Masnoon Azkar, Durood Sharif, and custom Zikr counts with a serene Smart Tasbeeh counter.',
            descUr: 'اپنے روزانہ نقشبندی معمولات، شجرہ، مسنون اذکار، درود شریف اور اسمارٹ تسبیح کاؤنٹر کے ساتھ استقامت پیدا کریں۔',
            sandbox: 'tasbeeh-demo',
            guides: [
                {
                    id: 'mamulat-wazaif',
                    icon: 'volunteer_activism',
                    title: 'Daily Naqshbandi Ma\'mulat & Awrad',
                    titleUr: 'روزانہ نقشبندی معمولات اور اوراد',
                    hint: 'Morning, Evening & Night routines organized peacefully',
                    hintUr: 'صبح، شام اور رات کے معمولات ترتیب وار',
                    desc: 'Follow structured daily spiritual routines with authentic vocalized Arabic, Urdu & English meaning, and built-in repetition targets.',
                    descUr: 'صبح و شام کے مسنون و نقشبندی اوراد مکمل اعراب، ترجمہ اور تعدادِ تکرار کے ساتھ ادا کریں۔',
                    steps: [
                        ['Open Ma\'mulat & Zikr from the Sanctuary Home and pick Morning, Evening, or Daily Wazaif.', 'ہوم پیج سے معمولات و ذکر کھولیں اور صبح، شام یا روزانہ وظائف چنیں۔'],
                        ['Tap any Zikr card to increment its target count cleanly with subtle progress feedback.', 'کسی بھی ذکر کارڈ پر ٹیپ کر کے آسانی سے تعداد گنیں۔']
                    ],
                    actions: [
                        { label: 'Open Ma\'mulat & Zikr', labelUr: 'معمولات و ذکر کھولیں', act: 'open-worship' }
                    ]
                },
                {
                    id: 'smart-tasbeeh',
                    icon: 'fingerprint',
                    title: 'Smart Tasbeeh Counter & Targets',
                    titleUr: 'اسمارٹ تسبیح کاؤنٹر اور اہداف',
                    hint: 'Tasbeeh-e-Fatimah (33-33-34) · Custom targets · On-device history',
                    hintUr: 'تسبیحِ فاطمہ (33-33-34) · ذاتی اہداف · محفوظ ریکارڈ',
                    desc: 'Count effortlessly with large touch targets, automatic phase transitions for Tasbeeh-e-Fatimah, and saved daily totals.',
                    descUr: 'بڑے بٹن، تسبیحِ فاطمہ کی خودکار تبدیلی اور روزانہ ریکارڈ کے ساتھ آسانی سے تسبیح پڑھیں۔',
                    steps: [
                        ['Open Smart Tasbeeh and select Tasbeeh-e-Fatimah, Istighfar, Durood, or a custom target (33, 100, 313, 1000).', 'اسمارٹ تسبیح کھولیں اور تسبیحِ فاطمہ، استغفار، درود یا اپنا ہدف چنیں۔'],
                        ['Tap anywhere on the large bead button to count; your totals stay private on your device.', 'بڑے بٹن پر ٹیپ کر کے گنتی کریں؛ آپ کا ریکارڈ صرف آپ کی ڈیوائس پر محفوظ رہتا ہے۔']
                    ],
                    actions: [
                        { label: 'Open Smart Tasbeeh', labelUr: 'اسمارٹ تسبیح کھولیں', act: 'open-tasbeeh' }
                    ]
                }
            ]
        },
        {
            id: 'salat',
            icon: 'mosque',
            art: 'icons/help_wazifa_worship.webp',
            title: 'Salat Timings, Qibla, In-Flight & Qaza',
            titleUr: 'اوقاتِ نماز، قبلہ، پرواز اور قضائے عمری',
            sub: 'Hanafi Times · Qibla · In-Flight · Qaza-e-Umri',
            subUr: 'حنفی اوقات · قبلہ · دورانِ پرواز · قضائے عمری',
            desc: 'Accurate Hanafi prayer timings, live Qibla compass, offline In-Flight Namaz calculator, and a completely private Qaza-e-Umri ledger.',
            descUr: 'درست حنفی اوقاتِ نماز، قبلہ کمپاس، دورانِ پرواز نماز کیلکولیٹر اور مکمل پرائیویٹ قضائے عمری حساب۔',
            sandbox: 'salat-flow',
            guides: [
                {
                    id: 'hanafi-salat-qibla',
                    icon: 'explore',
                    title: 'Hanafi Salat Timings & Live Qibla Compass',
                    titleUr: 'حنفی اوقاتِ نماز اور قبلہ کمپاس',
                    hint: 'Karachi / Hanafi Asr (Mithl-e-Thani) · 100% offline',
                    hintUr: 'حنفی عصر (مثلِ ثانی) اور 100 فیصد آف لائن حساب',
                    desc: 'Calculate Fajr, Sunrise, Dhuhr, Hanafi Asr, Maghrib, and Isha locally on your device without sending your GPS coordinates anywhere.',
                    descUr: 'فجر، طلوع، ظہر، حنفی عصر، مغرب اور عشاء کے اوقات آپ کی لوکیشن کہیں بھیجے بغیر فون پر ہی نکالے جاتے ہیں۔',
                    steps: [
                        ['Open Salat & Qibla and choose your city from the built-in offline directory or tap Use My Location.', 'نماز و قبلہ کھولیں اور آف لائن فہرست سے اپنا شہر چنیں یا لوکیشن استعمال کریں۔'],
                        ['Switch to the Qibla tab and hold your phone flat to align the Ka\'bah pointer.', 'قبلہ ٹیب کھولیں اور فون سیدھا رکھ کر کعبہ کا رخ معلوم کریں۔']
                    ],
                    actions: [
                        { label: 'Open Salat Timings', labelUr: 'اوقاتِ نماز کھولیں', act: 'open-salat' },
                        { label: 'Open Qibla Compass', labelUr: 'قبلہ کمپاس کھولیں', act: 'open-qibla' }
                    ]
                },
                {
                    id: 'inflight-qaza',
                    icon: 'flight',
                    title: 'In-Flight Namaz & Private Qaza-e-Umri Tracker',
                    titleUr: 'دورانِ پرواز نماز اور قضائے عمری ٹریکر',
                    hint: 'Airport route prayer times + local-only Qaza ledger',
                    hintUr: 'ایئرپورٹ روٹ اوقاتِ نماز اور نجی قضائے عمری ریکارڈ',
                    desc: 'Never miss prayers while flying across time zones, and steadily complete missed prayers using the respectful Qaza-e-Umri calculator.',
                    descUr: 'فضائی سفر کے دوران درست اوقاتِ نماز معلوم کریں اور قضائے عمری کیلکولیٹر سے اپنی قضا نمازیں تسلسل سے ادا کریں۔',
                    steps: [
                        ['In-Flight Namaz: Pick departure and arrival airports plus flight time to see great-circle prayer windows and Qibla direction completely offline.', 'دورانِ پرواز نماز: روانگی اور آمد کے ایئرپورٹ اور وقت درج کر کے آف لائن اوقاتِ نماز اور قبلہ رخ دیکھیں۔'],
                        ['Qaza-e-Umri: Enter years or custom counts for Fajr, Dhuhr, Asr, Maghrib, Isha, and Witr, then log completed prayers daily.', 'قضائے عمری: فجر تا وتر اپنی قضا نمازوں کا حساب درج کریں اور روزانہ ادا کی گئی نمازیں کم کرتے جائیں۔']
                    ],
                    tip: ['Your Qaza-e-Umri ledger is stored strictly in local device storage and is never uploaded or shared with anyone.', 'آپ کی قضائے عمری کا ریکارڈ مکمل طور پر نجی ہے اور صرف آپ کے فون پر محفوظ رہتا ہے۔'],
                    actions: [
                        { label: 'Open In-Flight Namaz', labelUr: 'دورانِ پرواز نماز', act: 'open-inflight' },
                        { label: 'Open Qaza-e-Umri', labelUr: 'قضائے عمری کھولیں', act: 'open-qaza' }
                    ]
                }
            ]
        },
        {
            id: 'duas_masaail',
            icon: 'menu_book',
            art: 'icons/help_hifz_study.webp',
            title: 'Masnoon Duas & Hanafi Masaail',
            titleUr: 'مسنون دعائیں اور حنفی مسائل',
            sub: 'Daily Duas · Authentic Fiqh · Instant Search',
            subUr: 'روزمرہ دعائیں · مستند فقہ · فوری تلاش',
            desc: 'Browse categorized Masnoon Duas with complete tashkeel and search authentic Hanafi Masaail for Wudu, Ghusl, Salat, Fasting, Zakat, and daily life.',
            descUr: 'مکمل اعراب والی مسنون دعائیں اور وضو، غسل، نماز، روزہ، زکوٰۃ اور روزمرہ زندگی کے مستند حنفی مسائل تلاش کریں۔',
            sandbox: 'search-shortcuts',
            guides: [
                {
                    id: 'masnoon-duas',
                    icon: 'favorite',
                    title: 'Categorized Masnoon Duas & Protection',
                    titleUr: 'مسنون دعائیں اور حفاظت کے اذکار',
                    hint: 'Morning/Evening, Travel, Illness, Anxiety, Home & Masjid',
                    hintUr: 'صبح و شام، سفر، بیماری، پریشانی، گھر اور مسجد کی دعائیں',
                    desc: 'Every Dua features crisp AlQuran Neo Arabic script, complete Hanafi tashkeel & Madd marks, and clean Urdu/English translations.',
                    descUr: 'ہر دعا مستند القرآن نیو عربی رسم الخط، مکمل اعراب اور صاف اردو و انگریزی ترجمے کے ساتھ موجود ہے۔',
                    steps: [
                        ['Open Masnoon Duas from Home and filter by topic such as Anxiety, Travel, Protection, or Salah.', 'ہوم پیج سے مسنون دعائیں کھولیں اور پریشانی، سفر یا حفاظت کے موضوعات منتخب کریں۔'],
                        ['Bookmark frequently recited Duas for instant access anytime, even offline.', 'روزانہ پڑھی جانے والی دعاؤں کو بک مارک کر کے فوری رسائی حاصل کریں۔']
                    ],
                    actions: [
                        { label: 'Open Masnoon Duas', labelUr: 'مسنون دعائیں کھولیں', act: 'open-duas' }
                    ]
                },
                {
                    id: 'hanafi-masaail',
                    icon: 'gavel',
                    title: 'Authentic Hanafi Masaail Library',
                    titleUr: 'مستند حنفی مسائل لائبریری',
                    hint: 'Clear Q&A on Purity, Namaz, Sajdah Sahw, Travel & Roza',
                    hintUr: 'طہارت، نماز، سجدہ سہو، سفر اور روزے کے واضح مسائل',
                    desc: 'Get quick, structured Hanafi rulings organized by topic so you can verify everyday rulings in seconds.',
                    descUr: 'طہارت، نماز، سجدہ سہو، قصر اور روزے کے مستند حنفی مسائل چند سیکنڈ میں واضح انداز میں پڑھیں۔',
                    steps: [
                        ['Open Hanafi Masaail from Home or search keywords like Wudu, Sajdah Sahw, or Musafir.', 'ہوم پیج سے حنفی مسائل کھولیں یا وضو، سجدہ سہو یا مسافر جیسے الفاظ تلاش کریں۔'],
                        ['Switch seamlessly between English and Urdu (Jameel Noori Nastaleeq) from the top bar.', 'اوپر بار سے کسی بھی وقت انگریزی اور اردو (جمیل نوری نستعلیق) میں تبدیل کریں۔']
                    ],
                    actions: [
                        { label: 'Open Hanafi Masaail', labelUr: 'حنفی مسائل کھولیں', act: 'open-masaail' }
                    ]
                }
            ]
        },
        {
            id: 'settings',
            icon: 'tune',
            art: 'icons/help_hifz_study.webp',
            title: '3 Themes, Senior Mode, Wudu Gate & Backup',
            titleUr: 'تھیمز، سینیئر موڈ، وضو گیٹ اور بیک اپ',
            sub: 'Golden Glint · Dark · Classic · Senior 140%',
            subUr: 'گولڈن گلنٹ · ڈارک · کلاسک · سینیئر موڈ',
            desc: 'Tailor Al-Ehsan to your eyes and habits with 3 museum-grade themes, 140% Senior Mode, optional Wudu Gate, and private JSON backup.',
            descUr: 'اپنی آنکھوں کے آرام کے لیے 3 دلکش تھیمز، 140 فیصد سینیئر موڈ، اختیاری وضو گیٹ اور پرائیویٹ بیک اپ سیٹ کریں۔',
            sandbox: 'theme-senior-demo',
            guides: [
                {
                    id: 'themes-senior',
                    icon: 'contrast',
                    title: '3 Curated Themes & Senior Mode (140%)',
                    titleUr: '3 معیاری تھیمز اور سینیئر موڈ (140%)',
                    hint: 'Golden Glint (default), Dark Luxury & Classic Light',
                    hintUr: 'گولڈن گلنٹ، ڈارک لگژری اور کلاسک لائٹ',
                    desc: 'Read comfortably day or night, and turn on Senior Mode for enlarged text and extra-generous touch targets across the entire app.',
                    descUr: 'دن یا رات آرام دہ مطالعہ کریں، اور بزرگ حضرات کے لیے سینیئر موڈ آن کر کے تحریر اور بٹن 140 فیصد بڑے کریں۔',
                    steps: [
                        ['Open Settings or use the live sandbox above to switch between Golden Glint, Dark Luxury, and Classic Light.', 'سیٹنگز یا اوپر موجود لائیو ڈیمو سے گولڈن گلنٹ، ڈارک لگژری یا کلاسک لائٹ تھیم منتخب کریں۔'],
                        ['Toggle Senior Mode ON for 140% scaled typography with zero horizontal overflow.', 'بڑی تحریر اور آسان ٹیپ کے لیے سینیئر موڈ آن کریں۔']
                    ],
                    actions: [
                        { label: 'Open Settings', labelUr: 'سیٹنگز کھولیں', act: 'open-settings' }
                    ]
                },
                {
                    id: 'wudu-backup',
                    icon: 'shield',
                    title: 'Optional Wudu Gate & Offline JSON Backup',
                    titleUr: 'اختیاری وضو گیٹ اور آف لائن بیک اپ',
                    hint: 'Wudu Gate is OFF by default · Export/Import JSON anytime',
                    hintUr: 'وضو گیٹ پہلے سے بند ہے · کسی بھی وقت بیک اپ محفوظ کریں',
                    desc: 'Enable a gentle Wudu reminder before opening the Mushaf if desired, and export a private JSON backup file before changing devices.',
                    descUr: 'اگر آپ چاہیں تو مصحف کھولنے سے پہلے باوضو ہونے کی یاد دہانی (وضو گیٹ) آن کریں، اور فون بدلتے وقت بیک اپ فائل محفوظ کریں۔',
                    steps: [
                        ['In Settings, toggle Optional Wudu Gate ON only if you want a respectful purity reminder before opening Qur\'an pages.', 'اگر آپ قرآن کھولنے سے پہلے وضو کی یاد دہانی چاہتے ہیں تو سیٹنگز سے وضو گیٹ آن کریں۔'],
                        ['Tap Export Backup (.json) to save your Bookmarks, Qaza-e-Umri counts, Tasbeeh totals, and preferences locally.', 'اپنے بک مارکس، قضائے عمری، تسبیح اور ترتیبات محفوظ کرنے کے لیے Export Backup (.json) پر ٹیپ کریں۔']
                    ],
                    actions: [
                        { label: 'Export Backup (.json)', labelUr: 'بیک اپ محفوظ کریں', act: 'export-backup' },
                        { label: 'Open Settings', labelUr: 'سیٹنگز کھولیں', act: 'open-settings' }
                    ]
                }
            ]
        }
    ]);

    const TOUR_STEPS = Object.freeze([
        {
            art: 'icons/help_hero_sanctuary.webp',
            kicker: 'Step 1 of 5 · Welcome',
            kickerUr: 'مرحلہ 1 از 5 · خوش آمدید',
            title: 'Welcome to Al-Ehsan Islamic Sanctuary',
            titleUr: 'الاحسان اسلامی سینکچوری میں خوش آمدید',
            text: 'A calm, ad-free, 100% offline sanctuary built for everyday worship and study. Everything lives cleanly inside 6 Sanctuary Tiles and the top Home Context Strip.',
            textUr: 'روزمرہ عبادت اور دینی مطالعہ کے لیے ایک پُرسکون، اشتہارات سے پاک اور 100 فیصد آف لائن ایپ۔ سب کچھ 6 صاف خانوں میں موجود ہے۔',
            bullets: [
                ['Authentic AlQuran Neo Hanafi script & Jameel Noori Urdu', 'مستند القرآن نیو حنفی رسم الخط اور جمیل نوری نستعلیق اردو'],
                ['3 curated themes: Golden Glint, Dark Luxury & Classic Light', '3 معیاری تھیمز: گولڈن گلنٹ، ڈارک لگژری اور کلاسک لائٹ'],
                ['Instant EN / اردو toggle & Senior Mode (140%) for elders', 'فوری انگریزی / اردو تبدیلی اور بزرگوں کے لیے سینیئر موڈ']
            ],
            action: { label: 'Open 15-Line Mushaf', labelUr: '15 سطری مصحف کھولیں', act: 'open-mushaf' }
        },
        {
            art: 'icons/help_reading_modes.webp',
            kicker: 'Step 2 of 5 · Qur\'an & Learning',
            kickerUr: 'مرحلہ 2 از 5 · قرآن اور تعلیم',
            title: '15-Line Mushaf, Normal Reading, Tafsir & Qaidah',
            titleUr: '15 سطری مصحف، عام تلاوت، تفسیر اور قاعدہ',
            text: 'Recite from the authentic 15-Line IndoPak Mushaf (strictly 1 single line per row, with 1-tap switch to Normal Reading Mode for larger font), or read in Normal (Continuous) Reading Mode with Arabic font scalable up to 64px, offline Tafsir, and Noorani Qaidah.',
            textUr: 'مستند 15 سطری انڈوپاک مصحف (ہر قطار میں صرف 1 سطر اور بڑے فونٹ کے لیے 1 ٹیپ پر عام تلاوت موڈ) سے تلاوت کریں، یا عام (مسلسل) تلاوت موڈ میں 64px تک بڑے عربی فونٹ، تفسیر اور نورانی قاعدہ کے ساتھ پڑھیں۔',
            bullets: [
                ['Normal Mode: Arabic Only or With Translation + 2-finger pinch-to-zoom (up to 64px)', 'عام تلاوت: صرف عربی یا مع ترجمہ + دو انگلیوں سے زوم (64px تک)'],
                ['15-Line IndoPak Mushaf: strictly 1 single line per row + 1-tap switch to Normal Mode', '15 سطری مصحف: ہر قطار میں صرف 1 سطر اور 1 ٹیپ پر عام تلاوت موڈ'],
                ['Word-by-Word (WBW), offline Tafsir & 29-lesson Hardoi Noorani Qaidah', 'لفظ بہ لفظ، آف لائن تفسیر اور 29 اسباق پر مشتمل ہردوئی نورانی قاعدہ']
            ],
            action: { label: 'Open Normal Reading', labelUr: 'عام تلاوت کھولیں', act: 'open-normal-reading' }
        },
        {
            art: 'icons/help_wazifa_worship.webp',
            kicker: 'Step 3 of 5 · Remembrance',
            kickerUr: 'مرحلہ 3 از 5 · ذکر و معمولات',
            title: 'Naqshbandi Ma\'mulat, Zikr & Smart Tasbeeh',
            titleUr: 'نقشبندی معمولات، ذکر اور اسمارٹ تسبیح',
            text: 'Stay consistent with your daily Naqshbandi Ma\'mulat, Morning & Evening Azkar, authentic Duroods, and a distraction-free Smart Tasbeeh counter.',
            textUr: 'اپنے روزانہ نقشبندی معمولات، صبح و شام کے اذکار، درود شریف اور اسمارٹ تسبیح کے ساتھ تسلسل برقرار رکھیں۔',
            bullets: [
                ['Structured daily Ma\'mulat & Masnoon Wazaif', 'ترتیب وار روزانہ معمولات اور مسنون وظائف'],
                ['Tasbeeh-e-Fatimah (33-33-34) & custom dhikr targets', 'تسبیحِ فاطمہ (33-33-34) اور ذاتی ذکر اہداف'],
                ['All counts saved privately on your device', 'تمام گنتی صرف آپ کے فون پر محفوظ']
            ],
            action: { label: 'Open Ma\'mulat & Zikr', labelUr: 'معمولات و ذکر کھولیں', act: 'open-worship' }
        },
        {
            art: 'icons/help_wazifa_worship.webp',
            kicker: 'Step 4 of 5 · Daily Prayers',
            kickerUr: 'مرحلہ 4 از 5 · اوقاتِ نماز و قبلہ',
            title: 'Hanafi Salat, Qibla, In-Flight & Qaza-e-Umri',
            titleUr: 'حنفی اوقاتِ نماز، قبلہ، پرواز اور قضائے عمری',
            text: 'View accurate Hanafi prayer timings, align the live Qibla compass, calculate In-Flight Namaz windows offline, and privately track Qaza-e-Umri prayers.',
            textUr: 'درست حنفی اوقاتِ نماز، قبلہ کمپاس، دورانِ پرواز نماز اور نجی قضائے عمری ٹریکر سب ایک جگہ۔',
            bullets: [
                ['Offline city directory & local GPS prayer calculations', 'آف لائن شہر فہرست اور مکمل پرائیویٹ لوکیشن حساب'],
                ['In-Flight Namaz calculator for international air travel', 'فضائی سفر کے لیے دورانِ پرواز نماز کیلکولیٹر'],
                ['100% private on-device Qaza-e-Umri tracker', '100 فیصد نجی قضائے عمری ریکارڈ']
            ],
            action: { label: 'Open Salat & Qibla', labelUr: 'نماز اور قبلہ کھولیں', act: 'open-salat' }
        },
        {
            art: 'icons/help_hifz_study.webp',
            kicker: 'Step 5 of 5 · Knowledge & Privacy',
            kickerUr: 'مرحلہ 5 از 5 · مسائل، دعائیں اور پرائیویسی',
            title: 'Masnoon Duas, Hanafi Masaail & 100% Privacy',
            titleUr: 'مسنون دعائیں، حنفی مسائل اور مکمل پرائیویسی',
            text: 'Search Masnoon Duas and Hanafi Masaail offline, back up your progress to a JSON file anytime, or flag any issue with an annotated screenshot in one tap.',
            textUr: 'مسنون دعائیں اور حنفی مسائل آف لائن تلاش کریں، بیک اپ محفوظ کریں یا ایک ٹیپ میں اسکرین شاٹ رپورٹ بھیجیں۔',
            bullets: [
                ['Zero ads, zero trackers, zero external CDN dependencies', 'کوئی اشتہار نہیں، کوئی ٹریکنگ نہیں، مکمل آف لائن'],
                ['Optional Wudu Gate (OFF by default) + JSON Backup', 'اختیاری وضو گیٹ (پہلے سے بند) اور بیک اپ سہولت'],
                ['Built-in Flag Screen tool with annotated screenshots', 'اسکرین شاٹ نشان دہی کے ساتھ فوری رپورٹ ٹول']
            ],
            action: { label: 'Open Settings', labelUr: 'سیٹنگز کھولیں', act: 'open-settings' }
        }
    ]);

    const QUICK_FAQS = Object.freeze([
        {
            q: 'Is Wudu Gate turned ON by default?',
            qUr: 'کیا وضو گیٹ پہلے سے آن ہوتا ہے؟',
            a: 'No. Wudu Gate is OFF by default so you can read immediately without interruption. If you would like a respectful reminder to verify Wudu before opening Mushaf pages, you can turn Optional Wudu Gate ON anytime in Settings.',
            aUr: 'نہیں، وضو گیٹ پہلے سے بند (OFF) ہوتا ہے تاکہ تلاوت میں کوئی رکاوٹ نہ ہو۔ اگر آپ مصحف کھولنے سے پہلے وضو کی یاد دہانی چاہتے ہیں تو سیٹنگز سے اسے آن کر سکتے ہیں۔',
            act: { label: 'Open Settings', labelUr: 'سیٹنگز کھولیں', id: 'open-settings' }
        },
        {
            q: 'How do I turn on Senior Mode for larger text?',
            qUr: 'بڑی تحریر کے لیے سینیئر موڈ کیسے آن کروں؟',
            a: 'Open Settings and toggle Senior Mode ON (or test it inside the Settings category sandbox in this Help Center). Senior Mode scales typography to 140% with generous touch targets and zero horizontal scrolling.',
            aUr: 'سیٹنگز کھول کر سینیئر موڈ آن کریں۔ اس سے تمام تحریر 140 فیصد بڑی اور بٹن آرام دہ ہو جاتے ہیں بغیر اسکرین کٹے۔',
            act: { label: 'Open Settings', labelUr: 'سیٹنگز کھولیں', id: 'open-settings' }
        },
        {
            q: 'Does Al-Ehsan really work 100% offline?',
            qUr: 'کیا الاحسان واقعی 100 فیصد آف لائن کام کرتا ہے؟',
            a: 'Yes! All Qur\'an text, 15-Line Mushaf, Noorani Qaidah, Naqshbandi Ma\'mulat, Masnoon Duas, Hanafi Masaail, Salat calculations, Qibla, In-Flight Namaz, Arabic/Urdu fonts, and Help illustrations are bundled locally with zero external dependencies.',
            aUr: 'جی ہاں! قرآن، 15 سطری مصحف، نورانی قاعدہ، معمولات، دعائیں، حنفی مسائل، اوقاتِ نماز، قبلہ، فونٹس اور رہنمائی سب کچھ 100 فیصد آف لائن موجود ہے۔',
            act: { label: 'Open 15-Line Mushaf', labelUr: '15 سطری مصحف کھولیں', id: 'open-mushaf' }
        },
        {
            q: 'How does In-Flight Namaz work on an airplane without Wi-Fi?',
            qUr: 'ہوائی جہاز میں بغیر انٹرنیٹ کے دورانِ پرواز نماز کیسے کام کرتی ہے؟',
            a: 'In-Flight Namaz uses an offline airport database and great-circle spherical astronomy right on your device. Simply choose your departure airport, arrival airport, and takeoff time to see prayer times and Qibla bearing in airplane mode.',
            aUr: 'دورانِ پرواز نماز آف لائن ایئرپورٹ ڈیٹا اور فلکیاتی حسابات استعمال کرتی ہے۔ روانگی، آمد کے ایئرپورٹ اور وقت درج کریں اور ایئرپلین موڈ میں درست اوقات اور قبلہ دیکھیں۔',
            act: { label: 'Open In-Flight Namaz', labelUr: 'دورانِ پرواز نماز', id: 'open-inflight' }
        },
        {
            q: 'Is my Qaza-e-Umri prayer record kept completely private?',
            qUr: 'کیا میرا قضائے عمری ریکارڈ مکمل طور پر پرائیویٹ رہتا ہے؟',
            a: 'Yes, 100%. Your Qaza-e-Umri counts, Tasbeeh tallies, bookmarks, and notes are saved strictly in local storage on your device. Nothing is ever uploaded to any server or shared with third parties.',
            aUr: 'جی ہاں، 100 فیصد! آپ کی قضائے عمری، تسبیح اور بک مارکس صرف آپ کی ڈیوائس پر محفوظ رہتے ہیں اور کبھی کہیں اپ لوڈ نہیں ہوتے۔',
            act: { label: 'Open Qaza-e-Umri', labelUr: 'قضائے عمری کھولیں', id: 'open-qaza' }
        },
        {
            q: 'How do I report a typo, layout bug, or screen issue?',
            qUr: 'کسی لفظ، اعراب یا اسکرین کی غلطی کی رپورٹ کیسے کروں؟',
            a: 'Tap "Flag Screen with Screenshot" in this Help Center (or from the header/menu). Al-Ehsan captures the current view or full page so you can draw a red arrow, box, or highlight over the exact spot and send it straight to Jamia support.',
            aUr: 'مدد سینٹر یا مینیو میں "اسکرین شاٹ رپورٹ" پر ٹیپ کریں۔ ایپ اسکرین شاٹ لے گی جس پر آپ لال تیر یا دائرہ لگا کر جامعہ سپورٹ کو بھیج سکتے ہیں۔',
            act: { label: 'Flag Screen Now', labelUr: 'ابھی رپورٹ کریں', id: 'open-flag-reporter' }
        },
        {
            q: 'How do I back up and restore my data when switching phones?',
            qUr: 'نیا فون لیتے وقت اپنا ڈیٹا کیسے محفوظ اور بحال کروں؟',
            a: 'Go to Settings and tap Export Backup (.json). Save that file in your phone storage, email, or cloud drive. On your new device, open Settings and tap Restore Backup to bring back all bookmarks, Qaza counts, Tasbeeh history, and preferences.',
            aUr: 'سیٹنگز میں جا کر Export Backup (.json) پر ٹیپ کریں اور فائل محفوظ رکھیں۔ نئے فون پر Restore Backup سے تمام بک مارکس، قضائے عمری اور ترتیبات بحال کر لیں۔',
            act: { label: 'Export Backup (.json)', labelUr: 'بیک اپ محفوظ کریں', id: 'export-backup' }
        },
        {
            q: 'How does the Android Back button behave inside Al-Ehsan?',
            qUr: 'الاحسان میں اینڈرائیڈ بیک بٹن کیسے کام کرتا ہے؟',
            a: 'Al-Ehsan uses a smart LIFO (Last-In, First-Out) back stack. Pressing Back first closes any open modal, search query, Help sub-page, or side drawer, then returns to the previous screen or Sanctuary Home instead of unexpectedly exiting the app.',
            aUr: 'الاحسان میں اسمارٹ بیک سسٹم ہے: بیک بٹن دبانے سے پہلے کھلا ہوا ڈائیلاگ، تلاش، مدد کا صفحہ یا مینیو بند ہوتا ہے، پھر پچھلی اسکرین یا ہوم پیج کھلتا ہے۔',
            act: { label: 'Go to Sanctuary Home', labelUr: 'ہوم اسکرین پر جائیں', id: 'open-home' }
        }
    ]);

    function ensureModal() {
        let ov = document.getElementById(MODAL_ID);
        if (ov) return ov;
        ov = document.createElement('div');
        ov.id = MODAL_ID;
        ov.className = 'ae-help-overlay';
        ov.style.overscrollBehavior = 'none';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-label', 'Al-Ehsan Help Center');
        ov.setAttribute('aria-hidden', 'true');
        ov.innerHTML = `
            <div class="aeh-drawer">
                <div class="aeh-topbar" id="aeh-topbar"></div>
                <div class="aeh-body" id="aeh-body"></div>
            </div>`;
        ov.addEventListener('click', (e) => {
            if (e.target === ov) closeHelp();
        });
        document.body.appendChild(ov);
        return ov;
    }

    function navigateAE(route, params) {
        if (!global.AE) return;
        if (typeof global.AE.navigate === 'function') {
            global.AE.navigate(route, params);
        } else if (typeof global.AE.go === 'function') {
            global.AE.go(route, params);
        }
    }

    function runHelpAction(actId) {
        if (!actId) return;
        closeHelp({ skipFocusRestore: true });
        setTimeout(() => {
            try {
                switch (actId) {
                    case 'open-home':
                        navigateAE('home');
                        break;
                    case 'open-mushaf':
                        if (global.AE && typeof global.AE.openMushaf === 'function') global.AE.openMushaf();
                        else navigateAE('quran-mushaf');
                        break;
                    case 'open-normal-reading': {
                        const lastS = (global.AE && global.AE.state && global.AE.state.quran && global.AE.state.quran.lastSurah) || 1;
                        navigateAE('quran-reader', { surah: lastS, ayah: 1, mode: 'normal' });
                        break;
                    }
                    case 'open-quran':
                        navigateAE('quran');
                        break;
                    case 'open-tafsir':
                        navigateAE('quran-tafsir');
                        break;
                    case 'open-qaidah':
                        navigateAE('quran-qaida');
                        break;
                    case 'open-worship':
                        navigateAE('mamulat');
                        break;
                    case 'open-tasbeeh':
                        if (global.AE && typeof global.AE.openTasbeeh === 'function') global.AE.openTasbeeh();
                        else navigateAE('zikr-tasbeeh');
                        break;
                    case 'open-salat':
                        navigateAE('salat');
                        break;
                    case 'open-qibla':
                        navigateAE('salat-qibla');
                        break;
                    case 'open-inflight':
                        navigateAE('salat-inflight');
                        break;
                    case 'open-qaza':
                        navigateAE('salat-qaza');
                        break;
                    case 'open-duas':
                        navigateAE('duas');
                        break;
                    case 'open-masaail':
                        navigateAE('masaail');
                        break;
                    case 'open-search':
                        if (global.AE && typeof global.AE.openSearch === 'function') global.AE.openSearch('');
                        else navigateAE('search', { q: '' });
                        break;
                    case 'search-2-255':
                        if (global.AE && typeof global.AE.openSearch === 'function') global.AE.openSearch('2:255');
                        else navigateAE('search', { q: '2:255' });
                        break;
                    case 'search-yaseen':
                        if (global.AE && typeof global.AE.openSearch === 'function') global.AE.openSearch('Yaseen');
                        else navigateAE('search', { q: 'Yaseen' });
                        break;
                    case 'search-wudu':
                        if (global.AE && typeof global.AE.openSearch === 'function') global.AE.openSearch('Wudu');
                        else navigateAE('search', { q: 'Wudu' });
                        break;
                    case 'search-anxiety':
                        if (global.AE && typeof global.AE.openSearch === 'function') global.AE.openSearch('Anxiety');
                        else navigateAE('search', { q: 'Anxiety' });
                        break;
                    case 'open-settings':
                        navigateAE('settings');
                        break;
                    case 'export-backup':
                        if (global.AE && typeof global.AE.exportBackup === 'function') global.AE.exportBackup();
                        else navigateAE('settings', { section: 'backup' });
                        break;
                    case 'open-flag-reporter':
                        if (global.AE_REPORTER && typeof global.AE_REPORTER.open === 'function') {
                            global.AE_REPORTER.open();
                        } else if (global.DEEN_ERROR_FLAG && typeof global.DEEN_ERROR_FLAG.open === 'function') {
                            global.DEEN_ERROR_FLAG.open();
                        }
                        break;
                    default:
                        navigateAE(actId);
                        break;
                }
            } catch (_) { /* ignore */ }
        }, 120);
    }

    function applySandboxTheme(themeId) {
        if (global.AE && typeof global.AE.setTheme === 'function') {
            try { global.AE.setTheme(themeId); } catch (_) { /* ignore */ }
        } else {
            const h = document.documentElement;
            h.setAttribute('data-theme', themeId);
            h.classList.remove('theme-golden-glint', 'theme-dark-luxury', 'theme-classic-light');
            h.classList.add('theme-' + themeId);
        }
    }

    function toggleSandboxSenior() {
        const next = !isSeniorMode();
        if (global.AE && typeof global.AE.setSeniorMode === 'function') {
            try { global.AE.setSeniorMode(next); } catch (_) { /* ignore */ }
        } else {
            const h = document.documentElement;
            if (next) h.setAttribute('data-senior', 'on');
            else h.removeAttribute('data-senior');
            h.classList.toggle('senior-mode', next);
        }
    }

    function renderSandboxHtml(kind) {
        if (kind === 'sanctuary-nav') {
            const pills = [
                { act: 'open-mushaf', ico: 'auto_stories', lbl: t('15-Line Mushaf', '15 سطری مصحف') },
                { act: 'open-worship', ico: 'self_improvement', lbl: t('Ma\'mulat & Zikr', 'معمولات و ذکر') },
                { act: 'open-salat', ico: 'mosque', lbl: t('Salat & Qibla', 'نماز و قبلہ') },
                { act: 'open-duas', ico: 'favorite', lbl: t('Masnoon Duas', 'مسنون دعائیں') },
                { act: 'open-masaail', ico: 'gavel', lbl: t('Hanafi Masaail', 'حنفی مسائل') },
                { act: 'open-qaidah', ico: 'school', lbl: t('Noorani Qaidah', 'نورانی قاعدہ') }
            ];
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">grid_view</span>${esc(t('Quick Jump · 6-Tile Sanctuary', 'فوری رسائی · 6 بنیادی خانے'))}</span>
                    </div>
                    <div class="aeh-try-row">
                        ${pills.map((p) => `<button type="button" class="aeh-try-btn" data-aeh-act="${esc(p.act)}"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">${p.ico}</span><span>${esc(p.lbl)}</span></button>`).join('')}
                    </div>
                </div>`;
        }

        if (kind === 'reading-modes') {
            const m = ['normal', 'mushaf15', 'wbw'].includes(state.demoReadMode) ? state.demoReadMode : 'mushaf15';
            let preview = '';
            if (m === 'mushaf15') {
                preview = `
                    <div class="aeh-demo-arabic" lang="ar" dir="rtl" style="border-bottom:1px solid var(--aeh-border); padding-bottom:4px;">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ ۝</div>
                    <div class="aeh-demo-note">${esc(t('15-Line IndoPak Mushaf · Strictly 1 single line per row · 2-finger pinch or 1-tap switch to Normal Mode for larger font', '15 سطری انڈوپاک مصحف · ہر قطار میں صرف 1 سطر · دو انگلیوں سے زوم یا بڑے فونٹ کے لیے 1 ٹیپ پر عام تلاوت موڈ'))}</div>`;
            } else if (m === 'wbw') {
                preview = `
                    <div class="aeh-wbw-demo-row">
                        <div class="aeh-wbw-demo-tile"><span class="aeh-wbw-demo-ar" lang="ar">بِسْمِ</span><span class="aeh-wbw-demo-en">${esc(t('In the name', 'نام سے'))}</span></div>
                        <div class="aeh-wbw-demo-tile"><span class="aeh-wbw-demo-ar" lang="ar">اللّٰهِ</span><span class="aeh-wbw-demo-en">${esc(t('of Allah', 'اللہ کے'))}</span></div>
                        <div class="aeh-wbw-demo-tile"><span class="aeh-wbw-demo-ar" lang="ar">الرَّحْمٰنِ</span><span class="aeh-wbw-demo-en">${esc(t('Most Gracious', 'بے حد مہربان'))}</span></div>
                        <div class="aeh-wbw-demo-tile"><span class="aeh-wbw-demo-ar" lang="ar">الرَّحِیْمِ</span><span class="aeh-wbw-demo-en">${esc(t('Most Merciful', 'نہایت رحم والا'))}</span></div>
                    </div>
                    <div class="aeh-demo-note">${esc(t('Word-by-Word (WBW) meanings & root analysis bundled 100% offline · 2-finger pinch-to-zoom supported.', 'لفظ بہ لفظ معانی اور مادہ کی تحلیل مکمل آف لائن · دو انگلیوں سے زوم کی سہولت۔'))}</div>`;
            } else {
                preview = `
                    <div class="aeh-demo-arabic" lang="ar" dir="rtl" style="font-size:1.7rem;">لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ سُبْحَانَكَ إِنِّيْ كُنْتُ مِنَ الظَّالِمِيْنَ ۝</div>
                    <div class="aeh-demo-note">${esc(t('Normal Mode · Arabic Only or With Translation · 2-finger pinch-to-zoom (22px-64px) & Font Size slider in Settings.', 'عام تلاوت موڈ · صرف عربی یا مع ترجمہ · دو انگلیوں سے زوم (22px تا 64px) اور سیٹنگز میں فونٹ سائز سلائیڈر۔'))}</div>`;
            }
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">auto_stories</span>${esc(t('Live Preview · 3 Reading Modes', 'لائیو نمونہ · 3 تلاوت موڈز'))}</span>
                    </div>
                    <div class="aeh-seg-row" role="tablist" aria-label="${esc(t('Reading mode preview', 'تلاوت کے انداز'))}">
                        <button type="button" class="aeh-seg-btn${m === 'normal' ? ' active' : ''}" data-aeh-demo-mode="normal">${esc(t('Normal', 'عام تلاوت'))}</button>
                        <button type="button" class="aeh-seg-btn${m === 'mushaf15' ? ' active' : ''}" data-aeh-demo-mode="mushaf15">${esc(t('15-Line', '15 سطری'))}</button>
                        <button type="button" class="aeh-seg-btn${m === 'wbw' ? ' active' : ''}" data-aeh-demo-mode="wbw">${esc(t('WBW', 'لفظ بہ لفظ'))}</button>
                    </div>
                    <div class="aeh-sandbox-stage">${preview}</div>
                </div>`;
        }

        if (kind === 'tasbeeh-demo') {
            const ph = TASBEEH_PHRASES[state.demoTasbeehPhase] || TASBEEH_PHRASES[0];
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">fingerprint</span>${esc(t('Interactive Sandbox · Tap to Count Tasbeeh', 'انٹرایکٹو ڈیمو · تسبیح گننے کے لیے ٹیپ کریں'))}</span>
                    </div>
                    <div class="aeh-sandbox-stage">
                        <div class="aeh-tasbeeh-wrap">
                            <div class="aeh-demo-arabic" lang="ar" dir="rtl">${ph.ar}</div>
                            <button type="button" class="aeh-tasbeeh-bead" data-aeh-demo-tasbeeh="tap" aria-label="${esc(t('Tap to count Tasbeeh', 'تسبیح گنیں'))}">
                                <span class="aeh-tasbeeh-count">${state.demoTasbeehCount}</span>
                                <span class="aeh-tasbeeh-target">/ ${ph.target}</span>
                            </button>
                            <div class="aeh-tasbeeh-controls">
                                <button type="button" class="aeh-mini-btn" data-aeh-demo-tasbeeh="next">${esc(t('Switch Zikr', 'ذکر بدلیں'))}</button>
                                <button type="button" class="aeh-mini-btn" data-aeh-demo-tasbeeh="reset">${esc(t('Reset', 'ری سیٹ'))}</button>
                            </div>
                            <div class="aeh-demo-note">${esc(t(`${ph.en} (${ph.target}x) · Cycles automatically through Tasbeeh-e-Fatimah (33-33-34).`, `${ph.ur} (${ph.target} مرتبہ) · تسبیحِ فاطمہ (33-33-34) خودکار اگلے ذکر پر منتقل ہوتی ہے۔`))}</div>
                        </div>
                    </div>
                </div>`;
        }

        if (kind === 'salat-flow') {
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">mosque</span>${esc(t('3-Step Daily Prayer & Travel Flow', 'روزانہ نماز اور سفر کے 3 آسان مراحل'))}</span>
                    </div>
                    <div class="aeh-flow-row">
                        <div class="aeh-flow-step">
                            <span class="aeh-step-num">1</span>
                            <strong>${esc(t('Set City / GPS', 'شہر یا لوکیشن'))}</strong>
                            <span>${esc(t('Offline Hanafi timings with Mithl-e-Thani Asr', 'آف لائن حنفی اوقات مع عصر مثلِ ثانی'))}</span>
                        </div>
                        <div class="aeh-flow-step">
                            <span class="aeh-step-num">2</span>
                            <strong>${esc(t('Qibla & Flight', 'قبلہ و پرواز'))}</strong>
                            <span>${esc(t('Live Qibla compass + In-Flight Namaz windows', 'قبلہ کمپاس اور دورانِ پرواز نماز کے اوقات'))}</span>
                        </div>
                        <div class="aeh-flow-step">
                            <span class="aeh-step-num">3</span>
                            <strong>${esc(t('Qaza Ledger', 'قضائے عمری'))}</strong>
                            <span>${esc(t('100% private on-device Qaza-e-Umri tracker', '100 فیصد نجی قضائے عمری حساب'))}</span>
                        </div>
                    </div>
                </div>`;
        }

        if (kind === 'search-shortcuts') {
            const activeObj = SEARCH_SHORTCUTS.find((s) => s.q === state.demoShortcut) || SEARCH_SHORTCUTS[0];
            const activeLbl = t(activeObj.q, activeObj.labelUr);
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">bolt</span>${esc(t('Interactive Sandbox · Tap Any Search Shortcut', 'انٹرایکٹو ڈیمو · کسی بھی شارٹ کٹ پر ٹیپ کریں'))}</span>
                    </div>
                    <div class="aeh-sandbox-stage">
                        <div class="aeh-shortcut-grid">
                            ${SEARCH_SHORTCUTS.map((s) => `<button type="button" class="aeh-shortcut-chip${s.q === activeObj.q ? ' active' : ''}" data-aeh-demo-shortcut="${esc(s.q)}">${esc(t(s.q, s.labelUr))}</button>`).join('')}
                        </div>
                        <div class="aeh-shortcut-out">${esc(t(activeObj.desc, activeObj.descUr))}</div>
                        <div class="aeh-try-row" style="justify-content:center; margin-top:10px;">
                            <button type="button" class="aeh-try-btn" data-aeh-act="${esc(activeObj.act)}">
                                <span>${esc(t(`Try "${activeObj.q}" in Search`, `"${activeLbl}" تلاش کریں`))}</span>
                                <span class="material-symbols-rounded aeh-flip-rtl" style="font-size:16px;" aria-hidden="true">arrow_forward</span>
                            </button>
                        </div>
                    </div>
                </div>`;
        }

        if (kind === 'theme-senior-demo') {
            const curTheme = getCurrentTheme();
            const seniorOn = isSeniorMode();
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">palette</span>${esc(t('Live Sandbox · Try 3 Themes & Senior Mode', 'لائیو ڈیمو · 3 تھیمز اور سینیئر موڈ آزمائیں'))}</span>
                    </div>
                    <div class="aeh-sandbox-stage">
                        <div class="aeh-seg-row" role="group" aria-label="${esc(t('Switch Theme', 'تھیم تبدیل کریں'))}">
                            <button type="button" class="aeh-seg-btn${curTheme === 'golden-glint' ? ' active' : ''}" data-aeh-demo-theme="golden-glint">${esc(t('Golden Glint', 'گولڈن گلنٹ'))}</button>
                            <button type="button" class="aeh-seg-btn${curTheme === 'dark-luxury' ? ' active' : ''}" data-aeh-demo-theme="dark-luxury">${esc(t('Dark Luxury', 'ڈارک لگژری'))}</button>
                            <button type="button" class="aeh-seg-btn${curTheme === 'classic-light' ? ' active' : ''}" data-aeh-demo-theme="classic-light">${esc(t('Classic Light', 'کلاسک لائٹ'))}</button>
                        </div>
                        <div class="aeh-senior-toggle-row">
                            <div>
                                <strong style="font-size:0.84rem; display:block;">${esc(t('Senior Mode (140% Scale)', 'سینیئر موڈ (140% بڑی تحریر)'))}</strong>
                                <span style="font-size:0.74rem; color:var(--aeh-muted);">${esc(t('Larger fonts & generous tap targets across the app', 'پوری ایپ میں بڑی تحریر اور آسان بٹن'))}</span>
                            </div>
                            <button type="button" class="aeh-senior-pill${seniorOn ? ' active' : ''}" data-aeh-demo-senior="1" aria-pressed="${seniorOn}">
                                ${esc(seniorOn ? t('ON', 'آن') : t('OFF', 'آف'))}
                            </button>
                        </div>
                    </div>
                </div>`;
        }

        return '';
    }

    function renderGuideCardHtml(g, catTitle, openByDefault) {
        return `
            <details class="aeh-acc"${openByDefault ? ' open' : ''}>
                <summary class="aeh-acc-sum">
                    <span class="aeh-acc-left">
                        <span class="aeh-acc-ico" aria-hidden="true"><span class="material-symbols-rounded">${g.icon}</span></span>
                        <span class="aeh-acc-titles">
                            ${catTitle ? `<span class="aeh-search-tag">${esc(catTitle)}</span>` : ''}
                            <span class="aeh-acc-title">${esc(t(g.title, g.titleUr))}</span>
                            <span class="aeh-acc-hint">${esc(t(g.hint, g.hintUr))}</span>
                        </span>
                    </span>
                    <span class="material-symbols-rounded aeh-acc-chev" aria-hidden="true">expand_more</span>
                </summary>
                <div class="aeh-acc-body">
                    <p class="aeh-acc-desc">${esc(t(g.desc, g.descUr))}</p>
                    <ol class="aeh-steps">
                        ${g.steps.map((st, idx) => `<li><span class="aeh-step-num">${idx + 1}</span><span>${esc(t(st[0], st[1]))}</span></li>`).join('')}
                    </ol>
                    ${g.tip ? `<div class="aeh-tip-pill"><span class="material-symbols-rounded" aria-hidden="true">lightbulb</span><span>${esc(t(g.tip[0], g.tip[1]))}</span></div>` : ''}
                    ${g.actions && g.actions.length ? `<div class="aeh-try-row">
                        ${g.actions.map((a) => `<button type="button" class="aeh-try-btn" data-aeh-act="${esc(a.act)}"><span>${esc(t(a.label, a.labelUr))}</span><span class="material-symbols-rounded aeh-flip-rtl" style="font-size:16px;" aria-hidden="true">arrow_forward</span></button>`).join('')}
                    </div>` : ''}
                </div>
            </details>`;
    }

    function renderFaqHtml(f, openByDefault) {
        return `
            <details class="aeh-acc"${openByDefault ? ' open' : ''}>
                <summary class="aeh-acc-sum">
                    <span class="aeh-acc-left">
                        <span class="aeh-acc-ico" aria-hidden="true"><span class="material-symbols-rounded">help</span></span>
                        <span class="aeh-acc-titles">
                            <span class="aeh-acc-title">${esc(t(f.q, f.qUr))}</span>
                        </span>
                    </span>
                    <span class="material-symbols-rounded aeh-acc-chev" aria-hidden="true">expand_more</span>
                </summary>
                <div class="aeh-acc-body">
                    <p class="aeh-acc-desc">${esc(t(f.a, f.aUr))}</p>
                    ${f.act ? `<div class="aeh-try-row">
                        <button type="button" class="aeh-try-btn" data-aeh-act="${esc(f.act.id)}">
                            <span>${esc(t(f.act.label, f.act.labelUr))}</span>
                            <span class="material-symbols-rounded aeh-flip-rtl" style="font-size:16px;" aria-hidden="true">arrow_forward</span>
                        </button>
                    </div>` : ''}
                </div>
            </details>`;
    }

    function renderSupportCardHtml() {
        return `
            <div class="aeh-support-card">
                <div class="aeh-support-head">
                    <span class="aeh-jamia-avatar" aria-hidden="true">
                        <img class="aeh-jamia-logo aeh-jamia-dark" src="icons/jamia_logo_emblem_dark.png" alt="" aria-hidden="true" width="24" height="24">
                        <img class="aeh-jamia-logo aeh-jamia-light" src="icons/jamia_logo_emblem_white.png" alt="" aria-hidden="true" width="24" height="24">
                    </span>
                    <div class="aeh-support-copy">
                        <strong>${esc(t('Jamia Abi Hurairah Support', 'جامعہ ابی ہریرہ سپورٹ'))}</strong>
                        <span>${esc(t('Sadaqah Jariyah · 100% Free, Ad-Free & Private', 'صدقہ جاریہ · 100 فیصد مفت، اشتہارات سے پاک اور محفوظ'))}</span>
                    </div>
                </div>
                <div class="aeh-support-btns">
                    <button type="button" id="aeh-btn-flag" class="aeh-btn-sec" data-aeh-act="open-flag-reporter">
                        <span class="material-symbols-rounded" style="font-size:18px;" aria-hidden="true">flag</span>
                        <span>${esc(t('Flag Screen with Screenshot', 'اسکرین شاٹ کے ساتھ رپورٹ'))}</span>
                    </button>
                    <a class="aeh-btn-sec" href="mailto:jamiasupport1@gmail.com?subject=Al-Ehsan%20Support">
                        <span class="material-symbols-rounded" style="font-size:18px;" aria-hidden="true">mail</span>
                        <span>${esc(t('Email Support', 'ای میل سپورٹ'))}</span>
                    </a>
                </div>
            </div>`;
    }

    function renderSearchResultsHtml(qRaw) {
        const q = qRaw.toLowerCase();
        const catHits = [];
        const guideHits = [];
        HELP_CATEGORIES.forEach((cat) => {
            const catHay = `${cat.title} ${cat.titleUr} ${cat.sub} ${cat.subUr} ${cat.desc} ${cat.descUr}`.toLowerCase();
            if (catHay.includes(q)) catHits.push(cat);
            cat.guides.forEach((g) => {
                const hay = [
                    cat.title, cat.titleUr, cat.sub, cat.subUr,
                    g.title, g.titleUr, g.hint, g.hintUr, g.desc, g.descUr,
                    ...g.steps.flat(),
                    ...(g.tip || [])
                ].join(' ').toLowerCase();
                if (hay.includes(q)) guideHits.push({ cat, g });
            });
        });
        const faqHits = QUICK_FAQS.filter((f) => `${f.q} ${f.qUr} ${f.a} ${f.aUr}`.toLowerCase().includes(q));

        if (!catHits.length && !guideHits.length && !faqHits.length) {
            return `<div class="aeh-empty-search">
                <span class="material-symbols-rounded" style="font-size:32px; color:var(--aeh-accent); display:block; margin-bottom:6px;" aria-hidden="true">search_off</span>
                <div>${esc(t(`No help topics matched "${qRaw}". Try: mushaf, tasbeeh, qibla, wudu, senior, qaza, or backup.`, `"${qRaw}" کے لیے کوئی رہنمائی نہیں ملی۔ مصحف، تسبیح، قبلہ، وضو یا بیک اپ تلاش کریں۔`))}</div>
            </div>`;
        }

        let html = '';
        if (catHits.length) {
            html += `<div class="aeh-sec-head"><h4 class="aeh-sec-title">${esc(t(`Matching Categories (${catHits.length})`, `متعلقہ موضوعات (${catHits.length})`))}</h4></div>
                <div class="aeh-cat-grid">${catHits.map((c) => `
                    <button type="button" class="aeh-cat-card" data-aeh-cat="${esc(c.id)}">
                        <span class="aeh-cat-top">
                            <span class="aeh-cat-ico" aria-hidden="true"><span class="material-symbols-rounded">${c.icon}</span></span>
                            <span class="material-symbols-rounded aeh-cat-arrow aeh-flip-rtl" aria-hidden="true">chevron_right</span>
                        </span>
                        <span class="aeh-cat-title">${esc(t(c.title, c.titleUr))}</span>
                        <span class="aeh-cat-sub">${esc(t(c.sub, c.subUr))}</span>
                    </button>`).join('')}</div>`;
        }
        if (guideHits.length) {
            html += `<div class="aeh-sec-head"><h4 class="aeh-sec-title">${esc(t(`Matching Guides (${guideHits.length})`, `متعلقہ رہنمائی (${guideHits.length})`))}</h4></div>
                <div class="aeh-guide-list">${guideHits.map(({ cat, g }, i) => renderGuideCardHtml(g, t(cat.title, cat.titleUr), i === 0)).join('')}</div>`;
        }
        if (faqHits.length) {
            html += `<div class="aeh-sec-head"><h4 class="aeh-sec-title">${esc(t(`Quick FAQs (${faqHits.length})`, `فوری جوابات (${faqHits.length})`))}</h4></div>
                <div class="aeh-guide-list">${faqHits.map((f) => renderFaqHtml(f, true)).join('')}</div>`;
        }
        return html;
    }

    function renderHomeDefaultDynamicHtml() {
        return `
            <div class="aeh-sec-head"><h4 class="aeh-sec-title">${esc(t('Explore 6 Help Categories', '6 موضوعات کے مطابق سیکھیں'))}</h4></div>
            <div class="aeh-cat-grid">
                ${HELP_CATEGORIES.map((c) => `
                    <button type="button" class="aeh-cat-card" data-aeh-cat="${esc(c.id)}">
                        <span class="aeh-cat-top">
                            <span class="aeh-cat-ico" aria-hidden="true"><span class="material-symbols-rounded">${c.icon}</span></span>
                            <span class="material-symbols-rounded aeh-cat-arrow aeh-flip-rtl" aria-hidden="true">chevron_right</span>
                        </span>
                        <span class="aeh-cat-title">${esc(t(c.title, c.titleUr))}</span>
                        <span class="aeh-cat-sub">${esc(t(c.sub, c.subUr))}</span>
                    </button>`).join('')}
            </div>
            <div class="aeh-sec-head"><h4 class="aeh-sec-title">${esc(t('Quick FAQs', 'عام سوالات کے فوری جوابات'))}</h4></div>
            <div class="aeh-guide-list">
                ${QUICK_FAQS.map((f) => renderFaqHtml(f, false)).join('')}
            </div>`;
    }

    function renderTopbar() {
        const bar = document.getElementById('aeh-topbar');
        if (!bar) return;
        const isHome = state.view === 'home';
        const activeCat = state.view === 'category' ? HELP_CATEGORIES.find((c) => c.id === state.categoryId) : null;
        const titleText = state.view === 'tour'
            ? t('60-Second Tour', '60 سیکنڈ کا تعارف')
            : (activeCat ? t(activeCat.title, activeCat.titleUr) : t('Al-Ehsan Help Center', 'الاحسان رہنما سینٹر'));
        const subText = isHome
            ? t('Offline · Interactive Guide', 'آف لائن · انٹرایکٹو گائیڈ')
            : (state.view === 'tour'
                ? t('Tap Next to explore Al-Ehsan', 'اہم خصوصیات دیکھنے کے لیے آگے بڑھیں')
                : t(activeCat.sub, activeCat.subUr));

        bar.innerHTML = `
            <div class="aeh-topbar-left">
                ${isHome
                    ? `<span class="aeh-brand-badge" aria-hidden="true"><span class="material-symbols-rounded">help</span></span>`
                    : `<button type="button" class="aeh-back-btn" data-aeh-home="1" aria-label="${esc(t('Back to all Help topics', 'تمام موضوعات پر واپس جائیں'))}">
                        <span class="material-symbols-rounded aeh-flip-rtl" style="font-size:18px;" aria-hidden="true">arrow_back</span>
                        <span>${esc(t('All Topics', 'تمام'))}</span>
                       </button>`}
                <div class="aeh-title-wrap">
                    <h3 id="aeh-modal-title" class="aeh-title">${esc(titleText)}</h3>
                    <span class="aeh-sub">${esc(subText)}</span>
                </div>
            </div>
            <div class="aeh-topbar-right">
                ${state.view !== 'tour' ? `<button type="button" class="aeh-tour-pill" data-aeh-start-tour="1" aria-label="${esc(t('Start 60-Second Tour', '60 سیکنڈ کا تعارف'))}">
                    <span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">play_arrow</span>
                    <span>${esc(t('60s Tour', 'تعارف'))}</span>
                </button>` : ''}
                <button type="button" class="aeh-close-btn ae-help-close" data-aeh-close="1" data-ae-help-close="1" aria-label="${esc(t('Close Help Center', 'مدد بند کریں'))}" title="${esc(t('Close', 'بند کریں'))}">
                    <span class="material-symbols-rounded" aria-hidden="true">close</span>
                </button>
            </div>`;
    }

    function renderBody(opts) {
        const body = document.getElementById('aeh-body');
        if (!body) return;

        if (state.view === 'tour') {
            const step = TOUR_STEPS[state.tourIdx] || TOUR_STEPS[0];
            const isFirst = state.tourIdx === 0;
            const isLast = state.tourIdx === TOUR_STEPS.length - 1;
            body.innerHTML = `
                <div class="aeh-tour-card">
                    <img class="aeh-tour-art" src="${esc(step.art)}" alt="" aria-hidden="true">
                    <div class="aeh-tour-body">
                        <span class="aeh-tour-step-kicker">${esc(t(step.kicker, step.kickerUr))}</span>
                        <h4 class="aeh-tour-title">${esc(t(step.title, step.titleUr))}</h4>
                        <p class="aeh-tour-text">${esc(t(step.text, step.textUr))}</p>
                        <ul class="aeh-tour-bullets">
                            ${step.bullets.map((b) => `<li><span class="material-symbols-rounded" aria-hidden="true">check_circle</span><span>${esc(t(b[0], b[1]))}</span></li>`).join('')}
                        </ul>
                        ${step.action ? `<div class="aeh-try-row" style="padding-top:4px;">
                            <button type="button" class="aeh-btn-pri" data-aeh-act="${esc(step.action.act)}">
                                <span>${esc(t(step.action.label, step.action.labelUr))}</span>
                                <span class="material-symbols-rounded aeh-flip-rtl" style="font-size:18px;" aria-hidden="true">arrow_forward</span>
                            </button>
                        </div>` : ''}
                    </div>
                    <div class="aeh-tour-nav">
                        <button type="button" class="aeh-btn-sec" data-aeh-tour-nav="-1"${isFirst ? ' disabled style="opacity:0.45;"' : ''}>
                            <span class="material-symbols-rounded aeh-flip-rtl" style="font-size:18px;" aria-hidden="true">arrow_back</span>
                            <span>${esc(t('Back', 'پیچھے'))}</span>
                        </button>
                        <div class="aeh-tour-dots" role="tablist" aria-label="${esc(t('Tour progress', 'تعارف کے مراحل'))}">
                            ${TOUR_STEPS.map((_, idx) => `<button type="button" class="aeh-tour-dot${idx === state.tourIdx ? ' active' : ''}" data-aeh-tour-dot="${idx}" aria-label="${esc(t(`Step ${idx + 1}`, `مرحلہ ${idx + 1}`))}" aria-selected="${idx === state.tourIdx}"></button>`).join('')}
                        </div>
                        ${isLast
                            ? `<button type="button" class="aeh-btn-pri" data-aeh-home="1"><span>${esc(t('Done', 'مکمل'))}</span><span class="material-symbols-rounded" style="font-size:18px;" aria-hidden="true">check</span></button>`
                            : `<button type="button" class="aeh-btn-pri" data-aeh-tour-nav="1"><span>${esc(t('Next', 'اگلا'))}</span><span class="material-symbols-rounded aeh-flip-rtl" style="font-size:18px;" aria-hidden="true">arrow_forward</span></button>`}
                    </div>
                </div>`;
            if (!(opts && opts.keepScroll)) body.scrollTop = 0;
            return;
        }

        if (state.view === 'category') {
            const cat = HELP_CATEGORIES.find((c) => c.id === state.categoryId);
            if (!cat) {
                state.view = 'home';
                render();
                return;
            }
            body.innerHTML = `
                <div class="aeh-cat-banner">
                    <img class="aeh-cat-banner-art" src="${esc(cat.art)}" alt="" aria-hidden="true">
                    <div class="aeh-cat-banner-copy">
                        <h4 class="aeh-cat-banner-title">${esc(t(cat.title, cat.titleUr))}</h4>
                        <p class="aeh-cat-banner-desc">${esc(t(cat.desc, cat.descUr))}</p>
                    </div>
                </div>
                ${renderSandboxHtml(cat.sandbox)}
                <div class="aeh-sec-head"><h4 class="aeh-sec-title">${esc(t('Step-by-Step Guides', 'مرحلہ وار رہنمائی'))}</h4></div>
                <div class="aeh-guide-list">
                    ${cat.guides.map((g, idx) => renderGuideCardHtml(g, '', idx === 0)).join('')}
                </div>
                ${renderSupportCardHtml()}`;
            if (!(opts && opts.keepScroll)) body.scrollTop = 0;
            return;
        }

        // Home View
        const qTrim = state.query.trim();
        const mainContent = qTrim ? renderSearchResultsHtml(qTrim) : renderHomeDefaultDynamicHtml();

        body.innerHTML = `
            <div class="aeh-hero" id="aeh-hero"${qTrim ? ' hidden' : ''}>
                <div class="aeh-hero-art-wrap">
                    <img class="aeh-hero-art" src="icons/help_hero_sanctuary.webp" alt="" aria-hidden="true">
                    <div class="aeh-hero-scrim" aria-hidden="true"></div>
                </div>
                <div class="aeh-hero-content">
                    <span class="aeh-hero-kicker"><span class="material-symbols-rounded" style="font-size:14px;" aria-hidden="true">auto_awesome</span>${esc(t('Interactive Sanctuary Guide', 'انٹرایکٹو رہنما گائیڈ'))}</span>
                    <h4 class="aeh-hero-heading">${esc(t('Everything in Al-Ehsan, made serene and simple.', 'الاحسان کی ہر سہولت، بے حد آسان اور پُرسکون انداز میں'))}</h4>
                    <p class="aeh-hero-desc">${esc(t('Take a 60-second visual tour, search any question below, or explore all 6 categories with interactive demos.', '60 سیکنڈ کا تعارف دیکھیں، نیچے کوئی بھی سوال تلاش کریں یا انٹرایکٹو ڈیمو کے ساتھ 6 موضوعات سیکھیں۔'))}</p>
                    <div class="aeh-hero-actions">
                        <button type="button" id="aeh-btn-tour" class="aeh-btn-pri" data-aeh-start-tour="1">
                            <span class="material-symbols-rounded" style="font-size:19px;" aria-hidden="true">play_circle</span>
                            <span>${esc(t('Start 60-Second Tour', '60 سیکنڈ کا تعارف شروع کریں'))}</span>
                        </button>
                        <button type="button" class="aeh-btn-sec" data-aeh-act="open-mushaf">
                            <span class="material-symbols-rounded" style="font-size:18px;" aria-hidden="true">auto_stories</span>
                            <span>${esc(t('Open 15-Line Mushaf', '15 سطری مصحف کھولیں'))}</span>
                        </button>
                    </div>
                </div>
            </div>
            <div class="aeh-search-wrap">
                <span class="material-symbols-rounded aeh-search-ico" aria-hidden="true">search</span>
                <input type="search" id="aeh-search-input" class="aeh-search-input" value="${esc(state.query)}" placeholder="${esc(t('Search mushaf, tasbeeh, qibla...', 'مصحف، تسبیح، قبلہ تلاش کریں...'))}" aria-label="${esc(t('Search Help topics', 'مدد کے موضوعات تلاش کریں'))}">
                <button type="button" id="aeh-search-clear" class="aeh-search-clear" data-aeh-clear-search="1" aria-label="${esc(t('Clear search', 'تلاش صاف کریں'))}"${state.query ? '' : ' hidden'}>
                    <span class="material-symbols-rounded" style="font-size:18px;" aria-hidden="true">close</span>
                </button>
            </div>
            <div id="aeh-home-dynamic">${mainContent}</div>
            ${renderSupportCardHtml()}`;
        if (!(opts && opts.keepScroll)) body.scrollTop = 0;
    }

    function render(opts) {
        renderTopbar();
        renderBody(opts);
    }

    function updateSearchInPlace() {
        const dyn = document.getElementById('aeh-home-dynamic');
        const hero = document.getElementById('aeh-hero');
        const clr = document.getElementById('aeh-search-clear');
        const qTrim = state.query.trim();
        if (hero) hero.hidden = !!qTrim;
        if (clr) clr.hidden = !state.query;
        if (dyn) {
            dyn.innerHTML = qTrim ? renderSearchResultsHtml(qTrim) : renderHomeDefaultDynamicHtml();
        }
    }

    function openHelp(opts, triggerEl) {
        const o = (opts && typeof opts === 'object' && !(opts instanceof Element)) ? opts : {};
        const trig = (opts instanceof Element) ? opts : (triggerEl || (document.activeElement instanceof HTMLElement ? document.activeElement : null));
        state.query = '';
        if (o.tour) {
            state.view = 'tour';
            state.tourIdx = Math.max(0, Math.min(TOUR_STEPS.length - 1, Number(o.step) || 0));
        } else if (o.category && HELP_CATEGORIES.some((c) => c.id === o.category)) {
            state.view = 'category';
            state.categoryId = o.category;
        } else {
            state.view = 'home';
            state.categoryId = null;
        }

        const ov = ensureModal();
        const wasOpen = state.open || ov.classList.contains('open');
        if (!wasOpen) {
            state.openerEl = trig;
            state.prevBodyOverflow = document.body.style.overflow || '';
            state.histDepth = 1;
            if (global.AE && typeof global.AE.pushHistoryStep === 'function') {
                global.AE.pushHistoryStep('help');
                if (state.view !== 'home') {
                    global.AE.pushHistoryStep('help-' + state.view);
                    state.histDepth = 2;
                }
            }
        } else if (state.view !== 'home' && state.histDepth < 2) {
            state.histDepth = 2;
            if (global.AE && typeof global.AE.pushHistoryStep === 'function') {
                global.AE.pushHistoryStep('help-' + state.view);
            }
        }
        state.open = true;
        ov.setAttribute('dir', isUr() ? 'rtl' : 'ltr');
        ov.setAttribute('aria-label', t('Al-Ehsan Help Center', 'الاحسان رہنما سینٹر'));
        render();
        if (global.AE && typeof global.AE.lockBodyScroll === 'function') {
            global.AE.lockBodyScroll('help');
        } else {
            document.body.style.overflow = 'hidden';
        }
        ov.classList.add('open');
        ov.setAttribute('aria-hidden', 'false');

        const closeBtn = ov.querySelector('.aeh-close-btn');
        if (closeBtn) {
            try { closeBtn.focus(); } catch (_) { /* ignore */ }
        }
    }

    function closeHelp(opts) {
        const ov = document.getElementById(MODAL_ID);
        const depth = state.histDepth || 0;
        state.histDepth = 0;
        state.open = false;
        if (!ov || !ov.classList.contains('open')) {
            if (global.AE && typeof global.AE.unlockBodyScroll === 'function') {
                global.AE.unlockBodyScroll('help');
            } else if (document.body.style.overflow === 'hidden') {
                document.body.style.overflow = '';
            }
            return;
        }
        ov.classList.remove('open');
        ov.setAttribute('aria-hidden', 'true');
        if (global.AE && typeof global.AE.unlockBodyScroll === 'function') {
            global.AE.unlockBodyScroll('help');
        } else {
            document.body.style.overflow = (state.prevBodyOverflow === 'hidden' ? '' : (state.prevBodyOverflow || ''));
        }
        state.prevBodyOverflow = '';
        if (depth > 0 && !(opts && opts.silentHistory) && global.AE && typeof global.AE.popHistoryStep === 'function') {
            global.AE.popHistoryStep(depth);
        }
        if (!(opts && opts.skipFocusRestore) && state.openerEl && typeof state.openerEl.focus === 'function' && document.contains(state.openerEl)) {
            try { state.openerEl.focus(); } catch (_) { /* ignore */ }
        }
        state.openerEl = null;
    }

    function isOpen() {
        const ov = document.getElementById(MODAL_ID);
        return !!(ov && ov.classList.contains('open'));
    }

    function handleBack(fromPopState) {
        if (!isOpen()) return false;
        if (state.view !== 'home') {
            state.view = 'home';
            state.categoryId = null;
            render();
            if (state.histDepth > 1) {
                state.histDepth = 1;
                if (!fromPopState && global.AE && typeof global.AE.popHistoryStep === 'function') {
                    global.AE.popHistoryStep(1);
                }
            }
            return true;
        }
        if (!fromPopState && state.query.trim()) {
            state.query = '';
            const inp = document.getElementById('aeh-search-input');
            if (inp) inp.value = '';
            updateSearchInPlace();
            return true;
        }
        closeHelp({ silentHistory: Boolean(fromPopState) });
        return true;
    }

    function bindEvents() {
        document.addEventListener('click', (e) => {
            const openBtn = e.target && e.target.closest ? e.target.closest('[data-ae-open-help]') : null;
            if (openBtn) {
                e.preventDefault();
                const cat = openBtn.getAttribute('data-ae-help-cat') || '';
                const tour = openBtn.getAttribute('data-ae-help-tour') === '1';
                openHelp(tour ? { tour: true } : (cat ? { category: cat } : {}), openBtn);
                return;
            }

            const modal = document.getElementById(MODAL_ID);
            if (!modal || !modal.classList.contains('open') || !modal.contains(e.target)) return;
            const btn = e.target.closest('button');
            if (!btn) return;

            if (btn.hasAttribute('data-aeh-close')) { closeHelp(); return; }
            if (btn.hasAttribute('data-aeh-home')) {
                const wasSub = state.view !== 'home';
                state.view = 'home';
                state.categoryId = null;
                render();
                if (wasSub && state.histDepth > 1) {
                    state.histDepth = 1;
                    if (global.AE && typeof global.AE.popHistoryStep === 'function') global.AE.popHistoryStep(1);
                }
                return;
            }
            if (btn.hasAttribute('data-aeh-start-tour')) {
                const wasHome = state.view === 'home';
                state.view = 'tour';
                state.tourIdx = 0;
                render();
                if (wasHome && state.histDepth < 2) {
                    state.histDepth = 2;
                    if (global.AE && typeof global.AE.pushHistoryStep === 'function') global.AE.pushHistoryStep('help-tour');
                } else if (global.AE && typeof global.AE.replaceHistoryStep === 'function') {
                    global.AE.replaceHistoryStep('help-tour');
                }
                return;
            }
            if (btn.hasAttribute('data-aeh-clear-search')) {
                state.query = '';
                const inp = document.getElementById('aeh-search-input');
                if (inp) {
                    inp.value = '';
                    updateSearchInPlace();
                    inp.focus();
                } else {
                    render();
                }
                return;
            }

            const catId = btn.getAttribute('data-aeh-cat');
            if (catId) {
                const wasHome = state.view === 'home';
                state.view = 'category';
                state.categoryId = catId;
                render();
                if (wasHome && state.histDepth < 2) {
                    state.histDepth = 2;
                    if (global.AE && typeof global.AE.pushHistoryStep === 'function') global.AE.pushHistoryStep('help-cat');
                } else if (global.AE && typeof global.AE.replaceHistoryStep === 'function') {
                    global.AE.replaceHistoryStep('help-cat');
                }
                return;
            }

            const tNav = btn.getAttribute('data-aeh-tour-nav');
            if (tNav) {
                const next = state.tourIdx + parseInt(tNav, 10);
                if (next >= 0 && next < TOUR_STEPS.length) {
                    state.tourIdx = next;
                    render();
                }
                return;
            }

            const tDot = btn.getAttribute('data-aeh-tour-dot');
            if (tDot !== null) {
                state.tourIdx = parseInt(tDot, 10) || 0;
                render();
                return;
            }

            const dMode = btn.getAttribute('data-aeh-demo-mode');
            if (dMode) {
                state.demoReadMode = dMode;
                renderBody({ keepScroll: true });
                return;
            }

            const dTasbeeh = btn.getAttribute('data-aeh-demo-tasbeeh');
            if (dTasbeeh) {
                if (dTasbeeh === 'reset') {
                    state.demoTasbeehCount = 0;
                } else if (dTasbeeh === 'next') {
                    state.demoTasbeehPhase = (state.demoTasbeehPhase + 1) % TASBEEH_PHRASES.length;
                    state.demoTasbeehCount = 0;
                } else {
                    const ph = TASBEEH_PHRASES[state.demoTasbeehPhase] || TASBEEH_PHRASES[0];
                    state.demoTasbeehCount += 1;
                    if (state.demoTasbeehCount >= ph.target) {
                        state.demoTasbeehCount = 0;
                        state.demoTasbeehPhase = (state.demoTasbeehPhase + 1) % TASBEEH_PHRASES.length;
                    }
                }
                renderBody({ keepScroll: true });
                return;
            }

            const dShort = btn.getAttribute('data-aeh-demo-shortcut');
            if (dShort) {
                state.demoShortcut = dShort;
                renderBody({ keepScroll: true });
                return;
            }

            const dTheme = btn.getAttribute('data-aeh-demo-theme');
            if (dTheme) {
                applySandboxTheme(dTheme);
                renderBody({ keepScroll: true });
                return;
            }

            if (btn.hasAttribute('data-aeh-demo-senior')) {
                toggleSandboxSenior();
                renderBody({ keepScroll: true });
                return;
            }

            const act = btn.getAttribute('data-aeh-act');
            if (act) {
                runHelpAction(act);
            }
        });

        document.addEventListener('input', (e) => {
            if (e.target && e.target.id === 'aeh-search-input') {
                state.query = e.target.value || '';
                updateSearchInPlace();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isOpen()) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                closeHelp();
                return;
            }
            if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                const tag = e.target && e.target.tagName;
                if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
                if (isOpen()) return;
                if (global.AE_REPORTER && typeof global.AE_REPORTER.isOpen === 'function' && global.AE_REPORTER.isOpen()) return;
                if (global.AEWazifaStudio && typeof global.AEWazifaStudio.isOpen === 'function' && global.AEWazifaStudio.isOpen()) return;
                const overlayIds = ['ae-wudu-modal', 'ae-sheet-overlay', 'ae-drawer-overlay', 'ae-brand-menu'];
                for (let i = 0; i < overlayIds.length; i++) {
                    const ov = document.getElementById(overlayIds[i]);
                    if (ov && !ov.hidden) return;
                }
                e.preventDefault();
                openHelp();
            }
        });
    }

    bindEvents();

    global.AlEhsanHelp = Object.freeze({
        open: openHelp,
        close: closeHelp,
        handleBack: handleBack,
        isOpen: isOpen,
        categories: HELP_CATEGORIES,
        tourSteps: TOUR_STEPS,
        faqs: QUICK_FAQS
    });
})(typeof window !== 'undefined' ? window : this);
