// api/fx.js — Live AUD <-> INR exchange rate via open GitHub CDN + fallbacks
// Zero API keys required. Vercel serverless compatible & mounted by server.js.

let fxCache = {
  data: null,
  expiresAt: 0,
};

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const FALLBACK_RATE = 55.5;

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'LandedPWA/1.0 (+https://github.com/SR7337/landed)',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${url}`);
  }
  return response.json();
}

async function fetchLiveAudInr() {
  const providers = [
    {
      name: 'fawazahmed0/exchange-api (jsDelivr CDN)',
      url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/aud.json',
      parse: (json) => {
        const rate = Number(json?.aud?.inr);
        if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid rate');
        return { audToInr: rate, updatedAt: json.date || new Date().toISOString().slice(0, 10) };
      },
    },
    {
      name: 'fawazahmed0/exchange-api (Cloudflare Mirror)',
      url: 'https://latest.currency-api.pages.dev/v1/currencies/aud.json',
      parse: (json) => {
        const rate = Number(json?.aud?.inr);
        if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid rate');
        return { audToInr: rate, updatedAt: json.date || new Date().toISOString().slice(0, 10) };
      },
    },
    {
      name: 'Frankfurter (ECB)',
      url: 'https://api.frankfurter.dev/v1/latest?base=AUD&symbols=INR',
      parse: (json) => {
        const rate = Number(json?.rates?.INR);
        if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid rate');
        return { audToInr: rate, updatedAt: json.date || new Date().toISOString().slice(0, 10) };
      },
    },
    {
      name: 'ExchangeRate-API (open.er-api.com)',
      url: 'https://open.er-api.com/v6/latest/AUD',
      parse: (json) => {
        const rate = Number(json?.rates?.INR);
        if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid rate');
        return {
          audToInr: rate,
          updatedAt: json.time_last_update_utc || new Date().toISOString().slice(0, 10),
        };
      },
    },
  ];

  const errors = [];
  for (const provider of providers) {
    try {
      const json = await fetchJsonWithTimeout(provider.url, 5500);
      const parsed = provider.parse(json);
      return {
        ok: true,
        audToInr: Number(parsed.audToInr.toFixed(4)),
        inrToAud: Number((1 / parsed.audToInr).toFixed(6)),
        source: provider.name,
        updatedAt: parsed.updatedAt,
        fetchedAt: new Date().toISOString(),
        fallback: false,
      };
    } catch (err) {
      errors.push(`${provider.name}: ${err.message}`);
    }
  }

  return {
    ok: true,
    audToInr: FALLBACK_RATE,
    inrToAud: Number((1 / FALLBACK_RATE).toFixed(6)),
    source: 'Offline reference rate',
    updatedAt: new Date().toISOString().slice(0, 10),
    fetchedAt: new Date().toISOString(),
    fallback: true,
    errors,
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const forceRefresh = req.query?.refresh === '1' || req.query?.refresh === 'true';

  if (!forceRefresh && fxCache.data && Date.now() < fxCache.expiresAt) {
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({ ...fxCache.data, cached: true });
  }

  const result = await fetchLiveAudInr();
  if (!result.fallback) {
    fxCache = {
      data: result,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };
  }

  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  return res.status(200).json({ ...result, cached: false });
}
