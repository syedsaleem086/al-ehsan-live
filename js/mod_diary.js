/*!
 * Al-Ehsan - My Personal Diary Module & Unified PIN Lock Gate
 * Registers view: 'personal-diary'
 * Features:
 *   - IndexedDB storage engine (al_ehsan_diary_db v1) with graceful fallback
 *   - Non-destructive migration of AE.state.mamulat.reflections[]
 *   - 5 spiritual diary categories, Pin, Search, Copy/Paste
 *   - Voice recording (Opus/WebM -> MP4 iOS fallback, 32-48 kbps, max 15m)
 *   - Image/Screenshot upload & paste with auto-downscale (<=1920px, <=2MB)
 *   - PDF attachments (<=10MB, %PDF- magic-byte check, CSP-safe blob viewing)
 *   - Pure-JS zero-dependency ZIP backup & restore (STORE + IEEE CRC32)
 *   - Unified PIN Lock + Reset PIN + Forgot PIN Email (window.AEPinLock)
 * Exposes: window.AEDiary, window.AEPinLock
 */
(function (global) {
  'use strict';

  var DB_NAME = 'al_ehsan_diary_db';
  var DB_VERSION = 1;
  var FALLBACK_ENTRIES_KEY = 'ae_diary_fallback_entries_v1';
  var FALLBACK_META_KEY = 'ae_diary_fallback_meta_v1';
  var PIN_LOCAL_KEY = 'ae_pin_lock_hash_v1';
  var PIN_SESSION_KEY = 'ae_pin_unlocked_v1';

  var MAX_IMAGE_BYTES = 2 * 1024 * 1024;
  var MAX_IMAGE_DIM = 1920;
  var MAX_PDF_BYTES = 10 * 1024 * 1024;
  var MAX_AUDIO_BYTES = 25 * 1024 * 1024;
  var MAX_RECORD_SECONDS = 15 * 60;
  var MAX_ZIP_ENTRIES = 5000;
  var MAX_ZIP_ATTACHMENTS = 2000;

  var CATEGORIES = [
    {
      id: 'hazrath_msg',
      en: 'Hazrath DB Messages',
      ur: 'حضرت دامت برکاتہم کے پیغامات',
      hintEn: 'WhatsApp & text replies from Hazrath DB',
      hintUr: 'حضرت دامت برکاتہم کے واٹس ایپ اور تحریری پیغامات'
    },
    {
      id: 'visit_note',
      en: 'Pre/Post Visit Notes',
      ur: 'حاضری و ملاقات کے نوٹس',
      hintEn: 'New Sabaq, Mulaakhat prep & visit reflections',
      hintUr: 'نیا سبق، ملاقات کی تیاری اور حاضری کے نوٹس'
    },
    {
      id: 'khaifiyat',
      en: 'Daily Khaifiyat & Hidayat',
      ur: 'روزانہ کیفیت و ہدایات',
      hintEn: 'Daily spiritual states, reflections & guidance',
      hintUr: 'روزانہ کی روحانی کیفیت، تاثرات اور ہدایات'
    },
    {
      id: 'bayan_note',
      en: 'Live Bayanaat Notes',
      ur: 'بیانات کے نوٹس',
      hintEn: 'Key lessons and timestamps from Bayanaat',
      hintUr: 'بیانات کے اہم نکات اور نصیحتیں'
    },
    {
      id: 'rabt_note',
      en: 'Points for Shaikh (Rabt)',
      ur: 'شیخ سے عرض کرنے کی باتیں',
      hintEn: 'Questions & points to ask or tell Hazrath DB',
      hintUr: 'حضرت شیخ سے پوچھنے یا عرض کرنے کے نکات'
    }
  ];

  var CATEGORY_MAP = Object.create(null);
  for (var ci = 0; ci < CATEGORIES.length; ci++) {
    CATEGORY_MAP[CATEGORIES[ci].id] = CATEGORIES[ci];
  }

  var ICONS = {
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5z"/><path d="M8 7.5h8M8 11.5h6"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    search: '<circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/>',
    pin: '<path d="M12 17v5"/><path d="M9 11V5l-2-2h10l-2 2v6l2 2v2H7v-2l2-2z"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    paste: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5L5 20"/>',
    pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 14h8M8 18h5"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    external: '<path d="M14 4h6v6"/><path d="M10 14L20 4"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
    shield: '<path d="M12 2.5l7.5 3v6.2c0 4.6-3.2 8.4-7.5 9.8-4.3-1.4-7.5-5.2-7.5-9.8V5.5l7.5-3z"/><path d="M9.5 12.2l1.8 1.8 3.6-3.8"/>'
  };

  function getAE() {
    return global.AE || null;
  }

  function isUr() {
    var AE = getAE();
    return Boolean(AE && typeof AE.isUr === 'function' && AE.isUr());
  }

  function t(en, ur) {
    return isUr() && ur ? ur : en;
  }

  function esc(s) {
    var AE = getAE();
    if (AE && typeof AE.esc === 'function') return AE.esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function urCls() {
    return isUr() ? ' ae-ur' : '';
  }

  function toast(en, ur) {
    var AE = getAE();
    if (AE && typeof AE.toast === 'function') {
      AE.toast(t(en, ur));
    }
  }

  function ico(name, size) {
    var sz = size || 18;
    return '<svg class="ae-dy-svg" viewBox="0 0 24 24" width="' + sz + '" height="' + sz +
      '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || ICONS.book) + '</svg>';
  }

  function ensureDiaryCss() {
    try {
      if (!global.document || !global.document.head) return;
      if (global.document.querySelector('link[href*="al_ehsan_diary.css"]')) return;
      var lnk = global.document.createElement('link');
      lnk.rel = 'stylesheet';
      lnk.href = 'js/al_ehsan_diary.css';
      global.document.head.appendChild(lnk);
    } catch (_) {}
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function uid(prefix) {
    var rand = Math.random().toString(36).slice(2, 9);
    return (prefix || 'dy') + '_' + Date.now().toString(36) + '_' + rand;
  }

  function normSearch(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ىيیئ]/g, 'ی')
      .replace(/[كک]/g, 'ک')
      .replace(/[ةهہھ]/g, 'ہ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function formatBytes(n) {
    var num = Number(n) || 0;
    if (num < 1024) return num + ' B';
    if (num < 1024 * 1024) return (num / 1024).toFixed(1) + ' KB';
    if (num < 1024 * 1024 * 1024) return (num / (1024 * 1024)).toFixed(2) + ' MB';
    return (num / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  }

  function formatElapsed(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    var mm = String(Math.floor(s / 60)).padStart(2, '0');
    var ss = String(s % 60).padStart(2, '0');
    return mm + ':' + ss;
  }

  function formatShortDate(msOrIso) {
    var dt = typeof msOrIso === 'number' ? new Date(msOrIso) : new Date(String(msOrIso || ''));
    if (isNaN(dt.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(dt);
    } catch (_) {
      return dt.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function sanitizeFilename(name, fallbackExt) {
    var clean = String(name || 'file').replace(/[\\/:*?"<>|\u0000-\u001F]+/g, '_').trim();
    if (!clean || clean === '.' || clean === '..') clean = 'attachment' + (fallbackExt ? ('.' + fallbackExt) : '');
    return clean.slice(0, 120);
  }

  function sanitizeObjectKeys(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
    var out = {};
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = obj[k];
    }
    return out;
  }

  function normalizeCategory(cat) {
    var key = String(cat || 'khaifiyat').trim().toLowerCase();
    return CATEGORY_MAP[key] ? key : 'khaifiyat';
  }

  function getCategoryLabel(catId) {
    var meta = CATEGORY_MAP[catId];
    if (!meta) return t('Daily Khaifiyat & Hidayat', 'روزانہ کیفیت و ہدایات');
    return t(meta.en, meta.ur);
  }

  // =========================================================================
  // 1. PURE-JS MAGIC-BYTE & MIME SECURITY VALIDATOR
  // =========================================================================

  var DANGEROUS_MIME_RE = /svg|html|xhtml|xml|javascript|ecmascript|script/i;
  var DANGEROUS_EXT_RE = /\.(svg|svgz|html?|xhtml|xml|js|mjs|cjs|php|exe|bat|sh)$/i;

  function asciiSnippet(u8, maxLen) {
    var len = Math.min(u8.length, maxLen || 64);
    var chars = [];
    for (var i = 0; i < len; i++) {
      chars.push(String.fromCharCode(u8[i]));
    }
    return chars.join('');
  }

  function looksLikeMarkupOrScript(u8) {
    var head = asciiSnippet(u8, 96).replace(/^\uFEFF/, '').trim().toLowerCase();
    if (!head) return false;
    return (
      head.indexOf('<svg') === 0 ||
      head.indexOf('<!doctype') === 0 ||
      head.indexOf('<html') === 0 ||
      head.indexOf('<script') === 0 ||
      head.indexOf('<?xml') === 0 ||
      head.indexOf('<svg') !== -1 ||
      head.indexOf('<script') !== -1
    );
  }

  function detectMagicType(u8) {
    if (!(u8 instanceof Uint8Array) || u8.length < 4) return null;
    if (looksLikeMarkupOrScript(u8)) return { kind: 'blocked', mime: 'blocked/markup' };

    // PDF: %PDF-
    if (u8.length >= 5 && u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46 && u8[4] === 0x2D) {
      return { kind: 'pdf', mime: 'application/pdf', ext: 'pdf' };
    }
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (u8.length >= 8 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4E && u8[3] === 0x47 &&
        u8[4] === 0x0D && u8[5] === 0x0A && u8[6] === 0x1A && u8[7] === 0x0A) {
      return { kind: 'image', mime: 'image/png', ext: 'png' };
    }
    // JPEG: FF D8 FF
    if (u8[0] === 0xFF && u8[1] === 0xD8 && u8[2] === 0xFF) {
      return { kind: 'image', mime: 'image/jpeg', ext: 'jpg' };
    }
    // WebP: RIFF....WEBP
    if (u8.length >= 12 && u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 &&
        u8[8] === 0x57 && u8[9] === 0x45 && u8[10] === 0x42 && u8[11] === 0x50) {
      return { kind: 'image', mime: 'image/webp', ext: 'webp' };
    }
    // WebM / Matroska audio: 1A 45 DF A3
    if (u8[0] === 0x1A && u8[1] === 0x45 && u8[2] === 0xDF && u8[3] === 0xA3) {
      return { kind: 'audio', mime: 'audio/webm', ext: 'webm' };
    }
    // MP4 / M4A: ....ftyp
    if (u8.length >= 8 && u8[4] === 0x66 && u8[5] === 0x74 && u8[6] === 0x79 && u8[7] === 0x70) {
      return { kind: 'audio', mime: 'audio/mp4', ext: 'm4a' };
    }
    // Ogg: OggS
    if (u8[0] === 0x4F && u8[1] === 0x67 && u8[2] === 0x67 && u8[3] === 0x53) {
      return { kind: 'audio', mime: 'audio/ogg', ext: 'ogg' };
    }
    // MP3: ID3 or frame sync
    if ((u8[0] === 0x49 && u8[1] === 0x44 && u8[2] === 0x33) ||
        (u8[0] === 0xFF && (u8[1] & 0xE0) === 0xE0)) {
      return { kind: 'audio', mime: 'audio/mpeg', ext: 'mp3' };
    }
    // WAV: RIFF....WAVE
    if (u8.length >= 12 && u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 &&
        u8[8] === 0x57 && u8[9] === 0x41 && u8[10] === 0x56 && u8[11] === 0x45) {
      return { kind: 'audio', mime: 'audio/wav', ext: 'wav' };
    }
    return null;
  }

  function validateFileMagic(u8, declaredMime, filename, expectedKind) {
    var mimeStr = String(declaredMime || '').trim().toLowerCase();
    var nameStr = String(filename || '').trim();

    if (DANGEROUS_MIME_RE.test(mimeStr) || DANGEROUS_EXT_RE.test(nameStr)) {
      return { ok: false, error: 'Blocked unsafe file type (SVG/HTML/script files are not allowed).' };
    }
    if (!(u8 instanceof Uint8Array) || u8.length < 4) {
      return { ok: false, error: 'Empty or unreadable file.' };
    }

    var detected = detectMagicType(u8);
    if (!detected || detected.kind === 'blocked') {
      return { ok: false, error: 'Unsupported or unsafe file signature.' };
    }
    if (expectedKind && detected.kind !== expectedKind) {
      return { ok: false, error: 'File content does not match expected ' + expectedKind + ' format.' };
    }

    if (detected.kind === 'pdf' && u8.length > MAX_PDF_BYTES) {
      return { ok: false, error: 'PDF exceeds the 10 MB limit.' };
    }
    if (detected.kind === 'audio' && u8.length > MAX_AUDIO_BYTES) {
      return { ok: false, error: 'Audio recording exceeds the 25 MB limit.' };
    }

    return { ok: true, kind: detected.kind, mime: detected.mime, ext: detected.ext };
  }

  function readBlobBytes(blob) {
    if (blob instanceof Uint8Array) return Promise.resolve(blob);
    if (blob && typeof blob.arrayBuffer === 'function') {
      return blob.arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
    }
    return new Promise(function (resolve, reject) {
      if (typeof FileReader !== 'function') {
        reject(new Error('FileReader unavailable'));
        return;
      }
      var fr = new FileReader();
      fr.onload = function () { resolve(new Uint8Array(fr.result)); };
      fr.onerror = function () { reject(fr.error || new Error('Failed to read file')); };
      fr.readAsArrayBuffer(blob);
    });
  }

  // =========================================================================
  // 2. PURE-JS ZERO-DEPENDENCY ZIP ENGINE (STORE + IEEE 802.3 CRC32)
  // =========================================================================

  var CRC32_TABLE = (function () {
    var tbl = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      tbl[n] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) {
      crc = CRC32_TABLE[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function utf8Encode(str) {
    if (typeof TextEncoder === 'function') {
      return new TextEncoder().encode(String(str));
    }
    var s = unescape(encodeURIComponent(String(str)));
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xFF;
    return out;
  }

  function utf8Decode(bytes) {
    var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (typeof TextDecoder === 'function') {
      return new TextDecoder('utf-8').decode(u8);
    }
    var bin = '';
    for (var i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
    return decodeURIComponent(escape(bin));
  }

  function dateToDos(dt) {
    var d = dt instanceof Date ? dt : new Date();
    var yr = Math.max(1980, Math.min(2107, d.getFullYear()));
    var dosDate = ((yr - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    var dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
    return { date: dosDate & 0xFFFF, time: dosTime & 0xFFFF };
  }

  /**
   * Build a valid PKZIP 2.0 STORE archive from [{ name: string, data: Uint8Array | string }].
   */
  function buildZipBytes(files) {
    if (!Array.isArray(files)) throw new Error('Files list required for ZIP creation.');
    var dos = dateToDos(new Date());
    var localParts = [];
    var centralParts = [];
    var offset = 0;

    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var safeName = String(f.name || ('file_' + i)).replace(/^\/+/, '').replace(/\.\.\//g, '');
      var nameBytes = utf8Encode(safeName);
      var dataBytes = (f.data instanceof Uint8Array) ? f.data : utf8Encode(String(f.data == null ? '' : f.data));
      var fileCrc = crc32(dataBytes);
      var size = dataBytes.length;

      // Local File Header (30 bytes + name)
      var lh = new Uint8Array(30 + nameBytes.length);
      var ldv = new DataView(lh.buffer);
      ldv.setUint32(0, 0x04034B50, true); // PK\x03\x04
      ldv.setUint16(4, 20, true);         // Version needed: 2.0
      ldv.setUint16(6, 0x0800, true);     // UTF-8 filename flag
      ldv.setUint16(8, 0, true);          // Method: 0 (STORE)
      ldv.setUint16(10, dos.time, true);
      ldv.setUint16(12, dos.date, true);
      ldv.setUint32(14, fileCrc, true);
      ldv.setUint32(18, size, true);
      ldv.setUint32(22, size, true);
      ldv.setUint16(26, nameBytes.length, true);
      ldv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      // Central Directory Header (46 bytes + name)
      var ch = new Uint8Array(46 + nameBytes.length);
      var cdv = new DataView(ch.buffer);
      cdv.setUint32(0, 0x02014B50, true); // PK\x01\x02
      cdv.setUint16(4, 20, true);         // Version made by
      cdv.setUint16(6, 20, true);         // Version needed
      cdv.setUint16(8, 0x0800, true);     // UTF-8 flag
      cdv.setUint16(10, 0, true);         // STORE
      cdv.setUint16(12, dos.time, true);
      cdv.setUint16(14, dos.date, true);
      cdv.setUint32(16, fileCrc, true);
      cdv.setUint32(20, size, true);
      cdv.setUint32(24, size, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint16(30, 0, true);
      cdv.setUint16(32, 0, true);
      cdv.setUint16(34, 0, true);
      cdv.setUint16(36, 0, true);
      cdv.setUint32(38, 0, true);
      cdv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      localParts.push(lh, dataBytes);
      centralParts.push(ch);
      offset += lh.length + dataBytes.length;
    }

    var cdSize = 0;
    for (var j = 0; j < centralParts.length; j++) cdSize += centralParts[j].length;

    // End of Central Directory Record (22 bytes)
    var eocd = new Uint8Array(22);
    var edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054B50, true); // PK\x05\x06
    edv.setUint16(4, 0, true);
    edv.setUint16(6, 0, true);
    edv.setUint16(8, files.length, true);
    edv.setUint16(10, files.length, true);
    edv.setUint32(12, cdSize, true);
    edv.setUint32(16, offset, true);
    edv.setUint16(20, 0, true);

    var totalLen = offset + cdSize + 22;
    var out = new Uint8Array(totalLen);
    var pos = 0;
    for (var a = 0; a < localParts.length; a++) {
      out.set(localParts[a], pos);
      pos += localParts[a].length;
    }
    for (var b = 0; b < centralParts.length; b++) {
      out.set(centralParts[b], pos);
      pos += centralParts[b].length;
    }
    out.set(eocd, pos);
    return out;
  }

  /**
   * Parse a PKZIP STORE archive and verify CRC32 on every entry.
   * Returns an Object mapping filename -> Uint8Array.
   */
  function parseZipBytes(bytes) {
    var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (u8.length < 22) throw new Error('Invalid ZIP archive (too small).');
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);

    // Search backwards for End of Central Directory signature PK\x05\x06
    var minStart = Math.max(0, u8.length - 65557);
    var eocdPos = -1;
    for (var p = u8.length - 22; p >= minStart; p--) {
      if (dv.getUint32(p, true) === 0x06054B50) {
        eocdPos = p;
        break;
      }
    }
    if (eocdPos === -1) throw new Error('Invalid ZIP archive (missing EOCD).');

    var totalEntries = dv.getUint16(eocdPos + 10, true);
    var cdSize = dv.getUint32(eocdPos + 12, true);
    var cdOffset = dv.getUint32(eocdPos + 16, true);

    if (totalEntries > MAX_ZIP_ENTRIES + MAX_ZIP_ATTACHMENTS + 20) {
      throw new Error('ZIP archive contains too many entries.');
    }
    if (cdOffset + cdSize > u8.length) {
      throw new Error('ZIP archive central directory out of bounds.');
    }

    var result = Object.create(null);
    var cursor = cdOffset;

    for (var i = 0; i < totalEntries; i++) {
      if (cursor + 46 > u8.length || dv.getUint32(cursor, true) !== 0x02014B50) {
        throw new Error('Corrupt ZIP central directory entry.');
      }
      var method = dv.getUint16(cursor + 10, true);
      var expectedCrc = dv.getUint32(cursor + 16, true);
      var compSize = dv.getUint32(cursor + 20, true);
      var uncompSize = dv.getUint32(cursor + 24, true);
      var nameLen = dv.getUint16(cursor + 28, true);
      var extraLen = dv.getUint16(cursor + 30, true);
      var commentLen = dv.getUint16(cursor + 32, true);
      var localOff = dv.getUint32(cursor + 42, true);

      var nameStart = cursor + 46;
      if (nameStart + nameLen > u8.length) {
        throw new Error('Corrupt ZIP filename entry.');
      }
      var name = utf8Decode(u8.subarray(nameStart, nameStart + nameLen));
      cursor = nameStart + nameLen + extraLen + commentLen;

      // Reject path traversal & absolute paths
      if (!name || name.indexOf('..') !== -1 || name.charAt(0) === '/' || name.indexOf('\\') !== -1 || name.indexOf('\u0000') !== -1) {
        throw new Error('Unsafe file path inside ZIP archive.');
      }
      if (name.charAt(name.length - 1) === '/') continue; // Skip directory markers

      if (method !== 0) {
        throw new Error('Unsupported ZIP compression method (only STORE backups are supported).');
      }
      if (compSize !== uncompSize) {
        throw new Error('Corrupt STORE entry sizes in ZIP archive.');
      }

      if (localOff + 30 > u8.length || dv.getUint32(localOff, true) !== 0x04034B50) {
        throw new Error('Corrupt ZIP local file header.');
      }
      var lhNameLen = dv.getUint16(localOff + 26, true);
      var lhExtraLen = dv.getUint16(localOff + 28, true);
      var dataStart = localOff + 30 + lhNameLen + lhExtraLen;
      var dataEnd = dataStart + compSize;
      if (dataEnd > u8.length) {
        throw new Error('ZIP entry payload exceeds archive bounds.');
      }

      var fileSlice = u8.slice(dataStart, dataEnd);
      var actualCrc = crc32(fileSlice);
      if (actualCrc !== expectedCrc) {
        throw new Error('CRC32 mismatch for "' + name + '" (corrupted backup file).');
      }
      result[name] = fileSlice;
    }

    return result;
  }

  // =========================================================================
  // 3. INDEXEDDB STORAGE ENGINE + GRACEFUL FALLBACK + REFLECTION MIGRATION
  // =========================================================================

  var dbPromise = null;
  var fallbackMode = false;
  var fallbackEntries = [];
  var fallbackMeta = Object.create(null);
  var migrationDone = false;
  var persistRequested = false;

  function loadFallbackFromStorage() {
    try {
      if (global.localStorage) {
        var rawE = global.localStorage.getItem(FALLBACK_ENTRIES_KEY);
        if (rawE) {
          var parsedE = JSON.parse(rawE);
          if (Array.isArray(parsedE)) fallbackEntries = parsedE;
        }
        var rawM = global.localStorage.getItem(FALLBACK_META_KEY);
        if (rawM) {
          var parsedM = JSON.parse(rawM);
          if (parsedM && typeof parsedM === 'object') fallbackMeta = sanitizeObjectKeys(parsedM);
        }
      }
    } catch (_) {}
  }

  function saveFallbackToStorage() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(FALLBACK_ENTRIES_KEY, JSON.stringify(fallbackEntries));
        global.localStorage.setItem(FALLBACK_META_KEY, JSON.stringify(fallbackMeta));
      }
    } catch (_) {}
  }

  function openDiaryDb() {
    if (fallbackMode) return Promise.resolve(null);
    if (dbPromise) return dbPromise;

    dbPromise = new Promise(function (resolve) {
      var idb = null;
      try {
        idb = global.indexedDB || null;
      } catch (_) {
        idb = null;
      }
      if (!idb || typeof idb.open !== 'function') {
        fallbackMode = true;
        loadFallbackFromStorage();
        resolve(null);
        return;
      }

      var req;
      try {
        req = idb.open(DB_NAME, DB_VERSION);
      } catch (_) {
        fallbackMode = true;
        loadFallbackFromStorage();
        resolve(null);
        return;
      }

      req.onupgradeneeded = function (ev) {
        var db = ev.target.result;
        if (!db.objectStoreNames.contains('entries')) {
          var es = db.createObjectStore('entries', { keyPath: 'id' });
          es.createIndex('createdAt', 'createdAt', { unique: false });
          es.createIndex('updatedAt', 'updatedAt', { unique: false });
          es.createIndex('category', 'category', { unique: false });
          es.createIndex('dateKey', 'dateKey', { unique: false });
        }
        if (!db.objectStoreNames.contains('attachments')) {
          var as = db.createObjectStore('attachments', { keyPath: 'id' });
          as.createIndex('entryId', 'entryId', { unique: false });
          as.createIndex('kind', 'kind', { unique: false });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      };

      req.onsuccess = function () {
        var db = req.result;
        db.onversionchange = function () {
          try { db.close(); } catch (_) {}
          dbPromise = null;
        };
        resolve(db);
      };

      req.onerror = function () {
        fallbackMode = true;
        loadFallbackFromStorage();
        resolve(null);
      };

      req.onblocked = function () {
        fallbackMode = true;
        loadFallbackFromStorage();
        resolve(null);
      };
    });

    return dbPromise;
  }

  function idbReqToPromise(req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('IndexedDB request failed')); };
    });
  }

  function getMeta(key) {
    return openDiaryDb().then(function (db) {
      if (!db) {
        return Object.prototype.hasOwnProperty.call(fallbackMeta, key) ? fallbackMeta[key] : null;
      }
      var tx = db.transaction('meta', 'readonly');
      return idbReqToPromise(tx.objectStore('meta').get(key)).then(function (rec) {
        return rec ? rec.value : null;
      });
    });
  }

  function setMeta(key, value) {
    return openDiaryDb().then(function (db) {
      if (!db) {
        fallbackMeta[key] = value;
        saveFallbackToStorage();
        return;
      }
      var tx = db.transaction('meta', 'readwrite');
      return idbReqToPromise(tx.objectStore('meta').put({ key: key, value: value, updatedAt: Date.now() }));
    });
  }

  function requestPersistentStorageOnce() {
    if (persistRequested) return Promise.resolve(false);
    persistRequested = true;
    try {
      if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
        return navigator.storage.persist().then(function (granted) {
          setMeta('persistRequested', { granted: Boolean(granted), at: Date.now() }).catch(function () {});
          return Boolean(granted);
        }).catch(function () { return false; });
      }
    } catch (_) {}
    return Promise.resolve(false);
  }

  function getStorageEstimate() {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.estimate === 'function') {
        return navigator.storage.estimate().then(function (est) {
          return {
            usage: Number(est && est.usage) || 0,
            quota: Number(est && est.quota) || 0,
            supported: true
          };
        }).catch(function () {
          return { usage: 0, quota: 0, supported: false };
        });
      }
    } catch (_) {}
    return Promise.resolve({ usage: 0, quota: 0, supported: false });
  }

  function normalizeEntryRecord(raw) {
    var now = Date.now();
    var clean = sanitizeObjectKeys(raw);
    var createdAt = Number(clean.createdAt);
    if (!isFinite(createdAt) || createdAt <= 0) createdAt = now;
    var updatedAt = Number(clean.updatedAt);
    if (!isFinite(updatedAt) || updatedAt <= 0) updatedAt = createdAt;
    return {
      id: typeof clean.id === 'string' && clean.id.trim() ? clean.id.trim().slice(0, 80) : uid('dy'),
      category: normalizeCategory(clean.category),
      title: String(clean.title || '').trim().slice(0, 200),
      bodyText: String(clean.bodyText != null ? clean.bodyText : (clean.text || '')).slice(0, 50000),
      dateKey: typeof clean.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(clean.dateKey) ? clean.dateKey : todayKey(),
      pinned: Boolean(clean.pinned),
      sourceRef: (clean.sourceRef && typeof clean.sourceRef === 'object' && !Array.isArray(clean.sourceRef))
        ? sanitizeObjectKeys(clean.sourceRef)
        : (typeof clean.sourceRef === 'string' && clean.sourceRef.trim() ? clean.sourceRef.trim().slice(0, 200) : null),
      createdAt: createdAt,
      updatedAt: updatedAt
    };
  }

  function putEntryRaw(entry) {
    return openDiaryDb().then(function (db) {
      if (!db) {
        var idx = -1;
        for (var i = 0; i < fallbackEntries.length; i++) {
          if (fallbackEntries[i].id === entry.id) { idx = i; break; }
        }
        if (idx !== -1) fallbackEntries[idx] = entry;
        else fallbackEntries.unshift(entry);
        saveFallbackToStorage();
        return entry;
      }
      var tx = db.transaction('entries', 'readwrite');
      return idbReqToPromise(tx.objectStore('entries').put(entry)).then(function () { return entry; });
    });
  }

  function getEntryRaw(id) {
    return openDiaryDb().then(function (db) {
      if (!db) {
        for (var i = 0; i < fallbackEntries.length; i++) {
          if (fallbackEntries[i].id === id) return Object.assign({}, fallbackEntries[i]);
        }
        return null;
      }
      var tx = db.transaction('entries', 'readonly');
      return idbReqToPromise(tx.objectStore('entries').get(id)).then(function (r) { return r || null; });
    });
  }

  function getAllEntriesRaw() {
    return openDiaryDb().then(function (db) {
      if (!db) return fallbackEntries.slice();
      var tx = db.transaction('entries', 'readonly');
      return idbReqToPromise(tx.objectStore('entries').getAll()).then(function (rows) {
        return Array.isArray(rows) ? rows : [];
      });
    });
  }

  function runOneTimeReflectionsMigration() {
    if (migrationDone) return Promise.resolve(0);
    return getMeta('migratedReflections').then(function (done) {
      if (done) {
        migrationDone = true;
        return 0;
      }
      var AE = getAE();
      var refs = (AE && AE.state && AE.state.mamulat && Array.isArray(AE.state.mamulat.reflections))
        ? AE.state.mamulat.reflections
        : [];
      if (!refs.length) {
        migrationDone = true;
        return setMeta('migratedReflections', true).then(function () { return 0; });
      }

      return getAllEntriesRaw().then(function (existing) {
        var existingIds = Object.create(null);
        for (var e = 0; e < existing.length; e++) {
          existingIds[existing[e].id] = true;
        }
        var promises = [];
        var imported = 0;
        for (var i = 0; i < refs.length; i++) {
          var r = refs[i];
          if (!r || typeof r !== 'object' || !String(r.text || '').trim()) continue;
          var migId = 'mig_ref_' + String(r.id || i).replace(/[^a-zA-Z0-9_-]/g, '_');
          if (existingIds[migId]) continue;
          var dateStr = (typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date)) ? r.date : todayKey();
          var parsedMs = Date.parse(dateStr + (r.time ? (' ' + r.time) : 'T12:00:00'));
          if (isNaN(parsedMs)) parsedMs = Date.now() - (i * 1000);
          var entry = normalizeEntryRecord({
            id: migId,
            category: 'khaifiyat',
            title: r.mood ? ('Khaifiyat (' + String(r.mood).trim() + ')') : 'Daily Reflection',
            bodyText: String(r.text).trim(),
            dateKey: dateStr,
            pinned: false,
            sourceRef: { type: 'mamulat_reflection', origId: String(r.id || i) },
            createdAt: parsedMs,
            updatedAt: parsedMs
          });
          promises.push(putEntryRaw(entry));
          imported++;
        }
        return Promise.all(promises).then(function () {
          migrationDone = true;
          return setMeta('migratedReflections', true).then(function () { return imported; });
        });
      });
    }).catch(function () {
      migrationDone = true;
      return 0;
    });
  }

  function ensureReady() {
    return openDiaryDb().then(function () {
      return runOneTimeReflectionsMigration();
    });
  }

  // =========================================================================
  // 4. PUBLIC ENTRY & ATTACHMENT CRUD API
  // =========================================================================

  function addEntry(input) {
    return ensureReady().then(function () {
      var opts = input && typeof input === 'object' ? input : {};
      var now = Date.now();
      var entry = normalizeEntryRecord({
        id: opts.id || uid('dy'),
        category: opts.category || 'khaifiyat',
        title: opts.title || '',
        bodyText: opts.bodyText != null ? opts.bodyText : (opts.text || ''),
        dateKey: opts.dateKey || todayKey(),
        pinned: Boolean(opts.pinned),
        sourceRef: opts.sourceRef || null,
        createdAt: opts.createdAt || now,
        updatedAt: opts.updatedAt || now
      });
      return putEntryRaw(entry);
    });
  }

  function updateEntry(id, patch) {
    if (!id) return Promise.reject(new Error('Entry ID is required.'));
    return ensureReady().then(function () {
      return getEntryRaw(String(id)).then(function (existing) {
        if (!existing) throw new Error('Diary entry not found.');
        var p = sanitizeObjectKeys(patch);
        var merged = normalizeEntryRecord({
          id: existing.id,
          category: p.category !== undefined ? p.category : existing.category,
          title: p.title !== undefined ? p.title : existing.title,
          bodyText: p.bodyText !== undefined ? p.bodyText : (p.text !== undefined ? p.text : existing.bodyText),
          dateKey: p.dateKey !== undefined ? p.dateKey : existing.dateKey,
          pinned: p.pinned !== undefined ? Boolean(p.pinned) : existing.pinned,
          sourceRef: p.sourceRef !== undefined ? p.sourceRef : existing.sourceRef,
          createdAt: existing.createdAt,
          updatedAt: Date.now()
        });
        return putEntryRaw(merged);
      });
    });
  }

  function listAttachments(entryId) {
    return openDiaryDb().then(function (db) {
      if (!db) return [];
      var tx = db.transaction('attachments', 'readonly');
      var store = tx.objectStore('attachments');
      var req = entryId
        ? store.index('entryId').getAll(String(entryId))
        : store.getAll();
      return idbReqToPromise(req).then(function (rows) {
        var list = Array.isArray(rows) ? rows : [];
        list.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
        return list;
      });
    });
  }

  function deleteAttachment(attachmentId) {
    return openDiaryDb().then(function (db) {
      if (!db) return;
      var tx = db.transaction('attachments', 'readwrite');
      return idbReqToPromise(tx.objectStore('attachments').delete(String(attachmentId)));
    });
  }

  function deleteEntry(id) {
    if (!id) return Promise.resolve();
    var targetId = String(id);
    return ensureReady().then(function () {
      return openDiaryDb().then(function (db) {
        if (!db) {
          fallbackEntries = fallbackEntries.filter(function (e) { return e.id !== targetId; });
          saveFallbackToStorage();
          return;
        }
        return listAttachments(targetId).then(function (atts) {
          var tx = db.transaction(['entries', 'attachments'], 'readwrite');
          var es = tx.objectStore('entries');
          var as = tx.objectStore('attachments');
          es.delete(targetId);
          for (var i = 0; i < atts.length; i++) {
            as.delete(atts[i].id);
          }
          return new Promise(function (resolve, reject) {
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { reject(tx.error || new Error('Failed to delete entry')); };
          });
        });
      });
    });
  }

  function listEntries(opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    return ensureReady().then(function () {
      return getAllEntriesRaw().then(function (rows) {
        var catFilter = o.category && o.category !== 'all' ? normalizeCategory(o.category) : '';
        var qNorm = o.query ? normSearch(o.query) : '';
        var filtered = rows.filter(function (e) {
          if (!e) return false;
          if (catFilter && e.category !== catFilter) return false;
          if (qNorm) {
            var catMeta = CATEGORY_MAP[e.category];
            var hay = normSearch(
              (e.title || '') + ' ' +
              (e.bodyText || '') + ' ' +
              (e.dateKey || '') + ' ' +
              (catMeta ? (catMeta.en + ' ' + catMeta.ur) : '')
            );
            if (hay.indexOf(qNorm) === -1) return false;
          }
          return true;
        });

        filtered.sort(function (a, b) {
          if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
          var ta = Number(a.updatedAt || a.createdAt) || 0;
          var tb = Number(b.updatedAt || b.createdAt) || 0;
          return tb - ta;
        });

        var lim = Number(o.limit);
        if (isFinite(lim) && lim > 0 && filtered.length > lim) {
          return filtered.slice(0, lim);
        }
        return filtered;
      });
    });
  }

  function putAttachmentRaw(record) {
    return openDiaryDb().then(function (db) {
      if (!db) {
        throw new Error('Media attachments require IndexedDB storage (unavailable in strict private mode).');
      }
      requestPersistentStorageOnce();
      var tx = db.transaction('attachments', 'readwrite');
      return idbReqToPromise(tx.objectStore('attachments').put(record)).then(function () {
        return record;
      });
    });
  }

  // =========================================================================
  // 5. IMAGE DOWNSCALING, PDF VALIDATION & ATTACHMENT HELPERS
  // =========================================================================

  function downscaleImageBlob(blob, mime) {
    return new Promise(function (resolve, reject) {
      if (!global.document || typeof global.document.createElement !== 'function') {
        resolve({ blob: blob, mime: mime });
        return;
      }

      var decodeSource = function () {
        if (typeof global.createImageBitmap === 'function') {
          return global.createImageBitmap(blob).then(function (bmp) {
            return {
              source: bmp,
              width: bmp.width,
              height: bmp.height,
              release: function () { try { bmp.close(); } catch (_) {} }
            };
          });
        }
        return new Promise(function (resImg, rejImg) {
          var url = global.URL.createObjectURL(blob);
          var img = new global.Image();
          img.onload = function () {
            try { global.URL.revokeObjectURL(url); } catch (_) {}
            resImg({
              source: img,
              width: img.naturalWidth || img.width,
              height: img.naturalHeight || img.height,
              release: function () {}
            });
          };
          img.onerror = function () {
            try { global.URL.revokeObjectURL(url); } catch (_) {}
            rejImg(new Error('Could not decode image file.'));
          };
          img.src = url;
        });
      };

      decodeSource().then(function (decoded) {
        try {
          var w = decoded.width || 1;
          var h = decoded.height || 1;
          var scale = Math.min(1, MAX_IMAGE_DIM / Math.max(w, h));
          var targetW = Math.max(1, Math.round(w * scale));
          var targetH = Math.max(1, Math.round(h * scale));

          // Keep original if already within bounds and under size cap
          if (scale === 1 && blob.size <= MAX_IMAGE_BYTES && (mime === 'image/jpeg' || mime === 'image/webp' || mime === 'image/png')) {
            decoded.release();
            resolve({ blob: blob, mime: mime });
            return;
          }

          var canvas = global.document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          var ctx = canvas.getContext('2d');
          if (!ctx) {
            decoded.release();
            resolve({ blob: blob, mime: mime });
            return;
          }
          ctx.drawImage(decoded.source, 0, 0, targetW, targetH);
          decoded.release();

          var tryEncode = function (targetMime, qualityList, idx) {
            var q = qualityList[idx];
            canvas.toBlob(function (outBlob) {
              if (!outBlob) {
                if (targetMime === 'image/webp') {
                  tryEncode('image/jpeg', [0.85, 0.75, 0.65, 0.52], 0);
                  return;
                }
                reject(new Error('Image compression failed.'));
                return;
              }
              if (outBlob.size <= MAX_IMAGE_BYTES || idx + 1 >= qualityList.length) {
                if (outBlob.size > MAX_IMAGE_BYTES) {
                  reject(new Error('Image could not be compressed under 2 MB.'));
                  return;
                }
                resolve({ blob: outBlob, mime: outBlob.type || targetMime });
                return;
              }
              tryEncode(targetMime, qualityList, idx + 1);
            }, targetMime, q);
          };

          var preferMime = mime === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
          tryEncode(preferMime, [0.85, 0.76, 0.66, 0.55], 0);
        } catch (err) {
          decoded.release();
          reject(err);
        }
      }, reject);
    });
  }

  function processAndSaveAttachment(entryId, fileOrBlob, expectedKind, extraMeta) {
    var meta = extraMeta || {};
    var rawName = (fileOrBlob && fileOrBlob.name) || meta.name || ('attachment_' + Date.now());
    var declaredMime = (fileOrBlob && fileOrBlob.type) || meta.mime || '';

    return readBlobBytes(fileOrBlob).then(function (u8) {
      var check = validateFileMagic(u8, declaredMime, rawName, expectedKind);
      if (!check.ok) {
        throw new Error(check.error);
      }

      if (check.kind === 'image') {
        var origBlob = new Blob([u8], { type: check.mime });
        return downscaleImageBlob(origBlob, check.mime).then(function (scaled) {
          var finalMime = scaled.mime || check.mime;
          var finalExt = finalMime === 'image/webp' ? 'webp' : (finalMime === 'image/png' ? 'png' : 'jpg');
          var rec = {
            id: uid('att'),
            entryId: String(entryId),
            kind: 'image',
            mime: finalMime,
            ext: finalExt,
            name: sanitizeFilename(rawName, finalExt),
            size: scaled.blob.size,
            blob: scaled.blob,
            createdAt: Date.now()
          };
          return putAttachmentRaw(rec);
        });
      }

      var finalBlob = new Blob([u8], { type: check.mime });
      var attRec = {
        id: uid('att'),
        entryId: String(entryId),
        kind: check.kind,
        mime: check.mime,
        ext: check.ext,
        name: sanitizeFilename(rawName, check.ext),
        size: finalBlob.size,
        durationSec: Number(meta.durationSec) || 0,
        blob: finalBlob,
        createdAt: Date.now()
      };
      return putAttachmentRaw(attRec);
    });
  }

  // =========================================================================
  // 6. BACKUP & RESTORE (.zip EXPORT & IMPORT)
  // =========================================================================

  function exportBackupZip() {
    return ensureReady().then(function () {
      return Promise.all([getAllEntriesRaw(), listAttachments(null)]).then(function (res) {
        var entries = res[0] || [];
        var attachments = res[1] || [];
        var attManifest = [];
        var zipFiles = [];

        var readChain = Promise.resolve();
        attachments.forEach(function (att) {
          readChain = readChain.then(function () {
            if (!att || !att.blob) return;
            return readBlobBytes(att.blob).then(function (u8) {
              var ext = String(att.ext || (att.kind === 'pdf' ? 'pdf' : (att.kind === 'audio' ? 'webm' : 'jpg'))).replace(/[^a-z0-9]/gi, '') || 'bin';
              var pathInZip = 'attachments/' + sanitizeFilename(att.id, '') + '.' + ext;
              attManifest.push({
                id: att.id,
                entryId: att.entryId,
                kind: att.kind,
                mime: att.mime,
                ext: ext,
                name: att.name,
                size: u8.length,
                durationSec: Number(att.durationSec) || 0,
                createdAt: att.createdAt || Date.now(),
                path: pathInZip
              });
              zipFiles.push({ name: pathInZip, data: u8 });
            }).catch(function () {});
          });
        });

        return readChain.then(function () {
          var manifest = {
            format: 'al-ehsan-diary-zip',
            version: 1,
            exportedAt: new Date().toISOString(),
            entryCount: entries.length,
            attachmentCount: attManifest.length
          };
          var entriesPayload = {
            entries: entries,
            attachments: attManifest
          };

          var orderedFiles = [
            { name: 'manifest.json', data: utf8Encode(JSON.stringify(manifest, null, 2)) },
            { name: 'entries.json', data: utf8Encode(JSON.stringify(entriesPayload, null, 2)) }
          ].concat(zipFiles);

          var zipBytes = buildZipBytes(orderedFiles);
          var blob = new Blob([zipBytes], { type: 'application/zip' });
          var filename = 'al-ehsan-diary-backup-' + todayKey() + '.zip';
          return {
            blob: blob,
            bytes: zipBytes,
            filename: filename,
            entryCount: entries.length,
            attachmentCount: attManifest.length
          };
        });
      });
    });
  }

  function restoreBackupZip(fileOrBytes, mode) {
    var restoreMode = mode === 'replace' ? 'replace' : 'merge';
    return readBlobBytes(fileOrBytes).then(function (u8) {
      var files = parseZipBytes(u8);
      if (!files['manifest.json'] || !files['entries.json']) {
        throw new Error('Not a valid Al-Ehsan Personal Diary backup archive.');
      }

      var manifest = JSON.parse(utf8Decode(files['manifest.json']));
      if (!manifest || manifest.format !== 'al-ehsan-diary-zip') {
        throw new Error('Unrecognized diary backup manifest format.');
      }

      var payload = JSON.parse(utf8Decode(files['entries.json']));
      var rawEntries = Array.isArray(payload) ? payload : (Array.isArray(payload && payload.entries) ? payload.entries : []);
      var rawAtts = (payload && Array.isArray(payload.attachments)) ? payload.attachments : [];

      if (rawEntries.length > MAX_ZIP_ENTRIES) {
        throw new Error('Backup exceeds maximum allowed diary entries.');
      }
      if (rawAtts.length > MAX_ZIP_ATTACHMENTS) {
        throw new Error('Backup exceeds maximum allowed attachments.');
      }

      var cleanEntries = [];
      var entryIdSet = Object.create(null);
      for (var i = 0; i < rawEntries.length; i++) {
        if (!rawEntries[i] || typeof rawEntries[i] !== 'object') continue;
        var norm = normalizeEntryRecord(rawEntries[i]);
        cleanEntries.push(norm);
        entryIdSet[norm.id] = true;
      }

      var cleanAttachments = [];
      var skippedAttachments = 0;
      for (var j = 0; j < rawAtts.length; j++) {
        var am = sanitizeObjectKeys(rawAtts[j]);
        var attPath = String(am.path || ('attachments/' + am.id + '.' + (am.ext || 'bin')));
        var rawBytes = files[attPath];
        if (!rawBytes || !entryIdSet[am.entryId]) {
          skippedAttachments++;
          continue;
        }
        var expectedKind = (am.kind === 'image' || am.kind === 'pdf' || am.kind === 'audio') ? am.kind : null;
        var check = validateFileMagic(rawBytes, am.mime, am.name || attPath, expectedKind);
        if (!check.ok) {
          skippedAttachments++;
          continue;
        }
        if (check.kind === 'image' && rawBytes.length > MAX_IMAGE_BYTES) {
          skippedAttachments++;
          continue;
        }
        cleanAttachments.push({
          id: typeof am.id === 'string' && am.id.trim() ? am.id.trim().slice(0, 80) : uid('att'),
          entryId: String(am.entryId),
          kind: check.kind,
          mime: check.mime,
          ext: check.ext,
          name: sanitizeFilename(am.name || attPath.split('/').pop(), check.ext),
          size: rawBytes.length,
          durationSec: Number(am.durationSec) || 0,
          blob: new Blob([rawBytes], { type: check.mime }),
          createdAt: Number(am.createdAt) || Date.now()
        });
      }

      var prep = restoreMode === 'replace'
        ? clearStoresOnly().then(function () {
            migrationDone = true;
            return setMeta('migratedReflections', true);
          })
        : ensureReady();
      return prep.then(function () {
        var pEntries = cleanEntries.map(function (e) { return putEntryRaw(e); });
        return Promise.all(pEntries).then(function () {
          if (fallbackMode) {
            return {
              importedEntries: cleanEntries.length,
              importedAttachments: 0,
              skippedAttachments: skippedAttachments + cleanAttachments.length
            };
          }
          var pAtts = cleanAttachments.map(function (a) { return putAttachmentRaw(a); });
          return Promise.all(pAtts).then(function () {
            return {
              importedEntries: cleanEntries.length,
              importedAttachments: cleanAttachments.length,
              skippedAttachments: skippedAttachments
            };
          });
        });
      });
    });
  }

  function clearStoresOnly() {
    return openDiaryDb().then(function (db) {
      if (!db) {
        fallbackEntries = [];
        saveFallbackToStorage();
        return;
      }
      var tx = db.transaction(['entries', 'attachments'], 'readwrite');
      tx.objectStore('entries').clear();
      tx.objectStore('attachments').clear();
      return new Promise(function (resolve, reject) {
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error || new Error('Clear failed')); };
      });
    });
  }

  function wipeAll() {
    fallbackEntries = [];
    fallbackMeta = Object.create(null);
    migrationDone = false;
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(FALLBACK_ENTRIES_KEY);
        global.localStorage.removeItem(FALLBACK_META_KEY);
        global.localStorage.removeItem(PIN_LOCAL_KEY);
      }
      if (global.sessionStorage) {
        global.sessionStorage.removeItem(PIN_SESSION_KEY);
      }
    } catch (_) {}

    return openDiaryDb().then(function (db) {
      if (!db) return;
      var tx = db.transaction(['entries', 'attachments', 'meta'], 'readwrite');
      tx.objectStore('entries').clear();
      tx.objectStore('attachments').clear();
      tx.objectStore('meta').clear();
      return new Promise(function (resolve) {
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { resolve(); };
      });
    }).catch(function () {});
  }

  // =========================================================================
  // 7. UNIFIED PIN LOCK HELPER (window.AEPinLock)
  //    Server API (/api/profile/pin, /verify, /forgot) + Offline Salted PBKDF2
  // =========================================================================

  var pinUnlockedMemory = false;

  function bytesToHex(u8) {
    var out = '';
    for (var i = 0; i < u8.length; i++) {
      out += u8[i].toString(16).padStart(2, '0');
    }
    return out;
  }

  function hexToBytes(hex) {
    var clean = String(hex || '').replace(/[^0-9a-f]/gi, '');
    var out = new Uint8Array(Math.floor(clean.length / 2));
    for (var i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.substr(i * 2, 2), 16) || 0;
    }
    return out;
  }

  function constantTimeEq(a, b) {
    var sa = String(a || '');
    var sb = String(b || '');
    var diff = sa.length ^ sb.length;
    var len = Math.max(sa.length, sb.length);
    for (var i = 0; i < len; i++) {
      diff |= (sa.charCodeAt(i % (sa.length || 1)) || 0) ^ (sb.charCodeAt(i % (sb.length || 1)) || 0);
    }
    return diff === 0 && sa.length > 0;
  }

  function randomSaltBytes(len) {
    var arr = new Uint8Array(len || 16);
    try {
      if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
        global.crypto.getRandomValues(arr);
        return arr;
      }
    } catch (_) {}
    for (var i = 0; i < arr.length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
    return arr;
  }

  // Compact pure-JS SHA-256 fallback only when Web Crypto SubtleCrypto is unavailable
  function sha256FallbackHex(str) {
    var data = utf8Encode(str);
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var bitLen = data.length * 8;
    var paddedLen = Math.ceil((data.length + 9) / 64) * 64;
    var padded = new Uint8Array(paddedLen);
    padded.set(data);
    padded[data.length] = 0x80;
    var dv = new DataView(padded.buffer);
    dv.setUint32(paddedLen - 4, bitLen >>> 0, false);
    dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    var W = new Uint32Array(64);
    for (var i = 0; i < paddedLen; i += 64) {
      for (var t0 = 0; t0 < 16; t0++) W[t0] = dv.getUint32(i + t0 * 4, false);
      for (var t1 = 16; t1 < 64; t1++) {
        var s0 = ((W[t1 - 15] >>> 7) | (W[t1 - 15] << 25)) ^ ((W[t1 - 15] >>> 18) | (W[t1 - 15] << 14)) ^ (W[t1 - 15] >>> 3);
        var s1 = ((W[t1 - 2] >>> 17) | (W[t1 - 2] << 15)) ^ ((W[t1 - 2] >>> 19) | (W[t1 - 2] << 13)) ^ (W[t1 - 2] >>> 10);
        W[t1] = (W[t1 - 16] + s0 + W[t1 - 7] + s1) >>> 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (var r = 0; r < 64; r++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ ((~e) & g);
        var temp1 = (h + S1 + ch + K[r] + W[r]) >>> 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H.map(function (v) { return v.toString(16).padStart(8, '0'); }).join('');
  }

  function derivePinHash(pin, saltBytes) {
    var cleanPin = String(pin || '').trim();
    var salt = saltBytes instanceof Uint8Array ? saltBytes : randomSaltBytes(16);
    var saltHex = bytesToHex(salt);

    try {
      if (global.crypto && global.crypto.subtle && typeof global.crypto.subtle.importKey === 'function') {
        return global.crypto.subtle.importKey(
          'raw',
          utf8Encode(cleanPin),
          { name: 'PBKDF2' },
          false,
          ['deriveBits']
        ).then(function (keyMat) {
          return global.crypto.subtle.deriveBits(
            { name: 'PBKDF2', salt: salt, iterations: 100000, hash: 'SHA-256' },
            keyMat,
            256
          );
        }).then(function (bits) {
          return {
            algo: 'pbkdf2-sha256-100k',
            saltHex: saltHex,
            hashHex: bytesToHex(new Uint8Array(bits))
          };
        });
      }
    } catch (_) {}

    // Stretched salted SHA-256 fallback for environments without SubtleCrypto
    var acc = saltHex + ':' + cleanPin;
    for (var i = 0; i < 64; i++) {
      acc = sha256FallbackHex(acc + ':' + saltHex + ':' + i);
    }
    return Promise.resolve({
      algo: 'sha256-salted-fallback',
      saltHex: saltHex,
      hashHex: acc
    });
  }

  function readLocalPinRecord() {
    try {
      if (global.localStorage) {
        var raw = global.localStorage.getItem(PIN_LOCAL_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.saltHex && parsed.hashHex) return parsed;
        }
      }
    } catch (_) {}
    return null;
  }

  function writeLocalPinRecord(rec) {
    try {
      if (global.localStorage) {
        if (!rec) global.localStorage.removeItem(PIN_LOCAL_KEY);
        else global.localStorage.setItem(PIN_LOCAL_KEY, JSON.stringify(rec));
      }
    } catch (_) {}
  }

  function isSessionUnlocked() {
    if (pinUnlockedMemory) return true;
    try {
      if (global.sessionStorage && global.sessionStorage.getItem(PIN_SESSION_KEY) === '1') {
        pinUnlockedMemory = true;
        return true;
      }
    } catch (_) {}
    return false;
  }

  function setSessionUnlocked(flag) {
    pinUnlockedMemory = Boolean(flag);
    try {
      if (global.sessionStorage) {
        if (flag) global.sessionStorage.setItem(PIN_SESSION_KEY, '1');
        else global.sessionStorage.removeItem(PIN_SESSION_KEY);
      }
    } catch (_) {}
  }

  function pinApiFetch(path, opts) {
    if (global.AEAuth && typeof global.AEAuth.apiFetch === 'function') {
      return global.AEAuth.apiFetch(path, Object.assign({ skipLockout: true, timeoutMs: 5000 }, opts || {}))
        .catch(function () { return { ok: false, status: 0, data: null, error: 'network_error' }; });
    }
    if (typeof global.fetch !== 'function' || (global.location && global.location.protocol === 'file:')) {
      return Promise.resolve({ ok: false, status: 0, data: null, error: 'offline' });
    }
    var o = opts || {};
    var method = String(o.method || 'GET').toUpperCase();
    var headers = { Accept: 'application/json' };
    if (method !== 'GET' && method !== 'HEAD') {
      headers['X-AE-CSRF'] = '1';
      if (o.body !== undefined) headers['Content-Type'] = 'application/json';
    }
    return global.fetch(path, {
      method: method,
      headers: headers,
      credentials: 'same-origin',
      body: o.body !== undefined && method !== 'GET' ? JSON.stringify(o.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        return { ok: res.ok, status: res.status, data: data, error: res.ok ? null : ((data && data.error) || ('http_' + res.status)) };
      });
    }).catch(function () {
      return { ok: false, status: 0, data: null, error: 'network_error' };
    });
  }

  var AEPinLock = {
    isValidPin: function (pin) {
      return /^\d{4}$/.test(String(pin || '').trim());
    },

    isUnlocked: isSessionUnlocked,

    lock: function () {
      setSessionUnlocked(false);
    },

    getStatus: function () {
      var localRec = readLocalPinRecord();
      return pinApiFetch('/api/profile/pin', { method: 'GET' }).then(function (res) {
        if (res && res.ok && res.data) {
          var enabled = Boolean(res.data.enabled || res.data.hasPin || res.data.pinSet);
          return {
            enabled: enabled,
            isTemporary: Boolean(res.data.isTemporary || res.data.temporary),
            source: 'server',
            hasLocalFallback: Boolean(localRec)
          };
        }
        return {
          enabled: Boolean(localRec),
          isTemporary: false,
          source: localRec ? 'local' : 'none',
          hasLocalFallback: Boolean(localRec)
        };
      });
    },

    setPin: function (newPin, currentPin) {
      var cleanNew = String(newPin || '').trim();
      var cleanCur = currentPin != null ? String(currentPin).trim() : '';
      if (!/^\d{4}$/.test(cleanNew)) {
        return Promise.resolve({ ok: false, error: t('Please enter a valid 4-digit PIN.', 'براہِ کرم درست 4 ہندسوں کا پن درج کریں۔') });
      }

      var saveLocal = function () {
        return derivePinHash(cleanNew, randomSaltBytes(16)).then(function (hashObj) {
          writeLocalPinRecord(Object.assign({}, hashObj, { updatedAt: Date.now() }));
          setSessionUnlocked(true);
          return true;
        });
      };

      var verifyLocalIfNeeded = function () {
        var existing = readLocalPinRecord();
        if (!existing || !cleanCur) return Promise.resolve(!existing);
        return derivePinHash(cleanCur, hexToBytes(existing.saltHex)).then(function (derived) {
          return constantTimeEq(derived.hashHex, existing.hashHex);
        });
      };

      return pinApiFetch('/api/profile/pin', {
        method: 'PUT',
        body: cleanCur ? { pin: cleanNew, currentPin: cleanCur } : { pin: cleanNew }
      }).then(function (res) {
        if (res && res.ok) {
          return saveLocal().then(function () {
            return { ok: true, source: 'server' };
          });
        }
        if (res && (res.status === 400 || res.status === 401 || res.status === 403)) {
          return {
            ok: false,
            error: (res.data && (res.data.message || res.data.error)) || t('Current PIN did not match.', 'موجودہ پن درست نہیں ہے۔')
          };
        }
        // Offline / backend unreachable fallback
        return verifyLocalIfNeeded().then(function (allowed) {
          if (!allowed) {
            return { ok: false, error: t('Current PIN did not match.', 'موجودہ پن درست نہیں ہے۔') };
          }
          return saveLocal().then(function () {
            return { ok: true, source: 'local' };
          });
        });
      });
    },

    removePin: function (currentPin) {
      var cleanCur = String(currentPin || '').trim();
      var localRec = readLocalPinRecord();

      return pinApiFetch('/api/profile/pin', {
        method: 'DELETE',
        body: cleanCur ? { currentPin: cleanCur, pin: cleanCur } : {}
      }).then(function (res) {
        if (res && res.ok) {
          writeLocalPinRecord(null);
          setSessionUnlocked(true);
          return { ok: true, source: 'server' };
        }
        if (res && (res.status === 400 || res.status === 401 || res.status === 403)) {
          return {
            ok: false,
            error: (res.data && (res.data.message || res.data.error)) || t('Incorrect current PIN.', 'موجودہ پن غلط ہے۔')
          };
        }
        if (!localRec) {
          writeLocalPinRecord(null);
          setSessionUnlocked(true);
          return { ok: true, source: 'local' };
        }
        return derivePinHash(cleanCur, hexToBytes(localRec.saltHex)).then(function (derived) {
          if (!constantTimeEq(derived.hashHex, localRec.hashHex)) {
            return { ok: false, error: t('Incorrect current PIN.', 'موجودہ پن غلط ہے۔') };
          }
          writeLocalPinRecord(null);
          setSessionUnlocked(true);
          return { ok: true, source: 'local' };
        });
      });
    },

    verifyPin: function (pin) {
      var clean = String(pin || '').trim();
      if (!/^\d{4}$/.test(clean)) {
        return Promise.resolve({ ok: false, error: t('Enter all 4 digits.', 'تمام 4 ہندسے درج کریں۔') });
      }
      var localRec = readLocalPinRecord();

      return pinApiFetch('/api/profile/pin/verify', {
        method: 'POST',
        body: { pin: clean }
      }).then(function (res) {
        if (res && res.ok && (!res.data || res.data.verified !== false)) {
          // Refresh local PBKDF2 cache so offline unlock works seamlessly too
          derivePinHash(clean, randomSaltBytes(16)).then(function (h) {
            writeLocalPinRecord(Object.assign({}, h, { updatedAt: Date.now() }));
          }).catch(function () {});
          setSessionUnlocked(true);
          return {
            ok: true,
            source: 'server',
            isTemporary: Boolean(res.data && (res.data.isTemporary || res.data.temporary))
          };
        }
        if (res && (res.status === 401 || res.status === 403 || (res.data && res.data.verified === false))) {
          return { ok: false, error: t('Incorrect PIN. Please try again.', 'غلط پن۔ براہِ کرم دوبارہ کوشش کریں۔') };
        }
        if (localRec) {
          return derivePinHash(clean, hexToBytes(localRec.saltHex)).then(function (derived) {
            if (constantTimeEq(derived.hashHex, localRec.hashHex)) {
              setSessionUnlocked(true);
              return { ok: true, source: 'local' };
            }
            return { ok: false, error: t('Incorrect PIN. Please try again.', 'غلط پن۔ براہِ کرم دوبارہ کوشش کریں۔') };
          });
        }
        return { ok: false, error: t('Could not verify PIN right now.', 'ابھی پن کی تصدیق نہیں ہو سکی۔') };
      });
    },

    forgotPinEmail: function () {
      return pinApiFetch('/api/profile/pin/forgot', {
        method: 'POST',
        body: {}
      }).then(function (res) {
        if (res && res.ok) {
          return {
            ok: true,
            message: (res.data && res.data.message) || t(
              'A temporary 4-digit PIN has been emailed to your registered email address. Use it to unlock and reset your PIN.',
              'آپ کے رجسٹرڈ ای میل پر عارضی 4 ہندسوں کا پن بھیج دیا گیا ہے۔ اس سے کھول کر اپنا نیا پن سیٹ کر لیں۔'
            )
          };
        }
        return {
          ok: false,
          error: (res && res.data && (res.data.message || res.data.error)) || t(
            'Could not send temporary PIN email while offline or signed out. Connect online and try again.',
            'آف لائن ہونے یا سائن آؤٹ ہونے کی وجہ سے عارضی پن ای میل نہیں ہو سکا۔ انٹرنیٹ سے منسلک ہو کر دوبارہ کوشش کریں۔'
          )
        };
      });
    }
  };

  // =========================================================================
  // 8. PERSONAL DIARY VIEW ('personal-diary')
  // =========================================================================

  function renderPersonalDiary(root) {
    ensureDiaryCss();
    var AE = getAE();
    if (AE && typeof AE.setTopbar === 'function') {
      AE.setTopbar({
        title: t('My Personal Diary', 'میری ذاتی ڈائری'),
        productKey: 'diary',
        showSearch: false
      });
    }

    var destroyed = false;
    var activeBlobUrls = [];
    var entries = [];
    var attachmentsByEntry = Object.create(null);
    var storageInfo = { usage: 0, quota: 0, supported: false };
    var pinStatus = { enabled: false, isTemporary: false, source: 'none' };

    var activeCat = 'all';
    var searchQuery = '';
    var composerOpen = false;
    var editingId = null;
    var draftCat = 'hazrath_msg';
    var draftTitle = '';
    var draftBody = '';
    var draftDate = todayKey();
    var draftPinned = false;
    var pendingAttachments = []; // Newly added files before saving an entry

    // Voice recorder state
    var mediaRecorder = null;
    var mediaStream = null;
    var recordedChunks = [];
    var recordStartMs = 0;
    var recordTimer = null;
    var isRecording = false;
    var recordingCancelled = false;

    // PIN keypad state
    var pinDigits = '';
    var pinFeedback = '';
    var pinFeedbackOk = false;
    var pinErrorShake = false;

    function trackBlobUrl(blob) {
      if (!global.URL || typeof global.URL.createObjectURL !== 'function' || !blob) return '';
      var url = global.URL.createObjectURL(blob);
      activeBlobUrls.push(url);
      return url;
    }

    function revokeAllBlobUrls() {
      while (activeBlobUrls.length) {
        var u = activeBlobUrls.pop();
        try {
          if (global.URL && typeof global.URL.revokeObjectURL === 'function') {
            global.URL.revokeObjectURL(u);
          }
        } catch (_) {}
      }
    }

    function stopRecordingHardware() {
      if (recordTimer) {
        clearInterval(recordTimer);
        recordTimer = null;
      }
      if (mediaRecorder) {
        try {
          if (mediaRecorder.state !== 'inactive') mediaRecorder.stop();
        } catch (_) {}
        mediaRecorder = null;
      }
      if (mediaStream) {
        try {
          mediaStream.getTracks().forEach(function (tr) { tr.stop(); });
        } catch (_) {}
        mediaStream = null;
      }
      isRecording = false;
    }

    function closeModalOverlay() {
      var ov = global.document && global.document.getElementById('ae-dy-modal-overlay');
      if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    }

    function openModalDialog(titleTxt, bodyHtml, onMount) {
      closeModalOverlay();
      if (!global.document || !global.document.body) return;
      var ov = global.document.createElement('div');
      ov.id = 'ae-dy-modal-overlay';
      ov.className = 'ae-dy-modal-overlay';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.innerHTML =
        '<div class="ae-dy-modal">' +
          '<div class="ae-dy-modal-head">' +
            '<h2 class="ae-dy-modal-title' + urCls() + '">' + esc(titleTxt) + '</h2>' +
            '<button type="button" class="ae-dy-btn ae-dy-btn-ghost" data-dy-close-modal="1" aria-label="' + esc(t('Close', 'بند کریں')) + '">' + ico('close', 20) + '</button>' +
          '</div>' +
          '<div class="ae-dy-modal-body">' + bodyHtml + '</div>' +
        '</div>';
      ov.addEventListener('click', function (ev) {
        if (ev.target === ov || ev.target.closest('[data-dy-close-modal]')) {
          closeModalOverlay();
        }
      });
      global.document.body.appendChild(ov);
      if (typeof onMount === 'function') onMount(ov);
    }

    function refreshAllData() {
      return ensureReady().then(function () {
        return Promise.all([
          listEntries({}),
          listAttachments(null),
          getStorageEstimate(),
          AEPinLock.getStatus()
        ]);
      }).then(function (res) {
        if (destroyed) return;
        entries = res[0] || [];
        var allAtts = res[1] || [];
        var grouped = Object.create(null);
        for (var i = 0; i < allAtts.length; i++) {
          var a = allAtts[i];
          if (!grouped[a.entryId]) grouped[a.entryId] = [];
          grouped[a.entryId].push(a);
        }
        attachmentsByEntry = grouped;
        storageInfo = res[2] || { usage: 0, quota: 0, supported: false };
        pinStatus = res[3] || { enabled: false };
        paint();
      });
    }

    function openImageLightbox(att) {
      if (!att || !att.blob) return;
      var url = trackBlobUrl(att.blob);
      var html =
        '<img class="ae-dy-lightbox-img" src="' + esc(url) + '" alt="' + esc(att.name || 'Image') + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;">' +
          '<span class="ae-dy-pdf-size">' + esc(att.name || '') + ' (' + esc(formatBytes(att.size)) + ')</span>' +
          '<a class="ae-dy-btn ae-dy-btn-primary' + urCls() + '" href="' + esc(url) + '" download="' + esc(sanitizeFilename(att.name, att.ext)) + '">' +
            ico('download', 16) + '<span>' + esc(t('Download', 'ڈاؤن لوڈ')) + '</span>' +
          '</a>' +
        '</div>';
      openModalDialog(t('Image Preview', 'تصویر کا منظر'), html);
    }

    function openPdfSafely(att) {
      if (!att || !att.blob) return;
      var url = global.URL.createObjectURL(att.blob);
      var opened = null;
      try {
        opened = global.open(url, '_blank', 'noopener,noreferrer');
      } catch (_) {}
      if (!opened) {
        triggerFileDownload(att.blob, sanitizeFilename(att.name, 'pdf'));
        toast('PDF downloaded to your device.', 'پی ڈی ایف آپ کی ڈیوائس پر ڈاؤن لوڈ ہو گئی۔');
      }
      setTimeout(function () {
        try { global.URL.revokeObjectURL(url); } catch (_) {}
      }, 60000);
    }

    function triggerFileDownload(blob, filename) {
      if (!global.URL || !global.document) return;
      var url = global.URL.createObjectURL(blob);
      var a = global.document.createElement('a');
      a.href = url;
      a.download = filename;
      a.rel = 'noopener';
      a.style.position = 'fixed';
      a.style.top = '-9999px';
      (global.document.body || global.document.documentElement).appendChild(a);
      try { a.click(); } finally {
        if (a.parentNode) a.parentNode.removeChild(a);
        setTimeout(function () {
          try { global.URL.revokeObjectURL(url); } catch (_) {}
        }, 15000);
      }
    }

    function openPinSettingsModal() {
      var hasPin = Boolean(pinStatus && pinStatus.enabled);
      var html = hasPin
        ? (
          '<div style="display:flex;flex-direction:column;gap:12px;">' +
            '<p class="ae-muted' + urCls() + '" style="margin:0;">' + esc(t(
              'Your Personal Diary is protected with a 4-digit privacy PIN.',
              'آپ کی ذاتی ڈائری 4 ہندسوں کے نجی پن سے محفوظ ہے۔'
            )) + '</p>' +
            '<button type="button" class="ae-dy-btn ae-dy-btn-primary' + urCls() + '" id="ae-pin-act-lock">' + ico('lock', 17) + '<span>' + esc(t('Lock Diary Now', 'ڈائری ابھی لاک کریں')) + '</span></button>' +
            '<button type="button" class="ae-dy-btn' + urCls() + '" id="ae-pin-act-reset">' + ico('shield', 17) + '<span>' + esc(t('Reset PIN', 'پن تبدیل کریں')) + '</span></button>' +
            '<button type="button" class="ae-dy-btn' + urCls() + '" id="ae-pin-act-forgot">' + ico('external', 17) + '<span>' + esc(t('Forgot PIN? Email Temporary PIN', 'پن بھول گئے؟ عارضی پن ای میل کریں')) + '</span></button>' +
            '<button type="button" class="ae-dy-btn ae-dy-btn-danger' + urCls() + '" id="ae-pin-act-remove">' + ico('unlock', 17) + '<span>' + esc(t('Remove PIN', 'پن ہٹائیں')) + '</span></button>' +
          '</div>'
        )
        : (
          '<form id="ae-pin-set-form" style="display:flex;flex-direction:column;gap:10px;" autocomplete="off">' +
            '<p class="ae-muted' + urCls() + '" style="margin:0;">' + esc(t(
              'Protect your private Khaifiyat, Hazrath DB messages, and voice notes with a 4-digit PIN.',
              'اپنی نجی کیفیت، حضرت دامت برکاتہم کے پیغامات اور صوتی نوٹس کو 4 ہندسوں کے پن سے محفوظ کریں۔'
            )) + '</p>' +
            '<div class="ae-dy-field">' +
              '<label class="ae-dy-label' + urCls() + '" for="ae-pin-new-1">' + esc(t('New 4-Digit PIN', 'نیا 4 ہندسوں کا پن')) + '</label>' +
              '<input id="ae-pin-new-1" class="ae-dy-input" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required placeholder="0000">' +
            '</div>' +
            '<div class="ae-dy-field">' +
              '<label class="ae-dy-label' + urCls() + '" for="ae-pin-new-2">' + esc(t('Confirm 4-Digit PIN', 'پن کی تصدیق کریں')) + '</label>' +
              '<input id="ae-pin-new-2" class="ae-dy-input" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required placeholder="0000">' +
            '</div>' +
            '<div id="ae-pin-form-err" class="ae-pin-msg" role="alert"></div>' +
            '<button type="submit" class="ae-dy-btn ae-dy-btn-primary' + urCls() + '">' + ico('lock', 17) + '<span>' + esc(t('Save PIN Lock', 'پن لاک محفوظ کریں')) + '</span></button>' +
          '</form>'
        );

      openModalDialog(t('Diary PIN Protection', 'ڈائری پن تحفظ'), html, function (ov) {
        if (!hasPin) {
          var form = ov.querySelector('#ae-pin-set-form');
          var errEl = ov.querySelector('#ae-pin-form-err');
          if (form) {
            form.addEventListener('submit', function (ev) {
              ev.preventDefault();
              var p1 = String((ov.querySelector('#ae-pin-new-1') || {}).value || '').trim();
              var p2 = String((ov.querySelector('#ae-pin-new-2') || {}).value || '').trim();
              if (!AEPinLock.isValidPin(p1)) {
                if (errEl) errEl.textContent = t('PIN must be exactly 4 digits.', 'پن بالکل 4 ہندسوں کا ہونا چاہیے۔');
                return;
              }
              if (p1 !== p2) {
                if (errEl) errEl.textContent = t('PINs do not match.', 'دونوں پن آپس میں مطابقت نہیں رکھتے۔');
                return;
              }
              AEPinLock.setPin(p1).then(function (r) {
                if (r && r.ok) {
                  closeModalOverlay();
                  toast('Diary PIN enabled.', 'ڈائری پن فعال ہو گیا۔');
                  refreshAllData();
                } else if (errEl) {
                  errEl.textContent = (r && r.error) || t('Could not save PIN.', 'پن محفوظ نہیں ہو سکا۔');
                }
              });
            });
          }
          return;
        }

        var lockBtn = ov.querySelector('#ae-pin-act-lock');
        var resetBtn = ov.querySelector('#ae-pin-act-reset');
        var forgotBtn = ov.querySelector('#ae-pin-act-forgot');
        var remBtn = ov.querySelector('#ae-pin-act-remove');

        if (lockBtn) {
          lockBtn.addEventListener('click', function () {
            AEPinLock.lock();
            pinDigits = '';
            pinFeedback = '';
            closeModalOverlay();
            paint();
          });
        }
        if (resetBtn) {
          resetBtn.addEventListener('click', function () {
            openResetPinModal();
          });
        }
        if (forgotBtn) {
          forgotBtn.addEventListener('click', function () {
            AEPinLock.forgotPinEmail().then(function (r) {
              closeModalOverlay();
              toast(r.ok ? r.message : r.error);
            });
          });
        }
        if (remBtn) {
          remBtn.addEventListener('click', function () {
            openRemovePinModal();
          });
        }
      });
    }

    function openResetPinModal() {
      var html =
        '<form id="ae-pin-reset-form" style="display:flex;flex-direction:column;gap:10px;" autocomplete="off">' +
          '<div class="ae-dy-field">' +
            '<label class="ae-dy-label' + urCls() + '" for="ae-pin-cur">' + esc(t('Current or Temporary PIN', 'موجودہ یا عارضی پن')) + '</label>' +
            '<input id="ae-pin-cur" class="ae-dy-input" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required placeholder="0000">' +
          '</div>' +
          '<div class="ae-dy-field">' +
            '<label class="ae-dy-label' + urCls() + '" for="ae-pin-rst-1">' + esc(t('New 4-Digit PIN', 'نیا 4 ہندسوں کا پن')) + '</label>' +
            '<input id="ae-pin-rst-1" class="ae-dy-input" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required placeholder="0000">' +
          '</div>' +
          '<div class="ae-dy-field">' +
            '<label class="ae-dy-label' + urCls() + '" for="ae-pin-rst-2">' + esc(t('Confirm New PIN', 'نئے پن کی تصدیق')) + '</label>' +
            '<input id="ae-pin-rst-2" class="ae-dy-input" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required placeholder="0000">' +
          '</div>' +
          '<div id="ae-pin-rst-err" class="ae-pin-msg" role="alert"></div>' +
          '<button type="submit" class="ae-dy-btn ae-dy-btn-primary' + urCls() + '">' + esc(t('Update PIN', 'پن اپ ڈیٹ کریں')) + '</button>' +
        '</form>';
      openModalDialog(t('Reset Diary PIN', 'ڈائری پن تبدیل کریں'), html, function (ov) {
        var form = ov.querySelector('#ae-pin-reset-form');
        var errEl = ov.querySelector('#ae-pin-rst-err');
        if (!form) return;
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var cur = String((ov.querySelector('#ae-pin-cur') || {}).value || '').trim();
          var p1 = String((ov.querySelector('#ae-pin-rst-1') || {}).value || '').trim();
          var p2 = String((ov.querySelector('#ae-pin-rst-2') || {}).value || '').trim();
          if (!AEPinLock.isValidPin(cur) || !AEPinLock.isValidPin(p1)) {
            if (errEl) errEl.textContent = t('All PIN fields must be 4 digits.', 'تمام پن 4 ہندسوں کے ہونے چاہئیں۔');
            return;
          }
          if (p1 !== p2) {
            if (errEl) errEl.textContent = t('New PINs do not match.', 'نئے پن آپس میں مطابقت نہیں رکھتے۔');
            return;
          }
          AEPinLock.setPin(p1, cur).then(function (r) {
            if (r && r.ok) {
              closeModalOverlay();
              toast('PIN updated successfully.', 'پن کامیابی سے تبدیل ہو گیا۔');
              refreshAllData();
            } else if (errEl) {
              errEl.textContent = (r && r.error) || t('Could not reset PIN.', 'پن تبدیل نہیں ہو سکا۔');
            }
          });
        });
      });
    }

    function openRemovePinModal() {
      var html =
        '<form id="ae-pin-rem-form" style="display:flex;flex-direction:column;gap:10px;" autocomplete="off">' +
          '<div class="ae-dy-field">' +
            '<label class="ae-dy-label' + urCls() + '" for="ae-pin-rem-cur">' + esc(t('Enter Current PIN to Remove Lock', 'لاک ہٹانے کے لیے موجودہ پن درج کریں')) + '</label>' +
            '<input id="ae-pin-rem-cur" class="ae-dy-input" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required placeholder="0000">' +
          '</div>' +
          '<div id="ae-pin-rem-err" class="ae-pin-msg" role="alert"></div>' +
          '<button type="submit" class="ae-dy-btn ae-dy-btn-danger' + urCls() + '">' + esc(t('Remove PIN Lock', 'پن لاک ہٹائیں')) + '</button>' +
        '</form>';
      openModalDialog(t('Remove Diary PIN', 'ڈائری پن ہٹائیں'), html, function (ov) {
        var form = ov.querySelector('#ae-pin-rem-form');
        var errEl = ov.querySelector('#ae-pin-rem-err');
        if (!form) return;
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var cur = String((ov.querySelector('#ae-pin-rem-cur') || {}).value || '').trim();
          AEPinLock.removePin(cur).then(function (r) {
            if (r && r.ok) {
              closeModalOverlay();
              toast('PIN lock removed.', 'پن لاک ہٹا دیا گیا۔');
              refreshAllData();
            } else if (errEl) {
              errEl.textContent = (r && r.error) || t('Incorrect PIN.', 'غلط پن۔');
            }
          });
        });
      });
    }

    function openBackupRestoreModal() {
      var html =
        '<div style="display:flex;flex-direction:column;gap:12px;">' +
          '<p class="ae-muted' + urCls() + '" style="margin:0;font-size:0.86rem;">' + esc(t(
            'Export your entire diary including notes, voice memos, screenshots, and PDFs as a single offline .zip backup archive.',
            'اپنی پوری ڈائری بشمول تحریری نوٹس، صوتی پیغامات، تصاویر اور پی ڈی ایف کو ایک آف لائن زپ فائل میں محفوظ کریں۔'
          )) + '</p>' +
          '<button type="button" class="ae-dy-btn ae-dy-btn-primary' + urCls() + '" id="ae-dy-do-export">' +
            ico('download', 17) + '<span>' + esc(t('Download Full .zip Backup', 'مکمل زپ بیک اپ ڈاؤن لوڈ کریں')) + '</span>' +
          '</button>' +
          '<hr style="border:0;border-top:1px solid var(--border);margin:4px 0;">' +
          '<div class="ae-dy-field">' +
            '<label class="ae-dy-label' + urCls() + '" for="ae-dy-restore-mode">' + esc(t('Restore Mode', 'بحالی کا طریقہ')) + '</label>' +
            '<select id="ae-dy-restore-mode" class="ae-dy-select">' +
              '<option value="merge">' + esc(t('Merge with existing entries (Recommended)', 'موجودہ نوٹس میں شامل کریں (تجویز کردہ)')) + '</option>' +
              '<option value="replace">' + esc(t('Replace all current entries', 'تمام موجودہ نوٹس تبدیل کریں')) + '</option>' +
            '</select>' +
          '</div>' +
          '<div class="ae-dy-field">' +
            '<label class="ae-dy-label' + urCls() + '" for="ae-dy-restore-file">' + esc(t('Select Diary Backup (.zip)', 'ڈائری بیک اپ زپ فائل منتخب کریں')) + '</label>' +
            '<input id="ae-dy-restore-file" class="ae-dy-input" type="file" accept=".zip,application/zip">' +
          '</div>' +
          '<div id="ae-dy-bk-status" style="font-size:0.83rem;color:var(--text-muted);min-height:1.2em;"></div>' +
          '<button type="button" class="ae-dy-btn ae-dy-btn-gold' + urCls() + '" id="ae-dy-do-restore">' +
            ico('upload', 17) + '<span>' + esc(t('Restore from .zip Archive', 'زپ فائل سے بحال کریں')) + '</span>' +
          '</button>' +
        '</div>';

      openModalDialog(t('Diary Backup & Restore (.zip)', 'ڈائری بیک اپ اور بحالی'), html, function (ov) {
        var expBtn = ov.querySelector('#ae-dy-do-export');
        var rstBtn = ov.querySelector('#ae-dy-do-restore');
        var statusEl = ov.querySelector('#ae-dy-bk-status');

        if (expBtn) {
          expBtn.addEventListener('click', function () {
            expBtn.disabled = true;
            if (statusEl) statusEl.textContent = t('Building .zip archive...', 'زپ فائل تیار ہو رہی ہے...');
            exportBackupZip().then(function (res) {
              triggerFileDownload(res.blob, res.filename);
              if (statusEl) {
                statusEl.textContent = t(
                  'Exported ' + res.entryCount + ' entries and ' + res.attachmentCount + ' attachments.',
                  res.entryCount + ' نوٹس اور ' + res.attachmentCount + ' فائلیں محفوظ ہو گئیں۔'
                );
              }
              toast('Diary .zip backup downloaded.', 'ڈائری زپ بیک اپ ڈاؤن لوڈ ہو گیا۔');
            }).catch(function (err) {
              if (statusEl) statusEl.textContent = err && err.message ? err.message : t('Export failed.', 'بیک اپ ناکام رہا۔');
            }).finally(function () {
              expBtn.disabled = false;
            });
          });
        }

        if (rstBtn) {
          rstBtn.addEventListener('click', function () {
            var fileInp = ov.querySelector('#ae-dy-restore-file');
            var modeSel = ov.querySelector('#ae-dy-restore-mode');
            var file = fileInp && fileInp.files && fileInp.files[0];
            if (!file) {
              if (statusEl) statusEl.textContent = t('Please choose a .zip backup file first.', 'براہِ کرم پہلے زپ بیک اپ فائل منتخب کریں۔');
              return;
            }
            var mode = modeSel ? modeSel.value : 'merge';
            if (mode === 'replace' && typeof global.confirm === 'function') {
              if (!global.confirm(t('Replace all current diary entries with this backup?', 'کیا آپ موجودہ تمام ڈائری نوٹس کو اس بیک اپ سے تبدیل کرنا چاہتے ہیں؟'))) {
                return;
              }
            }
            rstBtn.disabled = true;
            if (statusEl) statusEl.textContent = t('Validating & restoring backup...', 'بیک اپ کی جانچ اور بحالی جاری ہے...');
            restoreBackupZip(file, mode).then(function (res) {
              closeModalOverlay();
              toast(
                'Restored ' + res.importedEntries + ' entries and ' + res.importedAttachments + ' attachments.',
                res.importedEntries + ' نوٹس اور ' + res.importedAttachments + ' فائلیں بحال ہو گئیں۔'
              );
              refreshAllData();
            }).catch(function (err) {
              if (statusEl) statusEl.textContent = (err && err.message) || t('Restore failed.', 'بحالی ناکام رہی۔');
            }).finally(function () {
              rstBtn.disabled = false;
            });
          });
        }
      });
    }

    function openComposerForNew(preCat) {
      stopRecordingHardware();
      editingId = null;
      composerOpen = true;
      draftCat = preCat && CATEGORY_MAP[preCat] ? preCat : (activeCat !== 'all' ? activeCat : 'hazrath_msg');
      draftTitle = '';
      draftBody = '';
      draftDate = todayKey();
      draftPinned = false;
      pendingAttachments = [];
      paint();
    }

    function openComposerForEdit(entry) {
      stopRecordingHardware();
      editingId = entry.id;
      composerOpen = true;
      draftCat = entry.category || 'khaifiyat';
      draftTitle = entry.title || '';
      draftBody = entry.bodyText || '';
      draftDate = entry.dateKey || todayKey();
      draftPinned = Boolean(entry.pinned);
      pendingAttachments = [];
      paint();
    }

    function queueFileForComposer(file, expectedKind) {
      if (!file) return;
      if (fallbackMode) {
        toast('Media attachments are unavailable in strict private mode.', 'پرائیویٹ موڈ میں میڈیا فائلیں دستیاب نہیں ہیں۔');
        return;
      }
      readBlobBytes(file).then(function (u8) {
        var check = validateFileMagic(u8, file.type, file.name, expectedKind);
        if (!check.ok) {
          toast(check.error);
          return;
        }
        pendingAttachments.push({
          tempId: uid('tmp'),
          file: file,
          kind: check.kind,
          name: sanitizeFilename(file.name || (check.kind + '_' + Date.now() + '.' + check.ext), check.ext),
          size: u8.length,
          durationSec: 0
        });
        paint();
      }).catch(function (err) {
        toast((err && err.message) || t('Could not attach file.', 'فائل منسلک نہیں ہو سکی۔'));
      });
    }

    function startVoiceRecording() {
      if (fallbackMode) {
        toast('Voice recordings require IndexedDB storage.', 'صوتی ریکارڈنگ کے لیے IndexedDB درکار ہے۔');
        return;
      }
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function' || typeof global.MediaRecorder !== 'function') {
        toast('Voice recording is not supported on this browser.', 'اس براؤزر میں صوتی ریکارڈنگ دستیاب نہیں۔');
        return;
      }

      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (destroyed) {
          stream.getTracks().forEach(function (tr) { tr.stop(); });
          return;
        }
        mediaStream = stream;
        recordedChunks = [];
        recordingCancelled = false;

        var mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'];
        var chosenMime = '';
        for (var i = 0; i < mimeCandidates.length; i++) {
          try {
            if (typeof global.MediaRecorder.isTypeSupported === 'function' && global.MediaRecorder.isTypeSupported(mimeCandidates[i])) {
              chosenMime = mimeCandidates[i];
              break;
            }
          } catch (_) {}
        }

        var recOpts = { audioBitsPerSecond: 36000 };
        if (chosenMime) recOpts.mimeType = chosenMime;
        try {
          mediaRecorder = new global.MediaRecorder(stream, recOpts);
        } catch (_) {
          mediaRecorder = new global.MediaRecorder(stream);
        }

        mediaRecorder.ondataavailable = function (ev) {
          if (ev && ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
        };

        mediaRecorder.onstop = function () {
          var durSec = Math.max(1, Math.round((Date.now() - recordStartMs) / 1000));
          var chunksCopy = recordedChunks.slice();
          var mimeOut = (mediaRecorder && mediaRecorder.mimeType) || chosenMime || 'audio/webm';
          stopRecordingHardware();
          if (recordingCancelled || !chunksCopy.length || destroyed) {
            paint();
            return;
          }
          var extOut = mimeOut.indexOf('mp4') !== -1 ? 'm4a' : 'webm';
          var audioBlob = new Blob(chunksCopy, { type: mimeOut });
          pendingAttachments.push({
            tempId: uid('tmp'),
            file: audioBlob,
            kind: 'audio',
            mime: mimeOut,
            name: 'voice-memo-' + todayKey() + '.' + extOut,
            size: audioBlob.size,
            durationSec: durSec
          });
          toast('Voice note attached (' + formatElapsed(durSec) + ').', 'صوتی نوٹ منسلک ہو گیا۔');
          paint();
        };

        isRecording = true;
        recordStartMs = Date.now();
        mediaRecorder.start(500);
        paint();

        recordTimer = setInterval(function () {
          if (!isRecording) return;
          var elapsed = Math.floor((Date.now() - recordStartMs) / 1000);
          var timerEl = root && root.querySelector('#ae-dy-rec-clock');
          if (timerEl) timerEl.textContent = formatElapsed(elapsed) + ' / 15:00';
          if (elapsed >= MAX_RECORD_SECONDS) {
            toast('Reached 15-minute limit. Voice memo saved.', '15 منٹ کی حد مکمل ہو گئی، صوتی نوٹ محفوظ ہو گیا۔');
            try { if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop(); } catch (_) {}
          }
        }, 500);
      }).catch(function () {
        toast('Microphone permission denied or unavailable.', 'مائیکروفون کی اجازت نہیں ملی۔');
      });
    }

    function saveComposerEntry() {
      var titleVal = String(draftTitle || '').trim();
      var bodyVal = String(draftBody || '').trim();
      if (!titleVal && !bodyVal && !pendingAttachments.length) {
        toast('Please write a note or attach media before saving.', 'محفوظ کرنے سے پہلے تحریر لکھیں یا کوئی فائل منسلک کریں۔');
        return;
      }

      var savePromise = editingId
        ? updateEntry(editingId, {
            category: draftCat,
            title: titleVal,
            bodyText: bodyVal,
            dateKey: draftDate,
            pinned: draftPinned
          })
        : addEntry({
            category: draftCat,
            title: titleVal,
            bodyText: bodyVal,
            dateKey: draftDate,
            pinned: draftPinned
          });

      savePromise.then(function (savedEntry) {
        var queue = pendingAttachments.slice();
        var chain = Promise.resolve();
        var failedCount = 0;
        queue.forEach(function (item) {
          chain = chain.then(function () {
            return processAndSaveAttachment(savedEntry.id, item.file, item.kind, {
              name: item.name,
              mime: item.mime,
              durationSec: item.durationSec
            }).catch(function () {
              failedCount++;
            });
          });
        });
        return chain.then(function () {
          composerOpen = false;
          editingId = null;
          pendingAttachments = [];
          if (failedCount) {
            toast('Entry saved, but ' + failedCount + ' attachment(s) could not be stored.', 'نوٹ محفوظ ہو گیا، تاہم کچھ فائلیں محفوظ نہ ہو سکیں۔');
          } else {
            toast('Diary entry saved.', 'ڈائری نوٹ محفوظ ہو گیا۔');
          }
          return refreshAllData();
        });
      }).catch(function (err) {
        toast((err && err.message) || t('Could not save diary entry.', 'ڈائری نوٹ محفوظ نہیں ہو سکا۔'));
      });
    }

    function handlePinDigitInput(digit) {
      if (pinDigits.length >= 4) return;
      pinDigits += String(digit);
      pinFeedback = '';
      pinErrorShake = false;
      paint();
      if (pinDigits.length === 4) {
        var attempt = pinDigits;
        AEPinLock.verifyPin(attempt).then(function (res) {
          if (destroyed) return;
          if (res && res.ok) {
            pinDigits = '';
            pinFeedback = '';
            if (res.isTemporary) {
              toast('Unlocked with temporary PIN. Please set a new PIN.', 'عارضی پن سے کھل گیا، براہِ کرم نیا پن سیٹ کریں۔');
            }
            refreshAllData();
          } else {
            pinDigits = '';
            pinFeedback = (res && res.error) || t('Incorrect PIN.', 'غلط پن۔');
            pinFeedbackOk = false;
            pinErrorShake = true;
            paint();
          }
        });
      }
    }

    function renderPinLockView() {
      var dotsHtml = [0, 1, 2, 3].map(function (idx) {
        return '<span class="ae-pin-dot' + (idx < pinDigits.length ? ' is-filled' : '') + '"></span>';
      }).join('');

      root.innerHTML =
        '<div class="ae-dy-wrap">' +
          '<section class="ae-pin-gate" aria-label="' + esc(t('Personal Diary PIN Lock', 'ذاتی ڈائری پن لاک')) + '">' +
            '<div class="ae-pin-crest" aria-hidden="true">' + ico('lock', 28) + '</div>' +
            '<h1 class="ae-pin-title' + urCls() + '">' + esc(t('Personal Diary Locked', 'ذاتی ڈائری مقفل ہے')) + '</h1>' +
            '<p class="ae-pin-sub' + urCls() + '">' + esc(t('Enter your 4-digit privacy PIN to open your personal notes.', 'اپنے نجی نوٹس کھولنے کے لیے 4 ہندسوں کا پن درج کریں۔')) + '</p>' +
            '<div class="ae-pin-dots' + (pinErrorShake ? ' is-error' : '') + '" aria-live="polite">' + dotsHtml + '</div>' +
            '<div class="ae-pin-msg' + (pinFeedbackOk ? ' is-ok' : '') + urCls() + '" role="status">' + esc(pinFeedback) + '</div>' +
            '<div class="ae-pin-pad">' +
              ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(function (d) {
                return '<button type="button" class="ae-pin-key" data-pin-digit="' + d + '">' + d + '</button>';
              }).join('') +
              '<button type="button" class="ae-pin-key is-fn" data-pin-clear="1">' + esc(t('Clear', 'صاف')) + '</button>' +
              '<button type="button" class="ae-pin-key" data-pin-digit="0">0</button>' +
              '<button type="button" class="ae-pin-key is-fn" data-pin-back="1" aria-label="' + esc(t('Backspace', 'ہٹائیں')) + '">&#9003;</button>' +
            '</div>' +
            '<div class="ae-pin-links">' +
              '<button type="button" class="ae-dy-btn' + urCls() + '" id="ae-pin-gate-reset">' + ico('shield', 16) + '<span>' + esc(t('Reset PIN', 'پن تبدیل کریں')) + '</span></button>' +
              '<button type="button" class="ae-dy-btn ae-dy-btn-ghost' + urCls() + '" id="ae-pin-gate-forgot">' + esc(t('Forgot PIN? Email Temporary PIN', 'پن بھول گئے؟ عارضی پن ای میل کریں')) + '</button>' +
            '</div>' +
          '</section>' +
        '</div>';

      root.querySelectorAll('[data-pin-digit]').forEach(function (b) {
        b.addEventListener('click', function () {
          handlePinDigitInput(b.getAttribute('data-pin-digit'));
        });
      });
      var clrBtn = root.querySelector('[data-pin-clear]');
      if (clrBtn) {
        clrBtn.addEventListener('click', function () {
          pinDigits = '';
          pinFeedback = '';
          pinErrorShake = false;
          paint();
        });
      }
      var bkBtn = root.querySelector('[data-pin-back]');
      if (bkBtn) {
        bkBtn.addEventListener('click', function () {
          pinDigits = pinDigits.slice(0, -1);
          pinErrorShake = false;
          paint();
        });
      }
      var rstBtn = root.querySelector('#ae-pin-gate-reset');
      if (rstBtn) {
        rstBtn.addEventListener('click', function () { openResetPinModal(); });
      }
      var fgtBtn = root.querySelector('#ae-pin-gate-forgot');
      if (fgtBtn) {
        fgtBtn.addEventListener('click', function () {
          fgtBtn.disabled = true;
          AEPinLock.forgotPinEmail().then(function (res) {
            if (destroyed) return;
            pinFeedback = res.ok ? res.message : res.error;
            pinFeedbackOk = Boolean(res.ok);
            pinErrorShake = false;
            paint();
          });
        });
      }
    }

    function renderAttachmentsBlock(atts, allowDelete) {
      if (!atts || !atts.length) return '';
      var images = atts.filter(function (a) { return a.kind === 'image'; });
      var audios = atts.filter(function (a) { return a.kind === 'audio'; });
      var pdfs = atts.filter(function (a) { return a.kind === 'pdf'; });

      var html = '<div class="ae-dy-att-list">';
      if (images.length) {
        html += '<div class="ae-dy-att-images">' + images.map(function (im) {
          var url = trackBlobUrl(im.blob);
          return '<div class="ae-dy-thumb-card">' +
            '<button type="button" class="ae-dy-thumb-btn" data-dy-view-img="' + esc(im.id) + '" aria-label="' + esc(im.name || 'View image') + '">' +
              '<img class="ae-dy-thumb-img" src="' + esc(url) + '" alt="' + esc(im.name || '') + '" loading="lazy">' +
            '</button>' +
            (allowDelete ? '<button type="button" class="ae-dy-thumb-del" data-dy-del-att="' + esc(im.id) + '" aria-label="' + esc(t('Remove image', 'تصویر ہٹائیں')) + '">' + ico('close', 14) + '</button>' : '') +
          '</div>';
        }).join('') + '</div>';
      }

      if (audios.length) {
        html += audios.map(function (au) {
          var url = trackBlobUrl(au.blob);
          return '<div class="ae-dy-audio-row">' +
            '<audio controls preload="metadata" src="' + esc(url) + '"></audio>' +
            '<span class="ae-dy-pdf-size">' + esc(au.durationSec ? formatElapsed(au.durationSec) : formatBytes(au.size)) + '</span>' +
            (allowDelete ? '<button type="button" class="ae-dy-btn ae-dy-btn-danger" data-dy-del-att="' + esc(au.id) + '" aria-label="' + esc(t('Delete voice note', 'صوتی نوٹ حذف کریں')) + '">' + ico('trash', 15) + '</button>' : '') +
          '</div>';
        }).join('');
      }

      if (pdfs.length) {
        html += pdfs.map(function (pf) {
          return '<div class="ae-dy-pdf-row">' +
            '<div class="ae-dy-pdf-info">' +
              ico('pdf', 20) +
              '<div style="min-width:0;">' +
                '<div class="ae-dy-pdf-name">' + esc(pf.name || 'document.pdf') + '</div>' +
                '<div class="ae-dy-pdf-size">' + esc(formatBytes(pf.size)) + '</div>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="ae-dy-btn ae-dy-btn-primary' + urCls() + '" data-dy-open-pdf="' + esc(pf.id) + '">' + ico('external', 15) + '<span>' + esc(t('Open PDF', 'پی ڈی ایف کھولیں')) + '</span></button>' +
              '<button type="button" class="ae-dy-btn' + urCls() + '" data-dy-dl-pdf="' + esc(pf.id) + '">' + ico('download', 15) + '<span>' + esc(t('Download', 'ڈاؤن لوڈ')) + '</span></button>' +
              (allowDelete ? '<button type="button" class="ae-dy-btn ae-dy-btn-danger" data-dy-del-att="' + esc(pf.id) + '" aria-label="' + esc(t('Delete PDF', 'پی ڈی ایف حذف کریں')) + '">' + ico('trash', 15) + '</button>' : '') +
            '</div>' +
          '</div>';
        }).join('');
      }

      html += '</div>';
      return html;
    }

    function paint() {
      if (destroyed || !root) return;
      revokeAllBlobUrls();

      if (pinStatus && pinStatus.enabled && !AEPinLock.isUnlocked()) {
        renderPinLockView();
        return;
      }

      var countsByCat = Object.create(null);
      var totalAttCount = 0;
      for (var i = 0; i < entries.length; i++) {
        var c = entries[i].category || 'khaifiyat';
        countsByCat[c] = (countsByCat[c] || 0) + 1;
        totalAttCount += (attachmentsByEntry[entries[i].id] || []).length;
      }

      var qNorm = searchQuery ? normSearch(searchQuery) : '';
      var filtered = entries.filter(function (e) {
        if (activeCat !== 'all' && e.category !== activeCat) return false;
        if (qNorm) {
          var meta = CATEGORY_MAP[e.category];
          var hay = normSearch((e.title || '') + ' ' + (e.bodyText || '') + ' ' + (e.dateKey || '') + ' ' + (meta ? (meta.en + ' ' + meta.ur) : ''));
          if (hay.indexOf(qNorm) === -1) return false;
        }
        return true;
      });

      var pctUsed = (storageInfo.quota > 0) ? Math.min(100, Math.max(2, Math.round((storageInfo.usage / storageInfo.quota) * 100))) : 0;
      var storageLabel = storageInfo.supported && storageInfo.quota > 0
        ? t(
            'Device storage: ' + formatBytes(storageInfo.usage) + ' of ' + formatBytes(storageInfo.quota) + ' (' + entries.length + ' notes, ' + totalAttCount + ' files)',
            'ڈیوائس اسٹوریج: ' + formatBytes(storageInfo.usage) + ' / ' + formatBytes(storageInfo.quota) + ' (' + entries.length + ' نوٹس، ' + totalAttCount + ' فائلیں)'
          )
        : t(
            entries.length + ' private notes · ' + totalAttCount + ' media files stored locally',
            entries.length + ' نجی نوٹس · ' + totalAttCount + ' میڈیا فائلیں محفوظ'
          );

      var composerHtml = composerOpen
        ? (
          '<section class="ae-dy-card" id="ae-dy-composer">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<h2 style="margin:0;font-size:1.05rem;" class="' + urCls().trim() + '">' +
                esc(editingId ? t('Edit Diary Entry', 'ڈائری نوٹ میں ترمیم') : t('New Diary Entry', 'نیا ڈائری نوٹ')) +
              '</h2>' +
              '<button type="button" class="ae-dy-btn ae-dy-btn-ghost" id="ae-dy-cancel-comp">' + ico('close', 17) + '<span>' + esc(t('Cancel', 'منسوخ')) + '</span></button>' +
            '</div>' +

            '<div class="ae-dy-composer-grid">' +
              '<div class="ae-dy-field">' +
                '<label class="ae-dy-label' + urCls() + '" for="ae-dy-f-cat">' + esc(t('Category', 'زمرہ')) + '</label>' +
                '<select id="ae-dy-f-cat" class="ae-dy-select">' +
                  CATEGORIES.map(function (cat) {
                    return '<option value="' + esc(cat.id) + '"' + (draftCat === cat.id ? ' selected' : '') + '>' + esc(t(cat.en, cat.ur)) + '</option>';
                  }).join('') +
                '</select>' +
              '</div>' +
              '<div class="ae-dy-field">' +
                '<label class="ae-dy-label' + urCls() + '" for="ae-dy-f-date">' + esc(t('Date', 'تاریخ')) + '</label>' +
                '<input id="ae-dy-f-date" class="ae-dy-input" type="date" value="' + esc(draftDate) + '">' +
              '</div>' +
            '</div>' +

            '<div class="ae-dy-field">' +
              '<label class="ae-dy-label' + urCls() + '" for="ae-dy-f-title">' + esc(t('Title (Optional)', 'عنوان (اختیاری)')) + '</label>' +
              '<input id="ae-dy-f-title" class="ae-dy-input" type="text" maxlength="200" value="' + esc(draftTitle) + '" placeholder="' + esc(t('e.g. Sabaq instruction, Bayan point, or Mulaakhat note', 'مثلاً سبق کی ہدایت، بیان کا نکتہ یا ملاقات کا نوٹ')) + '">' +
            '</div>' +

            '<div class="ae-dy-field">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
                '<label class="ae-dy-label' + urCls() + '" for="ae-dy-f-body">' + esc(t('Note / Message (Paste text or screenshots directly)', 'تحریر / پیغام (متن یا اسکرین شاٹ براہِ راست پیسٹ کریں)')) + '</label>' +
                '<button type="button" class="ae-dy-btn' + urCls() + '" id="ae-dy-paste-btn">' + ico('paste', 15) + '<span>' + esc(t('Paste Text', 'متن پیسٹ کریں')) + '</span></button>' +
              '</div>' +
              '<textarea id="ae-dy-f-body" class="ae-dy-textarea" placeholder="' + esc(t('Write or paste Hazrath DB\'s message, Khaifiyat, or visit notes...', 'حضرت دامت برکاتہم کا پیغام، روزانہ کیفیت یا حاضری کے نوٹس لکھیں یا پیسٹ کریں...')) + '">' + esc(draftBody) + '</textarea>' +
            '</div>' +

            (isRecording
              ? '<div class="ae-dy-rec-banner">' +
                  '<div class="ae-dy-rec-status"><span class="ae-dy-rec-dot" aria-hidden="true"></span><span>' + esc(t('Recording', 'ریکارڈنگ جاری')) + '</span><span id="ae-dy-rec-clock">00:00 / 15:00</span></div>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                    '<button type="button" class="ae-dy-btn ae-dy-btn-primary' + urCls() + '" id="ae-dy-rec-stop">' + ico('stop', 15) + '<span>' + esc(t('Stop & Attach', 'روکیں اور منسلک کریں')) + '</span></button>' +
                    '<button type="button" class="ae-dy-btn ae-dy-btn-danger' + urCls() + '" id="ae-dy-rec-cancel">' + esc(t('Discard', 'منسوخ')) + '</button>' +
                  '</div>' +
                '</div>'
              : '<div class="ae-dy-media-bar">' +
                  '<button type="button" class="ae-dy-btn' + urCls() + '" id="ae-dy-rec-start"' + (fallbackMode ? ' disabled' : '') + '>' + ico('mic', 16) + '<span>' + esc(t('Record Voice', 'صوتی ریکارڈنگ')) + '</span></button>' +
                  '<button type="button" class="ae-dy-btn' + urCls() + '" id="ae-dy-pick-img"' + (fallbackMode ? ' disabled' : '') + '>' + ico('image', 16) + '<span>' + esc(t('Add Screenshot / Image', 'تصویر شامل کریں')) + '</span></button>' +
                  '<button type="button" class="ae-dy-btn' + urCls() + '" id="ae-dy-pick-pdf"' + (fallbackMode ? ' disabled' : '') + '>' + ico('pdf', 16) + '<span>' + esc(t('Attach PDF', 'پی ڈی ایف منسلک کریں')) + '</span></button>' +
                  '<input id="ae-dy-img-input" type="file" accept="image/png,image/jpeg,image/webp,image/*" hidden>' +
                  '<input id="ae-dy-pdf-input" type="file" accept="application/pdf" hidden>' +
                '</div>') +

            (pendingAttachments.length
              ? '<div class="ae-dy-att-list">' +
                  pendingAttachments.map(function (pa) {
                    return '<div class="ae-dy-pdf-row">' +
                      '<div class="ae-dy-pdf-info">' +
                        ico(pa.kind === 'audio' ? 'mic' : (pa.kind === 'pdf' ? 'pdf' : 'image'), 18) +
                        '<div style="min-width:0;"><div class="ae-dy-pdf-name">' + esc(pa.name) + '</div>' +
                        '<div class="ae-dy-pdf-size">' + esc(formatBytes(pa.size)) + (pa.durationSec ? (' · ' + formatElapsed(pa.durationSec)) : '') + '</div></div>' +
                      '</div>' +
                      '<button type="button" class="ae-dy-btn ae-dy-btn-danger" data-dy-rm-pending="' + esc(pa.tempId) + '" aria-label="' + esc(t('Remove', 'ہٹائیں')) + '">' + ico('close', 15) + '</button>' +
                    '</div>';
                  }).join('') +
                '</div>'
              : '') +

            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:6px;">' +
              '<label style="display:inline-flex;align-items:center;gap:8px;min-height:44px;cursor:pointer;font-size:0.86rem;font-weight:700;" class="' + urCls().trim() + '">' +
                '<input id="ae-dy-f-pin" type="checkbox"' + (draftPinned ? ' checked' : '') + ' style="width:19px;height:19px;">' +
                '<span>' + esc(t('Pin to top', 'اوپر پن کریں')) + '</span>' +
              '</label>' +
              '<button type="button" class="ae-dy-btn ae-dy-btn-primary' + urCls() + '" id="ae-dy-save-btn">' +
                ico('book', 16) + '<span>' + esc(editingId ? t('Save Changes', 'تبدیلیاں محفوظ کریں') : t('Save to Diary', 'ڈائری میں محفوظ کریں')) + '</span>' +
              '</button>' +
            '</div>' +
          '</section>'
        )
        : '';

      root.innerHTML =
        '<div class="ae-dy-wrap">' +
          '<section class="ae-dy-hero">' +
            '<div class="ae-dy-hero-top">' +
              '<div class="ae-dy-hero-copy">' +
                '<div class="ae-dy-eyebrow' + urCls() + '">' + esc(t('Private On-Device Spiritual Sanctuary', 'ذاتی اور محفوظ روحانی ڈائری')) + '</div>' +
                '<h1 class="ae-dy-hero-title' + urCls() + '">' + esc(t('My Personal Diary', 'میری ذاتی ڈائری')) + '</h1>' +
                '<p class="ae-dy-hero-sub' + urCls() + '">' + esc(t(
                  'Keep Hazrath DB messages, pre/post visit notes, daily Khaifiyat, Bayan notes, voice memos, screenshots, and PDFs privately on your device.',
                  'حضرت دامت برکاتہم کے پیغامات، حاضری و ملاقات کے نوٹس، روزانہ کیفیت، بیانات کے نکات، صوتی نوٹس اور فائلیں اپنی ڈیوائس پر محفوظ رکھیں۔'
                )) + '</p>' +
              '</div>' +
              '<div class="ae-dy-hero-actions">' +
                '<button type="button" class="ae-dy-hero-btn is-gold' + urCls() + '" id="ae-dy-new-btn">' + ico('plus', 17) + '<span>' + esc(t('New Note', 'نیا نوٹ')) + '</span></button>' +
                '<button type="button" class="ae-dy-hero-btn' + urCls() + '" id="ae-dy-pin-btn">' + ico(pinStatus.enabled ? 'lock' : 'unlock', 16) + '<span>' + esc(pinStatus.enabled ? t('PIN Lock', 'پن لاک') : t('Set PIN', 'پن سیٹ کریں')) + '</span></button>' +
                '<button type="button" class="ae-dy-hero-btn' + urCls() + '" id="ae-dy-backup-btn">' + ico('download', 16) + '<span>' + esc(t('Backup .zip', 'بیک اپ')) + '</span></button>' +
              '</div>' +
            '</div>' +
          '</section>' +

          (fallbackMode
            ? '<div class="ae-dy-notice' + urCls() + '">' + esc(t(
                'Private browsing mode detected: Text notes are active, while voice memos, screenshots, and PDF attachments require standard IndexedDB storage.',
                'پرائیویٹ براؤزنگ موڈ فعال ہے: تحریری نوٹس محفوظ ہو رہے ہیں، تاہم صوتی نوٹس، تصاویر اور پی ڈی ایف کے لیے عام براؤزر اسٹوریج درکار ہے۔'
              )) + '</div>'
            : '') +

          '<div class="ae-dy-storage-bar' + urCls() + '">' +
            '<span>' + esc(storageLabel) + '</span>' +
            (storageInfo.supported && storageInfo.quota > 0
              ? '<div class="ae-dy-storage-meter" aria-hidden="true"><div class="ae-dy-storage-fill" style="width:' + pctUsed + '%;"></div></div>'
              : '') +
          '</div>' +

          composerHtml +

          '<div class="ae-dy-toolbar">' +
            '<div class="ae-dy-search-row">' +
              '<div class="ae-dy-search-box">' +
                '<span class="ae-dy-search-ico" aria-hidden="true">' + ico('search', 18) + '</span>' +
                '<input id="ae-dy-search" class="ae-dy-search-input" type="search" value="' + esc(searchQuery) + '" aria-label="' + esc(t('Search diary notes', 'ڈائری نوٹس تلاش کریں')) + '" placeholder="' + esc(t('Search notes, Sabaq, Hazrath DB messages, dates...', 'نوٹس، سبق، پیغامات یا تاریخ تلاش کریں...')) + '">' +
              '</div>' +
            '</div>' +

            '<div class="ae-dy-chips" role="group" aria-label="' + esc(t('Diary categories', 'ڈائری کے زمرے')) + '">' +
              '<button type="button" class="ae-dy-chip' + (activeCat === 'all' ? ' is-active' : '') + urCls() + '" data-dy-cat="all" aria-pressed="' + (activeCat === 'all' ? 'true' : 'false') + '">' +
                '<span>' + esc(t('All Notes', 'تمام نوٹس')) + '</span><span class="ae-dy-chip-count">' + entries.length + '</span>' +
              '</button>' +
              CATEGORIES.map(function (cat) {
                var act = activeCat === cat.id;
                return '<button type="button" class="ae-dy-chip' + (act ? ' is-active' : '') + urCls() + '" data-dy-cat="' + esc(cat.id) + '" aria-pressed="' + (act ? 'true' : 'false') + '">' +
                  '<span>' + esc(t(cat.en, cat.ur)) + '</span><span class="ae-dy-chip-count">' + (countsByCat[cat.id] || 0) + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +

          '<div class="ae-dy-list" id="ae-dy-list">' +
            (filtered.length
              ? filtered.map(function (entry) {
                  var atts = attachmentsByEntry[entry.id] || [];
                  return (
                    '<article class="ae-dy-card' + (entry.pinned ? ' is-pinned' : '') + '" data-dy-entry="' + esc(entry.id) + '">' +
                      '<div class="ae-dy-entry-head">' +
                        '<div class="ae-dy-entry-meta">' +
                          '<span class="ae-dy-cat-badge' + urCls() + '">' + esc(getCategoryLabel(entry.category)) + '</span>' +
                          (entry.pinned ? '<span class="ae-dy-pin-badge">' + ico('pin', 13) + '<span>' + esc(t('Pinned', 'پن شدہ')) + '</span></span>' : '') +
                        '</div>' +
                        '<span class="ae-dy-date">' + esc(entry.dateKey || '') + ' · ' + esc(formatShortDate(entry.updatedAt || entry.createdAt)) + '</span>' +
                      '</div>' +
                      (entry.title ? '<h3 class="ae-dy-entry-title' + urCls() + '">' + esc(entry.title) + '</h3>' : '') +
                      (entry.bodyText ? '<p class="ae-dy-entry-body' + urCls() + '">' + esc(entry.bodyText) + '</p>' : '') +
                      renderAttachmentsBlock(atts, true) +
                      '<div class="ae-dy-entry-actions">' +
                        '<button type="button" class="ae-dy-btn' + urCls() + '" data-dy-pin="' + esc(entry.id) + '">' + ico('pin', 15) + '<span>' + esc(entry.pinned ? t('Unpin', 'ان پن') : t('Pin', 'پن کریں')) + '</span></button>' +
                        '<button type="button" class="ae-dy-btn' + urCls() + '" data-dy-copy="' + esc(entry.id) + '">' + ico('copy', 15) + '<span>' + esc(t('Copy', 'کاپی')) + '</span></button>' +
                        '<button type="button" class="ae-dy-btn' + urCls() + '" data-dy-edit="' + esc(entry.id) + '">' + ico('edit', 15) + '<span>' + esc(t('Edit', 'ترمیم')) + '</span></button>' +
                        '<button type="button" class="ae-dy-btn ae-dy-btn-danger' + urCls() + '" data-dy-del="' + esc(entry.id) + '">' + ico('trash', 15) + '<span>' + esc(t('Delete', 'حذف')) + '</span></button>' +
                      '</div>' +
                    '</article>'
                  );
                }).join('')
              : '<section class="ae-dy-card ae-dy-empty">' +
                  ico('book', 34) +
                  '<div style="font-weight:700;color:var(--text);" class="' + urCls().trim() + '">' + esc(t('No diary entries here yet', 'ابھی یہاں کوئی ڈائری نوٹ نہیں ہے')) + '</div>' +
                  '<div style="font-size:0.84rem;max-width:420px;" class="' + urCls().trim() + '">' + esc(t(
                    'Tap "New Note" to save Hazrath DB messages, pre/post visit instructions, Khaifiyat reflections, or voice memos.',
                    'حضرت دامت برکاتہم کے پیغامات، ملاقات کی ہدایات، کیفیت یا صوتی نوٹس محفوظ کرنے کے لیے "نیا نوٹ" پر ٹیپ کریں۔'
                  )) + '</div>' +
                  '<button type="button" class="ae-dy-btn ae-dy-btn-primary' + urCls() + '" id="ae-dy-empty-add">' + ico('plus', 16) + '<span>' + esc(t('Create First Entry', 'پہلا نوٹ لکھیں')) + '</span></button>' +
                '</section>') +
          '</div>' +
        '</div>';

      bindMainEvents();
    }

    function bindMainEvents() {
      var newBtn = root.querySelector('#ae-dy-new-btn');
      var emptyAdd = root.querySelector('#ae-dy-empty-add');
      var pinBtn = root.querySelector('#ae-dy-pin-btn');
      var bkBtn = root.querySelector('#ae-dy-backup-btn');
      var searchInp = root.querySelector('#ae-dy-search');

      if (newBtn) newBtn.addEventListener('click', function () { openComposerForNew(); });
      if (emptyAdd) emptyAdd.addEventListener('click', function () { openComposerForNew(); });
      if (pinBtn) pinBtn.addEventListener('click', function () { openPinSettingsModal(); });
      if (bkBtn) bkBtn.addEventListener('click', function () { openBackupRestoreModal(); });

      if (searchInp) {
        searchInp.addEventListener('input', function () {
          searchQuery = searchInp.value;
          paint();
          var again = root.querySelector('#ae-dy-search');
          if (again) {
            try {
              again.focus();
              again.setSelectionRange(again.value.length, again.value.length);
            } catch (_) {}
          }
        });
      }

      root.querySelectorAll('[data-dy-cat]').forEach(function (ch) {
        ch.addEventListener('click', function () {
          activeCat = ch.getAttribute('data-dy-cat') || 'all';
          paint();
        });
      });

      // Composer bindings
      if (composerOpen) {
        var cancelBtn = root.querySelector('#ae-dy-cancel-comp');
        var catSel = root.querySelector('#ae-dy-f-cat');
        var dateInp = root.querySelector('#ae-dy-f-date');
        var titleInp = root.querySelector('#ae-dy-f-title');
        var bodyTa = root.querySelector('#ae-dy-f-body');
        var pinChk = root.querySelector('#ae-dy-f-pin');
        var saveBtn = root.querySelector('#ae-dy-save-btn');
        var pasteBtn = root.querySelector('#ae-dy-paste-btn');
        var recStartBtn = root.querySelector('#ae-dy-rec-start');
        var recStopBtn = root.querySelector('#ae-dy-rec-stop');
        var recCancelBtn = root.querySelector('#ae-dy-rec-cancel');
        var pickImgBtn = root.querySelector('#ae-dy-pick-img');
        var imgInp = root.querySelector('#ae-dy-img-input');
        var pickPdfBtn = root.querySelector('#ae-dy-pick-pdf');
        var pdfInp = root.querySelector('#ae-dy-pdf-input');

        if (cancelBtn) {
          cancelBtn.addEventListener('click', function () {
            recordingCancelled = true;
            stopRecordingHardware();
            composerOpen = false;
            editingId = null;
            pendingAttachments = [];
            paint();
          });
        }
        if (catSel) catSel.addEventListener('change', function () { draftCat = catSel.value; });
        if (dateInp) dateInp.addEventListener('change', function () { draftDate = dateInp.value || todayKey(); });
        if (titleInp) titleInp.addEventListener('input', function () { draftTitle = titleInp.value; });
        if (bodyTa) bodyTa.addEventListener('input', function () { draftBody = bodyTa.value; });
        if (pinChk) pinChk.addEventListener('change', function () { draftPinned = Boolean(pinChk.checked); });
        if (saveBtn) saveBtn.addEventListener('click', function () { saveComposerEntry(); });

        if (pasteBtn) {
          pasteBtn.addEventListener('click', function () {
            if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
              navigator.clipboard.readText().then(function (txt) {
                var clean = String(txt || '').trim();
                if (!clean) {
                  toast('Clipboard is empty.', 'کلپ بورڈ خالی ہے۔');
                  return;
                }
                draftBody = draftBody ? (draftBody + '\n' + clean) : clean;
                if (bodyTa) bodyTa.value = draftBody;
                toast('Pasted from clipboard.', 'کلپ بورڈ سے پیسٹ ہو گیا۔');
              }).catch(function () {
                toast('Tap inside the text box and use Paste / Ctrl+V.', 'تحریر کے خانے میں ٹیپ کر کے پیسٹ کریں۔');
                if (bodyTa) try { bodyTa.focus(); } catch (_) {}
              });
            } else {
              toast('Tap inside the text box and use Paste / Ctrl+V.', 'تحریر کے خانے میں ٹیپ کر کے پیسٹ کریں۔');
              if (bodyTa) try { bodyTa.focus(); } catch (_) {}
            }
          });
        }

        if (recStartBtn) recStartBtn.addEventListener('click', function () { startVoiceRecording(); });
        if (recStopBtn) {
          recStopBtn.addEventListener('click', function () {
            recordingCancelled = false;
            try { if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop(); } catch (_) {}
          });
        }
        if (recCancelBtn) {
          recCancelBtn.addEventListener('click', function () {
            recordingCancelled = true;
            stopRecordingHardware();
            paint();
          });
        }
        if (pickImgBtn && imgInp) {
          pickImgBtn.addEventListener('click', function () { imgInp.click(); });
          imgInp.addEventListener('change', function () {
            if (imgInp.files && imgInp.files[0]) queueFileForComposer(imgInp.files[0], 'image');
            imgInp.value = '';
          });
        }
        if (pickPdfBtn && pdfInp) {
          pickPdfBtn.addEventListener('click', function () { pdfInp.click(); });
          pdfInp.addEventListener('change', function () {
            if (pdfInp.files && pdfInp.files[0]) queueFileForComposer(pdfInp.files[0], 'pdf');
            pdfInp.value = '';
          });
        }
        root.querySelectorAll('[data-dy-rm-pending]').forEach(function (rb) {
          rb.addEventListener('click', function () {
            var tid = rb.getAttribute('data-dy-rm-pending');
            pendingAttachments = pendingAttachments.filter(function (x) { return x.tempId !== tid; });
            paint();
          });
        });
      }

      // Entry actions
      root.querySelectorAll('[data-dy-pin]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-dy-pin');
          var target = entries.find(function (x) { return x.id === id; });
          if (!target) return;
          updateEntry(id, { pinned: !target.pinned }).then(refreshAllData);
        });
      });

      root.querySelectorAll('[data-dy-copy]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-dy-copy');
          var target = entries.find(function (x) { return x.id === id; });
          if (!target) return;
          var textOut = [
            target.title ? target.title : '',
            '[' + getCategoryLabel(target.category) + ' | ' + (target.dateKey || '') + ']',
            target.bodyText || ''
          ].filter(Boolean).join('\n');
          if (AE && typeof AE.copyText === 'function') {
            AE.copyText(textOut, t('Diary Note', 'ڈائری نوٹ'));
          } else if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(textOut).then(function () {
              toast('Copied to clipboard.', 'کلپ بورڈ پر کاپی ہو گیا۔');
            }).catch(function () {});
          }
        });
      });

      root.querySelectorAll('[data-dy-edit]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-dy-edit');
          var target = entries.find(function (x) { return x.id === id; });
          if (target) openComposerForEdit(target);
        });
      });

      root.querySelectorAll('[data-dy-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-dy-del');
          if (typeof global.confirm === 'function' && !global.confirm(t('Delete this diary entry and its attachments?', 'کیا آپ یہ ڈائری نوٹ اور اس کی فائلیں حذف کرنا چاہتے ہیں؟'))) {
            return;
          }
          deleteEntry(id).then(function () {
            toast('Diary entry deleted.', 'ڈائری نوٹ حذف ہو گیا۔');
            return refreshAllData();
          });
        });
      });

      // Attachment actions
      function findAttachmentById(attId) {
        var keys = Object.keys(attachmentsByEntry);
        for (var k = 0; k < keys.length; k++) {
          var arr = attachmentsByEntry[keys[k]] || [];
          for (var j = 0; j < arr.length; j++) {
            if (arr[j].id === attId) return arr[j];
          }
        }
        return null;
      }

      root.querySelectorAll('[data-dy-view-img]').forEach(function (b) {
        b.addEventListener('click', function () {
          var att = findAttachmentById(b.getAttribute('data-dy-view-img'));
          if (att) openImageLightbox(att);
        });
      });

      root.querySelectorAll('[data-dy-open-pdf]').forEach(function (b) {
        b.addEventListener('click', function () {
          var att = findAttachmentById(b.getAttribute('data-dy-open-pdf'));
          if (att) openPdfSafely(att);
        });
      });

      root.querySelectorAll('[data-dy-dl-pdf]').forEach(function (b) {
        b.addEventListener('click', function () {
          var att = findAttachmentById(b.getAttribute('data-dy-dl-pdf'));
          if (att && att.blob) triggerFileDownload(att.blob, sanitizeFilename(att.name, 'pdf'));
        });
      });

      root.querySelectorAll('[data-dy-del-att]').forEach(function (b) {
        b.addEventListener('click', function () {
          var attId = b.getAttribute('data-dy-del-att');
          deleteAttachment(attId).then(function () {
            toast('Attachment removed.', 'فائل ہٹا دی گئی۔');
            return refreshAllData();
          });
        });
      });
    }

    // Clipboard screenshot paste support
    function onPasteEvent(ev) {
      if (destroyed || !composerOpen) return;
      var cd = ev.clipboardData || (ev.originalEvent && ev.originalEvent.clipboardData);
      if (!cd || !cd.items) return;
      for (var i = 0; i < cd.items.length; i++) {
        var it = cd.items[i];
        if (it && it.kind === 'file' && /^image\//i.test(String(it.type || ''))) {
          var f = it.getAsFile();
          if (f) {
            ev.preventDefault();
            queueFileForComposer(f, 'image');
            toast('Screenshot attached from clipboard.', 'اسکرین شاٹ کلپ بورڈ سے منسلک ہو گیا۔');
            break;
          }
        }
      }
    }

    // Keyboard PIN entry + Escape modal close
    function onKeyDown(ev) {
      if (destroyed) return;
      if (ev.key === 'Escape') {
        closeModalOverlay();
        return;
      }
      if (pinStatus && pinStatus.enabled && !AEPinLock.isUnlocked() && !global.document.getElementById('ae-dy-modal-overlay')) {
        if (/^\d$/.test(ev.key)) {
          handlePinDigitInput(ev.key);
        } else if (ev.key === 'Backspace') {
          pinDigits = pinDigits.slice(0, -1);
          paint();
        }
      }
    }

    if (global.document) {
      global.document.addEventListener('paste', onPasteEvent);
      global.document.addEventListener('keydown', onKeyDown);
    }

    refreshAllData();

    return function cleanupPersonalDiary() {
      destroyed = true;
      recordingCancelled = true;
      stopRecordingHardware();
      revokeAllBlobUrls();
      closeModalOverlay();
      if (global.document) {
        global.document.removeEventListener('paste', onPasteEvent);
        global.document.removeEventListener('keydown', onKeyDown);
      }
    };
  }

  var AE = getAE();
  if (AE && typeof AE.registerView === 'function') {
    AE.registerView('personal-diary', renderPersonalDiary);
  }

  global.AEPinLock = AEPinLock;
  global.AEDiary = {
    DB_NAME: DB_NAME,
    DB_VERSION: DB_VERSION,
    CATEGORIES: CATEGORIES.slice(),
    addEntry: addEntry,
    updateEntry: updateEntry,
    deleteEntry: deleteEntry,
    getEntry: function (id) { return ensureReady().then(function () { return getEntryRaw(String(id)); }); },
    listEntries: listEntries,
    listAttachments: listAttachments,
    addAttachment: processAndSaveAttachment,
    deleteAttachment: deleteAttachment,
    exportBackupZip: exportBackupZip,
    restoreBackupZip: restoreBackupZip,
    wipeAll: wipeAll,
    pinLock: AEPinLock,
    _validateFileMagic: validateFileMagic,
    _zip: {
      crc32: crc32,
      buildZipBytes: buildZipBytes,
      parseZipBytes: parseZipBytes
    }
  };
})(window);
