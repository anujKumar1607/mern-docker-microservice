const errorHandler = (err, req, res, next) => {
  console.error('❌ Error:', err);

  // Determine status code
  const statusCode = err.status || err.statusCode || 500;
  
  // Determine error message
  let message = err.message || 'Internal server error';
  
  // Specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.errors
    });
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized access'
    });
  }

  if (err.name === 'ForbiddenError') {
    return res.status(403).json({
      success: false,
      message: 'Access forbidden'
    });
  }

  if (err.code === 'ECONNREFUSED' || err.code === 'ECONNABORTED') {
    return res.status(503).json({
      success: false,
      message: 'Service temporarily unavailable'
    });
  }

  // Service specific errors
  if (err.response) {
    // Forward error from downstream service
    return res.status(err.response.status || 500).json({
      success: false,
      message: err.response.data?.message || 'Downstream service error',
      service: req.service
    });
  }

  // Default error response
  res.status(statusCode).json({
    success: false,
    message: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

// 404 handler
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.url} not found`
  });
};

module.exports = {
  errorHandler,
  notFoundHandler
};