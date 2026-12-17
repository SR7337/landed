// public/js/app.js — Landed PWA Application Controller

import {
  BUYING_GUIDES,
  CATEGORIES,
  CATEGORY_DEFAULTS,
  DEFAULT_TRIP_ITEMS,
  SAMPLE_SEARCHES,
  STORE_LAUNCHERS,
  TIER_LABELS,
  detectCategory,
  resolveQuoteUrl,
} from './data.js?v=3';
import {
  extractFirstUrl,
  extractProductFromUrl,
  fetchLiveFx,
  isUrlInput,
  runBuiltinEngine,
  runGeminiEngine,
  runShoppingEngine,
} from './engines.js?v=3';

const STORAGE_KEYS = {
  SETTINGS: 'landed_settings_v1',
  TRIP: 'landed_trip_items_v1',
  FX_CACHE: 'landed_fx_cache_v1',
};

const DEFAULT_SETTINGS = {
  theme: 'auto', // 'light' | 'dark' | 'auto'
  cardFeePct: 0,
  manualFx: null,
  adults: 1,
  geminiKey: '',
  shoppingProvider: 'serper',
  shoppingKey: '',
};

const TRIP_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'in', label: 'Buy in India' },
  { id: 'au', label: 'Buy in AU' },
  { id: 'global', label: 'AliExpress / Global' },
  { id: 'deciding', label: 'Deciding' },
];

// =========================================================================
// STATE
// =========================================================================
const state = {
  activeTab: 'compare',
  settings: loadJson(STORAGE_KEYS.SETTINGS, { ...DEFAULT_SETTINGS }),
  fx: loadJson(STORAGE_KEYS.FX_CACHE, {
    audToInr: 55.5,
    source: 'Connecting…',
    updatedAt: '',
    fallback: false,
  }),
  tripItems: loadTripItems(),
  tripFilter: 'all',

  // Compare workspace state
  query: 'UGREEN 100W GaN Charger',
  displayName: 'UGREEN Nexode 100W GaN Charger',
  selectedCategory: 'auto',
  detectedCategory: 'electronics',
  isService: false,
  prices: {
    auAud: 99,
    inInr: 5499,
    globalAud: 54,
  },
  priceLinks: {
    au: null,
    in: null,
    global: null,
  },
  priceSourceLabel: 'Est. Benchmark',
  priceSourceKind: 'est', // 'est' | 'live' | 'custom'
  useTrs: false,
  quotes: [],
  tierFilter: 'all',
  travelChecks: { ...CATEGORY_DEFAULTS.electronics },
  groundedSources: [],
  extractWarnings: [],
  engineStatus: {
    e1: 'idle',
    e2: 'idle',
    e3: 'idle',
  },
  deferredInstallPrompt: null,
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function loadTripItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRIP);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_TRIP_ITEMS.map((item) => ({ ...item }));
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
  } catch {
    // ignore storage quota errors
  }
}

function saveTripItems() {
  try {
    localStorage.setItem(STORAGE_KEYS.TRIP, JSON.stringify(state.tripItems));
  } catch {
    // ignore
  }
}

// =========================================================================
// MATH & FORMATTING HELPERS
// =========================================================================
function getEffectiveFx() {
  const manual = Number(state.settings.manualFx);
  if (Number.isFinite(manual) && manual > 0) return manual;
  const live = Number(state.fx.audToInr);
  return Number.isFinite(live) && live > 0 ? live : 55.5;
}

function inrToLandedAud(inr) {
  const num = Number(inr);
  if (!Number.isFinite(num) || num <= 0) return null;
  const fx = getEffectiveFx();
  const feeMult = 1 + (Number(state.settings.cardFeePct) || 0) / 100;
  return (num / fx) * feeMult;
}

function getEffectiveAuAud(rawAu = state.prices.auAud, applyTrs = state.useTrs) {
  const num = Number(rawAu);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (applyTrs && num >= 300) {
    // Australian TRS refunds 1/11th of the GST-inclusive purchase price
    return num - num / 11;
  }
  return num;
}

function fmtAud(val) {
  if (val == null || !Number.isFinite(Number(val))) return '—';
  const n = Number(val);
  return `A$${n.toLocaleString('en-AU', {
    minimumFractionDigits: n < 100 && n % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: n < 100 ? 2 : 0,
  })}`;
}

