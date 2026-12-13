
/**
 * Product Management API Test Suite
 * Tests product CRUD, permissions, validation, search,
 * filtering, sorting, pagination, and safe deletion.
 *
 * Run ONLY against the local development database.
 */

const http = require('http');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { pool } = require('../src/config/database');

const PORT = 5095;
const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const createdUsers = [];
const createdProducts = [];

let server;
let passed = 0;
let failed = 0;

function assertStatus(name, response, expectedStatus) {
  if (response.status !== expectedStatus) {
    failed++;
    console.error(
      `[FAIL] ${name}: expected HTTP ${expectedStatus}, received ${response.status}`,
      response.body || response.raw || ''
    );
    return false;
  }

  passed++;
  console.log(`[PASS] ${name}: HTTP ${expectedStatus}`);
  return true;
}

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path,
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      },
      (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          try {
            resolve({
              status: res.statusCode,
              body: JSON.parse(data),
            });
          } catch {
            resolve({
              status: res.statusCode,
              raw: data,
            });
          }
        });
      }
    );

    req.on('error', reject);

    if (options.body) {
      req.write(JSON.stringify(options.body));
    }

    req.end();
  });
}

async function createTestUser(roleName, prefix) {
  const email = `${prefix}_${stamp}@ibtu-test.local`;
  const passwordHash = await bcrypt.hash('Password123', 10);

  const [userResult] = await pool.execute(
    `INSERT INTO users
      (first_name, last_name, email, password_hash, is_active)
     VALUES (?, ?, ?, ?, 1)`,
    ['ProductTest', roleName, email, passwordHash]
  );

  const userId = userResult.insertId;

  // Track immediately for cleanup.
  createdUsers.push(userId);

  const [roles] = await pool.execute(
    'SELECT id FROM roles WHERE name = ?',
    [roleName]
  );

  if (!roles.length) {
    throw new Error(`Required role not found: ${roleName}`);
  }

  await pool.execute(
    'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
    [userId, roles[0].id]
  );

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is missing from the local environment.');
  }

  const token = jwt.sign(
    {
      id: userId,
      email,
      roles: [roleName],
    },
    secret,
    { expiresIn: '1h' }
  );

  return {
    id: userId,
    token,
  };
}

async function cleanup() {
  console.log('\nCleaning up product test records...');

  // Delete only products created by this test.
  for (const slug of createdProducts) {
    try {
      const [products] = await pool.execute(
        'SELECT id FROM products WHERE slug = ?',
        [slug]
      );

      if (products.length) {
        await pool.execute(
          'DELETE FROM products WHERE id = ?',
          [products[0].id]
        );
      }
    } catch (error) {
      console.error(
        `Could not clean up test product (${slug}):`,
        error.message
      );
      failed++;
    }
  }

  // Remove temporary user-role assignments and users.
  for (const userId of createdUsers) {
    try {
      await pool.execute(
        'DELETE FROM user_roles WHERE user_id = ?',
        [userId]
      );

      await pool.execute(
        'DELETE FROM users WHERE id = ?',
        [userId]
      );
    } catch (error) {
      console.error(
        `Could not clean up test user ${userId}:`,
        error.message
      );
      failed++;
    }
  }

  console.log('Product test cleanup completed.');
}

