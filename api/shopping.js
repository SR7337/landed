// api/shopping.js — Engine 3: Google Shopping API via Serper.dev or SerpApi
// Runs 3 parallel queries: AU (gl=au), India (gl=in), and Cross-border Global (AliExpress/Temu/eBay gl=au).

const MAJOR_STORES = [
  'jb hi-fi', 'jbhifi', 'officeworks', 'chemist warehouse', 'the iconic', 'myer',
  'harvey norman', 'the good guys', 'bunnings', 'kmart', 'big w', 'target', 'david jones',
  'apple', 'samsung', 'sony', 'dyson', 'sephora', 'mecca', 'priceline', 'coles', 'woolworths',
  'flipkart', 'croma', 'reliance digital', 'nykaa', 'tata 1mg', '1mg', 'myntra', 'ajio',
  'lenskart', 'blinkit', 'tata cliq', 'vijay sales', 'jiomart', 'bigbasket', 'decathlon',
  'nike', 'adidas', 'uniqlo', 'zara', 'h&m', 'bata', 'shoppers stop', 'lifestyle',
  'apollo pharmacy', 'pharmeasy', 'netmeds', 'purplle', 'tira',
];

const GLOBAL_STORES = [
  'aliexpress', 'temu', 'ebay', 'iherb', 'shein', 'banggood', 'dhgate', 'amazon.com',
  'amazon us', 'ubuy', 'desertcart', 'wish', 'stockx', 'farfetch', 'asos', 'strawberrynet',
];

function classifyTier(storeName = '', defaultRegion = 'au') {
  const lower = String(storeName).toLowerCase();
  if (lower.includes('amazon')) {
    if (lower.includes('amazon.com') && !lower.includes('.com.au') && !lower.includes('.in') && defaultRegion === 'global') {
      return 'global';
    }
    return 'amazon';
  }
  if (GLOBAL_STORES.some((g) => lower.includes(g))) {
    return 'global';
  }
  if (MAJOR_STORES.some((m) => lower.includes(m))) {
    return 'major';
  }
  return defaultRegion === 'global' ? 'global' : 'local';
}

function parseShoppingPrice(rawPrice, expectedRegion) {
  if (rawPrice == null) return { price: null, currency: expectedRegion === 'in' ? 'INR' : 'AUD' };
  const str = String(rawPrice).trim();
  let currency = expectedRegion === 'in' ? 'INR' : 'AUD';
  if (/₹|rs\.?|inr/i.test(str)) currency = 'INR';
  else if (/a\$|au\$|aud/i.test(str)) currency = 'AUD';
  else if (/us\$|usd/i.test(str)) currency = 'USD';

  const match = str.match(/(\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/);
  if (!match) return { price: null, currency };
  const num = Number.parseFloat(match[1].replace(/,/g, ''));
  return {
    price: Number.isFinite(num) && num > 0 ? num : null,
    currency,
  };
}

async function querySerper(q, gl, apiKey) {
  const resp = await fetch('https://google.serper.dev/shopping', {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ q, gl, hl: 'en', num: 10 }),
    signal: AbortSignal.timeout(10000),
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data?.message || `Serper returned HTTP ${resp.status}`);
  }
  return (data.shopping || []).map((item) => ({
    title: item.title || '',
    store: item.source || 'Merchant',
    rawPrice: item.price,
    url: item.link || '',
    delivery: item.delivery || '',
    rating: item.rating || null,
  }));
}

async function querySerpApi(q, gl, apiKey) {
  const params = new URLSearchParams({
    engine: 'google_shopping',
    q,
    gl,
    hl: 'en',
    num: '10',
    api_key: apiKey,
  });
  const resp = await fetch(`https://serpapi.com/search.json?${params.toString()}`, {
    signal: AbortSignal.timeout(12000),
  });
  const data = await resp.json();
  if (!resp.ok || data?.error) {
    throw new Error(data?.error || `SerpApi returned HTTP ${resp.status}`);
  }
  return (data.shopping_results || []).map((item) => ({
    title: item.title || '',
    store: item.source || 'Merchant',
    rawPrice: item.extracted_price ?? item.price,
    url: item.link || item.product_link || '',
    delivery: item.delivery || '',
    rating: item.rating || null,
  }));
}

