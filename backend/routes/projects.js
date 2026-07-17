const router = require('express').Router()
const { nanoid } = require('nanoid')
const Project = require('../models/Project')
const Expense = require('../models/Expense')
const { protect, projectMember } = require('../middleware/auth')
const { catchAsync, AppError } = require('../middleware/errorHandler')
const { validate, createProjectSchema, joinProjectSchema } = require('../validators')

// GET /api/v1/projects
// FIX: was N+1 (one aggregation per project). Now: one aggregation for all projects.
router.get('/', protect, catchAsync(async (req, res) => {
  const query = { 'members.user': req.user._id }
  if (req.query.archivedOnly === 'true') {
    query.isArchived = true
  } else if (req.query.includeArchived !== 'true') {
    query.isArchived = false
  }

  const projects = await Project.find(query)
    .populate('members.user', 'name email')
    .sort({ updatedAt: -1 })
    .lean()

  if (projects.length === 0) return res.json({ status: 'success', projects: [] })

  // Single aggregation grouped by project — O(1) DB round trips regardless of project count
  const projectIds = projects.map((p) => p._id)
  const totals = await Expense.aggregate([
    { $match: { project: { $in: projectIds } } },
    { $group: { _id: '$project', total: { $sum: '$amount' } } },
  ])
  const totalsMap = Object.fromEntries(totals.map((t) => [t._id.toString(), t.total]))

  const result = projects.map((p) => ({
    ...p,
    totalSpent: totalsMap[p._id.toString()] || 0,
  }))

  res.json({ status: 'success', projects: result })
}))

// POST /api/v1/projects
router.post('/', protect, validate(createProjectSchema), catchAsync(async (req, res) => {
  const project = await Project.create({
    ...req.body,
    members: [{ user: req.user._id, role: 'owner' }],
  })
  await project.populate('members.user', 'name email')
  res.status(201).json({ status: 'success', project })
}))

// GET /api/v1/projects/:projectId
router.get('/:projectId', protect, projectMember(), catchAsync(async (req, res) => {
  await req.project.populate('members.user', 'name email')

  const agg = await Expense.aggregate([
    { $match: { project: req.project._id, deletedAt: null } },
    { $group: { _id: '$category', total: { $sum: '$amount' } } },
  ])
  const categoryTotals = Object.fromEntries(agg.map((a) => [a._id, a.total]))
  const totalSpent = Object.values(categoryTotals).reduce((s, v) => s + v, 0)

  res.json({
    status: 'success',
    project: { ...req.project.toObject(), categoryTotals, totalSpent },
    role: req.memberRole,
  })
}))

// PATCH /api/v1/projects/:projectId
router.patch('/:projectId', protect, projectMember(['owner', 'admin']), catchAsync(async (req, res) => {
  const allowed = ['name', 'description', 'location', 'budget', 'currency']
  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([k]) => allowed.includes(k))
  )
  const project = await Project.findByIdAndUpdate(req.params.projectId, updates, {
    new: true, runValidators: true,
  }).populate('members.user', 'name email')
  res.json({ status: 'success', project })
}))

// POST /api/v1/projects/join
router.post('/join', protect, validate(joinProjectSchema), catchAsync(async (req, res) => {
  const { inviteCode } = req.body
  const project = await Project.findOne({ inviteCode: inviteCode.toUpperCase() })
  if (!project) throw new AppError('Invalid invite code', 404)

  const alreadyMember = project.members.some(
    (m) => m.user.toString() === req.user._id.toString()
  )
  if (alreadyMember) throw new AppError('You are already a member of this project', 400)

  project.members.push({ user: req.user._id, role: 'member' })
  await project.save()
  await project.populate('members.user', 'name email')
  res.json({ status: 'success', project })
}))

// POST /api/v1/projects/:projectId/regenerate-invite
router.post('/:projectId/regenerate-invite', protect, projectMember(['owner', 'admin']), catchAsync(async (req, res) => {
  const project = await Project.findByIdAndUpdate(
    req.params.projectId,
    { inviteCode: nanoid(8).toUpperCase() },
    { new: true }
  )
  res.json({ status: 'success', inviteCode: project.inviteCode })
}))

// DELETE /api/v1/projects/:projectId/members/:userId
router.delete('/:projectId/members/:userId', protect, projectMember(['owner', 'admin']), catchAsync(async (req, res) => {
  const project = req.project
  const target = project.members.find((m) => m.user.toString() === req.params.userId)
  if (!target) throw new AppError('Member not found', 404)
  if (target.role === 'owner') throw new AppError('Cannot remove the project owner', 403)

  project.members = project.members.filter((m) => m.user.toString() !== req.params.userId)
  await project.save()
  res.json({ status: 'success', message: 'Member removed' })
}))

// PATCH /api/v1/projects/:projectId/archive

router.patch('/:projectId/archive', protect, projectMember(['owner']), catchAsync(async (req, res) => {
  await Project.findByIdAndUpdate(req.params.projectId, {
    isArchived: true,
    deletedAt: new Date(),                                            
  })
  const AuditLog = require('../models/AuditLog')                     
  await AuditLog.create({                                             
    user:       req.user._id,
    userEmail:  req.user.email,
    action:     'project.archive',
    resource:   'project',
    resourceId: req.params.projectId,
    ip:         req.ip,
  })
  res.json({ status: 'success', message: 'Project archived' })
}))

// PATCH /api/v1/projects/:projectId/unarchive
router.patch('/:projectId/unarchive', protect, projectMember(['owner']), catchAsync(async (req, res) => {
  await Project.findByIdAndUpdate(req.params.projectId, {
    isArchived: false,
    deletedAt: null,
  })
  const AuditLog = require('../models/AuditLog')
  await AuditLog.create({
    user:       req.user._id,
    userEmail:  req.user.email,
    action:     'project.unarchive',
    resource:   'project',
    resourceId: req.params.projectId,
    ip:         req.ip,
  })
  res.json({ status: 'success', message: 'Project unarchived successfully' })
}))

module.exports = router
