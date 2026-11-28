/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminRoleApi.js
 *
 * Connects to GET /api/admin/roles (AdminController.getRolesAndPermissions).
 * Role/permission mutations are not implemented in the backend.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

function toRoleKey(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
}

export const adminRoleApi = {
  async getRolesAndPermissions() {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_ROLES.LIST)
    const data = res.data || {}
    const rawRoles = data.roles || []
    const rawPermissions = data.permissions || []
    const rawRolePerms = data.role_permissions || []
    const rawUserCounts = data.user_counts || []

    const permMapByRoleId = {}
    rawRolePerms.forEach((rp) => {
      if (!permMapByRoleId[rp.role_id]) permMapByRoleId[rp.role_id] = []
      permMapByRoleId[rp.role_id].push(rp.permission_name)
    })

    const countMapByRoleId = {}
    rawUserCounts.forEach((uc) => {
      countMapByRoleId[uc.role_id] = Number(uc.user_count) || 0
    })

    const roles = rawRoles.map((r) => ({
      id: String(r.id),
      numericId: r.id,
      name: r.name,
      roleKey: toRoleKey(r.name),
      description: r.description || '',
      isSystem: true,
      permissions: permMapByRoleId[r.id] || [],
      userCount: countMapByRoleId[r.id] || 0,
      createdAt: r.created_at,
    }))

    return {
      roles,
      permissions: rawPermissions,
      supportsMutations: false,
    }
  },
}

export default adminRoleApi
