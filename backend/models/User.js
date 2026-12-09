/**
 * File: models/User.js
 * Purpose: Defines accounts, profile preferences and application settings.
 * Used by: Authentication middleware/controllers and owner-scoped resources.
 * Security: Password contains only a bcrypt hash and is excluded from normal reads.
 */
const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  mobile: { type: String },
  avatarUrl: { type: String, maxlength: 2048 },
  bio: { type: String, maxlength: 350 },
  sessionVersion: { type: Number, default: 0 },
  password: { type: String, required: true, select: false },

  // Authorization is database-managed through this canonical role.
  role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
  accountStatus: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },

  preferences: {
    travelStyle: { type: String, maxlength: 30 },
    budget: { type: String, maxlength: 30 },
    interests: [{ type: String }],
  },

  // Settings
  settings: {
    notifications: { type: Boolean, default: true },
    emailUpdates: { type: Boolean, default: false }
  },
}, { timestamps: true });

UserSchema.index({ createdAt: -1 });

module.exports = mongoose.model('User', UserSchema);
