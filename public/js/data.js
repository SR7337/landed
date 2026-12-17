// public/js/data.js — Market reference benchmarks, 1-tap store launchers, travel checks & buying guides

export const CATEGORIES = [
  { id: 'auto', label: 'Auto-detect' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'clothing', label: 'Clothing & Shoes' },
  { id: 'skincare', label: 'Skincare & Meds' },
  { id: 'services', label: 'Services & Subs' },
];

export const SAMPLE_SEARCHES = [
  { label: 'UGREEN 100W GaN Charger', category: 'electronics' },
  { label: 'Sony WH-1000XM5', category: 'electronics' },
  { label: 'Prescription Glasses', category: 'services' },
  { label: 'CeraVe Cream 454g', category: 'skincare' },
  { label: 'Tailored Linen Suit', category: 'clothing' },
  { label: 'iPhone 16 Pro 256GB', category: 'electronics' },
];

export const TIER_LABELS = {
  all: 'All Stores',
  amazon: 'Amazon',
  major: 'Major Chains',
  local: 'Local Shops',
  global: 'AliExpress & Global',
};

export const STORE_LAUNCHERS = {
  au: [
    { name: 'Amazon AU', tier: 'amazon', url: (q) => `https://www.amazon.com.au/s?k=${encodeURIComponent(q)}` },
    { name: 'JB Hi-Fi', tier: 'major', url: (q) => `https://www.jbhifi.com.au/search?query=${encodeURIComponent(q)}` },
    { name: 'Officeworks', tier: 'major', url: (q) => `https://www.officeworks.com.au/shop/officeworks/search?q=${encodeURIComponent(q)}` },
    { name: 'Chemist Warehouse', tier: 'major', url: (q) => `https://www.chemistwarehouse.com.au/search?searchtext=${encodeURIComponent(q)}` },
    { name: 'The Iconic', tier: 'major', url: (q) => `https://www.theiconic.com.au/catalog/?q=${encodeURIComponent(q)}` },
    { name: 'Myer', tier: 'major', url: (q) => `https://www.myer.com.au/search?query=${encodeURIComponent(q)}` },
    { name: 'StaticICE', tier: 'local', url: (q) => `https://www.staticice.com.au/cgi-bin/search.cgi?q=${encodeURIComponent(q)}` },
    { name: 'Local AU Shops Nearby', tier: 'local', url: (q) => `https://www.google.com/maps/search/${encodeURIComponent(q + ' near me Australia')}` },
  ],
  in: [
    { name: 'Amazon India', tier: 'amazon', url: (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}` },
    { name: 'Flipkart', tier: 'major', url: (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}` },
    { name: 'Croma', tier: 'major', url: (q) => `https://www.croma.com/searchB?q=${encodeURIComponent(q)}%3Arelevance` },
    { name: 'Reliance Digital', tier: 'major', url: (q) => `https://www.reliancedigital.in/search?q=${encodeURIComponent(q)}` },
    { name: 'Nykaa', tier: 'major', url: (q) => `https://www.nykaa.com/search/result/?q=${encodeURIComponent(q)}` },
    { name: 'Tata 1mg', tier: 'major', url: (q) => `https://www.1mg.com/search/all?name=${encodeURIComponent(q)}` },
    { name: 'Myntra', tier: 'major', url: (q) => `https://www.myntra.com/${encodeURIComponent(q.toLowerCase().replace(/\s+/g, '-'))}` },
    { name: 'Ajio', tier: 'major', url: (q) => `https://www.ajio.com/search/?text=${encodeURIComponent(q)}` },
    { name: 'Lenskart', tier: 'major', url: (q) => `https://www.lenskart.com/search?q=${encodeURIComponent(q)}` },
    { name: 'Practo', tier: 'local', url: (q) => `https://www.practo.com/search/doctors?q=${encodeURIComponent(q)}` },
    { name: 'Blinkit', tier: 'major', url: (q) => `https://blinkit.com/s/?q=${encodeURIComponent(q)}` },
    { name: 'IndiaMART / Local Shops', tier: 'local', url: (q) => `https://dir.indiamart.com/search.mp?ss=${encodeURIComponent(q)}` },
  ],
  global: [
    { name: 'AliExpress', tier: 'global', url: (q) => `https://www.aliexpress.com/wholesale?SearchText=${encodeURIComponent(q)}` },
    { name: 'Temu', tier: 'global', url: (q) => `https://www.temu.com/search_result.html?search_key=${encodeURIComponent(q)}` },
    { name: 'eBay AU', tier: 'global', url: (q) => `https://www.ebay.com.au/sch/i.html?_nkw=${encodeURIComponent(q)}` },
    { name: 'Amazon US', tier: 'global', url: (q) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}` },
    { name: 'iHerb', tier: 'global', url: (q) => `https://au.iherb.com/search?kw=${encodeURIComponent(q)}` },
  ],
};

