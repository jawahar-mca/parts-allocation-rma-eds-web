import { normalizeInternalLinks } from '../../scripts/aem.js';

export default async function decorate(block) {
  const inner = document.createElement('div');
  inner.className = 'portal-footer';

  try {
    const res = await fetch('/footer.plain.html');
    if (res.ok) {
      const html = await res.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      normalizeInternalLinks(doc);
      inner.append(...doc.body.childNodes);
    }
  } catch (err) {
    console.warn('Could not load /footer.plain.html from Drive:', err);
  }

  // Second pass on live footer anchors to guarantee no about:blank#blocked survives
  normalizeInternalLinks(inner);
  inner.querySelectorAll('a').forEach((a) => {
    const raw = (a.getAttribute('href') || '').trim().toLowerCase();
    if (!raw || raw === '#' || raw.includes('about:blank') || /^https?:\/{2,}\/?$/.test(raw)) {
      const label = a.textContent.trim().toLowerCase();
      const target = label.includes('offer') ? '/offers' : label.includes('rma') ? '/rma' : '/';
      a.setAttribute('href', target);
      a.removeAttribute('target');
      a.removeAttribute('rel');
    }
  });

  if (!inner.textContent.trim()) {
    const brand = document.createElement('span');
    brand.textContent = 'Dealership Parts Allocation & RMA Portal';
    const copy = document.createElement('span');
    copy.textContent = '© 2026 All rights reserved.';
    inner.append(brand, copy);
  }

  block.replaceChildren(inner);
}
