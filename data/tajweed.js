/**
 * Offline Colorful Tajweed Engine - Calibrated for AlQuran Neo v5x1/v5x3 (Hanafi / Indo-Pak) & Standard Arabic
 * Zero dependencies, 100% offline, preserves exact AlQuran Neo font shaping & GSUB ligatures
 *
 * Exports (window.TajweedEngine & CommonJS module.exports):
 *   - VERSION: engine version string
 *   - RULES: metadata array for accessible Color Guide / Legend
 *   - renderWords(wordsArray, options): returns array of HTML strings (1 per word), applying cross-word Tajweed rules
 *   - renderText(text, options): applies Tajweed to a full Arabic verse/phrase string (preserving spaces/ornaments)
 *   - renderRuleSample(ruleOrId): renders a rule's legend sample highlighting ONLY that target rule
 *   - getRuleInfo(className): returns { id, cls, name, nameEn, nameRo, nameUr, nameAr, desc, descRo, descUr } for a Tajweed class/id
 *   - isUrduText(text): detects Urdu-specific Nastaliq characters so Urdu poetry is never colored as Quranic Tajweed
 *   - clearCache(): clears internal LRU render cache
 */
(function (root) {
    'use strict';

    const URDU_ONLY_RE = /[\u0679\u067E\u0686\u0688\u0691\u0698\u06A9\u06AF\u06BA\u06BE\u06C1\u06C2\u06C3\u06D2]/;
    const WAQF_SALAY_RE = /^ص\u064E?ل[\u064E\u0670]?ے$/;
    // Unambiguous plain-text Indo-Pak Waqf stop/continue markers inside vowelled drills (e.g. Takhti 27)
    const PLAIN_HARD_STOP_WORDS = new Set(['سكتة', 'سَكْتَة', 'وقفة', 'وَقْفَة', 'قف', 'م', 'مـ']);
    const PLAIN_WAQF_STOP_WORDS = new Set(['ط', 'ج', 'ز', 'ص', 'ق', 'ك']);
    const PLAIN_PASS_WORDS = new Set(['صلے', 'صَلٰے', 'صلی']);
    // Real Arabic words that double as Waqf markers only when options.plainWaqfMarks === true
    const PLAIN_OPTIN_HARD_STOP_WORDS = new Set(['قِفْ']);
    const PLAIN_OPTIN_PASS_WORDS = new Set(['لا', 'مع']);
    const HTML_ESC_RE = /[&<>"']/;

    const QALQALAH_SET = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
    const IKHFA_SET = new Set(['ت', 'ث', 'ج', 'د', 'ذ', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ف', 'ق', 'ك']);
    const IDGHAM_GHUNNAH_SET = new Set(['ی', 'ي', 'ن', 'م', 'و']);
    const IDGHAM_NO_GHUNNAH_SET = new Set(['ل', 'ر']);
    // Sun letters for Lam Shamsiyyah (excluding ل to avoid touching اللّٰه / الَّذِیْنَ; double-Lam non-Allah handled separately)
    const SUN_LETTERS_SET = new Set(['ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ن']);
    // Non-assimilating letters excluded from generic Mutamathilayn (handled by dedicated Madd / Noon / Meem rules)
    const NON_MUTAMATHILAYN_SET = new Set(['ن', 'م', 'ا', 'و', 'ی', 'ي', 'ى', 'أ', 'إ', 'آ', 'ٱ', 'ء', 'ؤ', 'ئ']);
    // Dual-joining letters (connect left to the next letter in Arabic cursive shaping)
    const CONNECTS_LEFT_SET = new Set(['ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'ھ', 'ی', 'ي', 'ئ', 'ـ']);
    // Alif variants that form mandatory Lam-Alif GSUB ligatures (Lookup L10 in AlQuran Neo)
    const ALIF_LIG_SET = new Set(['ا', 'أ', 'إ', 'آ', 'ٱ']);
    // Hamza base letters (for Madd Muttasil check after U+0622)
    const HAMZA_BASE_SET = new Set(['ء', 'أ', 'إ', 'ؤ', 'ئ']);
    // AlQuran Neo GSUB Lookup 13 aesthetic presentation-form ligature trigger sets
    const L13_RA_PREV_SET = new Set(['ب', 'ت', 'ی', 'ي']);
    const L13_NOON_PREV_SET = new Set(['ب', 'ت', 'ل', 'ی', 'ي']);
    const L13_HEM_PREV_SET = new Set(['ب', 'ت', 'ث', 'ن', 'ی', 'ي']);

    // Mandatory stop / pause marks that ALWAYS halt cross-word Tajweed assimilation/Ikhfa/Iqlab:
    //   U+E03F: Saktah (75:27 مَنْ رَاقٍ, 83:14 بَلْ رَانَ, etc.)
    //   U+E059: Saktah + Waqf (36:52 مَّرْقَدِنَا)
    //   U+E085: Ayah-end Saktah (18:1 عِوَجًا)
    //   U+E026: Waqf Lazim مـ (2:26, 2:253, 4:171, 7:73, etc.)
    //   U+E035, U+E03E, U+E042: Compound Waqf Lazim variants (3:7, 5:51, 6:124, 7:187, 67:19)
    //   U+06D8: Standard Unicode Waqf Lazim (ۘ), U+06DD: End of Ayah (۝)
    const HARD_STOP_CODES = new Set([
        0xE03F, 0xE059, 0xE085,
        0xE026, 0xE035, 0xE03E, 0xE042,
        0x06D8, 0x06DD, 0x25CB, 0x06D4
    ]);

    // Waqf Mutlaq / Major stop marks that halt cross-word Tajweed whenever the next word's first letter
    // does NOT carry a Shaddah (U+0651). Continue-preferred marks (U+E00A لا, U+E00B ۙ, U+E00C صلے,
    // U+E00D ق, U+E024, U+E025, U+E027, U+E02C, U+E037, U+E038, U+E057, U+E05F, U+E060) are NOT halted.
    const WAQF_STOP_CODES = new Set([
        0xE006, 0xE007, 0xE008, 0xE009,
        0xE029, 0xE02A, 0xE02B, 0xE02D, 0xE02E, 0xE030, 0xE031,
        0xE03B, 0xE040, 0xE041, 0xE046, 0xE048, 0xE04C, 0xE04D, 0xE04F,
        0x0615, 0x06D6, 0x06D7, 0x06DA
    ]);

    // Stop / sentence boundaries after which an initial Hamzatul-Wasl (offset === 0) starts fresh
    // and is pronounced (NOT marked silent).
    const STOP_BOUNDARY_CODES = new Set([
        0xE03F, 0xE059, 0xE085,
        0xE026, 0xE035, 0xE03E, 0xE042,
        0x06D8, 0x06DD, 0x25CB, 0x06D4,
        0x0615, 0x06D6, 0x06D7, 0x06DA,
        0x060C, 0x061B, 0x061F,
        0x0A, 0x0D, 0x2E, 0x3B, 0x21, 0x3F, 0x3A
    ]);

    const RULES = [
        {
            id: 'ghunnah',
            cls: 'tj-ghunnah',
            nameEn: 'Ghunnah (Nasalization)',
            nameRo: 'Ghunnah (2 Harakat)',
            nameAr: 'غُنَّة',
            nameUr: 'غنہ (۲ حرکات)',
            desc: 'Hold a clear nasal sound for 2 counts on Noon (نّ) or Meem (مّ) with Shaddah.',
            descRo: 'Noon (نّ) ya Meem (مّ) mushaddad par naak mein waazeh aawaz ke saath 2 harakat ke barabar ghunnah karein.',
            descUr: 'نّ یا مّ (مشدد) پر ناک میں واضح آواز کے ساتھ ۲ حرکات کے برابر غنہ کریں۔',
            sampleWords: ['اِنَّ اللّٰهَ', 'ثُمَّ', 'كَانَ النَّاسُ']
        },
        {
            id: 'idgham-ghunnah',
            cls: 'tj-idgham-ghunnah',
            nameEn: 'Idgham with Ghunnah',
            nameRo: 'Idgham ma\'al-Ghunnah (2 Harakat)',
            nameAr: 'إِدْغَام بِغُنَّة',
            nameUr: 'ادغام مع الغنہ (۲ حرکات)',
            desc: 'Merge Noon Sakinah/Tanween into ی ن م و (across words), or Meem Sakinah into م, with 2 counts of nasalization.',
            descRo: 'Noon Sakin ya Tanween ke baad (ی، ن، م، و) ya Meem Sakin ke baad (م) aaye to 2 harakat ghunnah ke saath mila kar parhein.',
            descUr: 'نون ساکن یا تنوین کے بعد (ی، ن، م، و) یا میم ساکن کے بعد (م) آئے تو ۲ حرکات غنہ کے ساتھ ملا کر پڑھیں۔',
            sampleWords: ['مَنْ یَّقُوْلُ', 'صِرَاطًا مُّسْتَقِیْمًا', 'لَهُمْ مَّا یَشَآءُوْنَ']
        },
        {
            id: 'ikhfa',
            cls: 'tj-ikhfa',
            nameEn: 'Ikhfa & Ikhfa Shafawi',
            nameRo: 'Ikhfa o Ikhfa-e-Shafawi (2 Harakat)',
            nameAr: 'إِخْفَآءٌ',
            nameUr: 'اخفاء و اخفاءِ شفوی (۲ حرکات)',
            desc: 'Lightly conceal Noon Sakinah/Tanween before the 15 Ikhfa letters, or Meem Sakinah before ب, with 2 counts of nasalization.',
            descRo: 'Noon Sakin ya Tanween ke baad Ikhfa ke 15 huroof, ya Meem Sakin ke baad (ب) aaye to 2 harakat ghunnah ke saath halka chhupa kar parhein.',
            descUr: 'نون ساکن یا تنوین کے بعد اخفاء کے ۱۵ حروف، یا میم ساکن کے بعد (ب) آئے تو ۲ حرکات غنہ کے ساتھ ہلکا چھپا کر پڑھیں۔',
            sampleWords: ['مِنْ شَرٍّ', 'فَتْحٌ قَرِیْبٌ', 'تَرْمِیْهِمْ بِحِجَارَةٍ']
        },
        {
            id: 'iqlab',
            cls: 'tj-iqlab',
            nameEn: 'Iqlab (Conversion to Meem)',
            nameRo: 'Iqlab (2 Harakat)',
            nameAr: 'إِقْلَاب',
            nameUr: 'اقلاب (۲ حرکات)',
            desc: 'Convert Noon Sakinah or Tanween into a soft Meem sound with Ghunnah before ب.',
            descRo: 'Noon Sakin ya Tanween ke baad (ب) aaye to use 2 harakat ghunnah ke saath narm Meem ki aawaz mein badal kar parhein.',
            descUr: 'نون ساکن یا تنوین کے بعد (ب) آئے تو اسے ۲ حرکات غنہ کے ساتھ نرم میم کی آواز میں بدل کر پڑھیں۔',
            sampleWords: ['مِنْۢ بَعْدِ', 'سَمِیْعٌۢ بَصِیْرٌ', 'لَیُنْۢبَذَنَّ']
        },
        {
            id: 'qalqalah',
            cls: 'tj-qalqalah',
            nameEn: 'Qalqalah (Echoing Bounce)',
            nameRo: 'Qalqalah (ق ط ب ج د)',
            nameAr: 'قَلْقَلَة',
            nameUr: 'قلقلہ (ق ط ب ج د)',
            desc: 'Produce a crisp echoing bounce on ق ط ب ج د when carrying a Sukun (ـْ).',
            descRo: 'Huroof-e-Qalqalah (ق، ط، ب، ج، د) par Jazm (ـْ) ho to waazeh goonj aur jhatke ke saath ada karein.',
            descUr: 'حروفِ قلقلہ (ق، ط، ب، ج، د) پر جزم (ـْ) ہو تو واضح گونج اور جھٹکے کے ساتھ ادا کریں۔',
            sampleWords: ['یَجْعَلْ', 'خَلَقْنَا', 'لَقَدْ']
        },
        {
            id: 'madd-oblig',
            cls: 'tj-madd-oblig',
            nameEn: 'Madd Lazim / Muttasil (4-6 Counts)',
            nameRo: 'Madd-e-Lazim o Muttasil (4-6 Harakat)',
            nameAr: 'مَدّ لَازِم / مُتَّصِل',
            nameUr: 'مدِ لازم و متصل (۴ تا ۶ حرکات)',
            desc: 'Prolong the vowel for 4-5 counts (Muttasil) or 6 counts (Lazim / Huruf Muqatta\'at).',
            descRo: 'Madd-e-Muttasil mein 4 se 5 harakat aur Madd-e-Lazim ya Huroof-e-Muqatta\'at mein 6 harakat ke barabar kheench kar parhein.',
            descUr: 'مدِ متصل میں ۴ تا ۵ حرکات اور مدِ لازم یا حروفِ مقطعات میں ۶ حرکات کے برابر کھینچ کر پڑھیں۔',
            sampleWords: ['الضَّآلِّیْنَ', 'الٓمّٓ', 'اُولٰٓئِكَ']
        },
        {
            id: 'madd-jaiz',
            cls: 'tj-madd-jaiz',
            nameEn: 'Madd Munfasil / Jaiz (4-5 Counts)',
            nameRo: 'Madd-e-Munfasil o Jaiz (4-5 Harakat)',
            nameAr: 'مَدّ مُنْفَصِل / جَآئِزٌ',
            nameUr: 'مدِ منفصل و جائز (۴ تا ۵ حرکات)',
            desc: 'Prolong the vowel for 4-5 counts (Hanafi / Hafs) when a Madd letter meets Hamza in the next word.',
            descRo: 'Harf-e-Madd ke baad agle kalime mein Hamzah aaye to Hanafi/Hafs riwayat ke mutabiq 4 se 5 harakat kheench kar parhein.',
            descUr: 'حرفِ مد کے بعد اگلے کلمے میں ہمزہ آئے تو حنفی/حفص روایت کے مطابق ۴ تا ۵ حرکات کھینچ کر پڑھیں۔',
            sampleWords: ['فِیْۤ اَمْرِنَا', 'لَاۤ اِلٰهَ', 'اِلَّاۤ اَنْتَ', 'قَالُوْۤا اِنَّا']
        },
        {
            id: 'silent',
            cls: 'tj-silent',
            nameEn: 'Silent Letter / Idgham without Ghunnah',
            nameRo: 'Huroof-e-Samitah o Idgham Bila Ghunnah',
            nameAr: 'حُرُوف صَامِتَة / إِدْغَام بِلَا غُنَّة',
            nameUr: 'حروفِ صامتہ و ادغام بلا غنہ',
            desc: 'Written but not pronounced in continuous recitation (Lam Shamsiyyah, silent Alif, Hamzatul-Wasl, or Noon/Tanween merging silently into ل / ر).',
            descRo: 'Ye huroof likhe jaate hain magar mila kar parhne mein ada nahi hote (Laam-e-Shamsiyyah, Alif-e-Samitah, Hamzat-ul-Wasl, ya ل / ر mein bina ghunnah Idgham).',
            descUr: 'یہ حروف لکھے جاتے ہیں مگر ملا کر پڑھنے میں ادا نہیں ہوتے (لامِ شمسیہ، الفِ صامتہ، ہمزۃ الوصل، یا ل / ر میں بلا غنہ ادغام)۔',
            sampleWords: ['قَالُوْا', 'مِنْ رَّبِّكَ', 'اِذَا الشَّمْسُ']
        }
    ];

    const RULE_BY_ID = new Map();
    for (let i = 0; i < RULES.length; i++) {
        RULE_BY_ID.set(RULES[i].id, RULES[i]);
    }

    // Bounded LRU cache for renderWords() (Map preserves insertion order)
    const MAX_CACHE = 4000;
    const renderCache = new Map();

    function escapeHtml(str) {
        if (!str) return '';
        const s = String(str);
        if (!HTML_ESC_RE.test(s)) return s;
        return s
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function isUrduWord(word) {
        if (!word) return false;
        const t = String(word).trim();
        if (!t || WAQF_SALAY_RE.test(t)) return false;
        return URDU_ONLY_RE.test(t);
    }

    function isUrduText(str) {
        if (!str) return false;
        const toks = String(str).split(/\s+/);
        for (let i = 0; i < toks.length; i++) {
            if (isUrduWord(toks[i])) return true;
        }
        return false;
    }

    function normalizeRuleId(input) {
        if (!input || typeof input !== 'string') return '';
        const trimmed = input.trim();
        if (!trimmed) return '';
        if (RULE_BY_ID.has(trimmed)) return trimmed;
        // Support '.tj-ghunnah', 'tj-ghunnah', or multi-class strings like 'tj tj-madd-oblig active'
        const tokens = trimmed.split(/\s+/);
        for (let i = 0; i < tokens.length; i++) {
            let tok = tokens[i];
            if (tok.charCodeAt(0) === 46) tok = tok.slice(1); // leading '.'
            if (tok.startsWith('tj-')) tok = tok.slice(3);
            if (RULE_BY_ID.has(tok)) return tok;
        }
        return '';
    }

    /**
     * Fast charCodeAt predicates replacing per-character regexes in tokenizeWord().
     */
    function isIqlabPuaCode(c) {
        return (
            c === 0x06E2 || c === 0x06ED || c === 0xE06C ||
            (c >= 0xE811 && c <= 0xE816) ||
            c === 0xF64A || c === 0xF64B || c === 0xF65B ||
            c === 0xF65D || c === 0xF66A || c === 0xF66B || c === 0xF66D
        );
    }

    function isCombiningCode(c) {
        if (c >= 0x064B && c <= 0x065F) return true;
        if (c === 0x0670) return true;
        if (c >= 0x0610 && c <= 0x061A) return true;
        // Combining Quranic marks (0x06DC small seen, 0x06DF-0x06ED silent/madd/iqlab);
        // keep 0x06D6-0x06DB and 0x06DD-0x06DE as standalone stop/ayah ornaments.
        if (c === 0x06DC || (c >= 0x06DF && c <= 0x06ED)) return true;
        // AlQuran Neo Iqlab small-meem PUA marks & 52:21 hamza+kasratan combining glyph (U+F657)
        if (c === 0xF657 || isIqlabPuaCode(c)) return true;
        return false;
    }

    function isBaseLetterCode(c) {
        return (
            (c >= 0x0621 && c <= 0x063A) ||
            (c >= 0x0641 && c <= 0x064A) ||
            c === 0x06CC ||
            c === 0x0671 ||
            (c >= 0x075A && c <= 0x077F)
        );
    }

    function isSpaceCode(c) {
        return c === 0x20 || c === 0x09 || c === 0x0A || c === 0x0D || c === 0x0C || c === 0xA0;
    }

    /**
     * Tokenize a single word (or multi-word phrase slot) into atomic grapheme units
     * (base char + all following combining marks) using fast charCodeAt scanning.
     * Advances `wordIdxRef.val` across any internal whitespace so multi-word entries
     * passed to renderWords() (e.g. rule.sampleWords) still get full cross-word Tajweed!
     */
    function tokenizeWord(word, wordIdxRef, outUnits, contextHasVowels, plainWaqfMarks) {
        const str = word ? String(word) : '';
        const trimmed = str.trim();
        const curW = wordIdxRef.val;
        // Plain-text Indo-Pak Waqf stop/continue markers inside vowelled phrases (e.g. Takhti 27)
        if (contextHasVowels && trimmed) {
            let stopKind = null;
            if (PLAIN_HARD_STOP_WORDS.has(trimmed) || (plainWaqfMarks && PLAIN_OPTIN_HARD_STOP_WORDS.has(trimmed))) {
                stopKind = 'hard';
            } else if (PLAIN_WAQF_STOP_WORDS.has(trimmed)) {
                stopKind = 'waqf';
            } else if (PLAIN_PASS_WORDS.has(trimmed) || WAQF_SALAY_RE.test(trimmed) || (plainWaqfMarks && PLAIN_OPTIN_PASS_WORDS.has(trimmed))) {
                stopKind = 'pass';
            }
            if (stopKind) {
                outUnits.push({
                    wordIdx: curW,
                    code: stopKind === 'hard' ? 0x06D8 : (stopKind === 'waqf' ? 0x06D7 : 0),
                    base: str,
                    marks: '',
                    raw: str,
                    isLetter: false,
                    isSpace: false,
                    isOrnament: true,
                    hasSukun: false,
                    hasSilentCircle: false,
                    hasShaddah: false,
                    hasTanween: false,
                    hasShortVowel: false,
                    hasHamzaMark: false,
                    hasMadd653: false,
                    hasMadd6E4: false,
                    hasIqlabMark: false,
                    hasAnyVowel: false
                });
                wordIdxRef.val++;
                return;
            }
        }
        const len = str.length;
        let i = 0;
        let sawLetterInSeg = false;
        while (i < len) {
            const c0 = str.charCodeAt(i);
            let stepEnd = i + 1;
            // Preserve UTF-16 surrogate pairs intact if ever present
            if (c0 >= 0xD800 && c0 <= 0xDBFF && stepEnd < len) {
                const c1 = str.charCodeAt(stepEnd);
                if (c1 >= 0xDC00 && c1 <= 0xDFFF) stepEnd++;
            }

            let hasSukun = false;
            let hasSilentCircle = false;
            let hasShaddah = false;
            let hasTanween = false;
            let hasShortVowel = false;
            let hasHamzaMark = false;
            let hasMadd653 = (c0 === 0x077E);
            let hasMadd6E4 = false;
            let hasIqlabMark = false;

            let j = stepEnd;
            while (j < len) {
                const mc = str.charCodeAt(j);
                if (!isCombiningCode(mc)) break;
                if (mc === 0x0652) {
                    hasSukun = true;
                } else if (mc === 0x0651) {
                    hasShaddah = true;
                } else if (mc === 0x064E || mc === 0x064F || mc === 0x0650 || mc === 0x0670 || mc === 0x0656 || mc === 0x0657) {
                    hasShortVowel = true;
                } else if (mc === 0x0654 || mc === 0x0655) {
                    hasShortVowel = true;
                    hasHamzaMark = true;
                } else if (mc === 0x064B || mc === 0x064C || mc === 0x064D) {
                    hasTanween = true;
                } else if (mc === 0xF657) {
                    // 52:21 امْرِىۢ: AlQuran Neo combined hamza-under + kasratan
                    hasTanween = true;
                    hasHamzaMark = true;
                } else if (mc === 0x0653) {
                    hasMadd653 = true;
                } else if (mc === 0x06E4) {
                    hasMadd6E4 = true;
                } else if (mc === 0x06E1 || mc === 0x06DF || mc === 0x06E0) {
                    hasSilentCircle = true;
                } else if (isIqlabPuaCode(mc)) {
                    hasIqlabMark = true;
                }
                j++;
            }

            const base = str.slice(i, stepEnd);
            const marks = j > stepEnd ? str.slice(stepEnd, j) : '';
            const raw = j > stepEnd ? str.slice(i, j) : base;
            const isLetter = stepEnd === i + 1 && (isBaseLetterCode(c0) || (c0 === 0x0640 && hasHamzaMark));
            const isSpace = !isLetter && stepEnd === i + 1 && isSpaceCode(c0);
            const isOrnament = !isLetter && !isSpace;
            const hasAnyVowel = hasShortVowel || hasTanween || hasSukun || hasShaddah ||
                hasMadd653 || hasMadd6E4 || hasSilentCircle || (c0 === 0x0622);

            if (isSpace && sawLetterInSeg) {
                wordIdxRef.val++;
                sawLetterInSeg = false;
            }
            if (isLetter) sawLetterInSeg = true;

            outUnits.push({
                wordIdx: wordIdxRef.val,
                code: c0,
                base,
                marks,
                raw,
                isLetter,
                isSpace,
                isOrnament,
                hasSukun,
                hasSilentCircle,
                hasShaddah,
                hasTanween,
                hasShortVowel,
                hasHamzaMark,
                hasMadd653,
                hasMadd6E4,
                hasIqlabMark,
                hasAnyVowel
            });
            i = j;
        }
        wordIdxRef.val++;
    }

    /**
     * Find the next spoken Arabic letter unit after index `idx`.
     * - If `skipTanweenCarrier` is true and the immediately next unit in the SAME word is a
     *   silent Tanween-Fath carrier (bare ا / ى / ی without vowels), records `carrierIdx` and skips it.
     * - Immediately halts (returns nextIdx: -1) upon mandatory Saktah (U+E03F, U+E059, U+E085),
     *   Waqf Lazim (U+E026, U+06D8, etc.), Ayah-end (U+06DD), or newline.
     * - Halts across Waqf Mutlaq / Major Stop signs (U+E009, U+E007, U+0615, etc.) when the next word's
     *   first letter does NOT carry a Shaddah (U+0651).
     */
    function findNextLetter(units, idx, skipTanweenCarrier) {
        let carrierIdx = -1;
        const curWord = units[idx].wordIdx;
        let sawWaqfStop = !!(units[idx].marks && units[idx].marks.includes('\u0615'));
        let k = idx + 1;

        if (skipTanweenCarrier && k < units.length && units[k].wordIdx === curWord) {
            const cand = units[k];
            if (cand.isLetter && (cand.base === 'ا' || cand.base === 'ى' || cand.base === 'ی') && !cand.hasAnyVowel) {
                carrierIdx = k;
                if (cand.marks && cand.marks.includes('\u0615')) sawWaqfStop = true;
                k++;
            }
        }

        while (k < units.length) {
            const uk = units[k];
            if (uk.isLetter) {
                if (sawWaqfStop && !uk.hasShaddah) {
                    return { nextIdx: -1, carrierIdx };
                }
                return { nextIdx: k, carrierIdx };
            }
            if (uk.isSpace && (uk.code === 0x0A || uk.code === 0x0D)) {
                return { nextIdx: -1, carrierIdx };
            }
            if (uk.isOrnament) {
                if (HARD_STOP_CODES.has(uk.code)) {
                    return { nextIdx: -1, carrierIdx };
                }
                if (WAQF_STOP_CODES.has(uk.code)) {
                    sawWaqfStop = true;
                }
            }
            k++;
        }
        return { nextIdx: -1, carrierIdx };
    }

    /**
     * Identify units belonging to the sacred Allah ligature (اللّٰه / لِلّٰه / بِاللّٰه / ٱللَّهِ / اللَّهِ)
     * so we never split its internal OpenType ligature in AlQuran Neo.
     */
    function buildAllahLigatureMask(units, wordLastLetter) {
        const mask = new Uint8Array(units.length);
        for (let i = 0; i < units.length; i++) {
            const u = units[i];
            if (!u.isLetter || u.base !== 'ل' || !u.hasShaddah) continue;
            const nxt = i + 1 < units.length && units[i + 1].wordIdx === u.wordIdx ? units[i + 1] : null;
            if (!nxt || !nxt.isLetter || nxt.base !== 'ه') continue;
            const prev = i - 1 >= 0 && units[i - 1].wordIdx === u.wordIdx ? units[i - 1] : null;
            const prevIsLam = !!(prev && prev.isLetter && prev.base === 'ل');
            const hasDaggerAlif = u.marks.includes('\u0670');
            // Support Uthmani / standard Arabic ٱللَّهِ / اللَّهِ / لِلَّهِ (without Dagger Alif) when ه is word-final
            // (excludes non-Allah words like 62:11 اللَّهْوِ and 77:31 اللَّهَبِ where letters follow ه).
            const isUthmaniAllah = !hasDaggerAlif && prevIsLam && wordLastLetter.get(u.wordIdx) === i + 1 &&
                (!prev.hasAnyVowel || prev.marks === '\u0650') &&
                (u.marks.includes('\u064E') || u.marks === '\u0651');
            if (hasDaggerAlif || isUthmaniAllah) {
                mask[i] = 1;
                mask[i + 1] = 1;
                if (prevIsLam) mask[i - 1] = 1;
            }
        }
        return mask;
    }

    /**
     * Core Tajweed classifier across a flat stream of word-tagged grapheme units.
     * Returns { cls, allahMask, wordLastLetter }.
     */
    function classifyUnits(units) {
        const n = units.length;
        const cls = new Array(n).fill(null);
        const wordFirstLetter = new Map();
        const wordLastLetter = new Map();
        const wordHasDiacritics = new Map();
        if (n === 0) return { cls, allahMask: new Uint8Array(0), wordLastLetter };

        // Compute per-word letter bounds and diacritic presence (guards unvowelled Murakkabat drills!)
        for (let i = 0; i < n; i++) {
            if (!units[i].isLetter) continue;
            const w = units[i].wordIdx;
            if (!wordFirstLetter.has(w)) wordFirstLetter.set(w, i);
            wordLastLetter.set(w, i);
            if (units[i].hasAnyVowel) wordHasDiacritics.set(w, true);
        }

        const allahMask = buildAllahLigatureMask(units, wordLastLetter);

        // PASS 1: Prolonged Madd (Lazim / Muttasil / Farq = madd-oblig, Munfasil / Jaiz / Silah Kubra = madd-jaiz)
        for (let i = 0; i < n; i++) {
            const u = units[i];
            if (!u.isLetter) continue;
            if (u.hasMadd653) {
                cls[i] = 'madd-oblig';
            } else if (u.code === 0x0622) {
                // U+0622 (آ): only classify as madd-oblig when followed in the same word by
                // Hamzah (Madd Muttasil), Shaddah/Sukun (Madd Lazim / Farq), or Allah/Shaddah Lam (آللّٰهُ);
                // otherwise treat as normal 2-count Madd Badal (آلِ, آمَنُوا, آیَاتِ, قُرْآن).
                let k = i + 1;
                while (k < n && units[k].wordIdx === u.wordIdx && !units[k].isLetter) k++;
                if (k < n && units[k].wordIdx === u.wordIdx) {
                    const nxt = units[k];
                    const nxtIsHamzah = HAMZA_BASE_SET.has(nxt.base) || nxt.hasHamzaMark;
                    const nxtIsLamBeforeShaddah = (nxt.base === 'ل' && !nxt.hasAnyVowel &&
                        k + 1 < n && units[k + 1].wordIdx === u.wordIdx &&
                        units[k + 1].isLetter && units[k + 1].hasShaddah);
                    if (nxtIsHamzah || nxt.hasShaddah || nxt.hasSukun || nxtIsLamBeforeShaddah) {
                        cls[i] = 'madd-oblig';
                    }
                }
            } else if (u.hasMadd6E4) {
                cls[i] = 'madd-jaiz';
            }
        }

        // PASS 2: Iqlab (Noon Sakinah or Tanween + ب, or explicit AlQuran Neo Iqlab small-meem marker)
        for (let i = 0; i < n; i++) {
            const u = units[i];
            if (!u.isLetter) continue;
            const wVow = !!wordHasDiacritics.get(u.wordIdx);
            const isNoonSakin = (u.base === 'ن' && (u.hasSukun || (wVow && !u.hasAnyVowel && !u.hasShaddah)));
            const isTanween = u.hasTanween;

            if (isNoonSakin || isTanween) {
                const { nextIdx, carrierIdx } = findNextLetter(units, i, isTanween);
                const carrierHasIqlab = carrierIdx !== -1 && units[carrierIdx].hasIqlabMark;
                const nextIsBa = nextIdx !== -1 && units[nextIdx].base === 'ب';
                if (nextIsBa || u.hasIqlabMark || carrierHasIqlab) {
                    cls[i] = 'iqlab';
                    if (carrierIdx !== -1) cls[carrierIdx] = 'iqlab';
                    // Lam-Alif protection (e.g. مَلَاٌۢ ب): keep ل + Alif atomic inside the same span
                    if (ALIF_LIG_SET.has(u.base) && i > 0 && units[i - 1].wordIdx === u.wordIdx && units[i - 1].base === 'ل' && !allahMask[i - 1]) {
                        cls[i - 1] = 'iqlab';
                    }
                }
            }
        }

        // PASS 3: Noon Sakinah & Tanween (Idgham w/ Ghunnah, Idgham w/o Ghunnah, Ikhfa Haqiqi)
        for (let i = 0; i < n; i++) {
            const u = units[i];
            if (!u.isLetter || cls[i]) continue;
            const wVow = !!wordHasDiacritics.get(u.wordIdx);
            const isNoonSakin = (u.base === 'ن' && (u.hasSukun || (wVow && !u.hasAnyVowel && !u.hasShaddah)));
            const isTanween = u.hasTanween;
            if (!isNoonSakin && !isTanween) continue;

            const { nextIdx, carrierIdx } = findNextLetter(units, i, isTanween);
            if (nextIdx === -1) continue;

            const nextU = units[nextIdx];
            const nb = nextU.base;
            const isCrossWord = nextU.wordIdx !== u.wordIdx;
            const prevIsLamAlif = ALIF_LIG_SET.has(u.base) && i > 0 && units[i - 1].wordIdx === u.wordIdx && units[i - 1].base === 'ل' && !allahMask[i - 1];

            if (IDGHAM_GHUNNAH_SET.has(nb)) {
                // Noon Qutni guard: standalone 'نِ' linking word before Hamzat-ul-Wasl is NOT Idgham with Ghunnah
                const isNoonQutni = (
                    isCrossWord &&
                    nb === 'ن' &&
                    !nextU.hasShaddah &&
                    nextU.marks === '\u0650' &&
                    wordFirstLetter.get(nextU.wordIdx) === nextIdx &&
                    wordLastLetter.get(nextU.wordIdx) === nextIdx
                );
                if (isNoonQutni) continue;
                // Izhar Mutlaq protection: intra-word نْ + [ی/و] (الدُّنْیَا, بُنْیَان, قِنْوَان, صِنْوَان) is NOT Idgham!
                if (isCrossWord || isTanween) {
                    cls[i] = 'idgham-ghunnah';
                    if (carrierIdx !== -1) cls[carrierIdx] = 'idgham-ghunnah';
                    if (prevIsLamAlif) cls[i - 1] = 'idgham-ghunnah';
                    if (!cls[nextIdx]) cls[nextIdx] = 'idgham-ghunnah';
                }
            } else if (IDGHAM_NO_GHUNNAH_SET.has(nb)) {
                if (isCrossWord || isTanween) {
                    // Preserve mandatory 2-count Ghunnah on Mushaddadah نّ/مّ (3:153 بِغَمٍّ لِّكَیْلَا, 29:53 & 42:14 مُّسَمًّی لَّ...)
                    if ((u.base === 'ن' || u.base === 'م') && u.hasShaddah) {
                        cls[i] = 'ghunnah';
                    } else if (!prevIsLamAlif) {
                        cls[i] = 'silent';
                    }
                    if (carrierIdx !== -1) cls[carrierIdx] = 'silent';
                }
            } else if (IKHFA_SET.has(nb)) {
                cls[i] = 'ikhfa';
                if (carrierIdx !== -1) cls[carrierIdx] = 'ikhfa';
                if (prevIsLamAlif) cls[i - 1] = 'ikhfa';
            }
        }

        // PASS 4: Meem Sakinah (Idgham Shafawi: مْ + م, Ikhfa Shafawi: مْ + ب)
        for (let i = 0; i < n; i++) {
            const u = units[i];
            if (!u.isLetter || cls[i]) continue;
            if (u.base !== 'م') continue;
            const wVow = !!wordHasDiacritics.get(u.wordIdx);
            const isMeemSakin = u.hasSukun || (wVow && !u.hasAnyVowel && !u.hasShaddah);
            if (!isMeemSakin) continue;

            const { nextIdx } = findNextLetter(units, i, false);
            if (nextIdx === -1) continue;
            const nb = units[nextIdx].base;
            if (nb === 'م') {
                cls[i] = 'idgham-ghunnah';
                if (!cls[nextIdx]) cls[nextIdx] = 'idgham-ghunnah';
            } else if (nb === 'ب') {
                cls[i] = 'ikhfa';
            }
        }

        // PASS 5: Ghunnah on Noon & Meem Mushaddadah (نّ / مّ)
        for (let i = 0; i < n; i++) {
            const u = units[i];
            if (!u.isLetter || cls[i]) continue;
            if ((u.base === 'ن' || u.base === 'م') && u.hasShaddah) {
                cls[i] = 'ghunnah';
            }
        }

        // PASS 6: Idgham Mutamathilayn / Mutajanisayn / Mutaqaribayn & Qalqalah (ق ط ب ج د with Sukun)
        for (let i = 0; i < n; i++) {
            const u = units[i];
            if (!u.isLetter || cls[i] || allahMask[i]) continue;

            const wVow = !!wordHasDiacritics.get(u.wordIdx);
            const isQuiescent = u.hasSukun || (wVow && !u.hasAnyVowel && !u.hasShaddah);
            if (!isQuiescent) continue;

            const isQalqalah = QALQALAH_SET.has(u.base) && u.hasSukun;
            if (!isQalqalah && NON_MUTAMATHILAYN_SET.has(u.base)) continue;

            const { nextIdx } = findNextLetter(units, i, false);
            if (nextIdx !== -1) {
                const nextU = units[nextIdx];
                const nb = nextU.base;

                // Partial assimilation (Naqis) without Qalqalah (اَحَطْتُّ, بَسَطْتَّ, فَرَّطْتُّمْ)
                if (u.base === 'ط' && nb === 'ت') {
                    continue;
                }

                if (nextU.hasShaddah) {
                    // Idgham Mutajanisayn with Ghunnah (11:42 ارْكَبْ مَّعَنَا)
                    if (u.base === 'ب' && nb === 'م') {
                        cls[i] = 'idgham-ghunnah';
                        if (!cls[nextIdx] || cls[nextIdx] === 'ghunnah') cls[nextIdx] = 'idgham-ghunnah';
                        continue;
                    }
                    // Complete assimilation:
                    //   Mutamathilayn: any quiescent consonant before identical Shaddah consonant
                    //     (اضْرِبْ بِّعَصَاكَ, رَبِحَتْ تِّجَارَتُهُمْ, وَقَدْ دَّخَلُوْا, اِذْ ذَّهَبَ, وَاذْكُرْ رَّبَّكَ, اَقُلْ لَّكُمْ, یُدْرِكْكُّمُ, etc.)
                    //   Mutajanisayn: دْ+تّ, تْ+دّ, تْ+طّ, ذْ+ظّ, ثْ+ذّ
                    //   Mutaqaribayn: لْ+رّ, قْ+كّ
                    const isCompleteAssim = (
                        u.base === nb ||
                        (u.base === 'د' && nb === 'ت') ||
                        (u.base === 'ت' && (nb === 'د' || nb === 'ط')) ||
                        (u.base === 'ذ' && nb === 'ظ') ||
                        (u.base === 'ث' && nb === 'ذ') ||
                        (u.base === 'ل' && nb === 'ر') ||
                        (u.base === 'ق' && nb === 'ك')
                    );
                    if (isCompleteAssim) {
                        cls[i] = 'silent';
                        continue;
                    }
                }
            }

            if (isQalqalah) {
                cls[i] = 'qalqalah';
            }
        }

        // PASS 7: Silent / Unpronounced Letters (Silent circle اۡ, Plural Alif وْا/وُا, Lam Shamsiyyah, Mid-phrase Hamzatul-Wasl)
        for (let i = 0; i < n; i++) {
            const u = units[i];
            if (!u.isLetter || cls[i] || allahMask[i]) continue;

            // 7a. Explicit silent-circle mark (اۡ e.g. اَفَاۡىِٕنْ, وَمَلَاۡىِٕهٖ).
            //     Note: U+0779 (ݹ) is pronounced Noon Qutni in AlQuran Neo and must NEVER be marked silent.
            if (u.hasSilentCircle) {
                // Avoid splitting Lam-Alif (لَاۡاِلَی) where HarfBuzz colors the ligature by ل
                const prevIsLam = i > 0 && units[i - 1].wordIdx === u.wordIdx && units[i - 1].base === 'ل';
                if (!prevIsLam) {
                    cls[i] = 'silent';
                }
                continue;
            }

            // 7b. Silent plural Alif al-Fariqah (اٰمَنُوْا, كَفَرُوْا, قَالُوْۤا, اَقِیْمُوا, and Iltiqa' as-Sakinayn verbs 2:16 اشْتَرَوُا, دَعَوُا)
            if (u.base === 'ا' && !u.hasAnyVowel && wordLastLetter.get(u.wordIdx) === i && wordHasDiacritics.get(u.wordIdx)) {
                if (i > 0 && units[i - 1].wordIdx === u.wordIdx && units[i - 1].base === 'و') {
                    const prevWaw = units[i - 1];
                    if (prevWaw.hasSukun || !prevWaw.hasAnyVowel || prevWaw.marks === '\u064F') {
                        cls[i] = 'silent';
                        continue;
                    }
                }
            }

            // 7c. Silent Lam Shamsiyyah (bare ل with no vowel/sukun/shaddah before a Shaddah Sun letter or double-Lam non-Allah)
            if (u.base === 'ل' && !u.hasAnyVowel) {
                const nxt = i + 1 < n && units[i + 1].wordIdx === u.wordIdx ? units[i + 1] : null;
                if (nxt && nxt.isLetter && nxt.hasShaddah && (SUN_LETTERS_SET.has(nxt.base) || nxt.base === 'ل')) {
                    cls[i] = 'silent';
                    continue;
                }
            }

            // 7d. Mid-phrase connecting Hamzatul-Wasl (bare ا or Uthmani ٱ followed by Sukun, Lam-Shamsiyyah, Allah, or Shaddah Form VIII)
            if ((u.base === 'ا' || u.code === 0x0671) && !u.hasAnyVowel) {
                const nxt = i + 1 < n && units[i + 1].wordIdx === u.wordIdx ? units[i + 1] : null;
                if (!nxt || !nxt.isLetter) continue;
                // Never touch bare Alif preceded by Lam (Lam-Alif ligature)
                const prevSameWord = i > 0 && units[i - 1].wordIdx === u.wordIdx ? units[i - 1] : null;
                if (prevSameWord && prevSameWord.base === 'ل') continue;

                const nxtIsLamShams = (nxt.base === 'ل' && !nxt.hasAnyVowel && !allahMask[i + 1] &&
                    i + 2 < n && units[i + 2].wordIdx === u.wordIdx &&
                    units[i + 2].isLetter && units[i + 2].hasShaddah &&
                    (SUN_LETTERS_SET.has(units[i + 2].base) || units[i + 2].base === 'ل'));
                const nxtIsLamAllah = (nxt.base === 'ل' && !!allahMask[i + 1]);
                const nxtIsWaslTarget = nxt.hasSukun || nxtIsLamShams || nxtIsLamAllah || nxt.hasShaddah;
                if (!nxtIsWaslTarget) continue;

                const firstIdx = wordFirstLetter.get(u.wordIdx);
                const offset = i - firstIdx;
                if (offset === 0 && u.wordIdx > 0) {
                    // Mid-verse word start: scan backward to verify we are NOT immediately after an Ayah/Waqf/punctuation stop boundary
                    let afterStopBoundary = false;
                    for (let b = i - 1; b >= 0; b--) {
                        const ub = units[b];
                        if (STOP_BOUNDARY_CODES.has(ub.code)) {
                            afterStopBoundary = true;
                            break;
                        }
                        if (ub.isLetter) {
                            if (ub.marks && ub.marks.includes('\u0615')) afterStopBoundary = true;
                            break;
                        }
                    }
                    if (!afterStopBoundary) {
                        cls[i] = 'silent';
                    }
                } else if (offset === 1 && prevSameWord) {
                    // Single-letter grammatical prefix: و / ف / ب / ك, or oath particle ت before Allah (تَاللّٰهِ)
                    const p1 = prevSameWord.base;
                    if (p1 === 'و' || p1 === 'ف' || p1 === 'ب' || p1 === 'ك' || (p1 === 'ت' && nxtIsLamAllah)) {
                        cls[i] = 'silent';
                    }
                } else if (offset === 2 && prevSameWord && i >= 2 && units[i - 2].wordIdx === u.wordIdx) {
                    // Two-letter grammatical prefix: وَبِالْ, فَبِالْ, أَبِاللّٰهِ, لَبِالْمِرْصَادِ, وَتَاللّٰهِ, وَكَالْ, فَكَالْ, اَفَاتَّخَذْتُمْ (13:16)
                    const p2 = units[i - 2].base;
                    const p1 = prevSameWord.base;
                    const validP2 = (p2 === 'و' || p2 === 'ف' || p2 === 'ا' || p2 === 'ل');
                    const validP1 = (p1 === 'ب' || p1 === 'ك' || (p1 === 'ت' && nxtIsLamAllah));
                    if ((validP2 && validP1) || (p2 === 'ا' && p1 === 'ف')) {
                        cls[i] = 'silent';
                    }
                } else if (offset === 3 && i >= 3 && units[i - 3].wordIdx === u.wordIdx) {
                    // Three-letter prefix: اَفَبِالْبَاطِلِ (16:72, 29:67)
                    if (units[i - 3].base === 'ا' && units[i - 2].base === 'ف' && units[i - 1].base === 'ب') {
                        cls[i] = 'silent';
                    }
                }
            }
        }

        // PASS 8: Mandatory GSUB Ligature Protection (AlQuran Neo L10 Lam-Alif)
        for (let i = 0; i < n - 1; i++) {
            const u = units[i];
            const nxt = units[i + 1];
            if (!u.isLetter || !nxt.isLetter || u.wordIdx !== nxt.wordIdx) continue;
            if (cls[i] === cls[i + 1]) continue;

            // Mandatory Lam-Alif ligature (ل + ا/أ/إ/آ/ٱ) must NEVER be split across <span> boundaries
            // (e.g., 11:38 مَلَاٌ -> مَ<span class="tj tj-idgham-ghunnah">لَاٌ</span>, لَاۤ, الضَّآلِّیْنَ)
            if (u.base === 'ل' && !allahMask[i] && ALIF_LIG_SET.has(nxt.base)) {
                if (cls[i] === null && cls[i + 1] === 'silent') {
                    // Never bleed silent-grey onto a pronounced Lam (e.g., لَاۡاِلَی)
                    cls[i + 1] = null;
                } else if (cls[i + 1] !== null) {
                    cls[i] = cls[i + 1];
                } else if (cls[i] === 'silent') {
                    // Never bleed silent-grey onto a pronounced Alif
                    cls[i] = null;
                } else {
                    cls[i + 1] = cls[i];
                }
            }
        }

        return { cls, allahMask, wordLastLetter };
    }

    /**
     * Detect AlQuran Neo GSUB Lookup 13 presentation-form ligatures that cross a Tajweed color boundary
     * within a word slice [startIdx, endIdx). Returns a Uint8Array marking units participating in a split
     * L13 ligature so emitWordHtml can disable `liga` ONLY on the affected colored span (preserving 100%
     * seamless cursive joining and 0 text mutation while eliminating HarfBuzz color wipeout/bleed on
     * فِیْۤ, تَرْمِیْهِمْ, عَلَیْهِمْ, اِنِّیْۤ, بِالصَّبْرِ, صَبْرًا, الْخِنْزِیْرِ, etc.).
     */
    function buildLookup13NoLigaMask(units, effCls, wordLastLetter, startIdx, endIdx) {
        let mask = null;
        const mark = (idx) => {
            if (!mask) mask = new Uint8Array(endIdx - startIdx);
            mask[idx - startIdx] = 1;
        };
        const prevConn = (idx) => (
            idx > startIdx &&
            units[idx - 1].wordIdx === units[idx].wordIdx &&
            units[idx - 1].isLetter &&
            CONNECTS_LEFT_SET.has(units[idx - 1].base)
        );

        for (let i = startIdx; i < endIdx; i++) {
            const u = units[i];
            if (!u.isLetter) continue;
            const b = u.base;
            const isLast = wordLastLetter.get(u.wordIdx) === i;

            // 1. X(init|medi) + ی/ي/ے(fina)
            if (isLast && (b === 'ی' || b === 'ي' || b === 'ے') && prevConn(i)) {
                if (effCls[i - 1] !== effCls[i]) {
                    mark(i - 1);
                    mark(i);
                }
                continue;
            }

            // 2. ب/ت/ث/ن/ی(medi) + ه/ھ(medi) + م(fina)
            if (isLast && b === 'م' && i - 2 >= startIdx &&
                units[i - 1].wordIdx === u.wordIdx && (units[i - 1].base === 'ه' || units[i - 1].base === 'ھ') &&
                units[i - 2].wordIdx === u.wordIdx && L13_HEM_PREV_SET.has(units[i - 2].base) &&
                prevConn(i - 2)) {
                if (effCls[i - 2] !== effCls[i] || effCls[i - 1] !== effCls[i]) {
                    mark(i - 2);
                    mark(i - 1);
                    mark(i);
                }
                continue;
            }

            // 3. ب/ت/ی(medi) + ر(fina)
            if (b === 'ر' && i - 1 >= startIdx &&
                units[i - 1].wordIdx === u.wordIdx && L13_RA_PREV_SET.has(units[i - 1].base) &&
                prevConn(i - 1)) {
                if (effCls[i - 1] !== effCls[i]) {
                    mark(i - 1);
                    mark(i);
                }
                continue;
            }

            // 4. ب/ت/ل/ی(medi) + ن(fina)
            if (isLast && b === 'ن' && i - 1 >= startIdx &&
                units[i - 1].wordIdx === u.wordIdx && L13_NOON_PREV_SET.has(units[i - 1].base) &&
                prevConn(i - 1)) {
                if (effCls[i - 1] !== effCls[i]) {
                    mark(i - 1);
                    mark(i);
                }
                continue;
            }

            // 5. ن(medi) + ز(fina)
            if (b === 'ز' && i - 1 >= startIdx &&
                units[i - 1].wordIdx === u.wordIdx && units[i - 1].base === 'ن' &&
                prevConn(i - 1)) {
                if (effCls[i - 1] !== effCls[i]) {
                    mark(i - 1);
                    mark(i);
                }
            }
        }
        return mask;
    }

    /**
     * Check whether a span [spanStart, spanEnd) contains a mandatory L8/L9/L10/L11/L12 `liga` ligature
     * (Lam-Alif, Allah, or Alif+Hamza mark) that must keep `liga` enabled.
     */
    function spanHasMandatoryLiga(units, allahMask, spanStart, spanEnd) {
        for (let k = spanStart; k < spanEnd; k++) {
            const u = units[k];
            if (allahMask[k]) return true;
            if (u.base === 'ا' && u.hasHamzaMark) return true;
            if (u.base === 'ل' && k + 1 < spanEnd && units[k + 1].wordIdx === u.wordIdx && ALIF_LIG_SET.has(units[k + 1].base)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Render classified units back into minimal adjacent <span class="tj tj-..."> HTML per word.
     * When `onlyRule` is set, emits spans ONLY for units matching that target rule id.
     */
    function emitWordHtml(units, cls, allahMask, wordLastLetter, startIdx, endIdx, onlyRule) {
        if (startIdx >= endIdx) return '';
        let effCls = cls;
        if (onlyRule) {
            effCls = new Array(endIdx);
            for (let i = startIdx; i < endIdx; i++) {
                effCls[i] = cls[i] === onlyRule ? onlyRule : null;
            }
        }
        const noLigaMask = buildLookup13NoLigaMask(units, effCls, wordLastLetter, startIdx, endIdx);

        let out = '';
        let i = startIdx;
        while (i < endIdx) {
            const c = effCls[i];
            let j = i + 1;
            while (j < endIdx && effCls[j] === c) j++;

            if (c) {
                let needsNoLiga = false;
                if (noLigaMask) {
                    for (let k = i; k < j; k++) {
                        if (noLigaMask[k - startIdx]) {
                            needsNoLiga = true;
                            break;
                        }
                    }
                    if (needsNoLiga && spanHasMandatoryLiga(units, allahMask, i, j)) {
                        needsNoLiga = false;
                    }
                }
                out += needsNoLiga
                    ? '<span class="tj tj-' + c + '" style="font-feature-settings:\'liga\' 0">'
                    : '<span class="tj tj-' + c + '">';
                for (let k = i; k < j; k++) out += escapeHtml(units[k].raw);
                out += '</span>';
            } else {
                for (let k = i; k < j; k++) out += escapeHtml(units[k].raw);
            }
            i = j;
        }
        return out;
    }

    /**
     * Apply Colorful Tajweed across an array of verse words (enabling full cross-word Tajweed rules!).
     * Returns an array of HTML strings of the EXACT same length as `wordsArray`.
     * Options:
     *   - enabled (boolean, default true): when false, returns plain escaped text
     *   - onlyRule (string, optional): restrict highlighted spans to a single rule id (for clean Legend cards)
     *   - plainWaqfMarks (boolean, default false): also treat ambiguous plain words ('لا', 'مع', 'قِفْ') as Waqf marks
     */
    function renderWords(wordsArray, options) {
        if (!Array.isArray(wordsArray) || wordsArray.length === 0) return [];
        const enabled = !options || options.enabled !== false;
        if (!enabled) {
            return wordsArray.map(escapeHtml);
        }

        const onlyRule = (options && options.onlyRule) ? normalizeRuleId(options.onlyRule) : '';
        const plainWaqfMarks = !!(options && options.plainWaqfMarks === true);
        const cacheKey = (onlyRule ? onlyRule : '') + (plainWaqfMarks ? '\x02' : '') + '\x00' + wordsArray.join('\x01');
        const cached = renderCache.get(cacheKey);
        if (cached !== undefined) {
            // Refresh LRU recency
            renderCache.delete(cacheKey);
            renderCache.set(cacheKey, cached);
            return cached.slice();
        }

        // Guard: if any non-Waqf word contains Urdu-specific Nastaliq letters, return plain escaped text
        let contextHasVowels = false;
        for (let i = 0; i < wordsArray.length; i++) {
            const w = wordsArray[i] || '';
            if (isUrduWord(w)) {
                const plain = wordsArray.map(escapeHtml);
                if (renderCache.size >= MAX_CACHE) {
                    renderCache.delete(renderCache.keys().next().value);
                }
                renderCache.set(cacheKey, plain);
                return plain.slice();
            }
            if (!contextHasVowels && /[\u064B-\u0657\u0670]/.test(w)) contextHasVowels = true;
        }

        const allUnits = [];
        const ranges = new Array(wordsArray.length);
        const wordIdxRef = { val: 0 };
        for (let wi = 0; wi < wordsArray.length; wi++) {
            const start = allUnits.length;
            tokenizeWord(wordsArray[wi], wordIdxRef, allUnits, contextHasVowels, plainWaqfMarks);
            ranges[wi] = [start, allUnits.length];
        }

        const { cls, allahMask, wordLastLetter } = classifyUnits(allUnits);
        const result = new Array(wordsArray.length);
        for (let wi = 0; wi < wordsArray.length; wi++) {
            result[wi] = emitWordHtml(allUnits, cls, allahMask, wordLastLetter, ranges[wi][0], ranges[wi][1], onlyRule);
        }

        if (renderCache.size >= MAX_CACHE) {
            renderCache.delete(renderCache.keys().next().value);
        }
        renderCache.set(cacheKey, result);
        return result.slice();
    }

    /**
     * Apply Colorful Tajweed to a single Arabic string (e.g. Bismillah or a full verse string),
     * preserving exact whitespace, newlines, and punctuation/ornaments.
     */
    function renderText(text, options) {
        if (!text) return '';
        const str = String(text);
        const enabled = !options || options.enabled !== false;
        if (!enabled || isUrduText(str)) {
            return escapeHtml(str);
        }

        // Preserve newlines as full stop boundaries so multi-line Arabic blocks reset recitation cleanly
        if (str.indexOf('\n') !== -1 || str.indexOf('\r') !== -1) {
            const lineParts = str.split(/(\r?\n)/);
            let out = '';
            for (let i = 0; i < lineParts.length; i++) {
                const seg = lineParts[i];
                if (!seg) continue;
                out += (seg === '\n' || seg === '\r\n' || seg === '\r') ? seg : renderText(seg, options);
            }
            return out;
        }

        const parts = str.split(/(\s+)/);
        const words = [];
        const partToWordIdx = new Array(parts.length).fill(-1);
        for (let i = 0; i < parts.length; i++) {
            if (parts[i] && !/^\s+$/.test(parts[i])) {
                partToWordIdx[i] = words.length;
                words.push(parts[i]);
            }
        }
        const renderOpts = { enabled: true };
        if (options && options.onlyRule) renderOpts.onlyRule = options.onlyRule;
        if (options && options.plainWaqfMarks === true) renderOpts.plainWaqfMarks = true;
        const coloredWords = renderWords(words, renderOpts);
        return parts.map((p, i) => (partToWordIdx[i] >= 0 ? coloredWords[partToWordIdx[i]] : escapeHtml(p))).join('');
    }

    /**
     * Render a clean isolated Tajweed Legend sample for a rule (object or id/className),
     * highlighting ONLY the target rule without unrelated rule colors.
     */
    function renderRuleSample(ruleOrId) {
        const rule = (ruleOrId && typeof ruleOrId === 'object')
            ? ruleOrId
            : RULE_BY_ID.get(normalizeRuleId(ruleOrId));
        if (!rule || !Array.isArray(rule.sampleWords)) return '';
        return rule.sampleWords
            .map(w => renderText(w, { enabled: true, onlyRule: rule.id }))
            .join(' ');
    }

    /**
     * Lookup human-readable Tajweed rule metadata by CSS class name (e.g. 'tj-ghunnah',
     * 'tj tj-madd-oblig') or bare rule id (e.g. 'ghunnah') for tap-to-identify tooltips.
     */
    function getRuleInfo(className) {
        const id = normalizeRuleId(className);
        if (!id) return null;
        const r = RULE_BY_ID.get(id);
        if (!r) return null;
        return {
            id: r.id,
            cls: r.cls,
            name: r.nameEn,
            nameEn: r.nameEn,
            nameRo: r.nameRo,
            nameUr: r.nameUr,
            nameAr: r.nameAr,
            desc: r.desc,
            descRo: r.descRo,
            descUr: r.descUr
        };
    }

    function clearCache() {
        renderCache.clear();
    }

    const TajweedEngine = {
        VERSION: '2.1.0',
        RULES,
        renderWords,
        renderText,
        renderRuleSample,
        getRuleInfo,
        isUrduText,
        clearCache
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = TajweedEngine;
    }
    if (root) {
        root.TajweedEngine = TajweedEngine;
    }
})(typeof window !== 'undefined' ? window : globalThis);
