const validator = require('validator');
const User = require('../models/User');

const userValidators = {
  // Validate create user input
  validateCreateUser: async (req, res, next) => {
    const errors = [];
    const { name, email, password, phone } = req.body;

    // Name validation
    if (!name || name.trim().length < 2) {
      errors.push('Name must be at least 2 characters');
    }

    // Email validation
    if (!email || !validator.isEmail(email)) {
      errors.push('Please provide a valid email address');
    } else {
      // Check if email already exists
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        errors.push('Email is already registered');
      }
    }

    // Password validation
    if (!password || password.length < 8) {
      errors.push('Password must be at least 8 characters');
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      errors.push('Password must contain at least one uppercase letter, one lowercase letter, and one number');
    }

    // Phone validation (optional)
    if (phone && !/^\+?[\d\s\-\(\)]{10,}$/.test(phone)) {
      errors.push('Please provide a valid phone number');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    next();
  },

  // Validate update user input
  validateUpdateUser: async (req, res, next) => {
    const errors = [];
    const { name, email, phone } = req.body;
    const userId = req.params.id;

    // Name validation
    if (name && name.trim().length < 2) {
      errors.push('Name must be at least 2 characters');
    }


    // Email validation
    if (email) {
      if (!validator.isEmail(email)) {
        errors.push('Please provide a valid email address');
      } else {
        // Check if email already exists for another user
        const existingUser = await User.findOne({ 
          email: email.toLowerCase(),
          _id: { $ne: userId }
        });
        if (existingUser) {
          errors.push('Email is already registered by another user');
        }
      }
    }

    // Phone validation (optional)
    if (phone && !/^\+?[\d\s\-\(\)]{10,}$/.test(phone)) {
      errors.push('Please provide a valid phone number');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    next();
  },

  // Validate user ID parameter
  validateUserId: (req, res, next) => {
    const { id } = req.params;
    
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format'
      });
    }
    
    next();
  },

  // Validate query parameters for listing users
  validateListUsers: (req, res, next) => {
    const { page, limit, sortBy, order } = req.query;
    
    if (page && (isNaN(page) || page < 1)) {
      return res.status(400).json({
        success: false,
        message: 'Page must be a positive number'
      });
    }
    
    if (limit && (isNaN(limit) || limit < 1 || limit > 100)) {
      return res.status(400).json({
        success: false,
        message: 'Limit must be between 1 and 100'
      });
    }
    
    next();
  }
};

module.exports = userValidators;