// public/js/engines.js — All 3 Comparison Engines with Static CORS Fallbacks
// Engine 1: Free Built-in & Open GitHub APIs (FX CDN, URL Extractor + Microlink, Benchmarks)
// Engine 2: Gemini 2.5 Flash + Live Google Search Grounding (optional free key)
// Engine 3: Google Shopping via Serper.dev or SerpApi (optional free key)

import {
  BENCHMARKS,
  CATEGORY_DEFAULTS,
  detectCategory,
  findBenchmark,
} from './data.js?v=3';

export function isUrlInput(input = '') {
  const trimmed = String(input).trim();
  return /^https?:\/\/[^\s]+/i.test(trimmed);
}

export function extractFirstUrl(text = '') {
  const match = String(text).match(/https?:\/\/[^\s"'<>]+/i);
  return match ? match[0] : '';
}

// =========================================================================
// ENGINE 1A: LIVE AUD <-> INR FX RATE (Server -> Direct CORS CDN Fallbacks)
// =========================================================================
export async function fetchLiveFx(forceRefresh = false) {
  // 1. Try local / Vercel serverless function first
  try {
    const resp = await fetch(`/api/fx${forceRefresh ? '?refresh=1' : ''}`, {
      signal: AbortSignal.timeout(5500),
    });
    if (resp.ok) {
      const json = await resp.json();
      if (json?.ok && Number(json.audToInr) > 0) {
        return json;
      }
    }
  } catch {
    // Fall through to static CORS endpoints
  }

  // 2. Direct browser CORS fallbacks (works even on static hosting!)
  const directProviders = [
    {
      name: 'fawazahmed0/exchange-api (CDN)',
      url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/aud.json',
      parse: (j) => ({ rate: Number(j?.aud?.inr), date: j?.date }),
    },
    {
      name: 'Frankfurter (ECB)',
      url: 'https://api.frankfurter.dev/v1/latest?base=AUD&symbols=INR',
      parse: (j) => ({ rate: Number(j?.rates?.INR), date: j?.date }),
    },
    {
      name: 'ExchangeRate-API (open.er-api.com)',
      url: 'https://open.er-api.com/v6/latest/AUD',
      parse: (j) => ({ rate: Number(j?.rates?.INR), date: j?.time_last_update_utc }),
    },
  ];

  for (const p of directProviders) {
    try {
      const resp = await fetch(p.url, { signal: AbortSignal.timeout(5500) });
      if (!resp.ok) continue;
      const json = await resp.json();
      const { rate, date } = p.parse(json);
      if (Number.isFinite(rate) && rate > 0) {
        return {
          ok: true,
          audToInr: Number(rate.toFixed(4)),
          inrToAud: Number((1 / rate).toFixed(6)),
          source: p.name,
          updatedAt: date || new Date().toISOString().slice(0, 10),
          fetchedAt: new Date().toISOString(),
          fallback: false,
        };
      }
    } catch {
      // Try next provider
    }
  }

  return {
    ok: true,
    audToInr: 55.5,
    inrToAud: Number((1 / 55.5).toFixed(6)),
    source: 'Offline reference rate',
    updatedAt: new Date().toISOString().slice(0, 10),
    fetchedAt: new Date().toISOString(),
    fallback: true,
  };
}

// =========================================================================
// ENGINE 1B: URL EXTRACTOR (Server /api/extract -> Static Microlink + Slug)
// =========================================================================
function clientDetectStore(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\.|^m\./i, '').toLowerCase();
    const map = [
      [/amazon\.com\.au$/, 'Amazon AU', 'au', 'amazon', 'AUD'],
      [/amazon\.in$/, 'Amazon India', 'in', 'amazon', 'INR'],
      [/flipkart\.com$/, 'Flipkart', 'in', 'major', 'INR'],
      [/jbhifi\.com\.au$/, 'JB Hi-Fi', 'au', 'major', 'AUD'],
      [/chemistwarehouse\.com\.au$/, 'Chemist Warehouse', 'au', 'major', 'AUD'],
      [/officeworks\.com\.au$/, 'Officeworks', 'au', 'major', 'AUD'],
      [/theiconic\.com\.au$/, 'The Iconic', 'au', 'major', 'AUD'],
      [/myer\.com\.au$/, 'Myer', 'au', 'major', 'AUD'],
      [/nykaa\.com$/, 'Nykaa', 'in', 'major', 'INR'],
      [/myntra\.com$/, 'Myntra', 'in', 'major', 'INR'],
      [/ajio\.com$/, 'Ajio', 'in', 'major', 'INR'],
      [/croma\.com$/, 'Croma', 'in', 'major', 'INR'],
      [/reliancedigital\.in$/, 'Reliance Digital', 'in', 'major', 'INR'],
      [/1mg\.com$/, 'Tata 1mg', 'in', 'major', 'INR'],
      [/lenskart\.com$/, 'Lenskart', 'in', 'major', 'INR'],
      [/aliexpress\./, 'AliExpress', 'global', 'global', 'AUD'],
      [/temu\.com$/, 'Temu', 'global', 'global', 'AUD'],
      [/ebay\.com\.au$/, 'eBay AU', 'global', 'global', 'AUD'],
      [/iherb\.com$/, 'iHerb', 'global', 'global', 'AUD'],
    ];
    for (const [re, name, region, tier, currency] of map) {
      if (re.test(host)) return { storeName: name, region, tier, currency };
    }
    if (host.endsWith('.au')) return { storeName: host.split('.')[0], region: 'au', tier: 'local', currency: 'AUD' };
    if (host.endsWith('.in')) return { storeName: host.split('.')[0], region: 'in', tier: 'local', currency: 'INR' };
    return { storeName: host.split('.')[0], region: 'global', tier: 'global', currency: 'AUD' };
  } catch {
    return { storeName: 'Store', region: 'global', tier: 'global', currency: 'AUD' };
  }
}

