/**
 * IBTU E-Commerce Backend
 * src/routes/admin.routes.js
 *
 * Dedicated Admin & RBAC Routes
 * Uses role and permission middleware to restrict access.
 */

const express = require('express');
const router = express.Router();

const AdminController = require('../controllers/admin.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole, requirePermission } = require('../middleware/permission.middleware');

// All admin routes require authentication first
router.use(authenticate);

// Role-protected route: Only Admin role can access
router.get('/dashboard', requireRole('Admin'), AdminController.getDashboard);
router.get('/reports/sales-trends', requireRole('Admin'), AdminController.getSalesTrends);
router.get('/reports/overview', requireRole('Admin'), AdminController.getReportsOverview);
router.get('/audit-logs', requireRole('Admin'), AdminController.getAuditLogs);
router.get('/inventory/movements', requireRole('Admin', 'Data Encoder'), AdminController.getInventoryMovements);
router.get('/notifications', requireRole('Admin', 'Data Encoder'), AdminController.getNotifications);
router.get('/nav-counts', requireRole('Admin', 'Data Encoder'), AdminController.getNavCounts);

// Store settings (Admin only)
router.get('/settings', requireRole('Admin'), AdminController.getStoreSettings);
router.put('/settings', requireRole('Admin'), AdminController.updateStoreSettings);

// Staff user management (Admin only)
router.get('/users', requireRole('Admin'), AdminController.getStaffUsers);
router.get('/users/:userId', requireRole('Admin'), AdminController.getStaffUserDetails);
router.post('/users', requireRole('Admin'), AdminController.createStaffUser);
router.patch('/users/:userId', requireRole('Admin'), AdminController.updateStaffUser);

// Permission-protected route: Requires 'roles.manage' permission (Admin only, Data Encoder lacks this)
router.get('/roles', requirePermission('roles.manage'), AdminController.getRolesAndPermissions);

module.exports = router;
