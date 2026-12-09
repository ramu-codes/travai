/**
 * File: controllers/destinationController.js
 * Purpose: Serves published destination discovery and detail data.
 * Used by: routes/placeRoutes.js and the public Explore screens.
 * Performance: Uses lean queries, bounded pagination and indexed filters.
 */
const mongoose = require('mongoose');
const Place = require('../models/Place');
const AppError = require('../utils/AppError');

function escapeRegex(value = '') {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listDestinations(req, res) {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 12);
  if (!Number.isInteger(page) || page < 1 || page > 1000 || !Number.isInteger(limit) || limit < 1 || limit > 24) {
    throw new AppError(400, 'Invalid pagination.');
  }
  for (const key of ['state', 'category', 'budget', 'search', 'sort', 'showOnHomepage', 'page', 'limit']) {
    if (req.query[key] !== undefined && typeof req.query[key] !== 'string') throw new AppError(400, `Invalid ${key}.`);
  }
  const filter = { status: 'Published' };
  if (req.query.state) filter.state = req.query.state.slice(0, 80);
  if (req.query.category) filter.categories = new RegExp(`^${escapeRegex(req.query.category.slice(0, 80))}$`, 'i');
  if (req.query.budget) filter.budgetTier = req.query.budget.slice(0, 30);
  if (req.query.search) {
    const pattern = new RegExp(escapeRegex(req.query.search.slice(0, 80)), 'i');
    filter.$or = [{ name: pattern }, { state: pattern }, { description: pattern }, { tags: pattern }];
  }
  if (req.query.showOnHomepage === 'true') filter.showOnHomepage = true;

  const sort = req.query.sort === 'name' ? { name: 1 } : req.query.sort === 'state' ? { state: 1, name: 1 } : { showOnHomepage: -1, updatedAt: -1 };
  const [items, total] = await Promise.all([
    Place.find(filter).select('name slug state description tagline categories category images imageAlt gallery')
      .sort({ ...sort, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Place.countDocuments(filter),
  ]);
  res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

async function listFilters(req, res) {
  const keys = ['state', 'categories', 'budgetTier'];
  const values = await Promise.all(keys.map((key) => Place.distinct(key, { status: 'Published' })));
  res.json(Object.fromEntries(keys.map((key, index) => [
    key, values[index].filter((value) => typeof value === 'string' && value.trim()).sort(),
  ])));
}

async function getDestination(req, res) {
  const value = req.params.idOrSlug;
  const query = mongoose.isValidObjectId(value) ? { _id: value, status: 'Published' } : { slug: value, status: 'Published' };
  const place = await Place.findOne(query).select('-reviews -blogs -__v').lean();
  if (!place) throw new AppError(404, 'Destination not found.');
  res.json({ item: place });
}

module.exports = { listDestinations, listFilters, getDestination };