function normalizeQuotes(items, region, audToInr) {
  const quotes = [];
  const seen = new Set();

  for (const item of items) {
    const parsed = parseShoppingPrice(item.rawPrice, region);
    if (!parsed.price) continue;

    let price = parsed.price;
    let currency = parsed.currency;
    // Convert USD to AUD (~1.54) if global returned USD
    if (currency === 'USD') {
      price = Number((price * 1.54).toFixed(2));
      currency = 'AUD';
    }
    // Keep AU and Global in AUD, India in INR
    if (region === 'in' && currency === 'AUD') {
      price = Math.round(price * audToInr);
      currency = 'INR';
    } else if (region !== 'in' && currency === 'INR') {
      price = Number((price / audToInr).toFixed(2));
      currency = 'AUD';
    }

    const tier = classifyTier(item.store, region);
    // For global bucket, prioritize actual global/cross-border marketplaces
    if (region === 'global' && tier !== 'global' && !/aliexpress|temu|ebay|iherb|amazon/i.test(item.store)) {
      continue;
    }

    const dedupeKey = `${region}:${item.store.toLowerCase()}:${Math.round(price)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    quotes.push({
      store: item.store,
      region,
      tier,
      price,
      currency,
      note: item.delivery || (item.title ? item.title.slice(0, 56) : 'Google Shopping'),
      url: item.url || '',
      source: 'shopping',
    });
  }

  return quotes.slice(0, 6);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const {
    query = '',
    provider = 'serper',
    apiKey: clientKey = '',
    audToInr = 55.5,
    test = false,
  } = req.body || {};

  const selectedProvider = provider === 'serpapi' ? 'serpapi' : 'serper';
  const apiKey = String(
    clientKey || (selectedProvider === 'serpapi' ? process.env.SERPAPI_KEY : process.env.SERPER_API_KEY) || ''
  ).trim();

  if (!apiKey) {
    return res.status(400).json({
      ok: false,
      error: `Missing ${selectedProvider === 'serpapi' ? 'SerpApi' : 'Serper.dev'} API key.`,
    });
  }

  const runQuery = selectedProvider === 'serpapi' ? querySerpApi : querySerper;

  if (test) {
    try {
      const sample = await runQuery('Sony WH-1000XM5', 'au', apiKey);
      return res.status(200).json({
        ok: true,
        provider: selectedProvider,
        message: `Connected (${sample.length} AU listings returned)`,
      });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  }

  const cleanQuery = String(query).trim();
  if (!cleanQuery) {
    return res.status(400).json({ ok: false, error: 'Query is required.' });
  }

  const [auRes, inRes, globalRes] = await Promise.allSettled([
    runQuery(cleanQuery, 'au', apiKey),
    runQuery(cleanQuery, 'in', apiKey),
    runQuery(`${cleanQuery} AliExpress OR Temu OR eBay`, 'au', apiKey),
  ]);

  const errors = [];
  const auQuotes = auRes.status === 'fulfilled' ? normalizeQuotes(auRes.value, 'au', audToInr) : (errors.push(`AU: ${auRes.reason?.message}`), []);
  const inQuotes = inRes.status === 'fulfilled' ? normalizeQuotes(inRes.value, 'in', audToInr) : (errors.push(`IN: ${inRes.reason?.message}`), []);
  const globalQuotes = globalRes.status === 'fulfilled' ? normalizeQuotes(globalRes.value, 'global', audToInr) : (errors.push(`Global: ${globalRes.reason?.message}`), []);

  const quotes = [...auQuotes, ...inQuotes, ...globalQuotes];
  if (quotes.length === 0 && errors.length > 0) {
    return res.status(502).json({ ok: false, error: errors.join('; ') });
  }

  return res.status(200).json({
    ok: true,
    provider: selectedProvider,
    quotes,
    counts: { au: auQuotes.length, in: inQuotes.length, global: globalQuotes.length },
    errors,
  });
}
