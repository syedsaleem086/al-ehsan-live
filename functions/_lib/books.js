// Canonical Hazrath Peer Zulfiqar Books Registry, Validation & D1 Persistence for Al-Ehsan.
// Pure WebCrypto / ESM compatible with Cloudflare Pages Functions and Node 22.

import { sanitizeText } from './http.js';
import { toSqliteUtc } from './auth.js';

export const BOOKS_SETTING_KEY = 'hazrath_books_catalog';
export const MAX_BOOKS = 100;
export const MAX_CHAPTERS_PER_BOOK = 40;

const VALID_STATUSES = new Set(['published', 'coming_soon', 'hidden']);
const VALID_CATEGORIES = new Set(['tasawwuf', 'seerah', 'sulook', 'islah', 'adaab', 'general']);
const VALID_COVER_STYLES = new Set([
  'emerald-gold',
  'royal-navy',
  'burgundy-gold',
  'teal-bronze',
  'indigo-gold',
  'amber-ink',
  'forest-sage'
]);

const DEFAULT_AUTHOR_EN = 'Hazrath Maulana Peer Zulfiqar Ahmad Naqshbandi (DB)';
const DEFAULT_AUTHOR_UR = 'حضرت مولانا پیر ذوالفقار احمد نقشبندی دامت برکاتہم';