function fmtAudExact(val) {
  if (val == null || !Number.isFinite(Number(val))) return '—';
  return `A$${Number(val).toLocaleString('en-AU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function fmtInr(val) {
  if (val == null || !Number.isFinite(Number(val))) return '—';
  return `₹${Math.round(Number(val)).toLocaleString('en-IN')}`;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove('show'), 2600);
}

// =========================================================================
// THEME & NAVIGATION
// =========================================================================
function applyTheme() {
  const pref = state.settings.theme || 'auto';
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const isDark = pref === 'dark' || (pref === 'auto' && prefersDark);
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');

  const moon = document.getElementById('theme-icon-moon');
  const sun = document.getElementById('theme-icon-sun');
  if (moon && sun) {
    moon.classList.toggle('hidden', isDark);
    sun.classList.toggle('hidden', !isDark);
  }
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `tab-${tabName}`);
  });
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });

  if (tabName === 'trip') renderTripTab();
  if (tabName === 'guide') renderConverter();
  if (tabName === 'engines') renderEnginesTab();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// =========================================================================
// COMPARE TAB RENDERING
// =========================================================================
function computeComparison() {
  const auRaw = Number(state.prices.auAud) > 0 ? Number(state.prices.auAud) : null;
  const auEff = getEffectiveAuAud(auRaw, state.useTrs);
  const trsSaving = state.useTrs && auRaw && auRaw >= 300 ? auRaw / 11 : 0;

  const inRaw = Number(state.prices.inInr) > 0 ? Number(state.prices.inInr) : null;
  const inLanded = inRaw ? inrToLandedAud(inRaw) : null;

  const globalAud = Number(state.prices.globalAud) > 0 ? Number(state.prices.globalAud) : null;

  const options = [];
  if (auEff != null) options.push({ key: 'au', label: 'Buy in Australia', landedAud: auEff });
  if (inLanded != null) options.push({ key: 'in', label: 'Buy in India', landedAud: inLanded });
  if (globalAud != null) options.push({ key: 'global', label: 'Order Global / AliExpress', landedAud: globalAud });

  options.sort((a, b) => a.landedAud - b.landedAud);

  const winner = options[0] || null;
  const runnerUp = options[1] || null;
  const auOption = options.find((o) => o.key === 'au') || null;

  // Calculate savings vs AU retail if winner isn't AU, otherwise vs runner-up
  const compareTarget =
    winner && winner.key !== 'au' && auOption ? auOption : runnerUp;
  const saveAud =
    winner && compareTarget ? Math.max(0, compareTarget.landedAud - winner.landedAud) : 0;
  const savePct =
    winner && compareTarget && compareTarget.landedAud > 0
      ? Math.round((saveAud / compareTarget.landedAud) * 100)
      : 0;
  const saveInr = saveAud * getEffectiveFx();

  return {
    auRaw,
    auEff,
    trsSaving,
    inRaw,
    inLanded,
    globalAud,
    options,
    winner,
    runnerUp,
    compareTarget,
    saveAud,
    saveInr,
    savePct,
  };
}

function findMatchedLinkForRegion(region, currentPrice) {
  const query = state.query || state.displayName || '';
  const explicit = state.priceLinks?.[region];
  if (explicit && explicit.url && (currentPrice == null || Math.abs((explicit.price || 0) - currentPrice) < 0.5)) {
    return explicit;
  }

  const regionalQuotes = state.quotes.filter((q) => q.region === region && Number(q.price) > 0);
  if (regionalQuotes.length > 0) {
    // Prefer exact price match first, then lowest landed price in that region
    let match =
      currentPrice != null
        ? regionalQuotes.find((q) => Math.abs(Number(q.price) - Number(currentPrice)) < 0.5)
        : null;
    if (!match) {
      match = [...regionalQuotes].sort((a, b) => getQuoteLandedAud(a) - getQuoteLandedAud(b))[0];
    }
    if (match) {
      const resolved = resolveQuoteUrl(match, query);
      return {
        store: match.store,
        url: resolved.url,
        isDirect: resolved.isDirect,
        price: Number(match.price),
      };
    }
  }

  // Fallback to top regional store launcher when user entered a manual price without quotes
  if (currentPrice != null && query) {
    const fallbackStore = STORE_LAUNCHERS[region]?.[0];
    if (fallbackStore) {
      return {
        store: fallbackStore.name,
        url: fallbackStore.url(query),
        isDirect: false,
        price: currentPrice,
      };
    }
  }
  return null;
}

function renderVerdictAndPrices() {
  const c = computeComparison();
  const fx = getEffectiveFx();
  const feePct = Number(state.settings.cardFeePct) || 0;

  const regionLinks = {
    au: findMatchedLinkForRegion('au', c.auRaw),
    in: findMatchedLinkForRegion('in', c.inRaw),
    global: findMatchedLinkForRegion('global', c.globalAud),
  };

  // Verdict card
  const vCard = document.getElementById('verdict-card');
  const vKicker = document.getElementById('verdict-kicker');
  const vProduct = document.getElementById('verdict-product');
  const vPctBox = document.getElementById('verdict-pct-box');
  const vPctNum = document.getElementById('verdict-pct-num');
  const vSavings = document.getElementById('verdict-savings');

  vCard.classList.remove('winner-in', 'winner-au', 'winner-global');
  vProduct.textContent = state.displayName || state.query || 'Enter a product to compare';

  if (c.winner) {
    vCard.classList.add(`winner-${c.winner.key}`);
    vKicker.textContent = c.winner.label;
    const winLink = regionLinks[c.winner.key];
    const winPriceHtml = winLink?.url
      ? `<a class="verdict-price-link mono" href="${escapeHtml(winLink.url)}" target="_blank" rel="noopener noreferrer" title="Open ${escapeHtml(winLink.store)}">${fmtAud(c.winner.landedAud)} ↗</a>`
      : `<strong class="mono">${fmtAud(c.winner.landedAud)}</strong>`;

    if (c.compareTarget && c.saveAud >= 0.5) {
      vPctBox.classList.remove('hidden');
      vPctNum.textContent = `${c.savePct}%`;
      const vsLabel =
        c.compareTarget.key === 'au'
          ? 'Australia'
          : c.compareTarget.key === 'in'
            ? 'India'
            : 'Global';
      vSavings.innerHTML = `Cheapest landed at ${winPriceHtml} — saves <strong class="mono">${fmtAud(c.saveAud)}</strong> (<span class="mono">${fmtInr(c.saveInr)}</span>) vs ${vsLabel}.`;
    } else if (c.compareTarget) {
      vPctBox.classList.add('hidden');
      vSavings.innerHTML = `Essentially tied around ${winPriceHtml} — pick based on warranty &amp; luggage space below.`;
    } else {
      vPctBox.classList.add('hidden');
      vSavings.innerHTML = `Add a second region’s price below (or use 1-tap launchers) to calculate exact AU ↔ IN savings.`;
    }
  } else {
    vKicker.textContent = 'Ready to Compare';
    vPctBox.classList.add('hidden');
    vSavings.textContent =
      'No built-in benchmark for this exact item — use the 1-tap store launchers below, tap + Add Quote, or enable Gemini / Google Shopping in the Engines tab.';
  }

  // Price source badge
  const srcBadge = document.getElementById('price-source-badge');
  srcBadge.textContent = state.priceSourceLabel;
  srcBadge.className = `pill-tag ${state.priceSourceKind === 'live' ? 'live' : state.priceSourceKind === 'est' ? 'est' : ''}`;

  // Update inputs only if not actively focused (prevents cursor jumping while typing)
  const inAu = document.getElementById('input-au');
  const inIn = document.getElementById('input-in');
  const inGl = document.getElementById('input-global');
  if (document.activeElement !== inAu) inAu.value = c.auRaw ?? '';
  if (document.activeElement !== inIn) inIn.value = c.inRaw ?? '';
  if (document.activeElement !== inGl) inGl.value = c.globalAud ?? '';

  // Sub-lines & winner highlights
  const subAu = document.getElementById('sub-au');
  if (c.auRaw) {
    if (c.trsSaving > 0) {
      subAu.innerHTML = `Effective <strong class="mono">${fmtAud(c.auEff)}</strong> after −<span class="mono">${fmtAud(c.trsSaving)}</span> TRS`;
    } else {
      subAu.innerHTML = `Approx. <span class="mono">${fmtInr(c.auRaw * fx)}</span> · Full AU ACL warranty`;
    }
  } else {
    subAu.textContent = 'Enter AU retail price (AUD)';
  }

  const subIn = document.getElementById('sub-in');
  if (c.inLanded) {
    subIn.innerHTML = `Landed <strong class="mono">${fmtAudExact(c.inLanded)}</strong> (${feePct}% FX fee · ₹${fx.toFixed(1)}/A$)`;
  } else {
    subIn.textContent = `Converted at A$1 = ₹${fx.toFixed(1)} (+${feePct}% fee)`;
  }

  const subGlobal = document.getElementById('sub-global');
  if (c.globalAud) {
    subGlobal.innerHTML = `Approx. <span class="mono">${fmtInr(c.globalAud * fx)}</span> · Ships to AU only`;
  } else {
    subGlobal.textContent = state.isService
      ? 'Not applicable for in-person services'
      : 'AliExpress / Temu / eBay to AU address';
  }

  ['au', 'in', 'global'].forEach((region) => {
    const isWin = c.winner?.key === region;
    document.getElementById(`card-${region}`)?.classList.toggle('is-winner', isWin);
    document.getElementById(`badge-${region}-best`)?.classList.toggle('hidden', !isWin);

    const linkEl = document.getElementById(`link-${region}`);
    const match = regionLinks[region];
    if (linkEl) {
      if (match?.url) {
        linkEl.href = match.url;
        linkEl.textContent = `${match.store} ↗`;
        linkEl.title = `Open ${match.store} in a new tab`;
        linkEl.classList.remove('hidden');
      } else {
        linkEl.classList.add('hidden');
      }
    }
  });

  // TRS eligibility pill
  const trsToggle = document.getElementById('trs-toggle');
  const trsBadge = document.getElementById('trs-elig-badge');
  const trsDesc = document.getElementById('trs-desc');
  trsToggle.checked = state.useTrs;
  if (c.auRaw && c.auRaw >= 300) {
    trsBadge.textContent = `Eligible (−${fmtAud(c.auRaw / 11)})`;
    trsBadge.className = 'pill-tag best';
    trsDesc.textContent = state.useTrs
      ? '1/11th GST refund applied to AU price. Remember: re-entering AU counts toward A$900 ABF limit.'
      : 'Purchase ≥ A$300 qualifies for 1/11th GST refund at AU airport TRS desk.';
  } else {
    trsBadge.textContent = 'Needs ≥ A$300';
    trsBadge.className = 'pill-tag';
    trsDesc.textContent = 'TRS requires A$300+ (single ABN) bought within 60 days before leaving Australia.';
  }

  renderTravelChecks();
}

function getQuoteLandedAud(quote) {
  if (quote.region === 'in' || quote.currency === 'INR') {
    return inrToLandedAud(quote.price) || 0;
  }
  return Number(quote.price) || 0;
}

function renderTierFilterChips() {
  const container = document.getElementById('tier-filter-chips');
  if (!container) return;
  container.innerHTML = Object.entries(TIER_LABELS)
    .map(
      ([id, label]) =>
        `<button type="button" class="chip ${state.tierFilter === id ? 'active' : ''}" data-tier="${id}" role="tab" aria-selected="${state.tierFilter === id}">${escapeHtml(label)}</button>`
    )
    .join('');
}

function renderLeaderboard() {
  renderTierFilterChips();
  const listEl = document.getElementById('leaderboard-list');
  if (!listEl) return;

  const filtered = state.quotes
    .map((q) => ({ ...q, landedAud: getQuoteLandedAud(q) }))
    .filter((q) => q.landedAud > 0)
    .filter((q) => state.tierFilter === 'all' || q.tier === state.tierFilter)
    .sort((a, b) => a.landedAud - b.landedAud);

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="empty-state">No quotes in <strong>${escapeHtml(TIER_LABELS[state.tierFilter] || 'this filter')}</strong> yet. Tap <strong>+ Add Quote</strong> to add a local shop or AliExpress price, or switch filter.</div>`;
    return;
  }

  const tierShort = {
    amazon: 'Amazon',
    major: 'Major Chain',
    local: 'Local Shop',
    global: 'Global',
  };
  const sourceBadgeMap = {
    benchmark: 'Est.',
    gemini: 'Gemini Live',
    shopping: 'Shopping',
    custom: 'My Quote',
    link: 'Pasted Link',
  };

  const activeQuery = state.query || state.displayName || '';

  listEl.innerHTML = filtered
    .map((q, idx) => {
      const regionLabel = q.region === 'au' ? 'AU' : q.region === 'in' ? 'IN' : 'Global';
      const nativeStr =
        q.region === 'in' || q.currency === 'INR' ? fmtInr(q.price) : fmtAud(q.price);
      const resolved = resolveQuoteUrl(q, activeQuery);
      const safeHref = escapeHtml(resolved.url);
      const storeLink = `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${escapeHtml(q.store)} ↗</a>`;

      return `
        <div class="quote-row ${idx === 0 ? 'rank-1' : ''}">
          <div class="quote-left">
            <span class="rank-num">#${idx + 1}</span>
            <div class="quote-info">
              <div class="quote-store">${storeLink}</div>
              <div class="quote-badges">
                <span class="region-badge ${q.region}">${regionLabel}</span>
                <span class="tier-badge">${tierShort[q.tier] || q.tier}</span>
                <span class="tier-badge">${sourceBadgeMap[q.source] || 'Quote'}</span>
                ${resolved.isDirect ? '<span class="pill-tag live">Direct Link</span>' : ''}
              </div>
              ${q.note ? `<div class="quote-note">${escapeHtml(q.note)}</div>` : ''}
            </div>
          </div>
          <div class="quote-right">
            <a class="quote-price-link" href="${safeHref}" target="_blank" rel="noopener noreferrer" title="Open ${escapeHtml(q.store)} listing">
              <span class="quote-landed">${fmtAud(q.landedAud)} <span class="quote-price-arrow" aria-hidden="true">↗</span></span>
              <span class="quote-native">${nativeStr}</span>
            </a>
            <button type="button" class="use-price-btn" data-use-quote="${escapeHtml(q.id)}">Use price</button>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderStoreLaunchers() {
  const grid = document.getElementById('store-launchers-grid');
  const sub = document.getElementById('launchers-sub');
  if (!grid) return;

  const q = state.query.trim() || state.displayName || 'Sony WH-1000XM5';
  if (sub) sub.textContent = `Instant live search for “${q.slice(0, 44)}${q.length > 44 ? '…' : ''}”`;

  const cols = [
    { key: 'au', title: '🇦🇺 Australia', items: STORE_LAUNCHERS.au },
    { key: 'in', title: '🇮🇳 India', items: STORE_LAUNCHERS.in },
    { key: 'global', title: '🌐 Global', items: STORE_LAUNCHERS.global },
  ];

  grid.innerHTML = cols
    .map(
      (col) => `
      <div class="launcher-col">
        <div class="launcher-col-head ${col.key}">${col.title}</div>
        ${col.items
          .map(
            (store) => `
            <a class="launcher-link" href="${escapeHtml(store.url(q))}" target="_blank" rel="noopener noreferrer" title="Search ${escapeHtml(store.name)}">
              <span>${escapeHtml(store.name)}</span>
              <span class="launcher-arrow" aria-hidden="true">↗</span>
            </a>
          `
          )
          .join('')}
      </div>
    `
    )
    .join('');
}

function computeAbfMetrics() {
  const adults = Math.min(4, Math.max(1, Number(state.settings.adults) || 1));
  const limitAud = adults * 900;
  let usedAud = 0;
  let excludedServiceCount = 0;
  let excludedGlobalCount = 0;

  for (const item of state.tripItems) {
    if (item.decision === 'in') {
      if (item.isService) {
        excludedServiceCount += 1;
      } else {
        usedAud += inrToLandedAud(item.inInr) || 0;
      }
    } else if (item.decision === 'global') {
      excludedGlobalCount += 1;
    }
  }

  return {
    adults,
    limitAud,
    usedAud,
    remainingAud: Math.max(0, limitAud - usedAud),
    overAud: Math.max(0, usedAud - limitAud),
    pct: Math.min(100, Math.round((usedAud / limitAud) * 100)),
    excludedServiceCount,
    excludedGlobalCount,
  };
}

function renderTravelChecks() {
  const grid = document.getElementById('travel-checks-grid');
  if (!grid) return;

  const abf = computeAbfMetrics();
  const currentInAud = !state.isService && state.prices.inInr ? inrToLandedAud(state.prices.inInr) || 0 : 0;
  const projectedAud = abf.usedAud + currentInAud;
  const wouldExceed = !state.isService && currentInAud > 0 && projectedAud > abf.limitAud;

  const customsPreviewHtml = state.isService
    ? `<div class="customs-mini-preview">Service consumed in India — <strong>A$0</strong> toward ABF A$${abf.limitAud.toLocaleString()} limit.</div>`
    : `<div class="customs-mini-preview ${wouldExceed ? 'over' : ''}">
         ABF Preview: ${fmtAud(abf.usedAud)} in Trip List${currentInAud > 0 ? ` + ${fmtAud(currentInAud)} here = <strong>${fmtAud(projectedAud)} / A$${abf.limitAud.toLocaleString()}</strong>` : ` / A$${abf.limitAud.toLocaleString()}`}
       </div>`;

  const tiles = [
    {
      title: 'Warranty',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
      body: state.travelChecks.warranty,
    },
    {
      title: 'Compatibility & Shipping',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
      body: state.travelChecks.compatibility,
    },
    {
      title: 'Customs & Luggage',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
      body: state.travelChecks.customs,
      extra: customsPreviewHtml,
    },
    {
      title: 'Authenticity',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
      body: state.travelChecks.authenticity,
    },
  ];

  grid.innerHTML = tiles
    .map(
      (t) => `
      <div class="check-tile">
        <div class="check-head">
          <span class="check-icon">${t.icon}</span>
          <span>${t.title}</span>
        </div>
        <p class="check-body">${escapeHtml(t.body)}</p>
        ${t.extra || ''}
      </div>
    `
    )
    .join('');

  const srcWrap = document.getElementById('grounded-sources-wrap');
  const srcList = document.getElementById('grounded-sources-list');
  if (state.groundedSources.length > 0) {
    srcWrap.classList.remove('hidden');
    srcList.innerHTML = state.groundedSources
      .map(
        (s) =>
          `<a class="source-pill" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.title)} ↗</a>`
      )
      .join('');
  } else {
    srcWrap.classList.add('hidden');
  }
}

function renderEngineStatusStrip() {
  const el = document.getElementById('engine-status-strip');
  if (!el) return;

  const badges = [];
  const makeBadge = (label, status) => {
    if (status === 'idle') return '';
    const icon = status === 'running' ? '<span class="spinner"></span>' : status === 'done' ? '✓' : '!';
    return `<span class="engine-badge ${status}">${icon} ${escapeHtml(label)}</span>`;
  };

  badges.push(makeBadge('Engine 1 · Built-in', state.engineStatus.e1));
  if (state.settings.geminiKey) {
    badges.push(makeBadge('Engine 2 · Gemini Search', state.engineStatus.e2));
  }
  if (state.settings.shoppingKey) {
    const pName = state.settings.shoppingProvider === 'serpapi' ? 'SerpApi' : 'Serper';
    badges.push(makeBadge(`Engine 3 · Shopping (${pName})`, state.engineStatus.e3));
  }

  const html = badges.filter(Boolean).join('');
  el.innerHTML = html;
  el.classList.toggle('hidden', !html);
}

// =========================================================================
// RUN ALL ENABLED COMPARISON ENGINES
// =========================================================================
async function executeComparison(rawInput) {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    showToast('Enter a product name or paste a store link');
    return;
  }

  state.groundedSources = [];
  state.extractWarnings = [];
  state.tierFilter = 'all';
  state.priceLinks = { au: null, in: null, global: null };

  const noticeEl = document.getElementById('extract-notice');
  noticeEl.classList.add('hidden');

  let searchQuery = trimmed;
  let extracted = null;

  // Step 1: If URL (or text containing a URL), extract via Engine 1
  const detectedUrl = isUrlInput(trimmed) ? trimmed : extractFirstUrl(trimmed);
  if (detectedUrl) {
    state.engineStatus = { e1: 'running', e2: 'idle', e3: 'idle' };
    renderEngineStatusStrip();
    extracted = await extractProductFromUrl(detectedUrl);
    if (extracted?.ok) {
      searchQuery = extracted.cleanQuery || extracted.title || trimmed;
      if (extracted.warnings?.length) {
        state.extractWarnings = extracted.warnings;
        noticeEl.textContent = `${extracted.storeName}: ${extracted.warnings[0]}`;
        noticeEl.classList.remove('hidden');
      } else {
        noticeEl.textContent = `Parsed from ${extracted.storeName} (${extracted.method}): ${extracted.title}`;
        noticeEl.classList.remove('hidden');
      }
    }
  }

  state.query = searchQuery;

  // Step 2: Engine 1 Built-in Benchmark (immediate, zero-latency)
  const fx = getEffectiveFx();
  const builtin = runBuiltinEngine(searchQuery, state.selectedCategory, fx, extracted);
  state.displayName = extracted?.title && !builtin.matchedBenchmark ? extracted.title : builtin.normalizedName;
  state.detectedCategory = builtin.category;
  state.isService = builtin.isService;
  state.prices = { ...builtin.prices };
  state.quotes = [...builtin.quotes];
  state.travelChecks = { ...builtin.travelChecks };
  state.priceSourceLabel = extracted?.price
    ? `Link + ${builtin.matchedBenchmark ? 'Benchmark' : 'Manual'}`
    : builtin.matchedBenchmark
      ? 'Est. Benchmark'
      : 'Manual / Launchers';
  state.priceSourceKind = extracted?.price ? 'live' : 'est';
  state.engineStatus.e1 = 'done';

  // Auto-toggle TRS off if below $300
  if (!state.prices.auAud || state.prices.auAud < 300) {
    state.useTrs = false;
  }

  // Launch Engine 2 & Engine 3 concurrently if API keys are saved
  const hasGemini = Boolean(state.settings.geminiKey?.trim());
  const hasShopping = Boolean(state.settings.shoppingKey?.trim());
  state.engineStatus.e2 = hasGemini ? 'running' : 'idle';
  state.engineStatus.e3 = hasShopping ? 'running' : 'idle';

  renderEngineStatusStrip();
  renderVerdictAndPrices();
  renderLeaderboard();
  renderStoreLaunchers();

  const tasks = [];

  if (hasGemini) {
    tasks.push(
      runGeminiEngine({
        query: searchQuery,
        category: state.selectedCategory,
        audToInr: fx,
        apiKey: state.settings.geminiKey.trim(),
        extractedContext: extracted,
      }).then((res) => {
        if (res?.ok && res.data) {
          const g = res.data;
          if (g.normalizedName) state.displayName = g.normalizedName;
          if (g.detectedCategory && state.selectedCategory === 'auto') {
            state.detectedCategory = g.detectedCategory;
          }
          if (typeof g.isService === 'boolean') state.isService = g.isService;
          if (g.prices) {
            if (Number(g.prices.auAud) > 0 && !(extracted?.region === 'au' && extracted?.price)) {
              state.prices.auAud = Number(g.prices.auAud);
            }
            if (Number(g.prices.inInr) > 0 && !(extracted?.region === 'in' && extracted?.price)) {
              state.prices.inInr = Math.round(Number(g.prices.inInr));
            }
            if (Number(g.prices.globalAud) > 0 && !(extracted?.region === 'global' && extracted?.price)) {
              state.prices.globalAud = Number(g.prices.globalAud);
            }
          }
          if (Array.isArray(g.quotes) && g.quotes.length > 0) {
            // Replace estimate benchmarks with live Gemini quotes while preserving link & custom quotes
            const preserved = state.quotes.filter((q) => q.source !== 'benchmark');
            const liveQuotes = g.quotes
              .filter((q) => Number(q.price) > 0)
              .map((q, i) => ({
                id: `gem-${i}-${Date.now()}`,
                store: q.store || 'Retailer',
                region: ['au', 'in', 'global'].includes(q.region) ? q.region : 'au',
                tier: ['amazon', 'major', 'local', 'global'].includes(q.tier) ? q.tier : 'major',
                price: Number(q.price),
                currency: q.currency || (q.region === 'in' ? 'INR' : 'AUD'),
                note: q.note || 'Gemini live search',
                url: q.url || '',
                source: 'gemini',
              }));
            state.quotes = [...preserved, ...liveQuotes];
          }
          if (g.travelChecks) {
            state.travelChecks = {
              warranty: g.travelChecks.warranty || state.travelChecks.warranty,
              compatibility: g.travelChecks.compatibility || state.travelChecks.compatibility,
              customs: g.travelChecks.customs || state.travelChecks.customs,
              authenticity: g.travelChecks.authenticity || state.travelChecks.authenticity,
            };
          }
          if (Array.isArray(res.sources)) {
            state.groundedSources = res.sources;
          }
          state.priceSourceLabel = 'Gemini Live';
          state.priceSourceKind = 'live';
          state.engineStatus.e2 = 'done';
        } else {
          state.engineStatus.e2 = 'warn';
          if (res?.error) showToast(`Gemini: ${res.error}`);
        }
        renderEngineStatusStrip();
        renderVerdictAndPrices();
        renderLeaderboard();
      })
    );
  }

  if (hasShopping) {
    tasks.push(
      runShoppingEngine({
        query: searchQuery,
        provider: state.settings.shoppingProvider,
        apiKey: state.settings.shoppingKey.trim(),
        audToInr: fx,
      }).then((res) => {
        if (res?.ok && Array.isArray(res.quotes) && res.quotes.length > 0) {
          const newQuotes = res.quotes.map((q, idx) => ({
            ...q,
            id: q.id || `shop-${idx}-${Date.now()}`,
            source: 'shopping',
          }));
          // Fill any missing regional prices from lowest Shopping quote
          const lowestFor = (reg) =>
            newQuotes.filter((q) => q.region === reg).sort((a, b) => a.price - b.price)[0];
          if (!state.prices.auAud && lowestFor('au')) state.prices.auAud = lowestFor('au').price;
          if (!state.prices.inInr && lowestFor('in')) state.prices.inInr = Math.round(lowestFor('in').price);
          if (!state.prices.globalAud && lowestFor('global')) state.prices.globalAud = lowestFor('global').price;

          const nonBench = state.quotes.filter((q) => q.source !== 'benchmark');
          state.quotes = [...nonBench, ...newQuotes];
          if (state.priceSourceKind !== 'live') {
            state.priceSourceLabel = 'Google Shopping';
            state.priceSourceKind = 'live';
          }
          state.engineStatus.e3 = 'done';
        } else {
          state.engineStatus.e3 = 'warn';
          if (res?.error) showToast(`Shopping: ${res.error}`);
        }
        renderEngineStatusStrip();
        renderVerdictAndPrices();
        renderLeaderboard();
      })
    );
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

// =========================================================================
// TRIP LIST TAB RENDERING
// =========================================================================
function updateNavBadges() {
  const badge = document.getElementById('nav-trip-badge');
  const count = state.tripItems.length;
  if (badge) {
    badge.textContent = String(count);
    badge.classList.toggle('hidden', count === 0);
  }
  const dot = document.getElementById('nav-engines-dot');
  if (dot) {
    const activeExtras = Boolean(state.settings.geminiKey || state.settings.shoppingKey);
    dot.style.background = activeExtras ? 'var(--ok)' : 'var(--terracotta)';
  }
}

function renderTripTab() {
  const abf = computeAbfMetrics();

  // Adults stepper
  document.querySelectorAll('#trip-adults-stepper .adult-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.adults) === abf.adults);
  });

  // ABF Bar
  document.getElementById('abf-used-val').textContent = fmtAud(abf.usedAud);
  document.getElementById('abf-limit-val').textContent = `of A$${abf.limitAud.toLocaleString()} limit (${abf.adults} adult${abf.adults > 1 ? 's' : ''})`;

  const fill = document.getElementById('abf-progress-fill');
  fill.style.width = `${abf.pct}%`;
  fill.classList.remove('warn', 'danger');
  if (abf.overAud > 0) fill.classList.add('danger');
  else if (abf.pct >= 75) fill.classList.add('warn');

  const bar = document.getElementById('abf-progress-bar');
  bar.setAttribute('aria-valuenow', String(abf.pct));

  const exclNotes = [];
  if (abf.excludedServiceCount > 0) {
    exclNotes.push(`${abf.excludedServiceCount} India service${abf.excludedServiceCount > 1 ? 's' : ''} excluded`);
  }
  if (abf.excludedGlobalCount > 0) {
    exclNotes.push(`${abf.excludedGlobalCount} AliExpress/Global order${abf.excludedGlobalCount > 1 ? 's' : ''} shipped to AU excluded`);
  }
  document.getElementById('abf-note').textContent =
    `${fmtAud(abf.remainingAud)} remaining duty-free headroom.` +
    (exclNotes.length ? ` (${exclNotes.join(' · ')})` : ' Services consumed in India & AliExpress orders shipped to AU are excluded.');

  const warnEl = document.getElementById('abf-warning');
  if (abf.overAud > 0) {
    warnEl.classList.remove('hidden');
    warnEl.textContent = `Over ABF concession by ${fmtAud(abf.overAud)}! Exceeding A$${abf.limitAud.toLocaleString()} means duty + 10% GST applies on the ENTIRE ${fmtAud(abf.usedAud)} general goods total when landing back in Australia.`;
  } else {
    warnEl.classList.add('hidden');
  }

  // KPIs
  let totalSavings = 0;
  let indiaSpendAud = 0;
  let indiaSpendInr = 0;
  let auOnlineSpendAud = 0;

  for (const item of state.tripItems) {
    const au = Number(item.auAud) || 0;
    const inInr = Number(item.inInr) || 0;
    const inAud = inrToLandedAud(inInr) || 0;
    const gl = Number(item.globalAud) || 0;

    if (item.decision === 'in') {
      indiaSpendAud += inAud;
      indiaSpendInr += inInr;
      if (au > 0 && inAud > 0) totalSavings += Math.max(0, au - inAud);
    } else if (item.decision === 'global') {
      auOnlineSpendAud += gl;
      if (au > 0 && gl > 0) totalSavings += Math.max(0, au - gl);
    } else if (item.decision === 'au') {
      auOnlineSpendAud += au;
    }
  }

  document.getElementById('kpi-savings').textContent = fmtAud(totalSavings);
  document.getElementById('kpi-india-aud').textContent = fmtAud(indiaSpendAud);
  document.getElementById('kpi-india-inr').textContent = fmtInr(indiaSpendInr);
  document.getElementById('kpi-au-online').textContent = fmtAud(auOnlineSpendAud);

  // Filter chips
  const filterWrap = document.getElementById('trip-filter-chips');
  filterWrap.innerHTML = TRIP_FILTERS.map((f) => {
    const cnt =
      f.id === 'all'
        ? state.tripItems.length
        : state.tripItems.filter((it) => it.decision === f.id).length;
    return `<button type="button" class="chip ${state.tripFilter === f.id ? 'active' : ''}" data-trip-filter="${f.id}">${f.label} (${cnt})</button>`;
  }).join('');

  // Items list
  const listEl = document.getElementById('trip-items-list');
  const visible = state.tripItems.filter(
    (it) => state.tripFilter === 'all' || it.decision === state.tripFilter
  );

  if (visible.length === 0) {
    listEl.innerHTML = `<div class="empty-state">No items in this filter. Save items from the Compare tab or tap <strong>+ Quick Add</strong>.</div>`;
    updateNavBadges();
    return;
  }

  listEl.innerHTML = visible
    .map((item) => {
      const inAud = inrToLandedAud(item.inInr);
      const chosenCost =
        item.decision === 'in'
          ? inAud
            ? `${fmtAud(inAud)} (${fmtInr(item.inInr)})`
            : '—'
          : item.decision === 'global'
            ? fmtAud(item.globalAud)
            : item.decision === 'au'
              ? fmtAud(item.auAud)
              : `AU ${fmtAud(item.auAud)} · IN ${inAud ? fmtAud(inAud) : '—'}`;

      const saving =
        item.decision === 'in' && item.auAud && inAud
          ? item.auAud - inAud
          : item.decision === 'global' && item.auAud && item.globalAud
            ? item.auAud - item.globalAud
            : 0;

      const customsTag =
        item.decision === 'in'
          ? item.isService
            ? '<span class="tier-badge">Service · ABF Exempt</span>'
            : '<span class="region-badge in">Counts in ABF</span>'
          : item.decision === 'global'
            ? '<span class="region-badge global">Ships to AU · ABF Exempt</span>'
            : '';

      return `
        <article class="trip-item ${item.bought ? 'is-bought' : ''}" data-item-id="${escapeHtml(item.id)}">
          <div class="trip-item-top">
            <label class="trip-check-wrap">
              <input type="checkbox" class="trip-checkbox" data-toggle-bought="${escapeHtml(item.id)}" ${item.bought ? 'checked' : ''} />
              <div style="min-width:0;">
                <div class="trip-item-name">${escapeHtml(item.name)}</div>
                <div class="trip-item-meta">
                  <span class="tier-badge">${escapeHtml(item.category || 'general')}</span>
                  ${customsTag}
                  ${saving > 1 ? `<span class="pill-tag best">Saves ${fmtAud(saving)}</span>` : ''}
                </div>
                ${item.note ? `<div class="quote-note">${escapeHtml(item.note)}</div>` : ''}
              </div>
            </label>
          </div>
          <div class="trip-item-prices">
            <span style="color:var(--text-muted);">Planned cost</span>
            <strong class="mono">${chosenCost}</strong>
          </div>
          <div class="trip-item-controls">
            <select class="decision-select" data-change-decision="${escapeHtml(item.id)}" aria-label="Buying decision for ${escapeHtml(item.name)}">
              <option value="in" ${item.decision === 'in' ? 'selected' : ''}>🇮🇳 Buy in India</option>
              <option value="au" ${item.decision === 'au' ? 'selected' : ''}>🇦🇺 Buy in AU</option>
              <option value="global" ${item.decision === 'global' ? 'selected' : ''}>🌐 AliExpress / Global</option>
              <option value="deciding" ${item.decision === 'deciding' ? 'selected' : ''}>🤔 Deciding</option>
            </select>
            <div class="trip-item-btns">
              <button type="button" class="btn btn-secondary btn-sm" data-compare-item="${escapeHtml(item.id)}">Compare</button>
              <button type="button" class="danger-text-btn" data-delete-item="${escapeHtml(item.id)}" aria-label="Remove item">Remove</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  updateNavBadges();
}

