const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');

const userController = {
  // Create a new user
  createUser: asyncHandler(async (req, res) => {
     const { name, email, password, phone, age, role, isRestaurant } = req.body;
      
      const userData = {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password,
        phone: phone ? phone.trim() : undefined,
        age: age ? parseInt(age) : undefined,
        role: role || 'admin',
        isRestaurant : isRestaurant || false
      };
      
      const newUser = await User.create(userData);
      
      // Remove password from response
      const userResponse = newUser.toObject();
      delete userResponse.password;
      
      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: userResponse
      });
    // try {
    //   const { name, email, password, phone, age, role, isRestaurant } = req.body;
      
    //   const userData = {
    //     name: name.trim(),
    //     email: email.toLowerCase().trim(),
    //     password,
    //     phone: phone ? phone.trim() : undefined,
    //     age: age ? parseInt(age) : undefined,
    //     role: role || 'admin',
    //     isRestaurant : isRestaurant || false
    //   };
      
    //   const newUser = await User.create(userData);
      
    //   // Remove password from response
    //   const userResponse = newUser.toObject();
    //   delete userResponse.password;
      
    //   res.status(201).json({
    //     success: true,
    //     message: 'User created successfully',
    //     data: userResponse
    //   });
    // } catch (error) {
    //   console.error('Create user error:', error);
    //   res.status(500).json({
    //     success: false,
    //     message: 'Error creating user',
    //     error: process.env.NODE_ENV === 'development' ? error.message : undefined
    //   });
    // }
  }),

  // Get all users with pagination
  getAllUsers: async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;
      
      const sortBy = req.query.sortBy || 'createdAt';
      const order = req.query.order === 'asc' ? 1 : -1;
      const sort = { [sortBy]: order };
      
      // Search filter
      const search = req.query.search;
      let filter = {};
      
      if (search) {
        filter = {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } }
          ]
        };
      }
      
      // Role filter
      if (req.query.role) {
        filter.role = req.query.role;
      }
      
      // Active filter
      if (req.query.active !== undefined) {
        filter.isActive = req.query.active === 'true';
      }
      
      const users = await User.find(filter)
        .select('-password')
        .sort(sort)
        .skip(skip)
        .limit(limit);
      
      const total = await User.countDocuments(filter);
      const totalPages = Math.ceil(total / limit);
      
      res.status(200).json({
        success: true,
        data: users,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      });
    } catch (error) {
      console.error('Get all users error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching users'
      });
    }
  },

  // Get single user by ID
  getUserById: async (req, res) => {
    try {
      const user = await User.findById(req.params.id).select('-password');
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
      
      res.status(200).json({
        success: true,
        data: user
      });
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching user'
      });
    }
  },

  // Update user
  updateUser: async (req, res) => {
    try {
      const updates = {};
      
      // Only include fields that are provided
      if (req.body.name) updates.name = req.body.name.trim();
      if (req.body.email) updates.email = req.body.email.toLowerCase().trim();
      if (req.body.phone) updates.phone = req.body.phone.trim();
      if (req.body.age) updates.age = parseInt(req.body.age);
      if (req.body.role) updates.role = req.body.role;
      if (req.body.isActive !== undefined) updates.isActive = req.body.isActive;
      
      const user = await User.findByIdAndUpdate(
        req.params.id,
        { $set: updates },
        { 
          new: true, // Return updated document
          runValidators: true // Run model validators on update
        }
      ).select('-password');
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
      
      res.status(200).json({
        success: true,
        message: 'User updated successfully',
        data: user
      });
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating user'
      });
    }
  },

  // Delete user (soft delete)
  deleteUser: async (req, res) => {
    try {
      const user = await User.findByIdAndUpdate(
        req.params.id,
        { isActive: false },
        { new: true }
      ).select('-password');
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
      
      res.status(200).json({
        success: true,
        message: 'User deactivated successfully',
        data: user
      });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({
        success: false,
        message: 'Error deactivating user'
      });
    }
  },

  // Permanently delete user
  permanentDeleteUser: async (req, res) => {
    try {
      const user = await User.findByIdAndDelete(req.params.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
      
      res.status(200).json({
        success: true,
        message: 'User permanently deleted'
      });
    } catch (error) {
      console.error('Permanent delete error:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting user'
      });
    }
  },

  // Change user password
  changePassword: async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      
      // Find user with password
      const user = await User.findById(req.params.id).select('+password');
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
      
      // Verify current password
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }
      
      // Validate new password
      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 8 characters'
        });
      }
      
      // Update password
      user.password = newPassword;
      await user.save();
      
      res.status(200).json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        message: 'Error changing password'
      });
    }
  }
};

module.exports = userController;