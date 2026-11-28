/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminUserApi.js
 *
 * GAP DOCUMENTATION:
 * The backend currently does NOT implement /api/admin/users endpoints for
 * listing, creating, updating, or assigning roles to staff users.
 * Only /api/auth/register (Customer) and /api/admin/customers exist.
 * This service refuses to simulate persistence in localStorage.
 */

export const ADMIN_USERS_BACKEND_SUPPORTED = false

export const adminUserApi = {
  isSupported: ADMIN_USERS_BACKEND_SUPPORTED,
  async getUsers() {
    throw new Error(
      'Staff user management API (/api/admin/users) is not implemented in the backend.'
    )
  },
}

export default adminUserApi
