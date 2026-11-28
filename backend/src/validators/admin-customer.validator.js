/**
 * IBTU E-Commerce Backend
 * src/validators/admin-customer.validator.js
 */

const { body, param } = require('express-validator');
const validate = require('../middleware/validate');

const validateCustomerId = [
  param('customerId').isInt({ min: 1 }).withMessage('customerId must be a positive integer.'),
  validate,
];

const validateUpdateCustomer = [
  param('customerId').isInt({ min: 1 }).withMessage('customerId must be a positive integer.'),
  body('first_name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('first_name must be between 1 and 100 characters.'),
  body('last_name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('last_name must be between 1 and 100 characters.'),
  body('phone')
    .optional({ nullable: true })
    .trim()
    .isLength({ min: 7, max: 30 })
    .withMessage('phone must be between 7 and 30 characters.'),
  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be a boolean.'),
  body('reason')
    .optional()
    .isString()
    .isLength({ max: 500 })
    .withMessage('reason must be at most 500 characters.'),
  body('password')
    .not()
    .exists()
    .withMessage('Password changes are not permitted through admin customer updates.'),
  body('password_hash')
    .not()
    .exists()
    .withMessage('password_hash cannot be modified directly.'),
  validate,
];

module.exports = {
  validateCustomerId,
  validateUpdateCustomer,
};
