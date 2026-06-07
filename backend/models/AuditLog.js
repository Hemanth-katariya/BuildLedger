// backend/models/AuditLog.js
const mongoose = require('mongoose')

const auditLogSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userEmail:  { type: String },       // stored separately — survives user deletion
  action:     { type: String, required: true }, // e.g. 'expense.delete'
  resource:   { type: String },       // 'expense' | 'document' | 'project'
  resourceId: { type: mongoose.Schema.Types.ObjectId },
  projectId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  meta:       { type: mongoose.Schema.Types.Mixed }, // snapshot of what was deleted
  ip:         { type: String },
}, { timestamps: true })

auditLogSchema.index({ user: 1, createdAt: -1 })
auditLogSchema.index({ projectId: 1, createdAt: -1 })
auditLogSchema.index({ action: 1 })

module.exports = mongoose.model('AuditLog', auditLogSchema)