// Curated reference benchmarks across all 4 categories (clearly badged as estimates)
export const BENCHMARKS = [
  {
    id: 'ugreen-100w-gan',
    name: 'UGREEN Nexode 100W GaN Charger',
    keywords: ['ugreen', '100w', 'gan', 'nexode', 'anker 100w', 'charger'],
    category: 'electronics',
    isService: false,
    auAud: 99,
    inInr: 5499,
    globalAud: 54,
    quotes: [
      { store: 'AliExpress Official Store (to AU)', region: 'global', tier: 'global', price: 54, currency: 'AUD', note: 'Choice AU delivery w/ AU plug option (restricted in IN)' },
      { store: 'Amazon AU', region: 'au', tier: 'amazon', price: 99, currency: 'AUD', note: 'Native AU Type I plug, RCM certified' },
      { store: 'JB Hi-Fi', region: 'au', tier: 'major', price: 119, currency: 'AUD', note: 'In-store pickup, full ACL warranty' },
      { store: 'Amazon India', region: 'in', tier: 'amazon', price: 5499, currency: 'INR', note: 'Indian Type D/C pins; imported markup' },
      { store: 'Nehru Place / Local Electronics (IN)', region: 'in', tier: 'local', price: 4800, currency: 'INR', note: 'Offline bargain quote; check genuine seal' },
      { store: 'eBay AU', region: 'global', tier: 'global', price: 69, currency: 'AUD', note: 'Local/HK warehouse stock' },
    ],
    travelChecks: {
      warranty: 'UGREEN offers 24-month warranty tied to the purchase region. AliExpress Official Store claims take 2–3 weeks via messaging; Amazon AU refunds are instant.',
      compatibility: 'Universal 100–240V 50/60Hz. Order the AU plug variant on AliExpress (delivered to your AU address — AliExpress is restricted from shipping to India).',
      customs: 'No lithium battery inside a wall charger — safe in checked or carry-on baggage. Well under ABF A$900 concession.',
      authenticity: 'Stick to the UGREEN Official Store badge on AliExpress or Amazon AU/IN. Avoid uncertified ultra-cheap 100W bricks at local stalls without RCM/BIS marks.',
    },
  },
  {
    id: 'sony-wh1000xm5',
    name: 'Sony WH-1000XM5 Wireless Headphones',
    keywords: ['sony', 'wh-1000xm5', 'wh1000xm5', 'xm5', 'headphones'],
    category: 'electronics',
    isService: false,
    auAud: 449,
    inInr: 26990,
    globalAud: 395,
    quotes: [
      { store: 'JB Hi-Fi', region: 'au', tier: 'major', price: 449, currency: 'AUD', note: 'Eligible for AU TRS 10% GST refund (→ ~A$408)' },
      { store: 'Amazon AU', region: 'au', tier: 'amazon', price: 438, currency: 'AUD', note: 'Sale price; GST invoice for TRS eligible' },
      { store: 'Amazon India', region: 'in', tier: 'amazon', price: 26990, currency: 'INR', note: 'Often drops to ₹24,990 during bank card sales' },
      { store: 'Croma (IN)', region: 'in', tier: 'major', price: 27990, currency: 'INR', note: 'Will price-match Amazon IN in-store' },
      { store: 'Local Audio Dealer (IN)', region: 'in', tier: 'local', price: 25500, currency: 'INR', note: 'Authorised dealer cash/UPI price w/ GST bill' },
      { store: 'eBay AU (Grey Import)', region: 'global', tier: 'global', price: 395, currency: 'AUD', note: 'HK import — no local Sony AU warranty' },
    ],
    travelChecks: {
      warranty: 'Sony audio warranty is regional (1-year India warranty is not honoured in Australia). Buying at JB Hi-Fi / Amazon AU + claiming TRS gives full Australian Consumer Law cover.',
      compatibility: 'USB-C charging works worldwide (5V). Identical Bluetooth & LDAC specs across AU and IN units.',
      customs: 'Contains a lithium-ion battery — must stay in cabin carry-on (great for the AU↔IN flight!). If bought in AU and claiming TRS, carry receipt + headphones in hand luggage.',
      authenticity: 'High counterfeit risk on AliExpress/unverified marketplaces. Register the serial number in the Sony Sound Connect app immediately.',
    },
  },
  {
    id: 'prescription-glasses',
    name: 'Prescription Glasses (1.67 Thin Anti-Glare)',
    keywords: ['prescription glasses', 'glasses', 'eyeglasses', 'spectacles', 'lenskart', 'frames', 'optometrist'],
    category: 'services',
    isService: false,
    auAud: 320,
    inInr: 3500,
    globalAud: 95,
    quotes: [
      { store: 'Lenskart (India)', region: 'in', tier: 'major', price: 3500, currency: 'INR', note: 'Includes thin 1.67 lenses + Gold 2-for-1 promo' },
      { store: 'Local Optician (IN — Titan Eye+ / Local)', region: 'in', tier: 'local', price: 2800, currency: 'INR', note: 'Ready in 24–48 hrs; Zeiss/Essilor upgrades ~₹6,500' },
      { store: 'Specsavers / Oscar Wylee (AU)', region: 'au', tier: 'major', price: 320, currency: 'AUD', note: '2 pairs w/ thin index & anti-reflective coating (pre-health fund)' },
      { store: 'Local AU Optometrist', region: 'au', tier: 'local', price: 450, currency: 'AUD', note: 'Designer frame + high-index lenses' },
      { store: 'Zenni / AliExpress Optical (to AU)', region: 'global', tier: 'global', price: 95, currency: 'AUD', note: 'Ships to AU in 2–3 wks; cannot try on first' },
    ],
    travelChecks: {
      warranty: 'Lenskart and Titan Eye+ offer 14-day lens remake guarantees — order within your first 3 days in India so you can test them before flying home.',
      compatibility: 'Bring your Australian prescription WITH your Pupillary Distance (PD) measured in mm (or get a free 10-minute digital eye test at Lenskart/Titan Eye+).',
      customs: 'Personal prescription eyewear is a physical item when declaring new overseas purchases, though at ~A$50–65 it barely dents the ABF A$900 duty-free allowance.',
      authenticity: 'For premium lenses (Essilor Crizal / Zeiss), ask for the sealed lens pouch and authenticity certificate card.',
    },
  },
  {
    id: 'cerave-cream-454g',
    name: 'CeraVe Moisturising Cream 454g Tub',
    keywords: ['cerave', 'moisturising', 'moisturizing', 'cream', '454g', 'lotion', 'skincare'],
    category: 'skincare',
    isService: false,
    auAud: 24.99,
    inInr: 1799,
    globalAud: 34,
    quotes: [
      { store: 'Chemist Warehouse (AU)', region: 'au', tier: 'major', price: 24.99, currency: 'AUD', note: 'Everyday AU discount price — hard to beat' },
      { store: 'Amazon AU', region: 'au', tier: 'amazon', price: 25.5, currency: 'AUD', note: 'Prime delivery, official CeraVe AU stock' },
      { store: 'Nykaa (India)', region: 'in', tier: 'major', price: 1799, currency: 'INR', note: 'Official L’Oréal India import (higher MRP)' },
      { store: 'Apollo / Local Pharmacy (IN)', region: 'in', tier: 'local', price: 1650, currency: 'INR', note: 'Available in metro pharmacies' },
      { store: 'iHerb (to AU)', region: 'global', tier: 'global', price: 34, currency: 'AUD', note: 'US formula + shipping to AU' },
    ],
    travelChecks: {
      warranty: 'Global dermocosmetics (CeraVe, La Roche-Posay, Cetaphil, Aussie SPF50+) are usually 25–45% cheaper at Chemist Warehouse AU than in India.',
      compatibility: 'Formulas are virtually identical. Save luggage weight by buying Western skincare in Australia and saving India space for local pharmacy actives.',
      customs: 'A 454g tub exceeds the 100mL/100g carry-on liquid/gel limit — MUST go in checked baggage inside a zip-lock bag.',
      authenticity: 'Avoid deeply discounted CeraVe on third-party marketplaces in India; counterfeit tubs are common. Stick to Chemist Warehouse or Nykaa official brand store.',
    },
  },
  {
    id: 'tailored-linen-suit',
    name: 'Bespoke Tailored 2-Piece Linen Suit',
    keywords: ['tailored', 'linen suit', 'suit', 'bespoke', 'tailor', 'blazer', 'raymond'],
    category: 'clothing',
    isService: false,
    auAud: 790,
    inInr: 16500,
    globalAud: 420,
    quotes: [
      { store: 'Master Tailor + Linen Club Fabric (IN)', region: 'in', tier: 'local', price: 16500, currency: 'INR', note: 'Pure Belgian/Irish linen + 2 fittings in 5–7 days' },
      { store: 'Raymond Made to Measure (IN)', region: 'in', tier: 'major', price: 24000, currency: 'INR', note: 'Branded chain consistency, nationwide stores' },
      { store: 'M.J. Bale / Peter Jackson (AU)', region: 'au', tier: 'major', price: 790, currency: 'AUD', note: 'Off-the-rack linen suit + ~A$80 alterations' },
      { store: 'Local AU Bespoke Tailor', region: 'au', tier: 'local', price: 1350, currency: 'AUD', note: 'Made-to-measure in Sydney/Melbourne' },
      { store: 'Online MTM / Global (to AU)', region: 'global', tier: 'global', price: 420, currency: 'AUD', note: 'Self-measured online; alteration risk' },
    ],
    travelChecks: {
      warranty: 'Allow at least 5–7 days in one Indian city for measurement, basted first fitting, and final pickup so adjustments are free before departure.',
      compatibility: 'Ask for half-lined breathable Bemberg/viscose lining suited for Australian summers, plus spare buttons and a fabric swatch.',
      customs: 'Counts as a physical purchase toward your ABF A$900 duty-free allowance (~A$300 landed). Carry in a foldable garment bag in cabin overhead.',
      authenticity: 'Buy fabric directly from Linen Club, Raymond, or Soktas flagship showrooms so you know it is 100% pure linen rather than polyester blend.',
    },
  },
  {
    id: 'iphone-16-pro-256gb',
    name: 'iPhone 16 Pro 256GB',
    keywords: ['iphone', 'iphone 16', 'iphone 16 pro', 'iphone 17', 'apple phone'],
    category: 'electronics',
    isService: false,
    auAud: 1999,
    inInr: 129900,
    globalAud: 1850,
    quotes: [
      { store: 'JB Hi-Fi / Apple AU', region: 'au', tier: 'major', price: 1999, currency: 'AUD', note: 'With AU TRS 10% GST refund → ~A$1,817!' },
      { store: 'Amazon AU', region: 'au', tier: 'amazon', price: 1947, currency: 'AUD', note: 'AU model with physical nano-SIM + eSIM' },
      { store: 'Amazon India / Unicorn', region: 'in', tier: 'amazon', price: 129900, currency: 'INR', note: 'Higher MRP due to Indian GST (18%) & import duties' },
      { store: 'Croma / Reliance Digital (IN)', region: 'in', tier: 'major', price: 125900, currency: 'INR', note: 'Instant bank card discount (~₹4k off)' },
      { store: 'Local Authorised Reseller (IN)', region: 'in', tier: 'local', price: 121000, currency: 'INR', note: 'Cash/UPI quote; check sealed Indian unit' },
      { store: 'eBay AU / Grey Import', region: 'global', tier: 'global', price: 1850, currency: 'AUD', note: 'No TRS eligibility; check model number' },
    ],
    travelChecks: {
      warranty: 'Apple iPhone warranty is supported in AU & IN, but buying in Australia gives 2+ years Australian Consumer Law protection AND TRS 10% GST refund when leaving AU (just remember re-import rules if returning to AU!).',
      compatibility: 'Both AU and IN models include physical nano-SIM + eSIM and support Australian Telstra/Optus/Vodafone 5G bands (n78, n28) and Indian Jio/Airtel 5G.',
      customs: 'IMPORTANT: If you buy in AU and claim TRS GST refund on departure, bringing it back into Australia counts toward your A$900 ABF concession — since A$1,817 > A$900, ABF can charge GST on re-entry!',
      authenticity: 'Only buy sealed units from Apple, JB Hi-Fi, Amazon AU, or Apple Authorised Resellers (Unicorn, Imagine, Croma). Verify serial at checkcoverage.apple.com.',
    },
  },
  {
    id: 'airpods-pro-2',
    name: 'Apple AirPods Pro (2nd Gen USB-C)',
    keywords: ['airpods', 'airpods pro', 'earbuds'],
    category: 'electronics',
    isService: false,
    auAud: 349,
    inInr: 23900,
    globalAud: 329,
    quotes: [
      { store: 'Amazon AU', region: 'au', tier: 'amazon', price: 349, currency: 'AUD', note: 'Eligible for TRS refund ≥ A$300 (→ ~A$317)' },
      { store: 'JB Hi-Fi', region: 'au', tier: 'major', price: 369, currency: 'AUD', note: 'Price matches Officeworks/Amazon AU' },
      { store: 'Flipkart / Amazon IN', region: 'in', tier: 'amazon', price: 23900, currency: 'INR', note: '18% GST included; frequent festival drops' },
      { store: 'Local Reseller (IN)', region: 'in', tier: 'local', price: 22500, currency: 'INR', note: 'Verify sealed pull-tab & serial' },
      { store: 'eBay AU', region: 'global', tier: 'global', price: 329, currency: 'AUD', note: 'Watch out for clone listings' },
    ],
    travelChecks: {
      warranty: 'Apple carries global 1-year limited warranty for AirPods Pro; Australia adds stronger Consumer Law remedies.',
      compatibility: 'USB-C MagSafe charging case works identically worldwide.',
      customs: 'Keep in carry-on due to lithium batteries. Under A$900 ABF limit individually.',
      authenticity: 'AirPods Pro are one of the most counterfeited products online — NEVER buy from AliExpress or unverified eBay sellers.',
    },
  },
  {
    id: 'dental-checkup-crown',
    name: 'Dental Checkup, Clean & Zirconia Crown',
    keywords: ['dental', 'dentist', 'crown', 'root canal', 'teeth', 'scaling', 'cleaning', 'clinic'],
    category: 'services',
    isService: true,
    auAud: 1850,
    inInr: 14500,
    globalAud: null,
    quotes: [
      { store: 'Top-Rated Private Dental Clinic (IN)', region: 'in', tier: 'local', price: 14500, currency: 'INR', note: 'Checkup + clean (~₹1.5k) + Zirconia crown (~₹12k)' },
      { store: 'Clove Dental / Sabka Dentist (IN)', region: 'in', tier: 'major', price: 16500, currency: 'INR', note: 'Standardised multi-city clinic chain' },
      { store: 'Local AU Dentist (No Extras Cover)', region: 'au', tier: 'local', price: 1850, currency: 'AUD', note: 'Checkup/clean (~A$250) + crown (~A$1,600)' },
      { store: 'Bupa / Pacific Smiles (AU)', region: 'au', tier: 'major', price: 1750, currency: 'AUD', note: 'Lower out-of-pocket if you hold AU Major Dental extras' },
    ],
    travelChecks: {
      warranty: 'Ask for written warranty on crowns (reputable Indian clinics offer 5–10 year lab warranties on branded Zirconia like 3M Lava / Ivoclar). Schedule early in your trip in case bite adjustments are needed.',
      compatibility: 'Request digital X-rays and treatment notes via email/WhatsApp so your Australian dentist has full continuity of care.',
      customs: 'Medical & dental services consumed in India are EXCLUDED from your ABF A$900 goods duty-free concession!',
      authenticity: 'Check Practo / Google reviews, verify MDS specialist credentials, and inspect autoclave sterilisation standards.',
    },
  },
  {
    id: 'tretinoin-cream',
    name: 'Tretinoin 0.05% / Azelaic Acid (Pharmacy)',
    keywords: ['tretinoin', 'retin-a', 'azelaic', 'aziderm', 'minoxidil', 'pharmacy', 'prescription', 'medicine', 'meds'],
    category: 'skincare',
    isService: false,
    auAud: 72,
    inInr: 220,
    globalAud: 48,
    quotes: [
      { store: 'Tata 1mg / Apollo Pharmacy (IN)', region: 'in', tier: 'major', price: 220, currency: 'INR', note: 'Menarini A-Ret / Retino-A 20g tube (local Rx)' },
      { store: 'Local Chemist (IN)', region: 'in', tier: 'local', price: 195, currency: 'INR', note: 'Widely stocked across Indian chemists' },
      { store: 'Chemist Warehouse (AU)', region: 'au', tier: 'major', price: 72, currency: 'AUD', note: 'Retrieve 0.05% 50g requires AU GP script' },
      { store: 'Online Cross-border Pharmacy (to AU)', region: 'global', tier: 'global', price: 48, currency: 'AUD', note: 'Still requires valid AU prescription for TGA' },
    ],
    travelChecks: {
      warranty: 'Check expiry dates (aim for 18+ months shelf life) and store away from heat during transit.',
      compatibility: 'Active ingredients are identical to Australian brands; tube sizes in India are typically 20g vs 50g in Australia.',
      customs: 'TGA Traveller’s Exemption: Prescription (Schedule 4) meds brought into Australia MUST be for personal use (max 3 months supply), in original packaging, with a doctor’s prescription/letter, and declared on your Incoming Passenger Card.',
      authenticity: 'Buy only from established chains (Apollo, Tata 1mg, Wellness Forever, MedPlus) and check batch/MRP stamps on the box.',
    },
  },
  {
    id: 'nike-running-shoes',
    name: 'Nike Pegasus 41 Running Shoes',
    keywords: ['nike', 'pegasus', 'shoes', 'sneakers', 'adidas', 'asics', 'running shoes', 'birkenstock'],
    category: 'clothing',
    isService: false,
    auAud: 165,
    inInr: 11895,
    globalAud: 175,
    quotes: [
      { store: 'The Iconic / Rebel Sport (AU)', region: 'au', tier: 'major', price: 165, currency: 'AUD', note: 'Frequent 20–30% AU seasonal sales' },
      { store: 'Amazon AU', region: 'au', tier: 'amazon', price: 159, currency: 'AUD', note: 'Free returns for sizing swaps' },
      { store: 'Myntra / Ajio (IN)', region: 'in', tier: 'major', price: 11895, currency: 'INR', note: 'MRP ₹11,895; drops to ~₹8,500 on sale' },
      { store: 'Local Brand Outlet (IN)', region: 'in', tier: 'local', price: 9500, currency: 'INR', note: 'Factory outlets in Delhi/Bengaluru/Mumbai' },
      { store: 'eBay AU / StockX (Global)', region: 'global', tier: 'global', price: 175, currency: 'AUD', note: 'Shipping adds A$25–35' },
    ],
    travelChecks: {
      warranty: 'AU retailers offer effortless 30-day size exchanges; international brand sneakers rarely save money in India outside major Myntra sales.',
      compatibility: 'India uses UK sizing (Australia uses US/UK depending on brand) — double-check the EU/CM size inside the tongue.',
      customs: 'Ensure shoes are completely free of soil/mud when returning to Australia (strict ABF biosecurity rules!).',
      authenticity: 'High replica risk in local Indian street markets; stick to Nike India, Myntra (Supercom Net seller), Ajio, or Australian chains.',
    },
  },
  {
    id: 'youtube-spotify-subs',
    name: 'YouTube Premium / Spotify Annual Plan',
    keywords: ['youtube', 'spotify', 'netflix', 'subscription', 'icloud', 'google one', 'apple one', 'sub'],
    category: 'services',
    isService: true,
    auAud: 204,
    inInr: 1490,
    globalAud: 204,
    quotes: [
      { store: 'India Regional Billing (Annual)', region: 'in', tier: 'major', price: 1490, currency: 'INR', note: 'Requires Indian payment method / local billing profile' },
      { store: 'Australia Standard Billing (Annual)', region: 'au', tier: 'major', price: 204, currency: 'AUD', note: 'A$16.99/mo billed to AU card' },
    ],
    travelChecks: {
      warranty: 'Digital subscriptions carry no physical warranty; check provider terms regarding country-of-residence verification.',
      compatibility: 'Note: Google/Apple/Spotify increasingly enforce local Indian payment methods (UPI/Indian card) and periodic country checks; AU accounts cannot simply switch without changing store country.',
      customs: 'Digital services are completely excluded from ABF A$900 physical goods customs limits.',
      authenticity: 'Always subscribe directly through the official platform — avoid grey-market shared family slots sold online.',
    },
  },
];

