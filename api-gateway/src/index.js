const express = require('express');
const cors = require('cors');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Service URLs
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:5001';
const RESTAURANT_SERVICE_URL = process.env.RESTAURANT_SERVICE_URL || 'http://restaurant-service:5003';

console.log(`🔗 User Service: ${USER_SERVICE_URL}`);

// Middleware
const corsOptions = {
  origin: [
    'http://localhost:5000',    // React dev server
    'http://localhost:3000',    // Gateway itself
    'https://yourdomain.com'    // Production
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));
app.use(express.json());

// Logging
app.use((req, res, next) => {
  console.log(`📝 ${req.method} ${req.url}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'api-gateway',
    timestamp: new Date().toISOString()
  });
});

// =============================================
// MANUAL PROXY - Full control over the request
// =============================================
app.all('/api/auth/*', async (req, res) => {
  try {
    // Get the full original URL path
    // Example: /api/auth/login
    const originalUrl = req.originalUrl;
    
    // Construct target URL - preserve the full path
    const targetUrl = `${USER_SERVICE_URL}${originalUrl}`;
    
    console.log(`🔄 ${req.method} ${originalUrl} -> ${targetUrl}`);
    
    const response = await axios({
      method: req.method,
      url: targetUrl,
      data: req.body,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': req.headers.authorization || '',
        'Accept': 'application/json'
      },
      timeout: 30000
    });
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Proxy Error:', error.message);
    
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else if (error.code === 'ECONNREFUSED') {
      res.status(503).json({
        success: false,
        message: 'User service is not running'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Proxy error',
        error: error.message
      });
    }
  }
});

// Handle exact /api/auth
app.all('/api/auth', async (req, res) => {
  try {
    const targetUrl = `${USER_SERVICE_URL}/api/auth`;
    console.log(`🔄 ${req.method} ${req.url} -> ${targetUrl}`);
    
    const response = await axios({
      method: req.method,
      url: targetUrl,
      data: req.body,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': req.headers.authorization || '',
        'Accept': 'application/json'
      },
      timeout: 30000
    });
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Proxy Error:', error.message);
    res.status(503).json({
      success: false,
      message: 'User service unavailable'
    });
  }
});

// =============================================
// RESTAURANT SERVICE PROXY - FIXED
// =============================================

// Handle routes like /api/restaurants/create, /api/restaurants/list, etc.
app.all('/api/restaurants/*', async (req, res) => {
  try {
    const originalUrl = req.originalUrl;
    const targetUrl = `${RESTAURANT_SERVICE_URL}${originalUrl}`;
    
    console.log(`🔄 ${req.method} ${originalUrl} -> ${targetUrl}`);
    
    const response = await axios({
      method: req.method,
      url: targetUrl,
      data: req.body,
      params: req.query, // IMPORTANT: Pass query parameters
      headers: {
        'Content-Type': 'application/json',
        'Authorization': req.headers.authorization || '',
        'Accept': 'application/json'
      },
      timeout: 30000
    });
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Restaurant Proxy Error:', error.message);
    
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else if (error.code === 'ECONNREFUSED') {
      res.status(503).json({
        success: false,
        message: 'Restaurant service is not running on port 5003'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Proxy error',
        error: error.message
      });
    }
  }
});

// Handle exact /api/restaurants (without trailing slash)
app.all('/api/restaurants', async (req, res) => {
  try {
    // FIXED: Use RESTAURANT_SERVICE_URL, not USER_SERVICE_URL
    const targetUrl = `${RESTAURANT_SERVICE_URL}/api/restaurants`;
    console.log(`🔄 ${req.method} ${req.url} -> ${targetUrl}`);
    
    const response = await axios({
      method: req.method,
      url: targetUrl,
      data: req.body,
      params: req.query, // IMPORTANT: Pass query parameters
      headers: {
        'Content-Type': 'application/json',
        'Authorization': req.headers.authorization || '',
        'Accept': 'application/json'
      },
      timeout: 30000
    });
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Restaurant Proxy Error:', error.message);
    
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else if (error.code === 'ECONNREFUSED') {
      res.status(503).json({
        success: false,
        message: 'Restaurant service is not running on port 5003'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Proxy error',
        error: error.message
      });
    }
  }
});

// =============================================
// RESTAURANT SERVICE PROXY - FIXED
// =============================================

// Handle routes like /api/branches, /api/branches, etc.
app.all('/api/branches/*', async (req, res) => {
  try {
    const originalUrl = req.originalUrl;
    const targetUrl = `${RESTAURANT_SERVICE_URL}${originalUrl}`;
    
    console.log(`🔄 ${req.method} ${originalUrl} -> ${targetUrl}`);
    
    const response = await axios({
      method: req.method,
      url: targetUrl,
      data: req.body,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': req.headers.authorization || '',
        'Accept': 'application/json'
      },
      timeout: 30000
    });
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Restaurant Branch Proxy Error:', error.message);
    
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else if (error.code === 'ECONNREFUSED') {
      res.status(503).json({
        success: false,
        message: 'Restaurant Branch service is not running on port 5003'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Proxy error',
        error: error.message
      });
    }
  }
});

// Handle exact /api/branches (without trailing slash)
app.all('/api/branches', async (req, res) => {
  try {
    // FIXED: Use RESTAURANT_SERVICE_URL, not USER_SERVICE_URL
    const targetUrl = `${RESTAURANT_SERVICE_URL}/api/branches`;
    console.log(`🔄 ${req.method} ${req.url} -> ${targetUrl}`);
    
    const response = await axios({
      method: req.method,
      url: targetUrl,
      data: req.body,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': req.headers.authorization || '',
        'Accept': 'application/json'
      },
      timeout: 30000
    });
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Restaurant Branch Proxy Error:', error.message);
    
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else if (error.code === 'ECONNREFUSED') {
      res.status(503).json({
        success: false,
        message: 'Restaurant service is not running on port 5003'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Proxy error',
        error: error.message
      });
    }
  }
});


// Root
app.get('/', (req, res) => {
  res.json({
    service: 'API Gateway',
    version: '1.0.0',
    endpoints: {
      auth: {
        login: 'POST http://localhost:3000/api/auth/login',
        register: 'POST http://localhost:3000/api/auth/register'
      },
      health: 'GET http://localhost:3000/health'
    }
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
  console.log(`📍 URL: http://localhost:${PORT}`);
  console.log(`🔗 User Service: ${USER_SERVICE_URL}`);
  console.log(`🔗 Restaurant Service: ${RESTAURANT_SERVICE_URL}`);
});