'use strict';

const fs = require('fs');
const path = require('path');
const { createApp } = require('./app');
const config = require('./config');
const { connectDB, disconnectDB } = require('./db/connect');
const { hashPassword } = require('./utils/jwt');
const User = require('./models/User');

async function bootstrapAdmin() {
  const existing = await User.findOne({ email: config.ADMIN_EMAIL });
  if (existing) return;

  // Prefer a preconfigured bcrypt hash. Fall back to hashing the default password so a fresh
  // deployment still gets a working admin login.
  let hashed = config.ADMIN_PASSWORD_HASH;
  if (!hashed || !hashed.startsWith('$2')) {
    console.warn('[bootstrap] ADMIN_PASSWORD_HASH not set — using default password Admin@Crime2026!');
    hashed = await hashPassword('Admin@Crime2026!');
  }

  await User.create({
    email: config.ADMIN_EMAIL,
    full_name: 'System Administrator',
    hashed_password: hashed,
    role: 'admin',
    is_active: true,
  });
  console.log(`[bootstrap] admin user created: ${config.ADMIN_EMAIL}`);
}

function ensureUploadDirs() {
  const base = path.resolve(config.UPLOAD_DIR);
  fs.mkdirSync(path.join(base, 'reports'), { recursive: true });
}

async function main() {
  ensureUploadDirs();
  await connectDB();
  await bootstrapAdmin();

  const app = createApp();
  const server = app.listen(config.PORT, '0.0.0.0', () => {
    console.log(`API listening on http://0.0.0.0:${config.PORT}`);
    console.log(`Docs: http://localhost:${config.PORT}/docs`);
  });

  // Graceful shutdown
  const shutdown = async (signal) => {
    console.log(`\n[${signal}] shutting down...`);
    server.close(async () => {
      await disconnectDB();
      console.log('Bye.');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
