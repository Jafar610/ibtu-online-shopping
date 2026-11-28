/**
 * IBTU E-Commerce Frontend
 * src/services/api/addressApi.js
 *
 * Centralized Customer Address API Service connecting to Node.js / Express backend
 * All operations require authenticated customer sessions.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

/**
 * Normalizes a raw customer address from backend into both camelCase and snake_case properties
 */
export function normalizeAddress(raw) {
  if (!raw) return null
  const isDefault = Boolean(raw.is_default ?? raw.isDefault)
  const rawType = (raw.address_type || raw.addressType || 'home').toLowerCase()
  const displayType = rawType.charAt(0).toUpperCase() + rawType.slice(1)

  return {
    id: raw.id,
    userId: raw.user_id || raw.userId,
    user_id: raw.user_id || raw.userId,
    addressType: displayType,
    address_type: rawType,
    recipientName: raw.recipient_name || raw.recipientName || '',
    recipient_name: raw.recipient_name || raw.recipientName || '',
    phone: raw.phone || '',
    addressLine1: raw.address_line1 || raw.addressLine1 || '',
    address_line1: raw.address_line1 || raw.addressLine1 || '',
    addressLine2: raw.address_line2 || raw.addressLine2 || '',
    address_line2: raw.address_line2 || raw.addressLine2 || '',
    city: raw.city || '',
    region: raw.region || '',
    postalCode: raw.postal_code || raw.postalCode || '',
    postal_code: raw.postal_code || raw.postalCode || '',
    country: raw.country || 'Ethiopia',
    isDefault,
    is_default: isDefault,
    createdAt: raw.created_at || raw.createdAt,
    updatedAt: raw.updated_at || raw.updatedAt,
  }
}

/**
 * Prepares payload for backend POST and PUT requests
 */
export function formatAddressPayload(data) {
  const rawType = (data.address_type || data.addressType || 'home').toLowerCase()
  const validTypes = ['home', 'work', 'other']
  const address_type = validTypes.includes(rawType) ? rawType : 'home'

  return {
    address_type,
    recipient_name: (data.recipient_name || data.recipientName || '').trim(),
    phone: (data.phone || '').trim(),
    address_line1: (data.address_line1 || data.addressLine1 || '').trim(),
    address_line2: (data.address_line2 || data.addressLine2 || '').trim() || null,
    city: (data.city || '').trim(),
    region: (data.region || '').trim() || null,
    postal_code: (data.postal_code || data.postalCode || '').trim() || null,
    country: (data.country || 'Ethiopia').trim(),
    is_default: Boolean(data.is_default ?? data.isDefault),
  }
}

export const addressApi = {
  /**
   * GET /api/addresses
   * Retrieves all saved addresses for the authenticated customer (default address first)
   */
  async getAddresses() {
    const res = await apiClient.get(API_ENDPOINTS.ADDRESSES.LIST)
    const list = Array.isArray(res.data) ? res.data.map(normalizeAddress) : []
    return {
      ...res,
      data: list,
    }
  },

  /**
   * GET /api/addresses/:id
   * Retrieves a single address by ID
   */
  async getAddressById(id) {
    const res = await apiClient.get(API_ENDPOINTS.ADDRESSES.DETAILS(id))
    return {
      ...res,
      data: normalizeAddress(res.data),
    }
  },

  /**
   * POST /api/addresses
   * Creates a new address for the customer
   */
  async createAddress(data) {
    const payload = formatAddressPayload(data)
    const res = await apiClient.post(API_ENDPOINTS.ADDRESSES.CREATE, payload)
    return {
      ...res,
      data: normalizeAddress(res.data),
    }
  },

  /**
   * PUT /api/addresses/:id
   * Updates an existing customer address
   */
  async updateAddress(id, data) {
    const payload = formatAddressPayload(data)
    const res = await apiClient.put(API_ENDPOINTS.ADDRESSES.UPDATE(id), payload)
    return {
      ...res,
      data: normalizeAddress(res.data),
    }
  },

  /**
   * DELETE /api/addresses/:id
   * Deletes a customer address
   */
  async deleteAddress(id) {
    const res = await apiClient.delete(API_ENDPOINTS.ADDRESSES.DELETE(id))
    return res
  },

  /**
   * PATCH /api/addresses/:id/default
   * Sets an address as the customer's default address
   */
  async setDefaultAddress(id) {
    const res = await apiClient.patch(API_ENDPOINTS.ADDRESSES.SET_DEFAULT(id))
    return {
      ...res,
      data: normalizeAddress(res.data),
    }
  },
}

export default addressApi
