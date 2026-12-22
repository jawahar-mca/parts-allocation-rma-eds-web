export default function decorate(block) {
    const mount = document.createElement('div');
    mount.id = 'parts-catalog-root';
    mount.dataset.apiBase = block.dataset.apiBase || 'https://REPLACE_WITH_APIGEE_URL/api/v1';
    block.replaceChildren(mount);

    import('../../scripts/islands/parts-catalog-island.js')
        .then((mod) => mod.mountPartsCatalog?.(mount))
        .catch((err) => {
            console.error('Failed to load parts-catalog island:', err);
            mount.textContent = 'Parts catalog island failed to load (check console).';
        });
}
