'use strict';
const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer '))
    return res.status(401).json({ error: 'No token provided' });

  const token = header.split(' ')[1];
  try {
    // FIX #11: ensure JWT_SECRET is set — fail fast if missing
    if (!process.env.JWT_SECRET) {
      console.error('FATAL: JWT_SECRET is not set in .env');
      return res.status(500).json({ error: 'Server misconfiguration' });
    }
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError')
      return res.status(401).json({ error: 'Token expired — please log in again' });
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const roleGuard = (...roles) => (req, res, next) => {
  if (!req.user)
    return res.status(401).json({ error: 'Not authenticated' });
  if (!roles.includes(req.user.role))
    return res.status(403).json({ error: `Access denied. Required role: ${roles.join(' or ')}` });
  next();
};

module.exports = { auth, roleGuard };
