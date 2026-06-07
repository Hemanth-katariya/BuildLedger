// backend/routes/admin.js
const router   = require('express').Router()
const User     = require('../models/User')
const Project  = require('../models/Project')
const Expense  = require('../models/Expense')
const Document = require('../models/Document')
const AuditLog = require('../models/AuditLog')
const { protect }    = require('../middleware/auth')
const adminOnly      = require('../middleware/adminOnly')
const { catchAsync } = require('../middleware/errorHandler')

// Every admin route requires: valid JWT + isAdmin: true
router.use(protect, adminOnly)

// ── GET /api/v1/admin/stats ───────────────────────────────────────────────────
// Returns totals: users, projects, expenses, documents, total money spent
router.get('/stats', catchAsync(async (req, res) => {
  const [users, projects, expenses, documents, amountAgg] = await Promise.all([
    User.countDocuments(),
    Project.countDocuments({ deletedAt: null }),
    Expense.countDocuments({ deletedAt: null }),
    Document.countDocuments({ deletedAt: null }),
    Expense.aggregate([
      { $match: { deletedAt: null } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ])
  res.json({
    status: 'success',
    stats: {
      users,
      projects,
      expenses,
      documents,
      totalExpenseAmount: amountAgg[0]?.total || 0,
    },
  })
}))

// ── GET /api/v1/admin/users ───────────────────────────────────────────────────
// List all users. Supports ?search=name/email&page=1&limit=50
router.get('/users', catchAsync(async (req, res) => {
  const { page = 1, limit = 50, search } = req.query
  const filter = {}
  if (search) {
    filter.$or = [
      { name:  { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ]
  }
  const skip = (parseInt(page) - 1) * parseInt(limit)
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
    User.countDocuments(filter),
  ])
  res.json({ status: 'success', users, total, page: parseInt(page) })
}))

// ── GET /api/v1/admin/projects ────────────────────────────────────────────────
// List all projects. ?includeDeleted=true shows archived/deleted ones too.
router.get('/projects', catchAsync(async (req, res) => {
  const { includeDeleted = 'false', page = 1, limit = 50 } = req.query
  const filter = includeDeleted === 'true' ? {} : { deletedAt: null }
  const skip = (parseInt(page) - 1) * parseInt(limit)
  const [projects, total] = await Promise.all([
    Project.find(filter)
      .populate('members.user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Project.countDocuments(filter),
  ])
  res.json({ status: 'success', projects, total })
}))

// ── GET /api/v1/admin/projects/:id/expenses ───────────────────────────────────
// All expenses for a project — including ones the user soft-deleted.
router.get('/projects/:id/expenses', catchAsync(async (req, res) => {
  const { includeDeleted = 'true' } = req.query
  const filter = { project: req.params.id }
  if (includeDeleted !== 'true') filter.deletedAt = null
  const expenses = await Expense.find(filter)
    .populate('addedBy', 'name email')
    .sort({ date: -1 })
    .lean()
  res.json({ status: 'success', expenses })
}))

// ── GET /api/v1/admin/projects/:id/documents ─────────────────────────────────
// All documents for a project — including deleted ones.
router.get('/projects/:id/documents', catchAsync(async (req, res) => {
  const { includeDeleted = 'true' } = req.query
  const filter = { project: req.params.id }
  if (includeDeleted !== 'true') filter.deletedAt = null
  const documents = await Document.find(filter)
    .populate('uploadedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean()
  res.json({ status: 'success', documents })
}))

// ── GET /api/v1/admin/audit ───────────────────────────────────────────────────
// Full audit log. Filter by ?userId=&projectId=&action=
router.get('/audit', catchAsync(async (req, res) => {
  const { userId, projectId, action, page = 1, limit = 100 } = req.query
  const filter = {}
  if (userId)    filter.user      = userId
  if (projectId) filter.projectId = projectId
  if (action)    filter.action    = action
  const skip = (parseInt(page) - 1) * parseInt(limit)
  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
    AuditLog.countDocuments(filter),
  ])
  res.json({ status: 'success', logs, total })
}))

// ── PATCH /api/v1/admin/users/:id/make-admin ─────────────────────────────────
// Grant admin access to any user.
router.patch('/users/:id/make-admin', catchAsync(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isAdmin: true },
    { new: true }
  )
  if (!user) return res.status(404).json({ status: 'error', message: 'User not found' })
  res.json({ status: 'success', user })
}))

// ── DELETE /api/v1/admin/users/:id ───────────────────────────────────────────
// Hard-delete a user account (their project data stays for other members).
router.delete('/users/:id', catchAsync(async (req, res) => {
  await User.findByIdAndDelete(req.params.id)
  await AuditLog.create({
    user: req.user._id,
    userEmail: req.user.email,
    action: 'admin.user.delete',
    resource: 'user',
    resourceId: req.params.id,
    ip: req.ip,
  })
  res.json({ status: 'success', message: 'User deleted' })
}))

module.exports = router