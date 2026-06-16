const router = require('express').Router()
const multer = require('multer')
const { GoogleGenerativeAI } = require('@google/generative-ai')
const User = require('../models/User')
const Project = require('../models/Project')
const Expense = require('../models/Expense')
const { catchAsync, AppError } = require('../middleware/errorHandler')

const upload = multer({ dest: 'uploads/' }) // temp storage for parsed files

// Ensure GEMINI_API_KEY is available
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy-key')

router.post('/email', upload.any(), catchAsync(async (req, res) => {
  // Mailgun/SendGrid sends 'sender' or 'from', and 'subject', 'body-plain' etc.
  const sender = req.body.sender || req.body.from || ''
  const emailRegex = /<(.+)>/
  const match = sender.match(emailRegex)
  const fromEmail = match ? match[1].toLowerCase() : sender.toLowerCase().trim()

  if (!fromEmail) {
    throw new AppError('Sender email not found', 400)
  }

  // Find user by email
  const user = await User.findOne({ email: fromEmail })
  if (!user) {
    throw new AppError('User not found for this email', 404)
  }

  // Find the user's most recent project
  // We'll just pick the first project they are a member of
  const project = await Project.findOne({ 'members.user': user._id }).sort({ updatedAt: -1 })
  if (!project) {
    throw new AppError('User has no active projects', 404)
  }

  const emailText = req.body['body-plain'] || req.body.text || req.body.body || ''
  let fileBase64 = null
  let fileMimeType = null

  // Check if there's an attachment
  if (req.files && req.files.length > 0) {
    const fs = require('fs')
    const file = req.files[0]
    fileBase64 = fs.readFileSync(file.path, { encoding: 'base64' })
    fileMimeType = file.mimetype
    fs.unlinkSync(file.path) // clean up
  }

  if (!emailText && !fileBase64) {
    throw new AppError('Email must contain text or an attachment', 400)
  }

  // Call Gemini to parse the expense
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })
  
  const prompt = `
    You are an AI assistant that extracts construction expense data from emails and receipts.
    Extract the following fields from the provided text or image:
    - personName: The vendor or person being paid (string).
    - amount: The numerical amount (number). Remove currency symbols.
    - category: Must be one of ["Labor", "Materials", "Equipment", "Transport", "Permits", "Miscellaneous"].
    - date: The date of the expense in YYYY-MM-DD format. If not found, use today's date.
    - notes: Any additional context or items purchased.

    Return ONLY a raw JSON object with these keys. Do not include markdown formatting like \`\`\`json.
    
    Email Text:
    ${emailText}
  `

  let result
  if (fileBase64 && fileMimeType.startsWith('image/')) {
    result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: fileBase64,
          mimeType: fileMimeType
        }
      }
    ])
  } else {
    result = await model.generateContent(prompt)
  }

  let extractedData
  try {
    const jsonStr = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim()
    extractedData = JSON.parse(jsonStr)
  } catch (error) {
    console.error('Failed to parse Gemini response:', result.response.text())
    throw new AppError('Failed to parse expense from email', 500)
  }

  const { personName, amount, category, date, notes } = extractedData

  if (!personName || !amount) {
    throw new AppError('Could not confidently extract vendor and amount', 400)
  }

  // Log the expense
  const expense = await Expense.create({
    project: project._id,
    addedBy: user._id,
    personName: personName || 'Unknown Vendor',
    amount: parseFloat(amount) || 0,
    category: category || 'Miscellaneous',
    date: date ? new Date(date) : new Date(),
    notes: notes || 'Logged via Email Inbound',
    paymentMode: 'Other',
    tags: ['email-inbound']
  })

  res.status(200).json({ status: 'success', expense })
}))

module.exports = router
