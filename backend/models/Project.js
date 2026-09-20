const mongoose = require('mongoose')
const { nanoid } = require('nanoid')

const memberSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['owner', 'admin', 'member', 'viewer'], default: 'viewer' },
  joinedAt: { type: Date, default: Date.now },
})

const accessRequestSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status:    { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  message:   { type: String, maxlength: 300, default: '' },
  createdAt: { type: Date, default: Date.now },
})

// A request to join the project itself, gated behind requireJoinApproval.
// Separate from accessRequestSchema, which is for an existing viewer asking
// to be promoted to member.
const joinRequestSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status:    { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
})

const CATEGORY_KEYS = ['Labor', 'Materials', 'Equipment', 'Transport', 'Permits', 'Miscellaneous']

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, trim: true, maxlength: 500 },
  location: { type: String, trim: true, maxlength: 200 },
  budget: { type: Number, default: 0, min: 0 },
  currency: { type: String, default: 'INR', maxlength: 10 },
  gstin: { type: String, trim: true, maxlength: 20, uppercase: true, default: '' },
  // Per-category budget targets, e.g. { Labor: 500000, Materials: 300000 }.
  // Keys are validated against CATEGORY_KEYS at the route layer.
  categoryBudgets: {
    type: Map,
    of: Number,
    default: {},
  },
  inviteCode: { type: String, unique: true, default: () => nanoid(8).toUpperCase() },
  // When true, sharing the invite code no longer grants instant viewer access —
  // the join is queued in joinRequests until an owner/admin approves it.
  requireJoinApproval: { type: Boolean, default: false },
  members: [memberSchema],
  accessRequests: [accessRequestSchema],
  joinRequests: [joinRequestSchema],
  isArchived: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null }
}, { timestamps: true })

projectSchema.statics.CATEGORY_KEYS = CATEGORY_KEYS

projectSchema.index({ 'members': 1, 'createdAt': -1 })
projectSchema.pre(/^find/, function(next) {
  this.where({ isDeleted: { $ne: true } });
  next();
});

module.exports = mongoose.model('Project', projectSchema)
