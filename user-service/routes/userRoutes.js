const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const validators = require('../utils/validator');

// GET /api/users - Get all users
router.get('/', validators.validateListUsers, userController.getAllUsers);

// GET /api/users/:id - Get single user
router.get('/:id', validators.validateUserId, userController.getUserById);

// POST /api/users - Create new user
router.post('/', validators.validateCreateUser, userController.createUser);

// PUT /api/users/:id - Update user
router.put('/:id', 
  validators.validateUserId, 
  validators.validateUpdateUser, 
  userController.updateUser
);

// DELETE /api/users/:id - Soft delete user
router.delete('/:id', validators.validateUserId, userController.deleteUser);

// DELETE /api/users/:id/permanent - Permanent delete
router.delete('/:id/permanent', validators.validateUserId, userController.permanentDeleteUser);

// PATCH /api/users/:id/password - Change password
router.patch('/:id/password', validators.validateUserId, userController.changePassword);

module.exports = router;