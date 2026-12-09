const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const jwt = require('jsonwebtoken');
const Blog = require('../models/Blog');
const User = require('../models/User');
const Place = require('../models/Place');
const { app } = require('../server');

test('administrators can create, publish, edit and delete mocked content', async (t) => {
  const id = '507f1f77bcf86cd799439011';
  const previousSecret = process.env.JWT_SECRET;
  const secret = 'isolated-test-secret';
  process.env.JWT_SECRET = secret;
  t.after(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  let isAdmin = false;
  let record;
  t.mock.method(User, 'findById', async () => ({ _id: id, role: isAdmin ? 'admin' : 'user' }));
  t.mock.method(Blog, 'create', async (data) => {
    const blog = new Blog({ ...data, _id: id });
    await blog.validate();
    record = blog.toObject();
    return record;
  });
  t.mock.method(Blog, 'findByIdAndUpdate', async (articleId, { $set }, options) => {
    assert.equal(options.runValidators, true);
    if (articleId !== String(record?._id)) return null;
    record = { ...record, ...$set };
    return record;
  });
  t.mock.method(Blog, 'findByIdAndDelete', async () => {
    const previous = record;
    record = null;
    return previous;
  });
  let destination;
  t.mock.method(Place, 'create', async (data) => {
    const place = new Place({ ...data, _id: id });
    await place.validate();
    destination = place.toObject();
    return destination;
  });
  t.mock.method(Place, 'findByIdAndUpdate', async (placeId, { $set }, options) => {
    assert.equal(options.runValidators, true);
    assert.equal(placeId, id);
    destination = { ...destination, ...$set };
    return destination;
  });
  t.mock.method(Place, 'findByIdAndDelete', async () => {
    const previous = destination;
    destination = null;
    return previous;
  });

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const token = jwt.sign({}, secret, { subject: id, expiresIn: '1m', issuer: 'travai-api' });
  const request = (method, suffix, data, authorized = true, section = 'blogs') => fetch(
    `http://127.0.0.1:${server.address().port}/api/admin/${section}${suffix}`,
    {
      method,
      headers: { 'Content-Type': 'application/json', ...(authorized && { Authorization: `Bearer ${token}` }) },
      body: data === undefined ? undefined : JSON.stringify(data),
    },
  );

  assert.equal((await request('POST', '', { title: 'Test article' }, false)).status, 401);
  assert.equal((await request('POST', '', { title: 'Test article' })).status, 403);
  assert.equal(record, undefined);
  isAdmin = true;
  assert.equal((await request('POST', '', { title: [] })).status, 400);
  const create = await request('POST', '', { title: 'Test article', status: 'Draft', views: 999 });
  assert.equal(create.status, 201);
  const created = await create.json();
  assert.equal(created.slug, 'test-article');
  assert.equal(created.views, 0);
  const update = await request('PUT', `/${id}`, { status: 'Published', content: '# Edited article' });
  assert.equal(update.status, 200);
  assert.equal((await update.json()).status, 'Published');
  assert.equal(record.content, '# Edited article');
  assert.equal((await request('PUT', `/${id}`, { status: 'Draft' })).status, 200);
  assert.equal(record.status, 'Draft');
  assert.equal((await request('DELETE', `/${id}`)).status, 200);
  assert.equal((await request('DELETE', `/${id}`)).status, 404);

  const placeRequest = (method, suffix, data) => request(method, suffix, data, true, 'places');
  assert.equal((await placeRequest('POST', '', { name: 'Sample', state: 'Sample', hotels: 'invalid' })).status, 400);
  assert.equal((await placeRequest('POST', '', { name: 'Sample', state: 'Sample', hotels: [{ name: 'Example' }] })).status, 201);
  assert.equal(destination.hotels[0].name, 'Example');
  assert.equal((await placeRequest('PUT', `/${id}`, { status: 'Published', transport: [{ type: 'Train' }] })).status, 200);
  assert.equal(destination.hotels[0].name, 'Example');
  assert.equal(destination.transport[0].type, 'Train');
  assert.equal((await placeRequest('DELETE', `/${id}`)).status, 200);
});
