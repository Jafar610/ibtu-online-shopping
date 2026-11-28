/**
 * IBTU E-Commerce Backend
 * src/services/admin-review.service.js
 *
 * Admin Product Review Moderation Service
 * Handles listing, filtering, viewing details, approving, and rejecting product_reviews.
 */

const { pool } = require('../config/database');
const AppError = require('../utils/app-error');

class AdminReviewService {
  /**
   * List product reviews with search, moderation status, rating, verified purchase filter, and pagination
   */
  static async getAllReviews({
    search = '',
    review_status = '',
    rating = '',
    is_verified_purchase = '',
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
      conditions.push(
        '(p.name LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ? OR pr.title LIKE ? OR pr.review LIKE ?)'
      );
      params.push(term, term, term, term, term);
    }

    if (['pending', 'approved', 'rejected'].includes(review_status)) {
      conditions.push('pr.review_status = ?');
      params.push(review_status);
    }

    if (rating && ['1', '2', '3', '4', '5'].includes(String(rating))) {
      conditions.push('pr.rating = ?');
      params.push(parseInt(rating, 10));
    }

    if (is_verified_purchase === 'true' || is_verified_purchase === '1') {
      conditions.push('pr.is_verified_purchase = 1');
    } else if (is_verified_purchase === 'false' || is_verified_purchase === '0') {
      conditions.push('pr.is_verified_purchase = 0');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortColumns = {
      created_at: 'pr.created_at',
      rating: 'pr.rating',
    };
    const sortCol = sortColumns[sort_by] || 'pr.created_at';
    const sortDir = String(sort_order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const countSql = `
      SELECT COUNT(*) AS total
      FROM product_reviews pr
      INNER JOIN products p ON pr.product_id = p.id
      INNER JOIN users u ON pr.user_id = u.id
      ${whereClause}
    `;
    const [countRows] = await pool.execute(countSql, params);
    const total = countRows[0]?.total || 0;

    const dataSql = `
      SELECT
        pr.id,
        pr.product_id,
        pr.user_id,
        pr.order_id,
        pr.rating,
        pr.title,
        pr.review,
        pr.is_verified_purchase,
        pr.review_status,
        pr.moderated_by,
        pr.moderated_at,
        pr.moderation_note,
        pr.created_at,
        pr.updated_at,
        p.name AS product_name,
        p.slug AS product_slug,
        c.name AS category_name,
        (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS product_image,
        CONCAT(u.first_name, ' ', u.last_name) AS reviewer_name,
        u.email AS reviewer_email,
        CONCAT(m.first_name, ' ', m.last_name) AS moderator_name
      FROM product_reviews pr
      INNER JOIN products p ON pr.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      INNER JOIN users u ON pr.user_id = u.id
      LEFT JOIN users m ON pr.moderated_by = m.id
      ${whereClause}
      ORDER BY ${sortCol} ${sortDir}
      LIMIT ${limitNum} OFFSET ${offset}
    `;

    const [rows] = await pool.execute(dataSql, params);

    return {
      reviews: rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        total_pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    };
  }

  /**
   * Retrieve full details for a single product review
   */
  static async getReviewById(reviewId) {
    const [rows] = await pool.execute(
      `SELECT
         pr.id,
         pr.product_id,
         pr.user_id,
         pr.order_id,
         pr.rating,
         pr.title,
         pr.review,
         pr.is_verified_purchase,
         pr.review_status,
         pr.moderated_by,
         pr.moderated_at,
         pr.moderation_note,
         pr.created_at,
         pr.updated_at,
         p.name AS product_name,
         p.slug AS product_slug,
         c.name AS category_name,
         (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS product_image,
         CONCAT(u.first_name, ' ', u.last_name) AS reviewer_name,
         u.email AS reviewer_email,
         CONCAT(m.first_name, ' ', m.last_name) AS moderator_name
       FROM product_reviews pr
       INNER JOIN products p ON pr.product_id = p.id
       LEFT JOIN categories c ON p.category_id = c.id
       INNER JOIN users u ON pr.user_id = u.id
       LEFT JOIN users m ON pr.moderated_by = m.id
       WHERE pr.id = ?
       LIMIT 1`,
      [reviewId]
    );

    if (rows.length === 0) {
      throw AppError.notFound('Product review not found.');
    }

    return rows[0];
  }

  /**
   * Approve a product review
   */
  static async approveReview(reviewId, moderationNote, adminUser) {
    const review = await this.getReviewById(reviewId);

    if (review.user_id === adminUser.id) {
      throw AppError.forbidden('You cannot moderate your own product review.');
    }

    if (review.review_status === 'approved') {
      throw AppError.badRequest('This review is already approved.');
    }

    const note = moderationNote && moderationNote.trim() ? moderationNote.trim() : 'Approved by administrator.';

    await pool.execute(
      `UPDATE product_reviews
       SET review_status = 'approved',
           moderated_by = ?,
           moderated_at = NOW(),
           moderation_note = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [adminUser.id, note, reviewId]
    );

    await pool.execute(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, old_values, new_values)
       VALUES (?, 'REVIEW_APPROVE', 'product_review', ?, ?, ?, ?)`,
      [
        adminUser.id,
        reviewId,
        `Approved review #${reviewId} for product #${review.product_id}`,
        JSON.stringify({ review_status: review.review_status }),
        JSON.stringify({ review_status: 'approved', moderation_note: note }),
      ]
    );

    return this.getReviewById(reviewId);
  }

  /**
   * Reject a product review
   */
  static async rejectReview(reviewId, moderationNote, adminUser) {
    const review = await this.getReviewById(reviewId);

    if (review.user_id === adminUser.id) {
      throw AppError.forbidden('You cannot moderate your own product review.');
    }

    if (review.review_status === 'rejected') {
      throw AppError.badRequest('This review is already rejected.');
    }

    const note = moderationNote ? moderationNote.trim() : '';
    if (!note || note.length < 3) {
      throw AppError.unprocessable('A moderation note (at least 3 characters) is required when rejecting a review.');
    }

    await pool.execute(
      `UPDATE product_reviews
       SET review_status = 'rejected',
           moderated_by = ?,
           moderated_at = NOW(),
           moderation_note = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [adminUser.id, note, reviewId]
    );

    await pool.execute(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, old_values, new_values)
       VALUES (?, 'REVIEW_REJECT', 'product_review', ?, ?, ?, ?)`,
      [
        adminUser.id,
        reviewId,
        `Rejected review #${reviewId} for product #${review.product_id}`,
        JSON.stringify({ review_status: review.review_status }),
        JSON.stringify({ review_status: 'rejected', moderation_note: note }),
      ]
    );

    return this.getReviewById(reviewId);
  }
}

module.exports = AdminReviewService;
