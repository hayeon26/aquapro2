// ============================================================
// AquaPro - Admin Drivers Management (admin-drivers.html)
// ============================================================

let allDrivers = [];

document.addEventListener('DOMContentLoaded', async function() {
    if (!AquaAPI.requireAuth(['admin', 'staff'])) return;
    await loadDrivers();
});

async function loadDrivers() {
    try {
        const drivers = await AquaAPI.DeliveryAPI.allDrivers();
        allDrivers = drivers;
        const grid = document.querySelector('.drivers-grid');
        if (!grid) return;

        if (!drivers.length) {
            grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:60px; color:#94a3b8;">
                <i class="fas fa-users" style="font-size:48px; margin-bottom:12px; display:block;"></i>
                <p>No drivers registered</p>
            </div>`;
            return;
        }

        grid.innerHTML = drivers.map(d => {
            const initials = d.full_name.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase();
            const isOnRoute = d.active_orders > 0;
            const statusClass = isOnRoute ? 'on-route' : (d.is_active ? 'available' : 'off-duty');
            const statusLabel = isOnRoute ? 'On Route' : (d.is_active ? 'Available' : 'Off Duty');

            return `
                <div class="driver-profile-card ${!d.is_active ? 'off-duty' : ''}">
                    <div class="driver-avatar">
                        <span>${initials}</span>
                        <span class="status-dot ${d.is_active ? 'online' : 'offline'}"></span>
                    </div>
                    <h3>${d.full_name}</h3>
                    <span class="driver-role">Delivery Driver</span>
                    <div class="driver-stats">
                        <div class="driver-stat">
                            <span class="stat-value">${d.today_completed || 0}/${d.today_total || 0}</span>
                            <span class="stat-label">Today's Deliveries</span>
                        </div>
                        <div class="driver-stat">
                            <span class="stat-value">${d.completion_rate || 0}%</span>
                            <span class="stat-label">Completion Rate</span>
                        </div>
                    </div>
                    <div class="driver-status-badge ${statusClass}">${statusLabel}</div>
                    <div class="driver-contact">
                        <p><i class="fas fa-phone"></i> ${d.phone_number}</p>
                    </div>
                    <div class="driver-actions">
                        <button class="btn btn-outline btn-sm" onclick="viewRoute(${d.user_id})">
                            <i class="fas fa-route"></i> View Route
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="viewHistory(${d.user_id}, '${d.full_name}')">
                            <i class="fas fa-history"></i> History
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error(err);
        AquaAPI.showToast('Failed to load drivers', 'error');
    }
}

function viewRoute(driverId) {
    window.location.href = `delivery-management.html?driver=${encodeURIComponent(driverId)}`;
}

function viewHistory(driverId, name) {
    const driver = allDrivers.find(item => Number(item.user_id) === Number(driverId));
    if (!driver) return AquaAPI.showToast('Driver details are no longer available. Refresh the page.', 'error');
    alert(`Delivery history — ${name}\n\nCompleted deliveries: ${driver.total_completed || 0}\nTotal assigned: ${driver.total_orders || 0}\nCompletion rate: ${driver.completion_rate || 0}%`);
}

window.viewRoute = viewRoute;
window.viewHistory = viewHistory;