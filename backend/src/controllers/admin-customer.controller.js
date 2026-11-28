/**
 * IBTU E-Commerce Backend
 * src/controllers/admin-customer.controller.js
 */

const AdminCustomerService = require('../services/admin-customer.service');
const ApiResponse = require('../utils/api-response');

class AdminCustomerController {
  static async getAllCustomers(req, res, next) {
    try {
      const result = await AdminCustomerService.getAllCustomers(req.query);
      return ApiResponse.success(res, 'Customers retrieved successfully', result);
    } catch (err) {
      next(err);
    }
  }

  static async getCustomerDetails(req, res, next) {
    try {
      const result = await AdminCustomerService.getCustomerById(req.params.customerId);
      return ApiResponse.success(res, 'Customer details retrieved successfully', result);
    } catch (err) {
      next(err);
    }
  }

  static async updateCustomer(req, res, next) {
    try {
      const result = await AdminCustomerService.updateCustomer(
        req.params.customerId,
        req.body,
        req.user
      );
      return ApiResponse.success(res, 'Customer updated successfully', result);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminCustomerController;
