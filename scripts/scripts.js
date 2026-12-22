import {
  decorateBlocks,
  decorateSections,
  loadFooter,
  loadHeader,
  loadSections,
  normalizeInternalLinks,
} from './aem.js';

let contentLoaded = false;

function createAuthGate() {
  let gate = document.querySelector('.auth-gate');
  if (gate) return gate;

  gate = document.createElement('section');
  gate.className = 'auth-gate';
  gate.setAttribute('aria-live', 'polite');

  const card = document.createElement('div');
  card.className = 'auth-gate-card';

  const badge = document.createElement('span');
  badge.className = 'auth-gate-badge';
  badge.textContent = 'Protected Workspace';

  const title = document.createElement('h1');
  title.className = 'auth-gate-title';
  title.textContent = 'Sign in to access the Parts Portal';

  const spinner = document.createElement('div');
  spinner.className = 'auth-gate-spinner';
  spinner.setAttribute('aria-hidden', 'true');

  const message = document.createElement('p');
  message.className = 'auth-gate-message';
  message.textContent = 'Checking your session…';

  const action = document.createElement('button');
  action.type = 'button';
  action.className = 'auth-gate-btn';
  action.textContent = 'Go to Sign In';
  action.hidden = true;
  action.addEventListener('click', () => {
    const emailInput = document.querySelector('.auth-bar input[type="email"]');
    if (emailInput) {
      emailInput.focus();
      emailInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  const note = document.createElement('p');
  note.className = 'auth-gate-note';
  note.textContent = 'Use your Firebase email/password or Google account in the top bar. Backend APIs also verify your JWT token on every request.';

  card.append(badge, title, spinner, message, action, note);
  gate.append(card);

  const header = document.querySelector('header');
  if (header) {
    header.insertAdjacentElement('afterend', gate);
  } else {
    document.body.prepend(gate);
  }
  return gate;
}

function setAuthUI(state, gate) {
  document.body.dataset.authState = state;
  const message = gate.querySelector('.auth-gate-message');
  const action = gate.querySelector('.auth-gate-btn');

  if (state === 'authenticated') {
    document.body.classList.add('is-authenticated');
    gate.hidden = true;
  } else {
    document.body.classList.remove('is-authenticated');
    gate.hidden = false;
    if (state === 'checking') {
      message.textContent = 'Checking your session…';
      action.hidden = true;
    } else {
      message.textContent = 'Please sign in with an authorized account to view promo offers, parts catalog, allocation cart, and RMA workflows.';
      action.hidden = false;
    }
  }
}

const KNOWN_BLOCKS = new Set([
  'promo-offers',
  'parts-catalog',
  'allocation-cart',
  'rma-workflow',
  'auth-bar',
  'header',
  'footer',
]);

const STAGE_CLASSES = {
  REQUESTED: 'pill-stage-requested',
  APPROVED: 'pill-stage-approved',
  RECEIVED: 'pill-stage-received',
  CREDITED: 'pill-stage-credited',
  REJECTED: 'pill-stage-rejected',
};

function createStyledCellContent(text, colIndex) {
  const clean = text.trim();
  const upper = clean.toUpperCase();

  if (STAGE_CLASSES[upper]) {
    const span = document.createElement('span');
    span.className = `pill pill-stage ${STAGE_CLASSES[upper]}`;
    span.textContent = upper;
    return span;
  }

  if (colIndex === 0 && /^[A-Z][A-Z0-9_]{2,}$/.test(clean)) {
    const code = document.createElement('code');
    code.className = 'pill pill-code';
    code.textContent = clean;
    return code;
  }

  if (clean === 'Yes' || clean === 'No') {
    const span = document.createElement('span');
    span.className = `pill ${clean === 'Yes' ? 'pill-yes' : 'pill-no'}`;
    span.textContent = clean;
    return span;
  }

  if (clean === 'Buyer' || clean === 'Approver' || clean === 'Admin') {
    const span = document.createElement('span');
    span.className = 'pill pill-role';
    span.textContent = clean;
    return span;
  }

  return document.createTextNode(clean);
}

const CONTENT_TABLE_HEADERS = {
  stage: ['Stage', 'Description', 'Allowed Roles', 'Ledger & Audit Impact'],
  'reason-code': ['Reason Code', 'Description', 'Restock Eligible', 'Approval Required'],
};

/**
 * AEM EDS turns Google Docs content tables (like RMA Status Stages and
 * Return Reason Codes) into unstyled block divs using the first header cell
 * as a class name (and drops the header row text). Convert unknown multi-column
 * block divs into styled semantic HTML tables before decorateSections/decorateBlocks
 * run, so headers stay intact and no 404 block imports occur.
 */
function enhanceContentTables(main) {
  main.querySelectorAll(':scope > div > div[class]').forEach((blockEl) => {
    const firstClass = blockEl.classList[0];
    if (!firstClass || KNOWN_BLOCKS.has(firstClass)) return;

    const rows = [...blockEl.children].filter((r) => r.tagName === 'DIV');
    if (rows.length < 1) return;
    const firstRowCols = [...rows[0].children].filter((c) => c.tagName === 'DIV');
    if (firstRowCols.length < 2) return;

    const knownHeaders = CONTENT_TABLE_HEADERS[firstClass];
    const headerLabels = knownHeaders
      ? knownHeaders
      : firstRowCols.map((cell) => cell.textContent.trim());
    const dataRows = knownHeaders ? rows : rows.slice(1);

    const wrapper = document.createElement('div');
    wrapper.className = 'data-table-wrapper';

    const table = document.createElement('table');
    table.className = 'data-table';

    const thead = document.createElement('thead');
    const headTr = document.createElement('tr');
    headerLabels.forEach((label) => {
      const th = document.createElement('th');
      th.textContent = label;
      headTr.append(th);
    });
    thead.append(headTr);
    table.append(thead);

    const tbody = document.createElement('tbody');
    dataRows.forEach((row) => {
      const tr = document.createElement('tr');
      const cols = [...row.children].filter((c) => c.tagName === 'DIV');
      cols.forEach((cell, colIndex) => {
        const td = document.createElement('td');
        td.append(createStyledCellContent(cell.textContent, colIndex));
        tr.append(td);
      });
      tbody.append(tr);
    });
    table.append(tbody);

    wrapper.append(table);
    blockEl.replaceWith(wrapper);
  });
}

function decorateMain(main) {
  enhanceContentTables(main);
  decorateSections(main);
  decorateBlocks(main);
  normalizeInternalLinks(main);
}

async function ensureProtectedContentLoaded() {
  if (contentLoaded) return;
  contentLoaded = true;

  const main = document.querySelector('main');
  if (main) {
    decorateMain(main);
    await loadSections(main);
  }

  const footer = document.querySelector('footer');
  if (footer) {
    await loadFooter(footer);
  }
}

async function loadPage() {
  // Default-locked: hide <main> and <footer> until Firebase confirms sign-in
  document.body.classList.add('auth-gated');
  const gate = createAuthGate();
  setAuthUI('checking', gate);

  let authResolved = false;

  // Intercept any broken/about:blank#blocked link BEFORE Chrome navigates
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    const raw = (a.getAttribute('href') || '').trim().toLowerCase();
    const resolved = (a.href || '').toLowerCase();

    if (
      !raw ||
      raw === '#' ||
      raw.includes('about:blank') ||
      resolved.startsWith('about:blank') ||
      /^https?:\/{2,}\/?$/.test(raw)
    ) {
      const label = (a.textContent || '').trim().toLowerCase();
      if (label.includes('home')) {
        e.preventDefault();
        window.location.assign('/');
      } else if (label.includes('offer')) {
        e.preventDefault();
        window.location.assign('/offers');
      } else if (label.includes('rma')) {
        e.preventDefault();
        window.location.assign('/rma');
      }
    }
  }, true);

  window.addEventListener('auth:changed', async (e) => {
    authResolved = true;
    const user = e.detail?.user || null;
    if (user) {
      setAuthUI('authenticated', gate);
      await ensureProtectedContentLoaded();
    } else {
      setAuthUI('unauthenticated', gate);
    }
  });

  // Load header & Firebase AuthBar first so authentication happens immediately
  const header = document.querySelector('header');
  if (header) {
    await loadHeader(header);
  }

  // Fallback in case AuthBar fails to emit auth:changed promptly
  window.setTimeout(() => {
    if (!authResolved) {
      setAuthUI('unauthenticated', gate);
    }
  }, 3000);

  document.body.classList.add('appear');
}

loadPage();
