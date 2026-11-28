/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminCouponApi.js
 *
 * Connects to backend /api/admin/coupons endpoints:
 *  - GET    /api/admin/coupons
 *  - POST   /api/admin/coupons
 *  - GET    /api/admin/coupons/:id
 *  - PUT    /api/admin/coupons/:id
 *  - PATCH  /api/admin/coupons/:id/status
 *  - DELETE /api/admin/coupons/:id
 *  - GET    /api/admin/coupons/:id/usages
 */

import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

export function normalizeAdminCoupon(c) {
  if (!c) return null
  return {
    id: c.id,
    code: c.code,
    description: c.description || '',
    type: c.discount_type === 'percentage' ? 'percent' : 'fixed',
    discountType: c.discount_type,
    value: parseFloat(c.discount_value) || 0,
    minOrderAmount: parseFloat(c.minimum_order_amount) || 0,
    maxDiscountAmount:
      c.maximum_discount_amount !== null && c.maximum_discount_amount !== undefined
        ? parseFloat(c.maximum_discount_amount)
        : null,
    usageLimit: c.usage_limit !== null && c.usage_limit !== undefined ? Number(c.usage_limit) : null,
    usageCount: Number(c.usage_count) || 0,
    perCustomerLimit:
      c.usage_limit_per_customer !== null && c.usage_limit_per_customer !== undefined
        ? Number(c.usage_limit_per_customer)
        : null,
    startDate: c.starts_at ? String(c.starts_at).slice(0, 10) : '',
    expirationDate: c.expires_at ? String(c.expires_at).slice(0, 10) : '',
    startsAt: c.starts_at || null,
    expiresAt: c.expires_at || null,
    isActive: Boolean(c.is_active),
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  }
}

function toBackendPayload(formData) {
  const discountType = formData.type === 'percent' ? 'percentage' : 'fixed'
  return {
    code: String(formData.code || '').trim().toUpperCase(),
    description: formData.description ? String(formData.description).trim() : null,
    discount_type: discountType,
    discount_value: Number(formData.value),
    minimum_order_amount: formData.minOrderAmount !== '' ? Number(formData.minOrderAmount) : 0,
    maximum_discount_amount:
      discountType === 'percentage' && formData.maxDiscountAmount !== '' && formData.maxDiscountAmount !== null
        ? Number(formData.maxDiscountAmount)
        : null,
    usage_limit: formData.usageLimit !== '' && formData.usageLimit !== null ? Number(formData.usageLimit) : null,
    usage_limit_per_customer:
      formData.perCustomerLimit !== '' && formData.perCustomerLimit !== null
        ? Number(formData.perCustomerLimit)
        : null,
    starts_at: formData.startDate || null,
    expires_at: formData.expirationDate || null,
    is_active: Boolean(formData.isActive),
  }
}

export const adminCouponApi = {
  async getCoupons(params = {}) {
    const cleanParams = {}
    Object.keys(params).forEach((k) => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '' && params[k] !== 'all') {
        cleanParams[k] = params[k]
      }
    })
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_COUPONS.LIST, { params: cleanParams })
    const data = res.data || {}
    return {
      coupons: (data.coupons || []).map(normalizeAdminCoupon),
      pagination: data.pagination || { total: 0, page: 1, limit: 20, total_pages: 1 },
    }
  },

  async getCouponById(id) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_COUPONS.DETAILS(id))
    return normalizeAdminCoupon(res.data)
  },

  async createCoupon(formData) {
    const res = await apiClient.post(API_ENDPOINTS.ADMIN_COUPONS.CREATE, toBackendPayload(formData))
    return normalizeAdminCoupon(res.data)
  },

  async updateCoupon(id, formData) {
    const res = await apiClient.put(API_ENDPOINTS.ADMIN_COUPONS.UPDATE(id), toBackendPayload(formData))
    return normalizeAdminCoupon(res.data)
  },

  async setCouponStatus(id, isActive) {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_COUPONS.UPDATE_STATUS(id), {
      is_active: Boolean(isActive),
    })
    return res.data
  },

  async deleteCoupon(id) {
    const res = await apiClient.delete(API_ENDPOINTS.ADMIN_COUPONS.DELETE(id))
    return res.data
  },

  async getCouponUsages(id, params = {}) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_COUPONS.USAGES(id), { params })
    return res.data
  },
}

export default adminCouponApi
