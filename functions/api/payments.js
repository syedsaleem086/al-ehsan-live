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
  requireAuth,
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
const VALID_RECEIPT_ID_RE = /^RG-\d{8}-[A-HJ-NP-Z2-9]{4,24}$/;
const STRIPE_SESSION_ID_RE = /^cs_(test|live)_[A-Za-z0-9_]{10,200}$/;
const SAFE_TX_REF_RE = /^[A-Za-z0-9][A-Za-z0-9_\-./: ]{0,63}$/;
const ALLOW_METHODS = 'POST, OPTIONS';
const EXTERNAL_FETCH_TIMEOUT_MS = 5000;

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

// Neutralize leading spreadsheet formula triggers (CWE-1236) at ingestion
function sanitizeCsvSafe(val, maxLen) {
  const cleaned = sanitize(val, maxLen);
  return cleaned.replace(/^[=+\-@\t\r]+/, '').trim().slice(0, maxLen);
}

function sanitizeTxRef(val) {
  const cleaned = sanitizeCsvSafe(val, 64).replace(/[^A-Za-z0-9_\-./: ]/g, '').trim();
  if (!cleaned || !SAFE_TX_REF_RE.test(cleaned)) return '';
  return cleaned;
}

function getFetchSignal(ms = EXTERNAL_FETCH_TIMEOUT_MS) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(ms);
  }
  return undefined;
}

function getReceiptsKv(env) {
  return (env && (env.RECEIPTS_KV || env.AE_KV)) || null;
}

// 16 CSPRNG characters from a 32-char unambiguous alphabet = 80 bits of entropy per UTC day
function generateReceiptId(nowDate) {
  const y = nowDate.getUTCFullYear();
  const m = String(nowDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(nowDate.getUTCDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += chars[bytes[i] & 31];
  }
  return 'RG-' + y + m + d + '-' + suffix;
}

function generateTxRef(channel) {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0').toUpperCase();
  }
  const prefix = channel === 'upi' ? 'UPI' : (channel === 'bank' ? 'BNK' : 'PAY');
  return prefix + '-' + hex;
}

