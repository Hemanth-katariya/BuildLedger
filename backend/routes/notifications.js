// backend/routes/notifications.js
const router = require('express').Router()
const Notification = require('../models/Notification')
const { protect } = require('../middleware/auth')
const { catchAsync } = require('../middleware/errorHandler')

// GET /api/v1/notifications?unreadOnly=true&limit=20
router.get('/', protect, catchAsync(async (req, res) => {
  const { unreadOnly, limit = 20, page = 1 } = req.query
  const filter = { user: req.user._id }
  if (unreadOnly === 'true') filter.read = false

  const parsedLimit = Math.max(1, Math.min(100, parseInt(limit) || 20))
  const skip = (Math.max(1, parseInt(page) || 1) - 1) * parsedLimit

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parsedLimit).lean(),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ])

  res.json({ status: 'success', notifications, unreadCount })
}))

// PATCH /api/v1/notifications/read-all
router.patch('/read-all', protect, catchAsync(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true })
  res.json({ status: 'success' })
}))

// PATCH /api/v1/notifications/:id/read
router.patch('/:id/read', protect, catchAsync(async (req, res) => {
  await Notification.updateOne(
    { _id: req.params.id, user: req.user._id },
    { read: true }
  )
  res.json({ status: 'success' })
}))

module.exports = router
