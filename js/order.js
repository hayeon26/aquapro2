// ============================================================
// AquaPro - Order Preferences (subscription.html)
// Handles: product selection, delivery prefs, reminder settings
// ============================================================

let productCatalog = [];
let deliveryFeeAmount = 20;
const productKeys = ['slim', 'round', 'bottle'];

document.addEventListener('DOMContentLoaded', function() {
    const user = AquaAPI.getUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    setMinDate();
    loadProductCatalog();
    initPlaceOrder();
    initOrderReceipt();
    initDeliveryPreferenceToggle();
    initFrequencyToggle();
    initReminderToggle();
    loadSavedPreferences();
});

async function loadProductCatalog() {
    try {
        const catalog = await AquaAPI.ProductAPI.all();
        productCatalog = catalog.products;
        deliveryFeeAmount = Number(catalog.delivery_fee);
        document.querySelectorAll('.product-card').forEach((card, index) => {
            const product = productCatalog[index];
            const quantity = card.querySelector('.qty-input');
            if (!product) {
                card.hidden = true;
                if (quantity) quantity.value = '0';
                return;
            }
            card.dataset.productId = product.product_id;
            const title = card.querySelector('.product-info h3');
            const price = card.querySelector('.product-price');
            const description = card.querySelector('.product-desc');
            if (title) title.textContent = product.product_name;
            if (price) price.textContent = AquaAPI.formatPeso(product.price_per_unit);
            if (description && product.description) description.textContent = product.description;
        });
        if (!productCatalog.length) {
            AquaAPI.showToast('No active products are available right now.', 'error');
            const placeOrderButton = document.getElementById('place-order-btn');
            if (placeOrderButton) placeOrderButton.disabled = true;
        }
        updateSummary();
    } catch (err) {
        AquaAPI.showToast(err.message || 'Could not load products.', 'error');
    }
}

// ---------- SET MINIMUM DATE (today) ----------
function setMinDate() {
    const datePicker = document.getElementById('delivery-date');
    if (!datePicker) return;
    const today = new Date().toISOString().split('T')[0];
    datePicker.setAttribute('min', today);
    if (!datePicker.value) datePicker.value = today;
}

// ---------- QUANTITY CHANGE ----------
function changeQty(product, delta) {
    const input = document.getElementById('qty-' + product);
    if (!input) return;
    let val = parseInt(input.value) || 0;
    val = Math.max(0, Math.min(10, val + delta));
    input.value = val;
    updateSummary();
}
window.changeQty = changeQty;

// ---------- UPDATE SUMMARY ----------
function updateSummary() {
    const quantities = productKeys.map(key => Number.parseInt(document.getElementById(`qty-${key}`)?.value, 10) || 0);
    const subtotal = quantities.reduce((sum, quantity, index) =>
        sum + quantity * Number(productCatalog[index]?.price_per_unit || 0), 0);
    const deliveryFee = subtotal > 0 ? deliveryFeeAmount : 0;
    const total = subtotal + deliveryFee;

    const html = quantities.map((quantity, index) => {
        const product = productCatalog[index];
        if (!quantity || !product) return '';
        return `<div class="summary-item"><span class="item-name">${quantity}x ${product.product_name}</span><span class="item-price">₱${(quantity * Number(product.price_per_unit)).toFixed(2)}</span></div>`;
    }).join('');

    const summaryItems = document.getElementById('summary-items');
    const subtotalEl = document.getElementById('subtotal');
    const feeEl = document.getElementById('delivery-fee');
    const totalEl = document.getElementById('total');

    if (summaryItems) summaryItems.innerHTML = html || '<p class="empty-cart">No items selected yet</p>';
    if (subtotalEl) subtotalEl.textContent = '₱' + subtotal.toFixed(2);
    if (feeEl) feeEl.textContent = '₱' + deliveryFee.toFixed(2);
    if (totalEl) totalEl.textContent = '₱' + total.toFixed(2);
}
window.updateSummary = updateSummary;

// ---------- DELIVERY PREFERENCE TOGGLE ----------
function initDeliveryPreferenceToggle() {
    const scheduledRadio = document.getElementById('scheduledRadio');
    const oneTimeRadio = document.querySelector('input[name="deliveryPreference"][value="one-time"]');
    const frequencySection = document.getElementById('frequencySection');

    scheduledRadio?.addEventListener('change', () => {
        if (frequencySection) frequencySection.style.display = 'block';
    });

    oneTimeRadio?.addEventListener('change', () => {
        if (frequencySection) frequencySection.style.display = 'none';
        const customDays = document.getElementById('customDaysGroup');
        if (customDays) customDays.style.display = 'none';
    });
}

