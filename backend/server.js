require('dotenv').config()

// ── 1. Validate env before anything else ─────────────────────────────────────
const validateEnv = require('./utils/validateEnv')
validateEnv()

const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const mongoose = require('mongoose')
const pinoHttp = require('pino-http')
const logger = require('./utils/logger')
const { globalErrorHandler, AppError } = require('./middleware/errorHandler')

const authRoutes = require('./routes/auth')
const projectRoutes = require('./routes/projects')
const expenseRoutes = require('./routes/expenses')
const documentRoutes = require('./routes/documents')
const vendorRoutes = require('./routes/vendors')

const app = express()

// ── Security headers ──────────────────────────────────────────────────────────
app.use(helmet())

// ── CORS — localhost only in development ──────────────────────────────────────
const allowedOrigins = [process.env.CLIENT_URL]
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.push('http://localhost:5173')
}
app.use(cors({
  origin: (origin, cb) => {
    // 1. Allow requests with no origin (direct browser visits, Postman, server-to-server)
    if (!origin) return cb(null, true);
    
    // 2. Allow requests from your Vercel frontend
    if (allowedOrigins.includes(origin)) return cb(null, true);
    
    // 3. Block everything else
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
}));
// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }))

// ── Structured HTTP request logging ──────────────────────────────────────────
app.use(pinoHttp({ logger, autoLogging: process.env.NODE_ENV !== 'test' }))

// ── Rate limiting ─────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many requests, please try again later.' },
})
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many auth attempts, please try again later.' },
})

app.use('/api/v1', limiter)
app.use('/api/v1/auth', authLimiter)

// ── Routes (versioned) ────────────────────────────────────────────────────────
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/projects', projectRoutes)
app.use('/api/v1/expenses', expenseRoutes)
app.use('/api/v1/documents', documentRoutes)
app.use('/api/v1/vendors', vendorRoutes)

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', env: process.env.NODE_ENV }))

// ── 404 for unmatched routes ──────────────────────────────────────────────────
app.all('*', (req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404))
})

// ── Global error handler (must be last) ───────────────────────────────────────
app.use(globalErrorHandler)

// ── DB + server startup ───────────────────────────────────────────────────────
const startServer = async () => {
  await mongoose.connect(process.env.MONGODB_URI)
  logger.info('MongoDB connected')

  const PORT = process.env.PORT || 5000
  const server = app.listen(PORT, () => logger.info({ port: PORT }, 'Server started'))

  // Graceful shutdown
  const shutdown = (sig) => {
    logger.info({ sig }, 'Shutdown signal received')
    server.close(async () => {
      await mongoose.connection.close()
      logger.info('Connections closed. Exiting.')
      process.exit(0)
    })
  }
  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}

if (process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    logger.fatal({ err }, 'Failed to start server')
    process.exit(1)
  })
}

module.exports = app // exported for Supertest
