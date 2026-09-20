// backend/routes/expenses.js
const router   = require('express').Router()
const Expense  = require('../models/Expense')
const AuditLog = require('../models/AuditLog')                         // ✅ NEW
const { protect, projectMember } = require('../middleware/auth')
const { catchAsync, AppError }   = require('../middleware/errorHandler')
const { uploadReceipt, deleteFile } = require('../utils/cloudinary')
const { validate, createExpenseSchema, updateExpenseSchema } = require('../validators')
const { GoogleGenerativeAI } = require('@google/generative-ai')
const { notifyMany, notify } = require('../utils/notify')
const { sendExpensePendingEmail, sendExpenseReviewedEmail } = require('../utils/mailer')
const fs = require('fs')

// Ensure GEMINI_API_KEY is available
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy-key')
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const canManageRecord = (record, userId, role) =>
  ['owner', 'admin'].includes(role) || record.addedBy.toString() === userId.toString()

const parseTags = (tags) => {
  if (!tags) return []
  try {
    const parsed = JSON.parse(tags)
    if (!Array.isArray(parsed)) throw new Error('not an array')
    return parsed
  } catch {
    throw new AppError('Tags must be a JSON array', 400)
  }
}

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
  if (req.memberRole === 'viewer') {
    throw new AppError('Viewers cannot add expenses. Request edit access first.', 403)
  }
  const { personName, amount, category, date, notes, invoiceNumber, paymentMode, tags } = req.body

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

  const isPending = req.memberRole === 'member'
  const expenseData = {
    project: req.project._id,
    addedBy: req.user._id,
    personName,
    amount: parsedAmount,
    category,
    date: parsedDate,
    notes,
    invoiceNumber,
    paymentMode,
    tags: parseTags(tags),
    approvalStatus: isPending ? 'pending' : 'approved',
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

  if (isPending) {
    await req.project.populate('members.user', 'name email')
    const reviewers = req.project.members.filter((m) => ['owner', 'admin'].includes(m.role))
    const reviewerIds = reviewers.map((m) => (m.user._id || m.user).toString())

    notifyMany(reviewerIds, {
      project: req.project._id,
      type: 'expense.pending',
      message: `${req.user.name} submitted ₹${parsedAmount.toLocaleString('en-IN')} (${category}) for review`,
      link: `/projects/${req.project._id}/expenses`,
    })

    reviewers.forEach((m) => {
      if (m.user?.email) {
        sendExpensePendingEmail({
          toEmail: m.user.email,
          toName: m.user.name,
          submitterName: req.user.name,
          projectName: req.project.name,
          amount: parsedAmount,
          category,
        }).catch(() => {})
      }
    })
  }

  res.status(201).json({ status: 'success', expense })
}))

