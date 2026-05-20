const router = require('express').Router()
const Expense = require('../models/Expense')
const { protect, projectMember } = require('../middleware/auth')
const { catchAsync, AppError } = require('../middleware/errorHandler')
const { uploadReceipt, deleteFile } = require('../utils/cloudinary')
const { validate, createExpenseSchema, updateExpenseSchema } = require('../validators')

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Escapes a string for safe use in a MongoDB $regex to prevent ReDoS.
 * Prefixes all regex special characters with a backslash.
 */
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Sanitizes a cell value for CSV export to prevent CSV injection.
 * Excel / LibreOffice execute formulas in cells starting with = + - @ TAB CR.
 */
const sanitizeCsvCell = (value) => {
  const str = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(str)) return `'${str}` // prefix with single quote
  return str.includes(',') || str.includes('"') || str.includes('\n')
    ? `"${str.replace(/"/g, '""')}"` // wrap and escape quotes
    : str
}

// ── GET /api/v1/expenses ──────────────────────────────────────────────────────
// FIX: inline membership check → reuse projectMember middleware
// FIX: raw search string → escaped before use in $regex (ReDoS fix)
router.get('/', protect, projectMember(), catchAsync(async (req, res) => {
  const {
    category, startDate, endDate, search,
    page = 1, limit = 50, sortBy = 'date', sortOrder = 'desc',
  } = req.query

  const filter = { project: req.project._id }
  if (category) filter.category = category
  if (startDate || endDate) {
    filter.date = {}
    if (startDate) filter.date.$gte = new Date(startDate)
    if (endDate) filter.date.$lte = new Date(endDate)
  }
  if (search) {
    const safe = escapeRegex(search) // ← ReDoS fix
    const re = new RegExp(safe, 'i')
    filter.$or = [
      { personName: re },
      { notes: re },
      { tags: { $in: [re] } },
    ]
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 }
  const skip = (parseInt(page) - 1) * parseInt(limit)

  const [expenses, total] = await Promise.all([
    Expense.find(filter)
      .populate('addedBy', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Expense.countDocuments(filter),
  ])

  res.json({ status: 'success', expenses, total, page: parseInt(page), pages: Math.ceil(total / limit) })
}))

// ── POST /api/v1/expenses ─────────────────────────────────────────────────────
router.post('/', protect, uploadReceipt.single('receipt'), projectMember(), catchAsync(async (req, res) =>  {
  // Validate body fields (projectId already used by middleware — skip it in schema)
  const { personName, amount, category, date, notes, paymentMode, tags } = req.body

  if (!personName || !amount || !category || !date) {
    throw new AppError('personName, amount, category, and date are required', 400)
  }

  const expenseData = {
    project: req.project._id,
    addedBy: req.user._id,
    personName,
    amount: parseFloat(amount),
    category,
    date: new Date(date),
    notes,
    paymentMode,
    tags: tags ? JSON.parse(tags) : [],
  }

  if (req.file) {
    expenseData.receipt = {
      url: req.file.path,
      publicId: req.file.filename,
      filename: req.file.originalname,
    }
  }

  const expense = await Expense.create(expenseData)
  await expense.populate('addedBy', 'name email')
  res.status(201).json({ status: 'success', expense })
}))

// ── PATCH /api/v1/expenses/:id ────────────────────────────────────────────────
router.patch('/:id', protect, uploadReceipt.single('receipt'), catchAsync(async (req, res) => {
  const expense = await Expense.findById(req.params.id)
  if (!expense) throw new AppError('Expense not found', 404)

  // Verify project membership for the expense's project
  // (we can't use projectMember middleware here since projectId is on the doc, not the request)
  const Project = require('../models/Project')
  const project = await Project.findById(expense.project)
  const isMember = project?.members.some((m) => m.user.toString() === req.user._id.toString())
  if (!isMember) throw new AppError('Not a member of this project', 403)

  const { personName, amount, category, date, notes, paymentMode, tags } = req.body
  if (personName) expense.personName = personName
  if (amount) expense.amount = parseFloat(amount)
  if (category) expense.category = category
  if (date) expense.date = new Date(date)
  if (notes !== undefined) expense.notes = notes
  if (paymentMode) expense.paymentMode = paymentMode
  if (tags) expense.tags = JSON.parse(tags)

  if (req.file) {
    if (expense.receipt?.publicId) await deleteFile(expense.receipt.publicId)
    expense.receipt = {
      url: req.file.path,
      publicId: req.file.filename,
      filename: req.file.originalname,
    }
  }

  await expense.save()
  await expense.populate('addedBy', 'name email')
  res.json({ status: 'success', expense })
}))

// ── DELETE /api/v1/expenses/:id ───────────────────────────────────────────────
router.delete('/:id', protect, catchAsync(async (req, res) => {
  const expense = await Expense.findById(req.params.id)
  if (!expense) throw new AppError('Expense not found', 404)

  const Project = require('../models/Project')
  const project = await Project.findById(expense.project)
  const isMember = project?.members.some((m) => m.user.toString() === req.user._id.toString())
  if (!isMember) throw new AppError('Not a member of this project', 403)

  if (expense.receipt?.publicId) await deleteFile(expense.receipt.publicId)
  await expense.deleteOne()
  res.json({ status: 'success', message: 'Expense deleted' })
}))

// ── GET /api/v1/expenses/analytics/:projectId ─────────────────────────────────
router.get('/analytics/:projectId', protect, projectMember(), catchAsync(async (req, res) => {
  const [byCategory, byMonth, byVendor] = await Promise.all([
    Expense.aggregate([
      { $match: { project: req.project._id } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([
      { $match: { project: req.project._id } },
      { $group: {
        _id: { year: { $year: '$date' }, month: { $month: '$date' } },
        total: { $sum: '$amount' }, count: { $sum: 1 },
      }},
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Expense.aggregate([
      { $match: { project: req.project._id } },
      { $group: { _id: '$personName', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      { $limit: 10 },
    ]),
  ])
  res.json({ status: 'success', byCategory, byMonth, byVendor })
}))

// ── GET /api/v1/expenses/export/:projectId ────────────────────────────────────
// FIX: CSV injection — all cell values sanitized via sanitizeCsvCell()
router.get('/export/:projectId', protect, projectMember(), catchAsync(async (req, res) => {
  const expenses = await Expense.find({ project: req.project._id })
    .populate('addedBy', 'name')
    .sort({ date: -1 })
    .lean()

  const headers = ['Date', 'Person/Vendor', 'Category', 'Amount', 'Payment Mode', 'Added By', 'Notes']
  const rows = expenses.map((e) => [
    sanitizeCsvCell(new Date(e.date).toLocaleDateString('en-IN')),
    sanitizeCsvCell(e.personName),
    sanitizeCsvCell(e.category),
    sanitizeCsvCell(e.amount),
    sanitizeCsvCell(e.paymentMode),
    sanitizeCsvCell(e.addedBy?.name || ''),
    sanitizeCsvCell(e.notes || ''),
  ])

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${req.project.name}-expenses.csv"`)
  res.send(csv)
}))

module.exports = router
