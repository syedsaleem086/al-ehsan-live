// Government ID image validation, optical clarity checks, QR XML parser,
// deterministic multi-country OCR address parser, and Workers AI Vision extraction.
// Pure ESM with zero external dependencies, compatible with Cloudflare Pages Functions & Node 22.

import { hmacSha256Hex, sanitizeText, sha256Hex, timingSafeEqualStr } from './http.js';

export const VALID_GOV_ID_TYPES = Object.freeze([
  'aadhaar',
  'passport',
  'driving_license',
  'voter_id',
  'national_id',
  'other_gov_id'
]);

const VALID_GOV_ID_TYPE_SET = new Set(VALID_GOV_ID_TYPES);
const DATA_URL_RE = /^data:(image\/jpeg|image\/webp);base64,([A-Za-z0-9+/=]+)$/;
const MIN_ID_IMAGE_BYTES = 4000;
const DEFAULT_MAX_ID_IMAGE_BYTES = 450 * 1024;

const COUNTRY_NAME_BY_CODE = Object.freeze({
  IN: 'India',
  AU: 'Australia',
  US: 'United States',
  GB: 'United Kingdom',
  CA: 'Canada',
  PK: 'Pakistan',
  AE: 'United Arab Emirates',
  SA: 'Saudi Arabia',
  BD: 'Bangladesh',
  MY: 'Malaysia',
  SG: 'Singapore',
  NZ: 'New Zealand',
  QA: 'Qatar',
  KW: 'Kuwait',
  OM: 'Oman',
  BH: 'Bahrain',
  ZA: 'South Africa',
  DE: 'Germany',
  FR: 'France',
  ID: 'Indonesia',
  TR: 'Turkey'
});

// All 28 Indian States + 8 Union Territories (canonical name -> regex patterns)
const INDIAN_STATES_AND_UTS = Object.freeze([
  { name: 'Andhra Pradesh', aliases: ['andhra pradesh'] },
  { name: 'Arunachal Pradesh', aliases: ['arunachal pradesh'] },
  { name: 'Assam', aliases: ['assam'] },
  { name: 'Bihar', aliases: ['bihar'] },
  { name: 'Chhattisgarh', aliases: ['chhattisgarh', 'chattisgarh'] },
  { name: 'Goa', aliases: ['goa'] },
  { name: 'Gujarat', aliases: ['gujarat', 'gujrat'] },
  { name: 'Haryana', aliases: ['haryana'] },
  { name: 'Himachal Pradesh', aliases: ['himachal pradesh'] },
  { name: 'Jharkhand', aliases: ['jharkhand'] },
  { name: 'Karnataka', aliases: ['karnataka'] },
  { name: 'Kerala', aliases: ['kerala'] },
  { name: 'Madhya Pradesh', aliases: ['madhya pradesh'] },
  { name: 'Maharashtra', aliases: ['maharashtra'] },
  { name: 'Manipur', aliases: ['manipur'] },
  { name: 'Meghalaya', aliases: ['meghalaya'] },
  { name: 'Mizoram', aliases: ['mizoram'] },
  { name: 'Nagaland', aliases: ['nagaland'] },
  { name: 'Odisha', aliases: ['odisha', 'orissa'] },
  { name: 'Punjab', aliases: ['punjab'] },
  { name: 'Rajasthan', aliases: ['rajasthan'] },
  { name: 'Sikkim', aliases: ['sikkim'] },
  { name: 'Tamil Nadu', aliases: ['tamil nadu', 'tamilnadu'] },
  { name: 'Telangana', aliases: ['telangana'] },
  { name: 'Tripura', aliases: ['tripura'] },
  { name: 'Uttar Pradesh', aliases: ['uttar pradesh'] },
  { name: 'Uttarakhand', aliases: ['uttarakhand', 'uttaranchal'] },
  { name: 'West Bengal', aliases: ['west bengal'] },
  { name: 'Andaman and Nicobar Islands', aliases: ['andaman and nicobar islands', 'andaman & nicobar islands', 'andaman and nicobar', 'andaman & nicobar'] },
  { name: 'Chandigarh', aliases: ['chandigarh'] },
  { name: 'Dadra and Nagar Haveli and Daman and Diu', aliases: ['dadra and nagar haveli and daman and diu', 'dadra & nagar haveli and daman & diu', 'dadra and nagar haveli', 'dadra & nagar haveli', 'daman and diu', 'daman & diu'] },
  { name: 'Delhi', aliases: ['nct of delhi', 'national capital territory of delhi', 'delhi'] },
  { name: 'Jammu and Kashmir', aliases: ['jammu and kashmir', 'jammu & kashmir'] },
  { name: 'Ladakh', aliases: ['ladakh'] },
  { name: 'Lakshadweep', aliases: ['lakshadweep'] },
  { name: 'Puducherry', aliases: ['puducherry', 'pondicherry'] }
]);

const INDIAN_CITY_TO_STATE = Object.freeze({
  bengaluru: 'Karnataka',
  bangalore: 'Karnataka',
  mysuru: 'Karnataka',
  mysore: 'Karnataka',
  mangaluru: 'Karnataka',
  mangalore: 'Karnataka',
  mumbai: 'Maharashtra',
  pune: 'Maharashtra',
  nagpur: 'Maharashtra',
  nashik: 'Maharashtra',
  thane: 'Maharashtra',
  aurangabad: 'Maharashtra',
  hyderabad: 'Telangana',
  secunderabad: 'Telangana',
  warangal: 'Telangana',
  chennai: 'Tamil Nadu',
  coimbatore: 'Tamil Nadu',
  madurai: 'Tamil Nadu',
  lucknow: 'Uttar Pradesh',
  kanpur: 'Uttar Pradesh',
  noida: 'Uttar Pradesh',
  ghaziabad: 'Uttar Pradesh',
  varanasi: 'Uttar Pradesh',
  agra: 'Uttar Pradesh',
  aligarh: 'Uttar Pradesh',
  deoband: 'Uttar Pradesh',
  saharanpur: 'Uttar Pradesh',
  ahmedabad: 'Gujarat',
  surat: 'Gujarat',
  vadodara: 'Gujarat',
  rajkot: 'Gujarat',
  kolkata: 'West Bengal',
  howrah: 'West Bengal',
  jaipur: 'Rajasthan',
  jodhpur: 'Rajasthan',
  udaipur: 'Rajasthan',
  ajmer: 'Rajasthan',
  kochi: 'Kerala',
  thiruvananthapuram: 'Kerala',
  kozhikode: 'Kerala',
  bhopal: 'Madhya Pradesh',
  indore: 'Madhya Pradesh',
  patna: 'Bihar',
  ranchi: 'Jharkhand',
  bhubaneswar: 'Odisha',
  guwahati: 'Assam',
  srinagar: 'Jammu and Kashmir',
  jammu: 'Jammu and Kashmir',
  gurugram: 'Haryana',
  gurgaon: 'Haryana',
  faridabad: 'Haryana',
  amritsar: 'Punjab',
  ludhiana: 'Punjab',
  dehradun: 'Uttarakhand',
  vijayawada: 'Andhra Pradesh',
  visakhapatnam: 'Andhra Pradesh',
  'new delhi': 'Delhi'
});

const AU_STATE_CODES = new Set(['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT']);
const AU_STATE_NAMES = Object.freeze({
  'new south wales': 'NSW',
  victoria: 'VIC',
  queensland: 'QLD',
  'western australia': 'WA',
  'south australia': 'SA',
  tasmania: 'TAS',
  'australian capital territory': 'ACT',
  'northern territory': 'NT'
});

const US_STATE_CODES = new Set([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC'
]);

