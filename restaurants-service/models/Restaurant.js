const mongoose = require('mongoose');

const RestaurantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: true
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
  masterBranchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch'
  },
  masterAdminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  settings: {
    timezone: { type: String, default: 'America/New_York' },
    currency: { type: String, default: 'USD' },
    language: { type: String, default: 'en' },
    taxRate: { type: Number, default: 0 },
    deliveryRadius: { type: Number, default: 10 }
  }
}, {
  timestamps: true
});

// Add indexes
RestaurantSchema.index({ name: 1 });
RestaurantSchema.index({ email: 1 }, { unique: true });
RestaurantSchema.index({ status: 1 });

const Restaurant = mongoose.model('Restaurant', RestaurantSchema);

module.exports = Restaurant;