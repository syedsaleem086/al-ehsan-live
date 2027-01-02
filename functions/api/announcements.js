import { hasPermission } from '../_lib/acl.js';
import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf,
  getClientIpHash,
  sha256Hex
} from '../_lib/http.js';
import {
  getDb,
  isAdminSecretMatch,
  resolveAuthContext,
  writeAuditLog,
  toSqliteUtc
} from '../_lib/auth.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_SEC = 24 * 60 * 60;
const SEVEN_DAYS_MS = 7 * DAY_MS;
const SEVEN_DAYS_SEC = 7 * DAY_SEC;
const IMPORTANT_DEFAULT_TTL_DAYS = 14;
const IMPORTANT_MAX_TTL_MS = 30 * DAY_MS;
const ALLOWED_IMPORTANT_TTL_DAYS = new Set([0, 7, 14, 30]);
const NO_EXPIRY_SENTINEL_MS = 4102444800000;
const VALID_CATEGORIES = new Set(['majlis', 'khankah', 'madrasa', 'safar', 'important']);
const VALID_FUNDS = new Set(['sadaqa', 'ahdiya', 'atiya', 'zakaat', 'khankah', 'madrasa']);
const VALID_CURRENCIES = new Set(['AUD', 'USD', 'GBP', 'INR', 'EUR', 'CAD', 'PKR', 'AED', 'SAR']);
const MAX_BODY_BYTES = 32 * 1024;
const ALLOW_METHODS = 'GET, POST, DELETE, OPTIONS';

function normalizeCategory(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'khanqah') return 'khankah';
  return cleaned;
}

function normalizeFund(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'khanqah') return 'khankah';
  return cleaned;
}

