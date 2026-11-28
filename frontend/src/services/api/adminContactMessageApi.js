/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminContactMessageApi.js
 *
 * Dedicated Admin API Service for Contact Message Management.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

export function normalizeAdminMessage(msg) {
  if (!msg) return null
  return {
    id: msg.id,
    senderName: msg.name,
    email: msg.email,
    phone: msg.phone || null,
    subject: msg.subject,
    message: msg.message,
    status: msg.message_status || 'new',
    assignedToId: msg.assigned_to || null,
    assignedTo: msg.assigned_staff_name?.trim() || (msg.assigned_to ? `Staff #${msg.assigned_to}` : null),
    assignedStaffEmail: msg.assigned_staff_email || null,
    adminNotes: msg.admin_notes || '',
    repliedAt: msg.replied_at || null,
    submissionDate: msg.created_at,
    createdAt: msg.created_at,
    updatedAt: msg.updated_at,
  }
}

export const adminContactMessageApi = {
  async getMessages(params = {}) {
    const cleanParams = {}
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '' && params[key] !== 'all') {
        cleanParams[key] = params[key]
      }
    })
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_CONTACT_MESSAGES.LIST, { params: cleanParams })
    const data = res.data || {}
    return {
      messages: (data.messages || []).map(normalizeAdminMessage),
      pagination: data.pagination || { total: 0, page: 1, limit: 20, total_pages: 1 },
    }
  },

  async getAssignableStaff() {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_CONTACT_MESSAGES.STAFF)
    return (res.data?.staff || []).map((s) => ({
      id: s.id,
      name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.email,
      email: s.email,
      role: s.role_name,
    }))
  },

  async getMessageDetails(messageId) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_CONTACT_MESSAGES.DETAILS(messageId))
    return normalizeAdminMessage(res.data?.message)
  },

  async updateMessage(messageId, payload) {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_CONTACT_MESSAGES.UPDATE(messageId), payload)
    return normalizeAdminMessage(res.data?.message)
  },
}

export default adminContactMessageApi
