/**
 * IBTU E-Commerce Backend
 * src/controllers/admin.controller.js
 *
 * Administrative Controller
 * Handles administrative metrics and RBAC management.
 */

const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const ApiResponse = require('../utils/api-response');
const AppError = require('../utils/app-error');
const PermissionService = require('../services/permission.service');
const StoreSettings = require('../config/store-settings');

class AdminController {
  /**
   * Get Admin Dashboard overview
   * GET /api/admin/dashboard
   * Requires: requireRole('Admin')
   */
  static async getDashboard(req, res, next) {
    try {
      const [[userStats], [productStats], [orderStats]] = await Promise.all([
        pool.execute('SELECT COUNT(*) AS total_users FROM users'),
        pool.execute('SELECT COUNT(*) AS total_products FROM products'),
        pool.execute('SELECT COUNT(*) AS total_orders FROM orders'),
      ]);

      const data = {
        total_users: userStats[0]?.total_users || 0,
        total_products: productStats[0]?.total_products || 0,
        total_orders: orderStats[0]?.total_orders || 0,
        server_time: new Date().toISOString(),
      };

      return ApiResponse.success(res, 'Admin dashboard metrics retrieved successfully', data);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get system roles and permissions list
   * GET /api/admin/roles
   * Requires: requirePermission('roles.manage')
   */
  static async getRolesAndPermissions(req, res, next) {
    try {
      const [[roles], [permissions], [rolePermissions], [userCounts]] = await Promise.all([
        pool.execute('SELECT * FROM roles ORDER BY id ASC'),
        pool.execute('SELECT * FROM permissions ORDER BY id ASC'),
        pool.execute(
          `SELECT rp.role_id, p.name AS permission_name
           FROM role_permissions rp
           INNER JOIN permissions p ON rp.permission_id = p.id
           ORDER BY rp.role_id ASC, p.id ASC`
        ),
        pool.execute(
          `SELECT ur.role_id, COUNT(DISTINCT ur.user_id) AS user_count
           FROM user_roles ur
           INNER JOIN users u ON ur.user_id = u.id
           WHERE u.is_active = 1
           GROUP BY ur.role_id`
        ),
      ]);

      return ApiResponse.success(res, 'Roles and permissions retrieved successfully', {
        roles,
        permissions,
        role_permissions: rolePermissions,
        user_counts: userCounts,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get monthly sales & order trends
   * GET /api/admin/reports/sales-trends?months=6
   * Requires: requireRole('Admin')
   */
  static async getSalesTrends(req, res, next) {
    try {
      const parsedMonths = parseInt(req.query.months, 10);
      const months = Number.isFinite(parsedMonths)
        ? Math.min(24, Math.max(1, parsedMonths))
        : 6;

      const now = new Date();
      const startMonthDate = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
      const pad = (n) => String(n).padStart(2, '0');
      const startDateStr = `${startMonthDate.getFullYear()}-${pad(startMonthDate.getMonth() + 1)}-01 00:00:00`;

      const [rows] = await pool.execute(
        `SELECT
           DATE_FORMAT(COALESCE(placed_at, created_at), '%Y-%m') AS month_key,
           COUNT(*) AS total_orders,
           SUM(CASE WHEN order_status NOT IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) AS active_orders,
           SUM(CASE WHEN order_status NOT IN ('cancelled', 'refunded') AND payment_status = 'paid' THEN 1 ELSE 0 END) AS paid_orders,
           COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled', 'refunded') AND payment_status = 'paid' THEN total_amount ELSE 0 END), 0) AS revenue
         FROM orders
         WHERE COALESCE(placed_at, created_at) >= ?
         GROUP BY month_key
         ORDER BY month_key ASC`,
        [startDateStr]
      );

      const rowMap = new Map(rows.map((r) => [r.month_key, r]));
      const series = [];
      let totalRevenue = 0;
      let totalOrders = 0;
      let paidOrders = 0;

      for (let i = 0; i < months; i++) {
        const d = new Date(startMonthDate.getFullYear(), startMonthDate.getMonth() + i, 1);
        const monthKey = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
        const shortLabel = d.toLocaleDateString('en-US', { month: 'short' });
        const label = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        const match = rowMap.get(monthKey);

        const monthRevenue = Number(match?.revenue || 0);
        const monthTotalOrders = Number(match?.total_orders || 0);
        const monthActiveOrders = Number(match?.active_orders || 0);
        const monthPaidOrders = Number(match?.paid_orders || 0);

        totalRevenue += monthRevenue;
        totalOrders += monthTotalOrders;
        paidOrders += monthPaidOrders;

        series.push({
          month: monthKey,
          shortLabel,
          label,
          revenue: monthRevenue,
          total_orders: monthTotalOrders,
          active_orders: monthActiveOrders,
          paid_orders: monthPaidOrders,
        });
      }

      return ApiResponse.success(res, 'Sales trends retrieved successfully', {
        months,
        summary: {
          months,
          total_revenue: totalRevenue,
          total_orders: totalOrders,
          paid_orders: paidOrders,
        },
        series,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get chronological system audit logs
   * GET /api/admin/audit-logs?page=1&limit=10
   * Requires: requireRole('Admin')
   */
  static async getAuditLogs(req, res, next) {
    try {
      const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
      const offset = (pageNum - 1) * limitNum;

      const conditions = [];
      const params = [];

      if (req.query.action) {
        conditions.push('al.action = ?');
        params.push(String(req.query.action).trim());
      }
      if (req.query.entity_type) {
        conditions.push('al.entity_type = ?');
        params.push(String(req.query.entity_type).trim());
      }
      if (req.query.search) {
        const s = `%${String(req.query.search).trim()}%`;
        conditions.push(
          '(al.action LIKE ? OR al.entity_type LIKE ? OR al.description LIKE ? OR u.email LIKE ? OR CONCAT(u.first_name, " ", u.last_name) LIKE ?)'
        );
        params.push(s, s, s, s, s);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const parseJsonSafe = (val) => {
        if (!val) return null;
        if (typeof val === 'object') return val;
        try {
          return JSON.parse(val);
        } catch {
          return val;
        }
      };

      const [[countRows], [rows]] = await Promise.all([
        pool.execute(
          `SELECT COUNT(*) AS total
           FROM audit_logs al
           LEFT JOIN users u ON al.user_id = u.id
           ${whereClause}`,
          params
        ),
        pool.execute(
          `SELECT
             al.id,
             al.user_id,
             al.action,
             al.entity_type,
             al.entity_id,
             al.description,
             al.old_values,
             al.new_values,
             al.ip_address,
             al.created_at,
             TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS actor_name,
             u.email AS actor_email,
             (
               SELECT r.name
               FROM user_roles ur
               INNER JOIN roles r ON ur.role_id = r.id
               WHERE ur.user_id = u.id
               ORDER BY r.id ASC
               LIMIT 1
             ) AS actor_role
           FROM audit_logs al
           LEFT JOIN users u ON al.user_id = u.id
           ${whereClause}
           ORDER BY al.created_at DESC, al.id DESC
           LIMIT ${limitNum} OFFSET ${offset}`,
          params
        ),
      ]);

      const total = Number(countRows[0]?.total || 0);
      const totalPages = Math.max(1, Math.ceil(total / limitNum));

      const logs = rows.map((row) => ({
        id: row.id,
        user_id: row.user_id,
        actor_name: row.actor_name || row.actor_email || 'System',
        actor_email: row.actor_email || null,
        actor_role: row.actor_role ? row.actor_role.toLowerCase() : 'system',
        action: row.action,
        entity_type: row.entity_type,
        entity_id: row.entity_id,
        description: row.description,
        old_values: parseJsonSafe(row.old_values),
        new_values: parseJsonSafe(row.new_values),
        ip_address: row.ip_address,
        created_at: row.created_at,
      }));

      return ApiResponse.success(res, 'Audit logs retrieved successfully', {
        logs,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get live actionable notifications for Admin / Data Encoder navbar
   * GET /api/admin/notifications
   * Requires: requireRole('Admin', 'Data Encoder')
   */
  static async getNotifications(req, res, next) {
    try {
      const isAdmin = await PermissionService.hasRole(req.user.id, ['Admin']);
      const notifications = [];

      const [lowStockRows] = await pool.execute(
        `SELECT pv.id, pv.sku, pv.stock_quantity, pv.low_stock_threshold, pv.updated_at, p.name AS product_name
         FROM product_variants pv
         INNER JOIN products p ON pv.product_id = p.id
         WHERE pv.is_active = 1 AND pv.stock_quantity <= pv.low_stock_threshold
         ORDER BY pv.stock_quantity ASC, pv.updated_at DESC
         LIMIT 5`
      );

      for (const row of lowStockRows) {
        notifications.push({
          id: `low-stock-${row.id}`,
          type: 'inventory',
          title: row.stock_quantity <= 0 ? 'Out of Stock Variant' : 'Low Stock Alert',
          description: `${row.product_name} (${row.sku}) has ${row.stock_quantity} unit${
            row.stock_quantity === 1 ? '' : 's'
          } remaining.`,
          created_at: row.updated_at,
          link: '/admin/inventory',
        });
      }

      if (isAdmin) {
        const [[pendingPayments], [pendingOrders], [pendingReviews], [newMessages]] = await Promise.all([
          pool.execute(
            `SELECT p.id, p.payment_reference, p.amount, p.created_at, o.order_number, o.customer_name
             FROM payments p
             INNER JOIN orders o ON p.order_id = o.id
             WHERE p.payment_status = 'processing'
                OR p.transaction_response LIKE '%"verification_status":"awaiting_review"%'
             ORDER BY p.created_at DESC
             LIMIT 5`
          ),
          pool.execute(
            `SELECT id, order_number, customer_name, total_amount, placed_at, created_at
             FROM orders
             WHERE order_status = 'pending'
             ORDER BY COALESCE(placed_at, created_at) DESC
             LIMIT 5`
          ),
          pool.execute(
            `SELECT r.id, r.rating, r.created_at, p.name AS product_name
             FROM product_reviews r
             INNER JOIN products p ON r.product_id = p.id
             WHERE r.review_status = 'pending'
             ORDER BY r.created_at DESC
             LIMIT 5`
          ),
          pool.execute(
            `SELECT id, name, subject, created_at
             FROM contact_messages
             WHERE message_status = 'new'
             ORDER BY created_at DESC
             LIMIT 5`
          ),
        ]);

        for (const row of pendingPayments) {
          notifications.push({
            id: `payment-${row.id}`,
            type: 'payment',
            title: 'Payment Receipt Awaiting Review',
            description: `${row.customer_name || 'Customer'} submitted ${Number(row.amount || 0).toLocaleString()} ETB for Order ${row.order_number}.`,
            created_at: row.created_at,
            link: `/admin/payments/${row.id}`,
          });
        }

        for (const row of pendingOrders) {
          notifications.push({
            id: `order-${row.id}`,
            type: 'order',
            title: 'Pending Order Confirmation',
            description: `Order ${row.order_number} from ${row.customer_name || 'Customer'} (${Number(row.total_amount || 0).toLocaleString()} ETB).`,
            created_at: row.placed_at || row.created_at,
            link: `/admin/orders/${row.id}`,
          });
        }

        for (const row of pendingReviews) {
          notifications.push({
            id: `review-${row.id}`,
            type: 'review',
            title: 'Product Review Pending Moderation',
            description: `${row.rating}★ review submitted for ${row.product_name}.`,
            created_at: row.created_at,
            link: `/admin/reviews/${row.id}`,
          });
        }

        for (const row of newMessages) {
          notifications.push({
            id: `message-${row.id}`,
            type: 'message',
            title: 'New Customer Message',
            description: `${row.name}: ${row.subject || 'Inquiry'}`,
            created_at: row.created_at,
            link: `/admin/contact-messages/${row.id}`,
          });
        }
      }

      notifications.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

      return ApiResponse.success(res, 'Admin notifications retrieved successfully', {
        notifications: notifications.slice(0, 20),
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get live sidebar badge counts for Admin / Data Encoder
   * GET /api/admin/nav-counts
   * Requires: requireRole('Admin', 'Data Encoder')
   */
  static async getNavCounts(req, res, next) {
    try {
      const isAdmin = await PermissionService.hasRole(req.user.id, ['Admin']);

      const [[productRows], [lowStockRows]] = await Promise.all([
        pool.execute('SELECT COUNT(*) AS total_products FROM products'),
        pool.execute(
          `SELECT COUNT(*) AS low_stock_count
           FROM product_variants
           WHERE is_active = 1 AND stock_quantity <= low_stock_threshold`
        ),
      ]);

      let pendingOrders = 0;
      let newMessages = 0;
      if (isAdmin) {
        const [[orderRows], [messageRows]] = await Promise.all([
          pool.execute(`SELECT COUNT(*) AS pending_orders FROM orders WHERE order_status = 'pending'`),
          pool.execute(`SELECT COUNT(*) AS new_messages FROM contact_messages WHERE message_status = 'new'`),
        ]);
        pendingOrders = Number(orderRows[0]?.pending_orders || 0);
        newMessages = Number(messageRows[0]?.new_messages || 0);
      }

      return ApiResponse.success(res, 'Navigation counts retrieved successfully', {
        total_products: Number(productRows[0]?.total_products || 0),
        pending_orders: pendingOrders,
        low_stock_count: Number(lowStockRows[0]?.low_stock_count || 0),
        new_messages: newMessages,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * List staff users (Admin & Data Encoder)
   * GET /api/admin/users
   */
  static async getStaffUsers(req, res, next) {
    try {
      const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
      const offset = (pageNum - 1) * limitNum;

      const conditions = [`r.name IN ('Admin', 'Data Encoder')`];
      const params = [];

      if (req.query.search && req.query.search.trim()) {
        const s = `%${req.query.search.trim()}%`;
        conditions.push(
          '(u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)'
        );
        params.push(s, s, s, s);
      }

      if (req.query.role === 'admin') {
        conditions.push(`r.name = 'Admin'`);
      } else if (req.query.role === 'data_encoder') {
        conditions.push(`r.name = 'Data Encoder'`);
      }

      if (req.query.status === 'Active' || req.query.status === 'active') {
        conditions.push('u.is_active = 1');
      } else if (req.query.status === 'Inactive' || req.query.status === 'inactive') {
        conditions.push('u.is_active = 0');
      }

      const whereClause = `WHERE ${conditions.join(' AND ')}`;

      const sortMap = {
        'date-desc': 'u.created_at DESC',
        'date-asc': 'u.created_at ASC',
        'name-asc': 'u.first_name ASC, u.last_name ASC',
        'name-desc': 'u.first_name DESC, u.last_name DESC',
        'login-desc': 'u.last_login_at DESC',
      };
      const orderBy = sortMap[req.query.sort_by] || 'u.created_at DESC';

      const [[countRows], [rows]] = await Promise.all([
        pool.execute(
          `SELECT COUNT(DISTINCT u.id) AS total
           FROM users u
           INNER JOIN user_roles ur ON u.id = ur.user_id
           INNER JOIN roles r ON ur.role_id = r.id
           ${whereClause}`,
          params
        ),
        pool.execute(
          `SELECT
             u.id,
             u.first_name,
             u.last_name,
             u.email,
             u.phone,
             u.is_active,
             u.last_login_at,
             u.created_at,
             u.updated_at,
             MIN(r.name) AS role_name
           FROM users u
           INNER JOIN user_roles ur ON u.id = ur.user_id
           INNER JOIN roles r ON ur.role_id = r.id
           ${whereClause}
           GROUP BY u.id
           ORDER BY ${orderBy}
           LIMIT ${limitNum} OFFSET ${offset}`,
          params
        ),
      ]);

      const total = Number(countRows[0]?.total || 0);
      const total_pages = Math.max(1, Math.ceil(total / limitNum));

      return ApiResponse.success(res, 'Staff users retrieved successfully', {
        users: rows,
        pagination: { total, page: pageNum, limit: limitNum, total_pages },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get single staff user details
   * GET /api/admin/users/:userId
   */
  static async getStaffUserDetails(req, res, next) {
    try {
      const userId = parseInt(req.params.userId, 10);
      if (!Number.isInteger(userId) || userId < 1) {
        throw AppError.badRequest('Invalid user ID.');
      }

      const [rows] = await pool.execute(
        `SELECT
           u.id,
           u.first_name,
           u.last_name,
           u.email,
           u.phone,
           u.is_active,
           u.last_login_at,
           u.created_at,
           u.updated_at,
           MIN(r.name) AS role_name
         FROM users u
         INNER JOIN user_roles ur ON u.id = ur.user_id
         INNER JOIN roles r ON ur.role_id = r.id
         WHERE u.id = ? AND r.name IN ('Admin', 'Data Encoder')
         GROUP BY u.id
         LIMIT 1`,
        [userId]
      );

      if (rows.length === 0) {
        throw AppError.notFound('Staff user not found.');
      }

      return ApiResponse.success(res, 'Staff user details retrieved successfully', {
        user: rows[0],
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Create a new staff user (Admin or Data Encoder)
   * POST /api/admin/users
   */
  static async createStaffUser(req, res, next) {
    const conn = await pool.getConnection();
    try {
      const firstName = req.body.first_name ? String(req.body.first_name).trim() : '';
      const lastName = req.body.last_name ? String(req.body.last_name).trim() : '';
      const email = req.body.email ? String(req.body.email).trim().toLowerCase() : '';
      const phone = req.body.phone ? String(req.body.phone).trim() : '';
      const password = req.body.password ? String(req.body.password) : '';
      const requestedRole =
        req.body.role === 'admin' || req.body.role === 'Admin' ? 'Admin' : 'Data Encoder';
      const isActive = req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : 1;

      if (!firstName || !lastName) {
        throw AppError.badRequest('First name and last name are required.');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw AppError.badRequest('Please provide a valid email address.');
      }
      if (!phone) {
        throw AppError.badRequest('Phone number is required.');
      }
      if (password.length < 8) {
        throw AppError.badRequest('Password must be at least 8 characters.');
      }

      const [existing] = await conn.query(
        'SELECT id FROM users WHERE email = ? OR phone = ? LIMIT 1',
        [email, phone]
      );
      if (existing.length > 0) {
        throw AppError.conflict('A user with this email or phone already exists.');
      }

      const [[roleRow]] = await conn.query('SELECT id, name FROM roles WHERE name = ? LIMIT 1', [
        requestedRole,
      ]);
      if (!roleRow) {
        throw AppError.badRequest(`Role "${requestedRole}" does not exist.`);
      }

      const passwordHash = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS, 10) || 12);

      await conn.beginTransaction();
      const [insertRes] = await conn.query(
        `INSERT INTO users (first_name, last_name, email, phone, password_hash, is_active)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [firstName, lastName, email, phone, passwordHash, isActive]
      );
      const newUserId = insertRes.insertId;

      await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [
        newUserId,
        roleRow.id,
      ]);

      await conn.query(
        `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, new_values, ip_address)
         VALUES (?, 'create', 'user', ?, ?, ?, ?)`,
        [
          req.user.id,
          newUserId,
          `Created ${roleRow.name} staff account (${email})`,
          JSON.stringify({ email, role: roleRow.name, is_active: Boolean(isActive) }),
          req.ip || '127.0.0.1',
        ]
      );

      await conn.commit();

      return ApiResponse.created(res, 'Staff user created successfully', {
        user: {
          id: newUserId,
          first_name: firstName,
          last_name: lastName,
          email,
          phone,
          is_active: isActive,
          role_name: roleRow.name,
          last_login_at: null,
          created_at: new Date().toISOString(),
        },
      });
    } catch (err) {
      await conn.rollback();
      next(err);
    } finally {
      conn.release();
    }
  }

  /**
   * Update staff user profile, status, or role
   * PATCH /api/admin/users/:userId
   */
  static async updateStaffUser(req, res, next) {
    const conn = await pool.getConnection();
    try {
      const userId = parseInt(req.params.userId, 10);
      if (!Number.isInteger(userId) || userId < 1) {
        throw AppError.badRequest('Invalid user ID.');
      }

      const [rows] = await conn.query(
        `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.is_active, MIN(r.name) AS role_name
         FROM users u
         INNER JOIN user_roles ur ON u.id = ur.user_id
         INNER JOIN roles r ON ur.role_id = r.id
         WHERE u.id = ? AND r.name IN ('Admin', 'Data Encoder')
         GROUP BY u.id
         LIMIT 1`,
        [userId]
      );

      if (rows.length === 0) {
        throw AppError.notFound('Staff user not found.');
      }

      const current = rows[0];
      const nextFirstName =
        req.body.first_name !== undefined ? String(req.body.first_name).trim() : current.first_name;
      const nextLastName =
        req.body.last_name !== undefined ? String(req.body.last_name).trim() : current.last_name;
      const nextPhone = req.body.phone !== undefined ? String(req.body.phone).trim() : current.phone;
      const nextActive =
        req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : current.is_active;

      let nextRoleName = current.role_name;
      if (req.body.role !== undefined) {
        nextRoleName =
          req.body.role === 'admin' || req.body.role === 'Admin' ? 'Admin' : 'Data Encoder';
      }

      if (userId === req.user.id && (!nextActive || nextRoleName !== 'Admin')) {
        throw AppError.badRequest('You cannot deactivate or demote your own active Admin account.');
      }

      await conn.beginTransaction();

      await conn.query(
        `UPDATE users SET first_name = ?, last_name = ?, phone = ?, is_active = ?, updated_at = NOW() WHERE id = ?`,
        [nextFirstName, nextLastName, nextPhone, nextActive, userId]
      );

      if (nextRoleName !== current.role_name) {
        const [[roleRow]] = await conn.query('SELECT id FROM roles WHERE name = ? LIMIT 1', [
          nextRoleName,
        ]);
        if (!roleRow) {
          throw AppError.badRequest(`Role "${nextRoleName}" does not exist.`);
        }
        await conn.query(
          `DELETE ur FROM user_roles ur
           INNER JOIN roles r ON ur.role_id = r.id
           WHERE ur.user_id = ? AND r.name IN ('Admin', 'Data Encoder')`,
          [userId]
        );
        await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [
          userId,
          roleRow.id,
        ]);
      }

      await conn.query(
        `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, old_values, new_values, ip_address)
         VALUES (?, 'update', 'user', ?, ?, ?, ?, ?)`,
        [
          req.user.id,
          userId,
          `Updated staff account (${current.email})`,
          JSON.stringify({
            first_name: current.first_name,
            last_name: current.last_name,
            phone: current.phone,
            is_active: Boolean(current.is_active),
            role: current.role_name,
          }),
          JSON.stringify({
            first_name: nextFirstName,
            last_name: nextLastName,
            phone: nextPhone,
            is_active: Boolean(nextActive),
            role: nextRoleName,
          }),
          req.ip || '127.0.0.1',
        ]
      );

      await conn.commit();

      return ApiResponse.success(res, 'Staff user updated successfully', {
        user: {
          id: userId,
          first_name: nextFirstName,
          last_name: nextLastName,
          email: current.email,
          phone: nextPhone,
          is_active: nextActive,
          role_name: nextRoleName,
        },
      });
    } catch (err) {
      await conn.rollback();
      next(err);
    } finally {
      conn.release();
    }
  }

  /**
   * Get top-selling products and inventory valuation report
   * GET /api/admin/reports/overview?date_range=all
   * Requires: requireRole('Admin')
   */
  static async getReportsOverview(req, res, next) {
    try {
      const dateRange = String(req.query.date_range || 'all');
      const dateConditions = [`o.order_status NOT IN ('cancelled', 'refunded')`];
      const dateParams = [];

      if (dateRange === 'last30') {
        dateConditions.push('COALESCE(o.placed_at, o.created_at) >= DATE_SUB(NOW(), INTERVAL 30 DAY)');
      } else if (dateRange === 'last90') {
        dateConditions.push('COALESCE(o.placed_at, o.created_at) >= DATE_SUB(NOW(), INTERVAL 90 DAY)');
      } else if (/^\d{4}$/.test(dateRange)) {
        dateConditions.push('YEAR(COALESCE(o.placed_at, o.created_at)) = ?');
        dateParams.push(parseInt(dateRange, 10));
      }

      const whereOrder = `WHERE ${dateConditions.join(' AND ')}`;

      const [[topProductsRows], [inventoryRows]] = await Promise.all([
        pool.execute(
          `SELECT
             oi.product_id,
             oi.product_name,
             oi.sku,
             SUM(oi.quantity) AS units_sold,
             COALESCE(SUM(CASE WHEN o.payment_status = 'paid' THEN oi.total_price ELSE 0 END), 0) AS paid_revenue,
             COALESCE(SUM(oi.total_price), 0) AS gross_revenue,
             COUNT(DISTINCT o.id) AS order_count
           FROM order_items oi
           INNER JOIN orders o ON oi.order_id = o.id
           ${whereOrder}
           GROUP BY oi.product_id, oi.product_name, oi.sku
           ORDER BY units_sold DESC, gross_revenue DESC
           LIMIT 10`,
          dateParams
        ),
        pool.execute(
          `SELECT
             COUNT(*) AS total_skus,
             COALESCE(SUM(pv.stock_quantity), 0) AS total_units,
             SUM(CASE WHEN pv.stock_quantity <= 0 THEN 1 ELSE 0 END) AS out_of_stock_skus,
             SUM(CASE WHEN pv.stock_quantity > 0 AND pv.stock_quantity <= pv.low_stock_threshold THEN 1 ELSE 0 END) AS low_stock_skus,
             COALESCE(SUM(pv.stock_quantity * COALESCE(pv.sale_price, pv.price)), 0) AS total_valuation_etb
           FROM product_variants pv
           INNER JOIN products p ON pv.product_id = p.id
           WHERE pv.is_active = 1 AND p.status != 'archived'`
        ),
      ]);

      const inv = inventoryRows[0] || {};

      return ApiResponse.success(res, 'Reports overview retrieved successfully', {
        date_range: dateRange,
        top_products: topProductsRows.map((r) => ({
          product_id: r.product_id,
          product_name: r.product_name,
          sku: r.sku,
          units_sold: Number(r.units_sold || 0),
          paid_revenue: Number(r.paid_revenue || 0),
          gross_revenue: Number(r.gross_revenue || 0),
          order_count: Number(r.order_count || 0),
        })),
        inventory_valuation: {
          total_skus: Number(inv.total_skus || 0),
          total_units: Number(inv.total_units || 0),
          out_of_stock_skus: Number(inv.out_of_stock_skus || 0),
          low_stock_skus: Number(inv.low_stock_skus || 0),
          total_valuation_etb: Number(inv.total_valuation_etb || 0),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get persistent store settings
   * GET /api/admin/settings
   * Requires: requireRole('Admin')
   */
  static async getStoreSettings(req, res, next) {
    try {
      const settings = StoreSettings.getAll();
      return ApiResponse.success(res, 'Store settings retrieved successfully', { settings });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update persistent store settings
   * PUT /api/admin/settings
   * Requires: requireRole('Admin')
   */
  static async updateStoreSettings(req, res, next) {
    try {
      const previous = StoreSettings.getAll();
      const updated = StoreSettings.update(req.body || {});

      await pool.execute(
        `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, old_values, new_values, ip_address)
         VALUES (?, 'update', 'settings', NULL, 'Updated store settings configuration', ?, ?, ?)`,
        [
          req.user.id,
          JSON.stringify(previous),
          JSON.stringify(updated),
          req.ip || '127.0.0.1',
        ]
      );

      return ApiResponse.success(res, 'Store settings updated successfully', { settings: updated });
    } catch (err) {
      next(err);
    }
  }

  /**
   * List inventory movement audit logs
   * GET /api/admin/inventory/movements
   * Requires: requireRole('Admin', 'Data Encoder')
   */
  static async getInventoryMovements(req, res, next) {
    try {
      const [rows] = await pool.query(
        `SELECT
           im.*,
           pv.sku,
           pv.size,
           pv.color,
           pv.product_id,
           p.name AS product_name,
           (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC LIMIT 1) AS product_image,
           u.first_name AS user_first_name,
           u.last_name AS user_last_name,
           u.email AS user_email
         FROM inventory_movements im
         LEFT JOIN product_variants pv ON im.variant_id = pv.id
         LEFT JOIN products p ON pv.product_id = p.id
         LEFT JOIN users u ON im.user_id = u.id
         ORDER BY im.created_at DESC, im.id DESC
         LIMIT 200`
      );

      const movements = rows.map((r) => {
        const before = Number(r.quantity_before ?? 0);
        const after = Number(r.quantity_after ?? 0);
        const signedDelta = after - before;
        const actorName = [r.user_first_name, r.user_last_name].filter(Boolean).join(' ').trim()
          || r.user_email
          || 'System';

        return {
          id: r.id,
          variant_id: r.variant_id,
          product_id: r.product_id,
          product_name: r.product_name || 'Product',
          product_image: r.product_image || null,
          sku: r.sku || 'N/A',
          size: r.size || null,
          color: r.color || null,
          movement_type: r.movement_type,
          quantity: signedDelta !== 0 ? signedDelta : Number(r.quantity ?? 0),
          quantity_before: before,
          quantity_after: after,
          reference_type: r.reference_type || null,
          reference_id: r.reference_id || null,
          user_name: actorName,
          reason: r.reason || null,
          notes: r.notes || null,
          created_at: r.created_at,
        };
      });

      return ApiResponse.success(res, 'Inventory movements retrieved successfully', { movements });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminController;
