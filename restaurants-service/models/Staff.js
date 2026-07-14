const mongoose = require('mongoose');

const StaffSchema = new mongoose.Schema({
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true
  },
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: true
  },
  role: {
    type: String,
    required: true,
    enum: ['branch_admin', 'manager', 'order_manager', 'driver_manager', 'kitchen_manager', 'cashier', 'delivery_rider', 'staff']
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'on-leave'],
    default: 'active'
  },
  shift: {
    type: String,
    enum: ['Morning', 'Evening', 'Night', 'Flexible'],
    default: 'Morning'
  },
  salary: {
    type: Number,
    default: 0
  },
  department: {
    type: String
  },
  permissions: [{
    type: String
  }],
  avatar: {
    type: String,
    default: ''
  },
  joinedDate: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String
  }
}, {
  timestamps: true
});

// Add indexes
StaffSchema.index({ branchId: 1 });
StaffSchema.index({ restaurantId: 1 });
StaffSchema.index({ role: 1 });
StaffSchema.index({ status: 1 });
StaffSchema.index({ email: 1 }, { unique: true });

const Staff = mongoose.model('Staff', StaffSchema);

module.exports = Staff;