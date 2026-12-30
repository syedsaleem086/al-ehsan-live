const VALID_CURRENCIES = Object.assign(Object.create(null), {
  AUD: 'A$',
  USD: '$',
  GBP: '£',
  INR: '₹',
  EUR: '€',
  CAD: 'C$',
  PKR: 'Rs ',
  AED: 'AED ',
  SAR: '﷼'
});
const VALID_FUNDS = new Set(['sadaqa', 'ahdiya', 'atiya', 'zakaat', 'khankah', 'madrasa']);
const VALID_CHANNELS = new Set(['upi', 'card', 'bank']);
const VALID_SOURCES = new Set(['hundi', 'announcement']);
const MAX_BODY_BYTES = 32 * 1024;
const MAX_AMOUNT = 1000000;
const VALID_RECEIPT_ID_RE = /^RG-\d{8}-[A-HJ-NP-Z2-9]{4,12}$/;
const STRIPE_SESSION_ID_RE = /^cs_(test|live)_[A-Za-z0-9_]{10,200}$/;
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOW_METHODS = 'POST, OPTIONS';
const ALLOW_HEADERS = 'Content-Type, Authorization, X-Admin-Secret, X-RG-Admin-Key, X-Receipt-Token, X-Payment-Webhook-Secret';

function getCorsHeaders(request, env) {
  const headers = { Vary: 'Origin' };
  if (!request) return headers;
  const origin = request.headers.get('Origin') || '';
  if (!origin) return headers;

  const allowed = new Set();
  try {
    allowed.add(new URL(request.url).origin);
  } catch {}

  const extra = env && typeof env.ALLOWED_ORIGINS === 'string' ? env.ALLOWED_ORIGINS : '';
  if (extra) {
    const parts = extra.split(',');
    for (let i = 0; i < parts.length; i++) {
      const o = parts[i].trim();
      if (o && o !== '*') allowed.add(o);
    }
  }

  if (allowed.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = ALLOW_METHODS;
    headers['Access-Control-Allow-Headers'] = ALLOW_HEADERS;
  }
  return headers;
}

function isDisallowedOrigin(request, env) {
  const origin = request ? (request.headers.get('Origin') || '') : '';
  if (!origin) return false;
  return !getCorsHeaders(request, env)['Access-Control-Allow-Origin'];
}

function jsonResponse(payload, status = 200, request = null, env = null) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...getCorsHeaders(request, env)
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
  return String(val || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\u2014/g, '-')
    .trim()
    .slice(0, maxLen);
}

function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  if (email.length < 5 || email.length > 160) return false;
  if (/[\s\r\n]/.test(email)) return false;
  const at = email.indexOf('@');
  if (at <= 0 || at !== email.lastIndexOf('@')) return false;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (local.length > 64 || domain.length < 4 || domain.length > 253) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) return false;
  const lastDot = domain.lastIndexOf('.');
  if (lastDot <= 0) return false;
  const tld = domain.slice(lastDot + 1);
  return tld.length >= 2 && /^[a-zA-Z]+$/.test(tld);
}

async function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const enc = new TextEncoder();
  const ha = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(a)));
  const hb = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(b)));
  if (crypto.subtle && typeof crypto.subtle.timingSafeEqual === 'function') {
    return crypto.subtle.timingSafeEqual(ha, hb);
  }
  let diff = 0;
  for (let i = 0; i < ha.byteLength; i++) {
    diff |= ha[i] ^ hb[i];
  }
  return diff === 0;
}

function getAdminSecrets(env) {
  const out = [];
  if (!env || typeof env !== 'object') return out;
  const candidates = [env.ADMIN_SECRET, env.RG_ADMIN_KEY];
  for (let i = 0; i < candidates.length; i++) {
    const val = typeof candidates[i] === 'string' ? candidates[i].trim() : '';
    if (val && !out.includes(val)) out.push(val);
  }
  return out;
}

