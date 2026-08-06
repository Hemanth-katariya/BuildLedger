// backend/utils/mailer.js
const nodemailer = require('nodemailer')
const dns        = require('dns')
const logger = require('./logger')

// Force Node.js to prefer IPv4 — Render (and many cloud hosts) don't support IPv6
dns.setDefaultResultOrder('ipv4first')

let transporter = null

const hasSmtpConfig = () => Boolean(
  process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS
)

/**
 * Creates (or returns cached) nodemailer transporter.
 * Uses port 465 SSL/TLS by default for reliable cloud delivery (Render, Vercel, AWS).
 */
const getTransporter = () => {
  if (transporter) return transporter
  if (!hasSmtpConfig()) {
    logger.warn('SMTP not configured (EMAIL_HOST / EMAIL_USER / EMAIL_PASS missing).')
    return null
  }

  const host = process.env.EMAIL_HOST || 'smtp.gmail.com'
  const port = parseInt(process.env.EMAIL_PORT || '465', 10)
  const secure = port === 465 || port === 2465

  transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure,         // Force STARTTLS upgrade on port 587 (Gmail requires it)
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: false, // Prevents certificate chain errors on some servers
    },
    family: 4,                   // Force IPv4 to avoid IPv6 unreachable errors in cloud environments
    // Belt-and-suspenders: custom DNS lookup that guarantees IPv4 resolution
    lookup: (hostname, options, callback) => {
      return dns.lookup(hostname, { ...options, family: 4 }, callback)
    },
    connectionTimeout: 15000,    // 15s to establish TCP connection
    greetingTimeout:   15000,    // 15s to receive SMTP greeting
    socketTimeout:     20000,    // 20s for inactivity on the socket
  })

  return transporter
}

exports.verifySmtpConnection = async () => {
  const transport = getTransporter()
  if (!transport) return false

  try {
    await transport.verify()
    logger.info(`SMTP connection verified successfully (${process.env.EMAIL_USER})`)
    return true
  } catch (err) {
    logger.error({ err: err.message }, 'SMTP verification FAILED — check EMAIL_HOST / EMAIL_USER / EMAIL_PASS')
    return false
  }
}

/**
 * Sends the password-reset email.
 */
exports.sendPasswordResetEmail = async (to, resetUrl) => {
  const transport = getTransporter()
  if (!transport) {
    logger.warn({ to, resetUrl }, 'Password reset email skipped — SMTP not configured')
    return { sent: false, skipped: true, reason: 'SMTP not configured' }
  }

  try {
    const fromAddress = process.env.EMAIL_FROM || `BuildLedger <${process.env.EMAIL_USER}>`
    const info = await transport.sendMail({
      from: fromAddress,
      to,
      subject: 'BuildLedger — Reset your password',
      text: `Reset your BuildLedger password\n\nClick the link below to set a new password. This link expires in 1 hour.\n\n${resetUrl}\n\nIf you didn't request this, ignore this email.`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; margin: 0 auto; padding: 32px; background: #0f172a; border-radius: 12px; color: #f8fafc; border: 1px solid #1e293b;">
          <h2 style="color: #f8fafc; font-size: 20px; margin-top: 0; margin-bottom: 12px;">Reset your password</h2>
          <p style="color: #94a3b8; font-size: 14px; line-height: 1.6; margin-bottom: 24px;">
            We received a request to reset your BuildLedger account password. Click the button below to set a new password. This link expires in <strong>1 hour</strong>.
          </p>
          <div style="margin: 28px 0;">
            <a href="${resetUrl}"
               style="display: inline-block; padding: 12px 28px; background: #f59e0b; color: #090d16; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;">
              Reset Password
            </a>
          </div>
          <p style="color: #64748b; font-size: 12px; margin-top: 24px; line-height: 1.5;">
            Or copy and paste this link into your browser:<br/>
            <a href="${resetUrl}" style="color: #f59e0b; word-break: break-all;">${resetUrl}</a>
          </p>
          <hr style="border: none; border-top: 1px solid #1e293b; margin: 24px 0;" />
          <p style="color: #475569; font-size: 12px; margin: 0;">
            If you didn't request a password reset, you can safely ignore this email.
          </p>
        </div>
      `,
    })

    logger.info({ to, messageId: info.messageId }, 'Password reset email sent successfully')
    return { sent: true, messageId: info.messageId }
  } catch (err) {
    // Reset the cached transporter so the next attempt creates a fresh connection
    transporter = null
    logger.error({ err: err.message, to }, 'Failed to send password reset email')
    return { sent: false, error: err.message }
  }
}