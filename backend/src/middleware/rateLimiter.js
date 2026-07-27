'use strict';

const rateLimit = require('express-rate-limit');

/**
 * 5 requests / minute per IP - applied to /signup and /login.
 */
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { detail: 'Rate limit exceeded: 5 requests per minute' },
});

module.exports = { authLimiter };
