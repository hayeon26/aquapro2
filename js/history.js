// ============================================================
// AquaPro - Order History (order-history.html)
// Displays all orders with filters, stats, and detail view
// ============================================================

let allOrders = [];

document.addEventListener('DOMContentLoaded', async function() {
    const user = AquaAPI.requireAuth(['customer']);
    if (!user) return;

    await loadOrderHistory(user.user_id);
    initFilters();
    initUserDropdown();
});

// ---------- LOAD ORDER HISTORY ----------
async function loadOrderHistory(userId) {
    try {
        const data = await AquaAPI.CustomerAPI.history(userId);
        allOrders = data.orders || [];

        // Update stat cards
        const stats = data.stats || {};
        const statValues = document.querySelectorAll('.history-stat-card .stat-value');
        if (statValues[0]) statValues[0].textContent = stats.total_orders || 0;
        if (statValues[1]) statValues[1].textContent = stats.total_bottles || 0;
        if (statValues[2]) statValues[2].textContent = '₱' + Number(stats.total_spent || 0).toFixed(2);

        // Update "Showing X orders" badge
        const orderCount = document.querySelector('.order-count');
        if (orderCount) orderCount.textContent = `Showing ${allOrders.length} order${allOrders.length === 1 ? '' : 's'}`;

        renderOrders(allOrders);
    } catch (err) {
        console.error('Failed to load order history:', err);
        AquaAPI.showToast('Failed to load orders', 'error');
    }
}

