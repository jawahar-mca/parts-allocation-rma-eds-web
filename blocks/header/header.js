import decorateAuthBar from '../auth-bar/auth-bar.js';
import { normalizeInternalLinks } from '../../scripts/aem.js';

function isSafeHref(raw) {
  if (!raw) return false;
  try {
    const url = new URL(raw, window.location.origin);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export default async function decorate(block) {
  const headerInner = document.createElement('div');
  headerInner.className = 'portal-header-inner';

  const brand = document.createElement('a');
  brand.className = 'portal-brand';
  brand.href = '/';

  const logo = document.createElement('div');
  logo.className = 'portal-logo';
  logo.textContent = 'PA';

  const brandText = document.createElement('div');
  const title = document.createElement('div');
  title.className = 'portal-title';
  title.textContent = 'Parts Portal';
  const subtitle = document.createElement('div');
  subtitle.className = 'portal-subtitle';
  subtitle.textContent = 'Inventory, Availability & Returns';
  brandText.append(title, subtitle);
  brand.append(logo, brandText);

  const nav = document.createElement('nav');
  nav.className = 'portal-nav';
  nav.setAttribute('aria-label', 'Primary');

  const ul = document.createElement('ul');

  try {
    const res = await fetch('/nav.plain.html');
    if (res.ok) {
      const html = await res.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      normalizeInternalLinks(doc);

      const listLinks = doc.querySelectorAll('ul a');
      const links = listLinks.length ? listLinks : doc.querySelectorAll('a');

      links.forEach((link) => {
        const label = link.textContent.trim();
        let href = link.getAttribute('href') || '';
        if (!href && label.toLowerCase() === 'home') href = '/';
        if (!isSafeHref(href)) return;

        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = href;
        a.textContent = label;
        const resolved = new URL(href, window.location.origin);
        if (resolved.origin !== window.location.origin) {
          a.rel = 'noopener noreferrer';
          a.target = '_blank';
        }
        li.append(a);
        ul.append(li);
      });
    }
  } catch (err) {
    console.warn('Could not load /nav.plain.html from Drive:', err);
  }

  if (!ul.children.length) {
    [
      ['Home', '/'],
      ['Offers', '/offers'],
      ['RMA Portal', '/rma'],
    ].forEach(([label, href]) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      li.append(a);
      ul.append(li);
    });
  } else {
    // Ensure a Home ("/") link is always present even if the Drive nav Doc omits its href
    const hasHome = [...ul.querySelectorAll('a')].some((a) => {
      const path = new URL(a.href, window.location.origin).pathname.replace(/\/+$/, '') || '/';
      return path === '/' || a.textContent.trim().toLowerCase() === 'home';
    });
    if (!hasHome) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '/';
      a.textContent = 'Home';
      li.append(a);
      ul.prepend(li);
    }
  }

  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
  ul.querySelectorAll('a').forEach((a) => {
    const hrefPath = new URL(a.href, window.location.origin).pathname.replace(/\/+$/, '') || '/';
    if (hrefPath === currentPath) a.setAttribute('aria-current', 'page');
  });

  nav.append(ul);

  const authSlot = document.createElement('div');
  authSlot.className = 'auth-bar-block';

  headerInner.append(brand, nav, authSlot);
  block.className = 'portal-header';
  block.replaceChildren(headerInner);

  decorateAuthBar(authSlot);
}
