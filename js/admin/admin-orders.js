// ============================================================
// AquaPro - Admin Orders Management (admin-orders.html)
// ============================================================

let allOrders = [];

document.addEventListener('DOMContentLoaded', async function() {
    if (!AquaAPI.requireAuth(['admin', 'staff'])) return;

    await loadOrders();
    initSelectAll();
    initFilters();
    document.getElementById('new-order-form')?.addEventListener('submit', createOrder);
});

async function loadOrders() {
    try {
        allOrders = await AquaAPI.OrderAPI.getAll();
        const customerFilter = new URLSearchParams(window.location.search).get('customer');
        if (customerFilter) {
            allOrders = allOrders.filter(order => Number(order.customer_user_id) === Number(customerFilter));
        }
        renderOrders(allOrders);
    } catch (err) {
        console.error(err);
        AquaAPI.showToast('Failed to load orders', 'error');
    }
}

function renderOrders(orders) {
    const tbody = document.querySelector('.data-table tbody');
    if (!tbody) return;

    if (!orders.length) {
        tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:40px; color:#94a3b8;">No orders found</td></tr>`;
        return;
    }

    tbody.innerHTML = orders.map(o => `
        <tr>
            <td><input type="checkbox" class="order-check" data-id="${o.order_id}"></td>
            <td><strong>#${o.order_id}</strong></td>
            <td>${o.customer_name}</td>
            <td>${o.contact_number}</td>
            <td>Brgy. ${o.barangay}</td>
            <td>${o.items || '—'}</td>
            <td>₱${Number(o.total_amount).toFixed(2)}</td>
            <td>${AquaAPI.formatDate(o.created_at)}</td>
            <td><span class="status-badge status-${o.status.toLowerCase().replace(/ /g,'-')}">${o.status}</span></td>
            <td>
                <div class="action-btns">
                    <button class="btn btn-sm btn-primary" onclick="viewOrder(${o.order_id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline" onclick="updateStatus(${o.order_id})" title="Update">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn btn-sm btn-outline" onclick="printReceipt(${o.order_id})" title="Print">
                        <i class="fas fa-print"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function initSelectAll() {
    const selectAll = document.getElementById('select-all');
    if (!selectAll) return;
    selectAll.addEventListener('change', function() {
        document.querySelectorAll('.order-check').forEach(cb => cb.checked = this.checked);
    });
}

function initFilters() {
    const filters = document.querySelectorAll('.filter-select');
    filters.forEach(f => f.addEventListener('change', applyFilters));

    const search = document.querySelector('.search-bar input');
    search?.addEventListener('input', applyFilters);

    function applyFilters() {
        const selects = document.querySelectorAll('.filter-select');
        const status = selects[0]?.value || '';
        const dateFilter = selects[1]?.value || '';
        const searchTerm = (document.querySelector('.search-bar input')?.value || '').toLowerCase();

        let filtered = [...allOrders];

        if (status) filtered = filtered.filter(o => o.status === status);
        if (searchTerm) {
            filtered = filtered.filter(o =>
                o.customer_name.toLowerCase().includes(searchTerm) ||
                String(o.order_id).includes(searchTerm)
            );
        }
        if (dateFilter) {
            const now = new Date();
            filtered = filtered.filter(o => {
                const d = new Date(o.created_at);
                const diff = (now - d) / (1000 * 60 * 60 * 24);
                if (dateFilter === 'today') return diff < 1;
                if (dateFilter === 'week') return diff <= 7;
                if (dateFilter === 'month') return diff <= 30;
                return true;
            });
        }

        renderOrders(filtered);
    }
}

async function viewOrder(orderId) {
    try {
        const o = await AquaAPI.OrderAPI.getById(orderId);
        const items = o.items.map(i => `• ${i.quantity}x ${i.product_name}`).join('\n');
        alert(`Order #${o.order_id}\n\nCustomer: ${o.customer_name}\nPhone: ${o.contact_number}\nAddress: ${o.address}, Brgy. ${o.barangay}\n\nItems:\n${items}\n\nTotal: ₱${Number(o.total_amount).toFixed(2)}\nStatus: ${o.status}\nDriver: ${o.driver_name || 'Not assigned'}`);
    } catch (err) {
        AquaAPI.showToast(err.message, 'error');
    }
}

