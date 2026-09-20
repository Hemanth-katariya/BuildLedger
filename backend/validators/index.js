const { z } = require('zod')
const { AppError } = require('../middleware/errorHandler')

const CATEGORIES = ['Labor', 'Materials', 'Equipment', 'Transport', 'Permits', 'Miscellaneous']
const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Other']
const DOC_CATEGORIES = ['Floor Plan', 'Estimate', 'Contract', 'Receipt', 'Permit', 'Photo', 'Suggestion', 'Other']

// ── Schemas ──────────────────────────────────────────────────────────────────

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().email().toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6),
})

const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(500).optional(),
  location: z.string().trim().max(200).optional(),
  budget: z.coerce.number().nonnegative().optional().default(0),
  currency: z.string().max(10).optional().default('INR'),
  gstin: z.string().trim().max(20).optional(),
})

const createExpenseSchema = z.object({
  projectId: z.string().min(1),
  personName: z.string().trim().min(1).max(150),
  amount: z.coerce.number().positive('Amount must be positive'),
  category: z.enum(CATEGORIES),
  date: z.coerce.date(),
  notes: z.string().trim().max(1000).optional(),
  invoiceNumber: z.string().trim().max(100).optional(),
  paymentMode: z.enum(PAYMENT_MODES).optional().default('Cash'),
  tags: z.string().optional(), // JSON string, parsed separately
})

const updateExpenseSchema = createExpenseSchema
  .omit({ projectId: true })
  .partial()

const createDocumentSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(500).optional(),
  category: z.enum(DOC_CATEGORIES),
  tags: z.string().optional(),
})

const joinProjectSchema = z.object({
  inviteCode: z.string().trim().length(8, 'Invite code must be 8 characters'),
})

// ── Middleware factory ────────────────────────────────────────────────────────

/**
 * Returns Express middleware that validates req.body against the given Zod schema.
 * On failure, throws a 400 AppError with all validation messages joined.
 * On success, replaces req.body with the parsed (coerced + trimmed) data.
 */
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body)
  if (!result.success) {
    const message = result.error.errors.map((e) => e.message).join(', ')
    return next(new AppError(message, 400))
  }
  req.body = result.data
  next()
}

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  changePasswordSchema,
  createProjectSchema,
  createExpenseSchema,
  updateExpenseSchema,
  createDocumentSchema,
  joinProjectSchema,
}
