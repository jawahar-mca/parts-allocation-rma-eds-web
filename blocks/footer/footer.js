export default async function decorate(block) {
  const inner = document.createElement('div');
  inner.className = 'portal-footer';

  try {
    const res = await fetch('/footer.plain.html');
    if (res.ok) {
      inner.innerHTML = await res.text();
    }
  } catch (err) {
    console.warn('Could not load /footer.plain.html from Drive:', err);
  }

  if (!inner.textContent.trim()) {
    inner.innerHTML = `
      <span>Dealership Parts Allocation &amp; RMA Portal</span>
      <span>© 2026 All rights reserved.</span>
    `;
  }

  block.replaceChildren(inner);
}
