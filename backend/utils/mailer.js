// backend/utils/mailer.js
const nodemailer = require('nodemailer')
const logger = require('./logger')

let transporter = null

const hasSmtpConfig = () => Boolean(
  process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS
)

const getTransporter = () => {
  if (transporter) return transporter
  if (!hasSmtpConfig()) {
    logger.warn('Email transport is not configured; password reset links will not be emailed.')
    return null
  }

  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || '587', 10),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    // Timeouts to prevent hanging when SMTP is unreachable or slow
    connectionTimeout: 10000,  // 10s to establish TCP connection
    greetingTimeout:   10000,  // 10s for SMTP greeting
    socketTimeout:     15000,  // 15s for socket inactivity
  })

  return transporter
}

exports.sendPasswordResetEmail = async (to, resetUrl) => {
  const transport = getTransporter()
  if (!transport) {
    logger.warn({ to, resetUrl }, 'Password reset email skipped because SMTP settings are missing')
    return { sent: false, skipped: true }
  }

  try {
    await transport.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@buildledger.app',
      to,
      subject: 'BuildLedger — Reset your password',
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px">
          <h2 style="color:#1a1a1a;margin-bottom:8px">Reset your password</h2>
          <p style="color:#555;margin-bottom:24px">
            Click the button below to set a new password.
            This link expires in <strong>1 hour</strong>.
          </p>
          <a href="${resetUrl}"
            style="display:inline-block;padding:12px 28px;background:#f97316;
                   color:#fff;border-radius:8px;text-decoration:none;
                   font-weight:600;font-size:15px">
            Reset Password
          </a>
          <p style="color:#aaa;font-size:12px;margin-top:32px">
            If you didn't request this, ignore this email — your password won't change.
          </p>
        </div>
      `,
    })

    return { sent: true }
  } catch (err) {
    // Log the error but do NOT throw — the route should still return 200
    // to avoid revealing whether an email was actually sent (security)
    logger.error({ err, to }, 'Failed to send password reset email')
    return { sent: false, error: err.message }
  }
}