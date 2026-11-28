/**
 * IBTU E-Commerce Backend
 * src/controllers/admin-contact-message.controller.js
 */

const AdminContactMessageService = require('../services/admin-contact-message.service');
const ApiResponse = require('../utils/api-response');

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
}

module.exports = AdminContactMessageController;
