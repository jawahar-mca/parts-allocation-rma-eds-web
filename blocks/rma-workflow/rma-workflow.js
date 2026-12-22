export default function decorate(block) {
    const mount = document.createElement('div');
    mount.id = 'rma-workflow-root';
    const metaApiBase = document.querySelector('meta[name="api-base"]')?.content;
    mount.dataset.apiBase = block.dataset.apiBase || metaApiBase || 'http://localhost:8081/api/v1';
    block.replaceChildren(mount);

    import('../../scripts/islands/rma-workflow-island.js')
        .then((mod) => mod.mountRmaWorkflow?.(mount))
        .catch((err) => {
            console.error('Failed to load rma-workflow island:', err);
            mount.textContent = 'RMA workflow island failed to load (check console).';
        });
}