function clientSlugFallback(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const ignored = new Set(['dp', 'gp', 'product', 'products', 'p', 'item', 'items', 'buy', 'shop', 'au', 'in', 's']);
    let best = '';
    for (const seg of u.pathname.split('/').filter(Boolean)) {
      const dec = decodeURIComponent(seg).replace(/\.html?$/i, '');
      if (ignored.has(dec.toLowerCase()) || /^\d+$/.test(dec)) continue;
      if (/^[a-z0-9]{8,12}$/i.test(dec) && !dec.includes('-')) continue;
      const cleaned = dec.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (cleaned.length > best.length) best = cleaned;
    }
    return best || u.searchParams.get('k') || u.searchParams.get('q') || u.hostname;
  } catch {
    return rawUrl;
  }
}

export async function extractProductFromUrl(url) {
  // 1. Try server endpoint first
  try {
    const resp = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(9000),
    });
    if (resp.ok) {
      const json = await resp.json();
      if (json?.ok) return json;
    }
  } catch {
    // Fall through to static Microlink + URL slug fallback
  }

  const store = clientDetectStore(url);
  let title = '';
  let price = null;
  let method = 'slug-fallback';

  try {
    const mlResp = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}&meta=true`, {
      signal: AbortSignal.timeout(6000),
    });
    if (mlResp.ok) {
      const ml = await mlResp.json();
      if (ml?.status === 'success' && ml?.data?.title) {
        title = ml.data.title
          .replace(/\s*[:|-]\s*(Amazon|Flipkart|JB Hi-Fi|Nykaa|Myntra|AliExpress).*$/i, '')
          .trim();
        method = 'microlink-cors';
      }
    }
  } catch {
    // Use slug fallback
  }

  const slug = clientSlugFallback(url);
  const finalTitle = title || slug;
  return {
    ok: true,
    url,
    title: finalTitle,
    cleanQuery: finalTitle.split(/\s+/).slice(0, 9).join(' '),
    price,
    currency: store.currency,
    storeName: store.storeName,
    region: store.region,
    tier: store.tier,
    method,
    warnings: price ? [] : ['Extracted product name from link — enter or verify the live price below.'],
  };
}

// =========================================================================
// ENGINE 1C: BUILT-IN BENCHMARK & REFERENCE ENGINE (Always On)
// =========================================================================
export function runBuiltinEngine(query, selectedCategory, audToInr, extracted = null) {
  const cleanQuery = String(query || '').trim();
  const matched = findBenchmark(cleanQuery);
  const category = matched ? matched.category : detectCategory(cleanQuery, selectedCategory);
  const catDefaults = CATEGORY_DEFAULTS[category] || CATEGORY_DEFAULTS.electronics;

  let auAud = null;
  let inInr = null;
  let globalAud = null;
  let isService = false;
  let quotes = [];
  let travelChecks = {
    warranty: catDefaults.warranty,
    compatibility: catDefaults.compatibility,
    customs: catDefaults.customs,
    authenticity: catDefaults.authenticity,
  };
  let isEstimate = true;
  let matchedName = cleanQuery;

  if (matched) {
    matchedName = matched.name;
    auAud = matched.auAud;
    inInr = matched.inInr;
    globalAud = matched.globalAud;
    isService = Boolean(matched.isService);
    travelChecks = { ...matched.travelChecks };
    quotes = matched.quotes.map((q, idx) => ({
      id: `bench-${matched.id}-${idx}`,
      ...q,
      source: 'benchmark',
      isEstimate: true,
    }));
  } else {
    isService = category === 'services';
  }

  // Merge extracted link price if present
  if (extracted?.price && Number(extracted.price) > 0) {
    let price = Number(extracted.price);
    let currency = extracted.currency || (extracted.region === 'in' ? 'INR' : 'AUD');
    if (currency === 'USD') {
      price = Number((price * 1.54).toFixed(2));
      currency = 'AUD';
    }
    if (extracted.region === 'au') {
      auAud = currency === 'INR' ? Number((price / audToInr).toFixed(2)) : price;
    } else if (extracted.region === 'in') {
      inInr = currency === 'AUD' ? Math.round(price * audToInr) : Math.round(price);
    } else {
      globalAud = currency === 'INR' ? Number((price / audToInr).toFixed(2)) : price;
    }

    quotes.unshift({
      id: `link-${Date.now()}`,
      store: extracted.storeName || 'Pasted Link',
      region: extracted.region || 'au',
      tier: extracted.tier || 'major',
      price: extracted.region === 'in' ? Math.round(price) : Number(price.toFixed(2)),
      currency: extracted.region === 'in' ? 'INR' : 'AUD',
      note: 'Extracted from pasted link',
      url: extracted.url,
      source: 'link',
      isEstimate: false,
    });
    isEstimate = !matched;
  }

  return {
    engine: 'builtin',
    ok: true,
    matchedBenchmark: Boolean(matched),
    normalizedName: matchedName,
    category,
    isService,
    prices: { auAud, inInr, globalAud },
    quotes,
    travelChecks,
    isEstimate,
  };
}

// =========================================================================
// ENGINE 2: GEMINI 2.5 FLASH + GOOGLE SEARCH GROUNDING (Optional Free Key)
// =========================================================================
function extractJsonBlock(text = '') {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text.trim();
  const s = candidate.indexOf('{');
  const e = candidate.lastIndexOf('}');
  if (s === -1 || e === -1 || e <= s) return null;
  try {
    return JSON.parse(candidate.slice(s, e + 1));
  } catch {
    return null;
  }
}

export async function runGeminiEngine({ query, category, audToInr, apiKey, test = false, extractedContext = null }) {
  if (!apiKey) return { ok: false, skipped: true, error: 'No Gemini API key configured' };

  // 1. Try server /api/gemini first
  try {
    const resp = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, category, audToInr, apiKey, test, extractedContext }),
      signal: AbortSignal.timeout(26000),
    });
    if (resp.status !== 404 && resp.status !== 405) {
      const json = await resp.json();
      return json;
    }
  } catch (err) {
    // Only fall back to direct CORS if server route isn't reachable
    if (err.name === 'TimeoutError') {
      return { ok: false, error: 'Gemini search timed out.' };
    }
  }

  // 2. Direct browser CORS fallback to Gemini REST API
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  if (test) {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Reply OK' }] }],
          generationConfig: { maxOutputTokens: 8, temperature: 0 },
        }),
        signal: AbortSignal.timeout(10000),
      });
      const json = await resp.json();
      if (!resp.ok) return { ok: false, error: json?.error?.message || `HTTP ${resp.status}` };
      return { ok: true, model: 'gemini-2.5-flash', message: 'Connected (direct browser mode)' };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  const prompt = `Search live prices for "${query}" across Australia (AUD), India (INR, incl. Amazon IN, Flipkart, major chains, local shops), and AliExpress/Global shipped to Australia (AUD). Live FX: 1 AUD = ${Number(audToInr).toFixed(2)} INR. Return ONLY JSON in \`\`\`json ... \`\`\` with keys: normalizedName, detectedCategory (electronics|clothing|skincare|services), isService, summary, prices { auAud, inInr, globalAud }, quotes [{ store, region (au|in|global), tier (amazon|major|local|global), price, currency (AUD|INR), note, url (direct https:// product/store URL where price matches) }], travelChecks { warranty, compatibility, customs, authenticity }.`;

  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
      }),
      signal: AbortSignal.timeout(25000),
    });
    const data = await resp.json();
    if (!resp.ok) return { ok: false, error: data?.error?.message || `HTTP ${resp.status}` };
    const candidate = data?.candidates?.[0];
    const text = (candidate?.content?.parts || []).map((p) => p.text || '').join('\n');
    const parsed = extractJsonBlock(text);
    const sources = (candidate?.groundingMetadata?.groundingChunks || [])
      .filter((c) => c?.web?.uri)
      .map((c) => ({ title: c.web.title || c.web.uri, url: c.web.uri }))
      .slice(0, 8);
    if (!parsed) return { ok: false, error: 'Could not parse structured Gemini response.', sources };
    if (Array.isArray(parsed.quotes) && sources.length > 0) {
      parsed.quotes = parsed.quotes.map((q) => {
        if (q.url && /^https?:\/\//i.test(String(q.url))) return q;
        const tokens = String(q.store || '')
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, ' ')
          .split(/\s+/)
          .filter((t) => t.length >= 3 && !['the', 'india', 'australia', 'store', 'official', 'local', 'shop'].includes(t));
        const matched = sources.find((s) => {
          const hay = `${s.title} ${s.url}`.toLowerCase();
          return tokens.some((t) => hay.includes(t));
        });
        return matched ? { ...q, url: matched.url } : q;
      });
    }
    return { ok: true, model: 'gemini-2.5-flash', data: parsed, sources };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// =========================================================================