const US_STATE_NAMES = Object.freeze({
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA',
  colorado: 'CO', connecticut: 'CT', delaware: 'DE', florida: 'FL', georgia: 'GA',
  hawaii: 'HI', idaho: 'ID', illinois: 'IL', indiana: 'IN', iowa: 'IA',
  kansas: 'KS', kentucky: 'KY', louisiana: 'LA', maine: 'ME', maryland: 'MD',
  massachusetts: 'MA', michigan: 'MI', minnesota: 'MN', mississippi: 'MS', missouri: 'MO',
  montana: 'MT', nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ',
  'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND',
  ohio: 'OH', oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI',
  'south carolina': 'SC', 'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT',
  vermont: 'VT', virginia: 'VA', washington: 'WA', 'west virginia': 'WV',
  wisconsin: 'WI', wyoming: 'WY', 'district of columbia': 'DC'
});

const CA_PROVINCE_CODES = new Set(['ON', 'QC', 'BC', 'AB', 'MB', 'SK', 'NS', 'NB', 'NL', 'PE', 'NT', 'YT', 'NU']);
const CA_PROVINCE_NAMES = Object.freeze({
  ontario: 'ON',
  quebec: 'QC',
  'british columbia': 'BC',
  alberta: 'AB',
  manitoba: 'MB',
  saskatchewan: 'SK',
  'nova scotia': 'NS',
  'new brunswick': 'NB',
  'newfoundland and labrador': 'NL',
  'prince edward island': 'PE',
  'northwest territories': 'NT',
  yukon: 'YT',
  nunavut: 'NU'
});

const PK_PROVINCES = Object.freeze([
  { name: 'Sindh', aliases: ['sindh'] },
  { name: 'Punjab', aliases: ['punjab'] },
  { name: 'Khyber Pakhtunkhwa', aliases: ['khyber pakhtunkhwa', 'kpk', 'nwfp'] },
  { name: 'Balochistan', aliases: ['balochistan', 'baluchistan'] },
  { name: 'Islamabad', aliases: ['islamabad capital territory', 'islamabad'] },
  { name: 'Gilgit-Baltistan', aliases: ['gilgit-baltistan', 'gilgit baltistan'] },
  { name: 'Azad Kashmir', aliases: ['azad jammu and kashmir', 'azad kashmir', 'ajk'] }
]);

const PK_CITIES = new Set([
  'karachi', 'lahore', 'islamabad', 'rawalpindi', 'faisalabad',
  'multan', 'peshawar', 'quetta', 'sialkot', 'gujranwala', 'hyderabad'
]);

const UAE_EMIRATES = Object.freeze([
  'Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah'
]);

const SA_CITIES = Object.freeze([
  'Riyadh', 'Jeddah', 'Makkah', 'Mecca', 'Madinah', 'Medina', 'Dammam',
  'Khobar', 'Al Khobar', 'Dhahran', 'Taif', 'Tabuk', 'Abha', 'Buraidah', 'Jubail', 'Yanbu'
]);

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function decodeXmlEntities(str) {
  if (typeof str !== 'string' || !str) return '';
  return str
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = parseInt(num, 10);
      return Number.isFinite(code) && code >= 32 && code <= 0x10FFFF ? String.fromCodePoint(code) : ' ';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code >= 32 && code <= 0x10FFFF ? String.fromCodePoint(code) : ' ';
    });
}

export function normalizeGovIdType(raw) {
  if (typeof raw !== 'string') return 'other_gov_id';
  const cleaned = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (VALID_GOV_ID_TYPE_SET.has(cleaned)) return cleaned;
  if (cleaned.includes('aadhaar') || cleaned.includes('aadhar') || cleaned.includes('uidai')) return 'aadhaar';
  if (cleaned.includes('passport')) return 'passport';
  if (cleaned.includes('driving') || cleaned.includes('driver') || cleaned === 'dl') return 'driving_license';
  if (cleaned.includes('voter') || cleaned.includes('elector') || cleaned === 'epic') return 'voter_id';
  if (cleaned.includes('national') || cleaned.includes('emirates') || cleaned.includes('cnic') || cleaned.includes('iqama')) {
    return 'national_id';
  }
  return 'other_gov_id';
}

export function sanitizeIdLast4(raw) {
  if (raw === undefined || raw === null) return '';
  const alnum = String(raw).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!alnum) return '';
  return alnum.slice(-4);
}

function cleanField(val, maxLen) {
  return sanitizeText(val || '', maxLen)
    .replace(/\s+/g, ' ')
    .replace(/^[,;:\-\s]+|[,;:\-\s]+$/g, '')
    .trim();
}

