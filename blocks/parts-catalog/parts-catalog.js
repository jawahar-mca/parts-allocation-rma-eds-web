export default function decorate(block) {
    const mount = document.createElement('div');
    mount.id = 'parts-catalog-root';
    const metaApiBase = document.querySelector('meta[name="api-base"]')?.content;
    mount.dataset.apiBase = block.dataset.apiBase || metaApiBase || 'http://localhost:8081/api/v1';
    block.replaceChildren(mount);

    import('../../scripts/islands/parts-catalog-island.js')
        .then((mod) => mod.mountPartsCatalog?.(mount))
        .catch((err) => {
            console.error('Failed to load parts-catalog island:', err);
            mount.textContent = 'Parts catalog island failed to load (check console).';
        });
}