function getSeedAnnouncements(nowMs) {
  const mk = (id, daysAgo, extra) => {
    const publishedAt = Math.round(nowMs - daysAgo * 86400000);
    return {
      id,
      publishedAt,
      expiresAt: publishedAt + SEVEN_DAYS_MS,
      source: 'seed',
      sourceLabelEn: 'Official Notice · Admin',
      sourceLabelUr: 'دفتری اعلان · انتظامیہ',
      ...extra
    };
  };

  return [
    mk('ann-majlis-weekly', 0.4, {
      category: 'majlis',
      pinned: true,
      arabicOpening: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',
      titleEn: 'Weekly Islahi Majlis & Muraqabah Gathering',
      titleUr: 'ہفتہ وار اصلاحی مجلس اور حلقۂ مراقبہ',
      bodyEn: 'The weekly Islahi Majlis, Zikr-e-Qalbi, and Muraqabah will be held this Thursday after Maghrib, InshaAllah. All brothers and families joining from home are encouraged to sit with Wudu, keep a notebook for Mamulat points, and participate in the collective Dua.',
      bodyUr: 'ان شاء اللہ اس جمعرات بعد نمازِ مغرب ہفتہ وار اصلاحی مجلس، ذکرِ قلبی اور حلقۂ مراقبہ منعقد ہوگا۔ گھر سے شریک ہونے والے احباب اور مستورات باوضو ہو کر شریک ہوں، معمولات کے نکات نوٹ فرمائیں اور اجتماعی دعا میں شرکت کریں۔',
      senderEn: 'Khanqah Office',
      senderUr: 'دفترِ خانقاہ',
      paymentEnabled: false
    }),
    mk('ann-khankah-langar', 1.2, {
      category: 'khankah',
      pinned: true,
      arabicOpening: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      titleEn: 'Khanqah Darul Ehsan Monthly Maintenance & Langar Contribution',
      titleUr: 'خانقاہ دارالاحسان ماہانہ اخراجات اور لنگر میں شرکت',
      bodyEn: 'Alhamdulillah, guests, seekers, and attendees of the weekly Majalis are served daily meals and hospitality at Khanqah Darul Ehsan. Ahbab wishing to contribute toward monthly Khanqah utilities, upkeep, and Langar (Ahdiya or Sadaqa) may contribute directly below and receive an instant digital receipt.',
      bodyUr: 'الحمد للہ خانقاہ دارالاحسان میں مہمانوں، سالکین اور مجالس میں شریک ہونے والے احباب کے لیے روزانہ لنگر اور مہمان نوازی کا سلسلہ جاری ہے۔ جو احباب خانقاہ کے ماہانہ اخراجات اور لنگر میں اہدیہ یا صدقہ کے ذریعے شرکت فرمانا چاہیں، وہ نیچے دیے گئے مستند آن لائن چینل سے براہِ راست ادائیگی کر کے فوری ڈیجیٹل رسید حاصل کر سکتے ہیں۔',
      senderEn: 'Khanqah Intizamia',
      senderUr: 'انتظامیہ خانقاہ',
      paymentEnabled: true,
      paymentFund: 'khankah',
      defaultCurrency: 'INR',
      suggestedAmounts: [100, 500, 1000, 2500]
    }),
    mk('ann-safar-timing', 4.1, {
      category: 'safar',
      pinned: false,
      arabicOpening: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',
      titleEn: 'Hazrat DB Safar & Online Majlis Timing Update',
      titleUr: 'حضرت دامت برکاتہم کا اصلاحی سفر اور آن لائن مجلس کے اوقات',
      bodyEn: 'During Hazrat DB\'s blessed Islahi Safar this week, the evening live Bayan and Dua will begin 15 minutes after Isha (local Masjid time, approx. 9:00 PM IST). Please open the Bayanaat section in Al-Ehsan to watch live or listen to the recorded Majlis afterward. Kindly remember Hazrat DB and the Ummah in your Tahajjud Duas.',
      bodyUr: 'اس ہفتے حضرت دامت برکاتہم کے مبارک اصلاحی سفر کے دوران شام کا براہِ راست بیان اور دعا نمازِ عشاء کے پندرہ منٹ بعد (تقریباً رات 9 بجے) شروع ہوں گے۔ براہِ کرم الاحسان ایپ کے بیانات سیکشن سے براہِ راست شرکت فرمائیں اور حضرت دامت برکاتہم و امتِ مسلمہ کو تہجد کی دعاؤں میں یاد رکھیں۔',
      senderEn: 'Safar Desk',
      senderUr: 'شعبۂ سفر',
      paymentEnabled: false
    }),
    mk('ann-expired-test', 9, {
      category: 'safar',
      pinned: false,
      titleEn: 'Archived Notice (9 Days Old - Auto-Expired Verification Item)',
      titleUr: 'پرانا اعلان (9 دن پرانا - خودکار اخراج ٹیسٹ)',
      bodyEn: 'This 9-day-old announcement verifies strict 7-day auto-expiry filtering.',
      bodyUr: 'یہ نو دن پرانا اعلان خودکار سات دن کے اخراج کی تصدیق کے لیے ہے۔',
      senderEn: 'Announcements System',
      senderUr: 'اعلانات سسٹم',
      paymentEnabled: false
    })
  ];
}

function isNoExpiryImportant(item) {
  if (!item || normalizeCategory(item.category) !== 'important') return false;
  if (item.noExpiry === true || item.ttlDays === 0) return true;
  if (item.expiresAt === null || item.expiresAt === 0) return true;
  const exp = typeof item.expiresAt === 'number' ? item.expiresAt : Date.parse(item.expiresAt || '');
  return Number.isFinite(exp) && exp >= NO_EXPIRY_SENTINEL_MS;
}

function resolveEffectiveExpiry(item, pub) {
  const cat = normalizeCategory(item.category);
  if (cat === 'important') {
    if (isNoExpiryImportant(item)) return null;
    const exp = typeof item.expiresAt === 'number' ? item.expiresAt : Date.parse(item.expiresAt || '');
    const defaultExp = pub + IMPORTANT_DEFAULT_TTL_DAYS * DAY_MS;
    const maxExp = pub + IMPORTANT_MAX_TTL_MS;
    return Number.isFinite(exp) && exp > 0 ? Math.min(exp, maxExp) : defaultExp;
  }
  const exp = typeof item.expiresAt === 'number' ? item.expiresAt : Date.parse(item.expiresAt || '');
  return Number.isFinite(exp) && exp > 0 ? Math.min(exp, pub + SEVEN_DAYS_MS) : (pub + SEVEN_DAYS_MS);
}