export const CATEGORY_DEFAULTS = {
  electronics: {
    auRatio: 1.0,
    inMultiplier: 1.04,
    globalMultiplier: 0.78,
    warranty: 'Most electronics carry regional warranties (Apple & select laptop brands are exceptions). Australia’s Consumer Law gives stronger multi-year statutory rights than India’s 1-year OEM cover.',
    compatibility: 'Both Australia and India run 230V / 50Hz power — no voltage transformer needed, just a cheap Type I ↔ Type C/D plug adapter. AliExpress ships to Australia only (restricted in India).',
    customs: 'Lithium batteries & power banks MUST go in cabin carry-on baggage. Electronics bought in India count toward your A$900 per-adult ABF duty-free limit.',
    authenticity: 'In India, prefer Amazon IN (Appario/Cocoblu), Flipkart Assured, Croma, or Reliance Digital and always collect a GST invoice with serial number.',
  },
  clothing: {
    auRatio: 1.0,
    inMultiplier: 0.45,
    globalMultiplier: 0.75,
    warranty: 'Inspect stitching, zippers, and shrinkage instructions before leaving the shop; exchanges across borders are impractical.',
    compatibility: 'Indian brands often run slimmer than Australian sizing (UK vs AU/US footwear). Allow 5–7 days for custom tailoring fittings.',
    customs: 'New apparel bought in India counts toward your ABF A$900 duty-free allowance. Keep tags/receipts handy and ensure footwear is spotless for biosecurity.',
    authenticity: 'For cotton, linen, silk, and leather, stick to trusted mills (Fabindia, Raymond, Linen Club, Good Earth) or verified Myntra/Ajio brand stores.',
  },
  skincare: {
    auRatio: 1.0,
    inMultiplier: 0.85,
    globalMultiplier: 1.05,
    warranty: 'Western OTC skincare (CeraVe, SPF50+, Cetaphil) is usually cheaper at Chemist Warehouse AU; Indian pharmacy generics & Ayurvedic brands are dramatically cheaper in India.',
    compatibility: 'Check active percentages and batch expiry dates. Watch for sun-sensitive actives if travelling in humid weather.',
    customs: 'Liquids/gels/creams over 100mL MUST go in checked luggage. Prescription meds require original boxes, max 3 months supply, and a doctor’s letter under TGA rules.',
    authenticity: 'Avoid unverified marketplace sellers for cosmetics — buy from Chemist Warehouse in AU or Nykaa / Apollo / Tata 1mg in India.',
  },
  services: {
    auRatio: 1.0,
    inMultiplier: 0.22,
    globalMultiplier: null,
    warranty: 'Services (dental, optometry, dermatology, tailoring) offer the biggest AU → IN savings (60–85%). Book early in your itinerary so follow-ups happen before your flight home.',
    compatibility: 'Bring existing Australian prescriptions, scans, or measurements (including PD for eyewear). AliExpress / overseas shipping does not apply to local services.',
    customs: 'Services consumed in India (dental, medical, spa, haircuts, digital subs) are EXCLUDED from Australia’s A$900 duty-free goods limit!',
    authenticity: 'Book accredited clinics and specialists via Practo, Google Maps reviews, or established chains (Lenskart, Titan Eye+, Clove Dental).',
  },
};

