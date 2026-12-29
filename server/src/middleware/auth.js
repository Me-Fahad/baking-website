const User = require('../models/User');
const { COOKIE_NAME, verifyJwtToken } = require('../utils/jwt');
const { ApiError } = require('../utils/helpers');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token && token !== 'null' && token !== 'undefined') {
      return token;
    }
  }
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  return null;
}

async function verifyToken(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in.'));
    }

    const decoded = verifyJwtToken(token);
    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(new ApiError(401, 'Account not found or session expired.'));
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Session expired. Please log in again.'));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new ApiError(401, 'Invalid authentication token.'));
    }
    return next(err);
  }
}

function isAdmin(req, res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    return next(
      new ApiError(403, 'Access denied. Admin privileges required.')
    );
  }
  return next();
}

function isSuperAdmin(req, res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (req.user.role !== 'superadmin') {
    return next(
      new ApiError(403, 'Access denied. Super Admin privileges required.')
    );
  }
  return next();
}

module.exports = {
  verifyToken,
  isAdmin,
  isSuperAdmin,
};
