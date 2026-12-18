// ============================================================
// AquaPro - Water Quality (water-quality.html)
// Public page — no login required
// ============================================================

document.addEventListener('DOMContentLoaded', async function() {
    try {
        const data = await AquaAPI.QualityAPI.get();

        if (!data.report) {
            console.log('No quality report available');
            return;
        }

        const subtitle = document.querySelector('.section-subtitle');
        if (subtitle) {
            subtitle.textContent = `Tested on ${AquaAPI.formatDate(data.report.report_date)} | Certificate #: ${data.report.certificate_number}`;
        }

        const tbody = document.querySelector('.lab-table tbody');
        if (tbody) {
            tbody.innerHTML = data.details.map(d => `
                <tr>
                    <td>${d.parameter}</td>
                    <td>${d.result}</td>
                    <td>${d.acceptable_standard}</td>
                    <td><span class="badge badge-pass">${d.status}</span></td>
                </tr>
            `).join('');
        }
    } catch (err) {
        console.error('Quality load failed:', err);
    }
});