// =========================================================================
// GUIDE TAB RENDERING (CONVERTER + ACCORDIONS)
// =========================================================================
function renderConverter(changedField = 'inr') {
  const fx = getEffectiveFx();
  const feePct = Number(state.settings.cardFeePct) || 0;
  const mult = 1 + feePct / 100;

  const inrEl = document.getElementById('conv-inr');
  const audEl = document.getElementById('conv-aud');
  const feeBadge = document.getElementById('conv-fee-badge');
  const breakdown = document.getElementById('conv-breakdown');

  if (!inrEl || !audEl) return;

  feeBadge.textContent = `${feePct}% Card FX Fee`;

  let inrVal = Number(inrEl.value) || 0;
  let audVal = Number(audEl.value) || 0;

  if (changedField === 'inr') {
    audVal = (inrVal / fx) * mult;
    audEl.value = audVal > 0 ? audVal.toFixed(2) : '';
  } else {
    inrVal = (audVal / mult) * fx;
    inrEl.value = inrVal > 0 ? Math.round(inrVal) : '';
  }

  const midAud = inrVal / fx;
  const feeAud = audVal - midAud;
  breakdown.innerHTML = `
    <span>Mid-market: <strong class="mono">${fmtAudExact(midAud)}</strong></span>
    <span>Card fee (${feePct}%): <strong class="mono">+${fmtAudExact(feeAud)}</strong></span>
    <span>Rate: <strong class="mono">₹${fx.toFixed(2)}/A$</strong></span>
  `;
}

