const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const restaurantRoutes = require('./routes/restaurantRoutes.js');
const database = require('./config/database.js');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5003;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`📝 ${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/api', restaurantRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'restaurant-service',
    database: database.isConnectedToDb() ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'Restaurant Service',
    version: '1.0.0',
    endpoints: {
      restaurants: {
        create: 'POST /api/restaurants',
        list: 'GET /api/restaurants',
        get: 'GET /api/restaurants/:id',
        update: 'PUT /api/restaurants/:id',
        delete: 'DELETE /api/restaurants/:id'
      },
      branches: {
        create: 'POST /api/restaurants/:restaurantId/branches',
        list: 'GET /api/restaurants/:restaurantId/branches',
        get: 'GET /api/branches/:id',
        update: 'PUT /api/branches/:id',
        delete: 'DELETE /api/branches/:id',
        promote: 'PUT /api/branches/:id/promote'
      },
      staff: {
        create: 'POST /api/branches/:branchId/staff',
        list: 'GET /api/branches/:branchId/staff',
        update: 'PUT /api/staff/:id',
        delete: 'DELETE /api/staff/:id'
      }
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.url}`
  });
});

// Start server
const startServer = async () => {
  try {
    await database.connect();
    
    app.listen(PORT, () => {
      console.log(`🚀 Restaurant service running on port ${PORT}`);
      console.log(`📍 API URL: http://localhost:${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await database.disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await database.disconnect();
  process.exit(0);
});

startServer();

module.exports = app;