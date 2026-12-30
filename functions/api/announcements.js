const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_SEC = 7 * 24 * 60 * 60;
const VALID_CATEGORIES = new Set(['majlis', 'khankah', 'madrasa', 'safar']);
const VALID_FUNDS = new Set(['sadaqa', 'ahdiya', 'atiya', 'zakaat', 'khankah', 'madrasa']);
const VALID_CURRENCIES = new Set(['AUD', 'USD', 'GBP', 'INR', 'EUR', 'CAD', 'PKR', 'AED', 'SAR']);
const MAX_BODY_BYTES = 32 * 1024;
const ALLOW_METHODS = 'GET, POST, OPTIONS';
const ALLOW_HEADERS = 'Content-Type, Authorization, X-Admin-Secret, X-RG-Admin-Key';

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
      senderEn: 'Khankah Office',
      senderUr: 'دفترِ خانقاہ',
      paymentEnabled: false
    }),
    mk('ann-khankah-langar', 1.2, {
      category: 'khankah',
      pinned: true,
      arabicOpening: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      titleEn: 'Khankah Darul Ehsan Monthly Maintenance & Langar Contribution',
      titleUr: 'خانقاہ دارالاحسان ماہانہ اخراجات اور لنگر میں شرکت',
      bodyEn: 'Alhamdulillah, guests, seekers, and attendees of the weekly Majalis are served daily meals and hospitality at Khankah Darul Ehsan. Ahbab wishing to contribute toward monthly Khankah utilities, upkeep, and Langar (Ahdiya or Sadaqa) may contribute directly below and receive an instant digital receipt.',
      bodyUr: 'الحمد للہ خانقاہ دارالاحسان میں مہمانوں، سالکین اور مجالس میں شریک ہونے والے احباب کے لیے روزانہ لنگر اور مہمان نوازی کا سلسلہ جاری ہے۔ جو احباب خانقاہ کے ماہانہ اخراجات اور لنگر میں اہدیہ یا صدقہ کے ذریعے شرکت فرمانا چاہیں، وہ نیچے دیے گئے مستند آن لائن چینل سے براہِ راست ادائیگی کر کے فوری ڈیجیٹل رسید حاصل کر سکتے ہیں۔',
      senderEn: 'Khankah Intizamia',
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

function isActiveAnnouncement(item, nowMs) {
  if (!item || typeof item !== 'object') return false;
  const pub = typeof item.publishedAt === 'number' ? item.publishedAt : Date.parse(item.publishedAt || '');
  const exp = typeof item.expiresAt === 'number' ? item.expiresAt : Date.parse(item.expiresAt || '');
  if (!Number.isFinite(pub) || pub <= 0) return false;
  const effectiveExp = Number.isFinite(exp) && exp > 0 ? Math.min(exp, pub + SEVEN_DAYS_MS) : (pub + SEVEN_DAYS_MS);
  return effectiveExp > nowMs && (nowMs - pub) < SEVEN_DAYS_MS;
}

function sanitizeText(val, maxLen, allowNewlines = false) {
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

export async function onRequestGet(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const nowMs = Date.now();
  const kv = env && env.AE_KV;
  const kvItems = [];

  if (kv) {
    try {
      const idxRaw = await kv.get('ann:index', 'json');
      const ids = Array.isArray(idxRaw) ? idxRaw : [];
      if (ids.length) {
        const fetched = await Promise.all(
          ids.slice(0, 80).map((id) => kv.get('ann:' + id, 'json').catch(() => null))
        );
        for (let i = 0; i < fetched.length; i++) {
          if (fetched[i] && typeof fetched[i] === 'object') {
            kvItems.push(fetched[i]);
          }
        }
      }
    } catch {
      // Fall back smoothly to seed list if KV read fails
    }
  }

  const mergedMap = new Map();
  const seeds = getSeedAnnouncements(nowMs);
  for (let i = 0; i < seeds.length; i++) {
    mergedMap.set(seeds[i].id, seeds[i]);
  }
  for (let i = 0; i < kvItems.length; i++) {
    if (kvItems[i].id) mergedMap.set(kvItems[i].id, kvItems[i]);
  }

  const allItems = Array.from(mergedMap.values());
  const active = [];
  let expiredFilteredCount = 0;

  for (let i = 0; i < allItems.length; i++) {
    const it = allItems[i];
    if (isActiveAnnouncement(it, nowMs)) {
      const pub = typeof it.publishedAt === 'number' ? it.publishedAt : Date.parse(it.publishedAt);
      active.push({
        ...it,
        publishedAt: pub,
        expiresAt: Math.min(
          typeof it.expiresAt === 'number' ? it.expiresAt : (pub + SEVEN_DAYS_MS),
          pub + SEVEN_DAYS_MS
        )
      });
    } else {
      expiredFilteredCount++;
    }
  }

  active.sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return b.publishedAt - a.publishedAt;
  });

  return jsonResponse({
    ok: true,
    ttlDays: 7,
    storage: kv ? 'kv' : 'seed_only',
    now: nowMs,
    expiredFilteredCount,
    items: active
  }, 200, req, env);
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context.env;
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  // Always fail closed if ADMIN_SECRET / RG_ADMIN_KEY is unset, empty, or mismatched
  if (!(await isAdminRequest(req, env))) {
    return jsonResponse({ ok: false, error: 'unauthorized' }, 401, req, env);
  }

  const parsedBody = await readJsonBody(req);
  if (!parsedBody.ok) {
    return jsonResponse({ ok: false, error: parsedBody.error }, parsedBody.status, req, env);
  }
  const body = parsedBody.data;

  const titleEnRaw = body.titleEn !== undefined && body.titleEn !== null && body.titleEn !== '' ? body.titleEn : body.titleUr;
  const bodyEnRaw = body.bodyEn !== undefined && body.bodyEn !== null && body.bodyEn !== '' ? body.bodyEn : body.bodyUr;
  const titleEn = sanitizeText(titleEnRaw, 180);
  const titleUr = sanitizeText(body.titleUr, 220);
  const bodyEn = sanitizeText(bodyEnRaw, 2400, true);
  const bodyUr = sanitizeText(body.bodyUr, 2800, true);
  const arabicOpening = sanitizeText(body.arabicOpening, 240);
  const senderEn = sanitizeText(body.senderEn, 90);
  const senderUr = sanitizeText(body.senderUr, 110);
  const sourceLabelEn = sanitizeText(body.sourceLabelEn, 90);
  const sourceLabelUr = sanitizeText(body.sourceLabelUr, 110);

  if (
    titleEn === null || titleUr === null || bodyEn === null || bodyUr === null ||
    arabicOpening === null || senderEn === null || senderUr === null ||
    sourceLabelEn === null || sourceLabelUr === null
  ) {
    return jsonResponse({ ok: false, error: 'invalid_field_or_length' }, 400, req, env);
  }

  if (!titleEn || !bodyEn) {
    return jsonResponse({ ok: false, error: 'missing_title_or_body' }, 400, req, env);
  }

  if (body.category !== undefined && body.category !== null && body.category !== '' && !VALID_CATEGORIES.has(body.category)) {
    return jsonResponse({ ok: false, error: 'invalid_category' }, 400, req, env);
  }
  const category = VALID_CATEGORIES.has(body.category) ? body.category : 'majlis';

  if (body.pinned !== undefined && typeof body.pinned !== 'boolean') {
    return jsonResponse({ ok: false, error: 'invalid_pinned' }, 400, req, env);
  }
  if (body.paymentEnabled !== undefined && typeof body.paymentEnabled !== 'boolean') {
    return jsonResponse({ ok: false, error: 'invalid_payment_enabled' }, 400, req, env);
  }
  const paymentEnabled = Boolean(body.paymentEnabled);

  if (body.paymentFund !== undefined && body.paymentFund !== null && body.paymentFund !== '' && !VALID_FUNDS.has(body.paymentFund)) {
    return jsonResponse({ ok: false, error: 'invalid_payment_fund' }, 400, req, env);
  }
  const paymentFund = VALID_FUNDS.has(body.paymentFund)
    ? body.paymentFund
    : (category === 'madrasa' ? 'madrasa' : 'khankah');

  if (body.defaultCurrency !== undefined && body.defaultCurrency !== null && body.defaultCurrency !== '' && !VALID_CURRENCIES.has(body.defaultCurrency)) {
    return jsonResponse({ ok: false, error: 'unsupported_currency' }, 400, req, env);
  }
  const defaultCurrency = VALID_CURRENCIES.has(body.defaultCurrency) ? body.defaultCurrency : 'INR';

  let suggestedAmounts = [100, 500, 1000, 2500];
  if (body.suggestedAmounts !== undefined && body.suggestedAmounts !== null) {
    if (!Array.isArray(body.suggestedAmounts) || body.suggestedAmounts.length > 6) {
      return jsonResponse({ ok: false, error: 'invalid_suggested_amounts' }, 400, req, env);
    }
    const clean = [];
    for (let i = 0; i < body.suggestedAmounts.length; i++) {
      const rawAmt = body.suggestedAmounts[i];
      if (typeof rawAmt === 'boolean' || rawAmt === null || rawAmt === '') {
        return jsonResponse({ ok: false, error: 'invalid_suggested_amounts' }, 400, req, env);
      }
      const n = Number(rawAmt);
      if (!Number.isFinite(n) || n <= 0 || n > 1000000) {
        return jsonResponse({ ok: false, error: 'invalid_suggested_amounts' }, 400, req, env);
      }
      clean.push(Math.round(n * 100) / 100);
    }
    if (clean.length) suggestedAmounts = clean;
  }

  const nowMs = Date.now();
  const item = {
    id: generateId(),
    category,
    pinned: Boolean(body.pinned),
    arabicOpening,
    titleEn,
    titleUr,
    bodyEn,
    bodyUr,
    senderEn: senderEn || 'Khankah Admin',
    senderUr: senderUr || 'انتظامیہ خانقاہ',
    sourceLabelEn: sourceLabelEn || 'Official Notice · Admin',
    sourceLabelUr: sourceLabelUr || 'دفتری اعلان · انتظامیہ',
    paymentEnabled,
    paymentFund: paymentEnabled ? paymentFund : '',
    defaultCurrency: paymentEnabled ? defaultCurrency : '',
    suggestedAmounts: paymentEnabled ? suggestedAmounts : [],
    publishedAt: nowMs,
    expiresAt: nowMs + SEVEN_DAYS_MS,
    source: 'kv'
  };

  const kv = env && env.AE_KV;
  let persisted = false;

  if (kv) {
    try {
      await kv.put('ann:' + item.id, JSON.stringify(item), { expirationTtl: SEVEN_DAYS_SEC });
      const idxRaw = await kv.get('ann:index', 'json');
      const existingIds = Array.isArray(idxRaw) ? idxRaw.filter((id) => typeof id === 'string') : [];
      const nextIds = [item.id, ...existingIds.filter((id) => id !== item.id)].slice(0, 100);
      await kv.put('ann:index', JSON.stringify(nextIds));
      persisted = true;
    } catch {
      persisted = false;
    }
  }

  return jsonResponse({
    ok: true,
    persisted,
    storage: kv && persisted ? 'kv' : 'ephemeral',
    ttlDays: 7,
    item
  }, 201, req, env);
}
