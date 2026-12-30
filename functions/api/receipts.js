function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-RG-Admin-Key'
    }
  });
}

function summarizeReceipts(receipts) {
  const byCategory = {
    sadaqa: {},
    ahdiya: {},
    atiya: {},
    zakaat: {},
    khankah: {},
    madrasa: {}
  };
  const totalsByCurrency = {};

  for (let i = 0; i < receipts.length; i++) {
    const r = receipts[i];
    if (!r || typeof r !== 'object') continue;
    const cur = r.currency || 'INR';
    const amt = Number(r.amount) || 0;
    totalsByCurrency[cur] = Math.round(((totalsByCurrency[cur] || 0) + amt) * 100) / 100;

    const fb = r.fundBreakdown && Object.keys(r.fundBreakdown).length
      ? r.fundBreakdown
      : { [r.fundCategory || 'sadaqa']: amt };

    const entries = Object.entries(fb);
    for (let j = 0; j < entries.length; j++) {
      const cat = entries[j][0];
      const val = Number(entries[j][1]) || 0;
      if (!byCategory[cat]) byCategory[cat] = {};
      byCategory[cat][cur] = Math.round(((byCategory[cat][cur] || 0) + val) * 100) / 100;
    }
  }

  return {
    count: receipts.length,
    totalsByCurrency,
    byCategory
  };
}

export async function onRequestOptions() {
  return jsonResponse({ ok: true }, 200);
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = (url.searchParams.get('id') || '').trim();
  const email = (url.searchParams.get('email') || '').trim().toLowerCase();
  const mode = (url.searchParams.get('mode') || '').trim().toLowerCase();
  const kv = context.env && context.env.AE_KV;

  if (!kv) {
    return jsonResponse({
      ok: true,
      storage: 'client_local',
      receipts: [],
      summary: summarizeReceipts([])
    }, 200);
  }

  try {
    if (id) {
      const one = await kv.get('rcpt:' + id, 'json');
      if (!one) {
        return jsonResponse({ ok: false, error: 'receipt_not_found' }, 404);
      }
      return jsonResponse({
        ok: true,
        storage: 'kv',
        receipt: one,
        receipts: [one]
      }, 200);
    }

    if (email) {
      const emIds = await kv.get('rcpt:email:' + email, 'json');
      const ids = Array.isArray(emIds) ? emIds.slice(0, 100) : [];
      const rows = (await Promise.all(ids.map((rid) => kv.get('rcpt:' + rid, 'json').catch(() => null))))
        .filter(Boolean);
      return jsonResponse({
        ok: true,
        storage: 'kv',
        receipts: rows,
        summary: summarizeReceipts(rows)
      }, 200);
    }

    if (mode === 'ledger') {
      const requiredKey = context.env && context.env.RG_ADMIN_KEY;
      if (requiredKey) {
        const providedKey = context.request.headers.get('X-RG-Admin-Key') || '';
        if (providedKey !== requiredKey) {
          return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
        }
      }
      const ledgerIds = await kv.get('rcpt:ledger', 'json');
      const ids = Array.isArray(ledgerIds) ? ledgerIds.slice(0, 200) : [];
      const rows = (await Promise.all(ids.map((rid) => kv.get('rcpt:' + rid, 'json').catch(() => null))))
        .filter(Boolean);
      return jsonResponse({
        ok: true,
        storage: 'kv',
        receipts: rows,
        summary: summarizeReceipts(rows)
      }, 200);
    }

    return jsonResponse({
      ok: true,
      storage: 'kv',
      receipts: [],
      summary: summarizeReceipts([])
    }, 200);
  } catch (_) {
    return jsonResponse({ ok: false, error: 'storage_error' }, 500);
  }
}
