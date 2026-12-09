const assert = require('node:assert/strict');
const { test } = require('node:test');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { validateProfile, validateRegistration } = require('../validators/authValidators');
const userResponse = require('../utils/userResponse');

test('public account responses use the canonical role and exclude credentials', () => {
  const record = { _id: 'test', name: 'Test', email: 'test@example.test', role: 'admin', accountStatus: 'active', password: 'hash' };
  assert.equal(userResponse(record).role, 'admin');
  assert.equal(userResponse(record).accountStatus, 'active');
  assert.equal(Object.hasOwn(userResponse(record), 'password'), false);
  assert.equal(userResponse({ ...record, role: 'user', isAdmin: true }).role, 'user');
  assert.throws(() => validateRegistration({ role: 'admin' }), { statusCode: 400 });
  assert.throws(() => validateProfile({ role: 'admin' }), { statusCode: 400 });
});

function invoke(middleware, req) {
  return new Promise((resolve) => middleware(req, {}, (error) => resolve(error || null)));
}

test('authorization reloads role/status and blocks suspended accounts', async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'authorization-test-secret-at-least-32-characters';
  t.after(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  const id = '507f1f77bcf86cd799439011';
  const token = jwt.sign({}, process.env.JWT_SECRET, { algorithm: 'HS256', subject: id, expiresIn: '1m', issuer: 'travai-api' });
  let current = { _id: id, role: 'user', isAdmin: true, accountStatus: 'active' };
  t.mock.method(User, 'findById', async () => current);
  const request = () => ({ get: () => `Bearer ${token}` });

  assert.equal(await invoke(requireAuth, request()), null);
  assert.equal((await invoke(requireAdmin, request())).statusCode, 403);

  current = { ...current, role: 'admin' };
  assert.equal(await invoke(requireAdmin, request()), null);

  current = { ...current, accountStatus: 'suspended' };
  const suspended = await invoke(requireAuth, request());
  assert.equal(suspended.statusCode, 403);
  assert.match(suspended.message, /suspended/i);
});
