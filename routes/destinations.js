// Destinations: CRUD (MongoDB) + reviews
const express = require('express');
const { ObjectId } = require('mongodb');
const { body } = require('express-validator');
const { auth, onlyAdmin, check, wrap } = require('../middleware/auth');
const router = express.Router();
const places = req => req.app.locals.db.collection('destinations');

// Adds average rating to a destination
function addRating(d) {
  const reviews = d.reviews || [];
  const total = reviews.reduce((sum, r) => sum + r.rating, 0);
  d.count = reviews.length;
  d.rating = reviews.length ? (total / reviews.length).toFixed(1) : 0;
  return d;
}
const rules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('description').isLength({ min: 10 }).withMessage('Description is too short')
];
const fields = b => ({ name: b.name, category: b.category, district: b.district, bestTime: b.bestTime,
  description: b.description, fee: b.fee || 'Free', duration: b.duration || 'Half day', image: b.image || 'default', ecoTip: b.ecoTip || 'Respect nature and local culture.',
  activities: String(b.activities || '').split(',').map(a => a.trim()).filter(Boolean) });

// READ all (with search and category filter)
router.get('/', wrap(async (req, res) => {
  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.search) filter.name = { $regex: req.query.search, $options: 'i' };
  res.json((await places(req).find(filter).toArray()).map(addRating));
}));
// READ one
router.get('/:id', wrap(async (req, res) => {
  const d = await places(req).findOne({ _id: new ObjectId(req.params.id) });
  if (!d) return res.status(404).json({ error: 'Destination not found' });
  res.json(addRating(d));
}));
// CREATE (admin only)
router.post('/', auth, onlyAdmin, rules, check, wrap(async (req, res) => {
  await places(req).insertOne({ ...fields(req.body), reviews: [] });
  res.status(201).json({ message: 'Destination added' });
}));
// UPDATE (admin only)
router.put('/:id', auth, onlyAdmin, rules, check, wrap(async (req, res) => {
  await places(req).updateOne({ _id: new ObjectId(req.params.id) }, { $set: fields(req.body) });
  res.json({ message: 'Destination updated' });
}));
// DELETE (admin only)
router.delete('/:id', auth, onlyAdmin, wrap(async (req, res) => {
  await places(req).deleteOne({ _id: new ObjectId(req.params.id) });
  res.json({ message: 'Destination deleted' });
}));
// Add a review (logged in users)
router.post('/:id/reviews', auth, [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').trim().isLength({ min: 3 }).withMessage('Please write a short comment')
], check, wrap(async (req, res) => {
  const review = { user: req.user.name, rating: Number(req.body.rating), comment: req.body.comment };
  await places(req).updateOne({ _id: new ObjectId(req.params.id) }, { $push: { reviews: review } });
  res.json({ message: 'Review submitted' });
}));

module.exports = router;
