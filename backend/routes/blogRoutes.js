const express = require('express');
const { Types, isObjectIdOrHexString } = require('mongoose');
const Blog = require('../models/Blog');
const Place = require('../models/Place');
const AppError = require('../utils/AppError');

const router = express.Router();
const published = { status: 'Published' };
const cardFields = 'title slug excerpt category author img readTime views tags createdAt place';
const populatePlace = {
  path: 'place',
  select: 'name slug showOnHomepage images tags',
  match: published,
};

function textFilter(value, name, max = 80) {
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.length > max) throw new AppError(400, `Invalid ${name}.`);
  return value.trim();
}

function numberFilter(value, name, fallback, max) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value) || Number(value) < 1 || Number(value) > max) {
    throw new AppError(400, `Invalid ${name}.`);
  }
  return Number(value);
}

router.get('/', async (req, res) => {
  const search = textFilter(req.query.search, 'search');
  const category = textFilter(req.query.category, 'category');
  const sort = textFilter(req.query.sort, 'sort');
  const place = textFilter(req.query.placeId, 'placeId', 24);
  if (place && !isObjectIdOrHexString(place)) throw new AppError(400, 'Invalid placeId.');
  if (sort && !['latest', 'popular', 'title'].includes(sort)) throw new AppError(400, 'Invalid sort.');
  const paginated = req.query.page !== undefined;
  const page = numberFilter(req.query.page, 'page', 1, 1000);
  const limit = numberFilter(req.query.limit, 'limit', paginated ? 9 : 24, 100);
  const filter = { ...published };
  if (category && category !== 'All') filter.category = category;
  if (place) filter.place = new Types.ObjectId(place);
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(escaped, 'i');
    const matchingPlaces = await Place.find({ status: 'Published', $or: [{ name: pattern }, { city: pattern }, { state: pattern }] }).distinct('_id');
    filter.$or = [{ title: pattern }, { excerpt: pattern }, { content: pattern }, { tags: pattern }, { author: pattern }, { category: pattern }, { place: { $in: matchingPlaces } }];
  }
  const order = sort === 'title' ? { title: 1 } : sort === 'popular' ? { views: -1 } : { createdAt: -1 };
  const query = Blog.find(filter).select(cardFields).populate(populatePlace)
    .sort({ ...order, _id: 1 }).skip((page - 1) * limit).limit(limit).lean();
  if (!paginated) return res.json(await query);
  const [items, total, categories] = await Promise.all([
    query, Blog.countDocuments(filter), Blog.distinct('category', published),
  ]);
  res.json({
    items,
    categories: categories.filter(Boolean).sort(),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

router.get('/:slug', async (req, res) => {
  const slug = textFilter(req.params.slug, 'slug', 200);
  const item = await Blog.findOne({ ...published, slug }).select(`${cardFields} content`).lean();
  if (!item) throw new AppError(404, 'Blog not found.');
  const match = [
    ...(item.place ? [{ place: item.place }] : []),
    ...(item.category ? [{ category: item.category }] : []),
  ];
  const related = match.length ? await Blog.find({
    ...published, _id: { $ne: item._id }, $or: match,
  }).select(cardFields).sort({ createdAt: -1, _id: 1 }).limit(3).populate(populatePlace).lean() : [];
  await Blog.populate(item, { ...populatePlace, options: { lean: true } });
  res.json({ ...item, related });
});

module.exports = router;