export const DEFAULT_BOOKS = Object.freeze([
  Object.freeze({
    id: 'ishq-e-ilahi',
    titleEn: 'Ishq-e-Ilahi (Love for Allah)',
    titleUr: 'عشقِ الٰہی',
    subtitleEn: "Awakening True Divine Love Through Qur'an, Sunnah & Zikr",
    subtitleUr: 'قرآن، سنت اور ذکر کی روشنی میں محبتِ الٰہی کا حصول',
    authorEn: DEFAULT_AUTHOR_EN,
    authorUr: DEFAULT_AUTHOR_UR,
    category: 'tasawwuf',
    languages: Object.freeze(['en', 'ur']),
    status: 'published',
    isPopular: true,
    popularOrder: 1,
    popularTagEn: 'Most Popular',
    popularTagUr: 'مقبول ترین',
    sortOrder: 1,
    pagesApprox: 248,
    readMins: 35,
    coverStyle: 'emerald-gold',
    coverTitleAr: 'عِشْقِ اِلٰہِیْ',
    summaryEn: 'A celebrated foundational treatise exploring how a believer cultivates deep, sincere love for Allah Most High through obedience, heartfelt Zikr, repentance, and detachment from heedlessness.',
    summaryUr: 'محبتِ الٰہی پر حضرت دامت برکاتہم کی شہرۂ آفاق تصنیف، جس میں قرآن و سنت اور اسلاف کے واقعات کی روشنی میں دل میں اللہ تعالیٰ کی سچی محبت پیدا کرنے کے عملی طریقے بیان کیے گئے ہیں۔',
    pdfUrlEn: '',
    pdfUrlUr: '',
    externalUrl: 'https://www.tasawwuf.co/',
    isBuiltIn: true
  }),
  Object.freeze({
    id: 'ishq-e-rasool',
    titleEn: 'Ishq-e-Rasool (Love for the Prophet)',
    titleUr: 'عشقِ رسول ﷺ',
    subtitleEn: 'Devotion, Reverence & Living the Blessed Sunnah Every Day',
    subtitleUr: 'محبتِ نبوی ﷺ، ادب اور ہر لمحہ اتباعِ سنت کا عملی نمونہ',
    authorEn: DEFAULT_AUTHOR_EN,
    authorUr: DEFAULT_AUTHOR_UR,
    category: 'seerah',
    languages: Object.freeze(['en', 'ur']),
    status: 'published',
    isPopular: true,
    popularOrder: 2,
    popularTagEn: 'Most Popular',
    popularTagUr: 'مقبول ترین',
    sortOrder: 2,
    pagesApprox: 264,
    readMins: 38,
    coverStyle: 'royal-navy',
    coverTitleAr: 'عِشْقِ رَسُوْلْ ﷺ',
    summaryEn: 'An inspiring journey through the devotion of the Sahabah and pious elders toward Prophet Muhammad (peace be upon him), illuminating how abundant Durood and living the Sunnah perfect our Iman.',
    summaryUr: 'صحابہ کرام اور اکابر امت کے عشقِ رسول ﷺ کے ایمان افروز واقعات، کثرتِ درود شریف کی برکات اور روزمرہ زندگی میں سنتِ نبوی ﷺ کو زندہ کرنے کی دل نشین رہنمائی۔',
    pdfUrlEn: '',
    pdfUrlUr: '',
    externalUrl: 'https://www.tasawwuf.co/',
    isBuiltIn: true
  }),
  Object.freeze({
    id: 'tasawwuf-o-sulook',
    titleEn: 'Tasawwuf & Sulook',
    titleUr: 'تصوف و سلوک',
    subtitleEn: 'The Authentic Science of Purification of the Heart (Tazkiyah & Ihsan)',
    subtitleUr: 'تزکیۂ نفس، احسان اور اصلاحِ باطن کا مستند علمی و عملی نصاب',
    authorEn: DEFAULT_AUTHOR_EN,
    authorUr: DEFAULT_AUTHOR_UR,
    category: 'sulook',
    languages: Object.freeze(['en', 'ur']),
    status: 'published',
    isPopular: true,
    popularOrder: 3,
    popularTagEn: 'Popular',
    popularTagUr: 'مقبول',
    sortOrder: 3,
    pagesApprox: 312,
    readMins: 42,
    coverStyle: 'burgundy-gold',
    coverTitleAr: 'تَصَوُّفْ وَ سُلُوْکْ',
    summaryEn: 'A clear, authoritative introduction to classical Islamic spirituality grounded strictly in Shariah, explaining Tazkiyah, the station of Ihsan, spiritual diseases, and the Naqshbandi Mujaddidi path.',
    summaryUr: 'قرآن و سنت اور شریعت کے دائرے میں مستند تصوف و سلوک کا جامع تعارف، جس میں تزکیۂ نفس، مقامِ احسان، باطنی امراض کا علاج اور سلسلہ نقشبندیہ مجددیہ کے اصول بیان کیے گئے ہیں۔',
    pdfUrlEn: '',
    pdfUrlUr: '',
    externalUrl: 'https://www.tasawwuf.co/',
    isBuiltIn: true
  }),
  Object.freeze({
    id: 'haya-aur-pakdamni',
    titleEn: 'Haya aur Pakdamni (Modesty & Chastity)',
    titleUr: 'حیا اور پاکدامنی',
    subtitleEn: 'Guarding Dignity, the Gaze & Spiritual Purity in a Challenging Era',
    subtitleUr: 'پرفتن دور میں عفت، حیا، حفاظتِ نگاہ اور پاکیزہ کردار کا تحفظ',
    authorEn: DEFAULT_AUTHOR_EN,
    authorUr: DEFAULT_AUTHOR_UR,
    category: 'islah',
    languages: Object.freeze(['en', 'ur']),
    status: 'published',
    isPopular: false,
    popularOrder: 4,
    popularTagEn: 'Essential Read',
    popularTagUr: 'لازمی مطالعہ',
    sortOrder: 4,
    pagesApprox: 216,
    readMins: 32,
    coverStyle: 'teal-bronze',
    coverTitleAr: 'حَیَا اَوْر پَاکْدَامَنِیْ',
    summaryEn: 'A compassionate, deeply practical guide to reviving Prophetic modesty (Haya), safeguarding the gaze and digital habits, and building pure, honorable hearts and families.',
    summaryUr: 'حیا کو ایمان کا لازمی جز قرار دیتے ہوئے جدید دور کے فتنوں سے نگاہ، دل اور خاندانی پاکیزگی کی حفاظت کے لیے نہایت مؤثر، مشفقانہ اور عملی رہنمائی۔',
    pdfUrlEn: '',
    pdfUrlUr: '',
    externalUrl: 'https://www.tasawwuf.co/',
    isBuiltIn: true
  }),
  Object.freeze({
    id: 'qalb-e-saleem',
    titleEn: 'Qalb-e-Saleem (The Sound Heart)',
    titleUr: 'قلبِ سلیم',
    subtitleEn: 'Healing Spiritual Ailments & Attaining a Pure, Tranquil Heart',
    subtitleUr: 'دل کے امراض کا علاج اور پاکیزہ و مطمئن قلبِ سلیم کا حصول',
    authorEn: DEFAULT_AUTHOR_EN,
    authorUr: DEFAULT_AUTHOR_UR,
    category: 'islah',
    languages: Object.freeze(['en', 'ur']),
    status: 'coming_soon',
    isPopular: false,
    popularOrder: 5,
    popularTagEn: 'Reader Favorite',
    popularTagUr: 'پسندیدہ',
    sortOrder: 5,
    pagesApprox: 196,
    readMins: 30,
    coverStyle: 'indigo-gold',
    coverTitleAr: 'قَلْبِ سَلِیْمْ',
    summaryEn: 'Centered on the Qur\'anic verse that only a "Sound Heart" (Qalb-e-Saleem) will avail on the Day of Judgment, offering practical spiritual medicine to cleanse malice, anxiety, and attachment to sin.',
    summaryUr: 'قرآنِ کریم میں کامیابی کی شرط قرار دیے گئے "قلبِ سلیم" کی تشریح، دل کو کینہ، اضطراب اور غفلت سے پاک کرنے کے آسان اور مؤثر روحانی نسخے۔',
    pdfUrlEn: '',
    pdfUrlUr: '',
    externalUrl: 'https://www.tasawwuf.co/',
    isBuiltIn: true
  }),
  Object.freeze({
    id: 'ba-adab-ba-naseeb',
    titleEn: 'Ba-Adab Ba-Naseeb (Etiquette & Fortune)',
    titleUr: 'با ادب با نصیب',
    subtitleEn: 'How Respect Toward Allah, Parents, Teachers & Elders Brings Barakah',
    subtitleUr: 'اللہ، رسول ﷺ، والدین، اساتذہ اور بڑوں کے ادب سے کامیابی و برکت کے راز',
    authorEn: DEFAULT_AUTHOR_EN,
    authorUr: DEFAULT_AUTHOR_UR,
    category: 'adaab',
    languages: Object.freeze(['en', 'ur']),
    status: 'coming_soon',
    isPopular: false,
    popularOrder: 6,
    popularTagEn: 'Family Classic',
    popularTagUr: 'خاندانی نصاب',
    sortOrder: 6,
    pagesApprox: 204,
    readMins: 28,
    coverStyle: 'amber-ink',
    coverTitleAr: 'بَا اَدَبْ بَا نَصِیْبْ',
    summaryEn: 'A beloved book illustrating through unforgettable real stories how Adab (reverence and good manners) toward Allah, the Qur\'an, parents, teachers, and elders is the secret behind every lasting success.',
    summaryUr: 'ایمان افروز واقعات کی روشنی میں ایک مقبول کتاب، جو بتاتی ہے کہ اللہ، قرآن، والدین، اساتذہ اور اکابر کا ادب ہی دینی و دنیوی کامیابی اور برکت کی اصل کنجی ہے۔',
    pdfUrlEn: '',
    pdfUrlUr: '',
    externalUrl: 'https://www.tasawwuf.co/',
    isBuiltIn: true
  }),
  Object.freeze({
    id: 'mamulaat-e-naqshbandiyyah',
    titleEn: "Ma'mulat-e-Naqshbandiyyah",
    titleUr: 'معمولاتِ نقشبندیہ',
    subtitleEn: 'Daily Practices, Muraqabah, Lataif & Structured Routine of a Saalik',
    subtitleUr: 'سالکینِ نقشبندیہ کے روزانہ معمولات، مراقبہ، لطائف اور منظم روحانی جدول',
    authorEn: DEFAULT_AUTHOR_EN,
    authorUr: DEFAULT_AUTHOR_UR,
    category: 'sulook',
    languages: Object.freeze(['en', 'ur']),
    status: 'coming_soon',
    isPopular: false,
    popularOrder: 7,
    popularTagEn: 'Saalik Guide',
    popularTagUr: 'رہنمائے سالک',
    sortOrder: 7,
    pagesApprox: 180,
    readMins: 26,
    coverStyle: 'forest-sage',
    coverTitleAr: 'مَعْمُوْلَاتِ نَقْشْبَنْدِیَّہ',
    summaryEn: 'A practical handbook detailing the daily Naqshbandi Mujaddidi Ma\'mulat: Muraqabah, daily Tasbihat, Qur\'an Tilawat, Wuquf-e-Qalbi, and Rabt-e-Shaikh for steady lifelong consistency.',
    summaryUr: 'سلسلہ عالیہ نقشبندیہ مجددیہ کے روزانہ معمولات یعنی مراقبہ، تسبیحات، تلاوتِ قرآن، وقوفِ قلبی اور ربطِ شیخ پر جامع اور آسان عملی رہنما کتاب۔',
    pdfUrlEn: '',
    pdfUrlUr: '',
    externalUrl: 'https://www.tasawwuf.co/',
    isBuiltIn: true
  })
]);

