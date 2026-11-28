/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminCustomerApi.js
 *
 * Dedicated Admin API Service for Customer Management.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

export function normalizeAdminCustomer(cust) {
  if (!cust) return null
  const firstName = cust.first_name || ''
  const lastName = cust.last_name || ''
  const fullName = `${firstName} ${lastName}`.trim() || cust.email || 'Customer'
  const isActive = cust.is_active === 1 || cust.is_active === true

  return {
    id: cust.id,
    firstName,
    lastName,
    name: fullName,
    email: cust.email,
    phone: cust.phone || '—',
    isActive,
    status: isActive ? 'active' : 'inactive',
    emailVerifiedAt: cust.email_verified_at || null,
    lastLogin: cust.last_login_at || null,
    registrationDate: cust.created_at,
    createdAt: cust.created_at,
    updatedAt: cust.updated_at,
    orderCount: Number(cust.order_count) || 0,
    totalSpending: parseFloat(cust.total_spending) || 0,
    accountType: 'Registered Customer',
  }
}

export const adminCustomerApi = {
  async getCustomers(params = {}) {
    const cleanParams = {}
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '' && params[key] !== 'all') {
        cleanParams[key] = params[key]
      }
    })
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_CUSTOMERS.LIST, { params: cleanParams })
    const data = res.data || {}
    return {
      customers: (data.customers || []).map(normalizeAdminCustomer),
      pagination: data.pagination || { total: 0, page: 1, limit: 20, total_pages: 1 },
    }
  },

  async getCustomerDetails(customerId) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_CUSTOMERS.DETAILS(customerId))
    const data = res.data || {}
    return {
      customer: normalizeAdminCustomer(data.customer),
      addresses: (data.addresses || []).map((a) => ({
        id: a.id,
        addressType: a.address_type,
        recipientName: a.recipient_name,
        phone: a.phone,
        country: a.country || 'Ethiopia',
        region: a.region,
        city: a.city,
        subCity: a.sub_city,
        woreda: a.woreda,
        houseNumber: a.house_number,
        addressLine1: a.address_line1,
        addressLine2: a.address_line2,
        postalCode: a.postal_code,
        isDefault: Boolean(a.is_default),
      })),
      orders: (data.orders || []).map((o) => ({
        id: o.id,
        orderNumber: o.order_number,
        orderStatus: o.order_status,
        paymentStatus: o.payment_status,
        paymentMethod: o.payment_method,
        totalAmount: parseFloat(o.total_amount) || 0,
        createdAt: o.created_at,
      })),
    }
  },

  async updateCustomer(customerId, payload) {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_CUSTOMERS.UPDATE(customerId), payload)
    const data = res.data || {}
    return {
      customer: normalizeAdminCustomer(data.customer),
      addresses: data.addresses || [],
      orders: data.orders || [],
    }
  },
}

export default adminCustomerApi
