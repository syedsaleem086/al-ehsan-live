const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_SEC = 7 * 24 * 60 * 60;
const VALID_CATEGORIES = new Set(['majlis', 'khankah', 'madrasa', 'safar']);
const VALID_FUNDS = new Set(['sadaqa', 'atiya', 'zakaat', 'khankah', 'madrasa']);
const VALID_CURRENCIES = new Set(['INR', 'USD', 'SAR']);

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-RG-Admin-Key'
    }
  });
}

function getSeedAnnouncements(nowMs) {
  const mk = (id, daysAgo, extra) => {
    const publishedAt = Math.round(nowMs - daysAgo * 86400000);
    return {
      id,
      publishedAt,
      expiresAt: publishedAt + SEVEN_DAYS_MS,
      source: 'seed',
      sourceLabelEn: 'Rahmat Group Official · WhatsApp',
      sourceLabelUr: 'رحمت گروپ آفیشل · واٹس ایپ',
      ...extra
    };
  };

  return [
    mk('rg-ann-majlis-weekly', 0.4, {
      category: 'majlis',
      pinned: true,
      arabicOpening: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',
      titleEn: 'Weekly Islahi Majlis & Muraqabah Gathering',
      titleUr: 'ہفتہ وار اصلاحی مجلس اور حلقۂ مراقبہ',
      bodyEn: 'Dear Ahbab of Rahmat Group, the weekly Islahi Majlis, Zikr-e-Qalbi, and Muraqabah will be held this Thursday after Maghrib, InshaAllah. All brothers and families joining from home are encouraged to sit with Wudu, keep a notebook for Mamulat points, and participate in the collective Dua.',
      bodyUr: 'رحمت گروپ کے تمام احباب کو اطلاع دی جاتی ہے کہ ان شاء اللہ اس جمعرات بعد نمازِ مغرب ہفتہ وار اصلاحی مجلس، ذکرِ قلبی اور حلقۂ مراقبہ منعقد ہوگا۔ گھر سے شریک ہونے والے احباب اور مستورات باوضو ہو کر شریک ہوں، معمولات کے نکات نوٹ فرمائیں اور اجتماعی دعا میں شرکت کریں۔',
      senderEn: 'Rahmat Group Admin',
      senderUr: 'رحمت گروپ ایڈمن',
      paymentEnabled: false
    }),
    mk('rg-ann-khankah-langar', 1.2, {
      category: 'khankah',
      pinned: true,
      arabicOpening: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      titleEn: 'Khankah Darul Ehsan Monthly Maintenance & Langar Contribution',
      titleUr: 'خانقاہ دارالاحسان ماہانہ اخراجات اور لنگر میں شرکت',
      bodyEn: 'Alhamdulillah, guests, seekers, and attendees of the weekly Majalis are served daily meals and hospitality at Khankah Darul Ehsan. Ahbab wishing to contribute toward monthly Khankah utilities, upkeep, and Langar (Atiya or Sadaqa) may contribute directly below through the unified Rahmat Group channel and receive an instant digital receipt.',
      bodyUr: 'الحمد للہ خانقاہ دارالاحسان میں مہمانوں، سالکین اور مجالس میں شریک ہونے والے احباب کے لیے روزانہ لنگر اور مہمان نوازی کا سلسلہ جاری ہے۔ جو احباب خانقاہ کے ماہانہ اخراجات اور لنگر میں عطیہ یا صدقہ کے ذریعے شرکت فرمانا چاہیں، وہ نیچے دیے گئے رحمت گروپ کے مستند آن لائن چینل سے براہِ راست ادائیگی کر کے فوری ڈیجیٹل رسید حاصل کر سکتے ہیں۔',
      senderEn: 'Khankah Intizamia · Rahmat Group',
      senderUr: 'انتظامیہ خانقاہ · رحمت گروپ',
      paymentEnabled: true,
      paymentFund: 'khankah',
      defaultCurrency: 'INR',
      suggestedAmounts: [100, 500, 1000, 2500]
    }),
    mk('rg-ann-madrasa-talaba', 2.5, {
      category: 'madrasa',
      pinned: false,
      arabicOpening: 'اَلصَّدَقَةُ تُطْفِئُ الْخَطِيْئَةَ كَمَا يُطْفِئُ الْمَآءُ النَّارَ',
      titleEn: 'Madrasa Taleem-ul-Quran & Talaba Scholarship Support',
      titleUr: 'مدرسہ تعلیم القرآن اور طلبۂ کرام وظائف فنڈ',
      bodyEn: 'Support deserving Hifz and Alimiyah students at Madrasa Taleem-ul-Quran with their monthly meals, Qurans, books, and hostel care. Zakaat, Sadaqa, Atiya, and Madrasa contributions are maintained in separate Shariah-compliant ledgers with instant itemized digital receipts.',
      bodyUr: 'مدرسہ تعلیم القرآن کے مستحق طلبۂ حفظ و عالمیت کے طعام، کتب اور تعلیمی اخراجات میں تعاون فرمائیں۔ زکوٰۃ، صدقہ، عطیہ اور مدرسہ فنڈ کے کھاتے شرعی اصولوں کے مطابق الگ الگ رکھے جاتے ہیں اور ہر ادائیگی پر فوری ڈیجیٹل رسید جاری کی جاتی ہے۔',
      senderEn: 'Madrasa Finance Desk · Rahmat Group',
      senderUr: 'شعبۂ مالیات مدرسہ · رحمت گروپ',
      paymentEnabled: true,
      paymentFund: 'madrasa',
      defaultCurrency: 'INR',
      suggestedAmounts: [250, 500, 1500, 5000]
    }),
    mk('rg-ann-safar-timing', 4.1, {
      category: 'safar',
      pinned: false,
      arabicOpening: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',
      titleEn: 'Hazrat DB Safar & Online Majlis Timing Update',
      titleUr: 'حضرت دامت برکاتہم کا اصلاحی سفر اور آن لائن مجلس کے اوقات',
      bodyEn: 'During Hazrat DB\'s blessed Islahi Safar this week, the evening live Bayan and Dua will begin 15 minutes after Isha (local Masjid time, approx. 9:00 PM IST). Please open the Bayanaat section in Al-Ehsan to watch live or listen to the recorded Majlis afterward. Kindly remember Hazrat DB and the Ummah in your Tahajjud Duas.',
      bodyUr: 'اس ہفتے حضرت دامت برکاتہم کے مبارک اصلاحی سفر کے دوران شام کا براہِ راست بیان اور دعا نمازِ عشاء کے پندرہ منٹ بعد (تقریباً رات 9 بجے) شروع ہوں گے۔ براہِ کرم الاحسان ایپ کے بیانات سیکشن سے براہِ راست شرکت فرمائیں اور حضرت دامت برکاتہم و امتِ مسلمہ کو تہجد کی دعاؤں میں یاد رکھیں۔',
      senderEn: 'Safar Desk · Rahmat Group',
      senderUr: 'شعبۂ سفر · رحمت گروپ',
      paymentEnabled: false
    }),
    mk('rg-ann-expired-test', 9, {
      category: 'safar',
      pinned: false,
      titleEn: 'Archived Notice (9 Days Old - Auto-Expired Verification Item)',
      titleUr: 'پرانا اعلان (9 دن پرانا - خودکار اخراج ٹیسٹ)',
      bodyEn: 'This 9-day-old announcement verifies strict 7-day auto-expiry filtering.',
      bodyUr: 'یہ نو دن پرانا اعلان خودکار سات دن کے اخراج کی تصدیق کے لیے ہے۔',
      senderEn: 'Rahmat Group System',
      senderUr: 'رحمت گروپ سسٹم',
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

function sanitizeText(val, maxLen) {
  return String(val || '').replace(/\u2014/g, '-').trim().slice(0, maxLen);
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

export async function onRequestOptions() {
  return jsonResponse({ ok: true }, 200);
}

export async function onRequestGet(context) {
  const nowMs = Date.now();
  const kv = context.env && context.env.AE_KV;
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
    } catch (_) {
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
  }, 200);
}

export async function onRequestPost(context) {
  const requiredKey = context.env && context.env.RG_ADMIN_KEY;
  if (requiredKey) {
    const providedKey = context.request.headers.get('X-RG-Admin-Key') || '';
    if (providedKey !== requiredKey) {
      return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
    }
  }

  let body;
  try {
    body = await context.request.json();
  } catch (_) {
    return jsonResponse({ ok: false, error: 'invalid_json' }, 400);
  }

  const titleEn = sanitizeText(body.titleEn || body.titleUr, 180);
  const titleUr = sanitizeText(body.titleUr || '', 220);
  const bodyEn = sanitizeText(body.bodyEn || body.bodyUr, 2400);
  const bodyUr = sanitizeText(body.bodyUr || '', 2800);

  if (!titleEn || !bodyEn) {
    return jsonResponse({ ok: false, error: 'missing_title_or_body' }, 400);
  }

  const category = VALID_CATEGORIES.has(body.category) ? body.category : 'majlis';
  const paymentEnabled = Boolean(body.paymentEnabled);
  const paymentFund = VALID_FUNDS.has(body.paymentFund)
    ? body.paymentFund
    : (category === 'madrasa' ? 'madrasa' : 'khankah');
  const defaultCurrency = VALID_CURRENCIES.has(body.defaultCurrency) ? body.defaultCurrency : 'INR';

  let suggestedAmounts = [100, 500, 1000, 2500];
  if (Array.isArray(body.suggestedAmounts)) {
    const clean = body.suggestedAmounts
      .map((n) => Number(n))
      .filter((n) => Number.isFinite(n) && n > 0 && n <= 1000000)
      .slice(0, 6);
    if (clean.length) suggestedAmounts = clean;
  }

  const nowMs = Date.now();
  const item = {
    id: generateId(),
    category,
    pinned: Boolean(body.pinned),
    arabicOpening: sanitizeText(body.arabicOpening || '', 240),
    titleEn,
    titleUr,
    bodyEn,
    bodyUr,
    senderEn: sanitizeText(body.senderEn || 'Rahmat Group Admin', 90),
    senderUr: sanitizeText(body.senderUr || 'رحمت گروپ ایڈمن', 110),
    sourceLabelEn: 'Rahmat Group Official · WhatsApp',
    sourceLabelUr: 'رحمت گروپ آفیشل · واٹس ایپ',
    paymentEnabled,
    paymentFund: paymentEnabled ? paymentFund : '',
    defaultCurrency: paymentEnabled ? defaultCurrency : '',
    suggestedAmounts: paymentEnabled ? suggestedAmounts : [],
    publishedAt: nowMs,
    expiresAt: nowMs + SEVEN_DAYS_MS,
    source: 'kv'
  };

  const kv = context.env && context.env.AE_KV;
  let persisted = false;

  if (kv) {
    try {
      await kv.put('ann:' + item.id, JSON.stringify(item), { expirationTtl: SEVEN_DAYS_SEC });
      const idxRaw = await kv.get('ann:index', 'json');
      const existingIds = Array.isArray(idxRaw) ? idxRaw.filter((id) => typeof id === 'string') : [];
      const nextIds = [item.id, ...existingIds.filter((id) => id !== item.id)].slice(0, 100);
      await kv.put('ann:index', JSON.stringify(nextIds));
      persisted = true;
    } catch (_) {
      persisted = false;
    }
  }

  return jsonResponse({
    ok: true,
    persisted,
    storage: kv && persisted ? 'kv' : 'ephemeral',
    ttlDays: 7,
    item
  }, 201);
}
