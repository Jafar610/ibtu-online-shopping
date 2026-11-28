/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminPaymentApi.js
 *
 * Dedicated Admin API Service for Payment Verification, Receipt Inspection, and Status Moderation.
 * Enforces admin authorization, secure blob retrieval for private receipts, and error normalization.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS } from '../../config/apiConfig'

/**
 * Normalizes an admin payment record
 */
export function normalizeAdminPayment(payment) {
  if (!payment) return null

  const customerName =
    payment.customer_name ||
    payment.customer?.name ||
    'Customer'

  const customerEmail = payment.customer_email || payment.customer?.email || null
  const customerPhone = payment.customer_phone || payment.customer?.phone || null

  const amount =
    payment.amount !== undefined
      ? parseFloat(payment.amount)
      : payment.amount_expected !== undefined
      ? parseFloat(payment.amount_expected)
      : 0

  const verificationStatus =
    payment.verification_status ||
    (payment.receipt_filename ? 'awaiting_review' : 'pending_upload')

  const hasReceipt = Boolean(
    payment.receipt_filename ||
    payment.receipt_uploaded ||
    verificationStatus === 'awaiting_review' ||
    verificationStatus === 'successful' ||
    verificationStatus === 'rejected'
  )

  return {
    id: payment.payment_id || payment.id,
    paymentId: payment.payment_id || payment.id,
    orderId: payment.order_id,
    orderNumber: payment.order_number,
    paymentReference: payment.payment_reference,
    paymentMethod: payment.payment_method,
    paymentProvider: payment.payment_provider,
    amount,
    currency: payment.currency || 'ETB',
    orderStatus: payment.order_status,
    paymentStatus: payment.payment_status,
    verificationStatus,
    customer: {
      name: customerName,
      email: customerEmail,
      phone: customerPhone,
    },
    receipt: {
      hasReceipt,
      reviewStatus:
        verificationStatus === 'awaiting_review'
          ? 'pending'
          : verificationStatus === 'successful'
          ? 'approved'
          : verificationStatus === 'rejected'
          ? 'rejected'
          : 'not_required',
      receiptFilename: payment.receipt_filename || null,
      uploadedAt: payment.receipt_uploaded_at || payment.uploaded_at || null,
      rejectionReason: payment.rejection_reason || null,
      reviewedBy: payment.reviewed_by || null,
      reviewedAt: payment.reviewed_at || null,
    },
    paidAt: payment.paid_at || null,
    createdAt: payment.created_at,
    paymentDate: payment.created_at,
  }
}

export const adminPaymentApi = {
  /**
   * List all payments with search, method, and status filters
   * @param {Object} params
   */
  async getAllPayments(params = {}) {
    const cleanParams = {}
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '' && params[key] !== 'all') {
        cleanParams[key] = params[key]
      }
    })

    const res = await apiClient.get(API_ENDPOINTS.ADMIN_PAYMENTS.LIST, { params: cleanParams })
    const data = res.data || {}

    return {
      payments: Array.isArray(data.payments) ? data.payments.map(normalizeAdminPayment) : [],
      pagination: data.pagination || {
        total: 0,
        page: cleanParams.page || 1,
        limit: cleanParams.limit || 20,
        totalPages: 1,
      },
    }
  },

  /**
   * Retrieve list of pending payments awaiting review
   */
  async getPendingPayments() {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_PAYMENTS.PENDING)
    const data = res.data || {}
    const list = Array.isArray(data.payments) ? data.payments : []
    return list.map(normalizeAdminPayment)
  },

  /**
   * Retrieve single payment details
   * @param {number|string} paymentId
   */
  async getPaymentDetails(paymentId) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_PAYMENTS.DETAILS(paymentId))
    const raw = res.data || {}
    return normalizeAdminPayment(raw)
  },

  /**
   * Fetch secure binary blob for receipt image with authentication headers
   * and return a local temporary Object URL
   * @param {number|string} paymentId
   * @returns {Promise<string>} Blob URL (e.g. "blob:http://...")
   */
  async getReceiptBlobUrl(paymentId) {
    const blob = await apiClient.get(API_ENDPOINTS.ADMIN_PAYMENTS.VIEW_RECEIPT(paymentId), {
      responseType: 'blob',
    })
    if (!(blob instanceof Blob) || blob.size === 0) {
      throw new Error('Invalid or empty receipt file received from server.')
    }
    return URL.createObjectURL(blob)
  },

  /**
   * Approve a valid payment as Admin
   * @param {number|string} paymentId
   */
  async approvePayment(paymentId) {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_PAYMENTS.APPROVE(paymentId))
    return res.data || res
  },

  /**
   * Reject a payment with a required reason
   * @param {number|string} paymentId
   * @param {string} rejectionReason
   */
  async rejectPayment(paymentId, rejectionReason) {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_PAYMENTS.REJECT(paymentId), {
      rejection_reason: rejectionReason,
    })
    return res.data || res
  },

  /**
   * Update configurable bank/mobile money instructions
   * @param {string} method
   * @param {Object} data
   */
  async updateInstructions(method, data) {
    const res = await apiClient.put(API_ENDPOINTS.ADMIN_PAYMENTS.UPDATE_INSTRUCTIONS(method), data)
    return res.data || res
  },
}

export default adminPaymentApi
