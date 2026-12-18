// ============================================================
// AquaPro - Track Delivery (tracking.html)
// Shows order progress with 4 checkpoints from thesis:
// Picked Up → En Route → At Customer Location → Delivered
// ============================================================

document.addEventListener('DOMContentLoaded', async function() {
    const user = AquaAPI.requireAuth(['customer']);
    if (!user) return;

    await loadTracking(user.user_id);
    initContactStation();
});

// ---------- LOAD TRACKING INFO ----------
async function loadTracking(userId) {
    try {
        // Get all orders to find the active one
        const history = await AquaAPI.CustomerAPI.history(userId);

        // Find active order (not delivered or cancelled)
        const active = history.orders.find(o =>
            ['Pending', 'Confirmed', 'Out for Delivery'].includes(o.status)
        );

        if (!active) {
            showNoActiveOrder();
            return;
        }

        // Fetch tracking details
        const tracking = await AquaAPI.DeliveryAPI.track(active.order_id);
        renderTracking(tracking);
    } catch (err) {
        console.error('Tracking error:', err);
    }
}

// ---------- NO ACTIVE ORDER STATE ----------
function showNoActiveOrder() {
    const container = document.querySelector('.tracking-container');
    if (!container) return;

    container.innerHTML = `
        <div class="card">
            <div class="card-body" style="text-align: center; padding: 80px 20px;">
                <i class="fas fa-truck" style="font-size: 64px; color: #cbd5e1; margin-bottom: 16px;"></i>
                <h2 style="color: #1e293b; margin-bottom: 8px;">No Active Delivery</h2>
                <p style="color: #64748b; margin-bottom: 24px;">
                    You don't have any orders in progress right now.
                </p>
                <a href="subscription.html" class="btn btn-primary">
                    <i class="fas fa-plus"></i> Place an Order
                </a>
            </div>
        </div>
    `;
}

// ---------- RENDER TRACKING INFO ----------
function renderTracking(t) {
    // ---------- HEADER ----------
    const headerP = document.querySelector('.dashboard-header p');
    if (headerP) {
        headerP.textContent = `Order #${t.order_id} — Placed on ${AquaAPI.formatDate(t.order_placed_at)}`;
    }

    // ---------- UPDATE PROGRESS STEPPER ----------
    updateProgressSteps(t);

    // ---------- DELIVERY INFORMATION SIDEBAR ----------
    const infoRows = document.querySelectorAll('.delivery-info-card .info-row');
    if (infoRows.length >= 4) {
        const driverValue = infoRows[0]?.querySelector('.info-value');
        if (driverValue) driverValue.textContent = t.driver_name || 'Not assigned yet';

        const etaValue = infoRows[1]?.querySelector('.info-value');
        if (etaValue) {
            etaValue.textContent = t.delivered_at ? 'Delivered' : 'Calculating...';
        }

        const addressValue = infoRows[2]?.querySelector('.info-value');
        if (addressValue) {
            addressValue.textContent = `${t.address || ''}, Brgy. ${t.barangay || ''}, Catarman`;
        }

        const paymentValue = infoRows[3]?.querySelector('.info-value');
        if (paymentValue) {
            paymentValue.textContent = t.payment_status === 'Paid'
                ? 'Paid — Cash on Delivery'
                : 'Cash on Delivery';
        }
    }

    // ---------- ORDER DETAILS TABLE ----------
    renderOrderTable(t);
}

// ---------- UPDATE 4-STEP PROGRESS TRACKER ----------
function updateProgressSteps(t) {
    const steps = document.querySelectorAll('.progress-tracker-large .progress-step');
    if (!steps.length) return;

    const connectors = document.querySelectorAll('.progress-tracker-large .progress-connector');

    // Reset all
    steps.forEach(s => s.classList.remove('completed', 'active'));
    connectors.forEach(c => c.classList.remove('completed', 'active'));

    // ----- Step 0: Order Placed (always done) -----
    steps[0]?.classList.add('completed');
    const time0 = steps[0]?.querySelector('.step-time');
    if (time0 && t.order_placed_at) {
        time0.textContent = AquaAPI.formatDateTime(t.order_placed_at);
    }

    // ----- Step 1: Confirmed -----
    if (t.status !== 'Pending') {
        steps[1]?.classList.add('completed');
        connectors[0]?.classList.add('completed');
        const time1 = steps[1]?.querySelector('.step-time');
        if (time1) time1.textContent = AquaAPI.formatDateTime(t.order_placed_at);
    }

    // ----- Step 2: Out for Delivery (uses checkpoint_picked_up) -----
    if (t.checkpoint_picked_up || t.status === 'Out for Delivery') {
        steps[2]?.classList.add('completed');
        connectors[1]?.classList.add('completed');
        const time2 = steps[2]?.querySelector('.step-time');
        if (time2 && t.checkpoint_picked_up) {
            time2.textContent = AquaAPI.formatDateTime(t.checkpoint_picked_up);
        }
    }

    // ----- Step 3: Delivered -----
    if (t.delivered_at) {
        steps[3]?.classList.add('completed');
        connectors[2]?.classList.add('completed');
        const time3 = steps[3]?.querySelector('.step-time');
        if (time3) time3.textContent = AquaAPI.formatDateTime(t.delivered_at);
    } else {
        // Mark current step as active
        if (t.status === 'Pending') steps[0]?.classList.add('active');
        else if (t.status === 'Confirmed') steps[1]?.classList.add('active');
        else if (t.status === 'Out for Delivery') steps[2]?.classList.add('active');
    }
}

// ---------- ORDER DETAILS TABLE ----------
function renderOrderTable(t) {
    const tbody = document.querySelector('.order-table tbody');
    if (!tbody) return;

    if (!t.items || t.items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:20px; color:#94a3b8;">No items</td></tr>`;
        return;
    }

    tbody.innerHTML = t.items.map(i => `
        <tr>
            <td>${i.product_name}</td>
            <td>${i.quantity}</td>
            <td>₱${Number(i.unit_price).toFixed(2)}</td>
            <td>₱${Number(i.subtotal).toFixed(2)}</td>
        </tr>
    `).join('');

    // Update totals
    const tfoot = document.querySelector('.order-table tfoot');
    if (tfoot) {
        tfoot.innerHTML = `
            <tr><td colspan="3">Subtotal</td><td>₱${Number(t.subtotal).toFixed(2)}</td></tr>
            <tr><td colspan="3">Delivery Fee</td><td>₱${Number(t.delivery_fee).toFixed(2)}</td></tr>
            <tr class="total-row"><td colspan="3">Total</td><td>₱${Number(t.total_amount).toFixed(2)}</td></tr>
        `;
    }
}

// ---------- CONTACT STATION BUTTON ----------
function initContactStation() {
    const btn = document.getElementById('contact-station');
    if (!btn) return;

    btn.addEventListener('click', function() {
        const stationPhone = document.querySelector('.delivery-info-card')?.dataset?.stationPhone || '0551234567';
        if (confirm(`Call AquaPro Station at ${stationPhone}?`)) {
            window.open(`tel:${stationPhone}`);
        }
    });
}