const { createMigrationRouter } = require('./migration.cjs');
const { createSystemRouter } = require('./system.cjs');
const { createEventsRouter } = require('./events.cjs');
const { createSitemapRouter } = require('./sitemap.cjs');
const { createApiRouter } = require('./api.cjs');
const { createCheckoutRouter } = require('./checkout.cjs');
const { createAdminRouter } = require('./admin.cjs');
const { createAuthRouter, createPublicAuthRouter } = require('./auth.cjs');
const { createOrganizerRouter } = require('./organizer.cjs');
const { createHostPanelRouter } = require('./hostPanel.cjs');
const { createProductsRouter } = require('./products.cjs');
const { createCourierRouter } = require('./courier.cjs');
const { createCypherRouter } = require('./cypher.cjs');

function registerRoutes(app) {
  app.use(createSystemRouter());
  app.use(createCypherRouter());
  app.use(createEventsRouter());
  app.use(createSitemapRouter());
  app.use('/api/v1', createApiRouter());
  app.use('/api/v1/products', createProductsRouter());
  app.use(createCheckoutRouter());
  app.use('/ucc', createAdminRouter());
  app.use(createPublicAuthRouter());
  app.use('/organizer', createOrganizerRouter());
  app.use('/courier', createCourierRouter());
  app.use('/h', createHostPanelRouter());
  app.use(createMigrationRouter());
}

module.exports = {
  registerRoutes,
};
