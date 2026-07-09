// backend/utils/mailer.js
const nodemailer = require('nodemailer')
const logger = require('./logger')

let transporter = null
let smtpVerified = false

const hasSmtpConfig = () => Boolean(
  process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS
)

/**
 * Creates (or returns cached) nodemailer transporter.
 * Uses connection pooling so subsequent sends reuse the TCP socket.
 */
const getTransporter = () => {
  if (transporter) return transporter
  if (!hasSmtpConfig()) {
    logger.warn('SMTP not configured (EMAIL_HOST / EMAIL_USER / EMAIL_PASS missing). Password-reset emails will NOT be sent.')
    return null
  }

  // Use 'service' shorthand for well-known providers (Gmail, Outlook, etc.)
  // Falls back to manual host/port for custom SMTP servers.
  const isGmail = process.env.EMAIL_HOST.toLowerCase().includes('gmail')

  transporter = nodemailer.createTransport({
    ...(isGmail
      ? { service: 'gmail' }
      : {
          host: process.env.EMAIL_HOST,
          port: parseInt(process.env.EMAIL_PORT || '587', 10),
          secure: parseInt(process.env.EMAIL_PORT || '587', 10) === 465,
        }),
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    family: 4,                    // force IPv4 to bypass IPv6 ENETUNREACH issues in cloud environments (Render)
    pool: true,                   // keep the connection alive for faster sends
    maxConnections: 3,
    connectionTimeout: 15_000,    // 15s to establish TCP connection
    greetingTimeout:   15_000,    // 15s for SMTP greeting
    socketTimeout:     20_000,    // 20s for socket inactivity
  })

  return transporter
}

/**
 * Call once at server boot (best-effort). Logs success/failure but never throws.
 * This catches bad credentials / unreachable SMTP early instead of at first reset request.
 */
exports.verifySmtpConnection = async () => {
  const transport = getTransporter()
  if (!transport) return false

  try {
    await transport.verify()
    smtpVerified = true
    logger.info(`SMTP connection verified (${process.env.EMAIL_USER})`)
    return true
  } catch (err) {
    logger.error({ err }, `SMTP verification FAILED — password-reset emails will not work. Check EMAIL_HOST / EMAIL_USER / EMAIL_PASS.`)
    return false
  }
}

/**
 * Sends the password-reset email.
 * Returns a result object the caller can inspect:
 *   { sent: true }
 *   { sent: false, skipped: true, reason: '...' }
 *   { sent: false, error: '...' }
 */
exports.sendPasswordResetEmail = async (to, resetUrl) => {
  const transport = getTransporter()
  if (!transport) {
    logger.warn({ to, resetUrl }, 'Password reset email skipped — SMTP not configured')
    return { sent: false, skipped: true, reason: 'SMTP not configured' }
  }

  try {
    const info = await transport.sendMail({
      from: process.env.EMAIL_FROM || `BuildLedger <${process.env.EMAIL_USER}>`,
      to,
      subject: 'BuildLedger — Reset your password',
      // Plain-text fallback (some email clients block HTML-only emails)
      text: `Reset your BuildLedger password\n\nClick the link below to set a new password. This link expires in 1 hour.\n\n${resetUrl}\n\nIf you didn't request this, ignore this email — your password won't change.`,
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
          <p style="color:#888;font-size:12px;margin-top:24px">
            Or copy and paste this link into your browser:<br/>
            <a href="${resetUrl}" style="color:#f97316;word-break:break-all">${resetUrl}</a>
          </p>
          <p style="color:#aaa;font-size:12px;margin-top:32px">
            If you didn't request this, ignore this email — your password won't change.
          </p>
        </div>
      `,
    })

    logger.info({ to, messageId: info.messageId }, 'Password reset email sent successfully')
    return { sent: true }
  } catch (err) {
    // Log the full error so it's visible in server logs
    logger.error({ err, to }, 'Failed to send password reset email')
    return { sent: false, error: err.message }
  }
}