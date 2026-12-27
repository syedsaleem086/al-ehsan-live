/* ============================================================================
 * Deterministic Arabic-to-Phonetic Transliteration Engine for Noorani Qaida
 * Zero dependencies, 100% offline, Tajweed-faithful for both English & Roman Urdu
 * Exposes window.QaidaPhonetic = { toPhonetic, getLetterName, VERSION }
 * ============================================================================ */
(function (root) {
  'use strict';

  const LETTER_NAMES = Object.assign(Object.create(null), {
    'ا': 'Alif', 'ب': 'Baa', 'ت': 'Taa', 'ث': 'Thaa', 'ج': 'Jeem',
    'ح': 'Haa', 'خ': 'Khaa', 'د': 'Daal', 'ذ': 'Dhaal', 'ر': 'Raa',
    'ز': 'Zaa', 'س': 'Seen', 'ش': 'Sheen', 'ص': 'Saad', 'ض': 'Daad',
    'ط': 'Taa', 'ظ': 'Zaa', 'ع': "'Ayn", 'غ': 'Ghayn', 'ف': 'Faa',
    'ق': 'Qaaf', 'ك': 'Kaaf', 'ک': 'Kaaf', 'ل': 'Laam', 'م': 'Meem',
    'ن': 'Noon', 'و': 'Waaw', 'ه': 'Haa', 'ہ': 'Haa', 'ء': 'Hamzah',
    'ی': 'Yaa', 'ي': 'Yaa', 'ے': 'Yaa', 'ى': 'Yaa', 'ة': 'Taa',
    'أ': 'Alif', 'إ': 'Alif', 'آ': 'Alif', 'ٱ': 'Alif', 'ؤ': 'Waaw', 'ئ': 'Yaa'
  });

  const CONS = Object.assign(Object.create(null), {
    'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh',
    'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh',
    'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': "'", 'غ': 'gh',
    'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
    'و': 'w', 'ه': 'h', 'ي': 'y', 'ة': 't', 'ء': "'"
  });

  const SUN_SET = new Set(['ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ل', 'ن']);

  const MUQATTAAT_MAP = Object.assign(Object.create(null), {
    'الٓمّٓ': 'Alif Laam Meem',
    'الٓمّٓصٓ': 'Alif Laam Meem Saad',
    'الٓرٰ': 'Alif Laam Raa',
    'الٓمّٓرٰ': 'Alif Laam Meem Raa',
    'كٓهٰیٰعٓصٓ': "Kaaf Haa Yaa 'Ayn Saad",
    'كٓهٰيٰعٓصٓ': "Kaaf Haa Yaa 'Ayn Saad",
    'طٰهٰ': 'Taa Haa',
    'طٰسٓمّٓ': 'Taa Seen Meem',
    'طٰسٓ': 'Taa Seen',
    'یٰسٓ': 'Yaa Seen',
    'يٰسٓ': 'Yaa Seen',
    'صٓ': 'Saad',
    'حٰمٓ': 'Haa Meem',
    'عٓسٓقٓ': "'Ayn Seen Qaaf",
    'قٓ': 'Qaaf',
    'نٓ': 'Noon'
  });

  const WAQF_SIGN_MAP = Object.assign(Object.create(null), {
    'م': 'Waqf Lazim',
    'مـ': 'Waqf Lazim',
    'ط': 'Waqf Mutlaq',
    'ج': 'Waqf Jaiz',
    'ز': 'Waqf Mujawwaz',
    'ص': 'Waqf Murakhkhas',
    'لا': 'Laa (No Stop)',
    'صلے': 'Al-Wasl Awla',
    'صَلٰے': 'Al-Wasl Awla',
    'قف': 'Qif (Stop)',
    'سكتة': 'Saktah',
    'وقفة': 'Waqfah',
    '○': 'Ayah End'
  });

  const STOP_SKIP_SET = new Set(['قف', 'صلے', 'صَلٰے', 'وقفة', 'سكتة']);
  const T27_MARK_SET = new Set(['ط', 'ج', 'م', 'مـ', 'ق', 'ز', 'ص', 'لا', 'ک', 'ك']);

  function getLetterName(ch) {
    if (!ch) return '';
    const clean = String(ch).replace(/[\u200C\u200D\u0640\s]/g, '');
    return LETTER_NAMES[clean] || clean;
  }

  function isCombining(cp) {
    return (
      (cp >= 0x064B && cp <= 0x065F) ||
      cp === 0x0670 ||
      (cp >= 0x0610 && cp <= 0x061A) ||
      (cp >= 0x06DC && cp <= 0x06ED) ||
      (cp >= 0xF64A && cp <= 0xF66F)
    );
  }

  function parseSlots(rawWord) {
    // Convert tatweel-carried hamza (ـٔ / ـٕ) into explicit Hamza (ء) BEFORE stripping tatweel!
    let w = rawWord
      .replace(/\u0640[\u0654\u0655]/g, 'ء')
      .replace(/[\u200C\u200D\u0640]/g, '')
      .replace(/[یىے]/g, 'ي')
      .replace(/ک/g, 'ك')
      .replace(/[ہھ]/g, 'ه');

    const slots = [];
    for (let i = 0; i < w.length; i++) {
      const ch = w[i];
      const cp = ch.charCodeAt(0);
      if (isCombining(cp)) continue;
      const slot = {
        base: ch,
        carrier: null,
        shadda: false,
        sukun: false,
        sifr: false,
        iqlab: false,
        vowel: null,
        madd: false
      };
      if (ch === 'أ' || ch === 'إ') { slot.base = 'ء'; slot.carrier = 'ا'; }
      else if (ch === 'آ') { slot.base = 'ء'; slot.carrier = 'ا'; slot.vowel = 'aa'; slot.madd = true; }
      else if (ch === 'ٱ') { slot.base = 'ا'; }
      else if (ch === 'ؤ') { slot.base = 'ء'; slot.carrier = 'و'; }
      else if (ch === 'ئ') { slot.base = 'ء'; slot.carrier = 'ي'; }

      let j = i + 1;
      while (j < w.length && isCombining(w.charCodeAt(j))) {
        const mc = w.charCodeAt(j);
        if (mc === 0x0651) slot.shadda = true;
        else if (mc === 0x0652) slot.sukun = true;
        else if (mc === 0x06DF || mc === 0x06E0 || mc === 0x06E1) slot.sifr = true;
        else if (mc === 0x06E2 || mc === 0x06ED || (mc >= 0xF64A && mc <= 0xF66F)) slot.iqlab = true;
        else if (mc === 0x0653 || mc === 0x06E4) slot.madd = true;
        else if (mc === 0x064E) slot.vowel = 'a';
        else if (mc === 0x0650) slot.vowel = 'i';
        else if (mc === 0x064F) slot.vowel = 'u';
        else if (mc === 0x064B) slot.vowel = 'an';
        else if (mc === 0x064D) slot.vowel = 'in';
        else if (mc === 0x064C) slot.vowel = 'un';
        else if (mc === 0x0670) slot.vowel = 'aa';
        else if (mc === 0x0656) slot.vowel = 'ee';
        else if (mc === 0x0657) slot.vowel = 'oo';
        j++;
      }
      i = j - 1;
      slots.push(slot);
    }
    return slots;
  }

  function hasAnyDiacritic(slots) {
    return slots.some(function (s) {
      return !!(s.vowel || s.sukun || s.shadda || s.madd || s.sifr);
    });
  }

  function isAllahWord(slots) {
    const bare = slots.map(function (s) { return s.base; }).join('');
    // Match اللّٰه, لِلّٰهِ, بِاللّٰهِ, وَاللّٰهُ, فَاللّٰهُ, اَللّٰهُمَّ (exclude اِلٰهَ which has single Lam)
    const lCount = slots.filter(function (s) { return s.base === 'ل'; }).length;
    if (lCount < 2) return false;
    return /^(?:[وفبلك]?ا?لله|ال?لهم)$/.test(bare) && slots.some(function (s) { return s.base === 'ل' && (s.shadda || s.vowel === 'aa'); });
  }

  function decodeWord(slots, prevWordPhon, nextSlots, isFirstInClause, isLastInClause, waqfEnd) {
    // Delete Sifr Mustadeer silent letters (Takhti 25: اَفَاۡئِنْ -> اَفَئِنْ)
    const active = slots.filter(function (s) { return !s.sifr; });
    if (!active.length) return '';

    // Special sacred Allah word handling
    if (isAllahWord(active)) {
      const bare = active.map(function (s) { return s.base; }).join('');
      const last = active[active.length - 1];
      let endV = last.vowel === 'i' ? 'i' : (last.vowel === 'a' ? 'a' : (last.vowel === 'u' ? 'u' : ''));
      if (isLastInClause && waqfEnd && last.base === 'ه') endV = '';
      if (bare.endsWith('لهم')) return 'Allaahumma';
      if (bare === 'لله') return 'lillaah' + endV;
      if (bare === 'بالله') return 'billaah' + endV;
      if (bare.startsWith('والله')) return 'wallaah' + endV;
      if (bare.startsWith('فالله')) return 'fallaah' + endV;
      if (bare.startsWith('تالله')) return 'tallaah' + endV;
      return (isFirstInClause ? 'Allaah' : 'llaah') + endV;
    }

    // Indo-Pak silent waw-chair words: صَلٰوة / زَكٰوة / حَیٰوة / مِشْكٰوة
    const cleaned = [];
    for (let i = 0; i < active.length; i++) {
      const s = active[i];
      const prev = i > 0 ? active[i - 1] : null;
      const nxt = i + 1 < active.length ? active[i + 1] : null;
      // Waw carrying Khara Zabar (ٰ) before Taa Marbuta (ة) -> vowel 'aa' on previous consonant, skip waw
      if (s.base === 'و' && s.vowel === 'aa' && !s.shadda && nxt && nxt.base === 'ة' && cleaned.length) {
        cleaned[cleaned.length - 1].vowel = 'aa';
        continue;
      }
      // Bare silent waw right after Khara Zabar (e.g. صَلٰوةَ)
      if (s.base === 'و' && !s.vowel && !s.sukun && !s.shadda && prev && prev.vowel === 'aa' && nxt && nxt.base === 'ة') {
        continue;
      }
      // Bare final Alif Maqsura / Ya after Khara Zabar (مُوْسٰی, عَلٰی, حَتّٰی)
      if (s.base === 'ي' && !s.vowel && !s.sukun && !s.shadda && prev && prev.vowel === 'aa' && i === active.length - 1) {
        continue;
      }
      // Silent plural Alif al-Fariqah (اٰمَنُوْا, اَقِیْمُوا)
      if (s.base === 'ا' && !s.vowel && !s.sukun && !s.shadda && i === active.length - 1 && prev && prev.base === 'و' && (prev.sukun || !prev.vowel)) {
        continue;
      }
      // Silent Alif after Fathatan (بًا -> ban)
      if (s.base === 'ا' && !s.vowel && !s.sukun && !s.shadda && prev && prev.vowel === 'an') {
        continue;
      }
      cleaned.push(Object.assign({}, s));
    }

    let out = '';
    let startIdx = 0;

    // Definite article Al- (ال)
    if (cleaned.length >= 3 && cleaned[0].base === 'ا' && !cleaned[0].vowel && !cleaned[0].sukun && cleaned[1].base === 'ل' && !cleaned[1].vowel) {
      const c2 = cleaned[2];
      if (c2.shadda && SUN_SET.has(c2.base)) {
        const sunC = CONS[c2.base] || '';
        out += (isFirstInClause ? 'a' : '') + sunC + '-';
        cleaned[2] = Object.assign({}, c2, { shadda: false });
        startIdx = 2;
      } else if (cleaned[1].sukun || !cleaned[1].shadda) {
        out += isFirstInClause ? 'al-' : 'l-';
        startIdx = 2;
      }
    } else if (cleaned.length >= 2 && cleaned[0].base === 'ا' && !cleaned[0].vowel && !cleaned[0].sukun && !cleaned[0].shadda) {
      // Hamzat-ul-Wasl at start of verb/noun
      if (isFirstInClause) out += 'i';
      startIdx = 1;
    }

    for (let i = startIdx; i < cleaned.length; i++) {
      const s = cleaned[i];
      const nxt = i + 1 < cleaned.length ? cleaned[i + 1] : null;
      const isLast = (i === cleaned.length - 1);

      // Bare Alif: skip connecting Hamzat-ul-Wasl (e.g. وَالْقَمَرِ, وَالشَّمْسِ), else prolong previous 'a'
      if (s.base === 'ا' && !s.vowel && !s.sukun && !s.shadda) {
        const nxt2 = i + 2 < cleaned.length ? cleaned[i + 2] : null;
        const isWasl = nxt && (nxt.sukun || (nxt.base === 'ل' && !nxt.vowel && (nxt.sukun || (nxt2 && nxt2.shadda && SUN_SET.has(nxt2.base)))));
        if (!isWasl && out.endsWith('a') && !out.endsWith('aa')) out += 'a';
        continue;
      }
      // Leading bare Alif with vowel = Hamza
      let c = '';
      if (s.base === 'ا') {
        c = '';
      } else if (s.base === 'ء') {
        c = (i === 0 && isFirstInClause) ? '' : "'";
      } else if (s.base === 'ة') {
        c = (isLast && isLastInClause && waqfEnd) ? 'h' : 't';
      } else {
        c = CONS[s.base] || '';
      }

      // Skip bare Lam Shamsiyyah mid-word (e.g., وَالشَّمْسِ -> wash-shamsi)
      if (s.base === 'ل' && !s.vowel && !s.sukun && !s.shadda && nxt && nxt.shadda && SUN_SET.has(nxt.base)) {
        continue;
      }
      // Skip connecting Alif after prefix و/ف/ب/ل/ك (وَالْقَمَرِ -> wal-qamari)
      if (s.base === 'ا' && !s.vowel && !s.sukun && !s.shadda && i > 0) {
        continue;
      }

      // Maddah Ya (i + یْ/ی) and Leen Ya (a + یْ)
      if (s.base === 'ي' && (s.sukun || (!s.vowel && !s.shadda)) && i > startIdx) {
        if (out.endsWith('i') && !out.endsWith('ee') && !out.endsWith('ai')) {
          out = out.slice(0, -1) + 'ee';
          continue;
        }
        if (out.endsWith('a') && !out.endsWith('aa')) {
          out = out.slice(0, -1) + 'ai';
          continue;
        }
      }
      // Maddah Waw (u + وْ/و) and Leen Waw (a + وْ)
      if (s.base === 'و' && (s.sukun || (!s.vowel && !s.shadda)) && i > startIdx) {
        if (out.endsWith('u') && !out.endsWith('oo') && !out.endsWith('au')) {
          out = out.slice(0, -1) + 'oo';
          continue;
        }
        if (out.endsWith('a') && !out.endsWith('aa')) {
          out = out.slice(0, -1) + 'au';
          continue;
        }
      }

      // Shaddah doubles consonant (avoid doubling digraph start awkwardly: sh -> shsh -> sh-sh, clean double)
      if (s.shadda && c) {
        if (c === "'") out += "'";
        else out += c + c;
      } else {
        out += c;
      }

      // Vowel emission (with Waqf stopping rule on final letter)
      let v = s.vowel || '';
      if (isLast && isLastInClause && waqfEnd) {
        if (v === 'an' && s.base !== 'ة') v = 'aa';
        else if (v === 'a' || v === 'i' || v === 'u' || v === 'in' || v === 'un' || v === 'an') v = '';
      }

      // Cross-word Iqlab (n/tanween + b -> m)
      if (s.iqlab || (isLast && nextSlots && nextSlots.length && nextSlots[0].base === 'ب' && (v === 'an' || v === 'in' || v === 'un' || (s.base === 'ن' && s.sukun)))) {
        if (v === 'an') v = 'am';
        else if (v === 'in') v = 'im';
        else if (v === 'un') v = 'um';
        else if (s.base === 'ن' && s.sukun && out.endsWith('n')) out = out.slice(0, -1) + 'm';
      }

      // Intra-word Madd Alif when Alif follows with Fatha (handled above) or Madd mark on vowel
      if (s.madd && v === 'a') v = 'aa';
      else if (s.madd && v === 'i') v = 'ee';
      else if (s.madd && v === 'u') v = 'oo';

      out += v;
    }

    return out.replace(/^'+/, '').replace(/''+/g, "'");
  }

  function toPhonetic(ar, takhtiId, lang, opts) {
    if (!ar) return '';
    const o = opts || {};
    const tid = Number(takhtiId) || 0;
    const raw = String(ar).trim();
    if (!raw) return '';

    const cleanRaw = raw.replace(/[○❖•۔\u060D؀؎؂()[\]۱-۹0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleanRaw) return '';

    // Exact Muqatta'at & Waqf sign lookups
    if (MUQATTAAT_MAP[cleanRaw]) return MUQATTAAT_MAP[cleanRaw];
    if (tid === 26 && WAQF_SIGN_MAP[cleanRaw]) return WAQF_SIGN_MAP[cleanRaw];
    if (cleanRaw === 'وْ') return 'waaw sakinah';
    if (cleanRaw === 'یْ' || cleanRaw === 'يْ') return 'yaa sakinah';

    // Single bare Arabic letter (e.g. Takhti 1 or Spotlight letter chip)
    const strippedSingle = cleanRaw.replace(/[\u200C\u200D\u0640]/g, '');
    if (strippedSingle.length === 1 && LETTER_NAMES[strippedSingle]) {
      return LETTER_NAMES[strippedSingle];
    }

    // Compound letter spelling mode (Takhti 2 or explicit parts / unvowelled compound)
    if (Array.isArray(o.parts) && o.parts.length >= 2) {
      return o.parts.map(getLetterName).join(' + ');
    }
    const rawTokens = cleanRaw.split(/\s+/).filter(Boolean);
    if (tid === 2 || (rawTokens.length === 1 && !hasAnyDiacritic(parseSlots(rawTokens[0])) && strippedSingle.length >= 2)) {
      const chars = Array.from(strippedSingle).filter(function (ch) { return !!LETTER_NAMES[ch]; });
      if (chars.length >= 2) return chars.map(getLetterName).join(' + ');
    }

    const waqfEnd = o.waqf === true || /[○۔]$/.test(raw) || tid === 17;

    // Split into clauses on Arabic comma
    const clauses = raw.split(/[،,]+/);
    const outClauses = [];

    for (let ci = 0; ci < clauses.length; ci++) {
      const cText = clauses[ci].replace(/[○❖•۔\u060D؀؎؂()[\]۱-۹0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (!cText) continue;
      const toks = cText.split(/\s+/).filter(Boolean);
      const filtered = [];
      for (let ti = 0; ti < toks.length; ti++) {
        const tk = toks[ti];
        if (STOP_SKIP_SET.has(tk)) continue;
        if (tid === 27 && T27_MARK_SET.has(tk)) continue;
        filtered.push(tk);
      }
      const parsed = filtered.map(parseSlots);
      const decoded = [];
      for (let wi = 0; wi < parsed.length; wi++) {
        const prevP = wi > 0 ? decoded[wi - 1] : '';
        const nextS = wi + 1 < parsed.length ? parsed[wi + 1] : null;
        let piece = decodeWord(
          parsed[wi],
          prevP,
          nextS,
          wi === 0,
          wi === parsed.length - 1,
          waqfEnd && ci === clauses.length - 1
        );
        // Smooth joining with previous word when current word starts with llaah/l-/sun-assim
        if (wi > 0 && decoded.length && (/^(llaah|l-|[a-z]{1,2}-)/.test(piece))) {
          let prev = decoded.pop();
          // Shorten trailing long vowel before Hamzat-ul-Wasl (فِی اللّٰهِ -> fillaahi, قَالُوْا -> qaalul-)
          prev = prev.replace(/aa$/, 'a').replace(/ee$/, 'i').replace(/oo$/, 'u');
          piece = prev + (piece.startsWith('llaah') ? '' : '') + piece;
        }
        if (piece) decoded.push(piece);
      }
      if (decoded.length) outClauses.push(decoded.join(' '));
    }

    return outClauses.join(', ').replace(/\s+/g, ' ').trim();
  }

  const QaidaPhonetic = {
    VERSION: '1.0.0',
    toPhonetic: toPhonetic,
    getLetterName: getLetterName,
    LETTER_NAMES: LETTER_NAMES
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = QaidaPhonetic;
  }
  if (root) {
    root.QaidaPhonetic = QaidaPhonetic;
  }
})(typeof window !== 'undefined' ? window : globalThis);
