const Restaurant = require('../models/Restaurant.js');
const Branch = require('../models/Branch.js');
const Staff = require('../models/Staff.js');
// const Order = require('../models/Order.js'); // If you have Order model
const axios = require('axios');

// ==================== RESTAURANT CRUD ====================

// Create Restaurant with Master Branch
const createRestaurant = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      address,
      city,
      state,
      country,
      zipCode,
      coordinates,
      settings,
      masterAdminData
    } = req.body;

    // Check if restaurant exists
    const existingRestaurant = await Restaurant.findOne({ email });
    if (existingRestaurant) {
      return res.status(400).json({ 
        success: false,
        message: 'Restaurant already exists' 
      });
    }

    // Create restaurant
    const restaurant = new Restaurant({
      name,
      email,
      phone,
      address,
      city,
      state,
      country,
      zipCode,
      coordinates,
      settings,
      status: 'active'
    });

    await restaurant.save();

    // Create master branch
    const masterBranch = new Branch({
      restaurantId: restaurant._id,
      name: `${name} - Main Branch`,
      address,
      city,
      state,
      country,
      zipCode,
      phone,
      email,
      coordinates,
      settings,
      isMaster: true,
      status: 'active'
    });

    await masterBranch.save();

    // Update restaurant with master branch ID
    restaurant.masterBranchId = masterBranch._id;
    await restaurant.save();

    // Create master admin user in user service
    let masterAdmin = null;
    if (masterAdminData) {
      try {
        const userResponse = await axios.post(`${process.env.USER_SERVICE_URL}/api/auth/register`, {
          email: masterAdminData.email,
          password: masterAdminData.password,
          name: masterAdminData.name,
          phone: masterAdminData.phone,
          role: 'restaurant_admin',
          type: 'restaurant_admin',
          restaurantId: restaurant._id.toString(),
          branchId: masterBranch._id.toString()
        });

        if (userResponse.data.success) {
          masterAdmin = userResponse.data.user;
          
          // Update restaurant with master admin ID
          restaurant.masterAdminId = masterAdmin._id;
          await restaurant.save();
        }
      } catch (userError) {
        console.error('Error creating master admin:', userError.message);
      }
    }

    // Create master branch admin
    if (masterAdminData && masterAdminData.branchAdminData) {
      try {
        const branchAdminResponse = await axios.post(`${process.env.USER_SERVICE_URL}/api/auth/register`, {
          email: masterAdminData.branchAdminData.email,
          password: masterAdminData.branchAdminData.password,
          name: masterAdminData.branchAdminData.name,
          phone: masterAdminData.branchAdminData.phone,
          role: 'branch_admin',
          type: 'branch_admin',
          restaurantId: restaurant._id.toString(),
          branchId: masterBranch._id.toString()
        });

        if (branchAdminResponse.data.success) {
          // Update master branch with admin ID
          masterBranch.adminId = branchAdminResponse.data.user._id;
          await masterBranch.save();
        }
      } catch (branchAdminError) {
        console.error('Error creating branch admin:', branchAdminError.message);
      }
    }

    // Get complete restaurant data
    const restaurantData = await Restaurant.findById(restaurant._id)
      .populate('masterBranchId');

    res.status(201).json({
      success: true,
      message: 'Restaurant created successfully with master branch',
      data: {
        restaurant: restaurantData,
        masterBranch,
        masterAdmin
      }
    });
  } catch (error) {
    console.error('Create restaurant error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message || 'Internal server error' 
    });
  }
};