function isReceiptOwnedByUser(receipt, user) {
  if (!receipt || typeof receipt !== 'object' || !user) return false;
  if (receipt.userId && user.id) {
    return String(receipt.userId) === String(user.id);
  }
  // Legacy receipts created prior to userId binding fall back to verified session email match
  const rEmail = typeof receipt.donorEmail === 'string' ? receipt.donorEmail.trim().toLowerCase() : '';
  const uEmail = typeof user.email === 'string' ? user.email.trim().toLowerCase() : '';
  return Boolean(rEmail && uEmail && rEmail === uEmail);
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
    const fetchOpts = {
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
    };
    const signal = getFetchSignal();
    if (signal) fetchOpts.signal = signal;
    const res = await fetch('https://api.resend.com/emails', fetchOpts);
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

async function isTrustedWebhookRequest(request, env) {
  const webhookSecret = env && typeof env.PAYMENT_WEBHOOK_SECRET === 'string' ? env.PAYMENT_WEBHOOK_SECRET.trim() : '';
  const providedWebhookSecret = (request.headers.get('X-Payment-Webhook-Secret') || '').trim();
  if (!webhookSecret || !providedWebhookSecret) return false;
  return timingSafeEqualStr(providedWebhookSecret, webhookSecret);
}

async function checkStripeSessionRedeemed(db, kv, stripeSessionId) {
  if (!stripeSessionId) return false;
  if (db) {
    try {
      await db.prepare(
        `CREATE TABLE IF NOT EXISTS payment_gateway_refs (
           gateway_ref TEXT PRIMARY KEY,
           receipt_id TEXT NOT NULL,
           created_at TEXT NOT NULL
         )`
      ).run();
      const lockRow = await db
        .prepare('SELECT receipt_id FROM payment_gateway_refs WHERE gateway_ref = ? LIMIT 1')
        .bind(stripeSessionId)
        .first();
      if (lockRow && lockRow.receipt_id) return true;
    } catch {
      // Fall through to receipts_store check
    }
    try {
      const legacyRow = await db
        .prepare("SELECT id FROM receipts_store WHERE json_extract(payload_json, '$.gatewayRef') = ? OR json_extract(payload_json, '$.txRef') = ? LIMIT 1")
        .bind(stripeSessionId, stripeSessionId)
        .first();
      if (legacyRow && legacyRow.id) return true;
    } catch {
      // Ignore if json_extract is unavailable
    }
  }
  if (kv) {
    try {
      const existing = await kv.get('rcpt:stripe:' + stripeSessionId);
      if (existing) return true;
    } catch {
      // Ignore KV read error
    }
  }
  return false;
}

async function verifyStripeCheckoutSession(env, stripeSessionId) {
  const stripeKey = env && typeof env.STRIPE_SECRET_KEY === 'string' ? env.STRIPE_SECRET_KEY.trim() : '';
  if (!stripeKey) {
    return { ok: false, status: 503, error: 'gateway_not_configured' };
  }
  if (!STRIPE_SESSION_ID_RE.test(stripeSessionId)) {
    return { ok: false, status: 400, error: 'invalid_gateway_session' };
  }
  try {
    const fetchOpts = {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + stripeKey }
    };
    const signal = getFetchSignal();
    if (signal) fetchOpts.signal = signal;
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(stripeSessionId), fetchOpts);
    if (!res.ok) {
      return { ok: false, status: 400, error: 'gateway_verification_failed' };
    }
    const session = await res.json();
    if (!session || session.payment_status !== 'paid') {
      return { ok: false, status: 402, error: 'payment_not_completed' };
    }
    const currency = typeof session.currency === 'string' ? session.currency.trim().toUpperCase() : '';
    const amountTotal = Number(session.amount_total);
    if (!(currency in VALID_CURRENCIES) || !Number.isFinite(amountTotal) || amountTotal <= 0) {
      return { ok: false, status: 400, error: 'gateway_mismatch' };
    }
    const amount = Math.round(amountTotal) / 100;
    if (amount <= 0 || amount > MAX_AMOUNT) {
      return { ok: false, status: 400, error: 'gateway_mismatch' };
    }
    const customerEmail = sanitize(
      (session.customer_details && session.customer_details.email) || session.customer_email || '',
      160
    ).toLowerCase();
    const customerName = sanitizeCsvSafe(
      (session.customer_details && session.customer_details.name) || '',
      120
    );
    const metadata = (session.metadata && typeof session.metadata === 'object' && !Array.isArray(session.metadata))
      ? session.metadata
      : {};

    return {
      ok: true,
      gatewayRef: stripeSessionId,
      amount,
      currency,
      customerEmail: isValidEmail(customerEmail) ? customerEmail : '',
      customerName,
      metadata
    };
  } catch {
    return { ok: false, status: 502, error: 'gateway_verification_error' };
  }
}

