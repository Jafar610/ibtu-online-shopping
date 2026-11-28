/**
 * IBTU E-Commerce Backend
 * src/validators/admin-review.validator.js
 */

const { body, param } = require('express-validator');
const validate = require('../middleware/validate');

const validateReviewId = [
  param('reviewId').isInt({ min: 1 }).withMessage('reviewId must be a positive integer.'),
  validate,
];

const validateApproveReview = [
  param('reviewId').isInt({ min: 1 }).withMessage('reviewId must be a positive integer.'),
  body('moderation_note')
    .optional()
    .isString()
    .isLength({ max: 500 })
    .withMessage('moderation_note must be at most 500 characters.'),
  validate,
];

const validateRejectReview = [
  param('reviewId').isInt({ min: 1 }).withMessage('reviewId must be a positive integer.'),
  body('moderation_note')
    .trim()
    .notEmpty()
    .withMessage('moderation_note is required when rejecting a review.')
    .bail()
    .isLength({ min: 3, max: 500 })
    .withMessage('moderation_note must be between 3 and 500 characters.'),
  validate,
];

module.exports = {
  validateReviewId,
  validateApproveReview,
  validateRejectReview,
};
