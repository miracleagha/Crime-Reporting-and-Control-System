'use strict';

const User = require('../models/User');
const { hashPassword, verifyPassword, createAccessToken } = require('../utils/jwt');
const { userToResponse } = require('../utils/serializers');

async function signupUser(data) {
  const existing = await User.findOne({ email: data.email });
  if (existing) {
    const err = new Error('Email already registered');
    err.status = 400;
    throw err;
  }

  const hashed = await hashPassword(data.password);
  const user = await User.create({
    email: data.email,
    full_name: data.full_name,
    hashed_password: hashed,
    role: 'user',
    phone_number: data.phone_number || null,
    department: data.department || null,
  });

  const token = createAccessToken({ sub: String(user._id) });
  return {
    access_token: token,
    token_type: 'bearer',
    user: userToResponse(user),
  };
}

async function loginUser(data) {
  const user = await User.findOne({ email: data.email });
  if (!user || !(await verifyPassword(data.password, user.hashed_password))) {
    const err = new Error('Incorrect email or password');
    err.status = 401;
    throw err;
  }

  if (!user.is_active) {
    const err = new Error('Account is deactivated');
    err.status = 403;
    throw err;
  }

  const token = createAccessToken({ sub: String(user._id) });
  return {
    access_token: token,
    token_type: 'bearer',
    user: userToResponse(user),
  };
}

module.exports = { signupUser, loginUser };
