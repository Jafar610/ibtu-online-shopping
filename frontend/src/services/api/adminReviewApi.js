/**
 * IBTU E-Commerce Frontend
 * src/services/api/adminReviewApi.js
 *
 * Dedicated Admin API Service for Product Review Moderation.
 */

import apiClient from './apiClient'
import { API_ENDPOINTS, formatImageUrl } from '../../config/apiConfig'

export function normalizeAdminReview(rev) {
  if (!rev) return null
  return {
    id: rev.id,
    productId: rev.product_id,
    productName: rev.product_name || 'Product',
    productSlug: rev.product_slug || '',
    productCategory: rev.category_name || 'Uncategorized',
    productImage: formatImageUrl(rev.product_image, '/placeholder-product.png'),
    userId: rev.user_id,
    orderId: rev.order_id,
    author: rev.reviewer_name || rev.reviewer_email || 'Customer',
    reviewerEmail: rev.reviewer_email || null,
    rating: Number(rev.rating) || 0,
    title: rev.title || '',
    body: rev.review || '',
    verified: Boolean(rev.is_verified_purchase),
    status: rev.review_status || 'pending',
    moderatedBy: rev.moderator_name || (rev.moderated_by ? `Staff #${rev.moderated_by}` : null),
    moderatedAt: rev.moderated_at || null,
    moderationNote: rev.moderation_note || '',
    date: rev.created_at,
    createdAt: rev.created_at,
    updatedAt: rev.updated_at,
  }
}

export const adminReviewApi = {
  async getReviews(params = {}) {
    const cleanParams = {}
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '' && params[key] !== 'all') {
        cleanParams[key] = params[key]
      }
    })
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_REVIEWS.LIST, { params: cleanParams })
    const data = res.data || {}
    return {
      reviews: (data.reviews || []).map(normalizeAdminReview),
      pagination: data.pagination || { total: 0, page: 1, limit: 20, total_pages: 1 },
    }
  },

  async getReviewDetails(reviewId) {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_REVIEWS.DETAILS(reviewId))
    return normalizeAdminReview(res.data?.review)
  },

  async approveReview(reviewId, moderationNote = '') {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_REVIEWS.APPROVE(reviewId), {
      moderation_note: moderationNote,
    })
    return normalizeAdminReview(res.data?.review)
  },

  async rejectReview(reviewId, moderationNote) {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_REVIEWS.REJECT(reviewId), {
      moderation_note: moderationNote,
    })
    return normalizeAdminReview(res.data?.review)
  },
}

export default adminReviewApi
