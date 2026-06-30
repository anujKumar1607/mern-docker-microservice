const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const { connectToRabbitMQ } = require('./producers/restaurantProducers');

// Load env vars
dotenv.config();

// Connect to database
connectDB();
//connectToRabbitMQ();

// Route files
const restaurantRoutes = require('./routes/restaurantRoutes');

const app = express();

// Body parser
app.use(express.json());

// Enable CORS
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));

// Mount routers
app.use(`${process.env.API_PREFIX}/restaurants`, restaurantRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Restaurant Service is running',
    timestamp: new Date().toISOString()
  });
});

// Error handler middleware
app.use(errorHandler);

const PORT = process.env.PORT || 3002;

const server = app.listen(PORT, () => {
  console.log(`✅ Restaurant Service running on port ${PORT}`);
  console.log(`📚 API Documentation:`);
  console.log(`   GET  ${process.env.API_PREFIX}/restaurants`);
  console.log(`   POST ${process.env.API_PREFIX}/restaurants`);
  console.log(`   GET  ${process.env.API_PREFIX}/restaurants/:id`);
  console.log(`   PUT  ${process.env.API_PREFIX}/restaurants/:id`);
  console.log(`   DEL  ${process.env.API_PREFIX}/restaurants/:id`);
  console.log(`   GET  ${process.env.API_PREFIX}/restaurants/search?query=`);
  console.log(`   POST ${process.env.API_PREFIX}/restaurants/:id/image`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`❌ Unhandled Rejection: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});

module.exports = app;