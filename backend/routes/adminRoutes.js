/**
 * File: routes/adminRoutes.js
 * Purpose: Retains authenticated editorial CRUD for blogs, states, places and users.
 * Security: requireAdmin runs before every handler.
 */
const express = require('express');
const router = express.Router();
const { requireAdmin } = require('../middleware/authMiddleware');
const Blog = require('../models/Blog');
const State = require('../models/State');
const Place = require('../models/Place');
const User = require('../models/User');
const Trip = require('../models/Trip');
const { isObjectIdOrHexString } = require('mongoose');
const AppError = require('../utils/AppError');

// All admin routes require admin authentication
router.use(requireAdmin);

router.put('/experience', async (req, res) => {
  const { ExperienceSettings, fields, settingsId, getSettings } = require('../models/ExperienceSettings');
  const update = Object.fromEntries(fields.filter((key) => Object.hasOwn(req.body || {}, key)).map((key) => [key, req.body[key]]));
  for (const [key, value] of Object.entries(update)) {
    const valid = key === 'message' ? typeof value === 'string' && value.length <= 80 : typeof value === 'boolean';
    if (!valid) throw new AppError(400, 'Invalid experience settings.');
  }
  if (!Object.keys(update).length) throw new AppError(400, 'Supply at least one setting.');
  await ExperienceSettings.updateOne({ _id: settingsId }, { $set: update }, { upsert: true, runValidators: true });
  res.json(await getSettings());
});

/* ─── BLOGS ─── */
function blogFields(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AppError(400, 'Invalid article data.');
  const fields = {};
  for (const [key, max] of Object.entries({
    title: 200, excerpt: 1000, content: 80000, category: 80, author: 120,
    img: 2000, readTime: 40, status: 20, place: 24, seoDescription: 300, slug: 200,
  })) {
    if (body[key] === undefined) continue;
    if (typeof body[key] !== 'string' || body[key].length > max) throw new AppError(400, `Invalid ${key}.`);
    fields[key] = body[key].trim();
  }
  if ('place' in fields && fields.place && !isObjectIdOrHexString(fields.place)) throw new AppError(400, 'Invalid destination.');
  if ('place' in fields && !fields.place) fields.place = null;
  if ('category' in fields && !fields.category) fields.category = null;
  if ('slug' in fields && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fields.slug)) throw new AppError(400, 'Invalid slug.');
  if ('title' in fields && !fields.title) throw new AppError(400, 'Enter an article title.');
  if (body.tags !== undefined) {
    if (!Array.isArray(body.tags) || body.tags.length > 30 ||
      body.tags.some((tag) => typeof tag !== 'string' || tag.length > 80)) throw new AppError(400, 'Invalid tags.');
    fields.tags = body.tags.map((tag) => tag.trim()).filter(Boolean);
  }
  return fields;
}

router.get('/blogs', async (req, res) => {
  const { search, category, sort, status } = req.query;
  for (const value of [search, category, sort, status]) {
    if (value !== undefined && (typeof value !== 'string' || value.length > 80)) throw new AppError(400, 'Invalid blog filter.');
  }
  const query = {};
  if (search) query.title = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (category && category !== 'All') query.category = category;
  if (status && status !== 'All') query.status = status;
  const order = sort === 'popular' ? { views: -1 } : sort === 'title' ? { title: 1 } : { createdAt: -1 };
  res.json(await Blog.find(query).sort(order).lean());
});

router.post('/blogs', async (req, res) => {
  const blog = await Blog.create(blogFields(req.body));
  res.status(201).json(blog);
});

router.put('/blogs/:id', async (req, res) => {
  if (!isObjectIdOrHexString(req.params.id)) throw new AppError(400, 'Invalid article ID.');
  const blog = await Blog.findByIdAndUpdate(req.params.id, { $set: blogFields(req.body) }, { new: true, runValidators: true });
  if (!blog) throw new AppError(404, 'Blog not found.');
  res.json(blog);
});

router.delete('/blogs/:id', async (req, res) => {
  if (!isObjectIdOrHexString(req.params.id)) throw new AppError(400, 'Invalid article ID.');
  const blog = await Blog.findByIdAndDelete(req.params.id);
  if (!blog) throw new AppError(404, 'Blog not found.');
  res.json({ message: 'Blog deleted' });
});