// ---------- FREQUENCY TOGGLE ----------
function initFrequencyToggle() {
    document.querySelectorAll('input[name="frequency"]').forEach(r => {
        r.addEventListener('change', function() {
            const customRadio = document.getElementById('customFreqRadio');
            const customDaysGroup = document.getElementById('customDaysGroup');
            if (customDaysGroup) {
                customDaysGroup.style.display = customRadio?.checked ? 'block' : 'none';
            }
        });
    });
}

// ---------- REMINDER TOGGLE ----------
function initReminderToggle() {
    const toggle = document.getElementById('reminderToggle');
    const preset = document.getElementById('reminderPreset');
    const customGroup = document.getElementById('customReminderGroup');

    function updateReminderUI() {
        if (!toggle) return;
        const on = toggle.checked;
        if (preset) preset.disabled = !on;
        if (!on && customGroup) {
            customGroup.style.display = 'none';
        } else if (preset?.value === 'custom' && customGroup) {
            customGroup.style.display = 'flex';
        } else if (customGroup) {
            customGroup.style.display = 'none';
        }
    }

    toggle?.addEventListener('change', updateReminderUI);
    preset?.addEventListener('change', updateReminderUI);
    updateReminderUI();
}

// ---------- LOAD SAVED REMINDER PREFERENCES ----------
function loadSavedPreferences() {
    try {
        const saved = JSON.parse(localStorage.getItem('aquapro_reminder_preferences'));
        if (!saved) return;
        const toggle = document.getElementById('reminderToggle');
        const preset = document.getElementById('reminderPreset');
        const customValue = document.getElementById('customReminderValue');
        const customUnit = document.getElementById('customReminderUnit');

        if (toggle) toggle.checked = saved.reminderEnabled;
        if (preset && saved.reminderInterval) preset.value = saved.reminderInterval;
        if (customValue && saved.customValue) customValue.value = saved.customValue;
        if (customUnit && saved.customUnit) customUnit.value = saved.customUnit;
    } catch (e) { /* ignore */ }
}

// ---------- PLACE ORDER ----------
function initPlaceOrder() {
    const btn = document.getElementById('place-order-btn');
    if (btn) btn.addEventListener('click', placeOrder);
}

function initOrderReceipt() {
    const modal = document.getElementById('orderModal');
    if (!modal) return;

    modal.addEventListener('cancel', event => event.preventDefault());
    modal.addEventListener('close', () => {
        document.body.classList.remove('order-receipt-open');
        document.getElementById('place-order-btn')?.focus();
    });
}

