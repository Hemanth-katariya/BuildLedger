// backend/routes/auth.js
const router = require('express').Router()
const jwt    = require('jsonwebtoken')
const crypto = require('crypto')
const User   = require('../models/User')
const { protect }  = require('../middleware/auth')
const { catchAsync, AppError } = require('../middleware/errorHandler')
const { validate, registerSchema, loginSchema, changePasswordSchema } = require('../validators')
const { sendPasswordResetEmail } = require('../utils/mailer')

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '30d' })

// Lazily constructed — GOOGLE_CLIENT_ID is optional, so Google Sign-In is only
// wired up when the founder has actually created an OAuth client and set it.
let googleClient = null
const getGoogleClient = () => {
  if (!process.env.GOOGLE_CLIENT_ID) return null
  if (!googleClient) {
    const { OAuth2Client } = require('google-auth-library')
    googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
  }
  return googleClient
}

// POST /api/v1/auth/register
router.post('/register', validate(registerSchema), catchAsync(async (req, res) => {
  const { name, email, password } = req.body
  const existing = await User.findOne({ email })
  if (existing) throw new AppError('Email already registered', 400)
  const isAdmin = email.toLowerCase() === 'buildledger26@gmail.com'
  const user  = await User.create({ name, email, password, isAdmin })
  const token = signToken(user._id)
  res.status(201).json({ status: 'success', token, user })
}))

// POST /api/v1/auth/login
router.post('/login', validate(loginSchema), catchAsync(async (req, res) => {
  const { email, password } = req.body
  const user = await User.findOne({ email })
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401)
  }
  if (email.toLowerCase() === 'buildledger26@gmail.com' && !user.isAdmin) {
    user.isAdmin = true
    await user.save()
  }
  const token = signToken(user._id)
  res.json({ status: 'success', token, user })
}))

// GET /api/v1/auth/me
router.get('/me', protect, (req, res) => {
  res.json({ status: 'success', user: req.user })
})

// POST /api/v1/auth/refresh-token
// Silently issues a fresh 30-day token so active users never get logged out
router.post('/refresh-token', protect, (req, res) => {
  const freshToken = signToken(req.user._id)
  res.json({ status: 'success', token: freshToken })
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

// DELETE /api/v1/auth/me
router.delete('/me', protect, catchAsync(async (req, res) => {
  await User.findByIdAndDelete(req.user._id)
  res.json({ status: 'success', message: 'Account deleted successfully' })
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

// Sends a reset email.
router.post('/forgot-password', catchAsync(async (req, res) => {
  const { email } = req.body
  if (!email || typeof email !== 'string') throw new AppError('Email is required', 400)

  const cleanEmail = email.trim().toLowerCase()
  const user = await User.findOne({ email: cleanEmail })
  if (!user) {
    return res.json({ status: 'success', message: 'If that email is registered, a reset link was sent.' })
  }

  // Generate a random token, hash it before saving
  const plainToken = crypto.randomBytes(32).toString('hex')
  const hashedToken = crypto.createHash('sha256').update(plainToken).digest('hex')

  user.resetToken       = hashedToken
  user.resetTokenExpiry = Date.now() + 60 * 60 * 1000  // 1 hour from now
  await user.save({ validateBeforeSave: false })

  const clientUrl = (req.headers.origin || process.env.CLIENT_URL || 'https://build-ledger-tracker.vercel.app').replace(/\/$/, '')
  const resetUrl = `${clientUrl}/reset-password/${plainToken}`

  const result = await sendPasswordResetEmail(user.email, resetUrl)

  if (!result.sent) {
    user.resetToken       = undefined
    user.resetTokenExpiry = undefined
    await user.save({ validateBeforeSave: false })

    throw new AppError(
      result.skipped
        ? 'Email service is not configured. Please contact support.'
        : `Failed to send reset email: ${result.error || 'Please try again.'}`,
      502
    )
  }

  res.json({ status: 'success', message: 'Password reset link sent to your email.' })
}))

// Validates the token and sets the new password.
router.post('/reset-password/:token', catchAsync(async (req, res) => {
  const { password } = req.body
  if (!password || password.length < 6) {
    throw new AppError('Password must be at least 6 characters', 400)
  }

  // Hash the incoming token to compare with what's stored
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex')

  // Find user with matching hash AND token not yet expired
  const user = await User.findOne({
    resetToken:       hashedToken,
    resetTokenExpiry: { $gt: Date.now() },
  }).select('+resetToken +resetTokenExpiry')

  if (!user) throw new AppError('Reset link is invalid or has expired', 400)

  // Set new password, clear the reset fields
  user.password         = password
  user.resetToken       = undefined
  user.resetTokenExpiry = undefined
  await user.save()

  // Log them in immediately
  const token = signToken(user._id)
  res.json({ status: 'success', token, message: 'Password reset successfully' })
}))

// POST /api/v1/auth/google
// Frontend obtains an ID token via Google Identity Services and posts it here.
// We verify it server-side (never trust a client-decoded token) and either
// log an existing user in or create a new password-less account.
router.get('/google/status', (req, res) => {
  res.json({ status: 'success', enabled: Boolean(process.env.GOOGLE_CLIENT_ID) })
})

router.post('/google', catchAsync(async (req, res) => {
  const client = getGoogleClient()
  if (!client) throw new AppError('Google Sign-In is not configured on this server', 501)

  const { credential } = req.body
  if (!credential) throw new AppError('Missing Google credential', 400)

  let payload
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID })
    payload = ticket.getPayload()
  } catch (err) {
    throw new AppError('Invalid or expired Google credential', 401)
  }

  const { sub: googleId, email, name, email_verified: emailVerified } = payload
  if (!emailVerified) throw new AppError('Google account email is not verified', 401)

  let user = await User.findOne({ $or: [{ googleId }, { email: email.toLowerCase() }] })

  if (!user) {
    const isAdmin = email.toLowerCase() === 'buildledger26@gmail.com'
    user = await User.create({ name, email: email.toLowerCase(), googleId, isAdmin })
  } else if (!user.googleId) {
    // Existing password account signing in with Google for the first time — link it.
    user.googleId = googleId
    await user.save({ validateBeforeSave: false })
  }

  const token = signToken(user._id)
  res.json({ status: 'success', token, user })
}))

module.exports = router