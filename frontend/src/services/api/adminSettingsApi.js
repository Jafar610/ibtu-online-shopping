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

  async getStoreSettings() {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_SETTINGS.GET)
    return res.data?.settings || {}
  },

  async updateStoreSettings(payload) {
    const res = await apiClient.put(API_ENDPOINTS.ADMIN_SETTINGS.UPDATE, payload)
    return res.data?.settings || {}
  },
}

export default adminSettingsApi
