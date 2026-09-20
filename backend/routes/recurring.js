// backend/routes/recurring.js
const router = require('express').Router()
const RecurringExpense = require('../models/RecurringExpense')
const { protect, projectMember } = require('../middleware/auth')
const { catchAsync, AppError } = require('../middleware/errorHandler')
const { computeNextRunDate } = require('../utils/recurring')

// GET /api/v1/recurring-expenses?projectId=...
router.get('/', protect, projectMember(), catchAsync(async (req, res) => {
  const templates = await RecurringExpense.find({ project: req.project._id }).sort({ createdAt: -1 }).lean()
  res.json({ status: 'success', templates })
}))

// POST /api/v1/recurring-expenses
router.post('/', protect, projectMember(), catchAsync(async (req, res) => {
  if (req.memberRole === 'viewer') {
    throw new AppError('Viewers cannot create recurring expenses. Request edit access first.', 403)
  }
  const { personName, amount, category, paymentMode, notes, frequency, dayOfPeriod } = req.body

  if (!personName || !amount || !category || !frequency || dayOfPeriod === undefined) {
    throw new AppError('personName, amount, category, frequency, and dayOfPeriod are required', 400)
  }
  if (!['weekly', 'monthly'].includes(frequency)) {
    throw new AppError('frequency must be weekly or monthly', 400)
  }
  const parsedAmount = parseFloat(amount)
  if (isNaN(parsedAmount) || parsedAmount <= 0) throw new AppError('Amount must be a positive number', 400)

  const parsedDay = parseInt(dayOfPeriod)
  const maxDay = frequency === 'weekly' ? 6 : 28
  if (isNaN(parsedDay) || parsedDay < 0 || parsedDay > maxDay) {
    throw new AppError(`dayOfPeriod must be between 0 and ${maxDay} for ${frequency} templates`, 400)
  }

  const template = await RecurringExpense.create({
    project: req.project._id,
    createdBy: req.user._id,
    personName,
    amount: parsedAmount,
    category,
    paymentMode: paymentMode || 'Cash',
    notes,
    frequency,
    dayOfPeriod: parsedDay,
    nextRunDate: computeNextRunDate(frequency, parsedDay),
  })

  res.status(201).json({ status: 'success', template })
}))

// PATCH /api/v1/recurring-expenses/:id — toggle active/inactive
router.patch('/:id', protect, catchAsync(async (req, res) => {
  const template = await RecurringExpense.findById(req.params.id)
  if (!template) throw new AppError('Recurring expense template not found', 404)

  const Project = require('../models/Project')
  const project = await Project.findById(template.project)
  const membership = project?.members.find(m => m.user.toString() === req.user._id.toString())
  if (!membership || membership.role === 'viewer') {
    throw new AppError('You do not have permission to manage recurring expenses for this project', 403)
  }

  if (typeof req.body.active === 'boolean') template.active = req.body.active
  await template.save()
  res.json({ status: 'success', template })
}))

// DELETE /api/v1/recurring-expenses/:id
router.delete('/:id', protect, catchAsync(async (req, res) => {
  const template = await RecurringExpense.findById(req.params.id)
  if (!template) throw new AppError('Recurring expense template not found', 404)

  const Project = require('../models/Project')
  const project = await Project.findById(template.project)
  const membership = project?.members.find(m => m.user.toString() === req.user._id.toString())
  if (!membership || membership.role === 'viewer') {
    throw new AppError('You do not have permission to manage recurring expenses for this project', 403)
  }

  await RecurringExpense.findByIdAndDelete(req.params.id)
  res.json({ status: 'success', message: 'Recurring expense template deleted' })
}))

module.exports = router
