// ============================================================
// AquaPro - Authentication (login.html)
// ============================================================

document.addEventListener('DOMContentLoaded', function() {
    initFormToggle();
    initPasswordToggle();
    initDemoAccounts();
    initLoginForm();
    initRegisterForm();
});

// Toggle Login ↔ Register forms
function initFormToggle() {
    const showRegister = document.getElementById('show-register');
    const showLogin = document.getElementById('show-login');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    showRegister?.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm?.classList.remove('active');
        registerForm?.classList.add('active');
    });

    showLogin?.addEventListener('click', (e) => {
        e.preventDefault();
        registerForm?.classList.remove('active');
        loginForm?.classList.add('active');
    });
}

// Show/hide password toggle
function initPasswordToggle() {
    document.querySelectorAll('.toggle-password').forEach(button => {
        button.addEventListener('click', function() {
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

// Quick-fill demo accounts
function initDemoAccounts() {
    document.querySelectorAll('.demo-btn').forEach(button => {
        button.addEventListener('click', function() {
            const email = this.getAttribute('data-email');
            const password = this.getAttribute('data-password');

            const emailInput = document.getElementById('login-email');
            const passInput = document.getElementById('login-password');
            if (emailInput) emailInput.value = email;
            if (passInput) passInput.value = password;

            AquaAPI.showToast('Demo credentials filled — click Sign In', 'success');
        });
    });
}

// LOGIN
function initLoginForm() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) return;

    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        if (!email || !password) {
            return AquaAPI.showToast('Please fill in all fields', 'error');
        }

        const btn = this.querySelector('button[type="submit"]');
        const originalText = btn.textContent;
        btn.textContent = 'Signing in...';
        btn.disabled = true;

        try {
            const data = await AquaAPI.AuthAPI.login(email, password);
            const role = data.user?.role;
            const homePage = AquaAPI.getRoleHomePage(role);

            if (!homePage) {
                throw new Error(`Login succeeded, but no page is configured for the "${role || 'unknown'}" role.`);
            }

            AquaAPI.setAuth(data.token, data.user);
            AquaAPI.showToast('Login successful!', 'success');
            AquaAPI.navigateToRoleHome(role);
        } catch (err) {
            AquaAPI.showToast(err.message || 'Login failed', 'error');
            btn.textContent = originalText;
            btn.disabled = false;
        }
    });
}

// REGISTER
function initRegisterForm() {
    const registerForm = document.getElementById('registerForm');
    if (!registerForm) return;

    registerForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const fullname = document.getElementById('reg-fullname').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const phone = document.getElementById('reg-phone').value.trim();
        const password = document.getElementById('reg-password').value;
        const barangay = document.getElementById('reg-barangay').value;
        const address = document.getElementById('reg-address').value.trim();
        const terms = document.getElementById('terms')?.checked;

        if (!fullname || !email || !phone || !password || !barangay || !address) {
            return AquaAPI.showToast('Please fill in all fields', 'error');
        }
        if (password.length < 8) {
            return AquaAPI.showToast('Password must be at least 8 characters', 'error');
        }
        if (!terms) {
            return AquaAPI.showToast('Please agree to the Terms & Conditions', 'error');
        }

        const btn = this.querySelector('button[type="submit"]');
        const originalText = btn.textContent;
        btn.textContent = 'Creating account...';
        btn.disabled = true;

        try {
            await AquaAPI.AuthAPI.register({
                full_name: fullname,
                email,
                phone_number: phone,
                password,
                barangay,
                address
            });

            AquaAPI.showToast('Account created! Please log in.', 'success');

            const loginEmail = document.getElementById('login-email');
            if (loginEmail) loginEmail.value = email;

            setTimeout(() => {
                document.getElementById('show-login')?.click();
                registerForm.reset();
            }, 1200);
        } catch (err) {
            AquaAPI.showToast(err.message || 'Registration failed', 'error');
            btn.textContent = originalText;
            btn.disabled = false;
        }
    });
}