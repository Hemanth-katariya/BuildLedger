// backend/utils/mailer.js
const nodemailer = require('nodemailer')
const logger = require('./logger')

const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST,
  port:   parseInt(process.env.EMAIL_PORT || '587'),
  secure: false,   // true for 465, false for 587
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
})

exports.sendPasswordResetEmail = async (to, resetUrl) => {
  try {
    await transporter.sendMail({
      from:    process.env.EMAIL_FROM,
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
  } catch (err) {
    logger.error({ err }, 'Failed to send password reset email')
    throw err
  }
}