const router = require('express').Router()
const Expense = require('../models/Expense')
const Vendor = require('../models/Vendor')
const { protect, projectMember } = require('../middleware/auth')
const { catchAsync, AppError } = require('../middleware/errorHandler')

// GET /api/v1/vendors
// Aggregates payment history from Expense records (source of truth for money),
// then attaches the saved Vendor profile (phone/GSTIN/notes) when one exists —
// matched case-insensitively so "Ramesh" and "ramesh" share one profile.
router.get('/', protect, projectMember(), catchAsync(async (req, res) => {
  const [vendors, profiles] = await Promise.all([
    Expense.aggregate([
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
    ]),
    Vendor.find({ project: req.project._id }).lean(),
  ])

  const profileByName = Object.fromEntries(profiles.map((p) => [p.nameLower, p]))
  const merged = vendors.map((v) => {
    const profile = profileByName[v._id.toLowerCase().trim()]
    return {
      ...v,
      vendorId: profile?._id || null,
      phone: profile?.phone || '',
      gstin: profile?.gstin || '',
      notes: profile?.notes || '',
    }
  })

  res.json({ status: 'success', vendors: merged })
}))

// POST /api/v1/vendors — create or update a vendor's profile (upsert by name)
router.post('/', protect, projectMember(), catchAsync(async (req, res) => {
  if (req.memberRole === 'viewer') {
    throw new AppError('Viewers cannot edit vendor profiles. Request edit access first.', 403)
  }
  const { name, phone, gstin, notes } = req.body
  if (!name || !name.trim()) throw new AppError('Vendor name is required', 400)

  const nameLower = name.toLowerCase().trim()
  const vendor = await Vendor.findOneAndUpdate(
    { project: req.project._id, nameLower },
    {
      $set: {
        name: name.trim(),
        phone: (phone || '').trim(),
        gstin: (gstin || '').trim(),
        notes: (notes || '').trim(),
      },
      $setOnInsert: { project: req.project._id, createdBy: req.user._id },
    },
    { new: true, upsert: true, runValidators: true }
  )

  res.status(200).json({ status: 'success', vendor })
}))

module.exports = router
