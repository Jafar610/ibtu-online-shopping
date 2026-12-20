/**
 * IBTU E-Commerce Frontend
 * src/config/apiConfig.js
 *
 * Centralized API & Environment Configuration
 */

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://api.jafarmohamed.com/api'

export const API_TIMEOUT =
  Number(import.meta.env.VITE_API_TIMEOUT) || 15000

export const AUTH_STORAGE_KEYS = {
  TOKEN: 'ibtu_auth_token',
  USER: 'ibtu_auth_user',
}

export const CART_STORAGE_KEYS = {
  GUEST_TOKEN: 'ibtu_guest_cart_token',
}

/**
 * Derives the server base URL without the trailing `/api` (for static uploads)
 */
export const BACKEND_SERVER_URL = API_BASE_URL.replace(/\/api\/?$/, '')

/**
 * Formats image URLs: prepends backend host if it's a relative path starting with /uploads
 */
export function formatImageUrl(imageUrl, fallback = '') {
  if (!imageUrl) return fallback
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('data:')) {
    return imageUrl
  }
  if (imageUrl.startsWith('/')) {
    return `${BACKEND_SERVER_URL}${imageUrl}`
  }
  return `${BACKEND_SERVER_URL}/${imageUrl}`
}

export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    ME: '/auth/me',
    PERMISSIONS: '/auth/permissions',
    LOGOUT: '/auth/logout',
  },
  CATALOG: {
    PRODUCTS: '/catalog/products',
    FEATURED: '/catalog/products/featured',
    RELATED: (id) => `/catalog/products/${id}/related`,
    REVIEWS: (id) => `/catalog/products/${id}/reviews`,
    PRODUCT_DETAILS: (slugOrId) => `/catalog/products/${slugOrId}`,
    CATEGORIES: '/catalog/categories',
    CATEGORY_PRODUCTS: (slug) => `/catalog/categories/${slug}/products`,
  },
  PRODUCTS: {
    LIST: '/products',
    DETAILS: (id) => `/products/${id}`,
    CREATE: '/products',
    UPDATE: (id) => `/products/${id}`,
    UPDATE_STATUS: (id) => `/products/${id}/status`,
    DELETE: (id) => `/products/${id}`,
    VARIANTS: (productId) => `/products/${productId}/variants`,
    IMAGES: (productId) => `/products/${productId}/images`,
    REORDER_IMAGES: (productId) => `/products/${productId}/images/reorder`,
  },
  VARIANTS: {
    DETAILS: (id) => `/variants/${id}`,
    UPDATE: (id) => `/variants/${id}`,
    ACTIVATE: (id) => `/variants/${id}/activate`,
    DEACTIVATE: (id) => `/variants/${id}/deactivate`,
  },
  PRODUCT_IMAGES: {
    DETAILS: (id) => `/product-images/${id}`,
    UPDATE: (id) => `/product-images/${id}`,
    SET_PRIMARY: (id) => `/product-images/${id}/primary`,
    DELETE: (id) => `/product-images/${id}`,
  },
  CATEGORIES: {
    LIST: '/categories',
    DETAILS: (id) => `/categories/${id}`,
    CREATE: '/categories',
    UPDATE: (id) => `/categories/${id}`,
    DELETE: (id) => `/categories/${id}`,
  },
  CART: {
    GET: '/cart',
    ADD_ITEM: '/cart/items',
    UPDATE_ITEM: (id) => `/cart/items/${id}`,
    REMOVE_ITEM: (id) => `/cart/items/${id}`,
    CLEAR: '/cart',
    MERGE: '/cart/merge',
  },
  WISHLIST: {
    GET: '/wishlist',
    ADD_ITEM: '/wishlist/items',
    REMOVE_ITEM: (productId) => `/wishlist/items/${productId}`,
    CHECK: (productId) => `/wishlist/check/${productId}`,
    CLEAR: '/wishlist',
    MOVE_TO_CART: (productId) => `/wishlist/items/${productId}/add-to-cart`,
  },
  ADDRESSES: {
    LIST: '/addresses',
    DETAILS: (id) => `/addresses/${id}`,
    CREATE: '/addresses',
    UPDATE: (id) => `/addresses/${id}`,
    DELETE: (id) => `/addresses/${id}`,
    SET_DEFAULT: (id) => `/addresses/${id}/default`,
  },
  CHECKOUT: {
    PREVIEW: '/checkout/preview',
    CREATE_ORDER: '/checkout/orders',
  },
  ORDERS: {
    LIST: '/orders',
    DETAILS: (id) => `/orders/${id}`,
    CANCEL: (id) => `/orders/${id}/cancel`,
    TRACKING: (id) => `/orders/${id}/tracking`,
  },
  PAYMENTS: {
    INSTRUCTIONS: '/payments/instructions',
    DETAILS: (id) => `/payments/${id}`,
    UPLOAD_RECEIPT: (id) => `/payments/${id}/receipt`,
    VIEW_RECEIPT: (id) => `/payments/${id}/receipt`,
  },
  COUPONS: {
    VALIDATE: '/coupons/validate',
  },
  ADMIN_ORDERS: {
    LIST: '/admin/orders',
    DETAILS: (id) => `/admin/orders/${id}`,
    UPDATE_STATUS: (id) => `/admin/orders/${id}/status`,
    CANCEL: (id) => `/admin/orders/${id}/cancel`,
    SHIPMENTS: (id) => `/admin/orders/${id}/shipments`,
    CREATE_SHIPMENT: (id) => `/admin/orders/${id}/shipments`,
  },
  ADMIN_PAYMENTS: {
    LIST: '/admin/payments',
    PENDING: '/admin/payments/pending',
    DETAILS: (id) => `/admin/payments/${id}`,
    VIEW_RECEIPT: (id) => `/admin/payments/${id}/receipt`,
    APPROVE: (id) => `/admin/payments/${id}/approve`,
    REJECT: (id) => `/admin/payments/${id}/reject`,
    UPDATE_INSTRUCTIONS: (method) => `/admin/payments/instructions/${method}`,
  },
  ADMIN_SHIPMENTS: {
    LIST: '/admin/shipments',
    DETAILS: (id) => `/admin/shipments/${id}`,
    UPDATE_STATUS: (id) => `/admin/shipments/${id}/status`,
  },
  ADMIN_CUSTOMERS: {
    LIST: '/admin/customers',
    DETAILS: (id) => `/admin/customers/${id}`,
    UPDATE: (id) => `/admin/customers/${id}`,
  },
  ADMIN_REVIEWS: {
    LIST: '/admin/reviews',
    DETAILS: (id) => `/admin/reviews/${id}`,
    APPROVE: (id) => `/admin/reviews/${id}/approve`,
    REJECT: (id) => `/admin/reviews/${id}/reject`,
  },
  ADMIN_CONTACT_MESSAGES: {
    LIST: '/admin/contact-messages',
    STAFF: '/admin/contact-messages/staff',
    DETAILS: (id) => `/admin/contact-messages/${id}`,
    UPDATE: (id) => `/admin/contact-messages/${id}`,
  },
  CONTACT_MESSAGES: {
    CREATE: '/contact-messages',
  },
  ADMIN_DASHBOARD: {
    METRICS: '/admin/dashboard',
    NAV_COUNTS: '/admin/nav-counts',
  },
  ADMIN_REPORTS: {
    SALES_TRENDS: '/admin/reports/sales-trends',
    OVERVIEW: '/admin/reports/overview',
  },
  ADMIN_AUDIT_LOGS: {
    LIST: '/admin/audit-logs',
  },
  ADMIN_NOTIFICATIONS: {
    LIST: '/admin/notifications',
  },
  ADMIN_USERS: {
    LIST: '/admin/users',
    CREATE: '/admin/users',
    DETAILS: (id) => `/admin/users/${id}`,
    UPDATE: (id) => `/admin/users/${id}`,
  },
  ADMIN_SETTINGS: {
    GET: '/admin/settings',
    UPDATE: '/admin/settings',
  },
  ADMIN_ROLES: {
    LIST: '/admin/roles',
  },
  ADMIN_COUPONS: {
    LIST: '/admin/coupons',
    CREATE: '/admin/coupons',
    DETAILS: (id) => `/admin/coupons/${id}`,
    UPDATE: (id) => `/admin/coupons/${id}`,
    UPDATE_STATUS: (id) => `/admin/coupons/${id}/status`,
    DELETE: (id) => `/admin/coupons/${id}`,
    USAGES: (id) => `/admin/coupons/${id}/usages`,
  },
}
