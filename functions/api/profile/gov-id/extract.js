import {
  getCorsHeaders,
  isDisallowedOrigin,
  jsonResponse,
  readJsonBody,
  verifyCsrf
} from '../../../_lib/http.js';
import { getDb, getOnboardingPolicy, normalizeGender, requireAuth } from '../../../_lib/auth.js';
import {
  createEmptyExtracted,
  extractGovIdWithWorkersAI,
  mergeExtractedGovId,
  parseAadhaarQrXml,
  parseAddressFromRawText,
  signGovIdExtractionToken,
  validateAndDecodeIdImage,
  validateClarityMetrics
} from '../../../_lib/gov_id_parser.js';

const ALLOW_METHODS = 'POST, OPTIONS';
const MAX_JSON_BYTES = 1350 * 1024;

function formatPublicExtracted(ext, isGovId, isClear) {
  const safe = createEmptyExtracted(ext || {});
  return {
    isGovId: isGovId !== false,
    isClear: isClear !== false,
    idType: safe.idType,
    idLast4: safe.idLast4,
    fullName: safe.fullName,
    addressLine1: safe.addressLine1,
    addressLine2: safe.addressLine2,
    city: safe.city,
    state: safe.state,
    postalCode: safe.postalCode,
    countryCode: safe.countryCode,
    countryName: safe.countryName,
    parsedFieldsCount: safe.parsedFieldsCount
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

export async function onRequestPost(context) {
  const req = context.request;
  const env = context.env;
  const cors = getCorsHeaders(req, env, ALLOW_METHODS);

  if (isDisallowedOrigin(req, env)) {
    return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, req, env);
  }

  const auth = await requireAuth(req, env);
  if (!auth.ok) return auth.response;

  const csrf = verifyCsrf(req, env);
  if (!csrf.ok) {
    return jsonResponse({ ok: false, error: csrf.error || 'csrf_invalid' }, csrf.status || 403, req, env, cors);
  }

  if (normalizeGender(auth.user && auth.user.gender) === 'female') {
    return jsonResponse(
      {
        ok: false,
        error: 'not_required_for_female_saalik',
        message: 'Government ID verification is not required for Female Saalik accounts.'
      },
      403,
      req,
      env,
      cors
    );
  }

  const db = getDb(env);
  const policy = await getOnboardingPolicy(db);
  if (!policy.requireGovId) {
    return jsonResponse(
      {
        ok: false,
        error: 'gov_id_disabled',
        message: 'Government ID verification is currently disabled by the administrator.'
      },
      403,
      req,
      env,
      cors
    );
  }

  const parsed = await readJsonBody(req, MAX_JSON_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, req, env, cors);
  }
  const body = parsed.data;

  const imageDataUrl = typeof body.imageDataUrl === 'string'
    ? body.imageDataUrl
    : (typeof body.dataUrl === 'string' ? body.dataUrl : '');
  const frontImg = await validateAndDecodeIdImage(imageDataUrl);
  if (!frontImg.ok) {
    return jsonResponse({ ok: false, error: frontImg.error, message: frontImg.message }, frontImg.status, req, env, cors);
  }

  let backImg = null;
  if (typeof body.backImageDataUrl === 'string' && body.backImageDataUrl.trim()) {
    const backRes = await validateAndDecodeIdImage(body.backImageDataUrl);
    if (!backRes.ok) {
      return jsonResponse({ ok: false, error: backRes.error, message: 'Back side: ' + backRes.message }, backRes.status, req, env, cors);
    }
    backImg = backRes;
  }

  const clarity = validateClarityMetrics(body.clarityMetrics, { width: frontImg.width, height: frontImg.height });
  if (!clarity.ok) {
    return jsonResponse({ ok: false, error: clarity.error, message: clarity.message }, clarity.status, req, env, cors);
  }

  if (backImg && body.backClarityMetrics && typeof body.backClarityMetrics === 'object') {
    const backClarity = validateClarityMetrics(body.backClarityMetrics, { width: backImg.width, height: backImg.height });
    if (!backClarity.ok) {
      return jsonResponse(
        { ok: false, error: backClarity.error, message: 'Back side: ' + backClarity.message },
        backClarity.status,
        req,
        env,
        cors
      );
    }
  }

  let method = 'clarity_only';
  let extracted = createEmptyExtracted();
  let aiVerified = false;

  // Always run server-side Workers AI Vision verification when env.AI is bound
  // (never allow unsigned client qrPayload or ocrText to skip document/clarity verification)
  if (env && env.AI && typeof env.AI.run === 'function') {
    if (backImg) {
      const [backAi, frontAi] = await Promise.all([
        extractGovIdWithWorkersAI(env, backImg.bytes, backImg.mimeType),
        extractGovIdWithWorkersAI(env, frontImg.bytes, frontImg.mimeType)
      ]);

      const frontNotId = frontAi && frontAi.isGovId === false;
      const backNotId = backAi && backAi.isGovId === false;
      if (frontNotId && (!backAi || backNotId)) {
        return jsonResponse(
          { ok: false, error: 'not_a_government_id', message: 'Image does not appear to be a valid Government ID.' },
          400,
          req,
          env,
          cors
        );
      }
      if ((frontAi && frontAi.isClear === false) || (backAi && backAi.isClear === false)) {
        const issue = (frontAi && frontAi.clarityIssue) || (backAi && backAi.clarityIssue) ||
          'Government ID image is not clear enough to read. Please recapture.';
        return jsonResponse(
          { ok: false, error: 'gov_id_not_clear', message: issue },
          400,
          req,
          env,
          cors
        );
      }

      if (backAi || frontAi) {
        aiVerified = true;
        method = 'workers_ai';
        const addressFirst = mergeExtractedGovId(backAi, frontAi);
        const identityFirst = mergeExtractedGovId(frontAi, backAi);
        extracted = createEmptyExtracted({
          ...addressFirst,
          idType: identityFirst.idType !== 'other_gov_id' ? identityFirst.idType : addressFirst.idType,
          idLast4: identityFirst.idLast4 || addressFirst.idLast4,
          fullName: identityFirst.fullName || addressFirst.fullName
        });
      }
    } else {
      const frontAi = await extractGovIdWithWorkersAI(env, frontImg.bytes, frontImg.mimeType);
      if (frontAi) {
        if (frontAi.isGovId === false) {
          return jsonResponse(
            { ok: false, error: 'not_a_government_id', message: 'Image does not appear to be a valid Government ID.' },
            400,
            req,
            env,
            cors
          );
        }
        if (frontAi.isClear === false) {
          return jsonResponse(
            {
              ok: false,
              error: 'gov_id_not_clear',
              message: frontAi.clarityIssue || 'Government ID image is not clear enough to read. Please recapture.'
            },
            400,
            req,
            env,
            cors
          );
        }
        aiVerified = true;
        method = 'workers_ai';
        extracted = frontAi;
      }
    }
  }

  // Merge unsigned Aadhaar QR XML as unverified client-assisted hint (never skips AI above)
  const qrPayload = typeof body.qrPayload === 'string' ? body.qrPayload.trim() : '';
  const qrParsed = qrPayload ? parseAadhaarQrXml(qrPayload) : null;
  if (qrParsed) {
    extracted = aiVerified ? mergeExtractedGovId(extracted, qrParsed) : mergeExtractedGovId(qrParsed, extracted);
    if (!aiVerified) method = 'qr_unverified';
  }

  // Merge deterministic OCR parser if ocrText is provided
  const ocrText = typeof body.ocrText === 'string' ? body.ocrText.trim() : '';
  if (ocrText) {
    const ocrParsed = parseAddressFromRawText(ocrText);
    if (ocrParsed && ocrParsed.parsedFieldsCount > 0) {
      extracted = mergeExtractedGovId(extracted, ocrParsed);
      if (method === 'clarity_only') {
        method = 'ocr_parser';
      }
    }
  }

  const extractionToken = await signGovIdExtractionToken(env, {
    userId: auth.user.id,
    frontSha256: frontImg.sha256,
    backSha256: backImg ? backImg.sha256 : '',
    aiVerified
  });

  return jsonResponse(
    {
      ok: true,
      method,
      serverAiVerified: aiVerified,
      qrSignatureVerified: false,
      clarityScore: clarity.clarityScore,
      extractionToken: extractionToken || undefined,
      extracted: formatPublicExtracted(extracted, true, true)
    },
    200,
    req,
    env,
    cors
  );
}
