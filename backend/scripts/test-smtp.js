// backend/scripts/test-smtp.js
// Run: node scripts/test-smtp.js [optional-recipient-email]
// Tests your SMTP config by sending a real email.
require('dotenv').config()

const nodemailer = require('nodemailer')

async function main() {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM } = process.env
  const recipient = process.argv[2] || EMAIL_USER  // default: send to self

  console.log('\n── SMTP Configuration ──')
  console.log(`  HOST : ${EMAIL_HOST || '❌ MISSING'}`)
  console.log(`  PORT : ${EMAIL_PORT || '587 (default)'}`)
  console.log(`  USER : ${EMAIL_USER || '❌ MISSING'}`)
  console.log(`  PASS : ${EMAIL_PASS ? '✅ set (' + EMAIL_PASS.length + ' chars)' : '❌ MISSING'}`)
  console.log(`  FROM : ${EMAIL_FROM || `BuildLedger <${EMAIL_USER}> (default)`}`)
  console.log(`  TO   : ${recipient}`)
  console.log()

  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS) {
    console.error('❌ Missing required SMTP env vars. Cannot proceed.')
    process.exit(1)
  }

  const isGmail = EMAIL_HOST.toLowerCase().includes('gmail')

  const transporter = nodemailer.createTransport({
    ...(isGmail
      ? { service: 'gmail' }
      : {
          host: EMAIL_HOST,
          port: parseInt(EMAIL_PORT || '587', 10),
          secure: parseInt(EMAIL_PORT || '587', 10) === 465,
        }),
    auth: { user: EMAIL_USER, pass: EMAIL_PASS },
  })

  // Step 1: Verify SMTP connection
  console.log('── Step 1: Verifying SMTP connection…')
  const startVerify = Date.now()
  try {
    await transporter.verify()
    console.log(`✅ SMTP connection verified! (${Date.now() - startVerify}ms)\n`)
  } catch (err) {
    console.error('❌ SMTP verify FAILED:', err.message)
    console.error('\nPossible causes:')
    console.error('  • App password revoked or expired')
    console.error('  • 2-Step Verification disabled on the Gmail account')
    console.error('  • Firewall blocking port 587')
    process.exit(1)
  }

  // Step 2: Send a test email
  console.log(`── Step 2: Sending test email to ${recipient}…`)
  const startSend = Date.now()
  try {
    const info = await transporter.sendMail({
      from: EMAIL_FROM || `BuildLedger <${EMAIL_USER}>`,
      to: recipient,
      subject: '✅ BuildLedger SMTP Test — It works!',
      text: 'If you see this email, your password-reset emails are working.\n\nSent at ' + new Date().toISOString(),
      html: `
        <div style="font-family:sans-serif;padding:24px;max-width:480px;margin:auto">
          <h2>SMTP Test Successful</h2>
          <p>If you see this email, your password-reset emails are working.</p>
          <p style="color:#888;font-size:12px">Sent at ${new Date().toISOString()}</p>
        </div>
      `,
    })
    console.log(`✅ Email sent! (${Date.now() - startSend}ms)`)
    console.log(`   Message ID: ${info.messageId}`)
    console.log(`   Response  : ${info.response}`)
    console.log(`\n   Check the inbox of ${recipient} (also check spam/junk).`)
  } catch (err) {
    console.error('❌ Send FAILED:', err.message)
    process.exit(1)
  }

  process.exit(0)
}

main()