async function isAdminRequest(request, env) {
  const secrets = getAdminSecrets(env);
  if (!secrets.length) return false;

  const provided = [];
  const auth = request.headers.get('Authorization') || '';
  if (/^bearer\s+/i.test(auth)) {
    const tok = auth.replace(/^bearer\s+/i, '').trim();
    if (tok) provided.push(tok);
  }
  const xAdmin = (request.headers.get('X-Admin-Secret') || '').trim();
  if (xAdmin) provided.push(xAdmin);
  const xRg = (request.headers.get('X-RG-Admin-Key') || '').trim();
  if (xRg) provided.push(xRg);
  if (!provided.length) return false;

  let matched = false;
  for (let i = 0; i < provided.length; i++) {
    for (let j = 0; j < secrets.length; j++) {
      if (await timingSafeEqualStr(provided[i], secrets[j])) {
        matched = true;
      }
    }
  }
  return matched;
}

function getHmacSecret(env) {
  if (!env || typeof env !== 'object') return '';
  const candidates = [env.RECEIPT_HMAC_SECRET, env.ADMIN_SECRET, env.RG_ADMIN_KEY];
  for (let i = 0; i < candidates.length; i++) {
    const val = typeof candidates[i] === 'string' ? candidates[i].trim() : '';
    if (val) return val;
  }
  return '';
}

async function signReceiptToken(env, receiptId) {
  const secret = getHmacSecret(env);
  if (!secret || !receiptId) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('receipt:' + receiptId)));
  let hex = '';
  for (let i = 0; i < sig.length; i++) {
    hex += sig[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function verifyReceiptToken(env, receiptId, token) {
  if (!receiptId || typeof token !== 'string') return false;
  const cleaned = token.trim();
  if (!cleaned) return false;
  const expected = await signReceiptToken(env, receiptId);
  if (!expected) return false;
  return timingSafeEqualStr(cleaned, expected);
}

function getReceiptsKv(env) {
  return (env && (env.RECEIPTS_KV || env.AE_KV)) || null;
}

async function readJsonBody(request, maxBytes = MAX_BODY_BYTES) {
  const cl = request.headers.get('Content-Length');
  if (cl !== null) {
    const n = Number(cl);
    if (Number.isFinite(n) && n > maxBytes) {
      return { ok: false, status: 413, error: 'payload_too_large' };
    }
  }

  let raw = '';
  if (request.body && typeof request.body.getReader === 'function') {
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
          try { await reader.cancel(); } catch {}
          return { ok: false, status: 413, error: 'payload_too_large' };
        }
        raw += decoder.decode(value, { stream: true });
      }
      raw += decoder.decode();
    } catch {
      return { ok: false, status: 400, error: 'invalid_body' };
    }
  } else {
    try {
      raw = await request.text();
    } catch {
      return { ok: false, status: 400, error: 'invalid_body' };
    }
    if (new TextEncoder().encode(raw).byteLength > maxBytes) {
      return { ok: false, status: 413, error: 'payload_too_large' };
    }
  }

  if (!raw.trim()) {
    return { ok: false, status: 400, error: 'invalid_json' };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'invalid_json' };
    }
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, status: 400, error: 'invalid_json' };
  }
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
  const isVerified = receipt.verified === true;
  const heading = isVerified ? 'Digital Contribution Receipt' : 'Contribution Submission (Pending Verification)';
  const amountLabel = isVerified ? 'Total Contribution Received' : 'Submitted Amount (Unverified)';
  const breakdownRows = Object.entries(receipt.fundBreakdown || {})
    .filter(([, v]) => Number(v) > 0)
    .map(([k, v]) => '<tr><td style="padding:6px 0;color:#575148;text-transform:capitalize;">' + escHtml(k) + '</td><td style="padding:6px 0;text-align:right;font-weight:700;color:#1c1914;">' + escHtml(sym + Number(v).toLocaleString('en-US')) + '</td></tr>')
    .join('');

  return (
    '<!doctype html><html><body style="margin:0;padding:24px;background:#f8f4ea;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif;color:#1c1914;">' +
      '<div style="max-width:560px;margin:0 auto;background:#fffdf8;border:1px solid #d9c79e;border-radius:16px;overflow:hidden;">' +
        '<div style="background:linear-gradient(135deg,#0c4a38,#704904);padding:22px 24px;color:#fffdf6;text-align:center;">' +
          '<div style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#f3d796;font-weight:700;">Rahmat Group · Al-Ehsan Official</div>' +
          '<h1 style="margin:8px 0 4px;font-size:22px;">' + escHtml(heading) + '</h1>' +
          '<div style="font-size:13px;opacity:0.9;">Receipt ID: <strong>' + escHtml(receipt.receiptId) + '</strong></div>' +
        '</div>' +
        '<div style="padding:24px;">' +
          '<div style="text-align:center;padding:16px;background:#f3ecdc;border-radius:12px;margin-bottom:18px;">' +
            '<div style="font-size:12px;color:#575148;text-transform:uppercase;letter-spacing:0.8px;">' + escHtml(amountLabel) + '</div>' +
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
  if (!receipt || !receipt.donorEmail || !isValidEmail(receipt.donorEmail)) {
    return 'no_email';
  }
  const apiKey = env && typeof env.RESEND_API_KEY === 'string' ? env.RESEND_API_KEY.trim() : '';
  if (!apiKey) {
    return 'not_configured';
  }
  const from = (env && env.RESEND_FROM) || 'Rahmat Group Receipts <receipts@al-ehsan.org>';
  const subjectPrefix = receipt.verified === true ? 'Official Digital Receipt ' : 'Contribution Submission ';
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
        subject: subjectPrefix + receipt.receiptId + ' - Rahmat Group',
        html: buildReceiptEmailHtml(receipt)
      })
    });
    return res.ok ? 'sent' : 'email_failed';
  } catch {
    return 'email_failed';
  }
}

