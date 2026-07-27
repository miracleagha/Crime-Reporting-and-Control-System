'use strict';

const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const { getCurrentUser } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  userSignupSchema,
  userLoginSchema,
  userUpdateSchema,
} = require('../schemas/userSchemas');
const { signupUser, loginUser } = require('../services/authService');
const { userToResponse } = require('../utils/serializers');
const { sendWelcomeEmail } = require('../utils/email');

const router = express.Router();

/**
 * @swagger
 * /api/v1/auth/signup:
 *   post:
 *     tags: [Authentication]
 *     summary: Register a new user
 */
router.post(
  '/signup',
  authLimiter,
  validateBody(userSignupSchema),
  asyncHandler(async (req, res) => {
    const result = await signupUser(req.body);
    // Fire-and-forget welcome email
    sendWelcomeEmail({ userEmail: req.body.email, userName: req.body.full_name }).catch(() => {});
    res.status(201).json(result);
  })
);

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     tags: [Authentication]
 *     summary: Authenticate and receive a JWT token
 */
router.post(
  '/login',
  authLimiter,
  validateBody(userLoginSchema),
  asyncHandler(async (req, res) => {
    const result = await loginUser(req.body);
    res.json(result);
  })
);

/**
 * @swagger
 * /api/v1/auth/me:
 *   get:
 *     tags: [Authentication]
 *     summary: Get current authenticated user's profile
 *     security: [{ bearerAuth: [] }]
 */
router.get(
  '/me',
  getCurrentUser,
  asyncHandler(async (req, res) => {
    res.json(userToResponse(req.user));
  })
);

/**
 * @swagger
 * /api/v1/auth/me:
 *   put:
 *     tags: [Authentication]
 *     summary: Update current user's profile
 *     security: [{ bearerAuth: [] }]
 */
router.put(
  '/me',
  getCurrentUser,
  validateBody(userUpdateSchema),
  asyncHandler(async (req, res) => {
    const user = req.user;
    const data = req.body;
    if (data.full_name !== undefined) user.full_name = data.full_name;
    if (data.phone_number !== undefined) user.phone_number = data.phone_number;
    if (data.department !== undefined) user.department = data.department;
    await user.save();
    res.json(userToResponse(user));
  })
);

module.exports = router;
