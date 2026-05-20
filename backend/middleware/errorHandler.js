const logger = require('../utils/logger')

/**
 * Operational error — safe to expose message to client.
 * Programming errors (bugs) should NOT use this class.
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = true
    Error.captureStackTrace(this, this.constructor)
  }
}

/**
 * Wraps an async route handler so we don't need try/catch in every handler.
 * Usage: router.get('/path', catchAsync(async (req, res) => { ... }))
 */
const catchAsync = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

/**
 * Global Express error handler.
 * Returns sanitized messages in production — never leaks stack traces or
 * internal error details to the client.
 */
const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500

  // Always log full error server-side
  logger.error({
    err: { message: err.message, stack: err.stack },
    req: { method: req.method, url: req.url, userId: req.user?._id },
  }, 'Request error')

  // Mongoose: duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field'
    return res.status(400).json({ status: 'error', message: `${field} already in use` })
  }

  // Mongoose: validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message).join(', ')
    return res.status(400).json({ status: 'error', message: messages })
  }

  // Mongoose: bad ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({ status: 'error', message: 'Invalid ID format' })
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ status: 'error', message: 'Invalid token' })
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ status: 'error', message: 'Token expired' })
  }

  // Operational errors: safe to send message
  if (err.isOperational) {
    return res.status(err.statusCode).json({ status: 'error', message: err.message })
  }

  // Unknown/programming error: never expose internals in production
  if (process.env.NODE_ENV === 'production') {
    return res.status(500).json({ status: 'error', message: 'Something went wrong' })
  }

  // Development: send full detail
  return res.status(err.statusCode).json({
    status: 'error',
    message: err.message,
    stack: err.stack,
  })
}

module.exports = { AppError, catchAsync, globalErrorHandler }