// ── POST /api/v1/expenses/parse-receipt ───────────────────────────────────────
// Extracts expense data from an uploaded receipt image using Gemini AI
router.post('/parse-receipt', protect, uploadReceipt.single('receipt'), catchAsync(async (req, res) => {
  if (!req.file) {
    throw new AppError('No receipt image uploaded', 400)
  }

  // Cloudinary gives us a URL, but Gemini requires base64 inline data for images, or a URI if uploaded to Google AI API.
  // Wait, uploadReceipt uses multer-storage-cloudinary. So req.file.path is a Cloudinary URL!
  // Gemini's inlineData needs the base64 bytes. We can either fetch the image from Cloudinary URL and convert to base64, 
  // or use an alternative approach. Fetching is simple.
  
  const axios = require('axios')
  const imageResponse = await axios.get(req.file.path, { responseType: 'arraybuffer' })
  const fileBase64 = Buffer.from(imageResponse.data, 'binary').toString('base64')
  const fileMimeType = req.file.mimetype || 'image/jpeg'

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })
  
  const prompt = `
    You are an AI assistant that extracts construction expense data from emails and receipts.
    Extract the following fields from the provided image:
    - personName: The vendor or person being paid (string).
    - amount: The numerical amount (number). Remove currency symbols.
    - category: Must be one of ["Labor", "Materials", "Equipment", "Transport", "Permits", "Miscellaneous"].
    - date: The date of the expense in YYYY-MM-DD format. If not found, use today's date.
    - notes: Any additional context or items purchased.

    Return ONLY a raw JSON object with these keys. Do not include markdown formatting like \`\`\`json.
  `

  let result
  try {
    result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: fileBase64,
          mimeType: fileMimeType
        }
      }
    ])
  } catch (error) {
    console.error('Gemini API Error:', error)
    // If it fails, we still have the uploaded file on Cloudinary, but we don't want to leave it orphaned.
    // However, the frontend might still want to use it for the manual form. We'll leave it.
    throw new AppError('Failed to analyze image with AI', 500)
  }

  let extractedData
  try {
    const jsonStr = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim()
    extractedData = JSON.parse(jsonStr)
  } catch (error) {
    console.error('Failed to parse Gemini response:', result.response.text())
    throw new AppError('Failed to parse expense data from receipt', 500)
  }

  // We return the extracted data, AND the receipt details so the frontend doesn't have to upload it again
  res.status(200).json({ 
    status: 'success', 
    extractedData,
    receipt: {
      url: req.file.path,
      publicId: req.file.filename,
      filename: req.file.originalname,
    }
  })
}))