export const BUYING_GUIDES = [
  {
    id: 'channels',
    title: 'Amazon vs Local Shops vs AliExpress',
    tag: 'Strategy',
    bullets: [
      '<strong>Amazon IN & Flipkart:</strong> Best benchmark for branded goods in India. Bank card promos (HDFC/ICICI) often shave another 5–10% off — ask local family/friends or use zero-FX cards for regular pricing.',
      '<strong>Local Indian Shops & Markets:</strong> Big-box chains (Croma, Reliance Digital, Vijay Sales) will routinely price-match Amazon IN in-store. Specialist markets (Nehru Place Delhi, Lamington Road Mumbai, SP Road Bengaluru) can beat online by 5–12% on accessories, eyewear, and tailoring.',
      '<strong>AliExpress & Temu (Australia Only!):</strong> AliExpress is restricted from shipping to India. When it wins (chargers, cables, cases, hobby gear), order it to your Australian home address 2–3 weeks before or after your trip — orders under A$1,000 include 10% AU GST at checkout with zero extra customs drama.',
    ],
  },
  {
    id: 'electronics',
    title: 'Electronics, Apple & Chargers',
    tag: 'Tech',
    bullets: [
      '<strong>Buy in Australia + TRS:</strong> iPhones, MacBooks, iPads, Sony/Bose headphones, and Dyson gear are almost always cheaper in Australia because India levies 18% GST plus import tariffs.',
      '<strong>AU TRS 10% GST Refund:</strong> Spend A$300+ (single ABN, within 60 days of departure) and claim back 1/11th via the Tourist Refund Scheme app at the airport. <em>Watch out:</em> if you bring that item back to Australia, it counts toward your A$900 ABF re-entry allowance!',
      '<strong>Power & 5G:</strong> Both countries use 230V/50Hz — your laptop/phone chargers work natively with a simple Type I ↔ Type C/D plug adapter. Most unlocked AU/IN phones share key 5G bands (n78, n28).',
    ],
  },
  {
    id: 'services',
    title: 'Services, Eyewear & Dental (Biggest Wins)',
    tag: '60–85% Off',
    bullets: [
      '<strong>Prescription Glasses:</strong> Lenskart, Titan Eye+, and local opticians deliver high-index 1.67 anti-glare glasses for ₹2,500–₹6,000 (A$45–A$110) in 24–48 hours vs A$250–A$450 in Australia. Bring your PD measurement.',
      '<strong>Dental & Medical:</strong> Routine cleans, fillings, and Zirconia crowns at accredited metro clinics cost 70–85% less than uninsured AU dental fees — and services consumed in India don’t count toward your ABF A$900 limit.',
      '<strong>Bespoke Tailoring:</strong> Linen/cotton shirts (₹1,500–₹3,000) and tailored suits (₹14,000–₹25,000) offer unbeatable value. Start on Day 1–2 so you have time for two fittings.',
    ],
  },
  {
    id: 'clothing',
    title: 'Clothing, Footwear & Leather',
    tag: 'Apparel',
    bullets: [
      '<strong>Global Sneaker Brands:</strong> Nike, Adidas, New Balance, and Birkenstock are often cheaper during Australian sales (The Iconic, Rebel, Platypus) than Indian MRP.',
      '<strong>Indian Fabrics & Leather:</strong> Pure cotton, handloom linen, silk, ethnic wear, and custom leather goods are vastly better value in India (Fabindia, Raymond, Linen Club, Good Earth, local artisans).',
      '<strong>Biosecurity Tip:</strong> Clean any dust or mud off shoes worn in India before landing in Australia — ABF takes biosecurity declarations seriously.',
    ],
  },
  {
    id: 'skincare',
    title: 'Skincare, Pharmacy & Meds',
    tag: 'Health',
    bullets: [
      '<strong>Chemist Warehouse AU Wins:</strong> CeraVe, La Roche-Posay, Cetaphil, The Ordinary, and Australian TGA-tested SPF50+ sunscreens are cheaper and guaranteed authentic in Australia.',
      '<strong>Indian Pharmacy Gems:</strong> Prescription dermatology actives (tretinoin, azelaic acid, clindamycin) and generic medications cost 80–90% less at Apollo, Tata 1mg, or MedPlus.',
      '<strong>TGA Import Rules:</strong> Returning to Australia with Schedule 4 prescription meds? Keep them in original boxes, bring max 3 months supply + a doctor’s script/letter, and declare them on your Incoming Passenger Card.',
    ],
  },
  {
    id: 'customs',
    title: 'Customs, ABF A$900 Limit & Forex Cards',
    tag: 'Money',
    bullets: [
      '<strong>ABF A$900 Adult Concession:</strong> Each adult (18+) gets A$900 duty-free for general goods bought overseas (A$450 for under-18s). Families travelling together can pool allowances (e.g., 2 adults = A$1,800).',
      '<strong>The Cliff Warning:</strong> If your total general goods exceed A$900 (even by A$10), ABF charges duty + 10% GST on the <strong>entire value</strong>, not just the excess. Declare everything honestly — penalties are far steeper than GST.',
      '<strong>Zero-FX Cards:</strong> Use Wise, Up, Macquarie, or Ubank (0% international fee) instead of standard big-four bank cards (3% FX fee). Always choose to pay in <strong>INR</strong> on card terminals — never accept Dynamic Currency Conversion (DCC) in AUD.',
    ],
  },
];

