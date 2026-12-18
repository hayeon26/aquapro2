// ============================================================
// AquaPro - Subscription Management (subscription.html)
// Displays active auto-refill subscriptions
// ============================================================

document.addEventListener('DOMContentLoaded', async function() {
    const user = AquaAPI.requireAuth(['customer']);
    if (!user) return;

    await loadSubscriptions(user.user_id);
    initFrequencyToggle();
});

async function loadSubscriptions(userId) {
    try {
        const profile = await AquaAPI.CustomerAPI.profile(userId);
        const container = document.querySelector('.subscription-container');

        // If no container on this page, exit
        if (!container) return;

        if (!profile.subscriptions || profile.subscriptions.length === 0) {
            container.innerHTML = `
                <div class="card">
                    <div class="card-body" style="text-align: center; padding: 60px 20px;">
                        <i class="fas fa-sync-alt" style="font-size: 48px; color: #94a3b8; margin-bottom: 16px;"></i>
                        <h3 style="margin-bottom: 8px;">No Active Subscription</h3>
                        <p style="color: #64748b; margin-bottom: 20px;">
                            Set up auto-refill to get water delivered on schedule.
                        </p>
                        <a href="subscription.html" class="btn btn-primary">
                            <i class="fas fa-plus"></i> Create Subscription
                        </a>
                    </div>
                </div>
            `;
            return;
        }

        container.innerHTML = profile.subscriptions.map(sub => `
            <div class="card active-subscription">
                <div class="card-header">
                    <h3><i class="fas fa-sync-alt"></i> ${sub.product_name}</h3>
                    <span class="status-badge status-${sub.status.toLowerCase()}">${sub.status}</span>
                </div>
                <div class="card-body">
                    <div class="sub-details">
                        <div class="sub-item">
                            <span class="sub-label">Quantity</span>
                            <span class="sub-value">${sub.quantity} units</span>
                        </div>
                        <div class="sub-item">
                            <span class="sub-label">Frequency</span>
                            <span class="sub-value">${sub.frequency}${sub.custom_days ? ' (' + sub.custom_days + ')' : ''}</span>
                        </div>
                        <div class="sub-item">
                            <span class="sub-label">Next Refill</span>
                            <span class="sub-value">
                                ${sub.next_refill_date 
                                    ? AquaAPI.formatDate(sub.next_refill_date) 
                                    : 'Not scheduled'}
                            </span>
                        </div>
                        <div class="sub-item">
                            <span class="sub-label">Price per Refill</span>
                            <span class="sub-value">
                                ₱${Number(sub.price_per_unit * sub.quantity).toFixed(2)}
                            </span>
                        </div>
                    </div>
                    <div class="sub-actions">
                        <button class="btn btn-outline btn-sm"
                                onclick="updateSubscription(${sub.preference_id}, '${sub.status === 'Active' ? 'Paused' : 'Active'}')">
                            <i class="fas fa-${sub.status === 'Active' ? 'pause' : 'play'}"></i> ${sub.status === 'Active' ? 'Pause' : 'Resume'}
                        </button>
                        <button class="btn btn-outline btn-sm" 
                                onclick="updateSubscription(${sub.preference_id}, 'Cancelled')">
                            <i class="fas fa-times"></i> Cancel
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (err) {
        console.error('Failed to load subscriptions:', err);
        AquaAPI.showToast('Failed to load subscriptions', 'error');
    }
}

// ---------- FREQUENCY TOGGLE (for new subscription form) ----------
function initFrequencyToggle() {
    document.querySelectorAll('input[name="frequency"]').forEach(r => {
        r.addEventListener('change', function() {
            const customGroup = document.getElementById('customDaysGroup');
            if (customGroup) {
                customGroup.style.display = this.value === 'custom' ? 'block' : 'none';
            }
        });
    });
}

// ---------- ACTIONS ----------
async function updateSubscription(id, status) {
    const prompts = {
        Paused: 'Pause this scheduled delivery? You can resume it anytime.',
        Active: 'Resume this scheduled delivery?',
        Cancelled: 'Cancel this scheduled delivery? This cannot be undone.'
    };
    if (!confirm(prompts[status])) return;
    try {
        await AquaAPI.CustomerAPI.updateSubscription(id, status);
        AquaAPI.showToast(`Subscription ${status.toLowerCase()}.`, 'success');
        const user = AquaAPI.getUser();
        if (user) await loadSubscriptions(user.user_id);
    } catch (err) {
        AquaAPI.showToast(err.message || 'Failed to update subscription.', 'error');
    }
}
window.updateSubscription = updateSubscription;

// ---------- AUTO-REFILL TOGGLE (optional for form) ----------
document.addEventListener('DOMContentLoaded', function() {
    const toggle = document.getElementById('auto-refill-toggle');
    if (toggle) {
        toggle.addEventListener('change', function() {
            if (this.checked) {
                AquaAPI.showToast('Auto-refill enabled', 'success');
            } else {
                AquaAPI.showToast('Auto-refill paused', 'error');
            }
        });
    }
});