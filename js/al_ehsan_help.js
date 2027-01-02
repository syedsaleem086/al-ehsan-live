/**
 * Al-Ehsan Quick Guide & Help Center (v1.1.0)
 * Bilingual EN (LTR) + UR (RTL Jameel Noori Nastaleeq) · 3 Themes · Offline Ready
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
            desc: 'Jumps straight to Ayat-ul-Kursi (Al-Baqarah 2:255) with translation and Tafsir.',
            descUr: 'فوری طور پر سورۃ البقرہ کی آیت الکرسی (2:255) مع ترجمہ اور تفسیر کھولتا ہے۔',
            act: 'search-2-255'
        },
        {
            q: 'Yaseen',
            labelUr: 'یٰسٓ',
            desc: 'Opens Surah Yaseen (36) or jumps straight into its 15-Line Mushaf pages.',
            descUr: 'سورۃ یٰسین (36) یا اس کے 15 سطری مصحف کے صفحات فوری کھولتا ہے۔',
            act: 'search-yaseen'
        },
        {
            q: 'Wudu',
            labelUr: 'وضو',
            desc: 'Finds Hanafi Wudu Masaail, Faraiz, Sunan, and Masnoon Wudu Duas.',
            descUr: 'حنفی وضو کے فرائض، سنتیں اور وضو کی مسنون دعائیں فوری دکھاتا ہے۔',
            act: 'search-wudu'
        },
        {
            q: 'Anxiety',
            labelUr: 'پریشانی',
            desc: 'Opens Masnoon Duas for anxiety and peace of heart, including Ayat-e-Karimah.',
            descUr: 'پریشانی اور قلبی سکون کی مسنون دعائیں بشمول آیتِ کریمہ کھولتا ہے۔',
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

    function isFeatVis(id) {
        const F = global.AEFeatures;
        if (!F || typeof F.isVisible !== 'function') return true;
        return !!F.isVisible(id);
    }

    function featTitle(id, en, ur) {
        const F = global.AEFeatures;
        if (F && typeof F.getTitle === 'function') return F.getTitle(id, en, ur);
        return t(en, ur);
    }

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

    function isLargeTextOn() {
        if (global.AE && global.AE.state && typeof global.AE.state.seniorMode === 'boolean') {
            return global.AE.state.seniorMode;
        }
        const h = document.documentElement;
        const ds = h.getAttribute('data-senior');
        return ds === 'on' || ds === '1' || h.classList.contains('senior-mode');
    }

    const HELP_CATEGORIES = Object.freeze([
        {
            id: 'getting-started',
            icon: 'grid_view',
            art: 'icons/help_hero_sanctuary.webp',
            title: 'Getting Started',
            titleUr: 'ایپ کا استعمال',
            sub: 'Home · Prayer Bar · Side Menu · Search',
            subUr: 'ہوم · اوقاتِ نماز · سائیڈ مینو · تلاش',
            desc: 'Everything in Al-Ehsan starts from one calm Home screen with live prayer times, today\'s dates, 9 main sections, and quick shortcuts.',
            descUr: 'الاحسان کی سادہ ہوم اسکرین پر آج کے اوقاتِ نماز، تاریخیں، تمام 9 حصے اور فوری رسائی کے بٹن یکجا موجود ہیں۔',
            sandbox: 'quick-jump',
            guides: [
                {
                    id: 'home-layout',
                    icon: 'home',
                    title: 'Home Screen, Prayer Bar & Dates',
                    titleUr: 'ہوم اسکرین، اوقاتِ نماز اور تاریخ',
                    hint: '9 tiles · Live countdown · Bangalore Islamic date',
                    hintUr: '9 حصے · لائیو کاؤنٹ ڈاؤن · بنگلور اسلامی تاریخ',
                    desc: 'The top bar shows today\'s English date alongside the Bangalore Islamic date. Below it, the Prayer Bar highlights the current prayer, live countdown, and Makruh alerts.',
                    descUr: 'اوپر بار میں آج کی انگریزی اور بنگلور کی اسلامی تاریخ نظر آتی ہے۔ اس کے نیچے اوقاتِ نماز، اگلی نماز کا وقت اور مکروہ اوقات کی اطلاع دکھائی دیتی ہے۔',
                    steps: [
                        ['Tap any prayer time on Home to open the full daily schedule, or tap your city / school pill to change them.', 'مکمل اوقاتِ نماز کے لیے کسی بھی وقت پر ٹیپ کریں، یا شہر اور مسلک بدلنے کے لیے شہر کے نام پر ٹیپ کریں۔'],
                        ['Use the 9 Home tiles or the Quick Access card (Muraqabah, Digital Hundi, My Report, Inbox) to jump straight in.', 'ہوم کے 9 خانوں یا فوری رسائی (مراقبہ، ڈیجیٹل ہنڈی، میری رپورٹ، ان باکس) سے سیدھا مطلوبہ حصے میں جائیں۔']
                    ],
                    tip: ['A brief Assalamu Alaikum greeting appears on launch so your Home screen stays clean and uncluttered.', 'ایپ کھولتے وقت مختصر سلام اسکرین آتی ہے تاکہ ہوم اسکرین صاف اور پُرسکون رہے۔'],
                    actions: [
                        { label: 'Go to Home', labelUr: 'ہوم پر جائیں', act: 'open-home' },
                        { label: 'Open Inbox', labelUr: 'ان باکس کھولیں', act: 'open-inbox' }
                    ]
                },
                {
                    id: 'menu-search',
                    icon: 'search',
                    title: 'Side Menu, Voice Search & Shortcuts',
                    titleUr: 'سائیڈ مینو، صوتی تلاش اور شارٹ کٹس',
                    hint: 'Logo toggles desktop menu · Voice search in AR / EN / UR',
                    hintUr: 'ڈیسک ٹاپ پر لوگو سے مینو · عربی، انگریزی اور اردو تلاش',
                    desc: 'Find any Surah, Ayah, Dua, Masaail, Zikr, Bayan, or Qaida lesson in one place, and open navigation cleanly whenever you need it.',
                    descUr: 'کسی بھی سورت، آیت، دعا، مسئلے، ذکر، بیان یا نورانی قاعدہ کے سبق کو ایک جگہ تلاش کریں۔',
                    steps: [
                        ['On desktop, click the Al-Ehsan logo in the top bar to show or hide the side menu. On mobile, tap the menu button or logo.', 'ڈیسک ٹاپ پر سائیڈ مینو کھولنے یا چھپانے کے لیے اوپر الاحسان لوگو پر کلک کریں۔ موبائل پر مینو بٹن استعمال کریں۔'],
                        ['Tap the Search icon (or press / on desktop) to type or speak by voice in Arabic, English, or Urdu.', 'تلاش کے نشان پر ٹیپ کریں (یا ڈیسک ٹاپ پر / دبائیں) اور عربی، انگریزی یا اردو میں لکھیں یا بول کر تلاش کریں۔']
                    ],
                    tip: ['Tap the envelope icon in the top bar anytime to open your Messages & Receipts Inbox.', 'اپنی رسیدیں اور پیغامات دیکھنے کے لیے کسی بھی وقت اوپر لفافے کے نشان پر ٹیپ کریں۔'],
                    actions: [
                        { label: 'Open Search', labelUr: 'تلاش کھولیں', act: 'open-search' }
                    ]
                }
            ]
        },
        {
            id: 'quran',
            icon: 'auto_stories',
            art: 'icons/help_reading_modes.webp',
            title: 'Qur\'an & Qaida',
            titleUr: 'قرآن اور قاعدہ',
            sub: 'Normal · 15-Line · Word by Word · Audio · Tafsir',
            subUr: 'نارمل · 15 سطری · لفظ بلفظ · آڈیو · تفسیر',
            desc: 'Read in clear IndoPak Hanafi script across Normal, 15-Line Mushaf, and Word by Word views with 80+ Qaris, Urdu audio, Tajweed colors, Tafsir, and Noorani Qaida.',
            descUr: 'واضح انڈوپاک حنفی رسم الخط میں نارمل، 15 سطری مصحف اور لفظ بلفظ تلاوت کریں، مع 80+ قراء، اردو آڈیو، تجوید رنگ، تفسیر اور نورانی قاعدہ۔',
            sandbox: 'reading-modes',
            guides: [
                {
                    id: 'reading-modes',
                    icon: 'menu_book',
                    title: '3 Reading Modes, Audio & Tajweed',
                    titleUr: '3 تلاوت انداز، آڈیو اور تجوید',
                    hint: 'Normal (pinch to zoom) · 15-Line Mushaf · Word by Word',
                    hintUr: 'نارمل (زوم کی سہولت) · 15 سطری مصحف · لفظ بلفظ',
                    desc: 'Choose 15-Line Mushaf for Hifz pages, Normal view for Arabic-only or translation reading with pinch-to-zoom, or Word by Word to tap any word for meaning and audio.',
                    descUr: 'حفظ کے لیے 15 سطری مصحف، بڑے خط اور ترجمہ کے لیے نارمل انداز، یا ہر لفظ کا معنی اور آواز سننے کے لیے لفظ بلفظ استعمال کریں۔',
                    steps: [
                        ['Pinch with two fingers on Normal view to resize Arabic text, or use the gear icon on the Qur\'an screen (or Settings › Advanced Settings) for Boldness, Tajweed colors, and Roman Urdu.', 'نارمل انداز میں دو انگلیوں سے زوم کر کے عربی خط بڑا کریں، یا قرآن اسکرین کی سیٹنگز (یا مزید ترتیبات) سے موٹائی، تجوید رنگ اور رومن اردو منتخب کریں۔'],
                        ['Tap Play on any Ayah for Arabic recitation (80+ Qaris), turn on Urdu translation audio, or repeat Ayahs for Hifz.', 'کسی بھی آیت پر پلے دبا کر تلاوت سنیں، اردو ترجمہ آڈیو آن کریں، یا حفظ کے لیے آیات کی تکرار لگائیں۔']
                    ],
                    actions: [
                        { label: 'Open 15-Line Mushaf', labelUr: '15 سطری مصحف کھولیں', act: 'open-mushaf' },
                        { label: 'Normal Reading', labelUr: 'نارمل تلاوت', act: 'open-normal-reading' }
                    ]
                },
                {
                    id: 'tafsir-qaida',
                    icon: 'school',
                    title: 'Tafsir, Hifz, Bookmarks & Noorani Qaida',
                    titleUr: 'تفسیر، حفظ، بک مارکس اور نورانی قاعدہ',
                    hint: 'Offline Tafsir · Word Roots · 29-lesson Hardoi Qaida',
                    hintUr: 'آف لائن تفسیر · الفاظ کے مادے · 29 اسباق نورانی قاعدہ',
                    desc: 'Read Ma\'ariful Qur\'an Tafsir offline, check word roots and similar Ayahs, track Khatm progress and bookmarks, or learn with the 29-lesson Hardoi Noorani Qaida.',
                    descUr: 'آف لائن معارف القرآن پڑھیں، الفاظ کے مادے اور متشابہات دیکھیں، ختمِ قرآن اور بک مارکس محفوظ رکھیں، یا 29 اسباق والے نورانی قاعدہ سے سیکھیں۔',
                    steps: [
                        ['Open Tafsir & Hifz from any Ayah or the Qur\'an hub to read commentary or hide words while memorizing.', 'کسی بھی آیت یا قرآن ہب سے تفسیر و حفظ کھولیں اور حفظ کی مشق کے لیے الفاظ چھپائیں۔'],
                        ['Open Noorani Qaida for 29 guided lessons with Makharij diagrams, audio drills, practice quizzes, and book pages.', 'مخارج، آڈیو مشقوں، کوئز اور کتاب کے صفحات کے ساتھ 29 اسباق کے لیے نورانی قاعدہ کھولیں۔']
                    ],
                    actions: [
                        { label: 'Open Tafsir & Hifz', labelUr: 'تفسیر و حفظ کھولیں', act: 'open-tafsir' },
                        { label: 'Open Noorani Qaida', labelUr: 'نورانی قاعدہ کھولیں', act: 'open-qaidah' }
                    ]
                }
            ]
        },
        {
            id: 'mamulat',
            icon: 'self_improvement',
            art: 'icons/help_wazifa_worship.webp',
            title: 'Ma\'mulat, Muraqabah & My Report',
            titleUr: 'معمولات، مراقبہ اور میری رپورٹ',
            sub: 'Hazrat DB Audio · End & Save · Ashghaal · My Report',
            subUr: 'حضرت دامت برکاتہم آواز · ختم اور محفوظ · اشغال · میری رپورٹ',
            desc: 'Practice daily Naqshbandi Muraqabah with authentic voice guidance from Hazrat Shaykh Sayyed Muhammad Talha Qasmi DB, visual Sabaq guides, and your private My Report.',
            descUr: 'حضرت شیخ سید محمد طلحہ قاسمی دامت برکاتہم کی اصل آواز میں رہنمائی، سبق کے مقام کی تصویر اور نجی میری رپورٹ کے ساتھ روزانہ نقشبندی معمولات ادا کریں۔',
            guides: [
                {
                    id: 'muraqabah-guide',
                    icon: 'timer',
                    title: 'Muraqabah Timer, Voice Guidance & Ashghaal',
                    titleUr: 'مراقبہ ٹائمر، صوتی رہنمائی اور اشغال گائیڈ',
                    hint: 'Start guidance · End alarm · End & Save · Optional Sabaq #',
                    hintUr: 'ابتدائی رہنمائی · اختتامی آواز · وقت محفوظ کریں · سبق نمبر',
                    desc: 'Pick a Sabaq (or Multi-Sabaq with separate times), optionally enter your Sabaq number, and press Start. Hazrat DB\'s authentic voice guides the start and ending alarm.',
                    descUr: 'اپنا سبق (یا متعدد اسباق کے الگ اوقات) منتخب کریں، چاہیں تو سبق نمبر لکھیں اور شروع کریں۔ ابتدا اور اختتام پر حضرت دامت برکاتہم کی اصل آواز رہنمائی کرتی ہے۔',
                    steps: [
                        ['Tap Start to hear Hazrat DB\'s Muraqabah guidance followed by "Allah, Allah, Allah", and hear "La Ilaha Illallah, Illallah" when the timer ends.', 'شروع کرنے پر حضرت دامت برکاتہم کی رہنمائی اور "اللہ، اللہ، اللہ" سنیں، اور اختتام پر "لا الہ الا اللہ، الا اللہ" کی آواز سنیں۔'],
                        ['If you finish early, tap End & Save so the time spent is added to Today\'s Sessions instead of lost. Open "Where to Focus" to see exact Lataif locations and Ashghaal (including Nafi-o-Isbat).', 'اگر پہلے اٹھنا ہو تو "ختم اور محفوظ" دبائیں تاکہ گزرا ہوا وقت آج کے ریکارڈ میں جمع ہو جائے۔ لطائف اور اشغال کی تصویر کے لیے رہنمائی کھولیں۔']
                    ],
                    tip: ['Switch between Full Guidance + Allah 3x, Allah 3x Only, or Muted anytime using the audio button in Muraqabah.', 'مراقبہ میں اوپر آواز کے بٹن سے مکمل رہنمائی، صرف اللہ 3 مرتبہ، یا خاموش انداز کسی بھی وقت منتخب کریں۔'],
                    actions: [
                        { label: 'Open Muraqabah', labelUr: 'مراقبہ کھولیں', act: 'open-muraqaba' }
                    ]
                },
                {
                    id: 'mamulat-my-report',
                    icon: 'description',
                    title: 'Daily Ma\'mulat, Card PDF & My Report',
                    titleUr: 'روزانہ معمولات، کارڈ اور میری رپورٹ',
                    hint: '6 daily pillars · Rest Pause · Shareable report for Shaykh',
                    hintUr: '6 روزانہ معمولات · سفر/آرام وقفہ · شیخ کے لیے رپورٹ',
                    desc: 'Track your 6 daily Naqshbandi pillars (Muraqabah, Tasbiyat, Tilawat, Wuquf-e-Qalbi, Rabt-e-Shaikh & My Report), view the Ma\'mulat Card & Shajrah PDF, and keep private reflections.',
                    descUr: 'اپنے 6 روزانہ معمولات، معمولات کارڈ و شجرہ پی ڈی ایف اور نجی روزانہ تاثرات ایک جگہ محفوظ رکھیں۔',
                    steps: [
                        ['Open My Report to write a daily reflection, see your 30-day progress, or share a clean summary with your Shaykh in English, Urdu, or Roman Urdu.', 'میری رپورٹ کھول کر روزانہ تاثرات لکھیں، 30 دن کی کارکردگی دیکھیں یا اپنے شیخ کے لیے رپورٹ تیار کریں۔'],
                        ['Use Rest / Travel Pause in Ma\'mulat whenever travelling or unwell, and set a 4-digit PIN Lock in Settings › Advanced Settings if you want extra privacy.', 'سفر یا علالت میں وقفہ آن کریں، اور اضافی حفاظت کے لیے مزید ترتیبات سے 4 ہندسوں کا پن لاک لگائیں۔']
                    ],
                    actions: [
                        { label: 'Open Ma\'mulat', labelUr: 'معمولات کھولیں', act: 'open-mamulat' },
                        { label: 'Open My Report', labelUr: 'میری رپورٹ کھولیں', act: 'open-report' }
                    ]
                }
            ]
        },
        {
            id: 'zikr',
            icon: 'fingerprint',
            art: 'icons/help_wazifa_worship.webp',
            title: 'Zikr, Tasbeeh & Wazifa Studio',
            titleUr: 'ذکر، تسبیح اور وظیفہ اسٹوڈیو',
            sub: 'Smart Tasbeeh · Azkar · 99 Names · Custom Wazaif',
            subUr: 'سمارٹ تسبیح · اذکار · 99 اسماء · ذاتی وظائف',
            desc: 'Read Morning & Evening Azkar, Quranic Wazaif, and 99 Names of Allah, count on Smart Tasbeeh, or build your own step-by-step daily Wazifa.',
            descUr: 'صبح و شام کے اذکار، قرآنی وظائف اور اسماء الحسنیٰ پڑھیں، سمارٹ تسبیح پر گنتی کریں یا اپنا ذاتی وظیفہ بنائیں۔',
            sandbox: 'tasbeeh-demo',
            guides: [
                {
                    id: 'smart-tasbeeh',
                    icon: 'fingerprint',
                    title: 'Smart Tasbeeh, Azkar & 99 Names',
                    titleUr: 'سمارٹ تسبیح، اذکار اور اسماء الحسنیٰ',
                    hint: 'Tasbeeh-e-Fatimah (33-33-34) · Volume button counting',
                    hintUr: 'تسبیحِ فاطمہ (33-33-34) · والیوم بٹن سے گنتی',
                    desc: 'Count effortlessly with large touch targets, automatic phase transitions for Tasbeeh-e-Fatimah, soft bead sound, and optional Volume-Down button counting.',
                    descUr: 'بڑے بٹن، تسبیحِ فاطمہ کی خودکار تبدیلی، ہلکی آواز اور والیوم بٹن کے ساتھ آسانی سے ذکر گنیں۔',
                    steps: [
                        ['Open Zikr & Wazaif from Home for Morning/Evening Azkar, Adaab-e-Zikr, Quranic Wazaif (Manzil, 7 Munjiyat, 40 Rabbana), and 99 Names with audio.', 'ہوم سے ذکر و وظائف کھول کر صبح و شام کے اذکار، آدابِ ذکر، منزل، 40 ربنا اور اسماء الحسنیٰ پڑھیں۔'],
                        ['Open Smart Tasbeeh and tap anywhere on the counter (or press Volume Down / Spacebar) to count.', 'سمارٹ تسبیح کھول کر کاؤنٹر پر ٹیپ کریں یا والیوم بٹن سے گنتی کریں۔']
                    ],
                    actions: [
                        { label: 'Open Zikr & Wazaif', labelUr: 'ذکر و وظائف کھولیں', act: 'open-zikr' },
                        { label: 'Open Smart Tasbeeh', labelUr: 'سمارٹ تسبیح کھولیں', act: 'open-tasbeeh' }
                    ]
                },
                {
                    id: 'wazifa-studio',
                    icon: 'edit_note',
                    title: 'Wazifa Studio (Custom Wazaif)',
                    titleUr: 'وظیفہ اسٹوڈیو (ذاتی وظائف)',
                    hint: 'Build custom steps · 8 Ready Wazaif · Audio & PDF',
                    hintUr: 'اپنے مراحل بنائیں · 8 تیار وظائف · آڈیو اور پی ڈی ایف',
                    desc: 'Combine Surahs, Ayah ranges, Durood, and Duas into your own daily Wazifa, listen with Qari audio, save checkpoints, or print a clean PDF.',
                    descUr: 'سورتوں، آیات، درود اور دعاؤں کو جوڑ کر اپنا روزانہ وظیفہ بنائیں، قاری کی آواز میں سنیں یا پی ڈی ایف محفوظ کریں۔',
                    steps: [
                        ['Open Zikr & Wazaif › Misc. Zikr › Wazifa Studio, then start from one of 8 Ready Wazaif or tap New Wazifa.', 'ذکر و وظائف میں وظیفہ اسٹوڈیو کھولیں اور 8 تیار وظائف میں سے چنیں یا نیا وظیفہ بنائیں۔'],
                        ['Tap Play to listen step by step with repeat counts, or tap Read to mark off each step manually.', 'ترتیب وار سننے کے لیے پلے دبائیں یا خود پڑھتے ہوئے ہر مرحلے پر نشان لگائیں۔']
                    ],
                    actions: [
                        { label: 'Open Wazifa Studio', labelUr: 'وظیفہ اسٹوڈیو کھولیں', act: 'open-wazifa-studio' }
                    ]
                }
            ]
        },
        {
            id: 'salat',
            icon: 'mosque',
            art: 'icons/help_wazifa_worship.webp',
            title: 'Salat, Qibla, Travel & Qaza',
            titleUr: 'نماز، قبلہ، سفر اور قضا',
            sub: 'Timings · Qibla · Masjids · In-Flight · Calendar · Qaza',
            subUr: 'اوقات · قبلہ · مساجد · پرواز · کیلنڈر · قضا',
            desc: 'All 6 daily prayer tools offline: Hanafi prayer timings, Qibla compass, Masjid Near Me, Islamic Calendar (Bangalore moon sighting), In-Flight Namaz, and Qaza-e-Umri.',
            descUr: 'نماز کی تمام 6 سہولیات ایک جگہ: حنفی اوقاتِ نماز، قبلہ کمپاس، قریبی مساجد، اسلامی کیلنڈر، دورانِ پرواز نماز اور قضائے عمری۔',
            sandbox: 'salat-flow',
            guides: [
                {
                    id: 'salat-qibla-masjid',
                    icon: 'explore',
                    title: 'Prayer Times, Qibla & Masjid Near Me',
                    titleUr: 'اوقاتِ نماز، قبلہ اور قریبی مساجد',
                    hint: 'Hanafi Asr · Live compass · Save local Jama\'at times',
                    hintUr: 'حنفی عصر · قبلہ کمپاس · مقامی جماعت کے اوقات محفوظ کریں',
                    desc: 'Calculate accurate Hanafi prayer timings locally without sharing your location, find Qibla direction, and keep your local Masjid\'s Jama\'at times handy.',
                    descUr: 'اپنی لوکیشن شیئر کیے بغیر درست حنفی اوقاتِ نماز معلوم کریں، قبلہ رخ دیکھیں اور اپنی مقامی مسجد کی جماعت کے اوقات محفوظ رکھیں۔',
                    steps: [
                        ['Open Salat › Prayer Timings to view today\'s schedule, set your city or My Location, or adjust minute offsets.', 'نماز میں اوقاتِ نماز کھول کر اپنا شہر منتخب کریں یا منٹ کی تبدیلی سیٹ کریں۔'],
                        ['Open Qibla Compass on your phone and move it in a figure-8 if needed, or open Masjid Near Me to find and save nearby masjids.', 'قبلہ کمپاس کھول کر کعبہ کا رخ معلوم کریں، یا قریبی مساجد تلاش کر کے محفوظ کریں۔']
                    ],
                    actions: [
                        { label: 'Prayer Timings', labelUr: 'اوقاتِ نماز', act: 'open-salat-timings' },
                        { label: 'Qibla Compass', labelUr: 'قبلہ کمپاس', act: 'open-qibla' },
                        { label: 'Masjid Near Me', labelUr: 'قریبی مساجد', act: 'open-masjid' }
                    ]
                },
                {
                    id: 'calendar-inflight-qaza',
                    icon: 'flight',
                    title: 'Islamic Calendar, In-Flight Namaz & Qaza-e-Umri',
                    titleUr: 'اسلامی کیلنڈر، دورانِ پرواز نماز اور قضائے عمری',
                    hint: 'Bangalore moon sighting · Airplane mode ready · Private Qaza',
                    hintUr: 'بنگلور چاند کی تاریخ · ایئرپلین موڈ · نجی قضائے عمری',
                    desc: 'Check Islamic dates and Sunnah fasts, calculate prayer times mid-flight without Wi-Fi, and steadily track Qaza-e-Umri prayers privately.',
                    descUr: 'اسلامی تاریخیں اور مسنون روزے دیکھیں، بغیر انٹرنیٹ دورانِ پرواز اوقاتِ نماز نکالیں، اور نجی قضائے عمری کا حساب رکھیں۔',
                    steps: [
                        ['Islamic Calendar defaults to Bangalore moon sighting (-1 day from Umm al-Qura). Tap -1d / 0d / +1d anytime to adjust, and both the Top Bar and Home Prayer Bar update together.', 'اسلامی کیلنڈر بنگلور کے مطابق سیٹ ہے۔ چاند کی تاریخ بدلنے کے لیے -1d / 0d / +1d دبائیں، جس سے اوپر بار اور ہوم اسکرین بھی اپڈیٹ ہو جائیں گی۔'],
                        ['Use In-Flight Namaz by selecting departure and arrival airports plus takeoff time, and use Qaza-e-Umri to estimate and log missed prayers privately on your phone.', 'دورانِ پرواز نماز میں روانگی و آمد کے ایئرپورٹ اور وقت درج کریں، اور قضائے عمری میں اپنی قضا نمازیں نجی طور پر درج کریں۔']
                    ],
                    actions: [
                        { label: 'Islamic Calendar', labelUr: 'اسلامی کیلنڈر', act: 'open-calendar' },
                        { label: 'In-Flight Namaz', labelUr: 'دورانِ پرواز نماز', act: 'open-inflight' },
                        { label: 'Qaza-e-Umri', labelUr: 'قضائے عمری', act: 'open-qaza' }
                    ]
                }
            ]
        },
        {
            id: 'duas_masaail',
            icon: 'menu_book',
            art: 'icons/help_hifz_study.webp',
            title: 'Masnoon Duas & Masaail',
            titleUr: 'مسنون دعائیں اور مسائل',
            sub: 'Daily Duas · Audio · Hanafi Fiqh · Taleem Guides',
            subUr: 'روزمرہ دعائیں · آڈیو · حنفی فقہ · تصویری رہنمائی',
            desc: 'Browse categorized Masnoon Duas with audio and bookmarks, and read authentic Hanafi Masaail plus illustrated step-by-step Wudu and Salah guides.',
            descUr: 'مسنون دعائیں مع آڈیو اور بک مارکس پڑھیں، اور مستند حنفی مسائل کے ساتھ وضو اور نماز کی تصویری رہنمائی دیکھیں۔',
            sandbox: 'search-shortcuts',
            guides: [
                {
                    id: 'masnoon-duas',
                    icon: 'favorite',
                    title: 'Masnoon Duas & Protection',
                    titleUr: 'مسنون دعائیں اور حفاظت کے اذکار',
                    hint: 'Morning/Evening, Travel, Illness, Anxiety, Home & Masjid',
                    hintUr: 'صبح و شام، سفر، بیماری، پریشانی، گھر اور مسجد کی دعائیں',
                    desc: 'Every Dua includes clear Arabic text with Urdu and English translation, authentic reference, audio playback where available, and one-tap bookmarking.',
                    descUr: 'ہر دعا واضح عربی متن، اردو و انگریزی ترجمہ، مستند حوالے اور آڈیو و بک مارک سہولت کے ساتھ موجود ہے۔',
                    steps: [
                        ['Open Masnoon Duas from Home and pick a topic such as Anxiety, Travel, Protection, or Salah.', 'ہوم سے مسنون دعائیں کھولیں اور پریشانی، سفر، حفاظت یا نماز کا موضوع چنیں۔'],
                        ['Tap Listen to hear pronunciation or tap Bookmark to save your daily Duas.', 'تلفظ سننے کے لیے سنیں پر ٹیپ کریں یا روزانہ کی دعاؤں کو بک مارک کریں۔']
                    ],
                    actions: [
                        { label: 'Open Masnoon Duas', labelUr: 'مسنون دعائیں کھولیں', act: 'open-duas' }
                    ]
                },
                {
                    id: 'hanafi-masaail',
                    icon: 'balance',
                    title: 'Masaail & Illustrated Taleem Guides',
                    titleUr: 'حنفی مسائل اور وضو و نماز کا طریقہ',
                    hint: 'Clear Q&A · Wudu, Ghusl, Tayammum & Salah steps',
                    hintUr: 'واضح سوال و جواب · وضو، غسل، تیمم اور نماز کا طریقہ',
                    desc: 'Verify everyday Hanafi rulings on Purity, Salah, Sajdah Sahw, Travel, and Fasting, or review step-by-step illustrated guides and Fiqh terms.',
                    descUr: 'طہارت، نماز، سجدہ سہو، سفر اور روزے کے مستند حنفی مسائل، تصویری رہنمائی اور فقہی اصطلاحات پڑھیں۔',
                    steps: [
                        ['Open Masaail from Home or search keywords like Wudu, Sajdah Sahw, or Musafir.', 'ہوم سے مسائل کھولیں یا وضو، سجدہ سہو یا مسافر تلاش کریں۔'],
                        ['Open Fiqh Reference inside Masaail to review Types of Rulings and Fiqh Terms.', 'احکام کے درجات اور فقہی اصطلاحات کے لیے مسائل کے اندر فقہی حوالہ جات کھولیں۔']
                    ],
                    actions: [
                        { label: 'Open Masaail', labelUr: 'مسائل کھولیں', act: 'open-masaail' }
                    ]
                }
            ]
        },
        {
            id: 'bayanaat',
            icon: 'play_circle',
            art: 'icons/help_hero_sanctuary.webp',
            title: 'Bayanaat',
            titleUr: 'بیانات',
            sub: 'Peer Talha Qasmi DB · Videos · Shorts · Live · Series',
            subUr: 'پیر طلحہ قاسمی دامت برکاتہم · ویڈیوز · کلپس · لائیو',
            desc: 'Watch official Bayanaat, Short Clips, Live Majalis, and Series from Hazrat Shaykh Peer Talha Qasmi DB directly inside Al-Ehsan.',
            descUr: 'حضرت پیر طلحہ قاسمی دامت برکاتہم کے بیانات، مختصر کلپس، لائیو مجالس اور سلسلے براہِ راست الاحسان میں دیکھیں۔',
            guides: [
                {
                    id: 'bayanaat-guide',
                    icon: 'play_circle',
                    title: 'Bayanaat, Short Clips & Live Majalis',
                    titleUr: 'بیانات، مختصر کلپس اور لائیو مجالس',
                    hint: 'Videos · Shorts · Live · Series · Sleep Timer · Mini-Player',
                    hintUr: 'بیانات · مختصر کلپس · لائیو · سلسلے · سلیپ ٹائمر',
                    desc: 'Browse official talks, Short Clips, Live Majalis, and Series with Sleep Timer, Play Next, Saved list, and Minimize player.',
                    descUr: 'الاحسان کے اندر براہِ راست بیانات، مختصر کلپس، لائیو مجالس اور سلسلے دیکھیں، مع سلیپ ٹائمر، محفوظ فہرست اور منی پلیئر۔',
                    steps: [
                        ['Open Bayanaat from Home and switch tabs between Home, Videos, Shorts, Live, Series, and Saved.', 'ہوم سے بیانات کھولیں اور بیانات، مختصر کلپس، لائیو، سلسلے اور محفوظ فہرست دیکھیں۔'],
                        ['While watching, tap Sleep Timer to stop automatically, Minimize to browse while listening, or Open on YouTube anytime.', 'دیکھتے وقت خودکار بند کرنے کے لیے سلیپ ٹائمر لگائیں، یا منی پلیئر میں چلاتے رہیں۔']
                    ],
                    actions: [
                        { label: 'Open Bayanaat', labelUr: 'بیانات کھولیں', act: 'open-bayanaat' }
                    ]
                }
            ]
        },
        {
            id: 'hundi_announcements',
            icon: 'volunteer_activism',
            art: 'icons/help_hero_sanctuary.webp',
            title: 'Announcements & Digital Hundi',
            titleUr: 'اعلانات اور ڈیجیٹل ہنڈی',
            sub: '7-Day Notices · Daily Sadaqa · Receipts',
            subUr: '7 روزہ اعلانات · روزانہ صدقہ · رسیدیں',
            desc: 'Stay updated with 7-day Announcements, set aside daily Sadaqa or Ahdiya in Digital Hundi, and keep every Digital Receipt in your Inbox.',
            descUr: 'تازہ 7 روزہ اعلانات دیکھیں، ڈیجیٹل ہنڈی میں روزانہ صدقہ یا اہدیہ جمع کریں اور تمام رسیدیں ان باکس میں محفوظ رکھیں۔',
            sandbox: 'community-jump',
            guides: [
                {
                    id: 'announcements-guide',
                    icon: 'campaign',
                    title: 'Announcements (7-Day)',
                    titleUr: 'اعلانات (7 دن)',
                    hint: 'Majlis, Khankah & Safar updates · Direct Pay button',
                    hintUr: 'مجالس، خانقاہ اور سفر کے اعلانات · براہِ راست تعاون',
                    desc: 'Receive Majlis, Khankah, Madrasa, and Safar notices in one place. Old notices automatically clear after 7 days so only fresh updates stay visible.',
                    descUr: 'مجالس، خانقاہ، مدرسہ اور اسفار کے اعلانات ایک جگہ دیکھیں۔ پرانے اعلانات 7 دن بعد خود بخود ہٹ جاتے ہیں۔',
                    steps: [
                        ['Filter notices by Majlis & Events, Khankah & Madrasa, or Safar & Notice, or share any notice on WhatsApp.', 'مجالس، خانقاہ و مدرسہ یا سفر کے مطابق اعلانات دیکھیں یا واٹس ایپ پر شیئر کریں۔'],
                        ['When a Khankah or Madrasa notice includes a Contribute bar, enter your amount (INR, USD, or SAR) and tap Pay Now to receive an instant Digital Receipt.', 'جس اعلان میں تعاون کا بٹن ہو وہاں رقم (INR، USD یا SAR) درج کر کے فوری ادائیگی کریں اور ڈیجیٹل رسید حاصل کریں۔']
                    ],
                    actions: [
                        { label: 'Open Announcements', labelUr: 'اعلانات کھولیں', act: 'open-announcements' }
                    ]
                },
                {
                    id: 'hundi-inbox-guide',
                    icon: 'volunteer_activism',
                    title: 'Digital Hundi & Messages / Receipts Inbox',
                    titleUr: 'ڈیجیٹل ہنڈی اور پیغامات و رسیدیں',
                    hint: '9 Sadaqa occasions · INR / USD / SAR · Instant receipts',
                    hintUr: 'صدقہ کے 9 مواقع · INR / USD / SAR · فوری رسیدیں',
                    desc: 'Set aside daily Sadaqa in your Digital Hundi for gratitude, travel, sickness, or daily habit. At the end of the month or anytime, tap Send to Rahmat Group.',
                    descUr: 'شکرگزاری، سفر، بیماری یا روزانہ کی عادت کے لیے ڈیجیٹل ہنڈی میں صدقہ جمع کرتے جائیں اور مہینے کے آخر یا جب چاہیں رحمت گروپ کو بھیج دیں۔',
                    steps: [
                        ['Pick your currency (INR, USD, or SAR), Fund, and Occasion (from 9 occasions), enter an amount, and tap Add to Hundi. Enable Morning Sadaqa Reminder if desired.', 'کرنسی (INR، USD یا SAR)، مد اور موقع منتخب کریں، رقم لکھیں اور ہنڈی میں شامل کریں۔ چاہیں تو صبح کی یاد دہانی آن کریں۔'],
                        ['Tap Send to Rahmat Group whenever ready. Every Digital Hundi transfer and Khankah contribution automatically saves a Digital Receipt to your Inbox (envelope icon in the top bar) to view, print/PDF, or email.', 'جب چاہیں "رحمت گروپ کو بھیجیں" پر ٹیپ کریں۔ ہر ادائیگی کی ڈیجیٹل رسید خود بخود آپ کے ان باکس (اوپر لفافے کے نشان) میں محفوظ ہو جاتی ہے جسے آپ دیکھ، پرنٹ یا ای میل کر سکتے ہیں۔']
                    ],
                    actions: [
                        { label: 'Open Digital Hundi', labelUr: 'ڈیجیٹل ہنڈی کھولیں', act: 'open-hundi' },
                        { label: 'Open Inbox', labelUr: 'ان باکس کھولیں', act: 'open-inbox' }
                    ]
                }
            ]
        },
        {
            id: 'settings',
            icon: 'tune',
            art: 'icons/help_hifz_study.webp',
            title: 'Settings, Privacy & Access',
            titleUr: 'ترتیبات، پرائیویسی اور رسائی',
            sub: 'Themes · Large Text · PIN Lock · Backup · Mashaikh',
            subUr: 'تھیمز · بڑی تحریر · پن لاک · بیک اپ · مشائخ رسائی',
            desc: 'Customize themes, language, text size, reminders, Wudu Reminder, PIN Lock, Offline Files, Backup, and Mashaikh Access.',
            descUr: 'تھیم، زبان، بڑی تحریر، یاد دہانیاں، وضو کی یاد دہانی، پن لاک، آف لائن مواد، بیک اپ اور مشائخ رسائی اپنی ضرورت کے مطابق سیٹ کریں۔',
            sandbox: 'theme-senior-demo',
            guides: [
                {
                    id: 'themes-large-text',
                    icon: 'contrast',
                    title: 'Themes, Language & Large Text',
                    titleUr: 'تھیمز، زبان اور بڑی تحریر',
                    hint: 'Golden Glint · Dark Luxury · Classic Light · Large Text',
                    hintUr: 'سنہری جھلک · شاہی تاریک · کلاسک روشن · بڑی تحریر',
                    desc: 'Open Settings to switch language (EN / اردو), choose from 3 calm themes, turn on Large Text, set your city and Asr school, or toggle daily reminders.',
                    descUr: 'ترتیبات میں زبان (انگریزی / اردو)، 3 پُرسکون تھیمز، بڑی تحریر، شہر، عصر کا مسلک اور روزانہ یاد دہانیاں سیٹ کریں۔',
                    steps: [
                        ['Use Try It above or open Settings to switch between Golden Glint, Dark Luxury, and Classic Light.', 'اوپر موجود ڈیمو یا ترتیبات سے سنہری جھلک، شاہی تاریک یا کلاسک روشن تھیم چنیں۔'],
                        ['Turn on Large Text for bigger fonts and buttons across every screen, and visit Profile to set your name and daily reading goal.', 'پوری ایپ میں بڑی تحریر اور بٹنوں کے لیے بڑی تحریر آن کریں، اور پروفائل میں اپنا نام و روزانہ تلاوت کا ہدف سیٹ کریں۔']
                    ],
                    actions: [
                        { label: 'Open Settings', labelUr: 'ترتیبات کھولیں', act: 'open-settings' },
                        { label: 'Open Profile', labelUr: 'پروفائل کھولیں', act: 'open-profile' }
                    ]
                },
                {
                    id: 'privacy-backup-offline',
                    icon: 'shield',
                    title: 'Wudu Reminder, PIN Lock, Offline Files & Backup',
                    titleUr: 'وضو کی یاد دہانی، پن لاک، آف لائن مواد اور بیک اپ',
                    hint: 'Found inside Settings › Advanced Settings',
                    hintUr: 'ترتیبات ← مزید ترتیبات میں دستیاب',
                    desc: 'Keep your spiritual logs private with a 4-digit PIN Lock, turn on an optional Wudu Reminder, manage offline downloads, and save backups before switching phones.',
                    descUr: '4 ہندسوں کے پن لاک سے اپنی رپورٹ محفوظ رکھیں، اختیاری وضو کی یاد دہانی آن کریں، آف لائن مواد ڈاؤن لوڈ کریں اور بیک اپ محفوظ رکھیں۔',
                    steps: [
                        ['Open Settings › Advanced Settings to enable Wudu Reminder (OFF by default), set a 4-digit PIN Lock for My Report & Qaza, or adjust Arabic Font, Boldness, and Tajweed.', 'ترتیبات ← مزید ترتیبات کھول کر وضو کی یاد دہانی، میری رپورٹ و قضا کے لیے پن لاک، یا عربی خط اور تجوید رنگ سیٹ کریں۔'],
                        ['In Advanced Settings, tap Save Backup / Restore Backup to move your bookmarks, Qaza, and settings to a new phone, or open Offline Files to download content for offline use.', 'مزید ترتیبات میں بیک اپ محفوظ/بحال کریں، یا آف لائن استعمال کے لیے آف لائن مواد ڈاؤن لوڈ کریں۔']
                    ],
                    actions: [
                        { label: 'Advanced Settings', labelUr: 'مزید ترتیبات', act: 'open-settings-advanced' },
                        { label: 'Offline Files', labelUr: 'آف لائن مواد', act: 'open-offline' },
                        { label: 'Save Backup', labelUr: 'بیک اپ محفوظ کریں', act: 'export-backup' }
                    ]
                },
                {
                    id: 'mashaikh-access',
                    icon: 'lock',
                    title: 'Mashaikh Access & Advanced Wazaif',
                    titleUr: 'مشائخ رسائی اور خصوصی وظائف',
                    hint: 'Dua-e-Saifi · Khatm-e-Jami Khwajagan · Admin Tools',
                    hintUr: 'دعائے سیفی · ختمِ جامع خواجگان · انتظامی سہولیات',
                    desc: 'Advanced Wazaif (Dua-e-Saifi and Khatm-e-Jami Khwajagan) require Ijazat and stay hidden from general users by default so everyone practices safely.',
                    descUr: 'خصوصی وظائف (دعائے سیفی اور ختمِ جامع خواجگان) اجازت کے ساتھ پڑھے جاتے ہیں، اس لیے عام صارفین کے لیے پہلے سے پوشیدہ رہتے ہیں۔',
                    steps: [
                        ['Mashaikh and authorized persons can unlock them in Settings › Advanced Settings › Mashaikh Access (or by tapping the version number 5 times in About).', 'مشائخ اور مجاز حضرات انہیں ترتیبات ← مزید ترتیبات ← مشائخ رسائی (یا تعارف میں ورژن نمبر پر 5 مرتبہ ٹیپ کر کے) کھول سکتے ہیں۔'],
                        ['Mashaikh Access also unlocks posting 7-day Announcements and viewing Contribution Records.', 'مشائخ رسائی سے 7 دن کے اعلانات پوسٹ کرنے اور مالیاتی ریکارڈ دیکھنے کی سہولت بھی کھل جاتی ہے۔']
                    ],
                    actions: [
                        { label: 'Mashaikh Access', labelUr: 'مشائخ رسائی', act: 'open-mashaikh' }
                    ]
                }
            ]
        }
    ]);

    const TOUR_STEPS = Object.freeze([
        {
            art: 'icons/help_hero_sanctuary.webp',
            kicker: 'Step 1 of 6 · Welcome',
            kickerUr: 'مرحلہ 1 از 6 · خوش آمدید',
            title: 'Welcome to Al-Ehsan',
            titleUr: 'الاحسان میں خوش آمدید',
            text: 'A calm app for daily worship and study. Live prayer times, today\'s English and Bangalore Islamic dates, and your main sections sit cleanly on Home.',
            textUr: 'روزمرہ عبادت اور دینی مطالعہ کے لیے ایک پُرسکون، اشتہارات سے پاک ایپ۔ اوقاتِ نماز، آج کی انگریزی و بنگلور اسلامی تاریخ اور تمام 9 حصے ہوم اسکرین پر موجود ہیں۔',
            bullets: [
                ['Clear IndoPak Hanafi script & Jameel Noori Nastaleeq Urdu', 'واضح انڈوپاک حنفی رسم الخط اور جمیل نوری نستعلیق اردو'],
                ['3 themes (Golden Glint, Dark Luxury, Classic Light) & Large Text', '3 تھیمز (سنہری جھلک، شاہی تاریک، کلاسک روشن) اور بڑی تحریر'],
                ['Click the Al-Ehsan logo on desktop to show or hide the side menu', 'ڈیسک ٹاپ پر سائیڈ مینو کھولنے یا چھپانے کے لیے الاحسان لوگو پر کلک کریں']
            ],
            action: { label: 'Go to Home', labelUr: 'ہوم پر جائیں', act: 'open-home' }
        },
        {
            art: 'icons/help_reading_modes.webp',
            kicker: 'Step 2 of 6 · Qur\'an & Qaida',
            kickerUr: 'مرحلہ 2 از 6 · قرآن اور قاعدہ',
            title: '15-Line Mushaf, Normal View, Tafsir & Qaida',
            titleUr: '15 سطری مصحف، نارمل تلاوت، تفسیر اور قاعدہ',
            text: 'Recite in 15-Line IndoPak Mushaf, Normal view (with two-finger pinch to zoom), or Word by Word with 80+ Qaris, Urdu audio, offline Tafsir, and Noorani Qaida.',
            textUr: '15 سطری مصحف، نارمل انداز (زوم کی سہولت) یا لفظ بلفظ تلاوت کریں، مع 80+ قراء، اردو آڈیو، آف لائن تفسیر اور نورانی قاعدہ۔',
            bullets: [
                ['Normal view: Arabic Only or With Translation + pinch to zoom', 'نارمل انداز: صرف عربی یا مع ترجمہ + دو انگلیوں سے زوم'],
                ['15-Line Mushaf: classic 610-page Hifz layout', '15 سطری مصحف: مستند 610 صفحات کا حفاظ نسخہ'],
                ['Word by Word audio, offline Tafsir & 29-lesson Hardoi Noorani Qaida', 'لفظ بلفظ آڈیو، آف لائن تفسیر اور 29 اسباق والا ہردوئی نورانی قاعدہ']
            ],
            action: { label: 'Open 15-Line Mushaf', labelUr: '15 سطری مصحف کھولیں', act: 'open-mushaf' }
        },
        {
            art: 'icons/help_wazifa_worship.webp',
            kicker: 'Step 3 of 6 · Muraqabah & Ma\'mulat',
            kickerUr: 'مرحلہ 3 از 6 · مراقبہ اور معمولات',
            title: 'Muraqabah with Authentic Audio & My Report',
            titleUr: 'اصل آواز کے ساتھ مراقبہ اور میری رپورٹ',
            text: 'Sit for Muraqabah with authentic voice guidance from Hazrat Shaykh Sayyed Muhammad Talha Qasmi DB, visual Sabaq & Ashghaal guides, and your private My Report.',
            textUr: 'حضرت شیخ سید محمد طلحہ قاسمی دامت برکاتہم کی اصل آواز میں رہنمائی، سبق و اشغال گائیڈ اور نجی میری رپورٹ کے ساتھ مراقبہ کریں۔',
            bullets: [
                ['Start plays Hazrat DB\'s guidance + "Allah, Allah, Allah"; ending plays "La Ilaha Illallah"', 'شروع میں حضرت کی رہنمائی و "اللہ، اللہ، اللہ" اور اختتام پر "لا الہ الا اللہ"'],
                ['Single Sabaq or Multi-Sabaq timer, optional Sabaq #, and End & Save keeps elapsed time', 'ایک یا متعدد اسباق کا ٹائمر، اختیاری سبق نمبر، اور "ختم اور محفوظ" سے وقت محفوظ'],
                ['Private My Report with 30-day progress & shareable summary for your Shaykh', '30 دن کے ریکارڈ اور شیخ کے لیے خلاصہ کے ساتھ نجی میری رپورٹ']
            ],
            action: { label: 'Open Muraqabah', labelUr: 'مراقبہ کھولیں', act: 'open-muraqaba' }
        },
        {
            art: 'icons/help_wazifa_worship.webp',
            kicker: 'Step 4 of 6 · Zikr, Duas & Masaail',
            kickerUr: 'مرحلہ 4 از 6 · ذکر، دعائیں اور مسائل',
            title: 'Smart Tasbeeh, Wazifa Studio, Duas & Masaail',
            titleUr: 'سمارٹ تسبیح، وظیفہ اسٹوڈیو، دعائیں اور مسائل',
            text: 'Count on Smart Tasbeeh, build custom personal Wazaif in Wazifa Studio, and browse Masnoon Duas and Hanafi Masaail completely offline.',
            textUr: 'سمارٹ تسبیح پر ذکر گنیں، وظیفہ اسٹوڈیو میں ذاتی وظائف بنائیں، اور مسنون دعائیں و حنفی مسائل آف لائن پڑھیں۔',
            bullets: [
                ['Morning & Evening Azkar, Quranic Wazaif, 99 Names & Smart Tasbeeh', 'صبح و شام کے اذکار، قرآنی وظائف، 99 اسماء اور سمارٹ تسبیح'],
                ['Wazifa Studio: 8 Ready Wazaif + custom step-by-step builder with audio & PDF', 'وظیفہ اسٹوڈیو: 8 تیار وظائف اور ذاتی وظیفہ بنانے کی سہولت'],
                ['Masnoon Duas & illustrated Hanafi Masaail (Wudu, Ghusl, Salah)', 'مسنون دعائیں اور وضو، غسل و نماز کی تصویری حنفی رہنمائی']
            ],
            action: { label: 'Open Zikr & Wazaif', labelUr: 'ذکر و وظائف کھولیں', act: 'open-zikr' }
        },
        {
            art: 'icons/help_hero_sanctuary.webp',
            kicker: 'Step 5 of 6 · Bayanaat, Notices & Sadaqa',
            kickerUr: 'مرحلہ 5 از 6 · بیانات، اعلانات اور صدقہ',
            title: 'Bayanaat, Announcements & Digital Hundi',
            titleUr: 'بیانات، اعلانات اور ڈیجیٹل ہنڈی',
            text: 'Listen to Hazrat DB\'s Bayanaat & Short Clips, read 7-day Announcements, add daily Sadaqa or Ahdiya to Digital Hundi, and keep every receipt in your Inbox.',
            textUr: 'حضرت دامت برکاتہم کے بیانات اور مختصر کلپس سنیں، 7 روزہ اعلانات دیکھیں، ڈیجیٹل ہنڈی میں روزانہ صدقہ یا اہدیہ جمع کریں اور ان باکس میں رسیدیں رکھیں۔',
            bullets: [
                ['Bayanaat: Videos, Short Clips, Live Majalis, Series & Sleep Timer', 'بیانات: ویڈیوز، مختصر کلپس، لائیو مجالس، سلسلے اور سلیپ ٹائمر'],
                ['Announcements: 7-day fresh notices + direct Khankah/Madrasa Pay', 'اعلانات: 7 دن کے تازہ اعلانات اور خانقاہ/مدرسہ تعاون'],
                ['Digital Hundi: 9 Sadaqa occasions, INR/USD/SAR, Morning Reminder & Inbox Receipts', 'ڈیجیٹل ہنڈی: 9 مواقع، INR/USD/SAR، صبح کی یاد دہانی اور ان باکس رسیدیں']
            ],
            action: { label: 'Open Digital Hundi', labelUr: 'ڈیجیٹل ہنڈی کھولیں', act: 'open-hundi' }
        },
        {
            art: 'icons/help_hifz_study.webp',
            kicker: 'Step 6 of 6 · Salat & Privacy',
            kickerUr: 'مرحلہ 6 از 6 · نماز اور پرائیویسی',
            title: 'Salat, Qibla, In-Flight & Privacy Controls',
            titleUr: 'نماز، قبلہ، پرواز اور پرائیویسی ترتیبات',
            text: 'View Hanafi timings, Qibla compass, Masjid Near Me, Bangalore Islamic Calendar, In-Flight Namaz, and private Qaza-e-Umri, with full offline privacy.',
            textUr: 'حنفی اوقاتِ نماز، قبلہ کمپاس، قریبی مساجد، بنگلور اسلامی کیلنڈر، دورانِ پرواز نماز اور نجی قضائے عمری مکمل پرائیویسی کے ساتھ استعمال کریں۔',
            bullets: [
                ['Core study and worship tools work offline once saved', 'بنیادی عبادت و مطالعہ کی سہولیات آف لائن بھی دستیاب ہیں'],
                ['Settings › Advanced Settings: Wudu Reminder, PIN Lock, Backup & Mashaikh Access', 'ترتیبات ← مزید ترتیبات: وضو کی یاد دہانی، پن لاک، بیک اپ اور مشائخ رسائی'],
                ['Built-in Report Issue button to share a marked screenshot anytime', 'کسی بھی غلطی کی اطلاع کے لیے اسکرین شاٹ کے ساتھ فوری رپورٹ سہولت']
            ],
            action: { label: 'Open Settings', labelUr: 'ترتیبات کھولیں', act: 'open-settings' }
        }
    ]);

    const QUICK_FAQS = Object.freeze([
        {
            q: 'How does Muraqabah voice guidance and End & Save work?',
            qUr: 'مراقبہ میں آواز کی رہنمائی اور "ختم اور محفوظ" کیسے کام کرتا ہے؟',
            a: 'When you press Start, Al-Ehsan plays Hazrat Shaykh Peer Talha Qasmi DB\'s authentic Muraqabah guidance followed by "Allah, Allah, Allah", and plays "La Ilaha Illallah, Illallah" when the timer ends. If you finish early, tap End & Save so the elapsed time is recorded in Today\'s Sessions instead of discarded.',
            aUr: 'شروع دبانے پر حضرت پیر طلحہ قاسمی دامت برکاتہم کی اصل آواز میں مراقبہ کی رہنمائی اور "اللہ، اللہ، اللہ" چلتی ہے، اور اختتام پر "لا الہ الا اللہ، الا اللہ" کی آواز آتی ہے۔ وقت سے پہلے ختم کرنے پر "ختم اور محفوظ" دبائیں تاکہ گزرا ہوا وقت آج کے ریکارڈ میں محفوظ ہو جائے۔',
            act: { label: 'Open Muraqabah', labelUr: 'مراقبہ کھولیں', id: 'open-muraqaba' }
        },
        {
            q: 'How does Digital Hundi work and where do my receipts go?',
            qUr: 'ڈیجیٹل ہنڈی کیسے کام کرتی ہے اور میری رسیدیں کہاں محفوظ ہوتی ہیں؟',
            a: 'Add daily Sadaqa in INR, USD, or SAR across 9 occasions and let it total automatically. Whenever ready, tap Send to Rahmat Group. Every Digital Hundi transfer and Khankah/Madrasa announcement contribution automatically saves a Digital Receipt in your Inbox (envelope icon in the top bar), where you can view, print/PDF, or email it.',
            aUr: '9 مواقع کے مطابق INR، USD یا SAR میں روزانہ صدقہ جمع کرتے جائیں۔ جب چاہیں "رحمت گروپ کو بھیجیں" پر ٹیپ کریں۔ ہر ادائیگی کی ڈیجیٹل رسید خود بخود آپ کے ان باکس (اوپر لفافے کے نشان) میں محفوظ ہو جاتی ہے جسے آپ دیکھ، پرنٹ یا ای میل کر سکتے ہیں۔',
            act: { label: 'Open Digital Hundi', labelUr: 'ڈیجیٹل ہنڈی کھولیں', id: 'open-hundi' }
        },
        {
            q: 'Why do Announcements disappear after 7 days?',
            qUr: 'اعلانات 7 دن بعد خود بخود کیوں ہٹ جاتے ہیں؟',
            a: 'Announcements automatically expire after one week so outdated Majlis or Safar notices do not clutter your screen. Only fresh notices from the last 7 days remain visible.',
            aUr: 'اعلانات ایک ہفتے بعد خود بخود ہٹ جاتے ہیں تاکہ پرانے مجالس یا سفر کے اعلانات اسکرین پر جمع نہ ہوں اور صرف تازہ اعلانات ہی نظر آئیں۔',
            act: { label: 'Open Announcements', labelUr: 'اعلانات کھولیں', id: 'open-announcements' }
        },
        {
            q: 'How is the Islamic date calculated, and can I adjust it?',
            qUr: 'اسلامی تاریخ کیسے شمار ہوتی ہے، اور کیا میں اسے بدل سکتا ہوں؟',
            a: 'By default, Al-Ehsan follows Bangalore (India) moon sighting (-1 day from Umm al-Qura) across the Top Bar, Home Prayer Bar, and Islamic Calendar. You can adjust it anytime by -1d, 0d, or +1d inside Salat › Islamic Calendar.',
            aUr: 'الاحسان میں اوپر بار، ہوم اوقاتِ نماز اور اسلامی کیلنڈر بنگلور (بھارت) کی رؤیتِ ہلال کے مطابق سیٹ ہیں۔ آپ نماز ← اسلامی کیلنڈر میں جا کر کسی بھی وقت -1d، 0d یا +1d تبدیلی کر سکتے ہیں۔',
            act: { label: 'Open Islamic Calendar', labelUr: 'اسلامی کیلنڈر کھولیں', id: 'open-calendar' }
        },
        {
            q: 'How do I open or hide the side menu on desktop?',
            qUr: 'ڈیسک ٹاپ پر سائیڈ مینو کیسے کھولیں یا چھپائیں؟',
            a: 'To keep your screen clean, the side panel starts hidden on desktop (in both English and Urdu). Click the Al-Ehsan logo in the top bar anytime to open or hide it.',
            aUr: 'صاف ستھرے منظر کے لیے ڈیسک ٹاپ پر سائیڈ پینل پہلے سے بند رہتا ہے۔ اسے کھولنے یا چھپانے کے لیے کسی بھی وقت اوپر الاحسان لوگو پر کلک کریں۔',
            act: { label: 'Go to Home', labelUr: 'ہوم پر جائیں', id: 'open-home' }
        },
        {
            q: 'Where are Dua-e-Saifi and Khatm-e-Jami Khwajagan?',
            qUr: 'دعائے سیفی اور ختمِ جامع خواجگان کہاں ہیں؟',
            a: 'Because these advanced Wazaif require Ijazat, they are hidden for general users by default. Mashaikh and authorized users can unlock them in Settings › Advanced Settings › Mashaikh Access.',
            aUr: 'یہ خصوصی وظائف اجازت کے ساتھ پڑھے جاتے ہیں، اس لیے عام صارفین کے لیے پہلے سے پوشیدہ رہتے ہیں۔ مشائخ اور مجاز حضرات انہیں ترتیبات ← مزید ترتیبات ← مشائخ رسائی سے کھول سکتے ہیں۔',
            act: { label: 'Mashaikh Access', labelUr: 'مشائخ رسائی', id: 'open-mashaikh' }
        },
        {
            q: 'Where are Wudu Reminder, PIN Lock, and Backup & Restore?',
            qUr: 'وضو کی یاد دہانی، پن لاک اور بیک اپ کہاں ملتے ہیں؟',
            a: 'Open Settings › Advanced Settings. Wudu Reminder is OFF by default so you can read right away. From the same screen, you can set a 4-digit PIN Lock for My Report & Qaza-e-Umri, and tap Save Backup or Restore Backup when changing phones.',
            aUr: 'ترتیبات ← مزید ترتیبات کھولیں۔ وضو کی یاد دہانی پہلے سے بند ہوتی ہے۔ اسی اسکرین سے آپ میری رپورٹ اور قضائے عمری کے لیے 4 ہندسوں کا پن لاک لگا سکتے ہیں اور نیا فون لیتے وقت بیک اپ محفوظ یا بحال کر سکتے ہیں۔',
            act: { label: 'Advanced Settings', labelUr: 'مزید ترتیبات', id: 'open-settings-advanced' }
        },
        {
            q: 'Does Al-Ehsan work offline?',
            qUr: 'کیا الاحسان آف لائن کام کرتا ہے؟',
            a: 'Yes. Qur\'an, 15-Line Mushaf, Tafsir, Noorani Qaida, Ma\'mulat, Muraqabah, Zikr, Duas, Masaail, prayer times, Qibla, and In-Flight Namaz work offline (open Offline Files to save everything on your device). Bayanaat videos and online transfers require internet.',
            aUr: 'جی ہاں۔ قرآن، 15 سطری مصحف، تفسیر، نورانی قاعدہ، معمولات، مراقبہ، ذکر، دعائیں، مسائل، اوقاتِ نماز، قبلہ اور دورانِ پرواز نماز آف لائن کام کرتے ہیں۔ بیانات کی ویڈیوز اور آن لائن ادائیگی کے لیے انٹرنیٹ درکار ہوتا ہے۔',
            act: { label: 'Offline Files', labelUr: 'آف لائن مواد', id: 'open-offline' }
        },
        {
            q: 'How do I report a typo or screen issue?',
            qUr: 'کسی لفظ، اعراب یا اسکرین کی غلطی کیسے بتاؤں؟',
            a: 'Tap Report Issue below or in the menu. Al-Ehsan captures the current screen so you can mark the exact spot and send it straight to Jamia support.',
            aUr: 'نیچے یا مینو میں "غلطی بتائیں" پر ٹیپ کریں۔ ایپ اسکرین شاٹ لے گی جس پر آپ نشان لگا کر جامعہ سپورٹ کو بھیج سکتے ہیں۔',
            act: { label: 'Report Issue', labelUr: 'غلطی بتائیں', id: 'open-flag-reporter' }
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
        ov.setAttribute('aria-label', 'Help');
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
                        const qst = (global.AE && global.AE.state && global.AE.state.quran) || {};
                        navigateAE('quran-reader', { surah: qst.lastSurah || 1, ayah: qst.lastAyah || 1, mode: 'normal' });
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
                    case 'open-mamulat':
                    case 'open-worship':
                        navigateAE('mamulat');
                        break;
                    case 'open-muraqaba':
                        navigateAE('mamulat-muraqaba');
                        break;
                    case 'open-report':
                        navigateAE('mamulat-report');
                        break;
                    case 'open-zikr':
                        navigateAE('zikr');
                        break;
                    case 'open-tasbeeh':
                        if (global.AE && typeof global.AE.openTasbeeh === 'function') global.AE.openTasbeeh();
                        else navigateAE('zikr-tasbeeh');
                        break;
                    case 'open-wazifa-studio':
                        navigateAE('zikr-misc', { tab: 'builder' });
                        break;
                    case 'open-salat':
                        navigateAE('salat');
                        break;
                    case 'open-salat-timings':
                        navigateAE('salat-timings');
                        break;
                    case 'open-qibla':
                        navigateAE('salat-qibla');
                        break;
                    case 'open-masjid':
                        navigateAE('salat-masjid');
                        break;
                    case 'open-calendar':
                        navigateAE('salat-hijri');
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
                    case 'open-bayanaat':
                        navigateAE('bayanaat');
                        break;
                    case 'open-announcements':
                        navigateAE('announcements');
                        break;
                    case 'open-hundi':
                        navigateAE('hundi');
                        break;
                    case 'open-inbox':
                        navigateAE('inbox');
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
                    case 'open-settings-advanced':
                        navigateAE('settings-advanced');
                        break;
                    case 'open-mashaikh':
                        navigateAE('settings-advanced', { focus: 'mashaikh' });
                        break;
                    case 'open-offline':
                        navigateAE('offline-manager');
                        break;
                    case 'open-profile':
                        navigateAE('profile');
                        break;
                    case 'export-backup':
                        if (global.AE && typeof global.AE.exportBackup === 'function') global.AE.exportBackup();
                        else navigateAE('settings-advanced');
                        break;
                    case 'open-flag-reporter':
                        if (!isFeatVis('issue_reporter')) break;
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

    function toggleSandboxLargeText() {
        const next = !isLargeTextOn();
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
        if (kind === 'quick-jump') {
            const pills = [
                { act: 'open-mushaf', ico: 'auto_stories', lbl: t('15-Line Mushaf', '15 سطری مصحف') },
                { act: 'open-muraqaba', ico: 'self_improvement', lbl: t('Muraqabah', 'مراقبہ') },
                { act: 'open-zikr', ico: 'fingerprint', lbl: t('Zikr & Wazaif', 'ذکر و وظائف') },
                { act: 'open-salat-timings', ico: 'mosque', lbl: t('Salat', 'نماز') },
                { act: 'open-duas', ico: 'favorite', lbl: t('Masnoon Duas', 'مسنون دعائیں') },
                { act: 'open-masaail', ico: 'balance', lbl: t('Masaail', 'مسائل') },
                { act: 'open-bayanaat', ico: 'play_circle', lbl: t('Bayanaat', 'بیانات') },
                { act: 'open-announcements', ico: 'campaign', lbl: t('Announcements', 'اعلانات') },
                { act: 'open-hundi', ico: 'volunteer_activism', lbl: t('Digital Hundi', 'ڈیجیٹل ہنڈی') },
                { act: 'open-inbox', ico: 'mail', lbl: t('Inbox', 'ان باکس') }
            ];
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">grid_view</span>${esc(t('Quick Jump', 'فوری رسائی'))}</span>
                    </div>
                    <div class="aeh-try-row">
                        ${pills.map((p) => `<button type="button" class="aeh-try-btn" data-aeh-act="${esc(p.act)}"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">${p.ico}</span><span>${esc(p.lbl)}</span></button>`).join('')}
                    </div>
                </div>`;
        }

        if (kind === 'community-jump') {
            const pills = [
                { act: 'open-announcements', ico: 'campaign', lbl: t('Announcements', 'اعلانات') },
                { act: 'open-hundi', ico: 'volunteer_activism', lbl: t('Digital Hundi', 'ڈیجیٹل ہنڈی') },
                { act: 'open-inbox', ico: 'mail', lbl: t('Messages & Receipts', 'پیغامات و رسیدیں') }
            ];
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">volunteer_activism</span>${esc(t('Open Directly', 'براہِ راست کھولیں'))}</span>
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
                    <div class="aeh-demo-note">${esc(t('15-Line IndoPak Mushaf · Classic 610-page layout · Switch to Normal anytime for larger text.', '15 سطری انڈوپاک مصحف · مستند 610 صفحات · بڑے خط کے لیے کسی بھی وقت نارمل انداز کھولیں۔'))}</div>`;
            } else if (m === 'wbw') {
                preview = `
                    <div class="aeh-wbw-demo-row">
                        <div class="aeh-wbw-demo-tile"><span class="aeh-wbw-demo-ar" lang="ar">بِسْمِ</span><span class="aeh-wbw-demo-en">${esc(t('In the name', 'نام سے'))}</span></div>
                        <div class="aeh-wbw-demo-tile"><span class="aeh-wbw-demo-ar" lang="ar">اللّٰهِ</span><span class="aeh-wbw-demo-en">${esc(t('of Allah', 'اللہ کے'))}</span></div>
                        <div class="aeh-wbw-demo-tile"><span class="aeh-wbw-demo-ar" lang="ar">الرَّحْمٰنِ</span><span class="aeh-wbw-demo-en">${esc(t('Most Gracious', 'بے حد مہربان'))}</span></div>
                        <div class="aeh-wbw-demo-tile"><span class="aeh-wbw-demo-ar" lang="ar">الرَّحِیْمِ</span><span class="aeh-wbw-demo-en">${esc(t('Most Merciful', 'نہایت رحم والا'))}</span></div>
                    </div>
                    <div class="aeh-demo-note">${esc(t('Word by Word meanings offline · Tap any word to listen.', 'لفظ بلفظ معانی آف لائن · سننے کے لیے کسی بھی لفظ پر ٹیپ کریں۔'))}</div>`;
            } else {
                preview = `
                    <div class="aeh-demo-arabic" lang="ar" dir="rtl" style="font-size:1.7rem;">لَاۤ إِلٰهَ إِلَّاۤ أَنْتَ سُبْحَانَكَ إِنِّيْ كُنْتُ مِنَ الظَّالِمِيْنَ ۝</div>
                    <div class="aeh-demo-note">${esc(t('Normal view · Arabic Only or With Translation · Pinch to zoom or adjust size in Advanced Settings.', 'نارمل انداز · صرف عربی یا مع ترجمہ · دو انگلیوں سے زوم کریں یا مزید ترتیبات میں خط کا سائز بدلیں۔'))}</div>`;
            }
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">auto_stories</span>${esc(t('Try It · Reading Modes', 'آزمائیں · تلاوت کے انداز'))}</span>
                    </div>
                    <div class="aeh-seg-row" role="tablist" aria-label="${esc(t('Reading mode preview', 'تلاوت کے انداز'))}">
                        <button type="button" class="aeh-seg-btn${m === 'normal' ? ' active' : ''}" data-aeh-demo-mode="normal">${esc(t('Normal', 'نارمل'))}</button>
                        <button type="button" class="aeh-seg-btn${m === 'mushaf15' ? ' active' : ''}" data-aeh-demo-mode="mushaf15">${esc(t('15-Line', '15 سطری'))}</button>
                        <button type="button" class="aeh-seg-btn${m === 'wbw' ? ' active' : ''}" data-aeh-demo-mode="wbw">${esc(t('Word by Word', 'لفظ بلفظ'))}</button>
                    </div>
                    <div class="aeh-sandbox-stage">${preview}</div>
                </div>`;
        }

        if (kind === 'tasbeeh-demo') {
            const ph = TASBEEH_PHRASES[state.demoTasbeehPhase] || TASBEEH_PHRASES[0];
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">fingerprint</span>${esc(t('Try It · Tap to Count Tasbeeh', 'آزمائیں · تسبیح گننے کے لیے ٹیپ کریں'))}</span>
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
                            <div class="aeh-demo-note" role="status" aria-live="polite">${esc(t(`${ph.en}: ${state.demoTasbeehCount} of ${ph.target} · Moves automatically through Tasbeeh-e-Fatimah (33-33-34).`, `${ph.ur}: ${state.demoTasbeehCount} / ${ph.target} · تسبیحِ فاطمہ (33-33-34) خودکار اگلے ذکر پر منتقل ہوتی ہے۔`))}</div>
                        </div>
                    </div>
                </div>`;
        }

        if (kind === 'salat-flow') {
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">mosque</span>${esc(t('Daily Prayer & Travel Tools', 'نماز اور سفر کی سہولیات'))}</span>
                    </div>
                    <div class="aeh-flow-row">
                        <div class="aeh-flow-step">
                            <span class="aeh-step-num">1</span>
                            <strong>${esc(t('Prayer Times', 'اوقاتِ نماز'))}</strong>
                            <span>${esc(t('Offline Hanafi timings & Makruh alerts', 'آف لائن حنفی اوقات اور مکروہ اوقات'))}</span>
                        </div>
                        <div class="aeh-flow-step">
                            <span class="aeh-step-num">2</span>
                            <strong>${esc(t('Qibla & Travel', 'قبلہ اور سفر'))}</strong>
                            <span>${esc(t('Qibla compass, Masjids & In-Flight Namaz', 'قبلہ کمپاس، مساجد اور دورانِ پرواز نماز'))}</span>
                        </div>
                        <div class="aeh-flow-step">
                            <span class="aeh-step-num">3</span>
                            <strong>${esc(t('Calendar & Qaza', 'کیلنڈر اور قضا'))}</strong>
                            <span>${esc(t('Bangalore Islamic date & private Qaza tracker', 'بنگلور اسلامی تاریخ اور نجی قضا حساب'))}</span>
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
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">bolt</span>${esc(t('Try It · Tap Any Search Shortcut', 'آزمائیں · کسی بھی شارٹ کٹ پر ٹیپ کریں'))}</span>
                    </div>
                    <div class="aeh-sandbox-stage">
                        <div class="aeh-shortcut-grid">
                            ${SEARCH_SHORTCUTS.map((s) => {
                                const isQuranicUr = isUr() && s.q === 'Yaseen';
                                const lblHtml = isQuranicUr
                                    ? `<span class="ae-ar" lang="ar" dir="rtl">${esc(s.labelUr)}</span>`
                                    : esc(t(s.q, s.labelUr));
                                return `<button type="button" class="aeh-shortcut-chip${s.q === activeObj.q ? ' active' : ''}" data-aeh-demo-shortcut="${esc(s.q)}" aria-pressed="${s.q === activeObj.q ? 'true' : 'false'}">${lblHtml}</button>`;
                            }).join('')}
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
            const largeOn = isLargeTextOn();
            return `
                <div class="aeh-sandbox">
                    <div class="aeh-sandbox-head">
                        <span class="aeh-sandbox-tag"><span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">palette</span>${esc(t('Try It · Themes & Large Text', 'آزمائیں · تھیمز اور بڑی تحریر'))}</span>
                    </div>
                    <div class="aeh-sandbox-stage">
                        <div class="aeh-seg-row" role="group" aria-label="${esc(t('Switch Theme', 'تھیم تبدیل کریں'))}">
                            <button type="button" class="aeh-seg-btn${curTheme === 'golden-glint' ? ' active' : ''}" data-aeh-demo-theme="golden-glint">${esc(t('Golden Glint', 'سنہری جھلک'))}</button>
                            <button type="button" class="aeh-seg-btn${curTheme === 'dark-luxury' ? ' active' : ''}" data-aeh-demo-theme="dark-luxury">${esc(t('Dark Luxury', 'شاہی تاریک'))}</button>
                            <button type="button" class="aeh-seg-btn${curTheme === 'classic-light' ? ' active' : ''}" data-aeh-demo-theme="classic-light">${esc(t('Classic Light', 'کلاسک روشن'))}</button>
                        </div>
                        <div class="aeh-senior-toggle-row">
                            <div>
                                <strong style="font-size:0.84rem; display:block;">${esc(t('Large Text', 'بڑی تحریر'))}</strong>
                                <span style="font-size:0.74rem; color:var(--aeh-muted);">${esc(t('Bigger text & buttons across the app', 'پوری ایپ میں بڑی تحریر اور بڑے بٹن'))}</span>
                            </div>
                            <button type="button" class="aeh-senior-pill${largeOn ? ' active' : ''}" data-aeh-demo-senior="1" aria-pressed="${largeOn}">
                                ${esc(largeOn ? t('ON', 'آن') : t('OFF', 'آف'))}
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
        const allowAct = !!(f.act && (f.act.id !== 'open-flag-reporter' || isFeatVis('issue_reporter')));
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
                    ${allowAct ? `<div class="aeh-try-row">
                        <button type="button" class="aeh-try-btn" data-aeh-act="${esc(f.act.id)}">
                            <span>${esc(t(f.act.label, f.act.labelUr))}</span>
                            <span class="material-symbols-rounded aeh-flip-rtl" style="font-size:16px;" aria-hidden="true">arrow_forward</span>
                        </button>
                    </div>` : ''}
                </div>
            </details>`;
    }

    function renderSupportCardHtml() {
        if (!isFeatVis('help_support_card')) return '';
        const showFlag = isFeatVis('issue_reporter');
        return `
            <div class="aeh-support-card">
                <div class="aeh-support-head">
                    <span class="aeh-jamia-avatar" aria-hidden="true">
                        <img class="aeh-jamia-logo aeh-jamia-dark" src="icons/jamia_logo_emblem_dark.png" alt="" aria-hidden="true" width="24" height="24">
                        <img class="aeh-jamia-logo aeh-jamia-light" src="icons/jamia_logo_emblem_white.png" alt="" aria-hidden="true" width="24" height="24">
                    </span>
                    <div class="aeh-support-copy">
                        <strong>${esc(t('Jamia Abi Hurairah Support', 'جامعہ ابی ہریرہ سپورٹ'))}</strong>
                        <span>${esc(t('Private & offline ready', 'محفوظ اور آف لائن دستیاب'))}</span>
                    </div>
                </div>
                <div class="aeh-support-btns">
                    ${showFlag ? `<button type="button" id="aeh-btn-flag" class="aeh-btn-sec" data-aeh-act="open-flag-reporter">
                        <span class="material-symbols-rounded" style="font-size:18px;" aria-hidden="true">flag</span>
                        <span>${esc(featTitle('issue_reporter', 'Report Issue', 'غلطی بتائیں'))}</span>
                    </button>` : ''}
                    <a class="aeh-btn-sec" href="mailto:jamiasupport1@gmail.com?subject=Al-Ehsan%20Support">
                        <span class="material-symbols-rounded" style="font-size:18px;" aria-hidden="true">mail</span>
                        <span>${esc(t('Email Support', 'ای میل سپورٹ'))}</span>
                    </a>
                </div>
            </div>`;
    }

    function renderSearchResultsHtml(qRaw) {
        const rawQ = String(qRaw || '').trim().slice(0, 200);
        const q = rawQ.toLowerCase();
        const eng = global.AESearchEngine;
        const hasSmart = !!(eng && typeof eng.matchesSmartOffline === 'function');
        const matchHelp = (hay) => hasSmart ? !!eng.matchesSmartOffline(hay, rawQ) : String(hay || '').toLowerCase().includes(q);
        const catHits = [];
        const guideHits = [];
        HELP_CATEGORIES.forEach((cat) => {
            const catHay = `${cat.title} ${cat.titleUr} ${cat.sub} ${cat.subUr} ${cat.desc} ${cat.descUr}`;
            if (matchHelp(catHay)) catHits.push(cat);
            cat.guides.forEach((g) => {
                const hay = [
                    cat.title, cat.titleUr, cat.sub, cat.subUr,
                    g.title, g.titleUr, g.hint, g.hintUr, g.desc, g.descUr,
                    ...g.steps.flat(),
                    ...(g.tip || [])
                ].join(' ');
                if (matchHelp(hay)) guideHits.push({ cat, g });
            });
        });
        const faqHits = isFeatVis('help_quick_faqs')
            ? QUICK_FAQS.filter((f) => matchHelp(`${f.q} ${f.qUr} ${f.a} ${f.aUr}`))
            : [];

        if (!catHits.length && !guideHits.length && !faqHits.length) {
            return `<div class="aeh-empty-search">
                <span class="material-symbols-rounded" style="font-size:32px; color:var(--aeh-accent); display:block; margin-bottom:6px;" aria-hidden="true">search_off</span>
                <div>${esc(t(`No help topics matched "${qRaw}". Try: muraqabah, hundi, bayanaat, announcements, mushaf, qibla, pin, or mashaikh.`, `"${qRaw}" کے لیے کوئی رہنمائی نہیں ملی۔ مراقبہ، ہنڈی، بیانات، اعلانات، مصحف یا قبلہ تلاش کریں۔`))}</div>
            </div>`;
        }

        let html = '';
        if (catHits.length) {
            html += `<div class="aeh-sec-head"><h4 class="aeh-sec-title">${esc(t(`Matching Topics (${catHits.length})`, `متعلقہ موضوعات (${catHits.length})`))}</h4></div>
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
            <div class="aeh-sec-head"><h4 class="aeh-sec-title">${esc(t('Topics', 'موضوعات'))}</h4></div>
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
            ${isFeatVis('help_quick_faqs') ? `
            <div class="aeh-sec-head"><h4 class="aeh-sec-title">${esc(featTitle('help_quick_faqs', 'Quick FAQs', 'عام سوالات کے فوری جوابات'))}</h4></div>
            <div class="aeh-guide-list">
                ${QUICK_FAQS.map((f) => renderFaqHtml(f, false)).join('')}
            </div>` : ''}`;
    }

    function renderTopbar() {
        const bar = document.getElementById('aeh-topbar');
        if (!bar) return;
        const isHome = state.view === 'home';
        const activeCat = state.view === 'category' ? HELP_CATEGORIES.find((c) => c.id === state.categoryId) : null;
        const titleText = state.view === 'tour'
            ? t('App Tour', 'ایپ کا تعارف')
            : (activeCat ? t(activeCat.title, activeCat.titleUr) : t('Help', 'مدد'));
        const subText = isHome
            ? t('Quick Guide', 'مختصر گائیڈ')
            : (state.view === 'tour'
                ? t('Tap Next to explore Al-Ehsan', 'اہم خصوصیات دیکھنے کے لیے آگے بڑھیں')
                : (activeCat ? t(activeCat.sub, activeCat.subUr) : t('Quick Guide', 'مختصر گائیڈ')));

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
                ${state.view !== 'tour' && isFeatVis('help_app_tour') ? `<button type="button" class="aeh-tour-pill" data-aeh-start-tour="1" aria-label="${esc(featTitle('help_app_tour', 'App Tour', 'ایپ کا تعارف'))}">
                    <span class="material-symbols-rounded" style="font-size:16px;" aria-hidden="true">play_arrow</span>
                    <span>${esc(featTitle('help_app_tour', 'App Tour', 'ایپ کا تعارف'))}</span>
                </button>` : ''}
                <button type="button" class="aeh-close-btn ae-help-close" data-aeh-close="1" data-ae-help-close="1" aria-label="${esc(t('Close Help', 'مدد بند کریں'))}" title="${esc(t('Close', 'بند کریں'))}">
                    <span class="material-symbols-rounded" aria-hidden="true">close</span>
                </button>
            </div>`;
    }

    function renderBody(opts) {
        const body = document.getElementById('aeh-body');
        if (!body) return;

        if (state.view === 'tour') {
            if (!isFeatVis('help_app_tour')) {
                state.view = 'home';
                render(opts);
                return;
            }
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
                    <h4 class="aeh-hero-heading">${esc(t('Quick Guide', 'مختصر گائیڈ'))}</h4>
                    <p class="aeh-hero-desc">${esc(t('Take a quick tour, search a question below, or pick a topic.', 'مختصر تعارف دیکھیں، نیچے کوئی سوال تلاش کریں یا موضوع منتخب کریں۔'))}</p>
                    <div class="aeh-hero-actions">
                        ${isFeatVis('help_app_tour') ? `<button type="button" id="aeh-btn-tour" class="aeh-btn-pri" data-aeh-start-tour="1">
                            <span class="material-symbols-rounded" style="font-size:19px;" aria-hidden="true">play_circle</span>
                            <span>${esc(featTitle('help_app_tour', 'App Tour', 'ایپ کا تعارف'))}</span>
                        </button>` : ''}
                        <button type="button" class="aeh-btn-sec" data-aeh-act="open-muraqaba">
                            <span class="material-symbols-rounded" style="font-size:18px;" aria-hidden="true">self_improvement</span>
                            <span>${esc(t('Open Muraqabah', 'مراقبہ کھولیں'))}</span>
                        </button>
                    </div>
                </div>
            </div>
            <div class="aeh-search-wrap">
                <span class="material-symbols-rounded aeh-search-ico" aria-hidden="true">search</span>
                <input type="search" id="aeh-search-input" class="aeh-search-input" value="${esc(state.query)}" placeholder="${esc(t('Search muraqabah, hundi, bayanaat, mushaf...', 'مراقبہ، ہنڈی، بیانات، مصحف تلاش کریں...'))}" aria-label="${esc(t('Search Help topics', 'مدد کے موضوعات تلاش کریں'))}">
                <button type="button" id="aeh-search-clear" class="aeh-search-clear" data-aeh-clear-search="1" aria-label="${esc(t('Clear search', 'تلاش صاف کریں'))}"${state.query ? '' : ' hidden'}>
                    <span class="material-symbols-rounded" style="font-size:18px;" aria-hidden="true">close</span>
                </button>
            </div>
            <div id="aeh-home-dynamic" aria-live="polite">${mainContent}</div>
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
        if (!isFeatVis('help_center')) return;
        const o = (opts && typeof opts === 'object' && !(opts instanceof Element)) ? opts : {};
        const trig = (opts instanceof Element) ? opts : (triggerEl || (document.activeElement instanceof HTMLElement ? document.activeElement : null));
        state.query = '';
        if (o.tour && isFeatVis('help_app_tour')) {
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
        } else if (state.view !== 'home') {
            if (state.histDepth < 2) {
                state.histDepth = 2;
                if (global.AE && typeof global.AE.pushHistoryStep === 'function') {
                    global.AE.pushHistoryStep('help-' + state.view);
                }
            } else if (global.AE && typeof global.AE.replaceHistoryStep === 'function') {
                global.AE.replaceHistoryStep('help-' + state.view);
            }
        } else if (state.view === 'home' && state.histDepth > 1) {
            state.histDepth = 1;
            if (global.AE && typeof global.AE.popHistoryStep === 'function') {
                global.AE.popHistoryStep(1);
            }
        }
        state.open = true;
        ov.setAttribute('dir', isUr() ? 'rtl' : 'ltr');
        ov.setAttribute('aria-label', t('Help', 'مدد'));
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
                if (!isFeatVis('help_app_tour')) return;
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
                const refoc = document.querySelector(`[data-aeh-demo-tasbeeh="${dTasbeeh}"]`);
                if (refoc && refoc.focus) { try { refoc.focus({ preventScroll: true }); } catch (_) {} }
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
                toggleSandboxLargeText();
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
            if (e.key === 'Tab' && isOpen()) {
                const modal = document.getElementById(MODAL_ID);
                if (modal) {
                    const focusables = modal.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])');
                    if (focusables.length) {
                        const first = focusables[0];
                        const last = focusables[focusables.length - 1];
                        if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
                            e.preventDefault();
                            last.focus();
                        } else if (!e.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
                            e.preventDefault();
                            first.focus();
                        }
                    }
                }
                return;
            }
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
                if (document.documentElement && document.documentElement.classList.contains('ae-auth-locked')) return;
                if (global.AE_REPORTER && typeof global.AE_REPORTER.isOpen === 'function' && global.AE_REPORTER.isOpen()) return;
                if (global.AEWazifaStudio && typeof global.AEWazifaStudio.isOpen === 'function' && global.AEWazifaStudio.isOpen()) return;
                const overlayIds = ['ae-auth-gate', 'ae-onboarding-gate', 'ae-selfie-modal', 'ae-splash-overlay', 'ae-wudu-modal', 'ae-sheet-overlay', 'ae-drawer-overlay', 'ae-brand-menu'];
                for (let i = 0; i < overlayIds.length; i++) {
                    const ov = document.getElementById(overlayIds[i]);
                    if (ov && !ov.hidden && global.getComputedStyle(ov).display !== 'none') return;
                }
                if (document.querySelector('.ae-hundi-modal-overlay:not([hidden]), .ae-ha-modal-overlay:not([hidden])')) return;
                if (!isFeatVis('help_center')) return;
                e.preventDefault();
                openHelp();
            }
        });

        if (typeof global.addEventListener === 'function') {
            global.addEventListener('ae-features-changed', () => {
                if (!isOpen()) return;
                if (!isFeatVis('help_center')) {
                    closeHelp();
                    return;
                }
                if (state.view === 'tour' && !isFeatVis('help_app_tour')) {
                    state.view = 'home';
                }
                render({ keepScroll: true });
            });
        }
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