export const DEFAULT_TRIP_ITEMS = [
  {
    id: 'starter-glasses',
    name: 'Prescription Glasses (1.67 Anti-Glare)',
    category: 'services',
    isService: false,
    auAud: 320,
    inInr: 3500,
    globalAud: 95,
    decision: 'in',
    bought: false,
    note: 'Lenskart or Titan Eye+ (bring PD)',
    createdAt: Date.now() - 3600000 * 3,
  },
  {
    id: 'starter-ugreen',
    name: 'UGREEN 100W GaN Charger',
    category: 'electronics',
    isService: false,
    auAud: 99,
    inInr: 5499,
    globalAud: 54,
    decision: 'global',
    bought: false,
    note: 'Order on AliExpress to AU address',
    createdAt: Date.now() - 3600000 * 2,
  },
  {
    id: 'starter-cerave',
    name: 'CeraVe Moisturising Cream 454g',
    category: 'skincare',
    isService: false,
    auAud: 24.99,
    inInr: 1799,
    globalAud: 34,
    decision: 'au',
    bought: true,
    note: 'Chemist Warehouse AU — check-in bag',
    createdAt: Date.now() - 3600000,
  },
];

export function detectCategory(query = '', selected = 'auto') {
  if (selected && selected !== 'auto') return selected;
  const q = String(query).toLowerCase();
  if (
    /(dental|dentist|crown|root canal|doctor|clinic|optom|glasses|eyeglasses|spectacles|lenskart|practo|spotify|youtube|netflix|subscription|icloud|haircut|laser|dermatol|checkup|consult)/.test(
      q
    )
  ) {
    return 'services';
  }
  if (
    /(cerave|cetaphil|sunscreen|spf|serum|retinol|tretinoin|azelaic|moisturi|cleanser|skincare|shampoo|minoxidil|vitamin|supplement|pharmacy|tablet|cream|lotion|nykaa|1mg|chemist|perfume|med)/.test(
      q
    )
  ) {
    return 'skincare';
  }
  if (
    /(suit|linen|shirt|dress|kurta|saree|jacket|jeans|shoe|sneaker|nike|adidas|asics|birkenstock|sandal|boot|tailor|leather|bag|wallet|myntra|ajio|iconic|cotton|silk|apparel)/.test(
      q
    )
  ) {
    return 'clothing';
  }
  return 'electronics';
}

