const express = require('express');
const { 
  register, 
  login, 
  logout, 
  getProfile, 
  updateProfile,
  changePassword,
  refreshToken
} = require('../controllers/authController.js');
const { authMiddleware } = require('../middleware/auth.js');
const { 
  validateRegister, 
  validateLogin, 
  validateProfileUpdate,
  handleValidationErrors 
} = require('../validations/userValidation.js');

const router = express.Router();

// Public routes
router.post('/register', validateRegister, handleValidationErrors, register);
router.post('/login', validateLogin, handleValidationErrors, login);
router.post('/refresh-token', refreshToken);

// Protected routes
router.post('/logout', authMiddleware, logout);
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, validateProfileUpdate, handleValidationErrors, updateProfile);
router.put('/change-password', authMiddleware, changePassword);

module.exports = router;