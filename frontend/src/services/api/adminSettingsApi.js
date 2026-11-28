/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminSettingsApi.js
 *
 * Connects to the real backend payment instructions endpoints:
 *  - GET   /api/payments/instructions
 *  - PATCH /api/admin/payments/instructions/:method
 *
 * GAP DOCUMENTATION:
 * General store info, VAT/shipping rules, and notification preferences have no
 * database settings table or backend persistence API.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

export const adminSettingsApi = {
  async getPaymentInstructions() {
    const res = await apiClient.get(API_ENDPOINTS.PAYMENTS.INSTRUCTIONS)
    return res.data?.instructions || res.data || {}
  },

  async updatePaymentInstructions(method, payload) {
    const res = await apiClient.put(
      API_ENDPOINTS.ADMIN_PAYMENTS.UPDATE_INSTRUCTIONS(method),
      payload
    )
    return res.data
  },
}

export default adminSettingsApi
