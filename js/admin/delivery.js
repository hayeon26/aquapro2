// ============================================================
// AquaPro - Delivery Management (delivery-management.html)
// ============================================================

document.addEventListener('DOMContentLoaded', async function() {
    if (!AquaAPI.requireAuth(['admin', 'staff'])) return;

    await Promise.all([
        loadPendingDeliveries(),
        loadAssignedDeliveries()
    ]);
    await loadDrivers();
});

async function loadPendingDeliveries() {
    try {
        const rows = await AquaAPI.DeliveryAPI.pending();
        const container = document.querySelector('.pending-deliveries .card-body');
        if (!container) return;

        if (!rows.length) {
            container.innerHTML = `<div style="text-align:center; padding:40px; color:#94a3b8;">
                <i class="fas fa-check-circle" style="font-size:32px; margin-bottom:8px; display:block; color:#10b981;"></i>
                <p>All deliveries assigned!</p>
            </div>`;
            return;
        }

        container.innerHTML = rows.map(o => `
            <div class="order-card" data-order-id="${o.order_id}">
                <div class="order-info">
                    <strong>${o.customer_name}</strong>
                    <span class="address"><i class="fas fa-map-marker-alt"></i> Brgy. ${o.barangay}, Catarman</span>
                    <span class="items"><i class="fas fa-box"></i> ${o.items || '—'}</span>
                    <span class="time"><i class="fas fa-clock"></i> ${o.time_slot}</span>
                </div>
                <div class="assign-driver">
                    <select class="driver-select" data-order="${o.order_id}">
                        <option value="">Assign Driver...</option>
                    </select>
                    <button class="btn btn-primary btn-sm" onclick="assignDriver(${o.order_id})">Assign</button>
                </div>
            </div>
        `).join('');

        await populateDriverSelects();
    } catch (err) {
        console.error('Pending deliveries error:', err);
        AquaAPI.showToast(err.message || 'Failed to load pending deliveries.', 'error');
    }
}

async function populateDriverSelects() {
    try {
        const drivers = await AquaAPI.DeliveryAPI.allDrivers();
        const available = drivers.filter(d => d.is_active);

        document.querySelectorAll('.driver-select').forEach(select => {
            select.innerHTML = '<option value="">Assign Driver...</option>' +
                available.map(d => `<option value="${d.user_id}">${d.full_name}</option>`).join('');
        });
    } catch (err) {
        console.error(err);
        AquaAPI.showToast(err.message || 'Failed to load drivers.', 'error');
    }
}

async function loadDrivers() {
    try {
        const drivers = await AquaAPI.DeliveryAPI.allDrivers();
        const container = document.querySelector('.drivers-panel .card-body');
        if (!container) return;

        container.innerHTML = drivers.map(d => {
            const status = d.active_orders > 0 ? 'on-route' : (d.is_active ? 'available' : 'off-duty');
            const statusLabel = d.active_orders > 0 ? 'On Route' : (d.is_active ? 'Available' : 'Off Duty');
            const dotColor = status === 'available' ? 'green' : status === 'on-route' ? 'orange' : 'gray';

            return `
                <div class="driver-card ${status}">
                    <div class="driver-status">
                        <span class="status-dot ${dotColor}"></span>
                        <strong>${d.full_name}</strong>
                    </div>
                    <span class="status-text">${statusLabel}</span>
                    <span class="delivery-count">${d.today_completed || 0}/${d.today_total || 0} deliveries</span>
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error(err);
        AquaAPI.showToast(err.message || 'Failed to load active deliveries.', 'error');
    }
}

async function loadAssignedDeliveries() {
    try {
        const allOrders = await AquaAPI.OrderAPI.getAll('?status=Out for Delivery');
        const container = document.querySelector('.assigned-deliveries .card-body');
        if (!container) return;
        const driverFilter = new URLSearchParams(window.location.search).get('driver');
        const orders = driverFilter
            ? allOrders.filter(order => Number(order.driver_id) === Number(driverFilter))
            : allOrders;

        if (!orders.length) {
            container.innerHTML = `<div style="text-align:center; padding:20px; color:#94a3b8;">
                <p>No active deliveries</p>
            </div>`;
            return;
        }

        container.innerHTML = orders.map(o => `
            <div class="assigned-order">
                <span class="driver-name">${o.driver_name || 'Unassigned'}</span>
                <div class="assigned-info">
                    <strong>${o.customer_name}</strong>
                    <span>Brgy. ${o.barangay}</span>
                    <span>${o.items || '—'}</span>
                    <span class="eta">Order #${o.order_id}</span>
                </div>
            </div>
        `).join('');
    } catch (err) { console.error(err); }
}

async function assignDriver(orderId) {
    const select = document.querySelector(`.driver-select[data-order="${orderId}"]`);
    const driverId = select?.value;

    if (!driverId) return AquaAPI.showToast('Please select a driver', 'error');

    try {
        await AquaAPI.DeliveryAPI.assign(orderId, parseInt(driverId));
        AquaAPI.showToast(`Order #${orderId} assigned!`, 'success');
        await Promise.all([loadPendingDeliveries(), loadAssignedDeliveries()]);
    } catch (err) {
        AquaAPI.showToast(err.message, 'error');
    }
}

window.assignDriver = assignDriver;