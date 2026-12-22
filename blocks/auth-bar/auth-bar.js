export default function decorate(block) {
    const mount = document.createElement('div');
    mount.id = 'auth-bar-root';
    block.replaceChildren(mount);

    import('../../scripts/islands/auth-bar-island.js')
        .then((mod) => mod.mountAuthBar?.(mount))
        .catch((err) => {
            console.error('Failed to load auth-bar island:', err);
            mount.textContent = 'Auth bar failed to load (check console).';
        });
}