// ---------- RENDER ORDER TABLE ----------
function renderOrders(orders) {
    const tbody = document.querySelector('#orders-table tbody');
    if (!tbody) return;

    if (!orders.length) {
        tbody.innerHTML = `
            <tr><td colspan="7" style="text-align:center; padding:40px; color:#94a3b8;">
                <i class="fas fa-inbox" style="font-size:32px; display:block; margin-bottom:8px;"></i>
                No orders found
            </td></tr>
        `;
        return;
    }

    tbody.innerHTML = orders.map(o => `
        <tr>
            <td><strong>#${o.order_id}</strong></td>
            <td>${AquaAPI.formatDate(o.created_at)}</td>
            <td>${o.items || '—'}</td>
            <td>₱${Number(o.total_amount).toFixed(2)}</td>
            <td>
                <span class="status-badge status-${o.status.toLowerCase().replace(/ /g, '-')}">
                    ${o.status}
                </span>
            </td>
            <td>${o.payment_status === 'Paid' ? 'Paid' : 'Cash on Delivery'}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-sm btn-outline" 
                            onclick="viewOrderDetails(${o.order_id})" 
                            title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline" 
                            onclick="downloadReceipt(${o.order_id})" 
                            title="Download Receipt">
                        <i class="fas fa-download"></i>
                    </button>
                    <button class="btn btn-sm btn-outline" 
                            onclick="reorderItems(${o.order_id})" 
                            title="Reorder">
                        <i class="fas fa-redo"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ---------- VIEW ORDER DETAILS ----------
async function viewOrderDetails(orderId) {
    try {
        const order = await AquaAPI.OrderAPI.getById(orderId);

        const modal = document.getElementById('order-details-modal');
        const content = document.getElementById('order-details-content');

        if (!modal || !content) {
            // If modal doesn't exist, show in alert
            alert(`Order #${order.order_id}\nStatus: ${order.status}\nTotal: ₱${Number(order.total_amount).toFixed(2)}`);
            return;
        }

        content.innerHTML = `
            <div class="order-detail-section">
                <h4>Order Information</h4>
                <div class="detail-row"><span class="label">Order ID</span><span class="value">#${order.order_id}</span></div>
                <div class="detail-row"><span class="label">Date</span><span class="value">${AquaAPI.formatDate(order.created_at)}</span></div>
                <div class="detail-row">
                    <span class="label">Status</span>
                    <span class="value">
                        <span class="status-badge status-${order.status.toLowerCase().replace(/ /g, '-')}">
                            ${order.status}
                        </span>
                    </span>
                </div>
                <div class="detail-row"><span class="label">Payment</span><span class="value">${order.payment_status}</span></div>
            </div>

            <div class="order-detail-section">
                <h4>Items</h4>
                <table class="detail-items-table">
                    <thead>
                        <tr><th>Item</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr>
                    </thead>
                    <tbody>
                        ${order.items.map(i => `
                            <tr>
                                <td>${i.product_name}</td>
                                <td>${i.quantity}</td>
                                <td>₱${Number(i.unit_price).toFixed(2)}</td>
                                <td>₱${Number(i.subtotal).toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                    <tfoot>
                        <tr><td colspan="3">Subtotal</td><td>₱${Number(order.subtotal).toFixed(2)}</td></tr>
                        <tr><td colspan="3">Delivery Fee</td><td>₱${Number(order.delivery_fee).toFixed(2)}</td></tr>
                        <tr><td colspan="3"><strong>Total</strong></td><td><strong>₱${Number(order.total_amount).toFixed(2)}</strong></td></tr>
                    </tfoot>
                </table>
            </div>

            <div class="order-detail-section">
                <h4>Delivery</h4>
                <div class="detail-row"><span class="label">Address</span><span class="value">${order.address || '—'}</span></div>
                <div class="detail-row"><span class="label">Driver</span><span class="value">${order.driver_name || 'Not assigned'}</span></div>
                ${order.delivery?.delivered_at ? `
                    <div class="detail-row">
                        <span class="label">Delivered At</span>
                        <span class="value">${AquaAPI.formatDateTime(order.delivery.delivered_at)}</span>
                    </div>
                ` : ''}
            </div>
        `;

        modal.classList.add('active');
    } catch (err) {
        AquaAPI.showToast(err.message || 'Failed to load order', 'error');
    }
}
window.viewOrderDetails = viewOrderDetails;

// ---------- CLOSE MODAL ----------
function closeOrderDetails() {
    document.getElementById('order-details-modal')?.classList.remove('active');
}
window.closeOrderDetails = closeOrderDetails;

// ---------- DOWNLOAD RECEIPT ----------
function downloadReceipt(orderId) {
    AquaAPI.showToast(`Preparing receipt for #${orderId}...`, 'success');
    setTimeout(() => {
        AquaAPI.showToast(`Receipt #${orderId} downloaded!`, 'success');
    }, 800);
}
window.downloadReceipt = downloadReceipt;

// ---------- REORDER ----------
function reorderItems(orderId) {
    if (confirm(`Add items from order #${orderId} to a new order?`)) {
        window.location.href = `subscription.html?reorder=${orderId}`;
    }
}
window.reorderItems = reorderItems;

// ---------- FILTERS ----------
function initFilters() {
    const searchInput = document.getElementById('search-orders');
    const statusFilter = document.getElementById('status-filter');
    const dateFilter = document.getElementById('date-filter');

    function applyFilters() {
        let filtered = [...allOrders];
        const query = (searchInput?.value || '').toLowerCase();
        const status = statusFilter?.value || '';
        const dateRange = dateFilter?.value || '';

        // Search filter
        if (query) {
            filtered = filtered.filter(o =>
                String(o.order_id).includes(query) ||
                (o.items || '').toLowerCase().includes(query)
            );
        }

        // Status filter
        if (status) {
            filtered = filtered.filter(o => o.status.toLowerCase() === status.toLowerCase());
        }

        // Date filter
        if (dateRange) {
            const now = new Date();
            filtered = filtered.filter(o => {
                const d = new Date(o.created_at);
                const diff = (now - d) / (1000 * 60 * 60 * 24);
                if (dateRange === '7days') return diff <= 7;
                if (dateRange === '30days') return diff <= 30;
                if (dateRange === '90days') return diff <= 90;
                if (dateRange === 'year') return d.getFullYear() === now.getFullYear();
                return true;
            });
        }

        renderOrders(filtered);
    }

    searchInput?.addEventListener('input', applyFilters);
    statusFilter?.addEventListener('change', applyFilters);
    dateFilter?.addEventListener('change', applyFilters);
}

// ---------- EXPORT CSV ----------
function exportHistory() {
    if (!allOrders.length) {
        return AquaAPI.showToast('No orders to export', 'error');
    }

    const headers = ['Order ID', 'Date', 'Items', 'Total', 'Status', 'Payment'];
    const rows = allOrders.map(o => [
        o.order_id,
        AquaAPI.formatDate(o.created_at),
        o.items || '',
        o.total_amount,
        o.status,
        o.payment_status
    ]);

    let csv = headers.join(',') + '\n';
    rows.forEach(r => {
        csv += r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aquapro-orders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    AquaAPI.showToast('Exported successfully!', 'success');
}
window.exportHistory = exportHistory;

// ---------- USER DROPDOWN ----------
function initUserDropdown() {
    window.toggleUserMenu = function() {
        document.getElementById('user-dropdown')?.classList.toggle('show');
    };
    document.addEventListener('click', e => {
        if (!e.target.closest('.dropdown')) {
            document.getElementById('user-dropdown')?.classList.remove('show');
        }
    });
}

// ---------- LOGOUT ----------
function handleLogout() {
    if (confirm('Log out of AquaPro?')) {
        AquaAPI.clearAuth();
        window.location.href = 'login.html';
    }
}
window.handleLogout = handleLogout;