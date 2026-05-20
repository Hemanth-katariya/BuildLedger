/**
 * Validates required environment variables at startup.
 * Throws a descriptive error before the server binds to any port
 * so misconfigured deployments fail loudly instead of silently.
 */
const validateEnv = () => {
  const required = [
    'MONGODB_URI',
    'JWT_SECRET',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ]

  const missing = required.filter(k => !process.env[k])
  if (missing.length) {
    throw new Error(
      `❌ Missing required environment variables:\n  ${missing.join('\n  ')}\n` +
      `Copy .env.example to .env and fill in the values.`
    )
  }

  // Guard against the "JWT_SECRET=undefined" silent bug
  if (process.env.JWT_SECRET === 'undefined' || process.env.JWT_SECRET.length < 16) {
    throw new Error('❌ JWT_SECRET must be a secure random string of at least 16 characters.')
  }
}

module.exports = validateEnv
