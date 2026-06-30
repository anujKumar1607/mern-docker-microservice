const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Restaurant name is required'],
    trim: true,
    maxlength: [100, 'Restaurant name cannot exceed 100 characters']
  },
  
  priceTier: {
    type: String,
    enum: ['$', '$$', '$$$', '$$$$'],
    default: '$$',
    required: [true, 'Price tier is required']
  },
  
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true,
    maxlength: [200, 'Location cannot exceed 200 characters']
  },
  
  image: {
    type: String,
    default: 'https://via.placeholder.com/300x200?text=Restaurant+Image',
    validate: {
      validator: function(v) {
        return /^(https?:\/\/.*\.(?:png|jpg|jpeg|gif|webp))|^$/.test(v);
      },
      message: 'Please provide a valid image URL'
    }
  },
  
  capacity: {
    type: Number,
    required: [true, 'Capacity is required'],
    min: [1, 'Capacity must be at least 1'],
    max: [10000, 'Capacity cannot exceed 10000']
  },
  
  gstNumber: {
    type: String,
    required: [true, 'GST number is required'],
    unique: true,
    trim: true,
    uppercase: true,
    //match: [/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Please provide a valid GST number']
  },
  
  contactEmail: {
    type: String,
    required: [true, 'Contact email is required'],
    trim: true,
    lowercase: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  
  contactPhone: {
    type: String,
    required: [true, 'Contact phone is required'],
    trim: true,
    match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit phone number']
  },
  
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  
  cuisineType: {
    type: [String],
    default: []
  },
  
  openingHours: {
    open: { type: String, default: '09:00' },
    close: { type: String, default: '23:00' }
  },
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual field for branches (will be populated later)
restaurantSchema.virtual('branches', {
  ref: 'Branch',
  localField: '_id',
  foreignField: 'restaurantId',
  justOne: false
});

// Middleware to update updatedAt before saving
restaurantSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
});

// Indexes for better query performance
restaurantSchema.index({ name: 1 });
restaurantSchema.index({ location: 1 });
restaurantSchema.index({ priceTier: 1 });
restaurantSchema.index({ isActive: 1 });

const Restaurant = mongoose.model('Restaurant', restaurantSchema);

module.exports = Restaurant;