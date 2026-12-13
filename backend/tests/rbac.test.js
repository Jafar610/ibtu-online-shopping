
/**
 * RBAC & Permission Management Test Suite
 * Tests Admin, Data Encoder, and Customer permissions.
 *
 * IMPORTANT:
 * Run against a LOCAL development database, never production.
 */

const http = require('http');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { pool } = require('../src/config/database');

const PORT = 5097;
const TEST_PASSWORD = 'Password123';

const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const createdUsers = [];
const createdProducts = [];

let server;
let failures = 0;
let passed = 0;

function assertStatus(testName, response, expectedStatus) {
  if (response.status !== expectedStatus) {
    failures++;
    console.error(
      `[FAIL] ${testName}: expected ${expectedStatus}, received ${response.status}`,
      response.body || response.raw || ''
    );
    return false;
  }

  passed++;
  console.log(`[PASS] ${testName}: HTTP ${expectedStatus}`);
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

async function createTestUserWithRole(roleName, emailPrefix) {
  const email = `${emailPrefix}_${stamp}@ibtu-test.local`;
  const passHash = await bcrypt.hash(TEST_PASSWORD, 10);

  const [userResult] = await pool.execute(
    `INSERT INTO users
      (first_name, last_name, email, password_hash, is_active)
     VALUES (?, ?, ?, ?, 1)`,
    ['RBAC', roleName, email, passHash]
  );

  const userId = userResult.insertId;

  // Register immediately so cleanup can find the user if later setup fails.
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
    throw new Error('JWT_SECRET is not configured in the test environment.');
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
    email,
    token,
  };
}

async function cleanup() {
  console.log('\nCleaning up test records...');

  // Delete only products created by this test run.
  for (const productId of createdProducts) {
    try {
      await pool.execute(
        'DELETE FROM products WHERE id = ?',
        [productId]
      );
    } catch (error) {
      console.error(
        `Could not delete test product ${productId}:`,
        error.message
      );
    }
  }

  // Delete temporary users and their role assignments.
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
        `Could not delete test user ${userId}:`,
        error.message
      );
    }
  }

  console.log('Test cleanup completed.');
}

