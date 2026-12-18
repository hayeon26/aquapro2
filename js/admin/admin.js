// ============================================================
// AquaPro - Admin Dashboard (admin/admin.html)
// ============================================================

document.addEventListener('DOMContentLoaded', async function() {
    console.log('📊 Admin dashboard loading...');

    const user = AquaAPI.requireAuth(['admin', 'staff']);
    if (!user) return;

    console.log('✅ Admin authenticated:', user.full_name);
    const adminName = document.getElementById('admin-name');
    if (adminName) adminName.textContent = user.full_name;

    updateDateTime();
    setInterval(updateDateTime, 60000);
    initNotificationBell();
    initMobileMenu();

    await loadDashboard();
});

function updateDateTime() {
    const el = document.getElementById('current-date-time');
    if (!el) return;
    el.textContent = new Date().toLocaleString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

async function loadDashboard() {
    try {
        console.log('🔄 Loading dashboard data...');

        const [todaySummary, dailySales, recentOrders, lowStock, statusBreakdown] = await Promise.all([
            AquaAPI.OrderAPI.todaySummary(),
            AquaAPI.ReportAPI.dailySales(),
            AquaAPI.OrderAPI.getAll('?date=today'),
            AquaAPI.InventoryAPI.lowStock(),
            AquaAPI.ReportAPI.orderStatus()
        ]);

        console.log('📦 Today:', todaySummary);
        console.log('📦 Sales:', dailySales);
        console.log('📦 Recent orders:', recentOrders);
        console.log('📦 Low stock:', lowStock);
        console.log('📦 Status:', statusBreakdown);

        // Update stat cards
        const cards = document.querySelectorAll('.stat-card .stat-value');
        if (cards[0]) cards[0].textContent = todaySummary.total_orders || 0;
        if (cards[1]) cards[1].textContent = statusBreakdown.pending || 0;
        if (cards[2]) cards[2].textContent = '₱' + Number(todaySummary.total_sales || 0).toFixed(2);
        if (cards[3]) cards[3].textContent = '5';
        if (cards[4]) cards[4].textContent = lowStock.low_stock?.length || 0;

        renderRecentOrders(recentOrders);
        renderSalesChart(dailySales);
        updateStatusCircles(statusBreakdown);

        if (lowStock.has_alert) {
            const banner = document.getElementById('low-stock-warning');
            if (banner) banner.style.display = 'flex';
        }

        console.log('✅ Admin dashboard loaded');
    } catch (err) {
        console.error('❌ Dashboard error:', err);
        AquaAPI.showToast(err.message || 'Failed to load dashboard data.', 'error');
    }
}

function renderRecentOrders(orders) {
    const tbody = document.querySelector('.recent-orders-card .data-table tbody');
    if (!tbody) return;

    if (!orders || !orders.length) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:40px; color:#94a3b8;">No orders today</td></tr>`;
        return;
    }

    tbody.innerHTML = orders.slice(0, 10).map(o => `
        <tr>
            <td><strong>#${o.order_id}</strong></td>
            <td>${o.customer_name}</td>
            <td>Brgy. ${o.barangay}</td>
            <td>${o.items || '—'}</td>
            <td>₱${Number(o.total_amount).toFixed(2)}</td>
            <td><span class="status-badge status-${o.status.toLowerCase().replace(/ /g, '-')}">${o.status}</span></td>
            <td>
                <div class="action-btns">
                    <button class="btn btn-sm btn-primary" onclick="window.location.href='admin-orders.html'"><i class="fas fa-eye"></i></button>
                </div>
            </td>
        </tr>
    `).join('');
}

function renderSalesChart(data) {
    const chart = document.querySelector('.bar-chart');
    if (!chart) return;

    if (!data || !data.length) {
        chart.innerHTML = `<div style="text-align:center; padding:40px; color:#94a3b8;">No sales data</div>`;
        return;
    }

    const max = Math.max(...data.map(d => Number(d.sales)), 1);

    chart.innerHTML = data.map((d, i) => {
        const height = (Number(d.sales) / max) * 100;
        const isToday = i === data.length - 1;
        return `
            <div class="bar-group${isToday ? ' highlight' : ''}">
                <div class="bar" style="height:${height}%;">
                    <span class="bar-value">₱${Number(d.sales).toFixed(0)}</span>
                </div>
                <span class="bar-label">${d.day_name?.substring(0, 3) || ''}</span>
            </div>
        `;
    }).join('');
}

function updateStatusCircles(bd) {
    const circles = document.querySelectorAll('.status-circle');
    if (circles[0]) circles[0].textContent = bd.pending || 0;
    if (circles[1]) circles[1].textContent = bd.confirmed || 0;
    if (circles[2]) circles[2].textContent = bd.out_for_delivery || 0;
    if (circles[3]) circles[3].textContent = bd.delivered || 0;
    if (circles[4]) circles[4].textContent = bd.cancelled || 0;
}

function initNotificationBell() {
    const bell = document.querySelector('.notification-bell');
    if (!bell) return;
    bell.addEventListener('click', async function(e) {
        e.stopPropagation();
        this.querySelector('.notification-dropdown')?.classList.toggle('show');
        try {
            const data = await AquaAPI.MiscAPI.notifications();
            const badge = this.querySelector('.notification-badge');
            if (badge) badge.textContent = data.unread_count || 0;
        } catch (err) { /* silent */ }
    });
    document.addEventListener('click', () => {
        document.querySelector('.notification-dropdown')?.classList.remove('show');
    });
}

function initMobileMenu() {
    document.querySelector('.mobile-menu-btn')?.addEventListener('click', toggleSidebar);
}

function toggleSidebar() {
    document.querySelector('.sidebar')?.classList.toggle('open');
}
window.toggleSidebar = toggleSidebar;

window.toggleNotifications = function() {
    document.getElementById('notification-dropdown')?.classList.toggle('show');
};

window.showToast = function(message, type = 'success') {
    AquaAPI.showToast(message, type);
};