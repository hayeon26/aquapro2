// ============================================================
// AquaPro - Customer Dashboard (dashboard.html)
// ============================================================

document.addEventListener('DOMContentLoaded', async function() {
    console.log('📊 Dashboard loading...');

    const user = AquaAPI.requireAuth(['customer']);
    if (!user) return;

    console.log('✅ User authenticated:', user.full_name);

    // Set customer name
    const nameEl = document.getElementById('customer-name');
    if (nameEl) nameEl.textContent = user.full_name.split(' ')[0];

    initNotificationBell();
    await loadDashboard(user.user_id);
});

async function loadDashboard(userId) {
    try {
        console.log('🔄 Loading dashboard data...');

        const [profile, history, stats] = await Promise.all([
            AquaAPI.CustomerAPI.profile(userId),
            AquaAPI.CustomerAPI.history(userId),
            AquaAPI.CustomerAPI.stats(userId)
        ]);

        console.log('📦 Profile:', profile);
        console.log('📦 History:', history);
        console.log('📦 Stats:', stats);

        // Update stat cards
        const statValues = document.querySelectorAll('.stat-card .stat-value');
        if (statValues[0]) statValues[0].textContent = stats.total_orders || 0;
        if (statValues[1]) {
            statValues[1].textContent = (profile.subscriptions?.length || 0) > 0
                ? 'Active' : 'None';
        }
        if (statValues[2]) statValues[2].textContent = stats.total_bottles_ordered || 0;

        const activeSubscription = (profile.subscriptions || []).find(sub => sub.status === 'Active');
        const nextDelivery = document.querySelector('.next-delivery-card');
        if (nextDelivery) {
            const date = nextDelivery.querySelector('.delivery-date');
            const time = nextDelivery.querySelector('.delivery-time');
            const badge = nextDelivery.querySelector('.status-badge');
            const items = nextDelivery.querySelector('.delivery-items');
            if (activeSubscription) {
                if (date) date.textContent = AquaAPI.formatDate(activeSubscription.next_refill_date);
                if (time) time.textContent = `Repeats ${activeSubscription.frequency}`;
                if (badge) badge.textContent = 'Active';
                if (items) items.textContent = `${activeSubscription.quantity} × ${activeSubscription.product_name}`;
            } else {
                if (date) date.textContent = 'No scheduled delivery';
                if (time) time.textContent = 'Create a scheduled order to set a delivery date';
                if (badge) badge.textContent = 'Not scheduled';
                if (items) items.textContent = '';
            }
        }

        // Find active order
        const activeOrder = (history.orders || []).find(o =>
            ['Pending', 'Confirmed', 'Out for Delivery'].includes(o.status)
        );

        if (activeOrder) {
            const orderNum = document.querySelector('.order-number');
            if (orderNum) orderNum.textContent = `Order #${activeOrder.order_id}`;
            updateOrderTracker(activeOrder);
            const tracker = document.querySelector('.tracker-info p');
            if (tracker) tracker.innerHTML = `Your order is <strong>${activeOrder.status}</strong>`;
            const trackerCard = document.querySelector('.order-tracker-card');
            if (trackerCard) trackerCard.hidden = false;
        } else {
            const trackerCard = document.querySelector('.order-tracker-card');
            if (trackerCard) trackerCard.hidden = true;
        }

        console.log('✅ Dashboard loaded');
    } catch (err) {
        console.error('❌ Dashboard error:', err);
        AquaAPI.showToast(err.message || 'Could not load dashboard data.', 'error');
    }
}

function updateOrderTracker(order) {
    const steps = document.querySelectorAll('.progress-step');
    const lines = document.querySelectorAll('.progress-line');

    const statusMap = {
        'Pending': 0,
        'Confirmed': 1,
        'Out for Delivery': 2,
        'Delivered': 3
    };

    const currentIdx = statusMap[order.status] ?? 0;

    steps.forEach((step, i) => {
        step.classList.remove('completed', 'active');
        if (i < currentIdx) step.classList.add('completed');
        else if (i === currentIdx) step.classList.add('active');
    });

    lines.forEach((line, i) => {
        line.classList.remove('completed', 'active');
        if (i < currentIdx) line.classList.add('completed');
        else if (i === currentIdx) line.classList.add('active');
    });
}

function initNotificationBell() {
    const bell = document.querySelector('.notification-bell');
    if (!bell) return;

    bell.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
            const data = await AquaAPI.MiscAPI.notifications();
            const badge = bell.querySelector('.notification-badge');
            if (badge) badge.textContent = data.unread_count || 0;
            renderNotifications(data.notifications);
        } catch (err) {
            AquaAPI.showToast(err.message || 'Could not load notifications.', 'error');
        }
    });

    document.addEventListener('click', () => {
        document.querySelector('.notification-dropdown')?.classList.remove('show');
    });
}

function renderNotifications(notifications) {
    const dropdown = document.querySelector('.notification-dropdown');
    if (!dropdown) return;

    if (!notifications || notifications.length === 0) {
        dropdown.innerHTML = `
            <div style="padding: 30px; text-align: center; color: #94a3b8;">
                <i class="fas fa-bell-slash" style="font-size: 24px; margin-bottom: 8px;"></i>
                <p>No notifications</p>
            </div>
        `;
    } else {
        dropdown.innerHTML = notifications.slice(0, 5).map(n => `
            <div class="notification-item ${n.is_read ? '' : 'unread'}">
                <i class="fas fa-bell text-primary"></i>
                <div>
                    <p>${n.title}</p>
                    <small>${AquaAPI.formatDateTime(n.created_at)}</small>
                </div>
            </div>
        `).join('');
    }
    dropdown.classList.add('show');
}