/**
 * IBTU E-Commerce Backend
 * src/controllers/admin-contact-message.controller.js
 */

const AdminContactMessageService = require('../services/admin-contact-message.service');
const ApiResponse = require('../utils/api-response');
const AppError = require('../utils/app-error');
const { pool } = require('../config/database');

class AdminContactMessageController {
  static async getAllMessages(req, res, next) {
    try {
      const result = await AdminContactMessageService.getAllMessages(req.query);
      return ApiResponse.success(res, 'Contact messages retrieved successfully', result);
    } catch (err) {
      next(err);
    }
  }

  static async getAssignableStaff(req, res, next) {
    try {
      const staff = await AdminContactMessageService.getAssignableStaff();
      return ApiResponse.success(res, 'Assignable staff retrieved successfully', { staff });
    } catch (err) {
      next(err);
    }
  }

  static async getMessageDetails(req, res, next) {
    try {
      const message = await AdminContactMessageService.getMessageById(req.params.messageId);
      return ApiResponse.success(res, 'Contact message details retrieved successfully', { message });
    } catch (err) {
      next(err);
    }
  }

  static async updateMessage(req, res, next) {
    try {
      const message = await AdminContactMessageService.updateMessage(
        req.params.messageId,
        req.body,
        req.user
      );
      return ApiResponse.success(res, 'Contact message updated successfully', { message });
    } catch (err) {
      next(err);
    }
  }

  static async createPublicMessage(req, res, next) {
    try {
      const name = req.body.name ? String(req.body.name).trim() : '';
      const email = req.body.email ? String(req.body.email).trim() : '';
      const phone = req.body.phone ? String(req.body.phone).trim().slice(0, 30) : null;
      const subject = req.body.subject ? String(req.body.subject).trim() : '';
      const message = req.body.message ? String(req.body.message).trim() : '';

      if (name.length < 2 || name.length > 150) {
        throw AppError.badRequest('Full name must be between 2 and 150 characters.');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 191) {
        throw AppError.badRequest('Please provide a valid email address.');
      }
      if (subject.length < 3 || subject.length > 200) {
        throw AppError.badRequest('Subject must be between 3 and 200 characters.');
      }
      if (message.length < 10 || message.length > 2000) {
        throw AppError.badRequest('Message must be between 10 and 2000 characters.');
      }

      const [result] = await pool.execute(
        `INSERT INTO contact_messages (name, email, phone, subject, message, message_status)
         VALUES (?, ?, ?, ?, ?, 'new')`,
        [name, email, phone || null, subject, message]
      );

      return ApiResponse.created(res, 'Contact message submitted successfully', {
        message: {
          id: result.insertId,
          name,
          email,
          phone: phone || null,
          subject,
          message_status: 'new',
        },
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminContactMessageController;
