/**
 * IBTU E-Commerce Backend
 * src/services/shipment.service.js
 *
 * Shipment Management & Customer Tracking Service
 *
 * Features:
 *  - Enforces single active shipment per order (prevents duplicate shipments).
 *  - Generates collision-resistant tracking numbers.
 *  - Enforces allowed shipment status state transitions.
 *  - Automatically synchronizes shipment events with order status and fulfillment.
 *  - Customer tracking restricted to order owner.
 *  - Append-only audit logging for shipment creation and updates.
 */

const crypto = require('crypto');
const { pool } = require('../config/database');
const AppError = require('../utils/app-error');
const OrderService = require('./order.service');

const VALID_SHIPMENT_TRANSITIONS = {
  pending: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['in_transit', 'delivered', 'failed', 'returned', 'cancelled'],
  in_transit: ['out_for_delivery', 'delivered', 'failed', 'returned'],
  out_for_delivery: ['delivered', 'failed', 'returned'],
  delivered: ['returned'],
  failed: ['returned', 'cancelled'],
  returned: [],
  cancelled: [],
};

class ShipmentService {
  /**
   * Shop Owner / Admin: Create Shipment for an Order
   */
  static async createShipment(orderId, adminUser, data, ipAddress = null) {
    const [[order]] = await pool.query('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!order) {
      throw AppError.notFound('Order not found.');
    }

    if (['cancelled', 'refunded'].includes(order.order_status)) {
      throw AppError.badRequest(`Cannot create a shipment for a "${order.order_status}" order.`);
    }

    // Enforce single active shipment rule
    const [[activeShipment]] = await pool.query(
      `SELECT id, tracking_number FROM shipments
       WHERE order_id = ? AND shipment_status NOT IN ('cancelled', 'returned')
       LIMIT 1`,
      [orderId]
    );

    if (activeShipment) {
      throw AppError.badRequest(
        `An active shipment already exists for Order #${order.order_number} (Tracking: ${activeShipment.tracking_number}). Multiple active shipments per order are not permitted.`
      );
    }

    // Tracking number generation or validation
    let trackingNumber = data.tracking_number ? data.tracking_number.trim() : null;
    if (!trackingNumber) {
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
      trackingNumber = `TRK-${datePart}-${randPart}`;
    } else {
      // Check duplicate tracking number
      const [[dup]] = await pool.query('SELECT id FROM shipments WHERE tracking_number = ?', [
        trackingNumber,
      ]);
      if (dup) {
        throw AppError.conflict(`Tracking number "${trackingNumber}" is already in use.`);
      }
    }

    const courierName = data.courier_name ? data.courier_name.trim() : null;
    const courierPhone = data.courier_phone ? data.courier_phone.trim() : null;
    const estimatedDeliveryDate = data.estimated_delivery_date || null;
    const shippingCost = data.shipping_cost !== undefined ? parseFloat(data.shipping_cost) : 0.0;
    const deliveryNotes = data.delivery_notes ? data.delivery_notes.trim() : null;

    const [result] = await pool.query(
      `INSERT INTO shipments (
         order_id,
         tracking_number,
         courier_name,
         courier_phone,
         shipment_status,
         shipping_cost,
         estimated_delivery_date,
         delivery_notes
       ) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)`,
      [
        orderId,
        trackingNumber,
        courierName,
        courierPhone,
        shippingCost,
        estimatedDeliveryDate,
        deliveryNotes,
      ]
    );

    const shipmentId = result.insertId;

    // Record Audit Log
    const adminName = `${adminUser.first_name || 'Admin'} ${adminUser.last_name || ''}`.trim();
    await pool.query(
      `INSERT INTO audit_logs (
         user_id,
         action,
         entity_type,
         entity_id,
         description,
         new_values,
         ip_address
       ) VALUES (?, 'SHIPMENT_CREATE', 'shipment', ?, ?, ?, ?)`,
      [
        adminUser.id,
        shipmentId,
        `Admin ${adminName} created shipment ${trackingNumber} for Order #${order.order_number}`,
        JSON.stringify({
          shipment_id: shipmentId,
          order_id: orderId,
          tracking_number: trackingNumber,
          courier_name: courierName,
          shipping_cost: shippingCost,
        }),
        ipAddress,
      ]
    );

    const [[created]] = await pool.query('SELECT * FROM shipments WHERE id = ?', [shipmentId]);
    return {
      ...created,
      shipping_cost: parseFloat(created.shipping_cost),
      order_number: order.order_number,
    };
  }

  /**
   * Shop Owner / Admin: Retrieve Shipments for an Order
   */
  static async getOrderShipments(orderId) {
    const [[order]] = await pool.query('SELECT id, order_number FROM orders WHERE id = ?', [orderId]);
    if (!order) {
      throw AppError.notFound('Order not found.');
    }

    const [shipments] = await pool.query(
      'SELECT * FROM shipments WHERE order_id = ? ORDER BY id DESC',
      [orderId]
    );

    return shipments.map((s) => ({
      ...s,
      shipping_cost: parseFloat(s.shipping_cost),
      order_number: order.order_number,
    }));
  }

