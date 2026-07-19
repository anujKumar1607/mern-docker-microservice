const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['main_admin', 'restaurant_admin', 'branch_admin', 'staff'],
    required: true
  },
  type: {
    type: String,
    enum: ['main_admin', 'restaurant_admin', 'branch_admin', 'staff'],
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  avatar: {
    type: String,
    default: ''
  },
  permissions: [{
    type: String
  }],
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant'
  },
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch'
  },
  staffId: {
    type: String
  },
  lastLogin: {
    type: Date
  }
}, {
  timestamps: true
});

// FIXED: Pre-save middleware - Using function declaration (NOT arrow function)
UserSchema.pre('save', async function() {
  try {
    // Only hash if password is modified and exists
    if (!this.isModified('password') || !this.password) {
      return;
    }

    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 10;
    const salt = await bcrypt.genSalt(saltRounds);
    this.password = await bcrypt.hash(this.password, salt);
  } catch (error) {
    throw new Error(`Password hashing failed: ${error.message}`);
  }
});

// Compare password method
UserSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw error;
  }
};

// Add indexes
// UserSchema.index({ email: 1 });
UserSchema.index({ restaurantId: 1 });
UserSchema.index({ branchId: 1 });
UserSchema.index({ role: 1 });

const User = mongoose.model('User', UserSchema);

module.exports = User;