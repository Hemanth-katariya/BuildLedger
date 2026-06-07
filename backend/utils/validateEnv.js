// backend/utils/validateEnv.js
const validateEnv = () => {
  const required = [
    'MONGODB_URI',
    'JWT_SECRET',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
    'EMAIL_HOST',           
    'EMAIL_USER',           
    'EMAIL_PASS',           
    'CLIENT_URL',           
  ]

  const missing = required.filter(k => !process.env[k])
  if (missing.length) {
    throw new Error(
      `Missing required environment variables:\n  ${missing.join('\n  ')}\n` +
      `Copy .env.example to .env and fill in the values.`
    )
  }

  if (process.env.JWT_SECRET === 'undefined' || process.env.JWT_SECRET.length < 16) {
    throw new Error('JWT_SECRET must be a secure random string of at least 16 characters.')
  }
}

module.exports = validateEnv