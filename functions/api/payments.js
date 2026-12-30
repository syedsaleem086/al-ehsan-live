const VALID_CURRENCIES = {
  INR: '₹',
  USD: '$',
  SAR: '﷼'
};
const VALID_FUNDS = new Set(['sadaqa', 'ahdiya', 'atiya', 'zakaat', 'khankah', 'madrasa']);
const VALID_CHANNELS = new Set(['upi', 'card', 'bank']);
const VALID_SOURCES = new Set(['hundi', 'announcement']);

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitize(val, maxLen) {
  return String(val || '').replace(/\u2014/g, '-').trim().slice(0, maxLen);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function generateReceiptId(nowDate) {
  const y = nowDate.getUTCFullYear();
  const m = String(nowDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(nowDate.getUTCDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return 'RG-' + y + m + d + '-' + suffix;
}

function generateTxRef(channel) {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0').toUpperCase();
  }
  const prefix = channel === 'upi' ? 'UPI' : (channel === 'bank' ? 'BNK' : 'PAY');
  return prefix + '-' + hex;
}

function buildReceiptEmailHtml(receipt) {
  const sym = VALID_CURRENCIES[receipt.currency] || receipt.currency + ' ';
  const amountText = sym + Number(receipt.amount).toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(receipt.amount) ? 0 : 2,
    maximumFractionDigits: 2
  });
  const breakdownRows = Object.entries(receipt.fundBreakdown || {})
    .filter(([, v]) => Number(v) > 0)
    .map(([k, v]) => '<tr><td style="padding:6px 0;color:#575148;text-transform:capitalize;">' + escHtml(k) + '</td><td style="padding:6px 0;text-align:right;font-weight:700;color:#1c1914;">' + escHtml(sym + Number(v).toLocaleString('en-US')) + '</td></tr>')
    .join('');

  return (
    '<!doctype html><html><body style="margin:0;padding:24px;background:#f8f4ea;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif;color:#1c1914;">' +
      '<div style="max-width:560px;margin:0 auto;background:#fffdf8;border:1px solid #d9c79e;border-radius:16px;overflow:hidden;">' +
        '<div style="background:linear-gradient(135deg,#0c4a38,#704904);padding:22px 24px;color:#fffdf6;text-align:center;">' +
          '<div style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#f3d796;font-weight:700;">Rahmat Group · Al-Ehsan Official</div>' +
          '<h1 style="margin:8px 0 4px;font-size:22px;">Digital Contribution Receipt</h1>' +
          '<div style="font-size:13px;opacity:0.9;">Receipt ID: <strong>' + escHtml(receipt.receiptId) + '</strong></div>' +
        '</div>' +
        '<div style="padding:24px;">' +
          '<div style="text-align:center;padding:16px;background:#f3ecdc;border-radius:12px;margin-bottom:18px;">' +
            '<div style="font-size:12px;color:#575148;text-transform:uppercase;letter-spacing:0.8px;">Total Contribution Received</div>' +
            '<div style="font-size:30px;font-weight:800;color:#0c4a38;margin-top:4px;">' + escHtml(amountText) + ' <span style="font-size:14px;font-weight:600;">(' + escHtml(receipt.currency) + ')</span></div>' +
          '</div>' +
          '<table style="width:100%;border-collapse:collapse;font-size:14px;">' +
            '<tr><td style="padding:7px 0;color:#575148;border-bottom:1px solid #eee5d3;">Donor Name</td><td style="padding:7px 0;text-align:right;font-weight:600;border-bottom:1px solid #eee5d3;">' + escHtml(receipt.donorName) + '</td></tr>' +
            '<tr><td style="padding:7px 0;color:#575148;border-bottom:1px solid #eee5d3;">Source</td><td style="padding:7px 0;text-align:right;font-weight:600;border-bottom:1px solid #eee5d3;">' + escHtml(receipt.sourceTitleEn) + '</td></tr>' +
            '<tr><td style="padding:7px 0;color:#575148;border-bottom:1px solid #eee5d3;">Primary Fund</td><td style="padding:7px 0;text-align:right;font-weight:600;text-transform:capitalize;border-bottom:1px solid #eee5d3;">' + escHtml(receipt.fundCategory) + '</td></tr>' +
            '<tr><td style="padding:7px 0;color:#575148;border-bottom:1px solid #eee5d3;">Payment Channel</td><td style="padding:7px 0;text-align:right;font-weight:600;text-transform:uppercase;border-bottom:1px solid #eee5d3;">' + escHtml(receipt.channel) + '</td></tr>' +
            '<tr><td style="padding:7px 0;color:#575148;border-bottom:1px solid #eee5d3;">Transaction Ref</td><td style="padding:7px 0;text-align:right;font-family:monospace;border-bottom:1px solid #eee5d3;">' + escHtml(receipt.txRef) + '</td></tr>' +
            '<tr><td style="padding:7px 0;color:#575148;">Date (UTC)</td><td style="padding:7px 0;text-align:right;">' + escHtml(receipt.createdAt) + '</td></tr>' +
          '</table>' +
          (breakdownRows ? '<div style="margin-top:16px;padding-top:12px;border-top:1px dashed #d9c79e;"><div style="font-size:12px;font-weight:700;color:#704904;text-transform:uppercase;margin-bottom:6px;">Fund Breakdown</div><table style="width:100%;border-collapse:collapse;font-size:13px;">' + breakdownRows + '</table></div>' : '') +
          '<p style="margin:22px 0 0;text-align:center;font-size:13px;color:#575148;">Jazakumullahu Khairan Katheeran. May Allah accept your Sadaqa and bless you abundantly.</p>' +
        '</div>' +
      '</div>' +
    '</body></html>'
  );
}

