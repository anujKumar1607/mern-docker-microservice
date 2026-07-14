const mongoose = require('mongoose');

const BranchSchema = new mongoose.Schema({
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true
  },
  state: {
    type: String,
    required: true
  },
  country: {
    type: String,
    default: 'USA'
  },
  zipCode: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  coordinates: {
    lat: {
      type: Number,
      default: 0
    },
    lng: {
      type: Number,
      default: 0
    }
  },
  isMaster: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  settings: {
    timezone: { type: String, default: 'America/New_York' },
    currency: { type: String, default: 'USD' },
    operatingHours: {
      monday: { open: { type: String, default: '09:00' }, close: { type: String, default: '22:00' }, isClosed: { type: Boolean, default: false } },
      tuesday: { open: { type: String, default: '09:00' }, close: { type: String, default: '22:00' }, isClosed: { type: Boolean, default: false } },
      wednesday: { open: { type: String, default: '09:00' }, close: { type: String, default: '22:00' }, isClosed: { type: Boolean, default: false } },
      thursday: { open: { type: String, default: '09:00' }, close: { type: String, default: '22:00' }, isClosed: { type: Boolean, default: false } },
      friday: { open: { type: String, default: '09:00' }, close: { type: String, default: '23:00' }, isClosed: { type: Boolean, default: false } },
      saturday: { open: { type: String, default: '10:00' }, close: { type: String, default: '23:00' }, isClosed: { type: Boolean, default: false } },
      sunday: { open: { type: String, default: '10:00' }, close: { type: String, default: '21:00' }, isClosed: { type: Boolean, default: false } }
    },
    deliveryRadius: { type: Number, default: 10 },
    prepTime: { type: Number, default: 30 }
  }
}, {
  timestamps: true
});

// Add indexes
BranchSchema.index({ restaurantId: 1 });
BranchSchema.index({ isMaster: 1 });
BranchSchema.index({ status: 1 });
BranchSchema.index({ name: 1 });

const Branch = mongoose.model('Branch', BranchSchema);

module.exports = Branch;