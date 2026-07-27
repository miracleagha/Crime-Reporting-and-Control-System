'use strict';

const mongoose = require('mongoose');
const config = require('../config');

/**
 * Connect to MongoDB and initialize the connection.
 */
async function connectDB() {
  mongoose.set('strictQuery', true);

  await mongoose.connect(config.MONGODB_URL, {
    dbName: config.DB_NAME,
    serverSelectionTimeoutMS: 15000,
  });

  console.log(`MongoDB connected: ${config.DB_NAME}`);
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
