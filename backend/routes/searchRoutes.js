/** Database-backed, public search suggestions for the Spotlight interface. */
const express = require('express');
const Place = require('../models/Place');
const State = require('../models/State');
const Blog = require('../models/Blog');
const AppError = require('../utils/AppError');

const router = express.Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/', async (req, res) => {
  if (typeof req.query.q !== 'string') throw new AppError(400, 'Enter a search term.');
  const q = req.query.q.trim();
  if (q.length < 2 || q.length > 80) throw new AppError(400, 'Search must contain between 2 and 80 characters.');
  const pattern = new RegExp(escapeRegex(q), 'i');
  const published = { status: 'Published' };

  const [destinations, states, journals, categoryRows] = await Promise.all([
    Place.find({ ...published, $or: [{ name: pattern }, { city: pattern }, { state: pattern }, { tags: pattern }, { categories: pattern }, { attractions: { $elemMatch: { name: pattern } } }] })
      .select('name slug city state tagline images gallery categories').sort({ showOnHomepage: -1, name: 1 }).limit(6).lean(),
    State.find({ ...published, $or: [{ name: pattern }, { tagline: pattern }, { category: pattern }] })
      .select('name slug tagline img category').sort({ name: 1 }).limit(4).lean(),
    Blog.find({ ...published, $or: [{ title: pattern }, { excerpt: pattern }, { author: pattern }, { category: pattern }, { tags: pattern }] })
      .select('title slug excerpt category author img').sort({ createdAt: -1 }).limit(5).lean(),
    Place.aggregate([
      { $match: published }, { $unwind: '$categories' }, { $match: { categories: pattern } },
      { $group: { _id: { $toLower: '$categories' }, name: { $first: '$categories' }, count: { $sum: 1 } } },
      { $sort: { count: -1, name: 1 } }, { $limit: 4 },
    ]),
  ]);

  res.json({
    groups: [
      { key: 'destinations', label: 'Destinations', items: destinations.map((item) => ({ id: item._id, title: item.name, subtitle: [item.city, item.state].filter(Boolean).join(', '), description: item.tagline || item.categories?.[0] || '', image: item.gallery?.[0] || item.images?.[0] || '', href: `/destinations/${item.slug}` })) },
      { key: 'states', label: 'States', items: states.map((item) => ({ id: item._id, title: item.name, subtitle: item.category || 'State guide', description: item.tagline || '', image: item.img || '', href: `/explore?state=${encodeURIComponent(item.name)}` })) },
      { key: 'journals', label: 'Travel journal', items: journals.map((item) => ({ id: item._id, title: item.title, subtitle: [item.category, item.author].filter(Boolean).join(' · '), description: item.excerpt || '', image: item.img || '', href: `/blogs/${item.slug}` })) },
      { key: 'categories', label: 'Experiences', items: categoryRows.map((item) => ({ id: item._id, title: item.name, subtitle: `${item.count} destination${item.count === 1 ? '' : 's'}`, description: 'Browse this travel category', image: '', href: `/explore?category=${encodeURIComponent(item.name)}` })) },
    ].filter((group) => group.items.length),
  });
});

module.exports = router;