// Get all restaurants with branches and order counts
const getRestaurants = async (req, res) => {
  try {
    const { status, search } = req.query;
    
    console.log('🔍 Search query:', { status, search }); // Debug log
    
    let query = {};
    
    // Status filter
    if (status) {
      query.status = status;
    }
    
    // Search filter - properly handle empty/undefined search
    if (search && search.trim() !== '') {
      const searchRegex = { $regex: search.trim(), $options: 'i' };
      query.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
        { address: searchRegex },
        { city: searchRegex },
        { state: searchRegex },
        { zipCode: searchRegex }
      ];
    }
    
    console.log('📊 MongoDB Query:', JSON.stringify(query, null, 2)); // Debug log
    
    // Get restaurants
    const restaurants = await Restaurant.find(query)
      .populate('masterBranchId')
      .sort({ createdAt: -1 });
    
    console.log(`📊 Found ${restaurants.length} restaurants`); // Debug log
    
    // Get branches and counts for each restaurant
    const restaurantsWithData = await Promise.all(
      restaurants.map(async (restaurant) => {
        const branches = await Branch.find({ 
          restaurantId: restaurant._id,
          status: { $ne: 'inactive' } 
        }).lean();
        
        const restaurantObj = restaurant.toObject();
        restaurantObj.branches = branches;
        restaurantObj.branchCount = branches.length;
        restaurantObj.masterBranch = branches.find(b => b.isMaster) || null;
        
        // Get order counts if Order model exists
        // try {
        //   const Order = require('../models/Order.js');
        //   if (Order) {
        //     const orderCount = await Order.countDocuments({ 
        //       restaurantId: restaurant._id 
        //     });
        //     restaurantObj.totalOrders = orderCount;
        //   }
        // } catch (error) {
        //   restaurantObj.totalOrders = 0;
        // }
        
        return restaurantObj;
      })
    );
    
    res.json({
      success: true,
      data: restaurantsWithData,
      count: restaurantsWithData.length,
      searchTerm: search || '',
      query: query // For debugging
    });
  } catch (error) {
    console.error('Get restaurants error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message || 'Internal server error' 
    });
  }
};

