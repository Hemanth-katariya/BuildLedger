// backend/routes/expenses.js
const router   = require('express').Router()
const Expense  = require('../models/Expense')
const AuditLog = require('../models/AuditLog')                         // ✅ NEW
const { protect, projectMember } = require('../middleware/auth')
const { catchAsync, AppError }   = require('../middleware/errorHandler')
const { uploadReceipt, deleteFile } = require('../utils/cloudinary')
const { validate, createExpenseSchema, updateExpenseSchema } = require('../validators')

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const sanitizeCsvCell = (value) => {
  const str = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(str)) return `'${str}`
  return str.includes(',') || str.includes('"') || str.includes('\n')
    ? `"${str.replace(/"/g, '""')}"` : str
}

// ── GET /api/v1/expenses ──────────────────────────────────────────────────────
router.get('/', protect, projectMember(), catchAsync(async (req, res) => {
  const {
    category, startDate, endDate, search,
    page = 1, sortBy = 'createdAt', sortOrder = 'desc',
  } = req.query
  const parsedPage  = Math.max(1, parseInt(page) || 1)
  const parsedLimit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 50))

  const filter = { project: req.project._id, deletedAt: null, isDeleted: { $ne: true } }
  if (category) filter.category = category
  if (startDate || endDate) {
    filter.date = {}
    if (startDate) filter.date.$gte = new Date(startDate)
    if (endDate)   filter.date.$lte = new Date(endDate)
  }
  if (search) {
    const safe = escapeRegex(search)
    const re = new RegExp(safe, 'i')
    filter.$or = [{ personName: re }, { notes: re }, { tags: { $in: [re] } }]
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 }
  const skip = (parsedPage - 1) * parsedLimit

  const [expenses, stats] = await Promise.all([
    Expense.find(filter)
      .populate('addedBy', 'name email')
      .sort(sort).skip(skip).limit(parsedLimit).lean(),
    Expense.aggregate([
      { $match: filter },
      { $group: { _id: null, count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } }
    ])
  ])

  const total = stats[0]?.count || 0
  const totalAmount = stats[0]?.totalAmount || 0

  res.json({ status: 'success', expenses, total, totalAmount, page: parsedPage, pages: Math.ceil(total / parsedLimit) })
}))

// ── POST /api/v1/expenses ─────────────────────────────────────────────────────
router.post('/', protect, projectMember(), uploadReceipt.single('receipt'), catchAsync(async (req, res) => {
  const { personName, amount, category, date, notes, paymentMode, tags } = req.body

  if (!personName || !amount || !category || !date) {
    throw new AppError('personName, amount, category, and date are required', 400)
  }

  const parsedAmount = parseFloat(amount)
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    throw new AppError('Amount must be a positive number', 400)
  }

  const parsedDate = new Date(date)
  if (isNaN(parsedDate.getTime())) {
    throw new AppError('Invalid date format', 400)
  }

  const expenseData = {
    project: req.project._id,
    addedBy: req.user._id,
    personName,
    amount: parsedAmount,
    category,
    date: parsedDate,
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

  const Project = require('../models/Project')
  const project = await Project.findById(expense.project)
  const isMember = project?.members.some(m => m.user.toString() === req.user._id.toString())
  if (!isMember) throw new AppError('Not a member of this project', 403)

  const { personName, amount, category, date, notes, paymentMode, tags } = req.body
  if (personName) expense.personName = personName
  if (amount) {
    const parsed = parseFloat(amount)
    if (isNaN(parsed) || parsed <= 0) throw new AppError('Amount must be a positive number', 400) // ✅ NEW
    expense.amount = parsed
  }
  if (category) expense.category = category
  if (date) {
    const parsedDate = new Date(date)
    if (isNaN(parsedDate.getTime())) throw new AppError('Invalid date format', 400)
    expense.date = parsedDate
  }
  if (notes !== undefined) expense.notes = notes
  if (paymentMode)        expense.paymentMode = paymentMode
  if (tags)               expense.tags        = JSON.parse(tags)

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
  const isMember = project?.members.some(m => m.user.toString() === req.user._id.toString())
  if (!isMember) throw new AppError('Not a member of this project', 403)

  // Delete receipt from Cloudinary (we still free the storage)
  if (expense.receipt?.publicId) await deleteFile(expense.receipt.publicId)

  // Soft delete — keep the MongoDB record
  await Expense.findByIdAndUpdate(req.params.id, { deletedAt: new Date() })

  // Write audit log so admin can see what was deleted
  await AuditLog.create({
    user:       req.user._id,
    userEmail:  req.user.email,
    action:     'expense.delete',
    resource:   'expense',
    resourceId: expense._id,
    projectId:  expense.project,
    meta: {
      amount:     expense.amount,
      category:   expense.category,
      personName: expense.personName,
      date:       expense.date,
    },
    ip: req.ip,
  })

  res.json({ status: 'success', message: 'Expense deleted' })
}))

// ── GET /api/v1/expenses/analytics/:projectId ─────────────────────────────────
router.get('/analytics/:projectId', protect, projectMember(), catchAsync(async (req, res) => {
  const matchFilter = { project: req.project._id, deletedAt: null }

  const [byCategory, byMonth, byVendor] = await Promise.all([
    Expense.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([
      { $match: matchFilter },
      { $group: {
        _id: { year: { $year: { $toDate: '$date' } }, month: { $month: { $toDate: '$date' } } },
        total: { $sum: '$amount' }, count: { $sum: 1 },
      }},
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Expense.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$personName', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      { $limit: 10 },
    ]),
  ])
  res.json({ status: 'success', byCategory, byMonth, byVendor })
}))

// ── GET /api/v1/expenses/export/:projectId ────────────────────────────────────
router.get('/export/:projectId', protect, projectMember(), catchAsync(async (req, res) => {
  const expenses = await Expense.find({ project: req.project._id, deletedAt: null })
    .populate('addedBy', 'name')
    .sort({ createdAt: -1 })
    .lean()

  const headers = ['Date', 'Person/Vendor', 'Category', 'Amount', 'Payment Mode', 'Added By', 'Notes']
  const rows = expenses.map(e => [
    sanitizeCsvCell(new Date(e.date).toLocaleDateString('en-IN')),
    sanitizeCsvCell(e.personName),
    sanitizeCsvCell(e.category),
    sanitizeCsvCell(e.amount),
    sanitizeCsvCell(e.paymentMode),
    sanitizeCsvCell(e.addedBy?.name || ''),
    sanitizeCsvCell(e.notes || ''),
  ])

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${req.project.name}-expenses.csv"`)
  res.send(csv)
}))

module.exports = router