/* ─── STATES ─── */
router.get('/states', async (req, res) => {
  try {
    const states = await State.find().sort({ name: 1 });
    // For each state, count the places
    const statesWithCount = await Promise.all(states.map(async (s) => {
      const placeCount = await Place.countDocuments({ state: s.name });
      return { ...s.toObject(), places: placeCount };
    }));
    res.json(statesWithCount);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/states', async (req, res) => {
  try {
    const state = await State.create(req.body);
    res.status(201).json(state);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.put('/states/:id', async (req, res) => {
  try {
    const state = await State.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json(state);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/states/:id', async (req, res) => {
  try {
    const state = await State.findById(req.params.id);
    if (!state) throw new AppError(404, 'State not found.');
    if (await Place.exists({ state: state.name })) throw new AppError(409, 'Move or archive this state’s destinations before deleting it.');
    await state.deleteOne();
    res.json({ message: 'State deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ─── PLACES ─── */
router.get('/places', async (req, res) => {
  const { search, state } = req.query;
  for (const value of [search, state]) {
    if (value !== undefined && (typeof value !== 'string' || value.length > 80)) throw new AppError(400, 'Invalid destination filter.');
  }
  const query = {};
  if (search) query.name = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (state) query.state = state;
  res.json(await Place.find(query).sort({ name: 1 }));
});

function placeFields(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AppError(400, 'Invalid destination data.');
  const fields = Object.fromEntries(Object.entries(body).filter(([key]) =>
    /^[a-zA-Z]+$/.test(key) && !['reviews', 'blogs', 'createdAt', 'updatedAt'].includes(key) &&
    (Place.schema.path(key) || Place.schema.nested[key])));
  if (!Object.keys(fields).length) throw new AppError(400, 'No editable destination fields were supplied.');
  for (const key of ['attractions', 'hotels', 'transport', 'youtubeVideos', 'images', 'gallery', 'sources']) {
    if (key in fields && !Array.isArray(fields[key])) throw new AppError(400, `Invalid ${key} list.`);
  }
  return fields;
}

router.post('/places', async (req, res) => {
  const place = await Place.create(placeFields(req.body));
  res.status(201).json(place);
});

router.put('/places/:id', async (req, res) => {
  if (!isObjectIdOrHexString(req.params.id)) throw new AppError(400, 'Invalid destination ID.');
  const place = await Place.findByIdAndUpdate(req.params.id, { $set: placeFields(req.body) }, { new: true, runValidators: true });
  if (!place) throw new AppError(404, 'Destination not found.');
  res.json(place);
});

router.delete('/places/:id', async (req, res) => {
  if (!isObjectIdOrHexString(req.params.id)) throw new AppError(400, 'Invalid destination ID.');
  const place = await Place.findByIdAndDelete(req.params.id);
  if (!place) throw new AppError(404, 'Destination not found.');
  res.json({ message: 'Place deleted' });
});

/* ─── PLACE GALLERY (max 10) ─── */
router.post('/places/:id/gallery', async (req, res) => {
  try {
    const { url } = req.body;
    const place = await Place.findById(req.params.id);
    if (!place) return res.status(404).json({ message: 'Place not found' });
    if ((place.gallery || []).length >= 10) {
      return res.status(400).json({ message: 'Gallery limit reached (max 10 images/videos)' });
    }
    place.gallery = [...(place.gallery || []), url];
    await place.save();
    res.json(place);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/places/:id/gallery/:index', async (req, res) => {
  try {
    const place = await Place.findById(req.params.id);
    if (!place) return res.status(404).json({ message: 'Place not found' });
    const idx = parseInt(req.params.index);
    if (idx < 0 || idx >= (place.gallery || []).length) {
      return res.status(400).json({ message: 'Invalid gallery index' });
    }
    place.gallery.splice(idx, 1);
    await place.save();
    res.json(place);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ─── USERS ─── */
router.get('/users', async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    const users = await User.find(query).select('name email avatarUrl role accountStatus createdAt').sort({ createdAt: -1 }).lean();
    res.json(users);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

const activeAdmin = { role: 'admin', accountStatus: { $ne: 'suspended' } };

async function protectActiveAdmin(user) {
  if (user.role === 'admin' && user.accountStatus !== 'suspended' && await User.countDocuments(activeAdmin) <= 1) {
    throw new AppError(400, 'The last active administrator must retain access.');
  }
}

router.delete('/users/:id', async (req, res) => {
  if (!isObjectIdOrHexString(req.params.id)) throw new AppError(400, 'Invalid user ID.');
  if (req.params.id === req.user._id.toString()) throw new AppError(400, 'You cannot delete your own account here.');
  const target = await User.findById(req.params.id);
  if (!target) throw new AppError(404, 'User not found.');
  await protectActiveAdmin(target);
  await target.deleteOne();
  res.json({ message: 'User deleted' });
});

router.put('/users/:id/role', async (req, res) => {
  if (!isObjectIdOrHexString(req.params.id)) throw new AppError(400, 'Invalid user ID.');
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError(404, 'User not found.');
  if (user._id.toString() === req.user._id.toString()) throw new AppError(400, 'Cannot change your own role.');
  const role = req.body?.role;
  if (!['user', 'admin'].includes(role)) throw new AppError(400, 'Role must be user or admin.');
  if (role !== 'admin') await protectActiveAdmin(user);
  user.role = role;
  await user.save();
  res.json({ _id: user._id, name: user.name, email: user.email, role: user.role, accountStatus: user.accountStatus });
});

router.put('/users/:id/status', async (req, res) => {
  if (!isObjectIdOrHexString(req.params.id)) throw new AppError(400, 'Invalid user ID.');
  if (req.params.id === req.user._id.toString()) throw new AppError(400, 'You cannot suspend your own account.');
  if (!['active', 'suspended'].includes(req.body?.accountStatus)) throw new AppError(400, 'Invalid account status.');
  if (req.body.accountStatus === 'suspended') {
    const target = await User.findById(req.params.id);
    if (!target) throw new AppError(404, 'User not found.');
    await protectActiveAdmin(target);
  }
  const user = await User.findByIdAndUpdate(req.params.id, { accountStatus: req.body.accountStatus }, { new: true, runValidators: true }).select('name email role accountStatus');
  if (!user) throw new AppError(404, 'User not found.');
  res.json(user);
});

/* ─── STATS ─── */
router.get('/stats', async (req, res) => {
  try {
    const [users, blogs, states, places, trips, publishedBlogs, publishedStates, publishedPlaces, draftPlaces, activeUsers, categories] = await Promise.all([
      User.countDocuments(),
      Blog.countDocuments(),
      State.countDocuments(),
      Place.countDocuments(),
      Trip.countDocuments(),
      Blog.countDocuments({ status: 'Published' }),
      State.countDocuments({ status: 'Published' }),
      Place.countDocuments({ status: 'Published' }),
      Place.countDocuments({ status: 'Draft' }),
      User.countDocuments({ accountStatus: { $ne: 'suspended' } }),
      Place.distinct('categories'),
    ]);
    res.json({ users, blogs, states, places, trips, publishedBlogs, publishedStates, publishedPlaces, draftPlaces, activeUsers, categories: categories.filter(Boolean).length });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
