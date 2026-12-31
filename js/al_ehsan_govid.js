/*!
 * Al-Ehsan Clear Government ID Capture, Optical Clarity Forensics & QR/AI Address Auto-Fill
 * Zero-build Vanilla JS IIFE, Bilingual EN/UR, 3-Theme Ready, Zero External CDNs
 * Note: Gov ID modal supports rear camera OR clear scan file.
 * Profile Selfie in al_ehsan_selfie.js remains 100% live front-camera ONLY.
 * Exposes window.AEGovId
 */
(function (global) {
  'use strict';

  var MAX_WIDTH = 1280;
  var MIN_WIDTH = 640;
  var MIN_HEIGHT = 400;
  var TARGET_SOFT_BYTES = 380 * 1024;
  var MAX_UPLOAD_BYTES = 450 * 1024;
  var MAX_RAW_FILE_BYTES = 16 * 1024 * 1024;
  var ALLOWED_IMAGE_TYPES = {
    'image/jpeg': true,
    'image/png': true,
    'image/webp': true
  };

  var ID_TYPES = [
    { id: 'aadhaar',         en: 'Aadhaar Card',                       ur: 'آدھار کارڈ',                         recommendBack: true },
    { id: 'passport',        en: 'Passport',                           ur: 'پاسپورٹ',                            recommendBack: true },
    { id: 'driving_license', en: 'Driving License',                    ur: 'ڈرائیونگ لائسنس',                   recommendBack: true },
    { id: 'voter_id',        en: 'Voter ID',                           ur: 'ووٹر آئی ڈی',                       recommendBack: true },
    { id: 'national_id',     en: 'National ID / Emirates ID / CNIC',   ur: 'قومی شناختی کارڈ / ایمریٹس آئی ڈی / CNIC', recommendBack: true },
    { id: 'other',           en: 'Other Government ID',                ur: 'دیگر حکومتی شناختی کارڈ',           recommendBack: false }
  ];

  var INDIAN_STATES = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
    'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
    'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Orissa',
    'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
    'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
    'Andaman and Nicobar Islands', 'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'New Delhi',
    'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry', 'Pondicherry'
  ];

  var COUNTRY_HINTS = [
    { code: 'IN', name: 'India',                re: /\b(india|bharat|uidai|aadhaar|aadhar)\b/i },
    { code: 'PK', name: 'Pakistan',             re: /\b(pakistan|nadra|cnic|sindh|balochistan|khyber\s+pakhtunkhwa|islamabad)\b/i },
    { code: 'AE', name: 'United Arab Emirates', re: /\b(united\s+arab\s+emirates|u\.?a\.?e\.?|emirates\s+id|dubai|abu\s+dhabi|sharjah|ajman|fujairah|ras\s+al\s+khaimah)\b/i },
    { code: 'SA', name: 'Saudi Arabia',         re: /\b(saudi\s+arabia|ksa|riyadh|jeddah|makkah|madinah|dammam|iqama)\b/i },
    { code: 'GB', name: 'United Kingdom',       re: /\b(united\s+kingdom|england|scotland|wales|northern\s+ireland|london|manchester|birmingham)\b/i },
    { code: 'US', name: 'United States',        re: /\b(united\s+states|u\.?s\.?a\.?)\b/i },
    { code: 'CA', name: 'Canada',               re: /\b(canada|ontario|quebec|british\s+columbia|alberta)\b/i },
    { code: 'AU', name: 'Australia',            re: /\b(australia|new\s+south\s+wales|victoria|queensland|western\s+australia|south\s+australia|tasmania|melbourne|sydney|brisbane|perth|adelaide)\b/i },
    { code: 'ZA', name: 'South Africa',         re: /\b(south\s+africa|gauteng|johannesburg|cape\s+town|durban)\b/i },
    { code: 'BD', name: 'Bangladesh',           re: /\b(bangladesh|dhaka|chittagong|sylhet)\b/i }
  ];

  var AU_STATES = [
    'New South Wales', 'Victoria', 'Queensland', 'Western Australia',
    'South Australia', 'Tasmania', 'Australian Capital Territory', 'Northern Territory',
    'NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'
  ];

  var PK_PROVINCES = [
    'Sindh', 'Punjab', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad',
    'Azad Kashmir', 'Gilgit-Baltistan'
  ];

  var AE_EMIRATES = [
    'Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Fujairah', 'Ras Al Khaimah', 'Umm Al Quwain'
  ];

  var modalState = null;

  function t(en, ur) {
    if (global.AE && typeof global.AE.t === 'function') {
      return global.AE.t(en, ur);
    }
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    return lang === 'ur' ? (ur || en) : en;
  }

  function esc(str) {
    if (global.AE && typeof global.AE.esc === 'function') {
      return global.AE.esc(str);
    }
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isUr() {
    if (global.AE && typeof global.AE.isUr === 'function') {
      return global.AE.isUr();
    }
    return Boolean(document.documentElement && document.documentElement.lang === 'ur');
  }

  function urCls() {
    return isUr() ? ' ae-ur' : '';
  }

  function getIdTypeLabel(typeId) {
    var key = String(typeId || '').trim().toLowerCase();
    for (var i = 0; i < ID_TYPES.length; i++) {
      if (ID_TYPES[i].id === key) {
        return t(ID_TYPES[i].en, ID_TYPES[i].ur);
      }
    }
    if (key === 'emirates_id' || key === 'cnic') {
      return t('National ID / Emirates ID / CNIC', 'قومی شناختی کارڈ / ایمریٹس آئی ڈی / CNIC');
    }
    return t('Government ID', 'حکومتی شناختی کارڈ');
  }

  function dataUrlByteSize(dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string') return 0;
    var comma = dataUrl.indexOf(',');
    if (comma === -1) return 0;
    var b64Len = dataUrl.length - comma - 1;
    var padding = 0;
    if (dataUrl.charAt(dataUrl.length - 1) === '=') padding++;
    if (dataUrl.charAt(dataUrl.length - 2) === '=') padding++;
    return Math.max(0, Math.floor((b64Len * 3) / 4) - padding);
  }

  function getSourceDims(source) {
    if (!source) return { w: 0, h: 0 };
    var w = source.videoWidth || source.naturalWidth || source.width || 0;
    var h = source.videoHeight || source.naturalHeight || source.height || 0;
    return { w: Number(w) || 0, h: Number(h) || 0 };
  }

  function ensureCanvasFromSource(source) {
    if (!source) return null;
    if (typeof source.getContext === 'function' && typeof source.width === 'number' && typeof source.height === 'number') {
      return source;
    }
    var dims = getSourceDims(source);
    if (dims.w <= 0 || dims.h <= 0) return null;
    var c = document.createElement('canvas');
    c.width = dims.w;
    c.height = dims.h;
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(source, 0, 0, dims.w, dims.h);
    return c;
  }

  // ---------------------------------------------------------------------------
  // 1. OPTICAL CLARITY FORENSICS
  // ---------------------------------------------------------------------------

  function analyzeDocumentCanvas(canvas) {
    var c = ensureCanvasFromSource(canvas);
    var zeroMetrics = {
      width: 0,
      height: 0,
      lumaMean: 0,
      lumaStd: 0,
      glareRatio: 0,
      sharpness: 0,
      edgeDensity: 0
    };

    if (!c || !c.width || !c.height) {
      return {
        ok: false,
        code: 'resolution_too_low',
        messageEn: 'Photo resolution too low. Hold closer or use a clearer image.',
        messageUr: 'تصویر کا معیار کم ہے۔ کارڈ کو قریب رکھیں یا واضح تصویر لیں۔',
        metrics: zeroMetrics
      };
    }

    var width = Number(c.width) || 0;
    var height = Number(c.height) || 0;
    var ctx = c.getContext('2d', { willReadFrequently: true }) || c.getContext('2d');
    if (!ctx) {
      return {
        ok: false,
        code: 'resolution_too_low',
        messageEn: 'Photo resolution too low. Hold closer or use a clearer image.',
        messageUr: 'تصویر کا معیار کم ہے۔ کارڈ کو قریب رکھیں یا واضح تصویر لیں۔',
        metrics: {
          width: width,
          height: height,
          lumaMean: 0,
          lumaStd: 0,
          glareRatio: 0,
          sharpness: 0,
          edgeDensity: 0
        }
      };
    }

    var imgData;
    try {
      imgData = ctx.getImageData(0, 0, width, height);
    } catch (_) {
      return {
        ok: false,
        code: 'blank_or_low_detail',
        messageEn: 'No readable document text detected. Capture a clear Government ID.',
        messageUr: 'شناختی کارڈ کا متن نظر نہیں آیا۔ واضح حکومتی شناختی کارڈ دکھائیں۔',
        metrics: {
          width: width,
          height: height,
          lumaMean: 0,
          lumaStd: 0,
          glareRatio: 0,
          sharpness: 0,
          edgeDensity: 0
        }
      };
    }

    var rgba = imgData.data;
    var totalPixels = width * height;
    var lumaSum = 0;
    var lumaSumSq = 0;
    var glareCount = 0;

    for (var i = 0, p = 0; i < totalPixels; i++, p += 4) {
      var lum = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
      lumaSum += lum;
      lumaSumSq += lum * lum;
      if (lum > 248) {
        glareCount++;
      }
    }

    var lumaMean = totalPixels > 0 ? (lumaSum / totalPixels) : 0;
    var lumaVar = totalPixels > 0 ? Math.max(0, (lumaSumSq / totalPixels) - (lumaMean * lumaMean)) : 0;
    var lumaStd = Math.sqrt(lumaVar);
    var glareRatio = totalPixels > 0 ? (glareCount / totalPixels) : 0;

    // Central 320x200 ROI for Laplacian variance sharpness and high-gradient edge density
    var roiW = Math.min(320, width);
    var roiH = Math.min(200, height);
    var roiX = Math.floor((width - roiW) / 2);
    var roiY = Math.floor((height - roiH) / 2);
    var gray = new Float32Array(roiW * roiH);

    for (var y = 0; y < roiH; y++) {
      var srcRow = (roiY + y) * width * 4;
      var dstRow = y * roiW;
      for (var x = 0; x < roiW; x++) {
        var idx = srcRow + (roiX + x) * 4;
        gray[dstRow + x] = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
      }
    }

    var lapSum = 0;
    var lapSumSq = 0;
    var lapCount = 0;
    var edgeCount = 0;
    var gradSqThreshold = 28 * 28; // 784

    for (var ry = 1; ry < roiH - 1; ry++) {
      var rowOff = ry * roiW;
      for (var rx = 1; rx < roiW - 1; rx++) {
        var cIdx = rowOff + rx;
        var center = gray[cIdx];
        var lap = 4 * center - gray[cIdx - 1] - gray[cIdx + 1] - gray[cIdx - roiW] - gray[cIdx + roiW];
        lapSum += lap;
        lapSumSq += lap * lap;
        lapCount++;

        var dx = center - gray[cIdx - 1];
        var dy = center - gray[cIdx - roiW];
        if ((dx * dx + dy * dy) > gradSqThreshold) {
          edgeCount++;
        }
      }
    }

    var lapMean = lapCount > 0 ? (lapSum / lapCount) : 0;
    var sharpness = lapCount > 0 ? Math.max(0, (lapSumSq / lapCount) - (lapMean * lapMean)) : 0;
    var edgeDensity = lapCount > 0 ? (edgeCount / lapCount) : 0;

    var metrics = {
      width: width,
      height: height,
      lumaMean: Number(lumaMean.toFixed(1)),
      lumaStd: Number(lumaStd.toFixed(1)),
      glareRatio: Number(glareRatio.toFixed(4)),
      sharpness: Number(sharpness.toFixed(1)),
      edgeDensity: Number(edgeDensity.toFixed(4))
    };

    if (width < MIN_WIDTH || height < MIN_HEIGHT) {
      return {
        ok: false,
        code: 'resolution_too_low',
        messageEn: 'Photo resolution too low. Hold closer or use a clearer image.',
        messageUr: 'تصویر کا معیار کم ہے۔ کارڈ کو قریب رکھیں یا واضح تصویر لیں۔',
        metrics: metrics
      };
    }

    if (lumaMean < 42) {
      return {
        ok: false,
        code: 'too_dark',
        messageEn: 'Government ID photo is too dark. Move to brighter light.',
        messageUr: 'شناختی کارڈ کی تصویر بہت تاریک ہے۔ بہتر روشنی میں تصویر لیں۔',
        metrics: metrics
      };
    }

    if (lumaMean > 238 || glareRatio > 0.24) {
      return {
        ok: false,
        code: 'glare_detected',
        messageEn: 'Flash glare detected on ID card. Tilt slightly to remove glare.',
        messageUr: 'شناختی کارڈ پر چمک ہے۔ روشنی سے ہٹ کر واضح تصویر لیں۔',
        metrics: metrics
      };
    }

    if (lumaStd < 18) {
      return {
        ok: false,
        code: 'blank_or_low_detail',
        messageEn: 'No readable document text detected. Capture a clear Government ID.',
        messageUr: 'شناختی کارڈ کا متن نظر نہیں آیا۔ واضح حکومتی شناختی کارڈ دکھائیں۔',
        metrics: metrics
      };
    }

    if (sharpness < 36) {
      return {
        ok: false,
        code: 'too_blurry',
        messageEn: 'Government ID photo is blurry. Hold steady until text is sharp.',
        messageUr: 'شناختی کارڈ کی تصویر دھندلی ہے۔ ہاتھ مستحکم رکھیں تاکہ متن صاف ہو۔',
        metrics: metrics
      };
    }

    if (edgeDensity < 0.032) {
      return {
        ok: false,
        code: 'blank_or_low_detail',
        messageEn: 'No readable document text detected. Capture a clear Government ID.',
        messageUr: 'شناختی کارڈ کا متن نظر نہیں آیا۔ واضح حکومتی شناختی کارڈ دکھائیں۔',
        metrics: metrics
      };
    }

    return {
      ok: true,
      code: 'clear',
      messageEn: 'Government ID photo is clear and sharp.',
      messageUr: 'حکومتی شناختی کارڈ کی تصویر واضح اور صاف ہے۔',
      metrics: metrics
    };
  }

  // ---------------------------------------------------------------------------
  // 2. ON-DEVICE QR DETECTION, AADHAAR XML & ADDRESS TEXT PARSING
  // ---------------------------------------------------------------------------

  function tryDetectQr(canvas) {
    if (!canvas || typeof global.BarcodeDetector !== 'function') {
      return Promise.resolve(null);
    }
    try {
      var detector = new global.BarcodeDetector({ formats: ['qr_code'] });
      return Promise.resolve(detector.detect(canvas)).then(function (codes) {
        if (!Array.isArray(codes) || !codes.length) return null;
        for (var i = 0; i < codes.length; i++) {
          var raw = codes[i] && codes[i].rawValue ? String(codes[i].rawValue).trim() : '';
          if (raw) return raw;
        }
        return null;
      }).catch(function () {
        return null;
      });
    } catch (_) {
      return Promise.resolve(null);
    }
  }

  function decodeXmlEntities(str) {
    return String(str == null ? '' : str)
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function appendUniqueParts(parts, existingLowerSet) {
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var v = String(parts[i] || '').replace(/^[,;\-\s]+|[,;\-\s]+$/g, '').trim();
      if (!v) continue;
      var low = v.toLowerCase();
      if (existingLowerSet[low]) continue;
      existingLowerSet[low] = true;
      out.push(v);
    }
    return out;
  }

  function parseAadhaarXml(xml) {
    if (!xml || typeof xml !== 'string') return null;
    var trimmed = xml.trim();
    if (!/<PrintLetterBarcodeData\b/i.test(trimmed)) return null;

    var attrs = Object.create(null);
    var attrRe = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    var m;
    while ((m = attrRe.exec(trimmed)) !== null) {
      var k = String(m[1] || '').toLowerCase();
      var val = decodeXmlEntities(m[2] !== undefined ? m[2] : m[3]);
      if (k && val) {
        attrs[k] = val;
      }
    }

    if (!attrs.name && !attrs.house && !attrs.street && !attrs.loc && !attrs.vtc && !attrs.dist && !attrs.state && !attrs.pc) {
      return null;
    }

    var fullName = attrs.name || '';
    var city = attrs.vtc || attrs.dist || attrs.subdist || attrs.po || '';
    var state = attrs.state || '';
    var postalCode = attrs.pc ? attrs.pc.replace(/\s+/g, '') : '';
    var uidDigits = attrs.uid ? attrs.uid.replace(/\D/g, '') : '';
    var idLast4 = uidDigits.length >= 4 ? uidDigits.slice(-4) : '';

    var used = Object.create(null);
    if (city) used[city.toLowerCase()] = true;
    if (state) used[state.toLowerCase()] = true;

    var line1Parts = appendUniqueParts([attrs.house, attrs.street], used);
    if (!line1Parts.length || line1Parts.join(', ').length < 3) {
      line1Parts = line1Parts.concat(appendUniqueParts([attrs.co, attrs.lm, attrs.loc], used));
    }
    var addressLine1 = line1Parts.join(', ');

    var line2Candidates = [attrs.lm, attrs.loc, attrs.po, attrs.subdist];
    if (attrs.dist && city && attrs.dist.toLowerCase() !== city.toLowerCase()) {
      line2Candidates.push(attrs.dist);
    }
    var line2Parts = appendUniqueParts(line2Candidates, used);
    var addressLine2 = line2Parts.join(', ');

    return {
      idType: 'aadhaar',
      idLast4: idLast4,
      fullName: fullName,
      displayName: fullName,
      addressLine1: addressLine1,
      addressLine2: addressLine2,
      city: city,
      state: state,
      postalCode: postalCode,
      countryCode: 'IN',
      countryName: 'India',
      source: 'aadhaar_qr_xml'
    };
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function findFirstMatchFromList(haystack, list) {
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var re = new RegExp('(?:^|[\\s,;:\\-\\(])(' + escapeRegex(item) + ')(?:$|[\\s,;:\\-\\)])', 'i');
      if (re.test(haystack)) {
        return item;
      }
    }
    return '';
  }

  function parseAddressText(text) {
    if (!text || typeof text !== 'string') return null;
    var trimmed = text.trim();
    if (!trimmed) return null;

    if (/<PrintLetterBarcodeData\b/i.test(trimmed)) {
      return parseAadhaarXml(trimmed);
    }

    var normalized = trimmed
      .replace(/\r\n?/g, '\n')
      .replace(/\u2014/g, '-')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ');

    var idType = '';
    if (/\b(aadhaar|aadhar|uidai|unique\s+identification)\b/i.test(normalized)) {
      idType = 'aadhaar';
    } else if (/\b(passport)\b/i.test(normalized)) {
      idType = 'passport';
    } else if (/\b(driving\s+licen[cs]e|driver'?s?\s+licen[cs]e)\b/i.test(normalized)) {
      idType = 'driving_license';
    } else if (/\b(election\s+commission|voter|elector'?s?\s+photo)\b/i.test(normalized)) {
      idType = 'voter_id';
    } else if (/\b(emirates\s+id|cnic|nadra|national\s+identity|identity\s+card)\b/i.test(normalized)) {
      idType = 'national_id';
    }

    // Extract only masked/last 4 chars of ID number (never expose full ID number)
    var idLast4 = '';
    var aadhaarNumMatch = normalized.match(/\b(?:[xX*]{4}[\s\-]?[xX*]{4}[\s\-]?|\d{4}[\s\-]?\d{4}[\s\-]?)(\d{4})\b/);
    var cnicMatch = normalized.match(/\b\d{5}-\d{3}(\d{4})-\d\b/);
    var emiratesMatch = normalized.match(/\b784-\d{4}-\d{3}(\d{4})-\d\b/);
    if (aadhaarNumMatch) idLast4 = aadhaarNumMatch[1];
    else if (cnicMatch) idLast4 = cnicMatch[1];
    else if (emiratesMatch) idLast4 = emiratesMatch[1];

    // Country & State detection
    var countryCode = '';
    var countryName = '';
    var state = '';

    var indianState = findFirstMatchFromList(normalized, INDIAN_STATES);
    if (indianState) {
      state = indianState === 'Orissa' ? 'Odisha' : (indianState === 'Pondicherry' ? 'Puducherry' : indianState);
      countryCode = 'IN';
      countryName = 'India';
    }

    if (!countryCode) {
      for (var c = 0; c < COUNTRY_HINTS.length; c++) {
        if (COUNTRY_HINTS[c].re.test(normalized)) {
          countryCode = COUNTRY_HINTS[c].code;
          countryName = COUNTRY_HINTS[c].name;
          break;
        }
      }
    }

    if (!state && countryCode === 'AU') {
      state = findFirstMatchFromList(normalized, AU_STATES);
    } else if (!state && countryCode === 'PK') {
      state = findFirstMatchFromList(normalized, PK_PROVINCES);
    } else if (!state && countryCode === 'AE') {
      state = findFirstMatchFromList(normalized, AE_EMIRATES);
    }

    // Postal / PIN / ZIP extraction
    var postalCode = '';
    var pinIn = normalized.match(/(?:pin(?:\s*code)?[\s:\-]*|\b)([1-9]\d{5})\b/i);
    var ukPost = normalized.match(/\b([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})\b/i);
    var caPost = normalized.match(/\b([A-Z]\d[A-Z]\s*\d[A-Z]\d)\b/i);
    var usZip = normalized.match(/\b(\d{5})(?:-\d{4})?\b/);
    var auPost = normalized.match(/\b(\d{4})\b/);

    if (pinIn && (countryCode === 'IN' || !countryCode)) {
      postalCode = pinIn[1];
      if (!countryCode) {
        countryCode = 'IN';
        countryName = 'India';
      }
    } else if (ukPost && (countryCode === 'GB' || !countryCode)) {
      postalCode = ukPost[1].toUpperCase();
      if (!countryCode) {
        countryCode = 'GB';
        countryName = 'United Kingdom';
      }
    } else if (caPost && (countryCode === 'CA' || !countryCode)) {
      postalCode = caPost[1].toUpperCase();
      if (!countryCode) {
        countryCode = 'CA';
        countryName = 'Canada';
      }
    } else if (countryCode === 'AU' && auPost) {
      postalCode = auPost[1];
    } else if (usZip && countryCode !== 'IN') {
      postalCode = usZip[1];
    }

    // Name extraction
    var fullName = '';
    var nameLabelMatch = normalized.match(/(?:^|\n)\s*(?:full\s+name|name|holder(?:'s)?\s+name)\s*[:\-]\s*([^\n]{2,80})/i);
    if (nameLabelMatch) {
      fullName = nameLabelMatch[1].replace(/\s+/g, ' ').trim();
    }

    // Address block extraction
    var addrText = normalized;
    var addrLabelMatch = normalized.match(/(?:^|\n)\s*(?:permanent\s+address|residential\s+address|address|addr)\s*[:\-]?\s*([\s\S]+)/i);
    if (addrLabelMatch) {
      addrText = addrLabelMatch[1];
    }

    var rawLines = addrText.split('\n');
    var cleanLines = [];
    for (var l = 0; l < rawLines.length; l++) {
      var line = rawLines[l].replace(/\s+/g, ' ').trim();
      if (!line) continue;
      if (/^(government\s+of|unique\s+identification|republic\s+of|driving\s+licen[cs]e|election\s+commission|passport|dob|date\s+of\s+birth|gender|male|female|issued|valid\s+till|expiry|help@|www\.)/i.test(line)) {
        continue;
      }
      if (/^(full\s+name|name|holder)\s*[:\-]/i.test(line)) {
        continue;
      }
      if (/^(?:[xX*]{4}[\s\-]?[xX*]{4}[\s\-]?\d{4}|\d{4}[\s\-]?\d{4}[\s\-]?\d{4})$/.test(line)) {
        continue;
      }
      cleanLines.push(line);
    }

    // Split into tokens across lines and commas to locate city and street lines
    var segments = [];
    for (var s = 0; s < cleanLines.length; s++) {
      var pieces = cleanLines[s].split(/\s*,\s*/);
      for (var pIdx = 0; pIdx < pieces.length; pIdx++) {
        var seg = pieces[pIdx].trim();
        if (!seg) continue;
        // Strip trailing postal code / state / country from segment for cleaner street/city extraction
        var stripped = seg;
        if (postalCode) {
          stripped = stripped.replace(new RegExp('(?:pin(?:\\s*code)?[\\s:\\-]*)?' + escapeRegex(postalCode), 'ig'), '').trim();
        }
        if (state) {
          stripped = stripped.replace(new RegExp('\\b' + escapeRegex(state) + '\\b', 'ig'), '').trim();
        }
        if (countryName) {
          stripped = stripped.replace(new RegExp('\\b' + escapeRegex(countryName) + '\\b', 'ig'), '').trim();
        }
        stripped = stripped.replace(/^[\-\s,:;]+|[\-\s,:;]+$/g, '').trim();
        if (stripped) {
          segments.push(stripped);
        }
      }
    }

    var city = '';
    if (segments.length >= 2) {
      // Check if last segment matches a known city via MQCities or looks like a city token (letters/spaces only, no digits)
      var lastSeg = segments[segments.length - 1];
      if (/^[A-Za-z][A-Za-z\s.\-]{1,40}$/.test(lastSeg)) {
        city = lastSeg;
        segments.pop();
      }
    }

    var addressLine1 = '';
    var addressLine2 = '';
    if (segments.length === 1) {
      addressLine1 = segments[0];
    } else if (segments.length === 2) {
      addressLine1 = segments[0];
      addressLine2 = segments[1];
    } else if (segments.length >= 3) {
      addressLine1 = segments.slice(0, 2).join(', ');
      addressLine2 = segments.slice(2).join(', ');
    }

    if (!fullName && !addressLine1 && !city && !state && !postalCode) {
      return null;
    }

    return {
      idType: idType,
      idLast4: idLast4,
      fullName: fullName,
      displayName: fullName,
      addressLine1: addressLine1,
      addressLine2: addressLine2,
      city: city,
      state: state,
      postalCode: postalCode,
      countryCode: countryCode,
      countryName: countryName,
      source: 'text_parse'
    };
  }

  // ---------------------------------------------------------------------------
  // 3. CRISP DOCUMENT JPEG PREPARATION (<= 1280px wide, >= 640px wide, <= 450 KB)
  // ---------------------------------------------------------------------------

  function prepareIdJpeg(sourceCanvasOrImg) {
    var dims = getSourceDims(sourceCanvasOrImg);
    if (dims.w <= 0 || dims.h <= 0) {
      throw new Error('Invalid document image dimensions');
    }

    var targetW = dims.w;
    var targetH = dims.h;
    if (targetW > MAX_WIDTH) {
      var scale = MAX_WIDTH / targetW;
      targetW = MAX_WIDTH;
      targetH = Math.max(1, Math.round(targetH * scale));
    }

    function renderAt(w, h, quality) {
      var out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      var ctx = out.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(sourceCanvasOrImg, 0, 0, dims.w, dims.h, 0, 0, w, h);
      var url = out.toDataURL('image/jpeg', quality);
      return {
        canvas: out,
        dataUrl: url,
        width: w,
        height: h,
        byteSize: dataUrlByteSize(url),
        quality: quality
      };
    }

    var res = renderAt(targetW, targetH, 0.85);
    if (res.byteSize > TARGET_SOFT_BYTES) {
      res = renderAt(targetW, targetH, 0.78);
    }
    if (res.byteSize > TARGET_SOFT_BYTES) {
      res = renderAt(targetW, targetH, 0.72);
    }

    // If still above 450 KB, step width down while preserving aspect ratio and keeping width >= 640px
    var attempts = 0;
    while (res.byteSize > MAX_UPLOAD_BYTES && res.width > MIN_WIDTH && attempts < 3) {
      var nextW = Math.max(MIN_WIDTH, Math.round(res.width * 0.82));
      var nextH = Math.max(1, Math.round((dims.h * nextW) / dims.w));
      res = renderAt(nextW, nextH, 0.72);
      attempts++;
    }

    return {
      dataUrl: res.dataUrl,
      width: res.width,
      height: res.height,
      byteSize: res.byteSize,
      quality: res.quality
    };
  }

  // ---------------------------------------------------------------------------
  // 4. NORMALIZATION & SERVER RESPONSE HELPERS
  // ---------------------------------------------------------------------------

  function normalizeExtracted(raw, fallbackQrParsed) {
    var src = (raw && typeof raw === 'object') ? raw : {};
    var fb = (fallbackQrParsed && typeof fallbackQrParsed === 'object') ? fallbackQrParsed : {};

    function pick(keys) {
      for (var i = 0; i < keys.length; i++) {
        var v = src[keys[i]];
        if (typeof v === 'string' && v.trim()) return v.trim();
      }
      for (var j = 0; j < keys.length; j++) {
        var fv = fb[keys[j]];
        if (typeof fv === 'string' && fv.trim()) return fv.trim();
      }
      return '';
    }

    var fullName = pick(['fullName', 'full_name', 'displayName', 'display_name', 'name']);
    var countryCode = pick(['countryCode', 'country_code']).toUpperCase();
    var countryName = pick(['countryName', 'country_name', 'country']);
    if (!countryName && countryCode && global.MQCities && global.MQCities.CC && global.MQCities.CC[countryCode]) {
      countryName = global.MQCities.CC[countryCode][0] || '';
    }

    return {
      idType: pick(['idType', 'id_type']),
      idLast4: pick(['idLast4', 'id_last4', 'last4']),
      fullName: fullName,
      displayName: fullName,
      addressLine1: pick(['addressLine1', 'address_line1']),
      addressLine2: pick(['addressLine2', 'address_line2']),
      city: pick(['city']),
      state: pick(['state', 'province']),
      postalCode: pick(['postalCode', 'postal_code', 'pincode', 'zip']),
      countryCode: countryCode,
      countryName: countryName,
      source: pick(['source']) || (fb.source || '')
    };
  }

  function mapServerErrorMessage(res, fallbackEn, fallbackUr) {
    var code = String((res && res.data && (res.data.error || res.data.code)) || (res && res.error) || '').trim();
    if (code === 'not_a_government_id') {
      return t(
        'This photo does not appear to be a valid Government ID. Please capture a clear official ID card.',
        'یہ تصویر درست حکومتی شناختی کارڈ نہیں لگتی۔ براہِ کرم واضح سرکاری شناختی کارڈ کی تصویر لیں۔'
      );
    }
    if (code === 'gov_id_not_clear') {
      return t(
        'Government ID photo is not clear enough to read. Retake in bright light without blur or glare.',
        'حکومتی شناختی کارڈ کی تصویر واضح نہیں۔ براہِ کرم اچھی روشنی میں دھندلاہٹ اور چمک کے بغیر دوبارہ تصویر لیں۔'
      );
    }
    if (code === 'image_too_large') {
      return t(
        'ID image file is too large. Please recapture or choose a smaller clear image.',
        'تصویر کا سائز بہت بڑا ہے۔ براہِ کرم دوبارہ تصویر لیں یا چھوٹی واضح تصویر منتخب کریں۔'
      );
    }
    if (code === 'rate_limited') {
      return t(
        'Too many attempts. Please wait a minute and try again.',
        'بہت زیادہ کوششیں ہو چکی ہیں۔ براہِ کرم ایک منٹ بعد دوبارہ کوشش کریں۔'
      );
    }
    if (res && res.data && typeof res.data.message === 'string' && res.data.message.trim()) {
      return res.data.message.trim();
    }
    return t(fallbackEn, fallbackUr);
  }

  function describeCameraError(err) {
    var name = (err && err.name) || '';
    if (!global.isSecureContext && global.location && global.location.hostname !== 'localhost' && global.location.hostname !== '127.0.0.1') {
      return t(
        'Camera access requires HTTPS. Use "Choose Clear Scan / Photo" or open over HTTPS.',
        'کیمرے کے لیے محفوظ HTTPS کنکشن درکار ہے۔ "واضح اسکین / تصویر منتخب کریں" استعمال کریں۔'
      );
    }
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return t(
        'Camera permission denied. Allow camera access or use "Choose Clear Scan / Photo".',
        'کیمرے کی اجازت نہیں ملی۔ اجازت دیں یا "واضح اسکین / تصویر منتخب کریں" استعمال کریں۔'
      );
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return t(
        'No camera found on this device. Use "Choose Clear Scan / Photo" to upload a clear ID.',
        'اس ڈیوائس پر کیمرہ نہیں ملا۔ واضح شناختی کارڈ اپ لوڈ کرنے کے لیے فائل منتخب کریں۔'
      );
    }
    return t(
      'Could not start camera. Close other camera apps or use "Choose Clear Scan / Photo".',
      'کیمرہ شروع نہیں ہو سکا۔ دوسری کیمرہ ایپس بند کریں یا تصویر کی فائل منتخب کریں۔'
    );
  }

  function stopStream(stream) {
    if (!stream) return;
    try {
      var tracks = stream.getTracks();
      for (var i = 0; i < tracks.length; i++) {
        try { tracks[i].stop(); } catch (_) {}
      }
    } catch (_) {}
  }

  function loadImageFileToCanvas(file) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error(t('No image file selected.', 'کوئی تصویر منتخب نہیں کی گئی۔')));
        return;
      }
      var mime = String(file.type || '').toLowerCase();
      if (mime && !ALLOWED_IMAGE_TYPES[mime]) {
        reject(new Error(t(
          'Unsupported file format. Please choose a JPEG, PNG, or WebP image.',
          'یہ فائل فارمیٹ قبول نہیں۔ براہِ کرم JPEG، PNG یا WebP تصویر منتخب کریں۔'
        )));
        return;
      }
      if (file.size && file.size > MAX_RAW_FILE_BYTES) {
        reject(new Error(t(
          'Image file is too large (max 16 MB). Please select a clear photo.',
          'تصویر کی فائل بہت بڑی ہے (زیادہ سے زیادہ 16 MB)۔ براہِ کرم واضح تصویر منتخب کریں۔'
        )));
        return;
      }

      var objectUrl = '';
      try {
        objectUrl = URL.createObjectURL(file);
      } catch (_) {
        reject(new Error(t('Could not read the selected image file.', 'منتخب کردہ تصویر نہیں پڑھی جا سکی۔')));
        return;
      }

      var img = new Image();
      img.onload = function () {
        var natW = img.naturalWidth || img.width || 0;
        var natH = img.naturalHeight || img.height || 0;
        try { URL.revokeObjectURL(objectUrl); } catch (_) {}
        if (natW <= 0 || natH <= 0) {
          reject(new Error(t('Selected image could not be decoded.', 'منتخب تصویر کھولی نہیں جا سکی۔')));
          return;
        }
        // Cap huge camera photos to 1280px wide for optical clarity analysis; NEVER upscale small images
        var drawW = natW;
        var drawH = natH;
        if (drawW > MAX_WIDTH) {
          var scale = MAX_WIDTH / drawW;
          drawW = MAX_WIDTH;
          drawH = Math.max(1, Math.round(drawH * scale));
        }
        var c = document.createElement('canvas');
        c.width = drawW;
        c.height = drawH;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, drawW, drawH);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, natW, natH, 0, 0, drawW, drawH);
        resolve({ canvas: c, sourceImg: img, naturalWidth: natW, naturalHeight: natH });
      };
      img.onerror = function () {
        try { URL.revokeObjectURL(objectUrl); } catch (_) {}
        reject(new Error(t(
          'Could not open this image. Please pick a valid JPEG, PNG, or WebP photo.',
          'یہ تصویر کھل نہیں سکی۔ براہِ کرم درست JPEG، PNG یا WebP تصویر منتخب کریں۔'
        )));
      };
      img.src = objectUrl;
    });
  }

  // ---------------------------------------------------------------------------
  // 5. CLEAR GOVERNMENT ID CAPTURE MODAL (#ae-govid-modal)
  // ---------------------------------------------------------------------------

  function stopModalSession(reason) {
    if (!modalState) return;
    var st = modalState;
    st.destroyed = true;
    if (st.stream) {
      stopStream(st.stream);
      st.stream = null;
    }
    if (st.videoEl) {
      try { st.videoEl.pause(); } catch (_) {}
      try { st.videoEl.srcObject = null; } catch (_) {}
    }
    if (st.keyHandler) {
      document.removeEventListener('keydown', st.keyHandler, true);
      st.keyHandler = null;
    }
    if (st.visHandler) {
      document.removeEventListener('visibilitychange', st.visHandler);
      st.visHandler = null;
    }
    if (st.hideHandler) {
      global.removeEventListener('pagehide', st.hideHandler);
      st.hideHandler = null;
    }

    var overlay = document.getElementById('ae-govid-modal');
    if (overlay) {
      overlay.hidden = true;
      overlay.innerHTML = '';
    }
    document.documentElement.classList.remove('ae-govid-open');

    var opener = st.openerEl;
    var onCancel = st.onCancel;
    modalState = null;

    if (opener && typeof opener.focus === 'function') {
      try { opener.focus(); } catch (_) {}
    }
    if (reason === 'cancel' && typeof onCancel === 'function') {
      try { onCancel(); } catch (_) {}
    }
  }

  function closeGovIdModal() {
    stopModalSession('cancel');
  }

  function openGovIdModal(opts) {
    var options = opts && typeof opts === 'object' ? opts : {};
    if (modalState) {
      stopModalSession('replace');
    }

    var overlay = document.getElementById('ae-govid-modal');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'ae-govid-modal';
      overlay.className = 'ae-govid-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-labelledby', 'ae-govid-title');
      document.body.appendChild(overlay);
    }

    var initialType = String(options.initialIdType || 'aadhaar').trim().toLowerCase();
    var validType = false;
    for (var i = 0; i < ID_TYPES.length; i++) {
      if (ID_TYPES[i].id === initialType) {
        validType = true;
        break;
      }
    }
    if (!validType) initialType = 'aadhaar';

    var st = {
      destroyed: false,
      idType: initialType,
      front: null,       // { dataUrl, width, height, byteSize, clarityMetrics, qrPayload, qrParsed }
      back: null,        // { dataUrl, width, height, byteSize, clarityMetrics, qrPayload, qrParsed }
      cameraSide: '',    // '' | 'front' | 'back'
      cameraTriggerEl: null,
      captureSeq: { front: 0, back: 0 },
      pendingScans: 0,
      stream: null,
      videoEl: null,
      submitting: false,
      bannerKind: '',    // '' | 'danger' | 'success' | 'info'
      bannerMsg: '',
      onCompleted: typeof options.onCompleted === 'function' ? options.onCompleted : null,
      onCancel: typeof options.onCancel === 'function' ? options.onCancel : null,
      openerEl: (document.activeElement instanceof HTMLElement) ? document.activeElement : null,
      keyHandler: null,
      visHandler: null,
      hideHandler: null
    };
    modalState = st;

    var uCls = urCls();
    var typeOptionsHtml = ID_TYPES.map(function (item) {
      var sel = item.id === st.idType ? ' selected' : '';
      return '<option value="' + esc(item.id) + '"' + sel + '>' + esc(t(item.en, item.ur)) + '</option>';
    }).join('');

    overlay.innerHTML =
      '<div class="ae-govid-dialog" role="document">' +
        '<div class="ae-govid-head">' +
          '<div class="ae-govid-head-copy">' +
            '<h2 id="ae-govid-title" class="ae-govid-title' + uCls + '">' + esc(t('Clear Government ID Verification', 'واضح حکومتی شناختی کارڈ کی تصدیق')) + '</h2>' +
            '<p class="ae-govid-sub' + uCls + '">' + esc(t('Capture or choose a sharp photo of your official ID. Address details will be auto-filled.', 'اپنے سرکاری شناختی کارڈ کی واضح تصویر لیں یا منتخب کریں۔ پتہ خودکار طور پر بھر جائے گا۔')) + '</p>' +
          '</div>' +
          '<button type="button" id="ae-govid-close" class="ae-govid-close-btn" aria-label="' + esc(t('Close', 'بند کریں')) + '">&times;</button>' +
        '</div>' +

        '<div class="ae-govid-body">' +
          '<div class="ae-govid-field">' +
            '<label class="ae-form-label' + uCls + '" for="ae-govid-type">' + esc(t('Government ID Type', 'حکومتی شناختی کارڈ کی قسم')) + '</label>' +
            '<select id="ae-govid-type" name="idType">' + typeOptionsHtml + '</select>' +
          '</div>' +

          '<div id="ae-govid-banner" class="ae-auth-alert' + uCls + '" role="alert" hidden></div>' +

          '<div id="ae-govid-camera-panel" class="ae-govid-camera-panel" hidden>' +
            '<div class="ae-govid-frame">' +
              '<video id="ae-govid-video" class="ae-govid-video" autoplay muted playsinline></video>' +
              '<svg class="ae-govid-guide-svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
                '<defs>' +
                  '<mask id="ae-govid-card-mask">' +
                    '<rect x="0" y="0" width="400" height="300" fill="#ffffff"/>' +
                    '<rect x="34" y="46" width="332" height="208" rx="14" fill="#000000"/>' +
                  '</mask>' +
                '</defs>' +
                '<rect class="ae-govid-scrim" x="0" y="0" width="400" height="300" mask="url(#ae-govid-card-mask)"/>' +
                '<rect class="ae-govid-guide-rect" x="34" y="46" width="332" height="208" rx="14" fill="none" stroke-width="3"/>' +
              '</svg>' +
              '<div id="ae-govid-camera-pill" class="ae-govid-camera-pill' + uCls + '" role="status" aria-live="polite"></div>' +
            '</div>' +
            '<div class="ae-govid-camera-actions">' +
              '<button type="button" id="ae-govid-snap-btn" class="ae-btn ae-btn-emerald ae-govid-cta' + uCls + '">' +
                '' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon : function(){return '';})('photo_camera', 20) + '' +
                '<span>' + esc(t('Capture Clear ID Photo', 'واضح شناختی کارڈ کی تصویر لیں')) + '</span>' +
              '</button>' +
              '<button type="button" id="ae-govid-camera-cancel" class="ae-btn ae-btn-outline' + uCls + '">' +
                esc(t('Cancel Camera', 'کیمرہ بند کریں')) +
              '</button>' +
            '</div>' +
          '</div>' +

          '<div id="ae-govid-sides-wrap" class="ae-govid-preview-grid">' +
            '<div class="ae-govid-side-card" id="ae-govid-side-front">' +
              '<div class="ae-govid-side-head">' +
                '<span class="ae-govid-side-title' + uCls + '">' + esc(t('Front Side (Required)', 'سامنے کا رخ (لازمی)')) + '</span>' +
                '<span id="ae-govid-front-pill" class="ae-govid-status-pill is-required' + uCls + '">' + esc(t('Required', 'لازمی')) + '</span>' +
              '</div>' +
              '<div id="ae-govid-front-preview" class="ae-govid-thumb-box">' +
                '' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon('badge', 34) : '') + '' +
                '<span class="ae-govid-thumb-hint' + uCls + '">' + esc(t('No front photo yet', 'ابھی سامنے کی تصویر نہیں')) + '</span>' +
              '</div>' +
              '<div id="ae-govid-front-meta" class="ae-govid-side-meta' + uCls + '" hidden></div>' +
              '<div class="ae-govid-side-btns">' +
                '<button type="button" id="ae-govid-front-cam" class="ae-btn ae-btn-emerald ae-govid-side-btn' + uCls + '">' +
                  '' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon : function(){return '';})('photo_camera', 19) + '' +
                  '<span>' + esc(t('Capture with Camera', 'کیمرے سے لیں')) + '</span>' +
                '</button>' +
                '<label for="ae-govid-front-file" tabindex="0" role="button" class="ae-btn ae-btn-outline ae-govid-side-btn ae-govid-file-label' + uCls + '">' +
                  '' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon : function(){return '';})('upload_file', 19) + '' +
                  '<span>' + esc(t('Choose Clear Scan / Photo', 'واضح اسکین / تصویر منتخب کریں')) + '</span>' +
                '</label>' +
                '<input id="ae-govid-front-file" class="ae-govid-file-input" type="file" accept="image/jpeg,image/png,image/webp">' +
              '</div>' +
            '</div>' +

            '<div class="ae-govid-side-card" id="ae-govid-side-back">' +
              '<div class="ae-govid-side-head">' +
                '<span class="ae-govid-side-title' + uCls + '">' + esc(t('Back / Address Side (Recommended)', 'پچھلا رخ / پتہ (تجویز کردہ)')) + '</span>' +
                '<span id="ae-govid-back-pill" class="ae-govid-status-pill is-optional' + uCls + '">' + esc(t('Recommended', 'تجویز کردہ')) + '</span>' +
              '</div>' +
              '<div id="ae-govid-back-preview" class="ae-govid-thumb-box">' +
                '' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon('qr_code_2', 34) : '') + '' +
                '<span class="ae-govid-thumb-hint' + uCls + '">' + esc(t('Recommended for Aadhaar & Driving License address', 'آدھار اور ڈرائیونگ لائسنس کے پتے کے لیے تجویز کردہ')) + '</span>' +
              '</div>' +
              '<div id="ae-govid-back-meta" class="ae-govid-side-meta' + uCls + '" hidden></div>' +
              '<div class="ae-govid-side-btns">' +
                '<button type="button" id="ae-govid-back-cam" class="ae-btn ae-btn-outline ae-govid-side-btn' + uCls + '">' +
                  '' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon : function(){return '';})('photo_camera', 19) + '' +
                  '<span>' + esc(t('Capture with Camera', 'کیمرے سے لیں')) + '</span>' +
                '</button>' +
                '<label for="ae-govid-back-file" tabindex="0" role="button" class="ae-btn ae-btn-outline ae-govid-side-btn ae-govid-file-label' + uCls + '">' +
                  '' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon : function(){return '';})('upload_file', 19) + '' +
                  '<span>' + esc(t('Choose Clear Scan / Photo', 'واضح اسکین / تصویر منتخب کریں')) + '</span>' +
                '</label>' +
                '<input id="ae-govid-back-file" class="ae-govid-file-input" type="file" accept="image/jpeg,image/png,image/webp">' +
                '<button type="button" id="ae-govid-back-clear" class="ae-auth-link' + uCls + '" hidden>' +
                  esc(t('Remove Back Side', 'پچھلا رخ ہٹائیں')) +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="ae-govid-footer-actions">' +
            '<button type="button" id="ae-govid-submit-btn" class="ae-btn ae-btn-emerald ae-govid-cta' + uCls + '" disabled>' +
              '' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon : function(){return '';})('document_scanner', 20) + '' +
              '<span id="ae-govid-submit-text">' + esc(t('Read Address & Upload Clear ID', 'پتہ پڑھیں اور واضح کارڈ اپ لوڈ کریں')) + '</span>' +
            '</button>' +
            '<button type="button" id="ae-govid-cancel-btn" class="ae-btn ae-btn-outline' + uCls + '">' +
              esc(t('Cancel', 'منسوخ کریں')) +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    overlay.hidden = false;
    document.documentElement.classList.add('ae-govid-open');

    var elType = document.getElementById('ae-govid-type');
    var elBanner = document.getElementById('ae-govid-banner');
    var elCamPanel = document.getElementById('ae-govid-camera-panel');
    var elSidesWrap = document.getElementById('ae-govid-sides-wrap');
    var elVideo = document.getElementById('ae-govid-video');
    var elCamPill = document.getElementById('ae-govid-camera-pill');
    var btnClose = document.getElementById('ae-govid-close');
    var btnSnap = document.getElementById('ae-govid-snap-btn');
    var btnCamCancel = document.getElementById('ae-govid-camera-cancel');
    var btnFrontCam = document.getElementById('ae-govid-front-cam');
    var btnBackCam = document.getElementById('ae-govid-back-cam');
    var inputFrontFile = document.getElementById('ae-govid-front-file');
    var inputBackFile = document.getElementById('ae-govid-back-file');
    var btnBackClear = document.getElementById('ae-govid-back-clear');
    var btnSubmit = document.getElementById('ae-govid-submit-btn');
    var elSubmitText = document.getElementById('ae-govid-submit-text');
    var btnCancel = document.getElementById('ae-govid-cancel-btn');

    st.videoEl = elVideo;

    function setBanner(kind, message) {
      st.bannerKind = kind || '';
      st.bannerMsg = message || '';
      if (!elBanner) return;
      elBanner.classList.remove('is-danger', 'is-warn', 'is-success', 'is-info');
      if (!message) {
        elBanner.hidden = true;
        elBanner.textContent = '';
        return;
      }
      if (kind) elBanner.classList.add('is-' + kind);
      elBanner.textContent = message;
      elBanner.hidden = false;
    }

    function stopActiveCamera(opts) {
      if (st.stream) {
        stopStream(st.stream);
        st.stream = null;
      }
      if (elVideo) {
        try { elVideo.pause(); } catch (_) {}
        try { elVideo.srcObject = null; } catch (_) {}
      }
      st.cameraSide = '';
      if (elCamPanel) elCamPanel.hidden = true;
      if (elSidesWrap) elSidesWrap.hidden = false;
      var restoreEl = st.cameraTriggerEl;
      st.cameraTriggerEl = null;
      if (!(opts && opts.skipFocusRestore) && restoreEl && document.contains(restoreEl) && typeof restoreEl.focus === 'function') {
        try { restoreEl.focus(); } catch (_) {}
      }
    }

    function renderSideUi(side) {
      var data = side === 'front' ? st.front : st.back;
      var pill = document.getElementById('ae-govid-' + side + '-pill');
      var preview = document.getElementById('ae-govid-' + side + '-preview');
      var meta = document.getElementById('ae-govid-' + side + '-meta');

      if (data && data.dataUrl) {
        if (pill) {
          pill.className = 'ae-govid-status-pill is-verified' + uCls;
          pill.textContent = t('Clear & Ready', 'واضح اور تیار');
        }
        if (preview) {
          preview.innerHTML =
            '<img class="ae-govid-thumb-img" src="' + esc(data.dataUrl) + '" alt="' +
            esc(side === 'front' ? t('Government ID front preview', 'شناختی کارڈ کا سامنے کا رخ') : t('Government ID back preview', 'شناختی کارڈ کا پچھلا رخ')) + '">';
        }
        if (meta) {
          var kb = Math.max(1, Math.round((data.byteSize || 0) / 1024));
          var qrNote = data.qrParsed
            ? (' - ' + t('Aadhaar QR detected', 'آدھار QR مل گیا'))
            : (data.qrPayload ? (' - ' + t('QR detected', 'QR کوڈ مل گیا')) : '');
          meta.textContent = data.width + 'x' + data.height + ' (' + kb + ' KB)' + qrNote;
          meta.hidden = false;
        }
        if (side === 'back' && btnBackClear) btnBackClear.hidden = false;
      } else {
        if (pill) {
          if (side === 'front') {
            pill.className = 'ae-govid-status-pill is-required' + uCls;
            pill.textContent = t('Required', 'لازمی');
          } else {
            pill.className = 'ae-govid-status-pill is-optional' + uCls;
            pill.textContent = t('Recommended', 'تجویز کردہ');
          }
        }
        if (preview) {
          preview.innerHTML =
            (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon(side === 'front' ? 'badge' : 'qr_code_2', 34) : '') +
            '<span class="ae-govid-thumb-hint' + uCls + '">' +
              esc(side === 'front'
                ? t('No front photo yet', 'ابھی سامنے کی تصویر نہیں')
                : t('Recommended for Aadhaar & Driving License address', 'آدھار اور ڈرائیونگ لائسنس کے پتے کے لیے تجویز کردہ')) +
            '</span>';
        }
        if (meta) {
          meta.hidden = true;
          meta.textContent = '';
        }
        if (side === 'back' && btnBackClear) btnBackClear.hidden = true;
      }

      if (btnSubmit) {
        btnSubmit.disabled = st.submitting || st.pendingScans > 0 || !(st.front && st.front.dataUrl);
      }
    }

    function acceptCandidateCanvas(side, canvas, optionalOriginalSource) {
      if (st.destroyed) return;
      var clarity = analyzeDocumentCanvas(canvas);
      if (!clarity.ok) {
        // Strictly block blurry, dark, glared, low-res, or blank captures
        setBanner('danger', t(clarity.messageEn, clarity.messageUr));
        return;
      }

      var prepared;
      try {
        prepared = prepareIdJpeg(canvas);
      } catch (_) {
        setBanner('danger', t(
          'Could not process Government ID photo. Please capture again.',
          'شناختی کارڈ کی تصویر پر کارروائی نہ ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔'
        ));
        return;
      }

      var mySeq = ++st.captureSeq[side];
      st.pendingScans++;
      if (btnSubmit) btnSubmit.disabled = true;
      setBanner('info', t('Checking clarity and scanning QR code...', 'وضاحت اور QR کوڈ چیک کیا جا رہا ہے...'));

      tryDetectQr(canvas).then(function (qrRaw) {
        if (!qrRaw && optionalOriginalSource) {
          return tryDetectQr(optionalOriginalSource);
        }
        return qrRaw;
      }).catch(function () {
        return null;
      }).then(function (qrPayload) {
        st.pendingScans = Math.max(0, st.pendingScans - 1);
        if (st.destroyed || st.submitting || mySeq !== st.captureSeq[side]) {
          if (btnSubmit) btnSubmit.disabled = st.submitting || st.pendingScans > 0 || !(st.front && st.front.dataUrl);
          return;
        }
        var qrParsed = qrPayload ? parseAadhaarXml(qrPayload) : null;
        var record = {
          dataUrl: prepared.dataUrl,
          width: prepared.width,
          height: prepared.height,
          byteSize: prepared.byteSize,
          clarityMetrics: clarity.metrics,
          qrPayload: qrPayload || null,
          qrParsed: qrParsed
        };

        if (side === 'front') st.front = record;
        else st.back = record;

        renderSideUi(side);

        if (qrParsed) {
          setBanner('success', t(
            'Clear ID accepted and Aadhaar QR detected! Tap "Read Address & Upload Clear ID" to auto-fill your address.',
            'واضح شناختی کارڈ قبول ہو گیا اور آدھار QR مل گیا! پتہ خودکار بھرنے کے لیے نیچے بٹن دبائیں۔'
          ));
        } else if (side === 'front' && !st.back && (st.idType === 'aadhaar' || st.idType === 'driving_license')) {
          setBanner('success', t(
            'Front side is sharp and clear! Adding the Back / Address side is recommended for auto-filling your address.',
            'سامنے کی تصویر صاف اور واضح ہے! پتہ خودکار بھرنے کے لیے پچھلے رخ کی تصویر بھی شامل کرنا بہتر ہے۔'
          ));
        } else {
          setBanner('success', t(
            'Clear Government ID image verified and ready to upload.',
            'واضح حکومتی شناختی کارڈ کی تصویر تصدیق شدہ اور اپ لوڈ کے لیے تیار ہے۔'
          ));
        }
      });
    }

    function startCameraForSide(side) {
      if (st.destroyed || st.submitting) return;
      var triggerBtn = side === 'front' ? btnFrontCam : btnBackCam;
      stopActiveCamera({ skipFocusRestore: true });
      st.cameraTriggerEl = triggerBtn || null;
      setBanner('', '');

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        setBanner('danger', describeCameraError({ name: 'NotFoundError' }));
        return;
      }

      st.cameraSide = side;
      if (elCamPill) {
        elCamPill.textContent = side === 'front'
          ? t('Place FRONT of Government ID inside the frame', 'حکومتی شناختی کارڈ کا سامنے کا رخ فریم میں رکھیں')
          : t('Place BACK / ADDRESS side inside the frame', 'شناختی کارڈ کا پچھلا / پتے والا رخ فریم میں رکھیں');
      }
      if (elSidesWrap) elSidesWrap.hidden = true;
      if (elCamPanel) elCamPanel.hidden = false;
      if (btnSnap && typeof btnSnap.focus === 'function') {
        try { btnSnap.focus(); } catch (_) {}
      }

      var primaryConstraints = {
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 960 }
        },
        audio: false
      };

      navigator.mediaDevices.getUserMedia(primaryConstraints).catch(function (err) {
        if (err && (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError')) {
          return navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 960 } },
            audio: false
          });
        }
        throw err;
      }).then(function (stream) {
        if (st.destroyed || st.cameraSide !== side) {
          stopStream(stream);
          return;
        }
        st.stream = stream;
        elVideo.srcObject = stream;
        var p = elVideo.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }).catch(function (err) {
        if (st.destroyed) return;
        stopActiveCamera();
        setBanner('danger', describeCameraError(err));
      });
    }

    function handleCameraSnap() {
      if (st.destroyed || !st.cameraSide || !elVideo || !elVideo.videoWidth || !elVideo.videoHeight) {
        setBanner('warn', t('Camera is still focusing. Wait a second and try again.', 'کیمرہ ابھی تیار ہو رہا ہے۔ ایک لمحہ بعد کوشش کریں۔'));
        return;
      }
      var side = st.cameraSide;
      var snapCanvas = document.createElement('canvas');
      snapCanvas.width = elVideo.videoWidth;
      snapCanvas.height = elVideo.videoHeight;
      var ctx = snapCanvas.getContext('2d');
      ctx.drawImage(elVideo, 0, 0, snapCanvas.width, snapCanvas.height);
      stopActiveCamera();
      acceptCandidateCanvas(side, snapCanvas, null);
    }

    function handleFileSelected(side, inputEl) {
      if (st.destroyed || st.submitting) return;
      var file = inputEl && inputEl.files && inputEl.files[0];
      if (inputEl) {
        try { inputEl.value = ''; } catch (_) {}
      }
      if (!file) return;
      stopActiveCamera();
      setBanner('info', t('Analyzing Government ID clarity...', 'حکومتی شناختی کارڈ کی وضاحت جانچی جا رہی ہے...'));
      loadImageFileToCanvas(file).then(function (loaded) {
        if (st.destroyed) return;
        acceptCandidateCanvas(side, loaded.canvas, loaded.sourceImg);
      }).catch(function (err) {
        if (st.destroyed) return;
        setBanner('danger', (err && err.message) || t('Could not load selected image.', 'منتخب تصویر لوڈ نہیں ہو سکی۔'));
      });
    }

    function setSubmitting(busy, statusText) {
      st.submitting = busy;
      if (elType) elType.disabled = busy;
      if (btnFrontCam) btnFrontCam.disabled = busy;
      if (btnBackCam) btnBackCam.disabled = busy;
      if (inputFrontFile) inputFrontFile.disabled = busy;
      if (inputBackFile) inputBackFile.disabled = busy;
      if (btnBackClear) btnBackClear.disabled = busy;
      if (btnCancel) btnCancel.disabled = busy;
      if (btnSubmit) btnSubmit.disabled = busy || !(st.front && st.front.dataUrl);
      if (elSubmitText) {
        elSubmitText.textContent = busy
          ? (statusText || t('Processing...', 'کارروائی جاری ہے...'))
          : t('Read Address & Upload Clear ID', 'پتہ پڑھیں اور واضح کارڈ اپ لوڈ کریں');
      }
    }

    function handleSubmit() {
      if (st.destroyed || st.submitting) return;
      if (!st.front || !st.front.dataUrl) {
        setBanner('danger', t(
          'Please capture or select a clear Front Side photo of your Government ID first.',
          'براہِ کرم پہلے اپنے حکومتی شناختی کارڈ کے سامنے کے رخ کی واضح تصویر لیں یا منتخب کریں۔'
        ));
        return;
      }
      if (!global.AEAuth || typeof global.AEAuth.apiFetch !== 'function') {
        setBanner('danger', t('Authentication API is not ready.', 'تصدیقی API دستیاب نہیں۔'));
        return;
      }

      var qrPayload = (st.back && st.back.qrPayload) || (st.front && st.front.qrPayload) || null;
      var clientQrParsed = (st.back && st.back.qrParsed) || (st.front && st.front.qrParsed) || null;

      setSubmitting(true, t('Reading address from Government ID...', 'شناختی کارڈ سے پتہ پڑھا جا رہا ہے...'));
      setBanner('info', t('Verifying document clarity and reading address...', 'کارڈ کی وضاحت کی تصدیق اور پتہ پڑھا جا رہا ہے...'));

      global.AEAuth.apiFetch('/api/profile/gov-id/extract', {
        method: 'POST',
        body: {
          idType: st.idType,
          imageDataUrl: st.front.dataUrl,
          backImageDataUrl: st.back ? st.back.dataUrl : null,
          qrPayload: qrPayload,
          clarityMetrics: st.front.clarityMetrics,
          backClarityMetrics: st.back ? st.back.clarityMetrics : null
        }
      }).then(function (extractRes) {
        if (st.destroyed) return null;

        if (!extractRes || !extractRes.ok || (extractRes.data && extractRes.data.ok === false)) {
          var errMsg = mapServerErrorMessage(
            extractRes,
            'Government ID could not be verified. Please provide a clear official Government ID.',
            'حکومتی شناختی کارڈ کی تصدیق نہ ہو سکی۔ براہِ کرم واضح سرکاری شناختی کارڈ کی تصویر دیں۔'
          );
          setSubmitting(false);
          setBanner('danger', errMsg);
          return null;
        }

        var rawExtracted = (extractRes.data && (extractRes.data.extracted || extractRes.data.address || extractRes.data)) || null;
        var extracted = normalizeExtracted(rawExtracted, clientQrParsed);

        setSubmitting(true, t('Securely uploading clear Government ID...', 'واضح حکومتی شناختی کارڈ محفوظ طریقے سے اپ لوڈ ہو رہا ہے...'));
        setBanner('info', t('Saving your clear Government ID securely...', 'آپ کا واضح حکومتی شناختی کارڈ محفوظ کیا جا رہا ہے...'));

        return global.AEAuth.apiFetch('/api/profile/gov-id', {
          method: 'POST',
          body: {
            idType: st.idType,
            imageDataUrl: st.front.dataUrl,
            backImageDataUrl: st.back ? st.back.dataUrl : null,
            qrPayload: qrPayload,
            clarityMetrics: st.front.clarityMetrics,
            backClarityMetrics: st.back ? st.back.clarityMetrics : null,
            extracted: extracted
          }
        }).then(function (saveRes) {
          if (st.destroyed) return;
          if (!saveRes || !saveRes.ok || (saveRes.data && saveRes.data.ok === false)) {
            var saveErr = mapServerErrorMessage(
              saveRes,
              'Could not upload Government ID. Please try again.',
              'حکومتی شناختی کارڈ اپ لوڈ نہ ہو سکا۔ براہِ کرم دوبارہ کوشش کریں۔'
            );
            setSubmitting(false);
            setBanner('danger', saveErr);
            return;
          }

          var finalExtracted = normalizeExtracted(
            (saveRes.data && (saveRes.data.extracted || saveRes.data.address)) || extracted,
            extracted
          );
          var payload = {
            user: (saveRes.data && saveRes.data.user) || null,
            govId: (saveRes.data && saveRes.data.govId) || {
              idType: st.idType,
              status: 'pending',
              last4: finalExtracted.idLast4 || ''
            },
            extracted: finalExtracted
          };
          var onDone = st.onCompleted;
          stopModalSession('done');
          if (typeof onDone === 'function') {
            try { onDone(payload); } catch (_) {}
          }
        });
      }).catch(function () {
        if (st.destroyed) return;
        setSubmitting(false);
        setBanner('danger', t(
          'Network error while verifying Government ID. Check your connection and try again.',
          'نیٹ ورک کی خرابی۔ اپنا انٹرنیٹ چیک کریں اور دوبارہ کوشش کریں۔'
        ));
      });
    }

    // Bind events
    elType.addEventListener('change', function () {
      st.idType = String(elType.value || 'aadhaar').trim().toLowerCase();
    });
    btnClose.addEventListener('click', function () {
      if (!st.submitting) stopModalSession('cancel');
    });
    btnCancel.addEventListener('click', function () {
      if (!st.submitting) stopModalSession('cancel');
    });
    btnFrontCam.addEventListener('click', function () { startCameraForSide('front'); });
    btnBackCam.addEventListener('click', function () { startCameraForSide('back'); });
    btnSnap.addEventListener('click', handleCameraSnap);
    btnCamCancel.addEventListener('click', stopActiveCamera);
    inputFrontFile.addEventListener('change', function () { handleFileSelected('front', inputFrontFile); });
    inputBackFile.addEventListener('change', function () { handleFileSelected('back', inputBackFile); });
    overlay.querySelectorAll('label.ae-govid-file-label').forEach(function (lbl) {
      lbl.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          var targetId = lbl.getAttribute('for');
          var fileInp = targetId ? document.getElementById(targetId) : null;
          if (fileInp && !fileInp.disabled) fileInp.click();
        }
      });
    });
    btnBackClear.addEventListener('click', function () {
      st.back = null;
      renderSideUi('back');
    });
    btnSubmit.addEventListener('click', handleSubmit);

    // Focus trap + Escape
    st.keyHandler = function (e) {
      if (!modalState || modalState !== st) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (st.cameraSide) {
          stopActiveCamera();
        } else if (!st.submitting) {
          stopModalSession('cancel');
        }
        return;
      }
      if (e.key !== 'Tab') return;
      var focusables = Array.prototype.slice.call(
        overlay.querySelectorAll('button:not([disabled]), select:not([disabled]), input:not([disabled]):not(.ae-govid-file-input), label.ae-govid-file-label, a[href], [tabindex]:not([tabindex="-1"])')
      ).filter(function (el) {
        return !el.hidden && el.offsetParent !== null;
      });
      if (!focusables.length) {
        e.preventDefault();
        return;
      }
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !overlay.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !overlay.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', st.keyHandler, true);

    // Stop camera hardware immediately if tab/app backgrounds
    st.visHandler = function () {
      if (document.hidden && modalState === st) {
        stopActiveCamera();
      }
    };
    document.addEventListener('visibilitychange', st.visHandler);

    st.hideHandler = function () {
      if (modalState === st) {
        stopModalSession('cancel');
      }
    };
    global.addEventListener('pagehide', st.hideHandler);

    renderSideUi('front');
    renderSideUi('back');
    try { btnClose.focus(); } catch (_) {}
  }

  global.AEGovId = {
    ID_TYPES: ID_TYPES,
    getIdTypeLabel: getIdTypeLabel,
    analyzeDocumentCanvas: analyzeDocumentCanvas,
    tryDetectQr: tryDetectQr,
    parseAadhaarXml: parseAadhaarXml,
    parseAddressText: parseAddressText,
    prepareIdJpeg: prepareIdJpeg,
    openGovIdModal: openGovIdModal,
    closeGovIdModal: closeGovIdModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
