/**
 * IBTU E-Commerce Backend
 * src/config/store-settings.js
 *
 * Persistent JSON-backed store settings for General Info, Store & Catalog Rules,
 * and Admin Notification Preferences.
 */

const fs = require('fs');
const path = require('path');

const settingsFilePath = path.join(__dirname, 'store-settings.json');

const DEFAULT_SETTINGS = {
  general: {
    store_name: 'IBTU Cultural Fashion',
    store_email: 'support@ibtu.com',
    store_phone: '+251 11 000 0000',
    address: 'Bole, Addis Ababa, Ethiopia',
    currency: 'ETB',
    timezone: 'Africa/Addis_Ababa',
  },
  store: {
    tax_rate_percent: 15,
    standard_shipping_fee: 150,
    free_shipping_threshold: 5000,
    low_stock_threshold: 5,
    allow_guest_cart: true,
    require_review_moderation: true,
  },
  notifications: {
    notify_new_order: true,
    notify_receipt_upload: true,
    notify_low_stock: true,
    notify_new_review: true,
    notify_contact_message: true,
  },
};

const StoreSettings = {
  getAll() {
    try {
      if (fs.existsSync(settingsFilePath)) {
        const raw = fs.readFileSync(settingsFilePath, 'utf8');
        const parsed = JSON.parse(raw);
        return {
          general: { ...DEFAULT_SETTINGS.general, ...(parsed.general || {}) },
          store: { ...DEFAULT_SETTINGS.store, ...(parsed.store || {}) },
          notifications: { ...DEFAULT_SETTINGS.notifications, ...(parsed.notifications || {}) },
          updated_at: parsed.updated_at || null,
        };
      }
    } catch (err) {
      console.error('Failed to read store settings config:', err.message);
    }
    return { ...DEFAULT_SETTINGS, updated_at: null };
  },

  update(partial = {}) {
    const current = this.getAll();
    const next = {
      general: {
        ...current.general,
        ...(partial.general && typeof partial.general === 'object' ? partial.general : {}),
      },
      store: {
        ...current.store,
        ...(partial.store && typeof partial.store === 'object' ? partial.store : {}),
      },
      notifications: {
        ...current.notifications,
        ...(partial.notifications && typeof partial.notifications === 'object'
          ? partial.notifications
          : {}),
      },
      updated_at: new Date().toISOString(),
    };
    fs.writeFileSync(settingsFilePath, JSON.stringify(next, null, 2), 'utf8');
    return next;
  },
};

module.exports = StoreSettings;
