const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

// Configure in-memory PostgreSQL (PGlite) for isolated integration tests
process.env.NODE_ENV = 'test';
process.env.DB_DRIVER = 'pglite';
process.env.PGLITE_DATA_DIR = 'memory://';
process.env.JWT_SECRET = 'test_secret_key_for_integration_suite';

const app = require('../src/app');
const { seedData } = require('../src/db/seed');
const { closeDb } = require('../src/db');

let server;
let baseUrl;

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe('Store Ratings Platform API - End-to-End Tests', () => {
  let adminToken;
  let ownerToken;
  let userToken;

  before(async () => {
    await seedData();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await closeDb();
  });

  it('health check returns ok', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  it('enforces form validations on normal user signup', async () => {
    const res = await request('/api/auth/signup', {
      method: 'POST',
      body: {
        name: 'Too Short',
        email: 'invalid-email',
        address: 'A'.repeat(401),
        password: 'weak',
      },
    });
    assert.equal(res.status, 400);
    assert.ok(res.data.errors.name);
    assert.ok(res.data.errors.email);
    assert.ok(res.data.errors.address);
    assert.ok(res.data.errors.password);
  });

  it('allows a normal user to sign up, log in, and update password', async () => {
    const signupRes = await request('/api/auth/signup', {
      method: 'POST',
      body: {
        name: 'Vikramaditya Deshpande Tester',
        email: 'vikram.tester@example.com',
        address: '123 MG Road, Camp Area, Pune, Maharashtra 411001',
        password: 'Strong@123',
      },
    });
    assert.equal(signupRes.status, 201);
    assert.equal(signupRes.data.user.role, 'NORMAL_USER');
    assert.ok(signupRes.data.token);

    userToken = signupRes.data.token;

    // Update password
    const pwdRes = await request('/api/auth/password', {
      method: 'PATCH',
      token: userToken,
      body: {
        currentPassword: 'Strong@123',
        newPassword: 'Updated@456',
      },
    });
    assert.equal(pwdRes.status, 200);

    // Login with updated password
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'vikram.tester@example.com',
        password: 'Updated@456',
      },
    });
    assert.equal(loginRes.status, 200);
    userToken = loginRes.data.token;
  });

  it('logs in seeded System Admin and enforces RBAC on admin endpoints', async () => {
    // Normal user blocked from admin dashboard
    const forbidden = await request('/api/admin/dashboard', { token: userToken });
    assert.equal(forbidden.status, 403);

    // Admin login
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@roxiler.com', password: 'Admin@123' },
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.user.role, 'SYSTEM_ADMIN');
    adminToken = loginRes.data.token;

    const dash = await request('/api/admin/dashboard', { token: adminToken });
    assert.equal(dash.status, 200);
    assert.ok(dash.data.totalUsers >= 8);
    assert.ok(dash.data.totalStores >= 4);
    assert.ok(dash.data.totalRatings >= 7);
  });

  it('allows Admin to add users, add stores, filter, sort, and view Store Owner rating details', async () => {
    // Create a new Store Owner
    const createOwner = await request('/api/admin/users', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Kavita Deshmukh New Store Owner',
        email: 'kavita.owner@example.com',
        address: '89 Baner High Street, Pune, Maharashtra 411045',
        password: 'Owner@999',
        role: 'STORE_OWNER',
      },
    });
    assert.equal(createOwner.status, 201);
    const ownerId = createOwner.data.user.id;

    // Create a new Store linked to that Store Owner
    const createStore = await request('/api/admin/stores', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Sunrise Organic Bakery & Cafe',
        email: 'hello@sunrisebakery.com',
        address: '89 Baner High Street, Pune, Maharashtra 411045',
        ownerId,
      },
    });
    assert.equal(createStore.status, 201);

    // Filter users by role and sort descending by name
    const filteredUsers = await request(
      '/api/admin/users?role=STORE_OWNER&sortBy=name&sortOrder=desc',
      { token: adminToken }
    );
    assert.equal(filteredUsers.status, 200);
    assert.ok(filteredUsers.data.users.length >= 4);
    assert.ok(filteredUsers.data.users.every((u) => u.role === 'STORE_OWNER'));

    // Check seeded Store Owner details include rating
    const artisanOwner = filteredUsers.data.users.find(
      (u) => u.email === 'owner.artisan@roxiler.com'
    );
    assert.ok(artisanOwner);
    const details = await request(`/api/admin/users/${artisanOwner.id}`, { token: adminToken });
    assert.equal(details.status, 200);
    assert.equal(details.data.user.role, 'STORE_OWNER');
    assert.equal(typeof details.data.user.rating, 'number');
    assert.ok(details.data.user.stores.length >= 1);

    // Filter stores by address & sort by rating desc
    const storesRes = await request(
      '/api/admin/stores?address=Pune&sortBy=rating&sortOrder=desc',
      { token: adminToken }
    );
    assert.equal(storesRes.status, 200);
    assert.ok(storesRes.data.stores.length >= 2);
  });

  it('allows Normal User to search stores, submit rating, and modify submitted rating', async () => {
    const storesRes = await request('/api/stores?name=Artisan&address=Pune', { token: userToken });
    assert.equal(storesRes.status, 200);
    assert.equal(storesRes.data.stores.length, 1);

    const store = storesRes.data.stores[0];
    assert.equal(store.userRating, null);

    // Invalid rating rejected
    const badRating = await request(`/api/stores/${store.id}/ratings`, {
      method: 'POST',
      token: userToken,
      body: { rating: 6 },
    });
    assert.equal(badRating.status, 400);

    // Submit valid rating (3)
    const submitRes = await request(`/api/stores/${store.id}/ratings`, {
      method: 'POST',
      token: userToken,
      body: { rating: 3 },
    });
    assert.equal(submitRes.status, 201);
    assert.equal(submitRes.data.rating.rating, 3);

    // Modify submitted rating (5)
    const modifyRes = await request(`/api/stores/${store.id}/ratings`, {
      method: 'PUT',
      token: userToken,
      body: { rating: 5 },
    });
    assert.equal(modifyRes.status, 200);
    assert.equal(modifyRes.data.rating.rating, 5);

    // Verify userRating is reflected in store list
    const verifyRes = await request('/api/stores?name=Artisan', { token: userToken });
    assert.equal(verifyRes.data.stores[0].userRating, 5);
  });

  it('allows Store Owner to log in and view average rating and list of raters', async () => {
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'owner.artisan@roxiler.com', password: 'Owner@123' },
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.user.role, 'STORE_OWNER');
    ownerToken = loginRes.data.token;

    const dashRes = await request('/api/owner/dashboard?sortBy=rating&sortOrder=desc', {
      token: ownerToken,
    });
    assert.equal(dashRes.status, 200);
    assert.ok(dashRes.data.stores.length >= 1);
    assert.equal(typeof dashRes.data.summary.averageRating, 'number');
    assert.ok(dashRes.data.raters.length >= 4);
    assert.ok(
      dashRes.data.raters.some((r) => r.email === 'vikram.tester@example.com' && r.rating === 5)
    );
  });
});
