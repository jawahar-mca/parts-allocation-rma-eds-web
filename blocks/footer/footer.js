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

  if (!inner.textContent.trim()) {
    const brand = document.createElement('span');
    brand.textContent = 'Dealership Parts Allocation & RMA Portal';
    const copy = document.createElement('span');
    copy.textContent = '© 2026 All rights reserved.';
    inner.append(brand, copy);
  }

  block.replaceChildren(inner);
}