const BUILTIN_IDS = new Set(DEFAULT_BOOKS.map((b) => b.id));

export function isAllowedBookUrl(rawUrl) {
  if (rawUrl === '' || rawUrl == null) return true;
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.length > 512) return false;
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;
  if (trimmed.startsWith('//')) return false;
  // Allow safe same-origin docs/*.pdf relative paths
  if (/^docs\/[a-zA-Z0-9._/-]+\.pdf$/i.test(trimmed) && !trimmed.includes('..')) {
    return true;
  }
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    const proto = parsed.protocol.toLowerCase();
    return (proto === 'https:' || proto === 'http:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function normalizeChapter(raw, idx) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const titleEn = sanitizeText(raw.titleEn, 160);
  const titleUr = sanitizeText(raw.titleUr, 180);
  if (!titleEn && !titleUr) return null;
  const id = sanitizeText(raw.id || ('ch-' + String(idx + 1)), 48)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-') || ('ch-' + String(idx + 1));
  const bodyEn = Array.isArray(raw.bodyEn)
    ? raw.bodyEn.map((p) => sanitizeText(p, 2000)).filter(Boolean).slice(0, 20)
    : (typeof raw.bodyEn === 'string' && raw.bodyEn.trim()
      ? raw.bodyEn.split(/\n{2,}/).map((p) => sanitizeText(p, 2000)).filter(Boolean).slice(0, 20)
      : []);
  const bodyUr = Array.isArray(raw.bodyUr)
    ? raw.bodyUr.map((p) => sanitizeText(p, 2400)).filter(Boolean).slice(0, 20)
    : (typeof raw.bodyUr === 'string' && raw.bodyUr.trim()
      ? raw.bodyUr.split(/\n{2,}/).map((p) => sanitizeText(p, 2400)).filter(Boolean).slice(0, 20)
      : []);
  return {
    id,
    num: Number.isFinite(Number(raw.num)) && Number(raw.num) > 0 ? Math.floor(Number(raw.num)) : (idx + 1),
    titleEn: titleEn || titleUr,
    titleUr: titleUr || titleEn,
    summaryEn: sanitizeText(raw.summaryEn, 320),
    summaryUr: sanitizeText(raw.summaryUr, 360),
    quoteAr: sanitizeText(raw.quoteAr, 600),
    quoteRefEn: sanitizeText(raw.quoteRefEn, 240),
    quoteRefUr: sanitizeText(raw.quoteRefUr, 280),
    bodyEn,
    bodyUr
  };
}

