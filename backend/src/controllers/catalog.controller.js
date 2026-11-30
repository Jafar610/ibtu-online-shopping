/**
 * IBTU E-Commerce Backend
 * src/controllers/catalog.controller.js
 *
 * Public Catalog HTTP Controller
 */

const { validationResult } = require('express-validator');
const ApiResponse = require('../utils/api-response');
const AppError = require('../utils/app-error');
const CatalogService = require('../services/catalog.service');
const { pool } = require('../config/database');

function assertValid(req) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    throw AppError.unprocessable('Validation failed', messages);
  }
}

class CatalogController {
  /**
   * GET /api/catalog/products
   * List public products with search, filter, sort, pagination
   */
  static async listProducts(req, res, next) {
    try {
      assertValid(req);
      const result = await CatalogService.getProducts(req.query);
      return ApiResponse.success(
        res,
        'Products retrieved successfully',
        result.products,
        result.meta
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/catalog/products/featured
   * List featured products
   */
  static async getFeatured(req, res, next) {
    try {
      assertValid(req);
      const limit = req.query.limit ? parseInt(req.query.limit, 10) : 8;
      const products = await CatalogService.getFeaturedProducts(limit);
      return ApiResponse.success(res, 'Featured products retrieved successfully', products);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/catalog/products/:slug
   * Single product details by slug or ID
   */
  static async getProductDetails(req, res, next) {
    try {
      assertValid(req);
      const identifier = req.params.slug;
      const product = await CatalogService.getProductDetails(identifier);
      return ApiResponse.success(res, 'Product details retrieved successfully', product);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/catalog/categories
   * List active categories with product counts and hierarchical structure
   */
  static async listCategories(req, res, next) {
    try {
      assertValid(req);
      const categories = await CatalogService.getCategories();
      return ApiResponse.success(res, 'Categories retrieved successfully', categories);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/catalog/categories/:slug/products
   * List products in a category
   */
  static async getCategoryProducts(req, res, next) {
    try {
      assertValid(req);
      const categorySlug = req.params.slug;
      const result = await CatalogService.getCategoryProducts(categorySlug, req.query);
      return ApiResponse.success(
        res,
        'Category products retrieved successfully',
        {
          category: result.category,
          products: result.products,
        },
        result.meta
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/catalog/products/:id/related
   * Get related products for a given product
   */
  static async getRelatedProducts(req, res, next) {
    try {
      assertValid(req);
      const identifier = req.params.id;
      const limit = req.query.limit ? parseInt(req.query.limit, 10) : 4;
      const products = await CatalogService.getRelatedProducts(identifier, limit);
      return ApiResponse.success(res, 'Related products retrieved successfully', products);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/catalog/products/:id/reviews
   * Public: List approved reviews for a product
   */
  static async getProductReviews(req, res, next) {
    try {
      const productId = parseInt(req.params.id, 10);
      if (!Number.isInteger(productId) || productId < 1) {
        throw AppError.badRequest('Invalid product ID.');
      }

      const [rows] = await pool.execute(
        `SELECT
           pr.id,
           pr.product_id,
           pr.rating,
           pr.title,
           pr.review,
           pr.is_verified_purchase,
           pr.created_at,
           TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS author_name
         FROM product_reviews pr
         INNER JOIN users u ON pr.user_id = u.id
         WHERE pr.product_id = ? AND pr.review_status = 'approved'
         ORDER BY pr.created_at DESC`,
        [productId]
      );

      const reviews = rows.map((r) => ({
        id: r.id,
        productId: r.product_id,
        author: r.author_name || 'Verified Customer',
        rating: Number(r.rating),
        title: r.title || '',
        body: r.review,
        verified: Boolean(r.is_verified_purchase),
        date: r.created_at,
        helpful: 0,
      }));

      return ApiResponse.success(res, 'Product reviews retrieved successfully', { reviews });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/catalog/products/:id/reviews
   * Authenticated: Submit a product review (starts as pending for Admin moderation)
   */
  static async createProductReview(req, res, next) {
    try {
      const productId = parseInt(req.params.id, 10);
      if (!Number.isInteger(productId) || productId < 1) {
        throw AppError.badRequest('Invalid product ID.');
      }

      const rating = parseInt(req.body.rating, 10);
      const title = req.body.title ? String(req.body.title).trim().slice(0, 150) : null;
      const reviewText = req.body.review ? String(req.body.review).trim() : '';

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw AppError.badRequest('Rating must be an integer between 1 and 5.');
      }
      if (!reviewText) {
        throw AppError.badRequest('Review text is required.');
      }

      const [[product]] = await pool.execute(
        `SELECT id FROM products WHERE id = ? AND status = 'active' LIMIT 1`,
        [productId]
      );
      if (!product) {
        throw AppError.notFound('Product not found.');
      }

      const [[verifiedOrder]] = await pool.execute(
        `SELECT o.id
         FROM orders o
         INNER JOIN order_items oi ON oi.order_id = o.id
         WHERE o.user_id = ?
           AND oi.product_id = ?
           AND o.order_status IN ('confirmed', 'processing', 'shipped', 'delivered')
         ORDER BY o.id DESC
         LIMIT 1`,
        [req.user.id, productId]
      );

      const isVerifiedPurchase = verifiedOrder ? 1 : 0;
      const orderId = verifiedOrder ? verifiedOrder.id : null;

      const [result] = await pool.execute(
        `INSERT INTO product_reviews
           (product_id, user_id, order_id, rating, title, review, is_verified_purchase, review_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [productId, req.user.id, orderId, rating, title, reviewText, isVerifiedPurchase]
      );

      return ApiResponse.created(res, 'Review submitted and awaiting moderation.', {
        review: {
          id: result.insertId,
          product_id: productId,
          rating,
          title,
          review: reviewText,
          is_verified_purchase: Boolean(isVerifiedPurchase),
          review_status: 'pending',
        },
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = CatalogController;
