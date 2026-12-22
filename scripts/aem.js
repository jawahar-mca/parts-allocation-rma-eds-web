/*
 * Minimal AEM Edge Delivery Services runtime helpers.
 * Preserves exact Drive document ordering for default content and blocks.
 */

export function toClassName(name) {
  return typeof name === 'string'
    ? name
        .toLowerCase()
        .replace(/[^0-9a-z]/gi, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
    : '';
}

export function getMetadata(name, doc = document) {
  const attr = name && name.includes(':') ? 'property' : 'name';
  const meta = doc.head.querySelector(`meta[${attr}="${name}"]`);
  return meta ? meta.content : '';
}

/**
 * Normalizes Google Docs bare-word links (e.g. "http://offers/", "http://rma/")
 * and rewritten "about:blank" / "about:blank#blocked" links into same-origin
 * relative paths ("/", "/offers", "/rma") so Drive docs work across localhost,
 * .aem.page, and .aem.live without hardcoding domains.
 */
export function normalizeInternalLinks(root = document) {
  root.querySelectorAll('a').forEach((a) => {
    const raw = (a.getAttribute('href') || '').trim();
    const label = a.textContent.trim().toLowerCase();

    const lower = raw.toLowerCase();
    const isBrokenInternal =
      !lower ||
      lower === '#' ||
      lower.includes('about:blank') ||
      /^https?:\/{2,}\/?$/.test(lower);

    if (isBrokenInternal) {
      let target = '';
      if (label.includes('home')) target = '/';
      else if (label.includes('offer')) target = '/offers';
      else if (label.includes('rma')) target = '/rma';
      if (target) {
        a.setAttribute('href', target);
        a.removeAttribute('target');
        a.removeAttribute('rel');
      }
      return;
    }

    try {
      const url = new URL(raw, window.location.origin);
      const isBareHost =
        (url.protocol === 'http:' || url.protocol === 'https:') &&
        url.hostname !== 'localhost' &&
        !url.hostname.includes('.') &&
        !url.hostname.includes(':');
      if (isBareHost) {
        const host = url.hostname.toLowerCase();
        const path = url.pathname === '/' ? '' : url.pathname;
        a.setAttribute('href', host === 'home' ? `/${path.replace(/^\//, '')}` : `/${host}${path}`);
        a.removeAttribute('target');
        a.removeAttribute('rel');
      }
    } catch {
      // Ignore malformed hrefs
    }
  });
}

export function loadCSS(href) {
  return new Promise((resolve, reject) => {
    if (!document.querySelector(`head > link[href="${href}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = resolve;
      link.onerror = reject;
      document.head.append(link);
    } else {
      resolve();
    }
  });
}

export function wrapTextNodes(block) {
  const validWrappers = ['P', 'PRE', 'UL', 'OL', 'PICTURE', 'TABLE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'];
  const wrap = (el) => {
    const wrapper = document.createElement('p');
    wrapper.append(...el.childNodes);
    el.append(wrapper);
  };
  block.querySelectorAll(':scope > div > div').forEach((blockColumn) => {
    if (blockColumn.hasChildNodes()) {
      const hasWrapper = [...blockColumn.children].some((child) => validWrappers.includes(child.tagName));
      if (!hasWrapper) wrap(blockColumn);
    }
  });
}

export function decorateSections(main) {
  main.querySelectorAll(':scope > div').forEach((section) => {
    section.classList.add('section');
    section.dataset.sectionStatus = 'initialized';

    // Preserve exact document order by grouping consecutive default content
    // nodes into .default-content-wrapper while wrapping each block in place.
    const children = [...section.children];
    let wrapper = null;

    children.forEach((child) => {
      const isBlock = child.tagName === 'DIV' && child.classList.length > 0;
      if (isBlock) {
        wrapper = null;
        const blockWrapper = document.createElement('div');
        section.insertBefore(blockWrapper, child);
        blockWrapper.append(child);
      } else {
        if (!wrapper) {
          wrapper = document.createElement('div');
          wrapper.className = 'default-content-wrapper';
          section.insertBefore(wrapper, child);
        }
        wrapper.append(child);
      }
    });
  });
}

export function decorateBlock(block) {
  const shortBlockName = block.classList[0];
  if (!shortBlockName || block.classList.contains('block')) return;

  block.classList.add('block');
  block.dataset.blockName = shortBlockName;
  block.dataset.blockStatus = 'initialized';
  wrapTextNodes(block);

  const apiBase = getMetadata('api-base');
  if (apiBase && !block.dataset.apiBase) {
    block.dataset.apiBase = apiBase;
  }

  let wrapper = block.parentElement;
  if (!wrapper || wrapper.classList.contains('section') || wrapper.tagName === 'HEADER' || wrapper.tagName === 'FOOTER') {
    wrapper = document.createElement('div');
    block.parentNode.insertBefore(wrapper, block);
    wrapper.append(block);
  }
  wrapper.classList.add(`${shortBlockName}-wrapper`);

  const section = block.closest('.section');
  if (section) section.classList.add(`${shortBlockName}-container`);
}

export function decorateBlocks(main) {
  main.querySelectorAll('div.section > div > div[class]').forEach((el) => {
    if (!el.classList.contains('default-content-wrapper') && !el.classList.contains('data-table-wrapper')) {
      decorateBlock(el);
    }
  });
}

export async function loadBlock(block) {
  const status = block.dataset.blockStatus;
  if (status === 'loading' || status === 'loaded') return block;

  block.dataset.blockStatus = 'loading';
  const { blockName } = block.dataset;
  try {
    const cssLoaded = loadCSS(`/blocks/${blockName}/${blockName}.css`).catch(() => {});
    const decorationComplete = new Promise((resolve) => {
      (async () => {
        try {
          const mod = await import(`/blocks/${blockName}/${blockName}.js`);
          if (mod.default) {
            await mod.default(block);
          }
        } catch (error) {
          console.error(`Failed to load block "${blockName}":`, error);
        }
        resolve();
      })();
    });
    await Promise.all([cssLoaded, decorationComplete]);
  } catch (error) {
    console.error(`Error loading block "${blockName}":`, error);
  }
  block.dataset.blockStatus = 'loaded';
  return block;
}

export async function loadSection(section) {
  if (!section || section.dataset.sectionStatus === 'loaded') return;
  section.dataset.sectionStatus = 'loading';
  const blocks = [...section.querySelectorAll('.block')];
  await Promise.all(blocks.map((block) => loadBlock(block)));
  section.dataset.sectionStatus = 'loaded';
  section.style.display = null;
}

export async function loadSections(main) {
  const sections = [...main.querySelectorAll('div.section')];
  for (const section of sections) {
    // eslint-disable-next-line no-await-in-loop
    await loadSection(section);
  }
}

export function buildBlock(blockName, content) {
  const table = Array.isArray(content) ? content : [[content]];
  const blockEl = document.createElement('div');
  blockEl.classList.add(blockName);
  table.forEach((row) => {
    const rowEl = document.createElement('div');
    row.forEach((col) => {
      const colEl = document.createElement('div');
      if (col && typeof col === 'object' && 'outerHTML' in col) {
        colEl.append(col);
      } else if (col != null) {
        colEl.innerHTML = String(col);
      }
      rowEl.append(colEl);
    });
    blockEl.append(rowEl);
  });
  return blockEl;
}

export function loadHeader(header) {
  const headerBlock = buildBlock('header', '');
  header.append(headerBlock);
  decorateBlock(headerBlock);
  return loadBlock(headerBlock);
}

export function loadFooter(footer) {
  const footerBlock = buildBlock('footer', '');
  footer.append(footerBlock);
  decorateBlock(footerBlock);
  return loadBlock(footerBlock);
}
