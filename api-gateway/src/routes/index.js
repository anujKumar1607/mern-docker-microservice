const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const serviceRegistry = require('../services/serviceRegistry');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'api-gateway',
    timestamp: new Date().toISOString()
  });
});

// Service status endpoint
router.get('/services/status', async (req, res) => {
  const status = await serviceRegistry.checkAllServices();
  res.json({
    success: true,
    services: status
  });
});

// Proxy setup function
const setupProxy = (serviceName) => {
  const service = serviceRegistry.getService(serviceName);
  if (!service) {
    throw new Error(`Service ${serviceName} not found`);
  }

  const routes = serviceRegistry.getServiceRoutes(serviceName);
  
  // Create proxy middleware for each route
  Object.keys(routes).forEach(route => {
    const proxyPath = route;
    const targetPath = routes[route];
    
    router.use(proxyPath, authenticate, (req, res, next) => {
      // Attach service name for logging
      req.service = serviceName;
      next();
    }, createProxyMiddleware({
      target: service.url,
      changeOrigin: true,
      pathRewrite: {
        [`^${proxyPath}`]: targetPath
      },
      onProxyReq: (proxyReq, req, res) => {
        // Forward original headers
        if (req.headers.authorization) {
          proxyReq.setHeader('Authorization', req.headers.authorization);
        }
        if (req.headers['x-request-id']) {
          proxyReq.setHeader('X-Request-Id', req.headers['x-request-id']);
        }
        proxyReq.setHeader('X-Forwarded-For', req.ip);
        proxyReq.setHeader('X-Forwarded-Proto', req.protocol);
        proxyReq.setHeader('X-Forwarded-Host', req.get('host'));
      },
      onProxyRes: (proxyRes, req, res) => {
        // Add service response time header
        proxyRes.headers['X-Service'] = serviceName;
      },
      onError: (err, req, res) => {
        console.error(`❌ Proxy error for ${serviceName}:`, err);
        res.status(503).json({
          success: false,
          message: `Service ${serviceName} unavailable`,
          service: serviceName
        });
      }
    }));
  });
};

// Setup all services
try {
  setupProxy('user');
  setupProxy('restaurant');
  setupProxy('order');
  setupProxy('driver');
  console.log('✅ All services registered successfully');
} catch (error) {
  console.error('❌ Service registration failed:', error.message);
}

module.exports = router;