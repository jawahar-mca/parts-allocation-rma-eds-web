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

  card.append(badge, title, message, action, note);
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

function decorateMain(main) {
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
