/**
 * IBTU E-Commerce Backend
 * src/controllers/sitemap.controller.js
 *
 * Dynamically generates a valid XML sitemap for search engines
 * combining public static pages, active categories, and active products.
 */

const { pool } = require('../config/database');

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatDate(dateVal) {
  if (!dateVal) return null;
  try {
    return new Date(dateVal).toISOString().split('T')[0];
  } catch {
    return null;
  }
}

class SitemapController {
  static async getSitemap(req, res, next) {
    try {
      const baseUrl = (
        process.env.SITE_URL ||
        process.env.FRONTEND_URL ||
        'https://ibtu-shop.jafarmohamed.com'
      ).replace(/\/+$/, '');

      const [categories] = await pool.query(
        'SELECT slug, updated_at FROM categories WHERE is_active = 1 ORDER BY id ASC'
      );
      const [products] = await pool.query(
        "SELECT slug, updated_at FROM products WHERE status = 'active' ORDER BY updated_at DESC"
      );

      const staticPages = [
        { path: '/', changefreq: 'daily', priority: '1.0' },
        { path: '/shop', changefreq: 'daily', priority: '0.9' },
        { path: '/about', changefreq: 'monthly', priority: '0.7' },
        { path: '/contact', changefreq: 'monthly', priority: '0.7' },
        { path: '/shipping', changefreq: 'monthly', priority: '0.5' },
        { path: '/returns', changefreq: 'monthly', priority: '0.5' },
        { path: '/size-guide', changefreq: 'monthly', priority: '0.6' },
        { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
        { path: '/terms', changefreq: 'yearly', priority: '0.3' },
      ];

      const urls = [];

      for (const page of staticPages) {
        urls.push(
          `  <url>\n    <loc>${escapeXml(`${baseUrl}${page.path}`)}</loc>\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n  </url>`
        );
      }

      for (const cat of categories) {
        if (!cat.slug) continue;
        const lastmod = formatDate(cat.updated_at);
        urls.push(
          `  <url>\n    <loc>${escapeXml(`${baseUrl}/categories/${encodeURIComponent(cat.slug)}`)}</loc>${
            lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''
          }\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
        );
      }

      for (const prod of products) {
        if (!prod.slug) continue;
        const lastmod = formatDate(prod.updated_at);
        urls.push(
          `  <url>\n    <loc>${escapeXml(`${baseUrl}/product/${encodeURIComponent(prod.slug)}`)}</loc>${
            lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''
          }\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
        );
      }

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;

      res.set('Content-Type', 'application/xml; charset=utf-8');
      res.set('Cache-Control', 'public, max-age=3600');
      return res.status(200).send(xml);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = SitemapController;
