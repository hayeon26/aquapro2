// ============================================================
// AquaPro - Inventory Management (inventory.html)
// ============================================================

let allContainers = [];

document.addEventListener('DOMContentLoaded', async function() {
    if (!AquaAPI.requireAuth(['admin', 'staff'])) return;

    await loadInventory();
    initFilters();
    initButtons();
});

async function loadInventory() {
    try {
        const [summary, containers, lowStock] = await Promise.all([
            AquaAPI.InventoryAPI.summary(),
            AquaAPI.InventoryAPI.containers(),
            AquaAPI.InventoryAPI.lowStock()
        ]);

        allContainers = containers;

        const stats = document.querySelectorAll('.stat-card .stat-value');
        if (stats[0]) stats[0].textContent = summary.containers.total || 0;
        if (stats[1]) stats[1].textContent = summary.containers.in_stock || 0;
        if (stats[2]) stats[2].textContent = summary.containers.with_customer || 0;
        if (stats[3]) stats[3].textContent = summary.containers.damaged || 0;

        if (lowStock.has_alert) {
            const banner = document.getElementById('low-stock-warning');
            if (banner) banner.style.display = 'flex';
        }

        renderContainers(containers);
    } catch (err) {
        console.error(err);
        AquaAPI.showToast('Failed to load inventory', 'error');
    }
}

function renderContainers(containers) {
    const tbody = document.querySelector('.data-table tbody');
    if (!tbody) return;

    if (!containers.length) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:40px; color:#94a3b8;">No containers</td></tr>`;
        return;
    }

    tbody.innerHTML = containers.map(c => `
        <tr>
            <td><strong>BTL-${String(c.container_id).padStart(3,'0')}</strong></td>
            <td><code>${c.container_code || '—'}</code></td>
            <td>${c.type}</td>
            <td><span class="status-badge status-${c.status.toLowerCase().replace(/ /g,'-')}">${c.status}</span></td>
            <td>${AquaAPI.formatDate(c.last_movement)}</td>
            <td>${c.customer_name || c.driver_name || '—'}</td>
            <td>
                <div class="action-btns">
                    <button class="btn btn-sm btn-primary" onclick="viewContainer(${c.container_id})">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function initFilters() {
    const search = document.querySelector('.search-bar input');
    const filters = document.querySelectorAll('.filter-select');

    function apply() {
        const q = (search?.value || '').toLowerCase();
        const status = filters[0]?.value || '';
        const type = filters[1]?.value || '';

        let filtered = [...allContainers];
        if (q) filtered = filtered.filter(c =>
            (c.container_code || '').toLowerCase().includes(q) ||
            String(c.container_id).includes(q)
        );
        if (status) filtered = filtered.filter(c => c.status === status);
        if (type) filtered = filtered.filter(c => c.type === type);

        renderContainers(filtered);
    }

    search?.addEventListener('input', apply);
    filters.forEach(f => f.addEventListener('change', apply));
}

function initButtons() {
    document.getElementById('log-new-bottle')?.addEventListener('click', async function() {
        const type = prompt('Enter type (Slim, Round, 5-Gallon):');
        if (!type) return;
        try {
            const res = await AquaAPI.InventoryAPI.addContainer({ type });
            AquaAPI.showToast(`Logged: ${res.container_code}`, 'success');
            await loadInventory();
        } catch (err) { AquaAPI.showToast(err.message, 'error'); }
    });

    document.getElementById('record-return')?.addEventListener('click', async function() {
        const code = prompt('Enter container code to mark returned:');
        if (!code) return;
        try {
            await AquaAPI.InventoryAPI.recordReturn(code);
            AquaAPI.showToast('Container returned', 'success');
            await loadInventory();
        } catch (err) { AquaAPI.showToast(err.message, 'error'); }
    });
}

function viewContainer(id) {
    const c = allContainers.find(x => x.container_id === id);
    if (!c) return;
    alert(`Container Details\n\nID: BTL-${String(c.container_id).padStart(3,'0')}\nCode: ${c.container_code}\nType: ${c.type}\nStatus: ${c.status}\nLast Movement: ${AquaAPI.formatDateTime(c.last_movement)}\n\nCurrent Holder: ${c.customer_name || c.driver_name || 'In Stock'}`);
}

window.viewContainer = viewContainer;