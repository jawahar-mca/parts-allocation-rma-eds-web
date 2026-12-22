export default function decorate(block) {
    const mount = document.createElement('div');
    mount.id = 'rma-workflow-root';
    mount.dataset.apiBase = block.dataset.apiBase || 'https://REPLACE_WITH_APIGEE_URL/api/v1';
    block.replaceChildren(mount);

    import('../../scripts/islands/rma-workflow-island.js')
        .then((mod) => mod.mountRmaWorkflow?.(mount))
        .catch((err) => {
            console.error('Failed to load rma-workflow island:', err);
            mount.textContent = 'RMA workflow island failed to load (check console).';
        });
}
