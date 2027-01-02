/*!
 * Al-Ehsan - Pure-JS Zero-Dependency Binary PDF 1.4 Receipt Engine
 * Renders HiDPI A4 (595x842 pt @ 1190x1684 px) official Al-Ehsan / Khanqah
 * digital receipts on an offscreen canvas and wraps JPEG streams in a valid
 * PDF 1.4 binary document with exact byte-offset xref table.
 * Exposes: window.AEPdfReceipt
 */
(function (global) {
  'use strict';

  var PAGE_W_PT = 595;
  var PAGE_H_PT = 842;
  var CANVAS_W = 1190;
  var CANVAS_H = 1684;
  var JPEG_QUALITY = 0.92;

  var CURRENCY_SYMBOLS = {
    INR: 'Rs. ',
    USD: '$',
    SAR: 'SAR ',
    AED: 'AED ',
    GBP: 'GBP ',
    EUR: 'EUR ',
    AUD: 'A$',
    CAD: 'C$'
  };

  var CURRENCY_CANVAS_SYMBOLS = {
    INR: '\u20B9',
    USD: '$',
    SAR: 'SAR ',
    AED: 'AED ',
    GBP: '\u00A3',
    EUR: '\u20AC',
    AUD: 'A$',
    CAD: 'C$'
  };

  var FUND_LABELS = {
    sadaqa: 'Sadaqa',
    zakaat: 'Zakaat',
    khankah: 'Khanqah',
    khanqah: 'Khanqah',
    madrasa: 'Madrasa',
    ahdiya: 'Ahdiya',
    atiya: 'Ahdiya',
    general: 'General Contribution'
  };

  var CHANNEL_LABELS = {
    upi: 'UPI / Instant Pay',
    card: 'Online Card',
    bank: 'Bank / PayID',
    cash: 'Khanqah Desk',
    cheque: 'Bank Cheque'
  };

  var SANS_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  var ARABIC_FONT = '"AlQuran Neo v5x1", serif';
  var MONO_FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  function notify(en, ur) {
    try {
      if (global.AE && typeof global.AE.toast === 'function') {
        var msg = (typeof global.AE.t === 'function') ? global.AE.t(en, ur || en) : en;
        global.AE.toast(msg);
      }
    } catch (_) {}
  }

  function sanitizeFilenamePart(str) {
    var clean = String(str || '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
    return clean.slice(0, 64) || 'Receipt';
  }

  function formatTodayCompact() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function buildFilename(receipts) {
    if (receipts.length === 1) {
      var rid = receipts[0] && (receipts[0].receiptId || receipts[0].id);
      if (rid) return 'Al-Ehsan-Receipt-' + sanitizeFilenamePart(rid) + '.pdf';
      return 'Al-Ehsan-Receipt-' + formatTodayCompact() + '.pdf';
    }
    return 'Al-Ehsan-Receipts-' + receipts.length + '-' + formatTodayCompact() + '.pdf';
  }

  function formatAmount(amount, currency) {
    var cur = String(currency || 'INR').toUpperCase();
    var sym = CURRENCY_CANVAS_SYMBOLS[cur] || CURRENCY_SYMBOLS[cur] || (cur + ' ');
    var num = Number(amount);
    if (!isFinite(num)) num = 0;
    var formatted;
    try {
      var locale = cur === 'INR' ? 'en-IN' : 'en-US';
      var hasDecimals = Math.abs(num - Math.round(num)) > 0.001;
      formatted = new Intl.NumberFormat(locale, {
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: 2
      }).format(num);
    } catch (_) {
      formatted = num.toFixed(Math.abs(num - Math.round(num)) > 0.001 ? 2 : 0);
    }
    return sym + formatted + ' ' + cur;
  }

  function formatDateTime(rcpt) {
    var raw = rcpt.createdAt || rcpt.transferredAt || rcpt.date || rcpt.createdAtMs;
    var dt = null;
    if (typeof raw === 'number' && isFinite(raw)) {
      dt = new Date(raw);
    } else if (typeof raw === 'string' && raw.trim()) {
      var parsed = Date.parse(raw);
      if (!isNaN(parsed)) dt = new Date(parsed);
      else return raw.trim();
    }
    if (!dt || isNaN(dt.getTime())) dt = new Date();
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
      return dt.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
    }
  }

  function formatFundCategory(rcpt) {
    var cur = String(rcpt.currency || 'INR').toUpperCase();
    if (rcpt.fundBreakdown && typeof rcpt.fundBreakdown === 'object' && !Array.isArray(rcpt.fundBreakdown)) {
      var keys = Object.keys(rcpt.fundBreakdown).filter(function (k) {
        return Number(rcpt.fundBreakdown[k]) > 0;
      });
      if (keys.length > 1) {
        return keys.map(function (k) {
          var lbl = FUND_LABELS[String(k).toLowerCase()] || String(k);
          return lbl + ' (' + formatAmount(rcpt.fundBreakdown[k], cur).replace(' ' + cur, '') + ')';
        }).join(', ');
      }
      if (keys.length === 1) {
        var single = keys[0];
        return FUND_LABELS[String(single).toLowerCase()] || String(single);
      }
    }
    var cat = String(rcpt.fundCategory || rcpt.fund || 'sadaqa').toLowerCase().trim();
    return FUND_LABELS[cat] || (cat ? (cat.charAt(0).toUpperCase() + cat.slice(1)) : 'Sadaqa');
  }

  function formatChannel(rcpt) {
    var ch = String(rcpt.channel || rcpt.paymentChannel || rcpt.method || 'upi').toLowerCase().trim();
    return CHANNEL_LABELS[ch] || (ch ? ch.toUpperCase() : 'UPI / Instant Pay');
  }

  function normalizeReceiptsInput(receiptOrArray) {
    var list = Array.isArray(receiptOrArray) ? receiptOrArray : [receiptOrArray];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        out.push(item);
      }
    }
    if (!out.length) {
      throw new Error('At least one valid receipt object is required.');
    }
    return out;
  }

  function isFemaleRestrictedDonor(rcpt) {
    if (!rcpt || typeof rcpt !== 'object') return false;
    if (rcpt.hideDonorPii === true || rcpt.femalePrivacy === true || rcpt.isFemaleRestricted === true) {
      return true;
    }
    var gender = String(rcpt.donorGender || rcpt.gender || '').trim().toLowerCase();
    if (gender === 'female' || gender === 'f' || gender === 'sister' || gender === 'masturaat') {
      if (!rcpt.allowFemaleNameOnReceipt) return true;
    }
    return false;
  }

  function waitForFontsReady() {
    try {
      if (global.document && global.document.fonts && global.document.fonts.ready) {
        return Promise.race([
          global.document.fonts.ready.catch(function () {}),
          new Promise(function (resolve) { setTimeout(resolve, 600); })
        ]);
      }
    } catch (_) {}
    return Promise.resolve();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function drawEightPointStar(ctx, cx, cy, outerR, innerR) {
    ctx.beginPath();
    for (var i = 0; i < 16; i++) {
      var angle = (Math.PI / 8) * i - Math.PI / 2;
      var rad = (i % 2 === 0) ? outerR : innerR;
      var px = cx + Math.cos(angle) * rad;
      var py = cy + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    var raw = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!raw) return [''];
    var words = raw.split(' ');
    var lines = [];
    var current = '';
    for (var i = 0; i < words.length; i++) {
      var word = words[i];
      var candidate = current ? (current + ' ' + word) : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = word;
        } else {
          // Single very long token: break cleanly by char count
          var chunk = '';
          for (var c = 0; c < word.length; c++) {
            if (ctx.measureText(chunk + word[c]).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = word[c];
            } else {
              chunk += word[c];
            }
          }
          current = chunk;
        }
      }
      if (maxLines && lines.length >= maxLines) {
        break;
      }
    }
    if (current && (!maxLines || lines.length < maxLines)) {
      lines.push(current);
    }
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
    }
    return lines;
  }

  function drawReceiptOnCanvas(canvas, rcpt, pageIndex, totalPages) {
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    var ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable.');
    }

    var isVerified = rcpt.verified === true || String(rcpt.verificationStatus || '').toLowerCase() === 'verified';
    var receiptId = String(rcpt.receiptId || rcpt.id || 'RG-PENDING');
    var orgName = String(rcpt.orgName || 'Al-Ehsan / Khanqah Darul Ehsan');
    var hidePii = isFemaleRestrictedDonor(rcpt);
    var donorName = (!hidePii && typeof rcpt.donorName === 'string') ? rcpt.donorName.trim() : '';
    var donorEmail = (!hidePii && typeof rcpt.donorEmail === 'string') ? rcpt.donorEmail.trim() : '';

    // 1. Warm ivory parchment backdrop
    ctx.fillStyle = '#f8f4ea';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle decorative corner border on outer sheet
    ctx.strokeStyle = 'rgba(182, 137, 52, 0.35)';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 36, 36, CANVAS_W - 72, CANVAS_H - 72, 28);
    ctx.stroke();

    // 2. Main luxury card container
    var cardX = 64;
    var cardY = 64;
    var cardW = CANVAS_W - 128;
    var cardH = CANVAS_H - 128;

    ctx.fillStyle = '#fffdf8';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.fill();

    ctx.strokeStyle = '#b68934';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(229, 184, 99, 0.55)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, cardX + 12, cardY + 12, cardW - 24, cardH - 24, 20);
    ctx.stroke();

    // 3. Emerald-Gold Crest Header
    var headerH = 380;
    ctx.save();
    drawRoundedRect(ctx, cardX + 2, cardY + 2, cardW - 4, headerH, 26);
    ctx.clip();

    var grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + headerH);
    grad.addColorStop(0, '#073528');
    grad.addColorStop(0.58, '#0c4a38');
    grad.addColorStop(1, '#5d3d07');
    ctx.fillStyle = grad;
    ctx.fillRect(cardX, cardY, cardW, headerH);

    // Subtle radial gold halo behind crest
    var halo = ctx.createRadialGradient(CANVAS_W / 2, cardY + 125, 16, CANVAS_W / 2, cardY + 125, 290);
    halo.addColorStop(0, 'rgba(243, 215, 150, 0.24)');
    halo.addColorStop(1, 'rgba(243, 215, 150, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cardX, cardY, cardW, headerH);

    // Ornamental geometric corner stars
    ctx.fillStyle = 'rgba(243, 215, 150, 0.12)';
    drawEightPointStar(ctx, cardX + 86, cardY + 86, 46, 26);
    ctx.fill();
    drawEightPointStar(ctx, cardX + cardW - 86, cardY + 86, 46, 26);
    ctx.fill();

    // Gold base accent line
    ctx.fillStyle = '#e5b863';
    ctx.fillRect(cardX, cardY + headerH - 8, cardW, 8);
    ctx.restore();

    // Center gold medallion star
    ctx.save();
    ctx.fillStyle = 'rgba(243, 215, 150, 0.16)';
    ctx.strokeStyle = '#e5b863';
    ctx.lineWidth = 2.5;
    drawEightPointStar(ctx, CANVAS_W / 2, cardY + 70, 34, 20);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Arabic Bismillah / Tasmiyah strictly in AlQuran Neo v5x1
    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8e6ba';
    ctx.font = '400 44px ' + ARABIC_FONT;
    ctx.fillText('\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u0670\u0647\u0650 \u0627\u0644\u0631\u0651\u064E\u062D\u0652\u0645\u0670\u0646\u0650 \u0627\u0644\u0631\u0651\u064E\u062D\u0650\u064A\u0652\u0645\u0650', CANVAS_W / 2, cardY + 152);
    ctx.restore();

    // Org kicker & Receipt Title
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f3d796';
    ctx.font = '700 22px ' + SANS_FONT;
    ctx.fillText(orgName.toUpperCase(), CANVAS_W / 2, cardY + 218);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px ' + SANS_FONT;
    ctx.fillText(
      isVerified ? 'OFFICIAL DIGITAL RECEIPT' : 'CONTRIBUTION RECORD',
      CANVAS_W / 2,
      cardY + 268
    );

    // Receipt ID Pill
    var idText = 'RECEIPT ID: ' + receiptId;
    ctx.font = '700 24px ' + MONO_FONT;
    var idWidth = Math.min(cardW - 120, Math.max(360, ctx.measureText(idText).width + 68));
    var idX = (CANVAS_W - idWidth) / 2;
    var idY = cardY + 306;
    ctx.fillStyle = 'rgba(7, 24, 20, 0.55)';
    drawRoundedRect(ctx, idX, idY, idWidth, 48, 24);
    ctx.fill();
    ctx.strokeStyle = '#e5b863';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, idX, idY, idWidth, 48, 24);
    ctx.stroke();
    ctx.fillStyle = '#fffdf6';
    ctx.fillText(idText, CANVAS_W / 2, idY + 25);

    // 4. Amount & Status Showcase Box
    var amtBoxX = cardX + 54;
    var amtBoxY = cardY + headerH + 34;
    var amtBoxW = cardW - 108;
    var amtBoxH = 196;

    ctx.fillStyle = '#f8f3e6';
    drawRoundedRect(ctx, amtBoxX, amtBoxY, amtBoxW, amtBoxH, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(182, 137, 52, 0.45)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, amtBoxX, amtBoxY, amtBoxW, amtBoxH, 20);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#575148';
    ctx.font = '700 21px ' + SANS_FONT;
    ctx.fillText(
      isVerified ? 'CONTRIBUTION AMOUNT RECEIVED' : 'SUBMITTED AMOUNT (PENDING VERIFICATION)',
      CANVAS_W / 2,
      amtBoxY + 38
    );

    ctx.fillStyle = '#0c4a38';
    ctx.font = '800 58px ' + SANS_FONT;
    ctx.fillText(formatAmount(rcpt.amount, rcpt.currency), CANVAS_W / 2, amtBoxY + 100);

    // Status Badge Pill
    var statusText = isVerified ? 'VERIFIED RECEIPT' : 'PENDING VERIFICATION';
    var badgeW = 310;
    var badgeH = 42;
    var badgeX = (CANVAS_W - badgeW) / 2;
    var badgeY = amtBoxY + 140;
    ctx.fillStyle = isVerified ? '#0c5e44' : '#8a4b00';
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 21);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px ' + SANS_FONT;
    ctx.fillText(statusText, CANVAS_W / 2, badgeY + 22);

    // 5. Structured Detail Rows
    var rows = [
      { label: 'Receipt ID', value: receiptId, mono: true },
      { label: 'Date & Time', value: formatDateTime(rcpt) },
      { label: 'Fund Category', value: formatFundCategory(rcpt) },
      { label: 'Payment Channel', value: formatChannel(rcpt) },
      { label: 'Status', value: isVerified ? 'Verified' : 'Pending Verification' }
    ];

    if (rcpt.txRef && String(rcpt.txRef).trim() && String(rcpt.txRef).trim() !== receiptId) {
      rows.push({ label: 'Reference No.', value: String(rcpt.txRef).trim(), mono: true });
    }
    if (rcpt.sourceTitleEn && String(rcpt.sourceTitleEn).trim()) {
      rows.push({ label: 'Source', value: String(rcpt.sourceTitleEn).trim() });
    }
    if (donorName) {
      rows.push({ label: 'Donor Name', value: donorName });
    }
    if (donorEmail) {
      rows.push({ label: 'Donor Email', value: donorEmail });
    }
    if (rcpt.note && String(rcpt.note).trim()) {
      rows.push({ label: 'Note', value: String(rcpt.note).trim() });
    }

    var tableX = cardX + 54;
    var tableW = cardW - 108;
    var cursorY = amtBoxY + amtBoxH + 28;
    var footerTopY = cardY + cardH - 252;
    var labelColW = 320;
    var valColW = tableW - labelColW - 44;

    for (var rIdx = 0; rIdx < rows.length; rIdx++) {
      var row = rows[rIdx];
      ctx.font = row.mono ? ('700 23px ' + MONO_FONT) : ('700 24px ' + SANS_FONT);
      var wrapped = wrapLines(ctx, row.value, valColW, 2);
      var rowH = wrapped.length > 1 ? 82 : 62;
      if (cursorY + rowH > footerTopY - 12) break;

      if (rIdx % 2 === 0) {
        ctx.fillStyle = '#faf6ec';
        drawRoundedRect(ctx, tableX, cursorY, tableW, rowH - 4, 10);
        ctx.fill();
      }

      // Label
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#575148';
      ctx.font = '600 23px ' + SANS_FONT;
      ctx.fillText(row.label, tableX + 20, cursorY + (rowH - 4) / 2);

      // Value
      ctx.textAlign = 'right';
      ctx.fillStyle = '#1c1914';
      ctx.font = row.mono ? ('700 22px ' + MONO_FONT) : ('700 24px ' + SANS_FONT);
      if (wrapped.length === 1) {
        ctx.fillText(wrapped[0], tableX + tableW - 20, cursorY + (rowH - 4) / 2);
      } else {
        ctx.fillText(wrapped[0], tableX + tableW - 20, cursorY + 26);
        ctx.fillText(wrapped[1], tableX + tableW - 20, cursorY + 54);
      }

      // Subtle divider line
      ctx.strokeStyle = 'rgba(182, 137, 52, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tableX + 12, cursorY + rowH - 2);
      ctx.lineTo(tableX + tableW - 12, cursorY + rowH - 2);
      ctx.stroke();

      cursorY += rowH + 2;
    }

    // 6. Khanqah Seal & Dua Footer
    ctx.strokeStyle = '#b68934';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + 54, footerTopY);
    ctx.lineTo(cardX + cardW - 54, footerTopY);
    ctx.stroke();

    // Circular authenticity seal on right
    var sealCx = cardX + cardW - 134;
    var sealCy = footerTopY + 116;
    ctx.save();
    ctx.strokeStyle = isVerified ? '#0c5e44' : '#8a4b00';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(sealCx, sealCy, 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sealCx, sealCy, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = isVerified ? 'rgba(12, 94, 68, 0.08)' : 'rgba(138, 75, 0, 0.08)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isVerified ? '#0c5e44' : '#8a4b00';
    ctx.font = '800 17px ' + SANS_FONT;
    ctx.fillText('AL-EHSAN', sealCx, sealCy - 16);
    ctx.font = '800 16px ' + SANS_FONT;
    ctx.fillText(isVerified ? 'VERIFIED' : 'PENDING', sealCx, sealCy + 8);
    ctx.font = '600 13px ' + SANS_FONT;
    ctx.fillText('KHANQAH', sealCx, sealCy + 30);
    ctx.restore();

    // Arabic Dua in AlQuran Neo v5x1
    var footerTextLeft = cardX + 54;
    var footerTextRight = sealCx - 82;
    var footerTextCx = footerTextLeft + (footerTextRight - footerTextLeft) / 2;
    var footerMaxW = footerTextRight - footerTextLeft;

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0c4a38';
    ctx.font = '400 38px ' + ARABIC_FONT;
    ctx.fillText('\u062C\u064E\u0632\u064E\u0627\u0643\u064F\u0645\u064F \u0627\u0644\u0644\u0651\u0670\u0647\u064F \u062E\u064E\u064A\u0652\u0631\u064B\u0627 \u0643\u064E\u062B\u0650\u064A\u0652\u0631\u064B\u0627', footerTextCx, footerTopY + 58, footerMaxW);
    ctx.restore();

    // English blessing & Khanqah footer lines
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#575148';
    ctx.font = '600 21px ' + SANS_FONT;
    ctx.fillText(
      'May Allah accept your contribution and grant immense Barakah.',
      footerTextCx,
      footerTopY + 114,
      footerMaxW
    );

    ctx.fillStyle = '#704904';
    ctx.font = '700 20px ' + SANS_FONT;
    ctx.fillText(
      'Khanqah Darul Ehsan  |  Jamia Abi Hurairah  |  Al-Ehsan Digital Sanctuary',
      footerTextCx,
      footerTopY + 156,
      footerMaxW
    );

    ctx.fillStyle = '#6f675b';
    ctx.font = '500 18px ' + SANS_FONT;
    var pageLabel = totalPages > 1
      ? ('System-generated official digital receipt  |  Page ' + (pageIndex + 1) + ' of ' + totalPages)
      : 'System-generated official digital receipt  |  No physical signature required';
    ctx.fillText(pageLabel, footerTextCx, footerTopY + 194, footerMaxW);
  }

  function base64ToUint8Array(b64) {
    var clean = String(b64 || '').replace(/[^A-Za-z0-9+/=]/g, '');
    if (typeof global.atob === 'function') {
      var bin = global.atob(clean);
      var out = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i) & 0xff;
      }
      return out;
    }
    if (typeof Buffer !== 'undefined') {
      var buf = Buffer.from(clean, 'base64');
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    throw new Error('Base64 decoder unavailable.');
  }

  function uint8ArrayToBase64(bytes) {
    var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (typeof global.btoa === 'function') {
      var chunks = [];
      var step = 0x8000;
      for (var i = 0; i < arr.length; i += step) {
        chunks.push(String.fromCharCode.apply(null, arr.subarray(i, i + step)));
      }
      return global.btoa(chunks.join(''));
    }
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(arr).toString('base64');
    }
    throw new Error('Base64 encoder unavailable.');
  }

  function asciiToBytes(str) {
    var out = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) {
      out[i] = str.charCodeAt(i) & 0xff;
    }
    return out;
  }

  function concatUint8Arrays(chunks) {
    var total = 0;
    for (var i = 0; i < chunks.length; i++) total += chunks[i].length;
    var merged = new Uint8Array(total);
    var offset = 0;
    for (var j = 0; j < chunks.length; j++) {
      merged.set(chunks[j], offset);
      offset += chunks[j].length;
    }
    return merged;
  }

  /**
   * Assemble a valid binary PDF 1.4 document from an array of JPEG page specs:
   * [{ jpegBytes: Uint8Array, width: 1190, height: 1684 }, ...]
   * Returns a Uint8Array beginning with %PDF-1.4 and ending with %%EOF.
   */
  function assemblePdf14(pages) {
    if (!Array.isArray(pages) || !pages.length) {
      throw new Error('No pages supplied to PDF generator.');
    }

    var chunks = [];
    var bytePos = 0;
    var offsets = [0]; // index 0 is free object 0000000000

    function pushBytes(u8) {
      chunks.push(u8);
      bytePos += u8.length;
    }
    function pushAscii(str) {
      pushBytes(asciiToBytes(str));
    }

    // PDF 1.4 header + binary comment marker
    pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

    var pageCount = pages.length;
    var pageObjIds = [];
    for (var p = 0; p < pageCount; p++) {
      pageObjIds.push(5 + p * 3);
    }

    // Object 1: Document Catalog
    offsets[1] = bytePos;
    pushAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // Object 2: Pages Tree
    offsets[2] = bytePos;
    var kidsStr = pageObjIds.map(function (id) { return id + ' 0 R'; }).join(' ');
    pushAscii('2 0 obj\n<< /Type /Pages /Kids [' + kidsStr + '] /Count ' + pageCount + ' >>\nendobj\n');

    // Per-page objects: Image XObject, Content Stream, Page Dictionary
    for (var i = 0; i < pageCount; i++) {
      var pg = pages[i];
      var jpg = pg.jpegBytes instanceof Uint8Array ? pg.jpegBytes : new Uint8Array(pg.jpegBytes);
      var imgW = Number(pg.width) || CANVAS_W;
      var imgH = Number(pg.height) || CANVAS_H;

      var imgObjId = 3 + i * 3;
      var contentObjId = 4 + i * 3;
      var pageObjId = 5 + i * 3;

      // Image XObject
      offsets[imgObjId] = bytePos;
      pushAscii(
        imgObjId + ' 0 obj\n' +
        '<< /Type /XObject /Subtype /Image /Width ' + imgW + ' /Height ' + imgH +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\n' +
        'stream\n'
      );
      pushBytes(jpg);
      pushAscii('\nendstream\nendobj\n');

      // Content stream placing full-bleed A4 image
      var contentStr = 'q\n' + PAGE_W_PT + ' 0 0 ' + PAGE_H_PT + ' 0 0 cm\n/Im0 Do\nQ\n';
      offsets[contentObjId] = bytePos;
      pushAscii(
        contentObjId + ' 0 obj\n' +
        '<< /Length ' + contentStr.length + ' >>\n' +
        'stream\n' + contentStr + 'endstream\nendobj\n'
      );

      // Page object
      offsets[pageObjId] = bytePos;
      pushAscii(
        pageObjId + ' 0 obj\n' +
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PAGE_W_PT + ' ' + PAGE_H_PT + ']' +
        ' /Resources << /ProcSet [/PDF /ImageC] /XObject << /Im0 ' + imgObjId + ' 0 R >> >>' +
        ' /Contents ' + contentObjId + ' 0 R >>\n' +
        'endobj\n'
      );
    }

    var totalObjs = 2 + pageCount * 3;
    var xrefOffset = bytePos;
    var xrefLines = [
      'xref',
      '0 ' + (totalObjs + 1),
      '0000000000 65535 f '
    ];
    for (var objId = 1; objId <= totalObjs; objId++) {
      var offStr = String(offsets[objId] || 0).padStart(10, '0');
      xrefLines.push(offStr + ' 00000 n ');
    }
    pushAscii(xrefLines.join('\n') + '\n');

    pushAscii(
      'trailer\n' +
      '<< /Size ' + (totalObjs + 1) + ' /Root 1 0 R >>\n' +
      'startxref\n' +
      xrefOffset + '\n' +
      '%%EOF\n'
    );

    return concatUint8Arrays(chunks);
  }

  function renderReceiptToJpegBytes(rcpt, pageIndex, totalPages) {
    if (!global.document || typeof global.document.createElement !== 'function') {
      throw new Error('Document canvas API unavailable.');
    }
    var canvas = global.document.createElement('canvas');
    drawReceiptOnCanvas(canvas, rcpt, pageIndex, totalPages);
    var dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    var commaIdx = String(dataUrl || '').indexOf(',');
    if (commaIdx === -1) {
      throw new Error('Canvas JPEG export failed.');
    }
    var bytes = base64ToUint8Array(dataUrl.slice(commaIdx + 1));
    if (bytes.length < 4 || bytes[0] !== 0xFF || bytes[1] !== 0xD8) {
      throw new Error('Exported canvas payload is not valid JPEG data.');
    }
    return {
      jpegBytes: bytes,
      width: canvas.width || CANVAS_W,
      height: canvas.height || CANVAS_H
    };
  }

  function buildPdfBlob(receiptOrArray) {
    var receipts;
    try {
      receipts = normalizeReceiptsInput(receiptOrArray);
    } catch (err) {
      return Promise.reject(err);
    }
    return waitForFontsReady().then(function () {
      var pages = [];
      for (var i = 0; i < receipts.length; i++) {
        pages.push(renderReceiptToJpegBytes(receipts[i], i, receipts.length));
      }
      var pdfBytes = assemblePdf14(pages);
      return new Blob([pdfBytes], { type: 'application/pdf' });
    });
  }

  function tryAndroidBridgePdfDownload(blob, filename) {
    var br = global.AndroidBridge;
    if (!br) return Promise.resolve(false);
    var hasNativePdf = (
      typeof br.savePdfBase64 === 'function' ||
      typeof br.downloadBase64File === 'function' ||
      typeof br.saveBase64File === 'function'
    );
    if (!hasNativePdf) return Promise.resolve(false);

    return blob.arrayBuffer().then(function (buf) {
      var b64 = uint8ArrayToBase64(new Uint8Array(buf));
      if (typeof br.savePdfBase64 === 'function') {
        br.savePdfBase64(b64, filename);
        return true;
      }
      if (typeof br.downloadBase64File === 'function') {
        br.downloadBase64File(b64, filename, 'application/pdf');
        return true;
      }
      if (typeof br.saveBase64File === 'function') {
        br.saveBase64File(b64, filename, 'application/pdf');
        return true;
      }
      return false;
    }).catch(function () {
      return false;
    });
  }

  function triggerBlobDownload(blob, filename, opts) {
    var silent = Boolean(opts && opts.silent);
    return tryAndroidBridgePdfDownload(blob, filename).then(function (handledNatively) {
      if (handledNatively) {
        if (!silent) {
          notify('PDF receipt saved: ' + filename, 'پی ڈی ایف رسید محفوظ ہو گئی۔');
        }
        return { ok: true, filename: filename, blob: blob, via: 'android_bridge' };
      }

      if (!global.URL || typeof global.URL.createObjectURL !== 'function' || !global.document) {
        throw new Error('Browser download API unavailable.');
      }

      var objectUrl = global.URL.createObjectURL(blob);
      var a = global.document.createElement('a');
      a.href = objectUrl;
      a.download = filename;
      a.rel = 'noopener';
      a.style.position = 'fixed';
      a.style.top = '-9999px';
      a.style.opacity = '0';
      (global.document.body || global.document.documentElement).appendChild(a);
      try {
        a.click();
      } finally {
        if (a.parentNode) a.parentNode.removeChild(a);
        setTimeout(function () {
          try { global.URL.revokeObjectURL(objectUrl); } catch (_) {}
        }, 15000);
      }
      if (!silent) {
        notify('PDF receipt downloaded.', 'پی ڈی ایف رسید ڈاؤن لوڈ ہو گئی۔');
      }
      return { ok: true, filename: filename, blob: blob, via: 'anchor' };
    });
  }

  function downloadReceiptPdf(receiptOrArray, opts) {
    var receipts;
    try {
      receipts = normalizeReceiptsInput(receiptOrArray);
    } catch (err) {
      return Promise.reject(err);
    }
    var filename = (opts && opts.filename) ? String(opts.filename) : buildFilename(receipts);
    if (!/\.pdf$/i.test(filename)) filename += '.pdf';

    return buildPdfBlob(receipts).then(function (blob) {
      return triggerBlobDownload(blob, filename, opts);
    });
  }

  function shareReceiptPdf(receiptOrArray, opts) {
    var receipts;
    try {
      receipts = normalizeReceiptsInput(receiptOrArray);
    } catch (err) {
      return Promise.reject(err);
    }
    var filename = (opts && opts.filename) ? String(opts.filename) : buildFilename(receipts);
    if (!/\.pdf$/i.test(filename)) filename += '.pdf';

    var firstId = receipts[0] && (receipts[0].receiptId || receipts[0].id) || '';
    var title = (opts && opts.title) || (receipts.length === 1
      ? ('Al-Ehsan Digital Receipt ' + firstId).trim()
      : ('Al-Ehsan Digital Receipts (' + receipts.length + ')'));
    var text = (opts && opts.text) || 'Official Al-Ehsan / Khanqah Digital Receipt PDF.';

    return buildPdfBlob(receipts).then(function (blob) {
      var canUseFileShare = false;
      var file = null;
      try {
        if (typeof global.File === 'function') {
          file = new global.File([blob], filename, { type: 'application/pdf' });
          if (
            typeof navigator !== 'undefined' &&
            typeof navigator.canShare === 'function' &&
            typeof navigator.share === 'function' &&
            navigator.canShare({ files: [file] })
          ) {
            canUseFileShare = true;
          }
        }
      } catch (_) {
        canUseFileShare = false;
      }

      if (canUseFileShare && file) {
        return navigator.share({
          files: [file],
          title: title,
          text: text
        }).then(function () {
          return { ok: true, shared: true, filename: filename, blob: blob };
        }).catch(function (err) {
          if (err && (err.name === 'AbortError' || err.code === 20)) {
            return { ok: false, cancelled: true, filename: filename };
          }
          return triggerBlobDownload(blob, filename, { silent: true }).then(function (dl) {
            notify(
              'PDF downloaded so you can share it from your files.',
              'پی ڈی ایف ڈاؤن لوڈ ہو گئی ہے، اب آپ اسے فائلز سے شیئر کر سکتے ہیں۔'
            );
            return Object.assign({}, dl, { shared: false, fallbackDownload: true });
          });
        });
      }

      return triggerBlobDownload(blob, filename, { silent: true }).then(function (dl) {
        notify(
          'PDF downloaded. Share the saved file via WhatsApp or Email.',
          'پی ڈی ایف ڈاؤن لوڈ ہو گئی ہے۔ محفوظ فائل واٹس ایپ یا ای میل پر شیئر کریں۔'
        );
        return Object.assign({}, dl, { shared: false, fallbackDownload: true });
      });
    });
  }

  global.AEPdfReceipt = {
    PAGE_W_PT: PAGE_W_PT,
    PAGE_H_PT: PAGE_H_PT,
    CANVAS_W: CANVAS_W,
    CANVAS_H: CANVAS_H,
    buildPdfBlob: buildPdfBlob,
    downloadReceiptPdf: downloadReceiptPdf,
    shareReceiptPdf: shareReceiptPdf,
    _assemblePdf14: assemblePdf14
  };
})(window);