export function normalizeBookRecord(raw, idx = 0) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const titleEn = sanitizeText(raw.titleEn, 160);
  const titleUr = sanitizeText(raw.titleUr, 180);
  if (!titleEn && !titleUr) return null;

  const rawId = sanitizeText(raw.id || '', 64)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const id = rawId || ('book-' + String(idx + 1));

  const pdfUrlEn = typeof raw.pdfUrlEn === 'string' ? raw.pdfUrlEn.trim() : '';
  const pdfUrlUr = typeof raw.pdfUrlUr === 'string' ? raw.pdfUrlUr.trim() : '';
  const externalUrl = typeof raw.externalUrl === 'string' ? raw.externalUrl.trim() : '';
  if (!isAllowedBookUrl(pdfUrlEn) || !isAllowedBookUrl(pdfUrlUr) || !isAllowedBookUrl(externalUrl)) {
    return null;
  }

  const rawStatus = sanitizeText(raw.status || 'published', 24).toLowerCase();
  const status = VALID_STATUSES.has(rawStatus) ? rawStatus : 'published';

  const rawCat = sanitizeText(raw.category || 'tasawwuf', 32).toLowerCase();
  const category = VALID_CATEGORIES.has(rawCat) ? rawCat : 'tasawwuf';

  const rawCover = sanitizeText(raw.coverStyle || 'emerald-gold', 32).toLowerCase();
  const coverStyle = VALID_COVER_STYLES.has(rawCover) ? rawCover : 'emerald-gold';

  const langs = Array.isArray(raw.languages)
    ? raw.languages.map((l) => String(l || '').toLowerCase()).filter((l) => l === 'en' || l === 'ur' || l === 'ar')
    : ['en', 'ur'];
  const uniqueLangs = Array.from(new Set(langs.length ? langs : ['en', 'ur']));

  const sortOrder = Number.isFinite(Number(raw.sortOrder))
    ? Math.max(1, Math.min(9999, Math.floor(Number(raw.sortOrder))))
    : (idx + 1);
  const popularOrder = Number.isFinite(Number(raw.popularOrder))
    ? Math.max(1, Math.min(9999, Math.floor(Number(raw.popularOrder))))
    : (idx + 1);
  const pagesApprox = Number.isFinite(Number(raw.pagesApprox))
    ? Math.max(0, Math.min(5000, Math.floor(Number(raw.pagesApprox))))
    : 0;
  const readMins = Number.isFinite(Number(raw.readMins))
    ? Math.max(0, Math.min(1000, Math.floor(Number(raw.readMins))))
    : 0;

  const rec = {
    id,
    titleEn: titleEn || titleUr,
    titleUr: titleUr || titleEn,
    subtitleEn: sanitizeText(raw.subtitleEn, 220),
    subtitleUr: sanitizeText(raw.subtitleUr, 260),
    authorEn: sanitizeText(raw.authorEn, 160) || DEFAULT_AUTHOR_EN,
    authorUr: sanitizeText(raw.authorUr, 180) || DEFAULT_AUTHOR_UR,
    category,
    languages: uniqueLangs,
    status,
    isPopular: Boolean(raw.isPopular),
    popularOrder,
    popularTagEn: sanitizeText(raw.popularTagEn, 40) || 'Most Popular',
    popularTagUr: sanitizeText(raw.popularTagUr, 48) || 'مقبول ترین',
    sortOrder,
    pagesApprox,
    readMins,
    coverStyle,
    coverTitleAr: sanitizeText(raw.coverTitleAr, 120),
    summaryEn: sanitizeText(raw.summaryEn, 800),
    summaryUr: sanitizeText(raw.summaryUr, 900),
    pdfUrlEn,
    pdfUrlUr,
    externalUrl,
    isBuiltIn: BUILTIN_IDS.has(id)
  };

  if (Array.isArray(raw.keyTakeawaysEn)) {
    rec.keyTakeawaysEn = raw.keyTakeawaysEn.map((k) => sanitizeText(k, 260)).filter(Boolean).slice(0, 10);
  }
  if (Array.isArray(raw.keyTakeawaysUr)) {
    rec.keyTakeawaysUr = raw.keyTakeawaysUr.map((k) => sanitizeText(k, 300)).filter(Boolean).slice(0, 10);
  }
  if (Array.isArray(raw.chapters) && raw.chapters.length) {
    const cleanChs = raw.chapters.slice(0, MAX_CHAPTERS_PER_BOOK).map(normalizeChapter).filter(Boolean);
    if (cleanChs.length) rec.chapters = cleanChs;
  }

  return rec;
}