// ── PATCH /api/v1/expenses/:id ────────────────────────────────────────────────
router.patch('/:id', protect, uploadReceipt.single('receipt'), catchAsync(async (req, res) => {
  const expense = await Expense.findById(req.params.id)
  if (!expense) throw new AppError('Expense not found', 404)

  const Project = require('../models/Project')
  const project = await Project.findById(expense.project)
  const membership = project?.members.find(m => m.user.toString() === req.user._id.toString())
  if (!membership) throw new AppError('Not a member of this project', 403)
  if (membership.role === 'viewer') {
    throw new AppError('Viewers cannot edit expenses. Request edit access first.', 403)
  }
  if (!canManageRecord(expense, req.user._id, membership.role)) {
    throw new AppError('You can only edit records you created', 403)
  }
  if (membership.role === 'member' && expense.approvalStatus === 'approved') {
    throw new AppError('Approved expenses can only be changed by an owner or admin', 403)
  }

  const { personName, amount, category, date, notes, invoiceNumber, paymentMode, tags } = req.body
  if (personName) expense.personName = personName
  if (amount !== undefined) {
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
  if (invoiceNumber !== undefined) expense.invoiceNumber = invoiceNumber
  if (paymentMode)        expense.paymentMode = paymentMode
  if (tags !== undefined) expense.tags        = parseTags(tags)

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

// ── PATCH /api/v1/expenses/:id/approval ──────────────────────────────────────
router.patch('/:id/approval', protect, catchAsync(async (req, res) => {
  const expense = await Expense.findById(req.params.id)
  if (!expense) throw new AppError('Expense not found', 404)

  const Project = require('../models/Project')
  const project = await Project.findById(expense.project)
  const membership = project?.members.find(m => m.user.toString() === req.user._id.toString())
  if (!membership || !['owner', 'admin'].includes(membership.role)) {
    throw new AppError('Only the project owner or an admin can review expenses', 403)
  }

  const { approvalStatus, rejectionReason } = req.body
  if (!['approved', 'rejected'].includes(approvalStatus)) {
    throw new AppError('approvalStatus must be approved or rejected', 400)
  }
  if (approvalStatus === 'rejected' && (!rejectionReason || !rejectionReason.trim())) {
    throw new AppError('A rejection reason is required', 400)
  }

  expense.approvalStatus = approvalStatus
  expense.reviewedBy = req.user._id
  expense.reviewedAt = new Date()
  expense.rejectionReason = approvalStatus === 'rejected' ? rejectionReason.trim() : undefined
  await expense.save()
  await expense.populate('addedBy', 'name email')

  await AuditLog.create({
    user: req.user._id, userEmail: req.user.email, action: `expense.${approvalStatus}`,
    resource: 'expense', resourceId: expense._id, projectId: expense.project, ip: req.ip,
  })

  notify({
    user: expense.addedBy._id,
    project: expense.project,
    type: approvalStatus === 'approved' ? 'expense.approved' : 'expense.rejected',
    message: approvalStatus === 'approved'
      ? `Your ₹${expense.amount.toLocaleString('en-IN')} expense (${expense.category}) was approved`
      : `Your ₹${expense.amount.toLocaleString('en-IN')} expense (${expense.category}) was rejected: ${expense.rejectionReason}`,
    link: `/projects/${expense.project}/expenses`,
  })

  if (expense.addedBy?.email) {
    sendExpenseReviewedEmail({
      toEmail: expense.addedBy.email,
      toName: expense.addedBy.name,
      amount: expense.amount,
      category: expense.category,
      approvalStatus,
      rejectionReason: expense.rejectionReason,
    }).catch(() => {})
  }

  res.json({ status: 'success', expense })
}))

// ── DELETE /api/v1/expenses/:id ───────────────────────────────────────────────
router.delete('/:id', protect, catchAsync(async (req, res) => {
  const expense = await Expense.findById(req.params.id)
  if (!expense) throw new AppError('Expense not found', 404)

  const Project = require('../models/Project')
  const project = await Project.findById(expense.project)
  const membership = project?.members.find(m => m.user.toString() === req.user._id.toString())
  if (!membership) throw new AppError('Not a member of this project', 403)
  if (!canManageRecord(expense, req.user._id, membership.role)) {
    throw new AppError('You can only delete records you created', 403)
  }
  if (membership.role === 'member' && expense.approvalStatus === 'approved') {
    throw new AppError('Approved expenses can only be deleted by an owner or admin', 403)
  }

  // Keep the receipt during the recovery window; a future permanent purge can
  // delete both the MongoDB record and its Cloudinary object together.
  await Expense.findByIdAndUpdate(req.params.id, { isDeleted: true, deletedAt: new Date() })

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
  const matchFilter = {
    project: req.project._id,
    isDeleted: { $ne: true },
    $or: [{ approvalStatus: 'approved' }, { approvalStatus: { $exists: false } }],
  }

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

  const totalAmount = expenses.reduce((s, e) => s + e.amount, 0)

  // A CA-ready file needs the payer's GSTIN and per-line invoice numbers, not
  // just a bare ledger — this metadata block plus the Invoice Number column
  // is what turns "a CSV" into something an accountant can actually file with.
  const metaLines = [
    `Project,${sanitizeCsvCell(req.project.name)}`,
    `GSTIN,${sanitizeCsvCell(req.project.gstin || 'Not set')}`,
    `Currency,${sanitizeCsvCell(req.project.currency)}`,
    `Total Amount,${sanitizeCsvCell(totalAmount)}`,
    `Exported On,${sanitizeCsvCell(new Date().toLocaleString('en-IN'))}`,
    '',
  ]

  const headers = ['Date', 'Person/Vendor', 'Category', 'Amount', 'Payment Mode', 'Invoice Number', 'Added By', 'Notes']
  const rows = expenses.map(e => [
    sanitizeCsvCell(new Date(e.date).toLocaleDateString('en-IN')),
    sanitizeCsvCell(e.personName),
    sanitizeCsvCell(e.category),
    sanitizeCsvCell(e.amount),
    sanitizeCsvCell(e.paymentMode),
    sanitizeCsvCell(e.invoiceNumber || ''),
    sanitizeCsvCell(e.addedBy?.name || ''),
    sanitizeCsvCell(e.notes || ''),
  ])

  const csv = [...metaLines, headers.join(','), ...rows.map(r => r.join(','))].join('\n')
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${req.project.name}-expenses.csv"`)
  res.send(csv)
}))

module.exports = router