async function loadCanonicalReceipt(db, kv, receiptId) {
  let storedReceipt = null;
  let d1Failed = false;
  let kvFailed = false;

  if (db) {
    try {
      const row = await db.prepare('SELECT payload_json FROM receipts_store WHERE id = ?').bind(receiptId).first();
      if (row && row.payload_json) {
        try {
          const parsed = JSON.parse(row.payload_json);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            storedReceipt = parsed;
          }
        } catch {
          d1Failed = true;
        }
      }
    } catch {
      d1Failed = true;
    }
  }

  if (!storedReceipt && kv) {
    try {
      const kvVal = await kv.get('rcpt:' + receiptId, 'json');
      if (kvVal && typeof kvVal === 'object' && !Array.isArray(kvVal)) {
        storedReceipt = kvVal;
      }
    } catch {
      kvFailed = true;
    }
  }

  const allConfiguredFailed = Boolean((db ? d1Failed : true) && (kv ? kvFailed : true) && (db || kv));
  return { storedReceipt, allConfiguredFailed };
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
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);

  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const parsedBody = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsedBody.ok) {
    return jsonResponse({ ok: false, error: parsedBody.error }, parsedBody.status, req, env, cors);
  }
  const body = parsedBody.data;

  // Action: resend_email - strictly requires authenticated session (or admin secret) and server-side canonical receipt lookup
  if (body.action === 'resend_email') {
    const viaAdminSecret = await isAdminSecretMatch(req, env);
    let auth = null;
    let isHundiAdmin = viaAdminSecret;

    if (!viaAdminSecret) {
      auth = await requireAuth(req, env);
      if (!auth.ok) return auth.response;

      const csrf = verifyCsrf(req, env);
      if (!csrf.ok) {
        return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
      }
      isHundiAdmin = hasPermission(auth, 'AlEhsan::hundi_verify');
    }

    const receiptId = sanitize(body.receiptId || '', 64);
    if (!VALID_RECEIPT_ID_RE.test(receiptId)) {
      return jsonResponse({ ok: false, error: 'invalid_receipt_id' }, 400, req, env, cors);
    }

    const db = getDb(env);
    const kv = getReceiptsKv(env);
    if (!db && !kv) {
      return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404, req, env, cors);
    }

    // Never read or relay client-supplied body.receipt; load canonical server-side record only
    const { storedReceipt, allConfiguredFailed } = await loadCanonicalReceipt(db, kv, receiptId);
    if (allConfiguredFailed) {
      return jsonResponse({ ok: false, error: 'storage_error' }, 500, req, env, cors);
    }
    if (!storedReceipt || storedReceipt.receiptId !== receiptId) {
      return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404, req, env, cors);
    }

    if (!isHundiAdmin && !isReceiptOwnedByUser(storedReceipt, auth && auth.user)) {
      return jsonResponse({ ok: false, error: 'forbidden' }, 403, req, env, cors);
    }

    if (!isHundiAdmin && storedReceipt.verified !== true) {
      return jsonResponse({ ok: true, receiptId, emailStatus: 'pending_verification' }, 200, req, env, cors);
    }

    const emailStatus = await sendReceiptEmail(env, storedReceipt);
    return jsonResponse({ ok: true, receiptId, emailStatus }, 200, req, env, cors);
  }

  // Payment creation & verification: strictly require authenticated user session (+ CSRF) or trusted payment webhook secret
  const isWebhook = await isTrustedWebhookRequest(req, env);
  let auth = null;
  if (!isWebhook) {
    auth = await requireAuth(req, env);
    if (!auth.ok) return auth.response;

    const csrf = verifyCsrf(req, env);
    if (!csrf.ok) {
      return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
    }
  }

  const db = getDb(env);
  const kv = getReceiptsKv(env);
  const stripeSessionId = typeof body.stripeSessionId === 'string' ? body.stripeSessionId.trim() : '';

  let amount;
  let currency;
  let fundCategory;
  let fundBreakdown;
  let sourceType = VALID_SOURCES.has(body.sourceType) ? body.sourceType : 'hundi';
  let channel = VALID_CHANNELS.has(body.channel) ? body.channel : 'upi';
  let donorName;
  let donorEmail;
  let ownerUserId = auth && auth.user ? auth.user.id : '';
  let announcementId = sanitize(body.announcementId || '', 80);
  let sourceTitleEn = sanitizeCsvSafe(
    body.sourceTitleEn || (sourceType === 'hundi' ? 'Digital Hundi Transfer to Rahmat Group' : 'Rahmat Group Direct Contribution'),
    180
  );
  let sourceTitleUr = sanitizeCsvSafe(
    body.sourceTitleUr || (sourceType === 'hundi' ? 'ڈیجیٹل ہنڈی سے رحمت گروپ کو منتقلی' : 'رحمت گروپ براہِ راست تعاون'),
    220
  );
  let verification = { verified: false, verificationStatus: 'unverified_client_submission', gatewayRef: '' };

  if (stripeSessionId) {
    // Reject already-redeemed Stripe Checkout sessions immediately (anti-replay)
    if (await checkStripeSessionRedeemed(db, kv, stripeSessionId)) {
      return jsonResponse({ ok: false, error: 'stripe_session_already_redeemed' }, 409, req, env, cors);
    }

    const stripeCheck = await verifyStripeCheckoutSession(env, stripeSessionId);
    if (!stripeCheck.ok) {
      return jsonResponse({ ok: false, error: stripeCheck.error }, stripeCheck.status, req, env, cors);
    }

    // Reject if client-submitted amount/currency contradicts Stripe's authoritative totals
    if (body.amount !== undefined && body.amount !== null && body.amount !== '') {
      const clientAmt = Math.round(Number(body.amount) * 100);
      const stripeAmt = Math.round(stripeCheck.amount * 100);
      if (!Number.isFinite(clientAmt) || clientAmt !== stripeAmt) {
        return jsonResponse({ ok: false, error: 'gateway_mismatch' }, 400, req, env, cors);
      }
    }
    if (body.currency !== undefined && body.currency !== null && String(body.currency).trim() !== '') {
      if (String(body.currency).trim().toUpperCase() !== stripeCheck.currency) {
        return jsonResponse({ ok: false, error: 'gateway_mismatch' }, 400, req, env, cors);
      }
    }

    // Bind owner user & donor email strictly from authenticated server session + Stripe verified session
    const meta = stripeCheck.metadata || {};
    const metaUserId = sanitize(meta.userId || '', 128);
    if (auth && auth.user) {
      const sessionEmail = String(auth.user.email || '').trim().toLowerCase();
      if (metaUserId && metaUserId !== auth.user.id) {
        return jsonResponse({ ok: false, error: 'gateway_donor_mismatch' }, 403, req, env, cors);
      }
      if (stripeCheck.customerEmail && sessionEmail && stripeCheck.customerEmail !== sessionEmail) {
        return jsonResponse({ ok: false, error: 'gateway_donor_mismatch' }, 403, req, env, cors);
      }
      ownerUserId = auth.user.id;
      donorEmail = sessionEmail;
      donorName = sanitizeCsvSafe(stripeCheck.customerName || auth.user.displayName || 'Well-Wisher', 120) || 'Well-Wisher';
    } else {
      ownerUserId = metaUserId;
      donorEmail = stripeCheck.customerEmail;
      donorName = sanitizeCsvSafe(stripeCheck.customerName || meta.donorName || 'Well-Wisher', 120) || 'Well-Wisher';
    }

    // Authoritative values strictly from Stripe session & metadata
    amount = stripeCheck.amount;
    currency = stripeCheck.currency;
    channel = 'card';
    if (VALID_SOURCES.has(meta.sourceType)) sourceType = meta.sourceType;
    if (meta.announcementId) announcementId = sanitize(meta.announcementId, 80);
    if (meta.sourceTitleEn) sourceTitleEn = sanitizeCsvSafe(meta.sourceTitleEn, 180);
    if (meta.sourceTitleUr) sourceTitleUr = sanitizeCsvSafe(meta.sourceTitleUr, 220);

    fundCategory = VALID_FUNDS.has(meta.fundCategory)
      ? meta.fundCategory
      : (VALID_FUNDS.has(body.fundCategory) ? body.fundCategory : 'sadaqa');

    let rawBreakdown = null;
    if (typeof meta.fundBreakdown === 'string' && meta.fundBreakdown.trim()) {
      try {
        rawBreakdown = JSON.parse(meta.fundBreakdown);
      } catch {
        rawBreakdown = null;
      }
    }
    const breakdownResult = parseFundBreakdown(rawBreakdown, amount, fundCategory);
    if (!breakdownResult.ok) {
      fundBreakdown = { [fundCategory]: amount };
    } else {
      fundBreakdown = Object.assign({}, breakdownResult.map);
    }

    verification = {
      verified: true,
      verificationStatus: 'gateway_verified',
      gatewayRef: stripeCheck.gatewayRef
    };
  } else {
    const rawNum = Number(body.amount);
    if (body.amount === null || body.amount === undefined || body.amount === '' || typeof body.amount === 'boolean' || !Number.isFinite(rawNum)) {
      return jsonResponse({ ok: false, error: 'invalid_amount' }, 400, req, env, cors);
    }
    amount = Math.round(rawNum * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
      return jsonResponse({ ok: false, error: 'invalid_amount' }, 400, req, env, cors);
    }

    const rawCurrency = body.currency !== undefined && body.currency !== null && String(body.currency).trim() !== ''
      ? String(body.currency).trim().toUpperCase()
      : 'INR';
    if (!(rawCurrency in VALID_CURRENCIES)) {
      return jsonResponse({ ok: false, error: 'unsupported_currency', allowed: Object.keys(VALID_CURRENCIES) }, 400, req, env, cors);
    }
    currency = rawCurrency;
    fundCategory = VALID_FUNDS.has(body.fundCategory) ? body.fundCategory : 'sadaqa';

    const breakdownResult = parseFundBreakdown(body.fundBreakdown, amount, fundCategory);
    if (!breakdownResult.ok) {
      return jsonResponse({ ok: false, error: breakdownResult.error }, 400, req, env, cors);
    }
    fundBreakdown = Object.assign({}, breakdownResult.map);

    if (auth && auth.user) {
      // Strictly bind donorEmail & userId to authenticated server session (never allow spoofing another user's email)
      ownerUserId = auth.user.id;
      donorEmail = String(auth.user.email || '').trim().toLowerCase();
      donorName = sanitizeCsvSafe(body.donorName || auth.user.displayName || 'Well-Wisher', 120) || 'Well-Wisher';
    } else {
      // Trusted webhook path only
      ownerUserId = sanitize(body.userId || '', 128);
      donorEmail = sanitize(body.donorEmail || '', 160).toLowerCase();
      if (donorEmail && !isValidEmail(donorEmail)) {
        return jsonResponse({ ok: false, error: 'invalid_email' }, 400, req, env, cors);
      }
      donorName = sanitizeCsvSafe(body.donorName || 'Well-Wisher', 120) || 'Well-Wisher';
      if (body.verified === true) {
        verification = {
          verified: true,
          verificationStatus: 'webhook_verified',
          gatewayRef: sanitizeTxRef(body.gatewayRef || '')
        };
      }
    }
  }

  const occasionBreakdown = Object.assign({}, normalizeOccasionMap(body.occasionBreakdown));
  const nowDate = new Date();
  const customRef = sanitizeTxRef(body.txRef || '');
  const txRef = verification.gatewayRef || customRef || generateTxRef(channel);

  let receiptId = generateReceiptId(nowDate);
  const receipt = {
    receiptId,
    userId: ownerUserId,
    amount,
    currency,
    fundCategory,
    fundBreakdown,
    occasionBreakdown,
    sourceType,
    announcementId,
    sourceTitleEn,
    sourceTitleUr,
    donorName,
    donorEmail,
    channel,
    txRef,
    gatewayRef: verification.gatewayRef || '',
    note: sanitizeCsvSafe(body.note || '', 280),
    entriesCount: Math.max(0, Math.min(10000, parseInt(body.entriesCount || 0, 10) || 0)),
    createdAt: nowDate.toISOString(),
    createdAtMs: nowDate.getTime(),
    verified: verification.verified,
    verificationStatus: verification.verificationStatus,
    emailStatus: verification.verified ? 'queued' : (donorEmail ? 'pending_verification' : 'no_email')
  };

  let d1Persisted = false;
  let kvPersisted = false;

  // Persist receipt (and atomic Stripe replay lock) BEFORE dispatching any email
  if (db) {
    const createdSqlite = toSqliteUtc(nowDate.getTime());
    let attempts = 0;
    while (attempts < 3 && !d1Persisted) {
      attempts++;
      try {
        receipt.receiptId = receiptId;
        const stmts = [];
        if (verification.gatewayRef) {
          await db.prepare(
            `CREATE TABLE IF NOT EXISTS payment_gateway_refs (
               gateway_ref TEXT PRIMARY KEY,
               receipt_id TEXT NOT NULL,
               created_at TEXT NOT NULL
             )`
          ).run();
          stmts.push(
            db.prepare('INSERT INTO payment_gateway_refs (gateway_ref, receipt_id, created_at) VALUES (?, ?, ?)')
              .bind(verification.gatewayRef, receiptId, createdSqlite)
          );
        }
        stmts.push(
          db.prepare(
            `INSERT INTO receipts_store (id, donor_email, currency, amount, fund_category, verified, payload_json, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            receiptId,
            donorEmail,
            currency,
            amount,
            fundCategory,
            receipt.verified ? 1 : 0,
            JSON.stringify(receipt),
            createdSqlite
          )
        );
        await db.batch(stmts);
        d1Persisted = true;
      } catch (err) {
        const msg = String((err && err.message) || err || '');
        if (verification.gatewayRef && /payment_gateway_refs|gateway_ref/i.test(msg)) {
          return jsonResponse({ ok: false, error: 'stripe_session_already_redeemed' }, 409, req, env, cors);
        }
        if (/unique/i.test(msg) && attempts < 3) {
          // Extremely unlikely primary key collision on 80-bit ID: retry with fresh CSPRNG ID
          receiptId = generateReceiptId(nowDate);
          continue;
        }
        if (verification.gatewayRef && await checkStripeSessionRedeemed(db, kv, verification.gatewayRef)) {
          return jsonResponse({ ok: false, error: 'stripe_session_already_redeemed' }, 409, req, env, cors);
        }
        break;
      }
    }
  }

  if (kv) {
    try {
      if (verification.gatewayRef) {
        const already = await kv.get('rcpt:stripe:' + verification.gatewayRef);
        if (already && !d1Persisted) {
          return jsonResponse({ ok: false, error: 'stripe_session_already_redeemed' }, 409, req, env, cors);
        }
        await kv.put('rcpt:stripe:' + verification.gatewayRef, receiptId);
      }

      // Guard KV writes against silently overwriting an existing receipt key
      let kvKey = 'rcpt:' + receiptId;
      if (!d1Persisted) {
        let kvAttempts = 0;
        while (kvAttempts < 3 && (await kv.get(kvKey)) !== null) {
          kvAttempts++;
          receiptId = generateReceiptId(nowDate);
          receipt.receiptId = receiptId;
          kvKey = 'rcpt:' + receiptId;
        }
      }

      await kv.put(kvKey, JSON.stringify(receipt));

      // Only index verified receipts in KV global ledger (or when D1 is unavailable) so unverified submissions cannot evict verified rows
      if (receipt.verified || !d1Persisted) {
        const ledgerRaw = await kv.get('rcpt:ledger', 'json');
        const ledgerIds = Array.isArray(ledgerRaw) ? ledgerRaw : [];
        const nextLedger = [receiptId, ...ledgerIds.filter((x) => x !== receiptId)].slice(0, 500);
        await kv.put('rcpt:ledger', JSON.stringify(nextLedger));
      }

      if (donorEmail && (receipt.verified || !d1Persisted)) {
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

  // Only auto-dispatch receipt email after server-side verification AND durable persistence
  const emailStatus = verification.verified
    ? await sendReceiptEmail(env, receipt)
    : (donorEmail ? 'pending_verification' : 'no_email');
  receipt.emailStatus = emailStatus;

  // Update persisted emailStatus asynchronously/best-effort when verified email completed
  if (verification.verified && emailStatus !== 'queued') {
    const updatePayload = JSON.stringify(receipt);
    if (db && d1Persisted) {
      try {
        await db.prepare('UPDATE receipts_store SET payload_json = ? WHERE id = ?').bind(updatePayload, receiptId).run();
      } catch {
        // Non-fatal metadata update
      }
    }
    if (kv && kvPersisted) {
      try {
        await kv.put('rcpt:' + receiptId, updatePayload);
      } catch {
        // Non-fatal metadata update
      }
    }
  }

  const persisted = d1Persisted || kvPersisted;
  const storage = d1Persisted ? 'd1' : (kvPersisted ? 'kv' : 'client_local');

  return jsonResponse({
    ok: true,
    persisted,
    storage,
    emailStatus,
    receipt
  }, 201, req, env, cors);
}
