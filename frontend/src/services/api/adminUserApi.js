import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

export const ADMIN_USERS_BACKEND_SUPPORTED = true

export function normalizeStaffUser(u) {
  if (!u) return null
  const roleNormalized =
    u.role_name === 'Admin' || u.role === 'admin' ? 'admin' : 'data_encoder'
  const firstName = u.first_name || u.firstName || ''
  const lastName = u.last_name || u.lastName || ''
  const fullName = `${firstName} ${lastName}`.trim() || u.email
  const initials = `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || 'ST'

  return {
    id: u.id,
    firstName,
    lastName,
    name: fullName,
    avatar: initials,
    email: u.email,
    phone: u.phone || '',
    role: roleNormalized,
    roleName: u.role_name || (roleNormalized === 'admin' ? 'Admin' : 'Data Encoder'),
    status: u.is_active ? 'Active' : 'Inactive',
    isActive: Boolean(u.is_active),
    lastLogin: u.last_login_at || null,
    createdAt: u.created_at || null,
    updatedAt: u.updated_at || null,
  }
}

export const adminUserApi = {
  isSupported: ADMIN_USERS_BACKEND_SUPPORTED,

  async getUsers(params = {}) {
    const cleanParams = {}
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '' && params[key] !== 'all') {
        cleanParams[key] = params[key]
      }
    })
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_USERS.LIST, { params: cleanParams })
    const data = res.data || {}
    return {
      users: (data.users || []).map(normalizeStaffUser),
      pagination: data.pagination || { total: 0, page: 1, limit: 20, total_pages: 1 },
    }
  },

  async getUserById(userId) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_USERS.DETAILS(userId))
    return normalizeStaffUser(res.data?.user)
  },

  async createUser(payload) {
    const body = {
      first_name: payload.firstName?.trim(),
      last_name: payload.lastName?.trim(),
      email: payload.email?.trim(),
      phone: payload.phone?.trim(),
      password: payload.password,
      role: payload.role,
      is_active: payload.status ? payload.status === 'Active' : true,
    }
    const res = await apiClient.post(API_ENDPOINTS.ADMIN_USERS.CREATE, body)
    return normalizeStaffUser(res.data?.user)
  },

  async updateUser(userId, payload) {
    const body = {}
    if (payload.firstName !== undefined) body.first_name = payload.firstName.trim()
    if (payload.lastName !== undefined) body.last_name = payload.lastName.trim()
    if (payload.phone !== undefined) body.phone = payload.phone.trim()
    if (payload.role !== undefined) body.role = payload.role
    if (payload.status !== undefined) body.is_active = payload.status === 'Active'
    if (payload.is_active !== undefined) body.is_active = Boolean(payload.is_active)

    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_USERS.UPDATE(userId), body)
    return normalizeStaffUser(res.data?.user)
  },
}

export default adminUserApi
