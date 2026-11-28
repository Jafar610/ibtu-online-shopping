/**
 * IBTU E-Commerce Backend
 * src/controllers/admin-review.controller.js
 */

const AdminReviewService = require('../services/admin-review.service');
const ApiResponse = require('../utils/api-response');

class AdminReviewController {
  static async getAllReviews(req, res, next) {
    try {
      const result = await AdminReviewService.getAllReviews(req.query);
      return ApiResponse.success(res, 'Product reviews retrieved successfully', result);
    } catch (err) {
      next(err);
    }
  }

  static async getReviewDetails(req, res, next) {
    try {
      const review = await AdminReviewService.getReviewById(req.params.reviewId);
      return ApiResponse.success(res, 'Product review details retrieved successfully', { review });
    } catch (err) {
      next(err);
    }
  }

  static async approveReview(req, res, next) {
    try {
      const review = await AdminReviewService.approveReview(
        req.params.reviewId,
        req.body.moderation_note,
        req.user
      );
      return ApiResponse.success(res, 'Product review approved successfully', { review });
    } catch (err) {
      next(err);
    }
  }

  static async rejectReview(req, res, next) {
    try {
      const review = await AdminReviewService.rejectReview(
        req.params.reviewId,
        req.body.moderation_note,
        req.user
      );
      return ApiResponse.success(res, 'Product review rejected successfully', { review });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminReviewController;