function parseFundBreakdown(raw, expectedAmount, fallbackFund) {
  const out = Object.create(null);
  if (raw === undefined || raw === null) {
    out[fallbackFund] = expectedAmount;
    return { ok: true, map: out };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'invalid_fund_breakdown' };
  }
  const keys = Object.keys(raw);
  if (!keys.length) {
    out[fallbackFund] = expectedAmount;
    return { ok: true, map: out };
  }
  if (keys.length > 12) {
    return { ok: false, error: 'invalid_fund_breakdown' };
  }

  let totalCents = 0;
  for (let i = 0; i < keys.length; i++) {
    const rawKey = keys[i];
    if (BLOCKED_KEYS.has(rawKey)) {
      return { ok: false, error: 'invalid_fund_breakdown' };
    }
    const k = sanitize(rawKey, 40).toLowerCase();
    if (!VALID_FUNDS.has(k)) {
      return { ok: false, error: 'invalid_fund_category' };
    }
    const rawVal = raw[rawKey];
    if (rawVal === null || rawVal === undefined || rawVal === '' || typeof rawVal === 'boolean') {
      return { ok: false, error: 'invalid_fund_breakdown' };
    }
    const v = Number(rawVal);
    if (!Number.isFinite(v) || v < 0 || v > MAX_AMOUNT) {
      return { ok: false, error: 'invalid_fund_breakdown' };
    }
    const cents = Math.round(v * 100);
    totalCents += cents;
    if (cents > 0) {
      out[k] = Math.round(((out[k] || 0) * 100 + cents)) / 100;
    }
  }

  if (!Object.keys(out).length) {
    return { ok: false, error: 'invalid_fund_breakdown' };
  }
  const expectedCents = Math.round(expectedAmount * 100);
  if (Math.abs(totalCents - expectedCents) > 1) {
    return { ok: false, error: 'fund_breakdown_mismatch' };
  }
  return { ok: true, map: out };
}

