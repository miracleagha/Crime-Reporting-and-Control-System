'use strict';

/**
 * Zod validation middleware factory. Validates req.body against the given
 * schema and replaces it with the parsed/coerced result on success.
 * Returns 422 with an errors[] array on failure, matching FastAPI-style responses.
 */
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body || {});
    if (!result.success) {
      const errors = result.error.issues.map((i) => ({
        loc: i.path,
        msg: i.message,
        type: i.code,
      }));
      return res.status(422).json({ detail: errors });
    }
    req.body = result.data;
    next();
  };
}

module.exports = { validateBody };
