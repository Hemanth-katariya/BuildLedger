// backend/models/Vendor.js
// A lightweight profile layered on top of the free-text `personName` used on
// Expense records. Matching is case-insensitive on `nameLower` so "Ramesh"
// and "ramesh" resolve to the same vendor profile without a data migration.
const mongoose = require('mongoose')

const vendorSchema = new mongoose.Schema({
  project:   { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  name:      { type: String, required: true, trim: true, maxlength: 150 },
  nameLower: { type: String, required: true, lowercase: true, trim: true },
  phone:     { type: String, trim: true, maxlength: 20 },
  gstin:     { type: String, trim: true, maxlength: 20, uppercase: true },
  notes:     { type: String, trim: true, maxlength: 500 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })

vendorSchema.index({ project: 1, nameLower: 1 }, { unique: true })

vendorSchema.pre('validate', function (next) {
  if (this.name) this.nameLower = this.name.toLowerCase().trim()
  next()
})

module.exports = mongoose.model('Vendor', vendorSchema)
