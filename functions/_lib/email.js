// Shared Resend email delivery helper for Al-Ehsan Cloudflare Pages Functions.
// Pure ESM with zero external dependencies.

import { isValidEmail, sanitizeText } from './http.js';

const DEFAULT_FROM = 'Al-Ehsan Official <noreply@al-ehsan.org>';
const EMAIL_FETCH_TIMEOUT_MS = 5000;

function getFetchSignal(ms = EMAIL_FETCH_TIMEOUT_MS) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(ms);
  }
  return undefined;
}

export function maskEmail(email) {
  const s = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const at = s.indexOf('@');
  if (at <= 0) return '***';
  const local = s.slice(0, at);
  const domain = s.slice(at + 1);
  if (local.length <= 2) {
    return local[0] + '***@' + domain;
  }
  return local[0] + '***' + local[local.length - 1] + '@' + domain;
}

export async function sendEmail(env, opts = {}) {
  const apiKey = env && typeof env.RESEND_API_KEY === 'string' ? env.RESEND_API_KEY.trim() : '';
  if (!apiKey) {
    return { ok: false, error: 'email_not_configured' };
  }

  const rawTo = Array.isArray(opts.to) ? opts.to : (opts.to ? [opts.to] : []);
  const recipients = [];
  for (let i = 0; i < rawTo.length; i++) {
    const addr = typeof rawTo[i] === 'string' ? rawTo[i].trim().toLowerCase() : '';
    if (addr && isValidEmail(addr) && !recipients.includes(addr)) {
      recipients.push(addr);
    }
  }
  if (!recipients.length) {
    return { ok: false, error: 'invalid_recipient' };
  }

  const subject = sanitizeText(opts.subject || '', 240);
  if (!subject) {
    return { ok: false, error: 'invalid_subject' };
  }

  const html = typeof opts.html === 'string' ? opts.html : '';
  const text = typeof opts.text === 'string' ? opts.text : '';
  if (!html && !text) {
    return { ok: false, error: 'empty_body' };
  }

  const from = (typeof opts.from === 'string' && opts.from.trim())
    ? opts.from.trim()
    : ((env && typeof env.RESEND_FROM === 'string' && env.RESEND_FROM.trim()) || DEFAULT_FROM);

  const payload = {
    from,
    to: recipients,
    subject
  };
  if (html) payload.html = html;
  if (text) payload.text = text;

  try {
    const fetchOpts = {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    };
    const signal = getFetchSignal(EMAIL_FETCH_TIMEOUT_MS);
    if (signal) fetchOpts.signal = signal;

    const res = await fetch('https://api.resend.com/emails', fetchOpts);
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (!res.ok) {
      return {
        ok: false,
        error: 'email_send_failed',
        status: res.status
      };
    }

    return {
      ok: true,
      id: data && typeof data.id === 'string' ? data.id : ''
    };
  } catch {
    return { ok: false, error: 'email_send_failed' };
  }
}
