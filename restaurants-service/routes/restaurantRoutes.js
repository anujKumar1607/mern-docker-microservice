const express = require('express');
const {
  getRestaurants,
  getRestaurant,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  uploadRestaurantImage,
  searchRestaurants
} = require('../controllers/restaurantController');

const router = express.Router();

// Public routes
router.route('/')
  .get(getRestaurants)
  .post(createRestaurant);

router.route('/search')
  .get(searchRestaurants);

router.route('/:id')
  .get(getRestaurant)
  .put(updateRestaurant)
  .delete(deleteRestaurant);

router.route('/:id/image')
  .post(uploadRestaurantImage);

module.exports = router;