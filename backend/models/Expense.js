const mongoose = require('mongoose')

const expenseSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  personName: { type: String, required: true, trim: true, maxlength: 150 },
  amount: { type: Number, required: true, min: 0 },
  category: {
    type: String,
    required: true,
    enum: ['Labor', 'Materials', 'Equipment', 'Transport', 'Permits', 'Miscellaneous'],
  },
  date: { type: Date, required: true },
  notes: { type: String, trim: true, maxlength: 1000 },
  receipt: {
    url: String,
    publicId: String,
    filename: String,
  },
  paymentMode: {
    type: String,
    enum: ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Other'],
    default: 'Cash',
  },
  tags: [{ type: String, trim: true, maxlength: 50 }],
  
  /* Professional Tracking for Soft Deletes */
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null }
}, { timestamps: true }); // Options block cleanly isolated here

expenseSchema.index({ project: 1, deletedAt: 1, date: -1 })
expenseSchema.index({ project: 1, deletedAt: 1, createdAt: -1 })
expenseSchema.index({ project: 1, deletedAt: 1, category: 1 })
expenseSchema.index({ project: 1, deletedAt: 1, personName: 1 })

/* Pre-query middleware to automatically exclude soft-deleted expenses */
expenseSchema.pre(/^find/, function(next) {
  this.where({ isDeleted: { $ne: true } });
  next();
});

module.exports = mongoose.model('Expense', expenseSchema)