/**
 * IBTU E-Commerce Backend
 * src/routes/admin-customer.routes.js
 *
 * Admin Customer Management Routes
 * Mounted at /api/admin/customers
 */

const express = require('express');
const router = express.Router();

const AdminCustomerController = require('../controllers/admin-customer.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole, requirePermission } = require('../middleware/permission.middleware');
const {
  validateCustomerId,
  validateUpdateCustomer,
} = require('../validators/admin-customer.validator');

router.use(authenticate);

// Read-only customer access: Admin or Data Encoder with customers.view
router.get(
  '/',
  requireRole('Admin', 'Data Encoder'),
  requirePermission('customers.view'),
  AdminCustomerController.getAllCustomers
);

router.get(
  '/:customerId',
  requireRole('Admin', 'Data Encoder'),
  requirePermission('customers.view'),
  validateCustomerId,
  AdminCustomerController.getCustomerDetails
);

// Permitted customer updates & activation/deactivation: Admin only
router.patch(
  '/:customerId',
  requireRole('Admin'),
  validateUpdateCustomer,
  AdminCustomerController.updateCustomer
);

module.exports = router;
