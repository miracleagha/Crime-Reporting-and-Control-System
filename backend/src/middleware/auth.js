'use strict';

const mongoose = require('mongoose');
const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');

function unauthorized(res, detail = 'Could not validate credentials') {
  return res.status(401).set('WWW-Authenticate', 'Bearer').json({ detail });
}

/**
 * Extract a bearer token from the Authorization header.
 */
function tokenFromHeader(req) {
  const auth = req.headers.authorization || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

async function loadUserFromToken(token) {
  const payload = verifyAccessToken(token);
  const userId = payload.sub;
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error('Invalid token subject');
  }
  const user = await User.findById(userId);
  if (!user || !user.is_active) {
    throw new Error('User not found or inactive');
  }
  return user;
}

/**
 * Authenticate via Authorization header only. Used for JSON API routes.
 */
async function getCurrentUser(req, res, next) {
  try {
    const token = tokenFromHeader(req);
    if (!token) return unauthorized(res);
    req.user = await loadUserFromToken(token);
    next();
  } catch (_err) {
    return unauthorized(res);
  }
}

/**
 * Authenticate via Authorization header OR ?token= query param.
 * Used for endpoints that browsers fetch directly (img/video src).
 */
async function getCurrentUserFromToken(req, res, next) {
  try {
    let token = tokenFromHeader(req);
    if (!token && typeof req.query.token === 'string') {
      token = req.query.token;
    }
    if (!token) return unauthorized(res);
    req.user = await loadUserFromToken(token);
    next();
  } catch (_err) {
    return unauthorized(res);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user) return unauthorized(res);
  if (req.user.role !== 'admin') {
    return res.status(403).json({ detail: 'Admin access required' });
  }
  next();
}

module.exports = {
  getCurrentUser,
  getCurrentUserFromToken,
  requireAdmin,
};
