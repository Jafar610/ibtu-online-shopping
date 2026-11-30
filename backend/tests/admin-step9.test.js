/**
 * IBTU E-Commerce Backend
 * tests/admin-step9.test.js
 *
 * Phase 6 Step 9 Verification:
 *  - GET /api/admin/dashboard (Admin only, Data Encoder/Customer 403)
 *  - GET /api/admin/roles (Admin with roles.manage only, returns roles, permissions, role_permissions, user_counts)
 *  - GET /api/payments/instructions & PATCH /api/admin/payments/instructions/:method (Admin only)
 */

require('dotenv').config();
const http = require('http');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { pool } = require('../src/config/database');

const PORT = 5095;
const JWT_SECRET = process.env.JWT_SECRET || 'ibtu_default_secure_secret_key';

let server;
let adminToken;
let encoderToken;
let customerToken;
const createdUserIds = [];

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (data) headers['Content-Length'] = Buffer.byteLength(data);

    const req = http.request(
      { hostname: '127.0.0.1', port: PORT, path, method, headers },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, body: raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

let passed = 0;
let failed = 0;

function check(label, condition) {
  if (condition) {
    console.log(`  [PASS] ${label}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${label}`);
    failed++;
  }
}

async function setup() {
  const ts = Date.now();
  const [roles] = await pool.execute('SELECT id, name FROM roles');
  const roleMap = {};
  roles.forEach((r) => (roleMap[r.name] = r.id));

  for (const [roleName, prefix] of [
    ['Admin', 'adm9'],
    ['Data Encoder', 'enc9'],
    ['Customer', 'cus9'],
  ]) {
    const [res] = await pool.execute(
      `INSERT INTO users (first_name, last_name, email, phone, password_hash, is_active)
       VALUES (?, 'Step9', ?, ?, 'hash', 1)`,
      [prefix, `${prefix}_${ts}@ibtu.test`, `+251955${String(ts).slice(-4)}${createdUserIds.length}`]
    );
    const uid = res.insertId;
    createdUserIds.push(uid);
    await pool.execute('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [
      uid,
      roleMap[roleName],
    ]);
    const token = jwt.sign(
      { id: uid, email: `${prefix}_${ts}@ibtu.test`, roles: [roleName] },
      JWT_SECRET
    );
    if (roleName === 'Admin') adminToken = token;
    if (roleName === 'Data Encoder') encoderToken = token;
    if (roleName === 'Customer') customerToken = token;
  }
}

async function cleanup() {
  if (createdUserIds.length) {
    await pool.execute(`DELETE FROM user_roles WHERE user_id IN (${createdUserIds.join(',')})`);
    await pool.execute(`DELETE FROM users WHERE id IN (${createdUserIds.join(',')})`);
  }
}

