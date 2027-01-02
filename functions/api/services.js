import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  sanitizeText,
  sha256Hex
} from '../_lib/http.js';
import { getDb } from '../_lib/auth.js';

const ALLOW_METHODS = 'GET, OPTIONS';
export const SERVICES_SETTING_KEY = 'our_services_links';

export const DEFAULT_OUR_SERVICES = Object.freeze([
  Object.freeze({
    id: 'jamia-abi-hurairah',
    titleEn: 'Jamia Abi Hurairah',
    titleUr: 'جامعہ ابی ہریرہ',
    descEn: 'Official Islamic educational institute offering Dars-e-Nizami, Hifz, Maktab, and authentic Deeni curricula.',
    descUr: 'درسِ نظامی، حفظِ قرآن، مکتب اور مستند دینی تعلیم کا مرکزی ادارہ۔',
    url: 'https://al-ehsan-live.pages.dev/',
    icon: 'mosque',
    category: 'institute'
  }),
  Object.freeze({
    id: 'khanqah-darul-ehsan',
    titleEn: 'Khanqah Darul Ehsan',
    titleUr: 'خانقاہ دارالاحسان',
    descEn: 'Center of Tazkiyah, Naqshbandi Sulooq, weekly Islahi Majalis, Muraqabah, and spiritual guidance.',
    descUr: 'تزکیۂ نفس، سلسلہ نقشبندیہ کے معمولات، ہفتہ وار اصلاحی مجالس اور روحانی تربیت کا مرکز۔',
    url: 'https://al-ehsan-live.pages.dev/#announcements',
    icon: 'heart',
    category: 'khanqah'
  }),
  Object.freeze({
    id: 'official-bayanaat-youtube',
    titleEn: 'Official Bayanaat YouTube Channel',
    titleUr: 'آفیشل بیانات یوٹیوب چینل',
    descEn: 'Watch live Islahi Majalis, recorded Bayanaat, short reminders, and Tazkiyah discourses of Hazrath DB.',
    descUr: 'حضرت دامت برکاتہم کے براہِ راست اصلاحی مجالس، بیانات اور مختصر نصیحتیں سماعت فرمائیں۔',
    url: 'https://www.youtube.com/@hmstalhaqasmi',
    icon: 'youtube',
    category: 'media'
  }),
  Object.freeze({
    id: 'online-islamic-studies',
    titleEn: 'Online Islamic Studies',
    titleUr: 'آن لائن دینی تعلیم',
    descEn: 'Structured online Quran, Tajweed, Noorani Qaida, Arabic, and basic Hanafi Fiqh learning programs.',
    descUr: 'آن لائن قرآن، تجوید، نورانی قاعدہ، عربی اور بنیادی فقہ حنفی کے منظم تعلیمی پروگرام۔',
    url: 'https://al-ehsan-live.pages.dev/noorani-qaida/',
    icon: 'book',
    category: 'education'
  }),
  Object.freeze({
    id: 'support-and-contact',
    titleEn: 'Support & Contact',
    titleUr: 'معاونت و رابطہ',
    descEn: 'Reach the Jamia Abi Hurairah and Al-Ehsan support desk for guidance, app assistance, or official queries.',
    descUr: 'رہنمائی، ایپ معاونت یا دفتری استفسار کے لیے جامعہ ابی ہریرہ و الاحسان سپورٹ ڈیسک سے رابطہ کریں۔',
    url: 'mailto:jamiasupport1@gmail.com',
    icon: 'mail',
    category: 'support'
  })
]);

export function isAllowedServiceUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 512) return false;
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;
  if (!/^(https?:\/\/|mailto:)/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    const proto = parsed.protocol.toLowerCase();
    if (proto === 'https:' || proto === 'http:') {
      return Boolean(parsed.hostname);
    }
    if (proto === 'mailto:') {
      const addr = trimmed.slice(7).split('?')[0].trim();
      return addr.includes('@') && addr.length >= 5 && !/\s/.test(addr);
    }
    return false;
  } catch {
    return false;
  }
}

export function normalizeServiceCard(raw, idx = 0) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const titleEn = sanitizeText(raw.titleEn, 120);
  const titleUr = sanitizeText(raw.titleUr, 140);
  const descEn = sanitizeText(raw.descEn, 400);
  const descUr = sanitizeText(raw.descUr, 450);
  const url = typeof raw.url === 'string' ? raw.url.trim() : '';
  if (!titleEn || !isAllowedServiceUrl(url)) return null;

  const rawId = sanitizeText(raw.id || '', 64)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const id = rawId || ('service-' + String(idx + 1));
  const icon = sanitizeText(raw.icon || 'link', 32).toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'link';
  const category = sanitizeText(raw.category || 'general', 40).toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'general';

  return {
    id,
    titleEn,
    titleUr,
    descEn,
    descUr,
    url,
    icon,
    category
  };
}

export async function loadOurServices(db) {
  const fallback = {
    services: DEFAULT_OUR_SERVICES.map((s) => ({ ...s })),
    isDefault: true,
    updatedAt: null,
    updatedBy: ''
  };
  if (!db) return fallback;

  try {
    const row = await db
      .prepare('SELECT value_json, updated_at, updated_by FROM app_settings WHERE key = ? LIMIT 1')
      .bind(SERVICES_SETTING_KEY)
      .first();
    if (!row || typeof row.value_json !== 'string' || !row.value_json.trim()) {
      return fallback;
    }
    const parsed = JSON.parse(row.value_json);
    const list = Array.isArray(parsed)
      ? parsed
      : (parsed && Array.isArray(parsed.services) ? parsed.services : null);
    if (!list) return fallback;

    const normalized = [];
    const seenIds = new Set();
    for (let i = 0; i < list.length && normalized.length < 30; i++) {
      const card = normalizeServiceCard(list[i], i);
      if (!card) continue;
      if (seenIds.has(card.id)) {
        card.id = card.id + '-' + String(i + 1);
      }
      seenIds.add(card.id);
      normalized.push(card);
    }
    if (!normalized.length && list.length > 0) {
      return fallback;
    }
    return {
      services: normalized,
      isDefault: false,
      updatedAt: row.updated_at || null,
      updatedBy: row.updated_by || ''
    };
  } catch {
    return fallback;
  }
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
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);
  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const db = getDb(env);
  const loaded = await loadOurServices(db);
  const payload = {
    ok: true,
    isDefault: loaded.isDefault,
    updatedAt: loaded.updatedAt,
    services: loaded.services
  };
  const payloadStr = JSON.stringify(payload);
  const etag = 'W/"' + (await sha256Hex(payloadStr)).slice(0, 16) + '"';
  const cacheHeaders = {
    ETag: etag,
    'Cache-Control': 'public, max-age=120, s-maxage=300, stale-while-revalidate=600',
    ...cors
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

  return jsonResponse(payload, 200, req, env, cacheHeaders);
}
