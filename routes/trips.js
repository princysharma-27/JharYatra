// Trip bookings (only for logged in users)
const express = require('express');
const { ObjectId } = require('mongodb');
const { body } = require('express-validator');
const { auth, check, wrap } = require('../middleware/auth');
const router = express.Router();
router.use(auth);                        // every route below needs login
const trips = req => req.app.locals.db.collection('trips');

router.get('/', wrap(async (req, res) => {
  res.json(await trips(req).find({ userId: req.user.id }).toArray());
}));

router.post('/', [
  body('date').isISO8601().withMessage('Please select a valid date'),
  body('people').isInt({ min: 1, max: 20 }).withMessage('Number of people must be 1 to 20')
], check, wrap(async (req, res) => {
  const place = await req.app.locals.db.collection('destinations').findOne({ _id: new ObjectId(req.body.destinationId) });
  if (!place) return res.status(404).json({ error: 'Destination not found' });
  await trips(req).insertOne({ userId: req.user.id, userName: req.user.name, destination: place.name,
    date: req.body.date, people: Number(req.body.people), status: 'Confirmed' });
  res.status(201).json({ message: 'Trip booked for ' + place.name });
}));

router.delete('/:id', wrap(async (req, res) => {
  await trips(req).deleteOne({ _id: new ObjectId(req.params.id), userId: req.user.id });
  res.json({ message: 'Trip cancelled' });
}));

module.exports = router;
