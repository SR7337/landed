// api/gemini.js — Engine 2: Gemini 2.5 Flash + Live Google Search Grounding
// Uses optional user-supplied free Gemini API key (or GEMINI_API_KEY env var).

const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

function extractJsonBlock(text = '') {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text.trim();
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }
  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
  } catch {
    return null;
  }
}

async function readRequestBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  if (Buffer.isBuffer(req.body)) {
    try { return JSON.parse(req.body.toString('utf8')); } catch { return {}; }
  }
  try {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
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

  const body = await readRequestBody(req);
  const {
    query = '',
    category = 'auto',
    audToInr = 55.5,
    apiKey: clientKey = '',
    test = false,
    extractedContext = null,
  } = body;

  const apiKey = String(clientKey || process.env.GEMINI_API_KEY || '')
    .trim()
    .replace(/^["']|["']$/g, '');
  if (!apiKey) {
    return res.status(400).json({
      ok: false,
      error: 'Missing Gemini API key. Add your free key in the Engines tab.',
    });
  }

  // Lightweight key verification
  if (test) {
    try {
      const resp = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Reply with OK' }] }],
          generationConfig: { maxOutputTokens: 8, temperature: 0 },
        }),
        signal: AbortSignal.timeout(10000),
      });
      const data = await resp.json();
      if (!resp.ok) {
        return res.status(resp.status).json({
          ok: false,
          error: data?.error?.message || `Gemini returned HTTP ${resp.status}`,
        });
      }
      return res.status(200).json({
        ok: true,
        model: GEMINI_MODEL,
        message: 'Connected to Gemini 2.5 Flash + Google Search Grounding',
      });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  }

  const cleanQuery = String(query).trim();
  if (!cleanQuery) {
    return res.status(400).json({ ok: false, error: 'Product or service query is required.' });
  }

  const contextLine = extractedContext?.storeName
    ? `User pasted a link from ${extractedContext.storeName}${extractedContext.price ? ` showing ${extractedContext.currency} ${extractedContext.price}` : ''}.`
    : '';

  const prompt = `You are a travel price-comparison researcher helping an Australian traveller flying from Australia to India and returning to Australia.
Live FX rate: 1 AUD = ${Number(audToInr).toFixed(2)} INR.
Category hint: ${category}.
${contextLine}

Use Google Search to find CURRENT real retail prices for: "${cleanQuery}" across 3 markets:
1. Australia (in AUD) — Amazon AU, JB Hi-Fi, Chemist Warehouse, Officeworks, The Iconic, Myer, or local Australian service providers.
2. India (in INR) — Amazon India, Flipkart, Croma, Reliance Digital, Nykaa, Tata 1mg, Myntra, Lenskart, local Indian shops, clinics, or tailors.
3. Global / Cross-border shipped to Australia (in AUD, incl. shipping/GST) — AliExpress, Temu, eBay AU, Amazon US, iHerb. If this is an in-person service (like dental or local tailoring), set globalAud to null.

Return ONLY a valid JSON object wrapped in \`\`\`json ... \`\`\` with this exact structure:
{
  "normalizedName": "Clean canonical product or service name",
  "detectedCategory": "electronics" | "clothing" | "skincare" | "services",
  "isService": false,
  "summary": "1 concise sentence explaining where it is cheapest and why",
  "prices": {
    "auAud": 199,
    "inInr": 8999,
    "globalAud": 115
  },
  "quotes": [
    {
      "store": "JB Hi-Fi",
      "region": "au",
      "tier": "major",
      "price": 199,
      "currency": "AUD",
      "note": "In-stock AU retail, full ACL warranty",
      "url": "https://www.jbhifi.com.au/..."
    },
    {
      "store": "Amazon India",
      "region": "in",
      "tier": "amazon",
      "price": 8999,
      "currency": "INR",
      "note": "Appario / authorised seller",
      "url": "https://www.amazon.in/..."
    },
    {
      "store": "Local Shop / Market (IN)",
      "region": "in",
      "tier": "local",
      "price": 8200,
      "currency": "INR",
      "note": "Typical street/offline price with bargaining",
      "url": ""
    },
    {
      "store": "AliExpress (to AU)",
      "region": "global",
      "tier": "global",
      "price": 115,
      "currency": "AUD",
      "note": "Ships to AU address (restricted in India)",
      "url": "https://www.aliexpress.com/..."
    }
  ],
  "travelChecks": {
    "warranty": "Specific warranty advice for this exact item across AU vs IN",
    "compatibility": "Voltage/plug, 5G bands, sizing, or AliExpress shipping note for this item",
    "customs": "Carry-on/liquids/lithium battery/TGA/ABF $900 note for this item",
    "authenticity": "How to verify authenticity or pick a trustworthy seller/clinic for this item"
  }
}

Include 5 to 9 realistic, grounded quotes spanning AU, India (including at least 1 local shop/clinic estimate where relevant), and AliExpress/Global (if physical goods). For each quote's "url", include the real direct https:// product or store page URL where you found that exact price (or "" if offline/unavailable). Every numeric price must be a plain number without symbols. Use null if unavailable in a region.`;

  try {
    const resp = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 2048,
        },
      }),
      signal: AbortSignal.timeout(25000),
    });

    const data = await resp.json();
    if (!resp.ok) {
      return res.status(resp.status).json({
        ok: false,
        error: data?.error?.message || `Gemini error (HTTP ${resp.status})`,
      });
    }

    const candidate = data?.candidates?.[0];
    const text = (candidate?.content?.parts || [])
      .map((p) => p.text || '')
      .join('\n')
      .trim();

    const parsed = extractJsonBlock(text);
    const groundingChunks = candidate?.groundingMetadata?.groundingChunks || [];
    const sources = [];
    const seenUrls = new Set();
    for (const chunk of groundingChunks) {
      const uri = chunk?.web?.uri;
      const title = chunk?.web?.title;
      if (uri && !seenUrls.has(uri)) {
        seenUrls.add(uri);
        sources.push({ title: title || uri, url: uri });
      }
    }

    if (!parsed) {
      return res.status(200).json({
        ok: false,
        error: 'Gemini returned an unstructured reply. Try again or refine the search term.',
        rawText: text.slice(0, 500),
        sources,
      });
    }

    // Backfill quote URLs from grounded search sources when store name matches a source title/domain
    if (Array.isArray(parsed.quotes) && sources.length > 0) {
      parsed.quotes = parsed.quotes.map((q) => {
        if (q.url && /^https?:\/\//i.test(String(q.url))) return q;
        const tokens = String(q.store || '')
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, ' ')
          .split(/\s+/)
          .filter((t) => t.length >= 3 && !['the', 'india', 'australia', 'store', 'official', 'local', 'shop'].includes(t));
        const matchedSource = sources.find((s) => {
          const hay = `${s.title} ${s.url}`.toLowerCase();
          return tokens.some((t) => hay.includes(t));
        });
        return matchedSource ? { ...q, url: matchedSource.url } : q;
      });
    }

    return res.status(200).json({
      ok: true,
      model: GEMINI_MODEL,
      data: parsed,
      sources: sources.slice(0, 8),
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.name === 'TimeoutError' ? 'Gemini search timed out. Please retry.' : err.message,
    });
  }
}
