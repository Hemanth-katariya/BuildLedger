// backend/server.js
require('dotenv').config()

const validateEnv = require('./utils/validateEnv')
validateEnv()

const express    = require('express')
const cors       = require('cors')
const helmet     = require('helmet')
const rateLimit  = require('express-rate-limit')
const mongoose   = require('mongoose')
const pinoHttp   = require('pino-http')
const logger     = require('./utils/logger')
const { globalErrorHandler, AppError } = require('./middleware/errorHandler')

const authRoutes         = require('./routes/auth')
const projectRoutes      = require('./routes/projects')
const expenseRoutes      = require('./routes/expenses')
const documentRoutes     = require('./routes/documents')
const vendorRoutes       = require('./routes/vendors')
const adminRoutes        = require('./routes/admin')
const inboundRoutes      = require('./routes/inbound') // ✅ NEW
const notificationRoutes = require('./routes/notifications')
const recurringRoutes    = require('./routes/recurring')
const botShield      = require('./middleware/botShield')
const { startRecurringExpenseJob } = require('./utils/recurringJob')

const app = express()

// ── Trust Proxy ───────────────────────────────────────────────────────────────
// Required behind reverse proxies (Render, Vercel, Railway, Cloudflare, etc.)
// so Express and express-rate-limit read the client's real IP from X-Forwarded-For
app.set('trust proxy', 1)

// ── Security headers ──────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', env: process.env.NODE_ENV }))

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      'script-src':  ["'self'", 'https://www.googletagmanager.com', 'https://www.google-analytics.com'],
      'img-src':     ["'self'", 'data:', 'https://www.google-analytics.com'],
      'connect-src': ["'self'", 'https://www.google-analytics.com', 'https://region1.google-analytics.com'],
    },
  },
}))

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = [process.env.CLIENT_URL]
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.push('http://localhost:5173')
}
app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (curl, Postman, direct browser URL, Render health checks)
    if (!origin) return cb(null, true)
    if (allowedOrigins.includes(origin)) return cb(null, true)
    if (process.env.NODE_ENV !== 'production' && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
      return cb(null, true)
    }
    cb(new Error(`CORS: origin ${origin} not allowed`))
  },
  credentials: true,
}))

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }))

// ── HTTP logging ──────────────────────────────────────────────────────────────
app.use(pinoHttp({ logger, autoLogging: process.env.NODE_ENV !== 'test' }))

// ── Rate limiting ─────────────────────────────────────────────────────────────
const isProd = process.env.NODE_ENV === 'production'

// Key generator: If request has an Authorization Bearer token, rate-limit per user token.
// If unauthenticated, fallback to client IP.
// This prevents multiple users on the same Wi-Fi / IP (e.g. at a job site) from sharing the same quota.
const getRateLimitKey = (req) => {
  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7)
  }
  return req.ip
}

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 3000 : 10000,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, default: false },
  keyGenerator: getRateLimitKey,
  // Do not count background notification polling against normal user action quota
  skip: (req) => {
    return req.baseUrl === '/api/v1/notifications' ||
           req.path?.startsWith('/notifications') ||
           req.originalUrl?.includes('/api/v1/notifications')
  },
  message: { status: 'error', message: 'Too many requests, please try again later.' },
})

const notifLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 1500 : 5000,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, default: false },
  keyGenerator: getRateLimitKey,
  message: { status: 'error', message: 'Too many notification requests.' },
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 100 : 5000,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, default: false },
  message: { status: 'error', message: 'Too many auth attempts, please try again later.' },
})
// ✅ NEW — stricter limit just for password reset emails (5 per hour in prod, 100 in dev)
const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isProd ? 5 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, default: false },
  message: { status: 'error', message: 'Too many reset requests. Try again in 1 hour.' },
})

app.use('/api/v1', limiter)
app.use('/api/v1/notifications', notifLimiter)
app.use('/api/v1/auth/login', authLimiter, botShield)
app.use('/api/v1/auth/register', authLimiter, botShield)
app.use('/api/v1/auth/forgot-password', resetLimiter)                  // ✅ NEW

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/v1/auth',      authRoutes)
app.use('/api/v1/projects',  projectRoutes)
app.use('/api/v1/expenses',  expenseRoutes)
app.use('/api/v1/documents', documentRoutes)
app.use('/api/v1/vendors',   vendorRoutes)
app.use('/api/v1/admin',     adminRoutes)
app.use('/api/v1/inbound',   inboundRoutes)                              // ✅ NEW
app.use('/api/v1/notifications',     notificationRoutes)
app.use('/api/v1/recurring-expenses', recurringRoutes)

// ── Health check ──────────────────────────────────────────────────────────────
// app.get('/health', (req, res) => res.json({ status: 'ok', env: process.env.NODE_ENV }))

// ── 404 ───────────────────────────────────────────────────────────────────────
app.all('*', (req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404))
})

// ── Global error handler ──────────────────────────────────────────────────────
app.use(globalErrorHandler)

// ── Database + start server ───────────────────────────────────────────────────
const PORT = process.env.PORT || 5000

const { verifySmtpConnection } = require('./utils/mailer')

const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    logger.info('MongoDB connected')

    // Best-effort: verify SMTP credentials early so bad config is obvious in logs
    verifySmtpConnection().catch(() => { /* already logged inside */ })

    startRecurringExpenseJob()

    app.listen(PORT, () => logger.info(`Server on port ${PORT}`))
  } catch (err) {
    logger.error({ err }, 'MongoDB connection failed')
    process.exit(1)
  }
}

if (require.main === module) {
  startServer()
}

module.exports = app