  /**
   * Shop Owner / Admin: Retrieve all shipments with filters, search, and pagination
   */
  static async getAllShipments({
    search,
    shipment_status,
    courier_name,
    page = 1,
    limit = 20,
    sort_by = 'created_at',
    sort_order = 'DESC',
  } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const sortWhitelist = ['id', 'tracking_number', 'shipment_status', 'shipping_cost', 'created_at', 'estimated_delivery_date'];
    const safeSortBy = sortWhitelist.includes(sort_by) ? `s.${sort_by}` : 's.created_at';
    const safeOrder = sort_order && sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push(
        '(s.tracking_number LIKE ? OR o.order_number LIKE ? OR o.customer_name LIKE ? OR s.courier_name LIKE ?)'
      );
      const s = `%${search.trim()}%`;
      params.push(s, s, s, s);
    }

    if (shipment_status) {
      conditions.push('s.shipment_status = ?');
      params.push(shipment_status);
    }

    if (courier_name) {
      conditions.push('s.courier_name = ?');
      params.push(courier_name);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM shipments s
       JOIN orders o ON s.order_id = o.id
       ${whereClause}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT
         s.*,
         o.order_number,
         o.customer_name,
         o.customer_email,
         o.customer_phone,
         o.order_status,
         o.shipping_address_line1,
         o.shipping_city,
         o.shipping_region,
         o.shipping_country
       FROM shipments s
       JOIN orders o ON s.order_id = o.id
       ${whereClause}
       ORDER BY ${safeSortBy} ${safeOrder}
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    const formatted = rows.map((r) => ({
      id: r.id,
      order_id: r.order_id,
      order_number: r.order_number,
      customer_name: r.customer_name,
      customer_email: r.customer_email,
      customer_phone: r.customer_phone,
      order_status: r.order_status,
      tracking_number: r.tracking_number,
      courier_name: r.courier_name,
      courier_phone: r.courier_phone,
      shipment_status: r.shipment_status,
      shipping_cost: parseFloat(r.shipping_cost),
      estimated_delivery_date: r.estimated_delivery_date,
      shipped_at: r.shipped_at,
      delivered_at: r.delivered_at,
      delivery_notes: r.delivery_notes,
      shipping_address: {
        address_line1: r.shipping_address_line1,
        city: r.shipping_city,
        region: r.shipping_region,
        country: r.shipping_country,
      },
      created_at: r.created_at,
      updated_at: r.updated_at,
    }));

    return {
      shipments: formatted,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        total_pages: Math.ceil(total / limitNum),
      },
    };
  }

  /**
   * Shop Owner / Admin: Retrieve single shipment details
   */
  static async getShipmentById(shipmentId) {
    const [[shipment]] = await pool.query(
      `SELECT
         s.*,
         o.order_number,
         o.customer_name,
         o.customer_email,
         o.customer_phone,
         o.order_status,
         o.total_amount,
         o.placed_at,
         o.shipping_address_line1,
         o.shipping_address_line2,
         o.shipping_city,
         o.shipping_region,
         o.shipping_postal_code,
         o.shipping_country
       FROM shipments s
       JOIN orders o ON s.order_id = o.id
       WHERE s.id = ?`,
      [shipmentId]
    );

    if (!shipment) {
      throw AppError.notFound('Shipment not found.');
    }

    return {
      id: shipment.id,
      order_id: shipment.order_id,
      order_number: shipment.order_number,
      customer_name: shipment.customer_name,
      customer_email: shipment.customer_email,
      customer_phone: shipment.customer_phone,
      order_status: shipment.order_status,
      total_amount: parseFloat(shipment.total_amount),
      placed_at: shipment.placed_at,
      tracking_number: shipment.tracking_number,
      courier_name: shipment.courier_name,
      courier_phone: shipment.courier_phone,
      shipment_status: shipment.shipment_status,
      shipping_cost: parseFloat(shipment.shipping_cost),
      estimated_delivery_date: shipment.estimated_delivery_date,
      shipped_at: shipment.shipped_at,
      delivered_at: shipment.delivered_at,
      delivery_notes: shipment.delivery_notes,
      shipping_address: {
        address_line1: shipment.shipping_address_line1,
        address_line2: shipment.shipping_address_line2,
        city: shipment.shipping_city,
        region: shipment.shipping_region,
        postal_code: shipment.shipping_postal_code,
        country: shipment.shipping_country,
      },
      created_at: shipment.created_at,
      updated_at: shipment.updated_at,
    };
  }

  /**
   * Shop Owner / Admin: Update Shipment Status & Synchronize with Order / Inventory
   */
  static async updateShipmentStatus(shipmentId, newStatus, adminUser, deliveryNotes = null, ipAddress = null) {
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      const [[shipment]] = await conn.query(
        `SELECT s.*, o.order_number, o.order_status, o.payment_status
         FROM shipments s
         JOIN orders o ON s.order_id = o.id
         WHERE s.id = ?
         FOR UPDATE`,
        [shipmentId]
      );

      if (!shipment) {
        throw AppError.notFound('Shipment not found.');
      }

      const currentStatus = shipment.shipment_status;
      const allowedNext = VALID_SHIPMENT_TRANSITIONS[currentStatus] || [];

      if (!allowedNext.includes(newStatus)) {
        throw AppError.badRequest(
          `Invalid shipment status transition from "${currentStatus}" to "${newStatus}". Allowed transitions: [${allowedNext.join(
            ', '
          )}].`
        );
      }

      let shippedAt = shipment.shipped_at;
      let deliveredAt = shipment.delivered_at;

      if (newStatus === 'shipped' && !shippedAt) {
        shippedAt = new Date();
      }
      if (newStatus === 'delivered' && !deliveredAt) {
        deliveredAt = new Date();
      }

      const updatedNotes = deliveryNotes ? deliveryNotes.trim() : shipment.delivery_notes;

      // Update shipment record
      await conn.query(
        `UPDATE shipments
         SET shipment_status = ?,
             shipped_at = ?,
             delivered_at = ?,
             delivery_notes = ?,
             updated_at = NOW()
         WHERE id = ?`,
        [newStatus, shippedAt, deliveredAt, updatedNotes, shipmentId]
      );

      // Record Audit Log
      const adminName = `${adminUser.first_name || 'Admin'} ${adminUser.last_name || ''}`.trim();
      await conn.query(
        `INSERT INTO audit_logs (
           user_id,
           action,
           entity_type,
           entity_id,
           description,
           old_values,
           new_values,
           ip_address
         ) VALUES (?, 'SHIPMENT_STATUS_UPDATE', 'shipment', ?, ?, ?, ?, ?)`,
        [
          adminUser.id,
          shipmentId,
          `Admin ${adminName} updated shipment ${shipment.tracking_number} status from "${currentStatus}" to "${newStatus}"`,
          JSON.stringify({ shipment_status: currentStatus }),
          JSON.stringify({ shipment_status: newStatus, delivery_notes: updatedNotes }),
          ipAddress,
        ]
      );

      await conn.commit();

      // Synchronize order status if shipment reached 'shipped' or 'delivered'
      if (newStatus === 'shipped' && shipment.order_status !== 'shipped') {
        try {
          await OrderService.updateOrderStatus(
            shipment.order_id,
            'shipped',
            adminUser,
            `Shipment dispatched with tracking ${shipment.tracking_number}`,
            ipAddress
          );
        } catch (syncErr) {
          console.warn('Note on order sync from shipment shipped:', syncErr.message);
        }
      } else if (newStatus === 'delivered' && shipment.order_status !== 'delivered') {
        try {
          await OrderService.updateOrderStatus(
            shipment.order_id,
            'delivered',
            adminUser,
            `Delivered by courier ${shipment.courier_name || ''}`,
            ipAddress
          );
        } catch (syncErr) {
          console.warn('Note on order sync from shipment delivered:', syncErr.message);
        }
      }

      return {
        shipment_id: shipmentId,
        order_id: shipment.order_id,
        order_number: shipment.order_number,
        tracking_number: shipment.tracking_number,
        previous_status: currentStatus,
        shipment_status: newStatus,
        shipped_at: shippedAt,
        delivered_at: deliveredAt,
        message: `Shipment status updated to "${newStatus}".`,
      };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  /**
   * Customer: Get Tracking Information for an Order
   */
  static async getCustomerTracking(orderId, user) {
    const [[order]] = await pool.query(
      'SELECT id, user_id, order_number, order_status FROM orders WHERE id = ?',
      [orderId]
    );

    if (!order) {
      throw AppError.notFound('Order not found.');
    }

    const isAdmin = user.roles && user.roles.includes('Admin');
    if (!isAdmin && order.user_id !== user.id) {
      throw AppError.forbidden('Access denied. You do not have permission to track this order.');
    }

    const [[shipment]] = await pool.query(
      `SELECT * FROM shipments
       WHERE order_id = ?
       ORDER BY id DESC
       LIMIT 1`,
      [orderId]
    );

    if (!shipment) {
      throw AppError.notFound('No shipment or tracking information found for this order.');
    }

    return {
      order_id: order.id,
      order_number: order.order_number,
      order_status: order.order_status,
      shipment_status: shipment.shipment_status,
      courier_name: shipment.courier_name,
      courier_phone: shipment.courier_phone,
      tracking_number: shipment.tracking_number,
      shipping_cost: parseFloat(shipment.shipping_cost),
      estimated_delivery_date: shipment.estimated_delivery_date,
      shipped_at: shipment.shipped_at,
      delivered_at: shipment.delivered_at,
      delivery_notes: shipment.delivery_notes,
    };
  }
}

module.exports = ShipmentService;
