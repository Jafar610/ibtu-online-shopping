/**
 * IBTU E-Commerce Frontend
 * src/services/api/checkoutApi.js
 *
 * Centralized API Service for Checkout, Order Placement, Payments, and Coupons.
 * Communicates with backend endpoints using the centralized apiClient and standard error handling.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS, formatImageUrl } from '../../config/apiConfig'

/**
 * Normalizes an item returned in the checkout preview or order details
 */
export function normalizeOrderItem(item) {
  if (!item) return null
  return {
    id: item.id || item.cart_item_id,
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
    originalPrice: item.original_price ? parseFloat(item.original_price) : parseFloat(item.unit_price) || 0,
    salePrice: item.sale_price !== null && item.sale_price !== undefined ? parseFloat(item.sale_price) : null,
    totalPrice: parseFloat(item.total_price || item.line_total) || 0,
    lineTotal: parseFloat(item.line_total || item.total_price) || 0,
    imageUrl: formatImageUrl(item.image_url),
    image: formatImageUrl(item.image_url),
    inStock: item.in_stock !== undefined ? Boolean(item.in_stock) : true,
    availableStock: item.available_stock !== undefined ? Number(item.available_stock) : undefined,
  }
}

/**
 * Normalizes a preview response
 */
export function normalizePreview(raw) {
  if (!raw) return null
  return {
    canCheckout: Boolean(raw.can_checkout),
    totalItems: Number(raw.total_items) || 0,
    subtotal: parseFloat(raw.subtotal) || 0,
    discountAmount: parseFloat(raw.discount_amount) || 0,
    taxAmount: parseFloat(raw.tax_amount) || 0,
    shippingFee: parseFloat(raw.shipping_fee ?? raw.shipping_cost) || 0,
    shippingCost: parseFloat(raw.shipping_cost ?? raw.shipping_fee) || 0,
    totalAmount: parseFloat(raw.total_amount) || 0,
    currency: raw.currency || 'ETB',
    shippingAddress: raw.shipping_address || null,
    items: Array.isArray(raw.items) ? raw.items.map(normalizeOrderItem) : [],
    availablePaymentMethods: Array.isArray(raw.available_payment_methods)
      ? raw.available_payment_methods
      : [],
    coupon: raw.coupon
      ? {
          id: raw.coupon.id,
          code: raw.coupon.code,
          discountType: raw.coupon.discount_type,
          discountValue: parseFloat(raw.coupon.discount_value),
          discountAmount: parseFloat(raw.coupon.discount_amount),
        }
      : null,
  }
}

/**
 * Normalizes an order details response
 */
export function normalizeOrder(rawOrder, rawItems = [], rawPayments = [], rawCoupon = null, rawShipments = []) {
  if (!rawOrder) return null

  const order = {
    id: rawOrder.id,
    orderNumber: rawOrder.order_number,
    userId: rawOrder.user_id,
    customerName: rawOrder.customer_name,
    customerEmail: rawOrder.customer_email,
    customerPhone: rawOrder.customer_phone,
    orderStatus: rawOrder.order_status,
    paymentStatus: rawOrder.payment_status,
    subtotal: parseFloat(rawOrder.subtotal) || 0,
    discountAmount: parseFloat(rawOrder.discount_amount) || 0,
    shippingCost: parseFloat(rawOrder.shipping_cost || rawOrder.shipping_fee) || 0,
    taxAmount: parseFloat(rawOrder.tax_amount) || 0,
    totalAmount: parseFloat(rawOrder.total_amount) || 0,
    currency: rawOrder.currency || 'ETB',
    customerNotes: rawOrder.customer_notes || null,
    adminNotes: rawOrder.admin_notes || null,
    orderDate: rawOrder.placed_at || rawOrder.created_at,
    placedAt: rawOrder.placed_at || rawOrder.created_at,
    shippingAddress: rawOrder.shipping_address || {
      addressLine1: rawOrder.shipping_address_line1,
      addressLine2: rawOrder.shipping_address_line2,
      city: rawOrder.shipping_city,
      region: rawOrder.shipping_region,
      postalCode: rawOrder.shipping_postal_code,
      country: rawOrder.shipping_country || 'Ethiopia',
      recipientName: rawOrder.customer_name,
      phone: rawOrder.customer_phone,
    },
    items: Array.isArray(rawItems) ? rawItems.map(normalizeOrderItem) : [],
    payments: Array.isArray(rawPayments)
      ? rawPayments.map((p) => ({
          id: p.id,
          paymentReference: p.payment_reference,
          paymentMethod: p.payment_method,
          paymentProvider: p.payment_provider,
          amount: parseFloat(p.amount) || 0,
          currency: p.currency || 'ETB',
          paymentStatus: p.payment_status,
          verificationStatus: p.verification_status,
          receiptFilename: p.receipt_filename,
          receiptUrl: p.receipt_url,
          uploadedAt: p.uploaded_at,
          rejectionReason: p.rejection_reason,
          paidAt: p.paid_at,
          createdAt: p.created_at,
        }))
      : [],
    coupon: rawCoupon
      ? {
          couponId: rawCoupon.coupon_id,
          couponCode: rawCoupon.coupon_code,
          discountType: rawCoupon.discount_type,
          discountAmount: parseFloat(rawCoupon.discount_amount) || 0,
        }
      : null,
    shipments: Array.isArray(rawShipments)
      ? rawShipments.map((s) => ({
          id: s.id,
          trackingNumber: s.tracking_number,
          courierName: s.courier_name,
          courierPhone: s.courier_phone,
          shipmentStatus: s.shipment_status,
          shippingCost: parseFloat(s.shipping_cost) || 0,
          estimatedDeliveryDate: s.estimated_delivery_date,
          shippedAt: s.shipped_at,
          deliveredAt: s.delivered_at,
          deliveryNotes: s.delivery_notes,
        }))
      : [],
  }

  // Convenience shortcuts matching existing frontend expectations
  if (order.payments.length > 0) {
    order.paymentMethod = order.payments[0].paymentMethod
    order.paymentReference = order.payments[0].paymentReference
  }
  if (order.shipments.length > 0) {
    order.shipment = order.shipments[0]
  }

  return order
}

