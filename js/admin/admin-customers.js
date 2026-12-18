// ============================================================
// AquaPro - Admin Customers Management (admin-customers.html)
// ============================================================

let allCustomers = [];

document.addEventListener('DOMContentLoaded', async function() {
    if (!AquaAPI.requireAuth(['admin', 'staff'])) return;
    await loadCustomers();
    initFilters();
});

async function loadCustomers() {
    try {
        allCustomers = await AquaAPI.CustomerAPI.all();
        renderCustomers(allCustomers);
    } catch (err) {
        console.error(err);
        AquaAPI.showToast('Failed to load customers', 'error');
    }
}

function renderCustomers(customers) {
    const tbody = document.querySelector('.data-table tbody');
    if (!tbody) return;

    if (!customers.length) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:40px; color:#94a3b8;">No customers found</td></tr>`;
        return;
    }

    tbody.innerHTML = customers.map(c => `
        <tr>
            <td>#C${String(c.customer_id).padStart(3, '0')}</td>
            <td><strong>${c.full_name}</strong></td>
            <td>${c.email}</td>
            <td>${c.contact_number}</td>
            <td>${c.barangay}</td>
            <td>${c.total_orders || 0}</td>
            <td><span class="status-badge status-${c.active_subscriptions > 0 ? 'confirmed' : 'cancelled'}">
                ${c.active_subscriptions > 0 ? 'Active' : 'Inactive'}
            </span></td>
            <td><span class="status-badge status-${c.is_active ? 'delivered' : 'pending'}">
                ${c.is_active ? 'Active' : 'Inactive'}
            </span></td>
            <td>
                <div class="action-btns">
                    <button class="btn btn-sm btn-primary" onclick="viewCustomer(${c.customer_id})">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline" onclick="viewOrders(${c.user_id})">
                        <i class="fas fa-history"></i>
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
        const barangay = filters[0]?.value || '';
        const sort = filters[1]?.value || '';

        let filtered = [...allCustomers];
        if (q) {
            filtered = filtered.filter(c =>
                c.full_name.toLowerCase().includes(q) ||
                c.email.toLowerCase().includes(q) ||
                c.contact_number.includes(q)
            );
        }
        if (barangay) filtered = filtered.filter(c => c.barangay === barangay);

        if (sort === 'name') filtered.sort((a,b) => a.full_name.localeCompare(b.full_name));
        else if (sort === 'orders') filtered.sort((a,b) => b.total_orders - a.total_orders);

        renderCustomers(filtered);
    }

    search?.addEventListener('input', apply);
    filters.forEach(f => f.addEventListener('change', apply));
}

function viewCustomer(id) {
    const c = allCustomers.find(x => x.customer_id === id);
    if (!c) return;
    alert(`Customer Details\n\nName: ${c.full_name}\nEmail: ${c.email}\nPhone: ${c.contact_number}\nBarangay: ${c.barangay}\nAddress: ${c.address || '—'}\n\nStats:\n• Total Orders: ${c.total_orders}\n• Total Spent: ₱${Number(c.total_spent || 0).toFixed(2)}\n• Active Subscriptions: ${c.active_subscriptions}`);
}

function viewOrders(userId) {
    window.location.href = `admin-orders.html?customer=${userId}`;
}

window.viewCustomer = viewCustomer;
window.viewOrders = viewOrders;