function stripSensitiveIdNumbers(text) {
  if (!text) return '';
  return String(text)
    // 16-digit VID and 12-digit Aadhaar
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, ' ')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, ' ')
    // UAE Emirates ID 784-YYYY-NNNNNNN-C
    .replace(/\b784[\s-]?\d{4}[\s-]?\d{7}[\s-]?\d\b/g, ' ')
    // Pakistan CNIC NNNNN-NNNNNNN-N
    .replace(/\b\d{5}[\s-]?\d{7}[\s-]?\d\b/g, ' ')
    // Saudi Iqama (10 digits starting with 1 or 2)
    .replace(/\b[12]\d{9}\b/g, ' ')
    // Indian DL format e.g. MH12 20180012345
    .replace(/\b[A-Z]{2}\d{2}[\s-]?(?:19|20)\d{2}\d{6,8}\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countParsedFields(obj) {
  if (!obj || typeof obj !== 'object') return 0;
  const keys = ['fullName', 'addressLine1', 'addressLine2', 'city', 'state', 'postalCode', 'countryCode', 'idLast4'];
  let count = 0;
  for (let i = 0; i < keys.length; i++) {
    const v = obj[keys[i]];
    if (typeof v === 'string' && v.trim().length > 0) count++;
  }
  return count;
}

export function createEmptyExtracted(overrides = {}) {
  const base = {
    idType: 'other_gov_id',
    idLast4: '',
    fullName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    countryCode: '',
    countryName: '',
    confidence: 0,
    parsedFieldsCount: 0
  };
  const merged = { ...base, ...overrides };
  merged.idType = normalizeGovIdType(merged.idType);
  merged.idLast4 = sanitizeIdLast4(merged.idLast4);
  merged.fullName = cleanField(merged.fullName, 80);
  merged.addressLine1 = cleanField(stripSensitiveIdNumbers(merged.addressLine1), 160);
  merged.addressLine2 = cleanField(stripSensitiveIdNumbers(merged.addressLine2), 160);
  merged.city = cleanField(merged.city, 80);
  merged.state = cleanField(merged.state, 80);
  merged.postalCode = cleanField(merged.postalCode, 16).toUpperCase();
  const cc = typeof merged.countryCode === 'string' ? merged.countryCode.trim().toUpperCase() : '';
  merged.countryCode = /^[A-Z]{2}$/.test(cc) ? cc : '';
  merged.countryName = cleanField(merged.countryName, 80) || (merged.countryCode ? (COUNTRY_NAME_BY_CODE[merged.countryCode] || '') : '');
  merged.parsedFieldsCount = countParsedFields(merged);
  return merged;
}

export function decodeBase64ToBytes(b64) {
  const binStr = atob(b64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

export function detectImageMimeFromBytes(bytes) {
  if (!bytes || bytes.byteLength < 3) return null;
  if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
    return 'image/jpeg';
  }
  if (
    bytes.byteLength >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function parseImageDimensions(mimeType, bytes) {
  if (!bytes || bytes.byteLength < 16) return null;

  if (mimeType === 'image/jpeg') {
    if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) return null;
    let i = 2;
    const len = bytes.byteLength;
    while (i + 3 < len) {
      if (bytes[i] !== 0xFF) {
        i++;
        continue;
      }
      while (i < len && bytes[i] === 0xFF) i++;
      if (i >= len) break;
      const marker = bytes[i++];
      // Standalone markers without length
      if (marker === 0xD8 || marker === 0xD9 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
        continue;
      }
      if (marker === 0xDA) break; // Start of Scan: SOF must precede SOS
      if (i + 1 >= len) break;
      const segLen = (bytes[i] << 8) | bytes[i + 1];
      if (segLen < 2 || i + segLen > len) break;
      // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
      const isSof = (
        (marker >= 0xC0 && marker <= 0xC3) ||
        (marker >= 0xC5 && marker <= 0xC7) ||
        (marker >= 0xC9 && marker <= 0xCB) ||
        (marker >= 0xCD && marker <= 0xCF)
      );
      if (isSof && segLen >= 7 && i + 6 < len) {
        const height = (bytes[i + 3] << 8) | bytes[i + 4];
        const width = (bytes[i + 5] << 8) | bytes[i + 6];
        if (width > 0 && height > 0) return { width, height };
        return null;
      }
      i += segLen;
    }
    return null;
  }

  if (mimeType === 'image/webp') {
    if (
      bytes.byteLength < 30 ||
      bytes[0] !== 0x52 || bytes[1] !== 0x49 || bytes[2] !== 0x46 || bytes[3] !== 0x46 ||
      bytes[8] !== 0x57 || bytes[9] !== 0x45 || bytes[10] !== 0x42 || bytes[11] !== 0x50
    ) {
      return null;
    }
    const c0 = bytes[12], c1 = bytes[13], c2 = bytes[14], c3 = bytes[15];
    // VP8X (extended format)
    if (c0 === 0x56 && c1 === 0x50 && c2 === 0x38 && c3 === 0x58 && bytes.byteLength >= 30) {
      const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
      const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      return (width > 0 && height > 0) ? { width, height } : null;
    }
    // VP8L (lossless)
    if (c0 === 0x56 && c1 === 0x50 && c2 === 0x38 && c3 === 0x4C && bytes.byteLength >= 25 && bytes[20] === 0x2F) {
      const b0 = bytes[21], b1 = bytes[22], b2 = bytes[23], b3 = bytes[24];
      const width = 1 + (((b1 & 0x3F) << 8) | b0);
      const height = 1 + (((b3 & 0x0F) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6));
      return (width > 0 && height > 0) ? { width, height } : null;
    }
    // VP8  (lossy)
    if (c0 === 0x56 && c1 === 0x50 && c2 === 0x38 && c3 === 0x20 && bytes.byteLength >= 30) {
      if (bytes[23] === 0x9D && bytes[24] === 0x01 && bytes[25] === 0x2A) {
        const width = (bytes[26] | (bytes[27] << 8)) & 0x3FFF;
        const height = (bytes[28] | (bytes[29] << 8)) & 0x3FFF;
        return (width > 0 && height > 0) ? { width, height } : null;
      }
    }
    return null;
  }

  return null;
}

function getGovIdAttestationSecret(env) {
  if (!env || typeof env !== 'object') return '';
  const candidates = [env.GOV_ID_HMAC_SECRET, env.RECEIPT_HMAC_SECRET, env.ADMIN_SECRET, env.RG_ADMIN_KEY];
  for (let i = 0; i < candidates.length; i++) {
    const v = typeof candidates[i] === 'string' ? candidates[i].trim() : '';
    if (v) return v;
  }
  return '';
}

export async function signGovIdExtractionToken(env, { userId, frontSha256, backSha256 = '', aiVerified = false, expiresAtMs }) {
  const secret = getGovIdAttestationSecret(env);
  if (!secret || !userId || !frontSha256) return null;
  const exp = Number.isFinite(expiresAtMs) ? Math.floor(expiresAtMs) : (Date.now() + 10 * 60 * 1000);
  const flag = aiVerified ? '1' : '0';
  const payload = [String(userId), String(frontSha256), String(backSha256 || ''), flag, String(exp)].join('|');
  const sig = await hmacSha256Hex(secret, 'govid-extract-v1:' + payload);
  if (!sig) return null;
  return flag + '.' + exp + '.' + sig;
}

export async function verifyGovIdExtractionToken(env, token, { userId, frontSha256, backSha256 = '' }) {
  const secret = getGovIdAttestationSecret(env);
  if (!secret || typeof token !== 'string' || !token.trim() || !userId || !frontSha256) {
    return { valid: false, aiVerified: false };
  }
  const parts = token.trim().split('.');
  if (parts.length !== 3) return { valid: false, aiVerified: false };
  const flag = parts[0];
  const exp = Number(parts[1]);
  const sig = parts[2];
  if ((flag !== '0' && flag !== '1') || !Number.isFinite(exp) || exp <= Date.now() || !/^[0-9a-f]{64}$/i.test(sig)) {
    return { valid: false, aiVerified: false };
  }
  const payload = [String(userId), String(frontSha256), String(backSha256 || ''), flag, String(Math.floor(exp))].join('|');
  const expected = await hmacSha256Hex(secret, 'govid-extract-v1:' + payload);
  const ok = expected ? await timingSafeEqualStr(sig.toLowerCase(), expected) : false;
  return { valid: ok, aiVerified: ok && flag === '1' };
}

export async function validateAndDecodeIdImage(dataUrl, maxBytes = DEFAULT_MAX_ID_IMAGE_BYTES) {
  if (typeof dataUrl !== 'string' || !dataUrl.trim()) {
    return {
      ok: false,
      status: 400,
      error: 'invalid_image_format',
      message: 'Government ID image data URL is required (JPEG or WebP).'
    };
  }
  const trimmed = dataUrl.trim();
  const match = DATA_URL_RE.exec(trimmed);
  if (!match) {
    return {
      ok: false,
      status: 400,
      error: 'invalid_image_format',
      message: 'Only JPEG or WebP Government ID images are allowed.'
    };
  }

  const mimeType = match[1];
  const base64 = match[2];

  let bytes;
  try {
    bytes = decodeBase64ToBytes(base64);
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'invalid_image_format',
      message: 'Malformed base64 image payload.'
    };
  }

  if (bytes.byteLength < MIN_ID_IMAGE_BYTES) {
    return {
      ok: false,
      status: 400,
      error: 'image_too_small',
      message: 'Government ID image is too small or blank (minimum 4 KB required).'
    };
  }

  const limit = (typeof maxBytes === 'number' && Number.isFinite(maxBytes) && maxBytes > MIN_ID_IMAGE_BYTES)
    ? Math.floor(maxBytes)
    : DEFAULT_MAX_ID_IMAGE_BYTES;
  if (bytes.byteLength > limit) {
    return {
      ok: false,
      status: 413,
      error: 'image_too_large',
      message: 'Government ID image exceeds ' + Math.round(limit / 1024) + ' KB limit.'
    };
  }

  const detectedMime = detectImageMimeFromBytes(bytes);
  if (detectedMime !== mimeType) {
    return {
      ok: false,
      status: 400,
      error: 'invalid_image_magic_bytes',
      message: 'Image binary signature does not match declared JPEG or WebP format.'
    };
  }

  const dimensions = parseImageDimensions(mimeType, bytes);
  if (!dimensions || dimensions.width < 640 || dimensions.height < 400 || dimensions.width > 8000 || dimensions.height > 8000) {
    return {
      ok: false,
      status: 400,
      error: 'gov_id_not_clear',
      message: 'Government ID image dimensions are invalid or below minimum 640x400 resolution.'
    };
  }

  const sha256 = await sha256Hex(bytes);
  return {
    ok: true,
    mimeType,
    bytes,
    base64,
    byteSize: bytes.byteLength,
    width: dimensions.width,
    height: dimensions.height,
    sha256
  };
}

export function validateClarityMetrics(metrics, actualDimensions = null) {
  if (!metrics || typeof metrics !== 'object' || Array.isArray(metrics)) {
    return {
      ok: false,
      status: 400,
      error: 'gov_id_not_clear',
      message: 'Image clarity metrics are required. Please capture a clear, sharp Government ID photo.'
    };
  }

  const rawWidth = Number(metrics.width);
  const rawHeight = Number(metrics.height);
  const width = actualDimensions && Number.isFinite(actualDimensions.width) ? actualDimensions.width : rawWidth;
  const height = actualDimensions && Number.isFinite(actualDimensions.height) ? actualDimensions.height : rawHeight;
  const sharpness = Number(metrics.sharpness);
  const glareRatio = Number(metrics.glareRatio);
  const lumaMean = Number(metrics.lumaMean);
  const lumaStd = Number(metrics.lumaStd);
  const edgeDensity = metrics.edgeDensity !== undefined ? Number(metrics.edgeDensity) : 0.1;

  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 640 || height < 400) {
    return {
      ok: false,
      status: 400,
      error: 'gov_id_not_clear',
      message: 'Government ID image resolution is too small (minimum 640x400 required).'
    };
  }
  if (
    actualDimensions &&
    Number.isFinite(rawWidth) && Number.isFinite(rawHeight) &&
    rawWidth > 0 && rawHeight > 0 &&
    (Math.abs(rawWidth - actualDimensions.width) > Math.max(16, actualDimensions.width * 0.15) ||
     Math.abs(rawHeight - actualDimensions.height) > Math.max(16, actualDimensions.height * 0.15))
  ) {
    return {
      ok: false,
      status: 400,
      error: 'gov_id_not_clear',
      message: 'Reported image dimensions do not match the uploaded image.'
    };
  }

  if (!Number.isFinite(sharpness) || sharpness < 35) {
    return {
      ok: false,
      status: 400,
      error: 'gov_id_not_clear',
      message: 'Government ID image appears blurry. Hold steady and retake in sharper focus.'
    };
  }

  if (!Number.isFinite(glareRatio) || glareRatio < 0 || glareRatio > 0.25) {
    return {
      ok: false,
      status: 400,
      error: 'gov_id_not_clear',
      message: 'Heavy light glare detected on the Government ID. Tilt slightly away from direct light and retake.'
    };
  }

  if (!Number.isFinite(lumaMean) || lumaMean < 40) {
    return {
      ok: false,
      status: 400,
      error: 'gov_id_not_clear',
      message: 'Government ID image is too dark. Move to a well-lit area and retake.'
    };
  }

  if (lumaMean > 240) {
    return {
      ok: false,
      status: 400,
      error: 'gov_id_not_clear',
      message: 'Government ID image is overexposed or washed out. Reduce bright lighting and retake.'
    };
  }

  if (!Number.isFinite(lumaStd) || lumaStd < 16) {
    return {
      ok: false,
      status: 400,
      error: 'gov_id_not_clear',
      message: 'Government ID image looks blank or lacks readable contrast. Please capture a clear ID.'
    };
  }

  // Normalized 0..100 clarity score
  const sharpPts = Math.min(45, (sharpness / 140) * 45);
  const contrastPts = Math.min(25, (lumaStd / 65) * 25);
  const glarePts = Math.max(0, 15 * (1 - (glareRatio / 0.25)));
  const lumaDist = Math.abs(lumaMean - 135) / 105;
  const lumaPts = Math.max(0, 15 * (1 - lumaDist));
  const edgeBonus = Number.isFinite(edgeDensity) && edgeDensity > 0 ? Math.min(5, edgeDensity * 20) : 0;
  const clarityScore = Math.round(Math.min(100, sharpPts + contrastPts + glarePts + lumaPts + edgeBonus) * 10) / 10;

  return {
    ok: true,
    clarityScore,
    metrics: {
      width: Math.round(width),
      height: Math.round(height),
      sharpness: Math.round(sharpness * 100) / 100,
      glareRatio: Math.round(glareRatio * 10000) / 10000,
      lumaMean: Math.round(lumaMean * 100) / 100,
      lumaStd: Math.round(lumaStd * 100) / 100,
      edgeDensity: Number.isFinite(edgeDensity) ? Math.round(edgeDensity * 10000) / 10000 : 0
    }
  };
}

function normalizeIndianStateName(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const low = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  for (let i = 0; i < INDIAN_STATES_AND_UTS.length; i++) {
    const entry = INDIAN_STATES_AND_UTS[i];
    if (entry.name.toLowerCase() === low) return entry.name;
    for (let j = 0; j < entry.aliases.length; j++) {
      if (entry.aliases[j] === low) return entry.name;
    }
  }
  return cleanField(raw, 80);
}

export function parseAadhaarQrXml(xmlStr) {
  if (typeof xmlStr !== 'string') return null;
  const trimmed = xmlStr.trim();
  if (!trimmed || !/PrintLetterBarcodeData/i.test(trimmed)) return null;

  const tagMatch = /<PrintLetterBarcodeData\b([^>]*?)\/?>/i.exec(trimmed);
  if (!tagMatch) return null;

  const attrChunk = tagMatch[1] || '';
  const attrs = Object.create(null);
  const attrRe = /([A-Za-z_][A-Za-z0-9_:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = attrRe.exec(attrChunk)) !== null) {
    const key = m[1].toLowerCase();
    const rawVal = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : '');
    attrs[key] = cleanField(decodeXmlEntities(rawVal), 160);
  }

  const uidDigits = String(attrs.uid || '').replace(/\D/g, '');
  const idLast4 = uidDigits.length >= 4 ? uidDigits.slice(-4) : uidDigits;
  const fullName = cleanField(attrs.name || '', 80);

  const house = attrs.house || '';
  const street = attrs.street || '';
  const lm = attrs.lm || '';
  const loc = attrs.loc || '';
  const co = attrs.co || '';

  let addressLine1 = [house, street].filter(Boolean).join(', ');
  let addressLine2 = [lm, loc].filter(Boolean).join(', ');

  if (!addressLine1 && addressLine2) {
    addressLine1 = co ? [co, addressLine2].join(', ') : addressLine2;
    addressLine2 = '';
  } else if (!addressLine1 && co) {
    addressLine1 = co;
  }

  const city = cleanField(attrs.vtc || attrs.dist || attrs.subdist || attrs.po || '', 80);
  const state = normalizeIndianStateName(attrs.state || '');
  const pcMatch = /\b([1-9]\d{5})\b/.exec(attrs.pc || '');
  const postalCode = pcMatch ? pcMatch[1] : cleanField(attrs.pc || '', 16);

  const result = createEmptyExtracted({
    idType: 'aadhaar',
    idLast4,
    fullName,
    addressLine1,
    addressLine2,
    city,
    state,
    postalCode,
    countryCode: 'IN',
    countryName: 'India',
    confidence: 0
  });

  if (result.parsedFieldsCount <= 1 && !idLast4 && !fullName) {
    return null;
  }

  result.confidence = result.addressLine1 && result.postalCode ? 0.98 : 0.9;
  return result;
}

