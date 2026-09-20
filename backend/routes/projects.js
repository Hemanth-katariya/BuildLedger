const router = require('express').Router()
const { nanoid } = require('nanoid')
const Project = require('../models/Project')
const Expense = require('../models/Expense')
const AuditLog = require('../models/AuditLog')
const { protect, projectMember } = require('../middleware/auth')
const { catchAsync, AppError } = require('../middleware/errorHandler')
const { validate, createProjectSchema, joinProjectSchema } = require('../validators')
const { sendMemberJoinedEmail } = require('../utils/mailer')
const { notify, notifyMany } = require('../utils/notify')

const officialExpensesFor = (project) => ({
  project,
  isDeleted: { $ne: true },
  $or: [{ approvalStatus: 'approved' }, { approvalStatus: { $exists: false } }],
})

const ownerAndAdminIds = (project) =>
  project.members
    .filter((m) => ['owner', 'admin'].includes(m.role))
    .map((m) => (m.user._id || m.user).toString())

// GET /api/v1/projects
// FIX: was N+1 (one aggregation per project). Now: one aggregation for all projects.
router.get('/', protect, catchAsync(async (req, res) => {
  const query = { 'members.user': req.user._id }
  if (req.query.archivedOnly === 'true') query.isArchived = true
  else if (req.query.includeArchived !== 'true') query.isArchived = false
  const projects = await Project.find(query)
    .populate('members.user', 'name email')
    .sort({ updatedAt: -1 })
    .lean()

  if (projects.length === 0) return res.json({ status: 'success', projects: [] })

  // Single aggregation grouped by project
  const projectIds = projects.map((p) => p._id)
  const totals = await Expense.aggregate([
    { $match: officialExpensesFor({ $in: projectIds }) },
    { $group: { _id: '$project', total: { $sum: '$amount' } } },
  ])
  const totalsMap = Object.fromEntries(totals.map((t) => [t._id.toString(), t.total]))

  const result = projects.map((p) => ({
    ...p,
    totalSpent: totalsMap[p._id.toString()] || 0,
  }))

  res.json({ status: 'success', projects: result })
}))