// Get restaurant by ID
const getRestaurantById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const restaurant = await Restaurant.findById(id)
      .populate('masterBranchId')
    
    if (!restaurant) {
      return res.status(404).json({ 
        success: false,
        message: 'Restaurant not found' 
      });
    }
    
    // Get all branches
    const branches = await Branch.find({ restaurantId: id })
      .populate('adminId', 'name email phone');
    
    // Get all staff
    const staff = await Staff.find({ restaurantId: id });
    const restaurantObj = restaurant.toObject();
    restaurantObj.branches = branches;
    restaurantObj.branchCount = branches.length;
    restaurantObj.masterBranch = branches.find(b => b.isMaster) || null;
    
    res.json({
      success: true,
      data: {
        restaurant: restaurantObj,
        branches,
        staff
      }
    });
  } catch (error) {
    console.error('Get restaurant error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// Update restaurant - FIXED
const updateRestaurant = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Check if restaurant exists
    const restaurant = await Restaurant.findById(id);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    // Check if email is being changed and is unique
    if (updateData.email && updateData.email !== restaurant.email) {
      const existingRestaurant = await Restaurant.findOne({ 
        email: updateData.email,
        _id: { $ne: id }
      });
      if (existingRestaurant) {
        return res.status(400).json({
          success: false,
          message: 'Email already in use by another restaurant'
        });
      }
    }

    // Build update object with proper nested handling
    const updateObject = {};
    
    // Handle top-level fields
    const topLevelFields = ['name', 'email', 'phone', 'address', 'city', 'state', 'country', 'zipCode', 'status'];
    topLevelFields.forEach(field => {
      if (updateData[field] !== undefined) {
        updateObject[field] = updateData[field];
      }
    });

    // Handle settings - preserve existing settings and merge
    if (updateData.settings) {
      updateObject.settings = {
        ...restaurant.settings, // Keep existing settings
        ...updateData.settings  // Override with new settings
      };
      
      // Handle operating hours specifically - deep merge
      if (updateData.settings.operatingHours) {
        updateObject.settings.operatingHours = {
          ...restaurant.settings?.operatingHours, // Keep existing hours
          ...updateData.settings.operatingHours    // Override with new hours
        };
      }
    }

    // Handle coordinates
    if (updateData.coordinates) {
      updateObject.coordinates = {
        ...restaurant.coordinates,
        ...updateData.coordinates
      };
    }

    // Update restaurant
    const updatedRestaurant = await Restaurant.findByIdAndUpdate(
      id,
      { $set: updateObject },
      { 
        new: true, 
        runValidators: true,
        // This ensures nested objects are properly merged
        upsert: false
      }
    );

    // Get branches for response
    const branches = await Branch.find({ 
      restaurantId: id,
      status: { $ne: 'inactive' }
    }).lean();

    const restaurantObj = updatedRestaurant.toObject();
    restaurantObj.branches = branches;
    restaurantObj.branchCount = branches.length;
    restaurantObj.masterBranch = branches.find(b => b.isMaster) || null;

    res.json({
      success: true,
      message: 'Restaurant updated successfully',
      data: restaurantObj
    });
  } catch (error) {
    console.error('Update restaurant error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
};

// Delete restaurant (soft delete)
const deleteRestaurant = async (req, res) => {
  try {
    const { id } = req.params;
    
    const restaurant = await Restaurant.findById(id);
    if (!restaurant) {
      return res.status(404).json({ 
        success: false,
        message: 'Restaurant not found' 
      });
    }
    
    // Soft delete
    restaurant.status = 'inactive';
    await restaurant.save();
    
    // Soft delete all branches
    await Branch.updateMany(
      { restaurantId: id },
      { status: 'inactive' }
    );
    
    res.json({
      success: true,
      message: 'Restaurant deleted successfully'
    });
  } catch (error) {
    console.error('Delete restaurant error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// ==================== BRANCH CRUD ====================

// Create branch
const createBranch = async (req, res) => {
  try {
    const { restaurantId } = req.params;
    const branchData = req.body;
    
    // Check if restaurant exists
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ 
        success: false,
        message: 'Restaurant not found' 
      });
    }
    
    // Check if branch name already exists
    const existingBranch = await Branch.findOne({
      restaurantId,
      name: branchData.name
    });
    if (existingBranch) {
      return res.status(400).json({ 
        success: false,
        message: 'Branch name already exists' 
      });
    }
    
    // Create branch
    const branch = new Branch({
      ...branchData,
      restaurantId,
      isMaster: false,
      status: 'active'
    });
    
    await branch.save();
    
    // Create branch admin in user service
    if (branchData.branchAdmin) {
      try {
        const adminData = {
          email: branchData.branchAdmin.email,
          password: branchData.branchAdmin.password || 'password123',
          name: branchData.branchAdmin.name,
          phone: branchData.branchAdmin.phone,
          role: 'branch_admin',
          type: 'branch_admin',
          restaurantId: restaurantId,
          branchId: branch._id.toString()
        };
        
        const adminResponse = await axios.post(
          `${process.env.USER_SERVICE_URL}/api/auth/register`,
          adminData
        );
        
        if (adminResponse.data.success) {
          branch.adminId = adminResponse.data.user._id;
          await branch.save();
        }
      } catch (adminError) {
        console.error('Error creating branch admin:', adminError.message);
      }
    }
    
    res.status(201).json({
      success: true,
      message: 'Branch created successfully',
      data: branch
    });
  } catch (error) {
    console.error('Create branch error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// Get all branches for a restaurant
const getBranches = async (req, res) => {
  try {
    const { restaurantId } = req.params;
    
    const branches = await Branch.find({ 
      restaurantId,
      status: { $ne: 'inactive' }
    })
      .populate('adminId', 'name email phone')
      .sort({ isMaster: -1, createdAt: 1 });
    
    res.json({
      success: true,
      data: branches
    });
  } catch (error) {
    console.error('Get branches error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// Get Overall Branch
const getAllBranches = async (req, res) => {
  try {

    
    const { status, search } = req.query;
    let query = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } }
      ];
    }
    
    const branches = await Branch.find(query)
      .populate('adminId', 'name email phone')
      .sort({ isMaster: -1, createdAt: 1 });
    
    res.json({
      success: true,
      data: branches
    });
  } catch (error) {
    console.error('Get branches error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// Get branch by ID
const getBranchById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const branch = await Branch.findById(id)
      .populate('adminId', 'name email phone');
    
    if (!branch) {
      return res.status(404).json({ 
        success: false,
        message: 'Branch not found' 
      });
    }
    
    // Get staff for this branch
    const staff = await Staff.find({ 
      branchId: id,
      status: { $ne: 'inactive' }
    });
    
    res.json({
      success: true,
      data: {
        branch,
        staff
      }
    });
  } catch (error) {
    console.error('Get branch error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// Update branch
const updateBranch = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const branch = await Branch.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('adminId', 'name email phone');
    
    if (!branch) {
      return res.status(404).json({ 
        success: false,
        message: 'Branch not found' 
      });
    }
    
    res.json({
      success: true,
      message: 'Branch updated successfully',
      data: branch
    });
  } catch (error) {
    console.error('Update branch error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// Delete branch
const deleteBranch = async (req, res) => {
  try {
    const { id } = req.params;
    
    const branch = await Branch.findById(id);
    if (!branch) {
      return res.status(404).json({ 
        success: false,
        message: 'Branch not found' 
      });
    }
    
    // Check if it's master branch
    if (branch.isMaster) {
      return res.status(400).json({ 
        success: false,
        message: 'Cannot delete master branch. Please promote another branch first.' 
      });
    }
    
    // Soft delete
    branch.status = 'inactive';
    await branch.save();
    
    res.json({
      success: true,
      message: 'Branch deleted successfully'
    });
  } catch (error) {
    console.error('Delete branch error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// Promote branch to master
const promoteToMaster = async (req, res) => {
  try {
    const { id } = req.params;
    
    const branch = await Branch.findById(id);
    if (!branch) {
      return res.status(404).json({ 
        success: false,
        message: 'Branch not found' 
      });
    }
    
    // Demote current master
    await Branch.updateMany(
      { restaurantId: branch.restaurantId, isMaster: true },
      { isMaster: false }
    );
    
    // Promote new master
    branch.isMaster = true;
    await branch.save();
    
    // Update restaurant master branch ID
    await Restaurant.findByIdAndUpdate(
      branch.restaurantId,
      { masterBranchId: branch._id }
    );
    
    res.json({
      success: true,
      message: 'Branch promoted to master successfully',
      data: branch
    });
  } catch (error) {
    console.error('Promote branch error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// ==================== STAFF CRUD ====================

// Add staff to branch
const addStaff = async (req, res) => {
  try {
    const { branchId } = req.params;
    const staffData = req.body;
    
    // Check if branch exists
    const branch = await Branch.findById(branchId);
    if (!branch) {
      return res.status(404).json({ 
        success: false,
        message: 'Branch not found' 
      });
    }
    
    // Check if staff email exists
    const existingStaff = await Staff.findOne({ email: staffData.email });
    if (existingStaff) {
      return res.status(400).json({ 
        success: false,
        message: 'Staff email already exists' 
      });
    }
    
    // Create staff
    const staff = new Staff({
      ...staffData,
      branchId,
      restaurantId: branch.restaurantId,
      status: staffData.status || 'active'
    });
    
    await staff.save();
    
    // Create user account for staff
    try {
      const userData = {
        email: staffData.email,
        password: staffData.password || 'staff123',
        name: staffData.name,
        phone: staffData.phone,
        role: staffData.role,
        type: 'staff',
        restaurantId: branch.restaurantId.toString(),
        branchId: branchId,
        staffId: staff._id.toString()
      };
      
      const userResponse = await axios.post(
        `${process.env.USER_SERVICE_URL}/api/auth/register`,
        userData
      );
      
      if (userResponse.data.success) {
        staff.userId = userResponse.data.user._id;
        await staff.save();
      }
    } catch (userError) {
      console.error('Error creating staff user:', userError.message);
    }
    
    res.status(201).json({
      success: true,
      message: 'Staff added successfully',
      data: staff
    });
  } catch (error) {
    console.error('Add staff error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// Get staff for branch
const getStaff = async (req, res) => {
  try {
    const { branchId } = req.params;
    
    const staff = await Staff.find({ 
      branchId,
      status: { $ne: 'inactive' }
    }).sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: staff
    });
  } catch (error) {
    console.error('Get staff error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// Update staff
const updateStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const staff = await Staff.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );
    
    if (!staff) {
      return res.status(404).json({ 
        success: false,
        message: 'Staff not found' 
      });
    }
    
    res.json({
      success: true,
      message: 'Staff updated successfully',
      data: staff
    });
  } catch (error) {
    console.error('Update staff error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

// Delete staff
const deleteStaff = async (req, res) => {
  try {
    const { id } = req.params;
    
    const staff = await Staff.findByIdAndUpdate(
      id,
      { status: 'inactive' },
      { new: true }
    );
    
    if (!staff) {
      return res.status(404).json({ 
        success: false,
        message: 'Staff not found' 
      });
    }
    
    res.json({
      success: true,
      message: 'Staff deleted successfully'
    });
  } catch (error) {
    console.error('Delete staff error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error' 
    });
  }
};

module.exports = {
  createRestaurant,
  getRestaurants,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant,
  createBranch,
  getBranches,
  getBranchById,
  updateBranch,
  deleteBranch,
  promoteToMaster,
  addStaff,
  getStaff,
  updateStaff,
  deleteStaff,
  getAllBranches
};