async function placeOrder() {
    const user = AquaAPI.getUser();
    if (!user) return window.location.href = 'login.html';

    const items = productKeys.flatMap((key, index) => {
        const quantity = Number.parseInt(document.getElementById(`qty-${key}`)?.value, 10) || 0;
        const product = productCatalog[index];
        return quantity > 0 && product ? [{ product_id: product.product_id, quantity }] : [];
    });

    if (!productCatalog.length) {
        return AquaAPI.showToast('Products are not available yet. Please try again.', 'error');
    }
    if (!items.length) {
        return AquaAPI.showToast('Please select at least one item', 'error');
    }

    const dateInput = document.getElementById('delivery-date');
    if (!dateInput?.value) {
        return AquaAPI.showToast('Please choose a delivery date', 'error');
    }

    const preference = document.querySelector('input[name="deliveryPreference"]:checked')?.value || 'one-time';
    const timeSlot = document.getElementById('time-slot')?.value || 'Morning (8:00 AM - 12:00 PM)';
    const instructions = document.getElementById('instructions')?.value || null;

    const btn = document.getElementById('place-order-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Placing order...'; }

    try {
        // Get customer profile to resolve customer_id
        const profile = await AquaAPI.CustomerAPI.profile(user.user_id);

        const payload = {
            customer_id: profile.customer_id,
            items,
            delivery_scheduled_at: dateInput.value,
            time_slot: timeSlot,
            delivery_notes: instructions,
            order_type: preference === 'scheduled' ? 'auto-refill' : 'on-demand',
            ...(preference === 'scheduled' && {
                frequency: document.querySelector('input[name="frequency"]:checked')?.value || 'Weekly'
            })
        };

        const res = await AquaAPI.OrderAPI.create(payload);
        AquaAPI.showToast(`Order #${res.order_id} placed!`, 'success');

        // Show confirmation modal
        showOrderModal(res, items, preference);

        // Save reminder preferences
        const reminderToggle = document.getElementById('reminderToggle');
        const reminderPreset = document.getElementById('reminderPreset');
        const customValue = document.getElementById('customReminderValue');
        const customUnit = document.getElementById('customReminderUnit');

        if (reminderToggle && reminderPreset) {
            localStorage.setItem('aquapro_reminder_preferences', JSON.stringify({
                reminderEnabled: reminderToggle.checked,
                reminderInterval: reminderPreset.value,
                isCustom: reminderPreset.value === 'custom',
                customValue: customValue?.value || 3,
                customUnit: customUnit?.value || 'days'
            }));
        }
    } catch (err) {
        AquaAPI.showToast(err.message || 'Failed to place order', 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Place Order'; }
    }
}
window.placeOrder = placeOrder;

// ---------- ORDER SUCCESS MODAL ----------
function showOrderModal(res, items, preference) {
    const modal = document.getElementById('orderModal');
    const content = document.getElementById('modalContent');
    if (!modal || !content) {
        console.log('Order placed:', res);
        return;
    }

    const itemsHtml = items.map(item => {
        const product = productCatalog.find(product => Number(product.product_id) === Number(item.product_id));
        const orderItem = res.items?.find(result => Number(result.product_id) === Number(item.product_id));
        const productName = product?.product_name || orderItem?.product_name || 'Water product';
        const lineTotal = Number(orderItem?.subtotal ?? Number(product?.price_per_unit || 0) * item.quantity);
        return `<p>• ${item.quantity}x ${escapeReceiptText(productName)} — ₱${lineTotal.toFixed(2)}</p>`;
    }).join('');

    // Format delivery date nicely
    const deliveryDate = document.getElementById('delivery-date')?.value;
    let dateFormatted = deliveryDate;
    if (deliveryDate) {
        const d = new Date(deliveryDate + 'T00:00:00');
        dateFormatted = d.toLocaleDateString('en-US', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
    }

    const timeSlotText = document.getElementById('time-slot')?.value || 'Morning (8:00 AM - 12:00 PM)';
    const instructions = document.getElementById('instructions')?.value.trim();
    const reminderEnabled = document.getElementById('reminderToggle')?.checked;
    const frequency = document.querySelector('input[name="frequency"]:checked')?.value || 'Weekly';

    content.innerHTML = `
        <div class="summary-block">
            <h4>📦 Order Details</h4>
            <p><strong>Order Number:</strong> #${escapeReceiptText(res.order_id)}</p>
            <p><strong>Date:</strong> ${escapeReceiptText(dateFormatted || 'Today')}</p>
            <p><strong>Time Slot:</strong> ${escapeReceiptText(timeSlotText)}</p>
        </div>
        <div class="summary-block">
            <h4>🛒 Items Ordered</h4>
            ${itemsHtml}
        </div>
        <div class="summary-block">
            <h4>💰 Payment Summary</h4>
            <p>Subtotal: <strong>₱${Number(res.subtotal).toFixed(2)}</strong></p>
            <p>Delivery Fee: <strong>₱${Number(res.delivery_fee).toFixed(2)}</strong></p>
            <p style="font-size: 16px; margin-top: 6px;">
                Total: <strong>₱${Number(res.total_amount).toFixed(2)}</strong>
            </p>
        </div>
        <div class="summary-block">
            <h4>⚙️ Delivery Preference</h4>
            <p><strong>${preference === 'scheduled' ? '🔄 Scheduled Delivery' : '📋 One-Time Order'}</strong></p>
            ${preference === 'scheduled' ? `<p>Frequency: ${escapeReceiptText(frequency)}</p>` : ''}
            <p>${reminderEnabled ? '🔔 Reminder: ON' : '🔕 Reminder: OFF'}</p>
        </div>
        ${instructions ? `
            <div class="summary-block">
                <h4>📝 Special Instructions</h4>
                <p>${escapeReceiptText(instructions)}</p>
            </div>
        ` : ''}
    `;

    if (!modal.open) modal.showModal();
    document.body.classList.add('order-receipt-open');
    modal.focus();
}

function escapeReceiptText(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function closeModal() {
    const modal = document.getElementById('orderModal');
    if (modal?.open) modal.close();
}
window.closeModal = closeModal;