async function runTests() {
  console.log('\n==========================================');
  console.log('  IBTU RBAC & PERMISSION TEST SUITE');
  console.log('==========================================\n');

  // Ensure the required roles exist before testing.
  const requiredRoles = ['Admin', 'Data Encoder', 'Customer'];

  for (const roleName of requiredRoles) {
    const [rows] = await pool.execute(
      'SELECT id FROM roles WHERE name = ?',
      [roleName]
    );

    if (!rows.length) {
      throw new Error(`Missing required database role: ${roleName}`);
    }
  }

  console.log('Creating temporary test accounts...');

  const adminUser = await createTestUserWithRole(
    'Admin',
    'admin_rbac'
  );

  const encoderUser = await createTestUserWithRole(
    'Data Encoder',
    'encoder_rbac'
  );

  const customerUser = await createTestUserWithRole(
    'Customer',
    'customer_rbac'
  );

  console.log('\nRunning RBAC tests...\n');

  // 1. Admin accesses Admin-only dashboard.
  const t1 = await request('/api/admin/dashboard', {
    headers: {
      Authorization: `Bearer ${adminUser.token}`,
    },
  });

  assertStatus('1. Admin accesses Admin dashboard', t1, 200);

  // 2. Customer is denied Admin dashboard.
  const t2 = await request('/api/admin/dashboard', {
    headers: {
      Authorization: `Bearer ${customerUser.token}`,
    },
  });

  assertStatus('2. Customer denied Admin dashboard', t2, 403);

  // 3. Request without authentication token.
  const t3 = await request('/api/admin/dashboard');

  assertStatus('3. Unauthenticated request rejected', t3, 401);

  // 4. Invalid authentication token.
  const t4 = await request('/api/admin/dashboard', {
    headers: {
      Authorization: 'Bearer fake.invalid.token',
    },
  });

  assertStatus('4. Invalid token rejected', t4, 401);

  // 5. Data Encoder creates a product.
  const productSlug = `encoder-test-${stamp}`;

  const t5 = await request('/api/products', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${encoderUser.token}`,
    },
    body: {
      name: `Encoder Test Product ${stamp}`,
      slug: productSlug,
      category_id: 1,
      status: 'active',
    },
  });

  // Accept 200 or 201 because the API may use either success status.
  if (t5.status === 200 || t5.status === 201) {
    const productId =
      t5.body?.data?.product?.id ||
      t5.body?.data?.id ||
      t5.body?.product?.id;

    if (productId) {
      createdProducts.push(productId);
    }

    passed++;
    console.log(`[PASS] 5. Data Encoder creates product: HTTP ${t5.status}`);
  } else {
    failures++;
    console.error(
      `[FAIL] 5. Data Encoder creates product: expected 200 or 201, received ${t5.status}`,
      t5.body || t5.raw || ''
    );
  }

  // 6. Data Encoder cannot manage roles.
  const t6 = await request('/api/admin/roles', {
    headers: {
      Authorization: `Bearer ${encoderUser.token}`,
    },
  });

  assertStatus('6. Data Encoder denied role management', t6, 403);

  // 7. Admin can manage roles.
  const t7 = await request('/api/admin/roles', {
    headers: {
      Authorization: `Bearer ${adminUser.token}`,
    },
  });

  assertStatus('7. Admin accesses role management', t7, 200);

  // 8. Retrieve Admin permissions.
  const t8 = await request('/api/auth/permissions', {
    headers: {
      Authorization: `Bearer ${adminUser.token}`,
    },
  });

  assertStatus('8. Admin permissions retrieved', t8, 200);

  // 9. Retrieve Data Encoder permissions.
  const t9 = await request('/api/auth/permissions', {
    headers: {
      Authorization: `Bearer ${encoderUser.token}`,
    },
  });

  assertStatus('9. Data Encoder permissions retrieved', t9, 200);

  // 10. Retrieve Customer permissions.
  const t10 = await request('/api/auth/permissions', {
    headers: {
      Authorization: `Bearer ${customerUser.token}`,
    },
  });

  assertStatus('10. Customer permissions retrieved', t10, 200);
}

async function main() {
  let exitCode = 0;

  try {
    // Check database connectivity first.
    const [dbRows] = await pool.query(
      'SELECT DATABASE() AS database_name'
    );

    console.log(`Database: ${dbRows[0].database_name}`);

    server = http.createServer(app);

    await new Promise((resolve, reject) => {
      server.once('error', reject);

      server.listen(PORT, '127.0.0.1', () => {
        server.removeListener('error', reject);
        resolve();
      });
    });

    console.log(`Test server listening on port ${PORT}`);

    await runTests();
  } catch (error) {
    failures++;
    console.error('\nRBAC Test Suite Error:', error.message);
    exitCode = 1;
  } finally {
    if (server?.listening) {
      await new Promise((resolve) => {
        server.close(resolve);
      });
    }

    try {
      await cleanup();
    } catch (error) {
      console.error('Cleanup error:', error.message);
      exitCode = 1;
    }

    try {
      await pool.end();
    } catch (error) {
      console.error('Database pool shutdown error:', error.message);
      exitCode = 1;
    }

    console.log('\n==========================================');
    console.log(`  PASSED: ${passed}`);
    console.log(`  FAILED: ${failures}`);
    console.log('==========================================');

    if (failures > 0) {
      exitCode = 1;
      console.error('\nRBAC TEST SUITE FAILED.');
    } else if (exitCode === 0) {
      console.log('\nRBAC TEST SUITE COMPLETED SUCCESSFULLY.');
    }

    process.exitCode = exitCode;
  }
}

main();
