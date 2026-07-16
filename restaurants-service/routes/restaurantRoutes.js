const express = require('express');
const {
  createRestaurant,
  getRestaurants,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant,
  createBranch,
  getAllBranches,
  getBranches,
  getBranchById,
  updateBranch,
  deleteBranch,
  promoteToMaster,
  addStaff,
  getStaff,
  updateStaff,
  deleteStaff
} = require('../controllers/restaurantController.js');
const { authMiddleware } = require('../middleware/auth.js');

const router = express.Router();

// ==================== RESTAURANT ROUTES ====================
router.post('/restaurants', authMiddleware, createRestaurant);
router.get('/restaurants', authMiddleware, getRestaurants);
router.get('/restaurants/:id', authMiddleware, getRestaurantById);
router.put('/restaurants/:id', authMiddleware, updateRestaurant);
router.delete('/restaurants/:id', authMiddleware, deleteRestaurant);

// ==================== BRANCH ROUTES ====================
router.post('/restaurants/:restaurantId/branches', authMiddleware, createBranch);
router.get('/branches', authMiddleware, getAllBranches);
router.get('/restaurants/:restaurantId/branches', authMiddleware, getBranches);
router.get('/branches/:id', authMiddleware, getBranchById);
router.put('/branches/:id', authMiddleware, updateBranch);
router.delete('/branches/:id', authMiddleware, deleteBranch);
router.put('/branches/:id/promote', authMiddleware, promoteToMaster);

// ==================== STAFF ROUTES ====================
router.post('/branches/:branchId/staff', authMiddleware, addStaff);
router.get('/branches/:branchId/staff', authMiddleware, getStaff);
router.put('/staff/:id', authMiddleware, updateStaff);
router.delete('/staff/:id', authMiddleware, deleteStaff);

module.exports = router;