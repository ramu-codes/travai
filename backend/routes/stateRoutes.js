const express = require('express');
const State = require('../models/State');
const Place = require('../models/Place');
const AppError = require('../utils/AppError');

const router = express.Router();
const published = { status: 'Published' };

router.get('/', async (req, res) => {
  const { search, category, season } = req.query;
  for (const value of [search, category, season]) {
    if (value !== undefined && (typeof value !== 'string' || value.length > 80)) throw new AppError(400, 'Invalid state filter.');
  }
  const filter = { ...published };
  if (search) filter.name = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (category && category !== 'All') filter.category = category;
  if (season && season !== 'All') filter.bestSeason = { $in: [season, 'Any'] };
  res.json(await State.find(filter).select('-__v').sort({ name: 1 }).lean());
});

router.get('/:slug', async (req, res) => {
  const state = await State.findOne({ ...published, slug: req.params.slug }).select('-__v').lean();
  if (!state) throw new AppError(404, 'State not found.');
  const places = await Place.find({ ...published, state: state.name }).select('-reviews -blogs -__v').sort({ name: 1 }).lean();
  res.json({ state, places });
});

module.exports = router;
