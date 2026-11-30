// Middleware used by the routes: login check (JWT), admin check (RBAC), validation result, error catcher
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const SECRET = process.env.JWT_SECRET || 'change-this-secret';

// 1. Is the user logged in? Reads the JWT from the cookie.
const auth = (req, res, next) => {
  try { req.user = jwt.verify(req.cookies.token, SECRET); next(); }
  catch { res.status(401).json({ error: 'Please login first' }); }
};
// 2. Is the user an admin? (Role Based Access Control)
const onlyAdmin = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Admins only' });
// 3. Did express-validator find a problem in the form data?
const check = (req, res, next) => {
  const errors = validationResult(req);
  errors.isEmpty() ? next() : res.status(400).json({ error: errors.array()[0].msg });
};
// 4. Sends errors from async routes to the error handler
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);

module.exports = { SECRET, auth, onlyAdmin, check, wrap };