function detectIdTypeFromText(text) {
  const upper = text.toUpperCase();
  if (/\b(AADHAAR|AADHAR|UIDAI|UNIQUE\s+IDENTIFICATION|MERA\s+AADHAAR)\b/.test(upper)) {
    return 'aadhaar';
  }
  if (/\bPASSPORT\b/.test(upper) || /\bP<[A-Z]{3}/.test(upper)) {
    return 'passport';
  }
  if (/\b(DRIVING\s+LICEN[CS]E|DRIVER'?S?\s+LICEN[CS]E|MOTOR\s+DRIVING|TRANSPORT\s+AUTHORITY)\b/.test(upper)) {
    return 'driving_license';
  }
  if (/\b(ELECTION\s+COMMISSION|ELECTOR'?S?\s+PHOTO|VOTER\s+ID|EPIC\s*NO)\b/.test(upper)) {
    return 'voter_id';
  }
  if (/\b(NATIONAL\s+ID(?:ENTITY)?|EMIRATES\s+ID|FEDERAL\s+AUTHORITY\s+FOR\s+IDENTITY|CNIC|NADRA|IQAMA|RESIDENT\s+IDENTITY|IDENTITY\s+CARD|MYKAD|NRIC)\b/.test(upper)) {
    return 'national_id';
  }
  if (/\bGOVERNMENT\s+OF\s+INDIA\b/.test(upper) && /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/.test(upper)) {
    return 'aadhaar';
  }
  return 'other_gov_id';
}

function extractIdLast4FromText(text) {
  // 1. UAE Emirates ID (784-YYYY-NNNNNNN-C)
  let m = /\b784[\s-]?\d{4}[\s-]?\d{7}[\s-]?\d\b/.exec(text);
  if (m) return sanitizeIdLast4(m[0]);

  // 2. Pakistan CNIC (NNNNN-NNNNNNN-N)
  m = /\b\d{5}[\s-]\d{7}[\s-]\d\b/.exec(text);
  if (m) return sanitizeIdLast4(m[0]);

  // 3. 12-digit Aadhaar (prefer spaced/hyphenated 4-4-4 first, avoid 16-digit VID)
  const withoutVid = text.replace(/\b\d{4}[\s-]\d{4}[\s-]\d{4}[\s-]\d{4}\b/g, ' ');
  m = /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/.exec(withoutVid);
  if (m) return sanitizeIdLast4(m[0]);

  // 4. Labelled ID / Passport / DL / Licence / Voter / Iqama number
  m = /\b(?:Passport|DL|Licen[cs]e|EPIC|Voter\s*ID|Identity|ID|Iqama|Card|Document)\s*(?:No\.?|Number|#)?\s*[:#-]\s*([A-Z0-9][A-Z0-9\-\/\s]{3,24})/i.exec(text);
  if (m) {
    const token = m[1].trim().split(/[\n,;]/)[0].trim();
    const last4 = sanitizeIdLast4(token);
    if (last4.length >= 4) return last4;
  }

  // 5. Indian DL pattern: AA00 20180012345
  m = /\b[A-Z]{2}\d{2}[\s-]?(?:19|20)\d{2}\d{6,8}\b/.exec(text);
  if (m) return sanitizeIdLast4(m[0]);

  // 6. Indian Voter EPIC: 3 uppercase letters + 7 digits
  m = /\b[A-Z]{3}\d{7}\b/.exec(text);
  if (m) return sanitizeIdLast4(m[0]);

  // 7. Indian Passport: 1 uppercase letter + 7 digits
  m = /\b[A-Z]\d{7}\b/.exec(text);
  if (m) return sanitizeIdLast4(m[0]);

  // 8. Unspaced 12-digit Aadhaar
  m = /\b\d{12}\b/.exec(withoutVid);
  if (m) return sanitizeIdLast4(m[0]);

  // 9. Saudi Iqama 10 digits starting with 1 or 2
  if (/\b(SAUDI|IQAMA|KSA|RESIDENT\s+IDENTITY)\b/i.test(text)) {
    m = /\b[12]\d{9}\b/.exec(text);
    if (m) return sanitizeIdLast4(m[0]);
  }

  return '';
}

function isLikelyHeaderOrNoiseLine(line) {
  const s = line.trim();
  if (!s || s.length < 2) return true;
  if (/^\d[\d\s\-\/:.]+$/.test(s)) return true;
  if (/^(government|govt|unique\s+identification|uidai|aadhaar|aadhar|passport|republic\s+of|driving\s+licen|driver'?s?\s+licen|election\s+commission|elector|national\s+id|identity\s+card|islamic\s+republic|united\s+arab|kingdom\s+of|income\s+tax|address|permanent\s+address|current\s+address|present\s+address|residential\s+address|dob|date\s+of\s+birth|yob|year\s+of\s+birth|male|female|gender|sex|vid|help@|www\.|http|issue|valid|expir|signature|mera\s+aadhaar)/i.test(s)) {
    return true;
  }
  return false;
}

function extractFullNameFromText(lines) {
  // 1. Explicit Name label
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = /^(?:Full\s+Name|Holder'?s?\s+Name|Name|Given\s+Name)\s*[:#-]\s*(.+)$/i.exec(line);
    if (m) {
      const candidate = cleanField(m[1].replace(/\b(?:S\/O|D\/O|W\/O|C\/O|DOB|Gender|Male|Female)\b.*$/i, ''), 80);
      if (candidate.length >= 2 && /[A-Za-z]/.test(candidate) && !/\d{4}/.test(candidate)) {
        return candidate;
      }
    }
  }

  // 2. Aadhaar-style header: line right after Government of India or before DOB / YOB / Male / Female
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(?:DOB|Date\s+of\s+Birth|YOB|Year\s+of\s+Birth)\b/i.test(line) && i > 0) {
      const prev = cleanField(lines[i - 1], 80);
      if (!isLikelyHeaderOrNoiseLine(prev) && /^[A-Za-z][A-Za-z.\s'-]{1,78}$/.test(prev)) {
        return prev;
      }
    }
    if (/government\s+of\s+india/i.test(line) && i + 1 < lines.length) {
      const next = cleanField(lines[i + 1], 80);
      if (!isLikelyHeaderOrNoiseLine(next) && /^[A-Za-z][A-Za-z.\s'-]{1,78}$/.test(next)) {
        return next;
      }
    }
  }

  return '';
}

function detectCountryStatePostal(rawText, maskedText) {
  const upper = maskedText.toUpperCase();
  let countryCode = '';
  let countryName = '';
  let state = '';
  let postalCode = '';
  let cityHint = '';

  const hasPakistanCue = /\b(PAKISTAN|CNIC|NADRA|ISLAMIC\s+REPUBLIC\s+OF\s+PAKISTAN)\b/.test(upper) ||
    /\b\d{5}[\s-]\d{7}[\s-]\d\b/.test(rawText);
  const hasUaeCue = /\b(UNITED\s+ARAB\s+EMIRATES|U\.?A\.?E\.?|EMIRATES\s+ID)\b/.test(upper) ||
    /\b784[\s-]?\d{4}[\s-]?\d{7}[\s-]?\d\b/.test(rawText);
  const hasSaudiCue = /\b(SAUDI\s+ARABIA|KINGDOM\s+OF\s+SAUDI|KSA|IQAMA|MUQEEM)\b/.test(upper);
  const hasIndiaCue = /\b(INDIA|AADHAAR|AADHAR|UIDAI|ELECTION\s+COMMISSION|BHARAT)\b/.test(upper) ||
    /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/.test(rawText);
  const hasAustraliaCue = /\bAUSTRALIA\b/.test(upper);
  const hasUkCue = /\b(UNITED\s+KINGDOM|GREAT\s+BRITAIN|ENGLAND|SCOTLAND|WALES|DVLA)\b/.test(upper);
  const hasCanadaCue = /\bCANADA\b/.test(upper);
  const hasUsCue = /\b(UNITED\s+STATES|U\.?S\.?A\.?)\b/.test(upper);

  // 1. UK Postcode (distinctive alphanumeric format)
  const ukPcMatch = /\b([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})\b/i.exec(maskedText);
  if (ukPcMatch && (hasUkCue || !hasIndiaCue)) {
    const rawUk = ukPcMatch[1].toUpperCase().replace(/\s+/g, '');
    // Avoid false match on Indian DL/EPIC/Passport tokens (already masked)
    if (rawUk.length >= 5 && rawUk.length <= 7 && !/^[A-Z]{3}\d{4}/.test(rawUk)) {
      postalCode = rawUk.slice(0, -3) + ' ' + rawUk.slice(-3);
      countryCode = 'GB';
      countryName = 'United Kingdom';
    }
  }

  // 2. Canadian Postal Code (A1A 1A1)
  if (!countryCode) {
    const caPcMatch = /\b([ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z])[\s-]?(\d[ABCEGHJ-NPRSTV-Z]\d)\b/i.exec(maskedText);
    if (caPcMatch) {
      postalCode = (caPcMatch[1] + ' ' + caPcMatch[2]).toUpperCase();
      countryCode = 'CA';
      countryName = 'Canada';
      const provCodeMatch = /\b(ON|QC|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b(?=[\s,]+[ABCEGHJ-NPRSTVXY]\d)/i.exec(maskedText);
      if (provCodeMatch) {
        state = provCodeMatch[1].toUpperCase();
      } else {
        for (const [pName, pCode] of Object.entries(CA_PROVINCE_NAMES)) {
          if (new RegExp('\\b' + escapeRegExp(pName) + '\\b', 'i').test(maskedText)) {
            state = pCode;
            break;
          }
        }
      }
    }
  }

  // 3. Pakistan
  if (!countryCode && hasPakistanCue) {
    countryCode = 'PK';
    countryName = 'Pakistan';
    for (let i = 0; i < PK_PROVINCES.length; i++) {
      const p = PK_PROVINCES[i];
      for (let j = 0; j < p.aliases.length; j++) {
        if (new RegExp('\\b' + escapeRegExp(p.aliases[j]) + '\\b', 'i').test(maskedText)) {
          state = p.name;
          break;
        }
      }
      if (state) break;
    }
    for (const c of PK_CITIES) {
      if (new RegExp('\\b' + escapeRegExp(c) + '\\b', 'i').test(maskedText)) {
        cityHint = c.charAt(0).toUpperCase() + c.slice(1);
        break;
      }
    }
    const pkPin = /\b(\d{5})\b/.exec(maskedText);
    if (pkPin) postalCode = pkPin[1];
  }

  // 4. UAE
  if (!countryCode && hasUaeCue) {
    countryCode = 'AE';
    countryName = 'United Arab Emirates';
    for (let i = 0; i < UAE_EMIRATES.length; i++) {
      if (new RegExp('\\b' + escapeRegExp(UAE_EMIRATES[i]) + '\\b', 'i').test(maskedText)) {
        state = UAE_EMIRATES[i];
        cityHint = UAE_EMIRATES[i];
        break;
      }
    }
    const poBox = /\bP\.?\s*O\.?\s*Box\s*[:#-]?\s*(\d{3,8})\b/i.exec(maskedText);
    if (poBox) postalCode = poBox[1];
  }

  // 5. Saudi Arabia
  if (!countryCode && hasSaudiCue) {
    countryCode = 'SA';
    countryName = 'Saudi Arabia';
    for (let i = 0; i < SA_CITIES.length; i++) {
      if (new RegExp('\\b' + escapeRegExp(SA_CITIES[i]) + '\\b', 'i').test(maskedText)) {
        cityHint = SA_CITIES[i];
        state = SA_CITIES[i];
        break;
      }
    }
    const saPin = /\b(\d{5}(?:-\d{4})?)\b/.exec(maskedText);
    if (saPin) postalCode = saPin[1];
  }

  // 6. Australia (state code + 4-digit postcode, or full AU state name)
  if (!countryCode) {
    const auCodePin = /\b(NSW|VIC|QLD|WA|SA|TAS|ACT|NT)[\s,]+(\d{4})\b/.exec(maskedText);
    if (auCodePin) {
      countryCode = 'AU';
      countryName = 'Australia';
      state = auCodePin[1].toUpperCase();
      postalCode = auCodePin[2];
    } else if (hasAustraliaCue) {
      countryCode = 'AU';
      countryName = 'Australia';
      for (const [sName, sCode] of Object.entries(AU_STATE_NAMES)) {
        if (new RegExp('\\b' + escapeRegExp(sName) + '\\b', 'i').test(maskedText)) {
          state = sCode;
          break;
        }
      }
      const auPin = /\b(\d{4})\b/.exec(maskedText);
      if (auPin) postalCode = auPin[1];
    }
  }

  // 7. India (28 states + 8 UTs and/or 6-digit PIN)
  if (!countryCode) {
    let matchedInState = '';
    for (let i = 0; i < INDIAN_STATES_AND_UTS.length; i++) {
      const entry = INDIAN_STATES_AND_UTS[i];
      for (let j = 0; j < entry.aliases.length; j++) {
        const alias = entry.aliases[j];
        // Avoid matching "Punjab" as India if Pakistan cues were present (already handled above)
        if (new RegExp('\\b' + escapeRegExp(alias) + '\\b', 'i').test(maskedText)) {
          matchedInState = entry.name;
          break;
        }
      }
      if (matchedInState) break;
    }

    const labelledPin = /\bPIN(?:\s*Code)?\s*[:#-]?\s*([1-9]\d{5})\b/i.exec(maskedText);
    const barePin = /\b([1-9]\d{5})\b/.exec(maskedText);
    const matchedPin = labelledPin ? labelledPin[1] : (barePin ? barePin[1] : '');

    let matchedInCity = '';
    if (!matchedInState) {
      for (const [cName, sName] of Object.entries(INDIAN_CITY_TO_STATE)) {
        if (new RegExp('\\b' + escapeRegExp(cName) + '\\b', 'i').test(maskedText)) {
          matchedInCity = cName.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          matchedInState = sName;
          break;
        }
      }
    }

    if (matchedInState || (matchedPin && (hasIndiaCue || !hasUsCue))) {
      countryCode = 'IN';
      countryName = 'India';
      state = matchedInState;
      postalCode = matchedPin;
      if (matchedInCity) cityHint = matchedInCity;
    }
  }

  // 8. United States (2-letter state + 5-digit ZIP, or full state name + US cue)
  if (!countryCode) {
    const usCodeZip = /\b([A-Z]{2})[\s,]+(\d{5}(?:-\d{4})?)\b/.exec(maskedText);
    if (usCodeZip && US_STATE_CODES.has(usCodeZip[1])) {
      countryCode = 'US';
      countryName = 'United States';
      state = usCodeZip[1];
      postalCode = usCodeZip[2];
    } else if (hasUsCue) {
      countryCode = 'US';
      countryName = 'United States';
      for (const [sName, sCode] of Object.entries(US_STATE_NAMES)) {
        if (new RegExp('\\b' + escapeRegExp(sName) + '\\b', 'i').test(maskedText)) {
          state = sCode;
          break;
        }
      }
      const zip = /\b(\d{5}(?:-\d{4})?)\b/.exec(maskedText);
      if (zip) postalCode = zip[1];
    }
  }

  // 9. Canada fallback without postal code
  if (!countryCode && hasCanadaCue) {
    countryCode = 'CA';
    countryName = 'Canada';
    for (const [pName, pCode] of Object.entries(CA_PROVINCE_NAMES)) {
      if (new RegExp('\\b' + escapeRegExp(pName) + '\\b', 'i').test(maskedText)) {
        state = pCode;
        break;
      }
    }
  }

  // 10. UK fallback without postcode
  if (!countryCode && hasUkCue) {
    countryCode = 'GB';
    countryName = 'United Kingdom';
  }

  // 11. Check AU state names even without "AUSTRALIA" keyword if still unmatched
  if (!countryCode) {
    for (const [sName, sCode] of Object.entries(AU_STATE_NAMES)) {
      if (new RegExp('\\b' + escapeRegExp(sName) + '\\b', 'i').test(maskedText)) {
        countryCode = 'AU';
        countryName = 'Australia';
        state = sCode;
        const auPin = /\b(\d{4})\b/.exec(maskedText);
        if (auPin) postalCode = auPin[1];
        break;
      }
    }
  }

  // 12. Check CA province names even without "CANADA" keyword
  if (!countryCode) {
    for (const [pName, pCode] of Object.entries(CA_PROVINCE_NAMES)) {
      if (new RegExp('\\b' + escapeRegExp(pName) + '\\b', 'i').test(maskedText)) {
        countryCode = 'CA';
        countryName = 'Canada';
        state = pCode;
        break;
      }
    }
  }

  // 13. Check US state names even without "USA" keyword
  if (!countryCode) {
    for (const [sName, sCode] of Object.entries(US_STATE_NAMES)) {
      if (new RegExp('\\b' + escapeRegExp(sName) + '\\b', 'i').test(maskedText)) {
        countryCode = 'US';
        countryName = 'United States';
        state = sCode;
        const zip = /\b(\d{5}(?:-\d{4})?)\b/.exec(maskedText);
        if (zip) postalCode = zip[1];
        break;
      }
    }
  }

  return { countryCode, countryName, state, postalCode, cityHint };
}

function extractAddressBlockLines(lines, fullName) {
  const stopRe = /^(?:VID\b|HELP@|WWW\.|HTTP|1947\b|DOB\b|Date\s+of\s+Birth|Download\s+Date|Issue\s+Date|Valid\s+Till|Expiry|Signature|P<[A-Z]{3}|Mobile\b|Phone\b|Gender\b|Male\b|Female\b)/i;

  // Strategy 1: Explicit Address: label
  for (let i = 0; i < lines.length; i++) {
    const m = /^(?:Permanent\s+|Residential\s+|Present\s+|Current\s+)?Address\s*[:#-]\s*(.*)$/i.exec(lines[i]);
    if (m) {
      const collected = [];
      if (m[1] && m[1].trim()) collected.push(m[1].trim());
      for (let j = i + 1; j < lines.length && collected.length < 6; j++) {
        const nextLine = lines[j].trim();
        if (!nextLine || stopRe.test(nextLine)) break;
        if (/^(?:Name|Passport|DL|Licen[cs]e|Identity|ID|Card|Document|Iqama|EPIC)(?:\s*(?:No\.?|Number|#))?\s*[:#-]/i.test(nextLine)) break;
        collected.push(nextLine);
      }
      if (collected.length) return collected;
    }
  }

  // Strategy 2: Relation prefix line (S/O, D/O, W/O, C/O)
  for (let i = 0; i < lines.length; i++) {
    if (/^(?:S\/O|D\/O|W\/O|C\/O)\b/i.test(lines[i])) {
      const collected = [lines[i].trim()];
      for (let j = i + 1; j < lines.length && collected.length < 6; j++) {
        const nextLine = lines[j].trim();
        if (!nextLine || stopRe.test(nextLine)) break;
        collected.push(nextLine);
      }
      return collected;
    }
  }

  // Strategy 3: Fallback non-header lines (common on AU/US/UK/CA licences without "Address:" label)
  const lowerName = (fullName || '').toLowerCase();
  const fallback = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || stopRe.test(line)) continue;
    if (isLikelyHeaderOrNoiseLine(line)) continue;
    if (/^(?:Full\s+Name|Holder'?s?\s+Name|Name|Given\s+Name|Passport|DL|Licen[cs]e|Identity|ID|Card|Document|Iqama|EPIC)(?:\s*(?:No\.?|Number|#))?\s*[:#-]/i.test(line)) {
      continue;
    }
    if (lowerName && line.toLowerCase() === lowerName) continue;
    // Skip state-only header lines like "NEW SOUTH WALES AUSTRALIA" or "MAHARASHTRA STATE MOTOR DRIVING LICENCE"
    if (/^(?:NEW\s+SOUTH\s+WALES|VICTORIA|QUEENSLAND|WESTERN\s+AUSTRALIA|SOUTH\s+AUSTRALIA|ONTARIO|CALIFORNIA|TEXAS|NEW\s+YORK|FLORIDA)\b/i.test(line) &&
      /(?:AUSTRALIA|LICEN[CS]E|STATE|DRIVER|DRIVING|IDENTIFICATION)/i.test(line)) {
      continue;
    }
    fallback.push(line);
  }
  return fallback.slice(0, 6);
}

function stripLocationTailFromToken(token, geo) {
  let s = String(token || '');
  if (!s) return '';

  // Remove PIN/ZIP/postcode labels & values
  s = s.replace(/\bPIN(?:\s*Code)?\s*[:#-]?\s*/gi, ' ');
  if (geo.postalCode) {
    const compactPc = geo.postalCode.replace(/\s+/g, '\\s*');
    s = s.replace(new RegExp('\\b' + compactPc + '\\b', 'gi'), ' ');
  }
  if (geo.countryName) {
    s = s.replace(new RegExp('\\b' + escapeRegExp(geo.countryName) + '\\b', 'gi'), ' ');
  }
  if (geo.countryCode === 'AE') {
    s = s.replace(/\bU\.?A\.?E\.?\b/gi, ' ');
  } else if (geo.countryCode === 'US') {
    s = s.replace(/\bU\.?S\.?A\.?\b/gi, ' ');
  } else if (geo.countryCode === 'GB') {
    s = s.replace(/\bU\.?K\.?\b/gi, ' ');
  }

  if (geo.state) {
    // Only strip state token if it is not also the city (e.g. Dubai, Riyadh, Delhi handled carefully)
    const stateIsSameAsCity = geo.cityHint && geo.cityHint.toLowerCase() === geo.state.toLowerCase();
    if (!stateIsSameAsCity) {
      s = s.replace(new RegExp('\\b' + escapeRegExp(geo.state) + '\\b', 'gi'), ' ');
    }
  }

  return cleanField(s, 160);
}

export function parseAddressFromRawText(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return createEmptyExtracted();
  }

  const normalizedText = rawText
    .replace(/\r\n?/g, '\n')
    .replace(/\u2014/g, '-')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ');

  const idType = detectIdTypeFromText(normalizedText);
  const idLast4 = extractIdLast4FromText(normalizedText);

  const rawLines = normalizedText
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const fullName = extractFullNameFromText(rawLines);
  const maskedText = stripSensitiveIdNumbers(normalizedText);
  const geo = detectCountryStatePostal(normalizedText, maskedText);

  const addrLines = extractAddressBlockLines(rawLines, fullName)
    .map((l) => stripSensitiveIdNumbers(l))
    .filter(Boolean);

  // Explicit Dist / City / VTC inside address block
  let city = '';
  const distMatch = /\b(?:VTC|City|Dist(?:rict)?)\s*[:#-]\s*([A-Za-z][A-Za-z\s.-]{1,40})/i.exec(addrLines.join(', '));
  if (distMatch) {
    city = cleanField(distMatch[1].split(',')[0], 80);
  }

  // Split address lines into ordered tokens
  const rawTokens = [];
  for (let i = 0; i < addrLines.length; i++) {
    const parts = addrLines[i].split(',');
    for (let j = 0; j < parts.length; j++) {
      const cleaned = stripLocationTailFromToken(parts[j], geo);
      if (cleaned) rawTokens.push(cleaned);
    }
  }

  // Deduplicate consecutive identical tokens and drop pure state/country residuals
  const tokens = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const t = rawTokens[i];
    if (!t) continue;
    if (geo.state && t.toLowerCase() === geo.state.toLowerCase() && (!geo.cityHint || geo.cityHint.toLowerCase() !== t.toLowerCase())) {
      continue;
    }
    if (geo.countryName && t.toLowerCase() === geo.countryName.toLowerCase()) continue;
    if (tokens.length && tokens[tokens.length - 1].toLowerCase() === t.toLowerCase()) continue;
    tokens.push(t);
  }

  // Extract city from the end of tokens if not already set
  if (!city && tokens.length > 0) {
    if (geo.cityHint) {
      const hintIdx = tokens.findIndex((t) => t.toLowerCase() === geo.cityHint.toLowerCase());
      if (hintIdx >= 0) {
        city = tokens[hintIdx];
        tokens.splice(hintIdx, 1);
      } else {
        city = geo.cityHint;
        // Also strip trailing city name if embedded at the end of last token (e.g. "Parramatta")
        if (tokens.length > 1 && tokens[tokens.length - 1].toLowerCase().includes(geo.cityHint.toLowerCase())) {
          tokens.pop();
        }
      }
    } else if (tokens.length >= 2) {
      const last = tokens[tokens.length - 1];
      if (/^[A-Za-z][A-Za-z\s.'-]{1,48}$/.test(last) && !/^(?:S\/O|D\/O|W\/O|C\/O|Flat|House|Plot|Apt|Suite|Road|Street|St|Ave|Lane)\b/i.test(last)) {
        city = tokens.pop();
      }
    }
  } else if (city && tokens.length > 0) {
    const idx = tokens.findIndex((t) => t.toLowerCase() === city.toLowerCase());
    if (idx >= 0) tokens.splice(idx, 1);
  }

  // Handle single-line "City STATE ZIP" leftovers already stripped of STATE+ZIP
  // e.g. ["25 George Street", "Parramatta"] -> city="Parramatta", tokens=["25 George Street"]
  // (already handled by `tokens.length >= 2` above!).

  let addressLine1 = '';
  let addressLine2 = '';

  if (tokens.length === 1) {
    addressLine1 = tokens[0];
  } else if (tokens.length === 2) {
    if (/^(?:S\/O|D\/O|W\/O|C\/O)\b/i.test(tokens[0])) {
      addressLine1 = tokens[0] + ', ' + tokens[1];
    } else {
      addressLine1 = tokens[0];
      addressLine2 = tokens[1];
    }
  } else if (tokens.length >= 3) {
    const leadCount = (/^(?:S\/O|D\/O|W\/O|C\/O)\b/i.test(tokens[0]) || tokens[0].length <= 14) ? 2 : 1;
    addressLine1 = tokens.slice(0, leadCount).join(', ');
    addressLine2 = tokens.slice(leadCount).join(', ');
  }

  const result = createEmptyExtracted({
    idType,
    idLast4,
    fullName,
    addressLine1,
    addressLine2,
    city,
    state: geo.state,
    postalCode: geo.postalCode,
    countryCode: geo.countryCode,
    countryName: geo.countryName,
    confidence: 0
  });

  // Compute deterministic confidence based on structured fields found
  let conf = 0;
  if (result.addressLine1) conf += 0.25;
  if (result.city) conf += 0.15;
  if (result.state) conf += 0.15;
  if (result.postalCode) conf += 0.2;
  if (result.countryCode) conf += 0.1;
  if (result.fullName) conf += 0.05;
  if (result.idLast4) conf += 0.05;
  result.confidence = Math.round(Math.min(0.95, conf) * 100) / 100;

  return result;
}

export function mergeExtractedGovId(primary, secondary) {
  const a = primary && typeof primary === 'object' ? primary : {};
  const b = secondary && typeof secondary === 'object' ? secondary : {};

  const primaryType = normalizeGovIdType(a.idType);
  const secondaryType = normalizeGovIdType(b.idType);
  const idType = primaryType !== 'other_gov_id' ? primaryType : secondaryType;

  const merged = createEmptyExtracted({
    idType,
    idLast4: sanitizeIdLast4(a.idLast4) || sanitizeIdLast4(b.idLast4),
    fullName: cleanField(a.fullName, 80) || cleanField(b.fullName, 80),
    addressLine1: cleanField(a.addressLine1, 160) || cleanField(b.addressLine1, 160),
    addressLine2: cleanField(a.addressLine2, 160) || cleanField(b.addressLine2, 160),
    city: cleanField(a.city, 80) || cleanField(b.city, 80),
    state: cleanField(a.state, 80) || cleanField(b.state, 80),
    postalCode: cleanField(a.postalCode, 16) || cleanField(b.postalCode, 16),
    countryCode: (a.countryCode || '').trim() || (b.countryCode || '').trim(),
    countryName: cleanField(a.countryName, 80) || cleanField(b.countryName, 80),
    confidence: Math.max(Number(a.confidence) || 0, Number(b.confidence) || 0)
  });

  if (a.isGovId === false || b.isGovId === false) {
    merged.isGovId = false;
  } else if (a.isGovId === true || b.isGovId === true) {
    merged.isGovId = true;
  }

  if (a.isClear === false || b.isClear === false) {
    merged.isClear = false;
    merged.clarityIssue = cleanField(a.clarityIssue || b.clarityIssue || '', 200);
  } else if (a.isClear === true || b.isClear === true) {
    merged.isClear = true;
    merged.clarityIssue = '';
  }

  return merged;
}

function extractJsonObjectFromModelOutput(rawOutput) {
  if (!rawOutput) return null;
  if (typeof rawOutput === 'object' && !Array.isArray(rawOutput)) {
    if (typeof rawOutput.response === 'string') {
      return extractJsonObjectFromModelOutput(rawOutput.response);
    }
    if (rawOutput.response && typeof rawOutput.response === 'object') {
      return rawOutput.response;
    }
    if (Array.isArray(rawOutput.choices) && rawOutput.choices[0] && rawOutput.choices[0].message) {
      return extractJsonObjectFromModelOutput(rawOutput.choices[0].message.content);
    }
    if ('isGovId' in rawOutput || 'idType' in rawOutput || 'addressLine1' in rawOutput) {
      return rawOutput;
    }
    return null;
  }

  if (typeof rawOutput !== 'string') return null;
  let text = rawOutput.trim();
  // Strip markdown code fences if present
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(text.slice(start, end + 1));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const WORKERS_AI_VISION_PROMPT = [
  'Inspect this image carefully and return STRICT JSON ONLY with no markdown fences and no extra text.',
  'Determine if this is a real official Government-issued photo ID or address document (Aadhaar, Passport, Driving License, Voter ID, National ID, Emirates ID, CNIC, Iqama, etc.) and whether the text is clear and legible.',
  'PRIVACY RULE: For idLast4, output ONLY the last 4 digits or characters of the ID number. NEVER output any full ID number in any field.',
  'Required JSON schema:',
  '{',
  '  "isGovId": true,',
  '  "isClear": true,',
  '  "clarityIssue": "",',
  '  "idType": "aadhaar|passport|driving_license|voter_id|national_id|other_gov_id",',
  '  "idLast4": "",',
  '  "fullName": "",',
  '  "addressLine1": "",',
  '  "addressLine2": "",',
  '  "city": "",',
  '  "state": "",',
  '  "postalCode": "",',
  '  "countryCode": "2-letter ISO code or empty",',
  '  "countryName": "",',
  '  "rawAddressText": ""',
  '}'
].join('\n');

export async function extractGovIdWithWorkersAI(env, imageBytes, mimeType) {
  if (!env || !env.AI || typeof env.AI.run !== 'function') {
    return null;
  }
  if (!imageBytes || !imageBytes.byteLength) {
    return null;
  }

  const model = '@cf/meta/llama-3.2-11b-vision-instruct';
  const imageArray = Array.from(imageBytes);
  let rawRes = null;

  try {
    rawRes = await env.AI.run(model, {
      messages: [
        {
          role: 'user',
          content: WORKERS_AI_VISION_PROMPT
        }
      ],
      image: imageArray,
      max_tokens: 450
    });
  } catch {
    try {
      rawRes = await env.AI.run(model, {
        image: imageArray,
        prompt: WORKERS_AI_VISION_PROMPT,
        max_tokens: 450
      });
    } catch {
      return null;
    }
  }

  let parsed = extractJsonObjectFromModelOutput(rawRes);
  if (!parsed) {
    // Fallback attempt using prompt format if messages format returned non-JSON prose
    try {
      const retryRes = await env.AI.run(model, {
        image: imageArray,
        prompt: WORKERS_AI_VISION_PROMPT,
        max_tokens: 450
      });
      parsed = extractJsonObjectFromModelOutput(retryRes);
    } catch {
      // Ignore retry error
    }
  }
  if (!parsed) return null;

  const isGovId = parsed.isGovId !== false;
  const isClear = parsed.isClear !== false;
  const clarityIssue = cleanField(parsed.clarityIssue || '', 200);

  const rawAddressText = typeof parsed.rawAddressText === 'string' ? parsed.rawAddressText : '';
  const combinedHint = [
    rawAddressText,
    parsed.addressLine1,
    parsed.addressLine2,
    parsed.city,
    parsed.state,
    parsed.postalCode,
    parsed.countryName
  ].filter(Boolean).join(', ');

  const backfill = combinedHint ? parseAddressFromRawText(combinedHint) : createEmptyExtracted();

  const direct = createEmptyExtracted({
    idType: parsed.idType,
    idLast4: sanitizeIdLast4(parsed.idLast4),
    fullName: parsed.fullName,
    addressLine1: parsed.addressLine1,
    addressLine2: parsed.addressLine2,
    city: parsed.city,
    state: parsed.state,
    postalCode: parsed.postalCode,
    countryCode: parsed.countryCode,
    countryName: parsed.countryName,
    confidence: 0.88
  });

  const merged = mergeExtractedGovId(direct, backfill);
  merged.isGovId = isGovId;
  merged.isClear = isClear;
  merged.clarityIssue = clarityIssue;
  merged.mimeType = mimeType || 'image/jpeg';
  merged.confidence = merged.parsedFieldsCount > 0 ? 0.9 : 0.7;

  return merged;
}