function renderBuyingGuides() {
  const el = document.getElementById('buying-guides-list');
  if (!el) return;
  el.innerHTML = BUYING_GUIDES.map(
    (g, idx) => `
    <details class="guide-item" ${idx === 0 ? 'open' : ''}>
      <summary>
        <span>${escapeHtml(g.title)}</span>
        <span class="guide-tag">${escapeHtml(g.tag)}</span>
      </summary>
      <div class="guide-body">
        <ul>
          ${g.bullets.map((b) => `<li>${b}</li>`).join('')}
        </ul>
      </div>
    </details>
  `
  ).join('');
}

// =========================================================================
// ENGINES TAB & HEADER FX RENDERING
// =========================================================================
function renderHeaderFx() {
  const fx = getEffectiveFx();
  const isManual = Number(state.settings.manualFx) > 0;
  document.getElementById('header-fx-text').textContent = `A$1 = ₹${fx.toFixed(1)}`;
  const dot = document.getElementById('header-fx-dot');
  dot.classList.remove('manual', 'offline');
  if (isManual) dot.classList.add('manual');
  else if (state.fx.fallback) dot.classList.add('offline');
}

function renderEnginesTab() {
  renderHeaderFx();
  const fx = getEffectiveFx();
  const isManual = Number(state.settings.manualFx) > 0;

  document.getElementById('fx-big-rate').textContent = `1 AUD = ₹${fx.toFixed(2)}`;
  document.getElementById('fx-inverse-rate').textContent = `₹100 = ${fmtAudExact(100 / fx)}`;
  document.getElementById('fx-meta-line').textContent = isManual
    ? `Manual override active (live: ₹${Number(state.fx.audToInr).toFixed(2)})`
    : `${state.fx.source || 'Live'} · Updated ${state.fx.updatedAt || 'today'}`;

  const manualInput = document.getElementById('manual-fx-input');
  if (document.activeElement !== manualInput) {
    manualInput.value = isManual ? state.settings.manualFx : '';
  }

  // Gemini status
  const gemInput = document.getElementById('gemini-key-input');
  if (document.activeElement !== gemInput) gemInput.value = state.settings.geminiKey || '';
  const gemPill = document.getElementById('gemini-status-pill');
  gemPill.textContent = state.settings.geminiKey ? 'Active' : 'Optional';
  gemPill.className = `status-pill ${state.settings.geminiKey ? 'on' : 'optional'}`;

  // Shopping status
  const activeShopProvider = state.settings.shoppingProvider || 'serper';
  document.getElementById('shopping-provider-select').value = activeShopProvider;
  const shopLink = document.getElementById('shopping-provider-link');
  if (shopLink) {
    if (activeShopProvider === 'serpapi') {
      shopLink.href = 'https://serpapi.com/manage-api-key';
      shopLink.textContent = 'Get SerpApi Key ↗';
    } else {
      shopLink.href = 'https://serper.dev/api-keys';
      shopLink.textContent = 'Get Serper Key ↗';
    }
  }
  const shopInput = document.getElementById('shopping-key-input');
  if (document.activeElement !== shopInput) shopInput.value = state.settings.shoppingKey || '';
  const shopPill = document.getElementById('shopping-status-pill');
  shopPill.textContent = state.settings.shoppingKey ? 'Active' : 'Optional';
  shopPill.className = `status-pill ${state.settings.shoppingKey ? 'on' : 'optional'}`;

  // Card FX Fee presets
  const fee = Number(state.settings.cardFeePct) || 0;
  document.querySelectorAll('#fx-fee-presets .preset-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.fee) === fee);
  });
  const customFeeInput = document.getElementById('custom-fee-input');
  if (document.activeElement !== customFeeInput) customFeeInput.value = fee;

  document.getElementById('engines-adults-select').value = String(state.settings.adults || 1);
  updateNavBadges();
}