async function runTests() {
  server = app.listen(PORT);
  console.log(`\nAdmin Step 9 test server running on port ${PORT}\n`);

  try {
    await setup();

    // 1. Dashboard
    console.log('[1] Admin Dashboard Endpoint');
    const dashUnauth = await request('GET', '/api/admin/dashboard');
    check('Unauthenticated /admin/dashboard returns 401', dashUnauth.status === 401);

    const dashCust = await request('GET', '/api/admin/dashboard', null, customerToken);
    check('Customer /admin/dashboard returns 403', dashCust.status === 403);

    const dashEnc = await request('GET', '/api/admin/dashboard', null, encoderToken);
    check('Data Encoder /admin/dashboard returns 403', dashEnc.status === 403);

    const dashAdmin = await request('GET', '/api/admin/dashboard', null, adminToken);
    check(
      'Admin /admin/dashboard returns 200 with metrics',
      dashAdmin.status === 200 &&
        typeof dashAdmin.body.data.total_users === 'number' &&
        typeof dashAdmin.body.data.total_products === 'number' &&
        typeof dashAdmin.body.data.total_orders === 'number'
    );

    // 2. Roles & Permissions
    console.log('\n[2] Admin Roles & Permissions Endpoint');
    const rolesEnc = await request('GET', '/api/admin/roles', null, encoderToken);
    check('Data Encoder /admin/roles returns 403 (lacks roles.manage)', rolesEnc.status === 403);

    const rolesAdmin = await request('GET', '/api/admin/roles', null, adminToken);
    check(
      'Admin /admin/roles returns 200 with roles, permissions, role_permissions, user_counts',
      rolesAdmin.status === 200 &&
        Array.isArray(rolesAdmin.body.data.roles) &&
        Array.isArray(rolesAdmin.body.data.permissions) &&
        Array.isArray(rolesAdmin.body.data.role_permissions) &&
        Array.isArray(rolesAdmin.body.data.user_counts)
    );

    // 3. Payment Instructions (Settings)
    console.log('\n[3] Payment Instructions Settings Endpoint');
    const instrGet = await request('GET', '/api/payments/instructions');
    check('Public GET /api/payments/instructions returns 200', instrGet.status === 200);

    const instrEnc = await request(
      'PUT',
      '/api/admin/payments/instructions/telebirr',
      { instructions: 'Unauthorized test' },
      encoderToken
    );
    check('Data Encoder PUT payment instructions returns 403', instrEnc.status === 403);

    const instrAdmin = await request(
      'PUT',
      '/api/admin/payments/instructions/telebirr',
      { account_name: 'IBTU Cultural Fashion' },
      adminToken
    );
    check('Admin PUT payment instructions returns 200', instrAdmin.status === 200);

    // 4. Sales Trends Reporting Endpoint
    console.log('\n[4] Admin Sales Trends Reporting Endpoint');
    const trendsUnauth = await request('GET', '/api/admin/reports/sales-trends');
    check('Unauthenticated /admin/reports/sales-trends returns 401', trendsUnauth.status === 401);

    const trendsEnc = await request('GET', '/api/admin/reports/sales-trends', null, encoderToken);
    check('Data Encoder /admin/reports/sales-trends returns 403', trendsEnc.status === 403);

    const trendsAdmin = await request('GET', '/api/admin/reports/sales-trends?months=6', null, adminToken);
    check(
      'Admin /admin/reports/sales-trends returns 200 with 6-month series and summary',
      trendsAdmin.status === 200 &&
        trendsAdmin.body.data.months === 6 &&
        Array.isArray(trendsAdmin.body.data.series) &&
        trendsAdmin.body.data.series.length === 6 &&
        typeof trendsAdmin.body.data.summary?.total_revenue === 'number' &&
        typeof trendsAdmin.body.data.summary?.total_orders === 'number'
    );

    // 5. Audit Logs Endpoint
    console.log('\n[5] Admin Audit Logs Endpoint');
    const logsUnauth = await request('GET', '/api/admin/audit-logs');
    check('Unauthenticated /admin/audit-logs returns 401', logsUnauth.status === 401);

    const logsEnc = await request('GET', '/api/admin/audit-logs', null, encoderToken);
    check('Data Encoder /admin/audit-logs returns 403', logsEnc.status === 403);

    const logsAdmin = await request('GET', '/api/admin/audit-logs?page=1&limit=5', null, adminToken);
    check(
      'Admin /admin/audit-logs returns 200 with logs and pagination',
      logsAdmin.status === 200 &&
        Array.isArray(logsAdmin.body.data.logs) &&
        logsAdmin.body.data.pagination?.limit === 5 &&
        typeof logsAdmin.body.data.pagination?.total === 'number'
    );

    // 6. Admin Notifications Endpoint
    console.log('\n[6] Admin Notifications Endpoint');
    const notifUnauth = await request('GET', '/api/admin/notifications');
    check('Unauthenticated /admin/notifications returns 401', notifUnauth.status === 401);

    const notifCust = await request('GET', '/api/admin/notifications', null, customerToken);
    check('Customer /admin/notifications returns 403', notifCust.status === 403);

    const notifEnc = await request('GET', '/api/admin/notifications', null, encoderToken);
    check(
      'Data Encoder /admin/notifications returns 200 with notifications array',
      notifEnc.status === 200 && Array.isArray(notifEnc.body.data.notifications)
    );

    const notifAdmin = await request('GET', '/api/admin/notifications', null, adminToken);
    check(
      'Admin /admin/notifications returns 200 with notifications array',
      notifAdmin.status === 200 && Array.isArray(notifAdmin.body.data.notifications)
    );

    // 7. Admin Navigation Counts Endpoint
    console.log('\n[7] Admin Navigation Counts Endpoint');
    const navUnauth = await request('GET', '/api/admin/nav-counts');
    check('Unauthenticated /admin/nav-counts returns 401', navUnauth.status === 401);

    const navCust = await request('GET', '/api/admin/nav-counts', null, customerToken);
    check('Customer /admin/nav-counts returns 403', navCust.status === 403);

    const navAdmin = await request('GET', '/api/admin/nav-counts', null, adminToken);
    check(
      'Admin /admin/nav-counts returns 200 with numeric counts',
      navAdmin.status === 200 &&
        typeof navAdmin.body.data.total_products === 'number' &&
        typeof navAdmin.body.data.pending_orders === 'number' &&
        typeof navAdmin.body.data.low_stock_count === 'number'
    );

    // 8. Admin Staff Users Endpoint
    console.log('\n[8] Admin Staff Users Endpoint');
    const usersUnauth = await request('GET', '/api/admin/users');
    check('Unauthenticated /admin/users returns 401', usersUnauth.status === 401);

    const usersEnc = await request('GET', '/api/admin/users', null, encoderToken);
    check('Data Encoder /admin/users returns 403', usersEnc.status === 403);

    const usersAdmin = await request('GET', '/api/admin/users?page=1&limit=5', null, adminToken);
    check(
      'Admin /admin/users returns 200 with staff list and pagination',
      usersAdmin.status === 200 &&
        Array.isArray(usersAdmin.body.data.users) &&
        typeof usersAdmin.body.data.pagination?.total === 'number'
    );

    // 9. Admin Reports Overview Endpoint
    console.log('\n[9] Admin Reports Overview Endpoint');
    const repUnauth = await request('GET', '/api/admin/reports/overview');
    check('Unauthenticated /admin/reports/overview returns 401', repUnauth.status === 401);

    const repEnc = await request('GET', '/api/admin/reports/overview', null, encoderToken);
    check('Data Encoder /admin/reports/overview returns 403', repEnc.status === 403);

    const repAdmin = await request('GET', '/api/admin/reports/overview?date_range=all', null, adminToken);
    check(
      'Admin /admin/reports/overview returns 200 with top_products and inventory_valuation',
      repAdmin.status === 200 &&
        Array.isArray(repAdmin.body.data.top_products) &&
        typeof repAdmin.body.data.inventory_valuation?.total_valuation_etb === 'number'
    );

    // 10. Admin Store Settings Endpoint
    console.log('\n[10] Admin Store Settings Endpoint');
    const setUnauth = await request('GET', '/api/admin/settings');
    check('Unauthenticated /admin/settings returns 401', setUnauth.status === 401);

    const setEnc = await request('GET', '/api/admin/settings', null, encoderToken);
    check('Data Encoder /admin/settings returns 403', setEnc.status === 403);

    const setGetAdmin = await request('GET', '/api/admin/settings', null, adminToken);
    check(
      'Admin GET /admin/settings returns 200 with general, store, notifications',
      setGetAdmin.status === 200 &&
        Boolean(setGetAdmin.body.data.settings?.general) &&
        Boolean(setGetAdmin.body.data.settings?.store) &&
        Boolean(setGetAdmin.body.data.settings?.notifications)
    );

    const setPutAdmin = await request(
      'PUT',
      '/api/admin/settings',
      { general: { store_name: 'IBTU Cultural Fashion' } },
      adminToken
    );
    check(
      'Admin PUT /admin/settings returns 200 and persists settings',
      setPutAdmin.status === 200 &&
        setPutAdmin.body.data.settings?.general?.store_name === 'IBTU Cultural Fashion'
    );
  } catch (err) {
    console.error('Fatal test error:', err);
    failed++;
  } finally {
    await cleanup();
    server.close();
    await pool.end();
    console.log(`\n─────────────────────────────────────────`);
    console.log(`  Results: ${passed} passed, ${failed} failed`);
    console.log(`─────────────────────────────────────────\n`);
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
