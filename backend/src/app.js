'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');

const config = require('./config');
const swaggerSpec = require('./swagger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRouter = require('./routes/auth');
const reportsRouter = require('./routes/reports');
const adminRouter = require('./routes/admin');
const filesRouter = require('./routes/files');

function createApp() {
  const app = express();

  // Trust proxy for correct client IPs behind reverse proxies (rate limiting).
  app.set('trust proxy', 1);

  // Security headers (Helmet ~ FastAPI's custom headers middleware)
  // crossOriginResourcePolicy is relaxed so uploaded images/videos load in the browser.
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );
  app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // CORS - permissive to match the FastAPI setup (allow_origin_regex=".*")
  app.use(
    cors({
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Range'],
      exposedHeaders: ['Content-Range', 'Accept-Ranges', 'Content-Length'],
    })
  );

  // Body parsers
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Request logging
  app.use(morgan('dev'));

  // API documentation
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get('/openapi.json', (_req, res) => res.json(swaggerSpec));

  // Health / root
  app.get('/health', (_req, res) => res.json({ status: 'healthy', version: '1.0.0' }));
  app.get('/', (_req, res) =>
    res.json({
      message: 'Crime Reporting & Control System API',
      version: '1.0.0',
      docs: '/docs',
    })
  );

  // API routes (paths match the original FastAPI routers exactly)
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/reports', reportsRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/files', filesRouter);

  // 404 and central error handler (must be last)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