// ENGINE 3: GOOGLE SHOPPING API (Serper.dev or SerpApi — Optional Free Key)
// =========================================================================
export async function runShoppingEngine({ query, provider = 'serper', apiKey, audToInr, test = false }) {
  const cleanKey = String(apiKey || '').trim().replace(/^["']|["']$/g, '');
  if (!cleanKey) return { ok: false, skipped: true, error: 'Please paste your API key first.' };

  let backendUnreachable = false;

  try {
    const resp = await fetch('/api/shopping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, provider, apiKey: cleanKey, audToInr, test }),
      signal: AbortSignal.timeout(22000),
    });

    if (resp.status === 404 || resp.status === 405) {
      backendUnreachable = true;
    } else {
      const text = await resp.text();
      try {
        return JSON.parse(text);
      } catch {
        return {
          ok: false,
          error: `Server returned HTTP ${resp.status} (${text.slice(0, 120) || 'non-JSON response'})`,
        };
      }
    }
  } catch (err) {
    if (err.name === 'TimeoutError') {
      return { ok: false, error: 'Google Shopping request timed out. Please try again.' };
    }
    backendUnreachable = true;
  }

  if (!backendUnreachable) {
    return { ok: false, error: 'Unexpected error calling /api/shopping.' };
  }

  // Direct CORS fallback for Serper.dev when hosted without a backend
  if (provider === 'serper') {
    try {
      const fetchSerper = async (q, gl) => {
        const r = await fetch('https://google.serper.dev/shopping', {
          method: 'POST',
          headers: { 'X-API-KEY': cleanKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ q, gl, hl: 'en', num: 8 }),
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j?.message || `HTTP ${r.status}`);
        return j.shopping || [];
      };
      if (test) {
        const sample = await fetchSerper('Sony WH-1000XM5', 'au');
        return { ok: true, provider: 'serper', message: `Connected to Serper.dev (${sample.length} AU results)` };
      }
      const [au, ind, glb] = await Promise.allSettled([
        fetchSerper(query, 'au'),
        fetchSerper(query, 'in'),
        fetchSerper(`${query} AliExpress OR Temu OR eBay`, 'au'),
      ]);
      const toQuotes = (items, region) =>
        (items || [])
          .map((it, idx) => {
            const m = String(it.price || '').match(/(\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/);
            if (!m) return null;
            const num = Number.parseFloat(m[1].replace(/,/g, ''));
            if (!Number.isFinite(num) || num <= 0) return null;
            const lower = String(it.source || '').toLowerCase();
            const tier = lower.includes('amazon')
              ? 'amazon'
              : /(aliexpress|temu|ebay|iherb)/.test(lower)
                ? 'global'
                : /(jb hi-fi|officeworks|chemist|iconic|myer|flipkart|croma|reliance|nykaa|1mg|myntra|ajio|lenskart)/.test(lower)
                  ? 'major'
                  : region === 'global'
                    ? 'global'
                    : 'local';
            return {
              id: `shop-${region}-${idx}-${Date.now()}`,
              store: it.source || 'Merchant',
              region,
              tier,
              price: num,
              currency: region === 'in' ? 'INR' : 'AUD',
              note: it.delivery || 'Google Shopping',
              url: it.link || '',
              source: 'shopping',
            };
          })
          .filter(Boolean)
          .slice(0, 5);
      const quotes = [
        ...(au.status === 'fulfilled' ? toQuotes(au.value, 'au') : []),
        ...(ind.status === 'fulfilled' ? toQuotes(ind.value, 'in') : []),
        ...(glb.status === 'fulfilled' ? toQuotes(glb.value, 'global') : []),
      ];
      return { ok: true, provider: 'serper', quotes };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  return {
    ok: false,
    error: 'SerpApi requires the Node/Vercel backend (/api/shopping) due to browser CORS.',
  };
}

// Re-export BENCHMARKS for convenience
export { BENCHMARKS };
