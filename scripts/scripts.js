import {
  decorateBlocks,
  decorateSections,
  loadFooter,
  loadHeader,
  loadSections,
  normalizeInternalLinks,
} from './aem.js';

function decorateMain(main) {
  decorateSections(main);
  decorateBlocks(main);
  normalizeInternalLinks(main);
}

async function loadPage() {
  const main = document.querySelector('main');
  if (main) {
    decorateMain(main);
    await loadSections(main);
  }

  const header = document.querySelector('header');
  if (header) {
    await loadHeader(header);
  }

  const footer = document.querySelector('footer');
  if (footer) {
    await loadFooter(footer);
  }

  document.body.classList.add('appear');
}

loadPage();
