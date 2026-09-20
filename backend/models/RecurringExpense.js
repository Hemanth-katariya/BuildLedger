// backend/models/RecurringExpense.js
// A template that auto-creates a matching Expense on a schedule — e.g. a
// monthly labor wage or an equipment rental installment. A daily job
// (backend/utils/recurringJob.js) scans for templates whose nextRunDate has
// passed and materializes them into real Expense records.
const mongoose = require('mongoose')

const recurringExpenseSchema = new mongoose.Schema({
  project:     { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  personName:  { type: String, required: true, trim: true, maxlength: 150 },
  amount:      { type: Number, required: true, min: 0 },
  category: {
    type: String,
    required: true,
    enum: ['Labor', 'Materials', 'Equipment', 'Transport', 'Permits', 'Miscellaneous'],
  },
  paymentMode: {
    type: String,
    enum: ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Other'],
    default: 'Cash',
  },
  notes:      { type: String, trim: true, maxlength: 1000 },
  frequency:  { type: String, enum: ['weekly', 'monthly'], required: true },
  // Day of month (1-28) for monthly, or day of week (0=Sun..6=Sat) for weekly.
  dayOfPeriod: { type: Number, required: true, min: 0, max: 28 },
  nextRunDate: { type: Date, required: true },
  active:      { type: Boolean, default: true },
  lastRunAt:   { type: Date, default: null },
}, { timestamps: true })

recurringExpenseSchema.index({ project: 1, active: 1 })
recurringExpenseSchema.index({ active: 1, nextRunDate: 1 })

module.exports = mongoose.model('RecurringExpense', recurringExpenseSchema)