async function runTests() {
  console.log('\n--- STARTING PRODUCT API TEST SUITE ---');

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }

  // Verify required roles.
  const [roles] = await pool.execute(
    'SELECT name FROM roles WHERE name IN (?, ?, ?)',
    ['Admin', 'Data Encoder', 'Customer']
  );

  const availableRoles = roles.map((role) => role.name);

  for (const roleName of ['Admin', 'Data Encoder', 'Customer']) {
    if (!availableRoles.includes(roleName)) {
      throw new Error(`Missing required role: ${roleName}`);
    }
  }

  // Find a real category instead of assuming category ID 4.
  const [categories] = await pool.execute(
    'SELECT id FROM categories ORDER BY id ASC LIMIT 1'
  );

  if (!categories.length) {
    throw new Error(
      'No categories exist in the database. Create a category before running product tests.'
    );
  }

  const categoryId = categories[0].id;

  // Find an existing product for ID and slug retrieval tests.
  const [existingProducts] = await pool.execute(
    'SELECT id, slug FROM products ORDER BY id ASC LIMIT 1'
  );

  // Create test accounts.
  console.log('Setting up test accounts...');

  const admin = await createTestUser('Admin', 'admin_prod');
  const encoder = await createTestUser('Data Encoder', 'encoder_prod');
  const customer = await createTestUser('Customer', 'customer_prod');

  console.log(`Using existing category ID: ${categoryId}`);

  // 1. Retrieve active products.
  const t1 = await request('/api/products');

  assertStatus('1. Retrieve active products', t1, 200);

  if (t1.status === 200 && !Array.isArray(t1.body.data)) {
    failed++;
    console.error('[FAIL] 1a. Product response data should be an array.');
  } else if (t1.status === 200) {
    passed++;
    console.log(`[PASS] 1a. Product list contains ${t1.body.data.length} products.`);
  }

  // 2. Retrieve product by ID and actual slug.
  if (existingProducts.length) {
    const existing = existingProducts[0];

    const t2a = await request(`/api/products/${existing.id}`);
    assertStatus('2a. Retrieve product by ID', t2a, 200);

    const t2b = await request(`/api/products/${existing.slug}`);
    assertStatus('2b. Retrieve product by slug', t2b, 200);
  } else {
    console.log('[SKIP] 2. No existing products available for lookup.');
  }

  // 3. Create a product as Data Encoder.
  const testProdSlug = `test-habesha-dress-${stamp}`;

  const t3 = await request('/api/products', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${encoder.token}`,
    },
    body: {
      name: `Festive Habesha Kemis ${stamp}`,
      slug: testProdSlug,
      category_id: categoryId,
      short_description: 'Handwoven traditional dress with modern embroidery',
      description: 'Made with genuine Ethiopian Shemma cotton.',
      material: '100% Ethiopian Cotton',
      care_instructions: 'Hand wash cold only',
      status: 'active',
      is_featured: true,
    },
  });

  const created = assertStatus(
    '3. Data Encoder creates product',
    t3,
    201
  );

  let createdProductId = null;

  if (created) {
    // Track by exact unique slug for safe cleanup.
    createdProducts.push(testProdSlug);

    const [rows] = await pool.execute(
      'SELECT id FROM products WHERE slug = ?',
      [testProdSlug]
    );

    if (!rows.length) {
      failed++;
      console.error('[FAIL] 3a. Created product could not be found in the database.');
      throw new Error('Product creation response succeeded, but the test product was not found.');
    }

    createdProductId = rows[0].id;

    passed++;
    console.log(`[PASS] 3a. Created product verified in database: ID ${createdProductId}`);
  } else {
    throw new Error(
      'Product creation failed. Dependent product tests cannot safely continue.'
    );
  }

  // 4. Attempt creation without authentication.
  const t4 = await request('/api/products', {
    method: 'POST',
    body: {
      name: 'Unauthenticated Product',
      category_id: categoryId,
    },
  });

  assertStatus('4. Unauthenticated creation rejected', t4, 401);

  // 5. Customer attempts product creation.
  const t5 = await request('/api/products', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${customer.token}`,
    },
    body: {
      name: 'Customer Product',
      category_id: categoryId,
    },
  });

  assertStatus('5. Customer product creation rejected', t5, 403);

  // 6. Create product with invalid category.
  const t6 = await request('/api/products', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${encoder.token}`,
    },
    body: {
      name: 'Invalid Category Product',
      slug: `invalid-category-${stamp}`,
      category_id: 999999,
    },
  });

  assertStatus('6. Invalid category rejected', t6, 400);

  // 7. Attempt duplicate slug creation.
  const t7 = await request('/api/products', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${admin.token}`,
    },
    body: {
      name: 'Duplicate Slug Product',
      slug: testProdSlug,
      category_id: categoryId,
    },
  });

  assertStatus('7. Duplicate product slug rejected', t7, 409);

  // 8. Update product information.
  const t8 = await request(`/api/products/${createdProductId}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${encoder.token}`,
    },
    body: {
      name: `Updated Festive Kemis ${stamp}`,
      material: 'Premium Shemma Cotton',
    },
  });

  assertStatus('8. Update product', t8, 200);

  // 9. Change product status to draft.
  const t9 = await request(`/api/products/${createdProductId}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${encoder.token}`,
    },
    body: {
      status: 'draft',
    },
  });

  assertStatus('9. Change product status to draft', t9, 200);

  // 10. Public users cannot retrieve draft products.
  const t10 = await request(`/api/products/${createdProductId}`);

  assertStatus('10. Public access to draft product blocked', t10, 404);

  // 10b. Staff can retrieve draft products.
  const t10Staff = await request(`/api/products/${createdProductId}`, {
    headers: {
      Authorization: `Bearer ${encoder.token}`,
    },
  });

  assertStatus('10b. Staff access to draft product allowed', t10Staff, 200);

  // Restore product status to active.
  const restore = await request(`/api/products/${createdProductId}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${encoder.token}`,
    },
    body: {
      status: 'active',
    },
  });

  if (!assertStatus('10c. Restore product status to active', restore, 200)) {
    throw new Error('Could not restore product status before search tests.');
  }

  // 11. Search products.
  const searchTerm = `Updated Festive Kemis ${stamp}`;

  const t11 = await request(
    `/api/products?search=${encodeURIComponent(searchTerm)}`
  );

  assertStatus('11. Search products', t11, 200);

  if (t11.status === 200) {
    const products = t11.body.data;

    const matches = Array.isArray(products)
      ? products.some(
          (product) => Number(product.id) === Number(createdProductId)
        )
      : false;

  if (matches) {
    passed++;
    console.log('[PASS] 11a. Search results contain the created product.');
  } else {
    failed++;
    console.error('[FAIL] 11a. Search results did not contain the created product.');
  }
}

  // 12. Filter products by the actual category ID.
  const t12 = await request(`/api/products?category_id=${categoryId}`);

  assertStatus('12. Filter products by category', t12, 200);

  // 13. Sort products.
  const t13 = await request('/api/products?sort=name&order=ASC');

  assertStatus('13. Sort products by name', t13, 200);

  // 14. Pagination.
  const t14 = await request('/api/products?page=1&limit=2');

  assertStatus('14. Product pagination', t14, 200);

  if (t14.status === 200 && Array.isArray(t14.body.data)) {
    if (t14.body.data.length <= 2) {
      passed++;
      console.log('[PASS] 14a. Pagination respects the requested limit.');
    } else {
      failed++;
      console.error('[FAIL] 14a. Pagination returned more than two products.');
    }
  }

  // 15. Safe deletion of the test product.
  const t15 = await request(`/api/products/${createdProductId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${admin.token}`,
    },
  });

  if (assertStatus('15. Delete test product', t15, 200)) {
    const [remaining] = await pool.execute(
      'SELECT id FROM products WHERE id = ?',
      [createdProductId]
    );

    if (!remaining.length) {
      passed++;
      console.log('[PASS] 15a. Deleted product no longer exists.');
    } else {
      failed++;
      console.error('[FAIL] 15a. Product still exists after deletion.');
    }
  }
}

