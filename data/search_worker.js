/* ==========================================================================
 * MyQuran Search Web Worker v1.1 (Zero-Dependency Classic Web Worker)
 * - Loads ayah_search_index.js (or .json fallback) & mushaf15_indopak.js
 *   off the main thread so UI never freezes and main-thread heap stays lean.
 * - Flat columnar string index (zero per-verse Set/Array allocations).
 * - Zero-allocation hot scoring loop with precomputed query needles (<10ms).
 * - Full Arabic normalization: AlQuran Neo ligatures, dagger alif, proclitics,
 *   tatweel-hamza (17:34), +14 explicit-hamza tie-break (iman vs ayman).
 * - Normalized Roman Urdu & phonetic synonym expansion (single & multi-word),
 *   Romanized Quranic phrases, famous aliases, and fast 1-edit typo fallback.
 * - Supplemental unified search for Azkar, Asma-ul-Husna (99 Names), and
 *   Custom Litanies + exact 610-page 15-Line IndoPak page mapping (m15p).
 * ========================================================================== */
(function (workerGlobal) {
    'use strict';

    // ayah_search_index.js assigns window.AYAH_SEARCH_INDEX; polyfill window in Worker scope.
    if (typeof workerGlobal.window === 'undefined') {
        workerGlobal.window = workerGlobal;
    }

    // ======================================================================
    // STATE (Compact Columnar Arrays - Zero Per-Verse Set Explosion)
    // ======================================================================
    let rawIndex = null;       // Read-only array of 6,236 raw ayah entries
    let totalAyahs = 0;
    let isReady = false;
    let loadPromise = null;

    // Parallel flat arrays indexed 0..(totalAyahs - 1)
    let arPlain = null;        // Space-padded Imlaei/Rasm normalized Arabic
    let arHamza = null;        // Hamza-preserving Arabic (إ / أ / آ)
    let wordsStr = null;       // Space-padded proclitic-stripped Arabic stems
    let enLow = null;          // Space-padded NFD-folded lowercase English
    let enNoGloss = null;      // Space-padded gloss-stripped English (only where ˹...˺ exists, else '')
    let enStemsStr = null;     // Space-padded unique English stems per verse
    let urNorm = null;         // Space-padded normalized Urdu translation
    let m15Pages = null;       // Uint16Array(6236): exact 15-Line IndoPak page (1..610)
    let hasM15Map = false;

    // Contiguous Surah lookup (460 bytes total for O(1) (s, a) -> idx)
    let surahStart = null;     // Int16Array(115)
    let surahCount = null;     // Uint16Array(115)

    // Shared English corpus vocabulary (built once at init for O(1) lookup & <1ms typo fallback)
    let enVocabFreq = null;    // Object.create(null): word -> count
    let enVocabByLen = null;   // Array of buckets: bucket[len] = [{ w, f }, ...]

    // Supplemental collections (passed from main thread via setExtras/init)
    let extrasAzkar = [];
    let extrasAsma = [];
    let extrasLitanies = [];

    // Scalar out-params for zero-allocation hot-loop scoring
    let _lastMatchType = '';
    let _lastMatchField = '';

    // ======================================================================
    // ARABIC / URDU / LATIN NORMALIZATION
    // ======================================================================
    function normalizeDigits(str) {
        if (!str) return '';
        return String(str)
            .replace(/[\u0660-\u0669]/g, function (ch) { return String(ch.charCodeAt(0) - 0x0660); })
            .replace(/[\u06F0-\u06F9]/g, function (ch) { return String(ch.charCodeAt(0) - 0x06F0); });
    }

    // Expands all 9 AlQuran Neo Arabic Supplement ligatures (76 verses)
    function expandAlQuranNeoLigatures(str) {
        if (!str) return '';
        return String(str)
            .replace(/\u075A/g, 'وليتلطف')
            .replace(/[\u0765\u0766]/g, 'نثى')
            .replace(/\u0767/g, 'ثلثي')
            .replace(/\u0768/g, 'للائي')
            .replace(/\u0769/g, 'فى')
            .replace(/\u076A/g, 'كى')
            .replace(/[\u0779\u077E]/g, 'ا')
            .replace(/[\u200C\u200D]/g, '');
    }

    // Normalizes Uthmani/IndoPak tatweel-hamza sequences (\u0640\u0654 and \u0640\u0655)
    // BEFORE diacritic stripping so words like مَسْـُٔوْلًا (17:34), یَسْـَٔلُوْنَكَ,
    // شَیْـًٔا, اَفْـِٕدَةُ, مُتَّكِـُٔوْنَ, یَـُٔوْدُهٗ match standard MSA & Egyptian queries.
    function normalizeTatweelHamza(str) {
        if (!str || str.indexOf('\u0640') === -1) return str;
        return str
            .replace(/\u0640\u0655/g, 'ئ')
            .replace(/\u0640\u0654(?=\u0670)/g, '')
            .replace(/\u0640\u0654(?=[\u064F\u0652]\u0648|\u064F)/g, 'ؤ')
            .replace(/\u0640\u0654(?=\u0650)/g, 'ئ')
            .replace(/([\u064A\u06CC][\u0652\u0653]?)\u0640\u0654(?=\u064B|\u064E[ةت\u0627])/g, '$1ئ')
            .replace(/\u0640\u0654/g, 'أ');
    }

    // Preserves Urdu-specific letters (ٹ پ چ ڈ ڑ ژ گ ں ے ھ) while normalizing Arabic/Urdu variants.
    function normArExact(s) {
        if (!s) return '';
        let t = normalizeTatweelHamza(expandAlQuranNeoLigatures(s));
        if (t.indexOf('ئ') !== -1) t = t.replace(/ئ[\u064B-\u065F]*و/g, 'وو');
        return t
            .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uE000-\uF8FF\u06DD\u06DE\u06E9]/g, '')
            .replace(/[ٱأإآ]/g, 'ا')
            .replace(/[ىيیئ]/g, 'ي')
            .replace(/[ک]/g, 'ك')
            .replace(/[ةہۃ]/g, 'ه')
            .replace(/[ؤ]/g, 'و')
            .replace(/ء/g, '')
            .replace(/[^\u0621-\u064A\u0679\u067E\u0686\u0688\u0691\u0698\u06AF\u06BA\u06BE\u06D20-9a-zA-Z\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    // Hamza-preserving Arabic form for strong +14 tie-break (maps IndoPak اِ->إ, اَ/اُ->أ, اٰ->آ)
    function normArHamza(s) {
        if (!s) return '';
        return normalizeTatweelHamza(expandAlQuranNeoLigatures(s))
            .replace(/ا\u0650/g, 'إ')
            .replace(/ا[\u064E\u064F]/g, 'أ')
            .replace(/ا\u0670/g, 'آ')
            .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uE000-\uF8FF\u06DD\u06DE\u06E9]/g, '')
            .replace(/ٱ/g, 'ا')
            .replace(/[ىيی]/g, 'ي')
            .replace(/[ک]/g, 'ك')
            .replace(/[ةہۃ]/g, 'ه')
            .replace(/[^\u0621-\u064A\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    // Lossless Uthmani/IndoPak -> Modern Standard Arabic (Imlaei) normalizer.
    // isIndexText=true prevents bare صَلُّوْهُ (69:31, no dagger alif) from colliding with صَلٰوة (prayer).
    function normArRasm(s, isIndexText) {
        if (!s) return '';
        let t = normalizeTatweelHamza(expandAlQuranNeoLigatures(s));
        // Unify medial hamza before waw: Egyptian ئو (مسئول) & Gulf ؤو (مسؤول) -> وو
        if (t.indexOf('ئ') !== -1) t = t.replace(/ئ[\u064B-\u065F]*و/g, 'وو');
        t = t
            .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640\uE000-\uF8FF\u06DD\u06DE\u06E9]/g, '')
            .replace(/[ٱأإآ]/g, 'ا')
            .replace(/[ىيیئ]/g, 'ي')
            .replace(/[ک]/g, 'ك')
            .replace(/[ةہۃ]/g, 'ه')
            .replace(/[ؤ]/g, 'و')
            .replace(/ء/g, '')
            .replace(/[^\u0621-\u064A\u0670\u0679\u067E\u0686\u0688\u0691\u0698\u06AF\u06BA\u06BE\u06D20-9a-zA-Z\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
        if (!t) return '';

        const words = t.split(' ');
        const out = [];
        for (let i = 0; i < words.length; i++) {
            let w = words[i];
            if (!w) continue;
            if (w.indexOf('\u0670') !== -1) {
                if (w === 'ي\u0670س') { w = 'يس'; }
                else if (w === 'ي\u0670بس\u0670ت') { w = 'يابسات'; }
                else if (w === 'كه\u0670ي\u0670عص') { w = 'كهيعص'; }
                else if (w === 'ط\u0670ه\u0670' || w === 'ط\u0670ه') { w = 'طه'; }
                else if (w === 'ح\u0670م') { w = 'حم'; }
                else {
                    if (/^ي\u0670[\u0621-\u064A]/.test(w)) {
                        out.push('يا');
                        w = w.slice(2);
                    }
                    w = w.replace(/ل\u0670ه/g, 'له');
                    w = w.replace(/\u0670وه$/g, 'اه');
                    w = w.replace(/الرب\u0670وا$/g, 'الربا');
                    w = w.replace(/صل\u0670وت/g, 'صلات');
                    w = w.replace(/\u0670ي$/g, 'ي');
                    w = w.replace(/ا\u0670/g, 'ا');
                    const noDag = w.replace(/\u0670/g, '');
                    if (/^(?:و|ف|ب|ل|ك)?(?:ذلك|ذلكم|ذلكما|ذلكن|هذا|هذه|هذان|هذين|هولا|لكن|لكنه|لكنهم|لكنا|لكني|اله|الها|الهكم|الههم|الهه|الرحمن|اوليك|اوليكم)$/.test(noDag)) {
                        w = noDag;
                    } else {
                        w = w.replace(/\u0670/g, 'ا');
                    }
                }
            }
            if (w === 'يايها' || w === 'ياايها') { out.push('يا', 'ايها'); continue; }
            if (w === 'يايه' || w === 'ياايه') { out.push('يا', 'ايه'); continue; }
            if (w === 'يارب') { out.push('يا', 'رب'); continue; }
            if (w === 'ياالله') { out.push('يا', 'الله'); continue; }
            if (w === 'يبني' || w === 'يابني') { out.push('يا', 'بني'); continue; }
            if (!isIndexText) {
                w = w
                    .replace(/^(و|ف|ب|ل|ك)?(ال)?(صل|زك|حي|مشك|غد|نج)وه$/, '$1$2$3اه')
                    .replace(/^(و|ف|ب|ل|ك)?(ال)?سموات$/, '$1$2سماوات')
                    .replace(/^(و|ف|ب|ل|ك)?(ال)?رحمان$/, '$1$2رحمن')
                    .replace(/^(و|ف|ب|ل|ك)?لاكن$/, '$1لكن')
                    .replace(/^(و|ف|ب|ل|ك)?هاذا$/, '$1هذا')
                    .replace(/^(و|ف|ب|ل|ك)?هاذه$/, '$1هذه')
                    .replace(/^(و|ف|ب|ل|ك)?ذالك$/, '$1ذلك')
                    .replace(/^(و|ف|ب|ل|ك)?اولائك$/, '$1اوليك')
                    .replace(/^(و|ف|ب|ل|ك)?الاه$/, '$1اله');
            }
            if (w) out.push(w);
        }
        return out.join(' ');
    }

    function stripArPrefix(w) {
        if (!w || w.length < 4) return w || '';
        // Guard real root words starting with وال/بال (e.g. والدين = parents must never strip to دين = religion)
        if (w.startsWith('والد')) return w;
        const p3 = w.replace(/^(?:وال|فال|بال|كال|لل)/, '');
        if (p3 !== w && p3.length >= 3) return p3;
        const p2 = w.replace(/^ال/, '');
        if (p2 !== w && p2.length >= 3) return p2;
        const p1 = w.replace(/^[وفبكل]/, '');
        if (p1 !== w && p1.length >= 3) return p1;
        return w;
    }

    // Damerau-Levenshtein <= 1 (1 substitution, 1 insertion, 1 deletion, or 1 adjacent transposition)
    function editDistLeq1(a, b) {
        if (a === b) return true;
        const la = a.length;
        const lb = b.length;
        const diff = la - lb;
        if (diff > 1 || diff < -1 || (la < 3 && lb < 3)) return false;
        let i = 0;
        let j = 0;
        let edits = 0;
        while (i < la && j < lb) {
            if (a.charCodeAt(i) === b.charCodeAt(j)) {
                i++;
                j++;
            } else {
                if (++edits > 1) return false;
                if (diff === 0 && i + 1 < la && a.charCodeAt(i) === b.charCodeAt(j + 1) && a.charCodeAt(i + 1) === b.charCodeAt(j)) {
                    i += 2;
                    j += 2;
                } else if (diff > 0) {
                    i++;
                } else if (diff < 0) {
                    j++;
                } else {
                    i++;
                    j++;
                }
            }
        }
        return true;
    }

    function arWordsMatch(vt, qt, svPre, sqPre) {
        if (!vt || !qt) return 0;
        if (vt === qt) return 2;
        if (qt.length < 2 || vt.length < 2) return 0;
        const sv = svPre !== undefined ? svPre : stripArPrefix(vt);
        const sq = sqPre !== undefined ? sqPre : stripArPrefix(qt);
        if (sv === sq && sv.length >= 2) return 1.8;
        if (vt === qt + 'ا' || sv === sq + 'ا') return 1.75;
        if (qt.length >= 4 && vt.length >= 4) {
            if (vt.startsWith(qt) && (vt.length - qt.length) <= 3) return 1.4;
            if (sv.startsWith(sq) && sq.length >= 4 && (sv.length - sq.length) <= 3) return 1.3;
            if (Math.abs(qt.length - vt.length) <= 1 && editDistLeq1(qt, vt)) return 1.25;
            if (sq.length >= 4 && sv.length >= 4 && Math.abs(sq.length - sv.length) <= 1 && editDistLeq1(sq, sv)) return 1.25;
        }
        return 0;
    }

    function normUrduSearch(s) {
        if (!s) return '';
        const padded = ' ' + normArExact(s) + ' ';
        return padded
            .replace(/ (?:زكات|زكوه|زكاه)(?= )/g, ' زكوه')
            .replace(/ (?:صلات|صلوه|صلاه)(?= )/g, ' صلوه')
            .replace(/ (?:حيات|حيوه|حياه)(?= )/g, ' حيوه')
            .replace(/ (?:توبت|توبه)(?= )/g, ' توبه')
            .replace(/ امره(?= )/g, ' عمره')
            .trim();
    }

    // Folds Latin diacritics (e.g. Ramaḍân -> ramadan, Iblîs -> iblis, sûrah -> surah)
    function normEnClean(str) {
        if (!str) return '';
        let s = String(str);
        if (/[^\x00-\x7F]/.test(s)) {
            s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        }
        return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    }

    function normLatinOffline(str) {
        let s = normalizeDigits(String(str || ''));
        if (/[^\x00-\x7F]/.test(s)) {
            s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        }
        return s
            .toLowerCase()
            .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\uE000-\uF8FF]/g, '')
            .replace(/['’`\-_.,:;()!?/•]+/g, ' ')
            .replace(/\b(surah|sura|surat|sorah|soorah|chapter)\b/g, ' ')
            .replace(/\bduwa\b/g, 'dua')
            .replace(/\bzikar\b|\bdhikr\b/g, 'zikr')
            .replace(/\bqabr\b|\bkabr\b|\bkabar\b/g, 'qabar')
            .replace(/\bsalatu\b|\bsalatul\b/g, 'salat ul')
            .replace(/\bhajaat\b/g, 'hajat')
            .replace(/\btasbeeh\b/g, 'tasbih')
            .replace(/\bwalidain\b|\bwaldain\b/g, 'walidain')
            .replace(/\bkhwajgan\b/g, 'khwajagan')
            .replace(/\bshajra\b/g, 'shajrah')
            .replace(/dh/g, 'z')
            .replace(/th/g, 's')
            .replace(/aw/g, 'au')
            .replace(/aa+/g, 'a')
            .replace(/ee+/g, 'i')
            .replace(/oo+/g, 'u')
            .replace(/ah\b/g, 'a')
            .replace(/([a-z])\1+/g, '$1')
            .replace(/\s+/g, ' ')
            .trim();
    }

    // Phonetic key for Roman Urdu / Islamic transliteration lookup
    function normRomanKey(w) {
        return String(w || '')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '')
            .replace(/aa+/g, 'a')
            .replace(/ee+/g, 'i')
            .replace(/oo+/g, 'u')
            .replace(/uu+/g, 'u')
            .replace(/ii+/g, 'i')
            .replace(/gh/g, 'g')
            .replace(/kh/g, 'k')
            .replace(/dh/g, 'z')
            .replace(/th/g, 's')
            .replace(/ph/g, 'f')
            .replace(/q/g, 'k')
            .replace(/v/g, 'w')
            .replace(/c/g, 'k')
            .replace(/ah$/g, 'a')
            .replace(/at$/g, 'a')
            .replace(/([a-z])\1+/g, '$1');
    }

    // ======================================================================
    // ENGLISH STEMMING & STOP WORDS
    // ======================================================================
    const EN_STOP_WORDS = Object.freeze({
        a: 1, an: 1, the: 1, of: 1, in: 1, on: 1, to: 1, for: 1, with: 1, by: 1, at: 1, from: 1,
        and: 1, or: 1, is: 1, are: 1, was: 1, were: 1, be: 1, been: 1, being: 1, that: 1, this: 1,
        these: 1, those: 1, it: 1, its: 1, as: 1, into: 1, unto: 1, upon: 1, about: 1, do: 1, does: 1,
        did: 1, not: 1, no: 1, nor: 1, so: 1, if: 1, then: 1, than: 1, but: 1, who: 1, whom: 1,
        which: 1, what: 1, when: 1, where: 1, why: 1, how: 1, he: 1, she: 1, they: 1, them: 1,
        their: 1, his: 1, her: 1, him: 1, we: 1, us: 1, our: 1, you: 1, your: 1, i: 1, me: 1, my: 1,
        have: 1, has: 1, had: 1, will: 1, shall: 1, would: 1, should: 1, may: 1, might: 1, can: 1,
        could: 1, there: 1
    });

    const ROMAN_URDU_CONNECTORS = Object.freeze({
        aur: 1, ki: 1, ka: 1, ke: 1, ko: 1, se: 1, me: 1, mein: 1, main: 1, par: 1, pe: 1,
        liye: 1, liay: 1, baare: 1, bare: 1, bary: 1, wala: 1, wali: 1, wale: 1,
        ayat: 1, aayat: 1, ayah: 1, verse: 1, verses: 1, quran: 1, quranic: 1
    });

    const EN_STEM_MAP = Object.freeze({
        mercy: 'merci', merciful: 'merci', mercies: 'merci', compassionate: 'merci',
        forgive: 'forgiv', forgiving: 'forgiv', forgiven: 'forgiv', forgiveness: 'forgiv', forgiver: 'forgiv', pardons: 'forgiv', pardon: 'forgiv',
        patience: 'patien', patient: 'patien', patiently: 'patien', persevere: 'patien', perseverance: 'patien', steadfast: 'patien',
        believe: 'believ', believers: 'believ', believer: 'believ', believing: 'believ', belief: 'believ', faithful: 'believ',
        disbelieve: 'disbeliev', disbelievers: 'disbeliev', disbeliever: 'disbeliev', disbelief: 'disbeliev',
        pray: 'pray', prayer: 'pray', prayers: 'pray', praying: 'pray',
        sin: 'sin', sins: 'sin', sinner: 'sin', sinners: 'sin', sinful: 'sin',
        despair: 'despair', hopeless: 'despair',
        guide: 'guid', guidance: 'guid', guided: 'guid', guides: 'guid', guiding: 'guid',
        create: 'creat', creator: 'creat', creation: 'creat', created: 'creat', creates: 'creat',
        worship: 'worship', worshipped: 'worship', worshipper: 'worship', worshippers: 'worship', worshipping: 'worship',
        paradise: 'paradis', gardens: 'paradis', garden: 'paradis',
        charity: 'charit', charitable: 'charit', alms: 'charit',
        repent: 'repent', repentance: 'repent', repentant: 'repent',
        grateful: 'gratef', gratitude: 'gratef', thankful: 'gratef', thanks: 'gratef',
        righteous: 'righte', righteousness: 'righte',
        protect: 'protect', protection: 'protect', protector: 'protect',
        remember: 'rememb', remembrance: 'rememb',
        know: 'know', knowledge: 'know', knowing: 'know', knows: 'know',
        light: 'light', lights: 'light',
        hell: 'hell', hellfire: 'hell',
        god: 'allah', allah: 'allah',
        satan: 'satan', devil: 'satan',
        messenger: 'messeng', messengers: 'messeng',
        prophet: 'prophet', prophets: 'prophet',
        orphan: 'orphan', orphans: 'orphan',
        parent: 'parent', parents: 'parent',
        angel: 'angel', angels: 'angel',
        heaven: 'heaven', heavens: 'heaven',
        heart: 'heart', hearts: 'heart',
        heal: 'heal', healing: 'heal', healed: 'heal', cure: 'heal',
        bless: 'bless', blessed: 'bless', blessing: 'bless', blessings: 'bless',
        provide: 'provid', provision: 'provid', provisions: 'provid', sustenance: 'provid',
        trust: 'trust', rely: 'trust', relies: 'trust', reliance: 'trust',
        fast: 'fast', fasting: 'fast', fasts: 'fast',
        interest: 'usuri', usury: 'usuri'
    });

    // Only phrase-level multi-word English equivalents not already unified by EN_STEM_MAP
    const EN_PHRASE_ALTS = Object.freeze({
        despair: [' lose hope ']
    });

    function stemEnWord(w) {
        if (!w || w.length < 3) return w || '';
        if (EN_STEM_MAP[w]) return EN_STEM_MAP[w];
        let s = w;
        if (s.length > 5 && s.endsWith('ies')) s = s.slice(0, -3) + 'y';
        else if (s.length > 5 && s.endsWith('ing')) s = s.slice(0, -3);
        else if (s.length > 5 && s.endsWith('ness')) s = s.slice(0, -4);
        else if (s.length > 5 && s.endsWith('ment')) s = s.slice(0, -4);
        else if (s.length > 4 && s.endsWith('es') && /(?:ch|sh|x|z|s|o)es$/.test(s)) s = s.slice(0, -2);
        else if (s.length > 4 && s.endsWith('ed')) s = s.slice(0, -2);
        else if (s.length > 3 && s.endsWith('s') && !s.endsWith('ss') && !s.endsWith('us') && !s.endsWith('is')) s = s.slice(0, -1);
        return EN_STEM_MAP[s] || s;
    }

    // ======================================================================
    // FAMOUS AYAH ALIASES, ROMANIZED QURAN PHRASES & ROMAN URDU SYNONYMS
    // ======================================================================
    const FAMOUS_AYAH_ALIASES = [
        { keys: ['ayatul kursi', 'ayat ul kursi', 'ayat al kursi', 'aytul kursi', 'kursi', 'throne verse', 'آیت الکرسی', 'آیة الکرسی'], vks: ['2:255'] },
        { keys: ['amanar rasool', 'aamanar rasul', 'amanar rasul', 'last two ayat of baqarah', 'last 2 ayat of baqarah'], vks: ['2:285', '2:286'] },
        { keys: ['la yukallifullahu', 'la yukallifullah'], vks: ['2:286'] },
        { keys: ['rabbana atina', 'rabbana aatina'], vks: ['2:201'] },
        { keys: ['inna lillahi', 'inna lillah', 'inna lillahi wa inna ilayhi'], vks: ['2:156'] },
        { keys: ['i am near', 'wa iz saalaka', 'fainni qareeb', 'fa inni qarib'], vks: ['2:186'] },
        { keys: ['rabbana la tuzigh'], vks: ['3:8'] },
        { keys: ['hasbunallah', 'hasbunallahu', 'hasbunallahu wa nimal wakeel'], vks: ['3:173'] },
        { keys: ['rabbana zalamna', 'rabbana dhalamna'], vks: ['7:23'] },
        { keys: ['laqad jaakum', 'laqad jaa akum'], vks: ['9:128', '9:129'] },
        { keys: ['hasbiyallah', 'hasbiyallahu', 'hasbiyallahu la ilaha'], vks: ['9:129'] },
        { keys: ['rabbirhamhuma', 'rabbi irhamhuma'], vks: ['17:24'] },
        { keys: ['rabbi ishrah', 'rabbi ishrah li sadri', 'rabbishrahli', 'ishrah li sadri'], vks: ['20:25', '20:26', '20:27', '20:28'] },
        { keys: ['rabbi zidni', 'rabbi zidni ilma', 'rabbi zidni ilman'], vks: ['20:114'] },
        { keys: ['la ilaha illa anta', 'ayat e karimah', 'ayate karima', 'ayat karima', 'dua yunus', 'dua e yunus', 'آیت کریمہ'], vks: ['21:87'] },
        { keys: ['allahu noor', 'allahu nur', 'ayat al noor', 'ayat e noor', 'light verse'], vks: ['24:35'] },
        { keys: ['rabbana hablana', 'rabbana hab lana'], vks: ['25:74'] },
        { keys: ['salamun qawlan', 'salamun qaulam', 'salamun qawlam'], vks: ['36:58'] },
        { keys: ['kun fayakun', 'kun faya kun'], vks: ['36:82', '2:117'] },
        { keys: ['rabbi habli', 'rabbi hab li'], vks: ['37:100', '3:38'] },
        { keys: ['uduni astajib', 'call upon me'], vks: ['40:60'] },
        { keys: ['fabi ayyi', 'fabiayyi', 'fabi ayyi alai'], vks: ['55:13'] },
        { keys: ['law anzalna', 'huwallahullazi', 'last 3 ayat of hashr'], vks: ['59:21', '59:22', '59:23', '59:24'] },
        { keys: ['wa man yattaqillah', 'waman yattaqillah'], vks: ['65:2', '65:3'] },
        { keys: ['tabarakallazi', 'tabarakalladhi'], vks: ['67:1', '25:1'] },
        { keys: ['alam nashrah'], vks: ['94:1'] },
        { keys: ['inna ma al usri', 'inna maal usri', 'ma al usri yusra', 'fainna maal usri', 'with hardship comes ease'], vks: ['94:5', '94:6'] },
        { keys: ['iqra', 'iqra bismi'], vks: ['96:1'] },
        { keys: ['inna anzalnahu', 'laylatul qadr', 'lailatul qadr', 'shab e qadr'], vks: ['97:1', '97:3'] },
        { keys: ['inna ataina', 'inna aataina'], vks: ['108:1'] },
        { keys: ['qul huwallah', 'qul huwallahu', 'qul huwallahu ahad', 'qulhu'], vks: ['112:1'] },
        { keys: ['qul auzu', 'qul audhu'], vks: ['113:1', '114:1'] },
        { keys: ['bismillah', 'bismillahir rahmanir rahim'], vks: ['1:1', '27:30'] },
        { keys: ['alhamdulillah', 'alhamdu lillah', 'alhamdu', 'alhamdulillahi', 'alhamdulillahi rabbil alamin', 'alhamdulillahi rabbil alameen'], vks: ['1:2'] },
        { keys: ['iyyaka nabudu', 'iyyaka na budu', 'iyaka nabudu', 'iyyaka nabudu wa iyyaka nastain'], vks: ['1:5'] },
        { keys: ['wal asr', 'walasr', 'wal asri'], vks: ['103:1', '103:2', '103:3'] },
        { keys: ['subhanallah', 'subhan allah'], vks: ['17:1', '21:87', '37:180'] },
        { keys: ['astaghfirullah', 'astagfirullah'], vks: ['4:106', '71:10', '3:135'] },
        { keys: ['ayat e shifa', 'shifa verses', 'shifa', 'shifaa', 'شفاء', 'شفا'], vks: ['17:82', '10:57', '16:69', '26:80', '9:14', '41:44'], topicBoostOnly: true },
        { keys: ['riba', 'interest', 'usury'], vks: ['2:275', '2:276', '2:278', '3:130'], topicBoostOnly: true },
        { keys: ['light', 'noor', 'nur'], vks: ['24:35'], topicBoostOnly: true },
        { keys: ['umrah', 'umra'], vks: ['2:196', '2:158'], topicBoostOnly: true },
        { keys: ['dua', 'duaa'], vks: ['2:186', '40:60', '2:201'], topicBoostOnly: true }
    ];

    const ROMANIZED_QURAN_PHRASES = [
        { keys: ['ya ayyuhallazina amanu', 'ya ayyuhal lazina amanu', 'ya ayyuhalladhina amanu', 'ya ayyuhal ladhina amanu', 'ya ayyuha alladhina amanu', 'ya ayyuhallazeena amanu', 'ya ayyuhal lazeena amanu', 'ya ayyuhallazina amanoo', 'ya ayuhallazina amanu'], ar: 'يا ايها الذين امنوا', en: 'o believers' },
        { keys: ['ya ayyuhan nas', 'ya ayyuhannas', 'ya ayyuha an nas', 'ya ayyuhannaas'], ar: 'يا ايها الناس', en: 'o humanity' },
        { keys: ['iyyaka nabudu', 'iyyaka na budu', 'iyaka nabudu'], ar: 'اياك نعبد' },
        { keys: ['ihdinas siratal mustaqim', 'ihdinas sirat', 'siratal mustaqim'], ar: 'الصراط المستقيم' },
        { keys: ['inshallah', 'in sha allah', 'insha allah'], ar: 'ان شاء الله' },
        { keys: ['mashallah', 'ma sha allah', 'masha allah'], ar: 'ما شاء الله' },
        { keys: ['jazaakallah', 'jazakallah'], en: 'reward' },
        { keys: ['rabbil alamin', 'rabbil alameen'], ar: 'رب العالمين' },
        { keys: ['maliki yawmid din', 'maliki yaumid deen'], ar: 'ملك يوم الدين' },
        { keys: ['innallaha maas sabirin', 'innallaha ma as sabirin', 'innallaha maas sabireen'], ar: 'ان الله مع الصابرين' },
        { keys: ['innallaha ala kulli shayin qadir', 'ala kulli shayin qadir'], ar: 'علي كل شي قدير' },
        { keys: ['wallahu ala kulli shayin qadir'], ar: 'والله علي كل شي قدير' },
        { keys: ['la ilaha illallah', 'la ilaha illa allah'], ar: 'لا اله الا الله' },
        { keys: ['la ilaha illa huwa'], ar: 'لا اله الا هو' },
        { keys: ['wa la tahzan', 'la tahzan'], ar: 'لا تحزن' },
        { keys: ['la taqnatu', 'la taqnatu min rahmatillah'], ar: 'لا تقنطوا من رحمه الله' }
    ];

    // Concise, non-redundant Roman Urdu & Islamic Synonym Map
    // (English stemmer already covers inflections, e.g. patience->patient/persevere, forgive->forgiveness/pardon!)
    const RAW_SYNONYM_MAP = {
        sabr: ['patience', 'صبر'],
        sabar: ['patience', 'صبر'],
        sabir: ['patience', 'صابر'],
        rizq: ['provision', 'رزق'],
        rizk: ['provision', 'رزق'],
        rozi: ['provision', 'رزق'],
        shukr: ['grateful', 'شکر'],
        shukar: ['grateful', 'شکر'],
        shukriya: ['grateful', 'شکر'],
        tawakkul: ['trust', 'توكل', 'بھروسہ'],
        tawakkal: ['trust', 'توكل', 'بھروسہ'],
        tawakul: ['trust', 'توكل', 'بھروسہ'],
        tawakal: ['trust', 'توكل', 'بھروسہ'],
        istighfar: ['forgiveness', 'repent', 'استغفار', 'مغفرت'],
        istagfar: ['forgiveness', 'repent', 'استغفار', 'مغفرت'],
        astaghfar: ['forgiveness', 'repent', 'استغفار', 'مغفرت'],
        ramadan: ['ramadan', 'fasting', 'رمضان'],
        ramazan: ['ramadan', 'fasting', 'رمضان'],
        ramzan: ['ramadan', 'fasting', 'رمضان'],
        roza: ['fasting', 'روزہ'],
        namaz: ['prayer', 'نماز', 'صلاه'],
        namaaz: ['prayer', 'نماز', 'صلاه'],
        salah: ['prayer', 'نماز', 'صلاه'],
        salat: ['prayer', 'نماز', 'صلاه'],
        zakat: ['alms', 'زكوه'],
        zakaat: ['alms', 'زكوه'],
        zakah: ['alms', 'زكوه'],
        sadaqah: ['charity', 'صدقہ'],
        sadaqa: ['charity', 'صدقہ'],
        sadqa: ['charity', 'صدقہ'],
        maghfirat: ['forgiveness', 'مغفرت'],
        maghfirah: ['forgiveness', 'مغفرت'],
        maafi: ['forgiveness', 'مغفرت'],
        rahmat: ['mercy', 'رحمت'],
        rehmat: ['mercy', 'رحمت'],
        rahmah: ['mercy', 'رحمت'],
        jannat: ['paradise', 'جنت'],
        jannah: ['paradise', 'جنت'],
        jahannam: ['hell', 'جہنم'],
        dozakh: ['hell', 'دوزخ'],
        walidain: ['parents', 'والدین'],
        waldain: ['parents', 'والدین'],
        ammi: ['mother', 'ماں'],
        abbu: ['father', 'باپ'],
        maabaap: ['parents', 'ماں باپ'],
        pareshani: ['distress', 'hardship', 'grief', 'anxiety', 'پریشانی'],
        preshani: ['distress', 'hardship', 'grief', 'anxiety', 'پریشانی'],
        gham: ['grief', 'distress', 'غم'],
        musibat: ['calamity', 'affliction', 'hardship', 'مصیبت'],
        mushkil: ['hardship', 'difficulty'],
        depression: ['grief', 'distress', 'hardship'],
        stress: ['distress', 'hardship', 'grief', 'anxiety'],
        shifa: ['healing', 'cure', 'شفا', 'شفاء'],
        shifaa: ['healing', 'cure', 'شفا', 'شفاء'],
        bimari: ['healing', 'sick', 'شفا', 'شفاء'],
        sehat: ['healing', 'شفا', 'شفاء'],
        barkat: ['blessing', 'برکت'],
        barakah: ['blessing', 'برکت'],
        barakat: ['blessing', 'برکت'],
        qarz: ['debt', 'قرض'],
        karz: ['debt', 'قرض'],
        loan: ['debt', 'قرض'],
        shadi: ['marriage', 'spouse', 'نکاح'],
        nikah: ['marriage', 'spouse', 'نکاح'],
        talaq: ['divorce', 'طلاق'],
        ghussa: ['anger', 'rage', 'غصہ'],
        gussa: ['anger', 'rage', 'غصہ'],
        tawbah: ['repentance', 'توبہ'],
        tauba: ['repentance', 'توبہ'],
        taubah: ['repentance', 'توبہ'],
        toba: ['repentance', 'توبہ'],
        gunah: ['sin', 'گناہ'],
        gunaah: ['sin', 'گناہ'],
        taqwa: ['mindful', 'righteous', 'تقوی'],
        iman: ['faith', 'believe', 'ایمان'],
        eeman: ['faith', 'believe', 'ایمان'],
        shirk: ['associate', 'partners', 'شرک'],
        riba: ['interest', 'usury', 'الربا'],
        sood: ['interest', 'usury', 'سود'],
        halal: ['lawful', 'حلال'],
        haram: ['forbidden', 'unlawful', 'حرام'],
        wudu: ['ablution', 'wash your faces', 'purify', 'وضو'],
        wuzu: ['ablution', 'wash your faces', 'purify', 'وضو'],
        ghusl: ['bath', 'purify', 'purification', 'غسل'],
        ghusal: ['bath', 'purify', 'purification', 'غسل'],
        tayammum: ['clean earth', 'sand', 'dust', 'تیمم'],
        tayamum: ['clean earth', 'sand', 'dust', 'تیمم'],
        haiz: ['menstruation', 'menses', 'حیض'],
        haidh: ['menstruation', 'menses', 'حیض'],
        hayd: ['menstruation', 'menses', 'حیض'],
        zibah: ['slaughter', 'sacrifice', 'ذبح'],
        zabiha: ['slaughter', 'sacrifice', 'ذبیحہ'],
        dhabiha: ['slaughter', 'sacrifice', 'ذبیحہ'],
        darood: ['blessings', 'salawat', 'prophet', 'درود'],
        durood: ['blessings', 'salawat', 'prophet', 'درود'],
        salawat: ['blessings', 'prophet', 'صلوات'],
        dua: ['supplication', 'call upon', 'دعا'],
        duaa: ['supplication', 'call upon', 'دعا'],
        qiyamah: ['judgment', 'resurrection', 'قیامت'],
        qiyamat: ['judgment', 'resurrection', 'قیامت'],
        akhirah: ['hereafter', 'آخرت'],
        akhirat: ['hereafter', 'آخرت'],
        dunya: ['worldly life', 'دنیا'],
        qabristan: ['grave', 'قبر'],
        kabristan: ['grave', 'قبر'],
        qabar: ['grave', 'قبر'],
        qabr: ['grave', 'قبر'],
        graveyard: ['grave'],
        cemetery: ['grave'],
        mayyat: ['death', 'dead', 'موت'],
        mayyit: ['death', 'dead', 'موت'],
        maut: ['death', 'موت'],
        janaza: ['funeral', 'death', 'deceased', 'جنازہ'],
        janazah: ['funeral', 'death', 'deceased', 'جنازہ'],
        musafir: ['travel', 'journey', 'traveler', 'مسافر', 'سفر'],
        musaafir: ['travel', 'journey', 'traveler', 'مسافر', 'سفر'],
        aulad: ['children', 'offspring', 'اولاد'],
        yateem: ['orphan', 'یتیم'],
        imtihan: ['test', 'trial', 'آزمائش'],
        azmaish: ['test', 'trial', 'آزمائش'],
        jadu: ['magic', 'sorcery', 'جادو'],
        jaadu: ['magic', 'sorcery', 'جادو'],
        sihr: ['magic', 'sorcery', 'سحر'],
        nazar: ['envy', 'حسد'],
        hasad: ['envy', 'حسد'],
        ghibah: ['backbite', 'غیبت'],
        gheebat: ['backbite', 'غیبت'],
        hifazat: ['protection', 'حفاظت'],
        safar: ['travel', 'journey', 'سفر'],
        neend: ['sleep', 'slumber', 'نیند'],
        subah: ['morning', 'dawn', 'صبح'],
        shaam: ['evening', 'شام'],
        umra: ['minor pilgrimage', 'pilgrimage', 'عمره'],
        umrah: ['minor pilgrimage', 'pilgrimage', 'عمره'],
        tawaf: ['pilgrimage', 'ancient house', 'طواف'],
        haj: ['pilgrimage', 'حج'],
        hajj: ['pilgrimage', 'حج'],
        arafat: ['arafat', 'عرفات'],
        hijab: ['modesty', 'veil', 'حجاب'],
        parda: ['modesty', 'veil', 'پردہ'],
        jihad: ['strive', 'struggle', 'جہاد'],
        malaikah: ['angels', 'فرشتے'],
        farishte: ['angels', 'فرشتے'],
        shaytan: ['satan', 'شیطان'],
        shaitan: ['satan', 'شیطان'],
        rasool: ['messenger', 'رسول'],
        rasul: ['messenger', 'رسول'],
        nabi: ['prophet', 'نبی'],
        hidayah: ['guidance', 'ہدایت'],
        hidayat: ['guidance', 'ہدایت'],
        ilm: ['knowledge', 'علم'],
        zulm: ['wrongdoing', 'injustice', 'ظلم'],
        zulum: ['wrongdoing', 'injustice', 'ظلم'],
        insaf: ['justice', 'عدل'],
        adl: ['justice', 'عدل'],
        neki: ['righteousness', 'نیکی'],
        naiki: ['righteousness', 'نیکی'],
        ibadat: ['worship', 'عبادت'],
        ibadah: ['worship', 'عبادت'],
        zikr: ['remembrance', 'ذکر'],
        dhikr: ['remembrance', 'ذکر'],
        sajdah: ['prostrate', 'سجدہ'],
        sajda: ['prostrate', 'سجدہ'],
        kibr: ['arrogance', 'تکبر'],
        takabbur: ['arrogance', 'تکبر'],
        nifaq: ['hypocrisy', 'نفاق'],
        munafiq: ['hypocrites', 'منافق'],
        kufr: ['disbelief', 'کفر'],
        kafir: ['disbelievers', 'کافر'],
        momin: ['believers', 'مومن'],
        amanat: ['trust', 'امانت'],
        wada: ['promise', 'covenant', 'وعدہ'],
        ehad: ['covenant', 'عہد'],
        jhoot: ['lie', 'falsehood', 'جھوٹ'],
        sach: ['truth', 'سچ'],
        sakoon: ['tranquility', 'peace', 'سکون'],
        sukoon: ['tranquility', 'peace', 'سکون'],
        itminan: ['reassurance', 'اطمینان'],
        qurbani: ['sacrifice', 'قربانی'],
        wirasat: ['inheritance', 'وراثت']
    };

    const SYNONYM_LOOKUP = Object.create(null);
    const SYNONYM_KEYS = [];
    (function initSynonymLookup() {
        const keys = Object.keys(RAW_SYNONYM_MAP);
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            const vals = RAW_SYNONYM_MAP[k];
            SYNONYM_LOOKUP[k] = vals;
            SYNONYM_KEYS.push(k);
            const pk = normRomanKey(k);
            if (pk && !SYNONYM_LOOKUP[pk]) SYNONYM_LOOKUP[pk] = vals;
        }
    })();

    function lookupSynonyms(token) {
        if (!token) return null;
        const low = String(token).toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!low) return null;
        if (SYNONYM_LOOKUP[low]) return SYNONYM_LOOKUP[low];
        const pk = normRomanKey(low);
        if (pk && SYNONYM_LOOKUP[pk]) return SYNONYM_LOOKUP[pk];
        return null;
    }

    // ======================================================================
    // INDEX BUILDING (COMPACT COLUMNAR - ZERO PER-VERSE SETS)
    // ======================================================================
    function extractM15PagesFromGlobal(m15Data) {
        if (!m15Data || !Array.isArray(m15Data.pages) || !rawIndex) return false;
        const pageBySA = Object.create(null);
        const pages = m15Data.pages;
        for (let p = 0; p < pages.length; p++) {
            const lines = pages[p] && pages[p][2];
            if (!Array.isArray(lines)) continue;
            for (let l = 0; l < lines.length; l++) {
                const ln = lines[l];
                if (Array.isArray(ln) && ln[0] === 'A' && Array.isArray(ln[2])) {
                    const segs = ln[2];
                    for (let k = 0; k < segs.length; k++) {
                        const seg = segs[k];
                        const key = (seg[0] << 9) | seg[1];
                        if (!pageBySA[key]) pageBySA[key] = p + 1;
                    }
                }
            }
        }
        const arr = new Uint16Array(totalAyahs);
        let mapped = 0;
        for (let i = 0; i < totalAyahs; i++) {
            const v = rawIndex[i];
            const mp = pageBySA[(v.s << 9) | v.a] || 0;
            if (mp) {
                arr[i] = mp;
                mapped++;
            } else {
                arr[i] = v.page || 0;
            }
        }
        m15Pages = arr;
        hasM15Map = mapped > 6000;
        return hasM15Map;
    }

    function applyPassedM15Map(m15MapObj) {
        if (!m15MapObj || !rawIndex) return false;
        if (m15MapObj instanceof Uint16Array && m15MapObj.length === totalAyahs) {
            m15Pages = m15MapObj;
            hasM15Map = true;
            return true;
        }
        const arr = new Uint16Array(totalAyahs);
        let mapped = 0;
        for (let i = 0; i < totalAyahs; i++) {
            const v = rawIndex[i];
            const mp = m15MapObj[v.vk] || m15MapObj[(v.s << 9) | v.a] || 0;
            if (mp) {
                arr[i] = mp;
                mapped++;
            } else {
                arr[i] = v.page || 0;
            }
        }
        if (mapped > 0) {
            m15Pages = arr;
            hasM15Map = true;
            return true;
        }
        return false;
    }

    function buildCompactIndex(data) {
        rawIndex = data;
        totalAyahs = data.length;

        arPlain = new Array(totalAyahs);
        arHamza = new Array(totalAyahs);
        wordsStr = new Array(totalAyahs);
        enLow = new Array(totalAyahs);
        enNoGloss = new Array(totalAyahs);
        enStemsStr = new Array(totalAyahs);
        urNorm = new Array(totalAyahs);
        m15Pages = new Uint16Array(totalAyahs);

        surahStart = new Int16Array(115);
        surahStart.fill(-1);
        surahCount = new Uint16Array(115);

        const vocabFreq = Object.create(null);

        for (let i = 0; i < totalAyahs; i++) {
            const v = data[i];
            const s = v.s | 0;
            if (s >= 1 && s <= 114) {
                if (surahStart[s] === -1) surahStart[s] = i;
                surahCount[s]++;
            }
            m15Pages[i] = v.page || 0;

            // 1. Arabic compact strings (zero per-verse Set/Array retention)
            const rawAr = v.ar || v.arc || '';
            const rm = normArRasm(rawAr, true);
            arPlain[i] = rm ? (' ' + rm + ' ') : '';
            arHamza[i] = normArHamza(rawAr);

            if (rm) {
                const toks = rm.split(' ');
                let stemsOut = ' ';
                for (let k = 0; k < toks.length; k++) {
                    const st = stripArPrefix(toks[k]);
                    if (st && stemsOut.indexOf(' ' + st + ' ') === -1) {
                        stemsOut += st + ' ';
                    }
                }
                wordsStr[i] = stemsOut;
            } else {
                wordsStr[i] = '';
            }

            // 2. English compact strings + shared corpus vocabulary
            const enRaw = v.en || '';
            const enClean = normEnClean(enRaw);
            enLow[i] = enClean ? (' ' + enClean + ' ') : '';

            if (enRaw.indexOf('\u02F9') !== -1) {
                const ng = normEnClean(enRaw.replace(/\u02F9[^\u02FA]*\u02FA/g, ' '));
                enNoGloss[i] = (ng && ng !== enClean) ? (' ' + ng + ' ') : '';
            } else {
                enNoGloss[i] = '';
            }

            if (enClean) {
                const eToks = enClean.split(' ');
                let eStemsOut = ' ';
                for (let k = 0; k < eToks.length; k++) {
                    const tok = eToks[k];
                    if (tok.length < 2) continue;
                    const st = stemEnWord(tok);
                    if (st && st.length >= 3 && eStemsOut.indexOf(' ' + st + ' ') === -1) {
                        eStemsOut += st + ' ';
                    }
                    if (tok.length >= 4 && !EN_STOP_WORDS[tok] && /^[a-z]+$/.test(tok)) {
                        vocabFreq[tok] = (vocabFreq[tok] || 0) + 1;
                    }
                }
                enStemsStr[i] = eStemsOut;
            } else {
                enStemsStr[i] = '';
            }

            // 3. Urdu compact string
            const urS = normUrduSearch(v.ur || '');
            urNorm[i] = urS ? (' ' + urS + ' ') : '';
        }

        enVocabFreq = vocabFreq;
        enVocabByLen = [];
        const vKeys = Object.keys(vocabFreq);
        for (let i = 0; i < vKeys.length; i++) {
            const w = vKeys[i];
            const len = w.length;
            if (!enVocabByLen[len]) enVocabByLen[len] = [];
            enVocabByLen[len].push({ w: w, f: vocabFreq[w] });
        }

        isReady = true;
    }

    async function ensureReady(opts) {
        if (isReady) {
            if (opts && opts.m15Map && !hasM15Map) applyPassedM15Map(opts.m15Map);
            return;
        }
        if (loadPromise) {
            await loadPromise;
            if (opts && opts.m15Map && !hasM15Map) applyPassedM15Map(opts.m15Map);
            return;
        }

        loadPromise = (async function () {
            let loaded = null;

            if (Array.isArray(workerGlobal.AYAH_SEARCH_INDEX) && workerGlobal.AYAH_SEARCH_INDEX.length > 0) {
                loaded = workerGlobal.AYAH_SEARCH_INDEX;
            } else if (typeof workerGlobal.importScripts === 'function') {
                try {
                    workerGlobal.importScripts('./ayah_search_index.js');
                    if (Array.isArray(workerGlobal.AYAH_SEARCH_INDEX) && workerGlobal.AYAH_SEARCH_INDEX.length > 0) {
                        loaded = workerGlobal.AYAH_SEARCH_INDEX;
                    }
                } catch (_) {
                    // Fall through to JSON fetch fallback
                }
            }

            if (!loaded && typeof workerGlobal.fetch === 'function') {
                try {
                    const res = await workerGlobal.fetch('./ayah_search_index.json');
                    const ct = ((res && res.headers && res.headers.get('content-type')) || '').toLowerCase();
                    if (res && res.ok && !ct.includes('text/html') && !ct.includes('application/xhtml')) {
                        const txt = await res.text();
                        if (txt && !/^\s*</.test(txt)) {
                            const json = JSON.parse(txt);
                            if (Array.isArray(json) && json.length > 0) loaded = json;
                        }
                    }
                } catch (_) {
                    // Handled below
                }
            }

            if (!loaded || !loaded.length) {
                throw new Error('Failed to load ayah_search_index inside search_worker');
            }

            buildCompactIndex(loaded);

            // Best-effort 610-page 15-Line IndoPak mapping (immediately freed after 12KB Uint16Array extraction)
            if (opts && opts.m15Map) {
                applyPassedM15Map(opts.m15Map);
            } else if (workerGlobal.MUSHAF15_INDOPAK) {
                extractM15PagesFromGlobal(workerGlobal.MUSHAF15_INDOPAK);
            } else if (typeof workerGlobal.importScripts === 'function') {
                try {
                    workerGlobal.importScripts('./mushaf15_indopak.js');
                    if (workerGlobal.MUSHAF15_INDOPAK) {
                        extractM15PagesFromGlobal(workerGlobal.MUSHAF15_INDOPAK);
                        try { delete workerGlobal.MUSHAF15_INDOPAK; } catch (_) { workerGlobal.MUSHAF15_INDOPAK = null; }
                    }
                } catch (_) {
                    // Graceful fallback: m15p stays aligned with v.page
                }
            }
        })();

        try {
            await loadPromise;
        } finally {
            loadPromise = null;
        }
    }

    // ======================================================================
    // O(1) SURAH:AYAH LOOKUP & REFERENCE PARSER
    // ======================================================================
    function getIdxBySA(s, a) {
        if (!rawIndex || s < 1 || s > 114 || a < 1 || a > surahCount[s]) return -1;
        const i = surahStart[s] + (a - 1);
        if (i >= 0 && i < totalAyahs && rawIndex[i].s === s && rawIndex[i].a === a) return i;
        return -1;
    }

    function getIdxByVk(vk) {
        if (!vk) return -1;
        const colon = vk.indexOf(':');
        if (colon < 1) return -1;
        return getIdxBySA(parseInt(vk.slice(0, colon), 10), parseInt(vk.slice(colon + 1), 10));
    }

    function parseNumericRef(raw) {
        const clean = normalizeDigits(String(raw || '').trim());
        const m = clean.match(/^(?:(?:surah|sura|surat|chapter|ch\.?|سورة|سورہ|سوره|سورۃ)\s*)?(\d{1,3})\s*(?:[:：;؛,،\/.\-–_\s]+|\s*(?:ayah|ayat|aya|verse|v\.?|آية|آیت|ايت)\s*[:：;؛,،\/.\-–_\s]*)(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/i);
        if (!m) return null;
        const s = parseInt(m[1], 10);
        const a = parseInt(m[2], 10);
        const end = m[3] ? parseInt(m[3], 10) : a;
        if (s < 1 || s > 114 || !surahCount || a < 1 || a > surahCount[s]) return null;
        return { s: s, a: a, endA: Math.max(a, Math.min(surahCount[s], isNaN(end) ? a : end)) };
    }

    // ======================================================================
    // PRECOMPUTED QUERY OBJECT (ZERO HOT-LOOP STRING ALLOCATIONS!)
    // ======================================================================
    function prepareCandidateQuery(raw) {
        const clean = normalizeDigits(String(raw || '').trim());
        const isAr = /[\u0600-\u06FF]/.test(clean);
        const isUrduScript = /[پٹچڈڑژگںےھۃ]/.test(clean);
        const hasExplicitHamza = /[أإآ]/.test(clean);
        const hz = (isAr && !isUrduScript) ? normArHamza(clean) : '';
        const hzStem = (hz && hz.indexOf(' ') === -1) ? stripArPrefix(hz) : '';
        const rm = (isAr && !isUrduScript) ? normArRasm(clean, false) : '';
        const urS = isAr ? normUrduSearch(clean) : '';
        const enPhrase = !isAr ? normEnClean(clean) : '';
        const enToks = enPhrase ? enPhrase.split(' ').filter(function (w) { return w.length >= 2; }) : [];
        const enContentToks = enToks.filter(function (w) { return !EN_STOP_WORDS[w]; });
        const enStems = enToks.map(stemEnWord);
        const urSToks = (isAr && urS) ? urS.split(' ').filter(function (w) { return w.length >= 2; }) : [];
        const rmToks = rm ? rm.split(' ') : [];
        const rmStems = rmToks.map(stripArPrefix);

        // Precompute padded needles ONCE per query so the 6,236-verse loop allocates 0 strings!
        const qt0 = rmToks[0] || '';
        const sq0 = rmStems[0] || '';
        const en0 = enToks[0] || '';
        const est0 = enStems[0] || '';
        const enContent = enContentToks.length ? enContentToks : enToks;

        const rmStemPads = new Array(rmStems.length);
        const rmStemTanPads = new Array(rmStems.length);
        for (let i = 0; i < rmStems.length; i++) {
            rmStemPads[i] = ' ' + rmStems[i] + ' ';
            rmStemTanPads[i] = ' ' + rmStems[i] + 'ا ';
        }
        // Rarest/longest stems first; pad short <=3-char stems (' ان ', ' يا ', ' كان ') so they don't match 5,000+ unrelated prefixes!
        const rmGateLeads = rmStems
            .map(function (st) { return st.length <= 3 ? (' ' + st + ' ') : (' ' + st); })
            .sort(function (a, b) { return b.length - a.length; });

        const enTokPads = new Array(enToks.length);
        for (let i = 0; i < enToks.length; i++) enTokPads[i] = ' ' + enToks[i] + ' ';

        const enContentPads = new Array(enContent.length);
        const enContentLeadPads = new Array(enContent.length);
        const enContentStemPads = new Array(enContent.length);
        const enContentAlts = new Array(enContent.length);
        for (let i = 0; i < enContent.length; i++) {
            const ct = enContent[i];
            const cst = stemEnWord(ct);
            enContentPads[i] = ' ' + ct + ' ';
            enContentLeadPads[i] = ct.length >= 4 ? (' ' + ct) : '';
            enContentStemPads[i] = cst.length >= 3 ? (' ' + cst + ' ') : '';
            enContentAlts[i] = EN_PHRASE_ALTS[ct] || null;
        }

        const urTokPads = new Array(urSToks.length);
        const urTokLeadPads = new Array(urSToks.length);
        for (let i = 0; i < urSToks.length; i++) {
            urTokPads[i] = ' ' + urSToks[i] + ' ';
            urTokLeadPads[i] = ' ' + urSToks[i];
        }

        let urInf1 = '', urInf2 = '', urInf3 = '', urInfGate = '';
        if (urSToks.length === 1 && urS.length >= 4 && /[هے]$/.test(urS)) {
            const uStem = urS.slice(0, -1);
            if (uStem.length >= 3) {
                urInfGate = ' ' + uStem;
                urInf1 = ' ' + uStem + 'ے ';
                urInf2 = ' ' + uStem + 'ه ';
                urInf3 = ' ' + uStem + 'وں ';
            }
        }
        const urGateLeads = urTokLeadPads.slice().sort(function (a, b) { return b.length - a.length; });

        return {
            raw: clean,
            isAr: isAr,
            isUrduScript: isUrduScript,
            hasExplicitHamza: hasExplicitHamza,
            hz: hz,
            hzStem: hzStem,
            rm: rm,
            rmPadded: rm ? (' ' + rm + ' ') : '',
            rmns: rm.replace(/ /g, ''),
            rmToks: rmToks,
            rmStems: rmStems,
            rmStemPads: rmStemPads,
            rmStemTanPads: rmStemTanPads,
            rmGateLeads: rmGateLeads,
            qt0: qt0,
            sq0: sq0,
            sq0Gate: sq0 ? (' ' + sq0) : '',
            sq0Pad: sq0 ? (' ' + sq0 + ' ') : '',
            qt0TanPad: qt0 ? (' ' + qt0 + 'ا ') : '',
            sq0TanPad: sq0 ? (' ' + sq0 + 'ا ') : '',
            qt0Lead: qt0.length >= 4 ? (' ' + qt0) : '',
            sq0Lead: sq0.length >= 4 ? (' ' + sq0) : '',
            enPhrase: enPhrase,
            enPhrasePadded: enPhrase ? (' ' + enPhrase + ' ') : '',
            enToks: enToks,
            enTokPads: enTokPads,
            enContentToks: enContentToks,
            enContent: enContent,
            enContentPads: enContentPads,
            enContentLeadPads: enContentLeadPads,
            enContentStemPads: enContentStemPads,
            enContentAlts: enContentAlts,
            en0: en0,
            en0PlPad: en0.length >= 3 ? (' ' + en0 + 's ') : '',
            en0StemPad: est0.length >= 3 ? (' ' + est0 + ' ') : '',
            en0Lead: en0.length >= 4 ? (' ' + en0) : '',
            en0Alts: EN_PHRASE_ALTS[en0] || null,
            urS: urS,
            urSPadded: urS ? (' ' + urS + ' ') : '',
            urSLead: urS.length >= 3 ? (' ' + urS) : '',
            urSToks: urSToks,
            urTokPads: urTokPads,
            urTokLeadPads: urTokLeadPads,
            urGateLeads: urGateLeads,
            urInfGate: urInfGate,
            urInf1: urInf1,
            urInf2: urInf2,
            urInf3: urInf3
        };
    }

    function resolveFamousAyahKeys(queryRaw, scope) {
        const sc = scope || 'all';
        const raw = normalizeDigits(String(queryRaw || '').trim());
        if (!raw || raw.length < 3) return [];
        const isAr = /[\u0600-\u06FF]/.test(raw);
        if ((sc === 'ar' || sc === 'ur') && !isAr) return [];
        if (sc === 'en' && isAr) return [];
        const qNorm = isAr ? normArExact(raw) : normLatinOffline(raw);
        const qCompact = qNorm.replace(/ /g, '');
        if (!qNorm) return [];
        const out = [];
        for (let i = 0; i < FAMOUS_AYAH_ALIASES.length; i++) {
            const entry = FAMOUS_AYAH_ALIASES[i];
            for (let k = 0; k < entry.keys.length; k++) {
                const key = entry.keys[k];
                const kIsAr = /[\u0600-\u06FF]/.test(key);
                if (isAr !== kIsAr) continue;
                const kNorm = kIsAr ? normArExact(key) : normLatinOffline(key);
                const kCompact = kNorm.replace(/ /g, '');
                const hit = qNorm === kNorm || qCompact === kCompact ||
                    (!entry.topicBoostOnly && qNorm.length >= 6 && kNorm.startsWith(qNorm)) ||
                    (!entry.topicBoostOnly && kNorm.length >= 7 && (' ' + qNorm + ' ').indexOf(' ' + kNorm + ' ') !== -1);
                if (hit) {
                    for (let vi = 0; vi < entry.vks.length; vi++) {
                        if (out.indexOf(entry.vks[vi]) === -1) out.push(entry.vks[vi]);
                    }
                    break;
                }
            }
        }
        return out;
    }

    function resolveRomanizedQuranPhrase(queryRaw) {
        const qNorm = normLatinOffline(queryRaw);
        const qCompact = qNorm.replace(/ /g, '');
        if (qCompact.length < 6) return null;
        for (let i = 0; i < ROMANIZED_QURAN_PHRASES.length; i++) {
            const entry = ROMANIZED_QURAN_PHRASES[i];
            for (let k = 0; k < entry.keys.length; k++) {
                const kNorm = normLatinOffline(entry.keys[k]);
                const kCompact = kNorm.replace(/ /g, '');
                if (qNorm === kNorm || qCompact === kCompact ||
                    (qCompact.length >= 10 && (kCompact.indexOf(qCompact) !== -1 || qCompact.indexOf(kCompact) !== -1))) {
                    return entry;
                }
            }
        }
        return null;
    }

    // Zero-allocation verse scorer: returns numeric score; sets _lastMatchType & _lastMatchField only when score > 0
    function scoreSingleQueryOnVerse(idx, qObj, scope, allowSlowArFuzzy) {
        let best = 0;
        let matchType = '';
        let matchField = '';

        // 1. Arabic Quranic text (1-pass stem fast-gate eliminates 99% of verses in ~0.8ms!)
        if (qObj.isAr && !qObj.isUrduScript && (scope === 'all' || scope === 'ar')) {
            const ap = arPlain[idx];
            if (ap) {
                const ws = wordsStr[idx];
                let arScore = 0;
                let arType = '';
                const qLen = qObj.rmToks.length;

                if (qLen === 1 && qObj.qt0.length >= 2) {
                    // Fast 1-pass gate: every exact/proclitic/tanween/prefix hit MUST contain ' ' + sq0 in wordsStr!
                    if (qObj.sq0Gate && ws.indexOf(qObj.sq0Gate) !== -1) {
                        if (ap.indexOf(qObj.rmPadded) !== -1) {
                            arScore = 100;
                            arType = 'ar-exact';
                        } else if (ws.indexOf(qObj.sq0Pad) !== -1) {
                            arScore = 94;
                            arType = 'ar-imlaei';
                        } else if (ws.indexOf(qObj.sq0TanPad) !== -1 || ap.indexOf(qObj.qt0TanPad) !== -1) {
                            // Exact accusative tanween form (e.g. مَسْـُٔوْلًا matching مسؤول / مسئول!)
                            arScore = 92;
                            arType = 'ar-imlaei';
                        } else if (qObj.qt0.length >= 4) {
                            const vToks = ap.trim().split(' ');
                            let bestW = 0;
                            for (let vi = 0; vi < vToks.length; vi++) {
                                const m = arWordsMatch(vToks[vi], qObj.qt0, undefined, qObj.sq0);
                                if (m > bestW) bestW = m;
                            }
                            if (bestW >= 1.75) { arScore = 92; arType = 'ar-imlaei'; }
                            else if (bestW >= 1.3) { arScore = 82; arType = 'ar-imlaei'; }
                        }
                    } else if (allowSlowArFuzzy && qObj.qt0.length >= 4) {
                        const vToks = ap.trim().split(' ');
                        let bestW = 0;
                        for (let vi = 0; vi < vToks.length; vi++) {
                            const m = arWordsMatch(vToks[vi], qObj.qt0, undefined, qObj.sq0);
                            if (m > bestW) bestW = m;
                        }
                        if (bestW >= 1.25) { arScore = 76; arType = 'ar-fuzzy'; }
                    }
                } else if (qLen >= 2) {
                    // Rarest-first stem gate with early exit (eliminates 99.5% of verses in 1-2 indexOf calls!)
                    const minRatio = qLen === 2 ? 1.0 : (qLen === 3 ? 0.66 : 0.72);
                    const minHits = qLen <= 2 ? qLen : Math.max(2, Math.ceil(qLen * minRatio));
                    const needGate = Math.max(1, minHits - 1);
                    const gateLeads = qObj.rmGateLeads;
                    let quickStemHits = 0;
                    for (let qi = 0; qi < qLen; qi++) {
                        if (ws.indexOf(gateLeads[qi]) !== -1) {
                            quickStemHits++;
                        } else if ((qLen - qi - 1) + quickStemHits < needGate) {
                            break;
                        }
                    }
                    if (quickStemHits >= needGate) {
                        if (qObj.rmPadded && ap.indexOf(qObj.rmPadded) !== -1) {
                            arScore = 100;
                            arType = 'ar-exact';
                        } else if (ap.indexOf(qObj.rm) !== -1) {
                            arScore = 90;
                            arType = 'ar-imlaei';
                        } else {
                            const vToks = ap.trim().split(' ');
                            if (vToks.length >= 2) {
                                const qToks = qObj.rmToks;
                                const qStems = qObj.rmStems;
                                const vStems = new Array(vToks.length);
                                for (let vi = 0; vi < vToks.length; vi++) vStems[vi] = stripArPrefix(vToks[vi]);
                                let hits = 0;
                                let weightSum = 0;
                                let lastPos = -1;
                                let orderedHits = 0;
                                let firstPos = -1;
                                for (let qi = 0; qi < qLen; qi++) {
                                    const qt = qToks[qi];
                                    const sq = qStems[qi];
                                    let bestIdx = -1;
                                    let bestW = 0;
                                    for (let vi = 0; vi < vToks.length; vi++) {
                                        const mw = arWordsMatch(vToks[vi], qt, vStems[vi], sq);
                                        if (mw > 0) {
                                            const inOrder = (vi > lastPos && (lastPos < 0 || vi - lastPos <= 4)) ? 0.25 : 0;
                                            if (mw + inOrder > bestW) {
                                                bestW = mw + inOrder;
                                                bestIdx = vi;
                                            }
                                        }
                                    }
                                    if (bestIdx >= 0) {
                                        hits++;
                                        weightSum += Math.min(2, bestW);
                                        if (firstPos < 0) firstPos = bestIdx;
                                        if (bestIdx > lastPos) { orderedHits++; lastPos = bestIdx; }
                                    }
                                }
                                const ratio = hits / qLen;
                                if (hits >= minHits && ratio >= minRatio) {
                                    const avgW = weightSum / (qLen * 2);
                                    const span = (lastPos >= firstPos && firstPos >= 0) ? (lastPos - firstPos + 1) : 99;
                                    const tightWindow = span <= Math.max(qLen + 2, qLen * 2) ? 6 : 0;
                                    const orderBonus = (orderedHits / qLen) * 10;
                                    arScore = Math.round(58 + avgW * 22 + orderBonus + tightWindow);
                                    arType = (hits === qLen && tightWindow > 0 && avgW >= 0.85) ? 'ar-imlaei' : 'ar-fuzzy';
                                }
                            }
                        }
                    }
                }

                // Strong +14 explicit-hamza tie-break (so إيمان ranks 2:108 بِالْإِيمَانِ above أَيْمَان oaths!)
                if (arScore > 0 && qObj.hasExplicitHamza && qObj.hz) {
                    const ah = arHamza[idx];
                    if (ah.indexOf(qObj.hz) !== -1) {
                        arScore += 14;
                    } else if (qObj.hzStem && qObj.hzStem !== qObj.hz && ah.indexOf(qObj.hzStem) !== -1) {
                        arScore += 12;
                    }
                }

                if (arScore > best) {
                    best = arScore;
                    matchType = arType;
                    matchField = 'ar';
                }
            }
        }

        // 2. English translation (stem-gated fast path: 1-2 indexOf checks per verse!)
        if (!qObj.isAr && (scope === 'all' || scope === 'en')) {
            const el = enLow[idx];
            if (el) {
                const est = enStemsStr[idx];
                let enScore = 0;
                let enType = '';
                const eLen = qObj.enToks.length;

                if (eLen === 1) {
                    const hasStem = qObj.en0StemPad ? (est.indexOf(qObj.en0StemPad) !== -1) : false;
                    if (hasStem) {
                        if (el.indexOf(qObj.enPhrasePadded) !== -1) {
                            enScore = 94;
                            enType = 'en-exact';
                        } else if (qObj.en0PlPad && el.indexOf(qObj.en0PlPad) !== -1) {
                            enScore = 88;
                            enType = 'en-match';
                        } else {
                            enScore = 84;
                            enType = 'en-match';
                        }
                    } else if (qObj.en0Lead && el.indexOf(qObj.en0Lead) !== -1) {
                        enScore = el.indexOf(qObj.enPhrasePadded) !== -1 ? 94 : 78;
                        enType = enScore === 94 ? 'en-exact' : 'en-match';
                    } else if (qObj.en0Alts) {
                        const alts = qObj.en0Alts;
                        for (let ai = 0; ai < alts.length; ai++) {
                            if (el.indexOf(alts[ai]) !== -1) {
                                enScore = 80;
                                enType = 'en-match';
                                break;
                            }
                        }
                    } else if (!qObj.en0StemPad && qObj.enPhrasePadded && el.indexOf(qObj.enPhrasePadded) !== -1) {
                        enScore = 94;
                        enType = 'en-exact';
                    }
                } else if (eLen >= 2) {
                    const eng = enNoGloss[idx];
                    if (qObj.enPhrasePadded && (el.indexOf(qObj.enPhrasePadded) !== -1 || (eng && eng.indexOf(qObj.enPhrasePadded) !== -1))) {
                        enScore = 98;
                        enType = 'en-exact';
                    } else {
                        const cLen = qObj.enContent.length;
                        const cPads = qObj.enContentPads;
                        const cLeads = qObj.enContentLeadPads;
                        const cStems = qObj.enContentStemPads;
                        const cAlts = qObj.enContentAlts;
                        let cHits = 0;
                        let exactHits = 0;
                        const minNeeded = cLen >= 3 ? Math.max(2, Math.ceil(cLen * 0.65)) : Math.min(2, cLen);
                        for (let ci = 0; ci < cLen; ci++) {
                            if (cStems[ci] && est.indexOf(cStems[ci]) !== -1) {
                                const ctp = cPads[ci];
                                if (el.indexOf(ctp) !== -1 || (eng && eng.indexOf(ctp) !== -1)) {
                                    cHits += 1;
                                    exactHits++;
                                } else {
                                    cHits += 0.92;
                                }
                            } else if (cLeads[ci] && el.indexOf(cLeads[ci]) !== -1) {
                                cHits += 0.92;
                            } else if (!cStems[ci] && (el.indexOf(cPads[ci]) !== -1 || (eng && eng.indexOf(cPads[ci]) !== -1))) {
                                cHits += 1;
                                exactHits++;
                            } else if (cAlts[ci]) {
                                const alts = cAlts[ci];
                                for (let ai = 0; ai < alts.length; ai++) {
                                    if (el.indexOf(alts[ai]) !== -1 || (eng && eng.indexOf(alts[ai]) !== -1)) {
                                        cHits += 0.9;
                                        break;
                                    }
                                }
                            } else if ((cLen - ci - 1) + cHits < minNeeded) {
                                break;
                            }
                        }
                        const cRatio = cHits / cLen;
                        if (exactHits === eLen) {
                            enScore = 91;
                            enType = 'en-exact';
                        } else if (cRatio >= 0.88 && cHits >= Math.min(2, cLen)) {
                            enScore = Math.round(78 + cRatio * 10);
                            enType = 'en-match';
                        } else if (cLen >= 3 && cRatio >= 0.65 && cHits >= 2) {
                            enScore = Math.round(62 + cRatio * 14);
                            enType = 'en-match';
                        }
                    }
                }

                if (enScore > best) {
                    best = enScore;
                    matchType = enType;
                    matchField = 'en';
                }
            }
        }

        // 3. Urdu translation (1-pass prefix gate!)
        if (qObj.isAr && (scope === 'all' || scope === 'ur')) {
            const un = urNorm[idx];
            if (un && qObj.urSPadded) {
                let urScore = 0;
                let urType = '';
                const uLen = qObj.urSToks.length;

                if (uLen <= 1) {
                    const gate = qObj.urInfGate || qObj.urSLead || qObj.urSPadded;
                    if (un.indexOf(gate) !== -1) {
                        if (un.indexOf(qObj.urSPadded) !== -1) {
                            urScore = 97;
                            urType = 'ur-exact';
                        } else if (qObj.urSLead && un.indexOf(qObj.urSLead) !== -1) {
                            urScore = 84;
                            urType = 'ur-match';
                        } else if (qObj.urInf1 && (un.indexOf(qObj.urInf1) !== -1 || un.indexOf(qObj.urInf2) !== -1 || un.indexOf(qObj.urInf3) !== -1)) {
                            urScore = 82;
                            urType = 'ur-match';
                        }
                    }
                } else {
                    // Multi-word Urdu: check longest token first, bail immediately on miss
                    const gates = qObj.urGateLeads;
                    let allPref = true;
                    for (let ui = 0; ui < uLen; ui++) {
                        if (un.indexOf(gates[ui]) === -1) { allPref = false; break; }
                    }
                    if (allPref) {
                        if (un.indexOf(qObj.urSPadded) !== -1) {
                            urScore = 97;
                            urType = 'ur-exact';
                        } else {
                            const uPads = qObj.urTokPads;
                            let allExact = true;
                            for (let ui = 0; ui < uLen; ui++) {
                                if (un.indexOf(uPads[ui]) === -1) { allExact = false; break; }
                            }
                            urScore = allExact ? 90 : 78;
                            urType = allExact ? 'ur-exact' : 'ur-match';
                        }
                    }
                }

                if (urScore > best) {
                    best = urScore;
                    matchType = urType;
                    matchField = 'ur';
                }
            }
        }

        if (best > 0) {
            _lastMatchType = matchType;
            _lastMatchField = matchField;
        }
        return best;
    }

    // ======================================================================
    // FAST 1-EDIT LEVENSHTEIN TYPO CORRECTION (< 1ms via length buckets)
    // ======================================================================
    function findBestTypoWord(word) {
        if (!word || word.length < 4 || !enVocabByLen) return null;
        const wLen = word.length;
        const firstCh = word.charCodeAt(0);
        let bestWord = null;
        let bestRank = -1;

        for (let bLen = Math.max(4, wLen - 1); bLen <= wLen + 1; bLen++) {
            const bucket = enVocabByLen[bLen];
            if (!bucket) continue;
            for (let i = 0; i < bucket.length; i++) {
                const entry = bucket[i];
                if (editDistLeq1(word, entry.w)) {
                    const rank = (entry.w.charCodeAt(0) === firstCh ? 10000 : 0) + (bLen === wLen ? 1000 : 0) + entry.f;
                    if (rank > bestRank) {
                        bestRank = rank;
                        bestWord = entry.w;
                    }
                }
            }
        }

        for (let i = 0; i < SYNONYM_KEYS.length; i++) {
            const sk = SYNONYM_KEYS[i];
            if (Math.abs(sk.length - wLen) > 1 || sk.length < 4) continue;
            if (editDistLeq1(word, sk)) {
                const rank = (sk.charCodeAt(0) === firstCh ? 10000 : 0) + (sk.length === wLen ? 1000 : 0) + 40;
                if (rank > bestRank) {
                    bestRank = rank;
                    bestWord = sk;
                }
            }
        }

        return bestWord;
    }

    function attemptTypoSuggestion(qObj) {
        if (!qObj || qObj.isAr || !qObj.enToks.length) return null;
        const toks = qObj.enToks;
        let changed = false;
        const out = new Array(toks.length);
        for (let i = 0; i < toks.length; i++) {
            const t = toks[i];
            if (t.length < 4 || EN_STOP_WORDS[t] || lookupSynonyms(t) || (enVocabFreq && enVocabFreq[t])) {
                out[i] = t;
                continue;
            }
            const corr = findBestTypoWord(t);
            if (corr && corr !== t) {
                out[i] = corr;
                changed = true;
            } else {
                out[i] = t;
            }
        }
        return changed ? out.join(' ') : null;
    }

    // ======================================================================
    // ROMAN URDU & PHONETIC SYNONYM EXPANSION (SINGLE-WORD & MULTI-WORD)
    // ======================================================================
    function buildSynonymGroups(qObj, scope) {
        if (!qObj || qObj.isAr) return null;
        const rawWhole = qObj.raw.toLowerCase().replace(/[^a-z0-9]/g, '');
        const wholeSyns = lookupSynonyms(rawWhole);

        const filterForScope = function (list) {
            const out = [];
            for (let i = 0; i < list.length; i++) {
                const c = prepareCandidateQuery(list[i]);
                if (!c.raw) continue;
                if (scope === 'en' && c.isAr) continue;
                if (scope === 'ar' && (!c.isAr || c.isUrduScript)) continue;
                if (scope === 'ur' && !c.isAr) continue;
                out.push(c);
            }
            return out;
        };

        if (wholeSyns) {
            const filtered = filterForScope(wholeSyns);
            return filtered.length ? [filtered] : null;
        }

        const rawToks = qObj.enPhrase ? qObj.enPhrase.split(' ').filter(Boolean) : [];
        if (rawToks.length < 2) return null;

        const meaningful = rawToks.filter(function (t) {
            return t.length >= 2 && !EN_STOP_WORDS[t] && !ROMAN_URDU_CONNECTORS[t];
        });
        if (!meaningful.length) return null;

        let anyExpanded = false;
        const groups = [];
        for (let i = 0; i < meaningful.length; i++) {
            const tok = meaningful[i];
            const syns = lookupSynonyms(tok);
            if (syns) {
                anyExpanded = true;
                const filtered = filterForScope(syns);
                if (filtered.length) groups.push(filtered);
            } else {
                const direct = filterForScope([tok]);
                if (direct.length) groups.push(direct);
            }
        }
        return (anyExpanded && groups.length) ? groups : null;
    }

    // ======================================================================
    // CORE AYAH SEARCH PIPELINE
    // ======================================================================
    function runAyahSearchCore(queryOrCands, scope, opts) {
        const sc = scope || 'all';
        const allowTypo = !(opts && opts.skipTypo);
        const rawList = Array.isArray(queryOrCands) ? queryOrCands : [queryOrCands];
        const cands = [];
        for (let i = 0; i < rawList.length; i++) {
            const c = prepareCandidateQuery(rawList[i]);
            if (c.raw.length > 0) cands.push(c);
        }
        if (!cands.length) {
            return { items: [], winningQuery: '', expandedTerms: [], didYouMean: null };
        }

        const primary = cands[0];
        const arHits = [];
        const trHits = [];
        const seenIdx = new Uint8Array(totalAyahs);
        const candWins = Object.create(null);
        const expandedTerms = [];
        let didYouMean = null;

        // 0. Direct numeric Surah:Ayah or range (2:255, 18:60-65, ٢:٢٥٥)
        const numRef = parseNumericRef(primary.raw);
        if (numRef) {
            const refItems = [];
            for (let a = numRef.a; a <= numRef.endA; a++) {
                const idx = getIdxBySA(numRef.s, a);
                if (idx >= 0) {
                    refItems.push({ idx: idx, score: 130 - (a - numRef.a) * 0.01, matchType: 'ref', matchField: 'ref' });
                }
            }
            if (refItems.length) {
                return { items: refItems, winningQuery: primary.raw, expandedTerms: [], didYouMean: null };
            }
        }

        // 1. Famous Romanized / Iconic Ayah Aliases
        for (let ci = 0; ci < cands.length; ci++) {
            const fVks = resolveFamousAyahKeys(cands[ci].raw, sc);
            for (let fi = 0; fi < fVks.length; fi++) {
                const idx = getIdxByVk(fVks[fi]);
                if (idx >= 0 && !seenIdx[idx]) {
                    seenIdx[idx] = 1;
                    arHits.push({ idx: idx, score: 120 - fi, matchType: 'famous', matchField: 'famous' });
                }
            }
        }

        // 2. Romanized Quranic Phrases (e.g. "ya ayyuhallazina amanu" -> يا ايها الذين امنوا)
        let matchedRomanPhrase = false;
        if (!primary.isAr) {
            const romPhrase = resolveRomanizedQuranPhrase(primary.raw);
            if (romPhrase) {
                matchedRomanPhrase = true;
                const arPhraseCand = (romPhrase.ar && (sc === 'all' || sc === 'ar')) ? prepareCandidateQuery(romPhrase.ar) : null;
                const enPhraseCand = (romPhrase.en && (sc === 'all' || sc === 'en')) ? prepareCandidateQuery(romPhrase.en) : null;
                if (arPhraseCand && expandedTerms.indexOf(arPhraseCand.raw) === -1) expandedTerms.push(arPhraseCand.raw);
                if (enPhraseCand && expandedTerms.indexOf(enPhraseCand.raw) === -1) expandedTerms.push(enPhraseCand.raw);
                for (let i = 0; i < totalAyahs; i++) {
                    if (seenIdx[i]) continue;
                    let phScore = 0;
                    let phType = '';
                    let phField = '';
                    if (arPhraseCand && arPlain[i].indexOf(arPhraseCand.rmPadded) !== -1) {
                        phScore = 98; phType = 'ar-exact'; phField = 'ar';
                    } else if (enPhraseCand && enLow[i].indexOf(enPhraseCand.enPhrasePadded) !== -1) {
                        phScore = 96; phType = 'en-exact'; phField = 'en';
                    }
                    if (phScore > 0) {
                        seenIdx[i] = 1;
                        arHits.push({ idx: i, score: phScore, matchType: phType, matchField: phField });
                    }
                }
            }
        }

        // Fast skip of fruitless English direct scan for pure Roman Urdu words not in the English Quran corpus
        const synGroups = (!primary.isAr && !matchedRomanPhrase) ? buildSynonymGroups(primary, sc) : null;
        const skipFruitlessDirectEn = !!(
            !primary.isAr &&
            cands.length === 1 &&
            synGroups &&
            enVocabFreq &&
            primary.enToks.every(function (t) { return !enVocabFreq[t] && !EN_STOP_WORDS[t]; })
        );

        // 3. Direct fast scan across all 6,236 ayahs (zero per-verse allocations!)
        if (!matchedRomanPhrase && !skipFruitlessDirectEn) {
            const cLen = cands.length;
            if (cLen === 1) {
                const c0 = cands[0];
                for (let i = 0; i < totalAyahs; i++) {
                    if (seenIdx[i]) continue;
                    const s = scoreSingleQueryOnVerse(i, c0, sc, false);
                    if (s >= 60) {
                        seenIdx[i] = 1;
                        const t = _lastMatchType;
                        const item = { idx: i, score: s, matchType: t, matchField: _lastMatchField };
                        if (s >= 86 || t === 'ar-exact' || t === 'ar-imlaei' || t === 'ur-exact') {
                            arHits.push(item);
                        } else {
                            trHits.push(item);
                        }
                    }
                }
            } else {
                for (let i = 0; i < totalAyahs; i++) {
                    if (seenIdx[i]) continue;
                    let topScore = 0;
                    let topType = '';
                    let topField = '';
                    let topCand = primary.raw;
                    for (let ci = 0; ci < cLen; ci++) {
                        const rawS = scoreSingleQueryOnVerse(i, cands[ci], sc, false);
                        const s = rawS > 0 ? (rawS - ci * 0.5) : 0;
                        if (s > topScore) {
                            topScore = s;
                            topType = _lastMatchType;
                            topField = _lastMatchField;
                            topCand = cands[ci].raw;
                        }
                    }
                    if (topScore >= 60) {
                        seenIdx[i] = 1;
                        candWins[topCand] = (candWins[topCand] || 0) + topScore;
                        const item = { idx: i, score: topScore, matchType: topType, matchField: topField };
                        if (topScore >= 86 || topType === 'ar-exact' || topType === 'ar-imlaei' || topType === 'ur-exact') {
                            arHits.push(item);
                        } else {
                            trHits.push(item);
                        }
                    }
                }
            }
        }

        // 3b. Lazy Arabic space-collapsed & 1-edit fallback ONLY when direct Arabic scan returned 0 hits!
        if (arHits.length === 0 && trHits.length === 0 && primary.isAr && !primary.isUrduScript && (sc === 'all' || sc === 'ar')) {
            const tryNoSpace = primary.rmns.length >= 7;
            const trySingleFuzzy = primary.rmToks.length === 1 && primary.qt0.length >= 4;
            if (tryNoSpace || trySingleFuzzy) {
                for (let i = 0; i < totalAyahs; i++) {
                    if (seenIdx[i]) continue;
                    let score = 0;
                    let mType = '';
                    if (tryNoSpace && arPlain[i].replace(/ /g, '').indexOf(primary.rmns) !== -1) {
                        score = 86;
                        mType = 'ar-imlaei';
                    } else if (trySingleFuzzy) {
                        score = scoreSingleQueryOnVerse(i, primary, 'ar', true);
                        mType = _lastMatchType;
                    }
                    if (score >= 60) {
                        seenIdx[i] = 1;
                        trHits.push({ idx: i, score: score, matchType: mType, matchField: 'ar' });
                    }
                }
            }
        }

        // 4. Normalized Roman Urdu & Phonetic Synonym Expansion (single-word AND multi-word!)
        if ((arHits.length + trHits.length) < 8 && synGroups && synGroups.length) {
            for (let gi = 0; gi < synGroups.length; gi++) {
                const grp = synGroups[gi];
                for (let si = 0; si < grp.length; si++) {
                    if (expandedTerms.indexOf(grp[si].raw) === -1) expandedTerms.push(grp[si].raw);
                }
            }
            if (synGroups.length === 1) {
                const synCands = synGroups[0];
                const sLen = synCands.length;
                for (let i = 0; i < totalAyahs; i++) {
                    if (seenIdx[i]) continue;
                    let bestSyn = 0;
                    for (let si = 0; si < sLen; si++) {
                        const rawS = scoreSingleQueryOnVerse(i, synCands[si], sc, false);
                        if (rawS > 0) {
                            const scVal = rawS - (si * 1.0);
                            if (scVal > bestSyn) bestSyn = scVal;
                        }
                    }
                    if (bestSyn >= 76) {
                        seenIdx[i] = 1;
                        trHits.push({ idx: i, score: bestSyn, matchType: 'synonym', matchField: 'synonym' });
                    }
                }
            } else {
                const gLen = synGroups.length;
                const minGroups = gLen === 2 ? 2 : Math.max(2, Math.ceil(gLen * 0.67));
                for (let i = 0; i < totalAyahs; i++) {
                    if (seenIdx[i]) continue;
                    let matchedGroups = 0;
                    let scoreSum = 0;
                    for (let gi = 0; gi < gLen; gi++) {
                        const grp = synGroups[gi];
                        const sLen = grp.length;
                        let gBest = 0;
                        for (let si = 0; si < sLen; si++) {
                            const rawS = scoreSingleQueryOnVerse(i, grp[si], sc, false);
                            if (rawS > 0) {
                                const scVal = rawS - (si * 0.5);
                                if (scVal > gBest) gBest = scVal;
                            }
                        }
                        if (gBest >= 76) {
                            matchedGroups++;
                            scoreSum += gBest;
                        } else if (gLen - gi - 1 + matchedGroups < minGroups) {
                            break;
                        }
                    }
                    if (matchedGroups >= minGroups) {
                        seenIdx[i] = 1;
                        const avg = scoreSum / matchedGroups;
                        const fullBonus = matchedGroups === gLen ? 6 : 0;
                        trHits.push({ idx: i, score: Math.round(avg * (matchedGroups / gLen)) + fullBonus, matchType: 'synonym', matchField: 'synonym' });
                    }
                }
            }
        }

        // 5. Fast 1-edit Levenshtein Typo Fallback when Latin/English query returns 0 hits
        if (allowTypo && arHits.length === 0 && trHits.length === 0 && !primary.isAr && (sc === 'all' || sc === 'en')) {
            const suggestion = attemptTypoSuggestion(primary);
            if (suggestion && suggestion.toLowerCase() !== primary.enPhrase) {
                const retry = runAyahSearchCore(suggestion, sc, { skipTypo: true });
                if (retry.items.length > 0) {
                    retry.didYouMean = suggestion;
                    if (retry.expandedTerms.indexOf(suggestion) === -1) retry.expandedTerms.unshift(suggestion);
                    return retry;
                }
            }
        }

        const sortHits = function (a, b) {
            return (b.score - a.score) || (a.idx - b.idx);
        };
        arHits.sort(sortHits);
        trHits.sort(sortHits);

        const isMultiWordAr = primary.isAr && !primary.isUrduScript && primary.rmToks.length >= 2;
        const hasExactPhrase = arHits.some(function (x) {
            return (x.matchType === 'ar-exact' || x.matchType === 'ar-imlaei') && x.score >= 95;
        });
        const finalAr = hasExactPhrase
            ? arHits.filter(function (x) { return x.score >= (isMultiWordAr ? 94 : 90) || x.matchType === 'famous' || x.matchType === 'ref'; })
            : (arHits.length && arHits[0].score >= 92 ? arHits.filter(function (x) { return x.score >= 80; }) : arHits);
        const finalTr = hasExactPhrase
            ? (isMultiWordAr ? [] : trHits.filter(function (x) { return x.score >= 82; }))
            : trHits;

        let winningQuery = primary.raw;
        let maxW = -1;
        const winKeys = Object.keys(candWins);
        for (let i = 0; i < winKeys.length; i++) {
            if (candWins[winKeys[i]] > maxW) {
                maxW = candWins[winKeys[i]];
                winningQuery = winKeys[i];
            }
        }

        if (!primary.isAr) {
            for (let i = 0; i < primary.enContentToks.length; i++) {
                const ct = primary.enContentToks[i];
                if (EN_PHRASE_ALTS[ct]) {
                    const alts = EN_PHRASE_ALTS[ct];
                    for (let ai = 0; ai < alts.length; ai++) {
                        const cleanAlt = alts[ai].trim();
                        if (expandedTerms.indexOf(cleanAlt) === -1) expandedTerms.push(cleanAlt);
                    }
                }
            }
        }

        return {
            items: finalAr.concat(finalTr),
            winningQuery: winningQuery,
            expandedTerms: expandedTerms,
            didYouMean: didYouMean
        };
    }

    // ======================================================================
    // SUPPLEMENTAL UNIFIED SEARCH (AZKAR, 99 NAMES, CUSTOM LITANIES)
    // ======================================================================
    function prepExtraRecord(textAr, textUr, textEn) {
        const ar = normArRasm(textAr || '', false);
        const ur = normUrduSearch(textUr || '');
        const lat = normLatinOffline(textEn || '');
        return {
            arPadded: ar ? (' ' + ar + ' ') : '',
            urPadded: ur ? (' ' + ur + ' ') : '',
            latPadded: lat ? (' ' + lat + ' ') : '',
            latCompact: lat ? lat.replace(/ /g, '') : ''
        };
    }

    function setSupplementalExtras(msg) {
        if (msg && msg.azkar !== undefined) {
            const flat = [];
            if (Array.isArray(msg.azkar)) {
                for (let i = 0; i < msg.azkar.length; i++) {
                    const it = msg.azkar[i];
                    if (!it) continue;
                    flat.push({
                        raw: it,
                        norm: prepExtraRecord(it.arabic || '', (it.title_ur || '') + ' ' + (it.urdu || ''), (it.title_en || '') + ' ' + (it.ref || '') + ' ' + (it.english || ''))
                    });
                }
            } else if (msg.azkar && typeof msg.azkar === 'object') {
                const cats = Object.keys(msg.azkar);
                for (let c = 0; c < cats.length; c++) {
                    const cat = cats[c];
                    const arr = msg.azkar[cat];
                    if (!Array.isArray(arr)) continue;
                    for (let i = 0; i < arr.length; i++) {
                        const it = arr[i];
                        if (!it) continue;
                        flat.push({
                            raw: Object.assign({ category: cat }, it),
                            norm: prepExtraRecord(it.arabic || '', (it.title_ur || '') + ' ' + (it.urdu || ''), cat + ' ' + (it.title_en || '') + ' ' + (it.ref || '') + ' ' + (it.english || ''))
                        });
                    }
                }
            }
            extrasAzkar = flat;
        }

        if (msg && msg.asma !== undefined) {
            const list = [];
            if (Array.isArray(msg.asma)) {
                for (let i = 0; i < msg.asma.length; i++) {
                    const row = msg.asma[i];
                    if (!row) continue;
                    const item = Array.isArray(row)
                        ? { num: row[0], arabic: row[1], transliteration: row[2], english: row[3], urdu: row[4], quranRef: row[5] }
                        : row;
                    list.push({
                        raw: item,
                        norm: prepExtraRecord(item.arabic || '', item.urdu || '', (item.transliteration || '') + ' ' + (item.english || '') + ' ' + (item.quranRef || ''))
                    });
                }
            }
            extrasAsma = list;
        }

        if (msg && msg.customLitanies !== undefined) {
            const list = [];
            if (Array.isArray(msg.customLitanies)) {
                for (let i = 0; i < msg.customLitanies.length; i++) {
                    const l = msg.customLitanies[i];
                    if (!l) continue;
                    const itemsText = Array.isArray(l.items || l.verses)
                        ? (l.items || l.verses).slice(0, 20).map(function (x) { return (x.title || '') + ' ' + (x.translation_en || ''); }).join(' ')
                        : '';
                    list.push({
                        raw: { id: l.id, slug: l.slug, title: l.title, title_ur: l.title_ur || '', heading: l.heading || l.title, category: l.category || 'Custom Litany' },
                        norm: prepExtraRecord('', (l.title_ur || '') + ' ' + (l.heading || ''), (l.title || '') + ' ' + (l.slug || '') + ' ' + (l.intro || '') + ' ' + (l.keywords || '') + ' ' + itemsText)
                    });
                }
            }
            extrasLitanies = list;
        }

        if (msg && msg.m15Map && isReady) {
            applyPassedM15Map(msg.m15Map);
        }
    }

    function scoreExtraItem(norm, qObj, qLat, qLatCompact, qLatToks, synTerms) {
        if (qObj.isAr) {
            if (!qObj.isUrduScript && qObj.rm && norm.arPadded) {
                if (norm.arPadded.indexOf(qObj.rmPadded) !== -1) return 100;
                if (norm.arPadded.indexOf(qObj.rm) !== -1) return 86;
            }
            if (qObj.urS && norm.urPadded) {
                if (norm.urPadded.indexOf(qObj.urSPadded) !== -1) return 96;
                if (norm.urPadded.indexOf(qObj.urS) !== -1) return 82;
            }
            return 0;
        }
        if (!qLat) return 0;
        if (norm.latPadded.indexOf(' ' + qLat + ' ') !== -1) return 98;
        if (qLat.length >= 3 && norm.latPadded.indexOf(' ' + qLat) !== -1) return 88;
        if (qLatCompact.length >= 4 && norm.latCompact.indexOf(qLatCompact) !== -1) return 84;
        if (qLatToks.length >= 2) {
            let all = true;
            for (let i = 0; i < qLatToks.length; i++) {
                if (norm.latPadded.indexOf(' ' + qLatToks[i]) === -1) { all = false; break; }
            }
            if (all) return 80;
        }
        if (synTerms && synTerms.length) {
            for (let i = 0; i < synTerms.length; i++) {
                const st = synTerms[i];
                if (st.isAr) {
                    if (st.urPad && norm.urPadded.indexOf(st.urPad) !== -1) return 74;
                } else if (st.latPad && norm.latPadded.indexOf(st.latPad) !== -1) {
                    return 76;
                }
            }
        }
        return 0;
    }

    function searchExtras(queryStr) {
        const empty = { azkar: [], asma: [], customLitanies: [] };
        if (!extrasAzkar.length && !extrasAsma.length && !extrasLitanies.length) return empty;
        const qObj = prepareCandidateQuery(queryStr);
        if (!qObj.raw || qObj.raw.length < 2) return empty;
        const qLat = qObj.isAr ? '' : normLatinOffline(qObj.raw);
        const qLatCompact = qLat.replace(/ /g, '');
        const qLatToks = qLat ? qLat.split(' ').filter(function (t) { return t.length >= 2; }) : [];

        const rawSyns = !qObj.isAr ? lookupSynonyms(qObj.raw) : null;
        const synTerms = rawSyns ? rawSyns.map(function (s) {
            const isA = /[\u0600-\u06FF]/.test(s);
            const u = isA ? normUrduSearch(s) : '';
            const l = isA ? '' : normLatinOffline(s);
            return { isAr: isA, urPad: u ? (' ' + u + ' ') : '', latPad: l ? (' ' + l + ' ') : '' };
        }) : null;

        const runList = function (list, cap) {
            if (!list.length) return [];
            const hits = [];
            for (let i = 0; i < list.length; i++) {
                const scVal = scoreExtraItem(list[i].norm, qObj, qLat, qLatCompact, qLatToks, synTerms);
                if (scVal > 0) hits.push({ item: list[i].raw, score: scVal });
            }
            hits.sort(function (a, b) { return b.score - a.score; });
            return hits.slice(0, cap).map(function (h) {
                return Object.assign({ score: h.score }, h.item);
            });
        };

        return {
            azkar: runList(extrasAzkar, 12),
            asma: runList(extrasAsma, 12),
            customLitanies: runList(extrasLitanies, 12)
        };
    }

    // ======================================================================
    // RESULT SERIALIZATION (Exact shape for index.html cards + m15p)
    // ======================================================================
    function serializeHit(hit) {
        const raw = rawIndex[hit.idx];
        const m15p = m15Pages ? m15Pages[hit.idx] : raw.page;
        return {
            vk: raw.vk,
            s: raw.s,
            a: raw.a,
            sn: raw.sn,
            sna: raw.sna,
            juz: raw.juz,
            p: raw.page,
            page: raw.page,
            m15p: m15p,
            ar: raw.ar,
            en: raw.en,
            ur: raw.ur,
            score: hit.score,
            matchField: hit.matchField,
            matchType: hit.matchType
        };
    }

    function nowMs() {
        return (typeof performance !== 'undefined' && typeof performance.now === 'function')
            ? performance.now()
            : Date.now();
    }

    // ======================================================================
    // WORKER MESSAGE PROTOCOL
    // ======================================================================
    async function handleMessage(msg) {
        const id = msg && msg.id !== undefined ? msg.id : null;
        const type = (msg && msg.type) || 'search';
        const t0 = nowMs();

        try {
            if (type === 'setExtras') {
                setSupplementalExtras(msg);
                workerGlobal.postMessage({
                    id: id,
                    ok: true,
                    type: 'setExtras',
                    counts: {
                        azkar: extrasAzkar.length,
                        asma: extrasAsma.length,
                        customLitanies: extrasLitanies.length
                    },
                    elapsedMs: Math.round((nowMs() - t0) * 100) / 100
                });
                return;
            }

            if (type === 'init' || type === 'warmup') {
                if (msg && (msg.azkar !== undefined || msg.asma !== undefined || msg.customLitanies !== undefined)) {
                    setSupplementalExtras(msg);
                }
                await ensureReady(msg);
                workerGlobal.postMessage({
                    id: id,
                    ok: true,
                    type: type,
                    ready: true,
                    totalAyahs: totalAyahs,
                    hasM15Map: hasM15Map,
                    elapsedMs: Math.round((nowMs() - t0) * 100) / 100
                });
                return;
            }

            if (type === 'getRange') {
                await ensureReady(msg);
                const s = parseInt(msg.surah, 10) || 1;
                const startA = Math.max(1, parseInt(msg.startAyah, 10) || 1);
                const maxA = (s >= 1 && s <= 114) ? surahCount[s] : 0;
                const lim = Math.max(1, Math.min(300, parseInt(msg.limit, 10) || 20));
                const endA = Math.min(maxA, Math.max(startA, parseInt(msg.endAyah, 10) || (startA + lim - 1)));
                const results = [];
                for (let a = startA; a <= endA && results.length < lim; a++) {
                    const idx = getIdxBySA(s, a);
                    if (idx >= 0) {
                        results.push(serializeHit({
                            idx: idx,
                            score: 100 - (a - startA) * 0.01,
                            matchType: msg.matchType || 'preview',
                            matchField: msg.matchType || 'preview'
                        }));
                    }
                }
                workerGlobal.postMessage({
                    id: id,
                    ok: true,
                    type: 'getRange',
                    results: results,
                    total: results.length,
                    elapsedMs: Math.round((nowMs() - t0) * 100) / 100
                });
                return;
            }

            if (type === 'search') {
                await ensureReady(msg);
                const qInput = (Array.isArray(msg.candidates) && msg.candidates.length)
                    ? msg.candidates
                    : (msg.query !== undefined ? msg.query : '');
                const scope = msg.scope || 'all';
                const limit = Math.max(1, Math.min(500, parseInt(msg.limit, 10) || 120));
                const offset = Math.max(0, parseInt(msg.offset, 10) || 0);
                const sortMode = msg.sort || 'relevance';
                const surahFilter = (msg.surahFilter && msg.surahFilter !== 'all') ? parseInt(msg.surahFilter, 10) : 0;

                const searchRes = runAyahSearchCore(qInput, scope);
                let items = searchRes.items;

                // Compute Surah facet counts before applying surahFilter
                const sCounts = new Uint16Array(115);
                const sNames = Object.create(null);
                for (let i = 0; i < items.length; i++) {
                    const v = rawIndex[items[i].idx];
                    sCounts[v.s]++;
                    if (!sNames[v.s]) sNames[v.s] = v.sn || ('Surah ' + v.s);
                }
                const surahCounts = [];
                for (let s = 1; s <= 114; s++) {
                    if (sCounts[s] > 0) surahCounts.push([s, sNames[s], sCounts[s]]);
                }

                if (surahFilter >= 1 && surahFilter <= 114) {
                    items = items.filter(function (it) { return rawIndex[it.idx].s === surahFilter; });
                }

                if (sortMode === 'mushaf') {
                    items = items.slice().sort(function (a, b) { return a.idx - b.idx; });
                }

                const total = items.length;
                const slice = items.slice(offset, offset + limit);
                const results = new Array(slice.length);
                for (let i = 0; i < slice.length; i++) {
                    results[i] = serializeHit(slice[i]);
                }

                // Always search supplemental extras against original query first (so Islamic terms like "Wird" aren't typo-rewritten!)
                const primaryStr = Array.isArray(qInput) ? (qInput[0] || '') : String(qInput || '');
                let extrasHits = searchExtras(primaryStr);
                if (searchRes.didYouMean && !extrasHits.azkar.length && !extrasHits.asma.length && !extrasHits.customLitanies.length) {
                    extrasHits = searchExtras(searchRes.didYouMean);
                }

                workerGlobal.postMessage({
                    id: id,
                    ok: true,
                    results: results,
                    total: total,
                    elapsedMs: Math.round((nowMs() - t0) * 100) / 100,
                    extrasHits: extrasHits,
                    didYouMean: searchRes.didYouMean,
                    winningQuery: searchRes.winningQuery,
                    expandedTerms: searchRes.expandedTerms,
                    surahCounts: surahCounts
                });
                return;
            }

            workerGlobal.postMessage({ id: id, ok: false, error: 'Unknown worker message type: ' + type });
        } catch (err) {
            workerGlobal.postMessage({
                id: id,
                ok: false,
                error: (err && err.message) ? String(err.message) : String(err),
                elapsedMs: Math.round((nowMs() - t0) * 100) / 100
            });
        }
    }

    workerGlobal.onmessage = function (ev) {
        const data = (ev && ev.data !== undefined) ? ev.data : ev;
        handleMessage(data);
    };
})(typeof self !== 'undefined' ? self : globalThis);
