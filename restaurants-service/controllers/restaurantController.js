const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../middleware/asyncHandler');
const { publishRestaurantCreated, publishRestaurantDeleted } = require('../producers/restaurantProducers');

// @desc    Get all restaurants
// @route   GET /api/v1/restaurants
// @access  Public
const getRestaurants = asyncHandler(async (req, res, next) => {
  // Filtering
  const filter = {};
  if (req.query.name) {
    filter.name = { $regex: req.query.name, $options: 'i' };
  }
  if (req.query.location) {
    filter.location = { $regex: req.query.location, $options: 'i' };
  }
  if (req.query.priceTier) {
    filter.priceTier = req.query.priceTier;
  }
  if (req.query.cuisineType) {
    filter.cuisineType = { $in: req.query.cuisineType.split(',') };
  }
  if (req.query.isActive !== undefined) {
    filter.isActive = req.query.isActive === 'true';
  }

  // Sorting
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortBy]: sortOrder };

  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  // Execute query
  const [restaurants, total] = await Promise.all([
    Restaurant.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit),
     //.populate('branches'),
    Restaurant.countDocuments(filter)
  ]);

  // Pagination result
  const pagination = {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit)
  };

  if (page * limit < total) {
    pagination.next = page + 1;
  }
  if (skip > 0) {
    pagination.prev = page - 1;
  }

  res.status(200).json({
    success: true,
    count: restaurants.length,
    pagination,
    data: restaurants
  });
});

// @desc    Get single restaurant
// @route   GET /api/v1/restaurants/:id
// @access  Public
const getRestaurant = asyncHandler(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id).populate('branches');

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      error: 'Restaurant not found'
    });
  }

  res.status(200).json({
    success: true,
    data: restaurant
  });
});

// @desc    Create new restaurant
// @route   POST /api/v1/restaurants
// @access  Private (will add auth later)
const createRestaurant = asyncHandler(async (req, res, next) => {
  // Publish restaurant created event and wait for user creation
  // const userResponse = await publishRestaurantCreated({
  //   name: req.body.name,
  //   email: req.body.contactEmail,
  //   phone: req.body.contactPhone,
  //   pass: "12345678",
  //   role: "owner"
  // });

  // Check if user creation was successful
  // if (!userResponse || !userResponse.success) {
  //   return res.status(400).json({
  //     success: false,
  //     error: userResponse?.error || 'Failed to create owner user'
  //   });
  // }

  // Create restaurant only after user is created
  let restaurant;
  try {
    restaurant = await Restaurant.create({
      ...req.body,
      //ownerId: userResponse.userId // Associate restaurant with created user
    });
  } catch (restaurantError) {
    // If restaurant creation fails, delete the user that was created
    console.error('Restaurant creation failed, cleaning up user:', restaurantError);
    
    // try {
    //   await publishRestaurantDeleted({
    //     email: req.body.contactEmail,
    //     hardDelete: true // Hard delete the user since restaurant creation failed
    //   });
    //   console.log('User cleanup completed after restaurant creation failure');
    // } catch (deleteError) {
    //   console.error('Failed to cleanup user after restaurant creation failure:', deleteError);
    // }
    
    // Return error response
    return res.status(500).json({
      success: false,
      error: 'Failed to create restaurant, user has been cleaned up',
      details: restaurantError.message
    });
  }

  res.status(201).json({
    success: true,
    data: restaurant,
    message: 'Restaurant and owner user created successfully'
  });
});

// @desc    Update restaurant
// @route   PUT /api/v1/restaurants/:id
// @access  Private
const updateRestaurant = asyncHandler(async (req, res, next) => {
  let restaurant = await Restaurant.findById(req.params.id);

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      error: 'Restaurant not found'
    });
  }

  restaurant = await Restaurant.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true
    }
  );

  res.status(200).json({
    success: true,
    data: restaurant
  });
});

// @desc    Delete restaurant
// @route   DELETE /api/v1/restaurants/:id
// @access  Private
const deleteRestaurant = asyncHandler(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id);

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      error: 'Restaurant not found'
    });
  }

  // Soft delete (set isActive to false)
  if (req.query.hardDelete !== 'true') {
    restaurant.isActive = false;
    await restaurant.save();
    
    return res.status(200).json({
      success: true,
      data: {},
      message: 'Restaurant soft deleted (marked as inactive)'
    });
  }

  // Hard delete
  await restaurant.deleteOne();

  res.status(200).json({
    success: true,
    data: {},
    message: 'Restaurant permanently deleted'
  });
});

// @desc    Upload restaurant image
// @route   POST /api/v1/restaurants/:id/image
// @access  Private
const uploadRestaurantImage = asyncHandler(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id);

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      error: 'Restaurant not found'
    });
  }

  // For now, we'll accept image URL
  // In production, you'd upload to S3/Cloudinary
  if (!req.body.imageUrl) {
    return res.status(400).json({
      success: false,
      error: 'Please provide imageUrl'
    });
  }

  restaurant.image = req.body.imageUrl;
  await restaurant.save();

  res.status(200).json({
    success: true,
    data: restaurant
  });
});

// @desc    Search restaurants
// @route   GET /api/v1/restaurants/search
// @access  Public
const searchRestaurants = asyncHandler(async (req, res, next) => {
  const { query } = req.query;

  if (!query) {
    return res.status(400).json({
      success: false,
      error: 'Please provide search query'
    });
  }

  const restaurants = await Restaurant.find({
    $or: [
      { name: { $regex: query, $options: 'i' } },
      { location: { $regex: query, $options: 'i' } },
      { description: { $regex: query, $options: 'i' } },
      { cuisineType: { $in: [new RegExp(query, 'i')] } }
    ],
    isActive: true
  }).limit(20);

  res.status(200).json({
    success: true,
    count: restaurants.length,
    data: restaurants
  });
});

module.exports = {
  getRestaurants,
  getRestaurant,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  uploadRestaurantImage,
  searchRestaurants
};