export const checkoutApi = {
  /**
   * Preview checkout: calculates subtotals, coupon discounts, shipping fee, and verifies stock
   * POST /api/checkout/preview
   */
  async previewCheckout({ shippingAddressId = null, couponCode = null } = {}) {
    const payload = {}
    if (shippingAddressId) payload.shipping_address_id = Number(shippingAddressId)
    if (couponCode && couponCode.trim()) payload.coupon_code = couponCode.trim()

    const res = await apiClient.post(API_ENDPOINTS.CHECKOUT.PREVIEW, payload)
    return normalizePreview(res.data)
  },

  /**
   * Create and finalize order
   * POST /api/checkout/orders
   */
  async createOrder({ shippingAddressId, paymentMethod, couponCode = null, customerNotes = null }) {
    const payload = {
      shipping_address_id: Number(shippingAddressId),
      payment_method: paymentMethod,
    }
    if (couponCode && couponCode.trim()) payload.coupon_code = couponCode.trim()
    if (customerNotes && customerNotes.trim()) payload.customer_notes = customerNotes.trim()

    const res = await apiClient.post(API_ENDPOINTS.CHECKOUT.CREATE_ORDER, payload)
    const data = res.data
    return {
      order: data?.order ? normalizeOrder(data.order) : null,
      payment: data?.payment || null,
      message: res.message,
    }
  },

  /**
   * Retrieve authenticated customer's orders
   * GET /api/orders
   */
  async getCustomerOrders({ page = 1, limit = 10 } = {}) {
    const res = await apiClient.get(API_ENDPOINTS.ORDERS.LIST, {
      params: { page, limit },
    })
    const data = res.data
    const orders = Array.isArray(data?.orders)
      ? data.orders.map((o) => ({
          id: o.id,
          orderNumber: o.order_number,
          orderDate: o.placed_at,
          placedAt: o.placed_at,
          orderStatus: o.order_status,
          paymentStatus: o.payment_status,
          paymentMethod: o.payment_method,
          paymentProvider: o.payment_provider,
          paymentReference: o.payment_reference,
          shipmentStatus: o.shipment_status,
          trackingNumber: o.tracking_number,
          totalAmount: parseFloat(o.total_amount) || 0,
          currency: o.currency || 'ETB',
          totalItems: o.total_items || 0,
          items: [], // overview
        }))
      : []

    return {
      orders,
      pagination: data?.pagination || { total: orders.length, page, limit, totalPages: 1 },
    }
  },

  /**
   * Retrieve full order details by ID
   * GET /api/orders/:id
   */
  async getOrderById(orderId) {
    const res = await apiClient.get(API_ENDPOINTS.ORDERS.DETAILS(orderId))
    const data = res.data
    return normalizeOrder(
      data?.order,
      data?.items,
      data?.payments,
      data?.coupon,
      data?.shipments
    )
  },

  /**
   * Cancel an eligible order
   * POST /api/orders/:id/cancel
   */
  async cancelOrder(orderId, cancellationReason) {
    const res = await apiClient.post(API_ENDPOINTS.ORDERS.CANCEL(orderId), {
      cancellation_reason: cancellationReason,
    })
    return res.data
  },

  /**
   * Get shipment tracking for order
   * GET /api/orders/:id/tracking
   */
  async getOrderTracking(orderId) {
    const res = await apiClient.get(API_ENDPOINTS.ORDERS.TRACKING(orderId))
    return res.data
  },

  /**
   * Retrieve active payment instructions
   * GET /api/payments/instructions
   */
  async getPaymentInstructions() {
    const res = await apiClient.get(API_ENDPOINTS.PAYMENTS.INSTRUCTIONS)
    return res.data || {}
  },

  /**
   * Retrieve payment status and details
   * GET /api/payments/:paymentId
   */
  async getPaymentDetails(paymentId) {
    const res = await apiClient.get(API_ENDPOINTS.PAYMENTS.DETAILS(paymentId))
    return res.data
  },

  /**
   * Upload payment receipt image
   * POST /api/payments/:paymentId/receipt
   */
  async uploadPaymentReceipt(paymentId, file) {
    const formData = new FormData()
    formData.append('receipt', file)

    const res = await apiClient.post(
      API_ENDPOINTS.PAYMENTS.UPLOAD_RECEIPT(paymentId),
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return res.data
  },

  /**
   * Validate coupon code against current cart
   * POST /api/coupons/validate
   */
  async validateCoupon(code) {
    const res = await apiClient.post(API_ENDPOINTS.COUPONS.VALIDATE, {
      code: code.trim(),
    })
    return res.data
  },
}

export default checkoutApi
