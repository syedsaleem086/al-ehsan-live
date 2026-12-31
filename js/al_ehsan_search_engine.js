/*!
 * Al-Ehsan Offline Search & Voice Recitation Engine
 * Ported from MyQuran flagship search (20 offline ranking/normalization/stemming/
 * reference/famous-ayah/Arabic-word-match functions + live multi-language Voice Search).
 * Exposes window.AESearchEngine.
 */
(function (global) {
    'use strict';

    let onVoiceApplyCallback = null;

    const hasOwn = (obj, key) => Boolean(obj && Object.prototype.hasOwnProperty.call(obj, key));

    function isUiUr() {
        if (global.AE && typeof global.AE.isUr === 'function') return Boolean(global.AE.isUr());
        if (global.AE && global.AE.state && global.AE.state.lang === 'ur') return true;
        if (typeof document !== 'undefined' && document.documentElement) {
            const dl = document.documentElement.getAttribute('data-lang') || document.documentElement.lang;
            if (dl === 'ur') return true;
        }
        return false;
    }

    function trUi(en, ur) {
        return isUiUr() ? ur : en;
    }

    function toast(msg) {
        if (!msg) return;
        if (global.AE && typeof global.AE.toast === 'function') {
            global.AE.toast(msg);
        }
    }

    let voiceLang = 'ar-SA'; // 'ar-SA' (Arabic Recite) | 'en-US' | 'ur-PK'
    let activeWebRec = null;
    let activeNativeVoice = false;

    function capQuery(raw) {
        return String(raw || '').trim().slice(0, 240);
    }

    function normalizeDigits(str) {
        return String(str || '')
            .replace(/[\u0660-\u0669]/g, ch => String(ch.charCodeAt(0) - 0x0660))
            .replace(/[\u06F0-\u06F9]/g, ch => String(ch.charCodeAt(0) - 0x06F0));
    }

    // Expands all 9 AlQuran Neo Arabic Supplement ligatures (76 verses) so words like
    // وَلْيَتَلَطَّفْ (18:19), أُنْثَى (2:178/3:36/92:3), ثُلُثَيِ (73:20), وَاللّٰٓئِيْ (65:4),
    // وَفّٰى (53:37), يَزَّكّٰى (80:3), الْوَصِیَّةُ (2:180), آلْـٰٔنَ (10:51), آللّٰهُ (10:59) are searchable.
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

    // Preserves ALL Urdu-specific letters (ٹ پ چ ڈ ڑ ژ گ ں ے ھ) while normalizing Arabic/Urdu script variants.
    // Keeps Urdu aspiration ھ (U+06BE) distinct from ہ (U+06C1) so گھر NEVER collides with ہر or پھر!
    function normArExact(s) {
        if (!s) return '';
        return expandAlQuranNeoLigatures(s)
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

    // Hamza-preserving Arabic form for ranking tie-breaks (maps IndoPak اِ->إ, اَ/اُ->أ, اٰ->آ so إيمان outranks أيمان in 5:89)
    function normArHamza(s) {
        if (!s) return '';
        return expandAlQuranNeoLigatures(s)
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

    // Lossless Uthmani/IndoPak (with U+0670 dagger alif & U+0640+U+0654 tatweel-hamza) -> Modern Standard Arabic (Imlaei) normalizer.
    // Bridges "يا أيها الذين آمنوا", "الصلاة والزكاة", "العالمين", "الكتاب", "السماوات", "سبحانك", "آيات", "مسؤول"/"مسئول"
    // WITHOUT ever stripping real Alifs (so لا/ما/إلا/قال/آيات/إيمان NEVER collapse to 1-char noise!).
    function normArRasm(s, isIndexText) {
        if (!s) return '';
        let t = expandAlQuranNeoLigatures(s)
            // Normalize Tatweel-Hamza (ـٔ) & medial hamza-seat equivalents (ـٔو / ؤو / ئو / ءو -> وو, يئ -> ي) so BOTH مسؤول & مسئول match 17:34 مَسْـُٔوْلًا with zero false hits on رسول
            .replace(/([يی])([\u064B-\u0653\u0655-\u065F\u0670\u06E4]*)\u0640\u0654/g, '$1$2')
            .replace(/\u0640\u0654[\u064B-\u0653\u0655-\u065F]*(?=و)/g, 'و')
            .replace(/\u0640\u0654\u064E(?!و)/g, 'ا')
            .replace(/\u0640\u0654/g, '')
            .replace(/[ئء][\u064B-\u0653\u0655-\u065F]*(?=و)/g, 'و')
            .replace(/([يی])[\u064B-\u0653\u0655-\u065F\u0670\u06E4]*ئ/g, '$1')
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
            // 1. Expand U+0670 dagger alif per word using authentic Quranic orthographic rules
            if (w.indexOf('\u0670') !== -1) {
                if (w === 'ي\u0670س') { w = 'يس'; }
                else if (w === 'ي\u0670بس\u0670ت') { w = 'يابسات'; }
                else if (w === 'كه\u0670ي\u0670عص') { w = 'كهيعص'; }
                else if (w === 'ط\u0670ه\u0670' || w === 'ط\u0670ه') { w = 'طه'; }
                else if (w === 'ح\u0670م') { w = 'حم'; }
                else {
                    // Split vocative یٰ (e.g. یٰۤاَیُّهَا -> يا ايها, یٰعِبَادِیَ -> يا عبادي, یٰمُوْسٰی -> يا موسي)
                    if (/^ي\u0670[\u0621-\u064A]/.test(w)) {
                        out.push('يا');
                        w = w.slice(2);
                    }
                    // الله / لله / اللهم
                    w = w.replace(/ل\u0670ه/g, 'له');
                    // الصلاة / الزكاة / الحياة / مشكاة / الغداة / النجاة
                    w = w.replace(/\u0670وه$/g, 'اه');
                    w = w.replace(/الرب\u0670وا$/g, 'الربا');
                    w = w.replace(/صل\u0670وت/g, 'صلات');
                    // Word-final alif maqsura with dagger alif (موسٰي -> موسي, علٰي -> علي, اسرٰي -> اسري)
                    w = w.replace(/\u0670ي$/g, 'ي');
                    // Alif + dagger alif (اٰمنوا -> امنوا, اٰيٰت -> ايٰت -> ايات)
                    w = w.replace(/ا\u0670/g, 'ا');
                    // MSA words written without Alif (ذلك, هذا, هذه, هؤلاء, لكن, إله, الرحمن, أولئك)
                    const noDag = w.replace(/\u0670/g, '');
                    if (/^(?:و|ف|ب|ل|ك)?(?:ذلك|ذلكم|ذلكما|ذلكن|هذا|هذه|هذان|هذين|هولا|لكن|لكنه|لكنهم|لكنا|لكني|اله|الها|الهكم|الههم|الهه|الرحمن|اوليك|اوليكم)$/.test(noDag)) {
                        w = noDag;
                    } else {
                        // All remaining medial dagger alifs expand to Alif (الكتب -> الكتاب, العلمين -> العالمين, السموت -> السماوات, الصبرين -> الصابرين)
                        w = w.replace(/\u0670/g, 'ا');
                    }
                }
            }
            // 2. Canonicalize common MSA vs Uthmani query spelling variants (Unicode-safe, zero \b bugs!)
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
                    .replace(/^(و|ف|ب|ل|ك)?الاه$/, '$1اله')
                    .replace(/^شي$/, 'شي');
            }
            if (w) out.push(w);
        }
        return out.join(' ');
    }

    function stripArPrefix(w) {
        if (!w || w.length < 4) return w || '';
        if (w.startsWith('والد')) return w;
        const p3 = w.replace(/^(?:وال|فال|بال|كال|لل)/, '');
        if (p3 !== w && p3.length >= 3) return p3;
        const p2 = w.replace(/^ال/, '');
        if (p2 !== w && p2.length >= 3) return p2;
        const p1 = w.replace(/^[وفبكل]/, '');
        if (p1 !== w && p1.length >= 3) return p1;
        return w;
    }

    function arWordsMatch(vt, qt, svPre, sqPre) {
        if (!vt || !qt) return 0;
        if (vt === qt) return 2;
        if (qt.length < 2 || vt.length < 2) return 0;
        const sv = svPre !== undefined ? svPre : stripArPrefix(vt);
        const sq = sqPre !== undefined ? sqPre : stripArPrefix(qt);
        if (sv === sq && sv.length >= 2) return 1.8;
        if (qt.length >= 4 && vt.length >= 4) {
            if (vt.startsWith(qt) && (vt.length - qt.length) <= 3) return 1.4;
            if (sv.startsWith(sq) && sq.length >= 4 && (sv.length - sq.length) <= 3) return 1.3;
            if (Math.abs(qt.length - vt.length) <= 1 && editDistLeq1(qt, vt)) return 1.25;
            if (sq.length >= 4 && sv.length >= 4 && Math.abs(sq.length - sv.length) <= 1 && editDistLeq1(sq, sv)) return 1.25;
        }
        return 0;
    }

    // Arabic & Urdu keyboard/phonetic typo folding (FALLBACK ONLY - never degrades exact matches!)
    function normArPhonetic(s) {
        if (!s) return '';
        const base = normArExact(s);
        if (!base) return '';
        return base
            .replace(/[سصث]/g, 'س')
            .replace(/[زذضظ]/g, 'ز')
            .replace(/[تط]/g, 'ت')
            .replace(/[قکك]/g, 'ك')
            .replace(/[حہھه]/g, 'ه')
            .replace(/[عءا]/g, 'ا')
            .replace(/[ىيیئ]/g, 'ي');
    }

    // Reusable typed buffers for bounded OSA Damerau-Levenshtein (zero hot-loop allocations)
    const _dlPrevPrev = new Int32Array(256);
    const _dlPrev = new Int32Array(256);
    const _dlCurr = new Int32Array(256);

    function damerauDist(a, b, maxDist) {
        let sa = String(a || '');
        let sb = String(b || '');
        const limit = (typeof maxDist === 'number' && maxDist >= 0) ? (maxDist | 0) : 2;
        if (sa === sb) return 0;
        let la = sa.length;
        let lb = sb.length;
        const diff = la > lb ? (la - lb) : (lb - la);
        const cap = limit + 1;
        if (diff > limit) return cap;
        if (la === 0) return lb <= limit ? lb : cap;
        if (lb === 0) return la <= limit ? la : cap;
        if (la > lb) {
            const tmp = sa; sa = sb; sb = tmp;
            la = sa.length; lb = sb.length;
        }
        if (limit === 1) {
            let i1 = 0, j1 = 0, edits = 0;
            while (i1 < la && j1 < lb) {
                if (sa.charCodeAt(i1) === sb.charCodeAt(j1)) {
                    i1++; j1++;
                } else {
                    if (++edits > 1) return 2;
                    if (la === lb && i1 + 1 < la && sa.charCodeAt(i1) === sb.charCodeAt(j1 + 1) && sa.charCodeAt(i1 + 1) === sb.charCodeAt(j1)) {
                        i1 += 2; j1 += 2;
                    } else if (lb > la) {
                        j1++;
                    } else {
                        i1++; j1++;
                    }
                }
            }
            if (i1 < la || j1 < lb) edits++;
            return edits <= 1 ? edits : 2;
        }
        let prevPrev = lb + 1 < _dlPrevPrev.length ? _dlPrevPrev : new Int32Array(lb + 2);
        let prev = lb + 1 < _dlPrev.length ? _dlPrev : new Int32Array(lb + 2);
        let curr = lb + 1 < _dlCurr.length ? _dlCurr : new Int32Array(lb + 2);
        for (let j = 0; j <= lb; j++) prev[j] = j;
        for (let i = 1; i <= la; i++) {
            curr[0] = i;
            let rowMin = curr[0];
            const ca = sa.charCodeAt(i - 1);
            let from = i - limit;
            if (from < 1) from = 1;
            let to = i + limit;
            if (to > lb) to = lb;
            if (from > 1) curr[from - 1] = cap;
            if (to < lb) curr[to + 1] = cap;
            for (let k = from; k <= to; k++) {
                const cb = sb.charCodeAt(k - 1);
                const cost = (ca === cb) ? 0 : 1;
                const dDel = prev[k] + 1;
                const dIns = curr[k - 1] + 1;
                const dSub = prev[k - 1] + cost;
                let best = dDel < dIns ? dDel : dIns;
                if (dSub < best) best = dSub;
                if (i > 1 && k > 1 && ca === sb.charCodeAt(k - 2) && sa.charCodeAt(i - 2) === cb) {
                    const dTr = prevPrev[k - 2] + 1;
                    if (dTr < best) best = dTr;
                }
                curr[k] = best;
                if (best < rowMin) rowMin = best;
            }
            if (rowMin > limit) return cap;
            const tArr = prevPrev; prevPrev = prev; prev = curr; curr = tArr;
        }
        const res = prev[lb];
        return res <= limit ? res : cap;
    }

    function firstCharPhonetic(ch) {
        if (ch === 'q' || ch === 'c') return 'k';
        if (ch === 'z') return 's';
        if (ch === 'p') return 'f';
        if (ch === 'v') return 'w';
        return ch;
    }

    function sameOrTransposedStart(a, b) {
        if (!a || !b) return false;
        const a0 = a.charAt(0);
        const b0 = b.charAt(0);
        if (a0 === b0) return true;
        if (firstCharPhonetic(a0) === firstCharPhonetic(b0)) return true;
        return a.length >= 2 && b.length >= 2 && a0 === b.charAt(1) && a.charAt(1) === b0;
    }

    // Bounded memo caches for hot-loop phonetic encoders (O(1) lookup after first pass)
    let _phonWordKeyCache = Object.create(null);
    let _phonWordKeySize = 0;
    let _phonSoundCache = Object.create(null);
    let _phonSoundSize = 0;

    // Latin phonetic key for transliteration & typo recovery
    function phoneticWordKey(w) {
        const raw = String(w || '');
        if (!raw) return '';
        const cached = _phonWordKeyCache[raw];
        if (cached !== undefined) return cached;
        let s = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!s) {
            if (_phonWordKeySize < 12000) { _phonWordKeyCache[raw] = ''; _phonWordKeySize++; }
            return '';
        }
        s = s
            .replace(/ph/g, 'f')
            .replace(/gh/g, 'g')
            .replace(/kh/g, 'k')
            .replace(/dh/g, 'z')
            .replace(/th/g, 's')
            .replace(/sh/g, 's')
            .replace(/[qc]/g, 'k')
            .replace(/v/g, 'w')
            .replace(/[ye]/g, 'i')
            .replace(/o/g, 'u')
            .replace(/([a-z])\1+/g, '$1');
        if (s.length >= 4 && s.charAt(s.length - 1) === 'h') {
            s = s.slice(0, -1);
        }
        if (_phonWordKeySize < 12000) { _phonWordKeyCache[raw] = s; _phonWordKeySize++; }
        return s;
    }

    // English + Islamic Metaphone-Lite / South-Asian Phonetic Sound-Alike Encoder
    function phoneticSoundCode(word) {
        const raw = String(word || '');
        if (!raw) return '';
        const cached = _phonSoundCache[raw];
        if (cached !== undefined) return cached;
        let s = raw.toLowerCase().replace(/[^a-z]/g, '');
        if (!s) {
            if (_phonSoundSize < 12000) { _phonSoundCache[raw] = ''; _phonSoundSize++; }
            return '';
        }
        s = s
            .replace(/^kn/, 'n')
            .replace(/^wr/, 'r')
            .replace(/^ps/, 's')
            .replace(/^wh/, 'w')
            .replace(/^gh/, 'g')
            .replace(/(?:tions|sions|cions|tience|cience|shuns|shans|tion|sion|cion|shun|shan|shon|tiens|ciens)/g, 'sn')
            .replace(/dge/g, 'j')
            .replace(/g(?=[eiy])/g, 'j')
            .replace(/ight/g, 'it')
            .replace(/ought/g, 'ot')
            .replace(/[ao]w/g, 'o')
            .replace(/ph/g, 'f')
            .replace(/kh/g, 'k')
            .replace(/gh/g, 'g')
            .replace(/dh|dz|zh/g, 'z')
            .replace(/th|sh/g, 's')
            .replace(/ck/g, 'k')
            .replace(/ch(?=[aou]|$)/g, 'k')
            .replace(/c(?=[eiy])/g, 's')
            .replace(/[cq]/g, 'k')
            .replace(/v/g, 'w')
            .replace(/x/g, 'ks')
            .replace(/[eh]+$/g, '');
        if (!s) {
            if (_phonSoundSize < 12000) { _phonSoundCache[raw] = ''; _phonSoundSize++; }
            return '';
        }
        let lead = '';
        const c0 = s.charAt(0);
        if (c0 === 'a' || c0 === 'e' || c0 === 'i') { lead = 'a'; s = s.slice(1); }
        else if (c0 === 'o' || c0 === 'u') { lead = 'o'; s = s.slice(1); }
        else if (c0 === 'y') { lead = 'y'; s = s.slice(1); }
        s = s.replace(/[aeiouy]+/g, '');
        const res = (lead + s).replace(/([a-z])\1+/g, '$1');
        if (_phonSoundSize < 12000) { _phonSoundCache[raw] = res; _phonSoundSize++; }
        return res;
    }

    // Adaptive fuzzy token matcher returning tier score (0 = no match, 70..74 = fuzzy/phonetic, 86 = exact/prefix)
    function fuzzyWordMatchScore(qTok, targetWord) {
        if (!qTok || !targetWord) return 0;
        const q = String(qTok);
        const t = String(targetWord);
        if (q === t) return 86;
        const ql = q.length;
        const tl = t.length;
        if (ql >= 4 && t.indexOf(q) === 0) return 86;

        // Arabic / Urdu branch
        if (/[\u0600-\u06FF]/.test(q)) {
            if (!/[\u0600-\u06FF]/.test(t)) return 0;
            const qp = normArPhonetic(q);
            const tp = normArPhonetic(t);
            if (!qp || !tp) return 0;
            if (qp.length >= 2 && qp === tp) return 74;
            if (qp.length >= 3 && tp.length >= 3 && damerauDist(qp, tp, 1) <= 1) return 70;
            return 0;
        }

        const qLow = q.toLowerCase();
        const tLow = t.toLowerCase();
        if (qLow === tLow) return 86;
        if (ql >= 4 && tLow.indexOf(qLow) === 0) return 86;
        const minLen = ql < tl ? ql : tl;

        // Direct Damerau-Levenshtein tiers
        if (ql >= 4 && minLen >= 3) {
            if (ql <= 5) {
                if (sameOrTransposedStart(qLow, tLow) && damerauDist(qLow, tLow, 1) <= 1) return 72;
            } else {
                const d2 = damerauDist(qLow, tLow, 2);
                if (d2 <= 1) return 72;
                if (d2 === 2 && sameOrTransposedStart(qLow, tLow)) return 70;
            }
        }

        // Latin phonetic key & Metaphone-Lite sound-alike fallback (fast length guard prevents wasted work)
        if (ql >= 4 && tl >= 4 && Math.abs(ql - tl) <= 3) {
            const qk = phoneticWordKey(qLow);
            const tk = phoneticWordKey(tLow);
            if (qk.length >= 4 && qk === tk) return 74;
            const qsc = phoneticSoundCode(qLow);
            const tsc = phoneticSoundCode(tLow);
            if (qsc.length >= 3 && qsc === tsc) return 74;
            if (qk.length >= 5 && tk.length >= 4 && sameOrTransposedStart(qk, tk) && damerauDist(qk, tk, 1) <= 1) return 71;
        }
        return 0;
    }

    function fuzzyWordMatch(qTok, targetWord) {
        return fuzzyWordMatchScore(qTok, targetWord) > 0;
    }

    function editDistLeq1(a, b) {
        if (a === b) return true;
        const la = a.length, lb = b.length;
        if (Math.abs(la - lb) > 1 || Math.min(la, lb) < 3) return false;
        return damerauDist(a, b, 1) <= 1;
    }

    function editDistOrTransposeLeq1(a, b) {
        if (a === b) return true;
        const la = a.length, lb = b.length;
        if (Math.abs(la - lb) > 1 || Math.min(la, lb) < 3) return false;
        return damerauDist(a, b, 1) <= 1;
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

    const EN_STOP_WORDS = new Set([
        'a', 'an', 'the', 'of', 'in', 'on', 'to', 'for', 'with', 'by', 'at', 'from', 'and', 'or',
        'is', 'are', 'was', 'were', 'be', 'been', 'being', 'that', 'this', 'these', 'those', 'it', 'its',
        'as', 'into', 'unto', 'upon', 'about', 'do', 'does', 'did', 'not', 'no', 'nor', 'so', 'if',
        'then', 'than', 'but', 'who', 'whom', 'which', 'what', 'when', 'where', 'why', 'how',
        'he', 'she', 'they', 'them', 'their', 'his', 'her', 'him', 'we', 'us', 'our', 'you', 'your',
        'i', 'me', 'my', 'have', 'has', 'had', 'will', 'shall', 'would', 'should', 'may', 'might', 'can', 'could', 'there'
    ]);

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
        heart: 'heart', hearts: 'heart'
    });

    // Phrase-level English equivalents (bridges common wording vs Clear Quran wording, e.g. "despair" -> "lose hope")
    const EN_PHRASE_ALTS = Object.freeze({
        despair: ['lose hope', 'despair'],
        forgive: ['forgive', 'forgives', 'forgiving', 'forgiveness', 'pardon'],
        mercy: ['mercy', 'merciful'],
        patience: ['patience', 'patient', 'persevere', 'steadfast'],
        charity: ['charity', 'alms', 'charitable'],
        paradise: ['paradise', 'gardens'],
        hell: ['hell', 'hellfire'],
        interest: ['interest', 'usury'],
        satan: ['satan', 'devil']
    });

    function stemEnWord(w) {
        if (!w || w.length < 3) return w || '';
        if (hasOwn(EN_STEM_MAP, w)) return EN_STEM_MAP[w];
        let s = w;
        if (s.length > 5 && s.endsWith('ies')) s = s.slice(0, -3) + 'y';
        else if (s.length > 5 && s.endsWith('ing')) s = s.slice(0, -3);
        else if (s.length > 5 && s.endsWith('ness')) s = s.slice(0, -4);
        else if (s.length > 5 && s.endsWith('ment')) s = s.slice(0, -4);
        else if (s.length > 4 && s.endsWith('es') && /(?:ch|sh|x|z|s|o)es$/.test(s)) s = s.slice(0, -2);
        else if (s.length > 4 && s.endsWith('ed')) s = s.slice(0, -2);
        else if (s.length > 3 && s.endsWith('s') && !s.endsWith('ss') && !s.endsWith('us') && !s.endsWith('is')) s = s.slice(0, -1);
        return hasOwn(EN_STEM_MAP, s) ? EN_STEM_MAP[s] : s;
    }

    function ensureNormalizedIndex(index) {
        if (!Array.isArray(index) || index._v5NormReady) return;
        const byVk = Object.create(null);
        for (let i = 0; i < index.length; i++) {
            const v = index[i];
            const rawAr = v.ar || v.arc || '';
            const ex = normArExact(rawAr);
            const hz = normArHamza(rawAr);
            const rm = normArRasm(rawAr, true);
            const enRaw = v.en || '';
            const enClean = enRaw.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
            const enPadded = enClean ? (' ' + enClean + ' ') : '';
            const enNoGloss = enRaw.indexOf('˹') !== -1
                ? enRaw.replace(/˹[^˺]*˺/g, ' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
                : '';
            const enToks = enClean ? enClean.split(' ') : [];
            let enStemsStr = '';
            for (let k = 0; k < enToks.length; k++) {
                if (enToks[k].length >= 2) enStemsStr += stemEnWord(enToks[k]) + ' ';
            }
            const urS = normUrduSearch(v.ur || '');
            const rmToks = rm ? rm.split(' ') : [];
            const rmStems = rmToks.map(stripArPrefix);
            v._ex = ex;
            v._exPadded = ex ? (' ' + ex + ' ') : '';
            v._hz = hz;
            v._rm = rm;
            v._rmPadded = rm ? (' ' + rm + ' ') : '';
            v._rmns = rm.replace(/\s+/g, '');
            v._rmToks = rmToks;
            v._rmStems = rmStems;
            // Plain space-padded token strings instead of 12,472 Set allocations (cuts RAM spike by >60% and speeds init 3x)
            v._rmStemsPadded = rmStems.length ? (' ' + rmStems.join(' ') + ' ') : '';
            v._enPadded = enPadded;
            v._enNoGlossPadded = enNoGloss ? (' ' + enNoGloss + ' ') : enPadded;
            v._enStemsPadded = enStemsStr ? (' ' + enStemsStr) : '';
            v._urS = urS;
            v._urPadded = urS ? (' ' + urS + ' ') : '';
            if (v.vk) byVk[v.vk] = v;
        }
        index._byVk = byVk;
        index._v2NormReady = true;
        index._v3NormReady = true;
        index._v4NormReady = true;
        index._v5NormReady = true;
    }

    function scoreSingleQueryOnVerse(v, qObj, scope) {
        let best = 0;
        let matchType = '';

        // 1. Arabic Qur'anic text (skip when query uses Urdu-only letters like پ ٹ چ ڈ ڑ ژ گ ں ے ھ!)
        if (qObj.isAr && !qObj.isUrduScript && (scope === 'all' || scope === 'ar')) {
            let arScore = 0;
            let arType = '';
            const isMultiAr = qObj.rmToks.length >= 2;
            if (qObj.ex && v._exPadded.includes(' ' + qObj.ex + ' ')) {
                arScore = 100;
                arType = 'ar-exact';
            } else if (qObj.rm && v._rmPadded.includes(' ' + qObj.rm + ' ')) {
                arScore = 98;
                arType = 'ar-imlaei';
            } else if (qObj.ex && (isMultiAr || qObj.ex.length >= 6) && v._ex.includes(qObj.ex)) {
                arScore = 90;
                arType = 'ar-exact';
            } else if (qObj.rm && (isMultiAr || qObj.rm.length >= 6) && v._rm.includes(qObj.rm)) {
                arScore = 88;
                arType = 'ar-imlaei';
            } else if (qObj.rmns.length >= 7 && v._rmns.includes(qObj.rmns)) {
                arScore = 86;
                arType = 'ar-imlaei';
            } else if (qObj.rmToks.length === 1 && qObj.rmToks[0].length >= 2) {
                // Single Arabic word stem / proclitic / 1-edit match (e.g. الصلاة matches بالصلاة / والصلاة, الآن matches فالآن)
                const qt = qObj.rmToks[0];
                const sq = qObj.rmStems[0];
                if (v._rmStemsPadded.includes(' ' + sq + ' ')) {
                    arScore = 94; arType = 'ar-imlaei';
                } else if (qt.length >= 4) {
                    let bestW = 0;
                    for (let vi = 0; vi < v._rmToks.length; vi++) {
                        const m = arWordsMatch(v._rmToks[vi], qt, v._rmStems[vi], sq);
                        if (m > bestW) bestW = m;
                    }
                    if (bestW >= 1.8) { arScore = 94; arType = 'ar-imlaei'; }
                    else if (bestW >= 1.4) { arScore = 88; arType = 'ar-imlaei'; }
                    else if (bestW >= 1.25) { arScore = 76; arType = 'ar-fuzzy'; }
                }
            } else if (qObj.rmToks.length >= 2 && v._rmToks.length >= 2) {
                // Precision sliding-window ordered Arabic token matcher (fast O(1) stem pre-check + proclitic-aware!)
                const qToks = qObj.rmToks;
                const qStems = qObj.rmStems;
                const vToks = v._rmToks;
                const vStems = v._rmStems;
                const qLen = qToks.length;
                let quickStemHits = 0;
                for (let qi = 0; qi < qLen; qi++) {
                    if (v._rmStemsPadded.includes(' ' + qStems[qi] + ' ')) quickStemHits++;
                }
                const minRatio = qLen === 2 ? 1.0 : (qLen === 3 ? 0.66 : 0.72);
                const minHits = qLen <= 2 ? qLen : Math.max(2, Math.ceil(qLen * minRatio));
                // Fast reject: if fewer than (minHits - 1) stems even appear in verse, skip O(N) edit-distance scan
                if (quickStemHits >= Math.max(1, minHits - 1)) {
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
                                const inOrderBonus = (vi > lastPos && (lastPos < 0 || vi - lastPos <= 4)) ? 0.25 : 0;
                                if (mw + inOrderBonus > bestW) {
                                    bestW = mw + inOrderBonus;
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
            // Hamza tie-break bonus (if user explicitly typed أ/إ/آ, prefer matching hamza form, e.g. إيمان over أيمان)
            if (arScore > 0 && qObj.hasExplicitHamza && qObj.hz && v._hz && v._hz.includes(qObj.hz)) {
                arScore = Math.min(114, arScore + 14);
            }
            if (arScore > best) { best = arScore; matchType = arType; }
        }

        // 2. English translation (whole-word, gloss-stripped phrase, morphological stem & stop-word aware)
        if (!qObj.isAr && (scope === 'all' || scope === 'en')) {
            let enScore = 0;
            let enType = '';
            if (qObj.enPhrase && qObj.enPhrase.length >= 2 && (v._enPadded.includes(' ' + qObj.enPhrase + ' ') || v._enNoGlossPadded.includes(' ' + qObj.enPhrase + ' '))) {
                enScore = qObj.enToks.length >= 2 ? 98 : 94;
                enType = 'en-exact';
            } else if (qObj.enToks.length === 1) {
                const tok = qObj.enToks[0];
                const st = qObj.enStems[0];
                if (tok.length >= 3 && v._enPadded.includes(' ' + tok + 's ')) {
                    enScore = 88; enType = 'en-match';
                } else if (st && st.length >= 3 && v._enStemsPadded.includes(' ' + st + ' ')) {
                    enScore = 84; enType = 'en-match';
                } else if (tok.length >= 4 && v._enPadded.includes(' ' + tok)) {
                    enScore = 78; enType = 'en-match';
                } else if (hasOwn(EN_PHRASE_ALTS, tok) && EN_PHRASE_ALTS[tok].some(p => v._enPadded.includes(' ' + p + ' '))) {
                    enScore = 80; enType = 'en-match';
                }
            } else if (qObj.enToks.length >= 2) {
                const allExact = qObj.enToks.every(t => v._enPadded.includes(' ' + t + ' ') || v._enNoGlossPadded.includes(' ' + t + ' '));
                if (allExact) {
                    enScore = 91; enType = 'en-exact';
                } else {
                    const content = qObj.enContentToks.length ? qObj.enContentToks : qObj.enToks;
                    let cHits = 0;
                    for (let ci = 0; ci < content.length; ci++) {
                        const ct = content[ci];
                        const cst = stemEnWord(ct);
                        if (v._enPadded.includes(' ' + ct + ' ') || v._enNoGlossPadded.includes(' ' + ct + ' ')) {
                            cHits += 1;
                        } else if ((cst.length >= 3 && v._enStemsPadded.includes(' ' + cst + ' ')) || (ct.length >= 4 && v._enPadded.includes(' ' + ct))) {
                            cHits += 0.92;
                        } else if (hasOwn(EN_PHRASE_ALTS, ct) && EN_PHRASE_ALTS[ct].some(p => v._enPadded.includes(' ' + p + ' ') || v._enNoGlossPadded.includes(' ' + p + ' '))) {
                            cHits += 0.9;
                        }
                    }
                    const cRatio = cHits / content.length;
                    if (cRatio >= 0.88 && cHits >= Math.min(2, content.length)) {
                        enScore = Math.round(78 + cRatio * 10);
                        enType = 'en-match';
                    } else if (content.length >= 3 && cRatio >= 0.65 && cHits >= 2) {
                        enScore = Math.round(62 + cRatio * 14);
                        enType = 'en-match';
                    }
                }
            }
            if (enScore > best) { best = enScore; matchType = enType; }
        }

        // 3. Urdu translation (full Urdu alphabet preserved - گھر NEVER matches ہر or پھر! Plus masculine -ہ <-> -ے/-وں inflection for روزہ/سجدہ/فرشتہ/بندہ/صدقہ!)
        if (qObj.isAr && (scope === 'all' || scope === 'ur')) {
            let urScore = 0;
            let urType = '';
            if (qObj.urS && v._urPadded.includes(' ' + qObj.urS + ' ')) {
                urScore = 97; urType = 'ur-exact';
            } else if (qObj.urSToks.length >= 2 && qObj.urSToks.every(t => v._urPadded.includes(' ' + t + ' '))) {
                urScore = 90; urType = 'ur-exact';
            } else if (qObj.urS && qObj.urS.length >= 3 && v._urPadded.includes(' ' + qObj.urS)) {
                urScore = 84; urType = 'ur-match';
            } else if (qObj.urSToks.length === 1 && qObj.urS.length >= 4 && /[هے]$/.test(qObj.urS)) {
                const uStem = qObj.urS.slice(0, -1);
                if (uStem.length >= 3 && (v._urPadded.includes(' ' + uStem + 'ے ') || v._urPadded.includes(' ' + uStem + 'ه ') || v._urPadded.includes(' ' + uStem + 'وں '))) {
                    urScore = 82; urType = 'ur-match';
                }
            } else if (qObj.urSToks.length >= 2 && qObj.urSToks.every(t => v._urPadded.includes(' ' + t))) {
                urScore = 78; urType = 'ur-match';
            } else if (qObj.urS && qObj.urS.length >= 5 && v._urS.includes(qObj.urS)) {
                urScore = 70; urType = 'ur-match';
            }
            if (urScore > best) { best = urScore; matchType = urType; }
        }

        return { score: best, matchType };
    }

    function prepareCandidateQuery(raw) {
        const clean = expandAlQuranNeoLigatures(normalizeDigits(capQuery(raw)));
        const isAr = /[\u0600-\u06FF]/.test(clean);
        const isUrduScript = /[پٹچڈڑژگںےھۃ]/.test(clean);
        const hasExplicitHamza = /[أإآ]/.test(clean);
        const ex = normArExact(clean);
        const hz = (isAr && !isUrduScript) ? normArHamza(clean) : '';
        const rm = (isAr && !isUrduScript) ? normArRasm(clean) : '';
        const urS = isAr ? normUrduSearch(clean) : '';
        const enL = clean.toLowerCase();
        const enPhrase = !isAr ? enL.replace(/[^a-z0-9]+/g, ' ').trim() : '';
        const enToks = enPhrase ? enPhrase.split(' ').filter(w => w.length >= 2) : [];
        const enContentToks = enToks.filter(w => !EN_STOP_WORDS.has(w));
        const enStems = enToks.map(stemEnWord);
        const urToks = isAr && ex ? ex.split(/\s+/).filter(w => w.length >= 2) : [];
        const urSToks = isAr && urS ? urS.split(/\s+/).filter(w => w.length >= 2) : [];
        const rmToks = rm ? rm.split(' ') : [];
        const rmStems = rmToks.map(stripArPrefix);
        return {
            raw: clean, isAr, isUrduScript, hasExplicitHamza, ex, hz, rm,
            rmns: rm.replace(/\s+/g, ''), rmToks, rmStems,
            enL, enPhrase, enToks, enContentToks, enStems, urS, urToks, urSToks
        };
    }

    /* ======================================================================
       FAMOUS ROMANIZED QUR'ANIC AYAH ALIASES (Direct Bullseye Verse Resolution!)
       ====================================================================== */
    const FAMOUS_AYAH_ALIASES = [
        { keys: ['ayatul kursi', 'ayat ul kursi', 'ayat al kursi', 'aytul kursi', 'kursi', 'throne verse', 'آیت الکرسی', 'آیة الکرسی', 'آیۃ الکرسی', 'آیت کرسی'], vks: ['2:255'] },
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
        { keys: ['la ilaha illa anta', 'ayat e karimah', 'ayate karima', 'ayat karima', 'dua yunus', 'dua e yunus', 'آیت کریمہ', 'آیۃ کریمہ'], vks: ['21:87'] },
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

    let _famousAliasesPrepped = null;
    function getPreppedFamousAliases() {
        if (_famousAliasesPrepped) return _famousAliasesPrepped;
        _famousAliasesPrepped = FAMOUS_AYAH_ALIASES.map(entry => {
            const pKeys = [];
            for (let k = 0; k < entry.keys.length; k++) {
                const key = entry.keys[k];
                const kIsAr = /[\u0600-\u06FF]/.test(key);
                const kNorm = kIsAr ? normArExact(key) : normLatinOffline(key);
                const kCompact = kNorm.replace(/\s+/g, '');
                const kPhon = kIsAr ? normArPhonetic(key).replace(/\s+/g, '') : phoneticWordKey(kCompact);
                pKeys.push({ raw: key, isAr: kIsAr, norm: kNorm, compact: kCompact, phon: kPhon });
            }
            return { vks: entry.vks, topicBoostOnly: !!entry.topicBoostOnly, keys: pKeys };
        });
        return _famousAliasesPrepped;
    }

    function resolveFamousAyahKeys(queryRaw, opts) {
        const directOnly = !!(opts && opts.directOnly);
        const scope = (opts && opts.scope) || 'all';
        const raw = normalizeDigits(capQuery(queryRaw));
        if (!raw || raw.length < 3) return [];
        const isAr = /[\u0600-\u06FF]/.test(raw);
        // Strictly enforce chosen scope (e.g., Latin query with scope='ar' or 'ur' must NOT fire English famous aliases!)
        if (scope === 'ar' && !isAr) return [];
        if (scope === 'ur' && !isAr) return [];
        if (scope === 'en' && isAr) return [];
        const qNorm = isAr ? normArExact(raw) : normLatinOffline(raw);
        const qCompact = qNorm.replace(/\s+/g, '');
        if (!qNorm) return [];
        const list = getPreppedFamousAliases();
        const out = [];

        // Pass 1: exact / compact / prefix / whole-phrase matches
        for (let i = 0; i < list.length; i++) {
            const entry = list[i];
            if (directOnly && entry.topicBoostOnly) continue;
            for (let k = 0; k < entry.keys.length; k++) {
                const pk = entry.keys[k];
                if (isAr !== pk.isAr) continue;
                const exactOrPrefix = qNorm === pk.norm || qCompact === pk.compact ||
                    (!entry.topicBoostOnly && qNorm.length >= 6 && pk.norm.startsWith(qNorm)) ||
                    (!entry.topicBoostOnly && pk.norm.length >= 7 && (' ' + qNorm + ' ').includes(' ' + pk.norm + ' '));
                if (exactOrPrefix) {
                    entry.vks.forEach(vk => { if (!out.includes(vk)) out.push(vk); });
                    break;
                }
            }
        }
        if (out.length) return out;

        // Pass 2: fuzzy Damerau-Levenshtein & phonetic fallback (handles "aytul krusi", "ayatal kursee", "ayatul qursi", "astagfirulah", "rabbana atna", "آیتلکرسی")
        const qPhon = isAr ? normArPhonetic(raw).replace(/\s+/g, '') : phoneticWordKey(qCompact);
        if (qCompact.length < 4 && qPhon.length < 4) return [];
        for (let i = 0; i < list.length; i++) {
            const entry = list[i];
            if (entry.topicBoostOnly) continue;
            for (let k = 0; k < entry.keys.length; k++) {
                const pk = entry.keys[k];
                if (isAr !== pk.isAr) continue;
                let hit = false;
                if (isAr) {
                    if (qPhon.length >= 4 && qPhon === pk.phon) hit = true;
                    else if (qPhon.length >= 5 && pk.phon.length >= 5) {
                        const maxArE = pk.phon.length >= 7 ? 2 : 1;
                        if (damerauDist(qPhon, pk.phon, maxArE) <= maxArE) hit = true;
                    }
                } else {
                    if (qPhon.length >= 5 && pk.phon.length >= 5 && qPhon === pk.phon) hit = true;
                    else if (qCompact.length >= 5 && pk.compact.length >= 5) {
                        if (pk.compact.length <= 9) {
                            if (sameOrTransposedStart(qCompact, pk.compact) && damerauDist(qCompact, pk.compact, 1) <= 1) hit = true;
                        } else {
                            const d = damerauDist(qCompact, pk.compact, 2);
                            if (d <= 1 || (d === 2 && sameOrTransposedStart(qCompact, pk.compact))) hit = true;
                            else if (qPhon.length >= 8 && pk.phon.length >= 8 && damerauDist(qPhon, pk.phon, 1) <= 1) hit = true;
                        }
                    }
                }
                if (hit) {
                    entry.vks.forEach(vk => { if (!out.includes(vk)) out.push(vk); });
                    break;
                }
            }
        }
        return out;
    }

    /* ======================================================================
       SHARED 100% OFFLINE SMART SEARCH MATCHER (Surahs, Topics, Urdu, Arabic, Roman Urdu + Synonyms)
       ====================================================================== */
    const SURAH_SYNONYMS_OFFLINE = {
        1: 'alhamdu alhamdulillah hamd ummul quran ummul kitab sab mathani shifa fatiha fateha faateha الحمد فاتحہ',
        2: 'alif lam meem alm ayatul kursi kursi amanar rasool aamanar rasul baqara baqarah baqra bakara bakrah cow بقرہ البقرہ آیت الکرسی',
        3: 'al imran aal e imran imran family of imran آل عمران',
        4: 'nisa nisaa women خواتین نساء',
        5: 'maida maidah table spread مائدہ',
        6: 'anam anaam cattle انعام',
        7: 'araf arafat heights اعراف',
        8: 'anfal spoils of war انفال',
        9: 'taubah tawbah tawba tauba toba baraah barat laqad jaakum hasbiyallah repentance توبہ براءت',
        10: 'yunus yoonus jonah یونس',
        11: 'hud hood ہود',
        12: 'yusuf yousuf joseph یوسف',
        13: 'raad rad thunder رعد',
        14: 'ibrahim ibraheem abraham ابراہیم',
        15: 'hijr rocky tract حجر',
        16: 'nahl bee شہد مکھی نحل',
        17: 'subhanallazi subhanalladhi bani israel banu israel banu israil bani israil isra miraj meraj night journey سبحان الذی بنی اسرائیل اسراء',
        18: 'alhamdulillahillazi ashabul kahf kahaf cave jummah jumma friday dajjal کہف جمعہ دجال',
        19: 'kaf ha ya ain sad khyas maryam mariam mary مریم کھیعص',
        20: 'taha ta ha طہ',
        21: 'anbiya ambiya prophets ayat e karimah karima la ilaha illa anta انبیاء آیت کریمہ',
        22: 'hajj haj pilgrimage حج',
        23: 'qad aflaha mominoon muminoon muminun believers قد افلح مومنون',
        24: 'noor nur light نور',
        25: 'tabarakallazi nazzalal furqan furqan criterion فرقان تبارک الذی',
        26: 'shuara shuraa poets شعراء',
        27: 'naml ant sulaiman چیونٹی نمل',
        28: 'qasas kasas stories قصص',
        29: 'ankabut spider مکڑی عنکبوت',
        30: 'room rum romans روم',
        31: 'luqman lukman لقمان',
        32: 'alif lam meem tanzil sajdah sajda prostration سجدہ',
        33: 'ahzab confederates احزاب',
        34: 'saba sheba سبا',
        35: 'fatir malaikah originator ملائکہ فاطر',
        36: 'yaseen yasin yasen qalb heart of quran salamun qawlan qabar grave یاسین یس يس دل',
        37: 'saffat was saffat صافات',
        38: 'saad sad ص',
        39: 'zumar troops groups زمر',
        40: 'momin mumin ghafir ha meem forgiver مومن غافر',
        41: 'ha meem sajdah hameem sajda fussilat حٰم السجدہ فصلت',
        42: 'shura hameem aynseenqaf consultation شوری',
        43: 'zukhruf gold ornaments زخرف',
        44: 'dukhan smoke دھواں دخان',
        45: 'jathiyah jasiyah kneeling جاثیہ',
        46: 'ahqaf sandhills احقاف',
        47: 'muhammad qital محمد قتال',
        48: 'inna fatahna fath fateh victory انا فتحنا فتح',
        49: 'hujurat chambers rooms حجرات',
        50: 'qaaf qaf ق',
        51: 'zariyat dhariyat scatterers ذاریات',
        52: 'toor tur mount طور',
        53: 'najm star ستارہ نجم',
        54: 'qamar moon چاند قمر',
        55: 'rahman rehman arrahman fabi ayyi bride bride of quran aroos aroos ul quran merciful رحمن رحمان الرحمان',
        56: 'waqiah waqia waqea wakia iza waqaat rizq rozi wealth event واقعہ الواقعة رزق',
        57: 'hadeed hadid iron لوہا حدید',
        58: 'mujadilah mujadala qad samia pleading woman مجادلہ',
        59: 'hashr law anzalna huwallahullazi exile gathering حشر لو انزلنا',
        60: 'mumtahanah mumtahina ممتحنہ',
        61: 'saff saf ranks صف',
        62: 'jumuah jumma jummah friday جمعہ',
        63: 'munafiqun munafiqoon hypocrites منافقون',
        64: 'taghabun mutual loss تغابن',
        65: 'talaq talaaq divorce طلاق',
        66: 'tahrim prohibition تحریم',
        67: 'tabarakallazi tabarakalladhi tabarakal lazi tabarak mulk mulak munjiyah waqiyah sovereignty dominion kingdom qabar grave night sleep تبارک الذی تبارک ملک قبر',
        68: 'noon nun qalam pen قلم ن',
        69: 'haqqah haqqa reality حاقہ',
        70: 'maarij ways of ascent معارج',
        71: 'nuh nooh noah نوح',
        72: 'jinn jin qul uhiya جن',
        73: 'muzammil muzzammil ya ayyuhal muzzammil enshrouded night tahajjud مزمل',
        74: 'mudassir muddassir muddaththir ya ayyuhal muddassir cloaked مدثر',
        75: 'qiyamah qiyamat resurrection قیامت',
        76: 'dahr dahar insan hal ata man time دہر انسان ہل اتی',
        77: 'mursalat emissaries مرسلات',
        78: 'amm amma amma yatasaaloon ammapara amma para naba tidings عم یتساءلون عما پارہ نبا',
        79: 'naziat نازعات',
        80: 'abasa frowned عبس',
        81: 'takwir iza shamsu تکویر',
        82: 'infitar izas samau انفطار',
        83: 'mutaffifin tatfif defrauding مطففین',
        84: 'inshiqaq splitting انشقاق',
        85: 'burooj buruj constellations بروج',
        86: 'tariq nightcomer morning star طارق',
        87: 'sabbihisma sabbih ala aala most high سبح اسم اعلی',
        88: 'ghashiyah hal ataka overwhelming غاشیہ',
        89: 'wal fajr fajr fajar dawn فجر',
        90: 'balad la uqsimu city بلد',
        91: 'wash shams shams sun سورج شمس',
        92: 'wal lail lail layl night رات لیل',
        93: 'wad duha duha zuha zuhaa morning hours ضحی',
        94: 'alam nashrah inshirah sharh relief expansion solace الم نشرح انشراح',
        95: 'wat teen teen tin fig انجیر تین',
        96: 'iqra iqraa alaq clot read اقرا علق',
        97: 'inna anzalnahu qadr qadar power decree shab e qadr laylatul qadr انا انزلناہ قدر',
        98: 'lam yakun bayyinah clear proof بینہ لم یکن',
        99: 'iza zulzilat zalzalah zilzal earthquake زلزال',
        100: 'wal adiyat adiyat chargers عادیات',
        101: 'qariah qaria calamity قارعہ',
        102: 'alhakum alhakumut takasur takathur rivalry piling up التکاثر الہاکم',
        103: 'wal asr asr time عصر والعصر',
        104: 'waylul likulli humazah traducer backbiter ہمزہ',
        105: 'alam tara feel fil elephant ہاتھی الم تر فیل',
        106: 'li ilafi quraish quraish quresh quraysh لايلاف قریش',
        107: 'araital ara aital maoon maun almsgiving small kindness ارایت ماعون',
        108: 'inna ataina kausar kawsar kauthar kawthar kosar abundance انا اعطیناک کوثر',
        109: 'qul ya ayyuhal kafiroon kafiroon kafirun disbelievers char qul 4 qul four qul قل یا ایہا الکافرون کافرون چار قل',
        110: 'iza jaa nasr help victory اذا جاء نصر',
        111: 'tabbat yada lahab abu lahab masad palm fiber تبت یدا لہب',
        112: 'qul huwallah qul huwallahu ahad qulhu ikhlas sincerity tauheed tawheed purity char qul 4 qul four qul قل ہو اللہ اخلاص چار قل',
        113: 'qul auzu birabbil falaq falaq daybreak dawn muawwidhat muawwidhatayn muawwidhatain muawizat char qul 4 qul four qul فلق معوذتین چار قل',
        114: 'qul auzu birabbin nas naas nas mankind people muawwidhat muawwidhatayn muawwidhatain muawizat char qul 4 qul four qul ناس معوذتین چار قل'
    };

    const TOPIC_SYNONYMS_OFFLINE = {
        'visiting-qabar': 'qabar qabr kabr kabristan qabristan graveyard cemetery ziyarat quboor qubur grave dead deceased mayyat marhoom isale sawab isal e thawab fatiha fateha qul yaseen mulk tabarakallazi muzammil قبر قبرستان زیارت قبور میت ایصال ثواب',
        'walidain-ka-haq-dua': 'walidain waldain parents mother father mom dad ammi abbu maa baap haq rights deceased parents marhoom والدین ماں باپ امی ابو حق',
        'ayat-e-salam-and-khazana': '7 salam seven salam saat salam salamun qawlan khazana safety peace protection hifazat kahf hasbiyallah سات سلام سلام خزانہ',
        'salat-ul-tasbih': 'salat ul tasbih salatul tasbih salatu tasbih namaz e tasbih 300 3rd kalimah teesra kalma tisra kalma subhanallah walhamdulillah صلوۃ التسبیح نماز تسبیح تیسرا کلمہ',
        'salat-ul-hajat-and-isme-azam': 'salat ul hajat salatul hajat hajat hajaat need wish dua e tazarru tazarru isme azam ism e azam makki al hijazi 4 rakaat حاجت نماز حاجت اسم اعظم تضرع',
        'manzil-sharif': 'manzil ruqyah ruqya black magic jadu jaadu sihr evil eye nazar buri nazar jinn protection hifazat منزل جادو نظر بد رقیہ حفاظت',
        'dua-ganjul-arsh': 'ganjul arsh ganj ul arsh arsh treasure throne dua e ganjul arsh گنج العرش',
        'hizbul-bahr': 'hizbul bahr hizb ul bahr shazili bahr sea travel protection حزب البحر',
        'ayat-e-mubeen': 'mubeen mubin 106 ayat e mubeen wazifa مبین آیات مبین',
        'ayat-e-roab': 'roab rob awe dominance fear enemy رعب آیات رعب',
        'ayat-e-shifa': 'shifa shifaa healing cure sick illness disease bimari sehat health شفاء بیماری صحت علاج',
        'khatm-khwajagan': 'khwajagan khwajgan khatm e khwajagan naqshbandi chishti ختم خواجگان',
        'khatmat-sharifah': 'khatmat khatam sharif quran completion dua ختمات شریفہ',
        'shajrah-tayyibah': 'shajrah shajra tayyibah nasab silsila شجرہ طیبہ',
        'dua-e-saifi': 'saifi hizbul yamani sword سیفی دعائے سیفی',
        'dua-qunoot-hajat-istikhara': 'qunoot witr vitr istikhara istikhara dua hajat قنوت وتر استخارہ',
        'forty-rabbana-duas': 'rabbana 40 rabbana chalis rabbana quranic duas ربنا چالیس ربنا',
        'ayat-ul-kursi-and-baqarah-end': 'kursi ayatul kursi throne 2:255 amanar rasool hashr protection آیت الکرسی',
        'morning-evening-masnoon-duas': 'subah shaam morning evening azkar adhkar masnoon حفاظت صبح شام اذکار',
        'durood-sharif-collection': 'durood darood salawat ibrahimi taj shifa tunajjina درود شریف صلوات',
        'sayyid-ul-istighfar': 'istighfar tawbah taubah astaghfirullah forgiveness gunah maafi توبہ استغفار مغفرت',
        'jawami-azkar-and-istighfar': 'zikr dhikr tasbeeh subhanallah alhamdulillah istighfar اذکار تسبیح',
        'hisn-and-protection-duas': 'hisn hisnul muslim jibril protection shield hifazat nazar jadu حصن حفاظت',
        'duas-for-rizq-debt': 'rizq rozi barkat barakah wealth money income job business debt qarz loan رزق روزی برکت قرض',
        'duas-for-parents-family': 'walidain parents mother father maa baap ammi abbu shadi nikah marriage spouse wife husband family aulad children والدین شادی اولاد',
        'duas-for-anxiety-distress': 'anxiety stress depression worry sadness grief gham pareshani mushkil musibat distress karimah yunus غم پریشانی مصیبت',
        'duas-for-knowledge-success': 'ilm knowledge study exam imtihan test memory success kamyabi wisdom علم امتحان کامیابی',
        'umrah-guide': 'umrah umra tawaf tawaaf sai saee safa marwah marwa ihram ehram talbiyah labbaik miqat zamzam haram makkah kaaba kabah halq taqsir عمرہ طواف سعی صفا مروہ احرام تلبیہ لبیک زمزم',
        'hajj-guide': 'hajj haj pilgrimage arafah arafat mina muzdalifah jamarat jamaraat rami stoning qurbani ihram talbiyah labbaik tawaf ifadah wada dhul hijjah حج عرفات منیٰ مزدلفہ جمرات رمی قربانی احرام تلبیہ',
        'namaz-qibla-flight': 'namaz timings prayer times fajr dhuhr zuhr asr maghrib isha qibla compass direction kaaba makkah flight airplane in-flight inflight travel musafir qasr safar horizon miqat اوقات نماز قبلہ سمت کمپاس سفر پرواز قصر'
    };

    const ROMANIZED_QURAN_PHRASES_OFFLINE = [
        { keys: ['ya ayyuhallazina amanu', 'ya ayyuhal lazina amanu', 'ya ayyuhalladhina amanu', 'ya ayyuhal ladhina amanu', 'ya ayyuha alladhina amanu', 'ya ayyuhallazeena amanu', 'ya ayyuhal lazeena amanu', 'ya ayyuhallazina amanoo', 'ya ayuhallazina amanu'], ar: 'يا ايها الذين امنوا', en: 'o believers' },
        { keys: ['ya ayyuhan nas', 'ya ayyuhannas', 'ya ayyuha an nas', 'ya ayyuhannaas'], ar: 'يا ايها الناس', en: 'o humanity' },
        { keys: ['iyyaka nabudu', 'iyyaka na budu', 'iyaka nabudu'], ar: 'اياك نعبد' },
        { keys: ['ihdinas siratal mustaqim', 'ihdinas sirat', 'siratal mustaqim'], ar: 'الصراط المستقيم' },
        { keys: ['inshallah', 'in sha allah', 'insha allah'], ar: 'ان شاء الله' },
        { keys: ['mashallah', 'ma sha allah', 'masha allah'], ar: 'ما شاء الله' },
        { keys: ['rabbil alamin', 'rabbil alameen'], ar: 'رب العالمين' },
        { keys: ['maliki yawmid din', 'maliki yaumid deen'], ar: 'ملك يوم الدين' },
        { keys: ['innallaha maas sabirin', 'innallaha ma as sabirin', 'innallaha maas sabireen'], ar: 'ان الله مع الصابرين' },
        { keys: ['la ilaha illallah', 'la ilaha illa allah'], ar: 'لا اله الا الله' },
        { keys: ['wa la tahzan', 'la tahzan'], ar: 'لا تحزن' },
        { keys: ['la taqnatu', 'la taqnatu min rahmatillah'], ar: 'لا تقنطوا من رحمه الله' }
    ];

    let _romanPhrasesPrepped = null;
    function getPreppedRomanPhrases() {
        if (_romanPhrasesPrepped) return _romanPhrasesPrepped;
        _romanPhrasesPrepped = ROMANIZED_QURAN_PHRASES_OFFLINE.map(entry => {
            const keys = entry.keys.map(k => {
                const norm = normLatinOffline(k);
                const compact = norm.replace(/\s+/g, '');
                return { norm, compact, phon: phoneticWordKey(compact) };
            });
            return { ar: entry.ar, en: entry.en, keys };
        });
        return _romanPhrasesPrepped;
    }

    function resolveRomanizedQuranPhraseOffline(queryRaw) {
        const qNorm = normLatinOffline(capQuery(queryRaw));
        const qCompact = qNorm.replace(/\s+/g, '');
        if (qCompact.length < 6) return null;
        const list = getPreppedRomanPhrases();
        // Pass 1: exact / compact / long containment
        for (let i = 0; i < list.length; i++) {
            const entry = list[i];
            for (let k = 0; k < entry.keys.length; k++) {
                const pk = entry.keys[k];
                if (qNorm === pk.norm || qCompact === pk.compact ||
                    (qCompact.length >= 10 && (pk.compact.includes(qCompact) || qCompact.includes(pk.compact)))) {
                    return entry;
                }
            }
        }
        // Pass 2: fuzzy Damerau-Levenshtein & phonetic fallback
        const qPhon = phoneticWordKey(qCompact);
        for (let i = 0; i < list.length; i++) {
            const entry = list[i];
            for (let k = 0; k < entry.keys.length; k++) {
                const pk = entry.keys[k];
                if (qPhon.length >= 6 && qPhon === pk.phon) return entry;
                if (pk.compact.length >= 10) {
                    const d = damerauDist(qCompact, pk.compact, 2);
                    if (d <= 1 || (d === 2 && sameOrTransposedStart(qCompact, pk.compact))) return entry;
                } else if (pk.compact.length >= 5) {
                    if (sameOrTransposedStart(qCompact, pk.compact) && damerauDist(qCompact, pk.compact, 1) <= 1) return entry;
                }
            }
        }
        return null;
    }

    const OFFLINE_SYNONYM_MAP = {
        qarz: ['debt', 'loan', 'قرض'],
        karz: ['debt', 'loan', 'قرض'],
        loan: ['debt', 'قرض'],
        bimari: ['health', 'healing', 'sick', 'illness', 'شفاء', 'بیماری'],
        bimaari: ['health', 'healing', 'sick', 'illness', 'شفاء', 'بیماری'],
        beemari: ['health', 'healing', 'sick', 'illness', 'شفاء', 'بیماری'],
        sehat: ['health', 'healing', 'شفاء'],
        shifa: ['healing', 'cure', 'sick', 'health', 'شفا', 'شفاء'],
        shifaa: ['healing', 'cure', 'sick', 'health', 'شفا', 'شفاء'],
        shadi: ['marriage', 'marry', 'spouse', 'nikah', 'نکاح'],
        nikah: ['marriage', 'marry', 'spouse', 'نکاح'],
        talaq: ['divorce', 'طلاق'],
        pareshani: ['distress', 'grief', 'hardship', 'anxiety', 'پریشانی'],
        pareshaani: ['distress', 'grief', 'hardship', 'anxiety', 'پریشانی'],
        preshani: ['distress', 'grief', 'hardship', 'anxiety', 'پریشانی'],
        gham: ['grief', 'distress', 'sadness', 'غم'],
        musibat: ['calamity', 'affliction', 'hardship', 'مصیبت'],
        mushkil: ['hardship', 'difficulty', 'مشکل'],
        depression: ['grief', 'distress', 'hardship', 'sadness'],
        stress: ['distress', 'hardship', 'grief', 'anxiety'],
        ghussa: ['anger', 'rage', 'غصہ'],
        gussa: ['anger', 'rage', 'غصہ'],
        rizq: ['provision', 'sustenance', 'provide', 'wealth', 'رزق', 'روزی'],
        rizk: ['provision', 'sustenance', 'provide', 'رزق'],
        rozi: ['provision', 'sustenance', 'رزق'],
        barkat: ['blessing', 'blessed', 'barakah', 'برکت'],
        barakat: ['blessing', 'blessed', 'barakah', 'برکت'],
        barakah: ['blessing', 'blessed', 'برکت'],
        maafi: ['forgiveness', 'forgive', 'repentance', 'مغفرت'],
        istighfar: ['forgiveness', 'forgive', 'repent', 'استغفار', 'مغفرت'],
        istagfar: ['forgiveness', 'forgive', 'repent', 'استغفار', 'مغفرت'],
        astaghfar: ['forgiveness', 'forgive', 'repent', 'استغفار', 'مغفرت'],
        tawbah: ['repentance', 'repent', 'forgive', 'forgiveness', 'توبہ'],
        tauba: ['repentance', 'repent', 'توبہ'],
        taubah: ['repentance', 'repent', 'توبہ'],
        toba: ['repentance', 'repent', 'توبہ'],
        gunah: ['sin', 'sins', 'forgiveness', 'گناہ'],
        gunaah: ['sin', 'sins', 'forgiveness', 'گناہ'],
        namaz: ['prayer', 'prayers', 'salah', 'salat', 'نماز', 'صلاه'],
        namaaz: ['prayer', 'prayers', 'salah', 'salat', 'نماز', 'صلاه'],
        salah: ['prayer', 'prayers', 'namaz', 'نماز', 'صلاه'],
        salat: ['prayer', 'prayers', 'namaz', 'نماز', 'صلاه'],
        zakat: ['alms', 'charity', 'زکوٰۃ', 'زكوه'],
        zakaat: ['alms', 'charity', 'زکوٰۃ', 'زكوه'],
        zakah: ['alms', 'charity', 'زکوٰۃ', 'زكوه'],
        sadaqah: ['charity', 'charitable', 'alms', 'صدقہ'],
        sadaqa: ['charity', 'charitable', 'alms', 'صدقہ'],
        sadqa: ['charity', 'charitable', 'alms', 'صدقہ'],
        roza: ['fasting', 'fast', 'sawm', 'ramadan', 'روزہ', 'صوم'],
        ramadan: ['ramadan', 'fasting', 'رمضان'],
        ramazan: ['ramadan', 'fasting', 'رمضان'],
        ramzan: ['ramadan', 'fasting', 'رمضان'],
        taqwa: ['mindful', 'righteous', 'fear allah', 'تقویٰ'],
        iman: ['faith', 'believe', 'believers', 'ایمان'],
        eeman: ['faith', 'believe', 'believers', 'ایمان'],
        shirk: ['associate', 'partners', 'idols', 'شرک'],
        riba: ['interest', 'usury', 'الربا', 'سود'],
        sood: ['interest', 'usury', 'سود', 'الربا'],
        halal: ['lawful', 'permissible', 'حلال'],
        haram: ['forbidden', 'unlawful', 'حرام'],
        wudu: ['ablution', 'wash your faces', 'purify', 'wudhu', 'وضو'],
        wuzu: ['ablution', 'wash your faces', 'purify', 'وضو'],
        ghusl: ['bath', 'purify', 'purification', 'washing', 'غسل'],
        ghusal: ['bath', 'purify', 'purification', 'غسل'],
        gusal: ['bath', 'purify', 'purification', 'غسل'],
        tayammum: ['dry ablution', 'clean earth', 'sand', 'dust', 'تیمم'],
        tayamum: ['dry ablution', 'clean earth', 'sand', 'dust', 'تیمم'],
        haiz: ['menstruation', 'menses', 'period', 'حیض'],
        haidh: ['menstruation', 'menses', 'حیض'],
        hayd: ['menstruation', 'menses', 'حیض'],
        zibah: ['slaughter', 'sacrifice', 'halal', 'ذبح'],
        zabiha: ['slaughter', 'sacrifice', 'halal', 'ذبیحہ'],
        dhabiha: ['slaughter', 'sacrifice', 'halal', 'ذبیحہ'],
        qurbani: ['sacrifice', 'udhiyah', 'قربانی'],
        darood: ['blessings', 'salawat', 'durood', 'prophet', 'درود'],
        durood: ['blessings', 'salawat', 'darood', 'prophet', 'درود'],
        salawat: ['blessings', 'durood', 'darood', 'صلوات'],
        dua: ['supplication', 'call upon', 'دعا'],
        duaa: ['supplication', 'call upon', 'دعا'],
        duwa: ['supplication', 'call upon', 'دعا'],
        jannah: ['paradise', 'gardens', 'جنت'],
        jannat: ['paradise', 'gardens', 'جنت'],
        jahannam: ['hell', 'hellfire', 'جہنم'],
        dozakh: ['hell', 'hellfire', 'دوزخ'],
        qiyamah: ['judgment', 'resurrection', 'قیامت'],
        qiyamat: ['judgment', 'resurrection', 'قیامت'],
        akhirah: ['hereafter', 'آخرت'],
        akhirat: ['hereafter', 'آخرت'],
        dunya: ['worldly life', 'world', 'دنیا'],
        qabristan: ['grave', 'graves', 'قبر'],
        kabristan: ['grave', 'graves', 'قبر'],
        qabar: ['grave', 'graves', 'قبر'],
        qabr: ['grave', 'graves', 'قبر'],
        graveyard: ['grave', 'graves'],
        cemetery: ['grave', 'graves'],
        mayyat: ['death', 'dead', 'deceased', 'funeral', 'میت', 'موت'],
        mayyit: ['death', 'dead', 'deceased', 'funeral', 'میت', 'موت'],
        maut: ['death', 'موت'],
        janaza: ['funeral', 'deceased', 'death', 'prayer', 'جنازہ'],
        janazah: ['funeral', 'deceased', 'death', 'prayer', 'جنازہ'],
        walidain: ['parents', 'mother', 'father', 'والدین'],
        waldain: ['parents', 'mother', 'father', 'والدین'],
        ammi: ['mother', 'parents', 'ماں'],
        abbu: ['father', 'parents', 'باپ'],
        maabaap: ['parents', 'mother', 'father', 'ماں باپ'],
        mabaap: ['parents', 'mother', 'father', 'ماں باپ'],
        aulad: ['children', 'offspring', 'اولاد'],
        yateem: ['orphan', 'orphans', 'یتیم'],
        imtihan: ['test', 'trial', 'knowledge', 'آزمائش'],
        azmaish: ['test', 'trial', 'آزمائش'],
        jadu: ['magic', 'sorcery', 'جادو'],
        jaadu: ['magic', 'sorcery', 'جادو'],
        sihr: ['magic', 'sorcery', 'سحر', 'جادو'],
        nazar: ['envy', 'envious', 'evil eye', 'حسد'],
        hasad: ['envy', 'envious', 'حسد'],
        ghibah: ['backbite', 'غیبت'],
        gheebat: ['backbite', 'غیبت'],
        hifazat: ['protection', 'protect', 'guard', 'حفاظت'],
        sabr: ['patience', 'patient', 'persevere', 'steadfast', 'صبر'],
        sabar: ['patience', 'patient', 'persevere', 'صبر'],
        sabir: ['patience', 'patient', 'صابر'],
        shukr: ['gratitude', 'grateful', 'thankful', 'شکر'],
        shukar: ['gratitude', 'grateful', 'thankful', 'شکر'],
        shukriya: ['gratitude', 'grateful', 'شکر'],
        tawakkul: ['trust', 'rely', 'reliance', 'توکل', 'بھروسہ'],
        tawakkal: ['trust', 'rely', 'reliance', 'توکل', 'بھروسہ'],
        tawakul: ['trust', 'rely', 'reliance', 'توکل', 'بھروسہ'],
        safar: ['travel', 'journey', 'musafir', 'سفر'],
        musafir: ['travel', 'traveler', 'traveller', 'journey', 'qasr', 'مسافر', 'سفر'],
        musaafir: ['travel', 'traveler', 'traveller', 'journey', 'qasr', 'مسافر', 'سفر'],
        neend: ['sleep', 'slumber', 'نیند'],
        subah: ['morning', 'dawn', 'صبح'],
        shaam: ['evening', 'شام'],
        umra: ['minor pilgrimage', 'pilgrimage', 'عمره'],
        umrah: ['minor pilgrimage', 'pilgrimage', 'عمره'],
        tawaf: ['pilgrimage', 'ancient house', 'طواف'],
        haj: ['pilgrimage', 'حج'],
        hajj: ['pilgrimage', 'حج'],
        arafat: ['arafat', 'pilgrimage', 'عرفات'],
        jamarat: ['pilgrimage', 'حج'],
        hijab: ['modesty', 'veil', 'حجاب'],
        parda: ['modesty', 'veil', 'پردہ'],
        jihad: ['strive', 'struggle', 'جہاد'],
        malaikah: ['angels', 'فرشتے'],
        farishte: ['angels', 'فرشتے'],
        shaytan: ['satan', 'devil', 'شیطان'],
        shaitan: ['satan', 'devil', 'شیطان'],
        rasool: ['messenger', 'رسول'],
        rasul: ['messenger', 'رسول'],
        nabi: ['prophet', 'نبی'],
        rahmah: ['mercy', 'merciful', 'رحمت'],
        rahmat: ['mercy', 'merciful', 'رحمت'],
        rehmat: ['mercy', 'merciful', 'رحمت'],
        hidayah: ['guidance', 'guide', 'ہدایت'],
        hidayat: ['guidance', 'guide', 'ہدایت'],
        maghfirah: ['forgiveness', 'forgive', 'pardon', 'مغفرت'],
        maghfirat: ['forgiveness', 'forgive', 'pardon', 'مغفرت'],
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
        sajdah: ['prostrate', 'prostration', 'سجدہ'],
        sajda: ['prostrate', 'prostration', 'سجدہ'],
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
        itminan: ['reassurance', 'peace', 'اطمینان'],
        wirasat: ['inheritance', 'وراثت'],
        muraqaba: ['remembrance', 'heart', 'reflect', 'ذکر', 'مراقبہ'],
        muraqabah: ['remembrance', 'heart', 'reflect', 'ذکر', 'مراقبہ'],
        muraqba: ['remembrance', 'heart', 'reflect', 'ذکر', 'مراقبہ'],
        meditation: ['remembrance', 'heart', 'reflect', 'مراقبہ', 'ذکر'],
        lataif: ['heart', 'remembrance', 'purify', 'لطائف', 'ذکر'],
        hundi: ['charity', 'alms', 'spend', 'صدقہ', 'خیرات'],
        donation: ['charity', 'alms', 'spend', 'صدقہ', 'خیرات'],
        donate: ['charity', 'alms', 'spend', 'صدقہ', 'خیرات'],
        ahdiya: ['charity', 'alms', 'spend', 'ہدیہ', 'صدقہ'],
        hadiya: ['charity', 'alms', 'spend', 'ہدیہ', 'صدقہ'],
        fitrana: ['charity', 'alms', 'صدقہ', 'فطرانہ'],
        bayan: ['reminder', 'wisdom', 'counsel', 'بیان', 'نصیحت'],
        bayanaat: ['reminder', 'wisdom', 'counsel', 'بیان', 'نصیحت'],
        bayanat: ['reminder', 'wisdom', 'counsel', 'بیان', 'نصیحت'],
        lecture: ['reminder', 'wisdom', 'counsel', 'بیان', 'نصیحت'],
        speech: ['reminder', 'wisdom', 'counsel', 'بیان', 'نصیحت'],
        majlis: ['reminder', 'gathering', 'wisdom', 'مجلس', 'ذکر'],
        qaida: ['recite', 'recitation', 'read', 'quran', 'قاعدہ', 'تجوید'],
        qaidah: ['recite', 'recitation', 'read', 'quran', 'قاعدہ', 'تجوید'],
        qaeda: ['recite', 'recitation', 'read', 'quran', 'قاعدہ', 'تجوید'],
        noorani: ['recite', 'recitation', 'read', 'light', 'نورانی', 'قاعدہ'],
        nurani: ['recite', 'recitation', 'read', 'light', 'نورانی', 'قاعدہ'],
        makharij: ['recite', 'recitation', 'quran', 'مخارج', 'تجوید'],
        tajweed: ['recite', 'recitation', 'quran', 'تجوید', 'تلاوت'],
        masaail: ['ruling', 'law', 'decree', 'guidance', 'مسائل', 'احکام'],
        masail: ['ruling', 'law', 'decree', 'guidance', 'مسائل', 'احکام'],
        masael: ['ruling', 'law', 'decree', 'guidance', 'مسائل', 'احکام'],
        fiqh: ['ruling', 'law', 'decree', 'understanding', 'فقہ', 'احکام'],
        fatwa: ['ruling', 'law', 'decree', 'فتوی', 'احکام'],
        ruling: ['law', 'decree', 'command', 'احکام', 'فیصلہ'],
        sulooq: ['purify', 'heart', 'remembrance', 'righteous', 'سلوک', 'تصوف'],
        suluk: ['purify', 'heart', 'remembrance', 'righteous', 'سلوک', 'تصوف'],
        tasawwuf: ['purify', 'heart', 'remembrance', 'righteous', 'تصوف', 'سلوک'],
        saalik: ['purify', 'heart', 'remembrance', 'سالک', 'سلوک'],
        salik: ['purify', 'heart', 'remembrance', 'سالک', 'سلوک'],
        qaza: ['prayer', 'fasting', 'make up', 'قضا', 'نماز'],
        qada: ['prayer', 'fasting', 'make up', 'قضا', 'نماز'],
        missed: ['prayer', 'fasting', 'make up', 'قضا', 'نماز'],
        qibla: ['qiblah', 'sacred mosque', 'direction', 'قبلہ'],
        qiblah: ['sacred mosque', 'direction', 'face', 'قبلہ'],
        kibla: ['qiblah', 'sacred mosque', 'direction', 'قبلہ'],
        compass: ['qiblah', 'direction', 'قبلہ', 'سمت'],
        wazifa: ['remembrance', 'supplication', 'glorify', 'وظیفہ', 'ذکر'],
        wazaif: ['remembrance', 'supplication', 'glorify', 'وظائف', 'ذکر'],
        litany: ['remembrance', 'supplication', 'glorify', 'وظیفہ', 'اذکار'],
        awrad: ['remembrance', 'supplication', 'glorify', 'اوراد', 'ذکر'],
        khwajagan: ['remembrance', 'supplication', 'glorify', 'خواجگان', 'ذکر'],
        istikhara: ['guidance', 'consult', 'trust', 'supplication', 'استخارہ', 'ہدایت'],
        istekhara: ['guidance', 'consult', 'trust', 'supplication', 'استخارہ', 'ہدایت'],
        tahajjud: ['night', 'prayer', 'vigil', 'تہجد', 'رات'],
        tahajud: ['night', 'prayer', 'vigil', 'تہجد', 'رات'],
        ishraq: ['morning', 'dawn', 'prayer', 'اشراق', 'صبح'],
        chasht: ['morning', 'dawn', 'prayer', 'چاشت', 'صبح'],
        awwabin: ['prayer', 'repent', 'evening', 'اوابین', 'نماز'],
        tarawih: ['ramadan', 'night', 'prayer', 'تراویح', 'رمضان'],
        taraweeh: ['ramadan', 'night', 'prayer', 'تراویح', 'رمضان'],
        witr: ['prayer', 'night', 'وتر', 'نماز'],
        fajr: ['dawn', 'morning', 'prayer', 'فجر', 'صبح'],
        fajar: ['dawn', 'morning', 'prayer', 'فجر', 'صبح'],
        zuhr: ['noon', 'midday', 'prayer', 'ظہر', 'نماز'],
        dhuhr: ['noon', 'midday', 'prayer', 'ظہر', 'نماز'],
        zohar: ['noon', 'midday', 'prayer', 'ظہر', 'نماز'],
        asr: ['afternoon', 'time', 'prayer', 'عصر', 'نماز'],
        asar: ['afternoon', 'time', 'prayer', 'عصر', 'نماز'],
        maghrib: ['sunset', 'evening', 'prayer', 'مغرب', 'شام'],
        magrib: ['sunset', 'evening', 'prayer', 'مغرب', 'شام'],
        isha: ['night', 'prayer', 'عشاء', 'رات'],
        esha: ['night', 'prayer', 'عشاء', 'رات'],
        // South-Asian z<->j, v<->w, k<->q, and English homophone sound-alike aliases
        jakat: ['alms', 'charity', 'zakat', 'زكوه'],
        roja: ['fasting', 'fast', 'sawm', 'ramadan', 'روزہ'],
        ramjan: ['ramadan', 'fasting', 'رمضان'],
        namas: ['prayer', 'prayers', 'namaz', 'نماز', 'صلاه'],
        fazr: ['dawn', 'morning', 'prayer', 'فجر'],
        vuzu: ['ablution', 'wash your faces', 'purify', 'wudu', 'وضو'],
        vozu: ['ablution', 'wash your faces', 'purify', 'wudu', 'وضو'],
        vudu: ['ablution', 'wash your faces', 'purify', 'wudu', 'وضو'],
        fikh: ['ruling', 'law', 'decree', 'understanding', 'فقہ'],
        fikah: ['ruling', 'law', 'decree', 'understanding', 'فقہ'],
        kaida: ['recite', 'recitation', 'read', 'quran', 'قاعدہ'],
        solook: ['purify', 'heart', 'remembrance', 'righteous', 'سلوک'],
        salook: ['purify', 'heart', 'remembrance', 'righteous', 'سلوک'],
        murakaba: ['remembrance', 'heart', 'reflect', 'ذکر', 'مراقبہ'],
        moraqaba: ['remembrance', 'heart', 'reflect', 'ذکر', 'مراقبہ'],
        tajwid: ['recite', 'recitation', 'quran', 'تجوید'],
        tajveed: ['recite', 'recitation', 'quran', 'تجوید'],
        vajifa: ['remembrance', 'supplication', 'glorify', 'وظیفہ'],
        taraveeh: ['ramadan', 'night', 'prayer', 'تراویح'],
        kaza: ['prayer', 'fasting', 'make up', 'قضا'],
        kuran: ['quran', 'recite', 'book', 'قرآن'],
        koran: ['quran', 'recite', 'book', 'قرآن'],
        mohammed: ['muhammad', 'messenger', 'prophet', 'محمد'],
        mohamad: ['muhammad', 'messenger', 'prophet', 'محمد'],
        ibraheem: ['ibrahim', 'abraham', 'ابراہیم'],
        ebrahim: ['ibrahim', 'abraham', 'ابراہیم'],
        moosa: ['moses', 'musa', 'موسی'],
        eesa: ['jesus', 'isa', 'عیسی'],
        yousuf: ['joseph', 'yusuf', 'یوسف'],
        yoosuf: ['joseph', 'yusuf', 'یوسف'],
        dawood: ['david', 'dawud', 'داود'],
        daud: ['david', 'dawud', 'داود'],
        jibreel: ['gabriel', 'jibril', 'جبریل'],
        jibrael: ['gabriel', 'jibril', 'جبریل'],
        suleman: ['solomon', 'sulaiman', 'سلیمان'],
        suleiman: ['solomon', 'sulaiman', 'سلیمان'],
        lite: ['light', 'نور'],
        nite: ['night', 'رات'],
        peese: ['peace', 'سلام'],
        peshans: ['patience', 'patient', 'صبر'],
        pashuns: ['patience', 'patient', 'صبر']
    };

    const ROMAN_URDU_FILLERS = new Set([
        'ka', 'ki', 'ke', 'ko', 'se', 'me', 'mein', 'mai', 'par', 'pe', 'per',
        'hai', 'hain', 'ho', 'hota', 'hoti', 'hote', 'tha', 'thi', 'the',
        'kar', 'karna', 'karne', 'krne', 'karni', 'karte', 'kiya', 'kare', 'karen',
        'wala', 'wale', 'wali', 'walon', 'walo', 'aur', 'ya', 'jo', 'wo', 'woh',
        'ye', 'yeh', 'kya', 'kyun', 'liye', 'liya', 'bhi', 'nahi', 'na', 'to',
        'ab', 'sab', 'ek', 'aik', 'saath', 'sath', 'baare', 'bare', 'mutaliq',
        'ayat', 'ayah', 'quran', 'mein', 'parhne', 'padhne'
    ]);

    let _synNormIndex = null;
    let _synPhonIndex = null;
    let _synPhonKeyIndex = null;
    let _synByPhon = null;
    let _synKeysList = null;
    let _synArPreferred = null;

    function ensureSynonymIndexes() {
        if (_synNormIndex) return;
        _synNormIndex = Object.create(null);
        _synPhonIndex = Object.create(null);
        _synPhonKeyIndex = Object.create(null);
        _synByPhon = Object.create(null);
        _synArPreferred = Object.create(null);
        const keys = Object.keys(OFFLINE_SYNONYM_MAP);
        _synKeysList = keys;
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            const val = OFFLINE_SYNONYM_MAP[k];
            const nk = normLatinOffline(k).replace(/\s+/g, '');
            if (nk && !_synNormIndex[nk]) _synNormIndex[nk] = val;
            const pk = phoneticSurahKey(nk);
            if (pk && pk.length >= 4 && !_synPhonIndex[pk]) _synPhonIndex[pk] = val;
            const pwk = phoneticWordKey(k);
            if (pwk && pwk.length >= 4 && !_synPhonKeyIndex[pwk]) _synPhonKeyIndex[pwk] = val;
            const sc = phoneticSoundCode(k);
            if (sc && sc.length >= 3) {
                if (!_synByPhon[sc]) _synByPhon[sc] = [];
                _synByPhon[sc].push({ w: k, f: 120 });
            }
            if (Array.isArray(val)) {
                for (let j = 0; j < val.length; j++) {
                    if (/[\u0600-\u06FF]/.test(val[j])) {
                        val[j].split(/\s+/).forEach(tok => {
                            const n = normArExact(tok);
                            if (n && n.length >= 2) _synArPreferred[n] = 1;
                            const nu = normUrduSearch(tok);
                            if (nu && nu.length >= 2) _synArPreferred[nu] = 1;
                        });
                    }
                }
            }
        }
    }

    function lookupOfflineSynonyms(term) {
        if (!term) return null;
        const rawKey = String(term).toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!rawKey) return null;
        if (hasOwn(OFFLINE_SYNONYM_MAP, rawKey)) return OFFLINE_SYNONYM_MAP[rawKey];
        ensureSynonymIndexes();
        const nk = normLatinOffline(term).replace(/\s+/g, '');
        if (nk && _synNormIndex[nk]) return _synNormIndex[nk];
        const pk = phoneticSurahKey(nk);
        if (pk && pk.length >= 4 && _synPhonIndex[pk]) return _synPhonIndex[pk];
        const pwk = phoneticWordKey(rawKey);
        if (pwk && pwk.length >= 4 && _synPhonKeyIndex[pwk]) return _synPhonKeyIndex[pwk];
        return null;
    }

    let _famousWordsList = null;
    function getFamousAliasWords() {
        if (_famousWordsList) return _famousWordsList;
        const seen = Object.create(null);
        const out = [];
        for (let i = 0; i < FAMOUS_AYAH_ALIASES.length; i++) {
            const entry = FAMOUS_AYAH_ALIASES[i];
            for (let k = 0; k < entry.keys.length; k++) {
                const key = entry.keys[k];
                if (/[\u0600-\u06FF]/.test(key)) continue;
                const words = key.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
                for (let w = 0; w < words.length; w++) {
                    const wd = words[w];
                    if (wd.length >= 4 && !EN_STOP_WORDS.has(wd) && !seen[wd]) {
                        seen[wd] = 1;
                        out.push(wd);
                    }
                }
            }
        }
        _famousWordsList = out;
        return out;
    }

    function ensureEnVocabIndex(index) {
        if (index._enVocabByLen && index._enVocabByPhon && index._enVocabBySound) return index._enVocabByLen;
        const freq = Object.create(null);
        for (let i = 0; i < index.length; i++) {
            const pad = index[i]._enPadded;
            if (!pad) continue;
            const toks = pad.trim().split(' ');
            for (let k = 0; k < toks.length; k++) {
                const w = toks[k];
                if (w.length >= 4 && !EN_STOP_WORDS.has(w) && /^[a-z]+$/.test(w)) {
                    freq[w] = (freq[w] || 0) + 1;
                }
            }
        }
        const byLen = Object.create(null);
        const byPhon = Object.create(null);
        const bySound = Object.create(null);
        const allWords = Object.keys(freq);
        for (let i = 0; i < allWords.length; i++) {
            const w = allWords[i];
            const f = freq[w];
            const l = w.length;
            if (!byLen[l]) byLen[l] = [];
            byLen[l].push({ w, f });
            const pk = phoneticWordKey(w);
            if (pk.length >= 4) {
                if (!byPhon[pk] || f > byPhon[pk].f) byPhon[pk] = { w, f };
            }
            const sc = phoneticSoundCode(w);
            if (sc.length >= 3) {
                if (!bySound[sc]) bySound[sc] = [];
                bySound[sc].push({ w, f });
            }
        }
        // Merge synonym keys & famous alias keywords into phonetic maps
        ensureSynonymIndexes();
        const synKeys = _synKeysList;
        for (let i = 0; i < synKeys.length; i++) {
            const sk = synKeys[i];
            if (sk.length >= 4) {
                const pk = phoneticWordKey(sk);
                if (pk.length >= 4 && !byPhon[pk]) byPhon[pk] = { w: sk, f: 40 };
                const sc = phoneticSoundCode(sk);
                if (sc.length >= 3) {
                    if (!bySound[sc]) bySound[sc] = [];
                    bySound[sc].push({ w: sk, f: 80 });
                }
            }
        }
        const fWords = getFamousAliasWords();
        for (let i = 0; i < fWords.length; i++) {
            const fw = fWords[i];
            const pk = phoneticWordKey(fw);
            if (pk.length >= 4 && !byPhon[pk]) byPhon[pk] = { w: fw, f: 30 };
            const sc = phoneticSoundCode(fw);
            if (sc.length >= 3) {
                if (!bySound[sc]) bySound[sc] = [];
                bySound[sc].push({ w: fw, f: 50 });
            }
        }
        index._enVocabFreq = freq;
        index._enVocabByLen = byLen;
        index._enVocabByPhon = byPhon;
        index._enVocabBySound = bySound;
        return byLen;
    }

    function ensureArUrVocabIndex(index) {
        if (index._arUrVocabReady) return;
        const arFreq = Object.create(null);
        const arDisp = Object.create(null);
        const urFreq = Object.create(null);
        const urDisp = Object.create(null);
        for (let i = 0; i < index.length; i++) {
            const v = index[i];
            const rmToks = v._rmToks;
            if (rmToks) {
                for (let k = 0; k < rmToks.length; k++) {
                    const w = rmToks[k];
                    if (w.length >= 2) {
                        arFreq[w] = (arFreq[w] || 0) + 1;
                        if (!arDisp[w]) arDisp[w] = w;
                    }
                }
            }
            const rawUr = v.ur || '';
            if (rawUr) {
                const urParts = rawUr.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD\u06DE\u06E9]/g, '')
                    .replace(/[^\u0621-\u064A\u0679\u067E\u0686\u0688\u0691\u0698\u06AF\u06BA\u06BE\u06CC\u06D2\s]/g, ' ')
                    .split(/\s+/);
                for (let k = 0; k < urParts.length; k++) {
                    const d = urParts[k];
                    if (!d || d.length < 2) continue;
                    const nw = normUrduSearch(d);
                    if (nw && nw.length >= 2 && nw.indexOf(' ') === -1) {
                        urFreq[nw] = (urFreq[nw] || 0) + 1;
                        if (!urDisp[nw]) urDisp[nw] = d;
                    }
                }
            }
        }
        ensureSynonymIndexes();
        const buildBuckets = (freqMap, dispMap) => {
            const byLen = Object.create(null);
            const byPhon = Object.create(null);
            const keys = Object.keys(freqMap);
            for (let i = 0; i < keys.length; i++) {
                const w = keys[i];
                const f = freqMap[w];
                const d = dispMap[w] || w;
                const pref = _synArPreferred[w] ? 100000 : 0;
                const l = w.length;
                if (l >= 3) {
                    if (!byLen[l]) byLen[l] = [];
                    byLen[l].push({ w, d, f, p: normArPhonetic(w), pref });
                }
                const pk = normArPhonetic(w);
                if (pk.length >= 2) {
                    const prev = byPhon[pk];
                    if (!prev || (f + pref) > (prev.f + prev.pref)) byPhon[pk] = { w, d, f, pref };
                }
            }
            return { byLen, byPhon, freq: freqMap };
        };
        const arBuilt = buildBuckets(arFreq, arDisp);
        const urBuilt = buildBuckets(urFreq, urDisp);
        index._arVocabByLen = arBuilt.byLen;
        index._arVocabByPhon = arBuilt.byPhon;
        index._arVocabFreq = arBuilt.freq;
        index._urVocabByLen = urBuilt.byLen;
        index._urVocabByPhon = urBuilt.byPhon;
        index._urVocabFreq = urBuilt.freq;
        index._arUrVocabReady = true;
    }

    function isSameLetterMultiset(a, b) {
        if (!a || !b || a.length !== b.length) return false;
        return a.split('').sort().join('') === b.split('').sort().join('');
    }

    function findBestArUrWordInBuckets(tok, byLen, byPhon) {
        if (!tok || tok.length < 2) return null;
        ensureSynonymIndexes();
        const norm = normArExact(tok);
        const phon = normArPhonetic(tok);
        if (!phon) return null;
        // Fast O(1) phonetic confusion lookup (handles سبر->صبر, رمزان->رمضان, وزو->وضو, رہمت->رحمت, کران->قران, ہج->حج, زکر->ذکر!)
        const pHit = byPhon[phon];
        if (pHit && pHit.w !== norm) {
            return pHit.d || pHit.w;
        }
        if (norm.length < 3) return null;
        const len = norm.length;
        const firstCh = norm.charCodeAt(0);
        let bestWord = null;
        let bestRank = -1;
        for (let d = -1; d <= 1; d++) {
            const bucket = byLen[len + d];
            if (!bucket) continue;
            for (let i = 0; i < bucket.length; i++) {
                const entry = bucket[i];
                const rawDist = damerauDist(norm, entry.w, 1);
                const phonDist = rawDist <= 1 ? rawDist : damerauDist(phon, entry.p, 1);
                if (rawDist <= 1 || phonDist <= 1) {
                    const transBonus = (rawDist === 1 && isSameLetterMultiset(norm, entry.w)) ? 8000 : 0;
                    const prefBonus = entry.pref ? 6000 : (_synArPreferred[entry.w] ? 6000 : 0);
                    const rank = (rawDist === 0 ? 50000 : 0) +
                        (phon === entry.p ? 40000 : 0) +
                        (rawDist === 1 ? 10000 : 0) +
                        transBonus +
                        prefBonus +
                        (entry.w.charCodeAt(0) === firstCh ? 5000 : 0) +
                        Math.min(2000, entry.f);
                    if (rank > bestRank) {
                        bestRank = rank;
                        bestWord = entry.d || entry.w;
                    }
                }
            }
        }
        return bestWord;
    }

    function findArUrTypoCorrections(index, tok, isUrduOnly, scope) {
        ensureArUrVocabIndex(index);
        if (isUrduOnly || scope === 'ur') {
            return findBestArUrWordInBuckets(tok, index._urVocabByLen, index._urVocabByPhon);
        }
        if (scope === 'ar') {
            return findBestArUrWordInBuckets(tok, index._arVocabByLen, index._arVocabByPhon);
        }
        // scope === 'all': try Urdu and Arabic buckets, pick best phonetic/frequency hit
        const urHit = findBestArUrWordInBuckets(tok, index._urVocabByLen, index._urVocabByPhon);
        const arHit = findBestArUrWordInBuckets(tok, index._arVocabByLen, index._arVocabByPhon);
        if (urHit && !arHit) return urHit;
        if (arHit && !urHit) return arHit;
        if (!urHit && !arHit) return null;
        const norm = normArExact(tok);
        const phon = normArPhonetic(tok);
        const urN = normUrduSearch(urHit);
        const arN = normArExact(arHit);
        if (normArPhonetic(arN) === phon && normArPhonetic(urN) !== phon) return arHit;
        if (normArPhonetic(urN) === phon && normArPhonetic(arN) !== phon) return urHit;
        const urF = index._urVocabFreq[urN] || 0;
        const arF = index._arVocabFreq[arN] || 0;
        return urF >= arF ? urHit : arHit;
    }

    function findTypoCorrections(index, tok) {
        if (!tok || tok.length < 4 || !/^[a-z]+$/.test(tok)) return [];
        const byLen = ensureEnVocabIndex(index);
        const byPhon = index._enVocabByPhon;
        const bySound = index._enVocabBySound;
        ensureSynonymIndexes();
        const synKeys = _synKeysList;
        const fWords = getFamousAliasWords();
        const len = tok.length;
        const qPhon = phoneticWordKey(tok);
        const qSound = phoneticSoundCode(tok);
        const qFirstPhon = firstCharPhonetic(tok.charAt(0));
        const hits = [];
        const seen = Object.create(null);

        const pushHit = (w, rank) => {
            if (!w || w === tok) return;
            if (seen[w] === undefined || rank > seen[w]) {
                seen[w] = rank;
            }
        };

        // Stage 0: Exact phonetic sound-code bucket (same-sounding words across English corpus + synonyms!)
        const rankSoundBucket = (bucket, bonus) => {
            if (!bucket) return;
            for (let i = 0; i < bucket.length; i++) {
                const entry = bucket[i];
                const d = damerauDist(tok, entry.w, 3);
                if (d > 3) continue;
                const sameStart = firstCharPhonetic(entry.w.charAt(0)) === qFirstPhon ? 6000 : 0;
                const distBonus = d <= 1 ? 3000 : (d === 2 ? 1500 : 500);
                const freqBonus = Math.round(Math.log(entry.f + 1) * 1000);
                pushHit(entry.w, 12000 + bonus + sameStart + distBonus + freqBonus);
            }
        };
        if (qSound.length >= 3) {
            rankSoundBucket(bySound[qSound], 0);
            rankSoundBucket(_synByPhon[qSound], 1500);
        }

        // Stage A: 1-edit Damerau-Levenshtein across English vocab + synonym keys + famous alias keywords
        for (let d = -1; d <= 1; d++) {
            const bucket = byLen[len + d];
            if (!bucket) continue;
            for (let i = 0; i < bucket.length; i++) {
                const entry = bucket[i];
                const dist = damerauDist(tok, entry.w, 1);
                if (dist <= 1) {
                    const sameFirst = entry.w.charAt(0) === tok.charAt(0) ? 10000 : (sameOrTransposedStart(tok, entry.w) ? 3000 : 0);
                    const sameLen = entry.w.length === len ? 500 : 0;
                    const phonBonus = (qPhon.length >= 4 && phoneticWordKey(entry.w) === qPhon) ? 4000 : 0;
                    const soundBonus = (qSound.length >= 3 && phoneticSoundCode(entry.w) === qSound) ? 6000 : 0;
                    pushHit(entry.w, sameFirst + phonBonus + soundBonus + sameLen + Math.min(2000, entry.f));
                }
            }
        }
        for (let i = 0; i < synKeys.length; i++) {
            const sk = synKeys[i];
            if (sk.length < 4 || Math.abs(sk.length - len) > 1) continue;
            if (damerauDist(tok, sk, 1) <= 1) {
                const sameFirst = sk.charAt(0) === tok.charAt(0) ? 10000 : (sameOrTransposedStart(tok, sk) ? 3000 : 0);
                pushHit(sk, sameFirst + (sk.length === len ? 500 : 0) + 120);
            }
        }
        for (let i = 0; i < fWords.length; i++) {
            const fw = fWords[i];
            if (Math.abs(fw.length - len) > 1) continue;
            if (damerauDist(tok, fw, 1) <= 1) {
                const sameFirst = fw.charAt(0) === tok.charAt(0) ? 10000 : (sameOrTransposedStart(tok, fw) ? 3000 : 0);
                pushHit(fw, sameFirst + (fw.length === len ? 500 : 0) + 80);
            }
        }

        // Stage B: phonetic-key match, 1-edit phonetic neighbor, & 2-edit Damerau-Levenshtein (for len >= 6 when Stage A finds nothing)
        let keysOut = Object.keys(seen);
        if (!keysOut.length) {
            if (qPhon.length >= 4 && byPhon[qPhon]) {
                pushHit(byPhon[qPhon].w, 8000 + Math.min(2000, byPhon[qPhon].f));
            }
            if (qSound.length >= 4) {
                const sKeys = Object.keys(bySound);
                for (let i = 0; i < sKeys.length; i++) {
                    const sk = sKeys[i];
                    if (Math.abs(sk.length - qSound.length) <= 1 && sk.charAt(0) === qSound.charAt(0) && damerauDist(qSound, sk, 1) <= 1) {
                        const b = bySound[sk];
                        for (let j = 0; j < b.length; j++) {
                            const d = damerauDist(tok, b[j].w, 3);
                            if (d <= 3) pushHit(b[j].w, 4000 + (3 - d) * 1500 + Math.min(2000, b[j].f));
                        }
                    }
                }
            }
            if (len >= 6) {
                for (let d = -2; d <= 2; d++) {
                    const bucket = byLen[len + d];
                    if (!bucket) continue;
                    for (let i = 0; i < bucket.length; i++) {
                        const entry = bucket[i];
                        if (!sameOrTransposedStart(tok, entry.w)) continue;
                        if (damerauDist(tok, entry.w, 2) <= 2) {
                            const sameFirst = entry.w.charAt(0) === tok.charAt(0) ? 5000 : 2000;
                            pushHit(entry.w, sameFirst + (entry.w.length === len ? 300 : 0) + Math.min(2000, entry.f));
                        }
                    }
                }
                for (let i = 0; i < synKeys.length; i++) {
                    const sk = synKeys[i];
                    if (sk.length < 5 || Math.abs(sk.length - len) > 2 || !sameOrTransposedStart(tok, sk)) continue;
                    if (damerauDist(tok, sk, 2) <= 2) {
                        pushHit(sk, (sk.charAt(0) === tok.charAt(0) ? 5000 : 2000) + 120);
                    }
                }
                for (let i = 0; i < fWords.length; i++) {
                    const fw = fWords[i];
                    if (fw.length < 5 || Math.abs(fw.length - len) > 2 || !sameOrTransposedStart(tok, fw)) continue;
                    if (damerauDist(tok, fw, 2) <= 2) {
                        pushHit(fw, (fw.charAt(0) === tok.charAt(0) ? 5000 : 2000) + 80);
                    }
                }
            }
            keysOut = Object.keys(seen);
        }

        for (let i = 0; i < keysOut.length; i++) {
            const w = keysOut[i];
            hits.push({ w, rank: seen[w] });
        }
        hits.sort((a, b) => b.rank - a.rank);
        return hits.slice(0, 2).map(h => h.w);
    }

    let _staticSuggestDict = null;
    function getStaticSuggestDict() {
        const surahCount = (global.QURAN_META && Array.isArray(global.QURAN_META.surahs)) ? global.QURAN_META.surahs.length : 0;
        if (_staticSuggestDict && _staticSuggestDict._surahCount === surahCount) return _staticSuggestDict;
        const latFreq = Object.create(null);
        const arFreq = Object.create(null);
        const arDisp = Object.create(null);
        const addLat = (w, weight) => {
            const clean = String(w || '').toLowerCase().replace(/[^a-z]/g, '');
            if (clean.length >= 4 && !EN_STOP_WORDS.has(clean)) {
                latFreq[clean] = Math.max(latFreq[clean] || 0, weight);
            }
        };
        const addAr = (w, weight) => {
            const d = String(w || '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD\u06DE\u06E9]/g, '').trim();
            if (!d || d.length < 2) return;
            const n = normArExact(d);
            if (!n || n.length < 2 || n.indexOf(' ') !== -1) return;
            if (!arFreq[n] || weight > arFreq[n]) {
                arFreq[n] = weight;
                arDisp[n] = d;
            }
        };
        ensureSynonymIndexes();
        for (let i = 0; i < _synKeysList.length; i++) {
            const sk = _synKeysList[i];
            addLat(sk, 100);
            const vals = OFFLINE_SYNONYM_MAP[sk];
            for (let j = 0; j < vals.length; j++) {
                const v = vals[j];
                if (/[\u0600-\u06FF]/.test(v)) v.split(/\s+/).forEach(tok => addAr(tok, 80));
                else v.split(/\s+/).forEach(tok => addLat(tok, 90));
            }
        }
        const sKeys = Object.keys(SURAH_SYNONYMS_OFFLINE);
        for (let i = 0; i < sKeys.length; i++) {
            const txt = SURAH_SYNONYMS_OFFLINE[sKeys[i]];
            txt.split(/\s+/).forEach(tok => {
                if (/[\u0600-\u06FF]/.test(tok)) addAr(tok, 90);
                else addLat(tok, 95);
            });
        }
        if (surahCount > 0) {
            const surahs = global.QURAN_META.surahs;
            for (let i = 0; i < surahs.length; i++) {
                const s = surahs[i];
                if (s.name_en) s.name_en.split(/[\s\-']+/).forEach(tok => addLat(tok, 120));
                if (s.translation_en) s.translation_en.split(/[\s\-']+/).forEach(tok => addLat(tok, 70));
                if (s.name_ar) s.name_ar.split(/\s+/).forEach(tok => addAr(tok, 120));
                if (s.name_ur) s.name_ur.split(/\s+/).forEach(tok => addAr(tok, 120));
            }
        }
        for (let i = 0; i < FAMOUS_AYAH_ALIASES.length; i++) {
            const entry = FAMOUS_AYAH_ALIASES[i];
            for (let k = 0; k < entry.keys.length; k++) {
                const key = entry.keys[k];
                if (/[\u0600-\u06FF]/.test(key)) key.split(/\s+/).forEach(tok => addAr(tok, 110));
                else key.split(/\s+/).forEach(tok => addLat(tok, 105));
            }
        }
        _staticSuggestDict = { _surahCount: surahCount, latFreq, arFreq, arDisp };
        return _staticSuggestDict;
    }

    // Shared correction API across extraVocabArr + synonym keys + Surah names + famous aliases
    function suggestCorrection(rawQuery, extraVocabArr) {
        const raw = normalizeDigits(capQuery(rawQuery));
        if (!raw || raw.length < 2) return null;
        const base = getStaticSuggestDict();
        const isAr = /[\u0600-\u06FF]/.test(raw);

        if (isAr) {
            const arFreq = Object.assign(Object.create(null), base.arFreq);
            const arDisp = Object.assign(Object.create(null), base.arDisp);
            if (Array.isArray(extraVocabArr)) {
                for (let i = 0; i < extraVocabArr.length; i++) {
                    const item = String(extraVocabArr[i] || '');
                    if (!/[\u0600-\u06FF]/.test(item)) continue;
                    const parts = item.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD\u06DE\u06E9]/g, '').split(/\s+/);
                    for (let p = 0; p < parts.length; p++) {
                        const d = parts[p].trim();
                        const n = normArExact(d);
                        if (n && n.length >= 2) {
                            if (!arFreq[n]) { arFreq[n] = 150; arDisp[n] = d; }
                            else arFreq[n] = Math.max(arFreq[n], 150);
                        }
                    }
                }
            }
            const byLen = Object.create(null);
            const byPhon = Object.create(null);
            const arKeys = Object.keys(arFreq);
            for (let i = 0; i < arKeys.length; i++) {
                const w = arKeys[i];
                const f = arFreq[w];
                const d = arDisp[w] || w;
                const p = normArPhonetic(w);
                if (w.length >= 3) {
                    if (!byLen[w.length]) byLen[w.length] = [];
                    byLen[w.length].push({ w, d, f, p });
                }
                if (p.length >= 2 && (!byPhon[p] || f > byPhon[p].f)) {
                    byPhon[p] = { w, d, f };
                }
            }
            // Check famous Arabic phrase aliases first (e.g. آیتلکرسی -> آیت الکرسی)
            const qNormCompact = normArPhonetic(raw).replace(/\s+/g, '');
            const fList = getPreppedFamousAliases();
            for (let i = 0; i < fList.length; i++) {
                const entry = fList[i];
                if (entry.topicBoostOnly) continue;
                for (let k = 0; k < entry.keys.length; k++) {
                    const pk = entry.keys[k];
                    if (!pk.isAr) continue;
                    if (normArExact(raw) === pk.norm) return null;
                    if (qNormCompact.length >= 5 && (qNormCompact === pk.phon || damerauDist(qNormCompact, pk.phon, 1) <= 1)) {
                        return pk.raw;
                    }
                }
            }
            const toks = raw.split(/\s+/).filter(Boolean);
            let changed = false;
            const fixed = toks.map(tk => {
                const nw = normArExact(tk);
                if (!nw || arFreq[nw]) return tk;
                const hit = findBestArUrWordInBuckets(tk, byLen, byPhon);
                if (hit && normArExact(hit) !== nw) { changed = true; return hit; }
                return tk;
            });
            return changed ? fixed.join(' ') : null;
        }

        // Latin / English branch
        const qLat = normLatinOffline(raw);
        if (!qLat) return null;
        const qCompact = qLat.replace(/\s+/g, '');

        // 1. Check full-phrase famous alias correction (e.g. "aytul krusi" -> "ayatul kursi", "subhanalah" -> "subhanallah")
        const fList = getPreppedFamousAliases();
        let bestAlias = null;
        let bestAliasDist = 99;
        for (let i = 0; i < fList.length; i++) {
            const entry = fList[i];
            if (entry.topicBoostOnly) continue;
            for (let k = 0; k < entry.keys.length; k++) {
                const pk = entry.keys[k];
                if (pk.isAr) continue;
                if (qLat === pk.norm || qCompact === pk.compact) return null;
                if (qCompact.length >= 5 && pk.compact.length >= 5) {
                    const qPhon = phoneticWordKey(qCompact);
                    if (qPhon.length >= 5 && qPhon === pk.phon && bestAliasDist > 0) {
                        bestAlias = entry.keys[0].raw;
                        bestAliasDist = 0;
                    } else {
                        const maxE = pk.compact.length >= 10 ? 2 : 1;
                        const d = damerauDist(qCompact, pk.compact, maxE);
                        if (d <= maxE && (d <= 1 || sameOrTransposedStart(qCompact, pk.compact)) && d < bestAliasDist) {
                            bestAliasDist = d;
                            bestAlias = entry.keys[0].raw;
                        }
                    }
                }
            }
        }
        if (bestAlias) return bestAlias;

        // 2. Per-word correction against combined dictionary
        const latFreq = Object.assign(Object.create(null), base.latFreq);
        if (Array.isArray(extraVocabArr)) {
            for (let i = 0; i < extraVocabArr.length; i++) {
                const item = String(extraVocabArr[i] || '');
                if (/[\u0600-\u06FF]/.test(item)) continue;
                const words = item.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
                for (let w = 0; w < words.length; w++) {
                    const wd = words[w];
                    if (wd.length >= 4 && !EN_STOP_WORDS.has(wd) && /^[a-z]+$/.test(wd)) {
                        latFreq[wd] = Math.max(latFreq[wd] || 0, 140);
                    }
                }
            }
        }
        const byLen = Object.create(null);
        const byPhon = Object.create(null);
        const bySound = Object.create(null);
        const lKeys = Object.keys(latFreq);
        for (let i = 0; i < lKeys.length; i++) {
            const w = lKeys[i];
            const f = latFreq[w];
            if (!byLen[w.length]) byLen[w.length] = [];
            byLen[w.length].push({ w, f });
            const pk = phoneticWordKey(w);
            if (pk.length >= 4 && (!byPhon[pk] || f > byPhon[pk].f)) {
                byPhon[pk] = { w, f };
            }
            const sc = phoneticSoundCode(w);
            if (sc.length >= 3) {
                if (!bySound[sc]) bySound[sc] = [];
                bySound[sc].push({ w, f });
            }
        }
        const toks = raw.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
        let changed = false;
        const out = [];
        for (let i = 0; i < toks.length; i++) {
            const tk = toks[i];
            if (tk.length < 4 || EN_STOP_WORDS.has(tk) || latFreq[tk] || lookupOfflineSynonyms(tk)) {
                out.push(tk);
                continue;
            }
            const len = tk.length;
            const qPhon = phoneticWordKey(tk);
            const qSound = phoneticSoundCode(tk);
            const qFirstPhon = firstCharPhonetic(tk.charAt(0));
            let bestW = null;
            let bestR = -1;
            // Stage 0: exact phonetic sound-code bucket
            if (qSound.length >= 3 && bySound[qSound]) {
                const sb = bySound[qSound];
                for (let j = 0; j < sb.length; j++) {
                    const entry = sb[j];
                    const d = damerauDist(tk, entry.w, 3);
                    if (d > 3) continue;
                    const sameStart = firstCharPhonetic(entry.w.charAt(0)) === qFirstPhon ? 6000 : 0;
                    const distBonus = d <= 1 ? 3000 : (d === 2 ? 1500 : 500);
                    const r = 12000 + sameStart + distBonus + Math.round(Math.log(entry.f + 1) * 1000);
                    if (r > bestR) { bestR = r; bestW = entry.w; }
                }
            }
            // Stage A: 1-edit
            for (let d = -1; d <= 1; d++) {
                const b = byLen[len + d];
                if (!b) continue;
                for (let j = 0; j < b.length; j++) {
                    const entry = b[j];
                    if (damerauDist(tk, entry.w, 1) <= 1) {
                        const r = (entry.w.charAt(0) === tk.charAt(0) ? 10000 : (sameOrTransposedStart(tk, entry.w) ? 3000 : 0)) +
                            (phoneticWordKey(entry.w) === qPhon ? 4000 : 0) +
                            (qSound.length >= 3 && phoneticSoundCode(entry.w) === qSound ? 6000 : 0) +
                            (entry.w.length === len ? 500 : 0) + entry.f;
                        if (r > bestR) { bestR = r; bestW = entry.w; }
                    }
                }
            }
            // Stage B: phonetic key or 2-edit (len >= 6)
            if (!bestW && qPhon.length >= 4 && byPhon[qPhon]) {
                bestW = byPhon[qPhon].w;
            }
            if (!bestW && len >= 6) {
                for (let d = -2; d <= 2; d++) {
                    const b = byLen[len + d];
                    if (!b) continue;
                    for (let j = 0; j < b.length; j++) {
                        const entry = b[j];
                        if (!sameOrTransposedStart(tk, entry.w)) continue;
                        if (damerauDist(tk, entry.w, 2) <= 2) {
                            const r = (entry.w.charAt(0) === tk.charAt(0) ? 5000 : 2000) + (entry.w.length === len ? 300 : 0) + entry.f;
                            if (r > bestR) { bestR = r; bestW = entry.w; }
                        }
                    }
                }
            }
            if (bestW && bestW !== tk) {
                out.push(bestW);
                changed = true;
            } else {
                out.push(tk);
            }
        }
        return changed ? out.join(' ') : null;
    }

    function stripSurahPrefix(raw) {
        let s = normalizeDigits(String(raw || '').trim());
        let hadPrefix = false;
        const latRe = /^(?:surah|sura|surat|sorah|soorah|chapter|ch\.?)(?:\s+|[-:]+|$)/i;
        const arRe = /^(?:سورة|سورہ|سوره|سورۃ|سورت)(?:\s+|$)/u;
        if (latRe.test(s)) {
            s = s.replace(latRe, '').trim();
            hadPrefix = true;
        } else if (arRe.test(s)) {
            s = s.replace(arRe, '').trim();
            hadPrefix = true;
        }
        return { text: s, hadPrefix };
    }

    function phoneticSurahKey(str) {
        return String(str || '')
            .replace(/q/g, 'k')
            .replace(/v/g, 'w')
            .replace(/y/g, 'i')
            .replace(/e/g, 'i')
            .replace(/o/g, 'u');
    }

    function normLatinOffline(str) {
        let s = normalizeDigits(String(str || ''));
        if (/[^\x00-\x7F]/.test(s) && typeof s.normalize === 'function') {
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

    function scoreSmartOffline(haystackRaw, queryRaw) {
        const q = capQuery(queryRaw);
        if (!q) return 100;
        const hay = String(haystackRaw || '');
        if (!hay) return 0;
        // 1. Direct case-insensitive substring fast path
        if (hay.toLowerCase().includes(q.toLowerCase())) return 100;

        // 2. Arabic / Urdu diacritic-free, space-collapsed, phonetic & 1-edit Damerau-Levenshtein fallback
        if (/[\u0600-\u06FF]/.test(q)) {
            const hAr = normArExact(hay);
            const qAr = normArExact(q);
            if (!qAr) return 100;
            if (hAr.includes(qAr)) return 86;
            const toks = qAr.split(/\s+/).filter(t => t.length >= 2);
            if (toks.length > 0 && toks.every(t => hAr.includes(t))) return 86;
            const hArCompact = hAr.replace(/\s+/g, '');
            const qArCompact = qAr.replace(/\s+/g, '');
            if (qArCompact.length >= 4 && hArCompact.includes(qArCompact)) return 76;
            const hArPhon = normArPhonetic(hAr);
            const qArPhon = normArPhonetic(qAr);
            const hArPhonCompact = hArPhon.replace(/\s+/g, '');
            const qArPhonCompact = qArPhon.replace(/\s+/g, '');
            if (qArPhonCompact.length >= 4 && hArPhonCompact.includes(qArPhonCompact)) return 76;
            if (qArPhonCompact.length >= 6 && hArPhonCompact.replace(/ال/g, 'ل').includes(qArPhonCompact.replace(/ال/g, 'ل'))) return 76;
            if (qArPhon.length >= 2 && hArPhon.includes(qArPhon)) return 74;
            const hArWords = hAr ? hAr.split(/\s+/).filter(Boolean) : [];
            const hArPhonWords = hArWords.map(normArPhonetic);
            const qArToks = qAr.split(/\s+/).filter(t => t.length >= 2);
            if (qArToks.length > 0) {
                let minTier = 100;
                let allOk = true;
                for (let i = 0; i < qArToks.length; i++) {
                    const qt = qArToks[i];
                    const qp = normArPhonetic(qt);
                    if (hAr.includes(qt)) {
                        if (86 < minTier) minTier = 86;
                        continue;
                    }
                    let bestT = 0;
                    for (let j = 0; j < hArWords.length; j++) {
                        const hp = hArPhonWords[j];
                        if (!hp) continue;
                        if (qp.length >= 2 && hp === qp) { bestT = 74; break; }
                        if (qp.length >= 3 && hp.length >= 3 && damerauDist(qp, hp, 1) <= 1) {
                            if (70 > bestT) bestT = 70;
                        }
                    }
                    if (!bestT) { allOk = false; break; }
                    if (bestT < minTier) minTier = bestT;
                }
                if (allOk) return minTier;
            }
            return 0;
        }

        // 3. Phonetic / transliteration-normalized Latin match (supports hyphens, double vowels, dh/z, th/s, multi-word AND)
        const hLat = normLatinOffline(hay);
        const qLat = normLatinOffline(q);
        if (!qLat) return 100;
        const hWords = hLat ? hLat.split(' ') : [];
        const hCompact = hLat.replace(/\s+/g, '');
        const qCompact = qLat.replace(/\s+/g, '');
        if (qLat.length >= 4 && hLat.includes(qLat)) return 86;
        if (qLat.length <= 3 && hWords.some(w => w === qLat || (qLat.length >= 2 && w.startsWith(qLat)))) return 86;
        if (qCompact.length >= 5 && hCompact.includes(qCompact)) return 86;

        // 4. Semantic synonym fallback (whole query)
        const hArPhonLazy = /[\u0600-\u06FF]/.test(hay) ? normArPhonetic(hay) : '';
        const synMatchesHay = (synList) => {
            if (!Array.isArray(synList)) return false;
            return synList.some(syn => {
                if (/[\u0600-\u06FF]/.test(syn)) {
                    if (!hArPhonLazy) return false;
                    const sPhon = normArPhonetic(syn);
                    return sPhon && hArPhonLazy.includes(sPhon);
                }
                const sNorm = normLatinOffline(syn);
                if (!sNorm) return false;
                return sNorm.length <= 3 ? hWords.some(w => w.startsWith(sNorm)) : hLat.includes(sNorm);
            });
        };
        const syns = lookupOfflineSynonyms(q);
        if (synMatchesHay(syns)) return 80;

        // 5. Per-token normalized + synonym + fuzzy Damerau-Levenshtein/phonetic match (handles typos in Latin!)
        const rawToks = q.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(t => t.length >= 2 || /^\d+$/.test(t));
        const toks = qLat.split(/\s+/).filter(t => t.length >= 2 || /^\d+$/.test(t));
        if (!toks.length) return 0;
        // Skip expensive fuzzy word-by-word scanning on adversarial/code/symbol payloads or overly long queries
        const allowFuzzyScan = toks.length <= 4 && q.length <= 48 && !/[<>{}\[\]\\;*$^+=]/.test(q);
        let hRawWords = null;
        let minTier = 100;
        for (let idx = 0; idx < toks.length; idx++) {
            const tok = toks[idx];
            const rt = rawToks[idx] || tok;
            let bestT = 0;
            if (tok.length <= 3) {
                if (hWords.some(w => w === tok || (tok.length >= 2 && w.startsWith(tok)))) bestT = 86;
            } else {
                if (hLat.includes(tok) || (tok.length >= 5 && hCompact.includes(tok))) bestT = 86;
            }
            if (!bestT) {
                const tSyns = lookupOfflineSynonyms(tok) || (rt !== tok ? lookupOfflineSynonyms(rt) : null);
                if (synMatchesHay(tSyns)) bestT = 80;
            }
            if (!bestT && allowFuzzyScan && (tok.length >= 4 || rt.length >= 4)) {
                const maxWords = hWords.length < 48 ? hWords.length : 48;
                if (tok.length >= 4) {
                    for (let j = 0; j < maxWords; j++) {
                        const hw = hWords[j];
                        if (!hw || Math.abs(hw.length - tok.length) > 3) continue;
                        const fs = fuzzyWordMatchScore(tok, hw);
                        if (fs > bestT) {
                            bestT = fs;
                            if (bestT >= 74) break;
                        }
                    }
                }
                if (!bestT && rt.length >= 4 && rt !== tok) {
                    if (hRawWords === null) {
                        hRawWords = hay.slice(0, 360).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 3);
                    }
                    const maxRaw = hRawWords.length < 48 ? hRawWords.length : 48;
                    for (let j = 0; j < maxRaw; j++) {
                        const rw = hRawWords[j];
                        if (!rw || Math.abs(rw.length - rt.length) > 3) continue;
                        const fs = fuzzyWordMatchScore(rt, rw);
                        if (fs > bestT) {
                            bestT = fs;
                            if (bestT >= 74) break;
                        }
                    }
                }
            }
            if (!bestT) return 0;
            if (bestT < minTier) minTier = bestT;
        }
        return minTier;
    }

    function matchesSmartOffline(haystackRaw, queryRaw) {
        return scoreSmartOffline(haystackRaw, queryRaw) > 0;
    }

    const _surahIndexCache = (typeof WeakMap === 'function') ? new WeakMap() : null;

    function getPrecomputedSurahRec(s) {
        if (_surahIndexCache && s && typeof s === 'object') {
            const cached = _surahIndexCache.get(s);
            if (cached) return cached;
        }
        const syn = hasOwn(SURAH_SYNONYMS_OFFLINE, Number(s.id)) ? SURAH_SYNONYMS_OFFLINE[Number(s.id)] : '';
        const nameLat = normLatinOffline(s.name_en || '');
        const nameCore = nameLat.replace(/^(?:al|ar|as|ash|an|at|az|ad|adh|aj)\s+/, '').trim();
        const nameCompact = nameLat.replace(/\s+/g, '');
        const nameCompactDedup = nameCompact.replace(/([a-z])\1+/g, '$1');
        const nameCoreCompact = nameCore.replace(/\s+/g, '');
        const nameWords = nameLat ? nameLat.split(' ').filter(Boolean) : [];
        const coreWords = nameCore ? nameCore.split(' ').filter(Boolean) : [];
        const rawNameLow = String(s.name_en || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
        const rawCoreLow = rawNameLow.replace(/^(?:al|ar|as|ash|an|at|az|ad|adh|aj)\s+/, '').trim();
        const rawCoreWords = rawCoreLow ? rawCoreLow.split(' ').filter(Boolean) : [];
        const rawSynWords = syn ? syn.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 4) : [];
        const namePhon = phoneticSurahKey(nameCoreCompact);
        const transLat = normLatinOffline(s.translation_en || '');
        const transWords = transLat ? transLat.split(' ').filter(Boolean) : [];
        const synLat = normLatinOffline(syn);
        const synWords = synLat ? synLat.split(' ').filter(Boolean) : [];
        const synCompact = synLat.replace(/\s+/g, '');
        const allLat = `${nameLat} ${transLat} ${synLat} ${normLatinOffline(s.revelation || '')}`.trim();
        const allWords = allLat ? allLat.split(' ').filter(Boolean) : [];
        const arName = normArExact(s.name_ar || '');
        const urName = normArExact(s.name_ur || '');
        const arCore = arName.replace(/^ال/, '').trim();
        const urCore = urName.replace(/^ال/, '').trim();
        const arCorePhon = normArPhonetic(arCore);
        const urCorePhon = normArPhonetic(urCore);
        const arCoreCompactPhon = arCorePhon.replace(/\s+/g, '');
        const urCoreCompactPhon = urCorePhon.replace(/\s+/g, '');
        const synAr = normArExact(syn);
        const synArWords = synAr ? synAr.split(' ').filter(Boolean) : [];
        const synArPhonWords = synArWords.map(normArPhonetic);
        const allAr = `${arName} ${urName} ${synAr}`.trim();
        const rec = {
            idStr: String(s.id),
            nameLat, nameCore, nameCompact, nameCompactDedup, nameCoreCompact,
            nameWords, coreWords, rawCoreWords, rawSynWords, namePhon,
            transLat, transWords,
            synLat, synWords, synCompact,
            allLat, allWords,
            arName, urName, arCore, urCore,
            arCorePhon, urCorePhon, arCoreCompactPhon, urCoreCompactPhon,
            synAr, synArWords, synArPhonWords, allAr
        };
        if (_surahIndexCache && s && typeof s === 'object') _surahIndexCache.set(s, rec);
        return rec;
    }

    function scoreSurahMatch(s, queryRaw, opts) {
        if (!s) return 0;
        const raw = normalizeDigits(capQuery(queryRaw));
        if (!raw) return 1;
        const strictNumeric = !!(opts && opts.strictNumeric);
        const allowBarePrefix = !!(opts && opts.allowBarePrefix);
        const stripped = stripSurahPrefix(raw);
        const q = stripped.text;
        const hadPrefix = stripped.hadPrefix;
        if (!q) return allowBarePrefix ? 1 : 0;

        const rec = getPrecomputedSurahRec(s);

        // 1. Pure numeric query (e.g. "36", "Surah 2", "Chapter 18", "1")
        if (/^\d{1,3}$/.test(q)) {
            const num = parseInt(q, 10);
            if (Number(s.id) === num) return 1000;
            if (!strictNumeric && !hadPrefix && rec.idStr.startsWith(q)) return 620;
            return 0;
        }

        // 2. Arabic / Urdu query (supports "سورة يس", "سورہ ملک", "الرحمان", "بقرہ", "آل عمران", "ص", "ق")
        if (/[\u0600-\u06FF]/.test(q)) {
            const qAr = normArExact(q);
            if (!qAr) return 0;
            const qArCore = qAr.replace(/^ال/, '').trim();
            if (rec.arName === qAr || rec.urName === qAr) return 980;
            if (qArCore && (rec.arCore === qArCore || rec.urCore === qArCore)) return 960;
            if (qAr.length === 1) return 0; // Single Arabic char only matches exact Surah letter (ص / ق / ن) above
            if (rec.synArWords.includes(qAr) || (qArCore.length >= 2 && rec.synArWords.includes(qArCore))) return 880;
            if (qArCore.length >= 3 && (rec.arName.startsWith(qAr) || rec.urName.startsWith(qAr) || rec.arCore.startsWith(qArCore) || rec.urCore.startsWith(qArCore))) return 820;
            if (qArCore.length >= 3 && (rec.arName.includes(qAr) || rec.urName.includes(qAr) || rec.arCore.includes(qArCore) || rec.urCore.includes(qArCore))) return 760;
            if (qAr.length >= 3 && rec.synAr.includes(qAr)) return 740;
            const toks = qAr.split(/\s+/).filter(t => t.length >= 2);
            if (toks.length >= 2 && toks.every(t => rec.allAr.includes(t))) return 720;
            if (qArCore.length >= 3 && rec.synArWords.some(w => w.startsWith(qArCore))) return 680;
            // Arabic / Urdu keyboard phonetic & 1-edit Damerau-Levenshtein fallback (e.g. بکرہ -> البقرہ, یاسن -> یس, فاحتہ -> الفاتحہ, رہمان -> الرحمن)
            const qArPhon = normArPhonetic(qArCore);
            const qArCompactPhon = qArPhon.replace(/\s+/g, '');
            if (qArPhon.length >= 2) {
                if (rec.arCorePhon === qArPhon || rec.urCorePhon === qArPhon) return 710;
                if (rec.synArPhonWords.includes(qArPhon)) return 700;
            }
            if (qArCompactPhon.length >= 4 && (rec.arCoreCompactPhon === qArCompactPhon || rec.urCoreCompactPhon === qArCompactPhon)) return 695;
            if (qArPhon.length >= 3) {
                if ((rec.arCorePhon.length >= 3 && damerauDist(qArPhon, rec.arCorePhon, 1) <= 1) ||
                    (rec.urCorePhon.length >= 3 && damerauDist(qArPhon, rec.urCorePhon, 1) <= 1)) return 670;
                if (rec.synArPhonWords.some(w => w.length >= 3 && damerauDist(qArPhon, w, 1) <= 1)) return 650;
            }
            return 0;
        }

        // 3. Latin / English / Transliteration / Phonetic / Fuzzy query
        if (/^all+ah$/i.test(q)) return 0; // Avoid colliding with "Al-A'laa" / "Al-Alaq" after ah$ -> a normalization
        const qLat = normLatinOffline(q);
        if (!qLat) return 0;
        const qCore = qLat.replace(/^(?:al|ar|as|ash|an|at|az|ad|adh|aj)\s+/, '').trim();
        const qCompact = qLat.replace(/\s+/g, '');
        const qCompactDedup = qCompact.replace(/([a-z])\1+/g, '$1');
        const qCoreCompact = qCore.replace(/\s+/g, '');
        const qPhon = phoneticSurahKey(qCoreCompact);
        const qToks = qLat.split(/\s+/).filter(t => t.length >= 2 || /^\d+$/.test(t));

        // 3a. Exact Surah name or compact assimilated name (Al-Mulk, Almulk, Arrahman, Annas, Yaseen, Yasin, Nas)
        if (rec.nameLat === qLat || rec.nameCore === qCore || rec.nameCore === qLat) return 960;
        if (qCompact.length >= 3 && (rec.nameCompact === qCompact || rec.nameCompactDedup === qCompactDedup || rec.nameCoreCompact === qCoreCompact)) return 940;

        // 3b. Exact word inside Surah core name (e.g. "imran" in "Aal i Imraan", "nas" in "An Naas")
        if (qCore.length >= 2 && rec.coreWords.includes(qCore)) return 900;

        // 3c. Prefix match on Surah name / core name (e.g. "yas" -> Yaseen, "baq" -> Al Baqara, "nas" -> An Nasr)
        if (qCore.length >= 2 && (rec.nameCore.startsWith(qCore) || rec.nameLat.startsWith(qLat) || rec.coreWords.some(w => w.startsWith(qCore)))) return 840;
        if (qCompactDedup.length >= 4 && (rec.nameCompactDedup.startsWith(qCompactDedup) || rec.nameCoreCompact.startsWith(qCoreCompact))) return 830;

        // 3d. Phonetic key exact match (k<->q, e<->i, o<->u: Wakia -> Waqia, Bakara -> Baqara, Falak -> Falaq)
        if (qPhon.length >= 4 && rec.namePhon === qPhon) return 820;

        // 3e. Exact synonym phrase or word (whole-word padded - prevents "iman" matching "sulaiman" or "salah" matching "salamun"!)
        if ((qLat.length >= 3 || (qLat.length >= 2 && q.length >= 3)) && (rec.synWords.includes(qLat) || (qCore.length >= 3 && rec.synWords.includes(qCore)))) return 800;
        if (qLat.length >= 4 && (' ' + rec.synLat + ' ').includes(' ' + qLat + ' ')) return 790;
        if (qCompact.length >= 6 && rec.synCompact.includes(qCompact)) return 780;

        // 3f. Prefix on curated synonym words (require >= 5 chars so "sala" doesn't hit "salamun"!)
        if (qCore.length >= 5 && rec.synWords.some(w => w.startsWith(qCore))) return 750;

        // 3g. Adaptive fuzzy typo tolerance (4-char transpositions like khaf->kahf, mluk->mulk, noro->noor AND long typos like baqarahh, fathiah, mzzamil, aqarah, ikhlash, waaqiah, yaseeen, rahmaan, kafirun)
        const rawCoreLow = q.toLowerCase().replace(/^(?:al|ar|as|ash|an|at|az|ad|adh|aj)[\s\-]+/, '').replace(/[^a-z0-9]/g, '');
        if (qCoreCompact.length >= 4 || rawCoreLow.length >= 4) {
            if (qCoreCompact.length >= 4 && fuzzyWordMatch(qCoreCompact, rec.nameCoreCompact)) return 730;
            if (rawCoreLow.length >= 4 && rec.rawCoreWords.some(w => w.length >= 4 && fuzzyWordMatch(rawCoreLow, w))) return 730;
            if (rec.coreWords.some(w => w.length >= 4 && fuzzyWordMatch(qCoreCompact, w))) return 720;
            if (rawCoreLow.length >= 4 && rec.rawSynWords.some(w => w.length >= 4 && fuzzyWordMatch(rawCoreLow, w))) return 715;
            if (rec.namePhon.length >= 4 && qPhon.length >= 4 && (phoneticWordKey(qCoreCompact) === phoneticWordKey(rec.nameCoreCompact))) return 725;
            if (qCoreCompact.length >= 5 && rec.synWords.some(w => w.length >= 5 && fuzzyWordMatch(qCoreCompact, w))) return 705;
        }

        // 3h. English translation / meaning match (e.g. "cow", "cave", "opening", "women", "spider", "pilgrimage")
        if (qLat.length >= 3 && (rec.transWords.includes(qLat) || rec.transLat === qLat)) return 660;
        if (qLat.length >= 4 && rec.transLat.includes(qLat)) return 620;
        if (qCore.length >= 5 && rec.nameCore.includes(qCore)) return 650;

        // 3i. Multi-word ALL-token match across name + translation + synonyms (e.g. "char qul", "family of imran", "qul huwallah", "alam nashrah")
        if (qToks.length >= 2) {
            const meaningful = qToks.filter(t => !['al', 'ar', 'as', 'ash', 'an', 'at', 'az', 'ad', 'adh', 'the', 'of'].includes(t));
            const checkToks = meaningful.length ? meaningful : qToks;
            if (checkToks.every(t =>
                rec.allWords.some(w => w === t || (t.length >= 3 && w.startsWith(t))) ||
                (t.length >= 4 && (rec.allLat.includes(t) || editDistLeq1(t, rec.nameCoreCompact)))
            )) return 740;
        }

        return 0;
    }

    function rankSurahsOffline(surahs, queryRaw, opts) {
        if (!Array.isArray(surahs)) return [];
        const raw = normalizeDigits(capQuery(queryRaw));
        if (!raw) return surahs.slice();
        const scored = [];
        for (let i = 0; i < surahs.length; i++) {
            const s = surahs[i];
            const sc = scoreSurahMatch(s, raw, opts);
            if (sc > 0) scored.push({ s, sc });
        }
        scored.sort((a, b) => (b.sc - a.sc) || (a.s.id - b.s.id));
        // Adaptive precision cutoff: if exact Surah name/ID hit (>= 920) exists, drop low fuzzy/synonym-prefix noise (< 820)
        if (scored.length > 1 && scored[0].sc >= 920) {
            const tight = scored.filter(x => x.sc >= 820);
            if (tight.length) return tight.map(x => x.s);
        }
        return scored.map(x => x.s);
    }

    function matchesSurahOffline(s, queryRaw) {
        if (!queryRaw || !String(queryRaw).trim()) return true;
        return scoreSurahMatch(s, queryRaw, { strictNumeric: false, allowBarePrefix: true }) > 0;
    }

    // Shared Mushaf page-jump parser: supports 1-digit, 2-digit (10..99), and 3-digit (100..610) pages
    // e.g. "p 10", "p 42", "page 42", "pg 99", "صفحہ 50", "صفحة 604", "صفحہ ۵۰"
    function parsePageJump(rawQuery) {
        const raw = normalizeDigits(String(rawQuery || '').trim());
        if (!raw) return null;
        const m = raw.match(/^(?:page|pg|p|صفحہ|صفحة)\.?\s*([1-9][0-9]?|[1-5][0-9]{2}|60[0-9]|610)$/i);
        if (!m) return null;
        const page = parseInt(m[1], 10);
        return (page >= 1 && page <= 610) ? page : null;
    }

    // Shared universal Surah:Ayah reference parser:
    // Supports "2:255", "2 255", "2/255", "2.255", "2-255", "٢:٢٥٥", "Surah 2 Ayah 255",
    // "Baqarah 255", "Al-Baqarah:255", "Yaseen 58", "Mulk 14", "سورة يس 58", "سورہ بقرہ 255"!
    function parseQuranReference(queryRaw, surahs) {
        const list = Array.isArray(surahs) ? surahs : (global.QURAN_META && global.QURAN_META.surahs) || [];
        if (!list.length) return null;
        const raw = normalizeDigits(capQuery(queryRaw));
        if (!raw || parsePageJump(raw) !== null) return null;

        // 1. Pure numeric Surah + Ayah (with optional labels & ranges like "Surah 2 Ayah 255", "18 65", "18.65", "18;65", "18,65", "18،65", "18:60-65")
        const numMatch = raw.match(/^(?:(?:surah|sura|surat|chapter|ch\.?|سورة|سورہ|سوره|سورۃ)\s*)?(\d{1,3})\s*(?:[:：;؛,،\/.\-–_\*\s]+|\s*(?:ayah|ayat|aya|verse|v\.?|آية|آیت|ايت)\s*[:：;؛,،\/.\-–_\*\s]*)(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/i);
        if (numMatch) {
            const sNum = parseInt(numMatch[1], 10);
            const aNum = parseInt(numMatch[2], 10);
            const endNum = numMatch[3] ? parseInt(numMatch[3], 10) : aNum;
            const sObj = (sNum >= 1 && sNum <= 114) ? list.find(x => Number(x.id) === sNum) : null;
            if (sObj && aNum >= 1 && aNum <= sObj.verses) {
                const clampedEnd = Math.max(aNum, Math.min(sObj.verses, isNaN(endNum) ? aNum : endNum));
                return { surah: sObj, ayah: aNum, endAyah: clampedEnd, isNamedRef: false };
            }
            return null;
        }

        // 2. Named Surah + Ayah (e.g. "Yaseen 58", "kahf-65", "al-kahf 65", "Baqarah.255", "Surah Al-Kahf Ayah 10-15", "سورة يس 58")
        const namedMatch = raw.match(/^(.+?)\s*(?:(?:ayah|ayat|aya|verse|v\.?|آية|آیت|ايت)\s*[:：;؛,،\/.\-–_\s]*|[:：;؛,،\/.\-–_\s]+)(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/i);
        if (namedMatch) {
            const namePart = namedMatch[1].replace(/(?:ayah|ayat|aya|verse|آية|آیت|ايت)\s*$/i, '').trim();
            const aNum = parseInt(namedMatch[2], 10);
            const endNum = namedMatch[3] ? parseInt(namedMatch[3], 10) : aNum;
            if (!namePart || /^\d+$/.test(namePart) || /^(?:juz|para|j|page|pg|p|hizb|ruku|پارہ|صفحہ|صفحة|جزء)\.?$/i.test(namePart)) return null;
            let bestSurah = null;
            let bestScore = 0;
            for (let i = 0; i < list.length; i++) {
                const sc = scoreSurahMatch(list[i], namePart, { strictNumeric: true });
                if (sc > bestScore) { bestScore = sc; bestSurah = list[i]; }
            }
            if (bestSurah && bestScore >= 700 && aNum >= 1 && aNum <= bestSurah.verses) {
                const clampedEnd = Math.max(aNum, Math.min(bestSurah.verses, isNaN(endNum) ? aNum : endNum));
                return { surah: bestSurah, ayah: aNum, endAyah: clampedEnd, isNamedRef: true };
            }
        }
        return null;
    }

    const _topicIndexCache = (typeof WeakMap === 'function') ? new WeakMap() : null;

    function getPrecomputedTopicRec(t) {
        if (_topicIndexCache && t && typeof t === 'object') {
            const cached = _topicIndexCache.get(t);
            if (cached) return cached;
        }
        const syn = hasOwn(TOPIC_SYNONYMS_OFFLINE, t.slug || '') ? TOPIC_SYNONYMS_OFFLINE[t.slug || ''] : '';
        const titleLat = normLatinOffline(t.title || '');
        const slugLat = normLatinOffline(String(t.slug || '').replace(/-/g, ' '));
        const catLat = normLatinOffline(t.category || '');
        const synLat = normLatinOffline(syn);
        const introLat = normLatinOffline(t.intro || '');
        // Strip parenthesized surah citations like "At-Tawbah (9:14)" from keywords so searching "tawbah" doesn't rank Ayat-e-Shifa above Sayyid-ul-Istighfar!
        const kwNoRef = String(t.keywords || '').replace(/[A-Za-z'\-\s]{2,26}\(\d+:\d+(?:-\d+)?\)/g, ' ');
        const kwLat = normLatinOffline(kwNoRef);
        const titleWords = titleLat ? titleLat.split(' ').filter(Boolean) : [];
        const slugWords = slugLat ? slugLat.split(' ').filter(Boolean) : [];
        const synWords = synLat ? synLat.split(' ').filter(Boolean) : [];
        const catWords = catLat ? catLat.split(' ').filter(Boolean) : [];
        const kwWords = kwLat ? kwLat.split(' ').filter(Boolean) : [];
        const introWords = introLat ? introLat.split(' ').filter(Boolean) : [];
        const primaryWords = Array.from(new Set([...titleWords, ...slugWords, ...synWords]));
        const allWords = Array.from(new Set([...primaryWords, ...catWords, ...kwWords, ...introWords]));
        const urTitle = normArExact(t.title_ur || '');
        const urTitleWords = urTitle ? urTitle.split(' ').filter(Boolean) : [];
        const synAr = normArExact(syn);
        const synArWords = synAr ? synAr.split(' ').filter(Boolean) : [];
        const bodyAr = normArExact(`${t.category || ''} ${t.intro || ''} ${t.keywords || ''}`);
        const bodyArWords = bodyAr ? bodyAr.split(' ').filter(Boolean) : [];
        const rec = {
            titleLat, titlePadded: titleLat ? (' ' + titleLat + ' ') : '',
            titleCompact: titleLat.replace(/\s+/g, ''),
            slugLat, slugCompact: slugLat.replace(/\s+/g, ''),
            synLat, synPadded: synLat ? (' ' + synLat + ' ') : '',
            catLat, catPadded: catLat ? (' ' + catLat + ' ') : '',
            kwLat, kwPadded: kwLat ? (' ' + kwLat + ' ') : '',
            introLat, introPadded: introLat ? (' ' + introLat + ' ') : '',
            titleWords, slugWords, synWords, catWords, kwWords, introWords,
            primaryWords, allWords,
            urTitle, urTitlePadded: urTitle ? (' ' + urTitle + ' ') : '', urTitleWords,
            synAr, synArPadded: synAr ? (' ' + synAr + ' ') : '', synArWords,
            bodyAr, bodyArPadded: bodyAr ? (' ' + bodyAr + ' ') : '', bodyArWords
        };
        if (_topicIndexCache && t && typeof t === 'object') _topicIndexCache.set(t, rec);
        return rec;
    }

    function scoreTopicMatch(t, queryRaw) {
        if (!t) return 0;
        const raw = normalizeDigits(capQuery(queryRaw));
        if (!raw) return 1;
        const rec = getPrecomputedTopicRec(t);

        // 1. Arabic / Urdu query
        if (/[\u0600-\u06FF]/.test(raw)) {
            const qAr = normArExact(raw);
            if (!qAr) return 0;
            const qToks = qAr.split(/\s+/).filter(w => w.length >= 2);
            if (rec.urTitle === qAr) return 1000;
            if (rec.urTitle.startsWith(qAr)) return 950;
            if (rec.urTitlePadded.includes(' ' + qAr + ' ')) return 920;
            if (qAr.length >= 3 && rec.urTitleWords.some(w => w.startsWith(qAr))) return 880;
            if (rec.synArPadded.includes(' ' + qAr + ' ') || rec.synArWords.includes(qAr)) return 850;
            if (qAr.length >= 3 && rec.synArWords.some(w => w.startsWith(qAr))) return 800;
            if (qToks.length >= 2 && qToks.every(tk => rec.urTitle.includes(tk) || rec.synAr.includes(tk))) return 840;
            if (rec.bodyArPadded.includes(' ' + qAr + ' ')) return 660;
            if (qToks.length >= 2 && qToks.every(tk => rec.urTitle.includes(tk) || rec.synAr.includes(tk) || rec.bodyAr.includes(tk))) return 640;
            if (qAr.length >= 3 && rec.bodyArWords.some(w => w.startsWith(qAr))) return 580;
            // Arabic / Urdu phonetic & 1-edit typo fallback
            const qArPhon = normArPhonetic(qAr);
            if (qArPhon.length >= 2) {
                const matchArPhon = (w) => {
                    const wp = normArPhonetic(w);
                    if (!wp) return false;
                    return wp === qArPhon || (qArPhon.length >= 3 && wp.length >= 3 && damerauDist(qArPhon, wp, 1) <= 1);
                };
                if (rec.urTitleWords.some(matchArPhon) || rec.synArWords.some(matchArPhon)) return 720;
            }
            return 0;
        }

        // 2. Latin / English / Roman-Urdu query
        const qLat = normLatinOffline(raw);
        if (!qLat) return 0;
        const qCompact = qLat.replace(/\s+/g, '');
        const qToks = qLat.split(/\s+/).filter(w => w.length >= 2 || /^\d+$/.test(w));
        const rawKey = raw.toLowerCase().replace(/[^a-z0-9]/g, '');

        // Exact title or slug match (e.g. "Hajj", "Umrah", "Manzil", "Zakat", "Shirk", "Riba", "Jannah")
        if (rec.titleLat === qLat || rec.slugLat === qLat || (qCompact.length >= 3 && (rec.titleCompact === qCompact || rec.slugCompact === qCompact))) return 1000;
        // Title or slug starts with query (e.g. "hajj" -> "Hajj: Complete 5-Day...", "morning" -> "Morning & Evening...")
        if (rec.titleLat.startsWith(qLat + ' ') || rec.slugLat.startsWith(qLat + ' ') || (qLat.length >= 3 && (rec.titleLat.startsWith(qLat) || rec.slugLat.startsWith(qLat)))) return 950;
        // Exact phrase in title (e.g. "ganjul arsh" -> "Dua Ganjul Arsh", "shifa" -> "Ayat-e-Shifa", "qabar" -> "Visiting Qabar")
        if (rec.titlePadded.includes(' ' + qLat + ' ') || rec.titleWords.includes(qLat) || rec.slugWords.includes(qLat)) return 910;
        // Compact title contains compact query (e.g. "ganjul" / "ayateshifa" / "hizbulbahr")
        if (qCompact.length >= 5 && (rec.titleCompact.includes(qCompact) || rec.slugCompact.includes(qCompact))) return 890;
        // Prefix on title/slug word (e.g. "ganj" -> "Ganjul", "manz" -> "Manzil", "duro" -> "Durood")
        if (qLat.length >= 3 && (rec.titleWords.some(w => w.startsWith(qLat)) || rec.slugWords.some(w => w.startsWith(qLat)))) return 860;
        // Curated synonym exact phrase/word (e.g. "walidain", "qabristan", "istighfar", "tawaf", "jamarat", "qunoot", "istikhara")
        if (rec.synPadded.includes(' ' + qLat + ' ') || rec.synWords.includes(qLat)) return 830;
        // Multi-word ALL tokens in title + slug + synonyms
        if (qToks.length >= 2 && qToks.every(tk => rec.primaryWords.some(w => w === tk || (tk.length >= 3 && w.startsWith(tk))))) return 840;
        // Prefix on synonym word (>= 4 chars)
        if (qLat.length >= 4 && rec.synWords.some(w => w.startsWith(qLat))) return 790;
        // Adaptive fuzzy typo/phonetic match on title/slug/synonym word (e.g. "muraqba", "masael", "qaeda", "baynaat", "manzl", "darod", "istekhara")
        if (qCompact.length >= 4 && (rec.titleWords.some(w => w.length >= 4 && fuzzyWordMatch(qCompact, w)) || rec.slugWords.some(w => w.length >= 4 && fuzzyWordMatch(qCompact, w)))) return 770;
        if (qCompact.length >= 4 && rec.synWords.some(w => w.length >= 4 && fuzzyWordMatch(qCompact, w))) return 735;
        // Category whole-word match
        if (rec.catPadded.includes(' ' + qLat + ' ') || rec.catWords.includes(qLat)) return 680;
        // Keywords whole-word match (citation-stripped!)
        if (rec.kwPadded.includes(' ' + qLat + ' ') || rec.kwWords.includes(qLat)) return 640;
        // Intro whole-word match
        if (rec.introPadded.includes(' ' + qLat + ' ') || rec.introWords.includes(qLat)) return 560;
        // Multi-word ALL tokens across all fields
        if (qToks.length >= 2 && qToks.every(tk => rec.allWords.some(w => w === tk || (tk.length >= 3 && w.startsWith(tk))))) return 620;
        // Semantic Roman-Urdu / Islamic synonym expansion (e.g. "bimari" -> healing/shifa, "qarz" -> debt, "sadqa" -> charity)
        const syns = lookupOfflineSynonyms(raw);
        if (Array.isArray(syns)) {
            for (let i = 0; i < syns.length; i++) {
                const sNorm = normLatinOffline(syns[i]);
                if (!sNorm) continue;
                if (rec.titlePadded.includes(' ' + sNorm + ' ') || rec.titleWords.includes(sNorm) || rec.slugWords.includes(sNorm)) return 780;
                if (rec.synWords.includes(sNorm) || rec.catWords.includes(sNorm)) return 700;
            }
        }
        return 0;
    }

    function rankTopicsOffline(topics, queryRaw, opts) {
        if (!Array.isArray(topics)) return [];
        const raw = normalizeDigits(capQuery(queryRaw));
        if (!raw) return topics.slice();
        const scored = [];
        for (let i = 0; i < topics.length; i++) {
            const t = topics[i];
            const sc = scoreTopicMatch(t, raw);
            if (sc > 0) scored.push({ t, sc, i });
        }
        scored.sort((a, b) => (b.sc - a.sc) || (a.i - b.i));
        // Adaptive precision cutoff: if strong title/synonym hits (>= 830) exist, drop weak intro-only noise (< 650)
        if (scored.length > 2 && scored[0].sc >= 830) {
            const tight = scored.filter(x => x.sc >= 650);
            if (tight.length) return tight.map(x => x.t);
        }
        return scored.map(x => x.t);
    }

    function matchesTopicOffline(t, queryRaw) {
        if (!queryRaw || !String(queryRaw).trim()) return true;
        return scoreTopicMatch(t, queryRaw) > 0;
    }

    // Shared universal Juz / Para offline matcher & ranker:
    // Supports "30", "Juz 30", "Para 30", "پارہ 30", "۳۰", "Amma", "Amma Para", "Alif Lam Meem", "عم",
    // AND optionally matches which Juz a matched Surah starts in (e.g. "Yaseen" -> Juz 22)!
    function rankJuzOffline(juzList, queryRaw, surahs) {
        if (!Array.isArray(juzList)) return [];
        const raw = normalizeDigits(capQuery(queryRaw));
        if (!raw) return juzList.slice();
        const stripped = raw.replace(/^(?:juz|juzz|para|parah|paara|j|پارہ|پاره|جزء)(?:\s+|[-:]+|$)/iu, '').trim();
        const hadJuzPrefix = stripped !== raw;
        const q = stripped || raw;
        const scored = [];

        // 1. Numeric Juz (1..30)
        if (/^\d{1,2}$/.test(q)) {
            const num = parseInt(q, 10);
            juzList.forEach(j => {
                if (Number(j.juz) === num) scored.push({ j, sc: 1000 });
                else if (!hadJuzPrefix && String(j.juz).startsWith(q)) scored.push({ j, sc: 620 });
            });
            scored.sort((a, b) => (b.sc - a.sc) || (a.j.juz - b.j.juz));
            return scored.map(x => x.j);
        }

        const isAr = /[\u0600-\u06FF]/.test(q);
        const qAr = isAr ? normArExact(q) : '';
        const qLat = !isAr ? normLatinOffline(q.replace(/\b(juz|para|parah)\b/gi, ' ')) : '';
        const qCompact = qLat.replace(/\s+/g, '');

        juzList.forEach(j => {
            let sc = 0;
            if (isAr && qAr) {
                const arN = normArExact(j.name_ar || '');
                const urN = normArExact(j.name_ur || '');
                if (arN === qAr || urN === qAr) sc = 960;
                else if (arN.startsWith(qAr) || urN.startsWith(qAr)) sc = 880;
                else if (qAr.length >= 2 && (arN.includes(qAr) || urN.includes(qAr))) sc = 760;
            } else if (qLat) {
                const enN = normLatinOffline(j.name_en || '');
                const enC = enN.replace(/\s+/g, '');
                const enWords = enN.split(' ').filter(Boolean);
                if (enN === qLat || enC === qCompact) sc = 960;
                else if (enN.startsWith(qLat) || enWords.some(w => w === qLat)) sc = 880;
                else if (qLat.length >= 3 && (enWords.some(w => w.startsWith(qLat)) || enN.includes(qLat))) sc = 780;
                else if (qCompact.length >= 4 && enC.includes(qCompact)) sc = 740;
            }
            if (sc > 0) scored.push({ j, sc });
        });

        // 2. If user typed a Surah name on the Juz tab (e.g. "Yaseen" -> Juz 22, "Al-Mulk" -> Juz 29), include its starting Juz!
        if (!scored.length && Array.isArray(surahs) && surahs.length) {
            const sHits = rankSurahsOffline(surahs, raw, { strictNumeric: true });
            if (sHits.length > 0 && sHits.length <= 4) {
                const seenJ = new Set();
                sHits.forEach(s => {
                    for (let k = 0; k < juzList.length; k++) {
                        const j = juzList[k];
                        const [fs, fa] = String(j.from || '1:1').split(':').map(Number);
                        const [ts, ta] = String(j.to || '1:7').split(':').map(Number);
                        if ((s.id > fs || (s.id === fs && 1 >= fa)) && (s.id < ts || (s.id === ts && 1 <= ta))) {
                            if (!seenJ.has(j.juz)) { seenJ.add(j.juz); scored.push({ j, sc: 700 }); }
                            break;
                        }
                    }
                });
            }
        }
        scored.sort((a, b) => (b.sc - a.sc) || (a.j.juz - b.j.juz));
        return scored.map(x => x.j);
    }

    function scoreAyahIndex(index, queryOrCandidates, scope) {
        ensureNormalizedIndex(index);
        const rawList = Array.isArray(queryOrCandidates) ? queryOrCandidates.slice(0, 12) : [queryOrCandidates];
        const cands = rawList.map(prepareCandidateQuery).filter(c => c.raw.length > 0);
        if (!cands.length) {
            return { bestMatches: [], translationMatches: [], allMatches: [], totalMatches: 0, winningQuery: '', expandedTerms: [] };
        }

        const sc = scope || 'all';
        const arHits = [];
        const trHits = [];
        const seenVks = new Set();
        const candWins = new Map();
        const expandedTerms = [];
        let didYouMean = null;

        // -1. Direct Surah:Ayah / Named Reference resolution (works everywhere, e.g. 2:255, Baqarah 255, Yaseen 58, ٢:٢٥٥)
        const refHit = parseQuranReference(cands[0].raw);
        if (refHit && refHit.surah) {
            const vkRef = `${refHit.surah.id}:${refHit.ayah}`;
            const rv = index._byVk && index._byVk[vkRef];
            if (rv) {
                seenVks.add(rv.vk);
                arHits.push({ v: rv, score: 130, matchType: 'ref' });
                return {
                    bestMatches: [rv],
                    translationMatches: [],
                    allMatches: [{ v: rv, score: 130, matchType: 'ref' }],
                    totalMatches: 1,
                    winningQuery: cands[0].raw,
                    expandedTerms: []
                };
            }
        }

        // 0. Famous Romanized / Iconic Qur'an Ayah Aliases (strictly respects scope!)
        for (let ci = 0; ci < cands.length; ci++) {
            const famousVks = resolveFamousAyahKeys(cands[ci].raw, { scope: sc });
            for (let fi = 0; fi < famousVks.length; fi++) {
                const fv = index._byVk && index._byVk[famousVks[fi]];
                if (fv && !seenVks.has(fv.vk)) {
                    seenVks.add(fv.vk);
                    arHits.push({ v: fv, score: 120 - fi, matchType: 'famous' });
                }
            }
        }

        // 0b. Romanized Quranic Phrases (main-thread parity with search_worker.js)
        let matchedRomanPhrase = false;
        if (!cands[0].isAr) {
            const romPhrase = resolveRomanizedQuranPhraseOffline(cands[0].raw);
            if (romPhrase) {
                matchedRomanPhrase = true;
                const arPhraseCand = (romPhrase.ar && (sc === 'all' || sc === 'ar')) ? prepareCandidateQuery(romPhrase.ar) : null;
                const enPhraseCand = (romPhrase.en && (sc === 'all' || sc === 'en')) ? prepareCandidateQuery(romPhrase.en) : null;
                if (arPhraseCand && !expandedTerms.includes(arPhraseCand.raw)) expandedTerms.push(arPhraseCand.raw);
                if (enPhraseCand && !expandedTerms.includes(enPhraseCand.raw)) expandedTerms.push(enPhraseCand.raw);
                for (let i = 0; i < index.length; i++) {
                    const v = index[i];
                    if (seenVks.has(v.vk)) continue;
                    let phScore = 0;
                    let phType = '';
                    if (arPhraseCand && v._rmPadded.includes(' ' + arPhraseCand.rm + ' ')) {
                        phScore = 98; phType = 'ar-exact';
                    } else if (enPhraseCand && v._enPadded.includes(' ' + enPhraseCand.enPhrase + ' ')) {
                        phScore = 96; phType = 'en-exact';
                    }
                    if (phScore > 0) {
                        seenVks.add(v.vk);
                        arHits.push({ v, score: phScore, matchType: phType });
                    }
                }
            }
        }

        // 1. Direct scored scan across all 6,236 Ayahs
        if (!matchedRomanPhrase) {
            for (let i = 0; i < index.length; i++) {
                const v = index[i];
                if (seenVks.has(v.vk)) continue;
                let topScore = 0;
                let topType = '';
                let topCand = cands[0].raw;
                for (let ci = 0; ci < cands.length; ci++) {
                    const res = scoreSingleQueryOnVerse(v, cands[ci], sc);
                    const s = res.score - (ci * 0.5);
                    if (s > topScore) {
                        topScore = s;
                        topType = res.matchType;
                        topCand = cands[ci].raw;
                    }
                }
                if (topScore >= 60) {
                    seenVks.add(v.vk);
                    candWins.set(topCand, (candWins.get(topCand) || 0) + topScore);
                    const item = { v, score: topScore, matchType: topType };
                    if (topScore >= 86 || topType === 'ar-exact' || topType === 'ar-imlaei' || topType === 'ur-exact') {
                        arHits.push(item);
                    } else {
                        trHits.push(item);
                    }
                }
            }
        }

        // 2. Semantic Islamic / Roman-Urdu synonym expansion (normalized + phonetic + multi-word per-token) when direct hits are scarce (< 8)
        // Strictly respects scope (never injects English synonyms on scope='ur' or Urdu synonyms on scope='en'!)
        if ((arHits.length + trHits.length) < 8 && cands.length === 1 && !cands[0].isAr) {
            const rawStr = cands[0].raw;
            const synQueries = [];
            const fullSyns = lookupOfflineSynonyms(rawStr);
            if (Array.isArray(fullSyns) && fullSyns.length) {
                fullSyns.forEach(s => { if (!synQueries.includes(s)) synQueries.push(s); });
            } else if (cands[0].enToks.length >= 2) {
                // Multi-word Roman-Urdu per-token expansion (e.g. "allah sabr karne walon" -> "allah patience", "allah patient", "صبر")
                const contextToks = [];
                const tokSynLists = [];
                for (let ti = 0; ti < cands[0].enToks.length; ti++) {
                    const tk = cands[0].enToks[ti];
                    if (EN_STOP_WORDS.has(tk) || ROMAN_URDU_FILLERS.has(tk)) continue;
                    const tSyns = lookupOfflineSynonyms(tk);
                    if (Array.isArray(tSyns) && tSyns.length) {
                        tokSynLists.push(tSyns);
                    } else if (tk.length >= 3) {
                        contextToks.push(tk);
                    }
                }
                if (tokSynLists.length) {
                    const prefix = contextToks.join(' ');
                    tokSynLists.forEach((list) => {
                        list.forEach((syn) => {
                            const isArSyn = /[\u0600-\u06FF]/.test(syn);
                            const qStr = (!isArSyn && prefix) ? `${prefix} ${syn}` : syn;
                            if (!synQueries.includes(qStr)) synQueries.push(qStr);
                        });
                    });
                    // Also include bare English synonyms at slightly lower priority in case context token wasn't English
                    if (prefix) {
                        tokSynLists.forEach((list) => {
                            list.forEach((syn) => {
                                if (!/[\u0600-\u06FF]/.test(syn) && !synQueries.includes(syn)) synQueries.push(syn);
                            });
                        });
                    }
                }
            }
            if (synQueries.length) {
                const synCands = synQueries.map(prepareCandidateQuery).filter(c => {
                    if (!c.raw.length) return false;
                    if (sc === 'en' && c.isAr) return false;
                    if ((sc === 'ur' || sc === 'ar') && !c.isAr) return false;
                    return true;
                });
                synCands.forEach(c => { if (!expandedTerms.includes(c.raw)) expandedTerms.push(c.raw); });
                if (synCands.length) {
                    for (let i = 0; i < index.length; i++) {
                        const v = index[i];
                        if (seenVks.has(v.vk)) continue;
                        let bestSyn = 0;
                        for (let si = 0; si < synCands.length; si++) {
                            const res = scoreSingleQueryOnVerse(v, synCands[si], sc);
                            const scVal = res.score - (si * 0.75);
                            if (scVal > bestSyn) {
                                bestSyn = scVal;
                                if (bestSyn >= 94) break;
                            }
                        }
                        if (bestSyn >= 74) {
                            seenVks.add(v.vk);
                            trHits.push({ v, score: bestSyn, matchType: 'synonym' });
                        }
                    }
                }
            }
        }

        // 2b. 2-stage Damerau-Levenshtein & phonetic typo fallback when English/Latin query returns 0 hits (e.g. "patiance", "forgivness of sins", "allah patiance", "atience")
        if (arHits.length === 0 && trHits.length === 0 && cands.length === 1 && !cands[0].isAr && (sc === 'all' || sc === 'en')) {
            const toks = cands[0].enContentToks.length ? cands[0].enContentToks : cands[0].enToks;
            const typoQueries = [];
            let suggestedLabel = null;
            if (toks.length === 1 && toks[0].length >= 4) {
                const corrs = findTypoCorrections(index, toks[0]);
                if (corrs.length) {
                    suggestedLabel = corrs[0];
                    corrs.forEach(w => {
                        const syns = lookupOfflineSynonyms(w);
                        if (Array.isArray(syns)) {
                            syns.forEach(s => { if (!typoQueries.includes(s)) typoQueries.push(s); });
                        }
                        if (!typoQueries.includes(w)) typoQueries.push(w);
                    });
                }
            } else if (toks.length >= 2 && toks.length <= 6) {
                let anyFixed = false;
                const fixedParts = toks.map(tk => {
                    if (tk.length < 4 || EN_STOP_WORDS.has(tk) || lookupOfflineSynonyms(tk) || (index._enVocabFreq && index._enVocabFreq[tk])) {
                        return tk;
                    }
                    const corrs = findTypoCorrections(index, tk);
                    if (corrs.length && corrs[0] !== tk) {
                        anyFixed = true;
                        return corrs[0];
                    }
                    return tk;
                });
                if (anyFixed) {
                    const joined = fixedParts.join(' ');
                    suggestedLabel = joined;
                    typoQueries.push(joined);
                }
            }
            if (typoQueries.length) {
                const typoCands = typoQueries.map(prepareCandidateQuery).filter(c => {
                    if (!c.raw.length) return false;
                    if (sc === 'en' && c.isAr) return false;
                    return true;
                });
                typoCands.forEach(c => { if (!expandedTerms.includes(c.raw)) expandedTerms.push(c.raw); });
                if (!didYouMean && (suggestedLabel || typoQueries[0])) didYouMean = suggestedLabel || typoQueries[0];
                for (let i = 0; i < index.length; i++) {
                    const v = index[i];
                    if (seenVks.has(v.vk)) continue;
                    let bestTypo = 0;
                    for (let ti = 0; ti < typoCands.length; ti++) {
                        const res = scoreSingleQueryOnVerse(v, typoCands[ti], sc);
                        const scVal = res.score - (ti * 1.5);
                        if (scVal > bestTypo) bestTypo = scVal;
                    }
                    if (bestTypo >= 74) {
                        seenVks.add(v.vk);
                        trHits.push({ v, score: bestTypo, matchType: 'typo' });
                    }
                }
            }
        }

        // 2c. Arabic & Urdu Fiqh synonym fallback (e.g. وزو/وضو -> 5:6) + phonetic / 1-edit Damerau-Levenshtein fallback (ONLY when direct scan returned 0 hits!)
        if (arHits.length === 0 && trHits.length === 0 && cands.length === 1 && cands[0].isAr) {
            const qArPh = normArPhonetic(cands[0].raw).replace(/\s+/g, '');
            const AR_FIQH_FALLBACK = {
                'وزو': { label: 'وضو', terms: ['wash your faces', 'purify'] },
                'تيمم': { label: 'تیمم', terms: ['clean earth', 'sand'] },
                'تهجد': { label: 'تہجد', terms: ['night', 'vigil'] }
            };
            const fiqh = hasOwn(AR_FIQH_FALLBACK, qArPh) ? AR_FIQH_FALLBACK[qArPh] : null;
            if (fiqh) {
                didYouMean = fiqh.label;
                for (let fi = 0; fi < fiqh.terms.length; fi++) {
                    const fc = prepareCandidateQuery(fiqh.terms[fi]);
                    if (!expandedTerms.includes(fc.raw)) expandedTerms.push(fc.raw);
                    for (let i = 0; i < index.length; i++) {
                        const v = index[i];
                        if (seenVks.has(v.vk)) continue;
                        const res = scoreSingleQueryOnVerse(v, fc, sc === 'ar' || sc === 'ur' ? 'all' : sc);
                        if (res.score >= 80) {
                            seenVks.add(v.vk);
                            trHits.push({ v, score: res.score - fi, matchType: 'synonym' });
                        }
                    }
                    if (trHits.length > 0) break;
                }
            }
            if (arHits.length === 0 && trHits.length === 0) {
            ensureArUrVocabIndex(index);
            const arToks = cands[0].raw.split(/\s+/).filter(Boolean);
            let changed = false;
            const fixedAr = arToks.map(tk => {
                const nw = normArExact(tk);
                if (!nw || nw.length < 2) return tk;
                if (!cands[0].isUrduScript && index._arVocabFreq[nw]) return tk;
                if ((cands[0].isUrduScript || sc === 'ur' || sc === 'all') && index._urVocabFreq[normUrduSearch(tk)]) return tk;
                const corr = findArUrTypoCorrections(index, tk, cands[0].isUrduScript, sc);
                if (corr && normArExact(corr) !== nw) {
                    changed = true;
                    return corr;
                }
                return tk;
            });
            if (changed) {
                const arSug = fixedAr.join(' ');
                const arCand = prepareCandidateQuery(arSug);
                if (arCand.raw) {
                    didYouMean = arSug;
                    if (!expandedTerms.includes(arSug)) expandedTerms.push(arSug);
                    for (let i = 0; i < index.length; i++) {
                        const v = index[i];
                        if (seenVks.has(v.vk)) continue;
                        const res = scoreSingleQueryOnVerse(v, arCand, sc);
                        if (res.score >= 70) {
                            seenVks.add(v.vk);
                            trHits.push({ v, score: res.score, matchType: 'typo' });
                        }
                    }
                }
            }
            }
        }

        const sortHits = (a, b) => (b.score - a.score) || (a.v.s - b.v.s) || (a.v.a - b.v.a);
        arHits.sort(sortHits);
        trHits.sort(sortHits);

        // Adaptive precision cutoff: if exact Arabic/Imlaei phrase matches (>= 95) exist, don't dilute with fuzzy partial noise
        const isMultiWordAr = cands[0].isAr && !cands[0].isUrduScript && cands[0].rmToks.length >= 2;
        const hasExactPhrase = arHits.some(x => (x.matchType === 'ar-exact' || x.matchType === 'ar-imlaei') && x.score >= 95);
        const finalAr = hasExactPhrase
            ? arHits.filter(x => x.score >= (isMultiWordAr ? 94 : 90) || x.matchType === 'famous' || x.matchType === 'ref')
            : (arHits.length && arHits[0].score >= 92 ? arHits.filter(x => x.score >= 80) : arHits);
        const finalTr = hasExactPhrase
            ? (isMultiWordAr ? [] : trHits.filter(x => x.score >= 82))
            : trHits;

        let winningQuery = cands[0].raw;
        let maxW = -1;
        candWins.forEach((w, q) => { if (w > maxW) { maxW = w; winningQuery = q; } });

        // Collect English phrase-alt highlight terms for natural phrases (e.g. "despair" -> "lose hope")
        if (!cands[0].isAr) {
            cands[0].enContentToks.forEach(ct => {
                if (hasOwn(EN_PHRASE_ALTS, ct)) {
                    EN_PHRASE_ALTS[ct].forEach(p => { if (!expandedTerms.includes(p)) expandedTerms.push(p); });
                }
            });
        }

        const allMatches = [...finalAr, ...finalTr];
        return {
            bestMatches: finalAr.map(x => x.v),
            translationMatches: finalTr.map(x => x.v),
            allMatches,
            totalMatches: allMatches.length,
            winningQuery,
            expandedTerms,
            didYouMean,
            pageJump: parsePageJump(cands[0].raw)
        };
    }

    // Returns a Set of word indices inside rawArabic that accurately match the query (ZERO 1-char false highlights!)
    function getMatchedArabicWordIndices(rawArabic, queryStr) {
        const hitSet = new Set();
        const q = prepareCandidateQuery(queryStr);
        if (!q.isAr || q.isUrduScript || !q.rmToks.length) return hitSet;
        const PURE_ORN = /^[\uE000-\uF8FF\u06DD\u06DE\u06E9\u06D6-\u06DC\u0615•۝۞۩﴿﴾()\[\]]+$/;
        const rawWords = String(rawArabic || '').trim().split(/\s+/).filter(w => w && !PURE_ORN.test(w));

        // Expand each raw Mushaf word to its normalized Imlaei token(s), tracking which raw word index each came from
        // (e.g. یٰۤاَیُّهَا produces ['يا', 'ايها'] both mapped to word index 0!)
        const flatToks = [];
        for (let i = 0; i < rawWords.length; i++) {
            const expanded = normArRasm(rawWords[i]);
            if (!expanded) continue;
            expanded.split(' ').forEach(tok => {
                if (tok) flatToks.push({ tok, wordIdx: i });
            });
        }
        const qToks = q.rmToks.filter(t => t.length >= 1);
        if (!qToks.length || !flatToks.length) return hitSet;

        // 1. Try contiguous sliding window matching full query sequence
        const winLen = qToks.length;
        let bestWinStart = -1, bestWinScore = 0;
        for (let i = 0; i <= flatToks.length - winLen; i++) {
            let sc = 0;
            let matchedCount = 0;
            for (let k = 0; k < winLen; k++) {
                const mw = arWordsMatch(flatToks[i + k].tok, qToks[k]);
                if (mw > 0) { sc += mw; matchedCount++; }
            }
            const required = winLen <= 2 ? winLen : Math.ceil(winLen * 0.7);
            if (matchedCount >= required && sc > bestWinScore) {
                bestWinScore = sc;
                bestWinStart = i;
            }
        }
        if (bestWinStart >= 0 && bestWinScore >= winLen * 1.3) {
            for (let k = 0; k < winLen; k++) {
                if (arWordsMatch(flatToks[bestWinStart + k].tok, qToks[k]) > 0) {
                    hitSet.add(flatToks[bestWinStart + k].wordIdx);
                }
            }
            if (hitSet.size > 0) return hitSet;
        }

        // 2. Fallback: highlight individual strong word matches (proclitic-aware, >= 2 chars exact or >= 4 chars stem)
        for (let i = 0; i < flatToks.length; i++) {
            const ft = flatToks[i];
            if (qToks.some(qt => (qt.length >= 2 || winLen === 1) && arWordsMatch(ft.tok, qt) >= 1.3)) {
                hitSet.add(ft.wordIdx);
            }
        }
        return hitSet;
    }

    let liveVoiceState = { transcript: '', alts: [], finalized: false, silenceTimer: null, startWatchdog: null, finishTimer: null, maxSessionTimer: null, retryLangUsed: false, targetInputId: '' };
    let voicePrevFocus = null;
    let voiceKeyHandler = null;

    function clearLiveVoiceTimers() {
        if (liveVoiceState.silenceTimer) { clearTimeout(liveVoiceState.silenceTimer); liveVoiceState.silenceTimer = null; }
        if (liveVoiceState.startWatchdog) { clearTimeout(liveVoiceState.startWatchdog); liveVoiceState.startWatchdog = null; }
        if (liveVoiceState.finishTimer) { clearTimeout(liveVoiceState.finishTimer); liveVoiceState.finishTimer = null; }
        if (liveVoiceState.maxSessionTimer) { clearTimeout(liveVoiceState.maxSessionTimer); liveVoiceState.maxSessionTimer = null; }
    }

    function armNativeVoiceWatchdog() {
        if (liveVoiceState.startWatchdog) clearTimeout(liveVoiceState.startWatchdog);
        liveVoiceState.startWatchdog = setTimeout(() => {
            liveVoiceState.startWatchdog = null;
            if (activeNativeVoice && !liveVoiceState.finalized && !liveVoiceState.transcript) {
                stopActiveVoiceRecognition(false);
                toast('No speech detected - tap the mic to try again');
            }
        }, 11000);
        if (liveVoiceState.maxSessionTimer) clearTimeout(liveVoiceState.maxSessionTimer);
        liveVoiceState.maxSessionTimer = setTimeout(() => {
            liveVoiceState.maxSessionTimer = null;
            if (activeNativeVoice && !liveVoiceState.finalized) {
                stopActiveVoiceRecognition(!!liveVoiceState.transcript);
            }
        }, 30000);
    }

    function getNativeListeningPrompt(lang) {
        if (lang === 'en-US') return trUi('Listening (English)...', 'سن رہا ہے (انگریزی)...');
        if (lang === 'ur-PK') return trUi('Listening (Urdu)...', 'سن رہا ہے (اردو)...');
        return trUi('Listening - Recite any part of an Ayah...', 'سن رہا ہے - کسی بھی آیت کا حصہ تلاوت کریں...');
    }

    function setVoiceLang(lang) {
        if (['ar-SA', 'en-US', 'ur-PK'].includes(lang)) {
            const changed = (voiceLang !== lang);
            voiceLang = lang;
            const shortMap = { 'ar-SA': 'عربي', 'en-US': 'EN', 'ur-PK': 'اردو' };
            document.querySelectorAll('[data-ds-voice-lang]').forEach(b => {
                const act = b.getAttribute('data-ds-voice-lang') === voiceLang;
                b.classList.toggle('active', act);
                b.setAttribute('aria-pressed', act ? 'true' : 'false');
            });
            const cycleBtn = document.getElementById('ds-voice-lang-cycle');
            if (cycleBtn) {
                cycleBtn.textContent = shortMap[voiceLang] || 'عربي';
                cycleBtn.classList.toggle('is-ur', voiceLang === 'ur-PK');
            }
            document.querySelectorAll('.ae-voice-lang-pill').forEach(p => {
                p.textContent = shortMap[voiceLang] || 'عربي';
                p.classList.toggle('is-ur', voiceLang === 'ur-PK');
            });
            const lbl = isUiUr()
                ? { 'ar-SA': 'عربی (تلاوتِ آیت)', 'en-US': 'انگریزی', 'ur-PK': 'اردو' }
                : { 'ar-SA': 'Arabic (Recite Ayah)', 'en-US': 'English', 'ur-PK': 'Urdu (اردو)' };
            toast(trUi(`Voice Search Language: ${lbl[voiceLang]}`, `صوتی تلاش کی زبان: ${lbl[voiceLang]}`));
            if (changed && activeNativeVoice && global.AndroidBridge && typeof global.AndroidBridge.startVoiceSearch === 'function') {
                clearLiveVoiceTimers();
                liveVoiceState = {
                    transcript: '',
                    alts: [],
                    finalized: false,
                    silenceTimer: null,
                    startWatchdog: null,
                    finishTimer: null,
                    retryLangUsed: false,
                    targetInputId: liveVoiceState.targetInputId || 'ae-search-input'
                };
                updateVoiceLiveBar(true, getNativeListeningPrompt(voiceLang), '');
                armNativeVoiceWatchdog();
                try {
                    global.AndroidBridge.startVoiceSearch(voiceLang);
                } catch (_) {
                    onVoiceSearchError('Voice recognition unavailable on this device');
                }
            } else if (changed && activeWebRec) {
                const SR = global.SpeechRecognition || global.webkitSpeechRecognition;
                const prevBtn = document.querySelector('.ds-voice-mic-btn.listening');
                const prevInputId = liveVoiceState.targetInputId || 'ae-search-input';
                clearLiveVoiceTimers();
                liveVoiceState.finalized = true;
                const oldRec = activeWebRec;
                activeWebRec = null;
                try { oldRec.abort(); } catch (_) { try { oldRec.stop(); } catch (__) { } }
                if (SR) {
                    try {
                        startWebSpeechSession(SR, prevBtn, voiceLang, prevInputId);
                    } catch (_) {
                        document.querySelectorAll('.ds-voice-mic-btn.listening').forEach(b => b.classList.remove('listening'));
                        updateVoiceLiveBar(false);
                    }
                }
            }
        }
    }

    function isIOSDevice() {
        if (global.__mqIsIOS) return true;
        if (typeof document !== 'undefined' && document.documentElement) {
            const root = document.documentElement;
            if (root.classList && root.classList.contains('mq-ios-app')) return true;
            if (root.getAttribute('data-platform') === 'ios' || root.getAttribute('data-ios-native') === 'true') return true;
        }
        const ua = (navigator && navigator.userAgent) || '';
        return /iPad|iPhone|iPod/i.test(ua) || ((navigator && navigator.platform === 'MacIntel') && (navigator.maxTouchPoints || 0) > 1);
    }

    function ensureVoiceLiveBar() {
        let bar = document.getElementById('ds-voice-live-bar');
        if (bar) return bar;
        bar = document.createElement('div');
        bar.id = 'ds-voice-live-bar';
        bar.className = 'ds-voice-live-bar';
        bar.setAttribute('role', 'region');
        bar.setAttribute('aria-label', trUi('Voice Search', 'صوتی تلاش'));
        bar.setAttribute('tabindex', '-1');
        bar.innerHTML = `
            <div class="ds-vlb-top" style="flex-wrap:wrap;">
                <span class="ds-vlb-status" style="display:inline-flex; align-items:center; min-width:0;"><span class="ds-vlb-dot" aria-hidden="true" style="position:static; flex-shrink:0; margin-right:8px; display:inline-block;"></span><span id="ds-vlb-status-txt" role="status" aria-live="polite" style="min-width:0;">${trUi('Listening...', 'سن رہا ہے...')}</span></span>
                <div class="ds-vlb-lang-grp" style="display:inline-flex; align-items:center; flex-shrink:0;">
                    <button type="button" class="ds-mini-btn" data-ds-voice-lang="ar-SA" aria-pressed="false" style="margin-left:4px;">عربي</button>
                    <button type="button" class="ds-mini-btn" data-ds-voice-lang="en-US" aria-pressed="false" style="margin-left:4px;">EN</button>
                    <button type="button" class="ds-mini-btn" data-ds-voice-lang="ur-PK" aria-pressed="false" style="margin-left:4px;">اردو</button>
                </div>
            </div>
            <div id="ds-vlb-transcript" class="ds-vlb-transcript is-ar">${trUi('Recite any part of an Ayah...', 'کسی بھی آیت کا حصہ تلاوت کریں...')}</div>
            <div class="ds-vlb-actions">
                <button type="button" class="ds-mini-btn" id="ds-vlb-cancel">${trUi('Cancel', 'منسوخ')}</button>
                <button type="button" class="ds-mini-btn active" id="ds-vlb-search-now">${trUi('Search Now ✓', 'اب تلاش کریں ✓')}</button>
            </div>`;
        document.body.appendChild(bar);
        bar.querySelector('#ds-vlb-cancel').addEventListener('click', () => stopActiveVoiceRecognition(false));
        bar.querySelector('#ds-vlb-search-now').addEventListener('click', () => stopActiveVoiceRecognition(true));
        bar.querySelectorAll('[data-ds-voice-lang]').forEach((b) => {
            b.addEventListener('click', (e) => {
                e.stopPropagation();
                setVoiceLang(b.getAttribute('data-ds-voice-lang'));
            });
        });
        return bar;
    }

    function detachVoiceKeyHandler() {
        if (voiceKeyHandler) {
            document.removeEventListener('keydown', voiceKeyHandler);
            voiceKeyHandler = null;
        }
    }

    function updateVoiceLiveBar(open, statusTxt, transcriptTxt) {
        const bar = ensureVoiceLiveBar();
        const wasOpen = bar.classList.contains('open');
        bar.classList.toggle('open', !!open);
        if (document.body) document.body.classList.toggle('ae-has-voice-bar', !!open);
        if (!open) {
            detachVoiceKeyHandler();
            if (wasOpen && voicePrevFocus && typeof voicePrevFocus.focus === 'function' && document.contains(voicePrevFocus)) {
                try { voicePrevFocus.focus(); } catch (_) {}
            }
            voicePrevFocus = null;
            return;
        }
        if (!wasOpen) {
            voicePrevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            detachVoiceKeyHandler();
            voiceKeyHandler = (ev) => {
                if (!bar.classList.contains('open')) { detachVoiceKeyHandler(); return; }
                if (ev.key === 'Escape') {
                    ev.preventDefault();
                    stopActiveVoiceRecognition(false);
                    return;
                }
                if (ev.key === 'Tab') {
                    const list = bar.querySelectorAll('button:not([disabled]),[tabindex]:not([tabindex="-1"])');
                    if (!list.length) return;
                    const first = list[0], last = list[list.length - 1];
                    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
                    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
                }
            };
            document.addEventListener('keydown', voiceKeyHandler);
            const focusInit = bar.querySelector('#ds-vlb-cancel') || bar;
            try { focusInit.focus(); } catch (_) {}
        }
        const cancelBtn = document.getElementById('ds-vlb-cancel');
        const searchNowBtn = document.getElementById('ds-vlb-search-now');
        if (cancelBtn) cancelBtn.textContent = trUi('Cancel', 'منسوخ');
        if (searchNowBtn) searchNowBtn.textContent = trUi('Search Now ✓', 'اب تلاش کریں ✓');
        bar.setAttribute('dir', isUiUr() ? 'rtl' : 'ltr');
        const st = document.getElementById('ds-vlb-status-txt');
        const tr = document.getElementById('ds-vlb-transcript');
        if (st && statusTxt) {
            const cleanSt = String(statusTxt).replace(/^[\u{1F399}\uFE0F\s]+/u, '');
            if (st.textContent !== cleanSt) st.textContent = cleanSt;
        }
        if (tr) {
            const hasTranscript = !!String(transcriptTxt || '').trim();
            const isAr = /[\u0600-\u06FF]/.test(transcriptTxt || '') || voiceLang.startsWith('ar') || voiceLang.startsWith('ur');
            tr.classList.toggle('is-ar', isAr);
            if (hasTranscript) {
                tr.setAttribute('dir', isAr ? 'rtl' : 'ltr');
                tr.textContent = transcriptTxt;
            } else if (voiceLang.startsWith('ar')) {
                tr.setAttribute('dir', 'rtl');
                tr.innerHTML = isUiUr()
                    ? '<bdi dir="rtl" lang="ar">اِقْرَأْ أَيَّ جُزْءٍ مِنْ آيَةٍ...</bdi> <bdi dir="rtl" lang="ur" style="font-size:0.88rem; opacity:0.88;">(کوئی بھی آیت تلاوت کریں)</bdi>'
                    : '<bdi dir="rtl" lang="ar">اِقْرَأْ أَيَّ جُزْءٍ مِنْ آيَةٍ…</bdi> <bdi dir="ltr" lang="en" style="font-family:var(--font-ui,system-ui,sans-serif); font-size:0.82rem; opacity:0.86;">(Recite any Ayah)</bdi>';
            } else if (voiceLang.startsWith('ur')) {
                tr.setAttribute('dir', 'rtl');
                tr.innerHTML = isUiUr()
                    ? '<bdi dir="rtl" lang="ur">کوئی بھی آیت یا لفظ بولیں...</bdi>'
                    : '<bdi dir="rtl" lang="ur">کوئی بھی آیت یا لفظ بولیں…</bdi> <bdi dir="ltr" lang="en" style="font-family:var(--font-ui,system-ui,sans-serif); font-size:0.82rem; opacity:0.86;">(Speak Urdu or Ayah)</bdi>';
            } else {
                tr.setAttribute('dir', isUiUr() ? 'rtl' : 'ltr');
                tr.textContent = trUi('Speak Ayah keywords…', 'آیت یا موضوع کے الفاظ بولیں...');
            }
        }
        bar.querySelectorAll('[data-ds-voice-lang]').forEach((b) => {
            const act = b.getAttribute('data-ds-voice-lang') === voiceLang;
            b.classList.toggle('active', act);
            b.setAttribute('aria-pressed', act ? 'true' : 'false');
        });
    }

    function commitVoiceSearchResults(candidatesArr) {
        clearLiveVoiceTimers();
        activeNativeVoice = false;
        activeWebRec = null;
        liveVoiceState.finalized = true;
        updateVoiceLiveBar(false);
        document.querySelectorAll('.ds-voice-mic-btn.listening').forEach(b => b.classList.remove('listening'));
        const list = (Array.isArray(candidatesArr) ? candidatesArr : [candidatesArr])
            .map(x => String(x || '').trim())
            .filter(Boolean);
        if (!list.length) return;
        toast(`🎙️ Heard: ${list[0]}`);
        if (typeof onVoiceApplyCallback === 'function') {
            onVoiceApplyCallback(list[0], list);
        }
    }

    function stopActiveVoiceRecognition(commitIfHeard) {
        const heard = String(liveVoiceState.transcript || '').trim();
        const heardAlts = liveVoiceState.alts.slice();
        const alreadyDone = liveVoiceState.finalized;
        if (commitIfHeard && !alreadyDone && !heard && activeNativeVoice && global.AndroidBridge && typeof global.AndroidBridge.finishVoiceSearch === 'function') {
            if (liveVoiceState.finishTimer) return;
            clearLiveVoiceTimers();
            updateVoiceLiveBar(true, trUi('Finishing recognition...', 'آواز مکمل کی جا رہی ہے...'), '');
            try {
                global.AndroidBridge.finishVoiceSearch();
            } catch (_) {
                stopActiveVoiceRecognition(false);
                return;
            }
            liveVoiceState.finishTimer = setTimeout(() => {
                liveVoiceState.finishTimer = null;
                if (activeNativeVoice && !liveVoiceState.finalized) {
                    stopActiveVoiceRecognition(false);
                    toast('No voice heard - tap the mic and recite clearly');
                }
            }, 1600);
            return;
        }
        clearLiveVoiceTimers();
        liveVoiceState.finalized = true;
        if (activeWebRec) {
            const r = activeWebRec;
            activeWebRec = null;
            try { commitIfHeard ? r.stop() : r.abort(); } catch (_) { try { r.stop(); } catch (__) { } }
        }
        if (activeNativeVoice) {
            activeNativeVoice = false;
            if (global.AndroidBridge && typeof global.AndroidBridge.stopVoiceSearch === 'function') {
                try { global.AndroidBridge.stopVoiceSearch(); } catch (_) { }
            }
        }
        document.querySelectorAll('.ds-voice-mic-btn.listening').forEach(b => b.classList.remove('listening'));
        updateVoiceLiveBar(false);
        if (commitIfHeard && !alreadyDone && heard) {
            const cands = heardAlts.length ? heardAlts : [heard];
            commitVoiceSearchResults(cands);
        }
    }

    function openIOSDictationFallback(targetInputId, reasonMsg) {
        // On iPhone Home-Screen PWA (where Apple blocks webkitSpeechRecognition) or denied Safari dictation,
        // focus the search input immediately so 1 tap on the iPhone keyboard's built-in 🎙️ Dictation mic searches live!
        const inp = document.getElementById(targetInputId || 'ae-search-input') || document.getElementById('ae-search-input') || document.getElementById('search-surahs');
        if (inp) {
            try { inp.focus(); inp.click(); } catch (_) { }
        }
        toast(reasonMsg || '🎙️ iPhone tip: Tap the 🎙️ mic on your iPhone keyboard to recite any Ayah live (or open in Safari)');
    }

    function pauseAllPlayingAudioForMic() {
        try { if (global.AE && typeof global.AE.stopQuranAudio === 'function') global.AE.stopQuranAudio(false); } catch (_) { }
        try { if (global.AE && typeof global.AE.stopAudio === 'function') global.AE.stopAudio(); } catch (_) { }
        try {
            document.querySelectorAll('audio').forEach((a) => {
                if (a && !a.paused) a.pause();
            });
        } catch (_) { }
        try {
            if (global.Mushaf15Reader && typeof global.Mushaf15Reader.pauseAudio === 'function') {
                global.Mushaf15Reader.pauseAudio();
            }
        } catch (_) { }
        try {
            if (global.DeenPlus && typeof global.DeenPlus.stopChunkAudio === 'function') {
                global.DeenPlus.stopChunkAudio();
            }
        } catch (_) { }
        try {
            if (global.MaarifulQuran && typeof global.MaarifulQuran.stopPassageAudio === 'function') {
                global.MaarifulQuran.stopPassageAudio();
            }
        } catch (_) { }
    }

    function startWebSpeechSession(SR, btnEl, langToUse, targetInputId) {
        const isIOS = isIOSDevice();
        const rec = new SR();
        liveVoiceState = { transcript: '', alts: [], finalized: false, silenceTimer: null, startWatchdog: null, finishTimer: null, retryLangUsed: langToUse === 'ar', targetInputId: targetInputId || '' };
        const clearVoiceTimers = clearLiveVoiceTimers;

        rec.lang = langToUse;
        rec.continuous = false;
        rec.interimResults = true;
        try { rec.maxAlternatives = isIOS ? 1 : 5; } catch (_) { }

        rec.onresult = (ev) => {
            if (activeWebRec !== rec || liveVoiceState.finalized) return;
            if (liveVoiceState.startWatchdog) { clearTimeout(liveVoiceState.startWatchdog); liveVoiceState.startWatchdog = null; }
            if (!ev || !ev.results || !ev.results.length) return;
            let fullInterim = '';
            const alts = [];
            let hasFinal = false;
            for (let r = 0; r < ev.results.length; r++) {
                const res = ev.results[r];
                if (!res || !res[0]) continue;
                const t0 = String(res[0].transcript || '').trim();
                if (t0) fullInterim = (fullInterim ? fullInterim + ' ' : '') + t0;
                if (res.isFinal) {
                    hasFinal = true;
                    for (let a = 0; a < res.length; a++) {
                        const ta = String(res[a].transcript || '').trim();
                        if (ta && !alts.includes(ta)) alts.push(ta);
                    }
                }
            }
            if (fullInterim) {
                liveVoiceState.transcript = fullInterim;
                if (alts.length) liveVoiceState.alts = alts;
                else if (!liveVoiceState.alts.includes(fullInterim)) liveVoiceState.alts = [fullInterim];
                updateVoiceLiveBar(true, 'Hearing recitation…', fullInterim);
                if (liveVoiceState.silenceTimer) clearTimeout(liveVoiceState.silenceTimer);
                liveVoiceState.silenceTimer = setTimeout(() => {
                    if (activeWebRec === rec && !liveVoiceState.finalized && liveVoiceState.transcript) {
                        stopActiveVoiceRecognition(true);
                    }
                }, isIOS ? 1650 : 2100);
            }
            if (hasFinal && !liveVoiceState.finalized) {
                const finalList = alts.length ? alts : (fullInterim ? [fullInterim] : []);
                if (finalList.length) {
                    commitVoiceSearchResults(finalList);
                } else {
                    liveVoiceState.finalized = true;
                    clearVoiceTimers();
                    activeWebRec = null;
                    document.querySelectorAll('.ds-voice-mic-btn.listening').forEach(b => b.classList.remove('listening'));
                    updateVoiceLiveBar(false);
                }
            }
        };

        rec.onerror = (ev) => {
            if (activeWebRec !== rec) return;
            const code = (ev && ev.error) ? String(ev.error) : '';
            clearVoiceTimers();
            activeWebRec = null;
            document.querySelectorAll('.ds-voice-mic-btn.listening').forEach(b => b.classList.remove('listening'));
            updateVoiceLiveBar(false);
            if (liveVoiceState.transcript && !liveVoiceState.finalized && (code === 'aborted' || code === 'no-speech')) {
                commitVoiceSearchResults(liveVoiceState.alts.length ? liveVoiceState.alts : [liveVoiceState.transcript]);
                return;
            }
            liveVoiceState.finalized = true;
            if (code === 'not-allowed' || code === 'service-not-allowed') {
                if (isIOS) {
                    toast('🎙️ Enable iPhone Dictation (Settings › General › Keyboard) or tap the keyboard 🎙️ mic');
                } else {
                    toast('Microphone permission denied - allow mic access in browser settings');
                }
                return;
            }
            if (code === 'no-speech') {
                toast('No voice heard - tap 🎙️ and recite clearly');
                return;
            }
            if (code !== 'aborted') {
                toast(isIOS ? '🎙️ Tap 🎙️ again or use your iPhone keyboard 🎙️ Dictation mic' : 'Voice search paused. Tap the microphone to try again.');
            }
        };

        rec.onend = () => {
            if (activeWebRec !== rec) return;
            clearVoiceTimers();
            activeWebRec = null;
            document.querySelectorAll('.ds-voice-mic-btn.listening').forEach(b => b.classList.remove('listening'));
            updateVoiceLiveBar(false);
            if (!liveVoiceState.finalized && liveVoiceState.transcript) {
                commitVoiceSearchResults(liveVoiceState.alts.length ? liveVoiceState.alts : [liveVoiceState.transcript]);
            }
        };

        // Call rec.start() synchronously inside user gesture BEFORE touching UI; assign activeWebRec ONLY if start succeeds!
        rec.start();
        activeWebRec = rec;
        if (btnEl) btnEl.classList.add('listening');
        updateVoiceLiveBar(
            true,
            voiceLang.startsWith('ar')
                ? trUi('Listening (Arabic) - Recite Ayah...', 'سن رہا ہے (عربی) - آیت تلاوت کریں...')
                : getNativeListeningPrompt(voiceLang),
            ''
        );
        // Watchdog prevents Safari/iOS WebKit from hanging forever on "Listening..." if Speech API never fires onresult/onerror
        liveVoiceState.startWatchdog = setTimeout(() => {
            if (activeWebRec === rec && !liveVoiceState.finalized && !liveVoiceState.transcript) {
                stopActiveVoiceRecognition(false);
                toast(isIOS ? '🎙️ Tap the 🎙️ mic on your iPhone keyboard to recite & search' : 'No speech detected - tap 🎙️ to try again');
            }
        }, 9000);
    }

    function startVoiceQuranSearch(btnEl) {
        if (activeWebRec || activeNativeVoice) {
            stopActiveVoiceRecognition(!!liveVoiceState.transcript);
            return;
        }
        pauseAllPlayingAudioForMic();
        const targetInputId = (btnEl && btnEl.getAttribute && btnEl.getAttribute('data-ds-voice-search')) || 'ae-search-input';
        if (global.AndroidBridge && typeof global.AndroidBridge.startVoiceSearch === 'function') {
            clearLiveVoiceTimers();
            liveVoiceState = { transcript: '', alts: [], finalized: false, silenceTimer: null, startWatchdog: null, finishTimer: null, retryLangUsed: false, targetInputId };
            activeNativeVoice = true;
            if (btnEl) btnEl.classList.add('listening');
            updateVoiceLiveBar(true, getNativeListeningPrompt(voiceLang), '');
            armNativeVoiceWatchdog();
            try {
                global.AndroidBridge.startVoiceSearch(voiceLang);
            } catch (_) {
                onVoiceSearchError('Voice recognition unavailable on this device');
            }
            return;
        }
        // In iOS Home-Screen Standalone PWA, Apple silently blocks/hangs webkitSpeechRecognition;
        // focus the search input SYNCHRONOUSLY inside this tap gesture so the iPhone keyboard + Dictation mic opens immediately!
        const isIOSStandalonePwa = isIOSDevice() && (
            (global.DeenIOS && global.DeenIOS.isStandalone && !global.DeenIOS.isNativeIOS) ||
            (global.navigator && global.navigator.standalone === true)
        );
        if (isIOSStandalonePwa) {
            openIOSDictationFallback(targetInputId, '🎙️ Tap the 🎙️ Dictation mic on your iPhone keyboard to recite & search Ayahs live!');
            return;
        }
        const SR = global.SpeechRecognition || global.webkitSpeechRecognition;
        if (!SR) {
            if (isIOSDevice()) {
                openIOSDictationFallback(targetInputId, '🎙️ Tap the 🎙️ mic on your iPhone keyboard to recite & search Ayahs live!');
            } else {
                const inp = document.getElementById(targetInputId || 'ae-search-input');
                if (inp) { try { inp.focus(); } catch (_) { } }
                toast('Live voice search requires Chrome, Safari, or the Al-Ehsan App with mic permission');
            }
            return;
        }
        try {
            startWebSpeechSession(SR, btnEl, voiceLang, targetInputId);
        } catch (_) {
            activeWebRec = null;
            updateVoiceLiveBar(false);
            if (isIOSDevice()) {
                openIOSDictationFallback(targetInputId, '🎙️ Tap the 🎙️ mic on your iPhone keyboard, or allow Safari microphone access');
            } else {
                const inp = document.getElementById(targetInputId || 'ae-search-input');
                if (inp) { try { inp.focus(); } catch (_) { } }
                toast('Microphone permission needed for voice search - allow mic access in browser settings');
            }
        }
    }

    function onVoiceSearchInterim(partialText) {
        if (liveVoiceState.finalized || (!activeNativeVoice && !activeWebRec)) return;
        const t = String(partialText || '').trim();
        if (!t) return;
        if (liveVoiceState.startWatchdog) {
            clearTimeout(liveVoiceState.startWatchdog);
            liveVoiceState.startWatchdog = null;
        }
        liveVoiceState.transcript = t;
        liveVoiceState.alts = [t];
        updateVoiceLiveBar(true, trUi('Hearing recitation…', 'آواز سنی جا رہی ہے...'), t);
        if (activeNativeVoice) {
            if (liveVoiceState.silenceTimer) clearTimeout(liveVoiceState.silenceTimer);
            liveVoiceState.silenceTimer = setTimeout(() => {
                liveVoiceState.silenceTimer = null;
                if (activeNativeVoice && !liveVoiceState.finalized && liveVoiceState.transcript) {
                    stopActiveVoiceRecognition(true);
                }
            }, 2500);
        }
    }

    function onVoiceSearchResults(candidatesArr) {
        if (liveVoiceState.finalized || (!activeNativeVoice && !activeWebRec)) return;
        commitVoiceSearchResults(candidatesArr);
    }

    function onVoiceSearchResult(spokenArabic) {
        onVoiceSearchResults([spokenArabic]);
    }

    function onVoiceSearchError(msg) {
        if (liveVoiceState.finalized || (!activeNativeVoice && !activeWebRec)) return;
        clearLiveVoiceTimers();
        activeNativeVoice = false;
        liveVoiceState.finalized = true;
        document.querySelectorAll('.ds-voice-mic-btn.listening').forEach(b => b.classList.remove('listening'));
        updateVoiceLiveBar(false);
        if (msg) toast(msg);
    }

    function setVoiceCallback(fn) {
        onVoiceApplyCallback = typeof fn === 'function' ? fn : null;
    }

    function getVoiceLang() {
        return voiceLang;
    }

    function isVoiceListening() {
        return !!(activeWebRec || activeNativeVoice);
    }

    const api = {
        normalizeDigits,
        stripSurahPrefix,
        expandAlQuranNeoLigatures,
        normArExact,
        normArHamza,
        normArRasm,
        normArPhonetic,
        normUrduSearch,
        normLatinOffline,
        damerauDist,
        phoneticWordKey,
        phoneticSoundCode,
        lookupOfflineSynonyms,
        stemEnWord,
        resolveFamousAyahKeys,
        scoreAyahIndex,
        getMatchedArabicWordIndices,
        scoreSmartOffline,
        matchesSmartOffline,
        suggestCorrection,
        scoreSurahMatch,
        rankSurahsOffline,
        matchesSurahOffline,
        parsePageJump,
        parseQuranReference,
        scoreTopicMatch,
        rankTopicsOffline,
        matchesTopicOffline,
        rankJuzOffline,
        // Voice Search Engine
        setVoiceLang,
        getVoiceLang,
        isVoiceListening,
        setVoiceCallback,
        startVoiceQuranSearch,
        stopVoiceSearch: function (commit) { stopActiveVoiceRecognition(!!commit); },
        onVoiceSearchResult,
        onVoiceSearchResults,
        onVoiceSearchInterim,
        onVoiceSearchError
    };

    global.AESearchEngine = api;

    // Native AndroidBridge voice callback compatibility shim
    if (!global.DeenSuite) global.DeenSuite = {};
    if (!global.DeenSuite.onVoiceSearchResult) global.DeenSuite.onVoiceSearchResult = onVoiceSearchResult;
    if (!global.DeenSuite.onVoiceSearchResults) global.DeenSuite.onVoiceSearchResults = onVoiceSearchResults;
    if (!global.DeenSuite.onVoiceSearchInterim) global.DeenSuite.onVoiceSearchInterim = onVoiceSearchInterim;
    if (!global.DeenSuite.onVoiceSearchError) global.DeenSuite.onVoiceSearchError = onVoiceSearchError;
})(typeof window !== 'undefined' ? window : globalThis);
