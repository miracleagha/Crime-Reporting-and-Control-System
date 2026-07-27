'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');

// bcrypt has a 72-byte input limit; truncate to match the original Python behaviour.
const BCRYPT_MAX_BYTES = 72;

function truncatePassword(password) {
  const buf = Buffer.from(password, 'utf-8');
  return buf.length <= BCRYPT_MAX_BYTES
    ? password
    : buf.slice(0, BCRYPT_MAX_BYTES).toString('utf-8');
}

async function hashPassword(password) {
  return bcrypt.hash(truncatePassword(password), 12);
}

async function verifyPassword(plain, hashed) {
  if (!plain || !hashed) return false;
  try {
    return await bcrypt.compare(truncatePassword(plain), hashed);
  } catch (_err) {
    return false;
  }
}

function createAccessToken(payload, expiresInMinutes) {
  const minutes = expiresInMinutes || config.ACCESS_TOKEN_EXPIRE_MINUTES;
  return jwt.sign(payload, config.SECRET_KEY, {
    algorithm: config.ALGORITHM,
    expiresIn: `${minutes}m`,
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, config.SECRET_KEY, { algorithms: [config.ALGORITHM] });
}

module.exports = {
  hashPassword,
  verifyPassword,
  createAccessToken,
  verifyAccessToken,
};