async function sendReceiptEmail(env, receipt) {
  if (!receipt.donorEmail || !isValidEmail(receipt.donorEmail)) {
    return 'no_email';
  }
  const apiKey = env && env.RESEND_API_KEY;
  if (!apiKey) {
    return 'not_configured';
  }
  const from = (env && env.RESEND_FROM) || 'Rahmat Group Receipts <receipts@al-ehsan.org>';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: [receipt.donorEmail],
        subject: 'Official Digital Receipt ' + receipt.receiptId + ' - Rahmat Group',
        html: buildReceiptEmailHtml(receipt)
      })
    });
    return res.ok ? 'sent' : 'email_failed';
  } catch (_) {
    return 'email_failed';
  }
}

function normalizeMap(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  const entries = Object.entries(obj);
  for (let i = 0; i < entries.length; i++) {
    const k = sanitize(entries[i][0], 40).toLowerCase();
    const v = Number(entries[i][1]);
    if (k && Number.isFinite(v) && v > 0) {
      out[k] = Math.round(v * 100) / 100;
    }
  }
  return out;
}

export async function onRequestOptions() {
  return jsonResponse({ ok: true }, 200);
}

export async function onRequestPost(context) {
  let body;
  try {
    body = await context.request.json();
  } catch (_) {
    return jsonResponse({ ok: false, error: 'invalid_json' }, 400);
  }

  // Optional resend email action for an existing receipt
  if (body.action === 'resend_email' && body.receipt && typeof body.receipt === 'object') {
    const emailStatus = await sendReceiptEmail(context.env, body.receipt);
    return jsonResponse({ ok: true, emailStatus }, 200);
  }

  const amount = Math.round(Number(body.amount) * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
    return jsonResponse({ ok: false, error: 'invalid_amount' }, 400);
  }

  const rawCurrency = body.currency !== undefined && body.currency !== null && String(body.currency).trim() !== ''
    ? String(body.currency).trim().toUpperCase()
    : 'INR';
  if (!Object.prototype.hasOwnProperty.call(VALID_CURRENCIES, rawCurrency)) {
    return jsonResponse({ ok: false, error: 'unsupported_currency', allowed: Object.keys(VALID_CURRENCIES) }, 400);
  }
  const currency = rawCurrency;
  const fundCategory = VALID_FUNDS.has(body.fundCategory) ? body.fundCategory : 'sadaqa';
  const sourceType = VALID_SOURCES.has(body.sourceType) ? body.sourceType : 'hundi';
  const channel = VALID_CHANNELS.has(body.channel) ? body.channel : 'upi';
  const donorName = sanitize(body.donorName || 'Well-Wisher', 120) || 'Well-Wisher';
  const donorEmail = sanitize(body.donorEmail || '', 160).toLowerCase();

  if (donorEmail && !isValidEmail(donorEmail)) {
    return jsonResponse({ ok: false, error: 'invalid_email' }, 400);
  }

  const nowDate = new Date();
  const receiptId = generateReceiptId(nowDate);
  const customRef = sanitize(body.txRef || '', 64);
  const txRef = customRef || generateTxRef(channel);

  const fundBreakdown = normalizeMap(body.fundBreakdown);
  if (!Object.keys(fundBreakdown).length) {
    fundBreakdown[fundCategory] = amount;
  }
  const occasionBreakdown = normalizeMap(body.occasionBreakdown);

  const receipt = {
    receiptId,
    amount,
    currency,
    fundCategory,
    fundBreakdown,
    occasionBreakdown,
    sourceType,
    announcementId: sanitize(body.announcementId || '', 80),
    sourceTitleEn: sanitize(
      body.sourceTitleEn || (sourceType === 'hundi' ? 'Digital Hundi Transfer to Rahmat Group' : 'Rahmat Group Direct Contribution'),
      180
    ),
    sourceTitleUr: sanitize(
      body.sourceTitleUr || (sourceType === 'hundi' ? 'ڈیجیٹل ہنڈی سے رحمت گروپ کو منتقلی' : 'رحمت گروپ براہِ راست تعاون'),
      220
    ),
    donorName,
    donorEmail,
    channel,
    txRef,
    note: sanitize(body.note || '', 280),
    entriesCount: Math.max(0, Math.min(10000, parseInt(body.entriesCount || 0, 10) || 0)),
    createdAt: nowDate.toISOString(),
    createdAtMs: nowDate.getTime(),
    verified: true
  };

  const emailStatus = await sendReceiptEmail(context.env, receipt);
  receipt.emailStatus = emailStatus;

  const kv = context.env && context.env.AE_KV;
  let persisted = false;
  if (kv) {
    try {
      await kv.put('rcpt:' + receiptId, JSON.stringify(receipt));

      // Maintain global ledger index (most recent 500 receipts)
      const ledgerRaw = await kv.get('rcpt:ledger', 'json');
      const ledgerIds = Array.isArray(ledgerRaw) ? ledgerRaw : [];
      const nextLedger = [receiptId, ...ledgerIds.filter((x) => x !== receiptId)].slice(0, 500);
      await kv.put('rcpt:ledger', JSON.stringify(nextLedger));

      // Maintain per-email index if donor provided email
      if (donorEmail) {
        const emailKey = 'rcpt:email:' + donorEmail;
        const emRaw = await kv.get(emailKey, 'json');
        const emIds = Array.isArray(emRaw) ? emRaw : [];
        const nextEm = [receiptId, ...emIds.filter((x) => x !== receiptId)].slice(0, 150);
        await kv.put(emailKey, JSON.stringify(nextEm));
      }
      persisted = true;
    } catch (_) {
      persisted = false;
    }
  }

  return jsonResponse({
    ok: true,
    persisted,
    storage: kv && persisted ? 'kv' : 'client_local',
    emailStatus,
    receipt
  }, 201);
}
