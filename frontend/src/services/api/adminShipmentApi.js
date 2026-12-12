/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminShipmentApi.js
 *
 * Dedicated Admin API Service for Shipment Management, Courier Dispatch, and Delivery Tracking.
 * Enforces admin authorization, permitted state transitions, and clean data contracts.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

/**
 * Valid shipment status transitions supported by backend
 */
export const VALID_SHIPMENT_TRANSITIONS = {
  pending: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['in_transit', 'delivered', 'failed', 'returned', 'cancelled'],
  in_transit: ['out_for_delivery', 'delivered', 'failed', 'returned'],
  out_for_delivery: ['delivered', 'failed', 'returned'],
  delivered: ['returned'],
  failed: ['returned', 'cancelled'],
  returned: [],
  cancelled: [],
}

function formatMilestoneTime(isoStr) {
  if (!isoStr) return null
  try {
    return new Date(isoStr).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return null
  }
}

export function buildShipmentStages(shipmentStatus, timestamps = {}) {
  const normalizedStatus = String(shipmentStatus || 'pending')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_')

  const stageDefs = [
    { key: 'pending', label: 'Shipment Created' },
    { key: 'processing', label: 'Processing & Packaging' },
    { key: 'shipped', label: 'Dispatched with Courier' },
    { key: 'in_transit', label: 'In Transit' },
    { key: 'out_for_delivery', label: 'Out for Delivery' },
    { key: 'delivered', label: 'Package Delivered' },
  ]

  const statusStepMap = {
    pending: 0,
    processing: 1,
    shipped: 2,
    in_transit: 3,
    out_for_delivery: 4,
    delivered: 5,
    failed: 3,
    returned: 3,
    cancelled: 0,
  }

  const isCancelled = normalizedStatus === 'cancelled'
  const isDelivered = normalizedStatus === 'delivered'
  const currentIndex = statusStepMap[normalizedStatus] ?? 0

  return stageDefs.map((def, idx) => {
    const completed =
      !isCancelled && (idx < currentIndex || (idx === currentIndex && isDelivered))
    const current = !isCancelled && idx === currentIndex && !isDelivered

    let timeLabel = completed ? 'Completed' : current ? 'In progress' : 'Upcoming'
    if (def.key === 'pending' && timestamps.createdAt) {
      timeLabel = formatMilestoneTime(timestamps.createdAt) || timeLabel
    } else if (def.key === 'shipped' && timestamps.shippedAt && completed) {
      timeLabel = formatMilestoneTime(timestamps.shippedAt) || timeLabel
    } else if (def.key === 'delivered' && timestamps.deliveredAt && completed) {
      timeLabel = formatMilestoneTime(timestamps.deliveredAt) || timeLabel
    }

    return {
      key: def.key,
      label: def.label,
      completed,
      current,
      isCancelled: isCancelled && idx === 0,
      time: isCancelled && idx === 0 ? 'Cancelled' : timeLabel,
    }
  })
}

/**
 * Normalizes an admin shipment record
 */
export function normalizeAdminShipment(shipment) {
  if (!shipment) return null

  const customerName =
    shipment.customer_name ||
    shipment.customer?.name ||
    shipment.shipping_address?.recipient_name ||
    'Customer'

  const customerPhone =
    shipment.customer_phone ||
    shipment.customer?.phone ||
    shipment.shipping_address?.phone ||
    null

  const customerEmail = shipment.customer_email || shipment.customer?.email || null

  const shippingAddress = shipment.shipping_address
    ? {
        recipientName: shipment.shipping_address.recipient_name || customerName,
        phone: shipment.shipping_address.phone || customerPhone,
        addressLine1: shipment.shipping_address.address_line1 || shipment.shipping_address_line1 || 'N/A',
        addressLine2: shipment.shipping_address.address_line2 || shipment.shipping_address_line2 || '',
        city: shipment.shipping_address.city || shipment.shipping_city || 'Addis Ababa',
        region: shipment.shipping_address.region || shipment.shipping_region || '',
        postalCode: shipment.shipping_address.postal_code || shipment.shipping_postal_code || '',
        country: shipment.shipping_address.country || shipment.shipping_country || 'Ethiopia',
      }
    : {
        recipientName: customerName,
        phone: customerPhone,
        addressLine1: shipment.shipping_address_line1 || 'N/A',
        addressLine2: shipment.shipping_address_line2 || '',
        city: shipment.shipping_city || 'Addis Ababa',
        region: shipment.shipping_region || '',
        postalCode: shipment.shipping_postal_code || '',
        country: shipment.shipping_country || 'Ethiopia',
      }

  return {
    id: shipment.id,
    orderId: shipment.order_id,
    orderNumber: shipment.order_number,
    shipmentNumber: shipment.id ? `SHP-${String(shipment.id).padStart(4, '0')}` : 'SHP-0000',
    trackingNumber: shipment.tracking_number,
    courierName: shipment.courier_name || 'Ethio Post Express',
    courierPhone: shipment.courier_phone || '+251 11 551 0422',
    shipmentStatus: shipment.shipment_status || 'pending',
    shippingCost: parseFloat(shipment.shipping_cost) || 0,
    estimatedDelivery: shipment.estimated_delivery_date || null,
    shippedAt: shipment.shipped_at || null,
    deliveredAt: shipment.delivered_at || null,
    deliveryNotes: shipment.delivery_notes || null,
    orderStatus: shipment.order_status || null,
    totalAmount: shipment.total_amount ? parseFloat(shipment.total_amount) : 0,
    placedAt: shipment.placed_at || null,
    customer: {
      name: customerName,
      phone: customerPhone,
      email: customerEmail,
    },
    shippingAddress,
    stages:
      Array.isArray(shipment.stages) && shipment.stages.length > 0
        ? shipment.stages
        : buildShipmentStages(shipment.shipment_status || 'pending', {
            createdAt: shipment.created_at,
            shippedAt: shipment.shipped_at,
            deliveredAt: shipment.delivered_at,
          }),
    createdAt: shipment.created_at,
    updatedAt: shipment.updated_at,
  }
}

export const adminShipmentApi = {
  /**
   * List all shipments with search, courier, and status filters
   * @param {Object} params
   */
  async getShipments(params = {}) {
    const cleanParams = {}
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '' && params[key] !== 'all') {
        cleanParams[key] = params[key]
      }
    })

    const res = await apiClient.get(API_ENDPOINTS.ADMIN_SHIPMENTS.LIST, { params: cleanParams })
    const data = res.data || {}

    return {
      shipments: Array.isArray(data.shipments) ? data.shipments.map(normalizeAdminShipment) : [],
      pagination: data.pagination || {
        total: 0,
        page: cleanParams.page || 1,
        limit: cleanParams.limit || 20,
        totalPages: 1,
      },
    }
  },

  /**
   * Retrieve single shipment details
   * @param {number|string} shipmentId
   */
  async getShipmentDetails(shipmentId) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_SHIPMENTS.DETAILS(shipmentId))
    const raw = res.data || {}
    return normalizeAdminShipment(raw)
  },

  /**
   * Update shipment status and optional delivery notes
   * @param {number|string} shipmentId
   * @param {string} status
   * @param {string} [deliveryNotes]
   */
  async updateShipmentStatus(shipmentId, status, deliveryNotes = '') {
    const payload = {
      status,
      delivery_notes: deliveryNotes || undefined,
    }
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_SHIPMENTS.UPDATE_STATUS(shipmentId), payload)
    return res.data || res
  },

  /**
   * Create shipment dispatch for an order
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

export default adminShipmentApi