async function refreshLiveFx(force = false) {
  const btn = document.getElementById('refresh-fx-btn');
  if (btn) btn.textContent = 'Refreshing…';
  const result = await fetchLiveFx(force);
  if (result?.ok) {
    state.fx = result;
    try {
      localStorage.setItem(STORAGE_KEYS.FX_CACHE, JSON.stringify(result));
    } catch {
      // ignore
    }
    renderHeaderFx();
    renderVerdictAndPrices();
    renderLeaderboard();
    renderConverter('inr');
    if (state.activeTab === 'engines') renderEnginesTab();
    if (state.activeTab === 'trip') renderTripTab();
    if (force) showToast(`Live FX updated: 1 AUD = ₹${result.audToInr.toFixed(2)}`);
  }
  if (btn) btn.textContent = 'Refresh';
}

// =========================================================================
// STATIC CHIPS & EVENT WIRING
// =========================================================================
function renderStaticChips() {
  const catWrap = document.getElementById('category-chips');
  catWrap.innerHTML = CATEGORIES.map(
    (c) =>
      `<button type="button" class="chip ${state.selectedCategory === c.id ? 'active' : ''}" data-cat="${c.id}" role="radio" aria-checked="${state.selectedCategory === c.id}">${escapeHtml(c.label)}</button>`
  ).join('');

  const sampleWrap = document.getElementById('sample-chips');
  sampleWrap.innerHTML = SAMPLE_SEARCHES.map(
    (s) =>
      `<button type="button" class="sample-chip" data-sample="${escapeHtml(s.label)}">${escapeHtml(s.label)}</button>`
  ).join('');
}

