/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminOrderApi.js
 *
 * Dedicated Admin API Service for Order Management, Status Updates, Cancellation, and Shipments.
 * Enforces admin authorization, error normalization, and clean data contracts.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS, formatImageUrl } from '../../config/apiConfig'

/**
 * Normalizes an admin order line item
 */
export function normalizeAdminOrderItem(item) {
  if (!item) return null
  return {
    id: item.id,
    productId: item.product_id,
    variantId: item.variant_id,
    name: item.product_name,
    productName: item.product_name,
    productSlug: item.product_slug,
    sku: item.sku,
    size: item.size || 'Standard',
    color: item.color || 'Default',
    quantity: Number(item.quantity) || 1,
    unitPrice: parseFloat(item.unit_price) || 0,
    discountAmount: parseFloat(item.discount_amount) || 0,
    totalPrice: parseFloat(item.total_price) || 0,
    imageUrl: formatImageUrl(item.image_url),
    image: formatImageUrl(item.image_url),
  }
}

/**
 * Normalizes an admin order record from the list or detail endpoint
 */
export function normalizeAdminOrder(order) {
  if (!order) return null

  // Support both nested customer or flat customer fields
  const customerName =
    order.customer_name ||
    order.customer?.name ||
    (order.user ? `${order.user.first_name || ''} ${order.user.last_name || ''}`.trim() : 'Customer')

  const customerEmail = order.customer_email || order.customer?.email || order.user?.email || null
  const customerPhone = order.customer_phone || order.customer?.phone || order.user?.phone || null

  const shippingAddress = order.shipping_address
    ? {
        id: order.shipping_address.id || order.shipping_address_id,
        recipientName: order.shipping_address.recipient_name || customerName,
        phone: order.shipping_address.phone || customerPhone,
        addressLine1: order.shipping_address.address_line1 || order.shipping_address_line1,
        addressLine2: order.shipping_address.address_line2 || order.shipping_address_line2,
        city: order.shipping_address.city || order.shipping_city,
        region: order.shipping_address.region || order.shipping_region,
        postalCode: order.shipping_address.postal_code || order.shipping_postal_code,
        country: order.shipping_address.country || order.shipping_country || 'Ethiopia',
      }
    : {
        recipientName: customerName,
        phone: customerPhone,
        addressLine1: order.shipping_address_line1 || 'N/A',
        addressLine2: order.shipping_address_line2 || '',
        city: order.shipping_city || 'Addis Ababa',
        region: order.shipping_region || '',
        postalCode: order.shipping_postal_code || '',
        country: order.shipping_country || 'Ethiopia',
      }

  return {
    id: order.id,
    orderNumber: order.order_number,
    userId: order.user_id,
    customer: {
      name: customerName,
      email: customerEmail,
      phone: customerPhone,
    },
    shippingAddress,
    subtotal: parseFloat(order.subtotal) || 0,
    discountAmount: parseFloat(order.discount_amount) || 0,
    shippingCost: parseFloat(order.shipping_cost) || 0,
    taxAmount: parseFloat(order.tax_amount) || 0,
    totalAmount: parseFloat(order.total_amount) || 0,
    currency: order.currency || 'ETB',
    orderStatus: order.order_status,
    paymentStatus: order.payment_status,
    paymentMethod: order.payment_method || null,
    paymentProvider: order.payment_provider || null,
    paymentReference: order.payment_reference || null,
    shipmentStatus: order.shipment_status || 'not_created',
    trackingNumber: order.tracking_number || null,
    totalItems: parseInt(order.total_items, 10) || 0,
    notes: {
      customerNotes: order.customer_notes || null,
      adminNotes: order.admin_notes || null,
    },
    placedAt: order.placed_at || order.created_at,
    orderDate: order.placed_at || order.created_at,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
  }
}

export const adminOrderApi = {
  /**
   * List all orders with filters, search, and pagination
   * @param {Object} params
   * @param {number} [params.page=1]
   * @param {number} [params.limit=20]
   * @param {string} [params.search]
   * @param {string} [params.order_status]
   * @param {string} [params.payment_status]
   * @param {string} [params.payment_method]
   * @param {string} [params.date_from]
   * @param {string} [params.date_to]
   * @param {string} [params.sort_by]
   * @param {string} [params.sort_order]
   */
  async getOrders(params = {}) {
    const cleanParams = {}
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '' && params[key] !== 'all') {
        cleanParams[key] = params[key]
      }
    })

    const res = await apiClient.get(API_ENDPOINTS.ADMIN_ORDERS.LIST, { params: cleanParams })
    const data = res.data || {}

    return {
      orders: Array.isArray(data.orders) ? data.orders.map(normalizeAdminOrder) : [],
      pagination: data.pagination || {
        total: 0,
        page: cleanParams.page || 1,
        limit: cleanParams.limit || 20,
        totalPages: 1,
      },
    }
  },

  /**
   * Retrieve single order details with items, payments, coupon, and shipments
   * @param {number|string} orderId
   */
  async getOrderDetails(orderId) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_ORDERS.DETAILS(orderId))
    const raw = res.data || {}

    const order = normalizeAdminOrder(raw.order)
    const items = Array.isArray(raw.items) ? raw.items.map(normalizeAdminOrderItem) : []
    const payments = Array.isArray(raw.payments) ? raw.payments : []
    const shipments = Array.isArray(raw.shipments) ? raw.shipments : []
    const coupon = raw.coupon || null

    return {
      order,
      items,
      payments,
      coupon,
      shipments,
    }
  },

  /**
   * Update permitted order status
   * @param {number|string} orderId
   * @param {string} status - New order status (e.g. 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')
   * @param {string} [adminNotes]
   */
  async updateOrderStatus(orderId, status, adminNotes = '') {
    const payload = {
      status,
      admin_notes: adminNotes || undefined,
    }
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_ORDERS.UPDATE_STATUS(orderId), payload)
    return res.data || res
  },

  /**
   * Admin cancels order with mandatory reason
   * @param {number|string} orderId
   * @param {string} cancellationReason
   */
  async cancelOrder(orderId, cancellationReason) {
    const res = await apiClient.post(API_ENDPOINTS.ADMIN_ORDERS.CANCEL(orderId), {
      cancellation_reason: cancellationReason,
    })
    return res.data || res
  },

  /**
   * Retrieve shipments linked to a specific order
   * @param {number|string} orderId
   */
  async getOrderShipments(orderId) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_ORDERS.SHIPMENTS(orderId))
    return res.data || []
  },

  /**
   * Create shipment dispatch for an eligible order
   * @param {number|string} orderId
   * @param {Object} shipmentData
   */
  async createShipment(orderId, shipmentData) {
    const payload = {
      courier_name: shipmentData.courierName || shipmentData.courier_name,
      courier_phone: shipmentData.courierPhone || shipmentData.courier_phone,
      tracking_number: shipmentData.trackingNumber || shipmentData.tracking_number,
      shipping_cost:
        shipmentData.shippingCost !== undefined
          ? Number(shipmentData.shippingCost)
          : Number(shipmentData.shipping_cost || 0),
      estimated_delivery_date:
        shipmentData.estimatedDelivery || shipmentData.estimated_delivery_date || undefined,
      delivery_notes: shipmentData.deliveryNotes || shipmentData.delivery_notes || undefined,
    }

    const res = await apiClient.post(API_ENDPOINTS.ADMIN_ORDERS.CREATE_SHIPMENT(orderId), payload)
    return res.data || res
  },
}

export default adminOrderApi