function isActiveAnnouncement(item, nowMs) {
  if (!item || typeof item !== 'object') return false;
  const pub = typeof item.publishedAt === 'number' ? item.publishedAt : Date.parse(item.publishedAt || '');
  if (!Number.isFinite(pub) || pub <= 0) return false;
  const cat = normalizeCategory(item.category);
  if (cat === 'important') {
    if (isNoExpiryImportant(item)) return true;
    const effectiveExp = resolveEffectiveExpiry(item, pub);
    return Number.isFinite(effectiveExp) && effectiveExp > nowMs;
  }
  const effectiveExp = resolveEffectiveExpiry(item, pub);
  return effectiveExp > nowMs && (nowMs - pub) < SEVEN_DAYS_MS;
}

function sanitizeField(val, maxLen, allowNewlines = false) {
  if (val === undefined || val === null) return '';
  if (typeof val !== 'string') return null;
  const ctrlRe = allowNewlines ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  const cleaned = val.replace(/\r\n?/g, allowNewlines ? '\n' : ' ').replace(ctrlRe, ' ').replace(/\u2014/g, '-').trim();
  if (cleaned.length > maxLen) return null;
  return cleaned;
}

function generateId() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return 'rg-ann-' + hex;
}

async function authorizeMutation(request, env, requiredPermission) {
  // Legacy ADMIN_SECRET / RG_ADMIN_KEY header compatibility
  if (await isAdminSecretMatch(request, env)) {
    return {
      ok: true,
      viaSecret: true,
      actorUserId: null,
      actorEmail: 'system@al-ehsan.local'
    };
  }

  // RBAC session authentication + CSRF + permission check
  const authCtx = await resolveAuthContext(request, env);
  if (!authCtx.authenticated) {
    if (authCtx.suspended) {
      return {
        ok: false,
        response: jsonResponse(
          { ok: false, error: 'account_suspended', suspendedReason: authCtx.suspendedReason || '' },
          403,
          request,
          env,
          getCorsHeaders(request, env, ALLOW_METHODS)
        )
      };
    }
    return {
      ok: false,
      response: jsonResponse(
        { ok: false, error: 'unauthorized' },
        401,
        request,
        env,
        getCorsHeaders(request, env, ALLOW_METHODS)
      )
    };
  }

  const csrf = verifyCsrf(request, env);
  if (!csrf.ok) {
    return {
      ok: false,
      response: jsonResponse(
        { ok: false, error: csrf.error || 'csrf_invalid' },
        csrf.status || 403,
        request,
        env,
        getCorsHeaders(request, env, ALLOW_METHODS)
      )
    };
  }

  if (!hasPermission(authCtx, requiredPermission)) {
    return {
      ok: false,
      response: jsonResponse(
        { ok: false, error: 'forbidden', requiredPermission },
        403,
        request,
        env,
        getCorsHeaders(request, env, ALLOW_METHODS)
      )
    };
  }

  return {
    ok: true,
    viaSecret: false,
    actorUserId: authCtx.user ? authCtx.user.id : null,
    actorEmail: authCtx.user ? authCtx.user.email : ''
  };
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

export async function onRequestGet(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const url = new URL(req.url);
  const limit = Math.max(1, Math.min(80, parseInt(url.searchParams.get('limit') || '80', 10) || 80));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);

  const nowMs = Date.now();
  const db = getDb(env);
  const kv = env && env.AE_KV;
  const d1Items = [];
  const kvItems = [];
  let d1Available = false;

  if (db) {
    try {
      const res = await db
        .prepare(
          `SELECT id, payload_json, published_at, expires_at
           FROM announcements_store
           WHERE expires_at > ? AND published_at <= ?
           ORDER BY CASE WHEN category = 'important' THEN 0 ELSE 1 END ASC, pinned DESC, published_at DESC
           LIMIT ? OFFSET ?`
        )
        .bind(nowMs, nowMs, limit, offset)
        .all();
      d1Available = true;
      const rows = res && Array.isArray(res.results) ? res.results : [];
      for (let i = 0; i < rows.length; i++) {
        try {
          const parsed = JSON.parse(rows[i].payload_json);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            d1Items.push({ ...parsed, id: parsed.id || rows[i].id, source: parsed.source || 'd1' });
          }
        } catch {
          // Skip malformed stored entry
        }
      }
    } catch {
      d1Available = false;
    }
  }

  // Only read KV index when D1 is unavailable or failed (avoids N+1 KV fan-out & non-atomic KV index drift)
  if (!d1Available && kv) {
    try {
      const idxRaw = await kv.get('ann:index', 'json');
      const ids = Array.isArray(idxRaw) ? idxRaw : [];
      if (ids.length) {
        const fetched = await Promise.all(
          ids.slice(offset, offset + limit).map((id) => kv.get('ann:' + id, 'json').catch(() => null))
        );
        for (let i = 0; i < fetched.length; i++) {
          if (fetched[i] && typeof fetched[i] === 'object') {
            kvItems.push(fetched[i]);
          }
        }
      }
    } catch {
      // Fall back smoothly if KV read fails
    }
  }

  const mergedMap = new Map();
  if (offset === 0) {
    const seeds = getSeedAnnouncements(nowMs);
    for (let i = 0; i < seeds.length; i++) {
      mergedMap.set(seeds[i].id, seeds[i]);
    }
  }
  for (let i = 0; i < kvItems.length; i++) {
    if (kvItems[i].id) mergedMap.set(kvItems[i].id, kvItems[i]);
  }
  for (let i = 0; i < d1Items.length; i++) {
    if (d1Items[i].id) mergedMap.set(d1Items[i].id, d1Items[i]);
  }

  const allItems = Array.from(mergedMap.values());
  const active = [];
  let expiredFilteredCount = 0;

  for (let i = 0; i < allItems.length; i++) {
    const it = allItems[i];
    if (isActiveAnnouncement(it, nowMs)) {
      const pub = typeof it.publishedAt === 'number' ? it.publishedAt : Date.parse(it.publishedAt);
      const normCat = normalizeCategory(it.category) || 'majlis';
      const effectiveExp = resolveEffectiveExpiry(it, pub);
      const noExp = normCat === 'important' && effectiveExp === null;
      active.push({
        ...it,
        category: normCat,
        publishedAt: pub,
        expiresAt: effectiveExp,
        noExpiry: noExp
      });
    } else {
      expiredFilteredCount++;
    }
  }

  active.sort((a, b) => {
    const aImp = a.category === 'important' ? 1 : 0;
    const bImp = b.category === 'important' ? 1 : 0;
    if (aImp !== bImp) return bImp - aImp;
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return b.publishedAt - a.publishedAt;
  });

  const paged = active.slice(0, limit);
  const storage = d1Available ? 'd1' : (kv ? 'kv' : 'seed_only');

  // Deterministic ETag over content (stable for seed items whose publishedAt is relative to nowMs)
  const etagSeed = paged.map((x) => (
    x.source === 'seed'
      ? ('seed:' + String(x.id) + ':' + String(x.category) + ':' + String(x.pinned ? 1 : 0))
      : (String(x.id) + ':' + String(x.category) + ':' + String(x.publishedAt) + ':' + String(x.expiresAt || 0) + ':' + String(x.pinned ? 1 : 0))
  )).join('|');
  const etag = 'W/"' + (await sha256Hex(storage + '|' + etagSeed)).slice(0, 16) + '"';
  const cacheHeaders = {
    ETag: etag,
    'Cache-Control': 'public, max-age=60, s-maxage=120, stale-while-revalidate=300',
    ...getCorsHeaders(req, env, ALLOW_METHODS)
  };

  const inm = (req.headers.get('If-None-Match') || '').trim();
  if (inm) {
    const tags = inm.split(',').map((s) => s.trim());
    if (tags.includes(etag) || tags.includes(etag.replace(/^W\//, '')) || tags.includes('*')) {
      return new Response(null, {
        status: 304,
        headers: {
          'X-Content-Type-Options': 'nosniff',
          ...cacheHeaders
        }
      });
    }
  }

  return jsonResponse({
    ok: true,
    ttlDays: 7,
    storage,
    now: nowMs,
    expiredFilteredCount,
    limit,
    offset,
    items: paged
  }, 200, req, env, cacheHeaders);
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const authz = await authorizeMutation(req, env, 'AlEhsan::announcements_create');
  if (!authz.ok) return authz.response;

  const parsedBody = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsedBody.ok) {
    return jsonResponse({ ok: false, error: parsedBody.error }, parsedBody.status, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const body = parsedBody.data;

  const titleEnRaw = body.titleEn !== undefined && body.titleEn !== null && body.titleEn !== '' ? body.titleEn : body.titleUr;
  const bodyEnRaw = body.bodyEn !== undefined && body.bodyEn !== null && body.bodyEn !== '' ? body.bodyEn : body.bodyUr;
  const titleEn = sanitizeField(titleEnRaw, 180);
  const titleUr = sanitizeField(body.titleUr, 220);
  const bodyEn = sanitizeField(bodyEnRaw, 2400, true);
  const bodyUr = sanitizeField(body.bodyUr, 2800, true);
  const arabicOpening = sanitizeField(body.arabicOpening, 240);
  const senderEn = sanitizeField(body.senderEn, 90);
  const senderUr = sanitizeField(body.senderUr, 110);
  const sourceLabelEn = sanitizeField(body.sourceLabelEn, 90);
  const sourceLabelUr = sanitizeField(body.sourceLabelUr, 110);

  if (
    titleEn === null || titleUr === null || bodyEn === null || bodyUr === null ||
    arabicOpening === null || senderEn === null || senderUr === null ||
    sourceLabelEn === null || sourceLabelUr === null
  ) {
    return jsonResponse({ ok: false, error: 'invalid_field_or_length' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  if (!titleEn || !bodyEn) {
    return jsonResponse({ ok: false, error: 'missing_title_or_body' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const normalizedCategoryInput = body.category !== undefined && body.category !== null && body.category !== ''
    ? normalizeCategory(body.category)
    : '';
  if (body.category !== undefined && body.category !== null && body.category !== '' && !VALID_CATEGORIES.has(normalizedCategoryInput)) {
    return jsonResponse({ ok: false, error: 'invalid_category' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const category = VALID_CATEGORIES.has(normalizedCategoryInput) ? normalizedCategoryInput : 'majlis';

  let ttlDays = category === 'important' ? IMPORTANT_DEFAULT_TTL_DAYS : 7;
  if (body.ttlDays !== undefined && body.ttlDays !== null && body.ttlDays !== '') {
    if (typeof body.ttlDays === 'boolean') {
      return jsonResponse({ ok: false, error: 'invalid_ttl_days' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    const parsedTtl = Number(body.ttlDays);
    if (category === 'important') {
      if (!Number.isInteger(parsedTtl) || !ALLOWED_IMPORTANT_TTL_DAYS.has(parsedTtl)) {
        return jsonResponse({ ok: false, error: 'invalid_ttl_days', allowed: [0, 7, 14, 30] }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }
      ttlDays = parsedTtl;
    } else if (!Number.isInteger(parsedTtl) || parsedTtl !== 7) {
      return jsonResponse({ ok: false, error: 'invalid_ttl_days', allowed: [7] }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
  }

  if (body.pinned !== undefined && typeof body.pinned !== 'boolean') {
    return jsonResponse({ ok: false, error: 'invalid_pinned' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  if (body.paymentEnabled !== undefined && typeof body.paymentEnabled !== 'boolean') {
    return jsonResponse({ ok: false, error: 'invalid_payment_enabled' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const paymentEnabled = Boolean(body.paymentEnabled);

  const normalizedFundInput = body.paymentFund !== undefined && body.paymentFund !== null && body.paymentFund !== ''
    ? normalizeFund(body.paymentFund)
    : '';
  if (body.paymentFund !== undefined && body.paymentFund !== null && body.paymentFund !== '' && !VALID_FUNDS.has(normalizedFundInput)) {
    return jsonResponse({ ok: false, error: 'invalid_payment_fund' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const paymentFund = VALID_FUNDS.has(normalizedFundInput)
    ? normalizedFundInput
    : (category === 'madrasa' ? 'madrasa' : 'khankah');

  if (body.defaultCurrency !== undefined && body.defaultCurrency !== null && body.defaultCurrency !== '' && !VALID_CURRENCIES.has(body.defaultCurrency)) {
    return jsonResponse({ ok: false, error: 'unsupported_currency' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }
  const defaultCurrency = VALID_CURRENCIES.has(body.defaultCurrency) ? body.defaultCurrency : 'INR';

  let suggestedAmounts = [100, 500, 1000, 2500];
  if (body.suggestedAmounts !== undefined && body.suggestedAmounts !== null) {
    if (!Array.isArray(body.suggestedAmounts) || body.suggestedAmounts.length > 6) {
      return jsonResponse({ ok: false, error: 'invalid_suggested_amounts' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
    }
    const clean = [];
    for (let i = 0; i < body.suggestedAmounts.length; i++) {
      const rawAmt = body.suggestedAmounts[i];
      if (typeof rawAmt === 'boolean' || rawAmt === null || rawAmt === '') {
        return jsonResponse({ ok: false, error: 'invalid_suggested_amounts' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }
      const n = Number(rawAmt);
      if (!Number.isFinite(n) || n <= 0 || n > 1000000) {
        return jsonResponse({ ok: false, error: 'invalid_suggested_amounts' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
      }
      clean.push(Math.round(n * 100) / 100);
    }
    if (clean.length) suggestedAmounts = clean;
  }

  const nowMs = Date.now();
  const db = getDb(env);
  const kv = env && env.AE_KV;
  const noExpiry = category === 'important' && ttlDays === 0;
  const itemExpiresAt = noExpiry ? null : (nowMs + ttlDays * DAY_MS);
  const dbExpiresAt = noExpiry ? NO_EXPIRY_SENTINEL_MS : itemExpiresAt;
  const item = {
    id: generateId(),
    category,
    pinned: Boolean(body.pinned),
    arabicOpening,
    titleEn,
    titleUr,
    bodyEn,
    bodyUr,
    senderEn: senderEn || 'Khanqah Admin',
    senderUr: senderUr || 'انتظامیہ خانقاہ',
    sourceLabelEn: sourceLabelEn || 'Official Notice · Admin',
    sourceLabelUr: sourceLabelUr || 'دفتری اعلان · انتظامیہ',
    paymentEnabled,
    paymentFund: paymentEnabled ? paymentFund : '',
    defaultCurrency: paymentEnabled ? defaultCurrency : '',
    suggestedAmounts: paymentEnabled ? suggestedAmounts : [],
    publishedAt: nowMs,
    expiresAt: itemExpiresAt,
    ttlDays,
    noExpiry,
    source: db ? 'd1' : 'kv'
  };

  let d1Persisted = false;
  let kvPersisted = false;

  if (db) {
    try {
      await db.batch([
        db.prepare('DELETE FROM announcements_store WHERE expires_at <= ?').bind(nowMs),
        db.prepare(
          `INSERT INTO announcements_store (id, category, pinned, payload_json, published_at, expires_at, created_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          item.id,
          item.category,
          item.pinned ? 1 : 0,
          JSON.stringify(item),
          item.publishedAt,
          dbExpiresAt,
          authz.actorUserId || 'admin_secret',
          toSqliteUtc(nowMs)
        )
      ]);
      d1Persisted = true;
    } catch {
      d1Persisted = false;
    }
  }

  if (kv) {
    try {
      if (noExpiry) {
        await kv.put('ann:' + item.id, JSON.stringify(item));
      } else {
        await kv.put('ann:' + item.id, JSON.stringify(item), { expirationTtl: ttlDays * DAY_SEC });
      }
      const idxRaw = await kv.get('ann:index', 'json');
      const existingIds = Array.isArray(idxRaw) ? idxRaw.filter((id) => typeof id === 'string') : [];
      const nextIds = [item.id, ...existingIds.filter((id) => id !== item.id)].slice(0, 100);
      await kv.put('ann:index', JSON.stringify(nextIds));
      kvPersisted = true;
    } catch {
      kvPersisted = false;
    }
  }

  if (db) {
    try {
      await writeAuditLog(db, {
        actorUserId: authz.actorUserId,
        actorEmail: authz.actorEmail,
        action: 'announcement.create',
        targetType: 'announcement',
        targetId: item.id,
        details: {
          category: item.category,
          pinned: item.pinned,
          ttlDays,
          noExpiry,
          titleEn: item.titleEn,
          viaSecret: authz.viaSecret
        },
        ipHash: await getClientIpHash(req, env)
      });
    } catch {
      // Non-fatal audit write failure
    }
  }

  const persisted = d1Persisted || kvPersisted;
  const storage = d1Persisted ? 'd1' : (kvPersisted ? 'kv' : 'ephemeral');

  return jsonResponse({
    ok: true,
    persisted,
    storage,
    ttlDays,
    item
  }, 201, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
}

export async function onRequestDelete(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const authz = await authorizeMutation(req, env, 'AlEhsan::announcements_delete');
  if (!authz.ok) return authz.response;

  const url = new URL(req.url);
  let id = (url.searchParams.get('id') || '').trim();
  if (!id) {
    const parsed = await readJsonBody(req, 4096);
    if (parsed.ok) {
      id = typeof parsed.data.id === 'string' ? parsed.data.id.trim() : '';
    }
  }

  if (!id || id.length > 120 || /[\u0000-\u001F\u007F]/.test(id)) {
    return jsonResponse({ ok: false, error: 'missing_announcement_id' }, 400, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
  }

  const db = getDb(env);
  const kv = env && env.AE_KV;
  let deletedD1 = false;
  let deletedKv = false;

  if (db) {
    try {
      const res = await db.prepare('DELETE FROM announcements_store WHERE id = ?').bind(id).run();
      deletedD1 = Boolean(res && res.meta && Number(res.meta.changes) > 0);
    } catch {
      deletedD1 = false;
    }
  }

  if (kv) {
    try {
      const existing = await kv.get('ann:' + id);
      if (existing !== null) deletedKv = true;
      await kv.delete('ann:' + id);
      const idxRaw = await kv.get('ann:index', 'json');
      if (Array.isArray(idxRaw)) {
        const nextIds = idxRaw.filter((x) => typeof x === 'string' && x !== id);
        await kv.put('ann:index', JSON.stringify(nextIds));
      }
    } catch {
      // Best-effort KV cleanup
    }
  }

  if (db) {
    try {
      await writeAuditLog(db, {
        actorUserId: authz.actorUserId,
        actorEmail: authz.actorEmail,
        action: 'announcement.delete',
        targetType: 'announcement',
        targetId: id,
        details: {
          deletedD1,
          deletedKv,
          viaSecret: authz.viaSecret
        },
        ipHash: await getClientIpHash(req, env)
      });
    } catch {
      // Non-fatal audit write failure
    }
  }

  return jsonResponse({
    ok: true,
    deletedId: id,
    deleted: deletedD1 || deletedKv
  }, 200, req, env, getCorsHeaders(req, env, ALLOW_METHODS));
}
