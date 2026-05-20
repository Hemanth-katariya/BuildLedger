const router = require('express').Router()
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const { protect } = require('../middleware/auth')
const { catchAsync, AppError } = require('../middleware/errorHandler')
const { validate, registerSchema, loginSchema, changePasswordSchema } = require('../validators')

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' })

// POST /api/v1/auth/register
router.post('/register', validate(registerSchema), catchAsync(async (req, res) => {
  const { name, email, password } = req.body
  const existing = await User.findOne({ email })
  if (existing) throw new AppError('Email already registered', 400)

  const user = await User.create({ name, email, password })
  const token = signToken(user._id)
  res.status(201).json({ status: 'success', token, user })
}))

// POST /api/v1/auth/login
router.post('/login', validate(loginSchema), catchAsync(async (req, res) => {
  const { email, password } = req.body
  const user = await User.findOne({ email })
  if (!user || !(await user.comparePassword(password))) {
    // Same message for both cases — don't reveal which field was wrong
    throw new AppError('Invalid email or password', 401)
  }
  const token = signToken(user._id)
  res.json({ status: 'success', token, user })
}))

// GET /api/v1/auth/me
router.get('/me', protect, (req, res) => {
  res.json({ status: 'success', user: req.user })
})

// PATCH /api/v1/auth/me
router.patch('/me', protect, catchAsync(async (req, res) => {
  const { name } = req.body
  if (!name || typeof name !== 'string' || !name.trim()) {
    throw new AppError('Name is required', 400)
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name: name.trim().slice(0, 100) },
    { new: true, runValidators: true }
  )
  res.json({ status: 'success', user })
}))

// PATCH /api/v1/auth/change-password
router.patch('/change-password', protect, validate(changePasswordSchema), catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body
  const user = await User.findById(req.user._id)
  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError('Current password is incorrect', 401)
  }
  user.password = newPassword
  await user.save()
  res.json({ status: 'success', message: 'Password changed successfully' })
}))

module.exports = router