function wireEvents() {
  // Bottom Nav
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Header actions
  document.getElementById('header-fx-btn').addEventListener('click', () => switchTab('engines'));
  document.getElementById('theme-toggle-btn').addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    state.settings.theme = current === 'dark' ? 'light' : 'dark';
    saveSettings();
    applyTheme();
  });

  // Search form
  const searchInput = document.getElementById('search-input');
  document.getElementById('search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    executeComparison(searchInput.value);
  });

  document.getElementById('clear-search-btn').addEventListener('click', () => {
    searchInput.value = '';
    searchInput.focus();
  });

  document.getElementById('paste-btn').addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text?.trim()) {
        searchInput.value = text.trim();
        executeComparison(text.trim());
      } else {
        showToast('Clipboard is empty');
      }
    } catch {
      searchInput.focus();
      showToast('Tap and paste directly into the search bar');
    }
  });

  // Category chips
  document.getElementById('category-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    state.selectedCategory = btn.dataset.cat;
    renderStaticChips();
    const nextCat = detectCategory(state.query, state.selectedCategory);
    state.detectedCategory = nextCat;
    if (state.query.trim()) {
      executeComparison(searchInput.value || state.query);
    }
  });

  // Sample searches
  document.getElementById('sample-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sample]');
    if (!btn) return;
    const sample = btn.dataset.sample;
    searchInput.value = sample;
    state.selectedCategory = 'auto';
    renderStaticChips();
    executeComparison(sample);
  });

  // Editable 3-way price inputs
  const handlePriceEdit = (field, rawVal) => {
    const parsed = Number.parseFloat(rawVal);
    state.prices[field] = Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    state.priceSourceLabel = 'Custom Edited';
    state.priceSourceKind = 'custom';
    if (field === 'auAud' && (!state.prices.auAud || state.prices.auAud < 300)) {
      state.useTrs = false;
    }
    renderVerdictAndPrices();
  };

  document.getElementById('input-au').addEventListener('input', (e) => handlePriceEdit('auAud', e.target.value));
  document.getElementById('input-in').addEventListener('input', (e) => handlePriceEdit('inInr', e.target.value));
  document.getElementById('input-global').addEventListener('input', (e) => handlePriceEdit('globalAud', e.target.value));

  // AU TRS Toggle
  document.getElementById('trs-toggle').addEventListener('change', (e) => {
    if (e.target.checked && (!state.prices.auAud || state.prices.auAud < 300)) {
      e.target.checked = false;
      showToast('AU TRS requires an Australian purchase of A$300 or more');
      return;
    }
    state.useTrs = e.target.checked;
    renderVerdictAndPrices();
  });

  // Verdict Actions: Save to Trip List & Copy Summary
  document.getElementById('save-to-trip-btn').addEventListener('click', () => {
    const c = computeComparison();
    const recDecision = c.winner?.key || 'deciding';
    state.tripItems.unshift({
      id: `trip-${Date.now()}`,
      name: state.displayName || state.query || 'Saved Item',
      category: state.detectedCategory,
      isService: state.isService,
      auAud: state.prices.auAud,
      inInr: state.prices.inInr,
      globalAud: state.prices.globalAud,
      decision: recDecision,
      bought: false,
      note: c.winner ? `Verdict: ${c.winner.label}` : '',
      createdAt: Date.now(),
    });
    saveTripItems();
    updateNavBadges();
    renderTravelChecks();
    showToast(`Saved “${(state.displayName || state.query).slice(0, 28)}” to Trip List`);
  });

  document.getElementById('copy-summary-btn').addEventListener('click', async () => {
    const c = computeComparison();
    const lines = [
      `Landed AU ↔ IN: ${state.displayName || state.query}`,
      `• Australia: ${fmtAud(c.auEff)}${c.trsSaving > 0 ? ' (after TRS)' : ''}`,
      `• India: ${fmtInr(c.inRaw)} (${c.inLanded ? fmtAudExact(c.inLanded) : '—'} landed)`,
      `• AliExpress/Global: ${fmtAud(c.globalAud)}`,
      c.winner ? `Verdict: ${c.winner.label} (saves ${fmtAud(c.saveAud)} / ${c.savePct}%)` : '',
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('Copied 3-way summary to clipboard');
    } catch {
      showToast('Summary ready — clipboard permission blocked');
    }
  });

  // Leaderboard Tier Filters
  document.getElementById('tier-filter-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tier]');
    if (!btn) return;
    state.tierFilter = btn.dataset.tier;
    renderLeaderboard();
  });

  // Leaderboard 1-tap "Use price"
  document.getElementById('leaderboard-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-use-quote]');
    if (!btn) return;
    const q = state.quotes.find((item) => item.id === btn.dataset.useQuote);
    if (!q) return;
    const regionKey = q.region === 'in' || q.currency === 'INR' ? 'in' : q.region === 'au' ? 'au' : 'global';
    const appliedPrice = regionKey === 'in' ? Math.round(Number(q.price)) : Number(q.price);
    if (regionKey === 'in') {
      state.prices.inInr = appliedPrice;
    } else if (regionKey === 'au') {
      state.prices.auAud = appliedPrice;
    } else {
      state.prices.globalAud = appliedPrice;
    }
    const resolved = resolveQuoteUrl(q, state.query || state.displayName || '');
    state.priceLinks[regionKey] = {
      store: q.store,
      url: resolved.url,
      isDirect: resolved.isDirect,
      price: appliedPrice,
    };
    state.priceSourceLabel = `Using ${q.store}`;
    state.priceSourceKind = q.source === 'benchmark' ? 'est' : 'live';
    renderVerdictAndPrices();
    showToast(`Applied ${q.store} price`);
  });

  // Inline + Add Quote Drawer
  const drawer = document.getElementById('add-quote-drawer');
  const aqRegion = document.getElementById('aq-region');
  const aqTier = document.getElementById('aq-tier');
  const aqPriceLabel = document.getElementById('aq-price-label');

  const syncAqLabels = () => {
    const reg = aqRegion.value;
    aqPriceLabel.textContent = reg === 'in' ? 'Price (INR ₹)' : 'Price (AUD A$)';
    if (reg === 'global') aqTier.value = 'global';
  };
  aqRegion.addEventListener('change', syncAqLabels);

  document.getElementById('toggle-add-quote-btn').addEventListener('click', () => {
    drawer.classList.toggle('hidden');
    if (!drawer.classList.contains('hidden')) {
      syncAqLabels();
      document.getElementById('aq-store').focus();
    }
  });

  document.getElementById('cancel-add-quote-btn').addEventListener('click', () => {
    drawer.classList.add('hidden');
  });

  drawer.addEventListener('submit', (e) => {
    e.preventDefault();
    const region = aqRegion.value;
    const tier = aqTier.value;
    const store = document.getElementById('aq-store').value.trim();
    const price = Number.parseFloat(document.getElementById('aq-price').value);
    const rawUrl = (document.getElementById('aq-url')?.value || '').trim();
    const note = document.getElementById('aq-note').value.trim();
    if (!store || !Number.isFinite(price) || price <= 0) return;

    const normalizedUrl =
      rawUrl && /^https?:\/\//i.test(rawUrl)
        ? rawUrl
        : rawUrl && /\.[a-z]{2,}/i.test(rawUrl)
          ? `https://${rawUrl}`
          : '';

    const newQuote = {
      id: `custom-${Date.now()}`,
      store,
      region,
      tier,
      price: region === 'in' ? Math.round(price) : Number(price.toFixed(2)),
      currency: region === 'in' ? 'INR' : 'AUD',
      note: note || 'Added manually',
      url: normalizedUrl,
      source: 'custom',
    };
    state.quotes.push(newQuote);

    // Also update the matching regional card if empty or higher than the new quote
    const resolved = resolveQuoteUrl(newQuote, state.query || state.displayName || '');
    if (region === 'in' && (!state.prices.inInr || newQuote.price < state.prices.inInr)) {
      state.prices.inInr = newQuote.price;
      state.priceLinks.in = { store, url: resolved.url, isDirect: resolved.isDirect, price: newQuote.price };
    } else if (region === 'au' && (!state.prices.auAud || newQuote.price < state.prices.auAud)) {
      state.prices.auAud = newQuote.price;
      state.priceLinks.au = { store, url: resolved.url, isDirect: resolved.isDirect, price: newQuote.price };
    } else if (region === 'global' && (!state.prices.globalAud || newQuote.price < state.prices.globalAud)) {
      state.prices.globalAud = newQuote.price;
      state.priceLinks.global = { store, url: resolved.url, isDirect: resolved.isDirect, price: newQuote.price };
    }

    drawer.reset();
    drawer.classList.add('hidden');
    state.tierFilter = 'all';
    renderLeaderboard();
    renderVerdictAndPrices();
    showToast(`Added ${store} to ranking`);
  });

  // Trip List Events
  document.getElementById('trip-adults-stepper').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-adults]');
    if (!btn) return;
    state.settings.adults = Number(btn.dataset.adults);
    saveSettings();
    renderTripTab();
    renderTravelChecks();
  });

  document.getElementById('trip-filter-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-trip-filter]');
    if (!btn) return;
    state.tripFilter = btn.dataset.tripFilter;
    renderTripTab();
  });

  const tripListEl = document.getElementById('trip-items-list');
  tripListEl.addEventListener('change', (e) => {
    const boughtId = e.target.dataset?.toggleBought;
    if (boughtId) {
      const item = state.tripItems.find((i) => i.id === boughtId);
      if (item) {
        item.bought = e.target.checked;
        saveTripItems();
        renderTripTab();
      }
      return;
    }
    const decId = e.target.dataset?.changeDecision;
    if (decId) {
      const item = state.tripItems.find((i) => i.id === decId);
      if (item) {
        item.decision = e.target.value;
        saveTripItems();
        renderTripTab();
        renderTravelChecks();
      }
    }
  });

  tripListEl.addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-delete-item]');
    if (delBtn) {
      state.tripItems = state.tripItems.filter((i) => i.id !== delBtn.dataset.deleteItem);
      saveTripItems();
      renderTripTab();
      renderTravelChecks();
      showToast('Removed from Trip List');
      return;
    }
    const cmpBtn = e.target.closest('[data-compare-item]');
    if (cmpBtn) {
      const item = state.tripItems.find((i) => i.id === cmpBtn.dataset.compareItem);
      if (item) {
        document.getElementById('search-input').value = item.name;
        switchTab('compare');
        executeComparison(item.name);
      }
    }
  });

  // Quick Add Modal
  const qaModal = document.getElementById('quick-add-modal');
  const openModal = () => {
    qaModal.classList.remove('hidden');
    document.getElementById('qa-name').focus();
  };
  const closeModal = () => qaModal.classList.add('hidden');

  document.getElementById('open-quick-add-btn').addEventListener('click', openModal);
  document.getElementById('close-quick-add-btn').addEventListener('click', closeModal);
  qaModal.addEventListener('click', (e) => {
    if (e.target === qaModal) closeModal();
  });

  document.getElementById('quick-add-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('qa-name').value.trim();
    if (!name) return;
    const item = {
      id: `trip-${Date.now()}`,
      name,
      category: document.getElementById('qa-category').value,
      decision: document.getElementById('qa-decision').value,
      auAud: Number.parseFloat(document.getElementById('qa-au').value) || null,
      inInr: Number.parseFloat(document.getElementById('qa-in').value) || null,
      globalAud: Number.parseFloat(document.getElementById('qa-global').value) || null,
      note: document.getElementById('qa-note').value.trim(),
      isService: document.getElementById('qa-service').checked,
      bought: false,
      createdAt: Date.now(),
    };
    state.tripItems.unshift(item);
    saveTripItems();
    e.target.reset();
    closeModal();
    renderTripTab();
    renderTravelChecks();
    showToast(`Added “${name}” to Trip List`);
  });

  // JSON Export / Import
  document.getElementById('export-trip-btn').addEventListener('click', () => {
    const payload = {
      app: 'Landed',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: {
        adults: state.settings.adults,
        cardFeePct: state.settings.cardFeePct,
      },
      tripItems: state.tripItems,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `landed-trip-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported Trip List backup JSON');
  });

  const importFile = document.getElementById('import-trip-file');
  document.getElementById('import-trip-btn').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const items = Array.isArray(json) ? json : json?.tripItems;
      if (!Array.isArray(items)) throw new Error('Invalid backup format');
      state.tripItems = items;
      if (json?.settings?.adults) state.settings.adults = Number(json.settings.adults);
      if (json?.settings?.cardFeePct != null) state.settings.cardFeePct = Number(json.settings.cardFeePct);
      saveTripItems();
      saveSettings();
      renderTripTab();
      renderTravelChecks();
      showToast(`Imported ${items.length} trip item${items.length === 1 ? '' : 's'}`);
    } catch {
      showToast('Could not read backup JSON file');
    } finally {
      importFile.value = '';
    }
  });

  // Guide Tab Converter
  document.getElementById('conv-inr').addEventListener('input', () => renderConverter('inr'));
  document.getElementById('conv-aud').addEventListener('input', () => renderConverter('aud'));
  document.getElementById('conv-presets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-inr]');
    if (!btn) return;
    document.getElementById('conv-inr').value = btn.dataset.inr;
    renderConverter('inr');
  });

  // Engines Tab
  document.getElementById('refresh-fx-btn').addEventListener('click', () => refreshLiveFx(true));

  document.getElementById('manual-fx-input').addEventListener('input', (e) => {
    const val = Number.parseFloat(e.target.value);
    state.settings.manualFx = Number.isFinite(val) && val > 0 ? val : null;
    saveSettings();
    renderEnginesTab();
    renderVerdictAndPrices();
    renderLeaderboard();
    renderConverter('inr');
  });

  document.getElementById('clear-manual-fx-btn').addEventListener('click', () => {
    state.settings.manualFx = null;
    document.getElementById('manual-fx-input').value = '';
    saveSettings();
    renderEnginesTab();
    renderVerdictAndPrices();
    renderLeaderboard();
    showToast('Switched back to live FX rate');
  });

  // Gemini Key
  const gemInput = document.getElementById('gemini-key-input');
  document.getElementById('toggle-gemini-vis').addEventListener('click', (e) => {
    const isPw = gemInput.type === 'password';
    gemInput.type = isPw ? 'text' : 'password';
    e.target.textContent = isPw ? 'Hide' : 'Show';
  });
  document.getElementById('save-gemini-btn').addEventListener('click', () => {
    state.settings.geminiKey = gemInput.value.trim();
    saveSettings();
    renderEnginesTab();
    showToast(state.settings.geminiKey ? 'Gemini key saved locally' : 'Gemini key cleared');
  });
  document.getElementById('test-gemini-btn').addEventListener('click', async () => {
    const key = gemInput.value.trim().replace(/^["']|["']$/g, '');
    const msgEl = document.getElementById('gemini-test-msg');
    msgEl.className = 'test-msg';
    msgEl.textContent = 'Testing Gemini 2.5 Flash…';
    const res = await runGeminiEngine({ apiKey: key, test: true });
    if (res.ok && key) {
      state.settings.geminiKey = key;
      saveSettings();
      renderEnginesTab();
    }
    msgEl.className = `test-msg ${res.ok ? 'ok' : 'err'}`;
    msgEl.textContent = res.ok ? `✓ ${res.message}` : `✕ ${res.error}`;
  });

  // Shopping Key
  const shopInput = document.getElementById('shopping-key-input');
  const shopProvider = document.getElementById('shopping-provider-select');
  shopProvider.addEventListener('change', () => {
    state.settings.shoppingProvider = shopProvider.value;
    saveSettings();
    renderEnginesTab();
  });
  document.getElementById('toggle-shopping-vis').addEventListener('click', (e) => {
    const isPw = shopInput.type === 'password';
    shopInput.type = isPw ? 'text' : 'password';
    e.target.textContent = isPw ? 'Hide' : 'Show';
  });
  document.getElementById('save-shopping-btn').addEventListener('click', () => {
    state.settings.shoppingProvider = shopProvider.value;
    state.settings.shoppingKey = shopInput.value.trim().replace(/^["']|["']$/g, '');
    saveSettings();
    renderEnginesTab();
    showToast(state.settings.shoppingKey ? 'Shopping key saved locally' : 'Shopping key cleared');
  });
  document.getElementById('test-shopping-btn').addEventListener('click', async () => {
    const key = shopInput.value.trim().replace(/^["']|["']$/g, '');
    const msgEl = document.getElementById('shopping-test-msg');
    msgEl.className = 'test-msg';
    msgEl.textContent = `Testing ${shopProvider.value === 'serpapi' ? 'SerpApi' : 'Serper.dev'}…`;
    const res = await runShoppingEngine({
      provider: shopProvider.value,
      apiKey: key,
      test: true,
    });
    if (res.ok && key) {
      if (res.provider) {
        shopProvider.value = res.provider;
        state.settings.shoppingProvider = res.provider;
      }
      state.settings.shoppingKey = key;
      saveSettings();
      renderEnginesTab();
    }
    msgEl.className = `test-msg ${res.ok ? 'ok' : 'err'}`;
    msgEl.textContent = res.ok ? `✓ ${res.message}` : `✕ ${res.error}`;
  });

  // Card FX Fee Presets & Custom
  document.getElementById('fx-fee-presets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fee]');
    if (!btn) return;
    state.settings.cardFeePct = Number(btn.dataset.fee);
    saveSettings();
    renderEnginesTab();
    renderVerdictAndPrices();
    renderLeaderboard();
    renderConverter('inr');
  });

  document.getElementById('custom-fee-input').addEventListener('input', (e) => {
    const val = Number.parseFloat(e.target.value);
    state.settings.cardFeePct = Number.isFinite(val) && val >= 0 ? val : 0;
    saveSettings();
    renderEnginesTab();
    renderVerdictAndPrices();
    renderLeaderboard();
    renderConverter('inr');
  });

  document.getElementById('engines-adults-select').addEventListener('change', (e) => {
    state.settings.adults = Number(e.target.value) || 1;
    saveSettings();
    renderTripTab();
    renderTravelChecks();
  });

  // PWA Install Prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    const btn = document.getElementById('pwa-install-btn');
    if (btn) btn.textContent = 'Install Landed';
  });

  document.getElementById('pwa-install-btn').addEventListener('click', async () => {
    if (state.deferredInstallPrompt) {
      state.deferredInstallPrompt.prompt();
      const choice = await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
      if (choice?.outcome === 'accepted') {
        showToast('Landed installed to your home screen!');
      }
      return;
    }
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    showToast(
      isIos
        ? 'In Safari, tap Share ↑ then “Add to Home Screen”'
        : 'In Chrome menu (⋮), tap “Install app” or “Add to Home screen”'
    );
  });
}

// =========================================================================
// ANDROID WEB SHARE TARGET & DEEP-LINK INITIALIZATION
// =========================================================================
function handleIncomingShareOrDeepLink() {
  const params = new URLSearchParams(window.location.search);
  const sharedUrl = params.get('url') || '';
  const sharedText = params.get('text') || '';
  const sharedTitle = params.get('title') || '';
  const targetTab = params.get('tab');

  if (targetTab && ['compare', 'trip', 'guide', 'engines'].includes(targetTab)) {
    switchTab(targetTab);
  }

  // Android shopping apps frequently embed the product URL inside `text`
  const extractedUrl = extractFirstUrl(sharedUrl) || extractFirstUrl(sharedText);
  const incomingQuery = extractedUrl || sharedText.trim() || sharedTitle.trim();

  if (incomingQuery) {
    const searchInput = document.getElementById('search-input');
    searchInput.value = incomingQuery;
    switchTab('compare');
    // Clean URL params so reloads don't re-trigger share
    window.history.replaceState({}, document.title, window.location.pathname);
    executeComparison(incomingQuery);
    showToast('Received shared item — comparing AU · IN · Global');
    return true;
  }
  return false;
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore SW errors in restricted environments
      });
    });
  }
}

// =========================================================================
// BOOTSTRAP
// =========================================================================
function init() {
  applyTheme();
  renderStaticChips();
  renderBuyingGuides();
  renderHeaderFx();
  renderConverter('inr');
  renderEnginesTab();
  updateNavBadges();
  wireEvents();
  registerServiceWorker();

  const handledShare = handleIncomingShareOrDeepLink();
  if (!handledShare) {
    // Load initial sample comparison cleanly
    executeComparison(state.query);
  }

  // Fetch live AUD <-> INR rate in background
  refreshLiveFx(false);
}

init();
