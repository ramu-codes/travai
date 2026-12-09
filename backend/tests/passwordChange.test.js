const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { app } = require('../server');

test('password change verifies the old password and invalidates earlier sessions', async (t) => {
  const secret = 'fixture-secret-at-least-thirty-two-characters';
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  t.after(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });
  const id = '507f1f77bcf86cd799439011';
  const account = { _id: id, name: 'Fixture Traveller', email: 'fixture@example.test', role: 'user', accountStatus: 'active',
    sessionVersion: 0, password: await bcrypt.hash('old-password-fixture', 4) };
  t.mock.method(User, 'findById', () => Object.assign(Promise.resolve(account), { select: async () => account }));
  t.mock.method(User, 'findOneAndUpdate', async (filter, changes) => {
    assert.equal(filter.password, account.password);
    assert.deepEqual(filter.accountStatus, { $ne: 'suspended' });
    account.password = changes.$set.password;
    account.sessionVersion += changes.$inc.sessionVersion;
    return account;
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const legacyToken = jwt.sign({}, secret, { subject: id, issuer: 'travai-api', expiresIn: '1m' });
  const update = (token, currentPassword) => fetch(`${base}/auth/password`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword: 'new-password-fixture' }),
  });
  assert.equal((await update(legacyToken, 'incorrect-password')).status, 400);
  assert.equal(account.sessionVersion, 0);
  const changed = await update(legacyToken, 'old-password-fixture');
  assert.equal(changed.status, 200);
  const data = await changed.json();
  assert.equal(Object.hasOwn(data.user, 'password'), false);
  assert.equal(Object.hasOwn(data.user, 'sessionVersion'), false);
  assert.equal(await bcrypt.compare('new-password-fixture', account.password), true);
  const profile = (token) => fetch(`${base}/auth/profile`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal((await profile(legacyToken)).status, 401);
  assert.equal((await profile(data.token)).status, 200);
});
