import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

export const ADMIN_AUDIT_LOGS_BACKEND_SUPPORTED = true

export const adminAuditLogApi = {
  isSupported: ADMIN_AUDIT_LOGS_BACKEND_SUPPORTED,
  async getAuditLogs(params = {}) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_AUDIT_LOGS.LIST, { params })
    return (
      res.data || {
        logs: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
      }
    )
  },
}

export default adminAuditLogApi