export function findBenchmark(query = '') {
  const q = String(query).toLowerCase().trim();
  if (!q) return null;

  let best = null;
  let bestScore = 0;

  for (const item of BENCHMARKS) {
    let score = 0;
    const itemName = item.name.toLowerCase();
    if (itemName === q) score += 100;
    else if (itemName.includes(q) || q.includes(itemName)) score += 60;

    for (const kw of item.keywords) {
      if (q.includes(kw)) {
        score += kw.length >= 6 ? 25 : 14;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return bestScore >= 14 ? best : null;
}

const STORE_URL_BUILDERS = [
  { match: /amazon\s*au|amazon\.com\.au/i, build: (q) => `https://www.amazon.com.au/s?k=${encodeURIComponent(q)}` },
  { match: /amazon\s*(india|in)|amazon\.in/i, build: (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}` },
  { match: /amazon\s*us|amazon\.com/i, build: (q) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}` },
  { match: /jb\s*hi-?fi/i, build: (q) => `https://www.jbhifi.com.au/search?query=${encodeURIComponent(q)}` },
  { match: /officeworks/i, build: (q) => `https://www.officeworks.com.au/shop/officeworks/search?q=${encodeURIComponent(q)}` },
  { match: /chemist\s*warehouse/i, build: (q) => `https://www.chemistwarehouse.com.au/search?searchtext=${encodeURIComponent(q)}` },
  { match: /the\s*iconic/i, build: (q) => `https://www.theiconic.com.au/catalog/?q=${encodeURIComponent(q)}` },
  { match: /rebel\s*sport/i, build: (q) => `https://www.rebelsport.com.au/search?q=${encodeURIComponent(q)}` },
  { match: /myer/i, build: (q) => `https://www.myer.com.au/search?query=${encodeURIComponent(q)}` },
  { match: /staticice/i, build: (q) => `https://www.staticice.com.au/cgi-bin/search.cgi?q=${encodeURIComponent(q)}` },
  { match: /apple\s*(au|australia)/i, build: (q) => `https://www.apple.com/au/search/${encodeURIComponent(q)}` },
  { match: /apple\s*(in|india)/i, build: (q) => `https://www.apple.com/in/search/${encodeURIComponent(q)}` },
  { match: /specsavers/i, build: () => 'https://www.specsavers.com.au/glasses' },
  { match: /oscar\s*wylee/i, build: () => 'https://www.oscarwylee.com.au/glasses' },
  { match: /m\.?j\.?\s*bale|peter\s*jackson/i, build: (q) => `https://www.mjbale.com/search?q=${encodeURIComponent(q)}` },
  { match: /bupa|pacific\s*smiles/i, build: () => 'https://www.bupadental.com.au/' },
  { match: /flipkart/i, build: (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}` },
  { match: /croma/i, build: (q) => `https://www.croma.com/searchB?q=${encodeURIComponent(q)}%3Arelevance` },
  { match: /reliance\s*digital/i, build: (q) => `https://www.reliancedigital.in/search?q=${encodeURIComponent(q)}` },
  { match: /nykaa/i, build: (q) => `https://www.nykaa.com/search/result/?q=${encodeURIComponent(q)}` },
  { match: /1mg|tata\s*1mg/i, build: (q) => `https://www.1mg.com/search/all?name=${encodeURIComponent(q)}` },
  { match: /apollo/i, build: (q) => `https://www.apollopharmacy.in/search-medicines/${encodeURIComponent(q)}` },
  { match: /myntra/i, build: (q) => `https://www.myntra.com/${encodeURIComponent(q.toLowerCase().replace(/\s+/g, '-'))}` },
  { match: /ajio/i, build: (q) => `https://www.ajio.com/search/?text=${encodeURIComponent(q)}` },
  { match: /lenskart/i, build: (q) => `https://www.lenskart.com/search?q=${encodeURIComponent(q)}` },
  { match: /titan\s*eye/i, build: (q) => `https://www.titaneyeplus.com/catalogsearch/result/?q=${encodeURIComponent(q)}` },
  { match: /raymond/i, build: (q) => `https://www.myraymond.com/search?q=${encodeURIComponent(q)}` },
  { match: /linen\s*club/i, build: (q) => `https://www.linenclub.com/catalogsearch/result/?q=${encodeURIComponent(q)}` },
  { match: /clove\s*dental|sabka\s*dentist|dental\s*clinic/i, build: (q) => `https://www.practo.com/search/doctors?q=${encodeURIComponent(q || 'dentist')}` },
  { match: /practo/i, build: (q) => `https://www.practo.com/search/doctors?q=${encodeURIComponent(q)}` },
  { match: /blinkit/i, build: (q) => `https://blinkit.com/s/?q=${encodeURIComponent(q)}` },
  { match: /indiamart/i, build: (q) => `https://dir.indiamart.com/search.mp?ss=${encodeURIComponent(q)}` },
  { match: /aliexpress/i, build: (q) => `https://www.aliexpress.com/wholesale?SearchText=${encodeURIComponent(q)}` },
  { match: /temu/i, build: (q) => `https://www.temu.com/search_result.html?search_key=${encodeURIComponent(q)}` },
  { match: /ebay\s*au|ebay/i, build: (q) => `https://www.ebay.com.au/sch/i.html?_nkw=${encodeURIComponent(q)}` },
  { match: /iherb/i, build: (q) => `https://au.iherb.com/search?kw=${encodeURIComponent(q)}` },
  { match: /zenni/i, build: () => 'https://www.zennioptical.com/' },
  { match: /youtube|spotify/i, build: (q) => `https://www.google.com/search?q=${encodeURIComponent(q + ' price')}` },
];

export function resolveQuoteUrl(quote, query = '') {
  if (quote?.url && /^https?:\/\//i.test(String(quote.url).trim())) {
    return { url: String(quote.url).trim(), isDirect: true };
  }

  const store = String(quote?.store || '').trim();
  const cleanQuery = String(query || '').trim();

  for (const entry of STORE_URL_BUILDERS) {
    if (entry.match.test(store)) {
      return { url: entry.build(cleanQuery || store), isDirect: false };
    }
  }

  // Fallback: regional Google search targeting the exact store + product
  const regionSuffix = quote?.region === 'in' ? 'India' : quote?.region === 'au' ? 'Australia' : '';
  const searchTerms = [store, cleanQuery, regionSuffix].filter(Boolean).join(' ');
  const gl = quote?.region === 'in' ? 'in' : 'au';
  return {
    url: `https://www.google.com/search?q=${encodeURIComponent(searchTerms)}&gl=${gl}`,
    isDirect: false,
  };
}

