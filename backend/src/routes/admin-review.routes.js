/**
 * IBTU E-Commerce Backend
 * src/routes/admin-review.routes.js
 *
 * Admin Product Review Moderation Routes
 * Mounted at /api/admin/reviews
 */

const express = require('express');
const router = express.Router();

const AdminReviewController = require('../controllers/admin-review.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/permission.middleware');
const {
  validateReviewId,
  validateApproveReview,
  validateRejectReview,
} = require('../validators/admin-review.validator');

router.use(authenticate);

// View reviews: Admin or Data Encoder
router.get('/', requireRole('Admin', 'Data Encoder'), AdminReviewController.getAllReviews);
router.get(
  '/:reviewId',
  requireRole('Admin', 'Data Encoder'),
  validateReviewId,
  AdminReviewController.getReviewDetails
);

// Moderate reviews: Admin only
router.patch(
  '/:reviewId/approve',
  requireRole('Admin'),
  validateApproveReview,
  AdminReviewController.approveReview
);
router.patch(
  '/:reviewId/reject',
  requireRole('Admin'),
  validateRejectReview,
  AdminReviewController.rejectReview
);

module.exports = router;
