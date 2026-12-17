# Landed — AU ↔ IN Price & Travel Comparator PWA

A zero-dependency, mobile-first Progressive Web App built for travellers flying from **Australia to India and back to Australia**.

Search any product or service by name — or paste/share any store link (Amazon AU/IN, Flipkart, JB Hi-Fi, Chemist Warehouse, Nykaa, Myntra, AliExpress, etc.) — to compare **true landed prices** across **Australia (AUD)**, **India (INR)**, and **AliExpress / Global (AUD)** with AU TRS 10% GST refunds, card FX fees, warranty & compatibility checks, and live **Australian Border Force (ABF) A$900 per-adult duty-free tracking**.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/import?s=https://github.com/SR7337/landed)

## Features

- **3 Comparison Engines (Run Together When Enabled):**
  1. **Engine 1 — Always On (Free, No API Keys):**
     - Live `AUD ↔ INR` FX via `fawazahmed0/exchange-api` CDN (`Frankfurter` & `open.er-api.com` fallbacks) in `api/fx.js`.
     - Store URL parser (`api/extract.js`) via JSON-LD, OpenGraph/meta price tags, Microlink fallback, and URL slug extraction.
     - Built-in category benchmarks across Electronics, Clothing & Shoes, Skincare & Meds, and Services & Subs + 3-column **1-Tap Store Launchers** (25+ AU, India, and Global stores).
  2. **Engine 2 — Gemini AI + Live Google Search Grounding (`api/gemini.js`, optional free key):**
     - Uses `gemini-2.5-flash` with `google_search` grounding to research live AU, India, local shop/clinic, and AliExpress/Global prices, grounded web links, and item-specific travel checks.
  3. **Engine 3 — Google Shopping API (`api/shopping.js`, optional free Serper.dev or SerpApi key):**
     - Runs 3 parallel queries (AU `gl=au`, India `gl=in`, Global cross-border `gl=au`) and classifies every store by tier (`Amazon`, `Major Chains`, `Local Shops`, `AliExpress & Global`).
- **4 Mobile Bottom Tabs:**
  - **Compare:** Universal search & link parser, 3-way verdict banner, 3 editable price cards + AU TRS 10% GST refund toggle, ranked store leaderboard with tier filters, 1-tap `Use price`, inline `+ Add Quote` drawer, 3-column store launchers, and 4 travel-smart check tiles (including live ABF A$900 preview).
  - **Trip List:** Live ABF A$900/adult duty-free progress bar (1–4 adults, excludes services consumed in India and AliExpress orders shipped to AU), savings & spend KPIs, filter pills, Quick Add modal, Bought toggle, and JSON Export/Import backup.
  - **Guide:** Live in-store INR ↔ AUD converter (with active card FX fee %) + 6 practical Australia → India buying guides.
  - **Engines:** Live FX refresh & manual override, API key setup + Test buttons (stored locally in `localStorage`), card FX fee presets (`0% Wise/Up/Macquarie`, `2%`, `3%`, custom), travellers count, and PWA install.
- **Installable PWA + Android Web Share Target:** Tap **Share → Landed** directly from Amazon, Flipkart, JB Hi-Fi, Myntra, or Chrome on Android.

## Quick Start (Local)

Requires Node.js 20+ (zero npm dependencies):

```bash
npm start
# Open http://localhost:3000
```

## Deploy to Vercel (1-Click)

Import directly at:
https://vercel.com/new/import?s=https://github.com/SR7337/landed

No build step or environment variables are required (`api/*.js` deploy automatically as serverless functions and `public/` is served as the installable PWA). All optional Engine 2/3 API keys can be entered securely on-device in the **Engines** tab.
