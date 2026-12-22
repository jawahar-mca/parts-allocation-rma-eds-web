const SKU_PATTERN = /^[A-Z0-9-]{3,40}$/;
const REQUEST_TIMEOUT_MS = 20000;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes per SKU in sessionStorage
const CACHE_PREFIX = 'portal:availability:';

function readCachedStock(sku) {
  try {
    const raw = window.sessionStorage.getItem(`${CACHE_PREFIX}${sku}`);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry || Date.now() - entry.ts > CACHE_TTL_MS) {
      window.sessionStorage.removeItem(`${CACHE_PREFIX}${sku}`);
      return null;
    }
    return entry;
  } catch {
    return null;
  }
}

function writeCachedStock(sku, qty) {
  try {
    window.sessionStorage.setItem(
      `${CACHE_PREFIX}${sku}`,
      JSON.stringify({ qty, ts: Date.now() }),
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function clearStockCache() {
  try {
    Object.keys(window.sessionStorage)
      .filter((k) => k.startsWith(CACHE_PREFIX))
      .forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

function applyBadge(badge, qty) {
  badge.textContent = qty > 0 ? `In stock: ${qty}` : 'Backordered';
}

function parseHeaderMap(row) {
  const cells = [...row.children].map((c) => c.textContent.trim().toLowerCase());
  const hasHeader =
    cells.includes('sku') &&
    (cells.includes('offer') || cells.includes('description') || cells.includes('title'));
  if (!hasHeader) return null;

  return {
    sku: cells.indexOf('sku'),
    title: cells.findIndex((c) => c === 'offer' || c === 'title'),
    terms: cells.findIndex((c) => c === 'description' || c === 'terms'),
    eligibility: cells.indexOf('eligibility'),
    offerTerms: cells.indexOf('offer terms'),
  };
}

function appendMetaRow(parent, label, value) {
  if (!value) return;
  const p = document.createElement('p');
  p.className = 'offer-meta';
  const strong = document.createElement('strong');
  strong.textContent = `${label}: `;
  p.append(strong, document.createTextNode(value));
  parent.append(p);
}

async function getAuthHeaders() {
  const headers = { Accept: 'application/json' };
  const getter = window.__PORTAL_AUTH__?.getIdToken;
  if (typeof getter === 'function') {
    try {
      const token = await getter();
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch {
      return null;
    }
  }
  return headers;
}

export default async function decorate(block) {
  const apiBase = block.dataset.apiBase || 'http://localhost:8081/api/v1';
  const rows = [...block.children];
  const cards = [];
  let headerMap = null;

  rows.forEach((row, idx) => {
    const cols = [...row.children];
    if (cols.length < 3) return;

    if (idx === 0) {
      const detected = parseHeaderMap(row);
      if (detected) {
        headerMap = detected;
        row.remove();
        return;
      }
    }

    const title = headerMap && headerMap.title >= 0
      ? cols[headerMap.title]?.textContent.trim()
      : cols[0]?.textContent.trim();
    const terms = headerMap && headerMap.terms >= 0
      ? cols[headerMap.terms]?.textContent.trim()
      : cols[1]?.textContent.trim();
    const sku = (headerMap && headerMap.sku >= 0
      ? cols[headerMap.sku]?.textContent.trim()
      : cols[2]?.textContent.trim())?.toUpperCase();
    const eligibility = headerMap && headerMap.eligibility >= 0
      ? cols[headerMap.eligibility]?.textContent.trim()
      : '';
    const extraTerms = headerMap && headerMap.offerTerms >= 0
      ? cols[headerMap.offerTerms]?.textContent.trim()
      : '';

    if (!sku) return;

    const card = document.createElement('article');
    card.className = 'offer-card';

    const h3 = document.createElement('h3');
    h3.textContent = title || sku;
    card.append(h3);

    if (terms) {
      const p = document.createElement('p');
      p.textContent = terms;
      card.append(p);
    }

    appendMetaRow(card, 'Eligibility', eligibility);
    appendMetaRow(card, 'Terms', extraTerms);

    const skuEl = document.createElement('div');
    skuEl.className = 'offer-sku';
    skuEl.textContent = `SKU: ${sku}`;
    card.append(skuEl);

    const badge = document.createElement('span');
    badge.className = 'stock-badge';
    badge.dataset.sku = sku;
    badge.textContent = SKU_PATTERN.test(sku) ? 'Checking stock…' : 'Invalid SKU format';
    card.append(badge);

    if (SKU_PATTERN.test(sku)) {
      cards.push({ sku, badge });
    }
    row.replaceWith(card);
  });

  if (!cards.length) return;

  let activeRun = 0;

  const hydrate = async (forceRefresh = false) => {
    const runId = ++activeRun;
    const headers = await getAuthHeaders();
    if (runId !== activeRun) return;

    if (!headers || !headers.Authorization) {
      cards.forEach(({ badge }) => {
        badge.textContent = 'Sign in for live stock';
      });
      return;
    }

    const toFetch = [];
    cards.forEach((item) => {
      if (!forceRefresh) {
        const cached = readCachedStock(item.sku);
        if (cached && Number.isFinite(cached.qty)) {
          applyBadge(item.badge, cached.qty);
          return;
        }
      }
      toFetch.push(item);
    });

    if (!toFetch.length) return;

    await Promise.allSettled(
      toFetch.map(async ({ sku, badge }) => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
        try {
          const res = await fetch(`${apiBase}/parts/${encodeURIComponent(sku)}/availability`, {
            headers,
            signal: controller.signal,
          });
          if (runId !== activeRun) return;
          if (res.status === 401) {
            badge.textContent = 'Sign in for live stock';
            return;
          }
          if (res.status === 404) {
            badge.textContent = 'Not in catalog yet';
            return;
          }
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const qty = Number(data?.availableQty);
          if (Number.isFinite(qty)) {
            writeCachedStock(sku, qty);
            applyBadge(badge, qty);
          } else {
            badge.textContent = 'Live stock unavailable';
          }
        } catch (err) {
          if (runId !== activeRun) return;
          badge.textContent = err?.name === 'AbortError'
            ? 'Stock check timed out'
            : 'Live stock pending';
        } finally {
          window.clearTimeout(timer);
        }
      }),
    );
  };

  await hydrate();
  window.addEventListener('auth:changed', () => hydrate(false));
  window.addEventListener('rma:updated', () => {
    clearStockCache();
    hydrate(true);
  });
  window.addEventListener('requisition:created', () => {
    clearStockCache();
    hydrate(true);
  });
}
