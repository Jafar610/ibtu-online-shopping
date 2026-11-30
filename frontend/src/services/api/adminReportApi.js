/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminReportApi.js
 *
 * Aggregates real backend data from existing endpoints:
 *  - GET /api/admin/dashboard
 *  - GET /api/admin/orders
 *  - GET /api/admin/payments
 *  - GET /api/admin/customers
 *  - GET /api/admin/reviews
 *  - GET /api/admin/coupons
 *
 * Dedicated historical trend / product-performance / inventory-valuation
 * reporting endpoints do not exist in the backend and are explicitly marked unavailable.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'
import adminOrderApi from './adminOrderApi'
import adminPaymentApi from './adminPaymentApi'
import adminCustomerApi from './adminCustomerApi'
import adminReviewApi from './adminReviewApi'
import adminCouponApi from './adminCouponApi'

export const adminReportApi = {
  async getDashboardMetrics() {
    const [dashRes, ordersRes, pendingOrdersRes, pendingPaymentsRes, pendingReviewsRes] =
      await Promise.all([
        apiClient.get(API_ENDPOINTS.ADMIN_DASHBOARD.METRICS),
        adminOrderApi.getOrders({ page: 1, limit: 5, sort_by: 'created_at', sort_order: 'desc' }),
        adminOrderApi.getOrders({ page: 1, limit: 1, order_status: 'pending' }),
        adminPaymentApi.getAllPayments({ page: 1, limit: 1, verification_status: 'awaiting_review' }),
        adminReviewApi.getReviews({ page: 1, limit: 1, review_status: 'pending' }),
      ])

    const dash = dashRes.data || {}
    return {
      totalUsers: Number(dash.total_users) || 0,
      totalProducts: Number(dash.total_products) || 0,
      totalOrders: Number(dash.total_orders) || 0,
      pendingOrdersCount: pendingOrdersRes.pagination?.total ?? 0,
      pendingPaymentsCount: pendingPaymentsRes.pagination?.total ?? 0,
      pendingReviewsCount: pendingReviewsRes.pagination?.total ?? 0,
      recentOrders: ordersRes.orders || [],
      serverTime: dash.server_time || null,
    }
  },

  async getSalesTrends(months = 6) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_REPORTS.SALES_TRENDS, {
      params: { months },
    })
    return res.data || { months, summary: {}, series: [] }
  },

  async getReportsOverview(dateRange = 'all') {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_REPORTS.OVERVIEW, {
      params: { date_range: dateRange },
    })
    return (
      res.data || {
        date_range: dateRange,
        top_products: [],
        inventory_valuation: {
          total_skus: 0,
          total_units: 0,
          out_of_stock_skus: 0,
          low_stock_skus: 0,
          total_valuation_etb: 0,
        },
      }
    )
  },

  async getAvailableReportSummary(dateRange = 'all') {
    const orderParams = { page: 1, limit: 100 }
    if (dateRange !== 'all') orderParams.date_range = dateRange

    const [ordersData, paymentsData, customersData, couponsData] = await Promise.all([
      adminOrderApi.getOrders(orderParams),
      adminPaymentApi.getAllPayments({ page: 1, limit: 100 }),
      adminCustomerApi.getCustomers({ page: 1, limit: 100 }),
      adminCouponApi.getCoupons({ page: 1, limit: 100 }),
    ])

    const orders = ordersData.orders || []
    const payments = paymentsData.payments || []
    const customers = customersData.customers || []
    const coupons = couponsData.coupons || []

    // Only count paid, non-cancelled orders for successful revenue (ETB)
    const paidNonCancelledOrders = orders.filter(
      (o) => o.orderStatus !== 'cancelled' && o.paymentStatus === 'paid'
    )
    const successfulRevenue = paidNonCancelledOrders.reduce(
      (sum, o) => sum + (Number(o.totalAmount) || 0),
      0
    )

    const orderCount = ordersData.pagination?.total ?? orders.length
    const aov =
      paidNonCancelledOrders.length > 0
        ? Math.round(successfulRevenue / paidNonCancelledOrders.length)
        : 0

    const pendingOrders = orders.filter(
      (o) => o.orderStatus === 'pending' || o.orderStatus === 'confirmed'
    ).length

    const successfulPayments = payments.filter(
      (p) => p.paymentStatus === 'paid' || p.paymentStatus === 'successful'
    ).length

    return {
      summary: {
        successfulRevenue,
        totalOrders: orderCount,
        paidOrdersSampled: paidNonCancelledOrders.length,
        aov,
        pendingOrders,
        successfulPayments,
        totalCustomers: customersData.pagination?.total ?? 0,
        totalCoupons: couponsData.pagination?.total ?? coupons.length,
      },
      orders,
      payments,
      customers,
      coupons,
    }
  },
}

export default adminReportApi
