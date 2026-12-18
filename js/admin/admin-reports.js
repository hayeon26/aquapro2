// ============================================================
// AquaPro - Admin Reports & Analytics (admin-reports.html)
// ============================================================

document.addEventListener('DOMContentLoaded', async function() {
    if (!AquaAPI.requireAuth(['admin', 'staff'])) return;

    initPeriodSelector();
    initExportButton();
    await loadReports('7days');
});

async function loadReports(period) {
    try {
        const [summary, sales, products, drivers, growth] = await Promise.all([
            AquaAPI.ReportAPI.summary(period),
            AquaAPI.ReportAPI.dailySales(),
            AquaAPI.ReportAPI.topProducts(),
            AquaAPI.ReportAPI.driverPerformance(),
            AquaAPI.ReportAPI.customerGrowth()
        ]);

        const stats = document.querySelectorAll('.stat-card .stat-value');
        if (stats[0]) stats[0].textContent = summary.total_orders || 0;
        if (stats[1]) stats[1].textContent = '₱' + Number(summary.total_revenue || 0).toFixed(2);
        if (stats[2]) stats[2].textContent = summary.active_customers || 0;
        if (stats[3]) stats[3].textContent = (summary.delivery_rate || 0) + '%';

        renderSalesChart(sales);
        renderTopProducts(products);
        renderCustomerGrowth(growth);
        renderDriverPerformance(drivers);
    } catch (err) {
        console.error('Reports error:', err);
        AquaAPI.showToast('Failed to load reports', 'error');
    }
}

function renderSalesChart(data) {
    const chart = document.querySelector('.bar-chart');
    if (!chart || !data.length) return;
    const max = Math.max(...data.map(d => Number(d.sales)), 1);
    chart.innerHTML = data.map(d => `
        <div class="bar-group">
            <div class="bar" style="height:${(d.sales/max)*100}%">
                <span class="bar-value">₱${Number(d.sales).toFixed(0)}</span>
            </div>
            <span class="bar-label">${d.day_name?.substring(0,3)}</span>
        </div>
    `).join('');
}

function renderTopProducts(products) {
    const tables = document.querySelectorAll('.data-table');
    const table = tables[0];
    if (!table) return;
    const tbody = table.querySelector('tbody');
    if (!tbody) return;

    tbody.innerHTML = products.map(p => `
        <tr>
            <td>${p.product_name}</td>
            <td>${p.qty_sold}</td>
            <td>₱${Number(p.revenue).toFixed(2)}</td>
        </tr>
    `).join('');
}

function renderCustomerGrowth(data) {
    const charts = document.querySelectorAll('.bar-chart');
    const chart = charts[1];
    if (!chart || !data.length) return;

    const max = Math.max(...data.map(d => d.new_customers), 1);
    chart.innerHTML = data.map(d => `
        <div class="bar-group">
            <div class="bar" style="height:${(d.new_customers/max)*100}%">
                <span class="bar-value">${d.new_customers}</span>
            </div>
            <span class="bar-label">${d.month_name}</span>
        </div>
    `).join('');
}

function renderDriverPerformance(drivers) {
    const tables = document.querySelectorAll('.data-table');
    const table = tables[1];
    if (!table) return;
    const tbody = table.querySelector('tbody');
    if (!tbody) return;

    tbody.innerHTML = drivers.map(d => `
        <tr>
            <td>${d.full_name}</td>
            <td>${d.total_deliveries || 0}</td>
            <td>${d.completion_rate || 0}%</td>
        </tr>
    `).join('');
}

function initPeriodSelector() {
    const select = document.querySelector('.filter-select');
    select?.addEventListener('change', function() {
        const map = {
            'Last 7 Days': '7days',
            'Last 30 Days': '30days',
            'This Month': 'month'
        };
        loadReports(map[this.value] || '7days');
    });
}

function initExportButton() {
    document.querySelector('.header-actions .btn-primary')?.addEventListener('click', async function() {
        try {
            await AquaAPI.ReportAPI.generate('monthly');
            AquaAPI.showToast('Monthly report generated!', 'success');
        } catch (err) {
            AquaAPI.showToast(err.message, 'error');
        }
    });
}