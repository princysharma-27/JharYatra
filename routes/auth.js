// Register, Login, Logout, Current user
const express = require('express');
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { body } = require('express-validator');
const { SECRET, auth, check, wrap } = require('../middleware/auth');
const router = express.Router();

router.post('/register', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Enter a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], check, wrap(async (req, res) => {
  const users = req.app.locals.db.collection('users');
  const { name, email, password } = req.body;
  if (await users.findOne({ email })) return res.status(400).json({ error: 'Email already registered' });
  await users.insertOne({ name, email, password: await bcrypt.hash(password, 10), role: 'user' });
  res.json({ message: 'Registration successful. Please login.' });
}));

router.post('/login', wrap(async (req, res) => {
  const user = await req.app.locals.db.collection('users').findOne({ email: req.body.email });
  if (!user || !(await bcrypt.compare(req.body.password || '', user.password)))
    return res.status(401).json({ error: 'Wrong email or password' });
  const token = jwt.sign({ id: user._id, name: user.name, role: user.role }, SECRET, { expiresIn: '1d' });
  res.cookie('token', token, { httpOnly: true }).json({ name: user.name, role: user.role });
}));

router.post('/logout', (req, res) => res.clearCookie('token').json({ message: 'Logged out' }));
router.get('/me', auth, (req, res) => res.json({ name: req.user.name, role: req.user.role }));

module.exports = router;