async function updateStatus(orderId) {
    const statuses = ['Pending', 'Confirmed', 'Out for Delivery', 'Delivered', 'Cancelled'];
    const newStatus = prompt(`Update status for #${orderId}?\n\nOptions: ${statuses.join(', ')}`);
    if (!newStatus) return;
    if (!statuses.includes(newStatus)) {
        return AquaAPI.showToast('Invalid status', 'error');
    }

    try {
        await AquaAPI.OrderAPI.updateStatus(orderId, newStatus);
        AquaAPI.showToast(`Order #${orderId} → ${newStatus}`, 'success');
        await loadOrders();
    } catch (err) {
        AquaAPI.showToast(err.message, 'error');
    }
}

function printReceipt(orderId) {
    AquaAPI.showToast(`Printing receipt #${orderId}...`, 'success');
}

function openNewOrderModal() {
    const modal = document.getElementById('new-order-modal');
    if (!modal) return;
    modal.classList.add('active');
    loadNewOrderOptions();
}
window.openNewOrderModal = openNewOrderModal;

function closeNewOrderModal() {
    document.getElementById('new-order-modal')?.classList.remove('active');
}
window.closeNewOrderModal = closeNewOrderModal;

async function loadNewOrderOptions() {
    const customerSelect = document.getElementById('new-order-customer');
    const productsContainer = document.getElementById('new-order-items');
    if (!customerSelect || !productsContainer) return;
    try {
        const [customers, catalog] = await Promise.all([
            AquaAPI.CustomerAPI.all(),
            AquaAPI.ProductAPI.all()
        ]);
        customerSelect.replaceChildren(new Option('Choose a customer', ''));
        customers.forEach(customer => {
            customerSelect.add(new Option(`${customer.full_name} — ${customer.barangay}`, customer.customer_id));
        });
        productsContainer.replaceChildren();
        catalog.products.forEach(product => {
            const label = document.createElement('label');
            label.className = 'new-order-product';
            const title = document.createElement('span');
            title.textContent = `${product.product_name} — ${AquaAPI.formatPeso(product.price_per_unit)}`;
            const quantity = document.createElement('input');
            quantity.type = 'number';
            quantity.min = '0';
            quantity.max = '100';
            quantity.value = '0';
            quantity.dataset.productId = product.product_id;
            quantity.setAttribute('aria-label', `${product.product_name} quantity`);
            label.append(title, quantity);
            productsContainer.append(label);
        });
        const date = document.getElementById('new-order-date');
        if (date) {
            const today = new Date().toISOString().slice(0, 10);
            date.min = today;
            if (!date.value) date.value = today;
        }
    } catch (err) {
        productsContainer.textContent = err.message || 'Could not load customers and products.';
        AquaAPI.showToast(err.message || 'Could not load order options.', 'error');
    }
}

async function createOrder(event) {
    event.preventDefault();
    const customerId = Number(document.getElementById('new-order-customer')?.value);
    const items = [...document.querySelectorAll('#new-order-items input[data-product-id]')]
        .map(input => ({ product_id: Number(input.dataset.productId), quantity: Number(input.value) }))
        .filter(item => item.quantity > 0);
    if (!customerId || !items.length) {
        return AquaAPI.showToast('Choose a customer and at least one product.', 'error');
    }
    const button = this.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
        await AquaAPI.OrderAPI.create({
            customer_id: customerId,
            items,
            delivery_scheduled_at: document.getElementById('new-order-date').value,
            time_slot: document.getElementById('new-order-slot').value,
            delivery_notes: document.getElementById('new-order-notes').value.trim() || null,
            order_type: 'on-demand'
        });
        AquaAPI.showToast('Order created.', 'success');
        this.reset();
        closeNewOrderModal();
        await loadOrders();
    } catch (err) {
        AquaAPI.showToast(err.message || 'Could not create order.', 'error');
    } finally {
        button.disabled = false;
    }
}

window.viewOrder = viewOrder;
window.updateStatus = updateStatus;
window.printReceipt = printReceipt;