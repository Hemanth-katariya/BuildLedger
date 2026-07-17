const router = require('express').Router()
const Expense = require('../models/Expense')
const { protect, projectMember } = require('../middleware/auth')
const { catchAsync } = require('../middleware/errorHandler')

// GET /api/v1/vendors
// FIX: replaced inline membership check with projectMember middleware
router.get('/', protect, projectMember(), catchAsync(async (req, res) => {
  const vendors = await Expense.aggregate([
    { $match: { project: req.project._id, deletedAt: null } },
    {
      $group: {
        _id: '$personName',
        totalPaid: { $sum: '$amount' },
        count: { $sum: 1 },
        categories: { $addToSet: '$category' },
        lastPayment: { $max: { $toDate: '$date' } },
        firstPayment: { $min: { $toDate: '$date' } },
      },
    },
    { $sort: { totalPaid: -1 } },
  ])

  res.json({ status: 'success', vendors })
}))

module.exports = router
