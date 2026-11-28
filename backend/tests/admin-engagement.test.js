/**
 * IBTU E-Commerce Backend
 * tests/admin-engagement.test.js
 *
 * Phase 6 Step 8: Admin Customer, Review Moderation, and Contact Message Tests
 */

require('dotenv').config();
const http = require('http');
const assert = require('assert');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { pool } = require('../src/config/database');

const PORT = 5094;
const JWT_SECRET = process.env.JWT_SECRET || 'ibtu_default_secure_secret_key';

let server;
let adminToken;
let encoderToken;
let customerToken;

const createdIds = {
  users: [],
  categories: [],
  products: [],
  reviews: [],
  messages: [],
};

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

  // Create Admin, Data Encoder, and Customer test users
  const [adminRes] = await pool.execute(
    `INSERT INTO users (first_name, last_name, email, phone, password_hash, is_active)
     VALUES ('Admin', 'Tester', ?, ?, 'hash', 1)`,
    [`admin_eng_${ts}@ibtu.test`, `+251900${String(ts).slice(-6)}`]
  );
  const adminId = adminRes.insertId;
  createdIds.users.push(adminId);
  await pool.execute('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [adminId, roleMap['Admin']]);
  adminToken = jwt.sign({ id: adminId, email: `admin_eng_${ts}@ibtu.test`, roles: ['Admin'] }, JWT_SECRET);

  const [encRes] = await pool.execute(
    `INSERT INTO users (first_name, last_name, email, phone, password_hash, is_active)
     VALUES ('Encoder', 'Tester', ?, ?, 'hash', 1)`,
    [`enc_eng_${ts}@ibtu.test`, `+251901${String(ts).slice(-6)}`]
  );
  const encId = encRes.insertId;
  createdIds.users.push(encId);
  await pool.execute('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [encId, roleMap['Data Encoder']]);
  encoderToken = jwt.sign({ id: encId, email: `enc_eng_${ts}@ibtu.test`, roles: ['Data Encoder'] }, JWT_SECRET);

  const [custRes] = await pool.execute(
    `INSERT INTO users (first_name, last_name, email, phone, password_hash, is_active)
     VALUES ('Selam', 'Customer', ?, ?, 'secret_hash_should_never_leak', 1)`,
    [`cust_eng_${ts}@ibtu.test`, `+251902${String(ts).slice(-6)}`]
  );
  const custId = custRes.insertId;
  createdIds.users.push(custId);
  await pool.execute('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [custId, roleMap['Customer']]);
  customerToken = jwt.sign({ id: custId, email: `cust_eng_${ts}@ibtu.test`, roles: ['Customer'] }, JWT_SECRET);

  // Create category, product, and two reviews (1 pending customer review, 1 pending self-review by admin)
  const [catRes] = await pool.execute(
    `INSERT INTO categories (name, slug, is_active) VALUES (?, ?, 1)`,
    [`EngTestCat ${ts}`, `eng-test-cat-${ts}`]
  );
  createdIds.categories.push(catRes.insertId);

  const [prodRes] = await pool.execute(
    `INSERT INTO products (category_id, name, slug, status) VALUES (?, ?, ?, 'active')`,
    [catRes.insertId, `EngTest Kemis ${ts}`, `eng-test-kemis-${ts}`]
  );
  createdIds.products.push(prodRes.insertId);

  const [rev1] = await pool.execute(
    `INSERT INTO product_reviews (product_id, user_id, rating, title, review, is_verified_purchase, review_status)
     VALUES (?, ?, 5, 'Great quality', 'Authentic cotton weave', 1, 'pending')`,
    [prodRes.insertId, custId]
  );
  createdIds.reviews.push(rev1.insertId);

  const [rev2] = await pool.execute(
    `INSERT INTO product_reviews (product_id, user_id, rating, title, review, is_verified_purchase, review_status)
     VALUES (?, ?, 2, 'Needs work', 'Color slightly off', 0, 'pending')`,
    [prodRes.insertId, custId]
  );
  createdIds.reviews.push(rev2.insertId);

  const [revSelf] = await pool.execute(
    `INSERT INTO product_reviews (product_id, user_id, rating, title, review, is_verified_purchase, review_status)
     VALUES (?, ?, 5, 'Self review', 'Testing self moderation block', 0, 'pending')`,
    [prodRes.insertId, adminId]
  );
  createdIds.reviews.push(revSelf.insertId);

  // Create contact message
  const [msgRes] = await pool.execute(
    `INSERT INTO contact_messages (name, email, phone, subject, message, message_status)
     VALUES ('Dawit Bekele', ?, '+251911223344', 'Order Inquiry', 'When will my package ship?', 'new')`,
    [`dawit_${ts}@example.com`]
  );
  createdIds.messages.push(msgRes.insertId);

  return { adminId, encId, custId, rev1Id: rev1.insertId, rev2Id: rev2.insertId, revSelfId: revSelf.insertId, msgId: msgRes.insertId };
}

async function cleanup() {
  try {
    if (createdIds.reviews.length) {
      await pool.execute(`DELETE FROM product_reviews WHERE id IN (${createdIds.reviews.join(',')})`);
    }
    if (createdIds.messages.length) {
      await pool.execute(`DELETE FROM contact_messages WHERE id IN (${createdIds.messages.join(',')})`);
    }
    if (createdIds.products.length) {
      await pool.execute(`DELETE FROM products WHERE id IN (${createdIds.products.join(',')})`);
    }
    if (createdIds.categories.length) {
      await pool.execute(`DELETE FROM categories WHERE id IN (${createdIds.categories.join(',')})`);
    }
    if (createdIds.users.length) {
      await pool.execute(`DELETE FROM audit_logs WHERE user_id IN (${createdIds.users.join(',')})`);
      await pool.execute(`DELETE FROM user_roles WHERE user_id IN (${createdIds.users.join(',')})`);
      await pool.execute(`DELETE FROM users WHERE id IN (${createdIds.users.join(',')})`);
    }
  } catch (err) {
    console.error('Cleanup error:', err.message);
  }
}

async function runTests() {
  server = app.listen(PORT);
  console.log(`\nAdmin Engagement test server running on port ${PORT}\n`);

  try {
    const ctx = await setup();

    // ─── 1. Customer Management Tests ───────────────────────────────────────
    console.log('[1] Admin Customer Management');
    const unauthCust = await request('GET', '/api/admin/customers');
    check('Unauthenticated /admin/customers returns 401', unauthCust.status === 401);

    const custForbidden = await request('GET', '/api/admin/customers', null, customerToken);
    check('Customer role /admin/customers returns 403', custForbidden.status === 403);

    const listCust = await request('GET', '/api/admin/customers?search=Selam', null, adminToken);
    check('Admin lists/searches customers (200)', listCust.status === 200 && listCust.body.success === true);
    const foundCust = listCust.body.data.customers.find((c) => c.id === ctx.custId);
    check('Search returns created customer', Boolean(foundCust));
    check('password_hash is NOT exposed in customer list', foundCust && foundCust.password_hash === undefined);

    const custDetails = await request('GET', `/api/admin/customers/${ctx.custId}`, null, adminToken);
    check('Admin gets customer details (200)', custDetails.status === 200);
    check('Customer details omit password_hash', custDetails.body.data.customer.password_hash === undefined);
    check('Customer details include addresses and orders arrays', Array.isArray(custDetails.body.data.addresses) && Array.isArray(custDetails.body.data.orders));

    const encPatchCust = await request('PATCH', `/api/admin/customers/${ctx.custId}`, { is_active: false }, encoderToken);
    check('Data Encoder cannot update customer status (403)', encPatchCust.status === 403);

    const pwdPatchCust = await request('PATCH', `/api/admin/customers/${ctx.custId}`, { password: 'hack' }, adminToken);
    check('Password update via admin customer endpoint rejected (422)', pwdPatchCust.status === 422);

    const deactivateCust = await request('PATCH', `/api/admin/customers/${ctx.custId}`, { is_active: false, reason: 'Test deactivation' }, adminToken);
    check('Admin deactivates customer account (200)', deactivateCust.status === 200 && deactivateCust.body.data.customer.is_active === 0);

    const activateCust = await request('PATCH', `/api/admin/customers/${ctx.custId}`, { is_active: true, first_name: 'Selamawit' }, adminToken);
    check('Admin reactivates & updates first_name (200)', activateCust.status === 200 && activateCust.body.data.customer.is_active === 1 && activateCust.body.data.customer.first_name === 'Selamawit');

    // ─── 2. Product Review Moderation Tests ─────────────────────────────────
    console.log('\n[2] Admin Product Review Moderation');
    const listRev = await request('GET', '/api/admin/reviews?review_status=pending', null, adminToken);
    check('Admin lists pending reviews (200)', listRev.status === 200);
    const foundRev = listRev.body.data.reviews.find((r) => r.id === ctx.rev1Id);
    check('Pending review includes verified purchase flag from DB', foundRev && foundRev.is_verified_purchase === 1);

    const encApprove = await request('PATCH', `/api/admin/reviews/${ctx.rev1Id}/approve`, { moderation_note: 'ok' }, encoderToken);
    check('Data Encoder cannot approve review (403)', encApprove.status === 403);

    const selfApprove = await request('PATCH', `/api/admin/reviews/${ctx.revSelfId}/approve`, { moderation_note: 'ok' }, adminToken);
    check('Admin cannot moderate own review (403)', selfApprove.status === 403);

    const approveRev = await request('PATCH', `/api/admin/reviews/${ctx.rev1Id}/approve`, { moderation_note: 'Verified authentic review' }, adminToken);
    check('Admin approves review (200)', approveRev.status === 200 && approveRev.body.data.review.review_status === 'approved');

    const dupApprove = await request('PATCH', `/api/admin/reviews/${ctx.rev1Id}/approve`, { moderation_note: 'Again' }, adminToken);
    check('Duplicate review approval rejected (400)', dupApprove.status === 400);

    const rejectNoNote = await request('PATCH', `/api/admin/reviews/${ctx.rev2Id}/reject`, { moderation_note: '' }, adminToken);
    check('Reject review without note rejected (422)', rejectNoNote.status === 422);

    const rejectRev = await request('PATCH', `/api/admin/reviews/${ctx.rev2Id}/reject`, { moderation_note: 'Spam content' }, adminToken);
    check('Admin rejects review with note (200)', rejectRev.status === 200 && rejectRev.body.data.review.review_status === 'rejected');

    // ─── 3. Contact Message Management Tests ────────────────────────────────
    console.log('\n[3] Admin Contact Message Management');
    const listMsg = await request('GET', '/api/admin/contact-messages?message_status=new', null, adminToken);
    check('Admin lists new contact messages (200)', listMsg.status === 200);
    check('Created contact message returned', listMsg.body.data.messages.some((m) => m.id === ctx.msgId));

    const staffRes = await request('GET', '/api/admin/contact-messages/staff', null, adminToken);
    check('Admin fetches assignable staff list (200)', staffRes.status === 200 && Array.isArray(staffRes.body.data.staff));

    const encUpdateMsg = await request('PATCH', `/api/admin/contact-messages/${ctx.msgId}`, { message_status: 'in_progress' }, encoderToken);
    check('Data Encoder cannot mutate contact message (403)', encUpdateMsg.status === 403);

    const invalidStaffMsg = await request('PATCH', `/api/admin/contact-messages/${ctx.msgId}`, { assigned_to: ctx.custId }, adminToken);
    check('Assigning contact message to non-staff Customer rejected (422)', invalidStaffMsg.status === 422);

    const updateMsg = await request('PATCH', `/api/admin/contact-messages/${ctx.msgId}`, {
      message_status: 'in_progress',
      assigned_to: ctx.adminId,
      admin_notes: 'Private internal note for staff follow-up',
    }, adminToken);
    check('Admin updates status, assigned_to, and admin_notes (200)', updateMsg.status === 200 && updateMsg.body.data.message.message_status === 'in_progress' && updateMsg.body.data.message.assigned_to === ctx.adminId);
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