function normalizeOccasionMap(obj) {
  const out = Object.create(null);
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  const keys = Object.keys(obj);
  let count = 0;
  for (let i = 0; i < keys.length && count < 20; i++) {
    const rawKey = keys[i];
    if (BLOCKED_KEYS.has(rawKey)) continue;
    const k = sanitize(rawKey, 40).toLowerCase();
    const rawVal = obj[rawKey];
    if (rawVal === null || rawVal === '' || typeof rawVal === 'boolean') continue;
    const v = Number(rawVal);
    if (k && Number.isFinite(v) && v >= 0 && v <= MAX_AMOUNT) {
      if (v > 0) {
        out[k] = Math.round(v * 100) / 100;
        count++;
      }
    }
  }
  return out;
}

async function verifyPaymentServerSide(request, env, body, amount, currency) {
  const stripeKey = env && typeof env.STRIPE_SECRET_KEY === 'string' ? env.STRIPE_SECRET_KEY.trim() : '';
  const stripeSessionId = typeof body.stripeSessionId === 'string' ? body.stripeSessionId.trim() : '';

  if (stripeKey && stripeSessionId) {
    if (!STRIPE_SESSION_ID_RE.test(stripeSessionId)) {
      return { verified: false, verificationStatus: 'invalid_gateway_session', gatewayRef: '' };
    }
    try {
      const res = await fetch('https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(stripeSessionId), {
        method: 'GET',
        headers: { Authorization: 'Bearer ' + stripeKey }
      });
      if (!res.ok) {
        return { verified: false, verificationStatus: 'gateway_verification_failed', gatewayRef: '' };
      }
      const session = await res.json();
      const paid = session && session.payment_status === 'paid';
      const curOk = session && typeof session.currency === 'string' && session.currency.toUpperCase() === currency;
      const amtOk = session && Number.isFinite(Number(session.amount_total)) && Number(session.amount_total) === Math.round(amount * 100);
      if (paid && curOk && amtOk) {
        return { verified: true, verificationStatus: 'gateway_verified', gatewayRef: stripeSessionId };
      }
      return { verified: false, verificationStatus: 'gateway_mismatch', gatewayRef: '' };
    } catch {
      return { verified: false, verificationStatus: 'gateway_verification_error', gatewayRef: '' };
    }
  }

  const webhookSecret = env && typeof env.PAYMENT_WEBHOOK_SECRET === 'string' ? env.PAYMENT_WEBHOOK_SECRET.trim() : '';
  const providedWebhookSecret = (request.headers.get('X-Payment-Webhook-Secret') || '').trim();
  if (webhookSecret && providedWebhookSecret && body.verified === true) {
    if (await timingSafeEqualStr(providedWebhookSecret, webhookSecret)) {
      return { verified: true, verificationStatus: 'webhook_verified', gatewayRef: '' };
    }
  }

  return { verified: false, verificationStatus: 'unverified_client_submission', gatewayRef: '' };
}

