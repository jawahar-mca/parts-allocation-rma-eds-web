export default function decorate(block) {
  const apiBase = block.dataset.apiBase || 'http://localhost:8081/api/v1';
  const items = new Map();
  let statusMessage = '';
  let statusTone = 'info';
  let submitting = false;

  const makeButton = (label, className, onClick, disabled = false) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.textContent = label;
    btn.disabled = disabled;
    btn.addEventListener('click', onClick);
    return btn;
  };

  const renderStatus = () => {
    if (!statusMessage) return null;
    const p = document.createElement('p');
    p.setAttribute('role', statusTone === 'error' ? 'alert' : 'status');
    p.setAttribute('aria-live', 'polite');
    p.textContent = statusMessage;
    return p;
  };

  const submitRequisition = async () => {
    if (!items.size || submitting) return;
    submitting = true;
    statusTone = 'info';
    statusMessage = 'Submitting requisition…';
    render();

    const getter = window.__PORTAL_AUTH__?.getIdToken;
    if (typeof getter !== 'function') {
      submitting = false;
      statusTone = 'error';
      statusMessage = 'Please sign in first to submit a requisition.';
      render();
      return;
    }

    try {
      const token = await getter();
      const idempotencyKey = crypto.randomUUID();
      const payload = {
        items: [...items.values()].map(({ sku, qty }) => ({ sku, quantity: qty })),
      };

      const res = await fetch(`${apiBase}/requisitions`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        statusTone = 'error';
        statusMessage = '401 Unauthorized: please sign in again.';
      } else if (res.status === 403) {
        statusTone = 'error';
        statusMessage = '403 Forbidden: BUYER role required to submit requisitions.';
      } else if (res.status === 409) {
        statusTone = 'error';
        statusMessage = '409 Conflict: duplicate or conflicting requisition key.';
      } else if (res.status === 429) {
        statusTone = 'error';
        statusMessage = '429 Rate limited: please wait a moment and retry.';
      } else if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      } else {
        items.clear();
        window.dispatchEvent(new CustomEvent('requisition:created'));
        statusTone = 'info';
        statusMessage = `Requisition submitted (key: ${idempotencyKey.slice(0, 8)}…).`;
      }
    } catch (err) {
      statusTone = 'error';
      statusMessage = `Unable to submit requisition (${err instanceof Error ? err.message : 'network error'}).`;
    } finally {
      submitting = false;
      render();
    }
  };

  const render = () => {
    const fragment = document.createDocumentFragment();

    if (items.size === 0) {
      const empty = document.createElement('p');
      empty.className = 'cart-empty';
      empty.append(
        document.createTextNode('No parts selected yet. Use '),
        Object.assign(document.createElement('strong'), { textContent: 'Add to Cart' }),
        document.createTextNode(' in the Parts Catalog above.'),
      );
      fragment.append(empty);
      const status = renderStatus();
      if (status) fragment.append(status);
      block.replaceChildren(fragment);
      return;
    }

    const table = document.createElement('table');
    table.className = 'cart-table';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    [
      ['SKU', 'left'],
      ['Part', 'left'],
      ['Unit', 'right'],
      ['Qty', 'right'],
      ['Subtotal', 'right'],
      ['', 'right'],
    ].forEach(([label, align]) => {
      const th = document.createElement('th');
      th.align = align;
      th.textContent = label;
      headRow.append(th);
    });
    thead.append(headRow);
    table.append(thead);

    const tbody = document.createElement('tbody');
    let total = 0;

    items.forEach((item) => {
      const lineTotal = item.unitPrice * item.qty;
      total += lineTotal;

      const tr = document.createElement('tr');

      const skuTd = document.createElement('td');
      const code = document.createElement('code');
      code.textContent = item.sku;
      skuTd.append(code);

      const nameTd = document.createElement('td');
      nameTd.textContent = item.name;

      const unitTd = document.createElement('td');
      unitTd.align = 'right';
      unitTd.textContent = `$${item.unitPrice.toFixed(2)}`;

      const qtyTd = document.createElement('td');
      qtyTd.align = 'right';
      const qtySpan = document.createElement('span');
      qtySpan.className = 'cart-qty';
      qtySpan.textContent = String(item.qty);
      qtyTd.append(
        makeButton('−', 'cart-qty-btn', () => {
          item.qty -= 1;
          if (item.qty <= 0) items.delete(item.sku);
          render();
        }),
        qtySpan,
        makeButton('+', 'cart-qty-btn', () => {
          item.qty += 1;
          render();
        }),
      );

      const subTd = document.createElement('td');
      subTd.align = 'right';
      subTd.textContent = `$${lineTotal.toFixed(2)}`;

      const actionTd = document.createElement('td');
      actionTd.align = 'right';
      actionTd.append(
        makeButton('Remove', 'cart-remove-btn', () => {
          items.delete(item.sku);
          render();
        }),
      );

      tr.append(skuTd, nameTd, unitTd, qtyTd, subTd, actionTd);
      tbody.append(tr);
    });
    table.append(tbody);

    const tfoot = document.createElement('tfoot');
    const footRow = document.createElement('tr');
    const labelTd = document.createElement('td');
    labelTd.colSpan = 4;
    labelTd.align = 'right';
    labelTd.append(Object.assign(document.createElement('strong'), { textContent: 'Estimated Total' }));

    const totalTd = document.createElement('td');
    totalTd.align = 'right';
    totalTd.append(Object.assign(document.createElement('strong'), { textContent: `$${total.toFixed(2)}` }));

    const submitTd = document.createElement('td');
    submitTd.align = 'right';
    submitTd.append(
      makeButton(submitting ? 'Submitting…' : 'Submit Requisition', 'cart-submit-btn', submitRequisition, submitting),
    );

    footRow.append(labelTd, totalTd, submitTd);
    tfoot.append(footRow);
    table.append(tfoot);

    fragment.append(table);
    const status = renderStatus();
    if (status) fragment.append(status);
    block.replaceChildren(fragment);
  };

  window.addEventListener('parts:add-to-cart', (e) => {
    const detail = e.detail;
    if (!detail || typeof detail.sku !== 'string' || !detail.sku.trim()) return;
    const sku = detail.sku.trim().toUpperCase();
    const existing = items.get(sku);
    if (existing) {
      existing.qty += 1;
    } else {
      items.set(sku, {
        sku,
        name: typeof detail.name === 'string' && detail.name.trim() ? detail.name.trim() : sku,
        unitPrice: Number.isFinite(Number(detail.unitPrice)) ? Number(detail.unitPrice) : 0,
        qty: 1,
      });
    }
    statusMessage = '';
    render();
  });

  render();
}
