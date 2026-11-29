/**
 * IBTU E-Commerce Backend
 * src/controllers/admin.controller.js
 *
 * Administrative Controller
 * Handles administrative metrics and RBAC management.
 */

const { pool } = require('../config/database');
const ApiResponse = require('../utils/api-response');
const PermissionService = require('../services/permission.service');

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
      if (isAdmin) {
        const [[orderRows]] = await pool.execute(
          `SELECT COUNT(*) AS pending_orders FROM orders WHERE order_status = 'pending'`
        );
        pendingOrders = Number(orderRows[0]?.pending_orders || 0);
      }

      return ApiResponse.success(res, 'Navigation counts retrieved successfully', {
        total_products: Number(productRows[0]?.total_products || 0),
        pending_orders: pendingOrders,
        low_stock_count: Number(lowStockRows[0]?.low_stock_count || 0),
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminController;
