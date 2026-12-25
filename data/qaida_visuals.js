/* ==========================================================================
   NOORANI QAIDA (HARDOI EDITION) - TAJWEED & MAKHARIJ SVG GRAPHICS ENGINE
   window.QAIDA_VISUALS = {
     renderNoonMapSvg, renderMeemMapSvg, renderMaddMeterSvg,
     renderQalqalahWaveSvg, renderGhunnahSvg, renderIstilaComparisonSvg,
     renderLaamRaaSvg, renderHarakatStripSvg, renderWaqfSignalIcon,
     renderTakhtiVisual, renderProgressRingSvg, renderAudioEqSvg,
     renderMilestoneBadges, renderDotAnatomySvg, renderVoiceWaveformSvg
   }
   100% Zero-Raster Inline SVG | 8 Heritage Themes + Okabe-Ito Colorblind Safe
   Strict Single-Language (ur | ro | en) | Exclusive AlQuran Neo v5x1 & Jameel Noori Nastaleeq
   ========================================================================== */
(function (root) {
  'use strict';

  var uidCounter = 0;
  var stylesInjected = false;

  var URDU_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  var NON_CONNECTORS = { 'ا': 1, 'د': 1, 'ذ': 1, 'ر': 1, 'ز': 1, 'و': 1, 'ء': 1 };

  var ISTILA_PAIRS = [
    {
      key: 'sad',
      heavy: 'ص',
      light: 'س',
      label: 'ص / س',
      heavyUr: 'صاد (پُر / مستعلیہ)',
      heavyRo: 'Saad (Pur / Heavy)',
      heavyEn: 'Saad (Heavy / Elevated)',
      lightUr: 'سین (باریک / مستفلہ)',
      lightRo: 'Seen (Bareek / Light)',
      lightEn: 'Seen (Light / Flat)',
      tipUr: 'صاد میں زبان کی جڑ اوپر اٹھتی ہے اور آواز منہ میں گونجتی ہے؛ سین میں زبان ہموار اور آواز باریک رہتی ہے۔',
      tipRo: 'Saad mein zaban ki jar oopar uthti hai aur aawaz munh mein goonjti hai; Seen mein zaban hamwar aur aawaz bareek rehti hai.',
      tipEn: 'For Saad, the back tongue elevates toward the soft palate creating deep resonance; for Seen, the tongue stays flat with a bright crisp whistle.'
    },
    {
      key: 'taa',
      heavy: 'ط',
      light: 'ت',
      label: 'ط / ت',
      heavyUr: 'طا (پُر / سب سے مضبوط)',
      heavyRo: 'Taa (Pur / Heavy)',
      heavyEn: 'Taa (Heavy / Emphatic)',
      lightUr: 'تا (باریک)',
      lightRo: 'Taa (Bareek / Light)',
      lightEn: 'Taa (Light)',
      tipUr: 'دونوں کا مخرج ایک ہے، مگر طا میں زبان پیچھے سے اوپر اٹھ کر تالو سے قریب ہوتی ہے اور آواز پُر نکلتی ہے۔',
      tipRo: 'Dono ka makhraj ek hai, magar Taa (ط) mein zaban peechhe se oopar uth kar taalu ke qareeb hoti hai aur aawaz pur nikalti hai.',
      tipEn: 'Both share the upper-incisor gum root, but Taa (ط) raises the posterior tongue for full-mouth weight while Taa (ت) stays light and crisp.'
    },
    {
      key: 'qaf',
      heavy: 'ق',
      light: 'ك',
      label: 'ق / ك',
      heavyUr: 'قاف (پُر / اقصیٰ لسان)',
      heavyRo: 'Qaaf (Pur / Deep Back)',
      heavyEn: 'Qaaf (Heavy / Uvular)',
      lightUr: 'کاف (باریک / آگے تالو)',
      lightRo: 'Kaaf (Bareek / Palatal)',
      lightEn: 'Kaaf (Light / Velar)',
      tipUr: 'قاف زبان کی سب سے پچھلی جڑ اور نرم تالو سے پُر ادا ہوتا ہے؛ کاف ذرا آگے سخت تالو سے باریک نکلتا ہے۔',
      tipRo: 'Qaaf zaban ki sab se pichhli jar aur narm taalu se pur ada hota hai; Kaaf zara aage sakht taalu se bareek nikalta hai.',
      tipEn: 'Qaaf strikes the soft palate deep at the back with elevated weight; Kaaf shifts slightly forward against the hard palate with light release.'
    },
    {
      key: 'dad',
      heavy: 'ض',
      light: 'د',
      label: 'ض / د',
      heavyUr: 'ضاد (پُر / زبان کی کروٹ)',
      heavyRo: 'Daad (Pur / Side Edge)',
      heavyEn: 'Daad (Heavy / Lateral)',
      lightUr: 'دال (باریک / زبان کی نوک)',
      lightRo: 'Daal (Bareek / Tip)',
      lightEn: 'Daal (Light / Dental)',
      tipUr: 'ضاد زبان کی کروٹ اور اوپر کی داڑھوں سے پُر اور استطالت کے ساتھ ادا ہوتا ہے؛ دال زبان کی نوک سے باریک نکلتی ہے۔',
      tipRo: 'Daad zaban ki karwat aur oopar ki daarhon se pur aur istitalat ke saath ada hota hai; Daal zaban ki nok se bareek nikalti hai.',
      tipEn: 'Daad presses the side edge of the tongue against upper molars with back elevation; Daal taps lightly at the upper incisor roots.'
    },
    {
      key: 'zaa',
      heavy: 'ظ',
      light: 'ذ',
      label: 'ظ / ذ',
      heavyUr: 'ظا (پُر / نرمی و موٹائی)',
      heavyRo: 'Zaa (Pur / Heavy Soft)',
      heavyEn: 'Dhaa (Heavy Interdental)',
      lightUr: 'ذال (باریک / نرم)',
      lightRo: 'Dhaal (Bareek / Light)',
      lightEn: 'Dhaal (Light Interdental)',
      tipUr: 'دونوں میں زبان کی نوک اوپر کے سامنے کے دانتوں کے کنارے پر لگتی ہے؛ ظا میں زبان کی جڑ اوپر اٹھ کر آواز پُر کرتی ہے۔',
      tipRo: 'Dono mein zaban ki nok oopar ke daanton ke kinare par lagti hai; Zaa (ظ) mein zaban ki jar oopar uth kar aawaz pur karti hai.',
      tipEn: 'Both place the tongue tip at the upper teeth edge; Dhaa (ظ) raises the tongue root for thick resonance while Dhaal (ذ) stays thin and soft.'
    },
    {
      key: 'khaa',
      heavy: 'خ',
      light: 'ح',
      label: 'خ / ح',
      heavyUr: 'خا (پُر / ادنیٰ حلق)',
      heavyRo: 'Khaa (Pur / Upper Throat)',
      heavyEn: 'Khaa (Heavy Upper Throat)',
      lightUr: 'حا (باریک / وسطِ حلق)',
      lightRo: 'Haa (Bareek / Mid Throat)',
      lightEn: 'Haa (Light Mid Throat)',
      tipUr: 'خا اوپری حلق سے پُر اور واضح خراش کے ساتھ ادا ہوتی ہے؛ حا درمیانی حلق سے صاف اور باریک ہوا کے ساتھ نکلتی ہے۔',
      tipRo: 'Khaa oopri halq se pur aur waazeh kharash ke saath ada hoti hai; Haa darmiyani halq se saaf aur bareek hawa ke saath nikalti hai.',
      tipEn: 'Khaa emerges high in the throat with heavy back elevation; Haa flows smoothly from the middle throat with clear light breath.'
    },
    {
      key: 'ghayn',
      heavy: 'غ',
      light: 'ع',
      label: 'غ / ع',
      heavyUr: 'غین (پُر / ادنیٰ حلق)',
      heavyRo: 'Ghayn (Pur / Upper Throat)',
      heavyEn: 'Ghayn (Heavy Upper Throat)',
      lightUr: 'عین (باریک / وسطِ حلق)',
      lightRo: 'Ayn (Bareek / Mid Throat)',
      lightEn: 'Ayn (Light Mid Throat)',
      tipUr: 'غین حلق کے اوپری حصے سے پُر اور گہری آواز سے ادا ہوتا ہے؛ عین درمیانی حلق سے صاف اور باریک نکلتی ہے۔',
      tipRo: 'Ghayn halq ke oopri hisse se pur aur gehri aawaz se ada hota hai; Ayn darmiyani halq se saaf aur bareek nikalti hai.',
      tipEn: 'Ghayn resonates thickly at the upper throat near the soft palate; Ayn articulates cleanly and lightly in the middle throat.'
    }
  ];

  /* ------------------------------------------------------------------------
     INTERNAL HELPERS
     ------------------------------------------------------------------------ */
  function uid(prefix) {
    uidCounter += 1;
    return 'qv_' + prefix + '_' + uidCounter;
  }

  function normLang(l) {
    if (l === 'ur' || l === 'ro' || l === 'en') return l;
    if (l === 'both') return 'en';
    if (root.NQ && typeof root.NQ.lang === 'function') {
      var nl = root.NQ.lang();
      if (nl === 'ur' || nl === 'ro' || nl === 'en') return nl;
    }
    if (typeof document !== 'undefined' && document.documentElement) {
      var dl = document.documentElement.getAttribute('data-lang');
      if (dl === 'ur' || dl === 'ro' || dl === 'en') return dl;
    }
    return 'ur';
  }

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/\u2014/g, '-')
      .replace(/\u2013/g, '-')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function tr(lang, ur, ro, en) {
    var l = normLang(lang);
    if (l === 'en') return en || ro || ur || '';
    if (l === 'ro') return ro || en || ur || '';
    return ur || ro || en || '';
  }

  function numTxt(lang, n) {
    var s = String(n);
    if (normLang(lang) !== 'ur') return s;
    return s.replace(/[0-9]/g, function (d) {
      return URDU_DIGITS[parseInt(d, 10)] || d;
    });
  }

  function svgFontAttr(lang, baseSize) {
    var l = normLang(lang);
    if (l === 'ur') {
      var urSz = Math.round((baseSize || 12) * 1.24 * 10) / 10;
      return 'font-family="\'Jameel Noori Nastaleeq\', serif" font-weight="normal" font-size="' + urSz + '" direction="rtl" unicode-bidi="isolate"';
    }
    return 'font-family="\'Inter\', system-ui, -apple-system, sans-serif" font-weight="600" font-size="' + (baseSize || 11.5) + '" direction="ltr"';
  }

  function svgFontSoftAttr(lang, baseSize) {
    var l = normLang(lang);
    if (l === 'ur') {
      var urSz = Math.round((baseSize || 11) * 1.22 * 10) / 10;
      return 'font-family="\'Jameel Noori Nastaleeq\', serif" font-weight="normal" font-size="' + urSz + '" direction="rtl" unicode-bidi="isolate"';
    }
    return 'font-family="\'Inter\', system-ui, -apple-system, sans-serif" font-weight="500" font-size="' + (baseSize || 10.5) + '" direction="ltr"';
  }

  var INLINE_AR_RE = /((?:\u25CC?[\u0621-\u064A\u0640\u064B-\u065F\u0670-\u06ED\u0750-\u077F])[\u0600-\u06FF\u0750-\u077F\u200C\u200D\u25CC]*(?:(?:\s*(?:\/|\u060C)\s*|\s+)(?:\u25CC?[\u0621-\u064A\u0640\u064B-\u065F\u0670-\u06ED\u0750-\u077F])[\u0600-\u06FF\u0750-\u077F\u200C\u200D\u25CC]*)*)/g;

  function svgArAttr(size) {
    return 'lang="ar" font-family="\'AlQuran Neo v5x1\', serif" font-weight="normal" font-size="' + (size || 20) + '" direction="rtl" unicode-bidi="isolate"';
  }

  function svgText(lang, s, arSize) {
    var escaped = esc(s);
    if (normLang(lang) === 'ur' || !escaped) return escaped;
    var sz = arSize || 14;
    return escaped.replace(INLINE_AR_RE, function (m) {
      return '\u2068<tspan font-family="\'AlQuran Neo v5x1\', serif" font-weight="normal" font-size="' + sz + '" lang="ar" direction="rtl" unicode-bidi="isolate">' + m + '</tspan>\u2069';
    });
  }

  function htmlLatin(s) {
    var escaped = esc(s);
    if (!escaped) return '';
    return escaped.replace(INLINE_AR_RE, function (m) {
      return '<bdi class="qv-ar" lang="ar" dir="rtl">' + m + '</bdi>';
    });
  }

  function txtSpan(lang, ur, ro, en, cls) {
    var l = normLang(lang);
    var c = cls ? ' ' + cls : '';
    if (l === 'ur') return '<span class="qv-ur' + c + '" lang="ur" dir="rtl">' + esc(ur) + '</span>';
    if (l === 'ro') return '<span class="qv-ro' + c + '" lang="ur-Latn" dir="ltr">' + htmlLatin(ro || en || ur) + '</span>';
    return '<span class="qv-en' + c + '" lang="en" dir="ltr">' + htmlLatin(en || ro || ur) + '</span>';
  }

  function speakBtnIcon(x, y, color) {
    return (
      '<g transform="translate(' + x + ',' + y + ')" aria-hidden="true">' +
      '<path d="M0 3.2h2.4l3-2.6v8.8l-3-2.6H0z" fill="' + color + '" opacity="0.9"/>' +
      '<path d="M7.2 2.4c1.2 1 1.2 4.2 0 5.2" fill="none" stroke="' + color + '" stroke-width="1.35" stroke-linecap="round"/>' +
      '</g>'
    );
  }

  function resolvePairObj(pairKey) {
    var raw = String(pairKey || 'sad').trim().toLowerCase();
    for (var i = 0; i < ISTILA_PAIRS.length; i++) {
      var p = ISTILA_PAIRS[i];
      if (p.key === raw || p.label === pairKey || p.heavy === pairKey || p.light === pairKey) {
        return p;
      }
    }
    return ISTILA_PAIRS[0];
  }

  /* ------------------------------------------------------------------------
     SCOPED THEME-AWARE CSS & DELEGATED INTERACTIONS
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (stylesInjected || typeof document === 'undefined') return;
    if (document.getElementById('qaida-visuals-styles')) {
      stylesInjected = true;
      return;
    }
    var style = document.createElement('style');
    style.id = 'qaida-visuals-styles';
    style.textContent = [
      '.qv-card {',
      '  background: var(--card, #fffdf8);',
      '  border: 1px solid var(--border, rgba(138, 93, 11, 0.22));',
      '  border-radius: var(--radius-lg, 16px);',
      '  box-shadow: var(--shadow, 0 5px 18px rgba(56, 40, 12, 0.07));',
      '  margin: 12px 0 16px;',
      '  overflow: hidden;',
      '  color: var(--text, #1c1914);',
      '}',
      '.qv-card-head {',
      '  width: 100%;',
      '  border: 0;',
      '  background: var(--surface-2, #f4ecdb);',
      '  color: var(--text, #1c1914);',
      '  padding: 11px 14px;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  cursor: pointer;',
      '  text-align: start;',
      '  border-bottom: 1px solid var(--border, rgba(138, 93, 11, 0.18));',
      '}',
      '.qv-card.is-collapsed .qv-card-head { border-bottom-color: transparent; }',
      '.qv-card.is-collapsed .qv-card-body { display: none; }',
      '.qv-card-title-wrap { display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1; }',
      '.qv-card-icon {',
      '  width: 30px; height: 30px; border-radius: 9px;',
      '  background: var(--card, #fffdf8);',
      '  border: 1px solid var(--border, rgba(138, 93, 11, 0.24));',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '  color: var(--accent, #0b5545); flex-shrink: 0;',
      '}',
      '.qv-card-chev { color: var(--muted, #574e40); transition: transform 0.2s ease; flex-shrink: 0; }',
      '.qv-card.is-collapsed .qv-card-chev { transform: rotate(-90deg); }',
      '.qv-card-body { padding: 12px; }',
      '.qv-ur {',
      '  font-family: "Jameel Noori Nastaleeq", serif !important;',
      '  font-weight: normal !important;',
      '  direction: rtl; unicode-bidi: isolate;',
      '  line-height: var(--ur-lh, 1.85);',
      '  font-size: calc(var(--ur-fs, 18px) * var(--ur-scale, 1.08) * 0.92);',
      '}',
      '.qv-ro, .qv-en {',
      '  font-family: var(--font-latin, system-ui, -apple-system, sans-serif);',
      '  direction: ltr; unicode-bidi: isolate;',
      '  line-height: 1.48;',
      '  font-size: calc(var(--en-fs, 15px) * 0.92);',
      '}',
      '.qv-ar {',
      '  font-family: "AlQuran Neo v5x1", serif !important;',
      '  font-weight: normal !important;',
      '  direction: rtl; unicode-bidi: isolate;',
      '  letter-spacing: 0 !important;',
      '  font-feature-settings: "kern" 1, "liga" 1, "mark" 1, "mkmk" 1;',
      '}',
      '.qv-svg {',
      '  display: block; width: 100%; height: auto;',
      '  border-radius: 12px;',
      '  user-select: none; -webkit-user-select: none;',
      '}',
      '.qv-click-node { cursor: pointer; outline: none; transition: opacity 0.16s ease, transform 0.16s ease; }',
      '.qv-click-node:hover .qv-node-bg, .qv-click-node:focus-visible .qv-node-bg { filter: brightness(1.06); stroke-width: 2.2; }',
      '.qv-click-node:active { opacity: 0.86; }',
      '.qv-click-node:focus-visible .qv-node-bg { stroke: var(--accent, #0b5545); stroke-width: 2.4; }',

      /* Interactive Madd Beat Ruler Animation */
      '.qv-madd-row { cursor: pointer; outline: none; }',
      '.qv-madd-row:hover .qv-madd-track, .qv-madd-row:focus-visible .qv-madd-track { stroke-width: 2; }',
      '.qv-beat-sweep {',
      '  transform-box: fill-box;',
      '  transform-origin: left center;',
      '  transform: scaleX(0);',
      '  opacity: 0;',
      '}',
      '.qv-madd-row.is-beating .qv-beat-sweep {',
      '  opacity: 0.92;',
      '  animation: qvMaddSweep var(--qv-beat-dur, 1.6s) linear forwards;',
      '}',
      '@keyframes qvMaddSweep {',
      '  0% { transform: scaleX(0); opacity: 0.95; }',
      '  88% { transform: scaleX(1); opacity: 0.95; }',
      '  100% { transform: scaleX(1); opacity: 0.25; }',
      '}',

      /* Isti-la Pair Comparison Tabs */
      '.qv-istila-box {',
      '  background: var(--card, #fffdf8);',
      '  border: 1px solid var(--border, rgba(138, 93, 11, 0.22));',
      '  border-radius: var(--radius-lg, 16px);',
      '  padding: 14px;',
      '  margin-bottom: 14px;',
      '  box-shadow: var(--shadow, 0 5px 18px rgba(56, 40, 12, 0.07));',
      '}',
      '.qv-istila-tabs {',
      '  display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 12px;',
      '}',
      '.qv-istila-tab {',
      '  min-height: 40px; padding: 4px 12px; border-radius: 999px;',
      '  border: 1px solid var(--border, rgba(138, 93, 11, 0.24));',
      '  background: var(--surface-2, #f4ecdb);',
      '  color: var(--text, #1c1914);',
      '  cursor: pointer; display: inline-flex; align-items: center; gap: 6px;',
      '  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;',
      '}',
      '.qv-istila-tab .qv-ar { font-size: 20px; line-height: 1.35; }',
      '.qv-istila-tab.is-active {',
      '  background: var(--accent, #0b5545);',
      '  border-color: var(--accent, #0b5545);',
      '  color: var(--accent-text, #ffffff);',
      '}',
      '.qv-istila-tab.is-active .qv-ar { color: var(--accent-text, #ffffff); }',
      '.qv-istila-tip {',
      '  margin-top: 10px; padding: 9px 12px; border-radius: 12px;',
      '  background: var(--surface-2, #f4ecdb);',
      '  border-inline-start: 3px solid var(--gold, #8a5d0b);',
      '  color: var(--text, #1c1914);',
      '}',

      /* Audio Equalizer (GPU-composited scaleY) */
      '.qv-eq-svg { display: inline-block; vertical-align: middle; flex-shrink: 0; }',
      '.qv-eq-bar {',
      '  transform-box: fill-box;',
      '  transform-origin: center bottom;',
      '  transition: transform 0.2s ease;',
      '}',
      '.qv-eq-svg.is-playing .qv-eq-b1 { animation: qvEqBounce 0.62s ease-in-out infinite alternate; }',
      '.qv-eq-svg.is-playing .qv-eq-b2 { animation: qvEqBounce 0.48s ease-in-out 0.12s infinite alternate; }',
      '.qv-eq-svg.is-playing .qv-eq-b3 { animation: qvEqBounce 0.56s ease-in-out 0.24s infinite alternate; }',
      '.qv-eq-svg.is-playing .qv-eq-b4 { animation: qvEqBounce 0.44s ease-in-out 0.08s infinite alternate; }',
      '.qv-eq-svg.is-playing .qv-eq-b5 { animation: qvEqBounce 0.60s ease-in-out 0.18s infinite alternate; }',
      '@keyframes qvEqBounce {',
      '  0% { transform: scaleY(0.24); }',
      '  100% { transform: scaleY(1); }',
      '}',

      /* Progress Ring */
      '.qv-ring-svg { display: inline-block; vertical-align: middle; flex-shrink: 0; }',
      '.qv-ring-fg { transition: stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1); }',

      /* Milestone Medallions */
      '.qv-badges-strip {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fit, minmax(112px, 1fr));',
      '  gap: 10px;',
      '}',
      '.qv-badge-tile {',
      '  background: var(--card, #fffdf8);',
      '  border: 1px solid var(--border, rgba(138, 93, 11, 0.22));',
      '  border-radius: 14px;',
      '  padding: 10px 8px;',
      '  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 5px;',
      '  transition: transform 0.18s ease, border-color 0.18s ease;',
      '}',
      '.qv-badge-tile.is-unlocked {',
      '  border-color: var(--gold, #8a5d0b);',
      '  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);',
      '}',
      '.qv-badge-tile.is-locked { opacity: 0.72; }',
      '.qv-badge-meta { font-size: 11px; color: var(--muted, #574e40); }',

      /* Voice Waveform Capsule */
      '.qv-wf-svg { display: block; width: 100%; max-width: 340px; height: auto; }',
      '.qv-wf-bar {',
      '  transform-box: fill-box;',
      '  transform-origin: center center;',
      '  will-change: transform;',
      '}',

      /* Reduced Motion Respect */
      '@media (prefers-reduced-motion: reduce) {',
      '  .qv-madd-row.is-beating .qv-beat-sweep { animation: none !important; transform: scaleX(1) !important; opacity: 0.72 !important; }',
      '  .qv-eq-svg.is-playing .qv-eq-bar { animation: none !important; transform: scaleY(0.75) !important; }',
      '  .qv-ring-fg, .qv-card-chev, .qv-click-node { transition: none !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
    stylesInjected = true;
  }

  function triggerMaddAnimation(rowEl) {
    if (!rowEl) return;
    var beats = parseInt(rowEl.getAttribute('data-madd-beats') || '2', 10);
    if (isNaN(beats) || beats < 1) beats = 2;
    var durMs = Math.round(beats * 440);
    rowEl.style.setProperty('--qv-beat-dur', (durMs / 1000).toFixed(2) + 's');
    rowEl.classList.remove('is-beating');
    try {
      void rowEl.getBoundingClientRect();
    } catch (_) {}
    rowEl.classList.add('is-beating');
    if (rowEl._qvBeatTimer) clearTimeout(rowEl._qvBeatTimer);
    rowEl._qvBeatTimer = setTimeout(function () {
      rowEl.classList.remove('is-beating');
    }, durMs + 350);
  }

  function bindGlobalVisualEvents() {
    if (typeof document === 'undefined' || root.__qaidaVisualsBound) return;
    root.__qaidaVisualsBound = true;

    document.addEventListener('click', function (ev) {
      var target = ev.target;
      if (!target || typeof target.closest !== 'function') return;

      var qvBtn = target.closest('[data-qv-action]');
      if (qvBtn) {
        var act = qvBtn.getAttribute('data-qv-action');
        if (act === 'toggle-card') {
          var card = qvBtn.closest('.qv-card');
          if (card) {
            var nowCollapsed = card.classList.toggle('is-collapsed');
            qvBtn.setAttribute('aria-expanded', nowCollapsed ? 'false' : 'true');
          }
          return;
        }
        if (act === 'istila-pair') {
          var pairKey = qvBtn.getAttribute('data-pair');
          var box = qvBtn.closest('.qv-istila-box');
          if (box && pairKey) {
            var lg = box.getAttribute('data-qv-lang') || normLang();
            var fresh = renderIstilaInner(lg, pairKey);
            box.innerHTML = fresh;
            var refocus = box.querySelector('[data-qv-action="istila-pair"][data-pair="' + pairKey + '"]');
            if (refocus && typeof refocus.focus === 'function') {
              refocus.focus({ preventScroll: true });
            }
          }
          return;
        }
      }

      var maddRow = target.closest('[data-madd-beats]');
      if (maddRow) {
        triggerMaddAnimation(maddRow);
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var target = ev.target;
      if (!target || typeof target.closest !== 'function') return;
      var tag = (target.tagName || '').toLowerCase();
      if (tag === 'button' || tag === 'input' || tag === 'a') return;

      var maddRow = target.closest('[data-madd-beats]');
      if (maddRow) {
        ev.preventDefault();
        triggerMaddAnimation(maddRow);
        var sp = maddRow.getAttribute('data-speak');
        if (sp && root.NQ && typeof root.NQ.speak === 'function') {
          root.NQ.speak(sp);
        }
        return;
      }

      var clickSvg = target.closest('.qv-click-node[data-speak]');
      if (clickSvg) {
        ev.preventDefault();
        var ar = clickSvg.getAttribute('data-speak');
        if (ar && root.NQ && typeof root.NQ.speak === 'function') {
          root.NQ.speak(ar);
        }
      }
    });
  }

  function ensureReady() {
    injectStyles();
    bindGlobalVisualEvents();
  }

  /* ------------------------------------------------------------------------
     1. NOON SAKINAH & TANWEEN 4-RULE INTERACTIVE VISUAL FLOWCHART
     ------------------------------------------------------------------------ */
  function renderNoonMapSvg(lang, activeRuleId) {
    ensureReady();
    var l = normLang(lang);
    var id = uid('noon');
    var act = activeRuleId ? String(activeRuleId).toLowerCase() : '';
    var hasAct = (act === 'izhar' || act === 'idgham' || act === 'iqlab' || act === 'ikhfa');

    function op(ruleKey) {
      if (!hasAct) return '1';
      return act === ruleKey ? '1' : '0.46';
    }
    function sw(ruleKey) {
      return (hasAct && act === ruleKey) ? '2.6' : '1.4';
    }

    var title = tr(l, 'نون ساکن اور تنوین کے ۴ قواعد', 'Noon Sakinah aur Tanween ke 4 Qawaid', 'Noon Sakinah & Tanween (4 Tajweed Rules)');
    var beat2 = tr(l, '۲ حرکات غنہ', '2 Beats Ghunnah', '2-Beat Ghunnah');
    var beat0 = tr(l, 'بغیر غنہ (صاف)', 'Bina Ghunnah (Saaf)', 'No Ghunnah (Clear)');
    var tapHint = tr(l, 'مثال سننے کے لیے کسی بھی کارڈ پر ٹیپ کریں', 'Misaal sunne ke liye kisi bhi card par tap karein', 'Tap any rule node to hear Qari pronunciation');

    return (
      '<svg class="qv-svg" viewBox="0 0 680 392" role="img" aria-label="' + esc(title) + '">' +
      '<defs>' +
      '<linearGradient id="' + id + '_bg" x1="0%" y1="0%" x2="0%" y2="100%">' +
      '<stop offset="0%" stop-color="var(--surface-2, #f4ecdb)" stop-opacity="0.72"/>' +
      '<stop offset="100%" stop-color="var(--card, #fffdf8)" stop-opacity="0.95"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<rect x="2" y="2" width="676" height="388" rx="16" fill="url(#' + id + '_bg)" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +

      /* Top Root Node */
      '<rect x="190" y="14" width="300" height="58" rx="14" fill="var(--card, #fffdf8)" stroke="var(--gold, #8a5d0b)" stroke-width="2"/>' +
      '<text x="340" y="42" text-anchor="middle" ' + svgArAttr(24) + ' fill="var(--gold, #8a5d0b)">نْ  •  ً  ٍ  ٌ</text>' +
      '<text x="340" y="63" text-anchor="middle" ' + svgFontAttr(l, 11.5) + ' fill="var(--text, #1c1914)">' + esc(title) + '</text>' +

      /* Flow Trunk & 4 Branches */
      '<path d="M340 72 L340 94 M88 94 L592 94 M88 94 L88 112 M256 94 L256 112 M424 94 L424 112 M592 94 L592 112" fill="none" stroke="var(--border-strong, rgba(138,93,11,0.45))" stroke-width="1.8" stroke-linecap="round"/>' +

      /* Branch 1: IZHAR HALQI */
      '<g class="qv-click-node" opacity="' + op('izhar') + '" data-speak="مِنْ عَیْنٍ اٰنِیَةٍ" role="button" tabindex="0" aria-label="' + esc(tr(l, 'اظہارِ حلقی کی مثال سنیں', 'Izhar Halqi ki misaal sunein', 'Play Izhar Halqi example')) + '">' +
      '<rect class="qv-node-bg" x="14" y="112" width="148" height="242" rx="14" fill="var(--card, #fffdf8)" stroke="var(--ql-halq, #0284c7)" stroke-width="' + sw('izhar') + '"/>' +
      '<rect x="14" y="112" width="148" height="32" rx="14" fill="var(--ql-halq, #0284c7)" opacity="0.16"/>' +
      '<text x="88" y="134" text-anchor="middle" ' + svgFontAttr(l, 12) + ' fill="var(--ql-halq, #0284c7)">' + esc(tr(l, '۱. اِظہارِ حلقی', '1. Izhar Halqi', '1. Izhar Halqi')) + '</text>' +
      '<text x="88" y="164" text-anchor="middle" ' + svgFontSoftAttr(l, 10.5) + ' fill="var(--muted, #574e40)">' + esc(tr(l, '۶ حروفِ حلقی', '6 Huroof-e-Halqi', '6 Throat Letters')) + '</text>' +
      '<rect x="26" y="176" width="124" height="58" rx="10" fill="var(--surface-2, #f4ecdb)"/>' +
      '<text x="88" y="213" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">ء ه ع ح غ خ</text>' +
      '<rect x="28" y="246" width="120" height="24" rx="12" fill="var(--ql-halq, #0284c7)" opacity="0.14"/>' +
      '<text x="88" y="262" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--ql-halq, #0284c7)">' + esc(beat0) + '</text>' +
      '<rect x="24" y="284" width="128" height="56" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--ql-halq, #0284c7)" stroke-width="1"/>' +
      '<text x="88" y="318" text-anchor="middle" ' + svgArAttr(19) + ' fill="var(--arabic, #0d1612)">مِنْ عَیْنٍ اٰنِیَةٍ</text>' +
      speakBtnIcon(136, 326, 'var(--ql-halq, #0284c7)') +
      '</g>' +

      /* Branch 2: IDGHAM YARMALOON (Split: With Ghunnah vs Without) */
      '<g opacity="' + op('idgham') + '">' +
      '<rect x="174" y="112" width="164" height="242" rx="14" fill="var(--card, #fffdf8)" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="' + sw('idgham') + '"/>' +
      '<rect x="174" y="112" width="164" height="32" rx="14" fill="var(--tj-idgham-ghunnah, #6d28d9)" opacity="0.16"/>' +
      '<text x="256" y="134" text-anchor="middle" ' + svgFontAttr(l, 12) + ' fill="var(--tj-idgham-ghunnah, #6d28d9)">' + esc(tr(l, '۲. اِدغام (یرملون)', '2. Idgham (Yarmaloon)', '2. Idgham (Merge)')) + '</text>' +
      '<text x="256" y="166" text-anchor="middle" ' + svgArAttr(20) + ' fill="var(--tj-idgham-ghunnah, #6d28d9)">یَرْمَلُوْنَ</text>' +

      /* Sub-card A: With Ghunnah */
      '<g class="qv-click-node" data-speak="مَنْ یَّقُوْلُ" role="button" tabindex="0" aria-label="' + esc(tr(l, 'ادغام مع الغنہ سنیں', 'Idgham Ma-al-Ghunnah sunein', 'Play Idgham with Ghunnah example')) + '">' +
      '<rect class="qv-node-bg" x="183" y="176" width="146" height="82" rx="10" fill="var(--surface-2, #f4ecdb)" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="1.2"/>' +
      '<text x="256" y="194" text-anchor="middle" ' + svgFontSoftAttr(l, 9.8) + ' fill="var(--tj-idgham-ghunnah, #6d28d9)">' + esc(tr(l, 'مع الغنہ (۲ حرکات)', 'Ma-al-Ghunnah (2 beats)', 'With Ghunnah (2 beats)')) + '</text>' +
      '<text x="256" y="220" text-anchor="middle" ' + svgArAttr(19) + ' fill="var(--tj-idgham-ghunnah, #6d28d9)">ی ن م و</text>' +
      '<text x="256" y="248" text-anchor="middle" ' + svgArAttr(19) + ' fill="var(--arabic, #0d1612)">مَنْ یَّقُوْلُ</text>' +
      speakBtnIcon(314, 243, 'var(--tj-idgham-ghunnah, #6d28d9)') +
      '</g>' +

      /* Sub-card B: Without Ghunnah */
      '<g class="qv-click-node" data-speak="مِنْ رَّبِّكَ" role="button" tabindex="0" aria-label="' + esc(tr(l, 'ادغام بلا غنہ سنیں', 'Idgham Bila Ghunnah sunein', 'Play Idgham without Ghunnah example')) + '">' +
      '<rect class="qv-node-bg" x="183" y="266" width="146" height="78" rx="10" fill="var(--surface-2, #f4ecdb)" stroke="var(--muted, #574e40)" stroke-width="1.1"/>' +
      '<text x="256" y="284" text-anchor="middle" ' + svgFontSoftAttr(l, 9.8) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'بلا غنہ (فوری ادغام)', 'Bila Ghunnah (0 beats)', 'No Ghunnah (0 beats)')) + '</text>' +
      '<text x="256" y="309" text-anchor="middle" ' + svgArAttr(19) + ' fill="var(--text, #1c1914)">ل  ر</text>' +
      '<text x="256" y="335" text-anchor="middle" ' + svgArAttr(19) + ' fill="var(--arabic, #0d1612)">مِنْ رَّبِّكَ</text>' +
      speakBtnIcon(314, 330, 'var(--muted, #574e40)') +
      '</g>' +
      '</g>' +

      /* Branch 3: IQLAB */
      '<g class="qv-click-node" opacity="' + op('iqlab') + '" data-speak="مِنْۢ بَعْدِ" role="button" tabindex="0" aria-label="' + esc(tr(l, 'اقلاب کی مثال سنیں', 'Iqlab ki misaal sunein', 'Play Iqlab example')) + '">' +
      '<rect class="qv-node-bg" x="350" y="112" width="148" height="242" rx="14" fill="var(--card, #fffdf8)" stroke="var(--tj-iqlab, #047857)" stroke-width="' + sw('iqlab') + '"/>' +
      '<rect x="350" y="112" width="148" height="32" rx="14" fill="var(--tj-iqlab, #047857)" opacity="0.16"/>' +
      '<text x="424" y="134" text-anchor="middle" ' + svgFontAttr(l, 12) + ' fill="var(--tj-iqlab, #047857)">' + esc(tr(l, '۳. اِقلاب', '3. Iqlab', '3. Iqlab (Flip)')) + '</text>' +
      '<text x="424" y="164" text-anchor="middle" ' + svgFontSoftAttr(l, 10.5) + ' fill="var(--muted, #574e40)">' + svgText(l, tr(l, 'صرف ۱ حرف (ب)', 'Sirf 1 Harf (ب)', '1 Letter Only (ب)'), 13.5) + '</text>' +
      '<rect x="362" y="176" width="124" height="58" rx="10" fill="var(--surface-2, #f4ecdb)"/>' +
      '<text x="424" y="214" text-anchor="middle" ' + svgArAttr(21) + ' fill="var(--tj-iqlab, #047857)">نْ + ب ← مۢ</text>' +
      '<rect x="364" y="246" width="120" height="24" rx="12" fill="var(--tj-iqlab, #047857)" opacity="0.14"/>' +
      '<text x="424" y="262" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--tj-iqlab, #047857)">' + esc(beat2) + '</text>' +
      '<rect x="360" y="284" width="128" height="56" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--tj-iqlab, #047857)" stroke-width="1"/>' +
      '<text x="424" y="318" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">مِنْۢ بَعْدِ</text>' +
      speakBtnIcon(472, 326, 'var(--tj-iqlab, #047857)') +
      '</g>' +

      /* Branch 4: IKHFA */
      '<g class="qv-click-node" opacity="' + op('ikhfa') + '" data-speak="مِنْ شَرٍّ" role="button" tabindex="0" aria-label="' + esc(tr(l, 'اخفاء کی مثال سنیں', 'Ikhfa ki misaal sunein', 'Play Ikhfa example')) + '">' +
      '<rect class="qv-node-bg" x="510" y="112" width="156" height="242" rx="14" fill="var(--card, #fffdf8)" stroke="var(--tj-ikhfa, #be185d)" stroke-width="' + sw('ikhfa') + '"/>' +
      '<rect x="510" y="112" width="156" height="32" rx="14" fill="var(--tj-ikhfa, #be185d)" opacity="0.16"/>' +
      '<text x="588" y="134" text-anchor="middle" ' + svgFontAttr(l, 12) + ' fill="var(--tj-ikhfa, #be185d)">' + esc(tr(l, '۴. اِخفاء', '4. Ikhfa', '4. Ikhfa (Hide)')) + '</text>' +
      '<text x="588" y="164" text-anchor="middle" ' + svgFontSoftAttr(l, 10.5) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'باقی ۱۵ حروف', 'Baaqi 15 Huroof', 'Remaining 15 Letters')) + '</text>' +
      '<rect x="520" y="176" width="136" height="58" rx="10" fill="var(--surface-2, #f4ecdb)"/>' +
      '<text x="588" y="201" text-anchor="middle" ' + svgArAttr(15.5) + ' fill="var(--arabic, #0d1612)">ت ث ج د ذ ز س ش</text>' +
      '<text x="588" y="225" text-anchor="middle" ' + svgArAttr(15.5) + ' fill="var(--arabic, #0d1612)">ص ض ط ظ ف ق ك</text>' +
      '<rect x="526" y="246" width="124" height="24" rx="12" fill="var(--tj-ikhfa, #be185d)" opacity="0.14"/>' +
      '<text x="588" y="262" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--tj-ikhfa, #be185d)">' + esc(beat2) + '</text>' +
      '<rect x="522" y="284" width="132" height="56" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--tj-ikhfa, #be185d)" stroke-width="1"/>' +
      '<text x="588" y="318" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">مِنْ شَرٍّ</text>' +
      speakBtnIcon(638, 326, 'var(--tj-ikhfa, #be185d)') +
      '</g>' +

      /* Footer Hint */
      '<text x="340" y="376" text-anchor="middle" ' + svgFontSoftAttr(l, 10.5) + ' fill="var(--muted, #574e40)">' + esc(tapHint) + '</text>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     2. MEEM SAKINAH 3-RULE VISUAL FLOWCHART WITH LIP-STATE ICONS
     ------------------------------------------------------------------------ */
  function renderMeemMapSvg(lang) {
    ensureReady();
    var l = normLang(lang);
    var id = uid('meem');
    var title = tr(l, 'میم ساکن کے ۳ قواعد', 'Meem Sakinah ke 3 Qawaid', 'Meem Sakinah (3 Lip Rules)');

    function lipIcon(cx, cy, kind, clr) {
      if (kind === 'soft') {
        /* Ikhfa Shafawi: soft light lip touch + nasal arc */
        return (
          '<g transform="translate(' + cx + ',' + cy + ')" aria-hidden="true">' +
          '<path d="M-22 0 Q-10 -9 0 -6 Q10 -9 22 0 Q10 3 0 2 Q-10 3 -22 0 Z" fill="' + clr + '" opacity="0.30" stroke="' + clr + '" stroke-width="1.3"/>' +
          '<path d="M-22 2 Q-10 11 0 9 Q10 11 22 2 Q10 3 0 3 Q-10 3 -22 2 Z" fill="' + clr + '" opacity="0.30" stroke="' + clr + '" stroke-width="1.3"/>' +
          '<path d="M-16 1 L16 1" stroke="' + clr + '" stroke-width="1.3" stroke-dasharray="3 2"/>' +
          '<path d="M-7 -13 Q0 -19 7 -13" fill="none" stroke="' + clr + '" stroke-width="1.4" stroke-linecap="round"/>' +
          '</g>'
        );
      }
      if (kind === 'merge') {
        /* Idgham Shafawi: merged closed lips + bright nasal dot */
        return (
          '<g transform="translate(' + cx + ',' + cy + ')" aria-hidden="true">' +
          '<path d="M-22 1 Q-10 -10 0 -6 Q10 -10 22 1 Q10 12 0 10 Q-10 12 -22 1 Z" fill="' + clr + '" opacity="0.28" stroke="' + clr + '" stroke-width="1.6"/>' +
          '<line x1="-20" y1="1" x2="20" y2="1" stroke="' + clr + '" stroke-width="2.2" stroke-linecap="round"/>' +
          '<circle cx="0" cy="-14" r="3.4" fill="' + clr + '"/>' +
          '<path d="M-9 -14 Q0 -21 9 -14" fill="none" stroke="' + clr + '" stroke-width="1.3" stroke-linecap="round"/>' +
          '</g>'
        );
      }
      /* Izhar Shafawi: crisp instant closure + quick release arrow */
      return (
        '<g transform="translate(' + cx + ',' + cy + ')" aria-hidden="true">' +
        '<path d="M-22 1 Q-10 -9 0 -5 Q10 -9 22 1 Q10 11 0 9 Q-10 11 -22 1 Z" fill="' + clr + '" opacity="0.22" stroke="' + clr + '" stroke-width="1.5"/>' +
        '<line x1="-18" y1="1" x2="18" y2="1" stroke="' + clr + '" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M-4 -14 L0 -18 L4 -14" fill="none" stroke="' + clr + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</g>'
      );
    }

    return (
      '<svg class="qv-svg" viewBox="0 0 660 296" role="img" aria-label="' + esc(title) + '">' +
      '<defs>' +
      '<linearGradient id="' + id + '_bg" x1="0%" y1="0%" x2="0%" y2="100%">' +
      '<stop offset="0%" stop-color="var(--surface-2, #f4ecdb)" stop-opacity="0.72"/>' +
      '<stop offset="100%" stop-color="var(--card, #fffdf8)" stop-opacity="0.96"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<rect x="2" y="2" width="656" height="292" rx="16" fill="url(#' + id + '_bg)" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +

      /* Root Node */
      '<rect x="200" y="14" width="260" height="50" rx="14" fill="var(--card, #fffdf8)" stroke="var(--ql-shafatan, #db2777)" stroke-width="2"/>' +
      '<text x="330" y="45" text-anchor="middle" ' + svgArAttr(24) + ' fill="var(--ql-shafatan, #db2777)">مْ</text>' +
      '<text x="255" y="43" text-anchor="middle" ' + svgFontAttr(l, 11.5) + ' fill="var(--text, #1c1914)">' + esc(tr(l, 'میم ساکن', 'Meem Sakinah', 'Meem Sakinah')) + '</text>' +
      '<text x="405" y="43" text-anchor="middle" ' + svgFontSoftAttr(l, 10.5) + ' fill="var(--muted, #574e40)">' + esc(tr(l, '۳ قواعد', '3 Qawaid', '3 Rules')) + '</text>' +

      /* Flow Lines */
      '<path d="M330 64 L330 82 M116 82 L544 82 M116 82 L116 98 M330 82 L330 98 M544 82 L544 98" fill="none" stroke="var(--border-strong, rgba(138,93,11,0.42))" stroke-width="1.8" stroke-linecap="round"/>' +

      /* Col 1: Ikhfa Shafawi (+ ب) */
      '<g class="qv-click-node" data-speak="تَرْمِیْهِمْ بِحِجَارَةٍ" role="button" tabindex="0" aria-label="' + esc(tr(l, 'اخفائے شفوی کی مثال سنیں', 'Ikhfa Shafawi ki misaal sunein', 'Play Ikhfa Shafawi example')) + '">' +
      '<rect class="qv-node-bg" x="18" y="98" width="196" height="180" rx="14" fill="var(--card, #fffdf8)" stroke="var(--tj-ikhfa, #be185d)" stroke-width="1.6"/>' +
      '<rect x="18" y="98" width="196" height="30" rx="14" fill="var(--tj-ikhfa, #be185d)" opacity="0.15"/>' +
      '<text x="116" y="118" text-anchor="middle" ' + svgFontAttr(l, 11.5) + ' fill="var(--tj-ikhfa, #be185d)">' + esc(tr(l, '۱. اِخفائے شفوی', '1. Ikhfa Shafawi', '1. Ikhfa Shafawi')) + '</text>' +
      '<text x="116" y="148" text-anchor="middle" ' + svgArAttr(20) + ' fill="var(--tj-ikhfa, #be185d)">مْ + ب</text>' +
      lipIcon(116, 174, 'soft', 'var(--tj-ikhfa, #be185d)') +
      '<rect x="48" y="192" width="136" height="22" rx="11" fill="var(--tj-ikhfa, #be185d)" opacity="0.14"/>' +
      '<text x="116" y="207" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--tj-ikhfa, #be185d)">' + esc(tr(l, '۲ حرکات غنہ', '2 Beats Ghunnah', '2-Beat Ghunnah')) + '</text>' +
      '<rect x="28" y="222" width="176" height="46" rx="10" fill="var(--surface-2, #f4ecdb)" stroke="var(--tj-ikhfa, #be185d)" stroke-width="1"/>' +
      '<text x="116" y="252" text-anchor="middle" ' + svgArAttr(18) + ' fill="var(--arabic, #0d1612)">تَرْمِیْهِمْ بِحِجَارَةٍ</text>' +
      speakBtnIcon(190, 252, 'var(--tj-ikhfa, #be185d)') +
      '</g>' +

      /* Col 2: Idgham Shafawi (+ م) */
      '<g class="qv-click-node" data-speak="لَهُمْ مَّا یَشَآءُوْنَ" role="button" tabindex="0" aria-label="' + esc(tr(l, 'ادغامِ شفوی کی مثال سنیں', 'Idgham Shafawi ki misaal sunein', 'Play Idgham Shafawi example')) + '">' +
      '<rect class="qv-node-bg" x="232" y="98" width="196" height="180" rx="14" fill="var(--card, #fffdf8)" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="1.6"/>' +
      '<rect x="232" y="98" width="196" height="30" rx="14" fill="var(--tj-idgham-ghunnah, #6d28d9)" opacity="0.15"/>' +
      '<text x="330" y="118" text-anchor="middle" ' + svgFontAttr(l, 11.5) + ' fill="var(--tj-idgham-ghunnah, #6d28d9)">' + esc(tr(l, '۲. اِدغامِ شفوی', '2. Idgham Shafawi', '2. Idgham Shafawi')) + '</text>' +
      '<text x="330" y="148" text-anchor="middle" ' + svgArAttr(20) + ' fill="var(--tj-idgham-ghunnah, #6d28d9)">مْ + م ← مّ</text>' +
      lipIcon(330, 174, 'merge', 'var(--tj-idgham-ghunnah, #6d28d9)') +
      '<rect x="262" y="192" width="136" height="22" rx="11" fill="var(--tj-idgham-ghunnah, #6d28d9)" opacity="0.14"/>' +
      '<text x="330" y="207" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--tj-idgham-ghunnah, #6d28d9)">' + esc(tr(l, '۲ حرکات غنہ', '2 Beats Ghunnah', '2-Beat Ghunnah')) + '</text>' +
      '<rect x="242" y="222" width="176" height="46" rx="10" fill="var(--surface-2, #f4ecdb)" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="1"/>' +
      '<text x="330" y="252" text-anchor="middle" ' + svgArAttr(18) + ' fill="var(--arabic, #0d1612)">لَهُمْ مَّا یَشَآءُوْنَ</text>' +
      speakBtnIcon(404, 252, 'var(--tj-idgham-ghunnah, #6d28d9)') +
      '</g>' +

      /* Col 3: Izhar Shafawi (+ 26 Letters) */
      '<g class="qv-click-node" data-speak="لَهُمْ اَجْرٌ" role="button" tabindex="0" aria-label="' + esc(tr(l, 'اظہارِ شفوی کی مثال سنیں', 'Izhar Shafawi ki misaal sunein', 'Play Izhar Shafawi example')) + '">' +
      '<rect class="qv-node-bg" x="446" y="98" width="196" height="180" rx="14" fill="var(--card, #fffdf8)" stroke="var(--ok, #157a3a)" stroke-width="1.6"/>' +
      '<rect x="446" y="98" width="196" height="30" rx="14" fill="var(--ok, #157a3a)" opacity="0.15"/>' +
      '<text x="544" y="118" text-anchor="middle" ' + svgFontAttr(l, 11.5) + ' fill="var(--ok, #157a3a)">' + esc(tr(l, '۳. اِظہارِ شفوی', '3. Izhar Shafawi', '3. Izhar Shafawi')) + '</text>' +
      '<text x="544" y="147" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--ok, #157a3a)">' + svgText(l, tr(l, '۲۶ حروف (و، ف پر احتیاط)', '26 Huroof (و / ف par ehtiyat)', '+ 26 Letters (Watch و / ف)'), 13.5) + '</text>' +
      lipIcon(544, 174, 'clear', 'var(--ok, #157a3a)') +
      '<rect x="476" y="192" width="136" height="22" rx="11" fill="var(--ok, #157a3a)" opacity="0.14"/>' +
      '<text x="544" y="207" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--ok, #157a3a)">' + esc(tr(l, 'بغیر غنہ (صاف)', 'Bina Ghunnah (Clear)', '0 Ghunnah (Crisp)')) + '</text>' +
      '<rect x="456" y="222" width="176" height="46" rx="10" fill="var(--surface-2, #f4ecdb)" stroke="var(--ok, #157a3a)" stroke-width="1"/>' +
      '<text x="544" y="252" text-anchor="middle" ' + svgArAttr(20) + ' fill="var(--arabic, #0d1612)">لَهُمْ اَجْرٌ</text>' +
      speakBtnIcon(618, 252, 'var(--ok, #157a3a)') +
      '</g>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     3. MADD DURATION 2 / 4 / 5 / 6-COUNT INTERACTIVE VISUAL BEAT RULER
     ------------------------------------------------------------------------ */
  function renderMaddMeterSvg(lang, activeType) {
    ensureReady();
    var l = normLang(lang);
    var act = activeType ? String(activeType).toLowerCase() : '';
    var title = tr(l, 'مد کی مقدار: ۲، ۴، ۵ اور ۶ حرکات کا پیمانہ', 'Madd ki Miqdaar: 2, 4, 5 aur 6 Harakat ka Paimana', 'Madd Duration Visual Beat Ruler (2 / 4 / 5 / 6 Beats)');
    var hint = tr(l, 'کسی بھی مد کی قطار پر ٹیپ کر کے حرکات کی رفتار اور تلاوت سنیں', 'Kisi bhi Madd ki qataar par tap kar ke harakat aur tilawat sunein', 'Tap any row to animate the beat count and hear Qari recitation');

    /* Beat bar region: x=240..528 (width=288 -> 48px per beat x 6 beats) */
    var barX = 240;
    var beatW = 48;
    var rows = [
      {
        key: 'tabee',
        y: 66,
        beatsAttr: 2,
        solidBeats: 2,
        optBeats: 0,
        color: 'var(--ok, #157a3a)',
        nameUr: 'مدِ طبیعی (اصلی)',
        nameRo: 'Madd Tabee\'ee',
        nameEn: 'Madd Tabee\'ee',
        markAr: 'ا و ی',
        markSize: 16,
        countTxt: numTxt(l, 2),
        sample: 'بَا',
        speak: 'بَا'
      },
      {
        key: 'munfasil',
        y: 122,
        beatsAttr: 4,
        solidBeats: 4,
        optBeats: 1,
        color: 'var(--tj-madd-jaiz, #b45309)',
        nameUr: 'مدِ منفصل (جائز)',
        nameRo: 'Madd Munfasil',
        nameEn: 'Madd Munfasil',
        markAr: '\u0627\u06E4',
        markSize: 22,
        countTxt: numTxt(l, '4-5'),
        sample: 'فِیْۤ اَمْرِنَا',
        speak: 'فِیْۤ اَمْرِنَا'
      },
      {
        key: 'muttasil',
        y: 178,
        beatsAttr: 4,
        solidBeats: 4,
        optBeats: 1,
        color: 'var(--tj-madd-oblig, #991b1b)',
        nameUr: 'مدِ متصل (واجب)',
        nameRo: 'Madd Muttasil',
        nameEn: 'Madd Muttasil',
        markAr: '\u0627\u0653',
        markSize: 22,
        countTxt: numTxt(l, '4-5'),
        sample: 'جَآءَ',
        speak: 'جَآءَ'
      },
      {
        key: 'lazim',
        y: 234,
        beatsAttr: 6,
        solidBeats: 6,
        optBeats: 0,
        color: 'var(--tj-madd-oblig, #991b1b)',
        nameUr: 'مدِ لازم (۶ حرکات)',
        nameRo: 'Madd Lazim',
        nameEn: 'Madd Lazim',
        markAr: '\u0627\u0653',
        markSize: 22,
        countTxt: numTxt(l, 6),
        sample: 'الٓمّٓ',
        speak: 'الٓمّٓ'
      }
    ];

    var gridHtml = '';
    for (var b = 0; b <= 6; b++) {
      var gx = barX + b * beatW;
      gridHtml += '<line x1="' + gx + '" y1="54" x2="' + gx + '" y2="280" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="' + (b === 0 || b === 6 ? '1.3' : '1') + '" stroke-dasharray="' + (b === 0 || b === 6 ? 'none' : '3 3') + '"/>';
      if (b > 0) {
        gridHtml += '<text x="' + (gx - beatW / 2) + '" y="48" text-anchor="middle" ' + svgFontSoftAttr(l, 10.5) + ' fill="var(--muted, #574e40)">' + esc(numTxt(l, b)) + '</text>';
      }
    }

    var rowsHtml = '';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var isAct = act && act === r.key;
      var solidW = r.solidBeats * beatW;
      var totalW = (r.solidBeats + r.optBeats) * beatW;
      var rowLabel = tr(l, r.nameUr, r.nameRo, r.nameEn);
      rowsHtml += (
        '<g class="qv-madd-row qv-click-node' + (isAct ? ' is-highlighted' : '') + '" data-madd-beats="' + r.beatsAttr + '" data-madd-type="' + r.key + '" data-speak="' + esc(r.speak) + '" role="button" tabindex="0" aria-label="' + esc(rowLabel + ' - ' + r.countTxt) + '">' +
        '<rect class="qv-node-bg qv-madd-track" x="12" y="' + r.y + '" width="646" height="46" rx="12" fill="var(--card, #fffdf8)" stroke="' + (isAct ? r.color : 'var(--border, rgba(138,93,11,0.22))') + '" stroke-width="' + (isAct ? '2.2' : '1.2') + '"/>' +
        /* Hanafi Mark Pill */
        '<rect x="20" y="' + (r.y + 6) + '" width="44" height="34" rx="8" fill="' + r.color + '" opacity="0.16"/>' +
        '<text x="42" y="' + (r.y + (r.markSize >= 22 ? 32 : 28)) + '" text-anchor="middle" ' + svgArAttr(r.markSize || 22) + ' fill="' + r.color + '">' + r.markAr + '</text>' +
        /* Name (centered in 70..232 for both RTL Urdu and LTR Latin) */
        '<text x="151" y="' + (r.y + 27) + '" text-anchor="middle" ' + svgFontAttr(l, 11.2) + ' fill="var(--text, #1c1914)">' + esc(rowLabel) + '</text>' +
        /* Beat Track Background */
        '<rect x="' + barX + '" y="' + (r.y + 11) + '" width="' + (6 * beatW) + '" height="24" rx="8" fill="var(--surface-2, #f4ecdb)"/>' +
        /* Solid Beats Bar */
        '<rect x="' + barX + '" y="' + (r.y + 11) + '" width="' + solidW + '" height="24" rx="8" fill="' + r.color + '" opacity="0.26" stroke="' + r.color + '" stroke-width="1.4"/>' +
        /* Optional 5th Beat Segment */
        (r.optBeats > 0
          ? '<rect x="' + (barX + solidW + 2) + '" y="' + (r.y + 11) + '" width="' + (beatW - 4) + '" height="24" rx="7" fill="' + r.color + '" opacity="0.12" stroke="' + r.color + '" stroke-width="1.2" stroke-dasharray="4 3"/>'
          : '') +
        /* Animated Beat Sweep Bar */
        '<rect class="qv-beat-sweep" x="' + barX + '" y="' + (r.y + 11) + '" width="' + totalW + '" height="24" rx="8" fill="' + r.color + '"/>' +
        /* Count Label Inside Bar */
        '<text x="' + (barX + totalW / 2) + '" y="' + (r.y + 27) + '" text-anchor="middle" ' + svgFontAttr(l, 10.5) + ' fill="var(--text, #1c1914)">' + esc(r.countTxt) + '</text>' +
        /* Clickable Arabic Example Pill */
        '<rect x="538" y="' + (r.y + 7) + '" width="110" height="32" rx="9" fill="var(--surface-2, #f4ecdb)" stroke="' + r.color + '" stroke-width="1"/>' +
        '<text x="586" y="' + (r.y + 29) + '" text-anchor="middle" ' + svgArAttr(18.5) + ' fill="var(--arabic, #0d1612)">' + r.sample + '</text>' +
        speakBtnIcon(634, r.y + 18, r.color) +
        '</g>'
      );
    }

    return (
      '<svg class="qv-svg qv-madd-svg" viewBox="0 0 670 308" role="img" aria-label="' + esc(title) + '">' +
      '<rect x="2" y="2" width="666" height="304" rx="16" fill="var(--surface-2, #f4ecdb)" fill-opacity="0.48" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +
      '<text x="122" y="26" text-anchor="middle" ' + svgFontAttr(l, 11.5) + ' fill="var(--text, #1c1914)">' + esc(tr(l, 'مد کی اقسام (پیمانہ)', 'Madd ki Aqsaam', 'Madd Beat Ruler')) + '</text>' +
      '<text x="' + (barX + 144) + '" y="26" text-anchor="middle" ' + svgFontSoftAttr(l, 10.5) + ' fill="var(--gold, #8a5d0b)">' + esc(tr(l, 'حرکات (الِف کی مقدار)', 'Harakat (Counts)', 'Beats (Harakat)')) + '</text>' +
      '<text x="593" y="26" text-anchor="middle" ' + svgFontSoftAttr(l, 10.5) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'تلاوت سنیں', 'Sunein', 'Listen')) + '</text>' +
      gridHtml +
      rowsHtml +
      '<text x="335" y="296" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--muted, #574e40)">' + esc(hint) + '</text>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     4. QALQALAH 2-PHASE BIOMECHANICS + SUGHRA VS KUBRA BOUNCE WAVE
     ------------------------------------------------------------------------ */
  function renderQalqalahWaveSvg(lang) {
    ensureReady();
    var l = normLang(lang);
    var title = tr(l, 'قلقلہ (قُطْبُ جَدٍّ): بندش، جھٹکا اور گونج', 'Qalqalah (Qutb-e-Jadd): Bandish, Jhatka aur Goonj', 'Qalqalah Biomechanics & Acoustic Bounce (Sughra vs Kubra)');
    var letters = ['ق', 'ط', 'ب', 'ج', 'د'];
    var pillsHtml = '';
    for (var i = 0; i < letters.length; i++) {
      var px = 196 + i * 56;
      pillsHtml += (
        '<g class="qv-click-node" data-speak="' + letters[i] + '" role="button" tabindex="0" aria-label="' + esc(letters[i]) + '">' +
        '<rect class="qv-node-bg" x="' + px + '" y="220" width="46" height="42" rx="11" fill="var(--card, #fffdf8)" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="1.6"/>' +
        '<text x="' + (px + 23) + '" y="248" text-anchor="middle" ' + svgArAttr(24) + ' fill="var(--tj-qalqalah, #0369a1)">' + letters[i] + '</text>' +
        '</g>'
      );
    }

    return (
      '<svg class="qv-svg" viewBox="0 0 660 276" role="img" aria-label="' + esc(title) + '">' +
      '<rect x="2" y="2" width="656" height="272" rx="16" fill="var(--surface-2, #f4ecdb)" fill-opacity="0.45" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +

      /* Phase 1: Closure */
      '<rect x="16" y="14" width="286" height="92" rx="13" fill="var(--card, #fffdf8)" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="1.4"/>' +
      '<text x="159" y="34" text-anchor="middle" ' + svgFontAttr(l, 11.5) + ' fill="var(--tj-qalqalah, #0369a1)">' + esc(tr(l, 'مرحلہ ۱: مخرج کی مکمل بندش', 'Phase 1: Mukammal Bandish', 'Phase 1: Complete Closure')) + '</text>' +
      /* Two surfaces pressed + trapped airflow arrows */
      '<path d="M52 54 Q112 68 172 54" fill="none" stroke="var(--text, #1c1914)" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M52 78 Q112 64 172 78" fill="none" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="112" cy="66" r="5" fill="var(--tj-qalqalah, #0369a1)"/>' +
      '<path d="M26 66 L44 66 M38 61 L44 66 L38 71" fill="none" stroke="var(--warn, #a14908)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="234" y="69" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'ہوا اور آواز رُک جاتی ہے', 'Hawa aur aawaz rukti hai', 'Airflow locks tightly')) + '</text>' +
      '<text x="159" y="96" text-anchor="middle" ' + svgFontSoftAttr(l, 9.8) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'جب ان ۵ حروف پر جزم (سکون) ہو', 'Jab in 5 huroof par Sukoon ho', 'Occurs when any of the 5 letters carry Sukoon')) + '</text>' +

      /* Center Transition Arrow */
      '<path d="M310 60 L346 60 M339 53 L347 60 L339 67" fill="none" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +

      /* Phase 2: Sudden Release */
      '<rect x="358" y="14" width="286" height="92" rx="13" fill="var(--card, #fffdf8)" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="1.4"/>' +
      '<text x="501" y="34" text-anchor="middle" ' + svgFontAttr(l, 11.5) + ' fill="var(--tj-qalqalah, #0369a1)">' + esc(tr(l, 'مرحلہ ۲: اچانک جھٹکے سے علیحدگی', 'Phase 2: Achanak Jhatke se Alahdagi', 'Phase 2: Sudden Crisp Release')) + '</text>' +
      '<path d="M394 48 Q454 56 514 48" fill="none" stroke="var(--text, #1c1914)" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M394 84 Q454 76 514 84" fill="none" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M440 66 Q454 52 468 66 Q482 80 496 66" fill="none" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="2.4" stroke-linecap="round"/>' +
      '<text x="578" y="69" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--tj-qalqalah, #0369a1)">' + esc(tr(l, 'واضح گونج (بغیر حرکت)', 'Waazeh Goonj (No Vowel)', 'Crisp bounce (no vowel)')) + '</text>' +
      '<text x="501" y="96" text-anchor="middle" ' + svgFontSoftAttr(l, 9.8) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'زبر، زیر یا پیش کی ملاوٹ نہ ہو', 'Zabar/Zer/Pesh ki milawat na ho', 'Pure release without adding Fatha/Kasra/Damma')) + '</text>' +

      /* Middle: Sughra vs Kubra Acoustic Bounce Wave */
      /* Sughra */
      '<g class="qv-click-node" data-speak="یَجْعَلْ" role="button" tabindex="0" aria-label="' + esc(tr(l, 'قلقلہ صغریٰ کی مثال سنیں', 'Qalqalah Sughra ki misaal sunein', 'Play Qalqalah Sughra example')) + '">' +
      '<rect class="qv-node-bg" x="16" y="118" width="306" height="88" rx="13" fill="var(--card, #fffdf8)" stroke="var(--border, rgba(138,93,11,0.25))" stroke-width="1.4"/>' +
      '<text x="108" y="139" text-anchor="middle" ' + svgFontAttr(l, 11.2) + ' fill="var(--tj-qalqalah, #0369a1)">' + esc(tr(l, 'قلقلہ صغریٰ (درمیانِ کلمہ)', 'Qalqalah Sughra (Mid-Word)', 'Qalqalah Sughra (Mid-Word)')) + '</text>' +
      '<path d="M30 176 L72 176 Q84 156 96 176 Q106 190 116 176 Q124 168 132 176 L174 176" fill="none" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="2.4" stroke-linecap="round"/>' +
      '<rect x="196" y="148" width="112" height="44" rx="10" fill="var(--surface-2, #f4ecdb)" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="1"/>' +
      '<text x="246" y="177" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">یَجْعَلْ</text>' +
      speakBtnIcon(294, 166, 'var(--tj-qalqalah, #0369a1)') +
      '</g>' +

      /* Kubra */
      '<g class="qv-click-node" data-speak="قُلْ هُوَ اللّٰهُ اَحَدٌ" role="button" tabindex="0" aria-label="' + esc(tr(l, 'قلقلہ کبریٰ کی مثال سنیں', 'Qalqalah Kubra ki misaal sunein', 'Play Qalqalah Kubra example')) + '">' +
      '<rect class="qv-node-bg" x="338" y="118" width="306" height="88" rx="13" fill="var(--card, #fffdf8)" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="1.6"/>' +
      '<text x="419" y="139" text-anchor="middle" ' + svgFontAttr(l, 11.2) + ' fill="var(--tj-qalqalah, #0369a1)">' + esc(tr(l, 'قلقلہ کبریٰ (وقف کی حالت)', 'Qalqalah Kubra (At Stop)', 'Qalqalah Kubra (At Pause)')) + '</text>' +
      '<path d="M352 176 L382 176 Q396 138 410 176 Q424 202 438 176 Q448 156 460 176 L484 176" fill="none" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="2.8" stroke-linecap="round"/>' +
      '<rect x="494" y="148" width="138" height="44" rx="10" fill="var(--surface-2, #f4ecdb)" stroke="var(--tj-qalqalah, #0369a1)" stroke-width="1"/>' +
      '<text x="556" y="177" text-anchor="middle" ' + svgArAttr(18) + ' fill="var(--arabic, #0d1612)">قُلْ هُوَ اللّٰهُ اَحَدٌ</text>' +
      speakBtnIcon(618, 166, 'var(--tj-qalqalah, #0369a1)') +
      '</g>' +

      /* Bottom Row: 5 Qalqalah Letters */
      '<text x="106" y="246" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--gold, #8a5d0b)">قُطْبُ جَدٍّ</text>' +
      pillsHtml +
      '<text x="560" y="246" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'سننے کے لیے ٹیپ کریں', 'Sunne ko tap karein', 'Tap letters to hear')) + '</text>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     5. GHUNNAH NASAL CHAMBER RESONANCE (AL-KHAYSHUM)
     ------------------------------------------------------------------------ */
  function renderGhunnahSvg(lang) {
    ensureReady();
    var l = normLang(lang);
    var id = uid('ghunnah');
    var title = tr(l, 'غُنّہ: خیشوم (ناک کے بانسے) سے ۲ حرکات کی گونج', 'Ghunnah: Khayshoom (Naak ke Baanse) se 2 Harakat ki Goonj', 'Ghunnah Nasal Resonance Chamber (Al-Khayshum - 2 Beats)');

    return (
      '<svg class="qv-svg" viewBox="0 0 640 250" role="img" aria-label="' + esc(title) + '">' +
      '<defs>' +
      '<radialGradient id="' + id + '_nasal" cx="48%" cy="48%" r="55%">' +
      '<stop offset="0%" stop-color="var(--tj-ghunnah, #b45309)" stop-opacity="0.72"/>' +
      '<stop offset="100%" stop-color="var(--tj-ghunnah, #b45309)" stop-opacity="0.08"/>' +
      '</radialGradient>' +
      '</defs>' +
      '<rect x="2" y="2" width="636" height="246" rx="16" fill="var(--surface-2, #f4ecdb)" fill-opacity="0.46" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +

      /* Left: Upper-Head Sagittal Profile */
      '<rect x="14" y="14" width="318" height="222" rx="14" fill="var(--card, #fffdf8)" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +
      /* Profile Silhouette */
      '<path d="M168 24 C118 26, 94 56, 86 92 C82 108, 70 118, 63 127 C60 132, 66 139, 80 140 L82 152 C74 156, 73 164, 80 170 C74 176, 75 186, 84 192 C86 206, 96 218, 122 224 L250 224 C258 192, 272 162, 272 118 C272 62, 232 22, 168 24 Z" fill="var(--surface-2, #f4ecdb)" stroke="var(--muted, #574e40)" stroke-width="1.7" opacity="0.9"/>' +
      /* Glowing Nasal Chamber (Al-Khayshum) */
      '<path d="M80 132 C98 102, 152 88, 206 102 C226 108, 236 122, 234 140 C216 132, 192 124, 162 122 C130 120, 102 126, 82 138 Z" fill="url(#' + id + '_nasal)" stroke="var(--tj-ghunnah, #b45309)" stroke-width="2"/>' +
      /* Radiating Nasal Waves Exiting Nose */
      '<path d="M222 126 C192 106, 138 104, 88 128" fill="none" stroke="var(--tj-ghunnah, #b45309)" stroke-width="2.2" stroke-dasharray="5 4"/>' +
      '<path d="M56 124 Q48 131 56 138" fill="none" stroke="var(--tj-ghunnah, #b45309)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M46 118 Q35 131 46 144" fill="none" stroke="var(--tj-ghunnah, #b45309)" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>' +
      '<path d="M36 112 Q22 131 36 150" fill="none" stroke="var(--tj-ghunnah, #b45309)" stroke-width="1.5" stroke-linecap="round" opacity="0.45"/>' +
      /* Closed Oral Exit Seal */
      '<circle cx="84" cy="171" r="11" fill="var(--err, #be123c)" opacity="0.16" stroke="var(--err, #be123c)" stroke-width="1.5"/>' +
      '<path d="M79 166 L89 176 M89 166 L79 176" stroke="var(--err, #be123c)" stroke-width="1.8" stroke-linecap="round"/>' +
      /* Label Badges on Anatomy */
      '<text x="206" y="72" text-anchor="middle" ' + svgArAttr(20) + ' fill="var(--tj-ghunnah, #b45309)">الْخَیْشُوْمُ</text>' +
      '<text x="206" y="90" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--tj-ghunnah, #b45309)">' + esc(tr(l, 'ناک کا بانسہ (کھلا)', 'Naak ka Baansa (Open)', 'Nasal Chamber (Active)')) + '</text>' +
      '<text x="164" y="182" text-anchor="middle" ' + svgFontSoftAttr(l, 9.8) + ' fill="var(--err, #be123c)">' + esc(tr(l, 'منہ کا راستہ بند', 'Munh ka Rasta Band', 'Oral Exit Closed')) + '</text>' +

      /* Right Panel: 2-Beat Bar + Examples */
      '<rect x="346" y="14" width="280" height="222" rx="14" fill="var(--card, #fffdf8)" stroke="var(--tj-ghunnah, #b45309)" stroke-width="1.5"/>' +
      '<text x="486" y="40" text-anchor="middle" ' + svgFontAttr(l, 12.5) + ' fill="var(--tj-ghunnah, #b45309)">' + esc(tr(l, 'غنہ کی مقدار: ۲ حرکات', 'Ghunnah ki Miqdaar: 2 Harakat', 'Ghunnah Hold: 2 Counts')) + '</text>' +
      /* 2-Beat Bar */
      '<rect x="366" y="54" width="114" height="30" rx="9" fill="var(--tj-ghunnah, #b45309)" opacity="0.22" stroke="var(--tj-ghunnah, #b45309)" stroke-width="1.6"/>' +
      '<text x="423" y="74" text-anchor="middle" ' + svgFontAttr(l, 11) + ' fill="var(--tj-ghunnah, #b45309)">' + esc(tr(l, 'حرکت ۱', 'Beat 1', 'Beat 1')) + '</text>' +
      '<rect x="492" y="54" width="114" height="30" rx="9" fill="var(--tj-ghunnah, #b45309)" opacity="0.22" stroke="var(--tj-ghunnah, #b45309)" stroke-width="1.6"/>' +
      '<text x="549" y="74" text-anchor="middle" ' + svgFontAttr(l, 11) + ' fill="var(--tj-ghunnah, #b45309)">' + esc(tr(l, 'حرکت ۲', 'Beat 2', 'Beat 2')) + '</text>' +

      '<text x="486" y="114" text-anchor="middle" ' + svgArAttr(24) + ' fill="var(--tj-ghunnah, #b45309)">نّ   •   مّ</text>' +
      '<text x="486" y="136" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'نون و میم مشدد، اخفاء، اقلاب، ادغام مع الغنہ', 'Noon/Meem Mushaddad, Ikhfa, Iqlab, Idgham', 'Mushaddad Noon/Meem, Ikhfa, Iqlab, Idgham')) + '</text>' +

      /* Clickable Audio Samples */
      '<g class="qv-click-node" data-speak="اِنَّ اللّٰهَ" role="button" tabindex="0" aria-label="اِنَّ اللّٰهَ">' +
      '<rect class="qv-node-bg" x="366" y="154" width="116" height="62" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--tj-ghunnah, #b45309)" stroke-width="1.3"/>' +
      '<text x="424" y="188" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">اِنَّ اللّٰهَ</text>' +
      '<text x="424" y="207" text-anchor="middle" ' + svgFontSoftAttr(l, 9.5) + ' fill="var(--tj-ghunnah, #b45309)">' + esc(tr(l, 'نونِ مشدد', 'Noon Shaddah', 'Noon Shaddah')) + '</text>' +
      speakBtnIcon(466, 200, 'var(--tj-ghunnah, #b45309)') +
      '</g>' +

      '<g class="qv-click-node" data-speak="ثُمَّ" role="button" tabindex="0" aria-label="ثُمَّ">' +
      '<rect class="qv-node-bg" x="494" y="154" width="112" height="62" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--tj-ghunnah, #b45309)" stroke-width="1.3"/>' +
      '<text x="550" y="188" text-anchor="middle" ' + svgArAttr(24) + ' fill="var(--arabic, #0d1612)">ثُمَّ</text>' +
      '<text x="550" y="207" text-anchor="middle" ' + svgFontSoftAttr(l, 9.5) + ' fill="var(--tj-ghunnah, #b45309)">' + esc(tr(l, 'میمِ مشدد', 'Meem Shaddah', 'Meem Shaddah')) + '</text>' +
      speakBtnIcon(590, 200, 'var(--tj-ghunnah, #b45309)') +
      '</g>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     6. DR. AYMAN SUWAID ISTI'LA (TAFKHEEM) VS ISTIFAL (TARQEEQ) COMPARISON
     ------------------------------------------------------------------------ */
  function renderIstilaInner(lang, pairKey) {
    var l = normLang(lang);
    var p = resolvePairObj(pairKey);
    var id = uid('istila');

    var tabsHtml = '<div class="qv-istila-tabs" role="tablist" aria-label="' + esc(tr(l, 'پُر اور باریک حروف کے جوڑے', 'Pur aur Bareek Huroof ke Jode', 'Heavy vs Light Letter Pairs')) + '">';
    for (var i = 0; i < ISTILA_PAIRS.length; i++) {
      var it = ISTILA_PAIRS[i];
      var isOn = it.key === p.key;
      tabsHtml += (
        '<button type="button" class="qv-istila-tab' + (isOn ? ' is-active' : '') + '"' +
        ' role="tab" aria-selected="' + (isOn ? 'true' : 'false') + '"' +
        ' data-qv-action="istila-pair" data-pair="' + it.key + '">' +
        '<span class="qv-ar" lang="ar" dir="rtl">' + it.heavy + ' / ' + it.light + '</span>' +
        '</button>'
      );
    }
    tabsHtml += '</div>';

    var heavyTitle = tr(l, 'تفخیم و استعلاء (پُر / موٹا)', 'Tafkheem o Isti\'la (Pur / Mota)', 'Tafkheem / Isti\'la (Heavy)');
    var lightTitle = tr(l, 'ترقیق و استفال (باریک)', 'Tarqeeq o Istifal (Bareek)', 'Tarqeeq / Istifal (Light)');

    var svgHtml = (
      '<svg class="qv-svg" viewBox="0 0 660 274" role="img" aria-label="' + esc(heavyTitle + ' vs ' + lightTitle) + '">' +
      '<defs>' +
      '<radialGradient id="' + id + '_echo" cx="50%" cy="46%" r="54%">' +
      '<stop offset="0%" stop-color="var(--warn, #a14908)" stop-opacity="0.32"/>' +
      '<stop offset="100%" stop-color="var(--warn, #a14908)" stop-opacity="0.02"/>' +
      '</radialGradient>' +
      '</defs>' +

      /* LEFT PANEL: TAFKHEEM / ISTI'LA (RAISED TONGUE ROOT) */
      '<rect x="6" y="6" width="318" height="262" rx="14" fill="var(--surface-2, #f4ecdb)" fill-opacity="0.52" stroke="var(--warn, #a14908)" stroke-width="1.6"/>' +
      '<text x="165" y="29" text-anchor="middle" ' + svgFontAttr(l, 12) + ' fill="var(--warn, #a14908)">' + esc(heavyTitle) + '</text>' +

      /* Sagittal Head Outline (Left) */
      '<path d="M168 42 C112 44, 84 74, 76 112 C72 126, 60 135, 54 143 C51 148, 57 155, 70 156 L72 168 C64 173, 64 182, 71 188 C65 194, 66 206, 76 212 C80 226, 98 238, 128 242 L248 242 C264 214, 278 178, 278 134 C278 78, 232 40, 168 42 Z" fill="var(--card, #fffdf8)" stroke="var(--muted, #574e40)" stroke-width="1.5"/>' +
      /* Hard & Soft Palate */
      '<path d="M84 164 C112 138, 174 134, 210 156 C220 163, 224 174, 218 184" fill="none" stroke="var(--muted, #574e40)" stroke-width="1.6" stroke-linecap="round"/>' +
      /* Full-Mouth Resonance Cavity Glow */
      '<ellipse cx="152" cy="176" rx="54" ry="26" fill="url(#' + id + '_echo)"/>' +
      /* Upward Echo Arcs hitting Palate */
      '<path d="M128 164 Q152 146 176 164" fill="none" stroke="var(--warn, #a14908)" stroke-width="1.8" stroke-dasharray="4 3"/>' +
      '<path d="M140 174 Q158 158 178 174" fill="none" stroke="var(--warn, #a14908)" stroke-width="1.5" opacity="0.78"/>' +
      /* RAISED POSTERIOR TONGUE ROOT (Isti'la Profile) */
      '<path d="M90 194 C104 186, 134 196, 162 184 C186 173, 206 160, 214 176 C222 194, 214 222, 198 232 C164 236, 112 224, 90 194 Z" fill="var(--warn, #a14908)" fill-opacity="0.34" stroke="var(--warn, #a14908)" stroke-width="2.2"/>' +
      /* Upward Arrow on Tongue Root */
      '<path d="M192 210 L192 178 M186 184 L192 178 L198 184" fill="none" stroke="var(--warn, #a14908)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="150" y="258" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--warn, #a14908)">' + esc(tr(l, 'زبان کی جڑ اوپر + منہ بھر کر گونج', 'Zaban ki jar oopar + munh bhar goonj', 'Back tongue raised + full-mouth echo')) + '</text>' +

      /* Clickable Heavy Letter Pill */
      '<g class="qv-click-node" data-speak="' + p.heavy + '" role="button" tabindex="0" aria-label="' + esc(tr(l, p.heavyUr, p.heavyRo, p.heavyEn)) + '">' +
      '<rect class="qv-node-bg" x="234" y="46" width="78" height="68" rx="13" fill="var(--card, #fffdf8)" stroke="var(--warn, #a14908)" stroke-width="1.8"/>' +
      '<text x="273" y="88" text-anchor="middle" ' + svgArAttr(34) + ' fill="var(--warn, #a14908)">' + p.heavy + '</text>' +
      speakBtnIcon(296, 98, 'var(--warn, #a14908)') +
      '</g>' +

      /* RIGHT PANEL: TARQEEQ / ISTIFAL (FLAT RELAXED TONGUE) */
      '<rect x="336" y="6" width="318" height="262" rx="14" fill="var(--surface-2, #f4ecdb)" fill-opacity="0.52" stroke="var(--ok, #157a3a)" stroke-width="1.6"/>' +
      '<text x="495" y="29" text-anchor="middle" ' + svgFontAttr(l, 12) + ' fill="var(--ok, #157a3a)">' + esc(lightTitle) + '</text>' +

      /* Sagittal Head Outline (Right) */
      '<path d="M498 42 C442 44, 414 74, 406 112 C402 126, 390 135, 384 143 C381 148, 387 155, 400 156 L402 168 C394 173, 394 182, 401 188 C395 194, 396 206, 406 212 C410 226, 428 238, 458 242 L578 242 C594 214, 608 178, 608 134 C608 78, 562 40, 498 42 Z" fill="var(--card, #fffdf8)" stroke="var(--muted, #574e40)" stroke-width="1.5"/>' +
      /* Hard & Soft Palate */
      '<path d="M414 164 C442 138, 504 134, 540 156 C550 163, 554 174, 548 184" fill="none" stroke="var(--muted, #574e40)" stroke-width="1.6" stroke-linecap="round"/>' +
      /* Forward Straight Clear Airflow Arrow */
      '<path d="M524 178 L398 178 M406 172 L398 178 L406 184" fill="none" stroke="var(--ok, #157a3a)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      /* FLAT RELAXED TONGUE (Istifal Profile) */
      '<path d="M420 198 C446 192, 488 192, 522 198 C542 203, 548 218, 536 232 C498 236, 444 228, 420 198 Z" fill="var(--ok, #157a3a)" fill-opacity="0.30" stroke="var(--ok, #157a3a)" stroke-width="2.2"/>' +
      /* Downward Relaxed Indicator */
      '<path d="M518 186 L518 206 M513 201 L518 206 L523 201" fill="none" stroke="var(--ok, #157a3a)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="480" y="258" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--ok, #157a3a)">' + esc(tr(l, 'زبان نیچے ہموار + سیدھی صاف آواز', 'Zaban neeche hamwar + seedhi saaf aawaz', 'Flat relaxed tongue + clear forward airflow')) + '</text>' +

      /* Clickable Light Letter Pill */
      '<g class="qv-click-node" data-speak="' + p.light + '" role="button" tabindex="0" aria-label="' + esc(tr(l, p.lightUr, p.lightRo, p.lightEn)) + '">' +
      '<rect class="qv-node-bg" x="564" y="46" width="78" height="68" rx="13" fill="var(--card, #fffdf8)" stroke="var(--ok, #157a3a)" stroke-width="1.8"/>' +
      '<text x="603" y="88" text-anchor="middle" ' + svgArAttr(34) + ' fill="var(--ok, #157a3a)">' + p.light + '</text>' +
      speakBtnIcon(626, 98, 'var(--ok, #157a3a)') +
      '</g>' +
      '</svg>'
    );

    return (
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">' +
      '<div>' + txtSpan(l,
        'تفخیم (استعلاء) بمقابلہ ترقیق (استفال) کا عملی نقشہ',
        'Tafkheem (Isti\'la) bamukaabla Tarqeeq (Istifal) ka Amali Naqsha',
        'Tongue Posture Lab: Tafkheem (Heavy) vs Tarqeeq (Light)'
      ) + '</div>' +
      '<span class="qv-ar" style="font-size:21px;color:var(--gold, #8a5d0b);" lang="ar" dir="rtl">' + p.heavy + '  ⇄  ' + p.light + '</span>' +
      '</div>' +
      tabsHtml +
      svgHtml +
      '<div class="qv-istila-tip">' + txtSpan(l, p.tipUr, p.tipRo, p.tipEn) + '</div>'
    );
  }

  function renderIstilaComparisonSvg(lang, pairKey) {
    ensureReady();
    var l = normLang(lang);
    return (
      '<div class="qv-istila-box" data-qv-lang="' + l + '">' +
      renderIstilaInner(l, pairKey || 'sad') +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     7. LAAM OF ALLAH (TAKHTI 16) & RULES OF RAA (TAKHTI 14) MATRIX
     ------------------------------------------------------------------------ */
  function renderLaamRaaSvg(lang, mode) {
    ensureReady();
    var l = normLang(lang);
    var m = mode === 'raa' ? 'raa' : 'allah';

    if (m === 'allah') {
      var titleA = tr(l, 'لفظِ اللّٰہ کا قاعدہ: پُر بمقابلہ باریک', 'Lafz-e-Allah ka Qaaida: Pur bamukaabla Bareek', 'Rule of the Sacred Name Allah (Heavy vs Light)');
      return (
        '<svg class="qv-svg" viewBox="0 0 660 232" role="img" aria-label="' + esc(titleA) + '">' +
        '<rect x="2" y="2" width="656" height="228" rx="16" fill="var(--surface-2, #f4ecdb)" fill-opacity="0.46" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +

        /* Heavy Card */
        '<rect x="14" y="14" width="310" height="204" rx="14" fill="var(--card, #fffdf8)" stroke="var(--warn, #a14908)" stroke-width="1.8"/>' +
        '<rect x="14" y="14" width="310" height="34" rx="14" fill="var(--warn, #a14908)" opacity="0.16"/>' +
        '<text x="169" y="36" text-anchor="middle" ' + svgFontAttr(l, 12) + ' fill="var(--warn, #a14908)">' + esc(tr(l, 'پُر (موٹا): زبر یا پیش کے بعد', 'Pur (Heavy): Zabar ya Pesh ke Baad', 'Heavy (Tafkheem): After Fatha or Damma')) + '</text>' +
        '<text x="169" y="76" text-anchor="middle" ' + svgArAttr(24) + ' fill="var(--warn, #a14908)">◌َ / ◌ُ  +  اللّٰه</text>' +
        '<path d="M52 104 Q88 90 124 104 Q160 118 196 104 Q232 90 268 104" fill="none" stroke="var(--warn, #a14908)" stroke-width="3.2" stroke-linecap="round"/>' +

        '<g class="qv-click-node" data-speak="قَالَ اللّٰهُ" role="button" tabindex="0" aria-label="قَالَ اللّٰهُ">' +
        '<rect class="qv-node-bg" x="28" y="132" width="134" height="68" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--warn, #a14908)" stroke-width="1.2"/>' +
        '<text x="95" y="168" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">قَالَ اللّٰهُ</text>' +
        '<text x="95" y="190" text-anchor="middle" ' + svgFontSoftAttr(l, 9.5) + ' fill="var(--warn, #a14908)">' + esc(tr(l, 'زبر کے بعد', 'Zabar ke baad', 'After Fatha')) + '</text>' +
        speakBtnIcon(148, 184, 'var(--warn, #a14908)') +
        '</g>' +

        '<g class="qv-click-node" data-speak="حُدُوْدُ اللّٰهِ" role="button" tabindex="0" aria-label="حُدُوْدُ اللّٰهِ">' +
        '<rect class="qv-node-bg" x="176" y="132" width="134" height="68" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--warn, #a14908)" stroke-width="1.2"/>' +
        '<text x="243" y="168" text-anchor="middle" ' + svgArAttr(21) + ' fill="var(--arabic, #0d1612)">حُدُوْدُ اللّٰهِ</text>' +
        '<text x="243" y="190" text-anchor="middle" ' + svgFontSoftAttr(l, 9.5) + ' fill="var(--warn, #a14908)">' + esc(tr(l, 'پیش کے بعد', 'Pesh ke baad', 'After Damma')) + '</text>' +
        speakBtnIcon(296, 184, 'var(--warn, #a14908)') +
        '</g>' +

        /* Light Card */
        '<rect x="336" y="14" width="310" height="204" rx="14" fill="var(--card, #fffdf8)" stroke="var(--ok, #157a3a)" stroke-width="1.8"/>' +
        '<rect x="336" y="14" width="310" height="34" rx="14" fill="var(--ok, #157a3a)" opacity="0.16"/>' +
        '<text x="491" y="36" text-anchor="middle" ' + svgFontAttr(l, 12) + ' fill="var(--ok, #157a3a)">' + esc(tr(l, 'باریک: زیر کے بعد', 'Bareek (Light): Zer ke Baad', 'Light (Tarqeeq): After Kasra')) + '</text>' +
        '<text x="491" y="76" text-anchor="middle" ' + svgArAttr(24) + ' fill="var(--ok, #157a3a)">◌ِ  +  اللّٰه</text>' +
        '<path d="M374 104 Q410 98 446 104 Q482 110 518 104 Q554 98 590 104" fill="none" stroke="var(--ok, #157a3a)" stroke-width="1.8" stroke-linecap="round"/>' +

        '<g class="qv-click-node" data-speak="بَلِ اللّٰهُ" role="button" tabindex="0" aria-label="بَلِ اللّٰهُ">' +
        '<rect class="qv-node-bg" x="350" y="132" width="134" height="68" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--ok, #157a3a)" stroke-width="1.2"/>' +
        '<text x="417" y="168" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">بَلِ اللّٰهُ</text>' +
        '<text x="417" y="190" text-anchor="middle" ' + svgFontSoftAttr(l, 9.5) + ' fill="var(--ok, #157a3a)">' + esc(tr(l, 'زیر کے بعد', 'Zer ke baad', 'After Kasra')) + '</text>' +
        speakBtnIcon(470, 184, 'var(--ok, #157a3a)') +
        '</g>' +

        '<g class="qv-click-node" data-speak="دِیْنِ اللّٰهِ" role="button" tabindex="0" aria-label="دِیْنِ اللّٰهِ">' +
        '<rect class="qv-node-bg" x="498" y="132" width="134" height="68" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--ok, #157a3a)" stroke-width="1.2"/>' +
        '<text x="565" y="168" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">دِیْنِ اللّٰهِ</text>' +
        '<text x="565" y="190" text-anchor="middle" ' + svgFontSoftAttr(l, 9.5) + ' fill="var(--ok, #157a3a)">' + esc(tr(l, 'زیر کے بعد', 'Zer ke baad', 'After Kasra')) + '</text>' +
        speakBtnIcon(618, 184, 'var(--ok, #157a3a)') +
        '</g>' +
        '</svg>'
      );
    }

    /* Mode 'raa' (Takhti 14 Heavy vs Light Matrix) */
    var titleR = tr(l, 'را (ر) کے پُر اور باریک ہونے کا نقشہ', 'Raa (ر) ke Pur aur Bareek Hone ka Naqsha', 'Rules of Raa (Heavy vs Light Visual Matrix)');
    return (
      '<svg class="qv-svg" viewBox="0 0 660 296" role="img" aria-label="' + esc(titleR) + '">' +
      '<rect x="2" y="2" width="656" height="292" rx="16" fill="var(--surface-2, #f4ecdb)" fill-opacity="0.46" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +

      /* Left: RAA HEAVY (TAFKHEEM) */
      '<rect x="14" y="14" width="310" height="268" rx="14" fill="var(--card, #fffdf8)" stroke="var(--warn, #a14908)" stroke-width="1.8"/>' +
      '<rect x="14" y="14" width="310" height="34" rx="14" fill="var(--warn, #a14908)" opacity="0.16"/>' +
      '<text x="169" y="36" text-anchor="middle" ' + svgFontAttr(l, 12) + ' fill="var(--warn, #a14908)">' + esc(tr(l, 'را پُر (موٹی) کب پڑھی جائے؟', 'Raa Pur (Heavy) Kab Padhi Jaaye?', 'When is Raa Heavy (Tafkheem)?')) + '</text>' +

      '<g class="qv-click-node" data-speak="اَرْسَلْنَا" role="button" tabindex="0" aria-label="اَرْسَلْنَا">' +
      '<rect class="qv-node-bg" x="26" y="60" width="286" height="62" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--warn, #a14908)" stroke-width="1.1"/>' +
      '<text x="125" y="84" text-anchor="middle" ' + svgFontAttr(l, 10.6) + ' fill="var(--text, #1c1914)">' + svgText(l, tr(l, '۱. رَ / رُ یا زبر/پیش کے بعد رْ', '1. رَ / رُ ya Zabar/Pesh ke baad رْ', '1. Fatha/Damma on ر or before رْ'), 14) + '</text>' +
      '<text x="125" y="108" text-anchor="middle" ' + svgFontSoftAttr(l, 9.6) + ' fill="var(--muted, #574e40)">' + svgText(l, tr(l, 'زبان کی جڑ ہلکی اوپر اٹھائیں', 'Zaban ki jar oopar uthayein', 'Full mouth resonance'), 13.5) + '</text>' +
      '<text x="262" y="98" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">اَرْسَلْنَا</text>' +
      speakBtnIcon(298, 92, 'var(--warn, #a14908)') +
      '</g>' +

      '<g class="qv-click-node" data-speak="اِرْجِعِیْ" role="button" tabindex="0" aria-label="اِرْجِعِیْ">' +
      '<rect class="qv-node-bg" x="26" y="132" width="286" height="62" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--warn, #a14908)" stroke-width="1.1"/>' +
      '<text x="125" y="156" text-anchor="middle" ' + svgFontAttr(l, 10.6) + ' fill="var(--text, #1c1914)">' + svgText(l, tr(l, '۲. عارضی زیر (ہمزہ وصلی) کے بعد', '2. Aarzi Zer (Wasl) ke baad', '2. After Temporary Kasra (Wasl)'), 14) + '</text>' +
      '<text x="125" y="180" text-anchor="middle" ' + svgFontSoftAttr(l, 9.6) + ' fill="var(--muted, #574e40)">' + svgText(l, tr(l, 'پچھلا زیر اصلی نہ ہو تو رْ پُر ہوگی', 'Aarzi zer par رْ pur rahegi', 'Remains heavy despite initial Kasra'), 13.5) + '</text>' +
      '<text x="262" y="170" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">اِرْجِعِیْ</text>' +
      speakBtnIcon(298, 164, 'var(--warn, #a14908)') +
      '</g>' +

      '<g class="qv-click-node" data-speak="مِرْصَادًا" role="button" tabindex="0" aria-label="مِرْصَادًا">' +
      '<rect class="qv-node-bg" x="26" y="204" width="286" height="64" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--warn, #a14908)" stroke-width="1.1"/>' +
      '<text x="125" y="228" text-anchor="middle" ' + svgFontAttr(l, 10.6) + ' fill="var(--text, #1c1914)">' + svgText(l, tr(l, '۳. رْ کے بعد حرفِ مستعلیہ ہو', '3. رْ ke baad Mustaliyah Harf', '3. Followed by Heavy Letter'), 14) + '</text>' +
      '<text x="125" y="252" text-anchor="middle" ' + svgFontSoftAttr(l, 9.6) + ' fill="var(--muted, #574e40)">' + svgText(l, tr(l, 'ایک ہی کلمے میں ص، ط، ق آئے', 'Ek hi lafz mein ص / ط / ق aaye', 'Same word before ص / ط / ق'), 13.5) + '</text>' +
      '<text x="262" y="242" text-anchor="middle" ' + svgArAttr(21) + ' fill="var(--arabic, #0d1612)">مِرْصَادًا</text>' +
      speakBtnIcon(298, 236, 'var(--warn, #a14908)') +
      '</g>' +

      /* Right: RAA LIGHT (TARQEEQ) */
      '<rect x="336" y="14" width="310" height="268" rx="14" fill="var(--card, #fffdf8)" stroke="var(--ok, #157a3a)" stroke-width="1.8"/>' +
      '<rect x="336" y="14" width="310" height="34" rx="14" fill="var(--ok, #157a3a)" opacity="0.16"/>' +
      '<text x="491" y="36" text-anchor="middle" ' + svgFontAttr(l, 12) + ' fill="var(--ok, #157a3a)">' + esc(tr(l, 'را باریک کب پڑھی جائے؟', 'Raa Bareek (Light) Kab Padhi Jaaye?', 'When is Raa Light (Tarqeeq)?')) + '</text>' +

      '<g class="qv-click-node" data-speak="رِ" role="button" tabindex="0" aria-label="رِ">' +
      '<rect class="qv-node-bg" x="348" y="60" width="286" height="62" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--ok, #157a3a)" stroke-width="1.1"/>' +
      '<text x="447" y="84" text-anchor="middle" ' + svgFontAttr(l, 10.6) + ' fill="var(--text, #1c1914)">' + svgText(l, tr(l, '۱. را کے نیچے زیر (رِ) ہو', '1. Raa ke neeche Zer (رِ) ho', '1. Raa carries Kasra (رِ)'), 14) + '</text>' +
      '<text x="447" y="108" text-anchor="middle" ' + svgFontSoftAttr(l, 9.6) + ' fill="var(--muted, #574e40)">' + svgText(l, tr(l, 'ہمیشہ باریک اور صاف آواز', 'Hamesha bareek aur saaf', 'Always pronounced light'), 13.5) + '</text>' +
      '<text x="584" y="98" text-anchor="middle" ' + svgArAttr(26) + ' fill="var(--arabic, #0d1612)">رِ</text>' +
      speakBtnIcon(620, 92, 'var(--ok, #157a3a)') +
      '</g>' +

      '<g class="qv-click-node" data-speak="وَاصْبِرْ" role="button" tabindex="0" aria-label="وَاصْبِرْ">' +
      '<rect class="qv-node-bg" x="348" y="132" width="286" height="62" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--ok, #157a3a)" stroke-width="1.1"/>' +
      '<text x="447" y="156" text-anchor="middle" ' + svgFontAttr(l, 10.6) + ' fill="var(--text, #1c1914)">' + svgText(l, tr(l, '۲. اصلی زیر کے بعد رْ (بغیر مستعلیہ)', '2. Asli Zer ke baad رْ', '2. Sukoon رْ after Original Kasra'), 14) + '</text>' +
      '<text x="447" y="180" text-anchor="middle" ' + svgFontSoftAttr(l, 9.6) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'بعد میں پُر حرف نہ ہو تو باریک', 'Baad mein pur harf na ho', 'No heavy letter immediately after')) + '</text>' +
      '<text x="580" y="170" text-anchor="middle" ' + svgArAttr(22) + ' fill="var(--arabic, #0d1612)">وَاصْبِرْ</text>' +
      speakBtnIcon(620, 164, 'var(--ok, #157a3a)') +
      '</g>' +

      '<g class="qv-click-node" data-speak="مُنْهَمِرْ" role="button" tabindex="0" aria-label="مُنْهَمِرْ">' +
      '<rect class="qv-node-bg" x="348" y="204" width="286" height="64" rx="11" fill="var(--surface-2, #f4ecdb)" stroke="var(--ok, #157a3a)" stroke-width="1.1"/>' +
      '<text x="447" y="228" text-anchor="middle" ' + svgFontAttr(l, 10.6) + ' fill="var(--text, #1c1914)">' + esc(tr(l, '۳. یائے ساکنہ یا زیر پر وقف', '3. Yaa Sakinah ya Zer par Waqf', '3. After Yaa Sakinah or Kasra Stop')) + '</text>' +
      '<text x="447" y="252" text-anchor="middle" ' + svgFontSoftAttr(l, 9.6) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'مثلاً قَدِیْرْ، خَیْرْ، مُنْهَمِرْ', 'Masalan Qadeer, Khayr, Munhamir', 'Examples: Qadeer, Khayr, Munhamir')) + '</text>' +
      '<text x="580" y="242" text-anchor="middle" ' + svgArAttr(21) + ' fill="var(--arabic, #0d1612)">مُنْهَمِرْ</text>' +
      speakBtnIcon(620, 236, 'var(--ok, #157a3a)') +
      '</g>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     8. HARAKAT / TANWEEN / MADDAH DOTTED-CIRCLE & MOUTH BIOMECHANICS STRIP
     ------------------------------------------------------------------------ */
  function renderHarakatStripSvg(lang, subset) {
    ensureReady();
    var l = normLang(lang);
    var sub = subset || 'all';

    function mouthMini(cx, cy, kind, clr) {
      if (kind === 'open') {
        return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="13" ry="8" fill="' + clr + '" opacity="0.22" stroke="' + clr + '" stroke-width="1.6"/><path d="M' + (cx - 10) + ' ' + cy + ' Q' + cx + ' ' + (cy + 5) + ' ' + (cx + 10) + ' ' + cy + '" fill="none" stroke="' + clr + '" stroke-width="1.2"/>';
      }
      if (kind === 'smile') {
        return '<path d="M' + (cx - 14) + ' ' + (cy - 2) + ' Q' + cx + ' ' + (cy + 9) + ' ' + (cx + 14) + ' ' + (cy - 2) + '" fill="none" stroke="' + clr + '" stroke-width="2" stroke-linecap="round"/><path d="M' + (cx - 11) + ' ' + (cy + 5) + ' L' + cx + ' ' + (cy + 10) + ' L' + (cx + 11) + ' ' + (cy + 5) + '" fill="none" stroke="' + clr + '" stroke-width="1.2" opacity="0.7"/>';
      }
      if (kind === 'round') {
        return '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="' + clr + '" opacity="0.22" stroke="' + clr + '" stroke-width="2"/><circle cx="' + cx + '" cy="' + cy + '" r="3.4" fill="var(--card, #fffdf8)" stroke="' + clr + '" stroke-width="1.3"/>';
      }
      if (kind === 'stop') {
        return '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="' + clr + '" opacity="0.16" stroke="' + clr + '" stroke-width="1.6"/><rect x="' + (cx - 3.5) + '" y="' + (cy - 3.5) + '" width="7" height="7" rx="1.5" fill="' + clr + '"/>';
      }
      if (kind === 'double') {
        return '<path d="M' + (cx - 13) + ' ' + (cy + 4) + ' L' + (cx - 7) + ' ' + (cy - 5) + ' L' + cx + ' ' + (cy + 4) + ' L' + (cx + 7) + ' ' + (cy - 5) + ' L' + (cx + 13) + ' ' + (cy + 4) + '" fill="none" stroke="' + clr + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
      }
      /* nasal or 2-beat */
      return '<path d="M' + (cx - 15) + ' ' + cy + ' L' + (cx + 15) + ' ' + cy + ' M' + (cx + 9) + ' ' + (cy - 4) + ' L' + (cx + 15) + ' ' + cy + ' L' + (cx + 9) + ' ' + (cy + 4) + '" fill="none" stroke="' + clr + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    }

    var cards = [];
    if (sub === 'tanween') {
      cards = [
        { glyph: '◌ً', ur: 'دو زبر (تنوین)', ro: 'Do Zabar (an)', en: 'Fathatain (-an)', cueUr: 'منہ کھول کر + نْ', cueRo: 'Munh khule + نْ', cueEn: 'Open + n sound', mouth: 'open', speak: 'بًا', sample: 'بًا', clr: 'var(--accent, #0b5545)' },
        { glyph: '◌ٍ', ur: 'دو زیر (تنوین)', ro: 'Do Zer (in)', en: 'Kasratain (-in)', cueUr: 'آواز نیچے + نْ', cueRo: 'Aawaz neeche + نْ', cueEn: 'Lower jaw + n', mouth: 'smile', speak: 'بٍ', sample: 'بٍ', clr: 'var(--ql-halq, #0284c7)' },
        { glyph: '◌ٌ', ur: 'دو پیش (تنوین)', ro: 'Do Pesh (un)', en: 'Dammatain (-un)', cueUr: 'ہونٹ گول + نْ', cueRo: 'Honth gol + نْ', cueEn: 'Round lips + n', mouth: 'round', speak: 'بٌ', sample: 'بٌ', clr: 'var(--tj-idgham-ghunnah, #6d28d9)' }
      ];
    } else if (sub === 'maddah') {
      cards = [
        { glyph: '◌ٰ', ur: 'کھڑا زبر = الف مدّہ', ro: 'Khada Zabar (2 beats)', en: 'Vertical Fatha (2 beats)', cueUr: 'بَا کی طرح ۲ حرکات', cueRo: 'بَا jaisa 2 harakat', cueEn: 'Hold 2 counts (aa)', mouth: 'open', speak: 'بَا', sample: 'بَا', clr: 'var(--ok, #157a3a)' },
        { glyph: '◌ٖ', ur: 'کھڑی زیر = یائے مدّہ', ro: 'Khadi Zer (2 beats)', en: 'Vertical Kasra (2 beats)', cueUr: 'بِیْ کی طرح ۲ حرکات', cueRo: 'بِیْ jaisa 2 harakat', cueEn: 'Hold 2 counts (ee)', mouth: 'smile', speak: 'بِیْ', sample: 'بِیْ', clr: 'var(--ql-halq, #0284c7)' },
        { glyph: '◌ٗ', ur: 'الٹا پیش = واؤ مدّہ', ro: 'Ulta Pesh (2 beats)', en: 'Inverted Damma (2 beats)', cueUr: 'بُوْ کی طرح ۲ حرکات', cueRo: 'بُوْ jaisa 2 harakat', cueEn: 'Hold 2 counts (oo)', mouth: 'round', speak: 'بُوْ', sample: 'بُوْ', clr: 'var(--tj-idgham-ghunnah, #6d28d9)' }
      ];
    } else if (sub === 'basic') {
      cards = [
        { glyph: '◌َ', ur: 'زبر (فتحہ)', ro: 'Zabar (Fatha)', en: 'Fatha (a)', cueUr: 'منہ کھول کر جلد پڑھیں', cueRo: 'Munh kholein (1 beat)', cueEn: 'Open mouth (1 beat)', mouth: 'open', speak: 'بَ', sample: 'بَ', clr: 'var(--accent, #0b5545)' },
        { glyph: '◌ِ', ur: 'زیر (کسرہ)', ro: 'Zer (Kasra)', en: 'Kasra (i)', cueUr: 'آواز نیچے جھکائیں', cueRo: 'Aawaz neeche (1 beat)', cueEn: 'Drop jaw (1 beat)', mouth: 'smile', speak: 'بِ', sample: 'بِ', clr: 'var(--ql-halq, #0284c7)' },
        { glyph: '◌ُ', ur: 'پیش (ضمہ)', ro: 'Pesh (Damma)', en: 'Damma (u)', cueUr: 'دونوں ہونٹ گول کریں', cueRo: 'Honth gol (1 beat)', cueEn: 'Round lips (1 beat)', mouth: 'round', speak: 'بُ', sample: 'بُ', clr: 'var(--tj-idgham-ghunnah, #6d28d9)' }
      ];
    } else {
      cards = [
        { glyph: '◌َ', ur: 'زبر', ro: 'Fatha', en: 'Fatha', cueUr: 'کھلا منہ', cueRo: 'Open mouth', cueEn: 'Open mouth', mouth: 'open', speak: 'بَ', sample: 'بَ', clr: 'var(--accent, #0b5545)' },
        { glyph: '◌ِ', ur: 'زیر', ro: 'Kasra', en: 'Kasra', cueUr: 'نچلا جبڑا', cueRo: 'Lower jaw', cueEn: 'Lower jaw', mouth: 'smile', speak: 'بِ', sample: 'بِ', clr: 'var(--ql-halq, #0284c7)' },
        { glyph: '◌ُ', ur: 'پیش', ro: 'Damma', en: 'Damma', cueUr: 'گول ہونٹ', cueRo: 'Round lips', cueEn: 'Round lips', mouth: 'round', speak: 'بُ', sample: 'بُ', clr: 'var(--tj-idgham-ghunnah, #6d28d9)' },
        { glyph: '◌ْ', ur: 'جزم (سکون)', ro: 'Sukoon', en: 'Sukoon', cueUr: 'آواز روکیں', cueRo: 'Stop / Join', cueEn: 'Hold & join', mouth: 'stop', speak: 'اَبْ', sample: 'اَبْ', clr: 'var(--warn, #a14908)' },
        { glyph: '◌ّ', ur: 'تشدید', ro: 'Tashdeed', en: 'Shaddah', cueUr: '۲ بار سختی', cueRo: '2x Stress', cueEn: 'Double hold', mouth: 'double', speak: 'اَبَّ', sample: 'اَبَّ', clr: 'var(--tj-ikhfa, #be185d)' }
      ];
    }

    var n = cards.length;
    var vw = 660;
    var pad = 12;
    var gap = 10;
    var cw = Math.floor((vw - pad * 2 - gap * (n - 1)) / n);
    var out = '';

    for (var i = 0; i < n; i++) {
      var c = cards[i];
      var x = pad + i * (cw + gap);
      var cx = x + cw / 2;
      out += (
        '<g class="qv-click-node" data-speak="' + esc(c.speak) + '" role="button" tabindex="0" aria-label="' + esc(tr(l, c.ur, c.ro, c.en)) + '">' +
        '<rect class="qv-node-bg" x="' + x + '" y="10" width="' + cw + '" height="154" rx="14" fill="var(--card, #fffdf8)" stroke="' + c.clr + '" stroke-width="1.5"/>' +
        '<text x="' + cx + '" y="50" text-anchor="middle" ' + svgArAttr(30) + ' fill="' + c.clr + '">' + c.glyph + '</text>' +
        '<text x="' + cx + '" y="76" text-anchor="middle" ' + svgFontAttr(l, n === 3 ? 12 : 11) + ' fill="var(--text, #1c1914)">' + esc(tr(l, c.ur, c.ro, c.en)) + '</text>' +
        mouthMini(cx, 97, c.mouth, c.clr) +
        '<text x="' + cx + '" y="122" text-anchor="middle" ' + svgFontSoftAttr(l, n === 3 ? 10.2 : 9.2) + ' fill="var(--muted, #574e40)">' + svgText(l, tr(l, c.cueUr, c.cueRo, c.cueEn), 13.5) + '</text>' +
        '<rect x="' + (cx - 32) + '" y="130" width="64" height="26" rx="8" fill="var(--surface-2, #f4ecdb)" stroke="' + c.clr + '" stroke-width="1"/>' +
        '<text x="' + (cx - 5) + '" y="149" text-anchor="middle" ' + svgArAttr(19) + ' fill="var(--arabic, #0d1612)">' + c.sample + '</text>' +
        speakBtnIcon(cx + 16, 138, c.clr) +
        '</g>'
      );
    }

    return (
      '<svg class="qv-svg" viewBox="0 0 660 174" role="img" aria-label="' + esc(tr(l, 'حرکات اور منہ کی بناوٹ', 'Harakat aur Munh ki Banawat', 'Vowel Marks & Mouth Posture Guide')) + '">' +
      '<rect x="2" y="2" width="656" height="170" rx="16" fill="var(--surface-2, #f4ecdb)" fill-opacity="0.46" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +
      out +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     9. WAQF 28x28 STOP-LIGHT SIGNAL ICONS
     ------------------------------------------------------------------------ */
  function renderWaqfSignalIcon(cat, symbol) {
    ensureReady();
    var sym = String(symbol || '').trim();
    var isRtl = normLang() === 'ur';

    /* Mandatory Stop Octagon (م / مـ) */
    if (sym === 'م' || sym === 'مـ') {
      return (
        '<svg class="qv-waqf-ico" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
        '<polygon points="9,2 19,2 26,9 26,19 19,26 9,26 2,19 2,9" fill="var(--err, #be123c)" fill-opacity="0.18" stroke="var(--err, #be123c)" stroke-width="2"/>' +
        '<rect x="9.5" y="9.5" width="9" height="9" rx="2" fill="var(--err, #be123c)"/>' +
        '</svg>'
      );
    }

    /* Do Not Stop Slashed Pause (لا) */
    if (sym === 'لا') {
      return (
        '<svg class="qv-waqf-ico" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
        '<circle cx="14" cy="14" r="11.5" fill="var(--err, #be123c)" fill-opacity="0.14" stroke="var(--err, #be123c)" stroke-width="2"/>' +
        '<rect x="10" y="9" width="2.8" height="10" rx="1" fill="var(--err, #be123c)" opacity="0.65"/>' +
        '<rect x="15.2" y="9" width="2.8" height="10" rx="1" fill="var(--err, #be123c)" opacity="0.65"/>' +
        '<line x1="6" y1="22" x2="22" y2="6" stroke="var(--err, #be123c)" stroke-width="2.4" stroke-linecap="round"/>' +
        '</svg>'
      );
    }

    /* Twin-dot XOR Bridge (مع / ۛ ۛ) */
    if (sym.indexOf('مع') !== -1 || sym.indexOf('ۛ') !== -1) {
      return (
        '<svg class="qv-waqf-ico" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
        '<rect x="2" y="2" width="24" height="24" rx="7" fill="var(--tj-idgham-ghunnah, #6d28d9)" fill-opacity="0.15" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="1.6"/>' +
        '<circle cx="8" cy="10" r="1.7" fill="var(--tj-idgham-ghunnah, #6d28d9)"/>' +
        '<circle cx="6.2" cy="14" r="1.7" fill="var(--tj-idgham-ghunnah, #6d28d9)"/>' +
        '<circle cx="9.8" cy="14" r="1.7" fill="var(--tj-idgham-ghunnah, #6d28d9)"/>' +
        '<circle cx="20" cy="10" r="1.7" fill="var(--tj-idgham-ghunnah, #6d28d9)"/>' +
        '<circle cx="18.2" cy="14" r="1.7" fill="var(--tj-idgham-ghunnah, #6d28d9)"/>' +
        '<circle cx="21.8" cy="14" r="1.7" fill="var(--tj-idgham-ghunnah, #6d28d9)"/>' +
        '<path d="M8 19 Q14 23 20 19" fill="none" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="1.6" stroke-dasharray="2.5 2" stroke-linecap="round"/>' +
        '</svg>'
      );
    }

    /* Breathless Hold (سَكْتَة / وَقْفَة) */
    if (sym.indexOf('سکتہ') !== -1 || sym.indexOf('سَكْتَة') !== -1 || sym.indexOf('سكتة') !== -1 || sym.indexOf('وقفہ') !== -1 || sym.indexOf('وَقْفَة') !== -1 || sym.indexOf('وقفة') !== -1 || sym === 'س') {
      return (
        '<svg class="qv-waqf-ico" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
        '<circle cx="14" cy="14" r="11.5" fill="var(--tj-idgham-ghunnah, #6d28d9)" fill-opacity="0.15" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="1.8" stroke-dasharray="4 2"/>' +
        '<path d="M6.5 14 Q10 9 14 14 Q18 19 21.5 14" fill="none" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="14" cy="14" r="2.3" fill="var(--tj-idgham-ghunnah, #6d28d9)"/>' +
        '</svg>'
      );
    }

    /* Same as Previous (ك) */
    if (sym === 'ك') {
      return (
        '<svg class="qv-waqf-ico" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
        '<rect x="2" y="2" width="24" height="24" rx="7" fill="var(--tj-idgham-ghunnah, #6d28d9)" fill-opacity="0.14" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="1.6"/>' +
        '<path d="M9 12 H19 M15 8 L19 12 L15 16 M19 18 H9" fill="none" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
      );
    }

    /* Complete / Preferred Stop (||) */
    if (cat === 'stop') {
      return (
        '<svg class="qv-waqf-ico" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
        '<circle cx="14" cy="14" r="11.5" fill="var(--ok, #157a3a)" fill-opacity="0.16" stroke="var(--ok, #157a3a)" stroke-width="1.9"/>' +
        '<rect x="9.5" y="8.5" width="3.2" height="11" rx="1.2" fill="var(--ok, #157a3a)"/>' +
        '<rect x="15.3" y="8.5" width="3.2" height="11" rx="1.2" fill="var(--ok, #157a3a)"/>' +
        '</svg>'
      );
    }

    /* Continue Preferred Arrow (→ / ←) */
    if (cat === 'continue') {
      var arrowPath = isRtl
        ? 'M20 14 L8 14 M13 9 L8 14 L13 19'
        : 'M8 14 L20 14 M15 9 L20 14 L15 19';
      return (
        '<svg class="qv-waqf-ico" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
        '<circle cx="14" cy="14" r="11.5" fill="var(--warn, #a14908)" fill-opacity="0.16" stroke="var(--warn, #a14908)" stroke-width="1.9"/>' +
        '<path d="' + arrowPath + '" fill="none" stroke="var(--warn, #a14908)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
      );
    }

    /* Default Special Signal */
    return (
      '<svg class="qv-waqf-ico" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
      '<circle cx="14" cy="14" r="11.5" fill="var(--tj-idgham-ghunnah, #6d28d9)" fill-opacity="0.15" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="1.8"/>' +
      '<circle cx="14" cy="14" r="4" fill="var(--tj-idgham-ghunnah, #6d28d9)"/>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     COMPACT WAQF STOPPING RULES SVG (FOR TAKHTI 17) & SIGNAL LEGEND (TAKHTI 26)
     ------------------------------------------------------------------------ */
  function renderTakhti17WaqfSvg(lang) {
    var l = normLang(lang);
    return (
      '<svg class="qv-svg" viewBox="0 0 660 176" role="img" aria-label="' + esc(tr(l, 'وقف کرنے کے ۳ بنیادی اصول', 'Waqf Karne ke 3 Buniyadi Usool', '3 Core Rules of Stopping (Waqf)')) + '">' +
      '<rect x="2" y="2" width="656" height="172" rx="16" fill="var(--surface-2, #f4ecdb)" fill-opacity="0.46" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +

      /* Card 1: Short vowel / Kasratain / Dammatain -> Sukoon */
      '<rect x="14" y="14" width="202" height="148" rx="13" fill="var(--card, #fffdf8)" stroke="var(--accent, #0b5545)" stroke-width="1.5"/>' +
      '<text x="115" y="38" text-anchor="middle" ' + svgFontAttr(l, 11) + ' fill="var(--accent, #0b5545)">' + svgText(l, tr(l, '۱. حرکت، دو زیر، دو پیش ← سکون', '1. Harakah / ◌ٍ / ◌ٌ -> Sukoon', '1. Vowel / ◌ٍ / ◌ٌ -> Sukoon'), 14) + '</text>' +
      '<text x="115" y="84" text-anchor="middle" ' + svgArAttr(24) + ' fill="var(--arabic, #0d1612)">اَحَدٌ  ←  اَحَدْ</text>' +
      '<text x="115" y="128" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'آخری حرف کو ساکن کر کے رکیں', 'Aakhiri harf sakin karein', 'Turn final letter silent')) + '</text>' +

      /* Card 2: Do Zabar (Fathatain) -> Alif Maddah */
      '<rect x="229" y="14" width="202" height="148" rx="13" fill="var(--card, #fffdf8)" stroke="var(--warn, #a14908)" stroke-width="1.5"/>' +
      '<text x="330" y="38" text-anchor="middle" ' + svgFontAttr(l, 11) + ' fill="var(--warn, #a14908)">' + esc(tr(l, '۲. دو زبر ← الفِ مدّہ', '2. Do Zabar -> Alif Maddah', '2. Fathatain -> Alif Madd')) + '</text>' +
      '<text x="330" y="84" text-anchor="middle" ' + svgArAttr(24) + ' fill="var(--arabic, #0d1612)">عَلِیْمًا  ←  عَلِیْمَا</text>' +
      '<text x="330" y="128" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--muted, #574e40)">' + esc(tr(l, 'ایک زبر اور الف ۲ حرکات کھینچیں', 'Ek zabar + alif 2 harakat', 'Replace with 2-beat Alif')) + '</text>' +

      /* Card 3: Round Taa (ة) -> Haa Sakinah (هْ) */
      '<rect x="444" y="14" width="202" height="148" rx="13" fill="var(--card, #fffdf8)" stroke="var(--tj-idgham-ghunnah, #6d28d9)" stroke-width="1.5"/>' +
      '<text x="545" y="38" text-anchor="middle" ' + svgFontAttr(l, 11) + ' fill="var(--tj-idgham-ghunnah, #6d28d9)">' + svgText(l, tr(l, '۳. گول تا (ة) ← ساکن ہا (هْ)', '3. Gol Taa (ة) -> Haa (هْ)', '3. Round Taa (ة) -> Haa (هْ)'), 14) + '</text>' +
      '<text x="545" y="84" text-anchor="middle" ' + svgArAttr(24) + ' fill="var(--arabic, #0d1612)">جَنَّةٌ  ←  جَنَّهْ</text>' +
      '<text x="545" y="128" text-anchor="middle" ' + svgFontSoftAttr(l, 10) + ' fill="var(--muted, #574e40)">' + svgText(l, tr(l, 'ہر حرکت پر گول تا، ہا ساکن بنے گی', 'Har harakat par ة, هْ banegi', 'Always softens into breathy Haa'), 13.5) + '</text>' +
      '</svg>'
    );
  }

  function renderWaqfLegendStripSvg(lang) {
    var l = normLang(lang);
    var items = [
      { sym: 'مـ', cat: 'stop', ur: 'وقفِ لازم', ro: 'Lazim (Must Stop)', en: 'Mandatory Stop', clr: 'var(--err, #be123c)' },
      { sym: 'ط / ج', cat: 'stop', ur: 'ٹھہرنا بہتر', ro: 'Stop Better', en: 'Stop Preferred', clr: 'var(--ok, #157a3a)' },
      { sym: 'صَلٰے / ز', cat: 'continue', ur: 'ملانا بہتر', ro: 'Join Better', en: 'Continue Better', clr: 'var(--warn, #a14908)' },
      { sym: 'لا', cat: 'continue', ur: 'نہ ٹھہریں', ro: 'Do Not Stop', en: 'Do Not Stop', clr: 'var(--err, #be123c)' },
      { sym: 'سَكْتَة / مع', cat: 'special', ur: 'خاص وقف', ro: 'Special Pause', en: 'Breathless / Pair', clr: 'var(--tj-idgham-ghunnah, #6d28d9)' }
    ];
    var out = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var x = 12 + i * 128;
      out += (
        '<rect x="' + x + '" y="12" width="120" height="104" rx="12" fill="var(--card, #fffdf8)" stroke="' + it.clr + '" stroke-width="1.4"/>' +
        '<text x="' + (x + 60) + '" y="56" text-anchor="middle" ' + svgArAttr(22) + ' fill="' + it.clr + '">' + it.sym + '</text>' +
        '<text x="' + (x + 60) + '" y="96" text-anchor="middle" ' + svgFontAttr(l, 10.2) + ' fill="var(--text, #1c1914)">' + esc(tr(l, it.ur, it.ro, it.en)) + '</text>'
      );
    }
    return (
      '<svg class="qv-svg" viewBox="0 0 660 128" role="img" aria-label="' + esc(tr(l, 'علاماتِ وقف کا خلاصہ', 'Alamaat-e-Waqf ka Khulasa', 'Waqf Signals Quick Key')) + '">' +
      '<rect x="2" y="2" width="656" height="124" rx="16" fill="var(--surface-2, #f4ecdb)" fill-opacity="0.46" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="1.2"/>' +
      out +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     10. SMART TAKHTI CONTEXTUAL VISUAL DISPATCHER
     ------------------------------------------------------------------------ */
  function wrapVisualCard(lang, titleUr, titleRo, titleEn, iconName, bodyHtml) {
    return (
      '<section class="qv-card" data-qv-card="1">' +
      '<button type="button" class="qv-card-head" data-qv-action="toggle-card" aria-expanded="true">' +
      '<span class="qv-card-title-wrap">' +
      '<span class="qv-card-icon"><span class="msr" aria-hidden="true">' + iconName + '</span></span>' +
      txtSpan(lang, titleUr, titleRo, titleEn) +
      '</span>' +
      '<span class="msr qv-card-chev" aria-hidden="true">expand_more</span>' +
      '</button>' +
      '<div class="qv-card-body">' + bodyHtml + '</div>' +
      '</section>'
    );
  }

  function renderTakhtiVisual(takhtiId, lang) {
    ensureReady();
    var id = parseInt(takhtiId, 10);
    var l = normLang(lang);
    switch (id) {
      case 3:
        return wrapVisualCard(l, 'حرکات کا بصری نقشہ (زبر، زیر، پیش)', 'Harakat ka Basari Naqsha (Zabar, Zer, Pesh)', 'Visual Guide: Short Vowels & Mouth Posture', 'record_voice_over', renderHarakatStripSvg(l, 'basic'));
      case 4:
        return wrapVisualCard(l, 'حروفِ مدّہ اور کھڑی حرکات (۲ حرکات)', 'Huroof-e-Maddah aur Khadi Harakat (2 Beats)', 'Visual Guide: Maddah & Vertical Vowels (2 Beats)', 'straighten', renderHarakatStripSvg(l, 'maddah'));
      case 7:
        return wrapVisualCard(l, 'تنوین (دو زبر، دو زیر، دو پیش) کی پہچان', 'Tanween (Do Zabar, Do Zer, Do Pesh)', 'Visual Guide: Tanween Double Vowels', 'graphic_eq', renderHarakatStripSvg(l, 'tanween'));
      case 8:
        return wrapVisualCard(l, 'نون ساکن اور تنوین کے ۴ قواعد کا نقشہ', 'Noon Sakinah aur Tanween ke 4 Qawaid', 'Visual Flowchart: 4 Rules of Noon Sakinah & Tanween', 'account_tree', renderNoonMapSvg(l, null));
      case 9:
        return wrapVisualCard(l, 'اِظہارِ حلقی: ۶ حروفِ حلقی کا نقشہ', 'Izhar-e-Halqi: 6 Huroof-e-Halqi ka Naqsha', 'Visual Flowchart: Izhar Halqi (6 Throat Letters)', 'account_tree', renderNoonMapSvg(l, 'izhar'));
      case 10:
        return wrapVisualCard(l, 'اِخفاء: ۱۵ حروف میں ۲ حرکات غنہ', 'Ikhfa: 15 Huroof mein 2 Harakat Ghunnah', 'Visual Flowchart: Ikhfa Nasal Concealment (15 Letters)', 'account_tree', renderNoonMapSvg(l, 'ikhfa'));
      case 11:
        return wrapVisualCard(l, 'قلقلہ (قُطْبُ جَدٍّ) کی لہریں اور مشق', 'Qalqalah (Qutb-e-Jadd) ki Lehrein aur Mashq', 'Visual Guide: Qalqalah Bounce & 5 Letters', 'waves', renderQalqalahWaveSvg(l));
      case 13:
        return wrapVisualCard(l, 'تشدید اور خیشوم (ناک) سے ۲ حرکات غنہ', 'Tashdeed aur Khayshoom (Naak) se 2 Harakat Ghunnah', 'Visual Guide: Mandatory Ghunnah Nasal Resonance', 'air', renderGhunnahSvg(l));
      case 14:
        return wrapVisualCard(l, 'را (ر) کے پُر اور باریک ہونے کا چارٹ', 'Raa (ر) ke Pur aur Bareek Hone ka Chart', 'Visual Matrix: Heavy vs Light Rules of Raa', 'compare_arrows', renderLaamRaaSvg(l, 'raa'));
      case 16:
        return wrapVisualCard(l, 'لفظِ اللّٰہ کا قاعدہ (پُر بمقابلہ باریک)', 'Lafz-e-Allah ka Qaaida (Pur vs Bareek)', 'Visual Guide: Sacred Name Allah (Heavy vs Light)', 'auto_awesome', renderLaamRaaSvg(l, 'allah'));
      case 17:
        return wrapVisualCard(l, 'وقف کرنے کے ۳ بنیادی اصول', 'Waqf Karne ke 3 Buniyadi Usool', 'Visual Guide: 3 Rules of Stopping (Waqf)', 'pause_circle', renderTakhti17WaqfSvg(l));
      case 19:
        return wrapVisualCard(l, 'مد کا پیمانہ: ۲، ۴، ۵ اور ۶ حرکات', 'Madd ka Paimana: 2, 4, 5 aur 6 Harakat', 'Interactive Madd Duration Beat Ruler (2-6 Beats)', 'equalizer', renderMaddMeterSvg(l, 'muttasil'));
      case 20:
        return wrapVisualCard(l, 'مدِ لازم (۶ حرکات): مد کے بعد تشدید', 'Madd-e-Lazim (6 Harakat): Madd ke Baad Tashdeed', 'Interactive Madd Ruler: 6-Beat Madd Lazim Focus', 'equalizer', renderMaddMeterSvg(l, 'lazim'));
      case 21:
        return wrapVisualCard(l, 'حروفِ مقطعات میں ۶ حرکات کا مدِ لازم', 'Huroof-e-Muqatta\'at mein 6 Harakat ka Madd', 'Interactive Madd Ruler: Huroof Muqatta\'at (6 Beats)', 'equalizer', renderMaddMeterSvg(l, 'lazim'));
      case 22:
        return wrapVisualCard(l, 'میم ساکن کے ۳ قواعد کا بصری نقشہ', 'Meem Sakinah ke 3 Qawaid ka Basari Naqsha', 'Visual Flowchart: 3 Rules of Meem Sakinah', 'account_tree', renderMeemMapSvg(l));
      case 23:
        return wrapVisualCard(l, 'اِقلاب: نون ساکن کا میم میں بدلنا', 'Iqlab: Noon Sakinah ka Meem mein Badalna', 'Visual Flowchart: Iqlab Conversion (نْ -> مۢ + ب)', 'account_tree', renderNoonMapSvg(l, 'iqlab'));
      case 24:
        return wrapVisualCard(l, 'ادغامِ یرملون: مع الغنہ بمقابلہ بلا غنہ', 'Idgham-e-Yarmaloon: With vs Without Ghunnah', 'Visual Flowchart: Idgham Yarmaloon Split', 'account_tree', renderNoonMapSvg(l, 'idgham'));
      case 26:
        return wrapVisualCard(l, 'علاماتِ وقف کے اشارے', 'Alamaat-e-Waqf ke Ishaare', 'Visual Stop-Light Key: Quranic Waqf Signs', 'traffic', renderWaqfLegendStripSvg(l));
      default:
        return '';
    }
  }

  /* ------------------------------------------------------------------------
     11. PROPORTIONAL ANIMATED SVG PROGRESS RING
     ------------------------------------------------------------------------ */
  function renderProgressRingSvg(pct, opts) {
    ensureReady();
    var o = opts && typeof opts === 'object' ? opts : {};
    var p = Math.max(0, Math.min(100, Number(pct) || 0));
    var size = Math.max(36, parseInt(o.size, 10) || 68);
    var stroke = Math.max(3, parseFloat(o.stroke) || 6);
    var r = (size - stroke) / 2;
    var circ = 2 * Math.PI * r;
    var offset = circ * (1 - p / 100);
    var clr = o.color || 'var(--accent, #0b5545)';
    var lbl = o.label !== undefined && o.label !== null ? String(o.label) : (Math.round(p) + '%');
    var sub = o.sublabel ? String(o.sublabel) : '';
    var c = size / 2;
    var fsMain = Math.max(11, Math.round(size * (sub ? 0.21 : 0.25)));
    var fsSub = Math.max(8.5, Math.round(size * 0.13));

    return (
      '<svg class="qv-ring-svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + esc(lbl + (sub ? ' ' + sub : '')) + '">' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r.toFixed(2) + '" fill="none" stroke="var(--border, rgba(138,93,11,0.22))" stroke-width="' + stroke + '"/>' +
      '<circle class="qv-ring-fg" cx="' + c + '" cy="' + c + '" r="' + r.toFixed(2) + '" fill="none" stroke="' + clr + '" stroke-width="' + stroke + '" stroke-linecap="round"' +
      ' stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '"' +
      ' transform="rotate(-90 ' + c + ' ' + c + ')"/>' +
      '<text x="' + c + '" y="' + (sub ? (c - 1) : (c + fsMain * 0.35)).toFixed(1) + '" text-anchor="middle" font-family="var(--font-latin, system-ui, sans-serif)" font-weight="700" font-size="' + fsMain + '" fill="var(--text, #1c1914)">' + esc(lbl) + '</text>' +
      (sub
        ? '<text x="' + c + '" y="' + (c + fsSub + 3).toFixed(1) + '" text-anchor="middle" font-family="var(--font-latin, system-ui, sans-serif)" font-weight="500" font-size="' + fsSub + '" fill="var(--muted, #574e40)">' + esc(sub) + '</text>'
        : '') +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     12. 5-BAR GPU-COMPOSITED MINI SVG AUDIO EQUALIZER
     ------------------------------------------------------------------------ */
  function renderAudioEqSvg(playing) {
    ensureReady();
    var isOn = !!playing;
    return (
      '<svg class="qv-eq-svg' + (isOn ? ' is-playing' : '') + '" width="22" height="18" viewBox="0 0 22 18" aria-hidden="true">' +
      '<rect class="qv-eq-bar qv-eq-b1" x="1" y="4" width="2.8" height="13" rx="1.4" fill="currentColor" style="transform:scaleY(' + (isOn ? '0.65' : '0.35') + ')"/>' +
      '<rect class="qv-eq-bar qv-eq-b2" x="5.3" y="2" width="2.8" height="15" rx="1.4" fill="currentColor" style="transform:scaleY(' + (isOn ? '0.90' : '0.58') + ')"/>' +
      '<rect class="qv-eq-bar qv-eq-b3" x="9.6" y="1" width="2.8" height="16" rx="1.4" fill="currentColor" style="transform:scaleY(' + (isOn ? '0.50' : '0.82') + ')"/>' +
      '<rect class="qv-eq-bar qv-eq-b4" x="13.9" y="2" width="2.8" height="15" rx="1.4" fill="currentColor" style="transform:scaleY(' + (isOn ? '0.85' : '0.52') + ')"/>' +
      '<rect class="qv-eq-bar qv-eq-b5" x="18.2" y="4" width="2.8" height="13" rx="1.4" fill="currentColor" style="transform:scaleY(' + (isOn ? '0.45' : '0.30') + ')"/>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     13. 5 HERITAGE ISLAMIC OCTAGONAL MILESTONE MEDALLIONS
     ------------------------------------------------------------------------ */
  function renderMilestoneBadges(appState, lang) {
    ensureReady();
    var l = normLang(lang);
    var s = appState && typeof appState === 'object' ? appState : {};
    var doneArr = Array.isArray(s.completedTakhtis) ? s.completedTakhtis : [];
    var doneSet = {};
    for (var i = 0; i < doneArr.length; i++) doneSet[Number(doneArr[i])] = true;

    function countRange(a, b) {
      var c = 0;
      for (var k = a; k <= b; k++) if (doneSet[k]) c++;
      return c;
    }

    var s1 = countRange(1, 6) === 6;
    var s2 = countRange(7, 14) === 8;
    var s3 = countRange(15, 24) === 10;
    var s4 = countRange(25, 29) === 5;

    var streak = parseInt(s.streak, 10) || 0;
    var quizBest = s.quizBest && typeof s.quizBest === 'object' ? s.quizBest : {};
    var hasPerfectQuiz = false;
    var qbKeys = Object.keys(quizBest);
    for (var q = 0; q < qbKeys.length; q++) {
      var val = quizBest[qbKeys[q]];
      var scoreNum = (val && typeof val === 'object') ? (Number(val.pct || val.best || val.score) || 0) : (Number(val) || 0);
      if (scoreNum >= 100) {
        hasPerfectQuiz = true;
        break;
      }
    }
    var mistakes = Array.isArray(s.mistakes) ? s.mistakes : [];
    var vaultCleared = (doneArr.length >= 3 || qbKeys.length >= 1) && mistakes.length === 0;

    var id = uid('med');
    var defsHtml = (
      '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + '_gold" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#f6d78e"/><stop offset="52%" stop-color="#c9922c"/><stop offset="100%" stop-color="#8a5d0b"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + id + '_em" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#34d399"/><stop offset="55%" stop-color="#0b6e56"/><stop offset="100%" stop-color="#064e3b"/>' +
      '</linearGradient>' +
      '</defs></svg>'
    );

    var badges = [
      {
        unlocked: streak >= 3,
        grad: 'gold',
        ur: 'مسلسل مشق',
        ro: 'Streak Flame',
        en: 'Streak Flame',
        metaUr: numTxt(l, streak) + ' / ' + numTxt(l, 3) + ' دن',
        metaRo: streak + '/3 din',
        metaEn: streak + '/3 days',
        icon: '<path d="M32 18 C36 24, 41 28, 40 35 C39.5 40.5, 36 44, 32 44 C27.5 44, 24 40.5, 24 35 C24 30, 27 27, 28 24 C29 27, 31 28, 32 18 Z" fill="CURRENT"/>'
      },
      {
        unlocked: s1 || s2,
        grad: 'em',
        ur: 'بنیادی تاج (مرحلہ ۱-۲)',
        ro: 'Stage 1-2 Crown',
        en: 'Stage 1-2 Crown',
        metaUr: numTxt(l, countRange(1, 14)) + ' / ' + numTxt(l, 14),
        metaRo: countRange(1, 14) + '/14',
        metaEn: countRange(1, 14) + '/14',
        icon: '<path d="M21 39 L23 26 L29 31 L32 23 L35 31 L41 26 L43 39 Z M21 41 H43 V44 H21 Z" fill="CURRENT"/>'
      },
      {
        unlocked: s3 || s4,
        grad: 'gold',
        ur: 'تجوید تاج (مرحلہ ۳-۴)',
        ro: 'Stage 3-4 Crown',
        en: 'Stage 3-4 Crown',
        metaUr: numTxt(l, countRange(15, 29)) + ' / ' + numTxt(l, 15),
        metaRo: countRange(15, 29) + '/15',
        metaEn: countRange(15, 29) + '/15',
        icon: '<path d="M20 39 L22 25 L28 31 L32 21 L36 31 L42 25 L44 39 Z" fill="CURRENT"/><circle cx="32" cy="19" r="2.2" fill="CURRENT"/>'
      },
      {
        unlocked: hasPerfectQuiz,
        grad: 'gold',
        ur: 'مکمل امتحان ستارہ',
        ro: 'Perfect Quiz Star',
        en: 'Perfect Quiz Star',
        metaUr: hasPerfectQuiz ? '۱۰۰٪ حاصل' : '۱۰۰٪ ہدف',
        metaRo: hasPerfectQuiz ? '100% Achieved' : 'Score 100%',
        metaEn: hasPerfectQuiz ? '100% Achieved' : 'Score 100%',
        icon: '<polygon points="32,19 35.5,27.5 44.5,28 37.5,33.8 39.8,42.5 32,37.8 24.2,42.5 26.5,33.8 19.5,28 28.5,27.5" fill="CURRENT"/>'
      },
      {
        unlocked: vaultCleared,
        grad: 'em',
        ur: 'غلطیوں پر فتح',
        ro: 'Vault Conqueror',
        en: 'Vault Conqueror',
        metaUr: vaultCleared ? 'خزانہ صاف' : numTxt(l, mistakes.length) + ' باقی',
        metaRo: vaultCleared ? 'Zero Mistakes' : mistakes.length + ' left',
        metaEn: vaultCleared ? 'Zero Mistakes' : mistakes.length + ' left',
        icon: '<path d="M32 19 L43 24 V33 C43 39.5 38 44 32 46 C26 44 21 39.5 21 33 V24 Z" fill="none" stroke="CURRENT" stroke-width="2.4"/><path d="M27.5 33 L30.8 36.4 L37.2 29.4" fill="none" stroke="CURRENT" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
      }
    ];

    var html = defsHtml + '<div class="qv-badges-strip">';
    for (var j = 0; j < badges.length; j++) {
      var b = badges[j];
      var fillRef = b.unlocked ? ('url(#' + id + '_' + b.grad + ')') : 'none';
      var strokeRef = b.unlocked ? ('url(#' + id + '_' + b.grad + ')') : 'var(--border, rgba(138,93,11,0.34))';
      var iconClr = b.unlocked ? '#ffffff' : 'var(--muted, #574e40)';
      html += (
        '<div class="qv-badge-tile ' + (b.unlocked ? 'is-unlocked' : 'is-locked') + '">' +
        '<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">' +
        /* Rub el Hizb Dual Rotated Squares (Islamic 8-Pointed Star Octagon) */
        '<rect x="13" y="13" width="38" height="38" rx="4" fill="' + fillRef + '" fill-opacity="' + (b.unlocked ? '0.92' : '0') + '" stroke="' + strokeRef + '" stroke-width="1.8" stroke-dasharray="' + (b.unlocked ? 'none' : '3 2.5') + '"/>' +
        '<rect x="13" y="13" width="38" height="38" rx="4" transform="rotate(45 32 32)" fill="' + fillRef + '" fill-opacity="' + (b.unlocked ? '0.92' : '0') + '" stroke="' + strokeRef + '" stroke-width="1.8" stroke-dasharray="' + (b.unlocked ? 'none' : '3 2.5') + '"/>' +
        '<circle cx="32" cy="32" r="18" fill="' + (b.unlocked ? 'rgba(0,0,0,0.16)' : 'var(--surface-2, #f4ecdb)') + '" stroke="' + (b.unlocked ? 'rgba(255,255,255,0.45)' : 'var(--border, rgba(138,93,11,0.2))') + '" stroke-width="1.2"/>' +
        b.icon.replace(/CURRENT/g, iconClr) +
        '</svg>' +
        '<div>' + txtSpan(l, b.ur, b.ro, b.en) + '</div>' +
        '<div class="qv-badge-meta">' + txtSpan(l, b.metaUr, b.metaRo, b.metaEn) + '</div>' +
        '</div>'
      );
    }
    html += '</div>';
    return html;
  }

  /* ------------------------------------------------------------------------
     14. DOT & CONNECTOR ANATOMY SVG (140x72)
     ------------------------------------------------------------------------ */
  function renderDotAnatomySvg(letter, lang) {
    ensureReady();
    var l = normLang(lang);
    var info = null;
    if (letter && typeof letter === 'object') {
      info = letter;
    } else if (typeof letter === 'string') {
      var list = (root.QAIDA_CURRICULUM && root.QAIDA_CURRICULUM.letters) || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].ar === letter) {
          info = list[i];
          break;
        }
      }
      if (!info) info = { ar: letter, dots: 0, dotPos: 'none' };
    } else {
      info = { ar: 'ب', dots: 1, dotPos: 'below' };
    }

    var ar = info.ar || 'ب';
    var dots = Math.max(0, Math.min(3, parseInt(info.dots, 10) || 0));
    var dotPos = info.dotPos || 'none';
    var isNonConn = !!NON_CONNECTORS[ar];

    var dotHaloHtml = '';
    if (dots > 0) {
      var dy = dotPos === 'below' ? 56 : 14;
      var xs = dots === 1 ? [70] : (dots === 2 ? [64, 76] : [63, 70, 77]);
      var ys = dots === 3 ? (dotPos === 'below' ? [55, 61, 55] : [16, 10, 16]) : [dy, dy];
      for (var d = 0; d < dots; d++) {
        dotHaloHtml += '<circle cx="' + xs[d] + '" cy="' + (ys[d] || dy) + '" r="4.5" fill="var(--gold, #8a5d0b)" fill-opacity="0.24"/>';
        dotHaloHtml += '<circle cx="' + xs[d] + '" cy="' + (ys[d] || dy) + '" r="2.2" fill="var(--gold, #8a5d0b)"/>';
      }
    }

    /* Right connector arm (all Arabic letters connect on the right except standalone Hamza) */
    var rightConn = ar !== 'ء';
    var leftConn = !isNonConn;
    var rightColor = rightConn ? 'var(--ok, #157a3a)' : 'var(--err, #be123c)';
    var leftColor = leftConn ? 'var(--ok, #157a3a)' : 'var(--err, #be123c)';

    var connLabel = isNonConn
      ? tr(l, 'بائیں سے نہیں ملتا', 'Non-Connector', 'Right-Only Join')
      : tr(l, 'دونوں طرف ملتا ہے', 'Dual-Connector', 'Dual-Connector');

    return (
      '<svg class="qv-svg" style="max-width:168px;" width="140" height="72" viewBox="0 0 140 72" role="img" aria-label="' + esc(ar + ' - ' + connLabel) + '">' +
      '<rect x="1.5" y="1.5" width="137" height="69" rx="12" fill="var(--surface-2, #f4ecdb)" stroke="var(--border, rgba(138,93,11,0.24))" stroke-width="1.2"/>' +
      /* Right connector arm (RTL incoming) */
      (rightConn
        ? '<path d="M126 36 L102 36 M108 31 L102 36 L108 41" fill="none" stroke="' + rightColor + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
        : '<path d="M110 31 L120 41 M120 31 L110 41" stroke="' + rightColor + '" stroke-width="2" stroke-linecap="round"/>') +
      /* Left connector arm (RTL outgoing) */
      (leftConn
        ? '<path d="M38 36 L14 36 M20 31 L14 36 L20 41" fill="none" stroke="' + leftColor + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
        : '<g><circle cx="24" cy="36" r="8" fill="var(--err, #be123c)" fill-opacity="0.14" stroke="var(--err, #be123c)" stroke-width="1.4"/><path d="M20.5 32.5 L27.5 39.5 M27.5 32.5 L20.5 39.5" stroke="var(--err, #be123c)" stroke-width="1.6" stroke-linecap="round"/></g>') +
      /* Center Letter & Glowing Dot Anatomy */
      '<circle cx="70" cy="36" r="24" fill="var(--card, #fffdf8)" stroke="var(--border, rgba(138,93,11,0.2))" stroke-width="1"/>' +
      '<text x="70" y="45" text-anchor="middle" ' + svgArAttr(29) + ' fill="var(--arabic, #0d1612)">' + esc(ar) + '</text>' +
      dotHaloHtml +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     15. SYMMETRIC 24-BAR CENTERED VOICE WAVEFORM CAPSULE (320x56)
     ------------------------------------------------------------------------ */
  function renderVoiceWaveformSvg(barsCount) {
    ensureReady();
    var count = Math.max(8, Math.min(48, parseInt(barsCount, 10) || 24));
    var w = 320;
    var h = 56;
    var padX = 18;
    var usableW = w - padX * 2;
    var step = usableW / count;
    var barW = Math.max(3, Math.min(7, step * 0.54));
    var mid = (count - 1) / 2;
    var bars = '';

    for (var i = 0; i < count; i++) {
      var dist = Math.abs(i - mid) / (mid || 1);
      var env = 0.28 + 0.72 * Math.cos(dist * Math.PI * 0.48);
      var maxH = Math.round(38 * env);
      var x = padX + i * step + (step - barW) / 2;
      var y = (h - maxH) / 2;
      bars += (
        '<rect class="qv-wf-bar" data-bar-idx="' + i + '"' +
        ' x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '"' +
        ' width="' + barW.toFixed(1) + '" height="' + maxH + '" rx="' + (barW / 2).toFixed(1) + '"' +
        ' fill="var(--accent, #0b5545)" opacity="' + (0.45 + 0.55 * env).toFixed(2) + '"' +
        ' style="transform:scaleY(0.28)"/>'
      );
    }

    return (
      '<svg class="qv-wf-svg" viewBox="0 0 320 56" role="img" aria-label="Voice waveform">' +
      '<rect x="1" y="1" width="318" height="54" rx="27" fill="var(--surface-2, #f4ecdb)" stroke="var(--border, rgba(138,93,11,0.24))" stroke-width="1.2"/>' +
      '<line x1="16" y1="28" x2="304" y2="28" stroke="var(--border, rgba(138,93,11,0.2))" stroke-width="1"/>' +
      bars +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     PUBLIC EXPORT
     ------------------------------------------------------------------------ */
  root.QAIDA_VISUALS = {
    renderNoonMapSvg: renderNoonMapSvg,
    renderMeemMapSvg: renderMeemMapSvg,
    renderMaddMeterSvg: renderMaddMeterSvg,
    renderQalqalahWaveSvg: renderQalqalahWaveSvg,
    renderGhunnahSvg: renderGhunnahSvg,
    renderIstilaComparisonSvg: renderIstilaComparisonSvg,
    renderLaamRaaSvg: renderLaamRaaSvg,
    renderHarakatStripSvg: renderHarakatStripSvg,
    renderWaqfSignalIcon: renderWaqfSignalIcon,
    renderTakhtiVisual: renderTakhtiVisual,
    renderProgressRingSvg: renderProgressRingSvg,
    renderAudioEqSvg: renderAudioEqSvg,
    renderMilestoneBadges: renderMilestoneBadges,
    renderDotAnatomySvg: renderDotAnatomySvg,
    renderVoiceWaveformSvg: renderVoiceWaveformSvg
  };
})(typeof window !== 'undefined' ? window : globalThis);
