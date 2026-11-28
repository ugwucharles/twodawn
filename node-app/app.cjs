require('./config/envLoader.cjs');
const express = require('express');
const { attachRequestContext } = require('./middleware/requestContext.cjs');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler.cjs');
const { registerRoutes } = require('./routes/index.cjs');
const { createUpstreamProxy } = require('./services/upstreamProxy.cjs');
const { ensureUsersSchema } = require('./db/ensureUsersSchema.cjs');
const { ensureOrdersSchema } = require('./db/ensureOrdersSchema.cjs');
const { ensureEventsSchema } = require('./db/ensureEventsSchema.cjs');
const { ensureActivityLogsSchema } = require('./db/ensureActivityLogsSchema.cjs');
const { ensureWithdrawalsSchema } = require('./db/ensureWithdrawalsSchema.cjs');
const { ensureProductsSchema } = require('./db/ensureProductsSchema.cjs');

let initializing = false;
async function initializeSchemas() {
  if (initializing) return;
  initializing = true;
  try {
    await ensureUsersSchema();
    await ensureOrdersSchema();
    await ensureEventsSchema();
    await ensureProductsSchema();
    await ensureActivityLogsSchema();
    await ensureWithdrawalsSchema();
    console.log('✅ All schemas ensured successfully');
  } catch (error) {
    console.warn('⚠️ Schema check note:', error.message);
  } finally {
    initializing = false;
  }
}

setTimeout(initializeSchemas, 3000);

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', true);

  app.use(attachRequestContext);

  app.use(express.json({
    limit: '1mb',
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  }));
  app.use(express.urlencoded({ extended: false }));

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowedOrigins = [
      'https://twodawn.com.ng',
      'https://www.twodawn.com.ng',
      'https://twodawn-frontend-real.vercel.app',
      'https://twodawn-frontend.vercel.app',
      'http://localhost:5173',
      'http://localhost:3000'
    ];
    
    if (origin && (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app') || origin.includes('staging') || origin.includes('twodawn.com.ng'))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    } else if (!origin) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  registerRoutes(app);

  // Error handling middleware (must be after routes)
  app.use(notFoundHandler);
  app.use(errorHandler);

  // Legacy Laravel proxy support has been removed. The app now runs entirely on the Node stack.
  // app.use(createUpstreamProxy());

  return app;
}

const app = createApp();

module.exports = app;
module.exports.createApp = createApp;
