'use strict';

const { z } = require('zod');

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password too long')
  .refine((v) => /[A-Z]/.test(v), 'Password must contain at least one uppercase letter')
  .refine((v) => /\d/.test(v), 'Password must contain at least one number');

const userSignupSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase(),
  full_name: z.string().min(2, 'Full name too short').max(100, 'Full name too long'),
  password: passwordRule,
  phone_number: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
});

const userLoginSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const userUpdateSchema = z.object({
  full_name: z.string().min(2).max(100).optional(),
  phone_number: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
});

module.exports = {
  userSignupSchema,
  userLoginSchema,
  userUpdateSchema,
};
