// ============================================================
// AquaPro - Driver Mobile (driver-mobile.html)
// ============================================================

let currentDriverId = null;

document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚚 Driver app loading...');

    const user = AquaAPI.requireAuth(['driver']);
    if (!user) return;

    console.log('✅ Driver authenticated:', user.full_name);

    currentDriverId = user.user_id;

    // Greeting
    const greetEl = document.querySelector('.driver-greeting h1');
    if (greetEl) {
        const hour = new Date().getHours();
        const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
        greetEl.textContent = `${greet}, ${user.full_name.split(' ')[0]}`;
    }

    await loadDeliveries();
});

async function loadDeliveries() {
    try {
        console.log('🔄 Loading deliveries for driver', currentDriverId);

        const deliveries = await AquaAPI.DeliveryAPI.byDriver(currentDriverId);
        console.log('📦 Deliveries:', deliveries);

        const container = document.querySelector('.deliveries-container');
        if (!container) {
            console.error('❌ No .deliveries-container found');
            return;
        }

        const completed = deliveries.filter(d => d.delivered_at);
        const pending = deliveries.filter(d => !d.delivered_at);
        const routeStops = document.querySelector('[data-route-stops]');
        const routeCompleted = document.querySelector('[data-route-completed]');
        if (routeStops) routeStops.textContent = `${deliveries.length} ${deliveries.length === 1 ? 'stop' : 'stops'} today`;
        if (routeCompleted) routeCompleted.textContent = `${completed.length} completed`;

        // Update status text
        const statusText = document.querySelector('.driver-status-text');
        if (statusText) {
            statusText.textContent = `On Duty • ${completed.length} of ${deliveries.length} deliveries completed`;
        }

        const active = pending[0];
        let html = `
            <div class="deliveries-heading">
                <div>
                    <span class="eyebrow">YOUR WORKDAY</span>
                    <h2>Today's Deliveries</h2>
                    <p>Stay on schedule and keep every customer updated.</p>
                </div>
            </div>`;

        // Active delivery
        if (active) {
            const nextCheckpoint = getNextCheckpoint(active);
            html += `
                <div class="delivery-card active" data-order-id="${active.order_id}">
                    <div class="delivery-header">
                        <span class="stop-number">Stop 1 of ${pending.length}</span>
                        <span class="delivery-status status-active">${nextCheckpoint.label}</span>
                    </div>
                    <div class="delivery-body">
                        <h3>${active.customer_name}</h3>
                        <p class="address"><i class="fas fa-map-marker-alt"></i> ${active.address || ''}, Brgy. ${active.barangay || ''}</p>
                        <div class="items"><span class="item-tag">${active.items || '—'}</span></div>
                        <div class="customer-contact">
                            <a href="tel:${active.contact_number}" class="call-btn">
                                <i class="fas fa-phone"></i> Call Customer
                            </a>
                        </div>
                    </div>
                    <div class="delivery-actions">
                        <button class="action-btn delivered-btn" onclick="advanceCheckpoint(${active.order_id}, '${nextCheckpoint.key}')">
                            <i class="fas fa-check-circle"></i> ${nextCheckpoint.button}
                        </button>
                        <button class="action-btn photo-btn" onclick="takePhoto(${active.order_id})">
                            <i class="fas fa-camera"></i> Take Delivery Photo
                        </button>
                    </div>
                </div>
            `;
        } else {
            html += `
                <div class="empty-state">
                    <span class="empty-icon"><i class="fas fa-check" aria-hidden="true"></i></span>
                    <h3>All Caught Up!</h3>
                    <p>No pending deliveries right now.</p>
                </div>
            `;
        }

        // Upcoming
        pending.slice(1).forEach((d, i) => {
            html += `
                <div class="delivery-card upcoming">
                    <div class="delivery-header">
                        <span class="stop-number">Stop ${i + 2} of ${pending.length}</span>
                        <span class="delivery-status status-upcoming">Upcoming</span>
                    </div>
                    <div class="delivery-body">
                        <h3>${d.customer_name}</h3>
                        <p class="address"><i class="fas fa-map-marker-alt"></i> ${d.address || ''}, Brgy. ${d.barangay || ''}</p>
                        <div class="items"><span class="item-tag">${d.items || '—'}</span></div>
                    </div>
                </div>
            `;
        });

        // Completed
        if (completed.length) {
            html += `
                <div class="completed-section">
                    <button class="section-toggle" type="button" aria-expanded="false" aria-controls="completed-list" onclick="toggleCompleted()">
                        <i class="fas fa-check-double"></i> Completed (${completed.length})
                        <i class="fas fa-chevron-down"></i>
                    </button>
                    <div class="completed-list" id="completed-list" style="display:none;">
                        ${completed.map(d => `
                            <div class="delivery-card completed">
                                <div class="delivery-header">
                                    <span class="stop-number">#${d.order_id}</span>
                                    <span class="delivery-status status-completed">Completed</span>
                                </div>
                                <div class="delivery-body">
                                    <h3>${d.customer_name}</h3>
                                    <p class="address">Brgy. ${d.barangay}</p>
                                    <p class="completed-time">Delivered at ${new Date(d.delivered_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}</p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;
        console.log('✅ Driver app loaded');
    } catch (err) {
        console.error('❌ Driver error:', err);
        const container = document.querySelector('.deliveries-container');
        if (container) {
            container.innerHTML = `
                <div class="error-state">
                    <span class="error-icon"><i class="fas fa-triangle-exclamation" aria-hidden="true"></i></span>
                    <h3>Failed to load deliveries</h3>
                    <p>${err.message}</p>
                </div>
            `;
        }
    }
}

function getNextCheckpoint(delivery) {
    if (!delivery.checkpoint_picked_up) return { key: 'picked_up', label: 'Awaiting pickup', button: 'Mark Picked Up' };
    if (!delivery.checkpoint_en_route) return { key: 'en_route', label: 'Picked up', button: 'Start Route' };
    if (!delivery.checkpoint_at_location) return { key: 'at_location', label: 'En Route', button: 'Arrived at Customer' };
    return { key: 'delivered', label: 'At Customer Location', button: 'Mark as Delivered' };
}

async function advanceCheckpoint(orderId, checkpoint) {
    const confirmations = {
        picked_up: 'Confirm that you have picked up this order?',
        en_route: 'Start the route to the customer?',
        at_location: 'Confirm that you have arrived at the customer?',
        delivered: 'Mark this delivery as completed?'
    };
    if (!confirm(confirmations[checkpoint])) return;
    try {
        await AquaAPI.DeliveryAPI.updateCheckpoint(orderId, checkpoint);
        AquaAPI.showToast(`Delivery progress updated: ${checkpoint.replace('_', ' ')}.`, 'success');
        await loadDeliveries();
    } catch (err) {
        AquaAPI.showToast(err.message || 'Failed to update delivery', 'error');
    }
}
window.advanceCheckpoint = advanceCheckpoint;

function toggleCompleted() {
    const list = document.getElementById('completed-list');
    const toggle = document.querySelector('.section-toggle');
    if (!list || !toggle) return;
    const isExpanded = list.style.display !== 'none';
    list.style.display = isExpanded ? 'none' : 'block';
    toggle.setAttribute('aria-expanded', String(!isExpanded));
}
window.toggleCompleted = toggleCompleted;

async function markDelivered(orderId) {
    return advanceCheckpoint(orderId, 'delivered');
}
window.markDelivered = markDelivered;

function takePhoto(orderId) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';

    input.addEventListener('change', async e => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            await AquaAPI.DeliveryAPI.uploadProof(orderId, file);
            AquaAPI.showToast('Photo uploaded!', 'success');
        } catch (err) {
            AquaAPI.showToast(err.message || 'Upload failed', 'error');
        }
    });

    input.click();
}
window.takePhoto = takePhoto;