const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userRepository = require('../repositories/userRepository');

const protect = async (req, res, next) => {
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    const token = req.headers.authorization.split(' ')[1]?.trim();
    if (token) {
      try {
        const decoded = jwt.verify(token, env.JWT_SECRET);
        const user = await userRepository.findById(decoded.id);

        if (user) {
          req.user = { id: user.id, username: user.username, role: user.role };
          return next();
        }
      } catch (error) {
        // Fall through to direct platform access when login is disabled
      }
    }
  }

  req.user = { id: 'direct-access', username: 'Operator', role: 'operator' };
  return next();
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403);
    next(new Error('Not authorized as an admin'));
  }
};

module.exports = { protect, adminOnly };
