/**
 * IBTU E-Commerce Backend
 * src/validators/admin-contact-message.validator.js
 */

const { body, param } = require('express-validator');
const validate = require('../middleware/validate');

const validateMessageId = [
  param('messageId').isInt({ min: 1 }).withMessage('messageId must be a positive integer.'),
  validate,
];

const validateUpdateMessage = [
  param('messageId').isInt({ min: 1 }).withMessage('messageId must be a positive integer.'),
  body('message_status')
    .optional()
    .isIn(['new', 'in_progress', 'resolved', 'closed'])
    .withMessage('message_status must be one of: new, in_progress, resolved, closed.'),
  body('assigned_to')
    .optional({ nullable: true })
    .custom((val) => val === null || val === '' || (Number.isInteger(Number(val)) && Number(val) >= 1))
    .withMessage('assigned_to must be a valid staff user ID or null.'),
  body('admin_notes')
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 5000 })
    .withMessage('admin_notes must be at most 5000 characters.'),
  validate,
];

module.exports = {
  validateMessageId,
  validateUpdateMessage,
};
