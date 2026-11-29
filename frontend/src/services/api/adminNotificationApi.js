import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

export const adminNotificationApi = {
  async getNotifications() {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_NOTIFICATIONS.LIST)
    return res.data?.notifications || []
  },
}

export default adminNotificationApi
