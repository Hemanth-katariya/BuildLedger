// backend/models/Notification.js
const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // recipient
  project:   { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  type: {
    type: String,
    required: true,
    enum: [
      'expense.pending', 'expense.approved', 'expense.rejected',
      'access_request.created', 'access_request.reviewed',
      'join_request.created', 'join_request.reviewed',
      'member.joined',
    ],
  },
  message:  { type: String, required: true, maxlength: 300 },
  link:     { type: String }, // relative frontend path to navigate to
  read:     { type: Boolean, default: false },
}, { timestamps: true })

notificationSchema.index({ user: 1, read: 1, createdAt: -1 })

module.exports = mongoose.model('Notification', notificationSchema)
