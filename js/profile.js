// ============================================================
// AquaPro - Profile Page (profile.html)
// Displays user info, stats, edit form, password change
// ============================================================

document.addEventListener('DOMContentLoaded', async function() {
    const user = AquaAPI.requireAuth(['customer']);
    if (!user) return;

    initProfileTabs();
    initToggles();
    initPasswordToggle();
    await loadUserData(user.user_id);
    initPersonalForm();
    initPasswordForm();
});

// ---------- TABS ----------
function initProfileTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tabName = this.dataset.tab;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
            this.classList.add('active');
            document.getElementById(`${tabName}-tab`)?.classList.add('active');
        });
    });
}

// ---------- LOAD USER DATA ----------
async function loadUserData(userId) {
    try {
        const profile = await AquaAPI.CustomerAPI.profile(userId);

        // ---------- Header card ----------
        const nameEl = document.getElementById('display-name');
        if (nameEl) nameEl.textContent = profile.full_name;

        const emailEl = document.getElementById('display-email');
        if (emailEl) emailEl.textContent = profile.email;

        const phoneEl = document.getElementById('display-phone');
        if (phoneEl) phoneEl.textContent = profile.contact_number;

        // ---------- Avatar initials ----------
        const initials = profile.full_name
            .split(' ')
            .map(n => n[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();

        ['avatar-initials', 'profile-initials'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = initials;
        });

        const headerAvatar = document.getElementById('header-avatar');
        if (headerAvatar) {
            const span = headerAvatar.querySelector('span');
            if (span) span.textContent = initials;
        }

        // ---------- Detail section ----------
        const detailName = document.getElementById('detail-name');
        if (detailName) detailName.textContent = profile.full_name;

        const detailEmail = document.getElementById('detail-email');
        if (detailEmail) detailEmail.textContent = profile.email;

        const detailPhone = document.getElementById('detail-phone');
        if (detailPhone) detailPhone.textContent = profile.contact_number;

        const detailBrgy = document.getElementById('detail-barangay');
        if (detailBrgy) detailBrgy.textContent = profile.barangay || '—';

        const detailAddr = document.getElementById('detail-address');
        if (detailAddr) detailAddr.textContent = profile.address || '—';

        // ---------- Stats cards ----------
        const stats = document.querySelectorAll('.profile-stat .stat-value');
        if (stats[0]) stats[0].textContent = profile.total_orders || 0;
        if (stats[1]) stats[1].textContent = (profile.subscriptions?.length || 0) > 0 ? 'Active' : 'None';
        if (stats[2]) stats[2].textContent = profile.completed_orders || 0;
        if (stats[3]) stats[3].textContent = '₱' + Number(profile.total_spent || 0).toFixed(2);

        // ---------- Populate edit form ----------
        const editForm = document.getElementById('personal-form');
        if (editForm) {
            const inputs = editForm.querySelectorAll('input');
            if (inputs[0]) inputs[0].value = profile.full_name;
            if (inputs[1]) inputs[1].value = profile.email;
            if (inputs[2]) inputs[2].value = profile.contact_number;
            if (inputs[3]) inputs[3].value = profile.address || '';
        }
    } catch (err) {
        console.error('Failed to load profile:', err);
    }
}

// ---------- TOGGLES (settings switches) ----------
function initToggles() {
    document.querySelectorAll('.switch input[type="checkbox"]').forEach(t => {
        t.addEventListener('change', function() {
            const label = this.closest('.option-info')?.querySelector('strong')?.textContent
                || 'Setting';
            AquaAPI.showToast(
                `${label}: ${this.checked ? 'ON' : 'OFF'}`,
                this.checked ? 'success' : 'error'
            );
        });
    });
}

// ---------- PASSWORD VISIBILITY TOGGLE ----------
function initPasswordToggle() {
    document.querySelectorAll('.toggle-password').forEach(btn => {
        btn.addEventListener('click', function() {
            const input = this.previousElementSibling;
            if (!input) return;
            if (input.type === 'password') {
                input.type = 'text';
                this.classList.replace('fa-eye', 'fa-eye-slash');
            } else {
                input.type = 'password';
                this.classList.replace('fa-eye-slash', 'fa-eye');
            }
        });
    });
}

// ---------- EDIT PERSONAL INFO ----------
function enableEdit(formId) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.querySelectorAll('input:not([type="checkbox"])').forEach(i => i.removeAttribute('disabled'));
    form.querySelector('.form-actions').style.display = 'flex';
    form.closest('.card').querySelector('.edit-btn').style.display = 'none';
}
window.enableEdit = enableEdit;

