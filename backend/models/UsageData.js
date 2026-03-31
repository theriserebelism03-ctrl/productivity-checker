/**
 * Usage Data Model
 * Mongoose schema for storing website tracking data
 */

const mongoose = require('mongoose');

/**
 * Schema for individual tracking sessions
 */
const usageDataSchema = new mongoose.Schema(
  {
    // Website information
    url: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    
    domain: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true
    },

    // Categorization
    category: {
      type: String,
      enum: ['productive', 'unproductive', 'neutral'],
      default: 'neutral',
      index: true
    },

    // Time tracking
    timeSpent: {
      type: Number, // in seconds
      required: true,
      min: 0,
      default: 0
    },

    sessions: {
      type: Number,
      default: 1,
      min: 1
    },

    // Timestamp information
    date: {
      type: Date,
      required: true,
      index: true,
      default: () => {
        // Set to start of day for easier querying
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        return date;
      }
    },

    dateString: {
      type: String, // YYYY-MM-DD format
      required: true,
      index: true,
      default: () => new Date().toISOString().split('T')[0]
    },

    // Additional metadata
    userId: {
      type: String,
      default: 'anonymous',
      index: true
    },

    deviceId: {
      type: String,
      default: 'unknown'
    },

    isActive: {
      type: Boolean,
      default: true
    },

    metadata: {
      userAgent: String,
      referrer: String,
      additionalInfo: mongoose.Schema.Types.Mixed
    }
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    collection: 'usage_data'
  }
);

// Indexes for efficient querying
usageDataSchema.index({ domain: 1, dateString: 1 });
usageDataSchema.index({ category: 1, date: 1 });
usageDataSchema.index({ userId: 1, dateString: 1 });
usageDataSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL

/**
 * Pre-save middleware to ensure dateString consistency
 */
usageDataSchema.pre('save', function(next) {
  if (!this.dateString) {
    this.dateString = new Date().toISOString().split('T')[0];
  }
  
  // Ensure date is set to start of day
  if (!this.date) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    this.date = date;
  }
  
  next();
});

/**
 * Static method: Get daily summary
 */
usageDataSchema.statics.getDailySummary = async function(dateString) {
  return await this.find({ dateString })
    .select('-metadata -__v')
    .sort({ timeSpent: -1 });
};

/**
 * Static method: Get weekly summary
 */
usageDataSchema.statics.getWeeklySummary = async function() {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000);

  const result = await this.aggregate([
    {
      $match: {
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$dateString',
        totalTime: { $sum: '$timeSpent' },
        productiveTime: {
          $sum: {
            $cond: [{ $eq: ['$category', 'productive'] }, '$timeSpent', 0]
          }
        },
        unproductiveTime: {
          $sum: {
            $cond: [{ $eq: ['$category', 'unproductive'] }, '$timeSpent', 0]
          }
        },
        neutralTime: {
          $sum: {
            $cond: [{ $eq: ['$category', 'neutral'] }, '$timeSpent', 0]
          }
        },
        sitesCount: { $sum: 1 }
      }
    },
    {
      $sort: { _id: 1 }
    }
  ]);

  return result;
};

/**
 * Static method: Get category breakdown
 */
usageDataSchema.statics.getCategoryBreakdown = async function(dateString) {
  return await this.aggregate([
    { $match: { dateString } },
    {
      $group: {
        _id: '$category',
        totalTime: { $sum: '$timeSpent' },
        count: { $sum: 1 }
      }
    },
    { $sort: { totalTime: -1 } }
  ]);
};

/**
 * Static method: Get most visited sites
 */
usageDataSchema.statics.getMostVisited = async function(dateString, limit = 10) {
  return await this.find({ dateString })
    .select('-metadata -__v')
    .sort({ timeSpent: -1 })
    .limit(limit);
};

/**
 * Static method: Get productivity metrics
 */
usageDataSchema.statics.getProductivityMetrics = async function(dateString) {
  const data = await this.find({ dateString });
  
  let totalTime = 0;
  let productiveTime = 0;
  let unproductiveTime = 0;
  let neutralTime = 0;

  data.forEach(item => {
    totalTime += item.timeSpent;
    if (item.category === 'productive') {
      productiveTime += item.timeSpent;
    } else if (item.category === 'unproductive') {
      unproductiveTime += item.timeSpent;
    } else {
      neutralTime += item.timeSpent;
    }
  });

  const productivityPercentage = totalTime > 0 ? (productiveTime / totalTime) * 100 : 0;
  
  // Calculate score (0-100)
  let score = productivityPercentage;
  if (unproductiveTime > 0) {
    const penalty = Math.min(30, (unproductiveTime / totalTime) * 50);
    score = Math.max(0, score - penalty);
  }

  return {
    score: Math.round(score),
    totalTime,
    productiveTime,
    unproductiveTime,
    neutralTime,
    productivityPercentage: Math.round(productivityPercentage),
    sitesTracked: data.length
  };
};

/**
 * Instance method: Format for API response
 */
usageDataSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.metadata;
  delete obj.__v;
  return obj;
};

// Create and export model
const UsageData = mongoose.model('UsageData', usageDataSchema);

module.exports = UsageData;
