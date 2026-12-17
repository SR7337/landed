// api/extract.js — Store URL parser using JSON-LD, OpenGraph/meta tags, Microlink fallback, and URL slug extraction
// Zero API keys required.

const KNOWN_STORES = [
  { match: /amazon\.com\.au$/i, name: 'Amazon AU', region: 'au', tier: 'amazon', currency: 'AUD' },
  { match: /amazon\.in$/i, name: 'Amazon India', region: 'in', tier: 'amazon', currency: 'INR' },
  { match: /amazon\.com$/i, name: 'Amazon US', region: 'global', tier: 'global', currency: 'USD' },
  { match: /amzn\.(asia|to|in)$/i, name: 'Amazon', region: 'in', tier: 'amazon', currency: 'INR' },
  { match: /flipkart\.com$/i, name: 'Flipkart', region: 'in', tier: 'major', currency: 'INR' },
  { match: /jbhifi\.com\.au$/i, name: 'JB Hi-Fi', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /officeworks\.com\.au$/i, name: 'Officeworks', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /chemistwarehouse\.com\.au$/i, name: 'Chemist Warehouse', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /theiconic\.com\.au$/i, name: 'The Iconic', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /myer\.com\.au$/i, name: 'Myer', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /harveynorman\.com\.au$/i, name: 'Harvey Norman', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /thegoodguys\.com\.au$/i, name: 'The Good Guys', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /bunnings\.com\.au$/i, name: 'Bunnings', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /kmart\.com\.au$/i, name: 'Kmart AU', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /bigw\.com\.au$/i, name: 'Big W', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /davidjones\.com$/i, name: 'David Jones', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /apple\.com$/i, name: 'Apple Store', region: 'au', tier: 'major', currency: 'AUD' },
  { match: /croma\.com$/i, name: 'Croma', region: 'in', tier: 'major', currency: 'INR' },
  { match: /reliancedigital\.in$/i, name: 'Reliance Digital', region: 'in', tier: 'major', currency: 'INR' },
  { match: /nykaa\.com$/i, name: 'Nykaa', region: 'in', tier: 'major', currency: 'INR' },
  { match: /1mg\.com$/i, name: 'Tata 1mg', region: 'in', tier: 'major', currency: 'INR' },
  { match: /myntra\.com$/i, name: 'Myntra', region: 'in', tier: 'major', currency: 'INR' },
  { match: /ajio\.com$/i, name: 'Ajio', region: 'in', tier: 'major', currency: 'INR' },
  { match: /lenskart\.com$/i, name: 'Lenskart', region: 'in', tier: 'major', currency: 'INR' },
  { match: /practo\.com$/i, name: 'Practo', region: 'in', tier: 'local', currency: 'INR' },
  { match: /blinkit\.com$/i, name: 'Blinkit', region: 'in', tier: 'major', currency: 'INR' },
  { match: /indiamart\.com$/i, name: 'IndiaMART', region: 'in', tier: 'local', currency: 'INR' },
  { match: /tatacliq\.com$/i, name: 'Tata CLiQ', region: 'in', tier: 'major', currency: 'INR' },
  { match: /vijaysales\.com$/i, name: 'Vijay Sales', region: 'in', tier: 'major', currency: 'INR' },
  { match: /aliexpress\.(com|us|ru)$/i, name: 'AliExpress', region: 'global', tier: 'global', currency: 'AUD' },
  { match: /temu\.com$/i, name: 'Temu', region: 'global', tier: 'global', currency: 'AUD' },
  { match: /ebay\.com\.au$/i, name: 'eBay AU', region: 'global', tier: 'global', currency: 'AUD' },
  { match: /ebay\.com$/i, name: 'eBay', region: 'global', tier: 'global', currency: 'USD' },
  { match: /iherb\.com$/i, name: 'iHerb', region: 'global', tier: 'global', currency: 'AUD' },
];

function isSafeExternalUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function detectStore(urlObj) {
  const host = urlObj.hostname.replace(/^www\./i, '').replace(/^m\./i, '').toLowerCase();
  const path = urlObj.pathname.toLowerCase();

  for (const s of KNOWN_STORES) {
    if (s.match.test(host)) {
      if (host === 'apple.com') {
        if (path.startsWith('/in/')) {
          return { name: 'Apple India', region: 'in', tier: 'major', currency: 'INR' };
        }
        if (path.startsWith('/au/')) {
          return { name: 'Apple Australia', region: 'au', tier: 'major', currency: 'AUD' };
        }
      }
      return { name: s.name, region: s.region, tier: s.tier, currency: s.currency };
    }
  }

  if (host.endsWith('.com.au') || host.endsWith('.au')) {
    return { name: titleCaseHost(host), region: 'au', tier: 'local', currency: 'AUD' };
  }
  if (host.endsWith('.in') || host.endsWith('.co.in')) {
    return { name: titleCaseHost(host), region: 'in', tier: 'local', currency: 'INR' };
  }
  return { name: titleCaseHost(host), region: 'global', tier: 'global', currency: 'AUD' };
}

function titleCaseHost(host) {
  const base = host.split('.')[0] || host;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanProductTitle(rawTitle = '', storeName = '') {
  let title = decodeHtmlEntities(rawTitle);
  // Strip common store suffixes & prefixes
  title = title
    .replace(/^Amazon\.(com\.au|in|com)\s*[:|-]\s*/i, '')
    .replace(/\s*[:|-]\s*(Amazon\.com\.au|Amazon\.in|Amazon\.com|Flipkart\.com|Flipkart|JB Hi-Fi|Chemist Warehouse|Officeworks|Nykaa|Myntra|Ajio|Croma|Reliance Digital|Lenskart|AliExpress|Temu|eBay|Myer|THE ICONIC).*$/i, '')
    .replace(/\s*\|\s*Buy Online.*$/i, '')
    .replace(/\s*-\s*Buy\s+.*Online.*$/i, '')
    .replace(/Online Shopping.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (storeName) {
    const escaped = storeName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    title = title.replace(new RegExp(`\\s*[|\\-–—:]\\s*${escaped}\\s*$`, 'i'), '').trim();
  }

  // Create a concise search query (first ~9 meaningful words)
  const words = title.split(/\s+/).filter(Boolean);
  const cleanQuery = words.slice(0, 9).join(' ').replace(/[,;:\-–]+$/, '').trim();
  return { title, cleanQuery: cleanQuery || title };
}

function extractSlugQuery(urlObj) {
  const segments = urlObj.pathname
    .split('/')
    .map((s) => decodeURIComponent(s || '').trim())
    .filter(Boolean);

  // Filter out IDs, route verbs, and short tokens
  const ignored = new Set([
    'dp', 'gp', 'product', 'products', 'p', 'item', 'items', 'buy', 'shop',
    'au', 'in', 'en', 'us', 'ref', 's', 'itm', 'd', 'pr', 'catalog', 'pd',
  ]);

  let best = '';
  for (const seg of segments) {
    const lower = seg.toLowerCase().replace(/\.html?$/i, '');
    if (ignored.has(lower)) continue;
    if (/^[a-z0-9]{8,12}$/i.test(lower) && !lower.includes('-')) continue; // ASIN/SKU
    if (/^\d+$/.test(lower)) continue;
    const cleaned = lower
      .replace(/\.html?$/i, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b(p|pid|sku|itm|ref|sr)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length > best.length && /[a-z]{3,}/i.test(cleaned)) {
      best = cleaned;
    }
  }

  if (!best) {
    const qParam =
      urlObj.searchParams.get('k') ||
      urlObj.searchParams.get('q') ||
      urlObj.searchParams.get('query') ||
      urlObj.searchParams.get('search') ||
      urlObj.searchParams.get('keywords');
    if (qParam) best = qParam.trim();
  }

  if (!best) return '';
  return best
    .split(/\s+/)
    .slice(0, 10)
    .map((w) => (w.length <= 3 && /^[a-z0-9]+$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function parseNumericPrice(val) {
  if (val == null) return null;
  if (typeof val === 'number') return Number.isFinite(val) && val > 0 ? val : null;
  const cleaned = String(val).replace(/[^\d.,]/g, '');
  if (!cleaned) return null;
  // Remove thousands separators (e.g. 1,19,900 or 1,299.00)
  const normalized = cleaned.includes('.')
    ? cleaned.replace(/,/g, '')
    : cleaned.replace(/,/g, '');
  const num = Number.parseFloat(normalized);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function findProductInJsonLd(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findProductInJsonLd(item);
      if (found) return found;
    }
    return null;
  }
  if (node['@graph']) {
    const found = findProductInJsonLd(node['@graph']);
    if (found) return found;
  }

  const type = node['@type'];
  const types = Array.isArray(type) ? type : [type];
  if (types.some((t) => typeof t === 'string' && /product/i.test(t))) {
    const offers = Array.isArray(node.offers) ? node.offers[0] : node.offers;
    const price = parseNumericPrice(
      offers?.price ?? offers?.lowPrice ?? offers?.highPrice ?? offers?.priceSpecification?.price
    );
    const currency =
      offers?.priceCurrency || offers?.priceSpecification?.priceCurrency || null;
    const image = Array.isArray(node.image)
      ? node.image[0]
      : typeof node.image === 'object'
        ? node.image?.url
        : node.image;
    return {
      title: node.name || null,
      price,
      currency: currency ? String(currency).toUpperCase() : null,
      image: typeof image === 'string' ? image : null,
      brand: typeof node.brand === 'object' ? node.brand?.name : node.brand || null,
    };
  }
  return null;
}

function extractMeta(html, attrNames) {
  for (const attr of attrNames) {
    const re1 = new RegExp(
      `<meta[^>]+(?:property|name|itemprop)=["']${attr}["'][^>]+content=["']([^"']+)["']`,
      'i'
    );
    const m1 = html.match(re1);
    if (m1?.[1]) return decodeHtmlEntities(m1[1]);

    const re2 = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name|itemprop)=["']${attr}["']`,
      'i'
    );
    const m2 = html.match(re2);
    if (m2?.[1]) return decodeHtmlEntities(m2[1]);
  }
  return null;
}

function parseHtmlProduct(html, storeInfo) {
  let title = null;
  let price = null;
  let currency = null;
  let image = null;
  let method = 'html-meta';

  // 1. JSON-LD blocks
  const ldRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = ldRegex.exec(html)) !== null) {
    try {
      const raw = match[1].trim();
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const prod = findProductInJsonLd(parsed);
      if (prod) {
        if (prod.title && !title) title = prod.title;
        if (prod.price && !price) {
          price = prod.price;
          method = 'json-ld';
        }
        if (prod.currency && !currency) currency = prod.currency;
        if (prod.image && !image) image = prod.image;
        if (title && price) break;
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  // 2. OpenGraph / Product meta tags
  if (!title) {
    title =
      extractMeta(html, ['og:title', 'twitter:title']) ||
      decodeHtmlEntities((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  }
  if (!price) {
    const metaPrice = extractMeta(html, [
      'product:price:amount',
      'og:price:amount',
      'price',
      'twitter:data1',
    ]);
    price = parseNumericPrice(metaPrice);
    if (price) method = 'og-meta';
  }
  if (!currency) {
    currency = extractMeta(html, ['product:price:currency', 'og:price:currency', 'priceCurrency']);
  }
  if (!image) {
    image = extractMeta(html, ['og:image', 'twitter:image']);
  }

  // 3. Common inline price patterns (Amazon/Flipkart/Shopify)
  if (!price) {
    const patterns = [
      /"priceAmount"\s*:\s*([0-9]+(?:\.[0-9]+)?)/i,
      /"finalPrice"\s*:\s*([0-9]+(?:\.[0-9]+)?)/i,
      /class=["'][^"']*a-price-whole[^"']*["'][^>]*>([\d,]+)</i,
      /data-price=["']([\d,.]+)["']/i,
    ];
    for (const pat of patterns) {
      const m = html.match(pat);
      if (m?.[1]) {
        const p = parseNumericPrice(m[1]);
        if (p) {
          price = p;
          method = 'html-pattern';
          break;
        }
      }
    }
  }

  // Reject generic bot-wall titles
  if (
    title &&
    /^(access denied|just a moment|robot check|sorry! something went wrong|attention required|captcha|page not found|403|404)/i.test(
      title.trim()
    )
  ) {
    title = null;
  }

  return {
    title,
    price,
    currency: currency ? currency.toUpperCase() : storeInfo.currency,
    image,
    method,
  };
}

async function fetchMicrolink(targetUrl) {
  try {
    const res = await fetch(
      `https://api.microlink.io/?url=${encodeURIComponent(targetUrl)}&meta=true`,
      {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5500),
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.status !== 'success' || !json?.data) return null;
    const title = json.data.title || null;
    const desc = json.data.description || '';
    const image = json.data.image?.url || null;
    // Attempt price match in title or description
    let price = null;
    let currency = null;
    const priceMatch = `${title || ''} ${desc}`.match(/(?:A\$|AU\$|AUD\s*|₹|Rs\.?\s*|INR\s*|US\$|\$)\s?(\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/i);
    if (priceMatch) {
      price = parseNumericPrice(priceMatch[1]);
      if (/₹|Rs|INR/i.test(priceMatch[0])) currency = 'INR';
      else if (/A\$|AU\$|AUD/i.test(priceMatch[0])) currency = 'AUD';
      else if (/US\$/i.test(priceMatch[0])) currency = 'USD';
    }
    return { title, image, price, currency };
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const rawUrl = (req.method === 'POST' ? req.body?.url : req.query?.url) || '';
  const trimmed = String(rawUrl).trim();

  if (!trimmed || !isSafeExternalUrl(trimmed)) {
    return res.status(400).json({ ok: false, error: 'Please provide a valid public http(s) store URL.' });
  }

  const urlObj = new URL(trimmed);
  const storeInfo = detectStore(urlObj);
  const slugQuery = extractSlugQuery(urlObj);
  const warnings = [];

  let extracted = {
    title: null,
    price: null,
    currency: storeInfo.currency,
    image: null,
    method: 'slug-fallback',
  };

  // Step 1: Direct HTML fetch for JSON-LD + OpenGraph
  try {
    const response = await fetch(trimmed, {
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-AU,en;q=0.9',
      },
      signal: AbortSignal.timeout(5500),
    });

    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html') || contentType.includes('application/xhtml')) {
        const html = (await response.text()).slice(0, 400_000);
        const parsed = parseHtmlProduct(html, storeInfo);
        extracted = { ...extracted, ...parsed };
      }
    } else {
      warnings.push(`${storeInfo.name} returned HTTP ${response.status} (bot protection active)`);
    }
  } catch (err) {
    warnings.push(`Direct fetch skipped (${err.name === 'TimeoutError' ? 'timed out' : 'blocked'})`);
  }

  // Step 2: Microlink fallback if title or price is missing
  if (!extracted.title || !extracted.price) {
    const ml = await fetchMicrolink(trimmed);
    if (ml) {
      if (!extracted.title && ml.title && !/access denied|robot|captcha/i.test(ml.title)) {
        extracted.title = ml.title;
        extracted.method = extracted.price ? extracted.method : 'microlink';
      }
      if (!extracted.price && ml.price) {
        extracted.price = ml.price;
        if (ml.currency) extracted.currency = ml.currency;
        extracted.method = 'microlink';
      }
      if (!extracted.image && ml.image) {
        extracted.image = ml.image;
      }
    }
  }

  // Step 3: URL slug fallback
  const cleaned = cleanProductTitle(extracted.title || slugQuery || storeInfo.name, storeInfo.name);
  const finalTitle = cleaned.title || slugQuery || `${storeInfo.name} Product`;
  const cleanQuery = cleaned.cleanQuery || slugQuery || finalTitle;

  if (!extracted.price) {
    warnings.push('Live price was hidden behind store protection — using product name for 3-way comparison. You can tap any card to type the exact price.');
  }

  return res.status(200).json({
    ok: true,
    url: trimmed,
    title: finalTitle,
    cleanQuery,
    price: extracted.price,
    currency: extracted.currency || storeInfo.currency,
    storeName: storeInfo.name,
    region: storeInfo.region,
    tier: storeInfo.tier,
    image: extracted.image,
    method: extracted.title ? extracted.method : 'slug-fallback',
    warnings,
  });
}