function cancelEdit(formId) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.querySelectorAll('input:not([type="checkbox"])').forEach(i => i.setAttribute('disabled', ''));
    form.querySelector('.form-actions').style.display = 'none';
    form.closest('.card').querySelector('.edit-btn').style.display = '';
}
window.cancelEdit = cancelEdit;

// ---------- SAVE PERSONAL INFO ----------
function initPersonalForm() {
    const personalForm = document.getElementById('personal-form');
    if (!personalForm) return;

    personalForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        const user = AquaAPI.getUser();
        if (!user) return;

        const inputs = personalForm.querySelectorAll('input');
        const payload = {
            full_name: inputs[0]?.value || '',
            phone_number: inputs[2]?.value || '',
            address: inputs[3]?.value || '',
            barangay: user.barangay || 'Acacia'
        };

        try {
            await AquaAPI.CustomerAPI.update(user.user_id, payload);
            AquaAPI.showToast('Profile updated successfully!', 'success');
            cancelEdit('personal-form');
            await loadUserData(user.user_id);
        } catch (err) {
            AquaAPI.showToast(err.message || 'Failed to update', 'error');
        }
    });
}

// ---------- CHANGE PASSWORD ----------
function initPasswordForm() {
    const passwordForm = document.getElementById('password-form');
    if (!passwordForm) return;

    passwordForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        const inputs = passwordForm.querySelectorAll('input[type="password"]');
        const current = inputs[0]?.value;
        const newPass = inputs[1]?.value;
        const confirmPass = inputs[2]?.value;

        if (!current || !newPass || !confirmPass) {
            return AquaAPI.showToast('Please fill all password fields', 'error');
        }
        if (newPass.length < 8) {
            return AquaAPI.showToast('New password must be at least 8 characters', 'error');
        }
        if (newPass !== confirmPass) {
            return AquaAPI.showToast('Passwords do not match', 'error');
        }

        try {
            await AquaAPI.AuthAPI.changePassword(current, newPass);
            AquaAPI.showToast('Password changed successfully!', 'success');
            passwordForm.reset();
        } catch (err) {
            AquaAPI.showToast(err.message || 'Failed to change password', 'error');
        }
    });
}

// ---------- LOGOUT MODAL ----------
function handleLogout() {
    const modal = document.getElementById('logout-modal');
    if (modal) modal.classList.add('active');
}
window.handleLogout = handleLogout;

function closeLogoutModal() {
    document.getElementById('logout-modal')?.classList.remove('active');
}
window.closeLogoutModal = closeLogoutModal;

function confirmLogout() {
    AquaAPI.clearAuth();
    AquaAPI.showToast('Logging out...', 'success');
    setTimeout(() => window.location.href = 'login.html', 700);
}
window.confirmLogout = confirmLogout;

// ---------- DELETE ACCOUNT ----------
function deleteAccount() {
    const modal = document.getElementById('delete-modal');
    if (modal) modal.classList.add('active');
}
window.deleteAccount = deleteAccount;

function closeDeleteModal() {
    document.getElementById('delete-modal')?.classList.remove('active');
}
window.closeDeleteModal = closeDeleteModal;

function confirmDeleteAccount() {
    const input = document.getElementById('delete-confirm');
    if (input?.value !== 'DELETE') {
        return AquaAPI.showToast('Type DELETE to confirm', 'error');
    }
    AquaAPI.showToast('Account deletion requested', 'error');
    closeDeleteModal();
}
window.confirmDeleteAccount = confirmDeleteAccount;

// ---------- DEACTIVATE ACCOUNT ----------
function deactivateAccount() {
    if (confirm('Deactivate your account? You can reactivate by logging in again.')) {
        AquaAPI.showToast('Account deactivated', 'error');
        setTimeout(() => {
            AquaAPI.clearAuth();
            window.location.href = 'index.html';
        }, 1500);
    }
}
window.deactivateAccount = deactivateAccount;

// ---------- DELETE CONFIRM INPUT ----------
document.addEventListener('DOMContentLoaded', function() {
    const input = document.getElementById('delete-confirm');
    const btn = document.getElementById('confirm-delete-btn');
    input?.addEventListener('input', function() {
        if (btn) btn.disabled = this.value !== 'DELETE';
    });
});