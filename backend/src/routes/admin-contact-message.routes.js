/**
 * IBTU E-Commerce Backend
 * src/routes/admin-contact-message.routes.js
 *
 * Admin Contact Message Management Routes
 * Mounted at /api/admin/contact-messages
 */

const express = require('express');
const router = express.Router();

const AdminContactMessageController = require('../controllers/admin-contact-message.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/permission.middleware');
const {
  validateMessageId,
  validateUpdateMessage,
} = require('../validators/admin-contact-message.validator');

router.use(authenticate);

// List assignable staff (placed BEFORE /:messageId)
router.get('/staff', requireRole('Admin', 'Data Encoder'), AdminContactMessageController.getAssignableStaff);

// View messages: Admin or Data Encoder
router.get('/', requireRole('Admin', 'Data Encoder'), AdminContactMessageController.getAllMessages);
router.get(
  '/:messageId',
  requireRole('Admin', 'Data Encoder'),
  validateMessageId,
  AdminContactMessageController.getMessageDetails
);

// Update status, staff assignment, and internal notes: Admin only
router.patch(
  '/:messageId',
  requireRole('Admin'),
  validateUpdateMessage,
  AdminContactMessageController.updateMessage
);

module.exports = router;
