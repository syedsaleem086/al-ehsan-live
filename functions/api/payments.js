import { hasPermission } from '../_lib/acl.js';
import {
  BLOCKED_KEYS,
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf,
  timingSafeEqualStr,
  isValidEmail
} from '../_lib/http.js';
import {
  getDb,
  isAdminSecretMatch,
  resolveAuthContext,
  toSqliteUtc
} from '../_lib/auth.js';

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
const ALLOW_METHODS = 'POST, OPTIONS';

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

async function resolveAdminStatus(request, env) {
  if (await isAdminSecretMatch(request, env)) {
    return { isAdmin: true, viaSession: false };
  }
  const authCtx = await resolveAuthContext(request, env);
  if (authCtx.authenticated && hasPermission(authCtx, 'AlEhsan::hundi_verify')) {
    return { isAdmin: true, viaSession: true };
  }
  return { isAdmin: false, viaSession: false };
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
      ...getCorsHeaders(req, env, ALLOW_METHODS)
    }
  });
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context.env;

  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const parsedBody = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsedBody.ok) {
    return jsonResponse({ ok: false, error: parsedBody.error }, parsedBody.status, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const body = parsedBody.data;

  // Authenticated resend email action: strictly look up canonical receipt in D1 or KV, never trust body.receipt
  if (body.action === 'resend_email') {
    const receiptId = sanitize(body.receiptId || '', 64);
    const providedToken = sanitize(body.receiptToken || body.token || req.headers.get('X-Receipt-Token') || '', 128);
    const adminCheck = await resolveAdminStatus(req, env);
    const isAdmin = adminCheck.isAdmin;

    if (isAdmin && adminCheck.viaSession) {
      const csrf = verifyCsrf(req, env);
      if (!csrf.ok) {
        return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }
    }

    if (!isAdmin) {
      const validFormat = VALID_RECEIPT_ID_RE.test(receiptId);
      const tokenOk = validFormat && providedToken ? await verifyReceiptToken(env, receiptId, providedToken) : false;
      if (!tokenOk) {
        return jsonResponse({ ok: false, error: 'unauthorized' }, 401, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }
    } else if (!VALID_RECEIPT_ID_RE.test(receiptId)) {
      return jsonResponse({ ok: false, error: 'invalid_receipt_id' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    const db = getDb(env);
    const kv = getReceiptsKv(env);
    if (!db && !kv) {
      return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    let storedReceipt = null;
    if (db) {
      try {
        const row = await db.prepare('SELECT payload_json FROM receipts_store WHERE id = ?').bind(receiptId).first();
        if (row && row.payload_json) {
          storedReceipt = JSON.parse(row.payload_json);
        }
      } catch {
        return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }
    }
    if (!storedReceipt && kv) {
      try {
        storedReceipt = await kv.get('rcpt:' + receiptId, 'json');
      } catch {
        return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }
    }

    if (!storedReceipt || typeof storedReceipt !== 'object' || Array.isArray(storedReceipt) || storedReceipt.receiptId !== receiptId) {
      return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }

    if (!isAdmin && storedReceipt.verified !== true) {
      return jsonResponse({ ok: true, receiptId, emailStatus: 'pending_verification' }, 200, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    const emailStatus = await sendReceiptEmail(env, storedReceipt);
    return jsonResponse({ ok: true, receiptId, emailStatus }, 200, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const rawNum = Number(body.amount);
  if (body.amount === null || body.amount === undefined || body.amount === '' || typeof body.amount === 'boolean' || !Number.isFinite(rawNum)) {
    return jsonResponse({ ok: false, error: 'invalid_amount' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const amount = Math.round(rawNum * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    return jsonResponse({ ok: false, error: 'invalid_amount' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const rawCurrency = body.currency !== undefined && body.currency !== null && String(body.currency).trim() !== ''
    ? String(body.currency).trim().toUpperCase()
    : 'INR';
  if (!(rawCurrency in VALID_CURRENCIES)) {
    return jsonResponse({ ok: false, error: 'unsupported_currency', allowed: Object.keys(VALID_CURRENCIES) }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const currency = rawCurrency;
  const fundCategory = VALID_FUNDS.has(body.fundCategory) ? body.fundCategory : 'sadaqa';
  const sourceType = VALID_SOURCES.has(body.sourceType) ? body.sourceType : 'hundi';
  const channel = VALID_CHANNELS.has(body.channel) ? body.channel : 'upi';
  const donorName = sanitize(body.donorName || 'Well-Wisher', 120) || 'Well-Wisher';
  const donorEmail = sanitize(body.donorEmail || '', 160).toLowerCase();

  if (donorEmail && !isValidEmail(donorEmail)) {
    return jsonResponse({ ok: false, error: 'invalid_email' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const breakdownResult = parseFundBreakdown(body.fundBreakdown, amount, fundCategory);
  if (!breakdownResult.ok) {
    return jsonResponse({ ok: false, error: breakdownResult.error }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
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

  const db = getDb(env);
  const kv = getReceiptsKv(env);
  let d1Persisted = false;
  let kvPersisted = false;

  if (db) {
    try {
      await db.prepare(
        `INSERT OR REPLACE INTO receipts_store (id, donor_email, currency, amount, fund_category, verified, payload_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        receiptId,
        donorEmail,
        currency,
        amount,
        fundCategory,
        receipt.verified ? 1 : 0,
        JSON.stringify(receipt),
        toSqliteUtc(nowDate.getTime())
      ).run();
      d1Persisted = true;
    } catch {
      d1Persisted = false;
    }
  }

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
      kvPersisted = true;
    } catch {
      kvPersisted = false;
    }
  }

  const persisted = d1Persisted || kvPersisted;
  const storage = d1Persisted ? 'd1' : (kvPersisted ? 'kv' : 'client_local');

  return jsonResponse({
    ok: true,
    persisted,
    storage,
    emailStatus,
    accessToken,
    receipt
  }, 201, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
}
