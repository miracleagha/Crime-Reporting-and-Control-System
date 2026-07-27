'use strict';

const swaggerJSDoc = require('swagger-jsdoc');
const path = require('path');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Crime Reporting & Control System API',
      version: '1.0.0',
      description:
        'A comprehensive API for reporting crimes, tracking report status, ' +
        'and managing crime control measures. Supports file uploads, ' +
        'email notifications, and role-based access control.',
    },
    servers: [{ url: '/' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: [path.join(__dirname, 'routes', '*.js')],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
