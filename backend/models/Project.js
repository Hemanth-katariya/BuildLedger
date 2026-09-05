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

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, trim: true, maxlength: 500 },
  location: { type: String, trim: true, maxlength: 200 },
  budget: { type: Number, default: 0, min: 0 },
  currency: { type: String, default: 'INR', maxlength: 10 },
  inviteCode: { type: String, unique: true, default: () => nanoid(8).toUpperCase() },
  members: [memberSchema],
  accessRequests: [accessRequestSchema],
  isArchived: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null }
}, { timestamps: true })

projectSchema.index({ 'members': 1, 'createdAt': -1 })
projectSchema.pre(/^find/, function(next) {
  this.where({ isDeleted: { $ne: true } });
  next();
});

module.exports = mongoose.model('Project', projectSchema)
