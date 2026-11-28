/**
 * IBTU E-Commerce Backend
 * src/services/admin-contact-message.service.js
 *
 * Admin Contact Message Management Service
 * Handles listing, filtering, viewing details, status updates, staff assignment, and internal admin notes.
 */

const { pool } = require('../config/database');
const AppError = require('../utils/app-error');

class AdminContactMessageService {
  /**
   * List contact messages with search, status filter, sorting, and pagination
   */
  static async getAllMessages({
    search = '',
    message_status = '',
    sort_by = 'created_at',
    sort_order = 'desc',
    page = 1,
    limit = 20,
  } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    const params = [];

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(cm.name LIKE ? OR cm.email LIKE ? OR cm.subject LIKE ? OR cm.message LIKE ?)');
      params.push(term, term, term, term);
    }

    if (['new', 'in_progress', 'resolved', 'closed'].includes(message_status)) {
      conditions.push('cm.message_status = ?');
      params.push(message_status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortColumns = {
      created_at: 'cm.created_at',
      updated_at: 'cm.updated_at',
    };
    const sortCol = sortColumns[sort_by] || 'cm.created_at';
    const sortDir = String(sort_order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const countSql = `SELECT COUNT(*) AS total FROM contact_messages cm ${whereClause}`;
    const [countRows] = await pool.execute(countSql, params);
    const total = countRows[0]?.total || 0;

    const dataSql = `
      SELECT
        cm.id,
        cm.name,
        cm.email,
        cm.phone,
        cm.subject,
        cm.message,
        cm.message_status,
        cm.assigned_to,
        cm.admin_notes,
        cm.replied_at,
        cm.created_at,
        cm.updated_at,
        CONCAT(s.first_name, ' ', s.last_name) AS assigned_staff_name,
        s.email AS assigned_staff_email
      FROM contact_messages cm
      LEFT JOIN users s ON cm.assigned_to = s.id
      ${whereClause}
      ORDER BY ${sortCol} ${sortDir}
      LIMIT ${limitNum} OFFSET ${offset}
    `;

    const [rows] = await pool.execute(dataSql, params);

    return {
      messages: rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        total_pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    };
  }

  /**
   * List active staff members (Admin / Data Encoder) eligible for message assignment
   */
  static async getAssignableStaff() {
    const [rows] = await pool.execute(
      `SELECT DISTINCT u.id, u.first_name, u.last_name, u.email, r.name AS role_name
       FROM users u
       INNER JOIN user_roles ur ON u.id = ur.user_id
       INNER JOIN roles r ON ur.role_id = r.id
       WHERE u.is_active = 1 AND r.name IN ('Admin', 'Data Encoder')
       ORDER BY u.first_name ASC`
    );
    return rows;
  }

  /**
   * Retrieve single contact message details
   */
  static async getMessageById(messageId) {
    const [rows] = await pool.execute(
      `SELECT
         cm.id,
         cm.name,
         cm.email,
         cm.phone,
         cm.subject,
         cm.message,
         cm.message_status,
         cm.assigned_to,
         cm.admin_notes,
         cm.replied_at,
         cm.created_at,
         cm.updated_at,
         CONCAT(s.first_name, ' ', s.last_name) AS assigned_staff_name,
         s.email AS assigned_staff_email
       FROM contact_messages cm
       LEFT JOIN users s ON cm.assigned_to = s.id
       WHERE cm.id = ?
       LIMIT 1`,
      [messageId]
    );

    if (rows.length === 0) {
      throw AppError.notFound('Contact message not found.');
    }

    return rows[0];
  }

  /**
   * Update contact message status, assigned_to, or internal admin_notes
   */
  static async updateMessage(messageId, updates, adminUser) {
    const current = await this.getMessageById(messageId);

    const allowedFields = {};
    if (updates.message_status !== undefined) {
      if (!['new', 'in_progress', 'resolved', 'closed'].includes(updates.message_status)) {
        throw AppError.unprocessable('Invalid message_status value.');
      }
      allowedFields.message_status = updates.message_status;
    }

    if (updates.assigned_to !== undefined) {
      if (updates.assigned_to === null || updates.assigned_to === '') {
        allowedFields.assigned_to = null;
      } else {
        const staffId = parseInt(updates.assigned_to, 10);
        const [staffRows] = await pool.execute(
          `SELECT u.id
           FROM users u
           INNER JOIN user_roles ur ON u.id = ur.user_id
           INNER JOIN roles r ON ur.role_id = r.id
           WHERE u.id = ? AND u.is_active = 1 AND r.name IN ('Admin', 'Data Encoder')
           LIMIT 1`,
          [staffId]
        );
        if (staffRows.length === 0) {
          throw AppError.unprocessable('assigned_to must reference an active staff member.');
        }
        allowedFields.assigned_to = staffId;
      }
    }

    if (updates.admin_notes !== undefined) {
      allowedFields.admin_notes = updates.admin_notes === null ? null : String(updates.admin_notes).trim();
    }

    const keys = Object.keys(allowedFields);
    if (keys.length === 0) {
      throw AppError.badRequest('No valid fields provided to update.');
    }

    const setClauses = keys.map((k) => `${k} = ?`).join(', ');
    const values = keys.map((k) => allowedFields[k]);

    await pool.execute(`UPDATE contact_messages SET ${setClauses}, updated_at = NOW() WHERE id = ?`, [
      ...values,
      messageId,
    ]);

    const oldValues = {};
    const newValues = {};
    keys.forEach((k) => {
      oldValues[k] = current[k];
      newValues[k] = allowedFields[k];
    });

    await pool.execute(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, old_values, new_values)
       VALUES (?, 'CONTACT_MESSAGE_UPDATE', 'contact_message', ?, ?, ?, ?)`,
      [
        adminUser.id,
        messageId,
        `Updated contact message #${messageId}`,
        JSON.stringify(oldValues),
        JSON.stringify(newValues),
      ]
    );

    return this.getMessageById(messageId);
  }
}

module.exports = AdminContactMessageService;
