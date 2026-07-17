const mongoose = require('mongoose')

const documentSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 500 },
  category: {
    type: String,
    required: true,
    enum: ['Floor Plan', 'Estimate', 'Contract', 'Receipt', 'Permit', 'Photo', 'Suggestion', 'Other'],
  },
  file: {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    filename: String,
    size: Number,
    format: String,
    resourceType: { type: String, enum: ['image', 'raw', 'video'], default: 'raw' },
  },
  tags: [{ type: String, trim: true }],
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null }
}, { timestamps: true })

documentSchema.index({ project: 1, category: 1 })
documentSchema.index({ project: 1, createdAt: -1 })
documentSchema.pre(/^find/, function(next) {
  this.where({ isDeleted: { $ne: true } });
  next();
});

module.exports = mongoose.model('Document', documentSchema)