export async function onRequestOptions(context) {
  const req = context && context.request;
  const env = context && context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }
  return new Response(null, {
    status: 204,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...getCorsHeaders(req, env)
    }
  });
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context.env;

  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const parsedBody = await readJsonBody(req);
  if (!parsedBody.ok) {
    return jsonResponse({ ok: false, error: parsedBody.error }, parsedBody.status, req, env);
  }
  const body = parsedBody.data;

  // Authenticated resend email action: strictly look up canonical receipt in KV, never trust body.receipt
  if (body.action === 'resend_email') {
    const receiptId = sanitize(body.receiptId || '', 64);
    const providedToken = sanitize(body.receiptToken || body.token || req.headers.get('X-Receipt-Token') || '', 128);
    const isAdmin = await isAdminRequest(req, env);

    if (!isAdmin) {
      const validFormat = VALID_RECEIPT_ID_RE.test(receiptId);
      const tokenOk = validFormat && providedToken ? await verifyReceiptToken(env, receiptId, providedToken) : false;
      if (!tokenOk) {
        return jsonResponse({ ok: false, error: 'unauthorized' }, 401, req, env);
      }
    } else if (!VALID_RECEIPT_ID_RE.test(receiptId)) {
      return jsonResponse({ ok: false, error: 'invalid_receipt_id' }, 400, req, env);
    }

    const kv = getReceiptsKv(env);
    if (!kv) {
      return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404, req, env);
    }
    let storedReceipt;
    try {
      storedReceipt = await kv.get('rcpt:' + receiptId, 'json');
    } catch {
      return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env);
    }
    if (!storedReceipt || typeof storedReceipt !== 'object' || Array.isArray(storedReceipt) || storedReceipt.receiptId !== receiptId) {
      return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404, req, env);
    }

    // Do not allow non-admin donors to spam arbitrary addresses with unverified submissions
    if (!isAdmin && storedReceipt.verified !== true) {
      return jsonResponse({ ok: true, receiptId, emailStatus: 'pending_verification' }, 200, req, env);
    }
    const emailStatus = await sendReceiptEmail(env, storedReceipt);
    return jsonResponse({ ok: true, receiptId, emailStatus }, 200, req, env);
  }

  const rawNum = Number(body.amount);
  if (body.amount === null || body.amount === undefined || body.amount === '' || typeof body.amount === 'boolean' || !Number.isFinite(rawNum)) {
    return jsonResponse({ ok: false, error: 'invalid_amount' }, 400, req, env);
  }
  const amount = Math.round(rawNum * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    return jsonResponse({ ok: false, error: 'invalid_amount' }, 400, req, env);
  }

  const rawCurrency = body.currency !== undefined && body.currency !== null && String(body.currency).trim() !== ''
    ? String(body.currency).trim().toUpperCase()
    : 'INR';
  if (!(rawCurrency in VALID_CURRENCIES)) {
    return jsonResponse({ ok: false, error: 'unsupported_currency', allowed: Object.keys(VALID_CURRENCIES) }, 400, req, env);
  }
  const currency = rawCurrency;
  const fundCategory = VALID_FUNDS.has(body.fundCategory) ? body.fundCategory : 'sadaqa';
  const sourceType = VALID_SOURCES.has(body.sourceType) ? body.sourceType : 'hundi';
  const channel = VALID_CHANNELS.has(body.channel) ? body.channel : 'upi';
  const donorName = sanitize(body.donorName || 'Well-Wisher', 120) || 'Well-Wisher';
  const donorEmail = sanitize(body.donorEmail || '', 160).toLowerCase();

  if (donorEmail && !isValidEmail(donorEmail)) {
    return jsonResponse({ ok: false, error: 'invalid_email' }, 400, req, env);
  }

  const breakdownResult = parseFundBreakdown(body.fundBreakdown, amount, fundCategory);
  if (!breakdownResult.ok) {
    return jsonResponse({ ok: false, error: breakdownResult.error }, 400, req, env);
  }
  const fundBreakdown = Object.assign({}, breakdownResult.map);
  const occasionBreakdown = Object.assign({}, normalizeOccasionMap(body.occasionBreakdown));

  const verification = await verifyPaymentServerSide(req, env, body, amount, currency);

  const nowDate = new Date();
  const receiptId = generateReceiptId(nowDate);
  const customRef = sanitize(body.txRef || '', 64);
  const txRef = verification.gatewayRef || customRef || generateTxRef(channel);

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
    verified: verification.verified,
    verificationStatus: verification.verificationStatus
  };

  // Only auto-dispatch receipt email after server-side payment verification
  const emailStatus = verification.verified
    ? await sendReceiptEmail(env, receipt)
    : (donorEmail ? 'pending_verification' : 'no_email');
  receipt.emailStatus = emailStatus;

  const accessToken = await signReceiptToken(env, receiptId);

  const kv = getReceiptsKv(env);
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
    } catch {
      persisted = false;
    }
  }

  return jsonResponse({
    ok: true,
    persisted,
    storage: kv && persisted ? 'kv' : 'client_local',
    emailStatus,
    accessToken,
    receipt
  }, 201, req, env);
}