async function main() {
  let exitCode = 0;

  try {
    // Confirm database connection.
    const [dbRows] = await pool.query(
      'SELECT DATABASE() AS database_name'
    );

    console.log(`Database: ${dbRows[0].database_name}`);

    server = http.createServer(app);

    await new Promise((resolve, reject) => {
      server.once('error', reject);

      server.listen(PORT, '127.0.0.1', () => {
        server.removeListener('error', reject);
        console.log(`Test server listening on port ${PORT}`);
        resolve();
      });
    });

    await runTests();
  } catch (error) {
    failed++;
    exitCode = 1;
    console.error('\nProduct Test Suite Error:', error.message);
  } finally {
    await cleanup();

    if (server?.listening) {
      await new Promise((resolve) => {
        server.close(resolve);
      });
    }

    try {
      await pool.end();
    } catch (error) {
      console.error('Database pool shutdown error:', error.message);
      failed++;
      exitCode = 1;
    }

    console.log('\n==========================================');
    console.log(`  PASSED: ${passed}`);
    console.log(`  FAILED: ${failed}`);
    console.log('==========================================');

    if (failed > 0) {
      exitCode = 1;
      console.error('\nPRODUCT API TEST SUITE FAILED.');
    } else if (exitCode === 0) {
      console.log('\nPRODUCT API TEST SUITE COMPLETED SUCCESSFULLY.');
    }

    process.exitCode = exitCode;
  }
}

main();