// GET /api/v1/projects/summary
// Cross-project rollup for a user managing several concurrent projects at once —
// total budget/spend across everything they're a member of, plus this month's spend.
// Registered before /:projectId so Express doesn't treat "summary" as an id.
router.get('/summary', protect, catchAsync(async (req, res) => {
  const projects = await Project.find({ 'members.user': req.user._id, isArchived: false }).lean()
  if (projects.length === 0) {
    return res.json({ status: 'success', summary: { projectCount: 0, totalBudget: 0, totalSpent: 0, spentThisMonth: 0 } })
  }

  const projectIds = projects.map((p) => p._id)
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const [totals, monthTotals] = await Promise.all([
    Expense.aggregate([
      { $match: officialExpensesFor({ $in: projectIds }) },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: { ...officialExpensesFor({ $in: projectIds }), date: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ])

  res.json({
    status: 'success',
    summary: {
      projectCount: projects.length,
      totalBudget: projects.reduce((s, p) => s + (p.budget || 0), 0),
      totalSpent: totals[0]?.total || 0,
      spentThisMonth: monthTotals[0]?.total || 0,
    },
  })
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
  await req.project.populate('accessRequests.user', 'name email')
  await req.project.populate('joinRequests.user', 'name email')

  const agg = await Expense.aggregate([
    { $match: officialExpensesFor(req.project._id) },
    { $group: { _id: '$category', total: { $sum: '$amount' } } },
  ])
  const categoryTotals = Object.fromEntries(agg.map((a) => [a._id, a.total]))
  const totalSpent = Object.values(categoryTotals).reduce((s, v) => s + v, 0)

  res.json({
    status: 'success',
    // flattenMaps: true — without it, categoryBudgets (a Mongoose Map) silently
    // serializes to {} once spread into a plain object.
    project: { ...req.project.toObject({ flattenMaps: true }), categoryTotals, totalSpent },
    role: req.memberRole,
  })
}))

// GET /api/v1/projects/:projectId/audit-log
// Surfaces the same AuditLog data the platform admin panel sees, scoped to this
// project, for the people who actually need it when a payment is disputed.
router.get('/:projectId/audit-log', protect, projectMember(['owner', 'admin']), catchAsync(async (req, res) => {
  const { limit = 100 } = req.query
  const logs = await AuditLog.find({ projectId: req.params.projectId })
    .sort({ createdAt: -1 })
    .limit(Math.max(1, Math.min(500, parseInt(limit) || 100)))
    .lean()
  res.json({ status: 'success', logs })
}))

// PATCH /api/v1/projects/:projectId
router.patch('/:projectId', protect, projectMember(['owner']), catchAsync(async (req, res) => {
  const allowed = ['name', 'description', 'location', 'budget', 'currency', 'gstin', 'requireJoinApproval']
  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([k]) => allowed.includes(k))
  )

  if (req.body.categoryBudgets && typeof req.body.categoryBudgets === 'object') {
    const clean = {}
    for (const [key, value] of Object.entries(req.body.categoryBudgets)) {
      if (!Project.CATEGORY_KEYS.includes(key)) continue
      const num = Number(value)
      if (!Number.isFinite(num) || num < 0) continue
      clean[key] = num
    }
    updates.categoryBudgets = clean
  }

  const project = await Project.findByIdAndUpdate(req.params.projectId, updates, {
    new: true, runValidators: true,
  }).populate('members.user', 'name email')
  res.json({ status: 'success', project: project.toObject({ flattenMaps: true }) })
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

  // Gated join: queue a request instead of granting instant viewer access.
  if (project.requireJoinApproval) {
    const existingRequest = project.joinRequests.find(
      (r) => r.user.toString() === req.user._id.toString() && r.status === 'pending'
    )
    if (existingRequest) throw new AppError('You already have a pending request to join this project', 400)

    project.joinRequests.push({ user: req.user._id })
    await project.save()

    await notifyMany(ownerAndAdminIds(project), {
      project: project._id,
      type: 'join_request.created',
      message: `${req.user.name} requested to join "${project.name}"`,
      link: `/projects/${project._id}/settings`,
    })

    return res.json({
      status: 'pending',
      message: 'Your request to join was sent to the project owner for approval.',
    })
  }

  project.members.push({ user: req.user._id, role: 'viewer' })
  await project.save()
  await project.populate('members.user', 'name email')

  // Notify the project owner — fire-and-forget so email failure never breaks the join
  const ownerMember = project.members.find((m) => m.role === 'owner')
  if (ownerMember?.user) {
    sendMemberJoinedEmail({
      ownerEmail:  ownerMember.user.email,
      ownerName:   ownerMember.user.name,
      joinerName:  req.user.name,
      joinerEmail: req.user.email,
      projectName: project.name,
    }).catch(() => {
      // Already logged inside sendMemberJoinedEmail; swallow here to avoid unhandled rejection
    })
    notify({
      user: ownerMember.user._id,
      project: project._id,
      type: 'member.joined',
      message: `${req.user.name} joined "${project.name}"`,
      link: `/projects/${project._id}/settings`,
    })
  }

  res.json({ status: 'success', project })
}))

// PATCH /api/v1/projects/:projectId/join-requests/:requestId
// Owner or admin approves/rejects a pending request to join the project itself.
router.patch('/:projectId/join-requests/:requestId', protect, projectMember(['owner', 'admin']), catchAsync(async (req, res) => {
  const { status } = req.body
  if (!['approved', 'rejected'].includes(status)) {
    throw new AppError('status must be approved or rejected', 400)
  }
  const project = req.project
  const joinReq = project.joinRequests.id(req.params.requestId)
  if (!joinReq) throw new AppError('Join request not found', 404)
  if (joinReq.status !== 'pending') throw new AppError('This request has already been reviewed', 400)

  joinReq.status = status
  if (status === 'approved') {
    const alreadyMember = project.members.some((m) => m.user.toString() === joinReq.user.toString())
    if (!alreadyMember) project.members.push({ user: joinReq.user, role: 'viewer' })
  }

  await project.save()
  await project.populate('members.user', 'name email')
  await project.populate('joinRequests.user', 'name email')

  notify({
    user: joinReq.user,
    project: project._id,
    type: 'join_request.reviewed',
    message: status === 'approved'
      ? `Your request to join "${project.name}" was approved`
      : `Your request to join "${project.name}" was rejected`,
    link: `/projects/${project._id}/dashboard`,
  })

  res.json({ status: 'success', project: project.toObject({ flattenMaps: true }) })
}))

// POST /api/v1/projects/:projectId/request-access
// Viewer submits a request to be promoted to 'member'
router.post('/:projectId/request-access', protect, projectMember(), catchAsync(async (req, res) => {
  if (req.memberRole !== 'viewer') {
    throw new AppError('Only viewers can request edit access', 400)
  }
  const project = req.project

  // Only one active pending request at a time
  const existing = project.accessRequests.find(
    r => r.user.toString() === req.user._id.toString() && r.status === 'pending'
  )
  if (existing) throw new AppError('You already have a pending access request', 400)

  project.accessRequests.push({
    user: req.user._id,
    message: (req.body.message || '').slice(0, 300),
  })
  await project.save()
  await project.populate('accessRequests.user', 'name email')

  await notifyMany(ownerAndAdminIds(project), {
    project: project._id,
    type: 'access_request.created',
    message: `${req.user.name} requested edit access to "${project.name}"`,
    link: `/projects/${project._id}/settings`,
  })

  res.json({ status: 'success', accessRequests: project.accessRequests })
}))

// PATCH /api/v1/projects/:projectId/access-requests/:requestId
// Owner or admin approves/rejects a viewer's request
router.patch('/:projectId/access-requests/:requestId', protect, projectMember(['owner', 'admin']), catchAsync(async (req, res) => {
  const { status } = req.body
  if (!['approved', 'rejected'].includes(status)) {
    throw new AppError('status must be approved or rejected', 400)
  }
  const project = req.project
  const accessReq = project.accessRequests.id(req.params.requestId)
  if (!accessReq) throw new AppError('Access request not found', 404)
  if (accessReq.status !== 'pending') throw new AppError('This request has already been reviewed', 400)

  accessReq.status = status

  if (status === 'approved') {
    const member = project.members.find(
      m => (m.user._id || m.user).toString() === accessReq.user.toString()
    )
    if (member) member.role = 'member'
  }

  await project.save()
  await project.populate('accessRequests.user', 'name email')
  await project.populate('members.user', 'name email')

  notify({
    user: accessReq.user,
    project: project._id,
    type: 'access_request.reviewed',
    message: status === 'approved'
      ? `Your edit-access request for "${project.name}" was approved`
      : `Your edit-access request for "${project.name}" was rejected`,
    link: `/projects/${project._id}/settings`,
  })

  res.json({ status: 'success', project: project.toObject({ flattenMaps: true }) })
}))

// POST /api/v1/projects/:projectId/regenerate-invite
router.post('/:projectId/regenerate-invite', protect, projectMember(['owner']), catchAsync(async (req, res) => {
  const project = await Project.findByIdAndUpdate(
    req.params.projectId,
    { inviteCode: nanoid(8).toUpperCase() },
    { new: true }
  )
  res.json({ status: 'success', inviteCode: project.inviteCode })
}))

// PATCH /api/v1/projects/:projectId/members/:userId/role
router.patch('/:projectId/members/:userId/role', protect, projectMember(['owner', 'admin']), catchAsync(async (req, res) => {
  const { role } = req.body
  const validRoles = ['viewer', 'member', 'admin']
  if (!validRoles.includes(role)) throw new AppError(`Invalid role. Must be one of: ${validRoles.join(', ')}`, 400)

  const project = req.project
  const target = project.members.find((m) => (m.user._id || m.user).toString() === req.params.userId)
  if (!target) throw new AppError('Member not found', 404)
  if (target.role === 'owner') throw new AppError('Cannot change the owner\'s role', 403)

  // Admins cannot promote/demote other admins (only owner can)
  if (req.memberRole === 'admin' && (target.role === 'admin' || role === 'admin')) {
    throw new AppError('Only the owner can change admin roles', 403)
  }

  target.role = role
  await project.save()
  await project.populate('members.user', 'name email')
  res.json({ status: 'success', project })
}))

// DELETE /api/v1/projects/:projectId/members/:userId
router.delete('/:projectId/members/:userId', protect, projectMember(['owner']), catchAsync(async (req, res) => {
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
  await Project.findByIdAndUpdate(req.params.projectId, { isArchived: true })
  await AuditLog.create({
    user:       req.user._id,
    userEmail:  req.user.email,
    action:     'project.archive',
    resource:   'project',
    resourceId: req.params.projectId,
    projectId:  req.params.projectId,
    ip:         req.ip,
  })
  res.json({ status: 'success', message: 'Project archived' })
}))

router.patch('/:projectId/unarchive', protect, projectMember(['owner']), catchAsync(async (req, res) => {
  await Project.findByIdAndUpdate(req.params.projectId, { isArchived: false })
  res.json({ status: 'success', message: 'Project unarchived' })
}))

module.exports = router
