// ============================================================
// AquaPro - Admin Settings (admin-settings.html)
// ============================================================

document.addEventListener('DOMContentLoaded', function() {
    if (!AquaAPI.requireAuth(['admin'])) return;
    loadSettings();
});

async function loadSettings() {
    try {
        const settings = await AquaAPI.SettingsAPI.get();
        for (const key of ['station_name', 'station_address', 'station_phone', 'delivery_fee', 'low_stock_threshold']) {
            const input = document.getElementById(key);
            if (input && settings[key] !== undefined) input.value = settings[key];
        }
    } catch (err) {
        AquaAPI.showToast(err.message || 'Failed to load settings', 'error');
    }

    document.querySelectorAll('.settings-container .btn-primary').forEach(btn => {
        btn.addEventListener('click', saveSettings);
    });
}

async function saveSettings() {
    const card = this.closest('.card');
    if (!card) return;
    const payload = {};
    card.querySelectorAll('input[name]').forEach(input => {
        const value = input.type === 'number' ? Number(input.value) : input.value.trim();
        if (input.name === 'station_name') payload.station_name = value;
        else if (input.name === 'station_address') payload.station_address = value;
        else if (input.name === 'station_phone') payload.station_phone = value;
        else if (input.name === 'delivery_fee') payload.delivery_fee = value;
        else if (input.name === 'low_stock_threshold') payload.low_stock_threshold = value;
    });

    const originalText = this.textContent;
    this.disabled = true;
    this.textContent = 'Saving…';
    try {
        await AquaAPI.SettingsAPI.update(payload);
        AquaAPI.showToast('Settings saved.', 'success');
    } catch (err) {
        AquaAPI.showToast(err.message || 'Failed to save settings', 'error');
    } finally {
        this.disabled = false;
        this.textContent = originalText;
    }
}