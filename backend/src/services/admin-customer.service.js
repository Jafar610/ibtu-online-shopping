/**
 * IBTU E-Commerce Backend
 * src/services/admin-customer.service.js
 *
 * Admin Customer Management Service
 * Handles listing, searching, filtering, viewing details, and permitted status/profile updates.
 * Never exposes password_hash or authentication tokens.
 */

const { pool } = require('../config/database');
const AppError = require('../utils/app-error');

class AdminCustomerService {
  /**
   * List customers with search, status filter, registration date range, sorting, and pagination
   */
  static async getAllCustomers({
    search = '',
    status = '',
    registration_range = '',
    sort_by = 'created_at',
    sort_order = 'desc',
    page = 1,
    limit = 20,
  } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const conditions = ["r.name = 'Customer'"];
    const params = [];

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
      params.push(term, term, term, term);
    }

    if (status === 'active') {
      conditions.push('u.is_active = 1');
    } else if (status === 'inactive') {
      conditions.push('u.is_active = 0');
    }

    if (registration_range === 'last30') {
      conditions.push('u.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)');
    } else if (registration_range === 'last90') {
      conditions.push('u.created_at >= DATE_SUB(NOW(), INTERVAL 90 DAY)');
    } else if (registration_range === '2026') {
      conditions.push('YEAR(u.created_at) = 2026');
    } else if (registration_range === '2025') {
      conditions.push('YEAR(u.created_at) = 2025');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortColumns = {
      created_at: 'u.created_at',
      first_name: 'u.first_name',
      total_spending: 'total_spending',
      order_count: 'order_count',
    };
    const sortCol = sortColumns[sort_by] || 'u.created_at';
    const sortDir = String(sort_order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const countSql = `
      SELECT COUNT(DISTINCT u.id) AS total
      FROM users u
      INNER JOIN user_roles ur ON u.id = ur.user_id
      INNER JOIN roles r ON ur.role_id = r.id
      ${whereClause}
    `;
    const [countRows] = await pool.execute(countSql, params);
    const total = countRows[0]?.total || 0;

    const dataSql = `
      SELECT
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.is_active,
        u.email_verified_at,
        u.last_login_at,
        u.created_at,
        u.updated_at,
        COUNT(DISTINCT o.id) AS order_count,
        COALESCE(SUM(CASE WHEN o.order_status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_spending
      FROM users u
      INNER JOIN user_roles ur ON u.id = ur.user_id
      INNER JOIN roles r ON ur.role_id = r.id
      LEFT JOIN orders o ON o.user_id = u.id
      ${whereClause}
      GROUP BY u.id, u.first_name, u.last_name, u.email, u.phone, u.is_active, u.email_verified_at, u.last_login_at, u.created_at, u.updated_at
      ORDER BY ${sortCol} ${sortDir}
      LIMIT ${limitNum} OFFSET ${offset}
    `;

    const [rows] = await pool.execute(dataSql, params);

    return {
      customers: rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        total_pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    };
  }

  /**
   * Retrieve single customer details including saved addresses and order history summary
   */
  static async getCustomerById(customerId) {
    const [userRows] = await pool.execute(
      `SELECT
         u.id,
         u.first_name,
         u.last_name,
         u.email,
         u.phone,
         u.is_active,
         u.email_verified_at,
         u.last_login_at,
         u.created_at,
         u.updated_at
       FROM users u
       INNER JOIN user_roles ur ON u.id = ur.user_id
       INNER JOIN roles r ON ur.role_id = r.id
       WHERE u.id = ? AND r.name = 'Customer'
       LIMIT 1`,
      [customerId]
    );

    if (userRows.length === 0) {
      throw AppError.notFound('Customer not found.');
    }

    const customer = userRows[0];

    const [addresses] = await pool.execute(
      `SELECT id, address_type, recipient_name, phone, country, region, city, address_line1, address_line2, postal_code, is_default, created_at
       FROM customer_addresses
       WHERE user_id = ?
       ORDER BY is_default DESC, created_at DESC`,
      [customerId]
    );

    const [orders] = await pool.execute(
      `SELECT id, order_number, order_status, payment_status, total_amount, created_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 50`,
      [customerId]
    );

    const orderCount = orders.length;
    const totalSpending = orders.reduce(
      (sum, o) => (o.order_status !== 'cancelled' ? sum + parseFloat(o.total_amount || 0) : sum),
      0
    );

    return {
      customer: {
        ...customer,
        order_count: orderCount,
        total_spending: totalSpending,
      },
      addresses,
      orders,
    };
  }

  /**
   * Update permitted customer fields (first_name, last_name, phone, is_active)
   * Never allows password_hash updates.
   */
  static async updateCustomer(customerId, updates, adminUser) {
    const existing = await this.getCustomerById(customerId);
    const current = existing.customer;

    const allowedFields = {};
    if (updates.first_name !== undefined) allowedFields.first_name = String(updates.first_name).trim();
    if (updates.last_name !== undefined) allowedFields.last_name = String(updates.last_name).trim();
    if (updates.phone !== undefined) allowedFields.phone = updates.phone ? String(updates.phone).trim() : null;
    if (updates.is_active !== undefined) allowedFields.is_active = updates.is_active ? 1 : 0;

    const keys = Object.keys(allowedFields);
    if (keys.length === 0) {
      throw AppError.badRequest('No permitted fields provided for update.');
    }

    if (allowedFields.phone && allowedFields.phone !== current.phone) {
      const [dup] = await pool.execute('SELECT id FROM users WHERE phone = ? AND id != ?', [
        allowedFields.phone,
        customerId,
      ]);
      if (dup.length > 0) {
        throw AppError.conflict('Phone number is already in use by another account.');
      }
    }

    const setClauses = keys.map((k) => `${k} = ?`).join(', ');
    const values = keys.map((k) => allowedFields[k]);

    await pool.execute(`UPDATE users SET ${setClauses}, updated_at = NOW() WHERE id = ?`, [
      ...values,
      customerId,
    ]);

    const actionType =
      allowedFields.is_active !== undefined && allowedFields.is_active !== current.is_active
        ? 'CUSTOMER_STATUS_UPDATE'
        : 'CUSTOMER_UPDATE';

    const oldValues = {};
    const newValues = {};
    keys.forEach((k) => {
      oldValues[k] = current[k];
      newValues[k] = allowedFields[k];
    });

    await pool.execute(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, old_values, new_values)
       VALUES (?, ?, 'user', ?, ?, ?, ?)`,
      [
        adminUser.id,
        actionType,
        customerId,
        updates.reason
          ? `Admin updated customer #${customerId}: ${updates.reason}`
          : `Admin updated customer #${customerId}`,
        JSON.stringify(oldValues),
        JSON.stringify(newValues),
      ]
    );

    return this.getCustomerById(customerId);
  }
}

module.exports = AdminCustomerService;