export function sortBooksList(list) {
  return list.slice().sort((a, b) => {
    const ao = Number(a.sortOrder) || 9999;
    const bo = Number(b.sortOrder) || 9999;
    if (ao !== bo) return ao - bo;
    return String(a.titleEn || '').localeCompare(String(b.titleEn || ''));
  });
}

export function getPopularBookIds(books) {
  return books
    .filter((b) => b && b.status === 'published' && b.isPopular)
    .sort((a, b) => {
      const ap = Number(a.popularOrder) || 9999;
      const bp = Number(b.popularOrder) || 9999;
      if (ap !== bp) return ap - bp;
      return (Number(a.sortOrder) || 9999) - (Number(b.sortOrder) || 9999);
    })
    .map((b) => b.id);
}

export function getDefaultBooksClone() {
  return DEFAULT_BOOKS.map((b) => ({
    ...b,
    languages: Array.isArray(b.languages) ? b.languages.slice() : ['en', 'ur']
  }));
}

export async function loadBooksCatalog(db) {
  const fallbackBooks = getDefaultBooksClone();
  const fallback = {
    books: fallbackBooks,
    popularIds: getPopularBookIds(fallbackBooks),
    isDefault: true,
    updatedAt: null,
    updatedBy: ''
  };
  if (!db) return fallback;

  try {
    const row = await db
      .prepare('SELECT value_json, updated_at, updated_by FROM app_settings WHERE key = ? LIMIT 1')
      .bind(BOOKS_SETTING_KEY)
      .first();
    if (!row || typeof row.value_json !== 'string' || !row.value_json.trim()) {
      return fallback;
    }
    const parsed = JSON.parse(row.value_json);
    const rawList = Array.isArray(parsed)
      ? parsed
      : (parsed && Array.isArray(parsed.books) ? parsed.books : null);
    if (!rawList) return fallback;

    const normalized = [];
    const seenIds = new Set();
    for (let i = 0; i < rawList.length && normalized.length < MAX_BOOKS; i++) {
      const rec = normalizeBookRecord(rawList[i], i);
      if (!rec) continue;
      if (seenIds.has(rec.id)) {
        rec.id = rec.id + '-' + String(i + 1);
      }
      seenIds.add(rec.id);
      normalized.push(rec);
    }
    if (!normalized.length && rawList.length > 0) {
      return fallback;
    }
    const sorted = sortBooksList(normalized);
    return {
      books: sorted,
      popularIds: getPopularBookIds(sorted),
      isDefault: false,
      updatedAt: row.updated_at || null,
      updatedBy: row.updated_by || ''
    };
  } catch {
    return fallback;
  }
}

export async function saveBooksCatalog(db, validatedBooks, updatedBy) {
  const updatedAt = toSqliteUtc();
  const actor = sanitizeText(updatedBy || 'admin', 128) || 'admin';
  const sorted = sortBooksList(validatedBooks);
  const valueJson = JSON.stringify({ version: 1, books: sorted });

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS app_settings (
         key TEXT PRIMARY KEY,
         value_json TEXT NOT NULL DEFAULT '{}',
         updated_by TEXT NOT NULL DEFAULT '',
         updated_at TEXT NOT NULL DEFAULT ''
       )`
    )
    .run();

  await db
    .prepare(
      `INSERT INTO app_settings (key, value_json, updated_by, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value_json = excluded.value_json,
         updated_by = excluded.updated_by,
         updated_at = excluded.updated_at`
    )
    .bind(BOOKS_SETTING_KEY, valueJson, actor, updatedAt)
    .run();

  return {
    books: sorted,
    popularIds: getPopularBookIds(sorted),
    isDefault: false,
    updatedAt,
    updatedBy: actor
  };
}
