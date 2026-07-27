'use strict';

/**
 * 404 handler for unmatched routes.
 */
function notFoundHandler(req, res, _next) {
  res.status(404).json({ detail: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler. Recognizes:
 *  - err.status + err.message (HTTP-friendly errors)
 *  - Mongoose validation / cast errors
 *  - Anything else → 500
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  if (res.headersSent) return;

  // Multer errors
  if (err && err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ detail: 'File exceeds allowed size' });
    }
    return res.status(400).json({ detail: err.message });
  }

  // Explicit HTTP errors thrown by handlers
  if (err && err.status && Number.isInteger(err.status)) {
    return res.status(err.status).json({ detail: err.message || 'Error' });
  }

  // Mongoose validation errors
  if (err && err.name === 'ValidationError') {
    return res.status(422).json({ detail: err.message });
  }

  // Mongoose cast errors (bad ObjectId etc.)
  if (err && err.name === 'CastError') {
    return res.status(400).json({ detail: `Invalid ${err.path}: ${err.value}` });
  }

  console.error('[error]', err);
  return res.status(500).json({ detail: 'Internal server error' });
}

/**
 * Async handler wrapper — forwards rejected promises to the error middleware.
 */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { notFoundHandler, errorHandler, asyncHandler };
