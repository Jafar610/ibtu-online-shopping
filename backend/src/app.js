const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

// ─── Middleware ───────────────────────────────────────────────────────────────
const notFoundMiddleware = require('./middleware/not-found.middleware');
const errorMiddleware = require('./middleware/error.middleware');

// ─── Route Modules ────────────────────────────────────────────────────────────
const healthRoutes = require('./routes/health');
const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const productRoutes = require('./routes/product.routes');
const categoryRoutes = require('./routes/category.routes');
const cartRoutes = require('./routes/cart.routes');
const orderRoutes = require('./routes/order.routes');
const adminOrderRoutes = require('./routes/admin-order.routes');
const adminShipmentRoutes = require('./routes/admin-shipment.routes');
const variantRoutes = require('./routes/variant.routes');
const productImageRoutes = require('./routes/product-image.routes');
const catalogRoutes = require('./routes/catalog.routes');
const wishlistRoutes = require('./routes/wishlist.routes');
const addressRoutes = require('./routes/address.routes');
const checkoutRoutes = require('./routes/checkout.routes');
const paymentRoutes = require('./routes/payment.routes');
const adminPaymentRoutes = require('./routes/admin-payment.routes');
const couponRoutes = require('./routes/coupon.routes');
const adminCouponRoutes = require('./routes/admin-coupon.routes');
const adminCustomerRoutes = require('./routes/admin-customer.routes');
const adminReviewRoutes = require('./routes/admin-review.routes');
const adminContactMessageRoutes = require('./routes/admin-contact-message.routes');
const AdminContactMessageController = require('./controllers/admin-contact-message.controller');
const SitemapController = require('./controllers/sitemap.controller');


// ─── Express App Instance ─────────────────────────────────────────────────────
const app = express();

// Hostinger reverse proxy configuration.
// Allows Express to identify the original visitor IP.
app.set('trust proxy', 1);

// 1. Security Middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// 2. CORS
const envFrontendOrigin = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.replace(/\/+$/, '')
  : null;

const allowedOrigins = Array.from(
  new Set(
    [
      'https://www.ebtu.jafarmohamed.com',
      'https://ebtu.jafarmohamed.com',
      envFrontendOrigin,
      ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:5173'] : []),
    ].filter(Boolean)
  )
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Guest-Token',
    ],
    exposedHeaders: ['X-Guest-Token'],
    credentials: true,
  })
);


// 3. Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Request Logger
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// 4. Rate Limiting

// Global API limiter: applies to all API routes.
const apiLimiter = rateLimit({
  windowMs: Number.parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  max: Number.parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});

app.use('/api', apiLimiter);

// Authentication limiter: stricter protection for authentication routes.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,

  // Successful authentication requests do not consume the limit.
  skipSuccessfulRequests: true,

  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});



// 5. API Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin/orders', adminOrderRoutes);
app.use('/api/admin/shipments', adminShipmentRoutes);
// Variant routes — mounted at /api so the router's full paths are preserved:
//   /api/products/:productId/variants  (nested under product)
//   /api/variants/:id                  (direct variant access)
app.use('/api', variantRoutes);
app.use('/api', productImageRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin/payments', adminPaymentRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/admin/coupons', adminCouponRoutes);
app.use('/api/admin/customers', adminCustomerRoutes);
app.use('/api/admin/reviews', adminReviewRoutes);
app.post('/api/contact-messages', AdminContactMessageController.createPublicMessage);
app.use('/api/admin/contact-messages', adminContactMessageRoutes);
app.get('/api/catalog/sitemap.xml', SitemapController.getSitemap);
app.get('/sitemap.xml', SitemapController.getSitemap);

// 6. 404 Not Found Middleware (catches any unmatched route)
app.use(notFoundMiddleware);

// 7. Centralized Error Middleware (must be the last middleware in the pipeline)
app.use(errorMiddleware);

module.exports = app;
