'use strict';

require('dotenv').config();

const config = {
  MONGODB_URL: process.env.MONGODB_URL || 'mongodb://localhost:27017/crime_reporting_db',
  DB_NAME: process.env.DB_NAME || 'crime_reporting_db',
  SECRET_KEY: process.env.SECRET_KEY || 'your-jwt-secret-change-in-production',
  ALGORITHM: process.env.ALGORITHM || 'HS256',
  ACCESS_TOKEN_EXPIRE_MINUTES: parseInt(process.env.ACCESS_TOKEN_EXPIRE_MINUTES || '60', 10),
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@school.edu',
  ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH || '',
  ADMIN_ROLE: process.env.ADMIN_ROLE || 'admin',
  // Gmail SMTP credentials
  GMAIL_USER: process.env.GMAIL_USER || '',
  GMAIL_APP_PASSWORD: process.env.GMAIL_APP_PASSWORD || '',
  EMAIL_FROM_NAME: process.env.EMAIL_FROM_NAME || 'Crime Reporting System',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  MAX_UPLOAD_SIZE: parseInt(process.env.MAX_UPLOAD_SIZE || '52428800', 10), // 50MB
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
  PORT: parseInt(process.env.PORT || '8000', 10),
};

module.exports = config;
