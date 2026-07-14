const jwt = require('jsonwebtoken');
const axios = require('axios');
const serviceRegistry = require('../services/serviceRegistry');

// List of public routes that don't require authentication
const publicRoutes = [
  '/api/auth/login',
  '/api/auth/register',
  '/health',
  '/'
];

const authenticate = async (req, res, next) => {
  try {
    // Check if route is public
    if (publicRoutes.some(route => req.path.startsWith(route))) {
      return next();
    }

    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    // Verify token with user service
    const userServiceUrl = serviceRegistry.getServiceUrl('user');
    
    try {
      const response = await axios.get(`${userServiceUrl}/api/auth/profile`, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        timeout: 5000
      });

      if (!response.data.success) {
        return res.status(401).json({
          success: false,
          message: 'Invalid or expired token'
        });
      }

      // Attach user info to request
      req.user = response.data.user;
      req.token = token;
      next();
    } catch (error) {
      console.error('Token validation error:', error.message);
      
      if (error.response?.status === 401) {
        return res.status(401).json({
          success: false,
          message: 'Invalid or expired token'
        });
      }
      
      return res.status(503).json({
        success: false,
        message: 'Authentication service unavailable'
      });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }

    next();
  };
};

const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (req.user.role === 'main_admin') {
      return next();
    }

    if (!req.user.permissions || !req.user.permissions.includes(permission)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }

    next();
  };
};

module.exports = {
  authenticate,
  requireRole,
  requirePermission
};